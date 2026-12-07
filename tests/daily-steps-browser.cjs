const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {resolve,extname,sep}=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=resolve(process.argv[2]||'/tmp/rpg-steps-qa');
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
   const ctx=await browser.newContext({viewport,timezoneId:'Asia/Yekaterinburg'});
   const errors=[],forbidden=[];
   await ctx.route('**/*',r=>{if(r.request().url().startsWith(origin+'/'))return r.continue();forbidden.push(r.request().url());return r.abort();});
   const p=await ctx.newPage();p.setDefaultTimeout(7500);p.on('pageerror',e=>errors.push(e.message));
   const snapshot=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('rpg-life-v4')));
   await p.clock.setFixedTime(new Date('2026-12-12T20:00:00Z'));
   await p.goto(origin+'/RPG-Life/');
   await p.locator('.app-shell').waitFor();
   await p.waitForFunction(()=>navigator.serviceWorker.controller!==null);
   assert.equal(await p.locator('#app .states-top').count(),0);
   assert.equal(await p.locator('#app .v2-grid > :last-child').getAttribute('class').then(x=>x.includes('rhythm-card23')),true);
   const paired=p.locator('.day-health-pair');
   const bank=paired.locator('article').filter({has:p.locator('#foodToday')});
   const stepsCard=paired.locator('#dailySteps');
   const [b,sb]=await Promise.all([bank.boundingBox(),stepsCard.boundingBox()]);
   if(viewport.width===1280){
     assert.equal(b.y,sb.y);
     assert.ok(b.x+b.width<=sb.x);
   }else{
     assert.equal(b.x,sb.x);
     assert.ok(b.y+b.height<=sb.y);
   }
   const input=p.locator('#dailySteps input[name=steps]');
   const form=p.locator('#dailySteps form');
   assert.equal(await p.locator('.day-strip .selected').getAttribute('data-date'),'2026-12-13');
   const record=async(date,n)=>{
     await p.locator('.day-strip [data-date="'+date+'"]').click();
     await input.fill(String(n));
     await form.locator('button').click();
     assert.equal(await input.inputValue(),String(n));
   };
   await record('2026-12-07',9000);
   await record('2026-12-07',10000);
   for(const date of ['08','09','10','11'])await record('2026-12-'+date,10000);
   await record('2026-12-11',10500);
   const s=await snapshot(),steps=s.practiceLogs.filter(l=>l.practiceId==='steps');
   assert.equal(steps.length,5);
   assert.equal(s.buffClaims.filter(b=>b.buffId==='buff-seven-mile-trail').length,1);
   assert.equal(s.currencyLedger.filter(t=>t.sourceId==='buff-seven-mile-trail').at(0).gold,10);
   await p.locator('.top-tabs [data-nav=buffs]').click();
   await p.locator('.steps-buff').getByText(/50.500/).waitFor();
   await p.locator('.steps-buff').getByText(/золота уже получено/).waitFor();
   await ctx.setOffline(true);
   await p.reload();
   await p.locator('.top-tabs [data-nav=buffs]').click();
   await p.locator('.steps-buff').getByText(/50.500/).waitFor();
   assert.equal((await snapshot()).buffClaims.filter(b=>b.buffId==='buff-seven-mile-trail').length,1);
   assert.deepEqual(errors,[]);assert.deepEqual(forbidden,[]);
   await ctx.close();
   console.log('PASS',viewport.width,'daily step entry and edit, 50000 weekly threshold, exactly-once gold, offline');
  }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
