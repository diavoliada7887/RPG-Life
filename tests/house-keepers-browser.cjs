const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {resolve,extname,sep}=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=resolve(process.argv[2]||'/tmp/rpg-keeper-dist');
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
   const errors=[],forbidden=[];
   await ctx.route('**/*',r=>{if(r.request().url().startsWith(origin+'/'))return r.continue();forbidden.push(r.request().url());return r.abort();});
   const p=await ctx.newPage();p.setDefaultTimeout(7500);p.on('pageerror',e=>errors.push(e.message));
   const snapshot=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('rpg-life-v4')));
   await p.goto(origin+'/RPG-Life/');
   await p.locator('.app-shell').waitFor();
   await p.waitForFunction(()=>navigator.serviceWorker.controller!==null);
   const world=()=>p.locator('.top-tabs [data-nav=world]').click();
   await world();
   await p.locator('[data-world-page=collection]').click();
   await p.locator('[data-world-collection=people]').click();
   assert.equal(await p.locator('[data-world-roster-keeper]').count(),7);
   await p.waitForFunction(()=>[...document.querySelectorAll('.w-items img.w-keeper-preview')].every(i=>i.complete&&i.naturalWidth));
   await p.locator('[data-world-roster-keeper=gardener]').click();
   assert.equal(await p.locator('[data-world-keeper=gardener]').count(),0);
   assert.ok(await p.locator('[data-world-recruit=gardener]').isDisabled());
   await p.evaluate(()=>{state.wallet.gold=250;state.houseResources.infrastructure=35;save();render();});
   for(const id of ['homestead','pond']){
     await p.locator('[data-world-building='+id+']').click();
     await p.locator('[data-world-buy='+id+']').click();
     await p.locator('[data-world-confirm]').click();
   }
   await p.locator('[data-world-explore=pond-shore]').click();
   const before=await snapshot();
   assert.ok(before.world.characters.includes('gardener'));
   assert.equal(await p.locator('[data-world-keeper=gardener]').count(),0);
   await p.locator('[data-world-recruit=gardener]').click();
   await p.locator('[data-world-cancel]').click();
   assert.deepEqual((await snapshot()).wallet,before.wallet);
   await p.locator('[data-world-recruit=gardener]').click();
   await p.locator('[data-world-confirm]').getByText('Подтвердить приглашение').click();
   const after=await snapshot();
   assert.equal(after.wallet.gold,before.wallet.gold-55);
   assert.equal(after.houseResources.infrastructure,before.houseResources.infrastructure-6);
   assert.equal(after.world.operations.filter(o=>o.type==='recruit').length,1);
   await p.locator('[data-world-keeper=gardener]').click();
   await p.getByText('Поселился в Доме').waitFor();
   await p.waitForFunction(()=>document.querySelector('[data-world-keeper=gardener] img')?.naturalWidth>0);
   if(process.env.RPG_KEEPER_SCREENSHOT&&viewport.width===390)await p.screenshot({path:process.env.RPG_KEEPER_SCREENSHOT,fullPage:true});
   await ctx.setOffline(true);
   await p.reload();
   await p.locator('.app-shell').waitFor();
   await world();
   await p.locator('.w-pin[data-world-house=infrastructure]').click();
   await p.locator('[data-world-keeper=gardener]').waitFor();
   const saved=await snapshot();
   assert.deepEqual(saved.world,after.world);
   assert.deepEqual(saved.wallet,after.wallet);
   assert.equal(await p.locator('[data-world-recruit=gardener]').count(),0);
   assert.deepEqual(errors,[]);assert.deepEqual(forbidden,[]);
   await ctx.close();
   console.log('PASS',viewport.width,'all 7 sprites, old discovery not a purchase, cancel, buy, figure in House, no second purchase, offline reload');
  }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
