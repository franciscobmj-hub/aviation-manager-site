/* G3000 PRIME Pilot's Guide 190-03021-01 Rev. A, pp. 398–415. */
globalThis.GuideDeparturePerf=(()=>{
  'use strict';
  const modes={'5-173':'init','5-174':'takeoff','5-175':'takeoff','5-176':'takeoff','5-177':'takeoff','5-178':'takeoff','5-179':'takeoff','5-180':'takeoff','5-181':'takeoff','5-182':'return','5-183':'flight','5-184':'vnav','5-185':'standby','5-197':'standby','5-189':'vnav','5-194':'vnav','5-195':'vnav','5-196':'vnav','5-190':'vnav','5-191':'vnav','5-192':'vnav','5-186':'vnav','5-187':'vnav','5-188':'vnav','5-211':'compare'};
  const titles={init:'Initialization',takeoff:'Active Takeoff PERF',return:'Initialization',flight:'Active Flight Plan',vnav:'Active PERF VNAV',compare:'PERF Compare',standby:'Standby PERF VNAV'};
  const phases=[['Active Weight & Fuel','Weight & Fuel'],['Active Takeoff PERF','Takeoff Assistant'],['Active PERF VNAV','PERF VNAV'],['Active Landing PERF','Landing PERF'],['PERF Compare','PERF Comparison']];
  const takeoffSpeeds=['Vr','Vx','Vy'],landingSpeeds=['Vref','Vapp','Vga'];
  const sampleRunways=[{id:'01',length:6827,width:150,course:12,elevation:746,slope:.12},{id:'04',length:5050,width:100},{id:'19',length:6827,width:150}];
  const intersections=[['TWY B',6281],['TWY H →',5145],['RWY 04/22',4479],['TWY ← D',3834]];
  const model=()=>globalThis.PrimePages.initModel,flight=()=>globalThis.FlightSuite?.state?.()||{};
  const mounted=new Map(),seats=new Map(),takeoffSource=new Map();
  const mirrors183=new Map(),mirrorHosts=new WeakMap();
  const num=x=>x==null||x===''||!Number.isFinite(+x)?null:+x;
  const round=x=>x==null?null:Math.round(x);
  const escape=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const quantity=(v,u='')=>'<b class="gl-value">'+escape(v==null||v===''?'——':v)+(u?'<small>'+escape(u)+'</small>':'')+'</b>';
  function key(cmd,label,inside,opts={}){
    const legend=['Back','Menu','Backspace','Enter'].includes(label)&&globalThis.ManualSymbols?.controlLegend(label);
    return '<button type="button" class="gl-key '+(opts.cls||'')+'"'+(cmd==='phases-close'?' data-sdu-back':'')+' data-dp="'+escape(cmd)+'" aria-label="'+escape(label)+'"'+(opts.disabled?' disabled':'')+(opts.on==null?'':' aria-pressed="'+!!opts.on+'"')+'>'+(legend||inside||escape(label))+'</button>';
  }
  const field=(cmd,label,v,unit='',opts={})=>key(cmd,label,'<span>'+escape(label)+'</span>'+quantity(v,unit),{...opts,cls:'gl-field '+(opts.cls||'')});
  const rule=t=>'<div class="gl-rule">'+escape(t)+'</div>';
  const lamp=on=>'<i class="gl-led'+(on?' lit':'')+'" aria-hidden="true"></i>';
  const valueRow=(label,v,u='')=>'<div class="gl-reading"><span>'+escape(label)+'</span>'+quantity(v,u)+'</div>';
  function samplePlan(id){
    const cut=['5-179','5-180'].includes(id);
    return {setup:{origin:'KMKC',destination:'KCOS'},takeoff:{airport:'KMKC',...sampleRunways[0],near:0,far:cut?50:0,required:2500,headwind:10,crosswind:2,Vr:82,Vx:120,Vy:130,source:id==='5-178'?'METAR':'Pilot-Defined',wind:id==='5-178'?60:null,windRef:'TRUE',speed:id==='5-178'?8:null,surface:'Normal'},
      ret:{sync:false,airport:'KMKC',id:'04',length:4270,near:0,far:0,required:3200,course:null,headwind:8,crosswind:6,wind:360,speed:10,windRef:'TRUE',Vref:99,Vapp:99,Vga:130,approach:{name:'ILS 04',transitionName:'OLATH iaf'},source:'Pilot-Defined'},
      vnav:{climbSpeed:140,climbMach:.330,transitionAlt:18000,terminalSpeed:130,terminalRadius:4,terminalAgl:2500,cruiseSpeed:240,cruiseMach:.490,cruiseAlt:24000,cruiseMode:'Flight Level',cruiseSchedule:'Pilot-Defined',descentSpeed:230,descentMach:.470,fpa:3,transitionLevel:180,descentTerminalSpeed:150,descentTerminalAgl:1000,descentTerminalRadius:10,windAlt:24000,isa:-6,windDir:360,windSpeed:55,windRef:'TRUE'}};
  }
  function runwayList(s,airport){
    if(s.example)return airport==='KMKC'?sampleRunways:[];
    return (globalThis.FlightSuite?.airportRunways(airport)||[]).map(r=>({
      id:r.id,physicalOnly:r.physicalOnly,length:r.lengthM==null?null:round(r.lengthM/.3048),
      width:r.widthM==null?null:round(r.widthM/.3048),elevation:round(r.elevationFt),
      course:r.trueHeading==null||r.magneticVariation==null?null:round((r.trueHeading-r.magneticVariation+360)%360)||360
    }));
  }
  const standbyRecord=s=>s.example?s.exerciseRecord:globalThis.NativeSDU.standbyPlan(s.standbySlot);
  function standbyPlan(record){
    const route=record?.route||[],stored=record?.perfPlan||{};
    return {...stored,weight:{...stored.weight},vnav:{...stored.vnav},setup:{...stored.setup,origin:route[0],destination:route.at(-1)}};
  }
  const plan=s=>s.mode==='standby'?standbyPlan(standbyRecord(s)):s.example?s.sample:model().plan();
  const heading=s=>s.mode==='standby'?'Standby '+(s.standbySlot+1)+' PERF VNAV':titles[s.mode];
  function data(s,group='takeoff'){
    if(s.mode==='standby')return {};
    const p=plan(s),isReturn=group==='ret',own=p[group]||{},synced=isReturn&&own.sync;
    let rw=synced?p.takeoff:own, airport=rw.airport||p.setup.origin;
    if(!isReturn && !s.example){
      const origin=model().modified()&&p.setup.origin!==globalThis.PrimePages.state.plans.Active.setup.origin?p.setup.origin:flight().route?.[0]||p.setup.origin;
      if(origin!==airport){airport=origin;rw={};}
    }
    const departure=!s.example&&!isReturn&&flight().procedures?.Departure?.airport===airport?flight().procedures.Departure.runway:null;
    const chosen=rw.manualRunway?rw.id:rw.id||(!s.example&&flight().runway?.airport===airport?flight().runway.id:null);
    const id=departure&&departure!==rw.linkedDeparture?departure:chosen,list=runwayList(s,airport);
    if(!s.example&&!isReturn&&rw.id!==id)rw=p.takeoffRunwayEntries?.[airport+'|'+id]||{};
    const db=list.find(row=>row.id===id)||{},r={...db,...rw,airport,id,linkedDeparture:departure,example:s.example,figure:s.id};
    if(synced)Object.assign(r,{required:own.required,near:own.near,far:own.far,approach:own.approach,...Object.fromEntries(landingSpeeds.map(k=>[k,own[k]]))});
    r.length=num(rw.length)>0?num(rw.length):db.length??null;r.tora=db.physicalOnly?null:r.length;
    if(num(r.elevation)==null)r.elevation=db.elevation??null;
    const cut=num(r.intersectionOffset)||0;
    r.near=(num(r.near)||0)+(isReturn?0:cut);r.far=num(r.far)||0;
    r.available=r.tora==null?null:Math.max(0,r.tora-r.near-r.far);r.required=num(r.required);r.margin=r.required!=null&&r.available!=null?r.available-r.required:null;
    if(num(r.headwind)==null||num(r.crosswind)==null){
      const mag=r.windRef==='TRUE'?(s.example?null:num(flight().magneticVariation)):0;
      const a=mag!=null&&num(r.course)!=null&&num(r.wind)!=null?(r.wind-mag-r.course)*Math.PI/180:null;
      r.headwind=num(r.speed)===0?0:a!=null&&num(r.speed)!=null?Math.round(Math.cos(a)*r.speed):null;
      r.crosswind=num(r.speed)===0?0:a!=null&&num(r.speed)!=null?Math.round(Math.sin(a)*r.speed):null;
    }
    return r;
  }
  const emit=()=>window.dispatchEvent(new CustomEvent('takeoff-perf-change'));
  function apply(s,fn){
    if(s.mode==='standby'){
      const record=standbyRecord(s);if(!record?.route?.length&&!s.manualSummary)return;
      const snapshot=standbyPlan(record);fn(snapshot);snapshot.edited=true;record.perfPlan=snapshot;
      if(!s.example)globalThis.NativeSDU.writeStandby(s.standbySlot,record);
      emit();return;
    }
    fn(s.example?s.sample:model().edit());if(!s.example)model().save();else s.modified=true;emit();
  }
  function write(s,group,patch){
    const before=group==='takeoff'?data(s):null;
    apply(s,p=>{
      if(before){
        const old=p.takeoff,archive=p.takeoffRunwayEntries||={},currentKey=before.airport+'|'+before.id;
        if(old.airport&&old.id)archive[old.airport+'|'+old.id]={...old};
        if(old.airport!==before.airport||old.id!==before.id)p.takeoff=archive[currentKey]||{airport:before.airport,id:before.id,length:before.length,course:before.course,width:before.width,elevation:before.elevation};
        if(Object.hasOwn(patch,'id')&&patch.id!==before.id){
          const saved=archive[before.airport+'|'+patch.id];
          p.takeoff=saved?{...saved}:{airport:before.airport,id:patch.id,required:'',Vr:'',Vx:'',Vy:''};
          if(saved)patch={...patch,...saved};
        }
        p.takeoff.linkedDeparture=before.linkedDeparture;
      }
      Object.assign(p[group],patch);
    });
  }
  function initial(id,ex,seat,sub){
    const s={id,seat,mode:modes[id],example:ex,tab:modes[id]==='standby'?'Summary':['5-184','5-194','5-195','5-196'].includes(id)?'Targets & Progress':id==='5-190'?'Descent':['5-191','5-192'].includes(id)?'Winds & Temps':['5-179','5-180','5-181'].includes(id)?'Takeoff Data':id==='5-178'?'Conditions':id==='5-186'?'Climb':['5-187','5-188','5-189'].includes(id)?'Cruise':'Runway',
      compareSlots:['Active','Standby '+(Number.isInteger(sub?.compareSlot)?sub.compareSlot+1:1)],page:({'5-175':'runways','5-176':'intersection','5-177':'cuts','5-180':'bugs','5-188':'altitude','5-189':'survey','5-194':'lnav','5-195':'performance','5-196':'fuel','5-192':'waypoint-winds'}[id]||''),error:'',edit:null,modified:false};
    if(s.mode==='standby'){
      const index=sub?.standbySlot;
      s.standbySlot=Number.isInteger(index)&&index>=0&&index<3?index:0;
      s.manualSummary=ex&&!sub?.exerciseRecord;
      s.exerciseRecord=sub?.exerciseRecord||{route:[],perfPlan:{weight:{},vnav:s.manualSummary?{cruiseAlt:24000,cruiseMode:'Flight Level'}:{}}};
      return s;
    }
    if(ex){s.sample=samplePlan(id);s.saved=structuredClone(s.sample);s.bugs={};for(const n of takeoffSpeeds)s.bugs[n]={speed:s.sample.takeoff[n],enabled:true};}
    return s;
  }
  function diagramData(seat){const s=takeoffSource.get(seat);return s?data(s):data({example:false});}
  function exampleData(id='5-181'){return data(initial(id,true,'SDU1'));}
  function canReturn(){
    const p=globalThis.PrimePages?.state?.plans?.Active;if(!p||globalThis.PrimePages.state.init.status!=='Aceita'||!flight().route?.length)return false;
    const r=p.ret.sync?p.takeoff:p.ret;
    const active=flight(),previous=p.activatedReturn;
    if(previous && previous.airport===r.airport && previous.runway===r.id &&
       active.route.at(-1)===previous.airport && (active.direct===previous.firstFix || active.procedures?.Approach?.fixes?.[0]===previous.firstFix))return false;
    return !!(r.airport&&r.id&&num(p.ret.required)>0&&globalThis.FlightSuite.trainingRunways(r.airport).some(q=>q.id===r.id));
  }
  function activateReturn(){
    if(!canReturn())throw Error('Emergency Return planning incomplete');
    if(flight().mod||model().modified())throw Error('Execute or delete the pending MOD before activating the return.');
    const p=model().plan(),returnData=data({example:false},'ret'),proc=p.ret.approach,api=globalThis.FlightSuite;
    const before=api.snapshot(),shared=globalThis.PrimePages.state.plans.Active;
    const oldLanding=structuredClone(shared.landing),oldReturn=shared.activatedReturn,oldBugs=structuredClone(globalThis.AvionicsApp.state.bugs);
    try{
      if(proc?.variant!=null){
        const i=api.trainingRunways(returnData.airport).findIndex(q=>q.id===returnData.id);
        api.control('loadProcedure',{type:'Approach',airport:returnData.airport,variant:proc.variant,run:i,transition:proc.transition||0});
        api.control('activateApproach');
      }else api.control('returnAirport',{id:returnData.airport});
      api.control('execute');
      shared.landing={...shared.landing,...returnData};
      shared.activatedReturn={airport:returnData.airport,runway:returnData.id,firstFix:flight().direct};
      for(const k of landingSpeeds)if(num(returnData[k])>=40&&num(returnData[k])<=240)globalThis.AvionicsApp?.act('bug',{key:k,value:returnData[k],enabled:true});
      model().save();return true;
    }catch(e){shared.landing=oldLanding;if(oldReturn)shared.activatedReturn=oldReturn;else delete shared.activatedReturn;
      Object.assign(globalThis.AvionicsApp.state.bugs,oldBugs);api.restore(before);model().save();throw e;}
  }
  function mountAt(host,s,hooks){
    const root=document.createElement('section');root.className='gl-screen dp-screen';root.dataset.figure=s.id;host.append(root);
    let last='',frame=0,closed=false;
    const go=(id,other={})=>hooks.figure?.(id,{example:s.example,...other});
    const group=()=>s.mode==='return'?'ret':'takeoff';
    const changePage=p=>{s.page=p;s.edit=null;s.error='';};
    const bugs=()=>s.mode==='standby'?{}:s.example?s.bugs:globalThis.AvionicsApp.state.bugs;
    function openBugs(){
      const r=data(s);s.draftBugs=Object.fromEntries(takeoffSpeeds.map(k=>[k,{speed:num(r[k]),enabled:bugs()[k]?.enabled&&bugs()[k]?.speed===num(r[k])}]));changePage('bugs');
    }
    function sendBug(k,v,on){
      if(s.example)s.bugs[k]={speed:v,enabled:on};
      else if(v!=null)globalThis.AvionicsApp.act('bug',{key:k,value:v,enabled:on});
      else {Object.assign(bugs()[k],{speed:null,enabled:false});window.dispatchEvent(new CustomEvent('avionics-change',{detail:globalThis.AvionicsApp.state}));}
    }
    function saveBugs(){
      const edits={};for(const k of takeoffSpeeds){const b=s.draftBugs[k];if(num(plan(s).takeoff[k])!==b.speed)edits[k]=b.speed??'';sendBug(k,b.speed,b.enabled);}
      if(Object.keys(edits).length)write(s,'takeoff',edits);changePage('');
    }
    if(s.page==='bugs'&&!s.draftBugs)openBugs();
    function numberEdit(title,val,unit,min,max,onSave,opts={}){
      s.edit={title,value:num(val)==null?'':String(val),unit,min,max,onSave,fresh:true,...opts};
    }
    function altitudeEdit(){
      const v=plan(s).vnav,mode=v.cruiseMode||'MSL';const ft=num(v.cruiseAlt);
      numberEdit('Cruise Altitude',mode==='Flight Level'&&ft!=null?Math.round(ft/100):ft,mode==='Flight Level'?'FL':'FT',0,mode==='Flight Level'?450:45000,
        (n,e)=>write(s,'vnav',{cruiseAlt:e.altMode==='Flight Level'?n*100:n,cruiseMode:e.altMode}),{altMode:mode,remove:()=>write(s,'vnav',{cruiseAlt:''})});
    }
    if(s.page==='altitude'){s.page='';altitudeEdit();}
    function readout(r,takeoff){
      const speeds=takeoff?takeoffSpeeds:landingSpeeds;
      const metrics='<div class="gl-summary"><div>'+rule('Distance')+'<div class="gl-dvalues"><div>'+valueRow('Margin',r.margin,'FT')+valueRow('Required',r.required,'FT')+'</div><div class="gl-bar"><i style="height:'+(r.required!=null&&r.available>0?Math.max(0,Math.min(100,100*r.required/r.available)):0)+'%"></i></div></div></div><div class="'+(r.headwind>0?'dp-head-green':'')+'">'+rule('Winds')+valueRow(r.headwind<0?'Tailwind':'Headwind',r.headwind==null?null:(r.headwind<0?'↑ ':r.headwind>0?'↓ ':'')+Math.abs(r.headwind),'KT')+valueRow('Crosswind',r.crosswind==null?null:(r.crosswind>0?'← ':r.crosswind<0?'→ ':'')+Math.abs(r.crosswind),'KT')+'</div></div>';
      const vs=speeds.map(n=>'<div class="gl-spd-row"><span>V<sub>'+escape(n.slice(1).toUpperCase())+'</sub></span>'+quantity(num(r[n]),'KT')+'</div>').join('');
      const valid=speeds.filter(k=>num(r[k])!=null),accepted=valid.length>0&&valid.every(k=>bugs()[k]?.enabled&&bugs()[k]?.speed===num(r[k]));
      return metrics+rule('V - Speeds')+(takeoff?'<div class="gl-speed-group"><div class="gl-speeds">'+vs+'</div><div class="gl-speed-keys">'+key('accept','Accept','Accept'+lamp(accepted),{disabled:!valid.length})+key('bugs','V Speed Bugs','<strong>V</strong><small>Speed Bugs</small>')+'</div></div>':'<div class="gl-fields">'+speeds.map(k=>field('num:'+k,k,num(r[k]),'KT')).join('')+'</div>');
    }
    function runway(r,ret=false){
      const apt=plan(s).setup.origin, synced=ret&&plan(s).ret.sync,init=['return','init'].includes(s.mode);
      let out=ret?'<div class="gl-fields">'+key('airport','Emergency Return Destination','<span>Emergency Return Destination</span>'+quantity(r.airport)+(r.airport==='KMKC'?'<small>Wheeler Downt…</small>':''),{cls:'gl-field',disabled:synced})+key('sync','Sync from Takeoff','Sync from Takeoff'+lamp(synced))+'</div>'+field('approach-settings','Approach',r.approach?[r.approach.name,r.approach.transitionName].filter(Boolean).join(' • '):'NONE'):'<div class="gl-airport">'+escape(r.airport||apt||'——')+(r.airport==='KMKC'?' ♦ Wheeler Downtown':'')+'</div>';
      out+=(ret?'':'<div class="gl-fields">')+field('runways','Runway',r.id?'RW'+r.id:null,'',{disabled:synced});
      if(!ret)out+=field('intersection','INT Takeoff',r.intersection||'NONE','',{disabled:!s.example||r.id!=='01'})+'</div>';
      out+=field('cuts',ret?'Landing Distance Available':'Declared Distance',r.available,'FT')+field('num:required','Required Distance',r.required,'FT');
      if(init)return out+readout(r,!ret)+wind(r,synced);
      out+=rule('Details')+'<div class="gl-fields">'+[['width','Width','FT'],['course','Heading','°'],['elevation','Elevation','FT'],['slope','Slope','%']].map(([k,t,u])=>field('num:'+k,t,r[k],u)).join('')+'</div>'+field('surface','Surface Type',r.surface,'',{disabled:true})+key('reload','Reload from Database',null,{disabled:!runwayList(s,r.airport).some(x=>x.id===r.id)});
      return out;
    }
    function wind(r,synced=false){
      return rule('Wind')+'<div class="gl-cond">'+field('wind-source','Source',r.source||'Pilot-Defined','',{disabled:synced})+key('wind','Wind',quantity(num(r.wind)==null||num(r.speed)==null?null:String(r.wind).padStart(3,'0')+'°'+(r.windRef==='TRUE'?'T':'M')+' @ '+r.speed,'KT'),{disabled:synced||r.source==='METAR'})+'</div>'+(!synced?key('metar','Update',null,{disabled:!(s.example&&s.id==='5-178'&&r.source==='METAR')}):'');
    }
    const mach=n=>num(n)==null?'':Number(n).toFixed(3).replace(/^0/,'');
    const summaryTitles={lnav:'LNAV/VNAV',performance:'Performance',fuel:'Fuel'};
    const preds=(name,items)=>rule(name)+'<div class="dp-predictions">'+items.map(([label,val])=>valueRow(label,val)).join('')+'</div>';
    function targets(){
      const f=flight(),p=plan(s),v=p.vnav,stats=s.example?{}:globalThis.PrimePages?.trainingData?.()||{};
      const q=(n,u)=>num(n)==null?'——':Math.round(Number(n))+u;
      const hmin=h=>num(h)==null||h<0?'——':Math.floor(Math.round(h*60)/60)+'+'+String(Math.round(h*60)%60).padStart(2,'0');
      const target=f.target?.id||f.direct||f.activeLeg;
      const leg=target&&f.constraints?.[target],gs=num(f.groundspeed),nm=num(f.remaining);
      const hours=nm!=null&&gs>0?nm/gs:null,flow=num(v.flow),used=hours!=null&&flow!=null?hours*flow:null;
      const fuel=num(p.weight?.fuel),remaining=used!=null&&fuel!=null?fuel-used:null;
      const fixture=s.example,overview=s.id==='5-184';
      const display=(sample,live)=>fixture?sample:(live??'——');
      const vals={
        waypoint:display('DIGGY',target),target:display('24000FT',q(leg,'FT')),speedSource:display(overview?'Climb Schedule':'Aircraft Configuration'),
        speed:display(overview?'140KT':'180KT'),toc:display(overview?'08:24':'07:23'),ete:display(overview?'2+12':'2+13',hmin(hours)),
        eta:display(overview?'16:45UTC':'18:30UTC'),remain:display(overview?'1591LB':'1570LB',q(remaining,'LB')),
        alternate:display(overview?'——':'1364LB'),fuelUsed:display('150LB'),hold:display('3+18')};
      const sections={
        lnav:[['VNAV Waypoint',vals.waypoint],['VNAV Target',vals.target],['Speed Source',vals.speedSource],['Speed Target',vals.speed],['TOC ↗',vals.toc]],
        performance:[['DEST ETE RMNG',vals.ete],['DEST ETA',vals.eta],['DEST Fuel RMNG',vals.remain],['ALTN Fuel RMNG',vals.alternate]],
        fuel:[['Fuel Used',vals.fuelUsed],['Hold Available',vals.hold]]};
      if(!summaryTitles[s.page])return Object.keys(sections).map(k=>key('detail:'+k,summaryTitles[k],preds(summaryTitles[k],sections[k]),{cls:'dp-summary-key'})).join('');
      if(s.page==='lnav')return preds('Active VNAV Profile',[...sections.lnav,['FPA',display('CLIMB')],['Vertical Speed Target',display('——FPM')],['Vertical Deviation',display('——FT')],['Vertical Speed Required',display('953FPM')]])+
        preds('LNAV',[['XTK Error',display('0.1NM')],['Track',display('319°',q(num(f.trackTrue)==null?null:(f.trackTrue-(num(f.magneticVariation)||0)+360)%360,'°'))],['Wind Correction Angle',display('L 0°')],['Ground Speed',display('223KT',q(gs,'KT'))],['RNP',display('1.00NM')],['EPE',display('0.00NM')],['Parallel Offset',display('——NM')]]);
      if(s.page==='fuel')return preds('Fuel Flow',[['Fuel Flow',display('570LB/HR',q(flow,'LB/HR'))],['Fuel Used',vals.fuelUsed]])+
        preds('Fuel on Board',[['Sensed',display('2600LB')],['Calculated',display('2600LB',q(fuel,'LB'))],['Destination Landing',vals.remain],['Alternate Landing',vals.alternate],['Hold Available',vals.hold],['To Reserve Fuel',display('7+29 / 1688NM')]]);
      const summary=[['',display('KCOS',p.setup.destination),display('KPUB',p.setup.alternate)],['DIS RMNG',display('641NM',q(nm,'NM')),display('749NM')],['ETE RMNG',vals.ete,display('2+41')],['ETA',vals.eta,display('18:58UTC')],['Gross Weight',display('8020LB'),display('7814LB')],['Fuel Required',display('1030LB',q(used,'LB')),display('1236LB')],['Fuel Remaining',vals.remain,vals.alternate]];
      return rule('Summary')+'<div class="dp-performance-table"><span></span><small>Destination</small><small>Alternate</small>'+summary.flatMap(r=>r.map(val=>'<span>'+escape(val||'——')+'</span>')).join('')+'</div>'+
        preds('Cruise',[['Ceiling',display('FL300')],['Optimum',display('FL——')],['Step-To Altitude',display('——FT')],['Recommended',display('FL240')],['Initial Cruise',display('FL240',q(v.cruiseAlt,'FT'))],['Average Tailwind',display('0KT')],['To Reserve Fuel',display('1688NM / 7+29')],['Endurance',display('6+18')]])+
        preds('Fuel',[['Reserve',display('10LB',q(stats.reserve,'LB'))],['Minimum',display('1236LB')],['Fuel On Board',display('2600LB',q(fuel,'LB'))],['Excess',display('1560LB')]]);
    }
    function standbySummary(){
      const record=standbyRecord(s),p=plan(s),r=record?.route||[],fixture=s.manualSummary&&!record?.perfPlan?.edited;
      const early=s.id==='5-185',v=p.vnav,w=p.weight,fmt=(val,unit)=>num(val)==null?'——'+unit:Math.round(val)+unit;
      let dist=null;
      if(r.length>1){
        const points=new Map([...(s.example?[]:flight().points||[]),...(record.waypoints||[])].map(pt=>[pt.id,pt]));
        const legs=r.slice(1).map((id,i)=>{const a=points.get(r[i]),b=points.get(id);return a&&b?Math.hypot(a.x-b.x,a.y-b.y):null;});
        if(legs.every(d=>num(d)!=null))dist=legs.reduce((a,b)=>a+b,0);
      }
      const fp=(reference,value)=>fixture?reference:value;
      const quantities=[
        ['',fp('——',r.at(-1)||'——'),p.setup.alternate||'——'],
        ['DIS RMNG',fp(early?'470NM':'468NM',fmt(dist,'NM')),'——NM'],
        ['ETE RMNG',fp(early?'1+35':'1+46','—+——'),'—+——'],
        ['ETA',fp(early?'16:11UTC':'18:29UTC','——:——UTC'),'——:——UTC'],
        ['Gross Weight',fp(early?'8317LB':'8225LB','——LB'),'——LB'],
        ['Fuel Required','——LB','——LB'],
        ['Fuel Remaining',fp(early?'1867LB':'1775LB','——LB'),'——LB']];
      return rule('Summary')+'<div class="dp-performance-table"><span></span><small>Destination</small><small>Alternate</small>'+quantities.flatMap(row=>row.map(val=>'<span>'+escape(val)+'</span>')).join('')+'</div>'+
        preds('Cruise',[['Ceiling',fp('FL300','FL——')],['Optimum','FL——'],['Step-To Altitude','——FT'],['Recommended','——FT'],['Initial Cruise',num(v.cruiseAlt)==null?'——FT':v.cruiseMode==='Flight Level'?'FL'+Math.round(v.cruiseAlt/100):fmt(v.cruiseAlt,'FT')],['Average Headwind',fp(early?'——KT':'33KT','——KT')],['To Reserve Fuel',fp(early?'——NM / —+——':'1351NM / 5+31','——NM / —+——')],['Endurance',fp(early?'—+——':'6+10','—+——')]])+
        preds('Fuel',[['Reserve',fp(early?'——LB':'0LB',num(w.holding)!=null&&num(v.flow)!=null?fmt(w.holding*v.flow/60+(num(w.other)||0),'LB'):'——LB')],['Minimum','——LB'],['Fuel On Board',fp(early?'——LB':'2600LB',fmt(w.fuel,'LB'))],['Excess','——LB']]);
    }
    function waypointList(){
      const f=flight(),v=plan(s).vnav;
      const ids=s.mode==='standby'?[...new Set(standbyRecord(s)?.route||[])]:s.example?['MCI','DIGGY','TIFTO','TOP']:[...new Set(f.route||[])];
      return '<div class="dp-winds-label"><span>Altitude</span><span>ΔISA</span><span>Winds</span></div>'+ids.map(id=>{
        const d=forecastFor(id,v);return key('forecast:'+id,id,'<span>'+escape(id)+'</span><small>'+escape(d.altitude==null?'——':d.altitude+'FT')+'　'+escape(d.isa==null?'——':d.isa+'°C')+'　'+escape(d.direction==null||d.speed==null?'——':d.direction+'° @ '+d.speed+'KT')+'</small>',{cls:'gl-field'});
      }).join('');
    }
    function forecastFor(id,v,base=false){
      const sample={MCI:[16900,-19,360,61],DIGGY:[24000,-34,360,69],TIFTO:[24000,-34,360,64],TOP:[24000,-34,360,62]};
      const row=s.example&&s.mode!=='standby'?sample[id]:null;
      return (!base&&v.waypointWinds?.[id])||{altitude:row?.[0],isa:row?.[1],direction:row?.[2],speed:row?.[3]};
    }
    function forecastForm(){
      const d=s.forecast,base=forecastFor(s.waypoint,plan(s).vnav,true);
      const wind=(dir,spd)=>dir==null||spd==null?null:dir+'° @ '+spd;
      const left=rule('Forecast')+valueRow('Source',plan(s).vnav.waypointWinds?.[s.waypoint]||s.forecastChanged?'Pilot-Defined':null)+field('forecast-num:altitude','At Altitude',d.altitude,'FT')+field('forecast-num:isa','Temperature',d.isa,'°C')+
        field('forecast-wind','Wind',wind(d.direction,d.speed),'KT')+key('clear-forecast','Delete Wind & Temp',null,{disabled:!plan(s).vnav.waypointWinds?.[s.waypoint]});
      const right=rule('PERF Values')+valueRow('At Altitude',base.altitude,'FT')+valueRow('Temperature',base.isa,'°C')+valueRow('Wind',wind(base.direction,base.speed),'KT')+key('save-forecast','Save');
      return '<div class="dp-forecast-compare"><div>'+left+'</div><div>'+right+'</div></div>';
    }
    function vnavBody(){
      const v=plan(s).vnav;
      if(s.tab==='Summary')return standbySummary();
      if(s.tab==='Targets & Progress')return targets();
      if(s.tab==='Descent'){
        const terminal=key('terminal','Terminal Area Speed Target','<span>Terminal Area Speed Target</span>'+quantity(v.descentTerminalSpeed,'KT')+'<span>below '+quantity(v.descentTerminalAgl,'FT')+' (AGL)</span><span>within '+quantity(v.descentTerminalRadius,'NM')+' of '+escape(plan(s).setup.destination)+'</span>',{cls:'gl-field'});
        const desc=num(v.descentSpeed)==null?null:(num(v.descentMach)==null?'':'M'+mach(v.descentMach)+'/')+v.descentSpeed+'KT'+(num(v.fpa)==null?'':' / -'+Math.abs(v.fpa).toFixed(2)+'°');
        return field('schedules','Descent Schedule',desc)+field('num:transitionLevel','Transition Level',num(v.transitionLevel)==null?null:'FL'+v.transitionLevel)+terminal;
      }
      if(s.tab==='Winds & Temps')return rule('Average Cruise Forecast')+'<div class="gl-fields">'+field('num:windAlt','Altitude',v.windAlt,'FT')+field('num:isa','ΔISA',v.isa,'°C')+'</div>'+field('forecast-wind','Wind',num(v.windDir)==null||num(v.windSpeed)==null?null:v.windDir+'° @ '+v.windSpeed,'KT')+key('waypoint-winds','Waypoint Winds & Temps Aloft');
      const climb=s.tab==='Climb',k=climb?'climb':'cruise',sp=num(v[k+'Speed']);
      const speedText=sp==null?null:sp+'KT'+(mach(v[k+'Mach'])?'/M'+mach(v[k+'Mach']):'');
      const schedule=field('schedules',s.tab+' Schedule',v[k+'Schedule']==='Pilot-Defined'?'Pilot-Defined':speedText);
      const display=schedule.replace('</button>',(v[k+'Schedule']==='Pilot-Defined'?quantity(speedText):'')+'</button>');
      if(climb)return display+field('num:transitionAlt','Transition Altitude',v.transitionAlt,'FT')+key('terminal','Terminal Area Speed Target','<span>Terminal Area Speed Target</span>'+quantity(v.terminalSpeed,'KT')+'<span>below '+quantity(v.terminalAgl,'FT')+' (AGL)</span><span>within '+quantity(v.terminalRadius==null?null:Number(v.terminalRadius).toFixed(1),'NM')+' of '+escape(plan(s).setup.origin)+'</span>',{cls:'gl-field'});
      let planned=num(v.cruiseAlt);
      const selectedAlt=s.example||s.mode==='standby'?null:num(globalThis.AvionicsApp?.state?.altitude);
      if(planned!=null&&selectedAlt!=null)planned=Math.max(planned,selectedAlt);
      const fl=v.cruiseMode==='Flight Level';
      return display+field('altitude','Cruise Altitude',fl&&planned!=null?'FL'+Math.round(planned/100):planned,fl?'':'FT')+key('survey','Altitude Survey',null,{disabled:!s.example||s.mode==='standby'});
    }
    const compareLabels=['DEST','DIS RMNG','ETE RMNG','ETA','DEST Weight','Fuel to DEST','Fuel to ALTN','Reserve Fuel','Minimum Fuel','Excess Fuel'];
    function compareValues(slot){
      if(s.example){
        if(slot==='Active')return ['KCOS','621NM','2+22','22:21UTC','8098LB','952LB','1161LB','212LB','1161LB','1436LB'];
        if(slot==='Standby 1')return ['KPUB','457NM','1+30','21:29UTC','8331LB','719LB','——LB','0LB','719LB','1881LB'];
        return [];
      }
      const f=flight(),standby=slot.startsWith('Standby'),index=standby?Number(slot.slice(-1))-1:null;
      const record=standby?globalThis.NativeSDU.standbyPlan(index):slot==='Modified'?f.mod||f:f;
      const route=record?.route||[],dest=route.at(-1);
      if(!dest)return [];
      const plans=globalThis.PrimePages.state,perf=standby?record.perfPlan:slot==='Modified'?(plans.mods.Active||plans.plans.Active):plans.plans.Active;
      const points=new Map([...(f.points||[]),...(record.waypoints||[])].map(w=>[w.id,w]));
      function legDistance(from,to){const a=points.get(from),b=points.get(to);return a&&b?Math.hypot(b.x-a.x,b.y-a.y):null;}
      let remaining=num(f.remaining);
      if(standby||slot==='Modified'){
        remaining=0;for(let i=1;i<route.length;i++){const leg=legDistance(route[i-1],route[i]);if(leg==null){remaining=null;break;}remaining+=leg;}
      }
      const qty=(n,u)=>num(n)==null?'——'+u:Math.round(n)+u;
      if(!perf)return [dest,qty(remaining,'NM')];
      const v=perf.vnav,w=perf.weight,cruise=num(v.cruiseSpeed),wind=num(v.windSpeed),flow=num(v.flow),fuel=num(w.fuel);
      const speed=cruise==null?null:cruise-(wind||0)*Math.cos(((num(v.windDir)||0)-(num(v.course)||0))*Math.PI/180);
      const hours=remaining!=null&&speed>0?remaining/speed:null;
      const toDest=hours!=null&&flow!=null?hours*flow:null;
      const altn=perf.setup.alternate,altNm=altn?legDistance(dest,altn):null,toAlt=altNm!=null&&speed>0&&flow!=null?altNm/speed*flow:null;
      const reserve=num(w.holding)!=null&&flow!=null?(Number(w.holding)*flow/60+(num(w.other)||0)):null;
      const minimum=toDest==null||reserve==null||altn&&toAlt==null?null:toDest+(toAlt||0)+reserve;
      const excess=minimum!=null&&fuel!=null?fuel-minimum:null;
      const operating=num(w.operatingOverride)??(num(w.empty)!=null?Number(w.empty)+(num(w.crew)||0)+(num(w.stores)||0):null);
      const zero=num(w.zeroOverride)??(operating!=null?operating+(num(w.cargo)||0)+(num(w.passengers)||0)*(num(w.perPerson)||0):null);
      const weight=zero!=null&&fuel!=null&&toDest!=null?zero+fuel-(num(w.taxi)||0)-toDest:null;
      const minutes=hours==null?null:Math.round(hours*60),eta=minutes==null?null:new Date(Date.now()+minutes*60000);
      return [dest,qty(remaining,'NM'),minutes==null?'——':Math.floor(minutes/60)+'+'+String(minutes%60).padStart(2,'0'),eta?eta.toISOString().slice(11,16)+'UTC':'——UTC',qty(weight,'LB'),qty(toDest,'LB'),qty(toAlt,'LB'),qty(reserve,'LB'),qty(minimum,'LB'),qty(excess,'LB')];
    }
    function compareScreen(){
      const [l,r]=s.compareSlots,left=compareValues(l),right=compareValues(r);
      const slotButton=(n,slot)=>key('compare-slot:'+n,'Flight Plan '+slot,'<span>Flight Plan</span>'+quantity(slot),{cls:'gl-field'});
      return '<div class="dp-compare">'+slotButton(0,l)+'<small>Versus</small>'+slotButton(1,r)+compareLabels.map((label,i)=>{
        const cell=vals=>'<b'+(i===9&&String(vals[i]).startsWith('-')?' class="dp-low"':'')+'>'+escape(vals[i]??'——')+'</b>';
        return cell(left)+'<small>'+label+'</small>'+cell(right);
      }).join('')+'</div>';
    }
    function activeFlight(){
      const r=data(s,'ret'),f=flight();let out='';
      if(s.example?!s.activated:canReturn())out+=key('activate','Activate Emergency Return','<span>✈　Activate Emergency Return</span><small>'+escape(r.airport)+' '+escape(r.approach?.name||'')+'</small>',{cls:'dp-activate'});
      const rows=s.example?(s.activated?[[r.approach.transitionName,'','']]:[['HDG 012°','1700FT','140KT'],['HDG 012° MANSEQ','16300FT','140KT'],['Direct To MCI','FL215','140KT'],['289° DIGGY','24000FT','Climb M.490'],['288° TIFTO','——FT','M.490']]):(f.route||[]).slice(1).map(id=>[id,num(f.constraints?.[id]?.altitude),num(f.constraints?.[id]?.speed)]);
      out+='<div class="dp-fpl-head">'+escape(s.example?'KMKC / KCOS':(f.route?.[0]||'——')+' / '+(f.route?.at(-1)||'——'))+'　 ─　 ALT · FPA/Speed</div>'+rows.map(([id,alt,spd])=>'<div class="dp-fpl-row"><span>'+escape(id||'——')+'</span><span>'+escape(alt??'——')+'</span><span>'+escape(spd??'——')+'</span></div>').join('');return out;
    }
    const terminalFields=[['terminalSpeed','Speed','KT'],['terminalAgl','Altitude AGL','FT'],['terminalRadius','Radius','NM']];
    function pageBody(r){
      const p=plan(s),g=group();
      switch(s.page){
        case 'lnav':case 'performance':case 'fuel':return targets();
        case 'survey':{
          const rows=s.example?[[29000,'-130LB','+04:52'],[28000,'-105LB','+03:48'],[27000,'-79LB','+02:52'],[26000,'-54LB','+01:53']]:[];
          return field('separation','Altitude Separation',s.example?1000:null,'FT',{disabled:!s.example})+
            '<div class="dp-survey"><small>Cruise ALT</small><small>ΔFuel</small><small>ΔETE</small><small>Wind</small>'+rows.map(([alt,fuel,ete])=>key('survey-alt:'+alt,alt+'FT')+'<span>'+fuel+'</span><span>'+ete+'</span><span>H 30KT</span>').join('')+'</div>';
        }
        case 'separation':return key('survey','1000FT',null,{on:true});
        case 'clear-winds':return '<p>Delete User Winds and Temps?</p><div class="gl-fields">'+key('back','Cancel')+key('confirm-clear-winds','OK')+'</div>';
        case 'waypoint-winds':return waypointList();
        case 'forecast':return forecastForm();
        case 'compare-slot':return ['Active',...((s.example?s.modified:model().modified()||flight().mod)?['Modified']:[]),'Standby 1','Standby 2','Standby 3'].map(name=>key('compare-pick:'+name,name,null,{on:s.compareSlots[s.column]===name})).join('');
        case 'phases':if(s.mode==='standby'){
          const slot='Standby '+(s.standbySlot+1);
          return key('standby-weight',slot+' Weight & Fuel',null,{disabled:true})+key('phases-close',heading(s),null,{on:true})+key('phase:PERF Comparison','PERF Compare');
        }
        return phases.map(([n,a])=>key('phase:'+a,n,null,{on:n===titles[s.mode]})).join('');
        case 'menu':return ['init','return'].includes(s.mode)?key('reset','Reset Initialization'):field('num:empty','Basic Empty Weight',s.example&&s.mode!=='standby'?s.emptyWeight:p.weight?.empty,'LB')+(['vnav','standby'].includes(s.mode)?key('clear-winds','Delete User Winds and Temps'): '');
        case 'runways':return key('runway:','NONE')+runwayList(s,r.airport).map(x=>key('runway:'+x.id,x.id,'<strong>'+escape(x.id)+'</strong><span>No Wind Data</span><span>'+escape(x.length)+'FT × '+escape(x.width)+'FT</span>',{cls:'gl-rw-row',on:r.id===x.id})).join('');
        case 'intersection':return key('int:','NONE',null,{on:!r.intersection})+intersections.map(([n,len])=>field('int:'+n,n,len,'FT',{on:r.intersection===n})).join('');
        case 'cuts':{
          const c=s.cuts||={near:num(p[g].near)||0,far:num(p[g].far)||0};
          return field('cut:far',g==='ret'?'Shorten Rollout End':'Shorten Liftoff End',c.far,'FT')+field('cut:near',g==='ret'?'Shorten Touchdown End':'Shorten Brake Release End',c.near,'FT')+valueRow('Available',r.tora==null?null:r.tora-(g==='ret'?0:num(r.intersectionOffset)||0)-c.near-c.far,'FT')+key('save:cuts','Save');
        }
        case 'wind-source':return ['Pilot-Defined','METAR'].map(v=>key('wind-source:'+v,v,null,{on:r.source===v})).join('');
        case 'airport':return (s.example?['KMKC']:(flight().points||[]).filter(pt=>pt.type==='Airport'&&!pt.legacy).map(pt=>pt.id)).map(a=>key('airport:'+a,a,null,{on:r.airport===a})).join('');
        case 'approach-settings':{
          const a=s.pendingApproach,opts=[field('approaches','Approach',a?.name||'NONE'),field('transitions','Transition',a?.transitionName||null,'',{disabled:!a}),key('save:approach','Save')];return opts.join('');
        }
        case 'approaches':{
          const options=s.example?['ILS 04']:(globalThis.FlightSuite?.procedureCatalog?.('Approach',r.airport)||[]);
          return key('approach:none','NONE')+options.map((name,i)=>key('approach:'+i,name,null,{on:r.approach?.name===name})).join('');
        }
        case 'transitions':{
          const ap=s.pendingApproach;
          return (s.example?['OLATH iaf']:[0,1].map(i=>globalThis.FlightSuite.trainingChart('Approach',r.airport,ap.variant,ap.run,i)?.transition)).map((name,i)=>key('transition:'+i,name)).join('');
        }
        case 'schedules':{
          const v=p.vnav,k=s.tab==='Climb'?'climb':'cruise';
          return (s.tab==='Descent'?key('descent-default','M.470/230KT/-3.00°'):k==='climb'?key('climb-default','140KT/M.330'): '')+key('pilot-schedule','Pilot-Defined '+s.tab);
        }
        case 'terminal':return terminalFields.map(([f,n,u])=>{const k=s.tab==='Descent'?'descent'+f[0].toUpperCase()+f.slice(1):f;return field('num:'+k,n,p.vnav[k],u);}).join('');
        case 'bugs':{
          const d=s.draftBugs;const keys=['All On','All Off'].map((n,i)=>key('all:'+(i?'off':'on'),n,null,{disabled:!takeoffSpeeds.some(k=>d[k].speed!=null&&d[k].enabled!==!i)})).join('')+takeoffSpeeds.map(k=>key('bug:'+k,k,escape(k)+lamp(d[k].enabled))+field('speed:'+k,k+' speed',d[k].speed,'KT')).join('');
          return '<div class="gl-bug-layout"><div class="gl-tabs">'+key('bug-takeoff','Takeoff',null,{on:true})+key('bug-landing','Landing')+key('defaults','Restore Defaults',null,{cls:'gl-restore'})+'</div><div class="gl-bugs">'+keys+'</div></div>';
        }
        default:return '';
      }
    }
    function layout(r){
      const title=heading(s),init=['init','return'].includes(s.mode),vnav=['standby','vnav'].includes(s.mode),fpl=s.mode==='flight';
      const top='<header class="gl-head'+(s.mode==='standby'?' dp-stby-head':s.mode==='compare'?' dp-compare-head':'')+'">'+(s.mode==='standby'?key('leave-standby','Back',null,{cls:'dp-standby-back'}):'')+(init?'<span class="dp-title">Initialization</span>':key('phases',title,escape(title)+'<span class="gl-caret">▾</span>',{cls:'gl-phase',on:s.page==='phases'}))+(s.mode==='compare'?'':vnav?key('plan','Plan','Plan'+lamp(!!globalThis.PerfPlanMFW?.active(s.seat,s.standbySlot??null)),{cls:'gl-diagram'}):fpl?key('map','Map',null,{cls:'gl-diagram'}):key('diagram','Diagram','Diagram'+lamp(!!globalThis.TakeoffDiagram?.enabled?.(s.seat)),{cls:'gl-diagram',disabled:s.mode==='return'}))+key('menu','Menu','☰',{cls:'gl-menu'})+'</header>';
      if(s.mode==='compare')return top+compareScreen();
      if(fpl)return top+'<div class="gl-panel dp-flight">'+activeFlight()+'</div>';
      const tabs=init?['Setup','Weight & Fuel','Takeoff','Emergency Return']:vnav?[s.mode==='standby'?'Summary':'Targets & Progress','Climb','Cruise','Descent','Winds & Temps']:['Runway','Conditions','Takeoff Data'];
      const active=init?(s.mode==='return'?'Emergency Return':'Takeoff'):s.tab;
      let nav=tabs.map(t=>key('tab:'+t,t,null,{on:t===active})).join('');
      const modified=s.mode==='standby'?false:s.example?s.modified:model().modified();
      if(modified&&s.mode!=='standby'&&(!init||(!s.example&&globalThis.PrimePages.state.init.status!=='Pendente')))nav+='<div class="gl-mod">'+key('discard','Delete MOD')+key('execute','Execute MOD')+'</div>';
      else if(init && (s.example||globalThis.PrimePages.state.init.status==='Pendente')){
        const p=plan(s),ready=!!(p.setup.origin&&p.setup.destination&&num(p.takeoff.required)>0&&num(p.ret.required)>0);
        nav+=key('init-action',s.example&&s.mode==='init'?'Bypass INIT':ready?'Accept INIT':'Bypass INIT',null,{cls:'gl-restore'});
      }
      const body=init?runway(r,s.mode==='return'):vnav?vnavBody():s.tab==='Conditions'?wind(r):s.tab==='Takeoff Data'?'<div class="gl-rwid">'+escape((r.airport||'——')+' RW'+(r.id||'——'))+'</div>'+readout(r,true):runway(r);
      return top+'<div class="gl-layout"><nav class="gl-tabs">'+nav+'</nav><div class="gl-content">'+body+'</div></div>';
    }
    const backHeader=title=>'<header class="gl-subhead">'+key('back','Back','↶')+'<span>'+escape(title)+'</span></header>';
    function keypad(e){
      const mode=e.altMode?['MSL','Flight Level']:e.windRef?['MAG','TRUE']:[];
      const extras=mode.map(v=>key('unit:'+v,v,null,{on:(e.altMode||e.windRef)===v})).join('');
      return backHeader(e.title)+'<div class="gl-pad"><div class="dp-entry-value">'+(e.altMode==='Flight Level'?'<span class="gl-unit">FL</span>':'')+'<input type="number" inputmode="decimal" class="gl-number" aria-label="'+escape(e.title)+'" min="'+e.min+'" max="'+e.max+'" step="'+(e.step||1)+'" value="'+escape(e.value)+'" required>'+(e.altMode==='Flight Level'?'':'<span class="gl-unit">'+escape(e.unit)+'</span>')+'</div>'+key('erase','Backspace','⌫',{cls:'gl-del'})+(extras?'<div class="gl-refs">'+extras+'</div>':'')+'<div class="gl-digits">'+['1','2','3','4','5','6','7','8','9',e.step?' .':'','0',e.min<0?'±':''].map(x=>x?key('digit:'+x.trim(),x.trim()):'<i></i>').join('')+'</div><div class="dp-enter">'+(e.remove?key('remove',e.altMode?'Delete Altitude':'Revert to Published'):'')+key('enter','Enter','↵ Enter')+'</div></div>';
    }
    function draw(force=false){
      if(closed)return;
      const r=data(s,group()),p=plan(s);
      const liveProgress=!s.example&&(s.mode==='compare'||s.mode==='vnav'&&['Targets & Progress','Winds & Temps'].includes(s.tab))?flight():null;
      const signature=JSON.stringify([liveProgress&&[liveProgress.route,liveProgress.activeLeg,liveProgress.direct,round(liveProgress.remaining),round(liveProgress.groundspeed),round(liveProgress.trackTrue)],s.page,s.tab,s.mode,s.edit?.title,s.edit?.unit,s.error,s.mode==='standby'?[standbyRecord(s)?.route,p.setup,p.weight]:s.example?s.modified:model().modified(),r,s.draftBugs,s.cuts,p.vnav,bugs(),s.activated,s.compareSlots,globalThis.PerfPlanMFW?.active(s.seat,s.standbySlot??null),globalThis.TakeoffDiagram?.enabled?.(s.seat),s.mode==='flight'?flight().route:null,s.mode==='vnav'&&!s.example?globalThis.AvionicsApp?.state?.altitude:null]);
      if(!force&&signature===last)return;last=signature;
      if(!force&&s.edit&&root.querySelector('.gl-number'))return;
      const scroll=root.querySelector('.gl-content')?.scrollTop||0,keep=root.dataset.section===s.mode+s.tab;
      const names={'compare-slot':'Flight Plan',survey:'Altitude Survey',separation:'Altitude Separation','clear-winds':'PERF VNAV Menu',lnav:'LNAV/VNAV Details',performance:'Performance Details',fuel:'Fuel Details','waypoint-winds':'Waypoint Winds and Temps Aloft',forecast:(s.waypoint||'')+' Wind and Temperature',phases:heading(s),menu:['init','return'].includes(s.mode)?'Initialization Menu':'PERF VNAV Menu',runways:'Runways',intersection:'Intersection Takeoff',cuts:(r.airport||'')+' RW'+(r.id||'')+'　'+(group()==='ret'?'Landing Distance Available':'Declared Distance'),'wind-source':'Wind Source',airport:'Emergency Return Airport','approach-settings':'Approach',approaches:'Approach',transitions:'Transition',schedules:s.tab+' Schedule',terminal:'Terminal Area Speed Target',bugs:'Speed Bugs'};
      const html=s.edit?keypad(s.edit):s.page==='phases'?'<div class="dp-phase-head">'+key('phases-close',heading(s),escape(heading(s))+' ▾',{cls:'gl-phase',on:true})+'</div><div class="gl-phase-list">'+pageBody(r)+'</div>':s.page?backHeader(names[s.page]||s.page)+(s.page==='bugs'?pageBody(r):'<div class="gl-panel dp-subpanel">'+pageBody(r)+'</div>'):layout(r);
      root.innerHTML=html+(s.error?'<output class="gl-notice" role="status">'+escape(s.error)+'</output>':'');root.dataset.section=s.mode+s.tab;
      const content=root.querySelector('.gl-content');if(content&&keep)content.scrollTop=scroll;
      if(s.mode==='standby'&&!s.manualSummary&&!standbyRecord(s)?.route?.length){
        for(const el of root.querySelectorAll('.gl-content button,.dp-subpanel [data-dp="num:empty"],[data-dp="clear-winds"],[data-dp="plan"]'))el.disabled=true;
      }
    }
    function update(){draw(true);emit();}
    function editNamed(name){
      const r=data(s,group()),v=plan(s).vnav;
      const fields={transitionLevel:['Transition Level','FL',0,450],descentTerminalSpeed:['Speed','KT',40,400],descentTerminalAgl:['Altitude AGL','FT',0,45000],descentTerminalRadius:['Radius','NM',0,200],windAlt:['Altitude','FT',0,50000],isa:['ΔISA','°C',-100,100],required:['Required Distance','FT',0,30000],width:['Width','FT',1,500],course:['Heading','°',1,360],elevation:['Elevation','FT',-1500,20000],slope:['Slope','%',-10,10],
        terminalSpeed:['Speed','KT',40,400],terminalAgl:['Altitude AGL','FT',0,45000],terminalRadius:['Radius','NM',0,200],transitionAlt:['Transition Altitude','FT',0,45000],empty:['Basic Empty Weight','LB',1,25000]};
      const [label,unit,min,max]=fields[name]||[name,'KT',40,240];
      const slot=name==='empty'?'weight':Object.hasOwn(v,name)||['transitionAlt','transitionLevel','windAlt','isa'].includes(name)||name.startsWith('terminal')||name.startsWith('descentTerminal')?'vnav':group();
      const val=slot==='weight'?(s.example&&s.mode!=='standby'?s.emptyWeight:plan(s).weight.empty):slot==='vnav'?v[name]:r[name];
      const set=n=>{if(slot==='weight'&&s.example&&s.mode!=='standby')s.emptyWeight=n;else write(s,slot,{[name]:n});};
      const opts={};if(['slope','terminalRadius'].includes(name))opts.step='.01';
      if(name==='transitionAlt'&&s.example&&s.mode!=='standby')opts.remove=()=>set(18000);
      numberEdit(label,val,unit,min,max,set,opts);
    }
    function checkEdit(){
      const e=s.edit,f=root.querySelector('.gl-number');if(!e||!f||!f.reportValidity())return false;
      const n=Number(f.value);e.value=f.value;s.edit=null;e.onSave(n,e);if(s.edit)s.edit.previous=e;return true;
    }
    function chooseTab(t){
      if(['init','return'].includes(s.mode)){
        if(t==='Setup'||t==='Weight & Fuel')return go(t==='Setup'?'1-58':'5-167');
        s.mode=t==='Emergency Return'?'return':'init';
      }else s.tab=t;changePage('');
    }
    function action(cmd){
      const [act,arg]=cmd.split(':'),r=data(s,group()),g=group(),p=plan(s);s.error='';
      switch(act){
        case 'back':if(s.edit)s.edit=s.edit.previous||null;else if(s.page==='bugs')saveBugs();else if(s.page==='separation')changePage('survey');else if(s.page==='clear-winds')changePage('menu');else if(s.page==='forecast')changePage('waypoint-winds');else if(['approaches','transitions'].includes(s.page))changePage('approach-settings');else changePage('');break;
        case 'tab':chooseTab(arg);break;
        case 'phase':if(arg==='Takeoff Assistant'){s.mode='takeoff';s.tab='Runway';changePage('');}else if(arg==='PERF VNAV')go('5-184');else if(arg==='Landing PERF')go('5-198');else if(arg==='PERF Comparison'){if(s.mode==='compare')changePage('');else go('5-211',s.mode==='standby'?{sub:{compareSlot:s.standbySlot}}:{});}else hooks.open?.(arg);break;
        case 'phases-close':changePage('');break;
        case 'phases':if(s.mode==='flight')go('5-98');else changePage('phases');break;
        case 'cut':{
          const other=arg==='near'?'far':'near',size=Math.max(0,(r.length||0)-(num(r.intersectionOffset)||0)-s.cuts[other]);
          numberEdit(arg==='near'?(g==='ret'?'Shorten Touchdown End':'Shorten Brake Release End'):(g==='ret'?'Shorten Rollout End':'Shorten Liftoff End'),s.cuts[arg],'FT',0,size,n=>{s.cuts[arg]=n;});break;
        }
        case 'cuts':s.cuts={near:num(p[g].near)||0,far:num(p[g].far)||0};changePage('cuts');break;
        case 'save':if(arg==='approach')write(s,'ret',{approach:s.pendingApproach});else write(s,g,s.cuts);changePage('');break;
        case 'int':{
          const x=intersections.find(row=>row[0]===arg);
          write(s,g,{intersection:x?.[0]||'',intersectionOffset:x?Math.max(0,r.length-x[1]):0,near:0,far:0});changePage('');break;
        }
        case 'runway':{
          if(arg===r.id){changePage('');break;}
          const rw=runwayList(s,r.airport).find(q=>q.id===arg)||{id:'',length:null};
          write(s,g,{...rw,manualRunway:true,airport:r.airport,near:0,far:0,intersection:'',intersectionOffset:0,approach:null,headwind:null,crosswind:null,course:rw.course??null,elevation:rw.elevation??null,slope:rw.slope??null});changePage('');break;
        }
        case 'reload':{
          const rw=runwayList(s,r.airport).find(x=>x.id===r.id);
          if(rw)write(s,g,{...rw,near:0,far:0,intersection:'',intersectionOffset:0});break;
        }
        case 'diagram':globalThis.TakeoffDiagram?.toggle?.(s.seat,()=>diagramData(s.seat));break;
        case 'num':editNamed(arg);break;
        case 'bugs':openBugs();break;
        case 'bug-landing':go('5-202');break;
        case 'bug-takeoff':break;
        case 'defaults':for(const k of takeoffSpeeds)s.draftBugs[k]={speed:s.example?samplePlan(s.id).takeoff[k]:null,enabled:s.example};break;
        case 'all':for(const b of Object.values(s.draftBugs))if(b.speed!=null)b.enabled=arg==='on';break;
        case 'bug':case 'speed':{
          const b=s.draftBugs[arg];if(act==='bug'&&b.speed!=null)b.enabled=!b.enabled;
          else numberEdit(arg,b.speed,'KT',40,240,n=>{b.speed=n;});break;
        }
        case 'accept':{
          const valid=takeoffSpeeds.filter(k=>num(r[k])!=null),already=valid.every(k=>bugs()[k]?.enabled&&bugs()[k]?.speed===num(r[k]));
          valid.forEach(k=>sendBug(k,num(r[k]),!already));break;
        }
        case 'wind-source':if(!arg)changePage(act);else {const metar=arg==='METAR'&&s.example&&s.id==='5-178';
          write(s,g,{source:arg,wind:metar?60:null,speed:metar?8:null,windRef:metar?'TRUE':'MAG',headwind:null,crosswind:null});changePage('');}break;
        case 'metar':write(s,g,{wind:60,speed:8,windRef:'TRUE',headwind:null,crosswind:null});break;
        case 'wind':numberEdit('Wind Direction',r.wind,'°',0,360,(direction,e)=>numberEdit('Wind Speed',r.speed,'KT',0,150,n=>write(s,g,{wind:direction,windRef:e.windRef,speed:n,headwind:null,crosswind:null})),{windRef:r.windRef||'MAG'});break;
        case 'sync':write(s,'ret',{sync:!p.ret.sync,approach:null,...(p.ret.sync?{airport:r.airport,id:r.id,length:r.length,wind:r.wind,windRef:r.windRef,speed:r.speed,course:r.course}:{})});break;
        case 'airport':if(!arg)changePage('airport');else {write(s,'ret',{airport:arg,id:'',length:null,approach:null,near:0,far:0,required:'',headwind:null,crosswind:null});changePage('');}break;
        case 'approach-settings':s.pendingApproach=r.approach?{...r.approach}:null;changePage(act);break;
        case 'approach':if(arg==='none'){s.pendingApproach=null;changePage('approach-settings');}else {
          const run=runwayList(s,r.airport).findIndex(x=>x.id===r.id),variant=Number(arg);
          if(run<0)throw Error('Select a runway first.');
          const name=s.example?'ILS 04':globalThis.FlightSuite.procedureCatalog('Approach',r.airport)[variant];
          const first=s.example?'OLATH iaf':globalThis.FlightSuite.trainingChart('Approach',r.airport,variant,run,0)?.transition;
          s.pendingApproach={name,variant,run,transition:0,transitionName:first};changePage('approach-settings');
        }break;
        case 'transition':{
          const a=s.pendingApproach,i=Number(arg),name=s.example?'OLATH iaf':globalThis.FlightSuite.trainingChart('Approach',r.airport,a.variant,a.run,i)?.transition;
          s.pendingApproach={...a,transition:i,transitionName:name};changePage('approach-settings');break;
        }
        case 'activate':if(s.example)s.activated=true;else {activateReturn();go('5-98');}break;
        case 'leave-standby':hooks.back?.();return;
        case 'compare-slot':s.column=Number(arg);changePage('compare-slot');break;
        case 'compare-pick':s.compareSlots[s.column]=arg;changePage('');break;
        case 'plan':globalThis.PerfPlanMFW?.toggle(s.seat,{example:s.example,figure:s.id,plan:()=>plan(s),standbySlot:s.standbySlot,route:s.mode==='standby'?()=>[...(standbyRecord(s)?.route||[])]:undefined});break;
        case 'map':hooks.open?.('Map');break;
        case 'survey':case 'separation':case 'clear-winds':changePage(act);break;
        case 'survey-alt':write(s,'vnav',{cruiseAlt:Number(arg)});changePage('');break;
        case 'confirm-clear-winds':write(s,'vnav',{waypointWinds:{},windDir:null,windSpeed:null,isa:null});changePage('');break;
        case 'detail':changePage(arg);break;
        case 'waypoint-winds':changePage(act);break;
        case 'forecast':s.waypoint=arg;s.forecastChanged=false;s.forecast={...forecastFor(arg,p.vnav)};changePage('forecast');break;
        case 'forecast-num':numberEdit(arg==='altitude'?'At Altitude':'Temperature',s.forecast[arg],arg==='altitude'?'FT':'°C',arg==='altitude'?0:-100,arg==='altitude'?50000:100,n=>{s.forecast[arg]=n;s.forecastChanged=true;});break;
        case 'forecast-wind':{
          const station=s.page==='forecast',d=station?s.forecast:{direction:p.vnav.windDir,speed:p.vnav.windSpeed};
          numberEdit('Wind Direction',d.direction,'°',0,360,dir=>numberEdit('Wind Speed',d.speed,'KT',0,150,n=>{
            if(station){Object.assign(s.forecast,{direction:dir,speed:n});s.forecastChanged=true;}else write(s,'vnav',{windDir:dir,windSpeed:n});
          }));break;
        }
        case 'save-forecast':case 'clear-forecast':{
          const values={...p.vnav.waypointWinds};
          if(act==='clear-forecast')delete values[s.waypoint];else values[s.waypoint]={...s.forecast};
          write(s,'vnav',{waypointWinds:values});s.forecastChanged=false;s.forecast={...forecastFor(s.waypoint,plan(s).vnav)};break;
        }
        case 'altitude':altitudeEdit();break;
        case 'pilot-schedule':{
          const k=s.tab.toLowerCase(),v=p.vnav;
          if(k==='descent'){
            numberEdit('Pilot-Defined Descent IAS',v.descentSpeed,'KT',40,400,ias=>numberEdit('Pilot-Defined Descent Mach',v.descentMach,'M',.1,1,m=>numberEdit('Descent FPA',v.fpa==null?'':-Math.abs(v.fpa),'°',-9,-.1,a=>{write(s,'vnav',{descentSpeed:ias,descentMach:m,fpa:Math.abs(a),descentSchedule:'Pilot-Defined'});changePage('');},{step:'.01'}),{step:'.001'}));break;
          }
          numberEdit('Pilot-Defined '+s.tab+' IAS',v[k+'Speed'],'KT',40,400,ias=>numberEdit('Pilot-Defined '+s.tab+' Mach',v[k+'Mach'],'M',.1,1,(m)=>{write(s,'vnav',{[k+'Speed']:ias,[k+'Mach']:m,[k+'Schedule']:'Pilot-Defined'});changePage('');},{step:'.001'}));break;
        }
        case 'descent-default':write(s,'vnav',{descentSpeed:230,descentMach:.47,fpa:3,descentSchedule:''});changePage('');break;
        case 'climb-default':write(s,'vnav',{climbSpeed:140,climbMach:.330,climbSchedule:''});changePage('');break;
        case 'unit':{
          const e=s.edit;if(e.windRef)e.windRef=arg;else if(e.altMode!==arg){const old=num(e.value);e.altMode=arg;e.unit=arg==='MSL'?'FT':'FL';e.max=arg==='MSL'?45000:450;e.value=old==null?'':String(arg==='MSL'?old*100:Math.round(old/100));e.fresh=true;}break;
        }
        case 'remove':{const fn=s.edit.remove;s.edit=null;fn();break;}
        case 'erase':s.edit.value=String(s.edit.value).slice(0,-1);s.edit.fresh=false;break;
        case 'digit':{const e=s.edit;const prev=e.fresh?'':String(e.value);e.value=arg==='±'?String(-(Number(e.value)||0)):prev+arg;e.fresh=false;break;}
        case 'enter':if(!checkEdit())return;break;
        case 'execute':if(s.example){s.saved=structuredClone(s.sample);s.modified=false;}else model().execute();break;
        case 'discard':if(s.example){s.sample=structuredClone(s.saved);s.modified=false;}else model().discard();break;
        case 'reset':go('1-61');break;
        case 'init-action':{
          if(s.example){if(s.mode==='init')go('1-60');else {s.mode='takeoff';s.tab='Runway';changePage('');}}
          else if(p.setup.origin&&p.setup.destination&&num(p.takeoff.required)>0&&num(p.ret.required)>0){model().accept(false);s.mode='takeoff';s.tab='Runway';}else go('1-60');break;
        }
        case 'menu':case 'intersection':case 'transitions':case 'approaches':case 'runways':case 'schedules':case 'terminal':changePage(act);break;
      }
      update();
    }
    root.addEventListener('click',e=>{const b=e.target.closest('[data-dp]');if(!b||b.disabled)return;e.stopPropagation();try{action(b.dataset.dp);}catch(error){s.error=error.message;update();}});
    root.addEventListener('input',e=>{if(e.target.matches('.gl-number')&&s.edit){s.edit.value=e.target.value;s.edit.fresh=false;}});
    root.addEventListener('keydown',e=>{
      const cancel=e.key==='Escape'&&(s.edit||s.page),enter=e.key==='Enter'&&s.edit&&e.target.matches('.gl-number');
      if(cancel||enter){e.stopPropagation();e.preventDefault();action(cancel?'back':'enter');}
    });
    const refresh=()=>{if(!closed&&!frame)frame=requestAnimationFrame(()=>{frame=0;draw();});};
    const events=['standby-plan-change','takeoff-perf-change','window-manager-change','prime-pages-change','avionics-change','flight-change'];
    for(const event of events)window.addEventListener(event,refresh);
    draw();emit();
    if(s.example&&s.id==='5-181'&&!s.diagramStarted){s.diagramStarted=true;queueMicrotask(()=>{if(seats.get(s.seat)===s&&!globalThis.TakeoffDiagram?.enabled?.(s.seat))globalThis.TakeoffDiagram?.toggle?.(s.seat,()=>diagramData(s.seat));});}
    return ()=>{closed=true;if(frame)cancelAnimationFrame(frame);for(const e of events)window.removeEventListener(e,refresh);};
  }
  function unmount(host){const end=mounted.get(host);if(end){mounted.delete(host);end();}}
  function mount(host,id,hooks={}){
    if(!Object.hasOwn(modes,id))return false;unmount(host);
    const seat=hooks.display||'SDU1',ex=!!hooks.example;let s=hooks.pageState?hooks.pageState.departurePerf:seats.get(seat);
    if(id==='5-183'&&ex&&mirrors183.has(seat))s=mirrors183.get(seat).session;
    if(!s||s.id!==id||s.example!==ex||s.mode==='standby'&&s.standbySlot!==(hooks.sub?.standbySlot??0))s=initial(id,ex,seat,hooks.sub);
    if(hooks.pageState)hooks.pageState.departurePerf=s;
    seats.set(seat,s);
    if(['takeoff','init'].includes(s.mode))takeoffSource.set(seat,s);
    if(globalThis.NativeSDU?.mountWindow){
      const ok=NativeSDU.mountWindow(host,{...hooks,id,title:heading(s),ownsTitle:true},inner=>mountAt(inner,s,hooks));
      if(ok)mounted.set(host,()=>NativeSDU.unmount(host));return ok;
    }
    host.replaceChildren();mounted.set(host,mountAt(host,s,hooks));return true;
  }
  // The manual exercise can be viewed on an MFW while the onside SDU is operated.
  function mirror183(host,hooks={}){
    if(!host)return ()=>{};
    mirrorHosts.get(host)?.();
    if(hooks.example!==true)return ()=>{};
    const seat=hooks.seat==='SDU2'||(!hooks.seat&&hooks.display==='SDU2')?'SDU2':'SDU1';
    let mirror=mirrors183.get(seat);
    if(!mirror){
      const current=seats.get(seat);
      mirror={session:current?.example&&current.id==='5-183'?current:initial('5-183',true,seat),count:0};
      mirrors183.set(seat,mirror);
    }
    mirror.count++;
    const stage=document.createElement('div');stage.className='dp-mfw-plan';host.replaceChildren(stage);
    const dispose=mountAt(stage,mirror.session,{...hooks,display:seat});
    let active=true;
    function close(){
      if(!active)return;active=false;dispose();stage.remove();mirrorHosts.delete(host);
      if(!--mirror.count)mirrors183.delete(seat);
    }
    mirrorHosts.set(host,close);return close;
  }
  function entry(name){return ['PERF Compare','PERF Comparison'].includes(name)?'5-211':['PERF VNAV','Active PERF VNAV'].includes(name)?'5-184':['Takeoff Assistant','Active Takeoff PERF','Takeoff PERF'].includes(name)?'5-174':name==='Emergency Return'?'5-182':null;}
  return {has:id=>Object.hasOwn(modes,id),entry,title:id=>titles[modes[id]],mount,unmount,diagramData,exampleData,canReturn,activateReturn,mirror183};
})();
