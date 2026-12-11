import {checkoutShowrooms} from '../showroomDirectory.js';
import {LocationMap,hours} from '../LocationsPage.jsx';
import React,{useEffect,useId,useMemo,useRef,useState} from 'react';
import {SegmentedTabs} from '../../AuthPrimitives.jsx';
import EmptyState from '../../ds/EmptyState.jsx';
import DateCalendar from '../../DateCalendar.jsx';
import Button from './CabinetButton.jsx';
import GeographyPicker from './GeographyPicker.jsx';
import {ProfileField as Field,ProfileSelect} from './Profile.jsx';
import {addSavedAddress,addressLine,addressText,checkoutExampleAddresses,savedAddresses} from './addressBook.js';
import {profileInitialData} from './profileData.js';
import {useAddressSuggestions} from './checkoutAddress.js';
import {deliveryAddress,deliveryDateLabel,deliveryDates,exampleDeliveryRates,deliverySlotsForDate,fixtureCourierCents,pickupContact} from './commerceData.js';
import {formatCents} from '../../numberFormat.js';
import './checkout-fulfillment.css';

const storageDuration=new Intl.NumberFormat('ru',{style:'unit',unit:'day',unitDisplay:'long'});
const tabs=[{value:'delivery',label:'Доставка на адрес'},{value:'showroom',label:'Забрать в шоу-руме'}];
const addressKeys=['country','city','address','postal'];
const addressFields=address=>Object.fromEntries(addressKeys.map(key=>[key,address[key]]));
const splitAddress=value=>(value||'').split(/,\s*кв(?:артира)?\.?\s*/i,2);
const normalizeSearch=value=>value.trim().toLocaleLowerCase('ru-RU').replace(/[^а-яёa-z0-9]+/g,' ');

function manualAddress(value,draft){
 const parts=value.split(',').map(part=>part.trim());
 if(parts.length>1&&normalizeSearch(parts[0])===normalizeSearch(draft.city||''))parts.shift();
 return {country:draft.country,city:draft.city,address:parts.join(', '),postal:''};
}

function RadioOptions({title,name,items,value,onChange,error,empty,children,className=''}) {
 const errorId=useId();
 return <fieldset className={'checkout-options '+className} aria-describedby={error?errorId:empty?errorId+'empty':undefined}>
  <legend>{title}</legend>
  {(items.length>0||children)&&<div className="checkout-option-list">
   {items.map(item=>{
    const choice=<label className="checkout-option checkout-choice" key={item.value}>
    <input type="radio" name={name+'-'+errorId} value={item.value} checked={value===item.value} aria-invalid={error?true:undefined} onChange={()=>onChange(item.value)}/>
    <span>{item.label}{item.address&&<small className="checkout-showroom-address">{item.address}</small>}</span>{item.detail&&<small>{item.detail}</small>}
   </label>;
    return item.route?<div className="checkout-showroom-choice" key={item.value}>{choice}<div className="checkout-showroom-details">
     {item.phone&&<a href={'tel:'+item.phone.replace(/[^+0-9]/g,'')}>{item.phone}</a>}
     <a href={item.route} aria-label={'Маршрут: '+item.address} target="_blank" rel="noreferrer">Маршрут</a>
    </div></div>:choice;
   })}
   {children}
  </div>}
  {empty&&!error&&<p className="checkout-options-empty" id={errorId+'empty'} role="status">{empty}</p>}
  {error&&<p className="profile-error" id={errorId} role="alert">{error}</p>}
 </fieldset>;
}

function FulfillmentRegion({label,regionRef,pending,className='',children,...props}){
 return <div {...props} ref={regionRef} aria-busy={!!pending} className={'checkout-loading-region '+className}
  style={pending?{blockSize:pending.height}:undefined}>
  <div className="checkout-loading-content" inert={!!pending} aria-hidden={pending?true:undefined}>{children}</div>
  {pending&&<div className="checkout-inline-skeleton cart-loading" role="status" aria-label={label}>
   <i aria-hidden="true"/><i aria-hidden="true"/>{className==='checkout-fulfillment-region'&&<i aria-hidden="true"/>}
  </div>}
 </div>;
}

