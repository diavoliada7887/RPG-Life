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
   const helpButton=p.getByRole('button',{name:'Что это?'});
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
   await ctx.setOffline(true);
   await p.reload();
   await helpButton.click();
   await help.waitFor();
   assert.equal(await p.locator('#foodToday').inputValue(),'1350');
   assert.deepEqual(await snapshot(),after);
   assert.deepEqual(errors,[]);assert.deepEqual(forbidden,[]);
   await ctx.close();
   console.log('PASS',viewport.width,'help, focus, 3 close paths, untouched save, food entry, offline');
  }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
