import React from 'react';
import './star-icon.css';

export default function StarIcon({dimmed=false}){
  return <span className={'ds-star-icon icon-star'+(dimmed?' is-dimmed':'')} aria-hidden="true"/>;
}

export function RatingStars({rating}){
  return <span className="ds-rating-stars" role="img" aria-label={`Оценка ${rating} из 5`}>
    {Array.from({length:5},(_,i)=><StarIcon key={i} dimmed={i>=Math.round(rating)}/>)}
  </span>;
}
