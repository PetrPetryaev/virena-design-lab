import React, {useEffect, useState} from 'react';
import logo from '../assets/virena-logo.svg';
import ReviewNote from './ReviewNote.jsx';
import {cabinetAliases, cabinetExtraStates, cabinetStates, continuousStates} from './continuousStates.js';
import {cabinetReviewStyle, isFixtureOrigin, prepareFixtureRoute, replayFixture} from './fixtureReplay.js';

const progressKey = 'virena-review-progress';
const allStates = [...continuousStates, ...cabinetExtraStates];
const stateIndexes = new Map(allStates.map(({id}, index) => [id, index]));
const currentIndexes = continuousStates.flatMap((state, index) => state.archived ? [] : [index]);
const cabinetIndexes = cabinetStates.map(state => stateIndexes.get(state.id));
export const cabinetReviewUrl = '?flow=continuous&scope=cabinet';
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

function readPosition(cabinetReview) {
  const params = new URLSearchParams(location.search);
  const indexes = cabinetReview ? cabinetIndexes : currentIndexes;
  const progress = readProgress(cabinetReview ? progressKey + '-cabinet' : progressKey);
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

function positionUrl({pass, index, view}, cabinetReview) {
  const params = new URLSearchParams({flow: 'continuous'});
  if (cabinetReview) params.set('scope', 'cabinet');
  else params.set('pass', pass);
  params.set('state', allStates[index].id);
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

export default function ContinuousReview({ScreenPreview, cabinetReview = false}) {
  const indexes = cabinetReview ? cabinetIndexes : currentIndexes;
  const storageKey = cabinetReview ? progressKey + '-cabinet' : progressKey;
  const [position, setPosition] = useState(() => readPosition(cabinetReview));
  const {pass, index, view} = position;
  const state = allStates[index];
  const order = indexes.indexOf(index);
  const nextIndex = order < 0 ? indexes.find(item => item > index) : indexes[order + 1];
  const previousIndex = order < 0 ? indexes.findLast(item => item < index) : indexes[order - 1];
  const passLabel = cabinetReview ? 'Ревью Бизнес-центра' : passes[pass - 1][1];
  const version = cabinetReview ? 'cabinet-gumloop' : pass === 1 ? state?.beforeId : state?.afterId;
  const context = state && noteContext(state.id, pass, version);
  const previousContexts = state && pass === 2 ? [
    ...(cabinetReview && state.afterId ? [noteContext(state.id, 2, state.afterId)] : []),
    ...(state.beforeId ? [noteContext(state.id, 2, state.beforeId), noteContext(state.id, 1, state.beforeId)] : []),
    noteContext(state.id, 1),
  ] : [];

  useEffect(() => {
    const read = () => {
      const next = readPosition(cabinetReview);
      const scrollTop = reviewScrollTop();
      setPosition(current => ({...next, scrollTop: next.index === current.index ? scrollTop : 0}));
    };
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, [cabinetReview]);

  useEffect(() => {
    if (!state) return;
    const url = positionUrl(position, cabinetReview);
    if (location.search !== url) history.replaceState(null, '', url);
    document.title = state.name + ' · Ревью Virena';
    try {
      localStorage.setItem(storageKey, JSON.stringify({...readProgress(storageKey), pass, [pass]: state.id}));
    } catch {}
  }, [position, state, pass, cabinetReview, storageKey]);

  function change(nextPosition) {
    const next = {...position, ...nextPosition};
    const url = positionUrl(next, cabinetReview);
    if (location.search === url) return;
    const scrollTop = next.index === index ? reviewScrollTop() : 0;
    history.pushState(null, '', url);
    setPosition({...next, scrollTop});
  }

  const before = pass === 2 && view === 'before';
  const previewTitle = state && ((before ? 'Было · ' : pass === 2 ? 'Стало · ' : '') + state.name);
  const localFixtures = import.meta.env.DEV && isFixtureOrigin(location);
  const replay = localFixtures && (state?.hasAction || state?.stateAction);
  const [replayFailure, setReplayFailure] = useState(null);

  const liveUrl = state && cabinetReviewStyle(new URL(state.route, location.href), cabinetReview && before);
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

  return <div className="review-app review-public review-continuous">
    <header className="review-top">
      <a href="?batch=active&flow=all" className="review-brand" aria-label="Задачи в работе"><img src={logo} alt="Virena"/></a>
      <h1>{cabinetReview ? 'Ревью Бизнес-центра' : 'Ревью Бизнес-центра и Маркетплейса'}</h1>
      {state && <ReviewNote key={JSON.stringify(context)}
        issue={{id: state.area}} state={{label: state.name, value: state.id}} device="desktop"
        context={context} contextLabel={passLabel} previousContexts={previousContexts}/>}
      <a className="review-top-link" href="?batch=active&flow=all">К задачам</a>
    </header>
    {state ? <main className="review-main review-continuous-main">
      <div className="review-continuous-bar">
        <div>
          <p className="review-meta">{state.area} · {state.archived && !cabinetReview ? 'Архив' : (order + 1) + ' из ' + indexes.length} · 1440 px</p>
          <h2 aria-live="polite">{state.name}</h2>
        </div>
        <div className="review-continuous-tools">
          {!cabinetReview && <div className="review-device-buttons" role="group" aria-label="Проход">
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
        : <ScreenPreview key={state.id + ':' + pass + (cabinetReview ? ':' + view : '')} url={frameRoute} title={previewTitle} device="desktop"
            onFrameLoad={loadPreview}/>}
      <nav className="review-continuous-nav" aria-label="Последовательность экранов">
        <select aria-label="Состояние экрана" value={index} onChange={event => change({index: Number(event.target.value)})}>
          {state.archived && !cabinetReview && <option value={index}>{state.area} · {state.name}</option>}
          {indexes.map((item, i) => <option key={item} value={item}>{i + 1}. {allStates[item].area} · {allStates[item].name}</option>)}
        </select>
        <button className="review-note-trigger" type="button" disabled={previousIndex === undefined} onClick={() => change({index: previousIndex})}>← Назад</button>
        <button className="review-note-trigger" type="button" disabled={nextIndex === undefined} onClick={() => change({index: nextIndex})}>Дальше →</button>
      </nav>
    </main> : <main className="review-main"><p role="status">Список экранов недоступен.</p></main>}
  </div>;
}
