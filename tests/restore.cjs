const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const { decode, replace, keys, MAX } = require('../runtime/local-restore.js');

const app = fs.readFileSync(process.env.RPG_RESTORE_APP || path.join(__dirname,'..','app.js'),'utf8');
const fixture = vm.runInNewContext(app.slice(0,app.indexOf('let state='))+'\nfresh()', {crypto,RPGPracticeTemplates:require('../game/practice-templates.js')});
const json = JSON.stringify;
const clone = x=>JSON.parse(json(x));
const wrap = x=>({kind:'rpg-life-local-backup',version:1,exportedAt:'2026-12-03T08:01:00Z',state:x});
const origin='https://test-restore.supabase.co';
const sample=clone(fixture);
sample.wallet={gold:120,diamonds:4};
sample.houseResources={health:5};
sample.currencyMilestones={'old-reward':1};
sample.periodReports47=[{id:'report:week|2026-12-01',type:'week',entries:[]}];
sample.practiceLogs=[{id:'fixture-practice',practiceId:'train',date:'2026-12-03',metrics:{'Минут':28}}];
sample.creativeLogs=[{id:'creative-fixture',lineId:'sentir',type:'Письмо',date:'2026-12-03',amount:3,note:'Текст с «кавычками» и "простыми кавычками".'}];
sample.bosses=[{id:'legacy-dragon',title:'Старый босс',imageData:'assets/rpg/dragon_mainquest_01.png',stages:[],final:[]}];
const earlier=json(fixture,null,2);
assert.deepEqual(decode(earlier).snapshot,clone(fixture));
assert.deepEqual(decode('\ufeff'+json(wrap(sample))).snapshot,sample);
assert.equal(decode(json(wrap(sample))).exportedAt,'2026-12-03T08:01:00Z');
assert.deepEqual(decode(json({at:'2026-12-03T10:01:00+05:00',state:sample})).snapshot,sample);
assert.deepEqual(decode(json({kind:'daily-safety-backup',version:1,createdAt:'2026-12-03T08:01:00Z',state:sample})).snapshot,sample);
assert.throws(()=>decode(json({...wrap(sample),version:2})),/Версия/);
assert.throws(()=>decode('{invalid'),/прочитать JSON/);
assert.throws(()=>decode('null'),/нет сохранения/);
assert.throws(()=>decode(json({wallet:sample.wallet,practiceLogs:sample.practiceLogs})),/полного набора/);
assert.throws(()=>decode(' '.repeat(MAX+1)),/до 4 МБ/);
assert.throws(()=>decode('я'.repeat(MAX/2+1)),/до 4 МБ/);
assert.throws(()=>decode(json({...sample,wallet:{gold:-1,diamonds:1}})),/баланс/);
assert.throws(()=>decode(json({...sample,practiceLogs:[{...sample.practiceLogs[0],date:'2026-02-31'}]})),/неверную дату/);
assert.throws(()=>decode(json({...sample,houseResources:[]})),/дополнительных настроек/);
assert.throws(()=>decode(json({...sample,bosses:[{...sample.bosses[0],stages:[null]}]})),/боссов/);
assert.throws(()=>decode(json(sample).replace('"gold":120','"gold":1e999')),/баланс/);
assert.throws(()=>decode(json(sample).replace('"health":5','"__proto__":{"unsafe":true}')),/имя поля/);
assert.throws(()=>decode(json({...sample,bosses:[{...sample.bosses[0],title:'<img src=x>'}]})),/разметка/);
assert.throws(()=>decode(json({...sample,bosses:[{...sample.bosses[0],title:'some"onmouseover=x()'}]})),/разметка/);
assert.throws(()=>decode(json({...sample,bosses:[{...sample.bosses[0],imageData:'https://outside.invalid/a.png'}]})),/внешний адрес/);
assert.throws(()=>decode(json({...sample,bosses:[{...sample.bosses[0],imageData:'data:image/svg+xml;base64,c2NyaXB0'}]})),/картинка/);
assert.equal(decode(json({...sample,bosses:[{...sample.bosses[0],imageData:'data:image/jpeg;base64,ZW1wdHk='}]})).snapshot.bosses[0].imageData,'data:image/jpeg;base64,ZW1wdHk=');
const signed=origin+'/storage/v1/object/sign/rpg-assets/test-user/bosses/fixture.png?token=abc.xyz';
assert.equal(decode(json({...sample,bosses:[{...sample.bosses[0],imageData:signed}]}),[origin]).snapshot.bosses[0].imageData,signed);

const {planBuild}=require('../game/economy.js');
const persistent=planBuild({...sample,houseResources:{health:5,work:3},currencyLedger:[]},
  {id:'smithy',at:'2026-12-03T08:01:00Z'}).next;
assert.deepEqual(decode(json(wrap(persistent))).snapshot,persistent);
assert.throws(()=>decode(json(wrap({...persistent,world:{...persistent.world,version:2}}))),/игрового мира/);
assert.throws(()=>decode(json(wrap({...persistent,currencyLedger:[]}))),/игрового мира/);

