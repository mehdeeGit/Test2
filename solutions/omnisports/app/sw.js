/* Network-first service worker. The cache name changes every release. */
const CACHE = 'omnisports-web-110';
const SHELL = ['./', 'index.html', 'app.css?v=110', 'js/core.js?v=110', 'js/i18n.js', 'js/store.js?v=110', 'js/ui.js?v=110', 'js/screens-home.js?v=110', 'js/screens-match.js?v=110', 'js/screens-social.js?v=110', 'manifest.webmanifest', 'icons/icon.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request).then((r) => r || caches.match('index.html'))));
});