export function DeliverySchedule({draft,update,errors,slotRegion,pending,onDateChange,showPrice=false}) {
 const now=new Date(),dates=deliveryDates(now);
 const selectedDate=pending?.value||draft.deliveryDate;
 const quick=dates.slice(0,2);
 const calendarChoice=dates.slice(2).find(day=>day.key===selectedDate);
 const calendarLabel=calendarChoice?deliveryDateLabel(calendarChoice.key):'Другая дата';
 const times=deliverySlotsForDate(draft.deliveryDate,now);
 const chooseDay=value=>{
  const commit=()=>{
   update('deliveryDate',value);
   update('deliverySlot',deliverySlotsForDate(value,now).includes(draft.deliverySlot)?draft.deliverySlot:'');
  };
  if(onDateChange)onDateChange(value,commit);
  else commit();
 };
 const options=quick.map(day=>({
  value:day.key,
  label:day.date.toLocaleDateString('ru-RU',{day:'numeric',month:'long'}),
  detail:day.date.toLocaleDateString('ru-RU',{weekday:'short'}),
 }));
 return <section className="checkout-schedule">
  <RadioOptions className="checkout-date-options" title="Дата доставки" name="checkout-date" value={selectedDate} items={options} onChange={chooseDay} error={errors.deliveryDate}>
   <div className="checkout-calendar-choice" data-selected={!!calendarChoice}>
    <DateCalendar value={selectedDate?.split('-').reverse().join('.')} allowedDates={dates.map(day=>day.date)}
     triggerLabel={calendarLabel} onChange={value=>chooseDay(value.split('.').reverse().join('-'))}/>
   </div>
  </RadioOptions>
  <FulfillmentRegion className="checkout-times-region" label="Загружаем время доставки" regionRef={slotRegion} pending={pending}>
   <RadioOptions className="checkout-slot-options" title="Время доставки" name="checkout-slot" value={draft.deliverySlot}
    items={times.map(value=>({value,label:value,detail:showPrice?formatCents(fixtureCourierCents):undefined}))} onChange={value=>update('deliverySlot',value)}
    error={times.length?errors.deliverySlot:undefined}
    empty={times.length?undefined:draft.deliveryDate?'На эту дату нет интервалов. Выберите другую дату.':'Сначала выберите дату доставки.'}/>
  </FulfillmentRegion>
 </section>;
}

