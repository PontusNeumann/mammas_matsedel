// Hämtar nytt när det finns nät, annars senast sparade version, så att inköpslistan fungerar i butiken.
const LAGER='matsedel',FILER=['./','index.html','stil.css','app.js','planera.js','data/data.js','data/kort.js','ikon.svg','ikon.png','manifest.json','bilder/login.webp','bilder/matsedel.webp','bilder/recept.webp','bilder/inkop.webp','bilder/kalorier.webp'];
addEventListener('install',e=>e.waitUntil(caches.open(LAGER).then(c=>c.addAll(FILER)).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(clients.claim()));
addEventListener('fetch',e=>{if(e.request.method!='GET')return;
  e.respondWith((async()=>{const c=await caches.open(LAGER),sparad=await c.match(e.request,{ignoreSearch:true});
    const nat=fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r});
    if(!sparad)return nat;
    nat.catch(()=>{});
    return Promise.race([nat.catch(()=>sparad),new Promise(s=>setTimeout(()=>s(sparad),2500))])})())});
