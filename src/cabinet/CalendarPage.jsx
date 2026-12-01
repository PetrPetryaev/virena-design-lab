import React,{useEffect,useRef,useState} from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import interactionPlugin from '@fullcalendar/interaction';
import ruLocale from '@fullcalendar/core/locales/ru';
import Button from './components/CabinetButton.jsx';
import {shareIcon,shareLink} from '../ds/linkActions.js';
import Dialog from './components/CabinetDialog.jsx';
import {SegmentedTabs} from '../AuthPrimitives.jsx';
import ToolbarFilters from '../ToolbarFilters.jsx';
import chevron from '../assets/navigation/alt-arrow-right-linear.svg?raw';
import {categories,events,dayKey,addDays,atDay,weekStart,monthGrid,onDay,moveDate,calendarTimeZone,calendarTimeZoneLabel,eventDayKey,eventLastDayKey} from './calendarData.js';
import './calendar.css';

const names=Object.fromEntries(categories),days=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
const stored=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const dateLabel=d=>d.toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'});
const clock=s=>new Intl.DateTimeFormat('ru-RU',{timeZone:calendarTimeZone,hour:'2-digit',minute:'2-digit'}).format(new Date(s));
const viewNames={month:'dayGridMonth',week:'timeGridWeek',day:'timeGridDay',list:'listMonth'};
const mobileQuery='(max-width:767px)';
const calendarTabs=[{value:'month',label:'Месяц'},{value:'week',label:'Неделя'},{value:'day',label:'День'},{value:'list',label:'Список'}];
const highlightDuration=1500;
const calendarPlugins=[dayGridPlugin,timeGridPlugin,listPlugin,interactionPlugin];
// The grid displays Moscow wall time on its UTC axis, including its current-time marker.
const moscowDate=new Intl.DateTimeFormat('sv-SE',{timeZone:calendarTimeZone,year:'numeric',month:'2-digit',day:'2-digit'});
const gridTime=s=>moscowDate.format(new Date(s))+'T'+clock(s)+':00Z';
function calendarEntry(e){
 return {
  id:e.id,title:e.title,allDay:e.allDay,
  start:e.allDay?e.start.slice(0,10):gridTime(e.start),
  end:e.allDay?e.end.slice(0,10):gridTime(e.end),
  extendedProps:{cancelled:e.cancelled,category:e.category,tooltip:label(e)},
  classNames:[e.category,e.cancelled?'is-cancelled':'',new Date(e.end)<new Date()?'is-past':''].filter(Boolean)
 };
}
const googleUrl=e=>{const stamp=s=>new Date(s).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');const u=new URL('https://calendar.google.com/calendar/render');u.search=new URLSearchParams({action:'TEMPLATE',text:e.title,dates:e.allDay?`${e.start.slice(0,10).replaceAll('-','')}/${e.end.slice(0,10).replaceAll('-','')}`:`${stamp(e.start)}/${stamp(e.end)}`,details:e.description||''});return u.href;};
const label=e=>`${e.allDay?'Весь день':clock(e.start)} ${e.cancelled?'Отменено · ':''}${e.title}`;
const categoryName=e=>names[e.category];
function monthTitle(d){return d.toLocaleDateString('ru-RU',{month:'long',year:'numeric'});}
function ics(e){const stamp=s=>new Date(s).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');const esc=s=>s.replaceAll('\\','\\\\').replaceAll(';','\\;').replaceAll(',','\\,').replaceAll('\n','\\n');return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Virena//Calendar//RU','BEGIN:VEVENT',`UID:${e.id}@virena`,`DTSTAMP:${stamp(new Date().toISOString())}`,e.allDay?`DTSTART;VALUE=DATE:${e.start.slice(0,10).replaceAll('-','')}`:`DTSTART:${stamp(e.start)}`,e.allDay?`DTEND;VALUE=DATE:${e.end.slice(0,10).replaceAll('-','')}`:`DTEND:${stamp(e.end)}`,`SUMMARY:${esc(e.title)}`,`DESCRIPTION:${esc(e.description||'')}`,'END:VEVENT','END:VCALENDAR'].join('\r\n');}
export default function CalendarPage({intent='',Shared,db,navigate,scenario="ready",onRetry}){
 const initialId=new URLSearchParams(location.search).get('event'),initial=events.find(e=>e.id===initialId);
 const [date,setDate]=useState(()=>initial?atDay(eventDayKey(initial)):atDay(new Intl.DateTimeFormat('sv-SE',{timeZone:calendarTimeZone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()))),[mini,setMini]=useState(()=>initial?atDay(eventDayKey(initial)):atDay(new Intl.DateTimeFormat('sv-SE',{timeZone:calendarTimeZone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())));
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
 const [event,setEvent]=useState(initial||null),[missing,setMissing]=useState(!!initialId&&!initial),[dayList,setDayList]=useState(null),[miniOpen,setMiniOpen]=useState(false),[telegram,setTelegram]=useState(()=>!!initial&&intent==='reminder'),[notice,setNotice]=useState('');
 const [entering,setEntering]=useState(true);
 useEffect(()=>{
  const timer=setTimeout(()=>setEntering(false),420);
  return ()=>clearTimeout(timer);
 },[]);
 const state=entering&&scenario==='ready'?'loading':scenario;
 const loading=state==='loading',partial=state==='partial',empty=state==='empty',error=state==='error';
 const available=partial?events.filter(e=>e.category!=='other'&&e.category!=='briefings'):loading||empty||error?[]:events;
 const openedEvent=available.find(e=>e.id===event?.id);
 const calendarRef=useRef(null),now=new Date(),today=atDay(new Intl.DateTimeFormat('sv-SE',{timeZone:calendarTimeZone,year:'numeric',month:'2-digit',day:'2-digit'}).format(now)),filtered=available.filter(e=>selected.includes(e.category));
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
   const d=atDay(info.date.toISOString());
   return <button type="button" className="cal-month-date" aria-label={dateLabel(d)}
     onClick={e=>{e.stopPropagation();openDay(d)}}>{info.dayNumberText}</button>;
 };
 const pickDate=d=>{
   selectDate(d);
   setMiniOpen(false);
   setHighlight(previous=>({key:dayKey(d),alternate:!previous?.alternate}));
 };
 const highlightClass=({date:cellDate})=>highlight?.key===cellDate.toISOString().slice(0,10)
   ? ['cal-picked-day',highlight.alternate?'cal-pulse-a':'cal-pulse-b'] : [];
 const move=n=>selectDate(moveDate(date,view,n));
 const choose=e=>{setDayList(null);setEvent(e);setMissing(false)};
 const displayDays=view==='day'?[date]:Array.from({length:7},(_,i)=>addDays(weekStart(date),i));
 const shortDate=d=>d.toLocaleDateString('ru-RU',{day:'numeric',month:'short'});
 const period=view==='month'||view==='list'?date.toLocaleDateString('ru-RU',{month:'long'}):view==='day'?date.toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'}):`${shortDate(displayDays[0])} – ${shortDate(displayDays[6])}`;
 const year=view==='week'&&displayDays[0].getFullYear()!==displayDays[6].getFullYear()?`${displayDays[0].getFullYear()} – ${displayDays[6].getFullYear()}`:date.getFullYear();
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
 const dateArrow=(label,onClick)=><Button Shared={Shared} db={db} size="40" tone="Soft" icon="Auth / Icon / Back" leadingIconContent={dateChevron} label={label} onClick={onClick}/>;
 const eventButton=(e,extra='')=><button key={e.id} className={`cal-event ${e.category} ${e.cancelled?'is-cancelled':''} ${new Date(e.end)<now?'is-past':''} ${extra}`} title={label(e)} onClick={()=>choose(e)}><span className="cal-event-content"><span className="cal-event-title">{e.cancelled&&<span className="cal-cancelled-label">Отменено · </span>}<strong>{e.title}</strong></span><small>{categoryName(e)}</small></span><span className="cal-event-time">{e.allDay?'Весь день':clock(e.start)}</span><i className="cal-dot" aria-hidden="true"/></button>;
 const weekFrom=dayKey(weekStart(date)),weekTo=dayKey(addDays(weekStart(date),6));
 const miniCalendar=<div className="cal-mini"><div className="finance-period-nav cal-mini-header">{dateArrow('Предыдущий месяц мини-календаря',()=>setMini(moveDate(mini,'month',-1)))}<span>{monthTitle(mini)}</span><span className="inv-next">{dateArrow('Следующий месяц мини-календаря',()=>setMini(moveDate(mini,'month',1)))}</span></div>
   <div className="cal-mini-grid">{days.map(d=><span key={d}>{d}</span>)}{monthGrid(mini).map(d=>{
     const key=dayKey(d),current=key===dayKey(today),chosen=key===dayKey(date);
     const dots=[...new Set(filtered.filter(e=>onDay(e,d)).map(e=>e.category))];
     const inWeek=view==='week'&&key>=weekFrom&&key<=weekTo;
     return <button key={key} type="button" className={d.getMonth()!==mini.getMonth()?'outside':''}
       data-week={inWeek||undefined} aria-current={current?'date':undefined} aria-pressed={chosen}
       aria-label={dateLabel(d)} onClick={()=>pickDate(d)}>
       <span className="cal-mini-number">{d.getDate()}
       <span className="cal-mini-marks" aria-hidden="true">{dots.slice(0,3).map(category=><i key={category} className={category}/>)}</span></span>
     </button>;
   })}</div></div>;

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
 const upcoming=event&&!event.cancelled&&new Date(event.start)>now;
 const eventDates=event&&new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric'}).formatRange(atDay(eventDayKey(event)),atDay(eventLastDayKey(event)));
 const cardTitle=event&&<>{event.title}{event.cancelled&&' · Отменено'}</>;
 return <section className="calendar-page" aria-label="Календарь мероприятий" data-calendar-state={state}>
  {loading&&<span className="cal-loading-label" role="status">Загружаем календарь</span>}
  <aside className="cal-sidebar" inert={loading}>{miniCalendar}{filter(selected,setSelected)}</aside>
  <div className="cal-main" aria-busy={loading}><div className="cal-toolbar" inert={loading}><div className="cal-period-title">
    <h2 title={period}>{mobile?<button type="button" className="cal-period-picker" aria-label="Выбрать дату" aria-haspopup="dialog" onClick={()=>setMiniOpen(true)}><span>{period}</span><i aria-hidden="true"/></button>:period}</h2><span>{year}</span>
   </div>
   <div className="cal-toolbar-actions">
    <div className="cal-period-buttons">{dateArrow('Предыдущий период',()=>move(-1))}<span className="inv-next">{dateArrow('Следующий период',()=>move(1))}</span>
     {!mobile&&<Button Shared={Shared} db={db} size="40" label="Сегодня" onClick={()=>pickDate(today)}/>}
    </div>
    {mobile&&<div className="cal-mobile-tools">
     <Button Shared={Shared} db={db} size="40" tone="Ghost" icon="calendar-linear" leadingIconContent={<span aria-hidden="true" className="cal-today-icon">{today.getDate()}</span>} label="Сегодня" onClick={()=>pickDate(today)}/>
     <ToolbarFilters Shared={Shared} db={db} iconOnly label="Фильтр событий" value={selected} onApply={setSelected}>{(draft,setDraft)=>filter(draft,setDraft)}</ToolbarFilters>
    </div>}
    <SegmentedTabs items={calendarTabs} value={view} onChange={changeView} label="Вид календаря" idPrefix="calendar-view-" panelId="calendar-content"/></div></div>
  {partial&&<div className="cal-partial"><p role="status">Часть событий не загрузилась. Показываем доступные события.</p><Button Shared={Shared} db={db} size="40" label="Повторить" onClick={onRetry}/></div>}
  {state==='ready'&&missing&&<p role="status" className="cal-message">Событие не найдено</p>}
  <div className="cal-content-frame">
  <div id="calendar-content" style={{'--cal-highlight-duration':highlightDuration+'ms'}} className={`cal-view-${view}`} inert={loading||error}><FullCalendar ref={calendarRef} plugins={calendarPlugins} initialView={viewNames[view]} initialDate={dayKey(date)} locale={ruLocale} timeZone="UTC" firstDay={1} dayCellContent={mobileMonth?renderMobileDay:undefined} dayCellClassNames={highlightClass} dayHeaderClassNames={highlightClass} dayHeaderContent={info=>{
    if(info.view.type==='dayGridMonth')return info.text;
    return <span className="cal-grid-heading"><span>{days[(info.date.getUTCDay()+6)%7]}</span><b>{info.date.getUTCDate()}</b></span>;
  }} headerToolbar={false} slotEventOverlap={false} height="100%" dayMaxEvents={mobileMonth?2:3} now={()=>gridTime(new Date())} nowIndicator={!loading&&!error} scrollTimeReset={false} scrollTime="08:00:00" allDayText="Весь день" views={{timeGrid:{allDayContent:()=><span title="Весь день" aria-label="Весь день">Весь{mobile&&view==='week'&&<><br/>день</>}</span>}}} noEventsText="В этом периоде событий нет" moreLinkText="ещё" eventTimeFormat={{hour:'2-digit',minute:'2-digit',hour12:false}} eventDisplay={mobileMonth?'block':'auto'} eventInteractive events={filtered.map(calendarEntry)} eventClick={info=>choose(available.find(e=>e.id===info.event.id))} dateClick={info=>openDay(atDay(info.dateStr))} eventDidMount={info=>{info.el.title=info.event.extendedProps.tooltip;info.el.setAttribute('aria-label',info.event.extendedProps.tooltip)}} eventContent={info=><span className="cal-event-content">{!mobileMonth&&info.view.type==='dayGridMonth'&&info.timeText&&<span className="cal-event-time">{info.timeText}{' '}</span>}<span className="cal-event-title">{info.event.extendedProps.cancelled&&<span className="cal-cancelled-label">Отменено · </span>}<strong>{info.event.title}</strong></span>{info.view.type.startsWith('list')?<small>{names[info.event.extendedProps.category]}</small>:info.view.type!=='dayGridMonth'&&info.timeText&&<small>{info.timeText}</small>}</span>}/></div>
  {(empty||error)&&<div className="cal-state-card">
   <strong role="status">{error?'Не удалось загрузить календарь':'Нет запланированных событий'}</strong>
   {error&&<Button Shared={Shared} db={db} size="40" label="Повторить" onClick={onRetry}/>}
  </div>}
  </div></div>
  {!loading&&miniOpen&&<Dialog Shared={Shared} db={db} title="Выберите дату" onClose={()=>setMiniOpen(false)}>{miniCalendar}</Dialog>}
  {!loading&&!error&&!empty&&dayList&&<Dialog Shared={Shared} db={db} title={dateLabel(dayList)} onClose={()=>setDayList(null)}><div className="cal-dialog-list">{filtered.filter(e=>onDay(e,dayList)).length?filtered.filter(e=>onDay(e,dayList)).map(e=>eventButton(e)):<p>В этот день событий нет</p>}</div></Dialog>}
  {openedEvent&&<Dialog Shared={Shared} db={db} title={cardTitle} className="cal-event-dialog" notification={notice}
    onClose={()=>{setEvent(null);setNotice('')}}
    headerActions={<Button Shared={Shared} db={db} size="40" tone="Ghost" icon={shareIcon} label="Поделиться событием" onClick={share}/>}>
    <div className="cal-detail">
      <div className="cal-detail-meta"><span className={`cal-category ${event.category}`}>{categoryName(event)}</span>{event.format&&<span>{event.format}</span>}</div>
      <div className="cal-detail-when"><strong>{eventDates}</strong><span>{event.allDay?'Весь день':`${clock(event.start)}–${clock(event.end)} · ${calendarTimeZoneLabel}`}</span></div>
      {event.description&&<p>{event.description}</p>}
      {event.speaker&&<p className="cal-detail-speaker">Спикер · {event.speaker}</p>}
      {(upcoming||event.category==='promotions')&&<div className="cal-detail-actions">
        {event.category==='promotions'&&<Button Shared={Shared} db={db} size="40" label="Подробнее об акциях" onClick={()=>{setEvent(null);navigate('offers')}}/>}
        {upcoming&&<>
          <Button Shared={Shared} db={db} size="40" label="Напомнить" leadingIconContent={<Shared.Icon name="bell-linear"/>} onClick={()=>setTelegram(true)}/>
          <Button Shared={Shared} db={db} size="40" label="Google Календарь" leadingIconContent={<Shared.Icon name="calendar-linear"/>} onClick={()=>window.open(googleUrl(event),'_blank','noopener,noreferrer')}/>
          <Button Shared={Shared} db={db} size="40" label="Скачать .ics" leadingIconContent={<Shared.Icon name="download-minimalistic-linear"/>} onClick={download}/>
        </>}
      </div>}
    </div>
  </Dialog>}
  {openedEvent&&telegram&&<Dialog Shared={Shared} db={db} title="Подключите Telegram, чтобы получать напоминания" onClose={()=>setTelegram(false)}><p>Подключение Telegram пока недоступно.</p></Dialog>}
 </section>;
}
