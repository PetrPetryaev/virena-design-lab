import React from 'react';
import VideoLibrary from './VideoLibrary.jsx';
import LearningPage from './LearningPage.jsx';
import {CertificatesPage, PrintMaterialsPage, SlidesPage} from './LearningResourcePages.jsx';
import {KnowledgeCards} from './KnowledgePage.jsx';
import {NewsCard} from './components/News.jsx';
import Offers from './components/Offers.jsx';
import './content-cards-page.css';

function CardRow({title, children}) {
  return <section className="content-card-row" aria-label={title}>
    <h2>{title}</h2>
    <div className="content-card-strip" tabIndex={0} role="region" aria-label={title}>{children}</div>
  </section>;
}

export default function ContentCardsPage({Shared, db, member, session, setSession, news, readIds, offerProps, navigate}) {
  const catalog = {Shared, db, navigate, cardsOnly:true};
  const gumloop = document.documentElement.hasAttribute('data-gumloop-trial');
  return <div className="content-cards-page">
    <CardRow title="Видео"><VideoLibrary {...catalog}/></CardRow>
    <CardRow title="Слайды"><SlidesPage {...catalog}/></CardRow>
    <CardRow title="Сертификаты"><CertificatesPage {...catalog}/></CardRow>
    <CardRow title="Печатные материалы"><PrintMaterialsPage {...catalog}/></CardRow>
    <CardRow title="Категории печатных материалов"><PrintMaterialsPage {...catalog} showCategories/></CardRow>
    <CardRow title="Курсы"><LearningPage {...catalog} {...{member,session,setSession}}/></CardRow>
    <CardRow title="Статьи базы знаний"><KnowledgeCards navigate={navigate}/></CardRow>
    {news.length>0&&<CardRow title="Новости"><div className="news"><div className="news-grid">
      {news.slice(0,3).map(item=><NewsCard key={item.id} {...{item,gumloop}} query="" read={readIds.includes(item.id)}
        variant="tile" onOpen={id=>navigate('news','article:'+id)}/>)}
    </div></div></CardRow>}
    <CardRow title="Акции"><Offers {...catalog} {...offerProps}/></CardRow>
  </div>;
}
