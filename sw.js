// Keep each activated application shell internally coherent during partial deploys.
const CACHE='rpg-life-shell-ebb1ffb42b';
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
  "assets/rpg/resource-icons/creative.png",
  "assets/rpg/resource-icons/health.png",
  "assets/rpg/resource-icons/infrastructure.png",
  "assets/rpg/resource-icons/presence.png",
  "assets/rpg/resource-icons/publicity.png",
  "assets/rpg/resource-icons/study.png",
  "assets/rpg/resource-icons/work.png",
  "theme.css?v=8b8727adae",
  "screens.css?v=400a0debe3",
  "screens-and-responsive.css?v=80de4e7610",
  "game/world.css?v=090f5fd20e",
  "game/practice-templates.css?v=dbe715176c",
  "game/practice-editor.css?v=11bb00e16b",
  "runtime/save-lease.js?v=35f189ec5d",
  "runtime/pwa-install.js?v=5fa7747b9d",
  "game/catalog.js?v=72a6867640",
  "game/resource-trade.js?v=ff97baba3c",
  "game/economy.js?v=8cc0db6399",
  "game/practice-recipes.js?v=902821aa44",
  "game/practice-templates.js?v=0ad4f38f46",
  "game/practice-editor.js?v=d223bf4a73",
  "app.js?v=1eb4cb9810",
  "calorie-bank.js?v=d0e3e705be",
  "rpg-simple-bank.js?v=d681803573",
  "runtime/arena-foundation.js?v=7d0ee718b2",
  "runtime/practice-foundation.js?v=dcefe1a42c",
  "runtime/buff-and-calendar-foundation.js?v=e49c1faae5",
  "runtime/creative-and-buff-rules.js?v=8ab148f8d6",
  "runtime/economy-and-journals.js?v=482649e24a",
  "runtime/rewards-and-state-guards.js?v=946c37383e",
  "runtime/buff-day-rules.js?v=e8940a230e",
  "runtime/production-calendar.js?v=2aafc0896f",
  "runtime/arena-and-house-migration.js?v=5cb66f919e",
  "runtime/houses-and-reports.js?v=08ed7ef00d",
  "runtime/cloud-session.js?v=abbcd1749f",
  "runtime/cloud-save.js?v=2d936b4f4b",
  "runtime/daily-backup.js?v=9cbb16e2ee",
  "runtime/local-backup.js?v=8324510384",
  "runtime/local-restore.js?v=a494e18e3c",
  "game/character-migration.js?v=cce5f1d931",
  "game/world-ui.js?v=8426744023",
