/* Touch targets on Garmin Pilot's Guide figures. Coordinates below are percentages of the complete source image, including any printed callouts. */
globalThis.FigureSDU = (() => {
  'use strict';
  const screens = {}, entries = {}, masks = {};
  const point = (label, x0, y0, x1, y1, action) => [label,x0/100,y0/100,x1/100,y1/100,action];
  const fig = id => 'fig:'+id;
  const op = name => 'do:operate:'+name;
  const cmd = name => 'do:'+name;
  const back = cmd('back');
  const backAt = (x=6,y=4,r=21,b=15) => point('Back',x,y,r,b,back);
  function screen(id,module,items,names=[]) {
    screens[id]={owner:'SDU',module,controls:items};
    for(const name of names) entries[name]=id;
  }
  function rows(x0,x1,items) {return items.map(([label,y0,y1,action])=>point(label,x0,y0,x1,y1,action));}
  function cols(y0,y1,items) {return items.map(([label,x0,x1,action])=>point(label,x0,y0,x1,y1,action));}
  function mask(id,key,x0,y0,x1,y1){(masks[id] ||= []).push([key,x0/100,y0/100,x1/100,y1/100]);}
  const fms=fig('U58-1'),settings=fig('U62-1'),connect=fig('U60-1'),systems=fig('U61-1');
  const appTabs = (x0,x1,edges) => rows(x0,x1,[['FMS',edges[0],edges[1],fms],['Connect',edges[1],edges[2],connect],['Aircraft Systems',edges[2],edges[3],systems],['Settings & Tools',edges[3],edges[4],settings]]);
  const navBar = (left,right,y0,y1) => ['Flight Plan','PROC','PERF VNAV','Window Manager','Apps'].map((n,i)=>point(n,left+i*(right-left)/5,y0,left+(i+1)*(right-left)/5,y1,[fig('5-98'),fig('5-154'),fig('5-184'),'app:Window Manager',fms][i]));
  function appGrid(xs,ys,items){return items.flatMap((row,j)=>row.map(([label,action],i)=>point(label,xs[i],ys[j],xs[i+1],ys[j+1],action)));}
  const fmsGrid=[[['Direct To',fig('5-71')],['PROC',fig('5-154')],['Inhibits',op('Inhibits')]],
    [['Flight Plan',fig('5-98')],['PERF VNAV',fig('5-184')],['Waypoint Info',fig('4-3')]],
    [['Nearest',fig('5-55')],['User WPTs',fig('5-60')],['Fixes',fig('5-69')]],
    [['POS Sensors',fig('5-217')],['Initialization',fig('1-58')]]];
  for(const [id,highlight,link] of [['5-70','Direct To','5-71'],['5-76','Flight Plan','5-77'],['5-142','PROC','5-144'],['5-164','PERF VNAV','5-184']]){
    screen(id,'SDU Apps',[backAt(4,4,15,15),...appTabs(6,18,[18,29,40,51,64]),...appGrid([19,33,47,61],[17,32,45,59,74],fmsGrid),
      ...navBar(3,64,88,98),point(highlight,70,5,96,28,fig(link))],id==='5-70'?['SDU Apps']:[]);
  }
  const settingsGrid=[[['Alert Settings',op('Alert Settings')],['Timers & MSG',fig('1-41')],['System Setup',fig('1-46')]],
    [['Brightness',fig('1-49')],['Trip Statistics',fig('1-50')],['Crew Profiles',fig('1-54')]],
    [['Databases',op('Databases')],['Subscriptions',fig('8-110')],['Touchscreen',op('Touchscreen')]],
    [['Mark Event',op('Event Marker')],['Avionics Info',fig('1-57')]]];
  screen('1-38','SDU Apps',[backAt(),...appTabs(6,25,[15,27,38,50,64]),...appGrid([26,47,68,90],[14,29,44,59,74],settingsGrid),...navBar(4,95,88,98)]);
  const connectA=[[['Phone',fig('8-40')],['Text',fig('8-54')],['POS Reports',op('Position Reports')]],
    [['Contacts',fig('8-39')],['SXM Radio',op('SXM Radio')],['Connections',fig('8-43')]], [['Pair Device',op('Connectivity')]]];
  for(const id of ['8-32','8-53'])screen(id,'SDU Apps',[backAt(),...appTabs(8,26,[17,30,42,55,68]),...appGrid([27,48,68,90],[17,32,48,64],connectA)]);
  screen('4-66','SDU Apps',[backAt(),...appTabs(8,26,[17,30,42,55,68]),
    ...appGrid([28,48,68,90],[17,32,48,64],[[['CPDLC',op('CPDLC')],['ACARS',fig('8-58')],['Phone',fig('8-40')]],
      [['Text',fig('8-54')],['POS Reports',op('Position Reports')],['Contacts',fig('8-39')]],
      [['SXM Radio',op('SXM Radio')],['Connections',fig('8-43')],['Pair Device',op('Connectivity')]]])]);
  // The radio strip has separate active/standby and IDENT/code targets.
  function strip(id,edges,top,mid,bottom) {
    const [x0,x1,x2,x3,x4,x5]=edges;
    for(const [radio,left,right] of [['COM1',x1,x2],['COM2',x3,x4]]){
      mask(id,radio+'.active',left+1,top+2,right-1,mid-2);
      mask(id,radio+'.standby',left+1,mid+2,right-1,bottom-2);
    }
    mask(id,'xpdrCode',x4+1,mid+2,x5-1,bottom-2);
    return [point('Audio & Radios',x0,top,x1,mid,fig('4-7')),point('Messages',x0,mid,x1,bottom,op('Messages')),
      point('COM1 ACTV / STBY · transfer',x1,top,x2,mid,cmd('swap:COM1')),point('COM1 Standby',x1,mid,x2,bottom,fig('4-6')),
      point('MIC / MON',x2,top,x3,bottom,fig('4-7')),point('COM2 ACTV / STBY · transfer',x3,top,x4,mid,cmd('swap:COM2')),
      point('COM2 Standby',x3,mid,x4,bottom,fig('4-8')),point('XPDR1 IDENT',x4,top,x5,mid,cmd('ident')),point('Transponder',x4,mid,x5,bottom,fig('4-59'))];
  }
  screen('4-3','Waypoint Info',[...strip('4-3',[4,18,42,57,80,96],2,11,20),backAt(8,22,19,29),
    ...rows(5,25,[['Info',45,53,op('Waypoint Info')],['Frequency',54,62,fig('4-3')],['Weather',64,72,op('Waypoint Info')],['Runway',74,82,op('Waypoint Info')]]),
    ...rows(28,91,[['Departure · 118.900',45,56,cmd('preset:COM1:118.900')],['Approach · 118.900',56,69,cmd('preset:COM1:118.900')],['ILS 36 · 110.90',69,81,cmd('preset:NAV1:110.90')]]),...navBar(4,95,88,98)],['Waypoint Info']);
  const panelDigits = (radio,xs,ys,hasDot=false) => {
    const layout=[['1','2','3'],['4','5','6'],['7','8','9'],['','0',hasDot?'.':'']];
    return layout.flatMap((row,j)=>row.flatMap((d,i)=>d && !(radio==='XPDR'&&['8','9'].includes(d))?[point(d,xs[i],ys[j],xs[i+1],ys[j+1],cmd('digit:'+radio+':'+d))]:[]));
  };
  const radioFigures={COM1:'4-6',COM2:'4-8',NAV1:'4-35',NAV2:'4-33',XPDR:'4-59'};
  for(const [id,radio] of [['4-6','COM1'],['4-8','COM2']]){
    const preset=(label,left,right,val)=>point(label,left,42,right,53,cmd('choose:'+radio+':'+val));
    screen(id,radio,[...strip(id,[4,18,42,57,80,96],2,11,20),backAt(7,21,21,29),
      point('Backspace',56,31,92,41,cmd('erase:'+radio)),preset('KOJC ATIS',8,34,'119.350'),preset('KOJC GROUND',35,62,'121.600'),preset('KOJC TOWER',64,91,'126.000'),
      ...panelDigits(radio,[7,23,38,53],[55,65,75,86,96],true),point('Find',57,54,73,65,radio==='COM1'?fig('4-11'):op('COM2')),
      point('Volume SQ',74,54,92,65,fig('4-25')),point('Transfer',58,75,92,85,cmd('apply:'+radio+':transfer')),point('Enter',58,86,92,95,cmd('apply:'+radio+':enter'))],[radio]);
    mask(id,'draft:'+radio,10,31,48,38);
  }
  function audioTabs(xs,top,bot){return cols(top,bot,[['COM',xs[0],xs[1],fig('4-7')],['NAV',xs[1],xs[2],fig('4-30')],['AUX',xs[2],xs[3],op('Audio')],['Intercom',xs[3],xs[4],op('Intercom')]]);}
  for(const [id,ys] of [['4-7',[31,41,44,53,62,71]],['4-10',[37,48,51,61,70,80]]]){
    const [y0,y1,c1top,c1bot,c2top,c2bot]=ys;
    screen(id,'Audio',[...strip(id,[4,18,42,57,80,96],2,id==='4-7'?11:13,id==='4-7'?20:24),backAt(7,y0-9,21,y0),
      ...audioTabs([9,29,48,67,88],y0,y1),point('COM1 · monitor',11,c1top,28,c1bot,cmd('monitor:COM1')),point('MIC · COM1',29,c1top,45,c1bot,cmd('mic:COM1')),
      point('COM2 · monitor',11,c2top,28,c2bot,cmd('monitor:COM2')),point('MIC · COM2',29,c2top,45,c2bot,cmd('mic:COM2')),
      point('COM1 · active/standby',64,c1top,91,c2top,fig('4-6')),point('COM2 · active/standby',64,c2top,91,c2bot+11,fig('4-8'))],id==='4-7'?['Audio','Radios','Pilot Audio','Copilot Audio']:[]);
  }
  screen('4-11','COM1',[backAt(),...rows(27,88,[['KOJC ATIS',23,41,cmd('find:COM1:119.350')],['KOJC Approach',43,60,cmd('find:COM1:118.900')],['KIXD Tower',62,79,cmd('find:COM1:133.000')]]),
    ...rows(6,25,[['Recent',21,35,op('COM1')],['Nearest',37,51,op('COM1')],['Destination',52,67,op('COM1')],['Flight Plan',67,81,op('COM1')]])]);
  screen('4-50','Radios',strip('4-50',[3,18,42,57,81,97],6,49,93));
  screen('4-30','Audio',[backAt(),...audioTabs([11,29,48,67,87],18,31),
    point('NAV1 audio',12,35,37,49,cmd('navmon:nav1')),point('NAV2 audio',12,63,37,76,cmd('navmon:nav2')),
    point('NAV1 ACTV · transfer',61,34,88,48,cmd('swap:NAV1')),point('NAV1 STBY',61,49,88,61,fig('4-35')),
    point('NAV2 ACTV · transfer',61,63,88,76,cmd('swap:NAV2')),point('NAV2 STBY',61,76,88,88,fig('4-33')),point('DME1A',12,91,88,97,fig('4-44'))]);
  for(const [id,key,x0,y0,x1,y1] of [['4-30','NAV1.active',63,39,88,45],['4-30','NAV1.standby',63,52,88,60],['4-30','NAV2.active',63,67,88,74],['4-30','NAV2.standby',63,79,88,86]])mask(id,key,x0,y0,x1,y1);
  screen('4-33','NAV2',[backAt(58,4,65,13),point('NAV2 STBY',29,69,40,82,fig('4-33')),point('NAV1 STBY',29,44,40,53,fig('4-35')),
    point('Backspace',80,16,96,27,cmd('erase:NAV2')),
    ...cols(29,43,[['MCI · 113.25',58,66,cmd('choose:NAV2:113.25')],['TOP · 117.80',66,75,cmd('choose:NAV2:117.80')],['BUM · 115.90',75,84,cmd('choose:NAV2:115.90')]]),
    ...panelDigits('NAV2',[58,65.1,72.3,80],[43,55,68,81,94]),point('Find',81,43,96,55,fig('4-34')),point('DME1B source',81,56,96,68,fig('4-44')),
    point('Transfer',81,69,96,82,cmd('apply:NAV2:transfer')),point('Enter',81,82,96,94,cmd('apply:NAV2:enter'))],['NAV2']);
  mask('4-33','draft:NAV2',59,17,77,24);
  screen('4-35','NAV1',[backAt(3,4,10,13),point('Backspace',23,16,39,28,cmd('erase:NAV1')),
    ...cols(30,43,[['MCI · 113.25',3,15,cmd('choose:NAV1:113.25')],['TOP · 117.80',15,27,cmd('choose:NAV1:117.80')],['ANX · 115.15',27,40,cmd('choose:NAV1:115.15')]]),
    ...panelDigits('NAV1',[3,10,17,23],[44,57,70,83,96]),point('Find',25,44,40,57,op('NAV1')),point('Transfer',25,70,40,84,cmd('apply:NAV1:transfer')),point('Enter',25,84,40,96,cmd('apply:NAV1:enter')),
    point('Create Preset',72,19,86,38,op('NAV1')),point('Presets',61,70,70,83,op('NAV1'))],['NAV1']);
  mask('4-35','draft:NAV1',4,17,23,26);
  screen('4-34','NAV2',[backAt(),...rows(31,87,[['EMP VORTAC · 112.80',22,36,cmd('find:NAV2:112.80')],['ANX VORTAC · 114.00',38,52,cmd('find:NAV2:114.00')],['MCI VORTAC · 113.25',54,68,cmd('find:NAV2:113.25')],['TBN VOR · 110.00',70,85,cmd('find:NAV2:110.00')]])]);
  for(const id of ['4-44','4-49'])screen(id,'ADF & DME',[backAt(),...audioTabs([11,29,48,67,87],15,28),...rows(12,89,[['DME1A mode',30,53,op('ADF & DME')],['DME1B mode',55,79,op('ADF & DME')]])],id==='4-44'?['ADF & DME']:[]);
  for(const id of ['4-59','4-60']){
    screen(id,'Transponder',[backAt(),point('Audio & Radios Menu',82,4,92,13,fig('4-52')),point('VFR',8,15,29,28,cmd('vfr')),point('Backspace',56,29,92,41,cmd('erase:XPDR')),
      ...panelDigits('XPDR',[7,22,38,53],[42,55,68,80,93]),point('XPDR Mode',74,42,92,54,fig('4-53')),point('IDENT',56,68,92,79,cmd('ident')),point('Enter',56,81,92,93,cmd('apply:XPDR:enter'))],id==='4-59'?['Transponder','XPDR']:[]);
    mask(id,'draft:XPDR',17,31,43,39);mask(id,'xpdrMode',78,46,91,53);
  }
  screen('4-52','Transponder',[backAt(35,4,47,13),point('Transponder VFR Preset',35,28,92,41,op('Transponder'))]);
  screen('4-53','Transponder',[backAt(),...rows(8,91,[['Auto',16,31,cmd('mode:Auto')],['TA Only',32,47,cmd('mode:TA Only')],['ALT',48,63,cmd('mode:ALT')],['On',65,80,cmd('mode:ON')],['Standby',81,96,cmd('mode:STBY')]])]);
  screen('5-3','SDU Apps',[backAt(7,2,21,11),...appTabs(7,26,[15,26,38,50,62]),
    ...appGrid([27,48,70,92],[14,29,43,58,74],fmsGrid),...navBar(4,96,87,98)],['SDU Apps']);
  screen('5-71','Direct-To',[backAt(),point('Map',62,4,77,14,'app:Map'),point('Direct To waypoint',12,20,72,35,cmd('keyboard:direct')),
    point('Course',12,43,48,58,op('Direct-To')),point('Insert Before',52,43,87,58,op('Direct-To')),point('Load',52,60,87,74,cmd('fms:direct'))],['Direct-To','Direct To']);
  mask('5-71','selected',13,21,58,28);mask('5-71','selectedType',13,28,60,34);mask('5-71','selectedType',11,35,61,42);
  mask('5-71','selectedBRG',72,22,90,29);mask('5-71','selectedDIS',72,29,90,35);
  mask('5-71','selectedDTK',14,49,47,56);
  screen('5-77','Flight Plan',[point('Apps',20,2,34,16,fig('5-3')),point('Flight Plan',17,20,37,40,fig('5-98')),
    point('Active Flight Plan selector',3,43,35,51,fig('5-95')),point('Active Flight Plan',60,61,95,68,fig('5-98')),
    ...rows(60,95,[['Standby Flight Plan 1',68,75,op('Flight Plan')],['Standby Flight Plan 2',75,81,op('Flight Plan')],['Standby Flight Plan 3',81,88,op('Flight Plan')],['Flight Log',89,97,op('Flight Plan')]])]);
  screen('5-95','Flight Plan',[point('Active Flight Plan',51,33,94,45,fig('5-98')),...rows(51,94,[['Standby Flight Plan 1',46,58,op('Flight Plan')],['Standby Flight Plan 2',59,70,op('Flight Plan')],['Standby Flight Plan 3',71,82,op('Flight Plan')],['Flight Log',83,94,op('Flight Plan')]])]);
  const legs=[];
  for(const x of [2.5,52]){
    legs.push(point('Active Flight Plan',x,3,x+30,15,fig('5-77')),point('Map',x+30,3,x+36,15,'app:Map'),point('Flight Plan Menu',x+36,3,x+45,15,fig('5-139')));
    for(const [i,y] of [[0,22],[1,34],[2,59],[3,73],[4,86]]){
      legs.push(point('Waypoint · '+(i+1),x,y,x+20,y+10,cmd('leg:'+i)),point('Waypoint data · '+(i+1),x+21,y,x+44,Math.min(98,y+10),op('Flight Plan')));
      mask('5-98','leg:'+i,x+1,y+1,x+18,y+8);
    }
    legs.push(point('Enroute Airway',x,46,x+21,57,op('Airway Entry')));
    mask('5-98','route',x+1,16,x+19,21);
  }
  screen('5-98','Flight Plan',legs,['Flight Plan']);
  const options=[
    ['Direct To',fig('5-71'),'Delete',cmd('fms:remove')],['Activate Leg',cmd('fms:activateLeg'),'Insert Before',cmd('keyboard:before')],
    ['Along Track',cmd('offset:open'),'Insert After',cmd('keyboard:after')],['Hold',fig('5-118'),'Load Airway',op('Airway Entry')],
    ['Parallel Offset',cmd('parallel:open'),'Heading Leg',cmd('guide:5-112')],['Create Fix',fig('5-69'),'Create User',fig('5-60')],['Fly Over',cmd('fms:flyOver'),'Info',fig('4-3')]];
  screen('5-93','Flight Plan',options.flatMap(([a,aa,b,bb],i)=>[point(a,12,9+i*12.2,49,20+i*12.2,aa),point(b,51,9+i*12.2,88,20+i*12.2,bb)]));
  mask('5-93','flyOverState',13,85,48,92);
  screen('5-106','Flight Plan',[point('Fly Over · selecionado',12,43,19,50,cmd('fms:flyOver')),point('Fly Over · selecionado',44,91,51,98,cmd('fms:flyOver'))]);
  // Native inset occupies the center of Fig. 5-114; the complete extract also shows before and after.
  function inset(id,rect,target,label,x0,y0,x1,y1,action){
    const x=n=>rect[0]+(rect[2]-rect[0])*n/100,y=n=>rect[1]+(rect[3]-rect[1])*n/100;
    if(target==='mask')mask(id,label,x(x0),y(y0),x(x1),y(y1));
    else screens[id].controls.push(point(label,x(x0),y(y0),x(x1),y(y1),action));
  }
  const offsetFace=[34.4,35.4,52.1,75.2];
  screen('5-114','Flight Plan',[]);screens['5-114'].face=offsetFace.map(n=>n/100);
  const offsetKey=(...args)=>inset('5-114',offsetFace,'button',...args);
  offsetKey('Back',4,2,21,13,back);offsetKey('Backspace',60,16,96,30,cmd('offset:erase'));
  offsetKey('Before (−)',60,34,78,50,cmd('offset:before'));offsetKey('After (+)',79,34,96,50,cmd('offset:after'));offsetKey('Enter',59,79,96,92,cmd('offset:enter'));
  for(const [i,d] of [...'123456789'].entries()){
    const x=4+(i%3)*17,y=32+Math.floor(i/3)*16;
    offsetKey(d,x,y,x+16,y+15,cmd('offset:'+d));
  }
  offsetKey('0',21,79,38,94,cmd('offset:0'));
  inset('5-114',offsetFace,'mask','offsetValue',7,16,55,29);
  inset('5-114',offsetFace,'mask','offsetRef',5,28,56,32);
  const parallelFace=[30.9,41.8,55.3,89];
  screen('5-115','Flight Plan',[]);screens['5-115'].face=parallelFace.map(n=>n/100);
  function parallelKey(label,x0,y0,x1,y1,action){inset('5-115',parallelFace,'button',label,x0,y0,x1,y1,cmd('parallel:'+action));}
  parallelKey('Back',5,1,18,8,'back');parallelKey('Distance',5,49,36,61,'distance');parallelKey('Direction',36,49,65,61,'side');
  parallelKey('Intercept Angle',65,49,89,61,'angle');parallelKey('Start At',29,62,70,74,'start');parallelKey('End Offset Before',7,75,86,85,'end');
  parallelKey('Cancel Offset',5,88,49,98,'cancel');parallelKey('Load',53,88,88,98,'load');
  for(const [key,x0,y0,x1,y1] of [['distance',6,54,32,60],['side',39,54,61,60],['angle',68,54,86,60],['start',31,65,69,72],['end',52,76,85,83]])
    inset('5-115',parallelFace,'mask','parallel:'+key,x0,y0,x1,y1);
  screen('5-118','Flight Plan',[point('Hold waypoint',5,43,33,53,op('Flight Plan')),point('Edit Hold',60,62,76,72,op('Flight Plan')),point('Delete Hold',76,62,92,72,op('Flight Plan')),point('Hold',59,73,93,83,op('Flight Plan'))]);
  screen('5-139','Flight Plan',[point('Active Flight Plan Menu',35,5,40,15,fig('5-139')),point('Store',41,61,63,78,op('Flight Plan')),point('Cancel',67,81,77,94,back),point('Rename',77,81,86,94,op('Flight Plan')),point('OK',86,81,97,94,op('Flight Plan'))]);
  const keys=[];
  for(const [letters,left,right,top,bottom] of [['1234567890',6,93,31,41],['QWERTYUIOP',6,93,44,57],['ASDFGHJKL',10,89,58,70],['ZXCVBNM',6,67,71,83]]){
    const w=(right-left)/letters.length;
    [...letters].forEach((char,i)=>keys.push(point(char,left+i*w,top,left+(i+1)*w,bottom,cmd('entry:'+char))));
  }
  screen('5-82','Flight Plan',[backAt(),...keys,point('Find',6,16,21,28,cmd('listWpts')),point('Backspace',69,16,93,29,cmd('entry:erase')),point('Enter',70,85,93,96,cmd('entry:enter'))]);
  mask('5-82','entry',24,14,66,22);mask('5-82','entryHint',23,23,66,30);
  screen('5-80','Flight Plan',[point('Modified Flight Plan',23,24,44,33,op('Flight Plan')),...[0,1].flatMap(i=>{
    const span=i?[58,71,84,97]:[24,34,44,54];return cols(i?83:87,i?94:96,[['Delete MOD',span[0],span[1],cmd('fms:discard')],['Undo Last Edit',span[1],span[2],cmd('fms:undo')],['Execute MOD',span[2],span[3],cmd('fms:execute')]]);})]);
  mask('5-80','modSummary',24,34,52,40);mask('5-80','modTarget',60,47,71,55);
  screen('5-144','Procedures',[point('PROC',2,4,16,25,fig('5-154')),
    ...rows(20,57,[['Departure',16,31,cmd('proc:Departure')],['Arrival',34,50,cmd('proc:Arrival')],['Approach',51,66,cmd('proc:Approach')]]),
    point('Departure runway',74,23,95,35,fig('5-149')),point('Procedure',74,37,95,51,cmd('proc:Departure')),point('Load departure',74,68,95,79,cmd('fms:loadProcedure'))]);
  screen('5-154','Procedures',[backAt(36,3,48,16),...rows(36,94,[['Departure',18,30,cmd('proc:Departure')],['Arrival',33,46,cmd('proc:Arrival')],['Approach',48,61,cmd('proc:Approach')]]),
    point('Direct to IAF',36,68,54,82,cmd('fms:activateApproach')),point('Vectors to Final',56,68,74,82,cmd('fms:vectors'))],['Procedures','PROC']);
  for(const [t,y] of [['Departure',23],['Arrival',38],['Approach',53]])mask('5-154','loaded:'+t,37,y,94,y+6);
  screen('5-145','Departure',[backAt(4,2,12,13),point('Runway',20,17,47,31,fig('5-149')),point('Procedure',20,34,47,47,cmd('variant')),point('Transition',20,50,47,64,cmd('transition')),point('Clear Selections',4,68,18,81,cmd('clearProc')),point('Load',20,68,47,81,cmd('fms:loadProcedure')),
    ...rows(57,95,[['Runway filter',31,49,fig('5-149')],['Procedure 1',55,70,cmd('variant:0')],['Procedure 2',73,86,cmd('variant:1')]])],['Departure','Arrival']);
  mask('5-145','procType',15,6,32,12);mask('5-145','procAirport',5,18,18,30);mask('5-145','procRunway',23,24,45,30);mask('5-145','procName',21,38,46,45);mask('5-145','procTransition',21,55,46,61);mask('5-145','procOpt:0',58,59,94,66);mask('5-145','procOpt:1',58,75,94,83);mask('5-145','procRunway',58,36,94,45);
  screen('5-149','Departure',[point('Runway 1',36,34,64,48,cmd('runway:0')),point('Runway 2',36,48,64,62,cmd('runway:1')),point('Cancel',69,40,79,52,back),point('OK',85,40,95,52,cmd('runwayDone'))]);
  mask('5-149','runOpt:0',36,35,47,46);mask('5-149','runOpt:1',36,49,47,59);
  screen('5-150','Approach',[backAt(),...rows(10,90,[['Approach 1',21,38,cmd('appVariant:0')],['Approach 2',40,56,cmd('appVariant:1')],['Approach 3',59,76,cmd('appVariant:2')]])],['Approach']);
  for(const [i,y] of [[0,26],[1,44],[2,64]])mask('5-150','appOpt:'+i,12,y,87,y+8);
  screen('5-151','Approach',[backAt(),point('Approach',37,21,91,36,fig('5-150')),point('Airport',8,20,34,36,op('Approach')),point('Minimums',8,59,35,75,fig('5-153')),point('Load Approach',38,79,91,94,cmd('fms:loadApproach'))]);
  mask('5-151','approachDraft',38,26,89,33);mask('5-151','procAirport',9,22,32,31);
  screen('5-153','Approach',[backAt(2,25,10,36),point('Minimums keypad',4,48,22,96,op('Approach')),point('Load Approach',75,80,96,95,cmd('fms:loadApproach'))]);
  screen('5-55','Nearest',[point('Type',3,15,13,26,fig('5-54')),point('Present Position',13,15,23,26,op('Nearest')),point('Nearest results',3,34,15,86,op('Nearest')),point('Nearest Map',51,4,98,89,'app:Map')],['Nearest']);
  screen('5-54','Nearest',[...rows(66,96,[['Airport',10,17,op('Nearest')],['Intersection',18,25,op('Nearest')],['VOR',26,33,op('Nearest')],['NDB',33,41,op('Nearest')],['Airspace',42,49,op('Nearest')],['User Waypoint',50,57,op('Nearest')]])]);
  screen('5-60','User Waypoints',[...cols(17,35,[['User Waypoint',3,22,op('User Waypoints')],['User Waypoint',28,47,op('User Waypoints')],['User Waypoint',53,72,op('User Waypoints')],['User Waypoint',78,98,op('User Waypoints')]]),...cols(77,93,[['Create',12,22,op('User Waypoints')],['Create',88,98,op('User Waypoints')]])],['User Waypoints']);
  screen('5-69','Fix List',[point('Create Fix',16,20,30,35,op('Fix List')),point('Fix options',15,52,38,67,op('Fix List')),point('Fix Map',58,10,98,94,'app:Map')],['Fix List']);
  const perfSelectors=[['Active Weight & Fuel','5-169'],['Active Takeoff PERF','5-174'],['Active PERF VNAV','5-184'],['Active Landing PERF','5-198'],['PERF Compare','5-211']];
  const picker=(x0,x1,y0,dy)=>rows(x0,x1,perfSelectors.map(([label,id],i)=>[label,y0+i*dy,y0+(i+1)*dy,fig(id)]));
  screen('5-168','Weight & Fuel',[point('Active Weight & Fuel',20,3,52,15,fig('5-169')),...picker(61,96,31,12)]);
  screen('5-169','Weight & Fuel',[point('Plan selection',6,4,64,14,fig('5-168')),
    point('Crew and Stores',6,17,47,32,op('Weight & Fuel')),point('Basic Operating Weight',51,17,92,32,cmd('perfKey:operatingOverride')),
    point('Passengers / Weight Each',6,34,47,49,op('Weight & Fuel')),point('Cargo',51,34,92,49,op('Weight & Fuel')),point('Zero Fuel Weight',6,53,47,67,op('Weight & Fuel')),
    point('Fuel on Board',6,69,47,84,op('Weight & Fuel')),point('Fuel Reset',51,69,92,84,op('Weight & Fuel')),point('Taxi Fuel',6,87,47,96,op('Weight & Fuel'))],['Weight & Fuel','PERF']);
  for(const [key,x,y] of [['crew',15,24],['operating',62,24],['cargo',63,42],['zeroFuel',15,60],['fuel',15,76]])mask('5-169','weight:'+key,x,y,x+21,y+5);
  screen('5-170','Weight & Fuel',[backAt(63,15,71,24),point('Backspace',82,28,96,39,cmd('perfDigit:erase')),...panelDigits('PERF',[63,69,75,81],[40,53,66,79,91]),
    point('Revert',83,66,96,79,cmd('perfDigit:revert')),point('Enter',83,80,96,92,cmd('perfDigit:enter'))]);
  mask('5-170','perfValue',63,29,82,39);
  for(const [id,module,y0,dy] of [['5-174','Takeoff Assistant',34,8],['5-179','Takeoff Assistant',30,13],['5-198','Landing PERF',25,5.6]]){
    const left=id==='5-198'?4:id==='5-174'?3:20;
    const right=id==='5-198'?48:id==='5-174'?47:57;
    screen(id,module,[...picker(id==='5-198'?54:id==='5-174'?53:61,96,y0,dy),point('PERF menu',left, id==='5-174'?17:5,right,id==='5-174'?24:14,fig('5-168')),
      point('Runway',left,id==='5-174'?24:20,right,id==='5-174'?31:34,id==='5-198'?op('Landing PERF'):fig('5-175')),point('Conditions',left,id==='5-174'?31:34,right,id==='5-174'?38:44,op(module)),
      point('Data',left,id==='5-174'?38:45,right,id==='5-174'?46:57,id==='5-198'?op(module):fig('5-179'))],id==='5-174'?['Takeoff Assistant']:id==='5-198'?['Landing PERF']:[]);
  }
  screen('5-175','Takeoff Assistant',[backAt(10,27,27,38),...rows(11,90,[['Runway 01',56,68,op('Takeoff Assistant')],['Runway 04',68,80,op('Takeoff Assistant')],['Runway 19',80,92,op('Takeoff Assistant')]])]);
  screen('5-184','PERF VNAV',[...picker(54,96,34,12),...rows(3,12,[['Targets & Progress',36,46,fig('5-184')],['Climb',46,56,fig('5-186')],['Cruise',56,66,fig('5-187')],['Descent',66,76,fig('5-190')],['Winds & Temps',76,86,fig('5-191')]]),point('Active PERF VNAV',3,25,39,34,fig('5-168'))],['PERF VNAV']);
  const perfTabs=[['Targets & Progress','5-184'],['Climb','5-186'],['Cruise','5-187'],['Descent','5-190'],['Winds & Temps','5-191']];
  for(const [id,title] of [['5-186','Climb'],['5-187','Cruise'],['5-190','Descent'],['5-191','Winds & Temps']]){
    const offset=id==='5-190'||id==='5-191'?-2:0;
    screen(id,'PERF VNAV',[...rows(5,23,perfTabs.map(([name,f],i)=>[name,19+offset+i*12,31+offset+i*12,fig(f)])),point('Active PERF VNAV',6,4,62,14,fig('5-168')),
      point(title+' schedule',27,19,91,34,op('PERF VNAV')),point(title==='Cruise'?'Cruise Altitude':title==='Climb'?'Transition Altitude':title==='Descent'?'Transition Level':'Wind',27,35,91,52,title==='Cruise'?cmd('perfKey:cruiseAlt'):op('PERF VNAV')),
      point(title==='Cruise'?'Altitude Survey':title==='Winds & Temps'?'Waypoint Winds & Temps Aloft':'Terminal Area Speed Target',27,53,91,73,title==='Cruise'?fig('5-189'):op('PERF VNAV'))]);
  }
  mask('5-187','cruiseAlt',45,45,76,51);
  screen('5-188','PERF VNAV',[backAt(8,26,22,36),point('Backspace',57,37,91,49,cmd('perfDigit:erase')),...panelDigits('PERF',[7,23,38,54],[50,61,72,84,96]),
    point('MSL',57,49,74,61,cmd('altUnit:MSL')),point('Flight Level',75,49,92,61,cmd('altUnit:FL')),point('Delete Altitude',57,74,92,84,cmd('perfDigit:clear')),point('Enter',57,85,92,95,cmd('perfDigit:enter'))]);
  mask('5-188','perfValue',15,39,44,46);
  screen('5-189','PERF VNAV',[backAt(8,23,22,32),point('Altitude Separation',11,34,89,44,op('PERF VNAV')),point('Cruise Altitude options',11,54,31,94,cmd('perfKey:cruiseAlt'))]);
  screen('5-204','Active Performance Plan',[backAt(2,1,9,9)],['Active Performance Plan']);
  screens['5-204'].owner='MFD';
  screen('5-211','PERF Comparison',[],['PERF Comparison','PERF Compare']);
  for(const [id,headerHeight] of [['5-185',13],['5-197',8]]){
    screen(id,'Standby PERF VNAV',[backAt(2,2,16,headerHeight),point('Plan',65,2,82,headerHeight,cmd('standbyPerfPlan'))]);
  }
  const initTabs=(left,right,ys)=>rows(left,right,[['Setup',ys[0],ys[1],fig('1-58')],['Weight & Fuel',ys[1],ys[2],fig('5-167')],['Takeoff',ys[2],ys[3],fig('5-173')],['Emergency Return',ys[3],ys[4],fig('5-182')]]);
  screen('1-58','Initialization',[...initTabs(5,23,[16,29,42,55,68]),point('Import FPL',27,41,57,57,op('Initialization')),point('Origin',61,41,91,57,op('Initialization')),point('Destination',27,60,57,76,op('Initialization')),point('Cruise Altitude',27,78,91,94,cmd('perfKey:cruiseAlt')),point('Bypass INIT',6,85,22,96,fig('1-60'))],['Initialization']);
  screen('1-60','Initialization',[point('Cancel',8,73,34,93,fig('1-58')),point('OK',66,73,93,93,op('Initialization'))]);
  screen('5-167','Initialization',[...initTabs(36,48,[18,29,42,55,68]),point('Weight & Fuel',51,18,95,90,fig('5-169')),point('Bypass INIT',36,84,48,95,fig('1-60'))]);
  screen('5-173','Takeoff Assistant',[...initTabs(6,23,[35,43,54,65,76]),point('Runway',26,45,58,60,fig('5-175')),point('Declared distance',26,61,91,75,op('Takeoff Assistant')),point('Required distance',26,76,91,86,op('Takeoff Assistant')),point('Bypass INIT',6,88,22,96,fig('1-60'))]);
  screen('5-182','Emergency Return',[...initTabs(6,23,[21,25,30,35,39]),point('Sync from Takeoff',63,19,91,27,op('Emergency Return')),point('Approach',27,27,91,35,op('Emergency Return')),point('Runway',27,36,91,42,op('Emergency Return')),point('Accept INIT',6,44,23,50,op('Initialization'))],['Emergency Return']);
  screen('1-41','Timers & Messages',[backAt(),point('Create Timer',7,20,48,34,op('Timers & Messages')),point('Create Message',49,20,89,34,fig('1-45')),
    ...cols(65,79,[['Reset',7,35,cmd('timer:reset')],['Start / Stop',37,63,cmd('timer:toggle')],['Edit',66,93,fig('1-42')]])],['Timers & Messages','Timers & Events']);
  mask('1-41','timer',7,54,39,61);mask('1-41','timerButton',39,69,61,75);
  screen('1-42','Timers & Messages',[backAt(),point('Function',8,30,49,55,op('Timers & Messages')),point('Time',51,30,91,55,op('Timers & Messages')),point('Save & Start',8,69,91,89,cmd('timer:start'))]);
  screen('1-45','Timers & Messages',[backAt(),point('Type',9,16,49,31,op('Timers & Messages')),point('Profile',51,16,91,31,op('Timers & Messages')),point('Time Interval',36,33,63,48,op('Timers & Messages')),point('Message',9,50,91,65,op('Timers & Messages')),point('Save & Start',52,66,90,80,op('Timers & Messages'))]);
  screen('1-40','Messages',[backAt(),...rows(6,25,[['System',15,28,op('Messages')],['Phone',41,53,fig('8-40')],['Connext',55,66,connect],['SMS Text',68,79,fig('8-54')]])],['Messages']);
  screen('1-46','System Setup',[...cols(15,28,[['System',3,11,fig('1-46')],['Units',11,19,fig('1-48')],['MFD Data Fields',20,28,op('System Setup')]]),point('UTC',3,35,20,49,cmd('setting:format:UTC')),point('UTC Offset',21,35,39,49,op('System Setup')),point('Keyboard Layout',3,78,20,96,op('System Setup')),point('CCD Remote Keyboard',21,78,40,96,op('System Setup'))],['System Setup']);
  screen('1-48','System Setup',[...cols(14,26,[['System',7,25,fig('1-46')],['Units',27,45,fig('1-48')],['MFD Data Fields',47,65,op('System Setup')]]),point('Magnetic (°)',10,34,37,46,cmd('setting:angle:Magnetic')),point('True (°T)',38,34,62,46,cmd('setting:angle:True')),point('Position Format',10,56,49,72,op('System Setup')),point('Distance / Speed',9,74,87,82,op('System Setup'))]);
  screen('1-49','Brightness',[...cols(26,40,[['Auto',7,34,cmd('setting:lightMode:Auto')],['Day',35,62,cmd('setting:lightMode:Day')],['Night',63,91,cmd('setting:lightMode:Night')]]),point('Day/Night threshold −',7,45,20,63,cmd('threshold:-5')),point('Day/Night threshold +',79,45,92,63,cmd('threshold:5')),...cols(80,94,[['Auto',7,49,cmd('setting:outline:Auto')],['On',50,92,cmd('setting:outline:On')]])],['Brightness']);
  mask('1-49','lightMode',36,20,63,25);mask('1-49','threshold',26,45,79,50);
  screen('1-50','Trip Statistics',[...rows(4,23,[['Time',17,29,op('Trip Statistics')],['Log',30,42,op('Trip Statistics')],['Engine Data',43,55,op('Trip Statistics')],['Trip Stats',56,69,op('Trip Statistics')],['OOOI',70,82,op('Trip Statistics')],['Fuel',83,96,op('Trip Statistics')]])],['Trip Statistics']);
  screen('1-54','Crew Profiles',[point('Crew Profiles Menu',35,4,41,11,op('Crew Profiles')),point('Add Profile',69,24,95,40,op('Crew Profiles')),point('Import Profiles',69,44,95,57,op('Crew Profiles')),point('Export Profiles',69,60,95,73,op('Crew Profiles'))],['Crew Profiles']);
  screen('1-57','Avionics Info',[point('LRU Info',2,15,10,30,op('Avionics Info')),point('Airframe',2,31,10,44,op('Avionics Info')),backAt(57,4,66,15)],['Avionics Info']);
  
  for(const id of ['8-39','8-50'])screen(id,'Contacts',[point('Stored Contacts',5,4,66,14,op('Contacts')),point('Search',14,16,46,27,op('Contacts')),point('Add Contact',77,16,95,28,cmd('newContact')),
    ...[0,1,2,3].map((i)=>point('Contact '+(i+1),5,36+i*16,92,48+i*16,cmd('contact:'+i)))],id==='8-39'?['Contacts']:[]);
  screen('8-33','Contacts',[backAt(),point('First Name',11,20,88,32,cmd('contactField:first')),point('Last Name',11,34,88,46,cmd('contactField:last')),point('+ Phone',11,48,48,60,fig('8-34')),point('+ Email',51,48,88,60,fig('8-36')),point('Favorite',11,81,36,94,cmd('favorite')),point('Save',38,81,88,94,cmd('saveContact'))]);
  for(const [key,x,y,r,b] of [['first',12,23,86,31],['last',12,36,86,44],['phone',12,50,47,58],['email',51,50,88,58]])mask('8-33','contact:'+key,x,y,r,b);
  screen('8-34','Contacts',[backAt(),...rows(11,88,['Mobile','Work','Home','Other'].map((n,i)=>[n,21+i*13.5,32+i*13.5,cmd('contactType:'+n)]))]);
  screen('8-36','Contacts',[backAt(),...rows(11,88,['Work','Home','Other'].map((n,i)=>[n,21+i*13.5,32+i*13.5,cmd('contactEmail:'+n)]))]);
  const contactKeys=[];
  for(const [chars,x0,x1,y0,y1] of [['1234567890',5,93,34,42],['qwertyuiop',5,93,44,56],['asdfghjkl@',5,93,57,69],['zxcvbnm.',13,85,70,82]]){
    const w=(x1-x0)/chars.length;
    [...chars].forEach((k,i)=>contactKeys.push(point(k,x0+i*w,y0,x0+(i+1)*w,y1,cmd('contactKey:'+k))));
  }
  screen('8-37','Contacts',[backAt(7,8,22,17),...contactKeys,point('Backspace',69,19,93,31,cmd('contactKey:erase')),point('Enter',69,84,93,95,cmd('contactKey:enter'))]);
  mask('8-37','contactField',35,9,62,16);mask('8-37','text',10,20,67,30);
  screen('8-35','Contacts',[backAt(7,15,21,24),...panelDigits('TEL',[7,22,38,54],[41,54,67,80,93]),point('Backspace',57,27,92,40,cmd('contactKey:erase')),point('−',57,53,70,66,cmd('contactKey:-')),point('Enter',57,80,92,93,cmd('contactKey:enter'))]);
  mask('8-35','text',7,28,56,39);
  screen('8-40','Phone',[backAt(),...rows(8,26,[['System',17,30,fig('1-40')],['Phone',31,43,op('Phone')],['Connext',44,56,connect],['SMS Text',57,69,fig('8-54')]]),point('Satellite Phone',32,71,58,87,fig('8-48')),point('Bluetooth Phone',61,71,87,87,op('Phone'))],['Phone']);
  screen('8-43','Connection Settings',[backAt(),...rows(7,26,[['Bluetooth',20,32,op('Connectivity')],['WiFi',33,45,op('Connection Settings')],['LTE',46,57,op('Connection Settings')],['SATCOM',58,70,op('Connection Settings')],['SiriusXM',71,83,op('SXM Radio')]]),point('Iridium 1 Transceiver',29,22,88,53,op('Connection Settings')),point('Iridium 2 Transceiver',29,56,88,84,op('Connection Settings'))],['Connection Settings']);
  screen('8-48','Phone',[backAt(7,15,23,25),point('Phone number / keypad',6,27,54,92,op('Phone')),point('Contacts',57,40,91,55,fig('8-39')),point('Enter',57,78,91,92,op('Phone'))]);
  screen('8-54','Messages',[point('Create New Message',7,83,92,96,cmd('sms:new'))],['SMS Text','Text Messaging']);
  const smsKeys=[];
  for(const [chars,x0,x1,y0,y1] of [['1234567890',6,94,42,51],['QWERTYUIOP',6,94,52,63],['ASDFGHJKL',10,90,63,74],['ZXCVBNM',19,80,74,84]]){
    const w=(x1-x0)/chars.length;[...chars].forEach((ch,i)=>smsKeys.push(point(ch,x0+i*w,y0,x0+(i+1)*w,y1,cmd('sms:'+ch))));
  }
  screen('8-55','Messages',[backAt(),...smsKeys,...cols(29,41,[['OK thanks',6,23,cmd('sms:OK thanks')],['Call you soon',23,39,cmd('sms:Call you soon')],['Running late',40,56,cmd('sms:Running late')],['Backspace',77,94,cmd('sms:erase')]]),point('Space',23,84,49,95,cmd('sms:space')),point('Send · exercício local',69,84,94,95,cmd('sms:send'))]);
  mask('8-55','sms',6,16,92,26);mask('8-55','smsLabel',28,7,77,14);mask('8-54','smsLast',9,44,89,58);
  screen('8-58','ACARS',[point('ACARS Menu',82,4,94,14,fig('8-59')),point('Create New',5,86,94,97,fig('8-64'))],['ACARS']);
  screen('8-59','ACARS',[backAt(32,5,44,16),...rows(31,88,[['Sort Messages By',17,31,op('ACARS')],['Outbox Queue',32,45,op('ACARS')],['Mark All Read',46,59,op('ACARS')],['Diagnostics',72,86,op('ACARS')],['Connection Settings',87,94,fig('8-61')]])]);
  screen('8-61','Connection Settings',[backAt(),point('SiriusXM',7,20,26,32,op('SXM Radio')),point('ACARS',7,33,26,45,fig('8-58')),point('ACARS VHF',30,34,88,52,op('ACARS'))]);
  screen('8-64','ACARS',[backAt(),...appGrid([11,50,89],[19,32,46,59,72],[[['D-ATIS',op('ACARS')],['Weather & NOTAMs',op('ACARS')]],
    [['PDC / DCL',op('ACARS')],['Free Text',op('ACARS')]],[['NAT Message',op('ACARS')],['Oceanic',op('ACARS')]],[['Flight Plan Request',op('ACARS')],['AOC Reports',op('ACARS')]]])]);
  screen('8-111','SXM Radio',[],['SXM Radio']);
  screen('8-110','Subscriptions',[point('SiriusXM',7,15,26,27,fig('8-110'))],['Subscriptions','Subscription Services']);
  screens['8-110'].face=[.043,.024,.955,.974];
  for(const id of ['8-39','8-50']){
    const positions=id==='8-39'?[39,55,71,89]:[39,52,65,79];
    positions.forEach((y,i)=>mask(id,'contactRow:'+i,6,y,88,y+7));
  }
  screen('4-25','Audio',[...strip('4-25',[4,18,42,57,80,96],2,13,25),backAt(7,26,20,36),
    ...audioTabs([9,29,48,67,88],37,48),point('Audio & Radios Menu',80,26,91,35,fig('4-23')),
    point('COM1 · monitor',11,52,27,62,cmd('monitor:COM1')),point('MIC · COM1',29,52,43,62,cmd('mic:COM1')),point('SQ · COM1',45,52,60,62,cmd('squelch:COM1')),
    point('COM2 · monitor',11,76,27,85,cmd('monitor:COM2')),point('MIC · COM2',29,76,43,85,cmd('mic:COM2')),point('SQ · COM2',45,76,60,85,cmd('squelch:COM2')),
    point('COM1 standby',64,63,90,72,fig('4-6')),point('COM2 standby',64,87,90,96,fig('4-8'))]);
  for(const [id,y0,y1] of [['4-25',65,72],['4-25',89,96],['4-7',53,60],['4-7',75,82],['4-10',65,72],['4-10',88,95]]){
    for(let i=0;i<11;i++)screens[id].controls.push(point('Volume '+i*10+'%',13+i*4.2,y0,13+(i+1)*4.2,y1,cmd('volume:'+i*10)));
    mask(id,'volume',29,y0-3,47,y0+1);
  }
  for(const [id,y1,y2] of [['4-25',55,79],['4-7',47,68],['4-10',55,78]]){
    for(const [radio,y] of [['COM1',y1],['COM2',y2]]){
      if(id!=='4-25')screens[id].controls.push(point('SQ · '+radio,45,y-3,59,y+5,cmd('squelch:'+radio)));
      mask(id,'sq:'+radio,47,y-1,58,y+4);
    }
  }
  screen('4-23','Audio',[backAt(61,2,69,11),point('COM Channel Spacing',61,42,96,55,cmd('spacing'))]);
  mask('4-23','spacing',69,47,88,52);
  mask('1-58','origin',63,50,90,56);mask('1-58','destination',28,67,56,74);mask('1-58','cruiseAlt',28,85,91,91);
  const cleanApps=(grid,ys,tabs,bar)=>[backAt(3,1,17,10),...appTabs(3,24,tabs),...appGrid([25,48,71,95],ys,grid),...(bar?navBar(0,100,89,100):[])];
  screen('U58-1','SDU Apps',cleanApps(fmsGrid,[13,28,43,58,74],[14,26,38,50,62],true),['SDU Apps']);
  screen('U60-1','SDU Apps',cleanApps([[['CPDLC',op('CPDLC')],['ACARS',fig('8-58')],['Phone',fig('8-40')]],
    [['POS Reports',op('Position Reports')],['Contacts',fig('8-39')],['SXM Radio',op('SXM Radio')]],[['Connections',fig('8-43')],['Pair Device',op('Connectivity')]]],
    [14,30,47,64],[15,28,42,55,69],false));
  screen('U61-1','SDU Apps',cleanApps([[['Tests',op('System Tests')],['Maintenance',cmd('maintenance')],['Summary',op('Aircraft Systems')]]],[13,29],[14,26,38,50,62],true));
  screen('U62-1','SDU Apps',cleanApps(settingsGrid,[13,28,43,58,74],[14,26,38,50,62],true));
  // The revised 5-71 export includes all four illustrated calling paths and the native SDU at bottom center.
  const packed=(val,a,b,c,d)=>c+(val-a)*(d-c)/(b-a);
  function relocate(id,oldBox,newBox){
    const move=([label,x0,y0,x1,y1,...tail])=>[label,packed(x0,oldBox[0],oldBox[2],newBox[0],newBox[2]),packed(y0,oldBox[1],oldBox[3],newBox[1],newBox[3]),packed(x1,oldBox[0],oldBox[2],newBox[0],newBox[2]),packed(y1,oldBox[1],oldBox[3],newBox[1],newBox[3]),...tail];
    screens[id].controls=screens[id].controls.map(move);masks[id]=(masks[id]||[]).map(move);screens[id].face=newBox;
  }
  relocate('5-71',[.05,.03,.95,.97],[.36,.657,.696,.991]);
  const faces={'U58-1':[0,0,1,1],'U60-1':[0,0,1,1],'U61-1':[0,0,1,1],'U62-1':[0,0,1,1],
    '5-3':[.046,.023,.958,.976],'1-38':[.045,.025,.958,.977],'4-6':[.035,.014,.965,.981],'4-8':[.035,.014,.965,.981],
    '4-7':[.035,.014,.965,.981],'4-59':[.044,.024,.956,.975],'4-60':[.044,.024,.956,.975],
    '4-53':[.05,.023,.947,.975],'4-11':[.043,.023,.963,.975],'4-34':[.045,.023,.958,.975],
    '4-35':[.021,.028,.405,.964],'4-33':[.57,.029,.976,.969],'5-82':[.048,.026,.953,.974],
    '5-98':[.023,.027,.48,.974],'5-93':[.062,.022,.94,.975],'5-154':[.338,.032,.958,.979],
    '5-145':[.032,.033,.487,.977],'5-150':[.059,.04,.936,.965],'5-151':[.045,.042,.945,.973],
    '5-169':[.05,.031,.95,.977],'5-186':[.05,.036,.948,.977],'5-187':[.05,.036,.948,.977],
    '5-190':[.05,.036,.948,.977],'5-191':[.05,.036,.948,.977],'1-58':[.04,.02,.96,.978],
    '8-54':[.044,.024,.954,.972],'8-55':[.044,.025,.954,.972],'8-32':[.045,.025,.955,.974],
    '4-66':[.046,.027,.952,.973],'8-43':[.046,.024,.952,.974],'8-39':[.043,.024,.954,.972],
    '1-41':[.044,.025,.956,.972],'1-49':[.04,.025,.96,.972],'1-48':[.044,.026,.952,.974]};
  for(const [id,face] of Object.entries(faces))screens[id].face=face;
  const sessions=new Map(),smsHistory=[];
  const av=()=>globalThis.AvionicsApp;
  const prime=()=>globalThis.PrimePages;
  const fmsApi=()=>globalThis.FlightSuite;
  const contacts=()=>globalThis.DeckComms?.state?.contacts||[];
  const blankContact=()=>({first:'',last:'',phone:'',email:'',type:'Mobile',star:false});
  function session(hooks){
    const id=hooks?.display||'SDU1';
    if(!sessions.has(id))sessions.set(id,{buffers:{},entry:'',intent:'direct',procType:'Departure',variant:0,run:0,transition:0,altUnit:'FL',perfKey:'cruiseAlt',contact:blankContact(),sms:''});
    return sessions.get(id);
  }
  const seatOf=h=>['CPFD','SDU2'].includes(h.display)?'copilot':'pilot';
  function persistPrime(reason){
    const state=prime()?.state;if(!state)return;
    try{globalThis.localStorage?.setItem('pc12.prime.workbench.v1',JSON.stringify(state));}catch{}
    globalThis.dispatchEvent?.(new CustomEvent('prime-pages-change',{detail:{reason}}));
  }
  const selectedProcNames={Departure:['SAÍDA TREINO A','SAÍDA TREINO B'],Arrival:['CHEGADA TREINO A','CHEGADA TREINO B'],Approach:['RNAV TREINO A','RNAV TREINO B','ILS TREINO']};
  const runways={SBBR:['11L','29R'],SBGO:['14','32']};
  function procAirport(s,f){const route=f.mod?.route||f.route||[];return s.procType==='Departure'?route[0]:route.at(-1);}
  function getFreq(id){return av()?.state?.[id.toLowerCase()]?.standby||'';}
  function value(key,h,f){
    const s=session(h), a=av()?.state||{}, p=prime()?.state, plan=p?.mods?.Active||p?.plans?.Active, n=f||fmsApi()?.state()||{},selected=n.points?.find(w=>w.id===n.selected);
    const [k,arg]=key.split(':');
    if(key.includes('.')){const [device,bank]=key.split('.');return a[device.toLowerCase()]?.[bank]??'—';}
    if(k==='draft')return s.buffers[arg]!==undefined?s.buffers[arg]||'—':arg==='XPDR'?a.xpdrCode:getFreq(arg);
    if(k==='parallel'){
      const q=s.parallel||{distance:2,angle:30,side:'Right',start:'P.POS',end:(n.route||[]).at(-1)};
      return (q[arg]??'—')+(arg==='distance'?' NM':arg==='angle'?'°':'');
    }
    if(k==='offsetValue')return (s.offsetBefore===false?'+':'−')+(s.offsetDigits||'000')+' NM';
    if(k==='offsetRef')return s.offsetRef||n.selected||'—';
    if(k==='flyOverState')return 'Fly Over '+((n.mod?.flyOver||n.flyOver)?.[n.selected]?'●':'');
    if(k==='entry')return s.entry||'—';
    if(k==='entryHint')return s.intent==='direct'?'Direct To':'Insert Waypoint';
    if(k==='selected')return selected?.id||'—';
    if(k==='selectedType')return selected?.type||'—';
    if(k==='selectedBRG'||k==='selectedDTK'||k==='selectedDIS'){
      if(!n.position||!selected)return '—';
      const dx=selected.x-n.position.x,dy=selected.y-n.position.y,dist=Math.hypot(dx,dy);
      if(k==='selectedDIS')return dist.toFixed(1)+' NM';
      return dist<.001?'—':Math.round((Math.atan2(dx,-dy)*180/Math.PI-(n.magneticVariation||0)+360)%360).toString().padStart(3,'0')+'°';
    }
    if(k==='origin'||k==='destination')return n.route?.[k==='origin'?0:n.route.length-1]||'—';
    if(k==='perfDatum')return plan?.vnav[arg]??'—';
    if(k==='route')return (n.route||[]).length?n.route[0]+' / '+n.route.at(-1):'—';
    if(k==='leg'){
      const id=n.route?.[+arg],w=n.points?.find(p=>p.id===id);
      return id?((n.flyOver?.[id]?'⊙ ':'')+(w?.offsetLabel||id)):'—';
    }
    if(k==='modSummary'){
      if(!n.mod)return 'No MOD';
      const selectedPoint=n.points?.find(p=>p.id===n.selected);
      if(n.mod.parallelOffset){const q=n.mod.parallelOffset;return 'P-OFF '+q.distance+' NM '+q.side;}
      if(selectedPoint?.offsetLabel)return selectedPoint.offsetLabel;
      return n.mod.flyOver?.[n.selected]?'Fly Over '+n.selected:'MOD · '+(n.mod.direct||n.mod.route.at(-1));
    }
    if(k==='modTarget'){const w=n.points?.find(p=>p.id===n.selected);return w?.offsetLabel||n.mod?.direct||n.mod?.leg||'—';}
    if(k==='loaded'){const proc=(n.mod?.proc||n.procedures)?.[arg];return proc?proc.airport+' · '+proc.name+' '+proc.runway:'—';}
    if(k==='procType')return s.procType;
    if(k==='procAirport')return procAirport(s,n)||'—';
    if(k==='procName'||k==='procOpt')return selectedProcNames[s.procType]?.[arg===undefined?s.variant:+arg]||'—';
    if(k==='approachDraft'||k==='appOpt')return selectedProcNames.Approach[arg===undefined?s.variant:+arg]||'—';
    if(k==='procRunway'||k==='runOpt')return runways[procAirport(s,n)]?.[arg===undefined?s.run:+arg]||'—';
    if(k==='procTransition')return s.transition?'TRANS B':'TRANS A';
    if(k==='weight'&&plan){
      const w=plan.weight, operating=w.operatingOverride===''?Number(w.empty)+Number(w.crew)+Number(w.stores):Number(w.operatingOverride);
      const vals={crew:Number(w.crew)+Number(w.stores),operating,cargo:w.cargo,zeroFuel:w.zeroOverride===''?operating+Number(w.passengers)*Number(w.perPerson)+Number(w.cargo):w.zeroOverride,fuel:w.fuel};
      return vals[arg]+' LB';
    }
    if(k==='cruiseAlt')return (plan?.vnav.cruiseAlt??'—')+' FT';
    if(k==='perfValue')return (s.perfKey==='cruiseAlt'&&s.altUnit==='FL'?'FL':'')+(s.buffers.PERF??'—');
    if(k==='contactField')return {first:'First Name',last:'Last Name',email:'Email',phone:'Phone'}[s.contactField]||'Email';
    if(k==='contact')return s.contact[arg]||({first:'—',last:'—',phone:'+ Phone',email:'+ Email'}[arg]);
    if(k==='text')return s.text||'—';
    if(k==='sms')return s.sms||'New Message';
    if(k==='smsLabel')return 'SMS · Local';
    if(k==='smsLast')return smsHistory.length?smsHistory.at(-1):'No SMS Messages';
    if(k==='contactRow'){const c=contacts()[+arg];return c?[c.last,c.first].filter(Boolean).join(', '):'—';}
    if(k==='volume')return (a.audio?.[seatOf(h)]?.volume??0)+'%';
    if(k==='sq')return s.squelch?.[arg]===false?'SQ OFF':'SQ';
    if(k==='spacing')return a.spacing+' kHz';
    if(k==='lightMode')return p?.setup.lightMode||'Auto';
    if(k==='threshold')return 'Day/Night Threshold '+(p?.setup.threshold??50)+'%';
    if(k==='timer')return prime()?.timer?.(seatOf(h)==='copilot'?'CPFD':'PPFD')||'00:00:00';
    if(k==='timerButton'){const t=p?.timers?.find(x=>x.id===(seatOf(h)==='copilot'?'pfd2':'pfd1'));return t?.started?'Stop':'Start';}
    return a[k]??'—';
  }
  function readouts(id,hooks={}){
    const specs=masks[id];if(!specs)return [];
    const needsFms=specs.some(([key])=>/^(selected|mod|route|leg|proc|loaded|runOpt|origin|destination|flyOverState|offsetRef|parallel)/.test(key));
    const nav=needsFms?fmsApi()?.state():{};
    return specs.map(([key,...bounds])=>[String(value(key,hooks,nav)),...bounds]);
  }
  function parallelRoute(n){
    const route=n.mod?.route||n.route,q=n.mod?n.mod.parallelOffset:n.parallelOffset;
    if(!q)return [...route];
    const first=route.indexOf(q.anchors[0]),last=route.indexOf(q.anchors.at(-1));
    return [...route.slice(0,first),...q.anchors,...route.slice(last+1)];
  }
  function editParallel(s,key,hooks,route){
    const q=s.parallel,labels={distance:'Distance · NM',angle:'Intercept Angle · °',start:'Start At',end:'End Offset Before'};
    const modal=document.createElement('dialog'),title=document.createElement('h3');
    modal.style.cssText='color:#e2edf2;background:#18232b;border:1px solid #738a98;border-radius:8px;padding:1.25rem;max-width:min(90vw,24rem)';
    title.textContent=labels[key];modal.append(title);
    const form=document.createElement('form');form.method='dialog';modal.append(form);
    let field;
    if(key==='start'||key==='end'){
      field=document.createElement('select');field.setAttribute('aria-label',labels[key]);
      const ids=key==='start'?['P.POS',...route.slice(0,-1)]:route.slice(1);
      for(const id of ids)field.add(new Option(id,id));field.value=q[key];
    }else{
      field=document.createElement('input');field.type='number';field.inputMode='decimal';field.min=key==='angle'?'0.1':'1';field.max=key==='angle'?'90':'50';field.step='any';field.required=true;field.value=q[key];field.setAttribute('aria-label',labels[key]);
    }
    form.append(field);
    const cancel=document.createElement('button');cancel.type='button';cancel.className='smallbtn';cancel.textContent='Cancel';cancel.onclick=()=>modal.close();form.append(cancel);
    const enter=document.createElement('button');enter.type='submit';enter.className='smallbtn';enter.textContent='Enter';form.append(enter);
    form.addEventListener('submit',e=>{e.preventDefault();if(!form.reportValidity())return;
      q[key]=key==='start'||key==='end'?field.value:Number(field.value);modal.close();
      globalThis.dispatchEvent?.(new CustomEvent('panel-static-change'));hooks.refresh?.();});
    modal.addEventListener('close',()=>modal.remove(),{once:true});document.body.append(modal);modal.showModal();field.focus();field.select?.();
  }
  function dispatch(key,hooks={}){
    const s=session(hooks),[action,arg,arg2]=key.split(':'), seat=seatOf(hooks),api=av();
    const go=id=>{hooks.figure?.(id);return true;}, say=t=>{hooks.message?.(t);return true;}, native=n=>{(hooks.operate||hooks.open)?.(n);return true;};
    const f=()=>fmsApi().state();
    const fctl=(name,args)=>fmsApi().control(name,args);
    try{
      if(action==='standbyPerfPlan'){
        const index=hooks.sub?.standbySlot??0,get=()=>hooks.sub?.exerciseRecord||globalThis.NativeSDU?.standbyPlan(index);
        globalThis.PerfPlanMFW?.toggle(hooks.display||'SDU1',{standbySlot:index,example:hooks.example,plan:()=>get()?.perfPlan||{},route:()=>get()?.route||[]});return true;
      }
      if(action==='operate')return native(arg);
      if(action==='back'){hooks.back?.();return true;}
      if(action==='maintenance')return native('Maintenance');
      if(action==='guide'){const record=globalThis.PanelFigures?.find(row=>row[0]===arg);if(record){if(hooks.figure)hooks.figure(arg);else hooks.reference?.(record[2]);}return true;}
      if(action==='volume'){api.act('volume',{seat,value:+arg});return say('Volume · '+arg+'%');}
      if(action==='squelch'){s.squelch||={COM1:true,COM2:true};s.squelch[arg]=!s.squelch[arg];return say(arg+' SQ · '+(s.squelch[arg]?'Auto':'Off'));}
      if(action==='spacing'){api.act('spacing',{value:api.state.spacing==='25'?'8.33':'25'});return say('COM Channel Spacing · '+api.state.spacing+' kHz');}
      if(action==='monitor'&&arg===api.state.audio[seat].mic)return say(arg+' · monitor ativo com MIC selecionado.');
      if(action==='swap'){api.act('swap',{radio:arg});delete s.buffers[arg];return say(arg+' ACTV '+api.state[arg.toLowerCase()].active);}
      if(action==='mic'||action==='monitor'||action==='navmon'){api.act(action==='navmon'?'nav-monitor':action,{seat,value:arg});return true;}
      if(action==='ident'){api.act('ident');return say('XPDR IDENT');}
      if(action==='mode'){api.act('xpdr-mode',{value:arg});(hooks.returnToFigure||go)('4-59');return true;}
      if(action==='vfr'){api.act('code',{value:'1200'});delete s.buffers.XPDR;return say('VFR · 1200');}
      if(action==='choose'||action==='find'){s.buffers[arg]=arg2;s['fresh'+arg]=true;if(action==='find')(hooks.returnToFigure||go)(radioFigures[arg]);return true;}
      if(action==='preset'){api.act('frequency',{radio:arg,value:arg2});delete s.buffers[arg];return say(arg+' STBY '+arg2);}
      if(action==='digit'){
        if(arg==='PERF')return dispatch('perfDigit:'+arg2,hooks);
        if(arg==='TEL')return dispatch('contactKey:'+arg2,hooks);
        let old=s['fresh'+arg]?'':(s.buffers[arg]||'');s['fresh'+arg]=false;
        if(arg==='XPDR'){if(!/^[0-7]$/.test(arg2)||old.length===4)old='';s.buffers[arg]=(old+arg2).slice(0,4);return true;}
        if(arg2==='.'&&old.includes('.'))return true;
        if(arg2!=='.'&&old.length===3&&!old.includes('.'))old+='.';
        s.buffers[arg]=(old+arg2).slice(0,arg.startsWith('COM')?7:6);return true;
      }
      if(action==='erase'){
        const src=s.buffers[arg]??(arg==='XPDR'?api.state.xpdrCode:getFreq(arg));s.buffers[arg]=src.slice(0,-1);s['fresh'+arg]=false;return true;
      }
      if(action==='apply'){
        const raw=s.buffers[arg];if(arg==='XPDR')api.act('code',{value:raw??api.state.xpdrCode});
        else if(arg2==='transfer'&&raw===undefined)api.act('swap',{radio:arg});
        else api.act('frequency',{radio:arg,value:raw??getFreq(arg),transfer:arg2==='transfer'});
        delete s.buffers[arg];return say(arg==='XPDR'?'XPDR '+api.state.xpdrCode:arg+' '+(arg2==='transfer'?'ACTV '+api.state[arg.toLowerCase()].active:'STBY '+getFreq(arg)));
      }
      if(action==='keyboard'){
        s.intent=arg;s.entry='';say('Waypoints · '+f().points.slice(0,10).map(w=>w.id).join(' · '));hooks.figure?.('5-82',{sub:{routeIntent:arg}});return true;
      }
      if(action==='listWpts')return say(f().points.map(w=>w.id).slice(0,22).join(' · '));
      if(action==='entry'){
        if(arg==='erase'){s.entry=s.entry.slice(0,-1);return true;}
        if(arg==='enter'){
          const id=s.entry.trim().toUpperCase();
          if(s.intent==='direct'){fctl('select',{id});(hooks.returnToFigure||go)('5-71');return true;}
          const n=f();fctl('insert',{id,side:s.intent==='after'?'after':'before',ref:s.intent==='insert'?n.route.at(-1):n.selected});return go('5-80');
        }s.entry=(s.entry+arg).slice(0,12);return true;
      }
      if(action==='parallel'){
        const n=f(),route=parallelRoute(n),current=n.mod?n.mod.parallelOffset:n.parallelOffset;
        if(arg==='open'||!s.parallel)s.parallel=current?{distance:current.distance,side:current.side,angle:current.angle,start:current.start,end:current.end}:{distance:2,side:'Right',angle:30,start:'P.POS',end:route.at(-1)};
        if(arg==='open')return go('5-115');
        if(arg==='back'){hooks.back?.();return true;}
        if(arg==='side'){s.parallel.side=s.parallel.side==='Left'?'Right':'Left';return true;}
        if(['start','end','angle','distance'].includes(arg)){editParallel(s,arg,hooks,route);return true;}
        if(arg==='load'){fctl('parallelOffset',s.parallel);return go('5-80');}
        if(arg==='cancel'){fctl('cancelParallel');return go('5-80');}
      }
      if(action==='offset'){
        if(arg==='open'){s.offsetRef=f().selected;s.offsetBefore=true;s.offsetDigits='';return go('5-114');}
        if(arg==='before'||arg==='after'){s.offsetBefore=arg==='before';return true;}
        if(arg==='erase'){s.offsetDigits=(s.offsetDigits||'').slice(0,-1);return true;}
        if(arg==='enter'){fctl('alongTrack',{id:s.offsetRef||f().selected,distance:Number(s.offsetDigits)*(s.offsetBefore===false?1:-1)});return go('5-80');}
        if(/^\d$/.test(arg))s.offsetDigits=((s.offsetDigits||'')+arg).slice(0,3);
        return true;
      }
      if(action==='leg'){const id=f().route[+arg];if(!id)return say('Linha sem waypoint.');fctl('select',{id});return go('5-93');}
      if(action==='fms'){
        const n=f();
        if(arg==='direct'){fctl('direct',{id:n.selected});return go('5-80');}
        if(arg==='loadProcedure'||arg==='loadApproach'){fctl('loadProcedure',{type:arg==='loadApproach'?'Approach':s.procType,variant:s.variant,run:s.run,transition:s.transition});return go('5-80');}
        if(arg==='discard'&&!globalThis.confirm('Delete MOD · descartar as alterações pendentes?'))return true;
        const r=fctl(arg,{id:n.selected});return go(r.mod?'5-80':'5-98');
      }
      if(action==='proc'){
        const p=(f().mod?.proc||f().procedures)?.[arg];Object.assign(s,{procType:arg,variant:p?.variant||0,run:p?.run||0,transition:p?.transitionIndex||0});return go(arg==='Approach'?'5-150':'5-145');
      }
      if(action==='variant'){s.variant=arg===undefined?1-s.variant:+arg;return true;}
      if(action==='transition'){s.transition=1-s.transition;return true;}
      if(action==='clearProc'){Object.assign(s,{variant:0,run:0,transition:0});return true;}
      if(action==='runway'){s.run=+arg;return go('5-145');}
      if(action==='runwayDone')return go('5-145');
      if(action==='appVariant'){s.procType='Approach';s.variant=+arg;return go('5-151');}
      if(action==='perfKey'){s.perfKey=arg;s.buffers.PERF='';s.altUnit='FL';return go(arg==='cruiseAlt'?'5-188':'5-170');}
      if(action==='altUnit'){s.altUnit=arg;s.buffers.PERF='';return true;}
      if(action==='perfDigit'){
        let raw=s.buffers.PERF||'';
        if(arg==='erase'){s.buffers.PERF=raw.slice(0,-1);return true;}
        if(arg==='clear'||arg==='revert'){s.buffers.PERF='';return true;}
        if(arg==='enter'){
          const alt=s.perfKey==='cruiseAlt',n=Number(raw)*(alt&&s.altUnit==='FL'?100:1);
          if(!raw||!Number.isFinite(n)||n<0||n>(alt?45000:20000))return say(alt?'Informe 0–45000 ft ou FL000–450.':'Informe 0–20000 lb.');
          const shared=prime().state,plan=shared.mods.Active||shared.plans.Active;
          (alt?plan.vnav:plan.weight)[s.perfKey]=n;persistPrime('performance');say((shared.mods.Active?'MOD · ':'')+n+(alt?' ft':' lb'));return go(alt?'5-187':'5-169');
        }
        s.buffers.PERF=(raw+arg).slice(0,5);return true;
      }
      if(action==='timer'){
        const timer=prime().state.timers.find(t=>t.id===(seat==='pilot'?'pfd1':'pfd2')),now=Date.now();
        if(arg==='reset'&&prime().timing){prime().timing.reset(timer);return true;}
        if(arg==='reset'){timer.started=0;timer.elapsed=0;timer.fired=false;}
        else if(arg==='start'){if(!timer.started)timer.started=now;}
        else if(timer.started){timer.elapsed+=(now-timer.started)/1000;timer.started=0;}else timer.started=now;
        persistPrime('timer');return arg==='start'?go('1-41'):true;
      }
      if(action==='setting'){prime().state.setup[arg]=arg2;if(arg==='format'&&globalThis.StudyApps?.setup)StudyApps.setup.clock=arg2;persistPrime('settings');return say(arg2);}
      if(action==='threshold'){const setup=prime().state.setup;setup.threshold=Math.max(0,Math.min(100,setup.threshold+Number(arg)));persistPrime('settings');return true;}
      if(action==='newContact'){s.contact=blankContact();return go('8-33');}
      if(action==='contact'){const c=contacts()[+arg];if(!c)return say('Lista de contatos local sem entrada nessa posição.');s.contact={...c};return go('8-33');}
      if(action==='favorite'){s.contact.star=!s.contact.star;return say(s.contact.star?'Favorite · On':'Favorite · Off');}
      if(action==='contactType')s.contact.type=arg;
      if(['contactType','contactField','contactEmail'].includes(action)){
        s.contactField=action==='contactType'?'phone':action==='contactEmail'?'email':arg;
        s.text=s.contact[s.contactField]||'';return go(s.contactField==='phone'?'8-35':'8-37');
      }
      if(action==='contactKey'){if(arg==='enter'){s.contact[s.contactField]=s.text.trim();return go('8-33');}s.text=arg==='erase'?s.text.slice(0,-1):(s.text+arg).slice(0,72);return true;}
      if(action==='saveContact'){
        if(!s.contact.first.trim())return say('Informe First Name.');
        if(s.contact.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.contact.email))return say('Confira o endereço de e-mail.');
        const model=globalThis.DeckComms.state,c={...s.contact,id:s.contact.id||'C'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36))};
        model.contacts=[...model.contacts.filter(x=>x.id!==c.id),c].sort((a,b)=>a.first.localeCompare(b.first));
        try{globalThis.localStorage?.setItem('pc12-sim-contacts',JSON.stringify(model.contacts));}catch{}
        return go('8-39');
      }
      if(action==='sms'){if(arg==='new'){s.sms='';return go('8-55');}if(arg==='send'){if(!s.sms.trim())return say('Digite uma mensagem.');smsHistory.push(s.sms.trim());s.sms='';return go('8-54');}
        s.sms=arg==='erase'?s.sms.slice(0,-1):(s.sms+(arg==='space'?' ':arg)).slice(0,160);return true;}
    }catch(error){return say(error.message||String(error));}
    return false;
  }
  function fields(id,hooks) {
    return readouts(id,hooks).map(([text],index)=>[masks[id][index][0],text]);
  }
  // The initial entry is selected for replacement. Once edited, the buffer owns the digits.
  function tuningBuffer(radio,hooks) { return session(hooks).buffers[radio]; }
  function cancelTuning(radio,hooks){
    const s=session(hooks);delete s.buffers[radio];delete s['fresh'+radio];
  }
  return {screens,entries,dispatch,readouts,fields,tuningBuffer,cancelTuning};
})();
