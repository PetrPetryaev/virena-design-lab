import DisclosureChevron from '../ds/DisclosureChevron.jsx';
import React, {useState} from 'react';
import CatalogToolbar from '../CatalogToolbar.jsx';
import {products, AssetImage} from '../Storefront.jsx';
import {productDescriptions} from '../storeProductDescriptions.js';
import Button from './components/CabinetButton.jsx';
import Dialog from './components/CabinetDialog.jsx';
import EmptyState from '../ds/EmptyState.jsx';
import ProductArt from './components/ProductArt.jsx';
import CabinetErrorState from './components/CabinetErrorState.jsx';
import './knowledge-page.css';

const topics = ['Все', 'Кабинет', 'Продукты'];
const tabs = topics.map(value => ({value, label:value}));
const guides = [
  {id:'order', title:'Где посмотреть состав заказа и чек', lead:'История покупок', body:'Откройте заказ в «Моих покупках». В карточке указаны товары, количество, стоимость, баллы и способ оплаты. Если для заказа доступен чек, его можно скачать в верхней части карточки.', action:'Открыть мои покупки', page:'orders'},
  {id:'team', title:'Как узнать, какая нога требует усиления', lead:'Бинарное дерево', body:'Откройте свою ячейку в бинарном дереве. В карточках левой и правой ноги видны баллы и количество участников. Метка «Текущая» показывает, куда попадут новые приглашённые. В карточке другой ноги можно изменить сторону для новых приглашений.', action:'Открыть дерево', page:'genealogy'},
  {id:'balance-guide', title:'Где проверить поступления и доступный баланс', lead:'Финансы', body:'В «Финансах» доступная к выводу сумма показана отдельно от ожидаемых поступлений. Чтобы уточнить происхождение суммы, откройте историю операций и выберите нужную запись.', action:'Открыть финансы', page:'finances'},
  {id:'service', title:'Как найти сервисный центр', lead:'Обслуживание приборов', body:'В списке точек с сервисом выберите страну и город. Откройте карточку подходящей точки, чтобы посмотреть адрес, время работы и маршрут.', action:'Найти сервисный центр', page:'locations', intent:'service'},
].map(item => ({...item, topic:'Кабинет'}));
const articles = [...guides, ...products.filter(product => productDescriptions[product.id]).map(product => ({
  ...productDescriptions[product.id], id:product.id, title:product.name, image:product.image, topic:'Продукты',
}))];

function KnowledgeCard({article, onOpen}) {
  return <button type="button" className="kb-row ds-hover-row" onClick={onOpen}>
    {article.topic === 'Продукты' && <ProductArt productId={article.id}/>}
    <span className="kb-copy"><strong>{article.title}</strong><small>{article.lead}</small></span>
    <DisclosureChevron/>
  </button>;
}

export function KnowledgeCards({navigate}) {
  const examples = [guides[0], articles.find(article=>article.topic==='Продукты')].filter(Boolean);
  return <div className="profile knowledge-page">
    <div className="kb-group">
      {examples.map(article=><KnowledgeCard key={article.id} article={article}
        onOpen={()=>navigate('knowledge','article:'+article.id)}/>)}
    </div>
  </div>;
}

export default function KnowledgePage({Shared, db, intent='', navigate}) {
  const [topic,setTopic] = useState('Все');
  const [query,setQuery] = useState('');
  const gumloop = document.documentElement.hasAttribute('data-gumloop-trial');
  const reset = () => {setTopic('Все');setQuery('');};
  const term = query.trim().toLocaleLowerCase('ru');
  const matches = articles.filter(a => (topic==='Все'||topic===a.topic) && [a.title,a.lead,a.body].join(' ').toLocaleLowerCase('ru').includes(term));
  const article = articles.find(a => intent==='article:'+a.id);
  const open = a => navigate('knowledge','article:'+a.id);
  const index = matches.indexOf(article);
  if(intent.startsWith('article:')&&!article)return <CabinetErrorState {...{Shared,db}} title="Статья не найдена" illustration="search" description="" label="К списку статей" onRetry={()=>navigate('knowledge')}/>;
  return <div className="profile knowledge-page">
    <CatalogToolbar {...{Shared,db}} items={tabs} value={topic} onChange={setTopic} label="Темы базы знаний" idPrefix="kb-tab-" panelId="kb-results" query={query} onQueryChange={setQuery} searchLabel="Найти статью"/>
    <section id="kb-results" role="tabpanel" aria-labelledby={'kb-tab-'+topic}>
      {topics.slice(1).map(group => {
        const rows = matches.filter(a => a.topic===group);
        return rows.length>0 && <section key={group} className="profile-card kb-group ds-divided-list"><h2>{group}</h2>
          {rows.map(a => <KnowledgeCard key={a.id} article={a} onOpen={()=>open(a)}/>)}
        </section>;
      })}
      {!matches.length && <EmptyState className="cab-placeholder" role={gumloop ? 'status' : undefined} illustration="search" title="Статьи не найдены"><Button {...{Shared,db}} label={gumloop && topic !== 'Все' ? 'Сбросить поиск и фильтры' : 'Сбросить поиск'} onClick={reset}/></EmptyState>}
    </section>
    <Button {...{Shared,db}} label="Обратиться в поддержку" onClick={()=>navigate('support')}/>
    {article && <Dialog drawer {...{Shared,db}} className="kb-detail-drawer" title={article.title} subtitle={<small>{article.topic}</small>} onClose={()=>navigate('knowledge')} scrollResetKey={article.id}
      navigation={index<0 ? undefined : {label:'Другие статьи',previous:{label:'Предыдущая статья',disabled:index===0,onClick:()=>open(matches[index-1])},next:{label:'Следующая статья',disabled:index===matches.length-1,onClick:()=>open(matches[index+1])}}}
      footer={<Button {...{Shared,db}} label={article.action||'Обратиться в поддержку'} onClick={()=>navigate(article.page||'support',article.intent||'')}/>}>
      <article className="kb-article">{!gumloop && article.image && <AssetImage asset={article.image} alt={article.title}/>}<h3>{article.lead}</h3><p>{article.body}</p>{gumloop && article.image && <AssetImage asset={article.image} alt={article.title}/>}</article>
    </Dialog>}
  </div>;
}
