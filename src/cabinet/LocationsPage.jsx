import CatalogSwitch from '../ds/CatalogSwitch.jsx';
import {CopyButton} from '../ds/CopyAction.jsx';
import {shareIcon, shareLink} from '../ds/linkActions.js';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {virenaStreetLayer} from './virena-map-tiles.js';
import pinIcon from '../assets/navigation/map-point-linear.svg';
import CatalogToolbar from '../CatalogToolbar.jsx';
import shopMark from '../assets/navigation/shop-linear.svg?raw';
import serviceMark from '../assets/directory-icons/wrench-outline.svg?raw';
import Button from './components/CabinetButton.jsx';
import CabinetErrorState from './components/CabinetErrorState.jsx';
import EmptyState from '../ds/EmptyState.jsx';
import Dialog from './components/CabinetDialog.jsx';
import GeographyPicker from './components/GeographyPicker.jsx';
import whatsappIcon from '../assets/location-offices/whatsapp.svg?raw';
import logo from '../assets/virena-logo.svg';
import './locations.css';

const showrooms=[
 ['sadovaya','Шоу-рум на Садовой','Россия','Москва','ул. Садовая, 5',[55.768,37.604],'Europe/Moscow',10,21],
 ['mira','Шоу-рум на проспекте Мира','Россия','Москва','просп. Мира, 48',[55.783,37.635],'Europe/Moscow',10,20],
 ['ural','Шоу-рум в Екатеринбурге','Россия','Екатеринбург','ул. Малышева, 51',[56.836,60.612],'Asia/Yekaterinburg',10,20],
 ['almaty','Шоу-рум в Алматы','Казахстан','Алматы','просп. Абая, 44',[43.242,76.93],'Asia/Almaty',11,20],
 ["showrooms-1", "Шоу-рум «Тверская»", "Россия", "Москва", "Тверская ул., 9", [55.7598, 37.6114], "Europe/Moscow", 9, 19, "office-1"],
 ["showrooms-2", "Шоу-рум «Арбат»", "Россия", "Москва", "ул. Арбат, 19", [55.7508, 37.5927], "Europe/Moscow", 10, 20, "office-2"],
 ["showrooms-3", "Шоу-рум «Чистые пруды»", "Россия", "Москва", "Чистопрудный бул., 12", [55.7612, 37.646], "Europe/Moscow", 11, 21, "office-3", [[5,11,21,[14,15]],[1,12,18],[1]]],
 ["showrooms-4", "Шоу-рум «Китай-город»", "Россия", "Москва", "ул. Маросейка, 9", [55.7575, 37.6358], "Europe/Moscow", 9, 19, "office-4"],
 ["showrooms-5", "Шоу-рум «Патриаршие пруды»", "Россия", "Москва", "Малая Бронная ул., 22", [55.7632, 37.5948], "Europe/Moscow", 10, 20, "office-5"],
 ["showrooms-6", "Шоу-рум «Замоскворечье»", "Россия", "Москва", "Пятницкая ул., 31", [55.7406, 37.6277], "Europe/Moscow", 11, 21, "office-6"],
 ["showrooms-7", "Шоу-рум «Павелецкая»", "Россия", "Москва", "Кожевническая ул., 7", [55.7307, 37.6442], "Europe/Moscow", 9, 19, "office-7"],
 ["showrooms-8", "Шоу-рум «Бауманская»", "Россия", "Москва", "Бауманская ул., 33", [55.7723, 37.679], "Europe/Moscow", 10, 20, "office-8"],
 ["showrooms-9", "Шоу-рум «Хамовники»", "Россия", "Москва", "Комсомольский просп., 28", [55.725, 37.5771], "Europe/Moscow", 11, 21, "office-9"],
 ["showrooms-10", "Шоу-рум «Даниловский»", "Россия", "Москва", "Мытная ул., 74", [55.7125, 37.6198], "Europe/Moscow", 9, 19, "office-1"],
 ["showrooms-11", "Шоу-рум «Сокольники»", "Россия", "Москва", "Русаковская ул., 27", [55.7892, 37.678], "Europe/Moscow", 10, 20, "office-2"],
 ["showrooms-12", "Шоу-рум «Аэропорт»", "Россия", "Москва", "Ленинградский просп., 62", [55.8004, 37.5318], "Europe/Moscow", 11, 21, "office-3"],
 ["showrooms-13", "Шоу-рум «Динамо»", "Россия", "Москва", "Ленинградский просп., 36", [55.7914, 37.5593], "Europe/Moscow", 9, 19, "office-4"],
 ["showrooms-14", "Шоу-рум «Фили»", "Россия", "Москва", "Багратионовский проезд, 7", [55.744, 37.4999], "Europe/Moscow", 10, 20, "office-5"],
 ["showrooms-15", "Шоу-рум «ВДНХ»", "Россия", "Москва", "просп. Мира, 119", [55.8288, 37.6339], "Europe/Moscow", 11, 21, "office-6"],
 ["showrooms-16", "Шоу-рум «Измайлово»", "Россия", "Москва", "Измайловское шоссе, 71", [55.7902, 37.7474], "Europe/Moscow", 9, 19, "office-7"],
 ["showrooms-17", "Шоу-рум «Университет»", "Россия", "Москва", "просп. Вернадского, 6", [55.6929, 37.534], "Europe/Moscow", 10, 20, "office-8"],
 ["showrooms-18", "Шоу-рум «Черёмушки»", "Россия", "Москва", "Профсоюзная ул., 56", [55.671, 37.554], "Europe/Moscow", 11, 21, "office-9"],
 ["showrooms-19", "Шоу-рум «Крылатское»", "Россия", "Москва", "Осенний бул., 12", [55.758, 37.409], "Europe/Moscow", 9, 19, "office-1"],
 ["showrooms-20", "Шоу-рум «Митино»", "Россия", "Москва", "Митинская ул., 40", [55.847, 37.361], "Europe/Moscow", 10, 20, "office-2"],
 ["showrooms-21", "Шоу-рум «Бутово»", "Россия", "Москва", "ул. Адмирала Лазарева, 24", [55.544, 37.528], "Europe/Moscow", 11, 21, "office-3"],
 ["showrooms-22", "Шоу-рум «Зеленоград»", "Россия", "Москва", "Центральный просп., 1", [55.992, 37.214], "Europe/Moscow", 9, 19, "office-4"],
 ["showrooms-23", "Шоу-рум «Гостиный двор»", "Россия", "Санкт-Петербург", "Невский просп., 35", [59.933, 30.335], "Europe/Moscow", 10, 20, "office-5"],
 ["showrooms-24", "Шоу-рум «Петроградская»", "Россия", "Санкт-Петербург", "Каменноостровский просп., 42", [59.966, 30.311], "Europe/Moscow", 11, 21, "office-6"],
 ["showrooms-25", "Шоу-рум «Васильевский остров»", "Россия", "Санкт-Петербург", "Средний просп., 36", [59.942, 30.279], "Europe/Moscow", 9, 19, "office-7"],
 ["showrooms-26", "Шоу-рум «Центр»", "Россия", "Екатеринбург", "просп. Ленина, 38", [56.838, 60.607], "Asia/Yekaterinburg", 10, 20, "office-8"],
 ["showrooms-27", "Шоу-рум «Кремлёвская»", "Россия", "Казань", "Кремлёвская ул., 19", [55.793, 49.114], "Europe/Moscow", 11, 21, "office-9"],
 ["showrooms-28", "Шоу-рум «Суконная слобода»", "Россия", "Казань", "Петербургская ул., 50", [55.779, 49.137], "Europe/Moscow", 9, 19, "office-1"],
 ["showrooms-29", "Шоу-рум «Красный проспект»", "Россия", "Новосибирск", "Красный просп., 43", [55.034, 82.92], "Asia/Novosibirsk", 10, 20, "office-2"],
 ["showrooms-30", "Шоу-рум «Панфилова»", "Казахстан", "Алматы", "ул. Панфилова, 102", [43.256, 76.944], "Asia/Almaty", 11, 21, "office-3"],
];
const serviceCenters=[
 ['moscow-service','Сервисный центр в Москве','Россия','Москва','ул. Сущёвский Вал, 18',[55.793,37.606],'Europe/Moscow',10,19],
 ['ural-service','Сервисный центр в Екатеринбурге','Россия','Екатеринбург','ул. Белинского, 86',[56.822,60.617],'Asia/Yekaterinburg',10,19],
 ['almaty-service','Сервисный центр в Алматы','Казахстан','Алматы','ул. Тимирязева, 42',[43.224,76.905],'Asia/Almaty',10,18],
 ["serviceCenters-1", "Сервисный центр «Лубянка»", "Россия", "Москва", "ул. Большая Лубянка, 12", [55.762, 37.629], "Europe/Moscow", 9, 19, "office-1"],
 ["serviceCenters-2", "Сервисный центр «Полянка»", "Россия", "Москва", "ул. Большая Полянка, 21", [55.737, 37.619], "Europe/Moscow", 10, 20, "office-2"],
 ["serviceCenters-3", "Сервисный центр «Курская»", "Россия", "Москва", "Нижний Сусальный пер., 5", [55.761, 37.664], "Europe/Moscow", 11, 21, "office-3"],
 ["serviceCenters-4", "Сервисный центр «Белорусская»", "Россия", "Москва", "Лесная ул., 5", [55.777, 37.585], "Europe/Moscow", 9, 19, "office-4"],
 ["serviceCenters-5", "Сервисный центр «Пресня»", "Россия", "Москва", "ул. Красная Пресня, 28", [55.762, 37.566], "Europe/Moscow", 10, 20, "office-5"],
 ["serviceCenters-6", "Сервисный центр «Автозаводская»", "Россия", "Москва", "Автозаводская ул., 16", [55.705, 37.65], "Europe/Moscow", 11, 21, "office-6"],
 ["serviceCenters-7", "Сервисный центр «Таганская»", "Россия", "Москва", "Марксистская ул., 20", [55.738, 37.661], "Europe/Moscow", 9, 19, "office-7"],
 ["serviceCenters-8", "Сервисный центр «Тушино»", "Россия", "Москва", "ул. Свободы, 32", [55.838, 37.453], "Europe/Moscow", 10, 20, "office-8"],
 ["serviceCenters-9", "Сервисный центр «Отрадное»", "Россия", "Москва", "ул. Декабристов, 12", [55.865, 37.605], "Europe/Moscow", 11, 21, "office-9"],
 ["serviceCenters-10", "Сервисный центр «Ясенево»", "Россия", "Москва", "Новоясеневский просп., 7", [55.608, 37.533], "Europe/Moscow", 9, 19, "office-1"],
 ["serviceCenters-11", "Сервисный центр «Лиговский»", "Россия", "Санкт-Петербург", "Лиговский просп., 54", [59.924, 30.359], "Europe/Moscow", 10, 20, "office-2"],
 ["serviceCenters-12", "Сервисный центр «Козья слобода»", "Россия", "Казань", "ул. Декабристов, 85", [55.819, 49.095], "Europe/Moscow", 11, 21, "office-3"],
 ["serviceCenters-13", "Сервисный центр «Центр»", "Россия", "Новосибирск", "Советская ул., 28", [55.032, 82.915], "Asia/Novosibirsk", 9, 19, "office-4"],
 ["serviceCenters-14", "Сервисный центр «ВИЗ»", "Россия", "Екатеринбург", "ул. Татищева, 49", [56.836, 60.555], "Asia/Yekaterinburg", 10, 20, "office-5"],
];
// Local contact fixtures use fictional-use phone numbers and reserved example addresses.
const contactsById={
 sadovaya:{phone:'+1 202 555 0142',whatsapp:'+12025550142',email:'sadovaya@example.com'},
 mira:{phone:'+1 202 555 0143'},
 'moscow-service':{email:'service@example.com'},
};
const asPlace=([id,name,country,city,address,point,timezone,opens,closes,photo,schedule=[[7,opens,closes]]])=>({id,name,country,city,address,point,timezone,photo,schedule,contacts:contactsById[id]});
// These sample offices offer both sales and service at the same address.
const europeanOffices=[
 ["austria", "Австрия", "Вена", "Kärntner Straße 12", [48.2058, 16.3716], "Europe/Vienna", "office-1"],
 ["czechia", "Чехия", "Прага", "Národní 18", [50.0814, 14.4174], "Europe/Prague", "office-2"],
 ["estonia", "Эстония", "Таллин", "Pärnu maantee 10", [59.4334, 24.7471], "Europe/Tallinn", "office-3"],
 ["latvia", "Латвия", "Рига", "Brīvības iela 42", [56.9542, 24.117], "Europe/Riga", "office-4"],
 ["finland", "Финляндия", "Хельсинки", "Aleksanterinkatu 21", [60.1685, 24.945], "Europe/Helsinki", "office-5"],
 ["germany-berlin", "Германия", "Берлин", "Friedrichstraße 68", [52.5129, 13.389], "Europe/Berlin", "office-6"],
 ["germany-hamburg", "Германия", "Гамбург", "Neuer Wall 18", [53.552, 9.991], "Europe/Berlin", "office-7"],
 ["france-paris", "Франция", "Париж", "Rue de Rivoli 92", [48.8592, 2.3475], "Europe/Paris", "office-8"],
 ["france-lyon", "Франция", "Лион", "Rue de la République 30", [45.7628, 4.8358], "Europe/Paris", "office-9"],
 ["france-lille", "Франция", "Лилль", "Rue Nationale 24", [50.636, 3.0605], "Europe/Paris", "office-1"],
 ["italy-rome", "Италия", "Рим", "Via del Corso 85", [41.9065, 12.479], "Europe/Rome", "office-2"],
 ["italy-milan", "Италия", "Милан", "Via Torino 20", [45.4626, 9.1858], "Europe/Rome", "office-3"],
 ["italy-turin", "Италия", "Турин", "Via Roma 34", [45.0686, 7.6825], "Europe/Rome", "office-4"],
];
const offices=europeanOffices.map(([id,country,city,address,point,timezone,photo])=>({
 ...asPlace(['showroom-'+id,'Шоу-рум · '+city,country,city,address,point,timezone,10,19,photo]),hasService:true
}));
const allPlaces=[...showrooms.map(asPlace),...offices,...serviceCenters.map(row=>({...asPlace(row),hasService:true,serviceOnly:true}))];
const servicePlaces=allPlaces.filter(place=>place.hasService);
const cityCountries=new Map(allPlaces.map(place=>[place.city,place.country]));
const mobile='(max-width: 700px)';
const emptyFilter={country:'',city:''};
const plural=new Intl.PluralRules('ru');
const pad=(time)=>String(time).padStart(2,'0')+':00';
const pointIcon={showroom:shopMark.replaceAll('"black"','"currentColor"'),service:serviceMark.replaceAll('"black"','"currentColor"')};
const photos=import.meta.glob('../assets/location-offices/*.jpg',{eager:true,import:'default',query:'?url'});

