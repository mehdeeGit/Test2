/* Wirdna core, shared by the organiser's app (app/) and the read-only board (c/): where each part starts, links to quran.com,
   the board packed into the address #fragment, the WhatsApp texts, the reading plan's calendar file, the picture of the board
   and every word in English, Arabic and French.
   Wirdna is a list and a reminder tool. It shows no Quran text (members read on quran.com), adds no prayer or wording of its
   own, and takes no position on any ruling. Nothing here talks to a server. */
(function () {
  'use strict';
  const t = B.t, esc = B.esc;
  const WD = (window.WD = {});
  const D = window.WD_DATA;
  WD.VERSION = '1.0';
  WD.MAX_MEMBERS = 100;
  WD.MAX_KHATMAS = 5;
  WD.PAGES = 604;
  WD.PURPOSES = ['ramadan', 'occasion', 'dedication', 'ongoing'];
  // Ramadan 1448: astronomical estimate (Qatar Calendar House, UAE astronomers). Always shown as "expected": the moon sighting decides.
  WD.RAMADAN = { year: '1448', start: '2027-02-08' };
  const noon = (iso) => Date.parse(iso + 'T12:00:00Z');
  WD.today = () => B.zparts(Date.now(), B.tz()).iso;
  WD.daysBetween = (a, b) => Math.round((noon(b) - noon(a)) / 864e5);
  WD.dateLong = (iso) => B.fmtDate(noon(iso), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, 'UTC');
  WD.dateShort = (iso) => B.fmtDate(noon(iso), { weekday: 'short', day: 'numeric', month: 'short' }, 'UTC');
  WD.sep = () => (B.lang === 'ar' ? '، ' : ', ');
  WD.ISO = /^\d{4}-\d{2}-\d{2}$/;
  WD.validIso = (s) => WD.ISO.test(s || '') && !isNaN(noon(s)) && new Date(noon(s)).toISOString().slice(0, 10) === s;
  const iso2 = (v) => '\u2068' + v + '\u2069'; // first-strong isolate: a Latin name stays whole in Arabic text, and the other way round

  /* ---------- parts: 30 juz or 60 hizb, from the Tanzil metadata (data/parts.js) ---------- */
  WD.count = (split) => (split === 'hizb' ? 60 : 30);
  const pageOf = (s, a) => { let lo = 0, hi = D.page.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; const p = D.page[m]; if (p[0] < s || (p[0] === s && p[1] <= a)) lo = m; else hi = m - 1; } return lo + 1; };
  WD.pageOf = pageOf;
  WD.part = (split, n) => { const st = (split === 'hizb' ? D.hizb : D.juz)[n - 1]; if (!st) return null; const sr = D.sura[st[0] - 1]; return { n, s: st[0], a: st[1], page: pageOf(st[0], st[1]), ar: sr[1], tn: sr[2] }; };
  WD.surahName = (s) => { const sr = D.sura[s - 1]; return sr ? (B.lang === 'ar' ? sr[1] : sr[2]) : ''; };
  WD.partName = (split, n) => t(split === 'hizb' ? 'Hizb {0}' : 'Juz {0}', n);
  WD.startText = (split, n) => { const p = WD.part(split, n); return p ? t('from {0} {1}:{2}, page {3}', iso2(WD.surahName(p.s)), p.s, p.a, p.page) : ''; };
  // quran.com: /juz/1-30, /hizb/1-60 and /page/1-604, checked on 2026-12-15; /ar/ and /fr/ open the site in that language
  WD.qpre = (lang) => 'https://quran.com/' + ({ ar: 'ar/', fr: 'fr/' }[lang || B.lang] || '');
  WD.qurl = (split, n, lang) => WD.qpre(lang) + (split === 'hizb' ? 'hizb/' : 'juz/') + n;
  WD.pageUrl = (p, lang) => WD.qpre(lang) + 'page/' + Math.max(1, Math.min(WD.PAGES, p | 0));

  /* ---------- a circle: clean anything that comes from storage, a backup file or a link ---------- */
  const strc = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  WD.strc = strc;
  // Numbers that look like a phone, ID or card number are kept out of names and titles (8 or more digits)
  WD.looksLikeNumber = (s) => String(s || '').replace(/[٠-٩۰-۹]/g, '0').replace(/\D/g, '').length >= 8;
  WD.blankKhatma = (split, n) => ({ n, parts: Array.from({ length: WD.count(split) }, (_, i) => ({ p: i + 1, who: null, done: false, at: null })) });
  WD.cleanCircle = (c) => {
    if (!c || typeof c !== 'object') return null;
    const split = c.split === 'hizb' ? 'hizb' : 'juz', N = WD.count(split);
    const members = (Array.isArray(c.members) ? c.members : []).slice(0, WD.MAX_MEMBERS).map((m) => ({ n: strc(m && m.n, 24), wa: String((m && m.wa) || '').replace(/\D/g, '').slice(0, 15) })).filter((m) => m.n);
    const ks = (Array.isArray(c.khatmas) ? c.khatmas : []).slice(0, WD.MAX_KHATMAS).map((k, ki) => {
      const parts = WD.blankKhatma(split, ki + 1).parts; const src = Array.isArray(k && k.parts) ? k.parts : [];
      src.forEach((x) => { const p = x && +x.p; if (!(p >= 1 && p <= N)) return; const w = x.who; parts[p - 1] = { p, who: Number.isInteger(w) && w >= 0 && w < members.length ? w : null, done: !!x.done, at: WD.validIso(x.at) ? x.at : null }; });
      return { n: ki + 1, parts };
    });
    if (!ks.length) ks.push(WD.blankKhatma(split, 1));
    const o = { v: 1, id: strc(c.id, 12).replace(/[^A-Za-z0-9]/g, '') || B.uid().replace(/[^a-z0-9]/g, ''), title: strc(c.title, 60), purpose: WD.PURPOSES.includes(c.purpose) ? c.purpose : 'ramadan', dedication: strc(c.dedication, 120),
      start: WD.validIso(c.start) ? c.start : WD.today(), target: WD.validIso(c.target) ? c.target : '', split, khatmas: ks, members, lang: ['en', 'ar', 'fr'].includes(c.lang) ? c.lang : B.lang,
      remind: /^([01]\d|2[0-3]):[0-5]\d$/.test(c.remind || '') ? c.remind : null, snap: c.snap !== false, round: Math.max(1, Math.min(9999, Math.round(+c.round || 1))), made: +c.made || Date.now() };
    return o.title ? o : null;
  };
  WD.progress = (k) => { const n = k.parts.length, d = k.parts.filter((x) => x.done).length, a = k.parts.filter((x) => x.who != null).length; return { n, done: d, taken: a, free: n - a }; };
  WD.allDone = (c) => c.khatmas.every((k) => k.parts.every((x) => x.done));
  // round-robin: the free parts go to the members in turn, starting after whoever got the last assigned part
  WD.autoAssign = (c, ki) => { const k = c.khatmas[ki]; if (!c.members.length) return 0; let i = 0, n = 0;
    const last = [...k.parts].reverse().find((x) => x.who != null); if (last) i = (last.who + 1) % c.members.length;
    k.parts.forEach((x) => { if (x.who == null && !x.done) { x.who = i; i = (i + 1) % c.members.length; n++; } }); return n; };
  // a new round: every part unread again; names stay, move on by one part, or are cleared
  WD.newRound = (c, how) => { c.khatmas = c.khatmas.map((k) => { const N = k.parts.length; const w = k.parts.map((x) => x.who);
    return { n: k.n, parts: k.parts.map((x, i) => ({ p: x.p, who: how === 'clear' ? null : how === 'move' ? w[(i - 1 + N) % N] : w[i], done: false, at: null })) }; }); c.round += 1; };
  WD.partsOf = (c, mi, onlyOpen) => { const out = []; c.khatmas.forEach((k, ki) => k.parts.forEach((x) => { if (x.who === mi && !(onlyOpen && x.done)) out.push({ ki, k: k.n, p: x.p, done: x.done }); })); return out; };

  /* ---------- the read-only board in the address: c/#s=<1|0><base64url> ----------
     Only what the organiser typed for everyone to see: the circle's name, purpose and line, the target date, the split, and for
     each part a first name and read or not. WhatsApp numbers are never put in it. The #fragment is not sent to any server.
     1 = deflate-raw (CompressionStream), 0 = plain JSON for browsers without it. */
  const b64u = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64u = (s) => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)); const o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o; };
  const pipe = async (bytes, Stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new Stream('deflate-raw'))).arrayBuffer());
  WD.snapshot = (c) => { // first names of the members who have a part, re-numbered; nothing else about them
    const used = []; const idx = new Map();
    c.khatmas.forEach((k) => k.parts.forEach((x) => { if (x.who != null && !idx.has(x.who)) { idx.set(x.who, used.length); used.push(c.members[x.who].n); } }));
    return { v: 1, t: c.title, u: c.purpose, d: c.dedication, g: c.target, s: c.split, r: c.round, at: WD.today(), m: used, k: c.khatmas.map((k) => k.parts.map((x) => [x.who == null ? -1 : idx.get(x.who), x.done ? 1 : 0])) };
  };
  WD.encode = async (snap) => {
    const raw = new TextEncoder().encode(JSON.stringify(snap));
    if (typeof CompressionStream === 'function') { try { return '1' + b64u(await pipe(raw, CompressionStream)); } catch (e) { /* plain below */ } }
    return '0' + b64u(raw);
  };
  WD.decode = async (s) => { // -> a clean snapshot, or throws
    if (!/^[01][A-Za-z0-9_-]{4,12000}$/.test(s || '')) throw new Error('bad');
    let bytes = unb64u(s.slice(1));
    if (s[0] === '1') { if (typeof DecompressionStream !== 'function') throw new Error('old'); bytes = await pipe(bytes, DecompressionStream); }
    if (bytes.length > 60000) throw new Error('bad');
    const j = JSON.parse(new TextDecoder().decode(bytes));
    if (!j || j.v !== 1 || !Array.isArray(j.k) || !Array.isArray(j.m)) throw new Error('bad');
    const split = j.s === 'hizb' ? 'hizb' : 'juz', N = WD.count(split), m = j.m.slice(0, WD.MAX_MEMBERS).map((x) => strc(x, 24));
    const k = j.k.slice(0, WD.MAX_KHATMAS).map((row) => Array.from({ length: N }, (_, i) => { const x = Array.isArray(row) ? row[i] : null; const w = Array.isArray(x) ? x[0] : -1; return [Number.isInteger(w) && w >= 0 && w < m.length ? w : -1, Array.isArray(x) && x[1] ? 1 : 0]; }));
    if (!k.length) throw new Error('bad');
    return { t: strc(j.t, 60) || 'Wirdna', u: WD.PURPOSES.includes(j.u) ? j.u : '', d: strc(j.d, 120), g: WD.validIso(j.g) ? j.g : '', s: split, r: Math.max(1, Math.min(9999, +j.r | 0 || 1)), at: WD.validIso(j.at) ? j.at : '', m, k };
  };
  WD.boardUrl = async (c) => location.origin + '/solutions/faith/wirdna/c/?lang=' + c.lang + '#s=' + (await WD.encode(WD.snapshot(c)));

  /* ---------- WhatsApp texts, in the circle's language (the organiser taps send) ---------- */
  WD.purposeName = (u) => t({ ramadan: 'Ramadan', occasion: 'An occasion', dedication: 'In memory of someone', ongoing: 'Ongoing, round after round' }[u] || '');
  const head = (c, k) => [c.title + (c.khatmas.length > 1 ? ' · ' + t('Khatma {0}', k.n) : '') + (c.round > 1 ? ' · ' + t('Round {0}', c.round) : ''), c.dedication ? iso2(c.dedication) : ''].filter(Boolean);
  WD.groupText = (c, ki, link) => B.inLang(c.lang, () => {
    const k = c.khatmas[ki], L = head(c, k);
    if (c.target) L.push(t('Let us finish by {0}.', WD.dateLong(c.target)));
    L.push('', t('Who reads which part:'));
    k.parts.forEach((x) => L.push((x.done ? '✅ ' : '▫️ ') + WD.partName(c.split, x.p) + ': ' + (x.who != null ? iso2(c.members[x.who].n) : t('free'))));
    const free = k.parts.filter((x) => x.who == null).map((x) => x.p);
    if (free.length) L.push('', t('Free parts: {0}. Reply to take one.', free.join(WD.sep())));
    L.push('', t('Each part opens on quran.com, for example: {0}', WD.qurl(c.split, 1, c.lang)));
    if (link) L.push('', t('The board: {0}', link));
    return L.join('\n');
  });
  WD.personText = (c, mi, link) => B.inLang(c.lang, () => {
    const m = c.members[mi], mine = WD.partsOf(c, mi, true), L = [];
    L.push(t('{0}, your part in “{1}”:', iso2(m.n), c.title));
    mine.forEach((x) => L.push('• ' + (c.khatmas.length > 1 ? t('Khatma {0}', x.k) + ', ' : '') + WD.partName(c.split, x.p) + ' ' + WD.startText(c.split, x.p) + '\n  ' + WD.qurl(c.split, x.p, c.lang)));
    if (c.target) L.push('', t('Let us finish by {0}.', WD.dateLong(c.target)));
    L.push(t('Please tell me when you have finished.'));
    if (link) L.push('', t('The board: {0}', link));
    return L.join('\n');
  });
  WD.reminderText = (c, mi, link) => B.inLang(c.lang, () => {
    const m = c.members[mi], mine = WD.partsOf(c, mi, true);
    const L = [t('A gentle reminder, {0}: your part in “{1}” is {2}.', iso2(m.n), c.title, mine.map((x) => (c.khatmas.length > 1 ? t('Khatma {0}', x.k) + ', ' : '') + WD.partName(c.split, x.p)).join(' · '))];
    mine.forEach((x) => L.push(WD.qurl(c.split, x.p, c.lang)));
    if (c.target) L.push(t('Let us finish by {0}.', WD.dateLong(c.target)));
    L.push(t('If you cannot read it, just tell me and I will pass it on.'));
    if (link) L.push('', t('The board: {0}', link));
    return L.join('\n');
  });
  WD.doneText = (c, ki, link) => B.inLang(c.lang, () => { const L = [t('Khatma {0} of “{1}” is complete. Thank you, everyone.', c.khatmas[ki].n, c.title)]; if (c.dedication) L.push(iso2(c.dedication)); if (link) L.push('', t('The board: {0}', link)); return L.join('\n'); });

  /* ---------- personal reading plan: pages a day to a chosen date, and a calendar file with one reminder a day ---------- */
  WD.plan = (pl, today) => { // -> { left, days, per, from, to, behind }
    const done = Math.max(0, Math.min(WD.PAGES, pl.pagesDone | 0)), left = WD.PAGES - done;
    const start = pl.start && pl.start > today ? pl.start : today, days = pl.target ? WD.daysBetween(start, pl.target) + 1 : 0;
    const per = days > 0 ? Math.ceil(left / days) : left;
    return { done, left, days, per, from: Math.min(WD.PAGES, done + 1), to: Math.min(WD.PAGES, done + per), start, finished: left === 0, late: !!pl.target && days <= 0 && left > 0 };
  };
  WD.planDays = (pl, today) => { // the reminder for each day from the start to the target, with that day's pages
    const p = WD.plan(pl, today), out = []; if (!p.days || p.finished) return out;
    let at = p.done; for (let i = 0; i < p.days && at < WD.PAGES; i++) { const per = Math.ceil((WD.PAGES - at) / (p.days - i)); out.push({ iso: B.addDays(p.start, i), from: at + 1, to: Math.min(WD.PAGES, at + per) }); at += per; }
    return out;
  };
  const icsEsc = (s) => String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
  const fold = (line) => { const enc = new TextEncoder(); const out = []; let cur = '', n = 0; for (const ch of line) { const b = enc.encode(ch).length; if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; n = 0; } cur += ch; n += b; } out.push(cur); return out.join('\r\n '); };
  const stamp = () => new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  // floating local times (no time zone): the reminder rings at the chosen time wherever the phone is
  WD.planIcs = (pl, today) => {
    const hm = /^([01]\d|2[0-3]):[0-5]\d$/.test(pl.time || '') ? pl.time : '21:00', tm = hm.replace(':', '') + '00', E = [];
    WD.planDays(pl, today).forEach((d) => {
      const sum = t('Wirdna: pages {0}–{1}', d.from, d.to), day = d.iso.replace(/-/g, '');
      const end = (() => { const [h, m] = hm.split(':').map(Number); const x = h * 60 + m + 20; return x >= 1440 ? '235900' : String(Math.floor(x / 60)).padStart(2, '0') + String(x % 60).padStart(2, '0') + '00'; })();
      E.push('BEGIN:VEVENT', 'UID:' + (pl.id || 'plan') + '-' + d.iso + '@wirdna.auresslabs.com', 'DTSTAMP:' + stamp(), 'DTSTART:' + day + 'T' + tm, 'DTEND:' + day + 'T' + end,
        'SUMMARY:' + icsEsc(sum), 'DESCRIPTION:' + icsEsc(t('Your reading plan from Wirdna. Read on quran.com: {0}', WD.pageUrl(d.from))), 'URL:' + WD.pageUrl(d.from), 'TRANSP:TRANSPARENT',
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', 'DESCRIPTION:' + icsEsc(sum), 'END:VALARM', 'END:VEVENT');
    });
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Auress Labs//Wirdna ' + WD.VERSION + '//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + icsEsc(t('Wirdna reading plan')), ...E, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
  };
  WD.giveFile = async (blobOrText, name, type) => {
    const blob = blobOrText instanceof Blob ? blobOrText : new Blob([blobOrText], { type });
    try { const f = new File([blob], name, { type }); if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: name }); return true; } } catch (e) { if (e && e.name === 'AbortError') return false; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return true;
  };
  WD.slug = (s) => String(s || 'wirdna').toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'wirdna';

  /* ---------- Ramadan countdown: always "expected"; the organiser can set day 1 for their country ---------- */
  WD.ramadan = (today, day1) => {
    const start = WD.validIso(day1) ? day1 : WD.RAMADAN.start, d = WD.daysBetween(today, start);
    if (d > 0) return { state: 'before', days: d, start, own: !!day1 };
    if (d > -30) return { state: 'during', day: 1 - d, start, own: !!day1 };
    return { state: 'after', start, own: !!day1 };
  };

  /* ---------- the picture of the board (PNG for the WhatsApp group). Light, high contrast; the browser shapes Arabic. ---------- */
  WD.picture = (title, split, parts, names, sub) => { // parts: [[who, done]], names: first names
    const rtl = B.lang === 'ar', N = parts.length, COLS = N > 30 ? 10 : 6, ROWS = Math.ceil(N / COLS), W = 1280, P = 44, G = 10;
    const TW = (W - 2 * P - (COLS - 1) * G) / COLS, TH = N > 30 ? 104 : 124, top = 196, H = top + ROWS * (TH + G) + 96;
    const FONT = rtl ? '"IBM Plex Sans Arabic","Noto Sans Arabic","Segoe UI",Tahoma,"DejaVu Sans",sans-serif' : '"Plus Jakarta Sans","Segoe UI",Roboto,Helvetica,Arial,"DejaVu Sans",sans-serif';
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    x.direction = rtl ? 'rtl' : 'ltr'; x.textBaseline = 'middle';
    const f = (w, s) => { x.font = w + ' ' + s + 'px ' + FONT; };
    const fit = (s, max) => { s = String(s); if (x.measureText(s).width <= max) return s; while (s.length > 1 && x.measureText(s + '…').width > max) s = s.slice(0, -1); return s + '…'; };
    const done = parts.filter((p) => p[1]).length;
    x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, W, H); x.fillStyle = '#166534'; x.fillRect(0, 0, W, 10);
    x.textAlign = rtl ? 'right' : 'left'; const sx = rtl ? W - P : P;
    x.fillStyle = '#111827'; f(800, 42); x.fillText(iso2(fit(title, W - 2 * P)), sx, 66);
    x.fillStyle = '#374151'; f(600, 24); x.fillText(fit(sub || '', W - 2 * P), sx, 112);
    x.fillStyle = '#14532D'; f(800, 26); x.fillText(t('{0} of {1} read', done, N), sx, 154);
    parts.forEach((p, i) => {
      const col = i % COLS, row = Math.floor(i / COLS), bx = rtl ? W - P - (col + 1) * TW - col * G : P + col * (TW + G), by = top + row * (TH + G);
      const isDone = !!p[1], taken = p[0] >= 0;
      x.fillStyle = isDone ? '#DCFCE7' : taken ? '#F3F4F6' : '#FFFFFF'; x.fillRect(bx, by, TW, TH);
      x.strokeStyle = isDone ? '#166534' : '#D1D5DB'; x.lineWidth = isDone ? 3 : 2; x.strokeRect(bx + 1, by + 1, TW - 2, TH - 2);
      x.textAlign = 'center'; const cx = bx + TW / 2;
      x.fillStyle = '#111827'; f(800, N > 30 ? 28 : 34); x.fillText(String(i + 1) + (isDone ? ' ✓' : ''), cx, by + TH * 0.34);
      x.fillStyle = taken ? '#111827' : '#6B7280'; f(taken ? 700 : 600, N > 30 ? 17 : 20); x.fillText(iso2(fit(taken ? names[p[0]] : t('free'), TW - 12)), cx, by + TH * 0.72);
    });
    const y = top + ROWS * (TH + G) + 40;
    x.textAlign = rtl ? 'right' : 'left'; x.fillStyle = '#4B5563'; f(600, 18); x.fillText(fit(t(split === 'hizb' ? 'Numbers are hizbs. Read on quran.com.' : 'Numbers are juz. Read on quran.com.'), W - 2 * P - 330), sx, y);
    x.textAlign = rtl ? 'left' : 'right'; x.fillStyle = '#166534'; f(700, 18); x.fillText(t('Made with Wirdna · auresslabs.com'), rtl ? P : W - P, y);
    return cv;
  };

  WD.langSelect = () => '<label class="vh" for="lang">' + esc(t('Language')) + '</label><select class="in lang" id="lang">' + [['en', 'English'], ['ar', 'العربية'], ['fr', 'Français']].map(([v, l]) => '<option value="' + v + '" lang="' + v + '"' + (v === B.lang ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>';
  // the progress ring: an SVG circle, its text read by screen readers from the label next to it
  WD.ring = (done, n) => { const r = 26, c = 2 * Math.PI * r, f = n ? done / n : 0; return '<svg class="ring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="' + r + '" fill="none" stroke="var(--line)" stroke-width="7"/><circle cx="32" cy="32" r="' + r + '" fill="none" stroke="var(--ok-ring)" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + (c * f).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 32 32)"/><text x="32" y="33" text-anchor="middle" dominant-baseline="middle" font-size="15" font-weight="800" fill="currentColor">' + Math.round(f * 100) + '%</text></svg>'; };

  B.words(`
Wirdna|وِردنا|Wirdna
Group khatma, shared out in a minute|ختمة جماعية تُوزَّع في دقيقة|Une khatma en groupe, répartie en une minute
Skip to content|انتقل إلى المحتوى|Aller au contenu
Language|اللغة|Langue
Juz {0}|الجزء {0}|Juz {0}
Hizb {0}|الحزب {0}|Hizb {0}
juz|جزء|juz
hizb|حزب|hizb
from {0} {1}:{2}, page {3}|من {0} {1}:{2}، صفحة {3}|à partir de {0} {1}:{2}, page {3}
Khatma {0}|الختمة {0}|Khatma {0}
Round {0}|الدورة {0}|Tour {0}
Ramadan|رمضان|Ramadan
An occasion|مناسبة|Une occasion
In memory of someone|في ذكرى شخص عزيز|En mémoire d’un proche
Ongoing, round after round|مستمرة، دورة بعد دورة|En continu, tour après tour
Let us finish by {0}.|لنُتمّها قبل {0}.|Terminons d’ici le {0}.
Who reads which part:|من يقرأ أي جزء:|Qui lit quelle partie :
free|متاح|libre
Free parts: {0}. Reply to take one.|أجزاء متاحة: {0}. ردّ لتأخذ واحداً.|Parties libres : {0}. Répondez pour en prendre une.
Each part opens on quran.com, for example: {0}|كل جزء يُفتح على موقع quran.com، مثلاً: {0}|Chaque partie s’ouvre sur quran.com, par exemple : {0}
The board: {0}|لوحة الختمة: {0}|Le tableau : {0}
{0}, your part in “{1}”:|{0}، نصيبك في «{1}»:|{0}, votre partie dans « {1} » :
Please tell me when you have finished.|أخبرني من فضلك عندما تنتهي.|Dites-moi quand vous aurez terminé, s’il vous plaît.
A gentle reminder, {0}: your part in “{1}” is {2}.|تذكير لطيف يا {0}: نصيبك في «{1}» هو {2}.|Un petit rappel, {0} : votre partie dans « {1} » est {2}.
If you cannot read it, just tell me and I will pass it on.|إن لم تستطع قراءته فأخبرني وسأعطيه لغيرك.|Si vous ne pouvez pas la lire, dites-le-moi et je la confierai à quelqu’un d’autre.
Khatma {0} of “{1}” is complete. Thank you, everyone.|اكتملت الختمة {0} من «{1}». شكراً لكم جميعاً.|La khatma {0} de « {1} » est terminée. Merci à tous.
Wirdna: pages {0}–{1}|وِردنا: الصفحات {0}–{1}|Wirdna : pages {0}–{1}
Your reading plan from Wirdna. Read on quran.com: {0}|خطة قراءتك من وِردنا. اقرأ على quran.com: {0}|Votre plan de lecture Wirdna. Lisez sur quran.com : {0}
Wirdna reading plan|خطة القراءة في وِردنا|Plan de lecture Wirdna
{0} of {1} read|قُرئ {0} من {1}|{0} sur {1} lues
Numbers are juz. Read on quran.com.|الأرقام هي الأجزاء. القراءة على quran.com.|Les numéros sont les juz. Lecture sur quran.com.
Numbers are hizbs. Read on quran.com.|الأرقام هي الأحزاب. القراءة على quran.com.|Les numéros sont les hizb. Lecture sur quran.com.
Made with Wirdna · auresslabs.com|صُنعت بوِردنا · auresslabs.com|Fait avec Wirdna · auresslabs.com
`);
})();
