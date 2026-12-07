const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {resolve,extname,sep}=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=resolve(process.argv[2]||'/tmp/rpg-bank-qa');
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
   const helpButton=p.getByRole('button',{name:'Что это? Как считать прогресс'});
   const help=p.getByRole('dialog',{name:'Что такое банк калорий?'});
   const before=await snapshot();
   await helpButton.click();
   await help.waitFor();
   await help.getByText('70 000 ккал в банке',{exact:true}).waitFor();
   await help.getByText(/350 ккал.*200 дней/).waitFor();
   await help.getByText(/Это не гарантия/).waitFor();
   const dimensions=await help.evaluate(d=>({w:d.getBoundingClientRect().width,viewport:innerWidth,overflow:d.scrollWidth>d.clientWidth}));
   assert.ok(dimensions.w<dimensions.viewport&&!dimensions.overflow);
   assert.equal(await help.evaluate(d=>d.scrollTop),0);
   const done=help.getByRole('button',{name:'Понятно'});
   assert.equal(await help.getByRole('button',{name:'Закрыть подсказку'}).evaluate(el=>el===document.activeElement),true);
   if(process.env.RPG_BANK_SCREENSHOT&&viewport.width===320)await p.screenshot({path:process.env.RPG_BANK_SCREENSHOT});
   await done.click();
   await help.waitFor({state:'hidden'});
   assert.equal(await helpButton.evaluate(el=>el===document.activeElement),true);
   await helpButton.click();
   await p.keyboard.press('Escape');
   await help.waitFor({state:'hidden'});
   await helpButton.click();
   await help.getByRole('button',{name:'Закрыть подсказку'}).click();
   await help.waitFor({state:'hidden'});
   assert.deepEqual(await snapshot(),before);
   await p.locator('#foodToday').fill('1350');
   await p.locator('#saveFood').click();
   await p.locator('#foodToday').waitFor();
   assert.equal(await p.locator('#foodToday').inputValue(),'1350');
   const after=await snapshot();
   assert.notDeepEqual(after,before);
   const checkHelp=async(key,content)=>{
     const trigger=p.locator('[data-context-help='+key+']');
     const icon=trigger.locator('svg.context-help-icon[aria-hidden=true]');
     assert.equal(await icon.count(),1);
     const bounds=await icon.boundingBox();
     assert.equal(bounds?.width,19);
     assert.equal(bounds?.height,19);
     assert.equal(await icon.textContent(),'','Question mark must not depend on font glyphs');
     if(process.env.RPG_ICON_SCREENSHOT&&key==='rhythm'&&viewport.width===1280){
       await trigger.locator('..').screenshot({path:process.env.RPG_ICON_SCREENSHOT});
     }
     await trigger.click();
     const current=p.locator('#rpgHelpDialog');
     await current.getByText(content).waitFor();
     assert.equal(await current.evaluate(d=>d.scrollTop),0);
     await p.keyboard.press('Escape');
     await current.waitFor({state:'detached'});
     assert.equal(await trigger.evaluate(el=>el===document.activeElement),true);
   };
   await checkHelp('today',/Отметь то, что уже сделала/);
   await checkHelp('rhythm',/за неделю вокруг выбранного дня/);
   await p.getByRole('button',{name:'Библиотека практик',exact:true}).click();
   await checkHelp('library',/Стартовые ориентиры за одно выполнение/);
   assert.ok(await p.getByRole('heading',{name:'Библиотека практик',exact:true}).isVisible());
   assert.deepEqual(await snapshot(),after);
   await p.getByRole('button',{name:'Создать свою',exact:true}).click();
   const form=p.locator('#practiceFormV45');
   await form.locator('[name=name]').fill('Любая моя практика');
   await form.locator('[name=rewardGold]').fill('100');
   await form.getByText(/Большая награда/).waitFor();
   await checkHelp('practice',/не мешает сохранить практику/);
   assert.equal(await form.locator('[name=rewardGold]').inputValue(),'100');
   await form.getByRole('button',{name:'Сохранить',exact:true}).click();
   assert.ok((await snapshot()).practices.some(x=>x.name==='Любая моя практика'&&x.rewardRecipe.gold===100));
   for(const [key,copy] of [['battles',/Босс — это большое/],['buffs',/временные состояния/],['rewards',/свои награды за реальные дела/],['year',/Календарь помогает/]]){
     await p.locator('.top-tabs [data-nav='+key+']').click();
     await checkHelp(key,copy);
   }
   await p.locator('.top-tabs [data-nav=world]').click();
   await checkHelp('map',/Открой любой из семи/);
   await p.locator('[data-world-house=infrastructure]').first().click();
   await checkHelp('town',/Выбери участок на сцене/);
   for(const [section,key,copy] of [['projects','projects',/В больших проектах/],['market','market',/Построй Сигнальную башню/],['collection','artifacts',/Артефакты находят/],['journal','journal',/последние события мира/]]){
     await p.locator('[data-world-page='+section+']').click();
     await checkHelp(key,copy);
   }
   await p.locator('[data-world-page=collection]').click();
   await p.locator('[data-world-collection=people]').click();
   await checkHelp('people',/собраны хранители Домов/);
   await p.locator('.top-tabs [data-nav=today]').click();
   const latest=await snapshot();
   await ctx.setOffline(true);
   await p.reload();
   await helpButton.click();
   await help.waitFor();
   assert.equal(await p.locator('#foodToday').inputValue(),'1350');
   const reloaded=await snapshot();
   assert.deepEqual(reloaded.campaigns,latest.campaigns);
   assert.deepEqual(reloaded.wallet,latest.wallet);
   assert.equal(reloaded.practices.find(x=>x.name==='Любая моя практика').rewardRecipe.gold,100);
   assert.deepEqual(errors,[]);assert.deepEqual(forbidden,[]);
   await ctx.close();
   console.log('PASS',viewport.width,'help across all main screens, library and editor, advisory reward, calorie bank and offline');
  }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
