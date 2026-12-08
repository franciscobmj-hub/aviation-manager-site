/* Expandable EIS groups in the Pilatus PC-12 PRO Pilot's Guide, Fig. 3-2. */
globalThis.SystemSummary = (() => {
  'use strict';
  const groups = ['Engine', 'Fuel', 'Electrical', 'Environmental'];
  const forms = new WeakMap();
  const cyan = '#79e7ed';
  const format = (value, digits = 0) => Number.isFinite(value) ? value.toFixed(digits) : '––';
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const indication = () => globalThis.AirframeSim?.indications?.() || {};
  function temperature(value){
    const unit=globalThis.PrimePages?.state?.setup?.cabin==='°F'?'°F':'°C';
    return {unit,value:Number.isFinite(value)?Math.round(unit==='°F'?value*9/5+32:value):null};
  }
  function tempLabel(value){const t=temperature(value);return (t.value??'––')+' '+t.unit;}
  const torquePsi=io=>Number.isFinite(io.torquePsi)?io.torquePsi:io.torque===0?0:null;
  function endurance(total, flow) {
    if (!Number.isFinite(total) || !(flow > 0)) return '––:––';
    const minutes = clamp(Math.floor(total * 60 / flow), 0, 1439);
    return Math.floor(minutes / 60) + ':' + String(minutes % 60).padStart(2,'0');
  }
  function destinationElevation(s, flight) {
    if (s.elevMode === 'MAN') return s.fieldElev;
    const f = flight || globalThis.FlightSuite?.state?.();
    const dest = f?.points?.find(p => p.id === f.route?.at(-1));
    return f?.navGuidance?.approach?.thresholdElevationFt ?? dest?.elevationFt ?? dest?.elevation;
  }
  // Normal mode stacks both groups. Reversionary mode places the groups beside each other (figs. 3-2 and 3-6).
  const referenceBoxes = [[4,191,115,36], [4,256,227,104], [4,551,227,51], [4,649,227,60]];
  function layout(w,h,mode) {
    const wide=mode ? mode==='reversionary' : w/h>.82;
    const width=wide?470:235,height=wide?367:743;
    const scale=Math.min(w/width,h/height);
    return {scale,x:(w-width*scale)/2,y:(h-height*scale)/2,wide};
  }
  function regions(w,h,mode) {
    const {scale,x,y,wide}=layout(w,h,mode);
    return referenceBoxes.map(([left,top,width,height],i)=>{
      const right=wide&&i>=2;
      return [(x+(left+(right?235:0))*scale)/w,(y+(top-(right?373:0))*scale)/h,width*scale/w,height*scale/h];
    });
  }
  function paint(ctx,w,h,avionics,flight,mode) {
    const {x,y,scale,wide}=layout(w,h,mode);
    if(!(scale>0))return;
    const s=avionics?.systems||{},io=indication(),plant=globalThis.AirframeSim?.state||{},deck=globalThis.FlightDeck?.state||{};
    const bg='#262a2d',panel='#3d4144',ink='#e9ebe8',normal='#81bb65',amber='#eab749',red='#d65045',magenta='#b678b0',dim='#919798';
    const valid=(v,min=-Infinity,max=Infinity)=>Number.isFinite(v)&&v>=min&&v<=max;
    const fill=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
    const box=(x,y,w,h,r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();};
    function line(points,color,width=1,closed=false) {
      ctx.beginPath();ctx.moveTo(...points[0]);
      for(const point of points.slice(1))ctx.lineTo(...point);
      if(closed){ctx.closePath();ctx.fillStyle=color;ctx.fill();}
      else{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
    }
    function label(text,x,y,size,color=ink,align='left',weight='normal') {
      ctx.fillStyle=color;ctx.font=weight+' '+size+'px "Arial Narrow", "Liberation Sans Narrow", Arial, "Liberation Sans", sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(String(text),x,y);
    }
    const reading=(v,x,y,size,digits=0,color=normal,align='left')=>label(format(v,digits),x,y,size,Number.isFinite(v)?color:amber,align);
    const cross=(x,y,r)=>{line([[x-r,y-r],[x+r,y+r]],amber,2);line([[x-r,y+r],[x+r,y-r]],amber,2);};
    const arc=(x,y,r,a,b,color,lw)=>{ctx.strokeStyle=color;ctx.lineWidth=lw;ctx.beginPath();ctx.arc(x,y,r,a,b);ctx.stroke();};
    const rad=d=>d*Math.PI/180;
    const polar=(cx,cy,deg,r)=>[cx+Math.cos(rad(deg))*r,cy+Math.sin(rad(deg))*r];
    function dial(x,y,key,value,lo,hi,digitalLo,digitalHi,unit,digits,ticks) {
      const r=49,angles=ticks.map(([a])=>a);
      arc(x,y,r,Math.PI,2*Math.PI,dim,1.6);
      arc(x,y,r,rad(key==='NG'?angles[1]:180),rad(key==='NG'?angles[2]:angles[1]),normal,2.4);
      ticks.forEach(([deg,color])=>line([polar(x,y,deg,r+1),polar(x,y,deg,r-9)],color,2));
      const ok=valid(value,digitalLo,digitalHi);
      // NG uses a compressed lower range. The 75.0% captioned example lies at twelve o'clock.
      const fraction=key==='NG'?(value<=75?.5*clamp(value/75,0,1):.5+.5*clamp((value-75)/45,0,1)):clamp((value-lo)/(hi-lo),0,1);
      const angle=180+180*fraction;
      if(ok){
        const shade=ctx.createRadialGradient(x,y,0,x,y,r-3);
        shade.addColorStop(0,'#727575');shade.addColorStop(1,bg);ctx.fillStyle=shade;
        ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,r-3,Math.PI,rad(angle));ctx.closePath();ctx.fill();
      }
      if(ok)line([polar(x,y,angle-90,3.3),polar(x,y,angle,r-2),polar(x,y,angle+90,3.3),polar(x,y,angle+180,3.5)],normal,1,true);
      else cross(x,y-16,10);
      label(key,x-r,y+21,12);
      reading(ok?value:null,x+3,y+19,21,digits,normal,'center');
      label(unit,x+29,y+21,12);
    }
    function oil(x,labelX,value,min,max,displayLo,displayHi,unit,dir) {
      const top=113,bottom=158;
      line([[x,top],[x,bottom]],dim,2);
      for(const [y,col] of [[114,red],[129,normal],[150,amber]])line([[x-5,y],[x+5,y]],col,1.6);
      if(valid(value,displayLo,displayHi)){
        const y=bottom-(bottom-top)*clamp((value-min)/(max-min),0,1);
        line([[x,y],[x+dir*10,y-4],[x+dir*10,y+4]],normal,1,true);
      }else cross(x,136,5);
      label(unit,labelX,158,11,ink,'center');reading(valid(value,displayLo,displayHi)?value:null,x,178,21,0,normal,'center');
    }
    function tank(x,direction,value){
      const top=264,bottom=351,width=11;
      ctx.strokeStyle=dim;ctx.lineWidth=1;ctx.strokeRect(x,top,width,bottom-top);
      for(let n=0;n<5;n++){
        const y=top+n*(bottom-top)/4,edge=direction>0?x+width:x;
        line([[edge,y],[edge+direction*5,y]],ink,.9);
      }
      if(valid(value,0,1450)){
        const y=bottom-(bottom-top)*clamp(value/1334,0,1);
        fill(x+1,y,width-2,bottom-y,'#d7dbdb');
        const edge=direction>0?x:x+width,color=value===0?red:value<=120?amber:normal;
        line([[edge,y],[edge-direction*9,y-4],[edge-direction*9,y+4]],color,1,true);
      }else cross(x+width/2,(top+bottom)/2,7);
      line([[x,bottom-8],[x+width,bottom-8]],amber,1.3);line([[x-2,bottom],[x+width+2,bottom]],red,2);
    }
    function badge(text,on,x,y,w){
      if(on===true){box(x,y,w,18,1.7,normal);label(text,x+w/2,y+9.5,11.4,'#101b12','center','bold');}
    }
    function groupTop(){
      dial(60,73,'TRQ',torquePsi(io),0,55,0,70,'PSI',1,[[231,ink],[302,amber],[327,red]]);
      dial(173,73,'ITT',io.itt,400,1200,0,1200,'°C',0,[[180,normal],[288,amber],[301,red]]);
      dial(60,160,'NG',io.ng,0,120,0,120,'%',1,[[194,ink],[240,amber],[311,amber],[340,red]]);
      if(['IDL','MCP','T/O'].includes(io.powerLeverRating)){
        label(io.powerLeverRating,117,12,14,normal,'center');
        if(io.powerLeverRating!=='IDL'&&valid(io.ratedTorquePsi,0,55)){
          const a=180+180*io.ratedTorquePsi/55;
          line([polar(60,73,a,51),polar(60,73,a-4,58),polar(60,73,a+4,58),polar(60,73,a,51)],ink,1.1);
        }
      }
      label('Oil',174,114,12,ink,'center');oil(146,161,io.oilTemp,0,120,-45,120,'°C',-1);oil(205,189,io.oilPressure,50,150,0,200,'PSI',1);
      box(4,191,115,36,7,panel);label('NP',9,211,12);reading(valid(io.np,0,1870)?io.np:null,83,210,21,0,s.propLowSpeed?cyan:normal,'right');label('RPM',88,211,12);
      label('T1',122,212,12);reading(io.inletTemp,195,211,20,0,ink,'right');label('°C',202,212,12);
      [['L Pump',io.pumpL],['R Pump',io.pumpR],['Starter',io.starter],['Ignition',io.ignition]].forEach(([name,on],i)=>badge(name,on,4+i*57.5,232,54.5));
      box(4,256,227,104,7,panel);tank(24,1,s.fuelL);tank(71,-1,s.fuelR);label('Fuel',53,269,12,ink,'center');label('½',53,309,16,ink,'center');
      const total=valid(s.fuelL,0,1450)&&valid(s.fuelR,0,1450)?s.fuelL+s.fuelR:null,ff=valid(io.fuelFlow,0,800)?io.fuelFlow:null;
      for(const [i,[key,value,unit]] of [['QTY',format(total),'LB'],['FF',format(ff),'LB/H'],['END',endurance(total,ff),'H:M']].entries()){
        const y=277+i*33;label(key,103,y+1,11);label(value,190,y,20,value.includes('–')?amber:ink,'right');label(unit,192,y+1,11);
      }
    }
    function gear(x,y,index){
      const status=String(io.gearStatus?.[index]??plant.gear??'').toUpperCase();
      if(status==='DOWN'){box(x-12,y-23,24,46,12,normal);label('DN',x,y+1,13,'#101b12','center','bold');}
      else if(['UP','UP DECLUTTER','UP WARNING'].includes(status)){
        const color=status==='UP DECLUTTER'?dim:ink;
        if(status==='UP WARNING')fill(x-11,y-10,22,20,red);
        ctx.strokeStyle=color;ctx.lineWidth=1;ctx.strokeRect(x-11,y-10,22,20);label('UP',x,y+1,13,color,'center');
      }else if(status==='IN TRANSIT'||status==='IN TRANSIT WARNING'){
        ctx.save();ctx.beginPath();ctx.rect(x-11,y-10,22,20);ctx.clip();
        fill(x-11,y-10,22,20,status.endsWith('WARNING')?red:'#181b1c');
        for(let offset=-30;offset<26;offset+=8)line([[x+offset,y+12],[x+offset+24,y-12]],ink,3);
        ctx.restore();
      }else{fill(x-11,y-10,22,20,'#705c21');ctx.strokeStyle=amber;ctx.lineWidth=1;ctx.strokeRect(x-11,y-10,22,20);cross(x,y,9);}
    }
    function plane(x,y,points,color,angle=0){
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);line(points,color,1,true);ctx.restore();
    }
    function trim(){
      const moving=Number.isFinite(deck.trim)?deck.trim:null,model=io.trim||{};
      const axes=[[39,511,model.aileron],[117,508,model.rudder],[193,509,moving]];
      axes.forEach(([x,y,value],i)=>{
        const col=deck.onGround===true?normal:ink;
        const sweep=i===0?[-28,28]:i===1?[-115,-35]:[122,238];
        for(let j=0;j<5;j++){const a=sweep[0]+(sweep[1]-sweep[0])*j/4;line([polar(x,y,a,35),polar(x,y,a,39)],j===2?normal:ink,1.2);}
        const shapes=[
          [[-33,0],[-7,-2],[-3,-4],[-1,-12],[1,-12],[3,-4],[7,-2],[32,0],[8,2],[-7,2]],
          [[0,-29],[3,-19],[3,-9],[24,4],[24,7],[3,2],[2,19],[9,23],[9,25],[0,22],[-9,25],[-9,23],[-2,19],[-3,2],[-24,7],[-24,4],[-3,-9],[-3,-19]],
          [[-31,0],[-18,-3],[11,-4],[17,-6],[22,-15],[29,-15],[26,-4],[18,-1],[0,2],[-20,2]]
        ];
        // The three axes have distinct data sources. An unavailable axis carries the guide's amber X.
        if(value===null||!Number.isFinite(value))cross(x,y,8);
        else plane(x,y,shapes[i],col,rad(i===2?-clamp(value,-1,1)*40:clamp(value,-1,1)*35));
      });
    }
    function groupBottom(){
      [[64,405],[36,440],[93,440]].forEach(([x,y],i)=>gear(x,y,i));
      const origin=[146,392],flap=plant.flaps;
      for(const [d,tx,ty] of [[0,211,393],[15,198,430],[30,171,454],[40,147,462]]){
        const a=d===0?0:d*1.46;
        line([polar(...origin,a,51),polar(...origin,a,58)],dim,1.1);
        label(d,tx,ty,17,d===flap&&d!==0?normal:ink);
      }
      if(valid(flap,0,40)){
        const color=flap===0&&deck.onGround===false?dim:flap===0?ink:normal;
        plane(...origin,[[-6,0],[-5,-3],[1,-5],[9,-4],[51,0],[9,4],[0,5]],color,rad(flap*1.46));
      }else cross(149,403,8);
      trim();
      box(4,551,227,51,7,panel);
      for(let i=1;i<=2;i++){
        const x=i===1?7:116,charge=plant['battery'+i];label('BAT '+i,x,570,12);
        ctx.strokeStyle=dim;ctx.lineWidth=1;ctx.strokeRect(x+33,561,65,13);
        if(valid(charge,0,1))fill(x+34,562,63*charge,11,normal);
        [[15,red],[33,amber]].forEach(([dx,c])=>fill(x+33+dx,557,2,4,c));
        reading(io['bat'+i],x,588,19,1);label('V',x+42,590,12);reading(io.batAmps,x+56,588,19);label('A',x+95,590,12);
      }
      const ice=plant.ice||{};[['INERT SEP',ice['INERT SEP']],['Propeller',ice.PROPELLER],['Pusher Ice Mode',ice['Pusher Ice Mode']],['Boots',ice.BOOTS]].forEach(([name,on],i)=>badge(name,on,4+i%2*115,606+22*Math.floor(i/2),112));
      box(4,649,227,60,7,panel);
      const elev=destinationElevation(s,flight);
      if(s.elevMode==='MAN'){box(8,660,25,12,1,normal);label('MAN',20.5,666,10,'#152018','center','bold');}
      else label('FMS',8,666,12);
      label('ELEV',35,666,12);
      const dest=s.elevMode!=='MAN'?flight?.route?.at(-1):null;
      label(valid(elev)?(dest?dest+' ':'')+format(elev):'––',67,665,16,valid(elev)?magenta:amber);
      const destText=valid(elev)?(dest?dest+' ':'')+format(elev):'––';const end=68+ctx.measureText(destText).width;label('FT',end,667,11);
      [['CAB ALT',io.cabinAltitude,'FT',0],['ΔP',io.differentialPressure,'PSI',2],['CAB Rate',io.cabinRate,'FPM',0]].forEach(([key,v,unit,d],i)=>{
        const x=[8,85,153][i];label(key,x,684,12);const value=valid(v)?((i===2&&v>=0)?'+':'')+format(v,d):'––';
        label(value,x,699,17,valid(v)?(i===2?ink:normal):amber);const width=ctx.measureText(value).width;label(unit,x+width+1,701,11);
      });
      [['HI Field',io.highField],['Low CAB',s.lowCab],['PAX OXY',io.paxOxy]].forEach(([name,on],i)=>badge(name,on,4+i*76.5,714,73.5));
    }
    ctx.save();fill(0,0,w,h,bg);ctx.translate(x,y);ctx.scale(scale,scale);groupTop();
    if(wide){line([[234,0],[234,367]],'#616566');ctx.translate(235,-373);}
    groupBottom();ctx.restore();
  }
  function element(parent, tag, cls, text) {
    const el=document.createElement(tag);el.className=cls;
    if(text!==undefined)el.textContent=text;
    parent.append(el);return el;
  }
  function button(parent,label,onClick,cls='') {
    const b=element(parent,'button',cls,label);b.type='button';b.addEventListener('click',onClick);return b;
  }
  function close(host, restoreFocus=false) {
    const form=forms.get(host);if(!form)return;
    globalThis.GuideSystems?.unmount(form.body);
    form.root.remove();forms.delete(host);
    form.origin.setAttribute('aria-expanded','false');
    if(restoreFocus&&form.origin.isConnected)form.origin.focus({preventScroll:true});
  }
  function refresh(host) {
    const form=forms.get(host);
    if(!form)return;
    if(!form.root.isConnected){globalThis.GuideSystems?.unmount(form.body);forms.delete(host);return;}
    form.redraw?.();
  }
  function show(host,box,region,origin,id,group) {
    const previous=forms.get(host);
    close(host);
    if(previous?.origin===origin)return;
    const pane=element(host,'section','cp-system-pop');
    pane.setAttribute('role','dialog');pane.setAttribute('aria-label',id+' · '+group);
    const title=element(pane,'header','cp-system-title');
    const back=button(title,'↶',()=>close(host,true));back.setAttribute('aria-label','Voltar · '+group);
    const symbol=globalThis.ManualSymbols?.markup('Back');if(symbol)back.innerHTML=symbol;
    element(title,'strong','',group==='Environmental'?'Environment':group);
    const body=element(pane,'div','cp-system-body');
    const form={root:pane,body,origin};forms.set(host,form);
    origin.setAttribute('aria-expanded','true');
    const maxX=host.clientWidth||640,maxY=host.clientHeight||400;
    const dimensions={Engine:[181,177],Fuel:[364,166],Electrical:[301,121],Environmental:[353,188]};
    const [refWidth,refHeight]=dimensions[group];
    const scale=Math.min(maxX/refWidth,maxY/refHeight,1.28*layout(box.w,box.h).scale);
    const width=Math.max(1,refWidth*scale),height=Math.max(1,refHeight*scale);
    const right=box.x+box.w,left=box.x-width;
    const x=right+width<=maxX?right:left>=0?left:clamp(region.x,0,maxX-width);
    const y=clamp(box.y+box.h*.046,0,maxY-height);
    Object.assign(pane.style,{width:width+'px',height:height+'px',left:x+'px',top:y+'px'});
    pane.dataset.group=group;
    pane.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();close(host,true);}};
    globalThis.GuideSystems.mount(body,'3-3',{display:id,systemsGroup:group==='Environmental'?'ECS':group,onRefresh:fn=>{form.redraw=fn;}});
    refresh(host);back.focus({preventScroll:true});
  }
  function mount(host,box,id) {
    close(host);
    regions(box.w,box.h).forEach(([x,y,w,h],i)=>{
      const area={x:box.x+x*box.w,y:box.y+y*box.h,w:w*box.w,h:h*box.h};
      const trigger=button(host,'',()=>show(host,box,area,trigger,id,groups[i]),'cp-system-target');
      trigger.title=id+' · '+groups[i];trigger.setAttribute('aria-label',trigger.title);trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-expanded','false');
      Object.assign(trigger.style,{left:area.x+'px',top:area.y+'px',width:area.w+'px',height:area.h+'px'});
    });
  }
  return {paint,mount,close,refresh,endurance,destinationElevation,regions,temperature,tempLabel,torquePsi};
})();
