const assert=require('node:assert/strict');
const {houses,buildings}=require('../game/catalog.js');
const {planBuild,commitBuild,readWorld}=require('../game/economy.js');
const at='2026-12-04T08:30:00Z', key='rpg-life-v4';
const old={wallet:{gold:80,diamonds:4},houseResources:{work:7,infrastructure:4,study:3},
  practices:[{id:'sample'}],houseResourceLedger:[{sourceLogId:'sample',granted:{work:2}}],
  currencyLedger:[{ledgerKey:'practice:sample',gold:25}]};
const original=JSON.stringify(old);
assert.equal(Object.keys(houses).length,7);
assert.equal(Object.keys(buildings).length,11);
assert.equal(readWorld(old).version,1); assert.equal(JSON.stringify(old),original);
const forge=planBuild(old,{id:'smithy',at});
assert.equal(forge.ok,true); assert.equal(forge.next.wallet.gold,40); assert.equal(forge.next.wallet.diamonds,4);
assert.equal(forge.next.houseResources.work,4); assert.equal(forge.next.world.buildings.smithy.level,1);
assert.deepEqual(forge.next.houseResourceLedger,old.houseResourceLedger);
assert.equal(forge.next.currencyLedger.at(-1).gold,-40);
assert.equal(JSON.stringify(old),original);
assert.equal(planBuild(forge.next,{id:'smithy',at}).reason,'already-built');
assert.equal(planBuild(forge.next,{id:'pantry',at}).reason,'prerequisite');
assert.equal(planBuild(forge.next,{id:'cartography',at}).ok,true,'Both routes can eventually coexist');
assert.equal(planBuild({...old,wallet:{gold:0}},{id:'smithy',at}).reason,'insufficient-resources');
assert.equal(planBuild({...old,world:{version:2}},{id:'smithy',at}).reason,'unknown-world-save');
assert.equal(planBuild(old,{id:'__proto__',at}).reason,'invalid-command');
let value=original,fail=false,writes=0;
const storage={getItem:k=>{assert.equal(k,key);return value},setItem:(k,v)=>{assert.equal(k,key);if(fail)throw Error('quota');value=v;writes++}};
assert.equal(commitBuild(storage,key,'stale',{id:'smithy',at}).reason,'stale-snapshot');
fail=true; assert.equal(commitBuild(storage,key,original,{id:'smithy',at}).reason,'storage-error');
assert.equal(value,original); assert.equal(writes,0);
fail=false; assert.equal(commitBuild(storage,key,original,{id:'smithy',at}).ok,true);
assert.equal(JSON.parse(value).world.buildings.smithy.level,1);
assert.equal(commitBuild(storage,key,value,{id:'smithy',at}).reason,'already-built'); assert.equal(writes,1);
console.log('PASS: shared balances, preserved history, prerequisites, stale snapshots, duplicate purchases, schema version and quota failure.');

const {reconcilePractice}=require('../game/economy.js');
const seeded={wallet:{gold:40,diamonds:2},houseResources:{work:3},
  practiceLogs:[{id:'earned-here',rewardGoldGranted:40}],
  houseResourceLedger:[{sourceLogId:'earned-here',granted:{work:3}}],
  currencyLedger:[{ledgerKey:'practice:earned-here',kind:'practice',gold:40}]};
const built=planBuild(seeded,{id:'smithy',at}).next;
assert.ok(readWorld(built));
const stripped={...built,practiceLogs:[],currencyLedger:built.currencyLedger.filter(x=>x.kind!=='practice')};
const adjusted=reconcilePractice(built,stripped,at);
assert.equal(adjusted.wallet.gold,0); assert.equal(adjusted.houseResources.work,0);
assert.deepEqual(adjusted.houseResourceLedger,[]);
assert.deepEqual(adjusted.world.corrections,{gold:40,work:3});
assert.equal(adjusted.world.buildings.smithy.level,1);
assert.ok(readWorld(adjusted));
assert.deepEqual(reconcilePractice(adjusted,structuredClone(adjusted),at),adjusted,'saving twice does not double charge');
const gained={...adjusted,wallet:{gold:18,diamonds:2},houseResources:{work:4},
  practiceLogs:[{id:'new-earning',rewardGoldGranted:18}],
  houseResourceLedger:[{sourceLogId:'new-earning',granted:{work:4}}]};
