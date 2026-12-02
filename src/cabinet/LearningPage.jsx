import {videos} from './videoData.js';
import React,{useEffect,useState} from 'react';
import {SuccessMark} from '../AuthPrimitives.jsx';
import {FilterChoiceHeading} from '../ds/FilterChoiceGroup.jsx';
import Button from './components/CabinetButton.jsx';
import EmptyIllustration from './components/EmptyIllustration.jsx';
import snowflakeIcon from '../assets/navigation/snowflake-linear.svg';
import './learning-page.css';

const lessons=videos.filter(video=>['business-center','profile','invitations'].includes(video.id));
const questions=[
 {title:'Где можно изменить личные данные?',options:['В профиле','В разделе «Финансы»','В каталоге'],answer:0},
 {title:'Где посмотреть статусы приглашённых?',options:['В разделе «Приглашения»','В корзине','В настройках темы'],answer:0},
];
export default function LearningPage({Shared,db,member='partner',navigate,session,setSession,intent=''}){
 const lessonIndex=lessons.findIndex(lesson=>intent==='lesson:'+lesson.id);
 const [screen,setScreen]=useState(()=>intent==='test'?'test':lessonIndex>=0?'lesson':'list'),[index,setIndex]=useState(()=>Math.max(0,lessonIndex)),[localSession,setLocalSession]=useState({complete:[],passed:false}),[answers,setAnswers]=useState({}),[checked,setChecked]=useState(false);
 const {complete,passed}=session||localSession;
 const updateSession=setSession||setLocalSession;
 const [mediaError,setMediaError]=useState(false);
 const [outlineOpen,setOutlineOpen]=useState(()=>!matchMedia('(max-width: 700px)').matches);
 useEffect(()=>{
  const mobile=matchMedia('(max-width: 700px)');
  const resize=()=>setOutlineOpen(!mobile.matches);
  mobile.addEventListener('change',resize);
  return ()=>mobile.removeEventListener('change',resize);
 },[]);
 const closeMobileOutline=()=>{if(matchMedia('(max-width: 700px)').matches)setOutlineOpen(false);};
 const total=lessons.length+1;
 const done=complete.length+Number(passed);
 const blocked=member==='deactivated',frozen=member==='frozen';
 const openLesson=i=>{closeMobileOutline();setIndex(i);setMediaError(false);setScreen('lesson');};
 const next=()=>{updateSession(value=>({...value,complete:value.complete.includes(index)?value.complete:[...value.complete,index]}));if(index<lessons.length-1)openLesson(index+1);else setScreen('test');};
 const check=()=>{setChecked(true);if(questions.every((question,i)=>answers[i]===question.answer)){updateSession(value=>({...value,passed:true}));setScreen('result');}};
 const completedMark=label=><span role="img" aria-label={label}><i aria-hidden="true" style={{maskImage:`url(${db.assets['27_41275'].url})`}}/></span>;
 const ButtonUI=props=><Button Shared={Shared} db={db} {...props}/>;
 if(blocked)return <section className="learning-empty"><EmptyIllustration kind="learning"/><h2>Обучение недоступно</h2><p>Условия доступа к курсам уточняются.</p><ButtonUI label="Связаться с поддержкой" onClick={()=>navigate('support')}/></section>;
 if(screen==='list')return <section className="learning-page"><div className="learning-intro"><h2>Курсы</h2><p>Материалы для работы в Бизнес-центре</p></div><div className="learning-grid"><article className="learning-card"><div className="learning-cover"><img src={lessons[0].poster} alt=""/></div><div className="learning-card-content"><h3>Знакомство с кабинетом</h3><p>Навигация, профиль и личные приглашения.</p><p className="learning-meta">Русский · {lessons.length} урока · тест</p>{(done>0||!frozen)&&<div className="learning-progress"><progress aria-label="Прогресс курса" max={total} value={done}/><span>{done} из {total}</span></div>}{frozen&&<div className="learning-access-note"><img src={snowflakeIcon} alt=""/><span>Доступно после продления активности</span></div>}{!frozen&&<ButtonUI label={passed?'Посмотреть курс':complete.length?'Продолжить':'Открыть курс'} tone="Primary" onClick={()=>openLesson(lessons.findIndex((_,i)=>!complete.includes(i))>=0?lessons.findIndex((_,i)=>!complete.includes(i)):lessons.length-1)}/>}</div></article></div></section>;
 return <section className="learning-page learning-course">
  <div className="learning-course-nav"><ButtonUI label="Все курсы" size="40" leadingIconContent={<Shared.Icon name="return-to-list"/>} onClick={()=>setScreen('list')}/></div>
  <div className="learning-course-title">
   <span className="learning-eyebrow">Курс · Русский</span>
   <h2>Знакомство с кабинетом</h2>
   <p>Навигация, профиль и личные приглашения.</p>
  </div>
  <div className="learning-course-panel learning-layout">
   <div className="learning-content">{screen==='lesson'?<><span className="learning-eyebrow">Урок {index+1} из {lessons.length}</span><h3>{lessons[index].title}</h3><p>{lessons[index].description}</p>{mediaError?<div className="learning-video-error" role="alert"><p>Не удалось загрузить видео</p><ButtonUI label="Повторить" onClick={()=>setMediaError(false)}/></div>:<video key={index} controls playsInline preload="metadata" src={lessons[index].versions[0].src} aria-label={lessons[index].title} onError={()=>setMediaError(true)}/>}<div className="learning-actions"><ButtonUI label="Предыдущий урок" disabled={index===0} onClick={()=>openLesson(index-1)}/><ButtonUI tone="Primary" label={index===lessons.length-1?'Перейти к проверке':'Следующий урок'} onClick={next}/></div></>:screen==='test'?<><h3>Проверка знаний</h3><p>Выберите один ответ в каждом вопросе.</p>{questions.map((question,i)=><fieldset className="learning-question" key={question.title}><legend>{i+1}. {question.title}</legend>{question.options.map((option,j)=><label className="checkout-option" key={option}><input type="radio" name={'question-'+i} checked={answers[i]===j} onChange={()=>setAnswers(a=>({...a,[i]:j}))}/>{option}</label>)}{checked&&answers[i]!==question.answer&&<p role="alert">Проверьте ответ и попробуйте ещё раз.</p>}</fieldset>)}<div className="learning-actions"><ButtonUI label="К уроку" onClick={()=>openLesson(lessons.length-1)}/><ButtonUI tone="Primary" label="Проверить" disabled={Object.keys(answers).length!==questions.length} onClick={check}/></div></>:<div className="learning-result" role="status"><SuccessMark Shared={Shared}/><h3>Проверка пройдена</h3><p>Вы завершили курс «Знакомство с кабинетом».</p><ButtonUI label="Ко всем курсам" tone="Primary" onClick={()=>setScreen('list')}/></div>}</div>
   <div className="learning-sidebar">
    <FilterChoiceHeading Shared={Shared} label="Содержание курса" open={outlineOpen} panelId="learning-outline" onToggle={()=>setOutlineOpen(!outlineOpen)}/>
    <div className="learning-course-progress" role="progressbar" aria-label="Прогресс курса" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-valuetext={`${done} из ${total} пройдено`}>
     <div aria-hidden="true">{Array.from({length:total},(_,i)=><i key={i} data-done={i<done}/>)}</div>
     <span>{done} из {total} пройдено</span>
    </div>
    <div id="learning-outline" hidden={!outlineOpen}>
     <nav aria-label="Уроки курса">
      {lessons.map((lesson,i)=><button type="button" key={lesson.id} data-complete={complete.includes(i)||undefined} aria-current={screen==='lesson'&&i===index?'step':undefined}
       disabled={i>0&&!complete.includes(i-1)&&!(screen==='lesson'&&i===index)} onClick={()=>openLesson(i)}>
       {complete.includes(i)?completedMark('Урок пройден'):<span>{i+1}</span>}{lesson.title}
      </button>)}
      <button type="button" data-complete={passed||undefined} aria-current={screen!=='lesson'?'step':undefined} disabled={complete.length<lessons.length&&screen==='lesson'}
       onClick={()=>{closeMobileOutline();setScreen(passed?'result':'test');}}>{passed?completedMark('Проверка пройдена'):<span>{total}</span>}Проверка знаний</button>
     </nav>
    </div>
   </div>
  </div>
 </section>;
}
