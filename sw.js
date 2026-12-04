// Keep each activated application shell internally coherent during partial deploys.
const CACHE='rpg-life-shell-fde3091404';
const LEGACY='rpg-life-v71-pwa-runtime';
const SHELL=[
  './','recovery.html','manifest.webmanifest?v=71',
  'assets/app-icon-192.png?v=71','assets/app-icon-512.png?v=71',
// BEGIN GENERATED SHELL
  "theme.css?v=8b8727adae",
  "screens.css?v=400a0debe3",
  "screens-and-responsive.css?v=80de4e7610",
  "runtime/save-lease.js?v=35f189ec5d",
  "runtime/pwa-install.js?v=5fa7747b9d",
  "game/catalog.js?v=2b4f7d6460",
  "game/economy.js?v=cf66a1ba04",
  "app.js?v=586b139bab",
  "calorie-bank.js?v=a63e9287f1",
  "rpg-simple-bank.js?v=554f6c5606",
  "runtime/arena-foundation.js?v=902c185a84",
  "runtime/practice-foundation.js?v=3d8db111ef",
  "runtime/buff-and-calendar-foundation.js?v=371ce8091d",
  "runtime/creative-and-buff-rules.js?v=4ee618cde7",
  "runtime/economy-and-journals.js?v=0d85d39ba2",
  "runtime/rewards-and-state-guards.js?v=c214b164cb",
  "runtime/buff-day-rules.js?v=dfd7b723c1",
  "runtime/production-calendar.js?v=2aafc0896f",
  "runtime/arena-and-house-migration.js?v=33f3716dd4",
  "runtime/houses-and-reports.js?v=ce439d6035",
  "runtime/cloud-session.js?v=abbcd1749f",
  "runtime/cloud-save.js?v=2d936b4f4b",
  "runtime/daily-backup.js?v=9cbb16e2ee",
  "runtime/local-backup.js?v=8324510384",
  "runtime/local-restore.js?v=3e4d36e6c5",
// END GENERATED SHELL
];
const SHELL_HASHES={
// BEGIN GENERATED HASHES
  "./": "785840254959a2350f333d8caa69d796b11bb620cafe062bf272013c79cb8e8b",
  "recovery.html": "f8359c6233397fe81d29d7c4e530502015d371d2c355994125e888c5faaed88c",
  "manifest.webmanifest?v=71": "091ef9a68b2effc718f747de1aa0502cb3efd0fb60cf24eaf79ce8eb42f14588",
  "assets/app-icon-192.png?v=71": "d7160c913f5d70851a9ae286852efce9b4bfd1979748fd52328812a53fe25dcb",
  "assets/app-icon-512.png?v=71": "d80486eca3a44e2ceeb8855fc880d36bb279aa9c74eac3576c1ff28017c49a7a",
  "theme.css?v=8b8727adae": "8b8727adaef9cca864c25f7a711cd0441f5c652c54ee9d0fc7dbdfaaa3b412d9",
  "screens.css?v=400a0debe3": "400a0debe3504f65cc8973162a5545aa07cd7d67b86b33212c48adcb65fccb27",
  "screens-and-responsive.css?v=80de4e7610": "80de4e7610f59011bd2429c4551667eb1b71de06dcc286e4dced56a664e20507",
  "runtime/save-lease.js?v=35f189ec5d": "35f189ec5db89e673d6d26e1d13c170a971d300e0af3d46e645183bb1912db7c",
  "runtime/pwa-install.js?v=5fa7747b9d": "5fa7747b9d1280b1d804e05101f68309eba76415e58efe06844d7207afdf6d23",
  "game/catalog.js?v=2b4f7d6460": "2b4f7d64604dc9dd261e897e745ff6c36be729b7652b110365466fe8d80a9a8b",
  "game/economy.js?v=cf66a1ba04": "cf66a1ba04d116e2cc235aa853073e4c7d4cbd881f6ce25f64cefcdd4acdba36",
  "app.js?v=586b139bab": "586b139bab0cbfef77d304e897c62a903bbd6e2555dca354f2b4cadb4e2b5ab2",
  "calorie-bank.js?v=a63e9287f1": "a63e9287f148abc1da4c6ed6b494e707fc36a7094177939b25efdc24261acf2a",
  "rpg-simple-bank.js?v=554f6c5606": "554f6c5606f2bff7bf1ce4a33f5c54b92ea7e38503669a8205af15edcf44f639",
  "runtime/arena-foundation.js?v=902c185a84": "902c185a8465d221bbf0d9fc1192f23ae4a0d059376636457ecb520b59918b33",
  "runtime/practice-foundation.js?v=3d8db111ef": "3d8db111ef32a7c5aeacbc470d8efc1d12852f65a5c4f08f761736ffc7bcc8b7",
  "runtime/buff-and-calendar-foundation.js?v=371ce8091d": "371ce8091de9de7f7f6419e280d245d0fb4c740b7596eddf9a0536ac1c6a4724",
  "runtime/creative-and-buff-rules.js?v=4ee618cde7": "4ee618cde72015becaf1ed8a4235879cca3962533a8968003f5564214f772fc4",
  "runtime/economy-and-journals.js?v=0d85d39ba2": "0d85d39ba270da0176270ebd7438e6f0f81b8206ef8416202f86dcfb8ed27a09",
  "runtime/rewards-and-state-guards.js?v=c214b164cb": "c214b164cb98b41587068ff487a4fc97c9ad3b137c87398b7d6791f25920da18",
  "runtime/buff-day-rules.js?v=dfd7b723c1": "dfd7b723c1323969dcbbffd3cf6df866d9c567c052d441c983c77ac36b198fac",
  "runtime/production-calendar.js?v=2aafc0896f": "2aafc0896f62b5bd5d900e6d40660bbe50f85b82cb4b8a25ae7357c41e17f15a",
  "runtime/arena-and-house-migration.js?v=33f3716dd4": "33f3716dd4edf4a6aea3fefc13c00853fadacdea454e7f7ce7debc0f8ba495c6",
  "runtime/houses-and-reports.js?v=ce439d6035": "ce439d603569115d6fb5dcc8bef3c10f157cd449ea51429d073c3ab4e80e24e3",
  "runtime/cloud-session.js?v=abbcd1749f": "abbcd1749f121f8f4dba34e2d8843ca1ca3a4f0de80a050acb340b4e0e0ca44c",
  "runtime/cloud-save.js?v=2d936b4f4b": "2d936b4f4b45153d426c8fd4191636667e2067ff15d35af0d942bc99cf662cc0",
  "runtime/daily-backup.js?v=9cbb16e2ee": "9cbb16e2eea9aa325905733a95b2c7e93effc7e689f049a703eac16536ad7097",
  "runtime/local-backup.js?v=8324510384": "8324510384b55d9494c0ab0a427aea83d2882bae40f5f1289ff0d54ab829828c",
  "runtime/local-restore.js?v=3e4d36e6c5": "3e4d36e6c54ad619b47e869b9f12d658d083fc3d9ca7bf8d8c84dfd318372d83",
// END GENERATED HASHES
};
const base=new URL('./',self.location.href);
const urlFor=path=>new URL(path,base).href;
const suffix='@'+encodeURIComponent(base.pathname);
const current=CACHE+suffix;
const metadata='rpg-life-meta'+suffix;
const metadataURL=urlFor('__rpg-life-worker-metadata');
const known=new Set(SHELL.map(urlFor));
const expectedBytes=new Map(Object.entries(SHELL_HASHES).map(([path,hash])=>[urlFor(path),hash]));
const navPaths=new Map([['',urlFor('./')],['index.html',urlFor('./')],['recovery.html',urlFor('recovery.html')]]);
const scoped=name=>typeof name==='string'&&/^rpg-life-shell-[a-f0-9]{10}$/.test(name.slice(0,-suffix.length))&&name.endsWith(suffix);
const legacy=name=>base.pathname==='/RPG-Life/'&&(name===LEGACY||/^rpg-life-shell-[a-f0-9]{10}$/.test(name));
const usable=name=>scoped(name)||legacy(name);

