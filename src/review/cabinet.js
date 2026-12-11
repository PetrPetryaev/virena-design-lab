import {
 calendarScenarios, invitationsScenarios, newsScenarios, offersScenarios, ordersScenarios,
 overviewScenarios, participantsScenarios, profileScenarios, treeScenarios,
} from '../cabinet/scenarios.js';
import {partnerPackages} from '../cabinet/components/packageData.js';
import {financeScenarios} from '../cabinet/components/financeData.js';
import {memberStates} from '../cabinet/components/memberStates.js';
import {events as calendarEvents} from '../cabinet/calendarData.js';
import {videos} from '../cabinet/videoData.js';

const link = (page, label, params = {}) => ({label, url:'?' + new URLSearchParams({tab:'cabinet', page, ...params})});
const scenarios = (page, param, values, params = {}) => Object.entries(values)
 .filter(([value]) => value !== 'ready')
 .map(([value,label]) => link(page,label,{...params,[param]:value}));
const members = (page, params = {}) => Object.entries(memberStates)
 .map(([member,{label}]) => link(page,label,{...params,member}));
const intent = (page,label,value,params={}) => link(page,label,{...params,intent:value});

const overview = link('overview','Главная Бизнес-центра');
const menu = (label,value) => link('overview',label,{menu:value});
const shell = [overview,menu('Меню профиля','profile'),menu('Языки','language'),menu('Колокольчик','notifications')];
const packageLinks = page => partnerPackages.map(({scenario,name},index) => {
 const next=partnerPackages[index+1];
 return link(page,next?`${name} → ${next.name}`:name,{financeScenario:scenario});
});
const overviewLinks = [overview,intent('overview','Панель реферальных ссылок и QR','invite'),
 ...members('overview'),link('overview','Команда без приглашённых',{member:'partner-no-package',invitationsScenario:'empty'}),...packageLinks('overview'),...scenarios('overview','overviewScenario',overviewScenarios),
 ...['expiring','upgrade-150','upgrade-300']
  .map(value => link('overview',financeScenarios[value],{financeScenario:value}))];

const profile = (label,profileTab,params={}) => link('profile',label,{profileTab,...params});
const personal = profile('Личные данные','personal');
const contacts = profile('Контакты','contacts');
const security = profile('Безопасность','security');
const requisites = profile('Реквизиты','requisites');
const successor = profile('Наследник','successor');
const settings = profile('Настройки','settings');
const changeData = profile('Запрос на изменение личных данных','personal',{intent:'change-data'});
const deleteAccount = profile('Заявка на удаление аккаунта','settings',{intent:'delete-account'});
const profileLinks = [personal,contacts,security,requisites,successor,settings,changeData,deleteAccount,
 profile('Подтверждение email','contacts',{intent:'verify'}),
 profile('Окно подключения Telegram','contacts',{intent:'link-bot'}),
 profile('Восстановление финансового пароля','security',{intent:'restore-financial'}),
 profile('Наследник указан','successor',{profileScenario:'filled'}),
 profile('Наследник не указан','successor',{profileScenario:'empty'}),
 ...Object.entries(profileScenarios).filter(([key])=>!['ready','deletion-pending'].includes(key)).map(([key,label])=>profile(label,({'google-created':'security','financial-hold':'security','telegram-connected':'contacts'})[key]||'requisites',{profileScenario:key})),profile('Профиль без фото','personal',{avatar:'empty'})];

const tree = link('genealogy','Бинарное дерево');
const participants = link('participants','Список участников');
const participant = intent('participants','Карточка участника','member:L');
const treeDetails = intent('genealogy','Карточка участника в дереве','member:L');
const participantTree = intent('genealogy','Ветка участника','participant:L');
const register = intent('genealogy','Регистрация участника','register');
const extraSlots = intent('genealogy','Регистрация дополнительной ячейки','register-extra',{treeScenario:'extra-slots'});
const treeStates = [...members('genealogy'),...scenarios('genealogy','treeScenario',treeScenarios)];
const treeLinks = [tree,participants,participant,treeDetails,participantTree,register,extraSlots,...treeStates,
 ...scenarios('participants','participantsScenario',participantsScenarios),
 ...['registration-error','slot-taken'].map(value => intent('genealogy',treeScenarios[value],value==='slot-taken'?'register-extra':'register',{treeScenario:value}))];

