import {shareIcon, shareLink} from '../ds/linkActions.js';
import React, { useState } from 'react';
import CatalogToolbar from '../CatalogToolbar.jsx';
import ToolbarFilters from '../ToolbarFilters.jsx';
import Button from './components/CabinetButton.jsx';
import EmptyIllustration from './components/EmptyIllustration.jsx';
import { ProfileSelect } from './components/Profile.jsx';
import './video-library.css';

const media = import.meta.glob('../assets/library-video/*.{jpg,mp4}', {
  eager: true,
  query: '?url',
  import: 'default',
});

const categories = ['Все', 'Презентации', 'Обучение', 'Отзывы'];
const tabs = categories.map(value => ({ value, label: value }));
const allLanguages = 'Все языки';
const videos = [
  ['business-center', 337, 'Бизнес-центр', 'Навигация по Бизнес-центру', 'Где найти разделы кабинета, уведомления и настройки профиля.', '0:31'],
  ['profile', 339, 'Бизнес-центр', 'Как изменить личные данные', 'Как открыть форму запроса в профиле и заполнить новые данные.', '0:26'],
  ['invitations', 342, 'Команда', 'Личные приглашения', 'Как проверить статусы приглашённых и кому требуется внимание.', '0:34'],
  ['finances', 343, 'Финансы', 'Баланс и начисления', 'Где увидеть доступный баланс, начисления и ожидаемые поступления.', '0:31'],
].map(([id, source, category, title, description, duration]) => ({
  id, category, title, description, duration,
  type: 'Обучение',
  versions: [{ language: 'Русский', src: media[`../assets/library-video/TES-${source}.mp4`] }],
  poster: media[`../assets/library-video/TES-${source}.jpg`],
}));
const languages = [...new Set(videos.flatMap(video => video.versions.map(version => version.language)))];

function VideoPlayer({ Shared, db, video, preferredLanguage, previous, next, onOpen, onClose }) {
  const [language, setLanguage] = useState(video.versions.some(version => version.language === preferredLanguage)
    ? preferredLanguage : video.versions[0].language);
  const [failed, setFailed] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [notice, setNotice] = useState('');
  const version = video.versions.find(item => item.language === language);

  async function share() {
    const url = new URL(location.pathname, location.origin);
    url.search = new URLSearchParams({ tab: 'cabinet', page: 'materials', intent: 'video:' + video.id });
    setNotice('');
    setShareUrl('');
    try {
      if (await shareLink({title:video.title,url:url.href}) === 'copied') setNotice('Ссылка скопирована');
    } catch {
      setShareUrl(url.href);
    }
  }

  return <article className="library-video-player">
    <div className="library-video-player-nav">
      <Button {...{ Shared, db }} label="К списку видео" size="40" onClick={onClose}
        leadingIconContent={<Shared.Icon name="return-to-list" />} />
      <nav aria-label="Видео из списка" className="drawer-navigation">
        <Button {...{ Shared, db }} icon="Auth / Icon / Back" size="40" label="Предыдущее видео"
          disabled={!previous} onClick={() => onOpen(previous.id)} />
        <span className="drawer-next">
          <Button {...{ Shared, db }} icon="Auth / Icon / Back" size="40" label="Следующее видео"
            disabled={!next} onClick={() => onOpen(next.id)} />
        </span>
      </nav>
    </div>
    <header className="library-video-player-title">
      <h2>{video.title}</h2>
      <p>{video.category} · {video.duration}</p>
    </header>
    <div className="library-video-media">
      {failed ? <div className="library-video-error" role="alert">
        <p>Не удалось загрузить видео</p>
        <Button {...{ Shared, db }} label="Повторить" onClick={() => setFailed(false)} />
      </div> : <video key={version.src} controls playsInline preload="metadata" src={version.src}
        poster={video.poster} aria-label={video.title} onError={() => setFailed(true)} />}
    </div>
    <div className="profile library-video-options">
      <ProfileSelect {...{ Shared, db }} label="Язык видео" value={language}
        items={video.versions.map(item => item.language)} searchable={false}
        onChange={value => { setLanguage(value); setFailed(false); }} />
      <Button {...{ Shared, db }} label="Поделиться" size="40" leadingIconContent={<Shared.Icon name={shareIcon}/>} onClick={share} />
    </div>
    {notice && <p role="status">{notice}</p>}
    {shareUrl && <label className="library-video-share">Ссылка на видео
      <input type="url" value={shareUrl} readOnly onFocus={event => event.target.select()} />
    </label>}
    <p className="library-video-description">{video.description}</p>
  </article>;
}

export default function VideoLibrary({ Shared, db, intent = '', navigate }) {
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
  const open = id => navigate('materials', 'video:' + id);
  const close = () => navigate('materials');
  const clearLanguage = () => setLanguage(allLanguages);

  if (active) return <VideoPlayer key={active.id} {...{ Shared, db }} video={active} preferredLanguage={language}
    previous={queue[index - 1]} next={queue[index + 1]} onOpen={open} onClose={close} />;
  if (activeId) return <div className="library-video-empty">
    <h2>Видео не найдено</h2>
    <Button {...{ Shared, db }} label="К списку видео" onClick={close} />
  </div>;

  return <div className="library-video">
    <CatalogToolbar {...{ Shared, db, query }} items={tabs} value={category} onChange={setCategory}
      label="Категории видео" idPrefix="library-video-tab-" panelId="library-video-results"
      searchLabel="Найти видео" onQueryChange={setQuery}
      chips={language === allLanguages ? [] : [{ key: 'language', label: language, clear: clearLanguage }]}
      onReset={clearLanguage}
      actions={<ToolbarFilters {...{ Shared, db }} label="Фильтры видео" value={language}
        count={language === allLanguages ? 0 : 1} onApply={setLanguage}>
        {(draft, setDraft) => <div className="profile">
          <ProfileSelect {...{ Shared, db }} label="Язык видео" value={draft}
            items={[allLanguages, ...languages]} onChange={setDraft} searchable={false} />
        </div>}
      </ToolbarFilters>}
    />
    <div id="library-video-results" role="tabpanel" aria-labelledby={'library-video-tab-' + category}>
      {filtered.length ? <div className="library-video-grid">
        {filtered.map(video => <button className="cab-action-card library-video-card" type="button" key={video.id}
          onClick={() => open(video.id)}>
          <span className="library-video-cover">
            <img src={video.poster} alt="" loading="lazy" />
            <span className="library-video-play" aria-hidden="true" />
            <span className="library-video-duration">{video.duration}</span>
          </span>
          <span className="library-video-copy">
            <span className="library-video-category">{video.category}</span>
            <strong>{video.title}</strong>
            <span>{video.description}</span>
          </span>
        </button>)}
      </div> : <div className="library-video-empty" role="status">
        <EmptyIllustration kind="search" />
        <h2>{needle ? 'Видео не найдены' : 'В этой категории пока нет видео'}</h2>
        <Button {...{ Shared, db }} label="Сбросить поиск и фильтры"
          onClick={() => { setCategory('Все'); setQuery(''); clearLanguage(); }} />
      </div>}
    </div>
  </div>;
}
