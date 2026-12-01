import React from 'react';
import {reasons} from './invitationsData.js';
import './invitation-attention.css';

const titles={
  1:'Ожидается первая оплата',
  2:'Требуется продление активности',
  3:'Аккаунт заморожен',
  4:'Ожидается первая оплата',
  5:'Заканчивается срок активности',
  6:'Нет партнёрского пакета',
  7:'Заканчивается срок повышения пакета',
  8:'Доступен пакет за покупки',
};

export default function InvitationAttention({cell,Shared,reason=cell.attention[0],withName=false,expanded=false}){
 const title=titles[reason]||reasons[reason];
 if(!title)return null;
 const detail=reason===cell.attention[0]&&cell.deadline?cell.deadline:reasons[reason];
 return <span className={'inv-attention-copy'+(expanded?' is-expanded':'')}>
  {withName&&<strong className="inv-attention-name">{cell.name}</strong>}
  {expanded?<><span className="inv-attention-title">{title}</span><small>{detail}</small>{detail!==reasons[reason]&&<small>{reasons[reason]}</small>}</>:<Shared.Status label={title} tone="Neutral"/>}
  {cell.reminders?.[reason]?.sent&&<Shared.Status label="Напоминание отправлено" tone="Neutral"/>}
 </span>;
}