async function digest(response){
  const bytes=await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer());
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
function expected(url){
  if(expectedBytes.has(url))return expectedBytes.get(url);
  const parsed=new URL(url),rev=parsed.searchParams.get('v');
  return /\.(js|css)$/.test(parsed.pathname)&&/^[a-f0-9]{10}$/.test(rev||'')?rev:null;
}
async function valid(response,url){
  const hash=expected(url);
  const path=new URL(url).pathname;
  const mime=(response.headers.get('Content-Type')||'').toLowerCase();
  if(/\.js$/.test(path)&&!/(?:java|ecma)script/.test(mime))return false;
  if(/\.css$/.test(path)&&!mime.startsWith('text/css'))return false;
  if(/\.webmanifest$/.test(path)&&!mime.includes('json'))return false;
  return response.status===200&&!response.redirected&&(!hash||(await digest(response)).startsWith(hash));
}
async function generation(){
  try{
    const record=await (await caches.open(metadata)).match(metadataURL);
    if(record)return await record.json();
  }catch{}
  return {};
}
async function findLegacy(keys){
  for(const name of [...keys].reverse()){
    if(!legacy(name)||name===LEGACY)continue;
    if(await (await caches.open(name)).match(urlFor('./')))return name;
  }
  return keys.includes(LEGACY)&&legacy(LEGACY)?LEGACY:null;
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
  // Validate every shell file before touching this generation's cache.
  const entries=await Promise.all(SHELL.map(async path=>{
    const url=urlFor(path);
    const response=await fetch(new Request(url,{cache:'reload',redirect:'error'}));
    if(!await valid(response,url))throw Error('Incomplete RPG Life shell: '+path);
    return [url,response];
  }));
  const existed=await caches.has(current),cache=await caches.open(current);
  const writes=await Promise.allSettled(entries.map(([url,response])=>cache.put(url,response)));
  const failed=writes.find(item=>item.status==='rejected');
  if(failed){if(!existed)await caches.delete(current);throw failed.reason;}
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys(),old=await generation();
  const previous=old.current===current?(usable(old.previous)&&keys.includes(old.previous)?old.previous:null)
    : usable(old.current)&&keys.includes(old.current)?old.current:await findLegacy(keys);
  const meta=await caches.open(metadata);
  await meta.put(metadataURL, new Response(JSON.stringify({current,previous}),{headers:{'Content-Type':'application/json'}}));
  // Delete only an explicitly known older generation of this scope.
  if(scoped(old.previous)&&old.previous!==current&&old.previous!==previous)await caches.delete(old.previous);
  await self.clients.claim();
})()));
async function previousMatch(request){
  const {previous}=await generation();
  if(usable(previous)&&previous!==current&&await caches.has(previous)){
    return (await caches.open(previous)).match(request);
  }
}
async function handle(request,url){
  const cache=await caches.open(current);
  const navigation=request.mode==='navigate';
  const canonical=navigation?navPaths.get(url.pathname.slice(base.pathname.length)):null;
  if(canonical||known.has(url.href)){
    const target=canonical||url.href;
    const cached=await cache.match(target);
    if(cached)return cached;
    const response=await fetch(request);
    if(response.ok&&!await valid(response,target))return Response.error();
    if(response.ok){try{await cache.put(target,response.clone());}catch{}}
    return response;
  }
  if(navigation)return fetch(request); // Unknown paths retain their real response/404.
  const oldShell=['script','style','manifest'].includes(request.destination);
  const cached=oldShell?await previousMatch(request):await cache.match(request);
  if(cached)return cached;
  const response=await fetch(request);
  if(oldShell&&response.ok&&!await valid(response,url.href))return Response.error();
  if(request.destination==='image'&&response.ok){try{await cache.put(request,response.clone());}catch{}}
  return response;
}
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(url.origin!==base.origin||!url.pathname.startsWith(base.pathname))return;
  event.respondWith(handle(request,url).catch(()=>Response.error()));
});
