const assert=require('node:assert/strict');
const M=require('../game/character-migration.js');
const R=require('../runtime/local-restore.js');
const W=require('../game/economy.js');
const P=require('../game/practice-recipes.js');

const existingRecipe={version:1,mode:'minutes',metric:'Минут',unitSize:30,gold:12,
  materials:{study:5},effectDays:14,effects:{calm:3},experience:{study:3}};
const source={
  practices:[
    {id:'training-custom',name:'Моя тренировка',branches:{health:10,presence:5,work:3},
      rhythm:{type:'timesWeek',value:3},metrics:['Минут'],rewardGold:17.5,houseResourceRewards:{health:7,presence:2,work:99},
      variants:[{name:'Дома'}],resourceEffects:{energy:4}},
    {id:'journaling',name:'Пункты',housePrimary:'study',houseSecondary:'creative',practiceType:'checklist',checkItems:['утро','вечер']},
    {id:'own-reading',name:'Моё чтение',housePrimary:'study',rewardRecipe:existingRecipe}
  ],
  practiceLogs:[
    {id:'log-old',practiceId:'training-custom',date:'2026-09-10',metrics:{Минут:26},
      rewardGoldGranted:11,houseResourceGranted:{health:1},
      recipeAward:{version:1,units:1,gold:11,materials:{health:1},effects:{energy:6}}}
  ],
  creativeLines:[{id:'my-line',title:'Мой дневник'}],
  creativeLogs:[{id:'first-entry',lineId:'my-line',date:'2026-09-03',note:'Первая запись'}],
  creativePractices:[],
  bosses:[{id:'boss-done',title:'Контракт',status:'defeated',victoryDate:'2026-10-12',deadline:'2026-08-01'}],
  bossHitLog:[{id:'hit1',bossId:'boss-done',at:'2026-09-04T10:01:00Z'}],
  projects:[{id:'planned',title:'Замысел',startDate:'2026-01-01'}],
  states:[{id:'old-state',type:'buff',inspiration:2,calm:5}],
  campaigns:[{id:'calbank',title:'Мой банк',baseDone:14,total:130,transactions:[{id:'cal-1',delta:7,date:'2026-10-09'}]}],
  rewards:[{id:'own-prize',title:'Книга'}],
  rewardPurchases:[],
  achievements:[{id:'a',title:'Начало'}],
  buffDefinitions:[{id:'user-buff',title:'Тихий час',practiceIds:['own-reading'],resourceEffects:{energy:5}}],
  buffClaims:[{id:'buff-1',date:'2026-09-24',gold:4}],
  wallet:{gold:80,diamonds:2},
  currencyLedger:[{id:'old-event',sourceLogId:'log-old',date:'2026-09-10',gold:11}],
  houseResources:{health:3,presence:3},
  houseResourceLedger:[{id:'old-material',sourceLogId:'log-old',date:'2026-09-10',granted:{health:1}}],
  resources:{energy:5,calm:2},
  dayMemories:{'2026-09-02':'Дневник'},
  periodReports47:[{id:'report',entries:[]}],
  unknownFutureField:{ordered:['Юля','Оля'],count:0}
};
const wrap=(state)=>JSON.stringify({kind:'rpg-life-local-backup',version:1,exportedAt:'2026-12-04T07:39:43.143Z',state},null,2);
const raw=wrap(source);
const {candidate,report,alreadyMigrated,label,exportedAt}=M.inspect(raw);
assert.equal(label,'Локальная копия RPG Life');
assert.equal(exportedAt,'2026-12-04T07:39:43.143Z');
assert.equal(wrap(source),raw,'original bytes unchanged');
assert.equal(alreadyMigrated,false);
assert.equal(report.practicesConverted,2);
assert.equal(report.counts.practiceLogs,1);
assert.equal(report.counts.calorieTransactions,1);
assert.equal(report.firstRecordDate,'2026-09-02');
assert.deepEqual(candidate.characterLegacy,{version:1,title:'Основатель',firstRecordDate:'2026-09-02'});
assert.deepEqual(candidate.practices[0].rewardRecipe,{version:1,mode:'fixed',gold:18,materials:{health:7,presence:2}});
assert.deepEqual(candidate.practices[1].rewardRecipe,{version:1,mode:'checklist',gold:0,materials:{study:1,creative:1}});
assert.deepEqual(candidate.practices[2].rewardRecipe,existingRecipe);
assert.equal(candidate.practices[0].housePrimary,'health');
assert.equal(Object.hasOwn(candidate,'world'),false);
assert.ok(W.readWorld(candidate),'passing a character without a world unlocks an empty world without purchases');
assert.deepEqual(R.decode(wrap(candidate)).snapshot,candidate,'migrated output is accepted by the restore decoder');

for(const [key,value] of Object.entries(source)){
  if(key!=='practices')assert.deepEqual(candidate[key],value,key);
}
for(const [i,p] of source.practices.entries()){
  for(const [key,value] of Object.entries(p))assert.deepEqual(candidate.practices[i][key],value,key);
}
assert.deepEqual(M.verify(source,candidate),{ok:true,issues:[]});
for(const key of ['practiceLogs','wallet','practices','buffDefinitions','unknownFutureField','characterLegacy']){
  const tampered=structuredClone(candidate);
  delete tampered[key];
  assert.deepEqual(M.verify(source,tampered),{ok:false,issues:[key]});
}
const second=M.inspect(wrap(candidate));
assert.equal(second.alreadyMigrated,true);
assert.equal(second.report.practicesConverted,0);
assert.deepEqual(second.candidate,candidate,'migration is idempotent');
const next=P.applyNewLogs(candidate,candidate,'2026-12-04T07:40:00Z');
assert.deepEqual(next,candidate,'old log never receives extra rewards when the migrated profile is saved');
const newLog={id:'after-migration',practiceId:'training-custom',date:'2026-12-04'};
const earned=P.applyNewLogs(candidate,{...candidate,practiceLogs:[...candidate.practiceLogs,newLog]},'2026-12-04T07:40:00Z');
assert.deepEqual(earned.practiceLogs[0],source.practiceLogs[0]);
assert.equal(earned.wallet.gold,candidate.wallet.gold+18);
assert.equal(earned.houseResources.health,candidate.houseResources.health+7);
assert.equal(earned.houseResources.presence,candidate.houseResources.presence+2);
const built=W.planBuild(candidate,{id:'courtyard',at:'2026-12-04T07:43:00Z'});
assert.equal(built.ok,true);
const reused=M.inspect(wrap(built.next));
assert.equal(reused.report.hadWorld,true);
assert.deepEqual(reused.candidate,built.next);
const oldWithBuild=structuredClone(built.next);
delete oldWithBuild.characterLegacy;
assert.deepEqual(M.inspect(wrap(oldWithBuild)).candidate.world,built.next.world);
const imgSource=structuredClone(source);
imgSource.bosses[0].imageData='https://fixtures.invalid/storage/v1/object/sign/rpg-assets/example/a.png?token=synthetic.not.real';
assert.throws(()=>M.inspect(wrap(imgSource)),/картинка|адрес/);
assert.equal(M.inspect(wrap(imgSource),['https://fixtures.invalid']).candidate.bosses[0].imageData,imgSource.bosses[0].imageData);
assert.throws(()=>M.inspect('{"wallet":{}}'),/баланс/);

console.log('PASS: offline migration preserves complete synthetic snapshots and original rewards, opens a blank world without spending, keeps an existing world, validates exact differences and is idempotent.');
