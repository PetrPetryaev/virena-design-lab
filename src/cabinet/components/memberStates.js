import {packageScenarios} from './packageData.js';
import {ownerActivity} from './ownerActivity.js';
// Preview fixtures, not backend/account state. Seven variants from TES-398.
export const memberStates = {
 newcomer: {label:'Новичок',status:'Зарегистрирован'},
 client: {label:'Клиент',status:'Клиент'},
 'partner-no-package': {label:'Партнёр без статуса',status:'Партнёр',partner:true},
 partner: {label:'Партнёр со статусом',status:'Партнёр',partner:true,package:'Стандарт'},
 grace: {label:'Льготное окно',status:'Льготное окно',partner:true,package:'Стандарт'},
 frozen: {label:'Заморозка',status:'Заморожен',partner:true,package:'Стандарт',locked:true},
 deactivated: {label:'Деактивация',status:'Клиент',deactivated:true},
};
export const normalizeMember = value => Object.hasOwn(memberStates,value) ? value : 'partner';
export const currentPackage = (member,financeScenario) => {
 const pack=memberStates[member]?.package;
 return pack&&(Object.hasOwn(packageScenarios,financeScenario)?packageScenarios[financeScenario]:pack);
};

export function ownerActivityLabel(state){
 if(ownerActivity[state]?.label)return ownerActivity[state].label;
 if(state==='partner'||state==='partner-no-package')return 'Оплачена до 03.11.2027';
 return memberStates[state]?.status;
}
