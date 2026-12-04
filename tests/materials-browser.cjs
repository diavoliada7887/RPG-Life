const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {resolve,extname,sep}=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=resolve(process.argv[2]||'/tmp/rpg-materials-dist');
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css',
  '.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
async function run(){
 const server=http.createServer(async(req,res)=>{
  const path=new URL(req.url,'http://127.0.0.1').pathname;
  const file=resolve(root,'.'+path+(path.endsWith('/')?'index.html':''));
  if(!file.startsWith(root+sep))return void res.writeHead(404).end();
  try{const body=await fs.readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'}).end(body);}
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
   await page.goto(origin+'/RPG-Life/');
   await page.locator('.app-shell').waitFor();
   await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
   const zero=await snapshot();
   assert.deepEqual(zero.wallet,{gold:0,diamonds:0});assert.equal(zero.practiceLogs.length,0);
   assert.ok(Object.values(zero.houseResources).every(x=>x===0));
   const open=async locator=>{
    await locator.evaluate(el=>{for(let node=el.parentElement;node;node=node.parentElement)if(node.tagName==='DETAILS')node.open=true;});
    await locator.click();
   };
   await open(page.locator('[data-edit-practice=qa-material-english]'));
   const editor=page.locator('#practiceFormV45');
   await editor.locator('[name=houseResource_study]').waitFor();
   await editor.locator('[name=rewardGold]').fill('30');
   await editor.locator('[name=houseResource_study]').fill('6');
   await editor.locator('button[type=submit],button.primary').last().click();
   async function earn(id,house,qty){
    const value=(await snapshot()).houseResources[house];
    await open(page.locator('[data-practice=qa-material-'+id+']'));
    const form=page.locator('#logFormV17,#logForm').first();
    await form.locator('button[type=submit],button.primary').last().click();
    await page.waitForFunction(({house,next})=>JSON.parse(localStorage.getItem('rpg-life-v4')).houseResources[house]===next,{house,next:value+qty});
   }
   for(let i=0;i<3;i++)await earn('home','infrastructure',3);
   for(let i=0;i<2;i++)await earn('english','study',6);
   for(let i=0;i<2;i++)await earn('drawing','creative',3);
   assert.equal((await snapshot()).wallet.gold,172);
   // Only the test adds stock after checking real practice payments above.
   await page.evaluate(()=>{
    state.wallet.gold+=300;
    for(const [house,quantity] of Object.entries({infrastructure:51,work:15,study:10}))
      state.houseResources[house]=Number(state.houseResources[house]||0)+quantity;
    save();render();
   });
   await world();
   await page.locator('[data-world-page=projects]').click();
   assert.equal(await page.locator('[aria-label="Материалы Домов"] :is(svg,img)').count(),7);
   assert.ok(await page.locator('[data-world-project=garden-of-inventions]').isDisabled());
   await map();
   const select=id=>page.locator('.w-pin[data-world-house='+id+']').click();
   async function build(id){
    await page.locator('[data-world-building='+id+']').click();
    await page.locator('[data-world-buy='+id+']').click();
    await page.locator('[data-world-confirm]').click();
    assert.equal((await snapshot()).world.buildings[id].level,1);
   }
   await select('infrastructure');await build('homestead');await build('greenhouse');await map();
   await select('study');await build('cartography');await map();
   await select('creative');await build('atelier');
   await page.locator('[data-world-page=projects]').click();
   const project=page.locator('[data-world-project=garden-of-inventions]');
   await project.click();
   await page.getByRole('group',{name:'Подтверждение проекта'}).getByRole('button',{name:'Отмена',exact:true}).click();
   assert.equal((await snapshot()).wallet.gold,97);
   await project.click();
   await page.getByRole('button',{name:'Подтвердить проект',exact:true}).click();
   const done=await snapshot();
   assert.equal(done.wallet.gold,57);
   assert.equal(done.houseResources.infrastructure,5);
   assert.equal(done.houseResources.study,5);
   assert.equal(done.houseResources.creative,1);
   await page.locator('[data-world-project-site=invention-garden]').click();
   await page.locator('[data-world-explore=invention-garden]').click();
   assert.ok((await snapshot()).world.inventory['invention-garden']);
   await ctx.setOffline(true);
   await page.reload();await day();await world();
   const restored=await snapshot();
   assert.equal(restored.wallet.gold,57);assert.equal(restored.practiceLogs.length,7);
   assert.equal(restored.practices.find(p=>p.id==='qa-material-english').houseResourceRewards.study,6);
   assert.equal(restored.world.operations.filter(o=>o.type==='project').length,1);
   assert.ok(restored.world.inventory['invention-garden']);
   assert.deepEqual(errors,[]);assert.deepEqual(forbidden,[]);
   await ctx.close();
   console.log('PASS',viewport.width,'clean fixture, editable real-practice rewards, separate materials, three-house project, unlocked finding, and no reseed offline');
  }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