function AddressEditor({ui,draft,onSave,onClose}){
 const [street,apartment='']=splitAddress(draft.address);
 const [value,setValue]=useState(street?[draft.city,street].filter(Boolean).join(', '):'');
 const [parts,setParts]=useState({apartment,...draft.addressDetails});
 const privateHouse=!!parts.privateHouse;
 const [selected,setSelected]=useState(null);
 const [showSuggestions,setShowSuggestions]=useState(false),[error,setError]=useState('');
 const editor=useRef(null);
 const {suggestions,status}=useAddressSuggestions(value,draft.city,draft.country,showSuggestions);
 useEffect(()=>{editor.current?.querySelector('input')?.focus({preventScroll:true});},[]);
 const updatePart=(key,value)=>setParts(current=>({...current,[key]:value}));
 const chooseAddress=item=>{
  const previous=selected||{city:draft.city,address:street};
  if(previous.city!==item.city||previous.address!==item.address)setParts(current=>({privateHouse:current.privateHouse}));
  setSelected(item);
  setValue(`${item.city}, ${item.address}`);
  setShowSuggestions(false);
  setError('');
  editor.current?.querySelector('input')?.focus({preventScroll:true});
 };
 const save=()=>{
  const sameAddress=normalizeSearch(value)===normalizeSearch([draft.city,street].filter(Boolean).join(', '));
  const address=selected?addressFields(selected):sameAddress&&draft.country&&draft.city?{...addressFields(draft),address:street}:manualAddress(value,draft);
  if(!value.trim()||!address.address?.trim()){
   setError('Укажите улицу и дом');
   editor.current?.querySelector('input')?.focus();
   return;
  }
  const {apartment='',entrance='',floor='',comment=''}=parts;
  onSave({...address,regionEdited:true,address:addressText(address.address,privateHouse?'':apartment.trim()),addressDetails:{
   entrance:privateHouse?'':entrance.trim(),floor:privateHouse?'':floor.trim(),comment:comment.trim(),...(privateHouse?{privateHouse:true}:{}),
  }});
 };
 return <section className="checkout-address-inline" ref={editor} aria-label="Редактирование адреса">
  <div className="checkout-address-editor">
   <div className="checkout-editor-address">
    <div className="checkout-address-search"
     onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setShowSuggestions(false);}}
     onKeyDown={event=>{
      if(event.key==='Escape'&&suggestions.length){
       event.preventDefault();event.stopPropagation();event.currentTarget.querySelector('input')?.focus();setShowSuggestions(false);return;
      }
      if(!['ArrowDown','ArrowUp'].includes(event.key)||!suggestions.length)return;
      event.preventDefault();
      const options=[...event.currentTarget.querySelectorAll('.checkout-address-suggestions button')];
      const index=options.indexOf(event.target);
      const next=index<0?(event.key==='ArrowDown'?0:options.length-1):(index+(event.key==='ArrowDown'?1:options.length-1))%options.length;
      options[next]?.focus();
     }}>
     <Field {...ui} label="Адрес" value={value} error={error} placeholder="Улица, дом, корпус" onChange={next=>{
      setValue(next);setSelected(null);setShowSuggestions(true);setError('');
     }}/>
     {suggestions.length>0&&<div className="checkout-address-suggestions" role="group" aria-label="Подходящие адреса">
      {suggestions.map(item=><button key={item.value} type="button" onClick={()=>chooseAddress(item)}>
       <strong>{item.address}</strong><small>{item.city}</small>
      </button>)}
     </div>}
     {status&&<p className="checkout-address-suggestion-status" role="status">
      {status==='loading'?'Ищем адрес…':status==='unavailable'?'Подсказки недоступны. Введите адрес вручную.':'Адреса не найдены. Введите адрес вручную.'}
     </p>}
    </div>
   </div>
   <div className="checkout-editor-fields">
    <div className="checkout-check checkout-switch checkout-private-house">
     <span onClick={()=>updatePart('privateHouse',!privateHouse)}>Частный дом</span>
     <ui.Shared.Toggle group={ui.db.components.find(component=>component.name==='Boris / Switch')} value={privateHouse}
      ariaLabel="Частный дом" onChange={value=>updatePart('privateHouse',value)}/>
    </div>
    {!privateHouse&&<div className="checkout-address-unit">
     <Field {...ui} label="Квартира" value={parts.apartment} onChange={value=>updatePart('apartment',value)}/>
     <Field {...ui} label="Подъезд" value={parts.entrance} onChange={value=>updatePart('entrance',value)}/>
     <Field {...ui} label="Этаж" value={parts.floor} onChange={value=>updatePart('floor',value)}/>
    </div>}
    <label className="profile-request-comment checkout-courier-comment">
     <span>Комментарий курьеру</span>
     <textarea value={parts.comment||''} rows={3} placeholder="Например, как найти вход" onChange={event=>updatePart('comment',event.target.value)}/>
    </label>
   </div>
  </div>
  <div className="checkout-address-actions">
   <Button {...ui} label="Сохранить" tone="Primary" onClick={save}/>
   <Button {...ui} label="Отменить" size="40" onClick={onClose}/>
  </div>
 </section>;
}

export function CheckoutRegion({Shared,db,draft,onApply,disabled=false}){
 const [regionOpen,setRegionOpen]=useState(false);
 const checkoutPlaces=checkoutShowrooms;
 const places=draft.country&&draft.city&&!checkoutPlaces.some(place=>place.country===draft.country&&place.city===draft.city)
  ?[...checkoutPlaces,{country:draft.country,city:draft.city}]
  :checkoutPlaces;
 return <>
  <div className="checkout-country"><span>Страна: <strong>{draft.country||'Не выбрана'}</strong></span>
  <Shared.Button group={db.components.find(component=>component.name==='Boris / Button')} choice={{Tone:'Soft',Size:'40'}}
   disabled={disabled} ariaExpanded={regionOpen}
   label={draft.country?'Другая страна':'Выбрать страну'}
   onClick={event=>{event.currentTarget.focus({preventScroll:true});setRegionOpen(true);}}/></div>
  {regionOpen&&<GeographyPicker {...{Shared,db,places}} title="Страна и город получения" value={draft}
   onSelect={onApply} onClose={()=>setRegionOpen(false)}/>}
 </>;
}

export function changeCheckoutRegion(draft,country,city){
 if(country===draft.country&&city===draft.city)return draft;
 return {...draft,country,city,address:'',postal:'',addressMode:'profile',addressSnapshot:null,
  addressDetails:null,showroom:'',deliveryDate:'',deliverySlot:'',regionEdited:true};
}

