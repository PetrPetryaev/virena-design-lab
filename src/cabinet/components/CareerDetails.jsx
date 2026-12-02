import React from 'react';
import chevron from '../../assets/navigation/alt-arrow-right-linear.svg?raw';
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
  <div className="pd-rank-hero">
   <strong className="pd-rank-value">{rank?rank+' из '+careerLevels.length:'Пока без ранга'}</strong>
   <div className="pd-rank-stars" aria-hidden="true">{careerLevels.map(([count],i)=><span key={count} className={i<rank?'earned':''}><RankStar/></span>)}</div>
  </div>
  {state==='earned'&&<section className="pd-rank-note"><h3>Поздравляем с новым рангом!</h3><p>Вы получили ★★ за 15 шагов и выполнение условий в обеих ветвях.</p></section>}
  {state==='frozen'&&<section className="pd-rank-note"><h3>Активность заморожена</h3><p>Достигнутый ранг сохранён. Продлите активность, чтобы продолжить карьеру.</p></section>}
  {state==='grace'&&<section className="pd-rank-note"><h3>Льготное окно</h3><p>До окончания окна осталось 2 дня. Продлите активность, чтобы сохранить баллы.</p></section>}
  <section><h3>{rankCaption(career)}</h3>
   {active&&<><RankMeter steps={steps} target={target}/><small>{formatValue(steps)} из {formatValue(target)} {target===1?'шага':'шагов'} · Один шаг за закрытый цикл</small></>}
   {!target&&<p>Шагов за всё время: {formatValue(steps)}</p>}
  </section>
  {active&&<>
   {rank>0&&<section><h3>Условия в ветвях</h3>
    <div className="pd-rank-legs">{legs.map((person,i)=><div className="pd-rank-leg" key={i}>
     <small>{i===0?'Левая нога':'Правая нога'}</small>
     <strong>{person?'Выполнено':'Нужен партнёр'}</strong>
     <small>{person?person.name:'Ранг '+rank+' или выше'}</small>
    </div>)}</div>
    <small>В каждой ветви нужен лично приглашённый активный партнёр. Льготное окно учитывается.</small>
   </section>}
   <section className="pd-rank-reward"><h3>{rank?'Премия за скорость':'Награда за первый ранг'}</h3>
    {daysLeft<0?<><strong>Срок прошёл</strong><small>Ранг можно получить без премии.</small></>:<>
     {rank>0&&<strong>{formatCents(bonusCents)}</strong>}
     <small>До {displayDay(deadline)} · осталось {daysLeft} дн.</small>
     <small>{rank?'5% бинарного бонуса с даты предыдущего ранга.':firstRankGift}</small>
    </>}
   </section>
  </>}
  <details className="pd-rank-table" open={state==='no-package'||undefined}><summary>Шаги и нормативы по рангам<span className="pd-rank-chevron" aria-hidden="true" dangerouslySetInnerHTML={{__html:chevron.replaceAll('black','currentColor')}}/></summary><table><thead><tr><th>Ранг</th><th>Шагов всего</th><th>Норматив</th></tr></thead><tbody>{careerLevels.map(([count,term],i)=><tr key={count}><th scope="row"><span className="pd-rank-cell"><RankStar/>{i+1}</span></th><td>{formatValue(count)}</td><td>{term}</td></tr>)}</tbody></table></details>
 </div>;
}
