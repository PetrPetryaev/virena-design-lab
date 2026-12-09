import React from 'react';

export default function PurchaseSummary({items, label='Сводка', columns=Math.min(items.length,4), unavailable=false}) {
 if (!items.length) return null;
 return <section className={'orders-summary'+(columns===2?' orders-summary-client':'')} aria-label={label} data-columns={columns}>
  {items.map(({label,shortLabel,value,detail})=><div key={label}>
   <span title={label}>{shortLabel?<><span className="summary-full">{label}</span><span className="summary-short">{shortLabel}</span></>:label}</span>
   <strong className={unavailable?'orders-value-unavailable':undefined}>{unavailable?'–':value}</strong>
   {detail!=null&&<small>{detail}</small>}
  </div>)}
 </section>;
}
