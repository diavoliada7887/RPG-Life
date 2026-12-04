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
      // Controlled supplement for expensive construction paths in the isolated
      // fixture only. Practice submission and spending still go through the UI.
      const seedStock=(gold,materials)=>page.evaluate(({gold,materials})=>{
        state.wallet.gold+=gold;
        for(const [house,quantity] of Object.entries(materials))
          state.houseResources[house]=Number(state.houseResources[house]||0)+quantity;
        save();render();
      },{gold,materials});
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
      const lands=new Set();
      for(const house of ['health','presence','work','creative','study','publicity']){
        await page.locator('.w-pin[data-world-house='+house+']').click();
        const scene=page.locator('.w-town .w-region-scene');
        await scene.waitFor();
        await page.waitForFunction(()=>document.querySelector('.w-town .w-region-scene').naturalWidth>0);
        lands.add(await scene.getAttribute('src'));
        assert.equal(await page.locator('.w-town .w-slot').count(),house==='study'?2:1);
        await page.locator('[data-world-page=map]').click();
      }
      assert.equal(lands.size,6);
      await capture('map');
      await estate();
      await page.waitForFunction(()=>document.querySelector('.w-town .w-land').naturalWidth>0);
      assert.equal(await page.locator('.w-town .w-slot').count(),6);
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
      await seedStock(150,{infrastructure:40});
      await world();
      if(await page.locator('.w-atlas').count())await estate();
      await site('homestead');await buy('homestead');
      await site('pond');await buy('pond');
      await page.waitForFunction(()=>document.querySelector('.w-building[data-world-building=pond] img')?.naturalWidth>0);
      assert.equal((await current()).wallet.gold,openingGold+120);
      assert.equal((await current()).houseResources.infrastructure,31);
      assert.equal(await page.locator('.w-town .w-built').count(),2);
      await capture('estate-after');
      await page.locator('[data-world-explore=pond-shore]').click();
      assert.equal((await current()).world.sites[0],'pond-shore');
      assert.equal(await page.locator('[data-world-explore=pond-shore]').count(),0);
      await page.locator('[data-world-page=collection]').click();
      await page.getByText('Серебряная кувшинка',{exact:true}).waitFor();
      await page.locator('[data-world-collection=people]').click();
      await page.getByText('Лида, садовник',{exact:true}).waitFor();
      await page.waitForFunction(()=>document.querySelector('.w-portrait')?.naturalWidth>0);
      await page.locator('[data-world-page=map]').click();
      await estate();await site('pantry');await buy('pantry');
      await page.locator('[data-world-exhibit=pond-shore]').click();
      await page.getByLabel('На витрине: Серебряная кувшинка').waitFor();
      await page.locator('.top-tabs [data-nav=today]').click();
      await practice.evaluate(el=>{for(let node=el.parentElement;node;node=node.parentElement)if(node.tagName==='DETAILS')node.open=true;});
      await practice.click();
      await form.locator('button[type=submit],button.primary').last().click();
      await page.waitForFunction(()=>JSON.parse(localStorage.getItem('rpg-life-v4')).houseResources.infrastructure>=5);
      await world();
      if(await page.locator('.w-atlas').count())await estate();
      await site('workshop');await buy('workshop');
      const walletBeforeCraft=(await current()).wallet.gold;
      await page.locator('[data-world-craft]').click();
      assert.equal((await current()).wallet.gold,walletBeforeCraft);
      await page.locator('[data-world-explore=junction]').click();
      assert.ok((await current()).world.sites.includes('junction'));
      await ctx.setOffline(true);
      await page.reload();await world();await estate();
      assert.equal(await page.locator('.w-town .w-built').count(),4);
      const persisted=await current();
      assert.equal(persisted.world.operations.length,8);
      assert.deepEqual(persisted.world.trophies,['pond-shore']);
      assert.ok(persisted.world.inventory['workshop-tool']);
      assert.equal(persisted.world.characters[0],'gardener');
      assert.equal(persisted.wallet.gold,openingGold+45);
      if(viewport.width===1280){
        await page.locator('.top-tabs [data-nav=today]').click();
        const downloadPromise=page.waitForEvent('download');
        await page.locator('#downloadLocalBackupV1').click();
        const download=await downloadPromise;
        const exported=await fs.readFile(await download.path());
        assert.deepEqual(JSON.parse(exported).state.world,persisted.world);
        const clean=await browser.newContext();
        await clean.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
        const fresh=await clean.newPage();fresh.on('pageerror',e=>errors.push(e.stack));
        await fresh.goto(origin+'/RPG-Life/');
        await fresh.locator('#localRestoreBtn').click();
        const dialog=fresh.getByRole('dialog',{name:'Восстановление из JSON'});
        await dialog.locator('input[type=file]').setInputFiles({name:'world.json',mimeType:'application/json',buffer:exported});
        await dialog.getByText('Проверка пройдена. Текущий прогресс ещё не изменён.').waitFor();
        await dialog.getByRole('checkbox').check();
        await dialog.getByRole('button',{name:'Заменить локальный прогресс'}).click();
        await fresh.waitForFunction(()=>JSON.parse(localStorage.getItem('rpg-life-v4'))?.world?.trophies?.includes('pond-shore'));
        const restored=await fresh.evaluate(()=>JSON.parse(localStorage.getItem('rpg-life-v4')));
        assert.deepEqual(restored.world,persisted.world);
        assert.equal(restored.wallet.gold,persisted.wallet.gold);
        await clean.close();
        console.log('PASS export and actual JSON UI restore into independent browser profile');
      }
      // A stage-one world and its collection already survived a cold reload above.
      // Exercise continuing to record practices after reload, then supplement
      // the fixture with the remaining cross-house construction stock.
      for(let i=0;i<2;i++){
        const previous=(await current()).houseResources.infrastructure;
        await page.locator('.top-tabs [data-nav=today]').click();
        await practice.evaluate(el=>{for(let node=el.parentElement;node;node=node.parentElement)if(node.tagName==='DETAILS')node.open=true;});
        await practice.click();
        await form.locator('button[type=submit],button.primary').last().click();
        await page.waitForFunction(n=>JSON.parse(localStorage.getItem('rpg-life-v4')).houseResources.infrastructure===n+5,previous);
      }
      await world();
      if(await page.locator('.w-atlas').count())await estate();
      await seedStock(250,{infrastructure:40,work:15,study:16});
      await site('greenhouse');await buy('greenhouse');
      const upgrade=page.locator('[data-world-upgrade=greenhouse]');
      assert.ok(await upgrade.isDisabled());
      await page.locator('[data-world-explore=glass-orchard]').click();
      const prior=await current();
      await upgrade.click();
      await page.getByRole('group',{name:'Подтверждение стройки'}).getByRole('button',{name:'Отмена',exact:true}).click();
      assert.equal((await current()).wallet.gold,prior.wallet.gold);
      await upgrade.click();
      await page.getByRole('group',{name:'Подтверждение стройки'}).getByRole('button',{name:'Подтвердить стройку',exact:true}).click();
      const changed=await current();
      assert.equal(changed.world.buildings.greenhouse.level,2);
      assert.equal(changed.wallet.gold,prior.wallet.gold-95);
      assert.equal(changed.houseResources.infrastructure,prior.houseResources.infrastructure-7);
      assert.equal(changed.houseResources.study,prior.houseResources.study-6);
      assert.deepEqual(changed.world.trophies,persisted.world.trophies);
      assert.ok(changed.world.inventory['workshop-tool']);
      await page.waitForFunction(()=>document.querySelector('[data-world-building=greenhouse].w-upgraded img')?.naturalWidth>0);
      await page.locator('[data-world-explore=frost-garden]').click();
      assert.ok((await current()).world.sites.includes('frost-garden'));
      await page.reload();await world();await estate();await site('greenhouse');
      assert.equal(await upgrade.count(),0);
      assert.ok((await current()).world.inventory['frost-garden']);
      assert.deepEqual(errors,[]);
      assert.deepEqual(forbidden,[]);
      await ctx.close();
      console.log('PASS',viewport.width,'practice, real common balance, four visible buildings, six distinct regions, workshop tool, exhibit, portrait, upgrade with a new sprite/expedition, and offline reload');
    }
  }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
