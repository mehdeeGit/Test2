// Display check for every app under solutions/ (run by .github/workflows/display.yml, or by hand: node tools/check-display.mjs).
// It serves this folder with a small static server (no network), opens each app's first screen in Chromium at 320 and 360 px,
// in English and Arabic (and French where the app has it), and fails on:
//   - sideways scroll (the page is wider than the screen)
//   - JavaScript errors on the page
//   - a word broken in the middle on key text (titles, buttons, tabs, nav labels, amounts)
//   - a button smaller than 48 x 48 px
// Every request to another site is blocked, so the check never depends on the network and never sends anything anywhere.
// Known exemptions are listed in ALLOW below, each with the reason.
// Options: --app <folder part> (only apps whose path contains it), --shots <dir> (screenshot every failing screen), --verbose.
// Playwright comes from npm (npm i --no-save playwright-core). CHROME_PATH=/usr/bin/google-chrome uses an installed Chrome.
import { createServer } from 'node:http';
import { createReadStream, existsSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { join, extname, resolve, sep } from 'node:path';
import { createRequire } from 'node:module';

const ROOT = resolve(new URL('..', import.meta.url).pathname);
const require = createRequire(import.meta.url);
let pw;
for (const m of ['playwright-core', 'playwright']) { try { pw = require(m); break; } catch { /* try the next */ } }
if (!pw) { console.error('Playwright is missing: npm i --no-save playwright-core'); process.exit(2); }

const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const ONLY = opt('--app'), SHOTS = opt('--shots'), VERBOSE = args.includes('--verbose'), SELFTEST = args.includes('--selftest');
const WIDTHS = args.includes('--selftest') ? [320] : [320, 360];

// Exemptions: [app folder part, check, CSS selector the element matches, reason]. Keep each one explained.
const ALLOW = [
  // Inline links inside a sentence are sized by the text around them (WCAG 2.5.8 inline exception); they are not buttons.
  ['', 'tap', 'p a, li a, .note a, small a', 'inline link in a sentence'],
  // Tanbih: the month calendar shows 7 day cells per row; at 320 px each cell is narrower than 48 px by design. The whole
  // day row and the list under it are the main way in; the cells are a quick jump.
  ['business/tanbih', 'tap', '.cal button, .cal [role=button], .cal-day, [class*=cal] button', 'calendar day cell (7 per row)'],
  // Map markers are drawn on the map at their place and sized by the map; the list beside the map is the accessible route.
  ['', 'tap', '.leaflet-marker-icon, .marker, [class*=marker], .map button', 'map marker'],
  // Wirdna: the 5-column count tiles are a grid of quick counters; the large main counter above them is the 48 px route.
  ['faith/wirdna', 'tap', '.tiles button, .tile, [class*=tile] button', 'Wirdna 5-column tiles'],
];
const allowed = (app, check, el) => ALLOW.filter(([a, c]) => (!a || app.includes(a)) && c === check).map(([, , sel]) => sel);

// ---- find the apps: every folder called "app" with an index.html under solutions/ (not app/ sub pages)
function findApps(dir, out = []) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (!statSync(p).isDirectory() || n.startsWith('.') || n === 'node_modules') continue;
    if (n === 'app' && existsSync(join(p, 'index.html'))) { out.push('/' + p.slice(ROOT.length + 1).split(sep).join('/') + '/'); continue; }
    findApps(p, out);
  }
  return out;
}
let apps = findApps(join(ROOT, 'solutions')).sort();
if (ONLY) apps = apps.filter((a) => a.includes(ONLY));
// --selftest: a made-up page with one of each problem; the check must find all four (proves the check still bites)
const FIXTURE = '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><body style="margin:0;font:16px sans-serif">'
  + '<div style="width:500px;height:10px"></div><h1 style="width:60px;overflow-wrap:anywhere">Unbreakable</h1>'
  + '<button style="width:30px;height:30px">x</button><script>setTimeout(function(){ null.boom(); })</script></body></html>';
if (SELFTEST) apps = ['/__selftest/app/'];

