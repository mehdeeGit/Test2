/* Matches/events: list, create/edit, match page, teams & Elo balance, broadcast line-up,
   costs & exact split, payments, live score with momentum, predictions, MOTM, extras. */
'use strict';
(function (OS) {
  const { esc, t, api } = OS;
  const g = () => OS.currentGroup();
  const me = () => api.me();

  /* ======================= list ======================= */
  let listTab = 'up';
  OS.route('/matches', () => {
    const gr = g(); if (!gr) return OS.noGroup();
    const up = api.upcoming(gr.id), past = api.past(gr.id);
    const list = listTab === 'up' ? up : past;
    const isEv = !OS.hasTeams(gr.activity);
    return '<div class="row between" style="margin-bottom:12px"><h1>' + t(isEv ? 'Events' : 'Matches') + '</h1><button class="btn sm ghost" data-a="go" data-v="#/table">🏆 ' + t('Points table') + '</button></div>' +
      '<div class="seg" style="margin-bottom:14px"><button class="' + (listTab === 'up' ? 'on' : '') + '" data-a="mtab" data-v="up">' + t('Upcoming') + ' · ' + up.length + '</button><button class="' + (listTab === 'past' ? 'on' : '') + '" data-a="mtab" data-v="past">' + t('Past') + ' · ' + past.length + '</button></div>' +
      (list.length ? list.map(OS.matchCard).join('') : OS.empty(listTab === 'up' ? '📅' : '🗂️', listTab === 'up' ? t('No upcoming match yet') : 'No past events yet', listTab === 'up' ? 'When an admin creates one, everyone gets notified.' : '', api.amAdmin(gr.id) && listTab === 'up' ? '<button class="btn primary" data-a="newMatch">' + t('Create the next match') + '</button>' : ''));
  });
  OS.on('mtab', (v) => { listTab = v; OS.render(false); });
  OS.matchCard = (m) => {
    const gr = api.group(m.groupId); const d = new Date(m.startsAt); const a = api.att(m, me().id);
    const ins = api.inList(m); const past = api.isPast(m);
    const st = a && a.answer === 'in' && !a.dropped ? OS.chip('✓ In' + (a.team ? ' · ' + a.team : ''), 'ok') : a && a.answer === 'waiting' ? OS.chip('Waiting', 'warn') : a && a.answer === 'maybe' ? OS.chip('Maybe', 'info') : '';
    const live = m.live && m.live.on && !past ? OS.chip('LIVE ' + m.live.a + '–' + m.live.b, 'live') : '';
    const pay = past && api.totalCost(m) ? (api.fullyPaid(m) ? OS.chip(t('FULLY PAID'), 'ok') : OS.chip(t('PAYMENT PENDING'), 'bad')) : '';
    const wp = !past && OS.hasTeams(m.activity) ? api.winProb(m) : null;
    return '<div class="card tap" data-a="go" data-v="#/match/' + m.id + '"><div class="mcard"><div class="mdate"><small>' + d.toLocaleDateString(OS.locale(), { month: 'short' }) + '</small><b>' + d.getDate() + '</b><small>' + d.toLocaleDateString(OS.locale(), { weekday: 'short' }) + '</small></div><div class="grow"><div class="row" style="gap:6px"><b class="ell grow">' + OS.activity(m.activity).emoji + ' ' + esc(m.title) + '</b>' + (m.scoreA != null ? '<span class="score">' + m.scoreA + '–' + m.scoreB + '</span>' : '') + '</div><div class="small muted ell">' + OS.fmtTime(m.startsAt) + (m.place ? ' · ' + esc(m.place) : '') + '</div><div class="row wrap" style="gap:6px;margin-top:6px">' + live + st + pay + OS.chip('👥 ' + ins.length + (m.maxPlayers ? '/' + m.maxPlayers : '')) + (api.waiting(m).length ? OS.chip('⏳ ' + api.waiting(m).length) : '') + '</div>' + (wp ? '<div class="wp" style="margin-top:8px" title="' + t('Win probability') + '"><i style="width:' + wp.a * 100 + '%;background:#00C27A"></i><i style="flex:1;background:#FFB020"></i></div>' : '') + '</div></div></div>';
  };

  /* ======================= create / edit ======================= */
  OS.on('newMatch', () => OS.matchForm(null));
  OS.on('editMatch', (id) => OS.matchForm(api.match(id)));
  OS.matchForm = (m) => {
    const gr = g(); const last = api.matches(gr.id).filter((x) => !x.deleted).sort((a, b) => b.createdAt - a.createdAt)[0];
    const src = m || last; const act = src ? src.activity : gr.activity; const fam = OS.family(act);
    let when = m ? m.startsAt : last ? last.startsAt + 7 * OS.DAY : Date.now() + 2 * OS.DAY;
    while (!m && when < Date.now()) when += 7 * OS.DAY;
    const local = new Date(when - new Date(when).getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    const places = [...new Set(api.matches(gr.id).map((x) => x.place).filter(Boolean))].slice(0, 5);
    const mem = api.members(gr.id);
    const picked = m ? api.inList(m).map((a) => a.playerId) : [];
    const famFields = {
      racket: [['format', 'Format', ['Doubles', 'Singles']], ['level', 'Level (0–7)'], ['booked', 'Court booked', 'bool']],
      padel: [['type', 'Type', ['Friendly', 'Competitive']], ['level', 'Level range (0–7)'], ['open', 'Match', ['Open', 'Private']], ['booked', 'Court booked', 'bool']],
      endurance: [['type', 'Type', ['Road', 'MTB', 'Gravel', 'e-bike', 'Trail', 'Track']], ['route', 'Route link (GPX/Strava)'], ['distance', 'Distance km'], ['elev', 'Elevation m'], ['pace', 'Pace group', ['A 30+ km/h', 'B 25–30', 'C social', 'All levels']], ['start', 'Start point'], ['cafe', 'Café stop'], ['regroup', 'Regroup points']],
      swim: [['venue', 'Venue', ['Pool 25 m', 'Pool 50 m', 'Open water', 'Sea', 'River', 'Lake']], ['distance', 'Distance m'], ['stroke', 'Stroke'], ['temp', 'Water temp °C'], ['buddy', 'Safety buddy']],
      outdoor: [['distance', 'Target distance'], ['gain', 'Height gain'], ['duration', 'Duration'], ['meet', 'Meeting point'], ['transport', 'Transport'], ['gear', 'Gear list']],
      travel: [['itinerary', 'Itinerary by day'], ['docs', 'Documents'], ['rooms', 'Rooms'], ['flights', 'Flights/bus'], ['deposit', 'Deposit'], ['instal', 'Instalments']],
      table: [['format', 'Format'], ['toWin', 'Score to win']],
      cricket: [['format', 'Format', Object.keys(OS.CRICKET_FORMATS)], ['ball', 'Ball', ['Tape ball', 'Tennis ball', 'Leather']], ['overs', 'Overs per side'], ['ground', 'Ground booked', 'bool'], ['umpire', 'Umpire']],
    }[/cricket/i.test(act) ? 'cricket' : fam] || [];
    const det = (m && m.details) || {};
    const famHtml = famFields.map(([k, l, opt]) => opt === 'bool' ? '<label class="switch"><span>' + l + '</span><input type="checkbox" name="d_' + k + '"' + (det[k] ? ' checked' : '') + '></label>' : Array.isArray(opt) ? '<div class="field"><label>' + l + '</label><select class="input" name="d_' + k + '">' + opt.map((o) => '<option' + (det[k] === o ? ' selected' : '') + '>' + o + '</option>').join('') + '</select></div>' : '<div class="field"><label>' + l + '</label><input class="input" name="d_' + k + '" value="' + esc(det[k] || '') + '"></div>').join('');
    OS.sheet('<h2>' + (m ? t('Edit') : '＋ ' + t('New ' + OS.eventNoun(gr.activity))) + '</h2>' + (!m && last ? '<p class="small muted" style="margin-top:-8px">Copied from your last ' + OS.eventNoun(gr.activity) + '. Change only what is different.</p>' : '') +
      '<form data-f="saveMatch"><input type="hidden" name="id" value="' + (m ? m.id : '') + '">' +
      '<div class="field"><label>' + t('Date & time') + '</label><input class="input" type="datetime-local" name="when" value="' + local + '" required></div>' +
      '<div class="field"><label>' + t('Place') + '</label><input class="input" name="place" value="' + esc(src ? src.place : '') + '" list="placesList"><datalist id="placesList">' + places.map((p) => '<option>' + esc(p) + '</option>').join('') + '</datalist>' + (places.length ? '<div class="chips" style="margin-top:4px">' + places.map((p) => '<button type="button" class="fchip" onclick="this.form.place.value=this.textContent">' + esc(p) + '</button>').join('') + '</div>' : '') + '</div>' +
      '<details' + (m ? ' open' : '') + '><summary class="btn ghost block" style="margin-bottom:12px">' + t('More options (court, money, players)') + '</summary>' +
      '<div class="field"><label>Title</label><input class="input" name="title" value="' + esc(m ? m.title : src ? src.title : OS.defaultTitle(gr.activity)) + '"></div>' +
      '<div class="field"><label>Google Maps link</label><input class="input" name="mapUrl" value="' + esc(src ? src.mapUrl || '' : '') + '" placeholder="Paste a maps link: coordinates are read automatically"></div>' +
      (m ? '' : '<div class="grid2"><div class="field"><label>Court / field hire</label><input class="input" name="cost" inputmode="decimal" value="' + (src && src.costs[0] ? src.costs[0].amount / 100 : '') + '" placeholder="0"></div><div class="field"><label>Currency</label><input class="input" value="' + gr.currency + '" disabled></div></div>') +
      '<div class="field"><label>' + t('Duration (minutes)') + '</label><input class="input" type="number" name="durationMin" min="15" max="10080" step="15" value="' + (src && src.durationMin ? src.durationMin : OS.defaultDuration(act, src && src.details)) + '"></div>' +
      '<div class="field"><label>' + t('Players per match') + ' (0 = no limit)</label><input class="input" type="number" name="maxPlayers" min="0" value="' + (src ? src.maxPlayers : gr.maxPlayers) + '"></div>' +
      famHtml +
      '<label class="switch"><span>' + t('Self-enrol') + '</span><input type="checkbox" name="selfEnrol"' + (!src || src.selfEnrol ? ' checked' : '') + '></label>' +
      '<div class="field"><label>' + t('Close enrolment hours before') + '</label><input class="input" type="number" name="closeH" min="0" max="168" value="' + (src ? src.closeH : 2) + '"></div>' +
      '<label class="switch"><span>' + t('Late drop-outs still pay') + '</span><input type="checkbox" name="lateDropPays"' + (!src || src.lateDropPays ? ' checked' : '') + '></label>' +
      '<label class="switch"><span>' + t('Repeat weekly') + '</span><input type="checkbox" name="repeatWeekly"' + ((src && src.repeatWeekly) || (!m && last && last.startsAt > Date.now() - 8 * OS.DAY) ? ' checked' : '') + '></label>' +
      (m ? '' : '<div class="lbl" style="margin:12px 0 6px">' + t('Choose players') + ' <span class="muted">(beyond the max become SUB)</span></div><div class="list" style="max-height:260px;overflow:auto">' + mem.map((x) => '<label class="li switch" style="min-height:52px">' + OS.av(x.p, 'sm') + '<span class="grow ell">' + esc(x.p.name) + (x.isGuest ? ' ' + OS.chip('GUEST', 'info') : '') + '</span><input type="checkbox" name="players[]" value="' + x.playerId + '"' + (picked.includes(x.playerId) ? ' checked' : '') + '></label>').join('') + '</div>') +
      '</details><button class="btn primary block" style="margin-top:14px">' + (m ? t('Save') : t('Create')) + '</button>' + (m ? '<button type="button" class="btn danger block" style="margin-top:8px" data-a="delMatch" data-v="' + m.id + '">' + t('Delete') + '</button>' : '') + '</form>');
  };
  OS.parseCoords = (url) => { const m = String(url || '').match(/(-?\d{1,2}\.\d{3,})[,\s]+(-?\d{1,3}\.\d{3,})/) || String(url || '').match(/@(-?\d+\.\d+),(-?\d+\.\d+)/); return m ? [+m[1], +m[2]] : null; };
  OS.on('saveMatch', (d) => {
    const gr = g(); const when = new Date(d.when).getTime();
    const details = {}; Object.keys(d).filter((k) => k.startsWith('d_')).forEach((k) => { details[k.slice(2)] = d[k]; });
    const co = OS.parseCoords(d.mapUrl);
    const o = { id: d.id ? +d.id : null, groupId: gr.id, startsAt: when, place: d.place, title: d.title, mapUrl: d.mapUrl, lat: co ? co[0] : null, lng: co ? co[1] : null, maxPlayers: +d.maxPlayers || 0, selfEnrol: !!d.selfEnrol, closeH: +d.closeH || 0, lateDropPays: !!d.lateDropPays, repeatWeekly: !!d.repeatWeekly, durationMin: +d.durationMin || null, details };
    if (!d.id) o.players = (d._multi['players[]'] || []).map(Number);
    if (!o.lat && d.id) { const old = api.match(d.id); o.lat = old.lat; o.lng = old.lng; }
    const { m, isNew } = api.saveMatch(o);
    if (isNew && OS.toCents(d.cost) > 0) api.addCost(m.id, 'Court / field hire', '', OS.toCents(d.cost));
    OS.closeSheet(); OS.go('#/match/' + m.id); OS.render(true);
    if (isNew) OS.sheet('<div class="center"><div style="font-size:56px">🎉</div><h2>' + t('Created!') + '</h2><p class="muted small">' + t('Now send it to the group on WhatsApp so everyone can answer.') + '</p><button class="btn wa block" data-a="shareMatch" data-v="' + m.id + '">Announce on WhatsApp (with Join link)</button><button class="btn ghost block" style="margin-top:8px" data-a="close">Later</button></div>');
  });
  OS.on('delMatch', async (id) => { if (await OS.confirm('Delete this ' + OS.eventNoun(api.match(id).activity) + '?', 'Players, costs and payments for it will be hidden.', t('Delete'), true)) { api.deleteMatch(+id); OS.go('#/matches'); } });
  OS.on('shareMatch', (id) => { OS.closeSheet(); OS.wa(api.matchShareText(api.match(id))); });

  /* ======================= match page ======================= */
  OS.route('/match/:id', (id) => OS.matchPage(id));
  OS.route('/match/:id/money', (id) => { const r = OS.matchPage(id); return { html: r.html, after: (v) => { r.after(v); const el = OS.$('#sec-money'); if (el) el.scrollIntoView({ behavior: OS.scrollMode() }); } }; });
  OS.matchPage = (id) => {
    const m = api.match(id); if (!m || m.deleted) return OS.empty('🤷', 'Match not found', '');
    const gr = api.group(m.groupId); const admin = api.amAdmin(gr.id); const a = api.att(m, me().id);
    const fam = OS.family(m.activity); const teamsOn = OS.hasTeams(m.activity); const past = api.isPast(m);
    const cost = api.totalCost(m);
    const head = '<div class="row between" style="margin-bottom:10px"><button class="btn sm ghost" data-a="back">' + OS.icon('back', 'sm flip') + t('Back') + '</button><div class="row" style="gap:6px">' + (admin ? '<button class="iconbtn" data-a="editMatch" data-v="' + m.id + '" aria-label="Edit">' + OS.icon('edit') + '</button>' : '') + '<button class="iconbtn" data-a="shareMatch" data-v="' + m.id + '" aria-label="Share">' + OS.icon('share') + '</button></div></div>' +
      '<div class="hero"><div class="row between"><div class="kicker">' + OS.activity(m.activity).emoji + ' ' + esc(m.activity.toUpperCase()) + '</div>' + (cost ? (api.fullyPaid(m) ? OS.chip(t('FULLY PAID'), 'ok') : OS.chip(t('PAYMENT PENDING'), 'bad')) : '') + '</div><h1 style="font-size:1.6em;margin:8px 0 6px">' + esc(m.title) + '</h1><div class="meta">' + OS.icon('cal', 'sm') + ' ' + OS.fmtWhen(m.startsAt) + '</div>' + (m.place ? '<a class="meta row" style="gap:4px;color:inherit;margin-top:4px" target="_blank" rel="noopener" href="' + esc(m.mapUrl || 'https://www.google.com/maps/search/' + encodeURIComponent(m.place)) + '">' + OS.icon('pin', 'sm') + '<span class="ell" style="text-decoration:underline">' + esc(m.place) + '</span></a>' : '') +
      (m.scoreA != null ? '<div class="livebig" style="margin-top:14px"><div><div class="kicker">Team A</div><div class="sc">' + m.scoreA + '</div></div><div class="kicker">FT</div><div><div class="kicker">Team B</div><div class="sc">' + m.scoreB + '</div></div></div>' : !past ? '<div class="cd" data-cd="' + m.startsAt + '"><div><b>--</b><small>days</small></div><div><b>--</b><small>hrs</small></div><div><b>--</b><small>min</small></div><div><b>--</b><small>sec</small></div></div>' : '') +
      (!past ? OS.enrolBar(m, a) : '') + '</div>';
    const details = Object.entries(m.details || {}).filter(([, v]) => v !== '' && v != null && v !== false);
    const detHtml = details.length ? '<div class="card" style="margin-top:12px"><div class="row wrap" style="gap:6px">' + details.map(([k, v]) => '<span class="badge-pill">' + esc(k) + ': <b>' + esc(v === true ? '✓' : v) + '</b></span>').join('') + '</div></div>' : '';
    const parts = [head, detHtml, '<div id="weather"></div>', OS.playersSection(m, admin)];
    if (teamsOn) parts.push(OS.teamsSection(m, admin));
    else parts.push(OS.resultsSection(m, admin));
    parts.push(OS.moneySection(m, admin, gr));
    if (OS.hasMotm(m.activity) && m.scoreA != null) parts.push(OS.motmSection(m));
    if (teamsOn) parts.push(OS.predictSection(m));
    if (admin) parts.push(OS.cardsSection(m));
    parts.push(OS.extrasSection(m));
    return { html: parts.join(''), after: (v) => { OS.tickCountdown(v); OS.loadWeather(m); if (OS.$('#court')) OS.drawCourt(m); } };
  };
  OS.enrolBar = (m, a) => {
    const st = a ? (a.answer === 'in' && !a.dropped ? 'in' : a.answer) : null;
    const dl = api.deadline(m); const closed = Date.now() > dl;
    const btn = (ans, label, on) => '<button class="btn ' + (on ? 'white' : 'glass') + '" data-a="' + (ans === 'in' && !on ? 'enrolIn' : 'enrol') + '" data-v="' + m.id + (ans === 'in' && !on ? '' : ':' + ans) + '">' + label + '</button>';
    return '<div class="btnrow" style="margin-top:14px">' + btn('in', '🙋 ' + t("I'm in"), st === 'in') + btn('maybe', '🤔 ' + t('Maybe'), st === 'maybe') + btn('absent', '🙅 ' + t("I'm out"), st === 'absent') + '</div>' +
      '<div class="tiny" style="margin-top:8px;opacity:.8">' + (m.selfEnrol ? (closed ? '⏰ Enrolment closed' : '⏰ Enrolment closes ' + OS.fmtWhen(dl)) : '🔒 The admin picks the players for this match.') + (m.lateDropPays ? ' · Late drop-outs still pay' : '') + (st === 'waiting' ? ' · You are on the waiting list' : '') + '</div>';
  };

  OS.playersSection = (m, admin) => {
    const ins = api.inList(m); const main = ins.filter((a) => !a.isSub && !a.isGuest), subs = ins.filter((a) => a.isSub), guests = ins.filter((a) => a.isGuest);
    const wait = api.waiting(m), maybe = m.att.filter((a) => a.answer === 'maybe'), out = m.att.filter((a) => a.answer === 'absent');
    const sh = api.shares(m).charge;
    const row = (a, extra) => { const p = api.player(a.playerId); const ps = sh[a.playerId] ? api.payStatus(m, a.playerId) : null; return '<div class="pl"' + (admin ? ' data-a="playerMenu" data-v="' + m.id + ':' + p.id + '" style="cursor:pointer"' : '') + '>' + OS.av(p, 'sm') + '<span class="nm">' + esc(p.name) + (p.id === me().id ? ' <span class="muted small">(you)</span>' : '') + '</span>' + (extra || '') + (a.team ? OS.chip(a.team, a.team === 'A' ? 'ok' : 'warn') : '') + (a.isSub ? OS.chip('SUB', 'info') : '') + (a.isGuest ? OS.chip('GUEST', 'info') : '') + (a.noShow ? OS.chip('NO-SHOW', 'bad') : '') + (a.lateDrop ? OS.chip('LATE DROP', 'warn') : '') + (ps ? OS.payChip(ps) : '') + '</div>'; };
    let h = OS.sec('Who is playing?') + '<div class="card">';
    h += main.length ? main.map((a) => row(a)).join('') : '<p class="muted small">Nobody yet. Be the first! 🙋</p>';
    if (subs.length) h += '<div class="lbl" style="margin-top:12px">' + t('Substitutes') + '</div>' + subs.map((a) => row(a)).join('');
    if (guests.length) h += '<div class="lbl" style="margin-top:12px">Guests</div>' + guests.map((a) => row(a, a.sponsorId ? '<span class="tiny muted">via ' + esc(api.player(a.sponsorId).name.split(' ')[0]) + '</span>' : '')).join('');
    if (wait.length) h += '<div class="lbl" style="margin-top:12px">⏳ ' + t('Waiting list') + '</div>' + wait.map((a, i) => row(a, '<span class="tiny muted">#' + (i + 1) + '</span>')).join('');
    if (maybe.length) h += '<div class="lbl" style="margin-top:12px">🤔 ' + t('Maybe') + '</div><div class="row wrap" style="gap:6px;margin-top:6px">' + maybe.map((a) => '<span class="badge-pill">' + esc(api.player(a.playerId).name) + '</span>').join('') + '</div>';
    if (out.length) h += '<div class="lbl" style="margin-top:12px">🙅 Out</div><div class="row wrap" style="gap:6px;margin-top:6px">' + out.map((a) => '<span class="badge-pill" style="opacity:.7">' + esc(api.player(a.playerId).name) + '</span>').join('') + '</div>';
    const responded = new Set(m.att.map((a) => a.playerId)); const silent = api.members(m.groupId).filter((x) => !responded.has(x.playerId) && !x.isGuest);
    if (admin) h += '<div class="btnrow" style="margin-top:14px"><button class="btn sm ghost" data-a="addPlayers" data-v="' + m.id + '">＋ Add players</button>' + (api.isPast(m) ? '<button class="btn sm ghost" data-a="rollCall" data-v="' + m.id + '">📋 Roll call</button>' : '') + (silent.length && !api.isPast(m) ? '<button class="btn sm ghost" data-a="remindSilent" data-v="' + m.id + '">🔔 Remind ' + silent.length + ' non-responders</button>' : '') + '</div>';
    return h + '</div>';
  };
  OS.on('playerMenu', (v) => {
    const [mid, pid] = v.split(':').map(Number); const m = api.match(mid); const a = api.att(m, pid); const p = api.player(pid);
    const b = (act, label, cls) => '<button class="btn block ' + (cls || 'ghost') + '" data-a="pmove" data-v="' + mid + ':' + pid + ':' + act + '">' + label + '</button>';
    OS.sheet('<div class="row" style="margin-bottom:14px">' + OS.av(p, 'lg') + '<div><h2 style="margin:0">' + esc(p.name) + '</h2><div class="muted small">' + (a.team ? 'Team ' + a.team : 'No team') + (a.isSub ? ' · SUB' : '') + '</div></div></div><div class="col">' +
      (OS.hasTeams(m.activity) ? '<div class="btnrow">' + b('A', 'Move to Team A') + b('B', 'Move to Team B') + '</div>' : '') +
      b(a.isSub ? 'main' : 'sub', a.isSub ? 'Move to main players' : 'Move to substitutes') + b('guest', a.isGuest ? 'Make paying player' : 'Make guest') +
      (a.isGuest ? '<button class="btn block ghost" data-a="sponsorPick" data-v="' + mid + ':' + pid + '">Who brought this guest?</button>' : '') +
      b('noshow', a.noShow ? 'Undo no-show' : 'Mark no-show') + b('remove', 'Remove from this match', 'danger') + '</div>');
  });
  OS.on('pmove', (v) => { const [mid, pid, act] = v.split(':'); api.adminMove(+mid, +pid, act); OS.closeSheet(); OS.refresh(); });
  OS.on('sponsorPick', (v) => { const [mid, gid] = v.split(':').map(Number); const m = api.match(mid); OS.sheet('<h2>Who brought this guest?</h2><div class="list">' + api.inList(m).filter((a) => !a.isGuest).map((a) => '<button class="li" data-a="sponsorSet" data-v="' + mid + ':' + gid + ':' + a.playerId + '">' + OS.av(api.player(a.playerId), 'sm') + '<span class="grow ttl">' + esc(api.player(a.playerId).name) + '</span></button>').join('') + '</div>'); });
  OS.on('sponsorSet', (v) => { const [mid, gid, sp] = v.split(':').map(Number); api.setSponsor(mid, gid, sp); OS.closeSheet(); OS.refresh(); });
  OS.on('addPlayers', (mid) => {
    const m = api.match(mid); const inIds = new Set(api.inList(m).map((a) => a.playerId));
    OS.sheet('<h2>＋ Add players</h2><form data-f="addPlayersSave"><input type="hidden" name="mid" value="' + mid + '"><div class="list" style="max-height:50vh;overflow:auto">' + api.members(m.groupId).filter((x) => !inIds.has(x.playerId)).map((x) => '<label class="li switch">' + OS.av(x.p, 'sm') + '<span class="grow ell">' + esc(x.p.name) + (x.isGuest ? ' ' + OS.chip('GUEST', 'info') : '') + '</span><input type="checkbox" name="p[]" value="' + x.playerId + '"></label>').join('') + '</div><button class="btn primary block" style="margin-top:12px">Add</button></form>');
  });
  OS.on('addPlayersSave', (d) => { const m = api.match(+d.mid); (d._multi['p[]'] || []).forEach((pid) => api.addToMatch(m, +pid)); api.promoteWaiting(m); OS.save(); OS.closeSheet(); OS.refresh(); });
  OS.on('rollCall', (mid) => {
    const m = api.match(mid);
    OS.sheet('<h2>📋 Roll call</h2><p class="small muted">Untick anyone who didn’t show up. They become no-shows.</p><form data-f="rollSave"><input type="hidden" name="mid" value="' + mid + '"><div class="list">' + api.inList(m).map((a) => '<label class="li switch">' + OS.av(api.player(a.playerId), 'sm') + '<span class="grow ell">' + esc(api.player(a.playerId).name) + '</span><input type="checkbox" name="here[]" value="' + a.playerId + '"' + (a.noShow ? '' : ' checked') + '></label>').join('') + '</div><button class="btn primary block" style="margin-top:12px">' + t('Save') + '</button></form>');
  });
  OS.on('rollSave', (d) => { const m = api.match(+d.mid); const here = (d._multi['here[]'] || []).map(Number); api.inList(m).forEach((a) => { a.noShow = !here.includes(a.playerId); }); OS.save(); OS.closeSheet(); OS.refresh(); });
  OS.on('remindSilent', (mid) => { const m = api.match(mid); OS.wa('⏳ ' + m.title + ' · ' + OS.fmtWhen(m.startsAt) + '\nAre you in? Tap to answer 👉 ' + OS.appUrl('#/match/' + m.id)); });

  /* ---------- teams & score ---------- */
  OS.teamsSection = (m, admin) => {
    const t2 = api.teams(m); const wp = api.winProb(m); const e = api.elo(m.groupId, m.activity);
    const col = (k, ids) => '<div class="teamcol t' + k + '"><h4><span>' + t('Team ' + k) + '</span><span class="muted">' + ids.length + '</span></h4>' + (ids.length ? ids.map((pid) => '<div class="pl">' + OS.av(api.player(pid), 'xs') + '<span class="nm small">' + esc(api.player(pid).name.split(' ')[0]) + '</span><span class="tiny muted tnum">' + e.rating(pid) + '</span></div>').join('') : '<div class="tiny muted">—</div>') + '</div>';
    let h = OS.sec('Teams & score') + '<div class="card">';
    if (wp) h += '<div class="row between small" style="margin-bottom:6px"><b style="color:var(--team-a)">A ' + Math.round(wp.a * 100) + '%</b><span class="muted">' + t('Win probability') + ' · Elo ' + wp.ra + ' vs ' + wp.rb + '</span><b style="color:var(--team-b)">' + Math.round((1 - wp.a) * 100) + '% B</b></div><div class="balance-meter" style="margin-bottom:14px"><i style="left:calc(' + (wp.a * 100).toFixed(1) + '% - 2px)"></i></div>';
    h += '<div class="teamcols">' + col('A', t2.A) + col('B', t2.B) + '</div>';
    if (t2.none.length) h += '<p class="small muted" style="margin:10px 0 0">No team yet: ' + t2.none.map((p) => esc(api.player(p).name.split(' ')[0])).join(', ') + '</p>';
    if (admin && m.scoreA == null) h += '<div class="btnrow" style="margin-top:14px"><button class="btn sm primary" data-a="balance" data-v="' + m.id + ':elo"' + (m.teamsLocked ? ' disabled' : '') + '>⚖️ ' + t('Balance by Elo') + '</button><button class="btn sm ghost" data-a="balance" data-v="' + m.id + ':kpi"' + (m.teamsLocked ? ' disabled' : '') + '>📊 KPI</button><button class="btn sm ghost" data-a="balance" data-v="' + m.id + ':random"' + (m.teamsLocked ? ' disabled' : '') + '>🎲 ' + t('Shuffle') + '</button><button class="btn sm ghost" data-a="lockTeams" data-v="' + m.id + '">' + (m.teamsLocked ? '🔓 ' + t('Unlock') : '🔒 ' + t('Lock')) + '</button></div>';
    h += '<div class="btnrow" style="margin-top:10px"><button class="btn sm wa" data-a="shareTeams" data-v="' + m.id + '">Share teams on WhatsApp</button></div>';
    h += '<div class="lbl" style="margin:16px 0 8px">📺 Matchday line-up' + (admin ? ' <span class="muted">· drag players</span>' : '') + '</div><div class="court-wrap"><canvas id="court" width="720" height="1040" data-mid="' + m.id + '"></canvas></div>';
    h += '<div class="btnrow" style="margin-top:10px">' + (admin ? '<button class="btn sm ghost" data-a="saveLineup" data-v="' + m.id + '">' + t('Save') + ' line-up</button>' : '') + '<button class="btn sm primary" data-a="shareLineup">' + OS.icon('share', 'sm') + t('Share line-up picture') + '</button></div>';
    if (admin) h += '<hr class="sep"><div class="row between"><b>' + t('Final score') + '</b><button class="btn sm ghost" data-a="go" data-v="#/live/' + m.id + '">' + OS.icon('tv', 'sm') + t('Live score') + '</button></div><form data-f="saveScore" class="row" style="margin-top:10px"><input type="hidden" name="mid" value="' + m.id + '"><input class="input tnum center" name="a" type="number" min="0" value="' + (m.scoreA != null ? m.scoreA : m.live ? m.live.a : '') + '" placeholder="A" aria-label="Team A score"><b>–</b><input class="input tnum center" name="b" type="number" min="0" value="' + (m.scoreB != null ? m.scoreB : m.live ? m.live.b : '') + '" placeholder="B" aria-label="Team B score"><button class="btn primary">' + t('Save') + '</button></form>';
    return h + '</div>';
  };
  OS.on('balance', (v) => { const [mid, mode] = v.split(':'); const wp = api.balanceTeams(+mid, mode); const m = api.match(mid); m.lineup = null; OS.save(); OS.refresh(); if (wp) OS.toast('Balanced · A ' + Math.round(wp.a * 100) + '% vs B ' + Math.round((1 - wp.a) * 100) + '%'); });
  OS.on('lockTeams', (mid) => { const m = api.match(mid); api.lockTeams(+mid, !m.teamsLocked); OS.refresh(); });
  OS.on('shareTeams', (mid) => { const m = api.match(mid); const tt = api.teams(m); OS.wa('⚽ *' + m.title + '* · ' + OS.fmtWhen(m.startsAt) + '\n\n🟢 *Team A*\n' + tt.A.map((p) => '• ' + api.player(p).name).join('\n') + '\n\n🟡 *Team B*\n' + tt.B.map((p) => '• ' + api.player(p).name).join('\n') + '\n\n— OmniSports'); });
  OS.on('saveScore', (d) => { api.setScore(+d.mid, d.a === '' ? NaN : +d.a, d.b === '' ? NaN : +d.b); OS.refresh(); OS.confetti(); OS.toast('Score saved. MOTM vote is open ⭐'); });

  /* ---------- broadcast-style line-up canvas ---------- */
  OS.drawCourt = (m) => {
    const c = OS.$('#court'); if (!c) return; const x = c.getContext('2d'); const W = c.width, H = c.height;
    const L = api.lineup(m); const admin = api.amAdmin(m.groupId); const act = m.activity.toLowerCase();
    const pad = 40, top = 120, ch = H - top - 110;
    const pos = {}; L.A.forEach((p) => { pos[p.pid] = { side: 'A', x: p.x, y: p.y }; }); L.B.forEach((p) => { pos[p.pid] = { side: 'B', x: p.x, y: p.y }; });
    const toXY = (p) => ({ X: pad + p.x * (W - 2 * pad), Y: p.side === 'A' ? top + (1 - p.y) * (ch / 2) : top + ch / 2 + p.y * (ch / 2) });
    const fromXY = (side, X, Y) => ({ x: OS.clamp((X - pad) / (W - 2 * pad), 0.05, 0.95), y: OS.clamp(side === 'A' ? 1 - (Y - top) / (ch / 2) : (Y - top - ch / 2) / (ch / 2), 0.05, 0.95) });
    const draw = () => {
      const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0A1A13'); bg.addColorStop(1, '#03080A'); x.fillStyle = bg; x.fillRect(0, 0, W, H);
      // header bar
      x.fillStyle = '#00C27A'; x.fillRect(0, 0, 10, 96); x.fillStyle = '#fff'; x.font = '600 22px "Readex Pro","Readex Pro Arabic",system-ui'; x.globalAlpha = 0.7; x.fillText('MATCHDAY LINE-UP', 30, 38); x.globalAlpha = 1; x.font = '600 40px "Readex Pro","Readex Pro Arabic",system-ui'; x.fillText(m.title.length > 26 ? m.title.slice(0, 25) + '…' : m.title, 30, 84);
      x.textAlign = 'right'; x.font = '600 22px "Readex Pro","Readex Pro Arabic",system-ui'; x.globalAlpha = 0.7; x.fillText(OS.fmtDate(m.startsAt) + ' · ' + OS.fmtTime(m.startsAt), W - 30, 38); x.globalAlpha = 1; x.textAlign = 'left';
      // court
      const cg = x.createLinearGradient(0, top, 0, top + ch);
      const isVolley = /volley/.test(act), isBasket = /basket/.test(act), isPadel = /padel|tennis|badminton|squash|pickle/.test(act);
      const base = isVolley ? ['#C46A2B', '#A85620'] : isBasket ? ['#B97A45', '#9B6232'] : isPadel ? ['#2B5DB8', '#1F4A96'] : ['#178A4E', '#0F6E3D'];
      cg.addColorStop(0, base[0]); cg.addColorStop(1, base[1]); x.fillStyle = cg; x.fillRect(pad, top, W - 2 * pad, ch);
      if (!isVolley && !isBasket && !isPadel) { x.globalAlpha = 0.08; for (let i = 0; i < 10; i++) { x.fillStyle = i % 2 ? '#000' : '#fff'; x.fillRect(pad, top + (ch / 10) * i, W - 2 * pad, ch / 10); } x.globalAlpha = 1; }
      x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 4; x.strokeRect(pad, top, W - 2 * pad, ch);
      x.beginPath(); x.moveTo(pad, top + ch / 2); x.lineTo(W - pad, top + ch / 2); x.stroke();
      if (isVolley) { x.lineWidth = 3; [1 / 3, 2 / 3].forEach((f) => { x.beginPath(); x.moveTo(pad, top + ch * f * 0.5 + ch / 6 * (f > 0.5 ? 1 : 0) + (f < 0.5 ? ch / 6 : ch / 6)); }); x.beginPath(); x.moveTo(pad, top + ch / 2 - ch / 6); x.lineTo(W - pad, top + ch / 2 - ch / 6); x.moveTo(pad, top + ch / 2 + ch / 6); x.lineTo(W - pad, top + ch / 2 + ch / 6); x.stroke(); x.fillStyle = '#fff'; x.fillRect(pad - 14, top + ch / 2 - 5, W - 2 * pad + 28, 10); }
      else if (isBasket) { x.beginPath(); x.arc(W / 2, top + ch / 2, 70, 0, Math.PI * 2); x.stroke(); [top, top + ch].forEach((yy, i) => { const d = i ? -1 : 1; x.strokeRect(W / 2 - 90, i ? yy - 200 : yy, 180, 200); x.beginPath(); x.arc(W / 2, yy + d * 200, 70, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.arc(W / 2, yy + d * 50, 280, i ? Math.PI * 1.1 : Math.PI * 0.1 - 0.2, i ? Math.PI * 1.9 + 0.2 : Math.PI * 0.9 + 0.2); x.stroke(); }); }
      else if (isPadel) { x.beginPath(); x.moveTo(W / 2, top + ch * 0.2); x.lineTo(W / 2, top + ch * 0.8); x.moveTo(pad, top + ch * 0.2); x.lineTo(W - pad, top + ch * 0.2); x.moveTo(pad, top + ch * 0.8); x.lineTo(W - pad, top + ch * 0.8); x.stroke(); x.fillStyle = '#fff'; x.fillRect(pad - 14, top + ch / 2 - 4, W - 2 * pad + 28, 8); }
      else { x.beginPath(); x.arc(W / 2, top + ch / 2, 90, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.arc(W / 2, top + ch / 2, 6, 0, Math.PI * 2); x.fillStyle = '#fff'; x.fill(); [0, 1].forEach((i) => { const yy = i ? top + ch - 150 : top; x.strokeRect(W / 2 - 170, yy, 340, 150); x.strokeRect(W / 2 - 75, i ? top + ch - 55 : top, 150, 55); }); }
      // labels kept outside the lines
      x.font = '600 26px "Readex Pro","Readex Pro Arabic",system-ui'; x.fillStyle = '#2BE29A'; x.fillText('TEAM A', pad, top - 12); x.fillStyle = '#FFC83D'; x.textAlign = 'right'; x.fillText('TEAM B', W - pad, top + ch + 34); x.textAlign = 'left';
      // players
      Object.entries(pos).forEach(([pid, p]) => {
        const { X, Y } = toXY(p); const pl = api.player(+pid); const col = p.side === 'A' ? '#00C27A' : '#FFB020';
        x.beginPath(); x.arc(X, Y + 4, 34, 0, Math.PI * 2); x.fillStyle = 'rgba(0,0,0,.35)'; x.fill();
        x.beginPath(); x.arc(X, Y, 34, 0, Math.PI * 2); x.fillStyle = col; x.fill(); x.lineWidth = 4; x.strokeStyle = '#fff'; x.stroke();
        x.fillStyle = '#fff'; x.font = '30px "Readex Pro","Readex Pro Arabic",system-ui'; x.textAlign = 'center'; x.fillText(pl.emoji || OS.initials(pl.name), X, Y + 11);
        const nm = pl.name.split(' ')[0]; x.font = '600 22px "Readex Pro","Readex Pro Arabic",system-ui'; const tw = x.measureText(nm).width + 18;
        x.fillStyle = 'rgba(0,0,0,.72)'; x.beginPath(); x.roundRect ? x.roundRect(X - tw / 2, Y + 40, tw, 30, 8) : x.rect(X - tw / 2, Y + 40, tw, 30); x.fill(); x.fillStyle = '#fff'; x.fillText(nm, X, Y + 62); x.textAlign = 'left';
      });
      // bench
      x.fillStyle = 'rgba(255,255,255,.6)'; x.font = '600 20px "Readex Pro","Readex Pro Arabic",system-ui'; x.fillText('BENCH: ' + (L.bench.length ? L.bench.map((p) => api.player(p).name.split(' ')[0]).join(' · ') : '—'), pad, H - 40);
      x.textAlign = 'right'; x.fillText('OMNISPORTS', W - pad, H - 40); x.textAlign = 'left';
    };
    draw(); c._pos = pos;
    if (!admin) return;
    let drag = null;
    const pt = (e) => { const r = c.getBoundingClientRect(); const s = (e.touches ? e.touches[0] : e); return { X: (s.clientX - r.left) * (W / r.width), Y: (s.clientY - r.top) * (H / r.height) }; };
    const down = (e) => { const { X, Y } = pt(e); drag = Object.keys(pos).find((pid) => { const q = toXY(pos[pid]); return Math.hypot(q.X - X, q.Y - Y) < 44; }); if (drag) e.preventDefault(); };
    const move = (e) => { if (!drag) return; e.preventDefault(); const { X, Y } = pt(e); const p = pos[drag]; const n = fromXY(p.side, X, Y); p.x = n.x; p.y = n.y; draw(); };
    const up = () => { drag = null; };
    c.addEventListener('pointerdown', down); c.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  };
  OS.on('saveLineup', (mid) => { const c = OS.$('#court'); api.saveLineup(+mid, c._pos); OS.toast('Line-up saved ✓'); });
  OS.on('shareLineup', () => OS.shareCanvas(OS.$('#court'), 'omnisports-lineup.png'));

  /* ---------- results for non-team families ---------- */
  OS.resultsSection = (m, admin) => {
    const ins = api.inList(m); const fam = OS.family(m.activity);
    const unit = fam === 'swim' ? 'm' : 'km';
    const rows = ins.map((a) => { const r = a.result || {}; return { a, p: api.player(a.playerId), km: +r.km || 0, min: +r.min || 0 }; }).sort((x, y) => y.km - x.km);
    const totalKm = OS.sum(rows.map((r) => r.km));
    let h = OS.sec('Results') + '<div class="card">';
    if (m.details && (m.details.distance || m.details.gain)) h += '<div class="row wrap" style="gap:6px;margin-bottom:10px"><span class="badge-pill">🎯 Target: ' + esc(m.details.distance || m.details.gain) + (m.details.distance && fam !== 'outdoor' ? ' ' + unit : '') + '</span></div>';
    h += rows.length ? rows.map((r, i) => '<div class="pl">' + (i < 3 && r.km ? '<span class="medal g' + (i + 1) + '">' + (i + 1) + '</span>' : '') + OS.av(r.p, 'sm') + '<span class="nm">' + esc(r.p.name) + '</span><span class="tnum small">' + (r.km ? '<b>' + r.km + '</b> ' + unit : '–') + (r.min ? ' · ' + r.min + ' min' + (r.km && unit === 'km' ? ' · ' + OS.pace(r.min, r.km) : '') : '') + '</span>' + (r.km && r.km >= +(m.details || {}).distance ? '✓' : '') + '</div>').join('') : '<p class="muted small">No results yet.</p>';
    if (totalKm) h += '<div class="small muted" style="margin-top:10px">Together: <b>' + totalKm.toFixed(1) + ' ' + unit + '</b></div>';
    const mine = api.att(m, me().id);
    if (mine && mine.answer === 'in') h += '<form data-f="saveResult" class="grid2" style="margin-top:14px"><input type="hidden" name="mid" value="' + m.id + '"><div class="field"><label>' + (unit === 'm' ? 'Distance m' : t('Distance km')) + '</label><input class="input" name="km" inputmode="decimal" value="' + esc((mine.result || {}).km || '') + '"></div><div class="field"><label>' + t('Time min') + '</label><input class="input" name="min" inputmode="numeric" value="' + esc((mine.result || {}).min || '') + '"></div><button class="btn primary" style="grid-column:1/-1">' + t('My result') + '</button></form>';
    return h + '</div>';
  };
  OS.pace = (min, km) => { const p = min / km; const mm = Math.floor(p), ss = Math.round((p - mm) * 60); return mm + ':' + String(ss).padStart(2, '0') + '/km'; };
  OS.on('saveResult', (d) => { api.setResult(+d.mid, me().id, { km: parseFloat(d.km) || 0, min: parseFloat(d.min) || 0 }); OS.refresh(); OS.toast('Result saved 💪'); });

  /* ---------- money ---------- */
  OS.moneySection = (m, admin, gr) => {
    const total = api.totalCost(m); const sh = api.shares(m); const ids = Object.keys(sh.raw);
    let h = '<div id="sec-money"></div>' + OS.sec('Costs') + '<div class="card">';
    h += m.costs.length ? m.costs.map((c) => '<div class="pl"><span class="grow"><b>' + esc(c.category) + '</b>' + (c.descr ? '<div class="tiny muted">' + esc(c.descr) + '</div>' : '') + '</span><b class="tnum">' + OS.money(c.amount, gr.currency) + '</b>' + (admin ? '<button class="iconbtn" style="width:34px;height:34px" data-a="delCost" data-v="' + m.id + ':' + c.id + '" aria-label="Delete cost">' + OS.icon('trash', 'sm') + '</button>' : '') + '</div>').join('') : '<p class="muted small">No costs. This one’s free 🎉</p>';
    if (total) {
      h += '<div class="row between" style="margin:12px 0 8px"><b>' + t('Total') + '</b><b class="tnum" style="font-size:1.2em" data-count="' + total + '" data-fmt="money" data-cur="' + gr.currency + '">' + OS.money(total, gr.currency) + '</b></div>';
      if (ids.length) {
        if (sh.kitty) h += '<p class="small muted" style="margin:6px 0">🫙 ' + t('Rounded up for cash') + ': +' + OS.money(sh.kitty, gr.currency) + ' ' + t('to the group kitty') + '</p>';
        h += '<div class="splitbar" aria-label="Split between ' + ids.length + ' players">' + ids.map((pid, i) => '<i style="background:hsl(' + OS.hue(pid) + ' 60% 45%);animation-delay:' + i * 40 + 'ms" title="' + esc(api.player(+pid).name) + '">' + esc((api.player(+pid).emoji || '')) + '</i>').join('') + '</div>';
        h += '<div class="tiny muted" style="margin-top:6px">Split exactly between ' + ids.length + ' payers. Shares always add up to the cent: ' + OS.money(OS.sum(Object.values(sh.raw)), gr.currency) + '.</div>';
      }
      const mine = sh.charge[me().id] || 0; const det = sh.detail[me().id] || []; const a = api.att(m, me().id);
      if (mine) {
        const st = api.payStatus(m, me().id);
        h += '<div class="card flat" style="margin-top:12px"><div class="row between"><span>' + t('My share') + '</span><b class="tnum" style="font-size:1.25em">' + OS.money(mine, gr.currency) + '</b></div>' + (det.length > 1 ? '<div class="tiny muted">' + det.map((d) => (d.pid === me().id ? 'Your share ' : 'Guest ' + esc(api.player(d.pid).name.split(' ')[0]) + ' ') + OS.money(d.amount, gr.currency)).join(' · ') + '</div>' : '') +
          '<div style="margin-top:10px">' + (st === 'paid' ? OS.chip(t('PAID') + ' ✓', 'ok') : st === 'reported' ? OS.chip('Waiting for confirmation', 'warn') : '<div class="btnrow"><button class="btn primary" data-a="iPaid" data-v="' + m.id + '">' + t("I've paid — mark as paid") + '</button>' + (api.balance(gr.id, me().id) >= mine ? '<button class="btn ok" data-a="payWallet" data-v="' + m.id + '">👛 Wallet</button>' : '') + '</div>') + '</div></div>';
      } else if (a && a.isGuest) h += '<p class="small muted">' + (m.guestSplit ? 'Your sponsor covers your share.' : 'You are a guest in this match. Guests don’t pay.') + '</p>';
      if (admin) {
        h += '<div class="lbl" style="margin:14px 0 4px">Payments</div>' + Object.keys(sh.charge).map((k) => { const pid = +k; const st = api.payStatus(m, pid); const p = api.player(pid); return '<div class="pl">' + OS.av(p, 'xs') + '<span class="nm small">' + esc(p.name) + '</span><span class="tnum small">' + OS.money(sh.charge[pid], gr.currency) + '</span>' + OS.payChip(st) + (st !== 'paid' ? '<button class="btn sm ok" data-a="confirmPay" data-v="' + m.id + ':' + pid + '">' + t('Confirm payment').split(' ')[0] + '</button>' : '<button class="btn sm ghost" data-a="resetPay" data-v="' + m.id + ':' + pid + '" aria-label="Reset">↺</button>') + '</div>'; }).join('');
        h += '<label class="switch" style="margin-top:8px"><span class="small">' + (m.guestSplit ? 'Guests count in the split' : 'Group covers guests (nobody pays for them)') + '</span><input type="checkbox" data-a="guestSplit" data-v="' + m.id + '"' + (m.guestSplit ? ' checked' : '') + '></label>';
      }
    }
    if (admin) h += '<button class="btn sm ghost" style="margin-top:10px" data-a="addCost" data-v="' + m.id + '">＋ Add cost</button>';
    return h + '</div>';
  };
  OS.on('guestSplit', (mid, el) => { setTimeout(() => { api.matchOptions(+mid, { guestSplit: el.checked }); OS.refresh(); }, 0); });
  OS.on('addCost', (mid) => OS.sheet('<h2>＋ Add cost</h2><form data-f="saveCost"><input type="hidden" name="mid" value="' + mid + '"><div class="field"><label>Category</label><select class="input" name="cat"><option>Court / field hire</option><option>Balls</option><option>Water</option><option>Referee</option><option>Transport</option><option>Other</option></select></div><div class="field"><label>Description</label><input class="input" name="descr"></div><div class="field"><label>Amount (' + g().currency + ')</label><input class="input" name="amount" inputmode="decimal" required autofocus></div><button class="btn primary block">' + t('Save') + '</button></form>'));
  OS.on('saveCost', (d) => { api.addCost(+d.mid, d.cat, d.descr, OS.toCents(d.amount)); OS.closeSheet(); OS.refresh(); });
  OS.on('delCost', (v) => { const [mid, cid] = v.split(':'); api.deleteCost(+mid, cid); OS.refresh(); });
  OS.on('confirmPay', async (v) => {
    const [mid, pid] = v.split(':').map(Number); const m = api.match(mid); const due = api.shares(m).charge[pid]; const gr = api.group(m.groupId);
    const amt = await OS.prompt(t('Confirm payment') + ' · ' + api.player(pid).name, 'Amount received (' + gr.currency + ')', (due / 100).toFixed(2), 'number'); if (amt == null) return;
    api.confirmPayment(mid, pid, OS.toCents(amt)); OS.refresh();
    const p = api.player(pid);
    if (p.phone) OS.sheet('<h2>✅ Confirmed</h2><p class="muted">Send ' + esc(p.name.split(' ')[0]) + ' a confirmation?</p><button class="btn wa block" data-a="waConfirm" data-v="' + mid + ':' + pid + ':' + OS.toCents(amt) + '">WhatsApp confirmation</button><button class="btn ghost block" style="margin-top:8px" data-a="close">No thanks</button>');
  });
  OS.on('waConfirm', (v) => { const [mid, pid, amt] = v.split(':').map(Number); const m = api.match(mid); OS.closeSheet(); OS.wa('✅ Got your ' + OS.money(amt, api.group(m.groupId).currency) + ' for ' + m.title + ' (' + OS.fmtDate(m.startsAt) + '). Thanks! 🙌', api.player(pid).phone); });
  OS.on('resetPay', (v) => { const [mid, pid] = v.split(':').map(Number); api.resetPayment(mid, pid); OS.refresh(); });

  /* ---------- MOTM, predictions, cards ---------- */
  OS.motmSection = (m) => {
    const s = api.motm(m); const max = Math.max(1, ...Object.values(s.tally));
    let h = OS.sec('Man of the Match') + '<div class="card">';
    h += '<div class="small muted" style="margin-bottom:8px">' + (s.open ? '🟢 Vote open · closes ' + OS.fmtWhen(s.closesAt) : s.closed ? 'Vote closed' : 'Opens after the final score') + ' · ' + s.votes + ' votes</div>';
    const shown = s.open && !s.myVote ? [] : Object.entries(s.tally).sort((a, b) => b[1] - a[1]).slice(0, 5);
    h += shown.map(([pid, n]) => '<div class="poll-opt" style="cursor:default"><span class="fill" style="width:' + (n / max) * 100 + '%"></span>' + OS.av(api.player(+pid), 'xs') + '<span class="grow">' + esc(api.player(+pid).name) + (s.winners.includes(+pid) ? ' ⭐' : '') + '</span><b>' + n + '</b></div>').join('');
    if (s.open) h += '<button class="btn accent block" data-a="motmSheet" data-v="' + m.id + '">⭐ ' + (s.myVote ? 'Change my vote' : t('Vote')) + '</button>';
    return h + '</div>';
  };
  OS.predictSection = (m) => {
    const ps = api.predictions(m.id); const mine = ps.find((p) => p.playerId === me().id); const done = m.scoreA != null; const open = Date.now() < m.startsAt;
    let h = OS.sec('Predictions') + '<div class="card">';
    if (open) h += '<form data-f="predict" class="row"><input type="hidden" name="mid" value="' + m.id + '"><span class="small muted grow">' + t('Exact score 3 pts · right result 1 pt') + '</span><input class="input tnum center" style="width:64px" name="a" type="number" min="0" value="' + (mine ? mine.a : '') + '" aria-label="Team A"><b>–</b><input class="input tnum center" style="width:64px" name="b" type="number" min="0" value="' + (mine ? mine.b : '') + '" aria-label="Team B"><button class="btn primary">🔮</button></form>';
    if (open && ps.length) h += '<p class="small muted" style="margin:8px 0 0">🔒 ' + ps.length + ' ' + t('predictions in. Revealed at kick-off.') + '</p>';
    else h += ps.length ? '<div class="row wrap" style="gap:6px;margin-top:10px">' + ps.map((p) => '<span class="badge-pill">' + OS.av(api.player(p.playerId), 'xs') + esc(api.player(p.playerId).name.split(' ')[0]) + ' <b class="tnum">' + p.a + '–' + p.b + '</b>' + (done ? ' ' + ['', '👍', '', '🎯'][OS.predPoints(p, m)] : '') + '</span>').join('') + '</div>' : '<p class="small muted" style="margin:8px 0 0">No predictions yet.</p>';
    return h + '</div>';
  };
  OS.on('predict', (d) => { if (d.a === '' || d.b === '') throw new Error('Enter both scores.'); api.predict(+d.mid, d.a, d.b); OS.refresh(); OS.toast('Prediction locked in 🔮'); });
  OS.cardsSection = (m) => '<details class="card" style="margin-top:12px"><summary style="cursor:pointer;font-weight:600;min-height:28px">🟨 Fair play & cards (admin)</summary><p class="small muted">2 yellows ban the player from the next match. A red is a direct one-match ban.</p><div class="list">' + api.inList(m).map((a) => { const p = api.player(a.playerId); const mem = api.member(m.groupId, p.id) || {}; return '<div class="li">' + OS.av(p, 'xs') + '<span class="grow ell small">' + esc(p.name) + (mem.yellow ? ' · 🟨×' + mem.yellow : '') + (mem.banPending ? ' · 🚫' : '') + '</span><button class="btn sm ghost" data-a="card" data-v="' + m.id + ':' + p.id + ':fair" aria-label="Fair player">🏅</button><button class="btn sm ghost" data-a="card" data-v="' + m.id + ':' + p.id + ':yellow" aria-label="Yellow">🟨</button><button class="btn sm ghost" data-a="card" data-v="' + m.id + ':' + p.id + ':red" aria-label="Red">🟥</button>' + (mem.yellow || mem.banPending ? '<button class="btn sm ghost" data-a="clearCards" data-v="' + p.id + '" aria-label="Clear">↺</button>' : '') + '</div>'; }).join('') + '</div></details>';
  OS.on('card', async (v) => { const [mid, pid, kind] = v.split(':'); const note = await OS.prompt({ fair: '🏅 Fair player award', yellow: '🟨 Yellow card', red: '🟥 Red card' }[kind], 'Note (optional)', ''); if (note === null) return; const m = api.match(mid); api.addCard(m.groupId, +pid, +mid, kind, note); OS.refresh(); });
  OS.on('clearCards', (pid) => { api.clearCards(g().id, +pid); OS.refresh(); OS.toast('Cards cleared / ban lifted'); });

  /* ---------- extras: bring, carpool, calendar, chat, workouts ---------- */
  OS.extrasSection = (m) => {
    const me_ = me();
    let h = OS.sec('Who brings what') + '<div class="card">' + (m.bring.length ? m.bring.map((b) => '<div class="pl"><span class="grow"><b>' + esc(b.item) + '</b>' + (b.playerId ? '<div class="tiny muted">' + esc(api.player(b.playerId).name) + '</div>' : '') + '</span>' + (b.playerId && b.playerId !== me_.id ? OS.chip('✓ Covered', 'ok') : '<button class="btn sm ' + (b.playerId === me_.id ? 'ok' : 'ghost') + '" data-a="bringClaim" data-v="' + m.id + ':' + b.id + '">' + (b.playerId === me_.id ? '✓ You' : t('I bring it')) + '</button>') + '</div>').join('') : '<p class="small muted">Nothing listed.</p>') + '<form data-f="bringAdd" class="row" style="margin-top:10px"><input type="hidden" name="mid" value="' + m.id + '"><input class="input" name="item" placeholder="Ball, net, water, first-aid…"><button class="btn ghost">＋</button></form></div>';
    h += OS.sec('Carpool') + '<div class="card">' + (m.carpool.length ? m.carpool.map((c) => '<div class="pl">' + OS.icon('car') + '<span class="grow"><b>' + esc(api.player(c.driverId).name) + '</b><div class="tiny muted">from ' + esc(c.from) + ' · ' + (c.seats - c.riders.length) + ' seat(s) left' + (c.riders.length ? ' · ' + c.riders.map((r) => api.player(r).name.split(' ')[0]).join(', ') : '') + '</div></span>' + (c.driverId !== me_.id ? '<button class="btn sm ' + (c.riders.includes(me_.id) ? 'ok' : 'ghost') + '" data-a="carJoin" data-v="' + m.id + ':' + c.driverId + '">' + (c.riders.includes(me_.id) ? t('Leave') : t('Join')) + '</button>' : '') + '</div>').join('') : '<p class="small muted">No cars offered yet.</p>') + '<button class="btn sm ghost" style="margin-top:8px" data-a="carOffer" data-v="' + m.id + '">🚗 ' + t('I have seats') + '</button></div>';
    h += '<div class="grid2" style="margin-top:14px"><button class="btn ghost" data-a="go" data-v="#/chat/' + m.id + '">💬 ' + t('Match chat') + '</button><button class="btn ghost" data-a="ics" data-v="' + m.id + '">📅 ' + t('Add to calendar') + '</button><button class="btn ghost" data-a="go" data-v="#/workouts/' + OS.family(m.activity) + '">💪 Warm-up</button><button class="btn wa" data-a="shareMatch" data-v="' + m.id + '">' + t('Share on WhatsApp') + '</button></div>';
    const a = api.att(m, me_.id);
    if (a && a.answer === 'in') h += '<label class="switch card" style="margin-top:12px"><span>🔥 Warm-up done ✓ <span class="small muted">(counts in your KPIs)</span></span><input type="checkbox" data-a="warm" data-v="' + m.id + '"' + (a.warm ? ' checked' : '') + '></label>';
    return h;
  };
  OS.on('warm', (mid, el) => setTimeout(() => { api.warmDone(+mid, el.checked); OS.synced(); }, 0));
  OS.on('bringAdd', (d) => { api.bringAdd(+d.mid, d.item.trim()); OS.refresh(); });
  OS.on('bringClaim', (v) => { const [mid, id] = v.split(':'); api.bringClaim(+mid, id); OS.refresh(); });
  OS.on('carJoin', (v) => { const [mid, d] = v.split(':').map(Number); api.carJoin(mid, d); OS.refresh(); });
  OS.on('carOffer', (mid) => OS.sheet('<h2>🚗 ' + t('I have seats') + '</h2><form data-f="carSave"><input type="hidden" name="mid" value="' + mid + '"><div class="field"><label>From</label><input class="input" name="from" required autofocus></div><div class="field"><label>Seats</label><input class="input" type="number" name="seats" min="0" max="8" value="3"></div><button class="btn primary block">' + t('Save') + '</button></form>'));
  OS.on('carSave', (d) => { api.carOffer(+d.mid, d.from, +d.seats); OS.closeSheet(); OS.refresh(); });
  OS.on('ics', (mid) => { const m = api.match(mid); OS.download('omnisports-' + m.id + '.ics', 'text/calendar', OS.ics(m)); });

  /* ---------- weather + prayer (Open-Meteo, Aladhan: free, no key) ---------- */
  OS.loadWeather = async (m) => {
    const box = OS.$('#weather'); if (!box || !m.lat || api.isPast(m) || m.startsAt - Date.now() > 15 * OS.DAY) return;
    const key = 'omnisports.wx.' + m.id + '.' + new Date(m.startsAt).toISOString().slice(0, 13);
    let wx = OS.lsGet(key, null);
    try {
      if (!wx) {
        const day = new Date(m.startsAt).toISOString().slice(0, 10);
        const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=' + m.lat + '&longitude=' + m.lng + '&hourly=temperature_2m,apparent_temperature,precipitation_probability,wind_speed_10m,weather_code&timezone=auto&start_date=' + day + '&end_date=' + day);
        const j = await r.json(); const hr = new Date(m.startsAt).getHours();
        wx = { t: j.hourly.temperature_2m[hr], f: j.hourly.apparent_temperature[hr], p: j.hourly.precipitation_probability[hr], w: j.hourly.wind_speed_10m[hr], c: j.hourly.weather_code[hr] };
        try { const d = new Date(m.startsAt); const pr = await (await fetch('https://api.aladhan.com/v1/timings/' + d.getDate() + '-' + (d.getMonth() + 1) + '-' + d.getFullYear() + '?latitude=' + m.lat + '&longitude=' + m.lng)).json(); wx.prayer = { Maghrib: pr.data.timings.Maghrib, Isha: pr.data.timings.Isha }; } catch (e) {}
        OS.lsSet(key, wx);
      }
    } catch (e) { return; }
    if (!document.body.contains(box)) return;
    const ic = wx.c >= 95 ? '⛈️' : wx.c >= 61 ? '🌧️' : wx.c >= 45 ? '🌫️' : wx.c >= 2 ? '⛅' : new Date(m.startsAt).getHours() >= 19 || new Date(m.startsAt).getHours() < 6 ? '🌙' : '☀️';
    const st = OS.fmtTime(m.startsAt); const clash = wx.prayer && Object.entries(wx.prayer).find(([, tm]) => { const [h, mi] = tm.split(':').map(Number); const pm = h * 60 + mi; const d = new Date(m.startsAt); const s = d.getHours() * 60 + d.getMinutes(); return pm >= s - 10 && pm <= s + 90; });
    box.innerHTML = '<div class="card" style="margin-top:12px"><div class="weather"><span style="font-size:40px">' + ic + '</span><div class="t tnum">' + Math.round(wx.t) + '°</div><div class="grow small muted">Feels ' + Math.round(wx.f) + '° · 💧 ' + wx.p + '% · 💨 ' + Math.round(wx.w) + ' km/h<br>at ' + st + '</div></div>' + (wx.f >= 38 ? '<div class="chip bad" style="margin-top:8px">🔥 Heat warning: hydrate, shade, short shifts</div>' : '') + (clash ? '<div class="chip warn" style="margin-top:8px">🕌 ' + clash[0] + ' at ' + clash[1] + ' falls during the match</div>' : '') + '</div>';
  };

  /* ======================= live score ======================= */
  OS.route('/live/:id', (id) => {
    const m = api.match(id); const admin = api.amAdmin(m.groupId);
    const L = m.live || { a: m.scoreA || 0, b: m.scoreB || 0, log: [] };
    const series = [0].concat(L.log.map((x) => x.a - x.b));
    return { html: '<div class="row between"><button class="btn sm ghost" data-a="back">' + OS.icon('back', 'sm flip') + t('Back') + '</button>' + OS.chip('LIVE', 'live') + '</div>' +
      '<div class="hero" style="margin-top:12px;padding:26px 16px"><div class="center kicker">' + esc(m.title) + '</div><div class="livebig" style="margin-top:14px"><div><div class="kicker">TEAM A</div><div class="sc" id="la">' + L.a + '</div>' + (admin ? '<div class="pm"><button class="btn glass" data-a="live" data-v="' + m.id + ':a:-1" aria-label="A minus">−</button><button class="btn white" data-a="live" data-v="' + m.id + ':a:1" aria-label="A plus">+</button></div>' : '') + '</div><div class="kicker">vs</div><div><div class="kicker">TEAM B</div><div class="sc" id="lb">' + L.b + '</div>' + (admin ? '<div class="pm"><button class="btn glass" data-a="live" data-v="' + m.id + ':b:-1" aria-label="B minus">−</button><button class="btn white" data-a="live" data-v="' + m.id + ':b:1" aria-label="B plus">+</button></div>' : '') + '</div></div></div>' +
      '<div class="card" style="margin-top:12px"><div class="row between"><b>' + t('Momentum') + '</b><span class="tiny muted">lead over time · A above, B below</span></div>' + OS.momentum(series) + '</div>' +
      (admin ? '<div class="btnrow" style="margin-top:12px"><button class="btn primary" data-a="liveFinish" data-v="' + m.id + '">🏁 ' + t('Finish & save') + '</button><button class="btn ghost" data-a="liveShare" data-v="' + m.id + '">' + OS.icon('share', 'sm') + 'Share live</button></div>' : '') };
  });
  OS.momentum = (s) => {
    const w = 320, h = 110, n = Math.max(2, s.length); const mx = Math.max(1, ...s.map(Math.abs));
    const pts = s.map((v, i) => [(i / (n - 1)) * w, h / 2 - (v / mx) * (h / 2 - 8)]);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:120px;margin-top:6px"><rect x="0" y="0" width="' + w + '" height="' + h / 2 + '" fill="#00C27A" opacity=".08"/><rect x="0" y="' + h / 2 + '" width="' + w + '" height="' + h / 2 + '" fill="#FFB020" opacity=".08"/><line x1="0" x2="' + w + '" y1="' + h / 2 + '" y2="' + h / 2 + '" stroke="currentColor" opacity=".2"/><path d="' + d + '" fill="none" stroke="var(--primary)" stroke-width="3" stroke-linejoin="round"/>' + pts.map((p) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.5" fill="var(--primary)"/>').join('') + '</svg>';
  };
  OS.on('live', (v) => { const [mid, side, d] = v.split(':'); const m = api.match(mid); const L = m.live || { a: 0, b: 0 }; const a = Math.max(0, L.a + (side === 'a' ? +d : 0)), b = Math.max(0, L.b + (side === 'b' ? +d : 0)); api.liveSet(+mid, a, b, true); OS.haptic(+d > 0 ? 30 : 10); OS.render(false); });
  OS.on('liveFinish', (mid) => { const m = api.match(mid); api.liveSet(+mid, m.live.a, m.live.b, false); api.setScore(+mid, m.live.a, m.live.b); OS.go('#/match/' + mid); OS.confetti(); });
  OS.on('liveShare', (mid) => { const m = api.match(mid); OS.wa('🔴 LIVE · ' + m.title + '\nTeam A ' + m.live.a + ' – ' + m.live.b + ' Team B\n' + OS.appUrl('#/live/' + m.id)); });

  /* ======================= points table ======================= */
  let period = 'season', sortKey = 'rank';
  OS.route('/table', () => {
    const gr = g(); const rows = api.table(gr.id, period).slice(); const e = api.elo(gr.id, gr.activity);
    if (sortKey !== 'rank') rows.sort((a, b) => (b[sortKey] || 0) - (a[sortKey] || 0));
    const cols = [['P', 'P'], ['W', 'W'], ['D', 'D'], ['L', 'L'], ['winPct', 'Win%'], ['motm', '⭐'], ['fair', '🏅'], ['y', '🟨'], ['r', '🟥'], ['ns', '🚫']];
    return '<div class="row between"><button class="btn sm ghost" data-a="back">' + OS.icon('back', 'sm flip') + t('Back') + '</button><div class="row" style="gap:6px"><button class="btn sm ghost" data-a="go" data-v="#/awards">🏅 ' + t('Awards') + '</button><button class="btn sm ghost" data-a="go" data-v="#/points">📈 ' + t('History') + '</button><button class="btn sm ghost" data-a="exportCsv">⬇ CSV</button></div></div><h1 style="margin:12px 0">🏆 ' + t('Points table') + '</h1>' +
      '<div class="chips" style="margin-bottom:12px">' + [['season', api.seasonLabel('season')], ['year', t('Year')], ['all', t('All-time')], ['last', t('Last season')]].map(([k, l]) => '<button class="fchip' + (period === k ? ' on' : '') + '" data-a="period" data-v="' + k + '">' + esc(l) + '</button>').join('') + '</div>' +
      '<div class="tablewrap"><table class="pts"><thead><tr><th data-a="sortBy" data-v="rank">#</th><th class="name">Player</th>' + cols.map(([k, l]) => '<th data-a="sortBy" data-v="' + k + '">' + l + '</th>').join('') + (gr.targets.elo ? '<th>Elo</th>' : '') + '<th>Form</th><th data-a="sortBy" data-v="pts">Pts</th></tr></thead><tbody>' +
      rows.map((r) => '<tr class="' + (r.pid === me().id ? 'me' : '') + '" data-a="go" data-v="#/player/' + r.pid + '" style="cursor:pointer"><td>' + (r.rank <= 3 && r.P ? '<span class="medal g' + r.rank + '">' + r.rank + '</span>' : r.rank) + '</td><td class="name"><div class="row" style="gap:8px">' + OS.av(r.p, 'xs') + '<span class="ell" style="max-width:96px">' + esc(r.p.name) + '</span></div><div class="tiny muted">' + r.seniority + '</div></td>' + cols.map(([k]) => '<td>' + (k === 'winPct' ? r[k] + '%' : r[k]) + '</td>').join('') + (gr.targets.elo ? '<td>' + e.rating(r.pid) + '</td>' : '') + '<td><span class="form">' + r.form.map((f) => '<i class="' + f + '"></i>').join('') + '</span></td><td class="pts">' + r.pts + '</td></tr>').join('') + '</tbody></table></div>' +
      '<p class="tiny muted" style="margin-top:10px">Played +' + gr.targets.pts.played + ' · Won +' + gr.targets.pts.won + ' · Draw +' + (gr.targets.pts.drawn || 0) + ' · MOTM +' + gr.targets.pts.motm + ' · 🟨 ' + gr.targets.pts.yellow + ' · 🟥 ' + gr.targets.pts.red + ' · No-show ' + gr.targets.pts.noshow + '. Tiebreak: Pts → Wins → MOTM → fewer cards → played.</p>' +
      OS.sec('Predictions') + OS.predTable(gr);
  });
  OS.predTable = (gr) => { const pt = api.predictionTable(gr.id); return pt.length ? '<div class="list">' + pt.map((r, i) => '<div class="li"><b style="width:22px">' + (i + 1) + '</b>' + OS.av(api.player(r.pid), 'sm') + '<span class="grow ttl">' + esc(api.player(r.pid).name) + '</span><span class="small muted">' + r.n + ' guesses</span><b>' + r.pts + ' pts</b></div>').join('') + '</div>' : '<p class="muted small">No predictions scored yet.</p>'; };
  OS.on('period', (v) => { period = v; OS.render(false); });
  OS.on('sortBy', (v) => { sortKey = v === 'pts' ? 'rank' : v; OS.render(false); });
  OS.on('exportCsv', () => { const gr = g(); const rows = api.table(gr.id, period); const csv = ['Rank,Player,P,W,D,L,Win%,MOTM,Fair,Yellow,Red,NoShow,Pts'].concat(rows.map((r) => [r.rank, r.p.name, r.P, r.W, r.D, r.L, r.winPct, r.motm, r.fair, r.y, r.r, r.ns, r.pts].map(OS.csvCell).join(','))).join('\r\n'); OS.download(gr.name.replace(/\W+/g, '-') + '-table.csv', 'text/csv', csv); });
})(window.OS);
