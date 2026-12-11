export const departments={devices:['Техника','Инновационные приборы','expert'],nutrition:['Внутриклеточное питание','Внутриклеточное питание','bio-life'],online:['Онлайн-продукты','Уникальное программное обеспечение','a-scan']};
const synonyms={'bio-life':'биолайф иммунитет','more-life':'морлайф','neuro-life':'нейролайф','deep-sleep':'сон дипслип','expert':'эксперт','balance':'баланс','a-scan':'аскан эйскан','pulse':'пульс','biocard':'биокард био кард','water':'вода','beauty':'бьюти красота'};
const normalize=s=>s.toLocaleLowerCase().replace(/[\s-]/g,'');
function closeWord(a,b){
 if(a.length<4||Math.abs(a.length-b.length)>1)return false;
 let i=0,j=0,edits=0;
 while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue;}if(++edits>1)return false;if(a.length>=b.length)i++;if(b.length>=a.length)j++;}
 return edits+a.length-i+b.length-j<=1;
}
export function lookup(items,query){
 const needle=normalize(query.trim());
 const words=p=>[p.name,p.description,...(departments[p.category]?.slice(0,2)||[]),synonyms[p.id]||''];
 const exact=items.filter(p=>words(p).some(w=>normalize(w).includes(needle)));
 if(exact.length||!needle)return {items:exact,similar:false};
 const matches=items.filter(p=>words(p).some(w=>w.split(/\s+/).some(token=>closeWord(needle,normalize(token)))));
 return {items:matches,similar:matches.length>0};
}
