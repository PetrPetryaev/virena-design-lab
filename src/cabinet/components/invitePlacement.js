import {useSyncExternalStore} from 'react';
import {directoryCells} from './memberDirectory.js';
import {invitationFixtures} from './invitationsData.js';
import {formatUserTime,localDayKey} from '../../userTime.js';

const recordsKey='virena-local-invitations-v1';
const sidesKey='virena-local-placement-v1';
const empty=[];
const week=7*24*60*60*1000;
let cachedRaw=null,cachedRecords=empty;

function records(){
 const raw=localStorage.getItem(recordsKey);
 if(raw!==cachedRaw){
  cachedRaw=raw;
  try{const value=JSON.parse(raw);cachedRecords=Array.isArray(value)?value:empty;}catch{cachedRecords=empty;}
 }
 return cachedRecords;
}
const subscribe=callback=>{
 window.addEventListener('storage',callback);
 window.addEventListener(recordsKey,callback);
 return ()=>{window.removeEventListener('storage',callback);window.removeEventListener(recordsKey,callback);};
};
export const useInviteRecords=()=>useSyncExternalStore(subscribe,records);
export function readPlacementSides(){
 try{return JSON.parse(localStorage.getItem(sidesKey))||{};}catch{return {};}
}
export function savePlacementSides(sides){localStorage.setItem(sidesKey,JSON.stringify(sides));}
export const isExpired=record=>record.stage==='invited'&&Date.now()-Date.parse(record.createdAt)>=week;
const update=fn=>navigator.locks.request(recordsKey,()=>{
 const current=records(),record=fn(current);
 localStorage.setItem(recordsKey,JSON.stringify([record,...current.filter(r=>r.id!==record.id)]));
 window.dispatchEvent(new Event(recordsKey));
 return record;
});
export const sendLocalInvite=input=>update(current=>{
 const email=input.email.trim().toLowerCase();
 if([...current.filter(r=>!isExpired(r)),...invitationFixtures].some(r=>r.email?.toLowerCase()===email))throw new Error('Для этого email уже есть приглашение или участник.');
 return {...input,email,id:crypto.randomUUID(),createdAt:new Date().toISOString(),stage:'invited',path:null,login:''};
});
export const registerInvite=(id,value)=>update(current=>{
 const record=current.find(r=>r.id===id);
 if(!record||isExpired(record))throw new Error('Срок приглашения истёк. Попросите спонсора прислать новое.');
 if(record.stage!=='invited')return record;
 const login=value.trim().toLowerCase();
 if(!/^[a-z0-9_]{3,30}$/.test(login))throw new Error('Укажите от 3 до 30 латинских букв, цифр или знаков подчёркивания.');
 if([...current,...directoryCells,...invitationFixtures].some(r=>r.login===login))throw new Error('Этот логин уже занят.');
 return {...record,login,stage:'registered',registeredAt:new Date().toISOString()};
});
export const placeAfterPurchase=(id,amount)=>update(current=>{
 const record=current.find(r=>r.id===id);
 if(record?.stage==='placed')return record;
 if(record?.stage!=='registered')throw new Error('Сначала завершите регистрацию.');
 const root=record.sponsor.path||'',side=readPlacementSides()[root]||(root==='R'?'R':'L');
 const occupied=new Set([...directoryCells,...current].map(c=>c.path));
 let path=root+side;
 while(occupied.has(path))path+=side;
 return {...record,path,side,stage:'placed',placedAt:new Date().toISOString(),amount};
});
export const placedCells=records=>records.filter(r=>r.stage==='placed').map(r=>({
 ...r,personal:true,state:'client',rank:0,steps:0,pack:null,counts:[0,0],points:[null,null],invited:0,partners:0,
 registered:localDayKey(r.registeredAt),placed:formatUserTime(r.placedAt,{dateStyle:'short'}),phone:'',lastLogin:'Не указан',purchases:1,purchaseSum:r.amount
}));
