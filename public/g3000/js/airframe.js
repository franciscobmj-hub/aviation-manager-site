/* Local mechanical/electrical model for the PC-12 study cockpit. */
(() => {
  'use strict';
  const clamp=(n,low,high)=>Math.max(low,Math.min(high,n));
  const lag=(current,target,dt,time)=>current+(target-current)*(-Math.expm1(-dt/time));
  const round=(n,digits=0)=>Number(n.toFixed(digits));
  const phases=['OFF','CRANKING','STARTING','RUNNING','COASTING'];
  const modelNote='Modelo didático. Tempos de resposta, cargas elétricas, consumo e curvas de potência são aproximados. As indicações seguem as unidades do Pilot’s Guide, pp. 122–126.';
  function initial(kind){
    const cold=kind==='cold',ground=cold||kind==='ground',power=ground?0:kind==='final' ? .28 : .64;
    return {
      master:!cold,bat1:!cold,bat2:!cold,gen1:!cold,gen2:!cold,groundPower:false,busTie:true,standbyBus:!cold,cabinBus:!cold,
      engine:!cold,enginePhase:cold?'OFF':'RUNNING',runSelected:!cold,starter:false,ignition:false,
      gear:ground||kind==='final'?'DOWN':'UP',flaps:kind==='final'?30:0,park:ground,pumpL:false,pumpR:false,
      trimInterrupt:false,flapInterrupt:false,lights:{},ice:{},cabin:{},circuits:{},displayBrightness:{PPFD:100,MFD:100,CPFD:100,SDU1:100,SDU2:100},
      core:cold?0:.61+.35*power,propeller:cold?0:900+800*power,torque:cold?0:7+89*power,itt:cold?22:430+310*power,
      oilTemp:cold?22:61+19*power,oilPressure:cold?0:82+25*power,fuelFlow:cold?0:100+465*power,
      fuelCarry:0,battery1:1,battery2:1,throttle:power,lampTest:false,fireTest:false
    };
  }
  const state=initial('air');
  const breakerBanks = ['esquerda · externo','esquerda · interno','direita · interno','direita · externo'];
  const controls = {
    'Trem de pouso':'Landing Gear','Freio de estacionamento':'Parking Brake','Proteção contra gelo':'Ice Protection',
    'Painel elétrico e sistemas':'Electrical Panel','SYSTEM TEST':'System Tests','ELECTRICAL POWER MANAGEMENT':'Electrical Panel',
    'FUEL PUMPS':'Fuel Pumps','ENGINE':'Engine Controls','EXTERNAL LIGHTS':'External Lights','PASSENGER WARNING':'Passenger Signs',
    'Potência e flapes':'Power & Flaps',POWER:'Power & Flaps',FLAP:'Power & Flaps',
    'Compensadores e FLAP INTERRUPT':'Trim & Flaps','Compensadores':'Trim & Flaps','FLAP INTERRUPT':'Trim & Flaps',
    'Iluminação das telas':'Display Lighting','Luzes do painel':'Cabin Lighting','Luzes da cabine':'Cabin Lighting',
    'Cronômetro':'Timers & Messages','Bússola magnética':'Standby Instruments','Instrumento de reserva':'Standby Instruments',
    'PROBES e para-brisas':'Ice Protection','INERT SEP, PROPELLER e BOOTS':'Ice Protection'
  };
  function breakers(){ return (globalThis.PosterLabels||[]).filter(row=>row[1].startsWith('Disjuntores')).map(([name,group,rect])=>({name,group,id:name+'@'+rect[0]+','+rect[1]})); }
  const entries=breakers(),byName=new Map();
  entries.forEach(b=>{if(!byName.has(b.name))byName.set(b.name,[]);byName.get(b.name).push(b.id);});
  const intact=name=>!byName.has(name)||byName.get(name).some(id=>!state.circuits[id]);
  const systems=()=>globalThis.AvionicsApp?.state?.systems;
  const hasFuel=()=>{const f=systems();return !f||f.fuelL+f.fuelR>0;};
  function buses(){
    const generating=state.engine&&hasFuel()&&state.enginePhase==='RUNNING'&&state.core>.47;
    const gen1=state.master&&state.gen1&&generating,gen2=state.master&&state.gen2&&generating;
    const leftFeed=state.master&&(gen1||state.groundPower||state.bat1&&state.battery1>.002);
    const rightFeed=state.master&&(gen2||state.groundPower||state.bat2&&state.battery2>.002);
    const essential=leftFeed||state.busTie&&rightFeed,main=rightFeed||state.busTie&&leftFeed;
    return {gen1,gen2,essential,main,standby:state.standbyBus&&(essential||main),avionics1:essential,avionics2:main,cabin:state.cabinBus&&main};
  }
  const electrical=()=>{const b=buses();return b.essential||b.main;};
  function powered(display){
    const b=buses();
    switch(display){
      case 'PPFD':return b.essential&&intact('PFD PILOT');
      case 'MFD':return b.essential&&intact('MFD')||b.standby&&intact('MFD STBY');
      case 'SDU1':return b.essential&&intact('SDU 1')||b.standby&&intact('SDU 1 STBY');
      case 'CPFD':return b.avionics2&&intact('PFD COPILOT');
      case 'SDU2':return b.main&&intact('SDU 2');
      default:return false;
    }
  }
  function indications(){
    const b=buses(),online=b.essential||b.main,charging=b.gen1||b.gen2||state.groundPower&&state.master;
    const start=state.starter&&b.essential&&intact('STARTER');
    const load=online?18+9*Number(b.avionics2)+7*Number(b.cabin)+Object.values(state.lights).filter(Boolean).length*3+Object.values(state.ice).filter(Boolean).length*7+(start?80:0):0;
    const count=Number(b.gen1)+Number(b.gen2),amps=round(load/(count||1));
    const batteryV=q=>round(21+3.5*q-(start?1.7:0),1);
    const volts=online?(charging?28:Math.max(state.bat1?batteryV(state.battery1):0,state.bat2?batteryV(state.battery2):0)):0;
    const combustion=state.engine&&hasFuel();
    const autoPump=state.runSelected&&(combustion||start),available=combustion?clamp((state.core-.20)/.41,0,1):0;
    return {torque:round(state.torque),ng:round(100*state.core,1),np:round(state.propeller),itt:round(state.itt),oilPressure:round(state.oilPressure),oilTemp:round(state.oilTemp),
      fuelFlow:combustion?round(state.fuelFlow):0,enginePhase:state.enginePhase,powerAvailable:available,shaftPower:combustion?clamp(state.torque/96,0,1):0,
      starter:start,ignition:b.essential&&intact('IGNITION')&&(state.ignition||state.enginePhase==='STARTING'||start&&state.runSelected),
      buses:b,volts,gen1:b.gen1?28:0,gen2:b.gen2?28:0,amps1:b.gen1?amps:0,amps2:b.gen2?amps:0,
      bat1:state.bat1&&state.master?(charging?27.7:batteryV(state.battery1)):0,bat2:state.bat2&&state.master?(charging?27.6:batteryV(state.battery2)):0,
      batAmps:!online||!state.bat1&&!state.bat2?0:charging?2:-round(load/(Number(state.bat1)+Number(state.bat2)||1)),
      pumpL:b.avionics1&&(state.pumpL||autoPump)&&intact('LH FUEL PUMP'),pumpR:b.essential&&(state.pumpR||autoPump)&&intact('RH FUEL PUMP')};
  }
  function notify(){window.dispatchEvent(new CustomEvent('airframe-change',{detail:state}));}
  function consume(amount){
    const f=systems();if(!f||amount<=0)return;
    const fuel=Math.max(0,f.fuelL+f.fuelR),used=Math.min(fuel,Math.floor(state.fuelCarry+amount));
    state.fuelCarry=fuel>used?state.fuelCarry+amount-used:0;
    const left=clamp(Math.round((f.fuelL-f.fuelR+used)/2),Math.max(0,used-f.fuelR),Math.min(used,f.fuelL));
    if(used>0){f.fuelL-=left;f.fuelR-=used-left;f.fuelUsed=(f.fuelUsed||0)+used;}
  }
  function setRun(value){
    state.runSelected=Boolean(value);
    if(!state.runSelected){state.engine=false;state.enginePhase=state.core>.015?'COASTING':'OFF';state.fuelFlow=0;}
    notify();return state.runSelected;
  }
  function toggleStarter(){
    if(state.starter){state.starter=false;if(!state.engine)state.enginePhase='COASTING';}
    else if(!state.engine&&buses().essential&&intact('STARTER')){state.starter=true;state.enginePhase='CRANKING';}
    notify();return state.starter;
  }
  function configureStart(kind='air'){
    if(!['cold','ground','air','final'].includes(kind))return false;
    Object.assign(state,initial(kind));const f=systems();
    if(f&&!hasFuel()&&kind!=='cold'){f.fuelL=722;f.fuelR=718;f.fuelUsed=0;}
    if(f)f.fuelFlow=round(state.fuelFlow);
    notify();return true;
  }
  const reset=onGround=>configureStart(onGround?'ground':'air');
  function setGear(value){
    if(!['UP','DOWN'].includes(value)||value==='UP'&&globalThis.FlightDeck?.state?.onGround||!buses().essential)return false;
    state.gear=value;notify();return true;
  }
  function setFlaps(value){
    if(![0,15,30,40].includes(value)||state.flapInterrupt||!buses().essential)return false;
    state.flaps=value;notify();return true;
  }
  let uiClock=0,refreshVisiblePlant=null;
  window.addEventListener('airframe-tick',()=>{if(!refreshVisiblePlant)return;if(refreshVisiblePlant.host.isConnected)refreshVisiblePlant.update();else refreshVisiblePlant=null;});
  function step(seconds,inputs={}){
    if(!Number.isFinite(seconds)||seconds<=0)return;
    const throttle=clamp(Number.isFinite(inputs.throttle)?inputs.throttle/100:state.throttle,0,1);
    const airspeed=Math.max(0,Number(inputs.airspeed)||0),prior=state.enginePhase,oldBuses=buses();state.throttle=throttle;
    if(inputs.onGround===false&&state.groundPower)state.groundPower=false;
    // Subdivide unusually large calls. Starter, shaft and governor lags are exercise curves, not AFM limits.
    for(let left=seconds;left>1e-7;){const dt=Math.min(1,left);left-=dt;
      const io=indications(),controller=intact('EEC CH A')||intact('EEC CH B');
      if(state.starter&&!io.starter)state.starter=false;
      if(state.engine&&(!state.runSelected||!hasFuel()||!controller)){state.engine=false;state.starter=false;state.enginePhase='COASTING';}
      if(!state.engine&&io.starter&&state.runSelected&&state.core>.12&&hasFuel()&&controller&&io.ignition){state.engine=true;state.enginePhase='STARTING';}
      const wind=inputs.onGround?0:clamp(airspeed/250,0,1),coreTarget=state.engine ? .61+.35*throttle : io.starter ? .28 : .055*wind;
      state.core=lag(state.core,coreTarget,dt,state.enginePhase==='STARTING'?4.5:state.engine?2.3:io.starter?3.3:7);
      if(state.enginePhase==='STARTING'&&state.core>=.52){state.starter=false;state.enginePhase='RUNNING';}
      if(!state.engine)state.enginePhase=state.starter?'CRANKING':state.core>.015||state.propeller>6?'COASTING':'OFF';
      const produced=state.engine?clamp((state.core-.2)/.41,0,1):0;
      state.torque=lag(state.torque,produced*(7+89*throttle),dt,1.9);
      state.propeller=lag(state.propeller,state.engine?produced*(900+800*Math.min(1,1.5*throttle)):240*wind,dt,state.engine?3:8);
      state.itt=lag(state.itt,state.engine?(state.enginePhase==='STARTING'?600:430+310*throttle):22+14*wind,dt,state.engine?3.5:40);
      state.oilPressure=lag(state.oilPressure,state.core>0?clamp(state.core/.61,0,1)*(82+25*throttle):0,dt,2.2);
      state.oilTemp=lag(state.oilTemp,state.engine?61+19*throttle:22,dt,state.engine?74:150);
      state.fuelFlow=state.engine?lag(state.fuelFlow,100+465*throttle,dt,2):0;
      consume(state.fuelFlow*dt/3600);
      if(state.engine&&!hasFuel()){state.engine=false;state.enginePhase='COASTING';state.starter=false;state.fuelFlow=0;}
      if(state.master){for(const n of [1,2])if(state['bat'+n]){const charge=io.batAmps>=0 ? .00003 : -Math.abs(io.batAmps)/220000;state['battery'+n]=clamp(state['battery'+n]+charge*dt,0,1);}}
    }
    if(systems())systems().fuelFlow=round(state.fuelFlow);
    uiClock+=seconds;const b=buses();
    if(prior!==state.enginePhase||oldBuses.gen1!==b.gen1||oldBuses.gen2!==b.gen2||oldBuses.main!==b.main||oldBuses.essential!==b.essential)notify();
    if(uiClock>=.2){uiClock=0;window.dispatchEvent(new Event('airframe-tick'));}
  }
  function restore(saved){
    if(!saved||typeof saved!=='object')return false;
    const base=initial('air'),copy={...base};
    for(const k of Object.keys(base)){
      if(!(k in saved))continue;
      if(typeof base[k]==='boolean'){if(typeof saved[k]!=='boolean')return false;copy[k]=saved[k];}
      else if(typeof base[k]==='number'){if(!Number.isFinite(saved[k]))return false;copy[k]=saved[k];}
      else if(typeof base[k]==='object'){if(!saved[k]||Array.isArray(saved[k])||typeof saved[k]!=='object')return false;const record={};
        for(const [key,value] of Object.entries(saved[k])){
          if(key==='__proto__'||key==='constructor')return false;
          if(k==='displayBrightness'){if(!(key in base[k])||!Number.isFinite(value)||value<0||value>100)return false;record[key]=value;}
          else {if(typeof value!=='boolean')return false;record[key]=value;}
        }copy[k]={...base[k],...record};
      }else copy[k]=saved[k];
    }
    if(!phases.includes(copy.enginePhase)||!['UP','DOWN'].includes(copy.gear)||![0,15,30,40].includes(copy.flaps))return false;
    if(['core','throttle','battery1','battery2','fuelCarry'].some(k=>copy[k]<0||copy[k]>1)||['propeller','torque','fuelFlow','oilPressure'].some(k=>copy[k]<0))return false;
    Object.assign(state,copy);if(systems())systems().fuelFlow=round(state.fuelFlow);notify();return true;
  }
  function matchRegion(name){
    if(name.startsWith('Disjuntores'))return 'Circuit Breakers';
    return controls[name];
  }
  const names=new Set([...Object.values(controls),'Circuit Breakers']);
  const flight=()=>globalThis.FlightDeck?.state||{};
  function mount(host,name,options={}){
    let bank=Number.isInteger(options.bank)?options.bank:1, query='',message='';
    const ui=DeckUI, action=(label,key,on)=>ui.key(label,key,on);
    const open=id=>Studio.open(id);
    function line(k,v){return ui.line(k,v);}
    function switches(list,obj,prefix=''){
      return '<div class="native-keys">'+list.map(([k,label])=>action(label,prefix+k,Boolean(obj[k]))).join('')+'</div>';
    }
    function range(k,label,val,min,max,step=1){return '<label class="native-slider">'+ui.esc(label)+'<input type="range" data-slide="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'"><output>'+val+'</output></label>';}
    function circuits(){
      const filtered=entries.filter(b=>b.group.includes(breakerBanks[bank])&&b.name.toLowerCase().includes(query.toLowerCase()));
      return '<div class="native-keys">'+['AVIONIC 1 / STBY','ESSENTIAL','AVIONIC 2 / MAIN','CABIN / NON ESS'].map((n,i)=>action(n,'bank-'+i,bank===i)).join('')+'</div><label class="native-field">Localizar circuito<input data-cb-query placeholder="PFD, PITOT, FUEL…" value="'+ui.esc(query)+'" type="search"></label><div data-breaker-list>'+breakerRows(filtered)+'</div>';
    }
    function breakerRows(list){return list.map(b=>'<button class="breaker" data-breaker="'+ui.esc(b.id)+'" aria-pressed="'+Boolean(state.circuits[b.id])+'"><span>'+ui.esc(b.name)+'</span><small>'+ui.esc(b.group.split(' · ').pop())+'</small><b>'+(state.circuits[b.id]?'PULL':'IN')+'</b></button>').join('')||'<p>Sem correspondência neste bloco.</p>';}
    function screen(){
      const io=indications();
      switch(name){
        case 'Circuit Breakers':return circuits()+'<p class="native-note">Os circuitos conservam a posição. A alimentação de displays e bombas está ligada às indicações do exercício.</p>';
        case 'Electrical Panel':return switches([['master','MASTER POWER'],['bat1','BAT 1'],['bat2','BAT 2'],['gen1','GEN 1'],['gen2','GEN 2'],['groundPower','EXT PWR'],['busTie','BUS TIE'],['standbyBus','STBY BUS'],['cabinBus','CABIN BUS']],state)+'<output data-plant></output>'+action('Circuit Breakers','open-Circuit Breakers')+action('Electrical Summary','open-Electrical')+'<p class="native-note">Barramentos e fontes representados por um circuito simplificado para visualizar alimentação e falhas.</p>';
        case 'System Tests':return action('LAMP','lampTest',state.lampTest)+action('FIRE WARN','fireTest',state.fireTest)+line('Indicação de teste',!electrical()?'Sem alimentação':state.fireTest?'FIRE WARN · TEST':state.lampTest?'LAMP · TEST':'Apagada');
        case 'Power & Flaps':case 'Trim & Flaps':return range('power','POWER · %',Math.round(flight().throttle??60),0,100)+range('trim','STAB TRIM · %',Math.round((flight().trim||0)*100),-100,100)+switches([['flapInterrupt','FLAP INTERRUPT'],['trimInterrupt','TRIM INTERRUPT']],state)+'<h4>FLAP</h4><div class="native-keys">'+[0,15,30,40].map(n=>action(n+'°','flaps-'+n,state.flaps===n)).join('')+'</div>'+line('Flap position',state.flaps+'°');
        case 'Landing Gear':return '<div class="native-keys">'+['UP','DOWN'].map(k=>action(k,'gear-'+k,state.gear===k)).join('')+'</div>'+line('Gear position',state.gear);
        case 'Parking Brake':return action('PARKING BRK','park',state.park)+line('Parking brake',state.park?'SET':'RELEASED');
        case 'Engine Controls':return '<div class="native-keys">'+action('RUN / OFF · '+(state.runSelected?'RUN':'OFF'),'run',state.runSelected)+action('STARTER · '+(state.starter?'ON':'OFF'),'starter',state.starter)+action('IGNITION · '+(state.ignition?'ON':'AUTO'),'ignition',state.ignition)+'</div><output data-plant></output>'+(!flight().running?action('Iniciar tempo simulado','play-clock'):'')+action('Engine Summary','open-Engine')+'<p class="native-note">'+modelNote+'</p>';
        case 'Fuel Pumps':return action('LH · '+(state.pumpL?'ON':'AUTO'),'pumpL',state.pumpL)+action('RH · '+(state.pumpR?'ON':'AUTO'),'pumpR',state.pumpR)+'<output data-plant></output>'+action('Fuel Summary','open-Fuel');
        case 'External Lights':return switches(['NAV','BEACON','STROBE','TAXI','LANDING','LOGO','PULSE','RECOG','WING'].map(x=>[x,x]),state.lights,'lights:')+line('DC BUS',io.volts+' V');
        case 'Cabin Lighting':return switches([['PANEL','CKPT PANEL'],['FLOOD','CKPT FLOOD'],['DOME','CKPT DOME'],['CABIN','CAB FLOOD']],state.lights,'lights:');
        case 'Passenger Signs':return switches([['SMOKING','NO SMOKING'],['SEATBELTS','SEAT BELTS']],state.cabin,'cabin:');
        case 'Ice Protection':return switches(['PROBES','LH WSHLD','RH WSHLD','INERT SEP','PROPELLER','BOOTS'].map(x=>[x,x]),state.ice,'ice:')+line('GEN 1 / GEN 2',io.amps1+' / '+io.amps2+' A');
        case 'Display Lighting':return Object.entries(state.displayBrightness).map(([id,v])=>range('brightness-'+id,id+' · %',v,15,100)).join('');
        case 'Standby Instruments':return '<output data-standby></output>';
      }
    }
    function updateStandby(){const o=host.querySelector('[data-standby]');if(o){const f=flight(),a=globalThis.AvionicsApp.state;o.innerHTML=line('Heading',Math.round(a.actualHeading)+'°')+line('Airspeed',Math.round(a.actualIAS)+' kt')+line('Altitude',Math.round(a.actualAltitude)+' ft')+line('Pitch / Bank',Math.round(f.pitch||0)+'° / '+Math.round(f.bank||0)+'°');}}
    function updatePlant(){
      const output=host.querySelector('[data-plant]');if(!output)return;const io=indications(),b=io.buses;
      const phasesPt={OFF:'Desligado',CRANKING:'Acionando o starter',STARTING:'Partida',RUNNING:'Funcionando',COASTING:'Desaceleração'};
      if(name==='Engine Controls'){
        output.innerHTML=line('Motor',phasesPt[state.enginePhase])+line('TRQ / NP',io.torque+' % / '+io.np+' RPM')+line('NG / ITT',io.ng+' % / '+io.itt+' °C')+line('OIL PRESS / TEMP',io.oilPressure+' PSI / '+io.oilTemp+' °C')+line('FUEL FLOW',io.fuelFlow+' PPH')+line('Starter / Ignition',(io.starter?'ON':'OFF')+' / '+(io.ignition?'ON':'OFF'));
        const starter=host.querySelector('[data-control="starter"]');if(starter){starter.textContent='STARTER · '+(state.starter?'ON':'OFF');starter.setAttribute('aria-pressed',String(state.starter));}
      }else if(name==='Electrical Panel')output.innerHTML=line('DC BUS',io.volts+' V')+line('GEN 1 / GEN 2',io.amps1+' / '+io.amps2+' A')+line('BAT 1 / BAT 2',io.bat1+' / '+io.bat2+' V')+line('ESSENTIAL / MAIN',(b.essential?'ON':'OFF')+' / '+(b.main?'ON':'OFF'))+line('STBY / CABIN',(b.standby?'ON':'OFF')+' / '+(b.cabin?'ON':'OFF'));
      else output.innerHTML=line('L Pump / R Pump',(io.pumpL?'ON':'OFF')+' / '+(io.pumpR?'ON':'OFF'))+line('FUEL FLOW',io.fuelFlow+' PPH');
    }
    function render(){host.innerHTML='<section class="native-page"><h3>'+ui.esc(name)+'</h3>'+screen()+'<p role="status" class="native-status">'+ui.esc(message)+'</p></section>';updateStandby();updatePlant();}
    host.onclick=e=>{
      const cb=e.target.closest('[data-breaker]');const k=e.target.closest('[data-control]')?.dataset.control;
      if(cb){const id=cb.dataset.breaker;state.circuits[id]=!state.circuits[id];message=id.split('@')[0]+' · '+(state.circuits[id]?'PULL':'IN');}
      else if(!k)return;
      else if(k.startsWith('open-'))return open(k.slice(5));
      else if(k.startsWith('bank-')){bank=Number(k.slice(5));query='';}
      else if(k.startsWith('gear-')){const pos=k.slice(5);message=setGear(pos)?'Gear '+pos:'Movimento do trem indisponível nesta condição do cenário.';}
      else if(k.startsWith('flaps-')){if(!setFlaps(Number(k.slice(6))))message='Comando de flap sem alimentação ou interrompido.';}
      else if(k==='run'){setRun(!state.runSelected);message=state.runSelected?'RUN selecionado.':'Corte selecionado.';}
      else if(k==='starter'){toggleStarter();message=state.starter?'STARTER ligado.':state.engine?'Motor em funcionamento.':!buses().essential||!intact('STARTER')?'STARTER sem alimentação.':'STARTER desligado.';}
      else if(k==='play-clock')globalThis.FlightDeck?.play?.();
      else if(k==='groundPower'&&!state.groundPower&&flight().onGround===false){message='EXT PWR disponível no solo neste exercício.';}
      else if(k.includes(':')){const [group,item]=k.split(':');state[group][item]=!state[group][item];}
      else if(typeof state[k]==='boolean')state[k]=!state[k];
      notify();render();
    };
    host.oninput=e=>{
      if(e.target.hasAttribute('data-cb-query')){query=e.target.value;host.querySelector('[data-breaker-list]').innerHTML=breakerRows(entries.filter(b=>b.group.includes(breakerBanks[bank])&&b.name.toLowerCase().includes(query.toLowerCase())));return;}
      const k=e.target.dataset.slide;if(!k)return;
      const v=Number(e.target.value);e.target.nextElementSibling.textContent=v;
      if(k.startsWith('brightness-'))state.displayBrightness[k.slice(11)]=v;
      else if(k==='power')globalThis.FlightDeck?.setControl('throttle',v);
      else if(!state.trimInterrupt)globalThis.FlightDeck?.setControl('trim',v/100);
      notify();
    };
    refreshVisiblePlant=['Engine Controls','Electrical Panel','Fuel Pumps'].includes(name)?{host,update:updatePlant}:null;
    if(name==='Standby Instruments'){const timer=setInterval(()=>host.isConnected?updateStandby():clearInterval(timer),400);}
    render();
  }
  globalThis.AirframeSim={state,powered,buses,electrical,indications,notify,reset,configureStart,step,restore,setGear,setFlaps,setRun,toggleStarter,setPark(value){state.park=Boolean(value);notify();},handles:k=>names.has(k),matchRegion,mount};
})();
