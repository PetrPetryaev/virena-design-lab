import {profileInitialData,profileName} from './cabinet/components/profileData.js';

const {login,partnerId}=profileInitialData.personal;
const invitingPartner={name:profileName,id:partnerId,login};

export function marketInviteUrl(language){
 const url=new URL(import.meta.env.BASE_URL,location.origin);
 url.search=new URLSearchParams({tab:'store',page:'shop',visitor:'guest',ref:partnerId});
 if(language)url.searchParams.set('lang',language);
 return url.href;
}

export function partnerInviteUrl(language){
 const url=new URL(import.meta.env.BASE_URL,location.origin);
 url.search=new URLSearchParams({tab:'flows',screen:'register',ref:login,lang:language||'ru'});
 return url.href;
}

export function partnerInviteSponsor(params){
 return params.get('tab')==='flows'&&params.get('screen')==='register'&&params.get('ref')===login?login:null;
}

export function storeReferrer(params){
 const explicit=params.get('ref');
 if(explicit!==null)return [partnerId,login].includes(explicit)?invitingPartner:null;
 if(params.get('visitor')!=='guest')return null;
 return document.cookie.split('; ').includes('virena-store-invite='+partnerId)?invitingPartner:null;
}

export function rememberStoreInvite(id){
 document.cookie='virena-store-invite='+encodeURIComponent(id)+'; Max-Age=2592000; Path='+import.meta.env.BASE_URL+'; SameSite=Lax';
}
