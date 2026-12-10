const link=(label,url)=>({label,url});
const auth=(label,screen='login',scenario)=>link(label,`auth/${screen}/${scenario?`?scenario=${scenario}`:''}`);
const store=(label,page='shop',params={})=>link(label,`?${new URLSearchParams({tab:'store',page,...params})}`);
const checkout=(label,commerceScenario,checkoutStage,visitor)=>store(label,'checkout',{
 commerceScenario,...(checkoutStage?{checkoutStage}:{}),...(visitor?{visitor}:{}),
});
const cart=(label,commerceScenario,visitor)=>store(label,'cart',{
 commerceScenario,...(visitor?{visitor}:{}),
});
const email=(label,file='index')=>link(label,`auth/emails/${file}.html`);

const login=[
 auth('Вход по email, телефону или логину'),
 auth('Загрузка входа','login','loading'),
 auth('Неверные данные при отправке','login','error'),
 auth('Сбой сети при отправке','login','network'),
 auth('Проверка после пяти попыток','login','login-captcha'),
 auth('Временное ограничение входа','login','login-locked'),
 auth('Доступ ограничен','login','login-blocked'),
 auth('Аккаунт с входом через Google','login','login-google-only'),
 auth('Вход с неподтверждённым email','login','login-unconfirmed'),
 auth('Вход с незаполненным профилем','login','login-incomplete'),
];
const google=[
 auth('Существующий аккаунт Google','login','google-existing'),
 auth('Завершение регистрации с Google','register','google-new'),
];
const recovery=[
 auth('Восстановление пароля','forgot-password'),
 auth('Нет доступа к почте','forgot-password','recovery-support'),
 auth('Код восстановления','recovery-code'),
 auth('Неверный код восстановления','recovery-code','invalid-code'),
 auth('Код восстановления истёк','recovery-code','expired'),
 auth('Новый пароль','new-password'),
 auth('Совпадение с финансовым паролем','new-password','financial-password'),
 auth('Пароль обновлён','password-updated'),
 email('Письмо с кодом восстановления','recovery-ru'),
 email('Письмо о смене пароля','password-changed-ru'),
];
const register=[
 auth('Регистрация по email','register'),
 auth('Действующее приглашение','r/100245'),
 auth('Недействительное приглашение','r/invalid'),
 auth('Спонсор найден по ID','register','sponsor-found'),
 auth('Спонсор не найден','register','sponsor-invalid'),
 auth('Регистрация без спонсора','register','sponsor-none'),
 auth('Email уже зарегистрирован при отправке','register','error'),
];
const verify=[
 auth('Подтверждение email','verify-email'),
 auth('Неверный код подтверждения','verify-email','invalid-code'),
 auth('Код подтверждения истёк','verify-email','expired'),
 email('Письмо для подтверждения регистрации','registration-ru'),
];
const onboarding=[
 auth('Личные данные','onboarding'),
 auth('Контакты','onboarding/contacts'),
 auth('Проверка данных','onboarding/review'),
 auth('Добро пожаловать','welcome'),
];
const emptyPromo=auth('Вход без слайдов','login','promo-empty');
const activation=[
 link('Напоминание в кабинете','?tab=cabinet&page=overview&member=newcomer'),
 email('Письмо с напоминанием об активации','activation-reminder-ru'),
];
const catalogue=[
 store('Каталог для гостя','shop',{visitor:'guest'}),
 store('Каталог для авторизованного покупателя'),
 store('Приборы','shop',{category:'devices'}),
 store('Питание','shop',{category:'nutrition'}),
 store('Программное обеспечение','shop',{category:'online'}),
 store('Поиск по названию','shop',{q:'expert'}),
 store('Поиск без результатов','shop',{q:'xyz'}),
 store('Карточка прибора Expert','shop',{product:'expert'}),
 store('Карточка питания BioLife','shop',{product:'bio-life'}),
 store('Карточка онлайн-продукта A-Scan','shop',{product:'a-scan'}),
 store('Товар уже в корзине','shop',{product:'expert',commerceScenario:'single'}),
 store('Карточка отсутствующего товара','shop',{product:'unknown'}),
];
const cartStates=[
 cart('Корзина с товаром','single'),cart('Корзина гостя','single','guest'),
 cart('Пустая корзина','empty'),cart('Корзина с несколькими товарами','many'),
 cart('Загрузка корзины','loading'),cart('Ошибка загрузки корзины','error'),
];
const checkoutStates=[
 checkout('Вход гостя при оформлении','guest-code',null,'guest'),
 checkout('Короткая регистрация при оформлении','guest-code','register','guest'),
 checkout('Регистрация с существующим email при отправке','guest-email','register','guest'),
 checkout('Удалённый аккаунт при отправке','guest-deleted','register','guest'),
 checkout('Покупатель физического товара','physical'),
 checkout('Покупатель цифрового товара','digital'),
 checkout('Получатель найден','recipient-ready','other'),
 checkout('Получатель не найден','recipient-missing','other'),
 checkout('Email получателя не подтверждён','recipient-unverified','other'),
 checkout('Получатель заблокирован','recipient-blocked','other'),
 checkout('Лимит поиска получателя','recipient-rate-limit','other'),
 checkout('В поиске указана своя ячейка','recipient-own','other'),
 checkout('Не удалось проверить получателя','recipient-error','other'),
 checkout('Две свои ячейки','cells-two'),
 checkout('Три свои ячейки','cells-three'),
 checkout('Доставка на адрес','physical','fulfillment'),
 checkout('Самовывоз из шоу-рума','physical','pickup'),
 checkout('Ошибка загрузки способов получения','fulfillment-error','fulfillment'),
 checkout('Способы оплаты цифрового заказа','digital','payment'),
 checkout('Оплата с балансового счёта','payment-balance','payment'),
 checkout('Недостаточно средств на балансовом счёте','payment-balance-insufficient','payment'),
 checkout('Сохранённая карта в способах оплаты','payment-saved-card','payment'),
 checkout('Платёжная форма с сохранённой картой','payment-saved-card','card'),
 checkout('Тестовая оплата и подтверждение заказа','payment-paid','card'),
 checkout('Отказ тестовой оплаты и повтор','payment-failed','card'),
 checkout('Ожидание подтверждения тестовой оплаты','payment-pending','card'),
 checkout('Ошибка оформления при переходе к оплате','submit-error','payment'),
 checkout('Оформление с пустой корзиной','empty'),
];
const marketInvite=[
 link('Ссылка магазина в приглашениях','?tab=cabinet&page=overview&member=partner&intent=invite'),
 link('QR магазина для клиентов','?tab=cabinet&page=overview&member=partner&intent=invite-market-qr'),
];
const invitedBuyer={visitor:'guest',ref:'VR-100024'};
const bundleCart={...invitedBuyer,commerceScenario:'bundle-cart'};

