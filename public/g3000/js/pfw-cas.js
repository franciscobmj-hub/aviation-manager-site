// Crew Alerting System. G3000 PRIME Pilot's Guide, Appendix A, pp. 805–815.
// Draw and hit-test against the same unscaled PFW rectangle. The figure keeps an
// independent alert history so acknowledging its examples never changes live alerts.
globalThis.PFWCas=(()=>{
  'use strict';
  const levels=['warning','caution','advisory','status'];
  const colors=['#ff3033','#ffb62d','#81e4eb','#f2f2ef'];
  const manualMessages=[
    'GIA 1+2 Fail','GEA 1+2 Fail','PPFD Fault','FLT CTLR Fail','Fuel Quantity Fault','CPCS Fault',
    'Pusher','XPDR STBY','System CONFIG Fail','Standby Bus','GSD Fail','SDU 1 Fault'
  ];
  const printed=[...manualMessages.map(name=>[name,'caution']),['L+R AOA Fail','advisory'],['CVFDR Fail','status']];

  // Only indications with a matching condition in the local avionics are synthesized.
  function inputs(){
    const plant=globalThis.AirframeSim,air=plant?.state,buses=plant?.buses();
    const av=globalThis.AvionicsApp?.state,systems=av?.systems,sc=globalThis.ScenarioApp?.state;
    const clean=globalThis.PrimePages,inhib=globalThis.DeckComms?.state?.inhibits||{};
    const rows=[];
    const add=(condition,name,level)=>{if(condition)rows.push([name,level]);};
    function paired(first,second,name,level,combinedLevel=level){
      if(first||second)rows.push([name.replace('#',first&&second?'1+2':first?'1':'2'),first&&second?combinedLevel:level]);
    }
    if(air&&buses){
      if(!buses.gen1&&!buses.gen2)rows.push(['Generators','warning']);
      else{
        add(!buses.gen1,'Generator 1 Off','caution');
        add(!buses.gen2,'Generator 2 Off','caution');
      }
      add(air.starter&&buses.essential&&plant.indications().starter,'Starter Engaged','warning');
      paired(!air.bat1,!air.bat2,'Battery # Off','caution');
      add(air.groundPower,'External Power','caution');
      add(!buses.standby,'Standby Bus','caution');
      add(air.featherInhibit,'PROP Feather INHIB','status');
    }
    const failed=sc?.failed||{};
    paired(failed.ADC1,failed.ADC2,'ADC # Fail','caution');
    paired(failed.AHRS1,failed.AHRS2,'AHRS # Fail','caution');
    paired(failed.GPS1,failed.GPS2,'GPS # Fail','advisory','caution');
    for(const id of ['PPFD','MFD','CPFD']){
      add(sc?.failedDisplay===id,id+' Fault','caution');
      add(clean?.isCleaning?.(id),id+' Touch INHIB','advisory');
    }
    paired(clean?.isCleaning?.('SDU1'),clean?.isCleaning?.('SDU2'),'SDU # Touch INHIB','advisory');
    add(av?.xpdrMode==='STBY','XPDR STBY','caution');
    add(av?.xpdrMode==='ON','No ALT Reporting','advisory');
    add(Math.abs(systems?.fuelL-systems?.fuelR)>178,'Fuel Imbalance','caution');
    add(systems?.propLowSpeed,'PROP Low Speed','advisory');
    add(inhib.GPWS,'GPWS INHIB Active','advisory');
    add(inhib['Flap Override'],'FLAP OVRD Active','advisory');
    add(inhib.SurfaceWatch,'SurfaceWatch INHIB','advisory');
    add(inhib['GS/GP'],'G/S INHIB Active','advisory');
    add(inhib['GS/GP'],'G/P INHIB Active','advisory');
    const marks=clean?.state?.marks,ground=globalThis.FlightDeck?.state?.onGround;
    add(ground&&marks?.length,'Crew Event Store','status');
    return {powered:!buses||Boolean(buses.essential||buses.main),rows};
  }
  function ledger(){return {powered:false,messages:new Map(),sequence:0,displays:new Map()};}
  const live=ledger(),examples=new Map();
  // Existing messages are acknowledged on power-up. Same-name duplicates resolve to
  // the highest priority. Escalation retriggers the correct Master annunciator.
  function reconcile(book,powered,rows){
    if(!powered){
      const changed=book.powered;
      book.messages.clear();book.displays.clear();book.powered=false;
      return {changed};
    }
    const startup=!book.powered,snapshot=new Map();
    for(const [name,level] of rows){
      const rank=levels.indexOf(level);
      if(rank<0)continue;
      if(!snapshot.has(name)||rank<snapshot.get(name))snapshot.set(name,rank);
    }
    let changed=startup,signal=Infinity;
    for(const name of book.messages.keys()){
      if(!snapshot.has(name)){book.messages.delete(name);changed=true;}
    }
    for(const [name,rank] of snapshot){
      const old=book.messages.get(name);
      if(old&&old.rank===rank)continue;
      const acknowledged=startup||rank>1||Boolean(old&&rank>old.rank);
      book.messages.set(name,{name,level:levels[rank],rank,acknowledged,sequence:++book.sequence});
      if(!acknowledged)signal=Math.min(signal,rank);
      changed=true;
    }
    book.powered=true;
    return {changed,signal};
  }
  // Figure A-1 depicts a powered display with newly annunciated inverse-video cautions.
  function sampleFor(display){
    if(!examples.has(display)){
      const sample=ledger();sample.powered=true;reconcile(sample,true,[...printed].reverse());
      examples.set(display,sample);
    }
    return examples.get(display);
  }
  function resetExample(display){examples.delete(display);}
  let audio=null;
  function chime(rank){
    const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
    if(!Audio||(!audio&&globalThis.navigator?.userActivation?.hasBeenActive!==true))return;
    try{
      audio ||= new Audio();
      if(audio.state!=='running'){
        if(audio.state==='suspended'&&globalThis.navigator?.userActivation?.isActive)audio.resume().then(()=>play(rank)).catch(()=>{});
        return;
      }
      play(rank);
    }catch{}
  }
  function play(rank){
    if(audio?.state!=='running')return;
    const start=audio.currentTime;
    for(let i=0;i<(rank===0?3:1);i++){
      const when=start+i*.27,osc=audio.createOscillator(),gain=audio.createGain();
      osc.type='sine';osc.frequency.value=825;
      gain.gain.setValueAtTime(.0001,when);gain.gain.exponentialRampToValueAtTime(.055,when+.014);
      gain.gain.exponentialRampToValueAtTime(.0001,when+.19);osc.connect(gain);gain.connect(audio.destination);
      osc.start(when);osc.stop(when+.20);osc.onended=()=>{osc.disconnect();gain.disconnect();};
    }
  }
  function sync(){
    const source=inputs(),{changed,signal}=reconcile(live,source.powered,source.rows);
    if(signal<2)chime(signal);
    return changed;
  }
  function notify(){globalThis.dispatchEvent(new CustomEvent('pfw-cas-change'));}
  function handleSystemChange(){if(sync())notify();}
  for(const event of ['airframe-change','scenario-change','prime-pages-change','avionics-change','deck-comms-change']){
    globalThis.addEventListener(event,handleSystemChange);
  }
  function bookFor(display,options){
    if(options.example)return sampleFor(display);
    sync();return live;
  }
  function displayState(book,display,example){
    if(!book.displays.has(display))book.displays.set(display,{expanded:example,offset:0});
    return book.displays.get(display);
  }
  function view(display,options={}){
    const book=bookFor(display,options),d=displayState(book,display,Boolean(options.example));
    const all=[...book.messages.values()].sort((a,b)=>a.rank-b.rank||b.sequence-a.sequence);
    const shown=d.expanded?all:all.filter(m=>m.rank<2);
    const capacity=options.split||options.reversionary?11:25;
    d.offset=Math.min(d.offset,Math.max(0,shown.length-capacity));
    return {all,shown,visible:shown.slice(d.offset,d.offset+capacity),expanded:d.expanded,powered:book.powered,
      hiddenAbove:d.offset,hiddenBelow:Math.max(0,shown.length-capacity-d.offset),capacity,
      master:{warning:all.some(m=>m.rank===0&&!m.acknowledged),caution:all.some(m=>m.rank===1&&!m.acknowledged)}};
  }
  function act(display,action,options={}){
    const current=view(display,options),book=options.example?sampleFor(display):live;
    if(!current.powered)return false;
    const state=book.displays.get(display);
    if(action==='toggle'){state.expanded=!state.expanded;state.offset=0;}
    else if(action==='up'&&current.hiddenAbove){state.offset--;}
    else if(action==='down'&&current.hiddenBelow){state.offset++;}
    else if((action==='warning'||action==='caution')&&current.master[action]){
      for(const row of book.messages.values())if(row.level===action)row.acknowledged=true;
    }else return false;
    notify();return true;
  }
  function geometry(w,h,display,options={},state=view(display,options)){
    // Figure A-1 is 557 × 348. The bottom of the stack stays aligned with the button.
    const sourceWidth=options.split?360:557,bw=w*99/sourceWidth,x=w-bw-1*w/sourceWidth;
    const btnHeight=h*18/348,by=h*305/348,row=h*10.45/348;
    return {button:[x,by,bw,btnHeight],list:[x,by-state.visible.length*row,bw,row*state.visible.length],row};
  }
  function controls(w,h,display,options={}){
    const s=view(display,options);if(!s.powered)return [];
    const {button:[x,y,bw,bh]}=geometry(w,h,display,options,s),items=[];
    const scroll=s.shown.length>s.capacity;
    items.push({rect:[x,y,bw*(scroll ? .53 : 1),bh],action:'toggle',label:'CAS · '+(s.expanded?'Hide':'Show')+' advisory and status messages',enabled:true});
    if(scroll){
      items.push({rect:[x+bw*.53,y,bw*.24,bh],action:'up',label:'CAS · Scroll up · '+s.hiddenAbove+' above',enabled:s.hiddenAbove>0});
      items.push({rect:[x+bw*.77,y,bw*.23,bh],action:'down',label:'CAS · Scroll down · '+s.hiddenBelow+' below',enabled:s.hiddenBelow>0});
    }
    return items;
  }
  function paint(p,w,h,display,options={}){
    const s=view(display,options);if(!s.powered)return;
    const {button:[x,y,bw,bh],list:[,top,,listHeight],row}=geometry(w,h,display,options,s);
    p.save();p.textAlign='left';p.textBaseline='middle';
    const scroll=s.shown.length>s.capacity,barW=scroll?bw*.045:0,margin=bw*.026;
    p.font='600 '+(row*.82)+'px "Arial Narrow","Liberation Sans Narrow","Liberation Sans",Arial,sans-serif';
    s.visible.forEach((m,i)=>{
      const yy=top+i*row,inverse=m.rank<2&&!m.acknowledged;
      p.fillStyle=inverse?colors[m.rank]:'#222526';p.fillRect(x,yy,bw,row+.3);
      p.fillStyle=inverse?'#161817':colors[m.rank];
      p.fillText(m.name,x+margin,yy+row*.52,bw-margin*2-barW);
    });
    if(scroll){
      p.fillStyle='#252a2c';p.fillRect(x+bw-barW,top,barW,listHeight);
      p.fillStyle='#c3cbcc';p.fillRect(x+bw-barW,top+listHeight*s.hiddenAbove/s.shown.length,barW,listHeight*s.visible.length/s.shown.length);
    }
    p.fillStyle='#42413d';p.fillRect(x,y,bw,bh);
    p.fillStyle='#eeefeb';p.beginPath();
    const tx=x+bw*.09,ty=y+bh*.52,sign=s.expanded?-1:1;
    p.moveTo(tx,ty+sign*bh*.17);p.lineTo(tx-bw*.046,ty-sign*bh*.10);p.lineTo(tx+bw*.046,ty-sign*bh*.10);p.closePath();p.fill();
    p.font=(bh*.46)+'px "Arial Narrow","Liberation Sans Narrow","Liberation Sans",Arial,sans-serif';
    p.fillText('CAS',x+bw*.205,ty);p.fillText(s.hiddenAbove+'↑',x+bw*.64,ty);p.fillText(s.hiddenBelow+'↓',x+bw*.83,ty);
    p.restore();
  }
  return Object.freeze({paint,controls,geometry,view,act,resetExample});
})();
