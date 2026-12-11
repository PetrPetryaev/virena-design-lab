import {statesFor} from './states.js';

export const updatesScope = 'subscriptions';
export const workScope = 'in-progress-dec11';
export const updates = [
  ['cells','Корзина','Две свои ячейки · отступ до статуса','store&page=checkout&commerceScenario=cells-two'],
  ['pulse','Каталог','Virena Pulse · день, месяц, год','store&page=shop&product=pulse&member=partner'],
  ['ascan','Каталог','A-Scan · год','store&page=shop&product=a-scan&member=partner'],
  ['biocard','Каталог','BioCard · месяц и год','store&page=shop&product=biocard&member=partner'],
  ['cart','Корзина','Три подписки · переход в Мастер','store&page=cart&commerceScenario=subscriptions&member=partner-no-package'],
  ['triangle','Корзина','Покупка на нижнюю ячейку','store&page=cart&member=partner&triangleScenario=no-triangle-free&cartStage=triangle'],
  ['order','Мои покупки','Состав заказа с подписками','cabinet&page=orders&ordersScenario=special&intent=order%3A746010'],
  ['overview','Статус','Мастер на главной','cabinet&page=overview&financeScenario=package-master'],
  ['balances','Статус','Мастер в финансах','cabinet&page=finances&financeScenario=package-master'],
  ['profile','Статус','Профиль партнёра','cabinet&page=profile&financeScenario=package-master'],
  ['tree','Статус','Бинарное дерево','cabinet&page=genealogy&financeScenario=package-master'],
  ['invites','Статус','Личные приглашения','cabinet&page=invitations&financeScenario=package-master'],
  ['renewal','Финансы','Подписки · автопродление','cabinet&page=finances&financeScenario=subscriptions'],
  ['renewed','Уведомления','Подписка продлена','cabinet&page=notifications&financeScenario=subscriptions-renewed'],
  ['failed','Уведомления','Подписка не продлена','cabinet&page=notifications&financeScenario=subscriptions-not-renewed'],
].map(([id,section,name,query])=>({id:'TES-882:'+id,issue:id==='cells'?'TES-765':'TES-882',issues:[],section,name,route:import.meta.env.BASE_URL+'?tab='+query}));

const checkpoints={
  'TES-745':['Заявка на удаление аккаунта','Меню аватарки','Личные данные'],
  'TES-746':['Особые позиции · состав заказа','Три заказа одной оплатой','Онлайн-продукт без доставки'],
  'TES-741':['Короткий профиль','Подтверждение телефона','Телефон занят','Телефон удалённого аккаунта','Проверка данных','Регистрация после удаления'],
  'TES-790':null,
};
export const work = Object.entries(checkpoints).flatMap(([issue,names])=>{
  const seen=new Set();
  return statesFor({id:issue}).flatMap(({url,label})=>{
    if(!url||seen.has(url)||(names&&!names.includes(label)))return [];
    seen.add(url);
    return [{id:issue+':'+url,issue,issues:[],section:issue,name:label,route:new URL(url,new URL(import.meta.env.BASE_URL,location.origin)).href}];
  });
});
