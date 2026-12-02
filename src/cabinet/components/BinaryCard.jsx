import {formatUserTime} from '../../userTime.js';
import React,{useState} from 'react';
import {ProfileCard} from './Profile.jsx';
import TreeLegMetrics from './TreeLegMetrics.jsx';
import Button from './CabinetButton.jsx';
import Dialog from './CabinetDialog.jsx';
import PlacementConfirmation from './PlacementConfirmation.jsx';
import {bv,displayDate,lastCalculation,financeSnapshot as snapshot} from './financeData.js';

export default function BinaryCard({Shared,db,points,counts,placementSide,onPlacementChange,loading,skeleton,frozen,noPackage,inactive,isEmpty,navigate,goPoints}){
 const [dialog,setDialog]=useState(null);
 const controls={Shared,db};
 const hasCycleSnapshot=!isEmpty&&!frozen&&!noPackage&&points[0]===600&&points[1]===160;
 const note=frozen?'Баллы сгорели при заморозке. Продлите активность, чтобы снова получать объём.':
  noPackage?'Баллы начисляются после покупки пакета от 369 €.':
  isEmpty?'Объём появится после покупок в структуре.':hasCycleSnapshot?<>До цикла осталось <strong>{bv(snapshot.cycleNeeded)} BV</strong> в правой ноге</>:null;
 const expiry=hasCycleSnapshot&&<button type="button" className="fd-expiry finance-row-trigger" onClick={goPoints}><Shared.Icon name="clock-circle-linear"/><span>{displayDate(snapshot.expiryDate)} сгорит {bv(snapshot.expiryBV)} BV левой ноги</span></button>;
 return <ProfileCard title="Бинар" className="fd-binary fd-card" headingActions={<div className="fd-package-heading-actions">
  <Button {...controls} icon="Auth / Icon / Info" label="Расчёт и статистика" tone="Ghost" size="40" onClick={()=>setDialog('stats')}/>
  <Button {...controls} label="В дерево" size="40" tone="Soft" leadingIcon="Virena / Navigation icon / Branch" onClick={()=>navigate('genealogy')}/>
 </div>}>
  {loading?skeleton('бинар'):<>
   <TreeLegMetrics db={db} placementSide={placementSide} className="fd-legs" counts={counts} onSelect={!frozen&&!inactive&&onPlacementChange?side=>{if(side!==placementSide)setDialog(side)}:undefined} points={points} showStrength={!isEmpty&&!frozen} valueLabel="Остаток" unit="BV"/>
   {note&&<div className="fd-binary-context"><p>{note}</p></div>}
  </>}
  {dialog==='stats'&&<Dialog {...controls} title="Расчёт и статистика" onClose={()=>setDialog(null)}><div className="fd-package-conditions">{hasCycleSnapshot?<><p>{snapshot.cycles} цикл в ноябре · {snapshot.steps} шага за всё время</p><p>Расчёт за 04.11 выполнен {formatUserTime(lastCalculation,{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}.</p>{expiry}</>:<p>Данные расчёта пока недоступны.</p>}</div></Dialog>}
  {(dialog==='L'||dialog==='R')&&<PlacementConfirmation {...controls} side={dialog} onClose={()=>setDialog(null)} onConfirm={()=>{onPlacementChange(dialog);setDialog(null)}}/>}
 </ProfileCard>;
}
