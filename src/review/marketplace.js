import {todoStates} from './todo.js';

export const marketplaceRows=todoStates[760].map((state,index)=>({
 ...state,label:['Главная для покупателя','Главная для партнёра'][index]??state.label,
 section:'Витрина',issue:'TES-760',issues:['TES-255'],
}));
