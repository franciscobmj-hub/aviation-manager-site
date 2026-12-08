/* Active Landing PERF. Guide 190-03021-01 Rev. A, figures 5-198 through 5-203. */
globalThis.GuideLanding = (() => {
  'use strict';
  const pages = {'5-198':'Runway','5-199':'Runway','5-200':'Conditions','5-201':'Landing Data','5-202':'Landing Data','5-203':'Landing Data'};
  const phases = {'Active Weight & Fuel':'Weight & Fuel','Active Takeoff PERF':'Takeoff Assistant','Active PERF VNAV':'PERF VNAV','Active Landing PERF':'Landing PERF','PERF Compare':'PERF Comparison'};
  const speedNames = ['Vref','Vapp','Vga'];
  const mounts = new Map(), sessions = new Map(), selected = new Map();
  const number = value => value === '' || value == null || !Number.isFinite(+value) ? null : +value;
  const rounded = value => value == null ? null : Math.round(value);
  const emit = () => window.dispatchEvent(new CustomEvent('landing-perf-change'));
  const diagramData = seat => selected.has(seat) ? data(selected.get(seat)) : null;
  const model = () => globalThis.PrimePages?.initModel;
  const feet = meters => meters == null ? null : Math.round(meters / .3048);
  function exampleData(figure='5-201') {
    const diagram = figure === '5-203', conditions = figure === '5-200';
    return {example:true,figure,airport:'KCOS',id:'35R',course:353,length:13500,lda:13500,width:150,near:0,far:0,available:13500,required:3200,margin:10300,
      elevation:diagram ? 6103 : 6045,slope:diagram ? .62 : 1.19,headwind:diagram ? 10 : 5,crosswind:0,source:conditions?'METAR':'Pilot-Defined',
      wind:conditions?40:null,speed:conditions?6:null,windRef:conditions?'TRUE':'MAG',surface:'Normal',Vref:99,Vapp:diagram?95:99,Vga:130};
  }
  const exampleRunways = [{id:'17R',length:11022},{id:'31',length:8270},{id:'35L',length:11022},{id:'35R',length:13500}];
  function rwList(s,airport) {
    if(s.example)return airport==='KCOS'?exampleRunways.map(r=>({...r,width:150,...(r.id==='35R'?{course:353,elevation:s.figure==='5-203'?6103:6045,slope:s.figure==='5-203'?.62:1.19}:{})})):[];
    const variation=globalThis.FlightSuite?.state?.().magneticVariation;
    return (globalThis.FlightSuite?.trainingRunways?.(airport)||[]).filter(Boolean).map(r=>({id:r.id,length:feet(r.lengthM),width:feet(r.widthM),elevation:rounded(r.elevationFt),course:r.trueHeading!=null && variation!=null ? Math.round((r.trueHeading-variation+360)%360)||360:null}));
  }
  function source(s) {
    if(s.example)return s.sample;
    const plan=model()?.plan(), flight=globalThis.FlightSuite?.state?.()||{}, alt=s.target==='ALTN', slot=alt?'alternate':'landing';
    const activeAirport=flight.route?.at(-1), planned=plan?.setup?.destination;
    const changedDestination=model()?.modified?.() && planned!==globalThis.PrimePages?.state?.plans?.Active?.setup?.destination;
    const airport=alt?(plan?.setup?.alternate||''):(changedDestination?planned:activeAirport||planned)||'';
    const saved=plan?.[slot]||{}, fms=!alt && flight.destinationRunway?.airport===airport ? flight.destinationRunway:null;
    const procedure=flight.procedures?.Approach||flight.procedures?.Arrival;
    const proc=procedure?.airport===airport && fms ? fms.id : null;
    const id=(proc && saved.linkedProcedure!==proc ? proc:null)||(saved.airport===airport?saved.id:'')||fms?.id||'';
    const db=rwList(s,airport).find(r=>r.id===id)||{};
    const same=airport && saved.airport===airport && saved.id===id;
    const stored=same?saved:plan?.landingRunwayEntries?.[slot+'|'+airport+'|'+id]||{};
    const length=number(stored.length)>0?number(stored.length):db.length??null;
    return {...db,...stored,airport,id,length,lda:length,course:number(stored.course)??db.course??null,elevation:number(stored.elevation)??db.elevation??null,
      width:number(stored.width)??db.width??null,slope:number(stored.slope)??db.slope??null,linkedProcedure:proc,
      source:stored.source||'Pilot-Defined',windRef:stored.windRef||'MAG',example:false};
  }
  function data(s) {
    const r={...source(s)}, near=number(r.near)||0,far=number(r.far)||0;
    r.available=r.length!=null?Math.max(0,r.length-near-far):null;
    r.required=number(r.required);
    r.margin=r.available!=null && r.required!=null?r.available-r.required:null;
    if(r.headwind==null || r.crosswind==null){
      const speed=number(r.speed), direction=number(r.wind), magnetic=number(globalThis.FlightSuite?.state?.().magneticVariation);
      let course=number(r.course);
      if(r.windRef==='TRUE')course=course!==null && magnetic!==null&&!s.example?course+magnetic:null;
      const a=direction!==null && course!==null ? (direction-course)*Math.PI/180:null;
      r.headwind=speed===0?0:a!==null&&speed!==null?Math.round(speed*Math.cos(a)):null;
      r.crosswind=speed===0?0:a!==null&&speed!==null?Math.round(speed*Math.sin(a)):null;
    }
    for(const k of speedNames)r[k]=number(r[k]);
    return r;
  }
  function write(s,patch,newRunway=false) {
    if(s.example){Object.assign(s.sample,patch);emit();return;}
    const r=source(s),slot=s.target==='ALTN'?'alternate':'landing';
    const plan=model().edit(), existing=plan[slot]||{}, entries=plan.landingRunwayEntries||={};
    if(existing.airport&&existing.id)entries[[slot,existing.airport,existing.id].join('|')]={...existing};
    const key=[slot,r.airport,newRunway?patch.id:r.id].join('|');
    const merged=newRunway ? {...patch,...entries[key]} : {...r,...patch};
    plan[slot]={...merged,airport:r.airport,id:newRunway?patch.id:r.id,linkedProcedure:r.linkedProcedure};
    entries[key]={...plan[slot]};model().save();emit();
  }
  function bugs(s) {
    if(s.example)return s.bugs;
    return globalThis.AvionicsApp?.state?.bugs||{};
  }
  function setBug(s,k,value,enabled){
    if(s.example){s.bugs[k]={speed:value,enabled:enabled&&value!=null};return;}
    if(value!=null)globalThis.AvionicsApp?.act?.('bug',{key:k,value,enabled});
    else if(bugs(s)[k]){
      bugs(s)[k].enabled=false;bugs(s)[k].speed=null;
      window.dispatchEvent(new CustomEvent('avionics-change',{detail:globalThis.AvionicsApp?.state}));
    }
  }
  function session(figure,hooks) {
    const seat=hooks.display||'SDU1', key=seat+(hooks.example?'|example|'+figure:'|live');
    let s=hooks.pageState?hooks.pageState.landing:sessions.get(key);
    if(!s || s.figure!==figure || (!hooks.pageState && hooks.example && selected.get(seat)!==s)){s={figure,seat,key,example:!!hooks.example,target:'DEST',tab:pages[figure],panel:figure==='5-199'?'runways':figure==='5-202'?'bugs':null,overlay:null,notice:'',diagramStarted:false};
      if(s.example){s.sample=exampleData(figure);s.bugs={};for(const k of speedNames)s.bugs[k]={speed:s.sample[k],enabled:true};}
      sessions.set(key,s);
    }
    if(hooks.pageState)hooks.pageState.landing=s;
    selected.set(seat,s);return s;
  }
  function node(parent,tag,cls,text) {
    const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=String(text);parent.append(el);return el;
  }
  function btn(parent,label,fn,options={}) {
    const b=node(parent,'button',options.cls||'gl-key',label);b.type='button';b.setAttribute('aria-label',options.aria||label);
    const legend=['Back','Menu','Backspace','Enter'].includes(options.aria)&&globalThis.ManualSymbols?.controlLegend(options.aria);
    if(legend)b.innerHTML=legend;
    if(options.active!=null)b.setAttribute('aria-pressed',String(options.active));
    if(options.disabled)b.disabled=true;
    if(fn)b.onclick=e=>{e.stopPropagation();try{fn();}catch(error){parent.closest('.gl-screen')?.dispatchEvent(new CustomEvent('gl-error',{detail:error.message}));}};
    return b;
  }
  function value(parent,n,unit='') {
    const b=node(parent,'b','gl-value',n==null?'——':String(n));if(unit)node(b,'small','',unit);return b;
  }
  function field(p,name,n,unit,fn) {
    const el=btn(p,name,fn,{cls:'gl-key gl-field',disabled:!fn});el.replaceChildren();node(el,'span','',name);value(el,n,unit);return el;
  }
  function labelValue(p,label,n,unit,cls='') {
    const d=node(p,'div','gl-reading '+cls);node(d,'span','',label);value(d,n,unit);return d;
  }
  function lamp(button,lit){const led=node(button,'i','gl-led'+(lit?' lit':''));led.setAttribute('aria-hidden','true');}
  function line(p,title){return node(p,'div','gl-rule',title);}
  function renderAt(host,id,hooks) {
    const s=session(id,hooks),root=node(host,'section','gl-screen'),seat=s.seat;
    root.setAttribute('aria-label','Active Landing PERF');root.dataset.figure=id;
    let alive=true, frame=0, last='',iScroll=0, lastTab='';
    const redraw=()=>{if(!alive||frame)return;frame=requestAnimationFrame(()=>{frame=0;draw();});};
    function changed(){last='';emit();draw(true);}
    function show(panel){s.panel=panel;s.overlay=null;s.notice='';changed();}
    function overlay(name){s.overlay=s.overlay===name?null:name;s.notice='';changed();}
    function edit(title,n,unit,min,max,apply,extra={}){s.editing={title,value:n??'',unit,min,max,apply,fresh:true,...extra};changed();}
    function dismiss(){if(s.editing){s.editing=s.editing.previous||null;changed();}else if(s.overlay)overlay(null);else if(s.panel==='bugs')saveBugs();else show(null);}
    function openBugs(){
      const r=data(s);s.editBugs={};for(const k of speedNames)s.editBugs[k]={speed:r[k],enabled:bugs(s)[k]?.enabled===true&&bugs(s)[k]?.speed===r[k]};
      show('bugs');
    }
    function saveBugs(){
      if(s.editBugs){const current=data(s),p={};for(const k of speedNames)if(current[k]!==s.editBugs[k].speed)p[k]=s.editBugs[k].speed??'';
        if(Object.keys(p).length)write(s,p);
        for(const k of speedNames){const b=s.editBugs[k];setBug(s,k,b.speed,b.enabled);}
      }
      s.editBugs=null;show(null);
    }
    function syncBugs(){if(s.editBugs)return;const r=data(s);s.editBugs={};for(const k of speedNames)s.editBugs[k]={speed:r[k],enabled:!!bugs(s)[k]?.enabled && bugs(s)[k]?.speed===r[k]};}
    function phaseMenu(p){for(const [name,page] of Object.entries(phases))btn(p,name,()=>{s.overlay=null;if(page==='Landing PERF')changed();else {changed();if(page==='PERF Comparison'&&hooks.figure)hooks.figure('5-211',{example:s.example});else hooks.open?.(page);}},{active:page==='Landing PERF'});}
    function header(p,title,back=true){const h=node(p,'div','gl-subhead');if(back)btn(h,'↶',dismiss,{aria:'Back'});node(h,'span','',title);}
    function toggleDiagram(){globalThis.LandingDiagram?.toggle?.(seat,()=>diagramData(seat));changed();}
    function mainHeader(p){
      const top=node(p,'header','gl-head');
      const ph=btn(top,'Active Landing PERF',()=>overlay('phases'),{cls:'gl-key gl-phase',active:s.overlay==='phases'});node(ph,'span','gl-caret','▾');if(s.overlay==='phases')ph.dataset.sduBack='';
      const dg=btn(top,'Diagram',toggleDiagram,{cls:'gl-key gl-diagram',disabled:!globalThis.LandingDiagram});lamp(dg,!!globalThis.LandingDiagram?.enabled?.(seat));
      btn(top,'☰',()=>overlay('menu'),{cls:'gl-menu',aria:'Menu'});
    }
    function main(r){
      mainHeader(root);
      if(s.overlay==='phases'){const wrap=node(root,'div','gl-phase-list');phaseMenu(wrap);return;}
      const targets=node(root,'div','gl-targets');
      for(const name of ['DEST','ALTN'])btn(targets,name,()=>{s.target=name;s.notice='';changed();},{active:s.target===name,disabled:name==='ALTN' && (s.example||!model()?.plan()?.setup?.alternate)});
      const layout=node(root,'div','gl-layout'),nav=node(layout,'nav','gl-tabs'),body=node(layout,'div','gl-content');
      const tabKey=s.target+s.tab;body.onscroll=()=>{iScroll=body.scrollTop;};
      for(const t of ['Runway','Conditions','Landing Data'])btn(nav,t==='Runway'?s.target+' Runway':t,()=>{s.tab=t;s.overlay=null;changed();},{active:s.tab===t});
      if(!s.example && model()?.modified?.()){
        const mod=node(nav,'div','gl-mod');btn(mod,'Delete MOD',()=>{model().discard();changed();});btn(mod,'Execute MOD',()=>{model().execute();changed();});
      }
      if(s.tab==='Landing Data')landing(body,r);else if(s.tab==='Runway')runway(body,r);else conditions(body,r);
      if(lastTab===tabKey)body.scrollTop=iScroll;else {lastTab=tabKey;iScroll=0;}
    }
    function landing(p,r){
      node(p,'div','gl-rwid',[r.airport,r.id?'RW'+r.id:''].filter(Boolean).join(' ')||'——');
      const summary=node(p,'div','gl-summary'),dist=node(summary,'div','gl-dist'),winds=node(summary,'div','gl-winds');
      line(dist,'Distance');line(winds,'Winds');
      const values=node(dist,'div','gl-dvalues'),numbers=node(values,'div','gl-numbers');
      labelValue(numbers,'Margin',r.margin,'FT',r.margin<0?'gl-negative':'');
      labelValue(numbers,'Required',r.required,'FT');
      const bar=node(values,'div','gl-bar');bar.setAttribute('aria-label','Required landing runway distance');node(bar,'i','').style.height=(r.available>0 && r.required!=null?Math.max(0,Math.min(100,r.required/r.available*100)):0)+'%';
      labelValue(winds,r.headwind<0?'Tailwind':'Headwind',r.headwind==null?null:(r.headwind<0?'↑ ':r.headwind>0?'↓ ':'')+Math.abs(r.headwind),'KT',r.headwind>0?'gl-green':r.headwind<0?'gl-negative':'');
      labelValue(winds,'Crosswind',r.crosswind==null?null:(r.crosswind>0?'← ':r.crosswind<0?'→ ':'')+Math.abs(r.crosswind),'KT');
      line(p,'V · Speeds');const group=node(p,'div','gl-speed-group'),speeds=node(group,'div','gl-speeds'),keys=node(group,'div','gl-speed-keys');
      for(const k of speedNames){const row=node(speeds,'div','gl-spd-row');const name=node(row,'span','','V');node(name,'sub','',k.slice(1).toUpperCase());value(row,r[k],'KT');}
      const present=speedNames.filter(k=>r[k]!=null),on=present.length>0&&present.every(k=>bugs(s)[k]?.enabled&&bugs(s)[k]?.speed===r[k]);
      const accept=btn(keys,'Accept',()=>{for(const k of present)setBug(s,k,r[k],!on);changed();},{disabled:!present.length});lamp(accept,on);
      const bs=btn(keys,'',openBugs,{aria:'V Speed Bugs'});node(bs,'strong','','V');node(bs,'small','','Speed Bugs');
    }
    function setField(r,key,title,unit,min,max){return ()=>edit(title,r[key],unit,min,max,n=>write(s,{[key]:n}));}
    function runway(p,r){
      node(p,'div','gl-airport',''+(r.airport||'——')+(r.airport==='KCOS'?'  ♦ City Of Colorado…':''));
      const g=node(p,'div','gl-fields');
      field(g,'Runway',r.id?'RW'+r.id:null,'',()=>show('runways'));
      field(g,'Brake to Vacate','NONE','',null);field(p,'Land and Hold Short','NONE','',null);
      field(p,'Landing Distance Available',r.available,'FT',()=>{s.cuts={near:number(r.near)||0,far:number(r.far)||0};show('available');});
      field(p,'Required Distance',r.required,'FT',setField(r,'required','Required Distance','FT',0,30000));
      line(p,'Gross Weight');const wg=node(p,'div','gl-fields');
      field(wg,'Weight Source',r.weightSource||'Predicted','',()=>overlay('weight'));
      field(wg,'Gross Weight',number(r.landingWeight),'LB',()=>edit('Gross Weight',r.landingWeight,'LB',1,25000,n=>write(s,{weightSource:'Pilot-Defined',landingWeight:n})));
      const current=globalThis.PrimePages?.trainingData?.().weight;
      btn(p,'Update',()=>write(s,{landingWeight:current}),{disabled:s.example||r.weightSource!=='Current'||current==null});
      line(p,'Details');const g2=node(p,'div','gl-fields');
      for(const [key,name,unit,min,max] of [['width','Width','FT',1,500],['course','Heading','°',1,360],['elevation','Elevation','FT',-1500,20000],['slope','Slope','%',-10,10]])field(g2,name,r[key],unit,setField(r,key,name,unit,min,max));
      field(p,'Surface Type',r.surface||null,'',null);
      btn(p,'Reload From Database',()=>{const db=rwList(s,r.airport).find(x=>x.id===r.id);if(db)write(s,{...db,near:0,far:0});},{disabled:!rwList(s,r.airport).some(x=>x.id===r.id)});
    }
    function conditions(p,r){
      line(p,'Wind');const row=node(p,'div','gl-cond');
      field(row,'Source',r.source,'',()=>overlay('windSource'));
      let wind=r.wind==null||r.speed==null?'——':String(Math.round(r.wind)).padStart(3,'0')+'°'+(r.windRef==='TRUE'?'T':'M')+' @ '+r.speed+'KT';
      if(r.source==='METAR' && !(s.example&&s.figure==='5-200'))wind='——';
      btn(row,wind,()=>{const ref={value:r.windRef||'MAG'};edit('Wind Direction',r.wind,'°',0,360,d=>{
        edit('Wind Speed',r.speed,'KT',0,150,n=>write(s,{wind:d,speed:n,windRef:ref.value,headwind:null,crosswind:null}));
      },{ref});},{disabled:r.source==='METAR',aria:'Wind'});
      btn(p,'Update',()=>{if(s.example&&s.figure==='5-200')write(s,{wind:40,speed:6,windRef:'TRUE',headwind:null,crosswind:null});},{disabled:!(r.source==='METAR'&&s.example&&s.figure==='5-200')});
    }
    function available(r){
      header(root,'Landing Distance Available');const p=node(root,'div','gl-panel'),c=s.cuts;
      labelValue(p,'Landing Distance Available',r.lda==null?null:r.lda-c.near-c.far,'FT');
      for(const [key,title,other] of [['near','Shorten Touchdown End','far'],['far','Shorten Rollout End','near']])field(p,title,c[key],'FT',()=>edit(title,c[key],'FT',0,Math.max(0,r.lda-c[other]),n=>{c[key]=n;}));
      btn(p,'Save',()=>{write(s,c);show(null);},{disabled:r.lda==null});
    }
    function runways(r){
      header(root,'Runways');const p=node(root,'div','gl-runways'),labels=node(p,'div','gl-rw-row gl-rw-label');
      for(const l of ['Runway','Winds','Length × Width'])node(labels,'span','',l);
      for(const x of rwList(s,r.airport)){
        const b=btn(p,x.id,()=>{if(x.id!==r.id){
          const blank={id:x.id,length:x.length,width:x.width,course:x.course??null,elevation:x.elevation??null,slope:x.slope??null,near:0,far:0};
          if(s.example)Object.assign(blank,{required:null,Vref:null,Vapp:null,Vga:null,headwind:null,crosswind:null,wind:null,speed:null});
          write(s,blank,true);
        }show(null);},{cls:'gl-key gl-rw-row',active:x.id===r.id});b.replaceChildren();
        node(b,'strong','',x.id);node(b,'span','','No Wind Data');node(b,'span','',x.length+'FT × '+x.width+'FT');
      }
    }
    function speedPage(){
      syncBugs();header(root,'Speed Bugs');const layout=node(root,'div','gl-bug-layout'),nav=node(layout,'div','gl-tabs'),p=node(layout,'div','gl-bugs');
      btn(nav,'Takeoff',()=>{if(!s.example)hooks.figure?.('2-5');},{disabled:s.example||!hooks.figure});btn(nav,'Landing',()=>{},{active:true});
      btn(nav,'Restore Defaults',()=>{for(const k of speedNames)s.editBugs[k]={speed:s.example?exampleData(s.figure)[k]:null,enabled:s.example};changed();},{cls:'gl-key gl-restore'});
      const entries=s.editBugs;
      for(const [title,on] of [['All On',true],['All Off',false]])btn(p,title,()=>{for(const k of speedNames)if(entries[k].speed!=null)entries[k].enabled=on;changed();},{disabled:!speedNames.some(k=>entries[k].speed!=null && entries[k].enabled!==on)});
      for(const k of speedNames){
        const e=entries[k], set=()=>edit(k,e.speed,'KT',40,240,n=>{e.speed=n;});
        const key=btn(p,k,()=>{if(e.speed==null)set();else{e.enabled=!e.enabled;changed();}});
        lamp(key,e.enabled);field(p,'',e.speed,'KT',set).setAttribute('aria-label',k+' speed');
      }
    }
    function picker(r){
      const shade=node(root,'div','gl-shade'),p=node(shade,'div','gl-picker');p.setAttribute('role','dialog');
      if(s.overlay==='menu'){
        header(p,'PERF VNAV Menu');
        const wt=s.example?s.emptyWeight:model()?.plan()?.weight?.empty;
        field(p,'Basic Empty Weight',number(wt),'LB',()=>edit('Enter Basic Empty Weight',wt,'LB',1,20000,n=>{
          if(s.example)s.emptyWeight=n;
          else {model().edit().weight.empty=n;model().save();}
        }));return;
      }
      const wind=s.overlay==='windSource';header(p,wind?'Wind Source':'Weight Source');
      for(const name of wind?['Pilot-Defined','METAR']:['Predicted','Current','Pilot-Defined']){
        btn(p,name,()=>{if(wind){const sample=s.example&&s.figure==='5-200'&&name==='METAR';
          write(s,{source:name,wind:sample?40:null,speed:sample?6:null,windRef:sample?'TRUE':'MAG',headwind:null,crosswind:null});
        }else write(s,{weightSource:name,landingWeight:name==='Current'&&!s.example?globalThis.PrimePages?.trainingData?.().weight??null:null});
          overlay(null);},{active:name===(wind?r.source:r.weightSource||'Predicted')});
      }
    }
    function keypad(){
      const e=s.editing;header(root,e.title);
      const p=node(root,'div','gl-pad');const f=node(p,'input','gl-number');f.type='number';f.inputMode=e.min<0?'decimal':'numeric';f.step=e.unit==='%'?'any':'1';f.min=e.min;f.max=e.max;f.required=true;f.value=e.value;
      f.setAttribute('aria-label',e.title+' '+e.unit);f.oninput=()=>{e.value=f.value;e.fresh=false;};
      const submit=()=>{if(!f.reportValidity())return;e.value=f.value;s.editing=null;e.apply(Number(f.value));if(s.editing)s.editing.previous=e;changed();};
      f.onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();ev.stopPropagation();submit();}else if(ev.key==='Escape'){ev.stopPropagation();dismiss();}};
      node(p,'span','gl-unit',e.unit);const del=btn(p,'⌫',()=>{f.value=String(f.value).slice(0,-1);e.value=f.value;e.fresh=false;},{aria:'Backspace'});del.classList.add('gl-del');
      if(e.ref){const ref=node(p,'div','gl-refs');for(const u of ['MAG','TRUE'])btn(ref,u,()=>{e.ref.value=u;draw(true);},{active:e.ref.value===u});}
      const keys=node(p,'div','gl-digits');
      for(const n of ['1','2','3','4','5','6','7','8','9',e.min<0?'±':'','0',e.unit==='%'?'.':'']){
        if(!n){node(keys,'i');continue;}
        btn(keys,n,()=>{const previous=e.fresh?'':String(e.value);e.value=n==='±'?String(-(Number(e.value)||0)):previous+n;e.fresh=false;f.value=e.value;});
      }
      btn(p,'✓ Enter',submit,{cls:'gl-key gl-enter',aria:'Enter'});
    }
    function draw(force=false){
      if(!alive)return;
      if(!s.example && s.target==='ALTN' && !model()?.plan()?.setup?.alternate){s.target='DEST';s.panel=null;s.overlay=null;s.editing=null;}
      const r=data(s);
      const snapshot=JSON.stringify([r,s.target,s.tab,s.panel,s.overlay,s.editBugs,s.notice,s.editing?.title,!!globalThis.LandingDiagram?.enabled?.(seat),s.example?false:model()?.modified?.(),s.example?null:model()?.plan()?.setup?.alternate,bugs(s)]);
      if(!force&&snapshot===last)return;last=snapshot;
      if(s.editing && root.querySelector('.gl-number')?.getAttribute('aria-label')===s.editing.title+' '+s.editing.unit && !force)return;
      root.replaceChildren();
      if(s.editing)keypad();else if(s.panel==='bugs')speedPage();else if(s.panel==='runways')runways(r);else if(s.panel==='available')available(r);else main(r);
      if(s.overlay && s.overlay!=='phases'&&!s.editing)picker(r);
      if(s.notice){const n=node(root,'output','gl-notice',s.notice);n.setAttribute('role','status');}
    }
    root.addEventListener('keydown',ev=>{
      if(ev.key==='Escape'&&(s.editing||s.overlay||s.panel)){ev.preventDefault();ev.stopPropagation();dismiss();}
    });
    root.addEventListener('gl-error',e=>{s.notice=e.detail;changed();});
    const events=['prime-pages-change','flight-change','avionics-change','landing-perf-change','window-manager-change'];
    for(const e of events)window.addEventListener(e,redraw);
    draw();emit();
    if(s.example&&id==='5-203'&&!s.diagramStarted){
      s.diagramStarted=true;
      queueMicrotask(()=>{if(selected.get(seat)===s){if(!globalThis.LandingDiagram?.enabled?.(seat))globalThis.LandingDiagram?.toggle?.(seat,()=>diagramData(seat));emit();}});
    }
    return ()=>{alive=false;if(frame)cancelAnimationFrame(frame);for(const e of events)window.removeEventListener(e,redraw);};
  }
  function unmount(host){const dispose=mounts.get(host);if(dispose){mounts.delete(host);dispose();}}
  function mount(host,id,hooks={}){
    if(!Object.hasOwn(pages,id))return false;unmount(host);
    if(globalThis.NativeSDU?.mountWindow){
      const ok=NativeSDU.mountWindow(host,{...hooks,id,title:'Active Landing PERF',ownsTitle:true},inner=>renderAt(inner,id,hooks));
      if(ok)mounts.set(host,()=>NativeSDU.unmount(host));return ok;
    }
    host.replaceChildren();mounts.set(host,renderAt(host,id,hooks));return true;
  }
  return {has:id=>Object.hasOwn(pages,id),entry:name=>['Landing PERF','Active Landing PERF'].includes(name)?'5-201':null,
    title:()=>'Active Landing PERF',mount,unmount,exampleData,diagramData};
})();
