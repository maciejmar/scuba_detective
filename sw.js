const CACHE = "scuba-dive-v32";
const FILES = ["./", "./index.html", "./style.css", "./game.js", "./manifest.webmanifest", "./icon.svg", "./icon-192.png", "./icon-512.png",
  "./assets/reef.png", "./assets/ancient-arch.webp", "./assets/sea-nymph.webp", "./assets/sea-nymph-portrait.webp", "./assets/corals.png", "./corals.js", "./assets/deep.png", "./assets/wreck.png", "./assets/wreck-detailed.png", "./assets/cabin-114256.png", "./assets/cabin-props.png", "./assets/stone-trench.png", "./assets/gill-captain.png", "./assets/seahorse.png", "./sfx.js", "./assets/hammer.png", "./assets/boulder.png", "./captain-chat.js", "./conversation-portraits.js", "./assets/diver-portrait.png", "./marine.js", "./assets/fish-1.png", "./assets/fish-bunte-2.png", "./assets/fish-7.png", "./assets/ray3.png", "./assets/enemies-3.png", "./shark.js", "./assets/shark-2.png", "./harpoon.js", "./assets/harpoon.svg", "./storage.js", "./diver.js", "./world-shadows.js", "./wreck.js",
  "./assets/captain-map.png", "./assets/captain-map-note.webp", "./assets/wreck-parchment.png", "./assets/wreck-parchment-note.webp", "./assets/compass.png", "./assets/tube.png", "./assets/key.png"];
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith("scuba-dive-v") && key !== CACHE).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request)));
});
