import React,{useState} from 'react';
import {FocusConcept,WorkspaceConcept} from './OverviewWorkConcepts.jsx';
import {ScorecardConcept,GrowthConcept} from './OverviewResultConcepts.jsx';
import Chevron from '../../ds/DatePickerChevron.jsx';

const entries=[
 ['team','Команда'],['binary','Бинар и приглашения'],['finance','Финансы'],['orders','Последние заказы'],
 ['events','События'],['career','Карьера Virena'],['status','Статус'],['bonus','Годовой бонус'],['profile','Профиль и быстрые действия'],
];

function BriefConcept({cards,metrics}){
 const [selected,setSelected]=useState('team');
 return <div className="overview-brief">
  <nav className="overview-brief-index" aria-label="Содержание обзора">
   {entries.map(([key,label])=><button key={key} type="button" aria-current={selected===key?'true':undefined}
    aria-controls="overview-brief-detail" onClick={()=>setSelected(key)}>
    <span>{label}</span><small>{metrics.find(metric=>metric.key===key)?.value}</small><Chevron orientation="right" size={16}/>
   </button>)}
  </nav>
  <section id="overview-brief-detail" aria-label={entries.find(([key])=>key===selected)[1]}>{cards[selected]}</section>
 </div>;
}

const layouts={focus:FocusConcept,workspace:WorkspaceConcept,scorecard:ScorecardConcept,growth:GrowthConcept,brief:BriefConcept};
export default function OverviewConceptLayouts({concept,cards,metrics}){
 const Layout=layouts[concept];
 return <div className="pd-concept-layout"><Layout {...{cards,metrics}}/></div>;
}