// END GENERATED SHELL
];
const SHELL_HASHES={
// BEGIN GENERATED HASHES
  "./": "a7ec057771b4261bb57aef56fa4c8925963f0da2befc8a48daf3df2a5317b9a2",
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
  "assets/rpg/resource-icons/creative.png": "03f4cbe318ddb4fcfc9ed5319076bf596f52fe990ac5e253137672ed2119a00f",
  "assets/rpg/resource-icons/health.png": "0c43ec40d4f7a984f4ba0a78f0ca3015faa6045b48882eb5dd308c8b6662aade",
  "assets/rpg/resource-icons/infrastructure.png": "27167714ca5b860978cb3355049882c232aa4ada0c5208393e512c6a0d5027da",
  "assets/rpg/resource-icons/presence.png": "4f197f20d2c1a47cc3e01fe6c8537762d31b409f48424310b634263967594af0",
  "assets/rpg/resource-icons/publicity.png": "bef9cb31c2cc53bd2d3b5d1452839d7f2927ba19934ca0756373c63c59654c1f",
  "assets/rpg/resource-icons/study.png": "1addd6d8a1e3321993772f48680fcab908d69b9ac38b3af8d3b86ce4baa96f20",
  "assets/rpg/resource-icons/work.png": "f7749b21f1b66363e0424d2965857ea4984c59d0d707fe01285caf3c4a5500ca",
  "theme.css?v=8b8727adae": "8b8727adaef9cca864c25f7a711cd0441f5c652c54ee9d0fc7dbdfaaa3b412d9",
  "screens.css?v=400a0debe3": "400a0debe3504f65cc8973162a5545aa07cd7d67b86b33212c48adcb65fccb27",
  "screens-and-responsive.css?v=80de4e7610": "80de4e7610f59011bd2429c4551667eb1b71de06dcc286e4dced56a664e20507",
  "game/world.css?v=090f5fd20e": "090f5fd20e787deb09a8e31fbec5ddb742108845e7d5a421c08cd8bcc375293c",
  "game/practice-templates.css?v=dbe715176c": "dbe715176cd2dc222fa7289bd37bb02c6027265a84f504e6ed7bb137047dd05e",
  "game/practice-editor.css?v=11bb00e16b": "11bb00e16ba6d4166969e038d3cdea7b1dfa5cce017169ef0757774d4b891fa0",
  "runtime/save-lease.js?v=35f189ec5d": "35f189ec5db89e673d6d26e1d13c170a971d300e0af3d46e645183bb1912db7c",
  "runtime/pwa-install.js?v=5fa7747b9d": "5fa7747b9d1280b1d804e05101f68309eba76415e58efe06844d7207afdf6d23",
  "game/catalog.js?v=72a6867640": "72a68676400d1ce8752ec2671a6bfca4d57e85005caf6c52c9e6969de3f28020",
  "game/resource-trade.js?v=ff97baba3c": "ff97baba3c21073a8f3536c62fc9732b37c46def83e122fd3ad0b9d5c88daaef",
  "game/economy.js?v=8cc0db6399": "8cc0db63990c457ce4674d012f8071c934a5cf20e143d9e8fbca387e49caa91a",
  "game/practice-recipes.js?v=902821aa44": "902821aa44ed780f6f242e01dfbd5652cde5c35c684a73663011bfacb3c56e19",
  "game/practice-templates.js?v=0ad4f38f46": "0ad4f38f46e65e7ad2d77f61626d1d3408f4a157bea5957bde259b48c97a6025",
  "game/practice-editor.js?v=d223bf4a73": "d223bf4a73392af6c0a22669e27b14dfb5a3c9a6b48faa273d8bdf9c15a2dfa4",
  "app.js?v=1eb4cb9810": "1eb4cb9810d2dc88a9a949ba207619a3d25c7773cdbd719207b7ccf1e8cb29a9",
  "calorie-bank.js?v=d0e3e705be": "d0e3e705bea9fdc4ea10c492e2c043794a99d9b33fa082764769a8e86349d8a5",
  "rpg-simple-bank.js?v=d681803573": "d6818035733d574f23f1b497b178cd1b144d8e6eeb6d04ab3661e47ff697322e",
  "runtime/arena-foundation.js?v=7d0ee718b2": "7d0ee718b2386e842d9d1ebe158437165ccdc65f664a2aec1a874df3f46b7611",
  "runtime/practice-foundation.js?v=dcefe1a42c": "dcefe1a42c0184945949f657f5fea1fc536e15df1a2d3a5054145f680c561f21",
  "runtime/buff-and-calendar-foundation.js?v=e49c1faae5": "e49c1faae5bbdad2cd2158bb15c3b92fd4cfceaa1f5c1814654b9399ed792e81",
  "runtime/creative-and-buff-rules.js?v=8ab148f8d6": "8ab148f8d68f23f2999cd36ffdf2030574043c2c199403eb8599889238d25eef",
  "runtime/economy-and-journals.js?v=482649e24a": "482649e24a14bf0dc13c2518145765a32f883810f44515e7f2d319762e276e8f",
  "runtime/rewards-and-state-guards.js?v=946c37383e": "946c37383e72d1bcb49b52f5b88227b53a0ab8b38b9f84f20aec0baf40b8e362",
  "runtime/buff-day-rules.js?v=e8940a230e": "e8940a230e890507898e48e6e6103e7522cf674bfe245ba68e779163c4131c57",
  "runtime/production-calendar.js?v=2aafc0896f": "2aafc0896f62b5bd5d900e6d40660bbe50f85b82cb4b8a25ae7357c41e17f15a",
  "runtime/arena-and-house-migration.js?v=5cb66f919e": "5cb66f919ea2becbafaae3a5805da38f5da0d0f69704837ff9c216b09fb668bc",
  "runtime/houses-and-reports.js?v=08ed7ef00d": "08ed7ef00da46f01558367ad72619d7e0abf3d3d76a852874f75177a6b23c820",
  "runtime/cloud-session.js?v=abbcd1749f": "abbcd1749f121f8f4dba34e2d8843ca1ca3a4f0de80a050acb340b4e0e0ca44c",
  "runtime/cloud-save.js?v=2d936b4f4b": "2d936b4f4b45153d426c8fd4191636667e2067ff15d35af0d942bc99cf662cc0",
  "runtime/daily-backup.js?v=9cbb16e2ee": "9cbb16e2eea9aa325905733a95b2c7e93effc7e689f049a703eac16536ad7097",
  "runtime/local-backup.js?v=8324510384": "8324510384b55d9494c0ab0a427aea83d2882bae40f5f1289ff0d54ab829828c",
  "runtime/local-restore.js?v=a494e18e3c": "a494e18e3cdfefe5fea45caa395c3da59ceaf0b69189f0e95a1a37a13df97d5a",
  "game/character-migration.js?v=cce5f1d931": "cce5f1d931d3d661d7931d7ce1db20c23a6bd01c6a805f38b874316614a299b2",
  "game/world-ui.js?v=8426744023": "84267440237ad6bbcc9421ea92fbbcd7f49e261507e067b68a38c25ee7178eb7",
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
