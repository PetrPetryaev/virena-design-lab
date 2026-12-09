import React from 'react';
import TriangleBanner from './components/TriangleBanner.jsx';
import Button from './components/CabinetButton.jsx';
import pathArt from '../assets/learning-path-banner.webp';
import {ProfileCardHeader} from '../ds/ProfileCard.jsx';
import './learning-program-page.css';
import VideoLibrary from './VideoLibrary.jsx';
import {SlidesPage, PrintMaterialsPage} from './LearningResourcePages.jsx';

export default function LearningProgramPage({page, navigate, Shared, db}) {
  const catalog = {Shared, db, navigate, cardsOnly:true};
  if (page === 'speaker-school') return <div className="learning-program-page">
    <section>
      <ProfileCardHeader title="Презентации для выступлений" description="Программа школы пока не опубликована. Для подготовки к встрече доступны слайды о компании и команде."/>
      <SlidesPage {...catalog}/>
    </section>
    <section>
      <ProfileCardHeader title="Печатные материалы"/>
      <PrintMaterialsPage {...catalog}/>
    </section>
  </div>;

  return <div className="learning-program-page">
    <TriangleBanner art={pathArt}>
      <div><h2>Знакомство с кабинетом</h2><p>Три коротких урока о навигации, профиле и личных приглашениях.</p></div>
      <Button {...{Shared,db}} label="Открыть курс" tone="Primary" onClick={()=>navigate('learning','course:intro')}/>
    </TriangleBanner>
    <section>
      <ProfileCardHeader title="Видео для начала работы" description="Программа «Путь Virena» пока не опубликована. В библиотеке можно посмотреть отдельные уроки."/>
      <VideoLibrary {...catalog} libraryRoute="learning-library"/>
    </section>
  </div>;
}
