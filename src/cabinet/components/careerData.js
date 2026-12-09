import {AS_OF,financeSnapshot} from './financeData.js';

// TES-391: cumulative closed cycles and the deadline counted from the previous rank.
export const careerLevels=[
 [1,'1 день после получения статуса'],[15,'1 месяц'],[30,'1,5 месяца'],[60,'2 месяца'],
 [150,'4 месяца'],[300,'6 месяцев'],[600,'9 месяцев'],[1500,'2 года'],[3000,'3 года'],
];
export const careerIntents=['ready','new','earned','max','frozen','grace','no-package','overdue'].map(state=>'career-'+state);
export const firstRankGift='Закройте первый цикл к утреннему расчёту после получения статуса, чтобы получить обучающий курс, доступ в специальный чат и стартовый набор.';

// Scenario dates and rank history are examples relative to the finance snapshot, pending the rank API.
const milestones={
 ready:{rank:3,steps:financeSnapshot.steps,earnedOn:'2026-09-24',deadline:'2026-11-24'},
 overdue:{rank:3,steps:financeSnapshot.steps,earnedOn:'2026-09-02',deadline:'2026-11-02'},
 earned:{rank:2,steps:15,earnedOn:AS_OF,deadline:'2026-12-20'},
 new:{rank:0,steps:0,earnedOn:AS_OF,deadline:'2026-11-06'},
 max:{rank:9,steps:3000},
 'no-package':{rank:0,steps:0},
};

export function careerSnapshot({intent,member,hasPackage,ledger,invitees}){
 const state=careerIntents.includes(intent)?intent.slice(7):!hasPackage?'no-package':['frozen','grace'].includes(member)?member:'ready';
 const milestone=milestones[state]||milestones.ready;
 const {rank,earnedOn,deadline}=milestone;
 const target=careerLevels[rank]?.[0];
 const daysLeft=deadline?(Date.parse(deadline)-Date.parse(AS_OF))/86400000:null;
 const binaryCents=ledger.filter(row=>row.source==='Бинарный бонус'&&row.instant>=earnedOn+'T00:00:00+03:00').reduce((sum,row)=>sum+row.amount,0);
 const legs=['L','R'].map(side=>invitees.find(person=>person.path?.startsWith(side)&&!person.own&&person.sponsor?.path===''&&['partner','grace'].includes(person.state)&&person.rank>=rank));
 return {...milestone,state,target,daysLeft,legs,bonusCents:Math.round(binaryCents*0.05)};
}