// ---- static server for this folder
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.avif': 'image/avif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const server = createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/__selftest/app/') { res.writeHead(200, { 'content-type': 'text/html' }); res.end(FIXTURE); return; }
  let f = resolve(ROOT, '.' + p);
  if (!f.startsWith(ROOT)) { res.writeHead(403).end(); return; }
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  if (!existsSync(f)) { res.writeHead(404).end('not found'); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
  createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;

// ---- what runs in the page
function inspect({ tapAllow, wordAllow }) {
  const d = document.documentElement, vw = d.clientWidth, out = { sw: d.scrollWidth, vw, lang: d.lang, over: [], broken: [], small: [] };
  const visible = (el) => {
    if (el.closest('[hidden],[inert],[aria-hidden="true"]')) return false;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return false;
    const b = el.getBoundingClientRect(); return b.width > 2 && b.height > 2;
  };
  const name = (el) => (el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + [...el.classList].slice(0, 2).map((c) => '.' + c).join('')).slice(0, 50)
    + ' "' + (el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 24) + '"';
  const matches = (el, sels) => sels.some((s) => { try { return el.matches(s) || el.closest(s); } catch { return false; } });
  // what sticks out sideways (named in the report when the page scrolls sideways)
  if (d.scrollWidth > vw) for (const el of document.body.querySelectorAll('*')) {
    const b = el.getBoundingClientRect(); if (!b.width || (b.right <= vw + 1 && b.left >= -1)) continue;
    let clipped = false; for (let x = el.parentElement; x && x !== document.body; x = x.parentElement) if (/(hidden|auto|scroll|clip)/.test(getComputedStyle(x).overflowX)) { clipped = true; break; }
    if (!clipped && visible(el)) out.over.push(name(el) + ' [' + Math.round(b.left) + '..' + Math.round(b.right) + ']');
    if (out.over.length >= 3) break;
  }
  // words broken in the middle: a word (split at spaces, hyphens and slashes, where a break is fine) drawn on two lines
  const KEY = 'h1, h2, h3, button, [role=button], [role=tab], nav a, nav button, label, th, [class*=stat] , [class*=amount], [class*=total], [class*=title], [class*=label]';
  const seen = new Set();
  for (const el of document.querySelectorAll(KEY)) {
    if (!visible(el) || matches(el, wordAllow)) continue;
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let t = w.nextNode(); t; t = w.nextNode()) {
      if (seen.has(t) || !t.parentElement || !visible(t.parentElement)) continue; seen.add(t);
      const s = t.data; const re = /[^\s\-\u2010\u2011\u2013\u2014\/\u00ad\u200b]+/g; let m;
      while ((m = re.exec(s))) {
        if ([...m[0]].length < 2) continue;
        const r = document.createRange(); r.setStart(t, m.index); r.setEnd(t, m.index + m[0].length);
        const rects = [...r.getClientRects()].filter((x) => x.width > 0.5);
        const tops = new Set(rects.map((x) => Math.round(x.top / 4)));
        if (tops.size > 1) { out.broken.push(name(el) + ' word "' + m[0].slice(0, 20) + '"'); break; }
      }
      if (out.broken.length >= 6) break;
    }
  }
  // buttons under 48 x 48 px
  for (const el of document.querySelectorAll('button, [role=button], [role=tab], input[type=button], input[type=submit], input[type=reset], summary')) {
    if (!visible(el) || el.disabled || matches(el, tapAllow)) continue;
    const b = el.getBoundingClientRect();
    if (b.width < 47.5 || b.height < 47.5) out.small.push(name(el) + ' ' + Math.round(b.width) + 'x' + Math.round(b.height));
  }
  return out;
}

const launch = { headless: true, args: ['--no-sandbox'] };
if (process.env.CHROME_PATH) launch.executablePath = process.env.CHROME_PATH;
const browser = await pw.chromium.launch(launch);
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const t0 = Date.now(); let fails = 0, screens = 0; const seen = new Set();

