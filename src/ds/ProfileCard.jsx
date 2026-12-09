import React from 'react';
import Chevron from './DatePickerChevron.jsx';
import '../cabinet/components/profile.css';

export function ProfileCardHeader({title,onTitleClick,description,actions}){
 return <header className="profile-card-heading">
  <div className="profile-card-heading-copy">
   {title!=null&&<h2>{onTitleClick?<button type="button" className="profile-card-title-action" onClick={onTitleClick}>{title}<Chevron orientation="right" size={20}/></button>:title}</h2>}
   {description&&<p>{description}</p>}
  </div>
  {actions&&<div className="profile-card-heading-actions">{actions}</div>}
 </header>;
}

export function ProfileCardFooter({children,className=''}){
 return <footer className={`profile-card-footer ${className}`}>{children}</footer>;
}

export function ProfileCard({title,onTitleClick,description,children,className='',headingActions,header,footer}){
 const defaultHeader=(title!=null||description||headingActions)
  ?<ProfileCardHeader title={title} onTitleClick={onTitleClick} description={description} actions={headingActions}/>
  :null;
 return <section className={`profile-card ${className}`}>
  {header===undefined?defaultHeader:header}
  {children}
  {footer}
 </section>;
}
