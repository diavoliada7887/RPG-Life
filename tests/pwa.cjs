const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const root='https://test.invalid/RPG-Life/';
const worker=fs.readFileSync('sw.js','utf8');
const precache=[...fs.readFileSync('index.html','utf8').matchAll(/<(?:script src|link rel="stylesheet" href)="([^"]+)"/g)].map(m=>m[1]);
const prior='rpg-life-v71-pwa-runtime';
const version=worker.match(/rpg-life-shell-[a-f0-9]+/)[0];

function setup(){
  const caches=new Map(), listeners={};let claimed=false,skipped=false, offline=false;
  const request = (url, opts={})=>({url:new URL(url,root).href,method:'GET',mode:'same-origin',destination:'',...opts});
  const response=(body)=>({ok:true,body,clone(){return response(body)}});
  caches.set(prior,new Map([[request('gameplay-v48.js?v=68').url,response('old-js')]]));
  caches.set('rpg-life-obsolete',new Map());caches.set('not-rpg',new Map());
  const open=async key=>{
    if(!caches.has(key))caches.set(key,new Map());
    const c=caches.get(key);
    return {
      addAll:async requests=>{if(offline)throw Error('offline');for(const r of requests)c.set(r.url,response(r.url));},
      match:async r=>c.get(r.url||r),
      put:async (r,value)=>{c.set(r.url,value);},
    };
  };
  vm.runInNewContext(worker,{
    URL,Request:function(u,o){return request(u,o)},Response:{error:()=>'network error'},
    caches:{open,keys:async()=>[...caches.keys()],delete:async key=>caches.delete(key)},
    self:{location:{href:root+'sw.js'},addEventListener:(k,fn)=>{listeners[k]=fn},skipWaiting:()=>{skipped=true},clients:{claim:()=>{claimed=true}}},
    fetch:async r=>{if(offline)throw Error('offline');return response(r.url+'#network');}
  });
  const fire=(type,args)=>new Promise((resolve,reject)=>listeners[type]({...args,waitUntil:p=>Promise.resolve(p).then(resolve,reject),respondWith:p=>Promise.resolve(p).then(resolve,reject)}));
  return {caches,request,fire,fetchListener:listeners.fetch,setOffline:()=>{offline=true},skip:()=>skipped,claimed:()=>claimed};
}
(async()=>{
  execFileSync(process.execPath,['scripts/refresh-shell.cjs','--check']);
  for(const name of precache)assert.ok(fs.existsSync(name.split('?')[0]),name);
  const manifest=JSON.parse(fs.readFileSync('manifest.webmanifest'));
  const baseline=JSON.parse(execFileSync('git',['show',require('./runtime-baseline.json').baseline+':manifest.webmanifest']));
  assert.deepEqual(manifest,baseline);
  const initial=setup();initial.setOffline();
  await assert.rejects(initial.fire('install'),/offline/);
  assert.equal(initial.skip(),false);
  assert.ok(initial.caches.has(prior));
  const ok=setup();
  await ok.fire('install');assert.equal(ok.skip(),true);
  assert.ok(ok.caches.get(version).has(root));
  assert.ok(ok.caches.get(version).has(root+'recovery.html'));
  assert.ok(precache.every(p=>ok.caches.get(version).has(root+p)));
  await ok.fire('activate');assert.ok(ok.claimed());assert.deepEqual([...ok.caches.keys()],[prior,'not-rpg',version]);
  for(const req of [ok.request('https://outside.invalid/'),ok.request('/outside/'),ok.request('post',{method:'POST'})]){
    ok.fetchListener({request:req,respondWith:()=>assert.fail('Unrelated request intercepted')});
  }
  ok.setOffline();
  assert.equal((await ok.fire('fetch',{request:ok.request('',{mode:'navigate'})})).body,root);
  assert.equal((await ok.fire('fetch',{request:ok.request(precache[0],{destination:'style'})})).body,root+precache[0]);
  assert.equal((await ok.fire('fetch',{request:ok.request('gameplay-v48.js?v=68',{destination:'script'})})).body,'old-js');
  assert.equal(await ok.fire('fetch',{request:ok.request('unknown.js',{destination:'script'})}),'network error');
  console.log('PASS: unchanged PWA identity, verified asset URLs, atomic install, old-client cache, offline shell, scoped fetch.');
})().catch(err=>{console.error(err);process.exitCode=1;});
