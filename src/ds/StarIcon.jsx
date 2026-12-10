import React from 'react';
import './star-icon.css';

export default function StarIcon({dimmed=false,fraction}){
  return <span className={'ds-star-icon icon-star'+(dimmed?' is-dimmed':'')} style={fraction>0&&fraction<1?{backgroundImage:`linear-gradient(to right,currentColor ${fraction*100}%,var(--lab-line-strong) ${fraction*100}%)`}:undefined} aria-hidden="true"/>;
}

export function RatingStars({rating}){
  return <span className="ds-rating-stars" role="img" aria-label={`Оценка ${rating} из 5`}>
    {Array.from({length:5},(_,i)=><StarIcon key={i} dimmed={i>=rating} fraction={rating-i}/>)}
  </span>;
}
