import Disclosure from '../ds/Disclosure.jsx';
import StatusChip from '../ds/StatusChip.jsx';
import React,{useEffect,useRef,useState} from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import interactionPlugin from '@fullcalendar/interaction';
import ruLocale from '@fullcalendar/core/locales/ru';
import Button from './components/CabinetButton.jsx';
import {shareIcon,shareLink} from '../ds/linkActions.js';
import {readNotificationChannels} from './components/notificationData.js';
import {useProfileSession} from './components/profileSession.js';
import wordmark from '../assets/virena-logo.svg';
import eventCover from '../assets/news/online-event.webp';
import calendarCover from '../assets/news/event-calendar.webp';
import Dialog from './components/CabinetDialog.jsx';
import {SegmentedTabs} from '../AuthPrimitives.jsx';
import ToolbarFilters from '../ToolbarFilters.jsx';
import chevron from '../assets/navigation/alt-arrow-right-linear.svg?raw';
import {categories,events,dayKey,addDays,atDay,weekStart,monthGrid,onDay,moveDate,eventDayKey,eventLastDayKey,eventIsPast} from './calendarData.js';
import {zoneLabel} from '../userTime.js';
import './calendar.css';

const names=Object.fromEntries(categories),days=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
const stored=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const dateLabel=d=>d.toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'});
const localClock=new Intl.DateTimeFormat('ru-RU',{timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone,hour:'2-digit',minute:'2-digit'});
const clock=s=>localClock.format(new Date(s));
const viewNames={month:'dayGridMonth',week:'timeGridWeek',day:'timeGridDay',list:'listMonth'};
const mobileQuery='(max-width:767px)';
const calendarTabs=[{value:'month',label:'Месяц'},{value:'week',label:'Неделя'},{value:'day',label:'День'},{value:'list',label:'Список'}];
const highlightDuration=1500;
const calendarPlugins=[dayGridPlugin,timeGridPlugin,listPlugin,interactionPlugin];
function calendarEntry(e,now){
 return {
  id:e.id,title:e.title,allDay:e.allDay,
  start:e.allDay?e.start.slice(0,10):e.start,
  end:e.allDay?e.end.slice(0,10):e.end,
  extendedProps:{cancelled:e.cancelled,category:e.category,tooltip:label(e)},
  classNames:[e.category,e.cancelled?'is-cancelled':'',eventIsPast(e,now)?'is-past':''].filter(Boolean)
 };
}
const googleUrl=e=>{const stamp=s=>new Date(s).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');const u=new URL('https://calendar.google.com/calendar/render');u.search=new URLSearchParams({action:'TEMPLATE',text:e.title,dates:e.allDay?`${e.start.slice(0,10).replaceAll('-','')}/${e.end.slice(0,10).replaceAll('-','')}`:`${stamp(e.start)}/${stamp(e.end)}`,details:e.description||''});return u.href;};
const label=e=>`${e.allDay?'Весь день':clock(e.start)} ${e.cancelled?'Отменено · ':''}${e.title}`;
const categoryName=e=>names[e.category];
export function CalendarDay({day, outside, inWeek, today, selected, categories, onSelect}) {
 return <button type="button" className={outside?'outside':''}
   data-week={inWeek||undefined} aria-current={today?'date':undefined} aria-pressed={selected}
   aria-label={dateLabel(day)} onClick={()=>onSelect(day)}>
   <span className="cal-mini-number">{day.getDate()}
     <span className="cal-mini-marks" aria-hidden="true">
       {categories.slice(0,3).map(category=><i key={category} className={category}/>)}
     </span>
   </span>
 </button>;
}
function monthTitle(d){return d.toLocaleDateString('ru-RU',{month:'long',year:'numeric'}).replace(/\sг\.$/u,'');}
function ics(e){const stamp=s=>new Date(s).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');const esc=s=>s.replaceAll('\\','\\\\').replaceAll(';','\\;').replaceAll(',','\\,').replaceAll('\n','\\n');return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Virena//Calendar//RU','BEGIN:VEVENT',`UID:${e.id}@virena`,`DTSTAMP:${stamp(new Date().toISOString())}`,e.allDay?`DTSTART;VALUE=DATE:${e.start.slice(0,10).replaceAll('-','')}`:`DTSTART:${stamp(e.start)}`,e.allDay?`DTEND;VALUE=DATE:${e.end.slice(0,10).replaceAll('-','')}`:`DTEND:${stamp(e.end)}`,`SUMMARY:${esc(e.title)}`,`DESCRIPTION:${esc(e.description||'')}`,'END:VEVENT','END:VCALENDAR'].join('\r\n');}
export default function CalendarPage({intent='',Shared,db,navigate,scenario="ready",onRetry}){
 const profile=useProfileSession();
 const preference=readNotificationChannels(profile.channels).calendar;
 const channel=preference.includes('Telegram')?'Telegram':preference.includes('Почта')?'Почта':'Кабинет';
 const query=new URLSearchParams(location.search);
 const reviewNow=query.get('calendarReview')==='before-webinar'?'2026-12-04T12:00:00Z':undefined;
 const now=reviewNow?new Date(reviewNow):new Date();
 const initialId=query.get('event')||(intent.startsWith('event:')?intent.slice(6):null),initial=events.find(e=>e.id===initialId);
 const [date,setDate]=useState(()=>initial?atDay(eventDayKey(initial)):now),[mini,setMini]=useState(date);
 const [mobile,setMobile]=useState(()=>matchMedia(mobileQuery).matches);
 useEffect(()=>{
   const media=matchMedia(mobileQuery);
   const resize=e=>setMobile(e.matches);
   media.addEventListener('change',resize);
   return ()=>media.removeEventListener('change',resize);
 },[]);
 const [view,setView]=useState(()=>{const v=new URLSearchParams(location.search).get('calendarView')||stored('virena-calendar-view',null);return Object.hasOwn(viewNames,v)?v:mobile?'list':'month'});
 const mobileMonth=mobile&&view==='month';
 const [selected,setSelected]=useState(()=>{const hidden=stored('virena-calendar-hidden',[]);return categories.map(([id])=>id).filter(id=>!hidden.includes(id));});
 const gumloop=document.documentElement.hasAttribute('data-gumloop-trial');
 const resetCategories=()=>setSelected(categories.map(([id])=>id));
 const [event,setEvent]=useState(initial||null),[missing,setMissing]=useState(!!initialId&&!initial),[dayList,setDayList]=useState(null),[miniOpen,setMiniOpen]=useState(false),[notice,setNotice]=useState(''),[listNotice,setListNotice]=useState('');
 const [reminders,setReminders]=useState(()=>stored('virena-calendar-reminders',{}));
 const [entering,setEntering]=useState(true);
 useEffect(()=>{
  const timer=setTimeout(()=>setEntering(false),420);
  return ()=>clearTimeout(timer);
 },[]);
 const state=entering&&scenario==='ready'?'loading':scenario;
 const loading=state==='loading',partial=state==='partial',empty=state==='empty',error=state==='error';
 const available=partial?events.filter(e=>e.category!=='other'&&e.category!=='briefings'):loading||empty||error?[]:events;
 const openedEvent=available.find(e=>e.id===event?.id);
 const calendarRef=useRef(null),today=now,filtered=available.filter(e=>selected.includes(e.category));
 useEffect(()=>{if(mobile&&view==='week')setView('list');},[mobile,view]);
 useEffect(()=>{localStorage.setItem('virena-calendar-view',JSON.stringify(view));},[view]);
 useEffect(()=>{localStorage.setItem('virena-calendar-hidden',JSON.stringify(categories.map(([id])=>id).filter(id=>!selected.includes(id))));},[selected]);
 useEffect(()=>{calendarRef.current?.getApi().gotoDate(dayKey(date));},[date]);
 useEffect(()=>{calendarRef.current?.getApi().changeView(viewNames[view]);},[view]);
 const selectDate=d=>{setDate(d);setMini(d)};
 const [highlight,setHighlight]=useState(null);
 useEffect(()=>{
   if(!highlight)return;
   const timeout=setTimeout(()=>setHighlight(null),highlightDuration);
   return ()=>clearTimeout(timeout);
 },[highlight]);
 const openDay=d=>{selectDate(d);setDayList(d)};
 const renderMobileDay=info=>{
   const d=info.date;
   return <button type="button" className="cal-month-date" aria-label={dateLabel(d)}
     onClick={e=>{e.stopPropagation();openDay(d)}}>{info.dayNumberText}</button>;
 };
 const pickDate=d=>{
   selectDate(d);
   setMiniOpen(false);
   setHighlight(previous=>({key:dayKey(d),alternate:!previous?.alternate}));
 };
 const highlightClass=({date:cellDate})=>highlight?.key===dayKey(cellDate)
   ? ['cal-picked-day',highlight.alternate?'cal-pulse-a':'cal-pulse-b'] : [];
 const move=n=>selectDate(moveDate(date,view,n));
 const choose=e=>{setDayList(null);setEvent(e);setMissing(false)};
 const displayDays=view==='day'?[date]:Array.from({length:7},(_,i)=>addDays(weekStart(date),i));
 const dateRange=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric'});
 const period=view==='week'?dateRange.formatRange(displayDays[0],displayDays[6]):view==='day'
  ?date.toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long',year:'numeric'}):monthTitle(date);
 const checkbox=db.components.find(c=>c.name==='Boris / Checkbox');
 const filter=(values,onChange)=><div className="cal-filter">
   <div className="cal-filter-head"><h3>События</h3><label><span>Все</span>
     <Shared.Toggle group={checkbox} value={values.length===categories.length} mixed={values.length>0&&values.length<categories.length} ariaLabel="Все события" onChange={()=>onChange(values.length===categories.length?[]:categories.map(([id])=>id))}/>
   </label></div>
   {categories.map(([id,name])=><label className={`cal-filter-category ${id}`} key={id}>
     <span>{name}</span>
     <Shared.Toggle group={checkbox} value={values.includes(id)} ariaLabel={name}
       onChange={checked=>onChange(checked?[...values,id]:values.filter(value=>value!==id))}/>
   </label>)}
 </div>;
 const dateChevron=<span className="finance-date-chevron" aria-hidden="true" dangerouslySetInnerHTML={{__html:chevron.replaceAll('black','currentColor')}}/>;
 const dateArrow=(label,onClick)=><Button Shared={Shared} db={db} tone="Soft" size="32" icon="Auth / Icon / Back" leadingIconContent={dateChevron} label={label} onClick={onClick}/>;
 const eventButton=(e,extra='')=><button key={e.id} className={`cal-event ${e.category} ${e.cancelled?'is-cancelled':''} ${eventIsPast(e,now)?'is-past':''} ${extra}`} title={label(e)} onClick={()=>choose(e)}><span className="cal-event-content"><span className="cal-event-title">{e.cancelled&&<span className="cal-cancelled-label">Отменено · </span>}<strong>{e.title}</strong></span><small>{categoryName(e)}</small></span><span className="cal-event-time">{e.allDay?'Весь день':clock(e.start)}</span><i className="cal-dot" aria-hidden="true"/></button>;
 const weekFrom=dayKey(weekStart(date)),weekTo=dayKey(addDays(weekStart(date),6));
 const miniCalendar=<div className="cal-mini"><div className="finance-period-nav cal-mini-header">{dateArrow('Предыдущий месяц мини-календаря',()=>setMini(moveDate(mini,'month',-1)))}<span>{monthTitle(mini)}</span><span className="inv-next">{dateArrow('Следующий месяц мини-календаря',()=>setMini(moveDate(mini,'month',1)))}</span></div>
   <div className="cal-mini-grid">{days.map(d=><span key={d}>{d}</span>)}{monthGrid(mini).map(d=>{
     const key=dayKey(d),current=key===dayKey(today),chosen=key===dayKey(date);
     const dots=[...new Set(filtered.filter(e=>onDay(e,d)).map(e=>e.category))];
     const inWeek=view==='week'&&key>=weekFrom&&key<=weekTo;
     return <CalendarDay key={key} day={d} outside={d.getMonth()!==mini.getMonth()}
       inWeek={inWeek} today={current} selected={chosen} categories={dots} onSelect={pickDate}/>;
   })}</div></div>;

 const setReminder=(item,feedback)=>{
  const updated={...reminders};
  if(updated[item.id])delete updated[item.id];else updated[item.id]=channel;
  localStorage.setItem('virena-calendar-reminders',JSON.stringify(updated));
  setReminders(updated);
  feedback(updated[item.id]?'Напомним за день и за час до начала':'Напоминание отключено');
 };
 const reminderButton=(item,feedback,iconOnly=false)=><Button Shared={Shared} db={db} size="40" tone={iconOnly?'Ghost':'Soft'}
  icon={iconOnly?'bell-linear':undefined} leadingIcon={iconOnly?undefined:'bell-linear'}
  leadingIconContent={iconOnly?undefined:<Shared.Icon name="bell-linear"/>}
  label={reminders[item.id]?'Отключить напоминание':'Напомнить'} pressed={Boolean(reminders[item.id])}
  onClick={event=>{event.stopPropagation();setReminder(item,feedback);}}/>;
 const timeZoneLabel=new Intl.DateTimeFormat().resolvedOptions().timeZone;
 const changeView=v=>{setDayList(null);setView(v)};
 const download=()=>{const blob=new Blob([ics(event)],{type:'text/calendar;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`${event.id}.ics`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 const share=async()=>{
  const url=new URL(location.href);
  url.searchParams.delete('calendarScenario');
  url.searchParams.set('event',event.id);
  setNotice('');
  try{
   if(await shareLink({title:event.title,url:url.href})==='copied')setNotice('Ссылка скопирована');
  }catch{setNotice('Не удалось поделиться ссылкой')}
 };
 const upcoming=event&&!event.cancelled&&(event.allDay?eventDayKey(event)>dayKey(now):new Date(event.start)>now);
 const eventDates=event&&new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric'}).formatRange(event.allDay?atDay(eventDayKey(event)):new Date(event.start),event.allDay?atDay(eventLastDayKey(event)):new Date(event.end));
 const cardTitle=event&&<>{event.title}{event.cancelled&&' · Отменено'}</>;
 return <section className="calendar-page" aria-label="Календарь мероприятий" data-calendar-state={state}>
  {loading&&<span className="cal-loading-label" role="status">Загружаем календарь</span>}
  <aside className="cal-sidebar" inert={loading}>{miniCalendar}{filter(selected,setSelected)}<img className="cal-brand-art" src={calendarCover} alt=""/></aside>
  <div className="cal-main" aria-busy={loading}><div className="cal-toolbar" inert={loading}><div className="cal-period-title">
    <h2 title={period}>{mobile?<button type="button" className="cal-period-picker" aria-label="Выбрать дату" aria-haspopup="dialog" onClick={()=>setMiniOpen(true)}><span>{period}</span><i aria-hidden="true"/></button>:period}</h2>
   </div>
   <div className="cal-toolbar-actions">
    <div className="cal-period-buttons">{dateArrow('Предыдущий период',()=>move(-1))}<span className="inv-next">{dateArrow('Следующий период',()=>move(1))}</span>
     {!mobile&&<Button Shared={Shared} db={db} size="32" label="Сегодня" onClick={()=>pickDate(today)}/>}
    </div>
    {mobile&&<div className="cal-mobile-tools">
     <Button Shared={Shared} db={db} tone="Ghost" icon="calendar-linear" leadingIconContent={<span aria-hidden="true" className="cal-today-icon">{today.getDate()}</span>} label="Сегодня" onClick={()=>pickDate(today)}/>
     <ToolbarFilters Shared={Shared} db={db} iconOnly label="Фильтр событий" value={selected} onApply={setSelected}>{(draft,setDraft)=>filter(draft,setDraft)}</ToolbarFilters>
    </div>}
    <SegmentedTabs items={mobile?calendarTabs.filter(tab=>tab.value!=='week'):calendarTabs} value={mobile&&view==='week'?'list':view} onChange={changeView} label="Вид календаря" idPrefix="calendar-view-" panelId="calendar-content"/></div></div>
  {partial&&<div className="cal-partial"><p role="status">Часть событий не загрузилась. Показываем доступные события.</p><Button Shared={Shared} db={db} size="40" label="Повторить" onClick={onRetry}/></div>}
  {state==='ready'&&missing&&<p role="status" className="cal-message">Событие не найдено</p>}
  <div className="cal-content-frame">
  {listNotice&&<p className="cal-reminder-status" role="status">{listNotice}</p>}
  <div id="calendar-content" style={{'--cal-highlight-duration':highlightDuration+'ms'}} className={`cal-view-${view}`} inert={loading||error}><FullCalendar ref={calendarRef} plugins={calendarPlugins} now={reviewNow} initialView={viewNames[view]} initialDate={dayKey(date)} locale={ruLocale} timeZone="local" firstDay={1} dayCellContent={mobileMonth?renderMobileDay:undefined} dayCellClassNames={highlightClass} dayHeaderClassNames={highlightClass} dayHeaderContent={info=>{
    if(info.view.type==='dayGridMonth')return info.text;
    return <span className="cal-grid-heading"><span>{days[(info.date.getDay()+6)%7]}</span><b>{info.date.getDate()}</b></span>;
  }} headerToolbar={false} slotEventOverlap={false} height="100%" dayMaxEvents={mobileMonth?2:3} nowIndicator={!loading&&!error} scrollTimeReset={false} scrollTime="08:00:00" allDayText="Весь день" timeHint="Время" eventHint="Событие" eventMinHeight={38} noEventsText="В этом периоде событий нет" moreLinkText="ещё" eventTimeFormat={{hour:'2-digit',minute:'2-digit',hour12:false}} eventDisplay={mobileMonth?'block':'auto'} eventInteractive events={filtered.map(item=>calendarEntry(item,now))} eventClick={info=>choose(available.find(e=>e.id===info.event.id))} dateClick={info=>openDay(atDay(info.dateStr))} eventDidMount={info=>{info.el.title=info.event.extendedProps.tooltip;info.el.setAttribute('aria-label',info.event.extendedProps.tooltip)}} eventContent={info=>{
   if(mobileMonth)return <span className="cal-month-dot" aria-hidden="true"/>;
   const item=available.find(event=>event.id===info.event.id);
   const listed=info.view.type.startsWith('list');
   const canRemind=listed&&item&&!item.cancelled&&Date.parse(item.start)>now;
   return <span className="cal-event-inner"><span className="cal-event-content">
    {info.view.type==='dayGridMonth'&&info.timeText&&<span className="cal-event-time">{info.timeText}{' '}</span>}
    <span className="cal-event-title">{info.event.extendedProps.cancelled&&<span className="cal-cancelled-label">Отменено · </span>}<strong>{info.event.title}</strong></span>
    {listed?<small>{names[info.event.extendedProps.category]}</small>:info.view.type!=='dayGridMonth'&&info.timeText&&<small>{info.timeText}</small>}
   </span>{canRemind&&reminderButton(item,setListNotice,true)}</span>;
  }}/></div>
  {(empty||error||(gumloop&&!loading&&selected.length===0))&&<div className="cal-state-card">
   <strong role="status">{error?'Не удалось загрузить календарь':empty?'Нет запланированных событий':'Все категории событий скрыты'}</strong>
   {error&&<Button Shared={Shared} db={db} size="40" label="Повторить" onClick={onRetry}/>}
   {gumloop&&!empty&&!error&&selected.length===0&&<Button {...{Shared,db}} size="40" label="Показать все события" onClick={resetCategories}/>}
  </div>}
  </div></div>
  {!loading&&miniOpen&&<Dialog Shared={Shared} db={db} title="Выберите дату" onClose={()=>setMiniOpen(false)}>{miniCalendar}</Dialog>}
  {!loading&&!error&&!empty&&dayList&&<Dialog Shared={Shared} db={db} title={dateLabel(dayList)} onClose={()=>setDayList(null)}><div className="cal-dialog-list">{filtered.filter(e=>onDay(e,dayList)).length?filtered.filter(e=>onDay(e,dayList)).map(e=>eventButton(e)):<p>В этот день событий нет</p>}</div></Dialog>}
  {openedEvent&&<Dialog Shared={Shared} db={db} title={cardTitle} className="cal-event-dialog" notification={notice}
    onClose={()=>{setEvent(null);setNotice('')}}
    headerActions={<>{upcoming&&<Button Shared={Shared} db={db} size="40" tone="Ghost" icon="download-minimalistic-linear" label="Скачать .ics" onClick={download}/>}<Button Shared={Shared} db={db} size="40" tone="Ghost" icon={shareIcon} label="Поделиться событием" onClick={share}/></>}>
    <div className="cal-detail">
      <img className="cal-event-cover" alt="" src={event.category==='webinars'?eventCover:calendarCover}/>
      <div className="cal-detail-meta"><StatusChip tone="Neutral" className={`cal-category ${event.category}`}>{categoryName(event)}</StatusChip>{event.format&&<span>{event.format}</span>}</div>
      <div className="cal-detail-when"><strong>{eventDates}</strong><span>{event.allDay?'Весь день':`${clock(event.start)}–${clock(event.end)} (${zoneLabel(new Date(event.start),timeZoneLabel).replace('UTC','GMT')})`}</span></div>
      {event.description&&<p>{event.description}</p>}
      {event.address&&<a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.address)}`} target="_blank" rel="noopener noreferrer">{event.address}</a>}
      {event.speaker&&<p className="cal-detail-speaker">{event.speakerPhoto?<img src={event.speakerPhoto} alt=""/>:<img src={wordmark} alt=""/>} Спикер · {event.speaker}</p>}
      {upcoming&&event.format==='Онлайн'&&<div className="cal-detail-broadcast"><Button Shared={Shared} db={db} size="40" label="Трансляция" disabled={!event.broadcast||Date.parse(event.start)-now>15*60000} href={event.broadcast} target="_blank" rel="noopener noreferrer"/><small>{event.broadcast?'Ссылка станет доступна за 15 мин до начала':'Ссылка на трансляцию пока недоступна'}</small></div>}
      {(upcoming||event.category==='promotions')&&<div className="cal-detail-actions">
        {event.category==='promotions'&&<Button Shared={Shared} db={db} size="40" label="Подробнее об акции" onClick={()=>{setEvent(null);navigate('offers')}}/>}
        {upcoming&&<>
          {reminderButton(event,setNotice)}
          <Button Shared={Shared} db={db} size="40" label="Google Календарь" leadingIcon="calendar-linear" leadingIconContent={<Shared.Icon name="calendar-linear"/>} onClick={()=>window.open(googleUrl(event),'_blank','noopener,noreferrer')}/>
        </>}
      </div>}
      {upcoming&&<Disclosure variant="card" className="cal-reminder-preview" summary="Текст напоминания">
       <p>Telegram · {event.title} · {eventDates}, {event.allDay?'весь день':clock(event.start)}</p>
       <p>Письмо · Напоминание о событии «{event.title}». Начало {eventDates}{event.allDay?'':` в ${clock(event.start)}`}.</p>
      </Disclosure>}
    </div>
  </Dialog>}
 </section>;
}
