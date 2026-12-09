import {profileInitialData} from './profileData.js';
import {updateProfileSession} from './profileSession.js';

const storageKey='virena-notification-channels';
const defaults={...profileInitialData.settings.channels,career:'Кабинет'};
const options=['Кабинет','Почта','Telegram'];
export function readNotificationChannels(current={}){
 let stored={};
 try{stored=JSON.parse(localStorage.getItem(storageKey))||{};}catch{}
 return Object.fromEntries(Object.entries({...defaults,...stored,...current}).map(([key,value])=>[key,Array.isArray(value)?value.filter(item=>options.includes(item)):options.includes(value)?[value]:[]]));
}
export function saveNotificationChannel(key,value,current={}){
 const channels={...readNotificationChannels(current),[key]:value};
 try{localStorage.setItem(storageKey,JSON.stringify(channels));}catch{}
 updateProfileSession({channels});
 return channels;
}