function PlacePhoto({place}){
 const photo=photos[`../assets/location-offices/${place.photo||place.id}.jpg`];
 return <span className="locations-cover" data-photo={Boolean(photo)}>
  <img src={photo||logo} alt="" loading="lazy"/>
 </span>;
}

const dayNames=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
const weekdays=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
function hours(place,now){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:place.timezone,weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now);
 const {weekday,hour,minute}=Object.fromEntries(parts.map(({type,value})=>[type,value]));
 const today=weekdays.indexOf(weekday);
 const days=place.schedule.flatMap(group=>Array(group[0]).fill(group));
 const [,opens,closes,pause]=days[today];
 const time=Number(hour)*60+Number(minute);
 const remaining=closes*60-time;
 if(pause&&time>=pause[0]*60&&time<pause[1]*60)return {status:`Перерыв · до ${pad(pause[1])}`,tone:'closed'};
 if(time>=opens*60&&remaining>0){
  return remaining<=30?{status:`Закрывается через ${remaining} мин`,tone:'soon'}:{status:`Открыто · до ${pad(closes)}`,tone:'open'};
 }
 for(let offset=0;offset<=7;offset++){
  const index=(today+offset)%7;
  const start=days[index][1];
  if(start==null||(!offset&&time>=start*60))continue;
  const when=offset===0?'сегодня':offset===1?'завтра':dayNames[index].toLowerCase();
  return {status:`Закрыто · откроется ${when} в ${pad(start)}`,tone:'closed'};
 }
 return {status:'Закрыто',tone:'closed'};
}

