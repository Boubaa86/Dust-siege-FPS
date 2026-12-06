const CACHE='titan-engine-offline-v6';
const CORE=['/','/index.html','/app.js','/manifest.webmanifest','/icon.svg','/projects/wild-frontier/index.html','/projects/wild-frontier/game.js'];
const CDN_HOSTS=new Set(['cdn.jsdelivr.net']);
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('titan-engine-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const request=event.request;if(request.method!=='GET')return;
 const url=new URL(request.url);const sameOrigin=url.origin===self.location.origin;
 if(!sameOrigin&&!CDN_HOSTS.has(url.hostname))return;
 if(request.mode==='navigate'){event.respondWith(fetch(request).then(response=>{if(response.ok)caches.open(CACHE).then(cache=>cache.put('/index.html',response.clone()));return response;}).catch(()=>caches.match('/index.html')));return;}
 event.respondWith(caches.match(request).then(cached=>cached||fetch(request).then(response=>{if(response.ok&&(sameOrigin||response.type==='cors'))caches.open(CACHE).then(cache=>cache.put(request,response.clone()));return response;}).catch(()=>cached)));
});
