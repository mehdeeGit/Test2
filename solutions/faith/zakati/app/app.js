/* Zakati app: a private zakat companion. Everything the person types stays in this browser (localStorage 'zakati.v1').
   The only network call is an anonymous GET of today's gold, silver and exchange rates from our own route
   (/api/biz/zakati/prices), which carries no amounts and no identifiers. The maths is in ../engine.js, the rules in ../rules/. */
(function () {
  'use strict';
  const ZK = self.ZK, W = self.ZW = self.ZW || {};
  const SK = 'zakati.v1', V = '3';
  const LANGS = [['en', 'English'], ['ar', 'العربية'], ['fr', 'Français'], ['es', 'Español'], ['id', 'Bahasa Indonesia'], ['ms', 'Bahasa Melayu'], ['zh-Hans', '简体中文'], ['de', 'Deutsch'], ['nb', 'Norsk bokmål'], ['da', 'Dansk'], ['pl', 'Polski']];
  const LCODES = LANGS.map((l) => l[0]);
  const SCHOOLS = ['texts', 'hanafi', 'maliki', 'shafii', 'hanbali']; // 'texts': the Qur'an and Sunnah (the default); the four schools are the optional scholars' views
  const QUICK = ['QAR', 'SAR', 'AED', 'KWD', 'BHD', 'OMR', 'DZD', 'MAD', 'TND', 'EGP', 'EUR', 'USD', 'GBP', 'IDR', 'MYR', 'CNY', 'NOK', 'DKK', 'PLN', 'TRY', 'PKR', 'INR', 'BDT', 'JOD', 'SGD', 'CAD', 'AUD', 'CHF', 'SEK'];
  const TYPES = [['cash', '💵'], ['gold', '🪙'], ['silver', '🥈'], ['shares', '📈'], ['pension', '🏦'], ['crypto', '🔗'], ['business', '🏪'], ['owed', '🤝'], ['property_sale', '🏠'], ['other', '➕']];
  const ICON = Object.fromEntries(TYPES.concat([['livestock_trade', '🐑']]));
  const KINDS = [['camels', '🐪'], ['cattle', '🐄'], ['sheep_goats', '🐑']];
  const CROPS = ['staple', 'dates_raisins', 'dried_stored', 'fresh'];
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Math.random().toString(36).slice(2, 10);
  const todayIso = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  /* ---------- state on this device ---------- */
  const blankSet = () => ({ lang: '', cur: '', school: '', nisab: '', weights: 'common', year: 'lunar', debts: 'auto', jewel: 'auto', cropKg: '653', costs: 'auto', adj: 0, theme: 'auto', hide: false, zday: null });
  const blankHerd = () => ({ count: 0, grazing: true, working: false, hawl: true, trade: false, value: '', cur: '', price: {} });
  const blank = () => ({ v: 1, done: false, notice: '', set: blankSet(), items: [], debts: [], herd: { camels: blankHerd(), cattle: blankHerd(), sheep_goats: blankHerd() }, crops: [], prices: { fetched: null, manual: { base: '', xau: '', xag: '', rates: {} } } });
  const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, n);
  const digits = (v) => (/^\d{1,20}$/.test(String(v)) ? String(v) : '0');
  const decs = (v) => (/^\d{1,18}(\.\d{1,18})?$/.test(String(v)) ? String(v) : '');
  const cur3 = (v, d) => (/^[A-Z]{3}$/.test(v) ? v : d);
  function clean(s) { // also used for a backup file: never trust it
    const o = blank(); if (!s || typeof s !== 'object') return o;
    o.done = !!s.done; const t = s.set || {};
    const wasV1 = o.done && (s.notice === 'rules2' || t.school === 'common'); // v1 'common' rules changed under it: tell the person once, if a change applies to them
    o.set.lang = LCODES.includes(t.lang) ? t.lang : ''; o.set.cur = cur3(t.cur, ''); o.set.school = SCHOOLS.includes(t.school) ? t.school : 'texts'; // an older 'common' (v1) becomes the texts
    o.set.nisab = ['gold', 'silver'].includes(t.nisab) ? t.nisab : ''; o.set.weights = t.weights === 'alt' ? 'alt' : 'common'; o.set.year = t.year === 'solar' ? 'solar' : 'lunar';
    o.set.debts = ['auto', 'deduct', 'none'].includes(t.debts) ? t.debts : 'auto'; o.set.jewel = ['count', 'exempt'].includes(t.jewel) ? t.jewel : 'auto'; o.set.cropKg = decs(t.cropKg) || '653'; o.set.costs = ['auto', 'none', 'debts', 'costs'].includes(t.costs) ? t.costs : 'auto';
    o.set.adj = [-1, 0, 1].includes(+t.adj) ? +t.adj : 0; o.set.theme = ['auto', 'light', 'dark'].includes(t.theme) ? t.theme : 'auto'; o.set.hide = !!t.hide;
    o.set.zday = t.zday && +t.zday.m >= 1 && +t.zday.m <= 12 && +t.zday.d >= 1 && +t.zday.d <= 30 ? { m: +t.zday.m, d: +t.zday.d } : null;
    const T = TYPES.map((x) => x[0]).concat(['livestock_trade']);
    o.items = (Array.isArray(s.items) ? s.items : []).slice(0, 300).filter((i) => i && T.includes(i.type)).map((i) => ({ id: str(i.id, 12).replace(/[^a-z0-9]/g, '') || uid(), type: i.type, name: str(i.name, 60), cur: cur3(i.cur, o.set.cur || 'USD'), amount: digits(i.amount), mg: Math.max(0, Math.min(1e12, Math.round(+i.mg || 0))), karat: [24, 22, 21, 18, 14, 9].includes(+i.karat) ? +i.karat : 24, worn: !!i.worn, jewel: i.jewel === true || i.jewel === false ? i.jewel : null, mode: i.mode === 'trade' ? 'trade' : 'long', pct: decs(i.pct), owed: i.owed === 'doubtful' ? 'doubtful' : 'strong' }));
    o.debts = (Array.isArray(s.debts) ? s.debts : []).slice(0, 200).filter(Boolean).map((d) => ({ id: str(d.id, 12).replace(/[^a-z0-9]/g, '') || uid(), name: str(d.name, 60), cur: cur3(d.cur, o.set.cur || 'USD'), amount: digits(d.amount) }));
    for (const [k] of KINDS) { const h = (s.herd || {})[k] || {}; const p = {}; for (const [a, v] of Object.entries(h.price || {})) if (/^[a-z_]{3,12}$/.test(a)) p[a] = digits(v); o.herd[k] = { count: Math.max(0, Math.min(1e6, Math.round(+h.count || 0))), grazing: h.grazing !== false, working: !!h.working, hawl: h.hawl !== false, trade: !!h.trade, value: digits(h.value) === '0' ? '' : digits(h.value), cur: cur3(h.cur, ''), price: p }; }
    o.crops = (Array.isArray(s.crops) ? s.crops : []).slice(0, 50).filter(Boolean).map((c) => ({ id: str(c.id, 12).replace(/[^a-z0-9]/g, '') || uid(), name: str(c.name, 60), cat: CROPS.includes(c.cat) ? c.cat : 'staple', kg: decs(c.kg) || '0', water: ['rain', 'irrigated', 'mixed'].includes(c.water) ? c.water : 'rain', cur: cur3(c.cur, o.set.cur || 'USD'), price: digits(c.price) === '0' ? '' : digits(c.price), costs: digits(c.costs) === '0' ? '' : digits(c.costs), debts: digits(c.debts) === '0' ? '' : digits(c.debts) }));
    const pf = (s.prices || {}).fetched; if (pf && typeof pf === 'object' && decs(pf.xau) && decs(pf.xag)) { const u = {}; for (const [k, v] of Object.entries(pf.usd || {})) if (/^[A-Z]{3}$/.test(k) && decs(v)) u[k] = decs(v); o.prices.fetched = { at: +pf.at || 0, date: str(pf.date, 10), source: str(pf.source, 80), xau: pf.xau, xag: pf.xag, usd: u }; }
    const pm = (s.prices || {}).manual || {}; const r = {}; for (const [k, v] of Object.entries(pm.rates || {})) if (/^[A-Z]{3}$/.test(k) && decs(v)) r[k] = decs(v);
    o.prices.manual = { base: cur3(pm.base, ''), xau: decs(pm.xau), xag: decs(pm.xag), rates: r };
    o.notice = wasV1 && rulesChanges(o).length ? 'rules2' : '';
    return o;
  }
  // which v1 -> v2 changes apply to this person: debts only if they left debts on the default, shares only if a long-term line has no %
  const sharesNoPct = (st) => st.items.filter((i) => i.type === 'shares' && i.mode !== 'trade' && !i.pct);
  const rulesChanges = (st) => [st.set.debts === 'auto' ? 'debts' : '', sharesNoPct(st).length ? 'shares' : ''].filter(Boolean);
  let S; let mem = null;
  function load() { try { const raw = localStorage.getItem(SK); S = clean(raw ? JSON.parse(raw) : null); } catch (e) { S = clean(mem); } }
  function save() { mem = JSON.parse(JSON.stringify(S)); try { localStorage.setItem(SK, JSON.stringify(S)); } catch (e) { /* private mode: this visit only */ } }

  /* ---------- words ---------- */
  let L = 'en';
  const fmt = (s, a) => String(s).replace(/\{(\d)\}/g, (_, i) => (a[i] == null ? '' : a[i]));
  const t = (k, ...a) => fmt((W[L] && W[L][k] != null ? W[L][k] : W.en && W.en[k] != null ? W.en[k] : k), a);
  const loc = () => (L === 'ar' ? 'ar-u-nu-latn' : L === 'zh-Hans' ? 'zh-Hans-CN' : L);
  const pct = (lbl) => { const x = parseFloat(String(lbl)); if (!isFinite(x)) return String(lbl); try { return new Intl.NumberFormat(loc(), { style: 'percent', maximumFractionDigits: 3 }).format(x / 100); } catch (e) { return String(lbl); } }; // '7.5%' from the rules, shown the local way
  function loadLang(l) { return new Promise((res) => { if (W[l] || l === 'en') return res(); const s = document.createElement('script'); s.src = 'words/' + l + '.js?v=' + V; s.onload = () => res(); s.onerror = () => res(); document.head.appendChild(s); }); }
  const pickLang = () => { const want = (navigator.languages || [navigator.language || 'en']).map((x) => String(x)); for (const w of want) { const lw = w.toLowerCase(); if (lw.startsWith('zh')) return 'zh-Hans'; if (lw.startsWith('no') || lw.startsWith('nn') || lw.startsWith('nb')) return 'nb'; const b = lw.slice(0, 2); if (LCODES.includes(b)) return b; } return 'en'; };

  /* ---------- formatting ---------- */
  const nfC = {}, nfP = {};
  function money(minor, cur) { if (minor === null || minor === undefined) return '—'; cur = cur || S.set.cur; const d = ZK.dec(cur), k = loc() + cur; try { const f = nfC[k] || (nfC[k] = new Intl.NumberFormat(loc(), { style: 'currency', currency: cur, minimumFractionDigits: d, maximumFractionDigits: d })); return f.format(ZK.minorStr(BigInt(minor), cur)); } catch (e) { return ZK.minorStr(BigInt(minor), cur) + ' ' + cur; } }
  const amtLen = (s) => (String(s).length > 17 ? ' xlong' : String(s).length > 13 ? ' long' : ''); // the big amount gets smaller as it gets longer, never broken inside the number
  const M = (minor, cur) => '<span class="money num">' + esc(money(minor, cur)) + '</span>';
  function plain(decStr, maxD) { if (decStr === '' || decStr == null) return ''; const k = loc() + maxD; const f = nfP[k] || (nfP[k] = new Intl.NumberFormat(loc(), { useGrouping: false, maximumFractionDigits: maxD })); try { return f.format(decStr); } catch (e) { return decStr; } }
  const num = (n, maxD) => new Intl.NumberFormat(loc(), { maximumFractionDigits: maxD == null ? 2 : maxD }).format(n);
  const decSep = () => (new Intl.NumberFormat(loc()).formatToParts(1.5).find((p) => p.type === 'decimal') || { value: '.' }).value;
  const kg = (g) => num(g / 1000, 3) + ' ' + t('kgU');
  const curName = (c) => { try { return new Intl.DisplayNames([loc()], { type: 'currency' }).of(c); } catch (e) { return c; } };
  const gDate = (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString(loc(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  // Hijri month names from our own table: some Android Chrome builds ignore the islamic-umalqura calendar and printed "July 20, 1448 BC"
  const HM_AR = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
  const HM_LA = ['Muharram', 'Safar', 'Rabiʻ al-Awwal', 'Rabiʻ al-Akhir', 'Jumada al-Ula', 'Jumada al-Akhirah', 'Rajab', 'Shaʻban', 'Ramadan', 'Shawwal', 'Dhu al-Qaʻdah', 'Dhu al-Hijjah'];
  function hMonth(m) { return (L === 'ar' ? HM_AR : HM_LA)[(+m - 1 + 12) % 12] || String(m); }
  function hDate(iso) { const h = ZK.hijri(iso, S.set.adj); if (!h) return ''; return L === 'ar' ? h.d + ' ' + hMonth(h.m) + ' ' + h.y + '\u00a0هـ' : h.d + ' ' + hMonth(h.m) + ' ' + h.y + '\u00a0AH'; } // the year and its era never part

  /* ---------- rules and prices ---------- */
  let R = null;
  async function loadRules() { const get = (f) => fetch('../rules/' + f + '?v=' + V).then((r) => { if (!r.ok) throw new Error(f); return r.json(); }); const [wealth, livestock, harvest, sources, evidence] = await Promise.all(['wealth.json', 'livestock.json', 'harvest.json', 'sources.json', 'evidence.json'].map(get)); R = { wealth, livestock, harvest, sources, evidence }; }
  const P = () => { const f = S.prices.fetched || {}; const m = S.prices.manual; return { usd: f.usd || {}, xau: f.xau || '', xag: f.xag || '', manual: { base: m.base, xau: m.xau, xag: m.xag, rates: m.rates } }; };
  let fetching = false;
  async function fetchPrices(manual) {
    if (fetching || !navigator.onLine) { if (manual) toast(t('offline')); return; }
    fetching = true; render();
    try {
      const r = await fetch('/api/biz/zakati/prices', { headers: { accept: 'application/json' }, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' });
      const j = r.ok ? await r.json() : null;
      if (!j || !j.ok || !decs(j.xau) || !decs(j.xag)) throw new Error('bad');
      const u = {}; for (const [k, v] of Object.entries(j.usd || {})) if (/^[A-Z]{3}$/.test(k) && decs(v)) u[k] = decs(v);
      S.prices.fetched = { at: Date.now(), date: str(j.date, 10), source: str(j.source, 80), xau: j.xau, xag: j.xag, usd: u }; save();
      if (manual) toast(t('pricesOk'));
    } catch (e) { if (manual) toast(t('pricesFail')); }
    fetching = false; render();
  }
  const ageDays = () => (S.prices.fetched && S.prices.fetched.at > 0 ? (Date.now() - S.prices.fetched.at) / 864e5 : Infinity); // since we fetched: when to fetch again
  const isoDay = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x || '') && !isNaN(Date.parse(x + 'T12:00:00Z'));
  // the day the prices are from: the source's own date; else the day we fetched them; '' when unknown (an old backup)
  const priceDay = () => { const f = S.prices.fetched; if (!f) return ''; if (isoDay(f.date)) return f.date; return f.at > 0 ? new Date(f.at).toISOString().slice(0, 10) : ''; };
  const priceAge = () => { const d = priceDay(); return d ? ZK.daysBetween(d, todayIso()) : Infinity; };
  const priceDayText = () => { const d = priceDay(); return d ? gDate(d) : t('dateUnknown'); };
  const ruleSet = () => ({ cur: S.set.cur, school: S.set.school || 'texts', nisab: S.set.nisab, weights: S.set.weights, year: S.set.year, debts: S.set.debts, jewel: S.set.jewel, cropKg: S.set.cropKg, costs: S.set.costs });

  /* ---------- the whole calculation ---------- */
  function calc() {
    const rs = ruleSet(), pr = P();
    const items = S.items.slice();
    for (const [k] of KINDS) { const h = S.herd[k]; if (h.trade && h.count > 0 && h.value) items.push({ id: 'herd-' + k, type: 'livestock_trade', cur: h.cur || S.set.cur, amount: h.value, kind: k }); }
    const w = ZK.wealth(R, rs, pr, items, S.debts);
    const herd = {}; for (const [k] of KINDS) herd[k] = ZK.livestock(R, rs.school, k, S.herd[k]);
    const crops = S.crops.map((c) => ({ c, r: ZK.harvest(R, rs, pr, c) }));
    return { w, herd, crops, items };
  }

  /* ---------- small UI helpers ---------- */
  const SVG = {
    home: '<path d="M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10"/>', wealth: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M16 12.5h2M3 10h18"/>',
    farm: '<path d="M4 20V10l8-6 8 6v10M9 20v-6h6v6"/>', learn: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5zM4 5.5v16M8 7h8"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', eyeoff: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>', print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z"/>', refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
  };
  const ic = (n) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + SVG[n] + '</svg>';
  const SUMMIT = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M16 86 50 14 84 86" fill="none" stroke="currentColor" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"/><path d="M31 60Q50 72 69 60" fill="none" stroke="#D9622B" stroke-width="9" stroke-linecap="round"/></svg>';
  let toastT; function toast(m) { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }
  const live = (m) => { const e = $('#live'); e.textContent = ''; setTimeout(() => { e.textContent = m; }, 30); };
  const curOptions = (sel) => { let all = []; try { all = Intl.supportedValuesOf('currency'); } catch (e) { all = QUICK.slice(); } const rest = all.filter((c) => !QUICK.includes(c)); const o = (c) => '<option value="' + c + '"' + (c === sel ? ' selected' : '') + '>' + esc(c + ' · ' + curName(c)) + '</option>'; return '<optgroup label="' + esc(t('curCommon')) + '">' + QUICK.map(o).join('') + '</optgroup><optgroup label="' + esc(t('curAll')) + '">' + rest.map(o).join('') + '</optgroup>'; };
  const amtIn = (id, minor, cur, label, help) => '<label class="f"><span>' + esc(label) + '</span><input class="in amt" id="' + id + '" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="24" value="' + esc(minor && minor !== '0' ? plain(ZK.minorStr(BigInt(minor), cur), ZK.dec(cur)) : '') + '" placeholder="0">' + (help ? '<small>' + esc(help) + '</small>' : '') + '</label>';
  const MAXD = 15; // digits before the decimal sign: enough for any real amount, and the totals still fit the screen
  const tooBig = (v) => !!v && v.split('.')[0].length > MAXD;
  const readMinor = (id, cur) => { const v = ZK.normNum($('#' + id) ? $('#' + id).value : '', decSep()); return v && !tooBig(v) ? ZK.toMinor(v, cur).toString() : '0'; };
  const readDec = (id) => ZK.normNum($('#' + id) ? $('#' + id).value : '', decSep());
  const radios = (name, opts, sel) => '<div class="seg" role="radiogroup">' + opts.map(([v, l]) => '<label><input type="radio" name="' + name + '" value="' + esc(v) + '"' + (String(sel) === String(v) ? ' checked' : '') + '><span>' + esc(l) + '</span></label>').join('') + '</div>';
  const fieldset = (legend, inner, help) => '<fieldset class="f" style="border:0;padding:0;margin:14px 0"><legend style="font-weight:600;margin-bottom:6px;padding:0">' + esc(legend) + '</legend>' + inner + (help ? '<small class="muted small" style="display:block;margin-top:4px">' + esc(help) + '</small>' : '') + '</fieldset>';
  const rv = (name) => { const e = $('input[name="' + name + '"]:checked'); return e ? e.value : ''; };
  const schoolName = (s) => t('sch_' + (s || 'texts'));
  const isTexts = () => (S.set.school || 'texts') === 'texts';

  /* ---------- dialogs ---------- */
  let lastFocus = null;
  function openDlg(title, body, foot, first) {
    const d = $('#dlg'); lastFocus = document.activeElement;
    d.innerHTML = '<div class="dh"><h2 id="dlgT">' + esc(title) + '</h2><button class="ib" type="button" data-act="close" aria-label="' + esc(t('close')) + '">' + ic('x') + '</button></div><div class="db">' + body + (foot ? '<div class="row end" style="margin-top:18px">' + foot + '</div>' : '') + '</div>';
    d.setAttribute('aria-labelledby', 'dlgT'); if (!d.open) d.showModal();
    const f = (first && d.querySelector(first)) || d.querySelector('.db input,.db select,.db textarea'); if (f) f.focus(); else d.querySelector('[data-act=close]').focus();
  }
  function closeDlg() { const d = $('#dlg'); if (d.open) d.close(); }
  /* ---------- evidence: the Qur'an and Sunnah first ---------- */
  const SRC = (id) => R.sources.sources[id];
  const who = (b) => { const k = 'nm_' + String(b || '').replace(/[^A-Za-z]/g, ''), v = t(k); return v === k ? b : v; }; // a grader's name, in Arabic script where we have it
  // the reference in the reader's language: 'Qur’an 9:60', 'صحيح البخاري 1395'
  const refLabel = (id, s) => { const m = /^(q|bukhari|muslim|abudawud|tirmidhi|malik)_?(.*)$/.exec(id); if (!m || !s.ref) return s.ref || s.title;
    if (m[1] === 'malik') return t('col_malik'); if (m[1] === 'q') return t('col_quran', s.ref.replace(/^\D+/, '')); return t('col_' + m[1], m[2]); };
  const gradeText = (g) => (!g ? '' : [t('gr_' + g.g, who(g.by)), g.note ? t('gn_' + g.note) + (g.verify ? ' (' + t('toVerify') + ')' : '') : ''].filter(Boolean).join('. '));
  // one piece of evidence: a verse (the Arabic, then a published translation) or a hadith or report (its meaning, never shown as the text)
  function evItem(id, full) {
    const s = SRC(id); if (!s) return '';
    const link = '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(refLabel(id, s)) + '</a>';
    if (s.kind === 'quran') {
      const v = R.evidence.verses[id]; if (!v || !full) return '<li class="ev">' + link + '</li>';
      const tr = L === 'ar' ? '' : '<p class="mean">' + esc(v.tr[L] || v.tr.en) + '</p>';
      const by = L === 'ar' ? '' : (R.evidence.translations[L] ? t('transBy', R.evidence.translations[L]) : L === 'da' ? t('transOwn') : t('transBy', R.evidence.translations.en)) + ' · ';
      return '<li class="ev q"><p class="ayah" lang="ar" dir="rtl">' + esc(v.ar) + '</p>' + tr + '<small>' + link + ' · ' + esc(by + t('quranText')) + '</small></li>';
    }
    const m = R.evidence.hadith[id];
    const meta = [s.kind === 'athar' ? t('kind_athar') : gradeText(s.grade), m ? t('meaningNote') : ''].filter(Boolean).join(' · ');
    if (!full || !m) return '<li class="ev">' + link + (full && meta ? ' <small>' + esc(meta) + '</small>' : '') + '</li>';
    return '<li class="ev h"><p class="mean">' + esc(m[L] || m.en) + '</p><small>' + link + ' · ' + esc(meta) + '</small></li>';
  }
  const evList = (ids, full) => (ids && ids.length ? '<ul class="evl">' + [...new Set(ids)].map((i) => evItem(i, full !== false)).join('') + '</ul>' : '');
  const evBlock = (ids) => (ids && ids.length ? '<h3 class="evh">' + esc(t('evidence')) + '</h3>' + evList(ids) : '');
  // a question the texts do not settle: say so, show each view with its evidence, and which one is in use
  function openBlock(views, inUse) {
    return '<div class="open" role="note"><p><b>' + esc(t('notSettled')) + '</b></p><ul class="views">' + views.map(([label, ids, cautious, none]) => '<li' + (label === inUse ? ' class="use"' : '') + '><b>' + esc(label) + '</b>' + (cautious ? ' <span class="tag">' + esc(t('cautiousTag')) + '</span>' : '') + (ids && ids.length ? evList(ids, false) : '<small class="muted"> · ' + esc(t(none || 'noText')) + '</small>') + '</li>').join('') + '</ul><p class="small"><b>' + esc(t('zakatiUses', inUse)) + '</b></p></div>';
  }
  const openNote = (k) => '<div class="open" role="note"><p><b>' + esc(t('notSettled')) + '</b> ' + esc(t(k)) + '</p></div>';
  const schoolsCtx = (rows) => '<details class="ctx"><summary>' + esc(t('scholarsContext')) + '</summary><ul>' + rows + '</ul></details>';
  function whyDlg(key) {
    const srcs = (ids) => { const l = ids.map(SRC).filter((s) => s && (s.kind === 'scholar' || s.kind === 'body')); return l.length ? '<h3 style="margin-top:18px">' + esc(t('sources')) + '</h3><ul class="src">' + l.map((s) => '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.title) + '</a></li>').join('') + '</ul>' : ''; };
    const W2 = R.wealth, LV = R.livestock, H = R.harvest, sch4 = ['hanafi', 'maliki', 'shafii', 'hanbali'], sc = S.set.school || 'texts';
    const jUse = S.set.jewel === 'count' ? true : S.set.jewel === 'exempt' ? false : !!W2.jewellery.zakatable[sc];
    const dUse = S.set.debts === 'deduct' ? true : S.set.debts === 'none' ? false : !!W2.debts.deduct[sc];
    const map = {
      nisab: [t('w_nisab_h'), evBlock(W2.nisab.silver.evidence.concat(W2.nisab.gold.evidence)) + '<p>' + esc(t('w_nisab_p')) + '</p><ul><li>' + esc(t('w_nisab_gold')) + '</li><li>' + esc(t('w_nisab_silver')) + '</li></ul>' +
        openBlock([[t('v_nisab_silver'), W2.nisab.silver.evidence, true], [t('v_nisab_gold'), W2.nisab.gold.evidence]], t(S.set.nisab === 'gold' ? 'v_nisab_gold' : 'v_nisab_silver')) + '<p class="small muted">' + esc(t('w_nisab_open')) + ' ' + esc(t('w_nisab_w')) + '</p>', W2.nisab.gold.sources.concat(W2.nisab.silver.sources)],
      rate: [t('w_rate_h'), evBlock(W2.rate.lunar.evidence.concat(W2.hawl.evidence)) + '<p>' + esc(t('w_rate_p')) + '</p><p class="small muted">' + esc(t('w_rate_solar')) + '</p>', W2.rate.solar.sources],
      debts: [t('w_debts_h'), '<p>' + esc(t('w_debts_p')) + '</p>' + openBlock([[t('v_debts_none'), W2.debts.views.none.evidence, true, 'v_debts_none_ev'], [t('v_debts_deduct'), W2.debts.views.deduct.evidence]], t(dUse ? 'v_debts_deduct' : 'v_debts_none')) +
        evBlock(W2.debts.views.deduct.evidence) + schoolsCtx(sch4.map((s) => '<li><b>' + esc(schoolName(s)) + ':</b> ' + esc(t(W2.debts.deduct[s] ? 'w_debts_yes' : 'w_debts_no')) + '</li>').join('')), W2.debts.sources],
      jewel: [t('w_jewel_h'), '<p>' + esc(t('w_jewel_p')) + '</p>' + openBlock([[t('v_jewel_count'), W2.jewellery.views.count.evidence, true], [t('v_jewel_exempt'), W2.jewellery.views.exempt.evidence]], t(jUse ? 'v_jewel_count' : 'v_jewel_exempt')) +
        evBlock(W2.jewellery.evidence) + schoolsCtx(sch4.map((s) => '<li><b>' + esc(schoolName(s)) + ':</b> ' + esc(t(W2.jewellery.zakatable[s] ? 'w_jewel_yes' : 'w_jewel_no')) + '</li>').join('') + '<li>' + esc(t('w_jewel_qaradawi')) + '</li>'), W2.jewellery.sources],
      livestock: [t('w_lv_h'), evBlock(LV.evidence) + openNote('w_lv_inferred') + '<p>' + esc(t('w_lv_p')) + '</p><ul><li>' + esc(t('w_lv_c1')) + '</li><li>' + esc(t('w_lv_c2')) + '</li><li>' + esc(t('w_lv_c3')) + '</li></ul><p>' + esc(t('w_lv_trade')) + '</p>' +
        openNote('w_lv_value_open') + schoolsCtx('<li>' + esc(t('w_lv_maliki')) + '</li><li>' + esc(t('w_lv_value')) + '</li><li>' + esc(t('n_camels_hanafi_120')) + '</li>'), LV.sources],
      harvest: [t('w_hv_h'), evBlock(H.evidence) + '<p>' + esc(t('w_hv_p')) + '</p><ul><li>' + esc(t('w_hv_r1')) + '</li><li>' + esc(t('w_hv_r2')) + '</li><li>' + esc(t('w_hv_r3')) + '</li></ul><p>' + esc(t('w_hv_nisab')) + '</p>' +
        openNote('w_hv_open') + schoolsCtx('<li>' + esc(t('w_hv_hanafi')) + '</li><li>' + esc(t('w_hv_costs')) + '</li>'), H.sources],
    };
    let m = map[key];
    if (!m && W2.items[key]) { const I = W2.items[key]; m = [t('ty_' + key), (I.settled === false ? openNote(I.evidence && I.evidence.length ? 'wi_analogy' : 'wi_notext') : '') + evBlock(I.evidence) + '<p>' + esc(t('wi_' + key)) + '</p>', I.sources]; }
    if (!m) return;
    openDlg(m[0], m[1] + '<p class="note">' + esc(t('scholar')) + '</p>' + (m[2] && m[2].length ? srcs([...new Set(m[2])]) : ''));
  }

  /* ---------- artwork: original, inline SVG, coloured by the theme (no photos, no people, no calligraphy) ---------- */
  let patN = 0;
  // an eight-pointed star (khatam) lattice, drawn as a repeating tile
  const pattern = (cls) => { const id = 'zp' + (++patN); return '<svg class="pat ' + (cls || '') + '" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice"><defs><pattern id="' + id + '" width="48" height="48" patternUnits="userSpaceOnUse"><g fill="none" stroke="currentColor" stroke-width="1.1"><path d="M24 7l5 12 12 5-12 5-5 12-5-12-12-5 12-5z"/><path d="M12 12h24v24H12z" transform="rotate(45 24 24)" opacity=".55"/><path d="M0 0l7 7M48 0l-7 7M0 48l7-7M48 48l-7-7M24 0v7M24 48v-7M0 24h7M48 24h-7"/></g></pattern></defs><rect width="100%" height="100%" fill="url(#' + id + ')"/></svg>'; };
  const svg = (vb, body, cls) => '<svg class="art ' + (cls || '') + '" viewBox="' + vb + '" aria-hidden="true" focusable="false">' + body + '</svg>';
  const ART = {
    // a balance: what you own, weighed fairly
    scale: () => svg('0 0 120 96', '<path class="e" d="M60 14v66M38 84h44M30 26h60" fill="none" stroke-width="4" stroke-linecap="round"/><circle class="g" cx="60" cy="12" r="5"/><path class="e" d="M30 26l-14 30M30 26l14 30M90 26l-14 30M90 26l14 30" fill="none" stroke-width="2"/><path class="g" d="M12 56h36a18 9 0 0 1-36 0zM72 56h36a18 9 0 0 1-36 0z"/>', 'scale'),
    // wheat and a date palm, for the harvest
    harvest: () => svg('0 0 160 90', '<path class="e" d="M28 88V30M28 40c-8-2-12-8-12-14 8 1 12 6 12 14zm0 0c8-2 12-8 12-14-8 1-12 6-12 14zM28 54c-8-2-12-8-12-14 8 1 12 6 12 14zm0 0c8-2 12-8 12-14-8 1-12 6-12 14zM28 68c-8-2-12-8-12-14 8 1 12 6 12 14zm0 0c8-2 12-8 12-14-8 1-12 6-12 14zM28 30c-3-6-1-12 0-16 2 4 3 10 0 16z" fill="none" stroke-width="2.2" stroke-linejoin="round"/><path class="e" d="M52 88V44M52 52c-6-1-9-6-9-10 6 1 9 4 9 10zm0 0c6-1 9-6 9-10-6 1-9 4-9 10zM52 64c-6-1-9-6-9-10 6 1 9 4 9 10zm0 0c6-1 9-6 9-10-6 1-9 4-9 10z" fill="none" stroke-width="2" opacity=".7"/><path class="g" d="M118 88c-1-20 0-38 4-54h4c-3 16-4 34-3 54z"/><path class="e" d="M124 34c-14-10-30-8-38 2 14-6 26-4 38-2zm0 0c-10-14-26-18-36-12 14 0 26 4 36 12zm0 0c2-16 14-24 26-22-12 6-20 12-26 22zm0 0c12-8 26-6 34 4-14-4-24-4-34-4zm0 0c-4-14 0-24 8-30-4 10-6 18-8 30z" fill="none" stroke-width="2.2" stroke-linejoin="round"/><circle class="g" cx="118" cy="40" r="3"/><circle class="g" cx="129" cy="41" r="3"/><circle class="g" cx="123" cy="45" r="3"/><path class="e" d="M4 88h152" stroke-width="2" opacity=".5"/>', 'wide'),
    // a camel, a cow and a sheep, as calm silhouettes
    herd: () => svg('0 0 200 84', '<path class="g" d="M14 76V54c-6-4-8-12-4-18l6-10c2-4 7-4 9 0l4 8c4-10 12-12 18-4 3 4 5 10 10 10h6c2-6 0-12 4-16 3-3 8-2 9 2 1 5-2 8-5 9 0 8-3 16-9 19v20h-4V62h-6v14h-4V62c-8 1-14-1-20-4v18h-4V58l-4 18z"/><path class="e" d="M86 76V56c-6-2-6-10-2-14 4-3 30-3 38-1 4-6 10-8 14-5l6 4-4 4h-4c0 6-2 10-6 12v20h-4V62h-26v14h-4V60l-4 16z" fill="none" stroke-width="2.4" stroke-linejoin="round"/><path class="g" d="M152 76V62c-4-3-4-10 0-14 6-5 22-6 30-1 3-3 8-3 10 0l2 4-3 3h-4c-1 5-3 8-6 9v13h-4V64h-18v12h-4V64l-3 12z"/><path class="e" d="M2 78h196" stroke-width="2" opacity=".5"/>', 'wide'),
    // a crescent over a lantern-like arch, for the rules
    learn: () => svg('0 0 120 90', '<path class="e" d="M30 86V44a30 30 0 0 1 60 0v42" fill="none" stroke-width="3"/><path class="e" d="M40 86V48a20 20 0 0 1 40 0v38" fill="none" stroke-width="2" opacity=".6"/><path class="g" d="M66 8a12 12 0 1 0 8 20 10 10 0 1 1-8-20z"/><path class="e" d="M20 86h80" stroke-width="3" stroke-linecap="round"/>'),
  };
  const band = (art) => '<div class="band" aria-hidden="true">' + pattern() + '<span class="bart">' + art + '</span></div>';

  /* ---------- views ---------- */
  let view = 'home', step = 1;
  function route() { const h = (location.hash || '').replace(/^#\/?/, ''); view = ['home', 'wealth', 'farm', 'learn', 'settings'].includes(h) ? h : 'home'; render(); const m = $('#main'); if (m && document.activeElement !== m && routed) m.focus({ preventScroll: true }); routed = true; window.scrollTo(0, 0); }
  let routed = false;
  const NAV = [['home', 'home', 'navHome'], ['wealth', 'wealth', 'navWealth'], ['farm', 'farm', 'navFarm', 'navFarmShort'], ['learn', 'learn', 'navLearn']];
  // shown once after v1 data loads under the v2 rules: what changed, and a one-tap way back to the previous choices
  function rulesNotice() {
    if (S.notice !== 'rules2' || !rulesChanges(S).length) return '';
    return '<section class="notice" aria-labelledby="rn-h"><h2 id="rn-h" tabindex="-1">' + esc(t('rulesNewH')) + '</h2><p>' + esc(t('rulesNewP')) + '</p><ul>' + rulesChanges(S).map((k) => '<li>' + esc(t(k === 'debts' ? 'rulesNewDebts' : 'rulesNewShares')) + '</li>').join('') + '</ul>' +
      '<div class="row"><button class="btn p" type="button" data-act="rulesKeep">' + esc(t('rulesKeep')) + '</button><button class="btn" type="button" data-act="rulesOk">' + esc(t('rulesOk')) + '</button><a class="btn q" href="#/settings">' + esc(t('rulesSettings')) + '</a></div></section>';
  }
  function shell(inner, aside) {
    const nav = (cls) => NAV.map(([v, i, k, ks]) => '<a href="#/' + v + '"' + (view === v ? ' aria-current="page"' : '') + (cls === 'tabs' && ks ? ' aria-label="' + esc(t(k)) + '"' : '') + '>' + ic(i) + '<span>' + esc(t(cls === 'tabs' && ks ? ks : k)) + '</span></a>').join('') + (cls === 'side' ? '<a href="#/settings"' + (view === 'settings' ? ' aria-current="page"' : '') + '>' + ic('gear') + '<span>' + esc(t('navSettings')) + '</span></a>' : '');
    const today = todayIso();
    return '<header class="top"><div class="in"><a class="brand" href="#/home"><img src="../icon.svg" alt="" width="36" height="36"><span><b>' + esc(t('app')) + '</b><small>' + esc(hDate(today)) + '</small></span></a><span class="grow"></span>' +
      '<button class="ib" type="button" data-act="hide" aria-pressed="' + (S.set.hide ? 'true' : 'false') + '" aria-label="' + esc(t('hideAmounts')) + '" title="' + esc(t('hideAmounts')) + '">' + ic(S.set.hide ? 'eyeoff' : 'eye') + '</button>' +
      '<button class="ib" type="button" data-act="lang" aria-label="' + esc(t('language')) + '" title="' + esc(t('language')) + '">' + ic('globe') + '<span>' + esc(L === 'zh-Hans' ? '中文' : L.toUpperCase()) + '</span></button>' +
      '<a class="ib" href="#/settings" aria-label="' + esc(t('navSettings')) + '" title="' + esc(t('navSettings')) + '"' + (view === 'settings' ? ' aria-current="page"' : '') + '>' + ic('gear') + '</a></div></header>' +
      '<div class="lay' + (aside ? '' : ' wide') + '"><nav class="side" aria-label="' + esc(t('app')) + '">' + nav('side') + '</nav><main id="main" tabindex="-1">' + rulesNotice() + inner + foot() + '</main>' + (aside ? '<aside class="aside" aria-label="' + esc(t('yourZakat')) + '">' + aside + '</aside>' : '') + '</div>' +
      '<nav class="tabs" aria-label="' + esc(t('app')) + '">' + nav('tabs') + '</nav>';
  }
  const foot = () => '<div class="foot">' + SUMMIT + '<span>' + esc(t('madeBy')) + '</span><a href="/privacy/zakati/' + (L === 'ar' || L === 'fr' ? '?lang=' + L : '') + '">' + esc(t('privacy')) + '</a><a href="/solutions/faith/zakati/' + (L === 'ar' || L === 'fr' ? '?lang=' + L : '') + '">' + esc(t('about')) + '</a></div>';

  function priceBanner() {
    if (fetching) return '<div class="banner" role="status">' + esc(t('pricesLoading')) + '</div>';
    const pr = P(), cur = S.set.cur, g = ZK.metalPrice(pr, 'xau', cur), s = ZK.metalPrice(pr, 'xag', cur);
    if (!g || !s) return '<div class="banner"><span><b>' + esc(t('noPricesH')) + '</b> ' + esc(t('noPricesP')) + '</span></div><div class="row" style="margin:-4px 0 14px"><button class="btn" type="button" data-act="prices">' + ic('refresh') + esc(t('tryAgain')) + '</button><button class="btn" type="button" data-act="manualPrices">' + esc(t('enterPrices')) + '</button></div>';
    if (priceAge() > 3 && !(S.prices.manual.xau && S.prices.manual.base === cur)) return '<div class="banner"><span><b>' + esc(t('oldPricesH')) + '</b> ' + esc(t('oldPricesP', priceDayText())) + '</span></div>';
    return '';
  }
  function summaryCard(c) {
    const w = c.w; const n = w.nisab;
    let pct = 0, mark = 50; if (n.ok && n.minor > 0n) { const max = (w.net > n.minor * 2n ? w.net : n.minor * 2n); pct = Number((w.net * 1000n) / (max || 1n)) / 10; mark = Number((n.minor * 1000n) / (max || 1n)) / 10; }
    const status = !S.set.nisab ? '' : !n.ok ? '<span class="st off">' + esc(t('needPrice')) + '</span>' : w.above ? '<span class="st on">✓ ' + esc(t('aboveNisab')) + '</span>' : '<span class="st off">' + esc(t('belowNisab')) + '</span>';
    return '<section class="hero" aria-labelledby="hz">' + pattern('hp') + '<span class="kick" id="hz">' + esc(t('zakatOnWealth')) + '</span><p class="amt' + amtLen(money(w.due)) + '" aria-live="polite">' + M(w.due) + '</p>' + status +
      '<div class="bar" role="img" aria-label="' + esc(n.ok ? t('barLabel', money(w.net), money(n.minor)) : t('needPrice')) + '"><i style="width:' + Math.min(100, pct) + '%"></i>' + (n.ok ? '<s style="inset-inline-start:calc(' + mark + '% - 1px)"></s>' : '') + '</div>' +
      '<div class="legend"><span>' + esc(t('netWealth')) + ': ' + M(w.net) + '</span><span><b>' + esc(t('nisabShort', t(S.set.nisab === 'gold' ? 'gold' : 'silver'), num(+(n.grams || 0), 2))) + '</b>: ' + (n.ok ? M(n.minor) : '—') + ' <button class="why" type="button" data-why="nisab" style="padding:0 12px;margin-inline-start:4px">' + esc(t('why')) + '</button></span></div>' +
      '<p class="disc">' + esc(t('disclaimer')) + '</p></section>';
  }
  function zdayCard() {
    const z = S.set.zday, today = todayIso();
    if (!z) return '<section class="card sec" aria-labelledby="zd"><h2 id="zd">' + esc(t('zdayH')) + '</h2><p class="muted">' + esc(t('zdayNone')) + '</p><button class="btn p" type="button" data-act="zday">' + ic('cal') + esc(t('zdayChoose')) + '</button></section>';
    const nx = ZK.nextHijri(today, z.m, z.d, S.set.adj); if (!nx) return '';
    const days = ZK.daysBetween(today, nx.iso);
    return '<section class="card sec" aria-labelledby="zd"><span class="kick" id="zd">' + esc(t('zdayH')) + '</span><h2 style="margin:6px 0 2px;font-family:var(--fs);font-size:24px">' + esc(hDate(nx.iso)) + '</h2><p class="muted">' + esc(gDate(nx.iso)) + ' · <b>' + esc(days === 0 ? t('today') : t('inDays', num(days, 0))) + '</b></p>' + (z.m === 9 ? '<p class="small muted">' + esc(t('moonNote')) + '</p>' : '') + '<div class="row" style="margin-top:8px"><button class="btn" type="button" data-act="ics">' + ic('cal') + esc(t('addCal')) + '</button><button class="btn q" type="button" data-act="zday">' + esc(t('change')) + '</button></div></section>';
  }
  function itemTitle(it) { if (it.type === 'livestock_trade') return t('ty_livestock_trade') + ' · ' + t('k_' + it.kind); return it.name || t('ty_' + (it.type === 'owed' ? 'owed' : it.type)); }
  function itemSub(it) {
    if (it.type === 'gold' || it.type === 'silver') return '\u2068' + num(it.mg / 1000, 3) + ' g\u2069 · \u2068' + it.karat + 'k\u2069' + (it.worn ? ' · ' + t('worn') : ''); // isolated, so '187,500 g · 21k' keeps its order in Arabic
    if (it.type === 'shares') return it.mode === 'trade' ? t('sharesTrade') : t('sharesLongPct', num(+(it.pct || ZK.sharesDefault(R, S.set.school || 'texts')), 2));
    if (it.type === 'owed') return t(it.owed === 'doubtful' ? 'owedDoubtful' : 'owedStrong');
    return it.cur !== S.set.cur ? money(it.amount, it.cur) : '';
  }
  function breakdown(c, edit) {
    const w = c.w; const byId = Object.fromEntries(w.lines.map((l) => [l.id, l]));
    const rows = c.items.map((it) => { const l = byId[it.id] || {}; const key = l.key || it.type;
      const lab = '<span class="ico" aria-hidden="true">' + (ICON[it.type] || '•') + '</span><span class="t"><b>' + esc(itemTitle(it)) + '</b><small>' + esc(itemSub(it)) + (l.note === 'jewel_exempt' ? ' · ' + esc(t('jewelExempt')) : '') + '</small></span>';
      const val = '<span class="v">' + (l.zakatable == null ? '<span class="err">' + esc(t('noRate')) + '</span>' : M(l.zakatable)) + (l.value != null && l.zakatable != null && l.value !== l.zakatable ? '<small>' + esc(t('ofValue', money(l.value))) + '</small>' : '') + '</span>';
      return '<li class="li">' + (edit && it.type !== 'livestock_trade' ? '<button class="ed" type="button" data-edit="' + esc(it.id) + '" aria-label="' + esc(t('edit') + ': ' + itemTitle(it)) + '">' + lab + val + '</button>' : '<div class="ed">' + lab + val + '</div>') + '<button class="why q1" type="button" data-why="' + esc(l.note === 'jewel_exempt' || l.note === 'jewel_counted' ? 'jewel' : key) + '" aria-label="' + esc(t('why') + ' ' + itemTitle(it)) + '" title="' + esc(t('why')) + '">?</button></li>'; }).join('');
    const drows = S.debts.map((d) => { const v = ZK.convert(P(), BigInt(d.amount), d.cur, S.set.cur); const lab = '<span class="ico" aria-hidden="true">➖</span><span class="t"><b>' + esc(d.name || t('debt')) + '</b><small>' + esc(w.debtMode === 'deduct' ? t('deducted') : t('notDeducted')) + '</small></span><span class="v">' + (v == null ? '<span class="err">' + esc(t('noRate')) + '</span>' : '−' + M(v)) + '</span>';
      return '<li class="li">' + (edit ? '<button class="ed" type="button" data-editdebt="' + esc(d.id) + '" aria-label="' + esc(t('edit') + ': ' + (d.name || t('debt'))) + '">' + lab + '</button>' : '<div class="ed">' + lab + '</div>') + '<button class="why q1" type="button" data-why="debts" aria-label="' + esc(t('why') + ' ' + (d.name || t('debt'))) + '" title="' + esc(t('why')) + '">?</button></li>'; }).join('');
    if (!rows && !drows) return '<p class="muted">' + esc(t('emptyWealth')) + '</p>';
    return '<ul class="list">' + rows + drows + '</ul><div class="tot"><span>' + esc(t('netWealth')) + '</span><span>' + M(w.net) + '</span></div><div class="tot" style="border-top:0;padding-top:6px;color:var(--gold)"><span>' + esc(t('zakatDue')) + ' (' + esc(pct(w.rate)) + ') <button class="why" type="button" data-why="rate" style="padding:0 12px">' + esc(t('why')) + '</button></span><span>' + M(w.due) + '</span></div>';
  }
  const animal = (a, k) => (k == null ? '' : num(k, 0) + ' × ') + t('an_' + a);
  const dueText = (lst) => lst.map(([a, k]) => animal(a, k)).join(' + ');
  function farmSummary(c) {
    const out = [];
    for (const [k, e] of KINDS) { const r = c.herd[k]; if (!S.herd[k].count) continue; out.push('<li class="li"><span class="ico" aria-hidden="true">' + e + '</span><span class="t"><b>' + esc(t('k_' + k)) + ' · ' + esc(num(S.herd[k].count, 0)) + '</b><small>' + esc(r.why === 'due' ? dueText(r.due) : t('lv_' + r.why, num(r.min || 0, 0))) + '</small></span></li>'); }
    for (const { c: cr, r } of c.crops) out.push('<li class="li"><span class="ico" aria-hidden="true">🌾</span><span class="t"><b>' + esc(cr.name || t('cat_' + cr.cat)) + '</b><small>' + esc(r.why === 'due' ? t('hvDue', kg(r.dueG), pct(r.rate)) : t('hv_' + r.why, kg(r.nisabG || 0))) + '</small></span>' + (r.dueValue != null ? '<span class="v">' + M(r.dueValue) + '</span>' : '') + '</li>');
    return out.length ? '<section class="card sec" aria-labelledby="fs"><h2 id="fs">' + esc(t('farmH')) + '</h2><ul class="list">' + out.join('') + '</ul><p class="small muted">' + esc(t('farmApart')) + '</p></section>' : '';
  }
  function pricesCard() {
    const pr = P(), cur = S.set.cur, g = ZK.metalPrice(pr, 'xau', cur), s = ZK.metalPrice(pr, 'xag', cur); if (!g || !s) return '';
    const one = (f) => ZK.round(ZK.mul(f, ZK.F(10n ** BigInt(ZK.dec(cur)))));
    const manual = S.prices.manual.base === cur && (S.prices.manual.xau || S.prices.manual.xag);
    const f = S.prices.fetched; const when = f ? priceDayText() : '';
    return '<section class="card sec" aria-labelledby="pc"><h2 id="pc">' + esc(t('pricesH')) + '</h2><ul class="list"><li class="li"><span class="ico" aria-hidden="true">🪙</span><span class="t"><b>' + esc(t('gold1g')) + '</b></span><span class="v">' + M(one(g)) + '</span></li><li class="li"><span class="ico" aria-hidden="true">🥈</span><span class="t"><b>' + esc(t('silver1g')) + '</b></span><span class="v">' + M(one(s)) + '</span></li></ul><p class="small muted">' + esc(manual ? t('pricesMine') : f ? t('pricesFrom', f.source, when) : '') + '</p><div class="row"><button class="btn" type="button" data-act="prices">' + ic('refresh') + esc(t('update')) + '</button><button class="btn q" type="button" data-act="manualPrices">' + esc(t('enterPrices')) + '</button></div></section>';
  }
  function vHome(c) {
    const main = '<h1 class="vh">' + esc(t('navHome')) + '</h1>' + priceBanner() + summaryCard(c) +
      '<div class="row" style="margin-top:14px"><a class="btn p" href="#/wealth">' + esc(t('updateWealth')) + '</a><button class="btn" type="button" data-act="print">' + ic('print') + esc(t('print')) + '</button></div>' +
      zdayCard() + '<section class="card sec" aria-labelledby="bd"><h2 id="bd">' + esc(t('breakdown')) + '</h2>' + breakdown(c, false) + '</section>' + farmSummary(c) + pricesCard();
    return shell(main, '');
  }
  const asideSum = (c) => summaryCard(c) + zdayCard();
  function vWealth(c) {
    const tiles = TYPES.map(([k, e]) => '<button class="tile" type="button" data-add="' + k + '"><span aria-hidden="true">' + e + '</span>' + esc(t('ty_' + k)) + '<small>' + esc(t('tyS_' + k)) + '</small></button>').join('');
    const main = '<h1>' + esc(t('navWealth')) + '</h1><p class="muted">' + esc(t('wealthLead')) + '</p>' + band(ART.scale()) + priceBanner() +
      '<section class="card sec" aria-labelledby="mine"><h2 id="mine">' + esc(t('whatIOwn')) + '</h2>' + breakdown(c, true) + '</section>' +
      '<section class="sec" aria-labelledby="add"><h2 id="add">' + esc(t('addSomething')) + '</h2><div class="tiles">' + tiles + '</div></section>' +
      '<section class="card sec" aria-labelledby="dh"><h2 id="dh">' + esc(t('debtsH')) + '</h2><p class="muted">' + esc(t('debtsLead')) + '</p><p class="small"><b>' + esc(S.set.debts !== 'auto' ? t(c.w.debtMode === 'deduct' ? 'debtsModeMineYes' : 'debtsModeMineNo') : isTexts() ? t(c.w.debtMode === 'deduct' ? 'debtsModeYes' : 'debtsModeTexts', schoolName(S.set.school)) : t(c.w.debtMode === 'deduct' ? 'debtsModeYes' : 'debtsModeNo', schoolName(S.set.school))) + '</b> <button class="why" type="button" data-why="debts">' + esc(t('why')) + '</button></p><button class="btn" type="button" data-act="addDebt">' + ic('plus') + esc(t('addDebt')) + '</button></section>';
    return shell(main, asideSum(c));
  }
  function herdCard(k, e, c) {
    const h = S.herd[k], r = c.herd[k], K = R.livestock.kinds[k];
    const vAllowed = R.livestock.value.allowed[S.set.school || 'texts'];
    let res;
    if (!h.count) res = '';
    else if (r.why === 'due') {
      const opts = [r.due].concat(r.alts || []);
      let cash = ''; const prices = r.due.map(([a]) => a);
      if (vAllowed !== 'no') cash = '<details style="margin-top:8px"><summary style="min-height:48px;display:flex;align-items:center;cursor:pointer;font-weight:600">' + esc(t('lvCash')) + '</summary><p class="small muted">' + esc(isTexts() ? t('w_lv_value_open') + ' ' + t('disclaimer') : t('lvCash_' + vAllowed)) + '</p>' + [...new Set(prices)].map((a) => amtIn('lp--' + k + '--' + a, h.price[a], S.set.cur, t('lvPrice', animal(a)))).join('') + (() => { let tot = 0n, okk = true; for (const [a, n] of r.due) { const p = h.price[a]; if (!p || p === '0') okk = false; else tot += BigInt(p) * BigInt(n); } return okk ? '<p><b>' + esc(t('lvCashTotal')) + ': ' + M(tot) + '</b></p>' : ''; })() + '</details>';
      res = '<div class="due" role="status"><span class="small">' + esc(t('due')) + '</span><br><b>' + opts.map(dueText).map(esc).join(' <span class="muted">' + esc(t('or')) + '</span> ') + '</b>' + (r.alts && r.alts.length ? '<p class="small muted">' + esc(t('lvAlt')) + '</p>' : '') + (r.maliki ? '<p class="small">' + esc(t('lvMaliki')) + '</p>' : '') + '</div>' + cash;
    } else if (r.why === 'trade') res = '<div class="due none" role="status"><b>' + esc(t('lv_trade')) + '</b>' + amtIn('hv-' + k, h.value, S.set.cur, t('lvTradeValue')) + '</div>';
    else res = '<div class="due none" role="status"><b>' + esc(t('lv_' + r.why, num(r.min || K.min, 0))) + '</b></div>';
    const chk = (f, lab) => '<label class="chk"><input type="checkbox" data-herd="' + k + '" data-f="' + f + '"' + (h[f] ? ' checked' : '') + '>' + esc(lab) + '</label>';
    return '<section class="card" aria-labelledby="h-' + k + '"><div class="row" style="justify-content:space-between"><h3 id="h-' + k + '"><span aria-hidden="true">' + e + '</span> ' + esc(t('k_' + k)) + '</h3><span class="small muted">' + esc(t('lvFrom', num(K.min, 0))) + '</span></div>' +
      '<label class="f"><span>' + esc(t('howMany')) + '</span><span class="stepper"><button type="button" data-step="' + k + '" data-d="-1" aria-label="' + esc(t('less')) + '">−</button><input class="in num" id="hc-' + k + '" inputmode="numeric" autocomplete="off" value="' + (h.count || '') + '" placeholder="0"><button type="button" data-step="' + k + '" data-d="1" aria-label="' + esc(t('more')) + '">+</button></span></label>' +
      (h.count ? chk('grazing', t('cGrazing')) + chk('working', t('cWorking')) + chk('hawl', t('cHawl')) + chk('trade', t('cTrade')) : '') + res + '</section>';
  }
  function cropRow(x) {
    const { c, r } = x; const txt = r.why === 'due' ? t('hvDue', kg(r.dueG), pct(r.rate)) : t('hv_' + r.why, kg(r.nisabG || 0));
    return '<li class="li"><button class="ed" type="button" data-crop="' + esc(c.id) + '" aria-label="' + esc(t('edit') + ': ' + (c.name || t('cat_' + c.cat))) + '"><span class="ico" aria-hidden="true">🌾</span><span class="t"><b>' + esc(c.name || t('cat_' + c.cat)) + '</b><small>' + esc(kg(Math.round(+c.kg * 1000)) + ' · ' + t('water_' + c.water)) + '</small><small><b>' + esc(txt) + '</b>' + (r.needPrice ? ' · ' + esc(t('hvNeedPrice')) : '') + '</small></span>' + (r.dueValue != null ? '<span class="v">' + M(r.dueValue) + '</span>' : '') + '</button></li>';
  }
  function vFarm(c) {
    const main = '<h1>' + esc(t('navFarm')) + '</h1><p class="muted">' + esc(t('farmLead')) + '</p>' +
      '<section class="sec" aria-labelledby="lvh">' + band(ART.herd()) + '<div class="row" style="justify-content:space-between"><h2 id="lvh">' + esc(t('lvH')) + '</h2><button class="why" type="button" data-why="livestock">' + esc(t('why')) + '</button></div><p class="small muted">' + esc(t('lvLead')) + '</p><div class="stack herd">' + KINDS.map(([k, e]) => herdCard(k, e, c)).join('') + '</div></section>' +
      '<section class="sec" aria-labelledby="hvh">' + band(ART.harvest()) + '<div class="row" style="justify-content:space-between"><h2 id="hvh">' + esc(t('hvH')) + '</h2><button class="why" type="button" data-why="harvest">' + esc(t('why')) + '</button></div><p class="small muted">' + esc(t('hvLead', num(+S.set.cropKg, 1))) + '</p><div class="card">' + (c.crops.length ? '<ul class="list">' + c.crops.map(cropRow).join('') + '</ul>' : '<p class="muted">' + esc(t('hvEmpty')) + '</p>') + '<button class="btn" type="button" data-act="addCrop" style="margin-top:10px">' + ic('plus') + esc(t('addCrop')) + '</button></div></section>' +
      '<p class="note">' + esc(t('scholar')) + ' <a class="lnk" href="#/learn">' + esc(t('seeRules')) + '</a></p>';
    return shell(main, asideSum(c));
  }
  function tableLv(k) {
    const K = R.livestock.kinds[k]; const rows = K.bands.map((b) => '<tr><td class="n">' + num(b.from, 0) + '–' + num(b.to, 0) + '</td><td>' + esc(dueText(b.due)) + '</td></tr>').join('');
    const above = K.above.per.map((p) => t('lvEvery', num(p.every, 0), animal(p.animal))).join('; ');
    return '<div class="tw" tabindex="0" role="region" aria-label="' + esc(t('k_' + k)) + '"><table><caption>' + esc(t('k_' + k)) + '</caption><thead><tr><th scope="col">' + esc(t('thHead')) + '</th><th scope="col">' + esc(t('thDue')) + '</th></tr></thead><tbody>' + rows + '<tr><td class="n">' + num(K.above.from, 0) + '+</td><td>' + esc(above) + '</td></tr></tbody></table></div>' + (K.notes || []).map((n) => '<p class="small muted">' + esc(t('n_' + n)) + '</p>').join('');
  }
  function vLearn() {
    const H = R.harvest, LV = R.livestock, sch = ['texts', 'hanafi', 'maliki', 'shafii', 'hanbali'];
    const yn = (v) => '<td class="' + (v ? 'yes' : 'no') + '">' + esc(t(v ? 'yesW' : 'noW')) + '</td>';
    const ages = Object.keys(LV.animals).map((a) => '<li>' + esc(t('ag_' + a)) + '</li>').join('');
    const catT = '<div class="tw" tabindex="0" role="region" aria-label="' + esc(t('hvWhich')) + '"><table><caption>' + esc(t('hvWhich')) + '</caption><thead><tr><th scope="col">' + esc(t('thCrop')) + '</th>' + sch.map((s) => '<th scope="col">' + esc(schoolName(s)) + '</th>').join('') + '</tr></thead><tbody>' + CROPS.map((c) => '<tr><th scope="row">' + esc(t('cat_' + c)) + '<br><small class="muted">' + esc(t('catS_' + c)) + '</small></th>' + sch.map((s) => yn(H.categories[c][s])).join('') + '</tr>').join('') + '<tr><th scope="row">' + esc(t('hvNisabRow')) + '</th>' + sch.map((s) => yn(H.nisab.required[s])).join('') + '</tr></tbody></table></div>';
    const rateT = '<div class="tw" tabindex="0" role="region" aria-label="' + esc(t('hvRates')) + '"><table><caption>' + esc(t('hvRates')) + '</caption><thead><tr><th scope="col">' + esc(t('thWater')) + '</th><th scope="col">' + esc(t('thRate')) + '</th></tr></thead><tbody>' + ['rain', 'irrigated', 'mixed'].map((w) => '<tr><td>' + esc(t('water_' + w)) + '<br><small class="muted">' + esc(t('waterS_' + w)) + '</small></td><td class="n">' + esc(pct(H.rates[w].label)) + '</td></tr>').join('') + '</tbody></table></div>';
    const condT = '<div class="tw" tabindex="0" role="region" aria-label="' + esc(t('lvConds')) + '"><table><caption>' + esc(t('lvConds')) + '</caption><thead><tr><th scope="col">' + esc(t('thCond')) + '</th>' + sch.map((s) => '<th scope="col">' + esc(schoolName(s)) + '</th>').join('') + '</tr></thead><tbody>' + [['grazing', 'cGrazingQ'], ['notWorking', 'cNotWorkingQ'], ['hawl', 'cHawlQ']].map(([k, l]) => '<tr><th scope="row">' + esc(t(l)) + '</th>' + sch.map((s) => yn(LV.conditions[k][s])).join('') + '</tr>').join('') + '</tbody></table></div>';
    const costT = '<div class="tw" tabindex="0" role="region" aria-label="' + esc(t('hvCostsH')) + '"><table><caption>' + esc(t('hvCostsH')) + '</caption><thead><tr><th scope="col">' + esc(t('thOpinion')) + '</th><th scope="col">' + esc(t('thWho')) + '</th></tr></thead><tbody>' + H.costs.options.map((o) => '<tr><td>' + esc(t('cost_' + o)) + '</td><td>' + esc(t('costWho_' + o)) + '</td></tr>').join('') + '</tbody></table></div>';
    const src = Object.values(R.sources.sources).filter((x) => x.kind === 'scholar' || x.kind === 'body').map((s) => '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.title) + '</a></li>').join('');
    const W2 = R.wealth, open = [['jewel', 'w_jewel_h'], ['debts', 'w_debts_h'], ['nisab', 'w_nisab_h'], ['shares_long', 'ty_shares_long'], ['pension', 'ty_pension'], ['crypto', 'ty_crypto']];
    const main = '<h1>' + esc(t('navLearn')) + '</h1><p class="muted">' + esc(t('learnLead')) + '</p>' + band(ART.learn()) + '<p class="note">' + esc(t('scholar')) + '</p>' +
      '<section class="card sec hv" aria-labelledby="hvq"><h2 id="hvq">' + esc(t('hadithH')) + '</h2><p class="small muted">' + esc(t('hadithLead')) + '</p><ul class="evl">' + R.evidence.list.map((id) => evItem(id, true)).join('') + '</ul></section>' +
      '<section class="card sec" aria-labelledby="oq"><h2 id="oq">' + esc(t('openQs')) + '</h2><p>' + esc(t('openLead')) + '</p><ul class="oql">' + open.map(([k, h]) => '<li><button class="why wide" type="button" data-why="' + k + '">' + esc(t(h)) + '</button></li>').join('') + '</ul></section>' +
      '<section class="card sec"><h2>' + esc(t('w_nisab_h')) + '</h2>' + evBlock(W2.nisab.silver.evidence.concat(W2.nisab.gold.evidence, W2.rate.lunar.evidence, W2.hawl.evidence)) + '<p>' + esc(t('w_nisab_p')) + '</p><ul><li>' + esc(t('w_nisab_gold')) + '</li><li>' + esc(t('w_nisab_silver')) + '</li></ul><p>' + esc(t('w_rate_p')) + '</p></section>' +
      '<section class="card sec"><h2>' + esc(t('lvH')) + '</h2>' + evBlock(LV.evidence) + '<p>' + esc(t('w_lv_p')) + '</p>' + condT + (isTexts() ? openNote('w_lv_inferred') : '') + KINDS.map(([k]) => tableLv(k)).join('') + '<h3>' + esc(t('lvAges')) + '</h3><ul>' + ages + '</ul><p>' + esc(t('w_lv_value')) + '</p><p>' + esc(t('w_lv_trade')) + '</p></section>' +
      '<section class="card sec"><h2>' + esc(t('hvH')) + '</h2>' + evBlock(H.evidence) + '<p>' + esc(t('w_hv_p')) + '</p><p>' + esc(t('w_hv_nisab')) + '</p>' + rateT + catT + '<p class="small muted">' + esc(t('textsCol')) + ' ' + esc(t('w_hv_hanafi')) + '</p>' + costT + '</section>' +
      '<section class="card sec"><h2>' + esc(t('scholarsSources')) + '</h2><ul class="src">' + src + '</ul><p class="small muted"><a href="https://tanzil.net/" target="_blank" rel="noopener noreferrer">' + esc(t('quranText')) + '</a></p><p class="small muted">' + esc(t('noEndorse')) + '</p></section>';
    return shell(main, '');
  }
  // the 'auto' choice says what it means: the cautious option (texts) or the chosen school's view
  const dflt = (k) => t('byDefault', t(k), isTexts() ? t('cautiousTag') : schoolName(S.set.school));
  function vSettings(c) {
    const s = S.set, man = S.prices.manual, base = S.set.cur;
    const used = [...new Set(S.items.map((i) => i.cur).concat(S.debts.map((d) => d.cur), S.crops.map((x) => x.cur)).filter((x) => x && x !== base && !(['gold', 'silver'].includes(x))))];
    const rateRows = used.map((cu) => { const r = ZK.rate(P(), cu, base); const mine = man.base === base && man.rates[cu]; return '<label class="f"><span>' + esc(t('rateOf', cu, base)) + '</span><input class="in num" id="rt-' + cu + '" inputmode="decimal" autocomplete="off" value="' + esc(mine ? plain(man.rates[cu], 8) : '') + '" placeholder="' + esc(r ? num(Number(r.n) / Number(r.d), 6) : '') + '"><small>' + esc(mine ? t('rateMine') : r ? t('rateMarket') : t('noRate')) + '</small></label>'; }).join('');
    const main = '<h1>' + esc(t('navSettings')) + '</h1>' +
      '<section class="card sec"><h2>' + esc(t('setBasics')) + '</h2><label class="f"><span>' + esc(t('language')) + '</span><select class="in" id="s-lang">' + LANGS.map(([k, n]) => '<option value="' + k + '"' + (k === L ? ' selected' : '') + ' lang="' + k + '">' + esc(n) + '</option>').join('') + '</select></label>' +
      '<label class="f"><span>' + esc(t('currency')) + '</span><select class="in" id="s-cur">' + curOptions(s.cur) + '</select><small>' + esc(t('currencyHelp')) + '</small></label>' +
      fieldset(t('scholarsViews'), radios('s-school', SCHOOLS.map((x) => [x, x === 'texts' ? t('scholarsOff') : schoolName(x)]), s.school || 'texts'), t('scholarsHelp')) + '</section>' +
      '<section class="card sec"><h2>' + esc(t('setNisab')) + '</h2>' + nisabChoice(s.nisab, 's-nisab') + fieldset(t('weights'), radios('s-weights', [['common', t('weightsCommon')], ['alt', t('weightsAlt')]], s.weights)) +
      fieldset(t('yearType'), radios('s-year', [['lunar', t('yearLunar')], ['solar', t('yearSolar')]], s.year)) +
      '</section><section class="card sec"><h2>' + esc(t('openQs')) + '</h2><p class="small muted">' + esc(t('openQsHelp')) + ' <button class="why" type="button" data-why="jewel">' + esc(t('why')) + '</button></p>' +
      fieldset(t('jewelSetting'), radios('s-jewel', [['auto', dflt(R.wealth.jewellery.zakatable[s.school || 'texts'] ? 'countIt' : 'dontCount')], ['count', t('countIt')], ['exempt', t('dontCount')]], s.jewel)) +
      fieldset(t('debtsSetting'), radios('s-debts', [['auto', dflt(R.wealth.debts.deduct[s.school || 'texts'] ? 'deduct' : 'dontDeduct')], ['deduct', t('deduct')], ['none', t('dontDeduct')]], s.debts)) + '</section>' +
      '<section class="card sec"><h2>' + esc(t('setFarm')) + '</h2><label class="f"><span>' + esc(t('cropNisab')) + '</span><input class="in num" id="s-cropkg" inputmode="decimal" value="' + esc(plain(s.cropKg, 2)) + '"><small>' + esc(t('cropNisabHelp')) + '</small></label>' +
      fieldset(t('hvCostsH'), radios('s-costs', [['auto', dflt('costShort_' + (R.harvest.costs.default[s.school || 'texts'] || 'none'))]].concat(R.harvest.costs.options.map((o) => [o, t('costShort_' + o)])), s.costs)) + '</section>' +
      '<section class="card sec"><h2>' + esc(t('setCalendar')) + '</h2>' + fieldset(t('hijriAdj'), radios('s-adj', [['-1', '−1'], ['0', '0'], ['1', '+1']], String(s.adj)), t('hijriAdjHelp', hDate(todayIso()))) + '<button class="btn" type="button" data-act="zday">' + ic('cal') + esc(t('zdayChoose')) + '</button></section>' +
      '<section class="card sec"><h2>' + esc(t('pricesH')) + '</h2><p class="small muted">' + esc(t('pricesHelp')) + '</p><div class="row"><button class="btn" type="button" data-act="prices">' + ic('refresh') + esc(t('update')) + '</button><button class="btn" type="button" data-act="manualPrices">' + esc(t('enterPrices')) + '</button></div>' + (rateRows ? '<h3 style="margin-top:16px">' + esc(t('ratesH')) + '</h3>' + rateRows + '<button class="btn" type="button" data-act="saveRates">' + esc(t('save')) + '</button>' : '') + '</section>' +
      '<section class="card sec"><h2>' + esc(t('setDisplay')) + '</h2>' + fieldset(t('theme'), radios('s-theme', [['auto', t('themeAuto')], ['light', t('themeLight')], ['dark', t('themeDark')]], s.theme)) + '<label class="chk"><input type="checkbox" id="s-hide"' + (s.hide ? ' checked' : '') + '>' + esc(t('hideAmounts')) + '</label></section>' +
      '<section class="card sec"><h2>' + esc(t('setData')) + '</h2><p class="small muted">' + esc(t('dataHelp')) + '</p><div class="row"><button class="btn" type="button" data-act="export">' + esc(t('backup')) + '</button><button class="btn" type="button" data-act="import">' + esc(t('restore')) + '</button><input type="file" id="file" accept=".zakati,.json,application/json" hidden><button class="btn d" type="button" data-act="wipe">' + esc(t('wipe')) + '</button></div></section>';
    return shell(main, '');
  }
  function nisabChoice(sel, name) {
    const o = (v, em) => '<label class="opt big"><input type="radio" name="' + name + '" value="' + v + '"' + (sel === v ? ' checked' : '') + '><span class="em" aria-hidden="true">' + em + '</span><b>' + esc(t('nisab_' + v)) + (v === 'silver' ? ' <span class="tag">' + esc(t('cautiousTag')) + '</span>' : '') + '</b><small>' + esc(t('nisab_' + v + '_p')) + '</small></label>';
    return '<fieldset style="border:0;padding:0;margin:0"><legend class="vh">' + esc(t('setNisab')) + '</legend><div class="choice two">' + o('gold', '🪙') + o('silver', '🥈') + '</div></fieldset><p class="small muted" style="margin-top:10px">' + esc(t('nisabChange')) + ' <button class="why" type="button" data-why="nisab">' + esc(t('why')) + '</button></p>';
  }
  function vSetup() {
    const dots = '<div class="dots" aria-hidden="true">' + [1, 2, 3].map((i) => '<i class="' + (i <= step ? 'on' : '') + '"></i>').join('') + '</div><p class="small muted">' + esc(t('stepOf', step, 3)) + '</p>';
    let body = '';
    if (step === 1) body = '<h1 style="margin:8px 0">' + esc(t('welcomeH')) + '</h1><p class="muted">' + esc(t('welcomeP')) + '</p><h2 class="sec" style="font-size:17px">' + esc(t('language')) + '</h2><div class="langs" role="group" aria-label="' + esc(t('language')) + '">' + LANGS.map(([k, n]) => '<button type="button" data-setlang="' + k + '" lang="' + k + '" aria-pressed="' + (k === L ? 'true' : 'false') + '">' + esc(n) + '</button>').join('') + '</div><ul class="small muted" style="margin-top:18px;padding-inline-start:18px"><li>' + esc(t('promise1')) + '</li><li>' + esc(t('promise2')) + '</li><li>' + esc(t('promise3')) + '</li></ul><button class="btn p full sec" type="button" data-act="next">' + esc(t('start')) + '</button>';
    if (step === 2) body = '<h1 style="margin:8px 0">' + esc(t('s2H')) + '</h1><label class="f"><span>' + esc(t('currency')) + '</span><select class="in" id="u-cur">' + curOptions(S.set.cur || guessCur()) + '</select><small>' + esc(t('currencyHelp')) + '</small></label><div class="basis sec">' + ART.scale() + '<div><h2>' + esc(t('basisH')) + '</h2><p>' + esc(t('basisP')) + '</p><p class="small muted">' + esc(t('basisP2')) + '</p></div></div><div class="row sec"><button class="btn" type="button" data-act="back">' + esc(t('back')) + '</button><button class="btn p grow" type="button" data-act="next">' + esc(t('next')) + '</button></div>';
    if (step === 3) body = '<h1 style="margin:8px 0">' + esc(t('s3H')) + '</h1><p class="muted">' + esc(t('s3P')) + '</p>' + nisabChoice(S.set.nisab, 'u-nisab') + '<p class="err" id="u-err" role="alert"></p><div class="row sec"><button class="btn" type="button" data-act="back">' + esc(t('back')) + '</button><button class="btn p grow" type="button" data-act="finish">' + esc(t('finish')) + '</button></div>';
    return '<main class="setup" id="main" tabindex="-1">' + (step === 1 ? band(ART.scale()) : '') + '<div class="brand" style="margin-bottom:14px"><img src="../icon.svg" alt="" width="36" height="36"><span><b>' + esc(t('app')) + '</b><small>' + esc(t('tagline')) + '</small></span></div>' + dots + body + '</main>';
  }
  function guessCur() { try { const r = new Intl.Locale(navigator.language || 'en').maximize().region; const m = { QA: 'QAR', SA: 'SAR', AE: 'AED', KW: 'KWD', BH: 'BHD', OM: 'OMR', DZ: 'DZD', MA: 'MAD', TN: 'TND', EG: 'EGP', ID: 'IDR', MY: 'MYR', CN: 'CNY', NO: 'NOK', DK: 'DKK', PL: 'PLN', GB: 'GBP', US: 'USD', DE: 'EUR', FR: 'EUR', ES: 'EUR', TR: 'TRY', PK: 'PKR', IN: 'INR', SG: 'SGD' }; return m[r] || 'USD'; } catch (e) { return 'USD'; } }

  /* ---------- editors ---------- */
  function wornHelp() { const J = R.wealth.jewellery; if (S.set.jewel !== 'auto') return t(S.set.jewel === 'count' ? 'wornSetCount' : 'wornSetExempt'); return isTexts() ? t('wornHelpTexts') : t('wornHelp', schoolName(S.set.school)) + ' ' + t(J.zakatable[S.set.school] ? 'w_jewel_yes' : 'w_jewel_no') + '.'; }
  function itemDlg(type, id) {
    const it = id ? S.items.find((x) => x.id === id) : { id: '', type, name: '', cur: S.set.cur, amount: '0', mg: 0, karat: type === 'silver' ? 24 : 21, worn: false, jewel: null, mode: 'long', pct: '', owed: 'strong' };
    if (!it) return; type = it.type; let body = '<p class="small muted">' + esc(t('tyS_' + type)) + '</p><label class="f"><span>' + esc(t('nameOpt')) + '</span><input class="in" id="e-name" maxlength="60" value="' + esc(it.name) + '" placeholder="' + esc(t('ph_' + type)) + '" autocomplete="off"></label>';
    if (type === 'gold' || type === 'silver') {
      body += '<label class="f"><span>' + esc(t('grams')) + '</span><input class="in amt" id="e-g" inputmode="decimal" autocomplete="off" value="' + esc(it.mg ? plain(String(it.mg / 1000), 3) : '') + '" placeholder="0"></label>' + fieldset(t('karat'), radios('e-k', (type === 'gold' ? [24, 22, 21, 18, 14, 9] : [24, 22, 21, 18]).map((k) => [k, k + 'k']), it.karat), type === 'silver' ? t('silverKaratHelp') : t('karatHelp')) +
        '<label class="chk"><input type="checkbox" id="e-worn"' + (it.worn ? ' checked' : '') + '>' + esc(t('wornQ')) + '</label><p class="small muted">' + esc(wornHelp()) + ' <button class="why" type="button" data-why="jewel">' + esc(t('why')) + '</button></p>' +
        fieldset(t('jewelOverride'), radios('e-jw', [['', t('bySettings')], ['1', t('countIt')], ['0', t('dontCount')]], it.jewel === true ? '1' : it.jewel === false ? '0' : ''));
    } else {
      body += '<div class="pair"><span>' + amtIn('e-amt', it.amount, it.cur, t(type === 'business' ? 'amtBusiness' : type === 'pension' ? 'amtPension' : type === 'property_sale' ? 'amtProperty' : 'amount')) + '</span><label class="f"><span>' + esc(t('currencyShort')) + '</span><select class="in" id="e-cur">' + curOptions(it.cur) + '</select></label></div>';
      if (type === 'shares') body += fieldset(t('sharesWhy'), radios('e-mode', [['long', t('sharesLong')], ['trade', t('sharesTrade')]], it.mode)) + '<label class="f"><span>' + esc(t('sharesPct')) + '</span><input class="in num" id="e-pct" inputmode="decimal" value="' + esc(it.pct ? plain(it.pct, 2) : '') + '" placeholder="' + ZK.sharesDefault(R, S.set.school || 'texts') + '"><small>' + esc(t('sharesPctHelp')) + '</small></label>';
      if (type === 'owed') body += fieldset(t('owedQ'), radios('e-owed', [['strong', t('owedStrong')], ['doubtful', t('owedDoubtful')]], it.owed), t('owedHelp'));
    }
    body += '<p class="err" id="e-err" role="alert"></p>';
    openDlg(t(id ? 'editH' : 'addH', t('ty_' + type)), body, (id ? '<button class="btn d" type="button" data-act="delItem" data-id="' + esc(id) + '">' + esc(t('delete')) + '</button>' : '') + '<button class="btn p" type="button" data-act="saveItem" data-id="' + esc(id || '') + '" data-type="' + type + '">' + esc(t('save')) + '</button>', type === 'gold' || type === 'silver' ? '#e-g' : '#e-amt');
  }
  function saveItem(id, type) {
    const o = id ? S.items.find((x) => x.id === id) : { id: uid(), type, karat: 24, mode: 'long', owed: 'strong', jewel: null, mg: 0, amount: '0', cur: S.set.cur };
    o.name = str($('#e-name').value.trim(), 60);
    if (type === 'gold' || type === 'silver') { const g = readDec('e-g'); if (!g || +g <= 0 || g.split('.')[0].length > 9) { $('#e-err').textContent = t(g && +g > 0 ? 'errTooBig' : 'errNumber', 9); $('#e-g').focus(); return; } o.mg = Math.round(+g * 1000); o.karat = +rv('e-k') || 24; o.worn = $('#e-worn').checked; const j = rv('e-jw'); o.jewel = j === '1' ? true : j === '0' ? false : null; }
    else { o.cur = $('#e-cur').value; const raw = $('#e-amt').value; const v = ZK.normNum(raw, decSep()); if (!v || tooBig(v)) { $('#e-err').textContent = t(v ? 'errTooBig' : 'errNumber', MAXD); $('#e-amt').focus(); return; } o.amount = ZK.toMinor(v, o.cur).toString(); if (type === 'shares') { o.mode = rv('e-mode') || 'long'; o.pct = readDec('e-pct'); if (o.pct && +o.pct > 100) { $('#e-err').textContent = t('errPct'); return; } } if (type === 'owed') o.owed = rv('e-owed') || 'strong'; }
    if (!id) S.items.push(o); save(); closeDlg(); render(); toast(t('saved'));
  }
  function debtDlg(id) {
    const d = id ? S.debts.find((x) => x.id === id) : { name: '', cur: S.set.cur, amount: '0' }; if (!d) return;
    openDlg(t(id ? 'editDebt' : 'addDebt'), '<p class="small muted">' + esc(t('debtsLead')) + '</p><label class="f"><span>' + esc(t('nameOpt')) + '</span><input class="in" id="e-name" maxlength="60" value="' + esc(d.name) + '" placeholder="' + esc(t('ph_debt')) + '" autocomplete="off"></label><div class="pair"><span>' + amtIn('e-amt', d.amount, d.cur, t('amount')) + '</span><label class="f"><span>' + esc(t('currencyShort')) + '</span><select class="in" id="e-cur">' + curOptions(d.cur) + '</select></label></div><p class="err" id="e-err" role="alert"></p>',
      (id ? '<button class="btn d" type="button" data-act="delDebt" data-id="' + esc(id) + '">' + esc(t('delete')) + '</button>' : '') + '<button class="btn p" type="button" data-act="saveDebt" data-id="' + esc(id || '') + '">' + esc(t('save')) + '</button>', '#e-amt');
  }
  function cropDlg(id) {
    const c = id ? S.crops.find((x) => x.id === id) : { name: '', cat: 'staple', kg: '', water: 'rain', cur: S.set.cur, price: '', costs: '', debts: '' }; if (!c) return;
    const sch = S.set.school || 'texts', mode = S.set.costs === 'auto' ? R.harvest.costs.default[sch] : S.set.costs;
    openDlg(t(id ? 'editCrop' : 'addCrop'), '<label class="f"><span>' + esc(t('cropName')) + '</span><input class="in" id="c-name" maxlength="60" value="' + esc(c.name) + '" placeholder="' + esc(t('ph_crop')) + '" autocomplete="off"></label>' +
      fieldset(t('cropKind'), '<div class="choice">' + CROPS.map((k) => '<label class="opt"><input type="radio" name="c-cat" value="' + k + '"' + (c.cat === k ? ' checked' : '') + '><b>' + esc(t('cat_' + k)) + '</b><small>' + esc(t('catS_' + k)) + '</small></label>').join('') + '</div>') +
      '<label class="f"><span>' + esc(t('cropKg')) + '</span><input class="in amt" id="c-kg" inputmode="decimal" autocomplete="off" value="' + esc(c.kg && c.kg !== '0' ? plain(c.kg, 3) : '') + '" placeholder="0"><small>' + esc(t('cropKgHelp')) + '</small></label>' +
      fieldset(t('waterQ'), '<div class="choice">' + ['rain', 'irrigated', 'mixed'].map((w) => '<label class="opt"><input type="radio" name="c-water" value="' + w + '"' + (c.water === w ? ' checked' : '') + '><b>' + esc(t('water_' + w)) + ' · ' + R.harvest.rates[w].label + '</b><small>' + esc(t('waterS_' + w)) + '</small></label>').join('') + '</div>') +
      '<div class="pair"><span>' + amtIn('c-price', c.price, c.cur, t('cropPrice'), t('cropPriceHelp')) + '</span><label class="f"><span>' + esc(t('currencyShort')) + '</span><select class="in" id="c-cur">' + curOptions(c.cur) + '</select></label></div>' +
      (mode === 'costs' ? amtIn('c-costs', c.costs, c.cur, t('cropCosts'), t('cropCostsHelp')) : mode === 'debts' ? amtIn('c-debts', c.debts, c.cur, t('cropDebts'), t('cropDebtsHelp')) : '<p class="small muted">' + esc(t('cost_none')) + '</p>') + '<p class="err" id="e-err" role="alert"></p>',
      (id ? '<button class="btn d" type="button" data-act="delCrop" data-id="' + esc(id) + '">' + esc(t('delete')) + '</button>' : '') + '<button class="btn p" type="button" data-act="saveCrop" data-id="' + esc(id || '') + '">' + esc(t('save')) + '</button>', '#c-kg');
  }
  function saveCrop(id) {
    const o = id ? S.crops.find((x) => x.id === id) : { id: uid() };
    const k = readDec('c-kg'); if (!k || +k <= 0 || tooBig(k)) { $('#e-err').textContent = t('errNumber'); $('#c-kg').focus(); return; }
    o.name = str($('#c-name').value.trim(), 60); o.cat = rv('c-cat') || 'staple'; o.kg = k; o.water = rv('c-water') || 'rain'; o.cur = $('#c-cur').value;
    const pr = readMinor('c-price', o.cur); o.price = pr === '0' ? '' : pr;
    if ($('#c-costs')) { const v = readMinor('c-costs', o.cur); o.costs = v === '0' ? '' : v; } if ($('#c-debts')) { const v = readMinor('c-debts', o.cur); o.debts = v === '0' ? '' : v; }
    if (!id) S.crops.push(o); save(); closeDlg(); render(); toast(t('saved'));
  }
  function zdayDlg() {
    const z = S.set.zday || { m: 9, d: 1 };
    const pre = [[9, 1, 'pre_r1'], [9, 27, 'pre_r27'], [1, 1, 'pre_m1']];
    openDlg(t('zdayH'), '<p class="muted">' + esc(t('zdayP')) + '</p><div class="choice">' + pre.map(([m, d, k]) => '<label class="opt"><input type="radio" name="z-pre" value="' + m + '-' + d + '"' + (z.m === m && z.d === d ? ' checked' : '') + '><b>' + esc(t(k)) + '</b><small>' + esc((() => { const n = ZK.nextHijri(todayIso(), m, d, S.set.adj); return n ? hDate(n.iso) + ' · ' + gDate(n.iso) : ''; })()) + '</small></label>').join('') + '<label class="opt"><input type="radio" name="z-pre" value="own"' + (pre.some(([m, d]) => z.m === m && z.d === d) ? '' : ' checked') + '><b>' + esc(t('pre_own')) + '</b></label></div>' +
      '<div class="pair" style="grid-template-columns:1fr 1fr;margin-top:10px"><label class="f"><span>' + esc(t('hMonth')) + '</span><select class="in" id="z-m">' + Array.from({ length: 12 }, (_, i) => '<option value="' + (i + 1) + '"' + (z.m === i + 1 ? ' selected' : '') + '>' + (i + 1) + ' · ' + esc(hMonth(i + 1)) + '</option>').join('') + '</select></label><label class="f"><span>' + esc(t('hDay')) + '</span><select class="in" id="z-d">' + Array.from({ length: 30 }, (_, i) => '<option' + (z.d === i + 1 ? ' selected' : '') + '>' + (i + 1) + '</option>').join('') + '</select></label></div><p class="small muted">' + esc(t('zdayHelp')) + '</p>',
      '<button class="btn p" type="button" data-act="saveZday">' + esc(t('save')) + '</button>');
  }
  function pricesDlg() {
    const m = S.prices.manual, cur = S.set.cur, mine = m.base === cur;
    openDlg(t('enterPrices'), '<p class="muted">' + esc(t('manualP', cur)) + '</p><label class="f"><span>' + esc(t('gold1gIn', cur)) + '</span><input class="in amt" id="m-xau" inputmode="decimal" autocomplete="off" value="' + esc(mine && m.xau ? plain(m.xau, 4) : '') + '"></label><label class="f"><span>' + esc(t('silver1gIn', cur)) + '</span><input class="in amt" id="m-xag" inputmode="decimal" autocomplete="off" value="' + esc(mine && m.xag ? plain(m.xag, 4) : '') + '"></label><p class="small muted">' + esc(t('manualHelp')) + '</p>',
      '<button class="btn" type="button" data-act="clearManual">' + esc(t('useMarket')) + '</button><button class="btn p" type="button" data-act="saveManual">' + esc(t('save')) + '</button>');
  }

  /* ---------- calendar file, print, backup ---------- */
  function ics() {
    const z = S.set.zday; if (!z) return; const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Auress Labs//Zakati//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    const e = (s) => String(s).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    let from = todayIso();
    for (let i = 0; i < 3; i++) { const n = ZK.nextHijri(from, z.m, z.d, S.set.adj); if (!n) break; const d1 = n.iso.replace(/-/g, ''), d2 = new Date(Date.parse(n.iso + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10).replace(/-/g, '');
      out.push('BEGIN:VEVENT', 'UID:zakati-' + d1 + '@auresslabs.com', 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + d1, 'DTEND;VALUE=DATE:' + d2, 'SUMMARY:' + e(t('icsTitle') + ' · ' + hDate(n.iso)), 'DESCRIPTION:' + e(t('icsDesc')), 'TRANSP:TRANSPARENT',
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + e(t('icsSoon')), 'TRIGGER:-P7D', 'END:VALARM', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + e(t('icsTitle')), 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT');
      from = new Date(Date.parse(n.iso + 'T12:00:00Z') + 864e5 * 2).toISOString().slice(0, 10); }
    out.push('END:VCALENDAR'); download('zakati-zakat-day.ics', out.map(fold).join('\r\n') + '\r\n', 'text/calendar;charset=utf-8'); toast(t('icsDone'));
  }
  // RFC 5545 3.1: lines of at most 75 octets; a longer line goes on in lines that start with one space. Cut between
  // characters (code points), so a UTF-8 sequence (Arabic, Chinese) is never split.
  const u8len = (ch) => { const c = ch.codePointAt(0); return c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4; };
  function fold(line) { const parts = []; let cur = '', n = 0, max = 75; for (const ch of line) { const b = u8len(ch); if (n + b > max) { parts.push(cur); cur = ''; n = 0; max = 74; } cur += ch; n += b; } parts.push(cur); return parts.join('\r\n '); }
  function download(name, text, type) { const u = URL.createObjectURL(new Blob([text], { type })); const a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
  function printIt() {
    const c = calc(), w = c.w, p = $('#print');
    const rows = c.items.map((it) => { const l = w.lines.find((x) => x.id === it.id) || {}; return '<tr><td>' + esc(itemTitle(it)) + '</td><td>' + esc(l.value == null ? '—' : money(l.value)) + '</td><td>' + esc(l.zakatable == null ? '—' : money(l.zakatable)) + '</td></tr>'; }).join('');
    p.innerHTML = '<h1>' + esc(t('app')) + ' · ' + esc(t('printH')) + '</h1><p>' + esc(gDate(todayIso()) + ' · ' + hDate(todayIso())) + '</p><p>' + esc(t('basisShort')) + ': ' + esc(schoolName(S.set.school)) + ' · ' + esc(t('nisabShort', t(S.set.nisab || 'silver'), num(+(w.nisab.grams || 0), 2))) + ': ' + esc(w.nisab.ok ? money(w.nisab.minor) : '—') + '</p><table style="width:100%"><thead><tr><th>' + esc(t('thItem')) + '</th><th>' + esc(t('thValue')) + '</th><th>' + esc(t('thCounted')) + '</th></tr></thead><tbody>' + rows + '</tbody></table><p>' + esc(t('debtsH')) + ': ' + esc(money(w.debts)) + '</p><p><b>' + esc(t('netWealth')) + ': ' + esc(money(w.net)) + '</b></p><p><b>' + esc(t('zakatDue')) + ' (' + esc(pct(w.rate)) + '): ' + esc(money(w.due)) + '</b></p>' +
      KINDS.filter(([k]) => S.herd[k].count).map(([k]) => '<p>' + esc(t('k_' + k)) + ' (' + S.herd[k].count + '): ' + esc(c.herd[k].why === 'due' ? dueText(c.herd[k].due) : t('lv_' + c.herd[k].why, c.herd[k].min || '')) + '</p>').join('') + c.crops.map(({ c: cr, r }) => '<p>' + esc((cr.name || t('cat_' + cr.cat)) + ': ' + (r.why === 'due' ? t('hvDue', kg(r.dueG), pct(r.rate)) : t('hv_' + r.why, kg(r.nisabG || 0)))) + '</p>').join('') + '<p style="margin-top:20px;font-size:10pt">' + esc(t('disclaimer')) + ' ' + esc(t('printFoot')) + '</p>';
    window.print();
  }
  const b64 = (u8) => btoa(String.fromCharCode(...u8)), unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  async function keyFrom(pass, salt) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
  function exportDlg() { openDlg(t('backup'), '<p class="muted">' + esc(t('backupP')) + '</p><label class="f"><span>' + esc(t('passOpt')) + '</span><input class="in" id="b-pass" type="password" autocomplete="new-password" minlength="8"><small>' + esc(t('passHelp')) + '</small></label><p class="err" id="e-err" role="alert"></p>', '<button class="btn p" type="button" data-act="doExport">' + esc(t('download')) + '</button>'); }
  async function doExport() {
    const pass = $('#b-pass').value; const data = JSON.stringify(S); let file;
    if (pass) { if (pass.length < 8) { $('#e-err').textContent = t('errPass'); return; } const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)); const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFrom(pass, salt), new TextEncoder().encode(data))); file = JSON.stringify({ app: 'zakati', v: 1, enc: { kdf: 'PBKDF2-SHA256-310000', salt: b64(salt), iv: b64(iv), ct: b64(ct) } }); }
    else file = JSON.stringify({ app: 'zakati', v: 1, data: S });
    download('zakati-backup-' + todayIso() + '.zakati', file, 'application/json'); closeDlg(); toast(t('backupDone'));
  }
  let pending = null;
  async function readFile(f) {
    try { const j = JSON.parse(await f.text()); if (!j || j.app !== 'zakati') throw new Error('x'); if (j.enc) { pending = j.enc; openDlg(t('restore'), '<label class="f"><span>' + esc(t('passQ')) + '</span><input class="in" id="b-pass" type="password" autocomplete="current-password"></label><p class="err" id="e-err" role="alert"></p>', '<button class="btn p" type="button" data-act="doDecrypt">' + esc(t('restore')) + '</button>'); return; } restore(j.data); }
    catch (e) { toast(t('restoreFail')); }
  }
  async function doDecrypt() { try { const e = pending; const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(e.iv) }, await keyFrom($('#b-pass').value, unb64(e.salt)), unb64(e.ct)); restore(JSON.parse(new TextDecoder().decode(pt))); } catch (x) { $('#e-err').textContent = t('errPassWrong'); } }
  function restore(d) { if (!confirm(t('restoreQ'))) return; S = clean(d); S.done = !!(S.set.nisab && S.set.cur); save(); closeDlg(); applyLang(S.set.lang || L).then(() => { render(); const h = $('#rn-h'); if (h) h.focus(); }); toast(t('restoreDone')); }

  /* ---------- language, theme ---------- */
  async function applyLang(l) { l = LCODES.includes(l) ? l : 'en'; await loadLang(l); L = l; const h = document.documentElement; h.lang = l; h.dir = l === 'ar' ? 'rtl' : 'ltr'; document.title = t('app') + ' · ' + t('tagline'); nfC.x = 0; Object.keys(nfC).forEach((k) => delete nfC[k]); Object.keys(nfP).forEach((k) => delete nfP[k]); }
  function applyTheme() { const r = document.documentElement; if (S.set.theme === 'auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', S.set.theme); document.body.classList.toggle('hide', !!S.set.hide); }
  function langDlg() { openDlg(t('language'), '<div class="langs" role="group" aria-label="' + esc(t('language')) + '">' + LANGS.map(([k, n]) => '<button type="button" data-setlang="' + k + '" lang="' + k + '" aria-pressed="' + (k === L ? 'true' : 'false') + '">' + esc(n) + '</button>').join('') + '</div>'); }

  /* ---------- render ---------- */
  function render() {
    applyTheme(); const app = $('#app');
    if (!R) { app.innerHTML = '<main class="setup" id="main"><p>' + esc(t('loading')) + '</p></main>'; return; }
    if (!S.done) { app.innerHTML = vSetup(); return; }
    const c = calc(), ae = document.activeElement, onH1 = ae && ae.matches('#main h1'), onRn = ae && ae.id === 'rn-h';
    app.innerHTML = view === 'wealth' ? vWealth(c) : view === 'farm' ? vFarm(c) : view === 'learn' ? vLearn(c) : view === 'settings' ? vSettings(c) : vHome(c);
    if (onRn && $('#rn-h')) $('#rn-h').focus({ preventScroll: true }); else if (onH1) { const h = $('#main h1'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } } // a price refresh keeps the heading focus
  }
  // live updates on the farm screen without losing focus
  function softUpdate() { const a = document.activeElement, id = a && a.id, s0 = a && a.selectionStart; render(); if (id && $('#' + id)) { const e = $('#' + id); e.focus(); try { if (s0 != null) e.setSelectionRange(s0, s0); } catch (x) { /* select */ } } }

  /* ---------- events ---------- */
  document.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button,[data-act]'); if (!b) return;
    if (b.dataset.why) return whyDlg(b.dataset.why);
    if (b.dataset.add) return itemDlg(b.dataset.add);
    if (b.dataset.edit) return itemDlg(null, b.dataset.edit);
    if (b.dataset.editdebt) return debtDlg(b.dataset.editdebt);
    if (b.dataset.crop) return cropDlg(b.dataset.crop);
    if (b.dataset.setlang) { S.set.lang = b.dataset.setlang; save(); await applyLang(b.dataset.setlang); closeDlg(); render(); live(t('langChanged')); return; }
    if (b.dataset.step) { const k = b.dataset.step, h = S.herd[k]; h.count = Math.max(0, (h.count || 0) + +b.dataset.d); save(); softUpdate(); const e = $('[data-step="' + k + '"][data-d="' + b.dataset.d + '"]'); if (e) e.focus(); return; }
    const a = b.dataset.act; if (!a) return;
    if (a === 'close') return closeDlg();
    if (a === 'next') { if (step === 2) { S.set.cur = $('#u-cur').value; if (!S.set.school) S.set.school = 'texts'; save(); } if (step === 1 && !S.set.lang) { S.set.lang = L; save(); } step++; render(); $('#main').focus(); return; }
    if (a === 'back') { step = Math.max(1, step - 1); render(); $('#main').focus(); return; }
    if (a === 'rulesKeep' || a === 'rulesOk') {
      if (a === 'rulesKeep') { if (S.set.debts === 'auto') S.set.debts = 'deduct'; for (const it of sharesNoPct(S)) it.pct = '25'; } /* only what v1 decided for them: an explicit choice stays */
      S.notice = ''; save(); render(); const h1 = $('#main h1'); if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus(); }
      toast(t(a === 'rulesKeep' ? 'rulesKept' : 'rulesAccepted')); return;
    }
    if (a === 'finish') { const n = rv('u-nisab'); if (!n) { $('#u-err').textContent = t('errNisab'); return; } S.set.nisab = n; S.done = true; save(); history.replaceState(null, '', '#/home'); route(); /* replaceState: no hashchange, so a second render cannot drop this focus */ const h1 = $('#main h1'); if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus(); } if (ageDays() > 0.5) fetchPrices(false); return; }
    if (a === 'hide') { S.set.hide = !S.set.hide; save(); render(); return; }
    if (a === 'lang') return langDlg();
    if (a === 'prices') return fetchPrices(true);
    if (a === 'manualPrices') return pricesDlg();
    if (a === 'saveManual') { const x = readDec('m-xau'), y = readDec('m-xag'); S.prices.manual.base = S.set.cur; S.prices.manual.xau = x; S.prices.manual.xag = y; save(); closeDlg(); render(); toast(t('saved')); return; }
    if (a === 'clearManual') { S.prices.manual.xau = ''; S.prices.manual.xag = ''; save(); closeDlg(); render(); return; }
    if (a === 'saveRates') { const m = S.prices.manual; if (m.base !== S.set.cur) { m.base = S.set.cur; m.rates = {}; m.xau = ''; m.xag = ''; } $$('[id^="rt-"]').forEach((e) => { const cu = e.id.slice(3), v = ZK.normNum(e.value, decSep()); if (v && +v > 0) m.rates[cu] = v; else delete m.rates[cu]; }); save(); render(); toast(t('saved')); return; }
    if (a === 'saveItem') return saveItem(b.dataset.id, b.dataset.type);
    if (a === 'delItem') { if (!confirm(t('delQ'))) return; S.items = S.items.filter((x) => x.id !== b.dataset.id); save(); closeDlg(); render(); return; }
    if (a === 'addDebt') return debtDlg();
    if (a === 'saveDebt') { const id = b.dataset.id; const d = id ? S.debts.find((x) => x.id === id) : { id: uid() }; d.name = str($('#e-name').value.trim(), 60); d.cur = $('#e-cur').value; const v = ZK.normNum($('#e-amt').value, decSep()); if (!v || tooBig(v)) { $('#e-err').textContent = t(v ? 'errTooBig' : 'errNumber', MAXD); $('#e-amt').focus(); return; } d.amount = ZK.toMinor(v, d.cur).toString(); if (!id) S.debts.push(d); save(); closeDlg(); render(); toast(t('saved')); return; }
    if (a === 'delDebt') { if (!confirm(t('delQ'))) return; S.debts = S.debts.filter((x) => x.id !== b.dataset.id); save(); closeDlg(); render(); return; }
    if (a === 'addCrop') return cropDlg();
    if (a === 'saveCrop') return saveCrop(b.dataset.id);
    if (a === 'delCrop') { if (!confirm(t('delQ'))) return; S.crops = S.crops.filter((x) => x.id !== b.dataset.id); save(); closeDlg(); render(); return; }
    if (a === 'zday') return zdayDlg();
    if (a === 'saveZday') { const p = rv('z-pre'); let m, d; if (p && p !== 'own') [m, d] = p.split('-').map(Number); else { m = +$('#z-m').value; d = +$('#z-d').value; } S.set.zday = { m, d }; save(); closeDlg(); render(); toast(t('saved')); return; }
    if (a === 'ics') return ics();
    if (a === 'print') return printIt();
    if (a === 'export') return exportDlg();
    if (a === 'doExport') return doExport();
    if (a === 'import') return $('#file').click();
    if (a === 'doDecrypt') return doDecrypt();
    if (a === 'wipe') { if (!confirm(t('wipeQ'))) return; try { localStorage.removeItem(SK); } catch (e) { /* none */ } mem = null; S = clean(null); step = 1; render(); toast(t('wiped')); return; }
  });
  document.addEventListener('change', async (ev) => {
    const e = ev.target;
    if (e.id === 'file' && e.files && e.files[0]) { await readFile(e.files[0]); e.value = ''; return; }
    if (e.dataset.herd) { S.herd[e.dataset.herd][e.dataset.f] = e.checked; save(); softUpdate(); return; }
    if (e.id === 'u-cur') { S.set.cur = e.value; save(); return; }
    if (e.name === 'z-pre' && e.value !== 'own') { const [m, d] = e.value.split('-'); $('#z-m').value = m; $('#z-d').value = d; return; }
    if (e.id === 'z-m' || e.id === 'z-d') { const o = $('input[name="z-pre"][value="own"]'); if (o) o.checked = true; return; }
    if (!e.id && !e.name) return;
    const s = S.set; let re = true;
    if (e.id === 's-lang') { s.lang = e.value; save(); await applyLang(e.value); render(); $('#s-lang').focus(); return; }
    else if (e.id === 's-cur') s.cur = e.value;
    else if (e.name === 's-school') s.school = e.value;
    else if (e.name === 's-nisab') s.nisab = e.value;
    else if (e.name === 's-weights') s.weights = e.value;
    else if (e.name === 's-year') s.year = e.value;
    else if (e.name === 's-debts') s.debts = e.value;
    else if (e.name === 's-jewel') s.jewel = ['count', 'exempt'].includes(e.value) ? e.value : 'auto';
    else if (e.name === 's-costs') s.costs = e.value;
    else if (e.name === 's-adj') s.adj = +e.value;
    else if (e.name === 's-theme') s.theme = e.value;
    else if (e.id === 's-hide') s.hide = e.checked;
    else if (e.id === 's-cropkg') { const v = ZK.normNum(e.value, decSep()); const lo = R.harvest.nisab.kg.min, hi = R.harvest.nisab.kg.max; if (v && +v >= lo && +v <= hi) s.cropKg = v; else { toast(t('errCropKg', lo, hi)); e.value = plain(s.cropKg, 2); return; } }
    else if (/^lp--/.test(e.id)) { const m = e.id.match(/^lp--([a-z_]+)--([a-z_]+)$/); if (m && S.herd[m[1]]) { S.herd[m[1]].price[m[2]] = readMinor(e.id, s.cur); save(); softUpdate(); } return; }
    else if (/^hv-/.test(e.id)) { const k = e.id.slice(3); S.herd[k].value = readMinor(e.id, s.cur); S.herd[k].cur = s.cur; save(); softUpdate(); return; }
    else re = false;
    if (re) { save(); const id = e.id || null, nm = e.name, val = e.value; render(); const f = id ? $('#' + id) : $('input[name="' + nm + '"][value="' + val + '"]'); if (f) f.focus(); live(t('saved')); }
  });
  document.addEventListener('input', (ev) => { const e = ev.target; if (/^hc-/.test(e.id)) { const k = e.id.slice(3); const v = parseInt(ZK.normNum(e.value, '.') || '0', 10); S.herd[k].count = Math.max(0, Math.min(1e6, v || 0)); save(); clearTimeout(e._t); e._t = setTimeout(softUpdate, 350); } });
  window.addEventListener('hashchange', route);
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.matches && ev.target.matches('dialog input:not([type=checkbox]):not([type=radio])')) { const p = $('#dlg .btn.p'); if (p) { ev.preventDefault(); p.click(); } } });
  $('#dlg').addEventListener('close', () => { if (lastFocus && document.contains(lastFocus)) lastFocus.focus(); });
  window.addEventListener('online', () => { if (S.done && ageDays() > 0.5) fetchPrices(false); });

  /* ---------- start ---------- */
  (async function start() {
    load();
    const q = new URLSearchParams(location.search).get('lang');
    await applyLang(LCODES.includes(q) ? q : S.set.lang || pickLang());
    render();
    try { await loadRules(); } catch (e) { $('#app').innerHTML = '<main class="setup" id="main"><p>' + esc(t('loadFail')) + '</p></main>'; return; }
    route();
    if (S.notice === 'rules2' && $('#rn-h')) $('#rn-h').focus(); // the notice is the first thing read
    if (S.done && ageDays() > 0.5) fetchPrices(false);
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
  })();
})();
