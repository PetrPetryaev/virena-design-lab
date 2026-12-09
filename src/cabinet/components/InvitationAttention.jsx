import React from 'react';
import {reasons} from './invitationsData.js';
import './invitation-attention.css';

const titles={
  1:'Ожидается первая оплата',
  2:'Требуется продление активности',
  3:'Аккаунт заморожен',
  4:'Ожидается первая оплата',
  5:'Заканчивается срок активности',
  6:'Без статуса',
  7:'Заканчивается 90-дневное окно',
  8:'Покупки дают право на статус',
};

export default function InvitationAttention({cell,Shared,reason=cell.attention[0],withName=false,expanded=false}){
 const title=titles[reason]||reasons[reason];
 if(!title)return null;
 const first=reason===cell.attention[0];
 const deadline=first&&[1,2,3,4,5].includes(reason)&&cell.deadline;
 const explanation=deadline?({
  1:'Чтобы сохранить регистрацию, нужна оплата активности или первая покупка.',
  2:'Продление сохранит накопленные баллы.',
  3:'Возобновление активности стоит 240 €.',
  4:reasons[reason],
 })[reason]:reasons[reason];
 return <span className={'inv-attention-copy'+(expanded?' is-expanded':'')}>
  {withName&&<strong className="inv-attention-name">{cell.name}</strong>}
  <span className="inv-attention-title">{title}</span>
  {expanded&&<>{deadline&&<small>{deadline}</small>}{explanation&&<small>{explanation}</small>}</>}
  {cell.reminders?.[reason]?.sent&&<Shared.Status label="Напоминание отправлено" tone="Neutral"/>}
 </span>;
}