function Schedule({groups}){
 let end=0;
 return <dl className="locations-schedule" aria-label="График работы">{groups.map(([count,opens,closes,pause])=>{
  const first=end;
  end+=count;
  const label=count===7?'Ежедневно':count===1?dayNames[first]:dayNames[first]+'–'+dayNames[end-1];
  return <div key={first}><dt>{label}</dt><dd>{opens==null?'Выходной':pad(opens)+'–'+pad(closes)}{pause&&<small>Перерыв {pad(pause[0])}–{pad(pause[1])}</small>}</dd></div>;
 })}</dl>;
}

function PlaceActions({place,ui,notify}){
 const contacts=place.contacts;
 const phone=contacts?.phone?.replace(/[^+0-9]/g,'');
 const fullAddress=[place.country,place.city,place.address].join(', ');
 async function copyAddress(){
  try{await navigator.clipboard.writeText(fullAddress);notify('Адрес скопирован');}
  catch{notify('Не удалось скопировать адрес');}
 }
 async function copyPhone(){
  try{await navigator.clipboard.writeText(phone);notify('Номер скопирован');}
  catch{notify('Не удалось скопировать. Выделите номер и скопируйте его вручную.');}
 }
 return <div className="locations-details-body"><div className="locations-card-actions"><span className="locations-route-address">{place.city}, {place.address}</span><div className="locations-route-buttons">
   <CopyButton {...ui} label="Скопировать адрес" onClick={copyAddress}/>
   <Button {...ui} size="40" tone="Primary" label="Маршрут" onClick={()=>window.open(`https://yandex.ru/maps/?rtext=~${place.point.join(',')}&rtt=auto`,'_blank','noopener,noreferrer')}/>
   </div>
  </div>
  <section className="locations-hours"><h3>Часы работы</h3><Schedule groups={place.schedule}/></section>
  {(phone||contacts?.whatsapp||contacts?.email)&&<section className="locations-contacts" aria-label="Контакты точки">
  <h3>Контакты</h3>
  {phone&&<div><Button {...ui} size="40" href={'tel:'+phone} ariaLabel={'Позвонить: '+contacts.phone} label={contacts.phone} leadingIconContent={<ui.Shared.Icon name="phone-linear"/>}/><CopyButton {...ui} label="Скопировать номер" onClick={copyPhone}/></div>}
  {contacts.whatsapp&&<Button {...ui} size="40" href={'https://wa.me/'+contacts.whatsapp.replace(/[^0-9]/g,'')} target="_blank" rel="noopener noreferrer" label="Написать в WhatsApp" leadingIconContent={<span className="locations-whatsapp-icon" aria-hidden="true" dangerouslySetInnerHTML={{__html:whatsappIcon}}/>}/>}
  {contacts.email&&<Button {...ui} size="40" href={'mailto:'+contacts.email} label={contacts.email} leadingIconContent={<ui.Shared.Icon name="letter-linear"/>}/>}
 </section>}
 </div>;
}

