/* G3000 PRIME, PC-12 PRO, 190-03021-01 Rev. A. These instrument views use the
   shared local avionics state. Manual illustrations are never displayed by the UI. */
globalThis.GuideSystems = (() => {
  'use strict';
  const mounts = new WeakMap();
  const entries = {'Aircraft Systems':'3-3','Systems Summary':'3-3','System Summary':'3-3','PFD Settings':'2-8',Radar:'6-84','Weather Radar':'6-84',Traffic:'6-150',Checklists:'8-121'};
  const pads = {
    '7-16':['heading','Selected Heading'], '7-26':['course','Course'], '7-53':['course','Course'],
    '7-30':['altitude','Selected Altitude'], '7-33':['vs','Vertical Speed Select'], '7-36':['ias','Selected Speed']
  };
  const trafficPages = {'6-138':'','6-140':'filter','6-151':'filter','6-159':'','6-160':'menu','6-161':'status'};
  const radarPages = {'6-66':'menu','6-67':'confirm','6-68':'','6-69':'','6-84':'','6-85':'confirm','6-86':'menu','6-87':'','6-88':''};
  const listPages = {'8-117':'active','8-118':'groups','8-119':'procedures','8-120':'','8-121':'','8-122':'menu','8-123':'incomplete','8-124':'confirm'};
  const filters = ['Normal','Above','Below','Unrestricted'];
  const durationLabel = {30:'30SEC',60:'60SEC',120:'2MIN',300:'5MIN'};
  const trafficPrefs = {targets:false,flightIDs:false,plan:false};
  const eisPages=new Set(['1-5','1-23','3-1','3-2','3-5','3-6']);
  const aircraftPages=new Set([...eisPages,'3-3','3-4']);
  const systemTabs=new Map();
  const isSettings=id=>id==='2-8'||id==='7-7';
  const title=id=>aircraftPages.has(id)?(eisPages.has(id)?'Engine Indication System':'Aircraft Systems'):isSettings(id)?'PFD Settings':pads[id]?.[1]||(Object.hasOwn(trafficPages,id)?(id==='6-161'?'ADS-B Status':'Traffic'):Object.hasOwn(radarPages,id)?'Onboard Radar Map':Object.hasOwn(listPages,id)?'Checklists':null);
  const has = id => aircraftPages.has(id)||isSettings(id)|| [pads,trafficPages,radarPages,listPages].some(table=>Object.hasOwn(table,id));
  function element(parent,tag,className,content) {
    const node = document.createElement(tag);
    if(className) node.className=className;
    if(content!==undefined) node.textContent=content;
    parent.append(node); return node;
  }
  function button(parent,label,action,options={}) {
    const b=element(parent,'button',options.className||'gs-key',label);
    b.type='button'; b.disabled=options.disabled===true;
    if(options.name)b.setAttribute('aria-label',options.name);
    if(options.pressed!==undefined)b.setAttribute('aria-pressed',String(options.pressed));
    if(options.value!==undefined)element(b,'span','gs-val',options.value);
    if(action)b.addEventListener('click',action);
    return b;
  }
  function toolbar(parent,title,back) {
    const head=element(parent,'header','gs-bar');
    if(back){const b=button(head,'↶',back,{className:'gs-back',name:'Back'});const icon=globalThis.ManualSymbols?.controlLegend('Back');if(icon)b.innerHTML=icon;}
    element(head,'span','',title);
    return head;
  }
  function overlay(root,title,back,wide=false) {
    const shade=element(root,'div','gs-shade');
    const pane=element(shade,'section',wide?'gs-dialog gs-wide':'gs-dialog');
    pane.setAttribute('role','dialog');pane.setAttribute('aria-label',title);
    toolbar(pane,title,back);
    return element(pane,'div','gs-scroll');
  }
  function confirmation(root,text,cancel,okay) {
    const layer=element(root,'div','gs-shade gs-confirm');
    const dialog=element(layer,'section','gs-prompt');dialog.setAttribute('role','alertdialog');dialog.setAttribute('aria-label',text);
    element(dialog,'div','gs-question',text);
    const actions=element(dialog,'div','gs-actions');
    button(actions,'Cancel',cancel);button(actions,'OK',okay);
  }
  function drawCanvas(canvas,paint) {
    const rect=canvas.getBoundingClientRect();
    if(rect.width<1||rect.height<1)return;
    const dpr=Math.min(4,globalThis.devicePixelRatio||1);
    const width=Math.min(4096,Math.round(rect.width*dpr)),height=Math.min(4096,Math.round(rect.height*dpr));
    if(canvas.width!==width)canvas.width=width;
    if(canvas.height!==height)canvas.height=height;
    const ctx=canvas.getContext('2d');
    if(ctx){ctx.setTransform(width/rect.width,0,0,height/rect.height,0,0);paint(ctx,rect.width,rect.height);}
  }
  function mount(host,id,hooks={}) {
    if(!has(id))return false;
    unmount(host);
    if(Object.hasOwn(pads,id))return PfdReferenceWindow.mount(host,id,hooks);
    if(!hooks.systemsGroup&&(isSettings(id)||Object.hasOwn(listPages,id)||['3-3','3-4'].includes(id))&&/^SDU/.test(hooks.display||'')&&!hooks.systemsInsideSDU&&globalThis.NativeSDU?.mountWindow){
      const success=NativeSDU.mountWindow(host,{...hooks,id,title:title(id),ownsTitle:true},inside=>{
        mount(inside,id,{...hooks,systemsInsideSDU:true});
        return ()=>unmount(inside);
      });
      if(success)mounts.set(host,()=>NativeSDU.unmount(host));
      return success;
    }
    const holder=element(document.createDocumentFragment(),'section','gs-unit');
    host.replaceChildren(holder);holder.dataset.nativeId=id;holder.lang='en';
    const note=element(holder,'aside','gs-source-note');note.lang='pt-BR';
    const root=element(holder,'div','gs-face');
    const eisSeat=['CPFD','SDU2'].includes(hooks.display)?'CPFD':'PPFD';
    if(id==='3-5'){
      const actions=element(holder,'div','gs-eis-practice');
      actions.lang='pt-BR';
      button(actions,'Operar no cockpit',()=>{
        globalThis.Studio?.showEIS(hooks.display);
        const manager=globalThis.StudyApps?.windowManager;
        if(manager?.panes(eisSeat).includes('main')){
          manager.setContent(eisSeat,'main',eisCompanionApp);
          manager.select(eisSeat,'pfw');
        }
      });
    }
    let page=id==='1-5'?'expanded':trafficPages[id]??radarPages[id]??listPages[id]??'';
    let pending=id==='8-124'?'resetGroup':'MAN', previous='menu', referenceGroup=id==='8-124'?'Transit':null;
    let canvas,paint,raf=0,closed=false,gestureCount=0,lastState='',angleDraft=null;
    const hazard=globalThis.HazardApp, checklist=globalThis.ExtraApps?.panel;
    const is75=Number(id.split('-')[1])<84;
    const config=is75?'GWX75':'GWX8000';
    const prefs=hazard?.radarPrefs?.[config]||{auto:false,controls:true};
    const goto=(value)=>{page=value;render();};
    const exit=()=>hooks.back?.();
    function noteText(message) {note.textContent=message||'';note.hidden=!message;}
    function signature(){
      if(aircraftPages.has(id))return JSON.stringify([globalThis.AvionicsApp?.state?.systems,globalThis.AirframeSim?.indications?.(),globalThis.PrimePages?.state?.setup?.cabin,globalThis.FlightSuite?.state?.()?.route]);
      if(isSettings(id))return JSON.stringify([globalThis.DeckPFD?.config('PPFD'),globalThis.DeckPFD?.config('CPFD'),globalThis.AvionicsApp?.state?.baroSync]);
      if(Object.hasOwn(listPages,id))return JSON.stringify(checklist?.listState);
      return JSON.stringify([hazard?.state,prefs,trafficPrefs,globalThis.AvionicsApp?.state?.xpdrMode]);
    }
    function invalidate(){
      if(!raf&&!closed)raf=requestAnimationFrame(()=>{
        raf=0;if(!holder.isConnected){unmount(host);return;}
        if(gestureCount||(id==='3-5'&&!page)||lastState===signature()){redraw();return;}
        render();
      });
    }
    function refresh(){globalThis.dispatchEvent(new CustomEvent('panel-static-change'));render();}
    function redraw(){if(canvas&&paint)drawCanvas(canvas,paint);}
    function mapBase(title,draw) {
      const header=toolbar(root,title);
      if(['PPFD','MFD','CPFD'].includes(hooks.display)&&globalThis.StudyApps?.windows?.[hooks.display]){
        const w=globalThis.StudyApps.windows[hooks.display];
        button(header,'⤢',()=>globalThis.StudyApps.windowManager.setSplit(hooks.display,!w.split),{name:'Full / Split',className:'gs-expand'});
      }
      button(header,'☰',()=>goto('menu'),{name:title==='Traffic'?'Traffic Menu':'Onboard Radar Menu',className:'gs-menu-key'});
      const scope=element(root,'div','gs-scope');
      canvas=element(scope,'canvas');canvas.setAttribute('aria-label',title);paint=draw;
      return scope;
    }
    function showMenuRows(parent,rows){for(const [label,fn,options] of rows)button(parent,label,fn,options);}
    function traffic() {
      const s=hazard.state,mode=globalThis.AvionicsApp?.state?.xpdrMode||'Auto';
      const contacts=hazard.visibleTraffic(s,mode);
      const scope=mapBase('Traffic',(ctx,w,h)=>hazard.paintInstrument(ctx,w,h,'Traffic',trafficPrefs));
      const data=element(scope,'div','gs-traffic-data');
      element(data,'span','','HDG Up');
      element(data,'span','','Altitude Range\n'+s.filter);
      element(data,'span','',(id==='6-138'||id==='6-140'?'TCAS':'TAS')+'\n'+(['Auto','TA Only'].includes(mode)?'Operate':'Standby'));
      element(data,'span','','ADS: '+(s.adsb?'On':'Off'));
      const set=(key,value)=>{hazard.setControl(key,value);goto('menu');};
      const pick=dir=>{
        const at=contacts.findIndex(t=>t.id===s.selected);
        if(contacts.length)hazard.setControl('selected',contacts[(Math.max(-1,at)+dir+contacts.length)%contacts.length].id);
      };
      const arrows=parent=>{
        const row=element(parent,'div','gs-row');
        for(const [arrow,dir] of [['◀',-1],['▶',1]])button(row,arrow,()=>pick(dir),{name:dir===1?'Next target':'Previous target',disabled:!trafficPrefs.targets||!contacts.length});
        if(parent!==scope&&parent.className!=='gs-targets')button(row,'CAVS Target',null,{disabled:true});
        return row;
      };
      if(trafficPrefs.targets){const foot=element(scope,'div','gs-targets');if(s.selected)element(foot,'span','',s.selected);arrows(foot);}
      bindRange(scope,'trafficRange',[5,10,20,40]);
      if(!page)return;
      const pane=overlay(root,page==='status'?'ADS-B Status':'Traffic Menu',()=>goto(page==='status'?'menu':''));
      if(page==='status'){
        const rows=[['Traffic Sources','Status'],['GTS','—'],['Source In Use','—'],['Application','Status'],['Airborne (AIRB)','—'],['Surface (SURF)','—'],['Airborne Traffic Alerts','—'],['TIS-B/ADS-R','Status'],['TIS-B/ADS-R Coverage','—']];
        for(const [label,value] of rows){const line=element(pane,'div','gs-status-line',label);element(line,'b','',value);}
        noteText('O simulador não recebe dados de equipamento para os campos de status ADS-B.');return;
      }
      button(pane,'Target Selection',()=>{trafficPrefs.targets=!trafficPrefs.targets;if(!trafficPrefs.targets)hazard.setControl('selected','');refresh();},{pressed:trafficPrefs.targets});
      arrows(pane);
      const selector=(key,label,value,values,convert=x=>x)=>{
        button(pane,label,()=>goto(page===key?'menu':key),{value,pressed:page===key});
        if(page===key){
          const choices=element(pane,'div','gs-choices');
          for(const v of values)button(choices,convert(v),()=>set(key,v),{pressed:convert(v)===value});
        }
      };
      selector('filter','Altitude Range',s.filter,filters);
      selector('vector','Traffic Motion Vector',s.vector,['Off','Absolute','Relative']);
      selector('duration','Traffic Vector Duration',durationLabel[s.duration],[30,60,120,300],v=>durationLabel[v]);
      button(pane,'CAVS Advisory Distance',null,{disabled:true});
      button(pane,'Flight IDs',()=>{trafficPrefs.flightIDs=!trafficPrefs.flightIDs;refresh();},{pressed:trafficPrefs.flightIDs});
      button(pane,'Active Flight Plan',()=>{trafficPrefs.plan=!trafficPrefs.plan;refresh();},{pressed:trafficPrefs.plan});
      button(pane,'ADS-B',()=>{hazard.setControl('adsb',!s.adsb);render();},{pressed:s.adsb});
      button(pane,'ADS-B Status',()=>goto('status'));
    }
    function bindRange(surface,key,values) {
      const points=new Map();let lastDistance=0;
      const distance=()=>{const [a,b]=points.values();return Math.hypot(a.x-b.x,a.y-b.y);};
      function step(direction){
        const current=values.indexOf(hazard.state[key]);const index=Math.max(0,Math.min(values.length-1,current+direction));
        if(index!==current)hazard.setControl(key,values[index]);
      }
      surface.addEventListener('wheel',e=>{e.preventDefault();step(Math.sign(e.deltaY));},{passive:false});
      surface.addEventListener('pointerdown',e=>{if(e.target!==canvas)return;surface.setPointerCapture?.(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY});gestureCount=points.size;if(points.size===2)lastDistance=distance();});
      surface.addEventListener('pointermove',e=>{if(!points.has(e.pointerId))return;points.set(e.pointerId,{x:e.clientX,y:e.clientY});if(points.size!==2)return;const d=distance();if(lastDistance>0&&Math.abs(d-lastDistance)>24){step(d>lastDistance?-1:1);lastDistance=d;}});
      for(const ev of ['pointerup','pointercancel'])surface.addEventListener(ev,e=>{points.delete(e.pointerId);gestureCount=points.size;lastDistance=0;if(!gestureCount)invalidate();});
    }
    function radar(){
      const s=hazard.state,standby=s.radarMode==='Standby',automatic=!standby&&prefs.auto;
      const scope=mapBase('Onboard Radar Map',(ctx,w,h)=>hazard.paintInstrument(ctx,w,h,'Weather Radar',{auto:automatic}));
      bindRange(scope,'radarRange',[10,20,40,80,160,320]);
      const adjust=(key,amount)=>hazard.setControl(key,s[key]+amount);
      if(!standby&&prefs.controls&&!automatic){
        for(const [key,title,delta,read] of [['tilt','Tilt',.25,Math.abs(s.tilt).toFixed(2)+'°'+(s.tilt<0?' DN':s.tilt>0?' UP':'')],['gain','Gain',1,s.gain.toFixed(1)]]){
          const bar=element(scope,'div','gs-radar-adjust gs-'+key);
          button(bar,'▲',()=>adjust(key,delta),{name:title+' up'});element(bar,'span','',title);element(bar,'b','',read);
          if(key==='gain'&&!s.cal)button(bar,'CAL',()=>hazard.setControl('cal',true));
          button(bar,'▼',()=>adjust(key,-delta),{name:title+' down'});
        }
        const bottom=element(scope,'div','gs-sector');
        button(bottom,'Sector',()=>hazard.setControl('sector',s.sector===40?90:40),{pressed:s.sector===40});
        button(bottom,'◀',()=>adjust('azimuth',-2),{name:'Bearing left',disabled:s.sector===90});
        element(bottom,'span','','L  Bearing  R\n'+Math.abs(s.azimuth)+'°'+(s.azimuth<0?' L':s.azimuth>0?' R':''));
        button(bottom,'▶',()=>adjust('azimuth',2),{name:'Bearing right',disabled:s.sector===90});
      }
      const applyMode=value=>{
        prefs.auto=value==='Auto';hazard.setControl('radarMode',value==='STBY'?'Standby':value==='Auto'||standby?'Weather':s.radarMode);
        goto('menu');
      };
      const chooseMode=value=>{
        if(value!=='STBY'&&standby&&globalThis.FlightDeck?.state?.onGround!==false){pending=value;goto('confirm');}
        else applyMode(value);
      };
      if(!page)return;
      const pane=overlay(root,'Onboard Radar Menu',()=>goto(''));
      element(pane,'div','gs-caption','Mode');
      const row=element(pane,'div','gs-segment');
      const active=standby?'STBY':automatic?'Auto':'MAN';
      for(const mode of is75?['STBY','MAN']:['STBY','Auto','MAN'])button(row,mode,()=>chooseMode(mode),{pressed:active===mode});
      const pair=element(pane,'div','gs-row');
      button(pair,'Controls',()=>{prefs.controls=!prefs.controls;refresh();},{pressed:prefs.controls,disabled:standby||automatic});
      if(!is75)button(pair,'Vertical WX',null,{disabled:true});
      button(pane,'Display Mode',()=>{hazard.setControl('radarMode',s.radarMode==='Ground Map'?'Weather':'Ground Map');render();},{value:s.radarMode==='Ground Map'?'GND Map':'Weather',disabled:standby||automatic});
      if(!is75)button(pane,'Turbulence',null,{disabled:true});
      button(pane,'WX WATCH',null,{disabled:true});
      button(pane,'Map Settings',null,{disabled:true});
      if(page==='confirm')confirmation(root,'CAUTION:\nActivating radar on ground. Read and follow all safety precautions.\nContinue activating radar?',()=>goto('menu'),()=>applyMode(pending));
    }
    function lists(){
      const l=checklist.listState, groups=checklist.printedLists;
      const names=g=>g==='Active CAS'?[]:(groups[g]||[]);
      const supported=(g,n)=>g==='Normal'&&n==='Cockpit 4-4-1-01';
      const valid=supported(l.group,l.name), complete=valid&&checklist.listComplete();
      const rec=checklist.listRecord();
      const pct=(group,name)=>{if(!supported(group,name))return '';const r=checklist.listRecord(group,name);return checklist.listComplete(group,name)?'100%':r.priorChecked?'96%':!r.lastChecked?'0%':'';};
      const header=toolbar(root,'Checklists',hooks.systemsInsideSDU&&hooks.canGoBack?.()?exit:null);
      button(header,'☰',()=>goto('menu'),{name:'Checklists Menu',className:'gs-menu-key'});
      const selects=element(root,'div','gs-list-select');
      button(selects,'Group',()=>goto('groups'),{value:l.group});
      const selected=button(selects,l.name||'Procedure',()=>goto(l.group==='Active CAS'?'active':'procedures'),{className:'gs-procedure-key'});
      element(selected,'small','gs-pct',pct(l.group,l.name));
      if(valid){
        const item=button(root,'',()=>{l.touched=true;checklist.listAction('last');render();},{className:'gs-list-item',name:'GEN 1, GEN 2, CABIN BUS, ON',pressed:rec.lastChecked});
        element(item,'span','gs-box',rec.lastChecked?'☑':'☐');
        element(item,'span','','GEN 1, GEN 2, CABIN BUS');element(item,'span','gs-response','ON');
        element(root,'div','gs-end','- - - - -  END  - - - - -');
        const foot=element(root,'div','gs-list-foot');
        element(foot,'div',complete?'gs-complete':'',complete?'Procedure Complete':'Incomplete');
        if(complete)button(foot,'Next Procedure',()=>{const options=names(l.group),next=options[options.indexOf(l.name)+1];if(next)checklist.chooseProcedure(l.group,next);render();});
      }
      if((page===''&&!valid)||page==='info')noteText('O guia mostra os nomes dos procedimentos e o último item de Cockpit. O conteúdo integral depende da base de checklists instalada na aeronave.');
      const back=()=>goto(['info','incomplete'].includes(page)?'menu':'');
      const select=(g,n)=>{checklist.chooseProcedure(g,n);goto('');};
      const startConfirm=op=>{pending=op;referenceGroup=null;previous='menu';goto('confirm');};
      if(!page)return;
      if(page==='groups'||page==='procedures'||page==='active'||page==='incomplete'||page==='info'){
        const titles={groups:'Group',procedures:'Procedure',active:'Active CAS',incomplete:'Incomplete Procedures',info:'Checklist Info'};
        const pane=overlay(root,titles[page],back,true);
        if(page==='groups'){
          for(const g of ['Active CAS','Normal','Transit','Unannunciated','PFW Warning'])button(pane,g,()=>{checklist.chooseGroup(g);if(g==='Active CAS')l.name='';goto('');},{pressed:l.group===g});
        }else if(page==='procedures'){
          button(pane,'Filter',null,{value:'All',disabled:true});
          element(pane,'div','gs-caption',l.group);
          for(const n of names(l.group))button(pane,n,()=>select(l.group,n),{pressed:l.name===n});
        }else if(page==='incomplete'){
          for(const g of Object.keys(groups))for(const n of names(g)){
            const r=checklist.listState.records[g+'|'+n];
            if(supported(g,n)&&r&&(r.lastChecked||r.priorChecked)&&!checklist.listComplete(g,n))
              button(pane,g,()=>select(g,n),{value:n});
          }
        }
        return;
      }
      const pane=overlay(root,'Checklists Menu',back);
      showMenuRows(pane,[
        ['Check All Current Procedure',()=>startConfirm('checkAll'),{disabled:!valid}],
        ['Reset Current Procedure',()=>startConfirm('reset'),{disabled:!valid}],
        ['Show Incomplete Procedures',()=>goto('incomplete')],
        ['Reset All Procedures Current Group',()=>startConfirm('resetGroup')],
        ['Checklist Info',()=>goto('info')]
      ]);
      if(page==='confirm'){
        const g=referenceGroup||l.group;
        const caption={checkAll:'Check All Current Procedure?',reset:'Reset Current Procedure?',resetGroup:'Reset All Procedures '+g+' Group?'};
        confirmation(root,caption[pending],()=>goto(previous),()=>{
          if(pending==='resetGroup'&&g!==l.group){
            for(const n of names(g)){const r=checklist.listRecord(g,n);r.lastChecked=false;r.priorChecked=false;}
          }else {l.touched=true;checklist.listAction(pending);}
          referenceGroup=null;refresh();goto('');
        });
      }
    }
    function instrumentBackground(){
      if(hooks.systemsInsideSDU||!globalThis.CockpitPanel?.paintInstrument)return false;
      const backing=element(root,'div','gs-underlay');
      canvas=element(backing,'canvas');canvas.setAttribute('aria-hidden','true');paint=(c,w,h)=>globalThis.CockpitPanel.paintInstrument(c,w,h,'PFD',hooks.pfdTarget||hooks.display||'PPFD');
      backing.addEventListener('click',exit);
      return true;
    }
    let startAtFigure=true;
    function pfdSettings(){
      const target=hooks.pfdTarget||(/^SDU/.test(hooks.display||'')?globalThis.StudyApps?.windowManager?.focus?.().display:hooks.display)||'PPFD';
      const side=['CPFD','SDU2'].includes(target)?'CPFD':'PPFD',cfg=globalThis.DeckPFD.config(side);
      const seat=side==='CPFD'?'copilot':'pilot';
      const backdrop=instrumentBackground();
      const panel=element(root,'div','gs-setting-frame'+(backdrop?' gs-popout':''));
      toolbar(panel,page==='angle'?'Flight Path Angle Reference':'PFD Settings',()=>page==='angle'?goto(''):exit());
      const scroll=element(panel,'div','gs-settings gs-scroll');
      function changed(){globalThis.Studio?.refresh();refresh();}
      function choices(parent,items,selected,apply){
        const row=element(parent,'div','gs-segment');
        for(const label of items)button(row,label,()=>{apply(label);changed();},{pressed:label===selected});
      }
      function toggle(parent,label,key,disabled=false){
        button(parent,label,()=>{cfg[key]=!cfg[key];changed();},{className:'gs-key gs-lamp',pressed:!disabled&&!!cfg[key],disabled});
      }
      function section(label){return element(scroll,'h4','gs-section-rule',label);}
      if(page==='angle'){
        const input=element(scroll,'input','gs-angle-field');
        input.setAttribute('aria-label','Flight Path Angle');input.type='number';input.step='0.1';input.min='-10';input.max='10';input.value=angleDraft??String(cfg.fpa||0);input.addEventListener('input',()=>{angleDraft=input.value;});
        button(scroll,'Enter',()=>{const angle=Number(input.value);if(!input.value||!input.checkValidity()||!Number.isFinite(angle))return input.reportValidity();cfg.fpa=angle;angleDraft=null;changed();goto('');});
        return;
      }
      section('Synthetic Vision');
      choices(scroll,['Off','On'],cfg.svt==='Off'?'Off':'On',v=>{cfg.svt=v==='On'?'Terrain':'Off';cfg.fpm=v==='On'||cfg.fdFormat==='Flight Path';});
      const landmarks=element(scroll,'div','gs-row gs-landmarks');
      toggle(landmarks,'Runway Locator','runwayLocator',cfg.svt==='Off');toggle(landmarks,'Airport Signs','signs',cfg.svt==='Off');
      section('Flight Director');
      element(scroll,'div','gs-mode-title','Mode');
      choices(scroll,['Single Cue','Dual Cue','Flight Path'],cfg.fdFormat,v=>globalThis.DeckPFD.setFlightDirector(side,v));
      section('Flight Path Marker');
      const marker=element(scroll,'div','gs-row');
      toggle(marker,'Speed Error','speedError',!cfg.fpm);toggle(marker,'Acceleration Caret','accelCaret',!cfg.fpm);
      section('Flight Path Angle Reference');
      choices(scroll,['Off','Auto','Manual'],cfg.fpaMode,v=>{cfg.fpaMode=v;cfg.angle=v!=='Off';});
      button(scroll,'Flight Path Angle',()=>{angleDraft=null;goto('angle');},{value:Number(cfg.fpa||0).toFixed(1)+'°',disabled:cfg.fpaMode!=='Manual'});
      section('Horizon Heading');toggle(scroll,'Horizon Heading','horizonHeading');
      section('Altimeter');const alt=element(scroll,'div','gs-row');
      button(alt,'BARO Sync',()=>{globalThis.AvionicsApp.act('baro-sync',{seat});changed();},{className:'gs-key gs-lamp',pressed:globalThis.AvionicsApp.state.baroSync});
      toggle(alt,'Meters Overlay','metersOverlay');
      section('Other Settings');const other=element(scroll,'div','gs-row');
      button(other,'CDI Sync',()=>{globalThis.FigurePFD.dispatch('cdiSync',{...hooks,pfdTarget:side});changed();},{className:'gs-key gs-lamp',pressed:!!cfg.cdiSync});
      button(other,'Wind',()=>{cfg.wind=cfg.wind==='Off'?'Option 1':'Off';changed();},{className:'gs-key gs-lamp',pressed:cfg.wind!=='Off'});
      if(startAtFigure){requestAnimationFrame(()=>{if(scroll.isConnected)scroll.scrollTop=Math.max(0,landmarks.offsetTop-scroll.offsetTop-.18*scroll.clientHeight);});startAtFigure=false;}
    }
    let selectedSystem=hooks.pageState?.systemTab||(id==='1-5'?'Fuel':id==='3-4'?'ECS':systemTabs.get(hooks.display)||'ECS'),elevationDraft=null,overviewSplit=false;
    let eisCompanionApp='Map',mapStatusHost=null;
    function openEisApp(app,options={}) {
      if(globalThis.Studio?.open)globalThis.Studio.open(app,eisSeat,options);
      else hooks.open?.(app,options);
    }
    function region(node,x,y,width,height) {
      Object.assign(node.style,{left:x+'px',top:y+'px',width:width+'px',height:height+'px'});
    }
    function pfdKeys(pfw,companions){
      const hit=(label,action)=>button(pfw,'',action,{name:label,className:'gs-instrument-touch'});
      const com=hit('Active COM',()=>{
        const crew=eisSeat==='CPFD'?'copilot':'pilot';
        const radio=globalThis.AvionicsApp?.state.audio?.[crew]?.mic;
        if(radio)openEisApp(radio);
      });
      const controls=[
        [com,0,0,85,31],
        [hit('PFD Menu',()=>openEisApp('PFD Menu',{fig:'U56-1'})),608,0,32,31],
        [hit('AFCS',()=>openEisApp('AFCS',{fig:'7-1'})),193,0,218,30],
        [hit('Selected Speed',()=>openEisApp('AFCS',{fig:'7-36'})),111,43,63,23,1.45],
        [hit('Selected Altitude',()=>openEisApp('AFCS',{fig:'7-30'})),441,43,65,23,1.45],
        [hit('Selected Heading',()=>openEisApp('AFCS',{fig:'7-16'})),215,214,43,34,1.72],
        [hit('Altimeter',()=>openEisApp('Altimeter')),441,182,58,23,1.45],
        [hit('CDI · NAV Source',()=>AvionicsApp.act('cycle-cdi',{seat:eisSeat==='CPFD'?'copilot':'pilot'})),214,347,43,26,1.72],
        [hit('Bearing Pointers',()=>openEisApp('Navigation')),53,325,123,45],
        [hit('Barometric Minimums',()=>openEisApp('Minimums')),375,200,53,20,1.45],
        [hit('Timer',()=>{
          const pages=globalThis.PrimePages;
          const timer=pages?.state.timers.find(t=>t.id===(eisSeat==='CPFD'?'pfd2':'pfd1'));
          if(!timer)return;
          if(timer.started||!timer.elapsed)pages.timing.toggle(timer);else pages.timing.reset(timer);
          redraw();
        }),577,373,63,15]
      ];
      companions.push(()=>{
        const {width,height}=pfw.getBoundingClientRect(),sx=width/640,sy=height/400;
        if(!sx||!sy)return;
        for(const [key,x,y,w,h,limit=1] of controls){
          const spread=Math.max(1,Math.min(limit,sy/sx));
          region(key,(303+(x-303)*spread)*sx,y*sy,w*spread*sx,h*sy);
        }
      });
    }
    function touchMap(scope,companions) {
      const suite=globalThis.FlightSuite,overlay=globalThis.MapOverlayStatus;
      const touch=(name,action)=>button(scope,'',action,{name,className:'gs-instrument-touch'});
      const layers=()=>suite?.state?.()?.layers||{};
      mapStatusHost=scope;
      const surface=touch('Navigation Map',event=>{
        const previous=scope.querySelector('.map-radial-anchor');
        if(previous){previous.remove();surface.focus({preventScroll:true});return;}
        const {left,top,width,height}=surface.getBoundingClientRect();
        if(!width||!height)return;
        const u=event.detail?(event.clientX-left)/width:.5,v=event.detail?(event.clientY-top)/height:.5;
        const hit=suite?.mapHit?.(u,v,width,height);
        if(!hit)return;
        const pane=element(scope,'div','map-radial-anchor');
        const w=Math.min(235,width),h=Math.min(185,height);
        region(pane,Math.max(0,Math.min(width-w,u*width-w/2)),Math.max(0,Math.min(height-h,v*height-h/2)),w,h);
        suite.mountRadial(pane,hit,eisSeat,()=>{pane.remove();surface.focus({preventScroll:true});});
      });
      surface.style.inset='0';
      suite?.bindMapRange?.(surface,step=>{suite.changeMapRange(step);redraw();});
      const orientation=touch('Map Orientation',()=>{suite?.cycleOrientation?.();redraw();});
      const status=touch('Overlay Status Detail',()=>overlay?.open(scope,layers,{origin:status}));
      companions.push(()=>{
        const {width,height}=scope.getBoundingClientRect();
        const size=suite?.orientationBox?.(width,height);
        orientation.hidden=!size;
        if(size)region(orientation,0,0,...size);
        const chip=overlay?.layout(width,suite?.mapViewportHeight?.(height)??height,layers());
        status.hidden=!chip;
        if(chip)region(status,chip.x,chip.y,chip.w,chip.h);
      });
    }
    function eisMfw(face,companions,companion){
      const side=element(face,'section','gs-eis-mfw gs-eis-live-mfw');
      const app=eisCompanionApp;
      const bar=toolbar(side,app==='Weather Radar'?'Onboard Radar Map':app);
      const menu=button(bar,'☰',()=>{
        if(app==='Map'){
          const {width,height}=side.getBoundingClientRect();
          globalThis.MapPaneMenu?.open(side,{x:0,y:0,w:width,h:height},eisSeat,menu);
        }else if(app==='Traffic')openEisApp(app,{fig:'6-160'});
        else if(app==='Weather Radar')openEisApp(app,{fig:'6-86'});
        else openEisApp(app,{live:true});
      },{className:'gs-menu-key',name:app+' menu'});
      const menuSymbol=globalThis.ManualSymbols?.markup('Menu');
      if(menuSymbol)menu.innerHTML=menuSymbol;
      const scope=element(side,'div','gs-eis-live-scope');
      companion(app,scope,eisSeat);
      if(app==='Map')touchMap(scope,companions);
      else {
        const operate=button(scope,'',()=>openEisApp(app,{live:true}),{name:'Open '+app,className:'gs-instrument-touch'});
        operate.style.inset='0';
      }
      const dock=element(side,'nav','gs-eis-dock');
      dock.setAttribute('aria-label','MFW');
      const apps=['Map','Traffic','Weather Radar','Charts','Apps'];
      const keys=apps.map(name=>{
        const key=button(dock,name,()=>{
          if(name==='Apps'){openEisApp('MFW Apps',{live:true});return;}
          if(name===eisCompanionApp)return;
          eisCompanionApp=name;render();
        },{name,className:'gs-dock-icon'});
        if(name===app)key.setAttribute('aria-current','page');
        const symbol=globalThis.ManualSymbols?.markup(name);
        if(symbol)key.innerHTML=symbol;
        return key;
      });
      companions.unshift(()=>{
        const {width,height}=side.getBoundingClientRect();
        const frame=globalThis.CockpitPanel?.mapPane?.frame(0,0,width,height,true);
        if(!frame)return;
        region(bar,...frame.title);
        region(menu,...frame.menu);
        region(scope,...frame.body);
        region(dock,...frame.footer);
        frame.buttons.forEach(([x,y,w,h],i)=>region(keys[i],x-frame.footer[0],y-frame.footer[1],w,h));
      });
    }
    function aircraft(){
      const a=globalThis.AvionicsApp,s=a.state.systems,plant=globalThis.AirframeSim?.state||{};
      const io=globalThis.AirframeSim?.indications?.()||{},f=globalThis.FlightSuite?.state?.()||{},summary=globalThis.SystemSummary;
      const isSDU=hooks.systemsInsideSDU||/^SDU/.test(hooks.display||'')||id==='3-4';
      const groups=['Engine','Fuel','Electrical','ECS'];
      const number=(value,digits=0)=>Number.isFinite(value)?value.toFixed(digits):'––';
      function val(parent,label,value,unit='',className=''){
        const item=element(parent,'div','gs-sys-value '+className);element(item,'small','',label);
        const n=element(item,'strong',String(value).includes('–')?'gs-missing':'',value);if(unit)element(n,'small','',unit);
        return item;
      }
      function act(command,args={}){a.act(command,args);render();}
      function drawGroup(parent,g){
        if(g==='Engine'){button(parent,'Prop Low Speed',()=>act('prop-low'),{className:'gs-key gs-lamp',pressed:!!s.propLowSpeed});}
        if(g==='Fuel'){
          const contents=element(parent,'div','gs-fuel-synoptic');
          for(const side of ['L','R']){
            const col=element(contents,'div','gs-fuel-tank');
            element(col,'span',io['pump'+side]?'gs-pump gs-pump-on':'gs-pump',side+' Pump');
            const value=s['fuel'+side],sideScale=element(col,'div','gs-tank-scale gs-tank-'+side);
            const gauge=element(sideScale,'div','gs-tank-column');
            gauge.setAttribute('role','meter');gauge.setAttribute('aria-label',side+' fuel quantity');gauge.setAttribute('aria-valuemin','0');gauge.setAttribute('aria-valuemax','1334');
            if(Number.isFinite(value)&&value>=0&&value<=1450){
              const displayed=Math.min(1334,value);gauge.setAttribute('aria-valuenow',String(displayed));
              const liquid=element(gauge,'i','gs-tank-liquid');liquid.style.height=(100*displayed/1334)+'%';
              const pointer=element(liquid,'i','gs-tank-pointer');pointer.style.color=value===0?'#d65045':value<=120?'#eab749':'#81bb65';
            }else element(gauge,'i','gs-missing','×');
            element(sideScale,'span','gs-tank-half','½');
            element(col,'small','',side+' '+number(s['fuel'+side])+' LB');
          }
          const readings=element(contents,'div','gs-fuel-values');
          val(readings,'QTY',number(s.fuelL+s.fuelR),'LB');val(readings,'FF',number(io.fuelFlow),'LB/H');
          val(readings,'END',summary.endurance(s.fuelL+s.fuelR,io.fuelFlow),'H:M');val(readings,'Used',number(s.fuelUsed),'LB');
          button(readings,'Fuel Reset',()=>act('fuel-reset'));val(readings,'TEMP',number(io.fuelTemp),'°C');
        }
        if(g==='Electrical'){
          const grid=element(parent,'div','gs-batteries');
          for(const i of [1,2]){
            const col=element(grid,'div','gs-battery');
            val(col,'BAT '+i,number(io['bat'+i],1),'V');
            val(col,'',number(io.batAmps),'A');
            const energy=element(col,'div','gs-energy');element(energy,'small','','Energy');
            const bar=element(energy,'div','gs-energy-scale'),charge=plant['battery'+i];
            bar.setAttribute('role','meter');bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');bar.setAttribute('aria-label','BAT '+i+' Energy');
            if(Number.isFinite(charge)){bar.setAttribute('aria-valuenow',String(Math.round(charge*100)));element(bar,'i','').style.width=(Math.min(1,Math.max(0,charge))*100)+'%';}
            val(col,'TEMP',number(io['batteryTemp'+i]),'°C');
          }
          for(const i of [1,2]){
            const row=element(grid,'div','gs-generator');
            val(row,'GEN '+i,number(io['gen'+i],1),'V');val(row,'',number(io['amps'+i]),'A');
          }
        }
        if(g==='ECS'){
          const controls=element(parent,'div','gs-row');
          const elevation=summary.destinationElevation(s,f),dest=f.route?.at(-1);
          button(controls,s.elevMode+' ELEV',()=>{elevationDraft=String(s.fieldElev);goto('elevation');},{value:(s.elevMode==='FMS'&&dest?dest+' ':'')+number(elevation)+' FT',disabled:s.elevMode!=='MAN'});
          button(controls,'ELEV Mode',()=>act('elev-mode',{value:s.elevMode==='MAN'?'FMS':'MAN'}),{value:s.elevMode});
          button(controls,'Low CAB',()=>act('low-cab'),{className:'gs-key gs-lamp',pressed:!!s.lowCab});
          const readings=element(parent,'div','gs-ecs-readings');
          val(readings,'CAB ALT',number(io.cabinAltitude),'FT');val(readings,'ΔP',number(io.differentialPressure,2),'PSI');
          val(readings,'CAB Rate',number(io.cabinRate),'FPM');val(readings,'U-FLR',number(io.underfloorTemp),'°C');
          const bars=element(parent,'div','gs-temp-controls');
          for(const [label,key] of [['CKPT TEMP','cockpitTemp'],['CAB TEMP','cabinTemp']]){
            const col=element(bars,'div','');val(col,label,summary.tempLabel(s[key]));
            const bar=element(col,'div','gs-temp-bar');
            const less=()=>act('temp',{key,value:s[key]-1}),more=()=>act('temp',{key,value:s[key]+1});
            button(bar,'◀︎',less,{name:label+' decrease',disabled:s[key]<=15});
            const scale=element(bar,'input','gs-temp-slider');scale.type='range';scale.min=15;scale.max=27;scale.step=1;scale.value=s[key];scale.setAttribute('aria-label',label);
            scale.addEventListener('change',()=>act('temp',{key,value:Number(scale.value)}));
            button(bar,'▶︎',more,{name:label+' increase',disabled:s[key]>=27});
            const ticks=element(col,'small','gs-temp-ticks');element(ticks,'span','',summary.temperature(15).value);element(ticks,'span','',summary.temperature(27).value);
          }
        }
      }
      const eisView=eisPages.has(id),reversion=id==='3-5'||id==='3-6';
      if(hooks.systemsGroup){
        const group=element(root,'section','gs-system-group gs-expanded-group');
        drawGroup(group,hooks.systemsGroup);
      }else if(eisView){
        const standalone=id==='3-2'||id==='3-6';
        const face=element(root,'div','gs-eis-layout'+(standalone?' gs-eis-alone':'')+(reversion?' gs-eis-reversion':'')+(id==='1-23'&&!overviewSplit?' gs-eis-single':''));
        const companions=[];
        function companion(kind,tag,display,canResize=true){
          const c=element(tag,'canvas','gs-companion-canvas');c.setAttribute('aria-label',kind);
          companions.push(()=>drawCanvas(c,(ctx,w,h)=>globalThis.CockpitPanel?.paintInstrument(ctx,w,h,kind,display,canResize)));
        }
        if(id==='3-5'){
          const pfw=element(face,'section','gs-reversion-pfw');companion('PFD',pfw,eisSeat,false);pfdKeys(pfw,companions);
        }
        const column=element(face,'div','gs-eis-column');
        canvas=element(column,'canvas');canvas.setAttribute('aria-label','Engine Indication System');
        const buttons=groups.map(g=>{
          const hit=button(column,'',()=>{const isOpen=selectedSystem===g&&page==='expanded';selectedSystem=g;goto(isOpen?'':'expanded');},{name:g,className:'gs-eis-hit'});
          hit.setAttribute('aria-haspopup','dialog');hit.setAttribute('aria-expanded',String(selectedSystem===g&&(page==='expanded'||page==='elevation')));return hit;
        });
        paint=(ctx,w,h)=>{
          const mode=reversion?'reversionary':'normal';
          summary.paint(ctx,w,h,a.state,globalThis.FlightSuite?.state?.(),mode);
          summary.regions(w,h,mode).forEach(([x,y,w,h],i)=>Object.assign(buttons[i].style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'}));
          companions.forEach(draw=>draw());
        };
        if(id==='3-5')eisMfw(face,companions,companion);
        else if(!standalone){
          const apps=id==='1-5'?['Map','Traffic']:id==='3-1'?['Map','Charts']:id==='1-23'&&overviewSplit?['Map',globalThis.StudyApps?.windows?.MFD?.second||'Charts']:['Map'];
          for(const app of apps){
            const side=element(face,'section','gs-eis-mfw');const bar=toolbar(side,app);
            if(id==='1-23')button(bar,'⤢',()=>{overviewSplit=!overviewSplit;globalThis.StudyApps?.windowManager?.setSplit('MFD',overviewSplit);render();},{name:'Full / Split',className:'gs-expand'});
            button(bar,'☰',()=>{if(app==='Map')hooks.open?.('Map Menu',{live:true});else hooks.open?.(app);},{className:'gs-menu-key',name:app+' menu'});
            if(app==='Charts')element(side,'span','gs-chart-unavailable','No Available Charts');
            else companion(app,side,'MFD');
            const footer=element(side,'div','gs-eis-dock');
            for(const key of ['Map','Traffic','Weather','Charts','Apps']){
              const item=button(footer,key,()=>hooks.open?.(key==='Apps'?'MFW Apps':key),{name:key,className:'gs-dock-icon'});
              if(key===app)item.setAttribute('aria-current','page');
              const symbol=globalThis.ManualSymbols?.markup(key);
              if(symbol)item.innerHTML=symbol;
            }
          }
        }
        if(page==='expanded'||page==='elevation'){
          const content=overlay(root,selectedSystem==='ECS'?'Environment':selectedSystem,()=>goto(''));
          content.parentNode.parentNode.className+=' gs-eis-expanded'+(standalone?' gs-eis-detached':'')+(reversion?' gs-eis-right':'');
          drawGroup(content,selectedSystem);
        }
      }else{
        const head=toolbar(root,'Aircraft Systems',isSDU&&hooks.canGoBack?.()?exit:null);
        if(!isSDU)button(head,'⤢',()=>{const display=hooks.display||'MFD',manager=globalThis.StudyApps?.windowManager,state=globalThis.StudyApps?.windows?.[display];if(state)manager?.setSplit(display,!state.split);},{name:'Full / Split',className:'gs-expand'});
        if(isSDU){
          const tabs=element(root,'nav','gs-system-tabs');
          for(const g of groups)button(tabs,g,()=>{selectedSystem=g;systemTabs.set(hooks.display,g);if(hooks.pageState)hooks.pageState.systemTab=g;goto('');},{pressed:g===selectedSystem});
        }
        const scroll=element(root,'div','gs-systems-content gs-scroll'+(isSDU?' gs-system-tabcontent':''));
        for(const g of isSDU?[selectedSystem]:groups){
          const group=element(scroll,'section','gs-system-group');
          if(!isSDU)element(group,'h4','gs-section-rule',g==='ECS'?'Environment':g);
          drawGroup(group,g);
        }
        if(!isSDU){const footer=element(root,'div','gs-sys-footer');button(footer,'▦',()=>hooks.open?.('Apps'),{className:'gs-menu-key',name:'Apps'});}
      }
      if(page==='elevation'){
        const back=()=>goto(eisView?'expanded':'');
        const content=overlay(root,'Destination Elevation',back,true);
        const input=element(content,'input','gs-angle-field');input.type='number';input.min=-1000;input.max=15000;input.step=1;input.value=elevationDraft;input.required=true;input.setAttribute('aria-label','Destination Elevation');
        input.addEventListener('input',()=>{elevationDraft=input.value;});
        button(content,'Enter',()=>{if(!input.reportValidity())return;act('field-elev',{value:input.value});back();});
      }
    }
    function render(){
      if(closed)return;
      const active=root.contains(document.activeElement)?document.activeElement:null;
      const focusId=active&&(active.getAttribute('aria-label')||active.textContent);
      const scroll=root.querySelector('.gs-scroll')?.scrollTop||0;
      if(mapStatusHost){globalThis.MapOverlayStatus?.close(mapStatusHost);mapStatusHost=null;}
      root.replaceChildren();noteText('');canvas=null;paint=null;
      if(aircraftPages.has(id))aircraft();
      else if(isSettings(id))pfdSettings();
      else if(Object.hasOwn(listPages,id))lists();
      else if(Object.hasOwn(trafficPages,id))traffic();
      else radar();
      const target=root.querySelector('.gs-scroll');if(target)target.scrollTop=scroll;
      if(focusId)Array.from(root.querySelectorAll('button:not(:disabled)')).find(b=>(b.getAttribute('aria-label')||b.textContent)===focusId)?.focus({preventScroll:true});
      lastState=signature();redraw();
    }
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(redraw):null;
    observer?.observe(root);
    const events=['panel-static-change','avionics-change','airframe-change','prime-pages-change'];
    if(id==='3-5')events.push('flight-change','prime-timer-tick','guidance-change','scenario-change');
    for(const ev of events)globalThis.addEventListener(ev,invalidate);
    const dispose=()=>{
      closed=true;observer?.disconnect();if(raf)cancelAnimationFrame(raf);
      if(mapStatusHost)globalThis.MapOverlayStatus?.close(mapStatusHost);
      for(const ev of events)globalThis.removeEventListener(ev,invalidate);
    };
    if(hooks.systemsGroup)hooks.onRefresh?.(()=>{if(page!=='elevation')invalidate();});
    mounts.set(host,dispose);render();return true;
  }
  function mountKeypad(host,id,hooks={}){
    if(!Object.hasOwn(pads,id))return false;
    unmount(host);return PfdReferenceWindow.mount(host,id,hooks,true);
  }
  function unmount(host){globalThis.PfdReferenceWindow?.unmount(host);const dispose=mounts.get(host);if(dispose){dispose();mounts.delete(host);}}
  return {has,title,entry:name=>entries[name]||null,trafficPrefs,mount,mountKeypad,unmount};
})();