const invitations = link('invitations','Воронка и список приглашённых');
const attention = intent('invitations','Требуют внимания','attention');
const invitee = intent('invitations','Карточка приглашённого','anna_m');
const unplacedInvitee = intent('invitations','Приглашённый ждёт оплаты','irina_demo');
const reminderSent = intent('invitations','Приглашённый с недавним напоминанием','pavel_demo');
const {deleted: deletedLabel, ...listScenarios} = invitationsScenarios;
const invitationStates = [...members('invitations'),...scenarios('invitations','invitationsScenario',listScenarios),
 intent('invitations',deletedLabel,'irina_demo',{invitationsScenario:'deleted'})];
const invitationLinks = [invitations,attention,invitee,unplacedInvitee,reminderSent,
 intent('invitations','Ошибка напоминания','irina_demo',{invitationsScenario:'action-error'}),...invitationStates];

const finances = link('finances','Финансы');
const history = link('finances','История операций',{financeView:'history'});
const points = link('finances','Баллы',{financeView:'history',financeTab:'points'});
const requests = link('finances','Заявки на вывод',{financeView:'history',financeTab:'requests'});
const withdraw = intent('finances','Форма заявки на вывод','withdraw',{financeScenario:'review-withdraw'});
const historyScenarios = {empty:'Пустая история', single:'Одна операция', many:'Много операций', long:'Длинные данные',
 loading:'Загрузка истории', error:'Ошибка истории'};
const financeLinks = [finances,history,points,requests,withdraw,intent('finances','Баллы к сгоранию','expiring-points'),
 ...members('finances'),...scenarios('finances','financeScenario',financeScenarios),
 ...scenarios('finances','financeScenario',historyScenarios,{financeView:'history'}),
 ...['action-error','no-requisites'].map(value => intent('finances',financeScenarios[value],'withdraw',{financeScenario:value}))];

const purchases = link('orders','Мои покупки');
const order = (label,id) => intent('orders',label,'order:'+id);
const orderDetails = [order('Оплаченный заказ','100245'),order('Онлайн-продукт без доставки','100244'),
 order('Частичный возврат','100231'),order('Отменённый заказ','100198'),order('Полный возврат','98007'),
 intent('support','Вопрос по заказу','order:100245'),intent('knowledge','Статья о товаре','article:expert')];
const orderLinks = [purchases,...scenarios('orders','ordersScenario',ordersScenarios),...orderDetails,
 link('orders','Ошибка действия в заказе',{ordersScenario:'action-error',intent:'order:100245'})];

const offers = link('offers','Действующие акции');
const offerTabs = [offers,link('offers','Будущие акции',{offersTab:'upcoming'}),link('offers','Архив акций',{offersTab:'archive'})];
const offer = intent('offers','Условия акции','offer:expert-week');
const restrictedOffer = intent('offers','Условия недоступной акции','offer:expert-workshop');
const offerStates = Object.entries(offersScenarios).filter(([value]) => value!=='ready')
 .map(([value,label]) => link('offers',label,{offersScenario:value,...(value==='more-error'?{offersTab:'archive'}:{})}));
const offerLinks = [...offerTabs,offer,restrictedOffer,...offerStates];

const news = link('news','Лента новостей');
const newsArticle = intent('news','Страница новости','article:partner-cabinet-guide');
const newsLinks = [news, newsArticle,...scenarios('news','newsScenario',newsScenarios)];

const calendar = link('calendar','Календарь');
const calendarViews = Object.entries({month:'Месяц',week:'Неделя',day:'День',list:'Список'})
 .map(([calendarView,label]) => link('calendar',label,{calendarView}));
const calendarStates = scenarios('calendar','calendarScenario',calendarScenarios);
const calendarCards = calendarEvents.map(({id:event,title}) => link('calendar',title,{event}));
const calendarLinks = [calendar,...calendarViews,...calendarStates,...calendarCards];

const materials = [link('content-cards','Карточки контента'),link('materials','Каталог видео'),...videos.map(video=>intent('materials',video.title,'video:'+video.id))];
const learning = [link('learning-path','Путь Virena'),link('speaker-school','Школа спикеров'),
 link('learning-library','Библиотека обучения'),link('learning','Курсы'),link('learning','Курс в процессе',{learningCompleted:1}),
 ...videos.filter(video=>video.id!=='finances').map((video,index)=>intent('learning',video.title,'lesson:'+video.id,{learningCompleted:index})),
 intent('learning','Тест курса','test',{learningCompleted:3}),link('learning','Льготный доступ и ограничения',{member:'frozen'}),
 link('learning','Обучение недоступно',{member:'deactivated'})];

