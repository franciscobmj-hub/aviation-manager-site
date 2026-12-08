(() => {
  // Local east/south axes use nautical miles. Airport reference points are from DECEA AISWEB, AD 2.2.
  const rad=Math.PI/180, refLat=-(15+52/60+16/3600), refLon=-(47+55/60+7/3600), longitudeScale=60*Math.cos(refLat*rad);
  const geo=(x,y)=>({x,y,lat:refLat-(y-73)/60,lon:refLon+(x-17)/longitudeScale});
  const local=(lat,lon)=>geo(17+(lon-refLon)*longitudeScale,73+(refLat-lat)*60);
  const go=local(-(16+37/60+57/3600),-(49+13/60+16/3600));
  const runway={...local(-(15+51/60+48.86/3600),-(47+55/60+39.22/3600)),airport:'SBBR',id:'11L',trueHeading:86.19,elevationFt:3447.6,lengthM:3200,widthM:45,magneticVariation:-21};
  const points=[{id:'SBBR',name:'Brasília',type:'Airport',...geo(17,73)},{id:'SBGO',name:'Goiânia',type:'Airport',...go}];
  const examples=[['TRV01',-10,88],['TRV02',-32,105],['TRV03',-19,112],['TRV04',-5,101]];
  for(const [id,x,y] of examples)points.push({id,type:'Training fix',...geo(x,y)});
  // Keep identifiers from the previous exercises available for saved flight plans and initialization.
  for(const [id,x,y,type] of [['BASE',17,73,'Airport'],['LAGO',32,52],['SERRA',57,27],['VALE',66,63],['COSTA',85,29,'Airport'],['CAMPO',34,18,'Airport'],['D1FIX',27,66],['A1FIX',70,39],['IFPRO',77,37],['FAPRO',81,32]])points.push({id,type:type||'Waypoint',legacy:true,...geo(x,y)});
  const trainingAirways = {
    TRN1: ['TRV01','TRV03','TRV04','TRV02'],
    TRN2: ['TRV03','TRV01','TRV04']
  };
  function contiguous(route,legs){
    const start=route.indexOf(legs[0]);
    return start>=0&&legs.every((id,i)=>route[start+i]===id);
  }
  function loadAirway({airway,entry,exit}){
    const path=trainingAirways[airway],base=plan();
    const start=base.route.indexOf(entry);
    if(start<0||start===base.route.length-1)throw Error('A entrada precisa estar no plano antes do destino.');
    let legs,cycle;
    if(path){
      const a=path.indexOf(entry),b=path.indexOf(exit);
      if(a<0||b<0||a===b)throw Error('Selecione uma entrada e uma saída distintas na aerovia.');
      legs=path.slice(Math.min(a,b),Math.max(a,b)+1);
      if(a>b)legs.reverse();
    }else{
      const fixes=globalThis.BrAirways.segment(airway,entry,exit);
      for(const fix of fixes){
        const p=point(fix.id);
        if(!p||Math.abs(p.lat-fix.lat)>.0001||Math.abs(p.lon-fix.lon)>.0001)
          throw Error('Coordenadas divergentes ou identificação ambígua: '+fix.id);
      }
      legs=fixes.map(fix=>fix.id);
      cycle=globalThis.BrAirways.cycle();
    }
    if((base.airways||[]).some(segment=>segment.name===airway&&segment.entry===entry&&segment.exit===exit))throw Error('Esse segmento já está carregado.');
    if(base.parallelOffset)throw Error('Cancele o Parallel Offset antes de modificar este segmento.');
    const next=base.route.indexOf(exit);
    if(next>=0&&next<=start)throw Error('A saída escolhida já precede a entrada no plano.');
    const original=next<0?[]:base.route.slice(start+1,next+1);
    if(original.some((id,i)=>!legs.includes(id)||i>0&&legs.indexOf(id)<=legs.indexOf(original[i-1])))throw Error('Há pernas intermediárias incompatíveis com a aerovia selecionada.');
    const inserted=legs.slice(1).filter(id=>!original.includes(id));
    if(inserted.some(id=>base.route.includes(id)))throw Error('O segmento duplicaria um waypoint no plano.');
    const draft=begin(legs.length-1-original.length);
    draft.route.splice(start+1,original.length,...legs.slice(1));
    draft.airways=[...(draft.airways||[]),{name:airway,entry,exit,legs,inserted,...(cycle?{cycle}:{})}];
    selected=exit;setStatus(airway+' em MOD.');
  }
  function removeAirway({airway,entry,exit}){
    const base=plan(),segment=(base.airways||[]).find(item=>item.name===airway&&item.entry===entry&&item.exit===exit);
    if(!segment)throw Error('Selecione uma aerovia carregada.');
    const draft=begin();draft.airways=draft.airways.filter(item=>!(item.name===airway&&item.entry===entry&&item.exit===exit));
    const removable=new Set(segment.inserted.filter(id=>!draft.airways.some(item=>item.legs.includes(id))));
    draft.route=draft.route.filter(id=>!removable.has(id));
    if(removable.has(draft.leg)||removable.has(draft.direct)){draft.direct=null;draft.leg=draft.route[draft.route.indexOf(entry)+1];draft.navEdited=true;draft.directStop=false;}
    selected=entry;sanitize(draft);setStatus('Remoção da aerovia em MOD.');
  }
  const planned={route:['SBBR','TRV01','TRV02','SBGO'],direct:null,leg:'TRV01',constraints:{},holds:{},proc:{}};
  const feetPerNm=6076.1155;
  const mapRanges=[250/feetPerNm,500/feetPerNm,750/feetPerNm,1000/feetPerNm,1500/feetPerNm,2500/feetPerNm,.5,.75,1,1.5,2,3,5,7.5,10,15,20,25,35,40,50,75,100,150,200,250,350,500,750,1000,1500];
  const nearestRange=value=>mapRanges.reduce((a,b)=>Math.abs(a-value)<=Math.abs(b-value)?a:b);
  const rangeText=nm=>nm<.5?Math.round(nm*feetPerNm)+' FT':nm+' NM';
  let rangeNm=1.5,basemap='Topo',headingRing=false,detail=100,vsdInset=false;
  let active=structuredClone(planned),mod=null,undo=[],selected='TRV01',orientation='Heading Up';
  let position=geo(runway.x,runway.y),distanceFlown=0,simTime=0,groundspeed=0,trackTrue=runway.trueHeading;
  let activeLayer={waypoints:true,terrain:false,traffic:false,weather:false},mapCenter='Aeronave',mapHost=null;
  let currentApp='Map',flightTab='Route',procedureTab='Departure',status='',directGroup='Flight Plan',directAnchor='ENROUTE',resumeWaypoint='',previewOnly=false;
  const drafts={};
  function coordinatesAvailable(lat,lon){
    return Number.isFinite(lat)&&Math.abs(lat)<=90&&Number.isFinite(lon)&&Math.abs(lon)<=180;
  }
  const navigable=w=>!!w&&!w.discontinuity&&Number.isFinite(w.x)&&Number.isFinite(w.y);
  function airportPoint(airport){
    if(!airport||!coordinatesAvailable(airport.lat,airport.lon))return null;
    return {id:airport.id,name:airport.name,type:'Airport',national:true,city:airport.city||'',
      elevationFt:Number.isFinite(airport.elev_ft)?airport.elev_ft:null,...local(airport.lat,airport.lon)};
  }
  function databasePoint(id){
    const fix=globalThis.BrNav?.fix?.(id);
    if(!fix||!coordinatesAvailable(fix.lat,fix.lon))return null;
    return {id:fix.id,name:[fix.name||fix.id,fix.type||'',fix.source||''].filter(Boolean).join(' · '),type:'Navigation fix',national:true,navFix:true,region:fix.region||'',cycle:fix.cycle||'',...local(fix.lat,fix.lon)};
  }
  function point(id){
    if(!id)return null;
    const existing=detachedRoute?.waypoints.find(w=>w.id===id)||points.find(w=>w.id===id);
    if(existing)return existing;
    const record=globalThis.BrNav?.airport(id);
    if(!record){
      const fix=databasePoint(id);if(fix)points.push(fix);return fix;
    }
    if(record.id!==id){
      const registered=points.find(w=>w.id===record.id);
      if(registered)return registered;
    }
    const airport=airportPoint(record);
    if(airport)points.push(airport);
    return airport;
  }
  let nearCache=null;
  function nearestAirports(center,limit=30){
    if(!center||!coordinatesAvailable(center.lat,center.lon))return [];
    const service=globalThis.BrNav;
    if(!service?.nearest)return [];
    const key=[center.lat.toFixed(2),center.lon.toFixed(2),limit].join('|');
    if(key===nearCache?.key)return nearCache.results;
    const results=service.nearest(center.lat,center.lon,limit).map(airportPoint).filter(Boolean);
    if(results.length)nearCache={key,results};
    return results;
  }
  let searchCache=null;
  function searchWaypoints(query='',limit=30){
    const q=query.trim().toUpperCase(),service=globalThis.BrNav;
    const localResults=visiblePoints().filter(w=>!w.discontinuity&&(!q||w.id.includes(q)||(w.offsetLabel||'').toUpperCase().includes(q)||(w.name||'').toUpperCase().includes(q)));
    const items=new Map(localResults.map(w=>[w.id,w]));
    if(service){
      if(searchCache?.service!==service||searchCache.q!==q||searchCache.limit!==limit)
        searchCache={service,q,limit,results:service.search(q,limit).map(airportPoint).filter(Boolean)};
      for(const w of searchCache.results)if(!items.has(w.id))items.set(w.id,w);
      if(q)for(const match of service.searchFixes?.(q,limit)||[]){
        if(items.has(match.id))continue;
        const fix=databasePoint(match.id);if(fix)items.set(fix.id,fix);
      }
    }
    const exact=items.has(q)?q:service?.airport(q)?.id;
    return [...items.values()].sort((a,b)=>Number(b.id===exact)-Number(a.id===exact)).slice(0,limit);
  }
  const app=()=>window.Studio;
  const esc=v=>String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
  let detachedRoute=null;
  const plan=()=>detachedRoute||mod||active;
  const calculatedPoints=()=>detachedRoute?.waypoints||points;
  let detachedKey='';
  const generatedId=(prefix,serial)=>prefix+detachedKey+String(serial).padStart(detachedKey?2:4,'0');
  const listopt=(items,v)=>items.map(i=>'<option '+(i===v?'selected':'')+'>'+esc(i)+'</option>').join('');
  const cmd=(text,key,cls='',off=false)=>'<button data-f="'+key+'" class="'+cls+'" '+(off?'disabled':'')+'>'+text+'</button>';
  const row=(items)=>'<div class="cmdrow">'+items+'</div>';
  const wrap=(name,body)=>'<section class="sbox"><h3>'+name+'</h3>'+body+'</section>';
  const planSize=p=>(p?.route?.length||0)+Math.max(0,(p?.alternate?.route?.length||0)-1);
  function checkPlanCapacity(candidate,previous=null,additional=0){
    if(planSize(candidate)+additional>Math.max(100,planSize(previous)))
      throw Error('Flight plan is full. Remove unnecessary waypoints.');
  }
  let modEditedAt=0,originTouched=false;
  function begin(additional=0){
    const previous=plan();
    checkPlanCapacity(previous,previous,additional);
    if(detachedRoute)return detachedRoute;
    originTouched=true;undo.push(structuredClone(previous));mod=structuredClone(previous);modEditedAt=Date.now();return mod;
  }
  function undoChange(){
    if(!undo.length)return;
    mod=undo.pop();modEditedAt=Date.now();setStatus('Última edição desfeita.');
  }
  function setStatus(msg){status=msg}
  function sanitize(p){
    if(p.alternate && p.alternate.route?.[0]!==p.route.at(-1))delete p.alternate;
    if(p.airportRunways){
      for(const [role,id] of [['origin',p.route[0]],['destination',p.route.at(-1)]])
        if(p.airportRunways[role]?.airport!==id)delete p.airportRunways[role];
    }
    if(p.airways)p.airways=p.airways.filter(item=>contiguous(p.route,item.legs));
    if(!p.direct){delete p.directCourse;delete p.abeamPath;}
    for(const id of Object.keys(p.headings||{}))if(!p.route.includes(id)&&p.preservedLeg?.target!==id)delete p.headings[id];
    if(p.abeamPath&&!p.abeamPath.every(id=>p.route.includes(id)))delete p.abeamPath;
    if(!p.finished&&!p.route.includes(p.leg)&&!p.direct&&p.preservedLeg?.target!==p.leg) p.leg=p.route[1]||null;
    for(const id of Object.keys(p.holds))if(!p.route.includes(id)&&p.preservedLeg?.target!==id)delete p.holds[id];
    for(const id of Object.keys(p.legRestrictions||{}))if(!p.route.includes(id)&&!p.parallelOffset?.anchors.includes(id))delete p.legRestrictions[id];
    for(const id of Object.keys(p.constraints))if(!p.route.includes(id)&&!p.parallelOffset?.anchors.includes(id))delete p.constraints[id];
    for(const id of Object.keys(p.flyOver||{}))if(!eligibleFlyOver(p,id)&&!p.parallelOffset?.anchors.includes(id))delete p.flyOver[id];
  }
  function routePointName(id){const w=point(id);return w?.offsetLabel||id;}
  function eligibleFlyOver(p,id){
    const i=p.route.indexOf(id);
    return i>0 && i<p.route.length-1 && !point(id)?.procedure && !point(id)?.parallelRef;
  }
  function markFlyOver(id){
    if(!eligibleFlyOver(plan(),id))throw Error('Selecione um waypoint do segmento enroute.');
    const p=begin();p.flyOver||={};if(p.flyOver[id])delete p.flyOver[id];else p.flyOver[id]=true;
  }
  // First radial intersection in route order, including intersections several legs away.
  function addAlongTrack(id,signed){
    const p=plan(),start=p.route.indexOf(id),dir=Math.sign(signed),n=Math.abs(signed),ref=point(id);
    if(start<0||!ref||!(Number.isInteger(signed)&&n>=1&&n<=999))throw Error('Informe uma distância inteira de 1 a 999 NM e selecione Before ou After.');
    let last=ref;
    for(let i=start+dir;i>=0&&i<p.route.length;i+=dir){
      const next=point(p.route[i]);if(!navigable(last)||!navigable(next))break;
      const dx=next.x-last.x,dy=next.y-last.y,len=dx*dx+dy*dy;
      if(!len)continue;
      const ox=last.x-ref.x,oy=last.y-ref.y,b=2*(ox*dx+oy*dy),c=ox*ox+oy*oy-n*n,delta=b*b-4*len*c;
      const intersections=delta<0?[]:[(-b-Math.sqrt(delta))/(2*len),(-b+Math.sqrt(delta))/(2*len)].filter(t=>t>1e-8&&t<=1+1e-8).sort((a,b)=>a-b);
      if(intersections.length){
        const t=intersections[0],insert=dir>0?i:i+1,ap=p.proc.Approach;
        protectCodedSegment(p,insert);
        if(ap&&p.route[insert-1]===ap.fixes.at(-1)&&p.route[insert]===ap.airport)throw Error('Offset não permitido entre FAF e MAP.');
        if(Math.abs(t-1)<1e-7)throw Error('A distância coincide com um waypoint já existente.');
        const name=id+(dir<0?'−':'+')+n;
        let serial=1;while(point(generatedId('AT',serial)))serial++;
        const newId=generatedId('AT',serial);
        const location=geo(last.x+t*dx,last.y+t*dy);
        const draft=begin(1);calculatedPoints().push({...location,id:newId,type:'Along Track Offset',calculated:true,offsetRef:id,offsetNm:signed,offsetLabel:name});
        draft.route.splice(insert,0,newId);selected=newId;setStatus(name+' em MOD.');return;
      }
      last=next;
    }
    throw Error('O raio informado não cruza o plano de voo neste sentido.');
  }
  function cancelParallel(p){
    const segment=p.parallelOffset;if(!segment)return;
    const ids=new Set(segment.ids);
    p.route=p.route.filter(id=>!ids.has(id));
    const base=segment.anchors;
    for(let i=base.length-2;i>0;i--){
      if(p.route.includes(base[i]))continue;
      const at=p.route.indexOf(base[i+1]);if(at>=0)p.route.splice(at,0,base[i]);
    }
    if(ids.has(p.leg)){p.leg=base[1];p.navEdited=true;}
    if(ids.has(p.direct)){p.direct=null;p.directStop=false;}
    delete p.parallelOffset;sanitize(p);
  }
  function parallelGeometry(value){
    const original=structuredClone(plan());cancelParallel(original);
    const route=original.route,nm=Number(value.distance),angle=Number(value.angle);
    if(!Number.isFinite(nm)||nm<1||nm>50||!['Left','Right'].includes(value.side))throw Error('Selecione 1 a 50 NM, à esquerda ou à direita.');
    if(!Number.isFinite(angle)||angle<=0||angle>90)throw Error('Para a geometria do painel, informe um ângulo de interceptação maior que 0° e até 90°.');
    const present=value.start==='P.POS';
    const lo=present?Math.max(0,route.indexOf(original.leg)-1):route.indexOf(value.start),hi=route.indexOf(value.end);
    if(lo<0||hi<=lo)throw Error('End Offset Before deve seguir Start At no plano.');
    const ids=route.slice(lo,hi+1),base=ids.map(point);
    if(present)base[0]=position;
    if(base.some(w=>!navigable(w)||w.coded)||ids.some(id=>original.holds[id]))throw Error('Selecione uma sequência contínua sem espera.');
    const delta=value.side==='Right'?nm:-nm,dirs=[];
    for(let i=1;i<base.length;i++){
      const dx=base[i].x-base[i-1].x,dy=base[i].y-base[i-1].y,length=Math.hypot(dx,dy);
      if(length<1e-6)throw Error('Trecho sem comprimento definido.');
      dirs.push({x:dx/length,y:dy/length});
    }
    const generated=[],intercept=nm/Math.tan(angle*rad);
    const offset=(p,v,along)=>geo(p.x-v.y*delta+v.x*along,p.y+v.x*delta+v.y*along);
    generated.push(offset(base[0],dirs[0],intercept));
    for(let i=1;i<base.length-1;i++){
      const incoming=dirs[i-1],outgoing=dirs[i],dot=incoming.x*outgoing.x+incoming.y*outgoing.y;
      if(dot<-.5-1e-9)throw Error('Mudança de curso maior que 120°.');
      // Intersection of the two displaced lines, including straight adjacent legs.
      generated.push(geo(base[i].x-delta*(incoming.y+outgoing.y)/(1+dot),base[i].y+delta*(incoming.x+outgoing.x)/(1+dot)));
    }
    generated.push(offset(base.at(-1),dirs.at(-1),-intercept));
    if(dirs.some((v,i)=>(generated[i+1].x-generated[i].x)*v.x+(generated[i+1].y-generated[i].y)*v.y<.001))
      throw Error('Os segmentos de offset se sobrepõem. Reduza a distância ou aumente o trecho.');
    return {route,ids,lo,hi,base,generated,present,nm,angle};
  }
  function addParallel(value){
    const {route,ids,lo,hi,generated,present,nm,angle}=parallelGeometry(value);
    checkPlanCapacity({route,alternate:plan().alternate},plan(),2);
    const draft=begin();cancelParallel(draft);
    const generatedIds=[];
    for(let i=0;i<generated.length;i++){
      let serial=1;while(point(generatedId('PO',serial)))serial++;
      const id=generatedId('PO',serial),ref=ids[i],offsetLabel=ref+'-p';
      calculatedPoints().push({...generated[i],id,parallelRef:ref,offsetLabel,calculated:true,type:'Parallel Offset'});generatedIds.push(id);
    }
    draft.route.splice(lo+1,hi-lo-1,...generatedIds);
    draft.parallelOffset={anchors:ids,ids:generatedIds,start:value.start,end:value.end,distance:nm,angle,side:value.side};
    const legIdx=ids.indexOf(draft.leg);
    if(present||legIdx>0){draft.leg=generatedIds[Math.max(0,legIdx-1)];draft.direct=null;draft.finished=false;draft.navEdited=true;}
    selected=generatedIds[0];setStatus('Parallel Offset em MOD.');
  }
  function purgeOffsetPoints(){
    const inPlans=new Set([active,mod,...undo].filter(Boolean).flatMap(p=>[...p.route,...(p.parallelOffset?.anchors||[]),p.direct,p.leg]));
    for(let i=points.length-1;i>=0;i--)if((points[i].offsetRef||points[i].parallelRef||points[i].abeamOf||points[i].headingLeg||points[i].graphicalTemporary||points[i].coded)&&!inPlans.has(points[i].id))points.splice(i,1);
    if(!point(selected))selected=(plan().leg||plan().route[0]);
  }
  function retainCurrentGuidance(next){
    const id=active.direct||active.leg, idx=active.route.indexOf(id);
    const from=active.preservedLeg && active.preservedLeg.target===id?active.preservedLeg.from:
      (!active.direct&&idx>0&&navigable(point(active.route[idx-1]))?point(active.route[idx-1]):navigation.from);
    Object.assign(next,{leg:active.leg,direct:active.direct,finished:active.finished,directStop:active.directStop,
      approachMode:active.approachMode,vectors:active.vectors});
    if(id&&navigable(from))next.preservedLeg={target:id,national:nationalRoute(),from:{x:from.x,y:from.y,lat:from.lat,lon:from.lon}};
    else delete next.preservedLeg;
    if(active.directCourse!=null)next.directCourse=active.directCourse;
    if(id&&active.holds[id])next.holds[id]=structuredClone(active.holds[id]);
    if(id&&Number.isInteger(active.headings?.[id]))next.headings[id]=active.headings[id];
    delete next.navEdited;
  }
  function execute(){
    if(!mod)return;
    graphicalEdit=null;const base=undo[0];
    if(mod.preserveActiveGuidance&&!mod.navEdited){retainCurrentGuidance(mod);delete mod.preserveActiveGuidance;}
    else if(!mod.navEdited&&base&&(base.leg!==active.leg||base.direct!==active.direct)){
      mod.leg=active.leg;mod.direct=active.direct;mod.finished=active.finished;mod.directStop=active.directStop;
    }
    if(mod.navEdited){clearNavigation();delete mod.preservedLeg;delete mod.preserveActiveGuidance;}
    else if(navigation.holding&&!mod.holds[navigation.holding.fix])navigation.holding.exitPending=true;
    delete mod.navEdited;sanitize(mod);
    if(!mod.direct&&point(mod.leg)?.discontinuity)mod.finished='DISCON';
    active=mod;mod=null;undo=[];setStatus("Modificação executada.");
  }
  function abeamCrossings(id,course){
    const p=plan(),end=point(id),endIndex=p.route.indexOf(id);
    const startIndex=Math.max(1,p.route.indexOf(p.direct||p.leg));
    if(!end||endIndex<=startIndex||dist(position,end)<.01)return [];
    const heading=course==null?bearing(position,end):course-21;
    const ux=Math.sin(heading*rad),uy=-Math.cos(heading*rad);
    const along=w=>(w.x-end.x)*ux+(w.y-end.y)*uy,first=along(position);
    let last=first;
    return p.route.slice(startIndex,endIndex).flatMap(ident=>{
      const w=point(ident),d=along(w);
      if(w.abeamOf||d<=last+.01||d>=-.01)return [];
      last=d;
      return [{ref:w.id,...geo(end.x+ux*d,end.y+uy*d)}];
    });
  }
  function stageDirect(id,anchor='DISCON',course=null,withAbeam=false){
    if(!navigable(point(id)))throw Error('Selecione um fixo com posição para o Direct-To.');
    if(course!==null&&(!Number.isInteger(course)||course<0||course>=360))throw Error('Selecione um curso magnético entre 000 e 359°.');
    if(withAbeam&&plan().parallelOffset)throw Error('Cancele o Parallel Offset antes de adicionar cruzamentos abeam.');
    const old=plan();
    if(anchor!=='DISCON'&&anchor!=='DEST'&&!old.route.includes(id))protectCodedSegment(old,old.route.indexOf(anchor));
    if(withAbeam&&old.route.slice(Math.max(0,old.route.indexOf(old.leg)),old.route.indexOf(id)+1).some(w=>point(w)?.coded))
      throw Error('Selecione um trecho enroute para cruzamentos abeam.');
    const crosses=withAbeam?abeamCrossings(id,course):[];
    if(withAbeam&&!crosses.length)throw Error('A trajetória selecionada não cruza waypoints intermediários.');
    const capacityPreview=structuredClone(old);cancelParallel(capacityPreview);
    const replacing=anchor==='DEST'?((capacityPreview.proc.Arrival?.fixes.length||0)+(capacityPreview.proc.Approach?.fixes.length||0)):0;
    checkPlanCapacity(capacityPreview,old,crosses.length+Number(anchor!=='DISCON'&&anchor!=='DEST'&&!capacityPreview.route.includes(id))-replacing);
    const p=begin();cancelParallel(p);
    delete p.abeamPath;delete p.directCourse;
    p.leg=id;p.direct=id;p.directStop=anchor==='DISCON';p.vectors=false;p.finished=false;p.navEdited=true;
    if(course!==null)p.directCourse=course;
    if(anchor==='DEST'){
      const obsolete=new Set([...(p.proc.Arrival?.fixes||[]),...(p.proc.Approach?.fixes||[])]);
      delete p.proc.Arrival;delete p.proc.Approach;delete p.approachMode;
      p.route=p.route.slice(0,-1).filter(w=>!obsolete.has(w));p.route.push(id);sanitize(p);
    }else if(anchor!=='DISCON'&&!p.route.includes(id)){const idx=p.route.indexOf(anchor);if(idx>=0)p.route.splice(idx,0,id);}
    if(crosses.length){
      const ids=[];let serial=0;
      for(const cross of crosses){
        let name;
        do{name=cross.ref.slice(0,3)+String(++serial).padStart(2,'0');}while(point(name));
        points.push({id:name,type:'Abeam Crossing',calculated:true,abeamOf:cross.ref,...geo(cross.x,cross.y)});
        ids.push(name);
      }
      p.route.splice(p.route.indexOf(id),0,...ids);
      p.abeamPath=[...ids,id];p.leg=ids[0];p.direct=ids[0];
    }
    setStatus('Direct-To '+id+' carregado em MOD.');
  }
  function stageHeadingLeg(id,heading){
    if(!Number.isInteger(heading)||heading<0||heading>359)throw Error('Selecione um rumo entre 000 e 359°.');
    const p=plan(),i=p.route.indexOf(id),next=p.route[i+1];
    if(Object.hasOwn(p.headings||{},id)){
      const draft=begin();draft.headings[id]=heading;selected=id;return;
    }
    if(i<1||!next)throw Error('Selecione uma perna intermediária do plano.');
    const current=point(id),following=point(next);
    const afterType=current?.legType,beforeType=following?.legType;
    if(current.coded||following.coded||p.holds[id]||p.holds[next]||current.headingLeg||following.headingLeg||['CI','PI','RF','FI','VM'].includes(afterType)||['AF','RF','PI','VM'].includes(beforeType))throw Error('O plano não admite uma Heading Leg nessa posição.');
    const permittedProcedure=id===p.proc.Departure?.fixes[0]||
      (p.vectors&&id===p.proc.Approach?.fixes[0])||
      (id===p.proc.Arrival?.fixes.at(-1)&&next===p.route.at(-1));
    if(current.procedure&&!permittedProcedure)throw Error('Selecione uma perna enroute ou uma posição de procedimento compatível.');
    if(p.parallelOffset)throw Error('Cancele o Parallel Offset antes de inserir a Heading Leg.');
    let serial=1,ident;
    do{ident=generatedId('HD',serial++);}while(point(ident));
    const draft=begin(1);
    // MANSEQ has no termination fix. Its map label sits at the preceding fix.
    calculatedPoints().push({id:ident,headingLeg:true,type:'Heading Leg',calculated:true,offsetLabel:'MANSEQ',...geo(current.x,current.y)});
    draft.headings||={};draft.headings[ident]=heading;draft.route.splice(i+1,0,ident);
    selected=ident;setStatus('MANSEQ em MOD.');
  }
  function activateLeg(id){
    if(!navigable(point(id)))throw Error('Retome o plano em um fixo com posição após a descontinuidade.');
    const p=begin();p.leg=id;p.direct=null;p.navEdited=true;p.finished=false;p.vectors=false;p.directStop=false;
    if(point(id)?.missed)p.approachMode='MISSED';
    setStatus("Perna selecionada em MOD.");
  }
  function removePoint(id){
    if(!plan().route.includes(id)||id===plan().route[0]||id===plan().route.at(-1)){setStatus("Selecione um ponto intermediário.");return}
    if(point(id)?.coded)throw Error('Remova o procedimento pelo menu PROC para editar estas pernas.');
    const p=begin();if(p.parallelOffset?.anchors.includes(id)||p.parallelOffset?.ids.includes(id))cancelParallel(p);p.route=p.route.filter(w=>w!==id);if(p.direct===id)p.direct=null;
    for(const [key,proc] of Object.entries(p.proc))if(proc.fixes.includes(id))delete p.proc[key];
    sanitize(p);selected=p.leg;setStatus("Remoção em MOD.")
  }
  function protectCodedSegment(p,index){
    const left=p.route[index-1],right=p.route[index];
    if(approachEndsAt(p,left,right)||Object.values(p.proc).some(proc=>proc.coded&&proc.fixes.includes(left)&&proc.fixes.includes(right)))
      throw Error('Edite a transição pelo menu PROC para manter a sequência publicada.');
  }
  function insertPoint(id,side){
    if(plan().route.includes(id)){setStatus("Este ponto já integra o plano.");return}
    const i=plan().route.indexOf(selected); if(i<0){setStatus("Escolha um ponto de referência no plano.");return}
    if((side==="before"&&i===0)||(side==="after"&&i===plan().route.length-1)){setStatus("Insira o ponto entre a origem e o destino.");return}
    protectCodedSegment(plan(),i+(side==='after'?1:0));
    const p=begin(1);p.route.splice(i+(side==="after"?1:0),0,id); selected=id;setStatus("Ponto inserido em MOD.");
  }
  const kinds=['Departure','Arrival','Approach'];
  const rules={SBBR:{code:'B',runways:['11L','29R'],headings:[86.19,266.18]},SBGO:{code:'G',runways:['14','32'],headings:[120.23,300.23]}};
  const labels={Departure:['SAÍDA TREINO A','SAÍDA TREINO B'],Arrival:['CHEGADA TREINO A','CHEGADA TREINO B'],Approach:['RNAV TREINO A','RNAV TREINO B','ILS TREINO']};
  const bearing=(a,b)=>(Math.atan2(b.x-a.x,a.y-b.y)/rad+360)%360;
  const earthRadiusNm=3440.065;
  function nationalRoute(){
    if(active.preservedLeg?.target===(active.direct||active.leg)&&typeof active.preservedLeg?.national==='boolean')return active.preservedLeg.national;
    return Boolean(point(active.direct)?.national||point(active.route[0])?.national||point(active.route.at(-1))?.national||point(active.leg)?.national);
  }
  function sphericalInverse(a,b){
    const p1=a.lat*rad,p2=b.lat*rad,dl=(b.lon-a.lon)*rad;
    const h=Math.sin((p2-p1)/2)**2+Math.cos(p1)*Math.cos(p2)*Math.sin(dl/2)**2;
    return {distance:2*earthRadiusNm*Math.asin(Math.sqrt(Math.min(1,h))),
      bearing:(Math.atan2(Math.sin(dl)*Math.cos(p2),Math.cos(p1)*Math.sin(p2)-Math.sin(p1)*Math.cos(p2)*Math.cos(dl))/rad+360)%360};
  }
  function courseDistance(a,b){
    if(a&&b&&coordinatesAvailable(a.lat,a.lon)&&coordinatesAvailable(b.lat,b.lon)&&(a.national||b.national||nationalRoute()))
      return {...sphericalInverse(a,b),trueCourse:true};
    return {distance:dist(a,b),bearing:bearing(a,b),trueCourse:false};
  }
  function sphericalStep(origin,heading,distance){
    const lat=origin.lat*rad,angle=heading*rad,delta=distance/earthRadiusNm;
    const next=Math.asin(Math.max(-1,Math.min(1,Math.sin(lat)*Math.cos(delta)+Math.cos(lat)*Math.sin(delta)*Math.cos(angle))));
    const longitude=origin.lon+Math.atan2(Math.sin(angle)*Math.sin(delta)*Math.cos(lat),Math.cos(delta)-Math.sin(lat)*Math.sin(next))/rad;
    return local(next/rad,(longitude+540)%360-180);
  }
  function nationalTracking(source,to,here){
    const path=sphericalInverse(source,to);
    if(path.distance<.01)return {course:sphericalInverse(here,to).bearing,cross:0};
    const relative=sphericalInverse(source,here),angle=(relative.bearing-path.bearing)*rad,delta=relative.distance/earthRadiusNm;
    const along=earthRadiusNm*Math.atan2(Math.sin(delta)*Math.cos(angle),Math.cos(delta));
    const foot=sphericalStep(source,path.bearing,Math.min(along,path.distance-.001));
    const cross=earthRadiusNm*Math.asin(Math.max(-1,Math.min(1,Math.sin(delta)*Math.sin(angle))));
    return {course:sphericalInverse(foot,to).bearing,cross};
  }
  const visiblePoints=()=>points.filter(p=>!p.legacy||active.route.includes(p.id)||mod?.route.includes(p.id));
  const fromCourse=(p,degrees,nm)=>geo(p.x+Math.sin(degrees*rad)*nm,p.y-Math.cos(degrees*rad)*nm);
  const navigation={from:geo(runway.x,runway.y),suspended:false,passed:false,obsMag:null,holding:null};
  const thresholdData={
    SBBR:[runway,{...local(-(15+51/60+42.26/3600),-(47+53/60+56.94/3600)),trueHeading:266.18,elevationFt:3480}],
    SBGO:[{...local(-(16+37/60+38.02/3600),-(49+13/60+46.16/3600)),trueHeading:120.23,elevationFt:2447},
          {...local(-(16+38/60+15.46/3600),-(49+12/60+39.52/3600)),trueHeading:300.23,elevationFt:2453}]
  };
  function clearNavigation(){navigation.from={...position};navigation.suspended=false;navigation.passed=false;navigation.obsMag=null;navigation.holding=null;}
  function threshold(proc){if(!proc||proc.coded)return null;const value=thresholdData[proc.airport]?.[proc.run||0];return value?{...value,airport:proc.airport,id:proc.runway,lengthM:proc.airport==='SBGO'?2286:3200,widthM:45}:null;}
  const chartCategory={Departure:'SID',Arrival:'STAR',Approach:'IAC'};
  const cachedRunways=new Map();
  function airportRunways(airport){
    if(!airport)return [];
    const record=globalThis.BrNav?.airport(airport);
    airport=record?.id||airport;
    if(record&&cachedRunways.has(airport))return cachedRunways.get(airport);
    const localEnds=(rules[airport]?.runways||[]).map((id,run)=>({...threshold({airport,run,runway:id}),magneticVariation:-21,physicalOnly:false}));
    const ends=new Map(localEnds.map(r=>[r.id,r]));
    for(const r of record?.runways||[]){
      for(const [end,other] of [[r.low,r.high],[r.high,r.low]]){
        if(!end?.ident)continue;
        const prior=ends.get(end.ident)||{};
        const position=coordinatesAvailable(end.latitude,end.longitude)?local(end.latitude,end.longitude):{};
        ends.set(end.ident,{...position,airport,id:end.ident,opposite:other?.ident||null,source:'national',
          lengthM:r.lengthM??null,widthM:r.widthM??null,trueHeading:end.headingTrue??null,
          elevationFt:end.elevationFt??null,surface:r.surface??null,displacedThresholdM:end.displacedThresholdM??null,...prior,physicalOnly:!Object.keys(prior).length});
      }
    }
    const values=[...ends.values()];
    if(record)cachedRunways.set(airport,values);
    return values;
  }
  function selectedRunway(role){
    const departure=role==='origin',airport=departure?active.route[0]:active.route.at(-1);
    const proc=departure?active.proc.Departure:active.proc.Approach||active.proc.Arrival;
    const selected=active.airportRunways?.[role];
    const perf=globalThis.PrimePages?.state?.plans?.Active?.[departure?'takeoff':'landing'];
    const ends=airportRunways(airport);
    return ends.find(r=>selected?.airport===airport&&r.id===selected.id)
      ||ends.find(r=>proc?.airport===airport&&r.id===proc.runway)
      ||ends.find(r=>perf?.airport===airport&&r.id===perf.id)||ends[0]||null;
  }
  function departureRunway(){
    return selectedRunway('origin')||point(active.route[0])||runway;
  }
  function stageRunway(role,airport,id){
    if(!['origin','destination'].includes(role))throw Error('Selecione origem ou destino.');
    const current=plan(),endpoint=role==='origin'?current.route[0]:current.route.at(-1);
    if(endpoint!==airport)throw Error('A cabeceira precisa pertencer ao aeroporto de '+(role==='origin'?'origem.':'destino.'));
    if(!airportRunways(airport).some(r=>r.id===id))throw Error('Cabeceira indisponível neste aeródromo.');
    const linked=role==='origin'?[current.proc.Departure]:[current.proc.Arrival,current.proc.Approach];
    if(linked.some(proc=>proc&&proc.airport===airport&&proc.runway&&proc.runway!==id))throw Error('Remova o procedimento da outra cabeceira antes de trocar a pista.');
    const next=begin();
    next.airportRunways={...next.airportRunways,[role]:{airport,id}};
    setStatus('RWY '+id+' em MOD.');
  }
  function approachEndsAt(p,from,to){
    const ap=p.proc.Approach;
    return !!ap?.coded&&from===ap.fixes.at(-1)&&to===ap.airport;
  }
  function referenceTarget(){
    if(active.finished||(!active.direct&&Object.hasOwn(active.headings||{},active.leg)))return null;
    const id=active.direct||active.leg,proc=active.proc.Approach,thr=threshold(proc);
    if(!active.direct&&id===proc?.airport&&active.approachMode&&thr)return {...thr,id};
    const fix=point(id);return navigable(fix)?fix:null;
  }
  function holdPattern(id,settings){
    const fix=point(id),course=(settings.course-21)*rad,sign=settings.turn==='Left'?-1:1;
    const fx=Math.sin(course),fy=-Math.cos(course),rx=sign*Math.cos(course),ry=sign*Math.sin(course);
    const speed=Math.max(80,groundspeed||180),radius=Math.min(2.3,speed/110),leg=settings.legType==='Distance'?settings.distance:speed*(settings.seconds||60)/3600;
    const nodes=[],node=(right,forward,phase)=>nodes.push({...geo(fix.x+right*rx+forward*fx,fix.y+right*ry+forward*fy),id,phase});
    for(let i=1;i<=6;i++){const a=Math.PI*i/6;node(radius*(1-Math.cos(a)),radius*Math.sin(a),'Curva de afastamento');}
    node(2*radius,-leg,'Afastamento');
    for(let i=1;i<=6;i++){const a=Math.PI*i/6;node(radius*(1+Math.cos(a)),-leg-radius*Math.sin(a),'Curva de aproximação');}
    node(0,0,'Aproximação do fixo');return {fix:id,nodes,index:0,laps:0,exitPending:false};
  }
  function navigationOptions(){
    return wrap('Sequenciamento','<p class="stripline" data-nav-state></p>'+row(cmd('Suspend sequencing','sequenceToggle')+cmd('Exit Hold','exitHold'))+'<div class="formrow"><label>OBS Course · °M<input id="obs-course" type="number" min="0" max="359" value="'+Math.round(navigation.obsMag??0)+'"></label>'+cmd('Set OBS','setObs')+cmd('Cancel OBS','cancelObs')+'</div>');
  }
  function updateNavigationControls(){
    const label=mapHost?.querySelector('[data-nav-state]');if(!label)return;
    const loop=navigation.holding,disabled=!referenceTarget()||!!loop,btn=name=>mapHost.querySelector('[data-f="'+name+'"]');
    const message=loop?'HOLD '+loop.fix+' · '+loop.nodes[loop.index].phase+' · voltas '+loop.laps:navigation.obsMag!==null?'OBS · '+navigation.obsMag+'°M':navigation.suspended?'SUSP · perna mantida':active.finished==='DISCON'?'DISCON':active.finished==='ARRIVED'?'Destino atingido':'LEG · sequenciamento automático';
    if(label.textContent!==message)label.textContent=message;
    const pause=btn('sequenceToggle'),exit=btn('exitHold');pause.disabled=disabled;pause.textContent=navigation.suspended?'Resume sequencing':'Suspend sequencing';exit.hidden=!loop;exit.textContent=loop?.exitPending?'Cancelar saída':'Exit Hold';btn('setObs').disabled=disabled;btn('cancelObs').hidden=navigation.obsMag===null;
  }
  function setObsCourse(course){
    if(!Number.isInteger(course)||course<0||course>=360||!referenceTarget()||navigation.holding)return false;
    navigation.obsMag=course;navigation.suspended=true;navigation.passed=false;notify('navigation');return true;
  }
  function resumeNavigation(){const crossed=navigation.passed;navigation.passed=false;navigation.suspended=false;navigation.obsMag=null;if(crossed)sequence();}
  function setSuspended(value){
    if(typeof value!=='boolean'||!referenceTarget()||navigation.holding)return false;
    if(value!==navigation.suspended){if(value){navigation.suspended=true;navigation.passed=false;}else resumeNavigation();notify('navigation');}
    return navigation.suspended;
  }
  function navigationGuidance(){
    const t=target(),proc=active.proc.Approach,thr=threshold(proc),idx=active.route.lastIndexOf(active.direct||active.leg);
    const nextId=idx>=0?active.route[idx+1]:null;
    const next=nextId&&proc?.airport===nextId&&thr?thr:point(nextId);
    const following=navigable(next)&&!approachEndsAt(active,t?.id,nextId)?next:null;
    const previous=!active.direct&&idx>0?point(active.route[idx-1]):null;
    const source=active.preservedLeg?.target===t?.id&&active.preservedLeg?active.preservedLeg.from:navigable(previous)?previous:navigation.from;
    const obs=navigation.obsMag!==null,holding=!!navigation.holding;
    const manualHeading=!active.direct?active.headings?.[active.leg]:null;
    const desired=obs?(navigation.obsMag-21+360)%360:Number.isInteger(manualHeading)?(manualHeading-21+360)%360:active.direct&&Number.isInteger(active.directCourse)?(active.directCourse-21+360)%360:t?bearing(!holding&&source&&dist(source,t)>.01?source:position,t):null;
    const across=(p,anchor,c)=>(p.x-anchor.x)*Math.cos(c*rad)+(p.y-anchor.y)*Math.sin(c*rad);
    const guidance={desiredTrackTrue:desired,nextTrackTrue:t&&following?bearing(t,following):null,crossTrackNm:t&&!holding&&desired!==null?across(position,t,desired):0,approach:null,vnav:null};
    if(t&&source&&!thr&&!holding&&!obs&&!Number.isInteger(manualHeading)&&!Number.isInteger(active.directCourse)&&nationalRoute()){
      const tracking=nationalTracking(source,t,position);
      guidance.desiredTrackTrue=tracking.course;guidance.crossTrackNm=tracking.cross;
      guidance.nextTrackTrue=following?courseDistance(t,following).bearing:null;
    }
    if(thr&&proc){const c=thr.trueHeading,dx=position.x-thr.x,dy=position.y-thr.y;
      const along=-(dx*Math.sin(c*rad)-dy*Math.cos(c*rad)),cross=across(position,thr,c);
      const enabled=!!active.approachMode&&!active.finished&&!holding&&!obs;
      const ils=proc.variant===2, onFinal=active.vectors||active.leg===proc.fixes.at(-1)||active.leg===proc.airport;
      guidance.approach={type:ils?'ILS':'RNAV',active:enabled,interceptable:enabled&&onFinal&&along>=0&&along<=18&&Math.abs(cross)<2,
        lateral:ils?'LOC':'FMS',vertical:ils?'GS':'GP',courseTrue:c,crossTrackNm:cross,alongTrackNm:along,
        targetAltitudeFt:thr.elevationFt+50+Math.max(0,along)*6076.12*Math.tan(3*rad),thresholdElevationFt:thr.elevationFt,threshold:{...thr},runway:proc.runway};
      if(enabled&&active.approachMode==='VTF ACTIVE'&&onFinal&&!navigation.suspended){guidance.desiredTrackTrue=c;guidance.crossTrackNm=cross;}
    }
    if(t&&!holding&&!navigation.suspended){let distance=0,last=position;
      const pending=[t,...(idx>=0&&!active.directStop?active.route.slice(idx+1).map(point):[])];
      for(const q of pending){
        if(!navigable(q)||approachEndsAt(active,last.id,q.id))break;
        distance+=courseDistance(last,q).distance;const alt=active.constraints[q.id];
        if(Number.isFinite(alt)&&(!q.coded||active.legRestrictions?.[q.id]?.altType==='At')){
        const angle=Math.abs(active.legRestrictions?.[q.id]?.fpa??3);
        guidance.vnav={fix:q.id,altitudeFt:alt,distanceNm:distance,angleDeg:angle,targetAltitudeFt:alt+distance*6076.12*Math.tan(angle*rad)};break;}last=q;}
    }
    return guidance;
  }
  function makeProcedure(type,airport,variant=0,run=0,transition=0,minimum=null,mode='BARO',preview=false){
    const spec=rules[airport];if(!spec)return null;
    const apt=type==='Approach'?thresholdData[airport][run]:point(airport), dep=type==='Departure', arr=type==='Arrival';
    const sign=transition?1:-1, heading=spec.headings[run]+(dep?0:180);
    const distances=dep?[3,10,18]:arr?[34,26,19]:[15,5];
    const bends=dep?[0,sign*(15+variant*15),sign*(37+variant*9)]:arr?[sign*(48+variant*13),sign*(32+variant*11),sign*(15+variant*7)]:[sign*(17+variant*10),0];
    const letter=spec.code+(dep?'D':arr?'A':'F'), combo=variant*4+run*2+transition;
    const fixes=distances.map((distance,i)=>{
      const id=letter+combo+'0'+(i+1);
      const fix={id,type:type+' fix',procedure:true,...fromCourse(apt,heading+bends[i],distance)};
      if(preview)return fix;
      if(!point(id)) points.push(fix);
      return id;
    });
    return {airport,name:labels[type][variant],runway:spec.runways[run],transition:['TRANSIÇÃO A','TRANSIÇÃO B'][transition],variant,run,transitionIndex:transition,minimum,mode,fixes};
  }
  function draft(){
    const end=procedureTab==='Departure'?plan().route[0]:plan().route.at(-1);
    if(!drafts[procedureTab]){const existing=plan().proc[procedureTab];drafts[procedureTab]={airport:existing?.airport||((point(end)?.type==='Airport')?end:'SBBR'),variant:existing?.variant||0,run:existing?.run||0,transition:existing?.transitionIndex||0,minimum:existing?.minimum??'',mode:existing?.mode||'BARO'};}
    return drafts[procedureTab];
  }
  function chosen(){const d=draft();return makeProcedure(procedureTab,d.airport,d.variant,d.run,d.transition,d.minimum===''?null:Number(d.minimum),d.mode);}
  function removeGroup(p,type){
    const old=p.proc[type];if(!old)return;
    if(old.fixes.includes(p.direct)||old.fixes.includes(p.leg)){
      p.leg=p.route[p.route.lastIndexOf(old.fixes.at(-1))+1]||p.route.at(-1);
      p.direct=null;p.directStop=false;p.navEdited=true;
    }
    p.route=p.route.filter(id=>!old.fixes.includes(id));delete p.proc[type];
  }
  function codedAltitude(value){
    const raw=String(value??'').trim().toUpperCase();
    const feet=/^FL\d{2,3}$/.test(raw)?Number(raw.slice(2))*100:/^\d{1,5}$/.test(raw)?Number(raw):null;
    return Number.isInteger(feet)&&feet>=0&&feet<=30000?feet:null;
  }
  function applyCodedLimits(p,id,leg){
    const upper=codedAltitude(leg.alt1),other=codedAltitude(leg.alt2),desc=String(leg.altDesc||'').trim();
    const types={'':'At','@':'At','+':'At or Above','-':'At or Below','B':'Between'};
    const rest={};
    if(upper!==null&&Object.hasOwn(types,desc)&&(desc!=='B'||other!==null&&other!==upper)){
      rest.altType=types[desc];p.constraints[id]=desc==='B'?Math.max(upper,other):upper;
      if(desc==='B')rest.lower=Math.min(upper,other);
    }
    const speed=Number(leg.speedLimit),speedType=String(leg.speedDesc||'').trim();
    if(Number.isInteger(speed)&&speed>0&&speed<=999&&['','@','+','-'].includes(speedType)){
      rest.speed=speed;rest.speedType=types[speedType];
    }
    if(Object.keys(rest).length){p.legRestrictions||={};p.legRestrictions[id]=rest;}
  }
  // IDs identify occurrences, including repeated fixes within one procedure. The label remains the published ident.
  function codedId(key){
    let hash=2166136261;
    for(let i=0;i<key.length;i++)hash=Math.imul(hash^key.charCodeAt(i),16777619);
    return 'CP'+(hash>>>0).toString(36).toUpperCase();
  }
  function buildCoded(p,type,value,available,prepareMissed=false){
    if(!kinds.includes(type)||!value||!Array.isArray(value.legs)||!value.legs.length||value.legs.length>1000)
      throw Error('Selecione um procedimento com pernas codificadas.');
    const airport=String(value.airport||'').trim().toUpperCase(),role=type==='Departure'?'origin':'destination';
    if(p.route.length<2||airport!==(role==='origin'?p.route[0]:p.route.at(-1)))throw Error('O procedimento precisa pertencer ao aeroporto selecionado no plano.');
    const name=String(value.name||'').trim(),runway=String(value.runway||'').trim().toUpperCase().replace(/^RWY?\s*/,''),transition=String(value.transition||'').trim();
    if(!name||runway&&!/^(?:0[1-9]|[12]\d|3[0-6])[LRCT]?$/.test(runway))throw Error('Identificação do procedimento ou cabeceira inválida.');
    const paired=type==='Arrival'?p.proc.Approach:type==='Approach'?p.proc.Arrival:null;
    if(runway&&paired?.runway&&paired.runway!==runway)throw Error('O procedimento de chegada e a aproximação precisam usar cabeceiras compatíveis.');
    const records=structuredClone(value.legs);
    if(!records.every(l=>isRecord(l)&&typeof l.path==='string'))throw Error('Perna de procedimento inválida.');
    const firstMissed=records.findIndex(leg=>leg.missed===true);
    const missedLegs=firstMissed<0?[]:records.slice(firstMissed);
    const legs=firstMissed<0?records:records.slice(0,firstMissed);
    if(prepareMissed && legs.length && missedLegs.length){
      // Arming a missed approach does not advance beyond the MAP. The pilot selects the next leg.
      legs.push({seq:null,path:'SUSP',fix:'',lat:null,lon:null,missed:true,discontinuity:true},...missedLegs);
    }
    if(!legs.length)throw Error('O procedimento contém apenas pernas de aproximação perdida.');
    const fixes=[],waypoints=[],registry=new Map(available.map(w=>[w.id,w]));
    const stem=JSON.stringify([airport,type,name,runway,transition,value.cycle||'',value.source||'']);
    for(const [index,leg] of legs.entries()){
      const fix=String(leg.fix||'').trim(),path=leg.path.trim().toUpperCase();
      const geoAvailable=coordinatesAvailable(leg.lat,leg.lon);
      const discontinuity=!!(leg.discontinuity||!fix||!geoAvailable||!['IF','TF','DF'].includes(path));
      const key=JSON.stringify([stem,index,leg]),label=fix||path||'MANSEQ';
      let id=codedId(key),suffix=0;
      while(registry.has(id)&&registry.get(id).codedKey!==key)id=codedId(key+'#'+(++suffix));
      const role=String(leg.role||'').trim();
      const detail=[leg.missed?'Aproximação perdida':type,path,role&&role!=='OTHER'?role:'',leg.flyOver===true?'Fly Over':''].filter(Boolean).join(' · ');
      const name=discontinuity?'Descontinuidade · '+(path||'MANSEQ')+(fix?' · '+fix:''):detail;
      const w={id,missed:leg.missed===true,coded:true,codedKey:key,procedure:true,national:true,ident:fix,legType:path,flyOver:leg.flyOver===true,offsetLabel:discontinuity?'DISCON · '+label:label,name,
        discontinuity,type:discontinuity?'Discontinuity':'Procedure fix',...(discontinuity?{}:local(leg.lat,leg.lon))};
      fixes.push(id);waypoints.push(w);registry.set(id,w);
    }
    return {proc:{coded:true,airport,name,runway,transition,fixes,legs,missedLegs,source:String(value.source||''),
      cycle:String(value.cycle||''),effectiveDate:value.effectiveDate||null},waypoints};
  }
  function replaceCoded(p,type,prepared){
    const old=p.proc[type],oldActive=old?.fixes.includes(p.direct||p.leg);
    removeGroup(p,type);
    if(old)for(const id of old.fixes){
      delete p.constraints[id];delete p.legRestrictions?.[id];delete p.holds[id];delete p.flyOver?.[id];
    }
    if(type==='Approach'){p.approachMode=null;p.vectors=false;}
    if(!prepared)return;
    const {proc}=prepared,role=type==='Departure'?'origin':'destination';
    const after=type==='Departure'?1:type==='Arrival'&&p.proc.Approach?p.route.indexOf(p.proc.Approach.fixes[0]):p.route.length-1;
    const oldTarget=p.route[after];
    p.route.splice(after,0,...proc.fixes);p.proc[type]=proc;
    if(proc.runway)p.airportRunways={...p.airportRunways,[role]:{airport:proc.airport,id:proc.runway}};
    proc.legs.forEach((leg,i)=>applyCodedLimits(p,proc.fixes[i],leg));
    if(oldActive||(!p.direct&&!p.finished&&oldTarget===p.leg)){
      p.leg=proc.fixes[0];p.direct=null;p.directStop=false;p.navEdited=true;p.finished=false;
    }
  }
  function loadCoded(type,value){
    const prepared=buildCoded(plan(),type,value,points);
    const preview=structuredClone(plan());cancelParallel(preview);
    checkPlanCapacity(preview,plan(),prepared.proc.fixes.length-(preview.proc[type]?.fixes.length||0));
    const draft=begin();cancelParallel(draft);
    const nearOrigin=type==='Departure'&&!draft.direct&&dist(position,point(draft.route[0]))<3;
    for(const w of prepared.waypoints)if(!points.some(item=>item.id===w.id))points.push(w);
    replaceCoded(draft,type,prepared);
    if(nearOrigin){draft.leg=prepared.proc.fixes[0];draft.navEdited=true;draft.finished=false;}
    sanitize(draft);setStatus('Procedimento carregado em MOD. Confira as pernas e execute a modificação.');
  }
  function prepareMissedApproach(){
    if(mod)throw Error('Execute ou cancele a modificação pendente antes de preparar a aproximação perdida.');
    const source=active.proc.Approach;
    if(!source?.coded||!source.missedLegs?.length||source.missedPrepared)
      throw Error('A aproximação ativa não possui uma sequência de aproximação perdida disponível para preparar.');
    const start=source.fixes.length, after=active.route.indexOf(source.fixes.at(-1))+1;
    const prepared=buildCoded(active,'Approach',{...source,legs:[...source.legs,...source.missedLegs]},points,true);
    const extra=prepared.waypoints.slice(start), legs=prepared.proc.legs.slice(start);
    if(extra.length!==source.missedLegs.length+1||after===0)throw Error('A sequência de aproximação perdida está incompleta.');
    const draft=begin(extra.length), proc=draft.proc.Approach, ids=extra.map(w=>w.id);
    for(const w of extra)if(!points.some(existing=>existing.id===w.id))points.push(w);
    draft.route.splice(after,0,...ids);proc.fixes.push(...ids);proc.legs.push(...legs);proc.missedPrepared=true;
    legs.forEach((leg,i)=>applyCodedLimits(draft,ids[i],leg));
    sanitize(draft);setStatus('Aproximação perdida em MOD. No MAP, selecione uma perna com posição para retomar.');
  }
  function editCodedStandby(record,type,variant){
    if(!record||!Array.isArray(record.route)||record.route.length<2||!kinds.includes(type))throw Error('Selecione um plano standby com origem e destino.');
    const p=structuredClone(record);p.proc||={};p.constraints||={};p.holds||={};
    const available=Array.isArray(p.waypoints)?p.waypoints:[];
    const prepared=variant?buildCoded(p,type,variant,[...points,...available]):null;
    if(!prepared&&!p.proc[type])throw Error('Procedimento indisponível no plano standby.');
    replaceCoded(p,type,prepared);delete p.navEdited;
    const registry=new Map([...available,...(prepared?.waypoints||[])].map(w=>[w.id,w]));
    p.waypoints=p.route.map(id=>registry.get(id)||point(id)).filter(Boolean).map(w=>({...w}));
    return p;
  }
  function updateProc(type,proc){
    if(proc){
      const preview=structuredClone(plan());cancelParallel(preview);removeGroup(preview,type);
      if(type!=='Departure'&&preview.route.at(-1)!==proc.airport)removeGroup(preview,type==='Approach'?'Arrival':'Approach');
      checkPlanCapacity(preview,plan(),proc.fixes.length);
    }
    const p=begin();cancelParallel(p);removeGroup(p,type);
    if(proc){
      const role=type==='Departure'?'origin':'destination';
      if(p.airportRunways)delete p.airportRunways[role];
      if(type==='Departure')p.route[0]=proc.airport;
      else if(p.route.at(-1)!==proc.airport){removeGroup(p,type==='Approach'?'Arrival':'Approach');p.route[p.route.length-1]=proc.airport;}
      const before=type==='Arrival'?p.proc.Approach?.fixes[0]:null;
      const idx=type==='Departure'?1:before?p.route.indexOf(before):p.route.length-1;
      p.route.splice(idx,0,...proc.fixes);p.proc[type]=proc;
      if(type==='Departure'&&dist(position,point(p.route[0]))<3&&!p.direct){p.leg=proc.fixes[0];p.navEdited=true;p.finished=false;}
    }
    if(type==='Approach'){p.approachMode=null;p.vectors=false;}
    sanitize(p);setStatus(proc?'Procedimento carregado em MOD. Confira as pernas e selecione Execute MOD.':'Remoção do procedimento em MOD.');
  }
  function activateApproach(vectors=false){
    const procedure=plan().proc.Approach;if(!procedure)return;
    if(procedure.coded&&(vectors||!navigable(point(procedure.fixes[0]))))throw Error('Selecione uma perna com posição ou use Direct-To para retomar a aproximação.');
    const p=begin();p.finished=false;p.navEdited=true;p.vectors=vectors;p.approachMode=vectors?'VTF':'IAF';p.leg=vectors?procedure.fixes.at(-1):procedure.fixes[0];p.direct=vectors?null:p.leg;p.directStop=false;
    setStatus(vectors?'Curso de entrada do FAF selecionado em MOD. O sequenciamento aguarda a interceptação.':'Direct-To ao IAF carregado em MOD.');
  }
  function stageReturn(airportId){if(!rules[airportId])throw Error('Selecione SBBR ou SBGO na base de estudo.');const proc=makeProcedure('Approach',airportId);updateProc('Approach',proc);activateApproach();notify('plan');return structuredClone(proc);}
  const target=()=>active.vectors?null:navigation.holding?navigation.holding.nodes[navigation.holding.index]:referenceTarget();
  function pathLength(){const t=target();if(!t)return 0;let sum=courseDistance(position,t).distance;if(active.directStop&&active.direct){
      if(active.abeamPath){const i=active.abeamPath.indexOf(t.id);if(i>=0)for(let j=i+1;j<active.abeamPath.length;j++)sum+=courseDistance(point(active.abeamPath[j-1]),point(active.abeamPath[j])).distance;}
      return sum;
    }
    const idx=active.route.lastIndexOf(t.id);
    for(let n=idx+1;idx>=0&&n<active.route.length;n++){
      const from=point(active.route[n-1]),to=point(active.route[n]);
      if(!navigable(from)||!navigable(to)||approachEndsAt(active,from.id,to.id))break;
      sum+=courseDistance(from,to).distance;
    }
    return sum;}
  function sequence(){const t=target();if(!t)return false;
    if(navigation.suspended){navigation.passed=true;return false;}
    const loop=navigation.holding;
    if(loop){
      if(loop.index<loop.nodes.length-1){loop.index++;return true;}
      loop.laps++;if(!loop.exitPending){loop.index=0;return true;}navigation.holding=null;
    }else if(active.holds[t.id]){navigation.holding=holdPattern(t.id,active.holds[t.id]);return true;}
    navigation.from={...t};const idx=active.route.lastIndexOf(t.id);
    const abeamIndex=active.direct&&active.abeamPath?active.abeamPath.indexOf(t.id):-1;
    if(abeamIndex>=0&&abeamIndex<active.abeamPath.length-1){active.leg=active.abeamPath[abeamIndex+1];active.direct=active.leg;return true;}
    const stop=active.direct&&active.directStop;
    delete active.abeamPath;delete active.directCourse;
    active.direct=null;active.directStop=false;
    const detached=active.preservedLeg?.target===t.id&&idx<0;delete active.preservedLeg;
    if(stop||idx<0||idx>=active.route.length-1){active.finished=stop||detached?'DISCON':'ARRIVED';active.leg=null;return true;}
    if(approachEndsAt(active,t.id,active.route[idx+1])){active.finished='DISCON';active.leg=null;return true;}
    active.leg=active.route[idx+1];if(point(active.leg)?.discontinuity){active.finished='DISCON';return true;}
    if(active.proc.Approach?.fixes.includes(active.leg))active.approachMode=point(active.leg)?.missed?'MISSED':'ACTIVE';return true;}
  function pointSegmentDistance(p,a,b){const dx=b.x-a.x,dy=b.y-a.y;const u=Math.min(1,Math.max(0,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(a.x+u*dx-p.x,a.y+u*dy-p.y);}
  function intercept(a,b){const proc=active.proc.Approach;if(!active.vectors||!proc||proc.coded)return;const faf=point(proc.fixes.at(-1)),apt=threshold(proc)||point(proc.airport),len=dist(faf,apt),ux=(apt.x-faf.x)/len,uy=(apt.y-faf.y)/len;
    const along=(b.x-faf.x)*ux+(b.y-faf.y)*uy;const lateral=p=>(p.x-faf.x)*uy-(p.y-faf.y)*ux;
    if(along<=.2 && (Math.abs(lateral(b))<=.35||lateral(a)*lateral(b)<0)){active.vectors=false;active.approachMode='VTF ACTIVE';}}
  function advance(nm){if(!Number.isFinite(nm)||nm<=0)return;let left=nm,moved=0;
    for(let i=0;left>1e-7&&i<2000;i++){const t=target();if(!t)break;const course=courseDistance(position,t),leg=course.distance,step=Math.min(leg,left);
      if(leg>1e-7){trackTrue=course.bearing;
        position=step===leg?geo(t.x,t.y):course.trueCourse?sphericalStep(position,trackTrue,step):geo(position.x+(t.x-position.x)*step/leg,position.y+(t.y-position.y)*step/leg);}moved+=step;left-=step;if(step>=leg-1e-7){if(!sequence()){if(left>0){const c=navigationGuidance().desiredTrackTrue??trackTrue;position=fromCourse(position,c,left);trackTrue=c;moved+=left;left=0;}break;}}else break;}
    distanceFlown+=moved;simTime+=moved/180*3600;if(moved>0)groundspeed=180;setStatus(active.finished==='DISCON'?'Descontinuidade. Selecione uma perna para retomar.':moved>0?'Posição avançada no exercício.':'Sequenciamento suspenso ou rota concluída.');notify('position');}
  function updatePosition(sample){const {x,y,distance,seconds}=sample||{};if(!Number.isFinite(x)||!Number.isFinite(y))return;
    const next=geo(x,y),prev=position,travel=dist(prev,next);intercept(prev,next);
    if(travel>.00001){
      trackTrue=courseDistance(prev,next).bearing;
      let from=prev;
      for(let i=0;i<active.route.length+1;i++){
        const t=target();if(!t||pointSegmentDistance(t,from,next)>(navigation.holding ? .09 : .28))break;
        if(!sequence())break;from=t;
      }
    }
    position=next;const moved=Number.isFinite(distance)&&distance>=0?distance:travel;distanceFlown+=moved;
    if(Number.isFinite(seconds)&&seconds>0){simTime+=seconds;groundspeed=moved/seconds*3600;}
    notify('position');}
  function resetPosition(sample){if(!sample||!Number.isFinite(sample.x)||!Number.isFinite(sample.y))return;position=geo(sample.x,sample.y);clearNavigation();distanceFlown=0;simTime=0;groundspeed=0;notify('position');}
  function state(){const t=target();return {alternate:active.alternate?structuredClone(active.alternate):null,modEditedAt,canUndo:!!undo.length,nationalRoute:nationalRoute(),navGuidance:navigationGuidance(),headings:{...active.headings},navigationMode:active.finished==='DISCON'?'DISCON':!active.direct&&Object.hasOwn(active.headings||{},active.leg)?'MANSEQ':navigation.holding?'HOLD':navigation.obsMag!==null?'OBS':navigation.suspended?'SUSP':'LEG',suspended:navigation.suspended,obsCourseMag:navigation.obsMag,holdActive:navigation.holding?{fix:navigation.holding.fix,phase:navigation.holding.nodes[navigation.holding.index].phase,exitPending:navigation.holding.exitPending,laps:navigation.holding.laps}:null,route:[...active.route],airways:structuredClone(active.airways||[]),direct:active.direct,directCourse:active.direct?active.directCourse??null:null,abeamPath:active.direct?[...(active.abeamPath||[])]:[],activeLeg:active.leg,points:points.filter(p=>active.route.includes(p.id)||mod?.route.includes(p.id)||p.id===active.direct||p.id===mod?.direct||p.id===active.leg||p.id===mod?.leg||(!p.legacy&&!p.procedure&&!p.offsetRef&&!p.parallelRef&&!p.abeamOf&&!p.headingLeg)),mod,position:{...position},target:t?{...t}:null,parallelOffset:active.parallelOffset?structuredClone(active.parallelOffset):null,flyOver:{...active.flyOver},hold:active.holds,constraints:active.constraints,legRestrictions:active.legRestrictions||{},procedures:active.proc,selected,zoom:48/rangeNm,rangeNm,mapSettings:{basemap,headingRing,detail,vsdInset},orientation,mapCenter,layers:{...activeLayer},distanceFlown,simTime,groundspeed,magneticVariation:-21,remaining:pathLength(),trackTrue,airportRunways:structuredClone(active.airportRunways||{}),runway:departureRunway(),destinationRunway:destinationRunway(),finished:active.finished||null,vectors:!!active.vectors,approachMode:active.approachMode||null};}
  function notify(reason,action){updateReadouts();window.dispatchEvent(new CustomEvent('flight-change',{detail:{reason,action,state:state()}}));}
  function localPlans(){try{const list=JSON.parse(localStorage.getItem("pc12plans2")||"[]");return Array.isArray(list)?list.filter(s=>s&&typeof s.name==="string"&&Array.isArray(s.active?.route)):[];}catch{return []}}
  function persist(list){try{localStorage.setItem("pc12plans2",JSON.stringify(list));return true}catch{return false}}
  const uiById=(host,id)=>host.querySelector('#'+id);
  function controls(){
    return mod?row(cmd("Execute MOD","execute","prio")+cmd("Undo Last Edit","undo")+cmd("Delete MOD","discard")):"";
  }
  function flightList(p){
    return p.route.map((id,i)=>{
      const group=kinds.find(kind=>p.proc[kind]?.fixes.includes(id)),dest=point(id),from=i>0?point(p.route[i-1]):null;
      const geometry=navigable(from)&&navigable(dest)&&!approachEndsAt(p,from.id,id)?courseDistance(from,dest):null;
      const flags=[p.direct===id?'D→':'',p.leg===id?'TO':'',i===0?'Origin':i===p.route.length-1?'Destination':'',group||'',geometry?formatBrg(geometry.bearing)+' · '+geometry.distance.toFixed(1)+' NM':'',p.constraints[id]!==undefined?p.constraints[id]+' ft':'',p.holds[id]?'HOLD':'',p.flyOver?.[id]?'Fly Over':''];
      return '<button class="listbtn '+(id===selected?'active':'')+'" data-way="'+esc(id)+'"><span>'+((p.flyOver?.[id])?'⊙ ':'◇ ')+esc(routePointName(id))+'</span><small>'+flags.filter(Boolean).join(' · ')+'</small></button>';
    }).join('');
  }
  function renderPlan(){
    const p=plan(), available=visiblePoints().filter(w=>!w.procedure).map(x=>x.id).filter(id=>!p.route.includes(id));
    if(!p.route.includes(selected))selected=p.route[1]||p.route[0];
    const left=wrap(mod?"Modified Flight Plan":"Active Flight Plan",flightList(p,true)+controls()+(mod?'<details><summary>Comparar com Active Flight Plan</summary><p class="stripline">'+active.route.map(esc).join(" · ")+'</p></details>':''));
    let right="";
    if(flightTab==="Route")right=wrap("Waypoint Options · "+esc(selected),'<div class="formrow"><label>Waypoint<select id="insert-id">'+listopt(available)+'</select></label></div>'+row(cmd("Insert Before","before","",!available.length)+cmd("Insert After","after","",!available.length)+cmd("Remove","remove"))+row(cmd("D→ Direct-To","todirect","prio")+cmd("Activate Leg","leg","",selected===p.route[0]))+
    '<div class="formrow"><label>Altitude Constraint · ft<input id="constraint" inputmode="numeric" type="number" min="0" max="30000" step="100" value="'+(p.constraints[selected]??"")+'"></label>'+cmd("Set Altitude","vnav")+'</div>'+
    '<div class="formrow"><label>Inbound Course · °M<input id="course" type="number" min="0" max="359" value="'+(p.holds[selected]?.course??90)+'"></label><label>Turn<select id="turn">'+listopt(["Right","Left"],p.holds[selected]?.turn)+'</select></label></div>'+row(cmd("Load Hold","hold")+cmd("Remove Hold","unhold","",!p.holds[selected])));
    else if(flightTab==="Catalog"){const slots=localPlans();right=wrap("Flight Plan Catalog",'<div class="formrow"><label>Nome do plano<input id="slotname" maxlength="34" placeholder="Meu exercício"></label>'+cmd("Store Active","store")+'</div>'+slots.map((s,i)=>'<div class="fmsitem"><span>'+esc(s.name)+'</span>'+cmd("Load","slot-"+i)+'</div>').join('')+(slots.length?"":"<p>Nenhum plano salvo neste navegador.</p>"))}
    if(flightTab==='Route')right+=(globalThis.BrNav?row(cmd('Pistas e aeródromos do Brasil','brRunways')):'')+navigationOptions();
    return '<div class="tabrow">'+["Route","Catalog","User Waypoints"].map(k=>'<button data-ft="'+k+'" aria-pressed="'+(k===flightTab)+'">'+k+'</button>').join("")+cmd('PROC','goProc')+cmd('Reiniciar SBBR → SBGO','scenario')+'</div><div class="sgrid">'+left+right+'</div>'
  }
  const field=(title,id,options,value)=>'<label>'+title+'<select id="'+id+'">'+options.map(([v,name])=>'<option value="'+esc(v)+'" '+(String(v)===String(value)?'selected':'')+'>'+esc(name)+'</option>').join('')+'</select></label>';
  const coords=p=>!navigable(p)?'Sem posição navegável':Math.abs(p.lat).toFixed(4)+'° '+(p.lat<0?'S':'N')+' · '+Math.abs(p.lon).toFixed(4)+'° '+(p.lon<0?'W':'E');
  const formatBrg=n=>String(Math.round(n)%360).padStart(3,'0')+'°T';
  const fmtTime=mins=>Number.isFinite(mins)?Math.floor(mins/60)+'h '+String(Math.floor(mins%60)).padStart(2,'0')+'min':'—';
  function directScreen(){
    const byDistance=(a,b)=>courseDistance(position,a).distance-courseDistance(position,b).distance;
    let group=directGroup==='Flight Plan'?plan().route.map(point):visiblePoints().filter(p=>!p.procedure||plan().route.includes(p.id));
    group=group.filter(navigable);
    if(directGroup==='Nearest')group=group.slice().sort(byDistance);
    if(!group.length)return wrap('Direct-To',row(cmd('Pistas e aeródromos do Brasil','brRunways')));
    if(!group.some(p=>p.id===selected))selected=group[0].id;
    const p=point(selected), inPlan=plan().route.includes(selected), follow=plan().route.slice(1);
    const anchors=inPlan?[['ENROUTE','Sequenciar no plano'],['DISCON','DISCON']]:[['DISCON','DISCON'],...follow.map(id=>[id,id])];
    if(!anchors.some(([value])=>value===directAnchor))directAnchor=anchors[0][0];
    const source=['Flight Plan','Nearest','Find'].map(k=>'<button data-direct-group="'+k+'" aria-pressed="'+(directGroup===k)+'">'+k+'</button>').join('');
    const routeGeometry=courseDistance(position,p),d=routeGeometry.distance,brg=d>.01?formatBrg(routeGeometry.bearing):'—';
    let controlsHtml='<div class="tabrow">'+source+'</div><div class="formrow">'+field('Waypoint','direct-id',group.map(w=>[w.id,w.id+(w.name?' · '+w.name:'')]),selected)+field('Insert Before','direct-anchor',anchors,directAnchor)+'</div><p class="stripline">'+esc(coords(p))+' · '+brg+' · '+d.toFixed(1)+' NM</p>';
    if(directGroup==='Find')controlsHtml+='<div class="formrow"><label>Identificador<input id="find-direct" placeholder="SBBR" maxlength="7"></label>'+cmd('Find','findDirect')+'</div>';
    controlsHtml+=row(cmd('Load','loadDirect','prio'));
    if(plan().direct||plan().finished==='DISCON'){
      const resume=follow.includes(resumeWaypoint)?resumeWaypoint:follow[0];controlsHtml+='<div class="formrow">'+field('New Active Waypoint','direct-resume',follow.map(w=>[w,w]),resume)+cmd('Remove Direct-To','cancelDirect')+'</div>';}
    return '<div class="sgrid">'+wrap('Direct-To',controlsHtml)+wrap('Flight Plan',flightDetails()+controls())+'</div>';
  }
  function flightDetails(){return '<p class="stripline">ACTIVE '+esc(active.direct?'D→ '+active.direct:active.route.join(' · '))+'</p>'+(mod?'<p class="stripline mod">MOD '+esc(mod.direct?'D→ '+mod.direct:mod.route.join(' · '))+'</p>':'');}
  function procScreen(){
    const d=draft(),proc=chosen(),rule=rules[d.airport],ap=procedureTab==='Approach',loaded=plan().proc[procedureTab];
    const airportField=field('Airport','proc-airport',visiblePoints().filter(p=>p.type==='Airport').map(p=>[p.id,p.id+' · '+p.name]),d.airport);
    const charts=globalThis.BrNav?wrap('Procedimentos publicados',row(cmd('Cartas '+chartCategory[procedureTab]+' · '+esc(d.airport),'brCharts'))):'';
    const tabs='<div class="tabrow">'+kinds.map(t=>'<button data-proc="'+t+'" aria-pressed="'+(t===procedureTab)+'">'+t+'</button>').join('')+'</div>';
    if(!proc||!rule)return tabs+airportField+charts;
    const fields='<div class="formrow">'+airportField+field('Procedure','proc-variant',labels[procedureTab].map((v,i)=>[i,v]),d.variant)+'</div><div class="formrow">'+field('Runway','proc-runway',rule.runways.map((v,i)=>[i,v]),d.run)+field('Transition','proc-transition',['TRANSIÇÃO A','TRANSIÇÃO B'].map((v,i)=>[i,v]),d.transition)+'</div>';
    const mins=ap?'<div class="formrow">'+field('Minimums · modo','proc-mode',[['BARO','BARO'],['RA','RA']],d.mode)+'<label>Minimums de estudo · ft<input id="proc-minimum" type="number" min="0" max="20000" step="1" placeholder="Opcional" value="'+esc(d.minimum)+'"></label></div>':'';
    const fixes=proc.fixes.map((id,i)=>'<li><b>'+id+'</b> '+(ap?(i===0?'IAF':'FAF'):'FIX '+(i+1))+'</li>').join('');
    const activate=ap&&loaded?row(cmd('D→ '+loaded.fixes[0]+' · Ativar aproximação','procActivate')+cmd('Vectors to Final','vectors')):'';
    return tabs+charts+'<div class="sgrid">'+wrap(procedureTab+' · Exercício fictício',fields+mins+row(cmd(previewOnly?'Fechar prévia':'Preview','preview')+cmd('Load '+procedureTab,'procLoad','prio')+cmd('Delete Procedure','procRemove','',!loaded))+activate)+' '+wrap(previewOnly?'Procedure Preview':'Sequence', (previewOnly?'<canvas class="mapview" id="proc-map" aria-label="Prévia geográfica do procedimento de estudo"></canvas>':'')+'<ol>'+fixes+'</ol><p>Dados de treino · procedimentos e fixos fictícios, sem ciclo AIRAC.</p>'+flightDetails()+controls())+'</div>';
  }
  let graphicalEdit=null;

  function mapGroup(w){
    if(w.type==='Airport')return 'Airport';
    return isUser(w)?'User Waypoint':'Intersection';
  }
  function syncRadialPlan(){
    purgeOffsetPoints();
    const summary=mapHost?.isConnected&&mapHost.querySelector('[data-map-plans]');
    if(summary)summary.innerHTML=flightDetails()+controls();
    notify('plan');
    app()?.refresh();
  }
  function routeAnchor(id){
    const p=plan(),i=p.route.indexOf(id);
    return i>=0&&i<p.route.length-1&&!p.parallelOffset&&!point(id)?.procedure&&!point(p.route[i+1])?.procedure;
  }
  function mapReroute(id,location){
    const anchor=graphicalEdit?.anchor;
    if(!anchor||!routeAnchor(anchor))throw Error('Selecione uma perna enroute disponível no plano.');
    if(id&&plan().route.includes(id))throw Error('Escolha um ponto fora do plano para a nova perna.');
    checkPlanCapacity(plan(),plan(),1);
    if(!id){
      let n=1;
      do{id='G'+String(n++).padStart(4,'0');}while(point(id));
      points.push({id,...location,type:'Temporary waypoint',calculated:true,graphicalTemporary:true});
    }
    selected=anchor;
    insertPoint(id,'after');
    graphicalEdit.anchors.push(id);
    graphicalEdit.anchor=id;
    syncRadialPlan();
  }
  function bindMapRange(button,change){
    const pointers=new Map();
    let span=0,suppressClick=false;
    button.style.touchAction='none';
    const distance=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y);};
    button.addEventListener('pointerdown',event=>{
      if(event.pointerType!=='touch')return;
      if(!pointers.size)suppressClick=false;
      pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
      button.setPointerCapture?.(event.pointerId);
      if(pointers.size===2){span=distance();suppressClick=true;}
    });
    button.addEventListener('pointermove',event=>{
      if(!pointers.has(event.pointerId))return;
      pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
      if(pointers.size!==2||!span)return;
      const next=distance(),ratio=next/span;
      if(next>0&&(ratio>1.16||ratio<.862)){change(ratio>1?-1:1);span=next;}
    });
    const release=event=>{
      pointers.delete(event.pointerId);
      span=pointers.size===2?distance():0;
    };
    button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);
    button.addEventListener('lostpointercapture',release);
    button.addEventListener('click',event=>{
      if(suppressClick&&event.detail){event.preventDefault();event.stopImmediatePropagation();suppressClick=false;}
    },true);
    button.addEventListener('wheel',event=>{
      if(!event.deltaY)return;event.preventDefault();event.stopPropagation();change(Math.sign(event.deltaY));
    },{passive:false});
    button.addEventListener('keydown',event=>{
      if(!['+','=','-','_'].includes(event.key))return;
      event.preventDefault();event.stopPropagation();change(event.key==='+'||event.key==='='?-1:1);
    });
  }
  function bindMapRadial(canvas){
    bindMapRange(canvas,changeMapRange);
    canvas.onclick=e=>{
      const viewport=canvas.parentElement,existing=viewport.querySelector('.map-radial-anchor');
      if(existing){existing.remove();if(!graphicalEdit)return;}
      const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
      const box=orientationBox(rect.width,rect.height);
      if(x>=0&&y>=0&&x<=box[0]&&y<=box[1]){cycleOrientation();return;}
      const body=mapViewportHeight(rect.height),status=globalThis.MapOverlayStatus?.layout(rect.width,body,activeLayer);
      if(status&&x>=status.x&&x<=status.x+status.w&&y>=status.y&&y<=status.y+status.h){
        globalThis.MapOverlayStatus.open(viewport,()=>activeLayer,{bounds:[0,0,rect.width,rect.height],origin:canvas});return;
      }
      const hit=mapHit(x/rect.width,y/rect.height,rect.width,rect.height);
      if(hit)openCanvasRadial(canvas,hit);
    };
  }
  function openCanvasRadial(canvas,hit,seat){
    const box=canvas.parentElement;
    box.querySelector('.map-radial-anchor')?.remove();
    const holder=document.createElement('div');
    holder.className='map-radial-anchor';
    const rect=canvas.getBoundingClientRect();
    const {project}=mapGeometry(rect.width,mapViewportHeight(rect.height)),[x,y]=project(hit.location);
    const width=Math.min(235,rect.width-4),height=Math.min(180,rect.height-4);
    holder.style.left=Math.max(2,Math.min(rect.width-width-2,x-width/2))+'px';
    holder.style.top=Math.max(2,Math.min(rect.height-height-2,y-height/2))+'px';
    holder.style.width=width+'px';
    box.append(holder);
    mountRadial(holder,hit,seat,()=>holder.remove());
  }
  function openMapRadial(source,seat){
    const w=source?.id&&point(source.id);
    const hit=w?{location:geo(w.x,w.y),ids:[w.id]}:source&&mapHit(source.u,source.v,source.width,source.height);
    if(!hit)return false;
    app()?.open('Map',seat,{live:true});
    const canvas=mapHost?.isConnected&&mapHost.querySelector('#trainingmap');
    if(!canvas)return false;
    openCanvasRadial(canvas,hit,seat);
    return true;
  }
  function mountRadial(container,hit,seat,onClose){
    if(!container||!hit?.location||!Number.isFinite(hit.location.x+hit.location.y))return false;
    const ids=[...new Set(hit.ids||[])].filter(id=>point(id));
    const groups=[...new Set(ids.map(id=>mapGroup(point(id))))];
    const radial=document.createElement('section');
    radial.className='map-radial-ui';
    radial.setAttribute('aria-label','Radial Menu');
    const location=hit.location;
    let picked=ids[0],mode='ring',pickList=[],nextAction='',feedback='';
    const key=(label,action,value='',cls='',off=false)=>'<button type="button" class="'+cls+'" data-radial="'+action+'" data-value="'+esc(value)+'" '+(off?'disabled':'')+'>'+esc(label)+'</button>';
    const close=()=>{radial.remove();onClose?.();};
    const hasEdit=()=>graphicalEdit&&graphicalEdit.seat===seat&&routeAnchor(graphicalEdit.anchor);
    function show(){
      let title='',body='';
      if(mode==='ring'){
        const onRoute=ids.some(id=>active.route.includes(id));
        title=ids.length===1?picked:'Radial Menu';
        const ring='<div class="map-radial-ring"><div class="map-radial-left">'+
          key('D→','direct','','',!ids.length)+key('Create User WPT','create')+
          key(onRoute?'Graphical Reroute':'Insert in Flight Plan','route','','',!ids.length)+'</div>'+
          '<div class="map-radial-center" aria-hidden="true"></div><div class="map-radial-right">'+
          groups.map(group=>key(group,'group',group)).join('')+'</div></div>';
        body=ring+'<div class="map-radial-bearing">'+formatBrg(bearing(position,location))+' · '+dist(position,location).toFixed(1)+' NM</div>';
        if(mod)body+=key('Modified Flight Plan','pending','','map-radial-mod');
      }else if(mode==='choose'){
        title='Select From Multiple';
        body=pickList.map(id=>key(id,'choose',id)).join('');
      }else if(mode==='info'){
        const w=point(picked);
        title=picked;
        body='<p>'+esc(w.name||mapGroup(w))+'</p><p>'+coords(w)+'</p>';
        if(airportData[picked])body+='<p>'+airportData[picked].runways.map(esc).join('<br>')+'</p>';
      }else if(mode==='insert'){
        title='Insert '+picked+' Before';
        body=plan().route.slice(1).map((id,index)=>key(id,'insert',id,'',!routeAnchor(plan().route[index]))).join('');
      }else if(mode==='create'){
        title='Create User Waypoint';
        body='<p>'+coords(location)+'</p><label>Identifier<input type="text" maxlength="5" autocomplete="off" aria-label="Waypoint identifier"></label>'+key('Save','saveUser');
      }else if(mode==='direct'){
        title='Direct-To';
        body='<p>'+esc(picked)+' · '+coords(point(picked))+'</p>'+key('Load','load');
      }else if(mode==='pending'){
        title='Modified Flight Plan';
        body='<p class="map-radial-changes">'+plan().route.map(esc).join(' · ')+'</p>'+key('Execute MOD','execute','','map-radial-mod',!mod)+key('Undo Last Edit','undo','','',!undo.length)+key('Delete MOD','delete','','',!mod);
      }else if(mode==='confirm'){
        title='Delete MOD?';
        body=key('Cancel','pending')+key('OK','discard');
      }
      radial.innerHTML='<div class="map-radial-heading">'+(mode!=='ring'?key('‹','back','','map-radial-back'):'')+'<b>'+esc(title)+'</b>'+key('×','close','','map-radial-close')+'</div><div class="map-radial-body">'+body+'</div>'+(feedback?'<p class="map-radial-feedback" role="status">'+esc(feedback)+'</p>':'');
      radial.querySelector('[data-radial="close"]')?.setAttribute('aria-label','Close');
      radial.querySelector('[data-radial="back"]')?.setAttribute('aria-label','Back');
    }
    function selectAction(action,id){
      picked=id;
      if(action==='route'){
        if(active.route.includes(id)){
          if(!routeAnchor(id))throw Error('Escolha o início de uma perna enroute editável.');
          graphicalEdit={seat,anchor:id,anchors:[id]};
          setStatus('Graphical Edit Mode · toque no mapa para inserir a nova perna após '+id+'.');
          close();
          notify('map-edit');
          return;
        }
        if(plan().route.includes(id))throw Error('O waypoint já consta na modificação pendente.');
        mode='insert';
      }else if(action==='reroute'){
        mapReroute(id,location);
        mode='pending';
      }else mode=action;
      show();
    }
    function choose(action,list){
      if(list.length>1){pickList=list;nextAction=action;mode='choose';show();}
      else selectAction(action,list[0]);
    }
    radial.onclick=e=>{
      e.stopPropagation();
      const b=e.target.closest('[data-radial]');
      if(!b||b.disabled)return;
      const action=b.dataset.radial,value=b.dataset.value;
      feedback='';
      try{
        switch(action){
          case 'close':return close();
          case 'back':mode='ring';picked=ids[0];break;
          case 'group':return choose('info',ids.filter(id=>mapGroup(point(id))===value));
          case 'route':case 'direct':return choose(action,ids);
          case 'choose':return selectAction(nextAction,value);
          case 'create':mode='create';break;
          case 'saveUser':{
            const id=radial.querySelector('input').value.trim().toUpperCase();
            if(!/^[A-Z0-9]{1,5}$/.test(id)||point(id))throw Error('Use um identificador novo de 1 a 5 letras ou números.');
            const item={id,...location,type:'User',user:true};
            points.push(item);saveList(userStorage,points.filter(isUser));ids.splice(0,ids.length,id);groups.splice(0,groups.length,'User Waypoint');picked=id;mode='ring';syncRadialPlan();break;
          }
          case 'insert':{
            const route=plan().route,i=route.indexOf(value);
            if(i<1||!routeAnchor(route[i-1])||route.includes(picked))throw Error('A sequência do plano mudou. Selecione outra perna.');
            selected=value;insertPoint(picked,'before');mode='pending';syncRadialPlan();break;
          }
          case 'load':stageDirect(picked,plan().route.includes(picked)?'ENROUTE':'DISCON');mode='pending';syncRadialPlan();break;
          case 'pending':mode='pending';break;
          case 'delete':mode='confirm';break;
          case 'execute':if(mod)execute();close();syncRadialPlan();return;
          case 'discard':mod=null;undo=[];graphicalEdit=null;close();syncRadialPlan();return;
          case 'undo':{
            undoChange();
            if(graphicalEdit){graphicalEdit.anchors=graphicalEdit.anchors.filter(id=>plan().route.includes(id));graphicalEdit.anchor=graphicalEdit.anchors.at(-1);}
            if(!mod){graphicalEdit=null;close();syncRadialPlan();return;}
            mode='pending';syncRadialPlan();break;
          }
          default:return;
        }
      }catch(error){feedback=error.message;}
      show();
    };
    radial.addEventListener('pointerdown',e=>e.stopPropagation());
    radial.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}});
    container.replaceChildren(radial);
    if(hasEdit()){
      try{choose('reroute',ids);return true;}
      catch(error){feedback=error.message;mode=mod?'pending':'ring';}
    }
    show();
    return true;
  }
  function mapScreen(kind){
    return '<div class="sgrid">'+wrap(kind,'<div class="map-radial-viewport"><canvas id="trainingmap" tabindex="0" class="mapview" aria-label="Mapa geográfico de estudo com a posição da aeronave e a rota"></canvas></div>'+row(cmd('−','zoomout','',rangeNm>=mapRanges.at(-1))+cmd('+','zoomin','',rangeNm<=mapRanges[0])))+wrap('Map Menu','<div class="formrow">'+field('Basemap','map-basemap',[['Off','Off'],['Topo','Topo']],basemap)+field('Range','map-range',mapRanges.map(n=>[n,rangeText(n)]),rangeNm)+field('Orientation','orientation',['North Up','Heading Up','Track Up'].map(x=>[x,x]),orientation)+field('Centralizar','map-center',['Aeronave','Rota','Waypoint'].map(x=>[x,x]),mapCenter)+'</div><details><summary>Advanced Settings</summary><fieldset><legend>General</legend><label><input type="checkbox" id="map-heading-ring" '+(headingRing?'checked':'')+'>TRK/HDG Range Ring</label></fieldset></details><div class="labels">'+Object.entries({waypoints:'Waypoints',terrain:'Terrain',traffic:'Traffic',weather:'Weather'}).map(([k,n])=>'<label><input type="checkbox" data-layer="'+k+'" '+(activeLayer[k]?'checked':'')+'>'+n+'</label>').join('')+'</div><p class="stripline" data-fms-position></p><p class="stripline" data-fms-to></p>'+'<div data-map-plans>'+flightDetails()+controls()+'</div>'+row(cmd('Waypoint Info','info')+cmd('Flight Plan','goPlan')+cmd('PROC','goProc')+cmd('Reiniciar SBBR → SBGO','scenario'))+'<p>ARP SBBR e SBGO · AISWEB / DECEA. Rotas, procedimentos e camadas de treino sem ciclo AIRAC.</p>')+'</div>';
  }
  function updateReadouts(){if(!mapHost?.isConnected)return;updateNavigationControls();
    if(currentApp==='Nearest'){
      const center=nearFrom==='Destino'?point(active.route.at(-1)):position;
      const rows=[...mapHost.querySelectorAll('[data-select]')];
      for(const node of rows){const p=point(node.dataset.select);node.querySelector('small').textContent=formatBrg(bearing(center,p))+' · '+dist(center,p).toFixed(1)+' NM';}
      const sorted=rows.slice().sort((a,b)=>dist(center,point(a.dataset.select))-dist(center,point(b.dataset.select)));
      if(sorted.some((node,i)=>rows[i]!==node)&&!rows.includes(document.activeElement))for(const node of sorted)node.parentElement.append(node);
    }
    if(currentApp==='Fix List'){
      const readout=mapHost.querySelector('[data-fix-position]'),f=fixes.find(n=>n.id===selectedFix);
      if(readout&&f){const q=fixIntersection(f);readout.textContent=fixPositionText(q);const insert=mapHost.querySelector('[data-f=fixInsert]');if(insert)insert.disabled=!q||plan().route.includes(f.id);}
    }
    const canvas=mapHost.querySelector('#trainingmap');if(!canvas)return;
    const t=target(),info=t?'TO '+t.id+' · '+formatBrg(bearing(position,t))+' · '+dist(position,t).toFixed(1)+' NM':active.vectors?'VTF · aguardando interceptação':active.finished==='DISCON'?'DISCON · sequenciamento suspenso':'Destino atingido';
    mapHost.querySelector('[data-fms-position]').textContent=coords(position)+' · TRK '+formatBrg(trackTrue)+' · GS '+Math.round(groundspeed)+' kt';
    mapHost.querySelector('[data-fms-to]').textContent=info+' · ETE '+fmtTime(groundspeed>1?pathLength()/groundspeed*60:NaN);plot(canvas);}
  function plot(canvas,kind='Map',preview=null){
    const ctx=canvas.getContext('2d'),r=canvas.getBoundingClientRect();if(!ctx||r.width<1||r.height<1)return;
    const pixel=Math.min(devicePixelRatio||1,4),w=r.width,h=r.height,pw=Math.round(w*pixel),ph=Math.round(h*pixel);
    if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
    ctx.setTransform(pixel,0,0,pixel,0,0);
    const map=plotInContext(ctx,w,h,kind,preview);
    canvas._project=map.project;canvas._markers=map.markers;
  }
  function mapGeometry(w,h,preview=null,focus=null){
    const heading=(globalThis.AvionicsApp?.state?.actualHeading??(trackTrue-runway.magneticVariation))+runway.magneticVariation;
    const angle=preview||orientation==='North Up'?0:-(orientation==='Track Up'?trackTrue:heading)*rad;
    const candidates=(preview?[point(preview.airport),...preview.fixes.map(item=>typeof item==='string'?point(item):item)]:[position,...active.route.map(point),...(mod?.route||[]).map(point)]).filter(navigable);
    const xs=candidates.map(p=>p.x),ys=candidates.map(p=>p.y),left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
    const fit=preview||mapCenter==='Rota',center=(navigable(focus)?focus:null)|| (fit?geo((left+right)/2,(top+bottom)/2):mapCenter==='Waypoint'&&navigable(point(selected))?point(selected):position);
    const radius=Math.min(w*.466,h*(orientation==='North Up'?.405:.36));
    const scale=preview?Math.min(w,h)*.43/Math.max(6,Math.hypot(right-left,bottom-top)/2):radius/rangeNm;
    const originY=!fit&&!focus&&mapCenter==='Aeronave'&&orientation!=='North Up'?h*.693:h/2;
    function project(p){const x=(p.x-center.x)*scale,y=(p.y-center.y)*scale;return [w/2+x*Math.cos(angle)-y*Math.sin(angle),originY+x*Math.sin(angle)+y*Math.cos(angle)];}
    function locate(x,y){
      const dx=(x-w/2)/scale,dy=(y-originY)/scale;
      return geo(center.x+dx*Math.cos(angle)+dy*Math.sin(angle),center.y-dx*Math.sin(angle)+dy*Math.cos(angle));
    }
    return {project,locate,angle,scale,center,heading,candidates,radius};
  }
  function mapMarkers(){
    return visiblePoints().filter(p=>{
      if(!navigable(p))return false;
      if(active.route.includes(p.id)||mod?.route.includes(p.id)||p.id===active.direct||p.id===mod?.direct)return true;
      if(!activeLayer.waypoints||p.procedure||p.legacy||p.offsetRef||p.parallelRef)return false;
      const threshold=p.type==='Airport'?5:p.user?30:55;
      return detail>=threshold;
    });
  }
  function mapViewportHeight(height){return vsdInset&&globalThis.MissionApps?.drawDisplay?height*.64:height;}
  function mapHit(u,v,width,height){
    if(![u,v,width,height].every(Number.isFinite)||u<0||u>1||v<0||v>1||width<=0||height<=0)return null;
    const body=mapViewportHeight(height),x=u*width,y=v*height;
    if(y>body)return null;
    const {project,locate}=mapGeometry(width,body);
    const radius=Math.min(18,Math.max(6,Math.min(width,body)*.031));
    const nearby=mapMarkers().map(p=>{
      const [px,py]=project(p);return {id:p.id,visible:px>=0&&px<=width&&py>=0&&py<=body,distance:Math.hypot(x-px,y-py)};
    }).filter(m=>m.visible&&m.distance<=radius).sort((a,b)=>a.distance-b.distance);
    return {location:locate(x,y),ids:nearby.map(m=>m.id)};
  }
  const mapAngles=['North Up','Heading Up','Track Up'];
  function orientationBox(w,h){const unit=Math.min(w,mapViewportHeight(h)*.9)/300;return [52*unit,48*unit];}
  function setMapSettings(changes){
    if(!changes||typeof changes!=='object')return false;
    if(Object.keys(changes).some(k=>!['basemap','headingRing','orientation','rangeNm','detail','vsdInset'].includes(k)))return false;
    if('basemap' in changes&&!['Topo','Off'].includes(changes.basemap)||
       'headingRing' in changes&&typeof changes.headingRing!=='boolean'||
       'orientation' in changes&&!mapAngles.includes(changes.orientation)||
       'rangeNm' in changes&&!mapRanges.includes(changes.rangeNm)||
       'detail' in changes&&(!Number.isFinite(changes.detail)||changes.detail<0||changes.detail>100)||
       'vsdInset' in changes&&typeof changes.vsdInset!=='boolean')return false;
    if('basemap' in changes)basemap=changes.basemap;
    if('headingRing' in changes)headingRing=changes.headingRing;
    if('orientation' in changes)orientation=changes.orientation;
    if('rangeNm' in changes)rangeNm=changes.rangeNm;
    if('detail' in changes)detail=changes.detail;
    if('vsdInset' in changes)vsdInset=changes.vsdInset;
    if(mapHost?.isConnected){
      for(const [id,value] of [['orientation',orientation],['map-range',rangeNm],['map-basemap',basemap]]){
        const el=uiById(mapHost,id);if(el)el.value=String(value);
      }
      const ring=uiById(mapHost,'map-heading-ring');if(ring)ring.checked=headingRing;
      const minus=mapHost.querySelector('[data-f=zoomout]'),plus=mapHost.querySelector('[data-f=zoomin]');
      if(minus)minus.disabled=rangeNm===mapRanges.at(-1);
      if(plus)plus.disabled=rangeNm===mapRanges[0];
    }
    notify('map');globalThis.Studio?.refresh?.();return true;
  }
  function changeMapRange(direction){
    if(!Number.isFinite(direction)||!direction)return false;
    const index=Math.max(0,Math.min(mapRanges.length-1,mapRanges.indexOf(rangeNm)+Math.sign(direction)));
    return setMapSettings({rangeNm:mapRanges[index]});
  }
  function cycleOrientation(){
    return setMapSettings({orientation:mapAngles[(mapAngles.indexOf(orientation)+1)%mapAngles.length]});
  }
  const overlayTiles=new Map();
  function plotMapSurface(ctx,w,h,geometry,hazard){
    if(!hazard||basemap==='Off'&&!activeLayer.terrain&&!activeLayer.weather)return;
    const {locate,angle,scale,center}=geometry,model=hazard.state,onGround=globalThis.FlightDeck?.state?.onGround===true;
    const key=[w.toFixed(1),h.toFixed(1),scale.toFixed(3),angle.toFixed(4),center.x.toFixed(2),center.y.toFixed(2),orientation,mapCenter,basemap,activeLayer.terrain,activeLayer.weather,activeLayer.terrain?model.geoAlt:0,onGround].join('|');
    let tile=overlayTiles.get(key);
    if(!tile){
      tile=document.createElement('canvas');tile.width=Math.ceil(w/3);tile.height=Math.ceil(h/3);
      const g=tile.getContext('2d'),bitmap=g.createImageData(tile.width,tile.height),colors=new Map(),bands=new Map();
      function rgb(ink){
        if(!colors.has(ink))colors.set(ink,[1,3,5].map(start=>parseInt(ink.slice(start,start+2),16)));
        return colors.get(ink);
      }
      function topo(elevation){
        // Sample the same elevation palette as the VSD, smoothing its boundaries for the basemap.
        const level=Math.round(elevation/20)*20;
        if(!bands.has(level)){
          const lo=Math.floor((level+250)/500)*500-250,fraction=(level-lo)/500;
          const lower=rgb(hazard.terrainColor(lo,0,'Topo')),upper=rgb(hazard.terrainColor(lo+500,0,'Topo'));
          bands.set(level,lower.map((v,i)=>v+(upper[i]-v)*fraction));
        }
        return bands.get(level);
      }
      for(let y=0;y<tile.height;y++)for(let x=0;x<tile.width;x++){
        const pt=locate((x+.5)/tile.width*w,(y+.5)/tile.height*h),elevation=hazard.terrainAt(pt.x,pt.y);
        let ink=null,shade=1;
        if(basemap==='Topo'){
          ink=topo(elevation);
          // Northwest illumination follows the local slope of the existing training terrain.
          const rise=elevation-hazard.terrainAt(pt.x-.25,pt.y-.25);
          shade=Math.max(.76,Math.min(1.18,.99+rise/1150));
        }
        if(activeLayer.terrain){
          const relative=hazard.terrainColor(elevation,model.geoAlt,'Relative',onGround);
          if(relative!=='#262a29'){ink=rgb(relative);shade=1;}
        }
        if(activeLayer.weather){
          const intensity=Math.min(hazard.weatherInk.length-1,Math.max(0,Math.floor(hazard.precipitation(pt.x,pt.y)*hazard.weatherInk.length)));
          if(intensity){ink=rgb(hazard.weatherInk[intensity]);shade=1;}
        }
        if(!ink)continue;
        const i=(y*tile.width+x)*4;
        bitmap.data[i]=ink[0]*shade;bitmap.data[i+1]=ink[1]*shade;bitmap.data[i+2]=ink[2]*shade;bitmap.data[i+3]=255;
      }
      g.putImageData(bitmap,0,0);if(overlayTiles.size>=3)overlayTiles.delete(overlayTiles.keys().next().value);overlayTiles.set(key,tile);
    }
    ctx.drawImage(tile,0,0,w,h);
  }
  let lastMapHeading=null,headingChangedAt=-Infinity;
  function plotInContext(ctx,width,height,kind='Map',preview=null,focus=null){
    const body=preview?height:mapViewportHeight(height);
    ctx.save();ctx.beginPath();ctx.rect(0,0,width,body);ctx.clip();
    const result=paintMap(ctx,width,body,kind,preview,focus);ctx.restore();
    if(body<height){
      ctx.save();ctx.translate(0,body);globalThis.MissionApps.drawDisplay(ctx,width,height-body,'Vertical Situation Display');ctx.restore();
    }
    return result;
  }
  function paintMap(ctx,width,height,kind,preview,focus){
    const unit=Math.min(width,height)/300,w=width/unit,h=height/unit;
    const geometry=mapGeometry(w,h,preview,focus),{project,angle,scale,heading,candidates}=geometry;
    const hv=globalThis.HazardApp,nav=globalThis.AvionicsApp?.state;
    const activeInk=nav?.fd&&nav.lateral==='FMS'?'#d091cf':'#77c987',modInk='#9be1e3',white='#ededed',back='#262a29';
    function path(pts,color,line=1,dash=[]){if(!pts.length)return;ctx.strokeStyle=color;ctx.lineWidth=line;ctx.setLineDash(dash);ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.stroke();ctx.setLineDash([]);}
    function routePath(from,to,color,line,dash){
      if(!navigable(from)||!navigable(to))return;
      const course=courseDistance(from,to),positions=[project(from)];
      if(course.trueCourse)for(let nm=40;nm<course.distance;nm+=40)positions.push(project(sphericalStep(from,course.bearing,nm)));
      positions.push(project(to));path(positions,color,line,dash);
    }
    function label(value,x,y,color=white,size=9,align='left'){
      ctx.font='600 '+size+'px Arial,sans-serif';ctx.textAlign=align;ctx.lineJoin='round';ctx.strokeStyle='#25282a';ctx.lineWidth=2.6;ctx.strokeText(value,x,y);ctx.fillStyle=color;ctx.fillText(value,x,y);
    }
    function ring(x,y,radius,color,line=1){ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=line;ctx.arc(x,y,radius,0,2*Math.PI);ctx.stroke();}
    function targetMark(x,y,radius,color){ring(x,y,radius,color,1.25);path([[x-radius-2,y],[x+radius+2,y]],color);path([[x,y-radius-2],[x,y+radius+2]],color);}
    ctx.save();ctx.scale(unit,unit);ctx.fillStyle=back;ctx.fillRect(0,0,w,h);
    const own=project(position);
    if(!preview){
      if(lastMapHeading!==null&&Number.isFinite(nav?.heading)&&nav.heading!==lastMapHeading)headingChangedAt=performance.now();
      if(Number.isFinite(nav?.heading))lastMapHeading=nav.heading;
      plotMapSurface(ctx,w,h,geometry,hv);
      const northUp=orientation==='North Up',r=geometry.radius,[x,y]=own;
      const up=(orientation==='Track Up'?trackTrue:heading)-runway.magneticVariation;
      const pixelAt=(bearing,length)=>[x+Math.sin(bearing*rad)*length,y-Math.cos(bearing*rad)*length];
      if(northUp||headingRing)ring(x,y,r,'#dadbd4',.8);
      if(!northUp){
        ctx.strokeStyle=white;ctx.lineWidth=.9;ctx.beginPath();ctx.arc(x,y,r,-5*Math.PI/6,-Math.PI/6);ctx.stroke();
        for(let i=Math.ceil((up-60)/10)*10;i<=up+60;i+=10){
          const relative=i-up,major=i%30===0;
          path([pixelAt(relative,r),pixelAt(relative,r-(major?5:2.5))],white,.8);
          if(major){const [tx,ty]=pixelAt(relative,r-12);label(String((i%360+360)%360||360).padStart(3,'0'),tx,ty+3,white,8,'center');}
        }
        if(orientation==='Track Up')path([[x,y-r-5],[x,y-r]],white,1.1);
        else{
          ctx.beginPath();ctx.moveTo(x-3.7,y-r-7);ctx.lineTo(x+3.7,y-r-7);ctx.lineTo(x,y-r-1);ctx.closePath();
          ctx.fillStyle=white;ctx.strokeStyle='#343535';ctx.lineWidth=.8;ctx.stroke();ctx.fill();
        }
        const selected=nav?.heading,delta=((selected-up+540)%360+360)%360-180;
        if(Number.isFinite(selected)&&Math.abs(delta)<=60&&(headingRing||performance.now()-headingChangedAt<3000)){
          path([own,pixelAt(delta,r+10)],white,.65,[1.6,2.4]);
          const [bx,by]=pixelAt(delta,r);
          ctx.save();ctx.translate(bx,by);ctx.rotate(delta*rad);ctx.strokeStyle=white;ctx.fillStyle=white;
          ctx.beginPath();ctx.moveTo(-6,-3);ctx.lineTo(-2,-3);ctx.lineTo(0,0);ctx.lineTo(2,-3);ctx.lineTo(6,-3);ctx.lineTo(6,1);ctx.lineTo(-6,1);ctx.closePath();ctx.fill();ctx.restore();
        }
      }
      const [rx,ry]=pixelAt(northUp?-133:-44,r);
      const caption=rangeText(rangeNm),tw=caption.length*5.1+3;
      ctx.fillStyle='rgba(42,43,36,.82)';ctx.fillRect(rx-tw/2,ry-6,tw,12);label(caption,rx,ry+3,white,8.6,'center');
      // Use only runway thresholds present in the trainer's local airport data.
      if(rangeNm<=7.5){
        for(const airport of scenery().airports){
          for(let i=0;i+1<airport.runways.length;i+=2){
            const a=airport.runways[i],b=airport.runways[i+1];
            path([project(a),project(b)],'#a4a3a2',Math.max(1,(a.widthM||45)*scale/1852));
          }
        }
      }
      if(navigable(focus))path([own,project(focus)],white,1,[2,3]);
      else if(mapCenter==='Waypoint'&&navigable(point(selected)))path([own,project(point(selected))],white,1,[2,3]);
      for(let i=1;i<active.route.length;i++){
        const from=point(active.route[i-1]),to=point(active.route[i]);
        const color=!active.direct&&to.id===active.leg?activeInk:white;
        if(!approachEndsAt(active,from.id,to.id))routePath(from,to,color,2.2);
      }
      if(mod){
        for(let i=1;i<mod.route.length;i++){
          const from=mod.route[i-1],to=mod.route[i];
          if(!approachEndsAt(mod,from,to)&&!active.route.some((id,j)=>id===from&&active.route[j+1]===to))routePath(point(from),point(to),modInk,2,[5,3]);
        }
        if(mod.direct&&mod.direct!==active.direct)routePath(position,point(mod.direct),modInk,2,[5,3]);
      }
      if(navigation.obsMag!==null&&referenceTarget()){const t=referenceTarget(),c=navigation.obsMag-21;path([project(fromCourse(t,c+180,35)),project(fromCourse(t,c,35))],activeInk,1.7,[5,4]);}
      const t=target();if(t&&(active.direct||active.route.indexOf(t.id)<1))routePath(position,t,activeInk,2.3);
      if(active.vectors&&active.proc.Approach){const proc=active.proc.Approach,faf=point(proc.fixes.at(-1)),apt=point(proc.airport);path([project(fromCourse(faf,bearing(apt,faf),18)),project(faf)],activeInk,2,[6,4]);}
    }else{const pts=preview.fixes.map(item=>typeof item==='string'?point(item):item),apt=point(preview.airport);path((pts[0]?.id[1]==='D'?[apt,...pts]:[...pts,apt]).map(project),modInk,2);}
    const marked=preview?candidates:mapMarkers();
    for(const p of marked){
      const [x,y]=project(p);if(x<0||x>w||y<0||y>h)continue;
      if(p.type==='Airport'){
        const known=!!rules[p.id];ctx.fillStyle=known?'#4377a8':'#a15594';ctx.beginPath();ctx.arc(x,y,4.2,0,Math.PI*2);ctx.fill();
        if(known){ctx.save();ctx.translate(x,y);ctx.rotate(rules[p.id].headings[0]*rad+angle);path([[0,-3.2],[0,3.2]],white,1.15);ctx.restore();}
      }else if(p.offsetRef||p.user){ctx.strokeStyle='#f4a653';ctx.lineWidth=1.25;ctx.strokeRect(x-2.6,y-2.6,5.2,5.2);}
      else {ctx.beginPath();ctx.moveTo(x,y-3.4);ctx.lineTo(x+3.4,y+2.5);ctx.lineTo(x-3.4,y+2.5);ctx.closePath();ctx.fillStyle='#9bd0d0';ctx.fill();}
      if(!preview&&(mod||active).flyOver?.[p.id])targetMark(x,y,5.2,'#79d8d7');
      const name=routePointName(p.id),color=!preview&&mod?.route.includes(p.id)&&!active.route.includes(p.id)?modInk:white;
      const right=x<w*.89,tx=x+(right?5:-5),ly=y-4;label(name,tx,ly,color,8.4,right?'left':'right');
    }
    if(!preview){
      for(const f of fixes){const q=fixIntersection(f);if(!q)continue;const [x,y]=project(q);if(x<0||x>w||y<0||y>h)continue;targetMark(x,y,4,'#79ce70');label(f.id,x+7,y+8);}
      for(const [id,hold] of Object.entries(active.holds)){const p=point(id);if(!p)continue;const [x,y]=project(p);if(navigation.holding?.fix===id){path([p,...navigation.holding.nodes].map(project),activeInk,2);continue;}ctx.strokeStyle=white;ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(x,y+4,12,5,angle+(hold.course||0)*rad,0,Math.PI*2);ctx.stroke();}
      if(activeLayer.traffic&&hv)for(const t of hv.visibleTraffic(hv.state,nav?.xpdrMode||'Auto')){
        const [x,y]=project({x:position.x+t.east,y:position.y-t.north});hv.trafficSymbol(ctx,x,y,t,-angle);
      }
      hv?.plane(ctx,...own,heading*rad+angle,1.26);
      ctx.save();const tileScale=Math.min(w,h*.9)/300;ctx.scale(tileScale,tileScale);ctx.fillStyle='rgba(50,51,44,.82)';ctx.beginPath();ctx.roundRect(7,5,42,42,4);ctx.fill();
      ctx.translate(28,20);ctx.rotate(angle);ctx.fillStyle=white;ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(9,8);ctx.lineTo(0,5.6);ctx.lineTo(-9,8);ctx.closePath();ctx.fill();
      ctx.fillStyle='#30322f';ctx.font='bold 8px Arial,sans-serif';ctx.textAlign='center';ctx.fillText('N',0,4);ctx.restore();
      ctx.save();ctx.scale(tileScale,tileScale);label(orientation==='Heading Up'?'HDG Up':orientation==='Track Up'?'TRK Up':'North Up',28,40,white,7.6,'center');ctx.restore();
      globalThis.MapOverlayStatus?.paint(ctx,w,h,activeLayer);
    }
    ctx.restore();
    return {project:p=>project(p).map(v=>v*unit),markers:marked};
  }
  const airportData={
    SBBR:{runways:['11L / 29R · 3.200 × 45 m','11R / 29L · 3.300 × 45 m'],frequencies:[['Torre','118.100'],['Solo','121.800']]},
    SBGO:{runways:['14 / 32 · 2.286 × 45 m'],frequencies:[['Tráfego','121.050']]}
  };
  let userForm={};
  let nearFilter='Airports',nearFrom='Aeronave',wayTab='Info',userId='',editingUser=false,userMethod='LAT/LON',fixType='Distance',selectedFix='';
  const fixTypes=['Abeam','Radial','Distance','Latitude','Longitude'];
  const userStorage='pc12-training-user-wpts-v4',fixStorage='pc12-training-fixlist-v4';
  function readList(key){try{const data=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(data)?data:[];}catch{return [];}}
  function saveList(key,data){try{localStorage.setItem(key,JSON.stringify(data));return true;}catch{return false;}}
  for(const item of readList(userStorage))if(item&&/^[A-Z0-9]{1,5}$/.test(item.id)&&!point(item.id)&&Number.isFinite(item.lat)&&Number.isFinite(item.lon))points.push({...item,...local(item.lat,item.lon),user:true});
  const fixes=readList(fixStorage).filter(f=>f&&/^FIX-\d{2,}$/.test(f.id)&&fixTypes.includes(f.type));
  function buttons(items,key,on){return '<div class="tabrow">'+items.map(v=>'<button data-'+key+'="'+esc(v)+'" aria-pressed="'+(v===on)+'">'+esc(v)+'</button>').join('')+'</div>';}
  function listButton(id,label,sub,attr,isActive){return '<button class="listbtn '+(isActive?'active':'')+'" data-'+attr+'="'+esc(id)+'"><span>'+esc(label)+'</span><small>'+esc(sub)+'</small></button>';}
  function listRefs(){return visiblePoints().filter(p=>navigable(p)&&(!p.procedure||plan().route.includes(p.id))).map(p=>[p.id,p.id]);}
  const isUser=p=>p?.user||p?.type==='User';
  function nearestScreen(){
    const center=nearFrom==='Destino'?point(active.route.at(-1)):position;
    const cat=p=>nearFilter==='All'||(nearFilter==='Airports'?p.type==='Airport':nearFilter==='User WPTs'?isUser(p):p.type!=='Airport'&&!isUser(p));
    const candidates=new Map(visiblePoints().map(p=>[p.id,p]));
    if(nearFilter==='Airports'||nearFilter==='All')for(const p of nearestAirports(center))if(!candidates.has(p.id))candidates.set(p.id,p);
    const items=[...candidates.values()].filter(p=>navigable(p)&&cat(p)&&(!p.procedure||plan().route.includes(p.id))).sort((a,b)=>dist(center,a)-dist(center,b));
    if(!items.some(p=>p.id===selected)&&items.length)selected=items[0].id;
    const first=point(selected), rows=items.map(p=>listButton(p.id,p.id+(p.name?' · '+p.name:''),formatBrg(bearing(center,p))+' · '+dist(center,p).toFixed(1)+' NM','select',p.id===selected)).join('');
    return '<div class="sgrid">'+wrap('Nearest',buttons(['Airports','Intersections','User WPTs','All'],'near-filter',nearFilter)+field('Pesquisar próximo de','near-from',[['Aeronave','Posição da aeronave'],['Destino','Destino do plano']],nearFrom)+rows+(rows?'':'<p>Nenhum waypoint nesta categoria.</p>'))+wrap('Waypoint Options',items.length?'<p>'+esc(first.id)+' · '+coords(first)+'</p>'+row(cmd('Waypoint Info','wayInfo')+cmd('D→ Direct-To','todirect')+cmd('Map','wayMap')):'<p>Selecione outra categoria ou crie um waypoint.</p>')+'</div>';
  }
  function waypointScreen(){
    const p=point(selected)||point('SBBR'),db=airportData[p.id];
    const tabs=db?['Info','Frequency','Weather','Runway','NOTAMs']:p.type==='Airport'?['Info','Runway']:['Info'];if(!tabs.includes(wayTab))wayTab='Info';
    let contents='';
    if(wayTab==='Info')contents='<p class="metric">'+esc(p.name||p.id)+'</p><p>'+esc(p.type)+' · '+coords(p)+'</p><p>'+formatBrg(bearing(position,p))+' · '+dist(position,p).toFixed(1)+' NM da aeronave.</p>';
    if(wayTab==='Frequency')contents=db.frequencies.map(([label,freq])=>'<div class="fmsitem"><span>'+esc(label)+' '+freq+' MHz</span>'+cmd('COM1 STBY','tune-'+freq)+'</div>').join('')+'<p>Extrato estático do AISWEB para sintonia simulada.</p>';
    if(wayTab==='Runway'&&db)contents=db.runways.map(r=>'<p class="stripline">'+r+'</p>').join('')+'<p>Características físicas · AISWEB / DECEA AD 2.12.</p>';
    if(wayTab==='Runway'&&!db)contents=airportRunways(p.id).map(r=>'<p class="stripline">RWY '+esc(r.id)+' · '+esc(r.lengthM??'—')+' × '+esc(r.widthM??'—')+' m</p>').join('')||'<p>Sem pista cadastrada.</p>';
    if(wayTab==='Weather')contents='<p>METAR / TAF · Sem boletim recebido no cenário offline.</p>'+row(cmd('Abrir Weather Radar','weather'));
    if(wayTab==='NOTAMs')contents='<p>NOTAMs · Sem mensagens carregadas no cenário offline.</p>';
    return wrap('Waypoints','<div class="formrow">'+field('Waypoint','way-id',listRefs(),p.id)+'</div>'+buttons(tabs,'way-tab',wayTab)+contents+row(cmd('D→ Direct-To','todirect')+cmd('Map','wayMap')+(p.type==='Airport'?cmd('PROC','forWaypoint'):'')+cmd('Create Fix','openFixes')));
  }
  function userPage(){
    const users=points.filter(isUser),p=users.find(w=>w.id===userId),locked=p&&inUse(p.id),data=editingUser&&p?p:position;
    const refs=listRefs(),base=p?.ref||'SBBR';
    const pos=userMethod==='LAT/LON'?'<div class="formrow"><label>Latitude<input id="u-lat" type="number" step="any" value="'+data.lat.toFixed(5)+'"></label><label>Longitude<input id="u-lon" type="number" step="any" value="'+data.lon.toFixed(5)+'"></label></div>':userMethod==='Present Position'?'<p>'+coords(position)+'</p>':'<div class="formrow">'+field('Reference','u-ref',refs,base)+'<label>Radial · °T<input id="u-rad" type="number" min="0" max="360" value="90"></label>'+(userMethod==='Radial/Distance'?'<label>Distance · NM<input id="u-dist" type="number" step="any" min="0" value="10"></label>':field('Reference 2','u-ref2',refs,'SBGO')+'<label>Radial 2 · °T<input id="u-rad2" type="number" min="0" max="360" value="0"></label>')+'</div>';
    const form='<div class="formrow"><label>Identifier<input id="u-id" maxlength="5" '+(editingUser?'readonly':'')+' value="'+esc(editingUser?p?.id||'':'')+'" placeholder="USR01"></label>'+field('Type','u-type',[['Route','Route'],['Airport','Airport']],editingUser&&p?.type==='Airport'?'Airport':'Route')+field('Position','u-method',['LAT/LON','Present Position','Radial/Distance','Radial/Radial'].map(n=>[n,n]),userMethod)+'</div>'+pos+row(cmd(editingUser?'Save Changes':'Create Waypoint','saveUser','prio')+(editingUser?cmd('Cancel','newUser'):''));
    const selectedPanel=p?'<p>'+coords(p)+'</p><div class="formrow">'+field('Insert Before','user-before',plan().route.slice(1).map(id=>[id,id]),plan().route.at(-1))+'</div>'+row(cmd('Edit','editUser','',locked)+cmd('Delete','deleteUser','',locked)+cmd('D→ Direct-To','userDirect')+cmd('Insert in Flight Plan','userInsert','',plan().route.includes(p.id)))+(locked?'<p>Waypoint referenciado pelo plano ativo ou MOD.</p>':''):'';
    return '<div class="sgrid">'+wrap('User Waypoints',users.map(w=>listButton(w.id,w.id,w.type==='Airport'?'Airport':'Route','user-id',w.id===userId)).join('')+(users.length?'':'<p>Nenhum waypoint de usuário salvo.</p>')+selectedPanel)+wrap(editingUser?'Edit User Waypoint':'Create User Waypoint',form)+'</div>';
  }
  function inUse(id){return [active,mod].some(p=>p&&(p.route.includes(id)||p.direct===id));}
  const cross=(x,y,a,b)=>x*b-y*a;
  function rayIntersection(a,ar,b,br){const x=Math.sin(ar*rad),y=-Math.cos(ar*rad),u=Math.sin(br*rad),v=-Math.cos(br*rad),det=cross(x,y,u,v);if(Math.abs(det)<1e-8)return null;
    const dx=b.x-a.x,dy=b.y-a.y,t=cross(dx,dy,u,v)/det,s=cross(dx,dy,x,y)/det;return t>=0&&s>=0?geo(a.x+t*x,a.y+t*y):null;}
  function saveUser(val){
    const id=val('u-id').trim().toUpperCase(),old=point(id);if(!/^[A-Z0-9]{1,5}$/.test(id)||(!editingUser&&old)||(editingUser&&(!isUser(old)||inUse(id)))){setStatus('Use um identificador novo ou selecione Edit em um ponto livre.');return;}
    const method=val('u-method');let result=null;
    if(method==='LAT/LON'){const lat=Number(val('u-lat')),lon=Number(val('u-lon'));if(val('u-lat')&&val('u-lon')&&Number.isFinite(lat+lon)&&Math.abs(lat)<=85&&Math.abs(lon)<=180)result=local(lat,lon);}
    else if(method==='Present Position')result=geo(position.x,position.y);
    else{const ref=point(val('u-ref')),course=Number(val('u-rad'));if(ref&&val('u-rad')&&course>=0&&course<=360){if(method==='Radial/Distance'){const d=Number(val('u-dist'));if(val('u-dist')&&Number.isFinite(d)&&d>=0&&d<=3000)result=fromCourse(ref,course,d);}else{const b=point(val('u-ref2')),br=Number(val('u-rad2'));if(b&&val('u-rad2')&&br>=0&&br<=360)result=rayIntersection(ref,course,b,br);}}}
    if(!result||!Number.isFinite(result.lat+result.lon)||Math.abs(result.lat)>85||Math.abs(result.lon)>180){setStatus('Posição inválida ou radiais sem interseção à frente das referências.');return;}
    const item={id,...result,type:val('u-type')==='Airport'?'Airport':'User',user:true};if(old)Object.assign(old,item);else points.push(item);userId=id;editingUser=false;selected=id;setStatus(saveList(userStorage,points.filter(isUser))?'Waypoint salvo neste navegador.':'Waypoint disponível nesta sessão.');
  }
  function remainingSegments(){const tgt=target();if(!tgt)return [];const idx=active.route.lastIndexOf(tgt.id);const ids=active.directStop||idx<0?[]:active.route.slice(idx+1);const segments=[];let from=position;for(const to of [tgt,...ids.map(point)]){if(!navigable(to)||approachEndsAt(active,from.id,to.id))break;segments.push([from,to]);from=to;}return segments;}
  function fixIntersection(f){
    const ref=point(f.ref),ray=f.value*rad;let travelled=0;
    for(const [a,b] of remainingSegments()){
      const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(len<1e-6)continue;
      let options=[];
      if(f.type==='Latitude'&&Math.abs(dy)>1e-9)options=[(local(f.value,refLon).y-a.y)/dy];
      if(f.type==='Longitude'&&Math.abs(dx)>1e-9)options=[(local(refLat,f.value).x-a.x)/dx];
      if(ref&&f.type==='Abeam')options=[((ref.x-a.x)*dx+(ref.y-a.y)*dy)/(len*len)];
      if(ref&&f.type==='Distance'){const x=a.x-ref.x,y=a.y-ref.y,dot=x*dx+y*dy,disc=dot*dot-len*len*(x*x+y*y-f.value*f.value);if(disc>=0)options=[(-dot-Math.sqrt(disc))/(len*len),(-dot+Math.sqrt(disc))/(len*len)];}
      if(ref&&f.type==='Radial'){const ux=Math.sin(ray),uy=-Math.cos(ray),den=cross(dx,dy,ux,uy),x=ref.x-a.x,y=ref.y-a.y;if(Math.abs(den)>1e-8&&cross(x,y,dx,dy)/den>=0)options=[cross(x,y,ux,uy)/den];}
      const t=options.filter(n=>n>1e-7&&n<=1.000001).sort((u,v)=>u-v)[0];if(t!==undefined)return {...geo(a.x+t*dx,a.y+t*dy),distance:travelled+t*len,before:b.id};travelled+=len;
    }return null;
  }
  function fixPositionText(q){return q?coords(q)+' · '+q.distance.toFixed(1)+' NM · ETE '+fmtTime(groundspeed>1?q.distance/groundspeed*60:NaN):'Sem interseção com as pernas restantes.';}
  function fixesPage(){
    const f=fixes.find(x=>x.id===selectedFix),match=f&&fixIntersection(f),refs=listRefs(),hints={Abeam:'',Radial:'Radial · °T',Distance:'Raio · NM',Latitude:'Latitude · graus',Longitude:'Longitude · graus'};
    const options=f?'<p>'+esc(f.type)+(f.ref?' · '+esc(f.ref):'')+(f.type==='Abeam'?'':' · '+esc(f.value))+'</p><p data-fix-position>'+fixPositionText(match)+'</p>'+row(cmd('Insert in Flight Plan','fixInsert','',!match||plan().route.includes(f.id))+cmd('Delete Fix','fixDelete')):'';
    const controls='<div class="formrow">'+field('Fix Type','fix-type',fixTypes.map(k=>[k,k]),fixType)+(fixType==='Latitude'||fixType==='Longitude'?'':field('Reference','fix-ref',refs,selected))+(fixType==='Abeam'?'':'<label>'+hints[fixType]+'<input type="number" step="any" id="fix-value" value="'+(fixType==='Latitude'?'-16.00':fixType==='Longitude'?'-48.22':fixType==='Distance'?'15':'240')+'"></label>')+'</div>'+row(cmd('Create Fix','fixSave','prio'));
    return '<div class="sgrid">'+wrap('Fix List',fixes.map(x=>listButton(x.id,x.id,x.type,'fix-id',x.id===selectedFix)).join('')+(fixes.length?'':'<p>Nenhuma referência criada.</p>')+options)+wrap('Create Fix',controls)+'</div>';
  }
  function drawUI(host,name,requested){
    const names={'User WPTs':'User Waypoints','Fixes':'Fix List','Waypoint Info':'Waypoints','Waypoint List':'User Waypoints'};name=names[requested]||(['Nearest','User Waypoints','Fix List','Waypoints'].includes(requested)?requested:names[name]||name);
    const alias={Departure:'Departure',Departures:'Departure',SID:'Departure',Arrival:'Arrival',Arrivals:'Arrival',STAR:'Arrival',Approach:'Approach',Approaches:'Approach'};
    if(alias[requested]||alias[name]){procedureTab=alias[requested]||alias[name];name='Procedures';previewOnly=false;}
    currentApp=name;mapHost=host;
    const html=name==="Flight Plan"?renderPlan():name==="Direct-To"?directScreen():name==="Procedures"?procScreen():name==='Nearest'?nearestScreen():name==='Waypoints'?waypointScreen():name==='User Waypoints'?userPage():name==='Fix List'?fixesPage():mapScreen(name);
    host.innerHTML=html+'<p class="notice" role="status"></p>';host.querySelector(".notice").textContent=status;
    if(name==='User Waypoints')for(const node of host.querySelectorAll('[id^="u-"]'))if(Object.hasOwn(userForm,node.id))node.value=userForm[node.id];
    const val=id=>uiById(host,id)?.value??"";
    host.onclick=e=>{const b=e.target.closest("button");if(!b)return;
      if(b.dataset.nearFilter){nearFilter=b.dataset.nearFilter;return rerender()}
      if(b.dataset.wayTab){wayTab=b.dataset.wayTab;return rerender()}
      if(b.dataset.userId){userId=b.dataset.userId;editingUser=false;userForm={};return rerender()}
      if(b.dataset.fixId){selectedFix=b.dataset.fixId;return rerender()}
      if(b.dataset.directGroup){directGroup=b.dataset.directGroup;directAnchor='';return rerender()}
      if(b.dataset.ft){if(b.dataset.ft==='User Waypoints')return app().open('User Waypoints');flightTab=b.dataset.ft;return rerender()}
      if(b.dataset.proc){procedureTab=b.dataset.proc;previewOnly=false;return rerender()}
      if(b.dataset.way){selected=b.dataset.way;return rerender()}
      if(b.dataset.select){selected=b.dataset.select;return rerender()}
      const k=b.dataset.f;if(!k)return;
      switch(k){
        case 'openFixes':return app().open('Fix List');
        case 'weather':return app().open('Weather Radar');
        case 'wayInfo':wayTab='Info';return app().open('Waypoint Info');
        case 'wayMap':mapCenter='Waypoint';return app().open('Map');
        case 'forWaypoint':{procedureTab='Approach';delete drafts.Approach;draft().airport=selected;return app().open('Procedures');}
        case 'saveUser':saveUser(val);userForm={};break;
        case 'editUser':{if(!inUse(userId)){editingUser=true;userMethod='LAT/LON';userForm={};}break;}
        case 'newUser':editingUser=false;userForm={};break;
        case 'deleteUser':{if(!userId||inUse(userId))break;const i=points.findIndex(p=>p.id===userId&&isUser(p));if(i>=0){points.splice(i,1);saveList(userStorage,points.filter(isUser));userId='';editingUser=false;userForm={};setStatus('Waypoint removido.');}break;}
        case 'userDirect':selected=userId;directGroup='Find';directAnchor='';return app().open('Direct-To');
        case 'userInsert':{selected=val('user-before');insertPoint(userId,'before');return app().open('Flight Plan');}
        case 'fixSave':{const ref=point(val('fix-ref')),v=Number(val('fix-value'));const bounds={Latitude:[-85,85],Longitude:[-180,180],Distance:[0,3000],Radial:[0,360]};const range=bounds[fixType];
          if(range&&(!val('fix-value')||!Number.isFinite(v)||v<range[0]||v>range[1])){setStatus('Valor fora do intervalo válido para '+fixType+'.');break;}
          let serial=0;while(fixes.some(f=>f.id==='FIX-'+String(serial).padStart(2,'0'))||point('FIX-'+String(serial).padStart(2,'0')))serial++;
          selectedFix='FIX-'+String(serial).padStart(2,'0');const f={id:selectedFix,type:fixType,ref:ref?.id||null,value:v};fixes.push(f);saveList(fixStorage,fixes);setStatus(fixIntersection(f)?'Fix criado sobre a rota.':'Fix criado. A definição atual não cruza as pernas restantes.');break;}
        case 'fixInsert':{const f=fixes.find(x=>x.id===selectedFix),q=f&&fixIntersection(f);if(!q||plan().route.includes(f.id))break;if(!plan().route.includes(q.before)){setStatus('A interseção está em uma perna sem continuidade no plano.');break;}if(!point(f.id))points.push({id:f.id,type:'Flight plan fix',calculated:true,...geo(q.x,q.y)});selected=q.before;insertPoint(f.id,'before');return app().open('Flight Plan');}
        case 'fixDelete':{const idx=fixes.findIndex(x=>x.id===selectedFix);if(idx>=0){fixes.splice(idx,1);saveList(fixStorage,fixes);selectedFix='';setStatus('Definição de fix removida.');}break;}
        case "before":case "after":insertPoint(val("insert-id"),k);break;
        case "remove":removePoint(selected);break;
        case "leg":activateLeg(selected);break;
        case "todirect":directGroup=plan().route.includes(selected)?"Flight Plan":"Find";directAnchor="";return app().open("Direct-To");
        case "loadDirect":selected=val("direct-id");stageDirect(selected,val("direct-anchor"));break;
        case "cancelDirect":{const p=begin();p.direct=null;p.leg=val('direct-resume');p.navEdited=true;p.finished=false;p.directStop=false;p.vectors=false;setStatus('Retomada da perna '+p.leg+' em MOD.');break}
        case 'brCharts':globalThis.BrNav?.open(draft().airport,chartCategory[procedureTab]);return;
        case 'brRunways':globalThis.BrNav?.open(plan().route.at(-1),'RWY');return;
        case 'findDirect':{const found=point(val('find-direct').toUpperCase().trim());if(!found||!visiblePoints().includes(found)){setStatus('Identificador ausente da base de estudo.');break;}selected=found.id;directAnchor='';setStatus('Waypoint encontrado.');break;}
        case "vnav":{const a=val("constraint");if(a===""||!Number.isFinite(+a)||+a<0||+a>30000){setStatus("Informe uma altitude entre 0 e 30.000 ft.");break}begin().constraints[selected]=Math.round(+a);setStatus("Restrição de altitude em MOD.");break}
        case "hold":{const a=val("course");if(a===""||!Number.isInteger(+a)||+a<0||+a>359){setStatus("Informe um curso de 000 a 359 graus.");break}begin().holds[selected]={course:+a,turn:val("turn")};setStatus("Espera didática em MOD.");break}
        case "unhold":delete begin().holds[selected];setStatus("Remoção da espera em MOD.");break;
        case "execute":execute();break;
        case "undo":undoChange();break;
        case "discard":if(!window.confirm("Delete MOD · Descartar todas as edições pendentes?"))return;graphicalEdit=null;mod=null;undo=[];setStatus("Alterações descartadas.");break;
        case 'exitHold':if(navigation.holding)navigation.holding.exitPending=!navigation.holding.exitPending;break;
        case 'sequenceToggle':setSuspended(!navigation.suspended);break;
        case 'setObs':{const n=Number(val('obs-course'));if(!val('obs-course')||!Number.isInteger(n)||n<0||n>359){setStatus('Selecione um curso OBS de 000 a 359°M.');break;}setObsCourse(n);break;}
        case 'cancelObs':resumeNavigation();break;
        case 'preview':previewOnly=!previewOnly;break;
        case 'procLoad':{const proc=chosen();if(procedureTab==='Approach'&&proc.minimum!==null&&(!Number.isInteger(proc.minimum)||proc.minimum<0||proc.minimum>20000)){setStatus('Insira um valor inteiro de 0 a 20.000 ft.');break;}updateProc(procedureTab,proc);break;}
        case 'procRemove':updateProc(procedureTab,null);delete drafts[procedureTab];break;
        case 'procActivate':activateApproach();break;
        case 'vectors':activateApproach(true);break;
        case 'scenario':startScenario();break;
        case 'goProc':return app().open('Procedures');
        case "store":{const name=val("slotname").trim();if(!name){setStatus("Digite um nome para salvar o plano.");break}
          const stored=localPlans().filter(s=>s.name!==name);stored.push({name,active:structuredClone(active),points:points.filter(p=>isUser(p)||(p.national||p.calculated||p.procedure)&&(active.route.includes(p.id)||p.id===active.direct))});
          setStatus(persist(stored)?"Plano ativo salvo neste navegador.":"Armazenamento local indisponível.");break}
        case 'zoomout':return changeMapRange(1);
        case 'zoomin':return changeMapRange(-1);
        case "advance":advance(5);break;
        case "info":return app().open("Waypoint Info");
        case "goPlan":return app().open("Flight Plan");
        case "goMap":return app().open("Map");
        default:if(k.startsWith('tune-')){const freq=k.slice(5);try{if(!window.AvionicsApp?.act)throw Error('Rádio indisponível.');AvionicsApp.act('frequency',{radio:'COM1',value:freq});setStatus('COM1 STBY · '+freq+' MHz');}catch(err){setStatus(err.message);}break;}if(k.startsWith("slot-")){const slot=localPlans()[Number(k.slice(5))];if(slot){for(const p of slot.points||[])if(!point(p.id))points.push(restorePoint(p));if(!slot.active?.route?.length||!slot.active.route.every(id=>point(id))){setStatus("Plano salvo contém pontos indisponíveis.");break;}begin();mod=structuredClone(slot.active);mod.navEdited=true;setStatus("Plano salvo carregado em MOD.")}}
      }
      rerender();
    };
    host.onchange=e=>{
      const id=e.target.id,value=e.target.value;
      if(id==='u-method'){for(const n of host.querySelectorAll('[id^="u-"]'))userForm[n.id]=n.value;userMethod=value;}
      else if(id==='fix-type')fixType=value;
      else if(id==='near-from')nearFrom=value;
      else if(id==='way-id'){selected=value;wayTab='Info';}
      else if(id==='orientation')return setMapSettings({orientation:value});
      else if(id==='map-range')return setMapSettings({rangeNm:Number(value)});
      else if(id==='map-basemap')return setMapSettings({basemap:value});
      else if(id==='map-heading-ring')return setMapSettings({headingRing:e.target.checked});
      else if(id==='map-center'){
        mapCenter=value;
        if(value==='Rota'){
          const positions=[position,...(mod||active).route.map(point)].filter(navigable);
          const span=Math.hypot(Math.max(...positions.map(p=>p.x))-Math.min(...positions.map(p=>p.x)),Math.max(...positions.map(p=>p.y))-Math.min(...positions.map(p=>p.y)));
          rangeNm=mapRanges.find(n=>n>=span/2)||mapRanges.at(-1);
        }
      }
      else if(id==='direct-id'){selected=value;directAnchor='';}
      else if(id==='direct-anchor'){directAnchor=value;return;}
      else if(id==='direct-resume'){resumeWaypoint=value;return;}
      else if(id.startsWith('proc-')){const key=id==='proc-runway'?'run':id.slice(5),d=draft();d[key]=['variant','run','transition'].includes(key)?+value:value;if(key==='airport'){d.run=0;d.variant=0;d.transition=0;}if(key==='minimum')return;}
      else if(e.target.dataset.layer)activeLayer[e.target.dataset.layer]=e.target.checked;
      else return;rerender();
    };
    updateNavigationControls();
    const c=uiById(host,'trainingmap');
    if(c){updateReadouts();bindMapRadial(c);}
    const preview=uiById(host,'proc-map');if(preview)plot(preview,'Map',chosen());
    function rerender(){purgeOffsetPoints();drawUI(host,currentApp);notify('view');app()?.refresh();}
  }
  function startScenario(){graphicalEdit=null;active=structuredClone(planned);mod=null;undo=[];selected='TRV01';purgeOffsetPoints();directGroup='Flight Plan';directAnchor='ENROUTE';previewOnly=false;for(const key of kinds)delete drafts[key];trackTrue=runway.trueHeading;clearNavigation();resetPosition(runway);navigation.from={...position};setStatus('Exercício SBBR → SBGO reiniciado na cabeceira 11L de Brasília.');notify('scenario');return state();}
  function stageEndpoint(role,ident){
    const current=plan(),airport=point(ident);
    if(!['origin','destination'].includes(role)||airport?.type!=='Airport')throw Error('Selecione um aeródromo cadastrado.');
    const origin=role==='origin',opposite=origin?(current.route.length>1?current.route.at(-1):null):current.route[0];
    if(!origin&&!opposite)throw Error('Selecione a origem primeiro.');
    if(airport.id===opposite||current.route.slice(1,-1).includes(airport.id))throw Error('Selecione um aeródromo distinto.');
    const before=origin?current.route[0]:current.route.length>1?current.route.at(-1):null;
    if(airport.id===before)return;
    const draft=begin(before?0:1);cancelParallel(draft);
    for(const kind of origin?['Departure']:['Arrival','Approach'])removeGroup(draft,kind);
    if(draft.airportRunways)delete draft.airportRunways[role];
    if(!origin)delete draft.alternate;
    if(before)draft.route[origin?0:draft.route.length-1]=airport.id;else draft.route.push(airport.id);
    if(!draft.leg||!draft.route.includes(draft.leg)){
      draft.leg=draft.route[1]||null;draft.direct=null;draft.finished=!draft.leg;draft.navEdited=true;
    }
    sanitize(draft);selected=airport.id;
    setStatus(origin?'Origem em MOD. Selecione a cabeceira de partida.':'Destino em MOD.');
  }
  function armOriginNomination(){
    let powered=false,timer;
    function power(){
      const on=globalThis.AirframeSim?.powered?.('SDU1')!==false||globalThis.AirframeSim?.powered?.('SDU2')!==false;
      if(on===powered)return;
      clearTimeout(timer);powered=on;if(!on)return;
      originTouched=false;
      timer=setTimeout(()=>{
        if(originTouched||active.route.length||mod||!globalThis.FlightDeck?.state?.onGround||!navigable(position))return;
        const nearest=nearestAirports(position,1)[0];
        if(!nearest||courseDistance(position,nearest).distance>200||!point(nearest.id))return;
        active.route=[nearest.id];active.leg=null;active.finished=true;selected=nearest.id;notify('plan','origin');
      },20000);
    }
    power();window.addEventListener('airframe-change',power);
  }
  if(globalThis.document)window.addEventListener('load',armOriginNomination,{once:true});
  function clearForInitialization(){
    active={route:[],direct:null,leg:null,constraints:{},holds:{},proc:{}};mod=null;undo=[];selected=null;graphicalEdit=null;previewOnly=false;
    for(const key of kinds)delete drafts[key];clearNavigation();purgeOffsetPoints();notify('plan');
  }
  function initialize(origin,destination,options={}) {
    origin=point(origin)?.id;destination=point(destination)?.id;
    if(point(origin)?.type!=="Airport"||point(destination)?.type!=="Airport"||origin===destination)throw Error("Aeroportos do cenário inválidos.");
    if(mod)throw Error("Há uma modificação pendente.");
    if(active.route[0]===origin&&active.route.at(-1)===destination)return;
    active={route:[origin,destination],leg:destination,direct:null,holds:{},constraints:{},proc:{}};selected=destination;undo=[];
    for(const key of kinds)delete drafts[key];clearNavigation();if(!options.keepPosition){const start=departureRunway();resetPosition(Number.isFinite(start?.x)?start:point(origin));}notify("initialize");
  }
  function scenery(){
    const extra=[
      {...local(-(15+52/60+50.41/3600),-(47+56/60+23.96/3600)),id:'11R',trueHeading:86.20,elevationFt:3497.6},
      {...local(-(15+52/60+43.62/3600),-(47+54/60+38.33/3600)),id:'29L',trueHeading:266.19,elevationFt:3422}
    ];
    const airports=Object.keys(rules).map(airport=>{
      const runways=rules[airport].runways.map((id,run)=>threshold({airport,run,runway:id}));
      if(airport==='SBBR')runways.push(...extra.map(r=>({...r,airport,lengthM:3300,widthM:45})));
      return {...point(airport),runways};
    });
    const activeAirports=new Set([active.route[0],active.route.at(-1),active.direct,selected]);
    for(const airport of activeAirports){
      if(!airport||rules[airport]||point(airport)?.type!=='Airport')continue;
      const ends=airportRunways(airport),paired=[],seen=new Set();
      for(const end of ends){
        if(seen.has(end.id)||!Number.isFinite(end.x))continue;
        const other=ends.find(r=>r.id===end.opposite&&Number.isFinite(r.x));
        if(!other)continue;
        paired.push(end,other);seen.add(end.id);seen.add(other.id);
      }
      if(paired.length)airports.push({...point(airport),runways:paired});
    }
    return {airports};
  }
  function destinationRunway(){return selectedRunway('destination');}
  function startFinal(options={}){
    if(!options||typeof options!=='object')return null;
    const dest=active.route.at(-1),existing=active.proc.Approach;
    if(!rules[dest])return null;
    const type=options.type??(existing?.variant===2?'ILS':'RNAV');
    if(!['ILS','RNAV'].includes(type))return null;
    const distance=options.distanceNm??7;
    if(!Number.isFinite(distance)||distance<=0||distance>18)return null;
    const id=options.runway??destinationRunway().id,run=rules[dest].runways.indexOf(id);
    if(run<0)return null;
    const proc=makeProcedure('Approach',dest,type==='ILS'?2:0,run,existing?.transitionIndex||0);
    const thr=threshold(proc),newPosition=fromCourse(thr,thr.trueHeading+180,distance);
    removeGroup(active,'Approach');active.route.splice(active.route.length-1,0,...proc.fixes);active.proc.Approach=proc;
    mod=null;undo=[];active.finished=false;active.direct=null;active.directStop=false;active.vectors=false;active.approachMode='VTF ACTIVE';delete active.navEdited;
    active.leg=distance>dist(point(proc.fixes.at(-1)),thr)?proc.fixes.at(-1):dest;
    for(const k of kinds)delete drafts[k];selected=active.leg;position=newPosition;trackTrue=thr.trueHeading;distanceFlown=0;simTime=0;groundspeed=0;clearNavigation();
    setStatus('Cenário de final '+type+' · '+dest+' RWY '+id+'.');notify('final');return state();
  }
  function snapshot(){
    return structuredClone({version:1,active,mod,undo,points,fixes,position,navigation,selected,zoom:48/rangeNm,rangeNm,mapSettings:{basemap,headingRing,detail,vsdInset},orientation,mapCenter,layers:activeLayer,distanceFlown,simTime,groundspeed,trackTrue});
  }
  const isPosition=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.abs(p.x)<30000&&Math.abs(p.y)<30000;
  const isStoredPoint=p=>p&&(p.coded&&p.procedure&&p.discontinuity===true||isPosition(p));
  const restorePoint=p=>p.discontinuity?{...p}:{...p,...geo(p.x,p.y)};
  const isRecord=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  const allowedId=id=>typeof id==='string'&&/^[A-Z0-9][A-Z0-9-]{0,11}$/.test(id);
  function validLegRestriction(r){
    return isRecord(r)&&(!Object.hasOwn(r,'speed')||Number.isInteger(r.speed)&&r.speed>0&&r.speed<=999)&&
      (!Object.hasOwn(r,'fpa')||Number.isFinite(r.fpa)&&r.fpa<=0&&r.fpa>-90)&&
      (!Object.hasOwn(r,'altType')||['At','At or Above','At or Below','Between'].includes(r.altType))&&
      (!Object.hasOwn(r,'speedType')||['At','At or Above','At or Below'].includes(r.speedType))&&
      (r.altType==='Between'?Number.isInteger(r.lower)&&r.lower>=0&&r.lower<=30000:!Object.hasOwn(r,'lower'));
  }
  function validPlan(p,ids){
    if(!isRecord(p)||!Array.isArray(p.route)||!p.route.every(id=>ids.has(id)))return false;
    if(p.route.length===1&&(p.leg!=null||p.direct!=null))return false;
    if(p.alternate!=null){
      const alt=p.alternate;
      if(!isRecord(alt)||alt.alternate!=null||!Array.isArray(alt.route)||alt.route.length<2||
          alt.route[0]!==p.route.at(-1)||alt.route[0]===alt.route.at(-1)||
          !Array.isArray(alt.waypoints)||!alt.waypoints.every(w=>allowedId(w?.id)&&isStoredPoint(w)))return false;
      const altIds=new Set([...ids,...alt.waypoints.map(w=>w.id)]);
      if(!validPlan({...alt,proc:alt.proc||{},constraints:alt.constraints||{},holds:alt.holds||{}},altIds))return false;
    }
    if(!p.route.length&&(p.leg!=null||p.direct!=null))return false;
    if(p.direct!=null&&!ids.has(p.direct)||p.leg!=null&&!ids.has(p.leg))return false;
    if(p.preservedLeg && (!ids.has(p.preservedLeg.target)||!isPosition(p.preservedLeg.from)))return false;
    if(!isRecord(p.constraints)||!isRecord(p.holds)||!isRecord(p.proc))return false;
    if(p.airportRunways!==undefined&&(!isRecord(p.airportRunways)||!Object.entries(p.airportRunways).every(([role,r])=>
      ['origin','destination'].includes(role)&&r&&allowedId(r.airport)&&typeof r.id==='string'&&r.id.length<=12)))return false;
    if(p.legRestrictions!==undefined&&(!isRecord(p.legRestrictions)||!Object.entries(p.legRestrictions).every(([id,r])=>ids.has(id)&&validLegRestriction(r))))return false;
    if(p.headings!==undefined&&(!isRecord(p.headings)||!Object.entries(p.headings).every(([id,h])=>ids.has(id)&&(p.route.includes(id)||p.preservedLeg?.target===id)&&Number.isInteger(h)&&h>=0&&h<360)))return false;
    if(p.directCourse!==undefined&&(!Number.isInteger(p.directCourse)||p.directCourse<0||p.directCourse>=360))return false;
    if(p.abeamPath!==undefined&&(!Array.isArray(p.abeamPath)||p.abeamPath.length<2||!p.abeamPath.every(id=>ids.has(id)&&p.route.includes(id))))return false;
    if(p.parallelOffset!==undefined){
      const q=p.parallelOffset;
      if(!isRecord(q)||!Array.isArray(q.anchors)||!Array.isArray(q.ids)||q.anchors.length<2||q.ids.length!==q.anchors.length||!q.anchors.every(id=>ids.has(id))||!q.ids.every(id=>ids.has(id)&&p.route.includes(id))||!Number.isFinite(q.distance)||q.distance<1||q.distance>50||!Number.isFinite(q.angle)||q.angle<=0||q.angle>90||!['Left','Right'].includes(q.side))return false;
    }
    if(p.airways!==undefined&&(!Array.isArray(p.airways)||!p.airways.every(v=>v&&(Object.hasOwn(trainingAirways,v.name)||/^[A-Z0-9]{1,12}$/.test(v.name)&&/^\d{4}$/.test(v.cycle))&&Array.isArray(v.legs)&&v.legs.length>=2&&v.legs[0]===v.entry&&v.legs.at(-1)===v.exit&&v.legs.every(id=>ids.has(id))&&contiguous(p.route,v.legs)&&Array.isArray(v.inserted)&&v.inserted.every(id=>v.legs.includes(id)))))return false;
    if(p.flyOver!==undefined&&(!isRecord(p.flyOver)||!Object.entries(p.flyOver).every(([id,on])=>(p.route.includes(id)||p.parallelOffset?.anchors.includes(id))&&on===true)))return false;
    if(!Object.entries(p.constraints).every(([id,n])=>ids.has(id)&&Number.isFinite(n)&&n>=0&&n<=30000))return false;
    if(!Object.entries(p.holds).every(([id,h])=>ids.has(id)&&h&&Number.isFinite(h.course)&&h.course>=0&&h.course<360&&['Left','Right'].includes(h.turn)&&(h.legType===undefined||['Time','Distance'].includes(h.legType))&&(h.seconds===undefined||Number.isInteger(h.seconds)&&h.seconds>0)&&(h.distance===undefined||Number.isFinite(h.distance)&&h.distance>0)))return false;
    return Object.entries(p.proc).every(([type,proc])=>kinds.includes(type)&&isRecord(proc)&&Array.isArray(proc.fixes)&&proc.fixes.length>0&&proc.fixes.every(id=>ids.has(id))&&
      typeof proc.name==='string'&&(proc.coded?
        !!proc.airport&&proc.airport===(type==='Departure'?p.route[0]:p.route.at(-1))&&contiguous(p.route,proc.fixes)&&
        Array.isArray(proc.legs)&&proc.legs.length===proc.fixes.length&&proc.legs.every(l=>isRecord(l)&&typeof l.path==='string')&&Array.isArray(proc.missedLegs):
        !proc.airport||rules[proc.airport]&&[0,1].includes(proc.run)));
  }
  function restore(value){
    if(!isRecord(value)||value.version!==1)return false;
    let s;try{s=structuredClone(value);}catch{return false;}
    if(!Array.isArray(s.points)||!s.points.length||s.points.length>10000||!s.points.every(p=>isStoredPoint(p)&&allowedId(p.id)))return false;
    const ids=new Set(s.points.map(p=>p.id));if(ids.size!==s.points.length||!ids.has('SBBR')||!ids.has('SBGO'))return false;
    if(!validPlan(s.active,ids)||(s.mod!==null&&!validPlan(s.mod,ids))||!Array.isArray(s.undo)||!s.undo.every(p=>validPlan(p,ids)))return false;
    const nav=s.navigation;
    if(!isPosition(s.position)||!isRecord(nav)||!isPosition(nav.from)||typeof nav.suspended!=='boolean'||typeof nav.passed!=='boolean')return false;
    if(nav.obsMag!==null&&(!Number.isInteger(nav.obsMag)||nav.obsMag<0||nav.obsMag>359))return false;
    if(nav.holding){const h=nav.holding;if(!ids.has(h.fix)||!Array.isArray(h.nodes)||!h.nodes.length||!h.nodes.every(n=>isPosition(n)&&n.id===h.fix&&typeof n.phase==='string')||!Number.isInteger(h.index)||h.index<0||h.index>=h.nodes.length||!Number.isInteger(h.laps)||h.laps<0||typeof h.exitPending!=='boolean')return false;}
    if(s.selected!=null&&!allowedId(s.selected)||![s.distanceFlown,s.simTime,s.groundspeed,s.trackTrue,s.zoom].every(n=>Number.isFinite(n)&&n>=0)||s.zoom<=0||s.trackTrue>360)return false;
    if(s.rangeNm!==undefined&&!mapRanges.includes(s.rangeNm)||s.rangeNm===undefined&&(s.zoom<.35||s.zoom>8))return false;
    if(s.mapSettings!==undefined&&(!isRecord(s.mapSettings)||!['Off','Topo'].includes(s.mapSettings.basemap)||typeof s.mapSettings.headingRing!=='boolean'))return false;
    if(s.mapSettings?.detail!==undefined&&(!Number.isFinite(s.mapSettings.detail)||s.mapSettings.detail<0||s.mapSettings.detail>100)||
       s.mapSettings?.vsdInset!==undefined&&typeof s.mapSettings.vsdInset!=='boolean')return false;
    if(!['North Up','Heading Up','Track Up'].includes(s.orientation)||!['Aeronave','Rota','Waypoint'].includes(s.mapCenter)||!isRecord(s.layers)||!Object.keys(activeLayer).every(k=>typeof s.layers[k]==='boolean'))return false;
    if(!Array.isArray(s.fixes)||!s.fixes.every(f=>isRecord(f)&&/^FIX-\d+$/.test(f.id)&&fixTypes.includes(f.type)&&Number.isFinite(f.value)&&(!f.ref||allowedId(f.ref))))return false;
    points.splice(0,points.length,...s.points.map(restorePoint));fixes.splice(0,fixes.length,...s.fixes);
    graphicalEdit=null;active=s.active;mod=s.mod;undo=s.undo;modEditedAt=mod?Date.now():0;
    selected=ids.has(s.selected)?s.selected:(s.active.leg||s.active.route[0]);
    orientation=s.orientation;mapCenter=s.mapCenter;activeLayer=s.layers;
    if(s.rangeNm!==undefined)rangeNm=s.rangeNm;
    else{
      // Earlier snapshots scaled route-fit views to the route bounds; preserve that framing.
      const route=[s.position,...active.route.map(point),...(mod?.route||[]).map(point)].filter(navigable);
      const spanX=Math.max(...route.map(p=>p.x))-Math.min(...route.map(p=>p.x));
      const spanY=Math.max(...route.map(p=>p.y))-Math.min(...route.map(p=>p.y));
      const extent=mapCenter==='Rota'?Math.max(6,Math.hypot(spanX,spanY)/2):48;
      rangeNm=nearestRange(extent/s.zoom);
    }
    basemap=s.mapSettings?.basemap??'Off';headingRing=s.mapSettings?.headingRing??false;
    detail=s.mapSettings?.detail??100;vsdInset=s.mapSettings?.vsdInset??false;
    lastMapHeading=null;headingChangedAt=-Infinity;
    position=geo(s.position.x,s.position.y);Object.assign(navigation,nav);distanceFlown=s.distanceFlown;simTime=s.simTime;groundspeed=s.groundspeed;trackTrue=s.trackTrue;
    for(const k of kinds)delete drafts[k];previewOnly=false;setStatus('Voo restaurado.');if(mapHost?.isConnected)drawUI(mapHost,currentApp);notify('restore');return true;
  }
  function refreshMap(){if(!mapHost?.isConnected)return;updateReadouts();const preview=uiById(mapHost,'proc-map');if(preview)plot(preview,'Map',chosen());}
  function registerEntryPoint(w){
    if(!allowedId(w?.id)||!coordinatesAvailable(w.lat,w.lon))throw Error('Posição ou identificador do waypoint inválido.');
    const prior=point(w.id);
    if(prior){
      if(!navigable(prior)||Math.abs(prior.lat-w.lat)>0.00002||Math.abs(prior.lon-w.lon)>0.00002)throw Error('Há outro waypoint com este identificador.');
      return prior;
    }
    const item={...w,entryPoint:true,...local(w.lat,w.lon)};
    points.push(item);return item;
  }
  function storeEntryUsers(waypoints){
    const created=waypoints.filter(w=>w.user&&w.entryPoint&&/^[A-Z0-9]{1,5}$/.test(w.id));
    if(!created.length)return true;
    for(const w of created)registerEntryPoint(w);
    return saveList(userStorage,points.filter(w=>isUser(w)&&/^[A-Z0-9]{1,5}$/.test(w.id)));
  }
  function stageEntryRoute(value){
    const p=plan(),record=value.record;
    if(!record||JSON.stringify(value.expected)!==JSON.stringify(p.route))throw Error('O plano mudou. Confira a inserção novamente.');
    const next=value.create?{leg:record.route[1],direct:null,navEdited:true,holds:{},proc:{},constraints:{}}:structuredClone(p);
    next.route=[...record.route];next.airways=structuredClone(record.airways||[]);
    if(value.arrival){
      for(const prop of ['proc','constraints','legRestrictions','airportRunways'])next[prop]=structuredClone(record[prop]||{});
      if(!next.direct&&!next.finished&&p.leg===p.route.at(-1)&&next.proc.Arrival)next.leg=next.proc.Arrival.fixes[0];
    }
    const registry=new Map((record.waypoints||[]).map(w=>[w.id,w]));
    for(const id of next.route){
      const w=registry.get(id),existing=point(id);
      if(!existing&&!isStoredPoint(w)||w&&existing&&(!!existing.discontinuity!==!!w.discontinuity||dist(existing,w)>.01))
        throw Error('Posição incompatível no plano: '+id);
    }
    checkPlanCapacity(next,plan());
    if(!validPlan(next,new Set([...points.map(w=>w.id),...registry.keys()])))throw Error('Confira a sequência e as restrições do plano.');
    begin();
    for(const id of next.route)if(!points.some(w=>w.id===id))points.push(restorePoint(registry.get(id)));
    mod=next;selected=value.selected||next.route[1];setStatus('Rota inserida em MOD.');
  }
  // Commands used by the touch targets on the original SDU pages.
  // Edit a detached route using the same geometry and procedure protections as the primary plan.
  function createReference(kind,reference,options={}){
    if(!navigable(reference))throw Error('Selecione um waypoint com posição.');
    const stored=point(reference.id);
    if(stored && (!navigable(stored) || dist(reference,stored)>.01))throw Error('Referência ambígua.');
    if(kind==='user'){
      const id=String(options.ident||'').trim().toUpperCase(),course=Number(options.course),distance=Number(options.distance);
      if(!/^[A-Z0-9]{1,5}$/.test(id)||point(id)||!Number.isFinite(course)||course<0||course>360||
        !Number.isFinite(distance)||distance<0||distance>3000)throw Error('Confira o identificador, radial e distância.');
      points.push({id,type:'User',user:true,...fromCourse(reference,course,distance)});saveList(userStorage,points.filter(isUser));return id;
    }
    const type=options.type,value=Number(options.value);
    if(!['Abeam','Distance','Radial'].includes(type)||!Number.isFinite(value)||value<0||value>(type==='Distance'?3000:360))throw Error('Confira a definição do fix.');
    let serial=0,id;
    do{id='FIX-'+String(serial++).padStart(2,'0');}while(fixes.some(f=>f.id===id)||point(id));
    if(!stored)points.push({...reference});
    fixes.push({id,type,ref:reference.id,value});saveList(fixStorage,fixes);return id;
  }
  function editWaypointRecord(record,name,value={}) {
    if(detachedRoute || !Array.isArray(record?.route))throw Error('Plano indisponível.');
    const p=structuredClone(record), oldSelection=selected,oldStatus=status;
    p.waypoints||=[];p.holds||={};p.constraints||={};p.proc||={};p.leg||=p.route[1];
    detachedRoute=p;
    // Independent standby and active edits can both create the first HD, AT or PO waypoint.
    detachedKey=codedId(JSON.stringify([p.route,name,value])).slice(2,8);
    const id=value.id;
    try {
      if(!p.route.includes(id))throw Error('O waypoint já não pertence ao plano.');
      switch(name){
        case 'remove':
          if(!p.route.slice(1,-1).includes(id))throw Error('Selecione um waypoint intermediário.');
          removePoint(id);break;
        case 'flyOver':markFlyOver(id);break;
        case 'headingLeg':stageHeadingLeg(id,value.heading);break;
        case 'alongTrack':addAlongTrack(id,value.distance);break;
        case 'parallelOffset':addParallel(value);break;
        case 'cancelParallel':cancelParallel(p);break;
        case 'loadAirway':loadAirway({...value,entry:id});break;
        case 'loadHold':
          if(!navigable(point(id))||!Number.isInteger(value.course)||value.course<0||value.course>359||
            !['Left','Right'].includes(value.turn)||!['Time','Distance'].includes(value.legType)||
            !Number.isInteger(value.seconds)||value.seconds<=0||!Number.isFinite(value.distance)||value.distance<=0)throw Error('Confira os parâmetros de espera.');
          p.holds[id]={course:value.course,turn:value.turn,legType:value.legType,seconds:value.seconds,distance:value.distance};break;
        case 'removeHold':delete p.holds[id];break;
        default:throw Error('Operação indisponível neste plano.');
      }
      sanitize(p);
      p.waypoints=[...new Set([...p.route,...(p.parallelOffset?.anchors||[])])].map(point).filter(Boolean).map(w=>({...w}));
      checkPlanCapacity(p,record);
      return p;
    }finally{detachedRoute=null;detachedKey='';selected=oldSelection;status=oldStatus;}
  }
  function validateAlternate(base,record){
    const route=record?.route;
    if(!Array.isArray(route)||route.length<2||route.length>1000||route[0]!==base.route.at(-1)||route.at(-1)===route[0])throw Error('Confira o destino primário e o alternativo.');
    if(!Array.isArray(record.waypoints)||!record.waypoints.every(w=>allowedId(w?.id)&&isStoredPoint(w)))throw Error('Coordenadas inválidas no alternativo.');
    const stored=new Map(record.waypoints.map(w=>[w.id,w]));
    if(route.some(id=>!allowedId(id)||!isStoredPoint(stored.get(id)||point(id)))||point(route.at(-1))?.type!=='Airport')throw Error('A rota alternativa contém um waypoint indisponível.');
    const ownIds=new Set([...route,...stored.keys()]);
    if(record.alternate!=null || !validPlan({...record,proc:record.proc||{},holds:record.holds||{},constraints:record.constraints||{}},ownIds))throw Error('Dados do plano alternativo incompatíveis.');
    checkPlanCapacity({...base,alternate:record},base);
  }
  function setAlternate(record){
    if(record)validateAlternate(plan(),record);
    const p=begin();p.alternate=record?structuredClone(record):null;
    setStatus(record?'Destino alternativo em MOD.':'Alternativo removido em MOD.');
  }
  function activateAlternate(){
    const base=plan(),alt=base.alternate;validateAlternate(base,alt);
    const stored=new Map((alt.waypoints||[]).map(w=>[w.id,w]));
    for(const id of alt.route){
      const existing=point(id),saved=stored.get(id);
      if(existing && saved && (!!existing.discontinuity!==!!saved.discontinuity || (navigable(existing)&&dist(existing,saved)>.01)))throw Error('Conflito de posição no alternativo: '+id);
    }
    const promoted={...structuredClone(alt),alternate:null,leg:alt.route[1],direct:alt.route[1],navEdited:true,
      finished:false,directStop:false,holds:structuredClone(alt.holds||{}),constraints:{...alt.constraints},proc:structuredClone(alt.proc||{})};
    if(!navigable(stored.get(promoted.leg)||point(promoted.leg)))throw Error('O primeiro trecho alternativo exige seleção de uma perna com posição.');
    checkPlanCapacity(promoted,base);
    begin();
    for(const w of stored.values())if(!point(w.id))points.push({...w});
    mod=promoted;selected=mod.leg;setStatus('Desvio para o plano alternativo em MOD.');
  }
  function control(name,value={}) {
    const rawId=String(value.id||'').trim().toUpperCase(),id=point(rawId)?.id||rawId,p=plan();
    if(name==='planAirport'){stageEndpoint(value.role,value.id);
    }else if(name==='select'||name==='direct'||name==='insert'){
      if(!point(id))throw Error('Waypoint indisponível na base de estudo.');
      if(name==='insert'){
        if(p.route.includes(id))throw Error('O waypoint já consta no plano.');
        const ref=value.ref||p.route.at(-1);
        if(!p.route.includes(ref)||value.side==='after'&&ref===p.route.at(-1)||value.side!=='after'&&ref===p.route[0])throw Error('Selecione uma perna entre a origem e o destino.');
        selected=ref;insertPoint(id,value.side==='after'?'after':'before');
      }else{
        if(name==='direct'){
          const anchor=value.anchor??(p.route.includes(id)?id:'DISCON');
          if(anchor!=='DISCON'&&!(anchor==='DEST'&&!p.route.includes(id)&&point(id).type==='Airport')&&!(p.route.includes(id)?anchor===id:p.route.slice(1).includes(anchor)))throw Error('Selecione um ponto válido para sequenciar o Direct-To.');
          stageDirect(id,anchor,value.course??null,!!value.abeam);
          selected=id;
        }else selected=id;
      }
    }else if(name==='legRestriction'){
      if(!p.route.includes(id))throw Error('Selecione um waypoint do plano.');
      const altitude=value.altitude;
      if(altitude!==undefined&&altitude!==null&&(!Number.isInteger(altitude)||altitude<0||altitude>30000))throw Error('Altitude fora do intervalo do treinador.');
      const next={...p.legRestrictions?.[id]};
      for(const field of ['speed','fpa','altType','lower','speedType']){
        if(value[field]===null)delete next[field];else if(value[field]!==undefined)next[field]=value[field];
      }
      if(altitude===null){delete next.altType;delete next.lower;}
      if(value.speed===null)delete next.speedType;
      if(next.altType!=='Between')delete next.lower;
      if(!validLegRestriction(next)||next.altType==='Between'&&!(next.lower<(altitude??p.constraints[id])))throw Error('Confira a velocidade e o ângulo de trajetória.');
      const edit=begin();
      if(altitude===null)delete edit.constraints[id];else if(altitude!==undefined)edit.constraints[id]=altitude;
      edit.legRestrictions||={};
      if(Object.keys(next).length)edit.legRestrictions[id]=next;else delete edit.legRestrictions[id];
    }else if(name==='setAlternate'){setAlternate(value.record);
    }else if(name==='activateAlternate'){activateAlternate();
    }else if(name==='removeAndActivate'){
      const next=value.next;
      if(!p.route.slice(1,-1).includes(id)||point(id)?.coded||id===next||!p.route.slice(1).includes(next)||!navigable(point(next)))throw Error('Selecione outra perna com posição.');
      removePoint(id);
      const edit=plan();edit.leg=next;edit.direct=null;edit.finished=false;edit.navEdited=true;edit.directStop=false;selected=next;
    }else if(name==='airportRunway'){stageRunway(value.role,id,value.runway);
    }else if(name==='returnAirport'){
      if(point(id)?.type!=='Airport')throw Error('Selecione um aeroporto disponível na bancada.');
      stageDirect(id,'DEST');plan().directStop=true;
    }else if(name==='loadAirway'){loadAirway(value);
    }else if(name==='removeAirway'){removeAirway(value);
    }else if(name==='headingLeg'){stageHeadingLeg(id,value.heading);
    }else if(name==='routeEntry'){stageEntryRoute(value);
    }else if(name==='clearActivePlan'){
      const draft=begin();Object.keys(draft).forEach(key=>delete draft[key]);
      Object.assign(draft,{route:[],leg:null,direct:null,holds:{},constraints:{},proc:{},navEdited:true});
    }else if(name==='standbyRoute'){
      const {route,waypoints=[],headings={}}=value;
      if(!isRecord(headings)||!Object.entries(headings).every(([id,h])=>Array.isArray(route)&&route.includes(id)&&Number.isInteger(h)&&h>=0&&h<360))throw Error('Rumo MANSEQ inválido na rota standby.');
      if(!Array.isArray(route)||route.length<2||route.length>1000||!route.every(allowedId)||!Array.isArray(waypoints))throw Error('A rota standby não contém uma sequência válida.');
      const missing=new Map();
      const referenceIds=new Set([...route,...(value.parallelOffset?.anchors||[])]);
      for(const ident of referenceIds){
        const saved=waypoints.find(w=>w?.id===ident),existing=point(ident);
        if(existing){
          if(saved&&(!isStoredPoint(saved)||!!existing.discontinuity!==!!saved.discontinuity||dist(existing,saved)>.01||saved.coded&&existing.codedKey!==saved.codedKey))throw Error('As coordenadas de '+ident+' divergem da rota armazenada.');
        }else{
          if(!isStoredPoint(saved))throw Error('Waypoint indisponível na rota standby: '+ident);
          if(saved.coded||saved.entryPoint||saved.parallelRef||saved.offsetRef||saved.navFix){missing.set(ident,restorePoint(saved));continue;}
          const heading=Object.hasOwn(headings,ident);
          missing.set(ident,{id:ident,type:heading?'Heading Leg':saved.national&&saved.type==='Airport'?'Airport':'Stored waypoint',...(saved.national&&saved.type==='Airport'?{national:true}:{}),...(heading?{headingLeg:true,calculated:true,offsetLabel:'MANSEQ'}:{}),name:String(saved.name||ident),...geo(saved.x,saved.y)});
        }
      }
      const savedPlan={route:[...route],leg:route[1],direct:null,headings:{...headings},navEdited:true,
        holds:structuredClone(value.holds||{}),constraints:{...value.constraints},legRestrictions:structuredClone(value.legRestrictions||{}),
        proc:structuredClone(value.proc||{}),airportRunways:structuredClone(value.airportRunways||{}),airways:structuredClone(value.airways||[]),flyOver:{...value.flyOver}};
      if(value.alternate){validateAlternate(savedPlan,value.alternate);savedPlan.alternate=structuredClone(value.alternate);}
      checkPlanCapacity(savedPlan,plan());
      if(value.parallelOffset)savedPlan.parallelOffset=structuredClone(value.parallelOffset);
      if(value.preserveActiveGuidance&&active.route.length){
        savedPlan.preserveActiveGuidance=true;retainCurrentGuidance(savedPlan);
      }
      if(value.directTarget){
        const target=route.indexOf(value.directTarget);
        if(target<0||!navigable(missing.get(value.directTarget)||point(value.directTarget)))throw Error('P.POS Link indisponível.');
        savedPlan.leg=value.directTarget;savedPlan.direct=value.directTarget;savedPlan.navEdited=true;
      }
      if(!validPlan(savedPlan,new Set([...points.map(w=>w.id),...missing.keys()])))throw Error('Dados do plano standby incompatíveis.');
      begin();
      points.push(...missing.values());
      mod=savedPlan;
      selected=savedPlan.direct||savedPlan.leg||route[1];setStatus('Rota standby em MOD.');
    }else if(name==='parallelOffset'){addParallel(value);
    }else if(name==='cancelParallel'){
      if(!p.parallelOffset)throw Error('Não há Parallel Offset no plano.');
      cancelParallel(begin());
    }else if(name==='flyOver'){markFlyOver(id);
    }else if(name==='alongTrack'){addAlongTrack(id,value.distance);
    }else if(name==='activateLeg'){
      if(!p.route.slice(1).includes(id))throw Error('Selecione uma perna após a origem.');
      activateLeg(id);
    }else if(name==='remove'){
      if(!p.route.slice(1,-1).includes(id))throw Error('Selecione um waypoint intermediário.');
      removePoint(id);
    }else if(name==='execute'){
      if(!mod)throw Error('Não há modificação pendente.');
      execute();
    }else if(name==='undo'){
      if(!undo.length)throw Error('Não há edição para desfazer.');
      undoChange();
    }else if(name==='discard'){
      graphicalEdit=null;mod=null;undo=[];
    }else if(name==='loadHold'){
      const {course,turn,legType,seconds,distance}=value;
      if(!p.route.includes(id)||!Number.isInteger(course)||course<0||course>=360||!['Left','Right'].includes(turn)||
        !['Time','Distance'].includes(legType)||!(Number.isInteger(seconds)&&seconds>0)||!Number.isFinite(distance)||distance<=0)
        throw Error('Confira as seleções da espera.');
      begin().holds[id]={course,turn,legType,seconds,distance};
    }else if(name==='removeHold'){
      if(!p.holds[id])throw Error('Espera indisponível.');
      delete begin().holds[id];
    }else if(name==='exitHold'){
      if(navigation.holding?.fix!==id)throw Error('A espera selecionada precisa estar ativa.');
      navigation.holding.exitPending=true;
    }else if(name==='removeProcedure'){
      if(!kinds.includes(value.type)||!p.proc[value.type])throw Error('Procedimento indisponível.');
      updateProc(value.type,null);
    }else if(name==='prepareMissedApproach'){
      prepareMissedApproach();
    }else if(name==='loadCodedProcedure'){
      loadCoded(value.type||value.kind,value);
    }else if(name==='loadProcedure'){
      const type=value.type, index=value.variant??0, run=value.run??0, transition=value.transition??0;
      if(!kinds.includes(type)||!Number.isInteger(index)||index<0||index>=labels[type].length||![run,transition].every(k=>k===0||k===1))throw Error('Seleção de procedimento inválida.');
      const airport=value.airport??(type==='Departure'?p.route[0]:p.route.at(-1));
      if(!Object.hasOwn(rules,airport))throw Error('Não há procedimentos de estudo para este aeroporto.');
      const minimum=value.minimum??null,mode=value.mode??'BARO';
      if(!['BARO','RA'].includes(mode)||minimum!==null&&(!Number.isInteger(minimum)||minimum<0||minimum>20000))throw Error('Mínimos inválidos.');
      updateProc(type,makeProcedure(type,airport,index,run,transition,minimum,mode));
    }else if(name==='activateApproach'||name==='vectors'){
      if(!p.proc.Approach)throw Error('Carregue uma aproximação primeiro.');
      activateApproach(name==='vectors');
    }else throw Error('Comando FMS indisponível.');
    purgeOffsetPoints();if(mapHost?.isConnected)drawUI(mapHost,currentApp);
    notify('plan',name);return state();
  }
  const frequencies=id=>(airportData[id]?.frequencies||[]).map(([name,frequency])=>({name,frequency}));
  function setMapLayer(key,on){
    if(!Object.hasOwn(activeLayer,key)||typeof on!=="boolean")return false;
    activeLayer[key]=on;refreshMap();notify('map');globalThis.Studio?.refresh?.();return true;
  }
  window.FlightSuite={createReference,editWaypointRecord,checkPlanCapacity,storeEntryUsers,registerEntryPoint,editCodedStandby,lookupWaypoint:point,courseDistance,moveNational:(p,heading,distance)=>sphericalStep(geo(p.x,p.y),heading,distance),lookupAirport:id=>{const p=point(id);return p?.type==='Airport'?p:null;},searchWaypoints,nearestAirports,airportRunways,bindMapRange,mapViewportHeight,orientationBox,cycleOrientation,setMapSettings,changeMapRange,clearForInitialization,previewParallel:parallelGeometry,procedureCatalog:(type,airport)=>Object.hasOwn(labels,type)&&Object.hasOwn(rules,airport)?[...labels[type]]:[],mapHit,mountRadial,openMapRadial,trainingChart:(type,airport,variant=0,run=0,transition=0)=>labels[type]?.[variant]&&rules[airport]?.runways[run]&&[0,1].includes(transition)?makeProcedure(type,airport,variant,run,transition,null,'BARO',true):null,trainingRunways:airportRunways,exerciseRunways:airport=>(rules[airport]?.runways||[]).map((id,i)=>threshold({airport,run:i,runway:id})),abeamCrossings,airwayCatalog:()=>structuredClone(trainingAirways),setMapLayer,state,control,snapshot,restore,startFinal,scenery,projectGeo:local,frequencies,initialize,mount:drawUI,plot,plotInContext,advance,refreshMap,updatePosition,resetPosition,startScenario,stageReturn,setSuspended,setObsCourse};
})();
