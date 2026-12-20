const cacheName='dice-math-v4'
const files=['./index.html','./game.js','./three.min.js','./install.js','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png']
const urls=files.map(path=>new URL(path,self.registration.scope).href)
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(urls.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting()))
})
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
   for(const key of await caches.keys())if(key.startsWith('dice-math-')&&key!==cacheName)await caches.delete(key)
   await self.clients.claim()
 })())
})
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return
 const url=new URL(event.request.url)
 url.search=''
 const key=url.href===self.registration.scope?urls[0]:url.href
 if(!urls.includes(key))return
 event.respondWith(caches.open(cacheName).then(cache=>cache.match(key)).then(hit=>hit||fetch(event.request)))
})
