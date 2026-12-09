import React, {useState} from 'react';

const visibleLanguages = 6;

export function LanguageChip({label, pressed, onClick}) {
 return onClick
  ? <button type="button" aria-pressed={pressed} onClick={onClick}>{label}</button>
  : <span>{label}</span>;
}

export default function LanguageChips({items, renderItem, className, label}) {
 const [expanded, setExpanded] = useState(false);
 const hiddenCount = items.length - visibleLanguages;
 return <div className={'media-catalog-languages '+className} aria-label={label}>
  {(expanded ? items : items.slice(0, visibleLanguages)).map(renderItem)}
  {hiddenCount > 0 && <button type="button" aria-expanded={expanded} onClick={() => setExpanded(open => !open)}>
   {expanded ? 'Свернуть' : `+${hiddenCount}`}
  </button>}
 </div>;
}
