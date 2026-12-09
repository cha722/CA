const cacheName='ca-shell-v3';
const assets=['./','./index.html','./bundle.js?v=3','./style.css?v=3','./icon.svg','./catalog.json','./manifest.webmanifest',...['main','welcome','achievement','fitness'].map(k=>'./assets/'+k+(k==='welcome'?'.webp':'.png'))];
const urls=new Set(assets.map(p=>new URL(p,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(assets)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(names=>Promise.all(names.filter(k=>k.startsWith('ca-shell-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!urls.has(e.request.url))return;
 e.respondWith(fetch(e.request,{cache:'no-cache'}).then(async response=>{if(response.ok){const cache=await caches.open(cacheName);await cache.put(e.request,response.clone())}return response}).catch(()=>caches.match(e.request).then(r=>r||Response.error())));
});
