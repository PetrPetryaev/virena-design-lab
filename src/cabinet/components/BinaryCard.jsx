import {formatUserTime} from '../../userTime.js';
import React,{useState} from 'react';
import {ProfileCard} from '../../ds/ProfileCard.jsx';
import TreeLegMetrics from '../../ds/TreeLegMetrics.jsx';
import Button from './CabinetButton.jsx';
import Disclosure from '../../ds/Disclosure.jsx';
import Facts from './Facts.jsx';
import PlacementConfirmation from './PlacementConfirmation.jsx';
import {bv,displayDate,lastCalculation,octoberClose,financeSnapshot as snapshot} from './financeData.js';

export default function BinaryCard({Shared,db,points,counts,placementSide,onPlacementChange,loading,skeleton,frozen,noPackage,inactive,isEmpty,navigate,goPoints,scenario}){
 const [dialog,setDialog]=useState(null);
 const controls={Shared,db};
 const hasCycleSnapshot=!isEmpty&&!frozen&&!noPackage;
 const october=scenario===octoberClose;
 const calculationAt=october?'2026-10-28T09:40:00+03:00':lastCalculation;
 const calculation=`за ${october?'27.10':'04.11'}, выполнен ${formatUserTime(calculationAt,{day:'2-digit',month:'2-digit',timeZone:'Europe/Moscow'})} в ${formatUserTime(calculationAt,{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Moscow'})} GMT+3`;
 const remaining=hasCycleSnapshot&&points[1]>=0&&points[1]<300?bv(300-points[1]):null;
 const note=frozen?'Баллы сгорели при заморозке. Продлите активность, чтобы снова получать объём.':
  noPackage?'Баллы начнут начисляться после получения статуса. Начальный статус доступен с 369 € покупок.':
  isEmpty?'Объём появится после покупок в структуре.':null;
 const expiry=hasCycleSnapshot&&<button type="button" className="fd-expiry finance-row-trigger" onClick={goPoints}><Shared.Icon name="clock-circle-linear"/><span>{bv(snapshot.expiryBV)} баллов левой ноги {displayDate(snapshot.expiryDate).slice(0,5)} сгорят</span></button>;
 return <ProfileCard title="Бинар" className="fd-binary fd-card finance-metric-card" headingActions={<div className="fd-package-heading-actions">
  <Button {...controls} label="В дерево" size="40" tone="Soft" leadingIcon="Virena / Navigation icon / Branch" onClick={()=>navigate('genealogy')}/>
 </div>}>
  {loading?skeleton('бинар'):<>
   <TreeLegMetrics db={db} placementSide={placementSide} className="fd-legs" counts={counts} onSelect={!frozen&&!inactive&&onPlacementChange?side=>{if(side!==placementSide)setDialog(side)}:undefined} points={points} showStrength={!isEmpty&&!frozen} weakerLabel="Слабая" valueLabel="Остаток" unit="BV"/>
   {note&&<p className="fd-note">{note}</p>}
   {remaining!==null&&<div className="finance-metric-highlight"><span>До цикла</span><strong>{remaining} BV</strong><small>Осталось в правой ноге</small></div>}
   {expiry}
   <Disclosure variant="card" summary="Расчёт и статистика">
    {hasCycleSnapshot?<Facts className="finance-metric-facts" rows={[
     [october?'Циклов в октябре':'Циклов в этом месяце',october?14:snapshot.cycles],
     ['Шагов всего',snapshot.steps],
     ['Последний расчёт',calculation]
    ]}/>:<p className="fd-note">Данные расчёта пока недоступны.</p>}
   </Disclosure>
  </>}
  {(dialog==='L'||dialog==='R')&&<PlacementConfirmation {...controls} side={dialog} onClose={()=>setDialog(null)} onConfirm={()=>{onPlacementChange(dialog);setDialog(null)}}/>}
 </ProfileCard>;
}
