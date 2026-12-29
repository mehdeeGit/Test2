/* Daftar Bayti ("my home notebook"): every family renewal and home job in one private list, with reminders that
   ring through the phone's own calendar (.ics files with alarms). Local-first like DigiSports and Jadwali:
   everything stays in this browser's localStorage. No server calls for app data, no analytics. The AuressLabs sign-in (shared/gate.js) only checks the session.
   There is deliberately no field for ID, passport, card or plate numbers: only dates, nicknames and short labels. */
(function () {
  'use strict';
  const t = B.t, esc = B.esc, $ = B.$, $$ = B.$$;
  const KEY = 'daftar.v1';
  const VERSION = '1.0';
  // Google Calendar drops the alarms (VALARM) of an imported .ics file, so we never promise that alarms ring everywhere
  const ALARM_TIP = 'Alarms ring in Apple Calendar and most phone calendars. On Google Calendar, check the reminder after adding.';
  let tipNow = false; // shown once, right after a calendar file is made
  const REVIEWED = '2026-12-14'; // the day the guidance below was last checked against public guides
  const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
  const pad = (n) => String(n).padStart(2, '0');
  const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
  const ID = /^[a-z0-9]{4,16}$/;

  /* ---------- presets ---------- */
  // lead = days before the date when the calendar alarm rings; rep = none | yearly | monthly | summer (1st of Jun, Jul, Aug, Sep)
  const TYPES = {
    istimara: { i: '🚗', n: 'Istimara (car registration)', g: 'car', lead: [30, 7], rep: 'yearly', on: 'car', chain: ['FAHES inspection, if your car is due', 'Car insurance renewed', 'Traffic fines settled'], src: 'Metrash app or the Ministry of Interior website' },
    fahes: { i: '🔧', n: 'FAHES inspection', g: 'car', lead: [14, 3], rep: 'yearly', on: 'car', src: 'FAHES (Woqod) or the Metrash app' },
    carins: { i: '🛡️', n: 'Car insurance', g: 'car', lead: [30, 7], rep: 'yearly', on: 'car', src: 'your insurance company' },
    carsvc: { i: '🛠️', n: 'Car service', g: 'car', lead: [14], rep: 'none', on: 'car' },
    licence: { i: '🚦', n: 'Driving licence', g: 'car', lead: [60, 14], rep: 'none', on: 'person', src: 'Metrash app or the Ministry of Interior website' },
    qid: { i: '🪪', n: 'QID (residence ID)', g: 'people', lead: [60, 30], rep: 'none', on: 'person', src: 'Metrash app or the Ministry of Interior website' },
    passport: { i: '📘', n: 'Passport', g: 'people', lead: [180, 90], rep: 'none', on: 'person', src: 'the embassy or passport office that issued it' },
    visa: { i: '🛂', n: 'Visa', g: 'people', lead: [60, 14], rep: 'none', on: 'person', src: 'Metrash app or the Ministry of Interior website' },
    health: { i: '🏥', n: 'Health card', g: 'people', lead: [30, 7], rep: 'none', on: 'person', src: 'your health centre or the official health app' },
    school: { i: '🎒', n: 'School fees due', g: 'people', lead: [14, 3], rep: 'none', on: 'person' },
    ac: { i: '❄️', n: 'AC service', g: 'home', lead: [30, 7], rep: 'yearly', on: 'home' },
    tank: { i: '💧', n: 'Water tank cleaning', g: 'home', lead: [14], rep: 'yearly', on: 'home' },
    pest: { i: '🐜', n: 'Pest control', g: 'home', lead: [7], rep: 'none', on: 'home' },
    homeins: { i: '🏠', n: 'Home insurance', g: 'home', lead: [30], rep: 'yearly', on: 'home', src: 'your insurance company' },
    lease: { i: '📄', n: 'Lease renewal', g: 'home', lead: [90, 30], rep: 'yearly', on: 'home' },
    filter: { i: '🌬️', n: 'Check AC filters', g: 'home', lead: [1], rep: 'summer', on: 'home' },
    custom: { i: '📝', n: 'Something else', g: 'other', lead: [7], rep: 'none', on: '' },
  };
  const GROUPS = [['car', 'Car'], ['people', 'Family documents'], ['home', 'Home'], ['other', 'Other']];
  const LEADS = [1, 3, 7, 14, 30, 60, 90, 180];
  const REPEATS = ['none', 'yearly', 'monthly', 'summer'];
  const KINDS = { car: '🚗', home: '🏠', other: '📦' };
  const COLOURS = ['#9A3412', '#1D4ED8', '#047857', '#7C3AED', '#BE185D', '#0E7490', '#4D7C0F', '#52525B'];
  const COUNTRIES = ['QA', 'SA', 'AE', 'KW', 'BH', 'OM'];
  const CNAME = { QA: 'Qatar', SA: 'Saudi Arabia', AE: 'United Arab Emirates', KW: 'Kuwait', BH: 'Bahrain', OM: 'Oman' }; // English names (the English app showed 'country_QA')

  /* ---------- dates (calendar days, no time zone surprises: everything is a plain YYYY-MM-DD) ---------- */
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const validIso = (s) => { const m = ISO.exec(String(s || '')); if (!m) return false; const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] && +m[1] >= 2000 && +m[1] <= 2100; };
  const ms = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  const days = (a, b) => Math.round((ms(b) - ms(a)) / 864e5); // b - a in days
  const ymd = (y, m, d) => { const last = new Date(Date.UTC(y, m, 0)).getUTCDate(); return y + '-' + pad(m) + '-' + pad(Math.min(d, last)); };
  const addMonths = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); const t0 = y * 12 + (m - 1) + n; return ymd(Math.floor(t0 / 12), (t0 % 12) + 1, d); };
  const nextSummer = (iso) => { const [y, m] = iso.split('-').map(Number); if (m < 6) return ymd(y, 6, 1); if (m < 9) return ymd(y, m + 1, 1); return ymd(y + 1, 6, 1); };
  const firstSummer = (iso) => { const [y, m, d] = iso.split('-').map(Number); if (m >= 6 && m <= 9 && d === 1) return iso; return nextSummer(iso); };
  const next = (it) => it.rep === 'yearly' ? addMonths(it.due, 12) : it.rep === 'monthly' ? addMonths(it.due, 1) : it.rep === 'summer' ? nextSummer(it.due) : it.due;
  const nextOn = (mm, dd) => { const tdy = today(); const y = +tdy.slice(0, 4); const c = ymd(y, mm, dd); return c > tdy ? c : ymd(y + 1, mm, dd); };
  const fmt = (iso, long) => B.fmtDate(ms(iso), long ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { weekday: undefined, day: 'numeric', month: 'short', year: 'numeric' }, 'UTC');
  const nd = (n) => (B.lang === 'ar' ? arDays(n) : n); // Arabic counts: يومان، 3 أيام، 11 يوماً
  const arDays = (n) => (n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : n <= 10 ? n + ' أيام' : n + ' يوماً');
  const nr = (n) => (B.lang === 'ar' ? (n === 1 ? 'تذكير واحد' : n === 2 ? 'تذكيران' : n >= 3 && n <= 10 ? n + ' تذكيرات' : n + ' تذكيراً') : n);
  const rel = (iso) => { const n = days(today(), iso); if (n === 0) return t('Today'); if (n === 1) return t('Tomorrow'); if (n === -1) return t('1 day late'); if (n < 0) return t('{0} days late', nd(-n)); return t('In {0} days', nd(n)); };
  const leadText = (n) => n === 1 ? t('1 day before') : n === 7 ? t('1 week before') : n === 14 ? t('2 weeks before') : n === 30 ? t('1 month before') : n === 60 ? t('2 months before') : n === 90 ? t('3 months before') : n === 180 ? t('6 months before') : t('{0} days before', nd(n));
  const repText = (r) => ({ none: t('Once'), yearly: t('Every year'), monthly: t('Every month'), summer: t('Monthly, June to September') }[r] || t('Once'));

  /* ---------- state ---------- */
  const str = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
  const blank = () => ({ v: 1, people: [], things: [], items: [], settings: { country: 'QA', pack: false, changedAt: 0, exportedAt: 0 } });
  // clean(): rebuilds the notebook from known fields only, so a backup file (untrusted) can never inject markup, inherited
  // names such as "__proto__", unknown fields or oversized data. Used for localStorage too.
  function clean(raw) {
    const o = blank(); if (!raw || typeof raw !== 'object') return o;
    const seen = new Set();
    const okId = (id) => typeof id === 'string' && ID.test(id) && !seen.has(id) && (seen.add(id), true);
    (Array.isArray(raw.people) ? raw.people : []).slice(0, 30).forEach((p) => { if (!p || !okId(p.id)) return; const nick = str(p.nick, 30); if (!nick) return; o.people.push({ id: p.id, nick, colour: COLOURS.includes(p.colour) ? p.colour : COLOURS[0] }); });
    (Array.isArray(raw.things) ? raw.things : []).slice(0, 30).forEach((x) => { if (!x || !okId(x.id)) return; const label = str(x.label, 40); if (!label) return; o.things.push({ id: x.id, kind: own(KINDS, x.kind) ? x.kind : 'other', label }); });
    const owners = new Set([...o.people, ...o.things].map((x) => x.id));
    (Array.isArray(raw.items) ? raw.items : []).slice(0, 300).forEach((it) => {
      if (!it || !okId(it.id) || !validIso(it.due)) return; const type = own(TYPES, it.type) ? it.type : 'custom';
      const label = str(it.label, 60) || t(TYPES[type].n);
      const lead = [...new Set((Array.isArray(it.lead) ? it.lead : []).map(Number).filter((n) => LEADS.includes(n)))].sort((a, b) => b - a).slice(0, 4);
      const check = (Array.isArray(it.check) ? it.check : []).slice(0, 8).map((c) => ({ k: str(c && c.k, 80), done: !!(c && c.done) })).filter((c) => c.k);
      o.items.push({ id: it.id, type, label, owner: owners.has(it.owner) ? it.owner : '', due: it.due, rep: REPEATS.includes(it.rep) ? it.rep : 'none', lead, check, note: str(it.note, 200), done: !!it.done, doneAt: validIso(it.doneAt) ? it.doneAt : '' });
    });
    const s = raw.settings || {};
    o.settings = { country: COUNTRIES.includes(s.country) ? s.country : 'QA', pack: !!s.pack, changedAt: Number.isFinite(s.changedAt) ? s.changedAt : 0, exportedAt: Number.isFinite(s.exportedAt) ? s.exportedAt : 0 };
    return o;
  }
  let S = clean(B.get(KEY, null));
  let saveOk = true;
  const save = (changed) => { if (changed !== false) S.settings.changedAt = Date.now(); saveOk = B.set(KEY, S); if (!saveOk) B.toast(t('This browser is not saving. Export a backup now.'), true); return saveOk; };
  const uid = () => { const a = crypto.getRandomValues(new Uint8Array(8)); return [...a].map((b) => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join(''); };
  const ownerOf = (id) => S.people.find((p) => p.id === id) || S.things.find((x) => x.id === id) || null;
  const ownerName = (id) => { const o = ownerOf(id); return o ? (o.nick || o.label) : ''; };
  // Numbers that look like an ID, card, passport or phone number are refused (8 or more digits, spaces and dashes allowed)
  const looksLikeId = (s) => /\d[\d\s-]{6,}\d/.test(String(s || '')) && String(s).replace(/\D/g, '').length >= 8;

  /* ---------- calendar files (.ics), built on the pattern of Mawid's M.ics: one event per reminder, with alarms ---------- */
  const icsEsc = (s) => String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
  const fold = (line) => { const enc = new TextEncoder(); const out = []; let cur = '', n = 0; for (const ch of line) { const b = enc.encode(ch).length; if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; n = 0; } cur += ch; n += b; } out.push(cur); return out.join('\r\n '); };
  const stamp = () => new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  function vevent(it) {
    const ty = TYPES[it.type], who = ownerName(it.owner);
    const sum = ty.i + ' ' + it.label + (who ? ' · ' + who : '');
    const desc = [];
    if (it.check.length) desc.push(t('First:') + ' ' + it.check.map((c) => (c.done ? '✓ ' : '• ') + c.k).join(' '));
    if (it.note) desc.push(it.note);
    if (ty.src) desc.push(t('Check the current rules with {0}.', t(ty.src)));
    desc.push(t('From Daftar Bayti. Nothing is shared.'));
    const d0 = it.due.replace(/-/g, ''), d1 = addMonths(it.due, 0); const end = new Date(ms(d1) + 864e5).toISOString().slice(0, 10).replace(/-/g, '');
    const L = ['BEGIN:VEVENT', 'UID:' + it.id + '@daftar-bayti.auresslabs.com', 'DTSTAMP:' + stamp(), 'DTSTART;VALUE=DATE:' + d0, 'DTEND;VALUE=DATE:' + end, 'SUMMARY:' + icsEsc(sum), 'DESCRIPTION:' + icsEsc(desc.join('\n')), 'TRANSP:TRANSPARENT'];
    const [y, m, d] = it.due.split('-').map(Number);
    if (it.rep === 'yearly') L.push('RRULE:FREQ=YEARLY' + (m === 2 && d === 29 ? ';BYMONTH=2;BYMONTHDAY=-1' : ''));
    if (it.rep === 'monthly') L.push(d > 28 ? 'RRULE:FREQ=MONTHLY;BYMONTHDAY=-1' : 'RRULE:FREQ=MONTHLY');
    if (it.rep === 'summer') L.push('RRULE:FREQ=YEARLY;BYMONTH=6,7,8,9;BYMONTHDAY=1');
    // alarms at 9:00 on the day before each lead (all-day events start at midnight), and at 9:00 on the day itself
    it.lead.forEach((n) => L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-P' + (n - 1 > 0 ? (n - 1) + 'D' : '') + 'T15H', 'DESCRIPTION:' + icsEsc(sum + ' · ' + leadText(n)), 'END:VALARM'));
    L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT9H', 'DESCRIPTION:' + icsEsc(sum), 'END:VALARM', 'END:VEVENT');
    return L;
  }
  const ics = (items) => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Auress Labs//Daftar Bayti ' + VERSION + '//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + icsEsc(t('Daftar Bayti')), ...items.flatMap(vevent), 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
  async function giveFile(text, name, type) {
    const blob = new Blob([text], { type });
    try { const f = new File([blob], name, { type }); if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: name }); return true; } } catch (e) { if (e && e.name === 'AbortError') return false; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return true;
  }
  async function exportCal(items, name) {
    if (!items.length) { B.toast(t('Add a reminder first.'), true); return; }
    const done = await giveFile(ics(items), name || 'daftar-bayti.ics', 'text/calendar');
    if (done) B.toast(t('Calendar file ready. Open it to add the reminders.') + ' ' + t(ALARM_TIP));
    if (done && !name) { S.settings.exportedAt = Date.now(); save(false); tipNow = true; render(); }
  }

  /* ---------- backup (JSON, optionally locked with a passphrase: AES-GCM, key from PBKDF2-SHA-256) ---------- */
  const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); }, // in chunks: one big spread fails above ~64 KB on Safari
    unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  async function keyFrom(pass, salt) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
  async function backup(pass) {
    const data = clean(S); let file;
    if (pass) { const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)); const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFrom(pass, salt), new TextEncoder().encode(JSON.stringify(data)))); file = { app: 'daftar-bayti', v: 1, enc: { salt: b64(salt), iv: b64(iv), ct: b64(ct) } }; }
    else file = { app: 'daftar-bayti', v: 1, data };
    await giveFile(JSON.stringify(file, null, 1), 'daftar-bayti-backup-' + today() + '.json', 'application/json');
  }
  async function restore(file) {
    if (!file) return; if (file.size > 2e6) { B.toast(t('That file is too big to be a Daftar Bayti backup.'), true); return; }
    let j; try { j = JSON.parse(await file.text()); } catch (e) { B.toast(t('That is not a Daftar Bayti backup.'), true); return; }
    if (!j || j.app !== 'daftar-bayti') { B.toast(t('That is not a Daftar Bayti backup.'), true); return; }
    let data = j.data;
    if (j.enc) {
      const pass = await askPass(); if (pass == null) return;
      try { const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(j.enc.iv) }, await keyFrom(pass, unb64(j.enc.salt)), unb64(j.enc.ct)); data = JSON.parse(new TextDecoder().decode(pt)); } catch (e) { B.toast(t('Wrong passphrase, or the file is damaged.'), true); return; }
    }
    const next0 = clean(data);
    const ok = await B.confirm(t('Replace this notebook?'), t('The backup has {0} reminders. Everything now on this phone is replaced.', nr(next0.items.length)), t('Replace'), true);
    if (!ok) return; S = next0; save(); B.toast(t('Backup opened')); go('home');
  }
  const askPass = () => new Promise((res) => {
    const s = sheet('<h2 id="shT" tabindex="-1">' + esc(t('Passphrase')) + '</h2><form id="pf"><label class="f"><span>' + esc(t('The passphrase used for this backup')) + '</span><input class="in" type="password" name="p" autocomplete="off" required></label><div class="btns"><button type="button" class="btn" data-x="0">' + esc(t('Cancel')) + '</button><button class="btn p">' + esc(t('Open')) + '</button></div></form>');
    $('[data-x]', s).onclick = () => { B.close(); res(null); };
    $('#pf', s).onsubmit = (e) => { e.preventDefault(); const v = e.target.p.value; B.close(); res(v); };
  });

  /* ---------- sheets: a labelled dialog that returns focus where it came from ---------- */
  let back = null; const close0 = B.close;
  B.close = () => { const had = !!$('#sheet'); close0(); if (had && back && document.contains(back)) { const b = back; back = null; b.focus(); } };
  function sheet(html, opt) { const from = document.activeElement; const s = B.sheet(html, opt); back = from; const h = $('h2', s); if (h) { if (!h.id) h.id = 'shT'; s.setAttribute('aria-labelledby', h.id); h.setAttribute('tabindex', '-1'); setTimeout(() => h.focus(), 30); } return s; }

  /* ---------- screens ---------- */
  let view = 'home';
  const NAV = [['home', 'cal', 'Timeline'], ['house', 'users', 'Household'], ['more', 'gear', 'Calendar']];
  function go(v) { view = v; render(); const m = $('#main'); m.focus({ preventScroll: true }); scrollTo(0, 0); }
  function render() {
    B.applyLang(); document.title = t('Daftar Bayti') + ' · ' + t('My home notebook');
    $('#bname').textContent = t('Daftar Bayti'); $('#bsub').textContent = t('My home notebook'); $('#skip').textContent = t('Skip to content');
    $('#nav').setAttribute('aria-label', t('Daftar Bayti'));
    $('#nav').innerHTML = NAV.map(([k, ic, l]) => '<button type="button" data-go="' + k + '"' + (view === k ? ' class="on" aria-current="page"' : '') + '>' + B.icon(ic) + '<span>' + esc(t(l)) + '</span></button>').join('');
    const tip = tipNow ? '<div class="rule" role="status" style="margin:0 0 14px"><b>📅 ' + esc(t('Calendar file ready. Open it to add the reminders.')) + '</b><p class="small">' + esc(t(ALARM_TIP)) + '</p></div>' : ''; tipNow = false;
    $('#main').innerHTML = '<div class="wrapw">' + tip + (view === 'house' ? house() : view === 'more' ? more() : home()) + '<p class="foot"><a href="/solutions/family/daftar-bayti/?lang=' + B.lang + '">' + esc(t('About Daftar Bayti')) + '</a> · ' + esc(t('A product of Auress Labs')) + '</p></div>';
  }
  const itemRow = (it, tdy) => {
    const n = days(tdy, it.due), late = !it.done && n < 0, soon = !it.done && n >= 0 && n <= Math.max(7, ...(it.lead.length ? [it.lead[it.lead.length - 1]] : [0]));
    const who = ownerName(it.owner);
    return '<button type="button" class="li' + (late ? ' late' : '') + (it.done ? ' done' : '') + '" data-open="' + it.id + '"><span class="ic" aria-hidden="true">' + TYPES[it.type].i + '</span><span class="grow"><span class="t" dir="auto">' + esc(it.label) + '</span><span class="s">' + (who ? '<bdi>' + esc(who) + '</bdi> · ' : '') + esc(fmt(it.done && it.doneAt ? it.doneAt : it.due)) + (it.check.length ? ' · ' + esc(t('{0} of {1} ready', it.check.filter((c) => c.done).length, it.check.length)) : '') + '</span></span>' +
      (it.done ? '<span class="chip ok">' + esc(t('Done')) + '</span>' : '<span class="when' + (late ? ' late' : soon ? ' soon' : '') + '">' + esc(rel(it.due)) + '</span>') + '</button>';
  };
  function home() {
    const tdy = today(), open = S.items.filter((i) => !i.done).sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));
    const late = open.filter((i) => i.due < tdy), soon = open.filter((i) => i.due >= tdy && days(tdy, i.due) <= 90), later = open.filter((i) => days(tdy, i.due) > 90);
    const done = S.items.filter((i) => i.done).sort((a, b) => (a.doneAt < b.doneAt ? 1 : -1)).slice(0, 30);
    let h = '<div class="row between wrap"><div><h1>' + esc(t('Timeline')) + '</h1><p class="lead">' + esc(open.length ? t('{0} reminders · {1} in the next 90 days', nr(open.length), late.length + soon.length) : t('Every renewal and home job in one private list.')) + '</p></div>' +
      '<button type="button" class="btn p" data-act="add">' + B.icon('plus') + esc(t('Add a reminder')) + '</button></div>';
    if (S.items.length && S.settings.changedAt > S.settings.exportedAt) h += '<div class="banner notice" role="status"><span aria-hidden="true">📅</span><div class="grow"><b>' + esc(S.settings.exportedAt ? t('Your calendar is out of date') : t('Get alarms on your phone')) + '</b><div class="small mute">' + esc(S.settings.exportedAt ? t('You changed reminders since the last calendar file. Make a new one so your calendar matches.') : t('Daftar Bayti reminds you through your phone’s own calendar. Make the calendar file once you have added your dates.')) + '</div><button type="button" class="btn sm" style="margin-top:10px" data-act="cal">' + B.icon('down') + esc(t('Make the calendar file')) + '</button></div></div>';
    if (!S.items.length) h += '<div class="card notice"><h2>' + esc(t('Start in three steps')) + '</h2><ol class="steps">' +
      '<li class="' + (S.people.length || S.things.length ? 'ok' : '') + '"><span class="n">1</span><span class="grow">' + esc(t('Add your household: nicknames and the car.')) + '</span><button type="button" class="btn sm" data-go="house">' + esc(t('Household')) + '</button></li>' +
      '<li class="' + (S.settings.pack ? 'ok' : '') + '"><span class="n">2</span><span class="grow">' + esc(t('Add the Gulf season pack for the AC and the water tank.')) + '</span><button type="button" class="btn sm" data-act="pack">' + esc(t('Season pack')) + '</button></li>' +
      '<li><span class="n">3</span><span class="grow">' + esc(t('Add your first renewal, like the Istimara.')) + '</span><button type="button" class="btn sm" data-act="add" data-type="istimara">' + esc(t('Add')) + '</button></li></ol>' +
      '<p class="small mute" style="margin:14px 0 0">🔒 ' + esc(t('Nothing leaves this phone. Never type ID, passport or card numbers: dates and nicknames are enough.')) + '</p></div>';
    const sec = (title, list, extra) => list.length ? '<div class="sec"><h2>' + esc(title) + '</h2>' + (extra || '') + '</div><div class="list">' + list.map((i) => itemRow(i, tdy)).join('') + '</div>' : '';
    h += sec(t('Overdue'), late, '<span class="chip bad">' + late.length + '</span>') + sec(t('Next 90 days'), soon) + sec(t('Later'), later);
    if (S.items.length && !open.length) h += '<div class="empty"><div class="e" aria-hidden="true">✅</div><h3>' + esc(t('All done')) + '</h3><p>' + esc(t('Nothing is waiting. Add the next renewal when you have the date.')) + '</p></div>';
    if (!S.settings.pack && S.items.length) h += packCard();
    if (done.length) h += '<details class="done-list card notice"><summary>' + esc(t('Done ({0})', done.length)) + '</summary><div class="list">' + done.map((i) => itemRow(i, tdy)).join('') + '</div></details>';
    return h;
  }
  function packCard() {
    return '<div class="card notice"><div class="row between wrap"><h2>☀️ ' + esc(t('Gulf season pack')) + '</h2>' + (S.settings.pack ? '<span class="chip ok">' + esc(t('Added')) + '</span>' : '') + '</div><p class="small mute" style="margin:6px 0 0">' + esc(t('Get the house ready before the heat. One tap adds three reminders you can change later:')) + '</p><ul class="pack">' +
      '<li><span aria-hidden="true">❄️</span><span>' + esc(t('AC service in April, before technicians get busy')) + '</span></li><li><span aria-hidden="true">🌬️</span><span>' + esc(t('Check the AC filters on the 1st of each month, June to September')) + '</span></li><li><span aria-hidden="true">💧</span><span>' + esc(t('Clean the water tank in May, before the summer')) + '</span></li></ul>' +
      (S.settings.pack ? '' : '<button type="button" class="btn p block" style="margin-top:14px" data-act="pack">' + esc(t('Add the season pack')) + '</button>') + '</div>';
  }
  function house() {
    const ppl = S.people.map((p) => '<button type="button" class="li" data-person="' + p.id + '"><span class="ic" aria-hidden="true"><span class="dot" style="background:' + p.colour + '"></span></span><span class="grow"><span class="t" dir="auto">' + esc(p.nick) + '</span><span class="s">' + esc(t('{0} reminders', nr(S.items.filter((i) => i.owner === p.id && !i.done).length))) + '</span></span>' + B.icon('edit') + '</button>').join('');
    const th = S.things.map((x) => '<button type="button" class="li" data-thing="' + x.id + '"><span class="ic" aria-hidden="true">' + KINDS[x.kind] + '</span><span class="grow"><span class="t" dir="auto">' + esc(x.label) + '</span><span class="s">' + esc(t('{0} reminders', nr(S.items.filter((i) => i.owner === x.id && !i.done).length))) + '</span></span>' + B.icon('edit') + '</button>').join('');
    return '<h1>' + esc(t('Household')) + '</h1><p class="lead">' + esc(t('Nicknames only. Reminders can belong to a person, a car or the home.')) + '</p><div class="grid2" style="margin-top:18px">' +
      '<div class="card"><div class="row between"><h2>' + esc(t('People')) + '</h2><button type="button" class="btn sm" data-act="person">' + B.icon('plus') + esc(t('Add a person')) + '</button></div>' + (ppl ? '<div class="list" style="margin-top:12px">' + ppl + '</div>' : '<p class="small mute">' + esc(t('For example: Mum, Dad, Sara, Grandma.')) + '</p>') + '</div>' +
      '<div class="card"><div class="row between"><h2>' + esc(t('Cars and home')) + '</h2><button type="button" class="btn sm" data-act="thing">' + B.icon('plus') + esc(t('Add')) + '</button></div>' + (th ? '<div class="list" style="margin-top:12px">' + th + '</div>' : '<p class="small mute">' + esc(t('For example: White Land Cruiser, The villa.')) + '</p>') + '</div></div>' +
      '<p class="small mute" style="margin-top:14px">🔒 ' + esc(t('Never type ID, passport, card or plate numbers. Daftar Bayti has no field for them, on purpose.')) + '</p>';
  }
  function more() {
    const n = S.items.filter((i) => !i.done).length;
    return '<h1>' + esc(t('Calendar and backup')) + '</h1><div class="grid2" style="margin-top:18px">' +
      '<div class="card"><h2>📅 ' + esc(t('Reminders in your calendar')) + '</h2><p class="small mute" style="margin:6px 0 12px">' + esc(t('Make one calendar file with all {0} open reminders and their alarms. Open it on this phone to add them to your calendar.', n)) + '</p><p class="small" style="margin:0 0 12px">ℹ️ ' + esc(t(ALARM_TIP)) + '</p>' +
      '<button type="button" class="btn p block" data-act="cal"' + (n ? '' : ' disabled') + '>' + B.icon('down') + esc(t('Make the calendar file')) + '</button><p class="hint">' + esc(S.settings.exportedAt ? t('Last made {0}.', B.fmtDate(S.settings.exportedAt, { day: 'numeric', month: 'long', year: 'numeric' })) + ' ' : '') + esc(t('After changes, make a new file. Most calendars update the events with the same name; if you see doubles, delete the old ones.')) + '</p></div>' +
      '<div class="card"><h2>💾 ' + esc(t('Backup')) + '</h2><p class="small mute" style="margin:6px 0 12px">' + esc(t('Everything lives in this browser only. Save a backup file and keep it somewhere safe, for a new phone or if the browser is cleared.')) + '</p>' +
      '<form id="bf"><label class="f"><span>' + esc(t('Passphrase (optional, to lock the file)')) + '</span><input class="in" type="password" name="p" autocomplete="new-password" minlength="6"></label><button class="btn p block">' + B.icon('down') + esc(t('Save a backup file')) + '</button></form>' +
      '<label class="btn block" style="margin-top:10px">' + B.icon('file') + esc(t('Open a backup file')) + '<input type="file" id="restore" accept="application/json,.json" class="vh"></label></div>' +
      '<div class="card"><h2>' + esc(t('Language and country')) + '</h2><label class="f" style="margin-top:12px"><span>' + esc(t('Language')) + '</span><select class="in" id="lang">' + [['en', 'English'], ['ar', 'العربية'], ['fr', 'Français']].map(([v, l]) => '<option value="' + v + '" lang="' + v + '"' + (v === B.lang ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></label>' +
      '<label class="f"><span>' + esc(t('Country')) + '</span><select class="in" id="country">' + COUNTRIES.map((c) => '<option value="' + c + '"' + (c === S.settings.country ? ' selected' : '') + '>' + esc(t(CNAME[c])) + '</option>').join('') + '</select></label>' +
      (S.settings.country !== 'QA' ? '<p class="small mute">' + esc(t('The season pack works across the Gulf. The car and document guidance is written for Qatar for now.')) + '</p>' : '') + '</div>' +
      '<div class="card"><h2>🔒 ' + esc(t('Privacy')) + '</h2><p class="small" style="margin:6px 0 0">' + esc(t('Daftar Bayti keeps your notebook in this browser only. Nothing is sent to Auress Labs or anyone else, there is no tracking, and your AuressLabs account never receives your notebook. We do not process your personal data.')) + '</p>' +
      '<div class="rule"><b>' + esc(t('Guidance, not official rules')) + '</b><p class="small">' + esc(t('The tips and checklists come from public guides. Rules, fees and grace periods change: always check with the official source, such as the Metrash app or the Ministry of Interior. Daftar Bayti is not linked to any government body.')) + '</p><p class="small mute">' + esc(t('Last reviewed: {0}', fmt(REVIEWED))) + '</p></div>' +
      '<button type="button" class="btn danger block" style="margin-top:14px" data-act="wipe">' + B.icon('trash') + esc(t('Delete everything on this phone')) + '</button></div></div>' + packCard();
  }

  /* ---------- item sheets ---------- */
  function openItem(id) {
    const it = S.items.find((i) => i.id === id); if (!it) return; const ty = TYPES[it.type]; const who = ownerName(it.owner);
    const s = sheet('<div class="row"><span class="ic" aria-hidden="true" style="font-size:30px">' + ty.i + '</span><div class="grow"><h2 dir="auto">' + esc(it.label) + '</h2>' + (who ? '<div class="small mute"><bdi>' + esc(who) + '</bdi></div>' : '') + '</div></div>' +
      '<dl class="kv"><dt>' + esc(t('Date')) + '</dt><dd>' + esc(fmt(it.due, true)) + (it.done ? '' : ' · <span class="when ' + (it.due < today() ? 'late' : '') + '">' + esc(rel(it.due)) + '</span>') + '</dd><dt>' + esc(t('Repeats')) + '</dt><dd>' + esc(repText(it.rep)) + '</dd><dt>' + esc(t('Alarms')) + '</dt><dd>' + esc(it.lead.length ? it.lead.map(leadText).join(' · ') + ' · ' + t('on the day') : t('On the day')) + '</dd>' + (it.done ? '<dt>' + esc(t('Done')) + '</dt><dd>' + esc(it.doneAt ? fmt(it.doneAt) : '✓') + '</dd>' : '') + '</dl>' +
      (it.check.length ? '<fieldset style="margin-top:14px"><legend>' + esc(t('First:')) + '</legend>' + it.check.map((c, i) => '<label class="chk' + (c.done ? ' on' : '') + '"><input type="checkbox" data-ck="' + i + '"' + (c.done ? ' checked' : '') + '><span>' + esc(c.k) + '</span></label>').join('') + '</fieldset>' : '') +
      (it.note ? '<p dir="auto" style="white-space:pre-wrap">' + esc(it.note) + '</p>' : '') +
      (ty.src ? '<div class="rule"><b>' + esc(t('Check with the official source')) + '</b><p class="small">' + esc(t('Rules and fees change. Check the current rules with {0}.', t(ty.src))) + '</p></div>' : '') +
      '<div class="btns">' + (it.done ? '<button type="button" class="btn" data-x="undo">' + esc(t('Not done yet')) + '</button>' : '<button type="button" class="btn p" data-x="done">' + B.icon('check') + esc(it.rep !== 'none' ? t('Done, set the next date') : t('Mark as done')) + '</button>') + '<button type="button" class="btn" data-x="edit">' + B.icon('edit') + esc(t('Edit')) + '</button></div>' +
      '<div class="btns"><button type="button" class="btn wa" data-x="wa">' + B.icon('wa') + esc(t('Send on WhatsApp')) + '</button><button type="button" class="btn" data-x="ics">' + B.icon('cal') + esc(t('Calendar file')) + '</button></div>' +
      '<div class="btns"><button type="button" class="btn ghost danger" data-x="del">' + B.icon('trash') + esc(t('Delete')) + '</button><button type="button" class="btn ghost" data-x="close">' + esc(t('Close')) + '</button></div>', { wide: true });
    $$('[data-ck]', s).forEach((c) => c.addEventListener('change', () => { it.check[+c.dataset.ck].done = c.checked; c.parentElement.classList.toggle('on', c.checked); save(); render(); }));
    $$('[data-x]', s).forEach((b) => b.addEventListener('click', async () => {
      const x = b.dataset.x;
      if (x === 'close') return B.close();
      if (x === 'edit') return edit(it);
      if (x === 'wa') { const txt = ty.i + ' ' + it.label + (who ? ' (' + who + ')' : '') + '\n📅 ' + fmt(it.due, true) + (it.check.length ? '\n' + t('First:') + '\n' + it.check.map((c) => (c.done ? '✓ ' : '• ') + c.k).join('\n') : '') + '\n\n' + t('Reminder from Daftar Bayti'); window.open(B.wa('', txt), '_blank', 'noopener'); return; }
      if (x === 'ics') return exportCal([it], 'daftar-bayti-' + it.type + '.ics');
      if (x === 'del') { B.close(); if (await B.confirm(t('Delete this reminder?'), it.label, t('Delete'), true)) { S.items = S.items.filter((i) => i !== it); save(); B.toast(t('Deleted')); render(); } return; }
      if (x === 'undo') { it.done = false; it.doneAt = ''; save(); B.close(); render(); return; }
      if (x === 'done') {
        if (it.rep === 'none') { it.done = true; it.doneAt = today(); B.toast(t('Marked as done')); }
        else { let d = next(it); while (d < today() && it.rep !== 'none') d = next(Object.assign({}, it, { due: d })); it.due = d; it.check.forEach((c) => { c.done = false; }); B.toast(t('Next date: {0}', fmt(d))); }
        save(); B.close(); render();
      }
    }));
  }
  // "Add a reminder" first asks what it is, grouped, so nobody starts on the Istimara by accident
  function chooser() {
    const s = sheet('<h2>' + esc(t('What do you want to remember?')) + '</h2>' + GROUPS.map(([g, gl]) => '<h3 class="small mute" style="margin:16px 0 8px">' + esc(t(gl)) + '</h3><div class="picks">' + Object.keys(TYPES).filter((k) => TYPES[k].g === g).map((k) => '<button type="button" class="btn" data-pick="' + k + '"><span aria-hidden="true">' + TYPES[k].i + '</span>' + esc(t(TYPES[k].n)) + '</button>').join('') + '</div>').join('') + '<div class="btns"><button type="button" class="btn" data-x="cancel">' + esc(t('Cancel')) + '</button></div>', { wide: true });
    $('[data-x=cancel]', s).onclick = () => B.close();
    s.addEventListener('click', (e) => { const b = e.target.closest('[data-pick]'); if (b) { const k = b.dataset.pick; B.close(); edit(null, k); } });
  }
  function edit(it, preset) {
    const isNew = !it; const type0 = it ? it.type : own(TYPES, preset) ? preset : 'istimara';
    const cur = it || { type: type0, label: '', owner: '', due: '', rep: TYPES[type0].rep, lead: TYPES[type0].lead.slice(), note: '' };
    const ownerOpts = (sel) => '<option value="">' + esc(t('Whole family')) + '</option>' + (S.people.length ? '<optgroup label="' + esc(t('People')) + '">' + S.people.map((p) => '<option value="' + p.id + '"' + (p.id === sel ? ' selected' : '') + '>' + esc(p.nick) + '</option>').join('') + '</optgroup>' : '') + (S.things.length ? '<optgroup label="' + esc(t('Cars and home')) + '">' + S.things.map((x) => '<option value="' + x.id + '"' + (x.id === sel ? ' selected' : '') + '>' + KINDS[x.kind] + ' ' + esc(x.label) + '</option>').join('') + '</optgroup>' : '');
    const typeOpts = GROUPS.map(([g, gl]) => '<optgroup label="' + esc(t(gl)) + '">' + Object.keys(TYPES).filter((k) => TYPES[k].g === g).map((k) => '<option value="' + k + '"' + (k === cur.type ? ' selected' : '') + '>' + TYPES[k].i + ' ' + esc(t(TYPES[k].n)) + '</option>').join('') + '</optgroup>').join('');
    const s = sheet('<h2>' + esc(isNew ? t('Add a reminder') : t('Edit reminder')) + '</h2><form id="ef" novalidate style="margin-top:14px">' +
      '<label class="f"><span>' + esc(t('What')) + '</span><select class="in" name="type">' + typeOpts + '</select></label>' +
      '<label class="f"><span>' + esc(t('Name')) + '</span><input class="in" name="label" maxlength="60" dir="auto" value="' + esc(cur.label) + '" placeholder="' + esc(t(TYPES[cur.type].n)) + '"></label>' +
      '<label class="f"><span>' + esc(t('For')) + '</span><select class="in" name="owner">' + ownerOpts(cur.owner) + '</select></label>' +
      '<label class="f"><span>' + esc(t('Date (expiry or due date)')) + '</span><input class="in" type="date" name="due" required min="2000-01-01" max="2100-12-31" value="' + esc(cur.due) + '" aria-describedby="dueErr"><span class="hint" id="dueErr" role="alert"></span></label>' +
      '<label class="f"><span>' + esc(t('Repeats')) + '</span><select class="in" name="rep">' + REPEATS.map((r) => '<option value="' + r + '"' + (r === cur.rep ? ' selected' : '') + '>' + esc(repText(r)) + '</option>').join('') + '</select></label>' +
      '<fieldset><legend>' + esc(t('Alarms in your calendar (and one on the day)')) + '</legend><div class="leads">' + LEADS.map((n) => '<label class="chk"><input type="checkbox" name="lead" value="' + n + '"' + (cur.lead.includes(n) ? ' checked' : '') + '><span>' + esc(leadText(n)) + '</span></label>').join('') + '</div></fieldset>' +
      '<label class="f"><span>' + esc(t('Note (optional)')) + '</span><textarea class="in" name="note" maxlength="200" rows="3" dir="auto" aria-describedby="noteHint">' + esc(cur.note) + '</textarea><span class="hint" id="noteHint">' + esc(t('Dates and short notes only. Never write ID, passport, card or plate numbers.')) + '</span></label>' +
      '<div id="chainHint"></div>' +
      '<div class="btns"><button type="button" class="btn" data-x="cancel">' + esc(t('Cancel')) + '</button><button class="btn p">' + esc(t('Save')) + '</button></div></form>', { wide: true });
    const f = $('#ef', s);
    const chain = () => { const ty = TYPES[f.type.value]; $('#chainHint', s).innerHTML = ty.chain ? '<div class="rule"><b>' + esc(t('Before you renew')) + '</b><p class="small">' + esc(t('Guides say you usually need these first. Daftar Bayti adds them as a checklist.')) + '</p><ul class="small" style="margin:6px 0 0;padding-inline-start:18px">' + ty.chain.map((c) => '<li>' + esc(t(c)) + '</li>').join('') + '</ul><p class="small mute">' + esc(t('Check the current rules with {0}.', t(ty.src))) + '</p></div>' : ''; };
    chain();
    f.type.addEventListener('change', () => { const ty = TYPES[f.type.value]; f.label.placeholder = t(ty.n); f.rep.value = ty.rep; $$('[name=lead]', f).forEach((c) => { c.checked = ty.lead.includes(+c.value); }); if (!f.owner.value && ty.on) { const m = ty.on === 'person' ? S.people[0] : S.things.find((x) => x.kind === ty.on); if (m) f.owner.value = m.id; } chain(); });
    $('[data-x=cancel]', s).onclick = () => B.close();
    f.onsubmit = (e) => {
      e.preventDefault(); const due = f.due.value; const err = $('#dueErr', s);
      if (!validIso(due)) { err.textContent = t('Please pick the date.'); f.due.setAttribute('aria-invalid', 'true'); f.due.focus(); return; }
      const label = str(f.label.value, 60), note = str(f.note.value, 200);
      if (looksLikeId(label) || looksLikeId(note)) { B.toast(t('That looks like an ID, card or phone number. Please leave numbers like that out.'), true); (looksLikeId(label) ? f.label : f.note).focus(); return; }
      const type = own(TYPES, f.type.value) ? f.type.value : 'custom', ty = TYPES[type];
      const o = it || { id: uid(), done: false, doneAt: '', check: [] };
      const typeChanged = !it || it.type !== type;
      Object.assign(o, { type, label: label || t(ty.n), owner: ownerOf(f.owner.value) ? f.owner.value : '', due: type === 'filter' && f.rep.value === 'summer' ? firstSummer(due) : due, rep: REPEATS.includes(f.rep.value) ? f.rep.value : 'none', lead: $$('[name=lead]:checked', f).map((c) => +c.value).sort((a, b) => b - a).slice(0, 4), note });
      if (typeChanged) o.check = (ty.chain || []).map((k) => ({ k: t(k), done: false }));
      if (!it) S.items.push(o);
      save(); B.close(); B.toast(t('Saved')); render();
    };
  }
  function addPack() {
    if (S.settings.pack) return;
    const home0 = (S.things.find((x) => x.kind === 'home') || {}).id || '';
    const mk = (type, label, due, rep, lead, note) => ({ id: uid(), type, label, owner: home0, due, rep, lead, check: [], note, done: false, doneAt: '' });
    S.items.push(mk('ac', t('AC service before the summer'), nextOn(4, 15), 'yearly', [30, 7], t('Guides suggest booking in March to May, before technicians get fully booked.')),
      mk('filter', t('Check and clean the AC filters'), firstSummer(today()), 'summer', [1], t('Once a month in the hot months.')),
      mk('tank', t('Clean the water tank before the summer'), nextOn(5, 1), 'yearly', [14], ''));
    S.settings.pack = true; save(); B.toast(t('Season pack added: 3 reminders')); render();
  }
  function editOwner(kind, id) {
    const isP = kind === 'person'; const list = isP ? S.people : S.things; const o = list.find((x) => x.id === id);
    const s = sheet('<h2>' + esc(o ? t('Edit') : isP ? t('Add a person') : t('Add a car or home')) + '</h2><form id="of" style="margin-top:14px">' +
      (isP ? '<label class="f"><span>' + esc(t('Nickname')) + '</span><input class="in" name="name" maxlength="30" dir="auto" required autocomplete="off" value="' + esc(o ? o.nick : '') + '" placeholder="' + esc(t('e.g. Mum')) + '"></label><fieldset><legend>' + esc(t('Colour')) + '</legend><div class="swatches">' + COLOURS.map((c, i) => '<label style="background:' + c + '"><input type="radio" name="colour" value="' + c + '"' + ((o ? o.colour === c : i === S.people.length % COLOURS.length) ? ' checked' : '') + ' aria-label="' + esc(t('Colour {0}', i + 1)) + '"></label>').join('') + '</div></fieldset>'
        : '<label class="f"><span>' + esc(t('Type')) + '</span><select class="in" name="kind">' + Object.keys(KINDS).map((k) => '<option value="' + k + '"' + ((o ? o.kind : 'car') === k ? ' selected' : '') + '>' + KINDS[k] + ' ' + esc(t('kind_' + k)) + '</option>').join('') + '</select></label><label class="f"><span>' + esc(t('Name')) + '</span><input class="in" name="name" maxlength="40" dir="auto" required autocomplete="off" value="' + esc(o ? o.label : '') + '" placeholder="' + esc(t('e.g. White Land Cruiser')) + '"><span class="hint">' + esc(t('A nickname, not the plate number.')) + '</span></label>') +
      '<div class="btns">' + (o ? '<button type="button" class="btn danger" data-x="del">' + esc(t('Delete')) + '</button>' : '<button type="button" class="btn" data-x="cancel">' + esc(t('Cancel')) + '</button>') + '<button class="btn p">' + esc(t('Save')) + '</button></div></form>');
    const f = $('#of', s);
    const c = $('[data-x=cancel]', s); if (c) c.onclick = () => B.close();
    const d = $('[data-x=del]', s); if (d) d.onclick = async () => { B.close(); if (await B.confirm(t('Delete {0}?', isP ? o.nick : o.label), t('Their reminders stay, for the whole family.'), t('Delete'), true)) { list.splice(list.indexOf(o), 1); S.items.forEach((i) => { if (i.owner === o.id) i.owner = ''; }); save(); render(); } };
    f.onsubmit = (e) => { e.preventDefault(); const name = str(f.name.value, isP ? 30 : 40); if (!name) { f.name.focus(); return; } if (looksLikeId(name)) { B.toast(t('That looks like an ID, card or phone number. Please leave numbers like that out.'), true); f.name.focus(); return; }
      if (isP) { const colour = (f.querySelector('[name=colour]:checked') || {}).value; const v = { nick: name, colour: COLOURS.includes(colour) ? colour : COLOURS[0] }; if (o) Object.assign(o, v); else S.people.push(Object.assign({ id: uid() }, v)); }
      else { const v = { kind: own(KINDS, f.kind.value) ? f.kind.value : 'other', label: name }; if (o) Object.assign(o, v); else S.things.push(Object.assign({ id: uid() }, v)); }
      save(); B.close(); B.toast(t('Saved')); render(); };
  }

  /* ---------- events ---------- */
  document.addEventListener('click', async (e) => {
    const g = e.target.closest('[data-go]'); if (g) { B.close(); go(g.dataset.go); return; }
    const o = e.target.closest('[data-open]'); if (o) return openItem(o.dataset.open);
    const p = e.target.closest('[data-person]'); if (p) return editOwner('person', p.dataset.person);
    const th = e.target.closest('[data-thing]'); if (th) return editOwner('thing', th.dataset.thing);
    const a = e.target.closest('[data-act]'); if (!a) return;
    const act = a.dataset.act;
    if (act === 'add') { if (a.dataset.type) edit(null, a.dataset.type); else chooser(); }
    else if (act === 'pack') addPack();
    else if (act === 'cal') exportCal(S.items.filter((i) => !i.done));
    else if (act === 'person') editOwner('person');
    else if (act === 'thing') editOwner('thing');
    else if (act === 'wipe') { if (await B.confirm(t('Delete everything?'), t('All people, cars and reminders on this phone are deleted. Events already in your calendar stay there. Save a backup first if you may need them.'), t('Delete everything'), true)) { B.del(KEY); S = blank(); B.toast(t('Deleted')); go('home'); } }
  });
  document.addEventListener('submit', (e) => { if (e.target.id === 'bf') { e.preventDefault(); const p = e.target.p.value; if (p && p.length < 6) { B.toast(t('Use at least 6 characters, or leave it empty.'), true); return; } backup(p).then(() => { e.target.reset(); }); } });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'restore') { restore(e.target.files[0]); e.target.value = ''; }
    else if (e.target.id === 'lang') { B.setLang(e.target.value); }
    else if (e.target.id === 'country') { S.settings.country = COUNTRIES.includes(e.target.value) ? e.target.value : 'QA'; save(false); render(); $('#country').focus(); }
  });
  B.onLang = () => { render(); const l = $('#lang'); if (l) l.focus(); };
  addEventListener('storage', (e) => { if (e.key === KEY) { S = clean(B.get(KEY, null)); render(); } }); // another tab changed the notebook

  /* ---------- words: English | Arabic | French ---------- */
  B.words(`
Daftar Bayti|دفتر بيتي|Daftar Bayti
My home notebook|تجديدات البيت ومواعيده|Mon carnet de la maison
Skip to content|انتقل إلى المحتوى|Aller au contenu
Timeline|المواعيد|Calendrier
Household|العائلة والبيت|Le foyer
Calendar and backup|التقويم والنسخ الاحتياطي|Agenda et sauvegarde
Calendar|التقويم|Agenda
About Daftar Bayti|عن دفتر بيتي|À propos de Daftar Bayti
Istimara (car registration)|الاستمارة (تسجيل السيارة)|Istimara (carte grise)
FAHES inspection|فحص فاحص|Contrôle technique FAHES
Car insurance|تأمين السيارة|Assurance auto
Car service|صيانة السيارة|Entretien de la voiture
Driving licence|رخصة القيادة|Permis de conduire
QID (residence ID)|البطاقة الشخصية (الإقامة)|QID (carte de résident)
Passport|جواز السفر|Passeport
Visa|التأشيرة|Visa
Health card|البطاقة الصحية|Carte de santé
School fees due|موعد الرسوم المدرسية|Frais de scolarité
AC service|صيانة المكيّف|Entretien de la clim
Water tank cleaning|تنظيف خزان الماء|Nettoyage du réservoir d'eau
Pest control|مكافحة الحشرات|Désinsectisation
Home insurance|تأمين المنزل|Assurance habitation
Lease renewal|تجديد عقد الإيجار|Renouvellement du bail
Check AC filters|فحص فلاتر المكيّف|Vérifier les filtres de la clim
Something else|شيء آخر|Autre chose
Car|السيارة|Voiture
Family documents|وثائق العائلة|Papiers de la famille
Home|البيت|Maison
Other|أخرى|Autre
FAHES inspection, if your car is due|فحص فاحص، إذا كان مطلوباً لسيارتك|Contrôle FAHES, si votre voiture y est soumise
Car insurance renewed|تجديد تأمين السيارة|Assurance auto renouvelée
Traffic fines settled|سداد المخالفات المرورية|Amendes réglées
Metrash app or the Ministry of Interior website|تطبيق مطراش أو موقع وزارة الداخلية|l'application Metrash ou le site du ministère de l'Intérieur
FAHES (Woqod) or the Metrash app|فاحص (وقود) أو تطبيق مطراش|FAHES (Woqod) ou l'application Metrash
your insurance company|شركة التأمين|votre assureur
the embassy or passport office that issued it|السفارة أو مكتب الجوازات الذي أصدره|l'ambassade ou le bureau des passeports qui l'a délivré
your health centre or the official health app|مركزك الصحي أو التطبيق الصحي الرسمي|votre centre de santé ou l'application de santé officielle
Today|اليوم|Aujourd'hui
Tomorrow|غداً|Demain
1 day late|متأخر يوماً واحداً|1 jour de retard
{0} days late|متأخر {0}|{0} jours de retard
In {0} days|بعد {0}|Dans {0} jours
1 day before|قبل يوم|1 jour avant
1 week before|قبل أسبوع|1 semaine avant
2 weeks before|قبل أسبوعين|2 semaines avant
1 month before|قبل شهر|1 mois avant
2 months before|قبل شهرين|2 mois avant
3 months before|قبل 3 أشهر|3 mois avant
6 months before|قبل 6 أشهر|6 mois avant
{0} days before|قبل {0}|{0} jours avant
Once|مرة واحدة|Une fois
Every year|كل سنة|Chaque année
Every month|كل شهر|Chaque mois
Monthly, June to September|شهرياً من يونيو إلى سبتمبر|Chaque mois, de juin à septembre
This browser is not saving. Export a backup now.|هذا المتصفح لا يحفظ البيانات. احفظ نسخة احتياطية الآن.|Ce navigateur n'enregistre pas. Faites une sauvegarde maintenant.
First:|أولاً:|D'abord :
Check the current rules with {0}.|تحقّق من القواعد الحالية عبر {0}.|Vérifiez les règles actuelles auprès de {0}.
From Daftar Bayti. Nothing is shared.|من دفتر بيتي. لا تتم مشاركة أي شيء.|Depuis Daftar Bayti. Rien n'est partagé.
Add a reminder first.|أضف تذكيراً أولاً.|Ajoutez d'abord un rappel.
Calendar file ready. Open it to add the reminders.|ملف التقويم جاهز. افتحه لإضافة التذكيرات.|Fichier d'agenda prêt. Ouvrez-le pour ajouter les rappels.
That file is too big to be a Daftar Bayti backup.|هذا الملف أكبر من أن يكون نسخة احتياطية لدفتر بيتي.|Ce fichier est trop gros pour être une sauvegarde Daftar Bayti.
That is not a Daftar Bayti backup.|هذا ليس نسخة احتياطية لدفتر بيتي.|Ce n'est pas une sauvegarde Daftar Bayti.
Wrong passphrase, or the file is damaged.|عبارة المرور خاطئة أو الملف تالف.|Phrase secrète incorrecte, ou fichier abîmé.
Replace this notebook?|استبدال هذا الدفتر؟|Remplacer ce carnet ?
The backup has {0} reminders. Everything now on this phone is replaced.|تحتوي النسخة الاحتياطية على {0}. سيُستبدل كل ما على هذا الهاتف الآن.|La sauvegarde contient {0} rappels. Tout ce qui est sur ce téléphone sera remplacé.
Replace|استبدال|Remplacer
Backup opened|تم فتح النسخة الاحتياطية|Sauvegarde ouverte
Passphrase|عبارة المرور|Phrase secrète
The passphrase used for this backup|عبارة المرور المستخدمة لهذه النسخة|La phrase secrète de cette sauvegarde
{0} reminders · {1} in the next 90 days|{0} · {1} خلال الـ90 يوماً القادمة|{0} rappels · {1} dans les 90 prochains jours
Every renewal and home job in one private list.|كل التجديدات وأعمال البيت في قائمة خاصة واحدة.|Tous les renouvellements et travaux de la maison dans une liste privée.
Add a reminder|أضف تذكيراً|Ajouter un rappel
Your calendar is out of date|تقويمك غير محدَّث|Votre agenda n'est plus à jour
Get alarms on your phone|احصل على تنبيهات في هاتفك|Recevez des alarmes sur votre téléphone
You changed reminders since the last calendar file. Make a new one so your calendar matches.|غيّرت تذكيرات بعد آخر ملف تقويم. أنشئ ملفاً جديداً ليتطابق تقويمك.|Vous avez modifié des rappels depuis le dernier fichier d'agenda. Créez-en un nouveau pour que votre agenda corresponde.
Daftar Bayti reminds you through your phone’s own calendar. Make the calendar file once you have added your dates.|يذكّرك دفتر بيتي من خلال تقويم هاتفك نفسه. أنشئ ملف التقويم بعد إضافة تواريخك.|Daftar Bayti vous rappelle les dates via l'agenda de votre téléphone. Créez le fichier d'agenda une fois vos dates ajoutées.
Make the calendar file|أنشئ ملف التقويم|Créer le fichier d'agenda
Start in three steps|ابدأ في ثلاث خطوات|Commencez en trois étapes
Add your household: nicknames and the car.|أضف أفراد البيت: الأسماء المختصرة والسيارة.|Ajoutez votre foyer : les surnoms et la voiture.
Add the Gulf season pack for the AC and the water tank.|أضف باقة مواسم الخليج للمكيّف وخزان الماء.|Ajoutez le pack saisons du Golfe pour la clim et le réservoir.
Season pack|باقة المواسم|Pack saisons
Add your first renewal, like the Istimara.|أضف أول تجديد، مثل الاستمارة.|Ajoutez votre premier renouvellement, comme l'Istimara.
Nothing leaves this phone. Never type ID, passport or card numbers: dates and nicknames are enough.|لا يخرج شيء من هذا الهاتف. لا تكتب أبداً أرقام الهوية أو الجواز أو البطاقات: التواريخ والأسماء المختصرة تكفي.|Rien ne quitte ce téléphone. Ne tapez jamais de numéro d'identité, de passeport ou de carte : les dates et les surnoms suffisent.
Overdue|متأخرة|En retard
Next 90 days|الـ90 يوماً القادمة|90 prochains jours
Later|لاحقاً|Plus tard
All done|تم كل شيء|Tout est fait
Nothing is waiting. Add the next renewal when you have the date.|لا شيء ينتظر. أضف التجديد التالي عندما يكون لديك التاريخ.|Rien en attente. Ajoutez le prochain renouvellement quand vous avez la date.
Done ({0})|تمّت ({0})|Faits ({0})
{0} of {1} ready|{0} من {1} جاهز|{0} sur {1} prêts
Gulf season pack|باقة مواسم الخليج|Pack saisons du Golfe
Added|تمت الإضافة|Ajouté
Get the house ready before the heat. One tap adds three reminders you can change later:|جهّز البيت قبل الحر. بلمسة واحدة تُضاف ثلاثة تذكيرات يمكنك تعديلها لاحقاً:|Préparez la maison avant la chaleur. Un geste ajoute trois rappels modifiables :
AC service in April, before technicians get busy|صيانة المكيّف في أبريل، قبل انشغال الفنيين|Entretien de la clim en avril, avant que les techniciens soient pris
Check the AC filters on the 1st of each month, June to September|افحص فلاتر المكيّف في أول كل شهر، من يونيو إلى سبتمبر|Vérifier les filtres de la clim le 1er de chaque mois, de juin à septembre
Clean the water tank in May, before the summer|نظّف خزان الماء في مايو، قبل الصيف|Nettoyer le réservoir d'eau en mai, avant l'été
Add the season pack|أضف باقة المواسم|Ajouter le pack saisons
{0} reminders|{0}|{0} rappels
Nicknames only. Reminders can belong to a person, a car or the home.|أسماء مختصرة فقط. يمكن أن يخص التذكير شخصاً أو سيارة أو البيت.|Surnoms uniquement. Un rappel peut concerner une personne, une voiture ou la maison.
People|الأشخاص|Personnes
Add a person|أضف شخصاً|Ajouter une personne
For example: Mum, Dad, Sara, Grandma.|مثلاً: ماما، بابا، سارة، جدتي.|Par exemple : Maman, Papa, Sara, Mamie.
Cars and home|السيارات والبيت|Voitures et maison
For example: White Land Cruiser, The villa.|مثلاً: اللاندكروزر الأبيض، الفيلا.|Par exemple : Land Cruiser blanc, La villa.
Never type ID, passport, card or plate numbers. Daftar Bayti has no field for them, on purpose.|لا تكتب أبداً أرقام الهوية أو الجواز أو البطاقات أو اللوحات. لا يوجد في دفتر بيتي حقل لها، عن قصد.|Ne tapez jamais de numéro d'identité, de passeport, de carte ou de plaque. Daftar Bayti n'a pas de champ pour cela, exprès.
Reminders in your calendar|التذكيرات في تقويمك|Les rappels dans votre agenda
Make one calendar file with all {0} open reminders and their alarms. Open it on this phone to add them to your calendar.|أنشئ ملف تقويم واحداً فيه كل التذكيرات المفتوحة ({0}) مع تنبيهاتها. افتحه على هذا الهاتف لإضافتها إلى تقويمك.|Créez un seul fichier d'agenda avec les {0} rappels ouverts et leurs alarmes. Ouvrez-le sur ce téléphone pour les ajouter à votre agenda.
Last made {0}.|آخر ملف: {0}.|Dernier fichier : {0}.
After changes, make a new file. Most calendars update the events with the same name; if you see doubles, delete the old ones.|بعد أي تغيير أنشئ ملفاً جديداً. معظم التقاويم تحدّث المواعيد نفسها؛ وإن ظهرت مكررة فاحذف القديمة.|Après des changements, créez un nouveau fichier. La plupart des agendas mettent à jour les mêmes événements ; si vous voyez des doublons, supprimez les anciens.
Backup|النسخ الاحتياطي|Sauvegarde
Everything lives in this browser only. Save a backup file and keep it somewhere safe, for a new phone or if the browser is cleared.|كل شيء محفوظ في هذا المتصفح فقط. احفظ ملف نسخة احتياطية في مكان آمن، لهاتف جديد أو إذا مُسحت بيانات المتصفح.|Tout est dans ce navigateur uniquement. Gardez un fichier de sauvegarde en lieu sûr, pour un nouveau téléphone ou si le navigateur est vidé.
Passphrase (optional, to lock the file)|عبارة مرور (اختيارية، لقفل الملف)|Phrase secrète (facultative, pour verrouiller le fichier)
Save a backup file|احفظ ملف نسخة احتياطية|Enregistrer une sauvegarde
Open a backup file|افتح ملف نسخة احتياطية|Ouvrir une sauvegarde
Language and country|اللغة والدولة|Langue et pays
Language|اللغة|Langue
Country|الدولة|Pays
Qatar|قطر|Qatar
Saudi Arabia|السعودية|Arabie saoudite
United Arab Emirates|الإمارات|Émirats arabes unis
Kuwait|الكويت|Koweït
Bahrain|البحرين|Bahreïn
Oman|عُمان|Oman
The season pack works across the Gulf. The car and document guidance is written for Qatar for now.|باقة المواسم تناسب كل دول الخليج. أما إرشادات السيارة والوثائق فمكتوبة لقطر حالياً.|Le pack saisons vaut pour tout le Golfe. Les conseils voiture et papiers sont écrits pour le Qatar pour l'instant.
Privacy|الخصوصية|Confidentialité
Daftar Bayti keeps your notebook in this browser only. Nothing is sent to Auress Labs or anyone else, there is no tracking, and your AuressLabs account never receives your notebook. We do not process your personal data.|يحفظ دفتر بيتي دفترك في هذا المتصفح فقط. لا يُرسل شيء إلى Auress Labs ولا إلى غيرها، ولا يوجد حساب ولا تتبّع. نحن لا نعالج بياناتك الشخصية.|Daftar Bayti garde votre carnet dans ce navigateur uniquement. Rien n'est envoyé à Auress Labs ni à personne, sans suivi, et votre compte AuressLabs ne reçoit jamais votre carnet. Nous ne traitons pas vos données personnelles.
Guidance, not official rules|إرشادات، وليست قواعد رسمية|Des conseils, pas des règles officielles
The tips and checklists come from public guides. Rules, fees and grace periods change: always check with the official source, such as the Metrash app or the Ministry of Interior. Daftar Bayti is not linked to any government body.|النصائح وقوائم التحقق مأخوذة من أدلة عامة. القواعد والرسوم ومهل السماح تتغير: تحقّق دائماً من المصدر الرسمي، مثل تطبيق مطراش أو وزارة الداخلية. دفتر بيتي غير مرتبط بأي جهة حكومية.|Les conseils et listes viennent de guides publics. Règles, frais et délais de grâce changent : vérifiez toujours auprès de la source officielle, comme l'application Metrash ou le ministère de l'Intérieur. Daftar Bayti n'est lié à aucun organisme public.
Last reviewed: {0}|آخر مراجعة: {0}|Dernière vérification : {0}
Delete everything on this phone|احذف كل شيء على هذا الهاتف|Tout supprimer sur ce téléphone
Date|التاريخ|Date
Repeats|التكرار|Répétition
Alarms|التنبيهات|Alarmes
on the day|وفي اليوم نفسه|le jour même
On the day|في اليوم نفسه|Le jour même
Done|تم|Fait
Check with the official source|تحقّق من المصدر الرسمي|Vérifiez auprès de la source officielle
Rules and fees change. Check the current rules with {0}.|القواعد والرسوم تتغير. تحقّق من القواعد الحالية عبر {0}.|Règles et frais changent. Vérifiez les règles actuelles auprès de {0}.
Not done yet|لم يتم بعد|Pas encore fait
Done, set the next date|تم، حدّد الموعد التالي|Fait, date suivante
Mark as done|تم|Marquer comme fait
Send on WhatsApp|أرسل عبر واتساب|Envoyer sur WhatsApp
Calendar file|ملف تقويم|Fichier d'agenda
Reminder from Daftar Bayti|تذكير من دفتر بيتي|Rappel de Daftar Bayti
Delete this reminder?|حذف هذا التذكير؟|Supprimer ce rappel ?
Deleted|تم الحذف|Supprimé
Marked as done|أُنجز|Marqué comme fait
Next date: {0}|الموعد التالي: {0}|Prochaine date : {0}
Whole family|كل العائلة|Toute la famille
Edit reminder|تعديل التذكير|Modifier le rappel
What|ماذا|Quoi
For|لمن|Pour
Date (expiry or due date)|التاريخ (الانتهاء أو الاستحقاق)|Date (expiration ou échéance)
Alarms in your calendar (and one on the day)|التنبيهات في تقويمك (وتنبيه في اليوم نفسه)|Alarmes dans votre agenda (et une le jour même)
Note (optional)|ملاحظة (اختيارية)|Note (facultative)
Dates and short notes only. Never write ID, passport, card or plate numbers.|تواريخ وملاحظات قصيرة فقط. لا تكتب أبداً أرقام الهوية أو الجواز أو البطاقات أو اللوحات.|Des dates et de courtes notes seulement. N'écrivez jamais de numéro d'identité, de passeport, de carte ou de plaque.
Before you renew|قبل التجديد|Avant de renouveler
Guides say you usually need these first. Daftar Bayti adds them as a checklist.|تقول الأدلة إنك تحتاج عادةً إلى هذه أولاً. يضيفها دفتر بيتي كقائمة تحقق.|Selon les guides, il faut généralement ceci d'abord. Daftar Bayti les ajoute en liste.
Please pick the date.|يرجى اختيار التاريخ.|Choisissez la date.
That looks like an ID, card or phone number. Please leave numbers like that out.|يبدو هذا رقم هوية أو بطاقة أو هاتف. يرجى عدم كتابة أرقام كهذه.|Cela ressemble à un numéro d'identité, de carte ou de téléphone. Merci de ne pas l'écrire.
AC service before the summer|صيانة المكيّف قبل الصيف|Entretien de la clim avant l'été
Guides suggest booking in March to May, before technicians get fully booked.|تنصح الأدلة بالحجز بين مارس ومايو، قبل امتلاء مواعيد الفنيين.|Les guides conseillent de réserver de mars à mai, avant que les techniciens soient complets.
Check and clean the AC filters|افحص فلاتر المكيّف ونظّفها|Vérifier et nettoyer les filtres de la clim
Once a month in the hot months.|مرة في الشهر خلال الأشهر الحارة.|Une fois par mois pendant les mois chauds.
Clean the water tank before the summer|نظّف خزان الماء قبل الصيف|Nettoyer le réservoir d'eau avant l'été
Season pack added: 3 reminders|تمت إضافة باقة المواسم: 3 تذكيرات|Pack saisons ajouté : 3 rappels
Add a car or home|أضف سيارة أو بيتاً|Ajouter une voiture ou un logement
Nickname|الاسم المختصر|Surnom
e.g. Mum|مثلاً: ماما|ex. Maman
Colour|اللون|Couleur
Colour {0}|اللون {0}|Couleur {0}
Type|النوع|Type
kind_car|سيارة|Voiture
kind_home|بيت|Logement
kind_other|أخرى|Autre
Name|الاسم|Nom
e.g. White Land Cruiser|مثلاً: اللاندكروزر الأبيض|ex. Land Cruiser blanc
A nickname, not the plate number.|اسم مختصر، وليس رقم اللوحة.|Un surnom, pas le numéro de plaque.
Delete {0}?|حذف {0}؟|Supprimer {0} ?
Their reminders stay, for the whole family.|تبقى تذكيراته لكل العائلة.|Ses rappels restent, pour toute la famille.
Delete everything?|حذف كل شيء؟|Tout supprimer ?
All people, cars and reminders on this phone are deleted. Events already in your calendar stay there. Save a backup first if you may need them.|سيُحذف كل الأشخاص والسيارات والتذكيرات على هذا الهاتف. المواعيد الموجودة في تقويمك تبقى هناك. احفظ نسخة احتياطية أولاً إن كنت قد تحتاجها.|Toutes les personnes, voitures et rappels de ce téléphone seront supprimés. Les événements déjà dans votre agenda y restent. Faites d'abord une sauvegarde si besoin.
Delete everything|احذف كل شيء|Tout supprimer
Use at least 6 characters, or leave it empty.|استخدم 6 أحرف على الأقل، أو اتركها فارغة.|Utilisez au moins 6 caractères, ou laissez vide.
Alarms ring in Apple Calendar and most phone calendars. On Google Calendar, check the reminder after adding.|ترنّ التنبيهات في تقويم Apple ومعظم تقاويم الهواتف. في تقويم Google، تأكد من التذكير بعد الإضافة.|Les alarmes sonnent dans Calendrier d'Apple et la plupart des agendas de téléphone. Sur Google Agenda, vérifiez le rappel après l'ajout.
What do you want to remember?|ماذا تريد أن تتذكر؟|Que voulez-vous retenir ?
`);

  render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
