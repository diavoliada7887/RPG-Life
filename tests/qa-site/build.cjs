'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '../..');
const accounts = [{id:'qa-a', email:'tester-a@example.invalid'}, {id:'qa-b', email:'tester-b@example.invalid'}];
const password = 'rpg-qa-only';
const endpoint = 'https://rpg-qa.invalid';
const key = 'qa-local-simulator';

// Browser-local simulation only. This is not a security boundary or an RLS test.
function mock(accounts, password, endpoint, key) {
  'use strict';
  const ns = 'rpg-life-qa:simulator:v1:';
  const read = part => JSON.parse(localStorage.getItem(ns + part) || 'null');
  const write = (part, value) => localStorage.setItem(ns + part, JSON.stringify(value));
  const who = () => accounts.find(item => item.id === read('session')) || null;
  const no = (message='Недоступно этому тестовому аккаунту') => ({ data:null, error:{ message } });
  const ok = data => ({data,error:null});
  const own = (bucket, item) => bucket === 'rpg-assets' && !!who() && typeof item === 'string' && item.startsWith(who().id + '/') && item.split('/').every(part => !!part && part !== '..' && part !== '.');
  const tryLocal = async action => {
    try { return await action(); } catch { return no('Не удалось записать или прочитать тестовое хранилище браузера.'); }
  };
  const session = user => user ? {user} : null;
  const asDataUrl = blob => new Promise((resolve,reject) => {
    const reader = new FileReader(); reader.onerror = reject; reader.onload = () => resolve(reader.result); reader.readAsDataURL(blob);
  });
  window.supabase = { createClient(url, suppliedKey) {
    if (url !== endpoint || suppliedKey !== key) throw Error('Запрещено подключение к стороннему Supabase');
    return {
      auth:{
        getSession: () => tryLocal(async () => ok({session:session(who())})),
        signInWithPassword: ({email,password:input}) => tryLocal(async () => {
          const user = accounts.find(item => item.email === String(email).trim().toLowerCase());
          if (!user || input !== password) return no('Для входа подходят только вымышленные данные с тестовой страницы.');
          write('session',user.id);
          return ok({user,session:session(user)});
        }),
        signOut: () => tryLocal(async () => { localStorage.removeItem(ns+'session'); return ok(null); }),
      },
      from(table) { return {
        select() { return { eq(field,id) { return { maybeSingle: () => tryLocal(async () =>
          table === 'rpg_state' && field === 'user_id' && who() && who().id === id ? ok(read('save:'+id)) : no()
        ) }; } }; },
        upsert: row => tryLocal(async () => {
          if (table !== 'rpg_state' || !who() || !row || row.user_id !== who().id) return no();
          if (!row.state || typeof row.state !== 'object' || Array.isArray(row.state)) return no('Отсутствует состояние для сохранения.');
          write('save:'+row.user_id,{state:row.state,updated_at:row.updated_at});
          return ok(null);
        }),
      }; },
      storage:{ from(bucket) { return {
        upload: (item,blob) => tryLocal(async () => {
          const owner = who()?.id;
          if (!own(bucket,item)) return no();
          const encoded = await asDataUrl(blob);
          if (who()?.id !== owner || !own(bucket,item)) return no();
          write('asset:'+item,encoded); return ok({path:item});
        }),
        remove: items => tryLocal(async () => {
          if (!items.every(item => own(bucket,item))) return no();
          for (const item of items) localStorage.removeItem(ns+'asset:'+item);
          return ok([]);
        }),
        createSignedUrls: items => tryLocal(async () => {
          if (!items.every(item => own(bucket,item))) return no();
          return ok(items.flatMap(item => { const url=read('asset:'+item);return url?[{path:item,signedUrl:url}]:[]; }));
        }),
      }; } },
    };
  } };
}
const mockCode = '('+mock.toString()+')('+[accounts,password,endpoint,key].map(value=>JSON.stringify(value)).join(',')+');\n';
const fixedCsp = "default-src 'self'; connect-src data: blob:; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; object-src 'none'; base-uri 'none'; form-action 'none'; script-src 'self'";
const meta = (extra='') => '<meta http-equiv="Content-Security-Policy" content="'+fixedCsp+extra+'">';
const banner = '<aside style="background:#152c37;color:#fff;padding:.85rem 1rem;font:600 .92rem/1.4 system-ui;text-align:center"><strong>ТЕСТОВАЯ КОПИЯ</strong> · только вымышленные данные · имитация облака · <a style="color:#d4eef9" href="/">инструкция</a></aside>';
const materialsPreview=process.env.RPG_QA_MATERIALS==='1';
const recipesPreview=process.env.RPG_QA_RECIPES==='1';
const worldPreview = process.env.RPG_QA_WORLD==='1'||materialsPreview||recipesPreview;
const seedWorld = `(function(){
  if(!state.practices.some(p=>p.id==='qa-estate-practice')){
    state.practices.push({
      id:'qa-estate-practice',name:'Забота об Усадьбе',practiceType:'standard',
      branches:{infrastructure:10},housePrimary:'infrastructure',rewardGold:60,
      houseResourceRewards:{infrastructure:5},rhythm:{type:'soft'},metrics:[],variants:[]
    });
    save();render();
  }
})();`;
const seedMaterials=`(function(){
  const init='rpg-materials-season-1-initialized';
  if(localStorage.getItem(init))return;
  // This script runs only in the new isolated test origin. Subsequent visits never overwrite it.
  state.practices=[];
  state.practiceLogs=[];state.creativeLogs=[];state.creativePractices=[];
  state.creativeLines=[{id:'qa-arts',title:'Мастерская',kind:'line',types:['Этюд']}];
  state.projects=[];state.bosses=[];state.states=[];state.achievements=[];
  state.wallet={gold:0,diamonds:0};state.currencyLedger=[];state.houseResourceLedger=[];
  state.houseResources=Object.fromEntries(Object.keys(RPGWorldCatalog.houses).map(id=>[id,0]));
  for(const campaign of state.campaigns||[]) {campaign.baseDone=0;campaign.transactions=[];}
  const examples=[
    ['home','infrastructure','Готовка на неделю',24,3],
    ['english','study','Полноценная практика английского',25,4],
    ['drawing','creative','Творческий этюд',20,3],
    ['body','health','Движение в своём темпе',18,2],
    ['calm','presence','Практика внимания',15,2],
    ['work','work','Завершённый рабочий шаг',24,3],
    ['public','publicity','Поделиться опытом',20,2]
  ];
  for(const [id,house,name,rewardGold,qty] of examples){
    state.practices.push({id:'qa-material-'+id, name, practiceType:'standard',
      branches:{[house]:10},housePrimary:house,rewardGold,
      houseResourceRewards:{[house]:qty},rhythm:{type:'soft'},metrics:[],variants:[],
      ...(id==='drawing'?{creativeLineId:'qa-arts'}:{})});
  }
  save();localStorage.setItem(init,'1');render();
})();`;
const seedRecipes=`(function(){
  const init='rpg-recipes-test-initialized';
  const definitions=[
    ['strength','health','Силовая тренировка',20,{health:8,presence:2},{energy:2},'fixed',1,'Минут',true],
    ['meditation','presence','Медитация',10,{presence:4,creative:3},{calm:3},'fixed',1,'Минут',false],
    ['english','study','Английский язык, 30 минут',20,{study:8,publicity:2},{},'minutes',30,'Минут',false],
    ['food','infrastructure','Приготовление еды на несколько дней',30,{infrastructure:10,health:3},{calm:2},'fixed',1,'Минут',false],
    ['art','creative','Творческая работа',25,{creative:8,study:2},{inspiration:3},'fixed',1,'Минут',false],
    ['program','work','Разработка программы',30,{work:8,study:4},{},'fixed',1,'Минут',false],
    ['public','publicity','Публичная деятельность',15,{publicity:5,creative:3},{},'fixed',1,'Минут',false],
    ['decor','infrastructure','Обустройство дома',20,{infrastructure:6,presence:3},{},'fixed',1,'Минут',false]
  ];
  function newCharacter(){
    const snapshot=fresh();
    // Fresh fixture is created after legacy boot; preserve the shape of its normalized containers, not their data.
    for(const [key,value] of Object.entries(state))if(!Object.hasOwn(snapshot,key)&&key!=='world')
      snapshot[key]=Array.isArray(value)?[]:value&&typeof value==='object'?{}:value;
    snapshot.wallet={gold:0,diamonds:0};snapshot.currencyLedger=[];snapshot.houseResourceLedger=[];
    snapshot.houseResources=Object.fromEntries(Object.keys(RPGWorldCatalog.houses).map(id=>[id,0]));
    snapshot.projects=[];snapshot.bosses=[];snapshot.states=[];snapshot.achievements=[];
    snapshot.creativeLines=[{id:'qa-recipe-art',title:'Произведения',kind:'line',types:['Этюд']}];
    snapshot.creativePractices=[];
    for(const campaign of snapshot.campaigns||[]) {campaign.baseDone=0;campaign.transactions=[];}
    snapshot.practices=definitions.map(([id,house,name,gold,materials,effects,mode,unitSize,metric,sensitive])=>({
      id:'qa-recipe-'+id, name, practiceType:'standard', branches:{[house]:10}, housePrimary:house,
      ...(id==='art'?{creativeLineId:'qa-recipe-art'}:{}),rhythm:{type:'soft'},metrics:mode==='minutes'?[metric]:[],
      variants:[],rewardGold:gold,rewardRecipe:{version:1,mode,metric,unitSize,gold,materials,effects,
        experience:{[house]:2},effectDays:1,maxUnitsPerDay:0,difficulty:'ordinary',suggestedMinutes:30,
        weeklyTarget:2,description:'Редактируемый пример для тестового мира.',completion:mode==='minutes'?'Один блок из 30 минут':'Записать завершённое занятие.',sensitive}
    }));
    return snapshot;
  }
  if(!localStorage.getItem(init)){
    writeRpgSnapshot(newCharacter());
    localStorage.setItem(init,'1');render();
  }
  const reset=document.querySelector('[data-qa-recipe-reset]');
  if(reset)reset.onclick=()=>{
    const check=document.querySelector('[data-qa-recipe-reset-check]');
    const status=document.querySelector('[data-qa-recipe-reset-status]');
    if(!check.checked){status.textContent='Сначала подтверди сброс тестового персонажа.';return;}
    try{
      const raw=localStorage.getItem(KEY);
      localStorage.setItem('rpg-qa-recipe-before-reset',raw);
      writeRpgSnapshot(newCharacter(),raw);
      status.textContent='Тестовый персонаж создан заново. Предыдущий снимок оставлен страховкой.';
      check.checked=false;view='today';render();
    }catch(error){status.textContent=error.message;}
  };
})();`;
const landing = [
'<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+meta()+'<title>RPG Life · тест перед слиянием</title><style>',
':root{color-scheme:light}*{box-sizing:border-box}body{margin:0;background:#f1f3eb;color:#172c31;font:16px/1.55 system-ui}main{max-width:740px;margin:auto;padding:2rem max(1.2rem,4vw) 3rem}h1{font-size:clamp(2rem,8vw,3.8rem);letter-spacing:-.05em;line-height:1.04;margin:.25rem 0 1rem}h2{font-size:1.25rem}.tag{color:#36624e;font-weight:800;letter-spacing:.08em;text-transform:uppercase;font-size:.82rem}.go{display:inline-block;color:white;background:#235641;border-radius:.65rem;padding:.75rem 1rem;text-decoration:none;font-weight:800;margin:.35rem 0 1.15rem}.card{background:white;border:1px solid #d2dacf;padding:1rem 1.2rem;border-radius:.8rem;margin:1rem 0}code{overflow-wrap:anywhere;color:#22503a}li{margin:.5rem 0}a:focus-visible{outline:3px solid #174b6d;outline-offset:4px}</style></head>',
'<body><main><p class="tag">Изолированный стенд · только вымышленные данные</p><h1>RPG Life: тест перед слиянием</h1><p>Этот экземпляр не связан с рабочей RPG Life. Здесь «облако» только имитируется в хранилище браузера: оно не синхронизируется между устройствами. Не вводи рабочий пароль и не загружай личный бэкап.</p><a class="go" href="./RPG-Life/">Открыть тестовую RPG Life</a>',
'<section class="card"><h2>Проверить JSON на телефоне</h2><ol><li>Создай вымышленную запись. Нажми «Скачать копию».</li><li>Измени запись. Выбери «Восстановить из JSON», прочитай предварительный просмотр и попробуй отменить.</li><li>Повтори и подтверди замену. Проверь, что вернулась версия из файла и сохранилась страховочная копия.</li></ol></section>',
'<section class="card"><h2>Два вымышленных аккаунта</h2><p><strong>A:</strong> <code>'+accounts[0].email+'</code><br><strong>B:</strong> <code>'+accounts[1].email+'</code><br>Пароль для обоих: <code>'+password+'</code></p><p>Войди через «Хранилище» как A, сохрани вымышленную запись и выйди. Как B проверь, что облачной копии A нет. Сохрани другую запись как B, вернись в A и восстанови именно копию A. Локальная текущая запись у этого браузера одна; авторизация сама её не подменяет.</p></section>',
'<section class="card"><h2>Офлайн</h2><p>Один раз открой тестовую RPG Life при включённом интернете. Перейди в авиарежим и перезапусти уже открытую игру: локальная запись должна остаться доступной. Смена версии установленного приложения зависит от ОС и браузера.</p></section></main></body></html>'
].join('\n');

