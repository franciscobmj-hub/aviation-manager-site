// Regression tests for the native SDU database-to-plan path, using synthetic navigation data.
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
global.window = global;
global.addEventListener = () => {};
global.dispatchEvent = () => true;
global.CustomEvent = class {};
const root = path.join(__dirname, '../public/g3000');
for (const file of ['navdata/brazil-runways.js', 'navdata/brazil-navaids.js', 'js/br-airways.js',
  'js/br-navigation.js', 'js/br-cifp.js', 'js/flight.js']) require(path.join(root, file));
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
  console.log('SDU OK · same-cycle fixes, directional airway, MOD/EXEC, approach limits, manual/missed legs and persistence.');
}
run().catch(error=>{console.error(error);process.exitCode=1;});
