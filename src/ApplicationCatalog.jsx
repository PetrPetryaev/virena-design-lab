import CabinetErrorState from './cabinet/components/CabinetErrorState.jsx';
import EmptyIllustration from './cabinet/components/EmptyIllustration.jsx';
import {FileUpload,MultilineField} from './cabinet/components/FormControls.jsx';
import React,{useState,useEffect,useRef} from 'react';
import ExpandingSearch from './ExpandingSearch.jsx';
import CatalogToolbar from './CatalogToolbar.jsx';
import ToolbarFilters from './ToolbarFilters.jsx';
import ParticipantDetails from './cabinet/components/ParticipantDetails.jsx';
import {genealogyCells} from './cabinet/components/genealogyData.js';
import CabinetDialog from './cabinet/components/CabinetDialog.jsx';
import Button from './cabinet/components/CabinetButton.jsx';
import ProfileMenu from './cabinet/components/ProfileMenu.jsx';
import FinanceInfo from './cabinet/components/FinanceInfo.jsx';
import ActionDropdown from './ds/ActionDropdown.jsx';
import {ProductCard,products} from './Storefront.jsx';
import './live-catalog.css';
import {QuantityControl} from './cabinet/components/Cart.jsx';
export const applicationFamilies=['Virena / Empty state','Virena / Error state','Virena / Multiline field','Virena / File upload','Virena / Quantity control','Virena / Secondary action','Virena / Search','Virena / Toolbar','Virena / Filters','Virena / Dialog','Virena / Drawer','Virena / Product card','Virena / Product mini card','Virena / Profile menu','Virena / Action dropdown','Virena / Tooltip','Virena / Cabinet shell'];
export default function ApplicationCatalog({name,Shared,db,embedded=false}){
 const [quantity,setQuantity]=useState(1);
 const [query,setQuery]=useState(''),[tab,setTab]=useState('all'),[filtered,setFiltered]=useState(false),[open,setOpen]=useState(false),[notice,setNotice]=useState('');
 const [files,setFiles]=useState([]);
 const [dropdownPeriod,setDropdownPeriod]=useState('За всё время');
 const [profileOpen,setProfileOpen]=useState(false),[profilePage,setProfilePage]=useState('profile');const profileRoot=useRef(null);
 useEffect(()=>{if(!profileOpen)return;const close=e=>{if(!profileRoot.current?.contains(e.target))setProfileOpen(false);};document.addEventListener('pointerdown',close);return()=>document.removeEventListener('pointerdown',close);},[profileOpen]);
 const profileAction=label=>{setNotice(label);setProfileOpen(false);};
 const filter=<ToolbarFilters Shared={Shared} db={db} count={filtered?1:0} value={filtered} onApply={setFiltered}>{(draft,setDraft)=><label className="participants-check"><Shared.Toggle group={db.components.find(c=>c.name==='Boris / Checkbox')} value={draft} onChange={setDraft} ariaLabel="Только активные"/><span>Только активные</span></label>}</ToolbarFilters>;
 const items=[{value:'all',label:'Все участники'},{value:'personal',label:'Лично приглашённые'}];
 const cabinetHref='?tab=cabinet&page=overview';
 const isShell=name==='Virena / Cabinet shell';
 const secondaryAction=<div className="application-secondary-actions"><section><h2>На фоне страницы</h2><Button {...{Shared,db}} label="Вторичное действие" tone="Soft" onClick={()=>setNotice('Нажата кнопка на фоне страницы')}/></section><section data-surface="white"><h2>На белой карточке</h2><Button {...{Shared,db}} label="Вторичное действие" tone="Soft" onClick={()=>setNotice('Нажата кнопка на белой карточке')}/></section></div>;
 const examples={
  'Virena / Empty state':<section className="cab-placeholder" role="status"><EmptyIllustration kind="locations"/><h2>Шоу-румы скоро появятся</h2></section>,
  'Virena / Error state':<CabinetErrorState {...{Shared,db}} illustration="locations" title="Не удалось загрузить точки" onRetry={()=>setNotice('Повторная загрузка запрошена')}/>,
  'Virena / Multiline field':<MultilineField label="Ваш вопрос" value={query} onChange={setQuery} placeholder="Опишите, что произошло" required/>,
  'Virena / File upload':<FileUpload {...{Shared,db,files}} onAdd={list=>{const added=Array.from(list);setFiles(current=>[...current,...added]);}} onRemove={index=>setFiles(current=>current.filter((_,i)=>i!==index))} groupLabel="Вложения" dropLabel="Перетащите файлы сюда" buttonLabel="Выбрать файлы" inputLabel="Файлы для вложения" description="Добавьте документы или изображения." describeRemove/>
 };
 const content=examples[name]??(name==='Virena / Quantity control'?<QuantityControl Shared={Shared} db={db} value={quantity} onChange={setQuantity} label="Количество товаров"/>:name==='Virena / Secondary action'?secondaryAction:isShell?<div className="application-shell-preview"><a href={cabinetHref} target="_blank" rel="noreferrer">Открыть кабинет</a><iframe src={cabinetHref} title="Шапка и навигация реального кабинета" loading="lazy"/><small>Шапка и навигация работают в отдельном превью кабинета.</small></div>:name==='Virena / Search'?<ExpandingSearch {...{Shared,db}} value={query} onChange={setQuery} label="Найти участника"/>:name==='Virena / Filters'?filter:name==='Virena / Toolbar'?<CatalogToolbar {...{Shared,db,items}} value={tab} onChange={setTab} label="Участники" idPrefix="gallery-member-" query={query} onQueryChange={setQuery} searchLabel="Найти участника" expandSearch actions={filter} chips={filtered?[{label:'Только активные',clear:()=>setFiltered(false)}]:[]} resetActive={!!query||filtered} onReset={()=>{setQuery('');setFiltered(false);}}/>:['Virena / Product card','Virena / Product mini card'].includes(name)?<div className={name==='Virena / Product mini card'?'store store-related profile':'store'}><div className={name==='Virena / Product mini card'?'store-related-grid':'application-product-grid'}>{products.filter(p=>['expert','balance','bio-life'].includes(p.id)).map(product=><ProductCard compact={name==='Virena / Product mini card'} key={product.id} product={product} Shared={Shared} db={db} href={'?tab=cabinet&page=shop&product='+product.id} onClick={e=>{e?.preventDefault();setNotice('Выбран продукт: '+product.name);}}/>)}</div></div>:name==='Virena / Profile menu'?<div className="application-profile-preview" ref={profileRoot}><Button {...{Shared,db}} label={profileOpen?'Закрыть меню аккаунта':'Открыть меню аккаунта'} onClick={()=>setProfileOpen(v=>!v)} pressed={profileOpen}/><ProfileMenu open={profileOpen} Shared={Shared} page={profilePage} navigate={page=>{setProfilePage(page);profileAction('Выбран раздел: '+page);}} onClose={()=>setProfileOpen(false)} onLogout={()=>profileAction('Выход')} onTheme={()=>profileAction('Смена темы')} onServices={()=>profileAction('Сервисы')}/></div>:name==='Virena / Tooltip'?<FinanceInfo {...{Shared,db}} label="Информация о баллах" text="Баллы за оплаченные товары с учётом возвратов."/>:name==='Virena / Action dropdown'?<div className="application-dropdown-variants">{[undefined,dropdownPeriod].map(triggerLabel=><ActionDropdown key={triggerLabel||'icon'} {...{Shared,db,triggerLabel}} triggerTone="White" label={triggerLabel?'Выбрать период':'Действия'} items={['За всё время','Текущий год','Прошлый год'].map(value=>({label:value,onClick:()=>{setDropdownPeriod(value);setNotice('Выбран период: '+value);}}))}/>)}</div>:name==='Virena / Drawer'?<>
  <Button {...{Shared,db}} label="Открыть боковую панель" onClick={()=>setOpen(true)}/>
  {open&&<ParticipantDetails {...{Shared,db}} cell={genealogyCells[1]} onClose={()=>setOpen(false)} onNavigate={path=>setNotice('Выбрана ячейка '+(path||'владельца'))}/>}
 </>:<><Button {...{Shared,db}} label="Открыть окно" onClick={()=>setOpen(true)}/>{open&&<CabinetDialog {...{Shared,db}} title="Диалог" onClose={()=>setOpen(false)} footer={<Button {...{Shared,db}} label="Готово" tone="Primary" onClick={()=>setOpen(false)}/>}><p>Общий контейнер кабинета. Закройте кнопкой, клавишей Escape или нажатием за пределами окна.</p></CabinetDialog>}</>);
 return <>{!embedded&&<h1>{name}</h1>}<div className="preview application-catalog profile genealogy"><div className="application-catalog-stage">{content}</div><p className="preview-status" role="status">{notice||(query&&name!=='Virena / Multiline field'?'Поиск: '+query:'Компонент приложения')}</p></div></>;
}
