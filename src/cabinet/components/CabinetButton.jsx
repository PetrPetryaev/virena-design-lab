import React from 'react';
export default function CabinetButton({Shared,db,label,ariaLabel,href,target,rel,onClick,tone='Soft',hoverTone,size='48',icon,leadingIcon,leadingIconContent,disabled,pressed}){return <Shared.Button group={db.components.find(c=>c.name===`Boris / ${icon?'Icon button':'Button'}`)} choice={{Tone:tone,Size:size}} hoverTone={hoverTone} label={label} ariaLabel={ariaLabel??label} href={href} target={target} rel={rel} ariaPressed={pressed} disabled={disabled} onClick={onClick} showIcon={!!leadingIcon} icon={leadingIcon?db.components.find(c=>c.name===leadingIcon)?.id:undefined} iconContent={leadingIconContent||(icon?<Shared.Icon name={icon}/>:undefined)}/>;}


export function CardListButton({Shared, db, label, onClick}) {
 return <CabinetButton {...{Shared,db,label,onClick}} size="40" tone="Soft"/>;
}
