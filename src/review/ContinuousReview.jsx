import {updatesScope, workScope, updates, work} from './dec11.js';
import React, {useEffect, useState} from 'react';
import logo from '../assets/virena-logo.svg';
import ReviewNote from './ReviewNote.jsx';
import {cabinetAliases, cabinetExtraStates, cabinetStates, continuousStates, marketplaceAliases, marketplaceStates} from './continuousStates.js';
import {cabinetReviewStyle, isFixtureOrigin, prepareFixtureRoute, replayFixture} from './fixtureReplay.js';

const progressKey = 'virena-review-progress';
const allStates = [...continuousStates, ...cabinetExtraStates];
const stateIndexes = new Map(allStates.map(({id}, index) => [id, index]));
const currentIndexes = continuousStates.flatMap((state, index) => state.archived ? [] : [index]);
const cabinetIndexes = cabinetStates.map(state => stateIndexes.get(state.id));
export const cabinetReviewUrl = '?flow=continuous&scope=cabinet';
export const marketplaceReviewUrl = '?flow=continuous&scope=marketplace';
const marketplaceIndexes = marketplaceStates.map((_, index) => index);
const reviewMarketStates = [...marketplaceStates,
  {id:'TES-765:physical-payment', issue:'TES-765', issues:['TES-255'], section:'Оформление', name:'Оплата заказа с доставкой', route:import.meta.env.BASE_URL+'?tab=store&page=checkout&commerceScenario=physical&checkoutStage=payment'},
  {id:'TES-737:order-97001', issue:'TES-737', issues:[], section:'Мои покупки', name:'Заказ BioLife · самовывоз', route:import.meta.env.BASE_URL+'?tab=store&page=account-orders&intent=order%3A97001'},
  ...updates, ...work,
];
const marketplaceById = new Map(reviewMarketStates.map(({id}, index) => [id, index]));
const irinaScope = 'marketplace-irina';
export const irinaDecScope = 'marketplace-irina-dec11';
const isMarketplace = scope => scope === 'marketplace' || scope === irinaScope || scope === irinaDecScope || scope === updatesScope || scope === workScope;
const irinaDecIndexes = [
  '214:486',
  '385:498',
  '390:498',
  '35:2',
  '394:498',
  '403:498',
  '33:2',
  '49:2',
  '157:486',
  'TES-765:commerceScenario=single&page=cart&tab=store&visitor=guest',
  'TES-765:commerceScenario=many&page=cart&tab=store',
  'TES-765:checkoutStage=other&commerceScenario=recipient-ready&page=checkout&tab=store',
  'TES-765:commerceScenario=cells-two&page=checkout&tab=store',
  'TES-765:commerceScenario=cells-three&page=checkout&tab=store',
  'TES-765:commerceScenario=physical&page=checkout&tab=store',
  'TES-765:checkoutStage=fulfillment&commerceScenario=physical&page=checkout&tab=store',
  'TES-765:checkoutStage=pickup&commerceScenario=physical&page=checkout&tab=store',
  'TES-765:physical-payment',
  '39:2',
  '79:486',
  '60:486',
  '40:2',
  'TES-737:intent=order%3A100231&page=account-orders&tab=store',
  'TES-737:accountScenario=cancelled&intent=order%3A100198&page=account-orders&tab=store',
  'TES-737:accountScenario=unpaid&intent=order%3A737002&page=account-orders&tab=store',
  'TES-737:intent=order%3A100245&page=account-orders&tab=store',
  'TES-737:order-97001',
].map(id => marketplaceById.get(id));
const irinaStateIds = [
  '42:2',
  'TES-765:checkoutStage=code&commerceScenario=guest-code&page=checkout&tab=store&visitor=guest',
  'TES-765:checkoutStage=code-error&commerceScenario=guest-code&page=checkout&tab=store&visitor=guest',
  'TES-765:checkoutStage=profile&commerceScenario=guest-code&page=checkout&tab=store&visitor=guest',
  'TES-765:checkoutStage=register-result&commerceScenario=guest-email&page=checkout&tab=store&visitor=guest',
  'TES-765:checkoutStage=register-result&commerceScenario=guest-deleted&page=checkout&tab=store&visitor=guest',
  'TES-736:commerceScenario=bundle-cart&page=checkout&ref=VR-100024&tab=store&visitor=guest',
  'TES-765:checkoutStage=fulfillment&commerceScenario=physical&page=checkout&tab=store',
  'TES-765:commerceScenario=physical&page=checkout&tab=store',
  '61:486',
  'TES-765:checkoutStage=other&commerceScenario=recipient-ready&page=checkout&tab=store',
  'TES-765:checkoutStage=other&commerceScenario=recipient-missing&page=checkout&tab=store',
  'TES-765:checkoutStage=other&commerceScenario=recipient-unverified&page=checkout&tab=store',
  'TES-765:checkoutStage=other&commerceScenario=recipient-blocked&page=checkout&tab=store',
  'TES-765:checkoutStage=other&commerceScenario=recipient-rate-limit&page=checkout&tab=store',
  'TES-765:checkoutStage=other&commerceScenario=recipient-own&page=checkout&tab=store',
  'TES-765:checkoutStage=other&commerceScenario=recipient-error&page=checkout&tab=store',
  'TES-765:commerceScenario=cells-two&page=checkout&tab=store',
  'TES-765:commerceScenario=cells-three&page=checkout&tab=store',
  'TES-765:checkoutStage=pickup&commerceScenario=physical&page=checkout&tab=store',
  'TES-765:checkoutStage=fulfillment&commerceScenario=fulfillment-error&page=checkout&tab=store',
  'TES-765:checkoutStage=payment&commerceScenario=digital&page=checkout&tab=store',
  'TES-765:checkoutStage=payment&commerceScenario=payment-balance&page=checkout&tab=store',
  'TES-765:checkoutStage=payment&commerceScenario=payment-balance-insufficient&page=checkout&tab=store',
  'TES-765:checkoutStage=payment&commerceScenario=payment-saved-card&page=checkout&tab=store',
  'TES-765:checkoutStage=submit-error&commerceScenario=submit-error&page=checkout&tab=store',
  'TES-765:checkoutStage=bonus&commerceScenario=digital&page=checkout&tab=store',
  '151:486',
  'TES-765:checkoutStage=card&commerceScenario=payment-saved-card&page=checkout&tab=store',
  '153:486',
  'TES-765:checkoutStage=result&commerceScenario=payment-failed&page=checkout&tab=store',
  'TES-765:checkoutStage=result&commerceScenario=payment-pending&page=checkout&tab=store',
  'TES-737:member=partner&page=account-orders&tab=store',
  'TES-765:intent=pay-order%3A737001&page=checkout&tab=store',
];
const marketIndexesFor = scope => scope === updatesScope ? updates.map(s=>marketplaceById.get(s.id)) : scope === workScope ? work.map(s=>marketplaceById.get(s.id)) : scope === irinaDecScope ? irinaDecIndexes : scope === irinaScope ? irinaIndexes : marketplaceIndexes;
const irinaIndexes = irinaStateIds.map(id => marketplaceById.get(id)).filter(index => index !== undefined);
const passes = [[1, 'Первый проход'], [2, 'Второй проход']];

