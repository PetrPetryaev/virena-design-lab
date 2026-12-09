import React, {useId, useState} from 'react';
import Disclosure from '../../ds/Disclosure.jsx';
import {SegmentedTabs} from '../../ds/SegmentedTabs.jsx';
import './overview-work-concepts.css';

export function FocusConcept({cards}){
 return <div className="overview-work-concept overview-focus">
  <div className="overview-focus-columns">
   <section className="overview-work-stack" aria-label="Работа с командой">
    {cards.team}
    <Disclosure variant="card" summary="Финансы и бинар">
     <div className="overview-work-grid">{cards.finance}{cards.binary}{cards.bonus}</div>
    </Disclosure>
    <Disclosure variant="card" summary="Статус и развитие">
     <div className="overview-work-grid">{cards.career}{cards.status}</div>
    </Disclosure>
    <Disclosure variant="card" summary="Заказы">{cards.orders}</Disclosure>
    <Disclosure variant="card" summary="Профиль и быстрые действия">{cards.profile}</Disclosure>
   </section>
   <section className="overview-work-stack" aria-label="Предстоящие события">{cards.events}</section>
  </div>
 </div>;
}

const workspaceTabs=[
 {value:'team',label:'Команда'},
 {value:'finance',label:'Финансы'},
 {value:'development',label:'Развитие'},
 {value:'profile',label:'Профиль'},
];

export function WorkspaceConcept({cards}){
 const [tab,setTab]=useState('team');
 const id=useId();
 const panelId=`${id}-panel`;
 return <div className="overview-work-concept overview-workspace">
  <SegmentedTabs items={workspaceTabs} value={tab} onChange={setTab} label="Разделы обзора" idPrefix={`${id}-tab-`} panelId={panelId} surface="page"/>
  <div className="overview-workspace-panel" role="tabpanel" id={panelId} aria-labelledby={`${id}-tab-${tab}`}>
   {tab==='team'&&<div className="overview-work-grid">{cards.team}{cards.events}{cards.binary}</div>}
   {tab==='finance'&&<div className="overview-work-grid">{cards.finance}{cards.bonus}{cards.orders}</div>}
   {tab==='development'&&<div className="overview-work-grid">{cards.career}{cards.status}</div>}
   {tab==='profile'&&cards.profile}
  </div>
 </div>;
}
