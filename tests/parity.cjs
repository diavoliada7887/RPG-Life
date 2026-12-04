const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { JSDOM, ResourceLoader, VirtualConsole } = require('jsdom');
const map = require('./runtime-baseline.json');
const date = new Date('2026-12-04T10:00:00Z').valueOf();
const key = 'rpg-life-v4';
const clean = value => JSON.parse(JSON.stringify(value));
const pause = () => new Promise(resolve => setTimeout(resolve, 36));

function read(ref, file) {
  return ref ? execFileSync('git',['show', ref + ':' + file],{maxBuffer:2e6}) : fs.readFileSync(file);
}

async function start(ref, prior) {
  class LocalFiles extends ResourceLoader {
    fetch(url) {
      const u = new URL(url);
      assert.equal(u.origin, 'https://test.invalid', 'No live network in regression tests');
      assert.ok(u.pathname.startsWith('/RPG-Life/'));
      return Promise.resolve(read(ref,u.pathname.slice('/RPG-Life/'.length)));
    }
  }
  const events = [], errors = [], downloads = [];
  let row = null, user = null, shouldFail = false;
  const vc = new VirtualConsole(); vc.on('jsdomError', e => errors.push(e.message)); vc.on('error', e => errors.push(String(e)));
  const dom = new JSDOM(read(ref,'index.html').toString('utf8'), {
    url:'https://test.invalid/RPG-Life/', runScripts:'dangerously', resources:new LocalFiles(),
    pretendToBeVisual:true, virtualConsole:vc,
    beforeParse(w) {
      Object.defineProperty(w.navigator,'locks',{value:{request:(_name,_opts,run)=>Promise.resolve().then(run)}});
      let id = 0;
      const RealDate = w.Date;
      w.Date = class extends RealDate { constructor(...args){ super(...(args.length ? args : [date])); } static now(){return date} };
      w.crypto.randomUUID = () => 'id-test-'+(++id).toString().padStart(6,'0');
      w.CSS = {escape:String}; w.scrollTo = () => {}; w.confirm = () => true;
      if(prior)w.localStorage.setItem(key,JSON.stringify(prior));
      w.HTMLDialogElement.prototype.showModal = function(){this.setAttribute('open','')};
      w.HTMLDialogElement.prototype.close = function(){this.removeAttribute('open');this.dispatchEvent(new w.Event('close'))};
      w.HTMLAnchorElement.prototype.click = function(){if(this.download)downloads.push(this.download);};
      w.URL.createObjectURL = blob => {downloads.push(blob);return 'blob:https://test.invalid/fixture'};
      w.URL.revokeObjectURL = () => {};
      const client={
        auth:{
          getSession:async()=>({data:{session:user?{user}:null}}),
          signInWithPassword:async()=>{user={id:'fixture-user',email:'fixture@example.invalid'};events.push('login');return {data:{user,session:{user}}}},
          signOut:async()=>{user=null;return {error:null}},
        },
        from: table => ({
          select:()=>({eq:()=>({maybeSingle:async()=>{events.push('read:'+table);return {data:row?clean(row):null,error:null};}})}),
          upsert:async data=>{events.push('write:'+table);if(shouldFail)return {error:new Error('Test network failure')};row=clean(data);return {error:null}},
        }),
        storage:{from: bucket=>({
          upload:async(filename)=>{events.push('backup:'+bucket+'/'+filename);return {error:null}},
          remove:async()=>({error:null}),
          createSignedUrls:async()=>({data:[],error:null}),
        })},
      };
      w.supabase={createClient:()=>client};
      w.__scenario={setRow:(v)=>{row={state:clean(v),updated_at:'2026-12-04T09:00:00Z'}}, fail:(v)=>{shouldFail=v}, events};
    },
  });
  const w = dom.window, d = w.document;
  try { if(d.readyState!=='complete')await new Promise(r=>w.addEventListener('load',r,{once:true})); if(d.querySelector('#rpgWriterGate:not([hidden])'))await new Promise(r=>d.addEventListener('rpg-writer-ready',r,{once:true})); await pause(); } catch(e) {w.close();throw e;}
  function el(s){const x=d.querySelector(s);assert.ok(x,'Missing '+s);return x}
  const submit = s => el(s).dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
  const state = () => clean(w.eval('state'));
  return { w,d,el,submit,state,events,errors,downloads, click:s=>el(s).click(), nav:s=>el('.top-tabs [data-nav='+s+']').click(), close:()=>w.close() };
}

