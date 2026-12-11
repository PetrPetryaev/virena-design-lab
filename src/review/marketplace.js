import {todoStates} from './todo.js';
import commerce from './commerce.js';

const route=(label,page,params={})=>({label,url:'?'+new URLSearchParams({tab:'store',page,...params})});
const paramsFor=({url})=>new URL(url,'https://review.local/').searchParams;
function openAt(state,key,value){
 const params=paramsFor(state);
 params.set(key,value);
 return {...state,originalUrl:state.url,url:'?'+params};
}
const byPage=(states,page)=>states.filter(state=>paramsFor(state).get('page')===page);
const task=id=>commerce({id:'TES-'+id});
function relatedIssues(state){
 const params=paramsFor(state);
 const scenario=params.get('commerceScenario');
 const related=[];
 if(['pulse','pulse-day','pulse-year','a-scan','biocard','biocard-year'].includes(params.get('product')))related.push(882);
 if(params.has('ref')&&params.get('visitor')==='guest')related.push(259);
 if(scenario==='cells-three')related.push(822);
 if(['payment-balance','payment-balance-insufficient'].includes(scenario))related.push(806);
 if(scenario==='physical'&&params.get('checkoutStage')==='fulfillment')related.push(816);
 if(['payment','card'].includes(params.get('checkoutStage')))related.push(815);
 return related;
}
const withTask=(issue,section,states,related=[])=>states.map(state=>({
 ...state,section,issue:'TES-'+issue,issues:[...new Set([...related,...relatedIssues(state)])].map(id=>'TES-'+id),
}));
const catalog=task(255);
const invitation=task(736);
const account=task(737);
const checkout=task(765);

const withTitle=(state,label)=>({...state,label});
const titled=(states,titles)=>states.map((state,index)=>titles[index]?withTitle(state,titles[index]):state);
const checkoutByPage=page=>byPage(checkout,page).filter(state=>state.id!=='cart-wishlist');
const payment=checkoutByPage('checkout').filter(state=>state.id==='order-payment');
const stages=checkoutByPage('checkout').filter(state=>!payment.includes(state));
const guest=stages.filter(state=>paramsFor(state).get('visitor')==='guest');
const invitedShop=byPage(invitation,'shop');
const invitedCart=byPage(invitation,'cart');
const invitedCheckout=byPage(invitation,'checkout');
const primaryProduct=todoStates[762];
const orders='account-orders';
const detail=(label,id,accountScenario)=>route(label,orders,{
 ...(accountScenario?{accountScenario}:{}),intent:'order:'+id,
});

