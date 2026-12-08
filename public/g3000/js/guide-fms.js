/* G3000 PRIME Pilot's Guide, 190-03021-01 Rev. A, figures 5-46 through
   5-57, 5-114/115 and 5-118, 5-144/145, 5-150, 5-152 through 5-154.
   Hold At parameters follow the written procedure on printed page 335. The model supplies all
   waypoint, procedure and runway values; blanks represent unavailable data. */
globalThis.GuideFMS = (() => {
  'use strict';
  const start = {
    '5-47':'info','5-48':'info','5-49':'info','5-54':'nearest','5-55':'nearest',
    '5-56':'search','5-57':'nearestMenu','5-144':'hub','5-145':'departure',
    '5-114':'along','5-115':'parallel','5-117':'hold','5-118':'holdOptions','5-150':'approaches','5-152':'approach','5-153':'minimums','5-154':'hub'
  };
  const homes = {PROC:'5-154',Procedures:'5-154',Procedure:'5-154',Departure:'5-145',Approach:'5-152',
    'Waypoint Info':'5-47',Waypoints:'5-47',Nearest:'5-55'};
  const titles = {hub:'Procedure',departure:'Departure',arrival:'Arrival',approach:'Approach',approaches:'Procedures',
    procedures:'Procedures',runways:'Runways',transitions:'Transitions',minimums:'Minimums',procMenu:'Procedure Menu',service:'Service Level Selection',
    delProc:'Delete Procedure',info:'Waypoint Info',infoMenu:'Waypoint Info Menu',nearest:'Nearest',nearestType:'Nearest Waypoint Type',
    search:'Search By',nearestMenu:'Nearest Menu',length:'Minimum Runway Length',weatherValue:'Weather',options:'Waypoint Options',
    select:'Select Waypoint',find:'Find',insert:'Insert Before',loadFrequency:'Load Frequency',presetName:'Preset Name',along:'Along Track Waypoint Offset',parallel:'Parallel Offset',
    parallelStart:'Start At',parallelEnd:'End Offset Before',editNumber:'Distance',hold:'Hold At',holdType:'Type/Quad',holdOptions:'Hold Options',
    holdDirect:'Direct To',holdDelete:'Delete Hold',holdExit:'Exit Hold'};
  const maps=new Map();
  const types=['Airport','Intersection','VOR','NDB','Airspace','User Waypoint','Visual Reporting Point','ARTCC','FSS','Weather Broadcast'];
  const airportTabs=['Info','Frequency','Weather','Runway','NOTAMs'];
  const weatherCriteria=[['MIN Ceiling','FT'],['MIN Visibility','SM'],['MAX Wind Speed','KT'],['MAX Wind Gust','KT']];
  const kinds=['Departure','Arrival','Approach'];
  const dash='– – – –';
  const legend=name=>globalThis.ManualSymbols?.controlLegend(name);
  const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const button=(key,label,body,enabled=true,cls='')=>'<button type="button" class="ns-key gf-key '+cls+'" data-native-page="'+esc(key)+'" aria-label="'+esc(label)+'"'+(enabled?'':' disabled')+'>'+(body??esc(label))+'</button>';
  const named=(key,label,value,enabled=true,cls='')=>button(key,label,'<small>'+esc(label)+'</small><strong>'+esc(value??dash)+'</strong>',enabled,cls);
  const line=(label,value)=>'<div class="gf-value"><small>'+esc(label)+'</small><span>'+esc(value??dash)+'</span></div>';
  const stack=html=>'<div class="gf-stack">'+html+'</div>';
  const typeOf=p=>p?.type==='Airport'?'Airport':p?.user?'User Waypoint':types.includes(p?.type)?p.type:'Intersection';
  const model=()=>globalThis.FlightSuite;
  const activePlan=m=>m.flight.mod||{route:m.flight.route,proc:m.flight.procedures||{}};
  const point=(m,id)=>m.flight.points.find(p=>p.id===id)||model().lookupAirport(id);
  const catalog=(type,airport)=>model().procedureCatalog(type,airport);
  const runways=id=>model().trainingRunways(id);
  const feet=metres=>Math.round(metres/.3048);
  const runwaySize=r=>r?(Number.isFinite(r.lengthM)?feet(r.lengthM):'—')+' × '+(Number.isFinite(r.widthM)?feet(r.widthM):'—')+' FT':dash;
  function range(origin,p,mag) {
    if(!origin||!p)return {brg:'–––°',dis:'––',nm:Infinity};
    const leg=model().courseDistance(origin,p),nm=leg.distance;
    const degree=(Math.round(leg.bearing-(leg.trueCourse?0:mag))+360)%360;
    return {brg:nm<.005?'–––°':String(degree||360).padStart(3,'0')+(leg.trueCourse?'°T':'°'),dis:(nm<100?nm.toFixed(1):Math.round(nm))+' NM',nm};
  }
  const coords=(degrees,negative,positive,width)=>{
    if(!Number.isFinite(degrees))return dash;
    const minuteHundredths=Math.round(Math.abs(degrees)*6000);
    return (degrees<0?negative:positive)+' '+String(Math.floor(minuteHundredths/6000)).padStart(width,'0')+'°'+((minuteHundredths%6000)/100).toFixed(2).padStart(5,'0')+'′';
  };
  function draft(m,type,airport) {
    const p=activePlan(m),current=p.proc[type],id=airport||current?.airport||(type==='Departure'?p.route[0]:p.route.at(-1));
    const previous=current?.airport===id?current:null;
    return {airport:id,run:previous?.run??null,variant:previous?.variant??null,transition:previous?.transitionIndex??null,
      minimum:previous?.minimum??null,mode:previous?.mode||'BARO'};
  }
  function session(m) {
    const screens=m.session.guideFMS??={};
    const frame=m.hooks?.pageState;
    if(frame?.guideFMS){screens[m.id]=frame.guideFMS;return screens[m.id];}
    if(frame||!screens[m.id]){
      const initial=start[m.id],type=['approaches','approach','minimums'].includes(initial)?'Approach':'Departure';
      const settings=m.session.guideNearest??={type:'Airport',search:'Present Position',nearId:null,weather:{},length:0};
      screens[m.id]={path:[initial],type,d:draft(m,type),n:settings,airportTab:'Info',searchTab:'Near Location',filter:true,
        digits:'',mode:'BARO',weatherIndex:0,weatherOn:false,waypoint:null,view:null,contextAirport:m.hooks?.sub?.trainingProcedures?m.hooks.sub.airport:null};
    }
    if(frame)frame.guideFMS=screens[m.id];
    return screens[m.id];
  }
  const current=s=>s.path.at(-1);
  function push(s,screen){s.path.push(screen);}
  function back(m) {
    const s=session(m);
    if(s.path.length>1){
      const prev=s.path.pop();if(prev==='hub')s.contextAirport=null;
      return true;
    }
    if(s.view)closeView(s);
    delete m.session.guideFMS[m.id];
    return false;
  }
  function beginForm(m,s,type,airport) {
    s.type=type;s.d=draft(m,type,airport);
    push(s,type.toLowerCase());
  }
  function title(m) {
    const s=session(m),now=current(s);
    if(now==='hold')return 'Hold At '+planEdits(m,s).ref;
    if(now==='editNumber')return {angle:'Intercept Angle',distance:'Distance',course:'Course',seconds:'Leg Time'}[planEdits(m,s).field];
    if(now==='options')return typeOf(point(m,s.waypoint))+' Options';
    if(now==='procMenu')return s.type+' Menu';
    if(now==='weatherValue')return weatherCriteria[s.weatherIndex][0];
    if(now==='select'&&s.purpose==='airport')return 'Select Airport';
    return titles[now]||'';
  }
  function hub(m,s) {
    const context=!!s.contextAirport;
    const proc=context?{}:activePlan(m).proc;
    const rows=kinds.map(type=>{
      const p=proc[type],text=p?[p.airport,'-',[p.name,p.transition].join('.')].join(' '):dash;
      return named('form:'+type,type,text,true,'gf-proc-row');
    }).join('');
    if(context)return '<div class="gf-hub">'+rows+'</div>';
    const ap=proc.Approach;
    return '<div class="gf-hub">'+rows+'<h4>Activate</h4><div class="gf-cols">'+
      button('activate:activateApproach',ap?'Direct to '+ap.fixes[0]:'Approach',null,!!ap)+
      button('activate:vectors','Vectors to Final',null,!!ap)+button('','Missed Approach',null,false)+'</div></div>';
  }
  function form(m,s) {
    const {d,type}=s,ap=type==='Approach',exercise=model().exerciseRunways(d.airport),r=exercise[d.run??-1],procs=catalog(type,d.airport);
    const preview=d.variant!==null?model().trainingChart(type,d.airport,d.variant,d.run??0,d.transition??0):null;
    const airport=point(m,d.airport);
    const airportKey=button('pick:airport','Select Airport','<strong>'+esc(airport?.id||dash)+'</strong><small>'+esc(airport?.name||'')+'</small>',true,'gf-airport');
    const category={Departure:'SID',Arrival:'STAR',Approach:'IAC'}[type];
    const published=globalThis.BrNav?button('national:'+category,'Cartas '+category+' do Brasil',
      '<strong>Cartas '+category+' · '+esc(d.airport||'Brasil')+'</strong>',true,'gf-proc-row'):'';
    if(!procs.length)return stack(airportKey+published);
    const proc=named('list:procedures',type+' · treino',procs[d.variant??-1],!!procs.length,'gf-procedure');
    const rw=button('list:runways',ap?'LDG RWY':'Runway','<small>'+(ap?'LDG RWY':'Runway')+'</small><strong>'+esc(r?'RW'+r.id:dash)+'</strong>'+(ap&&r?'<small>'+runwaySize(r)+'</small>':''),!!exercise.length,'gf-runway');
    const tr=named('list:transitions','Transition',d.transition===null?null:preview?.transition,!!preview,'gf-transition');
    const mins=named('minimums','Minimums',d.minimum===null?'Off':d.mode+' '+d.minimum+' FT',true,'gf-mins');
    const service=ap&&m.session.allowServiceLevelSelection
      ?named('service','Service Level','Auto',!!preview,'gf-service-level'):'';
    const clear=button('clear','Clear Selections',null,d.variant!==null||d.run!==null||d.transition!==null||d.minimum!==null,'gf-clear');
    const load=button('load',ap?'Load Approach':'Load',null,!!r&&d.variant!==null&&d.transition!==null,'gf-load');
    return '<div class="gf-form '+(ap?'gf-approach':'gf-departure')+'">'+airportKey+rw+proc+tr+(ap?mins+service+line('SBAS   CH       ID','– – –      – – –'):'')+clear+load+'</div>'+published;
  }
  function procedureList(s) {
    const {type,d}=s,items=catalog(type,d.airport),r=runways(d.airport)[d.run??-1];
    const filter=r&&type!=='Approach'?button('filter','Filter By','<small>Filter By</small><b>RW'+esc(r.id)+'</b><i class="gf-light '+(s.filter?'on':'')+'"></i>'):'';
    return stack(filter+items.map((name,i)=>button('variant:'+i,name,null,true,d.variant===i?'gf-selected':'')).join(''));
  }
  function runwayList(s) {
    return '<div class="gf-rwy-head"><span>Runway</span><span>Winds</span><span>Length × Width</span></div>'+stack(model().exerciseRunways(s.d.airport).map((r,i)=>button('run:'+i,r.id,
      '<b>'+esc(r.id)+'</b><span>No Wind Data</span><span>'+runwaySize(r)+'</span>',true,'gf-rwy-row '+(s.d.run===i?'gf-selected':''))).join(''));
  }
  function transitionList(s) {
    const {d,type}=s;
    return stack([0,1].map(i=>model().trainingChart(type,d.airport,d.variant??0,d.run??0,i)).map((p,i)=>p?button('transition:'+i,p.transition,null,true,d.transition===i?'gf-selected':''):'').join(''));
  }
  function numberPad(s,kind) {
    const isMin=kind==='minimums',weather=kind==='weatherValue',unit=weather?weatherCriteria[s.weatherIndex][1]:'FT';
    const digit=(v)=>button('digit:'+v,v,null,true,'gf-digit');
    return '<div class="gf-pad"><div class="gf-digits"><output>'+esc(s.digits||'– – – –')+'<small>'+unit+'</small></output><div>'+
      ['1','2','3','4','5','6','7','8','9'].map(digit).join('')+(weather&&s.weatherIndex===1?digit('.'):'<i></i>')+digit('0')+'</div></div><div class="gf-pad-ops">'+
      button('erase','Backspace',legend('Backspace'))+(isMin?named('mode','Mode',s.mode)+button('','TEMP COMP',null,false)+button('delete-min','Delete MINS'):weather?button('weather-disable','Disable'): '')+
      button('number-enter','Enter',legend('Enter'),s.digits!==''&&Number.isFinite(Number(s.digits)))+'</div></div>';
  }
  function keyboardRows(){
    const layout=globalThis.PrimePages?.state?.setup?.keyboard;
    return layout==='Alphabetical'||layout==='ABC'?['1234567890','ABCDEFGHIJ','KLMNOPQRST','UVWXYZ']:['1234567890','QWERTYUIOP','ASDFGHJKL','ZXCVBNM'];
  }
  function picker(m,s) {
    const exact=(s.query&&model().lookupAirport(s.query))||m.flight.points.find(p=>p.id===s.query);
    const keys=keyboardRows().map(row=>'<div>'+[...row].map(ch=>button('letter:'+ch,ch)).join('')+'</div>').join('');
    return '<div class="ns-alpha"><div class="ns-entry">'+button('find','Find','⌕<small>Find</small>',true,'ns-search')+
      '<div class="ns-query"><strong>'+esc(s.query||dash)+'</strong><small>'+esc(exact?.name||'')+'</small></div>'+button('erase-id','Backspace',legend('Backspace'))+
      '</div><div class="ns-qwerty">'+keys+'</div><div class="ns-end">'+button('accept-id','Enter',legend('Enter'),!!exact)+'</div></div>';
  }
  const selectionItems=(m,s)=>model().searchWaypoints(s.query||'').filter(p=>s.purpose!=='airport'||typeOf(p)==='Airport');
  function findResults(m,s) {
    return stack(selectionItems(m,s).map(p=>button('pick-id:'+p.id,p.id,'<b>'+esc(p.id)+'</b><small>'+esc(p.name||typeOf(p))+'</small>')).join(''));
  }
  function topWaypoint(m,s) {
    const p=point(m,s.waypoint||m.flight.selected),bearing=range(m.flight.position,p,m.flight.magneticVariation);
    return '<div class="gf-wpt-top">'+button('pick:info','Select Waypoint',
      '<div><strong>'+esc(p?.id||dash)+'</strong><small>'+esc(p?.name||'')+'</small></div><small>'+esc(p?typeOf(p):'')+'</small>')+
      line('BRG / DIS',bearing.brg+'\n'+bearing.dis)+'</div>';
  }
  function info(m,s) {
    const p=point(m,s.waypoint||m.flight.selected),type=typeOf(p),top=topWaypoint(m,s);
    if(!p)return top;
    const coordinates=coords(p.lat,'S','N',2)+'\n'+coords(p.lon,'W','E',3);
    if(type!=='Airport'){
      const airways=Object.entries(model().airwayCatalog()).filter(([,ids])=>ids.includes(p.id)).map(([name])=>name);
      return top+'<div class="gf-info-fields">'+line('Airways',airways.join(', ')||dash)+(type==='Intersection'?line('Nearest VOR',null):'')+line('Coordinates',coordinates)+'</div>';
    }
    const tabs=airportTabs.map(t=>button('airport-tab:'+t,t,null,true,t===s.airportTab?'gf-selected':'')).join('');
    let content='';
    if(s.airportTab==='Info'){
      content='<div class="gf-info-fields">'+line('',p.name)+line('',coordinates)+line('Elevation',Number.isFinite(p.elevationFt)?p.elevationFt+' FT':null)+line('Fuel',null)+line('Type',null)+line('Time',null)+'</div>'+
        '<div class="gf-cols">'+button('view-proc','View PROC')+button('charts','View Charts',null,!!globalThis.BrNav||runways(p.id).length>0)+button('','Airport Directory',null,false)+'</div>';
    }else if(s.airportTab==='Frequency'){
      content=stack(model().frequencies(p.id).map((f,i)=>named('frequency:'+i,f.name,f.frequency)).join('')||line('Frequency',null));
    }else if(s.airportTab==='Runway'){
      const plan=activePlan(m),role=plan.route[0]===p.id?'origin':plan.route.at(-1)===p.id?'destination':null;
      content=stack(runways(p.id).map(r=>{
        const display='RW'+r.id+' · '+runwaySize(r);
        return role?button('set-runway:'+r.id,'Selecionar '+display,esc(display)+'<small>'+ (role==='origin'?'Pista de origem':'Pista de destino')+' · MOD</small>'):line('RW'+r.id,runwaySize(r));
      }).join('')||line('Runway',null));
    }else content=line(s.airportTab,null);
    return top+'<div class="gf-tabs"><div>'+tabs+'</div><section>'+content+'</section></div>';
  }
  function near(m,s) {
    const n=s.n,airport=n.type==='Airport',plan=activePlan(m);
    const origin=airport&&n.search!=='Present Position'?point(m,n.search==='Near Destination'?plan.route.at(-1):n.nearId):m.flight.position;
    const candidates=new Map(m.flight.points.filter(p=>typeOf(p)===n.type).map(p=>[p.id,p]));
    if(airport)for(const p of model().nearestAirports(origin))if(!candidates.has(p.id))candidates.set(p.id,p);
    let rows=[...candidates.values()].map(p=>({p,...range(origin,p,m.flight.magneticVariation),longest:Math.max(0,...runways(p.id).map(r=>feet(r.lengthM)))}));
    if(airport)rows=rows.filter(r=>r.longest>=n.length&&!Object.keys(n.weather).length);
    rows.sort((a,b)=>a.nm-b.nm);
    return '<div class="gf-near-top">'+named('near-type','Type',n.type)+(airport?named('search','Search',n.search)+button('','Glide Range',null,false):'')+'</div>'+
      '<div class="gf-near-head"><span>'+esc(n.type)+'</span><span>BRG<br>DIS</span><span>'+(airport?'APPR<br>RWY':'')+'</span></div>'+
      '<div class="gf-near-list">'+rows.map(({p,brg,dis,longest})=>'<div class="gf-near-row '+(s.waypoint===p.id?'gf-picked':'')+'">'+button('result:'+p.id,p.id,
        '<b>'+esc(p.id)+'</b><small>'+esc(p.name||'')+'</small>')+'<span>'+brg+'<br>'+dis+'</span><span>'+(airport?'––<br>'+(longest?longest+' FT':'––'):'')+'</span></div>').join('')+'</div>';
  }
  function search(s) {
    const tabs='<div class="gf-cols">'+['Near Location','Weather'].map(t=>button('search-tab:'+t,t,null,true,s.searchTab===t?'gf-selected':'')).join('')+'</div>';
    if(s.searchTab==='Weather')return tabs+stack(weatherCriteria.map(([label,unit],i)=>named('weather:'+i,label,s.n.weather[i]===undefined?'Off':s.n.weather[i]+' '+unit)).join(''));
    return tabs+stack(['Present Position','Near Destination','Near Waypoint'].map(t=>button('where:'+t,t,
      t==='Near Waypoint'?'<small>Near Waypoint</small><strong>'+esc(s.n.nearId||dash)+'</strong>':null,true,t===s.n.search?'gf-selected':'')).join(''));
  }
  function nearestMenu(s) {
    return '<h4 class="gf-divider">Runway Preferences</h4><div class="gf-cols">'+button('','Hard',null,false)+button('','Soft',null,false)+'</div>'+
      named('length','Minimum Runway Length',s.n.length+' FT');
  }
  function options(m,s,menu) {
    const p=point(m,s.waypoint||m.flight.selected),exists=!!p;
    return '<div class="gf-options">'+button('direct','Direct To','D➝',exists)+button('insert','Insert in Flight Plan',null,exists&&!activePlan(m).route.includes(p.id))+
      (menu?'':button('info',typeOf(p)+' Info',null,exists))+(typeOf(p)==='Airport'?button('charts','Charts',null,exists&&(!!globalThis.BrNav||runways(p.id).length>0)):'')+'</div>';
  }
  function frequencyLoad(s) {
    return '<div class="gf-frequency">'+line(s.frequency.name,s.frequency.frequency)+'</div><div class="gf-options">'+['COM1','COM2'].map(r=>['Active','Standby'].map(target=>button('tune:'+r+target,r+' '+target)).join('')).join('')+button('preset','Add Preset')+'</div>';
  }
  function presetKeyboard(s) {
    return '<div class="gf-ident"><output>'+esc(s.query||dash)+'</output>'+button('erase-id','Backspace',legend('Backspace'))+'</div><div class="gf-alpha">'+
      'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split('').map(ch=>button('letter:'+ch,ch)).join('')+'</div><div class="gf-cols">'+button('space','Space')+button('save-preset','Enter',null,!!s.query.trim())+'</div>';
  }
  function planEdits(m,s){
    const route=activePlan(m).route,id=m.flight.selected;
    if(s.edits&&s.edits.ref===id)return s.edits;
    const off=m.flight.mod?m.flight.mod.parallelOffset:m.flight.parallelOffset,held=(m.flight.mod?.holds||m.flight.hold||{})[id];
    const course=range(point(m,route[route.indexOf(id)-1]),point(m,id),m.flight.magneticVariation).brg;
    return s.edits={ref:id,before:true,entered:'',fresh:true,num:'',field:'',
      parallel:off?{distance:off.distance,side:off.side,angle:off.angle,start:off.start,end:off.end}:{distance:2,side:'Right',angle:30,start:'P.POS',end:route.at(-1)},
      hold:{course:Number.parseInt(course,10)%360||0,turn:'Right',legType:'Time',seconds:60,distance:4,...held},radial:false};
  }
  function routeAnchors(m){
    const route=activePlan(m).route,offset=m.flight.mod?m.flight.mod.parallelOffset:m.flight.parallelOffset;
    if(!offset)return route;
    return [...route.slice(0,route.indexOf(offset.anchors[0])),...offset.anchors,...route.slice(route.indexOf(offset.anchors.at(-1))+1)];
  }
  function editPad(e,screen) {
    const along=screen==='along',course=e.field==='course',time=e.field==='seconds',angle=e.field==='angle',decimal=e.field==='distance'&&!along;
    const unit=along||decimal?'NM':course||angle?'°':time?'MIN:SEC':'';
    const digits=along?e.entered:e.num;
    const display=time?(digits.padStart(4,'0').slice(0,-2)+':'+digits.padStart(4,'0').slice(-2)):(along?(e.before?'−':'+'):'')+(digits||'– – –');
    const direction=along?'<div class="gf-direction"><small>Direction</small><div>'+button('before-way','Before (−)','Before<br>(−)',true,e.before?'gf-selected':'')+button('after-way','After (+)','After<br>(+)',true,!e.before?'gf-selected':'')+'</div></div>':
      course?'<div class="gf-direction"><div>'+button('course-mode','Course',null,true,!e.radial?'gf-selected':'')+button('radial-mode','Radial',null,true,e.radial?'gf-selected':'')+'</div></div>':'';
    const num=Number(digits);
    const valid=!!digits&&Number.isFinite(num)&&(along?num>=1&&num<=999:course?Number.isInteger(num)&&num<=360:time?num%100<60&&num>0:angle?num>0&&num<=90:decimal?num>0&&(e.editFor==='hold'||num>=1&&num<=50):true);
    return '<div class="gf-pad gf-edit-pad"><div class="gf-digits"><output>'+esc(display)+'<small>'+unit+'</small></output>'+
      (along?'<small>Direct Distance to '+esc(e.ref)+'</small>':'')+'<div>'+['1','2','3','4','5','6','7','8','9',decimal?'.':'','0'].map(c=>c?button('edit-key:'+c,c,null,true,'gf-digit'):'<i></i>').join('')+'</div></div>'+
      '<div class="gf-pad-ops">'+button('edit-erase','Backspace',legend('Backspace'))+direction+'<i></i>'+button('edit-enter','Enter',legend('Enter'),valid)+'</div></div>';
  }
  function offsetMap(m,s,e) {
    const pts=routeAnchors(m).map(id=>point(m,id)).filter(Boolean),pos=m.flight.position;
    let preview=[];
    try{preview=model().previewParallel(e.parallel).generated;}catch{}
    const all=[...pts,...preview,pos],xs=all.map(p=>p.x),ys=all.map(p=>p.y);
    const left=Math.min(...xs),top=Math.min(...ys),right=Math.max(...xs),bottom=Math.max(...ys);
    const scale=Math.min(305/Math.max(right-left,1),120/Math.max(bottom-top,1))*(s.mapScale||1),cx=(left+right)/2,cy=(top+bottom)/2;
    const xy=p=>[(p.x-cx)*scale+170,(p.y-cy)*scale+71];
    const path=pp=>pp.map(w=>xy(w).map(v=>v.toFixed(1)).join(',')).join(' ');
    return '<div class="gf-offset-map" data-offset-seat="'+esc(m.display)+'"><svg viewBox="0 0 340 145" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Parallel offset preview"><g transform="translate('+(s.mapX||0)+' '+(s.mapY||0)+')">'+
      '<polyline points="'+path(pts)+'" fill="none" stroke="#d2dad6"/><polyline points="'+path(preview)+'" fill="none" stroke="#d5a2dc" stroke-dasharray="4 3"/>'+
      pts.map(p=>{const [x,y]=xy(p);return '<circle cx="'+x+'" cy="'+y+'" r="2" fill="#d8bce1"/><text x="'+(x+3)+'" y="'+(y-2)+'">'+esc(p.id)+'</text>';}).join('')+
      '<text x="'+xy(pos)[0]+'" y="'+xy(pos)[1]+'" fill="#fff">✈</text></g></svg>'+button('recenter','Re-center','⌖<small>Re-center</small>')+'</div>';
  }
  function parallel(m,s,e){
    const q=e.parallel,off=m.flight.mod?m.flight.mod.parallelOffset:m.flight.parallelOffset;
    let valid=true;try{model().previewParallel(q);}catch{valid=false;}
    return offsetMap(m,s,e)+'<div class="gf-par-fields">'+named('edit-number:distance','Distance',q.distance+' NM')+
      named('par-side','Direction',q.side)+named('edit-number:angle','Intercept Angle',q.angle+'°')+'</div>'+
      '<div class="gf-par-start">'+named('start-select','Start At',q.start)+'</div><div class="gf-cols">'+named('','End Offset','Before',false)+
      button('end-select','End Offset Before','<strong>'+esc(q.end)+'</strong><small>'+esc(point(m,q.end)?.name||'')+'</small>')+
      '</div><div class="gf-cols">'+button('par-cancel','Cancel Offset',null,!!off)+button('par-load','Load',null,valid,'gf-load')+'</div>';
  }
  const holdExists=(m,id)=>!!(m.flight.mod?m.flight.mod.holds:m.flight.hold)?.[id];
  function holdOptions(m,e){
    const active=m.flight.holdActive?.fix===e.ref;
    return '<div class="gf-hold-opts"><div class="gf-cols">'+button('edit-hold','Edit Hold',null,holdExists(m,e.ref))+
      button(active?'exit-hold':'delete-hold',active?'Exit Hold':'Delete Hold',null,holdExists(m,e.ref))+'</div>'+
      button('direct-hold','Direct To Hold','D➝<br>Hold',holdExists(m,e.ref))+'</div>';
  }
  function holdEditor(e){
    const h=e.hold,time=h.legType==='Time',leg=time?Math.floor(h.seconds/60)+':'+String(h.seconds%60).padStart(2,'0'):h.distance+' NM';
    return '<div class="gf-hold-form">'+named('hold-type','Type/Quad','Pilot-Defined')+named('edit-number:course','Course',String(h.course||360).padStart(3,'0')+'°')+
      named('hold-turn','Turn',h.turn)+named('hold-leg-type','Leg Type',h.legType)+named('edit-number:'+(time?'seconds':'distance'),time?'Leg Time':'Leg Distance',leg)+
      named('','Expect Further Clearance',null,false)+button('hold-load','Load',null,true,'gf-load')+'</div>';
  }
  function editContent(m,s,screen){
    const e=planEdits(m,s);
    if(screen==='along'||screen==='editNumber')return editPad(e,screen);
    if(screen==='parallel')return parallel(m,s,e);
    if(screen==='parallelStart'||screen==='parallelEnd'){
      const list=routeAnchors(m),start=screen==='parallelStart';
      const candidates=start?['P.POS',...list.slice(0,-1)]:list.slice(e.parallel.start==='P.POS'?1:list.indexOf(e.parallel.start)+1);
      return stack(candidates.map(id=>button('par-pick:'+id,id,null,true,(start?e.parallel.start:e.parallel.end)===id?'gf-selected':'')).join(''));
    }
    if(screen==='hold')return holdEditor(e);
    if(screen==='holdOptions')return holdOptions(m,e);
    if(screen==='holdType')return stack(button('pilot-defined','Pilot-Defined',null,true,'gf-selected'));
    if(screen==='holdDirect')return line('Direct To Hold',e.ref)+button('hold-direct-load','Load');
    if(screen==='holdDelete'||screen==='holdExit'){
      return '<p>'+esc((screen==='holdExit'?'Exit hold at ':'Delete hold at ')+e.ref+'?')+'</p><div class="gf-cols">'+button('cancel','Cancel')+button('hold-confirm','OK')+'</div>';
    }
    return '';
  }
  function editAction(action,val,m,s,go) {
    const e=planEdits(m,s),screen=current(s);
    switch(action){
      case 'edit-key':{
        const prop=screen==='along'?'entered':'num',max=screen==='along'?3:e.field==='seconds'?4:5;
        if(e.fresh){e[prop]='';e.fresh=false;}
        if(e[prop].length<max&&(val!=='.'||!e[prop].includes('.')))e[prop]+=val;
        break;
      }
      case 'edit-erase':{const k=screen==='along'?'entered':'num';e[k]=e[k].slice(0,-1);e.fresh=false;break;}
      case 'before-way':case 'after-way':e.before=action==='before-way';break;
      case 'edit-enter':
        if(screen==='along'){
          model().control('alongTrack',{id:e.ref,distance:Number(e.entered)*(e.before?-1:1)});go('5-80');
        }else{
          let v=Number(e.num);
          if(e.editFor==='hold'){
            if(e.field==='course')v=(v+(e.radial?180:0))%360;
            if(e.field==='seconds')v=Math.floor(v/100)*60+v%100;
            e.hold[e.field]=v;
          }else e.parallel[e.field]=v;
          s.path.pop();
        }
        break;
      case 'edit-number':{
        e.editFor=screen==='hold'?'hold':'parallel';e.field=val;e.fresh=true;e.radial=false;
        const field=(screen==='hold'?e.hold:e.parallel)[val];
        e.num=val==='seconds'?String(Math.floor(field/60))+String(field%60).padStart(2,'0'):String(field);
        push(s,'editNumber');break;
      }
      case 'par-side':e.parallel.side=e.parallel.side==='Left'?'Right':'Left';break;
      case 'start-select':case 'end-select':push(s,action==='start-select'?'parallelStart':'parallelEnd');break;
      case 'par-pick':e.parallel[screen==='parallelStart'?'start':'end']=val;s.path.pop();break;
      case 'par-load':model().control('parallelOffset',e.parallel);go('5-80');break;
      case 'par-cancel':model().control('cancelParallel');go('5-80');break;
      case 'recenter':s.mapScale=1;s.mapX=0;s.mapY=0;break;
      case 'edit-hold':push(s,'hold');break;
      case 'hold-type':push(s,'holdType');break;
      case 'pilot-defined':s.path.pop();break;
      case 'hold-turn':e.hold.turn=e.hold.turn==='Left'?'Right':'Left';break;
      case 'hold-leg-type':e.hold.legType=e.hold.legType==='Time'?'Distance':'Time';break;
      case 'course-mode':case 'radial-mode':{
        const radial=action==='radial-mode';if(radial!==e.radial){e.num=String((Number(e.num)+180)%360);e.radial=radial;e.fresh=true;}break;
      }
      case 'hold-load':model().control('loadHold',{id:e.ref,...e.hold});go('5-80');break;
      case 'delete-hold':push(s,'holdDelete');break;
      case 'exit-hold':push(s,'holdExit');break;
      case 'hold-confirm':model().control(screen==='holdExit'?'exitHold':'removeHold',{id:e.ref});go(screen==='holdExit'?'5-98':'5-80');break;
      case 'direct-hold':push(s,'holdDirect');break;
      case 'hold-direct-load':model().control('direct',{id:e.ref});go('5-80');break;
    }
  }

  function content(m) {
    const s=session(m),screen=current(s);let html='';
    switch(screen){
      case 'hub':html=hub(m,s);break;
      case 'arrival':case 'departure':case 'approach':html=form(m,s);break;
      case 'approaches':case 'procedures':html=procedureList(s);break;
      case 'runways':html=runwayList(s);break;
      case 'transitions':html=transitionList(s);break;
      case 'minimums':case 'length':case 'weatherValue':html=numberPad(s,screen);break;
      case 'procMenu':{
        const toggle=s.type==='Approach'?button('allow-service','Allow Service Level Selection',
          'Allow Service Level Selection<i class="gf-light '+(m.session.allowServiceLevelSelection?'on':'')+'"></i>'):'';
        html=stack(button('delete-proc','Delete Procedure',null,!!activePlan(m).proc[s.type])+toggle);break;
      }
      case 'service':{
        // The local procedure catalogue supplies fixes and minima only. Service levels and
        // vertical sources are documented for KICT in the independent figure 5-152 exercise.
        const example=globalThis.GuideProcedures?.has?.('5-152') && m.hooks?.figure;
        const limits='A base de estudo de '+esc(s.d.airport)+' não informa os níveis de serviço e as fontes de guia vertical desta aproximação.';
        html=stack(line('Selected Service','Auto')+line('Service Level',dash)+line('Vertical Guidance Source',dash)+
          named('','Service','Auto',false)+button('','Apply',null,false))+
          '<aside class="gf-service-study"><p>'+limits+'</p>'+
          (example?button('service-example','Abrir exercício KICT · Figura 5-152'):'')+'</aside>';
        break;
      }
      case 'delProc':html='<p>'+esc('Delete '+s.type.toLowerCase()+'?')+'</p><div class="gf-cols">'+button('cancel','Cancel')+button('remove','OK')+'</div>';break;
      case 'info':html=info(m,s);break;
      case 'select':html=picker(m,s);break;
      case 'find':html=findResults(m,s);break;
      case 'infoMenu':html=options(m,s,true);break;
      case 'options':html=options(m,s,false);break;
      case 'nearest':html=near(m,s);break;
      default:html=editContent(m,s,screen);break;
      case 'nearestType':html=stack(types.map(t=>button('type:'+t,t,null,true,s.n.type===t?'gf-selected':'')).join(''));break;
      case 'search':html=search(s);break;
      case 'nearestMenu':html=nearestMenu(s);break;
      case 'insert':html=stack(activePlan(m).route.slice(1).map(id=>button('before:'+id,id)).join(''));break;
      case 'loadFrequency':html=frequencyLoad(s);break;
      case 'presetName':html=presetKeyboard(s);break;
    }
    return '<section class="gf-content gf-screen-'+screen+'">'+html+'</section>';
  }
  function header(m) {
    const s=session(m),screen=current(s),nearby=screen==='nearest',isInfo=screen==='info',proc=['arrival','departure','approach'].includes(screen);
    if(!nearby&&!isInfo&&!proc)return '<i></i>';
    const p=proc?s.d.airport:nearby?s.waypoint:s.waypoint||m.flight.selected;
    return '<div class="gf-title-keys">'+button('map',nearby?'Map':isInfo?'View':s.view?'View Map':'View Off',
      (nearby?'Map':isInfo?'View':s.view?'View Map':'View Off')+'<i class="gf-light '+(s.view?'on':'')+'"></i>',!!point(m,p))+
      button('menu','Menu',legend('Menu'))+'</div>';
  }
  function closeView(s) {
    const saved=s.view;if(!saved)return;s.view=null;
    const study=globalThis.StudyApps,manager=study?.windowManager;
    if(maps.get(saved.display+'|'+saved.kind)?.s===s)maps.delete(saved.display+'|'+saved.kind);
    if(study?.windows?.[saved.display]?.[saved.slot]===saved.kind)manager?.setContent(saved.display,saved.pane,saved.previousApp);
  }
  function showView(m,s) {
    if(s.view){closeView(s);return;}
    const study=globalThis.StudyApps,manager=study?.windowManager;
    if(!manager)return;
    let {display,pane}=manager.focus();
    if(pane==='pfw'){
      const target=[display,'MFD','PPFD','CPFD'].find(id=>manager.panes(id).some(k=>k!=='pfw'));
      if(!target)return;
      display=target;pane=manager.panes(display).find(k=>k!=='pfw');
    }
    const kind=current(s)==='nearest'?'Nearest Map':current(s)==='info'?'Waypoint Info Map':'Procedure Map';
    const slot=pane==='second'?'second':'app',saved={display,pane,slot,kind,previousApp:study.windows[display][slot]||'Map'};
    s.view=saved;maps.set(display+'|'+kind,{s});
    if(!manager.setContent(display,pane,kind)){s.view=null;maps.delete(display+'|'+kind);}
  }
  function paintMap(ctx,w,h,name,display){
    const saved=maps.get(display+'|'+name);
    if(!saved)return false;
    const {s}=saved,f=model().state(),procedure=name==='Procedure Map',d=s.d;
    const chart=procedure&&d.variant!==null?model().trainingChart(s.type,d.airport,d.variant,d.run??0,d.transition??0):null;
    const id=procedure?d.airport:s.waypoint||f.selected,focus=f.points.find(p=>p.id===id);
    ctx.save();try{model().plotInContext(ctx,w,h,'Map',chart,chart?null:focus);}finally{ctx.restore();}
    return true;
  }

  function selectPoint(m,s,id){
    const selected=point(m,id);if(!selected)return;id=selected.id;
    while(['select','find'].includes(current(s))&&s.path.length>1)s.path.pop();
    if(s.purpose==='airport')s.d=draft(m,s.type,id);
    else if(s.purpose==='search'){s.n.nearId=id;s.n.search='Near Waypoint';if(current(s)==='search'){if(s.path.length>1)s.path.pop();else s.path=['nearest'];}}
    else{s.waypoint=id;s.airportTab='Info';model().control('select',{id});}
  }
  function applyNumber(s){
    const value=Number(s.digits),target=current(s);
    if(!Number.isFinite(value)||value<0)throw Error('Valor inválido.');
    if(target==='minimums'){if(!Number.isInteger(value)||value>20000)throw Error('Informe entre 0 e 20.000 FT.');s.d.minimum=value;s.d.mode=s.mode;}
    else if(target==='length'){if(!Number.isInteger(value))return;s.n.length=value;}
    else s.n.weather[s.weatherIndex]=value;
    if(s.path.length>1)s.path.pop();else s.path=[target==='minimums'?'approach':'nearest'];
  }
  function act(key,m) {
    const s=session(m),[action,val]=key.split(':'),go=id=>m.hooks?.figure?.(id);
    const id=s.waypoint||m.flight.selected;
    switch(action){
      case 'form':beginForm(m,s,val,s.contextAirport);break;
      case 'activate':model().control(val);go('5-80');break;
      case 'list':push(s,val);break;
      case 'filter':s.filter=!s.filter;break;
      case 'variant':s.d.variant=+val;s.d.transition=null;if(s.path.length>1)s.path.pop();else s.path=['approach'];push(s,'transitions');break;
      case 'transition':s.d.transition=+val;s.path.pop();break;
      case 'run':s.d.run=+val;s.path.pop();break;
      case 'minimums':s.mode=s.d.mode;s.digits=String(s.d.minimum??'');push(s,'minimums');break;
      case 'digit':if(s.digits.length<5&&(val!=='.'||!s.digits.includes('.')))s.digits+=val;break;
      case 'erase':s.digits=s.digits.slice(0,-1);break;
      case 'mode':s.mode=s.mode==='BARO'?'RA':'BARO';break;
      case 'number-enter':applyNumber(s);break;
      case 'delete-min':s.d.minimum=null;if(s.path.length>1)s.path.pop();else s.path=['approach'];break;
      case 'clear':s.d={...s.d,run:null,variant:null,transition:null,minimum:null};break;
      case 'load':model().control('loadProcedure',{type:s.type,...s.d});go('5-80');break;
      case 'allow-service':
        if(s.type==='Approach'&&current(s)==='procMenu'){
          m.session.allowServiceLevelSelection=!m.session.allowServiceLevelSelection;
          s.path.pop();
        }
        break;
      case 'service':
        if(s.type==='Approach'&&s.d.variant!==null&&m.session.allowServiceLevelSelection)push(s,'service');
        break;
      case 'service-example':
        if(current(s)==='service')m.hooks?.figure?.('5-152',{example:true});
        break;
      case 'menu':push(s,current(s)==='nearest'?'nearestMenu':current(s)==='info'?'infoMenu':'procMenu');break;
      case 'delete-proc':push(s,'delProc');break;
      case 'cancel':back(m);break;
      case 'remove':model().control('removeProcedure',{type:s.type});go('5-80');break;
      case 'near-type':push(s,'nearestType');break;
      case 'type':s.n.type=val;s.waypoint=null;s.path.pop();break;
      case 'search':push(s,'search');break;
      case 'search-tab':s.searchTab=val;break;
      case 'where':if(val==='Near Waypoint'){s.purpose='search';s.query='';push(s,'select');}else{s.n.search=val;if(s.path.length>1)s.path.pop();else s.path=['nearest'];}break;
      case 'weather':s.weatherIndex=+val;s.digits=String(s.n.weather[val]??'');push(s,'weatherValue');break;
      case 'weather-disable':delete s.n.weather[s.weatherIndex];s.path.pop();break;
      case 'length':s.digits=String(s.n.length||'');push(s,'length');break;
      case 'result':s.waypoint=val;model().control('select',{id:val});push(s,'options');break;
      case 'info':s.airportTab='Info';push(s,'info');break;
      case 'airport-tab':s.airportTab=val;break;
      case 'pick':s.purpose=val;s.query='';push(s,'select');break;
      case 'letter':if(s.query.length<(current(s)==='presetName'?16:8))s.query+=val;break;
      case 'erase-id':s.query=s.query.slice(0,-1);break;
      case 'find':push(s,'find');break;
      case 'pick-id':selectPoint(m,s,val);break;
      case 'accept-id':selectPoint(m,s,s.query);break;
      case 'direct':model().control('select',{id});go('5-71');break;
      case 'insert':push(s,'insert');break;
      case 'before':model().control('insert',{id,side:'before',ref:val});go('5-80');break;
      case 'view-proc':
        if(!m.hooks?.example && globalThis.BrSduProcedures && globalThis.BrNav?.airport(id)) {
          globalThis.BrSduProcedures.open(m.hooks,{airport:id,view:'hub'});break;
        }
        s.contextAirport=id;push(s,'hub');break;
      case 'set-runway':{
        const route=activePlan(m).route,role=route[0]===id?'origin':'destination';
        model().control('airportRunway',{role,id,runway:val});go('5-80');break;
      }
      case 'national':globalThis.BrSduProcedures?.open(m.hooks,{airport:s.d.airport,kind:val});break;
      case 'charts':if(globalThis.BrNav&&globalThis.BrNav.airport(id)){globalThis.BrSduProcedures?.open(m.hooks,{airport:id,kind:'IAC'});break;}if(globalThis.NativeCharts?.selectAirport(m.display,id))m.hooks?.open?.('Charts');break;
      case 'frequency':s.frequency=model().frequencies(id)[+val];push(s,'loadFrequency');break;
      case 'tune':globalThis.AvionicsApp.act('frequency',{radio:val.slice(0,4),value:s.frequency.frequency,transfer:val.endsWith('Active')});s.path.pop();break;
      case 'preset':s.query='';push(s,'presetName');break;
      case 'space':if(s.query.length<16)s.query+=' ';break;
      case 'save-preset':globalThis.RadioPad.editPreset('COM1',-1,{name:s.query,frequency:s.frequency.frequency});s.path.pop();break;
      case 'map':showView(m,s);break;
      default:editAction(action,val,m,s,go);break;
    }
  }
  let pan=null;
  globalThis.addEventListener('pointerdown',event=>{
    const map=event.target.closest?.('.gf-offset-map svg');if(!map)return;
    const display=map.parentElement.dataset.offsetSeat,m=globalThis.NativeSDU.read('5-115',{display}),s=session(m);
    pan={id:event.pointerId,map,s,x:event.clientX,y:event.clientY,originX:s.mapX||0,originY:s.mapY||0};
    map.setPointerCapture?.(event.pointerId);
  });
  globalThis.addEventListener('pointermove',event=>{
    if(!pan||event.pointerId!==pan.id)return;
    const {map,s}=pan,size=map.getBoundingClientRect(),scale=Math.min(size.width/340,size.height/145);
    if(!scale)return;
    s.mapX=pan.originX+(event.clientX-pan.x)/scale;s.mapY=pan.originY+(event.clientY-pan.y)/scale;
    map.querySelector('g')?.setAttribute('transform','translate('+s.mapX+' '+s.mapY+')');
  });
  const endPan=event=>{if(pan&&event.pointerId===pan.id){pan=null;globalThis.NativeSDU.refresh();}};
  globalThis.addEventListener('pointerup',endPan);globalThis.addEventListener('pointercancel',endPan);
  const page={title,showBack:m=>{const s=session(m);return s.path.length>1||!['info','nearest'].includes(current(s));},renderContent:content,titleKeys:header,onBack:back,onLeave(m,nextId){
    const s=m.session.guideFMS?.[m.id];if(!s)return;
    if(s.view&&!(m.hooks.pageState&&/^4-/.test(nextId||'')))closeView(s);
    delete m.session.guideFMS[m.id];
  },onAction(key,m,refresh){
    try{act(key,m);}catch(error){m.session.message=String(error.message);}
    refresh();window.dispatchEvent(new CustomEvent('native-input',{detail:{display:m.display}}));
  }};
  const has=id=>Object.hasOwn(start,id);
  function mount(host,id,hooks={}) {
    if(!has(id))return false;
    if(globalThis.BrSduProcedures && !hooks.example && !hooks.sub?.trainingProcedures &&
        ['5-144','5-145','5-150','5-152','5-154'].includes(id))
      return globalThis.BrSduProcedures.mount(host,id,hooks);
    return globalThis.NativeSDU.mountPage(host,id,hooks,page);
  }
  for(const id of Object.keys(start))globalThis.NativeSDU?.registerPage(id,page);
  return {has,paintMap,home:name=>homes[name]||null,title:id=>titles[start[id]]||'',mount,unmount:host=>globalThis.NativeSDU?.unmount(host)};
})();
