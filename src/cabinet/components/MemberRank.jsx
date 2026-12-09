import React from 'react';
import RankStar from '../../ds/StarIcon.jsx';
// Product rank: shared with the tree; no dedicated rank master in the DS snapshot.
export default function MemberRank({rank=0, locale='ru',stars=false}){
 if(stars){const label=locale==='en'?`${rank} ${rank===1?'star':'stars'}`:`${rank} ${rank===1?'звезда':rank>=2&&rank<=4?'звезды':'звёзд'}`;return <span className={`genealogy-rank rank-stars ${rank===0?'is-zero':''}`} aria-label={label} title={label}>{Array.from({length:rank||1},(_,index)=><RankStar key={index}/>)}{!rank&&<span>0</span>}</span>;}
 const label=locale==='en'?`Rank: ${rank}`:`Ранг: ${rank}`;
 const scale=rank<=9?(locale==='en'?' of 9':' из 9'):'';
 return <span className={`genealogy-rank ${rank===0?'is-zero':''}`} aria-label={label+scale}><RankStar/><span>{rank}</span></span>;
}
