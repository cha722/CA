const cacheName='ca-shell-v26';
const assets=['./index.html','./bundle.js?v=26','./style.css?v=26','./icon.svg','./manifest.webmanifest','./assets/main.webp?v=26'];
const urls=new Set(assets.map(p=>new URL(p,self.registration.scope).href));
urls.add(new URL('./catalog.json?v=26',self.registration.scope).href);
for(const pose of ['main','welcome','achievement','fitness'])for(const ext of ['webp'])urls.add(new URL('./assets/'+pose+'.'+ext+'?v=26',self.registration.scope).href);
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(assets)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(names=>Promise.all(names.filter(k=>k.startsWith('ca-shell-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 if(event.request.mode==='navigate' && ['./','./index.html'].some(path=>new URL(path,self.registration.scope).pathname===new URL(event.request.url).pathname)){
  event.respondWith(fetch(event.request).catch(()=>caches.open(cacheName).then(cache=>cache.match('./index.html'))));
  return;
 }
 if(event.request.method!=='GET'||!urls.has(event.request.url))return;
 const versioned=new URL(event.request.url).searchParams.get('v')==='26';
 if(versioned){event.respondWith(caches.open(cacheName).then(async cache=>{const stored=await cache.match(event.request);if(stored)return stored;const response=await fetch(event.request);if(response.ok)await cache.put(event.request,response.clone());return response;}));return;}
 event.respondWith(fetch(event.request,{cache:'no-cache'}).then(async response=>{
  if(response.ok){const cache=await caches.open(cacheName);await cache.put(event.request,response.clone());}
  return response;
 }).catch(async()=>await caches.match(event.request)||Response.error()));
});
