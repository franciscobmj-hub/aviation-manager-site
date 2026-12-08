/* Printed label coordinates are taken from the supplied Pilatus cockpit poster. */
globalThis.PosterControls=(()=>{
  'use strict';
  const switches={'MASTER POWER':'master','BAT 1':'bat1','BAT 2':'bat2','GEN 1':'gen1','GEN 2':'gen2','EXT PWR':'groundPower','BUS TIE':'busTie','CABIN BUS':'cabinBus','STBY BUS':'standbyBus','IGNITION':'ignition'};
  const lamps={'NAV':'NAV','BEACON':'BEACON','STROBE':'STROBE','LOGO':'LOGO','PULSE':'PULSE','RECOG':'RECOG','WING':'WING'};
  const signs={'NO SMOKING':'SMOKING','SEAT BELTS':'SEATBELTS'};
  function category(label,group){
    if(group.startsWith('Disjuntores'))return 'breaker';
    if(group==='Painel elétrico e iluminação'){
      if(switches[label])return 'switch';if(lamps[label])return 'light';if(signs[label])return 'sign';if(label==='RUN')return 'run';
    }
    return null;
  }
  function keyOf(name,coords){return name+'@'+coords[0]+','+coords[1];}
  function active(kind,name,coords){
    const s=AirframeSim.state;
    if(kind==='breaker')return Boolean(s.circuits[keyOf(name,coords)]);
    if(kind==='switch')return Boolean(s[switches[name]]);
    if(kind==='light')return Boolean(s.lights[lamps[name]]);
    if(kind==='sign')return Boolean(s.cabin[signs[name]]);
    return Boolean(s.runSelected);
  }
  function run(kind,name,coords){
    const s=AirframeSim.state,on=!active(kind,name,coords);
    if(kind==='breaker')s.circuits[keyOf(name,coords)]=on;
    if(kind==='switch')s[switches[name]]=on;
    if(kind==='light')s.lights[lamps[name]]=on;
    if(kind==='sign')s.cabin[signs[name]]=on;
    if(kind==='run')AirframeSim.setRun(on);else AirframeSim.notify();
    return name+' · '+(kind==='breaker'?(on?'PULL':'IN'):(on?'ON':'OFF'));
  }
  function mount(frame,bounds,report,marked){
    frame.querySelector('.pz-physical-actions')?.remove();
    const [x,y,r,b]=bounds,spanX=r-x,spanY=b-y;
    const overlay=document.createElement('div');overlay.className='pz-physical-actions';
    frame.classList.toggle('pz-marked',marked);
    for(const [label,group,rect] of globalThis.PosterLabels||[]){
      const [l,t,right,bottom]=rect,cx=(l+right)/2,cy=(t+bottom)/2;if(cx<x||cx>r||cy<y||cy>b)continue;
      const kind=category(label,group);if(!kind)continue;
      const btn=document.createElement('button');btn.type='button';btn.className='pz-actual';btn.title=label;btn.setAttribute('aria-label',label+(kind==='breaker'?' · disjuntor':' · comando do pôster'));
      const left=Math.max(l-4,x),top=Math.max(t-3,y);
      Object.assign(btn.style,{left:(left-x)/spanX*100+'%',top:(top-y)/spanY*100+'%',width:(Math.min(right+4,r)-left)/spanX*100+'%',height:(Math.min(bottom+3,b)-top)/spanY*100+'%'});
      const sync=()=>btn.setAttribute('aria-pressed',String(active(kind,label,rect)));sync();
      btn.onclick=()=>{report(run(kind,label,rect));sync();};
      overlay.append(btn);
    }
    if(overlay.childElementCount)frame.append(overlay);
    return overlay.childElementCount;
  }
  return {mount};
})();
