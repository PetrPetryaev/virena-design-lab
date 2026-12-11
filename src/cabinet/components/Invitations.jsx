import PurchaseSummary from '../../ds/PurchaseSummary.jsx';
import BackButton from '../../ds/BackButton.jsx';
import {formatUserTime,localDayKey} from '../../userTime.js';
import InviteByEmailDialog from './InviteByEmailDialog.jsx';
import ParticipantDetails from './ParticipantDetails.jsx';
import ReferralLinks from './ReferralLinks.jsx';
import {directoryCells} from './memberDirectory.js';
import {isExpired} from './invitePlacement.js';
import BirthDateField from '../../BirthDateField.jsx';
import {ownerActivity} from './ownerActivity.js';
import InvitationAttention from './InvitationAttention.jsx';
import Facts from './Facts.jsx';
import {copyIcon} from '../../ds/linkActions.js';
import FilterChoiceGroup from '../../ds/FilterChoiceGroup.jsx';
import {TimeRing} from './TimeRing.jsx';
import Button from './CabinetButton.jsx';
import InviteDialog from './CabinetDialog.jsx';
import React,{useEffect,useRef,useState,useId} from 'react';
import {createPortal} from 'react-dom';
import CatalogToolbar from '../../CatalogToolbar.jsx';
import {SegmentedTabs} from '../../AuthPrimitives.jsx';
import ToolbarFilters from '../../ToolbarFilters.jsx';
import MemberStatus from './MemberStatus.jsx';
import ActionDropdown from '../../ds/ActionDropdown.jsx';
import MemberTable from './MemberTable.jsx';
import {BannerCard} from '../../ds/Cards.jsx';
import MemberRank from './MemberRank.jsx';
import EmptyState from '../../ds/EmptyState.jsx';
import {invitationFixtures,isDirectInvitee,funnel,inFunnel,packs,reasons,money,date,reminderReason,sortOptions,sortInvitations,invitationStates,invitationOwnerSnapshot} from './invitationsData.js';
import './genealogy.css';
import './participant-details.css';
import './invitations.css';

