// Display check for every app under solutions/ (run by .github/workflows/display.yml, or by hand: node tools/check-display.mjs).
// It serves this folder with a small static server (no network), opens each app's first screen in Chromium at 320 and 360 px,
// in English and Arabic (and French where the app has it), and fails on:
//   - sideways scroll (the page is wider than the screen)
//   - JavaScript errors on the page
//   - a word broken in the middle on key text (titles, buttons, tabs, nav labels, amounts)
//   - a button (or a link styled as a button, a.btn) smaller than 48 x 48 px
// Business apps (pages on shared/biz.css) also get a stress pass on the same screen: a long business name, the amount
// "QAR 4,944,000.50" in every stat card, and a six-tab nav. It fails when the name takes more than 2 lines, a header control
// leaves the screen or drops under 48 px, an amount is cut, or a nav label is broken mid-word, cut or under 48 px.
// The public pages a business shares (/b/ Mawid booking, /s/ Souq Link shop) are checked too, on a made-up business served
// from tools/display-fixtures/ (the live demo businesses' data), then stressed: a long business name, tagline and address,
// long service and item names, the price "QAR 4,944,000.50", a staff member with a long name, and the WhatsApp, Instagram
// and map links shown. It fails on sideways scroll, a word broken mid-word, a button under 48 px or a price that is cut.
// Every request to another site is blocked, so the check never depends on the network and never sends anything anywhere.
// Known exemptions are listed in ALLOW below, each scoped to one app and with the reason; a full run fails on an exemption
// that no longer matches anything, so the list cannot grow stale.
// Options: --app <folder part> (only apps whose path contains it), --shots <dir> (screenshot every failing screen, in the same language, locale and state as the check;
// add --all-shots to also keep every stress screen), --verbose.
// Playwright comes from npm (npm i --no-save playwright-core). CHROME_PATH=/usr/bin/google-chrome uses an installed Chrome.
import { createServer } from 'node:http';
import { createReadStream, existsSync, readdirSync, statSync, mkdirSync, readFileSync } from 'node:fs';
import { join, extname, resolve, sep } from 'node:path';
import { createRequire } from 'node:module';

const ROOT = resolve(new URL('..', import.meta.url).pathname);
const require = createRequire(import.meta.url);
let pw;
for (const m of ['playwright-core', 'playwright']) { try { pw = require(m); break; } catch { /* try the next */ } }
if (!pw) { console.error('Playwright is missing: npm i --no-save playwright-core'); process.exit(2); }

const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const ONLY = opt('--app'), SHOTS = opt('--shots'), ALLSHOTS = args.includes('--all-shots'), VERBOSE = args.includes('--verbose'), SELFTEST = args.includes('--selftest');
const WIDTHS = args.includes('--selftest') ? [320] : [320, 360];

// Exemptions: [app folder part, check, CSS selector the element matches, reason]. Scope each to its app and keep it explained.
const ALLOW = [
  // Qissati: the link inside a sentence of its help text is sized by the words around it (WCAG 2.5.8 inline exception); it is not a button.
  ['accessibility/qissati', 'tap', 'p a, li a, .note a, small a', 'inline link in a sentence'],
];
const hits = ALLOW.map(() => 0);
const allowed = (app, check) => ALLOW.map((x, i) => [i, x]).filter(([, [a, c]]) => app.includes(a) && c === check).map(([i, x]) => [i, x[2]]);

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
  + '<link rel="stylesheet" href="/solutions/business/shared/biz.css"><div class="stat" style="width:60px"><b style="white-space:nowrap;overflow:hidden;font-size:16px;display:block">1</b></div>'
  + '<button style="width:30px;height:30px">x</button><a class="btn" href="#" style="display:inline-block;width:30px;height:30px">y</a><script>setTimeout(function(){ null.boom(); })</script></body></html>';
if (SELFTEST) apps = ['/__selftest/app/'];

