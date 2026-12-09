import Disclosure from '../../ds/Disclosure.jsx';
import {genealogyCells} from './genealogyData.js';
import calendar from '../../assets/navigation/calendar-linear.svg';
import React,{useEffect,useState} from 'react';
import Button from './CabinetButton.jsx';
import {StatusCard} from './OverviewMetrics.jsx';
import {ProfileCard as Card} from '../../ds/ProfileCard.jsx';
import BinaryCard from './BinaryCard.jsx';
import FinanceIncome from './FinanceIncome.jsx';
import FinanceWallet from './FinanceWallet.jsx';
import {euro,displayDate} from './financeData.js';
import {formatPrice} from '../../numberFormat.js';

export default function FinanceDashboard({Shared,db,placementSide,onPlacementChange,loading,skeleton,balanceRef,available,paid,reserved,scenario,noPackage,frozen,inactive,isEmpty,pack,pendingDates,pendingTotal,nextPayment,ledger,legs,requestControl,requestNotice,debtBalance,navigate,goPoints,goHistory,incomeProps,accounts,onTransfer,remaining,lastPaid,requestRef}){
 const next=nextPayment;
 const [compact,setCompact]=useState(()=>matchMedia('(max-width:768px)').matches);
 useEffect(()=>{
  const query=matchMedia('(max-width:768px)'),update=()=>setCompact(query.matches);
  query.addEventListener('change',update);
  return ()=>query.removeEventListener('change',update);
 },[]);
 const button=(label,onClick,tone='Soft')=><Button Shared={Shared} db={db} size="40" {...{label,onClick,tone}}/>;
 const pendingGroups=groups=><div className="fd-schedule">{groups.map(group=><section className="fd-schedule-group" key={group.id}><div className="fd-schedule-date"><span aria-hidden="true" className="fd-library-icon" style={{maskImage:`url(${JSON.stringify(calendar)})`}}/><span>{displayDate(group.date)}</span>{group.date===next?.date&&<span className="fd-nearest-badge">Ближайшее</span>}</div>{group.items.map(item=><button type="button" className="fd-schedule-item" key={item.source} onClick={()=>goHistory({source:item.source,state:'Начислено',period:null})}><strong>{item.source}</strong><b>{euro(item.amount)}</b></button>)}</section>)}</div>;
 const pendingContent=pendingDates.length?<>{pendingGroups(pendingDates)}<p className="fd-note fd-pending-total-label">Итого ожидает <strong>{euro(pendingTotal)}</strong></p></>:<p className="fd-note">Все начисления уже доступны к выводу</p>;
 return <div className="fd-dashboard" data-direction="calm">
 <FinanceWallet {...{Shared,db,balanceRef,available,paid,reserved,scenario,frozen,loading,skeleton,next,requestControl,requestNotice,debtBalance,requestRef}} onDetails={()=>navigate('details')} accounts={accounts} transferControl={onTransfer&&<Button Shared={Shared} db={db} label="Перевод" onClick={onTransfer}/>}>
  <div className="fd-wallet-context">
   <div><span>Выведено за всё время</span><strong>{euro(paid)}</strong>{lastPaid&&<small>Последняя выплата {displayDate(lastPaid)}</small>}</div>
   <div className="fd-withdrawal-limit"><span>Заявок на вывод в этом месяце</span><strong>Осталось {remaining}</strong></div>
  </div>
 </FinanceWallet>

 <Card title="Скоро станет доступно" className="fd-pending fd-card" >
 {loading?skeleton('ожидаемые начисления'):compact&&next?<Disclosure variant="card" summaryClassName="fd-next-payment" summary={<>{displayDate(next.date).slice(0,5)} станет доступно <strong>{formatPrice(next.amount/100)}</strong></>}>{pendingContent}</Disclosure>:pendingContent}
 </Card>
 <FinanceIncome linkRowHighlight={false} {...incomeProps} Shared={Shared} db={db} displayMode="segments"/>
 <BinaryCard {...{Shared,db,placementSide,onPlacementChange,loading,skeleton,frozen,noPackage,inactive,isEmpty,navigate,goPoints,scenario}} points={legs.map(r=>r.value)} counts={genealogyCells[0].counts}/>
 {loading?<Card title="Статус" className="fd-card fd-status-card">{skeleton('статус')}</Card>:<StatusCard {...{ledger,scenario,frozen,button,navigate}} status={pack} finance onPurchases={period=>goHistory({cap:true,period})}/>}
 </div>;
}