const locations = (label,params = {}) => link('locations',label,params);
const locationLinks = [locations('Список шоу-румов'),locations('Карта шоу-румов',{view:'map',city:'Москва'}),
 locations('Карточка шоу-рума',{point:'sadovaya'}),locations('Список сервисных центров',{intent:'service'}),
 locations('Карта сервисных центров',{intent:'service',view:'map',city:'Москва'}),
 locations('Карточка сервисного центра',{intent:'service',point:'moscow-service'}),
 ...scenarios('locations','locationsState',{loading:'Загрузка',empty:'Нет точек',error:'Ошибка загрузки'})];
const support = [link('support','Обращения'),intent('support','Новое обращение','new')];

const issueLinks = {
 337:shell, 339:profileLinks, 340:treeLinks, 341:overviewLinks, 342:invitationLinks, 343:financeLinks,
 344:orderLinks, 345:offerLinks, 346:newsLinks, 347:calendarLinks, 348:learning, 349:materials, 350:locationLinks,
 556:[overview,personal,tree,finances,invitations,purchases],
 732:[overview,...[
  ['career-ready','Текущий ранг'], ['career-new','Новичок без ранга'], ['career-earned','Получен новый ранг'],
  ['career-max','Максимальный ранг'], ['career-overdue','Пропущен норматив'],
  ['career-no-package','Партнёр без пакета','partner-no-package'], ['career-frozen','Заморозка','frozen'],
  ['career-grace','Льготное окно','grace'],
 ].map(([id,label,member])=>({...intent('overview',label,id,member?{member}:{}),id}))],
 733:[{...link('finances','Финансы · перед первым выводом',{financeScenario:'verification'}),id:'before-withdrawal'},
  {...intent('finances','Налоговый статус и тип документа','identity',{financeScenario:'verification'}),id:'verification'},
  {...intent('finances','Паспорт · страница с фото','identity',{financeScenario:'verification',identityStep:'documents',identityDocument:'passport'}),id:'verification-passport'},
  {...intent('finances','ID-карта · обе стороны загружены','identity',{financeScenario:'verification',identityStep:'documents',identityFiles:'filled'}),id:'verification-documents-filled'},
  ...Object.entries({documents:'ID-карта · обе стороны',selfie:'Селфи с документом'}).map(([step,label])=>({
   ...intent('finances',label,'identity',{financeScenario:'verification',identityStep:step}),id:'verification-'+step,
  })),
  {...intent('finances','Селфи · квадратное фото','identity',{financeScenario:'verification',identityStep:'selfie',identityFiles:'filled'}),id:'verification-selfie-square'},
  ...Object.entries({
   'verification-pending':'Документы на проверке',
   'verification-rejected':'Документы отклонены',
  }).map(([id,label])=>({...intent('finances',label,'identity',{financeScenario:id}),id})),
  {...intent('finances','Повторная загрузка · оборот ID-карты','identity',{financeScenario:'verification-rejected',identityStep:'retry'}),id:'verification-retry'},
  {...intent('finances','Личность подтверждена','identity',{financeScenario:'verification-approved'}),id:'verification-approved'}],
};
issueLinks[261] = [...new Map([...Object.values(issueLinks).flat(),...support].map(item=>[item.url,item])).values()];

export default function cabinet(issue) {
 if(issue.id==='TES-745')return [
  {...deleteAccount,id:'delete-account'},menu('Меню аватарки','profile'),
  {...profile('Заявка на удаление · отзыв','settings',{profileScenario:'deletion-pending'}),id:'deletion-pending'},
  {...profile('Подтверждение телефона','contacts',{intent:'verify-phone'}),id:'verify-phone'},...profileLinks,
 ];
 if(issue.id==='TES-746')return [
  {...purchases,id:'orders'},{...link('orders','Подарочный заказ · выбор адреса',{ordersScenario:'gift'}),id:'gift'},
  intent('orders','Особые позиции · состав заказа','order:746010',{ordersScenario:'special'}),
  intent('orders','Заказ на другой аккаунт · у плательщика','order:746011',{ordersScenario:'on-behalf'}),
  intent('orders','Заказ на другой аккаунт · у получателя','order:746011',{ordersScenario:'on-behalf-recipient'}),
  ...['newcomer','client','deactivated'].map(member=>link('orders','Покупки без баллов · '+memberStates[member].label,{member})),...orderLinks,
 ];
 return issueLinks[Number(issue.id?.replace(/^TES-/,''))] || [];
}
