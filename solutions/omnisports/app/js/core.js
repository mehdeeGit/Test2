/* OmniSports core: utilities, catalogue, maths (split, Elo, KPI), storage and demo seed.
   Everything hangs off the global OS namespace so classic <script> tags work in the
   browser and inside the Android WebView without a build step. */
'use strict';
window.OS = window.OS || {};
(function (OS) {
  OS.VERSION = '1.0.0';
  OS.RELEASED = '2026-12-02';
  OS.OWNER_PHONE = '97455642274';
  OS.PUBLISHER = 'Auress Labs';
  OS.SIGNATURE_NUDGE = 'Hey, Hbibna, rigli rouhek 💸';

  /* ---------- small helpers ---------- */
  OS.$ = (s, r) => (r || document).querySelector(s);
  OS.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  OS.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  OS.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  OS.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  OS.sum = (a) => a.reduce((s, x) => s + x, 0);
  OS.now = () => Date.now();
  OS.DAY = 864e5;
  OS.HOUR = 36e5;

  OS.money = (cents, cur) => {
    const c = Math.round(cents || 0);
    const v = Math.abs(c) / 100;
    const s = v.toLocaleString('en-US', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 });
    return (c < 0 ? '−' : '') + (cur || 'QAR') + ' ' + s;
  };
  OS.toCents = (str) => Math.round(parseFloat(String(str).replace(',', '.')) * 100) || 0;

  OS.locale = () => ({ en: 'en-GB', ar: 'ar-u-nu-latn', fr: 'fr-FR', es: 'es-ES' }[OS.lang || 'en']); // western digits in Arabic on every phone (Android Chrome otherwise mixes ٠-٩ with the app's 0-9)
  OS.fmtDate = (ms, opt) => new Date(ms).toLocaleDateString(OS.locale(), opt || { weekday: 'short', day: 'numeric', month: 'short' });
  OS.fmtTime = (ms) => new Date(ms).toLocaleTimeString(OS.locale(), { hour: '2-digit', minute: '2-digit' });
  OS.fmtWhen = (ms) => OS.fmtDate(ms) + ' · ' + OS.fmtTime(ms);
  OS.ago = (ms) => {
    const d = (Date.now() - ms) / 1000;
    if (d < 60) return OS.t('just now');
    if (d < 3600) return Math.floor(d / 60) + ' min';
    if (d < 86400) return Math.floor(d / 3600) + ' h';
    return Math.floor(d / 86400) + ' d';
  };
  OS.countdown = (ms) => {
    let d = Math.max(0, ms - Date.now()) / 1000;
    const days = Math.floor(d / 86400); d -= days * 86400;
    const h = Math.floor(d / 3600); d -= h * 3600;
    const m = Math.floor(d / 60); const s = Math.floor(d - m * 60);
    return { days, h, m, s };
  };
  const WD = [['Sunday', 'Dimanche', 'Domingo', 'الأحد'], ['Monday', 'Lundi', 'Lunes', 'الاثنين'], ['Tuesday', 'Mardi', 'Martes', 'الثلاثاء'], ['Wednesday', 'Mercredi', 'Miércoles', 'الأربعاء'], ['Thursday', 'Jeudi', 'Jueves', 'الخميس'], ['Friday', 'Vendredi', 'Viernes', 'الجمعة'], ['Saturday', 'Samedi', 'Sábado', 'السبت']];
  OS.fixWeekday = (title, ms) => {
    if (!title || !ms) return title; const day = new Date(ms).getDay();
    for (const row of WD) for (let li = 0; li < row.length; li++) { const w = row[li]; const re = new RegExp('(^|[^\\p{L}])' + w + '(?=$|[^\\p{L}])', 'iu'); if (re.test(title)) { const rep = WD[day][li]; return title.replace(re, (all, pre) => pre + (w[0] === w[0].toUpperCase() ? rep : rep.toLowerCase())); } }
    return title;
  };
  OS.quarter = (ms) => { const d = new Date(ms); return { q: Math.floor(d.getMonth() / 3) + 1, y: d.getFullYear() }; };
  OS.quarterRange = (q, y) => [new Date(y, (q - 1) * 3, 1).getTime(), new Date(y, q * 3, 1).getTime()];
  OS.initials = (n) => String(n || '?').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  OS.hue = (id) => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  OS.haptic = (ms) => { try { if (window.OSNative && OSNative.vibrate) OSNative.vibrate(Array.isArray(ms) ? Math.max(...ms) : (ms || 12)); else if (navigator.vibrate) navigator.vibrate(ms || 12); } catch (e) {} };

  // Deterministic PRNG for the demo seed, so the demo looks the same everywhere.
  OS.rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

  OS.sha256 = async (txt) => {
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 5381; for (const c of txt) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return 'x' + h.toString(16);
  };

  /* ---------- activity catalogue (spec §9) ---------- */
  const A = (name, emoji, family) => ({ name, emoji, family });
  OS.ACTIVITIES = [
    A('Volleyball', '🏐', 'team'), A('Beach volleyball', '🏐', 'team'), A('Football', '⚽', 'team'), A('Futsal', '⚽', 'team'),
    A('Basketball', '🏀', 'team'), A('Handball', '🤾', 'team'), A('Cricket', '🏏', 'team'),
    A('Tennis', '🎾', 'racket'), A('Badminton', '🏸', 'racket'), A('Table tennis', '🏓', 'racket'), A('Squash', '🎾', 'racket'), A('Pickleball', '🏓', 'racket'),
    A('Padel', '🎾', 'padel'),
    A('Cycling', '🚴', 'endurance'), A('Running', '🏃', 'endurance'), A('Walking', '🚶', 'endurance'),
    A('Swimming', '🏊', 'swim'),
    A('Hiking', '🥾', 'outdoor'), A('Camping', '⛺', 'outdoor'), A('Desert trip', '🏜️', 'outdoor'), A('Expedition', '🧭', 'outdoor'),
    A('Group travel', '✈️', 'travel'), A('Umrah / Hajj', '🕋', 'travel'),
    A('Pétanque', '🎯', 'table'), A('Babyfoot', '⚽', 'table'), A('Billiards', '🎱', 'table'), A('Dominoes', '🁫', 'table'), A('Chess', '♟️', 'table'), A('Cards', '🃏', 'table'),
    // Adaptive / para sports (OmniSports Adaptive): ordinary activities with an "adaptive" tag for the filter
    Object.assign(A('Wheelchair basketball', '🏀', 'team'), { adaptive: true }), Object.assign(A('Boccia', '🔴', 'table'), { adaptive: true }),
    Object.assign(A('Goalball', '🔔', 'team'), { adaptive: true }), Object.assign(A('Walking football', '⚽', 'team'), { adaptive: true }),
    Object.assign(A('Unified football', '🤝', 'team'), { adaptive: true }),
    A('Other', '🏅', 'team'),
  ];
  OS.activity = (name) => OS.ACTIVITIES.find((a) => a.name.toLowerCase() === String(name || '').toLowerCase()) || { name: name || 'Other', emoji: '🏅', family: OS.familyByKeyword(name) };
  OS.familyByKeyword = (n) => {
    n = String(n || '').toLowerCase();
    if (/cycl|run|walk|bike/.test(n)) return 'endurance';
    if (/swim/.test(n)) return 'swim';
    if (/hik|camp|trek|desert/.test(n)) return 'outdoor';
    if (/travel|trip|umrah|hajj/.test(n)) return 'travel';
    if (/chess|billiard|domino|card|p[ée]tanque|babyfoot|boccia/.test(n)) return 'table';
    if (/padel/.test(n)) return 'padel';
    if (/tennis|badminton|squash/.test(n)) return 'racket';
    return 'team';
  };
  OS.family = (activity) => OS.activity(activity).family;
  OS.hasTeams = (activity) => ['team', 'racket', 'padel', 'table'].includes(OS.family(activity));
  // MOTM / Player of the Match for every team sport (football, cricket, basketball, volleyball, handball…)
  OS.hasMotm = (activity) => OS.family(activity) === 'team' && !/^other$/i.test(activity || '') && !/american/i.test(activity || '');
  // how long an event lasts, so a T20 isn't "finished" (and MOTM voting doesn't open) mid-innings
  OS.CRICKET_FORMATS = { 'T10': 120, 'T20': 210, 'Tape-ball (8 overs)': 120, '40 overs': 330, '50 overs': 420 };
  OS.defaultDuration = (activity, details) => {
    if (/cricket/i.test(activity || '')) return OS.CRICKET_FORMATS[(details || {}).format] || 210;
    const f = OS.family(activity);
    return { endurance: 180, swim: 90, outdoor: 360, travel: 1440, table: 120, padel: 90, racket: 90 }[f] || 120;
  };
  OS.eventNoun = (activity) => ({ team: 'match', racket: 'match', padel: 'match', table: 'game', endurance: /run/i.test(activity) ? 'run' : /walk/i.test(activity) ? 'walk' : 'ride', swim: 'swim', outdoor: /camp/i.test(activity) ? 'camp' : /exped/i.test(activity) ? 'expedition' : 'hike', travel: 'trip' }[OS.family(activity)] || 'match');
  OS.defaultTitle = (activity) => {
    const f = OS.family(activity);
    if (f === 'endurance') return 'Group ' + OS.eventNoun(activity);
    if (f === 'outdoor' || f === 'travel') return activity;
    return activity + ' ' + OS.eventNoun(activity);
  };

  /* ---------- exact cost split (spec §8.4) ---------- */
  OS.split = (total, ids) => {
    const out = {};
    const s = ids.slice().sort((a, b) => (a > b ? 1 : a < b ? -1 : 0));
    const n = s.length; if (!n) return out;
    const base = Math.floor(total / n); const rem = total - base * n;
    s.forEach((id, i) => { out[id] = base + (i < rem ? 1 : 0); });
    return out;
  };

  /* ---------- Elo ---------- */
  OS.ELO_START = 1000;
  OS.ROLES = [['', 'Any position'], ['GK', 'Goalkeeper'], ['DEF', 'Defender'], ['MID', 'Midfielder'], ['FWD', 'Forward'], ['WK', 'Wicket-keeper'], ['BAT', 'Batter'], ['BOWL', 'Bowler'], ['AR', 'All-rounder'], ['SET', 'Setter'], ['GUARD', 'Guard'], ['BIG', 'Forward / centre']];
  OS.isKeeperRole = (r) => r === 'GK' || r === 'WK';
  OS.ELO_K = 32; OS.ELO_K_NEW = 48; OS.ELO_PROVISIONAL = 5;
  // bigger wins move ratings more: 1 for a one-goal game, 1.5 for two, then (11+d)/8, capped at 2
  OS.marginFactor = (d) => (d <= 1 ? 1 : d === 2 ? 1.5 : Math.min(2, (11 + d) / 8));
  OS.expected = (ra, rb) => 1 / (1 + Math.pow(10, (rb - ra) / 400));
  OS.avg = (arr) => (arr.length ? OS.sum(arr) / arr.length : 0);

  /* ---------- defaults (spec §11) ---------- */
  OS.PDEF = { played: 0, won: 3, drawn: 1, motm: 1, yellow: -1, red: -2, noshow: -1 }; // the table rewards winning, not just turning up
  OS.KDEF = { attendance: 75, reliability: 95, motm: 1, yellow: 0, payments: 100 };
  OS.tier = (score) => (score >= 85 ? { name: 'Legend', icon: '🏆', k: 'legend' } : score >= 70 ? { name: 'Star', icon: '⭐', k: 'star' } : score >= 50 ? { name: 'Regular', icon: '💪', k: 'regular' } : { name: 'Rookie', icon: '🌱', k: 'rookie' });
  OS.seniority = (n) => (n >= 50 ? 'Legend' : n >= 25 ? 'Veteran' : n >= 8 ? 'Regular' : 'Rookie');

  /* ---------- countries (pinned first) ---------- */
  OS.COUNTRIES = [
    ['QA', 'Qatar', '974', 8, '🇶🇦'], ['DZ', 'Algeria', '213', 9, '🇩🇿'], ['FR', 'France', '33', 9, '🇫🇷'], ['SA', 'Saudi Arabia', '966', 9, '🇸🇦'], ['AE', 'United Arab Emirates', '971', 9, '🇦🇪'],
    ['BH', 'Bahrain', '973', 8, '🇧🇭'], ['BE', 'Belgium', '32', 9, '🇧🇪'], ['CA', 'Canada', '1', 10, '🇨🇦'], ['DE', 'Germany', '49', 11, '🇩🇪'], ['EG', 'Egypt', '20', 10, '🇪🇬'], ['ES', 'Spain', '34', 9, '🇪🇸'],
    ['GB', 'United Kingdom', '44', 10, '🇬🇧'], ['IT', 'Italy', '39', 10, '🇮🇹'], ['JO', 'Jordan', '962', 9, '🇯🇴'], ['KW', 'Kuwait', '965', 8, '🇰🇼'], ['LB', 'Lebanon', '961', 8, '🇱🇧'],
    ['MA', 'Morocco', '212', 9, '🇲🇦'], ['OM', 'Oman', '968', 8, '🇴🇲'], ['TN', 'Tunisia', '216', 8, '🇹🇳'], ['TR', 'Türkiye', '90', 10, '🇹🇷'], ['US', 'United States', '1', 10, '🇺🇸'],
    ['IN', 'India', '91', 10, '🇮🇳'], ['PK', 'Pakistan', '92', 10, '🇵🇰'], ['LK', 'Sri Lanka', '94', 9, '🇱🇰'], ['BD', 'Bangladesh', '880', 10, '🇧🇩'], ['NP', 'Nepal', '977', 10, '🇳🇵'], ['PH', 'Philippines', '63', 10, '🇵🇭'],
  ];
  // keep the first five pinned, sort the rest by name
  OS.COUNTRIES = OS.COUNTRIES.slice(0, 5).concat(OS.COUNTRIES.slice(5).sort((a, b) => a[1].localeCompare(b[1])));
  OS.countryOfPhone = (phone) => {
    const p = String(phone || '');
    const sorted = OS.COUNTRIES.slice().sort((a, b) => b[2].length - a[2].length);
    return (sorted.find((c) => p.startsWith(c[2])) || [])[0] || null;
  };

  /* ---------- storage ---------- */
  const KEY = 'omnisports.db.v1';
  // ?embed (landing-page demo) keeps its own sandboxed copy so it never signs a visitor into the real app
  OS.embed = /[?&]embed\b/.test(location.search);
  // smooth scrolling only for people who have not asked their device for reduced motion
  OS.scrollMode = () => (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
  const sk = (k) => (OS.embed ? 'embed:' : '') + k;
  OS.lsGet = (k, d) => { try { const v = localStorage.getItem(sk(k)); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  OS.lsSet = (k, v) => { try { localStorage.setItem(sk(k), JSON.stringify(v)); return true; } catch (e) { return false; } };
  OS.lsDel = (k) => { try { localStorage.removeItem(sk(k)); } catch (e) {} };
  OS.load = async () => {
    OS.db = OS.lsGet(KEY, null);
    if (!OS.db || !OS.db.v) { OS.db = await OS.seed(); OS.save(); }
    return OS.db;
  };
  let saveTimer = null;
  OS.save = () => {
    if (OS.api && OS.api.bust) OS.api.bust();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { if (!OS.lsSet(KEY, OS.db)) console.warn('OmniSports: storage full or blocked'); }, 60);
  };
  OS.resetDemo = async () => { OS.lsDel(KEY); OS.lsDel('omnisports.session'); OS.db = await OS.seed(); OS.lsSet(KEY, OS.db); };

  /* ---------- demo seed ---------- */
  OS.seed = async () => {
    const r = OS.rng(20261202);
    const pick = (arr) => arr[Math.floor(r() * arr.length)];
    const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const pin = await OS.sha256('omni:1234');
    const names = ['Sami Haddad', 'Karim Belaid', 'Yanis Ouali', 'Omar Al-Kuwari', 'Lucas Moreau', 'Rayan Benali', 'Adam Cherif', 'Nassim Rahmani', 'Hamza Saidi', 'Théo Martin', 'Ilyes Kaci', 'Malik Diallo', 'Sofiane Amrani', 'Leo García'];
    const emojis = ['😎', '🦅', '⚡', '🦁', '🐺', '🔥', '🎯', '🧊', '🚀', '🌊', '🐉', '🦊', '🎩', '🌟'];
    const db = {
      v: 1, seq: 100, players: [], groups: [], members: [], matches: [], cards: [], motm: [], wallet: [], messages: [],
      predictions: [], polls: [], clubs: [], clubMembers: [], clubGroups: [], records: [], tournaments: [], notifications: [], plans: [], pins: [],
      config: { userCap: 500 }, activity: [],
    };
    const now = Date.now();
    names.forEach((n, i) => db.players.push({ id: i + 1, name: n, phone: '9745000' + String(1000 + i).slice(-4), pinHash: pin, emoji: emojis[i], createdAt: now - (300 - i * 9) * OS.DAY, approved: true, prefs: {}, lastSeen: now - i * OS.HOUR }));
    db.players.push({ id: 15, name: 'Nadir (guest)', phone: '', pinHash: null, emoji: '🎈', createdAt: now - 20 * OS.DAY, approved: true, prefs: {}, guest: true });

    db.groups.push({ id: 1, name: 'Omni FC', activity: 'Football', emoji: '⚽', maxPlayers: 14, currency: 'QAR', color: '#00C27A', clubName: 'Omni FC', carryDebt: true, targets: { pts: { ...OS.PDEF }, elo: true, kpi: { ...OS.KDEF }, maxYellow: 4 }, createdBy: 1, createdAt: now - 300 * OS.DAY, publicOn: true, country: 'QA', warmup: [] });
    db.groups.push({ id: 2, name: 'Sunrise Runners', activity: 'Running', emoji: '🏃', maxPlayers: 0, currency: 'QAR', color: '#FF8A3D', carryDebt: false, targets: { pts: { ...OS.PDEF }, elo: false, kpi: { ...OS.KDEF } }, createdBy: 1, createdAt: now - 200 * OS.DAY, publicOn: true, country: 'QA', warmup: [] });
    db.groups.push({ id: 3, name: 'Padel Pack', activity: 'Padel', emoji: '🎾', maxPlayers: 4, currency: 'QAR', color: '#4C6FFF', carryDebt: false, targets: { pts: { ...OS.PDEF }, elo: true, kpi: { ...OS.KDEF } }, createdBy: 2, createdAt: now - 120 * OS.DAY, publicOn: false, country: 'QA', warmup: [] });
    for (let i = 1; i <= 14; i++) db.members.push({ groupId: 1, playerId: i, isAdmin: i === 1 || i === 2, isGuest: false, active: true, yellow: 0, avail: i === 9 ? 'injured' : i === 13 ? 'travelling' : 'available', adminHidden: false, addedAt: now - (300 - i * 9) * OS.DAY });
    db.members.push({ groupId: 1, playerId: 15, isAdmin: false, isGuest: true, active: true, yellow: 0, avail: 'available', addedAt: now - 20 * OS.DAY });
    [1, 3, 5, 7, 9, 11].forEach((p) => db.members.push({ groupId: 2, playerId: p, isAdmin: p === 1, isGuest: false, active: true, yellow: 0, avail: 'available', addedAt: now - 200 * OS.DAY }));
    [1, 2, 4, 6].forEach((p) => db.members.push({ groupId: 3, playerId: p, isAdmin: p === 2, isGuest: false, active: true, yellow: 0, avail: 'available', addedAt: now - 120 * OS.DAY }));

    const mk = (o) => { const m = Object.assign({ id: ++db.seq, title: '', activity: 'Football', groupId: 1, startsAt: now, place: '', mapUrl: '', lat: null, lng: null, maxPlayers: 14, selfEnrol: true, closeH: 2, lateDropPays: true, repeatWeekly: false, teamA: [], teamB: [], teamsLocked: false, scoreA: null, scoreB: null, scoreAt: null, lineup: null, guestSplit: false, details: {}, live: null, banned: [], collectorId: 1, costs: [], att: [], bring: [], carpool: [], createdAt: now }, o); m.title = OS.fixWeekday(m.title, m.startsAt); db.matches.push(m); return m; };
    const attOf = (pid, extra) => Object.assign({ playerId: pid, answer: 'in', team: null, seq: 0, isGuest: false, isSub: false, dropped: false, status: 'pending', amountPaid: 0, noShow: false, sponsorId: null, result: null, warm: false, at: now }, extra || {});

    // ---- Omni FC: 10 finished weekly matches ----
    const place = 'Aspire Dome · Pitch 3';
    for (let w = 10; w >= 1; w--) {
      let t = new Date(now - w * 7 * OS.DAY); t.setHours(20, 0, 0, 0);
      if (w === 1) t = new Date(now - 22 * OS.HOUR);
      const pool = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]).slice(0, 12);
      if (!pool.includes(1) && w % 4 !== 0) pool[0] = 1;
      const a = pool.slice(0, 6), b = pool.slice(6);
      let sa = Math.floor(r() * 6), sb = Math.floor(r() * 6);
      const m = mk({ title: 'Thursday Night Football', startsAt: t.getTime(), place, lat: 25.2634, lng: 51.4479, mapUrl: 'https://maps.google.com/?q=25.2634,51.4479', teamA: a, teamB: b, scoreA: sa, scoreB: sb, scoreAt: t.getTime() + 1.6 * OS.HOUR, teamsLocked: true, repeatWeekly: w === 1 });
      m.costs.push({ id: OS.uid(), category: 'Court / field hire', descr: 'Pitch 3 · 90 min', amount: 60000 });
      m.costs.push({ id: OS.uid(), category: 'Water', descr: '2 crates', amount: 3700 });
      pool.forEach((p, i) => m.att.push(attOf(p, { team: a.includes(p) ? 'A' : 'B', seq: i + 1, status: w > 1 || [1, 2, 4, 6, 8, 10].includes(p) ? 'paid' : (p === 5 ? 'reported' : 'pending') })));
      if (w === 3) { m.att.push(attOf(15, { isGuest: true, sponsorId: 4, team: null, status: 'paid' })); }
      if (w === 6) m.att.find((x) => x.playerId === pool[11]).noShow = true;
      // MOTM votes
      pool.forEach((v) => { if (w === 1 && v === 1) return; const cand = pool.filter((x) => x !== v); const winnerSide = sa >= sb ? a : b; const choice = r() < 0.6 ? winnerSide[Math.floor(r() * 3)] : pick(cand); if (choice !== v) db.motm.push({ matchId: m.id, voterId: v, playerId: choice, at: m.scoreAt + OS.HOUR }); });
      if (w === 4) db.cards.push({ id: OS.uid(), groupId: 1, playerId: 7, matchId: m.id, kind: 'yellow', note: 'Late tackle', at: m.startsAt });
      if (w === 2) db.cards.push({ id: OS.uid(), groupId: 1, playerId: 3, matchId: m.id, kind: 'fair', note: 'Helped the injured keeper', at: m.startsAt });
      if (w === 7) db.cards.push({ id: OS.uid(), groupId: 1, playerId: 11, matchId: m.id, kind: 'yellow', note: 'Dissent', at: m.startsAt });
      if (w === 5) db.cards.push({ id: OS.uid(), groupId: 1, playerId: 1, matchId: m.id, kind: 'fair', note: 'Fair play captain', at: m.startsAt });
      // predictions on the last few
      if (w <= 3) [1, 2, 3, 6, 8].forEach((p) => db.predictions.push({ matchId: m.id, playerId: p, a: Math.floor(r() * 5), b: Math.floor(r() * 5), at: t.getTime() - OS.DAY }));
    }
    db.players.find((p) => p.id === 7).yellowNote = true;
    // ---- next Omni FC match, in 2 days ----
    const nx = new Date(now + 2 * OS.DAY); nx.setHours(20, 0, 0, 0);
    const next = mk({ title: 'Thursday Night Football', startsAt: nx.getTime(), place, lat: 25.2634, lng: 51.4479, mapUrl: 'https://maps.google.com/?q=25.2634,51.4479', repeatWeekly: true, closeH: 3 });
    next.costs.push({ id: OS.uid(), category: 'Court / field hire', descr: 'Pitch 3 · 90 min', amount: 60000 });
    [2, 3, 4, 5, 6, 7, 8, 10, 11, 12].forEach((p, i) => next.att.push(attOf(p, { seq: i + 1, team: i % 2 ? 'B' : 'A', at: now - (10 - i) * OS.HOUR })));
    next.att.push(attOf(14, { answer: 'maybe', seq: 11 }));
    next.att.push(attOf(13, { answer: 'absent', seq: 12 }));
    next.bring.push({ id: OS.uid(), item: 'Match ball', playerId: 2 }, { id: OS.uid(), item: 'Bibs (2 colours)', playerId: null }, { id: OS.uid(), item: 'First-aid kit', playerId: null });
    next.carpool.push({ driverId: 4, from: 'West Bay', seats: 3, riders: [10] });
    [2, 5, 8].forEach((p) => db.predictions.push({ matchId: next.id, playerId: p, a: 1 + (p % 3), b: p % 2, at: now - OS.HOUR * p }));

    // ---- Sunrise Runners ----
    for (let w = 6; w >= 1; w--) {
      const t = new Date(now - w * 7 * OS.DAY + OS.DAY); t.setHours(5, 30, 0, 0);
      const m = mk({ groupId: 2, activity: 'Running', title: 'Corniche sunrise run', startsAt: t.getTime(), place: 'Doha Corniche · Sheraton Park', maxPlayers: 0, collectorId: 1, details: { type: 'Road', distance: 10, pace: 'B', start: 'Sheraton Park gate' } });
      [1, 3, 5, 7, 9, 11].forEach((p) => { if (r() < 0.8 || p === 1) { const km = +(8 + r() * 6).toFixed(1); m.att.push(attOf(p, { status: 'paid', result: { km, min: Math.round(km * (5 + r() * 1.5)), elev: Math.round(20 + r() * 40) } })); } });
    }
    const nr = new Date(now + 3 * OS.DAY); nr.setHours(5, 30, 0, 0);
    const nextRun = mk({ groupId: 2, activity: 'Running', title: 'Corniche sunrise run', startsAt: nr.getTime(), place: 'Doha Corniche · Sheraton Park', maxPlayers: 0, details: { type: 'Road', distance: 12, pace: 'B', start: 'Sheraton Park gate', cafe: 'Flat White, MIA Park' } });
    [1, 3, 5].forEach((p, i) => nextRun.att.push(attOf(p, { seq: i + 1 })));

    // ---- Padel Pack ----
    for (let w = 5; w >= 1; w--) {
      const t = new Date(now - w * 5 * OS.DAY); t.setHours(21, 0, 0, 0);
      const sa = r() < 0.5 ? 2 : 1;
      const m = mk({ groupId: 3, activity: 'Padel', title: 'Padel night', startsAt: t.getTime(), place: 'Padel Up · Lusail', maxPlayers: 4, teamA: [1, 2], teamB: [4, 6], scoreA: sa, scoreB: 3 - sa, scoreAt: t.getTime() + OS.HOUR * 1.5, collectorId: 2, details: { type: 'Competitive', level: '3–4', booked: true } });
      m.costs.push({ id: OS.uid(), category: 'Court / field hire', descr: '90 min court', amount: 24000 });
      [1, 2, 4, 6].forEach((p) => m.att.push(attOf(p, { team: [1, 2].includes(p) ? 'A' : 'B', status: 'paid' })));
    }

    // ---- wallet ----
    db.wallet.push({ id: OS.uid(), groupId: 1, playerId: 1, kind: 'topup', amount: 20000, collectorId: 1, note: 'Cash to Sami', status: 'confirmed', at: now - 40 * OS.DAY });
    db.wallet.push({ id: OS.uid(), groupId: 1, playerId: 3, kind: 'topup', amount: 15000, collectorId: 2, note: 'Bank transfer', status: 'confirmed', at: now - 22 * OS.DAY });
    db.wallet.push({ id: OS.uid(), groupId: 1, playerId: 7, kind: 'topup', amount: 10000, collectorId: 1, note: 'Cash', status: 'pending', at: now - 2 * OS.HOUR });

    // ---- chat ----
    const msgs = [
      [2, 'Pitch 3 is booked for Thursday 🔥', 30], [4, 'In! Bringing my cousin next time if there is space', 28], [6, 'Who has the bibs?', 26],
      [1, '@Karim Belaid has them, I think', 25], [5, 'Last week was a classic. That volley from Yanis 🚀', 20], [3, 'Thanks bro 😅 lucky one', 19],
      [8, 'Can someone share the line-up picture?', 8], [2, 'Teams drop tomorrow night. Vote for your predictions!', 4],
    ];
    msgs.forEach(([p, body, h], i) => db.messages.push({ id: ++db.seq, groupId: 1, matchId: null, senderId: p, kind: 'text', body, replyTo: null, media: null, reactions: i === 4 ? { '🔥': [1, 3, 7], '👏': [2] } : i === 0 ? { '🙌': [4, 5] } : {}, pinned: i === 0, deleted: false, at: now - h * OS.HOUR }));
    db.messages.push({ id: ++db.seq, groupId: 1, matchId: null, senderId: 0, kind: 'system', body: '⬆️ Leo García moved from the waiting list to Team B.', at: now - 3 * OS.HOUR, reactions: {} });
    db.messages.push({ id: ++db.seq, groupId: 2, matchId: null, senderId: 3, kind: 'text', body: 'New PB on Saturday! 47:12 for 10 km 🏃‍♂️', at: now - 50 * OS.HOUR, reactions: { '🔥': [1, 5] } });

    // ---- polls ----
    db.polls.push({ id: ++db.seq, groupId: 1, matchId: null, q: 'New kit colour for next season?', opts: ['Emerald & gold', 'Midnight black', 'Desert sand'], multi: false, closesAt: now + 4 * OS.DAY, closed: false, createdBy: 2, at: now - OS.DAY, votes: [{ playerId: 2, opt: 0 }, { playerId: 3, opt: 0 }, { playerId: 5, opt: 1 }, { playerId: 8, opt: 0 }, { playerId: 10, opt: 2 }] });

    // ---- club ----
    db.clubs.push({ id: 1, name: 'Omni Athletic Club', emoji: '🏟️', sports: ['Football', 'Running', 'Padel'], country: 'QA', createdBy: 1, createdAt: now - 90 * OS.DAY, inviteCode: 'OMNI-7Q4K' });
    [1, 2, 3, 4, 5, 6, 7, 9, 11].forEach((p) => db.clubMembers.push({ clubId: 1, playerId: p, isAdmin: p === 1, addedAt: now - 80 * OS.DAY }));
    db.clubGroups.push({ clubId: 1, groupId: 1 }, { clubId: 1, groupId: 2 });
    [[1, 'Running', 12.4, 61], [3, 'Running', 10, 47], [5, 'Cycling', 42, 88], [1, 'Cycling', 55, 115], [9, 'Swimming', 1.5, 38], [7, 'Running', 8.2, 44], [11, 'Running', 15.1, 79], [3, 'Cycling', 30, 66]].forEach(([p, s, km, min], i) =>
      db.records.push({ id: ++db.seq, clubId: 1, playerId: p, sport: s, at: now - (i * 3 + 1) * OS.DAY, km, min, goals: null, note: '', source: i % 3 === 0 ? 'strava' : 'manual', addedBy: p }));

    // ---- tournament ----
    db.tournaments.push({ id: ++db.seq, groupId: 1, name: 'Ramadan Night Cup', format: 'roundrobin', createdBy: 1, at: now - 6 * OS.DAY,
      teams: [{ n: 'Falcons', c: '#00C27A' }, { n: 'Oryx', c: '#FFC83D' }, { n: 'Dunes', c: '#FF8A3D' }, { n: 'Pearls', c: '#4C6FFF' }],
      games: [[0, 1, 3, 1], [2, 3, 2, 2], [0, 2, 1, 0], [1, 3, null, null], [0, 3, null, null], [1, 2, null, null]].map(([a, b, sa, sb], i) => ({ id: i, round: Math.floor(i / 2) + 1, a, b, sa, sb })) });

    // ---- training plan ----
    db.plans.push({ id: ++db.seq, groupId: 1, title: 'Pre-season engine', info: '3 weeks · 2 sessions per week', fam: 'team', sessions: ['Dynamic warm-up + 6×200 m strides', 'Agility ladder + small-sided 4v4', 'Hamstring & hip mobility circuit', 'Interval shuttles 10×30 s', 'Recovery: foam roll + yoga flow', 'Finishing drills + match play'], archived: false, createdBy: 1, at: now - 10 * OS.DAY, done: [{ idx: 0, playerId: 1 }, { idx: 1, playerId: 1 }, { idx: 0, playerId: 3 }] });

    db.notifications.push({ id: ++db.seq, playerId: 1, groupId: 1, matchId: next.id, kind: 'created', title: 'New match', body: 'Thursday Night Football · ' + OS.fmtWhen(next.startsAt), at: now - 30 * OS.HOUR, read: false });
    db.pins.push({ id: ++db.seq, groupId: 1, url: 'https://www.google.com/maps/search/football+pitch+doha', title: 'Pitches near Doha', note: 'Backup venues', createdBy: 1, at: now - 12 * OS.DAY });
    return db;
  };
})(window.OS);
