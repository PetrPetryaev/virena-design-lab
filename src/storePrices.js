import {formatValue,formatPrice} from './numberFormat.js';

// Guest prices from market-dev.virena369.com. Points are separate catalog fields
// (TES-461, TES-804, TES-685), not a percentage of every displayed price.
// TES-255 (11 Dec): catalog points confirmed for Beauty, Water, Mini Balance,
// Deep Sleep, MoreLife and NeuroLife. Balance remains estimated.
export const subscriptionOffers={
 'pulse-day':{family:'pulse',period:'day',periodLabel:'День',price:5},
 pulse:{family:'pulse',period:'month',periodLabel:'Месяц',price:50},
 'pulse-year':{family:'pulse',period:'year',periodLabel:'Год',price:500},
 'a-scan':{family:'a-scan',period:'year',periodLabel:'Год',price:369},
 biocard:{family:'biocard',period:'month',periodLabel:'Месяц',price:10},
 'biocard-year':{family:'biocard',period:'year',periodLabel:'Год',price:120},
};
export const subscriptionRewardRate=0.18;
export const isSubscription=productId=>Object.hasOwn(subscriptionOffers,productId);
const catalog={
 expert:[1800,270],balance:[1200,180],beauty:[600,90],water:[550,82.5],
 'mini-balance':[330,49.5],'deep-sleep':[330,49.5],
 'bio-life':[70,10.5],'more-life':[260,39],'neuro-life':[160,24],
};
export const demoPrices={
 ...Object.fromEntries(Object.entries(catalog).map(([id,[price]])=>[id,price])),
 ...Object.fromEntries(Object.entries(subscriptionOffers).map(([id,{price}])=>[id,price])),
};
export function linePoints({productId,quantity=1}){
 if(isSubscription(productId))return subscriptionOffers[productId].price*15*quantity/100;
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
 const value=linePoints({productId:product.id});
 return value==null?null:'+'+formatPoints(value);
}

export const formatStoreCents=cents=>Number.isFinite(cents)?formatPrice(cents/100):'—';
