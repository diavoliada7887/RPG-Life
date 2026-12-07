const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {resolve,extname,sep}=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=resolve(process.argv[2]||'/tmp/rpg-practice-types');
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css',
 '.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
async function run(){
 const server=http.createServer(async(req,res)=>{
  const path=new URL(req.url,'http://127.0.0.1').pathname,file=resolve(root,'.'+path+(path.endsWith('/')?'index.html':''));
  if(!file.startsWith(root+sep))return void res.writeHead(404).end();
  try{const b=await fs.readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'}).end(b);}
  catch{res.writeHead(404).end();}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch(process.env.RPG_CHROMIUM?{executablePath:process.env.RPG_CHROMIUM}:{});
  const origin='http://127.0.0.1:'+server.address().port;
  for(const viewport of [{width:1280,height:960},{width:320,height:640}]){
   const ctx=await browser.newContext({viewport});
   const errors=[],forbidden=[];
   await ctx.route('**/*',r=>{if(r.request().url().startsWith(origin+'/'))return r.continue();forbidden.push(r.request().url());return r.abort();});
   const p=await ctx.newPage();p.setDefaultTimeout(7500);p.on('pageerror',e=>errors.push(e.message));
   const snapshot=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('rpg-life-v4')));
   await p.goto(origin+'/RPG-Life/');
   await p.locator('.app-shell').waitFor();
   await p.waitForFunction(()=>navigator.serviceWorker.controller!==null);
   const practice=p.locator('[data-practice=training]');
   const group=p.locator('details.activity-menu').filter({has:practice});
   if(!await group.evaluate(el=>el.open))await group.locator('summary').click();
   await practice.click();
   const log=p.locator('#logFormV17');
   for(const name of ['Ноги','Пресс','Спина','Руки'])assert.equal(await log.getByRole('checkbox',{name,exact:true}).count(),1);
   await log.getByRole('checkbox',{name:'Ноги',exact:true}).check();
   await log.getByRole('checkbox',{name:'Пресс',exact:true}).check();
   await log.getByRole('button',{name:'Отметить выполнение'}).click();
   assert.deepEqual((await snapshot()).practiceLogs.find(l=>l.practiceId==='training').options,['Ноги','Пресс']);
   if(await p.locator('[data-receipt-close]').count())await p.locator('[data-receipt-close]').click();
   await p.getByRole('button',{name:'Библиотека практик',exact:true}).click();
   await p.getByRole('button',{name:'Создать свою',exact:true}).click();
   const form=p.locator('#practiceFormV45');
   await form.locator('[name=name]').fill('Рисунок');
   await form.getByLabel('Список через запятую').fill('Карандашом, Маслом, , Диджитал, маслом');
   await form.getByRole('button',{name:'Добавить список'}).click();
   assert.deepEqual(await form.locator('[data-variant-name]').evaluateAll(nodes=>nodes.map(n=>n.value)),['Карандашом','Маслом','Диджитал']);
   await form.getByLabel('Список через запятую').fill('Акварелью');
   await form.getByRole('button',{name:'Сохранить',exact:true}).click();
   const p2=(await snapshot()).practices.find(x=>x.name==='Рисунок');
   assert.deepEqual(p2.variants.map(x=>x.name),['Карандашом','Маслом','Диджитал','Акварелью']);
   const drawing=p.locator('[data-practice="'+p2.id+'"]');
   const drawingGroup=p.locator('details.activity-menu').filter({has:drawing});
   if(!await drawingGroup.evaluate(el=>el.open))await drawingGroup.locator('summary').click();
   await drawing.click();
   await log.getByRole('checkbox',{name:'Маслом',exact:true}).check();
   await log.getByRole('button',{name:'Отметить выполнение'}).click();
   assert.deepEqual((await snapshot()).practiceLogs.find(l=>l.practiceId===p2.id).options,['Маслом']);
   await p.evaluate(()=>{
     const legacy={id:'legacy-drawing',name:'Старый рисунок',practiceType:'standard',rewardGold:0,
       housePrimary:'creative',branches:{creative:10},variants:[{name:'Карандашом',kcal:0},{name:'Маслом',kcal:0}],metrics:[],rhythm:{type:'soft'}};
     writeRpgSnapshot({...state,practices:[...state.practices,legacy]});render();
   });
   const legacy=p.locator('[data-practice=legacy-drawing]');
   const legacyGroup=p.locator('details.activity-menu').filter({has:legacy});
   if(!await legacyGroup.evaluate(el=>el.open))await legacyGroup.locator('summary').click();
   await legacy.click();
   for(const name of ['Карандашом','Маслом']){
     const box=log.getByRole('checkbox',{name,exact:true});
     assert.equal(await box.evaluate(e=>{const s=getComputedStyle(e);return s.opacity==='1'&&s.pointerEvents!=='none'&&s.appearance==='auto'}),true);
     await box.check();
   }
   await log.getByRole('button',{name:'Сохранить',exact:true}).click();
   assert.deepEqual((await snapshot()).practiceLogs.find(l=>l.practiceId==='legacy-drawing').options,['Карандашом','Маслом']);
   assert.deepEqual(errors,[]);assert.deepEqual(forbidden,[]);
   await ctx.close();
   console.log('PASS',viewport.width,'training examples, comma-separated custom options, deduplication, per-log choice');
  }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