function noteContext(id, pass, version) {
  return [id, version ? pass + ':' + version : pass];
}

function readProgress(key = progressKey) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? {};
  } catch {
    return {};
  }
}

function readPosition(scope) {
  const cabinetReview = scope === 'cabinet';
  const params = new URLSearchParams(location.search);
  const indexes = cabinetReview ? cabinetIndexes : currentIndexes;
  const progress = readProgress(scope ? progressKey + '-' + scope : progressKey);
  if (isMarketplace(scope)) {
    const available = marketIndexesFor(scope);
    const indexFor = id => marketplaceById.get(marketplaceAliases.get(id) ?? id);
    const index = [indexFor(params.get('state')), indexFor(progress[1])].find(item => available.includes(item)) ?? available[0];
    return {pass: 1, index, view: 'after'};
  }
  const pass = cabinetReview ? 2 : params.has('pass')
    ? (params.get('pass') === '2' ? 2 : 1)
    : (params.has('state') ? 1 : progress.pass === 2 ? 2 : 1);
  const indexFor = id => stateIndexes.get(cabinetReview ? cabinetAliases.get(id) ?? id : id);
  const requested = indexFor(params.get('state'));
  const saved = indexFor(progress[pass]);
  const index = ((cabinetReview ? indexes.includes(requested) : requested < continuousStates.length) ? requested : undefined)
    ?? (cabinetReview && indexes.includes(saved) ? saved : indexes.find(item => item >= (saved ?? 0))) ?? indexes[0];
  return {pass, index, view: pass === 2 && params.get('view') === 'before' ? 'before' : 'after'};
}

