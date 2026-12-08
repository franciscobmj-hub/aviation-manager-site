// The MFW opened by the SDU PERF VNAV Plan button. Pilot’s Guide, Figs. 5-204–5-208.
globalThis.PerfPlanMFW=(()=>{
  'use strict';
  const name='Active Performance Plan',windowView=PerformanceWindows.create(name);
  const mounts=new WeakMap(),dash='– – –';
  const headings=['DIS CUM','ETE CUM','ETA','FUEL RMNG','GROSS WT'];
  const cruiseKeys=['AVG Headwind','Ceiling Altitude','RNG to Reserves','Time to Reserves','Fuel on Board'];
  const fuelKeys=['Fuel to DEST','Fuel to ALTN','Reserve Fuel','Total Fuel REQD','Excess Fuel'];
  const printed={
    origin:'From Origin Airport',
    rows:[
      ['Climb　140KT　Origin Terminal','To FL240','38.6NM','13:22','20:18UTC','2373LB','8723LB'],
      ['Cruise　Maximum Cruise Power　198KT/M.473','At FL240','38.6NM','13:22','20:18UTC','2373LB','8723LB'],
      ['Top of Descent','At FL240','581NM','2+03','22:08UTC','1525LB','7875LB'],
      ['230KT　Initial Approach','To BOD','631NM','2+12','22:17UTC','1471LB','7821LB'],
      ['Top of Descent　230KT　Destination','At 8100FT','637NM','2+14','22:19UTC','1457LB','7807LB'],
      ['Descent　200KT　ALT SPD Limit','To KCOS','675NM','2+26','22:31UTC','1356LB','7706LB']
    ],
    cruise:['30KT','30000FT','1694NM','7+06','2600LB'],
    fuel:['1157LB',dash,'0LB','1157LB','1443LB']
  };
  const valid=n=>n!=null&&n!==''&&Number.isFinite(Number(n));
  const qty=(n,unit)=>valid(n)?Math.round(Number(n))+unit:dash;
  function ete(hours){
    if(!valid(hours)||hours<0)return dash;
    const total=Math.round(hours*3600);
    return total<3600?Math.floor(total/60)+':'+String(total%60).padStart(2,'0'):
      Math.floor(total/3600)+'+'+String(Math.floor(total%3600/60)).padStart(2,'0');
  }
  function speed(v,stage){
    const knots=v[stage+'Speed'],mach=v[stage+'Mach'];
    const speeds=[valid(knots)?qty(knots,'KT'):null,valid(mach)?'M'+Number(mach).toFixed(3).replace(/^0/,''):null].filter(Boolean);
    if(stage==='descent'&&valid(v.fpa))speeds.push('−'+Math.abs(v.fpa).toFixed(2)+'°');
    return [v[stage+'Schedule'],speeds.join('/')].filter(Boolean).join('　');
  }
  function planned(options={}){
    const standby=Number.isInteger(options.standbySlot);
    const plan=options.plan?.()||(!standby&&globalThis.PrimePages?.state?.plans?.Active)||{},v=plan.vnav||{},w=plan.weight||{};
    const f=standby?{}:globalThis.FlightSuite?.state?.()||{};
    const route=standby?(options.route?.()||globalThis.NativeSDU?.standbyPlan(options.standbySlot)?.route||[]):options.example?[]:f.route||[];
    const origin=route[0]||plan.setup?.origin,dest=route.at(-1)||plan.setup?.destination,alternate=plan.setup?.alternate;
    const from=f.points?.find(p=>p.id===origin),pos=f.position;
    const atOrigin=standby?!options.positionLinked:options.example||Boolean(globalThis.FlightDeck?.state?.onGround&&from&&pos&&Math.hypot(pos.x-from.x,pos.y-from.y)<=5);
    const profile=valid(v.cruiseAlt)?v.cruiseMode==='MSL'?qty(v.cruiseAlt,'FT'):'FL'+Math.round(v.cruiseAlt/100):dash;
    const calc=!standby&&!options.example&&plan.weight&&plan.vnav?globalThis.PrimePages?.initModel?.estimates(plan):null;
    const knownDest=Boolean(calc&&route.length>1&&route.at(-1)===dest);
    const arrival=knownDest&&valid(calc.arrivalFuel)?calc.arrivalFuel:null;
    const tripFuel=arrival!=null&&valid(w.fuel)&&valid(w.taxi)?w.fuel-w.taxi-arrival:null;
    const reserve=calc?.reserve??null,total=!alternate&&valid(tripFuel)&&valid(reserve)?tripFuel+reserve:null;
    const row=(label,target)=>[label,target,dash,dash,dash,dash,dash];
    const rows=[];
    const approach=!standby&&!options.example&&f.navGuidance?.approach?.active;
    if(!approach){
      if(standby||atOrigin||!valid(globalThis.AvionicsApp?.state?.actualAltitude)||AvionicsApp.state.actualAltitude<v.cruiseAlt)rows.push(row('Climb　'+speed(v,'climb'),'To '+profile));
      rows.push(row('Cruise　'+speed(v,'cruise'),'At '+profile),row('Top of Descent','At '+profile));
    }
    rows.push(['Descent　'+speed(v,'descent'),'To '+(dest||dash),knownDest?qty(calc.nm,'NM'):dash,knownDest?ete(calc.hours):dash,dash,qty(arrival,'LB'),qty(arrival!=null&&valid(calc?.zero)?calc.zero+arrival:null,'LB')]);
    if(alternate)rows.push(row('Alternate','To '+alternate));
    return {title:standby?'Standby '+(options.standbySlot+1)+' Performance Plan':name,origin:atOrigin?'From Origin Airport':'From Present Position',rows,
      cruise:[dash,dash,dash,dash,qty(w.fuel,'LB')],
      fuel:[qty(tripFuel,'LB'),dash,qty(reserve,'LB'),qty(total,'LB'),qty(total!=null&&valid(w.fuel)?w.fuel-total:null,'LB')]};
  }
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function value(text){
    const match=String(text).match(/^(.*?[\d])\s*(UTC|NM|LB|KT|FT)$/);
    return match?esc(match[1])+'<small>'+match[2]+'</small>':esc(text);
  }
  function summary(title,labels,values){
    return '<section><h4>'+esc(title)+'</h4><dl>'+labels.map((key,i)=>'<div><dt>'+esc(key)+'</dt><dd'+(key==='Excess Fuel'&&parseFloat(values[i])<0?' class="mpf-amber"':'')+'>'+value(values[i])+'</dd></div>').join('')+'</dl></section>';
  }
  function show(host,hooks,source){
    unmount(host);host.replaceChildren();
    const root=document.createElement('section');root.className='mfw-perf-plan';root.setAttribute('aria-label',name);host.append(root);
    const back=globalThis.ManualSymbols?.markup('Back')||'↶';
    root.innerHTML='<header><button type="button" aria-label="Back" title="Back">'+back+'</button><h3>'+name+'</h3></header>'+
      '<div class="mpf-labels"><i></i>'+headings.map(h=>'<span>'+h.split(' ').join('<br>')+'</span>').join('')+'</div>'+
      '<div class="mpf-transitions" tabindex="0" role="region" aria-label="Performance transition points"></div><div class="mpf-summary"></div>';
    root.querySelector('button').onclick=()=>hooks.back?.();
    const table=root.querySelector('.mpf-transitions'),foot=root.querySelector('.mpf-summary');
    let previous='';
    function update(){
      const model=source(),signature=JSON.stringify(model);
      if(signature===previous)return;previous=signature;
      const top=table.scrollTop;
      root.querySelector('h3').textContent=model.title||name;root.setAttribute('aria-label',model.title||name);
      table.innerHTML='<div class="mpf-origin">'+esc(model.origin)+'</div>'+model.rows.map(([label,target,...data])=>
        '<section class="mpf-phase"><div>'+esc(label)+'</div><div class="mpf-line"><span>'+esc(target)+'</span>'+data.map(t=>'<span>'+value(t)+'</span>').join('')+'</div></section>').join('');
      table.scrollTop=top;
      foot.innerHTML=summary('Cruise',cruiseKeys,model.cruise)+summary('Fuel',fuelKeys,model.fuel);
    }
    const events=new AbortController();
    for(const event of ['window-manager-change','prime-pages-change','takeoff-perf-change','flight-change','scenario-change','avionics-change'])globalThis.addEventListener(event,update,{signal:events.signal});
    mounts.set(host,events);update();return true;
  }
  function unmount(host){mounts.get(host)?.abort();mounts.delete(host);}
  function mountPane(host,hooks){
    return show(host,hooks,()=>planned(windowView.data(hooks.display,hooks.pane)||{}));
  }
  function mount(host,id,hooks={}){
    if(id!=='5-204')return false;
    return show(host,hooks,()=>hooks.example?printed:planned(windowView.data(hooks.display||'MFD',hooks.pane)||{}));
  }
  function active(seat,slot){
    if(!windowView.enabled(seat))return false;
    if(slot===undefined)return true;
    const frame=windowView.location(seat),options=windowView.data(frame.display,frame.pane);
    return (options?.standbySlot??null)===slot;
  }
  function toggle(seat,options={}){
    const frame=windowView.location(seat);
    if(frame&&!active(seat,options.standbySlot??null))windowView.close(frame.display,frame.pane);
    return windowView.toggle(seat,()=>options);
  }
  return {name,title:()=>name,has:id=>id==='5-204',mount,unmount,mountPane,
    toggle,active,
    enabled:windowView.enabled,close:windowView.close,location:windowView.location};
})();
