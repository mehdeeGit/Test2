/* OmniSports 1.1 extras (spec gaps): set scoring for volleyball / racket / padel (golden point),
   season awards night, points history, display currency (≈), OpenStreetMap picker + Discover map,
   court ratings for recent places, chat video + older messages, What's new, Saving…/Updated. */
(function (OS) {
  'use strict';
  const { esc, t, api } = OS;
  const g = () => OS.currentGroup();
  const me = () => api.me();
  const back = () => '<button class="btn sm ghost" data-a="back">' + OS.icon('back', 'sm flip') + t('Back') + '</button>';
  const routeFn = (pattern) => { const src = new RegExp('^' + pattern.replace(/:(\w+)/g, '([^/]+)') + '$').source; const r = OS.routes.find((x) => x.re.source === src); return r && r.fn; };

  OS.VERSION = '1.1.0';
  OS.WHATS_NEW = [
    ['🏟️', 'Seven tournament formats', 'Groups + knockout, Swiss, Americano, Mexicano and King of the Court join round robin and knockout.'],
    ['🌍', 'Public tournament link', 'Anyone can follow the table and fixtures from a link. No account needed.'],
    ['🏐', 'Set scoring', 'Volleyball, tennis, padel (golden point), badminton and table tennis keep score by sets.'],
    ['🏅', 'Awards night', 'Reveal the season awards one by one, then share the poster.'],
    ['📈', 'Points history', 'See exactly where every table point came from.'],
    ['🗺️', 'Maps', 'Pick the venue on a map and see games near you on Discover.'],
    ['⭐', 'Court ratings', 'Rate the courts you play at. Recent places show their stars.'],
    ['🎬', 'Video in chat', 'Share clips up to 60 seconds and load older messages.'],
    ['💱', 'Display currency', 'See amounts converted to your own currency (≈).'],
  ];

  /* ======================= Saving… / Updated ======================= */
  let lastInput = 0, saveT = 0;
  ['pointerdown', 'keydown', 'change'].forEach((ev) => document.addEventListener(ev, () => { lastInput = Date.now(); }, true));
  const save0 = OS.save;
  OS.save = function () {
    const r = save0.apply(this, arguments);
    if (Date.now() - lastInput < 1500) {
      const s = OS.$('#syncpill');
      if (s) { s.textContent = t('Saving…'); s.classList.add('show'); clearTimeout(saveT); saveT = setTimeout(() => OS.synced(), 450); }
    }
    return r;
  };

  /* ======================= What's new ======================= */
  OS.whatsNew = () => OS.sheet('<div class="center"><div style="font-size:44px">✨</div><h2 style="margin:6px 0 2px">' + t("What's new") + '</h2><p class="small muted">OmniSports ' + OS.VERSION + '</p></div><div class="list" style="margin-top:12px">' +
    OS.WHATS_NEW.map(([ic, h, s]) => '<div class="li"><span class="ic" style="font-size:22px">' + ic + '</span><div class="grow"><div class="ttl">' + esc(t(h)) + '</div><div class="sub" style="white-space:normal">' + esc(t(s)) + '</div></div></div>').join('') +
    '</div><button class="btn primary block" style="margin-top:14px" data-a="closeSheet">' + t('Got it') + '</button>');
  OS.on('closeSheet', () => OS.closeSheet());
  OS.on('whatsNew', () => OS.whatsNew());
  setTimeout(() => {
    try {
      const seen = OS.lsGet('omnisports.seenVer', '');
      if (seen === OS.VERSION) return;
      OS.lsSet('omnisports.seenVer', OS.VERSION);
      // only people who used an earlier version get the pop-up; brand-new users see the tour instead
      if (seen && me() && !OS.embed && !OS.$('#scrim')) OS.whatsNew();
    } catch (e) { /* never block the app */ }
  }, 2600);

  /* ======================= Display currency (≈) ======================= */
  OS.CURRENCIES = ['QAR', 'SAR', 'AED', 'KWD', 'BHD', 'OMR', 'DZD', 'MAD', 'TND', 'EGP', 'EUR', 'USD', 'GBP', 'TRY', 'PKR', 'INR'];
  const RATE_KEY = 'omnisports.fx';
  const fxGet = (base) => { const c = OS.lsGet(RATE_KEY, {}); return c[base] && Date.now() - c[base].at < 12 * OS.HOUR ? c[base].r : null; };
  let fxLoading = {};
  OS.fxLoad = async (base) => {
    if (fxGet(base) || fxLoading[base]) return;
    fxLoading[base] = 1;
    try {
      const j = await (await fetch('https://open.er-api.com/v6/latest/' + encodeURIComponent(base))).json();
      if (j && j.result === 'success') { const c = OS.lsGet(RATE_KEY, {}); c[base] = { at: Date.now(), r: j.rates }; OS.lsSet(RATE_KEY, c); OS.render(false); }
    } catch (e) { /* offline: just no ≈ */ }
    fxLoading[base] = 0;
  };
  const money0 = OS.money;
  OS.moneyPlain = money0;
  OS.money = (cents, cur) => {
    const s = money0(cents, cur); const p = me() && me().prefs || {}; const to = p.dispCur; const from = cur || 'QAR';
    if (!to || to === from || !cents) return s;
    const r = fxGet(from); if (!r) { OS.fxLoad(from); return s; }
    if (!r[to]) return s;
    return s + ' (≈ ' + money0(Math.round(cents * r[to]), to) + ')';
  };
  const langSheet0 = OS.acts.langSheet;
  OS.on('langSheet', () => {
    langSheet0();
    const p = me() && me().prefs || {};
    const box = document.createElement('div');
    box.innerHTML = '<div class="field" style="margin-top:16px"><label>💱 ' + t('Display currency') + '</label><select class="input" id="dispCur"><option value="">' + t('Same as the group') + '</option>' + OS.CURRENCIES.map((c) => '<option' + (p.dispCur === c ? ' selected' : '') + '>' + c + '</option>').join('') + '</select><div class="tiny muted" style="margin-top:6px">' + t('Amounts also show ≈ in this currency. Rates from open.er-api.com, updated daily. Payments stay in the group currency.') + '</div></div>';
    const sh = OS.$('#sheet') || document.querySelector('.sheet'); if (sh) sh.appendChild(box);
    const sel = OS.$('#dispCur'); if (sel) sel.addEventListener('change', () => { api.setPrefs({ dispCur: sel.value }); const gr = g(); if (sel.value && gr) OS.fxLoad(gr.currency); OS.toast(sel.value ? t('Display currency') + ': ' + sel.value : t('Same as the group')); OS.render(false); });
  });

  /* ======================= Set scoring (live) ======================= */
  OS.setRules = (activity) => {
    const a = String(activity || '').toLowerCase(), fam = OS.family(activity);
    if (a === 'beach volleyball') return { mode: 'rally', to: 21, last: 15, best: 3, cap: 0, name: 'Beach volleyball' };
    if (a === 'volleyball') return { mode: 'rally', to: 25, last: 15, best: 5, cap: 0, name: 'Volleyball' };
    if (a === 'badminton') return { mode: 'rally', to: 21, last: 21, best: 3, cap: 30, name: 'Badminton' };
    if (a === 'table tennis') return { mode: 'rally', to: 11, last: 11, best: 5, cap: 0, name: 'Table tennis' };
    if (a === 'squash') return { mode: 'rally', to: 11, last: 11, best: 5, cap: 0, name: 'Squash' };
    if (a === 'pickleball') return { mode: 'rally', to: 11, last: 11, best: 3, cap: 0, name: 'Pickleball' };
    if (fam === 'padel') return { mode: 'tennis', best: 3, golden: true, name: 'Padel' };
    if (a === 'tennis') return { mode: 'tennis', best: 3, golden: false, name: 'Tennis' };
    return null;
  };
  const S0 = () => ({ done: [], pa: 0, pb: 0, ga: 0, gb: 0, tb: false, hist: [], over: false });
  // Pure scoring step (also used by tests): returns the new state after side ('a'|'b') wins a point.
  OS.setPoint = (st, R, side) => {
    const s = JSON.parse(JSON.stringify(st)); if (s.over) return s;
    s.hist = (st.hist || []).slice(-150); s.hist.push(JSON.stringify(Object.assign({}, st, { hist: [] })));
    const need = Math.ceil(R.best / 2), setsW = (x) => s.done.filter(([a, b]) => (x === 'a' ? a > b : b > a)).length;
    const closeSet = (a, b) => { s.done.push([a, b]); s.pa = s.pb = s.ga = s.gb = 0; s.tb = false; if (setsW('a') >= need || setsW('b') >= need) s.over = true; };
    if (R.mode === 'rally') {
      s[side === 'a' ? 'pa' : 'pb']++;
      const last = s.done.length === R.best - 1, to = last ? R.last : R.to, hi = Math.max(s.pa, s.pb), lo = Math.min(s.pa, s.pb);
      if ((hi >= to && hi - lo >= 2) || (R.cap && hi >= R.cap)) closeSet(s.pa, s.pb);
      return s;
    }
    // tennis / padel
    if (s.tb) { // tie-break to 7, win by 2
      s[side === 'a' ? 'pa' : 'pb']++;
      const hi = Math.max(s.pa, s.pb), lo = Math.min(s.pa, s.pb);
      if (hi >= 7 && hi - lo >= 2) { if (s.pa > s.pb) s.ga++; else s.gb++; closeSet(s.ga, s.gb); }
      return s;
    }
    s[side === 'a' ? 'pa' : 'pb']++;
    const p = s.pa, q = s.pb; let won = null;
    if (R.golden || s.golden) { if (p >= 4 && p > q) won = 'a'; else if (q >= 4 && q > p) won = 'b'; if (p === 4 && q === 4) won = side; } // 40–40: next point wins
    else if (p >= 4 && p - q >= 2) won = 'a'; else if (q >= 4 && q - p >= 2) won = 'b';
    if (won) {
      s.pa = s.pb = 0; s[won === 'a' ? 'ga' : 'gb']++;
      const hi = Math.max(s.ga, s.gb), lo = Math.min(s.ga, s.gb);
      if (hi >= 6 && hi - lo >= 2) closeSet(s.ga, s.gb);
      else if (s.ga === 6 && s.gb === 6) s.tb = true;
    }
    return s;
  };
  OS.setPointLabel = (s, R) => {
    if (R.mode === 'rally' || s.tb) return [String(s.pa), String(s.pb)];
    const L = ['0', '15', '30', '40'];
    if (s.pa >= 3 && s.pb >= 3) { if (R.golden || s.golden) return ['40', '40']; if (s.pa === s.pb) return ['40', '40']; return s.pa > s.pb ? ['AD', '40'] : ['40', 'AD']; }
    return [L[Math.min(3, s.pa)], L[Math.min(3, s.pb)]];
  };
  const live0 = routeFn('/live/:id');
  OS.reroute('/live/:id', (id) => {
    const m = api.match(id); if (!m) return OS.empty('🤷', t('Match not found'), '');
    const R0 = OS.setRules(m.activity); if (!R0) return live0(id);
    const admin = api.amAdmin(m.groupId);
    const st = (m.live && m.live.sets) || S0(); const R = Object.assign({}, R0, st.golden != null ? { golden: st.golden } : {});
    const sw = (x) => st.done.filter(([a, b]) => (x === 'a' ? a > b : b > a)).length;
    const [la, lb] = OS.setPointLabel(st, R);
    const deuce = R.mode === 'tennis' && !st.tb && st.pa >= 3 && st.pb >= 3 && st.pa === st.pb;
    const setNo = st.done.length + 1;
    const unit = R.mode === 'tennis' ? (st.tb ? t('Tie-break') : t('Game')) : t('Set') + ' ' + setNo;
    const side = (k, label, pts) => '<div style="flex:1;min-width:0;text-align:center"><div class="kicker">' + label + '</div><div class="sc tnum" style="font-size:64px;line-height:1.05">' + pts + '</div>' +
      (R.mode === 'tennis' ? '<div class="small" style="opacity:.85">' + t('Games') + ' <b class="tnum">' + (k === 'a' ? st.ga : st.gb) + '</b></div>' : '') +
      (admin && !st.over ? '<button class="btn white block" style="margin-top:10px;min-height:56px;font-size:1.1em" data-a="setPt" data-v="' + m.id + ':' + k + '">＋ ' + t('Point') + '</button>' : '') + '</div>';
    const setsRow = '<div class="row" style="gap:6px;justify-content:center;flex-wrap:wrap;margin-top:14px">' + st.done.map(([a, b], i) => '<span class="chip' + (a > b ? ' ok' : '') + '" style="font-weight:600">S' + (i + 1) + ' ' + a + '–' + b + '</span>').join('') + (!st.over && (R.mode === 'tennis' ? st.ga + st.gb + st.pa + st.pb : st.pa + st.pb) ? '<span class="chip live">S' + setNo + (R.mode === 'tennis' ? ' ' + st.ga + '–' + st.gb : '') + '</span>' : '') + '</div>';
    return '<div class="row between">' + back() + OS.chip(st.over ? t('FINISHED') : 'LIVE', st.over ? 'ok' : 'live') + '</div>' +
      '<div class="hero" style="margin-top:12px;padding:22px 16px"><div class="center kicker">' + esc(m.title) + ' · ' + esc(t(R.name)) + ' · ' + t('Best of {0}').replace('{0}', R.best) + '</div>' +
      '<div class="center" style="margin-top:10px"><span style="font-size:44px;font-weight:600" class="tnum">' + sw('a') + ' – ' + sw('b') + '</span><div class="tiny" style="opacity:.8">' + t('Sets') + '</div></div>' +
      '<div class="center" style="margin-top:8px"><span class="chip">' + esc(unit) + '</span>' + (deuce ? ' <span class="chip warn">' + (R.golden ? '⚡ ' + t('Golden point') : t('Deuce')) + '</span>' : '') + '</div>' +
      '<div class="row" style="gap:12px;margin-top:10px;align-items:flex-start">' + side('a', t('TEAM A'), la) + side('b', t('TEAM B'), lb) + '</div>' + setsRow + '</div>' +
      (admin ? '<div class="btnrow" style="margin-top:12px">' + (st.hist && st.hist.length ? '<button class="btn ghost" data-a="setUndo" data-v="' + m.id + '">↶ ' + t('Undo') + '</button>' : '') + (R0.mode === 'tennis' ? '<label class="switch" style="flex:1;min-width:200px"><span>⚡ ' + t('Golden point at 40–40') + '</span><input type="checkbox" data-a="setGolden" data-v="' + m.id + '"' + (R.golden ? ' checked' : '') + '></label>' : '') + '</div>' +
        '<div class="btnrow" style="margin-top:8px"><button class="btn primary" data-a="liveFinish" data-v="' + m.id + '">🏁 ' + t('Finish & save') + '</button><button class="btn ghost" data-a="liveShare" data-v="' + m.id + '">' + OS.icon('share', 'sm') + t('Share live') + '</button></div>' : '') +
      '<p class="tiny muted" style="margin-top:12px">' + (R.mode === 'tennis' ? t('Games to 6 (win by 2), tie-break at 6–6.') : t('Sets to {0} (win by 2), deciding set to {1}.').replace('{0}', R.to).replace('{1}', R.last)) + ' ' + t('The saved result is the number of sets won.') + '</p>';
  });
  const setSave = (m, st) => {
    const sw = (x) => st.done.filter(([a, b]) => (x === 'a' ? a > b : b > a)).length;
    api.liveSet(m.id, sw('a'), sw('b'), !st.over); m.live.sets = st; OS.save();
  };
  OS.on('setPt', (v) => {
    const [mid, side] = v.split(':'); const m = api.match(+mid); if (!api.amAdmin(m.groupId)) return;
    const st0 = (m.live && m.live.sets) || S0(); const R = Object.assign({}, OS.setRules(m.activity), st0.golden != null ? { golden: st0.golden } : {});
    const before = st0.done.length, st = OS.setPoint(st0, R, side);
    setSave(m, st); OS.haptic && OS.haptic(25);
    if (st.over) { OS.confetti(); OS.toast('🏆 ' + t('Match point! Tap Finish & save.')); } else if (st.done.length > before) OS.toast('✓ ' + t('Set') + ' ' + st.done.length + ': ' + st.done[st.done.length - 1].join('–'));
    OS.render(false);
  });
  OS.on('setUndo', (mid) => { const m = api.match(+mid); const st = m.live && m.live.sets; if (!st || !st.hist.length) return; const prev = JSON.parse(st.hist[st.hist.length - 1]); prev.hist = st.hist.slice(0, -1); setSave(m, prev); OS.render(false); });
  OS.on('setGolden', (mid, el) => setTimeout(() => { const m = api.match(+mid); const st = (m.live && m.live.sets) || S0(); st.golden = !!el.checked; if (!m.live) api.liveSet(m.id, 0, 0, true); m.live.sets = st; OS.save(); OS.render(false); }, 0));

  /* ======================= Points history ======================= */
  api.pointsHistory = (gid, pid, period) => {
    const gr = api.group(gid); const P = Object.assign({}, OS.PDEF, (gr.targets || {}).pts); const [from, to] = api.range(period || 'season');
    const rows = [];
    api.matches(gid).filter((m) => api.isFinished(m) && m.startsAt >= from && m.startsAt < to).sort((a, b) => a.startsAt - b.startsAt).forEach((m) => {
      const a = api.att(m, pid); if (!a) return; const items = [];
      if (a.answer === 'in' && a.noShow) items.push(['🚫 ' + t('No-show'), P.noshow]);
      else if (a.answer === 'in') {
        if (P.played) items.push(['✅ ' + t('Played'), P.played]);
        if (m.scoreA != null && a.team) { const mine = a.team === 'A' ? m.scoreA : m.scoreB, th = a.team === 'A' ? m.scoreB : m.scoreA; if (mine > th) items.push(['🏆 ' + t('Win') + ' ' + mine + '–' + th, P.won]); else if (mine === th) items.push(['🤝 ' + t('Draw') + ' ' + mine + '–' + th, P.drawn || 0]); else items.push(['❌ ' + t('Loss') + ' ' + mine + '–' + th, 0]); }
        const mot = api.motm(m); if (mot && mot.winners.includes(pid)) items.push(['⭐ ' + t('Man of the Match'), P.motm]);
      } else return;
      api.cards(gid).filter((c) => c.playerId === pid && c.matchId === m.id).forEach((c) => { if (c.kind === 'yellow') items.push(['🟨 ' + t('Yellow card'), P.yellow]); if (c.kind === 'red') items.push(['🟥 ' + t('Red card'), P.red]); });
      rows.push({ m, items, pts: items.reduce((s, x) => s + x[1], 0) });
    });
    let run = 0; rows.forEach((r) => { run += r.pts; r.total = run; });
    return rows;
  };
  OS.route('/points', () => OS.pointsPage(me().id));
  OS.route('/points/:pid', (pid) => OS.pointsPage(+pid));
  OS.pointsPage = (pid) => {
    const gr = g(); if (!gr) return OS.noGroup(); const p = api.player(pid); const rows = api.pointsHistory(gr.id, pid, 'season');
    const tb = api.table(gr.id, 'season').find((r) => r.pid === pid);
    const w = 320, h = 90, mx = Math.max(1, ...rows.map((r) => Math.abs(r.total)));
    const pts = rows.map((r, i) => [rows.length < 2 ? w / 2 : (i / (rows.length - 1)) * w, h - 10 - ((r.total + mx) / (2 * mx)) * (h - 20)]);
    const spark = rows.length ? '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:96px"><path d="' + pts.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join(' ') + '" fill="none" stroke="var(--primary)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>' + pts.map((q) => '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="3.5" fill="var(--primary)"/>').join('') + '</svg>' : '';
    return back() + '<div class="hero" style="margin-top:12px"><div class="kicker">' + t('POINTS HISTORY') + ' · ' + esc(api.seasonLabel('season')) + '</div><div class="row" style="gap:12px;margin-top:8px">' + OS.av(p, 'lg') + '<div class="grow"><h2 style="margin:0">' + esc(p.name) + '</h2><div class="meta">' + (tb ? '#' + tb.rank + ' · ' + tb.pts + ' ' + t('pts') : '') + '</div></div></div>' + spark + '</div>' +
      (rows.length ? rows.slice().reverse().map((r) => '<div class="card"><div class="row between"><div class="grow" style="min-width:0"><b class="ell">' + esc(r.m.title) + '</b><div class="tiny muted">' + OS.fmtDate(r.m.startsAt, { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ' + t('Total') + ' ' + r.total + '</div></div><b class="tnum" style="font-size:1.3em;color:' + (r.pts > 0 ? 'var(--primary)' : r.pts < 0 ? 'var(--bad, #E5484D)' : 'inherit') + '">' + (r.pts > 0 ? '+' : '') + r.pts + '</b></div>' +
        '<div class="row wrap" style="gap:6px;margin-top:8px">' + r.items.map(([l, v]) => '<span class="badge-pill">' + esc(l) + ' <b>' + (v > 0 ? '+' : '') + v + '</b></span>').join('') + '</div></div>').join('')
        : OS.empty('📈', t('No points yet this season'), t('Play a match and your points appear here, game by game.')));
  };

  /* ======================= Awards night ======================= */
  OS.seasonAwards = (gid, period) => {
    const gr = api.group(gid); const rows = api.table(gid, period).filter((r) => r.P > 0); if (!rows.length) return [];
    const by = (f, filt) => rows.filter(filt || (() => true)).slice().sort(f)[0];
    const e = api.elo(gid, gr.activity); const aw = [];
    aw.push({ ic: '🏆', name: 'Champion', r: rows[0], v: rows[0].pts + ' ' + t('pts') });
    const mo = by((a, b) => b.motm - a.motm || b.pts - a.pts); if (mo && mo.motm) aw.push({ ic: '⭐', name: 'Star player', r: mo, v: mo.motm + ' × MOTM' });
    const wr = by((a, b) => b.winPct - a.winPct || b.W - a.W, (r) => r.W + r.D + r.L >= 3); if (wr) aw.push({ ic: '🔥', name: 'Best win rate', r: wr, v: wr.winPct + '%' });
    const im = by((a, b) => b.P - a.P || b.pts - a.pts); aw.push({ ic: '🦾', name: 'Iron player', r: im, v: im.P + ' ' + t('games') });
    const el = by((a, b) => e.rating(b.pid) - e.rating(a.pid), (r) => e.games(r.pid) > 0); if (el) aw.push({ ic: '📈', name: 'Highest rating', r: el, v: 'Elo ' + e.rating(el.pid) });
    const fp = by((a, b) => (a.y + 2 * a.r - a.fair) - (b.y + 2 * b.r - b.fair) || b.P - a.P, (r) => r.P >= 2); if (fp) aw.push({ ic: '🕊️', name: 'Fair play', r: fp, v: fp.y + fp.r ? fp.y + '🟨 ' + fp.r + '🟥' : t('No cards') });
    const rel = by((a, b) => a.ns - b.ns || b.P - a.P); if (rel) aw.push({ ic: '⏰', name: 'Mr Reliable', r: rel, v: rel.ns ? rel.ns + ' ' + t('no-shows') : t('Never missed') });
    return aw;
  };
  let reveal = 0, awPeriod = 'season';
  OS.route('/awards', () => {
    const gr = g(); if (!gr) return OS.noGroup(); const aw = OS.seasonAwards(gr.id, awPeriod);
    const head = back() + '<div class="hero" style="margin-top:12px;text-align:center;background:radial-gradient(120% 120% at 50% 0,#3a2a05 0,#140d02 60%,#050302 100%)"><div class="kicker" style="color:#FFC83D">' + t('AWARDS NIGHT') + '</div><h1 style="margin:6px 0;color:#fff">' + esc(gr.name) + ' ' + gr.emoji + '</h1><div class="meta">' + esc(awPeriod === 'last' ? api.seasonLabel('last') : api.seasonLabel('season')) + '</div>' +
      '<div class="chips" style="justify-content:center;margin-top:10px">' + [['season', t('This season')], ['last', t('Last season')]].map(([k, l]) => '<button class="fchip' + (awPeriod === k ? ' on' : '') + '" data-a="awPeriod" data-v="' + k + '">' + esc(l) + '</button>').join('') + '</div></div>';
    if (!aw.length) return head + OS.empty('🏅', t('No awards yet'), t('Awards appear once matches of this season have results.'));
    const shown = Math.min(reveal, aw.length);
    return head + '<div style="margin-top:14px">' + aw.map((a, i) => i < shown
      ? '<div class="card award-in" style="display:flex;gap:14px;align-items:center;border:1px solid color-mix(in srgb,#FFC83D 35%,transparent)"><div style="font-size:40px">' + a.ic + '</div><div class="grow" style="min-width:0"><div class="kicker" style="color:#C9961A">' + esc(t(a.name).toUpperCase()) + '</div><div class="row" style="gap:8px;margin-top:4px">' + OS.av(a.r.p, 'sm') + '<b class="ell" style="font-size:1.1em">' + esc(a.r.p.name) + '</b></div></div><b class="tnum" style="white-space:nowrap">' + esc(a.v) + '</b></div>'
      : '<div class="card" style="display:flex;gap:14px;align-items:center;opacity:.55"><div style="font-size:40px;filter:grayscale(1)">🎁</div><div class="grow"><div class="kicker">' + esc(t(a.name).toUpperCase()) + '</div><div class="small muted">' + t('Still sealed') + '</div></div></div>').join('') + '</div>' +
      '<div class="btnrow" style="margin-top:12px">' + (shown < aw.length ? '<button class="btn primary" style="flex:2" data-a="awReveal">🎉 ' + t('Reveal next award') + ' (' + (shown + 1) + '/' + aw.length + ')</button><button class="btn ghost" data-a="awAll">' + t('Reveal all') + '</button>' : '<button class="btn primary" data-a="awShare">' + OS.icon('share', 'sm') + t('Share the poster') + '</button><button class="btn ghost" data-a="awReset">↺ ' + t('Start again') + '</button>') + '</div>';
  });
  OS.on('awPeriod', (v) => { awPeriod = v; reveal = 0; OS.render(false); });
  OS.on('awReveal', () => { reveal++; OS.haptic && OS.haptic(40); OS.render(false); OS.confetti(); const c = OS.$$('.award-in'); if (c.length) c[c.length - 1].scrollIntoView({ behavior: OS.scrollMode(), block: 'center' }); });
  OS.on('awAll', () => { reveal = 99; OS.render(false); OS.confetti(); });
  OS.on('awReset', () => { reveal = 0; OS.render(false); });
  OS.on('awShare', () => {
    const gr = g(); const aw = OS.seasonAwards(gr.id, awPeriod); const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const k = c.getContext('2d');
    const gd = k.createRadialGradient(540, 0, 50, 540, 300, 1300); gd.addColorStop(0, '#4a3606'); gd.addColorStop(0.5, '#160f03'); gd.addColorStop(1, '#050302'); k.fillStyle = gd; k.fillRect(0, 0, 1080, 1350);
    k.textAlign = 'center'; k.fillStyle = '#FFC83D'; k.font = '600 38px "Readex Pro","Readex Pro Arabic",system-ui'; k.fillText(t('AWARDS NIGHT') + ' · ' + api.seasonLabel(awPeriod), 540, 120);
    k.fillStyle = '#fff'; k.font = '600 78px "Readex Pro","Readex Pro Arabic",system-ui'; k.fillText(gr.name.slice(0, 22), 540, 215);
    aw.slice(0, 7).forEach((a, i) => {
      const y = 320 + i * 138; k.fillStyle = i === 0 ? 'rgba(255,200,61,.18)' : 'rgba(255,255,255,.07)'; k.fillRect(90, y - 62, 900, 118);
      k.textAlign = 'left'; k.font = '64px "Readex Pro","Readex Pro Arabic",system-ui'; k.fillText(a.ic, 116, y + 22); k.fillStyle = '#FFC83D'; k.font = '600 26px "Readex Pro","Readex Pro Arabic",system-ui'; k.fillText(t(a.name).toUpperCase(), 220, y - 14);
      k.fillStyle = '#fff'; k.font = '600 44px "Readex Pro","Readex Pro Arabic",system-ui'; k.fillText(a.r.p.name.slice(0, 20), 220, y + 36); k.textAlign = 'right'; k.font = '600 34px "Readex Pro","Readex Pro Arabic",system-ui'; k.fillText(a.v, 960, y + 30);
    });
    k.textAlign = 'center'; k.globalAlpha = 0.6; k.fillStyle = '#fff'; k.font = '600 30px "Readex Pro","Readex Pro Arabic",system-ui'; k.fillText('OmniSports · ' + OS.PUBLISHER, 540, 1300);
    OS.shareCanvas(c, 'omnisports-awards.png');
  });

  /* ======================= Leaflet (OpenStreetMap) ======================= */
  let leafletP = null;
  OS.leaflet = () => leafletP || (leafletP = new Promise((res, rej) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'vendor/leaflet/leaflet.css'; document.head.appendChild(css);
    const s = document.createElement('script'); s.src = 'vendor/leaflet/leaflet.js'; s.onload = () => res(window.L); s.onerror = () => { leafletP = null; rej(new Error('map')); }; document.head.appendChild(s);
  }));
  const tiles = (L, map) => L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
  const DEFAULT_LL = { QA: [25.2854, 51.531], DZ: [36.7538, 3.0588], FR: [48.8566, 2.3522], SA: [24.7136, 46.6753], AE: [25.2048, 55.2708], ES: [40.4168, -3.7038], MA: [33.5731, -7.5898] };
  OS.mapPick = (start, cb) => {
    OS.sheet('<h2>📍 ' + t('Pick the venue') + '</h2><p class="small muted" style="margin-top:-6px">' + t('Tap the map to drop the pin.') + '</p><div id="pickmap" style="height:52vh;border-radius:16px;overflow:hidden;background:var(--surface-2)"><div class="center muted small" style="padding-top:22vh">' + t('Loading map…') + '</div></div><div class="small muted" id="pickll" style="margin:8px 0">–</div><div class="btnrow"><button class="btn ghost" id="pickme">🎯 ' + t('My location') + '</button><button class="btn primary" id="pickok" disabled>' + t('Use this spot') + '</button></div>');
    let ll = start; let map, mk;
    OS.leaflet().then((L) => {
      const el = OS.$('#pickmap'); if (!el) return; el.innerHTML = '';
      const c0 = start || DEFAULT_LL[OS.lsGet('omnisports.cc', 'QA')] || DEFAULT_LL.QA;
      map = L.map(el).setView(c0, start ? 16 : 12); tiles(L, map);
      const put = (p) => { ll = [+p[0].toFixed(6), +p[1].toFixed(6)]; if (mk) mk.setLatLng(ll); else mk = L.marker(ll).addTo(map); OS.$('#pickll').textContent = ll.join(', '); OS.$('#pickok').disabled = false; };
      if (start) put(start);
      map.on('click', (e) => put([e.latlng.lat, e.latlng.lng]));
      OS.$('#pickme').onclick = () => navigator.geolocation && navigator.geolocation.getCurrentPosition((pos) => { put([pos.coords.latitude, pos.coords.longitude]); map.setView(ll, 16); }, () => OS.toast(t('Location not available'), true));
      setTimeout(() => map.invalidateSize(), 250);
    }).catch(() => { const el = OS.$('#pickmap'); if (el) el.innerHTML = '<div class="center muted small" style="padding-top:20vh">' + t('The map needs an internet connection.') + '</div>'; });
    OS.$('#pickok').onclick = async () => {
      let name = '';
      try { const j = await (await fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=17&lat=' + ll[0] + '&lon=' + ll[1] + '&accept-language=' + OS.lang)).json(); name = (j.name || (j.address && (j.address.leisure || j.address.amenity || j.address.road)) || '').slice(0, 60); } catch (e) { /* name stays empty */ }
      OS.closeSheet(); cb(ll, name);
    };
  };
  OS.on('mapPick', (_, el) => {
    const f = el.closest('form'); const co = OS.parseCoords(f.mapUrl.value);
    // the match form is itself a sheet: keep its values, pick, then reopen it with the values restored
    const vals = {}; [...f.elements].forEach((x) => { if (x.name) vals[x.name] = x.type === 'checkbox' ? x.checked : x.value; });
    const reopen = OS._lastSheetAct;
    OS.mapPick(co, (ll, name) => {
      if (reopen) reopen();
      const f2 = OS.$('form[data-f=saveMatch]'); if (!f2) return;
      Object.entries(vals).forEach(([k, v]) => { const x = f2.elements[k]; if (!x || x.type === 'hidden' && k === 'id') return; if (x.type === 'checkbox') x.checked = v; else x.value = v; });
      f2.mapUrl.value = 'https://www.google.com/maps?q=' + ll[0] + ',' + ll[1]; if (!f2.place.value && name) f2.place.value = name;
      const d = f2.querySelector('details'); if (d) d.open = true;
      OS.toast('📍 ' + t('Venue pinned'));
    });
  });
  // remember which action opened the match form so the picker can bring it back
  ['newMatch', 'editMatch'].forEach((a) => { const f0 = OS.acts[a]; if (f0) OS.on(a, function () { const args = arguments; OS._lastSheetAct = () => f0.apply(null, args); return f0.apply(null, args); }); });

  const disc0 = routeFn('/discover');
  OS.reroute('/discover', () => {
    const r = disc0(); const html = typeof r === 'string' ? r : r.html;
    const map = '<div class="row between" style="margin:14px 0 6px"><b>🗺️ ' + t('Games near you') + '</b><span class="tiny muted">OpenStreetMap</span></div><div id="discmap" style="height:260px;border-radius:18px;overflow:hidden;border:1px solid var(--line);background:var(--surface-2)"><div class="center muted small" style="padding-top:110px">' + t('Loading map…') + '</div></div>';
    const i = html.indexOf('</form>');
    return { html: i > 0 ? html.slice(0, i + 7) + map + html.slice(i + 7) : html + map, after: (v) => {
      if (r && r.after) r.after(v);
      OS.leaflet().then((L) => {
        const el = OS.$('#discmap'); if (!el) return; el.innerHTML = '';
        const map = L.map(el, { scrollWheelZoom: false }); tiles(L, map); const pts = [];
        OS.db.groups.filter((x) => !x.deleted && (x.publicOn || OS.db.members.some((y) => y.groupId === x.id && y.playerId === me().id))).forEach((x) => {
          const ms = api.matches(x.id).filter((m) => m.lat != null && m.lng != null).sort((a, b) => b.startsAt - a.startsAt);
          const seen = new Set();
          ms.forEach((m) => { const key = m.lat.toFixed(4) + m.lng.toFixed(4); if (seen.has(key)) return; seen.add(key); pts.push([m.lat, m.lng]);
            const nx = api.nextMatch(x.id); L.marker([m.lat, m.lng]).addTo(map).bindPopup('<b>' + esc(x.emoji + ' ' + x.name) + '</b><br>' + esc(m.place || '') + (nx ? '<br>' + esc(t('Next') + ': ' + OS.fmtWhen(nx.startsAt)) : '')); });
        });
        if (pts.length) map.fitBounds(pts, { padding: [30, 30], maxZoom: 14 }); else map.setView(DEFAULT_LL[OS.lsGet('omnisports.cc', 'QA')] || DEFAULT_LL.QA, 11);
        setTimeout(() => map.invalidateSize(), 200);
      }).catch(() => { const el = OS.$('#discmap'); if (el) el.innerHTML = '<div class="center muted small" style="padding-top:110px">' + t('The map needs an internet connection.') + '</div>'; });
    } };
  });

  /* ======================= Court ratings ======================= */
  const ratings = () => (OS.db.placeRatings = OS.db.placeRatings || {});
  OS.placeStars = (place) => { const r = ratings()[String(place || '').trim().toLowerCase()]; if (!r) return null; const v = Object.values(r); return v.length ? { avg: v.reduce((a, b) => a + b, 0) / v.length, n: v.length } : null; };
  api.ratePlace = (place, stars) => { const k = String(place || '').trim().toLowerCase(); if (!k) return; (ratings()[k] = ratings()[k] || {})[me().id] = stars; OS.save(); };
  const mp0 = OS.matchPage;
  OS.matchPage = (id) => {
    const r = mp0(id); if (!r || !r.html) return r; const m = api.match(id); const a = m && api.att(m, me().id);
    if (!m || !m.place || !api.isPast(m) || !a || a.answer !== 'in') return r;
    const mine = (ratings()[m.place.trim().toLowerCase()] || {})[me().id] || 0; const s = OS.placeStars(m.place);
    const card = '<div class="card" style="margin-top:12px"><div class="row between"><b>⭐ ' + t('Rate the court') + '</b><span class="tiny muted">' + (s ? s.avg.toFixed(1) + ' · ' + s.n + ' ' + t('ratings') : '') + '</span></div><div class="small muted ell">📍 ' + esc(m.place) + '</div><div class="row" style="gap:4px;margin-top:8px">' +
      [1, 2, 3, 4, 5].map((n) => '<button class="iconbtn" style="font-size:24px;color:' + (n <= mine ? '#FFC83D' : 'var(--muted)') + '" data-a="ratePlace" data-v="' + m.id + ':' + n + '" aria-label="' + n + ' stars">' + (n <= mine ? '★' : '☆') + '</button>').join('') + '</div></div>';
    return { html: r.html + card, after: r.after };
  };
  OS.reroute('/match/:id', (id) => OS.matchPage(id));
  OS.on('ratePlace', (v) => { const [mid, n] = v.split(':').map(Number); api.ratePlace(api.match(mid).place, n); OS.toast('⭐ ' + t('Thanks for rating')); OS.render(false); });
  // stars on the "recent places" chips of the match form
  const decorate = () => {
    const f = OS.$('form[data-f=saveMatch]'); if (!f || f.dataset.stars) return; f.dataset.stars = 1;
    const chips = f.place && f.place.parentElement.querySelector('.chips');
    if (chips) {
      const lb = document.createElement('div'); lb.className = 'tiny muted'; lb.style.margin = '6px 0 2px'; lb.textContent = t('Recent places — tap to reuse'); chips.before(lb);
      chips.querySelectorAll('.fchip').forEach((b) => { const nm = b.textContent; const s = OS.placeStars(nm); b.onclick = () => { f.place.value = nm; }; if (s) b.innerHTML = esc(nm) + ' <span style="color:#C9961A">★' + s.avg.toFixed(1) + '</span>'; });
    }
    if (f.mapUrl && !f.querySelector('[data-a=mapPick]')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ghost sm'; b.style.marginTop = '6px'; b.dataset.a = 'mapPick'; b.innerHTML = '🗺️ ' + esc(t('Pick on the map')); f.mapUrl.after(b); }
  };
  new MutationObserver(decorate).observe(document.body, { childList: true, subtree: true });

  /* ======================= Chat: video + older messages ======================= */
  const IDB = () => new Promise((res, rej) => { const r = indexedDB.open('omnisports-media', 1); r.onupgradeneeded = () => r.result.createObjectStore('m'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  OS.mediaPut = async (key, blob) => { const db = await IDB(); return new Promise((res, rej) => { const tx = db.transaction('m', 'readwrite'); tx.objectStore('m').put(blob, key); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); };
  OS.mediaGet = async (key) => { const db = await IDB(); return new Promise((res) => { const q = db.transaction('m').objectStore('m').get(key); q.onsuccess = () => res(q.result); q.onerror = () => res(null); }); };
  OS.sendVideo = (file, mid) => {
    if (!file) return;
    if (file.size > 40 * 1024 * 1024) return OS.toast(t('Video too large (max 40 MB).'), true);
    const v = document.createElement('video'); v.preload = 'metadata'; const url = URL.createObjectURL(file);
    v.onloadedmetadata = async () => {
      URL.revokeObjectURL(url);
      if (v.duration > 61) return OS.toast(t('Videos can be up to 60 seconds.'), true);
      const key = 'v' + OS.uid(); try { await OS.mediaPut(key, file); } catch (e) { return OS.toast(t('Could not save the video on this device.'), true); }
      api.send(g().id, mid, 'video', '', 'idb:' + key + ':' + Math.round(v.duration)); OS.render(false); window.scrollTo(0, document.body.scrollHeight);
    };
    v.onerror = () => { URL.revokeObjectURL(url); OS.toast(t('This video format is not supported.'), true); };
    v.src = url;
  };
  const sendImage0 = OS.sendImage;
  OS.sendImage = (file, mid) => (file && /^video\//.test(file.type) ? OS.sendVideo(file, mid) : sendImage0(file, mid));
  OS.chatLimit = 60;
  OS.on('chatOlder', () => { const y = document.body.scrollHeight - window.scrollY; OS.chatLimit += 60; OS._keepScroll = true; OS.render(false); OS._keepScroll = false; window.scrollTo(0, document.body.scrollHeight - y); });
  ['/chat', '/chat/:mid'].forEach((pat) => {
    const f0 = routeFn(pat);
    OS.reroute(pat, (mid) => {
      const r = f0(mid); const gr = g(); if (!gr || !r || !r.html) return r;
      const total = api.messages(gr.id, mid ? +mid : null).length;
      let html = r.html;
      if (total > OS.chatLimit) html = html.replace('<div class="chat" id="chatlist">', '<div class="chat" id="chatlist"><div class="center" style="margin:6px 0 10px"><button class="btn sm ghost" data-a="chatOlder">↑ ' + t('Load older messages') + ' (' + (total - OS.chatLimit) + ')</button></div>');
      return { html: html.replace('accept="image/*"', 'accept="image/*,video/*"'), after: (v) => {
        const sy = window.scrollY; r.after && r.after(v); if (OS._keepScroll) window.scrollTo(0, sy);
        OS.$$('video[data-media]', v).forEach(async (el) => { const b = await OS.mediaGet(el.dataset.media); if (b) el.src = URL.createObjectURL(b); else el.replaceWith(Object.assign(document.createElement('div'), { className: 'small muted', textContent: '🎬 ' + t('Video saved on the sender’s phone') })); });
      } };
    });
  });
})(window.OS);