// ---- the public business pages: [path prefix, page file, fixture] (served at /b/<slug> and /s/<slug>, data from /api/biz/p/<slug>)
const PUB = [['/b/', 'solutions/business/mawid/b/index.html', 'mawid', 'b'], ['/s/', 'solutions/business/souq-link/s/index.html', 'souq', 's']];
const FIX = Object.fromEntries(PUB.map(([, , k]) => [k, JSON.parse(readFileSync(join(ROOT, 'tools/display-fixtures', k + '.json'), 'utf8'))]));
const BIG = 494400050; // fils: QAR 4,944,000.50
const PUBSTRESS = {
  en: { name: 'Al Mansoori Premium Car Detailing and Ceramic Coating Centre', tag: 'Hand washing, interior deep cleaning, paint protection film and ceramic coating for every kind of car', svc: 'Full interior and exterior detailing with ceramic coating protection', who: 'Abdulrahman Al-Kuwari', city: 'Al Wakrah, Barwa Village, Building 12' },
  ar: { name: 'مركز المنصوري المتميز لتلميع السيارات والطلاء الخزفي', tag: 'غسيل يدوي وتنظيف داخلي عميق وأفلام حماية الطلاء والطلاء الخزفي لكل أنواع السيارات', svc: 'تلميع داخلي وخارجي كامل مع حماية الطلاء الخزفي', who: 'عبدالرحمن الكواري', city: 'الوكرة، قرية بروة، مبنى 12' },
  fr: { name: 'Centre Premium de Lavage Automobile et Revêtement Céramique', tag: 'Lavage à la main, nettoyage intérieur en profondeur, film de protection et revêtement céramique pour toutes les voitures', svc: 'Nettoyage intérieur et extérieur complet avec protection céramique', who: 'Abdulrahman Al-Kuwari', city: 'Al Wakrah, Barwa Village, Bâtiment 12' },
};
// slugs: ci-b and ci-s (the demo businesses), ci-b-stress-en … ci-s-stress-fr (the stressed ones, one per language)
function fixture(slug) {
  const m = /^ci-([bs])(?:-stress-(en|ar|fr))?$/.exec(slug); if (!m) return null;
  const kind = m[1] === 'b' ? 'mawid' : 'souq', base = structuredClone(FIX[kind]); base.slug = slug;
  if (!m[2]) return base;
  const w = PUBSTRESS[m[2]];
  Object.assign(base, { name: w.name, tagline: w.tag, city: w.city, address: w.city, lang: m[2], demo: false, phone: '97400000000', instagram: 'auresslabs', maps: 'https://maps.example/x' });
  if (kind === 'mawid') { base.services = base.services.map((x, i) => ({ ...x, name: i ? x.name : w.svc, price: i ? x.price : BIG, desc: i ? x.desc : w.tag })); base.staff = [{ ...base.staff[0], name: w.who }, ...base.staff.slice(1)]; }
  else { base.items = base.items.map((x, i) => ({ ...x, name: i ? x.name : w.svc, price: i ? x.price : BIG, desc: i ? x.desc : w.tag })); base.cats = base.cats.map((c, i) => (i ? c : c + ' · ' + w.svc.split(' ').slice(0, 3).join(' '))); base.items[0].cat = base.cats[0]; }
  return base;
}
const pubOf = (p) => PUB.find(([pre]) => p.startsWith(pre) && /^\/[bs]\/[a-z0-9-]+\/?$/.test(p));
if (!SELFTEST) apps.push(...PUB.filter(([pre, f]) => !ONLY || f.includes(ONLY) || pre.includes(ONLY)).map(([pre, , , k]) => pre + 'ci-' + k));

