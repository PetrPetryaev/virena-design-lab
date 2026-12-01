import React from 'react';
import './tree-leg-metrics.css';
import {formatPoints} from './genealogyData.js';
export function LegParticipantCount({count,tone}){
 return <span className="genealogy-stat-people"><span className="leg-count-full">Участников:</span><span className="leg-count-short"><span className="profile-visually-hidden">Участников:</span><abbr title="Участников" aria-hidden="true">Уч.:</abbr></span> <strong className={tone}>{count??'—'}</strong></span>;
}
export function PlacementCheck({db}){return <span className="own-leg-check" aria-hidden="true"><span data-source-node="27:41275" style={{maskImage:`url(${db.assets['27_41275'].url})`,WebkitMaskImage:`url(${db.assets['27_41275'].url})`}}/></span>;}
export default function TreeLegMetrics({points,counts,placementSide,db,showStrength=false,compactStrength=false,unit='',className='',onSelect,disabled=false,valueLabel=''}){
 return <span className={'genealogy-metrics '+className}>{['Левая нога','Правая нога'].map((label,i)=>{
  const side=i===0?'L':'R',current=placementSide===side,Wrapper=onSelect?'label':'span';
  const weaker=points[i]<points[1-i];
  const weakLabel=compactStrength?'Слабее':'Слабее · усилить';
  return <Wrapper className={`genealogy-leg-stat${current?' is-selected':''}`} key={label}>
   {onSelect&&<input className="own-leg-radio" type="radio" name="own-card-placement" aria-label={`В ${i===0?'левую':'правую'} ногу`} checked={current} disabled={disabled} onChange={()=>onSelect(side)}/>}
   {current&&<PlacementCheck db={db}/>}<span className="genealogy-leg-label">{label}{(current||onSelect)&&<span className="fd-current-badge" aria-hidden={current?undefined:true}>Текущая<span className="profile-visually-hidden"> сторона для новых приглашённых</span></span>}</span>
   <b>{valueLabel&&<span className="leg-value-label">{valueLabel}: </span>}{formatPoints(points[i])}{unit&&' '+unit}</b>{showStrength&&points.every(Number.isFinite)&&points[0]!==points[1]&&<span className={`tree-leg-strength-label ${weaker?'is-weaker':''}`}>{weaker?weakLabel:'Сильнее'}</span>}
   {counts&&<LegParticipantCount count={counts[i]}/>}
  </Wrapper>;})}</span>;
}