function positionUrl({pass, index, view}, scope) {
  const params = new URLSearchParams({flow: 'continuous'});
  if (scope) params.set('scope', scope);
  else params.set('pass', pass);
  params.set('state', (isMarketplace(scope) ? reviewMarketStates : allStates)[index].id);
  if (pass === 2 && view === 'before') params.set('view', view);
  return '?' + params;
}

function normalizedRoute(href) {
  const url = new URL(href, location.origin);
  url.searchParams.sort();
  return url.href;
}

export function continuousEntryUrl(href) {
  if (href) {
    const route = normalizedRoute(href);
    const index = currentIndexes.find(index => normalizedRoute(continuousStates[index].route) === route);
    if (index !== undefined) return positionUrl({pass: 1, index});
  }
  return '?flow=continuous';
}

function liveScrollers(frame) {
  const doc = frame.contentDocument;
  if (!doc) return [];
  const panels = [...doc.querySelectorAll('.cab-main,.cab-body,.cabinet,.profile-content')];
  return [doc.scrollingElement, ...panels.filter(panel =>
    ['auto', 'scroll'].includes(doc.defaultView.getComputedStyle(panel).overflowY))]
    .filter(panel => panel && panel.scrollHeight > panel.clientHeight);
}

function reviewScrollTop() {
  const stage = document.getElementById('review-preview');
  const frame = stage?.querySelector('iframe');
  if (frame) return liveScrollers(frame).find(panel => panel.scrollTop)?.scrollTop ?? 0;
  const image = stage?.querySelector('img');
  return image?.clientWidth ? stage.scrollTop * 1440 / image.clientWidth : 0;
}

function restoreLiveScroll(frame, scrollTop) {
  if (!scrollTop) return;
  const deadline = Date.now() + 3000;
  function restore() {
    if (!frame.isConnected) return;
    const scrollable = liveScrollers(frame).sort((a, b) =>
      (b.scrollHeight - b.clientHeight) - (a.scrollHeight - a.clientHeight));
    if (scrollable[0]) scrollable[0].scrollTop = scrollTop;
    if ((scrollable[0]?.scrollTop ?? 0) < scrollTop && Date.now() < deadline) {
      setTimeout(restore, 60);
    }
  }
  restore();
}

function Snapshot({src, title, missing, scrollTop}) {
  const [failed, setFailed] = useState(false);
  return <div className="review-stage review-snapshot" id="review-preview" role="region" aria-label={title}>
    {src && !failed
      ? <img src={src} alt={title} onError={() => setFailed(true)}
        onLoad={event => {const image = event.currentTarget; image.parentElement.scrollTop = scrollTop * image.clientWidth / 1440;}}/>
      : <p role="status">{failed ? 'Не удалось загрузить снимок.' : missing}</p>}
  </div>;
}

