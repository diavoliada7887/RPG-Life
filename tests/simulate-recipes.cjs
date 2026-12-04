const assert=require('node:assert/strict');
const {houses,buildings,projects,upgrades}=require('../game/catalog.js');
const {applyNewLogs}=require('../game/practice-recipes.js');
const E=require('../game/economy.js');
const {starter}=require('../game/practice-templates.js');
const practices=starter(),keys=Object.keys(houses);
const policy=(label,weekly,...ids)=>[label,weekly,ids];
const policies=[
 policy('Движение',5,'training','walk','balanced-food','recovery','meditation'),
 policy('Работа',6,'work-task','work-task','important-finish','learning','work-task','cooking'),
 policy('Учёба',5,'skill','reading','learning','skill','communication','creative-practice'),
 policy('Творчество',6,'creative-practice','creative-practice','creative-work','reading','public-work','creative-practice'),
 policy('Дом',5,'meal-prep','housework','cooking','self-care','walk','home-setup'),
 policy('Разносторонний',7,'training','meditation','work-task','creative-practice','skill','communication','meal-prep'),
 policy('Нерегулярный',2,'meal-prep','reading','work-task','self-care','creative-practice','walk','public-work'),
 policy('Активный, весь каталог',14,...practices.map(p=>p.id)),
];
const milestones=[7,30,90,365];
function run(weekly,weights){
 let s={practices,practiceLogs:[],wallet:{gold:0,diamonds:0},houseResources:Object.fromEntries(keys.map(k=>[k,0])),currencyLedger:[],houseResourceLedger:[]};
 let first=0,firstAdvanced=0,i=0,complete=0;
 const results=[];
 for(let day=1;day<=365;day++){
  const at=new Date(Date.UTC(2026,0,day)).toISOString(),date=at.slice(0,10);
  const hits=Math.floor(day*weekly/7)-Math.floor((day-1)*weekly/7);
  for(let n=0;n<hits;n++){
   const k=weights[i++%weights.length];
   s=applyNewLogs(s,{...s,practiceLogs:[...s.practiceLogs,{id:'sim-'+i,practiceId:k,date,metrics:{'Дней запаса':4}}]},at);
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
  if(!complete&&Object.keys(s.world?.buildings||{}).length===Object.keys(buildings).length&&
    (s.world?.operations||[]).filter(o=>['upgrade','project'].includes(o.type)).length===Object.keys(upgrades).length+Object.keys(projects).length)complete=day;
  if(milestones.includes(day)){
   const w=s.world;results.push([Object.keys(w?.buildings||{}).length,
    (w?.operations||[]).filter(o=>['upgrade','project'].includes(o.type)).length]);
  }
  assert.ok(s.wallet.gold>=0&&Object.values(s.houseResources).every(x=>x>=0));
 }
 return {first,firstAdvanced,complete,results,s};
}
console.log('# Баланс рецептов: стартовый каталог практик');
console.log('\nПрогон использует работающий движок рецептов и строительства, начальный баланс ноль. Расписание условное; записи, выплаты и цены берутся из действующих каталогов. Покупаем всё, что становится доступно, без накопления под отдельную цель. Торговля не симулируется: нужна для гибкости, а не для прибыли. Нули в таблице не означают, что игроку нужно менять образ жизни.');
console.log('\n| Профиль | Записей/нед. | Первая стройка, день | Первое улучшение или проект | 7 дн. | 30 дн. | 90 дн. | 365 дн. | Вся стройка, день |\n|---|---:|---:|---:|---:|---:|---:|---:|---:|');
for(const [label,weekly,weights] of policies){
 const r=run(weekly,weights);
 console.log('| '+[label,weekly,r.first||'—',r.firstAdvanced||'—',...r.results.map(([a,b])=>a+' зд. / '+b+' продв.'),r.complete||'—'].join(' | ')+' |');
}
console.log('\nУ продвинутых сооружений есть альтернативы. Если материал никогда не начисляется, рецепты с ним не собираются напрямую; Маяк даёт убыточный запасной обмен. Улучшения и проекты не нужны для первой стройки в каждом Владении.');
