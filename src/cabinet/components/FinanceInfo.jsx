import React,{useId,useState} from 'react';
import {createPortal} from 'react-dom';
import Button from './CabinetButton.jsx';
import {CabinetControlSize} from '../../ds/CabinetControlSize.js';
/** Read-only row information, using the cabinet's portal tooltip treatment. */
export default function FinanceInfo({Shared,db,label,text}){
 const id=useId(),[anchor,setAnchor]=useState(null);
 const open=e=>{
  const el=e.currentTarget;
  const bounds=el.getBoundingClientRect();
  const margin=12;
  const width=Math.min(320,innerWidth-2*margin);
  const right=Math.max(margin,Math.min(innerWidth-bounds.right,innerWidth-width-margin));
  (el.matches('button')?el:el.querySelector('button'))?.setAttribute('aria-describedby',id);
  setAnchor({target:el.closest('dialog')||document.body,right,top:bounds.bottom+8,bottom:bounds.top});
 };
 return <span className="finance-info-trigger" onMouseEnter={open} onMouseLeave={()=>setAnchor(null)} onFocus={open} onBlur={()=>setAnchor(null)} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();setAnchor(null);}}}><CabinetControlSize.Provider value="40"><Button Shared={Shared} db={db} icon="info-circle-linear" label={label} size="40" tone="Ghost" onClick={open}/></CabinetControlSize.Provider>{anchor&&createPortal(<div id={id} role="tooltip" className="cab-nav-tooltip finance-info-tooltip" style={{right:anchor.right,...(anchor.top+160>innerHeight?{bottom:innerHeight-anchor.bottom+8}:{top:anchor.top})}}>{text}</div>,anchor.target)}</span>;
}
