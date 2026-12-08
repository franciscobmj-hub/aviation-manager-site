/* Locations are measured in page coordinates on the Pilatus PC-12 PRO cockpit poster.
   Instrument faces and surrounding hardware are drawn at the current output resolution. */
globalThis.CockpitPanel = (() => {
  'use strict';
  const green='#60fa65', magenta='#ec65e7', cyan='#85daf2', white='#f1f4f3';
  const page = {width:4824.51,height:4035.70};
  const flightDeck = [382,363,4380,1978];
  const baseViews = {
    painel: {name:'Painel',rect:flightDeck},
    poster: {name:'Cabine completa',rect:[360,360,4410,3700]},
    piloto: {name:'Piloto',rect:[895,790,1910,1480]},
    centro: {name:'MFD',rect:[1925,790,2925,1480]},
    copiloto: {name:'Copiloto',rect:[2910,790,3925,1480]},
    consoles: {name:'SDUs',rect:[2000,1450,2835,1955]},
    afcs: {name:'AFCS',rect:[1730,470,3085,730]},
    pedestal: {name:'Pedestal',rect:[1930,1925,2905,3420]},
    eletrico: {name:'Elétrico',rect:[550,3010,1943,3688]},
    disjuntores: {name:'Disjuntores',rect:[570,2035,4250,2783]},
    ccd: {name:'CCD',rect:flightDeck}
  };
  const surfaces = {
    PPFD:{size:[640,400],bounds:[969.815,885.826,869.987,515.912]},
    MFD:{size:[640,400],bounds:[1990.312,892.561,871.782,518.209]},
    CPFD:{size:[640,400],bounds:[2993.994,885.826,869.987,515.912]},
    SDU1:{size:[360,590],bounds:[2076,1538,265,359]},
    SDU2:{size:[360,590],bounds:[2488,1539,264,357]}
  };
  const instances = new Set();
  function el(tag, cls, parent) {
    const node=document.createElement(tag);
    if (cls) node.className=cls;
    if (parent) parent.append(node);
    return node;
  }
  function rect(p,x,y,w,h,color) { p.fillStyle=color;p.fillRect(x,y,w,h); }
  function text(p,value,x,y,sz,color=white,align='left',bold=false) {
    p.fillStyle=color;p.font=(bold?'600 ':'400 ')+sz+'px Arial, Helvetica, sans-serif';
    p.textAlign=align;p.textBaseline='middle';p.fillText(String(value),x,y);
  }
  function path(p,pts,stroke,width=1,fill=null,close=false) {
    p.beginPath();pts.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));if(close)p.closePath();
    if(fill){p.fillStyle=fill;p.fill();} if(stroke){p.strokeStyle=stroke;p.lineWidth=width;p.stroke();}
  }
  function arc(p,cx,cy,r,start,end,stroke,weight=1,fill=null) {
    p.beginPath();p.arc(cx,cy,r,start,end);
    if(fill){p.fillStyle=fill;p.fill();}if(stroke){p.lineWidth=weight;p.strokeStyle=stroke;p.stroke();}
  }
  function head(value) { const n=Math.round(Number(value)||0);return String((n%360+360)%360||360).padStart(3,'0')+'°'; }
  function targetID(value) { return typeof value==='string'?value:(value?.id||value?.to||null); }
  function fromState(s) { return {a:s?.avionics||{},f:s?.flight||{},w:s?.windows||{}}; }
  function canvasPaint(node,fn) {
    const {w,h,canvas}=node;
    const ww=node.pixelWidth||w,hh=node.pixelHeight||h;
    if(canvas.width!==ww||canvas.height!==hh){canvas.width=ww;canvas.height=hh;}
    const p=canvas.getContext('2d'); if(!p)return;
    p.setTransform(ww/w,0,0,hh/h,0,0);p.lineJoin='round';p.lineCap='round';
    p.save();fn(p,w,h);p.restore();
  }
  function navigationInstrument(f,a,settings,aux){
    const nav=f.navGuidance||{},ap=nav.approach,position=f.position,target=f.target;
    const variation=f.magneticVariation??globalThis.FlightDeck?.state?.base?.variation??0;
    const magnetic=value=>(value-variation+720)%360;
    const brg=(p,q)=>p&&q&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(q.x)&&Number.isFinite(q.y)&&
      Math.hypot(q.x-p.x,q.y-p.y)>1e-5?magnetic(Math.atan2(q.x-p.x,p.y-q.y)*180/Math.PI):null;
    const source=settings.cdi||'FMS';
    const final=Boolean(ap?.active&&ap.interceptable&&ap.alongTrackNm>=0&&Number.isFinite(ap.courseTrue)&&Number.isFinite(ap.crossTrackNm));
    const steerFinal=final&&ap.type==='RNAV';
    const received={};
    function receiver(key){
      if(!Object.hasOwn(received,key))received[key]=globalThis.RadioNav?.signal(key,{flight:f,position,altitudeFt:a.actualAltitude,variation})||null;
      return received[key];
    }
    const pointers=[settings.brg1,settings.brg2].map((name,index)=>{
      const result={name:name||'OFF',number:index+1,bearing:null,info:''};
      if(name==='FMS'){result.bearing=brg(position,target);result.info=target?.id||'';}
      else if(name==='ADF'){
        const r=aux?.adf;if(Number.isFinite(r?.bearingMag)){result.bearing=r.bearingMag;result.info=r.ident||'';}
      }else if(name==='NAV1'||name==='NAV2'){
        const rx=receiver(name);
        if(rx?.valid&&rx.kind==='VOR'){result.bearing=rx.bearingMag;result.info=rx.ident;}
        const dme=aux?.[name==='NAV1'?'DME1A':'DME1B'];
        if(dme?.ident&&Number.isFinite(dme.distanceNm)){
          result.info=[result.info,(dme.mode==='HOLD'?'HOLD ':'DME ')+dme.ident+' '+dme.distanceNm.toFixed(1)+' NM'].filter(Boolean).join(' / ');
        }
      }
      return result;
    });
    const out={source,pointers,course:null,normalized:0,xte:0,scale:source==='FMS'?2:0,label:source,color:magenta,vertical:null,to:true};
    if(source!=='FMS'){
      const rx=receiver(source);out.color=green;
      if(!rx?.valid){
        out.label=source+' —';
        out.selectedCourse=globalThis.RadioNav?.state?.courses[source];
        return out;
      }
      out.label=rx.kind+' '+source.slice(-1);out.course=rx.courseMag;out.normalized=rx.deviationDots/2;
      out.xte=rx.crossTrackNm;out.to=rx.toFrom!=='FROM';
      if(rx.glideslope?.valid)out.vertical={label:'GS',color:green,ratio:rx.glideslope.deviationDots/2};
      return out;
    }
    if(steerFinal){
      out.course=magnetic(ap.courseTrue);out.xte=ap.crossTrackNm;
      out.label='RNAV';out.scale=.3;out.normalized=-out.xte/out.scale;
      if(Number.isFinite(ap.targetAltitudeFt)&&Number.isFinite(a.actualAltitude)){
        const fullScaleFt=Math.max(35,Math.max(0,ap.alongTrackNm)*6076.12*Math.tan(.7*Math.PI/180));
        out.vertical={label:'GP',color:out.color,ratio:(ap.targetAltitudeFt-a.actualAltitude)/fullScaleFt};
      }
    }else if(target&&Number.isFinite(nav.desiredTrackTrue)&&Number.isFinite(nav.crossTrackNm)){
      out.course=magnetic(nav.desiredTrackTrue);out.xte=nav.crossTrackNm;
      const terminal=position&&(f.points||[]).some(q=>q.type==='Airport'&&(q.id===f.route?.[0]||q.id===f.route?.at(-1))&&Math.hypot(q.x-position.x,q.y-position.y)<30);
      out.scale=terminal?1:2;out.normalized=-out.xte/out.scale;
      const bearing=brg(position,target);
      if(bearing!==null)out.to=Math.abs((bearing-out.course+540)%360-180)<90;
      out.label=f.navigationMode==='OBS'?'FMS OBS':'FMS';
    }
    if(f.navigationMode==='OBS'&&Number.isFinite(f.obsCourseMag))out.selectedCourse=f.obsCourseMag;
    return out;
  }
  function drawCourse(p,n,cx,cy,r,up,embedded){
    if(!Number.isFinite(n.course))return;
    const width=r*.44,deflection=Math.max(-1,Math.min(1,n.normalized))*width;
    p.save();p.translate(cx,cy);
    if(embedded){
      p.rotate((n.course-up)*Math.PI/180);
      path(p,[[0,-r*.80],[0,-r*.33]],n.color,2.1);path(p,[[0,r*.33],[0,r*.80]],n.color,2.1);
      path(p,[[-4,-r*.62],[0,-r*.81],[4,-r*.62]],null,0,n.color,true);
      path(p,[[deflection,-r*.30],[deflection,r*.30]],n.color,2.8);
      const sign=n.to?-1:1;path(p,[[-3,sign*r*.38],[0,sign*r*.48],[3,sign*r*.38]],null,0,n.color,true);
    }else{
      rect(p,-width-7,-6,width*2+14,12,'#18272adb');
      path(p,[[0,-4],[0,4]],white,1);path(p,[[deflection,-5],[deflection,5]],n.color,2.6);
    }
    for(const i of [-2,-1,1,2])arc(p,width*i/2,0,1.25,0,Math.PI*2,white,.9);
    p.restore();
  }
  function drawBearing(p,n,cx,cy,r,up){
    if(!Number.isFinite(n.bearing))return;
    p.save();p.translate(cx,cy);p.rotate((n.bearing-up)*Math.PI/180);
    const tip=-r*.82,tail=r*.81;
    if(n.number===1){
      path(p,[[0,tail],[0,r*.43]],pfdGreen,1.3);path(p,[[0,-r*.43],[0,tip]],pfdGreen,1.3);
      path(p,[[-4,tip+6],[0,tip],[4,tip+6]],pfdGreen,1.3);
    }else{
      path(p,[[-2,tail],[-2,r*.43]],pfdGreen,1);path(p,[[2,tail],[2,r*.43]],pfdGreen,1);
      path(p,[[-2,-r*.43],[-2,tip+7],[-5,tip+7],[0,tip],[5,tip+7],[2,tip+7],[2,-r*.43]],pfdGreen,1);
    }
    p.restore();
  }
  function drawVerticalPath(p,n){
    if(!n)return;
    const x=437,y=125,span=42,delta=Math.max(-1,Math.min(1,n.ratio));
    rect(p,x-5,y-span-15,10,span*2+18,'#18272abd');text(p,n.label,x,y-span-10,7,n.color,'center',true);
    path(p,[[x-6,y],[x+6,y]],white,1);
    for(const i of [-2,-1,1,2])arc(p,x,y+i*span/2,1.9,0,Math.PI*2,white,.9);
    const pointer=y-delta*span;path(p,[[x-5,pointer],[x,pointer-4],[x+5,pointer],[x,pointer+4]],n.color,1,n.color,true);
  }
  // Pilot's Guide Rev. A, Figs. 2-1 to 2-4, 2-9, 2-13 and 7-35/39.
  // Coordinates use the 640 × 400 PFW image. Both screens share this geometry.
  const pfdInk = '#f8f8f4', pfdPlate = 'rgba(43,43,43,.72)';
  const pfdMagenta = '#d990d5', pfdCyan = '#7cdef1', pfdGreen = '#81c869';
  const within = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
  function pfdBox(p,x,y,w,h,fill=pfdPlate,r=2){
    p.beginPath();p.roundRect(x,y,w,h,r);p.fillStyle=fill;p.fill();
  }
  function selectionBug(p,x,y,facing,filled=true,color=pfdInk){
    p.save();p.translate(x,y);p.scale(facing,1);
    path(p,[[-4,-5],[1,-5],[1,-2],[4,0],[1,2],[1,5],[-4,5]],color,.75,filled?color:null,true);
    p.restore();
  }
  function tapeDrum(p,speed,value){
    const y=125, right=speed?152:492, step=speed?1:20;
    const drumWidth=speed?10:16, row=12;
    const left=speed?126:444, drum=right-drumWidth, tip=speed?160:left;
    const shell=speed?[[left,y-9],[drum,y-9],[drum,y-16],[right,y-16],[right,y-4],[tip,y],[right,y+4],[right,y+16],[drum,y+16],[drum,y+9],[left,y+9]]:
      [[tip,y],[left+7,y-4],[left+7,y-9],[drum,y-9],[drum,y-16],[right,y-16],[right,y+16],[drum,y+16],[drum,y+9],[left+7,y+9],[left+7,y+4]];
    path(p,shell,'#d0d2d3',.7,'#1b1d1e',true);
    const v=Math.abs(value), cursor=v/step,idx=Math.floor(cursor),shift=(cursor-idx)*row;
    p.save();p.beginPath();p.rect(drum,y-15,drumWidth,30);p.clip();
    for(let i=-2;i<=2;i++){
      const n=(idx+i)*step;if(n<0)continue;
      const digits=speed?String(n%10):String(n%100).padStart(2,'0');
      text(p,digits,right-.4,y-i*row+shift,speed?14:12,pfdInk,'right');
    }
    p.restore();
    const leading=Math.floor(v/(speed?10:100));
    text(p,(value<0?'−':'')+(leading||!speed?leading:''),drum-.4,y+.4,15,pfdInk,'right');
  }
  function drawTapes(p,a,setting,cfg,sim,overspeed,unusual){
    const ias=Number.isFinite(a.actualIAS)?a.actualIAS:0;
    const alt=cfg.casExample?a.actualAltitude:globalThis.FlightWeather?.indicated?.(a.actualAltitude??0,setting)??a.actualAltitude??0;
    const vs=a.actualVS||0, speedGain=1.52, heightGain=.107, y=125, top=64, bottom=187;
    const sy=v=>y-(v-ias)*speedGain, ay=v=>y-(v-alt)*heightGain;
    const tapeTint='rgba(39,42,61,.44)';
    p.save();p.beginPath();p.rect(122,top,38,bottom-top);p.clip();
    rect(p,122,top,38,bottom-top,tapeTint);
    for(let v=Math.max(30,Math.ceil((ias-45)/10)*10);v<=ias+45;v+=10){
      const yy=sy(v);text(p,v,150,yy,10.8,pfdInk,'right');path(p,[[152,yy],[160,yy]],pfdInk,1.1);
    }
    p.restore();
    p.save();p.beginPath();p.rect(444,top,49,bottom-top);p.clip();rect(p,444,top,49,bottom-top,tapeTint);
    for(let v=Math.floor((alt-650)/100)*100;v<alt+650;v+=100){
      const yy=ay(v),major=v%500===0;
      path(p,[[445,yy],[major?453:448,yy]],pfdInk,1);
      if(major)text(p,v,491,yy,10.5,pfdInk,'right');
    }
    p.restore();
    // Vspeed references attach to the respective speed, with shared labels for coincident bugs.
    const groups=new Map();
    for(const [name,b] of Object.entries(a.bugs||{}))if(b.enabled&&Number.isFinite(b.speed)){
      const list=groups.get(b.speed)||[];list.push(name.replace(/^V/i,'').toUpperCase());groups.set(b.speed,list);
    }
    for(const [v,labels] of groups){
      const yy=sy(v);if(yy<top+2||yy>bottom-2)continue;
      path(p,[[163,yy],[169,yy]],pfdInk,1);text(p,labels.join(''),171,yy,8.5,pfdCyan);
    }
    if(cfg.casExample){
      // A-1: flap limit markers at 165 and 130 KT, and the gear marker at 180 KT.
      for(const [speed,label,color] of [[180,'G',pfdInk],[165,'15',pfdCyan],[130,'30/40',pfdInk]]){
        const yy=sy(speed);
        path(p,[[162,yy],[169,yy]],color,.95);text(p,label,172,yy,8,color);
      }
      path(p,[[153,sy(180)-2.5],[157,sy(180)],[153,sy(180)+2.5],[153,sy(180)-2.5]],pfdInk,.8);
      pfdBox(p,444,51,49,14,'#223c5b');selectionBug(p,448,58,.55);text(p,'– – – –',472,58,9.4,pfdInk,'center');
    }
    const speed=cfg.casExample?{value:a.ias,unit:'IAS'}:globalThis.AvionicsApp?.reference?.('ias');
    const selectedIAS=cfg.casExample?a.ias:globalThis.AvionicsApp?.selectedIAS?.()??a.ias;
    if(Number.isFinite(selectedIAS)&&Number.isFinite(speed?.value)){
      const v=within(sy(selectedIAS),top+4,bottom-4);
      selectionBug(p,157,v,-1);
      const value=speed.unit==='Mach'?'M'+speed.value.toFixed(3).replace(/^0/,''):String(Math.round(speed.value));
      pfdBox(p,122,51,38,14,'rgba(31,49,72,.86)');selectionBug(p,125.5,58,-.55);text(p,value,144,58,10.5,pfdInk,'center');
    }
    if(overspeed){pfdBox(p,122,51,38,14,'#ecb24a');text(p,overspeed,141,58,8,'#171717','center',true);}
    if(!unusual&&Number.isFinite(a.altitude)){
      selectionBug(p,448,within(ay(a.altitude),top+3,bottom-3),1);
      const approachBand=Math.abs(a.altitude-alt)>200&&Math.abs(a.altitude-alt)<=1000;
      const labelInk=approachBand?'#242424':pfdCyan;
      pfdBox(p,444,51,49,14,approachBand?pfdInk:'#202a33');selectionBug(p,448,58,.55,true,labelInk);text(p,a.altitude,472,58,12.5,labelInk,'center',true);
    }
    const acceleration=sim?.accelerationKtPerSec;
    if(Number.isFinite(acceleration)&&Math.abs(acceleration)>.01)path(p,[[160,y],[160,within(sy(ias+6*acceleration),top,bottom)]],pfdInk,1.8);
    if(Math.abs(vs)>0)path(p,[[444,y],[444,within(ay(alt+vs/10),top,bottom)]],pfdInk,1.8);
    tapeDrum(p,true,ias);tapeDrum(p,false,alt);
    const press=setting.std?'STD':a.baroUnit==='HPA'?Math.round((setting.baro??29.92)*33.86389)+' HPA':Number(setting.baro??29.92).toFixed(2)+' IN';
    if(!unusual){pfdBox(p,444,186,49,14);text(p,press,468.5,193.5,9.4,pfdInk,'center');}
    pfdBox(p,493,86,23,79,tapeTint,0);
    for(let t=-6;t<=6;t++){
      const yy=y-t*6;
      path(p,[[494,yy],[t%2===0?500:497,yy]],pfdInk,1);
      if(t!==0&&t%2===0)text(p,Math.abs(t),506,yy,9,pfdInk,'center');
    }
    const vy=y-within(vs/1000,-6,6)*6;const hasDigits=Math.abs(vs)>100;
    const shape=hasDigits?[[493,vy],[501,vy-5],[526,vy-5],[526,vy+5],[501,vy+5]]:[[493,vy],[501,vy-5],[501,vy+5]];
    path(p,shape,'#b8babc',.75,'#202429',true);
    if(hasDigits)text(p,Math.round(Math.abs(vs)/50)*50,524,vy+.25,9.3,pfdInk,'right');
    if((a.guidance?.scenarioActive?a.guidance.activeVertical:a.vertical)==='VS'&&Number.isFinite(a.vs)){
      pfdBox(p,494,70,34,13);text(p,a.vs,511,76.5,9.5,pfdMagenta,'center');
    }
    if(cfg.metersOverlay){
      pfdBox(p,444,39,49,12);text(p,Math.round((a.altitude??0)*.3048)+' M',469,45,9.4,pfdInk,'center');
      pfdBox(p,446,139,46,11);text(p,Math.round(alt*.3048)+' M',468,144.5,9,pfdInk,'center');
    }
    if(!unusual&&a.minimums?.mode&&a.minimums.mode!=='OFF'){
      const altMin=a.minimums.value;if(a.minimums.mode==='BARO'&&Number.isFinite(altMin)&&ay(altMin)>=top&&ay(altMin)<=bottom)selectionBug(p,447,ay(altMin),1,false);
      pfdBox(p,378,202,48,16);text(p,a.minimums.mode==='BARO'?'BARO':'RA',381,210,7,pfdInk);text(p,altMin,423,210,10,pfdInk,'right');
    }
  }
  // HSI, turn-rate scale and bearing windows: Guide Figs. 2-19 to 2-32; 7-11/17/24/42.
  function compass(p,cx,cy,r,a,settings,cfg,f,n,unusual,display){
    const sim=globalThis.FlightDeck?.state, variation=f.magneticVariation??sim?.base?.variation??0;
    const trackUp=cfg.orientation==='Track'&&sim?.groundSpeed>1;
    const hdg=trackUp?(sim.trackTrue-variation+360)%360:(a.actualHeading??0);
    const guide=a.guidance?.scenarioActive?a.guidance:a;
    const active=String(guide.activeLateral||guide.lateral||''), armed=String(guide.armedLateral||'');
    const modeColor=names=>names.includes(active)?pfdMagenta:names.includes(armed)?pfdCyan:pfdInk;
    const headingColor=modeColor(['HDG','TRK']), courseColor=modeColor(['NAV','FMS','VOR','LOC','VAPP','BC','GPS']);
    n.color=courseColor;
    const fmt=cfg.hsiMap||cfg.hsiTraffic?parseInt(cfg.hsiFormat||'360',10):360;
    const part=fmt===120||fmt===180, half=part?fmt*Math.PI/360:Math.PI;
    // The arc views retain the heading readout and expose a larger scale ahead.
    if(part){r=fmt===120?118:96;cy=244+r;}
    const cardTop=cy-r;
    p.save();p.beginPath();p.rect(cx-86,238,172,135);p.clip();
    p.beginPath();if(part)p.moveTo(cx,cy);
    p.arc(cx,cy,r,-Math.PI/2-half,-Math.PI/2+half);p.closePath();p.fillStyle=cfg.casExample?'#697141':'#40362e';p.fill();
    if(cfg.hsiMap&&f.position){
      p.save();p.clip();
      const up=(hdg+variation)*Math.PI/180,co=Math.cos(up),si=Math.sin(up);
      const range=Number(cfg.hsiRange)||Number(f.hsiRange)||50;
      const project=pt=>{const dx=pt.x-f.position.x,dy=pt.y-f.position.y;return [cx+(dx*co+dy*si)*r/range,cy+(-dx*si+dy*co)*r/range];};
      const pts=f.points||[],lookup=id=>pts.find(q=>q.id===id);
      const route=(f.route||[]).map(lookup).filter(Boolean);
      if(route.length>1)path(p,route.map(project),'#b7b5b3',1.1);
      if(f.target)path(p,[[cx,cy],project(f.target)],courseColor,1.3);
      for(const q of pts){
        const [x,y]=project(q);if(Math.hypot(x-cx,y-cy)>r-7)continue;
        const shape=q.type==='Airport'?[[x-3,y],[x,y-3],[x+3,y],[x,y+3]]:[[x,y-2],[x+2,y+2],[x-2,y+2]];
        path(p,shape,pfdInk,.75,q.type==='Airport'?'#4178a8':'#3b403f',true);text(p,q.id,x+4,y-4,6.4,pfdInk);
      }
      p.restore();
    }
    if(globalThis.GuideTraffic&&(cfg.hsiMap||cfg.hsiTraffic)){
      p.save();p.beginPath();if(part)p.moveTo(cx,cy);
      p.arc(cx,cy,r,-Math.PI/2-half,-Math.PI/2+half);p.closePath();p.clip();
      GuideTraffic.paintHsiOverlay(p,{cx,cy,r,heading:hdg,range:Number(cfg.hsiRange)||Number(f.hsiRange)||50,config:cfg,display});
      p.restore();
    }
    p.save();p.translate(cx,cy);
    for(let d=0;d<360;d+=5){
      const rel=(d-hdg+540)%360-180;if(part&&Math.abs(rel)>fmt/2+1)continue;
      p.save();p.rotate(rel*Math.PI/180);
      path(p,[[0,-r+1],[0,-r+(d%10===0?6:3)]],pfdInk,d%10===0?1.2:.8);
      if(d%30===0)text(p,({0:'N',90:'E',180:'S',270:'W'})[d]??d/10,0,-r+11,8.4,pfdInk,'center');
      p.restore();
    }
    const selected=(a.heading??hdg)-hdg;
    const bug=part?within((selected+540)%360-180,-fmt/2,fmt/2):selected;
    p.save();p.rotate(bug*Math.PI/180);path(p,[[-5,-r+1],[-1,-r+1],[0,-r+4],[1,-r+1],[5,-r+1],[4,-r+6],[-4,-r+6]],null,0,headingColor,true);p.restore();
    p.restore();
    if(!part){
      for(const angle of [0,45,90,135,180,225,270,315]){
        p.save();p.translate(cx,cy);p.rotate(angle*Math.PI/180);path(p,[[0,-r-3],[0,-r+1]],pfdInk,.7);p.restore();
      }
    }
    if(n.pointers.some(ptr=>ptr.name!=='OFF'))arc(p,cx,cy,r*.53,0,Math.PI*2,pfdInk,.75);
    for(const ptr of n.pointers)drawBearing(p,ptr,cx,cy,r,hdg);
    if(cfg.casExample){
      // The example has no active FMS leg. The white course pointer and open
      // scale dots remain drawn, with an empty gap for lateral deviation.
      const col=pfdInk;
      path(p,[[cx,cy-r*.38],[cx,cy-r*.86]],col,2.0);
      path(p,[[cx-r*.075,cy-r*.78],[cx,cy-r*.91],[cx+r*.075,cy-r*.78]],null,0,col,true);
      path(p,[[cx,cy+r*.38],[cx,cy+r*.90]],col,2);
      for(const step of [-2,-1,1,2])arc(p,cx+step*r*.20,cy,r*.035,0,Math.PI*2,col,1.05);
    }else if(cfg.cdi!==false)drawCourse(p,n,cx,cy,r,hdg,true);
    // Wings, fuselage and stabilizer are separate to retain their silhouette at small sizes.
    path(p,[[cx-.7,cy-8],[cx+.7,cy-8],[cx+1,cy-1],[cx+7.5,cy+1],[cx+7.5,cy+1.7],[cx+1,cy+1.2],[cx+.7,cy+5],[cx+3.2,cy+6.6],[cx-3.2,cy+6.6],[cx-.7,cy+5],[cx-1,cy+1.2],[cx-7.5,cy+1.7],[cx-7.5,cy+1],[cx-1,cy-1]],'#292c30',.6,pfdInk,true);
    p.restore();
    if(part||cfg.cdi===false)drawCourse(p,n,cx,part?225:212,40,hdg,false);
    const top=part?241:226;
    // Turn-rate marks above the card and the fixed current-heading index.
    p.save();p.translate(cx,cy);
    const scaleR=cy-top;
    p.beginPath();p.arc(0,0,scaleR+3,-1.99,-1.15);p.strokeStyle=pfdPlate;p.lineWidth=7;p.stroke();
    for(const angle of [-18,-9,9,18]){
      p.save();p.rotate(angle*Math.PI/180);path(p,[[0,-scaleR-5],[0,-scaleR+1]],pfdInk,1.2);p.restore();
    }
    p.restore();
    if(cfg.hsiMap||cfg.hsiTraffic){
      const mapRange=Number(cfg.hsiRange)||Number(f.hsiRange)||50;
      pfdBox(p,cx-82,266,30,12);text(p,mapRange+'NM',cx-67,272,8,pfdInk,'center');
    }
    const trackText=trackUp?'TRK ':'',hw=trackUp?29:17;
    path(p,[[cx-hw,top-4],[cx+hw,top-4],[cx+hw,top+11],[cx+3,top+11],[cx,top+16],[cx-3,top+11],[cx-hw,top+11]],'#c4c6c4',.8,'#232526',true);
    text(p,trackText+head(hdg),cx,top+4,trackUp?11:13,pfdInk,'center');
    if(!unusual)for(const [left,caption,value,color] of [[cx-83,trackUp?'TRK':'HDG',head(a.heading??hdg),headingColor],[cx+49,n.source==='FMS'&&f.navigationMode!=='OBS'?'DTK':'CRS',Number.isFinite(n.selectedCourse??n.course)?head(n.selectedCourse??n.course):'–––°',courseColor]]){
      pfdBox(p,left,part?228:217,31,22);text(p,caption,left+15.5,part?234:223,6.5,'#cac8c2','center');
      text(p,value,left+15.5,part?242:231,9.5,color,'center');
    }
    pfdBox(p,cx-83,351,30,19);text(p,n.label.replace(/ /g,''),cx-68,361,9.5,courseColor,'center');
    if(n.source==='FMS'&&n.scale>0){
      pfdBox(p,cx+51,351,31,20);text(p,'RNP',cx+66,357,7.6,pfdInk,'center');text(p,n.scale.toFixed(2),cx+66,366,9.6,pfdInk,'center');
    }
    if(n.scale>0&&Math.abs(n.normalized)>1)text(p,'XTK '+Math.abs(n.xte).toFixed(2)+'NM',cx,cy+18,9,pfdInk,'center');
  }
  function pfdSpread(w,h,limit){return Math.max(1,Math.min(limit,(h/400)/(w/640)));}
  function spreadAboutPfd(p,value){p.translate(303,0);p.scale(value,1);p.translate(-303,0);}
  function drawPFD(p,w,h,a,f,id,canResize=true,cas={}) {
    p.save();p.scale(w/640,h/400);
    const seat=id==='CPFD'?'copilot':'pilot',px=303,hy=125;
    if(cas.example){
      a={heading:360,actualHeading:360,actualIAS:160,actualAltitude:10000,actualVS:0,ias:130,actualPitch:0,actualBank:0,
        com1:{active:'136.975'},pfds:{[seat]:{cdi:'FMS',baro:29.92}},bugs:{},systems:{}};
      f={route:[],points:[],groundspeed:186,magneticVariation:0};
    }
    const setting=a.pfds?.[seat]||{};
    const cfg=cas.example?{hsiMap:true,hsiRange:1.5,wind:'Option 1',casExample:true}:globalThis.DeckPFD?.config?.(id)||{};
    const sim=cas.example?{groundSpeed:186,trueAirspeed:187,staticAirTemperature:-5,isaDeviation:0,heading:360,vs:0}:globalThis.FlightDeck?.state;
    const sensor=cas.example?{}:globalThis.ScenarioApp?.state?.pfds?.[seat]||{};
    const activeNav=navigationInstrument(f,a,setting,globalThis.NavAux?.indications?.());
    // This reference shows the 360° course and a centered CDI without an active waypoint.
    if(cas.example)activeNav.course=360;
    const q=cas.example?{}:globalThis.AfcsAlerts?.indications?.()||{};
    const guide=a.guidance?.scenarioActive?a.guidance:null, activeFD=guide?guide.fd:a.fd;
    const roll=Number(a.actualBank)||0,pitch=Number(a.actualPitch)||0;
    p.save();spreadAboutPfd(p,pfdSpread(w,h,1.45));
    // Attitude and roll scale: Figs. 2-1, 2-6 to 2-8, 2-40/43/58; FD formats: 7-8 to 7-15.
    const degree=7.7, unusual=pitch>30||pitch< -20||Math.abs(roll)>65;
    p.save();p.translate(px,hy);p.rotate(-roll*Math.PI/180);p.translate(0,pitch*degree);
    rect(p,-1500,-1600,3000,1600,'#0057a7');
    const land=p.createLinearGradient(0,0,0,360);land.addColorStop(0,'#755032');land.addColorStop(1,'#63432d');
    rect(p,-1500,0,3000,1600,land);
    if(cfg.svt&&cfg.svt!=='Off'&&sim){
      globalThis.FlightDeck.drawTerrain(p,640,400,165,cfg.svt==='Terrain & Obstacles'||cfg.obstacles===true,cfg.runwayLocator&&f.navGuidance?.approach?.active?f.navGuidance.approach.threshold:null);
      if(cfg.signs&&f.position)for(const apt of (f.points||[]).filter(q=>q.type==='Airport')){
        const dx=apt.x-f.position.x,dy=f.position.y-apt.y,d=Math.hypot(dx,dy);
        const angle=((Math.atan2(dx,dy)*180/Math.PI-sim.heading+540)%360)-180;
        if(d>=4.5&&d<=15&&Math.abs(angle)<34){
          const x=angle*5;pfdBox(p,x-15,-15,30,11);text(p,d<=8?apt.id:'APT',x,-9,8,pfdInk,'center');
          path(p,[[x-2,-4],[x,0],[x+2,-4]],pfdInk,.7);path(p,[[x,0],[x,3]],pfdInk,.7);
        }
      }
    }
    path(p,[[-1400,0],[1400,0]],pfdInk,1);
    if(cfg.horizonHeading){
      const hdg=a.actualHeading??0;
      for(let v=Math.ceil((hdg-60)/10)*10;v<=hdg+60;v+=10){
        const x=(v-hdg)*degree*.85;path(p,[[x,-2],[x,1.5]],pfdInk,.8);
        if(v%30===0)text(p,head(v).slice(0,-1),x,-7,8,pfdInk,'center');
      }
    }
    p.restore();
    // The ladder is clipped to the attitude viewport as it follows roll and pitch.
    p.save();p.beginPath();p.rect(px-113,59,226,162);p.clip();
    p.translate(px,hy);p.rotate(-roll*Math.PI/180);
    for(let tick=-80;tick<=80;tick+=2.5){
      if(!tick)continue;
      const y=(pitch-tick)*degree;
      if(Math.abs(y)>145)continue;
      const major=tick%10===0,mid=tick%5===0;
      if(!major&&(tick< -25||tick>45||!mid&&(tick< -20||tick>20)))continue;
      const span=major?34:mid?17:8;
      path(p,[[-span,y],[span,y]],pfdInk,major?1.2:1);
      if(mid){
        const side=tick>0?1:-1;
        for(const x of [-span,span])path(p,[[x,y],[x,y+side*2]],pfdInk,.8);
        text(p,Math.abs(tick),-span-5,y+.5,8.5,pfdInk,'right');text(p,Math.abs(tick),span+5,y+.5,8.5,pfdInk);
      }
    }
    if(unusual)for(const mark of [-70,-60,-50,-40,-30,50,60,70,80]){
      const y=(pitch-mark)*degree,sign=Math.sign(mark);
      if(Math.abs(y)>115)continue;
      path(p,[[-14,y-21*sign],[-7,y-21*sign],[0,y-6*sign],[7,y-21*sign],[14,y-21*sign],[4,y],[ -4,y]],null,0,'#ee3f24',true);
    }
    p.restore();
    // The scale rotates with the horizon; the aircraft-relative index stays centered.
    p.save();p.translate(px,hy);p.rotate(-roll*Math.PI/180);
    for(const d of [-60,-45,-30,-20,-10,10,20,30,45,60]){
      p.save();p.rotate(d*Math.PI/180);
      path(p,[[0,-84],[0,-84+(d%30===0?10:5)]],pfdInk,1);p.restore();
    }
    path(p,[[-5,-84],[5,-84],[0,-75]],null,0,pfdInk,true);
    p.restore();
    path(p,[[px,hy-73],[px-5.5,hy-63],[px+5.5,hy-63]],null,0,pfdInk,true);
    const slip=within(sim?.slipSkid??0,-1,1)*13;
    path(p,[[px-5+slip,hy-61],[px+5+slip,hy-61],[px+7+slip,hy-57],[px-7+slip,hy-57]],null,0,pfdInk,true);
    if(a.halfBank)arc(p,px,hy,73,-Math.PI/2-Math.PI/12,-Math.PI/2+Math.PI/12,'#87cd60',2.6);
    const dual=cfg.fdFormat==='Dual Cue',flightPath=cfg.fdFormat==='Flight Path';
    if(dual||flightPath){
      for(const sign of [-1,1]){
        const wing=[[px+sign*71,hy],[px+sign*37,hy],[px+sign*37,hy+12]];
        path(p,wing,'#333536',3.6);path(p,wing,pfdInk,2.5);
      }
      if(dual){rect(p,px-2.5,hy-2.5,5,5,'#202121');rect(p,px-1.5,hy-1.5,3,3,pfdInk);}
    }else{
      for(const sign of [-1,1]){
        const wing=[[px,hy],[px+sign*51,hy+13],[px+sign*23,hy+12]];
        path(p,wing,'#35383a',.8,pfdInk,true);
        path(p,[[px+sign*51,hy+13],[px+sign*23,hy+12],[px,hy]],'#aaaeb0',.6);
        path(p,[[px+sign*71,hy],[px+sign*88,hy]],'#34373a',3.6);
        path(p,[[px+sign*71,hy],[px+sign*88,hy]],pfdInk,2.4);
      }
    }
    if(activeFD&&!unusual){
      const command=sim?within(((sim.commandPitch??pitch)-pitch)*degree,-52,52):0;
      p.save();p.translate(px,hy-command);p.rotate(((sim?.commandBank??roll)-roll)*Math.PI/180);
      if(dual){
        path(p,[[-31,0],[31,0]],pfdMagenta,2);path(p,[[0,-32],[0,25]],pfdMagenta,2);
      }else if(flightPath){
        path(p,[[-28,0],[-4,0]],pfdMagenta,1.8);arc(p,0,0,3.6,0,Math.PI*2,pfdMagenta,1.8);path(p,[[4,0],[28,0]],pfdMagenta,1.8);
      }else for(const sign of [-1,1])path(p,[[0,-.6],[sign*51,8],[sign*51,12.5]],'#573d55',.7,pfdMagenta,true);
      p.restore();
    }
    const flightAngle=sim?Math.atan2(sim.vs/60,Math.max(1,(sim.groundSpeed??sim.speed)*1.68781))*180/Math.PI:0;
    if((cfg.fpm||flightPath)&&sim&&(sim.groundSpeed??0)>30){
      const drift=sim.groundSpeed>1?((sim.trackTrue-sim.heading+540)%360)-180:0;
      const fx=px+Math.max(-100,Math.min(100,drift*degree)), fy=hy+Math.max(-70,Math.min(70,(pitch-flightAngle)*degree));
      arc(p,fx,fy,6,0,Math.PI*2,green,1.8);path(p,[[fx-16,fy],[fx-6,fy]],green,2);
      path(p,[[fx+6,fy],[fx+16,fy]],green,2);path(p,[[fx,fy-6],[fx,fy-12]],green,2);
      if(cfg.speedError){
        const delta=Math.max(-22,Math.min(22,((a.actualIAS??sim.speed)-a.ias)*.8));
        path(p,[[fx-12,fy],[fx-12,fy-delta]],green,3);
      }
      if(cfg.accelCaret){
        const y=fy-Math.max(-20,Math.min(20,(sim.accelerationKtPerSec||0)*5));
        path(p,[[fx-21,y-3],[fx-17,y],[fx-21,y+3]],green,1.7);
      }
    }
    const approach=f.navGuidance?.approach;
    if(cfg.angle&&(cfg.fpaMode==='Manual'||(cfg.fpaMode==='Auto'&&approach?.active&&approach.alongTrackNm>0))){
      const ref=cfg.fpaMode==='Manual'?(Number(cfg.fpa)||0):-Math.atan2(approach.targetAltitudeFt-approach.thresholdElevationFt-50,approach.alongTrackNm*6076.12)*180/Math.PI;
      const yy=hy+(pitch-ref)*degree;path(p,[[px+60,yy],[px+84,yy]],'#b3f1cb',1.5);text(p,ref.toFixed(1)+'°',px+88,yy,9,'#b3f1cb');
    }
    drawTapes(p,a,setting,cfg,sim,q.speed,unusual);
    p.restore();
    const activeCom=a.audio?.[seat]?.mic||'COM1', flightId=cas.example?'N':globalThis.ExtraApps?.state?.flight||'';
    pfdBox(p,2,2,77,22,'rgba(31,49,69,.78)');
    text(p,activeCom,5,10,7,'#bebfbd');text(p,a[activeCom.toLowerCase()]?.active??'–––.–––',25,10,10,pfdGreen);
    rect(p,2,24,77,10,'rgba(27,41,67,.75)');text(p,'FLT ID',5,29,6.3,'#c1c1c0');text(p,flightId,24,29,8.4,pfdInk);
    if(!unusual){
      // Status box geometry and mode colors: Figs. 7-3 to 7-5, 7-38, 7-57 to 7-71.
      rect(p,193,0,219,26,'#1c396f');
      for(const x of [246,280,327])path(p,[[x,0],[x,24.5]],'#294578',.7);
      const label=(v,fallback='')=>typeof v==='string'?v:(v?fallback:'');
      const vertical=q.vertical||(guide?label(guide.activeVertical):a.vertical||''), armed=guide?label(guide.armedVertical):a.armedVertical||'';
      const modes=(mode,other)=>[...new Set([mode,other].filter(Boolean))].join(' ');
      text(p,q.at||(guide?label(guide.atActive):a.at?'SPD':''),220,7.7,10,pfdMagenta,'center',true);
      text(p,guide?label(guide.atArmed):'',220,19.7,9,pfdCyan,'center');
      text(p,guide?label(guide.activeLateral):a.lateral||'',263,7.7,10,pfdMagenta,'center',true);
      text(p,guide?label(guide.armedLateral):'',263,19.7,9,pfdCyan,'center');
      if(guide?guide.ap:a.ap)text(p,'AP',291,7.5,10,pfdGreen,'center',true);
      if(guide?guide.yd:a.yd)text(p,'YD',314,7.5,10,pfdGreen,'center',true);
      const toward=a.fdSource==='copilot'?1:-1;
      if(!cas.example)path(p,[[303-15*toward,13.5],[303+15*toward,13.5]],pfdGreen,1);
      if(!cas.example)path(p,[[303+15*toward,13.5],[303+12*toward,11.7],[303+12*toward,15.3]],null,0,pfdGreen,true);
      if(q.at||guide?.atEngaged||(!guide&&a.at))text(p,'AT',303,20.5,8.8,pfdGreen,'center',true);
      text(p,modes(vertical,label(guide?.vnavActive,'VNAV')),356,7.7,10,pfdMagenta,'center',true);
      text(p,modes(armed,label(guide?.vnavArmed,'VNAV')),356,19.7,9,pfdCyan,'center');
      if(q.status){const color=({red:'#ff5857',amber:'#ffd46a',white:pfdInk})[q.tone]||pfdInk;pfdBox(p,193,27,57,14);text(p,q.status,221,34,10.5,color,'center',true);}
    }
    if(canResize||cas.example){
      pfdBox(p,577,3,26,20,'#34444b',3);
      path(p,[[583,12],[583,19],[591,19],[591,16]],pfdInk,1);
      path(p,[[588,7],[598,7],[598,15],[594,15]],pfdInk,1);
      path(p,[[587,16],[594,9],[591,9],[594,9],[594,12]],pfdInk,1.2);
    }
    pfdBox(p,608,3,26,20,'#34444b',3);for(let i=0;i<3;i++)path(p,[[615,8+i*4],[628,8+i*4]],pfdInk,1);
    if(sensor.airDataValid!==false&&!unusual){
      const activeVert=guide?.activeVertical??a.vertical,armedVert=guide?.armedVertical??a.armedVertical;
      if(activeNav.vertical)activeNav.vertical.color=activeVert===activeNav.vertical.label?pfdMagenta:armedVert===activeNav.vertical.label?pfdCyan:pfdInk;
      p.save();spreadAboutPfd(p,pfdSpread(w,h,1.45));drawVerticalPath(p,activeNav.vertical);p.restore();
    }
    p.save();spreadAboutPfd(p,pfdSpread(w,h,1.72));
    compass(p,px,305,66,a,setting,cfg,f,activeNav,unusual,id);p.restore();
    if(!unusual){
      rect(p,0,373,640,27,'rgba(40,40,43,.76)');
      const footer=(name,value,x,y,end)=>{
        text(p,name,x,y,6.7,'#c8c6c2');text(p,value,end,y,9.6,pfdInk,'right');
      };
      const gs=sim?.groundSpeed??f.groundspeed, tas=sim?.trueAirspeed??sim?.speed;
      const sat=sim?.staticAirTemperature,isa=sim?.isaDeviation;
      const temp=v=>Number.isFinite(v)?(v>=0?'+':'')+Math.round(v)+'°C':'––°C';
      footer('GS',Number.isFinite(gs)?Math.round(gs)+'KT':'––KT',2,381,43);
      footer('TAS',Number.isFinite(tas)?Math.round(tas)+'KT':'––KT',2,394,43);
      footer('SAT',temp(sat),46,381,86);footer('ISA',temp(isa),46,394,86);
      for(const x of [45,88])path(p,[[x,374],[x,399]],'#66615b',.65);
      const fix=f.target?.id||targetID(f.direct)||f.activeLeg,prev=fix&&!f.direct?f.route?.[f.route.indexOf(fix)-1]:null;
      const to=f.target,pos=f.position,dist=to&&pos?Math.hypot(to.x-pos.x,to.y-pos.y):null;
      const seconds=Number.isFinite(dist)&&gs>1?Math.round(dist/gs*3600):null;
      let ete='– –:– –';if(seconds!==null)ete=seconds>=3600?Math.floor(seconds/3600)+'+'+String(Math.floor(seconds/60)%60).padStart(2,'0'):String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
      if(fix){
        const from=prev?prev+' ':f.direct?'Đ ':'';
        const dest='➝ '+fix;
        p.font='600 11.5px Arial, Helvetica, sans-serif';
        const widthFrom=p.measureText(from).width,widthTo=p.measureText(dest).width,left=px-(widthFrom+widthTo)/2;
        text(p,from,left,381,11.5,pfdInk,'left',true);text(p,dest,left+widthFrom,381,11.5,activeNav.color===pfdInk?pfdGreen:activeNav.color,'left',true);
      }
      text(p,'DIS '+(Number.isFinite(dist)?dist.toFixed(1):'– –.–')+' NM   ETE '+ete,px,394,8,pfdInk,'center');
      if(cfg.wind&&cfg.wind!=='Off'&&sim){
        const speed=sim.windSpeed||0,dir=sim.windDirection||0,variation=sim.base?.variation||0,relative=(dir-sim.heading)*Math.PI/180;
        const cross=Math.round(speed*Math.sin(relative)),hw=Math.round(speed*Math.cos(relative));
        pfdBox(p,403,374,40,25);const arrow=(x,y,angle,length)=>{
          p.save();p.translate(x,y);p.rotate(angle);path(p,[[0,-length],[0,length],[-2.5,length-3],[0,length],[2.5,length-3]],pfdInk,1.1);p.restore();
        };
        if(cfg.wind==='Option 1'){
          arrow(412,381,cross>=0?-Math.PI/2:Math.PI/2,4);text(p,Math.abs(cross),420,381,9,pfdInk);
          arrow(412,384,hw>=0?0:Math.PI,5);text(p,Math.abs(hw),410,395,9,pfdInk);
        }else if(cfg.wind==='Option 2'){
          text(p,head(dir-variation)+'M',423,381,8.6,pfdInk,'center');text(p,Math.round(speed)+' KT',423,394,9,pfdInk,'center');
        }else{arrow(412,386,relative,6);text(p,Math.round(speed),423,386,10,pfdInk);}
      }
      const timer=cas.example?null:globalThis.PrimePages?.timer?.(id);
      footer('TMR',timer&&timer!=='00:00:00'?timer:'– –:– –:– –',582,381,636);
      footer('UTC',cas.example?'16:08:28':new Date().toISOString().slice(11,19),582,394,636);
    }
    const shown=activeNav.pointers.filter(item=>item.name!=='OFF');
    if(shown.length){
      const by=370-shown.length*21;pfdBox(p,58,by,116,shown.length*21);
      for(let i=0;i<shown.length;i++){
        const item=shown[i], yy=by+i*21+5.6;
        const key=item.name==='NAV1'||item.name==='NAV2'?item.name.toLowerCase():null;
        const frequency=key?a[key]?.active:null;
        const name=key&&item.info?'VOR'+key.slice(-1):item.name;
        text(p,(item.number===1?'↑':'⇈')+name,60,yy,7.4,pfdGreen);
        const info=item.info.split(' / '),bearing=Number.isFinite(item.bearing)?head(item.bearing):'–––°';
        text(p,[frequency,info[0]].filter(Boolean).join(' '),86,yy,8.3,pfdInk);
        text(p,bearing,172,yy,9,pfdInk,'right');
        if(info[1])text(p,info[1],63,yy+9.8,8,pfdInk);
        else if(item.name==='FMS'&&f.target&&f.position){
          text(p,'DIS',62,yy+10,7,'#c5c2b9');text(p,Math.hypot(f.target.x-f.position.x,f.target.y-f.position.y).toFixed(1)+'NM',122,yy+10,8.5,pfdInk);
        }
      }
    }
    const fail=(x,y,fw,fh)=>{rect(p,x,y,fw,fh,'#22272b');path(p,[[x+3,y+3],[x+fw-3,y+fh-3]],'#ff4b4b',3);path(p,[[x+fw-3,y+3],[x+3,y+fh-3]],'#ff4b4b',3);};
    p.save();spreadAboutPfd(p,pfdSpread(w,h,1.45));
    if(sensor.attitudeValid===false)fail(202,39,202,169);
    if(sensor.airDataValid===false){fail(122,64,38,123);fail(444,64,82,123);}
    p.restore();
    if(sensor.headingValid===false){p.save();spreadAboutPfd(p,pfdSpread(w,h,1.72));fail(235,223,141,148);p.restore();}
    const announcements=cas.example?[]:[...(sensor.annunciations||[]),...(globalThis.ScenarioApp?.state?.comparators||[]).map(v=>v.label+' '+v.status)];
    announcements.slice(0,5).forEach((v,i)=>{rect(p,8,41+i*18,108,16,'#24282b');text(p,v,12,49+i*18,10,'#ffd06b');});
    globalThis.PFWCas?.paint(p,640,400,cas.example?'A-1':cas.display||id,cas);
    p.restore();
  }
  function pointList(f){return Array.isArray(f.points)?f.points:[];}
  function getID(q){return typeof q==='string'?q:q?.id;}
  function routeIds(f){return (Array.isArray(f.route)?f.route:[]).map(getID).filter(Boolean);}
  function drawMap(p,w,h,f,a,kind='Map') {
    rect(p,0,0,w,h,'#232e28');const pts=pointList(f),at=f.position||pts.find(q=>q.id==='BASE')||{x:33,y:69};
    const rawZoom=typeof f.zoom==='number'?f.zoom:1, z=Math.max(.5,Math.min(3,rawZoom||1));
    const aircraftRad=(globalThis.FlightDeck?.state?.heading??a.actualHeading??45)*Math.PI/180, rotation=f.orientation==='Heading Up'?-aircraftRad:0;
    const sc=Math.min(w/104,h/86)*z, co=Math.cos(rotation), si=Math.sin(rotation);
    const center=globalThis.FlightDeck?at:{x:50,y:50};
    const project=({x,y})=>[w/2+((x-center.x)*co-(y-center.y)*si)*sc,h/2+((x-center.x)*si+(y-center.y)*co)*sc];
    p.save(); p.beginPath();p.rect(0,0,w,h);p.clip();
    for(let c=0;c<4;c++){const ox=[8,104,18,82][c],oy=[22,9,100,88][c];
      for(let band=0;band<8;band++){const coords=[];
        for(let t=0;t<70;t++){const a=t*2*Math.PI/70,r=(3+band*3)*(1+.16*Math.sin(3*a+c)+.12*Math.cos(5*a-c));coords.push(project({x:ox+Math.cos(a)*r*1.4,y:oy+Math.sin(a)*r}));}
        path(p,coords,band%3===0?'#475348':'#38463c',Math.max(.6,w/600),null,true);}}
    const byID=new Map(pts.map(q=>[q.id,q])),scale=Math.min(w/420,h/260),font=Math.max(10,13*scale);
    const poly=(raw,color,weight,dash=[])=>{const arr=raw.map(x=>typeof x==='string'?byID.get(x):x).filter(Boolean);if(arr.length<2)return;p.setLineDash(dash);path(p,arr.map(project),color,weight);p.setLineDash([]);};
    const layers=f.layers||{};
    if(layers.terrain || kind==='Terrain')for(const [x,y,c] of [[65,21,'#b78e29'],[71,18,'#aa4338'],[74,73,'#a19837']]){const [xx,yy]=project({x,y});p.beginPath();p.fillStyle=c;p.ellipse(xx,yy,9*sc,4*sc,-.4,0,2*Math.PI);p.fill();}
    if(layers.weather || kind==='Weather Radar')for(const [x,y,r,c] of [[36,39,13,'#126542'],[37,38,8,'#b2a32e'],[38,37,4,'#b6573c'],[67,54,8,'#126542']]){const [xx,yy]=project({x,y});p.beginPath();p.fillStyle=c;p.ellipse(xx,yy,r*sc,r*.5*sc,-.35,0,2*Math.PI);p.fill();}
    if(layers.traffic || kind==='Traffic')for(const [x,y,ll] of [[41,44,'+08'],[70,52,'−12']]){const [xx,yy]=project({x,y});path(p,[[xx-3,yy],[xx,yy-3],[xx+3,yy],[xx,yy+3]],cyan,1.3,null,true);text(p,ll,xx+5,yy-2,10,cyan);}
    poly(routeIds(f),cyan,2.5*scale);const target=targetID(f.direct)||targetID(f.activeLeg);if(target)poly([at,target],magenta,3*scale);
    if(f.mod){poly(f.mod.route||[],white,1.7*scale,[5,4]);if(f.mod.direct)poly([at,targetID(f.mod.direct)],white,1.6*scale,[5,4]);}
    for(const q of pts){if(layers.waypoints===false&&!routeIds(f).includes(q.id))continue;const [x,y]=project(q), rr=Math.max(2.6,4*scale);path(p,[[x,y-rr],[x+rr,y],[x,y+rr],[x-rr,y]],white,1,'#1d2521',true);
      const right=x>w-56;text(p,q.id,x+(right?-6:6),y-8,font,q.id===targetID(f.direct)?magenta:white,right?'right':'left',true);}
    const [ax,ay]=project(at);p.save();p.translate(ax,ay);p.rotate(aircraftRad+rotation);path(p,[[0,-10],[2,-5],[2,0],[8,4],[8,6],[2,4],[2,8],[0,7],[-2,8],[-2,4],[-8,6],[-8,4],[-2,0],[-2,-5]],'#19231e',1.3,white,true);p.restore();
    rect(p,0,0,w,Math.max(15,17*scale),'#172222e8');text(p,kind==='Map'?'Navigation Map':kind,5,Math.max(8,9*scale),Math.max(9,11*scale),white);text(p,f.orientation==='Heading Up'?'HDG ↑':'N ↑',w-6,Math.max(8,9*scale),Math.max(9,11*scale),cyan,'right');
    p.restore();
  }
  function drawEIS(p,w,h,a,f) {
    SystemSummary.paint(p,w,h,a,f);
  }
  function drawWindow(p,w,h,app,a,f,display='MFD'){
    const name=app||'Map';
    if(globalThis.GuideFMS?.paintMap?.(p,w,h,name,display))return;
    if((name==='Map'||/navigation map/i.test(name))&&globalThis.FlightSuite?.plotInContext){
      p.save();globalThis.FlightSuite.plotInContext(p,w,h,'Map');p.restore();return;
    }
    if(['Charts','SafeTaxi'].includes(name)&&globalThis.NativeCharts){NativeCharts.paintDisplay(p,w,h,display,name==='SafeTaxi');return;}
    if(['Traffic','Terrain','Weather Radar'].includes(name)&&globalThis.HazardApp?.drawDisplay){globalThis.HazardApp.drawDisplay(p,w,h,name);return;}
    if(['Video','Datalink Weather','Lightning','Vertical Situation Display'].includes(name)&&globalThis.MissionApps?.drawDisplay){globalThis.MissionApps.drawDisplay(p,w,h,name);return;}
    if(['Map','Traffic','Terrain','Weather Radar'].includes(name)||/navigation map/i.test(name)){drawMap(p,w,h,f,a,name);return;}
    if(name==='Aircraft Systems'||name==='EIS'||name==='Engine'){drawEIS(p,w,h,a,f);return;}
    rect(p,0,0,w,h,'#17222b');
    const u=Math.min(w/310,h/240), title=14*u,txt=15*u;rect(p,0,0,w,34*u,'#25333c');text(p,name,12*u,17*u,title,white,'left',true);
    let rows=[];
    if(/flight plan/i.test(name))rows=routeIds(f).map((v,i)=>[(i+1)+'.',v]);
    if(name==='Radios'||/^(COM|NAV)[12]$/.test(name))rows=['com1','com2','nav1','nav2'].map(v=>[v.toUpperCase(),a[v]?.active??'—']);
    if(name==='Transponder')rows=[['CODE',a.xpdrCode??'2463'],['MODE',a.xpdrMode??'Auto']];
    if(name==='PFD Settings')rows=[['HDG',head(a.heading??45)],['ALT SEL',(a.altitude??9000)+' FT']];
    if(name==='AFCS')rows=[['FD',a.fd?'ON':'OFF'],['AP',a.ap?'ON':'OFF'],['LAT',a.lateral||'—'],['VERT',a.vertical||'—']];
    if(name==='Audio')rows=[['MIC',a.audio?.pilot?.mic??'COM1'],['VOL',(a.audio?.pilot?.volume??65)+' %']];
    const perf=globalThis.PrimePages?.trainingData?.()||{};
    if(/Weight|Combustível/.test(name))rows=[['FUEL',Math.round(perf.fuel??((a.systems?.fuelL??0)+(a.systems?.fuelR??0)))+' LB'],['WEIGHT',perf.weight?Math.round(perf.weight)+' LB':'—']];
    if(/PERF|VNAV/.test(name))rows=[['CRZ ALT',(perf.cruiseAltitude??'—')+' FT'],['CRZ SPD',(perf.cruiseSpeed??'—')+' KT']];
    if(/Direct-To/.test(name))rows=[['D→',targetID(f.direct)||'—'],['LEG',targetID(f.activeLeg)||'—']];
    if(/Initialization|Status & Profile/.test(name))rows=[['ORIG',f.route?.[0]||'—'],['DEST',f.route?.at(-1)||'—']];
    if(name==='Trip Statistics')rows=[['DIST',(f.distanceFlown??0).toFixed(1)+' NM'],['TIME',Math.floor((f.simTime??0)/60)+' MIN']];
    if(!rows.length)rows=[['','Abrir aplicativo']];
    rows.slice(0,7).forEach(([label,val],i)=>{const yy=(46+i*32)*u;rect(p,8*u,yy,w-16*u,28*u,'#26343d');text(p,label,16*u,yy+14*u,txt,'#c3d1ce');text(p,val,w-18*u,yy+14*u,txt,cyan,'right');});
  }
  function withBox(p,x,y,w,h,func){p.save();p.beginPath();p.rect(x,y,w,h);p.clip();p.translate(x,y);func(w,h);p.restore();}
  const reversionCause=()=>globalThis.StudyApps?.windowManager?.reversionCause?.()||globalThis.ScenarioApp?.state?.failedDisplay;
  function layoutPDU(id,data){
    const windows=data.windows||{},cfg=windows[id]||{},failure=reversionCause();
    const field=(x,y,w,h,kind,app,seat)=>({x,y,w,h,kind,app,seat});
    const pfd=(x,y,w,h)=>field(x,y,w,h,'PFD','PFD Settings',id==='CPFD'?'CPFD':'PPFD');
    const eis=(x,y,w,h)=>field(x,y,w,h,'EIS','Aircraft Systems');
    let mfwCount=0;
    const mfw=(x,y,w,h,app)=>({...field(x,y,w,h,'MFW',app||'Map'),pane:mfwCount++===0?'main':'second'});
    if(failure===id||globalThis.StudyApps?.windowManager?.offline?.(id))return [];
    if(failure==='MFD'||(failure==='PPFD'&&id==='MFD')){
      const split=.60,other=1-split,mirror=id==='CPFD',x=mirror?0:split;
      return [pfd(mirror?other:0,0,split,1),eis(x,0,other,.50),mfw(x,.50,other,.50,cfg.app)];
    }
    if(failure&&id!=='MFD')return [pfd(0,0,1,1)];
    if(id!=='MFD'&&cfg.eisMode){
      const mirror=id==='CPFD',x=mirror?0:.60;
      return [pfd(mirror ? .40 : 0,0,.60,1),eis(x,0,.40,.50),mfw(x,.50,.40,.50,cfg.app)];
    }
    if(id==='MFD'){
      const hasEis=!windows.PPFD?.eisMode&&!windows.CPFD?.eisMode;
      const start=hasEis ? .19 : 0,space=1-start;
      const fields=hasEis?[eis(0,0,start,1)]:[];
      if(cfg.pfwMode){
        const width=cfg.split||failure==='CPFD'?space*.6:space;fields.push(pfd(start,0,width,1));
        if(width<space)fields.push(mfw(start+width,0,space-width,1,cfg.app));
      }else{
        const split=cfg.split||failure==='CPFD',width=split?space/2:space;
        const dataHeight=.038;
        fields.push(field(start,0,space,dataHeight,'Data'));
        fields.push(mfw(start,dataHeight,width,1-dataHeight,cfg.app));
        if(split)fields.push(mfw(start+width,dataHeight,width,1-dataHeight,cfg.second||'Flight Plan'));
      }
      return fields;
    }
    if(!cfg.split)return [pfd(0,0,1,1)];
    return id==='PPFD'?[pfd(0,0,.60,1),mfw(.60,0,.40,1,cfg.app)]:[mfw(0,0,.40,1,cfg.app),pfd(.40,0,.60,1)];
  }
  // MFD Navigation Status Bar (Pilot's Guide, System Setup) and the MFW in Figs. 1-4, 1-6 and 3-1.
  const fieldLabels={'Destination':'DEST','Distance to Destination':'DTG','ETE':'ENR','Fuel Remaining':'FOD','Endurance':'ENDR','MSA':'MSA','Flight Timer':'FLT','Time to TOD':'TOD','Ground Speed':'GS','Altitude':'ALT','UTC':'UTC'};
  const defaultFields=['Destination','Distance to Destination','ETE','Fuel Remaining','Endurance','MSA','Flight Timer','Time to TOD'];
  function navigationStrip(p,w,h,f){
    rect(p,0,0,w,h,'#1f2325');rect(p,0,h-.8,w,.8,'#818384');
    const setup=globalThis.PrimePages?.state?.setup||{};
    const rows=globalThis.PrimePages?.dataFields?.()||defaultFields.map(label=>({label,value:'—'}));
    const noDestination=!f.route?.length, noPrediction=noDestination||f.finished==='DISCON'||f.vectors;
    const missing={Destination:'– – – –','Distance to Destination':'– – – –'+(setup.distance||'NM').split(' / ')[0],ETE:'– –:– –:– –','Fuel Remaining':'– – – –'+(setup.fuel||'LB'),'Time to TOD':'– –:– –:– –'};
    rows.forEach(({label,value},i)=>{
      const short=fieldLabels[label];if(!short)return;
      const unavailable=(!value||value==='—'||(label==='Destination'?noDestination:noPrediction&&label in missing));
      const display=unavailable?(missing[label]||'– – – –'):String(value).replace(/\s+/g,'').toUpperCase();
      const cell=w/8,margin=cell*.035,fs=h*.55;
      p.save();p.translate(cell*i+margin,h*.51);
      p.font='400 '+(fs*.85)+'px Arial, sans-serif';const lw=p.measureText(short).width;
      p.font='600 '+fs+'px Arial, sans-serif';const vw=p.measureText(display).width;
      const avail=cell-margin*2,gap=fs*.48,total=lw+gap+vw;
      p.translate(Math.max(0,(avail-total)/2),0);p.scale(Math.min(1,avail/total),1);
      text(p,short,0,0,fs*.85,'#b5b9bb');text(p,display,lw+gap,0,fs,white);
      p.restore();
    });
  }
  const footerSymbols=['Map','Traffic','Radar','Charts','Apps'];
  const footerApps=['Map','Traffic','Weather Radar','Charts','MFW Apps'];
  function mapFrame(x,y,w,h,side){
    const bar=side?Math.min(w*.103,28):Math.min(h*.077,30);
    const contentWidth=side?w-bar:w,contentHeight=side?h:h-bar;
    const titleHeight=Math.min(contentHeight*(side ? .13 : .08),28),key=Math.min(contentWidth*.15,titleHeight*1.27);
    const footer=side?[x+contentWidth,y,bar,h]:[x,y+contentHeight,w,bar];
    const step=Math.min(side?h/5:w/5,bar*1.24);
    const buttons=footerApps.map((app,i)=>{
      const offset=i===4?(side?h:w)-step:i*step;
      return side?[footer[0],y+offset,bar,step]:[x+offset,footer[1],step,bar];
    });
    return {title:[x,y,contentWidth,titleHeight],menu:[x+contentWidth-key,y,key,titleHeight],
      size:[x+contentWidth-2*key,y,key,titleHeight],body:[x,y+titleHeight,contentWidth,contentHeight-titleHeight],footer,buttons};
  }
  function mapResizeKey(p,box,split){
    const [x,y,w,h]=box,size=h*.48;
    p.save();p.translate(x+w/2-size/2,y+h/2-size/2);p.scale(size/20,size/20);
    p.strokeStyle=white;p.lineWidth=1.55;p.strokeRect(1,7,12,12);p.strokeRect(7,1,12,12);
    const tail=split?[5,15]:[15,5],tip=split?[15,5]:[5,15];
    path(p,[tail,tip],white,1.9);
    const sign=split?-1:1;
    path(p,[[tip[0]+sign*6,tip[1]],tip,[tip[0],tip[1]-sign*6]],white,1.75);p.restore();
  }
  function paneTitle(app){
    return app==='Weather Radar'?'Onboard Radar Map':app;
  }
  function paintMapChrome(p,frame,split,canResize,app='Map',appsOpen=false,ownHeader=false){
    const [x,y,,height]=frame.title;
    if(!ownHeader){
      rect(p,...frame.title,'#24282a');text(p,paneTitle(app),x+height*.19,y+height*.51,height*.34,white);
      if(canResize)mapResizeKey(p,frame.size,split);
      const [mx,my,mw,mh]=frame.menu;
      globalThis.ManualSymbols?.paint(p,'Menu',mx+mw*.30,my+mh*.27,mw*.40,mh*.46);
    }
    rect(p,...frame.footer,'#24282a');
    frame.buttons.forEach(([bx,by,bw,bh],i)=>{
      if(footerApps[i]===app||(i===4&&appsOpen))pfdBox(p,bx+bw*.055,by+bh*.09,bw*.88,bh*.84,'#075387',bh*.13);
      const size=Math.min(bw*.65,bh*.67);
      globalThis.ManualSymbols?.paint(p,footerSymbols[i],bx+(bw-size)/2,by+(bh-size)/2,size,size);
    });
  }
  function resizeAvailable(id,field,fields){
    const cfg=globalThis.StudyApps?.windows?.[id]||{};
    if(reversionCause()||cfg.eisMode)return false;
    return field.kind==='MFW'||field.kind==='PFD'&&!field.split&&!fields.some(f=>f.kind==='MFW');
  }
  const diagramFor=app=>[globalThis.LandingDiagram,globalThis.TakeoffDiagram].find(module=>module&&module.name===app);
  const planPane=app=>Boolean(globalThis.GuideFlightPlan)&&['Flight Plan','Flight Plan Map'].includes(app);
  function activePDU(p,w,h,id,data,fields,node){
    const {a,f}=fromState(data);
    if(!fields.length){rect(p,0,0,w,h,'#090e10');return;}
    for(const field of fields)withBox(p,field.x*w,field.y*h,field.w*w,field.h*h,(ww,hh)=>{
      if(field.kind==='PFD')drawPFD(p,ww,hh,a,f,field.seat,resizeAvailable(id,field,fields)&&!field.casExample,casOptions(id,field,fields));
      else if(field.kind==='EIS')drawEIS(p,ww,hh,a,f);
      else if(field.kind==='Data')navigationStrip(p,ww,hh,f);
      else if(field.app===globalThis.PerfPlanMFW?.name)rect(p,0,0,ww,hh,'#222628');
      else if(diagramFor(field.app))diagramFor(field.app).paint(p,ww,hh,id,field.pane);
      else {
        const app=field.app,frame=mapFrame(0,0,ww,hh,field.sideDock??field.h<.7);
        const ownHeader=planPane(app);
        if(!ownHeader)withBox(p,...frame.body,(cw,ch)=>{
          if(app==='Traffic'&&globalThis.GuideTraffic)GuideTraffic.paint(p,cw,ch,{display:id,pane:field.pane,bodyOnly:true});
          else drawWindow(p,cw,ch,app,a,f,id);
        });
        const host=node?.paneLayers?.get(field.pane)?.host;
        paintMapChrome(p,frame,data.windows?.[id]?.split,resizeAvailable(id,field,fields),app,
          host&&globalThis.MfwApps?.isOpen(host,field.pane),ownHeader);
      }
    });
  }
  function openGlassMap(view,hostLayer,id,pane,box,button,event){
    const [x,y,w,h]=box;
    const rect=button.getBoundingClientRect();
    const pointer=event?.detail>0&&rect.width>0&&rect.height>0;
    const u=pointer?Math.min(1,Math.max(0,(event.clientX-rect.left)/rect.width)):.5;
    const v=pointer?Math.min(1,Math.max(0,(event.clientY-rect.top)/rect.height)):.5;
    const previous=hostLayer.querySelector('.cp-map-popover');
    if(previous){previous.remove();button.focus({preventScroll:true});return;}
    const hit=FlightSuite.mapHit(u,v,w,h);
    if(!hit)return;
    StudyApps.windowManager.select(id,pane);
    const host=el('div','cp-map-popover',hostLayer);
    const pw=Math.min(258,w),ph=Math.min(246,h);
    position(host,x+Math.max(0,Math.min(w-pw,w*u-pw/2)),y+Math.max(0,Math.min(h-ph,h*v-ph/2)),pw,ph);
    const close=()=>{host.remove();if(button.isConnected)button.focus({preventScroll:true});};
    FlightSuite.mountRadial(host,hit,id,close);
  }
  function casOptions(id,field,fields){
    return {display:id,split:!field.casExample&&Boolean(field.split||fields.some(f=>f.kind==='MFW')),
      reversionary:!field.casExample&&Boolean(reversionCause()),example:Boolean(field.casExample)};
  }
  function mountCasTargets(view,node,id,field,box,options){
    const group=el('div','cp-cas-targets',node.live);
    const status=el('span','cp-screenreader',group);
    status.setAttribute('aria-label','CAS messages');
    const display=field.casExample?'A-1':id;
    let signature='';
    return ()=>{
      const api=globalThis.PFWCas;if(!api)return;
      const state=api.view(display,options),keys=api.controls(640,400,display,options);
      const summary=state.visible.map(row=>row.level+' · '+row.name).join(', ');
      const stamp=JSON.stringify([keys,summary]);if(stamp===signature)return;
      signature=stamp;
      const focus=group.contains(document.activeElement)?document.activeElement.dataset.casAction:null;
      group.replaceChildren(status);status.textContent=summary;
      for(const {rect,action,label,enabled} of keys){
        const [cx,cy,cw,ch]=rect,area=[box.x+cx*box.w/640,box.y+cy*box.h/400,cw*box.w/640,ch*box.h/400];
        const button=hot(group,view,area,{label:id+' · '+label,tag:'CAS',run:()=>api.act(display,action,options)});
        button.dataset.casAction=action;if(node.pfwPad){button.inert=true;node.pfwPad.covered.push(button);}button.classList.add('cp-glass-key');button.disabled=!enabled;
        if(action==='toggle')button.setAttribute('aria-expanded',String(state.expanded));
        if(action===focus&&!button.disabled)button.focus({preventScroll:true});
      }
    };
  }
  function closePfwKeypad(node,focus=true){
    const pad=node.pfwPad;if(!pad)return;
    node.pfwPad=null;GuideSystems.unmount(pad.host);pad.layer.remove();
    for(const control of pad.covered)control.inert=false;
    if(focus&&pad.trigger.isConnected&&!pad.trigger.hidden)pad.trigger.focus({preventScroll:true});
  }
  function openPfwKeypad(view,node,seat,figure,{x,y,w,h},trigger){
    closePfwKeypad(node,false);
    const layer=el('div','cp-pfw-overlay',node.live);position(layer,x,y,w,h);
    const host=el('div','cp-pfw-keypad',layer);
    const side=Math.min(w*.90,h*.78);position(host,(w-side)/2,(h-side)/2,side,side);
    const covered=[...node.live.querySelectorAll('button')].filter(key=>{
      const box=key.panelBounds;return box&&!key.inert&&box[0]>=x-.1&&box[1]>=y-.1&&box[0]+box[2]<=x+w+.1&&box[1]+box[3]<=y+h+.1;
    });
    for(const key of covered)key.inert=true;
    node.pfwPad={layer,host,trigger,covered};
    const close=()=>closePfwKeypad(node);
    GuideSystems.mountKeypad(host,figure,{display:seat,pfdTarget:seat,back:close,refresh:()=>view.redrawMfw?view.redrawMfw():refresh(view)});
    layer.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();e.stopPropagation();close();}});
    host.querySelector('button')?.focus({preventScroll:true});
  }
  function releasePlanPanes(node){
    for(const host of node.planHosts||[]){globalThis.GuideFlightPlan?.unmount(host);globalThis.GuideProcedures?.unmount(host);globalThis.PerfPlanMFW?.unmount(host);}
    node.planHosts=[];
  }
  function releaseMfwLayer(layer){
    globalThis.MfwApps?.close(layer.host);
    globalThis.MapOverlayStatus?.close(layer.host);
    layer.host.remove();
  }
  function updateTrafficTargets(view,id,control){
    const {body,opts,container,choose}=control,[x,y,w,h]=body;
    const keys=GuideTraffic.controls(w,h,opts);
    const stamp=JSON.stringify(keys.map(k=>[k.label,k.disabled,k.box]));
    if(control.stamp===stamp)return;
    control.stamp=stamp;container.replaceChildren();
    for(const item of keys){
      const [bx,by,bw,bh]=item.box;
      const hit=hot(container,view,[x+bx,y+by,bw,bh],{label:id+' · '+item.label,tag:item.label,
        run:()=>{choose();item.run();opts.refresh();}});
      hit.disabled=Boolean(item.disabled);
    }
  }
  function pduTargets(view,node,id,fields,layers){
    const overlay=globalThis.MapOverlayStatus;
    function positionMapControls({orientation,status,body}){
      const [x,y,w,h]=body,chip=overlay?.layout(w,FlightSuite.mapViewportHeight(h),layers);
      orientation.panelBounds=[x,y,...FlightSuite.orientationBox(w,h)];
      position(orientation,...orientation.panelBounds);
      status.hidden=!chip;
      if(chip){
        status.panelBounds=[x+chip.x,y+chip.y,chip.w,chip.h];
        position(status,...status.panelBounds);
      }
    }
    const key=JSON.stringify([node.w,node.h,fields,Boolean(reversionCause()),fields.some(f=>planPane(f.app))?globalThis.GuideProcedures?.mirrorId():null]);
    if(node.layoutKey===key){
      for(const update of node.pfwUpdates||[])update();
      node.mapControls.forEach(positionMapControls);
      node.trafficControls.forEach(control=>updateTrafficTargets(view,id,control));return;
    }
    const prevLayers=node.paneLayers||new Map(),focused=document.activeElement;
    node.paneLayers=new Map();
    SystemSummary.close(node.live);releasePlanPanes(node);
    closePfwKeypad(node,false);node.pfwUpdates=[];
    node.layoutKey=key;node.live.replaceChildren();node.mapControls=[];node.trafficControls=[];
    const repaint=()=>view.redrawMfw?view.redrawMfw():refresh(view);
    let windowIndex=0;
    for(const field of fields){
      if(field.kind==='Data')continue;
      const x=field.x*node.w,y=field.y*node.h,w=field.w*node.w,h=field.h*node.h;
      const pane=field.pane||(windowIndex===1?'second':'main');
      const target=(box,app,label,options={})=>hot(node.live,view,box,{label:id+' · '+label,tag:label,run:()=>{
        if(field.kind==='MFW'||field.kind==='PFD')StudyApps.windowManager.select(id,field.kind==='PFD'?'pfw':pane);
        view.openApp(app,id,options);
      }});
      const sizeControl=(box,key)=>hot(node.live,view,box,{
        label:id+' · '+key+' · Full / Split',tag:'Full / Split',
        run:()=>{StudyApps.windowManager.setSplit(id,!StudyApps.windows[id].split,key);repaint();}
      });
      if(field.kind==='PFD'){
        const pfdControl=(cx,cy,cw,ch,app,label,options)=>target([x+w*cx/640,y+h*cy/400,w*cw/640,h*ch/400],app,label,options);
        const scaledControl=(limit,cx,cy,cw,ch,...args)=>{
          const spread=pfdSpread(w,h,limit);
          return pfdControl(303+(cx-303)*spread,cy,cw*spread,ch,...args);
        };
        const cas=casOptions(id,field,fields);
        const updateCas=mountCasTargets(view,node,id,field,{x,y,w,h},cas);
        node.pfwUpdates.push(updateCas);
        if(field.casExample){updateCas();continue;}
        target([x,y,w,h],'PFD Menu','Instrumentos de voo',{fig:'2-1'});
        const comButton=hot(node.live,view,[x,y,w*85/640,h*31/400],{
          label:id+' · Frequência COM ativa',tag:'COM',
          run:()=>{StudyApps.windowManager.select(id,'pfw');view.openApp(activeRadio(),id);}
        });
        const activeRadio=()=>view.options.getState()?.avionics?.audio?.[field.seat==='CPFD'?'copilot':'pilot']?.mic||'COM1';
        comButton.ccdRemote=()=>{
          if(globalThis.PrimePages?.state?.setup?.remote!=='On')return false;
          StudyApps.windowManager.select(id,'pfw');
          const app=activeRadio(),target=field.seat==='CPFD'?'SDU2':'SDU1';
          view.openApp(app,target,{fig:app==='COM2'?'4-8':'4-6',inline:true});
          return true;
        };
        pfdControl(193,0,218,30,'AFCS','Diretor de voo e piloto automático',{fig:'7-1'});
        if(resizeAvailable(id,field,fields))sizeControl([x+w*578/640,y,w*30/640,h*31/400],'pfw');
        pfdControl(608,0,32,31,'PFD Menu','PFD Menu',{fig:'U56-1'});
        const padKey=(figure,caption,limit,box,ref)=>{
          const key=hot(node.live,view,[0,0,0,0],{label:id+' · '+caption,tag:caption,run:()=>{
            StudyApps.windowManager.select(id,'pfw');
            openPfwKeypad(view,node,field.seat,figure,{x,y,w,h},key);
          }});
          const place=()=>{
            const a=view.options.getState()?.avionics||{};
            const unusual=(a.actualPitch||0)>30||(a.actualPitch||0)<-20||Math.abs(a.actualBank||0)>65;
            const reading=globalThis.AvionicsApp?.reference?.(ref,field.seat==='CPFD'?'copilot':'pilot');
            const cfg=globalThis.DeckPFD?.config?.(field.seat)||{};
            const arc=(cfg.hsiMap||cfg.hsiTraffic)&&['120','180'].includes(String(parseInt(cfg.hsiFormat)));
            const [cx,cy,cw,ch]=box,spread=pfdSpread(w,h,limit);
            const rect=[x+w*(303+(cx-303)*spread)/640,y+h*(cy+(ref==='course'&&arc?11:0))/400,w*cw*spread/640,h*ch/400];
            if(String(key.panelBounds)!==String(rect)){key.panelBounds=rect;position(key,...rect);}
            key.hidden=Boolean(unusual||reading?.editable===false);
            if(ref==='vs')key.hidden=key.hidden||(a.guidance?.scenarioActive?a.guidance.activeVertical:a.vertical)!=='VS';
          };
          node.pfwUpdates.push(place);place();
        };
        padKey('7-30','Selected Altitude',1.45,[440,47,54,19],'altitude');
        padKey('7-33','Vertical Speed Select',1.45,[493,67,37,20],'vs');
        padKey('7-36','Selected Speed',1.45,[120,48,43,19],'ias');
        padKey('7-26','Course',1.72,[350,215,35,26],'course');
        scaledControl(1.72,215,214,43,34,'AFCS','Selected Heading',{fig:'7-16'});
        scaledControl(1.45,441,182,58,23,'Altimeter','Altimeter');
        pfdControl(53,325,123,45,'Navigation','Bearing Pointers');
        // A tap on the timer itself cycles start, stop, reset (Guide Fig. 1-39).
        hot(node.live,view,[x+w*577/640,y+h*373/400,w*63/640,h*15/400],{
          label:id+' · Timer',tag:'TMR',run:()=>{
            const pages=globalThis.PrimePages;
            const timer=pages?.state?.timers?.find(t=>t.id===(field.seat==='CPFD'?'pfd2':'pfd1'));
            if(!timer)return;
            if(timer.started||!timer.elapsed)pages.timing.toggle(timer);else pages.timing.reset(timer);
            repaint();
          }
        });
        const cdiSpread=pfdSpread(w,h,1.72);
        hot(node.live,view,[x+w*(303+(214-303)*cdiSpread)/640,y+h*347/400,w*43*cdiSpread/640,h*26/400],{
          label:id+' · CDI · NAV Source',tag:'CDI',
          run:()=>{
            const seat=field.seat==='CPFD'?'copilot':'pilot';
            StudyApps.windowManager.select(id,'pfw');
            AvionicsApp.act('cycle-cdi',{seat});repaint();
            return 'CDI · '+AvionicsApp.state.pfds[seat].cdi;
          }
        });
        scaledControl(1.45,375,200,53,20,'Minimums','Barometric Minimums');
        updateCas();
      }else if(field.kind==='EIS'){
        SystemSummary.mount(node.live,{x,y,w,h},id);
      }else{
        const label=fields.filter(f=>f.kind==='MFW').length>1?(windowIndex===0?'Janela esquerda':'Janela direita'):'Janela multifunção';
        windowIndex++;
        if(globalThis.PerfPlanMFW&&field.app===PerfPlanMFW.name){
          const holder=el('div','cp-flight-plan',node.live);position(holder,x,y,w,h);
          node.planHosts.push(holder);holder.addEventListener('pointerdown',()=>StudyApps.windowManager.select(id,pane));
          PerfPlanMFW.mountPane(holder,{display:id,pane,back:()=>{PerfPlanMFW.close(id,pane);repaint();}});
          continue;
        }
        const diagram=diagramFor(field.app);
        if(diagram){
          const [bx,by,bw,bh]=diagram.backBox(w,h),type=diagram===globalThis.TakeoffDiagram?'decolagem':'pouso';
          hot(node.live,view,[x+bx,y+by,bw,bh],{label:id+' · '+label+' · Voltar do diagrama de '+type,tag:'Back',
            run:()=>{diagram.close(id,pane);repaint();}});
          continue;
        }
        const app=field.app,frame=mapFrame(x,y,w,h,field.sideDock??field.h<.7);
        const body=frame.body,[bx,by,bw,bh]=body;
        const bounds=[x,y,frame.title[2],by+bh-y],box={x,y,w:bounds[2],h:bounds[3]};
        const signature=JSON.stringify([app,bounds,Boolean(reversionCause())]);
        const old=prevLayers.get(pane);
        const layer=old?.signature===signature?old:{signature,host:el('div','cp-mfw-layers')};
        node.paneLayers.set(pane,layer);
        const overlayHost=layer.host;
        const choose=()=>StudyApps.windowManager.select(id,pane);
        const openEditor=(name,options={})=>{choose();view.openApp(name,id,{...options,mfwEditor:true});};
        const change=name=>{
          if(view.navigateMfw&&name!==app)view.navigateMfw(name,id,pane);
          else StudyApps.windowManager.setContent(id,pane,name);
          repaint();
        };
        const hooks={pane,display:id,refresh:repaint,open:openEditor};
        const glass=(area,labelText,tag,fn)=>{
          const button=hot(node.live,view,area,{label:id+' · '+label+' · '+labelText,tag,run:fn});
          button.classList.add('cp-glass-key');return button;
        };
        if(app==='Map'){
          const button=glass(body,'Navigation Map','Navigation Map',event=>openGlassMap(view,overlayHost,id,pane,body,button,event));
          FlightSuite.bindMapRange(button,step=>{choose();FlightSuite.changeMapRange(step);repaint();});
          const orientation=glass([bx,by,0,0],'Map Orientation','Map Orientation',()=>{
            choose();FlightSuite.cycleOrientation();repaint();
          });
          const status=glass([bx,by,0,0],'Overlay Status Detail','Overlay Status Detail',()=>{
            choose();overlay?.open(overlayHost,()=>view.options.getState().flight?.layers||{},{bounds:body,origin:status});
          });
          const control={orientation,status,body};node.mapControls.push(control);positionMapControls(control);
        }else if(app==='Traffic'&&globalThis.GuideTraffic){
          const scope=glass(body,'Traffic Display','Traffic',choose);
          const opts={...hooks,bodyOnly:true};
          GuideTraffic.bindRange(scope,opts);
          const control={body,opts,container:el('div','cp-traffic-targets',node.live),choose};
          node.trafficControls.push(control);updateTrafficTargets(view,id,control);
        }else if(planPane(app)){
          const holder=el('div','cp-flight-plan',node.live);position(holder,...bounds);
          holder.addEventListener('pointerdown',choose);node.planHosts.push(holder);
          const planHooks={display:id,pane,mapOnly:app==='Flight Plan Map',
            open:(name,options={})=>{choose();view.openApp(name,id,options);},
            figure:(fig,opt={})=>{choose();globalThis.Studio?.openFigure(fig,id,false,opt);},
            resize:resizeAvailable(id,field,fields)?()=>StudyApps.windowManager.setSplit(id,!StudyApps.windows[id].split,pane):null,
            back:()=>change('Flight Plan')};
          if(app==='Flight Plan'&&globalThis.GuideProcedures?.mirrorId())GuideProcedures.mountMirror(holder,planHooks);
          else GuideFlightPlan.mountPane(holder,planHooks);
        }else{
          const surface=glass(body,app+' Display',paneTitle(app),()=>openEditor(app));
          if(app==='Weather Radar')globalThis.HazardApp?.bindPaneRadar?.(surface,node.live,{x:bx,y:by,w:bw,h:bh},id);
        }
        if(!planPane(app)){
          if(resizeAvailable(id,field,fields))sizeControl(frame.size,pane).classList.add('cp-glass-key');
          const menuName=app==='Weather Radar'?'Onboard Radar Menu':app+' Menu';
          const opener=glass(frame.menu,menuName,menuName,()=>{
            choose();
            if(app==='Map')MapPaneMenu.open(overlayHost,box,id,opener);
            else if(app==='Traffic')GuideTraffic.openPaneMenu(overlayHost,box,id,opener,hooks);
            else if(app==='Weather Radar')HazardApp.openRadarMenu(overlayHost,box,id,opener,hooks);
            else if(app==='Charts')NativeCharts.openPaneMenu(overlayHost,box,id,opener,hooks);
            else openEditor(app);
          });
        }
        for(const [i,name] of footerApps.entries()){
          const apps=name==='MFW Apps',title=apps?'Apps':name;
          const key=glass(frame.buttons[i],title,title,()=>{
            choose();
            if(apps){
              overlayHost.querySelector('.map-pane-menu-layer')?.remove();
              globalThis.MapOverlayStatus?.close(overlayHost);overlayHost.querySelector('.cp-map-popover')?.remove();
              MfwApps.open(overlayHost,{bounds,display:id,pane,content:app,opener:key,refresh:repaint,
                onContent:change,onOpen:(dest,opt)=>{choose();view.openApp(dest,id,opt);},
                onClose:()=>{key.setAttribute('aria-pressed','false');repaint();}});
              key.setAttribute('aria-pressed',String(MfwApps.isOpen(overlayHost,pane)));repaint();
            }else{
              globalThis.MfwApps?.close(overlayHost,pane);
              overlayHost.querySelector('.map-pane-menu-layer')?.remove();
              globalThis.MapOverlayStatus?.close(overlayHost);overlayHost.querySelector('.cp-map-popover')?.remove();
              change(name);
            }
          });
          key.setAttribute('aria-pressed',String(apps?Boolean(globalThis.MfwApps?.isOpen(overlayHost,pane)):app===name));
        }
      }
    }
    for(const [pane,layer] of prevLayers)if(node.paneLayers.get(pane)!==layer)releaseMfwLayer(layer);
    for(const layer of node.paneLayers.values())node.live.append(layer.host);
    if(focused?.isConnected&&node.live.contains(focused)&&document.activeElement!==focused)focused.focus({preventScroll:true});
  }
  const sduTabs=['Flight Plan','Procedures','Initialization','Window Manager','Apps'];
  const isLauncher=app=>!app||app==='Apps'||app==='SDU Apps';
  function homeBar(){return sduTabs.map((name,i)=>i===2&&globalThis.PrimePages?.state.init.status!=='Pendente'?'PERF VNAV':name);}
  function launchInfo(id){
    const l=globalThis.PrimePages.launcher;
    const group=l.tabs[id]||'FMS';return {l,group,tabs:Object.keys(l.sections),apps:l.sections[group]};
  }
  function drawLauncher(p,id){
    const {l,group,tabs,apps}=launchInfo(id);
    rect(p,0,104,360,426,'#101c27');
    path(p,[[20,123],[10,123],[16,117],[10,123],[16,129]],white,2);
    text(p,'Apps',180,124,15,white,'center',true);
    rect(p,81,145,277,380,'#23567c');rect(p,84,148,271,374,'#19242a');
    for(const [i,t] of tabs.entries()){
      const y=150+i*62;rect(p,2,y,78,58,t===group?'#146da7':'#293239');
      const lines=t==='Settings & Tools'?['Settings &','Tools']:t==='Systems'?['Aircraft','Systems']:[t];
      lines.forEach((v,j)=>text(p,v,41,y+(lines.length===1?29:21)+j*16,12,white,'center',true));
    }
    apps.forEach((name,i)=>{const x=84+(i%3)*90,y=148+Math.floor(i/3)*84;
      rect(p,x+5,y+3,81,73,'#24323d');
      const marks={'Flight Plan':'FPL','Direct-To':'D➜','Procedures':'PROC','Map':'MAP','Initialization':'INIT','Waypoint Info':'WPT','Weight & Fuel':'W&F','Timer':'TMR','Window Manager':'▣'};
      text(p,marks[name]||name.split(/[^A-Za-z]+/).filter(Boolean).map(x=>x[0]).join('').slice(0,4),x+45,y+28,20,cyan,'center',true);
      text(p,l.labels[name]||name,x+45,y+53,11,white,'center',true);
    });
  }
  function drawSDU(p,w,h,id,data,app){
    const {a,f}=fromState(data);rect(p,0,0,w,h,'#101a24');
    const seat=id==='SDU2'?'copilot':'pilot';const au=a.audio?.[seat]||{};
    const cols=[0,57,155,215,307,360];
    for(let i=0;i<5;i++){rect(p,cols[i]+1,1,cols[i+1]-cols[i]-2,96,'#30383e');path(p,[[cols[i],42],[cols[i+1]-1,42]],'#182127',2);}
    text(p,'Audio &',28,16,12,white,'center',true);text(p,'Radios',28,32,12,white,'center',true);text(p,'MSG',28,67,12,cyan,'center');
    for(const [i,x,key] of [[1,58,'com1'],[2,216,'com2']]){
      const r=a[key]||{};text(p,'COM'+i,x+3,12,11,white);text(p,r.active||'—',x+44,31,17,au.mic==='COM'+i?green:white,'center',true);text(p,'STBY',x+3,54,10,'#b7c1c2');text(p,r.standby||'—',x+44,78,16,cyan,'center',true);}
    text(p,'MIC',185,13,11,white,'center');text(p,au.mic||'COM1',185,34,13,green,'center',true);text(p,'MON',185,56,11,white,'center');text(p,au.monitor?'ON':'—',185,77,13,green,'center');
    text(p,'XPDR1',332,13,10,white,'center');text(p,a.ident?'IDENT ●':'IDENT',332,31,11,a.ident?green:white,'center');text(p,a.xpdrMode||'Auto',333,54,10,white,'center');text(p,a.xpdrCode||'2463',333,78,15,cyan,'center',true);
    if(!isLauncher(app))withBox(p,0,108,w,422,(ww,hh)=>drawWindow(p,ww,hh,app,a,f,id));
    else drawLauncher(p,id);
    rect(p,0,535,w,55,'#17232c');
    const sym=['FPL','PROC',homeBar()[2]==='Initialization'?'INIT':'PERF','DISP','Apps'];
    sym.forEach((v,i)=>{rect(p,i*72+1,537,70,50,'#263740');text(p,v,i*72+36,561,13,i===4?cyan:white,'center',true);});
  }
  function position(node,x,y,w,h){Object.assign(node.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});}
  function hot(parent,view,rectCoords,options){
    const [x,y,w,h]=rectCoords,button=el('button','cp-hot'+(options.primary?' cp-primary':'')+(options.tiny?' cp-tiny':''),parent);
    button.type='button';button.panelBounds=rectCoords;button.setAttribute('aria-label',options.label);button.title=options.label;position(button,x,y,w,h);
    const tag=el('span','cp-tag',button);tag.textContent=options.tag||options.label;
    button.onclick=event=>{try{const result=options.run(event);view.status.textContent=typeof result==='string'?result:options.label;}catch(e){view.status.textContent=e.message;}};
    return button;
  }
  function addFace(view,id){
    const def=surfaces[id], [w,h]=def.size, face=el('div','cp-face',view.world);
    const [x,y,width,height]=def.bounds;position(face,x,y,w,h);face.style.transform='scale('+width/w+','+height/h+')';
    const canvas=el('canvas','',face);canvas.setAttribute('aria-hidden','true');
    view.faces[id]={w,h,canvas,face};
    const open=(name,display=id)=>view.openApp(name,display);
    const live=el('div','cp-live-targets',face);
    view.faces[id].live=live;
    if(id.startsWith('SDU')){
      const native=el('div','cp-native-host',face);native.hidden=true;native.dataset.display=id;
      view.faces[id].native=native;
    }
    const control=(area,name,label,action)=>hot(live,view,area,{label,tag:name,run:action||(()=>open(name))});
    if(id.startsWith('SDU')){
      control([0,0,57,42],'Audio',id+' · Audio & Radios');control([0,42,57,58],'Messages',id+' · Messages');
      for(const [radio,x,width] of [['COM1',57,98],['COM2',215,92]]){
        control([x,0,width,42],radio,id+' · '+radio+' ACTV · Transfer',()=>AvionicsApp.act('swap',{radio}));
        control([x,42,width,58],radio,id+' · '+radio+' STBY');
      }
      const seat=id==='SDU2'?'copilot':'pilot';
      control([155,0,60,42],'MIC',id+' · MIC',()=>{const active=AvionicsApp.state.audio[seat].mic;AvionicsApp.act('mic',{seat,value:active==='COM1'?'COM2':'COM1'});});
      control([155,42,60,58],'MON',id+' · MON',()=>open(id==='SDU2'?'Copilot Audio':'Pilot Audio'));
      control([307,0,53,42],'IDENT',id+' · XPDR IDENT',()=>AvionicsApp.act('ident'));
      control([307,42,53,58],'Transponder',id+' · Transponder');
      const home=el('div','cp-home-zones',live);view.faces[id].home=home;
      const reopen=control([0,102,360,432],'Página aberta',id+' · Reabrir página',()=>open(view.pages[id]));view.faces[id].reopen=reopen;
      sduTabs.forEach((name,i)=>control([i*72,535,72,55],name,id+' · '+(i===2?'Flight Phase':name),()=>open(homeBar()[i])));

    }
  }
  function paintHardware(view,data){
    if(!view.camera||!globalThis.PanelChassis)return;
    const canvas=view.hardware,{scale,left,top,bounds}=view.camera,ratio=window.devicePixelRatio||1;
    const w=Math.max(1,Math.round(view.port.clientWidth*ratio)),h=Math.max(1,Math.round(view.port.clientHeight*ratio));
    const s=globalThis.AirframeSim?.state||{},a=data.avionics||{};
    const master=globalThis.PFWCas?.view('PPFD').master;
    const signature=JSON.stringify([w,h,bounds,master,s.master,s.bat1,s.bat2,s.gen1,s.gen2,s.groundPower,s.busTie,s.cabinBus,s.standbyBus,s.runSelected,s.starter,s.ignition,s.lampTest,s.fireTest,s.pumpL,s.pumpR,s.park,s.gear,s.flaps,s.featherInhibit,s.trimInterrupt,s.flapInterrupt,s.lights,s.ice,s.cabin,s.circuits,Math.round((s.throttle||0)*235),globalThis.PrimePages?.timer?.('PPFD'),a.ap,a.fd,a.yd,a.lateral,a.vertical,a.at,a.halfBank,a.fdSource,a.approach,Math.round(a.actualBank||0),Math.round(a.actualPitch||0),Math.round(a.actualIAS||0),Math.round(a.actualAltitude||0)]);
    if(signature===view.hardwareSignature)return;
    view.hardwareSignature=signature;
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    const ctx=canvas.getContext('2d');if(!ctx)return;
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);
    ctx.setTransform(ratio*scale,0,0,ratio*scale,ratio*left,ratio*top);
    ctx.save();globalThis.PanelChassis.draw(ctx,bounds,data);ctx.restore();
  }
  function fit(view){
    const bounds=view.customRect||baseViews[view.mode].rect;
    const [x1,y1,x2,y2]=bounds,w=x2-x1,h=y2-y1;
    view.port.style.aspectRatio=w+' / '+h;
    const scale=Math.min(view.port.clientWidth/w,view.port.clientHeight/h);
    if(scale<=0)return;
    const left=(view.port.clientWidth-w*scale)/2-x1*scale;
    const top=(view.port.clientHeight-h*scale)/2-y1*scale;
    view.world.style.clipPath='inset('+y1+'px '+(page.width-x2)+'px '+(page.height-y2)+'px '+x1+'px)';
    view.world.style.transform='translate('+left+'px,'+top+'px) scale('+scale+')';
    view.world.style.setProperty('--cp-tag-size',Math.min(85,Math.max(12,12/scale))+'px');
    const dpr=window.devicePixelRatio||1;
    for(const [id,node] of Object.entries(view.faces)){
      const [x,y,width,height]=surfaces[id].bounds;
      node.inFrame=x+width>=x1&&x<=x2&&y+height>=y1&&y<=y2;
      node.face.inert=!node.inFrame;
      node.pixelWidth=Math.min(8192,Math.max(1,Math.ceil(width*scale*dpr)));
      node.pixelHeight=Math.min(8192,Math.max(1,Math.ceil(height*scale*dpr)));
    }
    for(const button of view.hardwareButtons||[]){
      const [x,y,bw,bh]=button.panelBounds;
      button.tabIndex=x+bw<x1||x>x2||y+bh<y1||y>y2?-1:0;
    }
    view.camera={bounds,scale,left,top};
    refresh(view);
  }
  function selectFrame(view,key){
    view.mode=key;view.customRect=null;view.marker.hidden=true;
    for(const [id,tab] of Object.entries(view.tabs))tab.setAttribute('aria-pressed',String(id===key));
    fit(view);view.markCCD?.();
    view.status.textContent=baseViews[key].name;
  }
  function refresh(view,clockTick=false){
    const data=view.options.getState()||{},failure=reversionCause();
    if(view.tcsKey)view.tcsKey.hidden=!['afcs','piloto','copiloto'].includes(view.mode);
    if(view.sduHistory&&!clockTick){
      let visible=false;
      for(const button of view.sduHistory.children){
        const seat=button.dataset.seat,shown=view.faces[seat]?.inFrame;
        const canReturn=shown&&view.options.canReturnSdu?.(seat);
        button.disabled=!canReturn;button.hidden=!shown||(!canReturn&&view.mode!=='consoles');
        if(!button.hidden)visible=true;
      }
      view.sduHistory.hidden=!visible;
    }
    if(!clockTick)paintHardware(view,data);
    for(const [id,node] of Object.entries(view.faces)){
      if(clockTick&&(id.startsWith('SDU')||id==='MFD'&&!failure))continue;
      const powered=globalThis.AirframeSim?.powered?.(id)!==false;
      const cleaning=(globalThis.PrimePages?.state?.clean?.[id]||0)>Date.now();
      const available=powered&&!cleaning&&globalThis.ScenarioApp?.state?.failedDisplay!==id;
      const nativeShown=Boolean(node.native&&node.useNative&&available);
      const brightness=Math.max(0,Math.min(100,globalThis.AirframeSim?.state?.displayBrightness?.[id]??100));
      node.face.style.filter=brightness===100?'':'brightness('+brightness+'%)';
      if(node.native)node.native.hidden=!nativeShown;
      node.live.hidden=nativeShown||!available;
      if(!available&&node.layoutKey){closePfwKeypad(node,false);for(const layer of node.paneLayers?.values()||[])releaseMfwLayer(layer);node.paneLayers?.clear();releasePlanPanes(node);SystemSummary.close(node.live);globalThis.MapOverlayStatus?.close(node.live);node.layoutKey=null;node.live.replaceChildren();}
      node.canvas.hidden=nativeShown;
      if(nativeShown||node.inFrame===false)continue;
      if(node.reopen){
        const atHome=isLauncher(view.pages[id]);node.reopen.hidden=atHome;node.home.hidden=!atHome;
        node.reopen.setAttribute('aria-label',id+' · Reabrir '+view.pages[id]);
        if(atHome&&globalThis.PrimePages){const {l,group,tabs,apps}=launchInfo(id);
          if(node.homeTab!==group){
            node.homeTab=group;node.home.replaceChildren();
            tabs.forEach((name,i)=>hot(node.home,view,[2,150+i*62,78,58],{label:id+' · '+name,tag:name,run:()=>l.chooseTab(id,name)}));
            apps.forEach((name,i)=>hot(node.home,view,[84+(i%3)*90,148+Math.floor(i/3)*84,90,82],{label:id+' · '+name,tag:l.labels[name]||name,run:()=>view.openApp(name==='Pairing'?'Connectivity':name,id)}));
          }
        }
      }
      const fields=id.startsWith('SDU')?null:layoutPDU(id,data);
      if(fields&&available){pduTargets(view,node,id,fields,data.flight?.layers||{});SystemSummary.refresh(node.live);}
      canvasPaint(node,(p,w,h)=>{
        if(!powered||failure===id)return rect(p,0,0,w,h,'#05080a');
        if(cleaning){rect(p,0,0,w,h,'#101920');text(p,'CLEAN SCREEN',w/2,h/2,18,white,'center');return;}
        if(id.startsWith('SDU'))return drawSDU(p,w,h,id,data,view.pages[id]);
        activePDU(p,w,h,id,data,fields,node);
      });
    }
    for(const [button,read] of view.indicators){
      const state=String(Boolean(read()));
      if(button.getAttribute('aria-pressed')!==state)button.setAttribute('aria-pressed',state);
    }
  }
  function locate(view,bounds,label){
    if(!Array.isArray(bounds)||bounds.length!==4||!bounds.every(Number.isFinite))return false;
    const [x1,y1,x2,y2]=bounds;
    if(x2<=x1||y2<=y1)return false;
    const w=Math.min(page.width,Math.max(420,(x2-x1)*2.2));
    const h=Math.min(page.height,Math.max(245,(y2-y1)*3,w*.52));
    const left=Math.max(0,Math.min(page.width-w,(x1+x2-w)/2));
    const top=Math.max(0,Math.min(page.height-h,(y1+y2-h)/2));
    view.mode='locate';view.customRect=[left,top,left+w,top+h];
    for(const tab of Object.values(view.tabs))tab.setAttribute('aria-pressed','false');
    const pad=5;position(view.marker,x1-pad,y1-pad,x2-x1+2*pad,y2-y1+2*pad);
    view.marker.hidden=false;view.markCCD?.();fit(view);
    view.status.textContent='Localizado no painel · '+String(label||'Inscrição');
    return true;
  }
  function buildCCD(view){
    const tray=el('div','cp-ccd',view.outer);tray.hidden=true;view.ccd=tray;
    const hw=el('div','cp-ccd-hw',tray);
    const controls=el('div','cp-ccd-controls',tray),title=el('strong','',controls);title.textContent='Cursor Control Device';
    const directions=el('p','',controls);
    directions.textContent='Arraste a esfera ou use as setas para mover o cursor. ENT aciona o comando sob o cursor.';
    const strip=el('div','cp-ccd-keys',controls),name=el('output','',controls);
    const ids=['PPFD','MFD','CPFD','SDU1','SDU2'];
    const cursor=el('span','cp-ccd-cursor',view.world);
    cursor.setAttribute('aria-hidden','true');
    const bounds=flightDeck,center=id=>{
      const [x,y,w,h]=surfaces[id].bounds;
      return {x:x+w*.5,y:y+h*.5};
    };
    let pos=center('MFD'),display='MFD',selected=null;
    function underCursor(){
      if(!display||!view.faces[display])return null;
      const face=view.faces[display].face,box=face.getBoundingClientRect();
      const [left,top,width,height]=surfaces[display].bounds;
      const cx=box.left+(pos.x-left)*box.width/width,cy=box.top+(pos.y-top)*box.height/height;
      const control=document.elementsFromPoint(cx,cy).map(hit=>hit.closest('button,input,select')).find(hit=>hit&&face.contains(hit)&&!hit.disabled);
      return control?{control,cx,cy}:null;
    }
    function render(){
      cursor.hidden=view.mode!=='ccd';if(cursor.hidden)return;
      cursor.style.left=pos.x+'px';cursor.style.top=pos.y+'px';
      display=ids.find(id=>{const [x,y,w,h]=surfaces[id].bounds;return pos.x>=x&&pos.y>=y&&pos.x<=x+w&&pos.y<=y+h;});
      const item=underCursor()?.control;
      const label=item?.getAttribute('aria-label')||item?.title||item?.textContent?.trim()||'';
      name.textContent=display?(label.startsWith(display+' · ')?label:[display,label].filter(Boolean).join(' · ')):'Entre displays';
    }
    function move(dx,dy){
      pos.x=Math.max(bounds[0],Math.min(bounds[2],pos.x+dx));
      pos.y=Math.max(bounds[1],Math.min(bounds[3],pos.y+dy));render();
    }
    function enter(){
      if(!display||globalThis.ScenarioApp?.state?.failedDisplay===display||globalThis.AirframeSim?.powered?.(display)===false)return;
      const hit=underCursor();if(!hit)return;
      selected?.classList.remove('cp-ccd-selected');selected=hit.control;selected.classList.add('cp-ccd-selected');
      if(!selected.ccdRemote?.()){
        if(selected.matches('input,select'))selected.focus();
        else selected.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,clientX:hit.cx,clientY:hit.cy,detail:1}));
      }
      render();
    }
    const key=(parent,cl,value,label,fn)=>{const b=el('button',cl,parent);b.type='button';b.textContent=value;b.setAttribute('aria-label',label);b.title=label;b.onclick=fn;return b;};
    const track=key(hw,'cp-track','','Trackball do CCD',()=>{});
    key(hw,'cp-enter','ENT','CCD · ENT',enter);
    for(const id of ids)key(strip,'',id,'Posicionar cursor em '+id,()=>{pos=center(id);render();track.focus({preventScroll:true});});
    let last=null;
    track.onpointerdown=e=>{last=[e.clientX,e.clientY];track.setPointerCapture(e.pointerId);};
    track.onpointermove=e=>{if(!last)return;move((e.clientX-last[0])*5,(e.clientY-last[1])*5);last=[e.clientX,e.clientY];};
    track.onpointerup=track.onpointercancel=()=>{last=null;};
    track.onkeydown=e=>{
      const delta={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if(delta){e.preventDefault();const step=e.shiftKey?60:10;move(delta[0]*step,delta[1]*step);}
      else if(e.key==='Enter'||e.key===' '){e.preventDefault();enter();}
    };
    const ref=el('span','cp-ccd-ref',controls);ref.textContent='Pilot’s Guide pp. 15 e 137';
    view.markCCD=()=>{tray.hidden=view.mode!=='ccd';if(tray.hidden)selected?.classList.remove('cp-ccd-selected');render();};
    view.markCCD();
  }
  function mount(node,options){
    if(!node||typeof options?.openApp!=='function'||typeof options?.getState!=='function')throw Error('CockpitPanel requires openApp and getState.');
    for(const old of instances)if(old.host===node)release(old);
    node.replaceChildren();
    const outer=el('section','pc12-panel',node);
    outer.setAttribute('aria-label','Painel interativo do PC-12 PRO');

    const bar=el('div','cp-toolbar',outer),nav=el('div','cp-views',bar);
    nav.setAttribute('role','group');nav.setAttribute('aria-label','Ampliação do painel');
    const aux=el('div','cp-aux',bar);
    const help=el('button','cp-help',aux);help.type='button';help.textContent='Marcar controles';
    help.setAttribute('aria-pressed','false');
    const tcsKey=el('button','cp-help',aux);tcsKey.type='button';tcsKey.textContent='TCS · manter pressionado';tcsKey.setAttribute('aria-pressed','false');tcsKey.hidden=true;
    const holdTcs=pressed=>{
      if(!globalThis.AvionicsApp||AvionicsApp.tcsHeld===pressed)return;
      AvionicsApp.act('tcs',{pressed});tcsKey.setAttribute('aria-pressed',String(pressed));
    };
    tcsKey.onpointerdown=e=>{if(e.button===0){tcsKey.setPointerCapture(e.pointerId);holdTcs(true);}};
    tcsKey.onpointerup=tcsKey.onpointercancel=tcsKey.onlostpointercapture=tcsKey.onblur=()=>holdTcs(false);
    tcsKey.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();holdTcs(true);}};
    tcsKey.onkeyup=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();holdTcs(false);}};
    const full=el('button','cp-help',aux);full.type='button';full.textContent='Tela cheia';full.setAttribute('aria-pressed','false');
    const port=el('div','cp-view',outer),hardware=el('canvas','cp-chassis',port),world=el('div','cp-world',port);
    hardware.setAttribute('aria-hidden','true');position(world,0,0,page.width,page.height);
    const caption=el('div','cp-caption',outer),status=el('span','',caption);
    status.setAttribute('role','status');
    const credit=el('a','',caption);credit.href=new URL('assets/pc12-pro-cockpit-poster.pdf',document.baseURI);
    credit.target='_blank';credit.rel='noopener';credit.textContent='Abrir PDF original · Pilatus Training Systems ↗';
    const view={host:node,outer,port,hardware,world,status,options,mode:'painel',customRect:null,
      indicators:[],faces:{},tabs:{},pages:{SDU1:'Apps',SDU2:'Apps'}};
    view.openApp=options.openApp;
    const history=el('div','cp-sdu-history',aux);history.hidden=true;
    history.setAttribute('role','group');history.setAttribute('aria-label','Retorno das SDUs');
    for(const [id,label] of [['SDU1','SDU 1'],['SDU2','SDU 2']]){
      const button=el('button','cp-help',history);button.type='button';button.dataset.seat=id;
      button.textContent='Voltar · '+label;button.onclick=()=>options.returnSdu?.(id);
    }
    view.sduHistory=history;view.tcsKey=tcsKey;
    view.fullChange=()=>{
      const active=document.fullscreenElement===outer||outer.classList.contains('cp-full');
      full.setAttribute('aria-pressed',String(active));full.textContent=active?'Sair da tela cheia':'Tela cheia';
      requestAnimationFrame(()=>fit(view));
    };
    view.escape=e=>{if(e.key==='Escape'&&outer.classList.contains('cp-full')){outer.classList.remove('cp-full');view.fullChange();}};
    full.onclick=async()=>{
      if(document.fullscreenElement===outer){await document.exitFullscreen();return;}
      if(outer.classList.contains('cp-full')){outer.classList.remove('cp-full');view.fullChange();return;}
      try{await outer.requestFullscreen();}catch{outer.classList.add('cp-full');view.fullChange();}
    };
    document.addEventListener('fullscreenchange',view.fullChange);
    document.addEventListener('keydown',view.escape);
    for(const [key,entry] of Object.entries(baseViews)){
      const b=el('button','cp-tab',nav);b.type='button';b.textContent=entry.name;
      b.setAttribute('aria-pressed',String(key===view.mode));view.tabs[key]=b;
      b.onclick=()=>selectFrame(view,key);
    }
    help.onclick=()=>help.setAttribute('aria-pressed',String(outer.classList.toggle('cp-regions')));
    for(const id of Object.keys(surfaces))addFace(view,id);
    const openZone=(area,label,app,display,primary=false)=>hot(world,view,area,{
      label,tag:label,primary,tiny:!primary,run:()=>view.openApp(app,display)
    });
    openZone([1994,501,845,197],'GMC 730 · AFCS','AFCS','PPFD',true);
    function knob(coords,label,kind,display,app,primary=false){
      const b=openZone(coords,label,app,display,primary);
      if(kind==='baro')b.onclick=()=>{const seat=display==='CPFD'?'copilot':'pilot';globalThis.AvionicsApp?.act('std',{seat});view.status.textContent=label+' · '+(view.options.getState().avionics.pfds[seat].std?'STD':'BARO');};
      if(kind==='speed')b.onclick=()=>{AvionicsApp.act('speed-unit');view.status.textContent='SPD · '+AvionicsApp.state.speedUnit;};
      if(kind==='heading')b.onclick=()=>{const a=view.options.getState().avionics;globalThis.AvionicsApp?.act('target',{key:'heading',value:Math.round(a.actualHeading)||360});view.status.textContent=label+' · '+head(a.heading);};
      const hint='Use a roda, arraste para cima ou para baixo, ou use as setas. Shift altera o passo.';
      b.title=label+' · '+hint;b.setAttribute('aria-description',hint);
      b.style.touchAction='none';
      const seat=display==='CPFD'?'copilot':'pilot';
      let startY=null,moved=false;
      function turn(direction,coarse){
        const a=view.options.getState().avionics,api=globalThis.AvionicsApp;
        if(!a||!api)return;
        if(kind==='speed'){
          if(!api.reference('ias').editable)return;
          for(let i=0;i<Math.abs(direction);i++)api.act('speed-step',{value:Math.sign(direction)});
          const selected=api.reference('ias');view.status.textContent='SPD · '+selected.value+' '+selected.unit;return;
        }
        if(kind==='baro'){
          const inches=a.pfds?.[seat]?.baro??29.92;
          const hpa=a.baroUnit==='HPA';
          const value=hpa?Math.max(914,Math.min(1084,Math.round(inches*33.86389)+direction)):
            Number(Math.max(27,Math.min(32,inches+direction*.01)).toFixed(2));
          if(a.pfds?.[seat]?.std)api.act('std',{seat});
          api.act('baro',{seat,value});view.status.textContent=label+' · '+value+(hpa?' hPa':' inHg');return;
        }
        let target=kind,value;
        if(kind==='heading')value=((a.heading-1+direction*(coarse?10:1)+3600)%360)+1;
        if(kind==='altitude')value=Math.max(-1000,Math.min(45000,a.altitude+direction*(coarse?1000:100)));
        if(kind==='vertical'){
          if(a.vertical==='VS'){target='vs';value=Math.max(-5000,Math.min(5000,a.vs+direction*100));}
          else if(a.vertical==='PIT'&&typeof globalThis.FlightDeck?.adjustPitchReference==='function'){
            const ref=globalThis.FlightDeck.adjustPitchReference(direction*.5);view.status.textContent='PIT · '+ref.toFixed(1)+'°';return;
          }else return;
        }
        api.act('target',{key:target,value});view.status.textContent=label+' · '+value;
      }
      b.addEventListener('wheel',e=>{e.preventDefault();turn(e.deltaY<0?1:-1,e.shiftKey);},{passive:false});
      b.addEventListener('keydown',e=>{
        if(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].includes(e.key)){
          e.preventDefault();turn(e.key==='ArrowUp'||e.key==='ArrowRight'?1:-1,e.shiftKey);
        }else if(e.key==='Home'&&kind==='heading'){
          e.preventDefault();const a=view.options.getState().avionics;
          globalThis.AvionicsApp?.act('target',{key:'heading',value:Math.round(a.actualHeading)||360});
        }else if(e.key==='Home'&&kind==='baro'){e.preventDefault();globalThis.AvionicsApp?.act('std',{seat});}
      });
      b.onpointerdown=e=>{startY=e.clientY;moved=false;b.setPointerCapture(e.pointerId);};
      b.onpointermove=e=>{if(startY===null)return;
        const n=Math.trunc((startY-e.clientY)/9);
        if(n){moved=true;turn(n,e.shiftKey);startY-=n*9;}
      };
      b.onlostpointercapture=()=>{startY=null;};
      b.addEventListener('click',e=>{if(moved){moved=false;e.preventDefault();e.stopImmediatePropagation();}},{capture:true});
    }
    knob([1752,585,111,101],'BARO · Piloto','baro','PPFD','Altimeter',true);
    knob([2961,585,111,101],'BARO · Copiloto','baro','CPFD','Altimeter',true);
    const keys=[['AT',2097,657],['APR',2184,657],['NAV',2257,657],['BANK',2257,555],['YD',2767,555],['HDG',2329,657],['VS',2461,657],['FLC',2534,657],['ALT',2605,657],['AP',2694,555],['FD',2731,608]];
    for(const [key,x,y] of keys)hot(world,view,[x-23,y-19,46,38],{
      label:'GMC 730 · '+(key==='HDG'?'HDG/T':key),tag:key,tiny:true,run:()=>{
        if(typeof options.onControl==='function'){options.onControl('mode',{value:key});refresh(view);}
        else view.openApp('AFCS','PPFD');
      }
    });
    hot(world,view,[2705,638,48,38],{label:'GMC 730 · L/R',tag:'FD SOURCE',tiny:true,run:()=>{
      const a=view.options.getState().avionics;a.fdSource=a.fdSource==='copilot'?'pilot':'copilot';
      window.dispatchEvent(new CustomEvent('avionics-change',{detail:a}));
      return 'FD SOURCE · '+(a.fdSource==='pilot'?'L':'R');
    }});
    hot(world,view,[2057,529,78,91],{label:'GMC 730 · FMS/MAN',tag:'FMS / MAN',tiny:true,run:()=>{
      AvionicsApp.act('speed-source');return 'Speed Reference · '+AvionicsApp.state.speedSource;
    }});
    knob([2073,553,46,46],'GMC 730 · SPD','speed','PPFD','AFCS');
    knob([2290,535,78,82],'HDG/TRK · Seletor','heading','PPFD','AFCS');
    knob([2566,535,78,82],'ALT · Seletor','altitude','PPFD','AFCS');
    knob([2438,530,47,102],'DN / UP · Referência vertical','vertical','PPFD','AFCS');
    const af=globalThis.AirframeSim,chassis=globalThis.PanelChassis;
    for(const masterKey of chassis?.masterKeys||[]){
      const {display,level,x,y}=masterKey;const name=level==='caution'?'Master Caution':'Master Warning';
      hot(world,view,[x,y,79,48],{label:display+' · '+name,tag:name,tiny:true,run:()=>PFWCas.act(display,level)});
    }
    const direct=(box,label,action,read)=>{
      const b=hot(world,view,box,{label,tag:label,tiny:true,run:()=>{const feedback=action();refresh(view);return feedback;}});
      if(read)view.indicators.push([b,read]);
      return b;
    };
    openZone([654,1190,267,276],'Instrumento de reserva','Standby Instruments','PPFD');
    openZone([665,1731,152,156],'Cronômetro','Timers & Messages','PPFD');
    openZone([2862,1575,417,315],'Cabin Environment','ECS','MFD');
    direct([984,1755,139,154],'FEATHER INHIBIT',()=>{af.state.featherInhibit=!af.state.featherInhibit;af.notify();},()=>af.state.featherInhibit);
    direct([421,1615,164,226],'Parking Brake',()=>af.setPark(!af.state.park),()=>af.state.park);
    direct([1792,1566,177,317],'Landing Gear',()=>{
      const next=af.state.gear==='DOWN'?'UP':'DOWN';return af.setGear(next)?'GEAR · '+next:'GEAR · '+af.state.gear;
    },()=>af.state.gear==='DOWN');
    ['PROBES','LH WSHLD','RH WSHLD','INERT SEP','PROPELLER','BOOTS'].forEach((name,i)=>{
      direct([1542+(i%3)*66,1625+Math.floor(i/3)*122,61,104],name,()=>{
        af.state.ice[name]=!af.state.ice[name];af.notify();
      },()=>af.state.ice[name]);
    });
    const flag=k=>{af.state[k]=!af.state[k];af.notify();};
    direct([2189,2310,93,112],'TRIM INTERRUPT',()=>flag('trimInterrupt'),()=>af.state.trimInterrupt);
    direct([2518,2302,114,117],'FLAP INTERRUPT',()=>flag('flapInterrupt'),()=>af.state.flapInterrupt);
    openZone([2293,2320,211,93],'STAB / AILERON TRIM','Trim & Flaps','MFD');
    openZone([2165,2456,329,476],'Power lever','Power & Flaps','MFD');
    [0,15,30,40].forEach((n,i)=>direct([2509,2510+i*90,134,89],'FLAP '+n+'°',()=>af.setFlaps(n),()=>af.state.flaps===n));
    ['PPFD','SDU1','MFD','SDU2','CPFD'].forEach((id,i)=>{
      const b=openZone([2176+i*96,2949,86,100],id+' · Brilho','Display Lighting',id);
      const adjust=n=>{const s=af.state.displayBrightness;s[id]=Math.max(0,Math.min(100,s[id]+n));af.notify();view.status.textContent=id+' · '+s[id]+'%';};
      b.addEventListener('wheel',e=>{e.preventDefault();adjust(e.deltaY<0?5:-5);},{passive:false});
      b.onkeydown=e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();adjust(e.key==='ArrowUp'?5:-5);}};
    });
    for(const q of chassis?.getSwitches()||[])direct([q.x-31,q.y-36,62,61],q.name,()=>chassis.interactSwitch(q.name),()=>chassis.switchState(af.state,q.name));
    for(const q of chassis?.getBreakers()||[])direct([q.x-29,q.y-18,58,54],q.name,()=>chassis.interactBreaker(q.key),()=>af.state.circuits[q.key]);
    hot(world,view,[2225,3073,375,302],{label:'Cursor Control Device',tag:'CCD',primary:true,run:()=>selectFrame(view,'ccd')});
    view.hardwareButtons=Array.from(world.children).filter(el=>el.classList.contains('cp-hot'));
    view.marker=el('div','cp-location',world);view.marker.hidden=true;view.marker.setAttribute('aria-hidden','true');
    buildCCD(view);outer.insertBefore(view.ccd,caption);
    view.stateChange=e=>refresh(view,e.type==='prime-timer-tick');
    for(const type of changeEvents)window.addEventListener(type,view.stateChange);
    instances.add(view);
    view.resize=typeof ResizeObserver==='function'?new ResizeObserver(()=>fit(view)):null;view.resize?.observe(port);
    fit(view);status.textContent='Painel';return view;
  }
  // The enlarged instrument uses the physical pane's logical dimensions and touch regions.
  const enlargedPanes=new WeakMap();
  function unmountMfw(host){enlargedPanes.get(host)?.();}
  function mountMfw(host,app,hooks,pfw=false,example=false){
    unmountMfw(host);
    const requested=hooks.display;
    const id=['PPFD','CPFD','MFD'].includes(requested)?requested:requested==='SDU2'?'CPFD':'PPFD',wm=StudyApps.windowManager;
    const viewport=el('section','cp-mfw-viewport',host);viewport.setAttribute('aria-label',paneTitle(app));
    const face=el('div','cp-mfw-surface',viewport);
    const node={canvas:el('canvas','',face),live:el('div','cp-live-targets',face),layoutKey:null};
    if(example)globalThis.PFWCas?.resetExample?.('A-1');
    node.canvas.setAttribute('aria-hidden','true');
    const [screenW,screenH]=surfaces[id].size;
    const status=el('output','cp-screenreader',viewport);status.setAttribute('aria-live','polite');
    const view={status,options:{getState:hooks.getState||(()=>globalThis.Studio?.getState?.()||{})},openApp:(name,seat,options)=>hooks.open(name,options),
      navigateMfw:(name,seat,pane)=>{wm.setContent(id,pane,name);hooks.open(name);},redrawMfw:schedule};
    const masterKeys=[];
    if(example){
      const bar=el('div','cp-example-masters',host);bar.setAttribute('role','group');bar.setAttribute('aria-label','Master alerts · Figure A-1');
      for(const level of ['caution','warning']){
        const key=el('button','',bar);key.type='button';key.textContent='Master '+(level==='caution'?'Caution':'Warning');
        key.onclick=()=>PFWCas.act('A-1',level,{example:true});masterKeys.push([key,level]);
      }
    }
    let raf=0,disposed=false;
    function schedule(){if(!disposed&&!raf)raf=requestAnimationFrame(draw);}
    function draw(){
      raf=0;if(disposed||!host.isConnected)return;
      const data=view.options.getState()||{},layout=layoutPDU(id,data);
      const panes=layout.filter(f=>f.kind===(pfw?'PFD':'MFW'));
      const selected=data.windows?.[id]?.selectedMfw;
      const base=panes.find(f=>f.pane===selected)||panes[0];
      // A study view without an available physical MFW can still be inspected in full format.
      const w=screenW*(example?1:base?.w??(pfw?1:.81)),h=screenH*(example?1:base?.h??(pfw?1:.962));
      const field=pfw?{x:0,y:0,w:1,h:1,kind:'PFD',app,seat:base?.seat||(id==='CPFD'?'CPFD':'PPFD'),casExample:example,split:!example&&layout.some(f=>f.kind==='MFW')}:
        {x:0,y:0,w:1,h:1,kind:'MFW',app,pane:base?.pane||'main',sideDock:Boolean(base&&base.h<.7)};
      if(example)for(const [button,level] of masterKeys)button.disabled=!PFWCas.view('A-1',{example:true}).master[level];
      viewport.style.setProperty('--mfw-aspect',String(w/h));
      const scale=viewport.clientWidth/w;if(!scale)return;
      Object.assign(face.style,{width:w+'px',height:h+'px',transform:'scale('+scale+')'});
      const dpr=Math.max(1,devicePixelRatio||1);
      node.w=w;node.h=h;node.pixelWidth=Math.round(w*scale*dpr);node.pixelHeight=Math.round(h*scale*dpr);
      const fields=[field];pduTargets(view,node,id,fields,data.flight?.layers||{});
      canvasPaint(node,(ctx)=>activePDU(ctx,w,h,id,data,fields,node));
    }
    const observer=new ResizeObserver(schedule);observer.observe(viewport);
    const events=[...changeEvents,'flight-change','panel-static-change','native-chart-change'];
    for(const name of events)window.addEventListener(name,schedule);
    function dispose(){
      disposed=true;observer.disconnect();cancelAnimationFrame(raf);
      for(const name of events)window.removeEventListener(name,schedule);
      closePfwKeypad(node,false);releasePlanPanes(node);
      for(const layer of node.paneLayers?.values()||[])releaseMfwLayer(layer);
      enlargedPanes.delete(host);
    }
    enlargedPanes.set(host,dispose);draw();return true;
  }
  const changeEvents=['pfw-cas-change','prime-timer-tick','scenario-change','avionics-change','guidance-change','airframe-change','prime-pages-change','window-manager-change','procedure-pane-change','guide-traffic-change','hazard-change','landing-perf-change','takeoff-perf-change'];
  function release(view){
    view.resize?.disconnect();
    document.removeEventListener('fullscreenchange',view.fullChange);document.removeEventListener('keydown',view.escape);
    for(const type of changeEvents)window.removeEventListener(type,view.stateChange);
    instances.delete(view);
  }
  return {
    mount,
    mapPane:{frame:mapFrame,paintChrome:paintMapChrome},mountMfw,unmountMfw,
    pfwStudy:{has:id=>id==='A-1'||id==='2-1',title:id=>id==='A-1'?'CAS Window · PFW':'Primary Flight Window',
      mount:(host,id,hooks)=>mountMfw(host,id==='A-1'?'CAS Window':'Primary Flight Window',hooks,true,id==='A-1'),unmount:unmountMfw},
    tick(){for(const view of instances)if(view.host.isConnected)refresh(view);},
    nativeHost(display){for(const view of instances)if(view.host.isConnected)return view.faces[display]?.native||null;return null;},
    useNative(display,on){for(const view of instances){const n=view.faces[display];if(n?.native){n.useNative=Boolean(on);refresh(view);}}},
    paintInstrument(p,w,h,kind,display,canResize=true){
      const view=[...instances].find(v=>v.host.isConnected);
      const state=view?.options.getState()||globalThis.Studio?.getState?.()||{};
      const {a,f}=fromState(state);
      withBox(p,0,0,w,h,()=>{if(kind==='PFD')drawPFD(p,w,h,a,f,display==='CPFD'||display==='SDU2'?'CPFD':'PPFD',canResize);
        else if(kind==='EIS')drawEIS(p,w,h,a,f);else drawWindow(p,w,h,kind||'Map',a,f,display);});
    },
    setPage(display,name){
      if(!['SDU1','SDU2'].includes(display)||!name)return;
      for(const view of instances){view.pages[display]=name;refresh(view);}
    },
    activate(){for(const view of instances)refresh(view);},
    focus(frame){if(Object.hasOwn(baseViews,frame))for(const view of instances)selectFrame(view,frame);},
    locate(bounds,label){
      let found=false;
      for(const view of instances)if(view.host.isConnected)found=locate(view,bounds,label)||found;
      return found;
    },
    refresh(){for(const view of instances){
      if(!view.host.isConnected){release(view);continue;}
      fit(view);
    }}
  };
})();
