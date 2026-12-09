import React from 'react';
import DisclosureChevron from './DisclosureChevron.jsx';

export default function Disclosure({summary, summaryClassName, children, variant, className, ...detailsProps}){
 return <details {...detailsProps} className={className} data-disclosure={variant??'plain'}>
  <summary className={summaryClassName}>{summary}<DisclosureChevron/></summary>
  {variant==='card'?<div className="disclosure-body">{children}</div>:children}
 </details>;
}
