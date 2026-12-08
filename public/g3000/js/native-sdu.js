/* Native touch displays. mount(host, figureId, {display, figure, operate, back, compact})
   draws one independent pane. read(id, hooks) returns its current live values. */
globalThis.NativeSDU = (() => {
  'use strict';
  const home = ['U58-1','U60-1','U61-1','U62-1'];
  const groups = ['FMS','Connect','Aircraft Systems','Settings & Tools'];
  const aliases = {...Object.fromEntries(['5-83','5-84','5-85','5-86','5-87','5-88','5-89','5-90','5-91'].map(id=>[id,'5-82'])),'4-81':'4-68','4-89':'4-68','4-93':'4-68','4-99':'4-68','4-102':'4-68','5-3':home[0],'5-70':home[0],'5-76':home[0],'5-142':home[0],'5-164':home[0],'4-19':'4-11','4-109':'4-114','4-116':'4-114','4-112':'4-23','4-113':'4-23','4-118':'4-23','1-38':home[3],'1-32':'1-31','1-33':'1-31','1-34':'1-31','4-4':'4-7','4-10':'4-7','4-24':'4-25','4-42':'4-30','4-51':'4-59','4-62':'4-59','4-60':'4-59'};
  const radioPage = {COM1:'4-6',COM2:'4-8',NAV1:'4-35',NAV2:'4-33',XPDR:'4-59'};
  const pageRadio = Object.fromEntries(Object.entries(radioPage).map(([radio,id]) => [id,radio]));
  const titles = {...Object.fromEntries(home.map(id => [id,'Apps'])),...Object.fromEntries(Object.entries(pageRadio).map(([id,r]) => [id,r==='XPDR'?'Transponder':r+' Standby'])),
    '8-110':'Subscription Services','8-111':'SXM Radio','1-31':'Displays','7-6':'Displays','4-7':'Audio & Radios','4-30':'Audio & Radios','8-32':'Apps','8-53':'Apps','4-66':'Apps','4-25':'Audio & Radios','4-52':'Audio & Radios Menu','4-63':'Flight ID','4-23':'Audio & Radios Menu','4-114':'Audio & Radios','4-117':'Audio Clicks','4-115':'Entertainment Mute Settings','4-11':'Find COM Frequency','4-34':'Find NAV Frequency','4-53':'XPDR Mode','4-67':'CPDLC','4-68':'CPDLC','4-69':'ATC Datalink Status','4-70':'ATC Datalink Status','4-75':'ATC Datalink Status','4-76':'ATC Datalink Status','4-77':'ATC Datalink Status','4-105':'ATC Datalink Menu','4-106':'ATC Datalink Menu','4-107':'ATC Datalink Menu',
    '5-112':'Heading Leg','5-71':'Direct To','5-82':'Insert Waypoint or Route','5-98':'Active Flight Plan','5-80':'Modified Flight Plan','5-93':'Waypoint Options','5-95':'Flight Plans','5-77':'Stored Flight Plans'};
  const apps = [
    [['Direct To','5-71'],['PROC','5-154'],['Inhibits','@Inhibits'],['Flight Plan','5-98'],['PERF VNAV','5-184'],['Waypoint Info','5-47'],['Nearest','5-55'],['User WPTs','5-60'],['Fixes','5-69'],['POS Sensors','5-217'],['Initialization','1-58']],
    [['CPDLC','4-67'],['ACARS','8-58'],['Phone','8-40'],['Text','8-54'],['POS Reports','@Position Reports'],['Contacts','8-39'],['SXM Radio','8-111'],['Connections','8-43'],['Pair Device','@Connectivity']],
    [['Tests','@System Tests'],['Maintenance','@Maintenance'],['Summary','@Aircraft Systems']],
    [['Alert Settings','@Alert Settings'],['Timers & MSG','1-41'],['System Setup','1-46'],['Brightness','1-49'],['Trip Statistics','1-50'],['Crew Profiles','1-54'],['Databases','1-55'],['Subscriptions','8-110'],['Touchscreen','@Touchscreen'],['Mark Event','@Event Marker'],['Avionics Info','1-57']]
  ];
  const connectVariants={'8-32':[2,3,4,5,6,7,8],'8-53':[2,3,4,5,6,7,8],'4-66':[0,1,2,3,4,5,6,7,8],'U60-1':[0,1,2,4,5,6,7,8]};
  // Pilot’s Guide, figures 1-8 and 5-4. The center key follows the initialization state.
  function footer(m){
    const init=globalThis.PrimePages?.state?.init?.status;
    const phase=!init||init==='Pendente'?['Initialization','1-58']:['PERF VNAV','5-184'];
    const keys=[['Flight Plan','5-98'],['PROC','5-154'],phase,['Window Manager','1-31'],['Apps',home[0]]];
    const active=m.hooks.footerActive||(
      home.includes(m.id)||connectVariants[m.id]?'Apps':
      ['1-31','7-6'].includes(m.id)?'Window Manager':
      ['5-98','5-80'].includes(m.id)?'Flight Plan':m.id===phase[1]?phase[0]:null);
    return '<nav class="ns-bottom" aria-label="SDU navigation">'+keys.map(([name,id])=>{
      const command='footer:'+name+':'+id;
      return btn(command,name,icon(name)+'<span>'+esc(name)+'</span>','ns-footer',name===active);
    }).join('')+'</nav>';
  }
  // Line-art symbols sit inside semantic, independently operable controls.
  const paths = {
    'Direct To':['M5 5h5c6 0 8 3 8 7s-3 7-8 7H5v-4','M3 12h19m-4-4 4 4-4 4'],
    'PROC':['M3 20 8 9l4-6h5a5 5 0 0 1 0 10H9','M3 20h4m-4 2h2'],
    'Inhibits':['M20 5a10 10 0 1 0 1 11M5 20 20 4','M8 14h7M12 6v5'],
    'Flight Plan':['M2 20l16-15M3 15l5 1 1 5M13 2l3 5 5 2','m15 6 5-3-2 5'],
    'PERF VNAV':['M2 5l7 2 9-1 3 2-11 1L6 7H2','M2 20h5l3-5h5l4 5h3'],
    'Waypoint Info':['m10 2 8 8-8 8-8-8Zm8 10 5 7-5-2-5 2Zm-1 7v3'],
    'Nearest':['m2 20 6-2 2-5 2 2-2 4-5 3M14 4l2-3 2 3-2 3Zm4 10 2-3 2 3-2 3Z'],
    'User WPTs':['M12 22s-7-8-7-13a7 7 0 0 1 14 0c0 5-7 13-7 13Zm-2-13a2 2 0 1 0 4 0 2 2 0 1 0-4 0'],
    'Fixes':['M12 13a5 5 0 1 1-10 0 5 5 0 0 1 10 0m0-1 6-7m-3-1 3 1 3-2m-5 1 4 4'],
    'POS Sensors':['m4 7 5-5 4 4-5 5Zm7 6 5-5 4 4-5 5ZM6 12l6 6m-8 0a5 5 0 0 0 5 5m10-6 3 5h-6Z'],
    'Initialization':['M2 12a10 10 0 0 1 18-5M22 12a10 10 0 0 1-18 5','m6 11 4 4L20 5'],
    'Apps':['M2 2h4v4H2Zm8 0h4v4h-4Zm8 0h4v4h-4ZM2 10h4v4H2Zm8 0h4v4h-4Zm8 0h4v4h-4ZM2 18h4v4H2Zm8 0h4v4h-4Zm8 0h4v4h-4Z'],
    'Window Manager':['M2 3h20v18H2Zm7 0v18m6-18v18'],
    'Phone':['m4 3 4-1 2 5-3 2c2 4 3 5 8 8l2-3 5 2-1 4c-1 5-22-8-17-17Z'],
    'Text':['M2 4h20v13h-9l-6 4v-4H2Zm4 4h12M6 12h8'],
    'Contacts':['M4 3h16v18H4Zm8 4a2 2 0 1 0 .1 0M7 17c1-5 9-5 10 0'],
    'Connections':['m3 16 5-5m-1 7 4-4m2-4 4-4m0 7 4-4M8 14l4 3 4-4-4-4Z'],
    'Pair Device':['M5 2h10v20H5Z M8 18h4m5-14a7 7 0 0 1 4 8m-5-5a4 4 0 0 1 2 4'],
    'CPDLC':['m2 5 10 7L22 5M2 4h20v15H2Zm13 14h6'],
    'ACARS':['M2 4h20v15H2Zm2 2 8 6 8-6m-4 14h6'],
    'POS Reports':['M7 13s-4-5-4-8a4 4 0 0 1 8 0c0 3-4 8-4 8Zm5-5h9v13H5v-5'],
    'SXM Radio':['M4 8a10 10 0 0 1 16 0M7 11a7 7 0 0 1 10 0m-7 3a3 3 0 0 1 4 0m-2 3-3 5h6Z'],
    'Tests':['M7 3h11v19H4V3Zm2 5 2 2 4-5m-7 10 2 2 5-6'],
    'Maintenance':['M18 1a5 5 0 0 0-6 7L3 17a3 3 0 1 0 4 4l9-10a5 5 0 0 0 6-6l-4 3-3-3Z'],
    'Summary':['M4 2h16v20H4Zm3 5h10M7 11h10M7 15h7'],
    'Alert Settings':['M2 20 12 3l10 17Zm10-11v5m0 2v1'],
    'Timers & MSG':['M12 5a8 8 0 1 1-.1 0M9 2h6m-3 4v6l4 2'],
    'System Setup':['M3 6h18M3 12h18M3 18h18M7 3v6m8 0v6M9 15v6'],
    'Brightness':['M12 7a5 5 0 1 1-.1 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2'],
    'Trip Statistics':['M3 2v19h19M7 18v-5m5 5V9m5 9V4'],
    'Crew Profiles':['M12 2a4 4 0 1 0 .1 0M3 21v-3c0-7 18-7 18 0v3Z'],
    'Databases':['M3 5c0-4 18-4 18 0s-18 4-18 0Zm0 0v13c0 5 18 5 18 0V5M3 11c0 4 18 4 18 0'],
    'Subscriptions':['M4 2h13l3 3v17H4Zm3 5h7m-7 4h10m-9 5 2 2 5-5'],
    'Touchscreen':['M2 2h20v15h-5m-10 0H2Zm9 19-4-6c-1-2 0-3 2-2l2 1V8c0-2 3-2 3 0v5l5 1v7'],
    'Mark Event':['M5 22V3c5-4 9 4 15 0v11c-5 3-10-4-15 0'],
    'Avionics Info':['M12 2a10 10 0 1 1-.1 0m.1 6v1m0 3v6']
  };
  const esc = s => String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const canonical = id => aliases[id] || id;
  const pages=new Map();
  const has = id => pages.has(canonical(id)) || Object.hasOwn(titles,canonical(id));
  function title(id) {
    const key=canonical(id),name=pages.get(key)?.title;
    return typeof name==='string'?name:titles[key]||'';
  }
  function registerPage(id,page) {
    if(!page||typeof page.renderContent!=='function')throw Error('A display page must provide renderContent.');
    pages.set(canonical(id),page);
  }
  function mountPage(host,id,hooks,page) {
    registerPage(id,page);
    return mount(host,id,hooks);
  }
  const registers = new Map();
  const views = new Map();
  function session(display) {
    if (!registers.has(display)) registers.set(display,{findRadio:'COM1',filter:'Recent',resultList:false,anchors:{},courses:{},abeam:{},courseEntry:null,headingId:null,headingDigits:'',headingFresh:true,slot:null,message:''});
    return registers.get(display);
  }
  function read(id,hooks={}) {
    const display=hooks.display || 'SDU1';
    return {id:canonical(id),hooks,display,seat:['SDU2','CPFD'].includes(display)?'copilot':'pilot',av:globalThis.AvionicsApp?.state || {},flight:globalThis.FlightSuite?.state?.() || {route:[],points:[]},session:session(display)};
  }
  function icon(label) {
    const official=globalThis.ManualSymbols?.markup(label);
    if(official)return official;
    const lines=paths[label];
    if(!lines)return '';
    return '<svg class="ns-icon" viewBox="0 0 24 24" aria-hidden="true">'+lines.map((d,i)=>'<path class="ns-stroke-'+i+'" d="'+d+'"/>').join('')+'</svg>';
  }
  const cap = str => '<small>'+esc(str)+'</small>';
  const val = (str,cls='') => '<strong class="'+cls+'">'+esc(str)+'</strong>';
  function btn(cmd,label,body=esc(label),style='',pressed) {
    return '<button type="button" class="ns-key '+style+'" data-ns="'+esc(cmd)+'"'+(label==='Back'?' data-sdu-back=""':'')+' aria-label="'+esc(label)+'" title="'+esc(label)+'"'+(pressed===undefined?'':' aria-pressed="'+!!pressed+'"')+'>'+keyFace(body)+'</button>';
  }
  function keyFace(body) {
    const symbol = {'↶':'Back','⌫':'Backspace','☰':'Menu'}[body];
    if (symbol) return icon(symbol);
    if (body === val('↵ Enter')) return '<span class="ns-enter-legend">Enter'+icon('Enter arrow')+'</span>';
    return body;
  }
  const dest = name => name.startsWith('@') ? 'open:'+name.slice(1) : 'go:'+name;
  const navbtn = (item,style='',current=false) => btn(dest(item[1]),item[0],icon(item[0])+'<span>'+esc(item[0])+'</span>',style,current);
  const figures = (id,hooks) => globalThis.FigureSDU?.readouts?.(id,hooks)?.map(row=>row[0])||[];
  function stationLabel(m,r,freq) {
    if(!freq)return '';
    if(r.startsWith('NAV'))return (globalThis.RadioNav?.catalog?.()||[]).find(n=>Number(n.frequency)===Number(freq))?.ident||'';
    for(const {p,rows} of airportRows(m)){
      const match=rows.find(row=>Number(row.frequency)===Number(freq));
      if(match)return p.id+' '+match.name;
    }
    return '';
  }
  const xpdrSettings={active:'XPDR1',adsb:true};
  const flightId=()=>globalThis.ExtraApps?.state?.flight==='STUDY01'?'':globalThis.ExtraApps?.state?.flight||'';
  const modeLabel=mode=>({ON:'On',STBY:'Standby'}[mode]||mode||'');
  function cns(v,m) {
    const a=m.av, audio=a.audio?.[m.seat]||{},other=audio.mic==='COM2'?'COM1':'COM2';
    const pair = r => {
      const data = a[r.toLowerCase()] || {};
      const volume = Math.max(0,Math.min(100,Number(audio.levels?.[r] ?? audio.volume ?? 100)));
      const volumeMeter = '<span class="ns-vol-wedge" style="--vol:'+volume+'%" aria-hidden="true"></span>';
      const station = active => '<small class="ns-station">'+esc(stationLabel(m,r,active)||'')+'</small>';
      return '<div class="ns-pair ns-radio-pair">'+
        btn('do:swap:'+r,r+' active, transfer','<small class="ns-frequency-head">'+r+volumeMeter+'</small>'+
          val(data.active||'–––.–––',audio.mic===r?'ns-active':'')+station(data.active),'ns-frequency')+
        btn('go:'+radioPage[r],r+' Standby',cap('STBY')+val(data.standby||'–––.–––','ns-cyan')+
          station(data.standby),'ns-frequency'+(m.id===radioPage[r]?' ns-tuned':''))+'</div>';
    };
    const badge = r => '<span class="ns-com-badge ns-'+r.toLowerCase()+'"><svg aria-hidden="true" viewBox="0 0 52 17" preserveAspectRatio="none"><path d="'+
      (r==='COM1'?'M9 1H51V16H9L1 8.5Z':'M1 1H43L51 8.5 43 16H1Z')+'"/></svg><b>'+esc(r)+'</b></span>';
    const indicators=[audio.mic||'COM1',...(audio.monitor?[other]:[])].sort();
    const audioSelected=audioIds.includes(m.id);
    return '<div class="ns-cns" aria-label="Communication, navigation and surveillance"><div class="ns-pair">'+
      btn('go:4-7','Audio & Radios','Audio &amp;<br>Radios','ns-tiny'+(audioSelected?' ns-tuned':''))+
      btn(globalThis.GuideTimers?'system-messages':'open:Messages','Messages',icon('Activity messages')+cap('Messages'),'ns-tiny ns-msg'+(globalThis.PrimePages?.state?.messages?.some(x=>!x.ack)?' ns-unread':''))+'</div>'+pair('COM1')+
      '<div class="ns-pair">'+btn('do:mic:'+other,'Microphone · select '+other,cap('MIC')+badge(audio.mic||'COM1'),'ns-mic')+
      btn('do:monitor:'+other,'Monitor '+other,cap('MON')+indicators.map(badge).join(''),'ns-mic')+'</div>'+pair('COM2')+
      '<div class="ns-pair">'+btn('do:ident','XPDR IDENT',cap(xpdrSettings.active)+val('IDENT',a.ident?'ns-ident-active':''),'ns-xpdr')+
      btn('go:4-59','Transponder code',cap(modeLabel(a.xpdrMode||'ALT'))+val(a.xpdrCode||'––––','ns-cyan')+cap(flightId()),'ns-xpdr'+(m.id==='4-59'?' ns-tuned':''))+'</div></div>';
  }
  const windowApps=[
    ['Map','Map'],['Traffic','Traffic'],['Radar','Weather Radar'],['Lightning','Lightning'],
    ['Flight Plan','Flight Plan'],['Audio','Audio'],['Charts','Charts'],['Systems','Aircraft Systems'],
    ['Video','Video']
  ];
  const pfdWindowPages={'Speed Bugs':'2-5','Timers':'1-41','Minimums':'2-52','Bearing Pointers':'2-29','HSI Settings':'6-144','Sensors':'1-28','PFD Settings':'7-7'};
  function windowManagerPage(m) {
    const {windows,windowManager}=globalThis.StudyApps;
    const focus=windowManager.focus();
    const displays=['PPFD','MFD','CPFD'].map(display=>{
      const panes=windowManager.panes(display);
      const config=windows[display],chosen=focus.display===display;
      const cells=panes.map(pane=>{
        const name=pane==='pfw'?'PFW':'MFW';
        const position=panes.includes('second')?(pane==='second'?'right ':'left '):'';
        const current=pane==='second'?config.second:config.app;
        return btn('wm-select:'+display+':'+pane,display+' '+position+name,
          '<span class="ns-pane-outline" aria-hidden="true"></span>','ns-window-pane',chosen&&pane===focus.pane);
      }).join('');
      const forced=windowManager.reversionCause?.()||globalThis.ScenarioApp?.state?.failedDisplay;
      const fixedLayout=['PPFD','CPFD','MFD'].includes(forced)||display!=='MFD'&&config.eisMode;
      const splitKey=chosen&&panes.length&&!fixedLayout?btn('wm-split:'+display,
        display+' '+(config.split?'Full':'Split'),'<span aria-hidden="true">⤢</span>','ns-window-split'):'';
      return '<div class="ns-pdu-selector">'+cap(display)+'<div class="ns-window-panes">'+cells+'</div>'+splitKey+'</div>';
    }).join('');
    const config=windows[focus.display];
    const bearing=m.session.bearingMenu;
    if(bearing?.display===focus.display&&focus.pane==='pfw'){
      const pfd=m.av.pfds[focus.display==='CPFD'?'copilot':'pilot'];
      return '<div class="ns-window-manager">'+
        '<div class="ns-actionrow">'+['brg1','brg2'].map((key,i)=>btn('wm-bearing-bank:'+key,'Nav Info '+(i+1),cap('Nav Info '+(i+1))+val(pfd[key]),'',bearing.bank===key)).join('')+
        '</div><div class="ns-window-options">'+['OFF','NAV1','NAV2','FMS','ADF'].map(source=>btn('wm-bearing-source:'+source,source,esc(source),'',pfd[bearing.bank]===source)).join('')+'</div></div>';
    }
    if(bearing)delete m.session.bearingMenu;
    let options='';
    if(focus.pane==='pfw'){
      const seat=focus.display==='CPFD'?'copilot':'pilot';
      options=btn('wm-cdi','CDI · NAV Source',cap('NAV Source')+val(m.av.pfds?.[seat]?.cdi||'FMS','ns-cyan'),'ns-wm-double')+
        btn('wm-susp','SUSP',val('SUSP'),'ns-wm-double',!!m.flight.suspended)+
        Object.keys(pfdWindowPages).map(label=>{
          const isMin=label==='Minimums',value=m.av.minimums||{};
          const body=isMin?cap(label)+val(value.mode==='OFF'?'Off':value.mode||'Off','ns-cyan')+cap(value.mode==='OFF'?'– – – – FT':value.value+' FT'):icon(label)+cap(label);
          return btn('wm-pfd:'+label,label,body,['Speed Bugs','Timers'].includes(label)?'ns-wm-icon':'ns-wm-icon ns-wm-double');
        }).join('');
    }else if(focus.pane){
      const app=config[focus.pane==='second'?'second':'app'];
      options=windowApps.map(([label,appName])=>btn('wm-app:'+appName,label,icon(label)+cap(label),'ns-window-tile',appName===app)).join('');
    }
    return '<div class="ns-window-manager"><div class="ns-display-row">'+displays+'</div><div class="ns-window-options'+(focus.pane==='pfw'?' ns-wm-pfw':'')+'">'+options+'</div></div>';
  }
  function homePage(index,m) {
    const targets=index===1?(connectVariants[m.id]||connectVariants[m.session.connectView]||connectVariants['U60-1']).map(i=>apps[1][i]):[...apps[index]];
    // The checklist database enables the SDU launch path described on p. 791.
    if(index===0&&!m.hooks.example&&globalThis.ExtraApps?.panel?.printedLists?.Normal?.length)targets.push(['Checklists','8-121']);
    return '<div class="ns-apps"><nav class="ns-side" aria-label="App categories">'+groups.map((g,i)=>btn('apps-tab:'+(i===1?(m.session.connectView||home[i]):home[i]),g,esc(g),'ns-tab',i===index)).join('')+'</nav><div class="ns-tilebox"><div class="ns-tiles">'+targets.map(it=>navbtn(it,'ns-tile')).join('')+'</div></div></div>';
  }
  const numeric = (target,transponder=false,command='do:digit:'+target+':',hasDot=!transponder) => '<div class="ns-numbers">'+['1','2','3','4','5','6','7','8','9','','0',hasDot?'.':''].map(x=>transponder&&['8','9'].includes(x)?'<button class="ns-key ns-digit" type="button" disabled>'+x+'</button>':x?btn(command+x,x,esc(x),'ns-digit'):'<i></i>').join('')+'</div>';
  function radioStore() {if(globalThis.RadioPad?.settings)return globalThis.RadioPad.settings;try{return JSON.parse(localStorage.getItem('pc12.radio.find.v1'))||{};}catch{return {};}}
  function airportRows(m) {
    return (m.flight.points||[]).filter(p=>globalThis.FlightSuite?.frequencies(p.id)?.length).map(p=>({p,rows:globalThis.FlightSuite.frequencies(p.id),d:Math.hypot(p.x-m.flight.position.x,p.y-m.flight.position.y)})).sort((a,b)=>a.d-b.d);
  }
  function navCatalog(m) {
    const pos=m.flight.position||{x:0,y:0};
    return (globalThis.RadioNav?.catalog?.()||[]).map(n=>({label:n.ident,airport:n.airport,value:n.frequency,distance:Math.hypot(n.x-pos.x,n.y-pos.y)})).sort((a,b)=>a.distance-b.distance);
  }
  function presets(r,m) {
    if(r.startsWith('NAV')) return navCatalog(m).slice(0,3);
    return airportRows(m).flatMap(({p,rows})=>rows.filter(n=>Number(n.frequency)>=118).map(n=>({label:p.id+' '+n.name,value:n.frequency}))).slice(0,3);
  }
  function draft(r,v) {
    const vals=figures(radioPage[r],v.hooks);
    return globalThis.FigureSDU?.fields?.(radioPage[r],v.hooks)?.find(([key])=>key==='draft:'+r)?.[1]??(r==='XPDR'?vals[0]:vals.at(-1));
  }
  function radio(v,m,r) {
    const xp=r==='XPDR',a=m.av;
    const buffer=draft(r,v)||'—';
    const tuning = globalThis.FigureSDU?.tuningBuffer?.(r,v.hooks);
    const readout = '<strong class="ns-draft"><span class="'+(tuning===undefined?'ns-replace-value':'ns-edit-value')+'">'+esc(buffer)+'</span></strong>';
    const right= xp
      ? btn('xpdr-active','Active transponder',cap('Active')+val(xpdrSettings.active,'ns-cyan'))+btn('go:4-53','XPDR Mode',cap('Mode')+val(a.xpdrMode,'ns-cyan'))+
        btn('go:4-63','Flight ID',cap('Flight ID')+val(flightId(),'ns-cyan'),'ns-wide')+btn('xpdr-ident','IDENT',val('IDENT',a.ident?'ns-ident-active':''))+btn('do:apply:XPDR:enter','Enter',val('↵ Enter'),'ns-enter')
      : btn('find:'+r,'Find frequency',icon('Find')+cap('Find'))+(r.startsWith('COM')?btn('audio-vol:'+r,'Volume / SQ',cap('Volume')+val('SQ')):r==='NAV2'?btn('dme-mode:DME1B','DME1B Mode',cap('DME1B')+val(globalThis.NavAux?.state?.DME1B?.mode||'NAV2','ns-cyan')):'')+btn('do:apply:'+r+':transfer','Transfer',icon('Transfer')+cap('Transfer'))+btn('do:apply:'+r+':enter','Enter',val('↵ Enter'),'ns-enter');
    return '<div class="ns-radio'+(xp?' ns-xpdr-page':'')+'">'+(xp?'<div class="ns-quick">'+btn('vfr','VFR preset',cap('VFR')+val(radioStore().vfr||'1200'))+'</div>':'')+'<div class="ns-entry">'+'<div class="ns-form-value">'+readout+cap(xp?'':stationLabel(m,r,buffer))+'</div>'+btn('do:erase:'+r,'Backspace','⌫','ns-erase')+'</div>'+(xp?'':'<div class="ns-presets">'+presets(r,m).map(p=>btn('do:choose:'+r+':'+p.value,p.label+' '+p.value,cap(p.label)+val(p.value))).join('')+'</div>')+'<div class="ns-tuning">'+numeric(r,xp,'do:digit:'+r+':',r.startsWith('COM'))+'<div class="ns-pad-actions">'+right+'</div></div></div>';
  }
  function findRadio(m) {
    const s=m.session,r=s.findRadio,band=r.slice(0,3),store=radioStore(),navBand=band==='NAV';
    const groups=['Recent','Nearest','Destination','Flight Plan','Presets'];
    const editor=s.presetEditor,field=s.presetField;
    if(editor){
      if(field){
        const raw=editor.input||'';
        const entry='<div class="ns-entry"><div class="ns-form-value">'+val(raw||' ','ns-draft')+'</div>'+btn('preset-key:erase','Backspace','⌫','ns-erase')+'</div>';
        const enter=btn('preset-key:enter','Enter',val('↵ Enter'),'ns-enter');
        if(field==='frequency')return '<div class="ns-radio">'+entry+'<div class="ns-tuning">'+numeric(r,false,'preset-key:',!navBand)+'<div class="ns-pad-actions">'+enter+'</div></div></div>';
        return '<div class="ns-alpha">'+entry+'<div class="ns-qwerty">'+['1234567890','QWERTYUIOP','ASDFGHJKL','ZXCVBNM'].map(row=>'<div>'+[...row].map(c=>btn('preset-key:'+c,c)).join('')+'</div>').join('')+'</div><div class="ns-end">'+enter+'</div></div>';
      }
      const fresh=editor.index<0;
      return '<div class="ns-stack ns-preset-editor">'+btn('preset-field:name','Preset Name',cap('Preset Name')+val(editor.name||'––––','ns-cyan'))+btn('preset-field:frequency','Preset Frequency',cap('Preset Frequency')+val(editor.frequency||'–––.–––','ns-cyan'))+
        '<div class="ns-actionrow">'+btn(fresh?'preset-close':'preset-delete',fresh?'Cancel':'Delete Preset')+btn('preset-save',fresh?'Create Preset':'Save Preset')+'</div></div>';
    }
    let entries;
    if(s.filter==='Recent') entries=(store.recent?.[band]||[]).map(value=>({label:stationLabel(m,r,value),value}));
    else if(s.filter==='Presets') entries=(store.presets?.[band]||[]).map(o=>({label:o.name||r,value:o.value||o.frequency}));
    else if(navBand) entries=navCatalog(m).filter(n=>s.filter==='Nearest'||(s.filter==='Destination'?m.flight.route.slice(-1):m.flight.route).includes(n.airport));
    else {
      const candidates=airportRows(m).filter(({p})=>s.filter==='Nearest'||(s.filter==='Destination'?m.flight.route.slice(-1):m.flight.route).includes(p.id));
      entries=candidates.flatMap(({p,rows})=>rows.filter(n=>+n.frequency>=118).map(n=>({label:p.id+' '+n.name,value:n.frequency})));
    }
    const presetControls=s.filter==='Presets';
    const controls=presetControls?'<div class="ns-preset-row">'+btn('preset-new','Create Preset')+btn('reorder','Reorder',esc('Reorder'),'',!!s.reorder)+'</div>':'';
    const rows=entries.map((e,i)=>{
      const item=btn(presetControls&&s.reorder?'preset-move:'+i:'preset:'+r+':'+e.value,e.label+' '+e.value,esc(e.label)+val(e.value),'ns-listkey');
      return presetControls?'<div class="ns-preset-row">'+item+btn(s.reorder?'preset-move:'+i:'preset-edit:'+i,s.reorder?'Move '+e.label:'Edit '+e.label,esc(s.reorder?'↕':'Edit'))+'</div>':item;
    }).join('');
    return '<div class="ns-find"><div class="ns-side">'+groups.map(g=>btn('filter:'+g,g,esc(g),'ns-tab',g===s.filter)).join('')+'</div><div class="ns-list">'+controls+rows+'</div></div>';
  }
  const audioIds=['4-7','4-25','4-30','4-114'];
  const audioSeat=m=>m.session.audioSeat||m.seat;
  const audioFor=m=>m.av.audio?.[audioSeat(m)]||{};
  const level=(m,r)=>audioFor(m).levels?.[r]??audioFor(m).volume??100;
  function slider(m,r) {
    const value=globalThis.NavAux?.state?.[r]?.volume??level(m,r);
    return '<label class="ns-level"><small>Volume <b>'+value+'%</b></small><input aria-label="'+esc(r)+' Volume" type="range" min="0" max="100" value="'+value+'" style="--vol:'+value+'%" data-ns-change="level:'+r+'"></label>';
  }
  const lamps=(cmd,label,on)=>btn(cmd,label,esc(label)+'<i class="ns-lamp"></i>','ns-audio-key',on);
  function audioPage(v,m) {
    const a=m.av,seat=audioFor(m),com=m.id!=='4-30',aux=m.id==='4-114';
    const tabs=[['COM','4-7'],['NAV','4-30'],['AUX','4-114'],['Intercom','4-108']];
    const tab=aux?'AUX':com?'COM':'NAV';
    let rows='';
    if(aux){
      rows=lamps('audio-flag:speaker','Cockpit Speaker',!!seat.speaker)+
        ['Bluetooth 1','Bluetooth 2','Clicks'].map(r=>'<div class="ns-aux-row">'+lamps('audio-flag:'+r,r,!!seat[r])+slider(m,r)+'</div>').join('');
    }else for(const r of com?['COM1','COM2']:['NAV1','NAV2']){
      const data=a[r.toLowerCase()]||{},mon=com?seat.mic===r||seat.monitor:seat[r.toLowerCase()];
      const keys=lamps('audio-do:'+(com?'monitor:'+r:'navmon:'+r.toLowerCase()),r,!!mon)+
        (com?lamps('audio-do:mic:'+r,'MIC',seat.mic===r)+lamps('audio-sq:'+r,'SQ',!!seat.sqDisabled?.[r]):lamps('audio-id:'+r,'ID',!!seat.ident?.[r]));
      rows+='<div class="ns-audio-channel"><div class="ns-audio-adjust"><div class="ns-audio-keys">'+keys+'</div>'+slider(m,r)+'</div><div class="ns-audio-freq">'+
        btn('do:swap:'+r,r+' active transfer',cap('ACTV')+val(data.active,com&&seat.mic===r?'ns-active':'')+cap(stationLabel(m,r,data.active)))+
        btn('go:'+radioPage[r],r+' standby tune',cap('STBY')+val(data.standby,'ns-cyan')+cap(stationLabel(m,r,data.standby)))+'</div></div>';
    }
    if(!com&&!aux){
      const ns=globalThis.NavAux?.state;
      for(const r of ['DME1A','DME1B'])if(ns?.[r]){
        const d=ns[r];rows+='<div class="ns-audio-channel"><div class="ns-audio-adjust"><div class="ns-audio-keys">'+lamps('aux-monitor:'+r,r,d.monitor)+btn('dme-mode:'+r,r+' Mode',cap('Mode')+val(d.mode,'ns-cyan'))+'</div>'+slider(m,r)+'</div><div class="ns-static-frequency">'+cap('ACTV')+val(d.frequency)+'</div></div>';
      }
      if(ns?.adf)rows+='<div class="ns-audio-channel"><div class="ns-audio-adjust"><div class="ns-audio-keys">'+lamps('aux-monitor:adf','ADF',ns.adf.monitor)+btn('go:4-48','ADF Mode',cap('Mode')+val(ns.adf.mode,'ns-cyan'))+'</div>'+slider(m,'adf')+'</div><div class="ns-audio-freq">'+btn('aux-swap','ADF active transfer',cap('ACTV')+val(ns.adf.active))+btn('go:4-45','ADF Standby',cap('STBY')+val(ns.adf.standby,'ns-cyan'))+'</div></div>';
    }
    return '<div class="ns-audio"><div class="ns-tabs">'+tabs.map(([label,g])=>btn(dest(g),label,esc(label),'',tab===label)).join('')+'</div><div class="ns-channel-list">'+rows+'</div></div>';
  }
  function audioMenu(m) {
    const s=m.session,audio=audioFor(m);
    if(s.audioSub==='spacing')return '<div class="ns-stack ns-modes">'+['25','8.33'].map(v=>btn('spacing:'+v,v+' kHz',esc(v==='25'?'25.0kHz':'8.33kHz'),'',m.av.spacing===v)).join('')+'</div>';
    return '<div class="ns-stack ns-modes">'+btn('go:4-117','Audio Clicks',cap('Audio Clicks')+val(audio.clickMode||'On (All)','ns-cyan'))+
      btn('open-spacing','COM Channel Spacing',cap('COM Channel Spacing')+val((m.av.spacing==='25'?'25.0':m.av.spacing)+'kHz','ns-cyan'))+
      lamps('audio-flag:freqTone','COM Freq Changed Tone',!!audio.freqTone)+lamps('audio-flag:spatial','3D Audio',!!audio.spatial)+btn('go:4-115','Entertainment Mute Settings')+lamps('audio-flag:appVolume','Garmin Pilot App Volume Control',!!audio.appVolume)+'</div>';
  }
  function xpdrMenu(m) {
    if(m.session.editVfr)return '<div class="ns-radio"><div class="ns-entry">'+val(m.session.editVfr.value.padEnd(4,'_'),'ns-draft')+btn('vfr-edit:erase','Backspace','⌫')+'</div><div class="ns-tuning">'+numeric('vfr',true,'vfr-edit:')+'<div class="ns-pad-actions">'+btn('vfr-edit:enter','Enter',val('↵ Enter'),'ns-enter')+'</div></div></div>';
    return '<div class="ns-stack ns-modes">'+lamps('adsb','ADS-B TX',xpdrSettings.adsb)+btn('vfr-edit:open','Transponder VFR Preset',cap('Transponder VFR Preset')+val(radioStore().vfr||'1200','ns-cyan'))+'</div>';
  }
  function flightIdPage(m) {
    const s=m.session,letters=globalThis.PrimePages?.state?.setup?.keyboard==='Alphabetical'?['ABCDEFGHIJ','KLMNOPQRST','UVWXYZ']:['QWERTYUIOP','ASDFGHJKL','ZXCVBNM'];
    return '<div class="ns-alpha"><div class="ns-entry">'+btn('flight-id:find','Find','⌕<small>Find</small>','ns-search')+'<div class="ns-query">'+val(s.flightText??flightId(),'ns-draft')+'</div>'+btn('flight-id:erase','Backspace','⌫','ns-erase')+'</div><div class="ns-qwerty">'+['1234567890',...letters].map(row=>'<div>'+[...row].map(c=>btn('flight-id:'+c,c)).join('')+'</div>').join('')+'</div><div class="ns-end">'+btn('flight-id:enter','Enter',val('↵ Enter'),'ns-enter')+'</div></div>';
  }
  const cpPages=['4-67','4-68','4-69','4-70','4-75','4-76','4-77','4-105','4-106','4-107'];
  const cpInboxIds=['4-67','4-68','4-105','4-106','4-107'];
  function cpDisplay(m){
    const model=globalThis.ExtraApps?.state||{},read=key=>globalThis.FigureComms.read(key,m.hooks),status=read('cpStatus'),connected=model.cp==='ready',waiting=model.cp==='waiting',d=model.panelComms||{};
    const available=v=>v&&v!=='—'&&v!=='ZZZZ'&&v!=='STUDY01'?v:'– – – –';
    if(!cpInboxIds.includes(m.id)){
      const active=connected||waiting,atn=d.network==='ATN'||['4-70','4-75'].includes(m.id);
      const field=(command,label,value)=>active?'<div class="ns-cp-field">'+cap(label)+val(value)+'</div>':btn(command,label,cap(label)+val(value,'ns-cyan'));
      return '<div class="ns-cp-status"><small>Status '+val(status,connected?'ns-active':'')+'</small><small>Current Facility '+esc(connected?available(model.facility):'– – – –')+'</small><small>Next Facility – – – –</small><div class="ns-cp-pair">'+
        field('cp:edit|flight','Flight ID',available(read('flight')))+field('cp:facilityEdit','Facility',available(read('facility'))+(model.facility&&model.facility!=='ZZZZ'?' - '+d.network:''))+'</div><div class="ns-cp-airports">'+field('cp:edit|dep','Filed DEP Airport',available(read('dep')))+field('cp:edit|dest','Destination',available(read('dest')))+(atn?field('cp:editTime','Filed DEP Time',read('depTime')):'')+'</div>'+
        btn('cp:'+(active?'disconnect':'logon'),connected?'Logoff':waiting?'Cancel':'Send Logon',esc(connected?'Logoff':waiting?'Cancel':'Send Logon'),'ns-enter')+'</div>';
    }
    const threads=d.threads||[];
    const messageList=threads.map((row,i)=>btn('cp:thread|'+i,row.status+' '+row.body,cap(row.status)+val(row.body),'ns-thread')).join('');
    const base='<div class="ns-cp-home"><div class="ns-cp-summary"><span>'+cap('CPDLC')+val(status,connected?'ns-active':'')+'</span>'+btn('cp:cpDetails',read('connectButton'))+'</div><div class="ns-cp-divider">Messages</div><div class="ns-cp-threads">'+(messageList||'<small>No items to display</small>')+'</div>'+(connected?btn('cp:create','Create Message'):'')+'</div>';
    if(!['4-105','4-106','4-107'].includes(m.id))return base;
    const menu='<div class="ns-cp-shade"></div><div class="ns-cp-menu" role="dialog" aria-label="ATC Datalink Menu"><div class="ns-cp-menu-head">'+btn('return:4-68','Back','↶')+cap('ATC Datalink Menu')+'</div>'+btn('go:4-106','Delete Closed Messages')+btn('go:4-97','Armed Action Status')+'<div class="ns-cp-field">'+cap('Max Uplink Delay')+val('– – – –','ns-cyan')+'</div>'+btn('open:Datalink Status','Diagnostics')+btn('go:8-61','Connection Settings')+btn('go:4-107','ATC Test Mode',cap('ATC Test Mode')+'<i class="ns-lamp"></i>','ns-audio-key',!!d.testMode)+'<div class="ns-cp-field">'+cap('Default Facility')+val('– – – –','ns-cyan')+'</div></div>';
    if(m.id==='4-105')return base+menu;
    const test=m.id==='4-107',question=test?(d.testMode?'Exit CPDLC test mode?':'Enter CPDLC test mode? Provides access to CPDLC test facilities and test Flight ID entry.'):'Permanently delete all closed message threads?';
    return base+menu+'<div class="ns-cp-confirm" role="alertdialog" aria-label="'+esc(question)+'"><p>'+esc(question)+'</p><div class="ns-actionrow">'+btn('return:4-105','Cancel')+btn(test?'cp:testMode':'cp:deleteClosed','OK')+'</div></div>';
  }
  const waypoint = (m,id) => m.flight.points.find(p=>p.id===id);
  function geometry(from,to,variation=0) {
    if(!from||!to) return ['–––','–––'];
    const leg=globalThis.FlightSuite.courseDistance(from,to),d=leg.distance;
    return [d<0.001?'–––':String(Math.round((leg.bearing-(leg.trueCourse?0:variation)+360)%360)%360).padStart(3,'0')+(leg.trueCourse?'°T':'°'),d.toFixed(1)+' NM'];
  }
  function direct(m) {
    const n=m.flight,s=m.session,w=waypoint(m,n.selected),route=n.mod?.route||n.route;
    const [brg,dis]=geometry(n.position,w,n.magneticVariation),inPlan=route.includes(n.selected);
    const anchors=inPlan?[n.selected,'DISCON']:['DISCON',...route.slice(1),...(w?.type==='Airport'?['DEST']:[])];
    const options=anchors.map(a=>'<option value="'+esc(a)+'"'+(a===(anchors.includes(s.anchors[n.selected])?s.anchors[n.selected]:anchors[0])?' selected':'')+'>'+esc(a==='DEST'?'Destination':a===n.selected?'Flight Plan':a)+'</option>').join('');
    const c=s.courses[n.selected],cross=globalThis.FlightSuite?.abeamCrossings?.(n.selected,c)||[];
    if(s.courseEntry?.id===n.selected){
      const ed=s.courseEntry;
      return '<div class="ns-radio"><div class="ns-entry">'+val(ed.digits.padEnd(3,'_')+'°','ns-draft')+btn('course:erase','Backspace','⌫','ns-erase')+'</div><div class="ns-actionrow">'+btn('course:in','Course',esc('Course'),'',!ed.radial)+btn('course:out','Radial',esc('Radial'),'',ed.radial)+'</div><div class="ns-tuning">'+numeric('COURSE',false,'course:',false)+'<div class="ns-stack">'+btn('course:auto','Automatic course')+btn('course:cancel','Cancel')+btn('course:enter','Enter course',val('↵ Enter'),'ns-enter')+'</div></div></div>';
    }
    const course=Number.isInteger(c)?String(c).padStart(3,'0')+'°':brg;
    return '<div class="ns-direct"><div class="ns-lines"><span>Waypoint</span><span></span><span>BRG / DIS</span></div>'+btn('keyboard:direct','Direct To waypoint',val(w?.id||'Select Waypoint','ns-cyan')+'<span>'+esc(w?.name||w?.type||'')+'</span><aside>'+esc(brg)+'<small>'+esc(dis)+'</small></aside>','ns-waypoint')+'<div class="ns-fields">'+btn('course:edit','Course',cap('Course')+val(course,'ns-cyan'))+'<label class="ns-field">'+cap('Insert Before')+'<select aria-label="Insert Before" data-ns-change="anchor">'+options+'</select></label></div><div class="ns-actionrow">'+(cross.length?btn('abeam','Add Abeam Crossings',cap('Add Abeam Crossings')+val(s.abeam[n.selected]?'● On':'Off'),'',!!s.abeam[n.selected]):'')+btn('load-direct','Load Direct To',val('Load'),'ns-enter')+'</div></div>';
  }
  function entryPage(v,m) {
    const [entry,hint]=figures('5-82',v.hooks),query=entry==='—'?'':(entry||'');
    const layout=globalThis.PrimePages?.state?.setup?.keyboard;
    const rows=layout==='Alphabetical'||layout==='ABC'?['1234567890','ABCDEFGHIJ','KLMNOPQRST','UVWXYZ-']:['1234567890','QWERTYUIOP','ASDFGHJKL','ZXCVBNM-'];
    const results=m.session.resultList?globalThis.FlightSuite.searchWaypoints(query):[];
    return '<div class="ns-alpha"><div class="ns-entry">'+btn('find-waypoint','Find waypoint','⌕<small>Find</small>','ns-search')+'<div class="ns-query">'+val(query||' ','ns-draft')+cap(hint)+'</div>'+btn('do:entry:erase','Backspace','⌫','ns-erase')+'</div>'+(m.session.resultList?'<div class="ns-results">'+(results.length?results.map(p=>btn('select-result:'+p.id,p.id,esc(p.id)+cap(p.name||p.type),'ns-listkey')).join(''):'<p class="ns-empty">No matching waypoints</p>')+'</div>':'')+'<div class="ns-qwerty">'+rows.map(row=>'<div>'+[...row].map(c=>btn('do:entry:'+c,c)).join('')+'</div>').join('')+'</div><div class="ns-actionrow">'+btn('find-waypoint',m.session.resultList?'Keyboard':'Find Waypoint')+btn('enter-waypoint','Enter',val('↵ Enter'),'ns-enter')+'</div></div>';
  }
  function flightPlan(m) {
    const n=m.flight,p=n.mod||n,route=p.route,active=p.direct||p.leg||n.activeLeg;
    const legs=route.map((id,i)=>{
      const w=waypoint(m,id),[brg,dis]=geometry(waypoint(m,route[i-1]),w,n.magneticVariation),constraint=p.constraints?.[id],isMod=!!n.mod&&(!n.route.includes(id)||n.route[i]!==id||n.activeLeg!==active&&active===id||p.headings?.[id]!==n.headings?.[id]||JSON.stringify(n.constraints[id])!==JSON.stringify(constraint));
      const heading=p.headings?.[id],isHeading=Number.isInteger(heading);
      const info=typeof constraint==='number'?constraint+' FT':(constraint?.altitude||constraint?.alt)?(constraint.altitude||constraint.alt)+' FT':'–––';
      const held=(n.mod?n.mod.holds:n.hold)?.[id];
      const holdRow=held?btn('hold-options:'+id,'Hold '+id,'<span>'+val('⤾ '+id)+cap('HOLD '+String(held.course||360).padStart(3,'0')+'°')+'</span><span></span><span>'+esc(held.legType==='Distance'?held.distance+' NM':Math.floor((held.seconds||60)/60)+':'+String((held.seconds||60)%60).padStart(2,'0'))+'</span><span></span>','ns-leg'+(n.mod&&!n.hold?.[id]?' ns-change':'')):'';
      return holdRow+btn('leg:'+id,'Waypoint '+id,'<span>'+val((active===id?'➜ ':'')+(w?.offsetLabel||id),active===id?'ns-magenta':'')+cap(isHeading?'Heading Leg':w?.name||w?.type||'Waypoint')+'</span><span>'+esc(isHeading?String(heading).padStart(3,'0')+'°':brg)+'</span><span>'+esc(isHeading?'MANSEQ':dis)+'</span><span>'+esc(info)+'</span>','ns-leg'+(isMod?' ns-change':''));
    }).join('');
    const airways=p.airways||[],bands=airways.map(seg=>btn('open:Airway Entry',seg.name,cap('Enroute Airway')+val(seg.name+' · '+seg.entry+' / '+seg.exit),'ns-listkey')).join('');
    const extra=p.direct&&!route.includes(p.direct)?btn('leg:'+p.direct,'Direct To '+p.direct,cap('Direct To')+val('➜ '+p.direct,'ns-magenta'),'ns-listkey ns-change'):'';
    return '<div class="ns-plan"><div class="ns-plan-head">'+btn('go:5-95',n.mod?'Modified Flight Plan':'Active Flight Plan',esc(n.mod?'Modified Flight Plan':'Active Flight Plan')+' ▾',n.mod?'ns-mod':'')+btn('open:Map','Map')+btn('go:5-139','Flight Plan Menu','☰')+'</div><div class="ns-routeid">'+esc(route[0]||'—')+' / '+esc(route.at(-1)||'—')+'</div><div class="ns-colhead"><span>Waypoint</span><span>DTK</span><span>DIS</span><span>ALT</span></div><div class="ns-legs">'+extra+legs+bands+'</div><div class="ns-operation">'+(n.mod?btn('fms:discard','Delete MOD')+btn('fms:undo','Undo Last Edit')+btn('fms:execute','Execute MOD',val('✓ Execute MOD'),'ns-enter'):btn('keyboard:insert','Add Waypoint')+btn('open:Airway Entry','Load Airway'))+'</div></div>';
  }
  function headingPage(m) {
    const s=m.session,p=m.flight.mod||m.flight,id=m.flight.selected;
    if(s.headingId!==id){
      s.headingId=id;s.headingFresh=true;s.headingDigits=Object.hasOwn(p.headings||{},id)?String(p.headings[id]).padStart(3,'0'):'';
    }
    return '<div class="ns-radio"><div class="ns-lines"><span>'+esc(Object.hasOwn(p.headings||{},id)?'Edit MANSEQ':'Insert after '+id)+'</span><span>MAG</span></div><div class="ns-entry">'+val(s.headingDigits.padEnd(3,'_')+'°','ns-draft')+btn('heading:erase','Backspace','⌫','ns-erase')+'</div><div class="ns-tuning">'+numeric('HDG',false,'heading:',false)+'<div class="ns-stack">'+btn('back','Cancel')+btn('heading:enter','Enter heading',val('↵ Enter'),'ns-enter')+'</div></div></div>';
  }
  function legOptions(m) {
    const id=m.flight.selected,p=m.flight.mod||m.flight;
    if(Object.hasOwn(p.headings||{},id)){
      const next=p.route[p.route.indexOf(id)+1];
      return '<div class="ns-stack">'+val('MANSEQ · '+String(p.headings[id]).padStart(3,'0')+'°','ns-cyan')+btn('go:5-112','Edit Heading')+btn('fms:remove','Delete Heading Leg')+
        (next&&id===(p.leg||m.flight.activeLeg)?btn('resume-heading:'+next,'Activate next leg',esc('Activate '+next)):'')+'</div>';
    }
    const ops=[['Direct To','go:5-71'],['Delete','fms:remove'],['Activate Leg','fms:activateLeg'],['Insert Before','keyboard:before'],['Along Track','do:offset:open'],['Insert After','keyboard:after'],['Hold','go:5-117'],['Load Airway','open:Airway Entry'],['Parallel Offset','do:parallel:open'],['Heading Leg','go:5-112'],['Create Fix','go:5-69'],['Create User','go:5-60'],['Fly Over','fms:flyOver'],['Info','go:5-47']];
    return '<div class="ns-opts">'+val(id,'ns-cyan')+'<div class="ns-optiongrid">'+ops.map(([label,action])=>btn(action,label,esc(label)+(label==='Fly Over'&&p.flyOver?.[id]?' ●':''),'',label==='Fly Over'?!!p.flyOver?.[id]:undefined)).join('')+'</div></div>';
  }
  const memory=window.SduFlightPlans;
  const {standbyPlan,writeStandby,copyToStandby}=memory;
  const planTitle=m=>m.session.catalog?.mode==='store'?'Store Flight Plan':
    ({options:'Stored Flight Plan Options',edit:'Edit Stored Flight Plan',new:'New Stored Flight Plan',
      delete:'Delete Stored Flight Plan',copy:'Copy to Standby',replace:'Replace Standby Flight Plan',
      load:'Load to Active',invert:'Invert & Load to Active'}[m.session.catalog?.mode]||'Stored Flight Plans');
  function planList(m) {
    if(m.id==='5-95'&&(m.session.slot==='log'||m.hooks.sub==='log')){
      const list=memory.flightLog();
      return '<div class="ns-stack">'+(list.map(row=>'<div class="ns-log">'+cap(new Date(row.time).toLocaleString('pt-BR'))+val(row.route.join(' / '))+'</div>').join('')||'<p class="ns-empty">No executed flight plans</p>')+'</div>';
    }
    if(m.id==='5-95')return '<div class="ns-stack">'+btn('plan-view:active','Active Flight Plan')+
      [0,1,2].map(i=>btn('plan-view:'+i,'Standby Flight Plan '+(i+1),val('Standby Flight Plan '+(i+1))+cap(standbyPlan(i)?.route?.join(' / ')||'Empty'))).join('')+
      btn('go:5-77','Stored Flight Plans')+btn('slot:log','Flight Log')+'</div>';
    const c=m.session.catalog||{},item=memory.storedPlan(c.id),action=(key,label)=>btn('catalog:'+key,label);
    const route=p=>(p?.route||[]).map(id=>p.waypoints?.find(w=>w.id===id)?.offsetLabel||id).join(' → ');
    const field=(id,label,value)=>'<label class="ns-field">'+cap(label)+'<input data-catalog-field="'+id+'" aria-label="'+esc(label)+'" value="'+esc(value||'')+'"></label>';
    let body='';
    if(['edit','new','store'].includes(c.mode)){
      const p=c.mode==='store'?c.source:c.mode==='edit'?item?.plan:null;
      body=field('name','Comment',c.name??item?.name??(p?[p.route[0],p.route.at(-1)].join(' / '):''))+
        (c.mode==='store'?'<div class="ns-log">'+cap('Route')+val(route(p))+'</div>':field('route','Origem · fixos em rota · destino',c.route??p?.route?.join(' ')))+
        action('save',c.mode==='store'?'OK · Store':'Save')+action('cancel','Cancel');
    }else if(c.mode==='copy')body=[0,1,2].map(i=>action('slot:'+i,'Standby Flight Plan '+(i+1)+' · '+(standbyPlan(i)?.route?.join(' / ')||'Empty'))).join('');
    else if(['delete','replace','load','invert'].includes(c.mode))body='<div class="ns-log">'+val(item?.name||'')+cap(c.mode==='replace'?'Substituir Standby Flight Plan '+(c.slot+1)+'?':planTitle(m)+'?')+'</div>'+action('confirm','OK')+action('cancel','Cancel');
    else if(c.mode==='options'&&item){
      body='<div class="ns-log">'+val(item.name)+cap(route(item.plan))+'</div>'+action('edit','Edit / Rename')+action('load','Load to Active')+
        action('invert','Invert & Load to Active')+action('copy','Copy to Standby')+action('duplicate','Duplicate')+action('delete','Delete');
    }else{
      body=action('new','New Flight Plan')+memory.storedPlans().map(r=>btn('catalog:select:'+r.id,r.name,val(r.name)+cap(route(r.plan)))).join('');
      if(!memory.storedPlans().length)body+='<p class="ns-empty">No stored flight plans</p>';
    }
    return '<div class="ns-stack">'+body+'</div>';
  }
  function catalogAction(v,value,m,go){
    const s=m.session, c=s.catalog||{}, [op,param]=value.split(':');
    if(op==='new')s.catalog={mode:'new'};
    else if(op==='select')s.catalog={mode:'options',id:param};
    else if(op==='cancel'){
      if(c.mode==='store'){v.hooks.back?.();return;}
      s.catalog=c.id?{mode:'options',id:c.id}:{};
    }else if(['edit','delete','load','invert','copy'].includes(op))s.catalog={mode:op,id:c.id};
    else if(op==='duplicate'){const r=memory.storedPlan(c.id);s.catalog={mode:'options',id:memory.storePlan(r.plan,r.name+' · cópia')};}
    else if(op==='slot'){
      const slot=Number(param);
      if(standbyPlan(slot)?.route?.length)s.catalog={mode:'replace',id:c.id,slot};
      else{memory.copyStoredToStandby(c.id,slot);s.catalog={mode:'options',id:c.id};inform(v,'Copiado para Standby '+(slot+1)+'.');}
    }else if(op==='confirm'){
      if(c.mode==='replace'){memory.copyStoredToStandby(c.id,c.slot);s.catalog={mode:'options',id:c.id};}
      if(c.mode==='delete'){memory.deleteStored(c.id);s.catalog={};}
      if(c.mode==='load'||c.mode==='invert'){memory.activateStored(c.id,c.mode==='invert');go('5-80');}
    }else if(op==='save'){
      const name=v.root.querySelector('[data-catalog-field="name"]')?.value;
      const original=c.id?memory.storedPlan(c.id)?.plan:null;
      const plan=c.mode==='store'?c.source:memory.editRoute(original,v.root.querySelector('[data-catalog-field="route"]')?.value);
      const id=c.mode==='edit'?memory.writeStored(c.id,plan,name):memory.storePlan(plan,name);
      s.catalog={mode:'options',id};inform(v,'Plano salvo no catálogo.');
    }
  }
  // Rev. A figs. 8-110/111 and p. 773. Only the figure example carries the printed subscription.
  const weatherProducts=[
    ['Base NEXRAD','Composite NEXRAD'],['Radar Coverage','Echo Tops'],['METARs','TAFs'],
    ['GFX METARs','Lightning'],['Turbulence','Cloud Tops'],['Freezing Level','TFRs'],
    ['Temperatures Aloft','Winds Aloft'],['PIREPs','AIREPs'],['AIRMETs','SIGMETs'],
    ['Surface Analysis','Icing Potential'],['Surface Visibility','Cyclone Warnings']
  ];
  function subscriptionInfo(m){
    const example=m.hooks.example===true;
    return '<div class="ns-sub-info">'+cap('Radio ID')+val(example?'9L67YDHJ':'– – –')+
      cap('WX Service Class')+val(example?'Pilot Pro':'– – –')+
      '<div class="ns-rule">Weather Products</div><div class="ns-sub-products'+(example?'':' ns-sub-unavailable')+'">'+
      weatherProducts.flat().map(p=>'<span>'+esc(p)+'</span>').join('')+'</div></div>';
  }
  function subscriptions(m){
    const s=m.session;
    if(s.connextDetail)return '<div class="ns-stack"><div class="ns-cp-field">'+cap('Connext Subscription Information')+val('– – –')+'</div>'+btn('sxm:refresh','Refresh')+'</div>';
    const connext=s.subscriptionTab==='Connext',tabs=m.hooks.example?['SiriusXM']:['SiriusXM','Connext'];
    return '<div class="ns-subscriptions"><nav aria-label="Subscription Services">'+tabs.map(t=>btn('sxm:tab:'+t,t,esc(t),'',t===(connext?'Connext':'SiriusXM'))).join('')+
      '</nav><div class="ns-sub-panel">'+(connext?btn('sxm:connext','Connext Subscription Information',cap('Connext Subscription Information')+val('– – –')):subscriptionInfo(m))+'</div></div>';
  }
  const printedChannels=[[2,'Pentatonix','Cheerleader'],[4,'Into the Woods','Our Little World'],[6,'Beatles','Mrs Robinson'],[7,'Carole King',"It’s too late ’71"],[8,'Pentatonix w. Avi','Cheerleader']];
  function musicState(m){
    if(m.hooks.example){
      const frame=m.hooks.pageState||m.session;
      return frame.radioExample??={channel:8,favorites:[2,4,6,7,8]};
    }
    return globalThis.DeckComms.state.music;
  }
  function sxmRadio(m){
    const s=m.session,radio=musicState(m),catalog=m.hooks.example?printedChannels:[],channel=radio.channel;
    const info=n=>catalog.find(ch=>ch[0]===n)||[n,'',''];
    const item=n=>cap('Channel '+n)+val(info(n)[1]||'– – –')+cap(info(n)[2]);
    if(s.sxmPage==='info')return subscriptionInfo(m);
    if(s.sxmPage==='menu')return '<div class="ns-stack ns-modes">'+btn('sxm:tune','Tune Channel Number')+btn('sxm:info','SXM Information')+'</div>';
    if(s.sxmPage==='tune')return '<div class="ns-radio"><div class="ns-entry">'+val(s.sxmDigits||'– – –','ns-draft')+btn('sxm:erase','Backspace','⌫')+'</div><div class="ns-tuning">'+numeric('SXM',false,'sxm:digit:',false)+'<div class="ns-pad-actions">'+btn('sxm:enter','Enter',val('↵ Enter'),'ns-enter')+'</div></div></div>';
    if(s.sxmPage==='channels')return '<div class="ns-list">'+sxmChannels(m).map(n=>btn('sxm:select:'+n,'Channel '+n,item(n),'ns-listkey',n===channel)).join('')+'</div>';
    return '<div class="ns-sxm"><div class="ns-sxm-channel">'+btn('sxm:prev','Previous channel','◀')+btn('sxm:channels','Channel',esc(m.hooks.example&&channel===8?'The Bridge':'Channel '+channel))+btn('sxm:next','Next channel','▶')+lamps('sxm:favorite','Favorite',radio.favorites.includes(channel))+'</div><div class="ns-sxm-playing"><div class="ns-sxm-art">((SiriusXM))</div><div>'+item(channel)+'</div></div><div class="ns-rule">Favorites</div><div class="ns-sxm-favorites">'+radio.favorites.map(n=>btn('sxm:select:'+n,'Channel '+n,item(n))).join('')+'</div></div>';
  }
  function sxmChannels(m){
    const r=musicState(m);
    return m.hooks.example?printedChannels.map(([n])=>n):[...new Set([r.channel,...r.favorites])].sort((a,b)=>a-b);
  }
  function sxmAction(v,m,action,value){
    const s=m.session;
    if(action==='tab'){s.subscriptionTab=value;s.connextDetail=false;return;}
    if(action==='connext'){s.connextDetail=true;return;}
    if(action==='refresh'){v.hooks.studyStatus?.('Connext · dados de assinatura indisponíveis no simulador.');return;}
    const r=musicState(m);
    switch(action){
      case 'menu':case 'info':case 'channels':s.sxmPage=action;break;
      case 'tune':s.sxmPage='tune';s.sxmDigits='';break;
      case 'digit':if(s.sxmDigits.length<3)s.sxmDigits+=value;break;
      case 'erase':s.sxmDigits=s.sxmDigits.slice(0,-1);break;
      case 'enter':if(s.sxmDigits){r.channel=Number(s.sxmDigits);s.sxmPage=null;}break;
      case 'select':r.channel=Number(value);s.sxmPage=null;break;
      case 'favorite':r.favorites=r.favorites.includes(r.channel)?r.favorites.filter(n=>n!==r.channel):[...r.favorites,r.channel];break;
      case 'prev':case 'next':{
        const a=sxmChannels(m),idx=a.indexOf(r.channel);
        r.channel=a[(idx+(action==='prev'?-1:1)+a.length)%a.length];break;
      }
    }
  }
  function content(v,m) {
    if(v.window)return '';
    if(pages.has(m.id))return pages.get(m.id).renderContent(m);
    const i=connectVariants[m.id]?1:home.indexOf(m.id);
    if(i!==-1)return homePage(i,m);
    if(['1-31','7-6'].includes(m.id))return windowManagerPage(m);
    if(m.id==='8-110')return subscriptions(m);
    if(m.id==='8-111')return sxmRadio(m);
    if(cpPages.includes(m.id))return cpDisplay(m);
    if(pageRadio[m.id]) return radio(v,m,pageRadio[m.id]);
    if(audioIds.includes(m.id))return audioPage(v,m);
    if(m.id==='4-52')return xpdrMenu(m);
    if(m.id==='4-23')return audioMenu(m);
    if(m.id==='4-117')return '<div class="ns-stack ns-modes">'+['Errors Only (Onside)','Errors Only (All)','On (Onside)','On (All)'].map(x=>btn('click-mode:'+x,x,esc(x),'',(audioFor(m).clickMode||'On (All)')===x)).join('')+'</div>';
    if(m.id==='4-115')return '<div class="ns-stack ns-modes ns-mute">'+cap('Entertainment audio muted by')+['Intercom','Radio Inputs'].map(x=>lamps('audio-flag:mute'+x,x,!!audioFor(m)['mute'+x])).join('')+'</div>';
    if(m.id==='4-63')return flightIdPage(m);
    if(m.id==='4-53') return '<div class="ns-stack ns-modes">'+['Auto','TA Only','ALT','ON','STBY'].map(mode=>btn('do:mode:'+mode,mode,esc(modeLabel(mode)),'',m.av.xpdrMode===mode)).join('')+'</div>';
    if(m.id==='4-11'||m.id==='4-34') return findRadio(m);
    if(m.id==='5-71') return direct(m);
    if(m.id==='5-82') return entryPage(v,m);
    if(m.id==='5-93') return legOptions(m);
    if(m.id==='5-112') return headingPage(m);
    if(m.id==='5-77'||m.id==='5-95') return planList(m);
    return flightPlan(m);
  }
  function paint(v) {
    if(v.root.parentElement!==v.host||(v.wasConnected&&!v.root.isConnected)){unmount(v.host);return;}
    if(v.root.isConnected)v.wasConnected=true;
    const m=read(v.id,v.hooks);
    const status=m.session.message;
    const page=pages.get(m.id);
    const name=v.window?v.window.title:page?.title?(typeof page.title==='function'?page.title(m):page.title):(m.id==='5-80'||m.id==='5-98')?(m.flight.mod?'Modified Flight Plan':'Active Flight Plan'):m.id==='5-82'&&figures('5-82',v.hooks)[1]==='Direct To'?'Select Direct To Waypoint':title(m.id);
    const audioPageActive=audioIds.includes(m.id);
    const heading=m.session.presetEditor&&['4-11','4-34'].includes(m.id)?({name:'Preset Name',frequency:'Preset Frequency'}[m.session.presetField]||'Preset Entry'):audioPageActive?(audioSeat(m)==='copilot'?'Copilot Audio':'Pilot Audio'):m.id==='4-23'&&m.session.audioSub==='spacing'?'COM Channel Spacing':m.id==='4-52'&&m.session.editVfr?'Transponder VFR Preset':m.id==='1-31'?'Displays':name;
    const slot=m.session.slot;
    const sxmTitle=m.id==='8-111'?({menu:'SXM Radio Menu',info:'SXM Information',channels:'Channel',tune:'Tune Channel Number'})[m.session.sxmPage]:m.id==='8-110'&&m.session.connextDetail?'Connext Subscription Information':null;
    const detailTitle=sxmTitle||(['1-31','7-6'].includes(m.id)&&m.session.bearingMenu?'Bearing Pointers':
      m.id==='5-71'&&m.session.courseEntry?'Course':
      m.id==='5-82'&&m.session.resultList?'Find':
      ['5-77','5-95'].includes(m.id)?(slot==='log'||m.hooks.sub==='log'?'Flight Log':m.id==='5-95'?'Flight Plans':planTitle(m)):null);
    const wmHeading=['1-31','7-6'].includes(m.id)&&!detailTitle;
    const headingControl=cpInboxIds.includes(m.id)?'<span class="ns-displays-title">CPDLC<b aria-hidden="true">▾</b></span>':wmHeading?'<span class="ns-displays-title">'+esc(heading)+'<b aria-hidden="true">▾</b></span>':audioPageActive||m.id==='4-59'?btn('audio-source',heading,esc(heading)+icon('Dropdown'),'ns-choose-heading'):'<span>'+esc(detailTitle||heading)+'</span>';
    const switcher=m.session.sourceMenu?'<div class="ns-source-list">'+['Pilot Audio','Copilot Audio','Transponder'].map(x=>btn('audio-select:'+x,x)).join('')+'</div>':'';
    const isRoot=(home.includes(m.id)||Boolean(connectVariants[m.id]))&&!v.window;
    const plainTitle=page?.showBack?.(m)===false||(['8-110','8-111'].includes(m.id)&&!sxmTitle);
    const canBack=!plainTitle&&!cpInboxIds.includes(m.id)&&(!isRoot||v.hooks.canGoBack?.()!==false);
    const backKey=canBack?btn('back','Back','↶'):'<i aria-hidden="true"></i>';
    const cpRoot=cpInboxIds.includes(m.id);
    const before=cns(v,m)+(v.window?.ownsTitle?'':'<div class="ns-title'+(cpRoot?' ns-cp-title':plainTitle?' ns-plain-title':'')+'">'+(cpRoot||plainTitle?'':backKey)+headingControl+(page?.titleKeys?page.titleKeys(m):cpInboxIds.includes(m.id)?btn('go:4-105','ATC Datalink Menu','☰'):m.id==='8-111'&&!sxmTitle?btn('sxm:menu','SXM Radio Menu','☰'):m.id==='5-71'?btn('open:Map','Map'):m.id==='4-59'?btn('go:4-52','Transponder menu','☰'):audioPageActive?btn('go:4-23','Audio & Radios Menu','☰'):'<i></i>')+'</div>')+switcher;
    const after=(status?'<div role="status" class="ns-notice">'+esc(status)+btn('dismiss','Dismiss message','×')+'</div>':'')+footer(m);
    const children=before+'<div class="ns-body">'+content(v,m)+'</div>'+after;
    if(children===v.html)return;
    const focused=v.root.contains(document.activeElement)?document.activeElement:null;
    const command=focused?.dataset.ns,field=focused?.dataset.nsChange,catalogField=focused?.dataset.catalogField;
    const caret=catalogField?[focused.selectionStart,focused.selectionEnd]:null;
    const positions=new Map([...v.root.querySelectorAll('.ns-body,.ns-legs,.ns-list,.ns-stack,.ns-results,.ns-channel-list,.ns-wm-pfw')].map(node=>[node.className,node.scrollTop]));
    if(v.window && v.html!==null){
      // Keep the actual inner page connected while radio values or footer lamps change.
      // Reattaching the field interrupts a touchscreen drag, IME composition or caret.
      const body=v.window.mountPoint.parentElement;
      if(before!==v.before){while(body.previousElementSibling)body.previousElementSibling.remove();body.insertAdjacentHTML('beforebegin',before);}
      if(after!==v.after){while(body.nextElementSibling)body.nextElementSibling.remove();body.insertAdjacentHTML('afterend',after);}
    }else{
      v.root.innerHTML=children;
      if(v.window){
        const body=v.root.querySelector('.ns-body');body.classList.add('ns-embedded');body.append(v.window.mountPoint);
      }
    }
    v.html=children;v.before=before;v.after=after;
    for(const node of v.root.querySelectorAll('.ns-body,.ns-legs,.ns-list,.ns-stack,.ns-results,.ns-channel-list,.ns-wm-pfw')) if(positions.has(node.className))node.scrollTop=positions.get(node.className);
    if(!v.wmScrolled&&v.id==='7-6'){
      const pane=v.root.querySelector('.ns-wm-pfw');
      if(pane){pane.scrollTop=pane.scrollHeight;v.wmScrolled=true;}
    }
    if(catalogField){
      const replacement=v.root.querySelector('[data-catalog-field="'+catalogField+'"]');
      if(replacement){replacement.focus({preventScroll:true});replacement.setSelectionRange(...caret);}
    }else if(command||field) {
      const replacement=[...v.root.querySelectorAll('button,select,input')].find(el=>command?el.dataset.ns===command:el.dataset.nsChange===field);
      (replacement||v.root).focus({preventScroll:true});
    }
  }
  function broadcast(display) {window.dispatchEvent(new CustomEvent('native-input',{detail:{display}}));}
  function inform(v,message) {
    const s=session(v.hooks.display);s.message=String(message);
    clearTimeout(s.timer);
    s.timer=setTimeout(()=>{s.message='';broadcast(v.hooks.display);},4200);
    v.hooks.message?.(message);
  }
  function guarded(v,cmd) {
    const s=session(v.hooks.display);
    s.message='';
    try{perform(v,cmd);}catch(err){inform(v,err.message);}
    broadcast();
  }
  function returnOneLevel(v,m){
    const s=m.session,choose=['4-11','4-34'].includes(m.id);
    if(s.sourceMenu){s.sourceMenu=false;return;}
    if(m.id==='8-110'&&s.connextDetail){s.connextDetail=false;return;}
    if(m.id==='8-111'&&s.sxmPage){s.sxmPage=['info','tune'].includes(s.sxmPage)?'menu':null;return;}
    if(['4-105','4-106','4-107'].includes(m.id)){
      (v.hooks.returnToFigure||v.hooks.figure)?.(m.id==='4-105'?'4-68':'4-105');return;
    }
    if(choose&&s.presetField){s.presetField=null;return;}
    if(choose&&s.presetEditor){s.presetEditor=null;return;}
    if(choose&&s.reorder){s.reorder=false;s.moveFrom=null;return;}
    if(m.id==='4-52'&&s.editVfr){s.editVfr=null;return;}
    if(m.id==='4-23'&&s.audioSub){s.audioSub=null;return;}
    if(m.id==='5-71'&&s.courseEntry){s.courseEntry=null;return;}
    if(m.id==='5-82'&&s.resultList){s.resultList=false;return;}
    if(m.id==='5-95'&&s.slot==='log'&&m.hooks.sub!=='log'){s.slot=null;return;}
    if(['5-77','5-95'].includes(m.id)&&s.catalog?.mode){
      const c=s.catalog;if(c.mode==='store'){v.hooks.back?.();return;}
      if(c.mode==='edit'){catalogAction(v,'save',m);return;}
      s.catalog=c.id&&c.mode!=='options'?{mode:'options',id:c.id}:{};return;
    }
    if(['1-31','7-6'].includes(m.id)&&s.bearingMenu){delete s.bearingMenu;return;}
    if(pages.get(m.id)?.onBack?.(m))return;
    if(pageRadio[m.id])globalThis.FigureSDU?.cancelTuning?.(pageRadio[m.id],v.hooks);
    v.hooks.back?.();
  }
  function perform(v,cmd) {
    const [kind,...parts]=cmd.split(':'),value=parts.join(':'),m=read(v.id,v.hooks),s=m.session;
    const go=(id,params)=>{s.message='';v.hooks.figure?.(id,params);};
    const operate=name=>(v.hooks.operate||v.hooks.open)?.(name,{live:true});
    const dispatch=(key,quiet=false)=>globalThis.FigureSDU.dispatch(key,{...v.hooks,figure:go,operate,message:msg=>{if(!quiet)inform(v,msg);}});
    const audio=audioFor(m);
    const radioApi=globalThis.RadioPad;
    const updateAux=(r,change)=>{
      const aux=globalThis.NavAux;
      if(aux?.state?.[r])aux.restore({...aux.state,[r]:{...aux.state[r],...change}});
    };
    const control=(name,args={})=>globalThis.FlightSuite.control(name,args);
    switch(kind) {
      case 'cp':{
        const out=globalThis.FigureComms.dispatch(value,{...v.hooks,figure:go,operate,refresh:()=>refresh(v.host)});
        if(typeof out==='string'&&out.length)inform(v,out);break;
      }
      case 'system-messages':if(globalThis.GuideTimers?.isInbox(m.id))globalThis.GuideTimers.close(m);else go('1-40');break;
      case 'audio-source':s.sourceMenu=!s.sourceMenu;break;
      case 'audio-select':s.sourceMenu=false;if(value==='Transponder')go('4-59');else{s.audioSeat=value==='Copilot Audio'?'copilot':'pilot';go('4-7');}break;
      case 'audio-vol':go('4-25');break;
      case 'audio-do':globalThis.FigureSDU.dispatch(value,{...v.hooks,display:audioSeat(m)==='copilot'?'SDU2':'SDU1'});break;
      case 'audio-sq':audio.sqDisabled||={};audio.sqDisabled[value]=!audio.sqDisabled[value];break;
      case 'audio-id':audio.ident||={};audio.ident[value]=!audio.ident[value];break;
      case 'click-mode':audio.clickMode=value;v.hooks.back?.();break;
      case 'audio-flag':audio[value]=!audio[value];break;
      case 'open-spacing':s.audioSub='spacing';break;
      case 'spacing':globalThis.AvionicsApp.act('spacing',{value});s.audioSub=null;break;
      case 'aux-monitor':updateAux(value,{monitor:!globalThis.NavAux.state[value].monitor});break;
      case 'aux-swap':{const d=globalThis.NavAux.state.adf;updateAux('adf',{active:d.standby,standby:d.active});break;}
      case 'dme-mode':{const d=globalThis.NavAux?.state?.[value];if(d)updateAux(value,{mode:d.mode==='HOLD'?(value==='DME1A'?'NAV1':'NAV2'):'HOLD'});break;}
      case 'xpdr-active':xpdrSettings.active=xpdrSettings.active==='XPDR1'?'XPDR2':'XPDR1';break;
      case 'adsb':xpdrSettings.adsb=!xpdrSettings.adsb;break;
      case 'xpdr-ident':
        if(m.av.xpdrMode==='STBY')break;
        globalThis.AvionicsApp.act('code',{value:draft('XPDR',v)});
        dispatch('apply:XPDR:enter',true);dispatch('ident',true);v.hooks.back?.();break;
      case 'vfr-edit':{
        if(value==='open'){s.editVfr={value:radioStore().vfr||'1200',fresh:true};break;}
        const edit=s.editVfr;if(!edit)break;
        if(value==='enter'){if(!/^[0-7]{4}$/.test(edit.value))throw Error('Use quatro dígitos de 0 a 7.');radioApi?.setVfr?.(edit.value);s.editVfr=null;}
        else if(value==='erase'){edit.value=edit.value.slice(0,-1);edit.fresh=false;}
        else if(/^[0-7]$/.test(value)){edit.value=((edit.fresh?'':edit.value)+value).slice(0,4);edit.fresh=false;}
        break;
      }
      case 'flight-id':{
        if(value==='find'){s.flightText=m.av.flightId||flightId();break;}
        if(value==='enter'){const id=s.flightText??flightId();if(!/^[A-Z0-9]{1,8}$/.test(id))throw Error('Use de 1 a 8 caracteres.');if(globalThis.ExtraApps?.state)globalThis.ExtraApps.state.flight=id;v.hooks.back?.();break;}
        if(value==='erase'){s.flightText=(s.flightText??flightId()).slice(0,-1);s.flightFresh=false;}
        else if(/^[A-Z0-9]$/.test(value)){s.flightText=((s.flightFresh?'':s.flightText||'')+value).slice(0,8);s.flightFresh=false;}
        break;
      }
      case 'sxm':sxmAction(v,m,parts[0],parts[1]);break;
      case 'return': (v.hooks.returnToFigure||go)(value);break;
      case 'go': if(['5-77','5-95'].includes(value))s.slot=null;go(value);break;
      case 'open': (v.hooks.open||operate)(value);break;
      case 'apps-tab':(v.hooks.selectAppsTab||go)(value);break;
      case 'footer':
        if(v.hooks.activateFooter)v.hooks.activateFooter(parts[0],parts[1]);
        else if(parts[0]==='Apps'&&v.hooks.open)v.hooks.open('SDU Apps');
        else go(parts[1]);
        break;
      case 'wm-select':globalThis.StudyApps.windowManager.select(parts[0],parts[1]);break;
      case 'wm-split':{
        const {windows,windowManager}=globalThis.StudyApps;
        windowManager.setSplit(value,!windows[value].split);
        break;
      }
      case 'wm-app':{
        const wm=globalThis.StudyApps.windowManager,{display,pane}=wm.focus();
        wm.setContent(display,pane,value);
        if(value==='Map') v.hooks.open?.('Map Menu',{live:true});
        break;
      }
      case 'wm-cdi':{
        const seat=globalThis.StudyApps.windowManager.focus().display==='CPFD'?'copilot':'pilot';
        const sources=['FMS','NAV1','NAV2'],cdi=m.av.pfds[seat].cdi;
        globalThis.AvionicsApp.act('cdi',{seat,value:sources[(sources.indexOf(cdi)+1)%sources.length]});
        break;
      }
      case 'wm-susp':globalThis.FlightSuite.setSuspended(!m.flight.suspended);break;
      case 'wm-pfd':{
        const fig=pfdWindowPages[value],pfdTarget=globalThis.StudyApps.windowManager.focus().display;
        if(value==='Bearing Pointers'&&!globalThis.GuidePfdEntries){s.bearingMenu={display:pfdTarget,bank:'brg1'};break;}
        if(fig){if(v.hooks.open)v.hooks.open(value,{fig,pfdTarget});else go(fig);}
        break;
      }
      case 'wm-bearing-close':delete s.bearingMenu;break;
      case 'wm-bearing-bank':if(s.bearingMenu)s.bearingMenu.bank=value;break;
      case 'wm-bearing-source':{
        const focus=globalThis.StudyApps.windowManager.focus();
        if(s.bearingMenu?.display===focus.display&&focus.pane==='pfw')globalThis.AvionicsApp.act('bearing',{seat:focus.display==='CPFD'?'copilot':'pilot',key:s.bearingMenu.bank,value});
        break;
      }
      case 'back':returnOneLevel(v,m);break;
      case 'do': dispatch(value);break;
      case 'dismiss':break;
      case 'vfr': dispatch('choose:XPDR:'+(radioStore().vfr||'1200'));break;
      case 'find': s.findRadio=value;s.filter='Recent';s.presetEditor=null;s.presetField=null;s.reorder=false;go(value.startsWith('NAV')?'4-34':'4-11');break;
      case 'filter':s.filter=value;s.presetEditor=null;s.reorder=false;break;
      case 'preset-new':case 'preset-edit':{
        const entries=radioStore().presets?.[s.findRadio.slice(0,3)]||[];
        s.presetEditor=kind==='preset-new'?{index:-1,name:'',frequency:m.av[s.findRadio.toLowerCase()].standby}:{...entries[Number(value)],index:Number(value)};
        s.presetField=null;break;
      }
      case 'preset-field':s.presetField=value;s.presetEditor.input=s.presetEditor[value];s.presetEditor.fresh=true;break;
      case 'preset-key':{
        const ed=s.presetEditor;if(!ed)break;
        if(value==='enter'){ed[s.presetField]=s.presetField==='frequency'?globalThis.AvionicsApp.frequency(s.findRadio,ed.input):ed.input.trim();s.presetField=null;break;}
        if(value==='erase'){ed.input=ed.input.slice(0,-1);ed.fresh=false;break;}
        if(/^[A-Z0-9.]$/.test(value)){
          let old=ed.fresh?'':ed.input;ed.fresh=false;
          if(s.presetField==='frequency'&&value!=='.'&&old.length===3&&!old.includes('.'))old+='.';
          if(value==='.'&&old.includes('.'))break;
          ed.input=(old+value).slice(0,s.presetField==='name'?24:s.findRadio.startsWith('NAV')?6:7);
        }break;
      }
      case 'preset-close':s.presetEditor=null;s.presetField=null;break;
      case 'preset-save':case 'preset-delete':{
        const ed=s.presetEditor;if(!ed)break;
        if(!radioApi)break;
        if(kind==='preset-save'&&(!ed.name.trim()||!ed.frequency))throw Error('Preencha Preset Name e Preset Frequency.');
        radioApi.editPreset(s.findRadio,ed.index,kind==='preset-save'?{name:ed.name.trim(),frequency:ed.frequency}:null);s.presetEditor=null;s.presetField=null;break;
      }
      case 'reorder':s.reorder=!s.reorder;s.moveFrom=null;break;
      case 'preset-move':if(s.moveFrom==null)s.moveFrom=Number(value);else{radioApi?.movePreset(s.findRadio,s.moveFrom,Number(value));s.moveFrom=null;}break;
      case 'preset':dispatch('choose:'+parts[0]+':'+parts[1]);(v.hooks.returnToFigure||go)(radioPage[parts[0]]);break;
      case 'keyboard':s.resultList=false;dispatch('keyboard:'+value,true);break;
      case 'find-waypoint':s.resultList=!s.resultList;break;
      case 'select-result':{
        const current=figures('5-82',v.hooks)[0];for(let i=0;i<current.length;i++)dispatch('entry:erase',true);
        for(const c of value)dispatch('entry:'+c,true);
        s.resultList=false;dispatch('entry:enter');break;
      }
      case 'enter-waypoint':dispatch('entry:enter');break;
      case 'hold-options':control('select',{id:value});go('5-118');break;
      case 'leg':control('select',{id:value});go('5-93');break;
      case 'heading':{
        if(value==='erase'){s.headingDigits=s.headingDigits.slice(0,-1);s.headingFresh=false;break;}
        if(value==='enter'){
          if(!s.headingDigits||Number(s.headingDigits)>360)throw Error('Informe um rumo entre 000 e 360°.');
          control('headingLeg',{id:m.flight.selected,heading:Number(s.headingDigits)%360});s.headingId=null;go('5-80');break;
        }
        if(/^\d$/.test(value)){if(s.headingFresh)s.headingDigits='';s.headingDigits=(s.headingDigits+value).slice(0,3);s.headingFresh=false;}
        break;
      }
      case 'resume-heading':control('activateLeg',{id:value});go('5-80');break;
      case 'course':{
        const id=m.flight.selected;
        if(value==='edit'){
          const deg=geometry(m.flight.position,waypoint(m,id),m.flight.magneticVariation)[0];
          const initial=s.courses[id]??(parseInt(deg,10)||0);
          s.courseEntry={id,digits:String(initial).padStart(3,'0'),radial:false,fresh:true};break;
        }
        const edit=s.courseEntry;if(!edit)break;
        if(value==='auto'){delete s.courses[id];s.courseEntry=null;break;}
        if(value==='cancel'){s.courseEntry=null;break;}
        if(value==='erase'){edit.digits=edit.digits.slice(0,-1);edit.fresh=false;break;}
        if(value==='in'||value==='out'){
          const radial=value==='out';
          if(radial!==edit.radial&&edit.digits)edit.digits=String((Number(edit.digits)+180)%360).padStart(3,'0');
          edit.radial=radial;edit.fresh=true;break;
        }
        if(value==='enter'){
          if(!edit.digits||Number(edit.digits)>360)throw Error('Informe um curso entre 000 e 360°.');
          s.courses[id]=(Number(edit.digits)+(edit.radial?180:0))%360;s.courseEntry=null;break;
        }
        if(/^\d$/.test(value)){
          if(edit.fresh)edit.digits='';
          edit.digits=(edit.digits+value).slice(0,3);edit.fresh=false;
        }
        break;
      }
      case 'abeam':s.abeam[m.flight.selected]=!s.abeam[m.flight.selected];break;
      case 'load-direct':{
        const route=m.flight.mod?.route||m.flight.route,id=m.flight.selected,course=s.courses[id];
        const anchor=s.anchors[id];
        const abeam=!!s.abeam[id]&&!!globalThis.FlightSuite.abeamCrossings(id,course).length;
        control('direct',{id,anchor:anchor&&(['DISCON','DEST'].includes(anchor)||route.includes(anchor))?anchor:undefined,course,abeam});
        delete s.abeam[id];go('5-80');break;
      }
      case 'fms':{
        const out=control(value,{id:m.flight.selected});go(out.mod?'5-80':'5-98');break;
      }
      case 'plan-view':v.hooks.figure?.('5-98',{routeSeat:false,example:false,...(value==='active'?{}:{sub:'standby:'+value})});break;
      case 'catalog':catalogAction(v,value,m,go);break;
      case 'slot':s.slot=value==='log'?'log':null;break;
    }
  }
  function keydown(v,e) {
    if(e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,select,textarea'))return;
    if(e.key==='Enter'&&e.target.matches('button')&&!/^(do:(entry|digit):|(course|heading):[0-9])/.test(e.target.dataset.ns||''))return;
    const r=pageRadio[v.id],k=e.key;
    if(v.window&&v.window.mountPoint.contains(e.target))return;
    let cmd;
    const local=session(v.hooks.display);
    if(v.id==='8-111'&&local.sxmPage==='tune'){
      if(/^\d$/.test(k))cmd='sxm:digit:'+k;
      else if(k==='Backspace')cmd='sxm:erase';
      else if(k==='Enter')cmd='sxm:enter';
    }else if(['4-11','4-34'].includes(v.id)&&local.presetField){
      if(/^[A-Z0-9.]$/i.test(k))cmd='preset-key:'+k.toUpperCase();
      else if(k==='Backspace')cmd='preset-key:erase';else if(k==='Enter')cmd='preset-key:enter';
    }else if(v.id==='4-63'){
      if(/^[A-Z0-9]$/i.test(k))cmd='flight-id:'+k.toUpperCase();
      else if(k==='Backspace')cmd='flight-id:erase';else if(k==='Enter')cmd='flight-id:enter';
    }else if(v.id==='5-112'){
      if(/^\d$/.test(k))cmd='heading:'+k;
      else if(k==='Backspace')cmd='heading:erase';
      else if(k==='Enter')cmd='heading:enter';
    }else if(v.id==='5-71'&&session(v.hooks.display).courseEntry){
      if(/^\d$/.test(k))cmd='course:'+k;
      else if(k==='Backspace')cmd='course:erase';
      else if(k==='Enter')cmd='course:enter';
    }else if(v.id==='5-82'){
      if(/^[A-Z\d-]$/i.test(k))cmd='do:entry:'+k.toUpperCase();
      else if(k==='Backspace')cmd='do:entry:erase';
      else if(k==='Enter')cmd='enter-waypoint';
    }else if(r){
      if((r==='XPDR'?/^[0-7]$/:/^[\d.]$/).test(k))cmd='do:digit:'+r+':'+k;
      else if(k==='Backspace')cmd='do:erase:'+r;
      else if(k==='Enter')cmd='do:apply:'+r+':enter';
    }
    if(k==='Escape')cmd='back';
    if(cmd){e.preventDefault();e.stopPropagation();guarded(v,cmd);}
  }
  function unmount(host) {
    const view=views.get(host);if(!view)return;
    view.events.abort();views.delete(host);view.window?.dispose?.();
  }
  function mountWindow(host,hooks={},drawOrElement) {
    if(!host||!drawOrElement)return false;
    const mountPoint=document.createElement('div');
    mountPoint.className='ns-window-content';
    const embedded={mountPoint,title:hooks.title||'',ownsTitle:hooks.ownsTitle!==false};
    const mounted=mount(host,hooks.id||'embedded',hooks,embedded);
    if(typeof drawOrElement==='function'){
      const disposer=drawOrElement(mountPoint);
      if(typeof disposer==='function')embedded.dispose=disposer;
    }else mountPoint.append(drawOrElement);
    return mounted;
  }
  const frameDefaults={
    findRadio:'COM1',filter:'Recent',presetEditor:null,presetField:null,reorder:false,moveFrom:null,
    editVfr:null,sourceMenu:false,audioSub:null,flightText:null,flightFresh:true,bearingMenu:null,
    courseEntry:null,headingId:null,headingDigits:'',headingFresh:true,resultList:false,slot:null,catalog:null,
    subscriptionTab:'SiriusXM',connextDetail:false,sxmPage:null,sxmDigits:''
  };
  function mount(host,id,hooks={},embedded=null) {
    if(!host||!embedded&&!has(id))return false;
    if(!embedded&&canonical(id)==='5-82'&&globalThis.RouteKeypad){
      const intent=hooks.sub?.routeIntent||'insert',direct=intent==='direct';
      const f=globalThis.FlightSuite.state(),route=f.mod?.route||f.route;
      const goBack=()=>hooks.back?.();
      return mountWindow(host,{...hooks,id:'5-82',ownsTitle:true,title:direct?'Select Direct To Waypoint':'Insert Waypoint or Route'},inner=>
        globalThis.RouteKeypad.open(inner,{mode:direct?'waypoint':'route',focus:!hooks.compact,
          ref:['before','after'].includes(intent)?f.selected:undefined,side:intent==='after'?'after':'before',create:!direct&&route.length<2,
          onSelect:direct?id=>globalThis.FlightSuite.control('select',{id}):null,
          onDone:()=>{(hooks.returnToFigure||hooks.figure)?.(direct?'5-71':'5-80',{routeSeat:false});},onCancel:goBack}));
    }
    unmount(host);const key=canonical(id),root=document.createElement('section');
    root.className='nsdu'+(hooks.compact?' ns-compact':'');
    root.setAttribute('aria-label',(embedded?.title||title(key)||'SDU')+' · '+(hooks.display||'SDU1'));
    root.dataset.nsFigure=key;root.tabIndex=-1;
    const v={host,root,id:key,window:embedded,hooks:{...hooks,display:hooks.display||'SDU1'},events:new AbortController(),html:null};
    const state=session(v.hooks.display);
    if(key==='7-6'&&state.page!==key){
      const wm=globalThis.StudyApps?.windowManager;
      const who=v.hooks.pfdTarget==='CPFD'?'CPFD':'PPFD';
      if(wm?.panes(who).includes('pfw'))wm.select(who,'pfw');
    }
    if(connectVariants[key])state.connectView=key;
    if(state.page!==key||state.frame!==hooks.pageState){
      // The bezel and the enlarged view share a seat. Snapshot only when its history frame changes.
      if(state.frame)state.frame.nativePanel=Object.fromEntries(Object.keys(frameDefaults).map(k=>[k,structuredClone(state[k]??frameDefaults[k])]));
      pages.get(state.page)?.onLeave?.(read(state.page,{...v.hooks,pageState:state.frame}),key);
      const requestedRadio=state.findRadio;
      Object.assign(state,frameDefaults,{findRadio:requestedRadio},hooks.pageState?.nativePanel);
      state.message='';state.page=key;state.frame=hooks.pageState;
    }
    if(['5-77','5-95'].includes(key)&&state.catalog==null){
      const match=/^store:(active|standby:([0-2]))$/.exec(String(hooks.sub||''));
      const source=match&&(match[1]==='active'?memory.activePlan():standbyPlan(+match[2]));
      state.catalog=source?{mode:'store',source}:{};
      if(hooks.sub==='log')state.slot='log';
    }
    if(id==='4-19'&&!hooks.pageState?.nativePanel){state.findRadio='COM1';state.filter='Presets';}
    const options={signal:v.events.signal};
    root.addEventListener('click',e=>{
      const target=e.target.closest('[data-native-page]');
      if(target){e.stopPropagation();pages.get(key)?.onAction?.(target.dataset.nativePage,read(key,v.hooks),()=>refresh(host));return;}
      const button=e.target.closest('[data-ns]');if(!button)return;e.stopPropagation();guarded(v,button.dataset.ns);},options);
    root.addEventListener('input',e=>{
      const field=e.target.dataset.catalogField;if(field&&state.catalog)state.catalog[field]=e.target.value;
    },options);
    root.addEventListener('change',e=>{
      const {nativeChange}=e.target.dataset;
      if(nativeChange!==undefined){pages.get(key)?.onChange?.(nativeChange,e.target.value,read(key,v.hooks),()=>refresh(host));return;}
      const {nsChange}=e.target.dataset;if(!nsChange)return;const m=read(v.id,v.hooks);if(nsChange.startsWith('level:')){
        const r=nsChange.slice(6),level=Number(e.target.value),aux=globalThis.NavAux;
        if(aux?.state?.[r])aux.restore({...aux.state,[r]:{...aux.state[r],volume:level}});
        const seat=audioFor(m);seat.levels||={};seat.levels[r]=level;refresh();return;
      }if(nsChange==='volume'){guarded(v,'do:volume:'+e.target.value);return;}if(nsChange==='anchor')m.session.anchors[m.flight.selected]=e.target.value;broadcast(m.display);},options);
    root.addEventListener('keydown',e=>keydown(v,e),options);
    host.replaceChildren(root);views.set(host,v);
    if(key==='4-34'&&!state.findRadio.startsWith('NAV'))state.findRadio='NAV2';
    if(key==='4-11'&&!state.findRadio.startsWith('COM'))state.findRadio='COM1';
    paint(v);
    // Focus entry panes once so a physical keyboard can type immediately on enlargement.
    if(!hooks.compact&&(key==='5-82'||key==='5-112'||pageRadio[key]))root.focus({preventScroll:true});
    return true;
  }
  function refresh(host) {if(host){const v=views.get(host);if(v)paint(v);}else for(const v of views.values())paint(v);}
  let pendingFrame=null,previousPlan=null;
  function schedule(){if(pendingFrame===null)pendingFrame=requestAnimationFrame(()=>{pendingFrame=null;refresh();});}
  window.addEventListener('avionics-change',schedule);
  window.addEventListener('prime-pages-change',schedule);
  window.addEventListener('window-manager-change',schedule);
  window.addEventListener('scenario-change',schedule);
  window.addEventListener('panel-static-change',schedule);
  window.addEventListener('flight-change',e=>{
    const n=e.detail?.state;
    if(n?.position)try{memory.positionChanged(n.position,!['position','plan','navigation'].includes(e.detail.reason));}catch{}
    if(n&&e.detail?.reason==='plan'){
      if(previousPlan&&!n.mod&&JSON.stringify(previousPlan.route)===JSON.stringify(n.route)&&previousPlan.leg===n.activeLeg&&previousPlan.direct===n.direct&&previousPlan.changed){
        try{memory.logExecution(n.route);}catch{}
      }
      previousPlan=n.mod?{route:[...n.mod.route],leg:n.mod.leg,direct:n.mod.direct,changed:n.mod.direct!==n.direct||n.mod.leg!==n.activeLeg||JSON.stringify(n.mod.route)!==JSON.stringify(n.route)}:null;
    }else if(n&&!n.mod)previousPlan=null;
    schedule();
  });
  window.addEventListener('native-input',e=>{for(const v of views.values())if(!e.detail?.display||e.detail.display===v.hooks.display)paint(v);});
  return Object.freeze({...memory,standbyRoute:()=>[0,1,2].map(standbyPlan).find(x=>x?.route?.length)?.route?.slice()||[],has,canonical,title,mount,mountPage,mountWindow,registerPage,hasPage:id=>pages.has(canonical(id)),unmount,refresh,read,icon});
})();
