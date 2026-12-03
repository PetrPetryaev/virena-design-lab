import {useSyncExternalStore} from 'react';

const initialSession = {personal:null, photo:undefined, requestPending:false, deletionPending:undefined,
 emailVerified:undefined, phoneVerified:undefined, googleEmail:null, financialPasswordSet:false};
let session = initialSession;
let financialDigest,loginDigest;

export function resetProfileSession() {
 financialDigest = undefined;
 loginDigest = undefined;
 session = initialSession;
 listeners.forEach(listener => listener());
}

// Only a digest lives in page memory. The showcase never sends passwords to a server.
async function digest(value) {
 return new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)));
}
export async function matchesLocalLoginPassword(value) {
 if(!loginDigest)return value==='Virena123';
 const entered=await digest(value);
 return loginDigest?.every((byte,i)=>entered[i]===byte) ?? false;
}
export async function setLocalLoginPassword(value) {
 loginDigest=await digest(value);
}
export async function setLocalFinancialPassword(value) {
 financialDigest = await digest(value);
 updateProfileSession({financialPasswordSet:true});
}
export async function matchesLocalFinancialPassword(value) {
 if (!financialDigest) return false;
 const entered = await digest(value);
 return financialDigest?.every((byte,i)=>entered[i]===byte) ?? false;
}
const listeners = new Set();
export function updateProfileSession(patch) {
 session = {...session, ...patch};
 listeners.forEach(listener => listener());
}
export const getProfileSession = () => session;
export function subscribeProfileSession(listener) {
 listeners.add(listener);
 return () => listeners.delete(listener);
}
export function useProfileSession() {
 return useSyncExternalStore(subscribeProfileSession, getProfileSession);
}
