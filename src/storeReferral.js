import {profileInitialData,profileName} from './cabinet/components/profileData.js';

const {login,partnerId}=profileInitialData.personal;
const invitingPartner={name:profileName,id:partnerId,login};

export function marketInviteUrl(){
 const url=new URL(import.meta.env.BASE_URL,location.origin);
 url.search=new URLSearchParams({tab:'store',page:'shop',visitor:'guest',ref:partnerId});
 return url.href;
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
