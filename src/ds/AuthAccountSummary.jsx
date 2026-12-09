import React from 'react';
import './auth-account-summary.css';

export default function AuthAccountSummary({accountId, sponsorLabel, children}){
 return <section className="auth-account-summary">
  {accountId}
  <section className="auth-sponsor-section">
   <h2>{sponsorLabel}</h2>
   {children}
  </section>
 </section>;
}
