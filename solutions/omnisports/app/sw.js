/* OmniSports service worker. The cache name changes every release.
   - Versioned files (?v=…), icons and vendor files: served from the phone's copy first. A new release has new
     version numbers, so an old copy is never used by mistake.
   - The page itself: the phone's copy opens at once and the latest one is fetched in the background,
     so the next visit gets any new release. Without a saved copy it comes from the network as before. */
const CACHE = 'omnisports-web-122'; // 120: the AuressLabs sign-in gate (gate.js, gate.css) is kept for offline use
const SHELL = ['./', 'index.html', 'app.css?v=119', 'js/app.js?v=119', 't.html', 'manifest.webmanifest', 'icons/icon.svg', '/solutions/business/shared/gate.css?v=2', '/solutions/business/shared/gate.js?v=3'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
const save = (req, r) => { if (r && r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return r; };
self.addEventListener('fetch', (e) => {
  const req = e.request; const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin) return;
  if (/version\.json$/.test(u.pathname)) return; // always from the network
  const fixed = u.searchParams.has('v') || /\/(icons|vendor)\//.test(u.pathname);
  if (fixed) { e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => save(req, r)))); return; }
  if (req.mode === 'navigate' || /\.html$|\/$/.test(u.pathname)) {
    const net = fetch(req, { cache: 'no-cache' }).then((r) => save(req, r));
    e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => { if (hit) { e.waitUntil(net.catch(() => {})); return hit; } return net.catch(() => caches.match('index.html')); }));
    return;
  }
  e.respondWith(fetch(req, { cache: 'no-cache' }).then((r) => save(req, r)).catch(() => caches.match(req)));
});
