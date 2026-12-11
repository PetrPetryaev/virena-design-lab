import BackButton from '../../ds/BackButton.jsx';
import React,{useState} from 'react';
import CatalogToolbar from '../../CatalogToolbar.jsx';
import ToolbarFilters from '../../ToolbarFilters.jsx';
import wordmark from '../../assets/virena-logo.svg';
import Button from './CabinetButton.jsx';
import {ProfileCard} from '../../ds/ProfileCard.jsx';
import NotificationChannels,{mandatoryNotificationLabels} from './NotificationChannels.jsx';
import {ProfileSelect} from './Profile.jsx';
import {subscriptionRenewalEvent} from './subscriptionRenewal.js';
import {overviewTime} from './overviewData.js';
import {useLocale} from '../../i18n.js';
import './notification-center.css';

const events=[
 ['money','Начислено вознаграждение','Начисление за месяц доступно в истории операций.','Reward credited','Your monthly reward is available in transaction history.','finances','2026-11-05T14:05:00+03:00'],
 ['team','Новый лично приглашённый','Участник завершил регистрацию.','A new direct invite','Your invitee finished signing up.','invitations','2026-11-05T13:40:00+03:00'],
 ['career','Обновлён ранг','Посмотрите прогресс до следующего ранга.','Rank updated','See your progress toward the next rank.','overview','2026-11-05T09:45:00+03:00'],
 ['system','Подтвердите email','Подтверждение доступно в контактах профиля.','Verify your email','Verify your address in your profile contacts.','profile','2026-11-05T09:32:00+03:00'],
 ['team','Обновилась структура команды','Откройте ветку, чтобы посмотреть участников.','Team structure updated','Open the branch to see its members.','genealogy','2026-11-04T14:07:00+03:00'],
 ['money','Обновлён статус выплаты','Подробности доступны в финансах.','Withdrawal status updated','See the details in Finances.','finances','2026-11-04T12:32:00+03:00'],
 ['system','Новое мероприятие','Дата и время появились в календаре.','New event','See the date and time in the calendar.','calendar','2026-11-04T10:15:00+03:00'],
 ['career','Обновился статус','Условия статуса доступны на главной.','Status updated','See status requirements on the home page.','overview','2026-11-03T18:00:00+03:00'],
 ['system','Открыт курс','Материалы доступны в разделе обучения.','Course available','The materials are available in Learning.','learning','2026-11-03T14:00:00+03:00'],
 ['team','Новая регистрация по ссылке','Результаты доступны в личных приглашениях.','New referral sign-up','See the result in your invitations.','invitations','2026-11-03T11:00:00+03:00'],
 ['system','Новости компании','Откройте ленту новостей Virena.','Company news','Open the Virena news feed.','news','2026-11-02T14:00:00+03:00'],
 ['system','Ответ поддержки','Перейдите в поддержку, чтобы прочитать ответ.','Support replied','Open Support to read the reply.','support','2026-11-02T12:00:00+03:00'],
];
const types={ru:{money:'Деньги',team:'Команда',career:'Карьера',system:'Система'},en:{money:'Money',team:'Team',career:'Career',system:'System'}};
const noticeStatuses={'Любой статус':'all','Непрочитанные':'new','Прочитанные':'read'};

function readIds(){
 const fallback=[4,5,6,7,8,9,10,11];
 try{
  const saved=JSON.parse(localStorage.getItem('virena-inbox-read'));
  return Array.isArray(saved)?saved:fallback;
 }catch{return fallback;}
}
export function useInbox(restricted=false,financeScenario){
 const [read,setRead]=useState(readIds);
 const mark=id=>setRead(old=>{
  const next=[...new Set([...old,...(Array.isArray(id)?id:[id])])];
  try{localStorage.setItem('virena-inbox-read',JSON.stringify(next));}catch{}
  return next;
 });
 const renewal=subscriptionRenewalEvent(financeScenario);
 const unread=events.filter(([kind],id)=>(!restricted||kind==='system')&&!read.includes(id)).length;
 return {readIds:read,mark,renewal,count:unread+(renewal&&!read.includes(renewal.id)?1:0)};
}

function Channels({Shared,db,navigate}){
 return <section className="profile notice-settings" aria-label="Настройки уведомлений">
  <ProfileCard title="Каналы уведомлений" description="Выберите, где получать уведомления каждого типа.">
   <NotificationChannels {...{Shared,db}}/>
  </ProfileCard>
  <ProfileCard title="Обязательные письма" description="Эти сообщения всегда приходят на почту.">
   <ul>{mandatoryNotificationLabels.map(label=><li key={label}>{label}</li>)}</ul>
  </ProfileCard>
  <ProfileCard title="Telegram" description="Подключите бота в настройках профиля, чтобы получать уведомления в Telegram.">
   <div className="profile-card-actions"><Button {...{Shared,db}} size="40" label="Настройки Telegram-бота" onClick={()=>navigate('settings')}/></div>
  </ProfileCard>
  <ProfileCard title="Шаблоны уведомлений">
   <div className="profile-card-actions">
    <Button {...{Shared,db}} size="40" label="Пример письма" onClick={()=>navigate('notifications','email')}/>
    <Button {...{Shared,db}} size="40" label="Пример сообщения Telegram" onClick={()=>navigate('notifications','telegram')}/>
   </div>
  </ProfileCard>
 </section>;
}

