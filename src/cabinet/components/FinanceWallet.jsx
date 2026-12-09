import React from 'react';
import {ProfileCard,ProfileCardHeader} from '../../ds/ProfileCard.jsx';
import Button from './CabinetButton.jsx';
import {euro,AS_OF,displayDate,financeSnapshot} from './financeData.js';
import './finance-dashboard.css';

function Money({text}){const split=text.lastIndexOf(',');return <>{text.slice(0,split)}<small>{text.slice(split)}</small></>;}
// Shared wallet: its actions are supplied by the owning screen so withdrawal rules stay there.
export default function FinanceWallet({Shared,db,plainAmount=false,balanceRef,available,paid,reserved=0,scenario,frozen,loading,skeleton,next,onDetails,detailsDisabled=false,requestControl,requestNotice,debtBalance,onPending,pendingDisabled=false,children,transferControl,requestRef,accounts}){
 const amount=euro(available);
 const debt=scenario==='debt';
 return <div ref={balanceRef} className="fd-wallet-shell"><ProfileCard className="fd-wallet fd-card" header={<ProfileCardHeader title="Доступно к выводу" actions={(frozen||!plainAmount)&&<Shared.Status tone={frozen?'Danger':'Neutral'} label={frozen?'Заблокировано':'EUR'}/>}/>}>
 {loading?skeleton('баланс'):<>
  <div className="fd-wallet-main">
   <div className="fd-balance" data-testid="available"><span className="fd-balance-value" style={{'--amount-length':amount.length}}>{plainAmount?amount:<Money text={amount}/>}</span></div>
   <div className="fd-wallet-actions">
    <Button Shared={Shared} db={db} label="Реквизиты" tone="Soft" disabled={detailsDisabled} onClick={onDetails}/>
    {transferControl}
    {requestRef?<div ref={requestRef}>{requestControl}</div>:requestControl}
   </div>
  </div>
  {debt?<div className="fd-wallet-debt">
   {requestNotice&&<p>{requestNotice}</p>}
   <dl>
    {debtBalance!=null&&<div><dt>Текущая задолженность</dt><dd>{euro(debtBalance)}</dd></div>}
    <div><dt>Погашено в счёт задолженности</dt><dd>{euro(financeSnapshot.repaidDebt)}</dd></div>
   </dl>
  </div>:requestNotice&&<p className="fd-wallet-notice">{requestNotice}</p>}
  {reserved>0&&<p className="fd-wallet-notice">В заявке на вывод: {euro(reserved)}</p>}
  {children||<div className="fd-wallet-context"><div><span>Выведено в {AS_OF.slice(0,4)}</span><strong>{euro(paid)}</strong></div><div><span>Ближайшее поступление</span>{next?<><button type="button" className="finance-row-trigger" disabled={pendingDisabled} onClick={onPending}>{euro(next.amount)}</button><small>{displayDate(next.date)}</small></>:<strong>Нет ожидаемых</strong>}</div></div>}
  {accounts&&<div className="fd-wallet-accounts"><h3>Счета</h3>{accounts}</div>}
 </>}
 </ProfileCard></div>;
}
