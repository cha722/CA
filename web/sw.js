const cacheName='ca-shell-v14';
const assets=['./','./index.html','./bundle.js?v=14','./style.css?v=14','./icon.svg','./catalog.json','./timetable.js','./coach-ui.js','./training-ui.js','./manifest.webmanifest','./assets/main.webp?v=14'];
const urls=new Set(assets.map(p=>new URL(p,self.registration.scope).href));
for(const pose of ['main','welcome','achievement','fitness'])for(const ext of ['webp'])urls.add(new URL('./assets/'+pose+'.'+ext+'?v=14',self.registration.scope).href);
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(assets)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(names=>Promise.all(names.filter(k=>k.startsWith('ca-shell-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||!urls.has(event.request.url))return;
 event.respondWith(fetch(event.request,{cache:'no-cache'}).then(async response=>{
  if(response.ok){const cache=await caches.open(cacheName);await cache.put(event.request,response.clone());}
  return response;
 }).catch(async()=>await caches.match(event.request)||Response.error()));
});
