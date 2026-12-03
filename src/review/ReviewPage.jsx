import React, {useEffect, useMemo, useRef, useState} from 'react';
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
const screenSections = {
  overview: 'Главная', profile: 'Профиль', genealogy: 'Бинарное дерево',
  participants: 'Участники', invitations: 'Приглашения', finances: 'Финансы',
  triangle: 'Треугольник', orders: 'Мои покупки', offers: 'Акции', news: 'Новости', calendar: 'Календарь',
  learning: 'Обучение', materials: 'Материалы', locations: 'Шоу-румы', support: 'Поддержка',
  shop: 'Каталог', cart: 'Корзина', checkout: 'Оформление заказа',
};

function selection() {
  const params = new URLSearchParams(location.search);
  return {issue: params.get('issue'), state: params.get('state'), device: params.get('device'), triangleRun: params.get('triangleRun')};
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

function usableStates(issue) {
  const states = statesFor(issue).flatMap(({id, key, label, url, section: group}) => {
    const href = screenUrl(url);
    if (!href) return [];
    const parsedUrl = new URL(href);
    const section = group ?? screenSections[parsedUrl.searchParams.get('page')]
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

function ScreenPreview({url, title, device, selectedTab}) {
  const stage = useRef(null);
  const [size, setSize] = useState({width: 0, height: 0});
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setSize(entry.contentRect));
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);
  const phone = device === 'mobile';
  const width = phone ? 390 : 1440;
  const scale = Math.min(1, (size.width || width) / width);
  const height = phone ? 844 : Math.max(900, Math.floor(size.height / scale));
  return <div className="review-stage" ref={stage} role={selectedTab ? 'tabpanel' : 'region'} id="review-preview" aria-labelledby={selectedTab} aria-label={selectedTab ? undefined : title}>
    <div className="review-viewport" data-device={device} style={{width: width * scale, height: height * scale}}>
      <iframe key={url} src={url} title={title} style={{width, height, transform: 'scale(' + scale + ')'}}/>
    </div>
  </div>;
}

export function PublicReviewPage(){
  const [chosen,setChosen]=useState(selection);
  const issue=reviewIssues.find(item=>item.id===chosen.issue);
  const states=useMemo(()=>issue?usableStates(issue):[],[issue]);
  const state=states.find(item=>item.value===chosen.state)||states.find(item=>item.alias===chosen.state)||states[0];
  const device=devices.some(item=>item.value===chosen.device)?chosen.device:matchMedia('(max-width:760px)').matches?'mobile':'desktop';
  useEffect(()=>{
    const read=()=>setChosen(selection());
    window.addEventListener('popstate',read);
    return ()=>window.removeEventListener('popstate',read);
  },[]);
  useEffect(()=>{document.title=issue?issue.title+' · '+issue.id+' · Virena':'Дизайн-задачи · Virena';},[issue]);
  const showTriangleRun=issue?.id==='TES-755'&&['purchase','purchase-cart'].includes(state?.value);
  const previewUrl=state?new URL(state.href):null;
  if(issue?.id==='TES-755'&&chosen.triangleRun)previewUrl?.searchParams.set('triangleRun',chosen.triangleRun);
  function restartTriangle(){
    const url=new URL(location.href);
    url.searchParams.set('triangleRun',crypto.randomUUID());
    history.pushState(null,'',url);
    setChosen(selection());
  }
  function change(nextState,nextDevice){
    const url=new URL(location.href);
    url.searchParams.set('state',nextState);
    url.searchParams.set('device',nextDevice);
    if(url.href!==location.href)history.pushState(null,'',url);
    setChosen(selection());
  }
  return <div className="review-app review-public">
    <header className="review-top">
      <a href="./" className="review-brand" aria-label="Все дизайн-задачи"><img src={logo} alt="Virena"/></a>
      <h1>{issue?issue.id+' · '+issue.title:'Дизайн-задачи'}</h1>
      {issue?<a className="review-top-link" href={'https://linear.app/teslavita/issue/'+issue.id} target="_blank" rel="noreferrer">Обсудить в Linear ↗</a>:<a className="review-top-link" href={appRoot.href}>Витрина ↗</a>}
    </header>
    {issue&&state?<main className="review-main">
      <ScreenPreview url={previewUrl.href} title={issue.id+' — '+state.label} device={device}/>
      <ReviewControls states={states} state={state} device={device} onState={value=>change(value,device)} onDevice={value=>change(state.value,value)}/>
      {showTriangleRun&&<button type="button" className="review-triangle-restart" onClick={restartTriangle}>Начать проверку заново</button>}
    </main>:<main className="review-public-list">
      {chosen.issue&&<p role="status">Задача не найдена. Выберите экран из списка.</p>}
      <nav aria-label="Дизайн-задачи">{reviewIssues.map(item=><a key={item.id} href={'?issue='+item.id}><span>{item.title}</span><small>{item.id}</small></a>)}</nav>
    </main>}
  </div>;
}
