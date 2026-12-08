/* Independent familiarization instrument. All values are local exercise data. */
globalThis.AvionicsApp = (() => {
  "use strict";
  const radios = ["COM1", "COM2", "NAV1", "NAV2"];
  const xpdrModes = ["Auto", "TA Only", "ALT", "ON", "STBY"];
  const bugNames = ["Vr", "Vx", "Vy", "Vref", "Vapp", "Vga"];
  const roots = new Set();
  let identTimer;
  const defaultAudio = () => ({mic: "COM1", monitor: false, nav1: false, nav2: false, volume: 65});
  const defaultPfd = () => ({baro: 29.92, std: false, cdi: "FMS", brg1: "OFF", brg2: "OFF"});
  const pair = (active, standby) => ({active, standby});
  function initial() {
    return {
      heading: 45, altitude: 9000, vs: 0, ias: 180, speedSource:"MAN", speedUnit:"IAS", selectedMach:null,
      actualHeading: 45, actualAltitude: 8000, actualVS: 0, actualIAS: 180,
      lateral: "", vertical: "", armedVertical: "", fd: false, ap: false, yd: false, at:false, halfBank:false, vnav:false, approach:false, holdAltitude: null,
      com1: pair("122.800", "125.250"), com2: pair("123.450", "124.750"),
      nav1: pair("113.00", "114.50"), nav2: pair("115.50", "116.80"), spacing: "25",
      xpdrCode: "2463", xpdrMode: "Auto", ident: false,
      audio: {pilot: defaultAudio(), copilot: defaultAudio()},
      pfds: {pilot: defaultPfd(), copilot: defaultPfd()}, baro: 29.92, baroUnit: "IN", baroSync: false,
      minimums: {mode: "OFF", value: 0},
      bugs: Object.fromEntries(bugNames.map(name => [name, {speed: null, enabled: false}])),
      systems: {fuelL: 722, fuelR: 718, fuelUsed: 135, fuelFlow: 382, cockpitTemp: 21, cabinTemp: 22, propLowSpeed: false, lowCab: false, elevMode: "FMS", fieldElev: 0},
    };
  }
  const state = initial();
  let tcsHeld=false;
  const appNames = ["Radios", "Audio", "Transponder", "AFCS", "PFD Settings", "Aircraft Systems"];
  const isSeat = seat => seat === "pilot" || seat === "copilot";
  function numeric(value, low, high, increment = 1) {
    if (value == null || String(value).trim() === "") throw Error("Informe um valor.");
    const n = Number(String(value).trim().replace(",", "."));
    if (!Number.isFinite(n) || n < low || n > high || Math.abs(n / increment - Math.round(n / increment)) > 0.00002)
      throw Error("Use um valor de " + low + " a " + high + " em incrementos de " + increment + ".");
    return n;
  }
  function oneOf(value, choices) {
    if (!choices.includes(value)) throw Error("Escolha uma opção disponível.");
    return value;
  }
  function frequency(radio, input, spacing = state.spacing) {
    oneOf(radio, radios);
    const raw = String(input).trim().replace(",", ".");
    if (!/^\d{3}([.]\d{1,3})?$/.test(raw)) throw Error("Informe a frequência em MHz, por exemplo 123.450.");
    const khz = Math.round(Number(raw) * 1000);
    if (radio.startsWith("NAV")) {
      if (khz < 108000 || khz > 117950 || khz % 50 !== 0) throw Error("NAV usa 108.00 a 117.95 MHz em passos de 0.05 MHz.");
      return (khz / 1000).toFixed(2);
    }
    if (spacing === "25") {
      if (khz < 118000 || khz > 136975 || khz % 25 !== 0) throw Error("Para COM de 25 kHz, use 118.000 a 136.975 MHz, em passos de 0.025.");
    } else if (khz < 118000 || khz > 136990 || khz % 5 !== 0 || khz % 25 === 20) {
      throw Error("Canal COM inválido na grade de 8.33 kHz (118.000 a 136.990).");
    }
    return (khz / 1000).toFixed(3);
  }
  // Compressible calibrated-airspeed conversion at the trainer's pressure altitude.
  function speedInUnit(value,from,to){
    if(!Number.isFinite(value)||!["IAS","Mach"].includes(from)||!["IAS","Mach"].includes(to))return null;
    if(from===to)return value;
    const altitude=Math.max(-1000,Math.min(45000,state.actualAltitude))*.3048;
    const pressure=altitude<11000?Math.pow(1-2.25577e-5*altitude,5.25588):.223362*Math.exp(-(altitude-11000)/6341.62);
    const impactRatio=m=>Math.pow(1+.2*m*m,3.5)-1;
    const speedRatio=q=>Math.sqrt(5*(Math.pow(1+q,2/7)-1));
    return from==="IAS"?Number(speedRatio(impactRatio(value/661.48)/pressure).toFixed(3)):Math.round(661.48*speedRatio(pressure*impactRatio(value)));
  }
  function managedSpeed(flight){
    const schedule=globalThis.PrimePages?.state?.plans?.Active?.vnav;
    if(!schedule)return null;
    const target=state.vertical==="FLC"?state.altitude:state.actualAltitude;
    const key=target>state.actualAltitude?"climbSpeed":target<state.actualAltitude?"descentSpeed":"cruiseSpeed";
    let value=schedule[key];
    if(!Number.isFinite(value))return null;
    const fix=flight?.target?.id||flight?.direct||flight?.activeLeg;
    const restriction=flight?.legRestrictions?.[fix];
    if(Number.isFinite(restriction?.speed)){
      if(restriction.speedType==="At or Above")value=Math.max(value,restriction.speed);
      else if(restriction.speedType==="At or Below")value=Math.min(value,restriction.speed);
      else value=restriction.speed;
    }
    return Math.max(110,Math.min(240,value));
  }
  function selectedIAS(flight){
    if(state.speedSource==="FMS")return managedSpeed(flight??globalThis.FlightSuite?.state?.());
    return state.speedUnit==="Mach"&&Number.isFinite(state.selectedMach)?speedInUnit(state.selectedMach,"Mach","IAS"):state.ias;
  }
  function speedEditable(){return state.speedSource==="MAN"&&(state.vertical==="FLC"||state.at);}
  function captureAirspeed(){
    state.ias=Math.round(state.actualIAS);
    state.selectedMach=state.speedUnit==="Mach"?speedInUnit(state.ias,"IAS","Mach"):null;
  }
  function courseReference(seat){
    const source=state.pfds[seat].cdi;
    if(source==="FMS"){
      const f=globalThis.FlightSuite?.state?.(),obs=Number.isFinite(f?.obsCourseMag)&&!f?.holdActive;
      const target=f?.target,pos=f?.position;
      const dx=target?.x-pos?.x,dy=pos?.y-target?.y;
      const direct=obs&&Number.isFinite(dx+dy)&&Math.hypot(dx,dy)>.0001?Math.round((Math.atan2(dx,dy)*180/Math.PI-f.magneticVariation+720)%360)%360:null;
      return {value:obs?f.obsCourseMag:null,unit:"DEG",editable:!!obs,source,direct};
    }
    const radio=globalThis.RadioNav,signal=radio?.signal(source);
    const value=signal?.courseMag??radio?.state?.courses[source]??null;
    const direct=signal?.valid&&Number.isFinite(signal.bearingMag)?Math.round(signal.bearingMag)%360:null;
    return {value,unit:"DEG",editable:Number.isFinite(value),source,direct};
  }
  function reference(key,seat="pilot"){
    if(key==="course")return courseReference(seat);
    if(key==="ias"){
      const knots=selectedIAS();
      const value=state.speedUnit==="Mach"?(state.speedSource==="MAN"&&state.selectedMach!==null?state.selectedMach:speedInUnit(knots,"IAS","Mach")):knots;
      return {value,unit:state.speedUnit,editable:speedEditable(),source:state.speedSource,direct:null};
    }
    return {value:state[key],unit:key==="altitude"?"MSL":key==="vs"?"FPM":"DEG",editable:key!=="vs"||state.vertical==="VS",source:null,direct:null};
  }
  function selectSpeedUnit(unit){
    if(state.speedSource!=="MAN")throw Error("Selecione MAN para mudar a unidade da referência.");
    if(unit===state.speedUnit)return;
    state.ias=selectedIAS();
    state.selectedMach=unit==="Mach"?speedInUnit(state.ias,"IAS","Mach"):null;
    state.speedUnit=unit;
  }
  function setFD(on) {
    state.fd = on;
    state.lateral = on ? "ROL" : "";
    state.vertical = on ? "PIT" : "";
    state.armedVertical = on ? "ALTS" : "";
    state.holdAltitude = null;
  }
  function selectMode(key) {
    if (key === "FD") {
      if (state.ap) throw Error("A tecla FD fica inibida com AP engajado.");
      setFD(!state.fd);
      return;
    }
    if (key === "AP") {
      state.ap = !state.ap;
      if (state.ap) {
        if (!state.fd) setFD(true);
        state.yd = true;
      }
      return;
    }
    if(key==="VNAV"){
      if(!state.fd)setFD(true);state.vnav=!state.vnav;
      if(state.vnav)state.armedVertical="PATH";
      else {if(state.vertical==="PATH")state.vertical="PIT";if(["PATH","ALTV"].includes(state.armedVertical))state.armedVertical="";}
      return;
    }
    if(key==="AT"){state.at=!state.at;if(state.at&&state.speedSource==='MAN')captureAirspeed();return;}
    if(key==="YD"){state.yd=!state.yd;return;}
    if(key==="BANK"){if(!["HDG","TRK","FMS","VOR"].includes(state.lateral))throw Error("Selecione HDG ou navegação para armar Low Bank.");state.halfBank=!state.halfBank;return;}
    if (!state.fd) setFD(true);
    if(key==="NAV"||key==="APR"){
      const source=state.pfds[state.fdSource==="copilot"?"copilot":"pilot"].cdi;
      const f=globalThis.FlightSuite?.state?.();
      if(source==="FMS"&&f&&!f.target&&!f.direct&&!f.activeLeg)throw Error("Selecione uma perna ativa ou um Direct-To.");
      if(key==="APR"&&!state.approach&&!(f?.procedures?.Approach||f?.procedures?.approach||f?.activeApproach||f?.approach||f?.loadedApproach)&&source==="FMS")throw Error("Carregue uma aproximação e selecione sua perna ativa.");
      const receiver=source==="FMS"?null:globalThis.RadioNav?.signal(source);
      const mode=source==="FMS"?"FMS":(key==="APR"||receiver?.kind==="LOC"?"LOC":"VOR");
      const cancel=key==="APR"?state.approach:state.lateral===mode&&!state.approach;
      state.approach=!cancel&&key==="APR";
      state.lateral=cancel?"ROL":mode;
      if(state.approach)state.armedVertical=source==="FMS"?(f?.navGuidance?.approach?.type==="RNAV"?"GP":""):"GS";
      else if(["GP","GS"].includes(state.armedVertical))state.armedVertical="";
      return;
    }
    if (key === "HDG") {
      state.approach=false;if(["GP","GS"].includes(state.armedVertical))state.armedVertical="";
      state.lateral = state.lateral === "HDG" ? "ROL" : "HDG";
      return;
    }
    state.vertical = state.vertical === key ? "PIT" : key;
    state.armedVertical = state.vertical === "ALT" ? "" : "ALTS";
    const indicated=globalThis.FlightWeather?.indicated(state.actualAltitude,state.pfds.pilot)??state.actualAltitude;
    state.holdAltitude = state.vertical === "ALT" ? Math.round(indicated / 10) * 10 : null;
    if (state.vertical === "VS") state.vs = Math.round(state.actualVS / 100) * 100;
    if (state.vertical === "FLC" && state.speedSource==="MAN") captureAirspeed();
  }
  function setTarget(key,value,unit,seat="pilot") {
    switch (key) {
      case "heading": state.heading = numeric(value, 1, 360); break;
      case "altitude":
        state.altitude = unit==="FL"?numeric(value,-9,450)*100:numeric(value,-999,45000);
        if (state.vertical === "ALTS") {state.vertical = "PIT"; state.armedVertical = "ALTS";}
        break;
      case "vs":
        if (state.vertical !== "VS") throw Error("Selecione VS para editar a referência vertical.");
        state.vs = numeric(value, -5000, 5000, 100); break;
      case "ias":{
        if(!speedEditable())throw Error("Selecione MAN e FLC ou AT para editar a referência.");
        const units=oneOf(unit??"IAS",["Mach","IAS"]);
        let mach=null,knots;
        if(units==="Mach"){
          mach=numeric(value,.001,.490,.001);knots=speedInUnit(mach,"Mach","IAS");
          if(knots<110)throw Error("A referência está abaixo do limite de velocidade da bancada.");
        }else knots=numeric(value,110,240);
        state.ias=knots;state.selectedMach=mach;state.speedUnit=units;
        break;
      }
      case "course":{
        const ref=courseReference(seat);
        if(!ref.editable)throw Error("Selecione NAV1, NAV2 ou FMS em modo OBS para definir o curso.");
        const course=numeric(value,0,360)%360;
        const ok=ref.source==="FMS"?globalThis.FlightSuite.setObsCourse(course):globalThis.RadioNav.setCourse(ref.source,course);
        if(!ok)throw Error("Curso indisponível para esta fonte.");
        break;
      }
      default: throw Error("Referência desconhecida.");
    }
  }
  function applyBaro(seat, pressure, std) {
    const p = state.pfds[seat];
    p.baro = pressure;
    p.std = std;
    if (state.baroSync) {
      const other = state.pfds[seat === "pilot" ? "copilot" : "pilot"];
      other.baro = pressure;
      other.std = std;
    }
    state.baro = state.pfds.pilot.std ? 29.92 : state.pfds.pilot.baro;
  }
  function notify(action, args) {
    for (const view of roots) {
      if (view.el.parentNode !== view.host || !view.el.isConnected) {roots.delete(view); continue;}
      paint(view);
    }
    if (typeof window !== "undefined") {
      const event = new CustomEvent("avionics-change", {detail:state});
      event.avionicsAction = action;
      event.avionicsArgs = args;
      window.dispatchEvent(event);
    }
  }
  /* The action gateway is shared by both seats and the headless exercise tests. */
  function act(action, arg = {}) {
    const seat = arg.seat === undefined ? "pilot" : arg.seat;
    if (!isSeat(seat)) throw Error("Assento inválido.");
    const p = state.pfds[seat], audio = state.audio[seat], sys = state.systems;
    switch (action) {
      case "frequency": {
        if(arg.radio==="COM1"&&!arg.emergency&&globalThis.AFCSLink?.state?.mic.mode==="COM Tuning Failure")throw Error("COM1 · tuning failure no cenário.");
        const next = frequency(arg.radio, arg.value);
        const r = state[arg.radio.toLowerCase()];
        if (arg.transfer) {r.standby = r.active; r.active = next;} else r.standby = next;
        break;
      }
      case "swap": {
        if(arg.radio==="COM1"&&globalThis.AFCSLink?.state?.mic.mode==="COM Tuning Failure")throw Error("COM1 · tuning failure no cenário.");
        const r = state[oneOf(arg.radio, radios).toLowerCase()];
        [r.active, r.standby] = [r.standby, r.active]; break;
      }
      case "spacing":
        oneOf(arg.value, ["25","8.33"]);
        if (arg.value === "25") {
          for (const key of ["com1","com2"]) for (const chan of Object.values(state[key])) {
            try {frequency(key.toUpperCase(), chan, "25");} catch {throw Error("Para este exercício, coloque ACTV e STBY dos dois COM na grade de 25 kHz antes de mudar.");}
          }
        }
        state.spacing = arg.value; break;
      case "mic": {
        const next = oneOf(arg.value, ["COM1","COM2"]);
        audio.mic = next; break;
      }
      case "monitor": audio.monitor = !audio.monitor; break;
      case "nav-monitor": {const n = oneOf(arg.value, ["nav1","nav2"]); audio[n] = !audio[n]; break;}
      case "volume": audio.volume = numeric(arg.value, 0, 100); break;
      case "code":
        if (!/^[0-7]{4}$/.test(String(arg.value))) throw Error("O código precisa de quatro dígitos de 0 a 7.");
        state.xpdrCode = String(arg.value); break;
      case "xpdr-mode":
        state.xpdrMode = oneOf(arg.value, xpdrModes);
        if (arg.value === "STBY") {clearTimeout(identTimer);state.ident = false;}
        break;
      case "ident":
        if (state.xpdrMode === "STBY") throw Error("IDENT indisponível em STBY.");
        clearTimeout(identTimer); state.ident = true;
        identTimer = setTimeout(() => {state.ident = false; notify("ident-end");}, 18000); break;
      case "mode": selectMode(oneOf(arg.value, ["FD","AP","HDG","NAV","APR","VNAV","ALT","VS","FLC","YD","BANK","AT"])); break;
      case "target": setTarget(arg.key,arg.value,arg.unit,seat);break;
      case "course-direct":{
        const {direct}=courseReference(seat);
        if(!Number.isFinite(direct))throw Error("Direct requer uma marcação válida até o auxílio ou o fixo OBS.");
        setTarget("course",direct,"DEG",seat);break;
      }
      case "speed-source":{
        const source=oneOf(arg.value??(state.speedSource==="MAN"?"FMS":"MAN"),["MAN","FMS"]);
        if(state.speedSource!==source){state.speedSource=source;if(source==="MAN")captureAirspeed();}
        break;
      }
      case "speed-unit":selectSpeedUnit(oneOf(arg.value??(state.speedUnit==="Mach"?"IAS":"Mach"),["Mach","IAS"]));break;
      case "speed-step":{
        const step=numeric(arg.value,-1,1),r=reference("ias",seat);
        if(!r.editable)throw Error("Selecione MAN e FLC ou AT para ajustar a velocidade.");
        const lower=r.unit==="Mach"?Math.ceil(speedInUnit(110,"IAS","Mach")*1000)/1000:110;
        const value=Math.min(r.unit==="Mach"?.490:240,Math.max(lower,r.value+step*(r.unit==="Mach"?.01:1)));
        setTarget("ias",r.unit==="Mach"?Number(value.toFixed(3)):Math.round(value),r.unit,seat);break;
      }
      case "tcs":{
        const pressed=Boolean(arg.pressed);
        if(tcsHeld&&!pressed){
          if(state.vertical==="FLC"&&state.speedSource==="MAN")captureAirspeed();
          if(state.vertical==="VS")state.vs=Math.max(-5000,Math.min(5000,100*Math.round(state.actualVS/100)));
        }
        tcsHeld=pressed;break;
      }
      case "capture":
        if (state.armedVertical === "ALTS" && state.actualAltitude !== state.altitude) {
          state.vertical = "ALTS"; state.armedVertical = "ALT";
        } else if (state.vertical === "ALTS") {
          state.actualAltitude = state.altitude; state.actualVS = 0; state.vertical = "ALT";
          state.armedVertical = ""; state.holdAltitude = state.altitude;
        } else throw Error("Escolha altitude diferente da atual e um modo com ALTS armado.");
        break;
      case "baro-unit": state.baroUnit = oneOf(arg.value, ["IN","HPA"]); break;
      case "baro": {
        const next = state.baroUnit === "IN" ? numeric(arg.value, 27, 32, .01) : numeric(arg.value, 914, 1084) / 33.86389;
        applyBaro(seat, next, p.std); break;
      }
      case "std": applyBaro(seat, p.baro, !p.std); break;
      case "baro-sync": state.baroSync = !state.baroSync; applyBaro(seat, p.baro, p.std); break;
      case "cycle-cdi":
      case "cdi":{
        const sources=["FMS","NAV1","NAV2"];
        p.cdi=action==="cycle-cdi"?sources[(sources.indexOf(p.cdi)+1)%sources.length]:oneOf(arg.value,sources);
        if(globalThis.DeckPFD?.config(seat==="pilot"?"PPFD":"CPFD").cdiSync)state.pfds[seat==="pilot"?"copilot":"pilot"].cdi=p.cdi;
        break;
      }
      case "bearing": p[oneOf(arg.key, ["brg1","brg2"])] = oneOf(arg.value, ["OFF","NAV1","NAV2","FMS","ADF"]); break;
      case "minimum":
        if (arg.mode === "OFF") state.minimums = {mode:"OFF",value:0};
        else {
          const m = oneOf(arg.mode, ["BARO","RA"]);
          state.minimums = {mode:m, value:numeric(arg.value,0,m === "RA" ? 2500 : 16000)};
        }
        break;
      case "bug": {
        const b = state.bugs[oneOf(arg.key, bugNames)];
        const speed = numeric(arg.value, 40, 240); b.speed = speed; b.enabled = Boolean(arg.enabled); break;
      }
      case "toggle-bug": {
        const b = state.bugs[oneOf(arg.key, bugNames)];
        if (b.speed === null) throw Error("Insira primeiro uma velocidade fictícia no exercício.");
        b.enabled = !b.enabled; break;
      }
      case "fuel-reset": sys.fuelUsed = 0; break;
      case "temp": sys[oneOf(arg.key, ["cockpitTemp","cabinTemp"])] = numeric(arg.value, 15, 27); break;
      case "prop-low": sys.propLowSpeed = !sys.propLowSpeed; break;
      case "low-cab": sys.lowCab = !sys.lowCab; break;
      case "elev-mode": sys.elevMode = oneOf(arg.value, ["FMS","MAN"]); break;
      case "field-elev":
        if (sys.elevMode !== "MAN") throw Error("Selecione MAN para editar a elevação.");
        sys.fieldElev = numeric(arg.value,-1000,15000); break;
      case "reset":
        tcsHeld=false;
        clearTimeout(identTimer); Object.assign(state, initial()); break;
      default: throw Error("Comando desconhecido.");
    }
    notify(action,arg);
    return state;
  }
  function node(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function group(parent, title, cls = "") {
    const g = node("section", "avn-group " + cls);
    if (title) g.append(node("h4", "", title));
    parent.append(g);
    return g;
  }
  function row(parent) {const r = node("div","avn-row"); parent.append(r); return r;}
  function note(parent, text) {parent.append(node("p","avn-note",text));}
  function button(parent, text, click, active = false, disabled = false) {
    const b = node("button", "avn-key" + (active ? " is-on" : ""), text);
    b.type = "button"; b.disabled = disabled; b.addEventListener("click",click);
    if (active) b.setAttribute("aria-pressed","true");
    parent.append(b);
    return b;
  }
  function submit(view, action, args = {}, success = "") {
    try {
      view.message = success; view.invalid = false;
      act(action, {...args, seat:view.seat});
    } catch (e) {
      view.invalid = true; view.message = e.message;
      const msg = view.el.querySelector(".avn-status");
      if (msg) {msg.textContent = e.message; msg.classList.add("is-error");}
    }
  }
  function keys(view, parent, options, selected, onSelect) {
    const r = row(parent);
    for (const [value, caption] of options.map(o => Array.isArray(o) ? o : [o,o])) {
      const key = button(r, caption, () => onSelect(value), value === selected);
      key.setAttribute("aria-pressed", String(value === selected));
    }
    return r;
  }
  function tabs(view, parent, options, name) {
    if (!options.includes(view[name])) view[name] = options[0];
    keys(view,parent,options,view[name],value => {view[name] = value;view.message = "";paint(view);});
  }
  function input(parent, label, value, submitText, onSubmit, extraButton) {
    const form = node("form","avn-form");
    const l = node("label","avn-label");
    l.append(node("span","",label));
    const field = node("input","avn-input");
    field.type = "text"; field.inputMode = "decimal"; field.value = value;
    field.autocomplete = "off"; field.spellcheck = false;
    field.addEventListener("focus",() => field.select());
    l.append(field); form.append(l);
    const confirm = node("button","avn-key avn-enter",submitText); confirm.type = "submit";
    form.append(confirm);
    form.addEventListener("submit",e => {e.preventDefault();onSubmit(field.value);});
    if (extraButton) button(form,extraButton[0],() => extraButton[1](field.value));
    parent.append(form); return field;
  }
  function values(parent, items) {
    const dl = node("dl","avn-values");
    for (const [name,value] of items) {
      const d = node("div","");
      d.append(node("dt","",name),node("dd","",String(value))); dl.append(d);
    }
    parent.append(dl);
  }
  function refs(parent, entries) {
    const bar = node("div","avn-refs"); bar.append(node("span","","Pilot’s Guide · Rev. A"));
    for (const [label,page] of entries) {
      const a = node("a","","p. " + label); a.href = "assets/pilots-guide.pdf#page=" + (page+20);
      a.target = "_blank"; a.rel = "noopener";
      a.addEventListener("click",e => {
        const event = new CustomEvent("avionics-reference",{detail:{page},cancelable:true});
        if (!window.dispatchEvent(event)) e.preventDefault();
      }); bar.append(a);
    }
    parent.append(bar);
  }
  function seatKeys(v,parent) {
    keys(v,parent,[["pilot","Pilot"],["copilot","Copilot"]],v.seat,seat => {v.seat = seat; v.message = "";paint(v);});
  }
  function renderRadios(v,root) {
    tabs(v,root,["COM","NAV"],"band");
    const currentRadios = radios.filter(k => k.startsWith(v.band));
    if (!currentRadios.includes(v.radio)) v.radio = currentRadios[0];
    const bank = group(root,"Audio & Radios");
    const tbl = node("div","avn-table");
    for (const r of currentRadios) {
      const x = state[r.toLowerCase()], line = node("div","avn-freq");
      line.append(node("strong","",r));
      const active = button(line,x.active,() => submit(v,"swap",{radio:r},r + " · ACTV ↔ STBY"));
      active.setAttribute("aria-label",r + " ACTV " + x.active + " · trocar com STBY");
      active.prepend(node("small","","ACTV ↔"));
      const standby = button(line,x.standby,() => {v.radio = r;paint(v);},v.radio === r);
      standby.prepend(node("small","","STBY")); standby.setAttribute("aria-label",r + " STBY " + x.standby + " · editar");
      tbl.append(line);
    }
    bank.append(tbl);
    if(v.band==="NAV"){
      button(bank,"VOR / ILS · NAV Receivers",()=>globalThis.Studio?.open("NAV Receivers",undefined,{receiver:v.radio}));
      const aux=button(bank,"ADF / DME",()=>globalThis.Studio?.open("ADF & DME"));
      aux.setAttribute("aria-label","Abrir sintonia do ADF e DME");
    }
    const edit = group(root,v.radio + " · Standby frequency");
    input(edit,"Frequency · MHz",state[v.radio.toLowerCase()].standby,"Enter",
      value => submit(v,"frequency",{radio:v.radio,value},v.radio + " · Standby atualizado."),
      ["Transfer",value => submit(v,"frequency",{radio:v.radio,value,transfer:true},v.radio + " · Frequência ativa atualizada.")]);
    if (v.band === "COM") {
      const setting = group(root,"COM channel spacing");
      keys(v,setting,[["25","25.0 kHz"],["8.33","8.33 kHz"]],state.spacing,value => submit(v,"spacing",{value}));
    }
    refs(root,v.band === "COM" ? [["140–142",140],["153",153]] : [["158–160",158]]);
  }
  function renderAudio(v,root) {
    seatKeys(v,root);
    const aud = state.audio[v.seat], g = group(root,"COM · Microphone");
    keys(v,g,["COM1","COM2"],aud.mic,value => submit(v,"mic",{value}));
    const mon = group(root,"Monitor");
    const r = row(mon);
    button(r,"MON " + (aud.mic === "COM1" ? "COM2":"COM1"),() => submit(v,"monitor"),aud.monitor);
    for (const n of ["nav1","nav2"]) button(r,n.toUpperCase(),() => submit(v,"nav-monitor",{value:n}),aud[n]);
    const vol = group(root,"Volume do exercício");
    input(vol,"Nível · %",aud.volume,"Enter",value => submit(v,"volume",{value}));
    note(vol,"A indicação de escuta muda por assento. As frequências COM e NAV são comuns aos dois lados.");
    refs(root,[["138–140",138],["154",154],["158",158]]);
  }
  function renderXpdr(v,root) {
    const g = group(root,"XPDR / TCAS Mode");
    keys(v,g,xpdrModes,state.xpdrMode,value => submit(v,"xpdr-mode",{value}));
    const code = group(root,"Transponder code");
    input(code,"Squawk · 0000–7777",state.xpdrCode,"Enter",value => submit(v,"code",{value},"Código atualizado."));
    const r = row(code);
    button(r,state.ident ? "IDENT · ativo" : "IDENT",() => submit(v,"ident"),state.ident,state.xpdrMode === "STBY");
    note(g,"Modo selecionado no exercício. Auto e TA Only identificam a seleção XPDR/TCAS. Os contatos e alertas TCAS dependem de outro modelo.");
    refs(root,[["174–176",174],["179–181",179]]);
  }
  function renderAfcs(v,root) {
    const box = group(root,"Flight mode annunciator","avn-fma");
    const flags = node("div","avn-flags");
    flags.append(node("b","avn-active",state.lateral || "—"),node("b","avn-green",[state.ap && "AP",state.yd && "YD",state.at && "AT"].filter(Boolean).join(" ") || "·"),node("b","avn-active",state.vertical || "—"));
    box.append(flags);
    const armed = node("div","avn-flags avn-armed");
    armed.append(node("span","",""),node("span","",""),node("span","",state.armedVertical || "—")); box.append(armed);
    const g = group(root,"AFCS controller");
    const r = row(g);
    for (const key of ["FD","AP","HDG","NAV","APR","VNAV","ALT","VS","FLC","YD","BANK","AT"]) {
      const selected = key === "FD" ? state.fd : key === "AP" ? state.ap : key==="NAV"?["VOR","FMS"].includes(state.lateral)&&!state.approach:key==="APR"?state.approach:key==="AT"?state.at:key==="YD"?state.yd:key==="BANK"?state.halfBank:key==="VNAV"?state.vnav:state.lateral === key || state.vertical === key;
      button(r,key,() => submit(v,"mode",{value:key}),selected,key === "FD" && state.ap);
    }
    const target = group(root,"Selected references");
    const choices = [["heading","HDG"],["altitude","ALT"],["vs","VS"],["ias","IAS"]];
    keys(v,target,choices,v.refKey,k => {v.refKey = k;paint(v);});
    const key = v.refKey, text = {heading:"Heading · °",altitude:"Selected altitude · ft",vs:"Vertical speed · fpm",ias:"IAS reference · kt"};
    input(target,text[key],state[key],"Enter",value => submit(v,"target",{key,value},"Referência atualizada."));
    if (key === "vs") note(target,"Em VS, programe entre −5.000 e +5.000 fpm em passos de 100.");
    if (key === "ias") note(target,"Cenário MAN, faixa didática de 110–240 kt. No avião o limite inferior depende das condições de voo.");
    if (state.vertical === "ALT") values(target,[["Altitude Reference",(state.holdAltitude ?? state.actualAltitude) + " FT"]]);
    const ex = group(root,"Demonstração de captura");
    button(row(ex),state.vertical === "ALTS" ? "Simular nivelamento" : "Simular aproximação da altitude",() => submit(v,"capture"),false,!((state.armedVertical === "ALTS" && state.actualAltitude !== state.altitude) || state.vertical === "ALTS"));
    note(ex,"Com o voo em execução, o modelo acompanha o modo e a altitude selecionada. Os botões de demonstração permitem praticar a captura com o cenário pausado.");
    refs(root,[["641–643",641],["650",650],["657–664",657],["685",685]]);
  }
  function renderPfd(v,root) {
    seatKeys(v,root); tabs(v,root,["Altimeter","Navigation","Minimums","Speed Bugs"],"pfdTab");
    const p = state.pfds[v.seat];
    if (v.pfdTab === "Altimeter") {
      const g = group(root,"Barometric setting");
      keys(v,g,[["IN","inHg"],["HPA","hPa"]],state.baroUnit,value => submit(v,"baro-unit",{value}));
      const preset = state.baroUnit === "IN" ? p.baro.toFixed(2) : String(Math.round(p.baro * 33.86389));
      input(g,(p.std ? "Preset BARO · " : "BARO · ") + (state.baroUnit === "IN" ? "inHg":"hPa"),preset,p.std ? "Preset" : "Enter",value => submit(v,"baro",{value}));
      const r = row(g); button(r,"STD BARO",() => submit(v,"std"),p.std);
      button(r,"BARO Sync",() => submit(v,"baro-sync"),state.baroSync);
      note(g,"Faixa do exercício de 27.00 a 32.00 inHg ou 914 a 1084 hPa.");
      refs(root,[["77–79",77]]);
    } else if (v.pfdTab === "Navigation") {
      const nav = group(root,"NAV Source");
      keys(v,nav,["FMS","NAV1","NAV2"],p.cdi,value => submit(v,"cdi",{value}));
      for (const [key,label] of [["brg1","Nav Info 1"],["brg2","Nav Info 2"]]) {
        const g = group(root,label);
        keys(v,g,["OFF","NAV1","NAV2","FMS","ADF"],p[key],value => submit(v,"bearing",{key,value}));
      }
      button(nav,"NAV Receivers · selecionar curso",()=>globalThis.Studio?.open("NAV Receivers",undefined,{receiver:p.cdi==="NAV2"?"NAV2":"NAV1"}));
      refs(root,[["91–93",91],["158",158]]);
    } else if (v.pfdTab === "Minimums") {
      const g = group(root,"Minimum altitude alert"); const m = state.minimums;
      const mode = v.minMode || (m.mode === "OFF" ? "BARO" : m.mode);
      keys(v,g,["BARO","RA"],mode,value => {v.minMode = value;paint(v);});
      input(g,mode + " minimum · ft",m.mode === mode ? m.value : "","Enter",value => submit(v,"minimum",{mode,value}));
      button(row(g),"Delete MINS",() => submit(v,"minimum",{mode:"OFF"}),false,m.mode === "OFF");
      values(g,[["Ambos os PFD",m.mode === "OFF" ? "OFF" : m.mode + " MIN " + m.value + " FT"]]);
      refs(root,[["112–114",112]]);
    } else {
      const g = group(root,"Speed Bugs"); const key = v.bug;
      keys(v,g,bugNames,key,name => {v.bug=name;paint(v);});
      const b = state.bugs[key];
      input(g,key + " · kt",b.speed ?? "","Enter",value => submit(v,"bug",{key,value,enabled:true}));
      button(row(g),(b.enabled ? "Ocultar " : "Mostrar ") + key,() => submit(v,"toggle-bug",{key}),b.enabled,b.speed === null);
      note(g,"Insira uma velocidade fictícia para ver seu bug no exercício. Faixa de entrada de 40–240 kt. Os valores de performance dependem do avião e das condições.");
      refs(root,[["74–75",74]]);
    }
  }
  function renderSystems(v,root) {
    tabs(v,root,["Engine","Fuel","Electrical","ECS"],"sysTab");
    const sys = state.systems;
    const io=globalThis.AirframeSim?.indications();
    const g = group(root,v.sysTab + " · Summary");
    if (v.sysTab === "Engine") {
      values(g,[["TRQ",(io?.torque??70)+" %"],["NG",(io?.ng??88.5)+" %"],["NP",(io?.np??1700)+" RPM"],["ITT",(io?.itt??682)+" °C"],["OIL PRESS",(io?.oilPressure??106)+" PSI"],["OIL TEMP",(io?.oilTemp??79)+" °C"]]);
      button(row(g),"Prop Low Speed · " + (sys.propLowSpeed ? "ON" : "OFF"),() => submit(v,"prop-low",{}));
      note(g,"Indicações de treino calculadas a partir do estado do motor e da alavanca de potência.");
      refs(root,[["122–124",122],["126–129",126]]);
    } else if (v.sysTab === "Fuel") {
      const levels = node("div","avn-tanks");
      for (const [name,amount] of [["L TANK",sys.fuelL],["R TANK",sys.fuelR]]) {
        const d = node("div",""); const meter = document.createElement("meter");
        meter.min = 0; meter.max = 1334; meter.value = amount; meter.setAttribute("aria-label",name);
        d.append(node("small","",name),meter,node("b","",Math.round(amount) + " LB")); levels.append(d);
      }
      g.append(levels);
      values(g,[["TOTAL FUEL",Math.round(sys.fuelL+sys.fuelR)+" LB"],["FUEL FLOW",(io?.fuelFlow??sys.fuelFlow)+" LB/H"],["FUEL USED",Math.round(sys.fuelUsed)+" LB"]]);
      button(row(g),"Fuel Reset",() => submit(v,"fuel-reset",{},"Contador de combustível usado zerado no exercício."));
      refs(root,[["124",124],["129",129]]);
    } else if (v.sysTab === "Electrical") {
      tabs(v,g,["Battery","Generator"],"elecTab");
      if (v.elecTab === "Battery") values(g,[["BAT1",(io?.bat1??27.7)+" V"],["BAT1 CURRENT",(io?.batAmps??2)+" A"],["BAT2",(io?.bat2??27.6)+" V"],["BAT2 CURRENT",(io?.batAmps??2)+" A"]]);
      else values(g,[["GEN1",(io?.gen1??28)+" V"],["GEN1 CURRENT",(io?.amps1??62)+" A"],["GEN2",(io?.gen2??28)+" V"],["GEN2 CURRENT",(io?.amps2??58)+" A"]]);
      note(g,"Acione os comandos do painel elétrico e observe tensão e carga no cenário.");
      refs(root,[["125",125],["128–129",128]]);
    } else {
      for (const [key,label] of [["cockpitTemp","CKPT TEMP"],["cabinTemp","CAB TEMP"]]) {
        const shown=globalThis.SystemSummary?.temperature(sys[key])||{unit:'°C',value:sys[key]};
        input(g,label+" · "+shown.unit,shown.value,"Enter",value=>submit(v,"temp",{key,value:shown.unit==='°F'&&String(value).trim()?Math.round((Number(value)-32)*5/9):value}));
      }
      button(row(g),"Low CAB · " + (sys.lowCab ? "ON" : "OFF"),() => submit(v,"low-cab",{}));
      const elev = group(root,"Field elevation");
      keys(v,elev,["FMS","MAN"],sys.elevMode,value => submit(v,"elev-mode",{value}));
      if (sys.elevMode === "MAN") input(elev,"MAN ELEV · ft",sys.fieldElev,"Enter",value => submit(v,"field-elev",{value}));
      else {
        const f=globalThis.FlightSuite?.state?.(),dest=f?.points?.find(p=>p.id===f?.route?.at(-1));
        const altitude=f?.navGuidance?.approach?.thresholdElevationFt??dest?.elevationFt??dest?.elevation;
        values(elev,[["FMS ELEV",Number.isFinite(altitude)?Math.round(altitude)+" FT":"—"]]);
      }
      note(elev,"Em FMS, a elevação vem da pista ou do aeroporto de destino quando disponível. Em MAN, use o campo de elevação do cenário.");
      refs(root,[["126",126],["130–131",130]]);
    }
  }
  function refreshSystems(){for(const v of roots){if(v.el.isConnected&&["Aircraft Systems","AFCS"].includes(v.name)&&!v.host.contains(document.activeElement))paint(v);}}
  if(typeof window!=="undefined"){window.addEventListener("airframe-change",refreshSystems);let stamp=0;window.addEventListener("flight-change",()=>{if(Date.now()-stamp>1000){stamp=Date.now();refreshSystems();}});}
  const renderers = {"Radios":renderRadios,"Audio":renderAudio,"Transponder":renderXpdr,"AFCS":renderAfcs,"PFD Settings":renderPfd,"Aircraft Systems":renderSystems};
  function paint(v) {
    const content = node("div","avn-body");
    renderers[v.name](v,content);
    const status = node("p","avn-status" + (v.invalid ? " is-error":""),v.message);
    status.setAttribute("aria-live","polite");
    v.el.replaceChildren(content,status);
  }
  function mount(host,name,seat = "pilot",entry = "", options = {}) {
    if (!host || !appNames.includes(name)) return false;
    for (const r of roots) if (r.host === host || !r.el.isConnected) roots.delete(r);
    const el = node("div","avn");
    host.replaceChildren(el);
    const v = {host,el,name,seat:isSeat(seat) ? seat : "pilot",message:"",invalid:false,
      band:"COM",radio:"COM1",refKey:"heading",pfdTab:"Altimeter",minMode:null,bug:bugNames.includes(options.bug)?options.bug:"Vr",sysTab:"Engine",elecTab:"Battery"};
    if(name==="Radios"&&radios.includes(entry)){v.radio=entry;v.band=entry.startsWith("NAV")?"NAV":"COM";}
    if(name==="PFD Settings"&&["Speed Bugs","Altimeter","Navigation","Minimums"].includes(entry))v.pfdTab=entry;
    if(name==="Aircraft Systems"&&["Engine","Fuel","Electrical","ECS"].includes(entry))v.sysTab=entry;
    roots.add(v); paint(v); return true;
  }
  function snapshot(){
    const template=initial();
    for(const key of Object.keys(template))template[key]=structuredClone(state[key]);
    template.ident=false;
    return template;
  }
  function restore(data){
    function valid(value,example){
      if(example===null)return value===null||Number.isFinite(value);
      if(typeof example==='number')return Number.isFinite(value);
      if(typeof example==='boolean')return typeof value==='boolean';
      if(typeof example==='string')return typeof value==='string'&&value.length<=45&&!/[<>&]/.test(value);
      return value&&typeof value==='object'&&Object.keys(example).every(key=>valid(value[key],example[key]));
    }
    const template=initial();
    if(data?.systems && typeof data.systems === 'object') {
      const systems={propLowSpeed:false,lowCab:false,...data.systems};
      for (const key of ['cockpitTemp','cabinTemp']) {
        if (Number.isFinite(systems[key])) systems[key]=Math.max(15,Math.min(27,systems[key]));
      }
      data={...data,systems};
    }
    if(!data||typeof data!=="object")return false;
    data={speedSource:"MAN",speedUnit:"IAS",selectedMach:null,...data};
    if(!["MAN","FMS"].includes(data.speedSource)||!["IAS","Mach"].includes(data.speedUnit)||!valid(data,template))return false;
    tcsHeld=false;
    clearTimeout(identTimer);
    for(const key of Object.keys(template))state[key]=structuredClone(data[key]);
    state.ident=false;globalThis.GuidanceApp?.stop?.(false);notify('restore',{});return true;
  }
  return Object.freeze({mount,state,act,reference,speedInUnit,selectedIAS,get tcsHeld(){return tcsHeld;},frequency,snapshot,restore, appNames:Object.freeze(appNames)});
})();
