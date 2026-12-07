const assert = require('node:assert/strict');
const templates = require('../game/practice-templates.js');

const expected={
  training:[20,{health:8,presence:2}],
  walk:[10,{health:4}],
  'balanced-food':[10,{health:4}],
  recovery:[10,{health:3,presence:2}],
  meditation:[10,{presence:4,creative:2}],
  'self-care':[10,{presence:4}],
  'work-task':[20,{work:8}],
  'important-finish':[40,{work:12}],
  'creative-practice':[20,{creative:8}],
  'creative-work':[35,{creative:12}],
  skill:[20,{study:8}],
  reading:[10,{study:4,creative:1}],
  learning:[15,{study:6}],
  communication:[10,{publicity:4}],
  'public-work':[20,{publicity:6,creative:2}],
  cooking:[20,{infrastructure:6,health:2}],
  'meal-prep':[30,{infrastructure:10,health:3}],
  housework:[10,{infrastructure:4}],
  'home-setup':[20,{infrastructure:6,presence:2}]
};
const starting=templates.starter();
assert.equal(new Set(starting.map(p=>p.housePrimary)).size,7);
assert.equal(new Set(starting.map(p=>p.id)).size,19);
assert.deepEqual(Object.fromEntries(starting.map(p=>[p.id,[p.rewardRecipe.gold,p.rewardRecipe.materials]])),expected);
assert.ok(starting.every(p=>p.rhythm.type==='soft'&&p.rewardRecipe.mode==='fixed'&&p.rewardRecipe.completion));
assert.ok(starting.every(p=>!p.creativeLineId&&!p.rewardRecipe.effects&&!p.rewardRecipe.experience));
assert.equal(templates.create('meal-prep').rewardRecipe.dailyGroup,templates.create('cooking').rewardRecipe.dailyGroup);
assert.deepEqual(templates.create('meal-prep').metrics,['Дней запаса']);
for(const id of ['training','walk','balanced-food','recovery','cooking','meal-prep'])assert.ok(templates.create(id).rewardRecipe.sensitive);
const one=templates.create('skill','test-one'),two=templates.create('skill','test-two');
one.rewardRecipe.materials.study=42;one.name='Мой навык';one.metrics.push('Минут');
assert.equal(one.templateId,two.templateId);
assert.notEqual(one.id,two.id);
assert.equal(two.rewardRecipe.materials.study,8);
assert.equal(templates.create('skill','test-three').name,'Развитие навыка');
assert.deepEqual(two.metrics,[]);
assert.equal(templates.create('constructor'),null);
console.log('PASS: 19 universal practices, 7 Houses, daily safeguards, and separate editable copies');
const vitamins=templates.create('vitamins');
assert.equal(vitamins.name,'Витамины');
assert.deepEqual(vitamins.checkItems,['Витамин А','Омега','Магний']);
assert.deepEqual(vitamins.variants,[]);
assert.equal(vitamins.rewardRecipe.mode,'checklist');
assert.equal(vitamins.rewardGold,0);
assert.ok(!starting.some(p=>p.id==='vitamins'),'Example is opt-in');
