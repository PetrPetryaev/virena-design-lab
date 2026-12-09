import React from 'react';
import CabinetButton from '../cabinet/components/CabinetButton.jsx';

export default function BackButton({Shared,db,label,onClick,href}) {
 return <span style={{display:'inline-block',width:40,flex:'none',justifySelf:'start'}}><CabinetButton {...{Shared,db,label,onClick,href}} icon="Auth / Icon / Back" tone="Soft" size="40"/></span>;
}
