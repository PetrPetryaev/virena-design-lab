import assert from 'node:assert/strict';
import {atDay,eventDayKey,eventLastDayKey,eventIsPast,monthGrid,onDay,weekStart} from '../src/cabinet/calendarData.js';
const crossing={start:'2026-12-06T23:30:00+02:00',end:'2026-12-07T01:00:00+02:00'};
const allDay={allDay:true,start:'2026-11-29T00:00:00+02:00',end:'2026-12-03T00:00:00+02:00'};
for(const [zone,expectedDay] of [['Asia/Yekaterinburg','2026-12-07'],['Europe/Berlin','2026-12-06']]){
 process.env.TZ=zone;
 assert.equal(eventDayKey(crossing),expectedDay);
 assert.equal(eventLastDayKey(crossing),expectedDay);
 assert.equal(onDay(crossing,atDay('2026-12-07')),zone==='Asia/Yekaterinburg');
 assert.equal(onDay(allDay,atDay('2026-12-02')),true);
 assert.equal(onDay(allDay,atDay('2026-12-03')),false);
 assert.equal(eventIsPast(allDay,new Date('2026-12-02T23:59:59')),false);
 assert.equal(eventIsPast(allDay,new Date('2026-12-03T00:00:00')),true);
}
assert.equal(monthGrid(atDay('2026-12-01')).length,42);assert.equal(weekStart(atDay('2026-12-06')).getDay(),1);
console.log('PASS calendar dates and timezone');
