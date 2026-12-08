/* PC-12 PRO Pilot's Guide Rev A, pp. 290–295, 302–313, 387–388.
   Live pages use the FMS. The illustrated discontinuities use isolated figure data. */
globalThis.GuideFlightPlan=(()=>{
  'use strict';
  const examples=new Set(['5-146','5-159','5-160','5-161']);
  const has=id=>examples.has(id)||['5-80','5-81','5-92','5-98','5-99'].includes(id);
  const views=new Map(),shells=new WeakSet();
  let context={id:null,example:null};
  const live={slot:null,folded:new Set(),standbySelected:null};
  const empty='– – –',finite=Number.isFinite;
  const esc=x=>String(x??'').replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]));
  const symbol=n=>globalThis.ManualSymbols?.markup(n)||esc(n);
  const key=(cmd,label,html,cls='',disabled=false)=>'<button type="button" data-fpl="'+esc(cmd)+'"'+(cmd==='close-plans'?' data-sdu-back aria-expanded="true"':cmd==='plans'?' aria-expanded="false"':'')+' aria-label="'+esc(label)+'" class="'+cls+'"'+(disabled?' disabled':'')+'>'+(html??esc(label))+'</button>';
  const unit=(value,u)=>esc(value)+'<small>'+esc(u)+'</small>';
  const group=(id,label,sub='',action='')=>({type:'group',id,label,sub,action});
  const waypoint=(id,props={})=>({type:'waypoint',id,label:id,...props});
  function searchField(v,name,label,airportOnly=false){
    const list='gfp-options-'+v.uid+'-'+name;
    return '<label>'+esc(label)+'<input name="'+name+'" required data-lookup="'+(airportOnly?'airport':'waypoint')+'" list="'+list+'" maxlength="18" autocomplete="off"></label><datalist id="'+list+'"></datalist>';
  }
  function updateOptions(input){
    const service=globalThis.FlightSuite;
    const results=input.dataset.lookup==='airport'?globalThis.BrNav.search(input.value,20):service.searchWaypoints(input.value,20);
    const list=input.form?.querySelector('datalist[id="'+input.getAttribute('list')+'"]');
    if(list)list.replaceChildren(...results.map(p=>new Option([p.name,p.city,p.type].filter(Boolean).join(' · '),p.id)));
  }
  const procKind={Departure:'SID',Arrival:'STAR',Approach:'IAC'};
  function openProcedures(v,options={}){
    return globalThis.BrSduProcedures.open(v.hooks,{standbySlot:live.slot,...options});
  }
  function makePlan(origin,destination,enroute){
    const suite=globalThis.FlightSuite;
    const endpoints=[origin,destination].map(id=>suite.lookupAirport(id));
    if(endpoints.some(p=>!p)||endpoints[0].id===endpoints[1].id)throw Error('Informe dois aeródromos distintos da base.');
    const middle=enroute.trim().toUpperCase().split(/[\s,]+/).filter(id=>id&&id!=='DCT').map(id=>{
      const point=suite.lookupWaypoint(id);
      if(!point||!finite(point.lat)||!finite(point.lon)||point.coded)throw Error('Identificador ausente ou ambíguo: '+id);
      return point;
    });
    const waypoints=[endpoints[0],...middle,endpoints[1]],route=waypoints.map(p=>p.id);
    if(new Set(route).size!==route.length)throw Error('A rota contém identificadores repetidos.');
    return {route,waypoints};
  }
  const duration=seconds=>finite(seconds)?Math.floor(Math.round(seconds/60)/60)+':'+String(Math.round(seconds/60)%60).padStart(2,'0'):empty;
  const isPoint=p=>finite(p?.x)&&finite(p?.y)&&!p.discontinuity;
  function fixPresentation(point,leg,base,id){
    const path=leg?.path||point?.legType, role=String(leg?.role||'').toUpperCase();
    const turn=leg?.turn==='L'?'Left':leg?.turn==='R'?'Right':'';
    const ident=point?.offsetLabel||id;
    const navRole={FAF:'faf',MAP:'map',MAPT:'map',MAHP:'mahp',IAF:'iaf',IF:'if'}[role];
    const icon=point?.missed?'missed':navRole==='faf'?'faf':navRole==='map'?'mapfix':point?.type==='Airport'?'airport':
      point?.offsetRef?'offset':point?.flyOver||base.flyOver?.[id]?'flyover':
      /VOR|DME/.test(point?.name||'')?'vor':/NDB/.test(point?.name||'')?'ndb':point?.user?'user':'fix';
    const sub=navRole||(!isPoint(point)?'Manual Sequence':point?.offsetRef?point.offsetRef+' / '+point.offsetNm+' NM':point?.name||'');
    return {label:ident,icon,sub,supertext:path==='IF'?'From':path==='DF'?[turn,'Direct To'].filter(Boolean).join(' '):null};
  }
  const changed=(a,b)=>JSON.stringify(a??null)!==JSON.stringify(b??null);
  function alternateRows(base,points,activeAlternate){
    const alt=base.alternate;
    if(!alt?.route?.length)return [];
    const result=[{...group('alternate','Alternate Flight Plan',alt.route.at(-1),'alternate'),changed:changed(alt,activeAlternate)}];
    for(const p of alt.waypoints||[])points.set(p.id,p);
    let section;
    for(let i=1;i<alt.route.length;i++){
      const id=alt.route[i],p=points.get(id),previous=points.get(alt.route[i-1]);
      const proc=Object.entries(alt.proc||{}).find(([,v])=>v?.fixes?.includes(id));
      if(proc&&section!==proc[0]){result.push(group('alt-'+proc[0],proc[0],proc[1].name,'alternate'));section=proc[0];}
      const leg=proc?.[1].legs?.[proc[1].fixes.indexOf(id)],r=alt.legRestrictions?.[id]||{};
      const inv=isPoint(p)&&isPoint(previous)?globalThis.FlightSuite.courseDistance(previous,p):null;
      result.push(waypoint(id,{...fixPresentation(p,leg,alt,id),key:'alt:'+id,alternate:true,point:p,section:'alternate',
        breakBefore:i===1,alt:alt.constraints?.[id],...r,nm:inv?.distance.toFixed(1),course:inv?Math.round(inv.bearing)+'°'+(inv.trueCourse?'T':''):'',
        changed:!activeAlternate?.route?.includes(id)}));
    }
    return result;
  }
  function model(f=globalThis.FlightSuite.state(),slot=live.slot){
    const standby=slot!==null,record=standby?globalThis.NativeSDU.standbyPlan(slot):null;
    const base=standby?record||{route:[]}:f.mod||{...f,leg:f.activeLeg,proc:f.procedures,holds:f.hold};
    const proc=base.proc||{},route=base.route,points=new Map(f.points.map(p=>[p.id,p]));
    for(const p of record?.waypoints||[])points.set(p.id,p);
    const active=standby?null:f.direct||f.activeLeg,selected=standby?live.standbySelected:f.selected;
    const modified=Boolean(f.mod)&&!standby,pending=modified?(base.direct||base.leg):null;
    const systems=globalThis.AvionicsApp?.state?.systems,flow=Number(globalThis.PrimePages?.state?.plans?.Active?.vnav?.flow);
    const fuel=finite(systems?.fuelL)&&finite(systems?.fuelR)?systems.fuelL+systems.fuelR:null;
    const rows=[],activeGroup={current:null};
    const groupFor=id=>Object.keys(proc).find(k=>proc[k]?.fixes?.includes(id));
    const addGroup=k=>{
      const section=proc[k],label={Departure:'DEP',Arrival:'ARR',Approach:'APPR'}[k];
      rows.push(group(k,label+' '+section.airport,[section.name,section.runway?'RW'+section.runway:''].filter(Boolean).join(' '),k));
      rows.at(-1).changed=modified&&changed(section,f.procedures?.[k]);
      activeGroup.current=k;
    };
    const hasPosition=p=>finite(p?.x)&&finite(p?.y)&&!p.discontinuity;
    const arpOnly=i=>i===route.length-1&&proc.Approach?.fixes?.at(-1)===route[i-1]&&proc.Approach?.coded;
    const nmLeft=route.map(()=>null),timeLeg=route.map(()=>null);
    const at=standby?(record?.pposLink?.index??-1):route.indexOf(base.direct||base.leg||active);
    let from=f.position,flown=0;
    if(at>=0)for(let i=at;i<route.length;i++){
      const to=points.get(route[i]);
      if(!hasPosition(from)||!hasPosition(to)||arpOnly(i)||Number.isInteger(base.headings?.[route[i]])||base.discontinuities?.includes(route[i]))break;
      const nm=globalThis.FlightSuite.courseDistance(from,to).distance;
      flown+=nm;nmLeft[i]=flown;if(f.groundspeed>1)timeLeg[i]=nm/f.groundspeed*3600;from=to;
    }
    if(base.direct&&!route.includes(base.direct))rows.push(waypoint(base.direct,{sub:'Direct To',active:base.direct===active,point:points.get(base.direct)}));
    route.forEach((id,i)=>{
      const p=points.get(id),previous=points.get(route[i-1]);
      const section=groupFor(id),airway=(base.airways||[]).find(a=>a.legs.slice(1).includes(id));
      if(i===0){rows.push({...group('Origin','Origin',id,'origin'),runway:base.airportRunways?.origin?.id||proc.Departure?.runway});activeGroup.current='Origin';}
      else if(i===route.length-1){rows.push({id:'add',type:'add',label:'Add Waypoint or Route'});rows.push({...group('Destination','Destination',id,'dest'),runway:base.airportRunways?.destination?.id||proc.Approach?.runway||proc.Arrival?.runway});activeGroup.current='Destination';}
      else if(section&&section!==activeGroup.current)addGroup(section);
      else if(!section&&airway&&airway.name!==activeGroup.current){
        rows.push(group(airway.name,'Enroute Airway',airway.name+'   '+airway.exit,'airway'));activeGroup.current=airway.name;
      }else if(!section&&!airway)activeGroup.current=null;
      if(base.discontinuities?.includes(id)&&!p?.discontinuity)rows.push({type:'discon',id:'discon-'+id,label:'// Discontinuity',before:id});
      const link=hasPosition(p)&&hasPosition(previous)&&!arpOnly(i)&&!base.discontinuities?.includes(id)?
        globalThis.FlightSuite.courseDistance(previous,p):null;
      const nm=link?.distance,rest=base.legRestrictions?.[id]||{};
      const t=proc.Approach?.tempComp,adjusted=t?.enabled?t.altitudes?.[id]:undefined;
      const heading=base.headings?.[id],alt=finite(adjusted)?adjusted:base.constraints?.[id];
      const oldRest=f.legRestrictions?.[id]||{},inserted=modified&&!f.route.includes(id);
      const editedLeg=modified&&(inserted||f.headings?.[id]!==heading||f.flyOver?.[id]!==base.flyOver?.[id]);
      const altChanged=modified&&(f.constraints?.[id]!==base.constraints?.[id]||rest.altType!==oldRest.altType||rest.lower!==oldRest.lower);
      const speedChanged=modified&&(rest.fpa!==oldRest.fpa||rest.speed!==oldRest.speed||rest.speedType!==oldRest.speedType);
      const procRecord=proc[section],leg=procRecord?.legs?.[procRecord.fixes.indexOf(id)];
      if(p?.missed&&!points.get(route[i-1])?.missed)rows.push(group('missed','Missed Approach',procRecord?.name,'Approach'));
      if(standby&&record.pposLink?.target===id&&record.pposLink.index===i)rows.push({id:'ppos',type:'ppos',label:'P. POS',target:id});
      const presentation=fixPresentation(p,leg,base,id);
      const seconds=f.groundspeed>1&&finite(nmLeft[i])?nmLeft[i]/f.groundspeed*3600:null;
      const eta=finite(seconds)?new Date(Date.now()+seconds*1000).toISOString().substring(11,16):null;
      const estimatedFuel=finite(fuel)&&finite(seconds)&&flow>0?Math.round(fuel-flow*seconds/3600):null;
      const w=waypoint(id,{label:p?.offsetLabel||id,point:p,breakBefore:arpOnly(i)||p?.discontinuity,section:activeGroup.current,active:id===active,pending:id===pending&&id!==active,changed:editedLeg,altChanged,speedChanged,edgeChanged:modified&&f.route[f.route.indexOf(id)-1]!==route[i-1],selected:id===selected,
        course:finite(heading)?String(heading).padStart(3,'0')+'°':finite(nm)&&nm>.001?String(Math.round((link.bearing-(link.trueCourse?0:f.magneticVariation||0)+360)%360)||360).padStart(3,'0')+'°'+(link.trueCourse?'T':''):null,
        nm:finite(nm)?nm.toFixed(1):null,alt,altType:rest.altType,lower:rest.lower,fpa:rest.fpa,speed:rest.speed,speedType:rest.speedType,adjusted:finite(adjusted),remaining:nmLeft[i],
        ete:timeLeg[i],seconds,eta,estimatedFuel,
        sub:p?.discontinuity?'DISCONTINUITY · '+(p.legType||'MANUAL'):finite(heading)?'MANSEQ':p?.name||'',icon:p?.type==='Airport'?'airport':base.flyOver?.[id]?'flyover':'fix'});
      Object.assign(w,presentation);if(leg?.path==='DF'&&w.active)w.supertext=null;
      if(finite(heading))w.sub='Manual Sequence';
      rows.push(w);
      const hold=base.holds?.[id];
      if(hold)rows.push({...w,id:'hold-'+id,ref:id,label:w.label,sub:'HOLD',icon:'hold',type:'hold',course:hold.course+'°',nm:hold.legType==='Distance'?hold.distance:null});
    });
    for(const row of rows.filter(r=>r.type==='group'&&modified)){
      if(row.action==='origin'||row.action==='dest'){
        const origin=row.action==='origin',role=origin?'origin':'destination';
        row.changed=(origin?f.route[0]:f.route.at(-1))!==row.sub||changed(f.airportRunways?.[role],base.airportRunways?.[role]);
      }
      if(row.action==='airway')row.changed=changed((base.airways||[]).find(a=>a.name===row.id),(f.airways||[]).find(a=>a.name===row.id));
    }
    if(!route.length)rows.push({type:'add',id:'origin',label:'Add Origin'});
    if(route.length===1)rows.push({type:'add',id:'destination',label:'Add Destination'});
    rows.push(...alternateRows(base,points,modified?f.alternate:base.alternate));
    const activePath=modified?f.route.map((id,i)=>({id,point:points.get(id),breakBefore:f.discontinuities?.includes(id)||Number.isInteger(f.headings?.[id])||
      i===f.route.length-1&&f.procedures?.Approach?.coded&&f.procedures.Approach.fixes.at(-1)===f.route[i-1]})):[];
    return {title:standby?'Standby Flight Plan '+(slot+1):f.mod?'Modified Flight Plan':'Active Flight Plan',
      activePath,mod:modified,modEditedAt:f.modEditedAt,canUndo:f.canUndo,pposLink:record?.pposLink,alternate:base.alternate,standby,route,active,selected,rows,position:f.position,pointMap:points,origin:route[0],dest:route.length>1?route.at(-1):null};
  }
  function sample(id){
    const temp=id==='5-161',noRun=id==='5-160';
    const w=(id,sub,course,nm,alt,fpa,speed,extra={})=>waypoint(id,{sub,course,nm,alt,fpa,speed,...extra});
    const dis={type:'discon',id:'break',label:'// Discontinuity'};
    let rows;
    if(temp)rows=[
      {type:'temp',id:'start',label:'// Start TEMP Route DISCON'},
      w('RW26R','map',null,null,94,null,null),
      w('600FT','',null,null,600,null,null),
      w('PEPBI','mahp','165°','11.0',3000,'Climb',null,{active:true,key:'PEPBI-1'}),
      w('PEPBI','','HDG.165°','4.0',null,null,null,{key:'PEPBI-2',icon:'hold'}),
      w('PEPBI','S CEN USA','CRS.165°',null,null,null,null,{key:'PEPBI-3'}),
      {type:'temp',id:'end',label:'// End TEMP Route DISCON'},
      group('Destination','Destination','KIAH','dest'),
      w('RW26R','S CEN USA','From',null,94,null,null,{key:'RW26R-dest'}),
      group('alternate','Alternate Flight Plan','','alternate')
    ];
    else{
      const arrival=group('Arrival','ARR KIAH','ZEEKK2','Arrival');arrival.transition='ZEEKK';arrival.runway=noRun?'NONE':'RW26R';
      rows=[arrival,w('ZEEKK','S CEN USA',noRun?'170°':'149°',noRun?'52.1':'398',14000,'-3.00',250,{lower:12000}),
        w('BLUUZ','S CEN USA','213°','13.0',10000,noRun?'-2.91':'-3.00',240)];
      if(!noRun)rows.push(w('TABRR','S CEN USA','198°','8.0',7000,'-3.00',null,{lower:6000}),w('HOOTI','S CEN USA','190°','7.2',6000,'-1.30',210));
      rows.push(dis,group('Approach','APPR KIAH','RNAVᴳᴾˢ Z 26R LPV','Approach'),w(noRun?'HOOTI':'ZAPPO','iaf','From',null,null,null,noRun?210:null));
      if(noRun)rows.push(w('GRIZL','S CEN USA','202°','5.2',6000,'-3.00'),w('ZAPPO','S CEN USA','213°','3.0',5000,'-3.00'));
      rows.push(w('NEWLY','','266°','5.0',5000,noRun?'-3.00':'0.00'));
    }
    return {title:'Active Flight Plan',rows,origin:temp?'': 'KMKC',dest:'KIAH',route:rows.filter(r=>r.type==='waypoint').map(r=>r.id),active:temp?'PEPBI':null,selected:temp?'PEPBI':'BLUUZ',example:id,temp};
  }
  // The map positions below are drawing coordinates from figures 5-159/160/161,
  // not navigational coordinates. The operational map uses the local waypoint database.
  const traces={
    '5-159':{center:[347,191],range:'15NM',path:[['ZEEKK',415,50],['BLUUZ',368,119],['TABRR',354,166],['HOOTI',340,214],null,['ZAPPO',309,256],['NEWLY',282,256]],points:[['6R3',247,119],['DAS',369,186],['T54',302,343],['T98',441,327],['TE73',481,311]],radius:98},
    '5-160':{center:[347,191],range:'7.5NM',path:[['ZEEKK',410,55],['BLUUZ',332,171],null,['HOOTI',286,323],['GRIZL',278,347]],points:[['DAS',332,271],['TE55',250,345],['T78',310,345]],radius:78},
    '5-161':{center:[349,204],range:'15NM',path:[['RW26R',365,292],['600FT',359,276],['PEPBI',318,132]],points:[['KCXO',309,120],['8XS1',307,199],['TS52',223,254],['KDWH',251,270],['TX33',276,291],['1XA9',282,326],['3B7',218,304],['KIAH',359,304],['TE59',432,272]],radius:112}
  };
  function paintMap(v,data){
    const canvas=v.root.querySelector('.gfp-map canvas');if(!canvas)return;
    const {width:w,height:h}=canvas.getBoundingClientRect();if(w<1||h<1)return;
    const scale=Math.min(globalThis.devicePixelRatio||1,4);
    if(canvas.width!==Math.round(w*scale))canvas.width=Math.round(w*scale);
    if(canvas.height!==Math.round(h*scale))canvas.height=Math.round(h*scale);
    const c=canvas.getContext('2d');if(!c)return;
    c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);c.fillStyle='#222626';c.fillRect(0,0,w,h);
    const sample=!data.standby&&traces[data.example],ink='#f2f1ed',mag='#df88d9',blue='#467e95';
    const text=(txt,x,y,size,color=ink)=>{c.fillStyle=color;c.font=size+'px Arial,sans-serif';c.fillText(txt,x,y);};
    const line=(a,b,color,weight=1)=>{c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=color;c.lineWidth=weight;c.stroke();};
    const ring=(x,y,r,color)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.strokeStyle=color;c.lineWidth=.8;c.stroke();};
    const dot=(x,y,color,airport=false)=>{c.fillStyle=color;c.beginPath();if(airport)c.arc(x,y,3,0,Math.PI*2);else{c.moveTo(x,y-3.5);c.lineTo(x+3.2,y+2);c.lineTo(x-3.2,y+2);c.closePath();}c.fill();};
    let plotted=[];
    if(sample){
      c.save();c.scale(w/296,h/321);c.translate(-203,-28);
      const choice=v.focusMap&&sample.path.find(n=>n&&n[0]===data.selected);
      if(choice)c.translate(sample.center[0]-choice[1],sample.center[1]-choice[2]);
      const zz=v.zoom;c.translate(...sample.center);c.scale(zz,zz);c.translate(-sample.center[0],-sample.center[1]);
      if(data.temp){
        for(const [cx,cy,rad,from,to] of [[367,388,197,3.78,5.97],[367,388,229,3.80,5.96],[368,369,314,4.12,5.30]]){
          c.beginPath();c.arc(cx,cy,rad,from,to);c.strokeStyle=blue;c.stroke();
        }
        line([202,235],[498,235],blue);
        for(const [id,x,y,radius] of [['KCXO',312,121,40],['KDWH',248,266,34],['KIAH',363,297,46]]){
          c.setLineDash([2,2]);ring(x,y,radius,'#5b9cbd');c.setLineDash([]);
        }
        c.beginPath();c.moveTo(363,115);c.lineTo(359,97);c.lineTo(338,81);c.lineTo(323,75);c.lineTo(302,77);c.strokeStyle=blue;c.stroke();
      }else if(data.example==='5-160'){
        line([203,240],[251,347],'#345974');line([203,313],[274,313],'#345974');c.setLineDash([2,2]);ring(332,271,16,blue);c.setLineDash([]);
      }else{line([204,211],[326,211],blue);line([247,119],[315,218],'#344e62');}

      ring(...sample.center,sample.radius,ink);text(sample.range,sample.center[0]-.72*sample.radius,sample.center[1]+.72*sample.radius,7.3);
      let prev=null;
      for(const n of sample.path){if(!n){if(!v.exampleState.joined)prev=null;continue;}
        if(prev)line(prev.slice(1),n.slice(1),data.temp?mag:ink,1.4);
        dot(n[1],n[2],data.temp?mag:'#8cc9cc');text(n[0],n[1]+3,n[2]-2,7,n[0]===data.active?mag:ink);prev=n;
      }
      for(const [id,x,y] of sample.points){dot(x,y,id==='DAS'||id==='KIAH'?'#5b9ba8':mag,true);text(id,x+3,y-4,6.8);}
      const labels=data.temp?[[294,139,'3000FT'],[341,279,'600FT'],[385,286,'94FT']]:
        data.example==='5-160'?[[377,44,'14000FT','12000FT'],[303,149,'10000FT','240KT'],[264,317,'210KT']]:
        [[384,41,'12000FT'],[341,98,'10000FT','240KT'],[326,151,'7000FT','6000FT'],[308,192,'6000FT','210KT'],[253,249,'5000FT']];
      for(const [x,y,printedA,printedB] of labels){
        let a=printedA,b=printedB;
        const names=data.temp?['PEPBI-1','600FT','RW26R']:data.example==='5-160'?['ZEEKK','BLUUZ','HOOTI']:['ZEEKK','BLUUZ','TABRR','HOOTI','NEWLY'];
        const source=names[labels.findIndex(item=>item[0]===x&&item[1]===y)],edit=v.exampleState?.edits?.[source];
        if(edit&&Object.hasOwn(edit,'alt')&&printedA.endsWith('FT'))a=edit.alt!=null?edit.alt+'FT':'';
        if(edit&&Object.hasOwn(edit,'speed')&&(printedA.endsWith('KT')||printedB?.endsWith('KT'))){
          const value=edit.speed!=null?edit.speed+'KT':'';
          if(printedA.endsWith('KT'))a=value;else b=value;
        }
        text(a,x,y,6.6);line([x,y-6.5],[x+a.length*3.3,y-6.5],ink,.65);
        if(b){text(b,x,y+7.4,6.5);line([x,y+8.4],[x+b.length*3.3,y+8.4],ink,.65);}
      }
      if(data.temp){
        c.save();c.translate(360,254);c.rotate(-.23);c.strokeStyle=ink;c.lineWidth=1.5;
        c.beginPath();c.moveTo(0,-10);c.lineTo(0,9);c.moveTo(-10,-1);c.lineTo(10,-1);c.moveTo(-3,7);c.lineTo(3,7);c.stroke();c.restore();
        c.strokeStyle=ink;c.lineWidth=1.2;c.beginPath();c.ellipse(311,126,8,11,-.4,0,Math.PI*2);c.stroke();}
      c.restore();
      const delta=choice?[sample.center[0]-choice[1],sample.center[1]-choice[2]]:[0,0];
      plotted=sample.path.filter(Boolean).map(([id,x,y])=>({id,x:((x-sample.center[0])*zz+sample.center[0]+delta[0]-203)*w/296,y:((y-sample.center[1])*zz+sample.center[1]+delta[1]-28)*h/321}));
    }else{
      const q=data.rows.filter(r=>finite(r.point?.x)&&finite(r.point?.y)&&r.type==='waypoint'),own=data.position;
      if(q.length){
        const route=q.map(r=>r.point);for(const r of data.activePath||[])if(isPoint(r.point))route.push(r.point);if(data.pposLink&&isPoint(own))route.push(own);
        const xs=route.map(p=>p.x),ys=route.map(p=>p.y);
        const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
        const zoom=v.zoom*Math.min(w*.75/Math.max(5,maxX-minX),h*.75/Math.max(5,maxY-minY));
        const focus=v.focusMap&&q.find(r=>r.id===data.selected)?.point;
        const cx=focus?.x??(minX+maxX)/2,cy=focus?.y??(minY+maxY)/2;
        const xy=p=>[w/2+(p.x-cx)*zoom,h/2+(p.y-cy)*zoom];
        const range=[.5,1,1.5,3,5,7.5,10,15,20,25,35,50,75,100,150,200,300,500].filter(n=>n*zoom<=Math.min(w,h)*.37).at(-1);
        if(range){ring(w/2,h/2,range*zoom,'#dadcda');text(range+'NM',w/2-range*zoom*.75,h/2+range*zoom*.73,Math.max(7,Math.min(w,h)*.027));}
        let prev=null;
        for(const r of data.activePath||[]){
          if(!isPoint(r.point)){prev=null;continue;}
          const p=xy(r.point);
          if(prev&&!r.breakBefore)line(prev,p,r.id===data.active?mag:'#839093',1.1);
          prev=p;
        }
        prev=null;
        for(const r of data.rows){
          if(r.type==='discon'||r.type==='temp'){prev=null;continue;}
          if(r.breakBefore)prev=null;
          if(r.type!=='waypoint')continue;
          if(!finite(r.point?.x)||!finite(r.point?.y)){prev=null;continue;}
          const p=xy(r.point),color=r.alternate?'#c1cad2':r.edgeChanged||r.changed||r.pending?'#8ae3ec':r.active?mag:ink;
          if(prev)line(prev,p,color,r.active?2.3:1.2);
          dot(...p,r.active?mag:'#87cbd1',r.icon==='airport');
          text(r.label,p[0]+4,p[1]-4,Math.max(7,Math.min(w,h)*.034),color);
          if(finite(r.alt))text(r.alt+'FT',p[0]+4,p[1]+8,Math.max(6,Math.min(w,h)*.025));
          plotted.push({id:r.id,x:p[0],y:p[1]});prev=p;
        }
        if(data.pposLink&&isPoint(own)){
          const target=data.pointMap.get(data.pposLink.target);
          if(isPoint(target)){line(xy(own),xy(target),'#ffffff',1.6);text('P. POS',...xy(own),Math.max(7,w*.022));}
        }
        if(own&&(!data.standby||data.pposLink))globalThis.HazardApp?.plane?.(c,...xy(own),((globalThis.FlightSuite.state().trackTrue||0)*Math.PI/180),.75);
      }
    }
    v.markers=plotted;
    const unit=Math.max(7,Math.min(w,h)*.035);
    c.save();if(['5-159','5-161'].includes(data.example))c.translate(0,3.9*unit);
    c.fillStyle=ink;c.beginPath();c.moveTo(2*unit,1.2*unit);c.lineTo(2.55*unit,2.5*unit);c.lineTo(2*unit,2.25*unit);c.lineTo(1.45*unit,2.5*unit);c.closePath();c.fill();
    text('N',1.8*unit,2.15*unit,unit*.57,'#222626');if(!['5-159','5-161'].includes(data.example))text('North Up',unit*.95,3.55*unit,unit*.65);c.restore();
  }
  function example146(slot){
    const dest=slot===0?'KPUB':'KCOS',stored=slot!==null;
    const rows=slot>0?[]:[group('Origin','Origin','KMKC','origin'),waypoint('KMKC',{sub:'Wheeler Downtown',alt:757,icon:'airport'}),
      {id:'add',type:'add',label:'Add Waypoint or Route'},group('Destination','Destination',dest,'dest'),
      waypoint(dest,{sub:stored?'':'City of Colorado Springs…',course:stored?null:'270°',nm:stored?null:473,alt:stored?null:6187,fpa:stored?null:'-3.00',active:!stored,icon:'airport'})];
    if(!stored){rows[1].point={x:0,y:0};rows.at(-1).point={x:-473,y:0};}
    return {title:stored?'Standby Flight Plan '+(slot+1):'Active Flight Plan',standby:stored,origin:slot>0?null:'KMKC',dest:slot>0?null:dest,rows,
      active:stored?null:dest,selected:stored?'KMKC':dest,example:'5-146',route:rows.filter(r=>r.type==='waypoint').map(r=>r.id)};
  }
  function dataFor(v){
    if(!v.exampleState)return model();
    const e=v.exampleState,m=v.id==='5-146'?example146(e.slot):sample(v.id);
    if(e.added?.length){
      const insert=m.rows.findIndex(r=>r.id==='Destination');
      const addition=e.added.map(id=>waypoint(id,{changed:e.modified}));
      m.rows.splice(insert>=0?insert:m.rows.length,0,...addition);
      m.route=m.rows.filter(r=>r.type==='waypoint').map(r=>r.id);
    }
    if(e.joined)m.rows=m.rows.filter(r=>!['discon','temp'].includes(r.type));
    if(e.slot!==null&&v.id!=='5-146')Object.assign(m,{standby:true,rows:[],route:[],title:'Standby Flight Plan '+(e.slot+1),origin:null,dest:null});
    m.mod=e.modified;m.selected=e.selected??m.selected;
    if(e.active){m.active=e.active;for(const row of m.rows)row.active=(row.key||row.id)===e.active;}
    if(m.mod)m.title='Modified Flight Plan';
    if(e.edits)for(const r of m.rows){const patch=e.edits[r.key||r.id];if(patch)Object.assign(r,patch,{changed:m.mod});}
    return m;
  }
  function fixMark(kind){
    return '<i aria-hidden="true" class="gfp-mark '+(kind||'fix')+'"></i>';
  }
  const cells=(sub,main)=>'<span class="gfp-secondary">'+esc(sub||'')+'</span><span>'+esc(main)+'</span>';
  const distance=(value)=>value!=null?unit(value,'NM'):'';
  function visibleRows(v,m){
    let section;
    return m.rows.filter(r=>{
      if(r.type==='group'){section=r.id;return true;}
      if(r.type==='discon'||r.type==='temp')section=null;
      return !(v.folded.has(Object.hasOwn(r,'section')?r.section:section));
    });
  }
  function table(v,m){
    const defs=visibleRows(v,m);
    const leftClass='gfp-wpt',rightClass='gfp-data';
    const rows=defs.map((r,index)=>{
      const ref=String(index),g='group:'+ref,way='way:'+ref;
      const state=(r.active?' gfp-active':'')+(r.changed?' gfp-changed':'')+(r.pending?' gfp-pending':'');
      if(r.type==='group'){
        const apt=['origin','dest'].includes(r.action);
        const left=apt?cells(r.label,[r.sub,r.runway&&'RWY '+r.runway].filter(Boolean).join(' · '))+'<span class="gfp-options">◇<small>Options</small></span>':esc(r.label)+(r.id==='Arrival'&&r.transition?'<br>'+esc(r.sub):'');
        const right=apt?'PROC':r.id==='Arrival'&&r.transition?'<small>Transition　　 Runway</small>'+esc(r.transition+'　　 '+r.runway):esc(r.sub||'');
        return '<div class="gfp-row gfp-group'+state+'">'+key(g,r.label+' '+(r.sub||''),left,leftClass)+key('proc:'+ref,apt?'PROC · '+r.label:r.sub||r.label,right,rightClass+' gfp-double')+'</div>';
      }
      if(r.type==='ppos')return '<div class="gfp-row gfp-break">'+key('ppos',r.label,null,leftClass)+'</div>';
      if(['discon','temp','add'].includes(r.type))return '<div class="gfp-row gfp-break">'+key(r.type+':'+ref,r.label,null,leftClass)+(r.type!=='add'?key(r.type+':'+ref,r.type==='discon'?'Delete':'Add to Route',null,rightClass+' gfp-double'):'')+'</div>';
      const rowId=r.key||r.id,selected=m.selected===rowId||m.selected===r.id;
      const left='<span class="gfp-super">'+esc(r.supertext||r.course||'')+'<span>'+distance(r.supertext?null:r.nm)+'</span></span><span>'+fixMark(r.icon)+(r.icon==='hold'?' ⤾ ':' ')+esc(r.label)+'</span><small>'+esc(r.sub||'')+'</small>';
      const bracket=(html,type)=>type?'<span class="gfp-limit-'+({At:'at','At or Above':'above','At or Below':'below',Between:'below'}[type]||'')+'">'+html+'</span>':html;
      const alt=r.alt!=null?bracket(unit(r.alt,'FT'),r.altType)+(r.adjusted?' ❄':''):unit(empty,'FT');
      const fpa=r.fpa==='Climb'?'Climb':(r.fpa!=null?esc(finite(r.fpa)?r.fpa.toFixed(2):r.fpa):empty)+'°';
      const spd=bracket(unit(r.speed??empty,'KT'),r.speed!=null?r.speedType:null),label='Waypoint '+r.label;
      return '<div class="gfp-row'+state+(selected?' gfp-selected':'')+'">'+key(way,label,left,leftClass)+
        key('alt:'+ref,'Altitude · '+r.label,alt+(r.lower!=null?'<span class="gfp-lower">'+unit(r.lower,'FT')+'</span>':''),rightClass+(r.altChanged?' gfp-edit-cell':''))+
        key('speed:'+ref,'FPA/Speed · '+r.label,fpa+'<span>'+spd+'</span>',rightClass+(r.speedChanged?' gfp-edit-cell':''))+
        '<span class="gfp-read">'+duration(r.ete)+'</span><span class="gfp-read">'+(finite(r.remaining)?distance(Math.round(r.remaining)):unit(empty,'NM'))+'</span>'+
        [esc(r.course||empty),distance(r.nm??empty),duration(r.seconds),esc(r.eta||empty),unit(r.estimatedFuel??empty,'LB')].map(value=>'<span class="gfp-read">'+value+'</span>').join('')+'</div>';
    }).join('');
    return '<div class="gfp-scroll" tabindex="0" aria-label="Flight Plan Waypoints"><div class="gfp-table">'+
      '<div class="gfp-row gfp-captions"><span>'+esc(m.origin||'– – – –')+' / '+esc(m.dest||'– – – –')+'</span><span>ALT · FPA/Speed</span><span>ETE (Leg)</span><span>ATD (RMNG)</span><span>DTK</span><span>DIS (Leg)</span><span>ETE (RMNG)</span><span>ETA (UTC)</span><span>Fuel (RMNG)</span></div>'+
      rows+(m.rows.length&&!m.standby&&!m.example&&!m.rows.some(r=>r.type==='add')?'<div class="gfp-row">'+key('add:','Add Waypoint or Route',null,leftClass)+'</div>':'')+'</div></div>';
  }
  function refPoint(v,data){return data.rows.find(r=>r.type==='waypoint'&&((r.key||r.id)===data.selected||r.id===data.selected))||data.rows.find(r=>r.active)||data.rows.find(r=>r.type==='waypoint');}
  function browse(v,m){
    const rows=m.rows.filter(r=>r.type==='waypoint'),index=rows.indexOf(refPoint(v,m)),current=rows[index];
    return '<div class="gfp-browse">'+key('prev','Prev','←','',index<=0)+'<span>'+esc(rows[index-1]?.label||'')+'</span><strong>'+esc(current?.label||'')+'</strong><span>'+esc(rows[index+1]?.label||'')+'</span>'+key('next','Next','→','',index<0||index>=rows.length-1)+'</div>';
  }
  function menu(v,m){
    const returnKey=key('back','Back',symbol('Back'),'gfp-back'),state=v.overlay;
    if(!state)return '';
    let title='',body='';
    if(state==='plans'){
      title='Flight Plans';
      const slot=v.exampleState?v.exampleState.slot:live.slot;
      for(const i of [null,0,1,2]){
        const name=i===null?(m.mod?'Modified':'Active')+' Flight Plan':'Standby Flight Plan '+(i+1),display=v.exampleState?
          (v.id==='5-146'?example146(i):i===null?sample(v.id):{}):model(undefined,i);
        body+=key('slot:'+(i??'active'),name,esc(name)+'<small>'+esc(display.origin||'– – – –')+' / '+esc(display.dest||'– – – –')+'</small>',i===slot?'gfp-on':'');
      }
      if(!v.exampleState)body+=key('log','Flight Log');
      if(v.sdu)return '<div class="gfp-plan-list gfp-menu" aria-label="Flight Plans">'+body+'</div>';
    }else if(state==='menu'){
      title=m.title+' Menu';body=key('expand','Expand All Headers')+key('collapse','Collapse All Headers');
      if(m.standby)body+=key('standby-perf','PERF VNAV');
      if(!v.exampleState){
        const usable=m.route.length>=2;
        body=key('store','Store',null,'',!usable)+key('alternate',m.alternate?'Alternate Options':'Add Alternate',null,'',!m.dest)+
          (m.standby?key('activate','Load to Active',null,'',!usable)+key('load-direct','Load & Direct To Active',null,'',!m.pposLink):'')+
          key('catalog','Stored Flight Plans')+key('copy-target','Copy to Standby',null,'',!usable)+
          key('invert','Invert',null,'',!usable)+key('delete-plan','Delete Flight Plan',null,'',!m.route.length)+
          (m.standby?key('copy','Copy Active Flight Plan'):'')+key('new-plan','Novo plano de voo')+
          key('proc-hub','Procedimentos e pistas',null,'',!usable)+key('sources','Bases de navegação')+
          (!m.standby?key('airway-entry','Aerovia em rota'):'')+body;

      }
    }else if(state==='copy-target'){
      title='Copy to Standby';body=[0,1,2].map(i=>key('copy-slot:'+i,'Standby Flight Plan '+(i+1),null,'',i===live.slot)).join('');
    }else if(['invert','delete-plan','load-confirm','ppos','copy-confirm'].includes(state)){
      title=({invert:'Invert Flight Plan?', 'delete-plan':'Delete Flight Plan?', 'load-confirm':v.directLoad?'Load & Direct To Active?':'Load to Active?',ppos:'P. POS', 'copy-confirm':'Replace Standby Flight Plan?'})[state];
      body=state==='ppos'?key('unlink','Delete P.POS Link'):key('back','Cancel')+key('accept-plan','OK');
    }else if(state==='alt'||state==='speed'){
      const r=v.editRow;title=state==='alt'?'Altitude Constraint':'FPA/Speed Constraint';
      function input(name,label,value,min,max,step){return '<label>'+esc(label)+'<input type="number" name="'+name+'" value="'+esc(value??'')+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>';}
      const types=(name,options,selected)=>'<label>Type<select name="'+name+'">'+options.map(type=>'<option'+(type===selected?' selected':'')+'>'+type+'</option>').join('')+'</select></label>';
      body='<strong class="gfp-edit-wpt">'+esc(r.label)+'</strong><form data-fpl-form>'+
        (state==='alt'?input('altitude','Altitude · FT',r.alt,0,30000,1)+types('altType',['At','At or Above','At or Below','Between'],r.altType||'At')+
          '<div class="gfp-between"'+(r.altType==='Between'?'':' hidden')+'>'+input('lower','Lower Altitude · FT',r.lower,0,30000,1)+'</div>': 
          input('fpa','FPA · °',finite(Number(r.fpa))&&r.fpa!=null?r.fpa:'',-89.99,0,.01)+input('speed','Speed · KT',r.speed,1,999,1)+types('speedType',['At','At or Above','At or Below'],r.speedType||'At'))+
        '<button type="submit">Enter ↵</button></form>';
    }else if(state==='discard'||state==='deleteDiscon'||state==='joinTemp'){
      title=state==='discard'?'Delete MOD':state==='deleteDiscon'?'Delete Discontinuity':'Add to Route';
      body=key('back','Cancel')+key('confirm','OK');
    }else if(state==='new-plan'){
      title='Novo plano de voo';
      body='<form data-fpl-form>'+searchField(v,'origin','Origem · ICAO',true)+searchField(v,'destination','Destino · ICAO',true)+
        '<label>Em rota · fixos separados por espaço<input name="enroute" autocomplete="off" placeholder="DCT" maxlength="1000"></label>'+
        '<button type="submit">'+(m.standby?'Salvar no standby':'Revisar em MOD')+'</button></form>'+key('route-create','Route Entry Keypad');
    }else if(state==='airport-options'){
      title=v.endpoint==='origin'?'Origem · '+m.origin:'Destino · '+m.dest;
      body=key('set-airport',v.endpoint==='origin'?'Change Origin':'Change Destination')+key('choose-proc','Pistas e procedimentos')+key('new-plan','Novo plano de voo');
    }else if(state==='add'){
      title='Insert Waypoint or Route';
      body=v.exampleState?'<form data-fpl-form><label>Waypoint<input name="ident" required list="gfp-wpts-'+v.uid+'" autocomplete="off"></label><datalist id="gfp-wpts-'+v.uid+'">'+
        ['KMKC','KCOS','KPUB'].map(id=>'<option value="'+id+'"></option>').join('')+'</datalist><button>Enter ↵</button></form>':
        '<form data-fpl-form>'+searchField(v,'ident','Waypoint · identificador')+'<button>Enter ↵</button></form>';
    }else if(state==='exampleProc'){
      title='Procedure';body=['Departure','Arrival','Approach'].map(name=>key('example-'+name,name,cells(name,empty))).join('');
    }else if(state==='exampleWpt'){
      const r=refPoint(v,m);title='Waypoint Options';
      body='<strong class="gfp-edit-wpt">'+esc(r?.label||m.selected||empty)+'</strong>'+
        key('ex-info','Info')+key('ex-leg','Activate Leg',null,'',!r||m.rows.filter(x=>x.type==='waypoint').indexOf(r)===0||m.standby);
    }else if(state==='exampleDetail'){
      title=v.detailTitle;body='<div class="gfp-detail">'+esc(v.detailText)+'</div>';
    }else if(state==='standbyWpt'){
      title='Waypoint Options';body='<div class="gfp-detail">'+esc(m.selected||empty)+'</div>'+key('remove-standby','Delete',null,'',m.route.indexOf(m.selected)<=0||m.selected===m.route.at(-1));
    }
    return '<div class="gfp-shade"><section class="gfp-popup" role="dialog" aria-label="'+esc(title)+'"><header>'+returnKey+'<span>'+esc(title)+'</span></header><div class="gfp-menu">'+body+'</div></section></div>';
  }
  function runData(v,force=false){
    if(!v.host.isConnected){unmount(v.host);return;}
    if(v.context!==context){
      v.context=context;v.exampleState=context.example;v.id=context.id||'5-98';
      v.overlay='';v.overlayParents=[];v.zoom=1;v.focusMap=false;v.folded.clear();v.message='';v.stamp=null;
    }
    const m=dataFor(v),controls=globalThis.GuideDeparturePerf;
    v.model=m;
    const emergency=!v.exampleState&&!m.standby&&Boolean(controls?.canReturn?.());
    const stamp=JSON.stringify([m.title,m.rows,m.selected,v.overlay,m.modEditedAt,m.canUndo,emergency,[...v.folded],v.focusMap,v.mapMode,v.message]);
    if(!force&&v.stamp===stamp){paintMap(v,m);return;}
    if(!force&&['new-plan','add','alt','speed'].includes(v.overlay)){paintMap(v,m);return;}
    v.stamp=stamp;
    const old=v.root.querySelector('.gfp-scroll'),top=old?.scrollTop||0,left=old?.scrollLeft||0;
    const keyBefore=v.root.contains(document.activeElement)?document.activeElement?.dataset.fpl:null;
    const map=!v.sdu||v.mapMode||v.hooks.mapOnly;
    const shownTable=!v.hooks.mapOnly&&!(v.sdu&&v.mapMode);
    v.root.className='gfp'+(v.sdu?' gfp-sdu':' gfp-mfw')+(m.mod?' gfp-modified':'')+(map&&shownTable?' gfp-split':'')+(v.hooks.mapOnly?' gfp-map-only':'');
    const showResize=!v.sdu&&!!v.hooks.resize;
    const dock=!v.physical&&!v.sdu?'<nav class="gfp-dock" aria-label="MFW">'+['Map','Traffic','Weather Radar','Charts','Apps'].map(name=>key('dock:'+name,name,symbol(name))).join('')+'</nav>':'';
    const selecting=v.sdu&&v.overlay==='plans';
    const head=key(selecting?'close-plans':'plans',m.title,esc(m.title)+'<span>▾</span>','gfp-plan-selector'+(selecting?' gfp-on':''))+
      (v.sdu?key('map','Map','Map','gfp-map-key'+(v.mapMode?' gfp-on':''),selecting):showResize?key('resize','Full / Split','⤢','gfp-resize'):'')+key('menu','Flight Plan Menu',symbol('Menu'),'gfp-menu-key',selecting);
    const mapHtml='<div class="gfp-map"><canvas aria-label="Flight Plan Map" tabindex="0" role="button"></canvas>'+
      ((v.focusMap||['5-159','5-161'].includes(m.example))?key('center','Re-center','⌖<small>Re-center</small>','gfp-center'):'')+'</div>';
    const edit=m.mod?'<div class="gfp-edit-row">'+key('discard','Delete MOD')+key('undo','Undo Last Edit',null,'',!m.example&&!m.canUndo)+key('execute','Execute MOD')+'</div>':'';
    v.root.innerHTML='<header class="gfp-head">'+head+'</header><div class="gfp-main">'+
      (shownTable?'<section class="gfp-list">'+table(v,m)+(map?browse(v,m):'')+edit+(emergency?key('return','Activate Emergency Return',null,'gfp-return'):'')+'</section>':'')+
      (map?mapHtml+(shownTable?'':browse(v,m)+edit):'')+'</div>'+dock+menu(v,m)+(v.message?'<div class="gfp-message" role="status">'+esc(v.message)+key('dismiss','Dismiss','×')+'</div>':'');
    for(const input of v.root.querySelectorAll('input[data-lookup]'))updateOptions(input);
    clearTimeout(v.flashTimer);
    if(m.mod&&!v.exampleState){
      const remaining=Math.max(0,15000-(Date.now()-m.modEditedAt));
      const flash=()=>v.root.querySelectorAll('[data-fpl="execute"]').forEach(el=>el.classList.add('gfp-exec-ready'));
      if(remaining)v.flashTimer=setTimeout(flash,remaining);else flash();
    }
    if(selecting)v.root.querySelector('.gfp-main').hidden=true;
    const scroll=v.root.querySelector('.gfp-scroll');
    if(scroll){scroll.scrollTop=top;scroll.scrollLeft=left;}
    const c=v.root.querySelector('.gfp-map canvas');
    if(c){
      globalThis.FlightSuite?.bindMapRange?.(c,step=>{v.zoom=Math.max(.25,Math.min(16,v.zoom*(step>0?.78:1.28)));paintMap(v,v.model);});
      c.addEventListener('click',e=>{
        const box=c.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top;
        const nearest=(v.markers||[]).map(p=>({...p,dist:Math.hypot(x-p.x,y-p.y)})).sort((a,b)=>a.dist-b.dist)[0];
        if(nearest&&nearest.dist<=Math.max(15,box.width*.055))select(v,nearest.id,true);
      });
      c.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();action(v,e.key==='ArrowLeft'?'prev':'next');}});
    }
    if(keyBefore)Array.from(v.root.querySelectorAll('button[data-fpl]')).find(k=>k.dataset.fpl===keyBefore)?.focus({preventScroll:true});
    paintMap(v,m);
  }
  const dispatch=(name,detail)=>globalThis.dispatchEvent(new CustomEvent(name,{detail}));
  function announce(v){
    dispatch('flight-plan-pane-change',{slot:v.exampleState?v.exampleState.slot:live.slot,selected:v.model?.selected,source:v.display,example:v.exampleState?v.id:null});
  }
  function refresh(){for(const v of [...views.values()])runData(v);}
  function go(v,id){v.hooks.figure?.(id,{routeSeat:false});}
  function select(v,id,focus=false){
    if(!id)return;
    if(v.exampleState)v.exampleState.selected=id;
    else if(live.slot!==null)live.standbySelected=id;
    else globalThis.FlightSuite.control('select',{id});
    if(focus){v.focusMap=true;if(!v.exampleState)for(const other of views.values())if(!other.exampleState)other.focusMap=true;}
    refresh();announce(v);
  }
  const targetPane=display=>{
    const wm=globalThis.StudyApps?.windowManager,w=globalThis.StudyApps?.windows;
    if(!wm||!w)return null;
    const focus=wm.focus(),side=display==='SDU2'?'CPFD':'PPFD';
    for(const d of [focus?.display,'MFD',side]){
      if(!d)continue;const panes=wm.panes(d).filter(k=>k!=='pfw');
      const pane=panes.includes(w[d]?.selectedMfw)?w[d].selectedMfw:panes[0];if(pane)return {display:d,pane};
    }return null;
  };
  function routeEntry(v,create=false){
    const arrival=v.model.rows.find(r=>r.type==='waypoint'&&['Arrival','Approach'].includes(r.section));
    const ref=arrival?.id||v.model.dest;
    v.overlay='';v.overlayParents=[];runData(v,true);
    globalThis.RouteKeypad.open(v.host,{mode:'route',slot:live.slot,ref,side:'before',create,
      onDone:()=>{runData(v,true);refresh();announce(v);},onClose:()=>runData(v,true)});
  }
  function action(v,command){
    const [cmd,num]=command.split(':'),e=v.exampleState,m=v.model,rows=visibleRows(v,m),r=rows[Number(num)];
    const setOverlay=name=>{
      if(v.overlay)v.overlayParents.push(v.overlay);else v.overlayParents=[];
      v.overlay=name;v.message='';
    };
    const ctrl=(name,params)=>globalThis.FlightSuite.control(name,params);
    const goCatalog=sub=>v.hooks.figure?.(sub==='log'?'5-95':'5-77',{routeSeat:false,sub});
    const clearOverlay=()=>{v.overlay='';v.overlayParents=[];};
    switch(cmd){
      case 'new-plan':case 'plans':case 'menu':case 'discard':setOverlay(cmd);break;
      case 'close-plans':case 'back':v.message='';v.overlay=v.overlayParents.pop()||'';break;
      case 'dismiss':v.message='';break;
      case 'resize':v.hooks.resize?.();return;
      case 'dock':v.hooks.open?.(num==='Apps'?'MFW Apps':num,{live:true});return;
      case 'slot':{
        const slot=num==='active'?null:Number(num);if(e){
          e.slots||={};const name=i=>i===null?'active':i;
          e.slots[name(e.slot)]={selected:e.selected,active:e.active,history:e.history,edits:e.edits,joined:e.joined,added:e.added,modified:e.modified};
          Object.assign(e,{selected:null,active:null,history:[],edits:{},joined:false,added:[],modified:false},e.slots[name(slot)]);e.slot=slot;
        }
        else{live.slot=slot;live.standbySelected=null;}
        v.focusMap=false;v.overlay='';refresh();announce(v);break;
      }
      case 'map':{
        if(v.sdu){
          const wm=globalThis.StudyApps?.windowManager,t=targetPane(v.display);
          if(t)wm.setContent(t.display,t.pane,v.mapMode?'Flight Plan':'Flight Plan Map');
        }
        v.mapMode=!v.mapMode;break;
      }
      case 'center':v.zoom=1;v.focusMap=false;break;
      case 'ex-info':setOverlay('exampleDetail');break;
      case 'ex-leg':{const r=refPoint(v,m);if(!r||m.standby)return;beginExample(e);e.active=r.key||r.id;v.focusMap=true;v.overlay='';break;}
      case 'prev':case 'next':{
        const w=m.rows.filter(r=>r.type==='waypoint'),i=w.indexOf(refPoint(v,m)),to=w[i+(cmd==='prev'?-1:1)];if(to)select(v,to.key||to.id,true);break;
      }
      case 'way':{
        if(!r)return;
        if(!e&&r.alternate){globalThis.FlightPlanOptions.open(v.hooks,{slot:live.slot,ref:r.id,alternate:true});return;}
        select(v,r.ref||r.key||r.id);
        if(e){setOverlay('exampleWpt');v.detailTitle='Waypoint Info';v.detailText=[r.label,r.sub,r.course,r.nm!=null?r.nm+' NM':null].filter(Boolean).join(' · ');}
        else if(!m.standby&&r.type==='hold'){go(v,'5-118');return;}
        else{globalThis.FlightPlanOptions.open(v.hooks,{slot:live.slot,ref:r.ref||r.id});return;}
        break;
      }
      case 'group':case 'proc':{
        if(!r)return;
        if(e){if(v.id==='5-146')setOverlay('exampleProc');else if(r.action==='Approach'){v.hooks.figure?.('5-155',{example:true,routeSeat:false});return;}else{setOverlay('exampleDetail');v.detailTitle=r.label;v.detailText=[r.sub,r.transition,r.runway].filter(Boolean).join(' · ');}break;}
        if(r.action==='alternate'){globalThis.FlightPlanOptions.alternate(v.hooks,{slot:live.slot,action:'options'});return;}
        if(['origin','dest'].includes(r.action)){
          v.endpoint=r.action;
          if(cmd==='group'){setOverlay('airport-options');break;}
          openProcedures(v,{airport:r.sub,kind:r.action==='origin'?'SID':'STAR'});return;
        }
        if(procKind[r.action]&&(cmd==='proc'||m.standby||r.action==='Approach')){
          openProcedures(v,{airport:r.action==='Departure'?m.origin:m.dest,kind:procKind[r.action]});return;
        }
        if(cmd==='group'&&r.action!=='Approach'&&r.action!=='origin'&&r.action!=='dest'){
          if(v.folded.has(r.id))v.folded.delete(r.id);else v.folded.add(r.id);break;
        }
        const fig={Departure:'5-149',Arrival:'5-154',Approach:'5-155',origin:'5-144',dest:'5-154',airway:'5-113'}[r.action];
        if(fig)go(v,fig);return;
      }
      case 'sources':openProcedures(v,{view:'sources'});return;
      case 'airway-entry':v.hooks.open?.('Airway Entry',{live:true,routeSeat:false});return;
      case 'proc-hub':openProcedures(v);return;
      case 'choose-proc':openProcedures(v,{airport:v.endpoint==='origin'?m.origin:m.dest,kind:v.endpoint==='origin'?'SID':'STAR'});return;
      case 'alt':case 'speed':if(!e&&r?.alternate){globalThis.FlightPlanOptions.open(v.hooks,{slot:live.slot,ref:r.id,alternate:true});return;}
        v.editRow=r;setOverlay(cmd);break;
      case 'set-airport':case 'add':if(!e){
        if(cmd==='set-airport'||r?.id==='destination'||r?.id==='origin'){
          const role=r?.id==='origin'||cmd==='set-airport'&&v.endpoint==='origin'?'origin':'destination';
          clearOverlay();runData(v,true);
          globalThis.RouteKeypad.open(v.host,{mode:'airport',title:role==='origin'?'Origin':'Destination',onSelect:id=>{
            if(m.standby){
              const stored=globalThis.NativeSDU.standbyPlan(live.slot)||{route:[],waypoints:[]};
              const entry=role==='origin'?0:stored.route.length===1?1:stored.route.length-1;
              if(stored.route.some((w,i)=>w===id&&i!==entry))throw Error('Selecione um aeródromo distinto.');
              if(stored.route[entry]!==id){
                const obsolete=new Set();
                for(const kind of role==='origin'?['Departure']:['Arrival','Approach']){
                  for(const fix of stored.proc?.[kind]?.fixes||[])obsolete.add(fix);
                  if(stored.proc)delete stored.proc[kind];
                }
                stored.route[entry]=id;stored.route=stored.route.filter(w=>!obsolete.has(w));
                for(const fix of obsolete)for(const k of ['headings','legRestrictions','constraints','holds','flyOver'])delete stored[k]?.[fix];
                if(stored.airportRunways)delete stored.airportRunways[role];if(role==='destination')delete stored.alternate;
                (stored.waypoints||=[]).push(globalThis.FlightSuite.lookupAirport(id));
                globalThis.NativeSDU.writeStandby(live.slot,stored);
              }
            }else ctrl('planAirport',{role,id});
            if(role==='origin')openProcedures(v,{airport:id,kind:'RWY'});else{refresh();announce(v);}
          }});return;
        }
        routeEntry(v,!m.route.length);return;
      }setOverlay('add');break;
      case 'route-create':routeEntry(v,true);return;
      case 'temp':case 'discon':setOverlay(cmd==='temp'?'joinTemp':'deleteDiscon');break;
      case 'confirm':{
        if(v.overlay==='discard'){if(e){if(e.history.length)Object.assign(e,e.history[0]);e.history=[];e.modified=false;}else ctrl('discard');}
        else if(e){beginExample(e);e.joined=true;}
        v.overlay='';break;
      }
      case 'execute':if(e){e.modified=false;e.history=[];}else ctrl('execute');break;
      case 'undo':if(e){const previous=e.history.pop();if(previous)Object.assign(e,previous);e.modified=!!e.history.length;}else ctrl('undo');break;
      case 'return':globalThis.GuideDeparturePerf.activateReturn();break;
      case 'collapse':for(const r of m.rows)if(r.type==='group'&&!['origin','dest','alternate'].includes(r.action))v.folded.add(r.id);v.overlay='';break;
      case 'expand':v.folded.clear();v.overlay='';break;
      case 'standby-perf':{
        const slot=e?e.slot:live.slot;if(!Number.isInteger(slot))return;
        const sub={standbySlot:slot};
        if(e){
          e.perfRecords??={};
          const sample=e.perfRecords[slot]??={};sample.route=[...m.route];
          sub.exerciseRecord=sample;
        }
        v.overlay='';v.overlayParents=[];runData(v,true);
        v.hooks.figure?.('5-185',{routeSeat:false,example:!!e,sub});return;
      }
      case 'catalog':goCatalog();return;
      case 'log':goCatalog('log');return;
      case 'store':goCatalog(m.standby?'store:standby:'+live.slot:'store:active');return;
      case 'alternate':globalThis.FlightPlanOptions.alternate(v.hooks,{slot:live.slot,action:m.alternate?'options':'add'});return;
      case 'copy-target':case 'invert':case 'delete-plan':case 'ppos':setOverlay(cmd);break;
      case 'unlink':globalThis.NativeSDU.linkStandby(live.slot,null);clearOverlay();refresh();break;
      case 'copy-slot':{v.copySlot=Number(num);if(globalThis.NativeSDU.standbyPlan(v.copySlot)?.route?.length){setOverlay('copy-confirm');break;}
        globalThis.NativeSDU.writeStandby(v.copySlot,m.standby?globalThis.NativeSDU.standbyPlan(live.slot):globalThis.NativeSDU.activePlan());
        clearOverlay();v.message='Copiado para Standby Flight Plan '+(v.copySlot+1)+'.';break;}
      case 'activate':case 'load-direct':v.directLoad=cmd==='load-direct';setOverlay('load-confirm');break;
      case 'accept-plan':{
        const store=globalThis.NativeSDU;
        if(v.overlay==='invert'){if(m.standby)store.writeStandby(live.slot,store.invertPlan(store.standbyPlan(live.slot)));else store.invertActive();}
        else if(v.overlay==='delete-plan'){if(m.standby)store.clearStandby(live.slot);else store.clearActive();}
        else if(v.overlay==='copy-confirm')store.writeStandby(v.copySlot,m.standby?store.standbyPlan(live.slot):store.activePlan());
        else if(v.overlay==='load-confirm'){
          const hadMod=!!globalThis.FlightSuite.state().mod;
          store.activateStandby(live.slot,v.directLoad);
          if(!hadMod&&globalThis.FlightSuite.state().mod)ctrl('execute');
          live.slot=null;live.standbySelected=null;
        }
        clearOverlay();refresh();announce(v);break;
      }
      case 'copy':globalThis.NativeSDU.copyToStandby(live.slot);v.overlay='';break;
      default:if(cmd.startsWith('example-')){
        const page={Departure:'5-149',Arrival:'5-160',Approach:'5-152'}[cmd.slice(8)];
        if(page){v.hooks.figure?.(page,{example:true,routeSeat:false});return;}
      }else return;
    }
    runData(v,true);
    if(e){refresh();announce(v);}
  }
  function beginExample(e){
    if(e.slot!==null)return;
    e.history.push({active:e.active,joined:e.joined,edits:structuredClone(e.edits||{}),added:[...(e.added||[])]});
    e.modified=true;
  }
  function submit(v,form){
    if(!form.reportValidity())return;
    const fields=new FormData(form),e=v.exampleState;
    if(v.overlay==='new-plan'){
      const plan=makePlan(fields.get('origin').trim().toUpperCase(),fields.get('destination').trim().toUpperCase(),fields.get('enroute')||'');
      if(v.model.standby)globalThis.NativeSDU.writeStandby(live.slot,plan);
      else globalThis.FlightSuite.control('standbyRoute',plan);
    }else if(v.overlay==='add'){
      const id=String(fields.get('ident')||'').trim().toUpperCase(),m=v.model;
      if(e){
        if(!['KMKC','KCOS','KPUB'].includes(id)||m.route.includes(id))throw Error('Selecione um identificador distinto presente no exemplo.');
        beginExample(e);(e.added||=[]).push(id);e.selected=id;
      }
      else if(m.standby){
        const p=globalThis.NativeSDU.standbyPlan(live.slot),w=globalThis.FlightSuite.lookupWaypoint(id);
        if(!p||!w||!finite(w.lat)||p.route.includes(w.id))throw Error('Selecione um waypoint da base local que ainda não esteja no plano.');
        const ref=p.proc?.Arrival?.fixes?.[0]||p.proc?.Approach?.fixes?.[0]||p.route.at(-1);
        p.route.splice(p.route.indexOf(ref),0,w.id);(p.waypoints||=[]).push({...w});globalThis.NativeSDU.writeStandby(live.slot,p);
      }else {const arrival=m.rows.find(row=>row.type==='waypoint'&&['Arrival','Approach'].includes(row.section));
        globalThis.FlightSuite.control('insert',{id,ref:arrival?.id||m.dest,side:'before'});}
    }else{
      const row=v.editRow,changes={};
      for(const field of ['altitude','fpa','speed'])if(fields.has(field)){const raw=fields.get(field);changes[field]=raw===''?null:Number(raw);}
      if(fields.has('altType')){
        changes.altType=changes.altitude!=null?fields.get('altType'):null;
        changes.lower=changes.altType==='Between'&&fields.get('lower')!==''?Number(fields.get('lower')):null;
        if(changes.altType==='Between'&&(!finite(changes.lower)||changes.lower>=changes.altitude))throw Error('Informe a altitude inferior antes de confirmar o intervalo.');
      }
      if(fields.has('speedType'))changes.speedType=changes.speed==null?null:fields.get('speedType');
      if(e){beginExample(e);e.edits||={};
        const edit=e.edits[row.key||row.id]||={};for(const [k,value] of Object.entries(changes))edit[k==='altitude'?'alt':k]=value;
      }else if(v.model.standby){
        const p=globalThis.NativeSDU.standbyPlan(live.slot);if(!p)return;
        p.constraints||={};p.legRestrictions||={};const r=p.legRestrictions[row.id]||={};
        for(const [k,value] of Object.entries(changes)){const target=k==='altitude'?p.constraints:r,name=k==='altitude'?row.id:k;if(value==null)delete target[name];else target[name]=value;}
        globalThis.NativeSDU.writeStandby(live.slot,p);
      }else globalThis.FlightSuite.control('legRestriction',{id:row.id,...changes});
    }
    v.overlay='';runData(v,true);refresh();announce(v);
  }
  let uid=0;
  function build(host,id,hooks,sdu,physical){
    unmount(host);const root=document.createElement('section');host.replaceChildren(root);
    const example=examples.has(id);
    const saved=!physical&&hooks.pageState&&(hooks.pageState.flightPlan??={});
    if(saved?.context){context=saved.context;if(!example&&hooks.restoring&&'slot' in saved)live.slot=saved.slot;}
    if(!physical&&(context.id!==(example?id:null))){
      context={id:example?id:null,example:example?{slot:null,joined:false,modified:false,history:[]}:null};
      if(!example){live.slot=null;live.standbySelected=null;}
    }
    if(!physical&&!example&&!saved?.context&&/^standby:[0-2]$/.test(hooks.sub||'')){
      live.slot=Number(hooks.sub.slice(-1));live.standbySelected=null;
    }
    const v={host,id,hooks,root,uid:++uid,display:hooks.display||'MFD',sdu,physical,folded:new Set(),
      zoom:1,overlay:'',overlayParents:[],message:'',focusMap:false,mapMode:sdu&&hooks.sub==='map',exampleState:context.example,events:new AbortController()};
    const navKeys=['overlay','overlayParents','message','mapMode','zoom','focusMap','folded','procType','procAirport','editRow','detailTitle','detailText','directLoad','copySlot'];
    if(saved?.context){v.context=context;for(const key of navKeys)if(key in saved)v[key]=saved[key];}
    if(saved)saved.context=context;
    function receive(){
      if(saved.context!==v.context)return;
      for(const key of navKeys)if(key in saved)v[key]=saved[key];
      runData(v,true);
    }
    function remember(){
      if(!saved||saved.context!==v.context)return;
      if(!v.exampleState)saved.slot=live.slot;
      for(const key of navKeys)saved[key]=v[key];
      for(const peer of saved.peers)if(peer!==receive)peer();
    }
    if(saved){
      saved.peers??=new Set();saved.peers.add(receive);
      v.releasePeer=()=>saved.peers.delete(receive);
    }
    if(!physical&&!sdu&&hooks.resize===undefined&&globalThis.StudyApps?.windows?.[v.display]){
      v.hooks={...hooks,resize:()=>{const wm=globalThis.StudyApps.windowManager,config=globalThis.StudyApps.windows[v.display];wm.setSplit(v.display,!config.split);}};
    }
    const opt={signal:v.events.signal};
    const guard=fn=>{try{fn();}catch(error){v.message=error.message;runData(v,true);}finally{remember();}};
    root.addEventListener('click',ev=>{const target=ev.target.closest?.('[data-fpl]');if(target){ev.stopPropagation();guard(()=>action(v,target.dataset.fpl));}},opt);
    root.addEventListener('input',ev=>{if(ev.target.matches('input[data-lookup]'))updateOptions(ev.target);},opt);
    root.addEventListener('change',ev=>{
      if(ev.target.name==='altType'){const lower=root.querySelector('.gfp-between');if(lower)lower.hidden=ev.target.value!=='Between';}
    },opt);
    root.addEventListener('submit',ev=>{if(!ev.target.matches('[data-fpl-form]'))return;ev.preventDefault();guard(()=>submit(v,ev.target));},opt);
    root.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&v.overlay){ev.preventDefault();ev.stopPropagation();guard(()=>action(v,'back'));}},opt);
    v.observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>{if(v.model)paintMap(v,v.model);}):null;v.observer?.observe(host);
    views.set(host,v);runData(v,true);
    if(!physical){
      if(v.sdu&&v.mapMode){const t=targetPane(v.display);if(t)globalThis.StudyApps.windowManager.setContent(t.display,t.pane,'Flight Plan Map');}
      refresh();announce(v);
    }
    return true;
  }
  function mountPane(host,hooks={}){return build(host,'5-98',hooks,false,true);}
  function mount(host,id,hooks={}){
    if(!has(id))return false;
    const sdu=/^SDU/.test(hooks.display||'SDU1');
    if(sdu&&globalThis.NativeSDU?.mountWindow){
      unmount(host);
      const result=globalThis.NativeSDU.mountWindow(host,{...hooks,id,title:'Flight Plan',ownsTitle:true},inside=>{
        build(inside,id,hooks,true,false);return ()=>unmount(inside);
      });
      if(result)shells.add(host);return result;
    }
    return build(host,id,hooks,false,false);
  }
  function unmount(host){
    if(shells.delete(host)){globalThis.NativeSDU.unmount(host);return;}
    const v=views.get(host);if(!v)return;
    clearTimeout(v.flashTimer);v.releasePeer?.();v.events.abort();v.observer?.disconnect();views.delete(host);
  }
  let frame=0;
  function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;refresh();});}
  for(const ev of ['flight-change','standby-plan-change','prime-pages-change','takeoff-perf-change','window-manager-change'])globalThis.addEventListener(ev,schedule);
  return {has,mount,mountPane,unmount,model,sample:id=>id==='5-146'?example146(null):sample(id),home:app=>app==='Flight Plan'?'5-98':null,title:id=>id==='5-80'?'Modified Flight Plan':'Active Flight Plan'};
})();
