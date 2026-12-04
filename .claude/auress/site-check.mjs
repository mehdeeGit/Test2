// auresslabs.com health check. Read-only. Usage: node site-check.mjs [maxPages]
import tls from 'node:tls';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ORIGIN = 'https://auresslabs.com', MAX = +process.argv[2] || 200;
const problems = [], notes = [];
const bad = (m) => problems.push(m), note = (m) => notes.push(m);
const seen = new Map(), queue = [['/', 'start']], assets = new Map();
const norm = (href, base) => { try { const u = new URL(href, ORIGIN + base); if (u.host !== 'auresslabs.com' && u.host !== 'www.auresslabs.com') return null; return u.pathname + u.search; } catch { return null; } };
async function get(p) { const t = Date.now(); try { const r = await fetch(ORIGIN + p, { redirect: 'follow', headers: { 'user-agent': 'auresslabs-site-check' } }); const ct = r.headers.get('content-type') || ''; const body = ct.includes('html') ? await r.text() : (await r.arrayBuffer(), ''); return { s: r.status, ct, body, ms: Date.now() - t, url: r.url }; } catch (e) { return { s: 0, err: e.message, ms: Date.now() - t }; } }
// 1. crawl pages and their assets
while (queue.length && seen.size < MAX) {
  const [p, from] = queue.shift(); if (seen.has(p)) continue;
  const r = await get(p); seen.set(p, r.s);
  if (r.s !== 200) { bad(`Page ${p} → ${r.s || r.err} (linked from ${from})`); continue; }
  if (r.ms > 3000) bad(`Slow page ${p}: ${r.ms} ms`);
  if (!r.ct.includes('html')) continue;
  if (!/<title>[^<]+<\/title>/i.test(r.body)) bad(`Page ${p} has no <title>`);
  const base = new URL(r.url).pathname;
  for (const m of r.body.matchAll(/<a\b[^>]*href="([^"#]+)/gi)) { if (m[1].includes("'+")) continue; const q = norm(m[1], base); if (q && !seen.has(q) && !/\.(apk|zip|pdf)$/i.test(q)) queue.push([q, p]); }
  for (const m of r.body.matchAll(/<(?:script|img|link)\b[^>]*(?:src|href)="([^"#]+)/gi)) { if (m[1].includes("'+")) continue; const q = norm(m[1], base); if (q && /\.(js|css|png|jpe?g|webp|svg|ico|json|webmanifest)(\?|$)/i.test(q) && !assets.has(q)) assets.set(q, p); }
}
for (const [a, from] of assets) { const r = await get(a); if (r.s !== 200) bad(`Asset ${a} → ${r.s || r.err} (used on ${from})`); }
note(`Crawled ${seen.size} pages and ${assets.size} assets${queue.length ? ` (stopped at ${MAX}; ${queue.length} links left)` : ''}`);
// 2. API and app health
for (const [p, code, want] of [['/api/biz/p/zz-health-check', 404, '"error"'], ['/solutions/omnisports/version.json', 200, 'version']]) { const r = await fetch(ORIGIN + p).catch(e => ({ status: 0, text: async () => e.message })); const t = await r.text(); if (r.status !== code || !t.includes(want)) bad(`API ${p} → ${r.status} ${t.slice(0, 80)}`); }
// 3. TLS certificate
await new Promise((res) => { const s = tls.connect(443, 'auresslabs.com', { servername: 'auresslabs.com' }, () => { const c = s.getPeerCertificate(); const days = Math.round((new Date(c.valid_to) - Date.now()) / 864e5); (days < 14 ? bad : note)(`TLS certificate valid for ${days} more days`); s.end(); res(); }); s.on('error', (e) => { bad('TLS: ' + e.message); res(); }); });
// 4. Cloudflare workers and routes (token is added by the proxy)
try {
  const cf = (u) => JSON.parse(execFileSync('curl', ['-s', '--max-time', '20', 'https://api.cloudflare.com/client/v4/' + u], { encoding: 'utf8' }));
  const z = cf('zones?name=auresslabs.com').result[0]; const A = z.account.id, Z = z.id;
  const w = cf(`accounts/${A}/workers/scripts`);
  const names = (w.result || []).map(x => x.id); for (const n of ['auress-biz', 'omnisports']) if (!names.includes(n)) bad(`Cloudflare worker missing: ${n}`);
  const r = cf(`zones/${Z}/workers/routes`); if (!w.success) bad('Cloudflare API refused: ' + JSON.stringify(w.errors).slice(0, 120));
  note(`Cloudflare: workers ${names.join(', ') || '(none listed)'}; ${(r.result || []).length} routes`);
} catch (e) { note('Cloudflare API not reachable: ' + e.message); }
// 5. Browser: JS errors on main pages, phone and desktop
try { const { chromium } = require('playwright'); const b = await chromium.launch();
  const pages = ['/', '/solutions/', '/solutions/sports/', '/solutions/business/', '/solutions/business/mawid/', '/solutions/business/souq-link/', '/solutions/business/fatoora/', '/solutions/omnisports/app/', '/solutions/business/mawid/app/'];
  for (const [w, h] of [[390, 844], [1440, 900]]) for (const p of pages) {
    const pg = await b.newPage({ viewport: { width: w, height: h } }); const errs = [];
    pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_NAME_NOT_RESOLVED|net::ERR_|Failed to load resource/.test(m.text())) errs.push(m.text()); });
    const t = Date.now(); const r = await pg.goto(ORIGIN + p, { waitUntil: 'load', timeout: 30000 }).catch(e => null); const ms = Date.now() - t;
    await pg.waitForTimeout(1200);
    const sx = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth).catch(() => 0);
    if (!r || r.status() !== 200) bad(`Browser ${w}px ${p}: ${r ? r.status() : 'did not load'}`);
    if (errs.length) bad(`JS errors ${w}px ${p}: ${[...new Set(errs)].slice(0, 3).join(' | ')}`);
    if (sx > 2) bad(`Sideways scroll ${w}px ${p}: page is ${sx}px too wide`);
    if (ms > 6000) bad(`Slow in browser ${w}px ${p}: ${ms} ms`);
    await pg.close(); }
  await b.close(); } catch (e) { note('Browser checks skipped: ' + e.message); }
console.log(JSON.stringify({ ok: problems.length === 0, problems, notes }, null, 1));
