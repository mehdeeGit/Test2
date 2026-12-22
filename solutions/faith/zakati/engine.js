/* Zakati calculation engine: pure functions, no DOM, no network. The same file runs in the app and in the unit tests
   (auress-apps tools/zakati-engine-test.mjs). Rules come from the JSON files in ../rules/ so a reviewer can read them.
   Money is BigInt minor units (cents, fils...). Rates and prices are exact fractions built from decimal strings:
   no floating point ever touches a money amount. One rounding, half up, at the end of each line. */
(function (root) {
  'use strict';
  const B0 = BigInt(0), B1 = BigInt(1), B10 = BigInt(10);
  // ISO 4217 minor units: 2 unless listed
  const DEC0 = 'BIF CLP DJF GNF ISK JPY KMF KRW PYG RWF UGX UYI VND VUV XAF XOF XPF', DEC3 = 'BHD IQD JOD KWD LYD OMR TND';
  const dec = (cur) => (DEC0.includes(cur) ? 0 : DEC3.includes(cur) ? 3 : 2);
  const pow10 = (n) => B10 ** BigInt(n);

  /* ---------- exact fractions ---------- */
  const gcd = (a, b) => { a = a < B0 ? -a : a; b = b < B0 ? -b : b; while (b) { [a, b] = [b, a % b]; } return a || B1; };
  const F = (n, d) => { n = BigInt(n); d = BigInt(d === undefined ? 1 : d); if (d === B0) throw new Error('div0'); if (d < B0) { n = -n; d = -d; } const g = gcd(n, d); return { n: n / g, d: d / g }; };
  const mul = (a, b) => F(a.n * b.n, a.d * b.d), div = (a, b) => F(a.n * b.d, a.d * b.n), add = (a, b) => F(a.n * b.d + b.n * a.d, a.d * b.d);
  const DECIMAL = /^(\d{1,18})(?:\.(\d{1,18}))?$/;
  // "12.345" -> 12345/1000. Returns null for anything else (never throws on user input).
  function frac(s) { const m = DECIMAL.exec(String(s == null ? '' : s).trim()); if (!m) return null; const f = m[2] || ''; return F(BigInt(m[1] + f), pow10(f.length)); }
  // round half up (away from zero for negatives) to a BigInt
  function round(fr) { const neg = fr.n < B0, n = neg ? -fr.n : fr.n; const q = (n * BigInt(2) + fr.d) / (fr.d * BigInt(2)); return neg ? -q : q; }

  /* ---------- reading what people type ---------- */
  const DIG = { '٠': 0, '١': 1, '٢': 2, '٣': 3, '٤': 4, '٥': 5, '٦': 6, '٧': 7, '٨': 8, '٩': 9, '۰': 0, '۱': 1, '۲': 2, '۳': 3, '۴': 4, '۵': 5, '۶': 6, '۷': 7, '۸': 8, '۹': 9 };
  // Normalise a typed number to "1234.56" (or '' if it is not a plain positive number). decSep is the locale's decimal sign.
  function normNum(input, decSep) {
    let s = String(input == null ? '' : input).replace(/[٠-٩۰-۹]/g, (c) => DIG[c]).replace(/[\s\u00a0\u202f\u2009'’_]/g, '').replace(/٫/g, '.').replace(/٬/g, ',');
    if (!s) return '';
    const hasD = s.includes('.'), hasC = s.includes(',');
    if (hasD && hasC) { const lastD = s.lastIndexOf('.'), lastC = s.lastIndexOf(','); s = lastD > lastC ? s.replace(/,/g, '') : s.replace(/\./g, '').replace(',', '.'); }
    else if (hasC) { const many = (s.match(/,/g) || []).length > 1; s = decSep === ',' && !many ? s.replace(',', '.') : (many || /,\d{3}$/.test(s)) ? s.replace(/,/g, '') : s.replace(',', '.'); }
    else if (hasD && decSep === ',') { const many = (s.match(/\./g) || []).length > 1; if (many || /\.\d{3}$/.test(s)) s = s.replace(/\./g, ''); }
    return DECIMAL.test(s) ? s.replace(/^0+(?=\d)/, '') : '';
  }
  // decimal string -> minor units of cur (BigInt), rounded half up; null if not a number
  function toMinor(s, cur) { const f = frac(s); return f ? round(mul(f, F(pow10(dec(cur))))) : null; }
  // minor units -> plain decimal string for Intl ("1234.50")
  function minorStr(m, cur) { m = BigInt(m); const d = dec(cur), neg = m < B0; let s = (neg ? -m : m).toString(); if (!d) return (neg ? '-' : '') + s; s = s.padStart(d + 1, '0'); return (neg ? '-' : '') + s.slice(0, -d) + '.' + s.slice(-d); }

  /* ---------- prices and exchange rates ----------
     P = { usd: {QAR:"3.64", EUR:"0.92", ...}  units of each currency per 1 USD (from the price route)
           xau: "0.000384", xag: "0.0312"        troy ounces per 1 USD (from the price route)
           manual: { rates: {EUR:"4.1"} (1 EUR = 4.1 display), xau: "250.5", xag: "3.1" (price of 1 g in the display currency) } } */
  const TROY = F(311034768, 10000000); // grams in a troy ounce
  // fraction: how many units of `to` one unit of `from` is worth, or null if unknown
  function rate(P, from, to) {
    if (from === to) return F(1);
    const man = (P && P.manual && P.manual.rates) || {};
    if (man[from] && frac(man[from]) && (P.manual.base || to) === to) { const f = frac(man[from]); if (f.n > B0) return f; }
    if (man[to] && frac(man[to]) && (P.manual.base || from) === from) { const f = frac(man[to]); if (f.n > B0) return div(F(1), f); }
    const u = (P && P.usd) || {}; const a = from === 'USD' ? F(1) : frac(u[from]), b = to === 'USD' ? F(1) : frac(u[to]);
    if (!a || !b || a.n === B0) return null; return div(b, a);
  }
  // price of 1 gram of pure metal in `cur` as a fraction, or null
  function metalPrice(P, metal, cur) {
    const man = P && P.manual && P.manual[metal];
    if (man && frac(man) && frac(man).n > B0 && (P.manual.base || cur) === cur) return frac(man);
    const oz = P && frac(P[metal]); if (!oz || oz.n === B0) return null;
    const usdPerGram = div(F(1), mul(oz, TROY)); const r = rate(P, 'USD', cur); return r ? mul(usdPerGram, r) : null;
  }
  // convert minor units between currencies; null if no rate
  function convert(P, minor, from, to) { const r = rate(P, from, to); if (!r) return null; return round(mul(mul(F(BigInt(minor)), r), F(pow10(dec(to)), pow10(dec(from))))); }
  // value of `mg` milligrams of metal at `karat` (of 24) in minor units of cur
  function metalValue(P, metal, mg, karat, cur) { const p = metalPrice(P, metal, cur); if (!p) return null; return round(mul(mul(F(BigInt(mg) * BigInt(karat), BigInt(24 * 1000)), p), F(pow10(dec(cur))))); }

  /* ---------- nisab ---------- */
  // R = rules {wealth}; S = settings {nisab:'gold'|'silver', weights:'common'|'alt', cur}
  function nisab(R, S, P) {
    if (S.nisab !== 'gold' && S.nisab !== 'silver') return { ok: false, why: 'choose' };
    const w = R.wealth.nisab[S.nisab].weights[S.weights === 'alt' ? 'alt' : 'common'];
    const grams = frac(String(w)); const p = metalPrice(P, S.nisab === 'gold' ? 'xau' : 'xag', S.cur);
    if (!p) return { ok: false, why: 'price', grams: String(w) };
    return { ok: true, grams: String(w), minor: round(mul(mul(grams, p), F(pow10(dec(S.cur))))) };
  }
  const yes = (map, school) => !!(map && (Object.prototype.hasOwnProperty.call(map, school) ? map[school] : map.texts));
  // the default basis is 'texts' (the Qur'an and Sunnah; the cautious option where they are not explicit); a school name selects the optional scholars' views

  // the default part of long-term shares that counts, in %: a number, or one per basis ({texts: 100, hanafi: 25, ...})
  function sharesDefault(R, school) { const d = R.wealth.items.shares_long.sharePercentDefault; return typeof d === 'number' ? d : d && d[school] != null ? d[school] : d && d.texts != null ? d.texts : 100; }
  /* ---------- wealth ----------
     items: [{id, type, cur, amount:"minor", mg, karat, worn, pct, owed:'strong'|'doubtful'}]
     debts: [{id, cur, amount:"minor"}]
     S: {cur, school:'texts'|'hanafi'|..., nisab, weights, year:'lunar'|'solar', debts:'auto'|'deduct'|'none', jewel:'auto'|'count'|'exempt'}
     Worn jewellery: an item's own choice (it.jewel true/false) wins; else the setting 'count' or 'exempt'; else ('auto') the
     basis: 'texts' counts it (the cautious option: the texts do not settle it), a school follows its own view.  */
  function wealth(R, S, P, items, debts) {
    const W = R.wealth, out = { lines: [], missing: [], assets: B0, debts: B0, net: B0, due: B0 };
    for (const it of items || []) {
      let value = null, share = F(1), note = '', key = it.type;
      if (it.type === 'gold' || it.type === 'silver') {
        const k = W.purity[String(it.karat)] ? W.purity[String(it.karat)][0] : 24;
        value = metalValue(P, it.type === 'gold' ? 'xau' : 'xag', it.mg || 0, k, S.cur);
        if (it.worn) { const z = it.jewel === true || it.jewel === false ? it.jewel : S.jewel === 'count' ? true : S.jewel === 'exempt' ? false : yes(W.jewellery.zakatable, S.school); if (!z) { share = F(0); note = 'jewel_exempt'; } else note = 'jewel_counted'; }
      } else {
        value = convert(P, BigInt(it.amount || 0), it.cur || S.cur, S.cur);
        if (it.type === 'shares') { if (it.mode === 'trade') key = 'shares_trade'; else { key = 'shares_long'; const dp = sharesDefault(R, S.school), pct = frac(it.pct == null || it.pct === '' ? String(dp) : it.pct); share = pct && pct.n <= BigInt(100) * pct.d ? div(pct, F(100)) : F(dp, 100); } }
        else if (it.type === 'owed') { key = it.owed === 'doubtful' ? 'owed_doubtful' : 'owed_strong'; const s = W.items[key].share; share = F(s[0], s[1]); }
        else if (W.items[it.type] && W.items[it.type].share) { const s = W.items[it.type].share; share = F(s[0], s[1]); }
      }
      if (value === null) { out.missing.push({ id: it.id, why: it.type === 'gold' || it.type === 'silver' ? 'price' : 'rate', cur: it.cur }); out.lines.push({ id: it.id, key, value: null, zakatable: null, note }); continue; }
      const z = round(mul(F(value), share));
      out.lines.push({ id: it.id, key, value, zakatable: z, share, note, sources: (W.items[key] || W.items.other).sources });
      out.assets += z;
    }
    const mode = S.debts === 'deduct' || S.debts === 'none' ? S.debts : yes(W.debts.deduct, S.school) ? 'deduct' : 'none';
    out.debtMode = mode;
    for (const d of debts || []) { const v = convert(P, BigInt(d.amount || 0), d.cur || S.cur, S.cur); if (v === null) { out.missing.push({ id: d.id, why: 'rate', cur: d.cur }); continue; } if (mode === 'deduct') out.debts += v; }
    out.net = out.assets - out.debts; if (out.net < B0) out.net = B0;
    out.nisab = nisab(R, S, P);
    const r = W.rate[S.year === 'solar' ? 'solar' : 'lunar']; out.rate = r.label;
    out.above = out.nisab.ok && out.net >= out.nisab.minor && out.net > B0;
    out.due = out.above ? round(mul(F(out.net), F(r.num, r.den))) : B0;
    return out;
  }

  /* ---------- livestock ----------
     kind: camels | cattle | sheep_goats;  h = {count, grazing, working, hawl, trade}  */
  function combos(per, m) { // all ways to write m as sum of per[i].every * k_i (per sorted as in the rules)
    const res = [];
    (function go(i, left, acc) { if (i === per.length) { if (left === 0) res.push(acc.slice()); return; }
      if (i === per.length - 1) { if (left % per[i].every === 0) { acc.push(left / per[i].every); go(i + 1, 0, acc); acc.pop(); } return; } // the last unit fills the rest exactly or not at all
      for (let k = Math.floor(left / per[i].every); k >= 0; k--) { acc.push(k); go(i + 1, left - k * per[i].every, acc); acc.pop(); } })(0, m, []);
    return res.map((ks) => ks.map((k, i) => [per[i].animal, k]).filter((x) => x[1] > 0));
  }
  function livestock(R, school, kind, h) {
    const K = R.livestock.kinds[kind], C = R.livestock.conditions, n = Math.max(0, Math.floor(+h.count || 0));
    const out = { kind, count: n, due: [], alts: [], why: '', band: null };
    if (h.trade) { out.why = 'trade'; return out; }
    if (n < K.min) { out.why = 'below'; out.min = K.min; return out; }
    if (yes(C.hawl, school) && !h.hawl) { out.why = 'hawl'; return out; }
    if (yes(C.grazing, school) && !h.grazing) { out.why = 'fed'; return out; }
    if (yes(C.notWorking, school) && h.working) { out.why = 'working'; return out; }
    if (school === 'maliki' && (!h.grazing || h.working)) out.maliki = true;
    const band = K.bands.find((b) => n >= b.from && n <= b.to);
    if (band) { out.band = [band.from, band.to]; out.due = band.due.map((x) => x.slice()); out.why = 'due'; return out; }
    const per = K.above.per;
    for (let m = n; m >= K.above.from - 1; m--) { const cs = combos(per, m); if (cs.length) { out.due = cs[0]; out.alts = cs.length > 1 ? [cs[cs.length - 1]] : []; out.covered = m; break; } /* the main answer and at most one alternative: the other end of the mix */ }
    out.why = 'due'; out.band = [K.above.from, null];
    return out;
  }

  /* ---------- harvest ----------
     c = {kg:"1200.5", cat, water:'rain'|'irrigated'|'mixed', price:"minor per kg" (optional), cur, costs:"minor", debts:"minor"}
     S = {school, cropKg:"653", costs:'auto'|'none'|'debts'|'costs', cur}  */
  function harvest(R, S, P, c) {
    const H = R.harvest, out = { included: true, why: '', dueG: 0 };
    if (!yes(H.categories[c.cat], S.school)) { out.included = false; out.why = 'notcounted'; return out; }
    const g = (() => { const f = frac(c.kg); return f ? Number(round(mul(f, F(1000)))) : 0; })();
    const mode = H.costs.options.includes(S.costs) ? S.costs : (H.costs.default[S.school] || 'none'); out.costMode = mode;
    let ded = B0; const price = c.price ? BigInt(c.price) : B0; // minor units of c.cur per kg
    if (mode === 'debts' && c.debts) ded = BigInt(c.debts); if (mode === 'costs' && c.costs) ded = BigInt(c.costs);
    let dedG = 0; if (ded > B0) { if (price > B0) dedG = Number(round(F(ded * BigInt(1000), price))); else out.needPrice = true; }
    const net = Math.max(0, g - dedG); out.grossG = g; out.dedG = dedG; out.netG = net;
    const nk = frac(S.cropKg) || F(H.nisab.kg.default); const lo = F(H.nisab.kg.min), hi = F(H.nisab.kg.max);
    const nkC = nk.n * lo.d < lo.n * nk.d ? lo : nk.n * hi.d > hi.n * nk.d ? hi : nk; // keep inside the literature's range
    out.nisabG = Number(round(mul(nkC, F(1000))));
    out.nisabRequired = yes(H.nisab.required, S.school);
    if (out.nisabRequired && net < out.nisabG) { out.why = 'below'; return out; }
    if (net <= 0) { out.why = 'none'; return out; }
    const r = H.rates[c.water] || H.rates.rain; out.rate = r.label;
    out.dueG = Number(round(F(BigInt(net) * BigInt(r.perMille), BigInt(1000))));
    out.why = 'due';
    if (price > B0) { const v = round(F(BigInt(out.dueG) * price, BigInt(1000))); out.dueValue = c.cur && c.cur !== S.cur ? convert(P, v, c.cur, S.cur) : v; }
    return out;
  }

  /* ---------- Hijri (Umm al-Qura, from the browser's own Intl) ---------- */
  let HF = null, HCAL = '';
  function hf() {
    if (HF) return HF;
    for (const cal of ['islamic-umalqura', 'islamic-civil', 'islamic']) { try { const f = new Intl.DateTimeFormat('en-u-ca-' + cal + '-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' }); if (f.resolvedOptions().calendar === cal) { HF = f; HCAL = cal; return f; } } catch (e) { /* next */ } }
    return null;
  }
  const DAY = 864e5;
  // UTC-noon Date for an ISO day
  const noon = (iso) => new Date(iso + 'T12:00:00Z');
  const isoOf = (d) => new Date(d.getTime()).toISOString().slice(0, 10);
  // Hijri {y,m,d} of a Gregorian ISO day, shifted by adj days (local moon sighting: -1, 0 or +1)
  function hijri(iso, adj) {
    const f = hf(), t = noon(iso).getTime() + (adj || 0) * DAY;
    if (f) { const o = {}; f.formatToParts(new Date(t)).forEach((p) => { o[p.type] = p.value; }); return { y: +o.year, m: +o.month, d: +o.day, cal: HCAL }; }
    // tabular fallback (civil epoch, 30-year cycle)
    const jd = Math.floor(t / DAY + 2440587.5) + 0.5; const l0 = Math.floor(jd - 1948439.5) + 10632, n = Math.floor((l0 - 1) / 10631), l1 = l0 - 10631 * n + 354;
    const j = Math.floor((10985 - l1) / 5316) * Math.floor((50 * l1) / 17719) + Math.floor(l1 / 5670) * Math.floor((43 * l1) / 15238);
    const l2 = l1 - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
    const m = Math.floor((24 * l2) / 709), d = l2 - Math.floor((709 * m) / 24), y = 30 * n + j - 30; return { y, m, d, cal: 'tabular' };
  }
  // Gregorian ISO day of a Hijri date (null if that day does not exist, e.g. 30th of a 29-day month)
  function gregorian(y, m, d, adj) {
    const est = Math.round((y - 1) * 354.36667 + (m - 1) * 29.5306 + (d - 1)) * DAY + Date.UTC(622, 6, 19, 12);
    for (let k = 0; k <= 45; k++) for (const s of k ? [k, -k] : [0]) { const iso = isoOf(new Date(est + s * DAY)), h = hijri(iso, adj); if (h.y === y && h.m === m && h.d === d) return iso; }
    return null;
  }
  // the next Gregorian day (on or after todayIso) that falls on Hijri month m, day d; the 30th falls back to the 29th
  function nextHijri(todayIso, m, d, adj) {
    const h = hijri(todayIso, adj);
    for (let y = h.y; y <= h.y + 2; y++) { const iso = gregorian(y, m, d, adj) || (d === 30 ? gregorian(y, m, 29, adj) : null); if (iso && iso >= todayIso) return { iso, y }; }
    return null;
  }
  const daysBetween = (a, b) => Math.round((noon(b) - noon(a)) / DAY);

  const api = { sharesDefault, dec, F, frac, round, mul, div, add, normNum, toMinor, minorStr, rate, metalPrice, convert, metalValue, nisab, wealth, livestock, harvest, combos, hijri, gregorian, nextHijri, daysBetween, hijriCalendar: () => (hf(), HCAL || 'tabular') };
  root.ZK = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : this);
