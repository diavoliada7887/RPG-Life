const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {createHash,webcrypto}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const root='https://test.invalid/RPG-Life/';
const suffix='@'+encodeURIComponent('/RPG-Life/');
const legacy='rpg-life-v71-pwa-runtime';
const worker=fs.readFileSync('sw.js','utf8');
const html=fs.readFileSync('index.html','utf8');
const extra=fs.readdirSync("assets/world").filter(f=>/\.webp$/.test(f)).sort().map(f=>"assets/world/"+f);
const icons=fs.readdirSync("assets/rpg/resource-icons").filter(f=>/\.png$/.test(f)).sort().map(f=>"assets/rpg/resource-icons/"+f);
const creatures=fs.readdirSync("assets/rpg/buff-creatures").filter(f=>/\.png$/.test(f)).sort().map(f=>"assets/rpg/buff-creatures/"+f);
const shellUrls=[...extra,...icons,...creatures,...[...html.matchAll(/<(?:script src|link rel="stylesheet" href)="([^"]+)"/g)].map(m=>m[1])];
const asset=shellUrls.find(x=>x.startsWith('app.js?'));
const hash=input=>createHash('sha256').update(input).digest('hex');
const urlFor=path=>new URL(path,root).href;
const cacheDb=new Map();
const env={files:new Map(),offline:false,failPut:false};
function request(url,options={}){
  return {url:urlFor(url),method:'GET',mode:'same-origin',destination:'',...options};
}
const open=async key=>{
  if(!cacheDb.has(key))cacheDb.set(key,new Map());
  const cache=cacheDb.get(key);
  return {
    match:async r=>cache.get(r.url||r)?.clone(),
    put:async (r,value)=>{
      if(env.failPut&&(r.url||r).includes('app.js'))throw Error('cache write failed');
      cache.set(r.url||r,value.clone());
    },
  };
};
const name=id=>'rpg-life-shell-'+id+suffix;
function mime(uri){
  const p=uri.split('?')[0];
  return p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':
    p.endsWith('.webmanifest')?'application/manifest+json':p.endsWith('.png')?'image/png':'text/html';
}
function make(id){
  const appFile=asset.split('?')[0];
  const code=fs.readFileSync(appFile,'utf8')+'\n// Release '+id;
  const uniqueAsset=appFile+'?v='+hash(code).slice(0,10);
  const index=html.replaceAll(asset,uniqueAsset)+'\n<!-- Build '+id+' -->';
  const baseApp=fs.readFileSync(appFile);
  const source=worker.replace(/const CACHE='[^']+'/,"const CACHE='rpg-life-shell-"+id+"'")
    .replace(hash(html),hash(index)).replace(hash(baseApp),hash(code)).replaceAll(asset,uniqueAsset);
  const files=new Map([['./',index],['recovery.html',fs.readFileSync('recovery.html')],
    ['manifest.webmanifest?v=71',fs.readFileSync('manifest.webmanifest')],
    ['assets/app-icon-192.png?v=71',fs.readFileSync('assets/app-icon-192.png')],
    ['assets/app-icon-512.png?v=71',fs.readFileSync('assets/app-icon-512.png')],
    ...shellUrls.map(x=>[x===asset?uniqueAsset:x,x===asset?code:fs.readFileSync(x.split('?')[0])])]);
  const handlers={};let skipped=false,claimed=false;
  vm.runInNewContext(source,{
    URL,Request:function(u,o){return request(u,o)},Response,Uint8Array,crypto:webcrypto,
    caches:{open,keys:async()=>[...cacheDb.keys()],has:async name=>cacheDb.has(name),delete:async key=>cacheDb.delete(key)},
    self:{location:{href:root+'sw.js'},addEventListener:(k,fn)=>{handlers[k]=fn},skipWaiting:()=>{skipped=true},clients:{claim:()=>{claimed=true}}},
    fetch:async r=>{
      if(env.offline)throw Error('offline');
      const path=r.url.slice(root.length)||'./';
      const body=env.files.get(path);
      return body===undefined?new Response('not found',{status:404}):new Response(body,{headers:{'Content-Type':mime(path)}});
    }
  });
  const fire=async(type,extra={})=>{
    let promise;
    handlers[type]({...extra,waitUntil:p=>{promise=p},respondWith:p=>{promise=p}});
    return promise;
  };
  return {id,index,code,uniqueAsset,files,fire,skip:()=>skipped,claimed:()=>claimed,
    get:(path,opts)=>fire('fetch',{request:request(path,opts)})};
}
(async()=>{
  execFileSync(process.execPath,['scripts/refresh-shell.cjs','--check']);
  for(const entry of shellUrls)assert.ok(fs.existsSync(entry.split('?')[0]),entry);
  const manifest=JSON.parse(fs.readFileSync('manifest.webmanifest'));
  const baseline=JSON.parse(execFileSync('git',['show',require('./runtime-baseline.json').baseline+':manifest.webmanifest']));
  assert.deepEqual(manifest,baseline);
  const A=make('aaaaaaaaaa'),B=make('bbbbbbbbbb'),C=make('cccccccccc');
  const other='rpg-life-shell-1234567890@'+encodeURIComponent('/another-app/');
  await (await open(legacy)).put(urlFor('gameplay-v48.js?v=68'),new Response('legacy'));
  await open(other);
  env.files=A.files;env.offline=true;
  await assert.rejects(A.fire('install'),/offline/);
  assert.equal(A.skip(),false);assert.equal(cacheDb.has(name(A.id)),false);
  env.offline=false;
  await A.fire('install');await A.fire('activate');assert.ok(A.skip()&&A.claimed());
  assert.equal(await (await A.get('gameplay-v48.js?v=68',{destination:'script'})).text(),'legacy');
  env.files=new Map(B.files);env.files.delete(B.uniqueAsset);
  await assert.rejects(B.fire('install'),/Incomplete RPG Life shell/);
  env.files=new Map(B.files);env.files.set('./',A.index);
  await assert.rejects(B.fire('install'),/Incomplete RPG Life shell/);
  env.files=new Map(B.files);env.files.set(B.uniqueAsset,A.code);
  await assert.rejects(B.fire('install'),/Incomplete RPG Life shell/);
  env.files=new Map(B.files);env.files.set('recovery.html','<html>Wrong fallback</html>');
  await assert.rejects(B.fire('install'),/Incomplete RPG Life shell/);
  env.files=new Map(B.files);env.failPut=true;
  await assert.rejects(B.fire('install'),/cache write failed/);
  env.failPut=false;
  assert.equal(cacheDb.has(name(A.id)),true);
  assert.equal(B.skip(),false);assert.equal(cacheDb.has(name(B.id)),false);
  env.files=new Map(); // Temporary HTTP 404 on everything.
  assert.equal(await (await A.get('./',{mode:'navigate'})).text(),A.index);
  assert.equal(await (await A.get('index.html?reload=1',{mode:'navigate'})).text(),A.index);
  assert.equal(await (await A.get(A.uniqueAsset,{destination:'script'})).text(),A.code);
  assert.equal((await A.get('missing.html',{mode:'navigate'})).status,404);
  assert.equal((await A.get('missing.js',{destination:'script'})).status,404);
  env.files=B.files;await B.fire('install');await B.fire('activate');
  env.offline=true;
  assert.equal(await (await B.get(A.uniqueAsset,{destination:'script'})).text(),A.code);
  assert.equal(await (await B.get('./',{mode:'navigate'})).text(),B.index);
  const rollback=make(A.id);
  env.offline=false;env.files=rollback.files;await rollback.fire('install');await rollback.fire('activate');
  env.offline=true;
  assert.equal(await (await rollback.get(B.uniqueAsset,{destination:'script'})).text(),B.code);
  env.offline=false;env.files=C.files;await C.fire('install');await C.fire('activate');
  env.offline=true;
  assert.equal(await (await C.get(A.uniqueAsset,{destination:'script'})).text(),A.code);
  assert.equal(cacheDb.has(name(B.id)),false);
  assert.equal(cacheDb.has(other),true);
  assert.equal(cacheDb.has(legacy),true);
  assert.equal(await C.fire('fetch',{request:request('https://outside.invalid/')}),undefined);
  assert.equal(await C.fire('fetch',{request:request('/outside/')}),undefined);
  assert.equal(await C.fire('fetch',{request:request('post',{method:'POST'})}),undefined);
  console.log('PASS: unchanged PWA identity, verified shell, torn deploy/404, cache write failure, offline, rollback/three sequential generations and scoped cache retention.');
})().catch(err=>{console.error(err);process.exitCode=1;});
