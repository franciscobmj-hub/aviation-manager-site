(() => {
  'use strict';
  const NAME='pc12.prime.workbench.v1';
  const clone=object=>JSON.parse(JSON.stringify(object));
  const blankWeights=()=>({empty:6500,crew:350,stores:0,passengers:4,perPerson:170,cargo:180,fuel:1440,taxi:50,holding:30,other:100,operatingOverride:'',zeroOverride:''});
  const blankRunway=(airport,id,course,length)=>({airport,id,course,length,near:0,far:0,required:'',wind:0,speed:0,gust:0,temp:15,slope:0,elevation:'',surface:'Dry',Vr:'',Vx:'',Vy:'',Vref:'',Vapp:'',Vga:''});
  const blankPlan=()=>({weight:blankWeights(),vnav:{cruiseAlt:18000,climbSpeed:130,cruiseSpeed:230,descentSpeed:180,transitionAlt:18000,transitionLevel:180,terminalSpeed:130,fpa:3,destAlt:0,windDir:0,windSpeed:0,course:260,isa:0,flow:380,windAlt:18000},
    takeoff:blankRunway('SBBR','11L',110,10499),landing:blankRunway('SBGO','14',140,0),alternate:blankRunway('SBBR','11L',110,10499),
    ret:{sync:true,...blankRunway('SBBR','11L',110,10499)},setup:{origin:'SBBR',destination:'SBGO',alternate:'',profile:'Default'}});
  const defaults=()=>({plans:{Active:blankPlan(),Standby:blankPlan()},mods:{},init:{status:'Pendente',reviewed:{}},setup:{format:'UTC',offset:-3,keyboard:'QWERTY',remote:'On',angle:'Magnetic',position:'HDDD°MM.MM′',distance:'NM / KT',temp:'°C',cabin:'°C',fuel:'LB',weight:'LB',pressure:'PSI',baro:'IN',qfe:'Off',altitude:'FT / FPM',data1:'Destination',data2:'Distance to Destination',data3:'ETE',data4:'Fuel Remaining',data5:'Endurance',data6:'MSA',data7:'Flight Timer',data8:'Time to TOD',brightness:100,lightMode:'Auto',outline:'Auto',threshold:50},
    profile:'Default',profiles:[],database:{reviewed:false},timers:[{id:'pfd1',name:'PPFD Timer',mode:'Elapsed Time',seconds:0,elapsed:0,started:0},{id:'pfd2',name:'CPFD Timer',mode:'Elapsed Time',seconds:0,elapsed:0,started:0}],schedules:[],messages:[],marks:[],tests:{},clean:{},trip:{offset:0,airOffset:0,log:{},oooi:{},peak:0},sensors:{rnp:1,sbas:true,enabled:{GPS1:true,GPS2:true,'DME/DME':true},excluded:[],manual:null}});
  const state=defaults();
  try{const data=JSON.parse(localStorage.getItem(NAME));if(data?.plans?.Active?.setup&&Array.isArray(data.timers))Object.assign(state,data);}catch{}
  const clock=()=>Date.now();
  const unique=()=>globalThis.crypto?.randomUUID?.()||String(clock())+Math.random().toString(36).slice(2);
  const flights=()=>globalThis.FlightSuite?.state?.()||{};
  const deck=()=>globalThis.FlightDeck?.state||{};
  const systems=()=>globalThis.AvionicsApp?.state?.systems||{};
  const save=()=>{try{localStorage.setItem(NAME,JSON.stringify(state));}catch{}};
  const notify=reason=>{save();window.dispatchEvent(new CustomEvent('prime-pages-change',{detail:{reason}}));};
  function assignAirport(plan,role,airport,runwayId=''){
    const group={origin:'takeoff',destination:'landing',alternate:'alternate'}[role];
    const rw=plan[group],changed=plan.setup[role]!==airport||rw.airport!==airport;
    if(!changed&&(!runwayId||rw.id===runwayId))return false;
    const end=runwayId&&globalThis.FlightSuite.airportRunways(airport).find(r=>r.id===runwayId);
    const sync=plan.ret.sync;
    plan.setup[role]=airport;
    const selected=blankRunway(airport,runwayId,'',Number.isFinite(end?.lengthM)?Math.round(end.lengthM/.3048):'');
    if(end){selected.physicalOnly=end.physicalOnly;selected.elevation=end.elevationFt??'';
      if(Number.isFinite(end.trueHeading)&&Number.isFinite(end.magneticVariation))
        selected.course=Math.round((end.trueHeading-end.magneticVariation+360)%360)||360;
    }
    plan[group]=selected;
    if(role==='origin'&&sync)plan.ret={...selected,sync:true};
    return true;
  }
  let lastFlightSignature=null;
  window.addEventListener('flight-change',event=>{
    const {state:f,action}=event.detail||{};
    if(action!=='execute'||!f||f.mod||f.route.length<2)return;
    const values=[['origin',f.route[0],f.airportRunways?.origin?.id||f.procedures?.Departure?.runway||''],
      ['destination',f.route.at(-1),f.airportRunways?.destination?.id||f.procedures?.Approach?.runway||f.procedures?.Arrival?.runway||'']];
    const signature=JSON.stringify(values);
    if(signature===lastFlightSignature)return;
    lastFlightSignature=signature;
    let changed=false;
    for(const [role,airport,id] of values){
      const active=state.plans.Active,pending=state.mods.Active,previous=active.setup[role];
      const rw=role==='origin'?'takeoff':'landing';
      if(pending&&pending.setup[role]===previous&&pending[rw].id===active[rw].id)
        assignAirport(pending,role,airport,id);
      if(assignAirport(active,role,airport,id))changed=true;
    }
    if(changed)notify('flight-plan');
  });
  const views=new Set();
  function pushMessage(text,source='Sistema'){
    const entry={id:unique(),text:String(text).trim().slice(0,220),source:String(source).slice(0,64),time:clock(),ack:false};
    if(!entry.text)return null;
    state.messages.unshift(entry);state.messages.length=Math.min(state.messages.length,200);notify('message');return entry.id;
  }
  function acknowledge(id){const msg=state.messages.find(m=>m.id===id);if(msg){msg.ack=true;notify('acknowledge');}return Boolean(msg);}
  const fmtTime=(date,sec=false)=>new Date(date).toISOString().slice(11,sec?19:16)+'Z';
  function hms(n){const s=Math.max(0,Math.floor(n||0));return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':');}
  function timerValue(t){const time=t.elapsed+(t.started?(clock()-t.started)/1000:0);return t.resetToZero?time:t.mode==='Count Down'?Math.abs(t.seconds-time):t.seconds+time;}
  function timerRun(t){
    if(t.started){t.elapsed+=(clock()-t.started)/1000;t.started=0;}else t.started=clock();
    notify('timer');
  }
  function timerReset(t){
    t.resetToZero=t.mode!=='Count Down'||t.fired||Boolean(t.started&&t.elapsed+(clock()-t.started)/1000>=t.seconds);
    t.started=0;t.elapsed=0;t.fired=false;notify('timer');
  }
  function tick(){
    const now=clock();
    const expired=Object.keys(state.clean).filter(id=>state.clean[id]>0&&state.clean[id]<=now);
    if(expired.length){for(const id of expired)state.clean[id]=0;notify('touchscreen');}
    const finished=Object.values(state.tests).filter(test=>test.running&&test.done<=now);
    if(finished.length){for(const test of finished)test.running=false;notify('system-test');}
    for(const t of state.timers){if(t.mode==='Count Down'&&!t.resetToZero&&t.started&&!t.fired&&t.elapsed+(now-t.started)/1000>=t.seconds){t.fired=true;pushMessage(t.message||t.name,'Timer');}}
    for(const e of state.schedules){if(!e.active||e.due>now)continue;if(e.profile==='All'||e.profile===state.profile)pushMessage(e.text,'Scheduled Message');if(e.type==='Periodic')e.due+=(1+Math.floor((now-e.due)/(e.interval*1000)))*e.interval*1000;else e.active=false;save();}
    syncTouchLayers();
    for(const v of views){
      if(!v.root.isConnected){views.delete(v);continue;}
      if(v.key==='System Tests'){
        const buttons=v.body.querySelectorAll('button');
        for(const [i,name] of ['HF Radio','Traffic (TCAS)'].entries()){
          const active=state.tests[name]?.done>now;
          buttons[i].disabled=active||(i===1&&deck().onGround===false);buttons[i].setAttribute('aria-pressed',String(active));
        }
      }else live(v);
    }
    window.dispatchEvent(new CustomEvent('prime-timer-tick'));
  }
  const flightStats={last:0,air:false,moving:false};
  function logFlight(){
    const f=flights(),d=deck(),t=state.trip;
    if(!d.running)return;
    const air=d.onGround===false,move=air||Number(d.speed)>3,now=clock();
    const entry=()=>({time:now,fuel:Math.round((systems().fuelL||0)+(systems().fuelR||0))});
    if(move&&!flightStats.moving){if(!t.oooi.out||t.oooi.in){t.oooi={out:entry()};}}
    if(air&&!flightStats.air)t.oooi.off=entry();
    if(!air&&flightStats.air)t.oooi.on=entry();
    if(!move&&flightStats.moving&&t.oooi.on)t.oooi.in=entry();
    flightStats.air=air;flightStats.moving=move;t.peak=Math.max(t.peak,Number(f.groundspeed)||0);
    if(now-flightStats.last>10000){flightStats.last=now;save();}
  }
  const timerHandle=setInterval(()=>{tick();logFlight();},1000);timerHandle.unref?.();
  const catalog={
    'SDU Apps':58,'MFW Apps':54,'Initialization':87,'Weight & Fuel':414,'PERF':411,'PERF VNAV':432,'Takeoff Assistant':418,'Emergency Return':428,'Landing PERF':444,'PERF Comparison':455,
    'System Setup':71,'Timers & Messages':66,'Messages':68,'Brightness':75,'Crew Profiles':80,'Databases':83,'Touchscreen':84,'Event Marker':85,'Avionics Info':85,'System Tests':61,'Trip Statistics':76,'Sensor Settings':466
  };
  const aliases={'POS Sensors':'Sensor Settings','Position Sensors':'Sensor Settings','Sensors':'Sensor Settings','System Status':'Avionics Info','Status & Profile':'Crew Profiles','Crew Profile':'Crew Profiles','Mark Event':'Event Marker','Timer & MSG':'Timers & Messages','Timers & Events':'Timers & Messages','Timers':'Timers & Messages','Active PERF VNAV':'PERF VNAV','Active Takeoff PERF':'Takeoff Assistant','Active Landing PERF':'Landing PERF','Takeoff PERF':'Takeoff Assistant','Active Weight & Fuel':'Weight & Fuel','Performance Plan':'PERF Comparison','Trip Stats':'Trip Statistics'};
  const icons=['EIS Display Mode','PFW Display Mode','Map','Traffic','Weather','Weather Radar','Lightning','Datalink Weather','Flight Plan','CNS','Charts','Systems','System Tests','Aircraft Systems','Video','Direct-To','Procedures','Inhibits','PERF','Waypoint Info','Nearest','User Waypoints','Fix List','Sensor Settings','Initialization','CPDLC','ACARS','Phone','Position Reports','Contacts','SXM Radio','Connection Settings','Pairing','Maintenance','Alert Settings','Timers & Messages','System Setup','Brightness','Trip Statistics','Crew Profiles','Databases','Touchscreen','Event Marker','Avionics Info'];
  const labels={'Procedures':'PROC','Direct-To':'Direct To','PERF':'PERF VNAV','User Waypoints':'User WPTs','Fix List':'Fixes','Sensor Settings':'POS Sensors','Position Reports':'POS Reports','Connection Settings':'Connections','Pairing':'Pair Device','Aircraft Systems':'Summary','System Tests':'Tests','Timers & Messages':'Timer & MSG','Crew Profiles':'Crew Profile','Event Marker':'Mark Event','CNS':'Audio','Weather Radar':'Radar','Datalink Weather':'Datalink WX'};
  const sdu={'FMS':['Direct-To','Procedures','Inhibits','Flight Plan','PERF','Waypoint Info','Nearest','User Waypoints','Fix List','Sensor Settings','Initialization'],'Connect':['CPDLC','ACARS','Phone','Position Reports','Contacts','SXM Radio','Connection Settings','Pairing'],'Systems':['System Tests','Maintenance','Aircraft Systems'],'Settings & Tools':['Alert Settings','Timers & Messages','System Setup','Brightness','Trip Statistics','Crew Profiles','Databases','Touchscreen','Event Marker','Avionics Info']};
  const el=(tag,cls,txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt!==undefined)x.textContent=txt;return x;};
  function node(parent,tag,cls,txt){const x=el(tag,cls,txt);parent.append(x);return x;}
  function btn(p,label,fn,opts={}){const b=node(p,'button','pp-key'+(opts.primary?' pp-primary':'')+(opts.active?' pp-active':''),label);b.type='button';b.disabled=Boolean(opts.disabled);b.onclick=fn;return b;}
  const heading=(p,t)=>node(p,'h3','pp-heading',t);
  const note=(p,t)=>node(p,'p','pp-note',t);
  const row=p=>node(p,'div','pp-row');
  const grid=p=>node(p,'div','pp-grid');
  const marked=(x)=>Math.round(x).toLocaleString('pt-BR');
  const num=x=>x===''||x===null||x===undefined?0:Number(x);
  function metric(p,label,value,fn){const cell=node(p,'div','pp-stat');node(cell,'small','',label);const strong=node(cell,'strong','',value);if(fn)strong._ppLive=fn;return strong;}
  function live(v){for(const strong of v.root.querySelectorAll('.pp-stat strong'))if(strong._ppLive)strong.textContent=strong._ppLive();for(const t of v.root.querySelectorAll('[data-pp-timer]')){const tm=state.timers.find(a=>a.id===t.dataset.ppTimer);if(tm)t.textContent=hms(timerValue(tm));}}
  function selection(p,label,raw,options,onChange){const l=node(p,'label','pp-field');node(l,'span','',label);const s=node(l,'select','');s.setAttribute('aria-label',label);for(const opt of options){const o=node(s,'option','',opt);o.value=opt;o.selected=String(raw)===String(opt);}s.onchange=()=>onChange(s.value);return s;}
  function field(p,label,obj,key,options={}){
    const cb=value=>{obj[key]=value;options.changed?.(value);save();};
    if(options.options)return selection(p,label,obj[key],options.options,cb);
    const l=node(p,'label','pp-field');node(l,'span','',label);
    const input=node(l,'input','');input.type=options.type||'number';input.value=obj[key]??'';input.setAttribute('aria-label',label);
    if(input.type==='number'){input.step=options.step||'any';input.min=options.min??0;if(options.max!==undefined)input.max=options.max;}
    else input.maxLength=options.maxLength??45;
    input.oninput=()=>{if(!input.checkValidity())return;let val=input.value;if(input.type==='number'&&val!=='')val=Number(val);cb(val);};
    return input;
  }
  function tabs(v,names,initial){if(!names.includes(v.tab))v.tab=initial||names[0];const bar=node(v.body,'div','pp-tabs');bar.setAttribute('aria-label','Abas');for(const t of names)btn(bar,t,()=>{v.tab=t;v.msg='';render(v);if(v.key==='SDU Apps')globalThis.CockpitPanel?.tick?.();},{active:v.tab===t});}
  function go(v,name){if(typeof v.hooks.open==='function')return v.hooks.open(name);if(globalThis.Studio?.open)return Studio.open(name,v.hooks.display);if(handles(name))mount(v.host,name,v.hooks);}
  function ref(v,page){if(v.hooks.reference)v.hooks.reference(page);else globalThis.Studio?.tab?.('guide',page);}
  function keyList(v,items){const group=node(v.body,'div','pp-launch');for(const name of items){const b=btn(group,labels[name]||name,()=>go(v,name));b.classList.add('pp-link');}}
  function iconList(v,items,action){
    const list=node(v.body,'div','pp-iconlist');
    for(const name of items){
      const label=labels[name]||name,b=btn(list,'',()=>action(name));
      b.title=label;b.setAttribute('aria-label',label);
      if(globalThis.NativeSDU?.icon)b.insertAdjacentHTML('afterbegin',NativeSDU.icon(name));
      node(b,'span','pp-icon-label',label);
    }
  }
  const launcherTabs={SDU1:'FMS',SDU2:'FMS'};
  function chooseLaunchTab(id,tab){
    if(!Object.hasOwn(sdu,tab))return;
    launcherTabs[id]=tab;
    for(const v of views)if(v.key==='SDU Apps'&&v.hooks.display===id&&v.root.isConnected&&v.tab!==tab){v.tab=tab;render(v);}
    globalThis.CockpitPanel?.tick?.();
  }
  function openApps(v){
    if(v.key==='SDU Apps'){if(!v.tab)v.tab=launcherTabs[v.hooks.display]||'FMS';tabs(v,Object.keys(sdu));launcherTabs[v.hooks.display]=v.tab;iconList(v,sdu[v.tab],name=>go(v,name==='Pairing'?'Connectivity':name));return;}
    const mode=v.hooks.display==='MFD'?'PFW Display Mode':'EIS Display Mode';
    const mfw={Home:[mode,'Map','Traffic','Weather','Flight Plan','CNS','Charts','Systems','Video'],Weather:['Weather Radar','Lightning','Datalink Weather'],Systems:['System Tests','Aircraft Systems']};
    const pick=name=>{if(mfw[name]||name==='CNS'){v.sub=name;render(v);}else go(v,name);};
    if(v.sub&&v.sub!=='Home')btn(row(v.body),'‹ Apps',()=>{v.sub='Home';render(v);});
    if(v.sub==='CNS'){keyList(v,['Pilot Audio','Copilot Audio','Passenger Audio','Transponder']);return;}iconList(v,mfw[v.sub]||mfw.Home,pick);
  }
  const planFor=v=>state.plans[v.slot];
  const draftFor=v=>state.mods[v.slot]||(state.mods[v.slot]=clone(planFor(v)));
  function mod(v){return JSON.stringify(state.mods[v.slot]||planFor(v))!==JSON.stringify(planFor(v));}
  function feedback(v,msg){v.msg=msg;const banner=v.root.querySelector('.pp-feedback');if(banner)banner.textContent=msg;}
  function deferred(v,txt,fn){v.confirm={txt,fn};render(v);}
  function weights(w,flow){const op=w.operatingOverride===''?num(w.empty)+num(w.crew)+num(w.stores):num(w.operatingOverride);const zero=w.zeroOverride===''?op+num(w.passengers)*num(w.perPerson)+num(w.cargo):num(w.zeroOverride);const fuel=num(w.fuel),reserve=num(w.holding)*flow/60+num(w.other);return {op,zero,ramp:zero+fuel,takeoff:zero+fuel-num(w.taxi),reserve,fuel};}
  function calc(p){
    const f=flights(),w=weights(p.weight,p.vnav.flow),v=p.vnav;
    const nearWind=v.waypointWinds?.[f.target?.id];
    const gs=Math.max(1,num(v.cruiseSpeed)-num(nearWind?.speed??v.windSpeed)*Math.cos((num(nearWind?.direction??v.windDir)-num(v.course))*Math.PI/180));
    const nm=Number(f.remaining);const hours=Number.isFinite(nm)?nm/gs:null;
    return {...w,gs,hours,nm,arrivalFuel:hours===null?null:w.fuel-num(p.weight.taxi)-hours*num(v.flow),tod:Math.max(0,num(v.cruiseAlt)-num(v.destAlt))/(6076.12*Math.tan(Math.max(.1,num(v.fpa))*Math.PI/180))};
  }
  function trainingData(){const p=state.plans.Active,c=calc(p);return {cruiseAltitude:num(p.vnav.cruiseAlt),cruiseSpeed:num(p.vnav.cruiseSpeed),climbSpeed:num(p.vnav.climbSpeed),descentSpeed:num(p.vnav.descentSpeed),fuel:num(p.weight.fuel),reserve:c.reserve,taxi:num(p.weight.taxi),weight:c.ramp,zeroFuelWeight:c.zero,runway:p.takeoff.id,returnAirport:p.ret.sync?p.takeoff.airport:p.ret.airport,origin:p.setup.origin,destination:p.setup.destination,initStatus:state.init.status,brightness:state.setup.brightness,units:clone(state.setup),perf:clone(p)};}
  function syncSetup(){const old=globalThis.StudyApps?.setup;if(old)Object.assign(old,{brightness:state.setup.brightness,clock:state.setup.format,distance:state.setup.distance.split(' / ')[0],temperature:state.setup.temp});}
  function commitPlan(slot,options={}){
    const p=state.mods[slot]||state.plans[slot],old=state.plans[slot];
    if(num(p.weight.taxi)>num(p.weight.fuel))throw Error('Taxi Fuel excede Fuel on Board.');
    for(const rw of [p.takeoff,p.landing,p.alternate,p.ret])if(num(rw.near)+num(rw.far)>num(rw.length))throw Error('Os encurtamentos excedem o comprimento da pista.');
    const endpoints=Boolean(p.setup.origin&&p.setup.destination);
    if((!endpoints&&!options.allowIncomplete)||(endpoints&&p.setup.origin===p.setup.destination))throw Error('Selecione aeroportos diferentes para origem e destino.');
    if(slot==='Active'&&endpoints&&(p.setup.origin!==old.setup.origin||p.setup.destination!==old.setup.destination))globalThis.FlightSuite?.initialize?.(p.setup.origin,p.setup.destination,options);
    if(slot==='Active'&&p.weight.fuel!==old.weight.fuel&&globalThis.AvionicsApp?.state?.systems){const sys=systems();sys.fuelL=Math.round(num(p.weight.fuel)/2);sys.fuelR=num(p.weight.fuel)-sys.fuelL;}
    state.plans[slot]=clone(p);delete state.mods[slot];notify('performance');
  }
  function commit(v){
    const bad=[...v.root.querySelectorAll('input')].find(input=>!input.checkValidity());if(bad){bad.reportValidity();return false;}
    try{commitPlan(v.slot);return true;}catch(error){feedback(v,error.message);return false;}
  }
  function resetInitialization(){
    const p=blankPlan();
    for(const key of ['weight','vnav','takeoff','landing','alternate','ret']){
      for(const field of Object.keys(p[key]))if(typeof p[key][field]!=='boolean')p[key][field]='';
    }
    p.setup={origin:'',destination:'',alternate:'',profile:state.profile};state.plans.Active=p;delete state.mods.Active;
    state.init={status:'Pendente',reviewed:{}};state.database.reviewed=false;
    globalThis.FlightSuite?.clearForInitialization?.();
    const panel=globalThis.ExtraApps?.panel;
    if(panel){panel.listState.records={};for(const [g,names] of Object.entries(panel.printedLists))for(const n of names){const r=panel.listRecord(g,n);r.priorChecked=false;r.lastChecked=false;}panel.listState.touched=true;}
    const av=globalThis.AvionicsApp;
    if(av){for(const bug of Object.values(av.state.bugs)){bug.enabled=false;bug.speed=null;}for(const seat of ['pilot','copilot'])av.act('cdi',{seat,value:'FMS'});}
    window.dispatchEvent(new CustomEvent('panel-static-change'));notify('initialization');
  }
  const initModel={
    assignAirport,
    estimates:calc,
    plan:()=>state.mods.Active||state.plans.Active,modified:()=>mod({slot:'Active'}),
    edit:()=>draftFor({slot:'Active'}),save:()=>notify('initialization'),discard:()=>{delete state.mods.Active;notify('initialization');},
    execute:()=>commitPlan('Active',{keepPosition:true}),reset:resetInitialization,
    accept:bypass=>{if(state.mods.Active&&mod({slot:'Active'}))commitPlan('Active',{keepPosition:true,allowIncomplete:bypass});state.init.status=bypass?'Ignorada':'Aceita';notify('initialization');}
  };
  function modBar(v,allowReview){
    const b=row(v.body);const status=()=>mod(v)?'MOD':'Ativo';metric(b,'Plano '+v.slot,status(),status);
    btn(b,'Delete MOD',()=>{delete state.mods[v.slot];save();v.msg='Modificações descartadas.';render(v);});
    btn(b,'Execute MOD',()=>{if(commit(v)){if(allowReview&&v.slot==='Active')state.init.reviewed[allowReview]=true;notify('commit');v.msg='Dados aplicados ao plano '+v.slot+'.';render(v);}},{primary:true});
  }
  function slot(v){const r=row(v.body);for(const key of ['Active','Standby'])btn(r,key+' PERF',()=>{v.slot=key;render(v);},{active:v.slot===key});}
  function form(p,fields,obj){const g=grid(p);for(const [key,label,min,max,step] of fields)field(g,label,obj,key,{min,max,step});return g;}
  function weightPage(v,p){
    const w=p.weight;
    heading(v.body,'Aircraft & payload');
    form(v.body,[['empty','Basic Empty Weight · lb',1,20000],['crew','Crew · lb',0,1200],['stores','Crew Stores · lb',0,2000],['passengers','Passengers · pessoas',0,12,1],['perPerson','Passenger Weight · lb/pessoa',0,600],['cargo','Cargo · lb',0,15000]],w);
    const optional=grid(v.body);field(optional,'Basic Operating Weight · override (lb)',w,'operatingOverride',{max:20000});field(optional,'Zero Fuel Weight · override (lb)',w,'zeroOverride',{max:25000});
    heading(v.body,'Fuel');
    form(v.body,[['fuel','Fuel on Board · lb',0,10000],['taxi','Taxi Fuel · lb',0,1000],['holding','Reserve · holding (min)',0,600],['other','Other Reserve · lb',0,4000]],w);
    btn(row(v.body),'Fuel Reset',()=>{const sys=systems();if(!Number.isFinite(sys.fuelL)||!Number.isFinite(sys.fuelR)){feedback(v,'As quantidades dos tanques estão indisponíveis.');return;}w.fuel=Math.round(sys.fuelL+sys.fuelR);save();v.msg='Fuel on Board sincronizado com os tanques simulados no plano MOD.';render(v);});
    const stats=grid(v.body);
    for(const [name,key] of [['Basic Operating Weight','op'],['Zero Fuel Weight','zero'],['Ramp Weight','ramp'],['Takeoff Weight','takeoff'],['Reserve Fuel','reserve']]){
      const fn=()=>marked(weights(w,p.vnav.flow)[key])+' lb';metric(stats,name,fn(),fn);}
    note(v.body,'Valores de exercício. Os campos de override substituem os pesos somados. Esvazie-os para voltar ao cálculo. A reserva usa o fluxo inserido em PERF VNAV.');
  }
  function runwayPage(v,p,kind,options={}){
    const ret=kind==='ret',land=kind!=='takeoff';
    let rw=p[kind];
    if(ret){const r=row(v.body);btn(r,'Sync Takeoff Runway & Wind',()=>{rw.sync=!rw.sync;if(!rw.sync)Object.assign(rw,{...p.takeoff,sync:false});save();render(v);},{active:rw.sync});
      if(rw.sync){note(v.body,'Pista e vento acompanham o plano de decolagem. Desative a sincronização para escolher outro aeroporto.');}}
    const editable=!(ret&&rw.sync);const src=editable?rw:p.takeoff;
    const g=grid(v.body);
    if(editable){
      selection(g,'Airport',src.airport,['SBBR','SBGO'],a=>{src.airport=a;src.id=a==='SBBR'?'11L':'14';src.course=a==='SBBR'?110:140;src.length=a==='SBBR'?10499:0;src.near=0;src.far=0;save();render(v);});
      selection(g,'Runway',src.id,src.airport==='SBBR'?['11L','29R']:['14','32'],id=>{src.id=id;src.course=Number.parseInt(id,10)*10;save();render(v);});
      field(g,'Runway Course · °M',src,'course',{max:360});field(g,'Runway Length · ft',src,'length',{max:25000});
      field(g,'Runway Elevation · ft',src,'elevation',{min:-1500,max:15000});field(g,'Runway Slope · %',src,'slope',{min:-10,max:10});
      selection(g,'Runway Surface',src.surface,['Dry','Wet','Contaminated'],x=>{src.surface=x;save();});
      field(g,'Wind Direction · °M',src,'wind',{max:360});field(g,'Wind Speed · kt',src,'speed',{max:150});field(g,'Gust · kt',src,'gust',{max:180});field(g,'OAT · °C',src,'temp',{min:-70,max:65});
    }else{metric(g,'Runway',src.airport+' · '+src.id);metric(g,'Runway Wind',src.wind+'° / '+src.speed+' kt');}
    const len=()=>num(src.length)-num(rw.near)-num(rw.far);
    const dist=grid(v.body);field(dist,land?'Shortened Touchdown End · ft':'Shortened Brake Release End · ft',rw,'near',{max:25000});field(dist,land?'Shortened Rollout End · ft':'Shortened Liftoff End · ft',rw,'far',{max:25000});field(dist,'Required Distance · ft (manual)',rw,'required',{max:30000});
    const met=grid(v.body),ang=()=>Math.PI*(num(src.wind)-num(src.course))/180;
    const stats=[['Available',()=>src.length?marked(len())+' ft':'—'],['Margin',()=>rw.required!==''&&src.length?marked(len()-num(rw.required))+' ft':'—'],['Headwind (+) / Tailwind (−)',()=>Math.round(num(src.speed)*Math.cos(ang()))+' kt'],['Crosswind (+ da direita)',()=>Math.round(num(src.speed)*Math.sin(ang()))+' kt']];
    for(const [k,fn] of stats)metric(met,k,fn(),fn);
    const b=grid(v.body);const names=land?['Vref','Vapp','Vga']:['Vr','Vx','Vy'];for(const k of names)field(b,k+' · kt',rw,k,{min:40,max:240});
    const controls=row(v.body);
    btn(controls,'Accept V Speeds',()=>{const values=names.filter(k=>rw[k]!==''&&rw[k]>=40&&rw[k]<=240);if(!values.length){feedback(v,'Insira ao menos uma velocidade de treino (40–240 kt).');return;}
      if(v.slot!=='Active'){feedback(v,'Os bugs do PFD usam o plano Active.');return;}
      if(!commit(v))return;
      for(const k of values)globalThis.AvionicsApp?.act?.('bug',{key:k,value:rw[k],enabled:true});
      v.msg='Bugs aceitos · '+values.join(', ');render(v);
    });
    btn(controls,'All Off',()=>{for(const k of names){const bug=globalThis.AvionicsApp?.state?.bugs?.[k];if(bug?.enabled)globalThis.AvionicsApp.act('toggle-bug',{key:k});}feedback(v,'Bugs desativados no PFD.');},{disabled:v.slot!=='Active'});
    if(ret&&!options.embedded)btn(controls,'Activate Emergency Return',()=>deferred(v,'Preparar o retorno a '+src.airport+' no plano MOD?',()=>{
      if(!commit(v))return;
      try{if(!globalThis.FlightSuite?.stageReturn)throw Error('Módulo FMS indisponível.');const proc=FlightSuite.stageReturn(src.airport);if(proc===false)throw Error('O retorno não pôde ser preparado.');go(v,'Flight Plan');}catch(e){v.msg=e.message;render(v);}
    }),{primary:true,disabled:v.slot!=='Active'});
    note(v.body,'Dados de cenário. Informe a distância requerida e os V-speeds do exercício. A margem resulta da distância disponível menos a distância requerida. Pistas sem comprimento cadastrado exigem entrada manual.');
  }
  const sections=['Weight & Fuel','Takeoff Assistant','Emergency Return','PERF VNAV','Landing PERF','PERF Comparison'];
  function perf(v){
    if(v.key==='PERF'){keyList(v,sections);const p=state.plans.Active,c=calc(p),stats=grid(v.body);metric(stats,'Active Cruise Altitude',marked(p.vnav.cruiseAlt)+' ft');metric(stats,'Takeoff Weight',marked(c.takeoff)+' lb');return;}
    if(v.key==='PERF Comparison'){compare(v);return;}
    slot(v);const p=draftFor(v);
    if(v.key==='Weight & Fuel')weightPage(v,p);
    if(v.key==='Takeoff Assistant')runwayPage(v,p,'takeoff');
    if(v.key==='Landing PERF'){tabs(v,['DEST','ALTN']);runwayPage(v,p,v.tab==='DEST'?'landing':'alternate');}
    if(v.key==='Emergency Return')runwayPage(v,p,'ret');
    if(v.key==='PERF VNAV')vnavPage(v,p);
    modBar(v,{'Weight & Fuel':'weight','Takeoff Assistant':'takeoff','Emergency Return':'return','PERF VNAV':'vnav'}[v.key]);
  }
  function predictions(v,p){
    const group=grid(v.body),c=()=>calc(p),fmt=(x,unit)=>Number.isFinite(x)?marked(x)+' '+unit:'—';
    const rows=[['Active Leg',()=>flights().target?.id||flights().target||'—'],['Distance to Destination',()=>fmt(c().nm,'NM')],['Planned GS',()=>fmt(c().gs,'kt')],['ETE',()=>c().hours===null?'—':hms(c().hours*3600)],['ETA (UTC)',()=>c().hours===null?'—':fmtTime(clock()+c().hours*3600000)],['Fuel at Destination',()=>fmt(c().arrivalFuel,'lb')],['Fuel above Reserve',()=>c().arrivalFuel===null?'—':fmt(c().arrivalFuel-c().reserve,'lb')],['Descent Distance',()=>fmt(c().tod,'NM')]];
    for(const [label,fn] of rows)metric(group,label,fn(),fn);
    note(v.body,'Projeção didática com distância do FMS, TAS e fluxo constantes. O vento ao longo do curso altera a velocidade sobre o solo. A distância de descida usa altitude final e ângulo geométrico.');
  }
  function vnavPage(v,p){
    tabs(v,['Targets & Progress','Climb','Cruise','Descent','Winds & Temps']);const d=p.vnav;
    if(v.tab==='Targets & Progress'){
      predictions(v,p);
      const tools=row(v.body);
      for(const label of ['LNAV/VNAV','Fuel Details'])btn(tools,label,()=>{v.detail=v.detail===label?'':label;render(v);},{active:v.detail===label});
      const extra=grid(v.body),f=flights(),c=calc(p);
      if(v.detail==='LNAV/VNAV'){metric(extra,'TO Waypoint',f.target?.id||'—');metric(extra,'Waypoint Constraint',Number.isFinite(f.constraints?.[f.target?.id])?marked(f.constraints[f.target.id])+' ft':'—');metric(extra,'Aircraft Altitude',Number.isFinite(deck().altitude)?marked(deck().altitude)+' ft':'—');const phase=deck().onGround||deck().vs>250?'Climb':deck().vs< -250?'Descent':'Cruise';metric(extra,'Speed Source',phase+' Schedule');metric(extra,'Speed Target',d[phase.toLowerCase()+'Speed']+' kt');}
      if(v.detail==='Fuel Details'){metric(extra,'Fuel on Board',fuelText(c.fuel));metric(extra,'Taxi Fuel',fuelText(num(p.weight.taxi)));metric(extra,'Trip Fuel',c.hours===null?'—':fuelText(c.hours*num(d.flow)));metric(extra,'Holding Fuel',fuelText(num(p.weight.holding)/60*num(d.flow)));metric(extra,'Other Reserve',fuelText(num(p.weight.other)));}
      return;
    }
    const ranges={'Climb':[['climbSpeed','Climb Schedule · kt',40,360],['transitionAlt','Transition Altitude · ft',0,45000],['terminalSpeed','Terminal Speed · kt',40,300]],'Cruise':[['cruiseAlt','Cruise Altitude · ft',0,45000],['cruiseSpeed','Cruise Schedule · kt TAS',40,360],['flow','Planning Fuel Flow · lb/h',1,2000],['course','Planned Course · °',0,360]],'Descent':[['descentSpeed','Descent Schedule · kt',40,360],['transitionLevel','Transition Level · FL',0,450],['terminalSpeed','Terminal Speed · kt',40,300],['fpa','Descent FPA · °',0.1,9],['destAlt','Target Altitude · ft',-1500,45000]],'Winds & Temps':[['windAlt','Observation Altitude · ft',0,50000],['windDir','Wind Direction · °',0,360],['windSpeed','Wind Speed · kt',0,220],['isa','ΔISA · °C',-60,60]]};
    form(v.body,ranges[v.tab],d);
    if(v.tab==='Winds & Temps'){
      const tools=row(v.body);btn(tools,'Waypoint Winds & Temps Aloft',()=>{v.windEditor=!v.windEditor;render(v);},{active:v.windEditor});
      btn(tools,'Delete User Winds and Temps',()=>deferred(v,'Remover todos os dados de vento e temperatura inseridos neste plano?',()=>{Object.assign(d,{windDir:0,windSpeed:0,isa:0,waypointWinds:{}});save();render(v);}));
      if(v.windEditor){
        const route=flights().route||[];if(!route.length){note(v.body,'Carregue um plano de voo para editar as previsões por waypoint.');return;}
        if(!route.includes(v.windId))v.windId=route[0];const g=grid(v.body);
        selection(g,'Waypoint',v.windId,route,id=>{v.windId=id;v.windTemp=null;render(v);});
        const x=v.windTemp||=(clone(d.waypointWinds?.[v.windId]||{altitude:d.windAlt,direction:d.windDir,speed:d.windSpeed,isa:d.isa}));
        form(v.body,[['altitude','At Altitude · ft',0,50000],['direction','Waypoint Wind · °',0,360],['speed','Waypoint Wind · kt',0,220],['isa','Waypoint ΔISA · °C',-60,60]],x);
        btn(row(v.body),'Save Waypoint Forecast',()=>{(d.waypointWinds||={})[v.windId]=clone(x);save();feedback(v,'Previsão de '+v.windId+' gravada no plano MOD.');});
      }
    }
    if(v.tab==='Cruise'||v.tab==='Descent')predictions(v,p);
  }
  function compare(v){
    tabs(v,['Active / Standby','Active / MOD']);
    const second=v.tab==='Active / MOD'?'MOD':'Standby';
    const holder=node(v.body,'div','pp-scroll');const table=node(holder,'table','pp-table');
    const head=node(table,'thead',''),tr=node(head,'tr','');for(const t of ['PERF','Active',second,'Δ '+second+' − ACT'])node(tr,'th','',t);
    const act=state.plans.Active,st=second==='MOD'?(state.mods.Active||act):state.plans.Standby,a=calc(act),s=calc(st);
    for(const [label,x,y,unit] of [['Cruise Altitude',act.vnav.cruiseAlt,st.vnav.cruiseAlt,'ft'],['Planned GS',a.gs,s.gs,'kt'],['ETE',a.hours===null?null:a.hours*60,s.hours===null?null:s.hours*60,'min'],['Arrival Fuel',a.arrivalFuel,s.arrivalFuel,'lb'],['Reserve Fuel',a.reserve,s.reserve,'lb'],['Takeoff Weight',a.takeoff,s.takeoff,'lb']]){
      const r=node(table,'tr','');for(const text of [label,...[x,y,x===null||y===null?null:y-x].map(i=>i===null?'—':marked(i)+' '+unit)])node(r,'td','',text);}
    if(second==='MOD'){v.slot='Active';modBar(v);return;}
    btn(row(v.body),'Copy Active → Standby',()=>deferred(v,'Substituir os dados PERF standby pela cópia do plano ativo?',()=>{state.plans.Standby=clone(state.plans.Active);delete state.mods.Standby;notify('standby');render(v);}));
    note(v.body,'Os dois planos usam a mesma distância restante do cenário para isolar o efeito das diferenças de planejamento.');
  }
  function initialization(v){
    tabs(v,['Setup','Weight & Fuel','Takeoff','Emergency Return','Review']);v.slot='Active';const p=draftFor(v),d=p.setup;
    if(v.tab==='Setup'){
      const g=grid(v.body),ids=[...new Set(['SBBR','SBGO',...(flights().points||[]).filter(pt=>pt.type==='Airport'&&!pt.legacy).map(pt=>pt.id)])];
      for(const [key,label] of [['origin','Origin'],['destination','Destination'],['alternate','Alternate']])selection(g,label,d[key],key==='alternate'?['',...ids]:ids,x=>{d[key]=x;save();});
      field(g,'Cruise Altitude · ft',p.vnav,'cruiseAlt',{max:45000});
      const m=grid(v.body);metric(m,'Crew Profile',state.profile);metric(m,'Database Status',state.database.reviewed?'Revisado':'A revisar');keyList(v,['Crew Profiles','Databases','Flight Plan','PERF VNAV','System Tests']);
    }else if(v.tab==='Weight & Fuel')weightPage(v,p);
    else if(v.tab==='Takeoff')runwayPage(v,p,'takeoff',{embedded:true});
    else if(v.tab==='Emergency Return')runwayPage(v,p,'ret',{embedded:true});
    const checks={Setup:'setup','Weight & Fuel':'weight',Takeoff:'takeoff','Emergency Return':'return'};
    if(v.tab!=='Review')modBar(v,checks[v.tab]);
    else{
      const g=grid(v.body);metric(g,'Initialization',state.init.status);
      for(const [label,k] of Object.entries({...checks,'PERF VNAV':'vnav','Databases':'db'}))metric(g,label,(k==='db'?state.database.reviewed:state.init.reviewed[k])?'✓ Revisado':'☆ A revisar');
      const done=Object.values(checks).every(k=>state.init.reviewed[k])&&state.init.reviewed.vnav&&state.database.reviewed;
      const set=(value)=>{if(!commit(v))return;state.init.status=value;notify('initialization');v.msg=value;render(v);};
      const actions=row(v.body);btn(actions,done?'Accept INIT':'Bypass INIT',()=>done?set('Aceita'):deferred(v,'Prosseguir com as tarefas de inicialização pendentes?',()=>set('Ignorada')),{primary:true});
      btn(actions,'Reset Initialization',()=>deferred(v,'Reset Initialization and clear weight, fuel, takeoff and landing data, performance, checklists, flight plan, speed bugs, and set NAV source to FMS?',()=>{resetInitialization();render(v);}));
    }
  }
  const navFields=['Destination','Distance to Destination','ETE','Fuel Remaining','Endurance','MSA','Flight Timer','Time to TOD','Ground Speed','Altitude','UTC','None'];
  const units=[['qfe','BARO QFE',['Off','On']],['angle','Navigation Angle',['Magnetic','True']],['position','Position Format',['HDDD°MM.MM′','HDDD°MM′SS.S″']],['distance','Distance / Speed',['NM / KT','KM / KM/H','SM / MPH']],['altitude','Altitude / Vertical Speed',['FT / FPM','M / M/MIN']],['temp','External Temperature',['°C','°F']],['cabin','Cabin Temperature',['°C','°F']],['fuel','Fuel',['LB','KG','US GAL']],['weight','Weight',['LB','KG']],['pressure','Pressure',['PSI','HPA']],['baro','Altimeter',['IN','HPA']]];
  function setupSet(key,value){if(key==='baro')globalThis.AvionicsApp?.act('baro-unit',{value});state.setup[key]=value;syncSetup();notify('settings');}
  function setup(v){
    tabs(v,['System','Units','MFD Data Fields']);const s=state.setup,g=grid(v.body),sel=(label,key,opts)=>selection(g,label,s[key],opts,x=>setupSet(key,x));
    if(v.tab==='Units'){for(const [k,l,o] of units)sel(l,k,o);return;}
    if(v.tab==='MFD Data Fields'){for(let i=1;i<=8;i++)sel('Field '+i,'data'+i,navFields);return;}
    sel('Time Format','format',['UTC','24 HR','12 HR']);field(g,'UTC Offset · h',s,'offset',{min:-12,max:14,step:.25,changed:()=>notify('settings')});
    sel('Keyboard Layout','keyboard',['QWERTY','ABC']);sel('CCD Remote Keyboard','remote',['On','Off']);
    const time=()=>{if(s.format==='UTC')return fmtTime(clock(),true);const t=new Date(clock()+num(s.offset)*3600000);return t.toLocaleTimeString('en-US',{timeZone:'UTC',hour12:s.format==='12 HR'})+' LCL';};
    metric(g,'Clock',time(),time);
  }
  function brightness(v){
    const s=state.setup,g=grid(v.body);selection(g,'Display Light Mode',s.lightMode,['Auto','Day','Night'],x=>{setupSet('lightMode',x);render(v);});
    selection(g,'Button Outline',s.outline,['Auto','On'],x=>setupSet('outline',x));
    const slider=(label,key,min)=>{const labelEl=node(v.body,'label','pp-slider');const t=node(labelEl,'span','',label+' · '+s[key]+'%');const x=node(labelEl,'input','');x.type='range';x.min=min;x.max=100;x.value=s[key];x.oninput=()=>{setupSet(key,Number(x.value));t.textContent=label+' · '+x.value+'%';if(key==='brightness'){globalThis.Studio?.refresh?.();}};};
    slider('Display Brightness','brightness',25);if(s.lightMode==='Auto')slider('Day/Night Threshold','threshold',0);
  }
  function cleanName(s){return String(s||'').replace(/[\u0000-\u001f]/g,' ').trim().slice(0,35);}
  function profileSnapshot(){return {setup:clone(state.setup),weight:clone(state.plans.Active.weight)};}
  function profiles(v){
    const g=grid(v.body);metric(g,'Active Crew Profile',state.profile);
    const r=row(v.body);const i=node(r,'input','');i.type='text';i.placeholder='Nome do perfil';i.maxLength=35;i.setAttribute('aria-label','Nome do perfil');
    const validate=name=>{if(!name||name.toLowerCase()==='default'||state.profiles.some(p=>p.name.toLowerCase()===name.toLowerCase())){feedback(v,'Insira um nome de perfil único.');return false;}return true;};
    btn(r,'Create Profile',()=>{const name=cleanName(i.value);if(!validate(name))return;state.profiles.push({name,...profileSnapshot()});state.profile=name;notify('profile');v.msg='Perfil criado e selecionado.';render(v);},{primary:true});
    for(const p of [{name:'Default'},...state.profiles]){const item=node(v.body,'div','pp-line');const info=node(item,'div','');node(info,'strong','',p.name);if(state.profile===p.name)node(info,'small','pp-cyan','Active');
      const tools=row(item);
      btn(tools,'Activate',()=>{const saved=p.setup?p:{setup:defaults().setup,weight:blankWeights()};state.setup={...defaults().setup,...clone(saved.setup)};Object.assign(state.plans.Active.weight,clone(saved.weight));delete state.mods.Active;state.profile=p.name;syncSetup();notify('profile');v.msg='Perfil ativo · '+p.name;render(v);},{disabled:state.profile===p.name});
      if(p.name==='Default')continue;
      btn(tools,'Update',()=>deferred(v,'Atualizar '+p.name+' com os ajustes e pesos atuais?',()=>{Object.assign(p,profileSnapshot());notify('profile');render(v);}));
      btn(tools,'Rename',()=>{const name=cleanName(i.value);if(!validate(name))return;if(state.profile===p.name)state.profile=name;for(const m of state.schedules)if(m.profile===p.name)m.profile=name;p.name=name;notify('profile');render(v);});
      btn(tools,'Delete',()=>deferred(v,'Excluir o perfil '+p.name+'?',()=>{state.profiles=state.profiles.filter(x=>x!==p);if(state.profile===p.name)state.profile='Default';for(const m of state.schedules)if(m.profile===p.name)m.active=false;notify('profile');render(v);}));
    }
    note(v.body,'O perfil guarda os ajustes deste simulador e os dados de Weight & Fuel. Rename usa o nome digitado acima.');
  }
  const displays=['PPFD','MFD','CPFD','SDU1','SDU2'];
  function reviewDatabase(){
    state.database.reviewed=true;state.init.reviewed.db=true;notify('databases');
  }
  function databases(v){
    tabs(v,['Database Summary','Unit Details','Airframe Files']);const g=grid(v.body);
    if(v.tab==='Airframe Files'){metric(g,'Airframe','Pilatus PC-12 PRO');metric(g,'Cockpit Poster','Arquivo de estudo');metric(g,'Pilot’s Guide','190-03021-01 Rev. A');}
    else{
      if(v.tab==='Unit Details')selection(g,'Unit',v.sub||'PPFD',displays,x=>{v.sub=x;render(v);});
      metric(g,'Navigation',globalThis.BrNav?'Aeródromos e pistas do Brasil':'Cenário SBBR / SBGO');
      metric(g,'Charts',globalThis.BrNav?'Cartas por aeródromo':'Material didático local');
      if(globalThis.BrSduProcedures)btn(row(v.body),'Consultar pistas e procedimentos',()=>globalThis.BrSduProcedures.open(v.hooks,{airport:flights().route?.at(-1),kind:'RWY'}));
      metric(g,'Terrain / Obstacles','Sem base certificada');metric(g,'AIRAC','—');
    }
    btn(row(v.body),state.database.reviewed?'✓ Database Status reviewed':'Review Database Status',()=>{reviewDatabase();v.msg='Status registrado na inicialização.';render(v);},{primary:true});
  }
  // Pilot’s Guide p. 64: the initiating SDU times out; other displays stay inhibited until Enabled.
  const remoteInhibit=Number.MAX_SAFE_INTEGER;
  const cleaningLayers=new Map();
  function setTouch(seat,until){state.clean[seat]=until;notify('touchscreen');}
  function touchLayer(area,seat,own){
    const covered=Array.from(area.children).filter(child=>!child.inert);
    for(const child of covered)child.inert=true;
    const layer=node(area,'section','gs-clean-layer');layer.setAttribute('role','dialog');layer.setAttribute('aria-label','Touchscreen Inhibited');
    node(layer,'strong','','Touchscreen Inhibited');
    const countdown=own?node(layer,'output',''):null;
    let held=null;
    const stop=()=>{clearTimeout(held);held=null;};
    if(own){
      const hold=btn(layer,'Hold to Exit',()=>{});
      const start=()=>{if(!held)held=setTimeout(()=>setTouch(seat,0),1000);};
      hold.onpointerdown=e=>{e.preventDefault();hold.setPointerCapture?.(e.pointerId);start();};
      hold.onpointerup=hold.onpointercancel=hold.onlostpointercapture=hold.onblur=stop;
      hold.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)start();}};
      hold.onkeyup=stop;hold.focus({preventScroll:true});
    }
    for(const type of ['click','pointerdown','pointerup','keydown','keyup'])layer.addEventListener(type,e=>e.stopPropagation());
    return {layer,seat,own,countdown,stop,covered};
  }
  function syncTouchLayers(){
    const areas=new Map();
    for(const seat of ['SDU1','SDU2']){
      if(!(state.clean[seat]>clock())||globalThis.AirframeSim?.powered?.(seat)===false||globalThis.ScenarioApp?.state?.failedDisplay===seat)continue;
      const physical=globalThis.CockpitPanel?.nativeHost?.(seat)?.parentElement;
      if(physical)areas.set(physical,seat);
      for(const v of views)if(v.root.isConnected&&v.key==='Touchscreen'&&v.hooks.display===seat&&!v.root.closest('.cp-native-host'))
        areas.set(v.root.closest('.nsdu')||v.root,seat);
    }
    for(const [area,item] of cleaningLayers)if(!areas.has(area)||area.contains(item.layer)===false||item.own!==(state.clean[item.seat]!==remoteInhibit)){
      item.stop();item.layer.remove();for(const child of item.covered)child.inert=false;cleaningLayers.delete(area);
    }
    for(const [area,seat] of areas){
      const item=cleaningLayers.get(area)||touchLayer(area,seat,state.clean[seat]!==remoteInhibit);
      cleaningLayers.set(area,item);
      if(item.countdown)item.countdown.textContent=Math.max(0,Math.ceil((state.clean[seat]-clock())/1000))+' s';
    }
  }
  function touchscreen(v){
    for(const seat of displays){
      const inhibited=state.clean[seat]>clock(),row=node(v.body,'div','gs-utility-row');
      node(row,'span','',seat);const key=btn(row,inhibited?'Enable':'Inhibit',()=>setTouch(seat,inhibited?0:seat===v.hooks.display?clock()+15000:remoteInhibit));
      key.setAttribute('aria-label',(inhibited?'Enable ':'Inhibit ')+seat);
    }
  }
  function eventMarker(v){
    const g=row(v.body),x=node(g,'input','');x.placeholder='Nota do evento (opcional)';x.maxLength=80;x.setAttribute('aria-label','Nota do evento');
    btn(g,'Mark Event',()=>{const f=flights();state.marks.unshift({id:unique(),time:clock(),note:x.value.trim().slice(0,80),lat:f.position?.lat,lon:f.position?.lon});state.marks=state.marks.slice(0,100);notify('event');render(v);},{primary:true});
    for(const m of state.marks.slice(0,30)){const r=node(v.body,'div','pp-line');node(r,'strong','',fmtTime(m.time,true));node(r,'span','',m.note||'Event Marker');if(Number.isFinite(m.lat))node(r,'small','',m.lat.toFixed(3)+'°, '+m.lon.toFixed(3)+'°');}
    if(!state.marks.length)note(v.body,'Nenhum evento marcado nesta sessão de estudo.');
  }
  function avionics(v){
    tabs(v,['LRU Info','Airframe']);const g=grid(v.body);
    if(v.tab==='Airframe'){metric(g,'Airframe','PC-12 PRO');metric(g,'Flight Deck','Garmin G3000 PRIME');metric(g,'System ID','SIMULADOR LOCAL');metric(g,'Pilot’s Guide','190-03021-01 Rev. A');return;}
    const scene=globalThis.ScenarioApp?.state||{};
    for(const id of [...displays,'GPS1','GPS2','ADC1','ADC2','AHRS1','AHRS2']){const val=()=>scene.failed?.[id]||scene.failedDisplay===id?'✕ Unavailable':'✓ Online';metric(g,id,val(),val);}
    btn(row(v.body),'Sensor Status',()=>go(v,'Sensor Status'));
  }
  function startSystemTest(name){
    if(state.tests[name]?.done>clock()||(name==='Traffic (TCAS)'&&deck().onGround===false))return false;
    state.tests[name]={running:true,done:clock()+4000};
    notify('system-test');
    return true;
  }
  function systemTests(v){
    for(const [name,label] of [['HF Radio','HF Radio Test'],['Traffic (TCAS)','Traffic Test']]){
      const active=state.tests[name]?.done>clock();
      const key=btn(v.body,label,()=>startSystemTest(name),{disabled:active||(name==='Traffic (TCAS)'&&deck().onGround===false)});
      key.setAttribute('aria-pressed',String(active));
    }
  }
  function utilityPage(v){
    v.root.replaceChildren();v.root.className='guide-setup-native guide-utility';
    if(!v.root.closest('.ns-window-content')){
      const header=node(v.root,'header','gst-head');const back=btn(header,'Back',()=>v.hooks.back?.());
      const icon=globalThis.ManualSymbols?.controlLegend('Back');if(icon)back.innerHTML=icon;
      back.setAttribute('aria-label','Back');node(header,'span','',v.key);node(header,'i');
    }
    v.body=node(v.root,'div','gst-body gs-utility-body');
    if(v.key==='Touchscreen'){touchscreen(v);syncTouchLayers();}else systemTests(v);
  }
  function timers(v){
    tabs(v,['Timers','Scheduled Messages','Messages']);
    if(v.tab==='Messages'){inbox(v);return;}
    if(v.tab==='Scheduled Messages'){schedules(v);return;}
    if(v.edit){timerForm(v);return;}
    btn(row(v.body),'Create Timer',()=>{v.edit={id:unique(),name:'',message:'',mode:'Count Down',seconds:60,elapsed:0,started:0};render(v);},{primary:true});
    for(const t of state.timers){const line=node(v.body,'div','pp-line');const title=node(line,'div','');node(title,'strong','',t.name);const val=node(title,'small','pp-cyan',hms(timerValue(t)));val.dataset.ppTimer=t.id;
      const r=row(line);btn(r,t.started?'Stop':'Start',()=>{timerRun(t);render(v);});
      btn(r,'Reset',()=>{timerReset(t);render(v);});
      btn(r,'Edit',()=>{v.edit=clone(t);render(v);});}
  }
  function timerForm(v){
    const t=v.edit,g=grid(v.body),fixed=['pfd1','pfd2'].includes(t.id);heading(v.body,t.name||'Create Timer');
    if(!fixed)field(g,'Timer Name',t,'name',{type:'text',maxLength:35});
    field(g,'Function',t,'mode',{options:['Elapsed Time','Count Down']});field(g,'Time · segundos',t,'seconds',{min:0,max:359999,step:1});field(g,'Message',t,'message',{type:'text',maxLength:100});
    const r=row(v.body);btn(r,'Save & Start',()=>{if(!t.name.trim()||t.mode==='Count Down'&&!(t.seconds>0)){feedback(v,'Defina um nome e um intervalo positivo para contagem regressiva.');return;}t.started=clock();t.elapsed=0;t.fired=false;t.resetToZero=false;const idx=state.timers.findIndex(i=>i.id===t.id);if(idx<0)state.timers.push(t);else state.timers[idx]=t;v.edit=null;notify('timer');render(v);},{primary:true});
    btn(r,'Cancel',()=>{v.edit=null;render(v);});
    if(!fixed&&state.timers.some(i=>i.id===t.id))btn(r,'Delete',()=>deferred(v,'Excluir este timer?',()=>{state.timers=state.timers.filter(i=>i.id!==t.id);v.edit=null;notify('timer');render(v);}));
  }
  function inbox(v){
    const r=row(v.body);btn(r,'Acknowledge All',()=>{for(const m of state.messages)m.ack=true;notify('acknowledge');render(v);});if(!state.messages.length){note(v.body,'Nenhuma mensagem de sistema ou lembrete registrado.');return;}
    for(const m of state.messages){const line=node(v.body,'div','pp-line');const col=node(line,'div','');node(col,'strong',m.ack?'':'pp-amber',m.text);node(col,'small','',m.source+' · '+fmtTime(m.time,true));btn(line,m.ack?'Acknowledged':'Acknowledge',()=>{acknowledge(m.id);render(v);},{disabled:m.ack});}
  }
  function schedules(v){
    if(!v.schedule){
      btn(row(v.body),'Create Message',()=>{v.schedule={id:unique(),text:'',type:'One-Time',interval:60,date:new Date(clock()+3600000).toISOString().slice(0,16),profile:'All'};render(v);},{primary:true});
      for(const e of state.schedules){const l=node(v.body,'div','pp-line');const a=node(l,'div','');node(a,'strong','',e.text);node(a,'small','',e.type+' · '+(e.active?fmtTime(e.due,true):'Inativo')+' · '+e.profile);const r=row(l);btn(r,'Edit',()=>{v.schedule=clone(e);render(v);});btn(r,'Delete',()=>deferred(v,'Excluir o lembrete?',()=>{state.schedules=state.schedules.filter(x=>x.id!==e.id);notify('schedule');render(v);}));}return;}
    const e=v.schedule,g=grid(v.body);selection(g,'Type',e.type,['One-Time','Periodic','Scheduled Event'],x=>{e.type=x;render(v);});selection(g,'Profile',e.profile,['All','Default',...state.profiles.map(p=>p.name)],x=>e.profile=x);
    if(e.type==='Scheduled Event')field(g,'Date / Time · UTC',e,'date',{type:'datetime-local'});else field(g,'Time Interval · segundos',e,'interval',{min:1,max:604800,step:1});field(g,'Message',e,'text',{type:'text',maxLength:100});
    const r=row(v.body);btn(r,'Save & Start',()=>{const due=e.type==='Scheduled Event'?Date.parse(e.date+'Z'):clock()+num(e.interval)*1000;if(!e.text.trim()||!Number.isFinite(due)||due<=clock()){feedback(v,'Informe a mensagem e um horário UTC futuro ou intervalo positivo.');return;}e.due=due;e.active=true;state.schedules=state.schedules.filter(x=>x.id!==e.id);state.schedules.push(e);v.schedule=null;notify('schedule');render(v);},{primary:true});btn(r,'Cancel',()=>{v.schedule=null;render(v);});
  }
  function distanceText(n){if(!Number.isFinite(n))return '—';const mode=state.setup.distance;return (n*(mode==='KM / KM/H'?1.852:mode==='SM / MPH'?1.15078:1)).toFixed(1)+' '+mode.split(' / ')[0];}
  function speedText(n){if(!Number.isFinite(n))return '—';const unit=state.setup.distance;return marked(n*(unit==='KM / KM/H'?1.852:unit==='SM / MPH'?1.15078:1))+' '+unit.split(' / ')[1];}
  function fuelText(lb){if(!Number.isFinite(lb))return '—';return state.setup.fuel==='KG'?marked(lb*.45359237)+' kg':state.setup.fuel==='US GAL'?(lb/6.7).toFixed(1)+' US gal':marked(lb)+' lb';}
  function posText(p){if(!Number.isFinite(p?.lat)||!Number.isFinite(p?.lon))return '—';const fmt=(v,lat)=>{const a=Math.abs(v),deg=Math.floor(a),m=(a-deg)*60,dir=lat?(v>=0?'N':'S'):(v>=0?'E':'W');return (state.setup.position.includes('SS')?deg+'°'+Math.floor(m)+'′'+((m%1)*60).toFixed(1)+'″':deg+'°'+m.toFixed(2)+'′')+dir;};return fmt(p.lat,true)+'  '+fmt(p.lon,false);}
  // Approximate UTC rise/set from the daily solar declination and equation of time.
  function sunlight(airport,rise){
    if(!Number.isFinite(airport?.lat)||!Number.isFinite(airport?.lon))return '—';
    const rad=Math.PI/180,t=new Date();const day=Math.floor((Date.UTC(t.getUTCFullYear(),t.getUTCMonth(),t.getUTCDate())-Date.UTC(t.getUTCFullYear(),0,1))/86400000)+1;
    const gamma=2*Math.PI/365*(day-1);
    const eqt=229.18*(.000075+.001868*Math.cos(gamma)-.032077*Math.sin(gamma)-.014615*Math.cos(2*gamma)-.040849*Math.sin(2*gamma));
    const dec=.006918-.399912*Math.cos(gamma)+.070257*Math.sin(gamma)-.006758*Math.cos(2*gamma)+.000907*Math.sin(2*gamma)-.002697*Math.cos(3*gamma)+.00148*Math.sin(3*gamma);
    const h=(Math.cos(90.833*rad)-Math.sin(airport.lat*rad)*Math.sin(dec))/(Math.cos(airport.lat*rad)*Math.cos(dec));
    if(h< -1||h>1)return '—';
    const utc=(Math.round(720-4*(airport.lon+(rise?1:-1)*Math.acos(h)/rad)-eqt)+1440)%1440;
    return String(Math.floor(utc/60)).padStart(2,'0')+':'+String(utc%60).padStart(2,'0')+'Z';
  }
  function trip(v){
    tabs(v,['Time & Fuel','Log','Engine Times','Trip Stats','OOOI']);const n=grid(v.body),t=state.trip;
    const f=flights,d=deck,c=()=>calc(state.plans.Active),sys=systems;
    const add=(l,fn)=>metric(n,l,fn(),fn);
    if(v.tab==='Time & Fuel'){
      add('Flight Time',()=>hms(f().simTime));add('Fuel Remaining',()=>fuelText((sys().fuelL||0)+(sys().fuelR||0)));add('Fuel Used',()=>fuelText(Math.max(0,(sys().fuelUsed||0)-(t.fuelOffset||0))));add('Fuel Flow',()=>fuelText(sys().fuelFlow)+'/h');add('Reserve',()=>fuelText(c().reserve));
      const airports=(f().points||[]).filter(a=>a.type==='Airport'&&!a.legacy);
      if(airports.length){const ids=airports.map(a=>a.id);
        for(const [key,caption] of [['sunrise','Sunrise'],['sunset','Sunset']]){if(!ids.includes(t[key]))t[key]=key==='sunrise'?ids[0]:ids.at(-1);
          selection(n,caption+' Airport',t[key],ids,id=>{t[key]=id;save();render(v);});
          add(caption+' · aprox. UTC',()=>sunlight(airports.find(a=>a.id===t[key]),key==='sunrise'));}}
      btn(row(v.body),'Reset Fuel Used',()=>{t.fuelOffset=sys().fuelUsed||0;notify('trip');render(v);});return;
    }
    if(v.tab==='OOOI'){
      for(const [key,title] of [['out','Out · movimento inicial'],['off','Off · decolagem'],['on','On · pouso'],['in','In · parada']])add(title,()=>t.oooi[key]?fmtTime(t.oooi[key].time,true)+' / '+fuelText(t.oooi[key].fuel):'—');
      note(v.body,'As marcações são geradas pelo movimento do cenário de voo.');return;
    }
    if(v.tab==='Log'){
      for(const key of ['Day Takeoffs','Night Takeoffs','Day Landings','Night Landings','Day Hours','Night Hours']){if(t.log[key]===undefined)t.log[key]=0;field(n,key,t.log,key,{min:0,max:99999,step:key.includes('Hours')?.1:1});}
      btn(row(v.body),'Reset All',()=>deferred(v,'Zerar o diário de voo deste simulador?',()=>{t.log={};notify('trip');render(v);}));return;
    }
    if(v.tab==='Engine Times'){
      add('Elapsed · exercício',()=>hms(d().elapsed));add('Fuel Used',()=>fuelText(sys().fuelUsed));add('Fuel Flow',()=>fuelText(sys().fuelFlow)+'/h');return;}
    const distance=()=>num(f().distanceFlown);add('Trip Odometer',()=>distanceText(Math.max(0,distance()-t.offset)));add('Odometer · cenário',()=>distanceText(distance()));
    add('Average Ground Speed',()=>speedText(f().simTime>0?distance()/f().simTime*3600:0));add('Max Ground Speed',()=>speedText(Math.max(t.peak,num(f().groundspeed))));add('Ground Speed',()=>speedText(num(f().groundspeed)));
    btn(row(v.body),'Reset Trip Odometer',()=>{t.offset=distance();t.peak=0;notify('trip');render(v);});
  }
  function dataFields(){
    const p=state.plans.Active,f=flights(),c=calc(p),d=deck();const vals={'Destination':f.route?.at(-1)||'—','Distance to Destination':distanceText(c.nm),'ETE':c.hours===null?'—':hms(c.hours*3600),'Fuel Remaining':fuelText(c.arrivalFuel),'Endurance':p.vnav.flow>0?hms(Math.max(0,c.fuel-c.reserve)/p.vnav.flow*3600):'—','MSA':'—','Flight Timer':hms(f.simTime),'Time to TOD':Number.isFinite(c.nm)?hms(Math.max(0,c.nm-c.tod)/c.gs*3600):'—','Ground Speed':speedText(f.groundspeed),'Altitude':Number.isFinite(d.altitude)?marked(d.altitude)+' ft':'—','UTC':fmtTime(clock()),'None':''};
    return Array.from({length:8},(_,i)=>{const label=state.setup['data'+(i+1)]||'None';return {label,value:vals[label]??'—'};});
  }
  function sensors(v){
    tabs(v,['Position Sensors','GPS & SBAS','DME/DME','Update Position','RAIM']);const s=state.sensors;
    const scene=globalThis.ScenarioApp;
    const enabled=id=>scene?.state?.active?!scene.state.inhibited[id]:s.enabled[id];
    const usable=id=>enabled(id)&&!scene?.state?.failed?.[id];
    const source=()=>['GPS1','GPS2','DME/DME'].find(usable)||'DR';
    if(v.tab==='Position Sensors'){
      const g=grid(v.body);metric(g,'Position Source',source(),source);metric(g,'FMS Position',posText(flights().position),()=>posText(source()==='DR'&&s.manual?s.manual:flights().position));field(g,'RNP · NM',s,'rnp',{min:.01,max:20,step:.01});
      const actions=row(v.body);
      for(const id of ['GPS1','GPS2','DME/DME'])btn(actions,id+' · '+(enabled(id)?'Enabled':'Inhibited'),()=>{
        const next=!enabled(id);if(scene){if(!scene.state.active)scene.act('start');if((!scene.state.inhibited[id])!==next)scene.act('inhibit',id);}
        s.enabled[id]=next;notify('sensors');render(v);
      },{active:enabled(id)});keyList(v,['Sensor Status']);return;
    }
    if(v.tab==='GPS & SBAS'){
      const g=grid(v.body);for(const id of ['GPS1','GPS2'])metric(g,id,usable(id)?source()===id?'Used':'Ready':'Unavailable');
      btn(row(v.body),'SBAS · '+(s.sbas?'Enabled':'Disabled'),()=>{s.sbas=!s.sbas;notify('sbas');render(v);},{active:s.sbas});
      note(v.body,'O cenário representa seleção e disponibilidade; dados de satélites e integridade exigem um receptor.');return;
    }
    if(v.tab==='DME/DME'){
      const g=grid(v.body);metric(g,'DME/DME',source()==='DME/DME'?'Used':usable('DME/DME')?'Ready':'Unavailable');const r=row(v.body);const input=node(r,'input','');input.maxLength=5;input.placeholder='Identificador';input.setAttribute('aria-label','Identificador NAVAID');
      btn(r,'Add NOTAM NAVAID',()=>{const id=input.value.trim().toUpperCase();if(!/^[A-Z0-9]{2,5}$/.test(id)||s.excluded.includes(id)){feedback(v,'Informe um identificador de 2 a 5 caracteres, sem duplicar entradas.');return;}s.excluded.push(id);notify('sensor-exclusion');render(v);});
      for(const id of s.excluded){const l=node(v.body,'div','pp-line');node(l,'strong','',id+' · Excluded');btn(l,'Remove',()=>{s.excluded=s.excluded.filter(x=>x!==id);notify('sensor-exclusion');render(v);});}return;
    }
    if(v.tab==='Update Position'){
      const base=flights().position||{};v.coords||={lat:base.lat??-15.87,lon:base.lon??-47.91};const g=form(v.body,[['lat','Latitude · °',-90,90],['lon','Longitude · °',-180,180]],v.coords);
      const fn=()=>posText(source()==='DR'&&s.manual?s.manual:base);metric(g,'FMS Reference',fn(),fn);btn(row(v.body),'Accept Position Update',()=>{if(source()!=='DR'){feedback(v,'A atualização manual requer GPS e DME/DME inibidos ou indisponíveis.');return;}if(v.coords.lat===''||v.coords.lon===''){feedback(v,'Preencha as duas coordenadas.');return;}s.manual={...v.coords};notify('manual-position');v.msg='Referência manual registrada para navegação estimada.';render(v);},{disabled:source()!=='DR'});return;
    }
    const holder=grid(v.body);metric(holder,'RAIM Prediction','Sem almanaque GNSS');note(v.body,'O guia mostra a entrada de waypoint e hora de chegada para consultar a disponibilidade prevista de RAIM.');btn(row(v.body),'Ver RAIM no guia',()=>ref(v,46));
  }
  function headerTitle(v){return ({'SDU Apps':'SDU Apps','MFW Apps':'MFW Apps','Takeoff Assistant':'Takeoff PERF','Sensor Settings':'Position Sensors','Avionics Info':'System Status'})[v.key]||v.key;}
  function render(v){
    if(v.key==='Touchscreen'||v.key==='System Tests'){utilityPage(v);return;}
    v.root.replaceChildren();const top=node(v.root,'div','pp-head');node(top,'div','pp-bar-title',headerTitle(v));
    const subPages={'SDU Apps':{'FMS':58,'Connect':60,'Systems':61,'Settings & Tools':62},'MFW Apps':{'Weather':55,'Systems':55,'CNS':55},'PERF VNAV':{'Climb':433,'Cruise':435,'Descent':437,'Winds & Temps':439,'Targets & Progress':442},'Sensor Settings':{'GPS & SBAS':43,'DME/DME':468,'Update Position':470,'RAIM':46},'Initialization':{'Weight & Fuel':414,'Takeoff':419,'Emergency Return':428,'Review':88},'System Setup':{'Units':73,'MFD Data Fields':75},'Trip Statistics':{'Log':77,'Engine Times':78,'Trip Stats':78,'OOOI':79},'Timers & Messages':{'Scheduled Messages':68,'Messages':69}};
    const page=subPages[v.key]?.[v.key==='MFW Apps'?v.sub:v.tab]||catalog[v.key];
    btn(top,'Guia · p. '+(page-20),()=>ref(v,page));
    v.body=node(v.root,'div','pp-body');
    if(v.confirm){const dialog=node(v.body,'div','pp-confirm');dialog.setAttribute('role','group');node(dialog,'p','',v.confirm.txt);const r=row(dialog);btn(r,'Cancel',()=>{v.confirm=null;render(v);});btn(r,'OK',()=>{const fn=v.confirm.fn;v.confirm=null;fn();},{primary:true});}
    else if(v.key.endsWith('Apps'))openApps(v);
    else if(v.key==='Initialization')initialization(v);
    else if(v.key==='PERF'||sections.includes(v.key))perf(v);
    else{const fn={'System Setup':setup,'Brightness':brightness,'Crew Profiles':profiles,'Databases':databases,'Touchscreen':touchscreen,'Event Marker':eventMarker,'Avionics Info':avionics,'System Tests':systemTests,'Timers & Messages':timers,'Messages':inbox,'Trip Statistics':trip,'Sensor Settings':sensors}[v.key];if(fn)fn(v);}
    const msg=node(v.root,'div','pp-feedback',v.msg||'');msg.setAttribute('role','status');
  }
  function handles(key){return key==='Apps'||Object.hasOwn(catalog,aliases[key]||key);}
  function mount(host,raw,hooks={}){
    let key=aliases[raw]||raw;if(key==='Apps')key=['PPFD','CPFD','MFD'].includes(hooks.display)?'MFW Apps':'SDU Apps';if(!host||!Object.hasOwn(catalog,key))return false;
    for(const old of views)if(old.host===host||!old.root.isConnected)views.delete(old);
    const root=el('div','prime-work');host.replaceChildren(root);
    // Legacy page renderers attach handlers directly to the shared modal host.
    host.onclick=null;host.onchange=null;const v={host,root,hooks,key,slot:'Active',tab:key==='MFW Apps'?'':hooks.sub||'',sub:key==='MFW Apps'&&['Weather','CNS','Systems'].includes(hooks.sub)?hooks.sub:'',msg:''};views.add(v);render(v);return true;
  }
  function pfdTimer(display='PPFD'){const t=state.timers.find(x=>x.id===(display==='CPFD'?'pfd2':'pfd1'));return t?hms(timerValue(t)):'00:00:00';}
  function refreshMessageViews(){for(const v of views)if(v.root.isConnected&&(v.key==='Messages'||v.key==='Timers & Messages'&&v.tab==='Messages'))render(v);}
  window.addEventListener('prime-pages-change',e=>{if(e.detail?.reason==='message')refreshMessageViews();
    if(['touchscreen','system-test'].includes(e.detail?.reason)){
      for(const v of views)if(v.root.isConnected&&v.key===(e.detail.reason==='touchscreen'?'Touchscreen':'System Tests'))utilityPage(v);
      if(e.detail.reason==='touchscreen')syncTouchLayers();
    }});
  const fieldDefaults=['Destination','Distance to Destination','ETE','Fuel Remaining','Endurance','MSA','Flight Timer','Time to TOD'];
  for(let i=0;i<8;i++)if(!state.setup['data'+(i+1)])state.setup['data'+(i+1)]=fieldDefaults[i];
  syncSetup();
  globalThis.PrimePages=Object.freeze({initModel,reviewDatabase,startSystemTest,commitSensors:()=>notify('sensors'),launcher:{icons,labels,sections:sdu,tabs:launcherTabs,chooseTab:chooseLaunchTab},catalog:Object.freeze(catalog),handles,mount,state,timing:{value:timerValue,toggle:timerRun,reset:timerReset,commit:notify,unique},setSetting:setupSet,tripUnits:{sunlight,fuel:fuelText,changed:()=>notify('trip')},trainingData,pushMessage,messages:()=>state.messages.map(m=>({...m})),acknowledge,timer:pfdTimer,dataFields,isCleaning:display=>(state.clean[display]||0)>clock()});
})();
