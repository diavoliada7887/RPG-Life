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
   const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.stack));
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
   await expand(page.locator('.activity-menus [data-add-practice=study]').first());
   await form.locator('[name=name]').fill('Английский: мой рецепт');
   await form.locator('[name=recipeEnabled]').check();
   await form.locator('[name=recipeMode]').selectOption('minutes');
   await form.locator('[name=recipeUnitSize]').fill('30');
   await form.locator('[name=recipeMetric]').fill('Минут');
   await form.locator('[name=rewardGold]').fill('20');
   await form.locator('[name=recipeMaterial_study]').fill('8');
   await form.locator('[name=recipeMaterial_publicity]').fill('2');
   await form.locator('[name=recipeMaterial_creative]').fill('1');
   await form.locator('[name=recipeWeeklyTarget]').fill('5');
   await form.locator('button[type=submit],button.primary').last().click();
   const english=(await snapshot()).practices.find(p=>p.name==='Английский: мой рецепт');
   assert.equal(english.rewardRecipe.unitSize,30);
   await day();
   await log(english.id,25);assert.equal((await snapshot()).wallet.gold,0);
   await log(english.id,30);
   const entered=await snapshot();
   assert.deepEqual(entered.houseResources,{health:0,presence:0,work:0,creative:1,study:8,publicity:2,infrastructure:0});
   assert.equal(entered.wallet.gold,20);
   await world();await house('study');await build('library');
   await page.waitForFunction(()=>document.querySelector('[data-world-building=library] img')?.naturalWidth>0);
   assert.equal((await snapshot()).wallet.gold,0);
   await day();await log('qa-recipe-meditation');
   const meditation=(await snapshot()).practiceLogs.at(-1).recipeAward;
   assert.deepEqual(meditation.materials,{presence:4,creative:3});assert.deepEqual(meditation.effects,{calm:3});
   await log('qa-recipe-food');await log('qa-recipe-food');
   await world();await map();await house('infrastructure');await build('homestead');
   await page.locator('[data-world-building=greenhouse]').click();
   assert.ok(await page.locator('[data-world-buy=greenhouse]').isDisabled());
   await day();
   for(let i=0;i<4;i++)await log('qa-recipe-food');
   for(let i=0;i<2;i++)await log('qa-recipe-program');
   for(let i=0;i<4;i++)await log(english.id,30);
   await world();await map();await house('infrastructure');
   const before=await snapshot();await build('greenhouse');
   const after=await snapshot();
   assert.equal(before.wallet.gold-after.wallet.gold,250);
   for(const [k,q] of Object.entries({infrastructure:40,work:15,study:10}))assert.equal(before.houseResources[k]-after.houseResources[k],q);
   await page.locator('[data-world-explore=glass-orchard]').click();
   assert.ok((await snapshot()).world.inventory['glass-orchard']);
   await ctx.setOffline(true);
   await page.reload();await world();await house('infrastructure');
   const saved=await snapshot();
   assert.equal(saved.world.buildings.greenhouse.level,1);
   assert.equal(saved.world.buildings.library.level,1);
   assert.equal(saved.practiceLogs.find(l=>l.id===entered.practiceLogs.at(-1).id).recipeAward.materials.study,8);
   assert.ok(saved.world.inventory['glass-orchard']);
   assert.deepEqual(errors,[]);assert.deepEqual(forbidden,[]);
   await ctx.close();
   console.log('PASS',viewport.width,'created recipe, three materials, threshold/no threshold, library, meditation, household practice, complex greenhouse, exploration and reload offline');
  }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
