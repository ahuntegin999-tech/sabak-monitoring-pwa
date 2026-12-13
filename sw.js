// No caching of authentication, school records, API requests or application pages.
const CACHE = 'sabak-pwa-assets-v4';
const OFFLINE = './offline.html';
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.add(OFFLINE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('sabak-pwa-assets-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || event.request.mode !== 'navigate' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(event.request,{cache:"no-store"}).catch(() => caches.match(OFFLINE)));
});

self.addEventListener('push',event=>{let data={};try{data=event.data?.json()||{};}catch{}event.waitUntil(self.registration.showNotification('Сизге жаңы талдоо келди!',{body:'Жыйынтыгы менен жеке кабинетиңизден таанышыңыз.',icon:'./assets/pwa-192.png',tag:typeof data.tag==='string'?data.tag:'review'}));});
self.addEventListener('notificationclick',event=>{event.notification.close();event.waitUntil((async()=>{const url=new URL('./?push=reviews',self.registration.scope).href;const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});for(const c of clients){if(c.url.startsWith(self.registration.scope)){await c.focus();c.postMessage({type:'OPEN_REVIEWS'});return;}}await self.clients.openWindow(url);})());});
