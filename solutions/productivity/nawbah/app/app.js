/* Nawbah manager app: plan the week for a small team, then share it as one read-only team link, a QR code for the staff
   room, a picture for WhatsApp and one "your shifts this week" message per person.
   Everything the manager types lives in this browser (localStorage): staff roles and WhatsApp numbers never leave it.
   Publishing sends one week (display names, a colour, shift times and labels) so the team link works. The manager key is
   kept here only. Nawbah never sends a message: WhatsApp opens with the text ready, and the manager taps send.
   Reminders (hours in a day, hours in a week, rest days) are the manager's own settings, not legal advice. */
(function () {
  'use strict';
  const t = B.t, esc = B.esc, $ = B.$, $$ = B.$$;
  const SK = 'nawbah.v1', HHMM = /^([01]\d|2[0-3]):[0-5]\d$/, KEY = /^[A-Za-z0-9_-]{16,64}$/, RID = /^[A-Za-z0-9_-]{16}$/;
  const uid = () => B.uid().replace(/[^a-z0-9]/g, '').slice(0, 10) || String(Date.now());

  /* ---------- data on this phone ---------- */
  const blank = () => ({ v: 1, team: { name: '', ws: 'sat', tz: B.tz() }, staff: [], tpl: [], weeks: {}, rules: { maxDay: 0, maxWeek: 0, rest: 1 }, link: null, pubs: {} });
  const strc = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);
  const segOk = (s) => Array.isArray(s) && HHMM.test(s[0]) && HHMM.test(s[1]) && s[0] !== s[1];
  const cleanCell = (c) => (!c || typeof c !== 'object' ? null : c.off ? { off: 1 } : Array.isArray(c.segs) && c.segs.length && c.segs.every(segOk) ? { t: strc(c.t, 12), l: strc(c.l, 16), segs: c.segs.slice(0, 2).map((s) => [s[0], s[1]]) } : null);
  function clean(s) { // also used for a backup file: never trust it
    const o = blank(); if (!s || typeof s !== 'object') return o;
    const tm = s.team || {}; o.team = { name: strc(tm.name, 60), ws: tm.ws === 'sun' ? 'sun' : 'sat', tz: strc(tm.tz, 40) || B.tz() };
    try { new Intl.DateTimeFormat('en', { timeZone: o.team.tz }); } catch (e) { o.team.tz = 'Asia/Qatar'; }
    o.staff = (Array.isArray(s.staff) ? s.staff : []).slice(0, NB.MAX_STAFF).map((p) => ({ id: strc(p && p.id, 12).replace(/[^a-z0-9]/gi, '') || uid(), n: strc(p && p.n, 24), role: strc(p && p.role, 30), c: /^#[0-9a-fA-F]{6}$/.test((p && p.c) || '') ? p.c : NB.COLOURS[0], lang: ['en', 'ar', 'fr'].includes(p && p.lang) ? p.lang : 'en', wa: String((p && p.wa) || '').replace(/\D/g, '').slice(0, 15), off: (Array.isArray(p && p.off) ? p.off : []).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).slice(0, 7) })).filter((p) => p.n);
    o.tpl = (Array.isArray(s.tpl) ? s.tpl : []).slice(0, 12).map((x) => ({ id: strc(x && x.id, 12).replace(/[^a-z0-9]/gi, '') || uid(), l: strc(x && x.l, 16), segs: (Array.isArray(x && x.segs) ? x.segs : []).filter(segOk).slice(0, 2).map((g) => [g[0], g[1]]), r: x && x.r ? 1 : 0 })).filter((x) => x.l && x.segs.length);
    const ids = new Set(o.staff.map((p) => p.id));
    for (const [k, w] of Object.entries(s.weeks && typeof s.weeks === 'object' ? s.weeks : {})) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !w || typeof w !== 'object') continue; const cells = {};
      for (const [sid, row] of Object.entries(w.cells || {})) { if (!ids.has(sid) || !row || typeof row !== 'object') continue; const r = {}; for (let d = 0; d < 7; d++) { const c = cleanCell(row[d]); if (c) r[d] = c; } cells[sid] = r; }
      o.weeks[k] = { cells, ramadan: !!w.ramadan, note: strc(w.note, 140) };
    }
    const ru = s.rules || {}; o.rules = { maxDay: Math.max(0, Math.min(24, Math.round(+ru.maxDay || 0))), maxWeek: Math.max(0, Math.min(120, Math.round(+ru.maxWeek || 0))), rest: [0, 1, 2].includes(+ru.rest) ? +ru.rest : 1 };
    if (s.link && RID.test(s.link.id || '') && KEY.test(s.link.key || '')) o.link = { id: s.link.id, key: s.link.key, trialUntil: +s.link.trialUntil || 0, canPublish: s.link.canPublish !== false, openDays: +s.link.openDays || 0 };
    for (const [k, v] of Object.entries(s.pubs && typeof s.pubs === 'object' ? s.pubs : {})) if (/^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === 'string') o.pubs[k] = v.slice(0, 60000);
    return o;
  }
  let S = clean(B.get(SK, null));
  function save() { // weeks older than 16 weeks are dropped from this phone
    const cut = B.addDays(NB.today(S.team.tz), -112); for (const k of Object.keys(S.weeks)) if (k < cut) delete S.weeks[k]; for (const k of Object.keys(S.pubs)) if (k < cut) delete S.pubs[k];
    if (!B.set(SK, S)) B.toast(t('This browser could not save. Free some space or leave private browsing.'), true);
  }

  /* ---------- state ---------- */
  let view = S.staff.length ? 'week' : 'setup', cur = NB.weekStart(NB.today(S.team.tz), S.team.ws), di = 0, brush = '', custom = null, busy = false, pic = null;
  const thisWeek = () => NB.weekStart(NB.today(S.team.tz), S.team.ws);
  { const td = NB.today(S.team.tz); di = Math.max(0, NB.days(cur).findIndex((d) => d.iso === td)); }
  const NAV = [['week', 'cal', 'Roster'], ['team', 'users', 'Team'], ['pub', 'share', 'Share'], ['set', 'gear', 'Settings']];
  const go = (v) => { view = v; B.close(); render(); $('#main').focus({ preventScroll: true }); scrollTo(0, 0); };
  async function act(fn) { if (busy) return; busy = true; try { await fn(); } catch (e) { B.toast(NB.err(e), true); } finally { busy = false; } }
  let back = null; const close0 = B.close;
  B.close = () => { const had = !!$('#sheet'); close0(); if (had && back && document.contains(back)) { const b = back; back = null; b.focus(); } };
  function sheet(html, opt) { const from = document.activeElement; const s = B.sheet(html, opt); back = from; const h = $('h2', s); if (h) { if (!h.id) h.id = 'shT'; s.setAttribute('aria-labelledby', h.id); h.setAttribute('tabindex', '-1'); setTimeout(() => h.focus(), 30); } return s; }
  const say = (msg) => { const l = $('#live'); if (l) { l.textContent = ''; setTimeout(() => { l.textContent = msg; }, 30); } };

  /* ---------- a week ---------- */
  function week(wk) { // the week as planned here; a new week starts with each person's usual days off
    if (!S.weeks[wk]) { const cells = {}; const days = NB.days(wk); for (const p of S.staff) { const r = {}; days.forEach((d) => { if (p.off.includes(d.dow)) r[d.i] = { off: 1 }; }); cells[p.id] = r; } S.weeks[wk] = { cells, ramadan: false, note: '' }; }
    return S.weeks[wk];
  }
  const cellOf = (wk, sid, d) => ((S.weeks[wk] && S.weeks[wk].cells[sid]) || {})[d] || null;
  function setCell(wk, sid, d, c) { const w = week(wk); w.cells[sid] = w.cells[sid] || {}; if (c) w.cells[sid][d] = c; else delete w.cells[sid][d]; }
  // the week in the shape the server, the picture and the messages use
  function pubWeek(wk) {
    const W = S.weeks[wk] || { cells: {} }, sh = [];
    S.staff.forEach((p, si) => { const row = W.cells[p.id] || {}; for (let d = 0; d < 7; d++) { const c = row[d]; if (!c) continue; if (c.off) sh.push([si, d, 'off']); else c.segs.slice(0, 2).forEach((g) => sh.push([si, d, g[0], g[1], (c.l || '').slice(0, 16)])); } });
    return { start: wk, ramadan: !!W.ramadan, note: (W.note || '').slice(0, 140), staff: S.staff.map((p) => ({ n: p.n, c: p.c })), sh };
  }
  const sig = (wk) => JSON.stringify([S.team.name, pubWeek(wk)]);
  const pubState = (wk) => (!S.link || !S.pubs[wk] ? 'none' : S.pubs[wk] === sig(wk) ? 'ok' : 'changed');
  const tplCell = (x) => ({ t: x.id, l: x.l, segs: x.segs.map((g) => [g[0], g[1]]) });
  const tplText = (x) => x.segs.map((g) => NB.seg(g[0], g[1])).join(' + ');
  // the reminders the manager set (never legal advice)
  function reminders(wk) {
    const g = NB.grid(pubWeek(wk)), days = NB.days(wk), R = S.rules, out = [], hot = new Set();
    g.forEach((row, si) => {
      const per = row.map((c) => (Array.isArray(c) ? c.reduce((a, p) => a + NB.len(p.s, p.e), 0) : 0)), tot = per.reduce((a, b) => a + b, 0), rest = per.filter((m) => !m).length, msgs = [];
      if (R.maxDay) per.forEach((m, d) => { if (m > R.maxDay * 60) { msgs.push(t('more than {0} on {1}', NB.hrs(R.maxDay * 60), NB.dayName(days[d].iso, true))); hot.add(si + ':' + d); } });
      if (R.maxWeek && tot > R.maxWeek * 60) msgs.push(t('more than {0} this week ({1})', NB.hrs(R.maxWeek * 60), NB.hrs(tot)));
      if (R.rest && tot && rest < R.rest) msgs.push(R.rest === 1 ? t('no rest day this week') : t('fewer than {0} rest days this week', R.rest));
      if (msgs.length) out.push({ si, msgs });
    });
    return { list: out, hot };
  }

  /* ---------- screens ---------- */
  function render() {
    B.applyLang(); document.title = (S.team.name ? S.team.name + ' · ' : '') + t('Nawbah');
    $('#bname').textContent = t('Nawbah'); $('#bsub').textContent = t('Staff rota for small teams'); $('#skip').textContent = t('Skip to content');
    $('#nav').setAttribute('aria-label', t('Nawbah')); $('#nav').hidden = view === 'setup';
    $('#nav').innerHTML = NAV.map(([k, ic, l]) => '<button type="button" data-go="' + k + '"' + (view === k ? ' class="on" aria-current="page"' : '') + '>' + B.icon(ic) + '<span>' + esc(t(l)) + '</span></button>').join('');
    $('#main').innerHTML = '<div class="wrapw">' + (view === 'setup' ? setupView() : view === 'team' ? teamView() : view === 'pub' ? pubView() : view === 'set' ? setView() : weekView()) +
      '<p class="foot"><a href="/solutions/productivity/nawbah/?lang=' + B.lang + '">' + esc(t('About Nawbah')) + '</a> · ' + esc(t('A product of Auress Labs')) + '</p></div>';
  }

  function setupView() {
    return '<h1>' + esc(t('Your team’s week in two minutes')) + '</h1><p class="lead">' + esc(t('Plan the shifts, then send one link, a QR code for the staff room and a picture for WhatsApp. Your staff need no app and no account.')) + '</p>' +
      '<form id="setup" class="card notice" novalidate><label class="lbl" for="s-name">' + esc(t('Business name')) + '</label><input class="in" id="s-name" name="name" maxlength="60" required dir="auto" autocomplete="organization" placeholder="' + esc(t('e.g. Karak Corner, West Bay')) + '">' +
      '<fieldset style="margin-top:14px"><legend>' + esc(t('Your week starts on')) + '</legend><div class="choice"><label><input type="radio" name="ws" value="sat" checked>' + esc(NB.dayName('2026-12-19', true)) + '</label><label><input type="radio" name="ws" value="sun">' + esc(NB.dayName('2026-12-20', true)) + '</label></div></fieldset>' +
      '<label class="lbl" for="s-staff">' + esc(t('Your team: one name per line')) + '</label><textarea class="in" id="s-staff" name="staff" rows="5" dir="auto" aria-describedby="s-staff-h" placeholder="' + esc(t('Ahmed\nMaria\nRavi')) + '"></textarea><p class="small mute" id="s-staff-h" style="margin:4px 0 0">' + esc(t('A first name or a nickname is enough. No phone numbers needed.')) + '</p>' +
      '<fieldset style="margin-top:14px"><legend>' + esc(t('Shifts to start with')) + '</legend><label class="chk"><input type="checkbox" name="std" checked><span>' + esc(t('Morning, Evening and Split')) + '</span></label><label class="chk"><input type="checkbox" name="ram"><span>' + esc(t('Ramadan day and night')) + '</span></label><p class="small mute" style="margin:0">' + esc(t('You can change the times and names later.')) + '</p></fieldset>' +
      '<div class="btns"><button class="btn p" type="submit">' + esc(t('Make my roster')) + '</button><button class="btn" type="button" data-act="example">' + esc(t('See an example first')) + '</button></div></form>' +
      '<div class="card notice"><h2>🔒 ' + esc(t('Private by default')) + '</h2><p class="small" style="margin:6px 0 0">' + esc(t('Everything you type stays on this phone. Only when you publish a week do the display names and shift times go to our server, so the team link works. Phone numbers and roles never leave this phone.')) + '</p></div>' +
      '<div class="card notice"><label class="lbl" for="lang">' + esc(t('Language')) + '</label>' + NB.langSelect().replace(/^<label[^>]*>[^<]*<\/label>/, '') + '</div>';
  }

  function cellBtn(sid, d, p, iso, hot) {
    const c = cellOf(cur, sid, d), has = c && !c.off, cls = 'cell' + (has ? ' has' : c && c.off ? ' off' : '') + (hot ? ' warnc' : '');
    const val = c ? (c.off ? t('Day off') : (c.l ? c.l + ' ' : '') + c.segs.map((g) => NB.seg(g[0], g[1])).join(' + ')) : t('No shift');
    const inner = c ? (c.off ? esc(t('Off')) : (c.l ? '<b>' + esc(c.l) + '</b>' : '') + c.segs.map((g) => '<span class="tm">' + esc(NB.seg(g[0], g[1])) + '</span>').join('')) : '<span aria-hidden="true">+</span>';
    return '<button type="button" class="' + cls + '" data-cell="' + sid + ':' + d + '" aria-label="' + esc(p.n + ', ' + NB.dayName(iso, true) + ' ' + NB.dayDate(iso) + ': ' + val + (hot ? ' (' + t('reminder') + ')' : '') + '. ' + t('Tap to set: {0}', brushName())) + '">' + inner + '</button>';
  }
  function brushName() { if (brush === 'off') return t('Day off'); if (brush === 'clear') return t('No shift'); if (brush === 'custom' && custom) return (custom.l ? custom.l + ' ' : '') + custom.segs.map((g) => NB.seg(g[0], g[1])).join(' + '); const x = S.tpl.find((y) => y.id === brush); return x ? x.l + ' ' + tplText(x) : t('choose a shift first'); }
  function weekView() {
    if (!S.staff.length) return '<div class="empty"><div class="e" aria-hidden="true">👥</div><h3>' + esc(t('Add your team first')) + '</h3><button type="button" class="btn p" data-go="team">' + esc(t('Add people')) + '</button></div>';
    const W = week(cur), days = NB.days(cur), rem = reminders(cur), st = pubState(cur), g = NB.grid(pubWeek(cur));
    if (!brush || (brush !== 'off' && brush !== 'clear' && brush !== 'custom' && !S.tpl.some((x) => x.id === brush))) brush = S.tpl[0] ? S.tpl[0].id : 'off';
    let h = '<div class="wbar"><button type="button" class="btn icon-btn" data-wk="-1" aria-label="' + esc(t('Previous week')) + '">' + B.icon(B.lang === 'ar' ? 'chev' : 'back') + '</button>' +
      '<h1>' + esc(NB.weekOf(cur)) + '<span class="sub">' + esc(NB.range(cur)) + (S.team.name ? ' · <bdi>' + esc(S.team.name) + '</bdi>' : '') + '</span></h1>' +
      '<button type="button" class="btn icon-btn" data-wk="1" aria-label="' + esc(t('Next week')) + '">' + B.icon(B.lang === 'ar' ? 'back' : 'chev') + '</button></div>';
    h += '<div class="tools"><span class="status ' + (st === 'ok' ? 'ok' : st === 'changed' ? 'warn' : '') + '">' + esc(st === 'ok' ? '✓ ' + t('Published') : st === 'changed' ? t('Changes not published yet') : t('Not published yet')) + '</span>' + (cur !== thisWeek() ? '<button type="button" class="btn sm" data-act="today">' + esc(t('This week')) + '</button>' : '') + '</div>';
    h += '<div class="tools"><button type="button" class="btn" data-act="copy">' + B.icon('copy') + esc(t('Copy last week')) + '</button><label class="chk btn" style="padding:0 14px"><input type="checkbox" id="ram"' + (W.ramadan ? ' checked' : '') + '><span>🌙 ' + esc(t('Ramadan week')) + '</span></label><button type="button" class="btn" data-act="clear">' + B.icon('x') + esc(t('Clear the week')) + '</button><button type="button" class="btn p" data-act="publish">' + B.icon('send') + esc(st === 'ok' ? t('Share') : t('Publish this week')) + '</button></div>';
    // the brush
    h += '<fieldset class="brush" role="radiogroup" style="margin-bottom:0"><legend class="vh">' + esc(t('Pick a shift, then tap the days')) + '</legend>' +
      S.tpl.map((x) => '<label class="chipb"><input type="radio" name="brush" value="' + x.id + '"' + (brush === x.id ? ' checked' : '') + '><b>' + esc(x.l) + '</b><small class="t-lt">' + esc(tplText(x)) + '</small></label>').join('') +
      (custom ? '<label class="chipb"><input type="radio" name="brush" value="custom"' + (brush === 'custom' ? ' checked' : '') + '><b>' + esc(custom.l || t('Other times')) + '</b><small class="t-lt">' + esc(custom.segs.map((g2) => NB.seg(g2[0], g2[1])).join(' + ')) + '</small></label>' : '') +
      '<label class="chipb"><input type="radio" name="brush" value="off"' + (brush === 'off' ? ' checked' : '') + '><b>' + esc(t('Day off')) + '</b><small>' + esc(t('Rest day')) + '</small></label>' +
      '<label class="chipb"><input type="radio" name="brush" value="clear"' + (brush === 'clear' ? ' checked' : '') + '><b>' + esc(t('Clear')) + '</b><small>' + esc(t('No shift')) + '</small></label>' +
      '<button type="button" class="chipb" data-act="custom"><b>' + esc(t('Other times…')) + '</b><small>' + esc(t('Any start and end')) + '</small></button></fieldset>' +
      '<p class="small mute" style="margin:8px 2px 0">' + esc(t('Pick a shift, then tap the days. Tap again to remove it.')) + '</p>';
    // phone: one day at a time
    const td = NB.today(S.team.tz);
    h += '<div class="dayv"><div class="days7" role="group" aria-label="' + esc(t('Day')) + '">' + days.map((d) => '<button type="button" data-day="' + d.i + '" aria-pressed="' + (di === d.i) + '"' + (d.dow === 5 ? ' class="fri"' : '') + '>' + esc(NB.dayName(d.iso)) + '<small>' + esc(NB.dayDate(d.iso)) + (d.iso === td ? ' •' : '') + '</small></button>').join('') + '</div>' +
      '<h2 style="margin:14px 2px 8px;font-size:17px">' + esc(NB.dayName(days[di].iso, true) + ' ' + NB.dayDate(days[di].iso)) + (days[di].dow === 5 ? ' · ' + esc(t('Weekend')) : '') + '</h2><div class="card" style="padding:0">' +
      S.staff.map((p, si) => '<div class="prow"><div class="who"><span class="n"><span class="dot" style="background:' + p.c + '" aria-hidden="true"></span><bdi>' + esc(p.n) + '</bdi></span><small>' + (p.role ? '<bdi>' + esc(p.role) + '</bdi> · ' : '') + esc(t('Week: {0}', NB.hrs(NB.total(g[si])))) + '</small></div>' + cellBtn(p.id, di, p, days[di].iso, rem.hot.has(si + ':' + di)) + '</div>').join('') + '</div></div>';
    // desktop: the whole week
    h += '<div class="gridw"><table class="rg"><caption class="vh">' + esc(NB.weekOf(cur)) + '</caption><thead><tr><th class="who" scope="col">' + esc(t('Team')) + '</th>' + days.map((d) => '<th scope="col"' + (d.dow === 5 ? ' class="fri"' : '') + '>' + esc(NB.dayName(d.iso)) + (d.iso === td ? ' •' : '') + '<small>' + esc(NB.dayDate(d.iso)) + '</small></th>').join('') + '<th class="tot" scope="col">' + esc(t('Hours')) + '</th></tr></thead><tbody>' +
      S.staff.map((p, si) => { const bad = rem.list.find((r) => r.si === si); return '<tr><th class="who" scope="row" style="font-weight:inherit"><span class="n"><span class="dot" style="background:' + p.c + '" aria-hidden="true"></span><bdi>' + esc(p.n) + '</bdi></span>' + (p.role ? '<span class="r"><bdi>' + esc(p.role) + '</bdi></span>' : '') + (bad ? '<span class="wk">⚠ ' + esc(t('Reminder')) + '</span>' : '') + '</th>' +
        days.map((d) => '<td' + (d.dow === 5 ? ' class="fri"' : '') + '>' + cellBtn(p.id, d.i, p, d.iso, rem.hot.has(si + ':' + d.i)) + '</td>').join('') + '<td class="tot">' + esc(NB.hShort(NB.total(g[si]))) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    // reminders
    if (rem.list.length) h += '<div class="warnbox" role="status"><b>⚠ ' + esc(t('Your reminders')) + '</b><ul>' + rem.list.map((r) => '<li><bdi>' + esc(S.staff[r.si].n) + '</bdi>: ' + esc(r.msgs.join(', ')) + '</li>').join('') + '</ul><p class="small mute" style="margin:6px 0 0">' + esc(t('These are reminders you set in Settings, not legal advice.')) + '</p></div>';
    h += '<div class="card notice"><label class="lbl" for="wnote">' + esc(t('A note for the team this week (optional)')) + '</label><input class="in" id="wnote" maxlength="140" dir="auto" value="' + esc(W.note) + '" placeholder="' + esc(t('e.g. Stock count on Thursday night')) + '"><p class="small mute" style="margin:4px 0 0">' + esc(t('Everyone with the team link sees it. No personal details, please.')) + '</p></div>';
    return h;
  }

  function teamView() {
    let h = '<h1>' + esc(t('Team')) + '</h1><div class="grid2" style="margin-top:14px"><div class="card"><div class="row between wrap"><h2>' + esc(t('People')) + ' (' + S.staff.length + ')</h2><button type="button" class="btn sm" data-act="addp">' + B.icon('plus') + esc(t('Add people')) + '</button></div>' +
      (S.staff.length ? '<div class="plist" style="margin-top:8px">' + S.staff.map((p, i) => '<div class="prow"><div class="who"><span class="n"><span class="dot" style="background:' + p.c + '" aria-hidden="true"></span><bdi>' + esc(p.n) + '</bdi></span><small>' + [p.role ? esc(p.role) : '', { en: 'English', ar: 'العربية', fr: 'Français' }[p.lang], p.wa ? '✆ WhatsApp' : '', p.off.length ? esc(t('Usually off: {0}', p.off.map((d) => NB.dayName(B.addDays('2026-12-20', d))).join(', '))) : ''].filter(Boolean).join(' · ') + '</small></div>' +
        (i ? '<button type="button" class="btn icon-btn" data-up="' + i + '" aria-label="' + esc(t('Move up') + ': ' + p.n) + '">↑</button>' : '') + '<button type="button" class="btn icon-btn" data-editp="' + p.id + '" aria-label="' + esc(t('Edit') + ': ' + p.n) + '">' + B.icon('edit') + '</button></div>').join('') + '</div>'
        : '<p class="small mute">' + esc(t('A first name or a nickname is enough. No phone numbers needed.')) + '</p>') + '</div>';
    h += '<div class="card"><div class="row between wrap"><h2>' + esc(t('Shifts')) + '</h2><button type="button" class="btn sm" data-act="addt">' + B.icon('plus') + esc(t('Add a shift')) + '</button></div>' +
      (S.tpl.length ? '<div class="plist" style="margin-top:8px">' + S.tpl.map((x) => '<div class="prow"><div class="who"><span class="n">' + (x.r ? '🌙 ' : '') + '<bdi>' + esc(x.l) + '</bdi></span><small class="t-lt">' + esc(tplText(x)) + ' · ' + esc(NB.hrs(x.segs.reduce((a, g) => a + NB.len(g[0], g[1]), 0))) + '</small></div><button type="button" class="btn icon-btn" data-editt="' + x.id + '" aria-label="' + esc(t('Edit') + ': ' + x.l) + '">' + B.icon('edit') + '</button></div>').join('') + '</div>' : '<p class="small mute">' + esc(t('No shifts yet.')) + '</p>') +
      (S.tpl.some((x) => x.r) ? '' : '<div class="rule"><b>🌙 ' + esc(t('Ramadan hours')) + '</b><p class="small">' + esc(t('Add a Ramadan day and a Ramadan night shift, then tick “Ramadan week” on the roster. Change the times to your own hours.')) + '</p><button type="button" class="btn sm" style="margin-top:10px" data-act="addram">' + esc(t('Add the Ramadan shifts')) + '</button></div>') +
      '<p class="small mute" style="margin:12px 0 0">' + esc(t('Hours are shift lengths, breaks included.')) + '</p></div></div>';
    h += '<div class="card notice"><label class="lbl" for="tname">' + esc(t('Business name')) + '</label><input class="in" id="tname" maxlength="60" dir="auto" value="' + esc(S.team.name) + '"></div>';
    return h;
  }

  function pubView() {
    const st = pubState(cur), L = S.link, url = L ? NB.teamUrl(L.id) : '', trialEnd = L && L.trialUntil ? NB.deleteOn(L.trialUntil) : '';
    let h = '<h1>' + esc(t('Share the roster')) + '</h1><p class="lead">' + esc(NB.weekOf(cur) + ' · ' + NB.range(cur)) + '</p><div class="tools"><button type="button" class="btn sm" data-wk="-1">' + B.icon(B.lang === 'ar' ? 'chev' : 'back') + esc(t('Previous week')) + '</button><button type="button" class="btn sm" data-wk="1">' + esc(t('Next week')) + B.icon(B.lang === 'ar' ? 'back' : 'chev') + '</button></div><div class="grid2" style="margin-top:14px">';
    // 1. the team link
    h += '<div class="card"><h2>🔗 ' + esc(t('Team link')) + '</h2>';
    if (!L) h += '<p class="small" style="margin:6px 0 0">' + esc(t('One link for the whole team: staff open it in any browser and choose their name. No app, no account.')) + '</p><p class="small mute" style="margin:6px 0 0">' + esc(t('Publishing sends only the display names, a colour and the shift times to our server. Roles and phone numbers stay on this phone.')) + '</p><div class="btns"><button type="button" class="btn p" data-act="publish">' + B.icon('send') + esc(t('Publish this week')) + '</button></div>';
    else {
      h += '<p class="small" style="margin:6px 0 0"><span class="status ' + (st === 'ok' ? 'ok' : st === 'changed' ? 'warn' : '') + '">' + esc(st === 'ok' ? '✓ ' + t('This week is published') : st === 'changed' ? t('Changes not published yet') : t('This week is not published yet')) + '</span></p>' +
        (st !== 'ok' ? '<div class="btns"><button type="button" class="btn p" data-act="publish">' + B.icon('send') + esc(st === 'changed' ? t('Publish the changes') : t('Publish this week')) + '</button></div>' : '') +
        '<div class="linkbox"><code>' + esc(url) + '</code><button type="button" class="btn sm" data-act="copylink">' + B.icon('copy') + esc(t('Copy')) + '</button></div>' +
        '<div class="btns"><button type="button" class="btn wa" data-act="group">' + B.icon('wa') + esc(t('Send to the team group')) + '</button><button type="button" class="btn" data-act="print">' + B.icon('print') + esc(t('Print the QR for the staff room')) + '</button></div>' +
        (B.qrSvg ? '<details style="margin-top:10px"><summary class="btn sm" style="list-style:none">' + B.icon('qr') + esc(t('Show the QR code')) + '</summary><div class="qr" role="img" aria-label="' + esc(t('Scan to see the roster')) + '">' + B.qrSvg(url) + '</div></details>' : '') +
        '<p class="small mute" style="margin:12px 0 0">' + esc(t('Anyone with this link can see the roster. It stays the same every week, so the QR on the wall keeps working.')) + '</p>' +
        (L.openDays ? '<p class="small" style="margin:6px 0 0">👀 ' + esc(t('Opened by your team on {0} days', L.openDays)) + '</p>' : '') +
        (L.canPublish === false ? '<div class="warnbox"><b>' + esc(t('The free trial has ended')) + '</b><p class="small" style="margin:4px 0 0">' + esc(t('Your team can still open what you published until it expires. Paid plans are not open yet: talk to us if you want to keep publishing.')) + '</p><a class="btn sm" style="margin-top:8px" href="/contact/?lang=' + B.lang + '">' + esc(t('Talk to us')) + '</a></div>'
          : trialEnd ? '<p class="small mute" style="margin:6px 0 0">🎁 ' + esc(t('Free trial: you can publish until {0}.', trialEnd)) + '</p>' : '');
    }
    h += '</div>';
    // 2. the picture
    h += '<div class="card"><h2>🖼️ ' + esc(t('Picture of the week')) + '</h2><p class="small mute" style="margin:6px 0 0">' + esc(t('The same picture you used to send of the whiteboard, but clear. It is made on this phone.')) + '</p>' +
      (pic && pic.wk === cur && pic.lang === B.lang ? '<img class="pic" src="' + pic.url + '" alt="' + esc(t('The roster for {0} as a picture', NB.range(cur))) + '">' : '') +
      '<div class="btns"><button type="button" class="btn p" data-act="pic">' + B.icon('img') + esc(pic && pic.wk === cur && pic.lang === B.lang ? t('Share the picture') : t('Make the picture')) + '</button></div></div>';
    // 3. one message per person
    h += '<div class="card"><h2>💬 ' + esc(t('Each person’s shifts')) + '</h2><p class="small mute" style="margin:6px 0 0">' + esc(t('WhatsApp opens with their shifts for this week, in their language. You tap send.')) + '</p><div class="plist" style="margin-top:8px">' +
      S.staff.map((p, si) => '<div class="prow"><div class="who"><span class="n"><span class="dot" style="background:' + p.c + '" aria-hidden="true"></span><bdi>' + esc(p.n) + '</bdi></span><small>' + esc(NB.hrs(NB.total(NB.grid(pubWeek(cur))[si]))) + (p.wa ? '' : ' · ' + esc(t('no number: choose the chat in WhatsApp'))) + '</small></div><button type="button" class="btn sm wa" data-msg="' + si + '">' + B.icon('wa') + esc(t('Send')) + '<span class="vh"> · ' + esc(p.n) + '</span></button></div>').join('') + '</div></div>';
    // 4. more
    h += '<div class="card"><h2>' + esc(t('More')) + '</h2><div class="btns" style="flex-direction:column;align-items:stretch"><button type="button" class="btn" data-act="csv">' + B.icon('down') + esc(t('Export the week (CSV)')) + '</button>' +
      (L && S.pubs[cur] ? '<button type="button" class="btn" data-act="unpub">' + B.icon('x') + esc(t('Take this week down')) + '</button>' : '') +
      (L ? '<button type="button" class="btn" data-act="unlink" style="color:var(--bad-t)">' + B.icon('trash') + esc(t('Turn off the team link')) + '</button>' : '') + '</div>' +
      (L ? '<p class="small mute" style="margin:10px 0 0">🗓️ ' + esc(t('Each published week is deleted automatically 8 weeks after it ends.')) + '</p>' : '') + '</div>';
    return h + '</div>';
  }

  function setView() {
    const R = S.rules, L = S.link;
    return '<h1>' + esc(t('Settings')) + '</h1><div class="grid2" style="margin-top:14px">' +
      '<div class="card"><h2>' + esc(t('Language')) + '</h2><div style="margin-top:10px">' + NB.langSelect() + '</div>' +
      '<fieldset style="margin-top:16px"><legend>' + esc(t('Your week starts on')) + '</legend><div class="choice"><label><input type="radio" name="ws" value="sat"' + (S.team.ws === 'sat' ? ' checked' : '') + '>' + esc(NB.dayName('2026-12-19', true)) + '</label><label><input type="radio" name="ws" value="sun"' + (S.team.ws === 'sun' ? ' checked' : '') + '>' + esc(NB.dayName('2026-12-20', true)) + '</label></div><p class="small mute" style="margin:6px 0 0">' + esc(t('Friday is shown as the weekend day in every grid.')) + '</p></fieldset></div>' +
      '<form class="card" id="rules" novalidate><h2>⚠ ' + esc(t('Your reminders')) + '</h2><p class="small mute" style="margin:6px 0 10px">' + esc(t('Nawbah warns you when a person goes over the limits you choose here. These are your own reminders, not legal advice: check the rules that apply to your business.')) + '</p>' +
      '<div class="two"><div><label class="lbl" for="r-day">' + esc(t('Most hours in a day')) + '</label><input class="in" id="r-day" name="maxDay" type="number" inputmode="numeric" min="0" max="24" value="' + (R.maxDay || '') + '" placeholder="' + esc(t('off')) + '"></div>' +
      '<div><label class="lbl" for="r-week">' + esc(t('Most hours in a week')) + '</label><input class="in" id="r-week" name="maxWeek" type="number" inputmode="numeric" min="0" max="120" value="' + (R.maxWeek || '') + '" placeholder="' + esc(t('off')) + '"></div></div>' +
      '<label class="lbl" for="r-rest" style="margin-top:12px">' + esc(t('Rest days each week, at least')) + '</label><select class="in" id="r-rest" name="rest">' + [0, 1, 2].map((n) => '<option value="' + n + '"' + (R.rest === n ? ' selected' : '') + '>' + (n ? n : esc(t('off'))) + '</option>').join('') + '</select>' +
      '<div class="btns"><button class="btn p" type="submit">' + esc(t('Save')) + '</button></div></form>' +
      '<div class="card"><h2>💾 ' + esc(t('Backup and another phone')) + '</h2><p class="small mute" style="margin:6px 0 0">' + esc(t('Your roster lives in this browser. Save a backup file to keep it safe or to open it on another phone.')) + '</p><p class="small" style="margin:6px 0 0"><b>' + esc(t('Backup files contain your team’s phone numbers and your manager key; keep them private.')) + '</b></p>' +
      '<div class="btns"><button type="button" class="btn" data-act="backup">' + B.icon('down') + esc(t('Save a backup file')) + '</button><label class="btn" for="restore">' + B.icon('file') + esc(t('Open a backup file')) + '</label><input type="file" id="restore" accept="application/json,.json" class="vh"></div></div>' +
      '<div class="card"><h2>🔒 ' + esc(t('Privacy')) + '</h2><p class="small" style="margin:6px 0 0">' + esc(t('Nawbah keeps your planning on this phone. When you publish a week, our server keeps only the business name, display names, a colour per person, the shift times and your note, and deletes each week 8 weeks after it ends. No phone numbers, no roles, no accounts. We never send messages for you.')) + '</p><p class="small mute" style="margin:6px 0 0">' + esc(t('Use first names or nicknames only, and tell your team that the roster is shared this way.')) + '</p>' + NB.privacyMore() + '</div>' +
      (L ? '<div class="card"><h2>🎁 ' + esc(t('Plan')) + '</h2><p class="small" style="margin:6px 0 0">' + esc(L.canPublish === false ? t('The free trial has ended') : t('Free trial: you can publish until {0}.', NB.deleteOn(L.trialUntil || Date.now()))) + '</p><p class="small mute" style="margin:6px 0 0">' + esc(t('Planning, the picture and the WhatsApp messages work on this phone without the team link.')) + '</p></div>' : '') +
      '<div class="card"><h2>' + esc(t('This phone')) + '</h2><p class="small mute" style="margin:6px 0 0">' + esc(t('Delete the team, the shifts and every week from this browser. A published team link keeps working until you turn it off or it expires.')) + '</p><div class="btns"><button type="button" class="btn" data-act="wipe" style="color:var(--bad-t)">' + B.icon('trash') + esc(t('Delete everything on this phone')) + '</button></div></div>' +
      '</div>';
  }

  /* ---------- sheets ---------- */
  const timeIn = (id, name, v, lbl) => '<div><label class="lbl" for="' + id + '">' + esc(lbl) + '</label><input class="in" type="time" id="' + id + '" name="' + name + '" value="' + esc(v || '') + '" dir="ltr"></div>';
  function personSheet(p) {
    const ed = !!p; p = p || { n: '', role: '', c: NB.COLOURS[S.staff.length % NB.COLOURS.length], lang: B.lang, wa: '', off: [] };
    const s = sheet('<h2>' + esc(ed ? t('Edit') + ': ' + p.n : t('Add a person')) + '</h2><form id="pf" novalidate>' +
      '<label class="lbl" for="p-n">' + esc(t('Display name')) + '</label><input class="in" id="p-n" name="n" maxlength="24" required dir="auto" value="' + esc(p.n) + '" aria-describedby="p-n-h"><p class="small mute" id="p-n-h" style="margin:4px 0 0">' + esc(t('A first name or a nickname. Everyone with the team link sees it.')) + '</p>' +
      '<label class="lbl" for="p-r" style="margin-top:12px">' + esc(t('Role (optional, stays on this phone)')) + '</label><input class="in" id="p-r" name="role" maxlength="30" dir="auto" value="' + esc(p.role) + '" placeholder="' + esc(t('e.g. Barista')) + '">' +
      '<fieldset style="margin-top:12px"><legend>' + esc(t('Colour')) + '</legend><div class="row wrap" style="gap:6px">' + NB.COLOURS.map((c, i) => '<label class="chk" style="padding:0 4px"><input type="radio" name="c" value="' + c + '"' + (p.c === c ? ' checked' : '') + ' aria-label="' + esc(t('Colour') + ' ' + (i + 1)) + '"><span class="dot" style="background:' + c + ';width:22px;height:22px"></span></label>').join('') + '</div></fieldset>' +
      '<label class="lbl" for="p-l">' + esc(t('Language for their messages')) + '</label><select class="in" id="p-l" name="lang">' + [['ar', 'العربية'], ['en', 'English'], ['fr', 'Français']].map(([v, l]) => '<option value="' + v + '"' + (p.lang === v ? ' selected' : '') + ' lang="' + v + '">' + l + '</option>').join('') + '</select>' +
      '<label class="lbl" style="margin-top:12px" for="p-wa">' + esc(t('WhatsApp number (optional)')) + '</label>' + B.phoneInput('wa', p.wa).replace('name="wa" ', 'name="wa" id="p-wa" aria-describedby="p-wa-h" ') + '<p class="small mute" id="p-wa-h" style="margin:4px 0 0">' + esc(t('Stays on this phone only. It opens their chat directly when you send their shifts.')) + '</p>' +
      '<fieldset style="margin-top:12px"><legend>' + esc(t('Usual day off')) + '</legend><div class="choice days7">' + [6, 0, 1, 2, 3, 4, 5].map((d) => '<label><input type="checkbox" name="off" value="' + d + '"' + (p.off.includes(d) ? ' checked' : '') + '>' + esc(NB.dayName(B.addDays('2026-12-20', d))) + '</label>').join('') + '</div><p class="small mute" style="margin:6px 0 0">' + esc(t('New weeks start with these days off.')) + '</p></fieldset>' +
      '<div class="btns">' + (ed ? '<button type="button" class="btn" data-x="del" style="color:var(--bad-t)">' + B.icon('trash') + esc(t('Remove')) + '</button>' : '') + '<button type="button" class="btn" data-x="cancel">' + esc(t('Cancel')) + '</button><button class="btn p" type="submit">' + esc(t('Save')) + '</button></div></form>', { wide: true, sticky: true });
    $('[data-x=cancel]', s).onclick = () => B.close();
    if (ed) $('[data-x=del]', s).onclick = async () => { if (await B.confirm(t('Remove {0}?', p.n), t('Their shifts are removed from every week on this phone. Published weeks change when you publish again.'), t('Remove'), true)) { S.staff = S.staff.filter((x) => x.id !== p.id); for (const w of Object.values(S.weeks)) delete w.cells[p.id]; save(); render(); B.toast(t('Removed')); } };
    const f = $('#pf', s);
    f.onsubmit = (e) => {
      e.preventDefault(); const n = f.n.value.trim().slice(0, 24); if (!n) { B.toast(t('Every person needs a display name.'), true); f.n.focus(); return; }
      const off = $$('input[name=off]:checked', f).map((x) => +x.value), wa = B.phoneFrom(f, 'wa');
      const o = { id: ed ? p.id : uid(), n, role: f.role.value.trim().slice(0, 30), c: (f.c.value || p.c), lang: f.lang.value, wa: wa.length >= 8 ? wa : '', off };
      if (ed) S.staff = S.staff.map((x) => (x.id === p.id ? o : x)); else { if (S.staff.length >= NB.MAX_STAFF) { B.toast(t('Add at least one person (up to 25).'), true); return; } S.staff.push(o); }
      // usual days off fill the empty days of the week on screen
      const w = week(cur); w.cells[o.id] = w.cells[o.id] || {}; NB.days(cur).forEach((d) => { if (off.includes(d.dow) && !w.cells[o.id][d.i]) w.cells[o.id][d.i] = { off: 1 }; });
      save(); B.close(); render(); B.toast(t('Saved'));
    };
  }
  function addPeopleSheet() {
    const s = sheet('<h2>' + esc(t('Add people')) + '</h2><form id="apf" novalidate><label class="lbl" for="ap">' + esc(t('Your team: one name per line')) + '</label><textarea class="in" id="ap" rows="6" dir="auto" aria-describedby="ap-h"></textarea><p class="small mute" id="ap-h" style="margin:4px 0 0">' + esc(t('A first name or a nickname is enough. No phone numbers needed.')) + '</p><div class="btns"><button type="button" class="btn" data-x="one">' + esc(t('Add one with details')) + '</button><button type="button" class="btn" data-x="cancel">' + esc(t('Cancel')) + '</button><button class="btn p" type="submit">' + esc(t('Add')) + '</button></div></form>', { wide: true, sticky: true });
    $('[data-x=cancel]', s).onclick = () => B.close(); $('[data-x=one]', s).onclick = () => { B.close(); personSheet(); };
    $('#apf', s).onsubmit = (e) => { e.preventDefault(); const names = $('#ap', s).value.split('\n').map((x) => x.trim().slice(0, 24)).filter(Boolean); if (!names.length) { $('#ap', s).focus(); return; }
      for (const n of names) { if (S.staff.length >= NB.MAX_STAFF) { B.toast(t('Add at least one person (up to 25).'), true); break; } S.staff.push({ id: uid(), n, role: '', c: NB.COLOURS[S.staff.length % NB.COLOURS.length], lang: B.lang, wa: '', off: [] }); }
      save(); B.close(); render(); B.toast(t('Saved')); };
  }
  function shiftSheet(x) {
    const ed = !!x; x = x || { l: '', segs: [['09:00', '17:00']], r: 0 };
    const s = sheet('<h2>' + esc(ed ? t('Edit') + ': ' + x.l : t('Add a shift')) + '</h2><form id="sf" novalidate><label class="lbl" for="t-l">' + esc(t('Name')) + '</label><input class="in" id="t-l" name="l" maxlength="16" required dir="auto" value="' + esc(x.l) + '" placeholder="' + esc(t('e.g. Morning')) + '">' +
      '<div class="two" style="margin-top:12px">' + timeIn('t-s', 's', x.segs[0][0], t('Starts')) + timeIn('t-e', 'e', x.segs[0][1], t('Ends')) + '</div>' +
      '<fieldset style="margin-top:12px"><legend>' + esc(t('Second part, for a split shift (optional)')) + '</legend><div class="two">' + timeIn('t-s2', 's2', x.segs[1] ? x.segs[1][0] : '', t('Starts')) + timeIn('t-e2', 'e2', x.segs[1] ? x.segs[1][1] : '', t('Ends')) + '</div></fieldset>' +
      '<p class="small mute" style="margin:0">' + esc(t('An end time before the start time means the next morning.')) + '</p>' +
      '<label class="chk" style="margin-top:8px"><input type="checkbox" name="r"' + (x.r ? ' checked' : '') + '><span>🌙 ' + esc(t('Ramadan shift')) + '</span></label>' +
      '<p class="small mute" style="margin:0">' + esc(t('Changing a shift does not change days you already filled.')) + '</p>' +
      '<div class="btns">' + (ed ? '<button type="button" class="btn" data-x="del" style="color:var(--bad-t)">' + B.icon('trash') + esc(t('Delete')) + '</button>' : '') + '<button type="button" class="btn" data-x="cancel">' + esc(t('Cancel')) + '</button><button class="btn p" type="submit">' + esc(t('Save')) + '</button></div></form>', { wide: true, sticky: true });
    $('[data-x=cancel]', s).onclick = () => B.close();
    if (ed) $('[data-x=del]', s).onclick = () => { S.tpl = S.tpl.filter((y) => y.id !== x.id); save(); B.close(); render(); B.toast(t('Deleted')); };
    const f = $('#sf', s);
    f.onsubmit = (e) => { e.preventDefault(); const l = f.l.value.trim().slice(0, 16); if (!l) { B.toast(t('Please give the shift a name.'), true); f.l.focus(); return; }
      const segs = [[f.s.value, f.e.value]]; if (f.s2.value || f.e2.value) segs.push([f.s2.value, f.e2.value]);
      if (!segs.every(segOk)) { B.toast(t('One of the shifts is not valid. Check the times.'), true); return; }
      const o = { id: ed ? x.id : uid(), l, segs, r: f.r.checked ? 1 : 0 };
      if (ed) S.tpl = S.tpl.map((y) => (y.id === x.id ? o : y)); else { if (S.tpl.length >= 12) { B.toast(t('Up to 12 shifts.'), true); return; } S.tpl.push(o); }
      save(); B.close(); render(); B.toast(t('Saved')); };
  }
  function customSheet() {
    const c = custom || { l: '', segs: [['08:00', '12:00']] };
    const s = sheet('<h2>' + esc(t('Other times')) + '</h2><form id="cf" novalidate><div class="two">' + timeIn('c-s', 's', c.segs[0][0], t('Starts')) + timeIn('c-e', 'e', c.segs[0][1], t('Ends')) + '</div>' +
      '<fieldset style="margin-top:12px"><legend>' + esc(t('Second part, for a split shift (optional)')) + '</legend><div class="two">' + timeIn('c-s2', 's2', c.segs[1] ? c.segs[1][0] : '', t('Starts')) + timeIn('c-e2', 'e2', c.segs[1] ? c.segs[1][1] : '', t('Ends')) + '</div></fieldset>' +
      '<label class="lbl" for="c-l">' + esc(t('Label (optional)')) + '</label><input class="in" id="c-l" name="l" maxlength="16" dir="auto" value="' + esc(c.l) + '">' +
      '<div class="btns"><button type="button" class="btn" data-x="cancel">' + esc(t('Cancel')) + '</button><button class="btn p" type="submit">' + esc(t('Use these times')) + '</button></div></form>', { wide: true, sticky: true });
    $('[data-x=cancel]', s).onclick = () => B.close();
    const f = $('#cf', s);
    f.onsubmit = (e) => { e.preventDefault(); const segs = [[f.s.value, f.e.value]]; if (f.s2.value || f.e2.value) segs.push([f.s2.value, f.e2.value]); if (!segs.every(segOk)) { B.toast(t('One of the shifts is not valid. Check the times.'), true); return; }
      custom = { t: 'custom', l: f.l.value.trim().slice(0, 16), segs }; brush = 'custom'; B.close(); render(); B.toast(t('Now tap the days for these times.')); };
  }

  /* ---------- publishing ---------- */
  function syncFrom(d) { // what the server says is published
    if (!S.link) return; S.link.trialUntil = d.trialUntil || S.link.trialUntil; S.link.canPublish = d.canPublish !== false; S.link.openDays = d.openDays || 0;
    const live = new Set((d.weeks || []).map((w) => w.start)); for (const k of Object.keys(S.pubs)) if (!live.has(k)) delete S.pubs[k];
  }
  function publish() {
    if (!S.team.name.trim()) { B.toast(t('Please add the business name.'), true); go('team'); setTimeout(() => { const n = $('#tname'); if (n) n.focus(); }, 50); return; }
    if (!S.staff.length) { B.toast(t('Add at least one person (up to 25).'), true); return; }
    const wk = cur, body = { name: S.team.name, ws: S.team.ws, tz: S.team.tz, lang: B.lang, week: pubWeek(wk) }, s0 = sig(wk);
    act(async () => {
      let d, fresh = false;
      if (S.link) { try { d = await NB.api('PUT', 'r/' + S.link.id + '/w/' + wk, body, S.link.key); } catch (e) { if (e.status !== 404 && e.status !== 410) throw e; S.link = null; S.pubs = {}; } }
      if (!S.link) { const had = Object.keys(S.pubs).length || null; d = await NB.api('POST', 'r', body); S.link = { id: d.id, key: d.key, trialUntil: d.trialUntil, canPublish: true, openDays: 0 }; fresh = true; void had; }
      syncFrom(d); S.pubs[wk] = s0; save();
      if (view !== 'pub') view = 'pub'; render(); $('#main').focus();
      B.toast(fresh ? t('Published. Now share the team link.') : t('Published'));
    });
  }
  async function refreshLink() {
    if (!S.link || busy) return;
    try { const d = await NB.api('GET', 'r/' + S.link.id, undefined, S.link.key); if (!d.manager) return; syncFrom(d); save(); if (view === 'pub' && !$('#sheet')) { const a = document.activeElement, aid = a && a.id; render(); if (aid && $('#' + aid)) $('#' + aid).focus(); } }
    catch (e) { if (e.status === 404 || e.status === 410) { S.link = null; S.pubs = {}; save(); if (view === 'pub') render(); B.toast(t('Your team link has expired or was turned off. Publish again to make a new one.'), true); } }
  }
  function printQr() {
    const url = NB.teamUrl(S.link.id); $$('#printqr').forEach((x) => x.remove());
    const d = document.createElement('div'); d.id = 'printqr';
    d.innerHTML = '<h1 dir="auto">' + esc(S.team.name) + '</h1><p>' + esc(t('Scan to see the roster')) + '</p><div class="qr">' + B.qrSvg(url, { ec: 'Q' }) + '</div><p>' + esc(t('Choose your name to see your own shifts.')) + '</p><code>' + esc(url) + '</code>';
    document.body.appendChild(d); setTimeout(() => { window.print(); setTimeout(() => d.remove(), 1000); }, 50);
  }
  function csv() {
    const pw = pubWeek(cur), g = NB.grid(pw), days = NB.days(cur);
    const rows = [[t('Name'), t('Role')].concat(days.map((d) => NB.dayFull(d.iso)), [t('Hours')])].concat(S.staff.map((p, si) => [p.n, p.role].concat(g[si].map((c) => NB.cellText(c)), [NB.hrsNum(NB.total(g[si]))])));
    NB.giveFile('﻿' + rows.map((r) => r.map(B.csvCell).join(',')).join('\r\n') + '\r\n', NB.slug(S.team.name) + '-' + cur + '.csv', 'text/csv');
  }
  function example() {
    S = blank(); S.team.name = t('Karak Corner (example)');
    const L = (s) => t(s);
    S.tpl = NB.SETS.std.map((x) => ({ id: uid(), l: L(x.l), segs: x.segs.map((g) => g.slice()), r: 0 }));
    const ppl = [['Ahmed', 'Barista', 'ar', [5]], ['Maria', 'Cashier', 'en', [0]], ['Ravi', 'Kitchen', 'en', [2]], ['Joy', 'Barista', 'en', [3]], ['Fatima', 'Supervisor', 'ar', [4]]];
    S.staff = ppl.map(([n, r, l, off], i) => ({ id: uid(), n, role: t(r), c: NB.COLOURS[i], lang: l, wa: '', off }));
    const [m, e, sp] = S.tpl; const plan = [[m, m, e, m, sp, 0, m], [e, e, m, e, e, m, 0], [m, sp, 0, m, m, e, e], [e, m, e, 0, e, m, sp], [sp, e, m, sp, 0, e, m]];
    const wk = thisWeek(); S.weeks[wk] = { cells: {}, ramadan: false, note: t('Stock count on Thursday night') };
    S.staff.forEach((p, si) => { const r = {}; NB.days(wk).forEach((d) => { if (p.off.includes(d.dow)) r[d.i] = { off: 1 }; else { const x = plan[si][d.i] || m; r[d.i] = tplCell(x); } }); S.weeks[wk].cells[p.id] = r; });
    cur = wk; save(); go('week'); B.toast(t('This is an example. Change anything, or delete it in Settings.'));
  }

  /* ---------- events ---------- */
  document.addEventListener('click', async (e) => {
    const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go);
    const w = e.target.closest('[data-wk]'); if (w) { cur = B.addDays(cur, 7 * +w.dataset.wk); render(); const b = $('[data-wk="' + w.dataset.wk + '"]'); if (b) b.focus(); say(NB.weekOf(cur)); return; }
    const dy = e.target.closest('[data-day]'); if (dy) { di = +dy.dataset.day; render(); $('[data-day="' + di + '"]').focus(); return; }
    const c = e.target.closest('[data-cell]'); if (c) {
      const [sid, d] = c.dataset.cell.split(':'), dd = +d, old = cellOf(cur, sid, dd);
      let nc = null;
      if (brush === 'off') nc = old && old.off ? null : { off: 1 };
      else if (brush === 'clear') nc = null;
      else if (brush === 'custom' && custom) nc = old && !old.off && old.t === 'custom' && JSON.stringify(old.segs) === JSON.stringify(custom.segs) ? null : { t: 'custom', l: custom.l, segs: custom.segs.map((x) => x.slice()) };
      else { const x = S.tpl.find((y) => y.id === brush); if (!x) { B.toast(t('Pick a shift, then tap the days')); return; } nc = old && !old.off && old.t === x.id && JSON.stringify(old.segs) === JSON.stringify(x.segs) ? null : tplCell(x); }
      setCell(cur, sid, dd, nc); save();
      const inGrid = !!c.closest('.gridw'); render(); const back1 = $((inGrid ? '.gridw ' : '.dayv ') + '[data-cell="' + sid + ':' + dd + '"]'); if (back1) back1.focus();
      const p = S.staff.find((y) => y.id === sid); say(p.n + ', ' + NB.dayName(NB.days(cur)[dd].iso, true) + ': ' + (nc ? (nc.off ? t('Day off') : (nc.l ? nc.l + ' ' : '') + nc.segs.map((x) => NB.seg(x[0], x[1])).join(' + ')) : t('No shift')));
      return;
    }
    const up = e.target.closest('[data-up]'); if (up) { const i = +up.dataset.up; [S.staff[i - 1], S.staff[i]] = [S.staff[i], S.staff[i - 1]]; save(); render(); const b = $('[data-up="' + (i - 1) + '"]') || $('[data-editp="' + S.staff[i - 1].id + '"]'); if (b) b.focus(); return; }
    const ep = e.target.closest('[data-editp]'); if (ep) return personSheet(S.staff.find((x) => x.id === ep.dataset.editp));
    const et = e.target.closest('[data-editt]'); if (et) return shiftSheet(S.tpl.find((x) => x.id === et.dataset.editt));
    const ms = e.target.closest('[data-msg]'); if (ms) { const si = +ms.dataset.msg, p = S.staff[si]; window.open(B.wa(p.wa, NB.personText(S.team.name, pubWeek(cur), si, S.link && S.pubs[cur] ? NB.teamUrl(S.link.id) : '', p.lang)), '_blank', 'noopener'); return; }
    const a = e.target.closest('[data-act]'); if (!a) return;
    const x = a.dataset.act;
    if (x === 'example') example();
    else if (x === 'today') { cur = thisWeek(); render(); }
    else if (x === 'copy') {
      const prev = S.weeks[B.addDays(cur, -7)]; if (!prev || !Object.values(prev.cells).some((r) => Object.keys(r).length)) { B.toast(t('Last week is empty on this phone.'), true); return; }
      const has = S.weeks[cur] && Object.values(S.weeks[cur].cells).some((r) => Object.keys(r).length);
      if (has && !(await B.confirm(t('Copy last week?'), t('This replaces the shifts already on this week.'), t('Copy')))) return;
      S.weeks[cur] = { cells: JSON.parse(JSON.stringify(prev.cells)), ramadan: !!prev.ramadan, note: '' }; save(); render(); B.toast(t('Last week copied'));
    }
    else if (x === 'clear') { if (await B.confirm(t('Clear this week?'), t('Every shift and day off on this week is removed from this phone.'), t('Clear'), true)) { S.weeks[cur] = { cells: {}, ramadan: false, note: '' }; save(); render(); } }
    else if (x === 'publish') publish();
    else if (x === 'custom') customSheet();
    else if (x === 'addp') addPeopleSheet();
    else if (x === 'addt') shiftSheet();
    else if (x === 'addram') { NB.SETS.ramadan.forEach((y) => { if (S.tpl.length < 12) S.tpl.push({ id: uid(), l: t(y.l), segs: y.segs.map((g2) => g2.slice()), r: 1 }); }); save(); render(); B.toast(t('Saved')); }
    else if (x === 'copylink') B.copy(NB.teamUrl(S.link.id));
    else if (x === 'group') window.open(B.wa('', NB.groupText(S.team.name, pubWeek(cur), NB.teamUrl(S.link.id))), '_blank', 'noopener');
    else if (x === 'print') printQr();
    else if (x === 'pic') {
      if (pic && pic.wk === cur && pic.lang === B.lang) { pic.cv.toBlob((b) => { if (b) NB.giveFile(b, NB.slug(S.team.name) + '-' + cur + '.png', 'image/png'); }, 'image/png'); return; }
      const team = S.team.name, wk = pubWeek(cur), at = cur, lang = B.lang;
      (B.fontsReady ? B.fontsReady() : Promise.resolve()).then(() => { const cv = NB.picture(team, wk); pic = { wk: at, lang, cv, url: cv.toDataURL('image/png') }; render(); const b = $('[data-act=pic]'); if (b) b.focus(); });
    }
    else if (x === 'csv') csv();
    else if (x === 'unpub') { if (await B.confirm(t('Take this week down?'), t('Your team will no longer see this week on the team link.'), t('Take it down'), true)) act(async () => { const d = await NB.api('DELETE', 'r/' + S.link.id + '/w/' + cur, undefined, S.link.key); delete S.pubs[cur]; if (d.deleted) { S.link = null; S.pubs = {}; } else syncFrom(d); save(); render(); B.toast(t('Taken down')); }); }
    else if (x === 'unlink') { if (await B.confirm(t('Turn off the team link?'), t('Every published week is deleted now and the link and QR code stop working. Your planning stays on this phone.'), t('Turn off'), true)) act(async () => { try { await NB.api('DELETE', 'r/' + S.link.id, undefined, S.link.key); } catch (e2) { if (e2.status !== 404 && e2.status !== 410) throw e2; } S.link = null; S.pubs = {}; save(); render(); B.toast(t('The team link is off')); }); }
    else if (x === 'backup') NB.giveFile(JSON.stringify(Object.assign({ app: 'nawbah', saved: new Date().toISOString() }, S), null, 1), 'nawbah-backup-' + NB.today(S.team.tz) + '.json', 'application/json');
    else if (x === 'wipe') { if (await B.confirm(t('Delete everything on this phone?'), t('Delete the team, the shifts and every week from this browser. A published team link keeps working until you turn it off or it expires.'), t('Delete'), true)) { B.del(SK); S = blank(); view = 'setup'; render(); B.toast(t('Deleted')); } }
  });
  document.addEventListener('change', async (e) => {
    const el = e.target;
    if (el.id === 'lang') B.setLang(el.value);
    else if (el.name === 'brush') { brush = el.value; render(); const r = $('input[name=brush][value="' + brush + '"]'); if (r) r.focus(); }
    else if (el.id === 'ram') { week(cur).ramadan = el.checked; save(); render(); $('#ram').focus(); }
    else if (el.id === 'wnote') { week(cur).note = el.value.trim().slice(0, 140); save(); render(); }
    else if (el.id === 'tname') { S.team.name = el.value.trim().slice(0, 60); save(); B.toast(t('Saved')); }
    else if (el.name === 'ws' && view === 'set') { // move every planned day to the right place in the new weeks
      const ws = el.value === 'sun' ? 'sun' : 'sat'; if (ws === S.team.ws) return; const old = S.weeks; S.weeks = {};
      for (const [k, w] of Object.entries(old)) { const nk0 = NB.weekStart(k, ws); if (!S.weeks[nk0]) S.weeks[nk0] = { cells: {}, ramadan: w.ramadan, note: w.note }; for (const [sid, row] of Object.entries(w.cells)) for (const [d, c] of Object.entries(row)) { const iso = B.addDays(k, +d), nk = NB.weekStart(iso, ws); S.weeks[nk] = S.weeks[nk] || { cells: {}, ramadan: w.ramadan, note: '' }; S.weeks[nk].cells[sid] = S.weeks[nk].cells[sid] || {}; S.weeks[nk].cells[sid][NB.days(nk).findIndex((x) => x.iso === iso)] = c; } }
      S.team.ws = ws; S.pubs = {}; cur = thisWeek(); save(); render(); const r = $('input[name=ws][value="' + ws + '"]'); if (r) r.focus(); B.toast(t('Saved. Publish again so the team link uses the new week.'));
    }
    else if (el.id === 'restore' && el.files && el.files[0]) {
      const f = el.files[0]; if (f.size > 2e6) { B.toast(t('That file is not a Nawbah backup.'), true); return; }
      let j = null; try { j = JSON.parse(await f.text()); } catch (e2) { /* not JSON */ }
      if (!j || j.app !== 'nawbah') { B.toast(t('That file is not a Nawbah backup.'), true); el.value = ''; return; }
      if (S.staff.length && !(await B.confirm(t('Replace what is on this phone?'), t('The backup replaces the team, the shifts and the weeks on this phone.'), t('Replace'), true))) { el.value = ''; return; }
      S = clean(j); save(); cur = thisWeek(); view = S.staff.length ? 'week' : 'setup'; render(); B.toast(t('Backup opened')); refreshLink();
    }
  });
  document.addEventListener('submit', (e) => {
    const f = e.target;
    if (f.id === 'setup') {
      e.preventDefault(); const name = f.name.value.trim().slice(0, 60); if (!name) { B.toast(t('Please add the business name.'), true); f.name.focus(); return; }
      const names = f.staff.value.split('\n').map((x) => x.trim().slice(0, 24)).filter(Boolean).slice(0, NB.MAX_STAFF); if (!names.length) { B.toast(t('Add at least one person (up to 25).'), true); f.staff.focus(); return; }
      S = blank(); S.team = { name, ws: f.ws.value === 'sun' ? 'sun' : 'sat', tz: B.tz() };
      S.staff = names.map((n, i) => ({ id: uid(), n, role: '', c: NB.COLOURS[i % NB.COLOURS.length], lang: B.lang, wa: '', off: [] }));
      if (f.std.checked) NB.SETS.std.forEach((x) => S.tpl.push({ id: uid(), l: t(x.l), segs: x.segs.map((g) => g.slice()), r: 0 }));
      if (f.ram.checked) NB.SETS.ramadan.forEach((x) => S.tpl.push({ id: uid(), l: t(x.l), segs: x.segs.map((g) => g.slice()), r: 1 }));
      cur = thisWeek(); save(); go('week'); B.toast(t('Your roster is ready. Pick a shift, then tap the days.'));
    } else if (f.id === 'rules') {
      e.preventDefault(); S.rules = { maxDay: Math.max(0, Math.min(24, Math.round(+f.maxDay.value || 0))), maxWeek: Math.max(0, Math.min(120, Math.round(+f.maxWeek.value || 0))), rest: [0, 1, 2].includes(+f.rest.value) ? +f.rest.value : 1 }; save(); render(); B.toast(t('Saved'));
    }
  });
  B.onLang = () => { pic = null; render(); const l = $('#lang'); if (l) l.focus(); };
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refreshLink(); });
  addEventListener('storage', (e) => { if (e.key === SK) { S = clean(B.get(SK, null)); if (!$('#sheet')) render(); } }); // another tab changed the roster

  render(); refreshLink();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
