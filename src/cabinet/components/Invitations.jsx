import {formatUserTime} from '../../userTime.js';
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
import ToolbarFilters from '../../ToolbarFilters.jsx';
import {MemberRegistration,MemberTeam} from './MemberDirectoryFacts.jsx';
import MemberStatus from './MemberStatus.jsx';
import ActionDropdown from '../../ds/ActionDropdown.jsx';
import MemberTable from './MemberTable.jsx';
import {BannerCard} from './Cards.jsx';
import MemberAvatar from './MemberAvatar.jsx';
import MemberRank from './MemberRank.jsx';
import EmptyIllustration from './EmptyIllustration.jsx';
import {invitationFixtures,isDirectInvitee,funnel,inFunnel,packs,reasons,money,date,reminderReason,sortOptions,sortInvitations,invitationAsOf,invitationOwnerSnapshot} from './invitationsData.js';
import './genealogy.css';
import './participant-details.css';
import './invitations.css';

const stateTone=c=>c.state==='grace'?'Danger':c.state==='partner'?'Success':'Neutral';
function Note({cell,value,onSave,readOnly,failed}){const [draft,setDraft]=useState(value.text);return <div className="inv-note"><label htmlFor="inv-note">Личная заметка</label><textarea id="inv-note" value={draft} maxLength={500} readOnly={readOnly} onChange={e=>setDraft(e.target.value)} onBlur={()=>{if(draft!==value.text)onSave(draft);}} placeholder="Что важно помнить об участнике"/><small>{draft.length}/500 · Видите только вы</small>{value.at&&<small>Изменено {value.at}</small>}{failed&&<p role="alert">Не удалось сохранить заметку. Текст остался в поле. Повторите сохранение, выйдя из поля.</p>}</div>;}
export default function Invitations({Shared,db,scenario='ready',member='partner',view,setView,session,setSession,onShowTree,navigate,icon,intent=''}){
 const [incompleteDates,setIncompleteDates]=useState({});
 const [selected,setSelected]=useState(null),[modal,setModal]=useState(null),[recovered,setRecovered]=useState(false),[toast,setToast]=useState(''),[actionError,setActionError]=useState(''),[mobile,setMobile]=useState(()=>matchMedia('(max-width:1100px)').matches),[mobileCount,setMobileCount]=useState(25);
 const timer=useRef(null),sentinel=useRef(null);
 const notify=text=>{setToast(text);clearTimeout(timer.current);timer.current=setTimeout(()=>setToast(''),4000);};
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 useEffect(()=>{const m=matchMedia('(max-width:1100px)');const fn=()=>setMobile(m.matches);m.addEventListener('change',fn);return()=>m.removeEventListener('change',fn);},[]);
 useEffect(()=>{try{localStorage.setItem('virena-invitations-prefs',JSON.stringify({sort:view.sort,direction:view.direction,pageSize:view.pageSize}));}catch{}},[view.sort,view.direction,view.pageSize]);
 useEffect(()=>{setMobileCount(25);},[view.query,view.filters,view.funnel,view.sort,view.direction,scenario]);
 const blocked=['newcomer','client'].includes(member),readOnly=member==='deactivated',locked=['frozen','deactivated'].includes(member);
 const unavailable=['loading','error'].includes(scenario)&&!recovered;
 let cells=scenario==='empty'?[]:scenario==='single'?invitationFixtures.slice(0,1):scenario==='many'?Array.from({length:64},(_,i)=>({...invitationFixtures[i%invitationFixtures.length],id:'many-'+i,login:'demo_'+i,path:null,name:invitationFixtures[i%invitationFixtures.length].name+' '+(i+1)})):invitationFixtures;
 if(scenario==='long')cells=cells.map((c,i)=>i===0?{...c,name:'Александра Константинопольская-Воскресенская',login:'alexandra_konstantinopolskaya_voskresenskaya'}:c);
 if(scenario==='deleted'&&recovered)cells=cells.filter(c=>c.id!=='irina_demo');
 const notes=c=>session.notes[c.id]||{text:c.note,at:''};
 const update=(key,value)=>setView(v=>({...v,[key]:value,page:key==='page'?value:1}));
 const activeEntries=filters=>Object.entries(filters).filter(([,v])=>Array.isArray(v)?v.length:v);
 const filterEntries=activeEntries(view.filters);
 const clear=()=>setView(v=>({...v,query:'',funnel:'all',filters:{},page:1}));
 const q=view.query.trim().toLocaleLowerCase('ru');
 const candidates=cells.filter(c=>inFunnel(c,view.funnel)).filter(c=>q.length<2||[c.name,c.login,c.email,c.phone].join(' ').toLocaleLowerCase('ru').includes(q)||q.replace(/\D/g,'').length>=2&&c.phone.replace(/\D/g,'').includes(q.replace(/\D/g,'')));
 const matching=filters=>{const entries=activeEntries(filters);return candidates.filter(c=>entries.every(([key,v])=>key==='type'?v.includes(c.state==='registered'?'Зарегистрированный':c.state==='client'?'Клиент':'Партнёр'):key==='activity'?v.includes(({partner:'Активен',grace:'Льготное окно',frozen:'Заморожен',deactivated:'Деактивирован'})[c.state]):key==='attention'?v.some(label=>c.attention.some(code=>({'Первая оплата':[1,4],'Продление активности':[2,3,5],'Выбор или повышение пакета':[6,7,8]})[label]?.includes(code))):key==='pack'?v.includes(c.pack||'Без пакета'):key==='rank'?v.includes(String(c.rank)):key==='leg'?v.includes((c.path||c.plannedLeg||'')[0]==='L'?'Левая':'Правая'):key==='country'?v.includes(c.country):key==='purchases'?v.includes(c.purchases?'Были':'Не было'):key==='note'?!!notes(c).text:key==='from'?c.registered>=v:key==='to'?c.registered<=v:true));};
 const results=sortInvitations(matching(view.filters),view.sort,view.direction);
 const totalPages=Math.max(1,Math.ceil(results.length/view.pageSize)),page=Math.min(view.page,totalPages),visible=mobile?results.slice(0,mobileCount):results.slice((page-1)*view.pageSize,page*view.pageSize);
 useEffect(()=>{if(!mobile||!sentinel.current||mobileCount>=results.length)return;const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))setMobileCount(n=>n+25);},{root:document.querySelector('.cab-main'),rootMargin:'160px'});observer.observe(sentinel.current);return()=>observer.disconnect();},[mobile,mobileCount,results.length,unavailable]);
 useEffect(()=>{if(intent==='attention')update('funnel','attention');else if(intent){const c=invitationFixtures.find(c=>c.id===intent||c.login===intent);if(c)setSelected(c.id);}},[intent]);
 const person=cells.find(c=>c.id===selected),selectedIndex=results.findIndex(c=>c.id===selected);
 const nextPerson=delta=>{const c=results[selectedIndex+delta];if(c){setSelected(c.id);setActionError('');}};
 const copy=async(text,success='Скопировано')=>{try{await navigator.clipboard.writeText(text);notify(success);}catch{notify('Не удалось скопировать. Разрешите доступ к буферу обмена и повторите.');}};
 const contacts=c=>[c.name,c.login,c.phone,c.email].filter(Boolean).join(', ');
 const reminder=c=>c.reminders?.[reminderReason(c)];
 const canRemind=c=>!locked&&!c.own&&!!reminderReason(c)&&!!c.email&&!reminder(c);
 const write=c=>{setActionError('');setModal({kind:'contact',cell:c});};
 const call=c=>mobile?setModal({kind:'call',cell:c}):copy(c.phone,'Номер скопирован');
 const openReminder=c=>{setActionError('');setModal({kind:'reminder',cell:c});};
 const goTree=c=>{setSelected(null);setModal(null);onShowTree(c);};
 const sort=key=>setView(v=>({...v,sort:key,direction:v.sort===key?-v.direction:(['name','state','pack','deadline'].includes(key)?-1:1),page:1}));
 const badges=c=><div className="inv-badges"><MemberStatus state={c.state} Shared={Shared}/>{c.own&&<Shared.Status label="Ваша ячейка"/>}{c.new&&<Shared.Status tone="Info" label="Новый"/>}</div>;
 const actions=c=><div className="inv-row-actions" onClick={e=>e.stopPropagation()}>{c.path&&<Button Shared={Shared} db={db} label={`В дереве: ${c.login}`} icon="Virena / Navigation icon / Branch" size="40" tone="Ghost" onClick={()=>goTree(c)}/>}<ActionDropdown Shared={Shared} db={db} label={`Действия: ${c.login}`} items={[
 {label:'Открыть карточку',icon:'user-id-linear',onClick:()=>setSelected(c.id)},
 (c.email||c.messenger)&&{label:'Написать',icon:'chat-round-linear',onClick:()=>write(c)},
 c.phone&&{label:'Позвонить',icon:'phone-linear',onClick:()=>call(c)},
 canRemind(c)&&{label:'Напомнить',icon:'bell-linear',onClick:()=>openReminder(c)},
 (c.email||c.phone||c.messenger)&&{label:'Скопировать контакты',icon:copyIcon,onClick:()=>copy(contacts(c),'Контакты скопированы')},
 !readOnly&&{label:'Заметка',icon:'pen-new-square-linear',onClick:()=>{setSelected(c.id);setTimeout(()=>document.getElementById('inv-note')?.focus(),100);}},
 ]}/></div>;
 const personal=cells.filter(isDirectInvitee);
 const notice=ownerActivity[member];
 const context=member==='partner-no-package'?` За этот месяц упущено ${money(invitationOwnerSnapshot.lostVzr)} ВЗР.`:member==='frozen'?' ВЗР с покупок приглашённых уходит компании, ссылка не работает.':'';
 const banner=notice?[notice.title,notice.description+context,notice.cta,notice.page,notice.intent]:null;
 const groups=[['type','Тип участника',['Зарегистрированный','Клиент','Партнёр']],['activity','Активность',['Активен','Льготное окно','Заморожен','Деактивирован']],['attention','Причина внимания',['Первая оплата','Продление активности','Выбор или повышение пакета']],['pack','Пакет',packs],['rank','Ранг',['0','1','2','3','4','5','6','7','8','9']],['leg','Нога',['Левая','Правая']],['country','Страна',[...new Set(cells.map(c=>c.country))]],['purchases','Покупки',['Были','Не было']]];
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
 )}</div><fieldset className="inv-date-range"><legend>Дата регистрации</legend>{[['from','С'],['to','По']].map(([key,label])=><div className="profile-field" key={key}><span className="profile-field-label">{label}</span><BirthDateField optional onIncompleteChange={incomplete=>setIncompleteDates(previous=>({...previous,[key]:incomplete}))} label={'Регистрация '+label.toLowerCase()} value={(draft.filters[key]||'').split('-').reverse().join('.')} onChange={value=>change(key,value.split('.').reverse().join('-'))}/></div>)}{Object.values(incompleteDates).some(Boolean)&&<small role="alert">Введите дату полностью</small>}{draft.filters.from>draft.filters.to&&draft.filters.to&&<small role="alert">Начало периода позже окончания</small>}</fieldset><label className="inv-check"><Shared.Toggle group={db.components.find(c=>c.name==='Boris / Checkbox')} value={!!draft.filters.note} onChange={()=>change('note',!draft.filters.note)} ariaLabel="Есть заметка"/><span>Есть заметка</span></label><div className="inv-sort-field"><Shared.Select embedded searchable={false} group={db.components.find(c=>c.name==='Auth / Select')} label="Сортировка приглашений" value={sortOptions[draft.sort]} items={Object.values(sortOptions)} onChange={value=>{setDraft({...draft,sort:Object.keys(sortOptions).find(k=>sortOptions[k]===value)});}}/></div></div>;};
 return <section className="invitations genealogy" data-account-state={readOnly?"deactivated":undefined} aria-label="Личные приглашения">
 {blocked?<div className="inv-empty"><EmptyIllustration kind="invitations"/><h2>{member==='client'?'Приглашать партнёров и клиентов можно после оплаты активности':'Приглашать можно после оплаты активности'}</h2><Button Shared={Shared} db={db} label={member==='client'?'Стать партнёром – 120 € в год':'Оплатить активность – 120 €'} tone="Primary" onClick={()=>navigate('shop','activity')}/></div>:<>

 {banner&&<div className="overview overview-comparison inv-shared-banner" data-layout="literal"><BannerCard member={member} attention surface="white" title={banner[0]} description={banner[1]} icon={<>{member==='grace'&&<TimeRing days={invitationOwnerSnapshot.graceDays}/>} {readOnly?<Shared.Icon name="user-cross-linear"/>:icon(member==='partner-no-package'?'box':member==='frozen'?'snowflake':'calendar')}</>} action={banner[2]&&<Button Shared={Shared} db={db} label={banner[2]} tone="White" onClick={()=>navigate(banner[3],banner[4])}/>}/></div>}

 {scenario==='calculating'&&<p className="inv-calculation" role="status">Ранги, шаги и ноги обновятся до {formatUserTime('2026-11-05T10:00:00+03:00',{timeStyle:'short'})}. Состояния и сроки актуальны.</p>}
 <CatalogToolbar chips={filterEntries.flatMap(([key,value])=>Array.isArray(value)?value.map(item=>({key:key+item,label:key==='rank'?'Ранг '+item:filterLabel(key,item),clear:()=>setFilter(key,value.filter(v=>v!==item))})):[{key,label:key==='note'?'С заметкой':(key==='from'?'С ':'По ')+value,clear:()=>setFilter(key,key==='note'?false:'')}])} Shared={Shared} db={db} expandSearch items={funnel.slice(0,2).map(([value,label])=>({value,label,count:unavailable?undefined:personal.filter(c=>inFunnel(c,value)).length}))} value={view.funnel} onChange={v=>setView(old=>({...old,funnel:v,page:1,...(v==='attention'?{sort:'urgency',direction:1}:{})}))} label="Приглашённые" idPrefix="invitations-tab-" panelId="invitations-results" trailing={<Button Shared={Shared} db={db} label="Пригласить" size="48" leadingIcon="Plus" tone="Primary" disabled={locked||unavailable} onClick={()=>setModal({kind:'invite'})}/>} query={view.query} onQueryChange={v=>update('query',v)} searchLabel="Найти приглашённого" resetActive={filterEntries.length>0||!!view.query} onReset={()=>setView(v=>({...v,filters:{},query:'',page:1}))} actions={<div className="participants-filter-actions"><ToolbarFilters Shared={Shared} db={db} label="Фильтры приглашений" applyLabel={({filters})=>unavailable?'Показать результаты':'Показать результаты · '+matching(filters).length} value={{filters:view.filters,sort:view.sort}} invalid={({filters})=>Object.values(incompleteDates).some(Boolean)||Boolean(filters.to&&filters.from>filters.to)} onApply={next=>setView(v=>({...v,...next,direction:v.sort===next.sort?v.direction:1,page:1}))} count={filterEntries.reduce((n,[,v])=>n+(Array.isArray(v)?v.length:1),0)}>{filters}</ToolbarFilters></div>}/>

 {q.length===1&&<p className="inv-hint">Введите ещё один символ для поиска</p>}

 <div id="invitations-results" role="tabpanel" aria-labelledby={'invitations-tab-'+view.funnel}>{scenario==='loading'&&!recovered?<div className="inv-panel inv-loading" role="status" aria-busy="true"><p>Загружаем приглашённых</p>{[0,1,2,3,4].map(i=><div className="inv-skeleton" key={i}/>)}</div>:scenario==='error'&&!recovered?<div className="inv-empty" role="alert"><h2>Список временно недоступен</h2><p>Попробуйте через минуту</p><Button Shared={Shared} db={db} label="Обновить" onClick={()=>setRecovered(true)}/></div>:!results.length?<div className="inv-empty" role="status"><EmptyIllustration kind={cells.length?'search':'invitations'}/><h2>{cells.length?'Никого по этим условиям':'Пока нет лично приглашённых'}</h2><p>{cells.length?'Измените поиск или сбросьте фильтры.':'Поделитесь ссылкой – новые участники появятся здесь сразу после регистрации.'}</p><Button Shared={Shared} db={db} label={cells.length?'Сбросить фильтры':'Пригласить'} disabled={!cells.length&&locked} onClick={()=>cells.length?clear():setModal({kind:'invite'})}/></div>:<div className="inv-panel">
 <MemberTable Shared={Shared} rows={visible} label="Личные приглашения" onOpen={cell=>setSelected(cell.id)} sortKey={view.sort} direction={(['invited','vzr','registered','login'].includes(view.sort)?view.direction===1:view.direction===-1)?'desc':'asc'} onSort={sort} sortKeys={{name:'name',state:'state',pack:'pack',registered:'registered'}} renderStatusDetail={view.funnel==='attention'?cell=><InvitationAttention cell={cell} Shared={Shared}/>:undefined} renderAction={c=>actions(c)}/>

 <div className="inv-pagination">{!mobile&&<div className="inv-page-size"><span>Строк:</span><Shared.Select embedded compact searchable={false} group={db.components.find(c=>c.name==='Auth / Select')} label="Показать приглашённых" value={String(view.pageSize)} items={['10','25','50','100']} onChange={v=>update('pageSize',Number(v))}/></div>}<span role="status">Показано {mobile?1:(page-1)*view.pageSize+1}–{mobile?Math.min(mobileCount,results.length):Math.min(page*view.pageSize,results.length)} из {results.length}</span>{!mobile&&totalPages>1&&<nav aria-label="Страницы приглашённых"><Button Shared={Shared} db={db} icon="Auth / Icon / Back" size="40" label="Предыдущая страница" disabled={page===1} onClick={()=>update('page',page-1)}/><span>{page} / {totalPages}</span><span className="inv-next"><Button Shared={Shared} db={db} icon="Auth / Icon / Back" size="40" label="Следующая страница" disabled={page===totalPages} onClick={()=>update('page',page+1)}/></span></nav>}{mobile&&mobileCount<results.length&&<Button Shared={Shared} db={db} size="40" label="Показать ещё 25" onClick={()=>setMobileCount(n=>n+25)}/>}</div><div ref={sentinel}/>
 </div>}</div>
 </>}
 {person&&<InviteDialog notification={toast} drawer title="Карточка приглашённого" Shared={Shared} db={db} onClose={()=>setSelected(null)} onSwipe={nextPerson} scrollResetKey={person.id} navigation={{label:'Навигация по приглашённым',previous:{label:'Предыдущий приглашённый',disabled:selectedIndex<=0,onClick:()=>nextPerson(-1)},next:{label:'Следующий приглашённый',disabled:selectedIndex<0||selectedIndex>=results.length-1,onClick:()=>nextPerson(1)}}} footer={<Button Shared={Shared} db={db} label="Скопировать контакты" onClick={()=>copy(contacts(person),'Контакты скопированы')}/>}>
 {scenario==='deleted'&&person.id==='irina_demo'&&!recovered?<div role="alert"><h3>Регистрация удалена: 7 дней не было оплаты</h3><Button Shared={Shared} db={db} label="Обновить список" onClick={()=>{setSelected(null);setRecovered(true);}}/></div>:<>
 <div className="inv-detail-person"><MemberAvatar cell={person} Shared={Shared} photo={person.photo} size={56}/><div><h3>{person.name}</h3><p>{person.login}</p></div></div>{badges(person)}{!['registered','client'].includes(person.state)&&<div className="inv-detail-rank"><span>{person.pack||'Без пакета'}</span><MemberRank rank={person.rank}/></div>}
 {!!person.attention.length&&!person.own&&<ul className="inv-reasons">{person.attention.map(r=><li key={r}><InvitationAttention cell={person} Shared={Shared} reason={r} expanded/></li>)}</ul>}
 <div className="inv-inline-actions"><Button Shared={Shared} db={db} label="Написать" disabled={!person.email&&!person.messenger} onClick={()=>write(person)}/><Button Shared={Shared} db={db} label="Позвонить" disabled={!person.phone} onClick={()=>call(person)}/><Button Shared={Shared} db={db} label={reminder(person)?'Отправлено '+reminder(person).sent:'Напомнить'} disabled={!canRemind(person)} onClick={()=>openReminder(person)}/></div>
 {reminder(person)&&<p className="inv-hint">Следующее напоминание – после {reminder(person).next}</p>}{!reminderReason(person)&&<p className="inv-hint">Для этого состояния нет напоминания от компании.</p>}
 <section className="drawer-section inv-detail-section"><h3>Контакты</h3><Facts rows={[["Email",person.email||'Не указан'],['Телефон',person.phone||'Не указан'],['Мессенджер',person.messenger||'Не указан'],['Язык общения',person.language],['День рождения',person.birthday],['Страна и город',person.country+', '+person.city]]}/></section>
 <section className="drawer-section inv-detail-section"><h3>Этап</h3><Facts rows={[["Регистрация",date(person.registered)],['В структуре с',person.placed||'После первой оплаты'],['Срок',person.deadline],['Место',person.path?`${person.path[0]==='L'?'Левая':'Правая'} нога · уровень ${person.path.length}`:'Ещё не в дереве'],['Последний вход',person.lastLogin]]}/>{person.path&&<Button Shared={Shared} db={db} label="Показать в дереве" leadingIcon="Virena / Navigation icon / Branch" onClick={()=>goTree(person)}/>}</section>
 <section className="drawer-section inv-detail-section"><h3>Карьера</h3>{person.pack?<Facts rows={[["Ранг",<MemberRank rank={person.rank}/>],['Закрыто шагов',person.steps]]}/>:<p>Карьера начнётся с покупки пакета</p>}</section>
 <section className="drawer-section inv-detail-section"><h3>Его команда</h3><Facts rows={[["Лично пригласил",`${person.invited} · ${person.partners} партнёра`],['Левая / правая нога',person.counts.join(' / ')]]}/></section>
 <section className="drawer-section inv-detail-section"><h3>Покупки</h3><p>{person.purchases} покупки · {money(person.purchaseSum)}</p><p>Последняя: {person.lastPurchase}</p>{person.activationPack&&<p>При оплате активности получит пакет «{person.activationPack}»</p>}</section>
 {!readOnly&&<section className="drawer-section inv-detail-section"><h3>Ваш доход с него</h3><Facts rows={[["ВЗР за месяц",money(person.monthVzr)],['ВЗР за 12 месяцев',money(person.vzr)],['Вклад в годовой бонус',money(person.annual)]]}/><Button Shared={Shared} db={db} label="Отчёт в финансах" onClick={()=>{setSelected(null);navigate('finances','invitee:'+person.id);}}/></section>}
 <section className="drawer-section inv-detail-section"><h3>История</h3><ol className="inv-history">{Object.values(person.reminders||{}).map(r=><li key={r.sent}>{r.sent} – отправлено напоминание</li>)}{person.history.map(e=><li key={e}>{e}</li>)}</ol></section>
 <section className="drawer-section inv-detail-section"><Note key={person.id} cell={person} value={notes(person)} readOnly={readOnly} failed={actionError==='note'} onSave={text=>{if(scenario==='action-error'){setActionError('note');notify('Не удалось сохранить заметку');return;}setSession(s=>({...s,notes:{...s.notes,[person.id]:{text,at:invitationAsOf}}}));setActionError('');notify('Заметка сохранена');}}/></section>
 </>}
 </InviteDialog>}
 {modal&&<InviteDialog notification={toast} title={{invite:'Пригласить участника',actions:modal.cell?.name,reminder:'Напомнить от компании',preview:'Текст напоминания',contact:'Написать участнику',call:'Позвонить участнику'}[modal.kind]} Shared={Shared} db={db} onClose={()=>setModal(null)} footer={modal.kind==='reminder'?<><Button Shared={Shared} db={db} label="Отмена" onClick={()=>setModal(null)}/><Button Shared={Shared} db={db} label="Просмотреть" tone="Primary" disabled={!canRemind(modal.cell)} onClick={()=>{if(scenario==='action-error'){setActionError('Не удалось открыть текст напоминания. Попробуйте ещё раз.');return;}setModal({kind:'preview',cell:modal.cell});}}/></>:undefined}>
 {modal.kind==='invite'?<div className="inv-dialog-copy"><p>Новые участники будут связаны с вашей активной ячейкой.</p><label>Реферальная ссылка</label><code>https://example.com/register?ref=alexandra92</code><p className="inv-hint">Ссылка для регистрации сейчас недоступна.</p><Button Shared={Shared} db={db} label="Скопировать ссылку" tone="Primary" onClick={()=>copy('https://example.com/register?ref=alexandra92','Ссылка скопирована')}/></div>:modal.kind==='reminder'?<div className="inv-dialog-copy"><strong>{modal.cell.name}</strong><p>{reasons[reminderReason(modal.cell)]}</p><p>Готовое письмо на {modal.cell.email}, язык: {modal.cell.language}. Не чаще одного раза в 48 часов по одной причине.</p><p className="inv-hint">Отправка письма сейчас недоступна.</p>{actionError&&<p role="alert" className="inv-danger">{actionError}</p>}</div>:modal.kind==='preview'?<div className="inv-dialog-copy"><strong>{modal.cell.email}</strong><p>{reminderReason(modal.cell)===1||reminderReason(modal.cell)===4?'Чтобы завершить регистрацию, оплатите активность или совершите первую покупку.':'Проверьте срок активности в личном кабинете. Продление сохранит баллы.'}</p><p className="inv-hint">Письмо не отправлено.</p></div>:modal.kind==='contact'||modal.kind==='call'?<div className="inv-dialog-copy"><p>{modal.cell.name}</p><strong>{modal.kind==='call'?modal.cell.phone:modal.cell.messenger||modal.cell.email}</strong><p className="inv-hint">Контакт: {modal.kind==='call'?'набор номера':'мессенджер или почта'}.</p><Button Shared={Shared} db={db} label="Скопировать контакт" onClick={()=>copy(modal.kind==='call'?modal.cell.phone:modal.cell.messenger||modal.cell.email)}/></div>:null}
 {modal.kind==='actions'&&reminder(modal.cell)&&<p className="inv-hint">Следующее напоминание – после {reminder(modal.cell).next}</p>}
 </InviteDialog>}
 {toast&&!person&&!modal&&createPortal(<div className="auth-toast" role="status">{toast}</div>,document.body)}
 </section>;
}