async function check(app, lang, width) {
  const ctx = await browser.newContext({ viewport: { width, height: 740 }, locale: { ar: 'ar-QA', fr: 'fr-FR', en: 'en-GB' }[lang], serviceWorkers: 'block', reducedMotion: 'reduce' });
  // A signed-in test account (a made-up token, checked by gate.js only against the network, which is blocked here) and the language.
  await ctx.addInitScript((lang) => {
    try {
      if (sessionStorage.getItem('__ci')) return; sessionStorage.setItem('__ci', '1');
      localStorage.setItem('alx_token', '11111111-1111-4111-8111-111111111111'); localStorage.setItem('alx_gate_at', String(Date.now())); localStorage.setItem('alx_name', 'CI');
      for (const k of ['auress.lang', 'omnisports.lang']) localStorage.setItem(k, JSON.stringify(lang));
      for (const k of ['lang', 'al_lang', 'biz.lang']) localStorage.setItem(k, lang);
    } catch { /* storage off */ }
  }, lang);
  await ctx.route('**/*', (r) => { const u = r.request().url(); return u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort(); });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0].slice(0, 160)));
  try { await page.goto(BASE + app + '?lang=' + lang, { waitUntil: 'load', timeout: 20000 }); await page.waitForTimeout(600); }
  catch (e) { errors.push('load: ' + e.message.split('\n')[0].slice(0, 120)); }
  const name = app.replace(/^\/solutions\//, '').replace(/\/app\/$/, '');
  let r;
  try { r = await page.evaluate(inspect, { tapAllow: allowed(app, 'tap'), wordAllow: allowed(app, 'word') }); }
  catch (e) { errors.push('inspect: ' + e.message.split('\n')[0]); r = { sw: 0, vw: width, over: [], broken: [], small: [], lang: '' }; }
  await ctx.close().catch(() => {});
  return { name, lang, width, r, errors, page };
}

for (const app of apps) {
  const langs = ['en', 'ar', 'fr'];
  for (const lang of langs) {
    for (const width of WIDTHS) {
      const ctxRes = await check(app, lang, width); const { name, r, errors } = ctxRes;
      // French only where the app has it: the page must have switched to fr
      if (lang === 'fr' && !/^fr/.test(r.lang || '')) { if (VERBOSE) console.log(`skip    ${name} fr (no French)`); break; }
      screens++;
      const problems = [];
      if (r.sw > r.vw) problems.push(`sideways scroll ${r.sw}>${r.vw}` + (r.over.length ? ' (' + r.over.join('; ') + ')' : ''));
      for (const e of [...new Set(errors)]) problems.push('JS error: ' + e);
      if (r.broken.length) problems.push('word broken mid-word: ' + r.broken.join('; '));
      if (r.small.length) problems.push('button under 48px: ' + r.small.slice(0, 6).join('; ') + (r.small.length > 6 ? ` (+${r.small.length - 6} more)` : ''));
      for (const k of problems) seen.add(k.split(/[ :]/)[0]);
      if (problems.length) {
        fails++;
        console.log(`FAIL ${name} ${lang} ${width}px\n  - ` + problems.join('\n  - '));
        if (SHOTS) {
          const ctx = await browser.newContext({ viewport: { width, height: 740 }, serviceWorkers: 'block' });
          await ctx.addInitScript((lang) => { try { localStorage.setItem('alx_token', '11111111-1111-4111-8111-111111111111'); localStorage.setItem('alx_gate_at', String(Date.now())); } catch {} }, lang);
          await ctx.route('**/*', (q) => (q.request().url().startsWith(BASE) || q.request().url().startsWith('data:') ? q.continue() : q.abort()));
          const p = await ctx.newPage(); await p.goto(BASE + app + '?lang=' + lang).catch(() => {}); await p.waitForTimeout(500);
          await p.screenshot({ path: join(SHOTS, `${name.replace(/\//g, '-')}-${lang}-${width}.png`) }).catch(() => {}); await ctx.close();
        }
      } else if (VERBOSE) console.log(`ok   ${name} ${lang} ${width}px`);
    }
  }
}
await browser.close(); server.close();
if (SELFTEST) {
  const ok = fails === 2 && seen.size === 4; // en and ar screens at 320 (no French), each with all four problems
  console.log(ok ? 'selftest ok: all four problems found' : 'selftest FAILED: expected 4 kinds of problem, found ' + [...seen].join(', '));
  process.exit(ok ? 0 : 1);
}
console.log(`\n${apps.length} apps, ${screens} screens, ${fails} failing, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
process.exit(fails ? 1 : 0);
