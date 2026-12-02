/* Guarda la app en el celular para que funcione sin internet. */
var CACHE = 'poker-deck-v1';

self.addEventListener('install', function(e){
  e.waitUntil((async function(){
    try{
      var c = await caches.open(CACHE);
      for (var u of ['./', './index.html']){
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

self.addEventListener('fetch', function(e){
  if (e.request.method !== 'GET') return;
  e.respondWith((async function(){
    var cached = await caches.match(e.request, {ignoreSearch:true});
    if (cached) return cached;
    try{
      var res = await fetch(e.request);
      if (res && res.ok && res.type !== 'opaque'){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ try{ c.put(e.request, copy); }catch(err){} });
      }
      return res;
    }catch(err){
      var fb = await caches.match('./index.html', {ignoreSearch:true});
      if (fb) return fb;
      throw err;
    }
  })());
});
