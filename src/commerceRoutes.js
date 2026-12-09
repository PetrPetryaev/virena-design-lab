// Shared product commerce lives in the marketplace; membership actions stay in the cabinet.
export const membershipIntents=['upgrade','packages','activity','renewal','restore'];
export const storeAccountPages=[
 {key:'account-data',label:'Личные данные',menuLabel:'Мой профиль',profileTab:'personal',icon:'user-circle-linear',scenarios:['pending','incomplete','delete-account','deletion-pending']},
 {key:'account-contacts',label:'Контакты',profileTab:'contacts',icon:'user-circle-linear',scenarios:['verify-phone','verify-email']},
 {key:'account-security',label:'Безопасность',profileTab:'security',icon:'shield-linear',scenarios:['google-connecting','google-connected','google-error']},
 {key:'account-addresses',menuLabel:'Адреса доставки',label:'Адреса доставки',icon:'map-point-linear',scenarios:['empty','limit','add']},
 {key:'account-orders',menuLabel:'Мои покупки',label:'Мои покупки',icon:'bag-linear',scenarios:['empty','unpaid','cancelled','gift','loading','error']},
 {key:'account-wishlist',menuLabel:'Список желаний',label:'Список желаний',icon:'heart-linear',scenarios:['empty','unavailable','limit']}
];
export const isStoreAccountPage=page=>storeAccountPages.some(section=>section.key===page);
export const readStoreAccountScenario=(page,params)=>{
 const scenario=params.get('accountScenario');
 const section=storeAccountPages.find(item=>item.key===page);
 return section&&(section.scenarios.includes(scenario)||['loading','error'].includes(scenario))?scenario:'ready';
};
export const isMarketplacePage=(page,intent='')=>isStoreAccountPage(page)||['cart','checkout','confirmation','store-offers'].includes(page)||(page==='shop'&&!membershipIntents.includes(intent));
export function normalizeCommerceUrl(url){
 const tab=url.searchParams.get('tab');
 if(tab==='store'&&url.searchParams.get('page')==='account-settings')url.searchParams.set('page','account-data');
 if(tab==='store'&&!isMarketplacePage(url.searchParams.get('page')))url.searchParams.set('page','shop');
 const page=url.searchParams.get('page'),intent=url.searchParams.get('intent')||'';
 if(['store','cabinet'].includes(tab)){
  if(page==='shop'&&membershipIntents.includes(intent))url.searchParams.set('tab','cabinet');
  else if(isMarketplacePage(page,intent)){url.searchParams.set('tab','store');if(!(page==='shop'&&intent==='new-order')&&!(['confirmation','account-orders'].includes(page)&&/^order:\d+$/.test(intent))&&!(page==='checkout'&&/^(?:pay-order|resume-triangle):\d+$/.test(intent)))url.searchParams.delete('intent');}
 }
 return url;
}
