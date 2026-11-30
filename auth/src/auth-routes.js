const base=import.meta.env.BASE_URL;

export function authHref(route){
 const [path,suffix='']=route.match(/^[^?#]*|[?#].*$/g);
 const relative=path.replace(/^\//,'');
 const directory=base!=='/'&&relative&&!relative.endsWith('/')&&!relative.endsWith('.html');
 return base+relative+(directory?'/':'')+suffix;
}

export function authPath(pathname){
 const relative=pathname.startsWith(base)?'/'+pathname.slice(base.length):pathname;
 return relative.replace(/\/index\.html$/,'').replace(/\/$/,'')||'/';
}
