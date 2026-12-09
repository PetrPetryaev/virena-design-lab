import {displayDay} from '../../userTime.js';
import {profileInitialData,profileName} from './profileData.js';
import {memberStates,ownerActivityLabel} from './memberStates.js';
import {financeSnapshot,remainingLegPoints} from './financeData.js';
import {formatValue} from '../../numberFormat.js';
import demoPortraits from '../../assets/networking-avatars.png';
// Local fixtures, not API data. No real participant records or contacts.
export const calculationLabel='Баллы и шаги — расчёт за 04.11.2026, выполнен 04.11 в 10:00 GMT+3';
const cell = (path, login, name, state, pack, rank, steps, points, counts, personal = false) => ({path, login, name, state, pack, rank, steps, points, counts, personal});
export const genealogyCells = [
 cell('', profileInitialData.personal.login, profileName, 'partner', memberStates.partner.package, 3, financeSnapshot.steps, remainingLegPoints(), [6, 5], true),
 cell('L', 'anna_m', 'Анна Морозова', 'partner', 'Профи', 2, 6, [2400, 1200], [3, 2], true),
 cell('R', 'mikhail_k', 'Михаил Ковалёв', 'partner', 'Стандарт', 1, 3, [980, 860], [2, 2], true),
 cell('LL', 'team_north', 'Дмитрий Северный', 'grace', 'ВИП', 2, 5, [600, 400], [2, 0]),
 cell('LR', 'elena_s', 'Елена Соколова', 'partner', null, 0, 0, [null, null], [1, 0], true),
 cell('RL', 'team_east', '', 'frozen', 'Начальный', 0, 1, [0, 0], [1, 0]),
 cell('RR', 'team_south', '', 'partner', 'Супер ВИП', 1, 4, [300, 0], [0, 1]),
 cell('LLL', 'andrey_v', 'Андрей Волков', 'partner', 'Стандарт', 0, 0, [0, 0], [1, 0], true),
 cell('LRL', 'client_olga', '', 'client', null, 0, 0, [null, null], [0, 0]),
 cell('RLL', 'team_west', '', 'deactivated', null, 0, 0, [null, null], [0, 0]),
 cell('RRR', 'sergey_p', 'Сергей Попов', 'partner', 'Начальный', 0, 0, [0, 0], [0, 0], true),
 cell('LLLL', 'marina_k', 'Марина Крылова', 'partner', 'Профи', 0, 0, [0, 0], [0, 0], true),
];
export const formatPoints = formatValue;
export const activityLabel = c => c.deadline || (c.login===profileInitialData.personal.login&&ownerActivityLabel(c.state)) || ({partner: 'Активна до 02.03.2027', grace: 'Льготное окно до 12.11', frozen: 'Заморожен с 01.11.2026', client: 'Клиент', blocked:'Заблокирован', inactive:'Неактивна', inheritance:'Оформляется наследство', deactivated: 'Деактивирована с 01.10.2026'})[c.state];
export const legLabel = path => !path ? 'Ваша ячейка' : path[0] === 'L' ? 'Левая нога' : 'Правая нога';
export function outermost(side,cells=genealogyCells) {return cells.filter(c => c.path && [...c.path].every(s => s === side)).sort((a,b) => b.path.length - a.path.length)[0]||cells[0];}

// Stage 2 fixtures. Sponsor links are explicit; a binary parent is not a sponsor.
export const ownerSponsor={name:'Мария Крылова',phone:'+7 000 000-00-01',photo:{src:demoPortraits,size:'711.11% 533.33%',position:'79.09% 20.51%'}};
const sponsors = {
 '': ownerSponsor,
 L: {login:'alexandra92', path:''}, R: {login:'alexandra92', path:''},
 LL: {login:'anna_m', path:'L'}, LR: {login:'alexandra92', path:''},
 RL: {login:'external_sponsor'}, RR: {login:'Компания Virena', isCompany:true},
 LLL: {login:'alexandra92', path:''}, LRL: {login:'anna_m', path:'L'},
 RLL: {login:'external_sponsor'}, RRR: {login:'alexandra92', path:''},
 LLLL: {login:'alexandra92', path:''},
};
// Project the permitted response before rendering. Backend must enforce this too.
export function participantDetails(cell, ownerLogin=profileInitialData.personal.login) {
 const own=cell.path==='';
 const sponsor=cell.sponsor||sponsors[cell.path];
 const canSeeContacts=!own && cell.personal && sponsor?.path==='' && sponsor.login===ownerLogin;
 const canSeePersonal=own || canSeeContacts;
 const location=[cell.country,cell.city].filter(Boolean);
 return {
  ...cell, name:canSeePersonal?cell.name:'', personal:canSeeContacts, own,
  sponsor, registeredAt:displayDay(cell.registered), placedAt:cell.placed||'—',
  location:canSeePersonal&&location.length?location.join(', '):null,
  contacts:canSeeContacts?{email:cell.email,phone:cell.phone,messenger:cell.messenger,language:cell.language,birthday:cell.birthday}:null,
 };
}

// CSS viewports into the existing synthetic portrait sheet; no new generation.
genealogyCells.find(c=>c.path==='L').photo={src:demoPortraits,size:'833.33% 625%',position:'21.16% 56.94%'};
genealogyCells.find(c=>c.path==='R').photo={src:demoPortraits,size:'581.82% 436.36%',position:'57.55% 79.73%'};
