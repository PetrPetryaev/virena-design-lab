// Snapshot of the owner's Linear In Progress queue, 7 December 2026.
export const reviewChapters=[
 {title:'Вход и кабинет',ids:[741,739,740,735,734],reference:['Настройка уведомлений · Otter','9123c59a-7a50-44ec-9d35-6bd4b61de704']},
 {title:'Приглашения и структура',ids:[756,743,742,755,759,758,757,790],reference:['Приглашение в команду · Cohere','4b97eb41-b54d-4ebf-b620-42c56d08ec19']},
 {title:'Финансы и проверка личности',ids:[744,733],reference:['Проверка личности · Airbnb','f3eef223-d065-469c-83b4-aa0e76e45ebc']},
 {title:'Календарь, обучение и материалы',ids:[747,748,749,750,751,752],reference:['Прохождение курса · Magnific','64b5db2a-0af4-4788-b41a-876e6a634f9a']},
 {title:'Магазин, акции и сервисы',ids:[760,761,763,762,764,753,754],reference:['Поиск товаров · Programa','a08b733b-7e50-4fb2-a601-4b634645b7d6']},
];
export const activeIds=reviewChapters.flatMap(group=>group.ids.map(id=>'TES-'+id));
export function activeUrl(issue,device,state,flow){
 const params=new URLSearchParams({batch:'active'});
 if(issue)params.set('issue',issue);
 if(device)params.set('device',device);
 if(state)params.set('state',state);
 if(flow)params.set('flow',flow);
 return '?'+params;
}
