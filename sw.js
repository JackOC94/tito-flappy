"use strict";

const prefix = `tito-flap:${self.registration.scope}:`;
const cacheName = `${prefix}v3`;
const home = new URL("./", self.registration.scope).href;
const index = new URL("./index.html", home).href;
const files = [
  "./index.html", "./style.css", "./art.js", "./game.js", "./manifest.json",
  "./icon-180.png", "./icon-192.png", "./icon-512.png",
].map(file => new URL(file, home).href);

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(files.map(file => new Request(file, { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  url.search = "";
  const isHome = event.request.mode === "navigate" && (url.href === home || url.href === index);
  if (!isHome && !files.includes(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(isHome ? index : url.href)) ?? fetch(event.request);
  })());
});
