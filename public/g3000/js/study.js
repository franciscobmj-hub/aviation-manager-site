(() => {
  "use strict";
  const defaults=()=>({PPFD:{split:false,app:"Map"},MFD:{split:true,app:"Map",second:"Charts"},CPFD:{split:false,app:"Map"},selected:"MFD"});
  const windows=defaults();
  let message="", timerStart=0, elapsed=0, initDone=false, initBypass=false, names={}, activeProfile="Estudo";
  let initTab="Setup", perfTab="Weight & Fuel", configTab="Display", events=[];
  const weight={basic:6450,crew:360,passengers:340,cargo:120,fob:1440,taxi:45,reserve:260};
  const perf={speed:220,flow:390,cruise:16000}, init={origin:"BASE",destination:"COSTA",alternate:"CAMPO",cruise:16000};
  const setup={brightness:100,clock:"UTC",distance:"NM",temperature:"°C"};
  try{names=JSON.parse(localStorage.getItem("primeProfiles")||"{}")}catch{}
  const safe=v=>String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const opts=(arr,v)=>arr.map(x=>'<option '+(x===v?'selected':'')+'>'+safe(x)+'</option>').join("");
  const btn=(s,k,c='',d=false)=>'<button class="appbtn '+c+'" data-study="'+k+'" '+(d?'disabled':'')+'>'+s+'</button>';
  const row=inner=>'<div class="cmdrow">'+inner+'</div>';
  const box=(name,body)=>'<section class="sbox"><h3>'+name+'</h3>'+body+'</section>';
  const label=(name,id,v,min,max,step=1)=>'<label>'+name+'<input id="'+id+'" type="number" value="'+v+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>';
  function tabs(keys,on){return '<div class="tabrow">'+keys.map(k=>'<button data-study-tab="'+k+'" aria-pressed="'+(on===k)+'">'+k+'</button>').join('')+'</div>'}
  const has=key=>Object.prototype.hasOwnProperty.call(names,key);
  const f=()=>FlightSuite.state();
  const displays = ["PPFD","MFD","CPFD"];
  function offline(display) {
    return globalThis.ScenarioApp?.state?.failedDisplay===display || globalThis.AirframeSim?.powered?.(display)===false;
  }
  function reversionCause() {
    return ["MFD","PPFD","CPFD"].find(offline)||null;
  }
  function panes(display) {
    if(!displays.includes(display))return [];
    const config=windows[display], failed=reversionCause();
    if(offline(display))return [];
    const pfdPanes=display==="CPFD"?["main","pfw"]:["pfw","main"];
    if(failed==="MFD" || (failed==="PPFD"&&display==="MFD"))return pfdPanes;
    if(failed&&displays.includes(failed)&&display!=="MFD")return ["pfw"];
    if(display!=="MFD")return config.split||config.eisMode?pfdPanes:["pfw"];
    const split=config.split||failed==="CPFD";
    if(config.pfwMode)return split?["pfw","main"]:["pfw"];
    return split?["main","second"]:["main"];
  }
  function selectedWindow() {
    const display=panes(windows.selected).length?windows.selected:displays.find(id=>panes(id).length);
    const available=panes(display), last=windows[display]?.selectedMfw;
    return {display,pane:available.includes(last)?last:(available.includes("pfw")?"pfw":available[0])};
  }
  function publishWindowChange() {
    window.dispatchEvent(new CustomEvent("window-manager-change",{detail:selectedWindow()}));
  }
  function selectWindow(display,pane) {
    if(!panes(display).includes(pane))return false;
    if(windows.selected===display&&windows[display].selectedMfw===pane)return true;
    windows.selected=display;
    windows[display].selectedMfw=pane;
    publishWindowChange();
    return true;
  }
  function setSplit(display,split,preferredPane) {
    if(!panes(display).length)return false;
    const config=windows[display];
    const next=Boolean(split);
    if(config.split===next&&!preferredPane)return true;
    if(display==="MFD"&&!config.pfwMode&&next!==config.split){
      const fromRight=!next&&(preferredPane||config.selectedMfw)==="second";
      if(fromRight||next&&config.expandedRight){
        [config.app,config.second]=[config.second||"Flight Plan",config.app||"Map"];
        config.expandedRight=fromRight;
        preferredPane=next?"second":"main";
      }
    }
    config.split=next;
    const available=panes(display);
    const pane=[preferredPane,config.selectedMfw,"pfw",available[0]].find(key=>available.includes(key));
    windows.selected=display;config.selectedMfw=pane;
    publishWindowChange();
    return true;
  }
  function setContent(display,pane,app) {
    if(pane==="pfw"||!panes(display).includes(pane)||typeof app!=="string"||!app)return false;
    const config=windows[display],slot=pane==="second"?"second":"app";
    const changed=windows.selected!==display||config.selectedMfw!==pane||config[slot]!==app;
    windows.selected=display;config.selectedMfw=pane;config[slot]=app;
    if(changed)publishWindowChange();
    return true;
  }
  const windowManager={panes,offline,reversionCause,focus:selectedWindow,select:selectWindow,setSplit,setContent};
  function windowScreen(){
    const {display,pane}=selectedWindow(),config=windows[display];
    const options=["Map","Flight Plan","Traffic","Weather Radar","Datalink Weather","Lightning","Terrain","Vertical Situation Display","Charts","Aircraft Systems","Video"];
    return '<div class="sgrid">'+box("Window Manager",row(displays.map(id=>btn(id,"win-"+id,id===display?"active":"",!panes(id).length)).join(""))+
      row(btn("Full","full",!config.split?"active":"")+btn("Split","split",config.split?"active":""))+
      row(panes(display).map(k=>btn(k==="pfw"?"PFW":k==="second"?"Right MFW":"MFW","pane-"+k,k===pane?"active":"")).join("")))+
      box(pane==="pfw"?"PFD Settings":"Display Window Options",(pane==="pfw"?btn("PFD Settings","pfd"):row(options.map(k=>btn(k,"content-"+k,config[pane==="second"?"second":"app"]===k?"active":"")).join("")))+
        row(btn("Ver painel","close","prio")))+'</div>';
  }
  function weightForm(){
    return '<div class="formrow">'+label("Basic Operating Weight · lb","wt-basic",weight.basic,100,20000)+label("Crew · lb","wt-crew",weight.crew,0,2000)+label("Passenger Weight · lb","wt-passengers",weight.passengers,0,5000)+label("Cargo · lb","wt-cargo",weight.cargo,0,10000)+'</div>'+
      '<div class="formrow">'+label("Fuel on Board · lb","wt-fob",weight.fob,0,4500)+label("Taxi Fuel · lb","wt-taxi",weight.taxi,0,2000)+label("Reserve Fuel · lb","wt-reserve",weight.reserve,0,4500)+'</div>'+row(btn("Enter","save-weight","prio"));
  }
  function numbers(){
    const z=weight.basic+weight.crew+weight.passengers+weight.cargo,r=z+weight.fob;
    return '<div class="optline"><span>Zero Fuel Weight</span><b>'+z.toLocaleString("pt-BR")+' lb</b></div><div class="optline"><span>Ramp Weight</span><b>'+r.toLocaleString("pt-BR")+' lb</b></div><div class="optline"><span>Takeoff Weight</span><b>'+(r-weight.taxi).toLocaleString("pt-BR")+' lb</b></div>';
  }
  function perfScreen(){
    const hours=f().remaining/perf.speed,fuel=hours*perf.flow;
    return tabs(["Weight & Fuel","PERF VNAV","Progress"],perfTab)+'<div class="sgrid">'+(perfTab==="Weight & Fuel"?box("Weight & Fuel",weightForm()):perfTab==="PERF VNAV"?box("Cruise Planning",'<div class="formrow">'+label("Cruise Altitude · ft","pf-cruise",perf.cruise,0,30000,100)+label("Groundspeed · kt","pf-speed",perf.speed,50,350)+label("Fuel Flow · lb/h","pf-flow",perf.flow,1,1200)+'</div>'+row(btn("Apply","save-perf","prio"))):box("Flight Progress",'<p>Rota ativa '+f().route.map(safe).join(" · ")+'</p><div class="metric">'+f().remaining.toFixed(1)+' NM</div>'+row(btn("Navigation Map","open-map"))))+
    box("Resumo do cenário",numbers()+'<p>Usando '+perf.speed+' kt e '+perf.flow+' lb/h constantes</p><div class="metric">'+Math.round(hours*60)+' min / '+Math.round(fuel)+' lb</div><p>Estimativa aritmética em cenário fictício. Cálculos TOLD e envelope de peso e balanceamento exigem os dados específicos da aeronave.</p>')+'</div>';
  }
  function initScreen(){
    return tabs(["Setup","Weight & Fuel","Review"],initTab)+box("Initialization",initTab==="Setup"?'<p>Configuração do voo fictício.</p><div class="formrow"><label>Origin<select id="i-org">'+opts(["BASE","COSTA","CAMPO"],init.origin)+'</select></label><label>Destination<select id="i-dst">'+opts(["BASE","COSTA","CAMPO"],init.destination)+'</select></label><label>Alternate<select id="i-alt">'+opts(["BASE","COSTA","CAMPO"],init.alternate)+'</select></label>'+label("Cruise Altitude · ft","i-cruise",init.cruise,0,30000,100)+'</div>'+row(btn("Enter","save-init","prio")):initTab==="Weight & Fuel"?weightForm():'<p>'+safe(init.origin)+' · '+safe(init.destination)+' | ALT '+safe(init.alternate)+' | '+init.cruise+' ft</p>'+numbers()+row(btn("Accept INIT","accept-init","prio")+btn("Bypass INIT","bypass-init")+btn("Reset Initialization","reset-init")))+
      '<p class="hint">'+(initDone?"Inicialização aceita no cenário.":initBypass?"Inicialização ignorada no cenário.":"Inicialização aberta.")+'</p>';
  }
  function timerString(){let sec=Math.floor((elapsed+(timerStart?Date.now()-timerStart:0))/1000);return [Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(n=>String(n).padStart(2,"0")).join(":")}
  function timers(){
    return '<div class="sgrid">'+box("Timer",'<output id="chron" class="metric">'+timerString()+'</output>'+row(btn(timerStart?"Stop":"Start","timer")+btn("Reset","timer-reset")))+
    box("Event Markers",'<p>Registre a posição do cenário no momento de cada marcação.</p>'+row(btn("Mark Event","mark","prio"))+events.map(x=>'<div class="optline">'+safe(x.t)+' <span>'+x.x+' / '+x.y+'</span></div>').join(''))+'</div>';
  }
  function config(){
    return tabs(["Display","Units","Crew Profiles"],configTab)+box(configTab,configTab==="Display"?'<div class="formrow"><label>Display Brightness · %<input type="range" min="45" max="100" id="bright" value="'+setup.brightness+'"></label></div><p>'+setup.brightness+'% · brilho do painel de estudo.</p>':configTab==="Units"?'<div class="formrow"><label>Distance<select id="set-dist">'+opts(["NM","km"],setup.distance)+'</select></label><label>Time Format<select id="set-clock">'+opts(["UTC","Local"],setup.clock)+'</select></label></div>'+row(btn("Apply","units","prio"))+'<p>Distância restante <b>'+((setup.distance==="NM"?1:1.852)*f().remaining).toFixed(1)+' '+setup.distance+'</b></p>':'<p>Perfil selecionado <strong>'+safe(activeProfile)+'</strong></p><div class="formrow"><label>Profile Name<input id="pr-name" maxlength="32" placeholder="Comandante"></label>'+btn("Save Profile","profile-save")+'</div><div class="formrow"><label>Saved Profiles<select id="pr-select">'+opts(Object.keys(names),activeProfile)+'</select></label>'+btn("Load","profile-load","",!Object.keys(names).length)+'</div>');
  }
  function trip(){
    return '<div class="sgrid">'+box("Trip Statistics",'<div class="optline">Distância percorrida <b>'+f().distanceFlown.toFixed(1)+' NM</b></div><div class="optline">Tempo do cenário <b>'+Math.round(f().simTime/60)+' min</b></div><div class="optline">Distância restante <b>'+f().remaining.toFixed(1)+' NM</b></div>'+row(btn("Navigation Map","open-map")))+
    box("Position / FMS",'<div class="metric">X '+f().position.x.toFixed(1)+' Y '+f().position.y.toFixed(1)+'</div><p>Grade local de estudo. A posição progride até o waypoint ativo.</p>')+'</div>';
  }
  function mount(host,name,entry){
    if(name==="PERF"&&["Weight & Fuel","PERF VNAV"].includes(entry))perfTab=entry;
    if(name==="System Setup"&&entry==="Status & Profile")configTab="Crew Profiles";
    const screens={"Window Manager":windowScreen,"PERF":perfScreen,"Initialization":initScreen,"System Setup":config,"Timers & Events":timers,"Trip Statistics":trip};
    host.innerHTML=screens[name]()+'<p class="notice" role="status">'+safe(message)+'</p>';
    const val=id=>host.querySelector('#'+id)?.value??'';
    const readNumber=(id)=>{const e=host.querySelector('#'+id);if(!e||e.value===""||!e.checkValidity())throw Error("Confira os valores e limites dos campos.");return Number(e.value)};
    const redraw=()=>{mount(host,name);window.Studio.refresh()};
    host.onclick=e=>{const el=e.target.closest("button");if(!el)return;
      if(el.dataset.studyTab){if(name==="PERF")perfTab=el.dataset.studyTab;if(name==="Initialization")initTab=el.dataset.studyTab;if(name==="System Setup")configTab=el.dataset.studyTab;message="";return redraw()}
      const key=el.dataset.study;if(!key)return;message="";
      try{
        if(key.startsWith("win-")){const id=key.slice(4);selectWindow(id,panes(id)[0]);}
        else if(key.startsWith("pane-"))selectWindow(selectedWindow().display,key.slice(5));
        else if(key.startsWith("content-")){const {display,pane}=selectedWindow();setContent(display,pane,key.slice(8));}
        else switch(key){
          case "full":case "split":setSplit(selectedWindow().display,key==="split");break;
          case "pfd":return Studio.open("PFD Settings",windows.selected);
          case "close":return Studio.close();
          case "save-weight":{const newW={};for(const k of Object.keys(weight))newW[k]=readNumber("wt-"+k);
            if(newW.taxi+newW.reserve>newW.fob)throw Error("Taxi + reserva excedem o combustível a bordo no cenário.");
            Object.assign(weight,newW);const sys=AvionicsApp.state.systems;sys.fuelL=newW.fob/2;sys.fuelR=newW.fob-sys.fuelL;message="Pesos e combustível atualizados.";break}
          case "save-perf":{const v={speed:readNumber("pf-speed"),flow:readNumber("pf-flow"),cruise:readNumber("pf-cruise")};Object.assign(perf,v);init.cruise=perf.cruise;message="Planejamento do cenário atualizado.";break}
          case "save-init":{const v={origin:val("i-org"),destination:val("i-dst"),alternate:val("i-alt"),cruise:readNumber("i-cruise")};if(v.origin===v.destination)throw Error("Selecione origem e destino diferentes.");Object.assign(init,v);perf.cruise=init.cruise;initDone=initBypass=false;initTab="Weight & Fuel";message="Setup salvo no exercício.";break}
          case "accept-init":if(f().mod)throw Error("Execute ou descarte o plano modificado antes de aceitar a inicialização.");FlightSuite.initialize(init.origin,init.destination);initDone=true;initBypass=false;message="Plano e inicialização aceitos no cenário.";break;
          case "bypass-init":if(window.confirm("Bypass INIT no cenário de estudo?")){initBypass=true;initDone=false;}break;
          case "reset-init":if(window.confirm("Reabrir a inicialização do cenário?")){initDone=initBypass=false;initTab="Setup"}break;
          case "timer":if(timerStart){elapsed+=Date.now()-timerStart;timerStart=0}else timerStart=Date.now();break;
          case "timer-reset":elapsed=0;timerStart=0;break;
          case "mark":{const pos=f().position;events.unshift({t:new Date().toLocaleTimeString("pt-BR",setup.clock==="UTC"?{timeZone:"UTC"}:{}),x:pos.x.toFixed(1),y:pos.y.toFixed(1)});break}
          case "units":setup.distance=val("set-dist");setup.clock=val("set-clock");break;
          case "profile-save":{const key=val("pr-name").trim();if(!key||["__proto__","prototype","constructor"].includes(key))throw Error("Digite um nome para seu perfil.");names[key]={setup:structuredClone(setup),windows:structuredClone(windows)};localStorage.setItem("primeProfiles",JSON.stringify(names));activeProfile=key;message="Preferências e janelas salvas.";break;}
          case "profile-load":{const key=val("pr-select");if(!has(key))throw Error("Escolha um perfil salvo.");activeProfile=key;Object.assign(setup,names[key].setup);Object.assign(windows,names[key].windows);publishWindowChange();break}
          case "open-map":return Studio.open("Map");
        }
      }catch(err){message=err.message}
      redraw();
    };
    host.onchange=e=>{if(e.target.id==="bright"){setup.brightness=Number(e.target.value);redraw()}};
  }
  setInterval(()=>{const o=document.getElementById("chron");if(o)o.textContent=timerString()},500);
  window.StudyApps={mount,windows,setup,windowManager};
})();
