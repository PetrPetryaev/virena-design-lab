import MemberOwnBadge from './MemberOwnBadge.jsx';
import React from 'react';
import DataTable from '../../ds/DataTable.jsx';
import MemberAvatar from './MemberAvatar.jsx';
import MemberStatus,{memberStatusLabel} from './MemberStatus.jsx';
import MemberPackage from './MemberPackage.jsx';
import MemberRank from './MemberRank.jsx';
import {activityLabel} from './genealogyData.js';
import {registeredLabel,lastLoginLabel} from './memberDirectory.js';
import {money,date} from './invitationsData.js';
import './member-table.css';
export function MemberIdentity({cell,Shared,onOpen,note,invitation=false}){
 const name=invitation&&cell.name?cell.name:cell.displayName||(cell.personal&&cell.name?cell.name:cell.login);
 const meta=cell.state==='filling'?'':[cell.name&&cell.personal?cell.login||(cell.stage==='invited'?cell.email:''):'Участник структуры',cell.personal?cell.country:null].filter(Boolean).join(' · ');
 return <button type="button" className="member-table-person" aria-label={'Подробная информация: '+name} onClick={e=>{e.stopPropagation();onOpen(cell);}}><MemberAvatar cell={cell} Shared={Shared} photo={cell.personal?cell.photo:null}/><span className="member-table-identity"><span className="member-table-name"><strong className="ds-table-line" title={name}>{name}</strong>{!invitation&&cell.new&&<Shared.Status label="Новый" tone="Info"/>}{cell.own&&<MemberOwnBadge/>}{note&&<span className="inv-note-icon" title="Есть личная заметка" role="img" aria-label="Есть личная заметка"><Shared.Icon name="pen-new-square-linear"/></span>}</span>{!invitation&&meta&&<small className="ds-table-line" title={meta}>{meta}</small>}</span></button>;
}
const noRank=state=>['invited','expired','registered','client','blocked','inactive','filling','inheritance'].includes(state);
const structureSide=cell=>{
 if(cell.outside)return 'Вне вашей структуры';
 if(!cell.path&&!cell.plannedLeg||['expired','blocked','inactive','filling','inheritance'].includes(cell.state))return '—';
 const side=cell.path?.[0]||cell.plannedLeg;
 if(cell.path||cell.stage)return side==='L'?'Левая':'Правая';
 return side==='L'?'Встанет слева':'Встанет справа';
};
export default function MemberTable({Shared,rows,onOpen,renderAction,sortKey,direction,onSort,sortKeys={},renderStatusDetail,loading=false,label,invitation=false,attention=false,noteFor}){
 const columns=[
 {key:'person',label:'Участник',sort:sortKeys.name||'name',width:invitation?'minmax(146px,1.15fr)':'minmax(180px,1.15fr)',render:c=><MemberIdentity cell={c} Shared={Shared} onOpen={onOpen} invitation={invitation} note={noteFor?.(c)}/>},
 {key:'status',label:'Состояние',sort:sortKeys.state,width:invitation?'minmax(140px,1.05fr)':'minmax(160px,1.05fr)',render:c=>{
   const detail=activityLabel(c);
   return <div className="ds-table-stack">{!attention&&<MemberStatus state={c.state} Shared={Shared} invitation={invitation}/>}
    {renderStatusDetail?.(c)??(detail&&detail!==memberStatusLabel(c.state,invitation)&&<small className="ds-table-line" title={detail}>{detail}</small>)}
   </div>;
  }},
 {key:'package',label:invitation?'Статус · ранг':'Пакет',sort:sortKeys.pack||'rank',width:invitation?'minmax(118px,.8fr)':'minmax(120px,.8fr)',render:c=><div className="ds-table-stack"><MemberPackage pack={c.pack} empty={noRank(c.state)?'—':invitation?'Без статуса':'Без пакета'}/>{!noRank(c.state)&&<MemberRank rank={c.rank}/>}</div>},
 {key:'structure',label:'Структура',sort:sortKeys.level,width:invitation?'minmax(104px,.85fr)':'minmax(125px,.85fr)',render:c=><div className="ds-table-stack"><span>{structureSide(c)}</span><small>{c.outside||!c.path&&!c.plannedLeg||c.state==='expired'?'':c.path?'Уровень '+c.path.length:c.stage?'Прогноз':'После оплаты'}</small></div>},
 {key:'registered',label:'Регистрация',sort:sortKeys.registered,width:invitation?'minmax(108px,1fr)':'minmax(155px,1fr)',render:c=><div className="ds-table-stack"><span>{invitation&&c.invitedOn&&!c.registered?date(c.invitedOn):c.state==='filling'?'—':registeredLabel(c)}</span>{invitation&&c.invitedOn&&!c.registered?<small>Приглашён</small>:c.state!=='filling'&&<small className="ds-table-line" title={c.personal?c.lastLogin:undefined}>{lastLoginLabel(c).replace(/^Вход /,'')}</small>}</div>},
 ...(invitation?[
  {key:'inviteCount',label:'Пригласил',sort:'invited',width:'minmax(98px,.85fr)',render:c=>c.invited==null?'—':<div className="ds-table-stack"><span>{c.invited}</span><small>Партнёров: {c.partners??0}</small></div>},
  {key:'income',label:'ВЗР за год',sort:'vzr',width:'minmax(118px,.85fr)',render:c=>c.vzr==null?'—':<span className="inv-amount">{money(c.vzr)}</span>},
 ]:[]),
 {key:'action',label:'',width:'104px',className:'ds-table-action',render:renderAction},
 ];
 return <DataTable columns={columns} rows={rows} rowKey={c=>c.id||c.login} sortKey={sortKey} direction={direction} onSort={onSort} Shared={Shared} label={label} onRowClick={onOpen} loading={loading} layout={invitation?'invitations':'directory'} rowClassName={invitation?c=>['blocked','inactive'].includes(c.state)?'inv-row-muted':'':undefined}/>;
}
