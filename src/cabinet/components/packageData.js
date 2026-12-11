export const partnerPackages = [
 {scenario:'package-start',name:'Начальный',threshold:369},
 {scenario:'package-standard',name:'Стандарт',threshold:693},
 {scenario:'package-master',code:'master',name:'Мастер',threshold:909},
 {scenario:'package-pro',name:'Профи',threshold:1100},
 {scenario:'package-vip',name:'ВИП',threshold:3000},
 {scenario:'supervip',name:'Супер ВИП',threshold:6000},
];

export const packageScenarios = Object.fromEntries(partnerPackages.map(({scenario,name})=>[scenario,name]));

export function availableUpgrades(name){
 const index=partnerPackages.findIndex(pack=>pack.name===name);
 return index<0?[]:partnerPackages.slice(index+1);
}

export function packageReward(pack,price,rate){
 const capped=pack.scenario!=='supervip';
 return Math.round((capped?Math.min(price,pack.threshold):price)*rate*100);
}
