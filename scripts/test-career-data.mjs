import assert from 'node:assert/strict';
import {careerSnapshot,careerLevels} from '../src/cabinet/components/careerData.js';
import {ledgerFor} from '../src/cabinet/components/financeData.js';

const invitees=[
 {name:'А',path:'LL',sponsor:{path:''},state:'grace',rank:3},
 {name:'Б',path:'R',sponsor:{path:'L'},state:'partner',rank:9},
 {name:'В',path:'RL',sponsor:{path:''},state:'frozen',rank:9},
 {name:'Г',path:'RR',sponsor:{path:''},state:'partner',rank:2},
];
const career=state=>careerSnapshot({intent:'career-'+state,member:'partner',hasPackage:true,ledger:ledgerFor('ready','partner'),invitees});
assert.deepEqual(careerLevels.map(([steps])=>steps),[1,15,30,60,150,300,600,1500,3000]);
const ready=career('ready');
assert.deepEqual([ready.rank,ready.steps,ready.target,ready.daysLeft,ready.bonusCents],[3,33,60,19,1425]);
assert.deepEqual(ready.legs.map(person=>person?.name),['А',undefined]);
assert.ok(career('overdue').daysLeft<0);
assert.equal(career('new').target,1);
assert.deepEqual(career('earned').legs.map(person=>person?.name),['А','Г']);
assert.equal(career('max').target,undefined);
assert.equal(career('no-package').rank,0);
console.log('PASS career thresholds, bonus, deadline, branch qualification and terminal rank');