const {planUpgrade,planExplore}=require('../game/economy.js');
const stamp='2026-12-03T08:01:00Z';
const oldEstate=planBuild({...sample,wallet:{gold:405,diamonds:4},houseResources:{infrastructure:59,work:15,study:16},currencyLedger:[]},{id:'homestead',at:stamp}).next;
const plainGreenhouse=planBuild(oldEstate,{id:'greenhouse',at:stamp}).next;
const seeds=planExplore(plainGreenhouse,{id:'glass-orchard',path:'greenhouse',at:stamp}).next;
const winterGarden=planUpgrade(seeds,{id:'greenhouse',at:stamp}).next;
const frost=planExplore(winterGarden,{id:'frost-garden',path:'greenhouse',at:stamp}).next;
assert.deepEqual(decode(json(wrap(seeds))).snapshot,seeds);
assert.deepEqual(decode(json(wrap(frost))).snapshot,frost);
assert.throws(()=>decode(json(wrap({...frost,currencyLedger:frost.currencyLedger.filter(x=>x.kind!=='world-upgrade')}))),/игрового мира/);

function storage(before, rejectKey, mutateAfterSafety) {
  const values = new Map(Object.entries(before)), writes = [];
  return {values,writes,instance:new Proxy({
    getItem:k=>values.has(k)?values.get(k):null,
    removeItem:k=>values.delete(k),
    setItem(){throw Error('Do not use the cloud-patched setItem');}
  },{set(target,key,value){
    writes.push(key);
    if(key===rejectKey)throw Error('QuotaExceededError');
    values.set(key,String(value));
    if(key===keys.SAFETY&&mutateAfterSafety)values.set(keys.STATE,'other tab wrote first');
    return true;
  }})};
}
const before={[keys.STATE]:earlier,[keys.DIRTY]:'old',[keys.DIRTY_AT]:'legacy'};
const cancelled=storage(before);
decode(json(wrap(sample))); // A preview and abandoned/cancelled selection do not call replace().
assert.deepEqual(cancelled.writes,[]);
assert.equal(cancelled.values.get(keys.STATE),earlier);
const confirmed=storage(before);
replace(confirmed.instance,sample,earlier,'2026-12-03T10:00:00Z');
assert.deepEqual(confirmed.writes,[keys.SAFETY,keys.DIRTY,keys.DIRTY_AT,keys.STATE]);
assert.equal(confirmed.values.get(keys.SAFETY),earlier);
assert.deepEqual(JSON.parse(confirmed.values.get(keys.STATE)),sample);
assert.equal(confirmed.values.get(keys.DIRTY),'1');

for(const rejectKey of [keys.SAFETY,keys.DIRTY,keys.DIRTY_AT,keys.STATE]){
  const failed=storage(before,rejectKey);
  assert.throws(()=>replace(failed.instance,sample,earlier),/не заменён/);
  assert.equal(failed.values.get(keys.STATE),earlier);
  assert.equal(failed.values.get(keys.DIRTY),'old');
  assert.equal(failed.values.get(keys.DIRTY_AT),'legacy');
}
const stale=storage(before);
assert.throws(()=>replace(stale.instance,sample,'another version'),/после предпросмотра/);
assert.deepEqual(stale.writes,[]);
const raced=storage(before,null,true);
assert.throws(()=>replace(raced.instance,sample,earlier),/не заменён/);
assert.equal(raced.values.get(keys.STATE),'other tab wrote first');
const newcomer=storage({});
replace(newcomer.instance,sample,null,'2026-12-03T10:00:00Z');
assert.equal(newcomer.values.has(keys.SAFETY),false);
assert.deepEqual(JSON.parse(newcomer.values.get(keys.STATE)),sample);
console.log('PASS: supported legacy/current JSON, malformed/unsafe/oversized validation, preview/cancel, explicit confirmation commit, exact prior copy, concurrent edits, and storage failures.');

