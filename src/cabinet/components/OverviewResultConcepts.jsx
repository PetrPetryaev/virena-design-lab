import React,{useId,useState} from 'react';
import {SegmentedTabs} from '../../ds/SegmentedTabs.jsx';
import './overview-result-concepts.css';

function MetricLinks({metrics,ids}){
 return <nav className="result-metrics" aria-label="Ключевые показатели">
  {metrics.map(({key,label,value})=><a key={key} href={`#${ids[key]}`}><span>{label}</span><strong>{value}</strong></a>)}
 </nav>;
}

function useSections(){
 const id=useId();
 return Object.fromEntries(['profile','team','finance','binary','events','orders','career','status','bonus'].map(key=>[key,`${id}-${key}`]));
}

function Area({name,ids,children}){
 return <div id={ids[name]} className={`result-area result-area-${name}`}>{children}</div>;
}

export function ScorecardConcept({cards,metrics}){
 const ids=useSections();
 return <div className="result-concept result-scorecard">
  <MetricLinks {...{metrics,ids}}/>
  <div className="result-scorecard-money">
   <Area name="finance" ids={ids}>{cards.finance}</Area>
   <Area name="orders" ids={ids}>{cards.orders}</Area>
  </div>
  <div className="result-scorecard-grid">
   {['team','binary','career','status','bonus','events'].map(name=><Area key={name} {...{name,ids}}>{cards[name]}</Area>)}
  </div>
  <Area name="profile" ids={ids}>{cards.profile}</Area>
 </div>;
}

const growthTabs=[
 {value:'team',label:'Команда'}, {value:'rewards',label:'Вознаграждения'}, {value:'activity',label:'Операции'}, {value:'profile',label:'Профиль'},
];
const growthSections={team:['team','binary'],rewards:['status','bonus'],activity:['finance','orders','events'],profile:['profile']};

export function GrowthConcept({cards}){
 const [tab,setTab]=useState('team');
 return <div className="result-concept result-growth">
  <div className="result-growth-path">
   {cards.career}
   <div className="result-growth-people">
    <SegmentedTabs items={growthTabs} value={tab} onChange={setTab} label="Факторы роста" idPrefix="growth-tab-" panelId="growth-detail" surface="page"/>
    <div className="result-growth-people" id="growth-detail" role="tabpanel" aria-labelledby={'growth-tab-'+tab}>
     {growthSections[tab].map(key=><React.Fragment key={key}>{cards[key]}</React.Fragment>)}
    </div>
   </div>
  </div>
 </div>;
}
