/* Mawid owner app: set up a booking page, then handle requests and confirm on WhatsApp. */
(function () {
  'use strict';
  const { $, $$, esc, t } = B;
  const main = $('#main'); const nav = $('#nav');
  const ACCOUNT = 'mawid.acct';
  const COLORS = ['#6D28D9', '#DB2777', '#0F766E', '#2563EB', '#B45309', '#111827', '#BE123C', '#15803D'];
  const DAYS_ORDER = [6, 0, 1, 2, 3, 4, 5]; // Saturday first
  let acct = B.get(ACCOUNT, null);
  let p = null; let plan = 'free'; let license = null; let usage = { month: 0 };
  let items = []; let lastPoll = 0; let pollT = 0;
  let tab = B.get('mawid.tab', 'today'); let reqFilter = 'new'; let calDay = null;

  /* ---------- sign-in by owner link: /solutions/business/mawid/app/#k=<slug>.<key> ---------- */
  const hm = /#k=([a-z0-9-]+)\.([A-Za-z0-9_-]{20,})/.exec(location.hash);
  if (hm) { acct = { slug: hm[1], key: hm[2] }; B.set(ACCOUNT, acct); history.replaceState(null, '', location.pathname + location.search); }
  const ownerLink = () => location.origin + '/solutions/business/mawid/app/#k=' + acct.slug + '.' + acct.key;
  const api = (m, path, body) => B.api(m, 'p/' + acct.slug + (path ? '/' + path : ''), body, acct.key);

  /* ========== onboarding ========== */
  let ob = B.get('mawid.draft', null) || { step: 0, type: '', name: '', phone: '', city: '', slug: '', services: [], hours: M.DEFAULT_HOURS, lang: B.lang, currency: 'QAR', color: COLORS[0] };
  const saveDraft = () => B.set('mawid.draft', ob);
  const slugify = (s) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

  function welcome() {
    nav.hidden = true; setTop();
    main.innerHTML = '<div class="ob"><div class="hero" style="text-align:center;padding:30px 10px 10px"><div style="font-size:54px">🗓️</div><h1 style="font-size:30px;margin-top:8px">' + esc(t('Your booking page, ready in 3 minutes')) + '</h1><p class="mute" style="font-size:17px;max-width:520px;margin:10px auto 0">' + esc(t('Customers pick a service and a free time. You get the request and confirm it on WhatsApp in one tap.')) + '</p></div>' +
      '<div class="card" style="margin-top:22px"><ul style="margin:0;padding-inline-start:20px;line-height:2">' + ['No more back-and-forth to find a time', 'Never double-booked', 'Confirm, remind and reschedule on WhatsApp', 'Free for up to 50 bookings a month'].map((x) => '<li>' + esc(t(x)) + '</li>').join('') + '</ul></div>' +
      '<div class="btns" style="margin-top:18px"><button class="btn p block" data-act="start" style="min-height:56px">' + esc(t('Create my booking page')) + '</button></div>' +
      '<div class="center" style="margin-top:14px"><button class="btn ghost sm" data-act="haveLink">' + esc(t('I already have a page')) + '</button></div></div>';
  }

  function onboarding() {
    nav.hidden = true; setTop();
    const st = ob.step; let h = '<div class="ob"><div class="steps">' + [0, 1, 2, 3].map((i) => '<i class="' + (i <= st ? 'on' : '') + '"></i>').join('') + '</div>';
    if (st === 0) {
      h += '<h1>' + esc(t('What kind of business?')) + '</h1><p class="mute">' + esc(t('We will suggest services to start with. You can change everything later.')) + '</p><div class="types" style="margin-top:16px">' + M.TYPES.map(([k, e, n]) => '<button class="type' + (ob.type === k ? ' on' : '') + '" data-act="obType" data-id="' + k + '"><span>' + e + '</span>' + esc(t(n)) + '</button>').join('') + '</div>';
    } else if (st === 1) {
      const cc = '974';
      h += '<h1>' + esc(t('About your business')) + '</h1><form id="obf" class="card" style="margin-top:16px" onsubmit="return false">' +
        '<label class="f"><span>' + esc(t('Business name')) + '</span><input class="in" name="name" value="' + esc(ob.name) + '" maxlength="60" required autofocus></label>' +
        '<label class="f"><span>' + esc(t('WhatsApp number for bookings')) + '</span>' + B.phoneInput('phone', ob.phone, cc) + '</label>' +
        '<label class="f"><span>' + esc(t('City or area')) + '</span><input class="in" name="city" value="' + esc(ob.city) + '" maxlength="60"></label>' +
        '<label class="f"><span>' + esc(t('Your link')) + '</span><div class="row" style="gap:0;direction:ltr"><span class="in" style="width:auto;flex:none;border-start-end-radius:0;border-end-end-radius:0;color:var(--mute);display:flex;align-items:center;background:var(--bg2)">' + esc(location.host) + '/b/</span><input class="in" name="slug" value="' + esc(ob.slug) + '" maxlength="40" style="border-start-start-radius:0;border-end-start-radius:0" autocapitalize="off" spellcheck="false"></div><small class="hint" id="slugMsg"></small></label>' +
        '<div class="grid g2"><label class="f"><span>' + esc(t('Currency')) + '</span><select class="in" name="currency">' + B.CURRENCIES.map((c) => '<option' + (c === ob.currency ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></label><label class="f"><span>' + esc(t('Page language')) + '</span><select class="in" name="lang">' + [['en', 'English'], ['ar', 'العربية'], ['fr', 'Français']].map(([k, n]) => '<option value="' + k + '"' + (k === ob.lang ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label></div></form>';
    } else if (st === 2) {
      if (!ob.services.length) ob.services = (M.STARTER[ob.type] || M.STARTER.other).map((s) => Object.assign({ id: B.uid() }, s, { name: t(s.name) }));
      h += '<h1>' + esc(t('Your services')) + '</h1><p class="mute">' + esc(t('Name, length in minutes and price. Leave the price empty if it is free.')) + '</p><div class="card" style="margin-top:14px" id="svcs"><div class="svcrow small mute b" style="margin:0"><span>' + esc(t('Service')) + '</span><span>' + esc(t('Minutes')) + '</span><span>' + esc(t('Price')) + '</span><span></span></div>' +
        ob.services.map((s, i) => '<div class="svcrow" data-i="' + i + '"><input class="in" name="n" value="' + esc(s.name) + '" maxlength="60"><input class="in" name="m" type="number" inputmode="numeric" min="5" step="5" value="' + s.min + '"><input class="in" name="p" inputmode="decimal" value="' + (s.price ? B.plain(s.price) : '') + '" placeholder="0"><button class="ibtn" data-act="obDel" data-id="' + i + '" aria-label="' + esc(t('Delete')) + '">' + B.icon('x') + '</button></div>').join('') +
        '<button class="btn ghost sm" style="margin-top:12px" data-act="obAdd">' + B.icon('plus') + esc(t('Add a service')) + '</button></div>';
    } else {
      h += '<h1>' + esc(t('Opening hours')) + '</h1><p class="mute">' + esc(t('Customers can only book inside these hours.')) + '</p><div class="card" style="margin-top:14px">' + hoursEditor(ob.hours) + '</div>';
    }
    h += '<div class="btns" style="margin-top:20px">' + (st > 0 ? '<button class="btn" data-act="obBack">' + B.icon('back', 'flip') + esc(t('Back')) + '</button>' : '<button class="btn ghost" data-act="obCancel">' + esc(t('Cancel')) + '</button>') + '<button class="btn p" data-act="obNext"' + (st === 0 && !ob.type ? ' disabled' : '') + '>' + esc(st === 3 ? t('Publish my page') : t('Next')) + '</button></div></div>';
    main.innerHTML = h;
    if (st === 1) {
      const f = $('#obf'); let typed = !!ob.slug; let ct = 0;
      const check = () => { clearTimeout(ct); const s = f.slug.value = slugify(f.slug.value); const msg = $('#slugMsg'); if (s.length < 3) { msg.textContent = t('Use 3–40 small letters, numbers or dashes.'); msg.style.color = ''; return; } msg.textContent = t('Checking…'); ct = setTimeout(async () => { try { const r = await B.api('GET', 'check/' + s); if (f.slug.value !== s) return; msg.textContent = r.ok ? '✓ ' + t('Available') : t('That link name is taken. Try another.'); msg.style.color = r.ok ? 'var(--ok)' : 'var(--bad)'; msg.dataset.ok = r.ok ? '1' : ''; } catch (e) { msg.textContent = ''; } }, 350); };
      f.name.oninput = () => { if (!typed) { f.slug.value = slugify(f.name.value); check(); } };
      f.slug.oninput = () => { typed = true; check(); };
      if (f.slug.value) check();
    }
  }
  function readOb() {
    if (ob.step === 1) { const f = $('#obf'); Object.assign(ob, { name: f.name.value.trim(), phone: B.phoneFrom(f, 'phone'), city: f.city.value.trim(), slug: slugify(f.slug.value), currency: f.currency.value, lang: f.lang.value }); }
    if (ob.step === 2) ob.services = $$('#svcs .svcrow[data-i]').map((r) => ({ id: ob.services[+r.dataset.i].id, name: r.querySelector('[name=n]').value.trim(), min: Math.max(5, +r.querySelector('[name=m]').value || 30), price: B.cents(r.querySelector('[name=p]').value), from: ob.services[+r.dataset.i].from }));
    if (ob.step === 3) ob.hours = readHours();
    saveDraft();
  }
  async function obNext() {
    readOb();
    if (ob.step === 1) {
      if (ob.name.length < 2) return B.toast(t('Please add the business name.'), true);
      if (ob.phone.length < 8) return B.toast(t('Please add a WhatsApp number.'), true);
      if (!/^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/.test(ob.slug)) return B.toast(t('Use 3–40 small letters, numbers or dashes.'), true);
      if (!$('#slugMsg').dataset.ok) { try { const r = await B.api('GET', 'check/' + ob.slug); if (!r.ok) return B.toast(t('That link name is taken. Try another.'), true); } catch (e) { return B.toast(B.errText(e), true); } }
    }
    if (ob.step === 2) { ob.services = ob.services.filter((s) => s.name); if (!ob.services.length) return B.toast(t('Add at least one service.'), true); }
    if (ob.step < 3) { ob.step++; saveDraft(); onboarding(); scrollTo(0, 0); return; }
    if (!DAYS_ORDER.some((d) => (ob.hours[d] || []).length)) return B.toast(t('Open at least one day.'), true);
    const btn = $('[data-act=obNext]'); btn.disabled = true; btn.textContent = t('Publishing…');
    try {
      const profile = { name: ob.name, type: ob.type, city: ob.city, phone: ob.phone, currency: ob.currency, lang: ob.lang, color: ob.color, tz: B.tz(), hours: ob.hours, step: 30, lead: 60, horizon: 14, services: ob.services, staff: [{ id: 'main', name: ob.name }] };
      const r = await B.api('POST', 'p/' + ob.slug, { kind: 'mawid', profile });
      acct = { slug: r.slug, key: r.key }; B.set(ACCOUNT, acct); B.del('mawid.draft'); B.set('mawid.tab', 'today'); tab = 'today';
      await boot(); readySheet(true);
    } catch (e) { B.toast(B.errText(e), true); btn.disabled = false; btn.textContent = t('Publish my page'); if (e.code === 'taken') { ob.step = 1; onboarding(); } }
  }

  /* ---------- hours editor (shared by onboarding and settings) ---------- */
  function hoursEditor(hours) {
    return '<div id="hours">' + DAYS_ORDER.map((d) => { const r = hours[d] || []; const on = r.length > 0; const a = r[0] || ['10:00', '22:00']; const b = r[1];
      return '<div class="hrow" data-d="' + d + '"><label class="sw" style="min-height:44px"><input type="checkbox" name="on"' + (on ? ' checked' : '') + '><b>' + esc(B.dayName(d)) + '</b></label><div class="tt"' + (on ? '' : ' hidden') + '><input class="in" type="time" name="a1" value="' + a[0] + '"> – <input class="in" type="time" name="b1" value="' + a[1] + '">' +
        (b ? '<span class="tiny mute">&amp;</span><input class="in" type="time" name="a2" value="' + b[0] + '"> – <input class="in" type="time" name="b2" value="' + b[1] + '"><button class="ibtn" data-act="hBreakDel" aria-label="' + esc(t('Remove')) + '">' + B.icon('x') + '</button>' : '<button class="btn ghost sm" data-act="hBreak">' + esc(t('+ Break')) + '</button>') + '</div><span class="mute small"' + (on ? ' hidden' : '') + '>' + esc(t('Closed')) + '</span></div>'; }).join('') +
      '</div><button class="btn ghost sm" style="margin-top:8px" data-act="hCopy">' + esc(t('Copy the first open day to all open days')) + '</button>';
  }
  function readHours() {
    const out = {}; $$('#hours .hrow').forEach((r) => { const d = +r.dataset.d; const q = (n) => (r.querySelector('[name=' + n + ']') || {}).value; out[d] = r.querySelector('[name=on]').checked ? [[q('a1'), q('b1')]].concat(q('a2') ? [[q('a2'), q('b2')]] : []).filter((x) => x[0] && x[1] && x[0] < x[1]) : []; });
    return out;
  }
  document.addEventListener('change', (e) => { const c = e.target; if (c.name === 'on' && c.closest('.hrow')) { const r = c.closest('.hrow'); r.querySelector('.tt').hidden = !c.checked; r.lastElementChild.hidden = c.checked; } });

  /* ========== the app ========== */
  const TABS = [['today', 'home', 'Today'], ['requests', 'inbox', 'Requests'], ['calendar', 'cal', 'Calendar'], ['services', 'list', 'Services'], ['settings', 'gear', 'Settings']];
  function setTop() {
    const ty = p ? M.typeOf(p.type) : null;
    $('#mk').innerHTML = p && p.logo ? '<img src="' + B.imgUrl(acct.slug, p.logo) + '" alt="">' : ty ? ty[1] : '🗓️';
    $('#bname').textContent = p ? p.name : 'Mawid'; $('#bsub').textContent = p ? t('Mawid · booking page') : t('Appointments on WhatsApp');
    $('#topR').innerHTML = (p ? '<a class="btn sm" href="/b/' + esc(acct.slug) + '" target="_blank" rel="noopener" title="' + esc(t('View my page')) + '">' + B.icon('eye') + '<span class="hide-s">' + esc(t('View page')) + '</span></a> ' : '') + B.langSelect();
    if (p) { document.documentElement.style.setProperty('--acc', p.color); $('meta[name=theme-color]').content = p.color; }
  }
  const newCount = () => items.filter((r) => r.status === 'new').length;
  function drawNav() {
    nav.hidden = false; const n = newCount();
    nav.innerHTML = TABS.map(([k, ic, n2]) => '<button class="' + (tab === k ? 'on' : '') + '" data-act="tab" data-id="' + k + '">' + B.icon(ic) + '<span>' + esc(t(n2)) + '</span>' + (k === 'requests' && n ? '<i class="dot">' + n + '</i>' : '') + '</button>').join('');
    document.title = (n ? '(' + n + ') ' : '') + (p ? p.name + ' · ' : '') + 'Mawid';
  }
  function render() { if (!acct) return ob.step || ob.type ? onboarding() : welcome(); if (!p) return; setTop(); drawNav(); ({ today: vToday, requests: vRequests, calendar: vCalendar, services: vServices, settings: vSettings }[tab] || vToday)(); }
  B.onLang = render;

  async function boot() {
    try { const me = await api('GET', 'me'); p = me.profile; plan = me.plan; license = me.license; usage = me.usage; }
    catch (e) {
      if (e.code === 'forbidden' || e.status === 404) { B.del(ACCOUNT); acct = null; render(); B.toast(t('This device is not signed in as the owner.'), true); return; }
      main.innerHTML = '<div class="empty" style="padding-top:60px"><div class="e">📶</div><h3>' + esc(B.errText(e)) + '</h3><button class="btn p" data-act="reload">' + esc(t('Try again')) + '</button></div>'; return;
    }
    await poll(true); render();
    clearInterval(pollT); pollT = setInterval(() => { if (!document.hidden) poll(); }, 30000);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && acct && p) poll(); });
  async function poll(full) {
    try {
      const r = await api('GET', 'inbox' + (full ? '' : '?since=' + (lastPoll - 2000)));
      const before = newCount();
      if (full) items = r.items; else r.items.forEach((x) => { const i = items.findIndex((y) => y.id === x.id); if (i >= 0) items[i] = x; else items.unshift(x); });
      lastPoll = r.now;
      if (!full && newCount() > before) { B.toast('🔔 ' + t('New booking request')); if (navigator.vibrate) navigator.vibrate(120); render(); }
    } catch (e) { /* try again next time */ }
  }

  /* ---------- helpers ---------- */
  const z = (ms) => B.zparts(ms, p.tz);
  const todayIso = () => z(Date.now()).iso;
  const active = (r) => r.status !== 'declined' && r.status !== 'cancelled';
  const STATUS = { new: ['warn', 'New'], confirmed: ['ok', 'Confirmed'], declined: ['bad', 'Declined'], done: ['', 'Done'], noshow: ['bad', 'No-show'], cancelled: ['', 'Cancelled'] };
  const chip = (r) => { const s = STATUS[r.status] || ['', r.status]; return '<span class="chip ' + s[0] + '">' + esc(t(s[1])) + '</span>'; };
  const when = (r) => '<div class="when">' + esc(B.fmtTime(r.at, p.tz)) + '<small>' + esc(z(r.at).iso === todayIso() ? t('Today') : B.fmtDate(r.at, { weekday: 'short', day: 'numeric', month: 'short' }, p.tz)) + '</small></div>';
  const row = (r) => '<button class="li req" data-act="open" data-id="' + r.id + '">' + when(r) + '<div class="grow"><div class="t ell">' + esc(r.name) + '</div><div class="s ell">' + esc(t(r.svcName)) + (p.staff.length > 1 ? ' · ' + esc(r.staffName) : '') + ' · ' + esc(M.dur(r.min)) + '</div></div>' + chip(r) + '</button>';
  const bookings = () => items.filter((r) => r.type === 'booking');
  const link = () => M.bookingUrl(acct.slug);
  const isPro = () => plan === 'pro';
  const mine = (r) => Object.assign({}, r, { svcName: t(r.svcName) });

  /* ---------- Today ---------- */
  function vToday() {
    const now = Date.now(); const td = todayIso();
    const today = bookings().filter((r) => z(r.at).iso === td && active(r)).sort((a, b) => a.at - b.at);
    const next7 = bookings().filter((r) => r.at > now && r.at < now + 7 * 864e5 && active(r));
    const earn = today.filter((r) => r.status !== 'noshow').reduce((s, r) => s + (r.price || 0), 0);
    const nNew = newCount(); const lim = 50;
    let h = '<h1>' + esc(t(greet())) + '</h1><p class="mute" style="margin:4px 0 0">' + esc(B.fmtDate(now, { weekday: 'long', day: 'numeric', month: 'long' }, p.tz)) + '</p>';
    if (nNew) h += '<button class="banner" data-act="tab" data-id="requests" style="margin-top:16px;width:100%;text-align:start;cursor:pointer;border:1px solid color-mix(in srgb,var(--warn) 40%,var(--line))"><span>🔔</span><div class="grow"><b>' + esc(t(nNew === 1 ? '1 request waiting for you' : '{0} requests waiting for you', nNew)) + '</b><div class="small mute">' + esc(t('Confirm them on WhatsApp so customers know.')) + '</div></div>' + B.icon('chev', 'flip') + '</button>';
    h += '<div class="grid g2 g4" style="margin-top:16px"><div class="stat"><b>' + today.length + '</b><span>' + esc(t('Bookings today')) + '</span></div><div class="stat"><b>' + next7.length + '</b><span>' + esc(t('Next 7 days')) + '</span></div><div class="stat"><b>' + esc(B.money(earn, p.currency)) + '</b><span>' + esc(t('Expected today')) + '</span></div><div class="stat"><b>' + (isPro() ? usage.month : usage.month + '<small class="mute" style="font-size:15px"> / ' + lim + '</small>') + '</b><span>' + esc(t('Bookings this month')) + '</span></div></div>';
    if (!isPro() && usage.month >= lim * 0.8) h += '<div class="banner" style="margin-top:14px"><span>⚠️</span><div class="grow"><b>' + esc(usage.month >= lim ? t('Your free bookings for this month are used up') : t('You are close to the free limit')) + '</b><div class="small mute">' + esc(t('Customers will be asked to message you on WhatsApp instead. Pro has no limit.')) + '</div></div><button class="btn sm p" data-act="pro">' + esc(t('See Pro')) + '</button></div>';
    h += '<div class="split" style="margin-top:8px"><div><div class="sec"><h2>' + esc(t('Today')) + '</h2><button class="btn sm" data-act="add">' + B.icon('plus') + esc(t('Add booking')) + '</button></div>';
    if (!today.length) h += '<div class="card empty" style="padding:28px 16px"><div class="e">☕</div><h3>' + esc(t('Nothing booked today yet')) + '</h3><p class="small">' + esc(t('Share your link so customers can book themselves.')) + '</p></div>';
    else { let passed = false; h += '<div class="card" style="padding:0;overflow:hidden">' + today.map((r) => { let s = ''; if (!passed && r.at > now) { passed = true; s = '<div class="nowline" title="' + esc(t('Now')) + '"></div>'; } return s + row(r); }).join('') + '</div>'; }
    h += '</div><div><div class="sec"><h2>' + esc(t('Your booking link')) + '</h2></div>' + linkCard() + '</div></div>';
    main.innerHTML = h;
  }
  const greet = () => { const hh = z(Date.now()).hh; return hh < 12 ? 'Good morning' : hh < 18 ? 'Good afternoon' : 'Good evening'; };
  const linkCard = () => '<div class="card"><div class="big-link">' + esc(link().replace(/^https?:\/\//, '')) + '</div><p class="small mute" style="margin:6px 0 14px">' + esc(t('Put it in your Instagram bio, WhatsApp status and Google Maps listing.')) + '</p><div class="grid g2"><button class="btn" data-act="copyLink">' + B.icon('copy') + esc(t('Copy link')) + '</button><button class="btn" data-act="qr">' + B.icon('qr') + esc(t('QR code')) + '</button><a class="btn wa" href="' + B.wa('', t('Book your next appointment with {0} here: {1}', p.name, link())) + '" target="_blank" rel="noopener">' + B.icon('wa') + esc(t('Share on WhatsApp')) + '</a><button class="btn" data-act="shareLink">' + B.icon('share') + esc(t('Share')) + '</button></div></div>';

  /* ---------- Requests ---------- */
  function vRequests() {
    const now = Date.now(); const bs = bookings();
    const groups = { new: bs.filter((r) => r.status === 'new').sort((a, b) => a.at - b.at), upcoming: bs.filter((r) => r.status === 'confirmed' && r.at + r.min * 6e4 > now).sort((a, b) => a.at - b.at), past: bs.filter((r) => r.status !== 'new' && !(r.status === 'confirmed' && r.at + r.min * 6e4 > now)).sort((a, b) => b.at - a.at) };
    const list = groups[reqFilter];
    let h = '<div class="sec" style="margin-top:0"><h1>' + esc(t('Requests')) + '</h1><button class="btn sm" data-act="add">' + B.icon('plus') + esc(t('Add booking')) + '</button></div><div class="seg" style="margin-bottom:14px">' + [['new', 'New'], ['upcoming', 'Confirmed'], ['past', 'Past']].map(([k, n]) => '<button class="' + (reqFilter === k ? 'on' : '') + '" data-act="filter" data-id="' + k + '">' + esc(t(n)) + (groups[k].length && k !== 'past' ? ' · ' + groups[k].length : '') + '</button>').join('') + '</div>';
    if (!list.length) h += '<div class="card empty"><div class="e">' + (reqFilter === 'new' ? '📭' : '🗓️') + '</div><h3>' + esc(t(reqFilter === 'new' ? 'No new requests' : reqFilter === 'upcoming' ? 'No confirmed bookings coming up' : 'Nothing here yet')) + '</h3>' + (reqFilter === 'new' ? '<p class="small">' + esc(t('New requests appear here and on the Today screen.')) + '</p>' : '') + '</div>';
    else if (reqFilter === 'new') h += list.map((r) => '<div class="card" style="margin-top:10px"><div class="row" style="align-items:flex-start">' + when(r) + '<div class="grow"><div class="b">' + esc(r.name) + ' <span class="mute small" dir="ltr">' + esc(B.prettyPhone(r.phone)) + '</span></div><div class="small mute">' + esc(t(r.svcName)) + (p.staff.length > 1 ? ' · ' + esc(r.staffName) : '') + ' · ' + esc(M.dur(r.min)) + (r.price ? ' · ' + esc(B.money(r.price, p.currency)) : '') + '</div>' + (r.note ? '<div class="small" style="margin-top:4px">💬 ' + esc(r.note) + '</div>' : '') + '<div class="tiny mute" style="margin-top:4px">' + esc(r.ref) + ' · ' + esc(B.ago(r.created)) + '</div></div></div>' + clash(r) +
      '<div class="btns" style="margin-top:12px"><button class="btn danger" data-act="decline" data-id="' + r.id + '">' + B.icon('x') + esc(t('Decline')) + '</button><button class="btn wa" data-act="confirm" data-id="' + r.id + '">' + B.icon('wa') + esc(t('Confirm on WhatsApp')) + '</button></div></div>').join('');
    else h += '<div class="card" style="padding:0;overflow:hidden">' + list.slice(0, 200).map(row).join('') + '</div>';
    main.innerHTML = h;
  }
  const clash = (r) => { const c = bookings().find((x) => x.id !== r.id && x.status === 'confirmed' && x.staff === r.staff && r.at < x.at + x.min * 6e4 && x.at < r.at + r.min * 6e4); return c ? '<div class="banner" style="margin-top:10px"><span>⚠️</span><div class="small">' + esc(t('Overlaps with {0} at {1}', c.name, B.fmtTime(c.at, p.tz))) + '</div></div>' : ''; };

  function openReq(id) {
    const r = items.find((x) => x.id === id); if (!r) return; const past = r.at + r.min * 6e4 < Date.now();
    let a = '';
    if (r.status === 'new') a = '<button class="btn danger" data-act="decline" data-id="' + id + '">' + esc(t('Decline')) + '</button><button class="btn wa" data-act="confirm" data-id="' + id + '">' + B.icon('wa') + esc(t('Confirm on WhatsApp')) + '</button>';
    else if (r.status === 'confirmed' && !past) a = '<button class="btn wa" data-act="remind" data-id="' + id + '">' + B.icon('bell') + esc(t('Send reminder')) + '</button><button class="btn" data-act="move" data-id="' + id + '">' + B.icon('clock') + esc(t('Reschedule')) + '</button><button class="btn danger" data-act="cancel" data-id="' + id + '">' + esc(t('Cancel booking')) + '</button>';
    else if (r.status === 'confirmed') a = '<button class="btn p" data-act="st" data-st="done" data-id="' + id + '">' + B.icon('check') + esc(t('Came')) + '</button><button class="btn danger" data-act="st" data-st="noshow" data-id="' + id + '">' + esc(t('No-show')) + '</button>';
    else a = '<button class="btn ghost" data-act="st" data-st="confirmed" data-id="' + id + '">' + esc(t('Mark as confirmed again')) + '</button>';
    B.sheet('<div class="row between"><span class="chip acc">' + esc(r.ref) + '</span>' + chip(r) + '</div><h2 style="margin-top:12px">' + esc(r.name) + '</h2><a class="mute" dir="ltr" href="tel:+' + esc(r.phone) + '">' + esc(B.prettyPhone(r.phone)) + '</a>' +
      '<div class="card" style="margin-top:14px;box-shadow:none"><div class="b">' + esc(t(r.svcName)) + '</div><div class="mute">📅 ' + esc(B.fmtDate(r.at, { weekday: 'long', day: 'numeric', month: 'long' }, p.tz)) + ' · ' + esc(B.fmtTime(r.at, p.tz)) + '</div><div class="mute">⏱ ' + esc(M.dur(r.min)) + (r.price ? ' · ' + esc(B.money(r.price, p.currency)) : '') + (p.staff.length > 1 ? ' · ' + esc(r.staffName) : '') + '</div>' + (r.note ? '<div style="margin-top:6px">💬 ' + esc(r.note) + '</div>' : '') + '</div>' + clash(r) +
      '<div class="btns" style="margin-top:14px;flex-wrap:wrap">' + a + '</div><div class="btns" style="margin-top:8px"><a class="btn ghost sm" href="' + B.wa(r.phone, t('Hello {0}', r.name.split(' ')[0])) + '" target="_blank" rel="noopener">' + B.icon('wa') + esc(t('Message')) + '</a><a class="btn ghost sm" href="tel:+' + esc(r.phone) + '">' + B.icon('phone') + esc(t('Call')) + '</a></div>');
  }
  async function setSt(id, status, at) {
    try { const r = await api('POST', 'inbox/' + id, { status, at }); const i = items.findIndex((x) => x.id === id); if (i >= 0) items[i] = Object.assign(items[i], r.item); B.close(); render(); return true; }
    catch (e) { B.toast(B.errText(e), true); return false; }
  }

  /* ---------- Calendar ---------- */
  function vCalendar() {
    const days = []; const t0 = todayIso(); for (let i = -7; i < 60; i++) days.push(B.addDays(t0, i));
    if (!calDay) calDay = t0;
    const list = bookings().filter((r) => active(r) && z(r.at).iso === calDay).sort((a, b) => a.at - b.at);
    const count = (d) => bookings().filter((r) => active(r) && z(r.at).iso === d).length;
    const dow = new Date(calDay + 'T12:00:00Z').getUTCDay(); const hrs = p.hours[dow] || [];
    let h = '<div class="sec" style="margin-top:0"><h1>' + esc(t('Calendar')) + '</h1><button class="btn sm" data-act="add">' + B.icon('plus') + esc(t('Add booking')) + '</button></div>' +
      '<div class="pills" id="calDays" style="flex-wrap:nowrap;overflow-x:auto;padding-bottom:8px;scrollbar-width:thin">' + days.map((d) => { const ms = B.zepoch(d, '12:00', p.tz); const n = count(d); return '<button class="pill' + (d === calDay ? ' on' : '') + '" data-act="calDay" data-id="' + d + '" style="flex:none;flex-direction:column;min-width:62px;min-height:64px;line-height:1.15"><small>' + esc(d === t0 ? t('Today') : B.fmtDate(ms, { weekday: 'short', day: undefined, month: undefined }, p.tz)) + '</small><b style="font-size:18px">' + z(ms).d + '</b><small>' + (n ? '● ' + n : '&nbsp;') + '</small></button>'; }).join('') + '</div>' +
      '<div class="card" style="margin-top:8px"><div class="row between"><h2>' + esc(B.fmtDate(B.zepoch(calDay, '12:00', p.tz), { weekday: 'long', day: 'numeric', month: 'long' }, p.tz)) + '</h2><span class="small mute">' + (hrs.length ? esc(hrs.map((x) => x.join('–')).join(', ')) : esc(t('Closed'))) + '</span></div>';
    if (!list.length) h += '<div class="empty" style="padding:26px 0 6px"><div class="e">🗓️</div><h3>' + esc(t('No bookings on this day')) + '</h3></div>';
    else h += '<div class="agenda" style="margin:8px -18px -18px">' + list.map(row).join('') + '</div>';
    h += '</div>';
    if (isPro()) h += '<div class="center" style="margin-top:16px"><button class="btn ghost sm" data-act="csv">' + B.icon('down') + esc(t('Export bookings (CSV)')) + '</button></div>';
    main.innerHTML = h;
    const on = $('#calDays .on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  function addBooking() {
    const cc = (B.CODES.find((c) => p.phone.startsWith(c[0])) || ['974'])[0]; const d = calDay || todayIso();
    const s = B.sheet('<h2>' + esc(t('Add a booking')) + '</h2><p class="mute small">' + esc(t('For walk-ins and bookings made by phone. It blocks the time on your page.')) + '</p><form id="addF" onsubmit="return false" style="margin-top:12px">' +
      '<label class="f"><span>' + esc(t('Service')) + '</span><select class="in" name="service">' + p.services.map((x) => '<option value="' + x.id + '">' + esc(t(x.name)) + ' · ' + esc(M.dur(x.min)) + '</option>').join('') + '</select></label>' +
      (p.staff.length > 1 ? '<label class="f"><span>' + esc(t('With')) + '</span><select class="in" name="staff">' + p.staff.map((x) => '<option value="' + x.id + '">' + esc(x.name) + '</option>').join('') + '</select></label>' : '') +
      '<div class="grid g2"><label class="f"><span>' + esc(t('Day')) + '</span><input class="in" type="date" name="day" value="' + d + '"></label><label class="f"><span>' + esc(t('Time')) + '</span><input class="in" type="time" name="time" step="300" value="' + nextHalfHour() + '"></label></div>' +
      '<label class="f"><span>' + esc(t('Customer name')) + '</span><input class="in" name="name" required></label><label class="f"><span>' + esc(t('WhatsApp number')) + '</span>' + B.phoneInput('phone', '', cc) + '</label>' +
      '<label class="sw"><input type="checkbox" name="send" checked><span>' + esc(t('Send the confirmation on WhatsApp')) + '</span></label></form><div class="btns" style="margin-top:12px"><button class="btn" onclick="B.close()">' + esc(t('Cancel')) + '</button><button class="btn p" id="addGo">' + esc(t('Add booking')) + '</button></div>', { sticky: true });
    $('#addGo', s).onclick = async () => {
      const f = $('#addF', s); const name = f.name.value.trim(); const phone = B.phoneFrom(f, 'phone');
      if (name.length < 2 || phone.length < 8) return B.toast(t('Please add the name and WhatsApp number.'), true);
      const at = B.zepoch(f.day.value, f.time.value, p.tz); const svc = p.services.find((x) => x.id === f.service.value); const staff = f.staff ? f.staff.value : p.staff[0].id;
      const send = f.send.checked; const w = send ? window.open('about:blank', '_blank') : null; // open now so the browser does not block it
      try {
        const r = await api('POST', 'req', { service: svc.id, staff, at, name, phone, status: 'confirmed' });
        await poll(); const it = items.find((x) => x.id === r.id) || { name, phone, at, min: svc.min, price: svc.price, svcName: svc.name, ref: r.ref };
        if (w) w.location = B.wa(phone, M.msg.confirm(p, mine(it)));
        B.close(); B.toast(t('Booking added')); calDay = z(at).iso; render();
      } catch (e) { if (w) w.close(); B.toast(e.code === 'taken_slot' ? t('That time overlaps another booking.') : B.errText(e), true); }
    };
  }
  const nextHalfHour = () => { const x = z(Math.ceil(Date.now() / 18e5) * 18e5); return String(x.hh).padStart(2, '0') + ':' + String(x.mm).padStart(2, '0'); };

  function moveSheet(id) {
    const r = items.find((x) => x.id === id); const zz = z(r.at);
    const s = B.sheet('<h2>' + esc(t('Reschedule')) + '</h2><p class="mute small">' + esc(r.name) + ' · ' + esc(t(r.svcName)) + '</p><div class="grid g2" style="margin-top:12px"><label class="f"><span>' + esc(t('Day')) + '</span><input class="in" type="date" id="mvD" value="' + zz.iso + '"></label><label class="f"><span>' + esc(t('Time')) + '</span><input class="in" type="time" id="mvT" step="300" value="' + String(zz.hh).padStart(2, '0') + ':' + String(zz.mm).padStart(2, '0') + '"></label></div><div class="btns"><button class="btn" onclick="B.close()">' + esc(t('Cancel')) + '</button><button class="btn wa" id="mvGo">' + B.icon('wa') + esc(t('Move and tell on WhatsApp')) + '</button></div>');
    $('#mvGo', s).onclick = async () => { const at = B.zepoch($('#mvD', s).value, $('#mvT', s).value, p.tz); B.openWa(r.phone, M.msg.moved(p, mine(Object.assign({}, r, { at })))); if (await setSt(id, 'confirmed', at)) B.toast(t('Booking moved')); };
  }

  /* ---------- Services, team and hours ---------- */
  function vServices() {
    let h = '<div class="sec" style="margin-top:0"><h1>' + esc(t('Services')) + '</h1><button class="btn sm p" data-act="svcEdit" data-id="">' + B.icon('plus') + esc(t('Add')) + '</button></div>' +
      '<div class="split"><div><div class="card" style="padding:0;overflow:hidden">' + (p.services.length ? p.services.map((s) => '<button class="li" data-act="svcEdit" data-id="' + s.id + '"><div class="ic">' + M.typeOf(p.type)[1] + '</div><div class="grow"><div class="t ell">' + esc(t(s.name)) + '</div><div class="s">' + esc(M.dur(s.min)) + (s.desc ? ' · ' + esc(s.desc) : '') + '</div></div><b>' + esc(M.price(s, p.currency)) + '</b></button>').join('') : '<div class="empty"><h3>' + esc(t('No services yet')) + '</h3></div>') + '</div>' +
      '<div class="sec"><h2>' + esc(t('Team')) + '</h2>' + (isPro() ? '' : '<span class="chip pro">★ Pro</span>') + '</div><div class="card" style="padding:0;overflow:hidden">' + p.staff.map((s) => '<button class="li" data-act="staffEdit" data-id="' + s.id + '"><div class="ic">' + B.icon('user') + '</div><div class="grow"><div class="t">' + esc(s.name) + '</div><div class="s">' + ((s.off || []).length ? esc(t('Day off: {0}', s.off.map((d) => B.dayName(d)).join(', '))) : esc(t('Works every open day'))) + '</div></div>' + B.icon('chev', 'flip') + '</button>').join('') + '<button class="li" data-act="staffEdit" data-id=""><div class="ic">' + B.icon('plus') + '</div><div class="grow"><div class="t">' + esc(t('Add a team member')) + '</div><div class="s">' + esc(t('Customers can choose who they book with.')) + '</div></div></button></div></div>' +
      '<div><div class="sec hours-h"><h2>' + esc(t('Opening hours')) + '</h2></div><div class="card">' + hoursEditor(p.hours) + '<div class="sec" style="margin-top:18px"><h2>' + esc(t('Booking rules')) + '</h2></div>' +
      '<label class="f"><span>' + esc(t('Times shown every')) + '</span><select class="in" id="rStep">' + [10, 15, 20, 30, 60].map((n) => '<option value="' + n + '"' + (p.step === n ? ' selected' : '') + '>' + n + ' ' + esc(t('min')) + '</option>').join('') + '</select></label>' +
      '<label class="f"><span>' + esc(t('Earliest booking')) + '</span><select class="in" id="rLead">' + [[0, 'Any time'], [30, '30 minutes ahead'], [60, '1 hour ahead'], [120, '2 hours ahead'], [240, '4 hours ahead'], [1440, '1 day ahead']].map(([n, l]) => '<option value="' + n + '"' + (p.lead === n ? ' selected' : '') + '>' + esc(t(l)) + '</option>').join('') + '</select></label>' +
      '<label class="f"><span>' + esc(t('How far ahead customers can book')) + '</span><select class="in" id="rHor">' + [7, 14, 30, 60].map((n) => '<option value="' + n + '"' + (p.horizon === n ? ' selected' : '') + '>' + esc(t('{0} days', n)) + '</option>').join('') + '</select></label>' +
      '<button class="btn p block" data-act="saveHours">' + esc(t('Save hours and rules')) + '</button></div></div></div>';
    main.innerHTML = h;
  }
  async function saveProfile(patch, msg) {
    try { const r = await api('PUT', '', { profile: patch }); p = r.profile; plan = r.plan; B.toast(msg || t('Saved')); render(); return true; }
    catch (e) { B.toast(B.errText(e), true); return false; }
  }
  function svcEdit(id) {
    const s = p.services.find((x) => x.id === id) || { id: '', name: '', desc: '', min: 30, price: 0, from: false };
    const sh = B.sheet('<h2>' + esc(id ? t('Edit service') : t('New service')) + '</h2><form id="sf" onsubmit="return false" style="margin-top:12px"><label class="f"><span>' + esc(t('Name')) + '</span><input class="in" name="name" value="' + esc(t(s.name)) + '" maxlength="60" autofocus></label><label class="f"><span>' + esc(t('Short description (optional)')) + '</span><input class="in" name="desc" value="' + esc(s.desc) + '" maxlength="160"></label>' +
      '<div class="grid g2"><label class="f"><span>' + esc(t('Minutes')) + '</span><input class="in" name="min" type="number" inputmode="numeric" min="5" step="5" value="' + s.min + '"></label><label class="f"><span>' + esc(t('Price')) + ' (' + p.currency + ')</span><input class="in" name="price" inputmode="decimal" value="' + (s.price ? B.plain(s.price) : '') + '" placeholder="0"></label></div>' +
      '<label class="sw"><input type="checkbox" name="from"' + (s.from ? ' checked' : '') + '><span>' + esc(t('Show as a starting price ("from")')) + '</span></label></form><div class="btns" style="margin-top:12px">' + (id ? '<button class="btn danger" id="sDel">' + B.icon('trash') + '</button>' : '') + '<button class="btn" onclick="B.close()">' + esc(t('Cancel')) + '</button><button class="btn p" id="sGo">' + esc(t('Save')) + '</button></div>');
    $('#sGo', sh).onclick = async () => { const f = $('#sf', sh); const n = { id: s.id || B.uid(), name: f.name.value.trim(), desc: f.desc.value.trim(), min: Math.max(5, +f.min.value || 30), price: B.cents(f.price.value), from: f.from.checked, cat: s.cat || '' }; if (!n.name) return B.toast(t('Please add a name.'), true); const list = p.services.slice(); const i = list.findIndex((x) => x.id === s.id); if (i >= 0) list[i] = n; else list.push(n); if (await saveProfile({ services: list })) B.close(); };
    if (id) $('#sDel', sh).onclick = async () => { if (p.services.length < 2) return B.toast(t('Keep at least one service.'), true); if (await B.confirm(t('Delete this service?'), t(s.name), t('Delete'), true)) saveProfile({ services: p.services.filter((x) => x.id !== id) }); };
  }
  function staffEdit(id) {
    if (!id && !isPro()) return proSheet(t('Add your team'));
    const s = p.staff.find((x) => x.id === id) || { id: '', name: '', off: [] };
    const sh = B.sheet('<h2>' + esc(id ? t('Team member') : t('Add a team member')) + '</h2><form id="tf" onsubmit="return false" style="margin-top:12px"><label class="f"><span>' + esc(t('Name')) + '</span><input class="in" name="name" value="' + esc(s.name) + '" maxlength="40" autofocus></label><div class="small b" style="margin:6px 0">' + esc(t('Days off')) + '</div><div class="pills">' + DAYS_ORDER.map((d) => '<label class="pill' + ((s.off || []).includes(d) ? ' on' : '') + '" style="cursor:pointer"><input type="checkbox" name="off" value="' + d + '"' + ((s.off || []).includes(d) ? ' checked' : '') + ' hidden onchange="this.parentNode.classList.toggle(\'on\',this.checked)">' + esc(B.dayName(d)) + '</label>').join('') + '</div></form><div class="btns" style="margin-top:16px">' + (id && p.staff.length > 1 ? '<button class="btn danger" id="tDel">' + B.icon('trash') + '</button>' : '') + '<button class="btn" onclick="B.close()">' + esc(t('Cancel')) + '</button><button class="btn p" id="tGo">' + esc(t('Save')) + '</button></div>');
    $('#tGo', sh).onclick = async () => { const f = $('#tf', sh); const n = { id: s.id || B.uid(), name: f.name.value.trim(), off: $$('[name=off]', f).filter((c) => c.checked).map((c) => +c.value) }; if (!n.name) return B.toast(t('Please add a name.'), true); const list = p.staff.slice(); const i = list.findIndex((x) => x.id === s.id); if (i >= 0) list[i] = n; else list.push(n); if (await saveProfile({ staff: list })) B.close(); };
    const del = $('#tDel', sh); if (del) del.onclick = async () => { if (await B.confirm(t('Remove {0}?', s.name), t('Their existing bookings stay in your list.'), t('Remove'), true)) saveProfile({ staff: p.staff.filter((x) => x.id !== id) }); };
  }

  /* ---------- Settings ---------- */
  function vSettings() {
    const cc = (B.CODES.find((c) => p.phone.startsWith(c[0])) || ['974'])[0];
    let h = '<h1>' + esc(t('Settings')) + '</h1><div class="split" style="margin-top:16px"><div><form id="pf" class="card" onsubmit="return false"><h2 style="margin-bottom:12px">' + esc(t('Business profile')) + '</h2>' +
      '<div class="row" style="gap:14px;margin-bottom:14px"><div class="thumb" style="width:72px;height:72px">' + (p.logo ? '<img src="' + B.imgUrl(acct.slug, p.logo) + '" alt="">' : M.typeOf(p.type)[1]) + '</div><div class="grow"><label class="btn sm" style="cursor:pointer">' + B.icon('img') + esc(t(p.logo ? 'Change logo' : 'Add logo')) + '<input type="file" accept="image/*" hidden data-img="logo"></label>' + (p.logo ? ' <button class="btn ghost sm" data-act="rmImg" data-id="logo">' + esc(t('Remove')) + '</button>' : '') + '</div></div>' +
      '<div class="cover-pv" style="' + (p.cover ? 'background-image:url(' + B.imgUrl(acct.slug, p.cover) + ')' : '') + '"></div><label class="btn sm" style="cursor:pointer">' + B.icon('img') + esc(t(p.cover ? 'Change cover photo' : 'Add cover photo')) + '<input type="file" accept="image/*" hidden data-img="cover"></label>' + (p.cover ? ' <button class="btn ghost sm" data-act="rmImg" data-id="cover">' + esc(t('Remove')) + '</button>' : '') + '<div style="height:14px"></div>' +
      '<label class="f"><span>' + esc(t('Business name')) + '</span><input class="in" name="name" value="' + esc(p.name) + '" maxlength="60"></label>' +
      '<label class="f"><span>' + esc(t('One line about you (optional)')) + '</span><input class="in" name="tagline" value="' + esc(p.tagline) + '" maxlength="140"></label>' +
      '<label class="f"><span>' + esc(t('Type of business')) + '</span><select class="in" name="type">' + M.TYPES.map(([k, e, n]) => '<option value="' + k + '"' + (k === p.type ? ' selected' : '') + '>' + e + ' ' + esc(t(n)) + '</option>').join('') + '</select></label>' +
      '<label class="f"><span>' + esc(t('WhatsApp number for bookings')) + '</span>' + B.phoneInput('phone', p.phone, cc) + '</label>' +
      '<div class="grid g2"><label class="f"><span>' + esc(t('City or area')) + '</span><input class="in" name="city" value="' + esc(p.city) + '" maxlength="60"></label><label class="f"><span>' + esc(t('Instagram (optional)')) + '</span><input class="in" name="instagram" value="' + esc(p.instagram) + '" placeholder="yourname" dir="ltr"></label></div>' +
      '<label class="f"><span>' + esc(t('Address (sent in confirmations)')) + '</span><input class="in" name="address" value="' + esc(p.address) + '" maxlength="160"></label>' +
      '<label class="f"><span>' + esc(t('Google Maps link (optional)')) + '</span><input class="in" name="maps" value="' + esc(p.maps) + '" placeholder="https://maps.app.goo.gl/…" dir="ltr"></label>' +
      '<label class="f"><span>' + esc(t('Note shown on your page (optional)')) + '</span><textarea class="in" name="note" rows="2" maxlength="300">' + esc(p.note) + '</textarea></label>' +
      '<div class="grid g2"><label class="f"><span>' + esc(t('Currency')) + '</span><select class="in" name="currency">' + B.CURRENCIES.map((c) => '<option' + (c === p.currency ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></label><label class="f"><span>' + esc(t('Page language')) + '</span><select class="in" name="lang">' + [['en', 'English'], ['ar', 'العربية'], ['fr', 'Français']].map(([k, n]) => '<option value="' + k + '"' + (k === p.lang ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label></div>' +
      '<div class="small b" style="margin:4px 0 8px">' + esc(t('Colour')) + '</div><div class="row wrap" id="sw">' + COLORS.map((c) => '<button type="button" class="swatch' + (c.toLowerCase() === p.color.toLowerCase() ? ' on' : '') + '" style="background:' + c + '" data-c="' + c + '" aria-label="' + c + '"></button>').join('') + '</div><input type="hidden" name="color" value="' + esc(p.color) + '">' +
      '<label class="f" style="margin-top:14px"><span>' + esc(t('Deposit payment link (optional)')) + ' <span class="chip pro">★ Pro</span></span><input class="in" name="deposit" value="' + esc(p.deposit) + '" placeholder="https://…" dir="ltr"' + (isPro() ? '' : ' disabled') + '><small class="hint">' + esc(t('Added to the confirmation message, for example your SkipCash or bank payment link.')) + '</small></label>' +
      '<button class="btn p block" data-act="saveProfile">' + esc(t('Save profile')) + '</button></form></div><div>' +
      planCard() +
      '<div class="card"><h2>' + esc(t('Your devices')) + '</h2><p class="small mute" style="margin:6px 0 12px">' + esc(t('Your owner link signs a phone or computer in to this page. Keep it private, like a password.')) + '</p><div class="btns"><button class="btn" data-act="ownerLink">' + B.icon('lock') + esc(t('Owner link')) + '</button><button class="btn" data-act="ownerQr">' + B.icon('qr') + esc(t('Add a device')) + '</button></div></div>' +
      '<div class="card"><h2>' + esc(t('Your booking link')) + '</h2><div class="big-link" style="margin:8px 0 12px">' + esc(link().replace(/^https?:\/\//, '')) + '</div><div class="btns"><button class="btn" data-act="copyLink">' + B.icon('copy') + esc(t('Copy link')) + '</button><button class="btn" data-act="qr">' + B.icon('qr') + esc(t('QR code')) + '</button></div></div>' +
      '<div class="card"><h2>' + esc(t('Danger zone')) + '</h2><div class="btns" style="margin-top:12px"><button class="btn" data-act="signOut">' + esc(t('Sign out of this device')) + '</button><button class="btn danger" data-act="deletePage">' + B.icon('trash') + esc(t('Delete my page')) + '</button></div></div>' +
      '<p class="small mute center" style="margin-top:16px">' + esc(t('Customer details are kept for 90 days, then deleted.')) + ' <a href="/solutions/business/mawid/#privacy">' + esc(t('Privacy')) + '</a></p></div></div>';
    main.innerHTML = h;
    $$('#sw .swatch').forEach((b) => { b.onclick = () => { $$('#sw .swatch').forEach((x) => x.classList.remove('on')); b.classList.add('on'); $('#pf').color.value = b.dataset.c; document.documentElement.style.setProperty('--acc', b.dataset.c); }; });
  }
  function planCard() {
    if (isPro()) return '<div class="card"><div class="row between"><h2>' + esc(t('Your plan')) + '</h2><span class="chip pro">★ Pro</span></div><p class="small mute" style="margin:6px 0 0">' + esc(license && license.until ? t('Active until {0}', B.fmtDate(license.until, { year: 'numeric', weekday: undefined })) : t('Active')) + (license && license.trial ? ' · ' + esc(t('Free trial')) : '') + '</p>' + (license && license.trial ? '<button class="btn sm p" style="margin-top:12px" data-act="pro">' + esc(t('Keep Pro')) + '</button>' : '') + '</div>';
    return '<div class="card"><div class="row between"><h2>' + esc(t('Your plan')) + '</h2><span class="chip">' + esc(t('Free')) + '</span></div><p class="small mute" style="margin:6px 0 12px">' + esc(t('{0} of 50 free bookings used this month.', usage.month)) + '</p><div style="height:8px;border-radius:4px;background:var(--bg2);overflow:hidden"><div style="height:100%;width:' + Math.min(100, usage.month * 2) + '%;background:var(--acc)"></div></div><button class="btn p block" style="margin-top:14px" data-act="pro">★ ' + esc(t('Go Pro')) + '</button></div>';
  }
  function proSheet(title) {
    B.pro({ app: 'mawid', title: title || t('Mawid Pro'), why: t('For busy businesses and teams.'), perks: [t('Unlimited bookings'), t('Up to 15 team members, each with their own calendar'), t('Deposit link in every confirmation'), t('No "Made with Mawid" badge'), t('Cover photo and export to Excel (CSV)')], price: '$15', period: t('a month'), checkout: '',
      onKey: async (k) => { await api('POST', 'license', { key: k }); await boot(); } });
  }
  function readySheet(first) {
    const s = B.sheet('<div class="center">' + (first ? '<div style="font-size:46px">🎉</div><h2>' + esc(t('Your booking page is live')) + '</h2>' : '<h2>' + esc(t('Your booking link')) + '</h2>') + '<div class="qr" style="max-width:220px;margin:16px auto">' + B.qrSvg(link()) + '</div><div class="big-link">' + esc(link().replace(/^https?:\/\//, '')) + '</div></div>' +
      '<div class="grid g2" style="margin-top:16px"><button class="btn" data-act="copyLink">' + B.icon('copy') + esc(t('Copy link')) + '</button><a class="btn" href="/b/' + esc(acct.slug) + '" target="_blank" rel="noopener">' + B.icon('eye') + esc(t('Open my page')) + '</a></div><button class="btn" style="margin-top:10px;width:100%" data-act="printQr">' + B.icon('print') + esc(t('Print a poster for the counter')) + '</button>' +
      (first ? '<div class="banner" style="margin-top:16px"><span>🔑</span><div class="grow"><b>' + esc(t('Save your owner link')) + '</b><div class="small mute">' + esc(t('It is the only way to open this dashboard on another phone or if you clear your browser. Send it to yourself on WhatsApp.')) + '</div><div class="btns" style="margin-top:10px"><a class="btn sm wa" href="' + B.wa('', t('My Mawid owner link (keep it private): {0}', ownerLink())) + '" target="_blank" rel="noopener">' + B.icon('wa') + esc(t('Send to myself')) + '</a><button class="btn sm" data-act="copyOwner">' + B.icon('copy') + esc(t('Copy')) + '</button></div></div></div>' : '') +
      '<button class="btn p block" style="margin-top:14px" onclick="B.close()">' + esc(t('Done')) + '</button>');
    return s;
  }
  function printQr() {
    const w = window.open('', '_blank'); if (!w) return;
    w.document.write('<!doctype html><meta charset="utf-8"><title>' + esc(p.name) + '</title><style>body{font-family:system-ui,sans-serif;text-align:center;padding:40px;color:#111}h1{font-size:40px;margin:0}p{font-size:22px}.q{width:340px;margin:24px auto}.q svg{width:100%;height:auto}.u{font-size:20px;font-weight:700}</style><h1>' + esc(p.name) + '</h1><p>' + esc(t('Book your next appointment')) + '<br>' + esc(t('Scan with your phone camera')) + '</p><div class="q">' + B.qrSvg(link(), { margin: 1 }) + '</div><div class="u">' + esc(link().replace(/^https?:\/\//, '')) + '</div><script>setTimeout(()=>print(),300)<\/script>');
    w.document.close();
  }
  function csv() {
    const rows = [['Ref', 'Status', 'Date', 'Time', 'Service', 'Minutes', 'Price', 'Staff', 'Customer', 'Phone', 'Note']].concat(bookings().sort((a, b) => a.at - b.at).map((r) => { const x = z(r.at); return [r.ref, r.status, x.iso, String(x.hh).padStart(2, '0') + ':' + String(x.mm).padStart(2, '0'), r.svcName, r.min, B.plain(r.price), r.staffName, r.name, '+' + r.phone, r.note || '']; }));
    const s = '﻿' + rows.map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'text/csv' })); a.download = 'mawid-' + acct.slug + '-bookings.csv'; a.click();
  }

  /* ---------- one click handler for everything ---------- */
  const ACT = {
    start: () => { ob.step = 0; onboarding(); }, haveLink: () => { const s = B.sheet('<h2>' + esc(t('Open my page on this device')) + '</h2><p class="mute small">' + esc(t('Paste the owner link you saved when you created your page.')) + '</p><input class="in" id="olk" dir="ltr" placeholder="https://…#k=…" style="margin-top:10px"><div class="btns" style="margin-top:12px"><button class="btn" onclick="B.close()">' + esc(t('Cancel')) + '</button><button class="btn p" id="olGo">' + esc(t('Open')) + '</button></div>'); $('#olGo', s).onclick = () => { const m = /#k=([a-z0-9-]+)\.([A-Za-z0-9_-]{20,})/.exec($('#olk', s).value); if (!m) return B.toast(t('That is not an owner link.'), true); acct = { slug: m[1], key: m[2] }; B.set(ACCOUNT, acct); B.close(); boot(); }; },
    obType: (id) => { ob.type = id; ob.services = []; ob.color = { salon: '#DB2777', nails: '#BE123C', barber: '#111827', clinic: '#0F766E', physio: '#2563EB', car: '#2563EB', fitness: '#15803D', photo: '#B45309' }[id] || COLORS[0]; document.documentElement.style.setProperty('--acc', ob.color); saveDraft(); ob.step = 1; onboarding(); },
    obNext, obBack: () => { readOb(); ob.step--; saveDraft(); onboarding(); }, obCancel: () => { ob = { step: 0, type: '', name: '', phone: '', city: '', slug: '', services: [], hours: M.DEFAULT_HOURS, lang: B.lang, currency: 'QAR', color: COLORS[0] }; B.del('mawid.draft'); welcome(); },
    obAdd: () => { readOb(); ob.services.push({ id: B.uid(), name: '', min: 30, price: 0 }); onboarding(); const ins = $$('#svcs [name=n]'); ins[ins.length - 1].focus(); },
    obDel: (i) => { readOb(); ob.services.splice(+i, 1); onboarding(); },
    hBreak: (id, b) => { const r = b.closest('.hrow'); const tt = r.querySelector('.tt'); b.outerHTML = '<span class="tiny mute">&amp;</span><input class="in" type="time" name="a2" value="16:00"> – <input class="in" type="time" name="b2" value="22:00"><button class="ibtn" data-act="hBreakDel">' + B.icon('x') + '</button>'; const b1 = tt.querySelector('[name=b1]'); if (b1.value > '13:00') b1.value = '13:00'; },
    hBreakDel: (id, b) => { const tt = b.closest('.tt'); ['a2', 'b2'].forEach((n) => tt.querySelector('[name=' + n + ']').remove()); tt.querySelector('.tiny').remove(); b.outerHTML = '<button class="btn ghost sm" data-act="hBreak">' + esc(t('+ Break')) + '</button>'; },
    hCopy: () => { const h = readHours(); const first = DAYS_ORDER.find((d) => h[d].length); if (first == null) return; DAYS_ORDER.forEach((d) => { if (h[d].length) h[d] = h[first].map((x) => x.slice()); }); const tmp = document.createElement('div'); tmp.innerHTML = hoursEditor(h); $('#hours').replaceWith(tmp.firstElementChild); B.toast(t('Copied')); },
    tab: (id) => { tab = id; B.set('mawid.tab', id); render(); scrollTo(0, 0); }, filter: (id) => { reqFilter = id; render(); }, calDay: (id) => { calDay = id; render(); },
    open: openReq, add: addBooking, move: (id) => moveSheet(id), csv: () => (isPro() ? csv() : proSheet()),
    confirm: (id) => { const r = items.find((x) => x.id === id); B.openWa(r.phone, M.msg.confirm(p, mine(r))); setSt(id, 'confirmed').then((ok) => ok && B.toast(t('Confirmed'))); },
    decline: async (id) => { const r = items.find((x) => x.id === id); B.openWa(r.phone, M.msg.decline(p, mine(r))); if (await setSt(id, 'declined')) B.toast(t('Declined. The time is free again.')); },
    remind: (id) => { const r = items.find((x) => x.id === id); B.openWa(r.phone, M.msg.remind(p, mine(r))); },
    cancel: async (id) => { const r = items.find((x) => x.id === id); if (!(await B.confirm(t('Cancel this booking?'), r.name + ' · ' + B.fmtTime(r.at, p.tz), t('Cancel booking'), true))) return; B.openWa(r.phone, M.msg.decline(p, mine(r))); setSt(id, 'cancelled'); },
    st: (id, b) => setSt(id, b.dataset.st),
    svcEdit, staffEdit, pro: () => proSheet(),
    saveHours: () => saveProfile({ hours: readHours(), step: +$('#rStep').value, lead: +$('#rLead').value, horizon: +$('#rHor').value }),
    saveProfile: () => { const f = $('#pf'); const d = B.formData(f); d.phone = B.phoneFrom(f, 'phone'); delete d.phone_cc; if (!isPro()) delete d.deposit; saveProfile(d); },
    rmImg: (id) => saveProfile({ [id]: '' }),
    copyLink: () => B.copy(link()), shareLink: () => B.share(p.name, t('Book your next appointment with {0} here:', p.name), link()), qr: () => readySheet(false), printQr,
    copyOwner: () => B.copy(ownerLink()),
    ownerLink: () => { const s = B.sheet('<h2>' + esc(t('Owner link')) + '</h2><p class="mute small">' + esc(t('Anyone with this link can manage your page. Only share it with people you trust.')) + '</p><div class="in" dir="ltr" style="word-break:break-all;height:auto;padding:12px;margin-top:10px;font-size:13px">' + esc(ownerLink()) + '</div><div class="btns" style="margin-top:12px"><a class="btn wa" href="' + B.wa('', t('My Mawid owner link (keep it private): {0}', ownerLink())) + '" target="_blank" rel="noopener">' + B.icon('wa') + esc(t('Send to myself')) + '</a><button class="btn" data-act="copyOwner">' + B.icon('copy') + esc(t('Copy')) + '</button></div>'); return s; },
    ownerQr: () => B.sheet('<div class="center"><h2>' + esc(t('Add a device')) + '</h2><p class="mute small">' + esc(t('Scan this with the camera of the other phone. Keep it private.')) + '</p><div class="qr" style="max-width:240px;margin:14px auto">' + B.qrSvg(ownerLink(), { ec: 'L' }) + '</div><button class="btn p" onclick="B.close()">' + esc(t('Done')) + '</button></div>'),
    signOut: async () => { if (!(await B.confirm(t('Sign out of this device?'), t('You will need your owner link to come back.'), t('Sign out'), true))) return; B.del(ACCOUNT); location.reload(); },
    deletePage: async () => { if (!(await B.confirm(t('Delete your booking page?'), t('Your link stops working and all bookings are deleted. This cannot be undone.'), t('Delete forever'), true))) return; try { await api('DELETE'); B.del(ACCOUNT); location.reload(); } catch (e) { B.toast(B.errText(e), true); } },
    reload: () => location.reload(),
  };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const f = ACT[b.dataset.act]; if (!f) return; e.preventDefault(); f(b.dataset.id, b); });
  document.addEventListener('change', async (e) => {
    const inp = e.target.closest('[data-img]'); if (!inp || !inp.files[0]) return;
    const which = inp.dataset.img; if (which === 'cover' && !isPro() && p.logo && !p.cover) { /* free plan has room for a logo and a cover */ }
    B.toast(t('Uploading…'));
    try { const data = await B.compress(inp.files[0], which === 'logo' ? 400 : 1400, 0.75); const r = await api('POST', 'img', { data }); await saveProfile({ [which]: r.id }, t('Photo saved')); }
    catch (er) { B.toast(B.errText(er.code ? er : { code: 'image' }), true); }
  });

  B.words(`
Your booking page, ready in 3 minutes|صفحة حجوزاتك جاهزة في 3 دقائق|Votre page de réservation, prête en 3 minutes
Customers pick a service and a free time. You get the request and confirm it on WhatsApp in one tap.|يختار العملاء الخدمة والوقت المتاح. يصلك الطلب وتؤكده على واتساب بلمسة واحدة.|Vos clients choisissent une prestation et un créneau libre. Vous recevez la demande et la confirmez sur WhatsApp en un geste.
No more back-and-forth to find a time|لا مزيد من الرسائل المتكررة لإيجاد وقت|Fini les allers-retours pour trouver un créneau
Never double-booked|لا حجز مزدوج أبداً|Jamais de double réservation
Confirm, remind and reschedule on WhatsApp|أكّد وذكّر وغيّر الموعد عبر واتساب|Confirmez, rappelez et déplacez sur WhatsApp
Free for up to 50 bookings a month|مجاني حتى 50 حجزاً في الشهر|Gratuit jusqu'à 50 réservations par mois
Create my booking page|أنشئ صفحة حجوزاتي|Créer ma page de réservation
I already have a page|لدي صفحة بالفعل|J'ai déjà une page
What kind of business?|ما نوع نشاطك؟|Quel type d'activité ?
We will suggest services to start with. You can change everything later.|سنقترح عليك خدمات للبدء. يمكنك تغيير كل شيء لاحقاً.|Nous proposons des prestations pour commencer. Vous pourrez tout modifier.
About your business|عن نشاطك|Votre activité
Business name|اسم النشاط|Nom de l'activité
WhatsApp number for bookings|رقم واتساب للحجوزات|Numéro WhatsApp pour les réservations
City or area|المدينة أو المنطقة|Ville ou quartier
Your link|رابطك|Votre lien
Currency|العملة|Devise
Page language|لغة الصفحة|Langue de la page
Checking…|جارٍ التحقق…|Vérification…
Available|متاح|Disponible
Your services|خدماتك|Vos prestations
Name, length in minutes and price. Leave the price empty if it is free.|الاسم والمدة بالدقائق والسعر. اترك السعر فارغاً إذا كانت مجانية.|Nom, durée en minutes et prix. Laissez le prix vide si c'est gratuit.
Service|الخدمة|Prestation
Minutes|الدقائق|Minutes
Price|السعر|Prix
Add a service|أضف خدمة|Ajouter une prestation
Opening hours|ساعات العمل|Horaires d'ouverture
Customers can only book inside these hours.|يمكن للعملاء الحجز ضمن هذه الساعات فقط.|Les clients ne peuvent réserver que pendant ces horaires.
Publish my page|انشر صفحتي|Publier ma page
Publishing…|جارٍ النشر…|Publication…
Add at least one service.|أضف خدمة واحدة على الأقل.|Ajoutez au moins une prestation.
Open at least one day.|افتح يوماً واحداً على الأقل.|Ouvrez au moins un jour.
+ Break|+ استراحة|+ Pause
Remove|إزالة|Retirer
Copy the first open day to all open days|انسخ أول يوم عمل إلى كل أيام العمل|Copier le premier jour ouvert sur tous les jours ouverts
Today|اليوم|Aujourd'hui
Requests|الطلبات|Demandes
Calendar|التقويم|Agenda
Services|الخدمات|Prestations
Settings|الإعدادات|Réglages
Mawid · booking page|موعد · صفحة الحجز|Mawid · page de réservation
Appointments on WhatsApp|مواعيد عبر واتساب|Rendez-vous sur WhatsApp
View my page|اعرض صفحتي|Voir ma page
View page|عرض الصفحة|Voir la page
New booking request|طلب حجز جديد|Nouvelle demande de réservation
New|جديد|Nouveau
Confirmed|مؤكد|Confirmé
Declined|مرفوض|Refusé
No-show|لم يحضر|Absent
Cancelled|ملغى|Annulé
Good morning|صباح الخير|Bonjour
Good afternoon|مساء الخير|Bon après-midi
Good evening|مساء الخير|Bonsoir
1 request waiting for you|طلب واحد بانتظارك|1 demande vous attend
{0} requests waiting for you|{0} طلبات بانتظارك|{0} demandes vous attendent
Confirm them on WhatsApp so customers know.|أكّدها على واتساب ليعرف العملاء.|Confirmez-les sur WhatsApp pour prévenir vos clients.
Bookings today|حجوزات اليوم|Réservations aujourd'hui
Next 7 days|الأيام السبعة القادمة|7 prochains jours
Expected today|المتوقع اليوم|Prévu aujourd'hui
Bookings this month|حجوزات هذا الشهر|Réservations ce mois-ci
Your free bookings for this month are used up|استُنفدت حجوزاتك المجانية لهذا الشهر|Vos réservations gratuites du mois sont épuisées
You are close to the free limit|اقتربت من الحد المجاني|Vous approchez de la limite gratuite
Customers will be asked to message you on WhatsApp instead. Pro has no limit.|سيُطلب من العملاء مراسلتك على واتساب بدلاً من ذلك. لا حدود في Pro.|Vos clients devront vous écrire sur WhatsApp. Pro est illimité.
See Pro|اطّلع على Pro|Voir Pro
Add booking|أضف حجزاً|Ajouter
Nothing booked today yet|لا حجوزات اليوم بعد|Aucune réservation aujourd'hui
Share your link so customers can book themselves.|شارك رابطك ليحجز العملاء بأنفسهم.|Partagez votre lien pour que vos clients réservent seuls.
Now|الآن|Maintenant
Your booking link|رابط الحجز الخاص بك|Votre lien de réservation
Put it in your Instagram bio, WhatsApp status and Google Maps listing.|ضعه في نبذة إنستغرام وحالة واتساب وصفحتك على خرائط Google.|Mettez-le dans votre bio Instagram, votre statut WhatsApp et votre fiche Google Maps.
QR code|رمز QR|QR code
Share on WhatsApp|شارك على واتساب|Partager sur WhatsApp
Book your next appointment with {0} here: {1}|احجز موعدك القادم مع {0} من هنا: {1}|Réservez votre prochain rendez-vous chez {0} ici : {1}
Book your next appointment with {0} here:|احجز موعدك القادم مع {0} من هنا:|Réservez votre prochain rendez-vous chez {0} ici :
Past|السابقة|Passées
No new requests|لا طلبات جديدة|Aucune nouvelle demande
No confirmed bookings coming up|لا حجوزات مؤكدة قادمة|Aucune réservation confirmée à venir
Nothing here yet|لا شيء هنا بعد|Rien pour l'instant
New requests appear here and on the Today screen.|تظهر الطلبات الجديدة هنا وفي شاشة اليوم.|Les nouvelles demandes apparaissent ici et sur l'écran Aujourd'hui.
Decline|رفض|Refuser
Confirm on WhatsApp|أكّد عبر واتساب|Confirmer sur WhatsApp
Overlaps with {0} at {1}|يتعارض مع {0} الساعة {1}|Chevauche {0} à {1}
Send reminder|أرسل تذكيراً|Envoyer un rappel
Reschedule|تغيير الموعد|Déplacer
Cancel booking|إلغاء الحجز|Annuler la réservation
Came|حضر|Venu
Mark as confirmed again|أعِد تعيينه كمؤكد|Remettre en confirmé
Message|رسالة|Message
Call|اتصال|Appeler
Confirmed|مؤكد|Confirmé
Declined. The time is free again.|تم الرفض. أصبح الوقت متاحاً من جديد.|Refusé. Le créneau est de nouveau libre.
Cancel this booking?|إلغاء هذا الحجز؟|Annuler cette réservation ?
No bookings on this day|لا حجوزات في هذا اليوم|Aucune réservation ce jour-là
Export bookings (CSV)|تصدير الحجوزات (CSV)|Exporter les réservations (CSV)
Add a booking|إضافة حجز|Ajouter une réservation
For walk-ins and bookings made by phone. It blocks the time on your page.|للزبائن الحاضرين والحجوزات الهاتفية. يحجز الوقت في صفحتك.|Pour les clients sans rendez-vous et les réservations par téléphone. Le créneau est bloqué sur votre page.
With|مع|Avec
Day|اليوم|Jour
Time|الوقت|Heure
Customer name|اسم العميل|Nom du client
Send the confirmation on WhatsApp|أرسل التأكيد على واتساب|Envoyer la confirmation sur WhatsApp
Please add the name and WhatsApp number.|يرجى إضافة الاسم ورقم واتساب.|Ajoutez le nom et le numéro WhatsApp.
Booking added|تمت إضافة الحجز|Réservation ajoutée
That time overlaps another booking.|هذا الوقت يتعارض مع حجز آخر.|Ce créneau chevauche une autre réservation.
Move and tell on WhatsApp|انقل وأبلغ عبر واتساب|Déplacer et prévenir sur WhatsApp
Booking moved|تم نقل الحجز|Réservation déplacée
Team|الفريق|Équipe
Day off: {0}|يوم الإجازة: {0}|Jour de repos : {0}
Works every open day|يعمل كل أيام العمل|Travaille tous les jours d'ouverture
Add a team member|أضف عضواً للفريق|Ajouter un membre
Customers can choose who they book with.|يمكن للعملاء اختيار من يحجزون معه.|Vos clients choisissent avec qui réserver.
No services yet|لا خدمات بعد|Aucune prestation
Booking rules|قواعد الحجز|Règles de réservation
Times shown every|إظهار الأوقات كل|Créneaux toutes les
Earliest booking|أقرب حجز ممكن|Réservation au plus tôt
Any time|في أي وقت|À tout moment
30 minutes ahead|قبل 30 دقيقة|30 minutes avant
1 hour ahead|قبل ساعة|1 heure avant
2 hours ahead|قبل ساعتين|2 heures avant
4 hours ahead|قبل 4 ساعات|4 heures avant
1 day ahead|قبل يوم|1 jour avant
How far ahead customers can book|إلى أي مدى يمكن للعملاء الحجز مسبقاً|Jusqu'à quand réserver à l'avance
{0} days|{0} يوماً|{0} jours
Save hours and rules|احفظ الساعات والقواعد|Enregistrer horaires et règles
Edit service|تعديل الخدمة|Modifier la prestation
New service|خدمة جديدة|Nouvelle prestation
Name|الاسم|Nom
Short description (optional)|وصف قصير (اختياري)|Courte description (facultatif)
Show as a starting price ("from")|اعرضه كسعر يبدأ من|Afficher comme prix de départ (« à partir de »)
Please add a name.|يرجى إضافة اسم.|Ajoutez un nom.
Keep at least one service.|أبقِ خدمة واحدة على الأقل.|Gardez au moins une prestation.
Delete this service?|حذف هذه الخدمة؟|Supprimer cette prestation ?
Add your team|أضف فريقك|Ajoutez votre équipe
Team member|عضو الفريق|Membre de l'équipe
Days off|أيام الإجازة|Jours de repos
Remove {0}?|إزالة {0}؟|Retirer {0} ?
Their existing bookings stay in your list.|تبقى حجوزاته الحالية في قائمتك.|Ses réservations restent dans votre liste.
Business profile|ملف النشاط|Profil de l'activité
Change logo|تغيير الشعار|Changer le logo
Add logo|أضف شعاراً|Ajouter un logo
Change cover photo|تغيير صورة الغلاف|Changer la photo de couverture
Add cover photo|أضف صورة غلاف|Ajouter une photo de couverture
One line about you (optional)|سطر عنك (اختياري)|Une phrase sur vous (facultatif)
Type of business|نوع النشاط|Type d'activité
Instagram (optional)|إنستغرام (اختياري)|Instagram (facultatif)
Address (sent in confirmations)|العنوان (يُرسل في التأكيدات)|Adresse (envoyée dans les confirmations)
Google Maps link (optional)|رابط خرائط Google (اختياري)|Lien Google Maps (facultatif)
Note shown on your page (optional)|ملاحظة تظهر في صفحتك (اختياري)|Note affichée sur votre page (facultatif)
Colour|اللون|Couleur
Deposit payment link (optional)|رابط دفع العربون (اختياري)|Lien de paiement d'acompte (facultatif)
Added to the confirmation message, for example your SkipCash or bank payment link.|يُضاف إلى رسالة التأكيد، مثل رابط SkipCash أو رابط الدفع البنكي.|Ajouté au message de confirmation, par exemple votre lien SkipCash ou bancaire.
Save profile|احفظ الملف|Enregistrer le profil
Your devices|أجهزتك|Vos appareils
Your owner link signs a phone or computer in to this page. Keep it private, like a password.|رابط المالك يسجّل دخول أي هاتف أو حاسوب إلى هذه الصفحة. احتفظ به سراً مثل كلمة المرور.|Votre lien propriétaire connecte un téléphone ou un ordinateur à cette page. Gardez-le secret, comme un mot de passe.
Owner link|رابط المالك|Lien propriétaire
Add a device|أضف جهازاً|Ajouter un appareil
Danger zone|منطقة الخطر|Zone sensible
Sign out of this device|تسجيل الخروج من هذا الجهاز|Se déconnecter de cet appareil
Delete my page|احذف صفحتي|Supprimer ma page
Customer details are kept for 90 days, then deleted.|تُحفظ بيانات العملاء 90 يوماً ثم تُحذف.|Les données clients sont gardées 90 jours, puis supprimées.
Privacy|الخصوصية|Confidentialité
Your plan|خطتك|Votre formule
Active until {0}|فعّالة حتى {0}|Active jusqu'au {0}
Active|فعّالة|Active
Free trial|تجربة مجانية|Essai gratuit
Keep Pro|استمر مع Pro|Garder Pro
Free|مجاني|Gratuit
{0} of 50 free bookings used this month.|استُخدم {0} من 50 حجزاً مجانياً هذا الشهر.|{0} réservations gratuites sur 50 utilisées ce mois-ci.
Go Pro|اشترك في Pro|Passer à Pro
Mawid Pro|موعد Pro|Mawid Pro
For busy businesses and teams.|للأنشطة المزدحمة والفرق.|Pour les activités chargées et les équipes.
Unlimited bookings|حجوزات غير محدودة|Réservations illimitées
Up to 15 team members, each with their own calendar|حتى 15 عضواً في الفريق، لكل منهم تقويمه|Jusqu'à 15 membres, chacun avec son agenda
Deposit link in every confirmation|رابط العربون في كل تأكيد|Lien d'acompte dans chaque confirmation
No "Made with Mawid" badge|بدون شارة «صُنع باستخدام موعد»|Sans le badge « Fait avec Mawid »
Cover photo and export to Excel (CSV)|صورة غلاف وتصدير إلى Excel (CSV)|Photo de couverture et export Excel (CSV)
a month|شهرياً|par mois
Your booking page is live|صفحة حجوزاتك أصبحت متاحة|Votre page de réservation est en ligne
Open my page|افتح صفحتي|Ouvrir ma page
Print a poster for the counter|اطبع ملصقاً للكاونتر|Imprimer une affiche pour le comptoir
Save your owner link|احفظ رابط المالك|Enregistrez votre lien propriétaire
It is the only way to open this dashboard on another phone or if you clear your browser. Send it to yourself on WhatsApp.|إنه الطريقة الوحيدة لفتح لوحة التحكم على هاتف آخر أو إذا مسحت بيانات المتصفح. أرسله لنفسك على واتساب.|C'est le seul moyen d'ouvrir ce tableau de bord sur un autre téléphone ou après avoir vidé le navigateur. Envoyez-le-vous sur WhatsApp.
My Mawid owner link (keep it private): {0}|رابط المالك في موعد (احتفظ به سراً): {0}|Mon lien propriétaire Mawid (à garder secret) : {0}
Send to myself|أرسله لنفسي|Me l'envoyer
Copy|نسخ|Copier
Book your next appointment|احجز موعدك القادم|Réservez votre prochain rendez-vous
Scan with your phone camera|امسح بكاميرا هاتفك|Scannez avec l'appareil photo de votre téléphone
Open my page on this device|افتح صفحتي على هذا الجهاز|Ouvrir ma page sur cet appareil
Paste the owner link you saved when you created your page.|الصق رابط المالك الذي حفظته عند إنشاء صفحتك.|Collez le lien propriétaire enregistré à la création de votre page.
Open|فتح|Ouvrir
That is not an owner link.|هذا ليس رابط مالك.|Ce n'est pas un lien propriétaire.
Anyone with this link can manage your page. Only share it with people you trust.|أي شخص لديه هذا الرابط يمكنه إدارة صفحتك. شاركه فقط مع من تثق بهم.|Toute personne ayant ce lien peut gérer votre page. Ne le partagez qu'avec des personnes de confiance.
Scan this with the camera of the other phone. Keep it private.|امسح هذا بكاميرا الهاتف الآخر. احتفظ به سراً.|Scannez ceci avec l'autre téléphone. Gardez-le secret.
Sign out of this device?|تسجيل الخروج من هذا الجهاز؟|Se déconnecter de cet appareil ?
You will need your owner link to come back.|ستحتاج إلى رابط المالك للعودة.|Il vous faudra votre lien propriétaire pour revenir.
Sign out|تسجيل الخروج|Se déconnecter
Delete your booking page?|حذف صفحة الحجز؟|Supprimer votre page de réservation ?
Your link stops working and all bookings are deleted. This cannot be undone.|سيتوقف رابطك عن العمل وستُحذف كل الحجوزات. لا يمكن التراجع.|Votre lien cessera de fonctionner et toutes les réservations seront supprimées. Action irréversible.
Delete forever|احذف نهائياً|Supprimer définitivement
Uploading…|جارٍ الرفع…|Envoi…
Photo saved|تم حفظ الصورة|Photo enregistrée
Hello {0}|مرحباً {0}|Bonjour {0}
Try again|حاول مرة أخرى|Réessayer
Closed|مغلق|Fermé
WhatsApp number|رقم واتساب|Numéro WhatsApp
`);

  if (acct) boot(); else render();
})();
