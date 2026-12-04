const assert=require('node:assert/strict');
const {houses,buildings,projects,upgrades}=require('../game/catalog.js');
const {applyNewLogs}=require('../game/practice-recipes.js');
const E=require('../game/economy.js');
const config={
 health:[20,{health:8,presence:2}],presence:[10,{presence:4,creative:3}],
 work:[30,{work:8,study:4}],creative:[25,{creative:8,study:2}],
 study:[20,{study:8,publicity:2}],publicity:[15,{publicity:5,creative:3}],
 infrastructure:[30,{infrastructure:10,health:3}]
};
const keys=Object.keys(houses);
const practices=keys.map(id=>({id,name:houses[id],rewardRecipe:{version:1,mode:id==='study'?'minutes':'fixed',
 metric:'Минут',unitSize:id==='study'?30:1,gold:config[id][0],materials:config[id][1],sensitive:id==='health'}}));
const policies=[
 ['Движение',5,['health','health','health','presence','infrastructure','health']],
 ['Работа',6,['work','work','work','study','work','infrastructure']],
 ['Учёба',5,['study','study','study','study','publicity','creative']],
 ['Творчество',6,['creative','creative','creative','study','publicity','creative']],
 ['Дом',5,['infrastructure','infrastructure','infrastructure','presence','health','infrastructure']],
 ['Равномерно',7,keys],
 ['Нерегулярно',2,['infrastructure','study','work','presence','creative','health','publicity']]
];
const milestones=[7,30,90,365];
function run(weekly,weights){
 let s={practices,practiceLogs:[],wallet:{gold:0,diamonds:0},houseResources:Object.fromEntries(keys.map(k=>[k,0])),currencyLedger:[],houseResourceLedger:[]};
 let first=0,firstAdvanced=0,i=0;
 const results=[];
 for(let day=1;day<=365;day++){
  const at=new Date(Date.UTC(2026,0,day)).toISOString(),date=at.slice(0,10);
  const hits=Math.floor(day*weekly/7)-Math.floor((day-1)*weekly/7);
  for(let n=0;n<hits;n++){
   const k=weights[i++%weights.length];
   s=applyNewLogs(s,{...s,practiceLogs:[...s.practiceLogs,{id:'sim-'+i,practiceId:k,date,metrics:{Минут:30}}]},at);
  }
  for(const id of Object.keys(buildings)){
   const built=E.planBuild(s,{id,at});
   if(built.ok){s=built.next;if(!first)first=day;}
  }
  for(const spec of Object.values(upgrades)){
   const site=spec.requiresSite,id=Object.entries(upgrades).find(([,v])=>v===spec)[0];
   const found=E.planExplore(s,{id:site,path:id,at});if(found.ok)s=found.next;
   const built=E.planUpgrade(s,{id,at});if(built.ok){s=built.next;if(!firstAdvanced)firstAdvanced=day;}
  }
  for(const id of Object.keys(projects)){
   const p=E.planProject(s,{id,at});if(p.ok){s=p.next;if(!firstAdvanced)firstAdvanced=day;}
  }
  if(milestones.includes(day)){
   const w=s.world;results.push([Object.keys(w?.buildings||{}).length,
    (w?.operations||[]).filter(o=>['upgrade','project'].includes(o.type)).length]);
  }
  assert.ok(s.wallet.gold>=0&&Object.values(s.houseResources).every(x=>x>=0));
 }
 return {first,firstAdvanced,results,s};
}
console.log('# Баланс рецептов: семь синтетических профилей');
console.log('\nПрогон использует работающий движок рецептов и строительства, начальный баланс ноль. Расписание условное, цены не меняются по ходу. Торговля не симулируется: нужна для гибкости, а не для прибыли. Нули в таблице не означают, что игроку нужно менять образ жизни.');
console.log('\n| Профиль | Записей/нед. | Первая стройка, день | Первое улучшение или проект | 7 дн. | 30 дн. | 90 дн. | 365 дн. |\n|---|---:|---:|---:|---:|---:|---:|---:|');
for(const [label,weekly,weights] of policies){
 const r=run(weekly,weights);
 console.log('| '+[label,weekly,r.first||'—',r.firstAdvanced||'—',...r.results.map(([a,b])=>a+' зд. / '+b+' продв.')].join(' | ')+' |');
}
console.log('\nУ продвинутых сооружений есть альтернативы. Если материал никогда не начисляется, рецепты с ним не собираются напрямую; Маяк даёт убыточный запасной обмен. Улучшения и проекты не нужны для первой стройки в каждом Владении.');
