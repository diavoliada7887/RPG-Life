const assert=require('node:assert/strict');
const C=require('../game/catalog.js'),E=require('../game/economy.js');
const at='2026-12-04T13:26:00.000Z';
const baseline={wallet:{gold:30000,diamonds:3},houseResources:Object.fromEntries(Object.keys(C.houses).map(k=>[k,999])),currencyLedger:[]};
let state=baseline;
assert.equal(new Set(Object.values(C.keepers).map(k=>k.house)).size,7);
assert.equal(E.readWorld(baseline).operations.length,0);
const build=id=>{if(E.readWorld(state).buildings[id])return;const r=C.buildings[id].requires;if(r)build(r);
 const step=E.planBuild(state,{id,at});assert.ok(step.ok,JSON.stringify(step));state=step.next;};
for(const [id,k] of Object.entries(C.keepers)){
 assert.equal(E.planRecruit(state,{id,at}).reason,'prerequisite');
 build(k.building);
 const site=C.sites[k.site];
 if(!state.world.sites.includes(k.site)){
  const path=site.buildings.find(b=>state.world.buildings[b])||site.buildings[0];build(path);
  const journey=E.planExplore(state,{id:k.site,path,at});assert.ok(journey.ok);state=journey.next;
 }
 const prior=structuredClone(state);
 assert.equal(E.recruited(state.world,id),false);
 assert.equal(E.planRecruit({...state,wallet:{...state.wallet,gold:0}},{id,at}).reason,'insufficient-resources');
 const plan=E.planRecruit(state,{id,at});
 assert.ok(plan.ok);assert.deepEqual(state,prior);
 assert.equal(plan.next.wallet.gold,prior.wallet.gold-k.cost.gold);
 assert.equal(plan.next.wallet.diamonds,prior.wallet.diamonds);
 assert.equal(plan.next.houseResources[k.house],prior.houseResources[k.house]-k.cost.material);
 assert.deepEqual(plan.next.world.characters,prior.world.characters);
 assert.ok(E.recruited(E.readWorld(plan.next),id));
 assert.equal(E.planRecruit(plan.next,{id,at}).reason,'already-recruited');
 const bad=structuredClone(plan.next);bad.currencyLedger.at(-1).materialCharges[k.house]++;
 assert.equal(E.readWorld(bad),null);
 state=plan.next;
}
assert.equal(state.world.operations.filter(o=>o.type==='recruit').length,7);
console.log('PASS: all seven optional keepers, previous discoveries, prerequisites, affordability, exact charges, receipt replay, no duplicate; old worlds load.');
