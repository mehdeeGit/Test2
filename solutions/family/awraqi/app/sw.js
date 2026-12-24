/* Awraqi service worker: the app opens without a connection after the first visit. It caches the app's own files and
   the guides data. The camera reader (about 7 MB) and the map library are cached the first time you use them.
   It never sees your safe: that lives encrypted in IndexedDB, and map pictures from OpenStreetMap are not cached here. */
const CACHE = 'awraqi-10';
const SHELL = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', '../icon.svg', '../data/rules.json?v=3', '../data/missions.json?v=3', '/solutions/business/shared/gate.css?v=5', '/solutions/business/shared/gate.js?v=5'];
// the two Readex Pro files (served for the whole site from /fonts/, named by their content): kept for offline use; a font that
// cannot be fetched never stops the install, the app then draws in the phone's own font
const FONTS = ['/fonts/readex-pro-latin-7074eeb9.woff2', '/fonts/readex-pro-arabic-b5815b71.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL).then(() => c.addAll(FONTS).catch(() => {}))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('awraqi-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
async function keep(r) {
  if (!r || !r.ok || r.type !== 'basic') return;
  const html = await r.text(), c = await caches.open(CACHE);
  const need = [...html.matchAll(/(?:src|href)="([^"]*\?v=[^"]*)"/g)].map((m) => new URL(m[1], r.url).href);
  await Promise.all(need.map((u) => c.match(u).then((hit) => hit || fetch(u, { cache: 'no-cache' }).then((x) => { if (!x.ok) throw new Error(u); return c.put(u, x); }))));
  await c.put('./', new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } }));
  for (const k of await c.keys()) if (/\?v=/.test(k.url) && !need.includes(k.url) && !/\/data\//.test(k.url)) await c.delete(k); // old versions
}
const save = (req, r) => { if (r && r.ok && r.type === 'basic') { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return r; };
self.addEventListener('fetch', (e) => {
  const req = e.request; const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  if (req.mode === 'navigate') {
    // Open from the phone's copy at once; keep a newer page only once every versioned file it needs is stored too.
    const net = fetch(req, { cache: 'no-cache' });
    e.waitUntil(net.then((r) => keep(r.clone())).catch(() => {}));
    e.respondWith(caches.match('./').then((hit) => hit || net));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => save(req, r))));
});
