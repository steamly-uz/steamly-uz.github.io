/* STEAM testlar: oflayn kesh.
   - Sahifa avval tarmoqdan olinadi (4 soniyada javob bo'lmasa yoki tarmoq yo'q bo'lsa, keshdan).
   - s/<fan>.<xesh>.js (har fan alohida) bir marta yuklanadi va keshdan beriladi (nomi o'zgarsa, yangisi olinadi).
   - Kitob PDF'lari keshlanmaydi. */
const C='steam-v3';
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(['./','manifest.webmanifest','icon-192.png']).catch(()=>{})).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
const put=(r,res)=>caches.open(C).then(c=>c.put(r,res));
const netFirst=(r,ms)=>{
  const net=fetch(r).then(res=>{if(res.ok)put(r,res.clone());return res});
  const fromCache=()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match('./'):null));
  if(!ms)return net.catch(()=>fromCache().then(m=>m||Promise.reject('offline')));
  return new Promise((ok,no)=>{
    let done=false;
    const t=setTimeout(()=>fromCache().then(m=>{if(m&&!done){done=true;ok(m)}}),ms);
    net.then(res=>{clearTimeout(t);if(!done){done=true;ok(res)}})
       .catch(()=>{clearTimeout(t);fromCache().then(m=>{if(!done){done=true;m?ok(m):no('offline')}})});
  });
};
const cacheFirst=r=>caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok||res.type==='opaque')put(r,res.clone());return res}));
const SV=/\/s\/([\w-]+)\.[0-9a-f]+\.js$/;
/* savollar fayli: kesh, yangi nom kelganda eskilari o'chiriladi */
const dataFirst=r=>caches.match(r).then(m=>m||fetch(r).then(res=>{
  if(res.ok)caches.open(C).then(c=>c.put(r,res.clone()).then(()=>c.keys()).then(ks=>ks.forEach(k=>{const a=k.url.match(SV),b=r.url.match(SV);if(a&&b&&a[1]===b[1]&&k.url!==r.url)c.delete(k)})));
  return res}));
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin===location.origin){
    if(/\.pdf$/i.test(u.pathname)||u.pathname.includes('/kitob/'))return;
    if(SV.test(u.pathname))e.respondWith(dataFirst(r));
    else if(r.mode==='navigate')e.respondWith(netFirst(r,4000));
    else if(/\.(json|webmanifest|png|js)$/i.test(u.pathname))e.respondWith(netFirst(r));
  }else if(/^(www\.gstatic\.com|fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com)$/.test(u.hostname)&&!u.pathname.includes('/firestore/')){
    e.respondWith(cacheFirst(r));
  }
});
