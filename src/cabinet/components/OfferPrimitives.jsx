import React, {useState} from 'react';
import wordmark from '../../assets/virena-logo.svg';

export function OfferCover({cover, fallback=true, fallbackLabel=''}) {
 const [failedCover, setFailedCover] = useState(null);
 const showCover = cover && failedCover !== cover;
 if (!showCover && !fallback) return null;
 return <div className="offers-cover">
  {showCover
   ? <img className="offers-cover-image" src={cover} alt="" onError={() => setFailedCover(cover)}/>
   : <div className="offers-cover-fallback"><img src={wordmark} alt={fallbackLabel}/></div>}
 </div>;
}

export function OfferChip({children, variant}) {
 return <span className={variant ? `offers-label is-${variant}` : 'offers-label'}>{children}</span>;
}

export function OfferCard({cover, children, marketplace=false, offerId, archived}) {
 return <article className={marketplace ? 'offers-card' : 'offers-card cab-action-card'} data-offer-id={offerId} data-archived={archived}>
  <OfferCover cover={cover} fallbackLabel={marketplace ? 'Virena' : ''}/>
  <div className="offers-copy">{children}</div>
 </article>;
}
