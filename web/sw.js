const cacheName='ca-shell-v7';
const assets=['./','./index.html','./bundle.js?v=7','./style.css?v=7','./icon.svg','./catalog.json','./timetable.js','./manifest.webmanifest',...['main','welcome','achievement','fitness'].map(k=>'./assets/'+k+(k==='welcome'?'.webp':'.png'))];
const urls=new Set(assets.map(p=>new URL(p,self.registration.scope).href));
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
