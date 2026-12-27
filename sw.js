const CACHE_NAME='my-memory-ai-v4';
// 更新前から開いている画面の送信も、新しい制御が有効になった時点で制限する。
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method==='GET')return;
  if(request.method!=='POST'||request.url!=='https://192.168.3.205:8765/transcribe'||request.redirect!=='error'){
    event.respondWith(Response.error());
  }
});
self.addEventListener('install',event=>{
  const files=['./','./index.html','./manifest.webmanifest'];
  event.waitUntil(caches.open(CACHE_NAME)
    .then(cache=>cache.addAll(files.map(path=>new Request(path,{cache:'reload'}))))
    .then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys()
    .then(keys=>Promise.all(keys.filter(key=>/^my-memory-ai-v[123]$/.test(key)).map(key=>caches.delete(key))))
    .then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||!request.url.startsWith(self.registration.scope))return;
  event.respondWith(caches.open(CACHE_NAME).then(async cache=>{
    const cached=await cache.match(request);
    if(cached)return cached;
    try{return await fetch(request)}
    catch(error){
      if(request.mode==='navigate')return cache.match('./index.html');
      throw error;
    }
  }));
});
