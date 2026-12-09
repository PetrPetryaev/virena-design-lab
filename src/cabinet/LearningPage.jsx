import {CabinetControlSize} from '../ds/CabinetControlSize.js';
import BackButton from '../ds/BackButton.jsx';
import CatalogSwitch from '../ds/CatalogSwitch.jsx';
import ProgressMeter from '../ds/ProgressMeter.jsx';
import './media-catalog.css';
import Checkbox from '../ds/Checkbox.jsx';
import {videos} from './videoData.js';
import React,{useEffect,useRef,useState} from 'react';
import {SuccessMark} from '../AuthPrimitives.jsx';
import {FilterChoiceHeading} from '../ds/FilterChoiceGroup.jsx';
import CatalogToolbar from '../CatalogToolbar.jsx';
import ToolbarFilters from '../ToolbarFilters.jsx';
import Button from './components/CabinetButton.jsx';
import CabinetDialog from './components/CabinetDialog.jsx';
import EmptyState from '../ds/EmptyState.jsx';
import {currentPackage} from './components/memberStates.js';
import {profileName} from './components/profileData.js';
import {useProfileSession} from './components/profileSession.js';
import {directoryCells} from './components/memberDirectory.js';
import {downloadCourseCertificate,downloadLessonFile} from './LearningResourcePages.jsx';
import {ProfileSelect} from './components/Profile.jsx';
import './learning-page.css';

