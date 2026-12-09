import React, {useState} from 'react';
import MemberRank from '../cabinet/components/MemberRank.jsx';
import './auth-sponsor-card.css';

export function useSponsorEdit(value, update, form) {
 const [previous, setPrevious] = useState(null);
 const focus = selector => requestAnimationFrame(() => form.current?.querySelector('.auth-sponsor-section ' + selector)?.focus());
 return {
  active: previous !== null,
  draftValue: previous ?? value,
  start() {
   setPrevious(value);
   update('sponsor', '');
   focus('input');
  },
  cancel() {
   update('sponsor', previous);
   setPrevious(null);
   focus('.auth-sponsor-card button');
  },
  finish() {
   setPrevious(null);
  },
 };
}

export default function AuthSponsorCard({name, id, stars, locale, email, avatar, action}) {
 return <div className="auth-sponsor-card auth-notice">
  <div className="auth-sponsor-body">
   {avatar && <img src={avatar} alt="" width="44" height="44"/>}
   <div className="auth-sponsor-details">
    <strong>{name}</strong>
    {(id || stars) && <p>{id && <>ID {id}</>}{stars && <MemberRank rank={stars} locale={locale} stars/>}</p>}
    {email && <a className="auth-link" href={'mailto:' + email}>{email}</a>}
   </div>
   {action}
  </div>
 </div>;
}
