import React,{useId,useState} from 'react';
import DisclosureChevron from './DisclosureChevron.jsx';
import ExpandingSearch from '../ExpandingSearch.jsx';
import './filter-choice-group.css';

export function FilterChoiceHeading({label,open,panelId,summary,onToggle}){
  return (
    <button className="ds-filter-choice-heading" type="button" aria-label={label}
      aria-expanded={open} aria-controls={panelId} aria-describedby={summary?panelId+'-selection':undefined} onClick={onToggle}>
      <strong>{label}</strong>
      {summary&&<span id={panelId+'-selection'} className="ds-filter-choice-summary" title={summary}>{summary}</span>}
      <DisclosureChevron/>
    </button>
  );
}

export default function FilterChoiceGroup({
  Shared,db,label,options,selected,onChange,initialOpen=false,standalone=false,
  optionLabel=String,accessibleLabel=optionLabel,renderOption=optionLabel
}){
  const trial=document.documentElement.hasAttribute('data-gumloop-trial');
  const staticHeading=trial&&standalone;
  const [open,setOpen]=useState(initialOpen);
  const expanded=staticHeading||open;
  const [all,setAll]=useState(false);
  const [query,setQuery]=useState('');
  const panelId=useId();
  const long=options.length>8;
  const searchable=long&&options.some(value=>!/^\d+$/.test(value));
  const term=query.trim().toLocaleLowerCase();
  const matching=options.filter(value=>optionLabel(value).toLocaleLowerCase().includes(term));
  const visible=!trial&&long&&!all&&!term?matching.slice(0,5):matching;
  const checkbox=db.components.find(component=>component.name==='Boris / Checkbox');
  const summary=expanded?'':selected.map(optionLabel).join(', ');
  return <section className="ds-filter-choice-group">
    {staticHeading?<h3 className="ds-filter-choice-title" id={panelId+'-title'}>{label}</h3>:
      <FilterChoiceHeading {...{label,open,panelId,summary}} onToggle={()=>setOpen(!open)}/>}
    <div id={panelId} hidden={!expanded} role={staticHeading?'group':undefined} aria-labelledby={staticHeading?panelId+'-title':undefined}>
      {expanded&&<div className="ds-filter-choice-options">
        {searchable&&<ExpandingSearch {...{Shared,db}} persistent={trial} placeholder={trial?'Найти в списке':undefined} value={query} onChange={setQuery} label={'Поиск значений: '+label}/>}
        {visible.map(value=><label key={value} className="ds-filter-choice-option">
          <Shared.Toggle group={checkbox} value={selected.includes(value)} ariaLabel={accessibleLabel(value)}
            onChange={checked=>onChange(checked?[...selected,value]:selected.filter(item=>item!==value))}/>
          <span>{renderOption(value)}</span>
        </label>)}
        {matching.length===0&&<span role="status">Ничего не найдено</span>}
        {!trial&&long&&!term&&<Shared.Button group={db.components.find(component=>component.name==='Boris / Button')}
          choice={{Tone:'Ghost',Size:'40'}} label={all?'Свернуть список':'Показать все ('+options.length+')'} onClick={()=>setAll(!all)}/>}
      </div>}
    </div>
  </section>;
}
