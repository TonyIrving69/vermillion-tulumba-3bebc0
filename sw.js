// Hela appen sparas på telefonen vid första öppningen. En ny version hämtas i bakgrunden och visas nästa gång appen startas.
const V='tallrik-07b1ac7844',F=["./", "aminosyror.json", "app.js", "butiksvaror.json", "ikon-180.png", "ikon-192.png", "ikon-512.png", "livsmedelsverket.json", "manifest.webmanifest", "nutrients.js", "store.js", "style.css", "vendor/zxing-0.21.3.min.js"];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('tallrik-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 e.respondWith(caches.open(V).then(c=>c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
