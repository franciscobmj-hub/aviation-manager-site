/* The guide prints these touch keys individually, at their original outline, in
 * the MFW and SDU app tables (PDF 54–63). They are parts of a display rather
 * than complete display faces. The database examples are on PDF 820. */
globalThis.FigureExtra = (() => {
  'use strict';

  const screens = {};
  const entries = {};
  const app = name => 'app:' + name;
  const fig = id => 'fig:' + id;

  function card(id, owner, parent, label, action, bounds, value) {
    const control = [label, ...(bounds || [.008, .008, .992, .97]), action];
    if (value) control.push(value);
    screens[id] = {owner, module: parent, controls: [control]};
  }

  const mfw = [
    ['U54-3', 'PFW', app('PFW Display Mode')],
    ['U54-4', 'Map', app('Map')],
    ['U55-1', 'Traffic', app('Traffic')],
    ['U55-2', 'Weather', 'do:mfwSub|Weather'],
    ['U55-3', 'Radar', app('Weather Radar')],
    ['U55-4', 'Lightning', app('Lightning')],
    ['U55-5', 'Datalink WX', app('Datalink Weather')],
    ['U55-6', 'Flight Plan', app('Flight Plan')],
    ['U55-7', 'Audio', 'do:mfwSub|CNS'],
    ['U55-8', 'Charts', app('Charts')],
    ['U55-9', 'Systems', 'do:mfwSub|Systems'],
    ['U55-10', 'Tests', app('System Tests')],
    ['U55-11', 'Summary', app('Aircraft Systems')],
    ['U55-12', 'Video', app('Video')]
  ];
  for (const [id, label, action] of mfw) card(id, 'MFD', 'MFW Apps', label, action);

  // PFD and MFD use different display-mode buttons. This EIS key is also
  // printed on the PFD Menu on PDF 56, using exactly the same source bitmap.
  card('U54-2', 'PFD', 'PFD Menu', 'EIS', app('EIS Display Mode'));
  card('U56-4', 'PFD', 'PFD Menu', 'NAV Source', 'do:cdi', [.009, .022, .993, .978], 'cdi');
  card('U56-5', 'PFD', 'PFD Menu', 'SUSP', 'do:susp', [.006, .011, .993, .987], 'susp');

  const pfd = [
    ['U57-1', 'Bearing Pointers', app('Navigation')],
    ['U57-2', 'Speed Bugs', fig('2-5')],
    ['U57-3', 'Timers', fig('1-41')],
    ['U57-4', 'Minimums', app('Minimums')],
    ['U57-5', 'HSI Settings', app('HSI Settings')],
    ['U57-6', 'Sensors', app('Sensor Status')],
    ['U57-7', 'PFD Settings', app('PFD Settings')]
  ];
  for (const [id, label, action] of pfd) card(id, 'PFD', 'PFD Menu', label, action, [.028,.03,.975,.97]);

  const sdu = [
    ['U58-2', 'Direct To', app('Direct-To')],
    ['U58-3', 'PROC', fig('5-144')],
    ['U58-4', 'Inhibits', app('Inhibits')],
    ['U58-6', 'PERF VNAV', fig('5-184')],
    ['U59-1', 'Waypoint Info', fig('4-3')],
    ['U59-2', 'Nearest', fig('5-55')],
    ['U59-3', 'User WPTs', fig('5-60')],
    ['U59-4', 'Fixes', fig('5-69')],
    ['U59-5', 'POS Sensors', app('Sensor Settings')],
    ['U59-6', 'Initialization', fig('1-58')],
    ['U60-2', 'CPDLC', app('CPDLC')],
    ['U60-3', 'ACARS', fig('8-58')],
    ['U60-4', 'Phone', fig('8-40')],
    ['U60-5', 'POS Reports', app('Position Reports')],
    ['U60-6', 'Contacts', fig('8-39')],
    ['U60-7', 'SXM Radio', app('SXM Radio')],
    ['U60-8', 'Connections', app('Connection Settings')],
    ['U60-9', 'Pair Device', app('Connectivity')],
    ['U61-2', 'Tests', app('System Tests')],
    ['U61-3', 'Maintenance', app('Maintenance')],
    ['U61-4', 'Summary', app('Aircraft Systems')],
    ['U62-2', 'Alert Settings', app('Alert Settings')],
    ['U62-3', 'Timer & MSG', fig('1-41')],
    ['U62-4', 'System Setup', fig('1-46')],
    ['U62-5', 'Brightness', fig('1-49')],
    ['U63-1', 'Trip Statistics', fig('1-50')],
    ['U63-2', 'Crew Profile', fig('1-54')],
    ['U63-3', 'Databases', app('Databases')],
    ['U63-4', 'Touchscreen', app('Touchscreen')],
    ['U63-5', 'Mark Event', app('Event Marker')],
    ['U63-6', 'Avionics Info', fig('1-57')]
  ];
  for (const [id, label, action] of sdu) card(id, 'SDU', 'SDU Apps', label, action);

  // Table 8-4 contains detail windows for individual databases. Only the
  // visible Back arrow is a touch control. Its position varies by crop.
  const databaseArrows = [
    [.076,.070,.157,.180], [.103,.049,.182,.127], [.076,.070,.157,.185],
    [.075,.061,.158,.156], [.076,.049,.159,.135], [.075,.061,.158,.156],
    [.073,.070,.157,.181], [.074,.055,.157,.147], [.076,.070,.157,.181],
    [.075,.056,.158,.148], [.076,.070,.157,.181], [.075,.056,.158,.148],
    [.076,.070,.157,.181]
  ];
  databaseArrows.forEach((bounds, index) => {
    card('U820-' + (index + 1), 'SDU', 'Databases', 'Back', 'back', bounds);
  });

  const point=(label,x0,y0,x1,y1,action,value)=>[label,x0/100,y0/100,x1/100,y1/100,action,...(value?[value]:[])];
  const section=(id,owner,module,controls,face)=>{screens[id]={owner,module,controls};if(face)screens[id].face=face;};
  const guides=()=>globalThis.ExtraApps?.panel;
  const listGroupName='Cockpit 4-4-1-01';
  const act=(...parts)=>'do:'+parts.join('|');
  const returnKey=(x0=5,y0=3,x1=22,y1=16)=>point('Back',x0,y0,x1,y1,'back');
  function stacked(labels,x0,x1,top,step,height,command){
    return labels.map((label,i)=>point(label,x0,top+i*step,x1,top+i*step+height,command(label,i)));
  }
  const groups=['Active CAS','Normal','Transit','Unannunciated','PFW Warning'];
  section('8-117','SDU','Checklists',[
    returnKey(),...stacked(['Battery 1 / 2 Hot','Passenger / Cargo Door','Pusher','Battery 1 / 2 / 1+2 Off','SATCOM Connext Fail'],9,89,15,13.1,12.1,label=>act('list','pick','Active CAS',label))
  ]);
  section('8-118','SDU','Checklists',[
    returnKey(),...stacked(groups,12,88,20,15,13,label=>act('list','group',label))
  ]);
  section('8-119','SDU','Checklists',[
    returnKey(),point('Filter',12,18,87,33,act('list','filter')),
    ...stacked(['Cabin 4-3-07',listGroupName,'Before Engine Start 4-4-2-01'],12,88,45.4,15.2,14,label=>act('list','pick','Normal',label))
  ]);
  for(const [id,top] of [['8-120',38],['8-121',48.5]]){
    const fields=[point('Checklists Menu',81,2,96,14,fig('8-122')),
      point('Group',5,16,41,32,fig('8-118')),point('Procedure',41,16,94,32,fig('8-119')),
      point('GEN 1, GEN 2, CABIN BUS · check / uncheck',5,top,17,top+9,act('list','last',id))];
    if(id==='8-120')fields.push(point('Next Procedure',5,84,94,96,act('list','next')));
    section(id,'SDU','Checklists',fields,[.045,.025,.955,.975]);
  }
  section('8-122','SDU','Checklists',[
    returnKey(34,4,47,16),
    ...stacked(['Check All Current Procedure','Reset Current Procedure','Show Incomplete Procedures','Reset All Procedures Current Group','Checklist Info'],33,92,18,13.5,12.4,
      (_,i)=>act('list',['confirmCurrent','confirmReset','incomplete','confirmGroup','info'][i]))
  ]);
  section('8-123','SDU','Checklists',[
    returnKey(),point('Normal · Cockpit 4-4-1-01',10,19,87,32,act('list','pick','Normal',listGroupName)),
    point('Transit · Cabin 4-3-07',10,34,87,47,act('list','pick','Transit','Cabin 4-3-07')),
    point('Transit · Cockpit 4-4-1-01',10,48,87,62,act('list','pick','Transit',listGroupName))
  ]);
  section('8-124','SDU','Checklists',[
    point('Cancel',11,60,36,72,'back'),point('OK · Reset All Procedures Transit Group',60,60,84,72,act('list','resetTransit'))
  ]);
  entries.Checklists='8-121';

  section('8-5','MFD','Charts',[
    returnKey(11,4,28,17),point('View',12,21,89,37,act('chart','view')),
    point('Preferred Source',12,39,89,57,fig('8-6')),
    point('Show Airport Diagram On Landing',12,76,89,94,act('chart','landing'),'chartLanding')
  ]);
  section('8-6','MFD','Charts',[
    returnKey(),point('ChartView',8,31,91,57,act('chart','source','ChartView')),
    point('FliteCharts',8,62,91,88,act('chart','source','FliteCharts'))
  ]);
  section('8-9','SDU','Charts',[
    returnKey(),point('KHEF · airport',9,16,49,30,act('chart','catalog')),
    point('Sync to KHEF Info',53,16,92,30,act('chart','sync','KHEF')),
    point('Info',8,36,28,49,act('chart','category','Info','KHEF')),
    point('Departure',8,51,28,63,act('chart','category','Departure','KHEF')),
    point('Arrival',8,66,28,78,act('chart','category','Arrival','KHEF')),
    point('Approach',8,81,28,92,act('chart','category','Approach','KHEF')),
    point('Airport, Airport Info, Take-Off MNMS (40-9)',32,41,90,56,act('chart','display','8-27'))
  ]);
  for(const id of ['8-11','8-22'])section(id,'MFD','Charts',[
    returnKey(14,2,31,11),point('Select Chart',13,13,90,25,fig(id==='8-11'?'8-9':'8-21')),
    point('Rotate Left',13,36,39,49,act('chart','rotate','-90')),point('Rotate Right',66,36,90,49,act('chart','rotate','90')),
    point('Fit Width',13,50,90,61,act('chart','fit','Width')),
    point('View',13,73,90,84,act('chart','view')),point('Preferred Source',13,85,90,95,fig('8-6'))
  ]);
  section('8-12','SDU','Nearest',[
    point('Map',60,3,81,13,app('Map')),point('Type',8,16,40,29,app('Nearest')),
    point('Search',41,16,80,29,app('Nearest')),point('KHEF · Manassas Regl Davis',6,38,44,52,fig('8-13'))
  ]);
  section('8-13','SDU','Nearest',[
    point('Direct To',25,48,54,62,app('Direct-To')),point('Insert in Flight Plan',56,48,85,62,app('Flight Plan')),
    point('Airport Info',25,65,54,78,app('Waypoint Info')),point('Charts',56,65,85,78,fig('8-9'))
  ]);
  section('8-21','MFD','Charts',[
    returnKey(30,2,42,10),point('KSFO · airport',33,12,64,20,act('chart','catalog')),
    point('Sync to KSFO Info',65,12,88,20,act('chart','sync','KSFO')),
    ...stacked(['Info','Departure','Arrival','Approach'],31,48,22,8.2,7.7,label=>act('chart','category',label,'KSFO')),
    ...stacked(['ILS OR LOC RWY 19L','ILS OR LOC RWY 28R','ILS RWY 28L SA CAT II'],49,89,23,10.5,9.3,label=>act('chart','plate',label))
  ]);
  for(const [id,dayY,thresholdY] of [['8-17',26,43],['8-26',39,55]]){
    const choices=['Auto','Day','Night'].map((label,i)=>point(label,7+i*28.4,dayY,34+i*28.4,dayY+10,act('chart','light',label)));
    section(id,'SDU','Brightness',[
      ...choices,point('Day/Night Threshold −',7,thresholdY,17,thresholdY+9,act('chart','threshold','-1')),
      point('Day/Night Threshold +',80,thresholdY,91,thresholdY+9,act('chart','threshold','1'))
    ]);
  }
  for(const [id,plate,menu] of [['8-14','8-18','8-11'],['8-18','8-18','8-11'],['8-19','8-19','8-11'],['8-27','8-27','8-22'],['8-28','8-28','8-22']]){
    section(id,'MFD','Charts',[
      point('Charts Menu',90.5,5.1,96.2,12.2,act('chart','menu',plate,menu)),
      point('Map',3.4,88.4,9,96,app('Map')),point('Traffic',9.3,88.4,15.5,96,app('Traffic')),
      point('Charts',21.6,88.4,28,96,act('chart','display',plate)),
      point('Apps',90.6,88.4,96.5,96,fig('U54-1'))
    ]);
  }
  entries.Charts='8-27';

  function setPlate(id){
    const model=guides();
    const base=id==='8-28'?'8-27':id==='8-19'?'8-18':id;
    model.selectGuideChart(base);
    if(id==='8-28'||id==='8-19')model.chartAction('light','Night');
    else if(id==='8-27'||id==='8-18')model.chartAction('light','Day');
    model.chartState.source=base==='8-18'||base==='8-8'?'FliteCharts':'ChartView';
  }
  function showMenu(host,title,choices){
    const old=host.querySelector('[data-manual-popup]');old?.remove();
    const box=document.createElement('section');box.dataset.manualPopup='';box.className='ge-card';box.setAttribute('role','group');box.setAttribute('aria-label',title);
    const h=document.createElement('h3');h.textContent=title;box.append(h);
    const buttons=document.createElement('div');buttons.className='ge-buttons';box.append(buttons);
    for(const [text,fn] of choices){
      const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=()=>{box.remove();fn();};buttons.append(b);
    }
    host.prepend(box);box.scrollIntoView({block:'nearest'});buttons.firstElementChild?.focus();return true;
  }
  function presentProcedure(hooks){
    const p=guides(),l=p.listState;
    if(l.group==='Normal'&&l.name===listGroupName)return hooks.figure(p.listComplete()?'8-120':'8-121');
    l.mode='detail';return hooks.operate('Checklists');
  }
  function listCommand([action,v,name],hooks,host){
    const p=guides(),l=p.listState;
    if(action==='group'){
      p.chooseGroup(v);if(v==='Normal')return hooks.figure('8-119');
      if(v==='Active CAS')return hooks.figure('8-117');
      return hooks.operate('Checklists');
    }
    if(action==='pick'){if(!p.chooseProcedure(v,name))return false;return presentProcedure(hooks);}
    if(action==='last'){
      p.chooseProcedure('Normal',listGroupName);
      const r=p.listRecord();
      if(!l.touched&&v==='8-120'){r.lastChecked=true;r.priorChecked=true;}
      l.touched=true;p.listAction('last');return presentProcedure(hooks);
    }
    if(action==='filter'){l.mode='filter';return hooks.operate('Checklists');}
    if(action==='info'){l.mode='info';return hooks.operate('Checklists');}
    if(action==='next'){if(l.touched&&!p.listComplete('Normal',listGroupName))return 'Procedure Incomplete';p.chooseProcedure('Normal','Before Engine Start 4-4-2-01');return presentProcedure(hooks);}
    if(action==='incomplete'){if(!l.touched)return hooks.figure('8-123');l.mode='procedures';l.filter='Incomplete';return hooks.operate('Checklists');}
    if(action==='resetTransit'){p.chooseGroup('Transit');p.listAction('resetGroup');l.touched=true;return hooks.operate('Checklists');}
    if(action==='confirmGroup'&&l.group==='Transit')return hooks.figure('8-124');
    const operations={confirmCurrent:['Check All Current Procedure?', 'checkAll'],confirmReset:['Reset Current Procedure?', 'reset'],confirmGroup:['Reset All Procedures · '+l.group+'?', 'resetGroup']};
    const op=operations[action];
    if(op)return showMenu(host,op[0],[['Cancel',()=>{}],['OK',()=>{p.listAction(op[1]);l.touched=true;presentProcedure(hooks);}]]);
    return false;
  }
  function chartCommand([action,v,next],hooks,host){
    const p=guides(),c=p.chartState;
    if(action==='source'){p.chartAction('source',v);c.sourceChanged=true;return hooks.figure('8-5');}
    if(action==='landing'){p.chartAction('autoDiagram');return 'Show Airport Diagram On Landing · '+(c.autoDiagram?'On':'Off');}
    if(action==='display'){setPlate(v);return hooks.operate('Charts');}
    if(action==='menu'){setPlate(v);return hooks.figure(next);}
    if(action==='rotate'||action==='fit'){
      if(!c.useGuide)setPlate(c.source==='FliteCharts'?'8-18':'8-27');
      p.chartAction(action,v);return hooks.operate('Charts');
    }
    if(action==='light'||action==='threshold'){
      if(action==='threshold'&&c.mode!=='Auto')return 'Selecione Auto para ajustar o limiar.';
      p.chartAction(action,v);
      if(globalThis.PrimePages?.state?.setup){const s=PrimePages.state.setup;s.lightMode=c.mode;s.threshold=c.threshold;window.dispatchEvent(new CustomEvent('prime-pages-change',{detail:{reason:'brightness'}}));}
      return action==='light'?'Display Light Mode · '+c.mode:'Day/Night Threshold · '+c.threshold+'%';
    }
    if(action==='view')return showMenu(host,'View',[
      ...['All','Plan','Header'].map(mode=>[mode,()=>{if(!c.useGuide)setPlate(c.base);c.catalog=false;p.chartAction('view',mode);hooks.operate('Charts');}]),['Cancel',()=>{}]]);
    if(action==='catalog')return showMenu(host,'Chart Selection · exemplos do guia',[
      ['KHEF · Airport Info',()=>hooks.figure('8-9')],['KSFO · Approach',()=>hooks.figure('8-21')],['Cancel',()=>{}]]);
    if(action==='sync'){p.selectChartCatalog(v,'Info');return hooks.operate('Charts');}
    if(action==='category'){p.selectChartCatalog(next,v);return hooks.operate('Charts');}
    if(action==='plate'){p.selectChartCatalog('KSFO','Approach',v);return hooks.operate('Charts');}
    return false;
  }

  function dispatch(action, hooks, host) {
    const [domain,...args]=action.split('|');
    if(domain==='list')return listCommand(args,hooks,host);
    if(domain==='chart')return chartCommand(args,hooks,host);
    if (action === 'cdi' || action === 'susp' || action.startsWith('mfwSub|')) {
      return globalThis.FigurePFD?.dispatch(action, hooks, host) ?? false;
    }
    return false;
  }

  function read(key, hooks) {
    if(key==='chartLanding') return guides()?.chartState.autoDiagram?'ON':'OFF';
    return globalThis.FigurePFD?.read(key, hooks);
  }

  function readouts(id,hooks){
    const p=guides();if(!p)return [];
    const c=p.chartState;
    if(id==='8-5'&&c.sourceChanged)return [[c.source,.21,.457,.80,.532]];
    if((id==='8-17'||id==='8-26')&&c.lightChanged){
      const y=id==='8-17'?.403:.508;
      return [['Day/Night Threshold '+c.threshold+'%',.26,y,.77,y+.044]];
    }
    if(id!=='8-120'&&id!=='8-121')return [];
    const l=p.listState,r=p.listRecord('Normal',listGroupName);
    if(!l.touched){
      l.group='Normal';l.name=listGroupName;
      r.priorChecked=true;r.lastChecked=id==='8-120';return [];
    }
    const complete=p.listComplete('Normal',listGroupName);
    if((id==='8-120')===complete&&r.priorChecked)return [];
    const y=id==='8-120'?.38:.486;
    const label=complete?'100%':r.priorChecked?'96%':r.lastChecked?'—':'0%';
    return [[label,.427,.166,.56,.222],[r.lastChecked?'✓':'☐',.06,y,.167,y+.074],
      [complete?'Procedure Complete':'Incomplete',.219,id==='8-120'?.711:.825,.802,id==='8-120'?.784:.901]];
  }

  return {screens, entries, dispatch, read, readouts};
})();
