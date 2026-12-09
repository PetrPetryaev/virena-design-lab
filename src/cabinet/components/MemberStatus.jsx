import React from 'react';
import {invitationStates} from './invitationsData.js';
export const memberStates={invited:'Приглашён',expired:'Срок приглашения истёк',registered:'Ждёт оплаты',partner:'Активен',grace:'Льготное окно',frozen:'Заморожен',client:'Клиент',blocked:'Заблокирован',inactive:'Неактивна',inheritance:'Оформляется наследство',deactivated:'Деактивирован'};
export function memberStatusLabel(state,invitation=false){
 return (invitation?invitationStates[state]:memberStates[state])||'Неизвестно';
}
export default function MemberStatus({state,Shared,invitation=false}){
 return <Shared.Status tone={state==='partner'?'Success':state==='grace'?'Danger':'Neutral'} label={memberStatusLabel(state,invitation)}/>;
}
