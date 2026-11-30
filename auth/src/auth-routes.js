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


const cabinetRoutes={
 overview:'?tab=cabinet&page=overview&member=partner',
 activity:'?tab=cabinet&page=shop&intent=activity',
 marketplace:'?tab=store&page=shop',
};
const handoffRoutes={overview:'/complete',activity:'/activity',marketplace:'/marketplace'};

export function authDestinationHref(target){
 const key=Object.hasOwn(handoffRoutes,target)?target:'overview';
 if(base.endsWith('/auth/'))return base.slice(0,-'auth/'.length)+cabinetRoutes[key];
 return authHref(handoffRoutes[key]);
}