async function simulate(ref, legacy) {
  const x = await start(ref,legacy);
  const {w,d,el,submit,state,events,errors,downloads,click,nav} = x;
  const out={snapshots:[], views:{}, css:[]};
  const save = name => out.snapshots.push({name,state:state()});
  try {
    out.css=[...d.styleSheets].filter(sheet=>![d.querySelector('link[href^="game/world.css"]')?.sheet,d.querySelector('link[href^="game/practice-editor.css"]')?.sheet,d.querySelector('link[href^="game/practice-templates.css"]')?.sheet].includes(sheet)).flatMap(sheet=>[...sheet.cssRules].map(r=>r.cssText));
    for(const screen of ['today','branches','battles','buffs','rewards','year']){
      nav(screen);await pause(); const app=el('#app');
      const comparison=app.cloneNode(true);
      const restoreButton=comparison.querySelector('#localRestoreBtn');
      if(!ref&&screen==='today')assert.ok(restoreButton,'Local JSON entry is available on Today');
      restoreButton?.remove();
      comparison.querySelector('#worldEntrance')?.remove();
      if(!ref&&screen==='today')for(const menu of comparison.querySelectorAll('.activity-menus > details'))if(menu.querySelector('summary b')?.textContent==='Работа')menu.remove(); // New safety action is covered separately; compare original screen unchanged.
      out.views[screen]={heading:app.querySelector('h1,h2')?.textContent,html:comparison.innerHTML};
    }
    save('legacy initial');
    let p;
    nav('branches'); click('[data-add-practice=health]');
    const editor='#practiceFormV45';
    el(editor+' [name=name]').value='Регрессия: тестовая практика';
    el(editor+' [name=rewardGold]').value='13';
    if(ref)el(editor+' [name=houseResource_health]').value='3';
    else{
      click(editor+' [data-material-add]');
      const picker=el(editor+' [name=materialToAdd]');
      picker.value='health';picker.dispatchEvent(new w.Event('change',{bubbles:true}));
      el(editor+' [name=recipeMaterial_health]').value='3';
    }
    submit(editor);
    p=state().practices.find(q=>q.name==='Регрессия: тестовая практика');
    assert.ok(p);
    click('[data-edit-practice="'+p.id+'"]');el(editor+' [name=name]').value='Регрессия: изменённая практика';submit(editor);
    assert.ok(state().practices.find(q=>q.id===p.id&&q.name==='Регрессия: изменённая практика'));
    save('created and edited');
    nav('today');
    const before=state(), selector='[data-practice="'+p.id+'"]';
    if(d.querySelector(selector))click(selector);else w.eval('logPractice('+JSON.stringify(p.id)+')');
    const form=d.querySelector('#logFormV17')?'#logFormV17':'#logForm';
    submit(form);await pause();
    const after=state(), log=after.practiceLogs.find(l=>l.practiceId===p.id);
    assert.ok(log);
    assert.equal(after.wallet.gold-before.wallet.gold,13);
    assert.equal(after.houseResources.health-before.houseResources.health,3);
    assert.equal(after.houseResourceLedger.filter(l=>l.sourceLogId===log.id).length,1);
    save('granted once');
    click('[data-edit-log="'+log.id+'"]'); submit(form);await pause();
    assert.equal(state().wallet.gold,after.wallet.gold);
    assert.equal(state().houseResources.health,after.houseResources.health);
    click('[data-delete-log="'+log.id+'"]');
    assert.equal(state().wallet.gold,before.wallet.gold);
    assert.equal(state().houseResources.health,before.houseResources.health);
    nav('branches');click('[data-edit-practice="'+p.id+'"]');click(ref?'#deletePracticeV45':'#archivePracticeV45');
    if(ref)assert.ok(!state().practices.some(q=>q.id===p.id));
    else assert.equal(state().practices.find(q=>q.id===p.id)?.archived,true);
    save('removed');
    nav('battles');
    const hit=el('[data-hit32]').dataset.hit32;
    const [bossId,stageId]=hit.split(':');
    const stage=()=>state().bosses.find(q=>q.id===bossId).stages.find(q=>q.id===stageId);
    const oldDone=Number(stage().done||0);
    click('[data-hit32]');
    el('#hitStageForm34 [name=delta]').value='2';submit('#hitStageForm34');await pause();
    const recorded=state().bossHitLog.find(q=>q.bossId===bossId&&q.stageId===stageId);
    assert.ok(recorded);assert.equal(Number(stage().done),oldDone+recorded.amount);save('arena hit');
    nav('buffs');click(d.querySelector('#addBuff38')?'#addBuff38':'#addBuff23');
    const buffForm=d.querySelector('#buffForm38')?'#buffForm38':'#buffForm23';
    el(buffForm+' [name=title]').value='Регрессия: новый баф';
    submit(buffForm);await pause();
    const buff=state().buffDefinitions.find(b=>b.title==='Регрессия: новый баф');
    assert.ok(buff);save('buff created');
    click('[data-edit-buff38="'+buff.id+'"],[data-edit-buff23="'+buff.id+'"]');click(d.querySelector('#deleteBuff38')?'#deleteBuff38':'#deleteBuff23');await pause();
    assert.ok(!state().buffDefinitions.some(b=>b.id===buff.id));save('buff removed');
    nav('rewards');
    const boughtBefore=(state().rewardPurchases||[]).length;
    click('[data-buy-reward36]');await pause();
    assert.equal((state().rewardPurchases||[]).length,boughtBefore+1);save('reward bought');
    w.eval('bankAdd(321,"synthetic");render()'); assert.ok(state().campaigns.find(c=>c.id==='calbank').transactions.some(t=>t.delta===321));save('calorie bank');
    nav('today'); await pause();
    click('#downloadLocalBackupV1');
    assert.ok(downloads.some(n=>typeof n==='string'&&n.startsWith('RPG-Life-backup_')));
    const blob=downloads.find(v=>v instanceof w.Blob);
    const exported=await new Promise((resolve,reject)=>{const reader=new w.FileReader();reader.onload=()=>resolve(JSON.parse(reader.result));reader.onerror=reject;reader.readAsText(blob);});
    assert.equal(exported.kind,'rpg-life-local-backup');assert.deepEqual(exported.state,state());
    assert.ok(!events.some(k=>k.startsWith('write:')));
    const restored={...state(),wallet:{...state().wallet,gold:841}};
    w.__scenario.setRow(restored);
    click('#cloudManualBtn');await pause();
    el('#manualCloudLogin [name=email]').value='fixture@example.invalid';
    el('#manualCloudLogin [name=password]').value='not-a-real-password';
    submit('#manualCloudLogin');await pause();
    if(!d.querySelector('#manualCloudRestore')){click('#cloudManualBtn');await pause();}
    assert.ok(events.includes('login'));
    assert.ok(!events.some(k=>k.startsWith('write:')));
    click('#manualCloudRestore');await pause();
    assert.equal(state().wallet.gold,841);
    save('mock cloud restore');
    assert.equal(await w.rpgMakeDailySafetyBackup(),true);
    assert.ok(events.some(k=>k.startsWith('backup:')));
    assert.ok(!events.some(k=>k.startsWith('write:')));
    w.__scenario.fail(true);
    assert.equal(await w.rpgCloudSaveNow(),false);
    assert.equal(state().wallet.gold,841);
    w.__scenario.fail(false);
    assert.equal(await w.rpgCloudSaveNow(),true);
    assert.equal(events.filter(k=>k.startsWith('write:')).length,2);
    out.exported=exported;out.events=events;
    const legacyToastError='Uncaught [TypeError: toast is not a function]';
    assert.deepEqual(ref===map.baseline?errors.filter(message=>message!==legacyToastError):errors,[], 'Unexpected runtime errors ('+(ref||'candidate')+')');
    if(!ref){
      const region=el('#toast');
      w.toast('<b>literal toast</b>');
      assert.equal(region.getAttribute('role'),'status');
      assert.equal(region.getAttribute('aria-live'),'polite');
      assert.equal(region.textContent,'<b>literal toast</b>');
      assert.equal(region.childElementCount,0);
      assert.ok(region.classList.contains('show'));
    }
  } finally {x.close()}
  const reopened=await start(ref,out.exported.state);
  try{
    assert.equal(reopened.state().wallet.gold,out.exported.state.wallet.gold);
    assert.equal(reopened.state().wallet.diamonds,out.exported.state.wallet.diamonds);
    assert.deepEqual(reopened.state().practiceLogs,out.exported.state.practiceLogs);
  }finally{reopened.close()}
  return out;
}