function ServiceLabel({Shared}){
 return <span className="locations-service-label"><Shared.Icon name="wrench-outline"/>Есть сервис</span>;
}

function PlaceDetails({place,now,ui,notify}){
 const {status,tone}=hours(place,now);
 return <>
   {place.hasService&&!place.serviceOnly&&<ServiceLabel Shared={ui.Shared}/>}
   <p className="locations-place-region">{place.city}, {place.country}</p>
   <p className="locations-status" data-tone={tone}><span/>{status}</p>
  <PlaceActions key={place.id} {...{place,ui,notify}}/>
 </>;
}

function LocationMap({items,selected,onSelect,service,narrow,camera,focusRequest,now}){
 const surface=useRef(null),map=useRef(null),select=useRef(onSelect);
 const [tilesUnavailable,setTilesUnavailable]=useState(false);
 function setOverview(instance){
  if(items.length)instance.fitBounds(items.map(place=>place.point),{padding:[56,56],maxZoom:items.length===1?15:12,animate:false});
  else instance.setView([55.753,37.622],10);
 }
 const previousItems=useRef(null);
 const previousSelection=useRef(null);
 const tileLayer=useRef(null);
 const tileReady=useRef(false);
 const focusedMarker=useRef(null);
 select.current=onSelect;
 useEffect(()=>{
  const instance=L.map(surface.current);
  const initialPlace=narrow&&items.find(place=>place.id===selected);
  if(camera.current?.items===items)instance.setView(camera.current.center,camera.current.zoom,{animate:false});
  else if(initialPlace)instance.setView(initialPlace.point,10);
  else setOverview(instance);
  previousItems.current=items;
  map.current=instance;
  const tiles=virenaStreetLayer().addTo(instance);
  tileLayer.current=tiles;
  tiles.on('tileerror',()=>setTilesUnavailable(true));
  tiles.on('tileload',()=>{tileReady.current=true;setTilesUnavailable(false);});
  const resize=new ResizeObserver(()=>instance.invalidateSize({pan:false}));
  resize.observe(surface.current);
  return()=>{camera.current={items:previousItems.current,center:instance.getCenter(),zoom:instance.getZoom()};resize.disconnect();instance.remove();};
 },[]);
 useEffect(()=>{
  const instance=map.current;
  if(previousItems.current===items)return;
  setOverview(instance);
  previousItems.current=items;
 },[items]);
 useEffect(()=>{
  const place=items.find(item=>item.id===selected);
  const instance=map.current;
  const wasSelected=previousSelection.current;
  previousSelection.current=place?.id;
  if(!place){
   if(wasSelected){instance.stop();setOverview(instance);}
   return;
  }
  const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const focus=()=>{
   instance.stop();
   const zoom=Math.max(instance.getZoom(),15);
   let verticalOffset=0;
   if(narrow){
    instance.invalidateSize({pan:false,animate:false});
    const bounds=surface.current.getBoundingClientRect();
    const sheet=surface.current.closest('.locations-page')?.querySelector('.locations-point-sheet');
    const visibleTop=Math.max(0,bounds.top);
    const visibleBottom=Math.min(bounds.bottom,innerHeight-(sheet?.offsetHeight||innerHeight*.49));
    const markerY=Math.max(24,(visibleTop+visibleBottom)/2-bounds.top);
    verticalOffset=Math.round(instance.getSize().y/2-markerY);
   }
   const target=instance.unproject(instance.project(place.point,zoom).add([0,verticalOffset]),zoom);
   if(motion)instance.flyTo(target,zoom,{duration:.65});
   else instance.setView(target,zoom,{animate:false});
  };
  if(!narrow){focus();return;}
  if(!motion||tileReady.current){
   const frame=requestAnimationFrame(focus);
   return()=>cancelAnimationFrame(frame);
  }
  const tiles=tileLayer.current;
  const start=()=>{clearTimeout(timeout);tiles.off('tileload',start);focus();};
  const timeout=setTimeout(start,1800);
  tiles.on('tileload',start);
  return()=>{clearTimeout(timeout);tiles.off('tileload',start);};
 },[items,selected,narrow,focusRequest]);
 useEffect(()=>{
  const instance=map.current,layer=L.layerGroup().addTo(instance);
  let previousZoom=instance.getZoom();
  let anchors=new Map();
  function draw(){
   const zoom=instance.getZoom();
   const expand=zoom>previousZoom&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
   const previousAnchors=anchors;
   previousZoom=zoom;
   anchors=new Map();
   const focusedPoint=!narrow&&(document.activeElement?.dataset.locationMarker||focusedMarker.current);
   focusedMarker.current=null;
   layer.clearLayers();
   const clusters=[];
   for(const place of items){
    const pixel=instance.project(place.point);
    const group=place.id!==selected&&clusters.find(cluster=>cluster.places[0].id!==selected&&cluster.pixel.distanceTo(pixel)<42);
    if(group)group.places.push(place);
    else clusters.push({pixel,places:[place]});
   }
   for(const {places} of clusters){
    const place=places[0], active=place.id===selected, clustered=places.length>1;
    const title=clustered?`Точек на карте: ${places.length}`:place.name;
    const icon=L.divIcon({className:`locations-marker ${active?'is-selected':''} ${clustered?'is-cluster':''}`,html:clustered?String(places.length):pointIcon[place.serviceOnly||service?'service':'showroom'],iconSize:[40,40],iconAnchor:[20,20]});
    const marker=L.marker(place.point,{icon,title,zIndexOffset:active?1000:0,autoPanOnFocus:!active}).addTo(layer);
    if(active){
     const card=document.createElement('div');
     const name=document.createElement('strong');
     name.textContent=place.name;
     const address=document.createElement('span');
     address.textContent=place.address;
     const status=document.createElement('span');
     status.textContent=hours(place,now).status;
     card.append(name,address,status);
     marker.bindTooltip(card,{permanent:true,direction:'top',offset:[0,-22],className:'locations-map-card',opacity:1});
    }
    const element=marker.getElement();
    for(const member of places)anchors.set(member.id,place.point);
    const origin=previousAnchors.get(place.id);
    if(expand&&origin&&origin!==place.point){
     const delta=instance.project(origin,zoom).subtract(instance.project(place.point,zoom));
     element.animate([{translate:`${delta.x}px ${delta.y}px`},{translate:'0px 0px'}],{duration:280,easing:'ease-out'});
    }
    element?.setAttribute('aria-label',title);
    if(!clustered&&element){
     element.dataset.locationMarker=place.id;
     element.setAttribute('aria-pressed',String(active));
     if(place.id===focusedPoint)element.focus({preventScroll:true});
    }
    const activate=()=>{
     if(!clustered){select.current(place.id);return;}
     instance.stop();
     instance.fitBounds(places.map(item=>item.point),{padding:[64,64],maxZoom:17,animate:!matchMedia('(prefers-reduced-motion: reduce)').matches});
    };
    marker.on('click',activate);
    element?.addEventListener('keydown',event=>{
     if(event.key!==' '&&event.code!=='Space'&&event.key!=='Enter')return;
     event.preventDefault();
     event.stopPropagation();
     if(!event.repeat)activate();
    });
   }
  }
  draw();
  instance.on('zoomend',draw);
  return()=>{focusedMarker.current=document.activeElement?.dataset.locationMarker;instance.off('zoomend',draw);layer.remove();};
 },[items,selected,service,narrow,now]);
 return <><div className="locations-map-surface" role="region" aria-label="Карта точек Virena" ref={surface}/>{tilesUnavailable&&<p className="locations-map-warning" role="status">Не удалось загрузить подложку карты. Адреса доступны в списке.</p>}</>;
}

