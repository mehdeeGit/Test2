/* OmniSports tournament engine (spec §18): Round robin, Groups + knockout, Single elimination, Swiss,
   Americano (padel), Mexicano (padel) and King of the Court. Public read-only link: t.html (snapshot in the link). */
(function () {
  'use strict';
  const api = OS.api, t = OS.t, esc = OS.esc;
  const D = () => OS.db;

  // Replace a route registered earlier (routes are matched in order).
  OS.reroute = (pattern, fn) => {
    const src = new RegExp('^' + pattern.replace(/:(\w+)/g, '([^/]+)') + '$').source;
    for (let i = OS.routes.length - 1; i >= 0; i--) if (OS.routes[i].re.source === src) OS.routes.splice(i, 1);
    OS.route(pattern, fn);
  };

  OS.TOUR_FORMATS = {
    roundrobin: { name: 'Round robin', kind: 'team', min: 3, hint: 'Everyone plays everyone. 3 points a win, 1 a draw.' },
    groupsko: { name: 'Groups + knockout', kind: 'team', min: 6, hint: 'Groups play round robin, then the top 2 of each group go to the knockout.' },
    knockout: { name: 'Single elimination', kind: 'team', min: 3, hint: 'Lose once and you are out. Byes are added automatically.' },
    swiss: { name: 'Swiss', kind: 'team', min: 4, hint: 'Each round pairs teams with the same score, with no rematches.' },
    americano: { name: 'Americano (padel)', kind: 'player', min: 4, hint: 'Players, not teams: everyone partners everyone. Points scored count.' },
    mexicano: { name: 'Mexicano (padel)', kind: 'player', min: 4, hint: 'Players: after each round, 1st & 4th play 2nd & 3rd on each court.' },
    king: { name: 'King of the Court', kind: 'team', min: 4, hint: 'Winners move up a court, losers move down. Court 1 is the King court.' },
  };
  const F = (x) => OS.TOUR_FORMATS[x.format] || OS.TOUR_FORMATS.roundrobin;
  const progressive = (x) => ['swiss', 'americano', 'mexicano', 'king'].includes(x.format);
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const scored = (g) => g.sa != null && g.sb != null;
  const isPair = (v) => Array.isArray(v);

  /* ---------- standings ---------- */
  const teamRows = (x, idx) => idx.map((i) => ({ i, n: x.teams[i].n, c: x.teams[i].c, P: 0, W: 0, D: 0, L: 0, GF: 0, GA: 0, Pts: 0 }));
  const sortRows = (rows) => rows.sort((a, b) => b.Pts - a.Pts || b.W - a.W || (b.GF - b.GA) - (a.GF - a.GA) || b.GF - a.GF || a.n.localeCompare(b.n));
  function tableFor(x, games, idx) {
    const rows = teamRows(x, idx), by = Object.fromEntries(rows.map((r) => [r.i, r]));
    games.forEach((g) => {
      if (g.bye && g.a != null && by[g.a]) { by[g.a].P++; by[g.a].W++; by[g.a].Pts += 3; return; }
      if (!scored(g) || g.a == null || g.b == null || !by[g.a] || !by[g.b]) return;
      const A = by[g.a], B = by[g.b]; A.P++; B.P++; A.GF += g.sa; A.GA += g.sb; B.GF += g.sb; B.GA += g.sa;
      if (g.sa > g.sb) { A.W++; B.L++; A.Pts += 3; } else if (g.sa < g.sb) { B.W++; A.L++; B.Pts += 3; } else { A.D++; B.D++; A.Pts++; B.Pts++; }
    });
    return sortRows(rows);
  }
  OS.tourGroups = (x) => [...new Set(x.games.filter((g) => g.grp).map((g) => g.grp))].sort();
  OS.groupTable = (x, grp) => tableFor(x, x.games.filter((g) => g.grp === grp), x.teams.map((_, i) => i).filter((i) => x.grpOf && x.grpOf[i] === grp));
  const baseStandings = api.standings;
  api.standings = (x) => {
    if (!x.format || x.format === 'roundrobin' || x.format === 'knockout') return baseStandings(x);
    const all = x.teams.map((_, i) => i);
    if (x.format === 'swiss') return tableFor(x, x.games, all);
    if (x.format === 'groupsko') {
      // final ranking: knockout results first, then group points
      const rows = tableFor(x, x.games, all); const ko = x.ko || [];
      const fin = ko.find((g) => g.round === Math.max(...ko.map((k) => k.round)));
      if (fin && scored(fin) && fin.sa !== fin.sb) {
        const w = fin.sa > fin.sb ? fin.a : fin.b, l = fin.sa > fin.sb ? fin.b : fin.a;
        rows.sort((a, b) => (b.i === w) - (a.i === w) || (b.i === l) - (a.i === l));
      }
      return rows;
    }
    if (x.format === 'king') {
      const rows = teamRows(x, all), by = Object.fromEntries(rows.map((r) => [r.i, r])), courts = x.courts || 1;
      x.games.filter(scored).forEach((g) => {
        const A = by[g.a], B = by[g.b]; A.P++; B.P++; A.GF += g.sa; A.GA += g.sb; B.GF += g.sb; B.GA += g.sa;
        const bonus = courts - g.court + 1; // a win on court 1 is worth the most
        if (g.sa > g.sb) { A.W++; B.L++; A.Pts += 2 + bonus; } else if (g.sa < g.sb) { B.W++; A.L++; B.Pts += 2 + bonus; } else { A.D++; B.D++; A.Pts++; B.Pts++; }
      });
      return sortRows(rows);
    }
    // americano / mexicano: individual points scored
    const rows = teamRows(x, all), by = Object.fromEntries(rows.map((r) => [r.i, r]));
    x.games.filter(scored).forEach((g) => {
      g.a.forEach((i) => { const r = by[i]; r.P++; r.GF += g.sa; r.GA += g.sb; r.Pts += g.sa; if (g.sa > g.sb) r.W++; else if (g.sa < g.sb) r.L++; else r.D++; });
      g.b.forEach((i) => { const r = by[i]; r.P++; r.GF += g.sb; r.GA += g.sa; r.Pts += g.sb; if (g.sb > g.sa) r.W++; else if (g.sb < g.sa) r.L++; else r.D++; });
    });
    return sortRows(rows);
  };

  /* ---------- round generators ---------- */
  const lastRound = (x) => Math.max(0, ...x.games.map((g) => g.round));
  const nextId = (x) => 1 + Math.max(-1, ...x.games.map((g) => g.id), ...(x.ko || []).map((g) => g.id));
  function swissRound(x) {
    const r = lastRound(x) + 1, st = api.standings(x), played = new Set(x.games.filter((g) => g.b != null).map((g) => [g.a, g.b].sort().join('-')));
    let pool = r === 1 ? shuffle(x.teams.map((_, i) => i)) : st.map((s) => s.i); let id = nextId(x); const games = [];
    if (pool.length % 2) { // bye to the lowest-ranked team that has not had one
      const had = new Set(x.games.filter((g) => g.bye).map((g) => g.a)); const k = [...pool].reverse().find((i) => !had.has(i)) ?? pool[pool.length - 1];
      pool = pool.filter((i) => i !== k); games.push({ id: id++, round: r, a: k, b: null, bye: true, sa: null, sb: null });
    }
    while (pool.length) { const a = pool.shift(); let j = pool.findIndex((b) => !played.has([a, b].sort().join('-'))); if (j < 0) j = 0; const b = pool.splice(j, 1)[0]; games.push({ id: id++, round: r, a, b, sa: null, sb: null }); }
    x.games.push(...games.sort((p, q) => !!p.bye - !!q.bye));
  }
  function padelRound(x) {
    const r = lastRound(x) + 1, n = x.teams.length, courts = Math.min(x.courts || 99, Math.floor(n / 4)), playing = courts * 4;
    const st = api.standings(x), rest = {}; x.teams.forEach((_, i) => { rest[i] = 0; }); (x.rest || []).forEach((rr) => rr.forEach((i) => rest[i]++));
    const order = shuffle(x.teams.map((_, i) => i)).sort((a, b) => rest[a] - rest[b]);
    const on = order.slice(0, playing), off = order.slice(playing); let id = nextId(x); let games = [];
    if (x.format === 'mexicano' && r > 1) {
      const rank = st.map((s) => s.i).filter((i) => on.includes(i));
      for (let c = 0; c < courts; c++) { const q = rank.slice(c * 4, c * 4 + 4); games.push({ id: id++, round: r, court: c + 1, a: [q[0], q[3]], b: [q[1], q[2]], sa: null, sb: null }); }
    } else {
      const key = (p, q) => (p < q ? p + '-' + q : q + '-' + p), partner = {}, opp = {};
      x.games.forEach((g) => { [g.a, g.b].forEach((s) => { partner[key(s[0], s[1])] = (partner[key(s[0], s[1])] || 0) + 1; }); g.a.forEach((i) => g.b.forEach((j) => { opp[key(i, j)] = (opp[key(i, j)] || 0) + 1; })); });
      let best = null, bestCost = Infinity;
      for (let k = 0; k < 400 && bestCost > 0; k++) {
        const s = shuffle(on), gs = []; let cost = 0;
        for (let c = 0; c < courts; c++) { const q = s.slice(c * 4, c * 4 + 4), a = [q[0], q[1]], b = [q[2], q[3]]; cost += 10 * ((partner[key(a[0], a[1])] || 0) + (partner[key(b[0], b[1])] || 0)); a.forEach((i) => b.forEach((j) => { cost += opp[key(i, j)] || 0; })); gs.push({ court: c + 1, a, b }); }
        if (cost < bestCost) { best = gs; bestCost = cost; }
      }
      games = best.map((g) => ({ id: id++, round: r, court: g.court, a: g.a, b: g.b, sa: null, sb: null }));
    }
    x.rest = (x.rest || []).concat([off]); x.games.push(...games);
  }
  function kingRound(x) {
    const r = lastRound(x) + 1, n = x.teams.length; x.courts = x.courts || Math.floor(n / 2); let id = nextId(x);
    let ladder;
    if (r === 1) ladder = shuffle(x.teams.map((_, i) => i));
    else { // build the new court order from last round's results
      const prev = x.games.filter((g) => g.round === r - 1).sort((a, b) => a.court - b.court), resting = (x.rest || [])[r - 2] || [];
      const slots = prev.map(() => []);
      prev.forEach((g, c) => { const w = g.sa >= g.sb ? g.a : g.b, l = g.sa >= g.sb ? g.b : g.a; slots[Math.max(0, c - 1)].push(w); slots[Math.min(prev.length - 1, c + 1)].push(l); });
      ladder = slots.flat(); resting.forEach((i) => ladder.push(i));
      if (resting.length) { const out = ladder.splice(ladder.length - 1 - resting.length, 1); ladder.push(...out); } // the bottom loser rests next
    }
    const play = ladder.slice(0, x.courts * 2), off = ladder.slice(x.courts * 2);
    for (let c = 0; c < x.courts; c++) x.games.push({ id: id++, round: r, court: c + 1, a: play[c * 2], b: play[c * 2 + 1], sa: null, sb: null });
    x.rest = (x.rest || []).concat([off]);
  }
  function groupsKO(x) {
    const n = x.teams.length, ng = n >= 12 ? 4 : 2, letters = 'ABCD'.slice(0, ng).split(''); x.grpOf = {};
    shuffle(x.teams.map((_, i) => i)).forEach((ti, k) => { const row = Math.floor(k / ng), col = row % 2 ? ng - 1 - (k % ng) : k % ng; x.grpOf[ti] = letters[col]; });
    let id = 0; x.games = [];
    letters.forEach((L) => { const idx = Object.keys(x.grpOf).map(Number).filter((i) => x.grpOf[i] === L); api.roundRobin(idx.length).forEach((g) => x.games.push({ id: id++, round: g.round, grp: L, a: idx[g.a], b: idx[g.b], sa: null, sb: null })); });
    x.ko = [];
  }
  OS.ensureKO = (x) => {
    if (x.format !== 'groupsko' || (x.ko && x.ko.length) || !x.games.every(scored)) return false;
    const gs = OS.tourGroups(x), tabs = gs.map((G) => OS.groupTable(x, G));
    const seeds = tabs.map((tb) => tb[0].i).concat(tabs.map((tb) => tb[1].i).reverse()); // A1,B1..,then runners-up crossed
    const games = api.knockout(seeds.length); let id = nextId(x);
    games.forEach((g) => { g.id = id++; if (g.a != null) g.a = seeds[g.a]; if (g.b != null) g.b = seeds[g.b]; });
    x.ko = games; api.advance({ games: x.ko }); return true;
  };

  /* ---------- create / score / next ---------- */
  api.tourCreate = (gid, name, format, names, opts) => {
    opts = opts || {};
    if (!name) throw new Error(t('Please give the tournament a name.'));
    const f = OS.TOUR_FORMATS[format] || OS.TOUR_FORMATS.roundrobin, list = names.map((s) => s.trim()).filter(Boolean);
    if (list.length < f.min) throw new Error(t('{0} needs at least {1} {2}.').replace('{0}', t(f.name)).replace('{1}', f.min).replace('{2}', f.kind === 'player' ? t('players') : t('teams')));
    const palette = ['#00C27A', '#FFC83D', '#FF8A3D', '#4C6FFF', '#E9408A', '#22C3E6', '#A06BFF', '#8BC34A', '#F44336', '#795548', '#607D8B', '#FF5722'];
    const x = { id: ++D().seq, groupId: gid, name, format, createdBy: api.me().id, at: Date.now(), teams: list.map((n, i) => ({ n, c: palette[i % palette.length] })), games: [], key: OS.uid ? OS.uid() : String(Math.random()).slice(2) };
    x.rounds = +opts.rounds || ({ swiss: Math.min(list.length - 1, Math.ceil(Math.log2(list.length)) + 1), americano: Math.min(7, list.length - 1), mexicano: 5, king: 5 }[format] || 0);
    if (+opts.courts) x.courts = +opts.courts;
    if (format === 'knockout') { x.games = api.knockout(list.length); api.advance(x); }
    else if (format === 'groupsko') groupsKO(x);
    else if (format === 'swiss') swissRound(x);
    else if (format === 'americano' || format === 'mexicano') padelRound(x);
    else if (format === 'king') kingRound(x);
    else x.games = api.roundRobin(list.length);
    D().tournaments.push(x); OS.save(); return x;
  };
  api.tourScore = (tid, gameId, sa, sb) => {
    const x = api.tournament(tid); const g = x.games.find((k) => k.id === gameId) || (x.ko || []).find((k) => k.id === gameId); if (!g) return;
    g.sa = sa === '' ? null : +sa; g.sb = sb === '' ? null : +sb;
    if (x.format === 'knockout') api.advance(x);
    if (x.format === 'groupsko') { if (x.ko && x.ko.length) api.advance({ games: x.ko }); else OS.ensureKO(x); }
    x.updatedAt = Date.now(); OS.save();
  };
  api.tourCanNext = (x) => progressive(x) && x.games.filter((g) => g.round === lastRound(x) && !g.bye).every(scored) && lastRound(x) < x.rounds;
  api.tourNext = (tid) => {
    const x = api.tournament(tid); if (!api.tourCanNext(x)) return;
    if (x.format === 'swiss') swissRound(x); else if (x.format === 'king') kingRound(x); else padelRound(x);
    x.updatedAt = Date.now(); OS.save();
  };
  api.tourStatus = (x) => {
    const all = x.games.concat(x.ko || []).filter((g) => !g.bye && g.a != null && g.b != null);
    const started = all.some(scored), done = all.every(scored);
    if (!started) return 'NOT STARTED';
    if (!done) return 'LIVE';
    if (progressive(x) && lastRound(x) < x.rounds) return 'LIVE';
    if (x.format === 'groupsko' && !(x.ko && x.ko.length)) return 'LIVE';
    return 'FINISHED';
  };

  /* ---------- public snapshot link (no account, no server) ---------- */
  const b64 = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  OS.tourPublicUrl = (x) => {
    const snap = { v: 1, n: x.name, f: x.format, t: x.teams.map((k) => [k.n, k.c]), g: x.games.map((g) => [g.round, g.a, g.b, g.sa, g.sb, g.grp || 0, g.court || 0, g.bye ? 1 : 0]), k: (x.ko || []).map((g) => [g.round, g.a, g.b, g.sa, g.sb]), r: x.rounds || 0, o: x.grpOf || null, u: Date.now(), s: api.tourStatus(x) };
    const row = (r) => [r.i, r.P, r.W, r.D, r.L, r.GF, r.GA, r.Pts];
    snap.tb = x.format === 'groupsko' ? OS.tourGroups(x).map((G) => [G, OS.groupTable(x, G).map(row)]) : [['', api.standings(x).map(row)]];
    snap.pk = F(x).kind === 'player' ? 1 : 0; const top = api.standings(x)[0]; if (top && top.P) snap.ch = top.i;
    return new URL('t.html#' + b64(JSON.stringify(snap)), location.href.split('#')[0]).href;
  };

  /* ---------- screens ---------- */
  const g = () => OS.currentGroup();
  const back = () => '<button class="btn sm ghost" data-a="back">' + OS.icon('back', 'sm flip') + t('Back') + '</button>';
  OS.reroute('/tournaments', () => {
    const gr = g(); const ts = api.tournaments(gr.id);
    return '<div class="row between">' + back() + '<button class="btn sm primary" data-a="newTour">＋ ' + t('New') + '</button></div><h1 style="margin:12px 0">🏟️ ' + t('Tournaments') + '</h1>' +
      (ts.length ? ts.map((x) => { const st = api.tourStatus(x); return '<div class="card tap" data-a="go" data-v="#/tour/' + x.id + '"><div class="row"><span style="font-size:30px">' + (F(x).kind === 'player' ? '🎾' : '🏆') + '</span><div class="grow"><b>' + esc(x.name) + '</b><div class="small muted">' + x.teams.length + ' ' + t(F(x).kind === 'player' ? 'players' : 'teams') + ' · ' + t(F(x).name) + '</div></div>' + OS.chip(t(st), st === 'LIVE' ? 'live' : st === 'FINISHED' ? 'ok' : '') + '</div></div>'; }).join('')
        : OS.empty('🏆', t('No tournaments yet'), t('Seven formats: round robin, groups + knockout, knockout, Swiss, Americano, Mexicano and King of the Court.')));
  });
  OS.on('newTour', () => {
    OS.sheet('<h2>' + t('New tournament') + '</h2><form data-f="saveTour"><div class="field"><label>' + t('Name') + '</label><input class="input" name="name" required autofocus placeholder="Ramadan Cup"></div>' +
      '<div class="field"><label>' + t('Format') + '</label><select class="input" name="format" id="tfmt">' + Object.entries(OS.TOUR_FORMATS).map(([k, f]) => '<option value="' + k + '">' + esc(t(f.name)) + '</option>').join('') + '</select><div class="tiny muted" id="thint" style="margin-top:6px">' + esc(t(OS.TOUR_FORMATS.roundrobin.hint)) + '</div></div>' +
      '<div class="field"><label id="tlbl">' + t('Teams (one per line)') + '</label><textarea class="input" name="teams" rows="7">Falcons\nOryx\nDunes\nPearls\nSharks\nLions</textarea></div>' +
      '<div class="grid2"><div class="field"><label>' + t('Rounds (optional)') + '</label><input class="input" name="rounds" inputmode="numeric" placeholder="auto"></div><div class="field"><label>' + t('Courts (optional)') + '</label><input class="input" name="courts" inputmode="numeric" placeholder="auto"></div></div>' +
      '<button class="btn primary block">' + t('Create') + '</button></form>');
    const sel = OS.$('#tfmt'); sel.addEventListener('change', () => { const f = OS.TOUR_FORMATS[sel.value]; OS.$('#thint').textContent = t(f.hint); OS.$('#tlbl').textContent = t(f.kind === 'player' ? 'Players (one per line)' : 'Teams (one per line)'); const ta = OS.$('textarea[name=teams]'); if (f.kind === 'player' && /Falcons/.test(ta.value)) ta.value = 'Lucía\nOmar\nLéa\nDaniel\nKarim\nNadia\nRui\nSara'; if (f.kind === 'team' && /Lucía/.test(ta.value)) ta.value = 'Falcons\nOryx\nDunes\nPearls\nSharks\nLions'; });
  });
  OS.on('saveTour', (d) => { try { const x = api.tourCreate(g().id, d.name, d.format, d.teams.split('\n'), { rounds: d.rounds, courts: d.courts }); OS.closeSheet(); OS.go('#/tour/' + x.id); } catch (e) { OS.toast(e.message, true); } });
  OS.on('tourNext', (id) => { api.tourNext(+id); OS.haptic && OS.haptic(30); OS.render(false); });
  OS.on('tourPublic', (id) => {
    const x = api.tournament(+id), url = OS.tourPublicUrl(x);
    OS.sheet('<h2>🌍 ' + t('Public link') + '</h2><p class="small muted">' + t('Anyone with this link can see the fixtures and table, without an account. It shows the results at the moment you share it, so share it again after new results.') + '</p><div class="card flat" style="word-break:break-all;font-size:12px">' + esc(url.slice(0, 90)) + '…</div><div class="btnrow"><button class="btn wa" data-a="tourPublicWa" data-v="' + x.id + '">' + t('Share on WhatsApp') + '</button><button class="btn ghost" data-a="tourPublicCopy" data-v="' + x.id + '">' + t('Copy link') + '</button><a class="btn ghost" target="_blank" rel="noopener" href="' + esc(url) + '">' + t('Open') + '</a></div>');
  });
  OS.on('tourPublicWa', (id) => { const x = api.tournament(+id); OS.wa('🏆 ' + x.name + ' · ' + t('live fixtures and table') + '\n' + OS.tourPublicUrl(x)); });
  OS.on('tourPublicCopy', (id) => OS.copy(OS.tourPublicUrl(api.tournament(+id))));

  // share card: top 8 rows so large tournaments still fit the 1080x1350 image
  OS.on('tourCard', (id) => {
    const x = api.tournament(+id); const st = api.standings(x).slice(0, 8); const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const k = c.getContext('2d');
    const gd = k.createLinearGradient(0, 0, 1080, 1350); gd.addColorStop(0, '#04150E'); gd.addColorStop(1, '#0B3A28'); k.fillStyle = gd; k.fillRect(0, 0, 1080, 1350);
    k.fillStyle = '#FFC83D'; k.fillRect(0, 0, 16, 1350); k.fillStyle = '#fff'; k.font = '600 36px "Readex Pro","Readex Pro Arabic",system-ui'; k.globalAlpha = 0.7; k.fillText(t(F(x).name).toUpperCase() + ' · ' + t(api.tourStatus(x)), 80, 120); k.globalAlpha = 1; k.font = '600 80px "Readex Pro","Readex Pro Arabic",system-ui'; k.fillText(x.name.slice(0, 22), 80, 215);
    st.forEach((r, i) => { const y = 350 + i * 116; k.fillStyle = 'rgba(255,255,255,' + (i === 0 ? 0.16 : 0.07) + ')'; k.fillRect(80, y - 68, 920, 96); k.fillStyle = r.c; k.fillRect(80, y - 68, 12, 96); k.fillStyle = '#fff'; k.font = '600 50px "Readex Pro","Readex Pro Arabic",system-ui'; k.fillText((i < 3 && r.P ? ['🏆', '🥈', '🥉'][i] : i + 1) + '  ' + r.n.slice(0, 20), 120, y); k.textAlign = 'right'; k.fillText(r.Pts + ' ' + t('pts'), 970, y); k.textAlign = 'left'; });
    k.font = '600 32px "Readex Pro","Readex Pro Arabic",system-ui'; k.globalAlpha = 0.6; k.fillText('OmniSports · ' + OS.PUBLISHER, 80, 1290);
    OS.shareCanvas(c, 'omnisports-tournament.png');
  });
  let tourTab = 'fixtures';
  OS.on('tourTab', (v) => { tourTab = v; OS.render(false); });
  const dot = (c) => '<i style="width:10px;height:10px;border-radius:3px;background:' + c + ';display:inline-block;flex:none"></i>';
  OS.tourName = (x, v) => {
    if (v == null) return '<span class="muted">TBD</span>';
    if (isPair(v)) return '<span class="ell pair"><span class="p1"><bdi>' + esc(x.teams[v[0]].n) + '</bdi></span><span class="p2"><span class="amp">&amp;</span> <bdi>' + esc(x.teams[v[1]].n) + '</bdi></span></span>';
    return '<span class="row" style="gap:6px;display:inline-flex;min-width:0">' + dot(x.teams[v].c) + '<span class="ell">' + esc(x.teams[v].n) + '</span></span>';
  };
  function gameRow(x, gm, admin) {
    if (gm.bye) return '<div class="li"><span class="grow small">' + OS.tourName(x, gm.a) + '</span><span class="chip ok">' + t('Bye · 3 pts') + '</span></div>';
    const can = admin && gm.a != null && gm.b != null;
    const inp = (s, v) => '<input class="input tnum center" style="width:52px;min-height:44px;padding:4px" value="' + (v ?? '') + '" data-tg="' + gm.id + ':' + s + '" inputmode="numeric" aria-label="' + t('Score') + '">';
    const w = scored(gm) ? (gm.sa > gm.sb ? 'a' : gm.sa < gm.sb ? 'b' : '') : '';
    return '<div class="li">' + (gm.court ? '<span class="chip" style="flex:none">' + (x.format === 'king' && gm.court === 1 ? '👑' : 'C' + gm.court) + '</span>' : '') + '<span class="grow small' + (w === 'a' ? ' b' : '') + '" style="min-width:0">' + OS.tourName(x, gm.a) + '</span>' + (can ? inp('a', gm.sa) + '<b>–</b>' + inp('b', gm.sb) : '<b class="tnum">' + (gm.sa ?? '–') + ' : ' + (gm.sb ?? '–') + '</b>') + '<span class="grow small" style="text-align:end;min-width:0">' + OS.tourName(x, gm.b) + '</span></div>';
  }
  const koLabel = (games, r) => { const n = games.filter((g) => g.round === r).length; return n === 1 ? t('Final') : n === 2 ? t('Semi-finals') : n === 4 ? t('Quarter-finals') : t('Round of {0}').replace('{0}', n * 2); };
  function standingsTable(x, rows, kindPlayer) {
    return '<div class="tablewrap"><table class="pts"><thead><tr><th>#</th><th class="name">' + t(kindPlayer ? 'Player' : 'Team') + '</th><th>P</th><th>W</th><th>D</th><th>L</th><th>' + (kindPlayer ? t('For') : 'GD') + '</th><th>' + t('Pts') + '</th></tr></thead><tbody>' +
      rows.map((r, i) => '<tr><td>' + (i < 3 && r.P ? ['🏆', '🥈', '🥉'][i] : i + 1) + '</td><td class="name">' + OS.tourName(x, r.i) + '</td><td>' + r.P + '</td><td>' + r.W + '</td><td>' + r.D + '</td><td>' + r.L + '</td><td>' + (kindPlayer ? r.GF : r.GF - r.GA) + '</td><td class="pts">' + r.Pts + '</td></tr>').join('') + '</tbody></table></div>';
  }
  function bracket(x, games) {
    const rounds = [...new Set(games.map((g) => g.round))].sort((a, b) => a - b);
    return '<div class="bracket">' + rounds.map((r) => '<div class="rnd"><div class="tiny muted" style="margin-bottom:6px">' + koLabel(games, r) + '</div>' + games.filter((gm) => gm.round === r).map((gm) => { const w = scored(gm) ? (gm.sa > gm.sb ? 'a' : 'b') : null; return '<div class="g"><div class="' + (w === 'a' ? 'win' : '') + '"><span class="ell">' + (gm.a != null ? esc(x.teams[gm.a].n) : 'TBD') + '</span><b>' + (gm.sa ?? '') + '</b></div><div class="' + (w === 'b' ? 'win' : '') + '"><span class="ell">' + (gm.b != null ? esc(x.teams[gm.b].n) : 'TBD') + '</span><b>' + (gm.sb ?? '') + '</b></div></div>'; }).join('') + '</div>').join('') + '</div>';
  }
  OS.reroute('/tour/:id', (id) => {
    const x = api.tournament(id); if (!x) return OS.empty('🏆', t('Tournament not found'), '');
    const admin = api.amAdmin(x.groupId), f = F(x), st = api.standings(x), status = api.tourStatus(x), hasBracket = x.format === 'knockout' || x.format === 'groupsko';
    if (!hasBracket && tourTab === 'bracket') tourTab = 'fixtures';
    let body = '';
    if (tourTab === 'fixtures') {
      const rounds = [...new Set(x.games.map((gm) => gm.round))].sort((a, b) => a - b);
      body = rounds.map((r) => {
        const gs = x.games.filter((gm) => gm.round === r).sort((a, b) => (a.grp || '').localeCompare(b.grp || '') || (a.court || 0) - (b.court || 0));
        const resting = x.format === 'roundrobin' ? x.teams.map((_, i) => i).filter((i) => !gs.some((gm) => gm.a === i || gm.b === i)) : ((x.rest || [])[r - 1] || []);
        const label = x.format === 'knockout' ? koLabel(x.games, r) : t('Round {0}').replace('{0}', r) + (progressive(x) && x.rounds ? ' / ' + x.rounds : '');
        return '<div class="lbl" style="margin:14px 0 6px">' + label + (resting.length ? ' · ' + t('Resting') + ': ' + resting.map((i) => esc(x.teams[i].n)).join(', ') : '') + '</div><div class="list">' + gs.map((gm) => (gm.grp ? '<div class="tiny muted" style="padding:6px 12px 0">' + t('Group') + ' ' + gm.grp + '</div>' : '') + gameRow(x, gm, admin)).join('') + '</div>';
      }).join('');
      if (x.format === 'groupsko') body += x.ko && x.ko.length ? [...new Set(x.ko.map((g) => g.round))].map((r) => '<div class="lbl" style="margin:18px 0 6px">🏆 ' + koLabel(x.ko, r) + '</div><div class="list">' + x.ko.filter((g) => g.round === r).map((gm) => gameRow(x, gm, admin)).join('') + '</div>').join('') : '<div class="card flat" style="margin-top:14px"><b>🏆 ' + t('Knockout') + '</b><div class="small muted">' + t('Starts when every group game has a score. The top 2 of each group qualify.') + '</div></div>';
      if (admin && api.tourCanNext(x)) body += '<button class="btn primary block" style="margin-top:14px" data-a="tourNext" data-v="' + x.id + '">' + t('Next round') + ' › (' + (lastRound(x) + 1) + '/' + x.rounds + ')</button>';
    } else if (tourTab === 'table') {
      body = x.format === 'groupsko' ? OS.tourGroups(x).map((G) => '<div class="lbl" style="margin:14px 0 6px">' + t('Group') + ' ' + G + '</div>' + standingsTable(x, OS.groupTable(x, G), false)).join('') : standingsTable(x, st, f.kind === 'player');
      if (x.format === 'king') body += '<p class="tiny muted">' + t('A win on court 1 (👑) is worth the most points. Winners move up a court each round.') + '</p>';
    } else body = bracket(x, x.format === 'groupsko' ? (x.ko || []) : x.games) + (x.format === 'groupsko' && !(x.ko || []).length ? '<p class="muted small">' + t('The bracket appears when the group stage is finished.') + '</p>' : '');
    const kick = esc(t(f.name).toUpperCase());
    return { html: back() + '<div class="hero" style="margin-top:12px"><div class="row between"><div class="kicker">' + kick + '</div>' + OS.chip(t(status), status === 'LIVE' ? 'live' : 'ok') + '</div><h1 style="font-size:1.5em;margin:6px 0">' + esc(x.name) + '</h1>' + (st[0] && st[0].P ? '<div class="meta">' + (status === 'FINISHED' ? '🏆 ' + t('Champion') : t('Leader')) + ': ' + esc(st[0].n) + ' · ' + st[0].Pts + ' ' + t('pts') + '</div>' : '') +
        '<div class="btnrow" style="margin-top:12px"><button class="btn white" data-a="tourCard" data-v="' + x.id + '">' + OS.icon('share', 'sm') + t('Share card') + '</button><button class="btn glass" data-a="tourPublic" data-v="' + x.id + '">🌍 ' + t('Public link') + '</button></div></div>' +
        '<div class="seg" style="margin:14px 0 4px">' + [['fixtures', 'Fixtures'], ['table', 'Table']].concat(hasBracket ? [['bracket', 'Bracket']] : []).map(([k, l]) => '<button class="' + (tourTab === k ? 'on' : '') + '" data-a="tourTab" data-v="' + k + '">' + t(l) + '</button>').join('') + '</div>' + body,
      after: (v) => OS.$$('[data-tg]', v).forEach((inp) => inp.addEventListener('change', () => { const [gid] = inp.dataset.tg.split(':'); const a = OS.$('[data-tg="' + gid + ':a"]', v).value, b = OS.$('[data-tg="' + gid + ':b"]', v).value; api.tourScore(+id, +gid, a, b); OS.synced(); if (a !== '' && b !== '') OS.render(false); })) };
  });
})();
