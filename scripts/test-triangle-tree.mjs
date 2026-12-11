import assert from 'node:assert/strict';
import {projectTriangleTree,triangleActivity} from '../src/cabinet/components/triangleTree.js';
import {getTriangleSlots} from '../src/cabinet/components/triangleCells.js';
assert.deepEqual(triangleActivity({state:'partner-no-package',days:243}),{state:'partner',deadline:'Осталось 243 дня'});
assert.equal(triangleActivity({state:'registered',days:1}).deadline,'Остался 1 день');
assert.equal(triangleActivity({state:'client'}).deadline,undefined);
const directory=[
 {path:'',login:'alexandra92'},
 {path:'L',login:'oldleft'},
 {path:'R',login:'oldright'},
 {path:'LL',login:'leftchild',sponsor:{login:'alexandra92',path:''},name:'Left User',personal:true},
 {path:'RR',login:'rightchild'},
 {path:'RRL',login:'obsoleteOwn',own:true},
];
const make=(slots,active=slots[0])=>({slots,active});
const seeded=getTriangleSlots('ready');
assert.deepEqual(projectTriangleTree(make(seeded),directory,seeded).map(cell=>[cell.path,cell.login]),[
 ['', 'alexandra92'], ['L','alexandra92l'], ['LL','leftchild'], ['R','alexandra92r'], ['RR','rightchild'],
]);
const left=projectTriangleTree(make(seeded,seeded[1]),directory,seeded);
assert.deepEqual(left.map(cell=>[cell.path,cell.id]),[['',seeded[1].id],['L',undefined]]);
assert.equal(left[1].personal,false);
const free=getTriangleSlots('no-triangle-free');
assert.deepEqual(projectTriangleTree(make(free),directory,free).map(cell=>cell.path),['']);
const freshSlots=[...free];
freshSlots[1]={...seeded[1],state:'partner',legs:[0,0]};
assert.deepEqual(projectTriangleTree(make(freshSlots,freshSlots[1]),directory,free).map(cell=>cell.path),['']);
const pending=[...freshSlots];
pending[1]={...pending[1],state:'registered'};
assert.deepEqual(projectTriangleTree(make(pending),directory,free).map(cell=>cell.path),['']);
assert.equal(projectTriangleTree(make(pending,pending[1]),directory,free)[0].id,seeded[1].id);
const occupied=getTriangleSlots('no-triangle-occupied');
assert.deepEqual(projectTriangleTree(make(occupied),directory,occupied).map(cell=>cell.login),['alexandra92','annavolkova','mikhail77']);
console.log('PASS scoped triangle tree projections');
