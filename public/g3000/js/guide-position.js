/* PC-12 PRO Pilot's Guide Rev. A, figures 5-217 through 5-220, pp. 446–449. */
globalThis.GuidePosition = (() => {
  'use strict';
  const ids = new Set(['5-217', '5-218', '5-219', '5-220']);
  const gps = ['GPS1', 'GPS2'], dme = 'DME/DME', sensors = [...gps, dme];
  const providers = ['WAAS', 'EGNOS', 'MSAS', 'GAGAN'];
  const sampleStations = [
    ['MCI', '113.25', 12.3], ['ANX', '115.15', 21.8], ['BQS', '115.35', 45.6],
    ['STJ', '115.50', 53.1], ['TOP', '117.80', 44.6], ['IPVL', '110.75', 12.8]
  ].map(([id, frequency, range]) => ({id, frequency, range, inRange:true}));
  const runs = new Map(), sessions = new Map(), examples = new Map(), dash = '–';
  const sensorName = id => id.replace(/^GPS(\d)$/, 'GPS $1');
  const current = () => globalThis.PrimePages?.state?.sensors;
  const newSensors = () => ({enabled:{GPS1:true,GPS2:true,[dme]:true}, sbas:true, excluded:[], rnp:1, manual:null});
  function liveStations() {
    return globalThis.NavAux?.stations?.().map(s => ({
      id:s.id, frequency:s.nav, range:s.slant, ground:s.distance, bearing:s.bearingTrue,
      inRange:Number.isFinite(s.distance) && s.distance <= 120
    }));
  }
  function dmeAvailable() {
    const stations = liveStations();
    if (!stations) return true;
    const excluded = current()?.excluded || [];
    return horizontalDop(stations.filter(s => s.inRange && !excluded.includes(s.id))) !== null;
  }
  // Horizontal range Jacobian for the training station coordinates at known altitude.
  // Transponder ranging has no receiver-clock unknown. Collinear geometry has no 2-D solution.
  function horizontalDop(stations) {
    let xx=0,xy=0,yy=0;
    for(const s of stations) {
      if(!Number.isFinite(s.bearing)||!Number.isFinite(s.range)||s.range<=0||!Number.isFinite(s.ground))continue;
      const angle=s.bearing*Math.PI/180, horizontal=s.ground/s.range;
      const x=Math.sin(angle)*horizontal, y=Math.cos(angle)*horizontal;
      xx+=x*x;xy+=x*y;yy+=y*y;
    }
    const determinant=xx*yy-xy*xy;
    return determinant>1e-8?Math.sqrt((xx+yy)/determinant):null;
  }
  function model(v) {
    const s = v.sample || current() || v.fallback;
    const scenario = v.sample ? null : globalThis.ScenarioApp?.state;
    const enabled = id => scenario?.active ? !scenario.inhibited[id] : s.enabled?.[id] !== false;
    const catalog = v.sample ? sampleStations : liveStations() || [];
    const excluded = s.excluded || [];
    const usable = catalog.filter(n => n.inRange && !excluded.includes(n.id) && enabled(dme) && !scenario?.failed?.[dme]);
    const radios = v.sample ? null : globalThis.NavAux?.indications?.();
    const rows = ['NAV1','NAV2'].map((nav,index) => {
      const radio = radios?.[index ? 'DME1B' : 'DME1A'];
      const id = v.sample ? catalog[index].id : radio?.ident;
      const station = usable.find(n => n.id === id);
      return {nav, id:station?.id, frequency:v.sample ? catalog[index].frequency : radio?.frequency, range:station?.range};
    });
    for (const station of usable) if (rows.length < 6 && !rows.some(row => row.id === station.id)) rows.push(station);
    const hdop=v.sample ? (usable.length===sampleStations.length ? 0.8 : null) : horizontalDop(usable);
    const canFix=v.sample ? usable.length>=2 : hdop!==null;
    const preferred = v.copilot ? [gps[1], gps[0], dme] : sensors;
    const source = preferred.find(id => enabled(id) && !scenario?.failed?.[id] && (id !== dme || canFix)) || 'DR';
    const position = source === 'DR' && s.manual ? s.manual : v.sample ? {lat:39+6.93/60,lon:-94-35.71/60} : globalThis.FlightSuite?.state?.().position;
    return {s, enabled, failed:scenario?.failed || {}, source, catalog, rows, excluded, position,
      hdop:Number.isFinite(hdop)?hdop.toFixed(1):dash};
  }
  function coordinates(position) {
    if (!Number.isFinite(position?.lat) || !Number.isFinite(position?.lon)) return dash;
    const fmt = (n,lat) => {
      const minutes = Math.round(Math.abs(n)*6000), degrees = Math.floor(minutes / 6000);
      return (lat ? n<0?'S':'N' : n<0?'W':'E')+' '+String(degrees).padStart(lat?2:3,'0')+'°'+((minutes%6000)/100).toFixed(2).padStart(5,'0')+'′';
    };
    return fmt(position.lat,true)+'\n'+fmt(position.lon,false);
  }
  function commit(v, reason) {
    if (v.sample) {
      window.dispatchEvent(new CustomEvent('position-example-change',{detail:v.sample}));
      return;
    }
    const app = globalThis.PrimePages;
    (app?.commitSensors || app?.timing?.commit)?.(reason);
    if (reason === 'sensor-exclusion') globalThis.ScenarioApp?.refresh?.();
  }
  function toggleSensor(v,id,m) {
    const next = !m.enabled(id), scene = !v.sample && globalThis.ScenarioApp;
    const desired = Object.fromEntries(sensors.map(k => [k,k === id ? next : m.enabled(k)]));
    if (scene) {
      if (!scene.state.active) scene.act('start');
      for (const k of sensors) if ((!scene.state.inhibited[k]) !== desired[k]) scene.act('inhibit', k);
    }
    m.s.enabled = {...m.s.enabled, ...desired};
    commit(v,'sensors');
  }
  function node(parent,tag,cls,text) {
    const el=document.createElement(tag);
    if (cls) el.className=cls;
    if (text != null) el.textContent=text;
    parent.append(el);
    return el;
  }
  function button(parent,cls,label,action,txt=label) {
    const el=node(parent,'button',cls,txt);
    el.type='button'; el.setAttribute('aria-label',label);
    el.addEventListener('click',action);
    return el;
  }
  function symbol(button,name) {
    const art=globalThis.ManualSymbols?.controlLegend(name);
    if (art) button.innerHTML=art;
  }
  function field(parent,label,value,unit='',tone='') {
    const el=node(parent,'div','gp-field');
    node(el,'span','gp-cap',label);
    const val=node(el,'span','gp-value '+tone,value);
    if (unit) node(val,'small','',unit);
    return el;
  }
  function section(parent,title) { return node(parent,'div','gp-legend',title); }
  function available(s,name) {return s.sbas !== false && s.providers?.[name] !== false;}
  function mount(host,id,hooks={}) {
    if (!ids.has(id) || !host) return false;
    unmount(host);
    return NativeSDU.mountWindow(host,{...hooks,id,title:'Position Sensors',ownsTitle:true},inner=>{
      const root=node(inner,'section','gp-unit');
      root.setAttribute('aria-label','Position Sensors');
      const stage=node(root,'div','gp-stage');
      const display=hooks.display||'SDU1', sample=hooks.example===true, key=display+'/'+id+'/'+sample;
      if(sample && !examples.has(display)) examples.set(display,newSensors());
      const frame=hooks.pageState;
      let session=frame?frame.position:sessions.get(key);
      if(!session)session={page:id==='5-220'?'dme':'sensors',scroll:0,tableScroll:0,chosen:'',gpsId:'',peers:new Set()};
      if(frame)frame.position=session;else sessions.set(key,session);
      const v={sample:sample?examples.get(display):null, fallback:newSensors(),copilot:['SDU2','CPFD'].includes(display)};
      let {page,scroll,tableScroll,chosen,gpsId}=session, buffer=session.buffer||'',error='',disposed=false,tick=0;
      let scrollEnd=id==='5-220' && !scroll, scrollToGps=id==='5-219' && !scroll, focusEntry=false,signature='';
      function go(next) {
        page=next;error='';focusEntry=['add','rnp'].includes(next);
        Object.assign(session,{page,scroll,tableScroll,chosen,gpsId,buffer});
        draw();
        for(const peer of session.peers) if(peer!==receive) peer();
      }
      function receive() {
        ({page,scroll,tableScroll,chosen,gpsId,buffer=''}=session);error='';draw();
      }
      function back() {
        if (page==='sensors') {hooks.back?.();return;}
        if (page==='coordinates') go('position');
        else if (page==='station'||page==='confirm') go('actions');
        else if (['actions','add'].includes(page)) go('dme');
        else go('sensors');
      }
      function shell(title='') {
        const dialog=node(stage,'div','gp-dialog');
        dialog.setAttribute('role','group');dialog.setAttribute('aria-label',title||'DME/DME Information');
        const head=node(dialog,'div','gp-title');
        symbol(button(head,'gp-back','Back',back,'↶'),'Back');
        if (title) node(head,'span','',title);
        return dialog;
      }
      function renderSensors(m) {
        node(stage,'div','gp-main-title','Position Sensors');
        const body=node(stage,'div','gp-list');
        body.addEventListener('scroll',()=>{if(page==='sensors')session.scroll=scroll=body.scrollTop;});
        section(body,'Required Navigation Performance');
        const rnpLine=node(body,'div','gp-two');
        field(rnpLine,'Mode',v.sample?'Terminal':dash);
        field(rnpLine,'EPE',v.sample && gps.includes(m.source)?'0.00':dash,'NM');
        const rnp=button(body,'gp-tile gp-rnp','RNP',()=>{buffer='';go('rnp');},'');
        field(rnp,'RNP',Number(m.s.rnp??1).toFixed(2),'NM','gp-cyan');
        section(body,'Current Position');
        const posLine=node(body,'div','gp-two');
        field(posLine,'Position Sensor',sensorName(m.source));
        const update=button(posLine,'gp-tile','Update Position',()=> {
          go('position');
        });
        update.disabled=m.source!=='DR';
        const coords=field(body,'Coordinates',coordinates(m.position));coords.classList.add('gp-coords');
        section(body,'Position Sensors');
        for (const sensor of [...sensors,'SBAS']) {
          const row=node(body,'div','gp-sensor-row');
          const active=sensor==='SBAS'?m.s.sbas!==false:m.enabled(sensor);
          const sw=button(row,'gp-tile gp-switch',sensorName(sensor),()=>{
            if (sensor==='SBAS') {m.s.sbas=!active;commit(v,'sbas');}
            else toggleSensor(v,sensor,m);
            draw();
          },sensor===dme?'DME /\nDME':sensorName(sensor));
          sw.setAttribute('aria-pressed',String(active));
          node(sw,'span','gp-lamp'+(active?' is-lit':''));
          const panel=button(row,'gp-sensor-data',sensorName(sensor)+' Information',()=>{
            if(sensor===dme) go('dme');
            else if(sensor==='SBAS') go('sbas');
            else if(hooks.figure) hooks.figure('1-29',{example:sample,sub:sensor});
            else {gpsId=sensor;go('gps');}
          },'');
          node(panel,'span','gp-band',sensor===dme?'DME / DME':sensorName(sensor));
          const data=node(panel,'span','gp-grid');
          if(sensor===dme) {
            field(data,'NAV1',m.rows[0].id||dash);field(data,'HDOP',m.hdop);
            field(data,'NAV2',m.rows[1].id||dash);
          } else if(sensor==='SBAS') {
            for (const p of providers) field(data,p,available(m.s,p)?'Enabled':'Disabled','','gp-cyan');
          } else {
            const ready=m.enabled(sensor) && !m.failed[sensor];
            const state=m.source===sensor?'Used':!m.enabled(sensor)?'Inhibited':ready?'Ready':'Unavailable';
            field(data,'Status',v.sample&&ready&&m.s.sbas?'LPV OK':dash);
            field(data,'GPS Time',v.sample&&ready?(id==='5-220'?'15:27:28':'15:27:24'):dash,'UTC');
            field(data,'State',state,'',state==='Used'?'gp-green':'');
            field(data,'Position Offset',v.sample&&ready?'0.00':dash,'NM');
          }
        }
        if(scrollEnd) {body.scrollTop=body.scrollHeight;scrollEnd=false;}
        else if(scrollToGps) {body.scrollTop=Math.max(0,coords.offsetTop-body.offsetTop);scrollToGps=false;}
        else body.scrollTop=scroll;
        scroll=body.scrollTop;
      }
      function gridHead(table,labels) {
        const head=table.createTHead().insertRow();
        for(const label of labels) {const cell=node(head,'th','');cell.scope='col';node(cell,'span','',label);}
      }
      function renderTable(m) {
        const box=shell(), body=node(box,'div','gp-table-scroll');
        body.addEventListener('scroll',()=>{if(page==='dme')session.tableScroll=tableScroll=body.scrollTop;});
        const tbl=node(body,'table','gp-table');tbl.setAttribute('aria-label','Usable NAVAIDs');
        gridHead(tbl,['NAVAID','Frequency','Range']);
        const data=tbl.createTBody();
        for(const station of m.rows) {
          const row=data.insertRow(), name=row.insertCell();
          node(name,'small','gp-nav',station.nav||'');node(name,'span','',station.id||dash);
          row.insertCell().textContent=station.frequency||dash;
          const range=row.insertCell();range.textContent=Number.isFinite(station.range)?station.range.toFixed(1):dash;
          if(Number.isFinite(station.range)) node(range,'small','','NM');
        }
        const excludedTitle=section(body,'NOTAM NAVAIDs');excludedTitle.classList.add('gp-disabled-title');
        const disabled=node(body,'table','gp-table gp-disabled');disabled.setAttribute('aria-label','NOTAM NAVAIDs');
        gridHead(disabled,['Disabled','Frequency','Region']);
        const excluded=disabled.createTBody();
        for(const key of m.excluded) {
          const station=m.catalog.find(n=>n.id===key), row=excluded.insertRow();
          const select=()=>{chosen=key;go('actions');};
          button(row.insertCell(),'gp-tile',key,select);
          row.insertCell().textContent=station?.frequency||dash;row.insertCell().textContent=station?.region||dash;
        }
        const row=excluded.insertRow();
        button(row.insertCell(),'gp-tile gp-add','Add NOTAM NAVAID',()=>{buffer='';go('add');},'Add NOTAM\nNAVAID');
        body.scrollTop=tableScroll;
      }
      function applyExclusions(m, next) {m.s.excluded=next;commit(v,'sensor-exclusion');go('dme');}
      function keypad(m) {
        const alpha=page==='add', dialog=shell(alpha?'Add NOTAM NAVAID':'Manual RNP Entry'), pad=node(dialog,'div','gp-pad'+(alpha?' is-alpha':''));
        const entry=node(pad,'div','gp-pad-read'), input=node(entry,'input','');
        input.type='text';input.autocomplete='off';input.spellcheck=false;input.inputMode=alpha?'text':'decimal';
        input.maxLength=alpha?5:6;input.value=buffer;input.setAttribute('aria-label',alpha?'NAVAID identifier':'Manual RNP');
        if(!alpha)input.placeholder=Number(m.s.rnp??1).toFixed(2)+'NM';
        const msg=node(pad,'div','gp-error',error);msg.setAttribute('role','status');
        function change(raw) {
          buffer=(alpha?raw.toUpperCase().replace(/[^A-Z0-9]/g,''):raw.replace(/,/g,'.').replace(/[^\d.]/g,'')).slice(0,input.maxLength);
          input.value=buffer;msg.textContent='';error='';
        }
        input.addEventListener('input',()=>change(input.value));
        symbol(button(entry,'gp-tile','Backspace',()=>change(buffer.slice(0,-1)),'⌫'),'Backspace');
        const keys=node(pad,'div','gp-keys');
        const letters=globalThis.PrimePages?.state?.setup?.keyboard==='ABC'?'ABCDEFGHIJKLMNOPQRSTUVWXYZ':'QWERTYUIOPASDFGHJKLZXCVBNM';
        for (const ch of alpha?'1234567890'+letters:'1234567890.') button(keys,'gp-key',ch,()=>change(buffer+ch));
        function submit() {
          if(alpha) {
            if(!m.catalog.some(n=>n.id===buffer)) error='NAVAID não encontrado na base deste cenário.';
            else if(m.excluded.includes(buffer)) error='Este NAVAID já está na lista.';
            else {applyExclusions(m,[...m.excluded,buffer]);return;}
          } else {
            const n=Number(buffer);
            if(Number.isFinite(n)&&n>=.01&&n<=20) {m.s.rnp=n;commit(v,'sensors');go('sensors');return;}
            error='Informe um RNP entre 0.01 e 20.00 NM.';
          }
          msg.textContent=error;
        }
        if(!alpha) {const reset=button(pad,'gp-tile gp-restore','Restore Default',()=>{m.s.rnp=1;commit(v,'sensors');go('sensors');});reset.disabled=Number(m.s.rnp??1)===1;}
        const send=button(pad,'gp-tile gp-enter','Enter',submit);symbol(send,'Enter');
        input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();submit();}});
        if(focusEntry) {input.focus({preventScroll:true});focusEntry=false;}
      }
      function renderOther(m) {
        if(page==='add'||page==='rnp') {keypad(m);return;}
        if(page==='sbas') {
          const dialog=shell('SBAS Selection');
          for(const p of providers){
            const on=m.s.providers?.[p]!==false;
            const b=button(dialog,'gp-tile gp-option',p,()=>{
              m.s.providers={...m.s.providers,[p]:!on};commit(v,'sbas');draw();
            });b.setAttribute('aria-pressed',String(on));node(b,'span','gp-lamp'+(on?' is-lit':''));
          }
          return;
        }
        if(page==='gps') {
          const dialog=shell(sensorName(gpsId)+' Sensor Status'), details=node(dialog,'div','gp-detail');
          section(details,'Signal Strength');
          const statusKey=button(details,'gp-tile gp-option','GPS Sensor Status',()=>hooks.figure?.('1-29'),sensorName(gpsId)+' Sensor Status');
          if(!hooks.figure) statusKey.disabled=true;
          field(details,'Coordinates',coordinates(m.position));
          field(details,'State',m.source===gpsId?'Used':!m.enabled(gpsId)?'Inhibited':m.failed[gpsId]?'Unavailable':'Ready');
          if(hooks.figure)button(details,'gp-tile gp-option','RAIM Prediction',()=>hooks.figure('1-30'));
          return;
        }
        if(page==='position') {
          const dialog=shell('Update Position');
          for(const [name,fig] of [['Update to Sensor','5-221'],['Update to VOR/DME','5-222'],['Update to Waypoint','5-223']]) {
            const open=button(dialog,'gp-tile gp-option',name,()=>hooks.figure?.(fig,{example:sample}));
            open.disabled=!hooks.figure;
          }
          button(dialog,'gp-tile gp-option','Update to Coordinates',()=>go('coordinates'));
          return;
        }
        if(page==='coordinates') {
          const dialog=shell('Update to Coordinates');
          const lat=node(dialog,'input','gp-coordinate-input'), lon=node(dialog,'input','gp-coordinate-input');
          for(const [input,label,value,limit] of [[lat,'Latitude',m.position?.lat,90],[lon,'Longitude',m.position?.lon,180]]) {
            input.type='number';input.step='any';input.min=-limit;input.max=limit;input.required=true;input.setAttribute('aria-label',label);input.value=Number.isFinite(value)?value:'';
          }
          button(dialog,'gp-tile gp-option','Accept Position Update',()=>{if(lat.reportValidity()&&lon.reportValidity()){m.s.manual={lat:lat.valueAsNumber,lon:lon.valueAsNumber};commit(v,'manual-position');go('sensors');}});
          return;
        }
        const dialog=shell(page==='confirm'?'Remove All NOTAM NAVAIDs':page==='station'?'NAVAID Info':chosen);
        if(page==='actions') {
          button(dialog,'gp-tile gp-option','NAVAID Info',()=>go('station'));
          button(dialog,'gp-tile gp-option','Remove NOTAM NAVAID',()=>applyExclusions(m,m.excluded.filter(id=>id!==chosen)));
          button(dialog,'gp-tile gp-option','Remove All NOTAM NAVAIDs',()=>go('confirm'));
        } else if(page==='confirm') {
          node(dialog,'p','gp-question','Remove all NOTAM NAVAIDs?');
          button(dialog,'gp-tile gp-option','Cancel',()=>go('actions'));
          button(dialog,'gp-tile gp-option','OK',()=>applyExclusions(m,[]));
        } else {
          const station=m.catalog.find(n=>n.id===chosen), info=node(dialog,'div','gp-detail');
          field(info,'NAVAID',chosen);field(info,'Frequency',station?.frequency||dash);field(info,'Region',station?.region||dash);
        }
      }
      function draw(onlyChanged=false) {
        if(disposed)return;
        const m=model(v);
        const key=JSON.stringify([page,m.source,m.rows,m.hdop,m.s,m.failed,coordinates(m.position),sensors.map(m.enabled)]);
        if(onlyChanged && key===signature)return;
        signature=key;stage.replaceChildren();stage.dataset.gpPage=page;
        if(page==='sensors')renderSensors(m);
        else if(page==='dme')renderTable(m);
        else renderOther(m);
      }
      function update() {
        if(v.sample || disposed || !['sensors','dme'].includes(page) || tick)return;
        tick=requestAnimationFrame(()=>{tick=0;if(['sensors','dme'].includes(page))draw(true);});
      }
      root.addEventListener('keydown',e=>{if(e.key==='Escape'&&page!=='sensors'){e.preventDefault();e.stopPropagation();back();}});
      session.peers.add(receive);
      function exampleChange(e) {if(v.sample===e.detail && ['sensors','dme'].includes(page))draw(true);}
      window.addEventListener('position-example-change',exampleChange);
      const events=['scenario-change','prime-pages-change','navaux-change','flight-change','avionics-change'];
      for(const name of events)window.addEventListener(name,update);
      function dispose(){
        disposed=true;session.peers.delete(receive);window.removeEventListener('position-example-change',exampleChange);cancelAnimationFrame(tick);for(const name of events)window.removeEventListener(name,update);runs.delete(host);
      }
      runs.set(host,dispose);
      draw();return dispose;
    });
  }
  function unmount(host) {runs.get(host)?.();}
  function refreshFix() {
    const scene=globalThis.ScenarioApp;
    if(!scene?.state?.active || scene.state.inhibited[dme] || scene.state.failed[dme])return;
    const sides=Object.values(scene.state.pfds||{}).filter(p=>!p.gps);
    if(!sides.length)return;
    const expected=dmeAvailable()?dme:'DR';
    if(sides.some(p=>p.fix!==expected))scene.refresh?.();
  }
  window.addEventListener('flight-change',refreshFix);
  return {has:id=>ids.has(id),title:id=>ids.has(id)?'Position Sensors':null,entry:name=>['POS Sensors','Position Sensors','Sensor Settings'].includes(name)?'5-217':null,
    mount,unmount,dmeAvailable};
})();
