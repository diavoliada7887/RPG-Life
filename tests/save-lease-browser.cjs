const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {join,resolve,extname,sep}=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=resolve(__dirname,'..'),key='rpg-life-v4',lease='rpg-life-v4:session-writer';
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css',
  '.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
async function run(){
  const server=http.createServer(async(req,res)=>{
    const path=new URL(req.url,'http://127.0.0.1').pathname;
    if(path==='/seed')return res.writeHead(200,{'Content-Type':mime['.html']}).end('<!doctype html><title>Fixture</title>');
    if(!path.startsWith('/RPG-Life/'))return res.writeHead(404).end();
    const file=resolve(root,path.slice('/RPG-Life/'.length)||'index.html');
    if(!file.startsWith(root+sep))return res.writeHead(404).end();
    try{res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'}).end(await fs.readFile(file));}
    catch{if(!res.headersSent)res.writeHead(404);res.end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try{
    browser=await chromium.launch(process.env.RPG_CHROMIUM?{executablePath:process.env.RPG_CHROMIUM}:{});
    const origin='http://127.0.0.1:'+server.address().port, url=origin+'/RPG-Life/';
    const context=await browser.newContext();
    await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
    await context.addInitScript(()=>{
      window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:null}})}})};
    });
    const newTab=async(errors,viewport)=>{const page=await context.newPage();if(viewport)await page.setViewportSize(viewport);
      page.on('pageerror',e=>errors.push(e.message));return page;};
    const errors=[];
    const seed=await newTab(errors);
    const a=await newTab(errors), b=await newTab(errors,{width:390,height:844});
    await seed.goto(origin+'/seed');
    // Simultaneous real same-origin launches; either side may win.
    await Promise.all([a.goto(url),b.goto(url)]);
    await seed.waitForFunction(async name=>{
      const q=await navigator.locks.query();
      return q.held.filter(x=>x.name===name).length===1 && q.pending.filter(x=>x.name===name).length===1;
    },lease);
    const first=await a.evaluate(()=>window.RPGSaveLease.active())?a:b, second=first===a?b:a;
    await first.locator('.app-shell').waitFor();
    await second.locator('#rpgWriterGate').waitFor();
    assert.match(await second.locator('#rpgWriterStatus').innerText(),/другую вкладку/);
    const noBoot=await second.evaluate(()=>{
      try{window.RPGSaveLease.assertActive();return false;}catch{
        return typeof window.commitRpgConstruction==='undefined' && document.querySelector('.app-shell').inert;
      }
    });
    assert.ok(noBoot,'the second tab does not initialize writers or a stale in-memory copy');
    await first.waitForFunction(()=>navigator.serviceWorker.controller!==null);
    const command={id:'courtyard',at:'2026-12-04T10:00:00Z'};
    const before=await first.evaluate(k=>localStorage.getItem(k),key);
    const seeded=await first.evaluate(({k,before})=>{
      const state=JSON.parse(before);
      state.wallet.gold=65;state.houseResources.health=4;
      // The public app writer performs this fixture update under the same real lock.
      window.writeRpgSnapshot(state,before);
      return localStorage.getItem(k);
    },{k:key,before});
    const firstAttempt=await first.evaluate(({command,seeded})=>{
      const a=window.commitRpgConstruction(command,seeded),b=window.commitRpgConstruction(command,seeded);
      return {first:a.ok,second:b.reason};
    },{command,seeded});
    assert.deepEqual(firstAttempt,{first:true,second:'stale-snapshot'});
    const saved=await second.evaluate(k=>localStorage.getItem(k),key);
    assert.equal(JSON.parse(saved).wallet.gold,40);
    assert.equal(JSON.parse(saved).houseResources.health,2);
    assert.equal(JSON.parse(saved).world.operations.length,1);
    // Transfer writer to the already-open second tab, with no network available.
    await context.setOffline(true);
    await first.close();
    await second.locator('.app-shell').waitFor();
    const resumed=await second.evaluate(({command,k})=>{
      const raw=localStorage.getItem(k), before=JSON.parse(raw);
      const duplicate=window.commitRpgConstruction(command,raw);
      const old=JSON.parse(raw);
      old.dayMemories={'2026-12-04':'second-tab-fixture'};
      window.writeRpgSnapshot(old,raw);
      return {duplicate:duplicate.reason,gold:before.wallet.gold,world:before.world};
    },{command,k:key});
    assert.equal(resumed.duplicate,'already-built');
    assert.equal(resumed.gold,40);
    assert.equal(resumed.world.operations.length,1);
    assert.equal(JSON.parse(await seed.evaluate(k=>localStorage.getItem(k),key)).dayMemories['2026-12-04'],'second-tab-fixture');
    await context.close();
    assert.deepEqual(errors,[]);
    const broken=await browser.newContext();
    await broken.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
    await broken.addInitScript(()=>Object.defineProperty(navigator,'locks',{value:undefined}));
    const noLocks=await broken.newPage();
    await noLocks.goto(url);
    assert.match(await noLocks.locator('#rpgWriterStatus').innerText(),/не поддерживает/);
    assert.equal(await noLocks.evaluate(k=>localStorage.getItem(k),key),null);
    assert.equal(await noLocks.evaluate(()=>typeof window.commitRpgConstruction),'undefined');
    await broken.close();
    console.log('PASS: native Chromium writer contention, one purchase, offline handoff, current snapshot, and fail-closed unsupported browser.');
  }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
