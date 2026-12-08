/* Local kinematic model for familiarization. Gains and scenery are exercise parameters. */
globalThis.FlightDeck = (() => {
  'use strict';
  const rad=Math.PI/180;
  const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
  const wrap=value=>(value%360+360)%360;
  const difference=(target,current)=>wrap(target-current+180)-180;
  const relax=(now,target,rate,dt)=>now+(target-now)*(-Math.expm1(-rate*dt));
  const localBase={x:17,y:73,elevation:0,heading:45};
  const boundInput=(s,key,value)=>{s[key]=clamp(Number(value)||0,...({throttle:[0,100],trim:[-1,1],rollInput:[-1,1],pitchInput:[-1,1],brake:[0,1]}[key]));};
  function createState(start='air',base=localBase){
    const ground=start==='ground',elevation=Number(base.elevation)||0,heading=wrap(base.heading??45);
    return {running:false,speedFactor:1,elapsed:0,position:{x:base.x,y:base.y},base:{...base,elevation,heading},
      altitude:elevation+(ground?0:4500),speed:ground?0:180,vs:0,bank:0,pitch:0,heading,onGround:ground,
      throttle:ground?0:64,brake:ground?1:0,fuelFraction:0,trim:0,pitchInput:0,rollInput:0,distance:0,
      windDirection:0,windSpeed:0,trackTrue:heading,groundSpeed:ground?0:180,groundElevation:elevation,visualRunway:null,commandBank:0,commandPitch:0,heldPitch:0,heldBank:0,modeKey:'',captureTarget:null};
  }
  function navigation(f){
    if(!f)return null;
    if('target' in f)return f.target;
    return f.points?.find(q=>q.id===(f.direct||f.activeLeg))||null;
  }
  function bearing(origin,target){return target?wrap(Math.atan2(target.x-origin.x,origin.y-target.y)/rad):null;}
  function velocity(s){
    const wind=s.onGround?0:s.windSpeed;
    const east=s.speed*Math.sin(s.heading*rad)-wind*Math.sin(s.windDirection*rad);
    const north=s.speed*Math.cos(s.heading*rad)-wind*Math.cos(s.windDirection*rad);
    s.groundSpeed=Math.hypot(east,north);s.trackTrue=s.groundSpeed>.5?wrap(Math.atan2(east,north)/rad):s.heading;
    return {east,north};
  }
  function guideModes(a){
    const g=a.guidance?.scenarioActive?a.guidance:null;
    return {lateral:g?g.activeLateral:a.lateral,vertical:g?g.activeVertical:a.vertical,armed:g?g.armedVertical:a.armedVertical,
      fd:g?Boolean(g.fd):Boolean(a.fd),ap:(g?Boolean(g.ap):Boolean(a.ap))&&!(a===globalThis.AvionicsApp?.state&&AvionicsApp.tcsHeld),inLesson:!!g};
  }
  function step(s,a,f,dt,airframe=globalThis.AirframeSim?.state||{}){
    if(!Number.isFinite(dt)||dt<=0)return;
    const previousSpeed=s.speed;
    const targetSpeed=a===globalThis.AvionicsApp?.state&&AvionicsApp.selectedIAS?AvionicsApp.selectedIAS(f):a.ias;
    const modes=guideModes(a),key=[modes.fd,modes.lateral,modes.vertical].join('/');
    if(key!==s.modeKey){
      s.modeKey=key;
      if(modes.lateral==='ROL')s.heldBank=Math.abs(s.bank)<6?0:clamp(s.bank,-22,22);
      if(modes.vertical==='PIT')s.heldPitch=s.pitch;
    }
    if((a.at||a.guidance?.atEngaged)&&!s.onGround&&airframe.engine!==false){
      const goal=Number(targetSpeed)||180;
      const targetPower=clamp((goal-55+.22*18*s.pitch)/1.95+(goal-s.speed)*1.1,0,100);
      s.throttle=relax(s.throttle,targetPower,.24,dt);
    }
    const target=navigation(f),nav=f?.navGuidance||{},approach=nav.approach,profile=nav.vnav;
    const threshold=approach?.threshold;
    if(threshold&&Number.isFinite(threshold.x)&&Number.isFinite(threshold.y)){
      const d=Math.hypot(threshold.x-s.position.x,threshold.y-s.position.y);
      if(d<26){
        const elev=threshold.elevationFt??approach.thresholdElevationFt;
        s.groundElevation=s.base.elevation+(elev-s.base.elevation)*clamp((26-d)/10,0,1);
        if(d<17)s.visualRunway={x:threshold.x,y:threshold.y,heading:threshold.trueHeading??approach.courseTrue,elevation:elev,
          length:threshold.lengthM||2200,width:threshold.widthM||45,label:(threshold.airport||f?.route?.at(-1)||'')+' · RWY '+approach.runway};
      }else{s.visualRunway=null;s.groundElevation=s.base.elevation;}
    }
    const onFinal=!!(a.approach&&approach?.interceptable&&approach.alongTrackNm>=0);
    let navCourse=target?bearing(s.position,target):null;
    if(target&&Number.isFinite(nav.desiredTrackTrue))navCourse=nav.desiredTrackTrue;
    const cross=onFinal?approach.crossTrackNm:nav.crossTrackNm;
    if(onFinal&&Number.isFinite(approach.courseTrue))navCourse=approach.courseTrue;
    if(Number.isFinite(navCourse)){
      const correction=Math.atan2(Number(cross)||0,Math.max(1.5,s.speed/50))/rad;
      navCourse-=clamp(correction,-35,35);
      const crosswind=(s.windSpeed||0)*Math.sin(((s.windDirection||0)-navCourse)*rad);
      navCourse=wrap(navCourse+Math.asin(clamp(crosswind/Math.max(s.speed,50),-.75,.75))/rad);
    }
    let bank=s.rollInput*40, pitch=s.pitchInput*13+s.trim*5;
    let fdBank=s.heldBank,fdPitch=s.heldPitch;
    if(modes.fd){
      const course=(/^(GPS|FMS|NAV)$/.test(modes.lateral)||(modes.lateral==='LOC'&&onFinal))?navCourse:modes.lateral==='HDG'&&Number.isFinite(a.heading)?wrap(a.heading+(s.base.variation||0)):null;
      if(Number.isFinite(course)){const limit=a.halfBank?17:25;fdBank=clamp(difference(course,s.heading)*.72,-limit,limit);}
      const selected=a.altitude??s.altitude,offset=selected-s.altitude;
      const pitchForVS=rate=>clamp((rate/(Math.max(60,s.speed)*101.27))/rad,-12,12);
      let v=modes.vertical;
      if(!modes.inLesson&&!s.onGround){
        const aprValid=onFinal&&Number.isFinite(approach.targetAltitudeFt);
        const vnavValid=a.vnav&&profile&&Number.isFinite(profile.targetAltitudeFt)&&Number.isFinite(profile.altitudeFt);
        if(aprValid&&modes.armed===approach.vertical&&['GP','GS'].includes(modes.armed)){
          const error=s.altitude-approach.targetAltitudeFt;
          if(error>=-75&&error<=15&&Math.abs(cross||0)<.65){v=a.vertical=modes.armed;a.armedVertical='';}
        }else if(vnavValid&&modes.armed==='PATH'&&selected<s.altitude-30&&profile.targetAltitudeFt>selected){
          const error=s.altitude-profile.targetAltitudeFt;
          if(error>=-80&&error<=35){v=a.vertical='PATH';a.armedVertical='ALTV';}
        }
        if((['GP','GS'].includes(v)&&!aprValid)||(v==='PATH'&&!vnavValid)){
          v=a.vertical='PIT';a.armedVertical='ALTS';s.heldPitch=s.pitch;
        }
        if(v==='PATH'&&vnavValid){
          const floor=Math.max(profile.altitudeFt,selected);
          if(s.altitude-floor<Math.max(28,Math.abs(s.vs)*.12)){
            s.captureTarget=floor;v=a.vertical=floor===selected?'ALTS':'ALTV';a.armedVertical='ALT';
          }
        }
      }
      if(!modes.inLesson&&!s.onGround&&modes.armed==='ALTS'&&v!=='ALT'&&Math.sign(offset)===Math.sign(s.vs)&&
         Math.abs(s.vs)>80&&Math.abs(offset)<Math.max(24,Math.abs(s.vs)*.12)){
        a.vertical='ALTS';a.armedVertical='ALT';s.captureTarget=selected;v='ALTS';
      }
      if(v==='ALT'||v==='ALTS'||v==='ALTV'){
        const hold=v!=='ALT'?(s.captureTarget??selected):(a.holdAltitude??selected);
        fdPitch=pitchForVS(clamp((hold-s.altitude)*4,-1800,1800));
        if(v!=='ALT'&&!modes.inLesson&&Math.abs(hold-s.altitude)<12&&Math.abs(s.vs)<65){
          a.vertical='ALT';a.holdAltitude=hold;a.armedVertical='';s.captureTarget=null;
        }
      }else if((v==='PATH'&&profile)||(['GP','GS'].includes(v)&&onFinal)){
        const path=v==='PATH'?profile:approach;
        if(Number.isFinite(path.targetAltitudeFt)){
          const angle=Math.abs(path.angleDeg||3);
          const descent=-Math.tan(angle*rad)*(s.groundSpeed||s.speed)*101.27;
          fdPitch=pitchForVS(clamp(descent+(path.targetAltitudeFt-s.altitude)*5,-2300,900));
        }
      }else if(v==='VS')fdPitch=pitchForVS(a.vs||0);
      else if(v==='FLC'){
        const sign=Math.sign(offset),speedError=s.speed-(targetSpeed??s.speed);
        const energy=(55+1.95*s.throttle-(targetSpeed??s.speed))*.15;
        const desired=clamp(energy+speedError*.32,-12,12);
        fdPitch=sign>0?Math.max(0,desired):sign<0?Math.min(0,desired):0;
      }
      if(modes.ap&&!s.onGround){bank=fdBank;pitch=fdPitch;}
    }
    s.commandBank=fdBank;s.commandPitch=fdPitch;
    const powered=airframe.engine!==false&&(!a.systems||((a.systems.fuelL??1)+(a.systems.fuelR??1))>0);
    const power=powered?s.throttle/100:0;
    const drag=(airframe.gear==='DOWN'?6:0)+(Number(airframe.flaps)||0)*.24;
    const braking=airframe.park?1:s.brake;
    if(s.onGround){
      const acceleration=power*3.2-.01*s.speed-.000057*s.speed*s.speed-6*braking;
      s.speed=clamp(s.speed+acceleration*dt,0,245);
      s.heading=wrap(s.heading+s.rollInput*Math.min(12,s.speed*.2)*dt);
      s.pitch=relax(s.pitch,s.speed>60?Math.max(0,pitch):0,1.2,dt);s.bank=0;s.vs=0;
      if(s.speed>70&&s.pitch>3&&braking<.4)s.onGround=false;
    }else{
      s.pitch=relax(s.pitch,pitch,.8,dt);s.bank=relax(s.bank,bank,.9,dt);
      const acceleration=(55+195*power-drag-s.speed)/18-.22*s.pitch-.005*Math.abs(s.bank);
      s.speed=clamp(s.speed+acceleration*dt,0,285);
      const lift=clamp((s.speed-42)/48,0,1),sink=Math.max(0,76-s.speed)*36;
      const targetVS=Math.sin(s.pitch*rad)*s.speed*101.27*lift-sink;
      s.vs=relax(s.vs,targetVS,1.25,dt);s.altitude+=s.vs*dt/60;
      s.heading=wrap(s.heading+1091*Math.tan(s.bank*rad)/Math.max(s.speed,45)*dt);
      if(s.altitude<=s.groundElevation&&s.vs<0){
        s.altitude=s.groundElevation;s.vs=0;s.onGround=true;s.pitch=0;s.bank=0;
        if(a.ap)a.ap=false;
      }
    }
    s.accelerationKtPerSec=(s.speed-previousSpeed)/dt;
    const {east,north}=velocity(s);
    const distance=s.groundSpeed*dt/3600;
    if(f?.nationalRoute&&globalThis.FlightSuite?.moveNational&&distance>0){
      const next=globalThis.FlightSuite.moveNational(s.position,s.trackTrue,distance);
      s.position.x=next.x;s.position.y=next.y;
    }else{s.position.x+=east*dt/3600;s.position.y-=north*dt/3600;}
    s.elapsed+=dt;s.distance+=distance;
  }
  const state=createState();
  let host,ui,frame=0,lastClock=0,pendingTime=0,pendingDistance=0,lastSource=null,lastScene=0;
  const heldKeys=new Set();
  const avionics=()=>globalThis.AvionicsApp?.state||{};
  const routeState=()=>globalThis.FlightSuite?.state?.()||{};
  function baseFromRoute(f){
    const origin=f.points?.find(q=>q.id===f.route?.[0])||f.position||localBase;
    const rw=f.runway||{};
    return {x:rw.x??origin.x,y:rw.y??origin.y,elevation:Number(rw.elevationFt??origin.elevation??0),
      heading:Number(rw.trueHeading??45),length:rw.lengthM,width:rw.widthM,variation:Number(rw.magneticVariation??f.magneticVariation??0),
      label:rw.airport&&rw.id?rw.airport+' · RWY '+rw.id:'Pista do cenário'};
  }
  function shareAircraft(){
    const a=avionics();
    Object.assign(a,{actualHeading:Math.round(wrap(state.heading-(state.base.variation||0)))%360,actualAltitude:Math.round(state.altitude),
      actualVS:Math.round(state.vs),actualIAS:Math.round(state.speed),actualPitch:state.pitch,actualBank:state.bank});
  }
  function syncRoute(){
    const f=routeState();
    if(f.position&&lastSource&&(Math.abs(f.position.x-lastSource.x)+Math.abs(f.position.y-lastSource.y)>.0001)){
      state.position={x:f.position.x,y:f.position.y};
    }
    return f;
  }
  function applyFmsPosition(event){
    if(!["position","initialize","scenario"].includes(event.detail?.reason))return;
    const f=event.detail.state;
    if(!f?.position)return;
    const base=baseFromRoute(f);
    state.base=base;state.position={x:f.position.x,y:f.position.y};lastSource={...state.position};
    state.visualRunway=null;state.groundElevation=base.elevation;
    if(state.onGround){state.altitude=base.elevation;state.heading=base.heading;}
    shareAircraft();paint();
  }
  function publish(){
    const fuel=avionics().systems;
    if(fuel&&pendingTime>0&&globalThis.AirframeSim?.state?.engine!==false){
      const flow=globalThis.AirframeSim?.indications?.().fuelFlow??fuel.fuelFlow??0;
      state.fuelFraction=(state.fuelFraction||0)+Math.max(0,flow)*pendingTime/3600;
      const burn=Math.min(Math.floor(state.fuelFraction),fuel.fuelL+fuel.fuelR);
      fuel.fuelFlow=Math.round(flow);
      if(burn>0){
        const left=Math.min(fuel.fuelL,Math.max(burn-fuel.fuelR,burn/2));
        fuel.fuelL-=left;fuel.fuelR-=burn-left;fuel.fuelUsed=(fuel.fuelUsed||0)+burn;state.fuelFraction-=burn;
        if(fuel.fuelL+fuel.fuelR<=0&&globalThis.AirframeSim){AirframeSim.state.engine=false;AirframeSim.notify();}
      }
    }
    globalThis.FlightSuite?.updatePosition?.({x:state.position.x,y:state.position.y,distance:pendingDistance,seconds:pendingTime});
    lastSource={...state.position};pendingTime=0;pendingDistance=0;shareAircraft();
    globalThis.CockpitPanel?.tick?.();
    if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('flightdeck-tick',{detail:state}));
  }
  function updateKeys(dt){
    if(heldKeys.has('ArrowLeft')||heldKeys.has('ArrowRight'))state.rollInput=Number(heldKeys.has('ArrowRight'))-Number(heldKeys.has('ArrowLeft'));
    if(heldKeys.has('ArrowUp')||heldKeys.has('ArrowDown'))state.pitchInput=Number(heldKeys.has('ArrowDown'))-Number(heldKeys.has('ArrowUp'));
    if(heldKeys.has('KeyW')||heldKeys.has('KeyS'))boundInput(state,'throttle',state.throttle+(Number(heldKeys.has('KeyW'))-Number(heldKeys.has('KeyS')))*25*dt);
    if(!globalThis.AirframeSim?.state?.trimInterrupt&&(heldKeys.has('BracketRight')||heldKeys.has('BracketLeft')))boundInput(state,'trim',state.trim+(Number(heldKeys.has('BracketRight'))-Number(heldKeys.has('BracketLeft')))*.4*dt);
  }
  function loop(clock){
    if(!state.running)return;
    const dt=Math.min(.2,Math.max(0,(clock-lastClock)/1000));lastClock=clock;
    const f=syncRoute(),a=avionics(),before=state.distance,elapsed=dt*state.speedFactor;
    updateKeys(dt);
    for(let remaining=elapsed;remaining>1e-8;remaining-=1/30)step(state,a,f,Math.min(1/30,remaining));
    pendingDistance+=state.distance-before;pendingTime+=elapsed;
    if(pendingTime>=.18*state.speedFactor)publish();
    if(clock-lastScene>=50){paint();lastScene=clock;}
    frame=requestAnimationFrame(loop);
  }
  function pause(){
    if(!state.running)return;
    state.running=false;cancelAnimationFrame(frame);if(pendingTime)publish();releaseKeys();paint();
  }
  function play(){
    if(state.running)return;
    const f=syncRoute();if(f.position){state.position={...f.position};lastSource={...f.position};}
    state.running=true;lastClock=performance.now();shareAircraft();globalThis.CockpitPanel?.activate?.();
    frame=requestAnimationFrame(loop);paint();
  }
  function reset(start){
    pause();releaseKeys();
    const f=routeState(),base=baseFromRoute(f);
    const {windDirection,windSpeed}=state;Object.assign(state,createState(start,base),{windDirection,windSpeed});
    globalThis.AirframeSim?.reset?.(state.onGround);if(globalThis.AirframeSim?.state?.park)state.brake=0;
    velocity(state);
    const a=avionics();Object.assign(a,{ap:false,at:false,approach:false,vnav:false,fd:false,yd:false,lateral:'',vertical:'',armedVertical:'',holdAltitude:null,heading:Math.round(wrap(base.heading-base.variation))||360,altitude:Math.round((state.altitude+1000)/100)*100,vs:0,ias:180});
    if(a.guidance?.scenarioActive)globalThis.GuidanceApp?.stop?.();
    globalThis.FlightSuite?.resetPosition?.(state.position);lastSource={...state.position};
    pendingDistance=0;pendingTime=0;shareAircraft();globalThis.CockpitPanel?.tick?.();paint();
  }
  function releaseKeys(){
    heldKeys.clear();state.rollInput=state.pitchInput=0;
    if(ui?.brakeHeld){state.brake=0;ui.brakeHeld=false;}
  }
  function drawScene(canvas,s){
    const bounds=canvas.getBoundingClientRect();if(!bounds.width||!bounds.height)return;
    const w=bounds.width,h=bounds.height,pixel=Math.min(devicePixelRatio||1,2);
    if(canvas.width!==Math.round(w*pixel)||canvas.height!==Math.round(h*pixel)){
      canvas.width=Math.round(w*pixel);canvas.height=Math.round(h*pixel);
    }
    const c=canvas.getContext('2d');if(!c)return;
    c.setTransform(pixel,0,0,pixel,0,0);c.clearRect(0,0,w,h);
    const f=Math.max(w*.72,h*1.14),width=Math.hypot(w,h)*2.4;
    c.save();c.translate(w/2,h*.5);c.rotate(-s.bank*rad);c.translate(0,f*Math.tan(s.pitch*rad));
    const sky=c.createLinearGradient(0,-h,0,0);sky.addColorStop(0,'#385971');sky.addColorStop(.7,'#7eafc6');sky.addColorStop(1,'#d3ddd3');
    c.fillStyle=sky;c.fillRect(-width,-width,width*2,width);
    const ground=c.createLinearGradient(0,0,0,h);ground.addColorStop(0,'#acb29a');ground.addColorStop(.22,'#737f65');ground.addColorStop(1,'#425540');
    c.fillStyle=ground;c.fillRect(-width,0,width*2,width);
    terrainLayer(c,s,w,h,f,false);
    c.restore();
    c.strokeStyle='#f2f4d8';c.lineWidth=1.2;
    c.beginPath();c.moveTo(w/2-15,h/2);c.lineTo(w/2-4,h/2);c.lineTo(w/2,h/2+3);c.lineTo(w/2+4,h/2);c.lineTo(w/2+15,h/2);c.stroke();
  }
  function terrainLayer(c,s,w,h,f,obstacles,locator){
    const width=Math.hypot(w,h)*2.4;
    c.fillStyle='#82907e';c.beginPath();c.moveTo(-width,1);
    for(let x=-width;x<=width+10;x+=8){const theta=s.heading*rad+Math.atan(x/f);
      c.lineTo(x,-2-Math.abs(4*Math.sin(8*theta)+4*Math.sin(13*theta)+3*Math.cos(27*theta)));}
    c.lineTo(width,1);c.fill();
    const yaw=s.heading*rad,co=Math.cos(yaw),si=Math.sin(yaw);
    const height=Math.max(2.5,(s.altitude-s.groundElevation)*.3048+2.5);
    const camera=(x,y,alt=0)=>{const east=(x-s.position.x)*1852,north=(s.position.y-y)*1852;
      return {x:east*co-north*si,z:east*si+north*co,alt};};
    function polygon(points,color){
      const vertices=points.map(([x,y,alt])=>camera(x,y,alt||0)),cut=[];
      for(let i=0;i<vertices.length;i++){
        const a=vertices[(i+vertices.length-1)%vertices.length],b=vertices[i];
        if((a.z<3)!==(b.z<3)){const t=(3-a.z)/(b.z-a.z);cut.push({x:a.x+t*(b.x-a.x),z:3,alt:a.alt+t*(b.alt-a.alt)});}
        if(b.z>=3)cut.push(b);
      }
      if(cut.length<3)return;
      c.beginPath();cut.forEach((p,i)=>{const x=f*p.x/p.z,y=f*(height-p.alt)/p.z;if(i)c.lineTo(x,y);else c.moveTo(x,y);});
      c.closePath();c.fillStyle=color;c.fill();
    }
    const colors=['#7e896b','#879070','#687e68','#86947c','#747f64','#798463','#62775e'];
    const tile=1.6,ix=Math.floor(s.position.x/tile),iy=Math.floor(s.position.y/tile);
    const field=s.visualRunway||s.base;
    const rise=(x,y)=>clamp((Math.hypot(x-field.x,y-field.y)-2.5)/6,0,1)*
      (135+90*Math.sin(x*.41)*Math.cos(y*.37)+54*Math.sin(x*.61+y*.17));
    const patches=[];
    for(let y=iy-5;y<=iy+5;y++)for(let x=ix-5;x<=ix+5;x++){
      const ix=x*tile,iy=y*tile,cx=ix+tile/2,cy=iy+tile/2;
      if(camera(cx,cy).z < -2400)continue;
      const seed=Math.abs((x*73856093)^(y*19349663));
      const corners=[[ix+.012,iy+.012],[ix+tile-.02,iy+.022],[ix+tile-.02,iy+tile-.02],[ix+.012,iy+tile-.03]];
      patches.push({z:camera(cx,cy).z,coords:corners.map(([tx,ty])=>[tx,ty,rise(tx,ty)]),color:colors[seed%colors.length]});
    }
    patches.sort((a,b)=>b.z-a.z);for(const cell of patches)polygon(cell.coords,cell.color);
    const r=field,angle=r.heading*rad,metres=1852;
    const rw=(long,offset)=>[r.x+(Math.sin(angle)*long+Math.cos(angle)*offset)/metres,r.y+(-Math.cos(angle)*long+Math.sin(angle)*offset)/metres];
    const strip=(a,b,l,u,color)=>polygon([rw(a,l),rw(a,u),rw(b,u),rw(b,l)],color);
    const length=r.length||2200,half=(r.width||40)/2;
    strip(-35,length+35,-half-5,half+5,'#9c997d');strip(0,length,-half,half,'#4b504b');
    for(const side of [-1,1])strip(0,length,side*half-.35,side*half+.35,'#dfddc9');
    for(let at=60;at<length;at+=110)strip(at,Math.min(length-8,at+46),-.7,.7,'#e4e1ca');
    for(let d=-half+4;d<half-1;d+=3)strip(10,28,d,d+1.4,'#e4e1ca');
    if(locator&&Number.isFinite(locator.x)&&Number.isFinite(locator.y)){
      const distance=Math.hypot(locator.x-s.position.x,locator.y-s.position.y);
      if(distance<=25){
        const course=locator.trueHeading*rad;
        const project=(ahead,across)=>{
          const x=locator.x+ahead*Math.sin(course)+across*Math.cos(course);
          const y=locator.y-ahead*Math.cos(course)+across*Math.sin(course);
          const v=camera(x,y,rise(x,y));return v.z<3?null:[f*v.x/v.z,f*(height-v.alt)/v.z];
        };
        // Start with four-mile intervals. Add the intermediate chevrons as their projected spacing permits.
        const origin=project(-1,0),next=project(-2,0);
        const gap=origin&&next?Math.hypot(origin[0]-next[0],origin[1]-next[1]):0;
        const interval=gap>=10?1:gap>=5?2:4;
        c.save();c.strokeStyle='#63e3eb';c.fillStyle='#63e3eb';c.lineWidth=1.5;c.textAlign='left';c.font='8px sans-serif';
        for(let n=interval;n<=10;n+=interval){
          const vertices=[project(-n-.12,-.14),project(-n,0),project(-n-.12,.14)];
          if(vertices.some(p=>!p))continue;
          c.beginPath();vertices.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
          const side=(s.position.x-locator.x)*Math.cos(course)+(s.position.y-locator.y)*Math.sin(course);
          const label=vertices[side<0?2:0];c.fillText(String(n),label[0]+(side<0?2:-7),label[1]);
        }
        c.restore();
      }
    }
    if(obstacles){
      for(const [dx,dy,heightM] of [[1.6,-1.3,68],[3.1,.9,98],[-2.5,2.1,85],[-1.2,-2.6,75]]){
        const point=camera(r.x+dx,r.y+dy);if(point.z<60||point.z>18000)continue;
        const x=f*point.x/point.z,bottom=f*height/point.z,top=f*(height-heightM)/point.z;
        if(Math.abs(x)>w*.7)continue;
        c.strokeStyle='#ecba62';c.lineWidth=1.5;c.beginPath();c.moveTo(x-2,bottom);c.lineTo(x,top);c.lineTo(x+2,bottom);c.stroke();
        c.fillStyle='#fff7b9';c.fillRect(x-1,top-1,2,2);
      }
    }
  }
  function drawTerrain(c,w,h,f,obstacles=false,locator=null){terrainLayer(c,state,w,h,f,obstacles,locator);}
  const headingLabel=v=>String(Math.round(wrap(v))%360||360).padStart(3,'0')+'°';
  function paint(){
    if(!ui)return;
    const s=state;
    drawScene(ui.canvas,s);
    ui.start.textContent=s.running?'Pausar voo':s.elapsed?'Retomar voo':'Iniciar voo';
    ui.start.setAttribute('aria-pressed',String(s.running));
    ui.mode.textContent=s.running?(s.onGround?'Em solo':'Em voo'):'Pausado';
    ui.datum.textContent=((s.visualRunway||s.base).label||'Pista do cenário')+' · Cenário visual sintético';
    ui.heading.textContent=headingLabel(avionics().actualHeading??s.heading);
    ui.altitude.textContent=Math.round(s.altitude).toLocaleString('pt-BR');ui.speed.textContent=Math.round(s.speed);
    ui.vs.textContent=(s.vs>0?'+':'')+(Math.round(s.vs/10)*10).toLocaleString('pt-BR');
    const seconds=Math.floor(s.elapsed);
    ui.clock.textContent=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(i=>String(i).padStart(2,'0')).join(':');
    ui.throttle.value=Math.round(s.throttle);ui.throttleOut.textContent=Math.round(s.throttle)+'%';
    ui.trim.value=Math.round(s.trim*100);ui.trimOut.textContent=Math.round(s.trim*100)+'%';
    const park=globalThis.AirframeSim?.state?.park;
    ui.brake.setAttribute('aria-pressed',String(park||s.brake>0));ui.brake.textContent=park?'Estacionamento':s.brake?'Freio aplicado':'Freio solto';
    ui.trim.disabled=!!globalThis.AirframeSim?.state?.trimInterrupt;
    ui.rate.value=String(s.speedFactor);
    ui.stick.style.left=(50+42*s.rollInput)+'%';ui.stick.style.top=(50+42*s.pitchInput)+'%';
  }
  function element(tag,cls,parent,txt){
    const n=document.createElement(tag);if(cls)n.className=cls;if(txt)n.textContent=txt;
    if(tag==='button')n.type='button';parent.append(n);return n;
  }
  function mount(node){
    if(host===node&&ui)return;
    if(host)destroy();host=node;
    const section=element('section','fd-deck',node);section.setAttribute('aria-label','Simulador de voo');
    const tools=element('div','fd-tools',section),title=element('h3','',tools,'Simulação de voo');
    const mode=element('span','fd-state',title),buttons=element('div','fd-buttons',tools);
    const start=element('button','fd-start',buttons,'Iniciar voo');
    const rate=element('select','',buttons);rate.setAttribute('aria-label','Velocidade do tempo');
    [1,2,4].forEach(v=>rate.add(new Option(v+'×',String(v))));
    const preset=element('select','',buttons);preset.setAttribute('aria-label','Posição para reiniciar');
    preset.add(new Option('Em voo','air'));preset.add(new Option('Na pista','ground'));
    const restore=element('button','',buttons,'Reposicionar');restore.title='Reiniciar o voo na posição escolhida';
    const body=element('div','fd-body',section),screen=element('div','fd-view',body);
    const canvas=element('canvas','',screen);canvas.setAttribute('aria-label','Vista frontal sintética com horizonte, terreno e pista do exercício');
    const datum=element('span','fd-datum',screen);
    const data=element('div','fd-instruments',screen);
    const read=(l,u)=>{const item=element('div','',data);element('small','',item,l);const n=element('strong','',item);element('span','',item,u);return n;};
    const heading=read('HDG',''),speed=read('IAS','kt'),altitude=read('ALT','ft'),vs=read('V/S','ft/min');
    const controls=element('div','fd-controls',body),stickGroup=element('div','fd-stick-group',controls);
    element('div','fd-label',stickGroup,'Manche');
    const pad=element('div','fd-pad',stickGroup);pad.tabIndex=0;pad.setAttribute('role','group');pad.setAttribute('aria-label','Manche. Setas esquerda e direita para inclinar. Seta para baixo para cabrar, para cima para picar.');
    const stick=element('span','fd-stick',pad);
    const sliders=element('div','fd-sliders',controls);
    const slider=(name,value,min,max,step)=>{
      const line=element('label','fd-slider',sliders),header=element('span','fd-slider-head',line);
      element('span','',header,name);const out=element('output','',header);
      const input=element('input','',line);input.type='range';input.min=min;input.max=max;input.step=step;input.value=value;
      input.setAttribute('aria-label',name);return [input,out];
    };
    const [throttle,throttleOut]=slider('Potência',64,0,100,1);
    const [trim,trimOut]=slider('Compensador',0,-100,100,1);
    const floor=element('div','fd-foot-controls',sliders),brake=element('button','',floor,'Freio solto');
    const clock=element('output','fd-clock',floor);
    const note=element('details','fd-keys',section);element('summary','',note,'Comandos e referência');
    const p=element('p','',note,'Arraste o manche. Puxe para cabrar e empurre para picar. Com a área de voo em foco, use as setas para o manche, W/S para potência, [ e ] para compensar e B para frear enquanto pressionado. Nos seletores HDG, ALT, BARO e DN/UP do painel, use a roda, arraste verticalmente ou use as setas. Shift no ALT muda de 100 para 1.000 ft. Home sincroniza HDG ou seleciona STD no BARO. A cinemática e o terreno são simplificados para familiarização.');
    const ref=element('a','',p,' Pilot’s Guide · AFCS, pp. 649–665 ↗');ref.href='assets/pilots-guide.pdf#page=669';ref.target='_blank';ref.rel='noopener';
    ui={section,start,mode,canvas,datum,heading,speed,altitude,vs,throttle,throttleOut,trim,trimOut,brake,rate,clock,stick,brakeHeld:false};
    if(!state.elapsed){
      Object.assign(state,createState('air',baseFromRoute(routeState())));
      if(routeState().position)state.position={...routeState().position};
      const a=avionics();state.altitude=Number.isFinite(a.actualAltitude)?a.actualAltitude:state.altitude;
      state.heading=wrap(Number.isFinite(a.actualHeading)?a.actualHeading+(state.base.variation||0):state.base.heading);
      state.speed=a.actualIAS??state.speed;velocity(state);lastSource={...state.position};
    }
    start.onclick=()=>{if(state.running)pause();else play();pad.focus({preventScroll:true});};
    restore.onclick=()=>reset(preset.value);
    rate.onchange=()=>{state.speedFactor=Number(rate.value);};
    throttle.oninput=()=>setControl('throttle',throttle.value);
    trim.oninput=()=>setControl('trim',Number(trim.value)/100);
    brake.onclick=()=>{if(globalThis.AirframeSim?.state?.park){globalThis.AirframeSim.setPark(false);state.brake=0;}else state.brake=1-state.brake;paint();};
    const stickAt=e=>{const r=pad.getBoundingClientRect();boundInput(state,'rollInput',(e.clientX-r.left-r.width/2)/(r.width*.42));
      boundInput(state,'pitchInput',(e.clientY-r.top-r.height/2)/(r.height*.42));paint();};
    pad.onpointerdown=e=>{pad.focus({preventScroll:true});pad.setPointerCapture(e.pointerId);stickAt(e);};
    pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))stickAt(e);};
    pad.onlostpointercapture=()=>{state.pitchInput=state.rollInput=0;paint();};
    const keys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyS','BracketRight','BracketLeft','KeyB'];
    ui.down=e=>{if(!keys.includes(e.code)||e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]'))return;
      if(!section.contains(document.activeElement)||['INPUT','SELECT','BUTTON'].includes(e.target.tagName))return;
      e.preventDefault();heldKeys.add(e.code);
      if(e.code==='KeyB'){state.brake=1;ui.brakeHeld=true;}
      updateKeys(0);paint();
    };
    ui.up=e=>{if(!heldKeys.delete(e.code))return;
      if(e.code==='KeyB'){state.brake=0;ui.brakeHeld=false;}
      if(e.code==='ArrowUp'||e.code==='ArrowDown')state.pitchInput=0;
      if(e.code==='ArrowLeft'||e.code==='ArrowRight')state.rollInput=0;
      updateKeys(0);paint();
    };
    ui.visibility=()=>{if(document.hidden)pause();};ui.blur=()=>{releaseKeys();paint();};
    ui.keyBlur=e=>{if(!section.contains(e.relatedTarget))ui.blur();};
    window.addEventListener('keydown',ui.down);window.addEventListener('keyup',ui.up);
    window.addEventListener('blur',ui.blur);document.addEventListener('visibilitychange',ui.visibility);
    section.addEventListener('focusout',ui.keyBlur);
    ui.resizer=typeof ResizeObserver==='function'?new ResizeObserver(paint):null;ui.resizer?.observe(screen);
    window.addEventListener('flight-change',applyFmsPosition);window.addEventListener('airframe-change',paint);shareAircraft();paint();
  }
  function setControl(key,value){
    if(!['throttle','trim','brake','rollInput','pitchInput'].includes(key)||!Number.isFinite(Number(value)))return false;
    if(key==='trim'&&globalThis.AirframeSim?.state?.trimInterrupt)return false;
    boundInput(state,key,value);if(!state.running&&key==='throttle')globalThis.CockpitPanel?.tick?.();paint();return true;
  }
  function setWind(direction,speed){
    if(!Number.isFinite(direction)||!Number.isFinite(speed)||speed<0||speed>100)return false;
    state.windDirection=wrap(direction);state.windSpeed=speed;velocity(state);globalThis.CockpitPanel?.tick?.();paint();return true;
  }
  function adjustPitchReference(delta){state.heldPitch=clamp(state.heldPitch+delta,-20,20);return state.heldPitch;}
  function destroy(){
    if(!ui)return;pause();ui.resizer?.disconnect();
    window.removeEventListener('keydown',ui.down);window.removeEventListener('keyup',ui.up);window.removeEventListener('blur',ui.blur);
    document.removeEventListener('visibilitychange',ui.visibility);window.removeEventListener('flight-change',applyFmsPosition);window.removeEventListener('airframe-change',paint);ui.section.remove();ui=null;host=null;
  }
  return {mount,destroy,state,play,pause,reset,setControl,setWind,adjustPitchReference,drawTerrain,createState,step,bearing};
})();
