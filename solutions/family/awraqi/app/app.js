/* Awraqi (أوراقي, "my papers"): a private papers companion for Algerians abroad and their families.
   Everything happens on this phone: the safe is encrypted here (AES-GCM, key from your passphrase or passkey), the camera
   reading and the scanner run here, the PDFs are built here. No server for your papers, no analytics. The AuressLabs sign-in (shared/gate.js) only checks the session. The only network calls
   are the app's own files and, if you open it, the OpenStreetMap map. Guides cite their official source and the day it was
   checked; where a rule is unclear or differs by consulate, Awraqi says "check with your consulate". */
(function () {
  'use strict';
  const Aw = (window.Aw = {});
  const S = window.AwStore, V = window.AwVault, ic = window.AwArt.ic, ill = window.AwArt.ill;
  Aw.ic = ic; Aw.ill = ill;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  Aw.$ = $; Aw.$$ = $$;
  const esc = (Aw.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const own = (o, k) => o != null && typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
  Aw.own = own;
  Aw.VERSION = '1.2';

  /* ---------- language ---------- */
  const LANGS = ['ar', 'fr', 'en'];
  const pickLang = () => { const q = new URLSearchParams(location.search).get('lang'); if (LANGS.includes(q)) return q; const p = S.prefs().lang; if (LANGS.includes(p)) return p; const n = (navigator.language || 'ar').slice(0, 2); return LANGS.includes(n) ? n : 'ar'; };
  Aw.lang = pickLang();
  Aw.t = (s, ...a) => { const d = (window.AW_W || {})[Aw.lang] || {}; const o = own(d, s) ? d[s] : s; return a.length ? o.replace(/\{(\d)\}/g, (m, i) => (+i < a.length ? String(a[+i]) : m)) : o; };
  const t = Aw.t;
  Aw.L = (o) => (o == null ? '' : typeof o === 'string' ? o : o[Aw.lang] || o.en || o.fr || o.ar || '');
  Aw.loc = () => ({ ar: 'ar-DZ-u-nu-latn', fr: 'fr-FR', en: 'en-GB' }[Aw.lang]);
  const applyLang = () => { const h = document.documentElement; h.lang = Aw.lang; h.dir = Aw.lang === 'ar' ? 'rtl' : 'ltr'; document.title = t('Awraqi') + ' · ' + t('My papers'); };
  Aw.setLang = (l) => { if (!LANGS.includes(l)) return; Aw.lang = l; S.setPref('lang', l); applyLang(); shell(); route(); };
  const applyTheme = () => { const th = S.prefs().theme; if (th === 'light' || th === 'dark') document.documentElement.dataset.theme = th; else delete document.documentElement.dataset.theme; };

  /* ---------- dates ---------- */
  const DAY = 864e5;
  const today = () => { const d = new Date(); return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); };
  Aw.today = today;
  const iso = (d) => d.toISOString().slice(0, 10);
  Aw.iso = iso;
  const parseISO = (s) => (/^\d{4}-\d{2}-\d{2}$/.test(s || '') ? new Date(s + 'T00:00:00Z') : null);
  Aw.parseISO = parseISO;
  const daysTo = (s) => { const d = parseISO(s); return d ? Math.round((d - today()) / DAY) : null; };
  Aw.daysTo = daysTo;
  Aw.fdate = (s, o) => { const d = parseISO(s); if (!d) return ''; try { return new Intl.DateTimeFormat(Aw.loc(), Object.assign({ day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }, o || {})).format(d); } catch (e) { return s; } };
  const span = (days) => { const a = Math.abs(days); if (a < 45) return t(a === 1 ? '{0} day' : '{0} days', a); if (a < 730) return t('{0} months', Math.round(a / 30.44)); return t('{0} years', (a / 365.25).toFixed(a < 3650 ? 1 : 0).replace('.0', '')); };
  Aw.span = span;

  /* ---------- small UI helpers ---------- */
  let toastT = 0;
  Aw.toast = (msg) => { let el = $('#toast'); if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); } el.textContent = msg; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 3800); };
  Aw.download = (blob, name) => { const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = name; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); };
  Aw.shareFile = async (blob, name, title) => { try { const f = new File([blob], name, { type: blob.type }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title }); return true; } } catch (e) { if (e && e.name === 'AbortError') return true; } return false; };
  Aw.open = (url) => { const w = window.open(url, '_blank', 'noopener,noreferrer'); if (w) w.opener = null; };
  // A modal sheet with a focus trap; returns { el, close }
  // every open sheet, so leaving the screen or locking the safe closes them (their onClose stops any camera)
  const sheets = new Set(); Aw.closeSheets = () => { [...sheets].forEach((c) => c()); };
  Aw.sheet = (title, html, opts) => {
    opts = opts || {}; const back = document.activeElement; const wrap = document.createElement('div'); wrap.className = 'sheet';
    wrap.innerHTML = '<div class="in-sheet" role="dialog" aria-modal="true" aria-labelledby="sh-t"><div class="sheet-h"><h2 id="sh-t">' + esc(title) + '</h2><button class="ibtn" type="button" data-close aria-label="' + esc(t('Close')) + '">' + ic('x') + '</button></div><div class="sh-b">' + html + '</div></div>';
    document.body.appendChild(wrap); document.body.style.overflow = 'hidden';
    const box = wrap.firstChild; let closed = false;
    const close = () => { if (closed) return; closed = true; sheets.delete(close); if (opts.onClose) try { opts.onClose(); } catch (e) { /* keep closing */ } wrap.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', key, true); if (back && back.focus) back.focus(); };
    const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } if (e.key === 'Tab') { const f = $$('button,a[href],input,select,textarea,[tabindex]:not([tabindex="-1"])', box).filter((x) => !x.disabled && x.offsetParent !== null); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } };
    document.addEventListener('keydown', key, true); sheets.add(close);
    wrap.addEventListener('click', (e) => { if (e.target === wrap && !opts.sticky) close(); if (e.target.closest('[data-close]')) close(); });
    setTimeout(() => { const f = $('[autofocus]', box) || $('h2', box); if (f) { if (f.tagName === 'H2') f.tabIndex = -1; f.focus(); } }, 30);
    return { el: box, body: $('.sh-b', box), close };
  };
  Aw.confirm = (title, msg, okLabel, danger) => new Promise((res) => { let done = false; const sh = Aw.sheet(title, '<p>' + esc(msg) + '</p><div class="btns"><button class="btn" type="button" data-no>' + esc(t('Cancel')) + '</button><button class="btn ' + (danger ? 'danger' : 'p') + '" type="button" data-yes autofocus>' + esc(okLabel) + '</button></div>', { onClose: () => { if (!done) res(false); } });
    $('[data-no]', sh.el).onclick = () => sh.close(); $('[data-yes]', sh.el).onclick = () => { done = true; res(true); sh.close(); }; });
  Aw.lazy = (src) => new Promise((res, rej) => { if ($('script[data-src="' + src + '"]')) { res(); return; } const s = document.createElement('script'); s.src = src; s.dataset.src = src; s.onload = () => res(); s.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(s); });

  /* ---------- data: guides and consulates (static files, cached for offline) ---------- */
  let dataP = null;
  Aw.data = () => dataP || (dataP = Promise.all(['../data/rules.json?v=3', '../data/missions.json?v=3'].map((u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); }))).then(([rules, missions]) => ({ rules, missions })).catch((e) => { dataP = null; throw e; }));
  Aw.src = (rules, id) => (own(rules.sources, id) ? rules.sources[id] : null);
  Aw.srcChips = (rules, ids) => '<div class="srcs">' + (ids || []).map((id) => { const s = Aw.src(rules, id); return s ? '<a class="chip" href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer" title="' + esc(t('Checked on {0}', Aw.fdate(s.checked))) + '">' + ic('link') + '<span>' + esc(Aw.L(s.t)) + '</span></a>' : ''; }).join('') + '</div>';

  /* ---------- the safe ---------- */
  const VS = (Aw.vs = { meta: null, dek: null, docs: [], last: Date.now() });
  Aw.isOpen = () => !!VS.dek;
  Aw.hasVault = () => !!VS.meta;
  async function loadMeta() { try { const m = await S.get('meta', 'vault'); VS.meta = m || null; } catch (e) { VS.meta = null; VS.storeErr = true; } }
  async function loadDocs() { const recs = await S.all('recs'); const out = []; for (const r of recs) { try { out.push(await V.open(VS.dek, r)); } catch (e) { /* a record this key cannot open is skipped, not deleted */ } } VS.docs = out.sort((a, b) => (a.created || 0) - (b.created || 0)); }
  Aw.createVault = async (pass) => { const { meta, dek } = await V.create(pass); await S.put('meta', Object.assign({ id: 'vault' }, meta)); VS.meta = meta; VS.dek = dek; VS.docs = []; VS.last = Date.now(); };
  Aw.unlock = async (pass) => { VS.dek = await V.unlock(VS.meta, pass); await loadDocs(); VS.last = Date.now(); };
  Aw.unlockWith = async (dek) => { VS.dek = dek; await loadDocs(); VS.last = Date.now(); };
  Aw.lock = () => { Aw.closeSheets(); VS.dek = null; VS.docs = []; revokeAll(); shell(); route(); };
  Aw.saveMeta = async (meta) => { await S.put('meta', Object.assign({ id: 'vault' }, meta)); VS.meta = meta; };
  Aw.saveDoc = async (doc) => { doc.updated = Date.now(); if (!doc.created) doc.created = doc.updated; const rec = await V.seal(VS.dek, doc.id, doc); await S.put('recs', rec); const i = VS.docs.findIndex((d) => d.id === doc.id); if (i >= 0) VS.docs[i] = doc; else VS.docs.push(doc); };
  Aw.deleteDoc = async (id) => { const d = VS.docs.find((x) => x.id === id); if (d) for (const p of d.pages || []) await S.del('bins', p.id); await S.del('recs', id); VS.docs = VS.docs.filter((x) => x.id !== id); };
  Aw.savePage = async (bytes) => { const id = 'p' + Aw.uid(); await S.put('bins', await V.sealBytes(VS.dek, id, bytes)); return id; };
  Aw.loadPage = async (id) => { const r = await S.get('bins', id); return r ? V.openBytes(VS.dek, r) : null; };
  Aw.uid = () => Date.now().toString(36) + Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => b.toString(36).padStart(2, '0')).join('').slice(0, 7);
  const blobs = []; const revokeAll = () => { while (blobs.length) URL.revokeObjectURL(blobs.pop()); };
  Aw.blobURL = (bytes, type) => { const u = URL.createObjectURL(new Blob([bytes], { type: type || 'image/jpeg' })); blobs.push(u); return u; };
  // auto-lock: 10 minutes without a touch, or 3 minutes in the background
  ['pointerdown', 'keydown'].forEach((e) => addEventListener(e, () => { VS.last = Date.now(); }, { passive: true }));
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else if (Aw.isOpen() && hiddenAt && Date.now() - hiddenAt > 180000) { Aw.lock(); Aw.toast(t('Locked while you were away.')); } });
  setInterval(() => { if (Aw.isOpen() && Date.now() - VS.last > 600000) { Aw.lock(); Aw.toast(t('Locked after 10 minutes without use.')); } }, 30000);

  // passkeys: the WebAuthn PRF extension gives a secret only this passkey can make again
  const b64u = (u) => V.b64(u).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64u = (s) => V.unb64(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  Aw.passkeyOK = async () => { try { return !!(window.PublicKeyCredential && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())); } catch (e) { return false; } };
  Aw.addPasskey = async () => {
    const salt = V.prfSalt(VS.meta);
    const cred = await navigator.credentials.create({ publicKey: { rp: { name: 'Awraqi' }, user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'awraqi-safe', displayName: t('Awraqi safe') }, challenge: crypto.getRandomValues(new Uint8Array(32)), pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { userVerification: 'required', residentKey: 'preferred' }, timeout: 60000, extensions: { prf: { eval: { first: salt } } } } });
    const ext = cred.getClientExtensionResults(); if (!ext.prf || ext.prf.enabled === false) throw new Error('no_prf');
    let secret = ext.prf.results && ext.prf.results.first;
    if (!secret) secret = await prfGet([cred.rawId]);
    if (!secret) throw new Error('no_prf');
    const meta = await V.addPasskey(VS.meta, VS.dek, b64u(new Uint8Array(cred.rawId)), new Uint8Array(secret)); await Aw.saveMeta(meta);
  };
  async function prfGet(ids) {
    const a = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: ids.map((id) => ({ type: 'public-key', id })), userVerification: 'required', timeout: 60000, extensions: { prf: { eval: { first: V.prfSalt(VS.meta) } } } } });
    const r = a.getClientExtensionResults(); Aw._lastCred = b64u(new Uint8Array(a.rawId)); return r.prf && r.prf.results && r.prf.results.first;
  }
  Aw.unlockPasskey = async () => { const ids = (VS.meta.passkeys || []).map((p) => unb64u(p.id)); const secret = await prfGet(ids); if (!secret) throw new Error('no_prf'); const dek = await V.unlockPasskey(VS.meta, Aw._lastCred, new Uint8Array(secret)); await Aw.unlockWith(dek); };

  /* ---------- documents ---------- */
  // lead = days before expiry when Awraqi starts reminding (yours to change); life = usual validity, for the ring only
  const KINDS = (Aw.KINDS = {
    passport: { n: 'Passport', i: 'passport', lead: 180, life: 3650, guide: 'passport', mrz: true },
    cnibe: { n: 'National ID card (CNIBE)', i: 'idcard', lead: 90, life: 3650, guide: 'cnibe', mrz: true },
    residence: { n: 'Residence permit', i: 'idcard', lead: 60, life: 365, mrz: true, hint: 'QID, Emirates ID, Iqama, Civil ID, titre de séjour…' },
    visa: { n: 'Visa', i: 'stamp', lead: 30, life: 90, mrz: true },
    licence: { n: 'Driving licence', i: 'car', lead: 60, life: 3650 },
    consular: { n: 'Consular card', i: 'stamp', lead: 90, life: 1825, guide: 'registration' },
    other: { n: 'Other paper', i: 'file', lead: 30, life: 365 },
  });
  Aw.kindName = (k) => t((KINDS[k] || KINDS.other).n);
  Aw.status = (d) => { const n = daysTo(d.expiry); if (n == null) return { s: 'none', n }; if (n < 0) return { s: 'bad', n }; if (n <= (d.lead || (KINDS[d.kind] || KINDS.other).lead)) return { s: 'warn', n }; return { s: 'ok', n }; };
  const statusChip = (d) => { const st = Aw.status(d); if (st.s === 'none') return '<span class="chip">' + esc(t('No expiry date')) + '</span>'; if (st.s === 'bad') return '<span class="chip bad">' + ic('alert') + esc(t('Expired {0} ago', span(st.n))) + '</span>'; if (st.n === 0) return '<span class="chip bad">' + ic('alert') + esc(t('Expires today')) + '</span>'; return '<span class="chip ' + (st.s === 'warn' ? 'warn' : 'ok') + '">' + ic(st.s === 'warn' ? 'clock' : 'check') + esc(t('{0} left', span(st.n))) + '</span>'; };
  Aw.statusChip = statusChip;
  const ring = (d) => { const st = Aw.status(d); const life = (KINDS[d.kind] || KINDS.other).life; const f = st.n == null ? 0 : Math.max(0, Math.min(1, st.n / life)); const C = 2 * Math.PI * 22; const col = st.s === 'bad' ? '#FF8A80' : st.s === 'warn' ? '#FFD27A' : '#9BF0CF';
    return '<svg viewBox="0 0 54 54" aria-hidden="true"><circle cx="27" cy="27" r="22" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="5"/><circle cx="27" cy="27" r="22" fill="none" stroke="' + col + '" stroke-width="5" stroke-linecap="round" stroke-dasharray="' + (C * f).toFixed(1) + ' ' + C.toFixed(1) + '" transform="rotate(-90 27 27)"/></svg>'; };
  const maskNum = (n) => { n = String(n || ''); return n.length <= 4 ? n : '•••• ' + n.slice(-4); };
  Aw.maskNum = maskNum;
  const holderOf = (d) => d.holder || t('Me');
  const dcard = (d) => { const k = KINDS[d.kind] || KINDS.other; const st = Aw.status(d);
    return '<a class="dcard ' + esc(own(KINDS, d.kind) ? d.kind : 'other') + '" href="#/doc/' + esc(d.id) + '">' + '<span class="sr">' + esc(holderOf(d) + ', ' + (st.n == null ? t('No expiry date') : st.n < 0 ? t('Expired {0} ago', span(st.n)) : t('{0} left', span(st.n)))) + '</span>' +
      '<span class="k">' + ic(k.i) + '<span class="kt">' + esc(d.label || Aw.kindName(d.kind)) + '</span></span><span class="chipi"></span>' +
      '<span class="exp">' + ring(d) + '<small>' + esc(st.n == null ? '—' : st.n < 0 ? t('expired') : span(st.n)) + '</small></span>' +
      '<span class="who">' + esc([d.given, d.surname].filter(Boolean).join(' ') || holderOf(d)) + '</span>' +
      '<span class="num">' + esc(d.number ? maskNum(d.number) : d.expiry ? Aw.fdate(d.expiry) : '') + '</span>' +
      '<span class="stat">' + (d.sample ? '<span class="chip">' + esc(t('Sample')) + '</span>' : st.s === 'bad' ? '<span class="chip bad">' + esc(t('Renew now')) + '</span>' : st.s === 'warn' ? '<span class="chip warn">' + esc(t('Time to renew')) + '</span>' : '') + '</span></a>'; };

  // the expiry radar: each paper is a dot; the closer to the centre, the sooner it expires
  function radar(docs) {
    const R = (n) => { if (n == null) return 104; if (n < 0) return 10; const m = n / 30.44; return m <= 3 ? 14 + m * 9 : m <= 6 ? 41 + (m - 3) * 8.3 : m <= 12 ? 66 + (m - 6) * 3.7 : Math.min(104, 88 + (m - 12) * 1.33); };
    const col = (s) => (s === 'bad' ? 'var(--bad)' : s === 'warn' ? 'var(--sand)' : s === 'none' ? 'var(--mute)' : 'var(--acc)');
    const ds = docs.filter((d) => d.expiry); const n = Math.max(1, ds.length);
    const dots = ds.map((d, i) => { const st = Aw.status(d), a = (i / n) * 2 * Math.PI - Math.PI / 2 + 0.4, r = R(st.n); return '<g data-doc="' + esc(d.id) + '" style="cursor:pointer"><circle cx="' + (110 + r * Math.cos(a)).toFixed(1) + '" cy="' + (110 + r * Math.sin(a)).toFixed(1) + '" r="7.5" fill="' + col(st.s) + '" stroke="var(--paper)" stroke-width="2.5"/></g>'; }).join('');
    const ringsL = [[41, '3'], [66, '6'], [88, '12']];
    return '<svg viewBox="0 0 220 220" role="img" aria-labelledby="rd-t"><title id="rd-t">' + esc(t('Expiry radar: the closer to the centre, the sooner a paper expires')) + '</title>' +
      '<defs><radialGradient id="rdg"><stop offset="0" stop-color="var(--acc)" stop-opacity=".16"/><stop offset="1" stop-color="var(--acc)" stop-opacity="0"/></radialGradient><linearGradient id="swg" x1="0" x2="1"><stop offset="0" stop-color="var(--acc)" stop-opacity="0"/><stop offset="1" stop-color="var(--acc)" stop-opacity=".28"/></linearGradient></defs>' +
      '<circle cx="110" cy="110" r="106" fill="url(#rdg)"/>' + [104, 88, 66, 41, 14].map((r, i) => '<circle cx="110" cy="110" r="' + r + '" fill="none" stroke="var(--tint-2)" stroke-width="' + (i === 4 ? 1.5 : 1) + '"' + (i === 4 ? ' stroke-dasharray="2 3"' : '') + '/>').join('') +
      '<g class="sweep"><path d="M110 110 L110 6 A104 104 0 0 1 200 58 Z" fill="url(#swg)"/></g>' +
      ringsL.map(([r, l]) => '<text x="' + (113) + '" y="' + (110 - r + 11) + '" font-size="9" fill="var(--mute)" font-weight="700">' + esc(t('{0} mo', l)) + '</text>').join('') + dots + '</svg>';
  }
  const sweepCSS = '<style>.sweep{transform-origin:110px 110px;animation:spin 7s linear infinite}@media (prefers-reduced-motion:reduce){.sweep{animation:none;opacity:0}}</style>';

  /* ---------- shell ---------- */
  const NAV = [['wallet', 'wallet', 'My papers'], ['guides', 'guide', 'Guides'], ['scan', 'scan', 'Scan'], ['map', 'map', 'Consulates'], ['safe', 'safe', 'Safe']];
  function shell() {
    applyLang();
    $('#app').innerHTML = '<header class="top" id="top"><a class="brand" href="#/wallet"><img src="../icon.svg" alt="" width="36" height="36"><span class="grow"><b>' + esc(t('Awraqi')) + '</b><small>' + esc(t('Your papers, private, on your phone')) + '</small></span></a>' +
      (Aw.isOpen() ? '<button class="tbtn lockon" type="button" id="lockb" aria-label="' + esc(t('Lock the safe')) + '">' + ic('lock') + '</button>' : '') +
      '<label class="sr" for="langs">' + esc(t('Language')) + '</label><select class="lang" id="langs">' + [['ar', 'العربية'], ['fr', 'Français'], ['en', 'English']].map(([v, l]) => '<option value="' + v + '"' + (v === Aw.lang ? ' selected' : '') + ' lang="' + v + '">' + l + '</option>').join('') + '</select></header>' +
      '<nav class="nav" aria-label="' + esc(t('Awraqi')) + '">' + NAV.map(([r, i, l]) => '<a href="#/' + r + '" data-r="' + r + '"' + (r === 'scan' ? ' class="fab"' : '') + '>' + (r === 'scan' ? '<span class="bub">' + ic(i) + '</span>' : ic(i)) + '<span>' + esc(t(l)) + '</span></a>').join('') + '</nav>' +
      '<main class="main" id="main" tabindex="-1"></main>';
    $('#langs').onchange = (e) => Aw.setLang(e.target.value);
    const lb = $('#lockb'); if (lb) lb.onclick = () => { Aw.lock(); Aw.toast(t('Safe locked.')); };
  }
  addEventListener('scroll', () => { const tp = $('#top'); if (tp) tp.classList.toggle('lift', scrollY > 4); }, { passive: true });

  /* ---------- router ---------- */
  const VIEWS = (Aw.views = {});
  let cleanup = null; Aw.onLeave = (fn) => { cleanup = fn; };
  function route() {
    Aw.closeSheets();
    if (cleanup) { try { cleanup(); } catch (e) { /* ignore */ } cleanup = null; }
    revokeAll();
    const h = location.hash.replace(/^#\/?/, ''); const [path, qs] = h.split('?'); const parts = path.split('/').filter(Boolean); const name = parts[0] || 'wallet';
    const q = new URLSearchParams(qs || '');
    const navName = { doc: 'wallet', add: 'wallet', edit: 'wallet', guide: 'guides', apostille: 'guides', proc: 'guides', news: 'guides' }[name] || name;
    $$('.nav a').forEach((a) => { if (a.dataset.r === navName) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    const main = $('#main'); const fn = own(VIEWS, name) ? VIEWS[name] : VIEWS.wallet;
    main.innerHTML = '<div class="empty"><span class="spin" style="display:inline-block"></span></div>';
    Promise.resolve(fn(main, parts.slice(1), q)).catch((e) => { console.error(e); main.innerHTML = '<div class="note bad">' + ic('alert') + '<div>' + esc(t('Something went wrong. Reload the page; your papers are safe.')) + '</div></div>'; });
    if (Aw._navFocus) { main.focus({ preventScroll: true }); } Aw._navFocus = true;
    scrollTo(0, 0);
  }
  Aw.route = route;
  Aw.go = (h) => { if (location.hash === h) route(); else location.hash = h; };
  addEventListener('hashchange', route);

  /* ---------- views: wallet ---------- */
  VIEWS.wallet = async (main) => {
    if (VS.storeErr) { main.innerHTML = '<div class="note warn">' + ic('alert') + '<div>' + esc(t('This browser does not let Awraqi store anything (private mode?). The guides, the map and the procuration still work; the safe needs normal mode.')) + '</div></div>' + quick(); return; }
    if (!Aw.hasVault()) return welcome(main);
    if (!Aw.isOpen()) return lockScreen(main);
    const docs = VS.docs;
    const soon = docs.filter((d) => ['bad', 'warn'].includes(Aw.status(d).s)).sort((a, b) => daysTo(a.expiry) - daysTo(b.expiry));
    const groups = {}; docs.forEach((d) => { const h = holderOf(d); (groups[h] = groups[h] || []).push(d); });
    main.innerHTML = sweepCSS + '<div class="sec" style="margin-top:8px"><div><span class="kicker">' + esc(t('My papers')) + '</span><h1>' + esc(docs.length ? t('{0} papers in your safe', docs.length) : t('Your safe is ready')) + '</h1></div></div>' +
      (docs.length ? '<section class="card radar" aria-labelledby="rd-h">' + radar(docs) + '<div><h2 id="rd-h">' + esc(t('Expiry radar')) + '</h2>' +
        (soon.length ? '<ul class="list lg">' + soon.slice(0, 4).map((d) => { const st = Aw.status(d); return '<li><span class="dot" style="background:' + (st.s === 'bad' ? 'var(--bad)' : 'var(--sand)') + '"></span><a href="#/doc/' + esc(d.id) + '">' + esc(Aw.kindName(d.kind)) + ' · ' + esc(holderOf(d)) + '</a><span class="mute small">' + esc(st.n < 0 ? t('expired') : t('in {0}', span(st.n))) + '</span></li>'; }).join('') + '</ul>' : '<p class="mute">' + esc(t('Nothing to renew soon. Awraqi starts reminding you well before each date.')) + '</p>') +
        '<div class="btns" style="margin-top:12px"><button class="btn sm" type="button" id="allics">' + ic('calendar') + esc(t('All reminders to my calendar')) + '</button></div></div></section>' : '') +
      Object.keys(groups).map((h) => '<div class="who-h"><span class="av" aria-hidden="true">' + esc(h.trim().charAt(0).toUpperCase() || '•') + '</span><h2 style="margin:0">' + esc(h) + '</h2></div><div class="wall">' + groups[h].map(dcard).join('') + '</div>').join('') +
      '<div class="wall" style="margin-top:16px"><a class="addcard" href="#/add">' + ic('plus') + '<span>' + esc(t('Add a paper')) + '</span><small class="mute">' + esc(t('Scan the code with the camera, or type it')) + '</small></a></div>' +
      (!docs.length ? '<div class="note" style="margin-top:16px">' + ic('spark') + '<div><p style="margin:0 0 8px">' + esc(t('Want to see how it works first? Add a sample passport (the ICAO specimen, not a real person). Delete it any time.')) + '</p><button class="btn sm" type="button" id="sample">' + esc(t('Add the samples')) + '</button></div></div>' : '') + quick();
    const ab = $('#allics'); if (ab) ab.onclick = () => calSheet(docs);
    $$('[data-doc]').forEach((g) => { g.onclick = () => { location.hash = '#/doc/' + g.dataset.doc; }; }); // the legend beside it has the same links for keyboards
    const sb = $('#sample'); if (sb) sb.onclick = async () => { for (const d of samples()) await Aw.saveDoc(d); route(); Aw.toast(t('Samples added.')); };
  };
  function quick() {
    return '<div class="sec"><h2>' + esc(t('Tools')) + '</h2></div><div class="feat">' +
      [['#/scan', 'scan', 'Scanner', 'Clean PDF of any paper'], ['#/proc', 'pen', 'Procuration', 'One page, by the rules'], ['#/apostille', 'seal', 'Apostille or legalisation?', 'Two questions, one answer'], ['#/map', 'pin', 'Consulates', 'Gulf and France, on a map'], ['#/guides', 'guide', 'Guides', '10 procedures, with sources']]
        .map(([h, i, b, s]) => '<a href="' + h + '">' + ic(i) + '<b>' + esc(t(b)) + '</b><small>' + esc(t(s)) + '</small></a>').join('') + '</div>';
  }
  function samples() {
    const d = (n) => iso(new Date(today().getTime() + n * DAY));
    return [
      { id: 'd' + Aw.uid(), sample: true, kind: 'passport', holder: t('Sample'), surname: 'ERIKSSON', given: 'ANNA MARIA', number: 'L898902C3', nationality: 'UTO', issuer: 'UTO', birth: '1974-08-12', expiry: d(150), sex: 'F', note: t('ICAO Doc 9303 specimen, not a real person.') },
      { id: 'd' + Aw.uid(), sample: true, kind: 'cnibe', holder: t('Sample'), surname: 'ERIKSSON', given: 'ANNA MARIA', number: 'D23145890', nationality: 'UTO', issuer: 'UTO', birth: '1974-08-12', expiry: d(1400) },
      { id: 'd' + Aw.uid(), sample: true, kind: 'residence', label: t('Residence permit'), holder: t('Sample'), surname: 'ERIKSSON', given: 'ANNA MARIA', country: 'QA', expiry: d(38) },
      { id: 'd' + Aw.uid(), sample: true, kind: 'visa', holder: t('Sample'), surname: 'ERIKSSON', given: 'ANNA MARIA', expiry: d(-6) },
    ];
  }

  function welcome(main) {
    main.innerHTML = '<section class="hero"><div><span class="kicker">' + esc(t('Private by design')) + '</span><h1>' + esc(t('All your papers. One safe. Only on your phone.')) + '</h1>' +
      '<p class="lead">' + esc(t('Awraqi reads your passport with the camera, reminds you before anything expires, scans clean PDFs and walks you through Algerian procedures abroad, with the official source for every step.')) + '</p>' +
      '<ul class="ticks">' + ['Encrypted on this phone. No server, nothing uploaded.', 'Reads the code at the bottom of your passport or ID card in seconds.', 'Reminders in Google Calendar, Outlook or your phone’s calendar.', 'Every rule links to its official source, checked on a date you can see.'].map((x) => '<li>' + ic('check') + '<span>' + esc(t(x)) + '</span></li>').join('') + '</ul>' +
      '<div class="btns"><button class="btn p" type="button" id="mk">' + ic('lock') + esc(t('Create my safe')) + '</button><a class="btn" href="#/guides">' + ic('guide') + esc(t('Just read the guides')) + '</a></div></div>' +
      '<div class="ill">' + ill('hero') + '</div></section>' + quick();
    $('#mk').onclick = createSheet;
  }
  function passFields(withConfirm) {
    return '<div class="fld"><label class="f" for="pw1">' + esc(t('Passphrase')) + ' <small>' + esc(t('(8 characters or more; a short sentence is best)')) + '</small></label><input class="in" id="pw1" type="password" autocomplete="new-password" minlength="8" required autofocus><div class="meter" id="pwm" data-s="0" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="hint" id="pwh" aria-live="polite"></div></div>' +
      (withConfirm ? '<div class="fld"><label class="f" for="pw2">' + esc(t('Type it again')) + '</label><input class="in" id="pw2" type="password" autocomplete="new-password" required></div>' : '');
  }
  function bindMeter(root) { const i = $('#pw1', root), m = $('#pwm', root), h = $('#pwh', root); i.oninput = () => { const s = V.strength(i.value); m.dataset.s = s; h.textContent = i.value ? t(['Too weak', 'Weak', 'Fair', 'Good', 'Strong'][s]) : ''; }; }
  function createSheet() {
    const sh = Aw.sheet(t('Create my safe'), '<div class="ill sm" style="margin-bottom:8px">' + ill('vault') + '</div><form id="cf" novalidate>' + passFields(true) +
      '<div class="note warn" style="margin-bottom:14px">' + ic('alert') + '<div>' + esc(t('Nobody can recover this passphrase, not even Auress Labs: we never see it. Write it somewhere safe, and keep a backup file (Safe > Export).')) + '</div></div>' +
      '<label class="row nw" style="margin-bottom:14px;min-height:48px;cursor:pointer"><input type="checkbox" id="ack" style="width:24px;height:24px;accent-color:var(--acc)"><span>' + esc(t('I understand: if I forget it, my safe cannot be opened.')) + '</span></label>' +
      '<div class="err" id="cerr" role="alert"></div><button class="btn p block" type="submit" id="cgo">' + ic('lock') + esc(t('Create the safe')) + '</button></form>');
    bindMeter(sh.el);
    $('#cf', sh.el).onsubmit = async (e) => { e.preventDefault(); const a = $('#pw1', sh.el).value, b = $('#pw2', sh.el).value, er = $('#cerr', sh.el);
      if (a.length < 8) { er.textContent = t('Use at least 8 characters.'); return; } if (a !== b) { er.textContent = t('The two passphrases are different.'); return; } if (!$('#ack', sh.el).checked) { er.textContent = t('Please tick the box first.'); return; }
      const go = $('#cgo', sh.el); go.disabled = true; go.innerHTML = '<span class="spin"></span>' + esc(t('Making the key…'));
      try { await Aw.createVault(a); sh.close(); shell(); route(); Aw.toast(t('Your safe is ready.')); } catch (x) { er.textContent = t('Could not create the safe on this browser.'); go.disabled = false; go.textContent = t('Create the safe'); } };
  }
  async function lockScreen(main) {
    const pk = (VS.meta.passkeys || []).length > 0;
    main.innerHTML = '<section class="card" style="max-width:520px;margin:12px auto"><div class="ill sm">' + ill('vault') + '</div><h1 style="text-align:center">' + esc(t('Your safe is locked')) + '</h1><p class="mute" style="text-align:center">' + esc(t('Your papers are encrypted on this phone. Open the safe to see them.')) + '</p>' +
      (pk ? '<button class="btn p block" type="button" id="pku">' + ic('finger') + esc(t('Open with my passkey')) + '</button><p class="mute small" style="text-align:center;margin:10px 0">' + esc(t('or')) + '</p>' : '') +
      '<form id="uf" novalidate><div class="fld"><label class="f" for="up">' + esc(t('Passphrase')) + '</label><input class="in" id="up" type="password" autocomplete="current-password" required' + (pk ? '' : ' autofocus') + '></div><div class="err" id="uerr" role="alert"></div><button class="btn ' + (pk ? '' : 'p ') + 'block" type="submit" id="ugo">' + ic('unlock') + esc(t('Open the safe')) + '</button></form></section>' + quick();
    $('#uf').onsubmit = async (e) => { e.preventDefault(); const go = $('#ugo'), er = $('#uerr'); go.disabled = true; go.innerHTML = '<span class="spin"></span>' + esc(t('Opening…'));
      try { await Aw.unlock($('#up').value); shell(); route(); } catch (x) { er.textContent = x.message === 'wrong_pass' ? t('That passphrase does not open this safe.') : t('Could not open the safe.'); go.disabled = false; go.innerHTML = ic('unlock') + esc(t('Open the safe')); $('#up').select(); } };
    const pb = $('#pku'); if (pb) pb.onclick = async () => { try { await Aw.unlockPasskey(); shell(); route(); } catch (x) { $('#uerr').textContent = t('The passkey did not open the safe. Use your passphrase.'); } };
    if (!pk) setTimeout(() => { const u = $('#up'); if (u) u.focus(); }, 50);
  }

  /* ---------- views: one document ---------- */
  VIEWS.doc = async (main, [id]) => {
    if (!Aw.isOpen()) return VIEWS.wallet(main);
    const d = VS.docs.find((x) => x.id === id); if (!d) { location.hash = '#/wallet'; return; }
    const k = KINDS[d.kind] || KINDS.other, st = Aw.status(d), lead = d.lead || k.lead;
    const opens = d.expiry ? iso(new Date(parseISO(d.expiry).getTime() - lead * DAY)) : null;
    const tl = d.expiry ? [[opens, t('Renewal window opens ({0} before)', span(lead))], [d.expiry, t('Expires')]] : [];
    const rows = [['Holder', holderOf(d)], ['Surname', d.surname], ['Given names', d.given], ['Number', d.number ? '<span class="mono ltr" id="numv">' + esc(maskNum(d.number)) + '</span> <button class="btn ghost sm" type="button" id="shown" aria-pressed="false">' + ic('eye') + esc(t('Show')) + '</button>' : ''], ['Nationality', d.nationality], ['Country', d.country], ['Date of birth', d.birth ? Aw.fdate(d.birth) : ''], ['Expires', d.expiry ? Aw.fdate(d.expiry) : ''], ['Note', d.note]].filter((r) => r[1]);
    main.innerHTML = '<a class="back" href="#/wallet">' + ic('back') + esc(t('My papers')) + '</a>' +
      '<div class="grid2"><div>' + dcard(d) + '<div class="row" style="margin-top:12px">' + statusChip(d) + (d.sample ? '<span class="chip">' + esc(t('Sample')) + '</span>' : '') + (d.verified ? '<span class="chip ok">' + ic('check') + esc(t('Read by camera, check digits OK')) + '</span>' : '') + '</div></div>' +
      '<section class="card"><h2>' + esc(Aw.kindName(d.kind)) + '</h2><dl class="dl">' + rows.map(([a, b]) => '<dt>' + esc(t(a)) + '</dt><dd>' + (a === 'Number' ? b : esc(b)) + '</dd>').join('') + '</dl></section></div>' +
      (tl.length ? '<section class="card" style="margin-top:16px"><h2>' + esc(t('Timeline')) + '</h2><ol class="tl">' + tl.map(([dt, l]) => { const n = daysTo(dt); return '<li class="' + (n < 0 ? 'past' : n <= 0 ? 'now' : '') + '"><b>' + esc(Aw.fdate(dt)) + '</b> · ' + esc(l) + '<div class="mute small">' + esc(n < 0 ? t('{0} ago', span(n)) : n === 0 ? t('Today') : t('in {0}', span(n))) + '</div></li>'; }).join('') + '</ol>' +
        '<h3 style="margin-top:8px">' + esc(t('Remind me')) + '</h3><p class="mute small">' + esc(t('The calendar event says which paper and whose, never its number.')) + '</p><div class="acts">' + calButtons() + '</div></section>' : '') +
      (k.guide ? '<a class="gitem" style="margin-top:16px" href="#/guide/' + k.guide + '"><span class="gico">' + ic('guide') + '</span><span><b>' + esc(t('How to renew it')) + '</b><small>' + esc(t('Step by step, with the documents to bring and the official sources.')) + '</small></span></a>' : '') +
      '<section class="card" style="margin-top:16px"><div class="sec" style="margin:0 0 10px"><h2>' + esc(t('Scanned pages')) + '</h2><a class="btn sm" href="#/scan?doc=' + esc(d.id) + '">' + ic('scan') + esc(t('Scan pages')) + '</a></div>' +
      ((d.pages || []).length ? '<div class="pages" id="pgs"></div><div class="btns" style="margin-top:10px"><button class="btn sm" type="button" id="pdfb">' + ic('pdf') + esc(t('Download as PDF')) + '</button></div>' : '<p class="mute">' + esc(t('No pages yet. Scan the photo page to keep a clean copy in your safe, encrypted.')) + '</p>') + '</section>' +
      '<div class="btns" style="margin-top:16px"><a class="btn" href="#/edit/' + esc(d.id) + '">' + ic('edit') + esc(t('Edit')) + '</a><button class="btn danger" type="button" id="delb">' + ic('trash') + esc(t('Delete')) + '</button></div>';
    const sn = $('#shown'); if (sn) sn.onclick = () => { const on = sn.getAttribute('aria-pressed') !== 'true'; sn.setAttribute('aria-pressed', on); $('#numv').textContent = on ? d.number : maskNum(d.number); sn.lastChild.textContent = on ? t('Hide') : t('Show'); };
    bindCal(main, [d]);
    $('#delb').onclick = async () => { if (await Aw.confirm(t('Delete this paper?'), t('It and its scanned pages are removed from your safe. This cannot be undone.'), t('Delete'), true)) { await Aw.deleteDoc(d.id); location.hash = '#/wallet'; Aw.toast(t('Deleted.')); } };
    if ((d.pages || []).length) {
      const box = $('#pgs'); for (const p of d.pages) { const b = await Aw.loadPage(p.id); if (b) { const im = new Image(); im.alt = t('Page {0}', d.pages.indexOf(p) + 1); im.src = Aw.blobURL(b); box.appendChild(im); } }
      $('#pdfb').onclick = async () => { const pages = []; for (const p of d.pages) { const b = await Aw.loadPage(p.id); if (b) pages.push({ jpeg: b, w: p.w, h: p.h }); } const pdf = AwPDF.make(pages, { title: Aw.kindName(d.kind) + ' · ' + holderOf(d) }); Aw.download(new Blob([pdf], { type: 'application/pdf' }), AwPDF.fileName(t(k.n).replace(/\(.*\)/, ''), d.surname, d.given)); };
    }
  };
  const calButtons = () => [['g', 'calendar', 'Google Calendar'], ['o', 'mail', 'Outlook'], ['w', 'mail', 'Outlook (work)'], ['i', 'download', 'Phone calendar (.ics)']].map(([k, i, l]) => '<button class="btn" type="button" data-cal="' + k + '">' + ic(i) + '<span>' + esc(t(l)) + '</span></button>').join('');
  function events(docs) {
    const out = []; for (const d of docs) { if (!d.expiry) continue; const k = KINDS[d.kind] || KINDS.other, lead = d.lead || k.lead, name = Aw.kindName(d.kind) + ' · ' + holderOf(d);
      const opens = iso(new Date(parseISO(d.expiry).getTime() - lead * DAY)); const note = t('Reminder from Awraqi. Open the app for the checklist and the official sources.');
      if (daysTo(opens) >= 0) out.push({ uid: d.id + '-open', date: opens, title: t('{0}: time to renew', name), note, alarmDays: [1, 0] });
      if (daysTo(d.expiry) >= 0) out.push({ uid: d.id + '-exp', date: d.expiry, title: t('{0}: expires today', name), note, alarmDays: [7, 1] }); }
    return out;
  }
  function bindCal(root, docs) {
    $$('[data-cal]', root).forEach((b) => { b.onclick = () => { const ev = events(docs); if (!ev.length) { Aw.toast(t('Nothing ahead to remind: the dates have passed.')); return; } const k = b.dataset.cal;
      if (k === 'i') { Aw.download(new Blob([AwLinks.ics(ev, t('Awraqi'))], { type: 'text/calendar;charset=utf-8' }), 'awraqi-reminders.ics'); Aw.toast(t('Open the file to add the reminders. Alarms ring the day before and on the day.')); return; }
      if (ev.length > 1 && docs.length > 1) { Aw.toast(t('Google and Outlook take one event at a time: use the phone calendar file for all of them.')); }
      const n = docs.length === 1 && b.dataset.n === '1' && ev[1] ? 1 : 0; // one paper: the first tap adds the first date, the next tap the second
      Aw.open(k === 'g' ? AwLinks.google(ev[n]) : AwLinks.outlook(ev[n], k === 'w')); if (!n && ev[1] && docs.length === 1) setTimeout(() => Aw.toast(t('Added the first date. Tap again after saving it for the second.')), 600); b.dataset.n = n ? '0' : '1'; }; });
  }
  function calSheet(docs) { const sh = Aw.sheet(t('All reminders to my calendar'), '<p class="mute">' + esc(t('{0} dates ahead for {1} papers. The phone calendar file adds them all at once, with alarms.', events(docs).length, docs.length)) + '</p><div class="acts">' + calButtons() + '</div>'); bindCal(sh.el, docs); }

  /* ---------- views: add / edit a document ---------- */
  VIEWS.add = async (main) => {
    if (!Aw.isOpen()) return VIEWS.wallet(main);
    main.innerHTML = '<a class="back" href="#/wallet">' + ic('back') + esc(t('My papers')) + '</a><h1>' + esc(t('Add a paper')) + '</h1><p class="mute">' + esc(t('Which paper is it?')) + '</p><div class="glist">' +
      Object.keys(KINDS).map((k) => '<a class="gitem" href="#/edit/new?kind=' + k + '"><span class="gico">' + ic(KINDS[k].i) + '</span><span><b>' + esc(Aw.kindName(k)) + '</b><small>' + esc(KINDS[k].mrz ? t('Scan the code or type it') : t('Type the dates')) + (KINDS[k].hint ? ' · ' + esc(KINDS[k].hint) : '') + '</small></span></a>').join('') + '</div>';
  };
  VIEWS.edit = async (main, [id], q) => {
    if (!Aw.isOpen()) return VIEWS.wallet(main);
    const isNew = id === 'new'; const d = isNew ? { id: 'd' + Aw.uid(), kind: own(KINDS, q.get('kind')) ? q.get('kind') : 'passport' } : Object.assign({}, VS.docs.find((x) => x.id === id));
    if (!d.kind) { location.hash = '#/wallet'; return; }
    if (Aw._prefill && Aw._prefill.id === 'new') { Object.assign(d, Aw._prefill.f, { id: d.id }); Aw._prefill = null; }
    const k = KINDS[d.kind];
    const f = (key, label, type, extra) => '<div class="fld"><label class="f" for="f-' + key + '">' + esc(t(label)) + (extra && extra.opt ? ' <small>' + esc(t('(optional)')) + '</small>' : '') + '</label><input class="in' + ((d.fix || []).includes(key) ? ' fix' : '') + '" id="f-' + key + '" name="' + key + '" type="' + (type || 'text') + '" value="' + esc(d[key] || '') + '"' + (extra && extra.ltr ? ' dir="ltr"' : '') + (extra && extra.ac ? ' autocomplete="' + extra.ac + '"' : ' autocomplete="off"') + (extra && extra.up ? ' autocapitalize="characters"' : '') + '>' + ((d.fix || []).includes(key) ? '<div class="hint" style="color:var(--warn)">' + esc(t('Corrected from the camera reading: please check.')) + '</div>' : '') + '</div>';
    main.innerHTML = '<a class="back" href="' + (isNew ? '#/add' : '#/doc/' + esc(d.id)) + '">' + ic('back') + esc(t('Back')) + '</a><h1>' + esc(isNew ? Aw.kindName(d.kind) : t('Edit')) + '</h1>' +
      (k.mrz ? '<div class="card" style="margin-bottom:16px"><div class="row nw"><span class="gico">' + ic('camera') + '</span><div class="grow"><b>' + esc(t('Read it with the camera')) + '</b><div class="mute small">' + esc(t('Point at the 2 or 3 lines with <<< at the bottom of the photo page. It runs on this phone; the picture is not kept.')) + '</div></div></div><div class="btns" style="margin-top:12px"><button class="btn p" type="button" id="mrzc">' + ic('scan') + esc(t('Scan the code')) + '</button><button class="btn" type="button" id="mrzt">' + ic('edit') + esc(t('Paste the lines')) + '</button></div></div>' : '') +
      '<form id="ef" class="card" novalidate><div class="fgrid">' + f('holder', 'Whose paper? (a first name or “Me”)', 'text', { ac: 'off' }) + (d.kind === 'other' || d.kind === 'residence' ? f('label', 'Name of the paper', 'text', { opt: 1 }) : '<div></div>') +
      f('surname', 'Surname', 'text', { opt: 1, up: 1 }) + f('given', 'Given names', 'text', { opt: 1, up: 1 }) + f('number', 'Document number', 'text', { opt: 1, ltr: 1, up: 1 }) + (d.kind === 'residence' ? f('country', 'Country', 'text', { opt: 1 }) : f('nationality', 'Nationality (3 letters)', 'text', { opt: 1, ltr: 1, up: 1 })) +
      f('birth', 'Date of birth', 'date', { opt: 1 }) + f('expiry', 'Expiry date', 'date') +
      '<div class="fld"><label class="f" for="f-lead">' + esc(t('Start reminding me')) + '</label><select class="in" id="f-lead" name="lead">' + [14, 30, 60, 90, 120, 180, 270].map((n) => '<option value="' + n + '"' + ((d.lead || k.lead) === n ? ' selected' : '') + '>' + esc(t('{0} before', span(n))) + '</option>').join('') + '</select></div>' +
      f('note', 'Note', 'text', { opt: 1 }) + '</div>' +
      (d.mrz ? '<div class="fld"><div class="f">' + esc(t('Code read by the camera')) + '</div><div class="mrzbox" aria-label="MRZ">' + esc(d.mrz.join('\n')) + '</div></div>' : '') +
      '<div class="err" id="eerr" role="alert"></div><div class="btns"><button class="btn p" type="submit">' + ic('check') + esc(t('Save in my safe')) + '</button></div><p class="hint">' + ic('lock', 'sm') + ' ' + esc(t('Saved encrypted on this phone only.')) + '</p></form>';
    const form = $('#ef');
    form.onsubmit = async (e) => { e.preventDefault(); const fd = new FormData(form); const o = Object.assign({}, d); for (const [kk, v] of fd.entries()) o[kk] = String(v).trim(); o.lead = +o.lead || k.lead; delete o.fix;
      if (o.number) o.number = o.number.toUpperCase().replace(/\s+/g, ''); if (o.nationality) o.nationality = o.nationality.toUpperCase().slice(0, 3);
      if (!o.expiry && d.kind !== 'other') { $('#eerr').textContent = t('Add the expiry date: it is what the reminders use.'); $('#f-expiry').focus(); return; }
      if (o.expiry && !parseISO(o.expiry)) { $('#eerr').textContent = t('That date does not look right.'); return; }
      await Aw.saveDoc(o); location.hash = '#/doc/' + o.id; Aw.toast(t('Saved in your safe.')); };
    const fill = (r) => { const map = { surname: r.surname, given: r.given, number: r.number, nationality: r.nationality, birth: r.birth, expiry: r.expiry }; for (const kk in map) { const el = $('#f-' + kk); if (el && map[kk]) { el.value = map[kk]; el.classList.toggle('fix', (r.repairedFields || []).includes(kk)); } } d.mrz = r.lines; d.verified = r.valid; d.sex = r.sex; d.issuer = r.issuer; if (r.kind === 'visa' && d.kind !== 'visa') Aw.toast(t('This looks like a visa.'));
      if (d.kind === 'cnibe' && r.issuer && r.issuer !== 'DZA') Aw.toast(t('This card was not issued by Algeria: check the type.')); Aw.toast(r.valid ? t('Read. The check digits match: please confirm and save.') : t('Read, but some check digits do not match: correct the fields in yellow.')); $('#f-expiry').focus(); };
    const mc = $('#mrzc'); if (mc) mc.onclick = () => Aw.mrzSheet(fill);
    const mt = $('#mrzt'); if (mt) mt.onclick = () => pasteSheet(fill);
  };
  function pasteSheet(fill) {
    const sh = Aw.sheet(t('Paste the lines'), '<p class="mute">' + esc(t('Type or paste the 2 or 3 lines at the bottom of the photo page, exactly, with the < signs.')) + '</p><textarea class="in mono" id="mz" dir="ltr" rows="4" spellcheck="false" autocapitalize="characters" autofocus placeholder="P&lt;DZA…"></textarea><div class="err" id="mze" role="alert"></div><button class="btn p block" type="button" id="mzg" style="margin-top:12px">' + ic('check') + esc(t('Read the lines')) + '</button>');
    $('#mzg', sh.el).onclick = () => { const r = AwMRZ.parse($('#mz', sh.el).value); if (!r.ok) { $('#mze', sh.el).textContent = t('These do not look like passport or ID card lines.'); return; } sh.close(); fill(r); };
  }

  /* ---------- views: safe (settings) ---------- */
  VIEWS.safe = async (main) => {
    const p = S.prefs(); const pkOK = Aw.isOpen() && (await Aw.passkeyOK()); const pks = (VS.meta && VS.meta.passkeys) || [];
    main.innerHTML = '<span class="kicker">' + esc(t('Safe')) + '</span><h1>' + esc(t('Safe and settings')) + '</h1>' +
      '<section class="card stack"><h2>' + esc(t('Your safe')) + '</h2>' +
      (!Aw.hasVault() ? '<p class="mute">' + esc(t('No safe yet on this phone.')) + '</p><div class="btns"><a class="btn p" href="#/wallet">' + ic('lock') + esc(t('Create my safe')) + '</a><button class="btn" type="button" id="imp">' + ic('upload') + esc(t('Restore a backup')) + '</button></div>' :
        !Aw.isOpen() ? '<p class="mute">' + esc(t('Locked.')) + '</p><div class="btns"><a class="btn p" href="#/wallet">' + ic('unlock') + esc(t('Open the safe')) + '</a><button class="btn" type="button" id="imp">' + ic('upload') + esc(t('Restore a backup')) + '</button></div>' :
          '<div class="note ok">' + ic('lock') + '<div>' + esc(t('Open. {0} papers, encrypted with AES-256-GCM. Locks itself after 10 minutes without use.', VS.docs.length)) + '</div></div>' +
          '<div class="acts"><button class="btn" type="button" id="exp">' + ic('download') + esc(t('Export a backup')) + '</button><button class="btn" type="button" id="imp">' + ic('upload') + esc(t('Restore a backup')) + '</button><button class="btn" type="button" id="chp">' + ic('key') + esc(t('Change passphrase')) + '</button>' +
          (pkOK ? '<button class="btn" type="button" id="apk">' + ic('finger') + esc(pks.length ? t('Add another passkey') : t('Open with face or fingerprint')) + '</button>' : '') + '<button class="btn" type="button" id="lk">' + ic('lock') + esc(t('Lock now')) + '</button></div>' +
          (pks.length ? '<p class="mute small">' + esc(t('{0} passkey(s) can open this safe on this phone.', pks.length)) + '</p>' : '') +
          '<p class="hint">' + esc(t('The backup file is encrypted with your passphrase. Keep it in your own cloud or email it to yourself: without the passphrase it is unreadable.')) + '</p>') +
      (Aw.hasVault() ? '<button class="btn danger" type="button" id="wipe">' + ic('trash') + esc(t('Delete the safe from this phone')) + '</button>' : '') + '</section>' +
      '<section class="card stack" style="margin-top:16px"><h2>' + esc(t('Display')) + '</h2><div><div class="f" id="th-l">' + esc(t('Theme')) + '</div><div class="seg" role="group" aria-labelledby="th-l">' + [['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']].map(([v, l]) => '<button type="button" data-th="' + v + '" aria-pressed="' + ((p.theme || 'auto') === v) + '">' + esc(t(l)) + '</button>').join('') + '</div></div>' +
      '<div><div class="f" id="lg-l">' + esc(t('Language')) + '</div><div class="seg" role="group" aria-labelledby="lg-l">' + [['ar', 'العربية'], ['fr', 'Français'], ['en', 'English']].map(([v, l]) => '<button type="button" data-lg="' + v + '" lang="' + v + '" aria-pressed="' + (Aw.lang === v) + '">' + l + '</button>').join('') + '</div></div></section>' +
      '<section class="card stack" style="margin-top:16px"><h2>' + esc(t('About Awraqi')) + '</h2><p>' + esc(t('Awraqi is made by Auress Labs. It is not a government service and does not speak for any consulate: always check with yours before you go.')) + '</p>' +
      '<div class="btns"><a class="btn" href="../">' + ic('info') + esc(t('About the app')) + '</a><a class="btn" href="/privacy/awraqi/">' + ic('shield') + esc(t('Privacy notice')) + '</a><a class="btn" href="#/news">' + ic('news') + esc(t('What changed')) + '</a></div>' +
      '<p class="lic">' + esc(t('Camera reading: Tesseract (Apache 2.0) through tesseract.js. Map: Leaflet (BSD-2) and © OpenStreetMap contributors (ODbL). Version {0}.', Aw.VERSION)) + '</p></section>';
    $$('[data-th]').forEach((b) => { b.onclick = () => { S.setPref('theme', b.dataset.th); applyTheme(); route(); }; });
    $$('[data-lg]').forEach((b) => { b.onclick = () => Aw.setLang(b.dataset.lg); });
    const on = (id, fn) => { const b = $('#' + id); if (b) b.onclick = fn; };
    on('lk', () => { Aw.lock(); Aw.toast(t('Safe locked.')); });
    on('exp', async () => { const recs = await S.all('recs'), bins = await S.all('bins'); Aw.download(new Blob([V.exportFile(VS.meta, recs, bins)], { type: 'application/json' }), 'awraqi-backup-' + iso(today()) + '.awraqi'); Aw.toast(t('Backup saved. It opens only with your passphrase.')); });
    on('imp', importSheet);
    on('chp', () => { const sh = Aw.sheet(t('Change passphrase'), '<form id="cpf" novalidate><div class="fld"><label class="f" for="pw0">' + esc(t('Current passphrase')) + '</label><input class="in" id="pw0" type="password" autocomplete="current-password" required></div>' + passFields(true) + '<div class="err" id="cpe" role="alert"></div><button class="btn p block" type="submit">' + ic('key') + esc(t('Change it')) + '</button></form>'); bindMeter(sh.el);
      $('#cpf', sh.el).onsubmit = async (e) => { e.preventDefault(); const a = $('#pw1', sh.el).value; if (a.length < 8) { $('#cpe', sh.el).textContent = t('Use at least 8 characters.'); return; } if (a !== $('#pw2', sh.el).value) { $('#cpe', sh.el).textContent = t('The two passphrases are different.'); return; } const er = $('#cpe', sh.el); try { await V.unlock(VS.meta, $('#pw0', sh.el).value); } catch (x) { er.textContent = t('That is not your current passphrase.'); $('#pw0', sh.el).focus(); return; } await Aw.saveMeta(await V.rekey(VS.meta, VS.dek, a)); sh.close(); Aw.toast(t('Passphrase changed. Make a new backup: old backups still open with the old one.')); }; });
    on('apk', async () => { try { await Aw.addPasskey(); Aw.toast(t('Done. Next time, open the safe with your face or fingerprint.')); route(); } catch (e) { Aw.toast(e && e.message === 'no_prf' ? t('This phone’s passkeys cannot unlock a safe yet. Keep using your passphrase.') : t('The passkey was not added.')); } });
    on('wipe', async () => { if (await Aw.confirm(t('Delete the safe?'), t('Every paper and scanned page in it is erased from this phone. Only a backup file can bring them back.'), t('Delete everything'), true)) { await S.clear(); VS.meta = null; VS.dek = null; VS.docs = []; shell(); location.hash = '#/wallet'; route(); Aw.toast(t('The safe was deleted.')); } });
  };
  function importSheet() {
    const sh = Aw.sheet(t('Restore a backup'), '<form id="imf" novalidate><div class="fld"><label class="f" for="imfile">' + esc(t('Backup file (.awraqi)')) + '</label><input class="in" id="imfile" type="file" accept=".awraqi,application/json" required></div><div class="fld"><label class="f" for="impw">' + esc(t('Its passphrase')) + '</label><input class="in" id="impw" type="password" autocomplete="current-password" required></div>' +
      (Aw.hasVault() ? '<div class="note warn" style="margin-bottom:12px">' + ic('alert') + '<div>' + esc(t('The backup replaces the safe now on this phone.')) + '</div></div>' : '') + '<div class="err" id="ime" role="alert"></div><button class="btn p block" type="submit" id="img">' + ic('upload') + esc(t('Restore')) + '</button></form>');
    $('#imf', sh.el).onsubmit = async (e) => { e.preventDefault(); const file = $('#imfile', sh.el).files[0], er = $('#ime', sh.el); if (!file) { er.textContent = t('Choose the backup file.'); return; } if (file.size > 200 * 1024 * 1024) { er.textContent = t('This is not an Awraqi backup file.'); return; } const go = $('#img', sh.el); go.disabled = true;
      try { const r = await V.importFile(await file.text(), $('#impw', sh.el).value); await S.replaceAll(r.meta, r.recs, r.bins); VS.meta = r.meta; await Aw.unlockWith(r.dek); sh.close(); shell(); location.hash = '#/wallet'; route(); Aw.toast(t('Backup restored.')); }
      catch (x) { er.textContent = x.message === 'wrong_pass' ? t('That passphrase does not open this backup.') : x.message === 'bad_record' ? t('This backup is damaged; nothing was changed.') : t('This is not an Awraqi backup file.'); go.disabled = false; } };
  }

  /* ---------- start ---------- */
  Aw.start = async () => {
    applyTheme(); await loadMeta(); shell(); Aw._navFocus = false; route();
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
  };
})();
