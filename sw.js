/* V1.03.130 — guarda en el teléfono las caras de las cartas (WebP) para que se vean aunque no haya conexión.
   Solo toca las imágenes de cartas: el resto del juego se pide a la red como siempre. */
const CACHE='cuarenta-caras-v1';
const CARAS=[];['A','2','3','4','5','6','7','J','Q','K'].forEach(r=>[0,1,2,3].forEach(s=>CARAS.push('cartas/'+r+'.'+s+'.webp')));
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(CARAS.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('cuarenta-caras-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin||!/\/cartas\/[^/]+\.webp$/.test(u.pathname))return;
 e.respondWith(caches.open(CACHE).then(c=>c.match(e.request).then(h=>h||fetch(e.request).then(r=>{if(r&&r.ok)c.put(e.request,r.clone());return r}))));
});