async function checkMock() {
  const store = new Map(), window = {};
  vm.runInNewContext(mockCode,{window,localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},FileReader:class{readAsDataURL(){this.result='data:application/json;base64,e30=';this.onload();}}});
  const c=window.supabase.createClient(endpoint,key);
  const row=async account => c.from('rpg_state').select().eq('user_id',account.id).maybeSingle();
  const save=(account,label)=>c.from('rpg_state').upsert({user_id:account.id,state:{label},updated_at:'2026-01-01T00:00:00Z'});
  assert.ok((await c.auth.signInWithPassword({email:'live@example.com',password})).error);
  assert.ok((await row(accounts[0])).error);
  assert.equal((await c.auth.signInWithPassword({email:accounts[0].email,password})).error,null);
  assert.equal((await save(accounts[0],'a')).error,null);
  assert.equal((await c.storage.from('rpg-assets').upload('qa-a/backups/test.json',{})).error,null);
  assert.ok((await c.storage.from('rpg-assets').upload('qa-a/../qa-b/escape.json',{})).error);
  await c.auth.signOut();
  assert.equal((await c.auth.signInWithPassword({email:accounts[1].email,password})).error,null);
  assert.ok((await row(accounts[0])).error);
  assert.ok((await save(accounts[0],'overwritten')).error);
  assert.ok((await c.storage.from('rpg-assets').createSignedUrls(['qa-a/backups/test.json'])).error);
  assert.equal((await row(accounts[1])).data,null);
  assert.equal((await save(accounts[1],'b')).error,null);
  assert.equal((await row(accounts[1])).data.state.label,'b');
  await c.auth.signOut();
  await c.auth.signInWithPassword({email:accounts[0].email,password});
  assert.equal((await row(accounts[0])).data.state.label,'a');
}
async function main(){
  assert.ok(process.argv[2] && process.argv.length===3,'Run node tests/qa-site/build.cjs /absolute/path/dist');
  const out=path.resolve(process.argv[2]);
  assert.ok(!fs.existsSync(out) || fs.readdirSync(out).length===0,'Output must be absent or empty');
  await checkMock();
  const app=path.join(out,'RPG-Life');fs.mkdirSync(app,{recursive:true});
  const copy=(file)=>{
    const from=path.join(root,file),to=path.join(app,file);
    assert.ok(path.resolve(from).startsWith(root+path.sep) && path.resolve(to).startsWith(app+path.sep));
    assert.ok(fs.lstatSync(from).isFile());fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(from,to);
  };
  const load=(file)=>fs.readFileSync(path.join(app,file),'utf8');
  const put=(file,text)=>fs.writeFileSync(path.join(app,file),text);
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  if(worldPreview)assert.match(html,/game\/world-ui\.js/);
  const direct=[...html.matchAll(/<(?:script src|link rel="stylesheet" href)="([^"?]+)[^"]*"/g)].map(m=>m[1]);
  assert.ok(direct.length>=1);
  for(const file of new Set([...direct,'index.html','manifest.webmanifest','recovery.html','sw.js','scripts/refresh-shell.cjs'])) copy(file);
  const copyAssets=(dir)=>{
    for(const entry of fs.readdirSync(path.join(root,dir),{withFileTypes:true})){
      const p=path.join(dir,entry.name);
      if(entry.isDirectory()) copyAssets(p);
      else if(entry.isFile() && /\.(?:png|webp|gif|jpe?g|svg|ico)$/i.test(p)) copy(p);
    }
  };
  copyAssets('assets');
  for(const name of fs.readdirSync(root)) if(/^icon(?:-[\d]+)?\.svg$/.test(name)) copy(name);
  for(const file of direct.filter(p=>/^runtime\/(?:cloud-session|cloud-save|daily-backup)\.js$/.test(p))){
    const source=load(file);
    const isolated=source.replace(/https:\/\/[a-z\d-]+\.supabase\.co/gi,endpoint).replace(/sb_publishable_[a-z\d_-]+/gi,key).replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@2/g,'./qa-mock.js');
    assert.notEqual(source,isolated,file+' must be rewritten');put(file,isolated);
  }
  if(direct.includes('runtime/local-restore.js')){
    const path='runtime/local-restore.js';
    put(path,load(path).replace(/https:\/\/[a-z\d-]+\.supabase\.co/gi,endpoint));
  }
  put('qa-mock.js',mockCode);
  put('index.html',html.replace(/<head\b[^>]*>/i,m=>m+'\n  '+meta()).replace(/<body\b[^>]*>/i,m=>m+'\n  '+banner).replace(/^(\s*)<script src=/m,'$1<script src="qa-mock.js" defer></script>\n  <script src='));
  assert.ok(load('index.html').includes('qa-mock.js" defer'));
  if(worldPreview){
    put('qa-world-seed.js',recipesPreview?seedRecipes:materialsPreview?seedMaterials:seedWorld);
    let html=load('index.html').replace('</body>','<script src="qa-world-seed.js" type="application/x-rpg-bootstrap" defer></script></body>');
    if(recipesPreview)html=html.replace('</aside>','</aside><details class="v2-card"><summary>Инструменты тестового стенда</summary><p>Сброс относится только к этому стенду.</p><label><input type="checkbox" data-qa-recipe-reset-check> Подтверждаю сброс вымышленного персонажа</label> <button type="button" class="soft" data-qa-recipe-reset>Начать с нуля</button><p role="status" data-qa-recipe-reset-status></p></details>');
    put('index.html',html);
  }
  const recovery=load('recovery.html');
  const hashes=[...recovery.matchAll(/<script>([\s\S]*?)<\/script>/gi)].map(m=> " 'sha256-"+createHash('sha256').update(m[1]).digest('base64')+"'").join('');
  put('recovery.html',recovery.replace(/<head\b[^>]*>/i,m=>m+'\n'+meta(hashes)).replace(/<body\b[^>]*>/i,m=>m+'\n'+banner));
  execFileSync(process.execPath,[path.join(app,'scripts/refresh-shell.cjs')]);
  execFileSync(process.execPath,[path.join(app,'scripts/refresh-shell.cjs'),'--check']);
  fs.unlinkSync(path.join(app,'scripts/refresh-shell.cjs'));fs.rmdirSync(path.join(app,'scripts'));
  for(const file of [...direct.filter(p=>p.endsWith('.js')),'index.html','recovery.html','sw.js','qa-mock.js']){
    assert.doesNotMatch(load(file),/\.supabase\.co\b|sb_publishable_|cdn\.jsdelivr\.net\/npm\/@supabase/i,file+' contains a production access path');
  }
  assert.match(load('index.html'),/connect-src data: blob:/);
  assert.match(load('sw.js'),/qa-mock\.js\?v=/);
  fs.writeFileSync(path.join(out,'index.html'),recipesPreview?landing
    .replaceAll('тест перед слиянием','Рецепты и Владения')
    .replace('<section class="card"><h2>Проверить JSON на телефоне','<section class="card"><h2>С чего начать</h2><ol><li>В «Дне» можно отметить Английский (30 минут) или Медитацию. Проверь материалы и состояния; это разные вещи.</li><li>Шестерёнка рядом с практикой открывает редактирование. Включи расширенный рецепт, выбери режим и установи свои награды.</li><li>В «Мире» уйди в Обсерваторию: 20 золота и 8 мнемокристаллов за библиотеку.</li></ol><p>Баланс в этой копии нулевой, существующие стенды не сбрасываются. Вверху тестовой версии есть подтверждаемый сброс.</p></section><section class="card"><h2>Проверить JSON на телефоне')
    :materialsPreview?landing
    .replaceAll('тест перед слиянием','Семь Домов · с нуля')
    .replace('<section class="card"><h2>Проверить JSON на телефоне','<section class="card"><h2>С чего начать</h2><p>Открой «День» и отметь вымышленную «Готовку на неделю»: 24 золота и 3 дерева. За полноценную практику английского начисляются звёздные чернила; за этюд — цветостекло. Это пробные настройки, их можно менять шестерёнкой рядом с практикой.</p><p>Затем открой «Мир». Обычные здания берут материал своего Дома; в «Проектах Домов» увидишь общие рецепты и чего ещё не хватает. Начальный баланс в этой копии нулевой.</p></section><section class="card"><h2>Проверить JSON на телефоне')
    :worldPreview?landing
    .replaceAll('тест перед слиянием','Земли семи Домов')
    .replace('<section class="card"><h2>Проверить JSON на телефоне','<section class="card"><h2>Как сыграть</h2><ol><li>В «Дне» открой «Инфраструктуру» и отметь вымышленную практику «Забота об Усадьбе».</li><li>Открой «Мир», выбери Усадьбу, участок «Жилой дом» и нажми «Построить», затем «Подтвердить стройку» в той же панели.</li><li>Построй пруд и исследуй заводь. Кувшинка и Лида появятся в «Сокровищнице».</li></ol><p>Мир не выдаёт отдельного стартового кошелька. 60 золотых и 5 материалов за тестовую практику начисляются только после обычной записи.</p></section><section class="card"><h2>Проверить JSON на телефоне')
    :landing);
  console.log('QA isolation checks passed: two synthetic accounts and no production connection. Output: '+out);
}
main().catch(error=>{console.error(error);process.exitCode=1;});
