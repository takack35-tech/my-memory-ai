const VERSION=13;
const CACHE_NAME='my-memory-ai-v'+VERSION;
self.addEventListener('message',event=>{
  if(event.data==='app-version')event.ports[0]?.postMessage(VERSION);
});
// 更新前から開いている画面の送信も、新しい制御が有効になった時点で制限する。
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method==='GET')return;
  const endpoint='https://192.168.3.205:8765';
  const type=request.headers.get('content-type')||'';
  const allowed=(request.url===endpoint+'/transcribe'&&type.startsWith('multipart/form-data;'))||
    (request.url===endpoint+'/knowledge'&&type==='application/json')||
    (request.url===endpoint+'/backup'&&type==='application/json')||
    (request.url===endpoint+'/audio'&&(type==='application/json'||type.startsWith('multipart/form-data;')));
  if(request.method!=='POST'||!allowed||request.redirect!=='error'){
    event.respondWith(Response.error());
  }
});
self.addEventListener('install',event=>{
  // 配信切替中に古いHTMLを新しい版のキャッシュへ混ぜない。
  event.waitUntil((async()=>{
    const [page,manifest]=await Promise.all(['./index.html','./manifest.webmanifest'].map(path=>fetch(path,{cache:'no-store'})));
    if(!page.ok||!manifest.ok||!(await page.clone().text()).includes('const APP_VERSION='+VERSION+';'))throw Error('Version mismatch');
    const cache=await caches.open(CACHE_NAME);
    await Promise.all([cache.put('./',page.clone()),cache.put('./index.html',page),cache.put('./manifest.webmanifest',manifest)]);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys()
    .then(keys=>Promise.all(keys.filter(key=>/^my-memory-ai-v\d+$/.test(key)&&Number(key.split('-v').pop())<VERSION).map(key=>caches.delete(key))))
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
