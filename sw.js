/* Guarda la app en el celular para que funcione sin internet,
   y la mantiene al dia sola cuando hay conexion. */
var CACHE = 'poker-deck-v5';
var ASSETS = ['./', './index.html', './manifest.webmanifest',
              './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

self.addEventListener('install', function(e){
  e.waitUntil((async function(){
    try{
      var c = await caches.open(CACHE);
      for (var u of ASSETS){
        try{ await c.add(new Request(u, {cache:'reload'})); }catch(err){}
      }
    }catch(err){}
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', function(e){
  e.waitUntil((async function(){
    try{
      var keys = await caches.keys();
      await Promise.all(keys.map(function(k){ return k===CACHE ? null : caches.delete(k); }));
    }catch(err){}
    await self.clients.claim();
  })());
});

/* Responde al instante desde lo guardado y, en paralelo, baja la version
   nueva para la proxima apertura. Sin conexion usa lo guardado. */
self.addEventListener('fetch', function(e){
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;

  e.respondWith((async function(){
    var cache = await caches.open(CACHE);
    var hit = await cache.match(e.request, {ignoreSearch:true});

    var net = fetch(e.request).then(function(res){
      if (res && res.ok && res.type !== 'opaque'){
        try{ cache.put(e.request, res.clone()); }catch(err){}
      }
      return res;
    }).catch(function(){ return null; });

    if (hit){ e.waitUntil(net); return hit; }

    var res = await net;
    if (res) return res;
    var fb = await cache.match('./index.html', {ignoreSearch:true});
    if (fb) return fb;
    return new Response('Sin conexion', {status:503, headers:{'Content-Type':'text/plain'}});
  })());
});
