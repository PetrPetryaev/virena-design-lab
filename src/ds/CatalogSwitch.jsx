import React from 'react';

export default function CatalogSwitch({Shared,db,label,value,onChange}){
 return <label className="offers-filter">
  <Shared.Toggle group={db.components.find(item=>item.name==='Boris / Switch')} value={value} onChange={onChange} ariaLabel={label}/>
  <span>{label}</span>
 </label>;
}
