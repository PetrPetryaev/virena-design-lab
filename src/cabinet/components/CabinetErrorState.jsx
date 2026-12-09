import React from 'react';
import CabinetButton from './CabinetButton.jsx';
import EmptyIllustration from './EmptyIllustration.jsx';
import './cabinet-error-state.css';

export default function CabinetErrorState({Shared,db,title,illustration,icon,description='Попробуйте ещё раз.',label='Повторить',onRetry}){
 return <section className="cabinet-error-state" role="alert">
  {illustration&&<EmptyIllustration kind={illustration}/>}
  {icon}
  <h2>{title}</h2>
  {description&&<p>{description}</p>}
  {onRetry&&<CabinetButton Shared={Shared} db={db} tone="Primary" label={label} onClick={onRetry}/>}
 </section>;
}
