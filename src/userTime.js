const cities = {
 'Europe/Kiev':'Киев', 'Europe/Kyiv':'Киев', 'Europe/Moscow':'Москва',
 'Asia/Yekaterinburg':'Екатеринбург', 'Asia/Almaty':'Алматы',
 'Europe/Berlin':'Берлин', 'America/New_York':'Нью-Йорк',
};

export function formatUserTime(instant, options) {
 return new Date(instant).toLocaleString('ru-RU', options);
}

export function localDayKey(instant) {
 const date = new Date(instant);
 return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
}

const offsetFormats = new Map();
export function zoneLabel(instant = new Date(), timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone) {
 let formatter = offsetFormats.get(timeZone);
 if (!formatter) {
  formatter = new Intl.DateTimeFormat('en', {timeZone, timeZoneName:'shortOffset'});
  offsetFormats.set(timeZone, formatter);
 }
 const offset = formatter.formatToParts(new Date(instant)).find(part => part.type === 'timeZoneName').value.replace('GMT','UTC').replace(/^UTC[+-]0$/, 'UTC');
 if (!timeZone.includes('/') || timeZone.startsWith('Etc/')) return offset;
 const city = cities[timeZone] || timeZone.split('/').pop().replaceAll('_',' ');
 return city + ', ' + offset;
}

export const displayDay = day => day ? day.split('-').reverse().join('.') : '—';
