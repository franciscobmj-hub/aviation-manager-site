(() => {
  const $=id=>document.getElementById(id);
  const dialog=$("instrument");
  const groups=[
    ["Displays e ajustes",[
      ["Window Manager","Divisão e conteúdo das três telas","Window Manager"],["PFD Settings","BARO, fontes, mínimos e bugs","Barometric"],["Initialization","Origem, destino e dados iniciais","Initializing the system"],["System Setup","Unidades, brilho e perfis","Crew Profiles"],["Timers & Events","Cronômetro e marcações","Timer"]]],
    ["Navegação e desempenho",[
      ["Map","Mapa e posição do cenário","map"],["Mapa da figura 4-2","Exemplo interativo de Olathe no MFD","MFW"],["Flight Plan","Plano ativo e MOD, catálogo e espera","flight plan"],["Direct-To","Direto a partir da posição atual","Direct-To"],["Procedures","Cartas brasileiras e procedimentos do cenário","approach"],["Waypoint Info","Informações e pontos mais próximos","Nearest"],["PERF","Pesos, combustível e planejamento","weight"],["Trip Statistics","Etapas, tempos e distâncias registradas","Trip Statistics"]]],
    ["Comunicações e vigilância",[
      ["Radios","COM e NAV ativo/standby","tuning"],["ADF & DME","Sintonia do ADF e seleção de DME HOLD","ADF/DME Tuning"],["NAV Receivers","Sinais de VOR, localizador e glide slope do cenário","NAV Frequency Tuning"],["Audio","Microfone, monitor e volume","Audio"],["Transponder","Código, modo e IDENT","Transponder"],["Datalink","CPDLC e ACARS simulados","CPDLC"],["Connectivity","Conexões e bases de dados","Bluetooth"]]],
    ["Motor, automação e ambiente",[
      ["Aircraft Systems","Motor, combustível, elétrica e ECS","Aircraft Systems"],["Sensor Status","Seleção e falhas simuladas de sensores","Sensors"],["Reversionary Mode","Perda de display e configuração remanescente","Reversionary Mode"],["AFCS","FD, AP e referências selecionadas","Flight Director"],["Advanced AFCS","Modos laterais e verticais","AFCS Modes"],["AFCS Alerts","Alertas, anúncios e sobrevelocidade do AFCS","AFCS Annunciations and Alerts"],["AFCS Abnormal","Esforço nos servos e descida de emergência","Abnormal Operation"],["Autothrottle","Modos e indicações do AT","Autothrottle"],["Hazard","Seleção de sensores do cenário","Hazard Avoidance"],["Weather Radar","Controles e retorno sintético","Weather Radar"],["Terrain","Exibição de terreno","Terrain"],["Traffic","Tráfego e filtros","Traffic"]]],
    ["Referências de cabine",[
      ["Charts","Cartas didáticas e SafeTaxi","charts"],["Checklists","Listas eletrônicas de estudo","checklist"],["Scratch Pad","Anotações da SDU",""],["Manual","Índice completo e prática por comando",""]]]
  ];
  groups.push(["Páginas da SDU",[
    ["PFD Menu","Menu do PFW e ajuste de instrumentos","PFD Menu"],["HSI Settings","Mapa do HSI, orientação e CDI","HSI Settings"],["Wind","Indicação de vento e condições do cenário","Wind Data"],["SDU Apps","FMS, Connect, Systems e Settings & Tools","SDU Apps"],["MFW Apps","Aplicativos da janela multifunção","Apps Window"],
    ...["Nearest","User Waypoints","Fix List","Weight & Fuel","PERF VNAV","Takeoff Assistant","Emergency Return","Landing PERF","PERF Comparison","Sensor Settings","Crew Profiles","Databases","Brightness","Touchscreen","System Tests","Avionics Info","Messages","Event Marker","Timers & Messages"].map(n=>[n,"Abrir página de estudo",n])
  ]],["Equipamentos e serviços do cenário",[
    ...["Intercom","CPDLC","AFCS CPDLC","COM Abnormal","Datalink Status","ESP","ACARS","Phone","Contacts","Position Reports","Connection Settings","SXM Radio","Datalink Weather","ACARS Weather","Lightning","Vertical Situation Display","Inhibits","Alert Settings","SurfaceWatch","Data Logging","Video"].map(n=>[n,"Controles do cenário local",n])
  ]],["Comandos físicos",[
    ...["Electrical Panel","Fuel Pumps","Engine Controls","Power & Flaps","Trim & Flaps","Landing Gear","Parking Brake","External Lights","Ice Protection","Circuit Breakers","Display Lighting","Standby Instruments"].map(n=>[n,"Comando no painel do PC-12 PRO",n])
  ]]);
  const entries=groups.flatMap(g=>g[1]);const ref=Object.fromEntries(entries.map(x=>[x[0],x[2]]));
  const baseTitles={"Poster Finder":"Localizar no pôster","Figure Atlas":"Telas e figuras do manual","Hazard":"Hazard Avoidance","PERF":"PERF · Weight & Fuel","AFCS":"Automatic Flight Control","Panel Bench":"Condições da bancada","Radios":"Audio & Radios","Apps":"Aplicativos do cockpit"};
  const aliases={"Engine":"Aircraft Systems","EIS":"Aircraft Systems","NAV/COM":"Radios","PFD":"PFD Settings","Traffic Map":"Traffic","Weather":"Weather Radar","Checklists":"Checklists"};
  let current=null,display="SDU1",manualMounted=false;
  const escape=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function catalog(host,q=""){
    const t=q.toLowerCase().trim();host.innerHTML="";
    for(const [label,items] of groups){
      const subset=items.filter(x=>!t||x.join(' ').toLowerCase().includes(t));if(!subset.length)continue;
      const section=document.createElement('section');section.className='cataloggroup';
      const title=document.createElement('h3');title.textContent=label;section.append(title);
      const wrap=document.createElement('div');wrap.className='packs';
      for(const [name,desc] of subset){const b=document.createElement('button');b.type='button';b.className='catalogbutton';b.dataset.open=name;b.textContent=baseTitles[name]||name;const s=document.createElement('small');s.textContent=desc;b.append(s);wrap.append(b)}
      section.append(wrap);host.append(section);
    }
    if(!host.children.length){const p=document.createElement("p");p.className="hint";p.textContent="Nenhum aplicativo com esse nome. Consulte os procedimentos no Pilot’s Guide.";host.append(p)}
  }
  function catalogSearch(host){
    const inp=document.createElement("input");inp.type="search";inp.placeholder="Buscar função, sistema ou comando";inp.className="searchfield";inp.setAttribute("aria-label","Buscar função");
    const dest=document.createElement("div");dest.style.marginTop="15px";host.replaceChildren(inp,dest);inp.oninput=()=>catalog(dest,inp.value);catalog(dest);
  }
  function buildInventory(host) {
    const map=Object.fromEntries(Object.entries(Coverage.sections).map(([id,info])=>[id,info[0]]));
    const holder=document.createElement("details");holder.className="coverage";const summary=document.createElement("summary");
    summary.textContent="Cobertura por seção do Pilot’s Guide";holder.append(summary);
    const note=document.createElement("p");note.className="hint";note.textContent="Abra uma seção no guia ou experimente o módulo indicado. O texto de cada linha identifica a parte reproduzida no simulador.";holder.append(note);
    let section=null;
    for(const [level,title,page] of ManualData.outline) {
      if(level===1){section=document.createElement("details");section.className="coverageRow";const h=document.createElement("summary");h.textContent=title;section.append(h);holder.append(section)}
      if(level!==2||!section)continue;
      const row=document.createElement("div");row.className="covItem";const label=document.createElement("span");label.textContent=title;row.append(label);
      const read=document.createElement("button");read.className="smallbtn";read.textContent="Guia · p. "+(page-20);read.onclick=()=>tab("guide",page);row.append(read);
      const id=title.match(/^([0-9]+[.][0-9]+)/)?.[1]||title;
      if(id&&Coverage.sections[id]){const small=document.createElement('small');small.textContent=(map[id]?'Simulação parcial · ':'Consulta ao guia · ')+Coverage.sections[id][1];label.append(small);}
      if(map[id]){const open=document.createElement("button");open.className="smallbtn";open.dataset.open=map[id];open.textContent=map[id];row.append(open)}
      section.append(row);
    }
    host.prepend(holder);
  }
  const sessions = Object.fromEntries(["SDU1","SDU2","PPFD","CPFD","MFD"].map(id=>[id,{stack:[],appsFigure:'U58-1'}]));
  const pages = {};
  let currentFrame=null, opener=null, suppressed=false, practiceContext=null;
  const isSDU=id=>id==="SDU1"||id==="SDU2";
  const appHome=id=>isSDU(id)?"SDU Apps":id==="MFD"?"MFW Apps":"PFD Menu";
  const remember=()=>{if(currentFrame&&dialog.open)currentFrame.scroll=dialog.scrollTop;};
  function releasePage(host){
    if(!host)return;
    CockpitPanel.unmountMfw?.(host);globalThis.ManualMapExample?.unmount?.(host);
    NativeInstrument.unmount(host);NativeCharts.unmount(host);
    host.replaceChildren();
  }
  function close(){
    if(!dialog.open)return;
    practiceContext=null;remember();dialog.close();releasePage($("appBody"));document.body.classList.remove("console-open");
    const session=sessions[display];
    if(isSDU(display)&&currentFrame!==session.physicalFrame){
      const index=session.stack.indexOf(session.physicalFrame);
      if(index>=0){session.stack.splice(index+1);currentFrame=session.physicalFrame;pages[display]=currentFrame.name;CockpitPanel.setPage?.(display,currentFrame.name);}
    }
    syncPhysical(display);
    if(opener?.isConnected)opener.focus({preventScroll:true});
    requestAnimationFrame(refresh);
  }
  function tab(name,query){
    if(!["cockpit","brasil","apps","guide"].includes(name))name="cockpit";
    close();
    for(const key of ["cockpit","brasil","apps","guide"]){$(key+"-view").hidden=key!==name;
      const btn=document.querySelector('[data-tab="'+key+'"]');if(key===name)btn.setAttribute("aria-current","page");else btn.removeAttribute("aria-current")}
    if(name==="brasil")window.BrPanel.show();
    if(name==="guide"&&(!manualMounted||query!==undefined)){ManualApp.mount($("manual"),query);manualMounted=true}
    if(name==="cockpit")requestAnimationFrame(refresh);
    if(location.hash!=="#"+name){try{history.replaceState(null,"","#"+name)}catch{}}
  }
  const flightNames=["Map","Flight Plan","Direct-To","Waypoint Info","Waypoints","Nearest","User Waypoints","Fix List","Procedures","Departure","Arrival","Approach","Departures","Arrivals","Approaches","SID","STAR"];
  const views=["Map","Flight Plan","Traffic","Terrain","Weather Radar","Datalink Weather","Lightning","Vertical Situation Display","Charts","Aircraft Systems","Video"];
  function hasEditor(name){
    if(!name)return false;
    if(name==="Airway Entry"||name==="Map Menu"||name==="Mapa da figura 4-2")return true;
    if([PrimePages,AirframeSim,AfcsAbnormal,AFCSLink,DeckPFD,DeckComms,MissionApps].some(mod=>mod.handles?.(name)))return true;
    if(AvionicsApp.appNames.includes(aliases[name]||name)||flightNames.includes(name))return true;
    return ['Apps','Figure Atlas','Window Manager','Sensor Status','Reversionary Mode','AFCS Alerts','NAV Receivers','ADF & DME','Passenger Audio','PFD Settings','Speed Bugs','Minimums','Altimeter','Navigation','EIS','Engine','Fuel','Electrical','ECS','Pilot Audio','Copilot Audio','COM1','COM2','NAV1','NAV2','Weather Radar','Terrain','Traffic','Hazard','Advanced AFCS','Autothrottle','Datalink','Connectivity','Charts','Checklists','SafeTaxi','CPDLC','ACARS','EIS Display Mode','PFW Display Mode','Scratch Pad','Panel Bench'].includes(name);
  }
  const native=(id)=>Boolean(id&&globalThis.NativeInstrument?.has(id));
  const namedFigure={'SXM Radio':'8-111','Subscription Services':'8-110'};
  const pageId=frame=>frame.options?.fig||(!frame.options?.live&&namedFigure[frame.name])||globalThis.GuideFlightPlan?.home(frame.name)||globalThis.GuideDeparturePerf?.entry(frame.name)||globalThis.GuideTraffic?.entry(frame.name)||globalThis.GuideLanding?.entry(frame.name)||globalThis.GuidePosition?.entry(frame.name)||(!frame.options?.live&&(globalThis.GuideDatabases?.entry(frame.name)||globalThis.GuidePfdEntries?.entry(frame.name)||globalThis.GuideInit?.entry(frame.name)||globalThis.GuideTrip?.entry(frame.name)||globalThis.GuideTimers?.entry(frame.name)||globalThis.GuideSettings?.entry(frame.name)||globalThis.GuideFMS?.home(frame.name)||globalThis.GuideSystems?.entry(frame.name)||PanelScreens.home(frame.name)));
  const operators=new Set(['Airway Entry','Charts','SafeTaxi','Map Menu','Mapa da figura 4-2']);
  function embeddedModule(name){
    return PrimePages.handles(name)||DeckPFD.handles(name)||AirframeSim.handles(name)||['Sensor Status','Reversionary Mode','Window Manager','Passenger Audio','Scratch Pad','AFCS Alerts','NAV Receivers','ADF & DME','Hazard','Weather Radar','Terrain','Traffic','Datalink','Connectivity','Checklists','CPDLC','ACARS','Advanced AFCS','Autothrottle'].includes(name)||AvionicsApp.appNames.includes(aliases[name]||name)||DeckComms.handles(name)||MissionApps.handles(name)||AFCSLink.handles(name)||AfcsAbnormal.handles(name);
  }
  const studyPages=new Set(['Prática no painel','Mapa da figura 4-2','Panel Bench']);
  function isPhysicalPage(frame){
    if((AirframeSim.handles(frame.name)&&!PrimePages.handles(frame.name))||PanelScreens.owner(pageId(frame))==='GMC')return false;
    return !studyPages.has(frame.name)&&(native(pageId(frame))||operators.has(frame.name)||embeddedModule(frame.name)||hasEditor(frame.name));
  }
  const appsTabs=['U58-1','U60-1','U61-1','U62-1'];
  const canonical=id=>globalThis.NativeSDU.canonical?.(id)||id;
  const launcher=id=>appsTabs.includes(canonical(id))||['8-32','8-53','4-66'].includes(id);
  function footerFor(frame,session){
    if(frame.footer)return frame.footer;
    const id=canonical(pageId(frame));
    if(launcher(id)||frame.name==='SDU Apps')return 'Apps';
    if(['1-31','7-6'].includes(id))return 'Window Manager';
    if(frame.name==='Initialization'||id==='1-58'||id==='5-173')return 'Initialization';
    if(/PERF|Weight & Fuel|Takeoff Assistant|Emergency Return|Landing Data/.test(frame.name))return 'PERF VNAV';
    if(frame.name==='Procedures'||id==='5-154')return 'PROC';
    if(frame.name==='Flight Plan'||globalThis.GuideFlightPlan?.has(id))return 'Flight Plan';
    return session.stack.at(-2)?.footer||'Apps';
  }
  function visibleKey(host,scope,selector){
    return [...scope.querySelectorAll(selector)].find(el=>!el.disabled&&el.getClientRects().length&&
      !el.closest('[hidden],[inert]')&&host.contains(el));
  }
  function activeOverlay(host){
    if(!host)return null;
    return [...host.querySelectorAll('dialog[open],[role="dialog"],[role="alertdialog"],.map-pane-menu')]
      .reverse().find(el=>el.getClientRects().length&&!el.closest('[hidden],[inert]'));
  }
  function returnControl(host,localOnly=false){
    if(!host)return null;
    const overlay=activeOverlay(host);
    if(!overlay&&localOnly)return null;
    const scope=overlay||host;
    const button=visibleKey(host,scope,'button[data-sdu-back],button[aria-label="Back" i],button[aria-label="Voltar" i],button[data-ns="back"]');
    if(button||!overlay)return button;
    return visibleKey(host,scope,'button[aria-label="Cancel" i],button[data-action="cancel"],button[data-ns$=":cancel"]')||
      [...overlay.querySelectorAll('button')].find(el=>!el.disabled&&el.getClientRects().length&&!el.closest('[hidden],[inert]')&&/^(Cancel|Cancelar|No)$/i.test(el.textContent.trim()));
  }
  function returnFromSurface(seat,inline=false){
    const host=inline?CockpitPanel.nativeHost(seat):$('appBody');
    const control=returnControl(host);
    if(control){control.click();return;}
    if(!activeOverlay(host))back(seat,inline);
  }
  function normalTitle(id,fallback){return id&&NativeInstrument.title?.(id)||baseTitles[fallback]||fallback;}
  function makeHooks(seat,frame,compact){
    const session=sessions[seat];
    const openPage=(app,opt={})=>open(app,seat,{...opt,inline:compact});
    const toFigure=(id,opt={})=>openFigure(id,seat,opt.routeSeat!==false,{...(frame.options.pfdTarget?{pfdTarget:frame.options.pfdTarget}:{}),...opt,inline:compact});
    const studyStatus=text=>{if(dialog.open&&display===seat)$('footStatus').textContent=text;};
    const activateFooter=(name,id)=>{
      const target=name==='Apps'?session.appsFigure:id;
      if(canonical(pageId(session.stack.at(-1)))===canonical(target))return;
      toFigure(target,{routeSeat:false,sduFooter:name});
    };
    const selectAppsTab=id=>{
      if(!launcher(id))return;
      if(canonical(pageId(session.stack.at(-1)))===canonical(id))return;
      toFigure(id,{routeSeat:false,replaceFrame:launcher(pageId(frame)),sduFooter:'Apps'});
    };
    const returnToFigure=(id,opt={})=>{
      const previous=session.stack.at(-2);
      if(previous&&canonical(pageId(previous))===canonical(id)){back(seat,compact);return;}
      toFigure(id,opt);
    };
    return {display:seat,compact,studyStatus,activateFooter,selectAppsTab,returnToFigure,
      restoring:Boolean(frame.restoring),pageState:frame.pageState||={},
      viewState:(frame.viewStates||={})[compact?'panel':'dialog']||={},
      footerActive:frame.footer,canGoBack:()=>session.stack.length>1,example:frame.options.example===true,pfdTarget:frame.options.pfdTarget,sub:frame.options.sub,getState,refresh,canOperate:hasEditor,
      focusLabel:frame.options.focusLabel,reference:page=>tab('guide',page),
      expand:()=>open(appHome(seat),seat,{resume:true}),
      back:()=>back(seat,compact),
      open:openPage,figure:toFigure,
      operate:(app,opt={})=>openPage(app,{...opt,live:opt.live??(app===frame.name||Boolean(opt.bug||opt.receiver||opt.sub))}),
      step:(id,screen,label)=>{practiceContext={id};openFigure(screen,seat,true,{focusLabel:label});}
    };
  }
  function mountSduPage(host,seat,frame,compact){
    const id=pageId(frame),hooks=makeHooks(seat,frame,compact);
    if(native(id)&&frame.name!=='Airway Entry')return NativeInstrument.mount(host,id,hooks);
    return NativeSDU.mountWindow(host,{...hooks,id:'app-'+frame.name,title:baseTitles[frame.name]||frame.name,ownsTitle:false},inner=>{
      const surface=document.createElement('div');surface.className='sdu-module-content';inner.append(surface);
      if(frame.name==='Airway Entry')NativeAirway.mount(surface,hooks);
      else if(['Charts','SafeTaxi'].includes(frame.name))NativeCharts.mount(surface,{...hooks,safeTaxi:frame.name==='SafeTaxi'});
      else renderModule(surface,frame,hooks);
      return ()=>NativeCharts.unmount(surface);
    });
  }
  function syncPhysical(seat){
    const frame=sessions[seat].stack.at(-1);
    if(isSDU(seat)&&frame===currentFrame&&isPhysicalPage(frame)&&!unavailableForSeat(seat))showPhysical(seat,frame,true);
  }
  function showPhysical(seat,frame,redraw=false){
    const host=CockpitPanel.nativeHost?.(seat);
    if(!host||!isSDU(seat)||!isPhysicalPage(frame))return;
    if(!redraw&&sessions[seat].physicalFrame===frame)return;
    sessions[seat].physicalFrame=frame;
    releasePage(host);mountSduPage(host,seat,frame,true);
    CockpitPanel.useNative?.(seat,true);
  }
  function paintCNS(){
    const a=AvionicsApp.state;
    $("cns1").textContent=a.com1.active;$("cns2").textContent=a.com2.active;$("cnsXpdr").textContent=a.xpdrCode;
    for(const b of dialog.querySelectorAll("[data-seat]"))b.setAttribute("aria-pressed",String(b.dataset.seat===display));
  }
  function mirrorFlightPlan(seat,frame){
    const id=pageId(frame),plan=globalThis.GuideFlightPlan?.has(id);
    if(!isSDU(seat)&&!(seat==='MFD'&&plan))return;
    if(frame.options.example&&id==='5-183')globalThis.GuideProcedures?.mirrorEmergency(seat);
    else if(plan)globalThis.GuideProcedures?.clearMirror();
    else if(!(frame.options.example&&globalThis.GuideProcedures?.planFigure(id)))return;
    const manager=StudyApps.windowManager,windows=StudyApps.windows;
    let panes=manager.panes('MFD').filter(p=>p!=='pfw');
    if(!panes.length&&!manager.offline('MFD')&&windows.MFD.pfwMode&&!manager.reversionCause()){
      manager.setSplit('MFD',true);panes=manager.panes('MFD').filter(p=>p!=='pfw');
    }
    if(!panes.length)return;
    const existing=panes.find(p=>windows.MFD[p==='second'?'second':'app']==='Flight Plan');
    const selected=windows.MFD.selectedMfw;
    manager.setContent('MFD',existing||(panes.includes(selected)?selected:panes[0]),'Flight Plan');
  }
  function open(raw,which,options={}){
    const seat=sessions[which]?which:display;
    if(raw==='Figure Atlas')return tab('guide');
    if(raw==='Poster Finder'||raw==='Manual')return tab('guide');
    const names={Apps:appHome(seat),Pairing:'Connectivity',CNS:'Audio',EIS:'Aircraft Systems',Weather:'Weather Radar','Display Settings':'PFD Settings','Lightning Detection':'Lightning','POS Reports':'Position Reports','System Summary':'Aircraft Systems'};
    const name=names[raw]||raw,session=sessions[seat],stack=session.stack;
    if(!dialog.open&&$('guide-view').hidden===false)tab('cockpit');
    const {inline=false,resume=false,replaceFrame=false,sduFooter,...settings}=options;
    if(isSDU(seat)&&name==='Aircraft Systems'&&!settings.fig&&!settings.live)settings.fig='3-4';
    if(isSDU(seat)&&name==='SDU Apps'&&!settings.fig&&!resume)settings.fig=session.appsFigure;
    const previous=stack.at(-1),candidate={name,options:settings};
    if(globalThis.GuideFlightPlan?.has(pageId(candidate)))globalThis.GuideProcedures?.clearMirror();
    const equivalent=previous&&previous.name===name&&JSON.stringify(previous.options)===JSON.stringify(settings);
    if(!resume||!previous){
      const sameLauncher=isSDU(seat)&&previous&&launcher(pageId(previous))&&launcher(pageId(candidate));
      if(!equivalent&&(replaceFrame||sameLauncher)&&stack.length)stack.pop();
      if(!stack.length&&name!==appHome(seat))stack.push({name:appHome(seat),options:{},footer:'Apps'});
      if(!equivalent||!stack.length)stack.push(candidate);
      if(stack.length>80)stack.splice(1,1);
    }
    const frame=stack.at(-1);
    frame.restoring=Boolean(resume||equivalent);
    frame.footer=sduFooter||footerFor(frame,session);
    if(isSDU(seat)&&launcher(pageId(frame)))session.appsFigure=canonical(pageId(frame));
    pages[seat]=frame.name;CockpitPanel.setPage?.(seat,frame.name);
    showPhysical(seat,frame);
    mirrorFlightPlan(seat,frame);
    if(inline&&isSDU(seat)&&isPhysicalPage(frame)&&(!dialog.open||display!==seat))return;
    if(!dialog.open)opener=document.activeElement;
    remember();
    if(dialog.open&&display!==seat)syncPhysical(display);
    display=seat;show(frame);
  }
  function openFigure(id,seat=display,routeSeat=false,extra={}){
    const row=PanelScreens.lookup(id);if(!row)return;
    if(id==='5-113'&&!globalThis.GuideFMS?.has(id))return open('Airway Entry',seat,extra);
    const route=NativeInstrument.route?.(id);
    if(route?.fig&&route.fig!==id)return openFigure(route.fig,seat,routeSeat,extra);
    if(route?.app)return open(route.app,routeSeat?PanelScreens.surface(id,seat):seat,{...extra,...route.options});
    if(!native(id)){
      return tab('guide',row[2]);
    }
    const target=routeSeat?PanelScreens.surface(id,seat):seat;
    if(PanelScreens.owner(id)==='GMC')CockpitPanel.focus('afcs');
    return open(PanelScreens.descriptor(id)?.module||NativeInstrument.title(id),target,{...extra,fig:id});
  }
  function openPractice(id){
    practiceContext=null;
    if(Number.isInteger(id)&&ManualData.workflows[id])open('Prática no painel',display,{work:id,live:true});
  }
  function back(seat=display,inline=false){
    const stack=sessions[seat].stack;
    if(stack.length<=1){if(!inline)return close();return;}
    remember();stack.pop();return open(appHome(seat),seat,{resume:true,inline});
  }
  const unavailableForSeat=seat=>!AirframeSim.powered(seat)||ScenarioApp.state.failedDisplay===seat||PrimePages.isCleaning(seat);
  function unavailable(page){
    if(page==="Panel Bench"||page==="Prática no painel"||AirframeSim.handles(page)||["Poster Finder","Figure Atlas","Reversionary Mode","Sensor Status","Touchscreen"].includes(page))return false;
    return !AirframeSim.powered(display)||ScenarioApp.state.failedDisplay===display||PrimePages.isCleaning(display);
  }
  function show(frame){
    const requested=frame.name;const seatForFrame=display;
    let name=requested;
    const trainingRef={"Mapa da figura 4-2":155,"Map Menu":243,"AFCS Abnormal":724,"AFCS Alerts":722,"ADF & DME":188,"NAV Receivers":178};
    const fig=pageId(frame);
    const normalPane=!isSDU(display)&&!frame.options.fig&&!frame.options.mfwEditor&&!frame.options.sub&&!frame.options.live&&['Map','Traffic','Weather Radar','Charts'].includes(requested);
    const normalApps=!isSDU(display)&&!frame.options.fig&&requested==='MFW Apps';
    const figureRow=fig&&PanelScreens.lookup(fig);
    const guidePage=figureRow?.[2]||trainingRef[requested]||PrimePages.catalog?.[requested]||DeckComms.refs[requested]||AFCSLink.refs[requested]||DeckPFD.refs[requested]||MissionApps.refs[requested];
    if(!["Poster Finder","Figure Atlas"].includes(name))CockpitPanel.activate?.();
    if(views.includes(name)&&!isSDU(display)){
      const id=display;
      const manager=StudyApps.windowManager;
      const available=manager.panes(id), selected=StudyApps.windows[id]?.selectedMfw;
      const key=available.includes(selected)&&selected!=='pfw'?selected:available.find(p=>p!=='pfw');
      if(key)manager.setContent(id,key,name);
    }
    currentFrame=frame;current=requested;suppressed=unavailable(requested);pages[display]=requested;CockpitPanel.setPage?.(display,requested);
    const previous=$('appBody');releasePage(previous);
    const host=document.createElement('div');host.id='appBody';previous.replaceWith(host);
    const sduPage=isSDU(display)&&isPhysicalPage(frame);
    dialog.classList.toggle('with-native-screen',Boolean(sduPage||normalPane||normalApps||native(fig)||operators.has(requested)));
    dialog.classList.toggle('native-sdu-screen',sduPage);
    $('appTitle').textContent=normalPane?(requested==='Weather Radar'?'Onboard Radar Map':requested):normalApps?'Apps':normalTitle(fig,requested);
    $("sourceDisplay").textContent=fig&&PanelScreens.owner(fig)==='GMC'?'GMC 730 / AFCS':"G3000 PRIME / "+display;
    $("footStatus").textContent=fig==='8-73'&&frame.options.example?'Exemplo da figura 8-73 · dados do manual':/^(CPDLC|ACARS)$/.test(name)?'Comunicações simuladas localmente':'Cockpit de familiarização';$("backApp").disabled=sessions[display].stack.length<2;
    $("appChooser").hidden=false;$("referenceApp").hidden=["SDU Apps","MFW Apps","Poster Finder","Figure Atlas","Scratch Pad"].includes(name);
    if(!dialog.open)dialog.show();
    document.body.classList.add("console-open");paintCNS();
    const dbReview=$('reviewDatabase');
    dbReview.hidden=!['1-55','1-56'].includes(fig)||frame.options.example===true;
    dbReview.disabled=PrimePages.state.database.reviewed;
    dbReview.textContent=dbReview.disabled?'Status das bases revisado':'Registrar revisão das bases';
    dbReview.onclick=()=>{PrimePages.reviewDatabase();dbReview.disabled=true;dbReview.textContent='Status das bases revisado';};
    if(frame.options.example&&globalThis.GuideDatabases?.has(fig))$('footStatus').textContent='Exemplo do manual · '+(fig.startsWith('U820-')?'Tabela 8-4':'Figura '+fig);
    if(frame.options.example&&['5-201','5-203','5-220'].includes(fig))$('footStatus').textContent='Exemplo interativo do manual · Figura '+fig;
    if(frame.options.example&&(globalThis.GuideProcedures?.has(fig)||globalThis.GuideDeparturePerf?.has(fig)||globalThis.GuideTraffic?.has(fig)||globalThis.GuideFlightPlan?.has(fig)))$('footStatus').textContent='Exemplo do manual · Figura '+fig;
    if(fig==='3-5')$('footStatus').textContent='Figura 3-5 · indicações da bancada';
    updateDiagramLink();
    const returnPractice=$("returnPractice");returnPractice.hidden=!practiceContext||requested==='Prática no painel';
    returnPractice.onclick=()=>{if(practiceContext)openPractice(practiceContext.id);};
    $('referenceApp').onclick=()=>tab('guide',typeof guidePage==='number'?guidePage:ref[requested]||requested);
    if(suppressed){
      const screen=document.createElement('div');screen.className='native-page';screen.innerHTML='<h3>Display indisponível · '+display+'</h3><p>Confira a alimentação, o modo de limpeza e as falhas selecionadas no cenário.</p><button data-open="Electrical Panel">Abrir painel elétrico</button> <button data-open="Reversionary Mode">Ver cenário de displays</button>';
      host.replaceChildren(screen);frame.launcher=null;return;
    }
    dialog.scrollTop=frame.scroll||0;
    const screenHooks=makeHooks(seatForFrame,frame,false),hooks=screenHooks;
    if(sduPage)mountSduPage(host,display,frame,false);
    else if(normalPane)CockpitPanel.mountMfw(host,requested,hooks);
    else if(normalApps)MfwApps.mount(host,hooks);
    else if(requested==='Prática no painel')PanelPractice.mount(host,frame.options.work,screenHooks);
    else if(requested==='Airway Entry')NativeAirway.mount(host,screenHooks);
    else if(['Charts','SafeTaxi'].includes(requested)&&!native(fig))NativeCharts.mount(host,{...hooks,safeTaxi:requested==='SafeTaxi'});
    else if(native(fig)){
      NativeInstrument.mount(host,fig,screenHooks);
    }else renderModule(host,frame,hooks);
    $("referenceApp").onclick=()=>tab("guide",typeof guidePage==="number"?guidePage:ref[requested]||requested);
    dialog.scrollTop=frame.scroll||0;refresh();
  }
  function renderModule(host,frame,hooks){
    const requested=frame.name,display=hooks.display;
    let name=requested;
    const radio=["COM1","COM2","NAV1","NAV2"].includes(name);
    const system=["Engine","Fuel","Electrical","ECS"].includes(name);
    if(["Speed Bugs","Altimeter","Navigation","Minimums"].includes(requested))name="PFD Settings";
    else if(["Pilot Audio","Copilot Audio"].includes(requested))name="Audio";
    else if(radio)name="Radios";else if(system)name="Aircraft Systems";else name=aliases[name]||name;
    if(requested==="Mapa da figura 4-2"){
      ManualMapExample.mount(host,hooks);
      hooks.studyStatus("Exemplo de Olathe · figura 4-2, pág. 135 do Pilot’s Guide");
    }else if(requested==="Map Menu"){
      const holder=document.createElement("div");holder.className="map-pane-menu-standalone";host.append(holder);
      MapPaneMenu.mount(holder,hooks.back);
    }else if(PrimePages.handles(requested))PrimePages.mount(host,requested,hooks);
    else if(requested==="AFCS Alerts")AfcsAlerts.mount(host);
    else if(requested==="NAV Receivers")RadioNav.mount(host,frame.options.receiver);
    else if(requested==="ADF & DME")NavAux.mount(host);
    else if(AfcsAbnormal.handles(requested))AfcsAbnormal.mount(host,requested,hooks);
    else if(AFCSLink.handles(requested))AFCSLink.mount(host,requested);
    else if(DeckPFD.handles(requested))DeckPFD.mount(host,requested,hooks.pfdTarget||display);
    else if(requested==="Passenger Audio")DeckComms.mount(host,"Intercom","Passenger");
    else if(DeckComms.handles(requested))DeckComms.mount(host,requested,display);
    else if(MissionApps.handles(requested))MissionApps.mount(host,requested);
    else if(AirframeSim.handles(requested))AirframeSim.mount(host,requested,frame.options);
    else if(name==="Panel Bench")PanelBench.mount(host);
    else if(name==="Scratch Pad")PosterScratchpad.mount(host,["SDU2","CPFD"].includes(display)?"copilot":"pilot");
    else if(AvionicsApp.appNames.includes(name)){
      const seat=requested==="Pilot Audio"?"pilot":requested==="Copilot Audio"||["CPFD","SDU2"].includes(display)?"copilot":"pilot";
      AvionicsApp.mount(host,name,seat,requested,frame.options);
      if(name==="Radios"||name==="Transponder")RadioPad.mount(host,name==="Transponder"?name:radio?requested:"COM1",seat);
    }
    else if(["Sensor Status","Reversionary Mode"].includes(name))ScenarioApp.mount(host,name);
    else if(name==="Window Manager")NativeSDU.mount(host,"1-31",hooks);
    else if(flightNames.includes(name)){
      FlightSuite.mount(host,name,requested);
      if(['Procedures','Approach','Approaches'].includes(name)){
        const tune=document.createElement('button');tune.className='smallbtn';tune.dataset.open='NAV Receivers';tune.textContent='Sintonia do cenário · VOR / ILS';host.append(tune);
      }
    }
    else if(["Hazard","Weather Radar","Terrain","Traffic"].includes(name))HazardApp.mount(host,name);
    else if(["Datalink","Connectivity","Charts","Checklists","SafeTaxi","CPDLC","ACARS"].includes(name))ExtraApps.mount(host,name);
    else if(["Advanced AFCS","Autothrottle"].includes(name))GuidanceApp.mount(host,name);
    else if(["EIS Display Mode","PFW Display Mode"].includes(requested)){
      const id=requested==="PFW Display Mode"?"MFD":display==="CPFD"?"CPFD":"PPFD";
      const config=StudyApps.windows[id], mode=id==="MFD"?"pfwMode":"eisMode";
      function renderMode(){host.innerHTML='<div class="native-page"><h3>'+requested+'</h3>'+DeckUI.line('Display',id)+DeckUI.key(requested,'set',Boolean(config[mode]))+'</div>';host.querySelector('button').onclick=()=>{config[mode]=!config[mode];renderMode();refresh();};}renderMode();
    }else{const note=document.createElement("p");note.textContent="Consulte a descrição desta função no Pilot’s Guide.";host.append(note);const read=document.createElement("button");read.textContent="Abrir procedimento";read.onclick=()=>tab("guide",requested);host.append(read);}
  }
  function toast(s){const p=$("panelMsg");p.textContent=s}
  function refresh(){const panel=$("panel");panel.style.filter="brightness("+StudyApps.setup.brightness+"%)";CockpitPanel.refresh()}
  function getState(){return{avionics:AvionicsApp.state,flight:FlightSuite.state(),windows:StudyApps.windows,scenario:window.ScenarioApp?.state}}
  function catalogSeat(name){
    const id=pageId({name,options:{}});
    if(['Map','Mapa da figura 4-2','Weather Radar','Traffic','Terrain','Datalink Weather','ACARS Weather','Charts','MFW Apps','Lightning','Vertical Situation Display','Video'].includes(name)){
      const available=StudyApps.windows[display]?.split;
      return available&&['PPFD','CPFD'].includes(display)?display:'MFD';
    }
    if(PanelScreens.owner(id)==='GMC')CockpitPanel.focus('afcs');
    if(id&&PanelScreens.owner(id))return PanelScreens.surface(id,display);
    if(['Waypoint Info','Databases','Touchscreen','System Tests','NAV Receivers','Connectivity','Scratch Pad'].includes(name))return ['CPFD','SDU2'].includes(display)?'SDU2':'SDU1';
    return display;
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-practice-work],[data-figure-open],[data-open],nav[aria-label="Áreas de estudo"] [data-tab]');
    if(!button)return;
    if(button.dataset.practiceWork!==undefined)return openPractice(Number(button.dataset.practiceWork));
    if(button.dataset.figureOpen)return openFigure(button.dataset.figureOpen,display,true,{example:Boolean(button.closest('.guide-review,.cockpit-figures'))});
    if(!button.dataset.open)return tab(button.dataset.tab);
    const local=button.closest('.cp-native-host'),catalog=button.closest('#catalog,.shortcuts,.head-actions');
    const seat=button.dataset.display||local?.dataset.display||(catalog?catalogSeat(button.dataset.open):display);
    open(button.dataset.open,seat,{inline:Boolean(local)});
  });
  $('otherPanelFigure').onchange=e=>{
    const id=e.target.value;if(!id)return;
    e.target.value='';e.target.closest('details').open=false;
    openFigure(id,display,true,{example:true});
  };
  function routeLocation(){
    const figureLink=/^#figura-([0-9A-Z]+-[0-9]+)$/.exec(location.hash);
    if(figureLink&&PanelScreens.lookup(figureLink[1])&&native(figureLink[1])){
      tab("cockpit");openFigure(figureLink[1],"SDU1",true,{example:true});
    }else if(location.hash==="#mapa-olathe"){
      tab("cockpit");
      CockpitPanel.focus("centro");
      open("Mapa da figura 4-2","MFD",{example:true});
    }else tab(location.hash.slice(1)||"cockpit");
  }
  window.addEventListener("hashchange",routeLocation);
  window.addEventListener("avionics-change",()=>{paintCNS();refresh();});
  function refreshAvailability(){if(dialog.open&&currentFrame&&unavailable(currentFrame.name)!==suppressed)show(currentFrame);else refresh();}
  window.addEventListener("airframe-change",refreshAvailability);
  window.addEventListener("prime-pages-change",refreshAvailability);
  window.addEventListener("scenario-change",refreshAvailability);
  window.addEventListener("native-chart-change",refresh);
  window.addEventListener("guidance-change",refresh);
  window.addEventListener("afcs-alerts-change",refresh);
  window.addEventListener("navaux-change",refresh);
  window.addEventListener("radio-nav-change",refresh);
  window.addEventListener("avionics-reference",e=>{e.preventDefault();tab("guide",e.detail.page+20)});
  window.addEventListener("resize",()=>FlightSuite.refreshMap());
  document.querySelector(".identity").addEventListener("click",e=>{e.preventDefault();tab("cockpit")});
  $("expandInstrument").onclick=()=>{
    const wide=dialog.classList.toggle("instrument-wide"),button=$("expandInstrument");
    button.textContent=wide?"Restaurar":"Ampliar";button.setAttribute("aria-label",wide?"Restaurar tamanho":"Ampliar instrumento");button.setAttribute("aria-pressed",String(wide));
    requestAnimationFrame(refresh);
  };
  $("closeApp").onclick=close;$("backApp").onclick=()=>returnFromSurface(display);$("appChooser").onclick=()=>open(appHome(display));
  for(const seat of dialog.querySelectorAll("[data-seat]"))seat.onclick=()=>open(appHome(seat.dataset.seat),seat.dataset.seat,{resume:true});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!e.defaultPrevented&&dialog.open&&!document.querySelector("dialog:modal")){
    const local=returnControl($("appBody"),true);
    if(local){e.preventDefault();local.click();return;}
    if(activeOverlay($("appBody")))return;
    e.preventDefault();close();
  }});
  function displayedMfwLink(){
    const id=currentFrame&&pageId(currentFrame);
    if(!isSDU(display)||!id)return null;
    const plan=globalThis.PerfPlanMFW;
    if(plan?.active(display)&&globalThis.GuideDeparturePerf?.has(id)&&/^5-(18[4-9]|19[0-7])$/.test(id)){
      return {label:'Ver plano de desempenho no painel',target:plan.location(display)};
    }
    const diagram=globalThis.GuideLanding?.has(id)?globalThis.LandingDiagram:globalThis.GuideDeparturePerf?.has(id)?globalThis.TakeoffDiagram:null;
    if(diagram?.enabled(display))return {label:'Ver diagrama no painel',target:diagram.location(display)};
    return null;
  }
  function updateDiagramLink(){
    const link=displayedMfwLink(),button=$('showLandingWindow');
    button.hidden=!link?.target;if(link)button.textContent=link.label;
  }
  $('showLandingWindow').onclick=()=>{
    const target=displayedMfwLink()?.target;if(!target)return;
    tab('cockpit');StudyApps.windowManager.select(target.display,target.pane);
    CockpitPanel.focus({MFD:'centro',PPFD:'piloto',CPFD:'copiloto'}[target.display]);refresh();
  };
  window.addEventListener('window-manager-change',updateDiagramLink);
  window.addEventListener('landing-perf-change',updateDiagramLink);
  window.addEventListener('takeoff-perf-change',updateDiagramLink);
  function showEIS(display){
    const seat=['CPFD','SDU2'].includes(display)?'CPFD':'PPFD';
    const config=StudyApps.windows[seat];config.eisMode=true;
    tab('cockpit');StudyApps.windowManager.select(seat,'pfw');
    CockpitPanel.focus(seat==='PPFD'?'piloto':'copiloto');refresh();
  }
  window.Studio={showEIS,open,openFigure,openPractice,close,back,tab,getState,refresh,pages};
  GuideReview.mount($("figure-review"));
  catalogSearch($("catalog"));buildInventory($("catalog"));
  CockpitPanel.mount($("panel"),{getState,openApp:open,returnSdu:seat=>returnFromSurface(seat,true),
    canReturnSdu:seat=>!unavailableForSeat(seat)&&(sessions[seat].stack.length>1||Boolean(returnControl(CockpitPanel.nativeHost(seat),true))),onControl:(n,arg)=>{try{AvionicsApp.act(n,arg);toast("GMC 730 · "+arg.value+" | "+[AvionicsApp.state.ap?"AP":"",AvionicsApp.state.lateral,AvionicsApp.state.vertical].filter(Boolean).join(" "))}
    catch(error){toast(error.message)}refresh()}});
  for(const seat of ['SDU1','SDU2']){
    const frame={name:'SDU Apps',options:{},footer:'Apps'};sessions[seat].stack.push(frame);showPhysical(seat,frame);
  }
  PanelBench.start();
  routeLocation();
})();