export default function ContinuousReview({ScreenPreview, scope}) {
  const cabinetReview = scope === 'cabinet';
  const marketplace = isMarketplace(scope);
  const registry = marketplace ? reviewMarketStates : allStates;
  const [mobile, setMobile] = useState(() => matchMedia('(max-width:760px)').matches);
  useEffect(() => {
    const media = matchMedia('(max-width:760px)');
    const update = () => setMobile(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const device = marketplace && mobile ? 'mobile' : 'desktop';
  const indexes = marketplace ? marketIndexesFor(scope) : cabinetReview ? cabinetIndexes : currentIndexes;
  const storageKey = scope ? progressKey + '-' + scope : progressKey;
  const [position, setPosition] = useState(() => readPosition(scope));
  const {pass, index, view} = position;
  const state = registry[index];
  const order = indexes.indexOf(index);
  const nextIndex = order < 0 ? indexes.find(item => item > index) : indexes[order + 1];
  const previousIndex = order < 0 ? indexes.findLast(item => item < index) : indexes[order - 1];
  const passLabel = scope === updatesScope ? 'Подписки и статус «Мастер»' : scope === workScope ? 'Задачи в работе · 11 декабря' : scope === irinaDecScope ? 'Правки по замечаниям Ирины · 11 декабря' : scope === irinaScope ? 'Правки по замечаниям Ирины' : marketplace ? 'Ревью Маркетплейса' : cabinetReview ? 'Ревью Бизнес-центра' : passes[pass - 1][1];
  const version = marketplace ? 'marketplace' : cabinetReview ? 'cabinet-gumloop' : pass === 1 ? state?.beforeId : state?.afterId;
  const context = state && noteContext(state.id, pass, version);
  const previousContexts = state && pass === 2 ? [
    ...(cabinetReview && state.afterId ? [noteContext(state.id, 2, state.afterId)] : []),
    ...(state.beforeId ? [noteContext(state.id, 2, state.beforeId), noteContext(state.id, 1, state.beforeId)] : []),
    noteContext(state.id, 1),
  ] : [];

  useEffect(() => {
    const read = () => {
      const next = readPosition(scope);
      const scrollTop = reviewScrollTop();
      setPosition(current => ({...next, scrollTop: next.index === current.index ? scrollTop : 0}));
    };
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, [scope]);

  useEffect(() => {
    if (!state) return;
    const url = positionUrl(position, scope);
    if (location.search !== url) history.replaceState(null, '', url);
    document.title = state.name + ' · Ревью Virena';
    try {
      localStorage.setItem(storageKey, JSON.stringify({...readProgress(storageKey), pass, [pass]: state.id}));
    } catch {}
  }, [position, state, pass, scope, storageKey]);

  function change(nextPosition) {
    const next = {...position, ...nextPosition};
    const url = positionUrl(next, scope);
    if (location.search === url) return;
    const scrollTop = next.index === index ? reviewScrollTop() : 0;
    history.pushState(null, '', url);
    setPosition({...next, scrollTop});
  }

  const before = pass === 2 && view === 'before';
  const previewTitle = state && ((before ? 'Было · ' : pass === 2 ? 'Стало · ' : '') + state.name);
  const localFixtures = import.meta.env.DEV && isFixtureOrigin(location);
  const replay = !marketplace && localFixtures && (state?.hasAction || state?.stateAction);
  const [replayFailure, setReplayFailure] = useState(null);

  const liveUrl = state && cabinetReviewStyle(new URL(state.route, location.href), cabinetReview && before);
  if (marketplace && liveUrl && liveUrl.searchParams.get('tab') === 'store') liveUrl.searchParams.set('marketReview', '1');
  const frameRoute = liveUrl && (localFixtures ? prepareFixtureRoute(liveUrl).href : liveUrl.href);
  async function loadPreview(frame) {
    const doc = frame.contentDocument;
    const route = new URL(frameRoute, location.href).href;
    if (doc?.URL !== route) return;
    if (!replay) {
      restoreLiveScroll(frame, position.scrollTop);
      return;
    }
    frame.dataset.fixtureStatus = 'running';
    try {
      await replayFixture(doc, route, state);
      frame.dataset.fixtureStatus = 'ready';
      if (frame.isConnected) setReplayFailure(null);
    } catch {
      frame.dataset.fixtureStatus = 'failed';
      if (frame.isConnected) setReplayFailure(state.id);
    } finally {
      restoreLiveScroll(frame, position.scrollTop);
    }
  }

  return <div className="review-app review-public review-continuous" data-scope={scope}>
    <header className="review-top">
      <a href="?batch=active&flow=all" className="review-brand" aria-label="Задачи в работе"><img src={logo} alt="Virena"/></a>
      <h1>{scope ? passLabel : 'Ревью Бизнес-центра и Маркетплейса'}</h1>
      {state && <ReviewNote key={JSON.stringify(context)}
        issue={{id: state.issue ?? state.area}} state={{label: state.name, value: state.id}} device={device}
        context={context} contextLabel={passLabel} previousContexts={previousContexts}/>}
      <a className="review-top-link" href="?batch=active&flow=all">К задачам</a>
    </header>
    {state ? <main className="review-main review-continuous-main">
      <div className="review-continuous-bar">
        <div>
          <p className="review-meta">{marketplace ? [state.issue, ...state.issues].map((id, i) => <React.Fragment key={id}>{i > 0 && ' / '}<a href={'https://linear.app/teslavita/issue/' + id} target="_blank" rel="noreferrer">{id}</a></React.Fragment>) : state.area} · {state.archived && !cabinetReview ? 'Архив' : (order + 1) + ' из ' + indexes.length} · {device === 'mobile' ? 390 : 1440} px</p>
          <h2 aria-live="polite">{state.name}</h2>
        </div>
        <div className="review-continuous-tools">
          {!scope && <div className="review-device-buttons" role="group" aria-label="Проход">
            {passes.map(([value, label]) => <button key={value} type="button" aria-pressed={pass === value}
              onClick={() => {
                if (pass !== value) change({pass: value, index: stateIndexes.get(readProgress()[value]) ?? 0, view: 'after'});
              }}>{label}</button>)}
          </div>}
          {pass === 2 && <div className="review-device-buttons" role="group" aria-label="Версия экрана">
            <button type="button" aria-pressed={before} onClick={() => change({view: 'before'})}>Было</button>
            <button type="button" aria-pressed={!before} onClick={() => change({view: 'after'})}>Стало</button>
          </div>}
          <a className="review-continuous-live" href={frameRoute} target="_blank" rel="noreferrer">Открыть экран ↗</a>
        </div>
        {state.action && (!replay || replayFailure === state.id) &&
          <p className="review-continuous-instruction">{state.action}</p>}
      </div>
      {before && !cabinetReview
        ? <Snapshot key={state.id} src={state.before} title={previewTitle} missing="Исходный снимок недоступен." scrollTop={position.scrollTop ?? 0}/>
        : <ScreenPreview key={state.id + ':' + pass + (cabinetReview ? ':' + view : '')} url={frameRoute} title={previewTitle} device={device}
            onFrameLoad={loadPreview} fitHeight={marketplace}/>}
      <nav className="review-continuous-nav" aria-label="Последовательность экранов">
        <select aria-label="Состояние экрана" value={index} onChange={event => change({index: Number(event.target.value)})}>
          {state.archived && !cabinetReview && <option value={index}>{state.area} · {state.name}</option>}
          {indexes.map((item, i) => <option key={item} value={item}>{i + 1}. {registry[item].section ?? registry[item].area} · {registry[item].name}</option>)}
        </select>
        <button className="review-note-trigger" type="button" disabled={previousIndex === undefined} onClick={() => change({index: previousIndex})}>← Назад</button>
        <button className="review-note-trigger" type="button" disabled={nextIndex === undefined} onClick={() => change({index: nextIndex})}>Дальше →</button>
      </nav>
    </main> : <main className="review-main"><p role="status">Список экранов недоступен.</p></main>}
  </div>;
}