async function verifyWorldPersistence(fixture){
  const at='2026-12-04T10:00:00Z', clone=clean(fixture);
  const oldLog='economy-revoke-fixture';
  clone.wallet={gold:25,diamonds:1};
  clone.houseResources={health:2};
  clone.currencyLedger=[{id:'earned-gold',ledgerKey:'practice:'+oldLog,sourceLogId:oldLog,kind:'practice',gold:25,date:'2026-12-03',at}];
  clone.houseResourceLedger=[{id:'earned-material',sourceLogId:oldLog,practiceId:'train',date:'2026-12-03',at,granted:{health:2}}];
  clone.practiceLogs=[{id:oldLog,practiceId:'train',date:'2026-12-03',metrics:{'Минут':20},options:[],rewardGoldGranted:25}];
  const {planBuild}=require('../game/economy.js');
  const prepared=planBuild(clone,{id:'courtyard',at});
  assert.equal(prepared.ok,true);
  const scenario=await start(null,prepared.next);
  const {w,state,errors}=scenario;
  try{
    w.eval('deleteLog("economy-revoke-fixture")');
    await pause();
    const adjusted=state();
    assert.deepEqual(adjusted.world.corrections,{gold:25,health:2});
    assert.equal(adjusted.world.buildings.courtyard.level,1);
    assert.equal(adjusted.wallet.gold,0);
    assert.equal(adjusted.houseResources.health,0);
    w.eval('save()');
    assert.deepEqual(state().world.corrections,{gold:25,health:2});
    // A second tab has already persisted another revision: do not overwrite it.
    const expected=JSON.stringify({...state(),dayMemories:{'2026-12-03':'other-tab'}});
    Reflect.set(w.localStorage,key,expected);
    assert.throws(()=>w.eval('save()'),/другой вкладке/);
    assert.equal(w.localStorage.getItem(key),expected);
    assert.deepEqual(errors,[]);
  }finally{scenario.close();}
}

