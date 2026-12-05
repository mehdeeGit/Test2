/* Jadwali service worker: the whole app works offline after the first visit.
   Versioned files (?v=) and icons come from the phone's copy first; the page opens from the copy at once and
   refreshes in the background. Nothing about the child is ever sent anywhere: this only caches the app's own files. */
const CACHE = 'jadwali-1';
const SHELL = ['./', 'app.css?v=1', 'pics.js?v=1', 'app.js?v=1', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', '../icon.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('jadwali-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
const save = (req, r) => { if (r && r.ok && r.type === 'basic') { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return r; };
self.addEventListener('fetch', (e) => {
  const req = e.request; const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    const net = fetch(req, { cache: 'no-cache' }).then((r) => save(new Request('./'), r));
    e.respondWith(caches.match('./').then((hit) => { if (hit) { e.waitUntil(net.catch(() => {})); return hit; } return net; }));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => save(req, r))));
});
