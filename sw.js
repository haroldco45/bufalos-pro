const CACHE="bufalos-pro-v2";
const BASE=["./","index.html","styles.css","contenido.js","app.js","manifest.webmanifest","icon-192.png","data/noticias.json","data/fotos.json",...["corral","laguna","cerca","manso","muestra","sombra","inundado","web/bano-2","web/murrah-1","web/murrah-2","web/mediterranea-1","web/mediterranea-2","web/bucerro-2","web/ordeno-2"].map(f=>`fotos/${f}.jpg`)];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(BASE)));self.skipWaiting();});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
// Red primero; sin señal, lo guardado
self.addEventListener("fetch",e=>{
 if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(CACHE).then(k=>k.put(e.request,c));}return r;}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==="navigate"?caches.match("index.html"):Response.error()))));
});