function ShowroomOptions({ui,draft,update,error}){
 const [map,setMap]=useState(false);
 const [now]=useState(Date.now);
 const [cityQuery,setCityQuery]=useState('');
 const camera=useRef(null);
 const places=useMemo(()=>checkoutShowrooms.filter(place=>place.country===draft.country).sort((a,b)=>a.city.localeCompare(b.city,'ru')||a.name.localeCompare(b.name,'ru')),[draft.country]);
 const options=useMemo(()=>places.filter(place=>place.city.toLocaleLowerCase('ru').includes(cityQuery.trim().toLocaleLowerCase('ru'))),[places,cityQuery]);
 useEffect(()=>{setCityQuery('');setMap(false);},[draft.country]);
 const selected=places.find(place=>place.value===draft.showroom);
 if(!places.length)return <EmptyState className="checkout-showroom-empty" role="status" illustration="locations" titleAs="h3"
  title={draft.country?'В этой стране пока нет шоу-румов':'Выберите страну получения'}
  description={draft.country?'Выберите доставку на адрес или укажите другую страну.':'Укажите страну, чтобы увидеть доступные шоу-румы.'}/>;
 return <div className="checkout-showrooms">
  <div className="checkout-showroom-heading"><h3>Шоу-румы</h3><Button {...ui} size="40" label={map?'Списком':'На карте'} onClick={()=>setMap(value=>!value)}/></div>
  {places.length>5&&<Field {...ui} label="Поиск по городу" value={cityQuery} onChange={setCityQuery}/>}
  {map&&options.length>0&&<div className="checkout-showroom-map"><LocationMap items={options} selected={selected?.id} camera={camera} now={now} onSelect={id=>{const place=options.find(item=>item.id===id);if(place)update('showroom',place.value);}}/></div>}
  {options.length?<RadioOptions title="Выберите шоу-рум" className="checkout-showroom-options" name="checkout-showroom" value={draft.showroom} onChange={value=>update('showroom',value)} items={options.map(place=>({value:place.value,label:place.name,address:place.address,detail:`Ежедневно ${place.schedule[0][1]}:00–${place.schedule[0][2]}:00 · ${hours(place,now).status}`,phone:place.contacts?.phone,route:'https://www.google.com/maps/dir/?api=1&destination='+place.point.join(',')}))} error={error}/>:<EmptyState className="checkout-showroom-empty" role="status" illustration="search" titleAs="h3" title="Шоу-румы не найдены" description="Попробуйте другой город."/>}
  {selected&&<p className="checkout-showroom-storage" role="status">{selected.storageDays>0?`Заказ хранится ${storageDuration.format(selected.storageDays)}`:'Срок хранения пока не указан.'}</p>}
 </div>;
}

export function FulfillmentDetails({details}){
 return <span className="checkout-fulfillment-details"><strong>{details.method}</strong><span className="checkout-fulfillment-value">{details.address}</span>{details.schedule&&<span>{details.schedule}</span>}{details.name&&<span>{details.name}{details.phone&&' · '+details.phone}</span>}</span>;
}

