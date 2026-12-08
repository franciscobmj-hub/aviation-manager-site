// Operational screens share the avionics model with the hardware and the SDU.
globalThis.NativeInstrument = (() => {
  'use strict';
  const providers = () => [globalThis.FigureComms, globalThis.FigureSDU, globalThis.FigurePFD,
    globalThis.FigureExtra, globalThis.FigurePhysical].filter(Boolean);
  const specialized=()=>[globalThis.CockpitPanel?.pfwStudy,globalThis.PerfPlanMFW,globalThis.FlightPlanOptions,globalThis.GuideFlightPlan,globalThis.GuideDeparturePerf,globalThis.GuideProcedures,globalThis.GuideTraffic,globalThis.GuideLanding,globalThis.GuidePosition,globalThis.GuideDatabases,globalThis.GuidePfdEntries,globalThis.GuideInit,globalThis.GuideDatalink,globalThis.GuideTrip,globalThis.GuideTimers,globalThis.GuideSettings,globalThis.GuideSystems,globalThis.GuideFMS,globalThis.NativeSDU,globalThis.GuideFace].filter(Boolean);
  const renderer=id=>specialized().find(module=>module.has(id));
  function reviewed(id){return Boolean(route(id)||renderer(id)||globalThis.NativeCharts?.hasBanner(chartViews[id]));}
  // A diagram or excerpt has no operational destination unless its own view exists.
  function route(id){return id==='4-2'?{app:'Mapa da figura 4-2',options:{example:true}}:null;}
  const readOnly = new Set(['4-80','8-71','8-75','8-83']);
  const custom = new Set(['4-63','6-3','6-15','8-63']);
  const chartViews = {
    '8-1':'safetaxi','8-5':'menu','8-6':'source','8-9':'catalog','8-11':'catalog',
    '8-12':'catalog','8-13':'catalog','8-14':'chart','8-15':'unavailable','8-16':'renderError','8-17':'lighting','8-18':'chart',
    '8-19':'chart','8-21':'menu','8-22':'catalog','8-24':'unavailable','8-25':'renderError','8-26':'lighting','8-27':'chart','8-28':'chart'
  };
  const titles = {};
  function named(title, ids) { for (const id of ids.split(' ')) titles[id] = title; }
  named('Primary Flight Display','1-22 2-1 7-2');
  named('Window Manager','1-3 1-23 1-31 1-32 1-33 1-34 1-35 7-6');
  named('PFD Menu','U56-1 U56-2 1-37'); named('MFW Apps','U54-1 1-4 1-6 1-36');
  named('GMC 730 · Flight Control','7-1'); named('Selected Heading','7-16'); named('Selected Course','7-26');
  named('Selected Altitude','7-30'); named('Selected Vertical Speed','7-33'); named('Selected Speed','7-36');
  named('Barometric Minimums','2-52'); named('Engine Indication System','3-1 3-2'); named('Systems Summary','3-3');
  named('Environmental Control','3-4'); named('Logon / Status','4-67 4-69 4-70 4-75 4-76 4-77');
  named('ATC Messages','4-68 4-81 4-89 4-93 4-99 4-102 4-104'); named('Enter Facility','4-71'); named('Find Facility','4-72');
  named('Filed Departure Time','4-73 4-74'); named('Create Message','4-82'); named('Vertical Request','4-83 4-86 4-88');
  named('Reason for Request','4-87'); named('Enter Altitude','4-84 4-85');named('Free Text','4-90 4-91 4-92');
  named('Message Details','4-79 4-80 4-94 4-96 4-100 4-103'); named('Arm Report','4-95');
  named('Armed Action Status','4-97 4-98'); named('ATC Datalink Menu','4-105'); named('Delete Closed Messages','4-106');
  named('ACARS Messages','8-58 8-66 8-69 8-74 8-79'); named('ACARS Menu','8-59 8-76 8-81');
  named('Disable ACARS','8-60'); named('ACARS Connection','8-61'); named('VHF Diagnostics','8-62');
  named('POA Frequencies','8-63');named('Flight ID','4-63');named('Overlay Status Detail','6-3'); named('Create ACARS Message','8-64'); named('D-ATIS Request','8-65');
  named('ACARS Notification','8-67'); named('PDC / DCL Request','8-68'); named('Clearance Details','8-70 8-71');
  named('ACARS Message','8-75 8-80'); named('Delete Messages','8-77 8-84'); named('Free Text Message','8-78');
  named('Sort Messages','8-82'); named('Outbox Queue','8-83'); named('Fly Over','5-106');
  named('Along Track Offset','5-114'); named('Parallel Offset','5-115'); named('Hold','5-118'); named('Store Flight Plan','5-139');
  named('Departure Runway','5-149');named('Select Approach','5-150');named('Approach Minimums','5-153');
  named('Basic Operating Weight','5-170');named('Cruise Altitude','5-188');named('Altitude Survey','5-189');
  named('Climb','5-186');named('Cruise','5-187');named('Descent','5-190');named('Winds & Temps','5-191');
  named('PFD Settings','2-8 7-7');named('Map Settings','6-133');named('Advanced Map Settings','6-134');
  named('ACARS Weather Request','6-44');named('Active CAS','8-117');named('Checklist Groups','8-118');
  named('Select Procedure','8-119 8-123');named('Cockpit 4-4-1-01','8-120 8-121');named('Checklists Menu','8-122');
  named('Reset Procedures','8-124');named('Lightning · Strike Age','U523-1');named('Waypoint Weather','6-15');
  named('ATC Datalink Status','4-67 4-69 4-70 4-75 4-76 4-77');
  named('CPDLC','4-81 4-89 4-93 4-99 4-102');named('Facility Find','4-72');
  named('Filed Departure Time','4-73');named('Confirm Filed Departure','4-74');named('Create Vertical Request','4-83 4-86 4-88');
  named('Create Free Text Message','4-90 4-92');named('Free Text','4-91');named('ACARS','8-58 8-66 8-69 8-74 8-79');
  named('Connection Settings','8-61');named('VHF Diagnostics','8-62');named('Create New','8-64');named('Messages','8-67');
  named('Create Free Text Message','8-78');named('Select Sorting Method','8-82');named('ACARS Outbox Queue','8-83');
  named('Apps','U54-1');
  const descriptor = id => globalThis.PanelScreens?.descriptor(id);
  const backControl = c => c.label === 'Back' && (['back','do:back'].includes(c.action) || /\|back$/.test(c.action));
  const getControls = id => {
    const seen = new Set();
    return (globalThis.PanelScreens?.boxes(id) || []).map((c,index)=>({...c,index})).filter(c=>{
      const key = [c.label,c.action,c.value].join('\u0001');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };
  function has(id) {
    if(id==='U523-1')return false;
    return Boolean(renderer(id) || chartViews[id] || custom.has(id) || readOnly.has(id) ||
      (descriptor(id) && (instrumentKind(id) || getControls(id).some(c => !backControl(c)))));
  }
  function title(id) {
    const named=renderer(id)?.title?.(id);if(named)return named;
    if (chartViews[id]) return chartViews[id] === 'safetaxi' ? 'SafeTaxi' : 'Charts';
    const d = descriptor(id);
    if (d?.controls?.length === 1 && id.startsWith('U')) return d.controls[0][0];
    return titles[id] || d?.module || 'Cockpit';
  }
  const fieldNames = {
    cpStatus:'Connection',cpFlight:'Flight ID',cpFac:'Facility',cpDep:'Filed DEP Airport',cpDest:'Destination',
    reqSummary:'Message preview',cpText:'Free text',currentMsg:'Message',currentStatus:'Status',filedUTC:'Filed departure UTC',armed:'Armed action',acInbox:'Messages',acVhf:'VHF',outbox:'Outbox',sel:'Selection',selected:'Waypoint',
    sms:'Message',smsLast:'Last message',dep:'Departure',dest:'Destination',parallel:'Parallel Offset',
    offsetRef:'Reference waypoint',offset:'Offset',mod:'Flight plan',route:'Active route',thread:'Message',
    timerButton:'Timer',loaded:'Loaded procedure',lightMode:'Lighting mode',id:'Identifier',acBody:'Message',
    reqAlt:'Requested Altitude',acFlight:'Flight ID',acAirport:'Airport',xpdr:'Transponder',
    crew:'Crew and Stores',bow:'Basic Operating Weight',threshold:'Day / Night',contact:'Contact',
    acCurrent:'Selected message',callStatus:'Phone',draft:'Entry'
  };
  function humanize(key) {
    return String(key).replace(/^(?:cp|ac)(?=[A-Z])/,'').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[_:|]/g,' ').replace(/^./,ch=>ch.toUpperCase());
  }
  function fieldName(key) {
    const [name,...rest] = key.split(/[|:]/);
    return [fieldNames[name] || humanize(name),...rest.map(humanize)].join(' · ');
  }
  function readFields(id,hooks) {
    const source = providers().find(p => p.screens[id]);
    const fields = (source?.fields?.(id,hooks) || []).map(([key,value])=>({label:fieldName(key),value:String(value??'—'),key}));
    if (id === '6-44') for (const [index,data] of (globalThis.FigurePFD?.readouts(id,hooks)||[]).entries()) {
      fields.push({label:['Coverage','Products'][index],value:data[0]});
    }
    if (id === '8-120' || id === '8-121') {
      const panel = globalThis.ExtraApps?.panel, name = 'Cockpit 4-4-1-01';
      if (panel) {
        const r = panel.listRecord('Normal',name);
        fields.push({label:'Procedure',value:panel.listComplete('Normal',name)?'Complete':r.lastChecked?'Item checked':'Incomplete'});
      }
    }
    if (['3-1','3-2','3-3','3-4'].includes(id)) {
      const engine = globalThis.AirframeSim?.indications?.();
      if (engine) {
        const gauges = id==='3-3' ? [['DC Bus','volts','V'],['GEN 1','amps1','A'],['GEN 2','amps2','A']] :
          id==='3-4' ? [] : [['Torque','torque','%'],['ITT','itt','°C'],['NG','ng','%'],['Propeller','np','RPM'],['Oil PRESS','oilPressure','PSI'],['Oil TEMP','oilTemp','°C']];
        for(const [label,key,unit] of gauges) fields.push({label,value:engine[key]+' '+unit});
      }
    }
    if (id==='7-1' || ['1-22','2-1','7-2'].includes(id)) {
      const keys = id==='7-1'?['ias','heading','altitude','vs']:['ias','heading','altitude'];
      const labels = {ias:'Selected Speed',heading:'Selected Heading',altitude:'Selected Altitude',vs:'Vertical Speed'};
      for(const key of keys) fields.push({label:labels[key],value:globalThis.FigurePFD?.read('value|'+key,hooks)});
    }
    if(id==='6-3'){
      const state=globalThis.MissionApps?.state;
      if(state) {
        fields.push({label:'Source',value:state.source});
        for(const [name,on] of Object.entries(state.layers||{}))fields.push({label:name,value:on?'On':'Off'});
      }
    }
    if(id==='4-63')fields.push({label:'Flight ID',value:globalThis.ExtraApps?.state?.flight||'—'});
    if(id==='6-15'){
      const s=globalThis.MissionApps?.state;
      const airport=s?.airport || '—', reports=(s?.requests||[]).filter(r=>r.airport===airport && r.type==='METAR');
      fields.push({label:'Airport',value:airport},{label:'METAR',value:reports.length?'Requested':'No report'});
    }
    return fields.filter((row,index,list)=>row.label && list.findIndex(prev=>prev.label===row.label && prev.value===row.value)===index);
  }
  function readControl(c,hooks) {
    if (c.value) return providers()[c.source]?.read?.(c.value,hooks) ?? '';
    if (c.action.startsWith('do:list|last|')) {
      return globalThis.ExtraApps?.panel?.listRecord('Normal','Cockpit 4-4-1-01').lastChecked ? 'Checked' : 'Open';
    }
    return '';
  }
  function preview(id,hooks={}) {
    return {title:title(id),rows:readFields(id,hooks),controls:getControls(id).filter(c=>!backControl(c))
      .map(c=>({label:c.label,value:readControl(c,hooks),index:c.index}))};
  }
  function instrumentKind(id) {
    if (['1-22','2-1','7-2'].includes(id)) return 'PFD';
    if (['3-1','3-2'].includes(id)) return 'EIS';
    if (['6-66','6-68','6-86','6-87','6-100'].includes(id)) return 'Weather Radar';
    if (['6-105','6-116','6-106'].includes(id)) return 'Terrain';
    if (['6-138','6-139'].includes(id)) return 'Traffic';
    if (['6-133','6-134','6-55'].includes(id)) return 'Map';
    if (id==='6-135') return 'Vertical Situation Display';
    if (['6-54','6-56'].includes(id)) return 'Lightning';
    if (['6-5','6-7','6-13','6-16','6-20','6-46','6-47','6-51'].includes(id)) return 'Datalink Weather';
    return '';
  }
  const el = (parent,tag,cls,text) => {
    const node = document.createElement(tag); if(cls) node.className=cls;
    if(text!==undefined) node.textContent=text; parent.append(node); return node;
  };
  const actionButton = (parent,cls,label,click) => {
    const b=el(parent,'button',cls,label); b.type='button';b.addEventListener('click',click);return b;
  };
  function paint(canvas,kind,display) {
    const b=canvas.getBoundingClientRect();
    if(!b.width || !b.height) return;
    const ratio=Math.max(1,window.devicePixelRatio||1), w=Math.round(b.width*ratio), h=Math.round(b.height*ratio);
    if(canvas.width!==w)canvas.width=w;
    if(canvas.height!==h)canvas.height=h;
    const ctx=canvas.getContext('2d');if(!ctx)return;
    ctx.save();
    try {
      if(['Traffic','Terrain','Weather Radar'].includes(kind) && globalThis.HazardApp?.drawDisplay) HazardApp.drawDisplay(ctx,w,h,kind);
      else if(['Lightning','Datalink Weather','Vertical Situation Display'].includes(kind) && globalThis.MissionApps?.drawDisplay) MissionApps.drawDisplay(ctx,w,h,kind);
      else globalThis.CockpitPanel?.paintInstrument?.(ctx,w,h,kind,display);
    } finally {ctx.restore();}
  }
  const listeners = new Set();
  let scheduled=false;
  function schedule() {
    if(scheduled)return;
    scheduled=true; requestAnimationFrame(()=>{
      scheduled=false;
      for(const instance of listeners) {
        if(!instance.node.isConnected){instance.observer?.disconnect();listeners.delete(instance);}
        else instance.update();
      }
    });
  }
  for(const event of ['native-input','avionics-change','airframe-change','prime-pages-change','flight-change','panel-static-change','radio-nav-change','navaux-change','guidance-change','resize'])
    globalThis.addEventListener?.(event,schedule);
  globalThis.addEventListener?.('prime-timer-tick',()=>{
    if([...listeners].some(v=>v.node.isConnected&&v.node.querySelector('.ni-canvas')))schedule();
  });
  const glyph = label => globalThis.ManualSymbols?.markup(label)||'';
  function mount(host,id,hooks={}) {
    const implementation=hooks.example ? specialized().find(provider=>provider!==globalThis.FlightPlanOptions && provider.has(id)) : renderer(id);
    if(implementation===globalThis.GuideFace && implementation){
      const execute=(c,local)=>{
        const a=c.action;
        if(a==='back')local.back?.();
        else if(a.startsWith('fig:'))local.figure?.(a.slice(4));
        else if(a.startsWith('app:'))local.open?.(a.slice(4));
        else if(a.startsWith('do:')){
          const result=providers()[c.source]?.dispatch?.(a.slice(3),local,host);
          if(typeof result==='string')local.message?.(result);
        }
        globalThis.dispatchEvent(new CustomEvent('native-input',{detail:{display:local.display}}));
      };
      const options={execute,readValue:readControl,title:title(id)};
      if(PanelScreens.owner(id)==='SDU'&&/^SDU/.test(hooks.display||'')){
        return NativeSDU.mountWindow(host,{...hooks,id,ownsTitle:true,title:options.title},inner=>{
          implementation.mount(inner,id,hooks,options);return ()=>implementation.unmount(inner);
        });
      }
      return implementation.mount(host,id,hooks,options);
    }
    if(implementation)return implementation.mount(host,id,hooks);
    if(!has(id))return false;
    const onSDU=/^SDU[12]$/.test(hooks.display||'')&&!['PFD','MFD','GMC'].includes(PanelScreens.owner(id));
    const chart=chartViews[id]&&globalThis.NativeCharts;
    const draw=inner=>chart?chart.mount(inner,{...hooks,safeTaxi:chartViews[id]==='safetaxi',chartView:chartViews[id],chartId:id}):mountGeneric(inner,id,hooks,onSDU);
    if(onSDU){
      return NativeSDU.mountWindow(host,{...hooks,id,title:title(id),ownsTitle:false},inner=>{
        draw(inner);
        return ()=>chart?chart.unmount(inner):releaseGeneric(inner);
      });
    }
    return draw(host);
  }
  function mountGeneric(host,id,hooks,embedded) {
    const def=descriptor(id)||{}, controls=getControls(id);
    const root=el(host,'section','ni');
    root.dataset.nativeId=id;root.dataset.module=def.module||'';root.dataset.display=hooks.display||def.owner||'SDU';root.setAttribute('aria-label',title(id));
    root.addEventListener('native-page-request',event=>{if(event.detail==='4-77' && id==='4-76')hooks.figure?.(event.detail);});
    root.tabIndex=-1;
    if(!embedded){
      const bar=el(root,'header','ni-bar'),back=controls.find(backControl);
      const backKey=actionButton(bar,'ni-back','‹',()=>back?execute(back):hooks.back?.());
      if(glyph('Back'))backKey.innerHTML=glyph('Back');
      backKey.title='Back';backKey.setAttribute('aria-label','Back');if(back)stamp(backKey,back);
      el(bar,'h3','ni-title',title(id));
      el(bar,'span','ni-unit',hooks.display||def.owner||'SDU');
    }
    const scroll=el(root,'div','ni-scroll'), body=el(scroll,'div','ni-body');
    const status=el(root,'output','ni-status');status.setAttribute('aria-live','polite');
    const local={...hooks,host,message:text=>{status.textContent=String(text??'');},refresh:()=>{hooks.refresh?.();schedule();}};
    const binders=[], used=new Set(controls.filter(backControl)), kind=instrumentKind(id);
    let canvas;
    function stamp(node,c) {
      node.dataset.controlIndex=String(c.index);node.dataset.controlLabel=c.label;node.dataset.hit=String(c.index);
    }
    function execute(c) {
      if(!c)return;
      const action=c.action;
      try {
        if(action.startsWith('do:list|last|') && globalThis.ExtraApps?.panel) {
          const p=ExtraApps.panel;
          p.chooseProcedure('Normal','Cockpit 4-4-1-01');p.listState.touched=true;
          p.listAction('last');
          hooks.figure?.(p.listComplete()?'8-120':'8-121');
        } else if(action==='back')hooks.back?.();
        else if(action.startsWith('fig:'))hooks.figure?.(action.slice(4));
        else if(action.startsWith('app:'))(hooks.operate||hooks.open)?.(action.slice(4));
        else if(action.startsWith('do:')) {
          const result=providers()[c.source]?.dispatch?.(action.slice(3),local,host);
          if(typeof result==='string')local.message(result);
          if(result===false)local.message('Comando indisponível na configuração atual.');
        }
      } catch(e) {local.message(e.message);}
      globalThis.dispatchEvent(new CustomEvent('native-input',{detail:{display:local.display}}));
      schedule();
    }
    function section(label,cls='ni-grid',parent=body) {
      const group=el(parent,'section','ni-group');
      if(label){const heading=el(group,'h4','ni-caption',label);group.setAttribute('aria-label',heading.textContent);}
      return el(group,'div',cls);
    }
    const remaining=()=>controls.filter(c=>!used.has(c));
    const matching=test=>remaining().filter(test);
    function button(parent,c,custom='',cls='') {
      if(!c||used.has(c))return null;
      used.add(c);
      const b=actionButton(parent,'ni-key '+cls,'',()=>execute(c));
      stamp(b,c);b.title=c.label;b.setAttribute('aria-label',c.label);
      if(hooks.focusLabel===c.label)b.classList.add('ni-point');
      const label=String(custom||c.label).replace(/ · exercício local$/,'');
      if(cls.includes('ni-appkey')&&glyph(label)){
        const symbol=el(b,'span','ni-glyph');symbol.innerHTML=glyph(label);symbol.setAttribute('aria-hidden','true');
      }
      const name=el(b,'span','ni-key-name',label);
      if(c.value || c.action.startsWith('do:list|last|')) {
        const val=el(b,'strong','ni-value');
        binders.push(()=>{
          const value=String(readControl(c,local)??'');
          let shown=value;
          if(c.value?.startsWith('bug|')) {
            const parts=value.split(' ');name.textContent=parts[0];shown=parts.slice(1).join(' ');
          }
          if(c.value?.startsWith('bugspeed|')) {
            const bug=globalThis.FigurePFD?.read('bug|'+c.value.split('|')[1],local)?.split(' ')[0];
            if(bug)name.textContent=bug+' speed';
          }
          const isSelectable=/^(mode|units|cfg|choice|hsi|bugtab|bug|filter|xpdr|wxSource|inhibitOn|inhibitOff|coverage|acarsProduct|wxLayer|layer|icsGroup|icsAuto|audioFlag|navMon|radioMic)(\||$)/.test(c.value||'');
          if(isSelectable){
            const inactive=/^(OFF|NO|FALSE|0)$/i.test(shown) || (c.value.startsWith('icsAuto|') && shown==='MAN');
            b.setAttribute('aria-pressed',String(Boolean(shown && !inactive)));
          }
          val.textContent=shown&&shown.toLowerCase()!==name.textContent.toLowerCase()?shown:'';
          val.hidden=!val.textContent;
        });
      }
      return b;
    }
    function group(list,label='',cls='ni-grid',parent=body) {
      if(!list.length)return null;
      const grid=section(label,cls,parent);
      list.forEach(c=>button(grid,c,'',cls==='ni-apps'?'ni-appkey':''));return grid;
    }
    function fields() {
      let values=readFields(id,local);
      if(!values.length)return;
      const fields=el(body,'dl','ni-readings');
      let cells=[];
      function fill(rows) {
        fields.replaceChildren();cells=[];
        for(const row of rows) {
          const line=el(fields,'div','ni-reading');
          el(line,'dt','',row.label);cells.push(el(line,'dd','',row.value));
        }
        values=rows;
      }
      fill(values);
      binders.push(()=>{
        const rows=readFields(id,local);
        if(rows.length!==values.length || rows.some((r,i)=>r.label!==values[i].label))fill(rows);
        else rows.forEach((r,i)=>{if(cells[i].textContent!==String(r.value??''))cells[i].textContent=r.value;});
      });
    }
    function drawInstrument() {
      const display=el(body,'div','ni-instrument');display.dataset.kind=kind;
      canvas=el(display,'canvas','ni-canvas');canvas.setAttribute('role','img');canvas.setAttribute('aria-label',kind);
      return display;
    }
    const keypadMode=controls.filter(c=>/^\d$/.test(c.label)).length>=6;
    const alphabet=keypadMode && controls.some(c=>c.label==='Q');
    let typing=false;
    const namedKeys=new Map();
    function keyboard() {
      const tools=matching(c=>!/^([A-Z0-9]|\.|±|Space|Delete|Backspace|Enter)$/i.test(c.label));
      const readout=tools.filter(c=>c.value && /(current|edit)$/.test(c.action));
      group(readout,'','ni-entry');
      const rows=alphabet?['1234567890','QWERTYUIOP','ASDFGHJKL','ZXCVBNM']:['123','456','789', '.0±'];
      const keys=el(body,'div','ni-pad '+(alphabet?'ni-alpha':'ni-digits'));
      for(const row of rows) {
        const line=el(keys,'div','ni-padrow');
        for(const char of row) {
          const c=matching(x=>x.label===char)[0];
          if(c){button(line,c);namedKeys.set(char,c);}
          else if(!alphabet)el(line,'span','ni-void');
        }
      }
      const footer=el(keys,'div','ni-padfoot');
      for(const c of matching(x=>['Backspace','Delete','Space','Enter'].includes(x.label))) {
        button(footer,c,c.label==='Backspace'||c.label==='Delete'?'⌫':c.label,c.label==='Enter'?'ni-accept':'');
        namedKeys.set(({Backspace:'Backspace',Delete:'Backspace',Space:' ',Enter:'Enter'})[c.label],c);
      }
      group(remaining().filter(c=>!isDock(c)),'','ni-options');
      root.addEventListener('pointerdown',()=>{typing=false;});
      root.addEventListener('keydown',evt=>{
        if(evt.altKey||evt.metaKey||evt.ctrlKey||evt.target.closest('input,textarea,select,[contenteditable]'))return;
        if(evt.key==='Enter' && !typing && evt.target.closest('button'))return;
        const c=namedKeys.get(evt.key)||namedKeys.get(evt.key.toUpperCase());
        if(c){typing=evt.key!=='Enter';evt.preventDefault();execute(c);}
      });
    }
    function windows() {
      const row=section('Display selection','ni-windows');
      for(const seat of ['PPFD','MFD','CPFD']){
        const options=matching(c=>c.label.startsWith(seat+' ·'));
        const box=el(row,'div','ni-monitor'); el(box,'span','ni-monitor-title',seat);
        const slots=el(box,'div','ni-slots');
        options.forEach(c=>button(slots,c,c.label.split(' · ')[1]));
      }
      group(matching(c=>c.action.startsWith('do:content|')),'Window content','ni-apps');
    }
    function afcs() {
      root.classList.add('ni-gmc');
      const layout=el(body,'div','ni-gmc-banks');
      for(const [name,keys] of [
        ['Airspeed',['SPD · Selected Speed','AT','FLC']],['Lateral',['HDG/TRK · Selected Heading','HDG','NAV','APR','BANK']],
        ['Flight Director',['AP','YD','FD','L/R · FD source']],['Vertical',['ALT · Selected Altitude','ALT','VS','VNAV','UP','DN']]
      ]){
        const bank=section(name,'ni-gmc-keys',layout);
        for(const key of keys){
          const c=matching(x=>x.label===key)[0];
          if(c)button(bank,c,key.split(' · ')[0],key.includes('Selected ')?'ni-knob':'');
        }
      }
    }
    function audio() {
      const deck=el(body,'div','ni-audio');
      for(const seat of ['pilot','copilot']){
        const ch=el(deck,'section','ni-channel');el(ch,'h4','ni-caption',humanize(seat));
        const route=el(ch,'div','ni-options');
        matching(c=>c.action.startsWith('do:icsGroup|'+seat+'|')).forEach(c=>button(route,c,c.label.split(' · ')[1]));
        for(const [param,slot,label] of [['icsVolume','volume','Volume'],['icsSquelch','squelch','MIC VOX']]){
          const keys=matching(c=>c.action.startsWith('do:'+param+'|'+seat+'|'));
          if(!keys.length)continue;
          const line=el(ch,'label','ni-slider'),lineName=el(line,'span','ni-slide-name',label),val=el(lineName,'strong','ni-value');
          const slider=el(line,'input');slider.type='range';slider.min='0';slider.max='100';slider.step=slot==='volume'?'20':'25';
          slider.setAttribute('aria-label',humanize(seat)+' '+label);
          keys.forEach(c=>used.add(c));
          slider.addEventListener('input',()=>{execute(keys.find(c=>Number(c.action.split('|').at(-1))===Number(slider.value)));});
          binders.push(()=>{const s=globalThis.DeckComms?.state?.ics[seat];if(!s)return;slider.value=s[slot];slider.disabled=slot==='squelch'&&s.auto;val.textContent=slider.disabled?'Auto':s[slot]+'%';});
        }
        const other=el(ch,'div','ni-options');
        matching(c=>c.label.startsWith(humanize(seat)+' ·')).forEach(c=>button(other,c,c.label.split(' · ')[1]));
      }
    }
    function checklist() {
      const header=section('','ni-check-head');
      for(const name of ['Group','Procedure','Checklists Menu']){
        const c=matching(c=>c.label===name)[0];if(!c)continue;
        button(header,c,name==='Group'?'Normal':name==='Procedure'?'Cockpit 4-4-1-01':'Menu');
      }
      const item=matching(c=>c.action.startsWith('do:list|last|'))[0];
      if(item){
        const line=button(body,item,'GEN 1, GEN 2, CABIN BUS','ni-check-item');
        binders.push(()=>{const selected=readControl(item,local)==='Checked';line.setAttribute('aria-pressed',String(selected));line.querySelector('.ni-value').textContent='ON';});
      }
      const complete=el(body,'output','ni-check-complete');
      binders.push(()=>{complete.textContent=globalThis.ExtraApps?.panel?.listComplete('Normal','Cockpit 4-4-1-01')?'Procedure Complete':'Incomplete';});
    }
    function radar() {
      drawInstrument();
      const modes=matching(c=>/^do:radar\|(standby|activate|display)$/.test(c.action));
      group(modes,'Mode','ni-options');
      const stack=el(body,'div','ni-radar-bank');
      for(const [name,caption] of [['tilt','Tilt'],['gain','Gain'],['azimuth','Bearing'],['sector','Sector']]){
        const keys=matching(c=>c.action.startsWith('do:radar|'+name));
        if(!keys.length)continue;
        const column=section(caption,'ni-options',stack);
        for(const c of keys){
          const sign=Number(c.action.split('|')[2]);
          button(column,c,name==='sector'?'Sector':name==='azimuth'?(sign<0?'◀':'▶'):(sign<0?'−':'+'));
        }
      }
    }
    function linkStatus() {
      const bar=section('','ni-options');
      for(const c of matching(c=>/ATC Datalink Menu|ACARS Menu|Logon \/ Details/.test(c.label)))button(bar,c);
      group(matching(c=>['Flight ID','Facility','Filed DEP Airport','Destination','Filed DEP Time'].includes(c.label)),'','ni-pairs');
      const rows=matching(c=>/^(ACARS )?Message \d$/.test(c.label));
      if(rows.length){
        const list=section('Messages','ni-messages');for(const c of rows)button(list,c);
      }
    }
    function flightIdForm() {
      const form=el(body,'form','ni-form');
      const label=el(form,'label','ni-form-field','Flight ID');
      const input=el(label,'input');input.type='text';input.maxLength=7;input.required=true;input.pattern='[A-Za-z0-9]{1,7}';
      input.autocomplete='off';input.value=globalThis.ExtraApps?.state?.flight||'';input.autocapitalize='characters';
      const submit=el(form,'button','ni-key ni-accept','Enter');submit.type='submit';
      form.addEventListener('submit',e=>{
        e.preventDefault();const value=input.value.trim().toUpperCase();if(!form.reportValidity())return;
        ExtraApps.state.flight=value;input.value=value;local.message('Flight ID · '+value);
        globalThis.dispatchEvent(new CustomEvent('panel-static-change'));schedule();
      });
    }
    function poa() {
      const acars=globalThis.ExtraApps?.state;
      if(!acars)return;
      const state=acars.poa ||= {manual:false,frequency:'',provider:'',table:[['131.725','SITA'],['131.550','ARINC']]};
      const table=el(body,'table','ni-legend');
      const header=el(el(table,'thead'),'tr');el(header,'th','','Frequency');el(header,'th','','Provider');
      const tbody=el(table,'tbody');
      const mode=actionButton(body,'ni-key','Manual Frequency Entry',()=>{state.manual=!state.manual;changed();});
      const form=el(body,'form','ni-form');
      const label=el(form,'label','ni-form-field','Frequency · MHz'),freq=el(label,'input');
      freq.inputMode='decimal';freq.autocomplete='off';freq.required=true;freq.value=state.frequency;freq.placeholder='---.---';
      const source=el(form,'label','ni-form-field','Provider'),choice=el(source,'select');choice.required=true;
      choice.add(new Option('Select provider',''));for(const name of ['SITA','ARINC'])choice.add(new Option(name,name));choice.value=state.provider;
      const submit=el(form,'button','ni-key ni-accept','Prioritize');submit.type='submit';
      const changed=()=>{globalThis.dispatchEvent(new CustomEvent('native-input',{detail:{display:local.display}}));schedule();};
      form.addEventListener('submit',e=>{
        e.preventDefault();if(!state.manual||!form.reportValidity())return;
        let frequency;try {frequency=AvionicsApp.frequency('COM1',freq.value,'25');}catch(error){local.message(error.message);return;}
        state.frequency=frequency;state.provider=choice.value;state.table=[[frequency,choice.value],...state.table.filter(pair=>pair[0]!==frequency||pair[1]!==choice.value)];
        freq.value=frequency;local.message(frequency+' MHz · '+choice.value);changed();
      });
      let revision;
      binders.push(()=>{
        mode.setAttribute('aria-pressed',String(state.manual));freq.disabled=choice.disabled=submit.disabled=!state.manual;
        const stamp=JSON.stringify(state.table);if(revision===stamp)return;revision=stamp;tbody.replaceChildren();
        for(const [frequency,provider] of state.table){const line=el(tbody,'tr');el(line,'td','',frequency);el(line,'td','',provider);}
      });
    }
    function pfdSettings() {
      group(matching(c=>c.value?.startsWith('choice|fdFormat|')),'Flight director','ni-options');
      group(matching(c=>c.value?.startsWith('cfg|') && /Speed Error|Acceleration|Flight Path/.test(c.label)),'Flight path marker','ni-options');
    }
    const isDock = c => (embedded?['Apps','Window Manager']:['Apps','Window Manager','PFD Menu','Full / Split']).includes(c.label);
    const goLive = (name,params={}) => hooks.operate?.(name,{...params,live:true});
    if(!['8-120','8-121'].includes(id) && kind!=='PFD')fields();
    if(id==='8-63')poa();
    else if(id==='4-63'){
      flightIdForm();
      for(const c of controls)used.add(c);
    }
    else if(keypadMode)keyboard();
    else if(id==='7-1')afcs();
    else if(id==='4-108')audio();
    else if(['8-120','8-121'].includes(id))checklist();
    else if(['4-67','4-68','4-69','4-70','4-75','4-81','4-89','4-93','4-99','4-102','8-58','8-66','8-69','8-74','8-79'].includes(id))linkStatus();
    else if(['2-8','7-7'].includes(id))pfdSettings();
    else if(kind==='Weather Radar')radar();
    else if(/^1-3[1-4]$/.test(id))windows();
    else if(kind){
      const display=drawInstrument();
      if(kind==='PFD'){
        const tape=el(display,'div','ni-pfd-touches');
        for(const [name,slot,key] of [['Selected Speed','airspeed','ias'],['Selected Altitude','altitude','altitude'],['Selected Heading','heading','heading']]){
          const c=matching(item=>item.label===name)[0]; if(!c)continue;
          const b=button(tape,c,'','ni-target ni-target-'+slot); const label=b.querySelector('.ni-key-name');
          binders.push(()=>{label.textContent=globalThis.FigurePFD?.read('value|'+key,local)||name;});
        }
      }
    }
    const preferredTabs=['Targets & Progress','Climb','Cruise','Descent','Winds & Temps','System','Units','MFD Data Fields',
      'Takeoff','Landing','Time','Log','Engine Data','Trip Stats','COM','NAV','AUX','Engine','Fuel','Electrical','ECS'];
    const tabs=matching(c=>preferredTabs.includes(c.label));
    if(tabs.length>=2)group(tabs,'','ni-tabs');
    if(id==='2-5') {
      const buglist=section('Reference speeds','ni-bugs');
      for(const c of matching(c=>/^bug(speed)?\|/.test(c.value||'')))button(buglist,c,c.label);
    }
    if(['3-3','3-4'].includes(id)) {
      for(const [key,label] of [['cockpitTemp','Cockpit temperature'],['cabinTemp','Cabin temperature']]) {
        const grid=matching(c=>c.action.includes('|'+key+'|'));
        if(grid.length)group(grid,label,'ni-options');
      }
    }
    if(id==='6-44') {
      group(matching(c=>c.action.startsWith('do:acarsCoverage')),'Coverage','ni-options');
      group(matching(c=>c.action.startsWith('do:acarsProduct')),'Products','ni-options');
    }
    const general=matching(c=>!isDock(c));
    const style=def.module==='MFW Apps'?'ni-apps':
      ['CPDLC','ACARS','Checklists','Contacts','Phone','Flight Plan','Nearest','Initialization','Procedures','Weight & Fuel','User Waypoints','Fix List'].includes(def.module)?'ni-list':'ni-grid';
    group(general,'',style);
    const dock=matching(isDock);
    if(dock.length&&!embedded){
      const nav=el(root,'nav','ni-dock');nav.setAttribute('aria-label','Display menu');dock.forEach(c=>button(nav,c));
    }
    function update() {for(const apply of binders)apply();if(canvas)paint(canvas,kind,local.display);}
    const observer=canvas && globalThis.ResizeObserver ? new ResizeObserver(schedule) : null;
    if(observer)observer.observe(canvas);listeners.add({node:root,host,update,observer});update();return true;
  }
  function releaseGeneric(host) {
    for(const instance of listeners) {
      if(instance.host===host){instance.observer?.disconnect();listeners.delete(instance);}
    }
  }
  function unmount(host) {
    for(const module of specialized())module.unmount?.(host);
    globalThis.NativeCharts?.unmount(host);
    releaseGeneric(host);
  }
  return {has,title,route,mount,unmount,preview,reviewed};
})();
