import {CopyButton} from '../ds/CopyAction.jsx';
import ReferralLinkActions from './components/ReferralLinkActions.jsx';
import MaterialCard from '../ds/MaterialCard.jsx';
import BackButton from '../ds/BackButton.jsx';
import './media-catalog.css';
import CatalogPlayMark from './components/CatalogPlayMark.jsx';
import LanguageChips, {LanguageChip} from './components/LanguageChips.jsx';
import {videos} from './videoData.js';
import {shareIcon, shareLink} from '../ds/linkActions.js';
import React, { useState } from 'react';
import CatalogToolbar from '../CatalogToolbar.jsx';
import Button from './components/CabinetButton.jsx';
import EmptyState from '../ds/EmptyState.jsx';
import { ProfileSelect } from './components/Profile.jsx';
import './video-library.css';

const categories = ['Все', 'Презентации', 'Обучение', 'Отзывы'];
const tabs = categories.map(value => ({ value, label: value }));
const allLanguages = 'Все языки';
const languageCodes={Русский:'RU',English:'EN',Українська:'UK',Български:'BG',Deutsch:'DE',Español:'ES',Français:'FR',Italiano:'IT'};
function VideoLanguages({video,onOpen}){
 return <LanguageChips items={video.versions} className="library-video-languages" label="Языки видео"
  renderItem={version=><LanguageChip key={version.language} label={languageCodes[version.language]||version.language} onClick={()=>onOpen(video.id,version.language)}/>}/>;
}
const isNew=publishedAt=>{const age=Date.now()-Date.parse(publishedAt);return age>=0&&age<14*86400000;};
const languages = [...new Set(videos.flatMap(video => video.versions.map(version => version.language)))];

function VideoPlayer({ Shared, db, route, video, preferredLanguage, previous, next, onOpen, onClose, gumloop }) {
  const [language, setLanguage] = useState(video.versions.some(version => version.language === preferredLanguage)
    ? preferredLanguage : video.versions[0].language);
  const [descriptionExpanded,setDescriptionExpanded]=useState(false);
  const [failed, setFailed] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [notice, setNotice] = useState('');
  const version = video.versions.find(item => item.language === language);

  async function share() {
    const url = new URL(location.pathname, location.origin);
    url.search = new URLSearchParams({ tab: 'cabinet', page: route, intent: 'video:' + video.id });
    setNotice('');
    setShareUrl('');
    try {
      if (await shareLink({title:video.title,url:url.href}) === 'copied') setNotice('Ссылка скопирована');
    } catch {
      setShareUrl(url.href);
    }
  }

  const providerUrl=version.providerUrl;
  const provider=providerUrl?.includes('rutube.ru')?'Rutube':'YouTube';
  async function copyProvider(){
    try { await navigator.clipboard.writeText(providerUrl); setNotice('Ссылка скопирована'); }
    catch { setShareUrl(providerUrl); }
  }
  const longDescription=video.description.length>220;
  const description=<><p className="library-video-description">{!longDescription||descriptionExpanded?video.description:video.description.slice(0,220)+'…'}</p>
    {longDescription&&<Button {...{Shared,db}} label={descriptionExpanded?'Свернуть':'Показать полностью'} onClick={()=>setDescriptionExpanded(!descriptionExpanded)}/>}</>;
  return <MaterialCard className="library-video-player" contentClassName="library-video-player-content"
    before={<div className="library-video-player-nav">
      <BackButton {...{Shared,db}} label="К списку видео" onClick={onClose}/>
      <ReferralLinkActions>
        {providerUrl&&<CopyButton {...{Shared,db}} tone="Ghost" label={`Копировать ссылку на ${provider}`} onClick={copyProvider}/>}
        <Button {...{Shared,db}} tone="Ghost" label="Поделиться видео" size="40" icon={shareIcon} onClick={share}/>
      </ReferralLinkActions>
    </div>}
    after={<nav aria-label="Видео из списка" className="library-video-neighbors">
     {[[previous,'Предыдущее видео'],[next,'Следующее видео']].map(([neighbor,label])=>neighbor&&<button key={neighbor.id} onClick={()=>onOpen(neighbor.id)} type="button"><img src={neighbor.poster} alt=""/><span><small>{label}</small><strong>{neighbor.title}</strong></span></button>)}
    </nav>}>
    <div className="library-video-player-title">
      <h2>{video.title}</h2>
      <p>{video.category} · {video.duration}{video.versions.length===1&&' · '+language}</p>
    </div>
    {gumloop && description}
    <div className="library-video-media">
      {failed ? <div className="library-video-error" role="alert">
        <p>Не удалось загрузить видео</p>
        <Button {...{ Shared, db }} label="Повторить" onClick={() => setFailed(false)} />
      </div> : <video key={version.src} controls playsInline preload="metadata" src={version.src}
        poster={video.poster} aria-label={video.title} onError={() => setFailed(true)} />}
    </div>
    {video.versions.length>1&&<div className="profile library-video-options">
      <ProfileSelect {...{ Shared, db }} surface="page" label="Язык видео" value={language}
        items={video.versions.map(item => item.language)} searchable={false}
        onChange={value => { setLanguage(value); setFailed(false); }} />
    </div>}
    {notice && <p role="status">{notice}</p>}
    {shareUrl && <label className="library-video-share">Ссылка на видео
      <input type="url" value={shareUrl} readOnly onFocus={event => event.target.select()} />
    </label>}
    {!gumloop && description}
  </MaterialCard>;
}

