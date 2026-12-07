const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {resolve,extname,sep}=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=resolve(process.argv[2]||'/tmp/rpg-vit-seed-qa');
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
  let fresh;
  for(const [index,viewport] of [{width:1280,height:960},{width:320,height:640}].entries()){
   const ctx=await browser.newContext({viewport});
   const errors=[],forbidden=[];
   await ctx.route('**/*',r=>{if(r.request().url().startsWith(origin+'/'))return r.continue();forbidden.push(r.request().url());return r.abort();});
   if(index===1)await ctx.addInitScript(saved=>{
     if(!localStorage.getItem('rpg-life-v4'))localStorage.setItem('rpg-life-v4',JSON.stringify(saved));
   },fresh);
   const p=await ctx.newPage();p.setDefaultTimeout(7500);p.on('pageerror',e=>errors.push(e.message));
   const snapshot=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('rpg-life-v4')));
   await p.goto(origin+'/RPG-Life/');
   await p.locator('.app-shell').waitFor();
   await p.waitForFunction(()=>navigator.serviceWorker.controller!==null);
   const practice=p.locator('[data-practice=qa-vitamins-example]');
   const group=p.locator('details.activity-menu').filter({has:practice});
   if(!await group.evaluate(el=>el.open))await group.locator('summary').click();
   await practice.click();
   for(const name of ['Витамин А','Омега','Магний'])assert.equal(await p.locator('#logFormV17').getByRole('checkbox',{name,exact:true}).count(),1);
   await p.locator('#modal .close').click();
   const s=await snapshot();
   assert.equal(s.practices.filter(x=>x.templateId==='vitamins').length,1);
   if(index===0){
     fresh={...s,practices:s.practices.filter(x=>x.templateId!=='vitamins'),wallet:{...s.wallet,gold:9},practiceLogs:[{id:'owner-fixture',practiceId:'walk',date:'2026-11-19',metrics:{},options:[],note:'existing record',rewardGoldGranted:0}]};
   }else{
     assert.deepEqual(s.practiceLogs,fresh.practiceLogs);
     assert.deepEqual(s.wallet,fresh.wallet);
   }
   await ctx.setOffline(true);
   await p.reload();
   await p.locator('.app-shell').waitFor();
   assert.equal((await snapshot()).practices.filter(x=>x.templateId==='vitamins').length,1);
   assert.deepEqual(errors,[]);assert.deepEqual(forbidden,[]);
   await ctx.close();
   console.log('PASS',viewport.width,index?'existing test profile preserved, no duplicates on offline reload':'new test profile, three checkboxes');
  }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