export const marketplaceRows=[
 ...withTask(760,'Витрина',titled(todoStates[760],['Главная для покупателя','Главная для партнёра']),[255]),
 ...withTask(736,'Витрина',invitedShop.slice(0,1)),
 ...withTask(761,'Категории',titled(todoStates[761],[
  'Категория «Техника»','Категория «Внутриклеточное питание»','Категория «Онлайн-продукты»',
  'Категория не найдена','В категории пока нет товаров','Ошибка загрузки категории',
 ]),[255]),
 ...withTask(736,'Категории',invitedShop.slice(1,2)),
 ...withTask(763,'Поиск',[
  ...titled(todoStates[763],['Поиск в шапке','Результаты поиска «сон»','Результаты поиска «биолайф»','Похожие товары для запроса «баланз»','Поиск без результатов']),
  ...byPage(catalog,'shop').filter(state=>['expert','xyz'].includes(paramsFor(state).get('q')))
   .map(state=>withTitle(state,paramsFor(state).get('q')==='xyz'?'Нет результатов по запросу «xyz»':'Результаты поиска «expert»')),
 ],[255]),
 ...withTask(764,'Акции',titled(todoStates[764],[
  'Действующие акции для гостя','Действующие акции для клиента','Действующие акции для партнёра','Предстоящие акции',
  'Публичная акция по прямой ссылке','Публичная акция на английском','Акция ещё не началась','Завершённая акция',
  'Акция с требованиями к участнику','Закрытая акция для гостя','Акция при заблокированном аккаунте','Акция не найдена',
  'Ошибка загрузки списка акций','Ошибка загрузки страницы акции','Загрузка акций','Акций пока нет','Данные аккаунта недоступны','Список акций без интернета',
 ])),
 ...withTask(762,'Товар',[
  ...titled(primaryProduct.slice(0,5),['Карточка прибора Expert','Карточка BioLife','Годовая подписка A-Scan','Подписка Virena Pulse','Товар не найден']),
  route('Карточка прибора Balance','shop',{product:'balance'}),
 ],[255]),
 ...withTask(736,'Товар',invitedShop.slice(2)),
 ...withTask(762,'Товар',[
  ...primaryProduct.slice(5).map(state=>{
   const mode={
    'reviews-populated':'reviews','reviews-eligible':'review-form','reviews-error':'reviews',
    'video-error':'video-error','add-error':'add-error',
   }[paramsFor(state).get('marketState')];
   if(mode)return openAt(state,'productStage',mode);
   return state.label==='Загрузка'?withTitle(state,'Загрузка карточки товара'):state;
  }),
  route('У товара пока нет отзывов','shop',{product:'expert',productStage:'reviews'}),
  route('Галерея Expert на весь экран','shop',{product:'expert',productStage:'gallery'}),
  route('Характеристики Expert','shop',{product:'expert',productStage:'specs'}),
  route('Доставка и оплата товара','shop',{product:'expert',productStage:'delivery'}),
  route('Подписка Virena Pulse на день','shop',{product:'pulse',productStage:'top-up'}),
  route('Подписка Virena Pulse на год','shop',{product:'pulse-year'}),
  route('Подписка BioCard на месяц','shop',{product:'biocard'}),
  route('Подписка BioCard на год','shop',{product:'biocard-year'}),
  ...byPage(catalog,'shop').filter(state=>paramsFor(state).get('product')==='expert'&&paramsFor(state).has('commerceScenario')),
 ],[255]),
 ...withTask(737,'Список желаний',byPage(account,'account-wishlist'),[765]),
 ...withTask(765,'Корзина',[
  ...checkoutByPage('cart'),
  route('Подтверждение очистки корзины','cart',{commerceScenario:'single',cartStage:'clear'}),
 ],[255,258,737]),
 ...withTask(736,'Корзина',invitedCart,[258]),
 ...withTask(755,'Корзина',[openAt(route('Первая покупка при построении треугольника','cart',{
  member:'partner',triangleScenario:'no-triangle-free',
 }),'cartStage','triangle')],[765]),
 ...withTask(765,'Вход и регистрация при заказе',[
  ...guest.slice(0,2),
  route('Подтверждение номера по SMS','checkout',{visitor:'guest',commerceScenario:'guest-code',checkoutStage:'code'}),
  route('Неверный код из SMS','checkout',{visitor:'guest',commerceScenario:'guest-code',checkoutStage:'code-error'}),
  route('Телефон подтверждён · продолжение оформления','checkout',{visitor:'guest',commerceScenario:'guest-code',checkoutStage:'profile'}),
  ...guest.slice(2).map(state=>openAt(state,'checkoutStage','register-result')),
 ],[255,258]),
 ...withTask(736,'Вход и регистрация при заказе',invitedCheckout,[258]),
 ...withTask(765,'Оформление',[
  ...stages.filter(state=>!guest.includes(state)&&!['payment','card'].includes(paramsFor(state).get('checkoutStage')))
   .map(state=>paramsFor(state).get('commerceScenario')==='digital'
    ?route('Покупатель цифрового товара','checkout',{commerceScenario:'payment-ready'}):state),
 ],[255,258]),
 ...withTask(765,'Оплата',[
  ...stages.filter(state=>paramsFor(state).get('checkoutStage')==='payment')
   .map(state=>paramsFor(state).get('commerceScenario')==='submit-error'?openAt(state,'checkoutStage','submit-error'):state),
  route('Оплата с бонусного счёта','checkout',{commerceScenario:'digital',checkoutStage:'bonus'}),
  route('Оплата банковской картой','checkout',{commerceScenario:'payment-ready',checkoutStage:'card'}),
  ...stages.filter(state=>paramsFor(state).get('checkoutStage')==='card').map(state=>{
   const label={
    'payment-paid':'Оплата прошла · заказ оформлен',
    'payment-failed':'Платёж отклонён · повтор оплаты',
    'payment-pending':'Ожидание подтверждения оплаты',
   }[paramsFor(state).get('commerceScenario')];
   return label?withTitle(openAt(state,'checkoutStage','result'),label):state;
  }),
 ],[255,258]),
 ...withTask(737,'Профиль и адреса',[
  ...byPage(account,'account-data'),...byPage(account,'account-contacts'),
  ...byPage(account,'account-security'),...byPage(account,'account-addresses'),
 ]),
 ...withTask(737,'Мои покупки',[
  ...byPage(account,orders).map(state=>state.id==='gift'?withTitle(state,'Список подарочных заказов'):state),
  route('Загрузка истории покупок',orders,{accountScenario:'loading'}),
  detail('Частичный возврат товаров',100231),
  detail('Отменённый заказ · подробности',100198,'cancelled'),
  detail('Полный возврат товаров',98007),
  detail('Неоплаченный заказ · подробности',737001,'unpaid'),
  detail('Неоплаченный заказ больше недоступен',737002,'unpaid'),
  route('Подтверждение удаления неоплаченного заказа',orders,{accountScenario:'unpaid',orderStage:'delete'}),
 ]),
 ...withTask(765,'Мои покупки',payment,[255,258,737]),
 ...withTask(737,'Мои покупки',[
  detail('Подарочный заказ · подробности',746001,'gift'),
  route('Выбор адреса для подарка',orders,{accountScenario:'gift',orderStage:'address'}),
  detail('Оплаченный заказ · подробности',100245),
 ]),
];
