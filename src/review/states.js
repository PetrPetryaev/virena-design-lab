import cabinet from './cabinet.js';
import commerce from './commerce.js';

export function statesFor(issue) {
 const urls=new Set();
 return [...cabinet(issue), ...commerce(issue)].filter(state=>{
  if(urls.has(state.url))return false;
  urls.add(state.url);
  return true;
 });
}
