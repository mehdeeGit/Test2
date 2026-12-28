/* Auress Labs Business kit: i18n (English, Arabic, French), UI helpers, API client, images, QR codes,
   time zones and the Pro upgrade sheet. No secrets here: owner keys live only on the owner's device. */
(function () {
  'use strict';
  const B = (window.B = {});
  B.$ = (s, r) => (r || document).querySelector(s);
  B.$$ = (s, r) => [...(r || document).querySelectorAll(s)];
  B.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const esc = B.esc;
  B.get = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  B.set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  B.del = (k) => { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } };
  B.uid = () => Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 6);

  /* ---------- i18n: rows "English|Arabic|French" ---------- */
  const LANGS = ['en', 'ar', 'fr'];
  const DICT = {};
  B.words = (rows) => rows.trim().split('\n').forEach((r) => { const p = r.split('|'); if (p.length >= 3) DICT[p[0].trim()] = [p[0].trim(), p[1].trim(), p[2].trim()]; });
  B.lang = (() => { const q = new URLSearchParams(location.search).get('lang'); if (LANGS.includes(q)) return q; const s = B.get('auress.biz.lang', null); if (LANGS.includes(s)) return s; const n = (navigator.language || 'en').slice(0, 2); return LANGS.includes(n) ? n : 'en'; })();
  B.t = (s, ...a) => { const r = DICT[s]; let o = r ? r[LANGS.indexOf(B.lang)] || s : s; return a.length ? o.replace(/\{(\d)\}/g, (m, i) => (+i < a.length ? String(a[+i]) : m)) : o; }; // one pass: a name that contains {1} is never filled in again
  B.inLang = (l, fn) => { const o = B.lang; B.lang = LANGS.includes(l) ? l : o; try { return fn(); } finally { B.lang = o; } }; // write a message in another language (e.g. the family's)
  B.applyLang = () => { document.documentElement.lang = B.lang; document.documentElement.dir = B.lang === 'ar' ? 'rtl' : 'ltr'; };
  B.setLang = (l, keep) => { B.lang = l; if (!keep) B.set('auress.biz.lang', l); B.applyLang(); if (B.onLang) B.onLang(); };
  B.langSelect = () => '<select class="lang" aria-label="Language · اللغة · Langue" data-act="lang">' + [['en', 'English'], ['ar', 'العربية'], ['fr', 'Français']].map(([v, l]) => '<option value="' + v + '"' + (v === B.lang ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>';
  const loc = () => ({ en: 'en-GB', ar: 'ar-QA-u-nu-latn', fr: 'fr-FR' }[B.lang]);

  /* ---------- money: integer cents only ---------- */
  B.CURRENCIES = ['QAR', 'SAR', 'AED', 'KWD', 'BHD', 'OMR', 'EGP', 'JOD', 'MAD', 'DZD', 'TND', 'USD', 'EUR', 'GBP'];
  B.dec = (cur) => (['KWD', 'BHD', 'OMR', 'JOD', 'TND'].includes(cur) ? 3 : 2);
  B.money = (cents, cur) => {
    cur = cur || 'QAR'; const v = (cents || 0) / 100;
    try { return new Intl.NumberFormat(loc(), { style: 'currency', currency: cur, minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 }).format(v); } catch (e) { return cur + ' ' + v.toFixed(2); }
  };
  B.cents = (s) => { const n = parseFloat(String(s == null ? '' : s).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(',', '.').replace(/[^\d.-]/g, '')); return Number.isFinite(n) ? Math.round(n * 100) : 0; };
  B.plain = (cents) => ((cents || 0) / 100).toFixed(2).replace(/\.00$/, '');

  /* ---------- dates and time zones (business time, not the visitor's) ---------- */
  const partsCache = {};
  const fmtParts = (tz) => (partsCache[tz] = partsCache[tz] || new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short' }));
  B.zparts = (ms, tz) => { const o = {}; fmtParts(tz).formatToParts(new Date(ms)).forEach((p) => { o[p.type] = p.value; }); return { y: +o.year, m: +o.month, d: +o.day, hh: +o.hour % 24, mm: +o.minute, dow: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday), iso: o.year + '-' + o.month + '-' + o.day }; };
  B.zepoch = (iso, hhmm, tz) => { // local business date + time -> epoch ms
    const [y, m, d] = iso.split('-').map(Number); const [hh, mm] = hhmm.split(':').map(Number);
    let guess = Date.UTC(y, m - 1, d, hh, mm);
    for (let i = 0; i < 2; i++) { const p = B.zparts(guess, tz); const diff = Date.UTC(p.y, p.m - 1, p.d, p.hh, p.mm) - Date.UTC(y, m - 1, d, hh, mm); guess -= diff; }
    return guess;
  };
  B.addDays = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1, d + n)); return t.toISOString().slice(0, 10); };
  B.fmtDate = (ms, opt, tz) => new Intl.DateTimeFormat(loc(), Object.assign({ weekday: 'short', day: 'numeric', month: 'short' }, opt || {}, tz ? { timeZone: tz } : {})).format(new Date(ms));
  B.fmtTime = (ms, tz) => new Intl.DateTimeFormat(loc(), Object.assign({ hour: 'numeric', minute: '2-digit' }, tz ? { timeZone: tz } : {})).format(new Date(ms));
  B.dayName = (dow, long) => new Intl.DateTimeFormat(loc(), { weekday: long ? 'long' : 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2023, 0, 1 + dow)));
  B.ago = (ms) => { const s = (Date.now() - ms) / 1000; if (s < 60) return B.t('just now'); if (s < 3600) return B.t('{0} min ago', Math.round(s / 60)); if (s < 86400) return B.t('{0} h ago', Math.round(s / 3600)); return B.fmtDate(ms); };
  B.tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Qatar'; } catch (e) { return 'Asia/Qatar'; } };

  /* ---------- phones and WhatsApp ---------- */
  B.CODES = [['974', 'QA', '🇶🇦'], ['966', 'SA', '🇸🇦'], ['971', 'AE', '🇦🇪'], ['965', 'KW', '🇰🇼'], ['973', 'BH', '🇧🇭'], ['968', 'OM', '🇴🇲'], ['20', 'EG', '🇪🇬'], ['962', 'JO', '🇯🇴'], ['961', 'LB', '🇱🇧'], ['212', 'MA', '🇲🇦'], ['213', 'DZ', '🇩🇿'], ['216', 'TN', '🇹🇳'], ['33', 'FR', '🇫🇷'], ['44', 'GB', '🇬🇧'], ['1', 'US', '🇺🇸'], ['91', 'IN', '🇮🇳'], ['92', 'PK', '🇵🇰'], ['63', 'PH', '🇵🇭'], ['977', 'NP', '🇳🇵'], ['880', 'BD', '🇧🇩']];
  B.phoneInput = (name, value, code) => { value = String(value || '').replace(/\D/g, ''); let cc = code || '974'; const m = B.CODES.find((c) => value.startsWith(c[0]) && value.length > c[0].length + 6); if (m) { cc = m[0]; value = value.slice(cc.length); }
    return '<div class="row" style="gap:8px"><select class="in" style="width:auto;flex:none" name="' + name + '_cc" aria-label="' + esc(B.t('Country code')) + '">' + B.CODES.map((c) => '<option value="' + c[0] + '"' + (c[0] === cc ? ' selected' : '') + '>' + c[2] + ' +' + c[0] + '</option>').join('') + '</select><input class="in" name="' + name + '" inputmode="tel" autocomplete="tel" dir="ltr" value="' + esc(value) + '" placeholder="5555 1234"></div>'; };
  B.phoneFrom = (form, name) => { const cc = (form[name + '_cc'] || {}).value || ''; let v = String(form[name].value || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '').replace(/^0+/, ''); if (!v) return ''; if (v.startsWith(cc) && v.length > cc.length + 6) return v; return cc + v; };
  B.prettyPhone = (p) => (p ? '+' + p : '');
  // canvas pictures draw with the page's fonts only once they are loaded: wait for both Readex files (1.5 s at most; offline
  // the service worker serves them, and without them the picture simply uses the phone's font)
  B.fontsReady = () => (document.fonts && document.fonts.load ? Promise.race([
    Promise.all([document.fonts.load('600 20px "Readex Pro"', 'Aa'), document.fonts.load('600 20px "Readex Pro Arabic"', '\u0639')]).catch(() => { }),
    new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve());
  B.wa = (phone, text) => 'https://wa.me/' + String(phone || '').replace(/\D/g, '') + '?text=' + encodeURIComponent(text);
  B.openWa = (phone, text) => { window.open(B.wa(phone, text), '_blank', 'noopener'); };

  /* ---------- UI ---------- */
  let toastT = 0;
  B.toast = (msg, bad) => { B.$$('.toast').forEach((x) => x.remove()); clearTimeout(toastT); const d = document.createElement('div'); d.className = 'toast' + (bad ? ' bad' : ''); d.setAttribute('role', 'status'); d.textContent = msg; document.body.appendChild(d); toastT = setTimeout(() => d.remove(), bad ? 4200 : 2600); };
  B.sheet = (html, opt) => {
    B.close(); const bg = document.createElement('div'); bg.className = 'sheet-bg'; bg.id = 'sheet';
    bg.innerHTML = '<div class="sheet' + (opt && opt.wide ? ' wide' : '') + '" role="dialog" aria-modal="true"><div class="grab"></div>' + html + '</div>';
    bg.addEventListener('click', (e) => { if (e.target === bg && !(opt && opt.sticky)) B.close(); });
    document.body.appendChild(bg); document.body.style.overflow = 'hidden';
    const f = bg.querySelector('[autofocus]'); if (f && matchMedia('(min-width:700px)').matches) setTimeout(() => f.focus(), 50);
    return bg.firstElementChild;
  };
  B.close = () => { const s = B.$('#sheet'); if (s) s.remove(); document.body.style.overflow = ''; };
  // No inline handlers (the pages' CSP allows no inline script): markup says what it wants with data-act / data-nosubmit,
  // and these three listeners do it, for anything rendered now or later.
  document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'reload') location.reload(); else if (a.dataset.act === 'close') B.close(); });
  document.addEventListener('change', (e) => { const a = e.target; if (a && a.dataset && a.dataset.act === 'lang') B.setLang(a.value); });
  document.addEventListener('submit', (e) => { if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-nosubmit')) e.preventDefault(); }, true);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') B.close(); });
  B.confirm = (title, text, ok, danger) => new Promise((res) => {
    const s = B.sheet('<h2>' + esc(title) + '</h2><p class="mute">' + esc(text || '') + '</p><div class="btns"><button class="btn" data-x="0">' + esc(B.t('Cancel')) + '</button><button class="btn p" data-x="1"' + (danger ? ' style="background:var(--bad);border-color:var(--bad)"' : '') + '>' + esc(ok || B.t('OK')) + '</button></div>');
    s.querySelectorAll('[data-x]').forEach((b) => { b.onclick = () => { B.close(); res(b.dataset.x === '1'); }; });
  });
  B.copy = async (text) => { try { await navigator.clipboard.writeText(text); B.toast(B.t('Copied')); } catch (e) { prompt(B.t('Copy this link'), text); } };
  B.share = async (title, text, url) => { if (navigator.share) { try { await navigator.share({ title, text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } } B.copy(url || text); };
  B.formData = (form) => { const o = {}; new FormData(form).forEach((v, k) => { o[k] = v; }); B.$$('input[type=checkbox]', form).forEach((c) => { if (c.name) o[c.name] = c.checked; }); return o; };

  /* ---------- icons (simple 24px line icons) ---------- */
  const P = {
    home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', inbox: 'M3 13h5l1.5 3h5L16 13h5M5 5h14l2 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6z',
    cal: 'M4 6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 10h16M8 3v4M16 3v4', list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
    gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
    share: 'M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13', plus: 'M12 5v14M5 12h14', check: 'M5 12.5l4.5 4.5L19 7', x: 'M6 6l12 12M18 6 6 18',
    qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2M14 18h2v2M18 18h2v2h-2', img: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15 9.5h.01',
    trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3', edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0', users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M22 21a7 7 0 0 0-4-6.3',
    store: 'M4 9l1.5-5h13L20 9M4 9h16M4 9v11h16V9M9 20v-6h6v6M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 9', file: 'M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h5',
    copy: 'M8 8h12v12H8zM16 8V4H4v12h4', link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1', eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    print: 'M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z', chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2', down: 'M12 3v13M6 11l6 6 6-6M4 21h16', back: 'M15 18l-6-6 6-6', chev: 'M9 6l6 6-6 6',
    wa: 'M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3zM8.5 8.5c.2-.5.6-.5.9-.5h.5c.2 0 .4.1.5.4l.7 1.6c.1.2 0 .5-.1.6l-.5.6c-.1.1-.2.3 0 .5.6 1 1.4 1.8 2.5 2.3.2.1.4.1.5-.1l.7-.8c.1-.2.4-.2.6-.1l1.6.8c.2.1.3.3.3.5 0 .5-.2 1.1-.7 1.4-.6.4-1.4.6-2.4.3-2-.6-4.3-2.6-5-4.6-.3-1-.2-1.8 0-2.5z',
    bell: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4', star: 'M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.3l1-6.2L3 9.7l6.2-.9z', cart: 'M3 4h2l2.4 11h11L21 7H6.2M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM18 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
    pin: 'M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
    money: 'M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 9v.01M18 15v.01', send: 'M22 2 11 13M22 2l-7 20-4-9-9-4z', kbd: 'M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M19 10h.01M7 14h10', heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z', lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
  };
  B.icon = (n, cls) => '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (P[n] || '') + '"/></svg>';

  /* ---------- API ---------- */
  B.api = async (method, path, body, key) => {
    const h = { accept: 'application/json' }; if (body) h['content-type'] = 'application/json'; if (key) h['x-owner-key'] = key;
    const at = window.AuressGate && window.AuressGate.token; if (at) h['x-al-token'] = at; // AuressLabs sign-in (owner requests)
    let r; try { r = await fetch('/api/biz/' + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' }); } catch (e) { const er = new Error('offline'); er.code = 'offline'; throw er; }
    let j = {}; try { j = await r.json(); } catch (e) { /* empty */ }
    if (!r.ok) { const er = new Error(j.error || j.reason || 'error'); er.code = j.error || j.reason || 'error'; er.status = r.status; er.data = j; if (window.AuressGate && (er.code === 'signin' || j.gate === 'busy')) window.AuressGate.recheck(j.gate); throw er; }
    return j;
  };
  B.errText = (e) => ({ offline: B.t('No internet connection. Try again.'), taken: B.t('That link name is taken. Try another.'), slug: B.t('Use 3–40 small letters, numbers or dashes.'), name: B.t('Please add the business name.'), phone: B.t('Please add a WhatsApp number.'), customer: B.t('Please add your name and WhatsApp number.'), taken_slot: B.t('Someone just booked that time. Please pick another.'), time: B.t('That time is no longer available.'), full: B.t('Online booking is full this month. Message the business on WhatsApp instead.'), slow_down: B.t('Too many requests. Please wait a few minutes.'), limit_images: B.t('Photo limit reached on the free plan.'), image: B.t('That photo could not be used. Try a JPG or PNG.'), forbidden: B.t('This device is not signed in as the owner.') }[e.code] || B.t('Something went wrong. Please try again.'));

  /* ---------- images: resize in the browser before upload ---------- */
  B.compress = (file, max, q) => new Promise((res, rej) => {
    if (!file || !/^image\//.test(file.type)) return rej(new Error('image'));
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => { const s = Math.min(1, (max || 900) / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      let d = c.toDataURL('image/webp', q || 0.72); if (!/^data:image\/webp/.test(d)) d = c.toDataURL('image/jpeg', q || 0.72);
      if (d.length > 230000) d = c.toDataURL(/webp/.test(d) ? 'image/webp' : 'image/jpeg', 0.5); res(d); };
    img.onerror = () => rej(new Error('image')); img.src = url;
  });
  B.imgUrl = (slug, id) => (id ? '/api/biz/p/' + slug + '/img/' + id : '');

  /* ---------- QR codes (qrcode-generator, MIT) ---------- */
  B.qrSvg = (text, opt) => { if (!window.qrcode) return ''; qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']; const q = qrcode(0, (opt && opt.ec) || 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 6, margin: (opt && opt.margin) != null ? opt.margin : 2, scalable: true }); };

  /* ---------- Counter Talk: a free type-to-talk screen for deaf and hard-of-hearing customers at the counter ----------
     The business's own phrases travel in the address fragment (#p=...), so the tool needs no account and stores nothing. */
  const b64u = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  B.ctUrl = (p, lang) => { const ph = ((p && p.ct && p.ct.phrases) || []).slice(0, 12); return '/solutions/accessibility/counter-talk/app/?lang=' + (lang || B.lang) + (ph.length || (p && p.name) ? '#p=' + b64u(JSON.stringify({ n: (p && p.name) || '', p: ph })) : ''); };
  B.ctCard = (p, pro) => { const ct = p.ct || {};
    return '<div class="card" id="ctCard"><div class="row between"><h2>' + esc(B.t('Counter Talk')) + '</h2><span class="chip ok">' + esc(B.t('Free')) + '</span></div><p class="small mute" style="margin:6px 0 12px">' + esc(B.t('A big two-way typing screen for a deaf or hard-of-hearing customer at your counter. Nothing is saved or sent.')) + '</p>' +
      '<a class="btn block" href="' + esc(B.ctUrl(p)) + '" target="_blank" rel="noopener">' + B.icon('kbd') + esc(B.t('Open Counter Talk')) + '</a>' +
      '<form id="ctf" data-nosubmit style="margin-top:14px"><label class="f"><span>' + esc(B.t('Your own quick phrases (one per line, up to 12)')) + '</span><textarea class="in" name="phrases" rows="4" maxlength="1100" placeholder="' + esc(B.t('e.g. Your order is ready')) + '">' + esc((ct.phrases || []).join('\n')) + '</textarea></label>' +
      '<label class="sw"><input type="checkbox" name="badge"' + (ct.badge && pro ? ' checked' : '') + (pro ? '' : ' disabled') + '><span>' + esc(B.t('Show "Counter Talk available" on my public page')) + (pro ? '' : ' <span class="chip pro">★ Pro</span>') + '</span></label>' +
      '<button class="btn p block" style="margin-top:10px" data-act="ctSave">' + esc(B.t('Save Counter Talk')) + '</button></form></div>'; };
  B.ctRead = () => { const f = B.$('#ctf'); return { badge: !!(f.badge && f.badge.checked), phrases: f.phrases.value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 12) }; };
  B.ctBadge = (p) => (p && p.ct && p.ct.badge ? '<a class="ctb" href="' + esc(B.ctUrl(p)) + '" target="_blank" rel="noopener"><span class="ctb-i" aria-hidden="true">' + B.icon('kbd') + '</span><span><b>' + esc(B.t('Counter Talk available')) + '</b><small>' + esc(B.t('Deaf or hard of hearing? We can type with you at the counter.')) + '</small></span></a>' : '');

  // a CSV cell that a spreadsheet will never run as a formula (=, +, -, @, tab or return at the start get a leading ')
  B.csvCell = (v) => { let x = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(x) && !/^\+[\d ]+$/.test(x)) x = "'" + x; /* a phone number (+213 555 12 34) stays as typed */ return '"' + x.replace(/"/g, '""') + '"'; };
  /* ---------- Pro ---------- */
  let cfgP = null;
  B.config = () => cfgP || (cfgP = B.api('GET', 'config').catch(() => ({ trial: false, payments: false })));
  // opt: { app, title, why, perks[], price, period, checkout, onKey(key) -> Promise }
  B.pro = async (opt) => {
    const c = await B.config();
    const s = B.sheet('<span class="chip pro">★ Pro</span><h2 style="margin-top:10px">' + esc(opt.title) + '</h2>' + (opt.why ? '<p class="mute" style="margin:4px 0 0">' + esc(opt.why) + '</p>' : '') +
      '<ul style="padding-inline-start:20px;line-height:1.9;margin:14px 0">' + opt.perks.map((p) => '<li>' + esc(p) + '</li>').join('') + '</ul>' +
      '<p style="margin:0 0 14px"><b style="font-size:30px;letter-spacing:-.02em">' + esc(opt.price) + '</b> <span class="mute">' + esc(opt.period || '') + '</span></p>' +
      (c.payments && opt.checkout ? '<a class="btn p block" href="' + esc(opt.checkout) + '" target="_blank" rel="noopener">' + esc(B.t('Buy Pro')) + '</a><p class="hint">' + esc(B.t('After paying you receive a license key by email. Paste it below.')) + '</p>'
        : (opt.trial != null ? opt.trial : c.trial) ? '<div class="banner"><span>🎁</span><div><b>' + esc(B.t('Launch offer')) + '</b><div class="small mute">' + esc(B.t('Payments are not switched on yet. Try Pro free for 30 days, no card needed.')) + '</div></div></div><button class="btn p block" style="margin-top:12px" data-k="TRIAL">' + esc(B.t('Start 30 days free')) + '</button>'
        : '<p class="hint">' + esc(B.t('Payments open soon.')) + '</p>') +
      '<details style="margin-top:14px"><summary class="small mute" style="cursor:pointer;min-height:40px;display:flex;align-items:center">' + esc(B.t('I have a license key')) + '</summary><div class="row" style="margin-top:8px"><input class="in" id="lk" placeholder="XXXX-XXXX-XXXX" dir="ltr" autocomplete="off"><button class="btn" id="lkGo">' + esc(B.t('Activate')) + '</button></div></details>' +
      '<button class="btn ghost block" style="margin-top:12px" data-act="close">' + esc(B.t('Not now')) + '</button>');
    const go = async (k) => { try { await opt.onKey(k); B.close(); B.toast('★ ' + B.t('Pro is on. Thank you!')); } catch (e) { B.toast(e.code === 'payments_off' ? B.t('Payments open soon.') : e.code === 'trial_used' ? B.t('This page has already used its free trial.') : B.t('That key did not work. Check it and try again.'), true); } };
    s.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => go(b.dataset.k); });
    B.$('#lkGo', s).onclick = () => { const k = B.$('#lk', s).value.trim(); if (k) go(k); };
  };

  B.words(`
Active|فعّالة|Active
Active until {0}|فعّالة حتى {0}|Active jusqu'au {0}
Add a device|أضف جهازاً|Ajouter un appareil
Anyone with this link can manage your page. Only share it with people you trust.|أي شخص لديه هذا الرابط يمكنه إدارة صفحتك. شاركه فقط مع من تثق بهم.|Toute personne ayant ce lien peut gérer votre page. Ne le partagez qu'avec des personnes de confiance.
Available|متاح|Disponible
Call|اتصال|Appeler
Checking…|جارٍ التحقق…|Vérification…
City or area|المدينة أو المنطقة|Ville ou quartier
Colour|اللون|Couleur
Copy|نسخ|Copier
Currency|العملة|Devise
Customer details are kept for 90 days, then deleted.|تُحفظ بيانات العملاء 90 يوماً ثم تُحذف.|Les données clients sont gardées 90 jours, puis supprimées.
This page has already used its free trial.|استخدمت هذه الصفحة تجربتها المجانية من قبل.|Cette page a déjà utilisé son essai gratuit.
Danger zone|منطقة الخطر|Zone sensible
Decline|رفض|Refuser
Delete forever|احذف نهائياً|Supprimer définitivement
Free trial|تجربة مجانية|Essai gratuit
Go Pro|اشترك في Pro|Passer à Pro
Google Maps link (optional)|رابط خرائط Google (اختياري)|Lien Google Maps (facultatif)
Hello {0}|مرحباً {0}|Bonjour {0}
Instagram (optional)|إنستغرام (اختياري)|Instagram (facultatif)
It is the only way to open this dashboard on another phone or if you clear your browser. Send it to yourself on WhatsApp.|إنه الطريقة الوحيدة لفتح لوحة التحكم على هاتف آخر أو إذا مسحت بيانات المتصفح. أرسله لنفسك على واتساب.|C'est le seul moyen d'ouvrir ce tableau de bord sur un autre téléphone ou après avoir vidé le navigateur. Envoyez-le-vous sur WhatsApp.
Keep Pro|استمر مع Pro|Garder Pro
Message|رسالة|Message
Name|الاسم|Nom
One line about you (optional)|سطر عنك (اختياري)|Une phrase sur vous (facultatif)
Open|فتح|Ouvrir
Owner link|رابط المالك|Lien propriétaire
Page language|لغة الصفحة|Langue de la page
Paste the owner link you saved when you created your page.|الصق رابط المالك الذي حفظته عند إنشاء صفحتك.|Collez le lien propriétaire enregistré à la création de votre page.
Photo saved|تم حفظ الصورة|Photo enregistrée
Please add a name.|يرجى إضافة اسم.|Ajoutez un nom.
Price|السعر|Prix
Privacy|الخصوصية|Confidentialité
Publishing…|جارٍ النشر…|Publication…
Put it in your Instagram bio, WhatsApp status and Google Maps listing.|ضعه في نبذة إنستغرام وحالة واتساب وصفحتك على خرائط Google.|Mettez-le dans votre bio Instagram, votre statut WhatsApp et votre fiche Google Maps.
QR code|رمز QR|QR code
Remove|إزالة|Retirer
Save your owner link|احفظ رابط المالك|Enregistrez votre lien propriétaire
Scan this with the camera of the other phone. Keep it private.|امسح هذا بكاميرا الهاتف الآخر. احتفظ به سراً.|Scannez ceci avec l'autre téléphone. Gardez-le secret.
Scan with your phone camera|امسح بكاميرا هاتفك|Scannez avec l'appareil photo de votre téléphone
Send to myself|أرسله لنفسي|Me l'envoyer
Share on WhatsApp|شارك على واتساب|Partager sur WhatsApp
Sign out|تسجيل الخروج|Se déconnecter
Sign out of this device|تسجيل الخروج من هذا الجهاز|Se déconnecter de cet appareil
Sign out of this device?|تسجيل الخروج من هذا الجهاز؟|Se déconnecter de cet appareil ?
That is not an owner link.|هذا ليس رابط مالك.|Ce n'est pas un lien propriétaire.
Try again|حاول مرة أخرى|Réessayer
Uploading…|جارٍ الرفع…|Envoi…
You will need your owner link to come back.|ستحتاج إلى رابط المالك للعودة.|Il vous faudra votre lien propriétaire pour revenir.
Your devices|أجهزتك|Vos appareils
Your link|رابطك|Votre lien
Your owner link signs a phone or computer in to this page. Keep it private, like a password.|رابط المالك يسجّل دخول أي هاتف أو حاسوب إلى هذه الصفحة. احتفظ به سراً مثل كلمة المرور.|Votre lien propriétaire connecte un téléphone ou un ordinateur à cette page. Gardez-le secret, comme un mot de passe.
Your plan|خطتك|Votre formule
a month|شهرياً|par mois
Total|المجموع|Total
min|د|min
Cancel|إلغاء|Annuler
OK|حسناً|OK
Save|حفظ|Enregistrer
Saved|تم الحفظ|Enregistré
Delete|حذف|Supprimer
Edit|تعديل|Modifier
Add|إضافة|Ajouter
Back|رجوع|Retour
Next|التالي|Suivant
Done|تم|Terminé
Close|إغلاق|Fermer
Copied|تم النسخ|Copié
Copy this link|انسخ هذا الرابط|Copiez ce lien
Copy link|نسخ الرابط|Copier le lien
Share|مشاركة|Partager
Settings|الإعدادات|Réglages
Country code|رمز الدولة|Indicatif
just now|الآن|à l'instant
{0} min ago|قبل {0} د|il y a {0} min
{0} h ago|قبل {0} س|il y a {0} h
No internet connection. Try again.|لا يوجد اتصال بالإنترنت. حاول مرة أخرى.|Pas de connexion internet. Réessayez.
That link name is taken. Try another.|اسم الرابط مستخدم. جرّب اسماً آخر.|Ce nom de lien est pris. Essayez-en un autre.
Use 3–40 small letters, numbers or dashes.|استخدم من 3 إلى 40 حرفاً لاتينياً صغيراً أو أرقاماً أو شرطات.|Utilisez 3 à 40 lettres minuscules, chiffres ou tirets.
Please add the business name.|يرجى إضافة اسم النشاط التجاري.|Ajoutez le nom de votre commerce.
Please add a WhatsApp number.|يرجى إضافة رقم واتساب.|Ajoutez un numéro WhatsApp.
Please add your name and WhatsApp number.|يرجى إضافة اسمك ورقم واتساب.|Ajoutez votre nom et votre numéro WhatsApp.
Someone just booked that time. Please pick another.|حجز شخص آخر هذا الوقت للتو. يرجى اختيار وقت آخر.|Quelqu'un vient de réserver ce créneau. Choisissez-en un autre.
That time is no longer available.|هذا الوقت لم يعد متاحاً.|Ce créneau n'est plus disponible.
Online booking is full this month. Message the business on WhatsApp instead.|الحجز الإلكتروني ممتلئ هذا الشهر. راسل النشاط على واتساب بدلاً من ذلك.|La réservation en ligne est complète ce mois-ci. Écrivez plutôt sur WhatsApp.
Too many requests. Please wait a few minutes.|طلبات كثيرة. يرجى الانتظار بضع دقائق.|Trop de demandes. Patientez quelques minutes.
Photo limit reached on the free plan.|وصلت إلى حد الصور في الخطة المجانية.|Limite de photos atteinte avec l'offre gratuite.
That photo could not be used. Try a JPG or PNG.|تعذّر استخدام هذه الصورة. جرّب JPG أو PNG.|Impossible d'utiliser cette photo. Essayez un JPG ou PNG.
This device is not signed in as the owner.|هذا الجهاز غير مسجّل كمالك.|Cet appareil n'est pas connecté en tant que propriétaire.
Something went wrong. Please try again.|حدث خطأ ما. يرجى المحاولة مرة أخرى.|Une erreur s'est produite. Réessayez.
Buy Pro|اشترِ برو|Acheter Pro
After paying you receive a license key by email. Paste it below.|بعد الدفع ستصلك رخصة عبر البريد الإلكتروني. الصقها أدناه.|Après paiement, vous recevez une clé de licence par e-mail. Collez-la ci-dessous.
Launch offer|عرض الإطلاق|Offre de lancement
Payments are not switched on yet. Try Pro free for 30 days, no card needed.|المدفوعات غير مفعّلة بعد. جرّب برو مجاناً لمدة 30 يوماً بدون بطاقة.|Les paiements ne sont pas encore activés. Essayez Pro gratuitement 30 jours, sans carte.
Start 30 days free|ابدأ 30 يوماً مجاناً|Commencer 30 jours gratuits
Payments open soon.|المدفوعات قريباً.|Paiements bientôt disponibles.
I have a license key|لدي مفتاح ترخيص|J'ai une clé de licence
Activate|تفعيل|Activer
Not now|ليس الآن|Plus tard
Pro is on. Thank you!|تم تفعيل برو. شكراً لك!|Pro est activé. Merci !
That key did not work. Check it and try again.|لم يعمل هذا المفتاح. تحقق منه وحاول مرة أخرى.|Cette clé n'a pas fonctionné. Vérifiez-la et réessayez.
Counter Talk|تحدّث بالكتابة|Counter Talk
Counter Talk available|«تحدّث بالكتابة» متاح|Counter Talk disponible
Deaf or hard of hearing? We can type with you at the counter.|من ذوي الإعاقة السمعية أو ضعاف السمع؟ يمكننا الكتابة معك عند الكاونتر.|Sourd ou malentendant ? Nous pouvons écrire avec vous au comptoir.
A big two-way typing screen for a deaf or hard-of-hearing customer at your counter. Nothing is saved or sent.|شاشة كتابة كبيرة باتجاهين لعميل من ذوي الإعاقة السمعية أو ضعيف السمع عند الكاونتر. لا يُحفظ شيء ولا يُرسل.|Un grand écran pour écrire à deux avec un client sourd ou malentendant au comptoir. Rien n'est enregistré ni envoyé.
Open Counter Talk|افتح «تحدّث بالكتابة»|Ouvrir Counter Talk
Your own quick phrases (one per line, up to 12)|عباراتك السريعة الخاصة (عبارة في كل سطر، حتى 12)|Vos phrases rapides (une par ligne, 12 max.)
e.g. Your order is ready|مثلاً: طلبك جاهز|ex. Votre commande est prête
Show "Counter Talk available" on my public page|اعرض «تحدّث بالكتابة متاح» في صفحتي العامة|Afficher « Counter Talk disponible » sur ma page publique
Save Counter Talk|احفظ إعدادات «تحدّث بالكتابة»|Enregistrer Counter Talk
A product of Auress Labs|من منتجات Auress Labs|Un produit Auress Labs
Made with {0}|صُنع باستخدام {0}|Fait avec {0}
Free|مجاني|Gratuit
per month|شهرياً|par mois
`);
  B.applyLang();
})();
