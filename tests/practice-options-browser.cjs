const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {resolve,extname,sep}=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=resolve(process.argv[2]||'/tmp/rpg-vitamins-qa');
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
   const library=p.getByRole('button',{name:'Библиотека практик',exact:true});
   const editor=p.locator('#practiceFormV45');
   const variants=editor.locator('[aria-label="Варианты с галочками"]');
   const compound=editor.getByRole('checkbox',{name:'Составная практика',exact:true});
   const fields=editor.locator('[name=checkItems]');
   await library.click();
   await p.getByRole('button',{name:'Добавить: Витамины',exact:true}).click();
   await editor.getByText('Желаемое количество',{exact:false}).waitFor();
   assert.match(await editor.locator('[name=rhythmType]').locator('..').textContent(),/раз в 10 дней/);
   assert.equal(await variants.evaluate(el=>!!el.closest('details')),false);
   assert.ok(await compound.isChecked());
   assert.ok(await fields.isVisible());
   await compound.uncheck();
   assert.equal(await fields.isVisible(),false);
   await compound.check();
   assert.equal(await fields.inputValue(),'Витамин А; Омега; Магний');
   await editor.getByRole('button',{name:'Сохранить',exact:true}).click();
   const v=(await snapshot()).practices.find(x=>x.templateId==='vitamins');
   assert.ok(v&&v.rewardGold===0);
   const practice=p.locator('[data-practice="'+v.id+'"]');
   const group=p.locator('details.activity-menu').filter({has:practice});
   if(!await group.evaluate(el=>el.open))await group.locator('summary').click();
   await practice.click();
   const log=p.locator('#logFormV17');
   for(const name of ['Витамин А','Омега','Магний'])assert.equal(await log.getByRole('checkbox',{name,exact:true}).count(),1);
   await log.getByRole('checkbox',{name:'Омега',exact:true}).check();
   await log.getByRole('checkbox',{name:'Магний',exact:true}).check();
   await log.getByRole('button',{name:'Записать',exact:true}).click();
   const saved=(await snapshot()).practiceLogs.find(l=>l.practiceId===v.id);
   assert.deepEqual(saved.checks,['Омега','Магний']);
   assert.deepEqual(saved.options,[]);
   const receipt=p.locator('[data-receipt-close]');
   if(await receipt.count())await receipt.click();
   if(!await group.evaluate(el=>el.open))await group.locator('summary').click();
   await p.locator('[data-edit-practice="'+v.id+'"]').click();
   await fields.fill(await fields.inputValue()+'; Мой вариант');
   await editor.getByRole('button',{name:'Сохранить',exact:true}).click();
   const updated=await snapshot();
   assert.ok(updated.practices.find(x=>x.id===v.id).checkItems.includes('Мой вариант'));
   assert.deepEqual(updated.practiceLogs.find(l=>l.id===saved.id),saved);
   assert.deepEqual(errors,[]);assert.deepEqual(forbidden,[]);
   await ctx.close();
   console.log('PASS',viewport.width,'library example, visible options, selected flags, editing, no retroactive changes');
  }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