// ---- static server for this folder
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.avif': 'image/avif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const server = createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/__selftest/app/') { res.writeHead(200, { 'content-type': 'text/html' }); res.end(FIXTURE); return; }
  const api = /^\/api\/biz\/p\/([a-z0-9-]+)$/.exec(p);
  if (api) { const d = fixture(api[1]); res.writeHead(d ? 200 : 404, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(d || { error: 'slug' })); return; }
  if (p.startsWith('/api/')) { res.writeHead(404, { 'content-type': 'application/json' }).end('{"error":"not_found"}'); return; }
  const pubPage = pubOf(p); if (pubPage) { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); createReadStream(join(ROOT, pubPage[1])).pipe(res); return; }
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
  const d = document.documentElement, vw = d.clientWidth, out = { sw: d.scrollWidth, vw, lang: d.lang, over: [], broken: [], small: [], used: [] };
  const visible = (el) => {
    if (el.closest('[hidden],[inert],[aria-hidden="true"]')) return false;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return false;
    const b = el.getBoundingClientRect(); return b.width > 2 && b.height > 2;
  };
  const name = (el) => (el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + [...el.classList].slice(0, 2).map((c) => '.' + c).join('')).slice(0, 50)
    + ' "' + (el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 24) + '"';
  const matches = (el, sels) => { for (const [i, s] of sels) { try { if (el.matches(s) || el.closest(s)) { out.used.push(i); return true; } } catch { /* bad selector */ } } return false; };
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
  // buttons (and links styled as buttons) under 48 x 48 px
  for (const el of document.querySelectorAll('button, [role=button], [role=tab], input[type=button], input[type=submit], input[type=reset], summary, a.btn')) {
    if (!visible(el) || el.disabled || matches(el, tapAllow)) continue;
    const b = el.getBoundingClientRect();
    if (b.width < 47.5 || b.height < 47.5) out.small.push(name(el) + ' ' + Math.round(b.width) + 'x' + Math.round(b.height));
  }
  return out;
}

// ---- the stress pass (business apps on shared/biz.css): run in the page after inspect, on the same screen
const STRESS = {
  name: { en: 'Al Mansoori Premium Car Detailing and Ceramic Coating Centre', ar: 'مركز المنصوري المتميز لتلميع السيارات والطلاء الخزفي', fr: 'Centre Premium de Lavage Automobile et Revêtement Céramique' },
  tabs: { en: ['Home', 'Requests', 'Customers', 'Invoices', 'Settings', 'Statistics'], ar: ['الرئيسية', 'الطلبات', 'العملاء', 'الفواتير', 'الإعدادات', 'الإحصائيات'], fr: ['Accueil', 'Demandes', 'Clientèle', 'Factures', 'Paramètres', 'Statistiques'] },
  amount: 'QAR 4,944,000.50',
};
function stress({ name, tabs, amount }) {
  if (!document.querySelector('link[href*="shared/biz.css"]')) return null;
  const d = document.documentElement, out = [];
  const bn = document.querySelector('.top .brand b'); if (bn) bn.textContent = name;
  if (!document.querySelector('.stat')) { const g = document.createElement('div'); g.className = 'grid g2'; g.innerHTML = '<div class="stat"><b></b><span>a</span></div><div class="stat"><b></b><span>b</span></div>'; (document.querySelector('main') || document.body).prepend(g); }
  document.querySelectorAll('.stat b').forEach((x) => { x.textContent = amount; });
  document.querySelectorAll('nav.nav').forEach((n) => n.remove());
  const nav = document.createElement('nav'); nav.className = 'nav';
  nav.innerHTML = tabs.map((l) => '<button type="button"><svg width="22" height="22" aria-hidden="true"></svg><span>' + l + '</span></button>').join('');
  document.body.append(nav);
  return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => {
    const vw = d.clientWidth;
    if (d.scrollWidth > vw) out.push('sideways scroll ' + d.scrollWidth + '>' + vw);
    if (bn) {
      const lines = Math.round(bn.getBoundingClientRect().height / parseFloat(getComputedStyle(bn).lineHeight));
      if (lines > 2) out.push('long name on ' + lines + ' lines');
      for (const c of bn.closest('.top').querySelectorAll('button, select, a.btn')) {
        const r = c.getBoundingClientRect(); if (!r.width) continue;
        if (r.right > vw + 1 || r.left < -1) out.push('header control off screen: ' + c.tagName.toLowerCase() + '.' + c.className);
        else if (r.width < 47.5 || r.height < 47.5) out.push('header control ' + Math.round(r.width) + 'x' + Math.round(r.height));
      }
    }
    document.querySelectorAll('.stat b').forEach((x) => { if (x.getBoundingClientRect().width && x.scrollWidth > x.clientWidth + 1) out.push('amount cut ' + x.scrollWidth + '>' + x.clientWidth); });
    for (const b of nav.querySelectorAll('button')) {
      const r = b.getBoundingClientRect(), s = b.querySelector('span'), t = s.firstChild.data;
      if (r.width < 47.5 || r.height < 47.5) out.push('tab "' + t + '" ' + Math.round(r.width) + 'x' + Math.round(r.height));
      const rg = document.createRange(); rg.selectNodeContents(s.firstChild);
      if (new Set([...rg.getClientRects()].filter((x) => x.width > 0.5).map((x) => Math.round(x.top / 4))).size > 1) out.push('tab "' + t + '" broken mid-word');
      if (s.scrollWidth > s.clientWidth + 1 || s.scrollHeight > s.clientHeight + 1) out.push('tab "' + t + '" cut');
    }
    done([...new Set(out)]);
  })));
}