const lessons=videos.filter(video=>['business-center','profile','invitations'].includes(video.id));
const courses=[
 {id:'intro',title:'Знакомство с кабинетом',description:'Как найти настройки профиля и проверить личные приглашения.',lessons,languages:['Русский']},
 {id:'profile',title:'Профиль партнёра',description:videos[1].description,lessons:[videos[1]],languages:['Русский'],progress:1},
 {id:'money',title:'Баланс и начисления',description:videos[3].description,lessons:[videos[3]],languages:['Русский'],finished:true},
 {id:'rank',title:'Работа со структурой',description:'Как найти в команде тех, кто ждёт оплаты или продления активности.',lessons:[videos[2]],languages:['Русский'],rank:3,pack:'ВИП'},
 {id:'new',title:'Личные приглашения',description:videos[2].description,lessons:[videos[2]],languages:['Русский'],fresh:true},
 {id:'member',title:'Управление Бизнес-центром',description:'Как обновить профиль, проверить приглашения и найти начисления.',lessons:[...lessons,videos[3]],languages:['Русский'],price:40,trial:1,prize:true},
 {id:'purchased',title:'Профиль и команда',description:'Как изменить личные данные и проверить статусы приглашённых.',lessons:lessons.slice(1),languages:['Русский'],price:40,bought:true,pack:'ВИП'},
];
const quiz={
 'business-center':{title:'Что можно найти в Бизнес-центре?',options:['Настройки профиля','Уведомления','Расписание городского транспорта'],answer:[0,1]},
 profile:{title:'Где можно изменить личные данные?',options:['В профиле','В разделе «Финансы»','В каталоге'],answer:[0]},
 invitations:{title:'Где посмотреть статусы приглашённых?',options:['В разделе «Приглашения»','В корзине','В настройках темы'],answer:[0]},
 finances:{title:'В каком разделе видны начисления?',options:['Финансы','Обучение','Профиль'],answer:[0]},
};
const defaultFilters={language:'Все',rank:'Все',progress:'Все',price:'Все',available:false};
const steps=['Не начат','В процессе','Пройден','Закрыт','Новый','Платный','Куплен'];
const filterFields=[['language','Язык',['Все','Русский']],['rank','Ранг',['Все','Без требований','Требуется ранг']],['progress','Прохождение',['Все',...steps]],['price','Цена',['Все','Бесплатные','Платные']]];
function initial(course,store){
 if(course.id==='intro')return store;
 const saved=store.courses?.[course.id];
 if(saved)return {...saved,complete:saved.complete??[]};
 const completedLessons=course.finished?course.lessons.length:course.progress??0;
 return {complete:course.lessons.slice(0,completedLessons).map((_,index)=>index),passed:Boolean(course.finished)};
}
function resumePoint(course,store){
 const {complete,passed}=initial(course,store);
 const next=course.lessons.findIndex((_,i)=>!complete.includes(i));
 if(course.price&&!course.bought)return {screen:'lesson',index:0};
 return {screen:next<0&&!passed?'test':'lesson',index:Math.max(0,next)};
}
const correctChoice=(question,choice=[])=>choice.length===question.answer.length&&question.answer.every(index=>choice.includes(index));
const countLabel=(count,forms)=>`${count} ${count%10===1&&count%100!==11?forms[0]:[2,3,4].includes(count%10)&&![12,13,14].includes(count%100)?forms[1]:forms[2]}`;
const completionDate=()=>new Intl.DateTimeFormat('ru-RU',{year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const learnerRows=directoryCells.filter(c=>c.path===''||c.personal).slice(0,5);

function FilterForm({Shared,db,value,onChange}){
 return <div className="profile learning-filters">{filterFields.map(([key,label,items])=><ProfileSelect key={key} {...{Shared,db,label,items}} value={value[key]} onChange={selection=>onChange({...value,[key]:selection})} searchable={false}/>)}

 </div>;
}
function Quiz({questions,onPass,passedAt,Shared,db}){
 const [answers,setAnswers]=useState({}),[checked,setChecked]=useState(false);
 const pick=(i,j,multi)=>{setChecked(false);setAnswers(old=>({...old,[i]:multi?(old[i]||[]).includes(j)?old[i].filter(value=>value!==j):[...(old[i]||[]),j]:[j]}));};
 const check=()=>{setChecked(true);if(questions.every((question,i)=>correctChoice(question,answers[i])))onPass();};
 if(passedAt)return <div className="learning-test-result" role="status"><strong>Тест пройден</strong>{passedAt!=='—'&&<span>{passedAt}</span>}</div>;
 return <>
  <p>Для прохождения ответьте верно на все вопросы</p>
  {questions.map((question,i)=><fieldset className="learning-question" key={question.title}><legend>{i+1}. {question.title}</legend>
   {question.answer.length>1&&<small>Выберите все правильные ответы</small>}
   {question.options.map((option,j)=>{
    const multiple=question.answer.length>1;
    const Choice=multiple?Checkbox:'input';
    return <label className="checkout-option" key={option}><Choice type={multiple?undefined:'radio'} name={'question-'+i} checked={(answers[i]||[]).includes(j)} onChange={()=>pick(i,j,multiple)}/>{option}</label>;
   })}
   {checked&&!correctChoice(question,answers[i])&&<p role="alert">Проверьте ответ</p>}
  </fieldset>)}
  {checked?<Button {...{Shared,db}} label="Попробовать ещё раз" onClick={()=>{setAnswers({});setChecked(false);}}/>:<Button {...{Shared,db}} tone="Primary" label="Проверить" disabled={!questions.every((_,i)=>answers[i]?.length)} onClick={check}/>}
 </>;
}

function Team({Shared,db,course,onClose}){
 const states=['Пройден','В процессе','Не начат','Нет доступа'];
 return <CabinetDialog drawer {...{Shared,db,onClose}} className="learning-team-drawer" title="Результаты команды">
  <table className="learning-team"><thead><tr>{['Партнёр','Прогресс','Статус','Где остановился','Активность','Связь'].map(name=><th key={name}>{name}</th>)}</tr></thead><tbody>
   {learnerRows.map((person,i)=>{
    const state=states[i%states.length],progress=[100,60,0,0][i%states.length],status=['Ваша ячейка','','Оформляется наследство','Неактивна','Заблокирован'][i];
    const message=encodeURIComponent(`Здравствуйте! Нужна ли помощь с курсом «${course.title}»?`);
    return <tr key={person.login}>
     <th scope="row">{person.name||person.login}{status&&<small>{status}</small>}</th><td data-label="Прогресс">{progress}%</td>
     <td data-label="Статус">{state}</td><td data-label="Где остановился">{i===1?course.lessons[0].title:'—'}</td>
     <td data-label="Активность">{person.loginDays>1?`Нет активности ${person.loginDays} дн.`:'—'}</td>
     <td data-label="Связь">{person.email&&i!==0?<Button {...{Shared,db}} size="40" tone="Soft" label="Написать" ariaLabel={`Написать · ${person.name||person.login}`} href={`mailto:${person.email}?body=${message}`}/>:'—'}</td>
    </tr>;
   })}
  </tbody></table>
 </CabinetDialog>;
}

export default function LearningPage({Shared,db,member='partner',navigate,session,setSession,intent='',cardsOnly=false}){
 const gumloop=document.documentElement.hasAttribute('data-gumloop-trial');
 const lessonIndex=lessons.findIndex(lesson=>intent==='lesson:'+lesson.id);
 const linkedCourse=courses.find(item=>intent==='course:'+item.id);
 const startingPoint=linkedCourse?resumePoint(linkedCourse,session||{complete:[],passed:false}):null;
 const [screen,setScreen]=useState(()=>startingPoint?.screen||(intent==='test'?'test':lessonIndex>=0?'lesson':'list'));
 const [courseId,setCourseId]=useState(linkedCourse?.id||'intro'),[index,setIndex]=useState(()=>startingPoint?.index??Math.max(0,lessonIndex));
 const [localSession,setLocalSession]=useState({complete:[],passed:false}),[filters,setFilters]=useState(defaultFilters);
 const [query,setQuery]=useState('');
 const [mediaError,setMediaError]=useState(false),[outlineOpen,setOutlineOpen]=useState(()=>!matchMedia('(max-width: 700px)').matches);
 const [result,setResult]=useState(false),[team,setTeam]=useState(intent==='team'),[purchase,setPurchase]=useState(false),[testLesson,setTestLesson]=useState(false),[language,setLanguage]=useState('Русский');
 const playbackRate=useRef(1);
 const profile=useProfileSession();
 const store=session||localSession,update=setSession||setLocalSession;
 const course=courses.find(item=>item.id===courseId);
 const courseLessons=course.lessons,lesson=courseLessons[index];
 const record=initial(course,store),complete=record.complete,passed=record.passed;
 const total=courseLessons.length+1,done=complete.length+Number(Boolean(passed));
 const frozen=member==='frozen',deactivated=member==='deactivated',partner=['partner','partner-no-package','grace','frozen'].includes(member);
 const rank=3,playerKey=course.id+':'+(lesson?.id||'');
 const canOpen=item=>(!item.rank||rank>=item.rank)&&(!item.pack||item.bought||currentPackage(member)===item.pack)&&(!deactivated||item.bought);
 const lockedLesson=Boolean(frozen&&!course.bought)||Boolean(course.price&&!course.bought&&index>=course.trial);
 const status=item=>{
  const value=initial(item,store);
  if(item.price)return item.bought?'Куплен':'Платный';
  if(!canOpen(item))return 'Закрыт';
  if(value.passed)return 'Пройден';
  if(value.complete.length)return 'В процессе';
  return item.fresh?'Новый':'Не начат';
 };
 const needle=query.trim().toLocaleLowerCase('ru');
 const displayed=courses.filter(item=>(!deactivated||item.bought)&&(!filters.available||canOpen(item)&&(!frozen||item.bought)&&(!item.price||item.bought))&&(filters.language==='Все'||item.languages.includes(filters.language))&&(filters.rank==='Все'||Boolean(item.rank)===(filters.rank==='Требуется ранг'))&&(filters.progress==='Все'||status(item)===filters.progress)&&(filters.price==='Все'||Boolean(item.price)===(filters.price==='Платные'))&&(!needle||`${item.title} ${item.description}`.toLocaleLowerCase('ru').includes(needle)));
 const updateCourse=fn=>update(old=>{
  const updated=fn(initial(course,old));
  return course.id==='intro'?{...old,...updated}:{...old,courses:{...old.courses,[course.id]:updated}};
 });
 useEffect(()=>{const mobile=matchMedia('(max-width: 700px)');const resize=()=>setOutlineOpen(!mobile.matches);mobile.addEventListener('change',resize);return()=>mobile.removeEventListener('change',resize);},[]);
 const closeMobileOutline=()=>{if(matchMedia('(max-width: 700px)').matches)setOutlineOpen(false);};
 const openLesson=i=>{closeMobileOutline();setIndex(i);setMediaError(false);setTestLesson(false);setScreen('lesson');};
 const openCourse=item=>{
  if(cardsOnly){navigate('learning','course:'+item.id);return;}
  const target=resumePoint(item,store);
  setCourseId(item.id);
  setLanguage(item.languages[0]);
  if(target.screen==='test'){closeMobileOutline();setScreen('test');}
  else openLesson(target.index);
 };
 const passLesson=()=>updateCourse(old=>({...old,complete:old.complete.includes(index)?old.complete:[...old.complete,index],lessonDates:{...old.lessonDates,[index]:completionDate()}}));
 const next=()=>index<courseLessons.length-1?openLesson(index+1):setScreen('test');
 const passCourse=()=>{updateCourse(old=>({...old,passed:true,passedAt:completionDate()}));setResult(true);};
 const resume=event=>{event.currentTarget.playbackRate=playbackRate.current;try{const seconds=Number(localStorage.getItem('virena-course:'+playerKey));if(seconds>0&&seconds<event.currentTarget.duration)event.currentTarget.currentTime=seconds;}catch{}};
 const remember=event=>{try{localStorage.setItem('virena-course:'+playerKey,String(event.currentTarget.currentTime));}catch{}};
 const cta=item=>frozen?'Вернуться за 240 €':partner?`Купить за ${item.price} €`:'Покупка доступна партнёрам';
 const offerPurchase=Boolean(course.price&&!course.bought&&(lockedLesson||index+1===course.trial));
 const buy=()=>frozen?navigate('shop','restore'):setPurchase(true);
 const ButtonUI=props=><Button {...{Shared,db}} {...props}/>;
 const certificate=()=>downloadCourseCertificate([profile.personal?.firstName,profile.personal?.lastName].filter(Boolean).join(' ')||profileName,record.passedAt||'',course.title);
 const chips=filterFields.flatMap(([key])=>filters[key]===defaultFilters[key]?[]:[{key,label:filters[key],clear:()=>setFilters(old=>({...old,[key]:defaultFilters[key]}))}]);
 const filterCount=chips.length;
 const reset=()=>{setFilters(defaultFilters);setQuery('');};

 return <section className={'learning-page'+(screen==='list'?'':' learning-course')}>
  {screen==='list'?<>
   {!cardsOnly&&<CatalogToolbar {...{Shared,db,chips,query}} onReset={()=>setFilters(old=>({...defaultFilters,available:old.available}))} searchLabel={gumloop?'Найти курс':undefined} onQueryChange={setQuery}
    leading={<CatalogSwitch {...{Shared,db}} label="Только доступные мне" value={filters.available} onChange={available=>setFilters(old=>({...old,available}))}/>}
    actions={<ToolbarFilters {...{Shared,db}} count={filterCount} label="Фильтры курсов" value={filters} onApply={setFilters}>{(draft,setDraft)=><FilterForm {...{Shared,db}} value={draft} onChange={setDraft}/>}</ToolbarFilters>}/>}
   {!displayed.length?<EmptyState className="learning-empty" role={gumloop?'status':undefined} illustration="learning" title={needle?'Курсы не найдены':'Нет курсов по выбранным фильтрам'} titleAs="h3"><ButtonUI label={gumloop?'Сбросить поиск и фильтры':'Сбросить фильтры'} onClick={reset}/></EmptyState>:
    <div className="learning-grid">{displayed.map(item=>{
     const current=status(item),value=initial(item,store),eligible=canOpen(item);
     const completedStages=value.complete.length+Number(Boolean(value.passed));
     const paid=Boolean(item.price&&!item.bought);
     const hasPreview=paid&&Boolean(item.trial)&&!frozen;
     const stages=item.lessons.length+1;
     const learningProgress=eligible&&completedStages>0;
     return <article className="learning-card media-catalog-card" key={item.id}>
      <div className="learning-cover">
       <img src={item.lessons[0].poster} alt=""/>
       <div className="learning-card-badges">
        <Shared.Status tone={current==='Пройден'?'Success':'Neutral'} label={current}/>
        {item.prize&&<Shared.Status tone="Info" label="Приз за норматив"/>}
       </div>
      </div>
      <div className="learning-card-content media-catalog-copy">
       <h3 className="media-catalog-title">{item.title}</h3>
       <p className="learning-meta">{countLabel(item.lessons.length,['урок','урока','уроков'])} · {item.languages.join(' · ')}</p>
       <p className="media-catalog-description">{item.description}</p>
       {(item.rank||item.pack&&!item.bought)&&<div className="learning-card-badges">
        {item.rank&&<Shared.Status tone="Neutral" label="от трёх звёзд"/>}
        {item.pack&&!item.bought&&<Shared.Status tone="Neutral" label="со статуса ВИП"/>}
       </div>}
       {current!=='Закрыт'&&<CabinetControlSize.Provider value="40"><div className="learning-card-actions" data-preview={hasPreview||undefined}>
        {learningProgress&&<div className="learning-progress-summary">
         <span className="learning-card-progress-label">Этапы · {completedStages} из {stages}</span>
         <ProgressMeter compact label={'Уроки и итоговый тест: '+item.title} max={stages} value={completedStages}/>
        </div>}
        {hasPreview&&<ButtonUI label="Урок бесплатно" size="40" tone="Soft" onClick={()=>openCourse(item)}/>}
        {paid&&frozen&&<p>Покупка доступна после продления активности</p>}
        {paid&&<ButtonUI label={cta(item)} size="40" tone="Primary" disabled={!partner} onClick={buy}/>}
        {!eligible?<p>Курс закрыт</p>:!paid?frozen&&!item.bought?<p>Доступно после продления</p>:<ButtonUI label={value.passed?'Посмотреть курс':completedStages?'Продолжить':'Открыть курс'} size="40" tone="Soft" onClick={()=>openCourse(item)}/>:null}
       </div></CabinetControlSize.Provider>}
      </div>
     </article>;
    })}</div>}
  </>:<>
   <header className="learning-course-nav">
    <BackButton {...{Shared,db}} label="Все курсы" onClick={()=>setScreen('list')}/>
    <div className="learning-course-title"><h2>{course.title}</h2><p>{course.description}</p></div>
    <div className="profile learning-header-actions">
     {course.languages.length>1&&<ProfileSelect {...{Shared,db}} label="Язык курса" surface="page" value={language} items={course.languages} onChange={setLanguage} searchable={false}/>}
     {passed&&<ButtonUI icon="download-minimalistic-linear" label="Скачать сертификат" size="40" onClick={certificate}/>}
     <ButtonUI label="Результаты команды" size="40" onClick={()=>setTeam(true)}/>
    </div>
   </header>
   <div className="learning-layout">
    <div className="learning-study">
    {screen==='lesson'&&!lockedLesson&&<div className="learning-player-frame">
     {mediaError?<div className="learning-video-error" role="alert"><p>Не удалось загрузить видео</p><ButtonUI label="Повторить" onClick={()=>setMediaError(false)}/></div>:
      <video key={playerKey} poster={lesson.poster} onRateChange={event=>{playbackRate.current=event.currentTarget.playbackRate;}} controls playsInline preload="metadata" src={(lesson.versions.find(version=>version.language===language)||lesson.versions[0]).src} aria-label={lesson.title} onLoadedMetadata={resume} onPause={remember} onSeeked={remember} onError={()=>setMediaError(true)}/>}
    </div>}
    <div className="learning-course-panel learning-content">
    {screen==='lesson'?<>
     <div className="learning-lesson-heading">
      <div><span className="learning-eyebrow">Урок {index+1} из {courseLessons.length} · {lesson.duration} · {language}</span><h3>{lesson.title}</h3></div>
      {!lockedLesson&&<ButtonUI icon="download-minimalistic-linear" size="40" tone="Ghost" label="Скачать материалы урока" onClick={()=>downloadLessonFile(lesson)}/>}
     </div>
     {course.fresh&&<Shared.Status tone="Info" label="Новое"/>}
     {course.price&&!course.bought&&index<course.trial&&<Shared.Status tone="Info" label="Первый урок бесплатно"/>}
     {lockedLesson?<div className="learning-access-note">{frozen?'Доступно после продления':'Доступно после покупки'}</div>:<>
      {lesson.description!==course.description&&<p>{lesson.description}</p>}
      {testLesson&&<Quiz key={playerKey} questions={[quiz[lesson.id]]} passedAt={record.lessonDates?.[index]||(complete.includes(index)?'—':null)} onPass={passLesson} {...{Shared,db}}/>}
     </>}
     <CabinetControlSize.Provider value="40"><div className="learning-actions" role="group" aria-label="Действия урока">
      {index>0&&<ButtonUI label="Предыдущий урок" size="40" onClick={()=>openLesson(index-1)}/>}
      {!lockedLesson&&!testLesson&&<ButtonUI label={complete.includes(index)?'Результат теста урока':'Пройти тест урока'} size="40"
       tone={complete.includes(index)||offerPurchase?'Soft':'Primary'} onClick={()=>setTestLesson(true)}/>}
      {offerPurchase&&<ButtonUI label={cta(course)} size="40" disabled={!partner} tone="Primary" onClick={buy}/>}
      {complete.includes(index)&&!lockedLesson&&!offerPurchase&&<ButtonUI tone="Primary" size="40" label={index===courseLessons.length-1?'Перейти к проверке':'Следующий урок'} onClick={next}/>}
     </div></CabinetControlSize.Provider>
    </>:<>
     <h3>Проверка знаний</h3>
     <Quiz key={course.id} questions={courseLessons.map(item=>quiz[item.id])} onPass={passCourse} passedAt={passed?(record.passedAt||'—'):null} {...{Shared,db}}/>
    </>}
    </div>
    </div>
    <aside className="learning-course-panel learning-sidebar" aria-label="Содержание курса">
     <FilterChoiceHeading Shared={Shared} label="Содержание курса" open={outlineOpen} panelId="learning-outline" onToggle={()=>setOutlineOpen(!outlineOpen)}/>
     <div className="learning-progress-summary"><small>Уроки и итоговый тест</small><div className="learning-progress"><ProgressMeter compact label="Прогресс курса: уроки и итоговая проверка" max={total} value={done}/><span>{done} из {countLabel(total,['этапа','этапов','этапов'])}</span></div></div>
     <div id="learning-outline" hidden={!outlineOpen}><nav aria-label="Уроки курса">
      {courseLessons.map((item,i)=><button type="button" key={item.id} data-complete={complete.includes(i)||undefined} aria-current={screen==='lesson'&&i===index?'step':undefined}
       disabled={i>0&&!complete.includes(i-1)&&!course.price} onClick={()=>openLesson(i)}>
       <span aria-label={complete.includes(i)?'Пройден':undefined}>{complete.includes(i)?<Shared.Icon name="check-circle-linear"/>:i+1}</span>
       <span className="learning-step-title">{item.title}{course.price&&!course.bought&&i>=course.trial&&<small>Доступно после покупки</small>}</span><small className="learning-step-duration">{item.duration}</small>
      </button>)}
      <button type="button" aria-current={screen==='test'?'step':undefined} disabled={complete.length<courseLessons.length||lockedLesson} onClick={()=>{closeMobileOutline();setScreen('test');}}><span aria-label={passed?'Пройден':undefined}>{passed?<Shared.Icon name="check-circle-linear"/>:total}</span>Проверка знаний</button>
     </nav></div>
    </aside>
   </div>
  </>}
  {team&&<Team {...{Shared,db,course}} onClose={()=>setTeam(false)}/>}
  {purchase&&<CabinetDialog {...{Shared,db}} title="Покупка курса" onClose={()=>setPurchase(false)}><p>Оплата курса здесь пока недоступна.</p></CabinetDialog>}
  {result&&<CabinetDialog {...{Shared,db}} title="Курс пройден" onClose={()=>setResult(false)} footer={<><ButtonUI label="К списку" onClick={()=>{setResult(false);setScreen('list');}}/><ButtonUI tone="Primary" label="Следующий курс" onClick={()=>{setResult(false);openCourse(courses.find(item=>item.id!==course.id&&canOpen(item)&&!item.price&&!item.rank));}}/></>}>
   <div className="learning-result"><SuccessMark Shared={Shared}/><p>{course.title}</p><ButtonUI label="Скачать сертификат" onClick={certificate}/></div>
  </CabinetDialog>}
 </section>;
}
