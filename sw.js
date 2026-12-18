/* NIKA service worker. BUILD 476 (versiune fara server)
   - se activeaza imediat (skipWaiting + claim), ca aplicatiile vechi sa primeasca actualizarea singure;
   - tine pe telefon tot ce a deschis aplicatia (fisiere si date), ca sa mearga si fara internet;
   - cand exista internet, ia mereu varianta noua (data/*.json si pagina se reimprospateaza la fiecare deschidere). */
const CACHE = "nika-476";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener("message", e => { if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting(); });

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;                       // YouTube, Google Maps etc. merg direct
  if (/\/(version\.json|sw\.js)$/.test(url.pathname)) return;        // mereu proaspete
  const fresh = req.mode === "navigate" || /\/data\//.test(url.pathname) || /\.json$/.test(url.pathname);
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: !fresh && false });
    const net = fetch(req).then(r => { if (r && r.ok && r.type === "basic") cache.put(req, r.clone()).catch(() => { }); return r; });
    if (fresh) { try { return await net; } catch (err) { return hit || (req.mode === "navigate" ? await cache.match("./") || await cache.match("index.html") : Response.error()); } }
    if (hit) { net.catch(() => { }); return hit; }                  // fisiere cu versiune in adresa (?v=): din telefon, instant
    try { return await net; } catch (err) { return Response.error(); }
  })());
});
