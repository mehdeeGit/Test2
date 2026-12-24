/* OmniSports service worker. The cache name changes every release.
   - Versioned files (?v=…), icons and vendor files: served from the phone's copy first. A new release has new
     version numbers, so an old copy is never used by mistake.
   - The page itself: the phone's copy opens at once and the latest one is fetched in the background,
     so the next visit gets any new release. Without a saved copy it comes from the network as before. */
const CACHE = 'omnisports-web-125';
const SHELL = ['./', 'index.html', 'app.css?v=120', 'js/app.js?v=120', 't.html', 'manifest.webmanifest', 'icons/icon.svg', '/solutions/business/shared/gate.css?v=5', '/solutions/business/shared/gate.js?v=5'];
// the two Readex Pro files (served for the whole site from /fonts/, named by their content): kept for offline use; a font that
// cannot be fetched never stops the install, the app then draws in the phone's own font
const FONTS = ['/fonts/readex-pro-latin-7074eeb9.woff2', '/fonts/readex-pro-arabic-b5815b71.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL).then(() => c.addAll(FONTS).catch(() => {}))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
const save = (req, r) => { if (r && r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return r; };
self.addEventListener('fetch', (e) => {
  const req = e.request; const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin) return;
  if (/version\.json$/.test(u.pathname)) return; // always from the network
  const fixed = u.searchParams.has('v') || /\/(icons|vendor)\//.test(u.pathname) || FONTS.includes(u.pathname);
  if (fixed) { e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => save(req, r)))); return; }
  if (req.mode === 'navigate' || /\.html$|\/$/.test(u.pathname)) {
    const net = fetch(req, { cache: 'no-cache' }).then((r) => save(req, r));
    e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => { if (hit) { e.waitUntil(net.catch(() => {})); return hit; } return net.catch(() => caches.match('index.html')); }));
    return;
  }
  e.respondWith(fetch(req, { cache: 'no-cache' }).then((r) => save(req, r)).catch(() => caches.match(req)));
});
