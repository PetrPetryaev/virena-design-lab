import React, {useState} from 'react';
import MaterialCard from '../../ds/MaterialCard.jsx';
import wordmark from '../../assets/virena-logo.svg';
import StarIcon from '../../ds/StarIcon.jsx';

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

export function OfferRankChip({rank, locale='ru'}) {
 return <OfferChip><span className="offers-rank-condition">{locale === 'en' ? 'From' : 'От'} <span className="offers-rank-value" aria-label={locale === 'en' ? `Rank: ${rank} of 9` : `Ранг: ${rank} из 9`}>{rank} <StarIcon/></span></span></OfferChip>;
}

export function OfferCard({offer,href,onOpen,meta,conditions,action,archived}) {
 return <article className="offers-card cab-action-card" data-offer-id={offer.id} data-archived={archived}>
  <OfferCover cover={offer.cover}/>
  <div className="offers-copy">
   <h3 className="offers-title"><a href={href} onClick={onOpen}>{offer.title}</a></h3>
   {meta}
   <p className="offers-description">{offer.description}</p>
   {conditions}
   <div className="offers-card-action">{action}</div>
  </div>
 </article>;
}

export function OfferDetailCard({offer,heading,summary,children,archived,share}){
 const cover=<OfferCover cover={offer.cover}/>;
 return <MaterialCard className="offers-detail-card" data-archived={archived}>
  {share&&<div className="offers-detail-share">{share}</div>}
  <div className={share ? "offers-detail-intro has-share" : "offers-detail-intro"}>{heading}{summary}</div>
  {cover}
  {children}
 </MaterialCard>;
}