async function verifyUI(){
  const {JSDOM, VirtualConsole, ResourceLoader}=require('jsdom');
  const appPath=process.env.RPG_RESTORE_APP || path.join(__dirname,'..','app.js');
  const appRoot=path.dirname(appPath);
  const initialHtml=fs.readFileSync(path.join(appRoot,'index.html'),'utf8');
  const html=initialHtml.replace(/<\/body>/i,'<script src="test-only-local-restore.js" defer></script></body>');
  const script=fs.readFileSync(path.join(__dirname,'..','runtime','local-restore.js'));
  class LocalOnly extends ResourceLoader{
    fetch(url){
      const u=new URL(url);
      if(u.origin!=='https://test-restore.invalid')throw new Error('Tests may not use live network');
      if(u.pathname.endsWith('/test-only-local-restore.js'))return Promise.resolve(script);
      return Promise.resolve(fs.readFileSync(path.join(appRoot,u.pathname.replace('/RPG-Life/',''))));
    }
  }
  const virtualConsole=new VirtualConsole();
  const errors=[];
  virtualConsole.on('jsdomError',e=>errors.push(e.message));
  const dom=new JSDOM(html,{
    url:'https://test-restore.invalid/RPG-Life/',
    runScripts:'dangerously', resources:new LocalOnly(), pretendToBeVisual:true, virtualConsole,
    beforeParse(w){
      Object.defineProperty(w.navigator,'locks',{value:{request:(_name,_opts,run)=>Promise.resolve().then(run)}});
      w.TextEncoder=TextEncoder;
      w.CSS={escape:String};
      w.matchMedia=()=>({matches:false});
      w.scrollTo=()=>{};
      w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','');};
      w.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');this.dispatchEvent(new w.Event('close'));};
      w.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:null}})}})};
      w.localStorage.setItem(keys.STATE,json(fixture));
    }
  });
  const w=dom.window,d=w.document;
  try{
    if(d.readyState!=='complete')await new Promise(r=>w.addEventListener('load',r,{once:true}));
    if(d.querySelector('#rpgWriterGate:not([hidden])'))await new Promise(r=>d.addEventListener('rpg-writer-ready',r,{once:true}));
    for(let i=0;i<30&&!d.querySelector('#localRestoreBtn');i++)await new Promise(r=>setTimeout(r,20));
    const launch=d.querySelector('#localRestoreBtn');
    assert.ok(launch,'restore entry is integrated into the backup card after app boot');
    const original=w.localStorage.getItem(keys.STATE);
    const current=JSON.parse(original);
    assert.deepEqual(decode(original).snapshot,current,'full snapshot after actual app boot is compatible');
    async function select(raw){
      const dialog=d.querySelector('dialog[aria-label="Восстановление из JSON"]');
      const input=dialog.querySelector('input[type=file]');
      Object.defineProperty(input,'files',{value:[{size:Buffer.byteLength(raw),text:async()=>raw}],configurable:true});
      input.dispatchEvent(new w.Event('change'));
      await new Promise(r=>setTimeout(r,0));
      return dialog;
    }
    function findButton(dialog,label){return [...dialog.querySelectorAll('button')].find(x=>x.textContent===label);}
    launch.click();
    let dialog=await select('{broken');
    assert.match(dialog.querySelector('[role=status]').textContent,/прочитать JSON/);
    assert.equal(findButton(dialog,'Заменить локальный прогресс').disabled,true);
    const imported=clone(current);imported.wallet.gold=159;
    dialog=await select(json(wrap(imported)));
    assert.match(dialog.textContent,/Золото: 159/);
    assert.equal(w.localStorage.getItem(keys.STATE),original);
    assert.equal(w.localStorage.getItem(keys.SAFETY),null);
    findButton(dialog,'Отмена').click();
    assert.equal(w.localStorage.getItem(keys.STATE),original);
    assert.equal(w.localStorage.getItem(keys.SAFETY),null);
    launch.click();dialog=await select(json(wrap(imported)));
    const apply=findButton(dialog,'Заменить локальный прогресс');
    assert.equal(apply.disabled,true);
    dialog.querySelector('input[type=checkbox]').click();
    assert.equal(apply.disabled,false);
    apply.click();
    assert.equal(JSON.parse(w.localStorage.getItem(keys.STATE)).wallet.gold,159);
    assert.equal(w.localStorage.getItem(keys.SAFETY),original);
    const preMigration=w.localStorage.getItem(keys.STATE);
    const upgrade=d.querySelector('#characterMigrationBtn');
    assert.ok(upgrade,'migration has a separate entry');
    upgrade.click();
    const migration=d.querySelector('dialog[aria-label="Перенос существующего персонажа"]');
    const source=clone(imported);
    source.practiceLogs=[{id:'synthetic-legacy-log',practiceId:source.practices[0].id,date:'2026-09-10',metrics:{},options:[],rewardGoldGranted:8}];
    source.practices[0].resourceEffects={calm:5};
    delete source.practices[0].rewardRecipe;
    const raw=json(wrap(source));
    const input=migration.querySelector('input[type=file]');
    Object.defineProperty(input,'files',{value:[{size:Buffer.byteLength(raw),text:async()=>raw}],configurable:true});
    input.dispatchEvent(new w.Event('change'));
    await new Promise(r=>setTimeout(r,0));
    assert.match(migration.textContent,/Дата первой записи: 2026-09-10/);
    const migrate=findButton(migration,'Перенести персонажа');
    assert.equal(migrate.disabled,true);
    assert.equal(w.localStorage.getItem(keys.STATE),preMigration);
    migration.querySelector('input[type=checkbox]').click();
    migrate.click();
    const converted=JSON.parse(w.localStorage.getItem(keys.STATE));
    const engine=require('../game/character-migration.js');
    assert.deepEqual(engine.verify(source,converted),{ok:true,issues:[]});
    assert.equal(w.localStorage.getItem(keys.SAFETY),preMigration);
    assert.deepEqual(engine.plan(converted).candidate,converted);
    assert.deepEqual(errors.filter(x=>!/navigation/.test(x)),[]);
  }finally{w.close();}
  console.log('PASS: actual app boot, backup card entry, malformed upload, read-only preview, cancel, and confirmed commit using actual Storage.');
}
verifyUI().catch(e=>{console.error(e);process.exitCode=1;});
