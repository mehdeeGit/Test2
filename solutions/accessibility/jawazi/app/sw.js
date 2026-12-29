/* Jawazi service worker: the app and the reader page (v/) work offline after the first visit.
   It only keeps the app's own files. Passports never pass through here: they live in this browser's storage,
   and a QR link carries the passport after the #, which is never part of a request. */
const CACHE = 'jawazi-11';
const QR = '/solutions/business/shared/qr.js?v=2';
const SHELL = ['./', 'v/', 'boot.js?v=1', 'app.css?v=3', 'lz.js?v=1', 'jz.js?v=3', 'app.js?v=4', 'v/view.js?v=2', QR, 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', '../icon.svg', '/solutions/business/shared/gate.css?v=5', '/solutions/business/shared/gate.js?v=5'];
// the two Readex Pro files (served for the whole site from /fonts/, named by their content): kept for offline use; a font that
// cannot be fetched never stops the install, the app then draws in the phone's own font
const FONTS = ['/fonts/readex-pro-latin-7074eeb9.woff2', '/fonts/readex-pro-arabic-b5815b71.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL).then(() => c.addAll(FONTS).catch(() => {}))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('jawazi-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
// a page is stored only once every versioned file (?v=) it needs is stored too, so it never opens offline with files missing
async function keep(r, key) {
  if (!r || !r.ok || r.type !== 'basic') return;
  const html = await r.text(), c = await caches.open(CACHE);
  const need = [...html.matchAll(/(?:src|href)="([^"]*\?v=[^"]*)"/g)].map((m) => new URL(m[1], r.url).href);
  await Promise.all(need.map((u) => c.match(u).then((hit) => hit || fetch(u, { cache: 'no-cache' }).then((x) => { if (!x.ok) throw new Error(u); return c.put(u, x); }))));
  await c.put(key, new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } }));
}
const save = (req, r) => { if (r && r.ok && r.type === 'basic') { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return r; };
self.addEventListener('fetch', (e) => {
  const req = e.request; const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    const key = new URL(/\/v\/(index\.html)?$/.test(u.pathname) ? 'v/' : './', location.href).href;
    const net = fetch(req, { cache: 'no-cache' });
    e.waitUntil(net.then((r) => keep(r.clone(), key)).catch(() => {}));
    e.respondWith(caches.match(key).then((hit) => hit || net));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => save(req, r))));
});
