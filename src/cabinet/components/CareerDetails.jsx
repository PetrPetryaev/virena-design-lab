import React from 'react';
import {displayDay} from '../../userTime.js';
import {formatCents,formatValue} from '../../numberFormat.js';
import {careerLevels,firstRankGift} from './careerData.js';
import {RankStar} from './MemberRank.jsx';

export function RankMeter({steps,target,compact=false}){
 const done=Math.min(steps,target);
 return <div className={'pd-rank-meter'+(compact?' pd-rank-summary-meter':'')} role="progressbar" aria-label="Шаги до следующего ранга" aria-valuemin={0} aria-valuemax={target} aria-valuenow={done}><span style={{flexGrow:done}}/><span style={{flexGrow:target-done}}/></div>;
}
export function rankCaption({state,rank,steps,target}){
 if(state==='no-package')return 'Карьера начнётся с покупки пакета';
 if(!target)return 'Максимальный ранг';
 const remaining=Math.max(0,target-steps);
 if(!remaining)return 'Шаги для следующего ранга набраны';
 const word={one:'шаг',few:'шага',many:'шагов'}[new Intl.PluralRules('ru').select(remaining)];
 return `Ещё ${remaining} ${word} до ${rank+1}-го ранга`;
}
export default function CareerDetails({career}){
 const {rank,steps,target,state,deadline,daysLeft,bonusCents,legs}=career;
 const active=state!=='no-package'&&Boolean(target);
 return <div className="pd-rank-details">
  <strong className="pd-rank-value">{rank?rank+' из 10':'Пока без ранга'}</strong>
  <div className="pd-rank-stars" aria-hidden="true">{Array.from({length:10},(_,i)=><span key={i} className={i<rank?'earned':''}><RankStar/></span>)}</div>
  {state==='earned'&&<section className="pd-rank-note"><h3>Поздравляем с новым рангом!</h3><p>Вы получили ★★ за 15 шагов и выполнение условий в обеих ветвях.</p></section>}
  {state==='frozen'&&<section className="pd-rank-note"><h3>Активность заморожена</h3><p>Достигнутый ранг сохранён. Продлите активность, чтобы продолжить карьеру.</p></section>}
  {state==='grace'&&<section className="pd-rank-note"><h3>Льготное окно</h3><p>До окончания окна осталось 2 дня. Продлите активность, чтобы сохранить баллы.</p></section>}
  <section><h3>{rankCaption(career)}</h3>
   {active&&<><RankMeter steps={steps} target={target}/><small>{formatValue(steps)} из {formatValue(target)} {target===1?'шага':'шагов'}</small></>}
   {!target&&<p>Шагов за всё время: {formatValue(steps)}</p>}
  </section>
  {active&&<><section><h3>Норматив и премия за скорость</h3>
   {daysLeft<0?<p>Норматив пропущен. Ранг будет присвоен без премии.</p>:<><p>До норматива {'★'.repeat(rank+1)} осталось {daysLeft} дн. · до {displayDay(deadline)}.</p>
    {rank===0?<p>{firstRankGift}</p>:<p>Премия за скорость: уже <strong>{formatCents(bonusCents)}</strong>. Это 5% бинарного бонуса с даты получения предыдущего ранга.</p>}</>}
  </section>
  {rank>0&&<section className="pd-rank-conditions"><h3>Условия в ветвях</h3>
   {legs.map((person,i)=><p key={i}><strong>{i===0?'Левая':'Правая'} нога</strong> · {person?'Выполнено — '+person.name:'Нужен лично приглашённый партнёр с рангом '+ '★'.repeat(rank)}</p>)}
   <small>Учитываются активные лично приглашённые партнёры, включая тех, кто в льготном окне.</small>
  </section>}
  <section className="pd-rank-note"><h3>Как учитываются шаги</h3><p>Один закрытый цикл в бинаре даёт один шаг.</p><strong>Что даст следующий ранг</strong><p>{rank===0?'Первый закрытый цикл принесёт первую звезду.':`Вы получите ${'★'.repeat(rank+1)}, когда наберёте ${target} шагов и выполните условия в обеих ветвях.`}{rank>0&&daysLeft>=0?' При выполнении норматива в срок добавится премия за скорость.':''}</p></section></>}
  <details className="pd-rank-table" open={state==='no-package'||undefined}><summary>Шаги и нормативы по рангам</summary><table><thead><tr><th>Ранг</th><th>Шагов всего</th><th>Норматив</th></tr></thead><tbody>{careerLevels.map(([count,term],i)=><tr key={count}><th scope="row">★ {i+1}</th><td>{formatValue(count)}</td><td>{term}</td></tr>)}</tbody></table></details>
 </div>;
}
