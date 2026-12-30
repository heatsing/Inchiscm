// Install only the home screen. Save other public tools after their first use.
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>(k.startsWith('inch-v4-')||k.startsWith('inch-preview-'))&&k!==cacheName).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||url.origin!==self.location.origin)return;
  const lazy=onDemand.includes(url.pathname);
  if(!lazy&&!files.includes(url.pathname))return;
  const lookup=()=>caches.open(cacheName).then(cache=>cache.match(url.pathname));
  const request=fetch(e.request);
  if(lazy&&!url.search){
    e.waitUntil(request.then(response=>{
      if(response.status===200&&!response.redirected&&response.type==='basic'&&!/private|no-store/i.test(response.headers.get('Cache-Control')||'')){
        const copy=response.clone();
        return caches.open(cacheName).then(cache=>cache.put(url.pathname,copy));
      }
    }).catch(()=>{}));
  }
  e.respondWith(request.catch(async()=>await lookup()||Response.error()));
});
