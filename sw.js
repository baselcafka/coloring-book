const CACHE = "coloring-book-v4";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./img/cover.webp", "./img/icon-192.png", "./img/icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  if (req.destination === "image" || req.destination === "audio") {
    e.respondWith(caches.open(CACHE).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res && res.ok) c.put(req, res.clone());
        return res;
      } catch (err) { return hit || Response.error(); }
    }));
    return;
  }
  // always ask the network for the page itself, so a new build shows up immediately
  const net = req.mode === "navigate" ? fetch(req, { cache: "reload" }) : fetch(req);
  e.respondWith(net.then(res => {
    if (res && res.ok && req.mode === "navigate") {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy));
    }
    return res;
  }).catch(() => caches.match(req).then(hit => hit || caches.match("./index.html"))));
});
