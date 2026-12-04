// Keep each activated application shell internally coherent during partial deploys.
const CACHE='rpg-life-shell-3074d16415';
const LEGACY='rpg-life-v71-pwa-runtime';
const SHELL=[
  './','recovery.html','manifest.webmanifest?v=71',
  'assets/app-icon-192.png?v=71','assets/app-icon-512.png?v=71',
// BEGIN GENERATED SHELL
  "assets/world/atlas-v1.webp",
  "assets/world/barn-v1.webp",
  "assets/world/beacon-grand-v1.webp",
  "assets/world/beacon-small-v1.webp",
  "assets/world/estate-v1.webp",
  "assets/world/frost-flower-v1.webp",
  "assets/world/glass-grand-v1.webp",
  "assets/world/glass-v1.webp",
  "assets/world/manor-v1.webp",
  "assets/world/pond-v1.webp",
  "assets/world/portrait-cartographer-v1.webp",
  "assets/world/portrait-gardener-v1.webp",
  "assets/world/portrait-keeper-v1.webp",
  "assets/world/region-creative-v1.webp",
  "assets/world/region-health-v1.webp",
  "assets/world/region-presence-v1.webp",
  "assets/world/region-publicity-v1.webp",
  "assets/world/region-study-v1.webp",
  "assets/world/region-work-v1.webp",
  "assets/world/smith-grand-v1.webp",
  "assets/world/smith-v1.webp",
  "assets/world/tide-compass-v1.webp",
  "assets/world/tower-v1.webp",
  "theme.css?v=8b8727adae",
  "screens.css?v=400a0debe3",
  "screens-and-responsive.css?v=80de4e7610",
  "game/world.css?v=45f72086a7",
  "runtime/save-lease.js?v=35f189ec5d",
  "runtime/pwa-install.js?v=5fa7747b9d",
  "game/catalog.js?v=7584cc336e",
  "game/economy.js?v=6583c0af6b",
  "app.js?v=586b139bab",
  "calorie-bank.js?v=a63e9287f1",
  "rpg-simple-bank.js?v=554f6c5606",
  "runtime/arena-foundation.js?v=902c185a84",
  "runtime/practice-foundation.js?v=3d8db111ef",
  "runtime/buff-and-calendar-foundation.js?v=371ce8091d",
  "runtime/creative-and-buff-rules.js?v=4ee618cde7",
  "runtime/economy-and-journals.js?v=d6e746f6b0",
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
  "game/world-ui.js?v=2060846e83",
// END GENERATED SHELL
];
const SHELL_HASHES={
// BEGIN GENERATED HASHES
  "./": "cfb2c0bd19a74154dd036942b6f77fe186ff9a26e0e162250fce5238d471e2d4",
  "recovery.html": "f8359c6233397fe81d29d7c4e530502015d371d2c355994125e888c5faaed88c",
  "manifest.webmanifest?v=71": "091ef9a68b2effc718f747de1aa0502cb3efd0fb60cf24eaf79ce8eb42f14588",
  "assets/app-icon-192.png?v=71": "d7160c913f5d70851a9ae286852efce9b4bfd1979748fd52328812a53fe25dcb",
  "assets/app-icon-512.png?v=71": "d80486eca3a44e2ceeb8855fc880d36bb279aa9c74eac3576c1ff28017c49a7a",
  "assets/world/atlas-v1.webp": "436617bd6d78e2a654b1b8112f61d12796f386446d49081358fce0c9012d66a0",
  "assets/world/barn-v1.webp": "650f78e1b1a6980014189fa6117c2dcd57446da18d2dcaf342af07867c303b9a",
  "assets/world/beacon-grand-v1.webp": "d9e6239528d5dbc6edc34e77ba7d0be99f62ed583758801a2f868bf18d04022a",
  "assets/world/beacon-small-v1.webp": "d37384c9528c8cfd4c24e97a7c72c194a823164a1f9f22b1105fe497174a0290",
  "assets/world/estate-v1.webp": "a86e00242b50fc70eaa32e779c370034824f6cf54eab0bcb63dfa5db9a394fd9",
  "assets/world/frost-flower-v1.webp": "37e0f7d858ba72f13d0b1e43847dd0964519aa3495cb423cb93cab58085b7c19",
  "assets/world/glass-grand-v1.webp": "a31b6968fab37fd5e3e7ead0477756cbdee69cb7b89ff84933063e6c2d818d83",
  "assets/world/glass-v1.webp": "09055e23e05495e8c6d07c57fc76e8066633a5122c44bcbdd54c066d5ff07f78",
  "assets/world/manor-v1.webp": "0cf9fe723b22e82574ba3abf30c63e54bd1178e795005447537869d91f4a1ea7",
  "assets/world/pond-v1.webp": "29bf1c411acfd7e8fae88bdf2edd533d66a84919e582cfab8f6f0287fe9badc7",
  "assets/world/portrait-cartographer-v1.webp": "358250c003f2d23e8b37e93ebe135e57a5cdf58a1cc63e5074c74c80402ce596",
  "assets/world/portrait-gardener-v1.webp": "6057ebfe54fc198345ba4c3b8dce0536aa52215ad485a9bbd56767466fd663d9",
  "assets/world/portrait-keeper-v1.webp": "3b3f94115c8a3b16bea6a49db8171a7be18f66bcb93de057c125b4efc33bb25b",
  "assets/world/region-creative-v1.webp": "be15dcf6e56f11e26b3108b5c1e8283717275c4dbb1b86aa93805af49323919a",
  "assets/world/region-health-v1.webp": "02c20d484ba6dcf5dea518ac8eae6d5923e4bb96fbc13978f9ab846f3bac03c2",
  "assets/world/region-presence-v1.webp": "01548a76f0b2b6aede614e1f2ad2fcec2f15338fbb21f69612f2ef8d7a8d14fc",
  "assets/world/region-publicity-v1.webp": "fd15e658b9e04186c317a5484f71ae357792e70173a9903bd8dfa5c4064539da",
  "assets/world/region-study-v1.webp": "72429afaaac5d0b5857f0fe7e452281565041c9ddc96bc5753a238d2a50643d8",
  "assets/world/region-work-v1.webp": "c448f376a5447a5134d49a39d216beb604be6daf7ee00755570b24ac3d1dae00",
  "assets/world/smith-grand-v1.webp": "e3d79706b3456ae628d7a395fcb6aa8a703a4945bd081c264ea64465df511f4b",
  "assets/world/smith-v1.webp": "0a25f85a00a898b0e17f6657574eb8d08990bb21a0472437059e8be7176280c9",
  "assets/world/tide-compass-v1.webp": "9cc80c0a2047ee7c0994091884c90098096f58f38949db044ac420a063c88383",
  "assets/world/tower-v1.webp": "1fa7434ae77786e3785680eeafaccf4215768ad47f90bcb48dcf68990a89f482",
  "theme.css?v=8b8727adae": "8b8727adaef9cca864c25f7a711cd0441f5c652c54ee9d0fc7dbdfaaa3b412d9",
  "screens.css?v=400a0debe3": "400a0debe3504f65cc8973162a5545aa07cd7d67b86b33212c48adcb65fccb27",
  "screens-and-responsive.css?v=80de4e7610": "80de4e7610f59011bd2429c4551667eb1b71de06dcc286e4dced56a664e20507",
  "game/world.css?v=45f72086a7": "45f72086a7e8386c191391e11fee046b8f5dea4eb9cd147976580edc01adc2ce",
  "runtime/save-lease.js?v=35f189ec5d": "35f189ec5db89e673d6d26e1d13c170a971d300e0af3d46e645183bb1912db7c",
  "runtime/pwa-install.js?v=5fa7747b9d": "5fa7747b9d1280b1d804e05101f68309eba76415e58efe06844d7207afdf6d23",
  "game/catalog.js?v=7584cc336e": "7584cc336e1e660ce795cdc46d935396453425bb646de77b09a1ba3a4fbae973",
  "game/economy.js?v=6583c0af6b": "6583c0af6b40892671e17432d02dae4f60688edaa537c7bfeaf7f7b2c8c3350f",
  "app.js?v=586b139bab": "586b139bab0cbfef77d304e897c62a903bbd6e2555dca354f2b4cadb4e2b5ab2",
  "calorie-bank.js?v=a63e9287f1": "a63e9287f148abc1da4c6ed6b494e707fc36a7094177939b25efdc24261acf2a",
  "rpg-simple-bank.js?v=554f6c5606": "554f6c5606f2bff7bf1ce4a33f5c54b92ea7e38503669a8205af15edcf44f639",
  "runtime/arena-foundation.js?v=902c185a84": "902c185a8465d221bbf0d9fc1192f23ae4a0d059376636457ecb520b59918b33",
  "runtime/practice-foundation.js?v=3d8db111ef": "3d8db111ef32a7c5aeacbc470d8efc1d12852f65a5c4f08f761736ffc7bcc8b7",
  "runtime/buff-and-calendar-foundation.js?v=371ce8091d": "371ce8091de9de7f7f6419e280d245d0fb4c740b7596eddf9a0536ac1c6a4724",
  "runtime/creative-and-buff-rules.js?v=4ee618cde7": "4ee618cde72015becaf1ed8a4235879cca3962533a8968003f5564214f772fc4",
  "runtime/economy-and-journals.js?v=d6e746f6b0": "d6e746f6b04c440dbe1ab5f95dc1b725f337aa69a0d287db27e3aba84cb6f55c",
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
  "game/world-ui.js?v=2060846e83": "2060846e831ef5d20ec96b1ac80f30eb4d6e83ced4c2686eaef2d7289b6ce6bd",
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
