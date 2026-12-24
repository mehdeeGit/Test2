/* Waqti service worker: the clock works offline after the first visit, and keeps working when the tablet's internet drops.
   It only keeps the app's own files. The family's plan, photos and voices never pass through here: they live in this
   browser's storage on the tablet. */
const CACHE = 'waqti-10';
const SHELL = ['./', 'boot.js?v=2', 'app.css?v=2', 'words.js?v=3', 'pt.js?v=2', 'app.js?v=4', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', '../icon.svg', '/solutions/business/shared/gate.css?v=5', '/solutions/business/shared/gate.js?v=5'];
// the two Readex Pro files (served for the whole site from /fonts/, named by their content): kept for offline use; a font that
// cannot be fetched never stops the install, the app then draws in the phone's own font
const FONTS = ['/fonts/readex-pro-latin-7074eeb9.woff2', '/fonts/readex-pro-arabic-b5815b71.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL).then(() => c.addAll(FONTS).catch(() => {}))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('waqti-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
// the page is stored only once every versioned file (?v=) it needs is stored too, so it never opens offline with files missing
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
    const key = new URL('./', location.href).href;
    const net = fetch(req, { cache: 'no-cache' });
    e.waitUntil(net.then((r) => keep(r.clone(), key)).catch(() => {}));
    e.respondWith(caches.match(key).then((hit) => hit || net));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => save(req, r))));
});
