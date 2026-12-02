import React from 'react';
import starIcon from '../../assets/tree-icons/star-bold.svg?raw';
export function RankStar(){
 return <span className="genealogy-library-icon icon-star" aria-hidden="true" dangerouslySetInnerHTML={{__html:starIcon.replaceAll('"black"','"currentColor"')}}/>;
}
// Product rank: shared with the tree; no dedicated rank master in the DS snapshot.
export default function MemberRank({rank=0, locale='ru'}){
 return <span className={`genealogy-rank ${rank===0?'is-zero':''}`} aria-label={locale==='en'?`Rank: ${rank} of 9`:`Ранг: ${rank} из 9`}><RankStar/><span>{rank}</span></span>;
}
