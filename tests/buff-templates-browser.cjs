const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {resolve,extname,sep}=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=resolve(process.argv[2]||'/tmp/rpg-buffs-qa');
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
   await p.clock.setFixedTime(new Date('2026-12-09T12:00:00Z'));
   await p.goto(origin+'/RPG-Life/');
   await p.locator('.app-shell').waitFor();
   await p.waitForFunction(()=>navigator.serviceWorker.controller!==null);
   const buffNav=p.locator('.top-tabs [data-nav=buffs]');
   await buffNav.click();
   assert.equal(await p.locator('[data-buff-template-card]').count(),5);
   await p.waitForFunction(()=>[...document.querySelectorAll('.buff-template-card img')].every(i=>i.naturalWidth===120));
   assert.match(await p.locator('[data-buff-template-card=easy-stride] img').getAttribute('src'),/01-moss-hare/);
   assert.ok(await p.locator('.buff-template-library').evaluate(el=>el.scrollWidth<=el.clientWidth));
   if(process.env.RPG_BUFF_SCREENSHOT&&viewport.width===320)await p.locator('.buff-template-library').screenshot({path:process.env.RPG_BUFF_SCREENSHOT});
   const id='buff-template-easy-stride';
   const picker=p.locator('[data-buff-template=easy-stride]');
   const card=p.locator('.buff-card23').filter({has:p.getByRole('heading',{name:'Лёгкий шаг',exact:true})});
   const before=await snapshot();
   assert.ok(!before.buffDefinitions.some(x=>x.id===id));
   await picker.click();
   await p.locator('#modal .close').click();
   assert.deepEqual(await snapshot(),before);
   await picker.click();
   const form=p.locator('#buffTemplateForm');
   const practice=await form.locator('[name=practice]').inputValue();
   assert.ok(practice,'A matching starter practice is selected');
   await form.getByRole('button',{name:'Добавить баф',exact:true}).click();
   await card.waitFor();
   const added=await snapshot();
   assert.deepEqual(added.buffDefinitions.filter(b=>b.id!==id),before.buffDefinitions);
   assert.deepEqual(added.wallet,before.wallet);
   assert.equal(added.buffDefinitions.find(b=>b.id===id).startDate,'2026-12-09');
   assert.equal(await picker.count(),0);
   assert.match(added.buffDefinitions.find(b=>b.id===id).imageData,/01-moss-hare/);
   const portrait=()=>card.locator('.buff-thumb23 img').getAttribute('src');
   await p.evaluate(id=>{
     const b=state.buffDefinitions.find(x=>x.id===id);
     b.imageData='assets/rpg/resource-icons/health.png';save();render();
   },id);
   assert.match(await portrait(),/01-moss-hare/);
   await p.evaluate(id=>{
     const b=state.buffDefinitions.find(x=>x.id===id);
     b.imageData='assets/rpg/spirit_buff_01.png';b.imagePath='fake/buffs/old.png';save();render();
   },id);
   assert.match(await portrait(),/spirit_buff_01/);
   const edit=card.locator('[data-edit-buff38]');
   await edit.click();
   const editor=p.locator('#buffForm38');
   assert.equal(await editor.locator('[data-buff-creature]').count(),8);
   await p.waitForFunction(()=>[...document.querySelectorAll('.buff-creature-picker img')].every(i=>i.naturalWidth===120));
   const moth=editor.getByRole('button',{name:'Лунная мотылька',exact:true});
   await moth.click();
   assert.equal(await moth.getAttribute('aria-pressed'),'true');
   await p.locator('#modal .close').click();
   assert.match(await portrait(),/spirit_buff_01/);
   await edit.click();
   await moth.click();
   await editor.getByRole('button',{name:'Сохранить',exact:true}).click();
   await p.waitForFunction(id=>JSON.parse(localStorage.getItem('rpg-life-v4')).buffDefinitions.some(b=>b.id===id&&b.imageData.includes('08-moon-moth')&&!b.imagePath),id);
   assert.match(await portrait(),/08-moon-moth/);
   const inject=dates=>p.evaluate(({dates,practice})=>{
     dates.forEach((date,i)=>state.practiceLogs.push({id:'buff-fixture-'+date+'-'+i,practiceId:practice,date,metrics:{},options:[]}));
     save();render();
   },{dates,practice});
   await inject(['2026-12-07','2026-12-08','2026-12-09','2026-12-09']);
   assert.equal((await snapshot()).buffClaims.filter(b=>b.buffId===id).length,0);
   await p.clock.setFixedTime(new Date('2026-12-12T12:00:00Z'));
   await inject(['2026-12-10','2026-12-11']);
   const earned=await snapshot();
   const claims=earned.buffClaims.filter(b=>b.buffId===id);
   assert.equal(claims.length,1);
   assert.equal(claims[0].gold,5);
   assert.equal(claims[0].diamonds,0);
   assert.deepEqual(earned.currencyLedger.filter(t=>t.sourceId===id).map(t=>t.gold),[5]);
   await buffNav.click();
   assert.deepEqual((await snapshot()).wallet,earned.wallet);
   await ctx.setOffline(true);
   await p.reload();
   await buffNav.click();
   await card.waitFor();
   await p.waitForFunction(()=>[...document.querySelectorAll('.buff-template-card img')].every(i=>i.naturalWidth===120));
   assert.match(await portrait(),/08-moon-moth/);
   assert.equal((await snapshot()).buffClaims.filter(b=>b.buffId===id).length,1);
   assert.deepEqual((await snapshot()).wallet,earned.wallet);
   assert.deepEqual(errors,[]);assert.deepEqual(forbidden,[]);
   await ctx.close();
   console.log('PASS',viewport.width,'5 creature cards, 8 selectable portraits, existing art preserved, save, offline, weekly reward');
  }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
