import React from 'react';

export function ProfileSelect({Shared,db,label,value,onChange,items,error,leadingIcon,optionIcon,help,searchable,autoSelectSingle,surface,showLabel=true,placeholder='Выберите'}){
 return <div className="profile-field">{showLabel&&<span className="profile-field-label">{label}</span>}<Shared.Select group={db.components.find(c=>c.name==='Auth / Select')} embedded label={label} value={value||''} onChange={onChange} items={items} placeholder={placeholder} error={error} leadingIcon={leadingIcon} optionIcon={optionIcon} searchable={searchable} autoSelectSingle={autoSelectSingle} surface={surface}/>{help&&<small className="profile-help">{help}</small>}</div>;
}
