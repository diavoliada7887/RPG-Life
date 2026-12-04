const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {resolve,extname,sep}=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=resolve(process.argv[2]||'/tmp/rpg-recipe-dist');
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
  for(const viewport of [{width:1280,height:960},{width:390,height:844}]){
   const ctx=await browser.newContext({viewport});
   const errors=[], forbidden=[];
   await ctx.route('**/*',r=>{if(r.request().url().startsWith(origin+'/'))return r.continue();forbidden.push(r.request().url());return r.abort();});
   const page=await ctx.newPage();page.setDefaultTimeout(7500);page.on('pageerror',e=>errors.push(e.stack));
   const snapshot=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('rpg-life-v4')));
   const day=()=>page.locator('.top-tabs [data-nav=today]').click();
   const world=()=>page.locator('.top-tabs [data-nav=world]').click();
   const map=()=>page.locator('[data-world-page=map]').click();
   const house=id=>page.locator('.w-pin[data-world-house='+id+']').click();
   const form=page.locator('#practiceFormV45');
   async function expand(locator){await locator.evaluate(el=>{for(let node=el.parentElement;node;node=node.parentElement)if(node.tagName==='DETAILS')node.open=true;});await locator.click();}
   async function log(id,minutes){
    const count=(await snapshot()).practiceLogs.length;
    await expand(page.locator('[data-practice="'+id+'"]').first());
    const f=page.locator('#logFormV17,#logForm').first();
    if(minutes!==undefined)await f.locator('[name=m0]').fill(String(minutes));
    await f.locator('button[type=submit],button.primary').last().click();
    await page.waitForFunction(count=>{
      const s=JSON.parse(localStorage.getItem('rpg-life-v4')),l=s.practiceLogs.at(-1);
      return s.practiceLogs.length===count+1&&!!l?.recipeAward;
    },count);
   }
   async function build(id){
    await page.locator('[data-world-building='+id+']').click();
    await page.locator('[data-world-buy='+id+']').click();
    await page.locator('[data-world-confirm]').click();
    assert.equal((await snapshot()).world.buildings[id].level,1);
   }
   await page.goto(origin+'/RPG-Life/');
   try {await page.locator('.app-shell').waitFor({timeout:8000});} catch(e){console.error(errors,forbidden,await page.locator('#rpgWriterStatus').textContent());throw e;}
   await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
   assert.equal((await snapshot()).wallet.gold,0);
   const {starter}=require('../game/practice-templates.js');
   assert.deepEqual((await snapshot()).practices.map(p=>p.id),starter().map(p=>p.id));
   assert.equal(await page.locator('.resources31,.resource-grid23,.state-now23').count(),0);
   await log('training');
   assert.deepEqual((await snapshot()).practiceLogs.at(-1).recipeAward.materials,{health:8,presence:2});
   assert.equal(await page.locator('#practice-receipt img').count(),2);
   await page.locator('[data-receipt-close]').click();
   await log('training');
   assert.equal((await snapshot()).practiceLogs.at(-1).recipeAward.reason,'reward-cap');
   await page.locator('[data-receipt-close]').click();
   await log('reading');
   assert.equal((await snapshot()).practiceLogs.at(-1).recipeAward.materials.study,4);
   await page.locator('[data-receipt-close]').click();
   await page.locator('[data-open-practice-library]').first().click();
   await expand(page.locator('[data-new-from-template=skill]'));
   await form.locator('[name=name]').fill('Английский: мой навык');
   await form.locator('[name=recipeCompletion]').fill('Пройти урок и использовать пять новых слов.');
   await form.locator('[name=rewardGold]').fill('22');
   await form.locator('[name=recipeMaterial_study]').fill('8');
   await form.locator('[data-material-add]').click();
   await form.locator('[name=materialToAdd]').selectOption('publicity');
   await form.locator('[name=recipeMaterial_publicity]').fill('2');
   assert.equal(await form.locator('[name=recipeMode]').isVisible(),false);
   if(process.env.RPG_SCREENSHOTS){
     await fs.mkdir(process.env.RPG_SCREENSHOTS,{recursive:true});
     await page.locator('#modal').screenshot({path:resolve(process.env.RPG_SCREENSHOTS,`RPG-Life-editor-${viewport.width}.png`)});
   }
   await form.locator('.modal-actions .primary').click();
   const english=(await snapshot()).practices.find(p=>p.name==='Английский: мой навык');
   assert.equal(english.rewardRecipe.completion,'Пройти урок и использовать пять новых слов.');
   await log(english.id);
   assert.deepEqual((await snapshot()).practiceLogs.at(-1).recipeAward.materials,{study:8,publicity:2});
   await page.locator('[data-receipt-world]').click();await house('study');await build('library');
   await page.waitForFunction(()=>document.querySelector('[data-world-building=library] img')?.naturalWidth>0);
   await day();await log('meditation');
   const meditation=(await snapshot()).practiceLogs.at(-1).recipeAward;
   assert.deepEqual(meditation.materials,{presence:4,creative:2});assert.deepEqual(meditation.effects||{},{});
   await page.locator('[data-receipt-close]').click();
   await log('meal-prep',4);
   assert.deepEqual((await snapshot()).practiceLogs.at(-1).recipeAward.materials,{health:3,infrastructure:10});
   await page.locator('[data-receipt-close]').click();
   await page.locator('.top-tabs [data-nav=buffs]').click();
   const pantry=page.locator('.buff-card23').filter({hasText:'Кладовая полна'});
   await pantry.locator('.buff-status23').getByText('✦ Активен').waitFor({timeout:5000});
   await day();
   await log('cooking');
   assert.equal((await snapshot()).practiceLogs.at(-1).recipeAward.reason,'reward-cap');
   await page.locator('[data-receipt-close]').click();
   await expand(page.locator('[data-edit-practice="'+english.id+'"]').first());
   await form.locator('#archivePracticeV45').click();
   assert.equal((await snapshot()).practices.find(p=>p.id===english.id).archived,true);
   assert.equal(await page.locator('[data-practice="'+english.id+'"]').count(),0);
   await page.locator('[data-open-practice-library]').first().click();
   await expand(page.locator('[data-restore-practice="'+english.id+'"]'));
   assert.ok(!(await snapshot()).practices.find(p=>p.id===english.id).archived);
   assert.equal(await page.locator('[data-practice="'+english.id+'"]').count(),1);
   const before=await snapshot();
   await ctx.setOffline(true);
   await page.reload();await world();await house('study');
   const saved=await snapshot();
   assert.deepEqual(saved.world.buildings,before.world.buildings);
   assert.deepEqual(saved.wallet,before.wallet);
   assert.deepEqual(saved.houseResources,before.houseResources);
   assert.deepEqual(saved.practiceLogs,before.practiceLogs);
   assert.deepEqual(errors,[]);assert.deepEqual(forbidden,[]);
   await ctx.close();
   console.log('PASS',viewport.width,'first launch, fixed rewards and caps, template copy, simple editor, icon receipt, independent buffs, library construction, archive and offline.');
  }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
