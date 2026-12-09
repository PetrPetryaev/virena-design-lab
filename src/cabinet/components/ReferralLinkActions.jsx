import React from 'react';
import {CabinetControlSize} from '../../ds/CabinetControlSize.js';
import './referral-links.css';

export default function ReferralLinkActions({children, ...props}) {
 return <CabinetControlSize.Provider value="40">
  <div className="referral-link-actions" {...props}>{children}</div>
 </CabinetControlSize.Provider>;
}
