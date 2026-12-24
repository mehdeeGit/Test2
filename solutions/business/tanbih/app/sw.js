/* Tanbih service worker: after the first visit the app works offline (network first for the page, cache for its files).
   It caches only the app's own files. Map tiles from tile.openstreetmap.org are never stored (OSM tile policy: no bulk caching),
   and the calendar feeds are not cached here so that a subscription always gets the latest dates. */
const CACHE = 'tanbih-10';
const SHELL = ['./', 'app.css?v=5', 'leaflet/leaflet.css?v=2', '../engine.js?v=2', 'rules.js?v=2', 'data/dz.js?v=4', 'words.js?v=5', 'art.js?v=2', 'keys.js?v=2', 'sheet.js?v=2',
  'leaflet/leaflet.js?v=2', 'map.js?v=3', 'pro.js?v=4', 'app.js?v=5', 'data/dz-geo.js?v=3', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', '../icon.svg', '/solutions/business/shared/gate.css?v=5', '/solutions/business/shared/gate.js?v=5'];
// the two Readex Pro files (served for the whole site from /fonts/, named by their content): kept for offline use; a font that
// cannot be fetched never stops the install, the app then draws in the phone's own font
const FONTS = ['/fonts/readex-pro-latin-7074eeb9.woff2', '/fonts/readex-pro-arabic-b5815b71.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL).then(() => c.addAll(FONTS).catch(() => {}))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('tanbih-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
const save = (req, r) => { if (r && r.ok && r.type === 'basic') { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return r; };
self.addEventListener('fetch', (e) => {
  const req = e.request; const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.endsWith('.ics')) return;
  if (req.mode === 'navigate') { e.respondWith(fetch(req, { cache: 'no-cache' }).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put('./', c)); } return r; }).catch(() => caches.match('./'))); return; }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => save(req, r))));
});
