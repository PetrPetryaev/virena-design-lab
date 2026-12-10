import {useSyncExternalStore} from 'react';
import {currentCellId,ownedOrderCells} from './commerceData.js';

export const trianglePositions = ['Основная', 'Слева', 'Справа'];
export const triangleStates = {
 partner:{label:'Партнёр', tone:'Success', days:243},
 'partner-no-package':{label:'Без статуса', tone:'Neutral', days:243, attention:'Выберите пакет, чтобы получить статус', action:'Выбрать пакет', page:'shop', intent:'packages'},
 grace:{label:'Льготное окно', tone:'Danger', days:9, attention:'Скоро закончится льготное окно', action:'Продлить активность', page:'shop', intent:'activity'},
 frozen:{label:'Заморожена', tone:'Neutral', attention:'Активность не оплачена', action:'Оплатить активность', page:'shop', intent:'activity'},
 deactivated:{label:'Деактивирована', tone:'Neutral'},
 registered:{label:'На активации', tone:'Info', days:7, attention:'Место не закреплено до первой покупки', action:'Перейти к покупкам', page:'shop'},
 client:{label:'Клиент', tone:'Neutral', attention:'Оплатите активность, чтобы стать партнёром', action:'Стать партнёром', page:'shop', intent:'activity'},
};
export const triangleScenarios = {
 ready:'Три ячейки', free:'Свободное место', occupied:'Место занято', collision:'Место заняли до активации',
 'no-triangle-free':'Без треугольника · есть свободные места',
 'no-triangle-occupied':'Без треугольника · места заняты',
 'no-triangle-client':'Без треугольника · клиент',
 ...Object.fromEntries(Object.entries(triangleStates).map(([key,state])=>[key,state.label])),
 error:'Ошибка загрузки', 'switch-error':'Ошибка перехода в ячейку',
 'open-error':'Ошибка открытия ячейки', 'login-error':'Логин занят', 'transfer-error':'Ошибка перевода', 'statistics-error':'Ошибка загрузки статистики',
};

const roles = ['main','left','right'];
const owned = ownedOrderCells('cells-three').map((cell,index)=>({...cell,role:roles[index],isMain:index===0}));
const fixtures = owned.map((cell,index)=>({
 ...cell,
 state:['partner','grace','partner'][index],
 days:[243,9,178][index],
 pack:['Стандарт','Старт','Стандарт'][index], nextPack:['Премиум','Стандарт','Премиум'][index], untilPack:[320,190,420][index],
 rank:[2,1,1][index], steps:[8,3,5][index], untilRank:[2,7,5][index],
 legs:[[1420,1870],[380,620],[890,1120]][index], team:[[48,19,12],[13,5,4],[21,8,7]][index],
 available:[25,80,40][index], accrued:[440,120,165][index], balance:[1000,130,220][index],
 pulse:[null,40,25][index], month:[120,48,75][index], monthChange:[12,-6,8][index],
 vzr:[null,[27,210],[35,285]][index],
 structure:index===0?[true,false]:null,
}));
const occupied = (index, displaced=false)=>({
 position:trianglePositions[index], unavailable:true, login:index===1?'annavolkova':'mikhail77', displaced,
});

export function getTriangleSlots(scenario='ready'){
 const slots = fixtures.slice();
 if(Object.hasOwn(triangleStates,scenario)){
  slots[0]={...slots[0],state:scenario,days:triangleStates[scenario].days};
 }
 if(['free','occupied','collision','open-error','login-error','no-triangle-free','no-triangle-occupied','no-triangle-client'].includes(scenario)){
  slots[1]={position:trianglePositions[1]};
 }
 if(['occupied','collision','no-triangle-occupied'].includes(scenario)) slots[1]=occupied(1,scenario==='collision');
 if(scenario.startsWith('no-triangle-')){
  slots[2]=scenario==='no-triangle-occupied'?occupied(2):{position:trianglePositions[2]};
 }
 if(scenario==='no-triangle-client') slots[0]={...slots[0],state:'client',days:undefined};
 return slots.map((cell,index)=>({...cell,role:roles[index],isMain:index===0}));
}

export function triangleLoginError(login,slots) {
 if(typeof login!=='string'||!login) return 'Укажите логин';
 if(!/^[a-z0-9]{4,20}$/.test(login)) return 'От 4 до 20 строчных латинских букв и цифр';
 return slots.some(cell=>cell.login===login)?'Логин занят':'';
}

let scenario;
let run;
let slots;
let snapshot;
let placementById;
let noticeTimer;
const listeners = new Set();

const storageKey=()=> 'virena.triangle.'+scenario+(run?':'+run:'');

function readSelection(){
 try{return JSON.parse(sessionStorage.getItem(storageKey()));}
 catch{return null;}
}

function persistSelection(){
 try{
  const {active,cells}=snapshot;
  sessionStorage.setItem(storageKey(),JSON.stringify({
   activeId:active.id,placementById,
   opened:cells.filter(cell=>!cell.isMain).map(({id,login,state})=>({id,login,state})),
  }));
 }catch{/* Selection still works when storage is unavailable. */}
}

