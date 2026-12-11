import React from 'react';
import TreeLegMetrics from '../../ds/TreeLegMetrics.jsx';
import CabinetDialog from './CabinetDialog.jsx';
import CabinetButton from './CabinetButton.jsx';
import Facts from './Facts.jsx';
import {activityLabel,legLabel,participantDetails,genealogyCells} from './genealogyData.js';
import './participant-details.css';
import {MemberRegistration,MemberTeam} from './MemberDirectoryFacts.jsx';
import MemberAvatar from './MemberAvatar.jsx';
import MemberRank from './MemberRank.jsx';
import MemberStatus from './MemberStatus.jsx';

export default function ParticipantDetails({cell,Shared,db,onClose,onNavigate,photo,cells=genealogyCells,origin,children,footer,...dialogProps}){
 const person=participantDetails(cell,cells[0]?.login);
 const sponsor=person.sponsor||{};
 const tree=origin==='tree';
 const treeCell=typeof cell.path==='string'&&cells.find(c=>c.path===cell.path&&c.login===cell.login);
 const identity=origin==='invitations'||origin==='admin'?cell:person;
// Active account is path "". Browsing a subtree never changes that boundary.
 const accessibleSponsor=!sponsor?.isCompany && typeof sponsor?.path==='string' && cells.some(c=>c.path===sponsor.path && c.login===sponsor.login);
 const Button=({label,onClick,tone='Soft',disabled=false,icon})=><Shared.Button group={db.components.find(c=>c.name==='Boris / Button')} choice={{Tone:tone,Size:'48'}} label={label} onClick={onClick} disabled={disabled} iconContent={icon?<Shared.Icon name={icon}/>:undefined}/>;
 const go=path=>{onClose();onNavigate?.(path);};
 return <CabinetDialog drawer {...{Shared,db,onClose}} scrollLabel="Сведения и контакты участника" closeLabel="Закрыть информацию об участнике" className={tree?'tree-participant-drawer':undefined} {...dialogProps} headerContent={titleId=><div className="participant-identity"><MemberAvatar cell={{...identity,personal:identity.personal||identity.own}} photo={photo} Shared={Shared} size={48}/><div><p>{origin==='invitations'?'Карточка приглашённого':'Подробная информация'}</p><h2 id={titleId} tabIndex={-1}>{identity.name||identity.login}</h2>{identity.name&&identity.login&&<span>{identity.login}</span>}</div></div>} footer={footer??(treeCell&&onNavigate?<Button label="Показать в дереве" tone="Primary" icon="Virena / Navigation icon / Branch" onClick={()=>go(treeCell.path)}/>:undefined)}>
   {children??<>
   <div className="participant-badges"><MemberStatus state={person.state} Shared={Shared}/>{person.new&&<Shared.Status tone="Info" label="Новый"/>}<span>{person.pack||(tree?'Без статуса':'Без пакета')}</span>{tree&&person.personal&&cell.purchases>0&&<span>Покупает</span>}{person.own?<span>Вы</span>:person.personal?<span>Лично приглашённый</span>:null}</div>
   <p className="participant-activity">{activityLabel(person)}</p>
   <Facts rows={[
    ['Ранг', <MemberRank rank={person.rank}/>],
    ['Закрыто шагов', person.steps],
    ['Спонсор', accessibleSponsor&&onNavigate&&!person.contacts&&!person.own?<CabinetButton {...{Shared,db}} size="40" tone="Soft" label={sponsor.name||sponsor.login} ariaLabel={'Открыть спонсора в дереве: '+(sponsor.name||sponsor.login)} leadingIconContent={<Shared.Icon name="alt-arrow-right-linear"/>} onClick={()=>go(sponsor.path)}/>:sponsor.name||sponsor.login||'—'],
    ['Место в структуре', <>{legLabel(person.path)}{person.path&&` · уровень ${person.path.length} от вас`}</>],
    ...(tree?[['Регистрация',person.registeredAt]]:[['Регистрация · вход',<MemberRegistration cell={person}/>]]),
    ...(tree&&(person.own||person.personal)?[['Последний вход',cell.lastLogin||'—'],['Прогресс по курсам',cell.courseProgress??'—']]:[]),
    [tree?'Команда':'Команда и ВЗР', <MemberTeam cell={person} showIncome={!tree}/>],
    ['В структуре с',person.placedAt],
    ...(person.location?[['Страна и город',person.location]]:[])
   ]}/>
   <section aria-label="Ноги участника"><TreeLegMetrics points={person.points} counts={person.counts} showStrength unit={tree?"баллы":"BV"} valueLabel={person.own?"Остаток":""} className="participant-legs"/></section>
   <section className="drawer-section participant-contacts"><h3>Контакты</h3>
    {person.contacts?<><p className="participant-note">Вы видите контакты как спонсор участника</p><Facts rows={[
     ['Email',person.contacts.email], ['Телефон',person.contacts.phone||'Не указан'],
     ['Мессенджер',person.contacts.messenger||'Не указан'], ['Язык общения',person.contacts.language],
     ['День рождения',person.contacts.birthday]
    ]}/><p className="participant-note">Связаться с участником можно по указанным контактам.</p></>:person.own?<p className="participant-note">Ваши контакты доступны в разделе «Мой профиль»</p>:<><p className="participant-note">{tree?'Личные данные видит спонсор участника':`Контакты видит спонсор участника: ${sponsor.login||'—'}`}</p>{!accessibleSponsor&&<p className="participant-note">Спонсор находится вне вашей структуры</p>}</>}
   </section>
   {tree&&person.personal&&cell.note&&<section className="drawer-section participant-contacts"><h3>Личная заметка</h3><p>{cell.note}</p><p className="participant-note">Видна только вам</p></section>}
   </>}
 </CabinetDialog>;
}
