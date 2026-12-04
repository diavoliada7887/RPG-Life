const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {join,resolve,extname,sep}=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=resolve(process.argv[2]||'/tmp/rpg-world-playable-dist');
const screen=process.env.RPG_SCREENSHOTS;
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
    if(screen) await fs.mkdir(screen,{recursive:true});
    for(const viewport of [{width:1280,height:960},{width:390,height:844}]){
      const ctx=await browser.newContext({viewport});
      const errors=[], forbidden=[];
      await ctx.route('**/*',r=>{if(r.request().url().startsWith(origin+'/'))return r.continue();forbidden.push(r.request().url());return r.abort();});
      const page=await ctx.newPage();
      page.on('pageerror',e=>errors.push(e.stack));
      await page.addInitScript(()=>{window.confirm=()=>{throw new Error('Native confirm is blocked here');};});
      const capture=async name=>{if(screen)await page.screenshot({path:join(screen,viewport.width+'-'+name+'.png'),fullPage:true});};
      const current=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('rpg-life-v4')));
      const world=()=>page.locator('.top-tabs [data-nav=world]').click();
      const estate=()=>page.locator('.w-pin[data-world-house=infrastructure]').click();
      const site=id=>page.locator('.w-pin[data-world-building='+id+']').click();
      const buy=async id=>{
        const balance=(await current()).wallet.gold;
        await page.locator('[data-world-buy='+id+']').click();
        const panel=page.getByRole('group',{name:'Подтверждение стройки'});
        await panel.getByRole('button',{name:'Отмена',exact:true}).click();
        assert.equal((await current()).wallet.gold,balance);
        assert.equal((await current()).world?.buildings[id],undefined);
        await page.locator('[data-world-buy='+id+']').click();
        await panel.getByRole('button',{name:'Подтвердить стройку',exact:true}).click();
      };
      await page.goto(origin+'/RPG-Life/');
      await page.locator('.app-shell').waitFor();
      await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
      const openingGold=(await current()).wallet.gold;
      await world();
      await page.waitForFunction(()=>document.querySelector('.w-atlas .w-land').naturalWidth>0);
      assert.equal(await page.locator('.w-atlas .w-pin[data-world-house]').count(),7);
      await capture('map');
      await estate();
      await page.waitForFunction(()=>document.querySelector('.w-town .w-land').naturalWidth>0);
      assert.equal(await page.locator('.w-town .w-slot').count(),5);
      await site('homestead');
      assert.ok(await page.locator('[data-world-buy=homestead]').isDisabled());
      await capture('estate-before');
      await page.locator('.top-tabs [data-nav=today]').click();
      const practice=page.locator('[data-practice=qa-estate-practice]');
      await practice.evaluate(el=>{for(let node=el.parentElement;node;node=node.parentElement)if(node.tagName==='DETAILS')node.open=true;});
      await practice.click();
      const form=page.locator('#logFormV17,#logForm').first();
      await form.locator('button[type=submit],button.primary').last().click();
      await page.waitForFunction(()=>JSON.parse(localStorage.getItem('rpg-life-v4')).houseResources.infrastructure>=5);
      assert.equal((await current()).wallet.gold,openingGold+60);
      await world();
      if(await page.locator('.w-atlas').count())await estate();
      await site('homestead');await buy('homestead');
      await site('pond');await buy('pond');
      await page.waitForFunction(()=>document.querySelector('.w-building[data-world-building=pond] img')?.naturalWidth>0);
      assert.equal((await current()).wallet.gold,openingGold+15);
      assert.equal((await current()).houseResources.infrastructure,2);
      assert.equal(await page.locator('.w-town .w-built').count(),2);
      await capture('estate-after');
      await page.locator('[data-world-explore=pond-shore]').click();
      assert.equal((await current()).world.sites[0],'pond-shore');
      assert.equal(await page.locator('[data-world-explore=pond-shore]').count(),0);
      await page.locator('[data-world-page=collection]').click();
      await page.getByText('Серебряная кувшинка',{exact:true}).waitFor();
      await page.locator('[data-world-collection=people]').click();
      await page.getByText('Лида, садовник',{exact:true}).waitFor();
      await ctx.setOffline(true);
      await page.reload();await world();await estate();
      assert.equal(await page.locator('.w-town .w-built').count(),2);
      const persisted=await current();
      assert.equal(persisted.world.operations.length,3);
      assert.equal(persisted.world.characters[0],'gardener');
      assert.equal(persisted.wallet.gold,openingGold+15);
      assert.deepEqual(errors,[]);
      assert.deepEqual(forbidden,[]);
      await ctx.close();
      console.log('PASS',viewport.width,'practice, real common balance, two visible buildings, expedition, artefact, keeper, isolated offline reload');
    }
  }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
