const CACHE = "scuba-dive-v2";
const FILES = ["./", "./index.html", "./style.css", "./game.js", "./manifest.webmanifest", "./icon.svg", "./icon-192.png", "./icon-512.png",
  "./assets/reef.png", "./assets/deep.png", "./assets/wreck.png", "./assets/diver.png",
  "./assets/scroll.png", "./assets/compass.png", "./assets/tube.png", "./assets/key.png"];
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request)));
});
