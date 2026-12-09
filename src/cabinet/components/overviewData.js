import {AS_OF,financeSnapshot,inPeriod,periodBounds} from './financeData.js';
import {displayDay,formatUserTime} from '../../userTime.js';

const dayMs=86400000;
export const daysBetween=(start,end)=>Math.round((Date.parse(end)-Date.parse(start))/dayMs);
export const overviewTime=instant=>formatUserTime(instant,{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Moscow'})+' GMT+3';

export function activityOverview(member,scenario){
 const until=scenario==='expiring'?'2026-11-12':'2027-11-03';
 if(member==='newcomer')return {label:'На активацию 7 дн.'};
 if(member==='grace')return {label:'Льготное окно · 2 дн.',price:240,intent:'renewal',canRenew:true};
 if(member==='frozen')return {label:'Заморожен',price:240,intent:'restore',canRenew:true};
 if(!['partner','partner-no-package'].includes(member))return {};
 const days=daysBetween(AS_OF,until);
 return {label:`Активна до ${displayDay(until)} · ${days} дн.`,price:120,intent:'renewal',canRenew:days<=60,days};
}

const eventLabels={
 'Бинарный бонус':'Циклы',ВЗР:'ВЗР','ВЗР с подписок':'ВЗР с подписок','Наставнический':'Наставнический бонус',
 'Премия за скорость':'Премия за скорость','Годовой бонус':'Годовой бонус',Сторно:'Сторно',Корректировка:'Корректировка',Вывод:'Вывод',
};
export function overviewEvents(ledger,team,points,career,member){
 const financeEvents=ledger.map(row=>({key:row.id,type:'Деньги',label:eventLabels[row.kind]||row.kind,text:row.basis,instant:row.instant,page:'finances'}));
 const activityEvents=points.filter(row=>row.burned).map(row=>({key:row.id,type:'Деньги',label:'Сгорание баллов',text:`${row.credited} BV · ${row.leg.toLowerCase()} нога`,instant:row.expires+'T09:40:00+03:00',page:'finances'}));
 const teamEvents=team.filter(person=>person.new&&person.registered).map(person=>({key:'team-'+person.id,type:'Команда',label:'Новый приглашённый',text:person.name,instant:person.registeredAt||person.registered+'T12:00:00+03:00',page:'invitations',intent:person.id,dayOnly:!person.registeredAt}));
 const careerEvents=[
  career.rank>0&&career.earnedOn&&{key:'rank-earned',type:'Карьера',label:'Ранг получен',text:`${career.rank} из 9 звёзд`,instant:career.earnedOn+'T12:00:00+03:00',page:'overview',dayOnly:true},
  member==='partner'&&{key:'activity-renewed',type:'Карьера',label:'Активность продлена',text:'До 03.11.2027',instant:'2026-11-03T09:00:00+03:00',page:'profile'},
 ].filter(Boolean);
 return [...financeEvents,...activityEvents,...teamEvents,...careerEvents].sort((a,b)=>b.instant.localeCompare(a.instant));
}

export function withdrawalAvailability(requests){
 const month=periodBounds('month');
 const used=requests.filter(row=>inPeriod(row,month)&&!['Отклонена','Отменена','Отозвана'].includes(row.status)).length;
 return Math.max(0,2-used);
}

export function isRecentlyRegistered(person){
 if(!person.registered)return false;
 const today=person.registeredAt?new Date().toISOString().slice(0,10):AS_OF;
 const age=daysBetween(person.registered,today);
 return age>=0&&age<7;
}

export function binaryOverview(ledger,{frozen,empty}){
 if(frozen||empty)return {yesterday:0,month:0,scheduled:0,expiring:0};
 const month=periodBounds('month');
 const rows=ledger.filter(row=>row.kind==='Бинарный бонус'&&inPeriod(row,month));
 return {
  yesterday:rows.some(row=>row.id==='F-1104')?financeSnapshot.cycles:0,
  month:rows.reduce((sum,row)=>sum+Number(row.basis.match(/(\d+) цикл/)?.[1]||0),0),
  scheduled:rows.filter(row=>row.state==='Начислено').reduce((sum,row)=>sum+row.amount,0),
  expiring:financeSnapshot.expiryBV,
 };
}
