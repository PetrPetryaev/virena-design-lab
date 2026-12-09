export const profileTabs=[
 {id:'personal',label:'Личные данные'},
 {id:'contacts',label:'Контакты',attention:true},
 {id:'security',label:'Безопасность'},
 {id:'requisites',label:'Реквизиты'},
 {id:'successor',label:'Наследник',attention:true},
 {id:'settings',label:'Настройки'},
];

export const profileInitialData={
 personal:{partnerId:'VR-100024',firstName:'Александра',lastName:'Соколова',birthDate:'14.05.1992',latinName:'',onlineSpeaker:false,offlineSpeaker:false,login:'alexandra92',country:'Россия',city:'Москва',region:'Московская область',address:'ул. Тверская, 12, кв. 8',postalCode:'125009'},
 contacts:{email:'alexandra@example.com',emailVerified:true,phone:'+7 999 123-45-67',phoneVerified:false,messenger:'Telegram',messengerContact:'@alexandra_demo',samePhone:false,companyTelegram:'',website:'',telegramChannel:'',instagram:'',facebook:'',youtube:'',tiktok:'',vkontakte:''},
 security:{financialPasswordSet:false},
 requisites:{items:[]},
 successor:{person:null},
 settings:{language:'Русский',theme:'Как в системе',hideRewards:false,channels:{news:'Почта',offers:'Выкл.',calendar:'Выкл.',partners:'Почта',activity:'Почта'}},
};

export const profileName=[profileInitialData.personal.firstName,profileInitialData.personal.lastName].join(' ');

// Local-only demo fixtures. Account information is masked; these are not payment details.
export const profileDemoRequisites={items:[{
 recipient:'Александра Соколова',recipientType:'Физлицо',bank:'Банк',masked:'•••• 4821',primary:true,payoutPending:true,
},{recipient:'Александра Соколова',recipientType:'Физлицо',bank:'Банк',masked:'•••• 5642',primary:false,activatesAt:Date.now()+86400000}]};
export const profileDemoSuccessor={person:{
 name:'Александр Соколов',relationship:'Брат / сестра',otherRelationship:'',birthDate:'',phone:'+7 900 000-00-00',email:'successor.demo@example.com',added:'04.11.2026',
}};

export const profileCountries=['Россия','Казахстан','Германия','США','Армения','Грузия'];
export const relationshipOptions=['Супруг(а)','Сын / дочь','Отец / мать','Брат / сестра','Другое'];
