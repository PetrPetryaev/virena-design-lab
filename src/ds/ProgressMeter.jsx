import './progress-meter.css';
import React from 'react';

export default function ProgressMeter({value,max,label,compact=false}){
 const done=Math.min(value,max);
 return <div className={'pd-rank-meter'+(compact?' pd-rank-summary-meter':'')} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={done}>
  <span style={{flexGrow:done}}/><span style={{flexGrow:max-done}}/>
 </div>;
}