const invitationRow=(record,placementSides)=>({
 ...record,personal:true,state:isExpired(record)?'expired':{invited:'invited',registered:'registered',placed:'client'}[record.stage],
 source:'Письмо',invitedOn:localDayKey(record.createdAt),
 plannedLeg:placementSides[record.sponsor?.path]||record.side,registered:record.registeredAt?localDayKey(record.registeredAt):'',
 placed:record.placedAt?formatUserTime(record.placedAt,{dateStyle:'short'}):null,
 phone:'',messenger:'',attention:record.stage==='registered'?[4]:[],pack:null,rank:0,purchases:record.stage==='placed'?1:0,deadlineOrder:999,note:'',
});
const legName=side=>side==='L'?'Левая нога':'Правая нога';
function Note({value,onSave,readOnly,failed}){const [draft,setDraft]=useState(value.text);return <div className="inv-note"><label htmlFor="inv-note">Личная заметка</label><textarea id="inv-note" value={draft} maxLength={500} readOnly={readOnly} onChange={e=>setDraft(e.target.value)} onBlur={()=>{if(draft!==value.text)onSave(draft);}} placeholder="Что важно помнить об участнике"/><small>{draft.length}/500 · Видите только вы</small>{value.at&&<small>Изменено {value.at}</small>}{failed&&<p role="alert">Не удалось сохранить заметку. Текст остался в поле. Повторите сохранение, выйдя из поля.</p>}</div>;}
const eventNames=['Приглашение','Регистрация','Первая покупка','Напоминание'];
const attentionGroups={'Первая оплата':[1,4],'Продление активности':[2,3,5],'Без статуса':[6],'Заканчивается 90-дневное окно':[7],'Покупки дают право на статус':[8]};
const inviteType=cell=>['invited','expired','filling'].includes(cell.state)?'Приглашён':cell.state==='registered'?'Зарегистрированный':cell.state==='client'?'Клиент':'Партнёр';
const hideDetails=cell=>['blocked','inactive','filling','inheritance'].includes(cell.state);
const redact=cell=>{
 if(!hideDetails(cell))return cell;
 if(cell.state==='filling')return {...cell,displayName:cell.email,login:'',name:'',phone:'',messenger:'',country:'',city:'',language:'',invited:null,vzr:null};
 return {...cell,name:cell.state==='inactive'?'':cell.name,photo:null,email:'',phone:'',messenger:'',country:'',city:'',language:'',invited:null,vzr:null};
};
const dateInRange=(value,from,to)=>!!value&&(!from||value>=from)&&(!to||value<=to);
const displayReminder=value=>new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}).format(value)+' GMT+3';
const canCopyContacts=cell=>cell.email||cell.phone||cell.messenger;
export default function Invitations({photo,Shared,db,scenario='ready',member='partner',view,setView,session,setSession,onShowTree,navigate,icon,intent='',invitationRecords=[],inviteSponsor,placementSide='L',placementSides={},onInvite,treeCells=directoryCells}){
 const [incompleteDates,setIncompleteDates]=useState({});
 const [selected,setSelected]=useState(null),[modal,setModal]=useState(null),[recovered,setRecovered]=useState(false),[toast,setToast]=useState(''),[actionError,setActionError]=useState(''),[mobile,setMobile]=useState(()=>matchMedia('(max-width:1100px)').matches),[mobileCount,setMobileCount]=useState(25);
 const timer=useRef(null),sentinel=useRef(null);
 const notify=text=>{setToast(text);clearTimeout(timer.current);timer.current=setTimeout(()=>setToast(''),4000);};
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 useEffect(()=>{const m=matchMedia('(max-width:1100px)');const fn=()=>setMobile(m.matches);m.addEventListener('change',fn);return()=>m.removeEventListener('change',fn);},[]);
 useEffect(()=>{try{localStorage.setItem('virena-invitations-prefs',JSON.stringify({sort:view.sort,direction:view.direction,pageSize:view.pageSize}));}catch{}},[view.sort,view.direction,view.pageSize]);
 useEffect(()=>{setMobileCount(25);},[view.query,view.filters,view.funnel,view.sort,view.direction,scenario]);
 const blocked=['newcomer','client'].includes(member),readOnly=member==='deactivated',locked=['frozen','deactivated'].includes(member);
 const reviewEnabled=new URLSearchParams(location.search).get('inviteReview')==='1';
 const unavailable=['loading','error'].includes(scenario)&&!recovered;
 let cells=scenario==='empty'?[]:scenario==='single'?invitationFixtures.slice(0,1):scenario==='many'?Array.from({length:64},(_,i)=>({...invitationFixtures[i%invitationFixtures.length],id:'many-'+i,login:'demo_'+i,path:null,name:invitationFixtures[i%invitationFixtures.length].name+' '+(i+1)})):invitationFixtures;
 if(scenario==='outside')cells=cells.map((c,i)=>i===0?{...c,outside:true,path:null}:c);
 if(scenario==='long')cells=cells.map((c,i)=>i===0?{...c,name:'Александра Константинопольская-Воскресенская',login:'alexandra_konstantinopolskaya_voskresenskaya'}:c);
 if(scenario==='deleted'&&recovered)cells=cells.filter(c=>c.id!=='irina_demo');
 cells=[...invitationRecords.map(record=>invitationRow(record,placementSides)),...cells].map(redact);
 const exactTreeCell=c=>!c.outside&&typeof c.path==='string'&&treeCells.find(node=>node.path===c.path&&node.login===c.login);
 const notes=c=>session.notes[c.id]||{text:c.note,at:''};
 const reminder=c=>session.reminders[c.id]?.[reminderReason(c)]||c.reminders?.[reminderReason(c)];
 const lastReminderDates=c=>Object.values({...c.reminders,...session.reminders[c.id]}).map(r=>r.at?localDayKey(r.at):r.day).filter(Boolean);
 const events=c=>({'Приглашение':[c.invitedOn],'Регистрация':[c.registered],'Первая покупка':[c.placedAt?localDayKey(c.placedAt):c.firstPurchaseDay],'Напоминание':lastReminderDates(c)});
 const update=(key,value)=>setView(v=>({...v,[key]:value,page:key==='page'?value:1}));
 const activeEntries=filters=>Object.entries(filters).filter(([,v])=>Array.isArray(v)?v.length:v);
 const filterEntries=activeEntries(view.filters);
 const clear=()=>setView(v=>({...v,query:'',funnel:'all',filters:{},page:1}));
 const resetFilters=()=>setView(v=>({...v,filters:{},query:'',page:1}));
 const q=view.query.trim().toLocaleLowerCase('ru');
 const candidates=cells.filter(c=>inFunnel(c,view.funnel)).filter(c=>q.length<2||[c.name,c.login,c.email,c.phone].join(' ').toLocaleLowerCase('ru').includes(q)||q.replace(/\D/g,'').length>=2&&c.phone.replace(/\D/g,'').includes(q.replace(/\D/g,'')));
 const matching=filters=>{
  const {from,to,eventFrom,eventTo,event,link,...choices}=filters;
  return candidates.filter(c=>{
   if(link&&(c.sourceId||({Письмо:'email','Партнёрская ссылка':'base','Ссылка на магазин':'shop'})[c.source])!==link)return false;
   if((from||to)&&!dateInRange(c.registered,from,to))return false;
   if((event?.length||eventFrom||eventTo)&&!(event?.length?event:eventNames).some(label=>events(c)[label]?.some(value=>dateInRange(value,eventFrom,eventTo))))return false;
   const leg=!c.outside&&(c.path||c.plannedLeg)?.[0];
   const values={type:inviteType(c),activity:invitationStates[c.state],pack:c.pack||'Без статуса',rank:String(c.rank),leg:leg==='L'?'Левая':leg==='R'?'Правая':'',country:c.country,purchases:c.purchases?'Были':'Не было',source:c.source};
   return activeEntries(choices).every(([key,value])=>key==='note'?!!notes(c).text:key==='attention'?value.some(label=>c.attention.some(code=>attentionGroups[label]?.includes(code))):value.includes?.(values[key]));
  });
 };
 const results=sortInvitations(matching(view.filters),view.sort,view.direction);
 const totalPages=Math.max(1,Math.ceil(results.length/view.pageSize)),page=Math.min(view.page,totalPages),visible=mobile?results.slice(0,mobileCount):results.slice((page-1)*view.pageSize,page*view.pageSize);
 useEffect(()=>{if(!mobile||!sentinel.current||mobileCount>=results.length)return;const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))setMobileCount(n=>n+25);},{root:document.querySelector('.cab-main'),rootMargin:'160px'});observer.observe(sentinel.current);return()=>observer.disconnect();},[mobile,mobileCount,results.length,unavailable]);
 useEffect(()=>{
  const stage=intent==='attention'?'attention':intent.startsWith('stage:')?intent.slice(6):'';
  if(stage&&funnel.some(([key])=>key===stage)){setView(old=>({...old,funnel:stage,filters:{},query:'',page:1,sort:'urgency',direction:1}));return;}
  const state=intent.startsWith('state:')?invitationStates[intent.slice(6)]:null;
  if(state){setView(old=>({...old,funnel:'all',filters:{activity:[state]},query:'',page:1}));return;}
  if(intent.startsWith('link:')){setView(old=>({...old,funnel:'all',filters:{link:intent.slice(5)},query:'',page:1}));return;}
  if(intent==='invite'&&!blocked&&!locked){setModal({kind:'invite'});return;}
  if(intent&&intent!=='links'){const c=cells.find(c=>c.id===intent||c.login===intent);if(c)setSelected(c.id);}
 },[intent]);
 const showInvitation=record=>{setModal(null);clear();setSelected(record.id);};
 const person=cells.find(c=>c.id===selected),selectedIndex=results.findIndex(c=>c.id===selected);
 const nextPerson=delta=>{const c=results[selectedIndex+delta];if(c){setSelected(c.id);setActionError('');}};
 const copy=async(text,success='Скопировано')=>{try{await navigator.clipboard.writeText(text);notify(success);}catch{notify('Не удалось скопировать. Разрешите доступ к буферу обмена и повторите.');}};
 const contacts=c=>[c.name,c.login,c.phone,c.email,c.messenger].filter(Boolean).join(', ');
 const canRemind=c=>!locked&&!c.own&&!hideDetails(c)&&!!reminderReason(c)&&!!c.email&&(!reminder(c)||reminder(c).nextAt<=Date.now());
 const recordReminder=c=>{
  if(!reviewEnabled||!canRemind(c))return;
  if(scenario==='action-error'){setActionError('Не удалось сохранить напоминание. Попробуйте ещё раз.');return;}
  const reason=reminderReason(c),at=Date.now(),nextAt=at+48*60*60*1000;
  setSession(s=>({...s,reminders:{...s.reminders,[c.id]:{...s.reminders[c.id],[reason]:{at,nextAt,sent:displayReminder(at),next:displayReminder(nextAt)}}}}));
  setModal(null);
  notify('Напоминание сохранено');
 };
 const saveNote=(c,text)=>{
  if(scenario==='action-error'){setActionError('note');return;}
  setSession(s=>({...s,notes:{...s.notes,[c.id]:{text,at:formatUserTime(Date.now(),{dateStyle:'short',timeStyle:'short'})}}}));
  setActionError('');
  notify('Заметка сохранена');
 };
 const write=c=>{setActionError('');setModal({kind:'contact',cell:c});};
 const call=c=>mobile?setModal({kind:'call',cell:c}):copy(c.phone,'Номер скопирован');
 const openReminder=c=>{setActionError('');setModal({kind:'reminder',cell:c});};
 const goTree=c=>{if(!exactTreeCell(c))return;setSelected(null);setModal(null);onShowTree(c);};
 const sort=key=>setView(v=>({...v,sort:key,direction:v.sort===key?-v.direction:(['name','state','pack','deadline'].includes(key)?-1:1),page:1}));
 const badges=c=><div className="inv-badges"><MemberStatus state={c.state} Shared={Shared} invitation/>{c.outside&&<Shared.Status label="Вне вашей структуры"/>}{c.own&&<Shared.Status label="Ваша ячейка"/>}{c.new&&<Shared.Status tone="Info" label="Новый"/>}</div>;
 const actions=c=><div className="inv-row-actions" onClick={e=>e.stopPropagation()}>{exactTreeCell(c)&&<Button Shared={Shared} db={db} label={`В дереве: ${c.login}`} icon="Virena / Navigation icon / Branch" size="40" tone="Ghost" onClick={()=>goTree(c)}/>}<ActionDropdown Shared={Shared} db={db} label={`Действия: ${c.login||c.name||c.displayName||'участник'}`} items={[
 {label:'Открыть карточку',icon:'user-id-linear',onClick:()=>setSelected(c.id)},
 !hideDetails(c)&&(c.email||c.messenger)&&{label:'Написать',icon:'chat-round-linear',onClick:()=>write(c)},
 c.phone&&{label:'Позвонить',icon:'phone-linear',onClick:()=>call(c)},
 canRemind(c)&&{label:'Напомнить',icon:'bell-linear',onClick:()=>openReminder(c)},
 canCopyContacts(c)&&{label:'Скопировать контакты',icon:copyIcon,onClick:()=>copy(contacts(c),'Контакты скопированы')},
 !readOnly&&c.state!=='filling'&&{label:'Заметка',icon:'pen-new-square-linear',onClick:()=>{setSelected(c.id);setTimeout(()=>document.getElementById('inv-note')?.focus(),100);}},
 ]}/></div>;
 const personal=cells.filter(isDirectInvitee);
 const partners=personal.filter(c=>['partner','grace','frozen','deactivated'].includes(c.state));
 const windowEnd=invitationRecords.length?Date.now():Date.parse('2026-11-05T23:59:59+03:00');
 const newFrom=localDayKey(windowEnd-30*86400000),newTo=localDayKey(windowEnd);
 const selectStage=value=>setView(old=>({...old,funnel:value,page:1,...(value==='attention'?{sort:'urgency',direction:1}:{})}));
 const notice=ownerActivity[member];
 const context=member==='partner-no-package'?` За этот месяц упущено ${money(invitationOwnerSnapshot.lostVzr)} ВЗР.`:member==='frozen'?' ВЗР с покупок приглашённых уходит компании, ссылка не работает.':'';
 const banner=notice?[notice.title,notice.description+context,notice.cta,notice.page,notice.intent]:null;
 const groups=[
  ['type','Тип участника',['Приглашён','Зарегистрированный','Клиент','Партнёр']],
  ['activity','Состояние',Object.values(invitationStates)],
  ['attention','Причина внимания',Object.keys(attentionGroups)],['pack','Статус',packs],
  ['rank','Ранг',['0','1','2','3','4','5','6','7','8','9']],['leg','Нога',['Левая','Правая']],
  ['country','Страна',[...new Set(cells.map(c=>c.country).filter(Boolean))]],
  ['purchases','Покупки',['Были','Не было']],['source','По какой ссылке пришёл',['Партнёрская ссылка','Ссылка на магазин','Письмо']],
  ['event','Событие за период',eventNames],
 ];
 const filterLabel=(key,value)=>key==='leg'?value+' нога':value;
 const setFilter=(key,v)=>update('filters',{...view.filters,[key]:v});
 const filters=(draft,setDraft)=>{
 const change=(key,value)=>setDraft({...draft,filters:{...draft.filters,[key]:value}});
 return <div className="inv-filter-fields"><div className="ds-filter-choice-stack">{groups.map(([key,label,options],index)=>
   <FilterChoiceGroup key={key} {...{Shared,db,label,options}} initialOpen={index===0}
     selected={draft.filters[key]||[]} onChange={values=>change(key,values)}
     optionLabel={value=>key==='rank'?(value==='0'?'Ранга нет':'Ранг '+value):filterLabel(key,value)}
     renderOption={value=>key==='rank'?(value==='0'?'Ранга нет':<MemberRank rank={Number(value)}/>):filterLabel(key,value)}
     accessibleLabel={value=>label+': '+filterLabel(key,value)}/>
 )}</div><div className="inv-date-fields">{[['Дата регистрации','from','to'],['Период события','eventFrom','eventTo']].map(([title,start,end])=>
   <fieldset className="inv-date-range" key={start}><legend>{title}</legend>{[[start,'С'],[end,'По']].map(([key,label])=>
    <div className="profile-field" key={key}><span className="profile-field-label">{label}</span><BirthDateField optional onIncompleteChange={incomplete=>setIncompleteDates(previous=>({...previous,[key]:incomplete}))} label={title+' '+label.toLowerCase()} value={(draft.filters[key]||'').split('-').reverse().join('.')} onChange={value=>change(key,value.split('.').reverse().join('-'))}/></div>
   )}{(incompleteDates[start]||incompleteDates[end])&&<small role="alert">Введите дату полностью</small>}{draft.filters[end]&&draft.filters[start]>draft.filters[end]&&<small role="alert">Начало периода позже окончания</small>}</fieldset>
 )}</div><label className="inv-check"><Shared.Toggle group={db.components.find(c=>c.name==='Boris / Checkbox')} value={!!draft.filters.note} onChange={()=>change('note',!draft.filters.note)} ariaLabel="Есть заметка"/><span>Есть заметка</span></label><div className="inv-sort-field"><Shared.Select embedded searchable={false} group={db.components.find(c=>c.name==='Auth / Select')} label="Сортировка приглашений" value={sortOptions[draft.sort]} items={Object.values(sortOptions)} onChange={value=>{setDraft({...draft,sort:Object.keys(sortOptions).find(k=>sortOptions[k]===value)});}}/></div></div>;};
 const trial=document.documentElement.hasAttribute('data-gumloop-trial');
 const conversion=[
  {label:'Пригласили',value:personal.length},
  {label:'Стали партнёрами',value:partners.length},
  {label:'Со статусом',value:partners.filter(c=>c.pack).length},
  {label:'Новых за 30 дн.',value:personal.filter(c=>dateInRange(c.invitedOn||c.registered,newFrom,newTo)).length}
 ];
 return <section className="invitations genealogy" data-account-state={readOnly?"deactivated":undefined} aria-label="Личные приглашения">
 {intent==='links'&&!blocked?<div className="inv-panel inv-links-page"><BackButton Shared={Shared} db={db} label="К приглашённым" onClick={()=>navigate('invitations')}/><h2>Ваши ссылки</h2><ReferralLinks Shared={Shared} db={db} frozen={locked}/></div>:blocked?<EmptyState className="inv-empty" illustration="invitations" title={member==='client'?'Приглашать партнёров и клиентов можно после оплаты активности':'Приглашать можно после оплаты активности'}><Button Shared={Shared} db={db} label={member==='client'?'Стать партнёром – 120 € в год':'Оплатить активность – 120 €'} tone="Primary" onClick={()=>navigate('shop','activity')}/></EmptyState>:<>

 {banner&&<div className="overview overview-comparison inv-shared-banner" data-layout="literal"><BannerCard member={member} attention surface="white" title={banner[0]} description={banner[1]} icon={<>{member==='grace'&&<TimeRing days={invitationOwnerSnapshot.graceDays}/>} {readOnly?<Shared.Icon name="user-cross-linear"/>:icon(member==='partner-no-package'?'box':member==='frozen'?'snowflake':'calendar')}</>} action={banner[2]&&<Button Shared={Shared} db={db} label={banner[2]} tone="White" onClick={()=>navigate(banner[3],banner[4])}/>}/></div>}

 {scenario==='calculating'&&<p className="inv-calculation" role="status">Ранги, шаги и ноги обновятся до {formatUserTime('2026-11-05T10:00:00+03:00',{timeStyle:'short'})}. Состояния и сроки актуальны.</p>}
 {!unavailable&&(trial?<PurchaseSummary label="Итоги приглашений" items={conversion}/>:<p className="inv-conversion">
  {conversion.map(({label,value},i)=><span key={label}>{i>0?'· ':''}{label} {value}</span>)}
 </p>)}
 <div className="inv-funnel-rail"><SegmentedTabs className="store-category-tabs" surface="page" label="Этапы приглашения" idPrefix="invitations-tab-" panelId="invitations-results"
   items={funnel.map(([value,label])=>({value,label,count:unavailable?undefined:(value==='all'?cells:personal).filter(c=>inFunnel(c,value)).length}))} value={view.funnel} onChange={selectStage}/></div>

 <CatalogToolbar chips={filterEntries.flatMap(([key,value])=>Array.isArray(value)?value.map(item=>({key:key+item,label:key==='rank'?'Ранг '+item:filterLabel(key,item),clear:()=>setFilter(key,value.filter(v=>v!==item))})):[{key,label:key==='note'?'С заметкой':key==='link'?({'base':'Базовая ссылка','shop':'Ссылка на магазин','email':'Приглашение по email'})[value]||'По выбранной ссылке':(key.startsWith('event')?'Событие ':'Регистрация ')+(key==='from'||key==='eventFrom'?'с ':'по ')+date(value),clear:()=>setFilter(key,key==='note'?false:'')}])} Shared={Shared} db={db} trailing={<Button Shared={Shared} db={db} label="Пригласить" size="40" leadingIcon="Plus" tone="Primary" disabled={locked||unavailable||!onInvite} onClick={()=>setModal({kind:'invite'})}/>} query={view.query} onQueryChange={v=>update('query',v)} searchLabel="Найти приглашённого" resetActive={filterEntries.length>0||!!view.query} onReset={resetFilters} actions={<div className="participants-filter-actions"><ToolbarFilters Shared={Shared} db={db} label="Фильтры приглашений" applyLabel={({filters})=>unavailable?'Показать результаты':'Показать результаты · '+matching(filters).length} value={{filters:view.filters,sort:view.sort}} invalid={({filters})=>Object.values(incompleteDates).some(Boolean)||Boolean(filters.to&&filters.from>filters.to||filters.eventTo&&filters.eventFrom>filters.eventTo)} onApply={next=>setView(v=>({...v,...next,direction:v.sort===next.sort?v.direction:1,page:1}))} count={filterEntries.reduce((n,[,v])=>n+(Array.isArray(v)?v.length:1),0)}>{filters}</ToolbarFilters></div>}/>

 {q.length===1&&<p className="inv-hint">Введите ещё один символ для поиска</p>}

 <div id="invitations-results" role="tabpanel" aria-labelledby={'invitations-tab-'+view.funnel}>{scenario==='loading'&&!recovered?<div className="inv-panel inv-loading" role="status" aria-busy="true"><p>Загружаем приглашённых</p>{[0,1,2,3,4].map(i=><div className="inv-skeleton" key={i}/>)}</div>:scenario==='error'&&!recovered?<div className="inv-empty" role="alert"><h2>Список временно недоступен</h2><p>Попробуйте через минуту</p><Button Shared={Shared} db={db} label="Обновить" onClick={()=>setRecovered(true)}/></div>:!results.length?<EmptyState className="inv-empty" role="status" illustration={cells.length?'search':'invitations'} title={cells.length?'Никого по этим условиям':'Пока нет лично приглашённых'} description={cells.length?'Измените поиск или сбросьте фильтры.':'Отправьте приглашение или поделитесь ссылкой для регистрации.'}><Button Shared={Shared} db={db} label={cells.length?(filterEntries.length||q?'Сбросить фильтры':'Показать всех'):'Пригласить'} disabled={!cells.length&&(locked||!onInvite)} onClick={()=>cells.length?(filterEntries.length||q?resetFilters():clear()):setModal({kind:'invite'})}/></EmptyState>:<div className="inv-panel">
 <MemberTable invitation attention={view.funnel==='attention'} noteFor={cell=>!!notes(cell).text} Shared={Shared} rows={visible} label="Личные приглашения" onOpen={cell=>setSelected(cell.id)} sortKey={view.sort} direction={(['invited','vzr','registered','login'].includes(view.sort)?view.direction===1:view.direction===-1)?'desc':'asc'} onSort={sort} sortKeys={{name:'name',state:'state',pack:'pack',registered:'registered'}} renderStatusDetail={cell=>view.funnel==='attention'?<InvitationAttention cell={{...cell,reminders:{}}} Shared={Shared}/>:cell.deadline?<small className="ds-table-line">{cell.deadline}</small>:null} renderAction={c=>actions(c)}/>

 <div className="inv-pagination">{!mobile&&<div className="inv-page-size"><span>Строк:</span><Shared.Select embedded compact searchable={false} group={db.components.find(c=>c.name==='Auth / Select')} label="Показать приглашённых" value={String(view.pageSize)} items={['10','25','50','100']} onChange={v=>update('pageSize',Number(v))}/></div>}<span role="status">Показано {mobile?1:(page-1)*view.pageSize+1}–{mobile?Math.min(mobileCount,results.length):Math.min(page*view.pageSize,results.length)} из {results.length}</span>{!mobile&&totalPages>1&&<nav aria-label="Страницы приглашённых"><Button Shared={Shared} db={db} icon="Auth / Icon / Back" size="40" label="Предыдущая страница" disabled={page===1} onClick={()=>update('page',page-1)}/><span>{page} / {totalPages}</span><span className="inv-next"><Button Shared={Shared} db={db} icon="Auth / Icon / Back" size="40" label="Следующая страница" disabled={page===totalPages} onClick={()=>update('page',page+1)}/></span></nav>}{mobile&&mobileCount<results.length&&<Button Shared={Shared} db={db} size="40" label="Показать ещё 25" onClick={()=>setMobileCount(n=>n+25)}/>}</div><div ref={sentinel}/>
 </div>}</div>
 </>}
 {person&&<ParticipantDetails cell={{...person,name:person.displayName||person.name}} cells={treeCells} origin="invitations" photo={person.photo} notification={toast} Shared={Shared} db={db} onClose={()=>setSelected(null)} onSwipe={nextPerson} scrollResetKey={person.id} navigation={{label:'Навигация по приглашённым',previous:{label:'Предыдущий приглашённый',disabled:selectedIndex<=0,onClick:()=>nextPerson(-1)},next:{label:'Следующий приглашённый',disabled:selectedIndex<0||selectedIndex>=results.length-1,onClick:()=>nextPerson(1)}}} footer={canCopyContacts(person)&&<Button Shared={Shared} db={db} label="Скопировать контакты" onClick={()=>copy(contacts(person),'Контакты скопированы')}/>}>
 {hideDetails(person)?<>{badges(person)}<section className="drawer-section inv-detail-section"><h3>Этап</h3>{person.state==='filling'?<Facts rows={[[ 'Email',person.email ]]}/>:<p>{invitationStates[person.state]}</p>}</section></>:person.stage?<>{badges(person)}{person.state==='invited'&&<p>Аккаунта ещё нет. Участник сможет зарегистрироваться по ссылке из приглашения.</p>}
 <section className="drawer-section inv-detail-section"><h3>Приглашение</h3><Facts rows={[
  ['Email',person.email],['Язык приглашения',person.language],['Спонсор',person.sponsor?.name||person.sponsor?.login||'—'],
  ['Приглашение создано',formatUserTime(person.createdAt,{dateStyle:'short'})],
  ...(person.stage==='invited'?[['Срок действия',person.state==='expired'?'Истёк':'7 дней']]:[]),
  ...(person.registered?[['Регистрация',date(person.registered)]]:[]),
  ...(person.placed?[['В структуре с',person.placed]]:[]),
  ...(person.state==='expired'?[]:[[person.path?'Место в структуре':'Прогноз размещения',person.path?`${legName(person.path[0])} · уровень ${person.path.length}`:legName(person.plannedLeg)]]),
 ]}/>{exactTreeCell(person)?<Button Shared={Shared} db={db} label="Показать в дереве" leadingIcon="Virena / Navigation icon / Branch" onClick={()=>goTree(person)}/>:!person.path&&person.state!=='expired'&&<p>Участник появится в дереве после первой покупки.</p>}</section>{person.stage==='placed'&&<section className="drawer-section inv-detail-section"><h3>Покупки</h3><Facts rows={[[ 'Покупки за 12 месяцев',money(person.amount) ]]}/></section>}
 <section className="drawer-section inv-detail-section"><h3>История</h3><ol className="inv-history">{Object.entries(events(person)).flatMap(([event,dates])=>dates.filter(Boolean).map(day=><li key={event+day}>{date(day)} – {event}</li>))}</ol></section>
 </>:scenario==='deleted'&&person.id==='irina_demo'&&!recovered?<div role="alert"><h3>Регистрация удалена: 7 дней не было оплаты</h3><Button Shared={Shared} db={db} label="Обновить список" onClick={()=>{setSelected(null);setRecovered(true);}}/></div>:<>
 {badges(person)}{!['registered','client'].includes(person.state)&&<div className="inv-detail-rank"><span>{person.pack||'Без статуса'}</span><MemberRank rank={person.rank}/></div>}
 {!!person.attention.length&&!person.own&&<ul className="inv-reasons" aria-label="Причины, требующие внимания">{person.attention.map(r=><li key={r}><InvitationAttention cell={person} Shared={Shared} reason={r} expanded/></li>)}</ul>}
 <div className="inv-inline-actions"><Button Shared={Shared} db={db} label="Написать" disabled={!person.email&&!person.messenger} onClick={()=>write(person)}/><Button Shared={Shared} db={db} label="Позвонить" disabled={!person.phone} onClick={()=>call(person)}/><Button Shared={Shared} db={db} label={!canRemind(person)&&reminder(person)?'Отправлено '+reminder(person).sent:'Напомнить'} disabled={!canRemind(person)} onClick={()=>openReminder(person)}/></div>
 {reminder(person)&&<p className="inv-hint">Следующее напоминание – после {reminder(person).next}</p>}{!reminderReason(person)&&<p className="inv-hint">Для этого состояния нет напоминания от компании.</p>}
 <section className="drawer-section inv-detail-section"><h3>Контакты</h3><Facts rows={[["Email",person.email||'Не указан'],['Телефон',person.phone||'Не указан'],['Мессенджер',person.messenger||'Не указан'],['Язык общения',person.language],['День рождения',person.birthday],['Страна и город',person.country+', '+person.city]]}/></section>
 <section className="drawer-section inv-detail-section"><h3>Этап</h3><Facts rows={[["Регистрация",date(person.registered)],['В структуре с',person.placed||'После первой оплаты'],['Срок',person.deadline],['Место',person.outside?'Вне вашей структуры':person.path?`${person.path[0]==='L'?'Левая':'Правая'} нога · уровень ${person.path.length}`:'Ещё не в дереве'],['Последний вход',person.lastLogin]]}/>{exactTreeCell(person)&&<Button Shared={Shared} db={db} label="Показать в дереве" leadingIcon="Virena / Navigation icon / Branch" onClick={()=>goTree(person)}/>}</section>
 <section className="drawer-section inv-detail-section"><h3>Карьера</h3>{person.pack?<Facts rows={[["Ранг",<MemberRank rank={person.rank}/>],['Закрыто шагов',person.steps]]}/>:<p>Ранг и шаги появятся после получения статуса</p>}</section>
 <section className="drawer-section inv-detail-section"><h3>Его команда</h3><Facts rows={[["Лично пригласил",`${person.invited} · ${person.partners} партнёра`],['Левая / правая нога',person.counts.join(' / ')]]}/></section>
 <section className="drawer-section inv-detail-section"><h3>Покупки</h3><Facts rows={[[ 'Покупки за 12 месяцев',money(person.purchaseSum) ],['Последняя покупка',person.lastPurchase],...(person.activationPack?[[ 'Статус при оплате активности',person.activationPack ]]:[])]}/></section>
 {!readOnly&&<section className="drawer-section inv-detail-section"><h3>Ваш доход с него</h3><Facts rows={[["ВЗР за месяц",money(person.monthVzr)],['ВЗР за 12 месяцев',money(person.vzr)],['Вклад в годовой бонус',money(person.annual)]]}/><Button Shared={Shared} db={db} label="Отчёт в финансах" onClick={()=>{setSelected(null);navigate('finances','invitee:'+person.id);}}/></section>}
 <section className="drawer-section inv-detail-section"><h3>История</h3><ol className="inv-history">{Object.values({...person.reminders,...session.reminders[person.id]}).map(r=><li key={r.sent}>{r.sent} – отправлено напоминание</li>)}{person.history.map(e=><li key={e}>{e}</li>)}</ol></section>
 </>}
 {person.state!=='filling'&&!(scenario==='deleted'&&person.id==='irina_demo'&&!recovered)&&<section className="drawer-section inv-detail-section"><Note key={person.id} value={notes(person)} readOnly={readOnly} failed={actionError==='note'} onSave={text=>saveNote(person,text)}/></section>}
 </ParticipantDetails>}
 {modal?.kind==='invite'&&<InviteByEmailDialog photo={trial?photo:undefined} Shared={Shared} db={db} sponsor={inviteSponsor} side={placementSide} onClose={()=>setModal(null)} onInvite={onInvite} onReview={showInvitation}><section className="drawer-section inv-links-page"><h3>Ваши ссылки</h3><ReferralLinks Shared={Shared} db={db} frozen={locked} modal/></section></InviteByEmailDialog>}
 {modal&&modal.kind!=='invite'&&<InviteDialog notification={toast} title={{actions:modal.cell?.name,reminder:'Напомнить от компании',preview:'Текст напоминания',contact:'Написать участнику',call:'Позвонить участнику'}[modal.kind]} Shared={Shared} db={db} onClose={()=>setModal(null)} footer={modal.kind==='reminder'?dismiss=><><Button Shared={Shared} db={db} label="Отмена" onClick={dismiss}/><Button Shared={Shared} db={db} label="Просмотреть" tone="Primary" disabled={!canRemind(modal.cell)} onClick={()=>setModal({kind:'preview',cell:modal.cell})}/></>:modal.kind==='preview'&&reviewEnabled?<Button Shared={Shared} db={db} label="Зафиксировать напоминание" tone="Primary" disabled={!canRemind(modal.cell)} onClick={()=>recordReminder(modal.cell)}/>:undefined}>
 {modal.kind==='reminder'?<div className="inv-dialog-copy"><strong>{modal.cell.name}</strong><p>{reasons[reminderReason(modal.cell)]}</p><p>Готовое письмо на {modal.cell.email}, язык: {modal.cell.language}. Не чаще одного раза в 48 часов по одной причине.</p>{!reviewEnabled&&<p className="inv-hint">Отправка письма сейчас недоступна.</p>}{actionError&&<p role="alert" className="inv-danger">{actionError}</p>}</div>:modal.kind==='preview'?<div className="inv-dialog-copy"><strong>{modal.cell.email}</strong><p>{reminderReason(modal.cell)===1||reminderReason(modal.cell)===4?'Чтобы завершить регистрацию, оплатите активность или совершите первую покупку.':'Проверьте срок активности в личном кабинете. Продление сохранит баллы.'}</p><p className="inv-hint">{reviewEnabled?'Данные напоминания сохранятся в этом браузере. Письмо не отправляется.':'Письмо не отправлено.'}</p>{actionError&&<p role="alert" className="inv-danger">{actionError}</p>}</div>:modal.kind==='contact'||modal.kind==='call'?<div className="inv-dialog-copy"><p>{modal.cell.name}</p><strong>{modal.kind==='call'?modal.cell.phone:modal.cell.messenger||modal.cell.email}</strong><p className="inv-hint">Контакт: {modal.kind==='call'?'набор номера':'мессенджер или почта'}.</p><Button Shared={Shared} db={db} label="Скопировать контакт" onClick={()=>copy(modal.kind==='call'?modal.cell.phone:modal.cell.messenger||modal.cell.email)}/></div>:null}
 {modal.kind==='actions'&&reminder(modal.cell)&&<p className="inv-hint">Следующее напоминание – после {reminder(modal.cell).next}</p>}
 </InviteDialog>}
 {toast&&!person&&!modal&&createPortal(<div className="auth-toast" role="status">{toast}</div>,document.body)}
 </section>;
}
