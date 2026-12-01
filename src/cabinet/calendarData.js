import {profileInitialData} from './components/profileData.js';
export const calendarTimeZone='Europe/Moscow';
export const calendarTimeZoneLabel=profileInitialData.settings.timezone;
const zoneDate=s=>new Intl.DateTimeFormat('sv-SE',{timeZone:calendarTimeZone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(s));
export const eventDayKey=e=>e.allDay?e.start.slice(0,10):zoneDate(e.start);
export const eventLastDayKey=e=>e.allDay?dayKey(addDays(atDay(e.end),-1)):zoneDate(new Date(new Date(e.end).getTime()-1));
// Local event fixtures; the calendar API and Telegram subscription are not connected.
export const categories=[['promotions','Акции'],['webinars','Вебинары'],['briefings','Брифинги'],['events','События'],['other','Другое']];
export const events=[
 {id:'product-webinar',category:'webinars',title:'Вебинар по продукту',start:'2026-12-06T19:00:00+02:00',end:'2026-12-06T20:30:00+02:00',format:'Онлайн',speaker:'Команда Virena',description:'Знакомство с продуктами и ответы на вопросы.'},
 {id:'partner-qa',category:'other',title:'Вопросы о партнёрстве',start:'2026-12-06T19:30:00+02:00',end:'2026-12-06T20:00:00+02:00',format:'Онлайн'},
 {id:'partner-briefing',category:'briefings',title:'Брифинг для партнёров',start:'2026-12-09T11:00:00+02:00',end:'2026-12-09T12:00:00+02:00',format:'Онлайн',description:'Новости и планы команды.'},
 {id:'team-meeting',category:'events',title:'Встреча команды',start:'2026-11-12T18:00:00+02:00',end:'2026-11-12T19:30:00+02:00',format:'Онлайн',description:'Встреча партнёров Virena.'},
 {id:'special-offer',category:'promotions',title:'Предложение для партнёров',start:'2026-11-29T00:00:00+02:00',end:'2026-12-03T00:00:00+02:00',allDay:true,description:'Условия предложения доступны в разделе акций.'},
 {id:'cancelled-meeting',category:'other',title:'Встреча с командой',start:'2026-11-26T14:00:00+02:00',end:'2026-11-26T15:00:00+02:00',cancelled:true,format:'Онлайн'}
];
export const dayKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export const addDays=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
export const atDay=s=>new Date(s.slice(0,10)+'T12:00:00');
export const weekStart=d=>addDays(d,-((d.getDay()+6)%7));
export function monthGrid(d){const start=weekStart(new Date(d.getFullYear(),d.getMonth(),1));return Array.from({length:42},(_,i)=>addDays(start,i));}
export function onDay(event,date){const key=dayKey(date);return eventDayKey(event)<=key&&key<=eventLastDayKey(event);}
export function moveDate(d,view,n){if(view==='month'||view==='list')return new Date(d.getFullYear(),d.getMonth()+n,Math.min(d.getDate(),new Date(d.getFullYear(),d.getMonth()+n+1,0).getDate()));return addDays(d,n*(view==='week'?7:1));}
