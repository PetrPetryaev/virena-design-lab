import React from 'react';
import {useProfileSession} from './profileSession.js';
import {readNotificationChannels,saveNotificationChannel} from './notificationData.js';
import './notification-channels.css';

const types=[['news','Новости компании'],['offers','Акции'],['partners','Новые партнёры в первой линии'],['career','Изменения статуса и ранга'],['calendar','События календаря'],['activity','Активность заканчивается через 30 дней']];
const options=['Кабинет','Почта','Telegram'];
export default function NotificationChannels({Shared,db}){
 const session=useProfileSession();
 const channels=readNotificationChannels(session.channels);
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
