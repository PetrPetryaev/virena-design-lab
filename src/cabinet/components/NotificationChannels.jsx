import React from 'react';
import {useProfileSession} from './profileSession.js';
import {readNotificationChannels,saveNotificationChannel} from './notificationData.js';
import {ProfileSelect} from '../../ds/ProfileSelect.jsx';
import './notification-channels.css';

const types=[['news','Новости компании'],['offers','Акции'],['partners','Новые партнёры в первой линии'],['career','Изменения статуса и ранга'],['calendar','События календаря'],['activity','Активность заканчивается через 30 дней']];
const options=['Кабинет','Почта','Telegram'];
export const mandatoryNotificationLabels=['Финансовые операции','Безопасность аккаунта','Окончание активности через 7 и 3 дня','Напоминания на 5-й и 7-й день после регистрации'];
const deliveryChoices=['Telegram','Почта','Выкл.'];
export default function NotificationChannels({Shared,db,deliveryOnly=false}){
 const session=useProfileSession();
 const channels=readNotificationChannels(session.channels);
 if(deliveryOnly)return <div className="profile-notification-list">
  {types.map(([key,label])=>{
   const delivery=channels[key].filter(channel=>channel!=='Кабинет');
   const value=delivery.length>1?'Telegram и почта':delivery[0]||'Выкл.';
   return <ProfileSelect key={key} {...{Shared,db,label,value}} items={delivery.length>1?[...deliveryChoices,value]:deliveryChoices}
    onChange={choice=>saveNotificationChannel(key,[...channels[key].filter(channel=>channel==='Кабинет'),...(choice==='Выкл.'?[]:choice===value?delivery:[choice])],channels)}/>;
  })}
  {mandatoryNotificationLabels.map(label=><p key={label}><span>{label}</span><small>Почта · Обязательно</small></p>)}
 </div>;
 const checkbox=db.components.find(component=>component.name==='Boris / Checkbox');
 return <table className="notification-channels" aria-label="Каналы уведомлений">
  <thead><tr>
   <th scope="col">Тип уведомления</th>
   {options.map(option=><th key={option} scope="col">{option}</th>)}
  </tr></thead>
  <tbody>{types.map(([key,label])=><tr key={key}>
   <th scope="row">{label}</th>
   {options.map(option=><td key={option}>
    <Shared.Toggle group={checkbox} value={channels[key].includes(option)} ariaLabel={`${label}: ${option}`}
     onChange={checked=>saveNotificationChannel(key,checked?[...channels[key],option]:channels[key].filter(item=>item!==option),channels)}/>
   </td>)}
  </tr>)}</tbody>
 </table>;
}