export default function CheckoutFulfillment({Shared,db,draft,setDraft,update,errors,setErrors,available,hideRegion,showPrice,onLoadingChange}){
 const id=useId(),ui={Shared,db};
 const [addresses,setAddresses]=useState(()=>savedAddresses(draft.reviewAddressBook?checkoutExampleAddresses:undefined));
 const [adding,setAdding]=useState(false),[addressError,setAddressError]=useState('');
 const currentAddress=draft.address?deliveryAddress(draft):'';
 const sameAddress=address=>address.replace(/, д\. (?=\d)/g,', ');
 const selectedAddress=addresses.find(a=>sameAddress(addressLine(a))===sameAddress(currentAddress));
 const entries=addresses.filter(a=>a.country===draft.country&&a.city===draft.city).map(a=>({label:[a.city,addressText(a.street,a.apartment)].join(', '),address:a}));
 if(currentAddress&&!selectedAddress)entries.unshift({label:[draft.city,draft.address].filter(Boolean).join(', '),address:null});
 const options=entries.map(({label,address})=>entries.filter(item=>item.label===label).length>1?(address?addressLine(address):currentAddress):label);
 const currentLabel=currentAddress?options[entries.findIndex(item=>item.address===(selectedAddress??null))]:'';
 options.push('Добавить адрес');
 const [retried,setRetried]=useState(false),[pending,setPending]=useState(null);
 const timer=useRef(null),panelRegion=useRef(null),slotRegion=useRef(null);
 useEffect(()=>()=>{clearTimeout(timer.current);if(timer.current!==null)onLoadingChange?.(false);},[onLoadingChange]);
 const pickup=draft.fulfillment==='showroom';
 const [,estimate]=exampleDeliveryRates[0].split(' · ');
 const selectedMethod=pending?.scope==='method'?pending.value:pickup?'showroom':'delivery';
 const runSelection=(scope,value,commit,region)=>{
  if(!onLoadingChange){commit();return;}
  clearTimeout(timer.current);
  const height=region.current?.getBoundingClientRect().height;
  setPending({scope,value,height});
  onLoadingChange(true);
  // shortcut: simulate the loading transition until warehouse availability is connected.
  timer.current=setTimeout(()=>{
   timer.current=null;
   commit();
   setPending(null);
   onLoadingChange(false);
  },500);
 };
 const selectMethod=value=>{
  if(value===selectedMethod)return;
  runSelection('method',value,()=>{
   setRetried(false);
   setErrors({});
   update('fulfillment',value);
  },panelRegion);
 };
 const editAddress=add=>{
  setAdding(add);
  setAddressError('');
  setDraft(d=>({...d,addressMode:'edit',addressSnapshot:addressFields(d)}));
 };
 const finishAddress=(values,focusEdit=false)=>{
  setAddressError('');
  setAdding(false);
  const changed=values&&addressKeys.some(key=>values[key]!==draft[key]);
  const restoreFocus=()=>requestAnimationFrame(()=>document.getElementById(id+'address')?.querySelector(focusEdit?'[aria-label="Изменить адрес"]':'[role=combobox]')?.focus());
  setDraft(d=>({...d,...values,addressMode:'profile',addressSnapshot:null,
   ...(changed?{deliveryDate:'',deliverySlot:''}:{}),
   ...(values&&(values.country!==d.country||values.city!==d.city)?{showroom:''}:{}),
  }));
  if(changed)runSelection('region',values.city,restoreFocus,panelRegion);
  else restoreFocus();
  setErrors(previous=>({...previous,country:'',city:'',address:'',postal:'',addressMode:''}));
 };
 return <div className="checkout-recipient checkout-fulfillment">
  {!hideRegion&&<CheckoutRegion {...ui} draft={draft} onApply={(country,city)=>{
   setDraft(d=>changeCheckoutRegion(d,country,city));
   setErrors({});
  }}/>}
  <SegmentedTabs className="checkout-choice-tabs" items={tabs} value={selectedMethod} label="Как вы хотите получить заказ?" idPrefix={id} panelId={id+'panel'} onChange={selectMethod}/>
  <FulfillmentRegion className="checkout-fulfillment-region" label="Загружаем способы получения" regionRef={panelRegion}
   pending={pending?.scope==='date'?null:pending} role="tabpanel" id={id+'panel'} aria-labelledby={id+selectedMethod}>
   <section className="checkout-address-card" aria-label="Адрес доставки" id={id+'address'} hidden={pickup}>
    <ProfileSelect {...ui} label="Адрес доставки" autoSelectSingle={false} value={currentLabel} items={options} optionIcon={label=>label==='Добавить адрес'?<span aria-hidden="true"><Shared.Icon name="Plus"/></span>:undefined} onChange={label=>{
     if(label==='Добавить адрес'){editAddress(true);return;}
     const a=entries[options.indexOf(label)]?.address;
     if(a)finishAddress({country:a.country,city:a.city,address:addressText(a.street,a.apartment),postal:a.postal,addressDetails:{apartment:a.apartment,entrance:a.entrance,floor:a.floor,privateHouse:a.privateHouse,comment:a.comment||''},regionEdited:true,deliveryOther:a.recipient!==draft.recipient||a.phone.replace(/\D/g,'')!==profileInitialData.contacts.phone.replace(/\D/g,''),deliveryName:a.recipient,deliveryPhone:a.phone});
     else finishAddress(null);
    }}/>
    {currentAddress&&draft.addressMode!=='edit'&&<div className="checkout-selected-address">
     <p>{currentAddress}</p>
     <Button {...ui} label="Изменить" ariaLabel="Изменить адрес" size="40" onClick={()=>editAddress(false)}/>
    </div>}
    {draft.addressMode==='edit'&&<AddressEditor key={adding?'add':'edit'} ui={ui}
     draft={adding?{...draft,address:'',postal:'',addressDetails:null}:draft}
     onSave={values=>{
      if(adding||!draft.address){
       const [street,apartment='']=splitAddress(values.address);
       const result=addSavedAddress({recipient:draft.deliveryOther?draft.deliveryName:draft.recipient||profileInitialData.personal.firstName+' '+profileInitialData.personal.lastName,
        phone:draft.deliveryOther?draft.deliveryPhone:profileInitialData.contacts.phone,
        country:values.country,city:values.city,street,apartment,postal:values.postal,...values.addressDetails});
       if(result.error){setAddressError(result.error);return;}
       setAddresses(result.addresses);
      }
      finishAddress(values,!adding&&!!currentAddress);
     }} onClose={()=>finishAddress(null,!adding&&!!currentAddress)}/>}
    {addressError&&<p className="profile-error" role="alert">{addressError}</p>}
   </section>
   {available?(pickup?<ShowroomOptions ui={ui} draft={draft} update={update} error={errors.showroom}/>:draft.address&&draft.addressMode!=='edit'?<>
    <div className="checkout-courier">
     <div className="checkout-courier-info"><strong>Доставка курьером</strong><span>{estimate}</span></div>
     {errors.deliveryRate&&<p className="profile-error" role="alert">{errors.deliveryRate}</p>}
    </div>
    <DeliverySchedule {...{draft,update,errors,slotRegion}} showPrice={showPrice} pending={pending?.scope==='date'?pending:null}
     onDateChange={(value,commit)=>runSelection('date',value,commit,slotRegion)}/>
   </>:null):<div className="checkout-delivery-note">
    <p className="checkout-caption" role={retried?'alert':'status'} key={retried?'retry':'initial'}>{pickup?'Не удалось загрузить шоу-румы.':'Не удалось загрузить варианты доставки.'}{retried&&' Попробуйте позже.'}</p>
    <Button {...ui} label="Повторить" size="40" onClick={()=>setRetried(true)}/>
   </div>}
   {available&&(!pickup||draft.showroom)&&<CheckoutPhysicalReceiver {...ui} {...{draft,update,errors}}/>}
  </FulfillmentRegion>
 </div>;
}

