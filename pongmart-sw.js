/* PongMart service worker: relative paths only, scope = this folder */
const VER='pongmart-v2';
const BASE=new URL('/pong/', self.location.origin);
const SHELL=[
  BASE.href,
  new URL('index.html',BASE).href,
  new URL('pongmart.webmanifest',BASE).href,
  new URL('icon-192.png',BASE).href,
  new URL('icon-512.png',BASE).href,
  new URL('icon-maskable-512.png',BASE).href,
  new URL('apple-touch-icon.png',BASE).href,
  new URL('favicon-32.png',BASE).href
];
const IMG='pongmart-img-v1', IMG_MAX=200;
self.addEventListener('install',e=>{e.waitUntil(caches.open(VER).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('pongmart-')&&k!==VER&&k!==IMG).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function trim(c){const ks=await c.keys();if(ks.length>IMG_MAX)await Promise.all(ks.slice(0,ks.length-IMG_MAX).map(k=>c.delete(k)))}
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET')return;
  /* product photos from other sites: cache-first, so the catalog still looks right offline */
  if(u.origin!==location.origin){
    if(r.destination==='image'){e.respondWith(caches.open(IMG).then(async c=>{const hit=await c.match(r);if(hit)return hit;try{const res=await fetch(r);if(res&&(res.ok||res.type==='opaque')){c.put(r,res.clone());trim(c)}return res}catch(err){return hit||Response.error()}}))}
    return;
  }
  /* pages and catalog: network first, fall back to the saved copy */
  const key=(r.mode==='navigate')?new URL('index.html',BASE).href:r;
  e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(VER).then(c=>c.put(key,cp))}return res}).catch(()=>caches.match(key,{ignoreSearch:true}).then(h=>h||caches.match(new URL('index.html',BASE).href))));
});