function ChannelMessage({Shared,db,intent,navigate}){
 const email=intent==='email';
 return <section className="notice-template">
  <BackButton {...{Shared,db}} label="К настройкам уведомлений" onClick={()=>navigate('notifications','settings')}/>
  <article data-channel={intent} className="notice-message" data-surface="white">
   <div className="notice-message-channel">
    <img src={wordmark} alt="Virena"/>
    <span>{email?'Пример письма':'Пример сообщения Telegram'}</span>
    {email&&<span>Отправитель · Virena</span>}
   </div>
   <div className="notice-message-copy">
    <h2>Поступление на бонусный счёт</h2>
    <p>Здравствуйте, Александра! Начисление за месяц доступно в истории операций.</p>
    <Button {...{Shared,db}} size="40" tone="Primary" label="Открыть финансы" onClick={()=>navigate('finances')}/>
   </div>
  </article>
 </section>;
}

export default function NotificationCenter({Shared,db,intent,navigate,inbox,compact=false,restricted=false}){
 const locale=useLocale(),typeLabels=types[locale];
 const [type,setType]=useState('all'),[status,setStatus]=useState('all');
 if(intent==='settings'&&!compact)return <Channels {...{Shared,db,navigate}}/>;
 if(['email','telegram'].includes(intent)&&!compact)return <ChannelMessage {...{Shared,db,intent,navigate}}/>;
 const renewal=inbox.renewal;
 const allRows=events.map(([key,ruTitle,ruDescription,enTitle,enDescription,target,instant],id)=>({key,title:locale==='en'?enTitle:ruTitle,description:locale==='en'?enDescription:ruDescription,target,instant,id}))
  .filter(({key})=>!restricted||key==='system');
 if(renewal)allRows.unshift({...renewal,title:locale==='en'?renewal.enTitle:renewal.title,description:locale==='en'?renewal.enDescription:renewal.description});
 const rows=compact?allRows.slice(0,10):allRows.filter(({key,id})=>(type==='all'||type===key)&&(status==='all'||(status==='read')===inbox.readIds.includes(id)));
 const settings=<Button {...{Shared,db}} size="40" tone="Ghost" icon="settings-linear" label="Настроить уведомления" onClick={()=>navigate('notifications','settings')}/>;
 return <section className={'notice-center'+(compact?' compact':'')} aria-label="Уведомления">
 {compact&&<div className="notice-compact-header"><strong>Уведомления</strong>
  <div className="notice-compact-actions">{settings}
   <Button {...{Shared,db}} size="40" tone="Ghost" icon="alt-arrow-right-linear" label="Все уведомления"
    href="?tab=cabinet&page=notifications" onClick={event=>{
     if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
     event.preventDefault();navigate('notifications');
    }}/>
  </div>
 </div>}
 {!compact&&<CatalogToolbar {...{Shared,db}} label="Категории уведомлений" value={type} onChange={setType}
  items={[{value:'all',label:'Все'},...Object.entries(typeLabels).filter(([key])=>!restricted||key==='system').map(([value,label])=>({value,label}))]}
  idPrefix="notice-category-" panelId="notice-results" chips={status==='all'?[]:[{key:'status',label:Object.keys(noticeStatuses).find(label=>noticeStatuses[label]===status),clear:()=>setStatus('all')}]}
  onReset={()=>setStatus('all')} actions={<ToolbarFilters {...{Shared,db}} label="Фильтры уведомлений" value={status} onApply={setStatus} count={status==='all'?0:1}>
   {(draft,setDraft)=><ProfileSelect {...{Shared,db}} label="Статус уведомления" items={Object.keys(noticeStatuses)} value={Object.keys(noticeStatuses).find(label=>noticeStatuses[label]===draft)} onChange={label=>setDraft(noticeStatuses[label])}/>}
  </ToolbarFilters>} trailing={settings}/>}
 <div className="notice-content" data-surface="white">
 <div className="notice-feed" id={compact?undefined:'notice-results'} role={compact?undefined:'tabpanel'} aria-labelledby={compact?undefined:'notice-category-'+type}>
  {rows.map(({key,title,description,target,instant,id})=><button type="button" key={id} data-kind={key} data-unread={!inbox.readIds.includes(id)} onClick={()=>{inbox.mark(id);navigate(target);}}>
   <span className="notice-row-main"><span className="notice-row-heading"><strong>{title}</strong>{!inbox.readIds.includes(id)&&<span className="notice-unread" aria-hidden="true"/>}</span><span className="notice-description">{description}</span><span className="notice-type">{typeLabels[key]}</span></span>
   <time dateTime={instant}>{overviewTime(instant)}</time>
   {!inbox.readIds.includes(id)&&<span className="profile-visually-hidden">Непрочитано</span>}
  </button>)}{!rows.length&&<p>Таких уведомлений пока нет</p>}
 </div>
 {!compact&&rows.some(row=>!inbox.readIds.includes(row.id))&&<div className="notice-actions">
  <Button Shared={Shared} db={db} size="40" label="Отметить прочитанными" onClick={()=>inbox.mark(rows.map(row=>row.id))}/>
 </div>}
 </div>
 </section>;
}
