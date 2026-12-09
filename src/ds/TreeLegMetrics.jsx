import StatusChip from './StatusChip.jsx';
import React,{useId} from 'react';
import '../cabinet/components/tree-leg-metrics.css';
import {formatValue as formatPoints} from '../numberFormat.js';
const pointPlural=new Intl.PluralRules('ru-RU');
const pointUnits={one:'балл',few:'балла',many:'баллов',other:'балла'};
export function LegParticipantCount({count,tone}){
 return <span className="genealogy-stat-people"><span className="leg-count-full">Участников:</span><span className="leg-count-short"><span className="profile-visually-hidden">Участников:</span><abbr title="Участников" aria-hidden="true">Уч.:</abbr></span> <strong className={tone}>{count??'—'}</strong></span>;
}
export function PlacementCheck({db}){return <span className="own-leg-check" aria-hidden="true"><span data-source-node="27:41275" style={{maskImage:`url(${db.assets['27_41275'].url})`,WebkitMaskImage:`url(${db.assets['27_41275'].url})`}}/></span>;}
export default function TreeLegMetrics({points,counts,placementSide,db,showStrength=false,compactStrength=false,unit='',className='',onSelect,disabled=false,valueLabel='',weakerLabel,radioName,orientation='horizontal',group}){
 const id=useId();
 const metrics=<span className={'genealogy-metrics '+className} data-orientation={orientation} data-placement={placementSide ? true : undefined}>{['Левая нога','Правая нога'].map((label,i)=>{
  const side=i===0?'L':'R',current=placementSide===side,Wrapper=onSelect?'label':'span';
  const suffix=unit==='баллы'?(Number.isFinite(points[i])?pointUnits[pointPlural.select(points[i])]:''):unit;
  const weaker=points[i]<points[1-i];
  const weakLabel=weakerLabel??(compactStrength?'Слабее':'Слабее · усилить');
  return <Wrapper className={`genealogy-leg-stat${current?' is-selected':''}`} key={label}>
   {onSelect&&<input className="own-leg-radio" type="radio" name={radioName??id} aria-label={`В ${i===0?'левую':'правую'} ногу`} checked={current} disabled={disabled} onChange={()=>onSelect(side)}/>}
   {current&&<PlacementCheck db={db}/>}<span className="genealogy-leg-label">{label}{(current||onSelect)&&<StatusChip className="fd-current-badge" tone="Info" hiddenFromReader={current?undefined:true}>Текущая<span className="profile-visually-hidden"> сторона для новых приглашённых</span></StatusChip>}</span>
   <b>{valueLabel&&<span className="leg-value-label">{valueLabel}: </span>}{formatPoints(points[i])}{suffix&&' '+suffix}</b>{showStrength&&points.every(Number.isFinite)&&points[0]!==points[1]&&<StatusChip tone={weaker?'Warning':'Neutral'} className={`tree-leg-strength-label ${weaker?'is-weaker':''}`}>{weaker?weakLabel:'Сильнее'}</StatusChip>}
   {counts&&<LegParticipantCount count={counts[i]}/>}
  </Wrapper>;})}</span>;
 return group?<fieldset className={group.className}>
  <legend>{group.label}</legend>
  {group.description}
  {metrics}
 </fieldset>:metrics;
}
