const CACHE='woodshed-98822793f2', FILES=['./','index.html','manifest.webmanifest','icon-180.png','icon-512.png','tour.jpg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('woodshed-')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
/* The tour film is left to the browser, which streams it straight from the web. Everything else comes from the saved copy first. */
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method==='GET'&&u.origin===location.origin&&!u.pathname.endsWith('.mp4'))e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
