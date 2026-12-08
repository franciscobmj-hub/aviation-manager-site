/* Trip Statistics, Pilot’s Guide figures 1-50 to 1-53. */
globalThis.GuideTrip=(()=>{
  'use strict';
  const initial={'1-50':'Time','1-51':'Log','1-52':'Trip Stats','1-53':'Fuel'};
  const tabs=['Time','Log','Engine Data','Trip Stats','OOOI','Fuel'];
  const logKeys=['Day Takeoffs','Night Takeoffs','Day Landings','Night Landings','Day Hours','Night Hours'];
  const metrics=['Air Distance','Ground Distance','Average Ground Speed','Average TAS'];
  const modes=['Power-On','In-Air','Manually'];
  const mounts=new Map();
  const hms=n=>{const mins=Math.max(0,Math.floor((n||0)/60));return Math.floor(mins/60)+'+'+String(mins%60).padStart(2,'0');};
  const z=t=>t?new Date(t).toISOString().slice(11,16)+'UTC':'––:––';
  const source=()=>({f:globalThis.FlightSuite?.state?.()||{},d:globalThis.FlightDeck?.state||{},a:globalThis.AvionicsApp?.state?.systems||{}});
  const trip=()=>PrimePages.state.trip;
  const flags=()=>trip().manualFields||={};
  const starts=()=>trip().resetBases||={};
  const prefs=()=>trip().resetModes||={};
  function sample(label){
    const {f,d,a}=source();
    if(label==='Fuel Used')return [a.fuelUsed||0,0];
    const m=trip().motion||{};
    if(label==='Air Distance')return [m.airNm||0,0];
    if(label==='Ground Distance')return [Number(f.distanceFlown)||0,0];
    if(label==='Average Ground Speed')return [Number(f.distanceFlown)||0,Number(f.simTime)||0];
    return [m.tasNm||0,m.airSeconds||0];
  }
  function reset(label){starts()[label]=sample(label);}
  function value(label){
    const [n,h]=sample(label),base=starts()[label]||[0,0],v=Math.max(0,n-base[0]);
    if(label==='Fuel Used')return PrimePages.tripUnits.fuel(v);
    return h||label.startsWith('Average')?(h>base[1]?Math.round(v/(h-base[1])*3600)+' KT':'–– KT'):Math.round(v)+' NM';
  }
  let last=null;
  function track(){
    if(!globalThis.FlightDeck||!globalThis.PrimePages)return;
    const {d,a}=source(),f=globalThis.AirframeSim?.state;
    const now={t:d.elapsed||0,nm:d.distance||0,air:d.onGround===false,engine:f?.engine===true,power:f?.master===true};
    const t=trip(),m=t.motion||=( {airNm:0,tasNm:0,airSeconds:0,engineSeconds:0} );
    if(last){const dt=now.t-last.t,dist=now.nm-last.nm;
      if(dt>0&&dt<60&&dist>=0){
        if(now.air){m.airNm+=dist;m.airSeconds+=dt;if(Number.isFinite(d.speed))m.tasNm+=d.speed*dt/3600;}
        if(now.engine)m.engineSeconds+=dt;
      }
      const event=!last.power&&now.power?'Power-On':!last.air&&now.air?'In-Air':'';
      if(event)for(const k of [...metrics,'Fuel Used'])if(prefs()[k]===event)reset(k);
      if(now.engine!==last.engine){
        if(now.engine){m.start=Date.now();m.engineFuelStart=a.fuelUsed||0;}else{m.stop=Date.now();}
      }
      if(last.air&&!now.air&&t.landingDisplay)globalThis.Studio?.open('Trip Statistics',t.landingDisplay,{inline:true});
    }
    last=now;
  }
  function mount(host,id,hooks){
    unmount(host);
    return NativeSDU.mountWindow(host,{...hooks,id,title:'Trip Statistics',ownsTitle:true},inner=>{
      const root=document.createElement('section');root.className='guide-setup-native guide-trip';inner.append(root);
      const t=trip();let tab=hooks.pageState?.tripTab||initial[id],dialog='',edit='',buffer='',original=true,airportTab='Nearest',search='',alive=true;
      const add=(p,tag,txt,cls)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;p.append(n);return n;};
      const key=(p,label,act,val,pressed)=>{const n=add(p,'button',label);n.type='button';const name={'↶':'Back','☰':'Menu','⌫':'Backspace','Enter':'Enter'}[label];
        if(name){const symbol=globalThis.ManualSymbols?.controlLegend(name);if(symbol)n.innerHTML=symbol;n.setAttribute('aria-label',name);}
        if(val!=null)add(n,'strong',val);if(pressed!==undefined)n.setAttribute('aria-pressed',String(pressed));n.onclick=act;return n;};
      const line=p=>add(p,'div',null,'gst-line');
      const show=(name,field)=>{dialog=name;edit=field||'';draw();};
      const persist=()=>{PrimePages.tripUnits.changed();};
      const close=()=>{dialog='';edit='';draw();};
      const back=()=>dialog==='Open Trip Statistics on Landing'?show('Trip Statistics Menu'):close();
      function metric(p,label,v){const x=add(p,'div',null,'gst-metric');add(x,'small',label);add(x,'span',v);return x;}
      const airportList=()=>source().f.points?.filter(a=>a.type==='Airport'&&!a.legacy)||[];
      function draw(){
        if(!alive)return;
        root.replaceChildren();const head=add(root,'header',null,'gst-head');key(head,'↶',()=>hooks.back?.()).setAttribute('aria-label','Back');add(head,'span','Trip Statistics');key(head,'☰',()=>show('Trip Statistics Menu')).setAttribute('aria-label','Trip Statistics Menu');
        const all=add(root,'div',null,'gtr-layout'),nav=add(all,'nav');for(const name of tabs)key(nav,name,()=>{tab=name;if(hooks.pageState)hooks.pageState.tripTab=name;draw();},null,tab===name);
        const body=add(all,'div',null,'gtr-body');const {a,f}=source(),m=t.motion||{},events=t.oooi||{},weight=PrimePages.tripUnits.fuel;
        if(tab==='Time'){
          metric(body,'Flight Time',hms(f.simTime));
          for(const [field,label] of [['sunrise','Sunrise'],['sunset','Sunset']]){
            const point=airportList().find(x=>x.id===t[field]);const row=line(body);
            metric(row,label+' Time',point?PrimePages.tripUnits.sunlight(point,field==='sunrise'):'––:––');
            key(row,point?.id||'– – – –',()=>{search='';airportTab='Nearest';show('Find Airport',field);},point?.name||'');
          }
        }else if(tab==='Log'){
          const grid=add(body,'div',null,'gst-fields');
          for(const k of logKeys){const b=key(grid,k.replace('Hours','Time'),()=>{buffer=String(t.log[k]||0);original=true;show(k.replace('Hours','Time'),k);},(t.log[k]||0)+(k.endsWith('Hours')?' HR':''));b.classList.toggle('gtr-fms',!flags()[k]);}
          key(body,'Reset All',()=>show('Reset All?'));
        }else if(tab==='Trip Stats'){
          for(const k of metrics){const row=line(body);metric(row,k,value(k));key(row,'Reset',()=>show('Reset '+k+'?',k));key(row,'Reset On',()=>show('Reset On',k),prefs()[k]||'Manually');}
        }else if(tab==='Engine Data'){
          metric(body,'Engine Start',z(m.start));metric(body,'Engine Stop',z(m.stop));metric(body,'Engine Running Time',hms(m.engineSeconds));
          metric(body,'Engine Fuel Used',m.engineFuelStart===undefined?'––':weight(Math.max(0,(a.fuelUsed||0)-m.engineFuelStart)));
        }else if(tab==='OOOI'){
          for(const [k,label] of [['out','Out'],['off','Off'],['on','On'],['in','In']]){const row=line(body);metric(row,label,z(events[k]?.time));metric(row,'Fuel',events[k]?weight(events[k].fuel):'––');}
        }else{
          const ac=globalThis.FigureComms?.read('acEnabled',hooks)==='Enabled';
          for(const [k,a,b] of [['Flight Fuel','off','on'],['Block Fuel','out','in']])metric(body,k,ac&&events[a]&&events[b]?weight(Math.max(0,events[a].fuel-events[b].fuel)):'––');
          const row=line(body);metric(row,'Fuel Used',value('Fuel Used'));key(row,'Reset',()=>show('Reset Fuel Used?','Fuel Used'));key(row,'Reset On',()=>show('Reset On','Fuel Used'),prefs()['Fuel Used']||'Manually');metric(body,'Fuel Remaining',weight((a.fuelL||0)+(a.fuelR||0)));
        }
        if(!dialog)return;
        for(const child of root.children)child.inert=true;
        const shade=add(root,'div',null,'gst-shade'),p=add(shade,'div',null,'gst-popup');p.setAttribute('aria-label',dialog);p.setAttribute('role','dialog');
        const bar=add(p,'header',null,'gst-head');key(bar,'↶',back).setAttribute('aria-label','Back');add(bar,'span',dialog);
        if(dialog==='Reset On'){for(const mode of modes)key(p,mode,()=>{prefs()[edit]=mode;persist();close();},null,mode===(prefs()[edit]||'Manually'));return;}
        if(dialog.endsWith('?')){const r=line(p);key(r,'Cancel',close);key(r,'OK',()=>{if(edit)reset(edit);else{t.log={};t.manualFields={};}persist();close();});return;}
        if(dialog==='Trip Statistics Menu'){key(p,'Open Trip Statistics on Landing',()=>show('Open Trip Statistics on Landing'));return;}
        if(dialog==='Open Trip Statistics on Landing'){for(const s of ['SDU1','SDU2'])key(p,s.replace('U','U '),()=>{t.landingDisplay=t.landingDisplay===s?'':s;persist();close();},null,t.landingDisplay===s);return;}
        if(dialog==='Find Airport'){
          const choices=airportList(),r=line(p);
          for(const name of ['Nearest','Recent','Flight Plan','Favorites','Search'])key(r,name,()=>{airportTab=name;draw();},null,name===airportTab);
          if(airportTab==='Search'){const inp=add(p,'input');inp.type='search';inp.value=search;inp.placeholder='Search Term';inp.setAttribute('aria-label','Search Term');inp.oninput=()=>{search=inp.value;fill();};}
          const list=add(p,'div',null,'gtr-airports');function fill(){
            list.replaceChildren();const found=choices.filter(a=>airportTab==='Search'?(a.id+' '+a.name).toLowerCase().includes(search.toLowerCase()):airportTab==='Recent'?(t.recent||[]).includes(a.id):airportTab==='Flight Plan'?f.route.includes(a.id):airportTab==='Favorites'?(f.favorites||[]).includes(a.id):true);
            if(airportTab==='Nearest'&&f.position)found.sort((a,b)=>Math.hypot(a.x-f.position.x,a.y-f.position.y)-Math.hypot(b.x-f.position.x,b.y-f.position.y));
            for(const a of found)key(list,a.id,()=>{t[edit]=a.id;t.recent=[a.id,...(t.recent||[]).filter(v=>v!==a.id)];persist();close();},a.name);
          }fill();return;
        }
        const out=add(p,'output',buffer||'0','gst-entry'),pad=add(p,'div',null,'gst-pad');
        const change=k=>{if(k==='⌫')buffer=original?'':buffer.slice(0,-1);else if(k==='.'&&!edit.endsWith('Hours'))return;else if(k!=='.'||!buffer.includes('.'))buffer=(original?'':buffer)+k;buffer=buffer.slice(0,6);original=false;out.textContent=buffer||'0';};
        for(const k of ['1','2','3','4','5','6','7','8','9',edit.endsWith('Hours')?'.':'','0','⌫']){if(k)key(pad,k,()=>change(k));else add(pad,'i');}
        key(p,'Enter',()=>{if(!Number.isFinite(Number(buffer)))return;t.log[edit]=Number(buffer);flags()[edit]=true;persist();close();});
      }
      draw();const timer=setInterval(()=>{if(!dialog&&['OOOI','Fuel','Engine Data','Trip Stats','Time'].includes(tab))draw();},2000);
      const dispose=()=>{if(alive){alive=false;clearInterval(timer);mounts.delete(host);}};mounts.set(host,dispose);return dispose;
    });
  }
  function unmount(host){mounts.get(host)?.();}
  const timer=setInterval(track,1000);timer.unref?.();
  return {has:id=>Object.hasOwn(initial,id),entry:n=>n==='Trip Statistics'?'1-50':null,title:id=>initial[id]?'Trip Statistics':'',mount,unmount};
})();
