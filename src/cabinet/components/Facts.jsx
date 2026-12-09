import React from 'react';

export function FactRow({label, value}) {
 return <div><dt>{label}</dt><dd>{value}</dd></div>;
}

export default function Facts({rows, className = ''}) {
 return <dl className={['participant-facts', className].filter(Boolean).join(' ')}>
  {rows.map(([label, value]) => <FactRow key={label} label={label} value={value}/>)}
 </dl>;
}
