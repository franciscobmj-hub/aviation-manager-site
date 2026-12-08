/* SDU flight-plan memory. Standby slots, stored flights and the execution log have independent lifetimes. */
window.SduFlightPlans=(()=>{
  'use strict';
  const key='pc12.native.sdu.routes.v1',clone=value=>structuredClone(value);
  const slotValid=i=>Number.isInteger(i)&&i>=0&&i<3;
  const contains=(route,ids)=>ids?.length&&route.some((_,i)=>ids.every((id,j)=>route[i+j]===id));
  const validPos=p=>p&&!p.discontinuity&&!p.headingLeg&&Number.isFinite(p.x)&&Number.isFinite(p.y);
  function read(){
    let db={};
    try{db=JSON.parse(localStorage.getItem(key))||{};}catch{}
    if(!Array.isArray(db.slots)||db.slots.length!==3)db.slots=[null,null,null];
    if(!Array.isArray(db.log))db.log=[];
    if(!Array.isArray(db.catalog)){
      db.catalog=[];
      try{
        const legacy=JSON.parse(localStorage.getItem('pc12plans2')||'[]');
        for(const [i,r] of legacy.entries())if(r?.active?.route?.length>=2&&typeof r.name==='string')
          db.catalog.push({id:'legacy-'+i,name:r.name,plan:{...r.active,waypoints:r.points||[]},updated:0});
      }catch{}
    }
    return db;
  }
  function write(db){
    try{localStorage.setItem(key,JSON.stringify(db));}
    catch{throw Error('Não foi possível salvar o plano de voo neste dispositivo.');}
    window.dispatchEvent(new CustomEvent('standby-plan-change'));
  }
  const flight=()=>window.FlightSuite;
  function activePlan(includeModified=true){
    const snap=flight().snapshot(), p=includeModified&&snap.mod?snap.mod:snap.active;
    const ids=new Set([...p.route,...(p.alternate?.route||[]),...(p.parallelOffset?.anchors||[])]);
    const source={...p,waypoints:snap.points.filter(w=>ids.has(w.id))};
    for(const k of ['leg','direct','directStop','directCourse','abeamPath','navEdited','finished','approachMode','vectors','preservedLeg','preserveActiveGuidance'])delete source[k];
    return source;
  }
  const getPoint=(p,id)=>p.waypoints?.find(w=>w.id===id)||flight().lookupWaypoint(id);
  function normalizeLink(plan){
    const link=plan.pposLink;
    if(!link)return;
    const index=plan.route[link.index]===link.target?link.index:plan.route.indexOf(link.target);
    if(index<0||!validPos(getPoint(plan,link.target)))delete plan.pposLink;
    else plan.pposLink={target:link.target,index};
  }
  function standbyPlan(slot){return slotValid(slot)?read().slots[slot]:null;}
  function writeStandby(slot,plan){
    if(!slotValid(slot)||!Array.isArray(plan?.route))throw Error('Plano standby inválido.');
    const db=read();flight().checkPlanCapacity?.(plan,db.slots[slot]);
    db.slots[slot]=clone(plan);normalizeLink(db.slots[slot]);write(db);return true;
  }
  function clearStandby(slot){
    if(!slotValid(slot))throw Error('Selecione um plano standby.');
    const db=read();db.slots[slot]=null;write(db);return true;
  }
  const copyToStandby=slot=>writeStandby(slot,activePlan(false));
  function linkStandby(slot,id){
    const plan=standbyPlan(slot);
    if(!plan)throw Error('Selecione um plano standby.');
    if(id==null)delete plan.pposLink;
    else{
      const index=plan.route.indexOf(id);
      if(index<0||!validPos(getPoint(plan,id)))throw Error('Selecione um waypoint com posição no standby.');
      plan.pposLink={target:id,index};
      const pos=flight().state().position;if(validPos(pos))lastPosition={x:pos.x,y:pos.y};
    }
    return writeStandby(slot,plan);
  }
  let lastPosition;
  function positionChanged(position,reset=false){
    const old=lastPosition;lastPosition=position && {x:position.x,y:position.y};
    if(reset||!validPos(old)||!validPos(position)||(old.x===position.x&&old.y===position.y))return;
    const db=read();let changed=false;
    for(const p of db.slots){
      if(!p?.pposLink)continue;
      const first=p.pposLink.index;
      let i=first;
      while(i>=0&&i<p.route.length-1){
        const a=getPoint(p,p.route[i]),b=getPoint(p,p.route[i+1]);
        if(!validPos(a)||!validPos(b))break;
        // Sequence on crossing the linked waypoint's outbound abeam plane in the onward direction.
        const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
        if(len<.001){i++;continue;}
        const along=q=>((q.x-a.x)*dx+(q.y-a.y)*dy)/len;
        const now=along(position),before=along(old);
        if(now<0 || now<=before || (before>0 && Math.hypot(position.x-a.x,position.y-a.y)<Math.hypot(position.x-b.x,position.y-b.y)))break;
        i++;
      }
      if(i!==first){p.pposLink={index:i,target:p.route[i]};changed=true;}
    }
    if(changed)write(db);
  }
  function activateStandby(slot,direct=false){
    const p=standbyPlan(slot);
    if(!p?.route?.length)throw Error('O standby está vazio.');
    if(direct&&!p.pposLink)throw Error('Insira um P.POS Link no waypoint de desvio.');
    return flight().control('standbyRoute',{...p,...(direct?{directTarget:p.pposLink.target}:{preserveActiveGuidance:true})});
  }
  function invertPlan(p){
    if(!p?.route||p.route.length<2)throw Error('Selecione um plano com origem e destino.');
    const omit=new Set([...Object.values(p.proc||{}).flatMap(r=>r.fixes||[]),...Object.keys(p.headings||{})]);
    const route=[...p.route].reverse().filter(id=>!omit.has(id));
    if(route.length<2)throw Error('A rota invertida não possui origem e destino.');
    return {route,waypoints:route.map(id=>getPoint(p,id)).filter(Boolean),proc:{},airportRunways:{},holds:{},constraints:{},legRestrictions:{},flyOver:{},headings:{},airways:[]};
  }
  function storePlan(p,name){
    if(!p?.route||p.route.length<2)throw Error('O plano precisa de origem e destino.');
    flight().checkPlanCapacity?.(p,null);
    const db=read(),draft=clone(p);
    if(db.catalog.length>=99)throw Error('A memória de 99 planos está cheia.');
    delete draft.pposLink;
    const id=globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
    db.catalog.push({id,name:planName(name,p),plan:draft,updated:Date.now()});write(db);return id;
  }
  function planName(value,p){return String(value||[p.route[0],p.route.at(-1)].join(' / ')).trim().slice(0,64)||'Plano';}
  const storedPlans=()=>read().catalog;
  const storedPlan=id=>storedPlans().find(r=>r.id===id)||null;
  function writeStored(id,p,name){
    const db=read(),r=db.catalog.find(v=>v.id===id);
    if(!r||!p?.route||p.route.length<2)throw Error('Plano armazenado indisponível.');
    flight().checkPlanCapacity?.(p,r.plan);
    r.plan=clone(p);delete r.plan.pposLink;r.name=planName(name??r.name,p);r.updated=Date.now();write(db);return id;
  }
  function deleteStored(id){
    const db=read(),i=db.catalog.findIndex(r=>r.id===id);
    if(i<0)throw Error('Plano armazenado indisponível.');
    db.catalog.splice(i,1);write(db);
  }
  function storedOrThrow(id){const r=storedPlan(id);if(!r)throw Error('Plano armazenado indisponível.');return r;}
  const copyStoredToStandby=(id,slot)=>writeStandby(slot,storedOrThrow(id).plan);
  function activateStored(id,inverted=false){const p=storedOrThrow(id).plan;return flight().control('standbyRoute',inverted?invertPlan(p):p);}
  const invertActive=()=>flight().control('standbyRoute',invertPlan(activePlan()));
  const clearActive=()=>flight().control('clearActivePlan');
  const flightLog=()=>read().log;
  function logExecution(route){const db=read();db.log.unshift({time:Date.now(),route:[...route]});db.log=db.log.slice(0,30);write(db);}
  function editRoute(original,text){
    const labels=String(text||'').trim().toUpperCase().split(/[\s,;]+/).filter(Boolean);
    if(labels.length<2)throw Error('Informe origem e destino e, se desejar, os fixos em rota.');
    const registry=(original?.waypoints||[]);
    const waypoints=labels.map(id=>{
      const old=registry.filter(w=>w.id===id||w.ident===id);
      const w=registry.find(w=>w.id===id)||(old.length===1?old[0]:null)||flight().lookupWaypoint(id);
      if(!w)throw Error('Waypoint indisponível ou ambíguo: '+id+'.');return clone(w);
    });
    if(waypoints[0].type!=='Airport'||waypoints.at(-1).type!=='Airport')throw Error('A origem e o destino precisam ser aeródromos cadastrados.');
    const p=clone(original||{});p.route=waypoints.map(w=>w.id);p.waypoints=waypoints;
    for(const [kind,proc] of Object.entries(p.proc||{}))
      if(!contains(p.route,proc.fixes)||proc.airport!==(kind==='Departure'?p.route[0]:p.route.at(-1)))
        throw Error('Mantenha as pernas do procedimento juntas ou edite uma cópia no standby.');
    if(p.airways?.some(a=>!contains(p.route,a.legs)))throw Error('Mantenha as pernas da aerovia juntas ou edite uma cópia no standby.');
    if(p.alternate?.route?.[0]!==p.route.at(-1))delete p.alternate;
    for(const [role,airport] of [['origin',p.route[0]],['destination',p.route.at(-1)]])if(p.airportRunways?.[role]?.airport!==airport)delete p.airportRunways?.[role];
    for(const field of ['headings','flyOver','legRestrictions','constraints','holds'])for(const id of Object.keys(p[field]||{}))if(!p.route.includes(id))delete p[field][id];
    return p;
  }
  return {activePlan,standbyPlan,writeStandby,clearStandby,copyToStandby,linkStandby,positionChanged,activateStandby,invertPlan,storePlan,storedPlans,storedPlan,writeStored,deleteStored,copyStoredToStandby,activateStored,invertActive,clearActive,flightLog,logExecution,editRoute};
})();
