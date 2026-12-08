/* Stationary, shared stimulus for testing avionics indications on both seats. */
globalThis.PanelBench=(()=>{
  'use strict';
  const def={actualHeading:[0,359,1,'Proa magnética · °'],actualIAS:[0,320,1,'Velocidade indicada · kt'],actualAltitude:[-1000,40000,1,'Altitude · ft'],actualVS:[-4000,4000,10,'Razão vertical · ft/min'],actualPitch:[-30,30,1,'Atitude longitudinal · °'],actualBank:[-65,65,1,'Inclinação lateral · °']};
  function apply(data){
    const a=AvionicsApp.state,f=FlightDeck.state;
    for(const [key,[min,max]] of Object.entries(def)){if(!Number.isFinite(data[key])||data[key]<min||data[key]>max)return false;}
    for(const key of Object.keys(def))a[key]=data[key];
    Object.assign(f,{heading:(a.actualHeading+(f.base?.variation||0)+360)%360,altitude:a.actualAltitude,speed:a.actualIAS,vs:a.actualVS,pitch:a.actualPitch,bank:a.actualBank,onGround:a.actualIAS===0});
    window.dispatchEvent(new CustomEvent('panel-static-change'));Studio.refresh();return true;
  }
  function syncPosition(){
    const route=FlightSuite.state(),f=FlightDeck.state;if(route.position)f.position={...route.position};
    if(route.runway){f.base={...f.base,x:route.runway.x,y:route.runway.y,elevation:route.runway.elevationFt,heading:route.runway.trueHeading,variation:route.magneticVariation};f.groundElevation=route.runway.elevationFt;}
  }
  function mount(host){
    const root=document.createElement('section');root.className='native-page';host.append(root);
    const p=document.createElement('p');p.textContent='Defina as entradas dos instrumentos. A posição da aeronave permanece fixa enquanto você opera os displays.';root.append(p);
    const form=document.createElement('form');form.className='bench-fields';root.append(form);
    const fields={};for(const [key,[min,max,step,title]] of Object.entries(def)){
      const label=document.createElement('label');label.textContent=title;const n=document.createElement('input');n.type='number';Object.assign(n,{min,max,step,required:true,value:Math.round((AvionicsApp.state[key]||0)/step)*step});label.append(n);form.append(label);fields[key]=n;
    }
    const b=document.createElement('button');b.type='submit';b.textContent='Aplicar aos instrumentos';form.append(b);const out=document.createElement('output');out.setAttribute('role','status');root.append(out);
    form.onsubmit=e=>{e.preventDefault();if(apply(Object.fromEntries(Object.entries(fields).map(([key,n])=>[key,n.valueAsNumber]))))out.textContent='Indicações atualizadas nos displays.';};
    const sources=document.createElement('div');sources.className='cmdrow';root.append(sources);
    for(const [name,title] of [['Electrical Panel','Alimentação elétrica'],['Sensor Status','Fontes e sensores'],['Reversionary Mode','Falhas de display']]){const b=document.createElement('button');b.type='button';b.dataset.open=name;b.textContent=title;sources.append(b);}
  }
  function start(){
    syncPosition();const s=AvionicsApp.state;apply(Object.fromEntries(Object.keys(def).map(k=>[k,s[k]||0])));
    window.addEventListener('flight-change',syncPosition);
    // The avionics and the engine instrument bench remain powered without moving the aircraft.
    let last=performance.now();setInterval(()=>{const now=performance.now(),dt=Math.min((now-last)/1000,1);last=now;if(document.hidden)return;
      const d=FlightDeck.state;AirframeSim.step(dt,{throttle:d.throttle,airspeed:d.speed,onGround:d.onGround});
    },350);
  }
  return {mount,start,apply};
})();
