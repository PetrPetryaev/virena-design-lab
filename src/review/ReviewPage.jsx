import {updatesScope, workScope} from './dec11.js';
import {cabinetReviewStyle} from './fixtureReplay.js';
import {activeIds,activeUrl,reviewChapters} from './activeReview.js';
import ReviewNote,{ReviewInbox} from './ReviewNote.jsx';
import ContinuousReview, {cabinetReviewUrl, marketplaceReviewUrl, continuousEntryUrl, irinaDecScope} from './ContinuousReview.jsx';
import {todoStates,todoTitles} from './todo.js';
import React, {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import arrowRight from '../assets/navigation/alt-arrow-right-linear.svg';
import logo from '../assets/virena-logo.svg';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '../theme.css';
import './review.css';
import {statesFor} from './states.js';
import {reviewIssues} from './groups.js';

const appRoot = new URL(import.meta.env.BASE_URL, location.origin);
const devices = [
  {value: 'desktop', label: 'Десктоп'},
  {value: 'mobile', label: 'Телефон'},
];
const previouslyReviewed=new Set(['TES-737','TES-745','TES-746','TES-765']);
const screenSections = {
  overview: 'Главная', profile: 'Профиль', genealogy: 'Бинарное дерево',
  participants: 'Участники', invitations: 'Приглашения', finances: 'Финансы',
  orders: 'Мои покупки', offers: 'Акции', news: 'Новости', calendar: 'Календарь',
  learning: 'Обучение', materials: 'Материалы', locations: 'Шоу-румы', support: 'Поддержка',
  shop: 'Каталог', cart: 'Корзина', checkout: 'Оформление заказа',
};

function selection() {
  const params = new URLSearchParams(location.search);
  return {flow:params.get('flow'), issue: params.get('issue'), state: params.get('state'), device: params.get('device')};
}

function screenUrl(value) {
  if (typeof value !== 'string' || !value) return null;
  try {
    const url = new URL(value, appRoot);
    return url.origin === location.origin && ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function usableStates(issue,flow,active) {
  const curated=active&&flow!=='all'&&todoStates[issue.id.slice(4)];
  const entries=active&&flow!=='all'&&issue.id==='TES-744'?statesFor(issue,'finance'):curated||statesFor(issue,flow);
  const states = entries.flatMap(({id, key, label, url, section: group}) => {
    const href = screenUrl(url);
    if (!href) return [];
    const parsedUrl = new URL(href);
    const section = active ? issue.title : group ?? screenSections[parsedUrl.searchParams.get('page')]
      ?? (parsedUrl.pathname.startsWith(appRoot.pathname + 'auth/') ? 'Авторизация' : undefined);
    return [{value: String(id ?? key ?? label).replace(/\s+/g, '-'), label, href, section}];
  });
  const counts = new Map();
  for (const {value} of states) counts.set(value, (counts.get(value) ?? 0) + 1);
  const unique = new Set();
  return states.map(state => {
    if (counts.get(state.value) === 1) return state;
    const url = new URL(state.href);
    const contextual = state.section ? state.label + ' · ' + state.section : state.label;
    let label = contextual;
    for (let index = 2; unique.has(label); index++) label = contextual + ' (' + index + ')';
    unique.add(label);
    return {...state, alias: state.value, value: '/' + url.pathname.slice(appRoot.pathname.length) + url.search + url.hash, label};
  });
}

function StateSelect({states, selected, onChange}) {
  const sections = new Map();
  for (const state of states) {
    const section = state.section ?? 'Другие экраны';
    if (!sections.has(section)) sections.set(section, []);
    sections.get(section).push(state);
  }
  const options = items => items.map(item => <option key={item.value} value={item.value}>{item.label}</option>);
  const ordered = [...sections.values()].flat();
  const index = ordered.findIndex(item => item.value === selected);
  const step = (offset, label) => {
    const target = ordered[index + offset];
    return <button type="button" className="review-state-arrow" aria-label={label} title={label}
      aria-controls="review-preview" disabled={!target} onClick={() => onChange(target.value)}>
      <img src={arrowRight} alt="" style={offset < 0 ? {transform:'rotate(180deg)'} : undefined}/>
    </button>;
  };
  return <div className="review-state-stepper"><select aria-label="Состояние экрана" aria-controls="review-preview" value={selected} onChange={event => onChange(event.target.value)}>
    {sections.size > 1
      ? [...sections.entries()].map(([section, items]) => <optgroup key={section} label={section}>{options(items)}</optgroup>)
      : options(states)}
  </select>
    {step(-1, 'Предыдущее состояние')}
    {step(1, 'Следующее состояние')}
  </div>;
}

function ReviewControls({states,state,device,onState,onDevice}) {
  return <div className="review-controls">
    <div className="review-state-control">
      <span>Состояние экрана</span>
      <StateSelect states={states} selected={state.value} onChange={onState}/>
    </div>
    <div className="review-device-control">
      <span>Устройство</span>
      <div className="review-device-buttons" role="group" aria-label="Устройство">
        {devices.map(item => <button key={item.value} type="button" aria-pressed={device === item.value} onClick={() => onDevice(item.value)}>{item.label}</button>)}
      </div>
    </div>
  </div>;
}

function ScreenPreview({url, title, device, selectedTab, onFrameLoad, fitHeight = false}) {
  const stage = useRef(null);
  const [size, setSize] = useState({width: 0, height: 0});
  useLayoutEffect(() => {
    const element = stage.current;
    const bounds = element.getBoundingClientRect();
    const css = getComputedStyle(element);
    const inset = sides => sides.reduce((total, side) => total + parseFloat(css['padding' + side]) + parseFloat(css['border' + side + 'Width']), 0);
    setSize({
      width: bounds.width - inset(['Left', 'Right']),
      height: bounds.height - inset(['Top', 'Bottom']),
    });
    const observer = new ResizeObserver(([entry]) => setSize(entry.contentRect));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const phone = device === 'mobile';
  const width = phone ? 390 : 1440;
  const scale = Math.min(1, (size.width || width) / width);
  const height = fitHeight && size.height ? Math.floor(size.height / scale) : phone ? 844 : Math.max(900, Math.floor(size.height / scale));
  return <div className="review-stage" ref={stage} role={selectedTab ? 'tabpanel' : 'region'} id="review-preview" aria-labelledby={selectedTab} aria-label={selectedTab ? undefined : title}>
    <div className="review-viewport" data-device={device} style={{width: width * scale, height: height * scale}}>
      <iframe key={url} src={url} title={title} onLoad={onFrameLoad && (event => onFrameLoad(event.currentTarget))} style={{width, height, transform: 'scale(' + scale + ')'}}/>
    </div>
  </div>;
}

export function PublicReviewPage(){
  const scope = new URLSearchParams(location.search).get('scope');
  return selection().flow === 'continuous' ? <ContinuousReview ScreenPreview={ScreenPreview} scope={['cabinet','marketplace','marketplace-irina',irinaDecScope,updatesScope,workScope].includes(scope) ? scope : undefined}/> : <TaskReviewPage/>;
}

function TaskReviewPage(){
  const [chosen,setChosen]=useState(selection);
  const batch=new URLSearchParams(location.search).get('batch')==='todo';
  const active=new URLSearchParams(location.search).get('batch')==='active';
  const issue=reviewIssues.find(item=>item.id===chosen.issue&&(!active||activeIds.includes(item.id)));
  const states=useMemo(()=>issue?usableStates(issue,chosen.flow,active):[],[issue,chosen.flow,active]);
  const taskIndex=active&&issue?activeIds.indexOf(issue.id):-1;
  const state=states.find(item=>item.value===chosen.state)||states.find(item=>item.alias===chosen.state)||states[0];
  const device=devices.some(item=>item.value===chosen.device)?chosen.device:matchMedia('(max-width:760px)').matches?'mobile':'desktop';
  useEffect(()=>{
    const read=()=>setChosen(selection());
    window.addEventListener('popstate',read);
    return ()=>window.removeEventListener('popstate',read);
  },[]);
  useEffect(()=>{document.title=issue?issue.title+' · '+issue.id+' · Virena':'Дизайн-задачи · Virena';},[issue]);
  useEffect(()=>{
    if(active&&issue&&state&&(chosen.state!==state.value||chosen.device!==device))
      history.replaceState(null,'',activeUrl(issue.id,device,state.value,chosen.flow));
  },[active,issue,state,chosen.state,chosen.device,chosen.flow,device]);
  function change(nextState,nextDevice){
    const url=new URL(location.href);
    url.searchParams.set('state',nextState);
    url.searchParams.set('device',nextDevice);
    if(url.href!==location.href)history.pushState(null,'',url);
    setChosen(selection());
  }
  return <div className="review-app review-public">
    <header className="review-top">
      <a href={active?'?batch=active':batch?'?batch=todo':'./'} className="review-brand" aria-label="Все дизайн-задачи"><img src={logo} alt="Virena"/></a>
      <h1>{issue?issue.id+' · '+issue.title:active?'Задачи в работе · 7 декабря':batch?'Задачи к ревью':'Дизайн-задачи'}</h1>
      {active&&issue&&state&&<ReviewNote key={JSON.stringify([issue.id,state.value,device,chosen.flow])} {...{issue,state,device}} flow={chosen.flow}/>}
      {!active&&issue?.id==='TES-744'&&<a className="review-top-link" href={'?issue=TES-744&device='+device+(chosen.flow==='finance'?'':'&flow=finance')}>{chosen.flow==='finance'?'Все состояния':'Маршрут ревью'}</a>}
      {issue?<a className="review-top-link" href={'https://linear.app/teslavita/issue/'+issue.id} target="_blank" rel="noreferrer">Обсудить в Linear ↗</a>:<a className="review-top-link" href={appRoot.href}>Витрина ↗</a>}
    </header>
    {issue&&state?<main className={active?"review-main review-active-main":"review-main"}>
      <ScreenPreview url={cabinetReviewStyle(new URL(state.href)).href} title={issue.id+' — '+state.label} device={device}/>
      {active&&<nav className="review-active-nav" aria-label="Маршрут задач"><a href="?batch=active">Все задачи</a><a className="review-continuous-task-link" href={continuousEntryUrl(state.href)}>Непрерывное ревью →</a><span>{taskIndex+1} из {activeIds.length}</span>{taskIndex>0&&<a href={activeUrl(activeIds[taskIndex-1],device)}>← Предыдущая задача</a>}{taskIndex<activeIds.length-1&&<a href={activeUrl(activeIds[taskIndex+1],device)}>Следующая задача →</a>}<a href={activeUrl(issue.id,device,null,chosen.flow==='all'?null:'all')}>{chosen.flow==='all'?'Шаги маршрута':'Все состояния'}</a></nav>}
      <ReviewControls states={states} state={state} device={device} onState={value=>change(value,device)} onDevice={value=>change(state.value,value)}/>
    </main>:<main className="review-public-list">
      {chosen.issue&&<p role="status">Задача не найдена. Выберите экран из списка.</p>}
      {!active&&!batch&&<a className="review-active-entry" href="?batch=active">Задачи в работе · {activeIds.length} →</a>}
      {active&&<a className="review-active-entry review-continuous-entry" href="?flow=continuous">Непрерывное ревью экранов 1440 px →</a>}
      {!batch&&<a className="review-active-entry review-continuous-entry" href={cabinetReviewUrl}>Ревью Бизнес-центра · Было и стало →</a>}
      {!batch&&<a className="review-active-entry review-continuous-entry" href={marketplaceReviewUrl}>Ревью Маркетплейса →</a>}
      {active&&<ReviewInbox/>}
      {active?reviewChapters.map(chapter=><section className="review-chapter" key={chapter.title}><header><h2>{chapter.title}</h2><a href={'https://mobbin.com/flows/'+chapter.reference[1]} target="_blank" rel="noreferrer">Mobbin · {chapter.reference[0]} ↗</a></header><nav aria-label={chapter.title}>{chapter.ids.map(n=>{const id='TES-'+n;return <a key={id} href={activeUrl(id)}><span>{reviewIssues.find(item=>item.id===id).title}</span><small>{id}</small></a>})}</nav></section>):<nav aria-label="Дизайн-задачи">{reviewIssues.filter(item=>!batch||todoTitles[item.id.slice(4)]).map(item=><a key={item.id} href={(batch?'?batch=todo&issue=':'?issue=')+item.id}><span>{item.title}</span><small>{batch&&previouslyReviewed.has(item.id)?'Ранее готово · ':''}{item.id}</small></a>)}</nav>}
    </main>}
  </div>;
}
