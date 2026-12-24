/* Wirdna organiser app: share out a group khatma (30 juz or 60 hizb) among family or friends, send each person their part on
   WhatsApp (the organiser taps send), tick parts off, start a new round; plus a personal reading plan with daily reminders.
   Everything lives in this browser (localStorage 'wirdna.v1'). There is no server: the read-only board for members is packed
   into the link's #fragment (first names and ticks only, never a phone number). Quran text is read on quran.com. */
(function () {
  'use strict';
  const t = B.t, esc = B.esc, $ = B.$;
  const SK = 'wirdna.v1', HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

  /* ---------- data on this phone ---------- */
  const blank = () => ({ v: 1, circles: [], plan: null, day1: '', cur: '' });
  const cleanPlan = (p) => (!p || typeof p !== 'object' || !WD.validIso(p.target) ? null : { id: WD.strc(p.id, 12).replace(/[^A-Za-z0-9]/g, '') || B.uid().replace(/[^a-z0-9]/g, ''), target: p.target, start: WD.validIso(p.start) ? p.start : '', pagesDone: Math.max(0, Math.min(WD.PAGES, Math.round(+p.pagesDone || 0))), time: HHMM.test(p.time || '') ? p.time : '21:00', icsSig: WD.strc(p.icsSig, 80), last: WD.validIso(p.last) ? p.last : '' });
  function clean(s) { // also used for a backup file: never trust it
    const o = blank(); if (!s || typeof s !== 'object') return o;
    o.circles = (Array.isArray(s.circles) ? s.circles : []).slice(0, 20).map(WD.cleanCircle).filter(Boolean);
    const ids = new Set(); o.circles = o.circles.filter((c) => (ids.has(c.id) ? false : ids.add(c.id)));
    o.plan = cleanPlan(s.plan); o.day1 = WD.validIso(s.day1) ? s.day1 : ''; o.cur = o.circles.some((c) => c.id === s.cur) ? s.cur : '';
    return o;
  }
  let S = clean(B.get(SK, null)), saveOk = true;
  function save() { saveOk = B.set(SK, S); if (!saveOk) B.toast(t('This browser could not save. Leave private browsing or free some space, or your changes will be lost when you close it.'), true); }

  /* ---------- state ---------- */
  let view = S.cur ? 'board' : 'home', ki = 0, step = 1, draft = null, pic = null, linkCache = { sig: '', url: '' };
  const cur = () => S.circles.find((c) => c.id === S.cur) || null;
  const NAV = [['home', 'users', 'Circles'], ['plan', 'cal', 'My plan'], ['about', 'gear', 'About and data']];
  const go = (v) => { view = v; B.close(); render(); $('#main').focus({ preventScroll: true }); scrollTo(0, 0); };
  let back = null; const close0 = B.close;
  B.close = () => { const had = !!$('#sheet'); close0(); if (had && back && document.contains(back)) { const b = back; back = null; b.focus(); } };
  function sheet(html, opt) { const from = document.activeElement; const s = B.sheet(html, opt); back = from; const h = $('h2', s); if (h) { if (!h.id) h.id = 'shT'; s.setAttribute('aria-labelledby', h.id); h.setAttribute('tabindex', '-1'); setTimeout(() => h.focus(), 30); } return s; }
  const say = (msg) => { const l = $('#live'); if (l) { l.textContent = ''; setTimeout(() => { l.textContent = msg; }, 30); } };
  const bdi = (s) => '<bdi>' + esc(s) + '</bdi>';
  const waBtn = (phone, text, label, cls) => '<a class="btn ' + (cls || '') + '" href="' + esc(B.wa(phone || '', text)) + '" target="_blank" rel="noopener noreferrer">' + B.icon('wa') + esc(label) + '</a>';
  async function boardLink(c) { if (!c.snap) return ''; const sig = JSON.stringify(WD.snapshot(c)).replace(/"at":"[^"]*",?/, '') + c.lang; if (linkCache.sig === sig) return linkCache.url; const url = await WD.boardUrl(c); linkCache = { sig, url }; return url; }

  /* ---------- render ---------- */
  function render() {
    B.applyLang(); const c = cur();
    document.title = (view === 'board' && c ? c.title + ' · ' : '') + t('Wirdna');
    $('#bname').textContent = t('Wirdna'); $('#bsub').textContent = t('Group khatma, shared out in a minute'); $('#skip').textContent = t('Skip to content');
    $('#nav').setAttribute('aria-label', t('Wirdna'));
    const on = view === 'board' || view === 'new' ? 'home' : view;
    $('#nav').innerHTML = NAV.map(([k, ic, l]) => '<button type="button" data-go="' + k + '"' + (on === k ? ' class="on" aria-current="page"' : '') + '>' + B.icon(ic) + '<span>' + esc(t(l)) + '</span></button>').join('');
    const body = view === 'new' ? newView() : view === 'board' && c ? boardView(c) : view === 'plan' ? planView() : view === 'about' ? aboutView() : homeView();
    $('#main').innerHTML = '<div class="wrapw">' + (saveOk ? '' : '<div class="warnbox" role="alert">' + esc(t('This browser is not saving. Leave private browsing, or export a backup before you close it.')) + '</div>') + body +
      '<p class="foot"><a href="/solutions/faith/wirdna/?lang=' + B.lang + '">' + esc(t('About Wirdna')) + '</a> · ' + esc(t('A product of Auress Labs')) + '</p></div>';
  }

  function ramadanCard() {
    const r = WD.ramadan(WD.today(), S.day1); if (r.state === 'after') return '';
    const when = WD.dateLong(r.start);
    const h = r.state === 'before' ? (r.own ? t('Ramadan starts on {0}, by the date you set.', when) : t('Ramadan {0} is expected to start on {1}.', WD.RAMADAN.year, when)) : t('Ramadan, day {0}', r.day);
    const sub = r.state === 'before' ? (r.days === 1 ? t('Tomorrow.') : t('In {0} days.', r.days)) + ' ' : '';
    return '<div class="card notice ram"><p class="rk">🌙 ' + esc(t('Ramadan')) + '</p><h2>' + esc(h) + '</h2><p class="small" style="margin:6px 0 0">' + esc(sub) + esc(r.own ? t('You set day 1 yourself.') : t('Expected: the start is confirmed by the moon sighting in your country.')) + '</p><button type="button" class="btn sm" data-act="day1" style="margin-top:10px">' + esc(t('Set day 1 myself')) + '</button></div>';
  }
  function circleRow(c) {
    const tot = c.khatmas.reduce((a, k) => a + k.parts.length, 0), dn = c.khatmas.reduce((a, k) => a + WD.progress(k).done, 0);
    const sub = [WD.purposeName(c.purpose), c.khatmas.length > 1 ? t('{0} khatmas', c.khatmas.length) : '', t('{0} of {1} read', dn, tot), c.target ? t('by {0}', WD.dateShort(c.target)) : ''].filter(Boolean).join(' · ');
    return '<button type="button" class="li" data-open="' + esc(c.id) + '"><span class="ic" aria-hidden="true">' + WD.ring(dn, tot) + '</span><span class="grow"><span class="t">' + bdi(c.title) + '</span><span class="s">' + esc(sub) + '</span></span>' + B.icon('chev') + '</button>';
  }
  function homeView() {
    let h = '';
    if (!S.circles.length) h += '<h1>' + esc(t('Share out a khatma in one minute')) + '</h1><p class="lead">' + esc(t('Give each person their juz on WhatsApp, tick parts off as they are read, and start the next round. Nobody has to install anything.')) + '</p>';
    else h += '<h1>' + esc(t('Your circles')) + '</h1>';
    h += ramadanCard();
    if (S.circles.length) h += '<div class="card list notice" style="padding:0">' + S.circles.map(circleRow).join('') + '</div>';
    h += '<div class="btns notice"><button type="button" class="btn p" data-act="new">' + B.icon('plus') + esc(t('New circle')) + '</button>' + (S.circles.length ? '' : '<button type="button" class="btn" data-act="example">' + esc(t('See an example first')) + '</button>') + '</div>';
    const pl = S.plan, p = pl && WD.plan(pl, WD.today());
    h += '<div class="card notice"><h2>' + esc(t('My reading plan')) + '</h2><p class="small" style="margin:6px 0 0">' + esc(p ? (p.finished ? t('You have reached page 604.') : t('{0} pages a day to finish by {1}.', p.per, WD.dateShort(pl.target))) : t('Pages a day to finish the mushaf by a date you choose, with a daily reminder in your calendar.')) + '</p><button type="button" class="btn" data-go="plan" style="margin-top:10px">' + esc(p ? t('Open my plan') : t('Make a plan')) + '</button></div>';
    if (!S.circles.length) h += '<div class="card notice"><h2>🔒 ' + esc(t('Private by default')) + '</h2><p class="small" style="margin:6px 0 0">' + esc(t('Everything you type stays on this phone. The board link carries only the circle’s name, your line and first names. Phone numbers never leave this phone.')) + '</p></div>';
    return h;
  }

  /* ---------- a new circle in three steps ---------- */
  const ramDay = (n) => B.addDays(S.day1 || WD.RAMADAN.start, n);
  function newDraft() { return { title: '', purpose: 'ramadan', dedication: '', split: 'juz', target: ramDay(28), khatmas: 1, names: '', auto: true }; }
  function stepper() { return '<ol class="steps" aria-label="' + esc(t('Steps')) + '">' + [1, 2, 3].map((n) => '<li' + (n === step ? ' aria-current="step" class="on"' : n < step ? ' class="done"' : '') + '><span>' + n + '</span>' + esc(t(['Name', 'Parts', 'People'][n - 1])) + '</li>').join('') + '</ol>'; }
  function newView() {
    const d = draft; let h = '<h1>' + esc(t('New circle')) + '</h1>' + stepper();
    if (step === 1) h += '<form id="f1" class="card notice" novalidate><label class="lbl" for="n-title">' + esc(t('Name of the circle')) + '</label><input class="in" id="n-title" name="title" maxlength="60" required dir="auto" value="' + esc(d.title) + '" placeholder="' + esc(t('e.g. Family khatma, Ramadan 1448')) + '">' +
      '<fieldset style="margin-top:14px"><legend>' + esc(t('What is it for?')) + '</legend><div class="choice">' + WD.PURPOSES.map((u) => '<label><input type="radio" name="purpose" value="' + u + '"' + (d.purpose === u ? ' checked' : '') + '>' + esc(WD.purposeName(u)) + '</label>').join('') + '</div></fieldset>' +
      '<label class="lbl" for="n-ded">' + esc(t('A line in your own words (optional)')) + '</label><input class="in" id="n-ded" name="dedication" maxlength="120" dir="auto" value="' + esc(d.dedication) + '" aria-describedby="n-ded-h"><p class="small mute" id="n-ded-h" style="margin:4px 0 0">' + esc(t('Shown under the name, as you write it. Wirdna adds no wording of its own.')) + '</p>' +
      '<div class="btns"><button class="btn p" type="submit">' + esc(t('Next')) + '</button><button class="btn" type="button" data-go="home">' + esc(t('Cancel')) + '</button></div></form>';
    if (step === 2) h += '<form id="f2" class="card notice" novalidate><fieldset><legend>' + esc(t('Share out by')) + '</legend><div class="choice"><label><input type="radio" name="split" value="juz"' + (d.split === 'juz' ? ' checked' : '') + '>' + esc(t('30 juz')) + '</label><label><input type="radio" name="split" value="hizb"' + (d.split === 'hizb' ? ' checked' : '') + '>' + esc(t('60 hizb')) + '</label></div><p class="small mute" style="margin:6px 0 0">' + esc(t('60 hizb gives each person half a juz: good for bigger groups.')) + '</p></fieldset>' +
      '<div class="two"><div><label class="lbl" for="n-target">' + esc(t('Finish by')) + '</label><input class="in" type="date" id="n-target" name="target" value="' + esc(d.target) + '" min="' + WD.today() + '"></div><div><label class="lbl" for="n-k">' + esc(t('How many khatmas')) + '</label><select class="in" id="n-k" name="khatmas">' + [1, 2, 3, 4, 5].map((n) => '<option' + (n === d.khatmas ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></div></div>' +
      (d.purpose === 'ramadan' ? '<p class="small mute" style="margin:6px 0 0">' + esc(t('The date is a suggestion from the expected start of Ramadan. Change it to suit your group.')) + '</p>' : '') +
      '<div class="btns"><button class="btn p" type="submit">' + esc(t('Next')) + '</button><button class="btn" type="button" data-step="1">' + esc(t('Back')) + '</button></div></form>';
    if (step === 3) h += '<form id="f3" class="card notice" novalidate><label class="lbl" for="n-names">' + esc(t('First names, one per line')) + '</label><textarea class="in" id="n-names" name="names" rows="7" dir="auto" aria-describedby="n-names-h" placeholder="' + esc(t('Mariam · Yousef · Aisha · Omar').split(' · ').join('\n')) + '">' + esc(d.names) + '</textarea><p class="small mute" id="n-names-h" style="margin:4px 0 0">' + esc(t('You can paste a list from WhatsApp. First names or nicknames only. You can add people later.')) + '</p>' +
      '<label class="chk"><input type="checkbox" name="auto"' + (d.auto ? ' checked' : '') + '><span>' + esc(t('Share the parts out in turn now')) + '</span></label>' +
      '<div class="btns"><button class="btn p" type="submit">' + esc(t('Make the board')) + '</button><button class="btn" type="button" data-step="2">' + esc(t('Back')) + '</button></div></form>';
    return h;
  }
  const splitNames = (s) => String(s || '').split(/[\n,،;]+/).map((x) => WD.strc(x.replace(/^\s*(\d+[.)-]|[-•*▫️✅])\s*/u, ''), 24)).filter(Boolean);

  /* ---------- the board ---------- */
  function tile(c, k, x) {
    const who = x.who != null ? c.members[x.who].n : '', st = x.done ? 'done' : who ? 'taken' : 'free';
    const label = WD.partName(c.split, x.p) + ', ' + (who || t('free')) + (x.done ? ', ' + t('read') : '');
    return '<button type="button" class="tile ' + st + '" data-part="' + x.p + '" aria-label="' + esc(label) + '"><b>' + x.p + '</b><span class="nm">' + (who ? bdi(who) : esc(t('free'))) + '</span>' + (x.done ? '<span class="ck" aria-hidden="true">' + B.icon('check') + '</span>' : '') + '</button>';
  }
  function boardView(c) {
    if (ki >= c.khatmas.length) ki = 0;
    const k = c.khatmas[ki], pr = WD.progress(k);
    const sub = [WD.purposeName(c.purpose), c.round > 1 ? t('Round {0}', c.round) : '', c.target ? t('by {0}', WD.dateShort(c.target)) : ''].filter(Boolean).join(' · ');
    let h = '<div class="wbar"><button type="button" class="btn icon-btn" data-go="home" aria-label="' + esc(t('All circles')) + '">' + B.icon('back', 'flip') + '</button><h1>' + bdi(c.title) + '<span class="sub">' + esc(sub) + '</span></h1></div>';
    if (c.dedication) h += '<p class="ded">' + bdi(c.dedication) + '</p>';
    if (c.khatmas.length > 1) h += '<div class="tabs" role="group" aria-label="' + esc(t('Khatma')) + '">' + c.khatmas.map((x, i) => '<button type="button" data-k="' + i + '" aria-pressed="' + (i === ki) + '">' + esc(t('Khatma {0}', x.n)) + ' · ' + WD.progress(x).done + '/' + x.parts.length + '</button>').join('') + '</div>';
    h += '<div class="prog">' + WD.ring(pr.done, pr.n) + '<div><b>' + esc(t('{0} of {1} read', pr.done, pr.n)) + '</b><span class="small mute">' + esc(t('{0} taken · {1} free', pr.taken, pr.free)) + '</span></div></div>';
    if (pr.done === pr.n) h += '<div class="card notice donebox" role="status"><h2>' + esc(t('Khatma {0} is complete', k.n)) + '</h2><p class="small" style="margin:6px 0 10px">' + esc(t('Let the group know, then start the next round when you are ready.')) + '</p><div class="btns">' + '<button type="button" class="btn p" data-act="donemsg">' + B.icon('wa') + esc(t('Send the message')) + '</button><button type="button" class="btn" data-act="round">' + esc(t('Start a new round')) + '</button></div></div>';
    h += '<div class="tools"><button type="button" class="btn p" data-act="share">' + B.icon('share') + esc(t('Share')) + '</button><button type="button" class="btn" data-act="members">' + B.icon('users') + esc(t('People')) + ' (' + c.members.length + ')</button>' +
      (pr.free && c.members.length ? '<button type="button" class="btn" data-act="auto">' + esc(t('Share out free parts')) + '</button>' : '') + '<button type="button" class="btn" data-act="more">' + esc(t('More')) + '</button></div>';
    h += '<div class="bgrid"><div><p class="legend small"><span><i class="swatch free"></i>' + esc(t('free')) + '</span><span><i class="swatch taken"></i>' + esc(t('taken')) + '</span><span><i class="swatch done">✓</i>' + esc(t('read')) + '</span></p>' +
      '<div class="tiles' + (c.split === 'hizb' ? ' h60' : '') + '">' + k.parts.map((x) => tile(c, k, x)).join('') + '</div><p class="small mute" style="margin:10px 0 0">' + esc(t('Tap a part to give it to someone, mark it read, or open it on quran.com.')) + '</p></div>' + whoPanel(c) + '</div>';
    return h;
  }
  function whoPanel(c) {
    const rows = c.members.map((m, i) => ({ m, i, open: WD.partsOf(c, i, true), all: WD.partsOf(c, i) })).filter((r) => r.open.length);
    const none = c.members.filter((m, i) => !WD.partsOf(c, i).length);
    let h = '<section class="card who" aria-labelledby="whoH"><h2 id="whoH">' + esc(t('Who still has a part')) + '</h2>';
    if (!rows.length) h += '<p class="small mute" style="margin:8px 0 0">' + esc(c.members.length ? t('Nobody: every part given out has been read.') : t('Add people to share the parts out.')) + '</p>';
    h += rows.map((r) => '<div class="wrow"><div class="grow"><b>' + bdi(r.m.n) + '</b><span class="small mute">' + esc(r.open.map((x) => (c.khatmas.length > 1 ? x.k + '·' : '') + WD.partName(c.split, x.p)).join(WD.sep())) + '</span></div><button type="button" class="btn sm" data-remind="' + r.i + '">' + B.icon('wa') + esc(t('Remind')) + '</button></div>').join('');
    if (none.length) h += '<p class="small mute" style="margin:10px 0 0">' + esc(t('No part yet: {0}', none.map((m) => m.n).join(WD.sep()))) + '</p>';
    return h + '</section>';
  }
  function partSheet(c, p) {
    const k = c.khatmas[ki], x = k.parts[p - 1], info = WD.part(c.split, p);
    const opts = '<option value="">' + esc(t('Nobody yet')) + '</option>' + c.members.map((m, i) => '<option value="' + i + '"' + (x.who === i ? ' selected' : '') + '>' + esc(m.n) + '</option>').join('') + '<option value="+">' + esc(t('Someone new…')) + '</option>';
    const m = x.who != null ? c.members[x.who] : null;
    sheet('<h2>' + esc(WD.partName(c.split, p)) + (c.khatmas.length > 1 ? ' · ' + esc(t('Khatma {0}', k.n)) : '') + '</h2><p class="mute" style="margin:4px 0 0">' + esc(t('Starts at {0} {1}:{2}, page {3}', WD.surahName(info.s), info.s, info.a, info.page)) + '</p>' +
      '<form id="fpart" data-p="' + p + '" novalidate><label class="lbl" for="p-who" style="margin-top:14px">' + esc(t('Who reads it')) + '</label><select class="in" id="p-who" name="who">' + opts + '</select>' +
      '<div id="p-new" hidden><label class="lbl" for="p-name" style="margin-top:10px">' + esc(t('First name')) + '</label><input class="in" id="p-name" name="name" maxlength="24" dir="auto"></div>' +
      '<label class="chk" style="margin-top:8px"><input type="checkbox" name="done"' + (x.done ? ' checked' : '') + '><span>' + esc(t('Read')) + '</span></label>' +
      '<div class="btns"><button class="btn p" type="submit">' + esc(t('Save')) + '</button><button class="btn" type="button" data-act="close">' + esc(t('Cancel')) + '</button></div></form>' +
      '<div class="btns" style="margin-top:6px"><a class="btn" href="' + esc(WD.qurl(c.split, p)) + '" target="_blank" rel="noopener noreferrer">' + B.icon('link') + esc(t('Open on quran.com')) + '</a>' + (m ? '<button type="button" class="btn" data-send="' + x.who + '">' + B.icon('wa') + esc(t('Send {0} their part', m.n)) + '</button>' : '') + '</div>');
  }
  function membersSheet(c) {
    sheet('<h2>' + esc(t('People')) + '</h2><p class="small mute" style="margin:4px 0 0">' + esc(t('First names only. A WhatsApp number is optional: it stays on this phone and lets you open a chat with that person.')) + '</p>' +
      '<div class="card list" style="padding:0;margin-top:12px">' + (c.members.length ? c.members.map((m, i) => '<button type="button" class="li" data-person="' + i + '"><span class="grow"><span class="t">' + bdi(m.n) + '</span><span class="s">' + esc(t('{0} parts', WD.partsOf(c, i).length)) + (m.wa ? ' · ' + B.icon('wa', 'inl') + ' ' + esc(t('number saved')) : '') + '</span></span>' + B.icon('edit') + '</button>').join('') : '<p class="small mute" style="padding:14px">' + esc(t('Nobody yet.')) + '</p>') + '</div>' +
      '<form id="fadd" novalidate style="margin-top:14px"><label class="lbl" for="a-names">' + esc(t('Add people: one first name per line')) + '</label><textarea class="in" id="a-names" name="names" rows="3" dir="auto"></textarea><div class="btns"><button class="btn p" type="submit">' + esc(t('Add')) + '</button><button class="btn" type="button" data-act="close">' + esc(t('Done')) + '</button></div></form>', { wide: true });
  }
  function personSheet(c, i) {
    const m = c.members[i];
    sheet('<h2>' + bdi(m.n) + '</h2><form id="fperson" data-i="' + i + '" novalidate><label class="lbl" for="pe-n">' + esc(t('First name')) + '</label><input class="in" id="pe-n" name="n" maxlength="24" dir="auto" required value="' + esc(m.n) + '">' +
      '<label class="lbl" for="pe-wa" style="margin-top:12px">' + esc(t('WhatsApp number (optional, stays on this phone)')) + '</label>' + B.phoneInput('wa', m.wa).replace('name="wa"', 'name="wa" id="pe-wa"') +
      '<div class="btns"><button class="btn p" type="submit">' + esc(t('Save')) + '</button><button class="btn" type="button" data-act="members">' + esc(t('Back')) + '</button></div></form>' +
      '<button type="button" class="btn" data-delperson="' + i + '" style="margin-top:10px;color:var(--bad-t)">' + B.icon('trash') + esc(t('Remove {0}', m.n)) + '</button>');
  }
  async function shareSheet(c) {
    const link = await boardLink(c), k = c.khatmas[ki];
    const people = c.members.map((m, i) => ({ m, i, mine: WD.partsOf(c, i, true) })).filter((r) => r.mine.length);
    sheet('<h2>' + esc(t('Share')) + '</h2>' +
      '<section class="sh"><h3>1. ' + esc(t('A message for the group')) + '</h3><p class="small mute">' + esc(t('Who reads which part, and the free parts. WhatsApp opens with the text ready: you choose the group and tap send.')) + '</p><div class="btns">' + waBtn('', WD.groupText(c, ki, link), t('Open WhatsApp'), 'p') + '<button type="button" class="btn" data-copy="group">' + B.icon('copy') + esc(t('Copy the text')) + '</button></div></section>' +
      '<section class="sh"><h3>2. ' + esc(t('A message for each person')) + '</h3>' + (people.length ? '<div class="card list" style="padding:0">' + people.map((r) => '<div class="wrow" style="padding:8px 12px"><div class="grow"><b>' + bdi(r.m.n) + '</b><span class="small mute">' + esc(r.mine.map((x) => WD.partName(c.split, x.p)).join(WD.sep())) + '</span></div>' + waBtn(r.m.wa, WD.personText(c, r.i, link), r.m.wa ? t('Send') : t('Choose chat'), 'sm') + '</div>').join('') + '</div><p class="small mute">' + esc(t('With a saved number, WhatsApp opens that person’s chat. Without one, you choose the chat.')) + '</p>' : '<p class="small mute">' + esc(t('Give parts to people first.')) + '</p>') + '</section>' +
      '<section class="sh"><h3>3. ' + esc(t('The board link (read only)')) + '</h3><label class="chk"><input type="checkbox" id="snapon"' + (c.snap ? ' checked' : '') + '><span>' + esc(t('Put a link to the board in the messages')) + '</span></label>' +
      (c.snap ? '<p class="small mute">' + esc(t('Members see the board as it is now. When you tick more parts, send the link again. It holds the circle’s name, your line and first names, and never a phone number. Anyone with the link can open it.')) + '</p><div class="linkbox"><code>' + esc(link) + '</code><button type="button" class="btn sm" data-copy="link">' + B.icon('copy') + esc(t('Copy')) + '</button></div><div class="btns"><a class="btn" href="' + esc(link) + '" target="_blank" rel="noopener noreferrer">' + B.icon('eye') + esc(t('See it as members do')) + '</a><button type="button" class="btn" data-act="qr">' + B.icon('qr') + esc(t('QR code')) + '</button></div><div id="qrbox"></div>' : '<p class="small mute">' + esc(t('The messages will carry text only.')) + '</p>') + '</section>' +
      '<section class="sh"><h3>4. ' + esc(t('A picture of the board')) + '</h3><p class="small mute">' + esc(t('For the WhatsApp group. It is made on this phone.')) + '</p><button type="button" class="btn" data-act="pic">' + B.icon('img') + esc(t('Make the picture')) + '</button><div id="picbox"></div></section>' +
      '<div class="btns"><button class="btn" type="button" data-act="close">' + esc(t('Done')) + '</button></div>', { wide: true });
    shareSheet.texts = { group: WD.groupText(c, ki, link), link };
    say(t('Share') + ': ' + t('Khatma {0}', k.n));
  }
  function editSheet(c) {
    const busy = c.khatmas.some((k) => k.parts.some((x) => x.who != null || x.done));
    sheet('<h2>' + esc(t('Edit the circle')) + '</h2><form id="fedit" novalidate><label class="lbl" for="e-title">' + esc(t('Name of the circle')) + '</label><input class="in" id="e-title" name="title" maxlength="60" required dir="auto" value="' + esc(c.title) + '">' +
      '<label class="lbl" for="e-purpose" style="margin-top:12px">' + esc(t('What is it for?')) + '</label><select class="in" id="e-purpose" name="purpose">' + WD.PURPOSES.map((u) => '<option value="' + u + '"' + (c.purpose === u ? ' selected' : '') + '>' + esc(WD.purposeName(u)) + '</option>').join('') + '</select>' +
      '<label class="lbl" for="e-ded" style="margin-top:12px">' + esc(t('A line in your own words (optional)')) + '</label><input class="in" id="e-ded" name="dedication" maxlength="120" dir="auto" value="' + esc(c.dedication) + '">' +
      '<div class="two" style="margin-top:12px"><div><label class="lbl" for="e-target">' + esc(t('Finish by')) + '</label><input class="in" type="date" id="e-target" name="target" value="' + esc(c.target) + '"></div><div><label class="lbl" for="e-lang">' + esc(t('Language of the messages')) + '</label><select class="in" id="e-lang" name="lang">' + [['en', 'English'], ['ar', 'العربية'], ['fr', 'Français']].map(([v, l]) => '<option value="' + v + '" lang="' + v + '"' + (c.lang === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></div></div>' +
      '<fieldset style="margin-top:12px"><legend>' + esc(t('Share out by')) + '</legend><div class="choice"><label><input type="radio" name="split" value="juz"' + (c.split === 'juz' ? ' checked' : '') + (busy ? ' disabled' : '') + '>' + esc(t('30 juz')) + '</label><label><input type="radio" name="split" value="hizb"' + (c.split === 'hizb' ? ' checked' : '') + (busy ? ' disabled' : '') + '>' + esc(t('60 hizb')) + '</label></div>' + (busy ? '<p class="small mute" style="margin:6px 0 0">' + esc(t('To change this, start a new round and clear the names first.')) + '</p>' : '') + '</fieldset>' +
      '<label class="lbl" for="e-k">' + esc(t('How many khatmas')) + '</label><select class="in" id="e-k" name="khatmas">' + [1, 2, 3, 4, 5].map((n) => '<option' + (n === c.khatmas.length ? ' selected' : '') + '>' + n + '</option>').join('') + '</select><p class="small mute" style="margin:4px 0 0">' + esc(t('A khatma with names or ticks is never removed.')) + '</p>' +
      '<div class="btns"><button class="btn p" type="submit">' + esc(t('Save')) + '</button><button class="btn" type="button" data-act="close">' + esc(t('Cancel')) + '</button></div></form>');
  }
  function moreSheet() {
    sheet('<h2>' + esc(t('More')) + '</h2><div class="card list" style="padding:0;margin-top:10px">' +
      '<button type="button" class="li" data-act="edit">' + B.icon('edit') + '<span class="grow t">' + esc(t('Edit the circle')) + '</span></button>' +
      '<button type="button" class="li" data-act="round">' + B.icon('back') + '<span class="grow t">' + esc(t('Start a new round')) + '</span></button>' +
      '<button type="button" class="li" data-act="delcircle" style="color:var(--bad-t)">' + B.icon('trash') + '<span class="grow t">' + esc(t('Delete this circle')) + '</span></button></div><div class="btns"><button class="btn" type="button" data-act="close">' + esc(t('Close')) + '</button></div>');
  }
  function roundSheet() {
    sheet('<h2>' + esc(t('Start a new round')) + '</h2><p class="small mute" style="margin:4px 0 0">' + esc(t('Every part becomes unread again.')) + '</p><form id="fround" novalidate><fieldset style="margin-top:12px"><legend>' + esc(t('Names')) + '</legend>' +
      [['move', 'Everyone moves on to the next part'], ['same', 'Everyone keeps the same part'], ['clear', 'Clear the names']].map(([v, l], i) => '<label class="chk"><input type="radio" name="how" value="' + v + '"' + (i ? '' : ' checked') + '><span>' + esc(t(l)) + '</span></label>').join('') +
      '</fieldset><div class="btns"><button class="btn p" type="submit">' + esc(t('Start the round')) + '</button><button class="btn" type="button" data-act="close">' + esc(t('Cancel')) + '</button></div></form>');
  }
  function day1Sheet() {
    sheet('<h2>' + esc(t('Day 1 of Ramadan')) + '</h2><p class="small mute" style="margin:4px 0 0">' + esc(t('The expected date is {0}. Set the day your country announces.', WD.dateLong(WD.RAMADAN.start))) + '</p><form id="fday1" novalidate><label class="lbl" for="d1" style="margin-top:12px">' + esc(t('Day 1')) + '</label><input class="in" type="date" id="d1" name="d1" value="' + esc(S.day1 || WD.RAMADAN.start) + '" min="2027-02-01" max="2027-02-20">' +
      '<div class="btns"><button class="btn p" type="submit">' + esc(t('Save')) + '</button>' + (S.day1 ? '<button class="btn" type="button" data-act="day1reset">' + esc(t('Use the expected date')) + '</button>' : '') + '<button class="btn" type="button" data-act="close">' + esc(t('Cancel')) + '</button></div></form>');
  }

  /* ---------- personal plan ---------- */
  const planSig = (pl) => JSON.stringify(WD.planDays(pl, WD.today()).map((d) => [d.iso, d.from, d.to])) + pl.time;
  function planView() {
    const pl = S.plan; let h = '<h1>' + esc(t('My reading plan')) + '</h1>';
    if (!pl) {
      const st = WD.today() < (S.day1 || WD.RAMADAN.start) ? (S.day1 || WD.RAMADAN.start) : WD.today();
      return h + '<p class="lead">' + esc(t('Choose when you want to finish the 604 pages of the mushaf. Wirdna works out the pages for each day and can add a daily reminder to your calendar.')) + '</p>' + planForm({ start: st, target: ramDay(28), pagesDone: 0, time: '21:00' }, true);
    }
    const p = WD.plan(pl, WD.today());
    h += '<div class="card notice"><div class="prog">' + WD.ring(p.done, WD.PAGES) + '<div><b>' + esc(t('Page {0} of {1}', p.done, WD.PAGES)) + '</b><span class="small mute">' + esc(t('Finish by {0}', WD.dateLong(pl.target))) + '</span></div></div>';
    if (p.finished) h += '<h2 style="margin-top:14px">' + esc(t('You have reached page 604.')) + '</h2><p class="small">' + esc(t('Start again whenever you like.')) + '</p>';
    else if (p.late) h += '<div class="warnbox"><p>' + esc(t('The date you chose has passed. Choose a new date to see the pages for each day.')) + '</p></div>';
    else {
      h += '<p class="big">' + esc(t('{0} pages a day', p.per)) + '</p>' + (pl.start && pl.start > WD.today() ? '<p class="small mute">' + esc(t('Starts on {0}', WD.dateLong(pl.start))) + '</p>' : '');
      h += '<h2 style="margin-top:14px">' + esc(pl.start && pl.start > WD.today() ? t('First day: pages {0}–{1}', p.from, p.to) : t('Today: pages {0}–{1}', p.from, p.to)) + '</h2><div class="btns"><a class="btn" href="' + esc(WD.pageUrl(p.from)) + '" target="_blank" rel="noopener noreferrer">' + B.icon('link') + esc(t('Open page {0} on quran.com', p.from)) + '</a><button type="button" class="btn p" data-act="readtoday">' + B.icon('check') + esc(t('I read pages {0}–{1}', p.from, p.to)) + '</button></div>';
    }
    h += '<form id="fat" class="row" style="gap:8px;margin-top:14px;align-items:flex-end" novalidate><div class="grow"><label class="lbl" for="at">' + esc(t('I have read up to page')) + '</label><input class="in" id="at" name="at" inputmode="numeric" type="number" min="0" max="604" value="' + p.done + '"></div><button class="btn" type="submit">' + esc(t('Update')) + '</button></form></div>';
    const stale = pl.icsSig && pl.icsSig !== planSig(pl);
    h += '<div class="card notice"><h2>' + esc(t('A reminder every day')) + '</h2><p class="small" style="margin:6px 0 0">' + esc(t('A calendar file with one reminder a day at {0}, each with that day’s pages. Your calendar app keeps it: nothing is sent anywhere.', pl.time)) + '</p>' + (stale ? '<p class="small" style="margin:8px 0 0;color:var(--warn-t)"><b>' + esc(t('Your calendar is out of date: add the new file and delete the old reminders.')) + '</b></p>' : '') + '<div class="btns"><button type="button" class="btn" data-act="ics"' + (p.finished || p.late ? ' disabled' : '') + '>' + B.icon('cal') + esc(t('Add to my calendar')) + '</button></div></div>';
    h += '<details class="card notice"><summary>' + esc(t('Change the plan')) + '</summary>' + planForm(pl, false) + '<button type="button" class="btn" data-act="planreset" style="margin-top:10px;color:var(--bad-t)">' + B.icon('trash') + esc(t('Delete the plan')) + '</button></details>';
    return h;
  }
  function planForm(pl, first) {
    return '<form id="fplan" class="' + (first ? 'card notice' : '') + '" novalidate><div class="two"><div><label class="lbl" for="pl-start">' + esc(t('Start on')) + '</label><input class="in" type="date" id="pl-start" name="start" value="' + esc(pl.start || WD.today()) + '"></div><div><label class="lbl" for="pl-target">' + esc(t('Finish by')) + '</label><input class="in" type="date" id="pl-target" name="target" required value="' + esc(pl.target) + '"></div></div>' +
      '<div class="two" style="margin-top:12px"><div><label class="lbl" for="pl-done">' + esc(t('Pages already read')) + '</label><input class="in" type="number" inputmode="numeric" id="pl-done" name="pagesDone" min="0" max="604" value="' + (pl.pagesDone | 0) + '"></div><div><label class="lbl" for="pl-time">' + esc(t('Reminder time')) + '</label><input class="in" type="time" id="pl-time" name="time" value="' + esc(pl.time || '21:00') + '"></div></div>' +
      '<div class="btns"><button class="btn p" type="submit">' + esc(first ? t('Make my plan') : t('Save')) + '</button></div></form>';
  }

  /* ---------- about and data ---------- */
  function aboutView() {
    return '<h1>' + esc(t('About and data')) + '</h1>' +
      '<div class="card notice"><h2>' + esc(t('What Wirdna is')) + '</h2><p class="small" style="margin:6px 0 0">' + esc(t('A list and a reminder tool for reading the Quran together. It does not teach, explain or give rulings, and it adds no prayers or wording of its own. The text is read on quran.com.')) + '</p></div>' +
      '<div class="card notice"><h2>' + esc(t('Sources')) + '</h2><p class="small" style="margin:6px 0 0">' + esc(t('Where each juz, hizb and page starts, and the surah names: the Tanzil Quran metadata (version 1.0), © 2008–2009 Tanzil.info, licence Creative Commons Attribution 3.0. Reshaped by Auress Labs, values unchanged.')) + '</p><p class="small" style="margin:6px 0 0"><a class="plink" href="https://tanzil.net/docs/Quran_Metadata" target="_blank" rel="noopener noreferrer">tanzil.net</a> · <a class="plink" href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener noreferrer">CC BY 3.0</a> · <a class="plink" href="https://quran.com/" target="_blank" rel="noopener noreferrer">quran.com</a></p><p class="small mute" style="margin:6px 0 0">' + esc(t('Quran.com is not part of Auress Labs. Links open their site.')) + '</p></div>' +
      '<div class="card notice"><h2>🔒 ' + esc(t('Your data')) + '</h2><p class="small" style="margin:6px 0 0">' + esc(t('Everything stays in this browser on this phone. Wirdna has no account and no server. A board link holds only what you typed for the group: the circle’s name, your line, the date and first names, after the # sign, which browsers do not send to any server.')) + '</p><p class="small" style="margin:6px 0 0"><a class="plink" href="/privacy/wirdna/?lang=' + B.lang + '">' + esc(t('Full privacy notice')) + '</a></p>' +
      '<div class="btns"><button type="button" class="btn" data-act="export">' + B.icon('down') + esc(t('Save a backup file')) + '</button><label class="btn" for="imp">' + B.icon('file') + esc(t('Restore a backup')) + '</label><input type="file" id="imp" accept="application/json,.json" class="vh"></div><p class="small mute" style="margin:6px 0 0">' + esc(t('The backup file includes any WhatsApp numbers you saved. Keep it private.')) + '</p>' +
      '<button type="button" class="btn" data-act="wipe" style="margin-top:10px;color:var(--bad-t)">' + B.icon('trash') + esc(t('Delete everything on this phone')) + '</button></div>' +
      '<div class="card notice"><label class="lbl" for="lang">' + esc(t('Language')) + '</label>' + WD.langSelect().replace(/^<label[^>]*>[^<]*<\/label>/, '') + '<p class="small mute" style="margin:8px 0 0">Wirdna ' + WD.VERSION + '</p></div>';
  }

  /* ---------- actions ---------- */
  function example() {
    const names = B.lang === 'ar' ? ['مريم', 'يوسف', 'عائشة', 'عمر', 'خالد', 'نورة'] : B.lang === 'fr' ? ['Mariam', 'Youssef', 'Aïcha', 'Omar', 'Khalid', 'Noura'] : ['Mariam', 'Yousef', 'Aisha', 'Omar', 'Khalid', 'Noura'];
    const c = WD.cleanCircle({ title: t('Example: family khatma'), purpose: 'ramadan', target: ramDay(28), split: 'juz', members: names.map((n) => ({ n })), khatmas: [WD.blankKhatma('juz', 1)], lang: B.lang });
    WD.autoAssign(c, 0); c.khatmas[0].parts.slice(0, 11).forEach((x) => { x.done = true; x.at = WD.today(); }); c.khatmas[0].parts[27].who = null; c.khatmas[0].parts[28].who = null;
    S.circles.unshift(c); S.cur = c.id; ki = 0; save(); go('board'); B.toast(t('An example circle. Delete it when you are ready.'));
  }
  async function pngSheetPic(c) {
    const k = c.khatmas[ki]; const snap = WD.snapshot(c);
    if (B.fontsReady) await B.fontsReady();
    const cv = WD.picture(c.title + (c.khatmas.length > 1 ? ' · ' + t('Khatma {0}', k.n) : ''), c.split, snap.k[ki], snap.m, [WD.purposeName(c.purpose), c.target ? t('by {0}', WD.dateLong(c.target)) : '', c.dedication].filter(Boolean).join(' · '));
    const blob = await new Promise((r) => cv.toBlob(r, 'image/png')); pic = blob;
    const box = $('#picbox'); if (box) box.innerHTML = '<img class="pic" src="' + cv.toDataURL('image/png') + '" alt="' + esc(t('The board of {0} as a picture', c.title)) + '"><div class="btns"><button type="button" class="btn p" data-act="picshare">' + B.icon('share') + esc(t('Share the picture')) + '</button></div>';
  }

  document.addEventListener('click', async (e) => {
    const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go);
    const o = e.target.closest('[data-open]'); if (o) { S.cur = o.dataset.open; ki = 0; save(); return go('board'); }
    const st = e.target.closest('[data-step]'); if (st) { step = +st.dataset.step; render(); $('#main').focus(); return; }
    const c = cur();
    const kb = e.target.closest('[data-k]'); if (kb && c) { ki = +kb.dataset.k; render(); const b = $('[data-k="' + ki + '"]'); if (b) b.focus(); say(t('Khatma {0}', c.khatmas[ki].n)); return; }
    const pt = e.target.closest('[data-part]'); if (pt && c) return partSheet(c, +pt.dataset.part);
    const rm = e.target.closest('[data-remind]'); if (rm && c) { const link = await boardLink(c); const m = c.members[+rm.dataset.remind]; window.open(B.wa(m.wa, WD.reminderText(c, +rm.dataset.remind, link)), '_blank', 'noopener'); return; }
    const sd = e.target.closest('[data-send]'); if (sd && c) { const link = await boardLink(c); const m = c.members[+sd.dataset.send]; window.open(B.wa(m.wa, WD.personText(c, +sd.dataset.send, link)), '_blank', 'noopener'); return; }
    const pe = e.target.closest('[data-person]'); if (pe && c) return personSheet(c, +pe.dataset.person);
    const dp = e.target.closest('[data-delperson]'); if (dp && c) {
      const i = +dp.dataset.delperson, m = c.members[i]; const n = WD.partsOf(c, i).length;
      if (!(await B.confirm(t('Remove {0}?', m.n), n ? t('Their {0} parts become free again.', n) : '', t('Remove'), true))) return membersSheet(c);
      c.khatmas.forEach((k) => k.parts.forEach((x) => { if (x.who === i) { x.who = null; if (!x.done) x.at = null; } else if (x.who > i) x.who--; }));
      c.members.splice(i, 1); save(); render(); membersSheet(c); say(t('{0} removed', m.n)); return;
    }
    const cp = e.target.closest('[data-copy]'); if (cp && shareSheet.texts) return B.copy(shareSheet.texts[cp.dataset.copy]);
    const a = e.target.closest('[data-act]'); if (!a) return;
    const act = a.dataset.act;
    if (act === 'close') return B.close();
    if (act === 'new') { draft = newDraft(); step = 1; return go('new'); }
    if (act === 'example') return example();
    if (act === 'day1') return day1Sheet();
    if (act === 'day1reset') { S.day1 = ''; save(); B.close(); render(); return; }
    if (act === 'readtoday' && S.plan) { const p = WD.plan(S.plan, WD.today()); S.plan.pagesDone = p.to; S.plan.last = WD.today(); save(); render(); say(t('Page {0} of {1}', p.to, WD.PAGES)); B.toast(t('Well done. Up to page {0}.', p.to)); return; }
    if (act === 'ics' && S.plan) { const txt = WD.planIcs(S.plan, WD.today()); S.plan.icsSig = planSig(S.plan); save(); await WD.giveFile(txt, 'wirdna-plan.ics', 'text/calendar'); render(); return; }
    if (act === 'planreset') { if (await B.confirm(t('Delete the plan?'), t('Your calendar keeps any reminders you added: delete them there.'), t('Delete'), true)) { S.plan = null; save(); render(); } return; }
    if (act === 'export') { const d = WD.today(); await WD.giveFile(JSON.stringify({ app: 'wirdna', v: 1, saved: d, circles: S.circles, plan: S.plan, day1: S.day1 }, null, 1), 'wirdna-backup-' + d + '.json', 'application/json'); return; }
    if (act === 'wipe') { if (await B.confirm(t('Delete everything?'), t('Every circle, its names and numbers, and your plan are deleted from this phone. Links you already sent keep working, because they hold their own copy.'), t('Delete everything'), true)) { S = blank(); B.del(SK); save(); go('home'); B.toast(t('Everything was deleted from this phone.')); } return; }
    if (!c) return;
    if (act === 'members') return membersSheet(c);
    if (act === 'share') return shareSheet(c);
    if (act === 'more') return moreSheet();
    if (act === 'edit') return editSheet(c);
    if (act === 'round') return roundSheet();
    if (act === 'auto') { const n = WD.autoAssign(c, ki); save(); render(); say(t('{0} parts shared out', n)); B.toast(t('{0} parts shared out', n)); return; }
    if (act === 'donemsg') { const link = await boardLink(c); window.open(B.wa('', WD.doneText(c, ki, link)), '_blank', 'noopener'); return; }
    if (act === 'delcircle') { if (await B.confirm(t('Delete “{0}”?', c.title), t('The circle, its names and numbers are deleted from this phone. Links you already sent keep working, because they hold their own copy.'), t('Delete'), true)) { S.circles = S.circles.filter((x) => x.id !== c.id); S.cur = ''; save(); go('home'); } return; }
    if (act === 'qr') { const box = $('#qrbox'); if (box && shareSheet.texts) box.innerHTML = '<div class="qr" role="img" aria-label="' + esc(t('QR code of the board link')) + '">' + B.qrSvg(shareSheet.texts.link, { ec: 'L' }) + '</div>'; return; }
    if (act === 'pic') return pngSheetPic(c);
    if (act === 'picshare' && pic) { await WD.giveFile(pic, WD.slug(c.title) + '.png', 'image/png'); return; }
  });

  document.addEventListener('change', async (e) => {
    if (e.target.id === 'lang') { B.setLang(e.target.value); return; }
    if (e.target.id === 'p-who') { const nw = $('#p-new'); if (nw) { nw.hidden = e.target.value !== '+'; if (!nw.hidden) $('#p-name').focus(); } return; }
    const c = cur();
    if (e.target.id === 'snapon' && c) { c.snap = e.target.checked; save(); await shareSheet(c); const s = $('#snapon'); if (s) s.focus(); return; }
    if (e.target.id === 'imp') {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      if (f.size > 2e6) { B.toast(t('This file is too big to be a Wirdna backup.'), true); return; }
      let j = null; try { j = JSON.parse(await f.text()); } catch (er) { /* below */ }
      if (!j || j.app !== 'wirdna') { B.toast(t('This is not a Wirdna backup file.'), true); return; }
      const n = clean(j); if (!(await B.confirm(t('Restore this backup?'), t('It replaces what is on this phone now: {0} circles.', n.circles.length), t('Restore')))) return;
      S = n; save(); go('home'); B.toast(t('Backup restored.'));
    }
  });

  const bad = (el, msg) => { B.toast(msg, true); if (el) { el.setAttribute('aria-invalid', 'true'); el.focus(); } };
  document.addEventListener('submit', (e) => {
    e.preventDefault(); const f = e.target, d = B.formData(f), c = cur();
    if (f.id === 'f1') {
      const title = WD.strc(d.title, 60); if (!title) return bad(f.title, t('Please give the circle a name.'));
      if (WD.looksLikeNumber(title) || WD.looksLikeNumber(d.dedication)) return bad(WD.looksLikeNumber(title) ? f.title : f.dedication, t('Please do not put phone or ID numbers here.'));
      Object.assign(draft, { title, purpose: WD.PURPOSES.includes(d.purpose) ? d.purpose : 'ramadan', dedication: WD.strc(d.dedication, 120) }); step = 2; render(); $('#main').focus(); return;
    }
    if (f.id === 'f2') {
      if (d.target && !WD.validIso(d.target)) return bad(f.target, t('Please choose a valid date.'));
      Object.assign(draft, { split: d.split === 'hizb' ? 'hizb' : 'juz', target: d.target || '', khatmas: Math.max(1, Math.min(5, +d.khatmas || 1)) }); step = 3; render(); $('#main').focus(); return;
    }
    if (f.id === 'f3') {
      draft.names = d.names; draft.auto = !!d.auto; const names = splitNames(d.names);
      if (names.some(WD.looksLikeNumber)) return bad(f.names, t('Please write first names only, without phone numbers.'));
      const cc = WD.cleanCircle({ title: draft.title, purpose: draft.purpose, dedication: draft.dedication, target: draft.target, split: draft.split, members: names.slice(0, WD.MAX_MEMBERS).map((n) => ({ n })), khatmas: Array.from({ length: draft.khatmas }, (_, i) => WD.blankKhatma(draft.split, i + 1)), lang: B.lang });
      if (draft.auto) cc.khatmas.forEach((k, i) => WD.autoAssign(cc, i));
      S.circles.unshift(cc); S.cur = cc.id; ki = 0; draft = null; save(); go('board'); say(t('The board is ready. Next, share it.'));
      return;
    }
    if (f.id === 'fpart' && c) {
      const k = c.khatmas[ki], x = k.parts[+f.dataset.p - 1];
      if (d.who === '+') { const n = WD.strc(d.name, 24); if (!n) return bad(f.name, t('Please write a first name.')); if (WD.looksLikeNumber(n)) return bad(f.name, t('Please write first names only, without phone numbers.')); if (c.members.length >= WD.MAX_MEMBERS) return bad(null, t('A circle can have up to {0} people.', WD.MAX_MEMBERS)); c.members.push({ n, wa: '' }); x.who = c.members.length - 1; }
      else x.who = d.who === '' ? null : Math.max(0, Math.min(c.members.length - 1, +d.who));
      const was = x.done; x.done = !!d.done; x.at = x.done ? (was ? x.at : WD.today()) : null;
      save(); B.close(); render(); const b = $('[data-part="' + x.p + '"]'); if (b) b.focus();
      say(WD.partName(c.split, x.p) + ': ' + (x.who != null ? c.members[x.who].n : t('free')) + (x.done ? ', ' + t('read') : ''));
      if (x.done && !was && WD.progress(k).done === k.parts.length) B.toast(t('Khatma {0} is complete', k.n));
      return;
    }
    if (f.id === 'fadd' && c) {
      const names = splitNames(d.names); if (!names.length) return bad(f.names, t('Please write at least one first name.'));
      if (names.some(WD.looksLikeNumber)) return bad(f.names, t('Please write first names only, without phone numbers.'));
      const room = WD.MAX_MEMBERS - c.members.length; names.slice(0, room).forEach((n) => c.members.push({ n, wa: '' }));
      if (names.length > room) B.toast(t('A circle can have up to {0} people.', WD.MAX_MEMBERS), true);
      save(); render(); membersSheet(c); say(t('{0} people', c.members.length)); return;
    }
    if (f.id === 'fperson' && c) {
      const i = +f.dataset.i, n = WD.strc(d.n, 24); if (!n) return bad(f.n, t('Please write a first name.')); if (WD.looksLikeNumber(n)) return bad(f.n, t('Please write first names only, without phone numbers.'));
      const wa = B.phoneFrom(f, 'wa'); if (wa && (wa.length < 8 || wa.length > 15)) return bad(f.wa, t('That WhatsApp number does not look right.'));
      c.members[i] = { n, wa }; save(); render(); membersSheet(c); return;
    }
    if (f.id === 'fedit' && c) {
      const title = WD.strc(d.title, 60); if (!title) return bad(f.title, t('Please give the circle a name.'));
      if (WD.looksLikeNumber(title) || WD.looksLikeNumber(d.dedication)) return bad(f.title, t('Please do not put phone or ID numbers here.'));
      if (d.target && !WD.validIso(d.target)) return bad(f.target, t('Please choose a valid date.'));
      Object.assign(c, { title, purpose: WD.PURPOSES.includes(d.purpose) ? d.purpose : c.purpose, dedication: WD.strc(d.dedication, 120), target: d.target || '', lang: ['en', 'ar', 'fr'].includes(d.lang) ? d.lang : c.lang });
      const busy = c.khatmas.some((k) => k.parts.some((x) => x.who != null || x.done));
      if (!busy && (d.split === 'hizb' || d.split === 'juz') && d.split !== c.split) { c.split = d.split; c.khatmas = c.khatmas.map((k) => WD.blankKhatma(c.split, k.n)); }
      const want = Math.max(1, Math.min(5, +d.khatmas || 1));
      while (c.khatmas.length < want) c.khatmas.push(WD.blankKhatma(c.split, c.khatmas.length + 1));
      while (c.khatmas.length > want && !c.khatmas[c.khatmas.length - 1].parts.some((x) => x.who != null || x.done)) c.khatmas.pop();
      if (c.khatmas.length > want) B.toast(t('A khatma with names or ticks is never removed.'), true);
      save(); B.close(); render(); return;
    }
    if (f.id === 'fround' && c) { WD.newRound(c, ['move', 'same', 'clear'].includes(d.how) ? d.how : 'move'); ki = 0; save(); B.close(); render(); say(t('Round {0}', c.round)); B.toast(t('Round {0} has started.', c.round)); return; }
    if (f.id === 'fday1') { if (!WD.validIso(d.d1)) return bad(f.d1, t('Please choose a valid date.')); S.day1 = d.d1 === WD.RAMADAN.start ? '' : d.d1; save(); B.close(); render(); return; }
    if (f.id === 'fplan') {
      if (!WD.validIso(d.target)) return bad(f.target, t('Please choose a valid date.'));
      if (d.start && !WD.validIso(d.start)) return bad(f.start, t('Please choose a valid date.'));
      if (d.start && d.target < d.start) return bad(f.target, t('The finish date must be after the start.'));
      const old = S.plan; S.plan = cleanPlan({ id: old && old.id, target: d.target, start: d.start, pagesDone: d.pagesDone, time: d.time, icsSig: old && old.icsSig }); save(); render(); say(t('Your plan is saved.')); return;
    }
    if (f.id === 'fat' && S.plan) { const n = Math.max(0, Math.min(WD.PAGES, Math.round(+d.at || 0))); S.plan.pagesDone = n; S.plan.last = WD.today(); save(); render(); say(t('Page {0} of {1}', n, WD.PAGES)); return; }
  });

  B.onLang = () => { pic = null; render(); const l = $('#lang'); if (l) l.focus(); };
  addEventListener('storage', (e) => { if (e.key === SK) { S = clean(B.get(SK, null)); if (!$('#sheet')) render(); } }); // another tab changed something
  if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
  render();
})();
