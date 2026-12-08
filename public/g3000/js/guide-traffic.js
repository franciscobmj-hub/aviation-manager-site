/* Garmin G3000 PRIME Pilot's Guide for the PC-12 PRO, figures 6-143, 6-144 and 6-150. */
globalThis.GuideTraffic=(()=>{
  'use strict';
  const ids=new Set(['6-143','6-144','6-150']);
  const ink='#f1f3ef',cyan='#9bdfe6',amber='#ffcd37',paper='#242829',blue='#075a91';
  const ranges=[750/6076.12,2,5,6,10,20,40],filterNames=['Normal','Above','Below','Unrestricted'];
  const limits={Normal:[-2700,2700],Above:[-2700,9900],Below:[-9900,2700],Unrestricted:[-9900,9900]};
  const examples=new Map(),mounts=new Map(),fallback={targets:false,flightIDs:false,plan:false};
  const studyContacts=[
    {key:'selected',id:'PIL3167',x:275,y:177,dx:-102,dy:1,offset:1400,shape:'near',gs:209,closure:198,track:347,kind:'Large Aircraft'},
    {key:'advisory',x:312,y:201,dx:75,dy:29,offset:-500,shape:'ta',change:'↑'},
    {key:'below',x:269,y:244,dx:62,dy:-32,offset:-3900,shape:'near',change:'↓'},
    {key:'above',x:278,y:304,dx:-100,dy:-71,offset:3300,shape:'near',change:'↑'},
    {key:'other',id:'N487KE',x:322,y:336,dx:44,dy:-29,offset:-2300,shape:'other',change:'↓'}
  ].map(t=>({...t,east:(t.x-296.5)*6/175,north:(228-t.y)*6/175}));
  const rad=x=>x*Math.PI/180;
  const series=(ctx,pts,color,width=1,fill=null,closed=false)=>{
    ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    if(closed)ctx.closePath();
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(color){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
  };
  function circ(c,x,y,r,color,width=1,fill=null){
    c.beginPath();c.arc(x,y,Math.max(0,r),0,Math.PI*2);
    if(fill){c.fillStyle=fill;c.fill();}
    if(color){c.strokeStyle=color;c.lineWidth=width;c.stroke();}
  }
  function txt(c,str,x,y,size=10,align='left',color=ink){
    c.fillStyle=color;c.font='500 '+size+'px "Barlow Semi Condensed","Arial Narrow","Liberation Sans Narrow","Liberation Sans",Arial,sans-serif';
    c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y);
  }
  function plate(c,x,y,w,h,fill){
    c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,Math.min(3,h/8));c.fill();
  }
  function icon(c,name,x,y,w,h){
    if(globalThis.ManualSymbols?.markup?.(name)){globalThis.ManualSymbols.paint(c,name,x,y,w,h);return;}
    if(name==='Menu')for(let j=0;j<3;j++)series(c,[[x,y+j*h/3],[x+w,y+j*h/3]],ink,1);
  }
  function plane(c,x,y,size=1){
    c.save();c.translate(x,y);c.scale(size,size);
    series(c,[[-.8,-10],[.8,-10],[1,0],[10,1],[10,2],[1,1.7],[.7,7],[3.4,8],[3.4,9],[-3.4,9],[-3.4,8],[-.7,7],[-1,1.7],[-10,2],[-10,1],[-1,0]],'#15191a',.65,ink,true);c.restore();
  }
  function source(opts={}) {
    const seat=opts.display||'MFD';
    if(opts.example){
      if(!examples.has(seat))examples.set(seat,{trafficRange:6,filter:'Unrestricted',vector:'Absolute',duration:120,adsb:true,selected:'selected',targets:true,flightIDs:true,plan:false});
      return examples.get(seat);
    }
    return globalThis.HazardApp?.state||{trafficRange:6,filter:'Normal',vector:'Off',duration:60,adsb:false,selected:''};
  }
  const preferences=opts=>opts.example?source(opts):globalThis.GuideSystems?.trafficPrefs||fallback;
  function change(opts,k,v) {
    if(['targets','flightIDs','plan'].includes(k))preferences(opts)[k]=v;
    else if(opts.example)source(opts)[k]=v;
    else globalThis.HazardApp?.setControl?.(k,v);
    globalThis.dispatchEvent(new CustomEvent('guide-traffic-change',{detail:{display:opts.display}}));
    globalThis.dispatchEvent(new CustomEvent('panel-static-change'));
    opts.refresh?.();
  }
  const mode=()=>globalThis.AvionicsApp?.state?.xpdrMode||'Auto';
  function getTargets(opts,s,range=s.trafficRange) {
    if(opts.example){
      const [low,high]=limits[s.filter]||limits.Normal;
      return s.adsb?studyContacts.filter(t=>Math.hypot(t.east,t.north)<=range&&(t.shape==='ta'||t.offset>=low&&t.offset<=high)):[];
    }
    return (globalThis.HazardApp?.visibleTraffic?.({...s,trafficRange:range},mode())||[]).map(t=>{
      const dist=Math.hypot(t.east,t.north),f=globalThis.FlightSuite?.state?.(),ownSpeed=f?.groundspeed,ownTrack=f?.trackTrue;
      const track=t.track,gs=t.speed,groundTrack=Number.isFinite(track)&&Number.isFinite(gs);
      const relative=groundTrack&&Number.isFinite(ownSpeed)&&Number.isFinite(ownTrack)&&dist>0?
        -((gs*Math.sin(rad(track))-ownSpeed*Math.sin(rad(ownTrack)))*t.east+(gs*Math.cos(rad(track))-ownSpeed*Math.cos(rad(ownTrack)))*t.north)/dist:null;
      return {...t,key:t.id,gs,closure:relative,shape:Math.abs(t.offset)<=1200&&dist<=6?'near':'other'};
    });
  }
  function cycle(opts,dir) {
    const s=source(opts),items=getTargets(opts,s),index=items.findIndex(t=>t.key===s.selected);
    if(items.length && preferences(opts).targets)change(opts,'selected',items[(index<0?(dir>0?0:items.length-1):(index+dir+items.length)%items.length)].key);
  }
  function zoom(opts,dir) {
    const r=source(opts).trafficRange,choices=dir>0?ranges.filter(n=>n>r):ranges.filter(n=>n<r);
    if(choices.length)change(opts,'trafficRange',dir>0?choices[0]:choices.at(-1));
  }
  function bindRange(surface,opts) {
    const pts=new Map();let last=0;
    const gap=()=>{const [a,b]=pts.values();return a&&b?Math.hypot(a[0]-b[0],a[1]-b[1]):0;};
    function finish(e){pts.delete(e.pointerId);last=gap();}
    surface.addEventListener('pointerdown',e=>{pts.set(e.pointerId,[e.clientX,e.clientY]);surface.setPointerCapture?.(e.pointerId);last=gap();});
    surface.addEventListener('pointermove',e=>{
      if(!pts.has(e.pointerId))return;
      pts.set(e.pointerId,[e.clientX,e.clientY]);const d=gap();
      if(last>0&&d>0&&(d/last>1.22||d/last<.82)){zoom(opts,d>last?-1:1);last=d;}
    });
    for(const name of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(name,finish);
    surface.addEventListener('wheel',e=>{if(!e.deltaY)return;e.preventDefault();zoom(opts,Math.sign(e.deltaY));},{passive:false});
    surface.addEventListener('keydown',e=>{if(['+','=','-'].includes(e.key)){e.preventDefault();zoom(opts,e.key==='-'?1:-1);}});
  }
  function geometry(w,h,bodyOnly=false){
    const scale=bodyOnly?Math.min(w/435,h/350):Math.min(w/594,h/447);
    const header=bodyOnly?0:Math.max(20*scale,Math.min(w/16,h*.068));
    const foot=bodyOnly?0:Math.max(24*scale,Math.min(w/15,h*.074));
    const area=h-header-foot,cy=header+area*.515;
    const r=Math.min(w*.455,area*.455);
    return {scale,header,foot,cy,cx:w*.5,r,area,w,h};
  }
  function xy(e,n,angle,factor){const a=rad(angle),co=Math.cos(a),si=Math.sin(a);return [(e*co-n*si)*factor,-(e*si+n*co)*factor];}
  function symbol(c,t,x,y,scale,angle,opts={}) {
    const color=t.shape==='ta'?amber:ink,alt=t.partialAltitude||(t.offset>=0?'+':'-')+String(Math.round(Math.abs(t.offset)/100)).padStart(2,'0');
    c.save();c.translate(x,y);c.scale(scale,scale);
    if(opts.selected)circ(c,0,0,9.6,'#58e4de',1.4,'#10433f');
    if(t.shape==='ta')circ(c,0,0,7.6,amber,1,amber);
    c.save();c.rotate(rad(angle));
    series(c,[[0,-6.7],[5.7,4.5],[0,2.8],[-5.7,4.5]],t.shape==='ta'?'#4c4321':t.shape==='near'?'#323431':ink,.9,t.shape==='near'?ink:null,true);
    c.restore();
    const below=t.offset<0;
    txt(c,alt,0,below?15:-15,12,'center',color);
    if(t.change)txt(c,t.change,9,0,10,'left',color);
    if(opts.ids&&t.id)txt(c,t.id,0,below?26:-26,7,'center',color);
    c.restore();
  }
  const readHeading=()=>Number.isFinite(globalThis.AvionicsApp?.state?.actualHeading)?globalThis.AvionicsApp.state.actualHeading:0;
  function ringLabel(c,x,y,value,scale){
    const label=value<.2?Math.round(value*6076.12)+'FT':value.toFixed(1)+'NM';
    plate(c,x-12*scale,y-5*scale,25*scale,10*scale,'#263337');
    txt(c,label,x,y,7.7*scale,'center',cyan);
  }
  function mapPlan(c,geo,up,factor) {
    const f=globalThis.FlightSuite?.state?.();
    if(!f?.position)return;
    const path=f.route.map(id=>f.points.find(q=>q.id===id)).filter(Boolean).map(q=>{
      const [dx,dy]=xy(q.x-f.position.x,f.position.y-q.y,up,factor);return [geo.cx+dx,geo.cy+dy];
    });
    if(path.length>1)series(c,path,'#a8aaab',geo.scale);
  }
  // TCAS II test pattern in figure 6-149, shown on a 2 NM scale.
  function trafficTestPattern(c,g,heading){
    const {cx,cy,r,scale:s}=g,inner=r/2;
    circ(c,cx,cy,r,'#c4c6c4',.7*s);
    for(let i=0;i<12;i++){const a=rad(30*i);circ(c,cx+Math.cos(a)*inner,cy+Math.sin(a)*inner,1.7*s,null,0,ink);}
    for(const [east,label,color] of [[-2,'-02',amber],[2,'+02','#f0473b']]){
      const [dx,dy]=xy(east,0,heading,r/2),x=cx+dx,y=cy+dy;
      if(east<0)circ(c,x,y,7*s,null,0,color);
      else {c.fillStyle=color;c.fillRect(x-6*s,y-6*s,12*s,12*s);}
      txt(c,label,x,y+(east<0?13:-13)*s,10*s,'center',color);
    }
    plane(c,cx,cy,s);ringLabel(c,cx-inner*.707,cy+inner*.707,1,s);ringLabel(c,cx-r*.707,cy+r*.707,2,s);
    txt(c,'Test Mode',cx,cy-r+8*s,11*s,'center',ink);
  }
  function paint(c,w,h,opts={}) {
    if(!c||w<=0||h<=0)return;
    const g=geometry(w,h,opts.bodyOnly),{scale:s,cx,cy,r}=g, model=source(opts), prefs=preferences(opts);
    const up=opts.example?0:readHeading(), factor=r/model.trafficRange, items=getTargets(opts,model);
    c.save();c.fillStyle=paper;c.fillRect(0,0,w,h);
    const cell=Math.min(w*.073,44*s);
    if(!opts.bodyOnly){
      plate(c,0,0,w,g.header,'#24282a');txt(c,'Traffic',7*s,g.header*.48,10*s);
      icon(c,'Menu',w-31*s,9*s,15*s,12*s);
      series(c,[[w-61*s,8*s],[w-53*s,8*s],[w-53*s,15*s]],ink,1.2*s);
      series(c,[[w-54*s,9*s],[w-65*s,20*s]],ink,1.2*s);
      series(c,[[w-61*s,21*s],[w-68*s,21*s],[w-68*s,14*s]],ink,1.2*s);
    }
    const test=!opts.example&&globalThis.PrimePages?.state?.tests?.['Traffic (TCAS)']?.done>Date.now();
    const footY=h-g.foot;
    c.save();c.beginPath();c.rect(0,g.header,w,footY-g.header);c.clip();
    if(test)trafficTestPattern(c,g,up);
    else {
      for(const f of [1/3,1])circ(c,cx,cy,r*f,'#d6d9d6',.67*s);
      if(prefs.plan&&!opts.example)mapPlan(c,g,up,factor);
      for(const t of items){
        const [dx,dy]=xy(t.east,t.north,up,factor),x=cx+dx,y=cy+dy;
        let vx=0,vy=0;
        if(opts.example){
          if(model.vector==='Absolute'){vx=t.dx*r/175*(6/model.trafficRange)*model.duration/120;vy=t.dy*r/175*(6/model.trafficRange)*model.duration/120;}
        }
        else if(Number.isFinite(t.track)&&Number.isFinite(t.gs)){
          const flight=globalThis.FlightSuite?.state?.(),rel=model.vector==='Relative',own=rel?flight?.groundspeed||0:0;
          const east=t.gs*Math.sin(rad(t.track))-own*Math.sin(rad(flight?.trackTrue||0)),north=t.gs*Math.cos(rad(t.track))-own*Math.cos(rad(flight?.trackTrue||0));
          [vx,vy]=xy(east,north,up,factor*model.duration/3600);
        }
        const marker=opts.example?Math.atan2(t.dx,-t.dy)*180/Math.PI:(t.track||0)-up;
        if(model.vector!=='Off')series(c,[[x,y],[x+vx,y+vy]],t.shape==='ta'?amber:ink,.75*s);
        symbol(c,t,x,y,s,marker,{selected:prefs.targets&&model.selected===t.key,ids:prefs.flightIDs});
      }
      plane(c,cx,cy,s);
      for(const f of [1/3,1])ringLabel(c,cx-r*.707*f,cy+r*.707*f,model.trafficRange*f,s);
    }
    c.restore();
    const sx=w*.085, top=g.header+10*s;
    series(c,[[sx+8*s,top+7*s],[sx+24*s,top+1*s],[sx+20*s,top+15*s],[sx+17*s,top+10*s]],'#8a9394',.8*s,'#41484b',true);txt(c,'HDG Up',sx+14*s,top+22*s,7.5*s,'center','#adb1b2');
    txt(c,'Altitude Range',sx+49*s,top,7.6*s);txt(c,model.filter,sx+49*s,top+11*s,11*s);
    if(!test&&model.vector!=='Off'){txt(c,'Motion',sx,top+40*s,7.6*s);txt(c,model.vector,sx,top+51*s,11*s);}
    txt(c,'TCAS',w*.687,top,7.6*s);txt(c,test?'Test':opts.example||['Auto','TA Only'].includes(mode())?'Operate':'Standby',w*.687,top+11*s,11*s);
    txt(c,'ADS',w*.81,top+2*s,7.7*s);txt(c,test?'Test':model.adsb?'On':'Off',w*.81+15*s,top+2*s,10*s);
    if(model.adsb){const ax=w*.818,ay=top+15*s;circ(c,ax,ay,1.3*s,null,0,ink);series(c,[[ax-3*s,ay+5*s],[ax,ay+1*s],[ax+3*s,ay+5*s]],ink,.8*s);for(const sign of [-1,1])series(c,[[ax+sign*2*s,ay-3*s],[ax+sign*4*s,ay-1*s],[ax+sign*3*s,ay+1*s]],ink,.75*s);}
    const chosen=!test&&prefs.targets&&items.find(t=>t.key===model.selected);
    if(chosen){
      const info=[['RNG',Math.hypot(chosen.east,chosen.north).toFixed(1)+'NM'],['GS',Number.isFinite(chosen.gs)?Math.round(chosen.gs)+'KT':'—'],
        ['CR',Number.isFinite(chosen.closure)?Math.round(chosen.closure)+'KT':'—'],['TRK',Number.isFinite(chosen.track)?String(Math.round(chosen.track)).padStart(3,'0')+'°':'—']];
      const by=footY-174*s;
      info.forEach(([k,v],i)=>{txt(c,k,sx,by+i*22*s,7.4*s);txt(c,v,sx,by+(i*22+10)*s,10*s);});
      if(chosen.kind)txt(c,chosen.kind,sx,footY-86*s,10.7*s);
      if(chosen.id)txt(c,chosen.id,sx,footY-72*s,12*s);
      if(opts.example&&chosen.key==='selected'){txt(c,'Traffic Dropped',sx,footY-58*s,10.5*s);txt(c,'PIL3167',sx,footY-47*s,12*s);}
    }
    if(!test&&prefs.targets){
      for(const [i,d] of [[0,-1],[1,1]]){const x=sx+i*43*s,y=footY-35*s;
        plate(c,x,y,38*s,32*s,'#373b3c');const mx=x+19*s,my=y+16*s;
        series(c,[[mx+d*9*s,my],[mx-d*7*s,my-10*s],[mx-d*7*s,my+10*s]],null,0,ink,true);}
      txt(c,'CAVS Target',w*.80,footY-18*s,10*s,'left','#878989');
    }
    if(!opts.bodyOnly){
      c.fillStyle='#24282a';c.fillRect(0,footY,w,g.foot);
      const symbols=['Map','Traffic','Radar','Charts','Apps'];
      for(let i=0;i<symbols.length;i++){
        const x=i===4?w-cell:i*cell,sz=Math.min(cell*.62,g.foot*.68);
        if(i===1)plate(c,x+1*s,footY+2*s,cell-2*s,g.foot-4*s,blue);
        icon(c,symbols[i],x+(cell-sz)/2,footY+(g.foot-sz)/2,sz,sz);
      }
    }
    c.restore();
  }
  function controls(w,h,opts={}) {
    const {scale:s,header,foot}=geometry(w,h,opts.bodyOnly),keys=[];
    function key(label,box,fn,disabled=false){keys.push({label,box,run:fn,disabled});}
    if(!opts.bodyOnly){
      key('Traffic Menu',[w-40*s,0,40*s,header],()=>opts.openMenu?.());
      key('Full / Split',[w-84*s,0,42*s,header],()=>opts.resize?.(),opts.canResize===false);
    }
    if(preferences(opts).targets){
      const unavailable=!getTargets(opts,source(opts)).length;
      key('Previous target',[w*.085,h-foot-36*s,39*s,35*s],()=>cycle(opts,-1),unavailable);
      key('Next target',[w*.085+43*s,h-foot-36*s,39*s,35*s],()=>cycle(opts,1),unavailable);
    }
    if(opts.bodyOnly)return keys;
    const cell=Math.min(w*.073,44*s);
    for(const [i,name] of ['Map','Traffic','Weather Radar','Charts','Apps'].entries())
      key(name,[i===4?w-cell:i*cell,h-foot,cell,foot],()=>name==='Traffic'?opts.openTraffic?.():opts.openApp?.(name));
    return keys;
  }
  function hsiStudy(id,display){
    const key='HSI/'+id+'/'+display;
    if(!examples.has(key))examples.set(key,{hsiMap:id==='6-144',hsiTraffic:id==='6-143',hsiFormat:'360°',orientation:'Heading',cdi:false,hsiRange:id==='6-143'?6:7.5,hsiLayers:{traffic:true,terrain:false,weather:false}});
    return examples.get(key);
  }
  function layers(cfg){
    const map=globalThis.FlightSuite?.state?.()?.layers||{};
    return {...map,...cfg.hsiLayers};
  }
  function paintHsiOverlay(c,{cx,cy,r,heading=0,range=7.5,config:cfg,example=false}) {
    if(!cfg?.hsiMap&&!cfg?.hsiTraffic)return;
    const visible=layers(cfg);
    if(cfg.hsiTraffic){c.fillStyle=paper;c.fillRect(cx-r,cy-r,r*2,r*2);circ(c,cx,cy,r*.70,'#d1d5d1',r/160);}
    if(cfg.hsiMap&&!example&&(visible.terrain||visible.weather)){
      const f=globalThis.FlightSuite?.state?.(),g=globalThis.HazardApp,alt=globalThis.AvionicsApp?.state?.actualAltitude;
      if(f?.position&&g){const step=r/13,co=Math.cos(rad(heading)),si=Math.sin(rad(heading));
        for(let x=-r;x<r;x+=step)for(let y=-r;y<r;y+=step){
          const dx=x/r*range,dy=y/r*range,wx=f.position.x+dx*co-dy*si,wy=f.position.y+dx*si+dy*co;
          const level=visible.weather?g.precipitation(wx,wy):0;
          const color=level>0?g.weatherInk[level]:visible.terrain&&Number.isFinite(alt)?g.terrainColor(g.terrainAt(wx,wy),alt,'Relative'):null;
          if(color&&color!=='#262a29'){c.fillStyle=color;c.fillRect(cx+x,cy+y,step+.05,step+.05);}
        }}
    }
    if(!cfg.hsiTraffic&&!visible.traffic)return;
    if(example){
      const points=cfg.hsiMap?[
        [-.77,.23,800,'↑',-122,'other'],[-.16,.29,-600,'',-31,'near'],[.55,.48,-1000,'↑',-58,'near','-1']
      ]:[
        [-.45,-.23,-1200,'↑',-117,'near'],[-.055,.035,-500,'↑',-37,'ta'],
        [.55,.045,-700,'↓',-58,'near'],[.29,.29,-500,'↓',110,'near']
      ];
      for(const [dx,dy,offset,ch,angle,shape,partialAltitude] of points)symbol(c,{offset,shape,change:ch,partialAltitude},cx+r*dx,cy+r*dy,r/106,angle);
      return;
    }
    const model=source({}),targets=getTargets({},model,range),up=Number(heading)||0;
    for(const t of targets){
      const [x,y]=xy(t.east,t.north,up,r/range);
      if(Math.hypot(x,y)<r*.97)symbol(c,t,cx+x,cy+y,r/115,(t.track||0)-up);
    }
  }
  function hsiFace(c,w,h,cfg,opts) {
    const ex=!!opts.example,f=globalThis.FlightSuite?.state?.()||{},a=globalThis.AvionicsApp?.state||{};
    const hdg=ex?18:cfg.orientation==='Track'?f.trackTrue??readHeading():readHeading();
    const r=124,cx=160,cy=183,range=Number(cfg.hsiRange)||(ex?7.5:50),format=cfg.hsiFormat||'360°';
    const s=Math.min(w/320,h/311);
    c.save();c.fillStyle='#66472f';c.fillRect(0,0,w,h);c.translate((w-320*s)/2,(h-311*s)/2);c.scale(s,s);
    c.save();c.beginPath();
    if(format!=='360°'&&(cfg.hsiMap||cfg.hsiTraffic)){const half=rad((format==='120° Arc'?120:180)/2);c.moveTo(cx,cy);c.arc(cx,cy,r,-Math.PI/2-half,-Math.PI/2+half);c.closePath();}
    else c.arc(cx,cy,r,0,2*Math.PI);c.clip();
    if(cfg.hsiMap){
      c.fillStyle='#707842';c.fillRect(cx-r,cy-r,2*r,2*r);
      if(ex){
        const ground=c.createRadialGradient(cx,cy,r*.12,cx,cy,r);
        ground.addColorStop(0,'#7c814a');ground.addColorStop(.78,'#767d47');ground.addColorStop(1,'#666f40');
        c.fillStyle=ground;c.fillRect(cx-r,cy-r,2*r,2*r);
        const terrain=[['#747a46',[[-1,-1],[-.18,-.94],[.17,-.61],[-.13,-.35],[-.40,-.42],[-.72,-.06],[-1,.12]]],
          ['#7d8148',[[.21,-1],[.43,-.67],[.28,-.4],[.38,-.21],[.16,.14],[.37,.42],[.22,.56],[-.03,.33],[.08,.1],[-.08,-.29]]],
          ['#636f3c',[[.87,-.9],[.76,-.55],[.85,-.36],[.65,-.27],[.77,.07],[.95,.22],[1,.25],[1,-1]]],
          ['#797d45',[[-1,.39],[-.73,.32],[-.40,.54],[-.53,.82],[-.91,1],[-1,1]]]];
        c.save();c.globalAlpha=.35;
        for(const [color,points] of terrain){
          const pix=points.map(([x,y])=>[cx+x*r,cy+y*r]);c.fillStyle=color;c.beginPath();
          c.moveTo((pix[0][0]+pix.at(-1)[0])/2,(pix[0][1]+pix.at(-1)[1])/2);
          pix.forEach(([x,y],i)=>{const [nx,ny]=pix[(i+1)%pix.length];c.quadraticCurveTo(x,y,(x+nx)/2,(y+ny)/2);});
          c.closePath();c.fill();
        }
        c.restore();
        c.beginPath();c.moveTo(27,170);c.bezierCurveTo(97,181,122,183,150,167);c.bezierCurveTo(192,151,207,137,237,95);c.strokeStyle='#714d67';c.lineWidth=2.7;c.stroke();
        series(c,[[135,168],[141,163],[148,170],[142,177]],'#a89da9',1,'#8c4e85',true);
        txt(c,'KPM',124,156,14);series(c,[[160,145],[160,193]],cyan,1);
      } else if(f.position){
        const factor=r/range;mapPlan(c,{cx,cy,scale:1},hdg,factor);
        for(const pt of f.points||[]){const [dx,dy]=xy(pt.x-f.position.x,f.position.y-pt.y,hdg,factor);if(Math.hypot(dx,dy)>r-7)continue;
          circ(c,cx+dx,cy+dy,1.8,'#b5dce0',.8);txt(c,pt.id,cx+dx+3,cy+dy,7);}
      }

    }
    paintHsiOverlay(c,{cx,cy,r,heading:hdg,range,config:cfg,example:ex});
    for(let d=0;d<360;d+=5){
      c.save();c.translate(cx,cy);c.rotate(rad(d-hdg));
      series(c,[[0,-r],[0,-r+(d%10===0?9:5)]],ink,d%10===0?1.65:1);
      if(d%30===0)txt(c,({0:'N',90:'E',180:'S',270:'W'})[d]||String(d/10),0,-r+20,14,'center');c.restore();
    }
    if(cfg.cdi){c.save();c.translate(cx,cy);c.rotate(rad((f.navGuidance?.desiredTrackTrue??0)-hdg));series(c,[[0,-r*.7],[0,-r*.22]],'#f388e9',2);series(c,[[0,r*.23],[0,r*.7]],'#f388e9',2);c.restore();}
    plane(c,cx,cy+11,1.55);c.restore();
    const head=n=>Number.isFinite(n)?String(Math.round((n+360)%360)||360).padStart(3,'0')+'°':'–––°';
    plate(c,67,-3,185,24,'#3c3229');txt(c,ex?'°    NO DTK    °':f.target?.id||'NO DTK',160,10,18,'center');
    for(const [x,label,val] of [[-1,'HDG',head(ex?17:a.heading)],[262,'DTK',head(ex?360:f.navGuidance?.desiredTrackTrue)]]){
      plate(c,x,15,59,43,'#443c33');txt(c,label,x+29,31,11,'center');txt(c,val,x+29,46,18,'center');}
    for(const [deg,w] of [[-23,2],[-12,1.8],[12,1.8],[23,2]]){c.save();c.translate(cx,cy);c.rotate(rad(deg));series(c,[[0,-r-8],[0,-r-24]],ink,w);c.restore();}
    plate(c,126,23,68,33,'#252729');txt(c,head(hdg),160,40,26,'center');series(c,[[153,55],[167,55],[160,68]],null,0,ink,true);
    if(cfg.hsiMap||cfg.hsiTraffic){plate(c,16,87,47,20,'#473d31');txt(c,range+'NM',39,99,12,'center');}
    plate(c,0,277,54,34,'#443b32');txt(c,ex?'FMS':a.pfds?.[opts.display==='CPFD'?'copilot':'pilot']?.cdi||'FMS',27,297,16,'center');
    plate(c,262,276,58,35,'#41392f');txt(c,'RNP',289,286,11,'center');txt(c,ex?'2.00':Number(globalThis.PrimePages?.state?.sensors?.rnp??1).toFixed(2),289,302,16,'center');
    if(cfg.hsiMap&&layers(cfg).traffic){plate(c,294,246,25,25,'#433b31');icon(c,'Traffic',300,250,14,14);}
    c.restore();
  }
  const menuChoices={
    filter:{title:'Altitude Range',values:filterNames},
    vector:{title:'Traffic Motion Vector',values:['Off','Absolute','Relative']},
    duration:{title:'Traffic Vector Duration',values:[30,60,120,300]}
  };
  function formatChoice(field,value){
    return field==='duration'?(value<60?value+'SEC':value/60+'MIN'):String(value);
  }
  function trafficMenu(parent,opts,dismiss){
    const menu=document.createElement('section');
    menu.className='map-pane-menu gt-native-menu';
    parent.append(menu);
    let page='Traffic Menu';
    function element(tag,host,value){
      const item=document.createElement(tag);
      if(value!==undefined)item.textContent=value;
      host.append(item);return item;
    }
    function button(host,label,act){
      const item=element('button',host,label);
      item.type='button';item.setAttribute('aria-label',label);item.onclick=act;
      return item;
    }
    function previous(){
      if(page==='Traffic Menu'){dismiss();return;}
      const parentPage=opts.bodyOnly&&['vector','duration'].includes(page)?'Traffic Settings':'Traffic Menu';
      show(parentPage);
    }
    function show(next,restoreFocus){
      const same=page===next;
      const scroll=same?(menu.querySelector('.mpm-body')?.scrollTop||0):0;
      page=next;menu.replaceChildren();
      const title=menuChoices[page]?.title||page;
      menu.setAttribute('aria-label',title);
      const heading=element('div',menu);heading.className='mpm-heading';
      const back=button(heading,'Back',previous);
      const backIcon=globalThis.ManualSymbols?.controlLegend?.('Back');
      if(backIcon)back.innerHTML=backIcon;else back.textContent='↶';
      element('span',heading,title);
      const body=element('div',menu);body.className='mpm-body';
      const model=source(opts),prefs=preferences(opts);
      function toggle(label,field,value){
        const b=button(body,label,()=>{
          change(opts,field,!value);
          if(field==='targets'&&value)change(opts,'selected','');
          show(page,label);
        });
        b.setAttribute('aria-pressed',String(value));
        const lamp=element('i',b);lamp.classList.toggle('lit',!!value);
      }
      function choice(field){
        const {title}=menuChoices[field];
        const b=button(body,title,()=>show(field));
        element('strong',b,formatChoice(field,model[field]));
      }
      if(menuChoices[page]){
        for(const value of menuChoices[page].values){
          const b=button(body,formatChoice(page,value),()=>{change(opts,page,value);previous();});
          b.setAttribute('aria-pressed',String(model[page]===value));
          b.classList.toggle('mpm-selected',model[page]===value);
        }
      }else if(page==='ADS-B Status'){
        const rows=[['Traffic Sources','Status'],['GTS','—'],['Source In Use','—'],['Application','Status'],['Airborne (AIRB)','—'],['Surface (SURF)','—'],['Airborne Traffic Alerts','—'],['TIS-B/ADS-R','Status'],['TIS-B/ADS-R Coverage','—']];
        for(const [label,value] of rows){
          const line=element('div',body);line.className='gt-status';
          element('span',line,label);element('span',line,value);
        }
      }else if(page==='Traffic Settings'){
        choice('vector');choice('duration');
      }else{
        toggle('Target Selection','targets',prefs.targets);
        const row=element('div',body);row.className='gt-target-keys';
        const available=prefs.targets&&getTargets(opts,model).length>0;
        for(const [label,direction] of [['Previous target',-1],['Next target',1]]){
          const b=button(row,label,()=>{cycle(opts,direction);show(page,label);});
          b.disabled=!available;b.textContent=direction<0?'◀':'▶';
        }
        choice('filter');
        if(opts.bodyOnly)button(body,'Traffic Settings',()=>show('Traffic Settings'));
        else{choice('vector');choice('duration');}
        toggle('Flight IDs','flightIDs',prefs.flightIDs);
        toggle('Active Flight Plan','plan',prefs.plan);
        toggle('ADS-B','adsb',model.adsb);
        button(body,'ADS-B Status',()=>show('ADS-B Status'));
        if(!opts.example&&globalThis.PrimePages?.startSystemTest){
          const action=button(body,'Test',()=>{if(globalThis.PrimePages.startSystemTest('Traffic (TCAS)'))dismiss();});
          action.disabled=globalThis.FlightDeck?.state?.onGround===false||globalThis.PrimePages.state.tests['Traffic (TCAS)']?.done>Date.now();
        }
      }
      body.scrollTop=scroll;
      const focusKey=restoreFocus&&Array.from(body.querySelectorAll('button')).find(b=>b.getAttribute('aria-label')===restoreFocus);
      (focusKey||back).focus({preventScroll:true});
    }
    menu.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();previous();}};
    show(page);
    return menu;
  }
  function openPaneMenu(host,box,display,opener,hooks={}){
    if(!host)return;
    host.querySelector('.map-pane-menu-layer')?.remove();
    const layer=document.createElement('div');
    layer.className='map-pane-menu-layer gt-pane-menu-layer';layer.dataset.display=display;
    Object.assign(layer.style,{left:box.x+'px',top:box.y+'px',width:box.w+'px',height:box.h+'px'});
    host.append(layer);
    const close=()=>{layer.remove();if(opener?.isConnected)opener.focus({preventScroll:true});};
    layer.onpointerdown=e=>{e.stopPropagation();if(e.target===layer)close();};
    trafficMenu(layer,{...hooks,display,bodyOnly:true},close);
    return layer;
  }
  function mount(host,id,hooks={}) {
    if(!host||!ids.has(id))return false;unmount(host);host.replaceChildren();
    const opts={...hooks,display:hooks.pfdTarget||hooks.display||(id==='6-150'?'MFD':'PPFD')};
    const traffic=id==='6-150',root=document.createElement('section');root.className='gt-unit'+(traffic?' is-traffic':' is-hsi');host.append(root);
    const canvas=document.createElement('canvas');canvas.setAttribute('role','img');canvas.setAttribute('aria-label',traffic?'Traffic':'HSI');root.append(canvas);
    const actions=document.createElement('div');actions.className='gt-controls';root.append(actions);
    const side=document.createElement('div');side.className='gt-side';root.append(side);
    let panel=traffic&&hooks.sub==='Traffic Menu'?'menu':'',disposed=false,frame=0,last='',resizeObs;
    const cfg=traffic?null:opts.example?hsiStudy(id,opts.display):globalThis.DeckPFD?.config?.(opts.display)||{};
    function elem(parent,tag,cls,value){const el=document.createElement(tag);if(cls)el.className=cls;if(value!=null)el.textContent=value;parent.append(el);return el;}
    function key(parent,label,callback,pressed=null,disabled=false){
      const b=elem(parent,'button','gt-key',label);b.type='button';b.disabled=disabled;b.setAttribute('aria-label',label.replace(/\n/g,' '));
      if(pressed!==null)b.setAttribute('aria-pressed',String(pressed));b.onclick=callback;return b;
    }
    function localChange(){globalThis.dispatchEvent(new CustomEvent('panel-static-change'));hooks.refresh?.();render();}
    function switchPanel(val){panel=val;render();}
    function head(label,goBack){const row=elem(side,'div','gt-head');const b=key(row,'Back',goBack);const html=globalThis.ManualSymbols?.controlLegend?.('Back');if(html)b.innerHTML=html;elem(row,'span','',label);}
    function group(label){const section=elem(side,'div','gt-group');elem(section,'div','gt-label',label);return elem(section,'div','gt-row');}
    function hsiSettings(){
      side.replaceChildren();head('HSI Settings',()=>hooks.back?.());
      const top=elem(side,'div','gt-format-line'),formatGroup=elem(top,'div','gt-group');elem(formatGroup,'div','gt-label','Format');
      const row=elem(formatGroup,'div','gt-row');
      for(const label of ['360°','180° Arc','120° Arc'])key(row,label.replace(' ','\n'),()=>{cfg.hsiFormat=label;localChange();},(cfg.hsiFormat||'360°')===label);
      const orientation=key(top,'Orientation',()=>{cfg.orientation=cfg.orientation==='Track'?'Heading':'Track';localChange();});
      elem(orientation,'b','',cfg.orientation||'Heading');elem(orientation,'small','','◆');
      const modeRow=group('Map'),current=cfg.hsiMap?'Map':cfg.hsiTraffic?'Traffic':'Off';
      for(const name of ['Off','Map','Traffic']){
        const b=key(modeRow,name,()=>{cfg.hsiMap=name==='Map';cfg.hsiTraffic=name==='Traffic';if(opts.example)cfg.hsiRange=cfg.hsiTraffic?6:7.5;localChange();},current===name);
        b.setAttribute('aria-label','HSI Map · '+name);
      }
      const options=elem(side,'div','gt-layers'),vis=layers(cfg);
      const toggle=(label,k,enabled,pressed)=>{const b=key(options,label,()=>{
        if(k==='cdi')cfg.cdi=cfg.cdi===false;
        else cfg.hsiLayers={...cfg.hsiLayers,[k]:!layers(cfg)[k]};
        localChange();
      },pressed,!enabled);b.classList.add('gt-lamp');if(k==='traffic')b.setAttribute('aria-label','Traffic overlay');};
      toggle('CDI','cdi',true,cfg.cdi!==false);
      if(current==='Map'){
        toggle('Terrain','terrain',true,!!vis.terrain);toggle('Onboard\nRadar','weather',true,!!vis.weather);
        key(options,'Map\nSettings',()=>hooks.figure?.('6-133',{example:opts.example}),null,!hooks.figure);
        toggle('Traffic','traffic',true,!!vis.traffic);
      }
    }
    function updateMenu(){
      side.hidden=!panel;
      if(!panel){side.replaceChildren();return;}
      if(!side.firstChild)trafficMenu(side,opts,()=>switchPanel(''));
    }
    const bound={...opts,openMenu:()=>switchPanel('menu'),openTraffic:()=>switchPanel(''),openApp:n=>hooks.open?.(n),
      resize:()=>{const win=globalThis.StudyApps?.windows?.[opts.display];if(win)globalThis.StudyApps.windowManager.setSplit(opts.display,!win.split);},refresh:()=>hooks.refresh?.()};
    function redraw() {
      if(disposed)return;
      const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
      const dpr=Math.min(4,globalThis.devicePixelRatio||1),w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      const c=canvas.getContext('2d');
      if(traffic)paint(c,w,h,opts);else hsiFace(c,w,h,cfg,opts);
      if(traffic){
        const buttons=controls(w,h,bound),signature=JSON.stringify([w,h,buttons.map(b=>[b.label,b.disabled])]);
        if(last!==signature){last=signature;actions.replaceChildren();
          for(const item of buttons){const b=key(actions,item.label,item.run,null,item.disabled);b.className='gt-hit';
            const [x,y,bw,bh]=item.box;Object.assign(b.style,{left:100*x/w+'%',top:100*y/h+'%',width:100*bw/w+'%',height:100*bh/h+'%'});}
        }
      }
    }
    function render(){if(disposed)return;if(traffic)updateMenu();else hsiSettings();redraw();}
    function refresh(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;redraw();});}
    const events=['panel-static-change','guide-traffic-change','flight-change','avionics-change','window-manager-change','prime-pages-change'];
    for(const name of events)globalThis.addEventListener(name,refresh);
    if(traffic){canvas.tabIndex=0;bindRange(canvas,opts);}
    if(typeof ResizeObserver==='function'){resizeObs=new ResizeObserver(refresh);resizeObs.observe(canvas);}
    function dispose(){disposed=true;cancelAnimationFrame(frame);resizeObs?.disconnect();for(const n of events)globalThis.removeEventListener(n,refresh);mounts.delete(host);}
    mounts.set(host,dispose);render();return true;
  }
  function unmount(host){mounts.get(host)?.();}
  return {has:id=>ids.has(id),title:id=>id==='6-150'?'Traffic':ids.has(id)?'HSI Settings':null,
    entry:n=>n==='Traffic'?'6-150':n==='HSI Settings'?'6-144':null,paint,controls,bindRange,paintHsiOverlay,openPaneMenu,mount,unmount};
})();