const pages={
 'TES-737':[
  {...store('Личные данные','account-data'),id:'data'},
  {...store('Заявка на изменение рассматривается','account-data',{accountScenario:'pending'}),id:'pending'},
  {...store('После короткой регистрации','account-data',{accountScenario:'incomplete'}),id:'incomplete'},
  {...store('Контакты','account-contacts'),id:'contacts'},
  ...[['delete-account','Удаление аккаунта','account-data'],['deletion-pending','Заявка на удаление','account-data'],['verify-phone','Подтверждение телефона','account-contacts'],['verify-email','Подтверждение почты','account-contacts']].map(([id,label,page])=>({...store(label,page,{accountScenario:id}),id})),
  {...store('Безопасность','account-security'),id:'security'},
  ...[['google-connecting','Google · подключение'],['google-connected','Google · подключён'],['google-error','Google · ошибка подключения']].map(([id,label])=>({...store(label,'account-security',{accountScenario:id}),id})),
  {...store('Сохранённые адреса','account-addresses'),id:'addresses'},
  {...store('Первый адрес','account-addresses',{accountScenario:'empty'}),id:'empty'},
  {...store('Добавление адреса','account-addresses',{accountScenario:'add'}),id:'add'},
  {...store('Сохранены 10 адресов','account-addresses',{accountScenario:'limit'}),id:'limit'},
  ...[['orders','Мои покупки','ready'],['unpaid','Неоплаченные заказы','unpaid'],['orders-empty','Заказов пока нет','empty'],['cancelled','Отменённый заказ','cancelled'],['gift','Подарочный заказ · выбор адреса','gift'],['orders-error','Ошибка загрузки заказов','error']].map(([id,label,accountScenario])=>({...store(label,'account-orders',{accountScenario}),id})),
  {...store('Покупки партнёра','account-orders',{member:'partner'}),id:'partner-orders'},
  {...store('Покупки заблокированы','account-orders',{accountAccess:'blocked'}),id:'blocked-orders'},
  ...[['wishlist','Список желаний','ready'],['wishlist-empty','Пустой список желаний','empty'],['wishlist-unavailable','Товар снят с витрины','unavailable'],['wishlist-limit','В списке 100 товаров','limit']].map(([id,label,accountScenario])=>({...store(label,'account-wishlist',{accountScenario}),id})),
  {...store('Загрузка данных','account-data',{accountScenario:'loading'}),id:'account-loading'},
  {...store('Ошибка загрузки данных','account-data',{accountScenario:'error'}),id:'account-error'},
  {...store('Вход для просмотра адресов','account-addresses',{visitor:'guest'}),id:'guest'},
 ],
 'TES-765':[{...cart('Из корзины в список желаний','single'),id:'cart-wishlist'},
  {...store('Список желаний покупателя','account-wishlist'),id:'wishlist'},
  {...checkout('Получение · сохранённые адреса','physical','fulfillment'),id:'address-book'},
  {...store('Оплата заказа из истории','checkout',{intent:'pay-order:737001'}),id:'order-payment'},...cartStates,...checkoutStates],
 'TES-255':[...catalogue,...cartStates,...checkoutStates,...marketInvite],
 'TES-736':[
  {...store('Витрина по приглашению','shop',invitedBuyer),id:'invited-store'},
  {...store('Каталог наборов','shop',{...invitedBuyer,category:'bundles'}),id:'bundles'},
  {...store('Карточка набора','shop',{...invitedBuyer,product:'nutrition-duo'}),id:'bundle-details'},
  {...store('Набор в корзине','cart',bundleCart),id:'bundle-cart'},
  {...store('Оформление по приглашению','checkout',bundleCart),id:'invited-checkout'},
  {...marketInvite[0],id:'partner-link'}, {...marketInvite[1],id:'partner-qr'},
 ],
 'TES-338':[...login,...google,...register,...verify,...recovery,...onboarding,...activation,emptyPromo,email('Все шаблоны писем, RU и EN')],
 'TES-456':[
  auth('Каталог компонентов авторизации','components'),
  auth('Все экраны и состояния входа и регистрации','handoff'),
  email('Шаблоны писем, RU и EN'),
  ...login,...google,...register,...verify,...recovery,...onboarding,...activation,emptyPromo,
 ],
};

export default function commerce(issue){
 return pages[issue.id]||[];
}
