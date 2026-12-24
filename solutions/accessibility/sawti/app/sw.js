/* Sawti service worker: the whole app works offline after the first visit (the same pattern as Jadwali).
   Versioned files (?v=) and icons come from the phone's copy first; the page opens from the copy at once and
   refreshes in the background. Nothing the family records or types is ever sent anywhere: this only caches the app's own files. */
const CACHE = 'sawti-12';
const SHELL = ['./', 'boot.js?v=1', 'app.css?v=4', 'pics.js?v=1', 'words.js?v=1', 'app.js?v=6', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', '../icon.svg', '/solutions/business/shared/gate.css?v=5', '/solutions/business/shared/gate.js?v=5'];
// the two Readex Pro files (served for the whole site from /fonts/, named by their content): kept for offline use; a font that
// cannot be fetched never stops the install, the app then draws in the phone's own font
const FONTS = ['/fonts/readex-pro-latin-7074eeb9.woff2', '/fonts/readex-pro-arabic-b5815b71.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL).then(() => c.addAll(FONTS).catch(() => {}))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('sawti-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
async function keep(r) {
  if (!r || !r.ok || r.type !== 'basic') return;
  const html = await r.text(), c = await caches.open(CACHE);
  const need = [...html.matchAll(/(?:src|href)="([^"]*\?v=[^"]*)"/g)].map((m) => new URL(m[1], r.url).href);
  await Promise.all(need.map((u) => c.match(u).then((hit) => hit || fetch(u, { cache: 'no-cache' }).then((x) => { if (!x.ok) throw new Error(u); return c.put(u, x); }))));
  await c.put('./', new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } }));
  for (const k of await c.keys()) if (/\?v=/.test(k.url) && !need.includes(k.url)) await c.delete(k); // old versions
}
const save = (req, r) => { if (r && r.ok && r.type === 'basic') { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return r; };
self.addEventListener('fetch', (e) => {
  const req = e.request; const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    // The page opens from the phone's copy at once. A newer page from the network is kept only once every
    // versioned file it needs (?v=) is stored too, so the app never ends up with a page whose files are missing offline.
    const net = fetch(req, { cache: 'no-cache' });
    e.waitUntil(net.then((r) => keep(r.clone())).catch(() => {}));
    e.respondWith(caches.match('./').then((hit) => hit || net));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => save(req, r))));
});
