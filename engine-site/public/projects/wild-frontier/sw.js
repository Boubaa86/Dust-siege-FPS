const CACHE='wild-frontier-v2';
const CORE=['./','./index.html','./game.js','./manifest.webmanifest','./icon.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('wild-frontier-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==self.location.origin&&u.hostname!=='cdn.jsdelivr.net')return;e.respondWith(caches.match(r).then(c=>c||fetch(r).then(res=>{if(res.ok&&(res.type==='cors'||u.origin===self.location.origin))caches.open(CACHE).then(cache=>cache.put(r,res.clone()));return res;}).catch(()=>c)));});
