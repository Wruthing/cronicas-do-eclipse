// Busca sempre a versão nova. Sem internet, usa a última cópia aberta.
const NOME='eclipse-1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('eclipse-')&&k!==NOME).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith((async()=>{
    const c=await caches.open(NOME);
    try{
      const r=await fetch(e.request.url,{cache:'no-cache'});
      if(r.ok)c.put(u.pathname,r.clone());
      return r;
    }catch(erro){return (await c.match(u.pathname))||Response.error()}
  })());
});
