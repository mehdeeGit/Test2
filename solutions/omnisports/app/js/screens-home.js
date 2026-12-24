/* Auth, Home dashboard, notifications, group switcher, season, player card, Wrapped. */
'use strict';
(function (OS) {
  const { esc, t, api } = OS;
  const g = () => OS.currentGroup();
  const me = () => api.me();

  /* ======================= AUTH ======================= */
  let authMode = 'signin';
  OS.renderAuth = () => {
    const last = OS.lsGet('omnisports.lastPhone', '');
    const cc = OS.lsGet('omnisports.cc', 'QA');
    const c = OS.COUNTRIES.find((x) => x[0] === cc) || OS.COUNTRIES[0];
    const num = last && last.startsWith(c[2]) ? last.slice(c[2].length) : '';
    const sel = '<select class="input ccode" name="cc" aria-label="' + esc(t('Country')) + '">' + OS.COUNTRIES.map((x, i) => (i === 5 ? '<option disabled>──────</option>' : '') + '<option value="' + x[0] + '"' + (x[0] === cc ? ' selected' : '') + '>' + x[4] + ' +' + x[2] + '</option>').join('') + '</select>';
    const phoneField = '<div class="field"><label for="auNum">' + t('Mobile number') + '</label><div class="inputrow">' + sel + '<input class="input" id="auNum" name="num" inputmode="numeric" autocomplete="tel-national" placeholder="5555 1234" value="' + esc(num) + '" required></div></div>';
    const html = authMode === 'signin'
      ? '<form data-f="signin">' + phoneField + '<div class="field"><label for="auPin">' + t('PIN') + '</label><input class="input pin" id="auPin" name="pin" type="password" inputmode="numeric" maxlength="8" autocomplete="current-password" required></div><button class="btn primary block">' + t('Sign in') + '</button></form><div class="btnrow" style="margin-top:12px"><button class="btn ghost" data-a="authMode" data-v="register">' + t('Create account') + '</button><button class="btn ghost" data-a="pinHelp">' + t('Forgot PIN?') + '</button></div>'
      : '<form data-f="register"><div class="field"><label for="auName">' + t('Full name') + '</label><input class="input" id="auName" name="name" autocomplete="name" required></div>' + phoneField + '<div class="grid2"><div class="field"><label for="auPin">' + t('Create a 4-digit PIN') + '</label><input class="input pin" id="auPin" name="pin" type="password" inputmode="numeric" maxlength="8" required></div><div class="field"><label for="auPin2">' + t('Confirm PIN') + '</label><input class="input pin" id="auPin2" name="pin2" type="password" inputmode="numeric" maxlength="8" required></div></div><div class="field"><label for="auEmail">' + t('Email (optional)') + '</label><input class="input" id="auEmail" name="email" type="email" autocomplete="email"></div><button class="btn primary block">' + t('Create account') + '</button></form><button class="btn ghost block" style="margin-top:10px" data-a="authMode" data-v="signin">' + t('Sign in') + '</button>';
    OS.$('#app').innerHTML = '<div class="auth"><div class="bg"></div>' + OS.logoSvg(64) + '<h1>' + (authMode === 'signin' ? 'Welcome to<br>OmniSports' : 'Join<br>OmniSports') + '</h1><p class="muted" style="margin:8px 0 26px">' + t('Every sport. One app.') + ' ' + t('Play together · Split fair') + '</p>' + html +
      '<div class="card flat" style="margin-top:22px"><div class="row"><span style="font-size:26px">✨</span><div class="grow"><b>' + t('Explore the demo') + '</b><div class="small muted">Sign in as Sami, admin of Omni FC, with live demo data.</div></div><button class="btn primary" data-a="demo">Go</button></div></div>' +
      '<div class="row" style="margin-top:18px;justify-content:center;gap:6px">' + OS.LANGS.map(([k, n]) => '<button class="fchip' + (OS.lang === k ? ' on' : '') + '" data-a="lang" data-v="' + k + '">' + n + '</button>').join('') + '</div>' +
      '<p class="footer-note">OmniSports is a product of ' + OS.PUBLISHER + ' · v' + OS.VERSION + '</p></div>';
  };
  const phoneOf = (d) => { const c = OS.COUNTRIES.find((x) => x[0] === d.cc) || OS.COUNTRIES[0]; OS.lsSet('omnisports.cc', c[0]); return api.normPhone(c[2], d.num); };
  OS.on('authMode', (v) => { authMode = v; OS.renderAuth(); });
  // after sign-in, return to the link the player opened (match, invite…) instead of Home, with no pop-ups
  OS.afterSignIn = (fallback, onHome) => {
    const next = OS.lsGet('omnisports.next', null); OS.lsDel('omnisports.next');
    OS.applyTheme();
    if (next) { if (location.hash === next) OS.render(true); else location.hash = next; return; }
    OS.go(fallback || '#/home'); OS.render(true); if (onHome) onHome();
  };
  OS.on('signin', async (d) => { await api.login(phoneOf(d), d.pin); OS.afterSignIn('#/home', OS.welcome); });
  OS.on('register', async (d) => {
    const p = await api.register({ name: d.name, phone: phoneOf(d), pin: d.pin, pin2: d.pin2, email: d.email });
    if (!p.approved) { OS.sheet('<h2>⏳ ' + t('Waiting for approval') + '</h2><p class="muted">OmniSports is in limited release. Your request code is</p><h1 class="center" style="letter-spacing:.2em;margin:14px 0">' + p.requestCode + '</h1><button class="btn wa block" data-a="waOwner" data-v="' + p.requestCode + '">Send request on WhatsApp</button>'); return; }
    OS.afterSignIn('#/home'); // no slide tour: Home shows a setup checklist instead (tour stays in More)
  });
  OS.on('waOwner', (code) => OS.wa('Salam! Please approve my OmniSports account. Request code: ' + code, OS.OWNER_PHONE));
  OS.on('demo', async () => { OS.lsSet('omnisports.cc', 'QA'); await api.login('97450001000', '1234'); OS.lsSet('omnisports.gid', 1); OS.lsDel('omnisports.next'); OS.applyTheme(); OS.go('#/home'); OS.render(true); OS.welcome(); });
  OS.on('pinHelp', () => {
    const num = OS.$('input[name=num]'); const ccSel = OS.$('select[name=cc]');
    const phone = phoneOf({ cc: ccSel.value, num: num.value });
    const helper = api.pinHelp(phone);
    if (!helper || !helper.phone) { OS.toast('Ask your group admin to reset your PIN.'); return; }
    OS.wa('Hi ' + helper.name.split(' ')[0] + ', I forgot my OmniSports PIN (' + phone + '). Can you tap “Reset PIN” for me? 🙏', helper.phone);
  });
  OS.on('lang', (v) => { OS.setLang(v); if (api.me()) api.setPrefs({ lang: v }); OS.render(true); });

  // No pop-ups on open: new fair-play cards and the MOTM vote appear as cards on Home instead.
  OS.welcome = () => {};
  OS.newCards = (gr) => { const seen = (me().prefs.cardsSeen) || 0; return api.cards(gr.id).filter((c) => c.playerId === me().id && c.at > seen); };
  OS.on('cardsSeen', () => { api.setPrefs({ cardsSeen: Date.now() }); OS.refresh(); });
  OS.route('/join/:code', (code) => {
    try { const gr = api.joinByCode(decodeURIComponent(code)); OS.lsSet('omnisports.gid', gr.id); setTimeout(() => { OS.go('#/home'); OS.toast(t('Welcome to') + ' ' + gr.name + ' ' + gr.emoji); }, 0); }
    catch (e) { setTimeout(() => { OS.go('#/home'); OS.toast(e.message, true); }, 0); }
    return '<div class="empty" style="padding-top:80px"><div class="em">⏳</div></div>';
  });
  OS.tour = (force) => {
    if (!force && OS.prefs().toured) return;
    const steps = [['🏟️', 'Every sport, one home', 'Football, padel, runs, rides, swims, hikes, trips and table games. Each event shows the right form and stats.'], ['🙋', 'Tap “I’m in”', 'Pick your team. When the event is full you join the waiting list and move up automatically.'], ['💸', 'Fair split, to the cent', 'Costs split exactly. Tap “I’ve paid” and the admin confirms. No receipts, no drama.'], ['🏆', 'Points, Elo & OmniScore', 'Season tables, Man of the Match, skill ratings, badges and your yearly Wrapped.'], ['⌘', 'Search anything', 'Tap 🔍 to jump to any player, match or action in one go.']];
    let i = 0;
    const draw = () => { const s = steps[i]; OS.sheet('<div class="center" style="padding:10px 0"><div style="font-size:64px">' + s[0] + '</div><h2 style="margin:10px 0 8px">' + s[1] + '</h2><p class="muted">' + s[2] + '</p><div class="row" style="justify-content:center;gap:6px;margin:16px 0">' + steps.map((_, k) => '<i style="width:' + (k === i ? 22 : 8) + 'px;height:8px;border-radius:4px;background:' + (k === i ? 'var(--primary)' : 'var(--line)') + ';display:block;transition:width .3s"></i>').join('') + '</div><button class="btn primary block" id="tNext">' + (i < steps.length - 1 ? 'Next' : 'Let’s play') + '</button></div>'); OS.$('#tNext').onclick = () => { if (++i < steps.length) draw(); else { OS.closeSheet(); OS.setDisplay({ toured: true }); } }; };
    draw();
  };

  /* ======================= HOME ======================= */
  OS.HOME_CARDS = [['todo', 'Admin to-do'], ['next', 'Next match'], ['motm', 'Man of the Match'], ['perf', 'Performance rings'], ['streak', 'Streak & badges'], ['money', 'Money strip'], ['pulse', 'Group pulse'], ['recap', 'Last match recap'], ['kouhh', 'Kouhh list'], ['avail', 'My status'], ['wrapped', 'Wrapped'], ['polls', 'Polls']];
  const hidden = (screen) => (OS.prefs().hidden || {})[screen] || [];

  OS.route('/home', () => {
    const gr = g();
    if (!gr) return OS.noGroup();
    const H = hidden('home'); const show = (k) => !H.includes(k);
    const parts = [];
    const hello = t(new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening');
    parts.push('<div class="row between" style="margin:2px 2px 14px"><div class="grow"><div class="muted small">' + hello + '</div><h1 class="ell">' + esc(me().name.split(' ')[0]) + ' ' + esc(me().emoji || '') + '</h1></div><button class="btn sm ghost" data-a="customize" data-v="home">' + OS.icon('palette', 'sm') + t('Customize') + '</button></div>');

    // setup checklist for a brand-new group (replaces the generic tour): add members → weekly match → invite on WhatsApp
    if (api.amAdmin(gr.id) && !gr.setupDone && !api.past(gr.id).length) {
      const steps = [[api.members(gr.id).length >= 4, t('Add 4 members'), 'addMember'], [api.matches(gr.id).some((x) => !x.deleted), t('Create your weekly match'), 'newMatch'], [!!gr.invitedAt, t('Invite the group on WhatsApp'), 'inviteGroup']];
      if (steps.every((s) => s[0])) { gr.setupDone = true; OS.save(); }
      else parts.push('<div class="card setup" style="margin-bottom:12px"><div class="kicker">🚀 ' + t('Get your group going') + ' · ' + steps.filter((s) => s[0]).length + '/3</div><ul style="list-style:none;margin:6px 0 0;padding:0">' + steps.map(([ok, l, a]) => '<li class="' + (ok ? 'done' : '') + '"><span class="tick">' + (ok ? '✓' : '') + '</span><span class="grow">' + l + '</span>' + (ok ? '' : '<button class="btn sm primary" data-a="' + a + '">' + t('Go') + '</button>') + '</li>').join('') + '</ul></div>');
    }
    if (show('todo')) { const td = api.adminTodos(gr.id); if (td.length) parts.push('<div class="card" style="border-color:color-mix(in srgb,var(--warn) 40%,transparent)"><div class="kicker" style="color:var(--warn)">⚡ ' + t('Admin to-do') + '</div>' + td.map((x) => x.go ? '<div class="row" style="gap:8px"><button class="li grow" style="padding-inline:0" data-a="go" data-v="' + x.go + '"><span class="ic">' + x.icon + '</span><span class="grow ttl">' + esc(x.text) + '</span>' + (x.act ? '' : OS.icon('chev', 'sm chev')) + '</button>' + (x.act ? '<button class="btn sm primary" data-a="' + x.act + '">' + esc(x.actLabel || t('Confirm all')) + '</button>' : '') + '</div>' : '<div class="li" style="padding-inline:0"><span class="ic">' + x.icon + '</span><span class="grow ttl">' + esc(x.text) + '</span><button class="btn sm wa" data-a="' + x.act + '">' + esc(x.actLabel) + '</button></div>').join('') + '</div>'); }
    parts.push(OS.nextHero(gr));
    { const nc = OS.newCards(gr); if (nc.length) parts.push('<div class="card" style="margin-top:12px"><div class="row"><span style="font-size:30px">' + (nc.some((c) => c.kind === 'red') ? '🟥' : nc.some((c) => c.kind === 'yellow') ? '🟨' : '🏅') + '</span><div class="grow"><b>' + t('Fair play update') + '</b>' + nc.map((c) => '<div class="small muted">' + ({ yellow: t('Yellow card'), red: t('Red card'), fair: t('Fair player award') }[c.kind]) + (c.note ? ' · ' + esc(c.note) : '') + '</div>').join('') + '</div><button class="btn sm ghost" data-a="cardsSeen">' + t('OK') + '</button></div></div>'); }
    if (show('motm')) { const pm = api.pendingMotm(gr.id); if (pm) parts.push('<div class="card tap" data-a="motmSheet" data-v="' + pm.id + '" style="margin-top:12px;background:linear-gradient(135deg,color-mix(in srgb,var(--accent) 25%,var(--surface)),var(--surface))"><div class="row"><span style="font-size:34px">⭐</span><div class="grow"><b>' + t('Man of the Match') + '</b><div class="small muted">' + esc(pm.title) + ' · vote closes in ' + Math.max(1, Math.round((api.motm(pm).closesAt - Date.now()) / OS.HOUR)) + ' h</div></div><span class="btn sm accent">' + t('Vote') + '</span></div></div>'); }
    if (show('perf')) parts.push(OS.perfCard(gr));
    if (show('streak')) parts.push(OS.streakCard(gr));
    if (show('money')) parts.push(OS.moneyCard(gr));
    if (show('pulse')) parts.push(OS.pulseCard(gr));
    if (show('recap')) parts.push(OS.recapCard(gr));
    if (show('kouhh')) parts.push(OS.kouhhCard(gr));
    if (show('polls')) { const pl = api.polls(gr.id).find((p) => !p.closed && (!p.closesAt || p.closesAt > Date.now())); if (pl) parts.push(OS.sec('Polls', 'More', 'go" data-v="#/polls') + OS.pollCard(pl)); }
    if (show('avail')) parts.push(OS.availCard(gr));
    if (show('wrapped')) parts.push('<div class="card tap" data-a="wrapped" style="margin-top:12px;color:#fff;border:0;background:radial-gradient(90% 120% at 100% 0%,#FF2BD6aa,transparent 60%),radial-gradient(80% 100% at 0% 100%,#3D6BFFcc,transparent 60%),#0D0B1F"><div class="row"><div class="grow"><div class="kicker" style="color:#fff9">OmniSports</div><h2 style="color:#fff;font-size:1.5em;margin:4px 0">' + t('Wrapped') + ' ' + new Date().getFullYear() + '</h2><div class="small" style="opacity:.8">' + t('Your year in sport') + ' →</div></div><span style="font-size:52px">🎁</span></div></div>');
    parts.push('<p class="footer-note">OmniSports · ' + OS.PUBLISHER + '</p>');
    return { html: parts.join(''), after: (v) => OS.tickCountdown(v) };
  });

  OS.noGroup = () => '<div style="padding-top:30px">' + OS.empty('🏟️', t('You are not in any group yet.'), 'Create a group for your team, club or crew, or ask your admin to add your number.', '<div class="col" style="margin-top:16px"><button class="btn primary" data-a="newGroup">' + t('Create a new group') + '</button><button class="btn ghost" data-a="inviteApp">' + t('Invite a friend') + '</button><button class="btn ghost" data-a="qr">' + t('Invite by QR') + '</button></div>') + '</div>';

  OS.nextHero = (gr) => {
    const m = api.nextMatch(gr.id); const noun = OS.eventNoun(gr.activity);
    const lines = '<svg class="lines" viewBox="0 0 400 240" preserveAspectRatio="none"><g fill="none" stroke="#fff" stroke-width="2"><rect x="10" y="10" width="380" height="220" rx="8"/><path d="M200 10v220"/><circle cx="200" cy="120" r="38"/><rect x="10" y="70" width="50" height="100"/><rect x="340" y="70" width="50" height="100"/></g></svg>';
    if (!m) return '<div class="hero">' + lines + '<div class="kicker">' + t('NEXT MATCH').replace('MATCH', noun.toUpperCase()) + '</div><h2 style="margin:8px 0 6px">' + t('No upcoming match yet') + '</h2><p class="meta">Line one up and the group gets notified instantly.</p>' + (api.amAdmin(gr.id) ? '<button class="btn white" data-a="newMatch" style="margin-top:12px">' + OS.icon('plus') + t('Create the next match') + '</button>' : '') + '</div>';
    const a = api.att(m, me().id); const ins = api.inList(m); const st = a ? (a.answer === 'in' && !a.dropped ? 'in' : a.answer) : null;
    const fill = m.maxPlayers ? Math.min(100, (api.mainCount(m) / m.maxPlayers) * 100) : Math.min(100, ins.length * 10);
    const wp = OS.hasTeams(m.activity) ? api.winProb(m) : null;
    const myTeam = a && a.team;
    return '<div class="hero" data-hero>' + lines +
      '<div class="row between"><div class="kicker">' + OS.activity(m.activity).emoji + ' ' + t('NEXT MATCH').replace('MATCH', noun.toUpperCase()) + '</div>' + (st === 'in' ? OS.chip(myTeam ? "✓ You're in · Team " + myTeam : "✓ You're in", 'ok') : st === 'waiting' ? OS.chip('⏳ Waiting #' + (api.waiting(m).findIndex((x) => x.playerId === me().id) + 1), 'warn') : '') + '</div>' +
      '<h2 style="margin:8px 0 4px;font-size:1.45em">' + esc(m.title) + '</h2>' +
      '<div class="meta row wrap" style="gap:4px 12px">' + '<span class="row" style="gap:4px">' + OS.icon('cal', 'sm') + OS.fmtWhen(m.startsAt) + '</span>' + (m.place ? '<span class="row ell" style="gap:4px;max-width:100%">' + OS.icon('pin', 'sm') + '<span class="ell">' + esc(m.place) + '</span></span>' : '') + '</div>' +
      '<div class="cd" data-cd="' + m.startsAt + '"><div><b>--</b><small>' + t('days') + '</small></div><div><b>--</b><small>' + t('hrs') + '</small></div><div><b>--</b><small>' + t('min') + '</small></div><div><b>--</b><small>' + t('sec') + '</small></div></div>' +
      '<div class="row between small" style="margin:10px 0 6px"><span>' + OS.ltr('<b>' + ins.length + '</b>' + (m.maxPlayers ? ' / ' + m.maxPlayers : '')) + ' ' + t('in') + (api.waiting(m).length ? ' · ' + api.waiting(m).length + ' waiting' : '') + '</span><div class="facepile">' + ins.slice(0, 6).map((x) => OS.av(api.player(x.playerId), 'xs')).join('') + '</div></div>' +
      '<div class="fillbar"><i style="width:' + fill + '%"></i></div>' +
      (wp ? '<div class="small" style="margin-top:10px;opacity:.9">' + t('Win probability') + ' · A <b>' + Math.round(wp.a * 100) + '%</b> — <b>' + Math.round((1 - wp.a) * 100) + '%</b> B</div>' : '') +
      '<div class="btnrow" style="margin-top:14px">' + (st === 'in' || st === 'waiting' ? '<button class="btn glass" data-a="enrol" data-v="' + m.id + ':absent">' + t("I'm out") + '</button>' : '<button class="btn white" data-a="enrolIn" data-v="' + m.id + '">🙋 ' + t("I'm in") + '</button><button class="btn glass" data-a="enrol" data-v="' + m.id + ':absent">' + t("I'm out") + '</button>') + '<button class="btn glass" data-a="go" data-v="#/match/' + m.id + '">' + t('Open match') + ' ›</button></div></div>';
  };
  OS.tickCountdown = (root) => {
    clearInterval(OS._cdT);
    const upd = () => { const els = OS.$$('[data-cd]', root); if (!els.length || !document.body.contains(els[0])) { clearInterval(OS._cdT); return; } els.forEach((el) => { const c = OS.countdown(+el.dataset.cd); const b = el.querySelectorAll('b'); [c.days, c.h, c.m, c.s].forEach((v, i) => { b[i].textContent = String(v).padStart(2, '0'); }); }); };
    upd(); OS._cdT = setInterval(upd, 1000);
  };

  OS.perfCard = (gr) => {
    const k = api.kpi(gr.id, me().id, 'season');
    const cs = getComputedStyle(document.documentElement);
    const c1 = cs.getPropertyValue('--primary').trim() || '#00A86B', c2 = cs.getPropertyValue('--accent').trim() || '#F2B705', c3 = cs.getPropertyValue('--info').trim() || '#3D6BFF';
    return OS.sec('Season & score', api.seasonLabel('season'), 'go" data-v="#/season') + '<div class="card tap" data-a="go" data-v="#/season"><div class="rings">' +
      '<div style="position:relative">' + OS.multiRing([{ v: k.att, color: c1 }, { v: k.rel, color: c2 }, { v: k.fair, color: c3 }], 118) + '<div style="position:absolute;inset:0;display:grid;place-items:center;text-align:center"><div><div style="font-size:1.7em;font-weight:600;letter-spacing:-.04em" data-count="' + k.score + '">0</div><div class="tiny muted" style="font-weight:600">OMNISCORE</div></div></div></div>' +
      '<div class="kpis"><div class="kpi"><i class="dotc" style="background:' + c1 + '"></i>' + t('Attendance') + '<b>' + k.att + '%</b></div><div class="kpi"><i class="dotc" style="background:' + c2 + '"></i>' + t('Reliability') + '<b>' + k.rel + '%</b></div><div class="kpi"><i class="dotc" style="background:' + c3 + '"></i>' + t('Fair play') + '<b>' + k.fair + '%</b></div><div><span class="tier">' + k.tier.icon + ' ' + k.tier.name + '</span></div></div></div></div>';
  };
  OS.streakCard = (gr) => {
    const s = api.streak(gr.id, me().id); const b = api.badges(gr.id, me().id);
    return '<div class="card" style="margin-top:12px"><div class="row"><div style="font-size:38px;line-height:1">' + (s >= 3 ? '🔥' : '✨') + '</div><div class="grow"><div style="font-size:1.4em;font-weight:600;letter-spacing:-.03em"><span data-count="' + s + '">0</span> ' + (s === 1 ? 'match' : 'matches') + '</div><div class="small muted">' + t('Streak') + ' · keep showing up</div></div></div>' + (b.length ? '<div class="row wrap" style="gap:6px;margin-top:12px">' + b.map((x) => '<span class="badge-pill">' + x.icon + ' ' + esc(x.name) + '</span>').join('') + '</div>' : '') + '</div>';
  };
  OS.moneyCard = (gr) => {
    const owe = api.myDebt(gr.id, me().id); const bal = api.balance(gr.id, me().id);
    return '<div class="card" style="margin-top:12px"><div class="row">' + (owe ? '<span class="ic" style="width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:color-mix(in srgb,var(--bad) 14%,transparent);font-size:22px">💸</span><div class="grow"><div class="small muted">' + t('You owe') + '</div><b style="font-size:1.25em;color:var(--bad)">' + OS.money(owe, gr.currency) + '</b></div><button class="btn sm primary" data-a="payNow">' + t('Pay now') + ' ›</button>' : (OS._aw = api.awaiting(gr.id, me().id)).amount ? '<span class="ic" style="width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:color-mix(in srgb,var(--warn) 16%,transparent);font-size:22px">⏳</span><div class="grow"><div class="small muted">' + t('Waiting for the admin to confirm') + '</div><b class="tnum" style="font-size:1.15em">' + OS.money(OS._aw.amount, gr.currency) + '</b></div>' : '<span style="font-size:30px">✅</span><div class="grow"><b>' + t('All paid up') + '</b><div class="small muted">' + t('Legend behaviour. Respect.') + '</div></div>') + '</div><hr class="sep"><button class="li" style="padding:0;min-height:40px" data-a="go" data-v="#/wallet"><span class="grow">' + t('My wallet') + '</span><b class="tnum">' + OS.money(bal, gr.currency) + '</b>' + OS.icon('chev', 'sm chev') + '</button></div>';
  };
  OS.pulseCard = (gr) => {
    const pu = api.pulse(gr.id); const tb = api.table(gr.id, 'season'); const top = tb.slice(0, 3); const mine = tb.find((r) => r.pid === me().id); const champ = api.champion(gr.id);
    const pod = top.length === 3 ? '<div class="podium">' + [top[1], top[0], top[2]].map((r, i) => '<div class="st p' + [2, 1, 3][i] + '">' + OS.av(r.p, i === 1 ? 'lg' : '') + '<div class="nm">' + esc(r.p.name.split(' ')[0]) + '</div><div class="tiny muted tnum">' + r.pts + ' pts</div><div class="blk">' + [2, 1, 3][i] + '</div></div>').join('') + '</div>' : '';
    return OS.sec('Group pulse', 'Full table', 'go" data-v="#/table') + '<div class="card"><div class="row" style="gap:16px"><div class="orb"><b>' + pu.v + '</b></div><div class="grow"><div class="kicker">OmniPulse</div><h3 style="font-size:1.25em;margin:2px 0">' + pu.label + '</h3><div class="small muted">Live group energy: enrolment, chat buzz, payments and match activity.</div>' + (mine ? '<div class="small" style="margin-top:6px">You are <b>#' + mine.rank + '</b> of ' + tb.length + ' · ' + mine.pts + ' pts</div>' : '') + '</div></div>' + (pod ? '<hr class="sep">' + pod : '') +
      (champ ? '<hr class="sep"><div class="row"><span style="font-size:28px">👑</span><div class="grow"><div class="small muted">' + t('Champion of') + ' ' + api.seasonLabel('last') + '</div><b>' + esc(champ.p.name) + '</b> <span class="muted small">· ' + champ.pts + ' pts</span></div>' + OS.av(champ.p) + '</div>' : '') + '</div>';
  };
  OS.recapCard = (gr) => {
    const m = api.past(gr.id).find((x) => api.isFinished(x)); if (!m) return '';
    const s = api.motm(m); const lead = s && (s.winners.length ? s.winners : s.leaders)[0];
    const res = OS.hasTeams(m.activity) && m.scoreA != null;
    return OS.sec('Last match', 'Story', 'recap" data-v="' + m.id) + '<div class="card tap" data-a="go" data-v="#/match/' + m.id + '">' +
      (res ? '<div class="livebig" style="gap:6px"><div><div class="kicker">Team A</div><div class="sc" style="font-size:3em;color:#00C27A">' + m.scoreA + '</div></div><div class="muted" style="font-weight:600">FT</div><div><div class="kicker">Team B</div><div class="sc" style="font-size:3em;color:#FFB020">' + m.scoreB + '</div></div></div>' : '<div class="row"><span style="font-size:32px">' + OS.activity(m.activity).emoji + '</span><div><b>' + api.inList(m).length + ' took part</b><div class="small muted">' + OS.sum(m.att.map((a) => (a.result && +a.result.km) || 0)).toFixed(1) + ' km together</div></div></div>') +
      '<div class="row between small muted" style="margin-top:10px"><span class="ell">' + esc(m.title) + ' · ' + OS.fmtDate(m.startsAt) + '</span>' + (lead ? '<span class="row" style="gap:4px">⭐ ' + esc(api.player(lead).name.split(' ')[0]) + (s.closed ? '' : ' (leading)') + '</span>' : '') + '</div></div>';
  };
  OS.kouhhCard = (gr) => {
    const d = api.debtors(gr.id); if (!d.length) return '';
    const admin = api.amAdmin(gr.id);
    return OS.sec('Kouhh list') + '<div class="card"><p class="small muted" style="margin:0 0 6px">' + t('These players still owe money:') + '</p>' + d.slice(0, 6).map((x) => { const p = api.player(x.pid); return '<div class="pl">' + OS.av(p, 'sm') + '<span class="nm">' + esc(p.name) + '</span><b class="tnum" style="color:var(--bad)">' + OS.money(x.amount, gr.currency) + '</b>' + (admin && p.phone ? '<button class="btn sm ghost" data-a="remindDebtor" data-v="' + x.pid + '">' + t('Remind') + '</button>' : '') + '</div>'; }).join('') + '<button class="btn wa block" style="margin-top:12px" data-a="shareKouhh">' + t('Share the Kouhh list on WhatsApp') + '</button></div>';
  };
  OS.availCard = (gr) => {
    const m = api.member(gr.id, me().id); const v = m ? m.avail || 'available' : 'available';
    return OS.sec('My status') + '<div class="seg" role="radiogroup">' + [['available', '✅ ' + t('Available')], ['injured', '🤕 ' + t('Injured')], ['travelling', '✈️ ' + t('Travelling')]].map(([k, l]) => '<button role="radio" aria-checked="' + (v === k) + '" class="' + (v === k ? 'on' : '') + '" data-a="avail" data-v="' + k + '">' + l + '</button>').join('') + '</div>';
  };

  OS.on('avail', (v) => { api.setAvail(g().id, v); OS.refresh(); });
  OS.on('customize', (screen) => {
    const H = hidden(screen);
    OS.sheet('<h2>' + t('Customize') + ' · ' + t('Home') + '</h2><p class="small muted">Hide the cards you don’t need. The tab bar, “I’m in”, “New match” and Settings always stay.</p><div class="list">' + OS.HOME_CARDS.map(([k, l]) => '<label class="li switch"><span>' + esc(t(l)) + '</span><input type="checkbox" data-card="' + k + '"' + (H.includes(k) ? '' : ' checked') + '></label>').join('') + '</div><div class="btnrow" style="margin-top:14px"><button class="btn ghost" data-a="resetCards" data-v="' + screen + '">' + t('Reset') + '</button><button class="btn primary" data-a="close">Done</button></div>', {
      after: (sh) => sh.addEventListener('change', () => { const hid = OS.$$('[data-card]', sh).filter((c) => !c.checked).map((c) => c.dataset.card); const all = Object.assign({}, OS.prefs().hidden); all[screen] = hid; OS.setDisplay({ hidden: all }); OS.render(false); }),
    });
  });
  OS.on('resetCards', (screen) => { const all = Object.assign({}, OS.prefs().hidden); all[screen] = []; OS.setDisplay({ hidden: all }); OS.closeSheet(); OS.render(false); OS.toast('Cards restored'); });

  OS.on('enrolIn', (mid) => {
    const m = api.match(mid);
    if (OS.hasTeams(m.activity) && m.maxPlayers > 0 && !m.teamsLocked) {
      const cap = api.teamCap(m);
      OS.sheet('<h2>🙋 ' + t("I'm in") + '</h2><p class="muted small">' + esc(m.title) + ' · ' + OS.fmtWhen(m.startsAt) + '</p><div class="col">' +
        ['A', 'B'].map((tm) => { const n = api.teamCount(m, tm); return '<button class="btn block ' + (n >= cap ? '' : 'ghost') + '" data-a="enrol" data-v="' + mid + ':in:' + tm + '"' + (n >= cap ? ' disabled' : '') + '><span class="grow" style="text-align:start">' + t('Team ' + tm) + '</span><span class="tnum muted">' + n + '/' + cap + '</span></button>'; }).join('') +
        '<button class="btn primary block" data-a="enrol" data-v="' + mid + ':in:any">' + t('Any team (fill the free place)') + '</button><button class="btn ghost block" data-a="enrol" data-v="' + mid + ':maybe">🤔 ' + t('Maybe') + '</button></div>');
    } else OS.acts.enrol(mid + ':in');
  });
  OS.on('enrol', async (v) => {
    const [mid, ans, team] = v.split(':');
    { const m = api.match(+mid); const a = m && api.att(m, me().id); const wasIn = a && a.answer === 'in' && !a.dropped;
      if (m && wasIn && ans !== 'in' && Date.now() > api.deadline(m)) {
        const share = api.shares(m).charge[me().id] || 0;
        const body = m.lateDropPays && share ? t('You will still owe') + ' ' + OS.money(share, api.group(m.groupId).currency) + '. ' + t('It also counts against your reliability.') : t('It counts against your reliability.');
        if (!(await OS.confirm(t('Drop out after the deadline?'), body, t('Drop out'), true))) return;
      } }
    const msg = api.enrol(+mid, ans, team);
    OS.closeSheet(); OS.refresh(); OS.toast(msg);
    if (ans === 'in' && /in!/.test(msg)) OS.confetti();
  });
  // who to pay and how: collector + the admin's "how to pay me" text (Fawran, IBAN, cash…)
  OS.payInfoBlock = (gr) => {
    const admins = api.members(gr.id).filter((x) => x.isAdmin && !x.adminHidden); const col = admins[0] && admins[0].p;
    return '<div class="card flat" style="margin-top:6px"><div class="kicker">' + t('How to pay') + '</div>' +
      (gr.payInfo ? '<div class="row" style="margin-top:6px"><b class="grow" style="white-space:pre-wrap">' + esc(gr.payInfo) + '</b><button class="btn sm ghost" data-a="copyPayInfo">' + t('Copy') + '</button></div>' : '<p class="small muted" style="margin:6px 0 0">' + t('Pay the collector in cash or by transfer, then tap “I’ve paid”. The admin confirms.') + '</p>') +
      (col ? '<div class="row" style="margin-top:8px">' + OS.av(col, 'sm') + '<span class="grow small">' + t('Collector') + ': <b>' + esc(col.name) + '</b></span>' + (col.phone && col.id !== me().id ? '<button class="btn sm wa" data-a="waCollector" data-v="' + col.id + '">WhatsApp</button>' : '') + '</div>' : '') + '</div>';
  };
  OS.on('waCollector', (pid) => { const p = api.player(+pid); OS.wa(t('Hi') + ' ' + p.name.split(' ')[0] + ', ' + t('how should I pay you for') + ' ' + g().name + '?', p.phone); });
  OS.on('payNow', () => {
    const gr = g(); const d = api.debtors(gr.id).find((x) => x.pid === me().id); if (!d) return;
    const bal = api.balance(gr.id, me().id);
    OS.sheet('<h2>💸 ' + t('Pay now') + '</h2>' + d.matches.map((m) => '<div class="li" style="padding-inline:0"><div class="grow"><div class="ttl">' + esc(m.title) + '</div><div class="sub">' + OS.fmtWhen(m.startsAt) + '</div></div><b class="tnum">' + OS.money(api.owed(m, me().id), gr.currency) + '</b></div><div class="btnrow" style="margin-bottom:10px"><button class="btn sm primary" data-a="iPaid" data-v="' + m.id + '">' + t("I've paid — mark as paid") + '</button>' + (bal >= api.owed(m, me().id) ? '<button class="btn sm ok" data-a="payWallet" data-v="' + m.id + '">👛 From wallet</button>' : '') + '</div>').join('') + OS.payInfoBlock(gr));
  });
  OS.on('iPaid', (mid) => { api.reportPayment(+mid); OS.closeSheet(); OS.refresh(); OS.toast('Marked as paid. Waiting for the admin to confirm.'); });
  OS.on('payWallet', (mid) => { api.payFromWallet(+mid); OS.closeSheet(); OS.refresh(); OS.toast('Paid from your wallet ✓'); OS.confetti(); });
  OS.on('shareKouhh', () => OS.wa(api.kouhhText(g().id)));
  OS.on('confirmAll', async () => {
    const gr = g(); const r = api.reportedAll(gr.id); if (!r.length) return;
    const list = r.map((x) => api.player(x.pid).name.split(' ')[0] + ' ' + OS.money(x.amount, gr.currency)).join(', ');
    if (!(await OS.confirm(t('Confirm all reported payments?'), list, t('Confirm all')))) return;
    const n = api.confirmAllReported(gr.id); OS.refresh(); OS.toast('✅ ' + n + ' ' + t('payments confirmed'));
  });
  OS.on('copyPayInfo', () => { const s = (g().payInfo || ''); try { navigator.clipboard.writeText(s).then(() => OS.toast(t('Copied'))); } catch (e) { OS.toast(s); } });
  OS.on('remindDebtor', (pid) => { const gr = g(); const d = api.debtors(gr.id).find((x) => x.pid === +pid); const p = api.player(+pid); OS.wa(OS.SIGNATURE_NUDGE + ' — ' + p.name.split(' ')[0] + ', you still owe ' + OS.money(d.amount, gr.currency) + ' (' + d.matches.map((m) => m.title + ' ' + OS.fmtDate(m.startsAt)).join(', ') + '). Pay, then tap “I’ve paid” in OmniSports.', p.phone); });

  /* ---------- MOTM vote sheet ---------- */
  OS.on('motmSheet', (mid) => {
    const m = api.match(mid); const s = api.motm(m);
    const cands = api.inList(m).filter((a) => a.playerId !== me().id && !a.noShow);
    OS.sheet('<h2>⭐ ' + t('Man of the Match') + '</h2><p class="small muted">' + esc(m.title) + (m.scoreA != null ? ' · ' + m.scoreA + '–' + m.scoreB : '') + ' · ' + s.votes + ' votes so far</p><div class="list">' + cands.map((a) => { const p = api.player(a.playerId); return '<button class="li" data-a="motmVote" data-v="' + mid + ':' + p.id + '">' + OS.av(p) + '<span class="grow ttl">' + esc(p.name) + '</span>' + (a.team ? OS.chip('Team ' + a.team, a.team === 'A' ? 'ok' : 'warn') : '') + (s.myVote === p.id ? OS.icon('check') : '') + '</button>'; }).join('') + '</div>');
  });
  OS.on('motmVote', (v) => { const [mid, pid] = v.split(':').map(Number); api.motmVote(mid, pid); OS.closeSheet(); OS.refresh(); OS.toast('Vote saved ⭐'); });

  /* ---------- recap story ---------- */
  OS.on('recap', (mid) => {
    const m = api.match(mid); const gr = api.group(m.groupId); const s = api.motm(m);
    const lead = s && (s.winners.length ? s.winners : s.leaders)[0];
    const ins = api.inList(m);
    const slides = [
      { bg: 'radial-gradient(80% 60% at 50% 30%,#00C27A55,transparent),#04150E', html: '<div class="kicker" style="color:#fff9;letter-spacing:.2em">MATCHDAY RECAP</div><div class="big">' + OS.activity(m.activity).emoji + '</div><div class="lead">' + esc(m.title) + '</div><div class="sub">' + OS.fmtWhen(m.startsAt) + '<br>' + esc(m.place || '') + '</div>' },
    ];
    if (m.scoreA != null) slides.push({ bg: 'linear-gradient(160deg,#0B1410,#123)', html: '<div class="kicker" style="color:#fff9">FULL TIME</div><div class="big tnum"><span style="color:#2BE29A">' + m.scoreA + '</span><span style="opacity:.4">–</span><span style="color:#FFC83D">' + m.scoreB + '</span></div><div class="lead">' + (m.scoreA === m.scoreB ? 'Honours even.' : 'Team ' + (m.scoreA > m.scoreB ? 'A' : 'B') + ' take it.') + '</div>' });
    slides.push({ bg: 'radial-gradient(70% 50% at 50% 40%,#3D6BFF66,transparent),#05040D', html: '<div class="big" data-count="' + ins.length + '">0</div><div class="lead">players showed up</div><div class="row" style="justify-content:center;flex-wrap:wrap;gap:6px;max-width:320px">' + ins.map((a) => OS.av(api.player(a.playerId), 'sm')).join('') + '</div>' });
    if (lead) slides.push({ bg: 'radial-gradient(70% 50% at 50% 40%,#FFC83D88,transparent),#140F00', html: '<div class="kicker" style="color:#fff9">' + (s.closed ? 'MAN OF THE MATCH' : 'MOTM · LEADING THE VOTE') + '</div>' + OS.av(api.player(lead), 'xl') + '<div class="lead" style="font-size:1.8em">' + esc(api.player(lead).name) + '</div><div class="sub">' + (s.tally[lead] || 0) + ' votes</div>' });
    slides.push({ bg: 'linear-gradient(160deg,#04150E,#0B3A28)', html: OS.logoSvg(80) + '<div class="lead">See you next week.</div><div class="sub">' + esc(gr.name) + '</div>' });
    OS.story(slides);
  });

  /* ---------- Wrapped ---------- */
  OS.on('wrapped', () => {
    const gr = g(); const y = new Date().getFullYear(); const w = api.wrapped(gr.id, me().id, y); const k = api.kpi(gr.id, me().id, 'year');
    const share = () => { const c = OS.wrappedCanvas(w, k, gr); OS.shareCanvas(c, 'omnisports-wrapped-' + y + '.png'); };
    OS.story([
      { bg: 'radial-gradient(90% 60% at 80% 10%,#FF2BD6aa,transparent),radial-gradient(80% 60% at 10% 90%,#3D6BFFcc,transparent),#0D0B1F', html: '<div class="kicker" style="color:#fff9;letter-spacing:.24em">OMNISPORTS WRAPPED</div><div class="big">' + y + '</div><div class="lead">' + esc(me().name.split(' ')[0]) + ', what a year.</div>' },
      { bg: 'radial-gradient(70% 50% at 50% 40%,#00C27A88,transparent),#03130C', html: '<div class="sub">You played</div><div class="big" data-count="' + w.matches + '">0</div><div class="lead">' + (w.matches === 1 ? 'match' : 'matches') + ' · ~' + w.hours + ' hours of sport</div>' },
      { bg: 'radial-gradient(70% 50% at 50% 40%,#FFC83D88,transparent),#140F00', html: '<div class="sub">You won</div><div class="big" data-count="' + w.wins + '">0</div><div class="lead">' + (w.motm ? 'and took ⭐ MOTM ' + w.motm + '×' : 'MOTM is coming for you next year ⭐') + '</div>' },
      { bg: 'radial-gradient(70% 50% at 50% 40%,#22C3E688,transparent),#021317', html: w.mate ? '<div class="sub">Your best teammate</div>' + OS.av(w.mate, 'xl') + '<div class="lead" style="font-size:1.8em">' + esc(w.mate.name) + '</div><div class="sub">' + w.mateWins + ' wins side by side</div>' : '<div class="lead">Find your partner in crime next season 🤝</div>' },
      { bg: 'radial-gradient(70% 50% at 50% 40%,#FF8A3D88,transparent),#140800', html: '<div class="sub">Favourite court</div><div class="big">📍</div><div class="lead">' + esc(w.place) + '</div>' },
      { bg: 'radial-gradient(90% 60% at 80% 10%,#FF2BD6aa,transparent),radial-gradient(80% 60% at 10% 90%,#3D6BFFcc,transparent),#0D0B1F', html: '<div class="sub">Your OmniScore</div><div class="big" data-count="' + k.score + '">0</div><div class="lead">' + k.tier.icon + ' ' + k.tier.name + '</div>' },
    ], { share });
  });
  OS.wrappedCanvas = (w, k, gr) => {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const x = c.getContext('2d');
    let gd = x.createRadialGradient(860, 200, 50, 860, 200, 1000); gd.addColorStop(0, '#FF2BD6'); gd.addColorStop(1, 'rgba(13,11,31,0)');
    x.fillStyle = '#0D0B1F'; x.fillRect(0, 0, 1080, 1920); x.fillStyle = gd; x.fillRect(0, 0, 1080, 1920);
    gd = x.createRadialGradient(150, 1700, 50, 150, 1700, 1000); gd.addColorStop(0, '#3D6BFF'); gd.addColorStop(1, 'rgba(13,11,31,0)'); x.fillStyle = gd; x.fillRect(0, 0, 1080, 1920);
    x.fillStyle = '#fff'; x.textAlign = 'left';
    x.font = '600 44px "Readex Pro","Readex Pro Arabic",system-ui'; x.fillText('OMNISPORTS WRAPPED ' + w.year, 90, 180);
    x.font = '600 120px "Readex Pro","Readex Pro Arabic",system-ui'; x.fillText(me().name.split(' ')[0], 90, 330);
    const rows = [['Matches', w.matches], ['Wins', w.wins], ['MOTM', w.motm], ['OmniScore', k.score + ' ' + k.tier.icon]];
    rows.forEach(([l, v], i) => { x.font = '600 46px "Readex Pro","Readex Pro Arabic",system-ui'; x.globalAlpha = 0.7; x.fillText(l.toUpperCase(), 90, 560 + i * 250); x.globalAlpha = 1; x.font = '600 150px "Readex Pro","Readex Pro Arabic",system-ui'; x.fillText(String(v), 90, 700 + i * 250); });
    x.font = '600 46px "Readex Pro","Readex Pro Arabic",system-ui'; x.globalAlpha = 0.7; x.fillText('BEST TEAMMATE', 90, 1580); x.globalAlpha = 1; x.font = '600 70px "Readex Pro","Readex Pro Arabic",system-ui'; x.fillText(w.mate ? w.mate.name : '—', 90, 1670);
    x.font = '600 36px "Readex Pro","Readex Pro Arabic",system-ui'; x.globalAlpha = 0.6; x.fillText(gr.name + ' · OmniSports by ' + OS.PUBLISHER, 90, 1840);
    return c;
  };

  /* ======================= Season & player card ======================= */
  OS.route('/season', () => {
    const gr = g(); const k = api.kpi(gr.id, me().id, 'season'); const tb = api.table(gr.id, 'season'); const row = tb.find((r) => r.pid === me().id) || {};
    const e = api.elo(gr.id, gr.activity); const cs = getComputedStyle(document.documentElement);
    const bars = [['Attendance', k.att, k.K.attendance + '% target'], ['Reliability', k.rel, k.K.reliability + '% target'], ['Fair play', k.fair, k.yellows + ' 🟨 · ' + k.fairs + ' 🏅'], ['Payments', k.pay, '100% target'], ['Win rate', k.win, k.wins + ' wins']];
    return '<button class="btn sm ghost" data-a="back">' + OS.icon('back', 'sm flip') + t('Back') + '</button><h1 style="margin:14px 0 4px">' + t('Season & score') + '</h1><p class="muted">' + api.seasonLabel('season') + ' · ' + esc(gr.name) + '</p>' +
      '<div class="card center" style="margin-top:14px">' + OS.ring(k.score, 170, 14, cs.getPropertyValue('--primary').trim(), '<div><div class="big" data-count="' + k.score + '">0</div><div class="tiny muted" style="font-weight:600">OMNISCORE</div></div>') + '<div style="margin-top:10px"><span class="tier">' + k.tier.icon + ' ' + k.tier.name + '</span></div><p class="small muted" style="margin:10px 0 0">25 attendance · 25 reliability · 20 fair play · 15 payments · 10 MOTM · 5 wins</p></div>' +
      '<div class="card">' + bars.map(([l, v, s]) => '<div style="margin:8px 0"><div class="row between small"><b>' + t(l) + '</b><span class="muted">' + s + ' · <b style="color:var(--text)">' + v + '%</b></span></div><div class="wp" style="margin-top:6px;height:8px"><i style="width:' + v + '%;background:linear-gradient(90deg,var(--primary),var(--primary-2))"></i></div></div>').join('') + '</div>' +
      '<div class="statgrid" style="margin-top:12px"><div class="stat"><b>' + (row.P || 0) + '</b><small>Played</small></div><div class="stat"><b>' + (row.motm || 0) + '</b><small>⭐ MOTM</small></div><div class="stat"><b>#' + (row.rank || '–') + '</b><small>Rank</small></div><div class="stat"><b>' + k.warm + '</b><small>Warm-ups</small></div><div class="stat"><b>' + (gr.targets.elo ? e.rating(me().id) : '–') + '</b><small>Elo</small></div><div class="stat"><b>' + api.streak(gr.id, me().id) + '</b><small>🔥 Streak</small></div></div>' +
      (gr.targets.elo ? '<div class="card" style="margin-top:12px"><div class="kicker">Elo · ' + esc(gr.activity) + '</div>' + OS.spark(e.hist(me().id), cs.getPropertyValue('--primary').trim()) + '</div>' : '') +
      '<div class="btnrow" style="margin-top:14px"><button class="btn primary" data-a="go" data-v="#/player/' + me().id + '">🃏 ' + t('Player card') + '</button><button class="btn ghost" data-a="wrapped">🎁 ' + t('Wrapped') + '</button></div>';
  });

  OS.route('/player/:id', (id) => {
    const gr = g(); const p = api.player(+id); const k = api.kpi(gr.id, p.id, 'season'); const row = api.table(gr.id, 'all').find((r) => r.pid === p.id) || {};
    const e = api.elo(gr.id, gr.activity); const mem = api.member(gr.id, p.id) || {};
    const html = '<button class="btn sm ghost" data-a="back">' + OS.icon('back', 'sm flip') + t('Back') + '</button><div style="margin-top:14px" class="center"><canvas id="pcard" width="600" height="840" class="pcard" style="width:260px;border-radius:22px;box-shadow:var(--shadow-lg)"></canvas></div>' +
      '<div class="btnrow" style="margin-top:14px"><button class="btn primary" data-a="sharePcard">' + OS.icon('share', 'sm') + 'Share card</button>' + (p.phone && p.id !== me().id ? '<button class="btn wa" data-a="waTo" data-v="' + p.phone + '">WhatsApp</button>' : '') + '</div>' +
      '<div class="statgrid" style="margin-top:14px"><div class="stat"><b>' + (row.P || 0) + '</b><small>Played</small></div><div class="stat"><b>' + (row.W || 0) + '</b><small>Wins</small></div><div class="stat"><b>' + (row.motm || 0) + '</b><small>⭐ MOTM</small></div><div class="stat"><b>' + k.score + '</b><small>OmniScore</small></div><div class="stat"><b>' + e.rating(p.id) + '</b><small>Elo</small></div><div class="stat"><b>' + (row.seniority || 'Rookie') + '</b><small>Seniority</small></div></div>' +
      '<div class="card" style="margin-top:12px"><div class="kicker">Elo trend</div>' + OS.spark(e.hist(p.id), getComputedStyle(document.documentElement).getPropertyValue('--primary').trim()) + '</div>' +
      (mem.avail && mem.avail !== 'available' ? '<p class="center muted">' + (mem.avail === 'injured' ? '🤕 Injured' : '✈️ Travelling') + '</p>' : '');
    return { html, after: () => OS.drawPlayerCard(OS.$('#pcard'), p, k, row, e.rating(p.id), gr) };
  });
  OS.on('waTo', (ph) => OS.wa('', ph));
  OS.on('sharePcard', () => OS.shareCanvas(OS.$('#pcard'), 'omnisports-card.png'));
  OS.drawPlayerCard = (c, p, k, row, elo, gr) => {
    const x = c.getContext('2d'); const W = 600, H = 840;
    const sk = api.skill(gr.id, gr.activity, p.id); // tier = skill (Elo rank in the group), OmniScore = reliability
    const tierCol = { legend: ['#FFE38A', '#B8860B'], star: ['#E8EEF6', '#8C9BB0'], regular: ['#F3C79B', '#A0602A'], rookie: ['#B8F5D8', '#2E8B60'] }[sk.tier.k];
    const gd = x.createLinearGradient(0, 0, W, H); gd.addColorStop(0, tierCol[0]); gd.addColorStop(1, tierCol[1]);
    x.fillStyle = gd; x.beginPath(); x.moveTo(60, 0); x.lineTo(540, 0); x.quadraticCurveTo(600, 0, 600, 60); x.lineTo(600, 700); x.lineTo(300, 840); x.lineTo(0, 700); x.lineTo(0, 60); x.quadraticCurveTo(0, 0, 60, 0); x.fill();
    x.globalAlpha = 0.12; x.strokeStyle = '#000'; for (let i = -800; i < 800; i += 28) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 840, 840); x.stroke(); } x.globalAlpha = 1;
    x.fillStyle = '#1A1408'; x.textAlign = 'center';
    x.font = '600 120px "Readex Pro","Readex Pro Arabic",system-ui'; x.fillText(String(sk.ovr), 120, 160);
    x.font = '600 30px "Readex Pro","Readex Pro Arabic",system-ui'; x.fillText(OS.activity(gr.activity).emoji + ' ' + t(sk.tier.name).toUpperCase(), 120, 205);
    x.beginPath(); x.arc(380, 200, 130, 0, Math.PI * 2); x.fillStyle = 'rgba(255,255,255,.35)'; x.fill();
    x.font = '150px "Readex Pro","Readex Pro Arabic",system-ui'; x.fillText(p.emoji || OS.initials(p.name), 380, 255);
    x.fillStyle = '#1A1408'; x.font = '600 54px "Readex Pro","Readex Pro Arabic",system-ui'; const nm = p.name.toUpperCase(); x.fillText(nm.length > 18 ? nm.slice(0, 17) + '…' : nm, 300, 420);
    x.fillRect(120, 445, 360, 3);
    x.font = '600 26px "Readex Pro","Readex Pro Arabic",system-ui'; x.textAlign = 'center'; x.fillText('OmniScore ' + k.score + (k.rel >= 90 ? ' · ' + t('Reliable') : '') + (sk.provisional ? ' · ' + t('Provisional') : ''), 300, 478);
    const st = [['ATT', k.att], ['REL', k.rel], ['FAIR', k.fair], ['WIN', k.win], ['ELO', elo], ['MOTM', row.motm || 0]];
    st.forEach(([l, v], i) => { const col = i % 2, r = Math.floor(i / 2); const cx = col ? 390 : 170, cy = 545 + r * 62; x.textAlign = 'right'; x.font = '600 46px "Readex Pro","Readex Pro Arabic",system-ui'; x.fillText(String(v), cx, cy); x.textAlign = 'left'; x.font = '600 32px "Readex Pro","Readex Pro Arabic",system-ui'; x.fillText(l, cx + 14, cy); });
    x.textAlign = 'center'; x.font = '600 24px "Readex Pro","Readex Pro Arabic",system-ui'; x.globalAlpha = 0.75; x.fillText(gr.name.toUpperCase() + ' · OMNISPORTS', 300, 760); x.globalAlpha = 1;
  };

  /* ======================= notifications & group switcher ======================= */
  OS.on('notifs', () => {
    const list = api.notifications();
    OS.sheet('<div class="row between"><h2>' + t('Notifications') + '</h2>' + (list.length ? '<button class="btn sm ghost" data-a="readAll">Mark all read</button>' : '') + '</div>' + (list.length ? '<div class="list">' + list.map((n) => '<button class="li" data-a="openNotif" data-v="' + n.id + '"' + (n.read ? '' : ' style="background:color-mix(in srgb,var(--primary) 7%,transparent)"') + '><div class="grow"><div class="ttl">' + esc(n.title) + '</div><div class="sub">' + esc(n.body || '') + '</div></div><span class="tiny muted">' + OS.ago(n.at) + '</span></button>').join('') + '</div>' : OS.empty('🔔', 'All caught up', 'Match news, payments and mentions land here.')));
  });
  OS.on('readAll', () => { api.readAll(); OS.closeSheet(); OS.refresh(); });
  OS.on('openNotif', (id) => { const n = OS.db.notifications.find((x) => x.id === +id); n.read = true; OS.save(); OS.closeSheet(); if (n.groupId) OS.lsSet('omnisports.gid', n.groupId); OS.go(n.matchId ? '#/match/' + n.matchId : '#/home'); OS.render(true); });
  OS.on('groupSwitch', () => {
    const gs = api.groupsOf(me().id); const cur = g();
    OS.sheet('<h2>' + t('Your groups') + '</h2><div class="list">' + gs.map((x) => '<button class="li" data-a="pickGroup" data-v="' + x.id + '"><span class="glogo" style="width:40px;height:40px;border-radius:13px;display:grid;place-items:center;font-size:20px;background:' + esc(x.color) + '22">' + x.emoji + '</span><span class="grow"><div class="ttl">' + esc(x.name) + '</div><div class="sub">' + esc(x.activity) + ' · ' + api.members(x.id).length + ' members' + (api.unread(x.id) ? ' · ' + api.unread(x.id) + ' new' : '') + '</div></span>' + (cur && x.id === cur.id ? OS.icon('check') : '') + '</button>').join('') + '</div><div class="col" style="margin-top:12px"><button class="btn primary" data-a="newGroup">＋ ' + t('Create a new group') + '</button>' + (cur && api.amAdmin(cur.id) ? '<div class="btnrow"><button class="btn ghost" data-a="branding">🎨 Club name & logo</button><button class="btn ghost" data-a="editGroup">' + t('Edit') + ' group</button></div>' : '') + '</div>');
  });
  OS.on('pickGroup', (id) => { OS.lsSet('omnisports.gid', +id); OS.closeSheet(); OS.go('#/home'); OS.render(true); });
  const groupForm = (x) => '<form data-f="saveGroup"><input type="hidden" name="id" value="' + (x ? x.id : '') + '"><div class="field"><label>Group name</label><input class="input" name="name" required value="' + esc(x ? x.name : '') + '" autofocus></div><div class="field"><label>Activity</label><select class="input" name="activity">' + OS.ACTIVITIES.filter((a) => !a.adaptive).map((a) => '<option' + (x && x.activity === a.name ? ' selected' : '') + '>' + a.emoji + ' ' + a.name + '</option>').join('') + '<optgroup label="' + esc(t('Adaptive / para')) + '">' + OS.ACTIVITIES.filter((a) => a.adaptive).map((a) => '<option' + (x && x.activity === a.name ? ' selected' : '') + '>' + a.emoji + ' ' + a.name + '</option>').join('') + '</optgroup></select></div><div class="grid2"><div class="field"><label>Currency</label><select class="input" name="currency">' + ['QAR', 'DZD', 'EUR', 'USD', 'SAR', 'AED', 'GBP', 'MAD', 'TND', 'KWD', 'BHD', 'OMR'].map((c) => '<option' + (x && x.currency === c ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></div><div class="field"><label>' + t('Players per match') + '</label><input class="input" name="maxPlayers" type="number" min="0" max="60" value="' + (x ? x.maxPlayers : 0) + '"></div></div><p class="tiny muted" style="margin-top:-6px">0 = no limit</p><div class="field"><label>' + t('How to pay me') + '</label><textarea class="input" name="payInfo" rows="2" maxlength="200" placeholder="Fawran 5555 1234 · IBAN QA00… · cash at the pitch">' + esc(x && x.payInfo || '') + '</textarea><p class="tiny muted">' + t('Shown in the pay screen and in reminders.') + '</p></div><div class="field"><label>' + t('Round each share up to') + '</label><select class="input" name="roundTo">' + [0, 100, 500, 1000].map((v) => '<option value="' + v + '"' + ((x && x.roundTo || 0) === v ? ' selected' : '') + '>' + (v ? (v / 100) + ' ' + (x ? x.currency : '') : t('No rounding (exact split)')) + '</option>').join('') + '</select><p class="tiny muted">' + t('Easier with cash. The extra goes to the group kitty. Applies to new matches.') + '</p></div><button class="btn primary block">' + t('Save') + '</button></form>';
  OS.on('newGroup', () => OS.sheet('<h2>' + t('Create a new group') + '</h2>' + groupForm(null)));
  OS.on('editGroup', () => OS.sheet('<h2>' + t('Group settings') + '</h2>' + groupForm(g())));
  OS.on('saveGroup', (d) => {
    const act = d.activity.replace(/^\S+\s/, '');
    const isNew = !d.id;
    const gr = api.saveGroup({ id: d.id ? +d.id : null, name: d.name.trim(), activity: act, emoji: OS.activity(act).emoji, currency: d.currency, maxPlayers: +d.maxPlayers || 0, payInfo: (d.payInfo || '').trim(), roundTo: +d.roundTo || 0, roundSince: (+d.roundTo || 0) !== ((d.id && api.group(+d.id).roundTo) || 0) ? Date.now() : (d.id && api.group(+d.id).roundSince) || 0 });
    OS.lsSet('omnisports.gid', gr.id); OS.closeSheet(); OS.go(isNew ? '#/group' : '#/home'); OS.render(true);
    OS.toast(isNew ? 'Group created. Add your members now.' : 'Saved ✓');
  });
  OS.on('branding', () => {
    const x = g();
    OS.sheet('<h2>🎨 Club name & logo</h2><form data-f="saveBranding"><div class="field"><label>Club name</label><input class="input" name="clubName" value="' + esc(x.clubName || x.name) + '"></div><div class="field"><label>Logo (emoji)</label><input class="input" name="emoji" value="' + esc(x.emoji) + '" maxlength="4"></div><div class="field"><label>Club colour</label><input class="input" name="color" type="color" value="' + esc(x.color || '#00C27A') + '" style="height:56px;padding:6px"></div><button class="btn primary block">' + t('Save') + '</button></form>');
  });
  OS.on('saveBranding', (d) => { api.saveGroup({ id: g().id, name: g().name, clubName: d.clubName, emoji: d.emoji, color: d.color }); OS.closeSheet(); OS.refresh(); });
})(window.OS);
