// Keeps only the "no internet" page and the icon. Pages, photos and forms are never stored on the phone, because they can hold private details.
const STORE = "samiti-2", KEEP = ["/offline.html", "/icons/192.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(STORE).then((c) => c.addAll(KEEP)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k !== STORE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const page = e.request.mode === "navigate" && e.request.method === "GET";
  if (page) e.respondWith(fetch(e.request).catch(() => caches.match("/offline.html")));
});
