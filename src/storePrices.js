import {formatValue,formatPrice} from './numberFormat.js';

// Guest prices from market-dev.virena369.com. Points are separate catalog fields
// (TES-461, TES-804, TES-685), not a percentage of every displayed price.
// TES-255 (11 Dec): catalog points confirmed for Beauty, Water, Mini Balance,
// Deep Sleep, MoreLife and NeuroLife. Balance remains estimated. A-Scan has a fixed value of 55.
const catalog={
 expert:[1800,270],balance:[1200,180],beauty:[600,90],water:[550,82.5],
 'mini-balance':[330,49.5],'deep-sleep':[330,49.5],
 'bio-life':[70,10.5],'more-life':[260,39],'neuro-life':[160,24],
 'a-scan':[369,55],
};
export const demoPrices=Object.fromEntries(Object.entries(catalog).map(([id,[price]])=>[id,price]));
export function linePoints({productId,quantity=1,unitCents}){
 if(productId==='pulse-topup')return Number.isSafeInteger(unitCents)&&unitCents>0?Math.round(unitCents*quantity*15/100)/100:null;
 if(productId==='nutrition-duo')return (catalog['bio-life'][1]+catalog['more-life'][1])*quantity;
 const points=catalog[productId]?.[1];
 return points==null?null:points*quantity;
}
const forms=new Intl.PluralRules('ru');
export function formatPoints(value){
 const label={one:'балл',few:'балла',many:'баллов',other:'балла'}[forms.select(value)];
 return formatValue(value)+' '+label;
}
export function cardPoints(product){
 if(product.id==='pulse')return '15% баллами';
 const value=linePoints({productId:product.id});
 return value==null?null:'+'+formatPoints(value);
}

export const formatStoreCents=cents=>Number.isFinite(cents)?formatPrice(cents/100):'—';
