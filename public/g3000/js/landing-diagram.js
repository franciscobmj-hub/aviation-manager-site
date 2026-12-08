/* Pilot's Guide figures 5-181 and 5-203. Shared runway geometry, independent planning sessions. */
(()=>{
  'use strict';
  // PERF companion windows share selection, seat ownership, restore and split-pane rules.
  function makeCompanion(name,fallback=()=>null){
  const frames=new Map();
  const manager=()=>globalThis.StudyApps?.windowManager;
  const config=id=>globalThis.StudyApps?.windows?.[id];
  const owner=id=>id==='CPFD'||id==='SDU2'?'SDU2':'SDU1';
  const other=pane=>pane==='second'?'main':'second';
  const slotKey=pane=>pane==='second'?'second':'app';
  // The window manager swaps the two stored contents when expanding the right-hand pane.
  const swapAware=(id,pane)=>id==='MFD'&&config(id)?.expandedRight?other(pane):pane;
  function activeFrames(){
    for(const [key,entry] of frames){
      const pane=swapAware(entry.display,entry.logicalPane);
      if(config(entry.display)?.[slotKey(pane)]!==name)frames.delete(key);
    }
    return frames.values();
  }
  function findFrame(display,pane){
    const entries=[...activeFrames()].filter(entry=>entry.display===display);
    return pane?entries.find(entry=>swapAware(display,entry.logicalPane)===pane):entries[0];
  }
  function enabled(sduDisplay){
    const seat=owner(sduDisplay);
    return [...activeFrames()].some(entry=>entry.owner===seat&&manager()?.panes(entry.display).includes(swapAware(entry.display,entry.logicalPane)));
  }
  function location(sduDisplay){
    const seat=owner(sduDisplay);
    for(const entry of activeFrames()){
      if(entry.owner!==seat)continue;
      const pane=swapAware(entry.display,entry.logicalPane);
      if(manager()?.panes(entry.display).includes(pane))return {display:entry.display,pane};
    }
    return null;
  }
  function target(sduDisplay){
    const wm=manager();
    if(!wm)return null;
    const {display,pane}=wm.focus();
    if(pane&&pane!=='pfw'&&wm.panes(display).includes(pane))return {display,pane};
    for(const id of ['MFD',owner(sduDisplay)==='SDU2'?'CPFD':'PPFD',display,'PPFD','CPFD']){
      const panes=wm.panes(id).filter(key=>key!=='pfw');
      if(panes.length)return {display:id,pane:panes.includes(config(id).selectedMfw)?config(id).selectedMfw:panes[0]};
    }
    return null;
  }
  function close(display,pane){
    const entry=findFrame(display,pane);
    const actual=entry?swapAware(display,entry.logicalPane):pane;
    if(!actual||config(display)?.[slotKey(actual)]!==name)return false;
    const previous=entry?.previous||'Map';
    if(entry)frames.delete(display+':'+entry.logicalPane);
    if(manager().panes(display).includes(actual))return manager().setContent(display,actual,previous);
    // Restore a hidden slot without moving the crew's currently visible window.
    config(display)[slotKey(actual)]=previous;
    return true;
  }
  function toggle(sduDisplay,provider){
    if(typeof provider!=='function')return false;
    const seat=owner(sduDisplay);
    const owned=[...activeFrames()].find(entry=>entry.owner===seat);
    if(owned){
      const visible=enabled(sduDisplay);
      close(owned.display,swapAware(owned.display,owned.logicalPane));
      if(visible)return false;
    }
    const selected=target(sduDisplay);
    if(!selected)return false;
    const {display,pane}=selected,logicalPane=swapAware(display,pane);
    const occupying=[globalThis.TakeoffDiagram,globalThis.LandingDiagram,globalThis.PerfPlanMFW]
      .find(view=>view&&view.name!==name&&config(display)[slotKey(pane)]===view.name);
    if(occupying)occupying.close(display,pane);
    const old=findFrame(display,pane);
    const previous=old?.previous||config(display)[slotKey(pane)]||'Map';
    const key=display+':'+logicalPane;
    frames.set(key,{owner:seat,display,logicalPane,previous:previous===name?'Map':previous,provider});
    if(!manager().setContent(display,pane,name)){frames.delete(key);return false;}
    if(old)globalThis.dispatchEvent(new CustomEvent('window-manager-change',{detail:manager().focus()}));
    return true;
  }
  function data(display,pane){
    return findFrame(display,pane)?.provider()||fallback(owner(display));
  }
  return {name,toggle,enabled,location,close,data};
  }
  globalThis.PerformanceWindows={create:makeCompanion};
  function makeDiagram(takeoff){
  const name=takeoff?'Active Takeoff PERF Diagram':'Active Landing PERF Diagram';
  const source=()=>takeoff?globalThis.GuideDeparturePerf:globalThis.GuideLanding;
  const mounts=new WeakMap();
  const {toggle,enabled,location,close,data}=makeCompanion(name,seat=>source()?.diagramData?.(seat)||{});
  function number(value){
    if(value==null||value===''||!Number.isFinite(Number(value)))return null;
    return Number(value);
  }
  const clamp=value=>Math.max(0,Math.min(1,value));
  function physical(data){
    const lda=number((takeoff?data.tora:data.lda)??data.length),near=number(data.near)??0,far=number(data.far)??0;
    const available=number(data.available)??(lda>0?Math.max(0,lda-near-far):null);
    const required=number(data.required),margin=available!=null&&required!=null?available-required:null;
    return {lda:lda>0?lda:null,near,far,available,required,margin};
  }
  function measurements(w,h){
    const scale=Math.min(w/234,h/342);
    return {scale,x:(w-234*scale)/2,y:(h-342*scale)/2};
  }
  function backBox(w,h){
    const s=measurements(w,h).scale;
    return [2*s,2*s,44*s,30*s];
  }
  const font='"Arial Narrow","Roboto Condensed","Liberation Sans Narrow","Liberation Sans",Arial,sans-serif';
  function text(c,label,x,y,size=9,align='left',color='#eeefed',weight=400){
    c.font=weight+' '+size+'px '+font;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(label,x,y);
  }
  function line(c,x1,y1,x2,y2,color,width=1){
    c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
  }
  function quantity(c,n,x,y,unit='FT'){
    const txt=n==null?'– – – –':String(n);
    text(c,txt,x,y,9.5);
    const end=x+c.measureText(txt).width;
    text(c,unit,end+.7,y+.5,6.3);
  }
  function idParts(raw){
    const match=String(raw??'').trim().toUpperCase().replace(/^RWY?\s*/,'').match(/^(\d{1,2})([LRC]?)$/);
    if(!match||+match[1]<1||+match[1]>36)return null;
    return [match[1].padStart(2,'0'),match[2]];
  }
  function reciprocal(parts){
    return [String((+parts[0]+17)%36+1).padStart(2,'0'),({L:'R',R:'L',C:'C','':''})[parts[1]]];
  }
  function runwayId(c,parts,x,y,reverse){
    c.save();c.translate(x,y);if(reverse)c.rotate(Math.PI);
    text(c,parts?.[0]??'– –',0,0,11,'center');
    if(parts?.[1])text(c,parts[1],0,11,10.5,'center');
    c.restore();
  }
  function draw(c,width,height,d={}){
    if(!(width>0&&height>0))return;
    const {scale,x,y}=measurements(width,height);
    const {lda,near,required,margin,available}=physical(d);
    c.save();c.beginPath();c.rect(0,0,width,height);c.clip();
    c.fillStyle='#262a29';c.fillRect(0,0,width,height);
    c.lineWidth=.8*scale;c.strokeStyle='#888d8b';c.beginPath();c.roundRect(3*scale,4*scale,width-7*scale,height-8*scale,2*scale);c.stroke();
    c.save();c.scale(scale,scale);
    if(globalThis.ManualSymbols?.paint)globalThis.ManualSymbols.paint(c,'Back',16,11,15,11);
    else text(c,'↶',23,17,13,'center');
    text(c,name,width/scale/2,17,8,'center');c.restore();
    c.translate(x,y);c.scale(scale,scale);
    const rwLeft=takeoff?105:117.5,rwWidth=22.5,rwCenter=rwLeft+rwWidth/2,top=66,bottom=322;
    const kmkc=takeoff&&d.example===true&&String(d.airport).toUpperCase()==='KMKC'&&idParts(d.id)?.join('')==='01';
    c.fillStyle='#414446';c.fillRect(rwLeft,top,rwWidth,bottom-top);
    for(const row of [top+(kmkc?10:1),bottom-(kmkc?24:15)]){
      for(const offset of [1,3.1,5.2,7.3,14.1,16.2,18.3,20.4]){
        c.fillStyle='#e0e0dd';c.fillRect(rwLeft+offset,row,1.25,14);
      }
    }
    if(kmkc){
      for(const y of [top+1,bottom-7]){
        for(let i=0;i<3;i++){
          const x=rwLeft+i*7.5;
          line(c,x+.5,y+1,x+6.5,y+6,'#a6aaa8',.55);line(c,x+6.5,y+1,x+.5,y+6,'#a6aaa8',.55);
        }
      }
    }
    line(c,rwLeft-1,top,rwLeft+rwWidth+1,top,'#babdbb',.7);
    line(c,rwLeft-1,bottom,rwLeft+rwWidth+1,bottom,'#babdbb',.7);
    for(let y=113;y<272;y+=18.7)line(c,rwCenter,y,rwCenter,y+9,'#bcbdbc',1);
    const parts=idParts(d.id);
    runwayId(c,kmkc?['1','']:parts,rwCenter,kmkc?291:285,false);
    runwayId(c,parts&&reciprocal(parts),rwCenter,102,true);
    if(kmkc){
      // Identifiers and relative positions are from the published RW01 diagram.
      const tags=[['G',false,77],['K',true,132],['K',false,132],['E',true,178],['D',true,214],['4 ↗',true,238],['22 ↗',false,238],['H',false,263],['B',true,306],['B',false,306]];
      for(const [label,left,cy] of tags){
        const x=left?77.5:132.5,red=label.includes('↗');
        c.fillStyle=red?'#d34138':'#f5b536';c.fillRect(x,cy-4.2,21,8.4);
        if(red){c.strokeStyle='#d4d4bd';c.lineWidth=.65;c.strokeRect(x,cy-4.2,21,8.4);}
        text(c,label,x+10.5,cy+.2,7.3,'center',red?'#f9efda':'#342809',600);
      }
    }
    if(!takeoff&&d.example===true&&String(d.airport).toUpperCase()==='KCOS'&&parts?.join('')==='35R'){
      // Only this published view locates exits on the runway.
      [74,97,141,185,236,277,322].forEach((cy,i)=>{
        c.fillStyle='#f2b63d';c.fillRect(93,cy-4.2,20.5,8.4);
        text(c,'E'+(i+1),103.2,cy+.2,7.4,'center','#342809',600);
      });
    }
    const length=bottom-top;
    const start=lda?bottom-clamp(near/lda)*length:bottom;
    const end=lda&&available!=null?start-Math.min(start-top,clamp(available/lda)*length):top;
    const split=available>0&&required!=null?start-clamp(required/available)*(start-end):null;
    const gauge='#d0d2cf';
    line(c,46.5,end,46.5,start,gauge,1);
    for(const cy of [start,end,...(split==null?[]:[split])])line(c,40.5,cy,52.5,cy,gauge,1);
    const midMargin=Math.max(top+9,Math.min(bottom-32,(end+(split??start))/2));
    const midRequired=Math.max(midMargin+26,Math.min(bottom-8,((split??end)+start)/2));
    text(c,'Margin',14,midMargin-6,7,'left','#b7bab8');
    quantity(c,margin==null?null:Math.round(margin),10,midMargin+5);
    text(c,'Required',10,midRequired-6,7,'left','#b7bab8');
    quantity(c,required==null?null:Math.round(required),10,midRequired+5);
    const course=number(d.course);
    if(course!==null){
      const angle=((360-course)%360)*Math.PI/180;
      c.save();c.translate(31,56);c.rotate(angle);
      c.fillStyle='#ededeb';c.beginPath();c.moveTo(0,-6);c.lineTo(6.8,5.5);c.lineTo(0,3.7);c.lineTo(-6.8,5.5);c.closePath();c.fill();
      text(c,'N',0,1,5.9,'center','#262b2a',700);c.restore();
    }
    const head=number(d.headwind),cross=number(d.crosswind);
    const speed=head!==null&&cross!==null?Math.round(Math.hypot(head,cross)):null;
    if(speed>0){
      c.save();c.translate(197,53);c.rotate(Math.atan2(cross,head));line(c,0,-3.8,0,3.8,'#f5f5f0',1.1);
      line(c,0,3.8,-1.8,1,'#f5f5f0',1.1);line(c,0,3.8,1.8,1,'#f5f5f0',1.1);c.restore();
    }
    quantity(c,speed,202,53,'KT');
    const slope=number(d.slope),elevation=number(d.elevation);
    const slopeText=slope==null?'– –':Math.abs(slope).toFixed(2).replace(/\.00$/,'')+'%'+(slope>0?'↑':slope<0?'↓':'');
    const fields=[[takeoff?'TORA':'LDA',lda,'FT'],['Available',available,'FT'],['Heading',course==null?'– – –':String(Math.round((course+360)%360)||360).padStart(3,'0')+'°'],
      ['Elevation',elevation,'FT'],['Slope',slopeText]];
    fields.forEach(([label,value,unit],i)=>{
      const base=219+i*22.7;text(c,label,186,base,7,'left','#b7bab8');
      if(unit)quantity(c,value==null?null:Math.round(value),186,base+9,unit);
      else text(c,value,186,base+9,9.8);
    });
    c.restore();
  }
  function paint(c,w,h,display='MFD',pane){
    draw(c,w,h,data(display,pane));
  }
  function unmount(host){
    const state=mounts.get(host);if(!state)return;
    state.observer?.disconnect();state.events.abort();mounts.delete(host);
  }
  function mount(host,hooks={}){
    unmount(host);host.replaceChildren();
    const stage=document.createElement('section');stage.className='landing-diagram-view';host.append(stage);
    const canvas=document.createElement('canvas');stage.append(canvas);
    canvas.setAttribute('role','img');
    const back=document.createElement('button');back.type='button';back.className='landing-diagram-back';
    back.setAttribute('aria-label','Back · '+name);stage.append(back);
    back.onclick=()=>hooks.back?.();
    function render(){
      const d=(hooks.example?source()?.exampleData?.(takeoff?'5-181':'5-203'):data(hooks.display||'MFD'))||{};
      const rect=stage.getBoundingClientRect();
      if(!rect.width||!rect.height)return;
      const ratio=Math.min(4,Math.max(1,globalThis.devicePixelRatio||1));
      const w=Math.round(rect.width*ratio),h=Math.round(rect.height*ratio);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      draw(canvas.getContext('2d'),w,h,d);
      const b=backBox(w,h);
      Object.assign(back.style,{left:100*b[0]/w+'%',top:100*b[1]/h+'%',width:100*b[2]/w+'%',height:100*b[3]/h+'%'});
      const {required,margin}=physical(d);
      canvas.setAttribute('aria-label',name+' · '+(d.airport||'')+' '+(d.id||'')+' · Required '+(required??'—')+' FT · Margin '+(margin??'—')+' FT');
    }
    const events=new AbortController();
    const refresh=()=>{if(!host.isConnected){unmount(host);return;}render();};
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(refresh):null;
    observer?.observe(stage);
    for(const key of ['window-manager-change','prime-pages-change',takeoff?'takeoff-perf-change':'landing-perf-change'])globalThis.addEventListener(key,refresh,{signal:events.signal});
    mounts.set(host,{observer,events});render();
  }
  return Object.freeze({name,toggle,enabled,location,close,paint,backBox,mount,unmount,draw});
  }
  globalThis.LandingDiagram=makeDiagram(false);
  globalThis.TakeoffDiagram=makeDiagram(true);
})();