const paid=reconcilePractice(adjusted,gained,at);
assert.deepEqual(paid.world.corrections,{gold:22});
assert.deepEqual(paid.wallet,{gold:0,diamonds:2});
assert.equal(paid.houseResources.work,1);
assert.equal(paid.world.buildings.smithy.level,1);
assert.ok(readWorld(paid));
assert.equal(readWorld({...paid,currencyLedger:[]}),null,'no building without its receipt');
assert.equal(readWorld({...paid,currencyLedger:[...paid.currencyLedger,...paid.currencyLedger]}),null,'reject duplicate receipts');
assert.equal(readWorld({...paid,world:{...paid.world,corrections:{gold:23}}}),null,'validate entries against the current adjustment total');
assert.equal(readWorld({...paid,world:{...paid.world,buildings:{smithy:{level:2,at}}}}),null);
const oldWithNoWorld={...seeded,practiceLogs:[],wallet:{gold:0,diamonds:2}};
assert.equal(reconcilePractice(seeded,oldWithNoWorld,at),oldWithNoWorld,'old personal saves unchanged');
console.log('PASS: removing a practice does not demolish buildings or overdraw; later awards pay down only that resource; tampered world rejected.');

const {planExplore}=require('../game/economy.js');
const routeSeed={...old,wallet:{gold:80,diamonds:4},houseResources:{work:7,study:3}};
const bridge=planBuild(routeSeed,{id:'smithy',at}).next;
assert.equal(planExplore(bridge,{id:'old-road',path:'cartography',at}).reason,'prerequisite');
const trail=planBuild(bridge,{id:'cartography',at});
assert.equal(trail.ok,true);
const travelled=planExplore(trail.next,{id:'old-road',path:'cartography',at});
assert.equal(travelled.ok,true);
assert.deepEqual(travelled.next.wallet,trail.next.wallet);
assert.equal(travelled.next.world.characters[0],'cartographer');
assert.equal(planExplore(travelled.next,{id:'old-road',path:'smithy',at}).reason,'already-explored');
assert.ok(readWorld(JSON.parse(JSON.stringify(travelled.next))));
assert.equal(readWorld({...travelled.next,world:{...travelled.next.world,characters:[]}}),null);
console.log('PASS: both routes can coexist, research yields one persistent find with no currency grant.');
const {planCraft,planExhibit}=require('../game/economy.js');
const museumSeed={...old,wallet:{gold:120,diamonds:4},houseResources:{infrastructure:12}};
let candidate=museumSeed;
for(const id of ['homestead','pantry','workshop','pond']){const c=planBuild(candidate,{id,at});assert.equal(c.ok,true);candidate=c.next;}
assert.equal(planExplore(candidate,{id:'junction',path:'workshop',at}).reason,'missing-tool');
const crafted=planCraft(candidate,at);assert.equal(crafted.ok,true);
assert.equal(planCraft(crafted.next,at).reason,'already-crafted');assert.deepEqual(crafted.next.wallet,candidate.wallet);
const trip=planExplore(crafted.next,{id:'junction',path:'workshop',at});assert.equal(trip.ok,true);
const firstExhibit=planExhibit(trip.next,'junction',at);assert.equal(firstExhibit.ok,true);
const pondTrip=planExplore(firstExhibit.next,{id:'pond-shore',path:'pond',at});
const secondExhibit=planExhibit(pondTrip.next,'pond-shore',at);
assert.deepEqual(secondExhibit.next.world.trophies,['pond-shore']);
assert.deepEqual(secondExhibit.next.world.sites,['junction','pond-shore']);
assert.ok(readWorld(JSON.parse(JSON.stringify(secondExhibit.next))));
assert.equal(readWorld({...secondExhibit.next,world:{...secondExhibit.next.world,trophies:['wrong-id']}}),null);
console.log('PASS: workshop crafts one useful tool; pantry displays and swaps finds without spending or duplicating them.');
const {planUpgrade}=require('../game/economy.js');
for(const [id,prerequisite,finalSite] of [['greenhouse','glass-orchard','frost-garden'],['smithy','old-road','floodgate'],['signalTower','lantern-inlet','mist-isle']]){
 const cfg=buildings[id], foundation={...old,wallet:{gold:500,diamonds:4},houseResources:{[cfg.house]:20}};
 let scenario=foundation;
 if(cfg.requires)scenario=planBuild(scenario,{id:cfg.requires,at}).next;
 scenario=planBuild(scenario,{id,at}).next;
 assert.equal(planUpgrade(scenario,{id,at}).reason,'prerequisite');
 assert.equal(planExplore(scenario,{id:finalSite,path:id,at}).reason,'prerequisite');
 scenario=planExplore(scenario,{id:prerequisite,path:id,at}).next;
 assert.ok(readWorld(JSON.parse(JSON.stringify(scenario))),'previous-format stage-one snapshots are accepted unchanged');
 assert.equal(planUpgrade({...scenario,wallet:{gold:0,diamonds:4}},{id,at}).reason,'insufficient-resources');
 const outcome=planUpgrade(scenario,{id,at});
 assert.equal(outcome.ok,true);
 assert.equal(outcome.next.world.buildings[id].level,2);
 assert.equal(outcome.next.wallet.diamonds,4);
 assert.equal(scenario.wallet.gold-outcome.next.wallet.gold,outcome.operation.cost.gold);
 assert.equal(planUpgrade(outcome.next,{id,at}).reason,'already-upgraded');
 assert.equal(readWorld({...outcome.next,currencyLedger:outcome.next.currencyLedger.slice(0,-1)}),null);
 const final=planExplore(outcome.next,{id:finalSite,path:id,at});
 assert.ok(final.ok&&readWorld(JSON.parse(JSON.stringify(final.next))));
 assert.deepEqual(final.next.wallet,outcome.next.wallet);
}
console.log('PASS: three durable improvements from existing saves, real single spending, three gated expeditions.');
const {planProject}=require('../game/economy.js');
const {projects,materials}=require('../game/catalog.js');
assert.equal(Object.keys(materials).length,7);
assert.equal(new Set(Object.values(materials).map(x=>x.icon)).size,7);
assert.deepEqual(new Set(Object.values(projects).flatMap(x=>Object.keys(x.cost))),new Set(Object.keys(houses)));
for(const [id,spec] of Object.entries(projects)){
 const stock=Object.fromEntries(Object.keys(houses).map(k=>[k,20]));
 let snapshot={...old,wallet:{gold:500,diamonds:4},houseResources:stock};
 assert.equal(planProject(snapshot,{id,at}).reason,'prerequisite');
 for(const building of spec.requires){
  const first=buildings[building].requires;
  if(first&&!snapshot.world?.buildings[first])snapshot=planBuild(snapshot,{id:first,at}).next;
  snapshot=planBuild(snapshot,{id:building,at}).next;
 }
 const source=spec.requires[0], required=Object.keys(spec.cost)[0];
 assert.equal(planExplore(snapshot,{id:spec.site,path:source,at}).reason,'project-locked');
 const short={...snapshot,houseResources:{...snapshot.houseResources,[required]:0}};
 const before=JSON.stringify(short);
 assert.equal(planProject(short,{id,at}).reason,'insufficient-resources');
 assert.equal(JSON.stringify(short),before);
 const completed=planProject(snapshot,{id,at});assert.ok(completed.ok);
 assert.equal(completed.next.wallet.gold,snapshot.wallet.gold-spec.gold);
 for(const [house,quantity] of Object.entries(spec.cost))assert.equal(completed.next.houseResources[house],snapshot.houseResources[house]-quantity);
 assert.equal(planProject(completed.next,{id,at}).reason,'already-project');
 const visited=planExplore(completed.next,{id:spec.site,path:source,at});
 assert.ok(visited.ok&&readWorld(JSON.parse(JSON.stringify(visited.next))));
 assert.deepEqual(visited.next.wallet,completed.next.wallet);
}
console.log('PASS: seven distinctly named resources, three optional cross-house projects, atomic spending and unlocks.');