// the public pages' stress check: what inspect() does, plus every price shown whole
function pubStress({ amount }) {
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    if (el.children.length || !el.textContent.includes(amount.replace('QAR ', ''))) continue;
    for (let x = el; x && x !== document.body; x = x.parentElement) { if (x.scrollWidth > x.clientWidth + 1 && /(hidden|clip|ellipsis)/.test(getComputedStyle(x).overflowX + getComputedStyle(x).textOverflow)) { out.push('price cut in ' + x.tagName.toLowerCase() + '.' + x.className); break; } }
  }
  return out;
}

const launch = { headless: true, args: ['--no-sandbox'] };
if (process.env.CHROME_PATH) launch.executablePath = process.env.CHROME_PATH;
const browser = await pw.chromium.launch(launch);
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const t0 = Date.now(); let fails = 0, screens = 0, stressed = 0; const seen = new Set();

const LOCALE = { ar: 'ar-QA', fr: 'fr-FR', en: 'en-GB' };
const shot = async (page, file) => { if (SHOTS) await page.screenshot({ path: join(SHOTS, file) }).catch(() => {}); };
async function check(app, lang, width) {
  const ctx = await browser.newContext({ viewport: { width, height: 740 }, locale: LOCALE[lang], serviceWorkers: 'block', reducedMotion: 'reduce' });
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
  const name = pubOf(app) ? 'public ' + app.slice(0, 3) : app.replace(/^\/solutions\//, '').replace(/\/app\/$/, ''), file = `${name.replace(/\//g, '-')}-${lang}-${width}`;
  let r;
  try { r = await page.evaluate(inspect, { tapAllow: allowed(app, 'tap'), wordAllow: allowed(app, 'word') }); }
  catch (e) { errors.push('inspect: ' + e.message.split('\n')[0]); r = { sw: 0, vw: width, over: [], broken: [], small: [], used: [], lang: '' }; }
  const problems = [];
  // French only where the app has it: the page must have switched to fr
  const skip = lang === 'fr' && !/^fr/.test(r.lang || '');
  if (!skip) {
    for (const i of new Set(r.used)) hits[i]++;
    if (r.sw > r.vw) problems.push(`sideways scroll ${r.sw}>${r.vw}` + (r.over.length ? ' (' + r.over.join('; ') + ')' : ''));
    for (const e of [...new Set(errors)]) problems.push('JS error: ' + e);
    if (r.broken.length) problems.push('word broken mid-word: ' + r.broken.join('; '));
    if (r.small.length) problems.push('button under 48px: ' + r.small.slice(0, 6).join('; ') + (r.small.length > 6 ? ` (+${r.small.length - 6} more)` : ''));
    if (problems.length) await shot(page, file + '.png');
    let st = null;
    if (pubOf(app)) {
      // the same page for a business with long names and a big price, in the same language
      const errs2 = [];
      page.removeAllListeners('pageerror'); page.on('pageerror', (e) => errs2.push(String(e.message).split('\n')[0].slice(0, 160)));
      try {
        await page.goto(BASE + app + '-stress-' + lang + '?lang=' + lang, { waitUntil: 'load', timeout: 20000 }); await page.waitForTimeout(600);
        // open the first service or item, so the choices under it (staff, days, times, options) are drawn too
        await page.evaluate(() => { const b = document.querySelector('[data-svc], [data-item], [data-add], .svc button, .item button'); if (b) b.click(); }).catch(() => {});
        await page.waitForTimeout(300);
        const r2 = await page.evaluate(inspect, { tapAllow: allowed(app, 'tap'), wordAllow: allowed(app, 'word') });
        st = [...(await page.evaluate(pubStress, { amount: STRESS.amount }))];
        if (r2.sw > r2.vw) st.push(`sideways scroll ${r2.sw}>${r2.vw}` + (r2.over.length ? ' (' + r2.over.join('; ') + ')' : ''));
        if (r2.broken.length) st.push('word broken mid-word: ' + r2.broken.join('; '));
        if (r2.small.length) st.push('button under 48px: ' + r2.small.slice(0, 6).join('; '));
        if (!(await page.evaluate((n) => document.body.innerText.includes(n), PUBSTRESS[lang].name))) st.push('the stressed business did not load');
        for (const i of new Set(r2.used)) hits[i]++;
      } catch (e) { st = ['stress: ' + e.message.split('\n')[0]]; }
      for (const e of new Set(errs2)) st.push('JS error: ' + e);
    } else try { st = await page.evaluate(stress, { name: STRESS.name[lang], tabs: STRESS.tabs[lang], amount: STRESS.amount }); } catch (e) { st = ['stress: ' + e.message.split('\n')[0]]; }
    if (st) { stressed++; if (ALLSHOTS && !st.length) await shot(page, file + '-stress.png'); if (st.length) { problems.push('stress: ' + st.slice(0, 6).join('; ') + (st.length > 6 ? ` (+${st.length - 6} more)` : '')); await shot(page, file + '-stress.png'); } }
  }
  await ctx.close().catch(() => {});
  return { name, skip, problems };
}

for (const app of apps) {
  for (const lang of ['en', 'ar', 'fr']) {
    for (const width of WIDTHS) {
      const { name, skip, problems } = await check(app, lang, width);
      if (skip) { if (VERBOSE) console.log(`skip    ${name} fr (no French)`); break; }
      screens++;
      for (const k of problems) seen.add(k.split(/[ :]/)[0]); if (problems.some((k) => / a\.btn /.test(k))) seen.add('a.btn');
      if (problems.length) { fails++; console.log(`FAIL ${name} ${lang} ${width}px\n  - ` + problems.join('\n  - ')); }
      else if (VERBOSE) console.log(`ok   ${name} ${lang} ${width}px`);
    }
  }
}
// a full run: every exemption must still be needed
const stale = !ONLY && !SELFTEST ? ALLOW.filter((_, i) => !hits[i]) : [];
for (const [a, c, sel, why] of stale) console.log(`FAIL unused exemption (remove it from ALLOW): ${a} ${c} "${sel}" (${why})`);
await browser.close(); server.close();
if (SELFTEST) {
  const ok = fails === 2 && seen.size === 6; // en and ar screens at 320 (no French), each with all five kinds of problem, and the small a.btn among the buttons
  console.log(ok ? 'selftest ok: all five problems found' : 'selftest FAILED: expected 5 kinds of problem and a.btn, found ' + [...seen].join(', '));
  process.exit(ok ? 0 : 1);
}
console.log(`\n${apps.length} apps, ${screens} screens (${stressed} with the stress pass), ${fails} failing${stale.length ? ', ' + stale.length + ' unused exemptions' : ''}, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
process.exit(fails || stale.length ? 1 : 0);
