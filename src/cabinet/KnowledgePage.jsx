import React, {useState} from 'react';
import CatalogToolbar from '../CatalogToolbar.jsx';
import {products, AssetImage} from '../Storefront.jsx';
import {productDescriptions} from '../storeProductDescriptions.js';
import Button from './components/CabinetButton.jsx';
import Dialog from './components/CabinetDialog.jsx';
import EmptyIllustration from './components/EmptyIllustration.jsx';
import ProductArt from './components/ProductArt.jsx';
import './knowledge-page.css';

const topics = ['Все', 'Кабинет', 'Продукты'];
const tabs = topics.map(value => ({value, label:value}));
const guides = [
  {id:'order', title:'Где посмотреть состав заказа и чек', lead:'История покупок', body:'Откройте заказ в «Моих покупках». В карточке указаны товары, количество, стоимость, баллы и способ оплаты. Если для заказа доступен чек, его можно скачать в верхней части карточки.', action:'Открыть мои покупки', page:'orders'},
  {id:'team', title:'Как узнать, какая нога требует усиления', lead:'Бинарное дерево', body:'Откройте свою ячейку в бинарном дереве. В карточках левой и правой ноги видны объём в BV и количество участников. Метка «Текущая» показывает, куда попадут новые приглашённые. В карточке другой ноги можно изменить сторону для новых приглашений.', action:'Открыть дерево', page:'genealogy'},
  {id:'balance-guide', title:'Где проверить поступления и доступный баланс', lead:'Финансы', body:'В «Финансах» доступная к выводу сумма показана отдельно от ожидаемых поступлений. Чтобы уточнить происхождение суммы, откройте историю операций и выберите нужную запись.', action:'Открыть финансы', page:'finances'},
  {id:'service', title:'Как найти сервисный центр', lead:'Обслуживание приборов', body:'В списке точек с сервисом выберите страну и город. Откройте карточку подходящей точки, чтобы посмотреть адрес, время работы и маршрут.', action:'Найти сервисный центр', page:'locations', intent:'service'},
].map(item => ({...item, topic:'Кабинет'}));
const articles = [...guides, ...products.filter(product => productDescriptions[product.id]).map(product => ({
  ...productDescriptions[product.id], id:product.id, title:product.name, image:product.image, topic:'Продукты',
}))];

export default function KnowledgePage({Shared, db, intent, navigate}) {
  const [topic,setTopic] = useState('Все');
  const [query,setQuery] = useState('');
  const term = query.trim().toLocaleLowerCase('ru');
  const matches = articles.filter(a => (topic==='Все'||topic===a.topic) && [a.title,a.lead,a.body].join(' ').toLocaleLowerCase('ru').includes(term));
  const article = articles.find(a => intent==='article:'+a.id);
  const open = a => navigate('knowledge','article:'+a.id);
  const index = matches.indexOf(article);
  return <div className="profile knowledge-page">
    <CatalogToolbar {...{Shared,db}} items={tabs} value={topic} onChange={setTopic} label="Темы базы знаний" idPrefix="kb-tab-" panelId="kb-results" query={query} onQueryChange={setQuery} searchLabel="Найти статью"/>
    <section id="kb-results" role="tabpanel" aria-labelledby={'kb-tab-'+topic}>
      {topics.slice(1).map(group => {
        const rows = matches.filter(a => a.topic===group);
        return rows.length>0 && <section key={group} className="profile-card kb-group ds-divided-list"><h2>{group}</h2>
          {rows.map(a => <button key={a.id} className="kb-row ds-hover-row" onClick={()=>open(a)}>
            {a.topic === 'Продукты' && <ProductArt productId={a.id}/>}
            <span className="kb-copy"><span>{a.title}</span><small>{a.lead}</small></span><Shared.Icon name="alt-arrow-right"/>
          </button>)}
        </section>;
      })}
      {!matches.length && <div className="cab-placeholder"><EmptyIllustration kind="search"/><h2>Статьи не найдены</h2><Button {...{Shared,db}} label="Сбросить поиск" onClick={()=>{setTopic('Все');setQuery('');}}/></div>}
    </section>
    <Button {...{Shared,db}} label="Обратиться в поддержку" onClick={()=>navigate('support')}/>
    {article && <Dialog drawer {...{Shared,db}} title={article.title} subtitle={<small>{article.topic}</small>} onClose={()=>navigate('knowledge')} scrollResetKey={article.id}
      navigation={index<0 ? undefined : {label:'Другие статьи',previous:{label:'Предыдущая статья',disabled:index===0,onClick:()=>open(matches[index-1])},next:{label:'Следующая статья',disabled:index===matches.length-1,onClick:()=>open(matches[index+1])}}}
      footer={<Button {...{Shared,db}} label={article.action||'Обратиться в поддержку'} onClick={()=>navigate(article.page||'support',article.intent||'')}/>}>
      <article className="kb-article">{article.image && <AssetImage asset={article.image} alt={article.title}/>}<h3>{article.lead}</h3><p>{article.body}</p></article>
    </Dialog>}
  </div>;
}
