const assert=require('node:assert/strict');
const {houses,buildings,upgrades,projects}=require('../game/catalog.js');
const {planBuild,planExplore,planUpgrade,planProject}=require('../game/economy.js');
const horizons=[7,30,90,365];
const houseKeys=Object.keys(houses);
// Deterministic hypothetical configurations, not the user's historic balances or habits.
const profiles=[
 {name:'Редкий',weekly:2,gold:8,material:1,start:0},
 {name:'Умеренный',weekly:6,gold:12,material:1,start:0},
 {name:'Активный',weekly:14,gold:18,material:2,start:0},
 {name:'С накоплениями',weekly:6,gold:12,material:1,start:100},
 {name:'Редкий, сначала Усадьба',weekly:2,gold:8,material:1,start:0,early:true}
];
const priority=['homestead','pond','pantry','greenhouse','workshop','courtyard','quietTemple','smithy','atelier','cartography','signalTower'];
// One log produces its configured rewards once; gold is shared, materials go to the
// primary House (no second House in this simulation). Twenty percent of awards are
// reserved for personal spending, not spent in the game. Production rewards are not altered.
function simulate(profile){
 const result=[], key=Object.fromEntries(houseKeys.map(id=>[id,0]));
 let snapshot={wallet:{gold:profile.start,diamonds:0},houseResources:{...key},currencyLedger:[]};
 let logged=0,first=null,estate=null,all=null,firstUpgrade=null,allUpgrades=null,firstProject=null,allProjects=null;
 for(let day=1;day<=horizons.at(-1);day++){
   const n=Math.floor(day*profile.weekly/7)-Math.floor((day-1)*profile.weekly/7);
   for(let j=0;j<n;j++){
     const order=profile.early?['infrastructure',...houseKeys,'infrastructure']:[...houseKeys,'infrastructure','infrastructure'];
     const house=order[logged++%9];
     const personal=Math.floor(logged*profile.gold/5)-Math.floor((logged-1)*profile.gold/5);
     snapshot.wallet.gold+=profile.gold-personal;
     snapshot.houseResources[house]+=profile.material;
   }
   const at=new Date(Date.UTC(2026,0,day)).toISOString();
   // Reserve enough for the planned upgrade after starting its expedition.
   for(const [id,spec] of Object.entries(upgrades)){
     if(snapshot.world?.buildings[id]?.level!==1)continue;
     const x=planExplore(snapshot,{id:spec.requiresSite,path:id,at});
     if(x.ok)snapshot=x.next;
     const y=planUpgrade(snapshot,{id,at});
     if(y.ok)snapshot=y.next;
   }
   for(const id of priority){
     const x=planBuild(snapshot,{id,at});
     if(!x.ok)continue;
     snapshot=x.next;
   }
   for(const id of Object.keys(projects)){
     const x=planProject(snapshot,{id,at});
     if(x.ok)snapshot=x.next;
   }
   const builtProjects=(snapshot.world?.operations||[]).filter(op=>op.type==='project').length;
   if(builtProjects&&firstProject===null)firstProject=day;
   if(builtProjects===Object.keys(projects).length&&allProjects===null)allProjects=day;
   const purchased=Object.keys(snapshot.world?.buildings||{});
   const improved=purchased.filter(id=>snapshot.world.buildings[id].level===2).length;
   if(improved&&firstUpgrade===null)firstUpgrade=day;
   if(improved===Object.keys(upgrades).length&&allUpgrades===null)allUpgrades=day;
   if(purchased.length&&first===null)first=day;
   if(purchased.filter(id=>buildings[id].house==='infrastructure').length===5&&estate===null)estate=day;
   if(purchased.length===priority.length&&all===null)all=day;
   assert.ok(snapshot.wallet.gold>=0&&Object.values(snapshot.houseResources).every(v=>v>=0));
   if(horizons.includes(day))result.push({day,logged,buildings:purchased.length,improved,builtProjects,gold:snapshot.wallet.gold});
 }
 return {first,estate,all,firstUpgrade,allUpgrades,firstProject,allProjects,result};
}
console.log('# Баланс игрового мира: сценарии, не прогноз');
console.log('\nМодель проверяет текущий каталог. Профили синтетические: 2, 6 и 14 записей в неделю, 8/12/18 золотых и 1/1/2 материала за запись; вариант с накоплениями начинает со 100 золотых. Материал начисляется основному Владению, Усадьба получает треть действий (3 из 9); вариант «сначала Усадьба» меняет порядок, а не число действий. Из начисленного золота 20% уходит на персональные награды. Исследования не печатают золото. При готовности условие улучшения выполняется на ближайшей экспедиции. Совместные проекты приобретаются после подходящих базовых зданий и при свободном остатке. Не учитываются алмазы, второе Владение, бафы, удаление записей и изменение привычек.');
console.log('\n| Профиль | Первый объект, день | Все 5 в Усадьбе, день | Все 11, день | Первое улучшение | Все 3 улучшения | Первый проект | Все 3 проекта | 7 дн. | 30 дн. | 90 дн. | 365 дн. |\n|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
for(const p of profiles){const x=simulate(p);console.log('| '+[p.name,x.first??'—',x.estate??'—',x.all??'—',x.firstUpgrade??'—',x.allUpgrades??'—',x.firstProject??'—',x.allProjects??'—',...x.result.map(r=>r.buildings+' зд. / '+r.improved+' ул. / '+r.builtProjects+' пр. / '+r.gold+' зол.')].join(' | ')+' |');}
console.log('\nЭто тест предложения, а не указание пользователю делать больше. Улучшения продлевают развитие, но конечный каталог всё равно когда-нибудь исчерпывается. Долгосрочные цели лучше добавлять добровольно, без штрафов. Не увеличивать цены базового дома, пока нет реальной проверки прохождения. Вариант быстрого стенда (60 золота и 5 материалов за запись) намеренно не является балансом релиза.');
