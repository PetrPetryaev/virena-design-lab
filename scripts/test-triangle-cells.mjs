import assert from 'node:assert/strict';
import {configureTriangle,completeTrianglePurchase,getTriangleCells} from '../src/cabinet/components/triangleCells.js';

const storage=new Map();
globalThis.sessionStorage={getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)};
const purchase=[
 {role:'left',id:'VR-100025',login:'alexandra92l'},
 {role:'right',id:'VR-100026',login:'alexandra92r',status:'client'},
];
configureTriangle('no-triangle-free');
assert.deepEqual(getTriangleCells().slots.map(slot=>slot.role),['main','left','right']);
assert.equal(getTriangleCells().cells.length,1);
assert.equal(getTriangleCells().select(purchase[0].id),false);
assert.equal(completeTrianglePurchase([purchase[0],{...purchase[1],login:purchase[0].login}]),false);
assert.equal(completeTrianglePurchase(purchase),true);
assert.equal(completeTrianglePurchase(purchase),false);
assert.equal(getTriangleCells().select(purchase[0].id),true);
assert.equal(getTriangleCells().active.login,purchase[0].login);
configureTriangle('no-triangle-occupied');
assert.equal(completeTrianglePurchase(purchase),false);
assert.equal(getTriangleCells().open('Слева','someaccount'),'Это место уже занято');
configureTriangle('no-triangle-free');
assert.equal(getTriangleCells().cells.length,3);
assert.equal(getTriangleCells().slots[2].state,'client');
assert.equal(getTriangleCells().slots[2].days,undefined);
configureTriangle('no-triangle-free','run-2');
assert.equal(getTriangleCells().cells.length,1);
assert.equal(getTriangleCells().run,'run-2');
configureTriangle('no-triangle-free');
assert.equal(getTriangleCells().active.id,purchase[0].id);
assert.equal(getTriangleCells().active.id,purchase[0].id);
configureTriangle('free');
assert.equal(getTriangleCells().open('Слева','AbC'),'От 4 до 20 строчных латинских букв и цифр');
assert.equal(getTriangleCells().open('Слева','alexandra92r'),'Логин занят');
assert.equal(getTriangleCells().open('Слева','newaccount'),'');
assert.equal(getTriangleCells().slots[1].days,7);
assert.equal(getTriangleCells().slots[1].state,'registered');
configureTriangle('ready');
configureTriangle('free');
assert.equal(getTriangleCells().slots[1].login,'newaccount');
console.log('PASS triangle positions, switching, atomic first purchase, opening and scenario storage');
