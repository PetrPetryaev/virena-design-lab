import ProgressMeter from '../../ds/ProgressMeter.jsx';
import Disclosure from '../../ds/Disclosure.jsx';
import React from 'react';
import {displayDay} from '../../userTime.js';
import {formatCents,formatValue} from '../../numberFormat.js';
import {careerLevels,firstRankGift} from './careerData.js';
import Facts from './Facts.jsx';
import RankStar from '../../ds/StarIcon.jsx';

export function RankMeter({steps,target,compact=false}){
 return <ProgressMeter value={steps} max={target} label="Шаги до следующего ранга" compact={compact}/>;
}
export function rankCaption({state,rank,steps,target}){
 if(state==='no-package')return 'Карьера начнётся после получения статуса';
 if(!target)return 'Максимальный ранг';
 const remaining=Math.max(0,target-steps);
 if(!remaining)return 'Шаги для следующего ранга набраны';
 const word={one:'шаг',few:'шага',many:'шагов'}[new Intl.PluralRules('ru').select(remaining)];
 return `Ещё ${remaining} ${word} до ${rank+1}-го ранга`;
}
export function CompactRankProgress({rank,steps,frozen,noPackage}){
 const target=careerLevels[rank]?.[0];
 return <>
  {target&&!noPackage&&<RankMeter steps={steps} target={target} compact/>}
  <p>{frozen?'Активность заморожена':rankCaption({state:noPackage?'no-package':'ready',rank,steps,target})}</p>
 </>;
}
export function RankLegConditions({legs}){
 return <div className="pd-rank-legs">{legs.map(({status,detail},i)=><div className="pd-rank-leg" key={i}>
  <small>{i===0?'Левая нога':'Правая нога'}</small>
  <strong>{status}</strong>
  {detail&&<small>{detail}</small>}
 </div>)}</div>;
}
const rankLabel=rank=>`${rank} ${{one:'звезда',few:'звезды',many:'звёзд'}[new Intl.PluralRules('ru').select(rank)]}`;
export function RankTitle({rank}){
 return <div className="pd-rank-hero">
  <strong className="pd-rank-value">{rank?rankLabel(rank):'Ранга нет'}</strong>
  <div className="pd-rank-stars" aria-hidden="true">{careerLevels.map(([count],index)=><span key={count} className={index<rank?'earned':''}><RankStar/></span>)}</div>
 </div>;
}
export default function CareerDetails({career,initialExpanded=false,compact=false}){
 const {rank,steps,target,state,deadline,daysLeft,bonusCents,legs}=career;
 const active=state!=='no-package'&&Boolean(target);
 const stepRule='Один шаг за закрытый цикл';
 const legRule='В каждой ветви нужен лично приглашённый активный партнёр. Льготное окно учитывается.';
 const bonusRule='5% бинарного бонуса с даты предыдущего ранга.';
 return <div className={'pd-rank-details'+(compact?' pd-rank-overview':'')}>
  {state==='earned'&&<section className="pd-rank-note"><h3>Поздравляем с новым рангом!</h3><p>Вы получили две звезды за 15 шагов и выполнение условий в обеих ветвях.</p></section>}
  {state==='frozen'&&<section className="pd-rank-note"><h3>Активность заморожена</h3><p>Достигнутый ранг сохранён. Продлите активность, чтобы продолжить карьеру.</p></section>}
  {state==='grace'&&<section className="pd-rank-note"><h3>Льготное окно</h3><p>До окончания окна осталось 2 дня. Продлите активность, чтобы сохранить баллы.</p></section>}
  <section>{compact&&active?<div className="pd-rank-goal"><h3>Шаги до {rank+1}-го ранга</h3><strong>{formatValue(Math.min(steps,target))} из {formatValue(target)}</strong></div>:<h3>{active?`${formatValue(Math.min(steps,target))} из ${formatValue(target)} шагов до следующего ранга`:rankCaption(career)}</h3>}
   {active&&<RankMeter steps={steps} target={target}/>}
   {active&&!compact&&<small>{stepRule}</small>}
   {!target&&<p>Шагов за всё время: {formatValue(steps)}</p>}
  </section>
  {compact&&active&&<>
   {rank>0&&<section><h3>Условия в ветвях</h3>
    {legs.every(person=>!person)?<p>В обеих ветвях нужен партнёр {rank}-го ранга или выше.</p>:
     <Facts rows={legs.map((person,i)=>[i===0?'Левая нога':'Правая нога',person?'Выполнено · '+person.name:'Нужен партнёр '+rank+'-го ранга или выше'])}/>}
   </section>}
   <section className="pd-rank-overview-reward"><div className="pd-rank-goal"><h3>{rank?'Премия за скорость':'Награда за первый ранг'}</h3>
    {daysLeft<0?<strong>Норматив пропущен</strong>:rank>0&&<strong>{formatCents(bonusCents)}</strong>}</div>
    <small>{daysLeft<0?'Ранг можно получить без премии.':`До ${displayDay(deadline)} · осталось ${daysLeft} дн.`}</small>
   </section>
  </>}
  {!compact&&active&&<>
   {rank>0&&<section><h3>Условия в ветвях</h3>
    <RankLegConditions legs={legs.map(person=>({status:person?'Выполнено':'Нужен партнёр',
     detail:person?person.name:'Ранг '+rank+' или выше'}))}/>
    <small>{legRule}</small>
   </section>}
   <section className="pd-rank-reward"><h3>{rank?'Премия за скорость':'Награда за первый ранг'}</h3>
    {daysLeft<0?<><strong>Норматив пропущен</strong><small>Ранг можно получить без премии.</small></>:<>
     {rank>0&&<strong>{formatCents(bonusCents)}</strong>}
     <small>До {displayDay(deadline)} · осталось {daysLeft} дн.</small>
     <small>{rank?bonusRule:firstRankGift}</small>
    </>}
   </section>
   {rank===0&&<section><h3>Приз за первую звезду</h3><p>{firstRankGift}</p></section>}
  </>}
  <Disclosure variant="card" className="pd-rank-table" open={initialExpanded||state==='no-package'||undefined} summary={compact?'Условия и нормативы по рангам':'Шаги и нормативы по рангам'}>
   {compact&&active&&<div className="pd-rank-rules"><p>{stepRule}.</p>{rank>0&&<p>{legRule}</p>}{rank===0?<p>{firstRankGift}</p>:daysLeft>=0&&<p>Премия за скорость — {bonusRule}</p>}</div>}
   <table><thead><tr><th>Ранг</th><th>Шагов всего</th><th>Норматив</th></tr></thead><tbody>{careerLevels.map(([count,term],i)=><tr key={count}><th scope="row"><span className="pd-rank-cell"><RankStar/>{i+1}</span></th><td>{formatValue(count)}</td><td>{term}</td></tr>)}</tbody></table></Disclosure>
 </div>;
}
