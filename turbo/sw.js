"use strict";
const home = self.registration.scope;
const prefix = `tito-turbo:${home}:`;
const name = `${prefix}v2`;
const files = [
  "index.html","style.css","scene.js","race.js","game.js","tito.svg","russo.ttf",
  "manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png"
].map(path => new URL(path,home).href);

self.addEventListener("install",event => {
  event.waitUntil((async()=>{
    const cache = await caches.open(name);
    await cache.addAll(files.map(path=>new Request(path,{cache:"reload"})));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate",event => {
  event.waitUntil((async()=>{
    const old = (await caches.keys()).filter(key=>key.startsWith(prefix)&&key!==name);
    await Promise.all(old.map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch",event => {
  if(event.request.method!=="GET") return;
  const url=new URL(event.request.url);
  url.search="";
  const path=url.href===home ? files[0] : url.href;
  if(files.includes(path)) {
    event.respondWith(caches.open(name).then(cache=>cache.match(path)).then(hit=>hit||fetch(event.request)));
  }
});
