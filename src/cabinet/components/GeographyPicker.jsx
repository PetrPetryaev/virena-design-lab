import React,{useState} from 'react';
import Button from './CabinetButton.jsx';
import Dialog from './CabinetDialog.jsx';
import './geography-picker.css';

const allCountries='Все страны',allCities='Все города';
const sortedUnique=values=>[...new Set(values)].sort((a,b)=>a.localeCompare(b,'ru'));

export default function GeographyPicker({Shared,db,places,value,onSelect,onClose,allowAll=false,title='Страна и город'}){
 const countryForCity=city=>places.find(place=>place.city===city)?.country||'';
 const [draft,setDraft]=useState(()=>({country:value.country||countryForCity(value.city),city:value.city||''}));
 const countries=sortedUnique(places.map(place=>place.country));
 const citiesForCountry=country=>sortedUnique(places.filter(place=>!country||place.country===country).map(place=>place.city).filter(Boolean));
 const cities=citiesForCountry(draft.country);
 const group=db.components.find(component=>component.name==='Auth / Select');
 const ui={Shared,db};
 function selectCountry(next){
  const country=next===allCountries?'':next;
  if(country===draft.country)return;
  const matching=country?citiesForCountry(country):[];
  setDraft({country,city:matching.length===1?matching[0]:''});
 }
 function selectCity(next){
  const city=next===allCities?'':next;
  setDraft({country:draft.country||countryForCity(city),city});
 }
 return <Dialog {...ui} className="genealogy geography-picker-dialog" title={title} onClose={onClose}
  footer={<>
   {!allowAll&&<Button {...ui} label="Отмена" onClick={onClose}/>}
   <Button {...ui} size="48" tone="Primary" label="Применить" disabled={!allowAll&&(!draft.country||!draft.city)}
    onClick={()=>{onSelect(draft.country,draft.city);onClose();}}/>
  </>}>
  <div className="geography-picker-fields">
   <div><strong>Страна</strong><Shared.Select embedded searchable group={group} label="Страна" placeholder="Найти страну"
    items={allowAll?[allCountries,...countries]:countries} value={draft.country||(allowAll?allCountries:'')}
    onChange={selectCountry} autoSelectSingle={false}/></div>
   {(allowAll||draft.country)&&<div><strong>Город</strong><Shared.Select key={draft.country} embedded searchable group={group} label="Город"
    placeholder="Найти город" items={allowAll?[allCities,...cities]:cities} value={draft.city||(allowAll?allCities:'')}
    onChange={selectCity} autoSelectSingle={false}/></div>}
  </div>
 </Dialog>;
}