export default function LocationsPage({Shared,db,service=false,navigate,scenario}){
 const params=new URLSearchParams(location.search);
 const places=service?servicePlaces:allPlaces;
 const pointId=params.get('point')?.replace(/^service-(?=[a-z])/, 'showroom-');
 const ui={Shared,db};
 const [state,setState]=useState(()=>scenario||params.get('locationsState')||'ready');
 const [view,setView]=useState(()=>params.get('view')==='list'?'list':params.get('view')==='map'||params.has('point')||!matchMedia(mobile).matches?'map':'list');
 const [coords,setCoords]=useState(null),[locating,setLocating]=useState(false),[geoError,setGeoError]=useState('');
 const [limit,setLimit]=useState(12);
 const [filter,setFilter]=useState(()=>{
  const explicit=['city','country','point','radius'].some(key=>params.has(key));
  const selectedPoint=places.find(place=>place.id===pointId);
  const city=selectedPoint?.city||(explicit?params.get('city')||'':'Москва');
  const country=selectedPoint?.country||params.get('country')||'';
  return {country,city};
 });
 const [selected,setSelected]=useState(()=>pointId||'');
 const [geographyOpen,setGeographyOpen]=useState(false);
 const [focusRequest,requestFocus]=useState(0);
 const [notice,setNotice]=useState('');
 const noticeTimer=useRef();
 const notify=message=>{setNotice(message);clearTimeout(noticeTimer.current);noticeTimer.current=setTimeout(()=>setNotice(''),3000);};
 useEffect(()=>()=>clearTimeout(noticeTimer.current),[]);
 const [now,setNow]=useState(Date.now);
 const [narrow,setNarrow]=useState(()=>matchMedia(mobile).matches);
 const retry=useRef();
 const mapPanel=useRef();
 const resultList=useRef(null);
 const camera=useRef(null);
 const listScroll=useRef(null);
 useEffect(()=>{
  const media=matchMedia(mobile),resize=event=>setNarrow(event.matches);
  const tick=setInterval(()=>setNow(Date.now()),60000);
  media.addEventListener('change',resize);
  return()=>{media.removeEventListener('change',resize);clearInterval(tick);clearTimeout(retry.current);};
 },[]);
 const items=useMemo(()=>{
  const filtered=places.filter(place=>(!filter.country||place.country===filter.country)&&(!filter.city||place.city===filter.city));
  if(!coords)return filtered;
  return filtered.map(place=>({...place,distance:L.latLng(coords).distanceTo(place.point)})).sort((a,b)=>a.distance-b.distance);
 },[places,filter,coords]);
 const active=items.find(place=>place.id===selected);
 useEffect(()=>{
  if(narrow||!active||!resultList.current)return;
  const list=resultList.current;
  const row=list.querySelector('[data-active=true]');
  if(!row)return;
  const bounds=list.getBoundingClientRect(),item=row.getBoundingClientRect();
  const offset=item.top<bounds.top?item.top-bounds.top:Math.max(0,item.bottom-bounds.bottom);
  if(offset)list.scrollBy({top:offset,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});

 },[narrow,active]);
 const showMap=view==='map';
 const showList=!narrow||view==='list';
 useEffect(()=>{
  if(narrow&&view==='map'&&active)mapPanel.current?.scrollIntoView({block:'nearest'});
 },[narrow,view,active,focusRequest]);
 const groups=new Map();
 for(const place of items.slice(0,limit)){
  const group=coords?'':filter.country?place.city:place.country;
  if(!groups.has(group))groups.set(group,[]);
  groups.get(group).push(place);
 }
 const countWords={one:'Найдена {n} точка',few:'Найдено {n} точки',many:'Найдено {n} точек'};
 const count=(countWords[plural.select(items.length)]||countWords.many).replace('{n}',items.length);
 function clearSelection(){setSelected('');}
 function setRegion(value){setFilter(value);setLimit(12);clearSelection();}
 function findNearby(){
  if(coords){setCoords(null);setGeoError('');return;}
  if(!navigator.geolocation){setGeoError('Геолокация недоступна. Выберите город вручную.');return;}
  setLocating(true);setGeoError('');
  navigator.geolocation.getCurrentPosition(({coords:{latitude,longitude}})=>{
   setCoords([latitude,longitude]);setLocating(false);setRegion(emptyFilter);
  },error=>{
   setLocating(false);
   if(error.code!==1)setGeoError('Не удалось определить местоположение. Попробуйте ещё раз.');
  },{timeout:8000,maximumAge:60000});
 }
 async function shareList(){
  const url=new URL(location.href);
  url.search=new URLSearchParams({tab:'cabinet',page:'locations',view,country:filter.country,city:filter.city});
  if(service)url.searchParams.set('intent','service');
  try{if(await shareLink({title:service?'Сервисные центры':'Шоу-румы',url:url.href})==='copied')notify('Ссылка на список скопирована');}
  catch{notify('Не удалось поделиться ссылкой');}
 }
 const selectedCountry=filter.city?cityCountries.get(filter.city)||filter.country:filter.country;
 const geographyLabel=[filter.city,selectedCountry].filter(Boolean).join(', ')||'Все страны';
 function changeGeography(country,city){
  if(city===filter.city&&country===selectedCountry)return;
  setRegion({country,city});
 }
 function selectPoint(id){setSelected(id);requestFocus(value=>value+1);}
 function showOnMap(id){
  const scrollBox=resultList.current?.closest('.cab-main');
  listScroll.current=scrollBox?.scrollTop;
  setView('map');selectPoint(id);
 }
 function toggleMobileView(){
  if(view==='list'){
   listScroll.current=resultList.current?.closest('.cab-main')?.scrollTop;
   setView('map');
  }else{
   setView('list');
   requestAnimationFrame(()=>{
    const scrollBox=resultList.current?.closest('.cab-main');
    if(scrollBox&&listScroll.current!=null)scrollBox.scrollTop=listScroll.current;
   });
  }
  setSelected('');
 }
 async function share(place){
  const url=new URL(location.href);
  url.search=new URLSearchParams({tab:'cabinet',page:'locations',point:place.id,view:'map',city:place.city});
  if(service)url.searchParams.set('intent','service');
  try{
   if(await shareLink({title:place.name,text:place.city+', '+place.address,url:url.href})==='copied')notify('Ссылка на точку скопирована');
  }catch(error){if(error.name!=='AbortError')notify('Не удалось отправить ссылку на точку');}
 }
 const reset=()=>setRegion(emptyFilter);
 const hasFilters=Boolean(filter.country||filter.city);
 const gumloop=document.documentElement.hasAttribute('data-gumloop-trial');
 const noun=service?'точек с сервисом':'точек';
 function changeService(enabled){
  if(enabled&&!active?.hasService)clearSelection();
  navigate?.('locations',enabled?'service':'');
 }
 return <section className="locations-page genealogy">
  <CatalogToolbar {...ui} leading={<CatalogSwitch {...ui} value={service} onChange={changeService} label="Есть сервис"/>} actions={<>
    <Button {...ui} size="40" label={locating?'Определяем местоположение…':'Рядом со мной'} pressed={Boolean(coords)} disabled={locating} onClick={findNearby}/>
    <Button {...ui} size="40" icon={shareIcon} label="Поделиться списком" onClick={shareList}/>
    <div className="locations-city">
     <Shared.Button group={db.components.find(component=>component.name==='Boris / Button')} choice={{Tone:'Soft',Size:'40'}}
      label={geographyLabel} ariaLabel={`Выбрать страну или город. ${geographyLabel}`} ariaExpanded={geographyOpen}
      iconContent={<span aria-hidden="true" className="cab-solar-icon" style={{maskImage:'url('+JSON.stringify(pinIcon)+')'}}/>} onClick={event=>{event.currentTarget.focus({preventScroll:true});setGeographyOpen(true);}}/>
     {geographyOpen&&<GeographyPicker {...ui} places={places} value={filter} allowAll onSelect={changeGeography} onClose={()=>setGeographyOpen(false)}/>}
    </div>
   </>}/>
  {geoError&&<p className="locations-geo-error" role="alert">{geoError}</p>}
  {state==='error'?<CabinetErrorState {...ui} illustration="locations" title="Не удалось загрузить точки" onRetry={()=>{setState('loading');retry.current=setTimeout(()=>setState('ready'),350);}}/>
   :state==='empty'||(state!=='loading'&&!items.length)?<EmptyState className="cab-placeholder" role="status" illustration={state==='empty'?'locations':'search'} title={state==='empty'?`${service?'Сервисные центры':'Шоу-румы'} скоро появятся`:`По выбранным условиям пока нет ${noun}`}>
    {hasFilters&&state!=='empty'&&<Button {...ui} label="Сбросить фильтры" onClick={reset}/>}
   </EmptyState>
   :<>
    <div className="locations-result-bar">
     {state==='loading'?<span className="locations-skeleton-count" role="status" aria-label="Загрузка точек"/>:
      <p className="locations-result" role="status">{count}</p>}
     {(!gumloop||!showList||!showMap)&&<Button {...ui} label={view==='map'?'Показать список':'Показать карту'} size="40" onClick={toggleMobileView}/>}
    </div>
    <div className="locations-results" aria-busy={state==='loading'?'true':undefined}>
     {showMap&&<div className="locations-map" ref={mapPanel}>
      {state==='loading'?<div className="locations-skeleton-map" aria-hidden="true"/>:<>
       <LocationMap {...{items,selected,service,narrow,camera,focusRequest,now}} onSelect={selectPoint}/>
      </>}
     </div>}
     {showList&&<div className="locations-list" ref={resultList} role="region" aria-label={service?'Список сервисных центров':'Список точек'}>
      {state==='loading'?Array.from({length:6},(_,i)=><div className="locations-card locations-skeleton-card" key={i} aria-hidden="true">
       <span/><div><span/><span/><span/></div>
      </div>):Array.from(groups).map(([group,groupItems])=><section className="locations-group" key={group}>
       {group&&groups.size>1&&!filter.city&&<h2>{group} · {groupItems.length}</h2>}
       {groupItems.map(place=>{const {status,tone}=hours(place,now);return <article className="locations-card" data-surface="white" key={place.id} data-active={!narrow&&place.id===selected}>
         <div className="locations-card-head"><button className="locations-card-select" type="button" aria-expanded={narrow?undefined:place.id===selected} aria-current={!narrow&&place.id===selected?'location':undefined}
          aria-label={`${place.name} · ${place.id===selected?'Вернуться к обзору карты':'Показать на карте'}`}
          onClick={()=>narrow?showOnMap(place.id):selected===place.id?clearSelection():selectPoint(place.id)}>
          <PlacePhoto place={place}/>
          <span className="locations-card-summary">
           <strong>{place.name}</strong>
           {place.hasService&&!place.serviceOnly&&<ServiceLabel Shared={Shared}/>}
           {(narrow||place.id!==selected)&&<span>{filter.city?place.address:place.city+', '+place.address}</span>}
           <span className="locations-status" data-tone={tone}><span/>{status}</span>
           {Number.isFinite(place.distance)&&<span>{new Intl.NumberFormat('ru-RU',{maximumFractionDigits:1}).format(place.distance/1000)} км</span>}
          </span>
         </button>
         {view==='list'&&<Button {...ui} size="40" label="На карте" onClick={()=>showOnMap(place.id)}/>}
         {!narrow&&view==='map'&&place.id===selected&&<Button {...ui} size="40" icon={shareIcon} label="Поделиться точкой" onClick={()=>share(place)}/>}</div>
         {!narrow&&place.id===selected&&<div className="locations-row-actions">
          <PlaceActions place={place} ui={ui} notify={notify}/>
         </div>}
       </article>;})}
      </section>)}
      {state==='ready'&&<div className="locations-list-pagination">
       <span>Показано {Math.min(limit,items.length)} из {items.length}</span>
       {limit<items.length&&<Button {...ui} size="40" label="Показать ещё" onClick={()=>setLimit(value=>value+12)}/>}
      </div>}
     </div>}
    </div>
   </>}
  {narrow&&view==='map'&&active&&state==='ready'&&<Dialog {...ui} title={active.name} className="locations-point-sheet" notification={notice} headerActions={<Button {...ui} size="40" icon={shareIcon} label="Поделиться точкой" onClick={()=>share(active)}/>} onClose={()=>setSelected('')}>
   <PlacePhoto place={active}/><PlaceDetails place={active} {...{now,ui,notify}}/>
  </Dialog>}
  {notice&&!(narrow&&view==='map'&&active&&state==='ready')&&createPortal(<div className="auth-toast" role="status">{notice}</div>,document.body)}
 </section>;
}
