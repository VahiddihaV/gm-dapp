const CACHE = "inforbit-v1";
const PRECACHE = ["/offline.html", "/icon-192.png"];
const STATIC = ["/Wonder_Night.otf", "/icon-192.png", "/icon-512.png", "/icon-maskable-512.png", "/manifest.json"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("inforbit-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  // API, RPC and CDN requests go straight to the network, so data is never stale
  if (req.method !== "GET" || url.origin !== location.origin) return;

  // Pages: always from the network, the offline page only when there is no connection
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).catch(() => caches.match("/offline.html")));
    return;
  }

  // Font and icons: answer from the cache, refresh it in the background
  if (STATIC.includes(url.pathname)) {
    const cache = caches.open(CACHE);
    const fresh = fetch(req).then(async (res) => {
      if (res.ok) await (await cache).put(req, res.clone());
      return res;
    });
    e.waitUntil(fresh.catch(() => {}));
    e.respondWith(cache.then((c) => c.match(req)).then((hit) => hit || fresh));
  }
});
