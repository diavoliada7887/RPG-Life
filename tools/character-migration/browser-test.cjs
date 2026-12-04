'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const build=require('./build.cjs');
const migration=require('../../game/character-migration.js');
const origin='https://yujryxybceihzqerhjqk.supabase.co';
const dated='2026-09-11';
const source={
  practices:[{id:'p-test',name:'Не выводить имя занятия',branches:{study:12},rewardGold:15}],
  practiceLogs:[{id:'l-test',practiceId:'p-test',date:dated,note:'Не выводить содержимое журнала'}],
  creativeLines:[],creativeLogs:[],creativePractices:[],projects:[],states:[],
  bosses:[{id:'synthetic-boss',title:'Не выводить имя босса',imageData:origin+'/storage/v1/object/sign/rpg-assets/test/a.png?token=synthetic'}],
  campaigns:[{id:'calbank',baseDone:14,total:2200,transactions:[{id:'tx-test',date:'2026-09-12',delta:3}]}],
  rewards:[],achievements:[],wallet:{gold:186,diamonds:12},houseResources:{study:24},
  dayMemories:{[dated]:'Не выводить личный комментарий'},resources:{calm:11},legacyKeeping:{present:true}
};
const wrap=state=>JSON.stringify({kind:'rpg-life-local-backup',version:1,exportedAt:'2026-12-04T07:39:43.143Z',state});
async function run(){
  const directory=await fs.mkdtemp(join(os.tmpdir(),'rpg-offline-e2e-'));
  const document=join(directory,'RPG-Life-Offline-Migration.html');
  const inputPath=join(directory,'RPG-Life-original.json');
  const migratedPath=join(directory,'RPG-Life-character-migrated.json');
  const original=wrap(source);
  const compiled=build();
  assert.match(compiled,/default-src 'none'.+connect-src 'none'/u);
  assert.doesNotMatch(compiled,/<script[^>]+src=|<link\b|<img\b/iu);
  await fs.writeFile(document,compiled);
  await fs.writeFile(inputPath,original);
  let browser;
  try{
    browser=await chromium.launch(process.env.RPG_CHROMIUM?{executablePath:process.env.RPG_CHROMIUM}:{});
    const context=await browser.newContext({viewport:{width:375,height:820},offline:true,acceptDownloads:true});
    const requests=[], errors=[];
    await context.route(/^https?:\/\//u,r=>{requests.push(r.request().url());return r.abort();});
    const page=await context.newPage();
    page.on('pageerror',error=>errors.push(String(error)));
    page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});
    await page.goto(pathToFileURL(document).href);
    const input=page.locator('#backup'), status=page.locator('#file-status'), summary=page.locator('#report'), download=page.locator('#download');
    assert.equal(await summary.isVisible(),false);
    assert.equal(await download.isDisabled(),true);
    await input.setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('x')});
    await status.getByText('Не удалось прочитать JSON.',{exact:false}).waitFor();
    assert.equal(await summary.isVisible(),false);
    await input.setInputFiles(inputPath);
    await summary.waitFor();
    const text=await summary.innerText();
    assert.match(text,/Основатель · первая сохранённая запись 11\.09\.2026/u);
    assert.match(text,/Мнемокристалл\s+24\s+24/u);
    assert.match(text,/Золото\s+186\s+186/u);
    assert.match(text,/Операции банка калорий\s+1\s+1/u);
    assert.doesNotMatch(text,/Не выводить|l-test|synthetic/u);
    const wait=page.waitForEvent('download');await download.click();
    const artifact=await wait;
    assert.equal(artifact.suggestedFilename(),'RPG-Life-character-migrated.json');
    await artifact.saveAs(migratedPath);
    const migrated=await fs.readFile(migratedPath,'utf8');
    assert.equal((await fs.readFile(inputPath,'utf8')),original);
    assert.ok(migration.verify(source,JSON.parse(migrated).state).ok);
    await input.setInputFiles(migratedPath);
    await summary.getByText('Этот персонаж уже подготовлен.',{exact:false}).waitFor();
    const waitAgain=page.waitForEvent('download');await download.click();
    const downloadedAgain=await waitAgain;
    assert.equal(await fs.readFile(await downloadedAgain.path(),'utf8'),migrated);
    assert.deepEqual(requests,[]);
    assert.deepEqual(errors,[]);
    await context.close();
    console.log('PASS offline file:// CSP, report, rejection, synthetic real-shape opaque assets, separate candidate, original unchanged and idempotent byte-for-byte export.');
  }finally{
    if(browser)await browser.close();
    await fs.rm(directory,{force:true,recursive:true});
  }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
