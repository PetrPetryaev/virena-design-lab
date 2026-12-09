import React from 'react';

export default function SidebarItem({label,icon,nested=false,active=false,count=0,countLabel,...buttonProps}){
 return <button {...buttonProps} type="button" className={'cab-nav-item'+(nested?' nested':'')}
  aria-label={label} aria-current={active?'page':undefined}>
  {icon}<span>{label}</span>
  {count>0&&<small className="cab-nav-count" aria-label={countLabel}>{count>9?'9+':count}</small>}
 </button>;
}
