/* Interactive diagrams use the training FMS coordinates and route. */
globalThis.NativeCharts=(()=>{
  const sessions=new Map();
  const instances=new WeakMap();
  const ui=(tag,cls='',label='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=label;return n;};
  const palette={day:{paper:'#fcfcfb',ink:'#202222',sub:'#525355',route:'#292a2a',water:'#226482'},night:{paper:'#222627',ink:'#fafafa',sub:'#c2c4c5',route:'#e6e7e8',water:'#97d9ea'}};
  function session(seat){
    if(!sessions.has(seat))sessions.set(seat,{airport:'SBBR',page:'Airport Diagram',mode:'night',zoom:1,bearing:0,x:0,y:0,source:'ChartView',study:false,diagramOnLanding:true,light:'Night',threshold:45,view:'All',fit:'Window',variant:0,run:0,transition:0});
    return sessions.get(seat);
  }
  // Guide Rev. A, figs. 8-15/16 (FliteCharts) and 8-24/25 (ChartView).
  // The reference strips are 399 × 62 and 474 × 62, with 15–18 px side margins.
  const chartBanners=Object.freeze({
    unavailable:{text:'No Available Charts',width:399,padding:18},
    renderError:{text:'Unable to Display Chart',width:474,padding:15}
  });
  function drawBanner(g,w,h,banner){
    g.save();g.fillStyle='#242829';g.fillRect(0,0,w,h);
    const scale=Math.min(w*.51/banner.width,h/520);
    g.translate(w/2,h/2);g.scale(scale,scale);
    g.fillStyle='#fcffff';g.font='600 46px Arial, Helvetica, "DejaVu Sans", sans-serif';g.textAlign='center';g.textBaseline='alphabetic';
    const textWidth=g.measureText(banner.text).width;
    if(textWidth>0)g.scale((banner.width-2*banner.padding)/textWidth,1);
    g.fillText(banner.text,0,15);g.restore();
  }
  // A figure entry opens an isolated example. It cannot change a seat's chart, source or study mode.
  function mountBanner(host,banner){
    const wrap=ui('section','nc-plot'),canvas=ui('canvas');
    wrap.dataset.nativeInstrument='Charts';canvas.setAttribute('role','img');canvas.setAttribute('aria-label',banner.text);canvas.style.cursor='default';
    wrap.append(canvas);host.replaceChildren(wrap);
    const draw=()=>{
      const {width,height}=canvas.getBoundingClientRect();if(width<1||height<1)return;
      const dpr=Math.max(1,globalThis.devicePixelRatio||1),w=Math.round(width*dpr),h=Math.round(height*dpr);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      const g=canvas.getContext('2d');g.setTransform(w/width,0,0,h/height,0,0);drawBanner(g,width,height,banner);
    };
    const observer=new ResizeObserver(draw);observer.observe(wrap);instances.set(host,()=>observer.disconnect());
    draw();return true;
  }
  const procedureTypes=['Departure','Arrival','Approach'];
  function paint(g,W,H,s,safeTaxi=false){
      s.mode=s.light==='Night'||s.light==='Auto'&&Number(globalThis.PrimePages?.state.setup.brightness||0)<=s.threshold?'night':'day';
      if(!s.study&&!safeTaxi){
        drawBanner(g,W,H,chartBanners.unavailable);return {proc:null,runways:[]};
      }
      const p=safeTaxi?{paper:'#727948',ink:'#f6f6f6',sub:'#73747c',route:'#fff',water:'#ededed'}:palette[s.mode],f=FlightSuite.state();
      g.fillStyle=p.paper;g.fillRect(0,0,W,H);
      const runways=FlightSuite.exerciseRunways(s.airport),routeIds=f.mod?.route||f.route;
      const proc=procedureTypes.includes(s.page)?FlightSuite.trainingChart(s.page,s.airport,s.variant,s.run,s.transition):null;
      const apt=runways[s.run]||runways[0];let pts;
      if(s.page==='Airport Diagram')pts=runways;
      else if(proc)pts=s.page==='Departure'?[apt,...proc.fixes]:[...proc.fixes,apt];
      else pts=routeIds.map(id=>f.points.find(n=>n.id===id)).filter(Boolean);
      if(!pts.length)return {proc,runways};
      const xs=pts.map(pt=>pt.x),ys=pts.map(pt=>pt.y),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
      const sx=W*.68/Math.max(.9,Math.max(...xs)-Math.min(...xs)),sy=H*.56/Math.max(.8,Math.max(...ys)-Math.min(...ys));
      const factor=Math.max(.001,s.fit==='Width'?sx:s.fit==='Height'?sy:Math.min(sx,sy))*s.zoom;
      const turn=s.bearing*Math.PI/180;
      const pos=pt=>{let x=(pt.x-cx)*factor,y=(pt.y-cy)*factor;return [W/2+s.x*W+x*Math.cos(turn)-y*Math.sin(turn),H*.54+s.y*H+x*Math.sin(turn)+y*Math.cos(turn)];};
      const write=(txt,x,y,col=p.ink,size=12,align='left')=>{g.fillStyle=col;g.font='600 '+size+'px system-ui, sans-serif';g.textAlign=align;g.fillText(txt,x,y);};
      const line=(x,y,xx,yy,color,width)=>{g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.stroke();};
      if(s.page==='Airport Diagram'&&pts.length>1){
        const [a,b]=pts.map(pos),angle=Math.atan2(b[1]-a[1],b[0]-a[0]),length=Math.hypot(b[0]-a[0],b[1]-a[1]);
        const runwayWidth=Math.max(8,runways[0].widthM/1852*factor);
        g.save();g.translate(...a);g.rotate(angle);g.fillStyle=p.sub;g.fillRect(0,-runwayWidth/2,length,runwayWidth);
        g.setLineDash([9,8]);line(1,0,length-1,0,p.paper,1.7);g.setLineDash([]);g.restore();
        [a,b].forEach((xy,i)=>{write(runways[i].id,xy[0],xy[1]-13,p.ink,16,'center');});
        write(Math.round(runways[0].lengthM)+' × '+runways[0].widthM+' m',W/2+s.x*W,H*.54+s.y*H+32,p.ink,12,'center');
      }else{
        for(let i=1;i<pts.length;i++){const a=pos(pts[i-1]),b=pos(pts[i]);line(...a,...b,p.route,2.3);}
        for(const wp of pts){const [x,y]=pos(wp);g.fillStyle=p.paper;g.strokeStyle=p.route;g.lineWidth=2;g.beginPath();g.moveTo(x,y-5);g.lineTo(x+5,y+4);g.lineTo(x-5,y+4);g.closePath();g.fill();g.stroke();write(wp.id,x+7,y-6);}
      }
      const [ax,ay]=pos(f.position);
      if(ax>=8&&ax<W-8&&ay>=35&&ay<H-15){
        const heading=(globalThis.AvionicsApp?.state?.actualHeading??0)+(f.magneticVariation||0);
        globalThis.HazardApp?.plane(g,ax,ay,heading*Math.PI/180+turn,.8);
      }
      if(!safeTaxi&&s.view!=='Plan'){
        g.fillStyle=p.paper;g.fillRect(0,0,W,s.view==='Header'?H:34);line(0,33,W,33,p.sub,.8);
        write(s.page==='Airport Diagram'?s.airport:s.page.toUpperCase(),12,23,p.ink,16);
        write(s.page==='Airport Diagram'?'RWY '+runways.map(r=>r.id).join(' / '):proc?proc.name:f.mod?'MOD FLIGHT PLAN':'ACTIVE FLIGHT PLAN',W-12,22,p.sub,11,'right');
        if(s.view==='Header'){
          write(s.airport+'  /  '+s.source,15,68);write(proc?proc.name+'  RWY '+apt.id:s.page,15,100);write(pts.map(pt=>pt.id).join(' · '),15,132,p.sub);write('Base didática local',15,165,p.sub);
        }
      }
      if(safeTaxi||s.view!=='Header'){
        g.save();g.translate(W-28,64);g.rotate(turn);line(0,9,0,-9,p.ink,1.4);line(0,-9,-3,-4,p.ink,1.4);g.restore();write('N',W-28,47,p.ink,10,'center');
        write('Diagrama de estudo',W-10,H-10,p.ink,10,'right');
      }
      return {proc,runways};
  }
  function paintDisplay(g,w,h,seat='MFD',safeTaxi=false){
    if(w<2||h<2)return;
    const seatState=session(safeTaxi?seat+'|SafeTaxi':seat);
    if(!safeTaxi){
      const ground=globalThis.FlightDeck?.state?.onGround;
      if(seatState.diagramOnLanding&&seatState.lastGround===false&&ground===true){
        const airport=globalThis.FlightSuite?.state?.().route?.at(-1);
        if(airport&&globalThis.FlightSuite.exerciseRunways(airport).length)
          Object.assign(seatState,{airport,page:'Airport Diagram',run:0,variant:0,transition:0,x:0,y:0,zoom:1,bearing:0});
      }
      seatState.lastGround=ground;
      if(!seatState.study){drawBanner(g,w,h,chartBanners.unavailable);return;}
    }
    const scale=Math.min(w/420,h/245);
    g.save();g.scale(scale,scale);paint(g,w/scale,h/scale,seatState,safeTaxi);g.restore();
  }
  function mount(host,hooks={}){
    unmount(host);
    if(Object.hasOwn(chartBanners,hooks.chartView))return mountBanner(host,chartBanners[hooks.chartView]);
    const seat=hooks.display||'MFD';

    const s=session(hooks.safeTaxi?seat+'|SafeTaxi':seat),root=ui('section','nc-work'),selects=ui('div','nc-selects'),bar=ui('div','nc-bar'),wrap=ui('div','nc-plot'),canvas=ui('canvas'),note=ui('small','nc-note',hooks.safeTaxi?'Base local de estudo com as cabeceiras de pista disponíveis. Não há geometria de pátios ou taxiways.':'As cartas de ChartView e FliteCharts dependem das bases dos fornecedores. O diagrama de estudo usa a geometria do FMS local.');
    root.dataset.nativeInstrument='Charts';canvas.tabIndex=0;canvas.setAttribute('aria-label','Carta de estudo interativa');wrap.append(canvas);root.append(selects,wrap,bar,note);host.replaceChildren(root);
    const rig=ui('details','nc-settings'),summary=ui('summary','','Chart Menu'),settings=ui('div','nc-choice');
    rig.append(summary,settings);root.insertBefore(rig,note);
    rig.open=['source','menu','lighting'].includes(hooks.chartView);
    const key=(name,label,fn)=>{const el=ui('button','nc-key',label);el.type='button';el.title=name;el.setAttribute('aria-label',name);el.onclick=fn;bar.append(el);return el;};
    const drop=(title,choices,value,fn,parent=selects)=>{const field=ui('label','',title),el=ui('select');el.setAttribute('aria-label',title);for(const [v,l] of choices)el.add(new Option(l,v));el.value=value;field.append(el);parent.append(field);el.onchange=()=>fn(el.value);return el;};
    const reset=()=>Object.assign(s,{x:0,y:0,zoom:1,bearing:0});
    if(hooks.safeTaxi)s.page='Airport Diagram';
    const airport=drop('Airport',[['SBBR','SBBR · Brasília'],['SBGO','SBGO · Goiânia']],s.airport,v=>{s.airport=v;s.run=0;reset();update();});
    const page=drop('Chart',[['Airport Diagram','Airport Diagram'],['Flight Plan','Flight Plan'],...procedureTypes.map(k=>[k,k])],s.page,v=>{s.page=v;s.variant=0;reset();update();});
    if(hooks.safeTaxi){page.parentElement.hidden=true;rig.hidden=true;}
    const procBar=ui('div','nc-selects');selects.after(procBar);
    const runway=drop('Runway',[],0,value=>{s.run=Number(value);reset();update();},procBar);
    const plate=drop('Procedure',[],0,value=>{s.variant=Number(value);reset();update();},procBar);
    const trans=drop('Transition',[[0,'A'],[1,'B']],0,value=>{s.transition=Number(value);reset();update();},procBar);
    const fixOptions=(select,list)=>{const key=JSON.stringify(list);if(select.dataset.choices===key)return;select.dataset.choices=key;select.replaceChildren(...list.map((v,i)=>new Option(v,i)));};
    drop('Chart Source',[['ChartView','ChartView'],['FliteCharts','FliteCharts']],s.source,v=>{s.source=v;update();},settings).dataset.chartSetting='source';
    drop('Chart View',['All','Plan','Header'].map(k=>[k,k]),s.view,v=>{s.view=v;update();},settings).dataset.chartSetting='view';
    drop('Fit',['Window','Width','Height'].map(k=>[k,k]),s.fit,v=>{s.fit=v;reset();update();},settings).dataset.chartSetting='fit';
    drop('Lighting',['Auto','Day','Night'].map(k=>[k,k]),s.light,v=>{s.light=v;update();},settings).dataset.chartSetting='light';
    const label=ui('label','','Night threshold'),threshold=ui('input');threshold.type='range';threshold.setAttribute('aria-label','Night threshold');threshold.min=0;threshold.max=100;label.append(threshold);settings.append(label);
    threshold.oninput=()=>{s.threshold=Number(threshold.value);update();};
    function zoom(change,fx=0,fy=0){
      const prev=s.zoom;s.zoom=Math.min(8,Math.max(.5,s.zoom*change));
      s.x=fx+(s.x-fx)*s.zoom/prev;s.y=fy+(s.y-fy)*s.zoom/prev;update();
    }
    key('Zoom out','−',()=>zoom(.8));const scale=ui('output','nc-scale');bar.append(scale);key('Zoom in','+',()=>zoom(1.25));
    for(const [label,increment] of [['Rotate Left',-90],['Rotate Right',90]])key(label,label,()=>{s.bearing=(s.bearing+increment+360)%360;update();});key('Fit chart','Fit',()=>{reset();update();});
    const light=key('Day / Night','Night',()=>{s.light=s.mode==='day'?'Night':'Day';update();});
    if(globalThis.BrSduProcedures)key('Cartas publicadas','Cartas do Brasil',()=>globalThis.BrSduProcedures.open(hooks,{airport:s.airport,kind:{Departure:'SID',Arrival:'STAR',Approach:'IAC'}[s.page]||'IAC'}));
    const study=hooks.safeTaxi?null:key('Alternar diagrama de estudo','Diagrama de estudo',()=>{s.study=!s.study;update();});
    function draw(){
      const box=wrap.getBoundingClientRect();const W=canvas.clientWidth,H=canvas.clientHeight;
      if(W<2||H<2)return;
      const pixel=Math.min(4,Math.max(1,(devicePixelRatio||1)*box.width/W));
      const bw=Math.round(W*pixel),bh=Math.round(H*pixel);if(canvas.width!==bw||canvas.height!==bh){canvas.width=bw;canvas.height=bh;}
      const g=canvas.getContext('2d');g.setTransform(bw/W,0,0,bh/H,0,0);
      const {proc,runways}=paint(g,W,H,s,Boolean(hooks.safeTaxi));
      if(study)study.setAttribute('aria-pressed',String(s.study));
      for(const el of settings.querySelectorAll('[data-chart-setting]'))el.value=s[el.dataset.chartSetting];
      threshold.value=s.threshold;label.title=s.threshold+'%';threshold.disabled=s.light!=='Auto';
      procBar.hidden=!proc;
      if(proc){fixOptions(runway,runways.map(r=>r.id));fixOptions(plate,[0,1,2].map(i=>FlightSuite.trainingChart(s.page,s.airport,i,s.run,s.transition)?.name).filter(Boolean));runway.value=s.run;plate.value=s.variant;trans.value=s.transition;}
      scale.value=Math.round(s.zoom*100)+'%';light.textContent=s.mode==='night'?'Night':'Day';light.setAttribute('aria-pressed',String(s.mode==='night'));airport.value=s.airport;page.value=s.page;
    }
    function update(){draw();window.dispatchEvent(new CustomEvent('native-chart-change',{detail:seat}));}
    const touches=new Map();canvas.style.touchAction='none';
    const distance=()=>{const [a,b]=touches.values();return Math.hypot(a.x-b.x,a.y-b.y);};
    canvas.onpointerdown=e=>{touches.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);};
    canvas.onpointermove=e=>{
      const old=touches.get(e.pointerId);if(!old)return;
      const before=touches.size===2?distance():0,box=canvas.getBoundingClientRect();
      touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(before>0){const [a,b]=touches.values();
        zoom(distance()/before,((a.x+b.x)/2-box.left)/box.width-.5,((a.y+b.y)/2-box.top)/box.height-.54);
      }else if(touches.size===1){s.x+=(e.clientX-old.x)/box.width;s.y+=(e.clientY-old.y)/box.height;update();}
    };
    canvas.onpointerup=canvas.onpointercancel=e=>touches.delete(e.pointerId);
    canvas.onwheel=e=>{e.preventDefault();const rect=canvas.getBoundingClientRect();zoom(e.deltaY<0?1.12:1/1.12,(e.clientX-rect.left-rect.width/2)/rect.width,(e.clientY-rect.top-rect.height*.54)/rect.height);};
    canvas.onkeydown=e=>{const moves={ArrowLeft:[24,0],ArrowRight:[-24,0],ArrowUp:[0,24],ArrowDown:[0,-24]};if(moves[e.key]){e.preventDefault();s.x+=moves[e.key][0]/canvas.clientWidth;s.y+=moves[e.key][1]/canvas.clientHeight;update();}else if(e.key==='+'||e.key==='-'){e.preventDefault();zoom(e.key==='+'?1.25:.8);}};
    const event=e=>{if(!root.isConnected){unmount(host);return;}if(e.type!=='native-chart-change'||e.detail===seat)draw();};
    const observer=new ResizeObserver(draw);window.addEventListener('prime-pages-change',event);observer.observe(wrap);window.addEventListener('flight-change',event);window.addEventListener('native-chart-change',event);
    instances.set(host,()=>{observer.disconnect();window.removeEventListener("prime-pages-change",event);window.removeEventListener('flight-change',event);window.removeEventListener('native-chart-change',event);});
    draw();return true;
  }
  function unmount(host){instances.get(host)?.();instances.delete(host);}
  function selectAirport(seat,id){
    if(!FlightSuite.exerciseRunways(id).length)return false;
    Object.assign(session(seat),{airport:id,page:'Airport Diagram',run:0,variant:0,transition:0,x:0,y:0,zoom:1});
    window.dispatchEvent(new CustomEvent('native-chart-change',{detail:seat}));return true;
  }
  function openPaneMenu(host,box,display,opener,hooks){
    const notify=()=>window.dispatchEvent(new CustomEvent('native-chart-change',{detail:display}));
    return globalThis.MfwWeatherCharts.openChartMenu(host,box,display,opener,hooks,session(display),notify);
  }
  return {mount,unmount,paintDisplay,selectAirport,openPaneMenu,hasBanner:view=>Object.hasOwn(chartBanners,view)};
})();
globalThis.NativeAirway=(()=>{
  function mount(host,hooks={}){
    const initial=FlightSuite.state(),catalog=FlightSuite.airwayCatalog(),root=document.createElement('section');root.className='na-work';root.dataset.nativeInstrument='Airway Entry';host.replaceChildren(root);
    let at=initial.selected,via='',exit='';
    function render(){
      const f=FlightSuite.state(),route=f.mod?.route||f.route;
      const names=id=>[...Object.keys(catalog).filter(k=>catalog[k].includes(id)),...(globalThis.BrAirways?.names(id)||[])];
      const entries=route.slice(0,-1).filter(id=>names(id).length);
      if(!entries.includes(at))at=entries[0]||'';
      const airways=names(at);if(!airways.includes(via))via=airways[0]||'';
      const exits=catalog[via]?catalog[via].filter(id=>id!==at):globalThis.BrAirways?.exits(via,at)||[];if(!exits.includes(exit))exit=exits[0]||'';
      root.replaceChildren();const h=document.createElement('h3');h.textContent='Airway Selection';root.append(h);
      function select(label,options,value,fn){const l=document.createElement('label'),input=document.createElement('select');input.setAttribute('aria-label',label);l.textContent=label;for(const id of options)input.add(new Option(id,id));input.value=value;input.disabled=!options.length;input.onchange=()=>{fn(input.value);render();};l.append(input);root.append(l);}
      select('Entry Waypoint',entries,at,id=>at=id);select('Airway',airways,via,id=>via=id);select('Exit Waypoint',exits,exit,id=>exit=id);
      const preview=document.createElement('p');root.append(preview);
      let valid=false;
      if(via&&exit){
        try{
          let segment;
          if(catalog[via]){
            const list=catalog[via],i=list.indexOf(at),j=list.indexOf(exit);
            segment=list.slice(Math.min(i,j),Math.max(i,j)+1);if(i>j)segment.reverse();
          }else segment=globalThis.BrAirways.segment(via,at,exit).map(fix=>fix.id);
          preview.textContent=segment.join('  ›  ');valid=true;
        }catch(error){preview.textContent=error.message;}
      }else preview.textContent='Insira no plano um fixo de entrada presente na base de aerovias.';
      const status=document.createElement('output');status.setAttribute('aria-live','polite');const cmd=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{try{fn();}catch(e){status.textContent=e.message;}};root.append(b);return b;};
      const showPlan=()=>hooks.figure?.('5-80',{routeSeat:false});
      cmd('Load',()=>{FlightSuite.control('loadAirway',{airway:via,entry:at,exit});showPlan();}).disabled=!valid;
      for(const s of (f.mod?.airways||f.airways||[]))cmd('Delete '+s.name+' · '+s.entry+' / '+s.exit,()=>{FlightSuite.control('removeAirway',{airway:s.name,entry:s.entry,exit:s.exit});showPlan();});
      const note=document.createElement('small');note.textContent=catalog[via]?'Aerovia de treino':globalThis.BrAirways?.cycle()?'Aerovias importadas · AIRAC '+globalThis.BrAirways.cycle():'';root.append(status,note);cmd('Bases de navegação',()=>globalThis.BrSduProcedures.open(hooks,{view:'sources'}));
    }
    render();return true;
  }
  return {mount};
})();
