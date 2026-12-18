const CACHE = 'kituri-b390adaposturi-tm';
const FILES = ["./", "./app.js", "./biblio.js", "./adaposturi-tm.js", "./config.js", "./content.js", "./data.js", "./fonts/alegreya-latin-500-normal.woff2", "./fonts/alegreya-latin-700-normal.woff2", "./fonts/alegreya-latin-ext-500-normal.woff2", "./fonts/alegreya-latin-ext-700-normal.woff2", "./fonts/source-sans-3-latin-400-normal.woff2", "./fonts/source-sans-3-latin-600-normal.woff2", "./fonts/source-sans-3-latin-700-normal.woff2", "./fonts/source-sans-3-latin-ext-400-normal.woff2", "./fonts/source-sans-3-latin-ext-600-normal.woff2", "./fonts/source-sans-3-latin-ext-700-normal.woff2", "./icons/apple-touch-icon.png", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png", "./index.html", "./manifest.webmanifest", "./store.js", "./style.css", "./sync.js", "./vendor/supabase.js"];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // Mai întâi rețeaua (fișierele noi apar imediat), cache doar când ești offline.
  e.respondWith(
    fetch(req).then((res) => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {}); }
      return res;
    }).catch(() =>
      caches.match(req, { ignoreSearch: true }).then((hit) => {
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match('./index.html');
        return new Response('', { status: 504 });
      })
    )
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});
