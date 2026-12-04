const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {resolve,extname,sep}=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=resolve(process.argv[2]||'/tmp/rpg-chest-dist');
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
   assert.equal(await p.locator('.top-tabs [data-nav=branches]').count(),0);
   await p.locator('.top-tabs [data-nav=world]').click();
   assert.equal(await p.locator('.w-pin[data-world-house]').count(),7);
   // Add a legacy victory without a receipt to this synthetic, isolated profile.
   await p.evaluate(()=>{
     state.bosses.push({id:'historic-fixture',title:'Предыдущая победа',rank:'gold',run:1,stages:[],microtasks:[],final:[],
       victoryConfirmed:true,victoryRewardClaimed:true,status:'defeated',victoryDate:'2026-08-08',
       victoryHistory:[{run:1,date:'2026-08-08',rank:'gold',rewardGold:0,rewardDiamonds:1}]});
     save();render();
   });
   const before=await snapshot();
   await p.locator('[data-qa-chest-boss]').click();
   const id='qa-chest-demo';
   const task=p.locator('[data-final-v12^="'+id+':"]');
   await task.locator("xpath=ancestor::details[1]/summary").click();
   await task.check();
   assert.deepEqual((await snapshot()).houseResources,before.houseResources);
   await p.locator('[data-win-v12="'+id+'"]').click();
   assert.deepEqual((await snapshot()).wallet,before.wallet);
   await p.locator('#confirmWinV12').click();
   await p.locator('#modal [data-boss-chest]').waitFor();
   await p.waitForFunction(()=>[...document.querySelectorAll('#modal [data-boss-chest] img')].length>0&&[...document.querySelectorAll('#modal [data-boss-chest] img')].every(i=>i.complete&&i.naturalWidth));
   const won=await snapshot(),historical=won.bosses.find(b=>b.id==='historic-fixture');
   const boss=won.bosses.find(b=>b.id===id),receipt=boss.victoryHistory[0].chest;
   assert.equal(boss.victoryHistory.length,1);assert.equal(won.wallet.diamonds,before.wallet.diamonds+1);
   assert.equal(historical.victoryHistory[0].chest,undefined);
   const amounts=Object.values(receipt.materials),count=amounts.reduce((a,b)=>a+b,0);
   assert.ok(count>=4&&count<=6);
   for(const [key,n] of Object.entries(receipt.materials))assert.equal(won.houseResources[key],(before.houseResources[key]||0)+n);
   // Receipt is part of the stored victory, not tied to modal visibility.
   await ctx.setOffline(true);
   await p.reload();
   await p.locator('.app-shell').waitFor();
   const reopened=await snapshot();
   assert.deepEqual(reopened.bosses.find(b=>b.id===id).victoryHistory,boss.victoryHistory);
   assert.deepEqual(reopened.wallet,won.wallet);
   assert.deepEqual(reopened.houseResources,won.houseResources);
   assert.deepEqual(errors,[]);assert.deepEqual(forbidden,[]);
   await ctx.close();
   console.log('PASS',viewport.width,'world stays accessible, final checkbox pays nothing, confirmation awards chest and diamond once, icons, legacy preserved, offline reboot.');
  }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
