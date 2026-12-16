// Tukro service worker: makes the app open fast and installable, and keeps working on a weak connection.
// Rules: the page itself is fetched fresh when online (so updates show at once) and from the cache when offline;
// built files (/assets, fonts, art, icons, the photo model) are cached on first use since their names change
// with every build; anything else (Firebase, Gemini, payments, /api) always goes to the network, never cached.
const VERSION = "tukro-v2";
const SHELL = ["/", "/manifest.webmanifest", "/icons/icon-192.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const STATIC = /^\/(assets|art|icons|models)\//;
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.startsWith("/api/")) return; // network only

  if (req.mode === "navigate") {
    if (url.pathname !== "/") return;      // other pages (the payment hand-off page) always come from the network
    e.respondWith(fetch(req).then(res => {  // the app: fresh when online, cached copy when offline
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put("/", copy)); }
      return res;
    }).catch(() => caches.match("/")));
    return;
  }
  if (STATIC.test(url.pathname)) {          // built files: cache first, fill the cache on first use
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    })));
  }
});
