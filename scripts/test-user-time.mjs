import assert from 'node:assert/strict';
import {displayDay, localDayKey, zoneLabel} from '../src/userTime.js';

assert.equal(zoneLabel('2026-12-01T22:30Z','Europe/Kiev'),'Киев, UTC+2');
assert.equal(zoneLabel('2026-07-01T22:30Z','Europe/Kiev'),'Киев, UTC+3');
assert.match(zoneLabel('2026-12-01T22:30Z','Asia/Kathmandu'),/UTC\+5:45$/);
assert.equal(zoneLabel(0,'UTC'),'UTC');
process.env.TZ='Asia/Yekaterinburg';
assert.equal(localDayKey('2026-12-01T22:30Z'),'2026-12-02');
process.env.TZ='America/New_York';
assert.equal(localDayKey('2026-12-01T02:30Z'),'2026-11-30');
const {orderDate,periodOrders}=await import('../src/cabinet/components/ordersData.js');
const purchase={date:'2026-12-01T02:30:00Z'};
assert.match(orderDate(purchase.date),/30\.11\.2026.*21:30/);
assert.deepEqual(periodOrders([purchase],'custom',{from:'2026-11-30',to:'2026-11-30'}),[purchase]);
assert.deepEqual(periodOrders([purchase],'custom',{from:'2026-12-01',to:'2026-12-01'}),[]);
assert.equal(displayDay('2026-12-01'),'01.12.2026');
console.log('PASS user zone labels, seasonal offsets and local dates');
