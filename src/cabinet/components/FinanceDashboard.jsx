import {genealogyCells} from './genealogyData.js';
import calendar from '../../assets/navigation/calendar-linear.svg';
import React,{useState} from 'react';
import Dialog from './CabinetDialog.jsx';
import {ProfileCard as Card} from './Profile.jsx';
import PackageUpgradeCard from './PackageUpgradeCard.jsx';
import BinaryCard from './BinaryCard.jsx';
import FinanceIncome,{RollingMoney} from './FinanceIncome.jsx';
import FinanceWallet from './FinanceWallet.jsx';
import {partnerPackages,availableUpgrades} from './packageData.js';
import {euro,bv,displayDate,financeSnapshot} from './financeData.js';

export default function FinanceDashboard({Shared,db,placementSide,onPlacementChange,loading,skeleton,balanceRef,available,paid,reserved,scenario,noPackage,frozen,inactive,isEmpty,pack,pendingDates,pendingTotal,nextPayment,pendingTable,ledger,legs,requestControl,navigate,goPoints,goHistory,incomeProps}){
 const [showConditions,setShowConditions]=useState(false);
 const direction='calm';
 const upgrades=availableUpgrades(pack);
 const currentThreshold=partnerPackages.find(({name})=>name===pack)?.threshold;
 const next=nextPayment,lost=ledger.filter(r=>r.capped&&r.date.slice(0,7)==='2026-11').reduce((s,r)=>s+(r.lost||0),0);
 const pendingGroups=groups=><div className="fd-schedule">{groups.map((group,index)=><section className="fd-schedule-group" key={group.id}><div className="fd-schedule-date"><span aria-hidden="true" className="fd-library-icon" style={{maskImage:`url(${JSON.stringify(calendar)})`}}/><span>{displayDate(group.date)}</span>{group.date===next?.date&&<span className="fd-nearest-badge">Ближайшее</span>}</div>{group.items.map(item=><button type="button" className="fd-schedule-item" key={item.source} onClick={()=>goHistory({source:item.source,state:'Начислено',period:null})}><span><strong>{item.source}</strong>{item.accruing&&<span className="fd-schedule-status">Копится</span>}</span><b>{euro(item.amount)}</b></button>)}</section>)}</div>;
 return <><div className="fd-dashboard" data-direction={direction}>
 <div className="fd-primary">
 <FinanceWallet {...{Shared,db,balanceRef,available,paid,reserved,scenario,frozen,loading,skeleton,next,requestControl}} onDetails={()=>navigate('details')} onPending={()=>document.querySelector('.fd-pending')?.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}/>

 <PackageUpgradeCard {...{Shared,db,pack,frozen,inactive,loading,skeleton,navigate}} example={ledger.find(r=>r.id==='F-1105')} onConditions={upgrades.length?()=>setShowConditions(true):undefined}/>
 <BinaryCard {...{Shared,db,placementSide,onPlacementChange,loading,skeleton,frozen,noPackage,inactive,isEmpty,navigate,goPoints}} points={legs.map(r=>r.value)} counts={genealogyCells[0].counts}/>
 </div>
 <div className="fd-secondary">
 <FinanceIncome linkRowHighlight={false} {...incomeProps} Shared={Shared} db={db} displayMode="segments"/>
 <Card title="Ожидаемые поступления" className="fd-pending fd-card" >
 {!loading&&<div className="finance-income-value"><RollingMoney value={pendingTotal}/></div>}{loading?skeleton('ожидаемые начисления'):pendingDates.length?pendingGroups(pendingDates):<p className="fd-note">Ожидаемых поступлений пока нет</p>}
 </Card>
 </div>
 </div>{showConditions&&!!upgrades.length&&<Dialog Shared={Shared} db={db} title="Условия повышения пакета" onClose={()=>setShowConditions(false)}><div className="fd-package-conditions"><p>{scenario==='upgrade-150'?'Доплата + покупка продукции на 150 BV. Условие до 05.12.2026.':scenario==='upgrade-300'?'Доплата + покупка продукции на 300 BV.':`Только доплата · без дополнительной покупки ещё ${financeSnapshot.upgradeDaysLeft} день.`}</p><p>{lost>0?<button className="finance-row-trigger" type="button" onClick={()=>goHistory({cap:true})}>Недополучено в ноябре: {euro(lost)} ВЗР</button>:'В этом месяце потолок не срабатывал'}</p><ul>{upgrades.map(({name,threshold})=><li key={name}>До пакета «{name}» — доплата {bv(threshold-currentThreshold)} €</li>)}</ul><p>Virena Pulse не учитывается в сумме для пакета. Пакет действует с момента оплаты, прошлые покупки не пересчитываются.</p></div></Dialog>}</>;
}
