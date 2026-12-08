// Regression tests for the native SDU database-to-plan path, using synthetic navigation data.
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
global.window = global;
global.addEventListener = () => {};
global.dispatchEvent = () => true;
global.CustomEvent = class {};
const persistent=new Map();
global.localStorage={getItem:key=>persistent.get(key)||null,setItem:(key,value)=>persistent.set(key,value)};
const root = path.join(__dirname, '../public/g3000');
for (const file of ['navdata/brazil-runways.js', 'navdata/brazil-navaids.js', 'js/br-airways.js',
  'js/br-navigation.js', 'js/br-cifp.js', 'js/flight.js', 'js/stored-flight-plans.js', 'js/route-keypad.js']) require(path.join(root, file));
const file = (name, data) => ({name, size:Buffer.byteLength(data), text:async () => data});
const header = 'I\n1101 Version - data cycle 2612, build 20261201\n';
async function run() {
  const fixes = ['XAA01','XAA02','XAA03'];
  const points = fixes.map((id,i) => (-21-i/5)+' -44 '+id+' ENRT SB');
  const edges = ['XAA01 SB 11 XAA02 SB 11 F 1 50 160 T99',
    'XAA02 SB 11 XAA03 SB 11 F 1 50 160 T99'];
  await BrNav.importFiles([file('earth_fix.dat', header+points.join('\n')+'\n99'),
    file('earth_awy.dat',header+edges.join('\n')+'\n99')]);
  assert.deepEqual(BrAirways.exits('T99','XAA03'),[]);
  assert.deepEqual(BrAirways.segment('T99','XAA01','XAA03').map(fix=>fix.id),fixes);
  assert.throws(()=>BrAirways.parse(header+edges.join('\n'),{cycle:'2612'}));
  const initial=FlightSuite.state().route;
  FlightSuite.control('standbyRoute',{route:['SBBR',fixes[0],'SBRJ']});
  FlightSuite.control('loadAirway',{entry:fixes[0],airway:'T99',exit:fixes[2]});
  let f=FlightSuite.state();
  assert.deepEqual(f.route,initial);
  assert.deepEqual(f.mod.route,['SBBR',...fixes,'SBRJ']);
  FlightSuite.control('execute');
  const leg={fix:'XIA01',path:'IF',lat:-22.9,lon:-43.3,altDesc:'+',alt1:'03000'};
  FlightSuite.control('loadCodedProcedure',{type:'Approach',airport:'SBRJ',name:'TEST',runway:'02R',legs:[
    leg,{path:'VM',fix:''},{...leg,fix:'XIA02',path:'TF',lon:-43.2},
    {...leg,fix:'XMA01',path:'DF',missed:true}]});
  f=FlightSuite.state();
  const proc=f.mod.proc.Approach;
  assert.equal(proc.missedLegs.length,1);
  assert.equal(proc.fixes.length,3);
  assert.equal(f.mod.constraints[proc.fixes[0]],3000);
  assert.equal(f.points.find(point=>point.id===proc.fixes[1]).discontinuity,true);
  FlightSuite.control('execute');
  assert.ok(FlightSuite.restore(FlightSuite.snapshot()));
  const saved=FlightSuite.state().route;
  FlightSuite.control('prepareMissedApproach');
  assert.deepEqual(FlightSuite.state().route,saved);
  FlightSuite.control('discard');
  assert.deepEqual(FlightSuite.state().route,saved);
  FlightSuite.initialize('SBRJ','SBGR');
  const entry=RouteKeypad.prepare('TRV01*TRN1*TRV02');
  FlightSuite.control('routeEntry',entry);
  assert.equal(FlightSuite.state().mod.airways[0].name,'TRN1');
  FlightSuite.control('undo');
  assert.deepEqual(FlightSuite.state().mod.route,['SBRJ','SBGR']);
  assert.equal(FlightSuite.state().canUndo,false);
  FlightSuite.control('discard');
  SduFlightPlans.writeStandby(0,entry.record);
  SduFlightPlans.linkStandby(0,'TRV02');
  const slot=SduFlightPlans.standbyPlan(0);
  const storedId=SduFlightPlans.storePlan(slot,'SDU test');
  SduFlightPlans.clearStandby(0);
  assert.deepEqual(SduFlightPlans.storedPlan(storedId).plan.route,slot.route);
  SduFlightPlans.copyStoredToStandby(storedId,1);
  assert.equal(SduFlightPlans.standbyPlan(1).pposLink,undefined);
  SduFlightPlans.linkStandby(1,'TRV02');
  SduFlightPlans.activateStandby(1,true);
  assert.equal(FlightSuite.state().mod.direct,'TRV02');
  assert.notEqual(FlightSuite.state().direct,'TRV02');
  FlightSuite.control('discard');
  assert.throws(()=>FlightSuite.checkPlanCapacity({route:Array(100).fill('A'),alternate:{route:['A','B']}}),/full/);
  FlightSuite.clearForInitialization();
  FlightSuite.control('planAirport',{role:'origin',id:'SBBR'});FlightSuite.control('execute');
  assert.deepEqual(FlightSuite.state().route,['SBBR']);assert.equal(FlightSuite.state().target,null);
  assert.ok(FlightSuite.restore(FlightSuite.snapshot()));
  FlightSuite.control('planAirport',{role:'destination',id:'SBRJ'});FlightSuite.control('execute');
  assert.deepEqual(FlightSuite.state().route,['SBBR','SBRJ']);
  console.log('SDU OK · same-cycle fixes, directional airway, MOD/EXEC, approach limits, manual/missed legs and persistence.');
}
run().catch(error=>{console.error(error);process.exitCode=1;});
