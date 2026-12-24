/* Waslah Check app. Three ways in, one report:
   1. an address: our server fetches the page's HTML (POST /api/biz/waslah) and the checks run here, on an inert copy;
   2. pasted HTML: the same checks, nothing leaves the device;
   3. the bookmark (wb.js): axe-core and our checks run inside the page as the browser shows it, and the results come back
      here by postMessage from the window that opened us.
   Everything from a scanned page is shown with textContent only, never as HTML. Nothing is stored: no cookies, no
   localStorage. Changing the language redraws the same report. */
(function () {
  'use strict';
  const I = window.WaslahI18n, C = window.WaslahChecks;
  const LANGS = ['en', 'ar', 'fr'];
  const $ = (id) => document.getElementById(id);
  const SEV = ['critical', 'serious', 'moderate', 'minor'];
  let L = 'en', last = null;

  function pickLang() {
    const q = new URLSearchParams(location.search).get('lang');
    if (LANGS.includes(q)) return q;
    const n = (navigator.language || '').slice(0, 2);
    return LANGS.includes(n) ? n : 'en';
  }
  const t = (k, v) => { let s = (I.T[L][k] != null ? I.T[L][k] : I.T.en[k]) || ''; if (v) s = s.replace(/\{(\w+)\}/g, (m, x) => (v[x] != null ? v[x] : m)); return s; };
  const fill = (s, v) => String(s || '').replace(/\{(\w+)\}/g, (m, x) => (v && v[x] != null ? v[x] : m));
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  function applyLang(l) {
    L = l; const T = I.T[L];
    document.documentElement.lang = L; document.documentElement.dir = T.dir;
    document.title = T.title + ' · ' + T.sub;
    document.querySelectorAll('[data-t]').forEach((e) => { const v = t(e.dataset.t); if (v) e.textContent = v; });
    document.querySelectorAll('.langs button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.l === L ? 'true' : 'false'));
    $('home').href = '/solutions/accessibility/waslah/?lang=' + L;
    document.querySelectorAll('.ft a')[0].href = '/solutions/accessibility/waslah/?lang=' + L;
    $('bml').href = bookmarklet();
    const u = new URL(location.href); u.searchParams.set('lang', L); history.replaceState(null, '', u.pathname + u.search + u.hash);
    if (last) render(last, false);
  }
  function bookmarklet() {
    const src = location.origin + '/solutions/accessibility/waslah/app/wb.js?v=4&l=' + L;
    return 'javascript:(function(d){var s=d.createElement("script");s.charset="utf-8";s.referrerPolicy="no-referrer";s.src=' + JSON.stringify(src) + ';s.onerror=function(){alert(' + JSON.stringify(t('bmNote')) + ')};(d.body||d.documentElement).appendChild(s)})(document)';
  }

  // ---- status, errors ----
  function status(msg, busy) { const s = $('status'); s.textContent = msg || ''; s.classList.toggle('busy', !!busy); }
  function showErr(box, input, msg) { box.textContent = msg; box.hidden = !msg; if (input) { if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); } }
  let toastT = 0;
  function toast(msg) { const x = $('toast'); x.textContent = msg; x.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => { x.classList.remove('on'); x.textContent = ''; }, 4000); }

  // ---- 1. an address ----
  function normalise(v) {
    v = String(v || '').trim(); if (!v) return '';
    if (!/^[a-z][a-z0-9+.-]*:/i.test(v)) v = 'https://' + v.replace(/^\/+/, '');
    return v;
  }
  async function scanUrl(ev) {
    ev.preventDefault();
    const input = $('url'), err = $('err'); const u = normalise(input.value);
    showErr(err, input, '');
    try { const p = new URL(u); if (!/^https?:$/.test(p.protocol)) { showErr(err, input, t('e_scheme')); input.focus(); return; } } catch (e) { showErr(err, input, t('e_url')); input.focus(); return; }
    input.value = u;
    const go = $('go'); go.disabled = true; go.textContent = t('busy'); status(t('busy'), true);
    try {
      let r; try { r = await fetch('/api/biz/waslah', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json', 'x-waslah': '1' }, window.AuressGate && window.AuressGate.token ? { 'x-al-token': window.AuressGate.token } : {}), body: JSON.stringify({ url: u, lang: L }), credentials: 'omit', cache: 'no-store' }); } catch (e) { throw { code: 'net' }; }
      const ct = r.headers.get('content-type') || '';
      if (!r.ok || ct.includes('json')) { let j = {}; try { j = await r.json(); } catch (e) { /* not json */ } if (window.AuressGate && (j.error === 'signin' || j.gate === 'busy')) window.AuressGate.recheck(j.gate); throw { code: j.error || 'fetch', status: j.status, type: j.type, hop: j.hop }; }
      const buf = await r.arrayBuffer();
      const finalUrl = safeDecode(r.headers.get('x-waslah-url')) || u;
      const doc = parse(decode(buf, r.headers.get('x-waslah-charset')));
      const res = C.run(doc);
      res.hops = (() => { try { return JSON.parse(r.headers.get('x-waslah-hops') || '[]').length; } catch (e) { return 0; } })();
      done({ mode: 'server', url: finalUrl, when: Date.now(), cut: r.headers.get('x-waslah-cut') === '1', res });
    } catch (e) {
      const code = (e && e.code) || 'fetch';
      let msg = I.T.en['e_' + code] != null ? t('e_' + code, { status: e.status || '', type: e.type || '' }) : t('e_fetch');
      if (e && e.hop) msg += t('e_hop', { n: e.hop });
      status(''); showErr(err, input, msg); input.focus();
    } finally { go.disabled = false; go.textContent = t('go'); }
  }
  const safeDecode = (s) => { try { return s ? decodeURI(s) : ''; } catch (e) { return s || ''; } };
  function decode(buf, cs) {
    const bytes = new Uint8Array(buf);
    let enc = (cs || '').toLowerCase();
    if (!enc) { const head = new TextDecoder('latin1').decode(bytes.slice(0, 4096)); const m = /<meta[^>]+charset\s*=\s*["']?\s*([a-z0-9_.:-]+)/i.exec(head); enc = m ? m[1].toLowerCase() : 'utf-8'; }
    try { return new TextDecoder(enc).decode(bytes); } catch (e) { return new TextDecoder('utf-8').decode(bytes); }
  }
  // DOMParser makes an inert document: its scripts never run and its images, styles and frames never load.
  function parse(html) { return new DOMParser().parseFromString(html, 'text/html'); }

  // ---- 2. pasted HTML ----
  function scanPaste() {
    const ta = $('html'), err = $('perr'); const v = ta.value;
    if (!v.trim()) { showErr(err, ta, t('pasteEmpty')); ta.focus(); return; }
    showErr(err, ta, '');
    try { const res = C.run(parse(v.slice(0, 4 * 1024 * 1024))); done({ mode: 'paste', url: '', when: Date.now(), cut: v.length > 4 * 1024 * 1024, res }); }
    catch (e) { showErr(err, ta, t('e_parse')); }
  }

  // ---- 3. results from the bookmark (wb.js), sent by the page that opened us ----
  // The page names its origin in our #fragment (#from=bm&o=<origin>). "ready" goes only to that origin, so if the window
  // that opened us is somewhere else the browser drops it; the result is accepted only from that window, from that origin,
  // for an address on that origin. Even so, the results come from the page itself and the report says so.
  function fromBookmark() {
    const m = /^#from=bm&o=([^&]+)$/.exec(location.hash); const op = window.opener;
    if (!m || !op) return;
    let want; try { const o = new URL(decodeURIComponent(m[1])); if (!/^https?:$/.test(o.protocol)) return; want = o.origin; } catch (e) { return; }
    status(t('busy'), true);
    const onMsg = (e) => {
      if (e.source !== op || e.origin !== want || !e.data || e.data.waslah !== 'result') return;
      const raw = e.data.data; let path;
      try { const u = new URL(String(raw && raw.url)); if (u.origin !== e.origin) return; path = u.pathname; } catch (x) { return; }
      window.removeEventListener('message', onMsg);
      try { window.opener = null; } catch (x) { /* read-only in some browsers */ }
      history.replaceState(null, '', location.pathname + location.search);
      const d = cleanAxe(raw); if (!d) { status(t('e_parse')); return; }
      d.url = e.origin + path; // the address shown is built from the sender's real origin
      done(d);
    };
    window.addEventListener('message', onMsg);
    try { op.postMessage({ waslah: 'ready' }, want); } catch (e) { /* the opener went away */ }
  }
  const s = (v, n) => String(v == null ? '' : v).slice(0, n);
  const arr = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
  function cleanAxe(d) {
    if (!d || typeof d !== 'object') return null;
    const rule = (r, kind) => {
      const id = s(r.id, 60).replace(/[^a-z0-9-]/gi, ''); const tags = arr(r.tags, 20).map((x) => s(x, 30));
      const scTag = tags.map((x) => /^wcag(\d)(\d)(\d{1,2})$/.exec(x)).find(Boolean); const sc = scTag ? scTag[1] + '.' + scTag[2] + '.' + scTag[3] : 'bp';
      const sev = SEV.includes(r.impact) ? r.impact : 'moderate';
      const mapped = I.AXE_MAP[id];
      return { r: mapped || '_axe', axeId: id, help: s(r.help, 200), helpUrl: /^https:\/\/dequeuniversity\.com\/[\w./-]+$/.test(r.helpUrl || '') ? s(r.helpUrl, 200) : '', sc, kind, sev, n: Math.max(0, Math.min(100000, +r.n || 0)),
        nodes: arr(r.nodes, 40).map((x) => ({ snip: s(x.html, 340), where: s(x.target, 200), data: null, summary: s(x.summary, 400) })) };
    };
    const ours = arr(d.ours, 60).filter((f) => f && C.RULES[f.r] && !Object.values(I.AXE_MAP).includes(f.r)).map((f) => ({ r: f.r, sc: C.RULES[f.r][0], kind: C.RULES[f.r][1], sev: C.RULES[f.r][2], n: Math.max(0, Math.min(100000, +f.n || 0)), nodes: arr(f.nodes, 40).map((x) => ({ snip: s(x.snip, 340), where: s(x.where, 200), data: cleanData(x.data) })) }));
    const findings = arr(d.violations, 120).map((r) => rule(r, 'fail')).concat(arr(d.incomplete, 120).map((r) => rule(r, 'check'))).concat(ours);
    const f = d.facts && typeof d.facts === 'object' ? d.facts : {};
    const facts = { title: s(f.title, 160), lang: s(f.lang, 40), dir: s(f.dir, 10), imgs: +f.imgs || 0, imgsAlt: +f.imgsAlt || 0, links: +f.links || 0, fields: +f.fields || 0, headings: +f.headings || 0, outline: arr(f.outline, 60).map((o) => ({ l: Math.min(6, Math.max(1, +o.l || 2)), t: s(o.t, 90) })) };
    return { mode: 'axe', axe: s(d.axe, 20).replace(/[^0-9.]/g, ''), url: s(d.url, 2000), when: +d.when || Date.now(), cut: false, res: { findings, facts, rulesRun: Math.max(0, Math.min(1000, +d.rules || 0)) } };
  }
  function cleanData(x) { if (!x || typeof x !== 'object') return null; const o = {}; Object.keys(x).slice(0, 6).forEach((k) => { if (/^[a-z]{1,8}$/.test(k)) o[k] = typeof x[k] === 'number' ? x[k] : s(x[k], 160); }); return o; }

  // ---- the report ----
  function done(rep) { last = rep; render(rep, true); }
  function scKey(sc) { return sc === 'bp' ? [99] : sc.split('.').map(Number); }
  function cmpSc(a, b) { const x = scKey(a), y = scKey(b); for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; }
  function ruleText(f) {
    const R = I.R[f.r] || I.R._axe; const tx = R[L] || R.en; const d = Object.assign({ help: f.help || f.axeId || '' }, (f.nodes[0] && f.nodes[0].data) || {});
    const generic = (x) => x.replace(/\s*\([^()]*\{[^()]*\)/g, '').replace(/\s*[:：].*$/, '').replace(/\s*(after|بعد|après)\s*\{\w+\}.*$/, '');
    let title = tx[0];
    if (f.r !== '_axe' && /\{/.test(title) && (f.n > 1 || !f.nodes[0] || !f.nodes[0].data)) title = generic(title);
    title = fill(title, d); if (/\{\w+\}/.test(title)) title = generic(title).replace(/\{\w+\}/g, '').trim(); // a value we do not have (e.g. from axe-core)
    const clean = (x) => fill(x, d).replace(/\{\w+\}/g, '…');
    return { title, why: clean(tx[1]), fix: clean(tx[2]), tpl: tx[0] };
  }
  function render(rep, focus) {
    const res = rep.res, box = $('report');
    $('repH').textContent = t('pageOf') + ' ' + (rep.url ? hostPath(rep.url) : t('mPaste'));
    // meta
    const meta = $('meta'); meta.textContent = '';
    const row = (dl, k, v, ltr) => { const dt = el('dt', null, k), dd = el('dd', null, v); if (ltr) { dd.dir = 'ltr'; } dl.append(dt, dd); };
    if (rep.url) row(meta, t('repFor'), rep.url, true);
    row(meta, t('repWhen'), new Date(rep.when).toLocaleString(L === 'ar' ? 'ar-QA-u-nu-latn' : L === 'fr' ? 'fr-FR' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }));
    row(meta, t('repHow'), rep.mode === 'server' ? t('mServer') : rep.mode === 'paste' ? t('mPaste') : t('mAxe', { v: rep.axe || '' }));
    if (rep.mode === 'axe') row(meta, t('repSrc'), t('mSrcPage'));
    const cut = $('cut'); cut.hidden = !rep.cut; cut.textContent = rep.cut ? t('cut') : '';
    // summary
    const fails = res.findings.filter((f) => f.kind === 'fail'), checks = res.findings.filter((f) => f.kind === 'check');
    const nF = fails.reduce((a, f) => a + f.n, 0), nC = checks.reduce((a, f) => a + f.n, 0);
    const sum = $('sum'); sum.textContent = '';
    const tile = (cls, n, label) => { const d = el('div', 'tile ' + cls); d.append(el('b', null, String(n)), document.createTextNode(' '), el('span', null, label)); return d; };
    sum.append(tile('fail', nF, t('sumFail')), tile('chk', nC, t('sumCheck')));
    const bySev = SEV.map((k) => t(k) + ' ' + fails.filter((f) => f.sev === k).reduce((a, f) => a + f.n, 0)).join(' · ');
    sum.append(el('p', 'sevs', bySev + (res.rulesRun ? ' — ' + t('sumRules', { n: res.rulesRun }) : '')));
    if (!nF) sum.append(el('p', 'none', t('sumNone')));
    // facts
    const fa = res.facts || {}, fd = $('facts'); fd.textContent = '';
    row(fd, t('fTitle'), fa.title || t('fNone'));
    row(fd, t('fLang'), fa.lang || t('fNone'), true); row(fd, t('fDir'), fa.dir || t('fNone'), true);
    row(fd, t('fImgs'), (fa.imgs || 0) + ' (' + (fa.imgsAlt || 0) + ')'); row(fd, t('fLinks'), String(fa.links || 0)); row(fd, t('fFields'), String(fa.fields || 0)); row(fd, t('fHeads'), String(fa.headings || 0));
    const ol = $('outline'); ol.textContent = '';
    if (fa.outline && fa.outline.length) { ol.append(el('h4', null, t('outline'))); const ul = el('ul', 'outline'); fa.outline.forEach((o) => { const li = el('li', 'l' + o.l); li.append(el('span', 'lv', 'h' + o.l), document.createTextNode(' ')); const tx = el('span', null, o.t || '—'); tx.dir = 'auto'; li.append(tx); ul.append(li); }); ol.append(ul); }
    // groups by success criterion
    const groups = $('groups'); groups.textContent = '';
    const bySc = {}; res.findings.forEach((f) => { (bySc[f.sc] = bySc[f.sc] || []).push(f); });
    const rank = (f) => (f.kind === 'fail' ? 0 : 10) + SEV.indexOf(f.sev);
    const many = res.findings.length > 8;
    Object.keys(bySc).sort(cmpSc).forEach((sc) => {
      const g = el('section', 'grp'); const h = el('h4'); const info = I.SC[sc];
      if (sc === 'bp') h.append(el('span', null, t('bp')));
      else { h.append(el('span', null, sc + ' ' + (info ? info[{ en: 1, ar: 2, fr: 3 }[L]] : t('other_sc')))); if (info) h.append(el('span', 'lvl', t('level', { l: info[0] }))); }
      g.append(h);
      bySc[sc].sort((a, b) => rank(a) - rank(b)).forEach((f) => g.append(finding(f, many)));
      groups.append(g);
    });
    $('limHow').textContent = rep.mode === 'axe' ? t('limAxe') : t('limStatic');
    box.hidden = false;
    if (focus) { status(''); $('repH').focus(); box.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
  }
  function hostPath(u) { try { const x = new URL(u); return x.hostname + (x.pathname === '/' ? '' : x.pathname); } catch (e) { return u; } }
  function finding(f, many) {
    const tx = ruleText(f); const d = el('details', 'f ' + (f.kind === 'check' ? 'check' : f.sev));
    if (!many || f.sev === 'critical') d.open = true;
    const sm = el('summary'); const sev = el('span', 'sev ' + (f.kind === 'check' ? 'check' : f.sev), f.kind === 'check' ? t('check') : t(f.sev));
    const page = !f.nodes.length || !f.nodes[0].snip;
    sm.append(sev, el('span', 'tt', tx.title), el('span', 'cnt', page ? t('nPage') : t(f.n === 1 ? 'nEl' : 'nEls', { n: f.n })));
    d.append(sm);
    const b = el('div', 'fb');
    b.append(el('h5', null, t('why')), el('p', null, tx.why), el('h5', null, t('fix')), el('p', null, tx.fix));
    if (f.r === '_axe' || f.axeId) { /* axe gives its own per-element summary, in English */ }
    if (f.helpUrl) { const p = el('p'); const a = el('a', null, t('learn')); a.href = f.helpUrl; a.rel = 'noopener noreferrer'; a.target = '_blank'; p.append(a); b.append(p); }
    if (!page) {
      b.append(el('h5', null, t('elems')));
      const ul = el('ul', 'nodes');
      f.nodes.forEach((n) => {
        const li = el('li'); li.append(el('code', null, n.snip));
        if (n.where) li.append(el('span', 'wh', n.where));
        if (n.data && /\{/.test(tx.tpl) && f.n > 1) { const x = el('span', 'dt', fill(tx.tpl, n.data)); x.dir = 'auto'; li.append(x); }
        if (n.summary && f.r === '_axe') { const x = el('span', 'dt', t('fromAxe') + ' ' + n.summary); li.append(x); }
        ul.append(li);
      });
      b.append(ul);
      if (f.n > f.nodes.length) b.append(el('p', 'more', t('more', { n: f.n - f.nodes.length })));
    } else if (f.nodes[0] && f.nodes[0].data && f.nodes[0].data.css) { const c = el('code', null, f.nodes[0].data.css); const ul = el('ul', 'nodes'); const li = el('li'); li.append(c); ul.append(li); b.append(ul); }
    d.append(b);
    return d;
  }

  // ---- print: open every finding, then put them back ----
  let wasClosed = [];
  window.addEventListener('beforeprint', () => { wasClosed = [...document.querySelectorAll('#report details:not([open])')]; wasClosed.forEach((d) => { d.open = true; }); });
  window.addEventListener('afterprint', () => { wasClosed.forEach((d) => { d.open = false; }); wasClosed = []; });

  // ---- wiring ----
  applyLang(pickLang());
  document.querySelectorAll('.langs button').forEach((b) => b.addEventListener('click', () => applyLang(b.dataset.l)));
  $('f').addEventListener('submit', scanUrl);
  $('pgo').addEventListener('click', scanPaste);
  $('print').addEventListener('click', () => window.print());
  $('again').addEventListener('click', () => { $('report').hidden = true; last = null; const u = $('url'); u.value = ''; u.focus(); window.scrollTo(0, 0); });
  $('bml').addEventListener('click', (e) => { e.preventDefault(); toast(t('bmDrag')); });
  $('bmc').addEventListener('click', async () => { try { await navigator.clipboard.writeText(bookmarklet()); toast(t('bmCopied')); } catch (e) { toast(bookmarklet()); } });
  const pre = new URLSearchParams(location.search).get('url'); if (pre && /^https?:\/\//i.test(pre)) $('url').value = pre.slice(0, 2000);
  fromBookmark();
})();
