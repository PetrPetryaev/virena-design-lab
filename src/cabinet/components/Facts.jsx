import React from 'react';

export default function Facts({rows}){return <dl className="participant-facts">{rows.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;}
