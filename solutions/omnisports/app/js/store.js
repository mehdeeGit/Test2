/* OmniSports domain logic. Mirrors the server RPCs (os_* in supabase/migrations) so the
   local-first store can be swapped for the Supabase adapter without touching screens.
   Errors are thrown as plain readable sentences and shown to the user as-is. */
'use strict';
(function (OS) {
  const fail = (msg) => { throw new Error(msg); };
  const D = () => OS.db;
  const api = (OS.api = {});

  /* ================= auth & profile ================= */
  api.session = () => OS.lsGet('omnisports.session', null);
  api.me = () => { const s = api.session(); return s ? D().players.find((p) => p.id === s.playerId && !p.deleted) || null : null; };
  api.player = (id) => D().players.find((p) => p.id === id) || { id, name: 'Unknown', emoji: '❔' };
  api.normPhone = (dial, num) => (String(dial || '') + String(num || '').replace(/\D/g, '').replace(/^0+/, ''));
  api.isOwner = (p) => !!p && p.phone === OS.OWNER_PHONE;

  api.register = async ({ name, phone, pin, pin2, email }) => {
    name = String(name || '').trim();
    if (name.length < 2) fail('Please enter your full name.');
    if (!/^\d{8,15}$/.test(phone)) fail('Please enter a valid mobile number (8–15 digits).');
    if (!/^\d{4,8}$/.test(pin)) fail('Your PIN must be 4 to 8 digits.');
    if (pin !== pin2) fail('The two PINs do not match.');
    let p = D().players.find((x) => x.phone === phone && !x.deleted);
    if (p && p.pinHash) fail('This number is already registered. Please sign in.');
    const approvedCount = D().players.filter((x) => x.approved && x.pinHash && !x.deleted && x.phone !== OS.OWNER_PHONE).length;
    const approved = phone === OS.OWNER_PHONE || approvedCount < D().config.userCap;
    if (!p) { p = { id: ++D().seq, createdAt: Date.now(), emoji: '🙂', prefs: {} }; D().players.push(p); }
    Object.assign(p, { name, phone, email: email || p.email || '', pinHash: await OS.sha256('omni:' + pin), approved, registeredAt: Date.now() });
    if (!approved) p.requestCode = String(100000 + Math.floor(Math.random() * 900000));
    OS.save();
    if (approved) OS.lsSet('omnisports.session', { playerId: p.id, token: OS.uid() });
    api.log('register');
    return p;
  };
  api.login = async (phone, pin) => {
    const p = D().players.find((x) => x.phone === phone && !x.deleted);
    if (!p || !p.pinHash) fail('This number is not registered yet. Tap “Create account”.');
    if (p.pinHash !== (await OS.sha256('omni:' + pin))) fail('Wrong PIN. Please try again.');
    if (!p.approved) fail('Your account is waiting for approval. Request code: ' + p.requestCode);
    OS.lsSet('omnisports.session', { playerId: p.id, token: OS.uid() });
    OS.lsSet('omnisports.lastPhone', phone);
    p.lastSeen = Date.now(); OS.save(); api.log('login');
    return p;
  };
  api.logout = () => { OS.lsDel('omnisports.session'); OS.lsDel('omnisports.next'); OS._loggedOut = true; };
  api.pinHelp = (phone) => {
    const p = D().players.find((x) => x.phone === phone);
    const g = p && api.groupsOf(p.id)[0];
    const adm = g && D().members.find((m) => m.groupId === g.id && m.isAdmin && !m.adminHidden && m.playerId !== p.id);
    return adm ? api.player(adm.playerId) : D().players.find((x) => x.phone === OS.OWNER_PHONE) || null;
  };
  api.updateProfile = (patch) => { const me = api.me(); Object.assign(me, patch); OS.save(); };
  api.setPrefs = (patch) => { const me = api.me(); if (!me) return; me.prefs = Object.assign({}, me.prefs, patch); OS.save(); };
  api.deleteAccount = () => {
    const me = api.me(); if (!me) return;
    if (api.isOwner(me)) fail('The owner account can’t be deleted.');
    D().messages.forEach((m) => { if (m.senderId === me.id) { m.body = '(deleted)'; m.media = null; } });
    D().members = D().members.filter((m) => m.playerId !== me.id);
    D().clubMembers = D().clubMembers.filter((m) => m.playerId !== me.id);
    D().notifications = D().notifications.filter((n) => n.playerId !== me.id);
    D().matches.forEach((m) => m.att.forEach((a) => { if (a.playerId === me.id) a.result = null; }));
    Object.assign(me, { name: 'Deleted player', phone: '', email: '', pinHash: null, photo: null, deleted: true, emoji: '👤' });
    OS.save(); api.logout();
  };
  api.log = (kind, detail) => { D().activity.push({ kind, detail: detail || '', playerId: (api.session() || {}).playerId || null, at: Date.now() }); if (D().activity.length > 800) D().activity.splice(0, 200); };

  /* ================= groups & members ================= */
  api.group = (id) => D().groups.find((g) => g.id === id);
  api.groupsOf = (pid) => D().groups.filter((g) => !g.deleted && D().members.some((m) => m.groupId === g.id && m.playerId === pid && m.active));
  api.members = (gid) => D().members.filter((m) => m.groupId === gid && m.active).map((m) => Object.assign({}, m, { p: api.player(m.playerId) }));
  api.member = (gid, pid) => D().members.find((m) => m.groupId === gid && m.playerId === pid && m.active);
  api.isAdmin = (gid, pid) => { const p = api.player(pid); if (api.isOwner(p)) return true; const m = api.member(gid, pid); return !!(m && m.isAdmin); };
  api.amAdmin = (gid) => { const me = api.me(); return !!me && api.isAdmin(gid, me.id); };
  const needAdmin = (gid) => { if (!api.amAdmin(gid)) fail('Only a group admin can do this.'); };
  api.saveGroup = (o) => {
    const me = api.me(); o = Object.assign({}, o); if (!o.id) delete o.id;
    if (!o.name || o.name.trim().length < 2) fail('Please give your group a name.');
    let g = o.id && api.group(o.id);
    if (g) { needAdmin(g.id); Object.assign(g, o); }
    else {
      g = Object.assign({ id: ++D().seq, emoji: OS.activity(o.activity).emoji, currency: 'QAR', maxPlayers: 0, color: '#00C27A', carryDebt: true, targets: { pts: { ...OS.PDEF }, elo: true, kpi: { ...OS.KDEF }, maxYellow: 4 }, createdBy: me.id, createdAt: Date.now(), warmup: [] }, o);
      D().groups.push(g);
      D().members.push({ groupId: g.id, playerId: me.id, isAdmin: true, isGuest: false, active: true, yellow: 0, avail: 'available', addedAt: Date.now() });
    }
    OS.save(); return g;
  };
  // group invite links (#/join/<code>): anyone with the link joins as a member after signing in
  api.groupCode = (gid) => { const g = api.group(gid); if (!g.inviteCode) { g.inviteCode = 'G' + Math.random().toString(36).slice(2, 8).toUpperCase(); OS.save(); } return g.inviteCode; };
  api.joinByCode = (code) => {
    const me = api.me(); const c = String(code || '').trim().toUpperCase();
    const g = D().groups.find((x) => !x.deleted && x.inviteCode === c);
    if (!g) fail('This invite link is no longer valid. Ask your admin for a new one.');
    let m = D().members.find((x) => x.groupId === g.id && x.playerId === me.id);
    if (!m) { m = { groupId: g.id, playerId: me.id, isAdmin: false, isGuest: false, active: true, yellow: 0, avail: 'available', addedAt: Date.now() }; D().members.push(m); api.log('join', g.id); }
    m.active = true; OS.save(); return g;
  };
  api.deleteGroup = (gid) => { needAdmin(gid); api.group(gid).deleted = true; OS.save(); };
  api.saveMember = (gid, o) => {
    needAdmin(gid);
    const phone = String(o.phone || '').replace(/\D/g, '');
    if (!o.name || o.name.trim().length < 2) fail('Please enter the member’s name.');
    let p = o.playerId ? api.player(o.playerId) : phone ? D().players.find((x) => x.phone === phone && !x.deleted) : null;
    if (!p || !p.id || p.name === 'Unknown') { p = { id: ++D().seq, name: o.name.trim(), phone, emoji: '🙂', createdAt: Date.now(), approved: true, prefs: {}, pinHash: null }; D().players.push(p); }
    else if (!p.pinHash) { p.name = o.name.trim(); if (phone) p.phone = phone; }
    let m = D().members.find((x) => x.groupId === gid && x.playerId === p.id);
    if (!m) { m = { groupId: gid, playerId: p.id, isAdmin: false, isGuest: false, active: true, yellow: 0, avail: 'available', addedAt: Date.now() }; D().members.push(m); }
    m.active = true; m.isGuest = !!o.guest; if (o.admin != null) m.isAdmin = !!o.admin; if (o.role != null) m.role = o.role;
    OS.save(); return p;
  };
  api.removeMember = (gid, pid) => { needAdmin(gid); const m = api.member(gid, pid); if (m) m.active = false; OS.save(); };
  api.resetPin = (gid, pid) => { needAdmin(gid); const p = api.player(pid); p.pinHash = null; OS.save(); };
  api.setAvail = (gid, status) => { const m = api.member(gid, api.me().id); m.avail = status === 'travel' ? 'travelling' : status; OS.save(); };
  api.setAdminHidden = (gid, hidden) => { const m = api.member(gid, api.me().id); if (!m || !m.isAdmin) fail('Only admins can hide themselves.'); m.adminHidden = !!hidden; OS.save(); };

  /* ================= matches ================= */
  api.match = (id) => D().matches.find((m) => m.id === +id);
  api.matches = (gid) => D().matches.filter((m) => m.groupId === gid && !m.deleted);
  api.dur = (m) => (m.durationMin || OS.defaultDuration(m.activity, m.details)) * 60000;
  api.isPast = (m) => m.startsAt + api.dur(m) < Date.now() || m.scoreA != null;
  api.isFinished = (m) => (OS.hasTeams(m.activity) ? m.scoreA != null : m.startsAt + api.dur(m) < Date.now());
  api.upcoming = (gid) => api.matches(gid).filter((m) => !api.isPast(m)).sort((a, b) => a.startsAt - b.startsAt);
  api.past = (gid) => api.matches(gid).filter((m) => api.isPast(m)).sort((a, b) => b.startsAt - a.startsAt);
  api.nextMatch = (gid) => api.upcoming(gid)[0] || null;
  api.att = (m, pid) => m.att.find((a) => a.playerId === pid);
  api.inList = (m) => m.att.filter((a) => a.answer === 'in' && !a.dropped).sort((a, b) => a.seq - b.seq);
  api.waiting = (m) => m.att.filter((a) => a.answer === 'waiting').sort((a, b) => a.seq - b.seq);
  api.teamCap = (m) => (m.maxPlayers > 0 ? Math.ceil(m.maxPlayers / 2) : Infinity);
  api.teamCount = (m, t) => api.inList(m).filter((a) => a.team === t && !a.isSub).length;
  api.mainCount = (m) => api.inList(m).filter((a) => !a.isSub).length;
  api.deadline = (m) => m.startsAt - (m.closeH || 0) * OS.HOUR;
  api.isFull = (m) => m.maxPlayers > 0 && api.mainCount(m) >= m.maxPlayers;
  const nextSeq = (m) => Math.max(0, ...m.att.map((a) => a.seq || 0)) + 1;
  const freeTeam = (m) => { if (!OS.hasTeams(m.activity)) return null; const a = api.teamCount(m, 'A'), b = api.teamCount(m, 'B'), cap = api.teamCap(m); if (a < cap && a <= b) return 'A'; if (b < cap) return 'B'; if (a < cap) return 'A'; return null; };

  api.saveMatch = (o) => {
    o = Object.assign({}, o); if (!o.id) delete o.id;
    const gid = o.groupId; needAdmin(gid);
    const g = api.group(gid);
    if (!o.startsAt || isNaN(o.startsAt)) fail('Please choose a date and time.');
    let m = o.id && api.match(o.id); const isNew = !m;
    if (m) Object.assign(m, o);
    else {
      m = Object.assign({ id: ++D().seq, createdAt: Date.now(), groupId: gid, activity: g.activity, maxPlayers: g.maxPlayers, selfEnrol: true, closeH: 2, lateDropPays: true, repeatWeekly: false, teamA: [], teamB: [], teamsLocked: false, scoreA: null, scoreB: null, lineup: null, guestSplit: false, details: {}, live: null, banned: [], collectorId: api.me().id, costs: [], att: [], bring: [], carpool: [], createdAt: Date.now() }, o);
      if (!m.title) m.title = OS.defaultTitle(m.activity);
      m.banned = D().members.filter((x) => x.groupId === gid && x.banPending).map((x) => x.playerId);
      D().matches.push(m);
      (o.players || []).forEach((pid) => api.addToMatch(m, pid, { silent: true }));
      api.members(gid).forEach((mem) => { if (mem.playerId !== api.me().id) api.notify(mem.playerId, gid, m.id, 'created', '📅 ' + m.title, OS.fmtWhen(m.startsAt) + (m.place ? ' · ' + m.place : '')); });
      api.sysPost(gid, null, '📅 New ' + OS.eventNoun(m.activity) + ': ' + m.title + ' · ' + OS.fmtWhen(m.startsAt));
    }
    m.title = OS.fixWeekday(m.title, m.startsAt);
    delete m.players; OS.save(); return { m, isNew };
  };
  api.deleteMatch = (id) => { const m = api.match(id); needAdmin(m.groupId); m.deleted = true; OS.save(); };
  api.addToMatch = (m, pid, o) => {
    const mem = api.member(m.groupId, pid); const isGuest = !!(mem && mem.isGuest);
    let a = api.att(m, pid);
    if (!a) { a = { playerId: pid, answer: 'in', team: null, seq: nextSeq(m), isGuest, isSub: false, dropped: false, status: 'pending', amountPaid: 0, noShow: false, sponsorId: null, result: null, warm: false, at: Date.now() }; m.att.push(a); }
    const wasMain = a.answer === 'in' && !a.dropped && !a.isSub;
    const others = api.mainCount(m) - (wasMain ? 1 : 0);
    a.answer = 'in'; a.dropped = false; a.lateDrop = false;
    a.isSub = m.maxPlayers > 0 && others >= m.maxPlayers && !isGuest;
    if (!a.isSub && !a.team) a.team = freeTeam(m);
    if (!(o && o.silent)) OS.save();
    return a;
  };

  // spec §8.2 self-enrolment
  // forPid: a carer answering for the person they support (OmniSports Adaptive); everyone else answers for themselves
  api.canActFor = () => false;
  api.enrol = (mid, answer, team, forPid) => {
    const m = api.match(mid); const self = api.me(); const admin = api.amAdmin(m.groupId);
    if (forPid && forPid !== self.id && !api.canActFor(forPid, m.groupId)) fail('Only their carer can answer for this player.');
    const me = forPid && forPid !== self.id ? api.player(forPid) : self;
    if (m.banned.includes(me.id)) fail('You are banned for this match (cards). You can join the next one.');
    if (!m.selfEnrol && !admin) fail('The admin picks the players for this match.');
    if (Date.now() > m.startsAt && !admin) fail('This ' + OS.eventNoun(m.activity) + ' has already started.');
    const afterDeadline = Date.now() > api.deadline(m);
    let a = api.att(m, me.id);
    const wasIn = a && a.answer === 'in' && !a.dropped;
    if (afterDeadline && !admin && !wasIn && answer === 'in' && api.isFull(m)) fail('Enrolment is closed and the ' + OS.eventNoun(m.activity) + ' is full.');
    if (!a) { a = { playerId: me.id, answer, team: null, seq: nextSeq(m), isGuest: false, isSub: false, dropped: false, status: 'pending', amountPaid: 0, noShow: false, sponsorId: null, result: null, warm: false, at: Date.now() }; m.att.push(a); }
    let msg = '';
    if (answer === 'in') {
      a.lateDrop = false; a.dropped = false;
      const hasTeams = OS.hasTeams(m.activity) && m.maxPlayers > 0;
      if (wasIn && team && hasTeams && team !== a.team) {
        if (m.teamsLocked && !admin) fail('Teams are locked by the admin.');
        if (team !== 'any' && api.teamCount(m, team) >= api.teamCap(m)) fail('Team ' + team + ' is full.');
        a.team = team === 'any' ? freeTeam(m) : team; msg = 'You moved to Team ' + a.team + '.';
      } else if (!wasIn) {
        if (api.isFull(m)) { a.answer = 'waiting'; a.seq = nextSeq(m); a.team = null; msg = 'The ' + OS.eventNoun(m.activity) + ' is full. You are on the waiting list (#' + api.waiting(m).length + ').'; }
        else {
          a.answer = 'in'; a.seq = nextSeq(m);
          if (hasTeams) {
            let t = team && team !== 'any' ? team : freeTeam(m);
            if (team && team !== 'any' && api.teamCount(m, team) >= api.teamCap(m)) t = freeTeam(m);
            a.team = t;
          } else a.team = null;
          msg = a.team ? 'You’re in! Team ' + a.team + '.' : 'You’re in!';
        }
      }
    } else {
      if (wasIn && afterDeadline) { a.lateDrop = true; msg = m.lateDropPays ? 'Late drop-out: it counts against reliability and you still pay your share.' : 'Late drop-out: it counts against reliability.'; }
      a.answer = answer; a.team = answer === 'in' ? a.team : null;
      if (wasIn) api.promoteWaiting(m);
      if (!msg) msg = answer === 'maybe' ? 'Marked as maybe.' : 'You’re out. Thanks for letting the group know.';
    }
    a.at = Date.now(); OS.save(); api.log('enrol', answer);
    return msg;
  };
  api.promoteWaiting = (m) => {
    while (!api.isFull(m) && api.waiting(m).length) {
      const w = api.waiting(m)[0];
      w.answer = 'in'; w.team = freeTeam(m);
      const who = api.player(w.playerId);
      api.notify(w.playerId, m.groupId, m.id, 'promoted', '🎉 A place opened', 'You are now in' + (w.team ? ' Team ' + w.team : '') + ' for ' + m.title + '.');
      api.sysPost(m.groupId, null, '⬆️ ' + who.name + ' moved from the waiting list' + (w.team ? ' to Team ' + w.team : '') + '.');
    }
  };
  api.adminMove = (mid, pid, action) => {
    const m = api.match(mid); needAdmin(m.groupId); const a = api.att(m, pid); if (!a) return;
    if (action === 'sub') a.isSub = true;
    if (action === 'main') { a.isSub = false; a.team = a.team || freeTeam(m); }
    if (action === 'A' || action === 'B') { a.team = action; a.isSub = false; }
    if (action === 'guest') a.isGuest = !a.isGuest;
    if (action === 'noshow') a.noShow = !a.noShow;
    if (action === 'remove') { m.att = m.att.filter((x) => x !== a); api.promoteWaiting(m); }
    OS.save();
  };
  api.setSponsor = (mid, guestId, sponsorId) => { const m = api.match(mid); needAdmin(m.groupId); api.att(m, guestId).sponsorId = sponsorId; OS.save(); };
  api.matchOptions = (mid, o) => { const m = api.match(mid); needAdmin(m.groupId); Object.assign(m, o); OS.save(); };

  /* ---------- teams ---------- */
  api.teams = (m) => { const ins = api.inList(m).filter((a) => !a.isSub); return { A: ins.filter((a) => a.team === 'A').map((a) => a.playerId), B: ins.filter((a) => a.team === 'B').map((a) => a.playerId), none: ins.filter((a) => !a.team).map((a) => a.playerId) }; };
  api.setTeams = (mid, A, B) => {
    const m = api.match(mid); needAdmin(m.groupId);
    m.att.forEach((a) => { if (A.includes(a.playerId)) a.team = 'A'; else if (B.includes(a.playerId)) a.team = 'B'; });
    OS.save();
  };
  api.balanceTeams = (mid, mode) => {
    const m = api.match(mid); needAdmin(m.groupId);
    if (m.teamsLocked) fail('Unlock the teams first.');
    const ids = api.inList(m).filter((a) => !a.isSub).map((a) => a.playerId);
    let A = [], B = [];
    if (mode === 'random') {
      const s = ids.slice().sort(() => Math.random() - 0.5); A = s.filter((_, i) => i % 2 === 0); B = s.filter((_, i) => i % 2 === 1);
    } else {
      const rating = mode === 'kpi' ? (pid) => api.kpi(m.groupId, pid).score * 10 + 500 : (pid) => api.elo(m.groupId, m.activity).rating(pid);
      // keepers (GK / wicket-keeper) are split first so both never land on one side, then a snake draft
      const role = (pid) => (api.member(m.groupId, pid) || {}).role || '';
      const keep = (pid) => OS.isKeeperRole(role(pid));
      const K = ids.filter(keep).sort((a, b) => rating(b) - rating(a)); const O = ids.filter((p) => !keep(p)).sort((a, b) => rating(b) - rating(a));
      K.forEach((pid, i) => (i % 2 === 0 ? A : B).push(pid));
      O.forEach((pid, i) => { const t = (i % 4 === 0 || i % 4 === 3) ? (K.length % 2 ? B : A) : (K.length % 2 ? A : B); t.push(pid); }); // snake draft
      // local search: swap like-for-like (keeper↔keeper, outfield↔outfield) while it reduces the rating gap
      const gap = () => Math.abs(OS.sum(A.map(rating)) - OS.sum(B.map(rating))) + 400 * Math.abs(A.length - B.length);
      for (let it = 0, improved = true; improved && it < 60; it++) {
        improved = false;
        for (let i = 0; i < A.length && !improved; i++) for (let j = 0; j < B.length && !improved; j++) {
          if (keep(A[i]) !== keep(B[j])) continue;
          const g0 = gap(); [A[i], B[j]] = [B[j], A[i]]; if (gap() < g0 - 0.01) improved = true; else [A[i], B[j]] = [B[j], A[i]];
        }
      }
    }
    api.setTeams(mid, A, B); return api.winProb(m);
  };
  api.lockTeams = (mid, on) => { const m = api.match(mid); needAdmin(m.groupId); m.teamsLocked = on; OS.save(); };
  api.winProb = (m) => {
    const t = api.teams(m); if (!t.A.length || !t.B.length) return null;
    const e = api.elo(m.groupId, m.activity);
    const ra = OS.avg(t.A.map(e.rating)), rb = OS.avg(t.B.map(e.rating));
    return { a: OS.expected(ra, rb), ra: Math.round(ra), rb: Math.round(rb) };
  };
  api.setScore = (mid, a, b) => {
    const m = api.match(mid); needAdmin(m.groupId);
    if (!(a >= 0 && b >= 0)) fail('Please enter both scores.');
    m.scoreA = +a; m.scoreB = +b; m.scoreAt = m.scoreAt || Date.now();
    const t = api.teams(m); m.teamA = t.A; m.teamB = t.B;
    api.sysPost(m.groupId, null, '🏁 Final score · ' + m.title + ': Team A ' + a + ' – ' + b + ' Team B');
    if (OS.hasMotm(m.activity)) api.inList(m).forEach((x) => api.notify(x.playerId, m.groupId, m.id, 'motm', '⭐ Vote for Man of the Match', m.title));
    OS.save();
  };
  api.liveSet = (mid, a, b, on) => {
    const m = api.match(mid); needAdmin(m.groupId);
    m.live = m.live || { a: 0, b: 0, log: [], on: true, startedAt: Date.now() };
    if (a !== m.live.a || b !== m.live.b) m.live.log.push({ a, b, at: Date.now() });
    m.live.a = a; m.live.b = b; m.live.on = on !== false; OS.save();
  };
  api.lineup = (m) => {
    const t = api.teams(m); const L = m.lineup || {};
    const place = (ids, side) => ids.map((pid, i) => {
      const saved = L[pid]; if (saved && saved.side === side) return { pid, ...saved };
      const n = ids.length; const cols = Math.min(3, n); const row = Math.floor(i / cols), col = i % cols; const rows = Math.ceil(n / cols);
      return { pid, side, x: (col + 0.5) / cols, y: 0.18 + (row + 0.5) / rows * 0.7 };
    });
    return { A: place(t.A, 'A'), B: place(t.B, 'B'), bench: api.inList(m).filter((a) => a.isSub).map((a) => a.playerId) };
  };
  api.saveLineup = (mid, pos) => { const m = api.match(mid); needAdmin(m.groupId); m.lineup = pos; OS.save(); };

  /* ---------- money (spec §8.4–8.5) ---------- */
  api.totalCost = (m) => OS.sum(m.costs.map((c) => c.amount));
  api.payerAtts = (m) => m.att.filter((a) => ((a.answer === 'in' && !a.dropped) || (a.lateDrop && m.lateDropPays)) && (!a.isGuest || m.guestSplit));
  api.shares = (m) => {
    const raw = OS.split(api.totalCost(m), api.payerAtts(m).map((a) => a.playerId));
    // optional cash-friendly rounding (group setting, applies to matches created after it was switched on);
    // the extra cents go to the group kitty. Integer cents throughout.
    const g = api.group(m.groupId) || {}; const step = g.roundTo > 0 && (m.createdAt || m.startsAt) >= (g.roundSince || 0) ? g.roundTo : 0;
    let kitty = 0;
    if (step) Object.keys(raw).forEach((k) => { const up = Math.ceil(raw[k] / step) * step; kitty += up - raw[k]; raw[k] = up; });
    const charge = {}; const detail = {};
    Object.keys(raw).forEach((k) => {
      const pid = +k; const a = api.att(m, pid);
      const to = a.isGuest ? (a.sponsorId || m.collectorId) : pid;
      charge[to] = (charge[to] || 0) + raw[k];
      (detail[to] = detail[to] || []).push({ pid, amount: raw[k], guest: a.isGuest });
    });
    return { raw, charge, detail, kitty };
  };
  api.owed = (m, pid) => { const a = api.att(m, pid); const c = api.shares(m).charge[pid] || 0; if (!c) return 0; if (a && a.status === 'paid') return Math.max(0, c - (a.amountPaid || c)); return c; };
  api.payStatus = (m, pid) => { const a = api.att(m, pid); const c = api.shares(m).charge[pid] || 0; if (!c) return 'none'; return a ? a.status : 'pending'; };
  api.fullyPaid = (m) => { const ch = api.shares(m).charge; return Object.keys(ch).every((pid) => api.payStatus(m, +pid) === 'paid'); };
  api.addCost = (mid, category, descr, amount) => { const m = api.match(mid); needAdmin(m.groupId); if (!(amount > 0)) fail('Please enter an amount.'); m.costs.push({ id: OS.uid(), category, descr, amount }); OS.save(); };
  api.deleteCost = (mid, cid) => { const m = api.match(mid); needAdmin(m.groupId); m.costs = m.costs.filter((c) => c.id !== cid); OS.save(); };
  const ensureAtt = (m, pid) => api.att(m, pid) || (() => { const a = { playerId: pid, answer: 'absent', status: 'pending', amountPaid: 0, seq: nextSeq(m) }; m.att.push(a); return a; })();
  api.reportPayment = (mid) => {
    const m = api.match(mid); const me = api.me(); const a = ensureAtt(m, me.id);
    a.status = 'reported'; a.reportedAt = Date.now();
    api.members(m.groupId).filter((x) => x.isAdmin).forEach((x) => api.notify(x.playerId, m.groupId, m.id, 'reported', '💳 ' + me.name + ' says they paid', m.title + ' · ' + OS.money(api.shares(m).charge[me.id] || 0, api.group(m.groupId).currency)));
    OS.save();
  };
  api.confirmPayment = (mid, pid, amount) => {
    const m = api.match(mid); needAdmin(m.groupId); const a = ensureAtt(m, pid);
    a.status = 'paid'; a.amountPaid = amount; a.confirmedAt = Date.now(); a.collectorId = api.me().id;
    api.notify(pid, m.groupId, m.id, 'paid', '✅ Payment confirmed', OS.money(amount, api.group(m.groupId).currency) + ' for ' + m.title);
    OS.save();
  };
  api.resetPayment = (mid, pid) => { const m = api.match(mid); needAdmin(m.groupId); const a = api.att(m, pid); a.status = 'pending'; a.amountPaid = 0; OS.save(); };
  api.debtors = (gid) => {
    const out = {};
    api.past(gid).forEach((m) => { Object.keys(api.shares(m).charge).forEach((k) => { const pid = +k; const o = api.owed(m, pid); if (o > 0 && api.payStatus(m, pid) !== 'reported') { out[pid] = out[pid] || { pid, amount: 0, matches: [] }; out[pid].amount += o; out[pid].matches.push(m); } }); });
    return Object.values(out).sort((a, b) => b.amount - a.amount);
  };
  // payments the player reported ("I've paid") that the admin has not confirmed yet
  api.awaiting = (gid, pid) => { let amount = 0; const matches = []; api.past(gid).forEach((m) => { if (api.payStatus(m, pid) === 'reported') { amount += api.shares(m).charge[pid] || 0; matches.push(m); } }); return { amount, matches }; };
  api.reportedAll = (gid) => { const out = []; api.matches(gid).forEach((m) => m.att.forEach((a) => { if (a.status === 'reported') out.push({ m, pid: a.playerId, amount: api.shares(m).charge[a.playerId] || 0 }); })); return out; };
  api.confirmAllReported = (gid) => { needAdmin(gid); const r = api.reportedAll(gid); r.forEach((x) => api.confirmPayment(x.m.id, x.pid, x.amount)); return r.length; };
  api.myDebt = (gid, pid) => { const d = api.debtors(gid).find((x) => x.pid === pid); return d ? d.amount : 0; };

  /* ---------- wallet (spec §12) ---------- */
  api.walletTx = (gid, pid) => D().wallet.filter((t) => t.groupId === gid && (pid == null || t.playerId === pid)).sort((a, b) => b.at - a.at);
  api.balance = (gid, pid) => OS.sum(api.walletTx(gid, pid).filter((t) => t.status === 'confirmed').map((t) => (t.kind === 'payment' ? -t.amount : t.amount)));
  api.requestTopup = (gid, amount, note) => { if (!(amount > 0)) fail('Please enter an amount.'); const me = api.me(); D().wallet.push({ id: OS.uid(), groupId: gid, playerId: me.id, kind: 'topup', amount, note: note || '', status: 'pending', at: Date.now() }); api.members(gid).filter((x) => x.isAdmin).forEach((x) => api.notify(x.playerId, gid, null, 'topup', '👛 Top-up request', me.name + ' · ' + OS.money(amount, api.group(gid).currency))); OS.save(); };
  api.walletAdd = (gid, pid, kind, amount, note) => { needAdmin(gid); D().wallet.push({ id: OS.uid(), groupId: gid, playerId: pid, kind, amount, collectorId: api.me().id, note, status: 'confirmed', at: Date.now() }); OS.save(); };
  api.topupConfirm = (txId, approve, amount) => { const t = D().wallet.find((x) => x.id === txId); needAdmin(t.groupId); t.status = approve ? 'confirmed' : 'rejected'; if (amount) t.amount = amount; t.collectorId = api.me().id; if (approve) api.notify(t.playerId, t.groupId, null, 'topup', '👛 Top-up confirmed', OS.money(t.amount, api.group(t.groupId).currency)); OS.save(); };
  api.payFromWallet = (mid) => {
    const m = api.match(mid); const me = api.me(); const owe = api.owed(m, me.id);
    if (!owe) fail('Nothing to pay for this ' + OS.eventNoun(m.activity) + '.');
    if (api.balance(m.groupId, me.id) < owe) fail('Your wallet balance is too low. Request a top-up first.');
    D().wallet.push({ id: OS.uid(), groupId: m.groupId, playerId: me.id, kind: 'payment', amount: owe, note: m.title + ' · ' + OS.fmtDate(m.startsAt), status: 'confirmed', at: Date.now(), matchId: m.id });
    const a = ensureAtt(m, me.id); a.status = 'paid'; a.amountPaid = owe; a.confirmedAt = Date.now(); a.viaWallet = true;
    OS.save();
  };
  api.cashPositions = (gid) => {
    const pos = {};
    api.matches(gid).forEach((m) => m.att.forEach((a) => { if (a.status === 'paid' && !a.viaWallet) { const c = a.collectorId || m.collectorId; pos[c] = (pos[c] || 0) + (a.amountPaid || 0); } }));
    D().wallet.filter((t) => t.groupId === gid && t.status === 'confirmed' && t.kind === 'topup').forEach((t) => { pos[t.collectorId] = (pos[t.collectorId] || 0) + t.amount; });
    D().wallet.filter((t) => t.groupId === gid && t.kind === 'handover').forEach((t) => { pos[t.collectorId] = (pos[t.collectorId] || 0) - t.amount; pos[t.toId] = (pos[t.toId] || 0) + t.amount; });
    return pos;
  };

  /* ---------- results, cards, MOTM ---------- */
  api.setResult = (mid, pid, result) => { const m = api.match(mid); const me = api.me(); if (pid !== me.id) needAdmin(m.groupId); const a = ensureAtt(m, pid); a.result = Object.assign({}, a.result, result); OS.save(); };
  api.warmDone = (mid, done) => { const m = api.match(mid); const a = ensureAtt(m, api.me().id); a.warm = !!done; OS.save(); };
  api.cards = (gid) => D().cards.filter((c) => c.groupId === gid);
  api.addCard = (gid, pid, mid, kind, note) => {
    needAdmin(gid);
    D().cards.push({ id: OS.uid(), groupId: gid, playerId: pid, matchId: mid, kind, note: note || '', at: Date.now() });
    const mem = api.member(gid, pid);
    if (kind === 'yellow') { mem.yellow = (mem.yellow || 0) + 1; if (mem.yellow % 2 === 0) mem.banPending = true; }
    if (kind === 'red') mem.banPending = true;
    const label = { yellow: '🟨 Yellow card', red: '🟥 Red card', fair: '🏅 Fair player award' }[kind];
    api.notify(pid, gid, mid, 'card', label, note || '');
    OS.save();
  };
  api.clearCards = (gid, pid) => { needAdmin(gid); const m = api.member(gid, pid); m.yellow = 0; m.banPending = false; api.upcoming(gid).forEach((x) => { x.banned = x.banned.filter((b) => b !== pid); }); OS.save(); };
  api.motmWindow = (m) => { const open = Math.min(m.scoreAt || Infinity, m.startsAt + api.dur(m)); return { openAt: open, closesAt: open + 24 * OS.HOUR }; };
  api.motm = (m) => {
    if (!OS.hasMotm(m.activity)) return null;
    const w = api.motmWindow(m); const votes = D().motm.filter((v) => v.matchId === m.id);
    const tally = {}; votes.forEach((v) => { tally[v.playerId] = (tally[v.playerId] || 0) + 1; });
    const max = Math.max(0, ...Object.values(tally));
    const leaders = max ? Object.keys(tally).filter((k) => tally[k] === max).map(Number) : [];
    const me = api.me();
    return { open: Date.now() >= w.openAt && Date.now() < w.closesAt, closed: Date.now() >= w.closesAt, closesAt: w.closesAt, tally, leaders, winners: Date.now() >= w.closesAt ? leaders : [], myVote: me && (votes.find((v) => v.voterId === me.id) || {}).playerId, votes: votes.length };
  };
  api.motmVote = (mid, pid) => {
    const m = api.match(mid); const me = api.me(); const s = api.motm(m);
    if (!s || !s.open) fail('The vote is not open.');
    if (pid === me.id) fail('You can’t vote for yourself 😉');
    const a = api.att(m, me.id); if (!a || a.answer !== 'in') fail('Only players of this match can vote.');
    D().motm = D().motm.filter((v) => !(v.matchId === mid && v.voterId === me.id));
    D().motm.push({ matchId: mid, voterId: me.id, playerId: pid, at: Date.now() }); OS.save();
  };
  api.pendingMotm = (gid) => { const me = api.me(); return api.past(gid).find((m) => { const s = api.motm(m); const a = api.att(m, me.id); return s && s.open && !s.myVote && a && a.answer === 'in' && !a.dropped; }) || null; };

  /* ---------- predictions, polls, bring, carpool ---------- */
  api.predictions = (mid) => D().predictions.filter((p) => p.matchId === mid);
  api.predict = (mid, a, b) => { const m = api.match(mid); if (Date.now() >= m.startsAt) fail('Predictions close at kick-off.'); const me = api.me(); D().predictions = D().predictions.filter((p) => !(p.matchId === mid && p.playerId === me.id)); D().predictions.push({ matchId: mid, playerId: me.id, a: +a, b: +b, at: Date.now() }); OS.save(); };
  OS.predPoints = (p, m) => (p.a === m.scoreA && p.b === m.scoreB ? 3 : Math.sign(p.a - p.b) === Math.sign(m.scoreA - m.scoreB) ? 1 : 0);
  api.predictionTable = (gid) => {
    const t = {};
    api.matches(gid).filter((m) => m.scoreA != null).forEach((m) => api.predictions(m.id).forEach((p) => { t[p.playerId] = t[p.playerId] || { pid: p.playerId, pts: 0, n: 0 }; t[p.playerId].n++; t[p.playerId].pts += OS.predPoints(p, m); }));
    return Object.values(t).sort((a, b) => b.pts - a.pts || a.n - b.n);
  };
  api.polls = (gid) => D().polls.filter((p) => p.groupId === gid && !p.deleted).sort((a, b) => b.at - a.at);
  api.pollCreate = (gid, q, opts, multi, closesAt) => { if (!q || opts.filter(Boolean).length < 2) fail('A poll needs a question and at least two options.'); D().polls.push({ id: ++D().seq, groupId: gid, q, opts: opts.filter(Boolean), multi: !!multi, closesAt: closesAt || null, closed: false, createdBy: api.me().id, at: Date.now(), votes: [] }); api.sysPost(gid, null, '📊 New poll: ' + q); OS.save(); };
  api.pollVote = (pollId, opt) => {
    const p = D().polls.find((x) => x.id === pollId); const me = api.me();
    if (p.closed || (p.closesAt && Date.now() > p.closesAt)) fail('This poll is closed.');
    const has = p.votes.find((v) => v.playerId === me.id && v.opt === opt);
    if (!p.multi) p.votes = p.votes.filter((v) => v.playerId !== me.id);
    else if (has) { p.votes = p.votes.filter((v) => v !== has); OS.save(); return; }
    if (!has || !p.multi) p.votes.push({ playerId: me.id, opt });
    OS.save();
  };
  api.pollAdmin = (pollId, action) => { const p = D().polls.find((x) => x.id === pollId); needAdmin(p.groupId); if (action === 'close') p.closed = true; if (action === 'delete') p.deleted = true; OS.save(); };
  api.bringAdd = (mid, item) => { const m = api.match(mid); if (!item) return; m.bring.push({ id: OS.uid(), item, playerId: null }); OS.save(); };
  api.bringClaim = (mid, id) => { const m = api.match(mid); const b = m.bring.find((x) => x.id === id); const me = api.me(); b.playerId = b.playerId === me.id ? null : me.id; OS.save(); };
  api.carOffer = (mid, from, seats) => { const m = api.match(mid); const me = api.me(); m.carpool = m.carpool.filter((c) => c.driverId !== me.id); if (seats > 0) m.carpool.push({ driverId: me.id, from, seats, riders: [] }); OS.save(); };
  api.carJoin = (mid, driverId) => {
    const m = api.match(mid); const me = api.me();
    m.carpool.forEach((c) => { if (c.driverId !== driverId) c.riders = c.riders.filter((r) => r !== me.id); });
    const c = m.carpool.find((x) => x.driverId === driverId);
    if (c.riders.includes(me.id)) c.riders = c.riders.filter((r) => r !== me.id); else { if (c.riders.length >= c.seats) fail('No seats left in this car.'); c.riders.push(me.id); }
    OS.save();
  };

  /* ================= stats: Elo, table, KPI, badges ================= */
  const memo = new Map();
  api.bust = () => memo.clear();
  const cached = (key, fn) => { if (!memo.has(key)) memo.set(key, fn()); return memo.get(key); };

  api.elo = (gid, activity) => cached('elo' + gid + activity, () => {
    const R = {}; const hist = {};
    const ms = api.matches(gid).filter((m) => m.activity === activity && m.scoreA != null).sort((a, b) => a.startsAt - b.startsAt);
    ms.forEach((m) => {
      const A = m.teamA.length ? m.teamA : m.att.filter((x) => x.team === 'A').map((x) => x.playerId);
      const B = m.teamB.length ? m.teamB : m.att.filter((x) => x.team === 'B').map((x) => x.playerId);
      if (!A.length || !B.length) return;
      const r = (p) => (R[p] == null ? OS.ELO_START : R[p]);
      const ea = OS.expected(OS.avg(A.map(r)), OS.avg(B.map(r)));
      const sa = m.scoreA > m.scoreB ? 1 : m.scoreA < m.scoreB ? 0 : 0.5;
      const mg = OS.marginFactor(Math.abs(m.scoreA - m.scoreB));
      const k = (p) => ((hist[p] || []).length <= OS.ELO_PROVISIONAL ? OS.ELO_K_NEW : OS.ELO_K) * mg;
      const dA = {}, dB = {}; A.forEach((p) => { dA[p] = k(p) * (sa - ea); }); B.forEach((p) => { dB[p] = k(p) * ((1 - sa) - (1 - ea)); });
      A.forEach((p) => { R[p] = r(p) + dA[p]; (hist[p] = hist[p] || [OS.ELO_START]).push(R[p]); });
      B.forEach((p) => { R[p] = r(p) + dB[p]; (hist[p] = hist[p] || [OS.ELO_START]).push(R[p]); });
    });
    return { rating: (p) => Math.round(R[p] == null ? OS.ELO_START : R[p]), hist: (p) => hist[p] || [OS.ELO_START], games: (p) => Math.max(0, (hist[p] || [0]).length - 1), provisional: (p) => (hist[p] || [0]).length - 1 < OS.ELO_PROVISIONAL };
  });

  api.skill = (gid, activity, pid) => {
    const e = api.elo(gid, activity); const ids = api.members(gid).filter((x) => !x.isGuest).map((x) => x.playerId);
    const rated = ids.filter((x) => e.games(x) > 0).map((x) => e.rating(x)).sort((a, b) => a - b);
    const r = e.rating(pid); const below = rated.filter((v) => v < r).length; const same = rated.filter((v) => v === r).length;
    const pct = rated.length > 1 ? (below + Math.max(0, same - 1) / 2) / (rated.length - 1) : 0.5;
    const prov = e.provisional(pid);
    const tier = prov ? { name: 'Rookie', icon: '🌱', k: 'rookie' } : pct >= 0.9 ? { name: 'Gold', icon: '🥇', k: 'legend' } : pct >= 0.6 ? { name: 'Silver', icon: '🥈', k: 'star' } : { name: 'Bronze', icon: '🥉', k: 'regular' };
    return { ovr: Math.round(50 + 49 * pct), pct, tier, provisional: prov, elo: r, games: e.games(pid) };
  };
  api.range = (period) => {
    const now = Date.now(); const q = OS.quarter(now);
    if (period === 'year') return [new Date(new Date().getFullYear(), 0, 1).getTime(), Infinity];
    if (period === 'all') return [0, Infinity];
    if (period === 'last') { const lq = q.q === 1 ? { q: 4, y: q.y - 1 } : { q: q.q - 1, y: q.y }; return OS.quarterRange(lq.q, lq.y); }
    return OS.quarterRange(q.q, q.y);
  };
  api.seasonLabel = (period) => { const q = OS.quarter(Date.now()); if (period === 'year') return String(q.y); if (period === 'all') return OS.t('All-time'); if (period === 'last') { const lq = q.q === 1 ? { q: 4, y: q.y - 1 } : { q: q.q - 1, y: q.y }; return 'Q' + lq.q + ' ' + lq.y; } return 'Q' + q.q + ' ' + q.y; };

  api.table = (gid, period) => cached('tbl' + gid + period, () => {
    const g = api.group(gid); const P = Object.assign({}, OS.PDEF, (g.targets || {}).pts);
    const [from, to] = api.range(period || 'season');
    const ms = api.matches(gid).filter((m) => api.isFinished(m) && m.startsAt >= from && m.startsAt < to).sort((a, b) => a.startsAt - b.startsAt);
    const allMs = api.matches(gid).filter((m) => api.isFinished(m));
    const rows = {};
    api.members(gid).filter((x) => !x.isGuest).forEach((x) => { rows[x.playerId] = { pid: x.playerId, p: x.p, P: 0, W: 0, D: 0, L: 0, motm: 0, fair: 0, y: 0, r: 0, ns: 0, form: [], pts: 0, total: allMs.filter((m) => { const a = api.att(m, x.playerId); return a && a.answer === 'in' && !a.noShow; }).length }; });
    ms.forEach((m) => {
      const mot = api.motm(m);
      m.att.forEach((a) => {
        const row = rows[a.playerId]; if (!row) return;
        if (a.answer !== 'in' && !a.lateDrop) return;
        if (a.noShow) { row.ns++; row.form.push('n'); return; }
        if (a.answer !== 'in') return;
        row.P++;
        if (m.scoreA != null && a.team) {
          const mine = a.team === 'A' ? m.scoreA : m.scoreB, theirs = a.team === 'A' ? m.scoreB : m.scoreA;
          if (mine > theirs) { row.W++; row.form.push('w'); } else if (mine < theirs) { row.L++; row.form.push('l'); } else { row.D++; row.form.push('d'); }
        } else row.form.push('p');
        if (mot && mot.winners.includes(a.playerId)) row.motm++;
      });
    });
    api.cards(gid).filter((c) => c.at >= from && c.at < to).forEach((c) => { const row = rows[c.playerId]; if (!row) return; if (c.kind === 'yellow') row.y++; if (c.kind === 'red') row.r++; if (c.kind === 'fair') row.fair++; });
    const out = Object.values(rows).map((r) => { r.pts = r.P * P.played + r.W * P.won + r.D * (P.drawn || 0) + r.motm * P.motm + r.y * P.yellow + r.r * P.red + r.ns * P.noshow; r.winPct = r.W + r.D + r.L ? Math.round((r.W / (r.W + r.D + r.L)) * 100) : 0; r.form = r.form.slice(-5); r.seniority = OS.seniority(r.total); return r; });
    out.sort((a, b) => b.pts - a.pts || b.W - a.W || b.motm - a.motm || (a.y + 2 * a.r) - (b.y + 2 * b.r) || b.P - a.P);
    out.forEach((r, i) => { r.rank = i + 1; });
    return out;
  });

  api.kpi = (gid, pid, period) => cached('kpi' + gid + pid + period, () => {
    const g = api.group(gid); const K = Object.assign({}, OS.KDEF, (g.targets || {}).kpi);
    const [from, toRaw] = api.range(period || 'season'); const to = Math.min(toRaw, Date.now());
    const ms = api.matches(gid).filter((m) => api.isFinished(m) && m.startsAt >= from && m.startsAt < to);
    let enrolled = 0, attended = 0, ns = 0, late = 0, due = 0, paid = 0, wins = 0, decided = 0, motm = 0, warm = 0;
    ms.forEach((m) => {
      const a = api.att(m, pid); const s = api.motm(m);
      if (s && s.winners.includes(pid)) motm++;
      if (!a) return;
      if (a.answer === 'in' || a.lateDrop) enrolled++;
      if (a.lateDrop) late++;
      if (a.answer === 'in' && a.noShow) ns++;
      if (a.answer === 'in' && !a.noShow) {
        attended++; if (a.warm) warm++;
        if (m.scoreA != null && a.team) { decided++; const mine = a.team === 'A' ? m.scoreA : m.scoreB, th = a.team === 'A' ? m.scoreB : m.scoreA; if (mine > th) wins++; }
      }
      const c = api.shares(m).charge[pid] || 0; if (c) { due++; if (a.status === 'paid') paid++; }
    });
    const cards = api.cards(gid).filter((c) => c.playerId === pid && c.at >= from && c.at < to);
    const yellows = cards.filter((c) => c.kind === 'yellow').length + 2 * cards.filter((c) => c.kind === 'red').length;
    const fairs = cards.filter((c) => c.kind === 'fair').length;
    const months = Math.max(1, (to - from) / (30 * OS.DAY));
    const att = ms.length ? (attended / ms.length) * 100 : 0;
    const rel = enrolled ? 1 - (ns + late) / enrolled : 1;
    const fair = OS.clamp(1 - 0.5 * yellows + 0.1 * fairs, 0, 1);
    const pay = due ? paid / due : 1;
    const motmGoal = Math.max(1, K.motm * months);
    const win = decided ? wins / decided : 0;
    const score = Math.round(25 * Math.min(1, att / 100) + 25 * rel + 20 * fair + 15 * pay + 10 * Math.min(1, motm / motmGoal) + 5 * win);
    return { att: Math.round(att), rel: Math.round(rel * 100), fair: Math.round(fair * 100), pay: Math.round(pay * 100), motm, win: Math.round(win * 100), score, tier: OS.tier(score), played: attended, total: ms.length, wins, yellows, fairs, warm, ns, late, K };
  });

  api.streak = (gid, pid) => { let n = 0; for (const m of api.past(gid).filter(api.isFinished)) { const a = api.att(m, pid); if (a && a.answer === 'in' && !a.noShow) n++; else break; } return n; };
  api.badges = (gid, pid) => {
    const all = api.kpi(gid, pid, 'all'); const out = [];
    if (all.wins >= 1) out.push({ icon: '🥇', name: 'First win' });
    if (api.streak(gid, pid) >= 10) out.push({ icon: '🔥', name: '10-match streak' });
    if (all.fairs >= 3) out.push({ icon: '🤝', name: 'Mr Fair Play' });
    if (all.played >= 50) out.push({ icon: '🎖', name: '50 matches' });
    if (all.played >= 10 && all.ns === 0 && all.late === 0 && all.att === 100) out.push({ icon: '🦾', name: 'Iron Man' });
    return out;
  };
  api.champion = (gid) => { const t = api.table(gid, 'last'); return t[0] && t[0].P ? t[0] : null; };
  api.wrapped = (gid, pid, year) => {
    const ms = api.matches(gid).filter((m) => new Date(m.startsAt).getFullYear() === year && api.isFinished(m));
    const mine = ms.filter((m) => { const a = api.att(m, pid); return a && a.answer === 'in' && !a.noShow; });
    let wins = 0; const mates = {}; const places = {}; let km = 0, min = 0, motm = 0;
    mine.forEach((m) => {
      const a = api.att(m, pid);
      places[m.place] = (places[m.place] || 0) + 1;
      if (a.result) { km += +a.result.km || 0; min += +a.result.min || 0; }
      const s = api.motm(m); if (s && s.winners.includes(pid)) motm++;
      if (m.scoreA != null && a.team) {
        const won = a.team === 'A' ? m.scoreA > m.scoreB : m.scoreB > m.scoreA;
        if (won) { wins++; m.att.filter((x) => x.team === a.team && x.playerId !== pid && x.answer === 'in').forEach((x) => { mates[x.playerId] = (mates[x.playerId] || 0) + 1; }); }
      }
    });
    const best = Object.entries(mates).sort((a, b) => b[1] - a[1])[0];
    const fav = Object.entries(places).sort((a, b) => b[1] - a[1])[0];
    return { year, matches: mine.length, wins, motm, km: Math.round(km * 10) / 10, min, mate: best ? api.player(+best[0]) : null, mateWins: best ? best[1] : 0, place: fav ? fav[0] : '—', hours: Math.round(mine.length * 1.5) };
  };
  // OmniPulse: a 0–100 "group energy" index — enrolment for the next event, chat buzz, payments and streaks.
  api.pulse = (gid) => cached('pulse' + gid, () => {
    const mem = api.members(gid).filter((m) => !m.isGuest).length || 1;
    const nx = api.nextMatch(gid);
    const fill = nx ? (nx.maxPlayers ? api.mainCount(nx) / nx.maxPlayers : Math.min(1, api.inList(nx).length / Math.max(4, mem * 0.6))) : 0.3;
    const chat = Math.min(1, D().messages.filter((m) => m.groupId === gid && m.at > Date.now() - 7 * OS.DAY).length / 12);
    const owed = api.debtors(gid).length / mem;
    const t = api.table(gid, 'season'); const act = t.length ? OS.avg(t.map((r) => Math.min(1, r.P / 4))) : 0;
    const v = Math.round(100 * (0.35 * fill + 0.2 * chat + 0.2 * (1 - owed) + 0.25 * act));
    return { v, fill, chat, owed, act, label: v >= 80 ? 'On fire' : v >= 60 ? 'Buzzing' : v >= 40 ? 'Warming up' : 'Quiet' };
  });

  /* ================= chat ================= */
  api.messages = (gid, mid) => D().messages.filter((m) => m.groupId === gid && (m.matchId || null) === (mid || null)).sort((a, b) => a.at - b.at);
  api.send = (gid, mid, kind, body, media, replyTo) => {
    const me = api.me(); body = String(body || '').trim();
    if (kind === 'text' && !body) return null;
    const msg = { id: ++D().seq, groupId: gid, matchId: mid || null, senderId: me.id, kind, body, media: media || null, replyTo: replyTo || null, reactions: {}, pinned: false, deleted: false, at: Date.now() };
    D().messages.push(msg);
    api.members(gid).forEach((x) => { if (x.playerId !== me.id && body.includes('@' + x.p.name)) api.notify(x.playerId, gid, mid, 'mention', '💬 ' + me.name + ' mentioned you', body.slice(0, 80)); });
    api.setRead(gid, mid); api.log('chat'); OS.save(); return msg;
  };
  api.sysPost = (gid, mid, body) => { D().messages.push({ id: ++D().seq, groupId: gid, matchId: mid || null, senderId: 0, kind: 'system', body, reactions: {}, at: Date.now() }); };
  api.react = (msgId, emoji) => { const m = D().messages.find((x) => x.id === msgId); const me = api.me(); m.reactions = m.reactions || {}; const arr = m.reactions[emoji] = m.reactions[emoji] || []; const i = arr.indexOf(me.id); if (i >= 0) arr.splice(i, 1); else arr.push(me.id); if (!arr.length) delete m.reactions[emoji]; OS.save(); };
  api.pinMessage = (msgId) => { const m = D().messages.find((x) => x.id === msgId); needAdmin(m.groupId); m.pinned = !m.pinned; OS.save(); };
  api.deleteMessage = (msgId) => { const m = D().messages.find((x) => x.id === msgId); const me = api.me(); if (m.senderId !== me.id) needAdmin(m.groupId); m.deleted = true; m.body = ''; m.media = null; OS.save(); };
  api.setRead = (gid, mid) => { const me = api.me(); if (!me) return; me.prefs.reads = me.prefs.reads || {}; me.prefs.reads[gid + ':' + (mid || 0)] = Date.now(); OS.save(); };
  api.unread = (gid, mid) => { const me = api.me(); if (!me) return 0; const last = ((me.prefs.reads || {})[gid + ':' + (mid || 0)]) || 0; return api.messages(gid, mid).filter((m) => m.at > last && m.senderId !== me.id).length; };

  /* ================= club (records only) ================= */
  api.clubsOf = (pid) => D().clubs.filter((c) => !c.deleted && D().clubMembers.some((m) => m.clubId === c.id && m.playerId === pid));
  api.club = (id) => D().clubs.find((c) => c.id === id);
  api.clubMembers = (cid) => D().clubMembers.filter((m) => m.clubId === cid).map((m) => Object.assign({}, m, { p: api.player(m.playerId) }));
  api.clubAdmin = (cid) => { const me = api.me(); return api.isOwner(me) || D().clubMembers.some((m) => m.clubId === cid && m.playerId === me.id && m.isAdmin); };
  api.clubSave = (o) => {
    const me = api.me(); o = Object.assign({}, o); if (!o.id) delete o.id; if (!o.name) fail('Please give the club a name.');
    let c = o.id && api.club(o.id);
    if (c) { if (!api.clubAdmin(c.id)) fail('Only a club admin can do this.'); Object.assign(c, o); }
    else { c = Object.assign({ id: ++D().seq, emoji: '🏟️', sports: [], country: 'QA', createdBy: me.id, createdAt: Date.now(), inviteCode: 'OMNI-' + Math.random().toString(36).slice(2, 6).toUpperCase() }, o); D().clubs.push(c); D().clubMembers.push({ clubId: c.id, playerId: me.id, isAdmin: true, addedAt: Date.now() }); }
    OS.save(); return c;
  };
  api.clubJoin = (code) => { const c = D().clubs.find((x) => x.inviteCode === String(code || '').trim().toUpperCase()); if (!c) fail('This invite code is not valid.'); const me = api.me(); if (!D().clubMembers.some((m) => m.clubId === c.id && m.playerId === me.id)) D().clubMembers.push({ clubId: c.id, playerId: me.id, isAdmin: false, addedAt: Date.now() }); OS.save(); return c; };
  api.records = (cid) => D().records.filter((r) => r.clubId === cid && !r.deleted).sort((a, b) => b.at - a.at);
  api.addRecord = (cid, o) => { if (!o.sport) fail('Please choose a sport.'); if (!(o.km > 0 || o.min > 0 || o.goals > 0)) fail('Add a distance, a time or goals.'); D().records.push(Object.assign({ id: ++D().seq, clubId: cid, playerId: api.me().id, at: Date.now(), source: 'manual', addedBy: api.me().id }, o)); OS.save(); };
  api.deleteRecord = (rid) => { const r = D().records.find((x) => x.id === rid); if (!api.clubAdmin(r.clubId)) fail('Only a club admin can delete records.'); r.deleted = true; OS.save(); };
  api.clubImport = (cid) => {
    let n = 0; const gids = D().clubGroups.filter((x) => x.clubId === cid).map((x) => x.groupId);
    gids.forEach((gid) => api.matches(gid).filter(api.isFinished).forEach((m) => m.att.forEach((a) => {
      if (a.answer !== 'in' || a.noShow || !D().clubMembers.some((x) => x.clubId === cid && x.playerId === a.playerId)) return;
      if (D().records.some((r) => r.clubId === cid && r.matchId === m.id && r.playerId === a.playerId)) return;
      D().records.push({ id: ++D().seq, clubId: cid, playerId: a.playerId, sport: m.activity, at: m.startsAt, km: a.result ? a.result.km : null, min: a.result ? a.result.min : 90, goals: null, note: m.title, source: 'match', matchId: m.id }); n++;
    })));
    OS.save(); return n;
  };
  api.leaderboard = (cid, sport, period) => {
    const [from, to] = api.range(period || 'season'); const t = {};
    api.records(cid).filter((r) => (!sport || r.sport === sport) && r.at >= from && r.at < to).forEach((r) => { t[r.playerId] = t[r.playerId] || { pid: r.playerId, km: 0, min: 0, n: 0, goals: 0 }; t[r.playerId].km += +r.km || 0; t[r.playerId].min += +r.min || 0; t[r.playerId].goals += +r.goals || 0; t[r.playerId].n++; });
    return Object.values(t).sort((a, b) => b.km - a.km || b.min - a.min);
  };

  /* ================= tournaments ================= */
  api.tournaments = (gid) => D().tournaments.filter((t) => t.groupId === gid && !t.deleted).sort((a, b) => b.at - a.at);
  api.tournament = (id) => D().tournaments.find((t) => t.id === +id);
  api.roundRobin = (n) => {
    const ids = Array.from({ length: n }, (_, i) => i); if (n % 2) ids.push(null);
    const m = ids.length; const games = []; let id = 0;
    for (let r = 0; r < m - 1; r++) {
      for (let i = 0; i < m / 2; i++) { const a = ids[i], b = ids[m - 1 - i]; if (a != null && b != null) games.push({ id: id++, round: r + 1, a, b, sa: null, sb: null }); }
      ids.splice(1, 0, ids.pop());
    }
    return games;
  };
  api.knockout = (n) => {
    let size = 1; while (size < n) size *= 2;
    const games = []; let id = 0; const rounds = Math.log2(size);
    for (let i = 0; i < size / 2; i++) { const a = i < n ? i : null, b = size - 1 - i < n ? size - 1 - i : null; games.push({ id: id++, round: 1, slot: i, a, b, sa: null, sb: null }); }
    for (let r = 2; r <= rounds; r++) for (let i = 0; i < size / Math.pow(2, r); i++) games.push({ id: id++, round: r, slot: i, a: null, b: null, sa: null, sb: null });
    return games;
  };
  api.tourCreate = (gid, name, format, teamNames) => {
    if (!name) fail('Please give the tournament a name.');
    const teams = teamNames.filter(Boolean); if (teams.length < 3) fail('A tournament needs at least 3 teams.');
    const palette = ['#00C27A', '#FFC83D', '#FF8A3D', '#4C6FFF', '#E9408A', '#22C3E6', '#A06BFF', '#8BC34A', '#F44336', '#795548', '#607D8B', '#FF5722'];
    const t = { id: ++D().seq, groupId: gid, name, format, createdBy: api.me().id, at: Date.now(), teams: teams.map((n, i) => ({ n, c: palette[i % palette.length] })), games: format === 'knockout' ? api.knockout(teams.length) : api.roundRobin(teams.length) };
    if (format === 'knockout') api.advance(t);
    D().tournaments.push(t); OS.save(); return t;
  };
  api.advance = (t) => {
    // byes and winners flow to the next round
    const rounds = Math.max(...t.games.map((g) => g.round));
    for (let r = 1; r < rounds; r++) t.games.filter((g) => g.round === r).forEach((g) => {
      let w = null;
      if (g.a != null && g.b == null && r === 1) w = g.a; else if (g.b != null && g.a == null && r === 1) w = g.b;
      else if (g.sa != null && g.sb != null && g.sa !== g.sb) w = g.sa > g.sb ? g.a : g.b;
      const nx = t.games.find((x) => x.round === r + 1 && x.slot === Math.floor(g.slot / 2));
      if (nx) { if (g.slot % 2 === 0) nx.a = w; else nx.b = w; }
    });
  };
  api.tourScore = (tid, gameId, sa, sb) => { const t = api.tournament(tid); const g = t.games.find((x) => x.id === gameId); g.sa = sa === '' ? null : +sa; g.sb = sb === '' ? null : +sb; if (t.format === 'knockout') api.advance(t); OS.save(); };
  api.standings = (t) => {
    const rows = t.teams.map((tm, i) => ({ i, n: tm.n, c: tm.c, P: 0, W: 0, D: 0, L: 0, GF: 0, GA: 0, Pts: 0 }));
    t.games.filter((g) => g.sa != null && g.sb != null && g.a != null && g.b != null).forEach((g) => {
      const A = rows[g.a], B = rows[g.b]; A.P++; B.P++; A.GF += g.sa; A.GA += g.sb; B.GF += g.sb; B.GA += g.sa;
      if (g.sa > g.sb) { A.W++; B.L++; A.Pts += 3; } else if (g.sa < g.sb) { B.W++; A.L++; B.Pts += 3; } else { A.D++; B.D++; A.Pts++; B.Pts++; }
    });
    return rows.sort((a, b) => b.Pts - a.Pts || (b.GF - b.GA) - (a.GF - a.GA) || b.GF - a.GF);
  };
  api.tourStatus = (t) => (t.games.every((g) => g.a == null || g.b == null || g.sa != null) ? 'FINISHED' : t.games.some((g) => g.sa != null) ? 'LIVE' : 'NOT STARTED');

  /* ================= training plans ================= */
  api.plans = (gid) => D().plans.filter((p) => p.groupId === gid && !p.deleted && !p.archived);
  api.planDone = (pid, idx) => { const p = D().plans.find((x) => x.id === pid); const me = api.me(); const i = p.done.findIndex((d) => d.idx === idx && d.playerId === me.id); if (i >= 0) p.done.splice(i, 1); else p.done.push({ idx, playerId: me.id, at: Date.now() }); OS.save(); };

  /* ================= notifications & jobs ================= */
  api.notify = (pid, gid, mid, kind, title, body) => {
    D().notifications.push({ id: ++D().seq, playerId: pid, groupId: gid, matchId: mid, kind, title, body, at: Date.now(), read: false });
    const me = api.me();
    if (me && pid === me.id && window.OSNative && OSNative.notify) try { OSNative.notify(title, body || ''); } catch (e) {}
  };
  api.notifications = () => { const me = api.me(); return D().notifications.filter((n) => n.playerId === me.id).sort((a, b) => b.at - a.at).slice(0, 60); };
  api.unreadNotifs = () => api.notifications().filter((n) => !n.read).length;
  api.readAll = () => { api.notifications().forEach((n) => { n.read = true; }); OS.save(); };
  // spec §8.5 + §10.3 — reminders and recurring matches run on open (no cron, no paid push)
  api.makeReminders = () => {
    const now = Date.now();
    D().matches.filter((m) => !m.deleted).forEach((m) => {
      const g = api.group(m.groupId); if (!g) return;
      if (m.repeatWeekly && m.startsAt < now && !m.repeatNext) {
        const n = JSON.parse(JSON.stringify(m)); Object.assign(n, { id: ++D().seq, startsAt: m.startsAt + 7 * OS.DAY, att: [], scoreA: null, scoreB: null, scoreAt: null, teamA: [], teamB: [], teamsLocked: false, lineup: null, live: null, repeatNext: null, createdAt: now, bring: m.bring.map((b) => ({ id: OS.uid(), item: b.item, playerId: null })), carpool: [] });
        n.title = OS.fixWeekday(n.title, n.startsAt);
        n.costs = m.costs.map((c) => Object.assign({}, c, { id: OS.uid() }));
        n.banned = D().members.filter((x) => x.groupId === m.groupId && x.banPending).map((x) => x.playerId);
        D().members.filter((x) => x.groupId === m.groupId && x.banPending).forEach((x) => { x.banPending = false; });
        if (!D().matches.some((x) => x.groupId === m.groupId && !x.deleted && Math.abs(x.startsAt - n.startsAt) < OS.HOUR)) D().matches.push(n);
        m.repeatNext = n.id;
      }
      m.reminded = m.reminded || {};
      if (now > m.startsAt + 24 * OS.HOUR && now < m.startsAt + 45 * OS.DAY) {
        Object.keys(api.shares(m).charge).forEach((k) => {
          const pid = +k; if (m.reminded[pid] || api.payStatus(m, pid) !== 'pending') return;
          const o = api.owed(m, pid); if (!o) return;
          api.notify(pid, m.groupId, m.id, 'reminder', OS.SIGNATURE_NUDGE, 'You still owe ' + OS.money(o, g.currency) + ' for “' + m.title + '” (' + OS.fmtWhen(m.startsAt) + '). Pay, then tap “I’ve paid” in OmniSports.');
          m.reminded[pid] = now;
        });
      }
      if (now > api.deadline(m) - 24 * OS.HOUR && now < api.deadline(m) && !m.nudged) {
        api.members(m.groupId).filter((x) => !api.att(m, x.playerId) && !x.isGuest).forEach((x) => api.notify(x.playerId, m.groupId, m.id, 'nudge', '⏳ Enrolment closes soon', m.title + ' · ' + OS.fmtWhen(m.startsAt)));
        m.nudged = true;
      }
    });
    OS.save();
  };
  api.adminTodos = (gid) => {
    if (!api.amAdmin(gid)) return [];
    const out = [];
    const reported = []; api.matches(gid).forEach((m) => m.att.forEach((a) => { if (a.status === 'reported') reported.push({ m, a }); }));
    if (reported.length) out.push({ icon: '💳', text: reported.length + ' ' + OS.t('payments to confirm'), go: '#/match/' + reported[0].m.id + '/money', act: 'confirmAll' });
    const debt = api.debtors(gid); if (debt.length) out.push({ icon: '📣', text: debt.length + ' ' + OS.t('players still owe'), act: 'shareKouhh', actLabel: OS.t('Remind all') });
    const tops = D().wallet.filter((t) => t.groupId === gid && t.status === 'pending');
    if (tops.length) out.push({ icon: '👛', text: tops.length + ' ' + OS.t('pending top-ups'), go: '#/wallet' });
    const noScore = api.past(gid).filter((m) => OS.hasTeams(m.activity) && m.scoreA == null && m.startsAt > Date.now() - 30 * OS.DAY);
    if (noScore.length) out.push({ icon: '🏁', text: noScore.length + ' ' + OS.t('matches without a score'), go: '#/match/' + noScore[0].id });
    return out;
  };

  /* ================= share text ================= */
  api.matchShareText = (m) => {
    const g = api.group(m.groupId); const ins = api.inList(m);
    const lines = [OS.activity(m.activity).emoji + ' *' + m.title + '*', '🗓 ' + OS.fmtWhen(m.startsAt)];
    if (m.place) lines.push('📍 ' + m.place + (m.mapUrl ? ' ' + m.mapUrl : ''));
    lines.push('👥 ' + ins.length + (m.maxPlayers ? '/' + m.maxPlayers : '') + ' in');
    ins.forEach((a, i) => lines.push((i + 1) + '. ' + api.player(a.playerId).name + (a.isSub ? ' (SUB)' : '') + (a.team ? ' · ' + a.team : '')));
    const w = api.waiting(m); if (w.length) lines.push('⏳ Waiting: ' + w.map((a) => api.player(a.playerId).name).join(', '));
    lines.push('', 'Join on OmniSports → ' + OS.appUrl('#/match/' + m.id));
    return lines.join('\n') + '\n— ' + g.name;
  };
  api.kouhhText = (gid) => {
    const g = api.group(gid); const d = api.debtors(gid);
    const lines = ['💸 *Kouhh list* · ' + g.name, OS.t('These players still owe money:'), ...d.map((x) => '• ' + api.player(x.pid).name + ' — ' + OS.money(x.amount, g.currency) + ' (' + x.matches.map((m) => OS.fmtDate(m.startsAt)).join(', ') + ')'), ''];
    if (g.payInfo) lines.push('💳 ' + OS.t('How to pay') + ': ' + g.payInfo);
    lines.push(OS.t('Then tap “I’ve paid” here') + ' 👉 ' + OS.appUrl('#/home'), '', OS.SIGNATURE_NUDGE);
    return lines.join('\n');
  };
  OS.appUrl = (hash) => { try { const u = new URL(location.href); if (u.protocol.startsWith('http') && !/appassets/.test(u.host)) return u.origin + u.pathname + (hash || ''); } catch (e) {} return 'https://auresslabs.com/solutions/sports/omnisports/app/' + (hash || ''); };
})(window.OS);
