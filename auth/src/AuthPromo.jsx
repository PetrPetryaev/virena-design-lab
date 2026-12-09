import React, {useState} from 'react';
import nextIcon from '../../src/assets/navigation/alt-arrow-right-linear.svg';
import './auth-promo.css';
import {authHref} from './auth-routes.js';

/** slides: up to seven {title, description?, image?, href?}; pass [] for the branded fallback. */
export default function AuthPromo({image, logo, onHome, locale = 'ru', slides}) {
 const [selected, setSelected] = useState(0);
 const en = locale === 'en';
 const defaults = en ? [{title:'Create an account', href:authHref('/register')}, {title:'Sign in to your account', href:authHref('/login')}, {title:'Recover access', href:authHref('/forgot-password')}] : [{title:'Создайте аккаунт', href:authHref('/register')}, {title:'Войдите в аккаунт', href:authHref('/login')}, {title:'Восстановите доступ', href:authHref('/forgot-password')}];
 const emptyPreview = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('scenario') === 'promo-empty';
 const items = (emptyPreview ? [] : slides ?? defaults).filter(slide => slide?.title).slice(0, 7);
 const index = Math.min(selected, Math.max(items.length - 1, 0));
 const slide = items[index];
 const background = slide?.image || image;
 return <aside className="auth-promo auth-promo-carousel" aria-label={en ? 'Virena information' : 'Информация Virena'} style={background ? {backgroundImage: `linear-gradient(0deg,rgba(0,0,0,.72),rgba(0,0,0,.08) 75%),url(${JSON.stringify(background)})`} : undefined}>
  <a className="auth-home" href={authHref('/login')} aria-label={en ? 'Virena – home' : 'Virena – на главную'} onClick={onHome}><img src={logo} alt="" /></a>
  {slide ? <div className="auth-promo-copy" aria-live="polite" aria-atomic="true"><h2>{slide.title}</h2>{slide.description && <p>{slide.description}</p>}{slide.href && <a className="auth-promo-more" href={slide.href}>{en ? 'Learn more' : 'Подробнее'} <img src={nextIcon} width="24" height="24" alt=""/></a>}</div> : <p>{en ? 'Vibration. Resonance. Energy.' : 'Вибрация. Резонанс. Энергия.'}</p>}
  {items.length > 1 && <div className="auth-promo-indicators" role="group" aria-label={en ? 'Choose a slide' : 'Выберите слайд'}>{items.map((item, i) => <button key={i} type="button" aria-label={en ? `Slide ${i + 1} of ${items.length}` : `Слайд ${i + 1} из ${items.length}`} aria-current={i === index ? 'true' : undefined} onClick={() => setSelected(i)} />)}</div>}
 </aside>;
}
