/* Tanbih deadline engine. Pure functions, no network, no storage: the same file runs in the app, in the product page,
   in the calendar-feed builder (_tanbih/build.mjs) and in the unit tests (auress-apps tools/tanbih-engine-test.mjs).
   Dates are ISO strings 'YYYY-MM-DD' in Algerian civil time (no hours). Money is integer centimes (1 DA = 100).
   Information from official texts, not tax advice. */
(function (root) {
  'use strict';
  const DAY = 86400000;
  const pad = (n) => String(n).padStart(2, '0');
  const ms = (iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
  const iso = (t) => { const d = new Date(t); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); };
  const ymd = (y, m, d) => iso(Date.UTC(y, m - 1, d)); // overflow-safe: ymd(2027, 13, 1) -> 2028-01-01
  const addDays = (s, n) => iso(ms(s) + n * DAY);
  const diffDays = (a, b) => Math.round((ms(b) - ms(a)) / DAY); // b - a
  const dow = (s) => new Date(ms(s)).getUTCDay(); // 0 Sunday ... 5 Friday, 6 Saturday
  const lastDay = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  const addMonths = (s, n) => { const y = +s.slice(0, 4), m = +s.slice(5, 7) - 1 + n, d = +s.slice(8, 10); const yy = y + Math.floor(m / 12), mm = ((m % 12) + 12) % 12 + 1; return ymd(yy, mm, Math.min(d, lastDay(yy, mm))); };
  const todayISO = (now) => { const d = now ? new Date(now) : new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };

  // ---- holidays (law 63-278 as amended). Fixed dates, plus the Hijri ones from the Umm al-Qura calendar, marked estimated
  const hcache = {};
  let hfmt = null;
  function hijriParts(s) {
    if (!hfmt) { try { hfmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' }); } catch (e) { hfmt = false; } }
    if (!hfmt) return null;
    const p = {}; for (const x of hfmt.formatToParts(new Date(ms(s)))) p[x.type] = x.value;
    if (!p.month || !p.day) return null;
    return { y: parseInt(p.year, 10), m: parseInt(p.month, 10), d: parseInt(p.day, 10) };
  }
  function holidays(R, year) {
    const k = year + ':' + (R.version || 0); if (hcache[k]) return hcache[k];
    const H = {}; const hol = R.holidays || {};
    for (const f of hol.fixed || []) H[year + '-' + f.md] = { name: f.name, est: false };
    const conf = hol.confirmed || {}; // { "1448-10-1": "2027-03-10" } once the ministry announces a date
    if ((hol.hijri || []).length) {
      for (let t = Date.UTC(year, 0, 1); t < Date.UTC(year + 1, 0, 1); t += DAY) {
        const s = iso(t), h = hijriParts(s); if (!h) break;
        for (const e of hol.hijri) if (h.m === e.m && h.d === e.d && !conf[h.y + '-' + e.m + '-' + e.d]) for (let i = 0; i < (e.days || 1); i++) { const di = addDays(s, i); if (!H[di]) H[di] = { name: e.name, est: true, day: i + 1, of: e.days || 1 }; }
      }
    }
    // an announced date replaces the estimate for that feast (all its days); the key is the Hijri date, e.g. "1447-10-1"
    for (const [key, v] of Object.entries(conf)) {
      if (!v || !v.date) continue; const [, m, d] = key.split('-').map(Number); const e = (hol.hijri || []).find((x) => x.m === m && x.d === d); const n = (e && e.days) || 1;
      for (let i = 0; i < n; i++) { const di = addDays(v.date, i); if (di.slice(0, 4) === String(year)) H[di] = { name: (e && e.name) || v.name, est: false, day: i + 1, of: n }; }
    }
    hcache[k] = H; return H;
  }
  const holidayOn = (R, s) => holidays(R, +s.slice(0, 4))[s] || null;
  const isWeekend = (R, s) => ((R.weekend && R.weekend.days) || [5, 6]).includes(dow(s));
  const isWorking = (R, s) => !isWeekend(R, s) && !holidayOn(R, s);
  // A deadline that expires on a legal holiday moves to the next working day (CTCA art. 76-4; CIDTA art. 18, 99-1, 151-1, 365).
  // A Friday or a Saturday alone moves nothing: no text says so (the DGI sometimes does it by communiqué -> overrides).
  function shift(R, s) {
    const h = holidayOn(R, s);
    if (!h) return { date: s, weekend: isWeekend(R, s) };
    let d = addDays(s, 1), est = h.est; let guard = 0;
    while (!isWorking(R, d) && guard++ < 20) { const hh = holidayOn(R, d); if (hh && hh.est) est = true; d = addDays(d, 1); }
    return { date: d, moved: true, holiday: h.name, est, from: s, weekend: false };
  }

  // ---- which obligations apply
  function applies(ob, profile, employer) {
    if (!ob.profiles.includes(profile)) return false;
    const emp = profile === 'ae' ? 'none' : (employer || 'none');
    if (ob.employer === true) return emp !== 'none';
    if (ob.employer === 'small') return emp === 'small';
    if (ob.employer === 'large') return emp === 'large';
    return true;
  }

  // ---- raw occurrences of one rule between two dates: [{due, start?, period, vars}]
  function occurrences(rec, from, to) {
    const out = []; const y0 = +from.slice(0, 4) - 1, y1 = +to.slice(0, 4) + 1;
    const push = (o) => { if (o.due >= from && o.due <= to) out.push(o); };
    for (let y = y0; y <= y1; y++) {
      if (rec.type === 'monthly') for (let m = 1; m <= 12; m++) { const p = ymd(y, m - 1, 1); push({ due: ymd(y, m, rec.day), period: p.slice(0, 7), vars: { month: p.slice(0, 7) } }); }
      else if (rec.type === 'month_plus_days') for (let m = 1; m <= 12; m++) { const end = ymd(y, m, lastDay(y, m)); push({ due: addDays(end, rec.days), period: end.slice(0, 7), vars: { month: end.slice(0, 7) } }); }
      else if (rec.type === 'quarterly') for (const m of [1, 4, 7, 10]) { const q = m === 1 ? 4 : (m - 1) / 3, qy = m === 1 ? y - 1 : y; push({ due: ymd(y, m, rec.day), period: qy + '-Q' + q, vars: { quarter: [qy, q] } }); }
      else if (rec.type === 'quarter_plus_days') for (let q = 1; q <= 4; q++) { const end = ymd(y, q * 3, lastDay(y, q * 3)); push({ due: addDays(end, rec.days), period: y + '-Q' + q, vars: { quarter: [y, q] } }); }
      else if (rec.type === 'yearly') { const py = y + (rec.periodYear || 0); push({ due: ymd(y, rec.month, rec.day), period: String(py), vars: { year: py } }); }
      else if (rec.type === 'window') push({ due: ymd(y, rec.to[0], rec.to[1]), start: ymd(y, rec.from[0], rec.from[1]), period: String(y), vars: { year: y } });
      else if (rec.type === 'dates') rec.md.forEach((md, i) => push({ due: y + '-' + md, period: y + '-' + (i + 1), vars: { year: y, n: i + 1 } }));
    }
    return out.sort((a, b) => (a.due < b.due ? -1 : 1));
  }

  // each rule has its own window (stale_days): 30 days for deadlines often extended by communiqué, 180 for dates fixed by a code article
  function stale(R, checked, today, days) { return !checked || diffDays(checked, today) > (days || R.stale_days || 30); }

  // ---- every deadline of a profile in [from, to], each with its date after holidays and DGI extensions
  function instances(R, o) {
    const today = o.today || todayISO(), from = o.from || today, to = o.to || addDays(from, 400);
    const OV = {}; for (const v of R.overrides || []) OV[v.key] = v;
    const out = [];
    for (const ob of R.obligations) {
      if (o.profile && !applies(ob, o.profile, o.employer)) continue;
      if (o.only && !o.only.includes(ob.id)) continue;
      // look a little earlier so an extension that pushes a deadline into the window is still found
      // a payment that follows a filing (CIDTA art. 355-1 and 356-6): the 20th of the month after that filing's deadline, extensions included
      let occ;
      if (ob.rec.type === 'after') {
        const ref = R.obligations.find((x) => x.id === ob.rec.ref);
        occ = ref ? occurrences(ref.rec, addDays(from, -260), to).map((r) => { const rv = OV[ref.id + ':' + r.period]; const base = rv ? rv.date : r.due; return Object.assign({}, r, { due: ymd(+base.slice(0, 4), +base.slice(5, 7) + 1, ob.rec.day), follows: rv || null }); }) : [];
      } else occ = occurrences(ob.rec, addDays(from, -200), to);
      for (const r of occ) {
        const key = ob.id + ':' + r.period, ov = OV[key];
        let date, sh = null;
        if (ov) date = ov.date; else { sh = shift(R, r.due); date = sh.date; }
        if (date < from || date > to) continue;
        out.push({
          key, id: ob.id, ob, period: r.period, vars: r.vars, legalDate: r.due, start: r.start || null, date,
          moved: !!(sh && sh.moved), holiday: sh && sh.moved ? sh.holiday : null, estimated: !!(sh && sh.est),
          weekend: !ov && isWeekend(R, date), override: ov || r.follows || null, stale: stale(R, ob.checked, today, ob.stale_days),
          days: diffDays(today, date),
        });
      }
    }
    return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id < b.id ? -1 : 1));
  }

  // ---- words
  const LOC = { fr: 'fr-DZ', ar: 'ar-DZ', en: 'en-GB' };
  const fmtDate = (s, lang, opt) => new Date(ms(s)).toLocaleDateString(LOC[lang] || 'fr-DZ', Object.assign({ day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }, opt || {}));
  const monthName = (ym, lang) => new Date(ms(ym + '-01')).toLocaleDateString(LOC[lang] || 'fr-DZ', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const QW = { fr: (q, y) => (q === 1 ? '1er' : q + 'e') + ' trimestre ' + y, ar: (q, y) => ['', 'الفصل الأول', 'الفصل الثاني', 'الفصل الثالث', 'الفصل الرابع'][q] + ' ' + y, en: (q, y) => 'Q' + q + ' ' + y };
  const pick = (o, lang) => (o ? o[lang] || o.fr || o.en || '' : '');
  function periodText(inst, lang) {
    const t = pick(inst.ob.period, lang); if (!t) return '';
    const v = inst.vars || {};
    return t.replace('{month}', v.month ? monthName(v.month, lang) : '').replace('{quarter}', v.quarter ? (QW[lang] || QW.fr)(v.quarter[1], v.quarter[0]) : '').replace('{year}', v.year != null ? v.year : '').replace('{n}', v.n != null ? v.n : '');
  }
  const title = (inst, lang) => pick(inst.ob.title, lang);
  const srcList = (R, keys) => (keys || []).map((k) => R.sources[k]).filter(Boolean);

  // ---- penalties (estimates from the articles in R.penalties). amount in centimes; due and paid are ISO dates.
  const pct = (cents, bp) => Math.floor((cents * bp + 5000) / 10000); // half up, integers only
  const monthsOrFraction = (start, end) => { if (end < start) return 0; let n = 0, d = start; while (d <= end && n < 600) { n++; d = addMonths(start, n); } return n; };
  function penalty(R, type, amount, due, paid, opt) {
    const P = R.penalties[type]; if (!P) return null; opt = opt || {};
    const late = diffDays(due, paid); const out = { type, legal: P.legal, src: P.src, late, parts: [], bp: 0, cents: 0, fine: 0 };
    if (late <= 0) return out;
    if (P.tiers) {
      const oneM = addMonths(due, 1), twoM = addMonths(due, 2);
      const tier = paid <= oneM ? 0 : paid <= twoM ? 1 : 2;
      if (opt.nil && P.nil_fine_da) { out.fine = P.nil_fine_da[tier] * 100; out.parts.push({ k: 'fine', da: P.nil_fine_da[tier] }); out.cents = out.fine; return out; }
      let bp = P.tiers[tier][1]; if (opt.notice && P.notice_bp) bp = P.notice_bp;
      out.parts.push({ k: opt.notice && P.notice_bp ? 'notice' : 'tier' + tier, bp });
      out.bp = bp;
    } else {
      let bp = P.base_bp; out.parts.push({ k: 'base', bp: P.base_bp });
      let months = 0;
      if (type === 'cnas') months = Math.max(0, monthsOrFraction(due, addDays(paid, -1)) - 1);
      else if (P.grace_days) { const after = addMonths(due, 1); months = paid > after ? monthsOrFraction(addDays(after, 1), paid) : 0; }
      else { const y = +due.slice(0, 4), m = +due.slice(5, 7); const first = ymd(y, m + 1, 1); months = paid >= first ? (+paid.slice(0, 4) * 12 + +paid.slice(5, 7)) - (+first.slice(0, 4) * 12 + +first.slice(5, 7)) + 1 : 0; }
      if (months) { out.parts.push({ k: 'monthly', bp: P.monthly_bp, months }); bp += P.monthly_bp * months; }
      if (P.cap_bp != null && bp > P.cap_bp) { bp = P.cap_bp; out.capped = true; }
      // CIDTA art. 402-2: filing and paying late in the same month as the due date -> the two penalties together are 15 %
      if (P.combined_bp && opt.lateFiling && paid.slice(0, 7) === due.slice(0, 7)) { bp = P.combined_bp; out.combined = true; }
      // CTCA art. 115: otherwise the late-filing penalty (10 %, 25 % after a formal notice) comes on top of the recovery penalty above,
      // which alone is capped at 25 % (CTCA art. 140)
      else if (P.file_bp && opt.lateFiling) { const f = opt.notice && P.file_notice_bp ? P.file_notice_bp : P.file_bp; out.parts.push({ k: opt.notice && P.file_notice_bp ? 'file_notice' : 'file_late', bp: f }); out.recovery_bp = bp; bp += f; }
      out.bp = bp;
    }
    out.cents = pct(amount, out.bp);
    return out;
  }
  const da = (cents, lang) => { const n = Math.round(cents) / 100; return n.toLocaleString(LOC[lang] || 'fr-DZ', { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 }) + (lang === 'ar' ? ' دج' : ' DA'); };
  // '12 500,50' / '12,500.50' / '١٢٥٠٠' -> centimes, or null
  function parseDA(s) {
    if (s == null) return null; s = String(s).trim().replace(/[٠-٩]/g, (c) => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/\u066b/g, '.').replace(/[\s\u00a0\u202f'\u066c]/g, '').replace(/(DA|DZD|دج)$/i, '');
    if (!s || /[^0-9.,]/.test(s)) return null;
    const lc = Math.max(s.lastIndexOf(','), s.lastIndexOf('.'));
    let int = s, frac = '';
    if (lc >= 0 && s.length - lc - 1 <= 2 && s.length - lc - 1 > 0) { int = s.slice(0, lc); frac = s.slice(lc + 1); }
    int = int.replace(/[.,]/g, ''); if (!int) int = '0';
    const v = parseInt(int, 10) * 100 + (frac ? parseInt(frac.padEnd(2, '0'), 10) : 0);
    return Number.isSafeInteger(v) ? v : null;
  }

  // ---- calendar files (RFC 5545). CRLF line ends, lines folded at 75 octets without splitting a UTF-8 character.
  const icsEsc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  function fold(line) {
    const enc = (typeof TextEncoder !== 'undefined') ? new TextEncoder() : null; const size = (c) => (enc ? enc.encode(c).length : unescape(encodeURIComponent(c)).length);
    let out = '', cur = '', n = 0;
    for (const ch of line) { const b = size(ch); if (n + b > (out ? 74 : 75)) { out += (out ? '\r\n ' : '') + cur; cur = ''; n = 0; } cur += ch; n += b; }
    return out ? out + '\r\n ' + cur : cur;
  }
  const stamp = (s) => s.replace(/-/g, '');
  function eventText(R, inst, lang, L) {
    const parts = [periodText(inst, lang), pick(inst.ob.who, lang)];
    if (inst.override) parts.push((L.extended || 'Prorogé') + ' : ' + pick(inst.override.note, lang));
    else if (inst.moved) parts.push((L.moved || 'Reporté (jour férié)') + ' : ' + fmtDate(inst.legalDate, lang) + ' → ' + fmtDate(inst.date, lang) + (inst.estimated ? ' (' + (L.estimated || 'date estimée') + ')' : ''));
    else if (inst.weekend) parts.push(L.weekend || '');
    parts.push((L.legal || 'Base légale') + ' : ' + inst.ob.legal);
    for (const s of srcList(R, inst.ob.src)) parts.push(s.title + ' ' + s.url);
    parts.push((L.checked || 'Vérifié le') + ' ' + fmtDate(inst.ob.checked, lang));
    parts.push(L.disclaimer || 'Information tirée des textes officiels, pas un conseil fiscal.');
    return parts.filter(Boolean).join('\n');
  }
  function ics(R, list, o) {
    const lang = o.lang || 'fr', L = o.words || {};
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Auress Labs//Tanbih ' + (R.version || 1) + '//' + lang.toUpperCase(), 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'X-WR-CALNAME:' + icsEsc(o.name || 'Tanbih'), 'X-WR-TIMEZONE:Africa/Algiers', 'X-WR-CALDESC:' + icsEsc(o.desc || ''), 'REFRESH-INTERVAL;VALUE=DURATION:PT12H', 'X-PUBLISHED-TTL:PT12H'];
    const dtstamp = stamp(R.checked) + 'T000000Z';
    for (const inst of list) {
      const tt = title(inst, lang), t = inst.ob.form && tt.indexOf(inst.ob.form) < 0 ? inst.ob.form + ' · ' + tt : tt;
      const seq = inst.override ? 1 + ((inst.override.history || []).length) : 0;
      lines.push('BEGIN:VEVENT', 'UID:' + inst.key.replace(/[^a-z0-9:_-]/gi, '_') + (o.uidSuffix || '') + '@tanbih.auresslabs.com', 'DTSTAMP:' + dtstamp, 'SEQUENCE:' + seq,
        'DTSTART;VALUE=DATE:' + stamp(inst.date), 'DTEND;VALUE=DATE:' + stamp(addDays(inst.date, 1)), 'SUMMARY:' + icsEsc(t), 'DESCRIPTION:' + icsEsc(eventText(R, inst, lang, L)),
        'CATEGORIES:' + icsEsc(pick(R.families[inst.ob.family], lang)), 'TRANSP:TRANSPARENT', 'STATUS:CONFIRMED');
      if (o.url) lines.push('URL:' + o.url);
      for (const d of o.alarms || [3, 1]) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(t), 'TRIGGER:-P' + d + 'D', 'END:VALARM');
      lines.push('END:VEVENT');
    }
    for (const c of o.custom || []) { // the person's own reminders (only in a file made on the device)
      lines.push('BEGIN:VEVENT', 'UID:own-' + c.id + '@tanbih.auresslabs.com', 'DTSTAMP:' + dtstamp, 'DTSTART;VALUE=DATE:' + stamp(c.date), 'DTEND;VALUE=DATE:' + stamp(addDays(c.date, 1)), 'SUMMARY:' + icsEsc(c.title));
      if (c.yearly) lines.push('RRULE:FREQ=YEARLY');
      lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(c.title), 'TRIGGER:-P7D', 'END:VALARM', 'END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    return lines.map(fold).join('\r\n') + '\r\n';
  }

  // ---- links that open the person's own apps (nothing goes through us)
  const enc = encodeURIComponent;
  const links = {
    googleSub: (httpsUrl) => 'https://calendar.google.com/calendar/render?cid=' + enc(httpsUrl.replace(/^https:/, 'webcal:')),
    outlookSub: (httpsUrl, name, work) => 'https://outlook.' + (work ? 'office' : 'live') + '.com/calendar/0/addfromweb?url=' + enc(httpsUrl) + '&name=' + enc(name || 'Tanbih'),
    webcal: (httpsUrl) => httpsUrl.replace(/^https:/, 'webcal:'),
    googleEvent: (t, s, details) => 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + enc(t) + '&dates=' + stamp(s) + '/' + stamp(addDays(s, 1)) + '&details=' + enc(details || ''),
    outlookEvent: (t, s, details, work) => 'https://outlook.' + (work ? 'office' : 'live') + '.com/calendar/0/deeplink/compose?path=%2Fcalendar%2Faction%2Fcompose&rru=addevent&allday=true&subject=' + enc(t) + '&startdt=' + s + '&enddt=' + addDays(s, 1) + '&body=' + enc(details || ''),
    wa: (text, phone) => 'https://wa.me/' + (phone ? waNumber(phone) : '') + '?text=' + enc(text),
    gmail: (to, su, body) => 'https://mail.google.com/mail/?view=cm&fs=1&to=' + enc(to || '') + '&su=' + enc(su || '') + '&body=' + enc(body || ''),
    outlookMail: (to, su, body, work) => 'https://outlook.' + (work ? 'office' : 'live') + '.com/mail/deeplink/compose?to=' + enc(to || '') + '&subject=' + enc(su || '') + '&body=' + enc(body || ''),
    mailto: (to, su, body) => 'mailto:' + enc(to || '') + '?subject=' + enc(su || '') + '&body=' + enc(body || ''),
    osm: (q) => 'https://www.openstreetmap.org/search?query=' + enc(q),
    gmaps: (q) => 'https://www.google.com/maps/search/?api=1&query=' + enc(q),
  };
  // Algerian mobile numbers: 05/06/07 + 8 digits -> 213 + 9 digits; keeps any full international number as digits
  function waNumber(p) {
    let d = String(p || '').replace(/[٠-٩]/g, (c) => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/\D/g, '');
    if (d.startsWith('00')) d = d.slice(2);
    if (/^0[567]\d{8}$/.test(d)) d = '213' + d.slice(1);
    else if (/^[567]\d{8}$/.test(d)) d = '213' + d;
    else if (/^0/.test(d)) return ''; // a local number that is not a mobile: WhatsApp cannot reach it
    return /^\d{8,15}$/.test(d) ? d : '';
  }
  function fill(tpl, v) { return String(tpl).replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m)); }

  const TB = { ms, iso, ymd, addDays, diffDays, addMonths, dow, todayISO, holidays, holidayOn, isWeekend, isWorking, shift, applies, occurrences, instances, stale,
    fmtDate, monthName, periodText, title, pick, srcList, penalty, pct, da, parseDA, ics, eventText, links, waNumber, fill, icsEsc, fold };
  if (typeof module !== 'undefined' && module.exports) module.exports = TB; else root.TB = TB;
})(typeof self !== 'undefined' ? self : this);
