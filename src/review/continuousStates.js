import {actionLabels,stateAction,prepareStateAction} from './stateActions.js';
import screens from '../../design-system-screens.json';
import scenarios from '../../design-system-scenarios.json';
import captures from './continuousCaptures.json';
import {normalizeCommerceUrl} from '../commerceRoutes.js';
import {reviewIssues} from './groups.js';
import {statesFor} from './states.js';
import {marketplaceRows} from './marketplace.js';

const cabinetArea='Бизнес-центр';
const areas={'6:2341':'Вход и регистрация','1:2':cabinetArea,'1:3':'Маркетплейс'};
const base=import.meta.env.BASE_URL;
const groupOrder=new Map();
const rows=[
 ...screens.screens.map(row=>({...row,area:areas[row.pageId]})),
 ...['cabinet','marketplace'].flatMap(key=>scenarios[key].states.map(row=>({...row,
  area:key==='cabinet'?cabinetArea:'Маркетплейс'}))),
];

function pageGroup(row){
 const url=new URL(row.route,'https://review.local/');
 return row.area+' / '+(url.searchParams.get('page')||url.pathname);
}
for(const row of rows){
 const group=pageGroup(row);
 if(!groupOrder.has(group))groupOrder.set(group,groupOrder.size);
}

const areaOrder=Object.values(areas);
function picture(record){
 return record ? base+'review-captures/'+record.image : null;
}

function reviewState(row){
 const before=captures.before?.states[row.nodeId];
 const url=new URL(row.route,'https://review.local/');
 const action=stateAction(url.searchParams);
 prepareStateAction(url.searchParams,action);
 return {id:row.nodeId,name:row.name,area:row.area,route:base+url.pathname.slice(1)+url.search+url.hash,
  archived:row.archived,hasAction:Boolean(row.action),stateAction:action,action:row.action||actionLabels[action]||'',before:picture(before),
  beforeId:captures.before?.version,afterId:captures.after?.version};
}

export const continuousStates=rows.sort((a,b)=>areaOrder.indexOf(a.area)-areaOrder.indexOf(b.area)
 ||groupOrder.get(pageGroup(a))-groupOrder.get(pageGroup(b))).map(reviewState);

function cabinetRoute(route){
 const url=normalizeCommerceUrl(new URL(route,'https://review.local/'));
 if(url.searchParams.get('tab')!=='cabinet')return '';
 if(url.searchParams.get('member')==='partner')url.searchParams.delete('member');
 url.searchParams.sort();
 return url.searchParams.toString()+url.hash;
}

export const cabinetAliases=new Map();
const cabinetRegistry=[];
const knownRoutes=new Map();
for(const state of continuousStates){
 if(state.area!==cabinetArea)continue;
 const route=cabinetRoute(state.route);
 const canonical=knownRoutes.get(route);
 if(canonical) cabinetAliases.set(state.id,canonical);
 else {
  knownRoutes.set(route,state.id);
  cabinetRegistry.push(state);
 }
}
export const cabinetExtraStates=[];
for(const issue of reviewIssues){
 const states=statesFor(issue,'all');
 if(issue.id==='TES-744')states.push(...statesFor(issue,'finance'));
 for(const {url,label} of states){
  const state=reviewState({name:issue.id+' · '+label,area:cabinetArea,route:url});
  const route=cabinetRoute(state.route);
  if(!route||knownRoutes.has(route))continue;
  state.id=issue.id+':'+route;
  knownRoutes.set(route,state.id);
  cabinetExtraStates.push(state);
  const group=pageGroup(state);
  if(!groupOrder.has(group))groupOrder.set(group,groupOrder.size);
 }
}
export const cabinetStates=[...cabinetRegistry,...cabinetExtraStates].sort((a,b)=>
 groupOrder.get(pageGroup(a))-groupOrder.get(pageGroup(b)));

const marketplaceArea='Маркетплейс';
function marketplaceKey(route){
 const params=new URL(route,'https://review.local/').searchParams;
 if(params.get('tab')!=='store')return '';
 if(params.get('accountScenario')==='ready')params.delete('accountScenario');
 params.sort();
 return params.toString();
}

const marketplaceExisting=new Map();
for(const row of rows){
 const key=marketplaceKey(row.route);
 if(key&&row.area===marketplaceArea&&!marketplaceExisting.has(key))marketplaceExisting.set(key,row);
}
export const marketplaceAliases=new Map();
const marketplaceRegistry=new Map();
const marketplaceOriginalRoutes=new Map();
for(const {label,url,originalUrl,section,issue,issues} of marketplaceRows){
 const key=marketplaceKey(url);
 if(!key)continue;
 const existing=marketplaceRegistry.get(key);
 if(existing){
  existing.issues=[...new Set([...existing.issues,issue,...issues])].filter(id=>id!==existing.issue);
  continue;
 }
 const sourceKey=marketplaceKey(originalUrl??url);
 const source=marketplaceExisting.get(sourceKey);
 if(originalUrl)marketplaceOriginalRoutes.set(sourceKey,key);
 const state=reviewState({...source,action:originalUrl?undefined:source?.action,nodeId:source?.nodeId??issue+':'+key,name:label,area:marketplaceArea,route:url});
 marketplaceRegistry.set(key,{...state,section,issue,issues});
}
for(const row of rows){
 if(row.area!==marketplaceArea)continue;
 const key=marketplaceKey(row.route);
 const canonical=marketplaceRegistry.get(marketplaceOriginalRoutes.get(key)??key);
 if(canonical&&row.nodeId!==canonical.id)marketplaceAliases.set(row.nodeId,canonical.id);
}
export const marketplaceStates=[...marketplaceRegistry.values()];
