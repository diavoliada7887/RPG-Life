const assert=require('node:assert/strict');
const {houses,buildings}=require('../game/catalog.js');
const {planBuild}=require('../game/economy.js');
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
 let logged=0,first=null,estate=null,all=null, need='';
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
   for(const id of priority){
     const x=planBuild(snapshot,{id,at});
     if(!x.ok){if(x.reason!=='already-built')need=x.reason;continue;}
     snapshot=x.next;
   }
   const purchased=Object.keys(snapshot.world?.buildings||{});
   if(purchased.length&&first===null)first=day;
   if(purchased.filter(id=>buildings[id].house==='infrastructure').length===5&&estate===null)estate=day;
   if(purchased.length===priority.length&&all===null)all=day;
   assert.ok(snapshot.wallet.gold>=0&&Object.values(snapshot.houseResources).every(v=>v>=0));
   if(horizons.includes(day))result.push({day,logged,buildings:purchased.length,gold:snapshot.wallet.gold});
 }
 return {first,estate,all,result,need};
}
console.log('# Баланс игрового мира: сценарии, не прогноз');
console.log('\nМодель проверяет текущий каталог. Профили синтетические: 2, 6 и 14 записей в неделю, 8/12/18 золотых и 1/1/2 материала за запись; вариант с накоплениями начинает со 100 золотых. Материал начисляется основному Владению, Усадьба получает треть действий (3 из 9); вариант «сначала Усадьба» меняет порядок, а не число действий. Из начисленного золота 20% уходит на персональные награды. Исследования не печатают золото. Не учитываются алмазы, второе Владение, бафы, удаление записей и изменение привычек.');
console.log('\n| Профиль | Первый объект, день | Все 5 в Усадьбе, день | Все 11, день | 7 дн. | 30 дн. | 90 дн. | 365 дн. |\n|---|---:|---:|---:|---:|---:|---:|---:|');
for(const p of profiles){const x=simulate(p);console.log('| '+[p.name,x.first??'—',x.estate??'—',x.all??'—',...x.result.map(r=>r.buildings+' зд. / '+r.gold+' зол.')].join(' | ')+' |');}
console.log('\nЭто тест предложения, а не указание пользователю делать больше. После исчерпания одиночных построек золото копится: нужны дополнительные долгосрочные необязательные цели, а не штрафы. Не увеличивать цены базового дома, пока нет реальной проверки прохождения. Вариант быстрого стенда (60 золота и 5 материалов за запись) намеренно не является балансом релиза.');
