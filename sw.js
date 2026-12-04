// Версия оболочки меняется при изменении HTML или любого ресурса запуска.
const CACHE='rpg-life-shell-f54796725a';
const PREVIOUS='rpg-life-v71-pwa-runtime';
const SHELL=[
  './', 'recovery.html', 'manifest.webmanifest?v=71',
  'assets/app-icon-192.png?v=71','assets/app-icon-512.png?v=71',
// BEGIN GENERATED SHELL
  "theme.css?v=8b8727adae",
  "screens.css?v=400a0debe3",
  "screens-and-responsive.css?v=80de4e7610",
  "runtime/pwa-install.js?v=5fa7747b9d",
  "app.js?v=84141a2af0",
  "calorie-bank.js?v=a63e9287f1",
  "rpg-simple-bank.js?v=554f6c5606",
  "runtime/arena-foundation.js?v=902c185a84",
  "runtime/practice-foundation.js?v=3d8db111ef",
  "runtime/buff-and-calendar-foundation.js?v=371ce8091d",
  "runtime/creative-and-buff-rules.js?v=4ee618cde7",
  "runtime/economy-and-journals.js?v=2340dddf67",
  "runtime/rewards-and-state-guards.js?v=c214b164cb",
  "runtime/buff-day-rules.js?v=dfd7b723c1",
  "runtime/production-calendar.js?v=2aafc0896f",
  "runtime/arena-and-house-migration.js?v=33f3716dd4",
  "runtime/houses-and-reports.js?v=ce439d6035",
  "runtime/cloud-session.js?v=7cb130b18a",
  "runtime/cloud-save.js?v=d107777000",
  "runtime/daily-backup.js?v=9cbb16e2ee",
  "runtime/local-backup.js?v=8324510384",
// END GENERATED SHELL
];
const base=new URL('./',self.location.href);
const rootURL=new URL('./',base).href;
self.addEventListener('install',event=>{
  // При неполной публикации остаётся действующий worker и его кеш.
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(
    SHELL.map(path=>new Request(new URL(path,base),{cache:'reload'}))
  )).then(()=>self.skipWaiting()));
});

self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys()
    .then(keys=>Promise.all(keys.filter(key=>
      key.startsWith('rpg-life-')&&key!==CACHE&&key!==PREVIOUS
    ).map(key=>caches.delete(key))))
    .then(()=>self.clients.claim()));
});

async function fetchAndStore(cache,request){
  const response=await fetch(request);
  if(response.ok){ try{ await cache.put(request,response.clone()); }catch{} }
  return response;
}
async function shellFallback(cache,request){
  return (await cache.match(request)) ||
    (request.mode==='navigate' ? await cache.match(rootURL) : await (await caches.open(PREVIOUS)).match(request)) ||
    Response.error();
}

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(url.origin!==base.origin||!url.pathname.startsWith(base.pathname))return;
  const networkFirst=request.mode==='navigate'||['script','style','manifest'].includes(request.destination);
  event.respondWith(caches.open(CACHE).then(async cache=>{
    if(!networkFirst){
      const cached=await cache.match(request);
      if(cached)return cached;
    }
    try{return await fetchAndStore(cache,request)}catch{return shellFallback(cache,request)}
  }));
});