function newLowerCell(index,login,state){
 return {...owned[index],login,state,days:state==='registered'?7:state==='partner'?365:undefined,rank:0,steps:0,untilRank:10,legs:[0,0],team:[0,0,0],
  available:0,accrued:0,balance:0,pulse:null,month:0,monthChange:0,vzr:[0,0]};
}

function publish(active,notice=''){
 snapshot = {slots,cells:slots.filter(cell=>cell.id),active,select,open,placementById,setPlacement,notice,scenario,run};
 listeners.forEach(listener=>listener());
}

export function configureTriangle(nextScenario='ready',nextRun=''){
 const normalized=Object.hasOwn(triangleScenarios,nextScenario)?nextScenario:'ready';
 const normalizedRun=typeof nextRun==='string'&&/^[a-z0-9-]{1,48}$/i.test(nextRun)?nextRun:'';
 if(scenario===normalized&&run===normalizedRun) return;
 scenario=normalized;
 run=normalizedRun;
 slots=getTriangleSlots(normalized);
 const saved=readSelection();
 if(saved?.placementById)saved.placementById=Object.fromEntries(Object.entries(saved.placementById).map(([id,side])=>[currentCellId(id),side]));
 placementById=Object.fromEntries(owned.filter(cell=>['L','R'].includes(saved?.placementById?.[cell.id])).map(cell=>[cell.id,saved.placementById[cell.id]]));
 if(Array.isArray(saved?.opened)){
  slots=slots.map((slot,index)=>{
   if(index===0||slot.id||slot.unavailable) return slot;
   const cell=saved.opened.find(cell=>currentCellId(cell?.id)===owned[index].id);
   if(!cell||typeof cell.login!=='string'||triangleLoginError(cell.login,slots)||!['partner','registered','client'].includes(cell.state)) return slot;
   return newLowerCell(index,cell.login,cell.state);
  });
 }
 clearTimeout(noticeTimer);
 publish(slots.find(slot=>slot.id&&slot.id===currentCellId(saved?.activeId))||slots[0]);
}

export function placementForCell(snapshot,cell){
 return snapshot.placementById[cell.id]??(cell.role==='right'?'R':'L');
}

function setPlacement(id,side){
 if(!snapshot.cells.some(cell=>cell.id===id)||!['L','R'].includes(side))return false;
 placementById={...placementById,[id]:side};
 publish(snapshot.active,snapshot.notice);
 persistSelection();
 return true;
}

function select(id){
 const selected=snapshot.cells.find(cell=>cell.id===id);
 if(!selected || scenario==='switch-error'&&selected!==snapshot.active) return false;
 if(selected===snapshot.active) return true;
 clearTimeout(noticeTimer);
 publish(selected,`Вы перешли в ячейку ${selected.login}`);
 persistSelection();
 noticeTimer=setTimeout(()=>publish(snapshot.active),3800);
 return true;
}

function open(position,login){
 const index=slots.findIndex(slot=>slot.position===position&&!slot.id&&!slot.unavailable);
 if(index<1) return 'Это место уже занято';
 if(!['partner','partner-no-package','grace'].includes(slots[0].state)) return 'Открытие ячейки доступно партнёру с оплаченной активностью';
 const error=triangleLoginError(login,slots);
 if(error || scenario==='login-error') return error||'Логин занят';
 if(scenario==='open-error') return 'Не удалось открыть ячейку. Повторите попытку.';
 slots=slots.map((cell,i)=>i===index?newLowerCell(i,login,'registered'):cell);
 publish(snapshot.active);
 persistSelection();
 return '';
}

export function completeTrianglePurchase(purchased) {
 if(scenario!=='no-triangle-free'||!Array.isArray(purchased)||purchased.length!==2||slots.slice(1).some(slot=>slot.id||slot.unavailable)) return false;
 const purchaseState=cell=>(cell.status??cell.state)==='client'?'client':'partner';
 const left=purchased.find(cell=>cell?.role==='left');
 const right=purchased.find(cell=>cell?.role==='right');
 if(!left||!right||left.id!==owned[1].id||right.id!==owned[2].id||
    triangleLoginError(left.login,slots)||triangleLoginError(right.login,slots)||left.login===right.login) return false;
 slots=[slots[0],newLowerCell(1,left.login,purchaseState(left)),newLowerCell(2,right.login,purchaseState(right))];
 publish(snapshot.active);
 persistSelection();
 return true;
}

const params=new URLSearchParams(typeof location==='undefined'?'':location.search);
configureTriangle(params.get('triangleScenario')||'ready',params.get('triangleRun')||'');
const subscribe = listener=>{listeners.add(listener);return ()=>listeners.delete(listener);};
export const getTriangleCells = ()=>snapshot;

export function useTriangleCells(){
 return useSyncExternalStore(subscribe,getTriangleCells,getTriangleCells);
}