export default function VideoLibrary({ Shared, db, intent = '', navigate, cardsOnly = false, libraryRoute }) {
  const route = libraryRoute || (new URLSearchParams(location.search).get('page') === 'learning-library' ? 'learning-library' : 'materials');
  const gumloop = document.documentElement.hasAttribute('data-gumloop-trial');
  const [preferred,setPreferred]=useState('');
  const [category, setCategory] = useState('Все');
  const [query, setQuery] = useState('');
  const [language, setLanguage] = useState(allLanguages);
  const needle = query.trim().toLocaleLowerCase('ru');
  const filtered = videos.filter(video =>
    (category === 'Все' || video.type === category) &&
    (language === allLanguages || video.versions.some(version => version.language === language)) &&
    `${video.title} ${video.description} ${video.category}`.toLocaleLowerCase('ru').includes(needle)
  );
  const activeId = intent.startsWith('video:') ? intent.slice(6) : '';
  const active = videos.find(video => video.id === activeId);
  const queue = filtered.some(video => video.id === activeId) ? filtered : [];
  const index = queue.indexOf(active);
  const open = (id,choice='') => {setPreferred(choice);navigate(route,'video:'+id);};
  const close = () => navigate(route);
  const reset = () => { setCategory('Все'); setQuery(''); setLanguage(allLanguages); };

  if (active) return <VideoPlayer key={active.id} {...{ Shared, db, route, gumloop }} video={active} preferredLanguage={preferred||language}
    previous={queue[index - 1]} next={queue[index + 1]} onOpen={open} onClose={close} />;
  if (activeId) return <EmptyState className="library-video-empty" role="status" illustration="search" title="Видео не найдено">
    <Button {...{Shared,db}} label="К списку видео" onClick={close}/>
  </EmptyState>;

  return <div className="library-video">
    {!cardsOnly && <CatalogToolbar {...{ Shared, db, query }} items={tabs} value={category} onChange={setCategory}
      label="Категории видео" idPrefix="library-video-tab-" panelId="library-video-results"
      searchLabel="Найти видео" onQueryChange={setQuery}
      actions={<Shared.Select embedded compact fitMenu surface="page" searchable={false}
        group={db.components.find(component=>component.name==='Auth / Select')}
        label="Язык видео" value={language} items={[allLanguages, ...languages]} onChange={setLanguage}/>}
    />}
    <div id="library-video-results" role={cardsOnly ? undefined : "tabpanel"} aria-labelledby={cardsOnly ? undefined : 'library-video-tab-' + category}>
      {filtered.length ? <div className="library-video-grid">
        {filtered.map(video => {
          const title = <strong className="media-catalog-title">{video.title}</strong>;
          return <article className="library-video-item media-catalog-card" key={video.id}><button className="library-video-card" type="button" onClick={() => open(video.id)}>
          <span className="library-video-cover">
            <img src={video.poster} alt="" loading="lazy" />
            <CatalogPlayMark Shared={Shared}/>
            <span className="library-video-duration">{video.duration}</span>
          </span>
          <span className="library-video-copy media-catalog-copy">
            {title}
            <span className="library-video-category"><Shared.Status label={video.category}/> {isNew(video.publishedAt)&&<Shared.Status tone="Info" label="Новое"/>}</span>
            <span className="media-catalog-description">{video.description}</span>
          </span>
        </button><VideoLanguages video={video} onOpen={open}/></article>;
        })}
      </div> : <EmptyState className="library-video-empty" role="status" illustration="search" title={needle || language !== allLanguages ? 'Видео не найдены' : 'В этой категории пока нет видео'}>
        <Button {...{ Shared, db }} label="Сбросить поиск и фильтры" onClick={reset} />
      </EmptyState>}
    </div>
  </div>;
}
