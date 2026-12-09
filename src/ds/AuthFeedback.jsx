import React from 'react';
import googleLogo from '../assets/google-g.png';
import './auth-feedback.css';

export function GoogleAuthButton({Shared, group, label, onClick, disabled}) {
 return <Shared.Button group={group} choice={{Tone:'Outline',Size:'48'}} label={label} onClick={onClick} disabled={disabled}
  iconContent={<img src={googleLogo} width="24" height="24" alt=""/>}/>;
}

export function SuccessMark({Shared}) {
 return <span className="auth-success-icon" aria-hidden="true"><Shared.Icon name="Auth / Icon / Success" tintColor="#28734b"/></span>;
}

export function AuthNotice({children, tone='info', role='status'}) {
 return <div className="auth-notice ds-auth-notice" data-tone={tone} role={role}>{children}</div>;
}

export function AuthBlocked({Shared, group, message, label, onSupport}) {
 return <>
  <AuthNotice tone="error">{message}</AuthNotice>
  <Shared.Button group={group} choice={{Tone:'Primary',Size:'48'}} label={label} onClick={onSupport}/>
 </>;
}

export function AuthFieldError({id, children}) {
 if(!children)return null;
 return <p id={id} className="field-error ds-auth-field-error" role="alert">{children}</p>;
}
