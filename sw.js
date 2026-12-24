const PREFIX='maison-douce:'+self.registration.scope+':';
const CACHE=PREFIX+'1';
const ASSETS=['./','index.html','style.css?v=1','app.js?v=1','manifest.webmanifest','maison.png','icon-192.png','icon-512.png','apple-touch-icon.png'].map(p=>new URL(p,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(self.registration.scope))return;
 if(r.mode!=='navigate'&&!ASSETS.includes(u.href))return;
 e.respondWith(fetch(r,{cache:'no-cache'}).then(async response=>{if(response.ok){const c=await caches.open(CACHE);await c.put(r.mode==='navigate'?ASSETS[0]:r,response.clone())}return response}).catch(async()=>{const c=await caches.open(CACHE);return await c.match(r.mode==='navigate'?ASSETS[0]:r)||await c.match(ASSETS[1])||Response.error()}));
});
