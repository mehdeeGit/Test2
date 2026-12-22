/* Zakati service worker: after the first visit the app works offline (network first for the page, cache for files). It caches only the
   app's own files: code, words, rules. The price route (/api/) is never cached here; the app keeps the last prices itself. */
const CACHE = 'zakati-2';
const LANGS = ['ar', 'fr', 'es', 'id', 'ms', 'zh-Hans', 'de', 'nb', 'da', 'pl'];
const SHELL = ['./', 'app.css?v=2', '../engine.js?v=2', 'words/en.js?v=2', 'app.js?v=2', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', '../icon.svg',
  '../rules/wealth.json?v=2', '../rules/livestock.json?v=2', '../rules/harvest.json?v=2', '../rules/sources.json?v=2', '../rules/evidence.json?v=2'].concat(LANGS.map((l) => 'words/' + l + '.js?v=2'));
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('zakati-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
const save = (req, r) => { if (r && r.ok && r.type === 'basic') { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return r; };
self.addEventListener('fetch', (e) => {
  const req = e.request; const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  if (req.mode === 'navigate') { e.respondWith(fetch(req, { cache: 'no-cache' }).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put('./', c)); } return r; }).catch(() => caches.match('./'))); return; }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => save(req, r))));
});
