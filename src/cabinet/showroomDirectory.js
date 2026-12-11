// These sample offices offer both sales and service at the same address.
const europeanOffices=[
 ["austria", "Австрия", "Вена", "Kärntner Straße 12", [48.2058, 16.3716], "Europe/Vienna", "office-1"],
 ["czechia", "Чехия", "Прага", "Národní 18", [50.0814, 14.4174], "Europe/Prague", "office-2"],
 ["estonia", "Эстония", "Таллин", "Pärnu maantee 10", [59.4334, 24.7471], "Europe/Tallinn", "office-3"],
 ["latvia", "Латвия", "Рига", "Brīvības iela 42", [56.9542, 24.117], "Europe/Riga", "office-4"],
 ["finland", "Финляндия", "Хельсинки", "Aleksanterinkatu 21", [60.1685, 24.945], "Europe/Helsinki", "office-5"],
 ["germany-berlin", "Германия", "Берлин", "Friedrichstraße 68", [52.5129, 13.389], "Europe/Berlin", "office-6"],
 ["germany-hamburg", "Германия", "Гамбург", "Neuer Wall 18", [53.552, 9.991], "Europe/Berlin", "office-7"],
 ["france-paris", "Франция", "Париж", "Rue de Rivoli 92", [48.8592, 2.3475], "Europe/Paris", "office-8"],
 ["france-lyon", "Франция", "Лион", "Rue de la République 30", [45.7628, 4.8358], "Europe/Paris", "office-9"],
 ["france-lille", "Франция", "Лилль", "Rue Nationale 24", [50.636, 3.0605], "Europe/Paris", "office-1"],
 ["italy-rome", "Италия", "Рим", "Via del Corso 85", [41.9065, 12.479], "Europe/Rome", "office-2"],
 ["italy-milan", "Италия", "Милан", "Via Torino 20", [45.4626, 9.1858], "Europe/Rome", "office-3"],
 ["italy-turin", "Италия", "Турин", "Via Roma 34", [45.0686, 7.6825], "Europe/Rome", "office-4"],
];
export const checkoutShowrooms=europeanOffices.map(([id,country,city,address,point,timezone,photo])=>({
 id:'showroom-'+id,name:'Шоу-рум · '+city,country,city,address,point,timezone,photo,schedule:[[7,10,19]],hasService:true,
 // Reserved German numbers for the sample showroom directory.
 storageDays:id==='germany-berlin'?7:undefined,
 contacts:id==='germany-berlin'?{phone:'+49 30 23125 000'}:id==='germany-hamburg'?{phone:'+49 40 66969 000'}:undefined,
 value:city+' · '+address
}));