async function verifyMigrationBoot(legacy){
  const source=clean(legacy), day='2026-12-04';
  source.practices.push({
    id:'test-migrated-partial',name:'Старый чек-лист',rhythm:{type:'soft'},practiceType:'checklist',
    checkItems:['утро','вечер'],rewardGold:9,branches:{presence:10}
  });
  source.practiceLogs.push({
    id:'test-paid-old-partial',practiceId:'test-migrated-partial',date:day,checks:['утро'],
    rewardGoldGranted:9
  });
  const hof=source.practices.find(p=>p.id==='hof');
  if(hof)hof.metrics=['Моя задержка, сек'];
  source.practiceLogs.push({id:'historic-hof',date:day,practiceId:'hof',metrics:{'Задержка, сек':12}});
  const boss=source.bosses[0];
  boss.final=[{id:'migrated-task',label:'Одна историческая; задача',done:true}];
  const bank=source.campaigns.find(c=>c.id==='calbank');
  delete bank.foodLogs;delete bank.dailyTarget;
  const M=require('../game/character-migration.js'), expected=M.plan(source).candidate;
  const scenario=await start(null,expected);
  try{
    assert.deepEqual(scenario.errors,[]);
    const current=scenario.state();
    for(const key of Object.keys(expected))assert.deepEqual(current[key],expected[key],key);
  }finally{scenario.close();}
  console.log('PASS: full migrated app startup does not rewrite paid historical checklist entries, personal metrics, boss tasks, or the calorie bank.');
}

(async()=>{
  process.chdir(path.join(__dirname,'..'));
  const empty=await start(map.baseline);
  const fixture=empty.state();empty.close();
  fixture.wallet.gold=500;
  fixture.wallet.diamonds=7;
  fixture.practiceLogs.push({id:'historic-fixture',practiceId:'train',date:'2026-08-15',metrics:{'Минут':30},options:[],rewardGoldGranted:0});
  delete fixture.houseResourceLedger;delete fixture.houseResources;
  const a=await simulate(map.baseline,fixture), b=await simulate(null,fixture);
  // Rendered editor and Today intentionally differ. Preserve the independent
  // checks of all legacy operations and compare CSS + durable workflows.
  assert.deepEqual(b.css,a.css,'Shared legacy styles must remain unchanged');
  assert.deepEqual(Object.keys(b.views),Object.keys(a.views));
  assert.deepEqual(b.events,a.events,'Cloud workflow must remain unchanged');
  for(const name of ['legacy initial','mock cloud restore']){
    const s=b.snapshots.find(item=>item.name===name).state;
    assert.deepEqual(s.practiceLogs.find(l=>l.id==='historic-fixture'),fixture.practiceLogs.at(-1));
    assert.equal(s.wallet.diamonds,fixture.wallet.diamonds);
  }
  await verifyMigrationBoot(fixture);
  await verifyWorldPersistence(fixture);
  console.log('PASS: real app practice deletion preserves the building, saves the correction once and declines a stale write.');
  console.log('PASS: 6 screens, '+b.css.length+' CSS rules, practice CRUD and exactly-once grants, arena hit, buff CRUD, reward purchase, calorie bank, JSON download/reopen, mock login/restore/explicit save/network failure/daily backup.');
})().catch(err=>{console.error(err);process.exitCode=1;});
