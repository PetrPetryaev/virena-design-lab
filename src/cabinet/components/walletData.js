import {AS_OF,financeSnapshot,pendingFor} from './financeData.js';

export function walletSummary({ledger,requests,reserved=0,scenario='ready',isEmpty=false}) {
 const pending=pendingFor(ledger);
 const baseBalance=isEmpty?0:scenario==='low-balance'?financeSnapshot.lowBalance:scenario==='debt'?0:scenario==='long'?financeSnapshot.longBalance:financeSnapshot.available;
 const paid=(isEmpty?[]:requests).filter(r=>r.status==='Выплачена'&&r.paid?.startsWith(AS_OF.slice(0,4))).reduce((sum,r)=>sum+r.amount,0);
 const payable=pending.filter(r=>!r.accruing),date=payable[0]?.date;
 return {available:Math.max(0,baseBalance-reserved),paid,pending,pendingTotal:pending.reduce((sum,r)=>sum+r.amount,0),next:date?{date,amount:payable.filter(r=>r.date===date).reduce((sum,r)=>sum+r.amount,0)}:null};
}