export function CheckoutPhysicalReceiver({Shared,db,draft,update,errors}){
 const ui={Shared,db},prefix=draft.fulfillment==='showroom'?'pickup':'delivery';
 const other=!!draft[prefix+'Other'];
 if(prefix==='pickup'){
  const contact=pickupContact(draft);
  const change=(key,value)=>{
   if(!other&&!draft.forOther){
    if(key==='pickupName')update('pickupPhone',contact.phone);
    else update('pickupName',contact.name);
    update('pickupOther',true);
   }
   update(key,value);
  };
  return <section className="checkout-physical-recipient" aria-label="Кто заберёт"><h3>Кто заберёт</h3><div className="checkout-fields">
   <Field {...ui} label="Имя и фамилия получателя" value={contact.name} onChange={value=>change('pickupName',value)} error={errors.pickupName}/>
   <Field {...ui} type="Phone" defaultCountry={draft.country||profileInitialData.personal.country} label="Телефон получателя" value={contact.phone} onChange={value=>change('pickupPhone',value)} error={errors.pickupPhone}/>
  </div></section>;
 }
 return <section className="checkout-physical-recipient" aria-label="Получатель заказа">
  {!draft.forOther&&<div className="checkout-check checkout-switch checkout-switch-panel" onClick={event=>{if(!event.target.closest('button'))update(prefix+'Other',!other);}}>
   <div className="checkout-switch-copy"><span>Получит другой человек</span></div>
   <Shared.Toggle group={db.components.find(component=>component.name==='Boris / Switch')} value={other} ariaLabel="Получит другой человек" onChange={value=>update(prefix+'Other',value)}/>
  </div>}
  {(draft.forOther||other)&&<div className="checkout-fields">
   <Field {...ui} label="Имя и фамилия получателя" value={draft[prefix+'Name']} onChange={value=>update(prefix+'Name',value)} error={errors[prefix+'Name']}/>
   <Field {...ui} type="Phone" defaultCountry={draft.country||profileInitialData.personal.country} label="Телефон получателя" value={draft[prefix+'Phone']} onChange={value=>update(prefix+'Phone',value)} error={errors[prefix+'Phone']}/>
  </div>}
 </section>;
}
