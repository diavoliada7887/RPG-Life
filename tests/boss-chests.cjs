const assert=require('node:assert/strict');
const chest=require('../game/boss-chests.js');
const catalog=require('../game/catalog.js');

function rng(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/0x100000000);
}
const groups={gray:[1,2,1],green:[2,3,2],blue:[3,4,2],purple:[4,6,2],gold:[6,8,3],epic:[4,6,2]};
const seen=new Set();
for(const [rank,[lo,hi,n]] of Object.entries(groups)){
  const rolls=new Set(), random=rng(6184);
  for(let i=0;i<200;i++){
    const result=chest.draw(rank,random);
    assert.equal(result.rank,rank==='epic'?'purple':rank);
    assert.ok(chest.rarePool.includes(result.rare));
    assert.ok(result.materials[result.rare]>0);
    const entries=Object.entries(result.materials);
    const total=entries.reduce((a,[key,q])=>{assert.ok(Object.hasOwn(catalog.materials,key));seen.add(key);assert.ok(Number.isInteger(q)&&q>0);return a+q},0);
    assert.equal(entries.length,n);assert.ok(total>=lo&&total<=hi);
    rolls.add(JSON.stringify(result));
  }
  assert.ok(rolls.size>2,rank+' chest contains multiple possible rewards');
}
assert.deepEqual([...seen].sort(),Object.keys(catalog.materials).sort());
assert.equal(chest.draw('constructor',()=>0).rank,'gray');
assert.throws(()=>chest.draw('gold',()=>1),/Random sample/);
assert.deepEqual(chest.receiptItems({version:1,materials:{study:2,work:123,bad:7},rare:'study'}),[{key:'study',label:'Мнемокристалл',quantity:2,rare:true}]);

const date='2026-12-04';
const old={id:'old',title:'Прошлая победа',run:1,victoryConfirmed:true,victoryRewardClaimed:true,status:'defeated',victoryHistory:[{run:1,date:'2026-09-10'}]};
const b={id:'new',title:'Контракт недели',rank:'gold',run:1,rewardGold:6,rewardDiamonds:2,status:'active',stages:[{total:5,done:5}],microtasks:[{done:true}],final:[{done:true}],victoryHistory:[]};
const initial={bosses:[old,b],achievements:[],wallet:{gold:11,diamonds:1},houseResources:{study:2,infrastructure:3},other:{passThrough:true}};
const original=JSON.stringify(initial);
const award=chest.planVictory(initial,b.id,1,date,'achievement-one',()=>0);
assert.ok(award.ok);
assert.equal(JSON.stringify(initial),original,'a failed storage write can leave original snapshot untouched');
assert.deepEqual(award.snapshot.wallet,{gold:17,diamonds:3});
assert.deepEqual(award.snapshot.houseResources,{study:6,infrastructure:3,health:1,presence:1});
assert.deepEqual(award.snapshot.bosses[0],old);
assert.equal(award.snapshot.bosses[1].victoryConfirmed,true);
assert.deepEqual(award.snapshot.bosses[1].victoryHistory[0].chest,award.chest);
assert.equal(award.snapshot.achievements.length,1);
assert.deepEqual(award.snapshot.other,initial.other);
const reopened=JSON.parse(JSON.stringify(award.snapshot));
const noRoll=()=>{throw new Error('Already confirmed or unfinished must not roll')};
assert.equal(chest.planVictory(reopened,b.id,1,date,'again',noRoll).ok,false);
assert.equal(chest.planVictory(initial,old.id,1,date,'retroactive',noRoll).ok,false);
assert.equal(chest.planVictory({
  ...initial,bosses:[{...b,final:[{done:false}]}]
},b.id,1,date,'unfinished',noRoll).ok,false);
assert.equal(chest.planVictory({
  ...initial,bosses:[{...b,status:'sleeping'}]
},b.id,1,date,'sleeping',noRoll).ok,false);
const paid=chest.planVictory({...initial,bosses:[{...b,victoryRewardClaimed:true}]},b.id,1,date,'legacy-paid',noRoll);
assert.equal(paid.chest,null);assert.deepEqual(paid.snapshot.wallet,initial.wallet);
assert.deepEqual(paid.snapshot.houseResources,initial.houseResources);
const nextRun={...reopened,bosses:[old,{...reopened.bosses[1],run:2,status:'active',victoryConfirmed:false,victoryRewardClaimed:false}]};
assert.equal(chest.planVictory(nextRun,b.id,1,date,'stale-run',noRoll).ok,false);
const repeat=chest.planVictory(nextRun,b.id,2,date,'achievement-two',()=>0.99);
assert.equal(repeat.ok,true);
assert.deepEqual(chest.recent(repeat.snapshot.bosses[1]).map(row=>row.run),[2,1]);
assert.deepEqual(repeat.snapshot.bosses[1].victoryHistory[0].chest,award.chest);
assert.notDeepEqual(repeat.chest,award.chest);
console.log('PASS: ranked random chests, rare drop, currency unchanged in existing protocol, atomic candidate, historical and retry guards, independent next runs.');
