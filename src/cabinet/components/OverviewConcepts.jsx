import React from 'react';
import OverviewConceptLayouts from './OverviewConceptLayouts.jsx';
import './overview-concepts.css';

const concepts=[['focus','Главное'],['scorecard','Показатели'],['workspace','Рабочее пространство'],['growth','Рост'],['brief','Краткий обзор']];
export const isOverviewConcept=value=>concepts.some(([key])=>key===value);

export default function OverviewConcepts({concept,cards,metrics}){
 const href=value=>{const url=new URL(window.location.href);if(value)url.searchParams.set('overviewConcept',value);else url.searchParams.delete('overviewConcept');return url.pathname+url.search+url.hash;};
 return <><nav className="overview-concept-nav" aria-label="Варианты главной">
  <label className="overview-concept-picker">Версия главной
   <select value={concept} onChange={event=>window.location.assign(href(event.target.value))}>
    {concepts.map(([key,label])=><option key={key} value={key}>{label}</option>)}
    <option value="">Исходная главная</option>
   </select>
  </label>
  {concepts.map(([key,label])=><a key={key} href={href(key)} aria-current={concept===key?'page':undefined}>{label}</a>)}
  <a href={href('')}>Исходная главная</a>
 </nav><OverviewConceptLayouts {...{concept,cards,metrics}}/></>;
}
