/* OmniSports Adaptive: inclusive and para sport groups.
   - Optional, private support info on a player (mobility, sensory, communication, carer contact, "what helps me"),
     shared only with the organisers of the player's groups, and only after the player (or their carer) switches it on.
   - Carer / guardian mode: a carer answers "I'm in" for the person they support.
   - Buddy and volunteer rota per game, mixed-ability (unified) team balance that never shows anyone's needs.
   - Venue access tags on games, easy-read mode with original pictograms and read-aloud, Adaptive / para sports filter.
   Everything is additive: old data loads unchanged, and nothing is written until someone uses a feature. */
(function (OS) {
  'use strict';
  const { esc, api } = OS;
  const t = (s) => OS.t(s);
  const f = (s, ...a) => t(s).replace(/\{(\d)\}/g, (_, i) => a[+i]);
  const D = () => OS.db;
  const me = () => api.me();
  const g = () => OS.currentGroup();
  const fail = (msg) => { throw new Error(t(msg)); };
  const back = () => '<button class="btn sm ghost" data-a="back">' + OS.icon('back', 'sm flip') + t('Back') + '</button>';
  const routeFn = (pattern) => { const src = new RegExp('^' + pattern.replace(/:(\w+)/g, '([^/]+)') + '$').source; const r = OS.routes.find((x) => x.re.source === src); return r && r.fn; };
  const htmlOf = (r) => (typeof r === 'string' ? r : r && r.html) || '';
  const withHtml = (r, html) => (typeof r === 'string' || !r ? html : { html, after: r.after });

  OS.VERSION = '1.2.0';
  OS.WHATS_NEW = [
    ['♿', 'OmniSports Adaptive', 'Inclusive and para sport groups: support info, carers, buddies and venue access.'],
    ['🔒', 'Private support info', 'Say what helps you play. Only your organisers see it, and only if you switch sharing on.'],
    ['🤝', 'Carers and buddies', 'A carer can answer for the person they support. Each game has a helper and buddy rota.'],
    ['🔊', 'Easy read', 'Big buttons, pictures and read-aloud. Turn it on in Accessibility & support.'],
  ].concat(OS.WHATS_NEW || []);

  /* ======================= pictograms (original drawings, 24 grid) ======================= */
  const PG = {
    yes: '<circle cx="12" cy="12" r="9.5"/><path d="M7.5 12.5l3 3 6-6.5"/>',
    no: '<circle cx="12" cy="12" r="9.5"/><path d="M8.5 8.5l7 7M15.5 8.5l-7 7"/>',
    maybe: '<circle cx="12" cy="12" r="9.5"/><path d="M9.4 9.4a2.7 2.7 0 1 1 3.8 2.5c-.8.4-1.2 1-1.2 1.8v.6"/><path d="M12 17.2v.3"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.4 2"/>',
    place: '<path d="M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0c0 5.2-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
    speak: '<path d="M3.5 9.5H7L11.5 5.5v13L7 14.5H3.5z"/><path d="M15 9a4 4 0 0 1 0 6M17.8 6.3a7.8 7.8 0 0 1 0 11.4"/>',
    step: '<path d="M2.5 19.5h19M2.5 19.5l16-9h3v9"/><path d="M7.5 12.2l3.2-1.8M10.7 10.4l-.4 2.3"/>',
    wheel: '<circle cx="10.5" cy="4" r="1.8"/><path d="M10.5 7.5v5.5h5.5l2.5 5.5M10.5 10h4.5"/><path d="M7.4 11.7a5 5 0 1 0 7 6.3"/>',
    walk: '<circle cx="11" cy="4" r="1.8"/><path d="M11 7.5l-1.5 6 3 3 1 4.5M9.5 13.5l-2 7M10.5 9l3.5 2.5M17 11v9.5M14.5 11H17"/>',
    toilet: '<path d="M6 3.5h5.5v6H6z"/><path d="M4 9.5h14.5a6 6 0 0 1-6 6H9.8A5.8 5.8 0 0 1 4 9.5z"/><path d="M9 15.5l-1 5h7l-1-5"/>',
    parking: '<rect x="4" y="3.5" width="16" height="17" rx="3"/><path d="M9.5 16.5v-9h3.2a2.7 2.7 0 0 1 0 5.4H9.5"/>',
    quiet: '<path d="M3.5 9.5H7L11.5 5.5v13L7 14.5H3.5z"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5"/>',
    shade: '<path d="M3 11.5a9 9 0 0 1 18 0z"/><path d="M12 11.5v7.3a2 2 0 0 1-4 0"/>',
    eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    ear: '<path d="M7 9.5a5 5 0 0 1 10 0c0 3-2.5 3.8-3 6-.4 1.9-1.6 3.5-3.5 3.5A2.5 2.5 0 0 1 8 16.5"/><path d="M10 10a2 2 0 0 1 4 0c0 1.3-1 1.7-1.5 2.5"/>',
    chat: '<path d="M20.5 12a7.5 7.5 0 0 1-11 6.6L4 19.5l1-4.4A7.5 7.5 0 1 1 20.5 12z"/><path d="M8.5 11h7M8.5 14h4.5"/>',
    sign: '<path d="M8 20v-6.5L5.5 10a1.3 1.3 0 0 1 2-1.6L9.5 11V4.5a1.3 1.3 0 0 1 2.6 0V10M12.1 9.5V3.8a1.3 1.3 0 0 1 2.6 0V10M14.7 10V5a1.3 1.3 0 0 1 2.6 0v5M17.3 10V7.5a1.3 1.3 0 0 1 2.6 0v6c0 3.5-2.2 6.5-6 6.5H8"/>',
    picture: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M4 18l5-4.5 3.5 3 3-2.5 4.5 4"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    person: '<circle cx="12" cy="6.5" r="3"/><path d="M5.5 20.5v-2a6.5 6.5 0 0 1 13 0v2"/>',
    buddy: '<circle cx="7.5" cy="6" r="2.3"/><circle cx="16.5" cy="6" r="2.3"/><path d="M4 20.5V14a3.5 3.5 0 0 1 7 0M13 14a3.5 3.5 0 0 1 7 0v6.5M11 15h2"/>',
    carer: '<path d="M12 12.6c-1.2-2-4.6-1.7-4.6.8 0 1.8 2.3 3.3 4.6 4.8 2.3-1.5 4.6-3 4.6-4.8 0-2.5-3.4-2.8-4.6-.8z"/><path d="M2.5 20.5h4l3-1h5.5l6.5-4.5"/><circle cx="12" cy="5.5" r="2.5"/>',
    helps: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2.5"/>',
    share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6"/>',
    pencil: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
    key: '<circle cx="8" cy="14" r="4"/><path d="M11 11.5L20 3M16.5 6.5l2.5 2.5M14 9l2 2"/>',
    cone: '<path d="M9.8 4h4.4l4 15H5.8z"/><path d="M4 19.5h16M8.2 13h7.6M9.3 8.8h5.4"/>',
    first: '<rect x="3.5" y="6.5" width="17" height="13" rx="2"/><path d="M9 6.5V4.5h6v2M12 10v6M9 13h6"/>',
    car: '<path d="M5 17h14M6 17v2M18 17v2M4 13l2-6h12l2 6v4H4z"/><path d="M7.5 14h.01M16.5 14h.01"/>',
    team: '<circle cx="12" cy="5.5" r="2.3"/><circle cx="5" cy="9" r="2"/><circle cx="19" cy="9" r="2"/><path d="M8.5 20v-4.5a3.5 3.5 0 0 1 7 0V20M2 19v-2.5A3 3 0 0 1 6.5 14M22 19v-2.5a3 3 0 0 0-4.5-2.5"/>',
    ball: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5l4 3-1.5 4.5h-5L8 10.5z"/><path d="M12 3v4.5M16 10.5l4.5-1.5M14.5 15l2.5 4M9.5 15L7 19M8 10.5L3.5 9"/>',
    star: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/>',
  };
  OS.pg = (n, cls) => '<svg class="pg ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (PG[n] || PG.star) + '</svg>';

  /* ======================= read aloud (speechSynthesis, free, on the device) ======================= */
  const VOICE_LANG = { en: 'en-GB', ar: 'ar-SA', fr: 'fr-FR', es: 'es-ES' };
  OS.canSpeak = () => !!(window.speechSynthesis && window.SpeechSynthesisUtterance);
  OS.speak = (text) => {
    if (!OS.canSpeak()) { OS.toast(t('Read aloud is not available on this device.'), true); return false; }
    const s = window.speechSynthesis;
    if (s.speaking) { s.cancel(); return false; }
    const u = new SpeechSynthesisUtterance(String(text).replace(/[\u{1F000}-\u{1FAFF}☀-➿]/gu, ''));
    u.lang = VOICE_LANG[OS.lang] || 'en-GB'; u.rate = 0.9;
    const v = (s.getVoices() || []).find((x) => x.lang && x.lang.toLowerCase().startsWith(OS.lang));
    if (v) u.voice = v;
    s.speak(u); return true;
  };
  OS.on('speak', (_, el) => { const txt = el.dataset.say || (el.closest('[data-say-root]') || {}).innerText || ''; OS.speak(txt); });

  /* ======================= catalogue helpers ======================= */
  OS.isAdaptiveActivity = (name) => !!OS.activity(name).adaptive;
  OS.isAdaptiveGroup = (gr) => !!gr && (!!gr.adaptive || OS.isAdaptiveActivity(gr.activity));
  OS.ADAPTIVE_EXAMPLES = OS.ACTIVITIES.filter((a) => a.adaptive);

  /* ======================= venue access tags ======================= */
  OS.VENUE_TAGS = [['step', 'Step-free', 'step'], ['toilet', 'Accessible toilet', 'toilet'], ['parking', 'Accessible parking', 'parking'], ['quiet', 'Quiet area', 'quiet'], ['shade', 'Shade', 'shade']];
  const tagsOf = (m) => (Array.isArray(m && m.access) ? m.access : []).filter((k) => OS.VENUE_TAGS.some((x) => x[0] === k));
  OS.venueChips = (m, compact) => {
    const tags = tagsOf(m); if (!tags.length) return '';
    return '<ul class="vtags' + (compact ? ' compact' : '') + '" aria-label="' + esc(t('Venue access')) + '">' + tags.map((k) => { const x = OS.VENUE_TAGS.find((y) => y[0] === k); return '<li class="vtag">' + OS.pg(x[2]) + '<span>' + esc(t(x[1])) + '</span></li>'; }).join('') + '</ul>';
  };

  /* ======================= support info (special-category data: minimum, private, deletable) ======================= */
  OS.ACCESS_V = 1; // version of the consent text below; a new text asks people again
  OS.MOBILITY = [['', 'Nothing to add', 'person'], ['wheelchair', 'I use a wheelchair', 'wheel'], ['aid', 'I use a walking aid', 'walk'], ['stepfree', 'Step-free access helps me', 'step']];
  OS.SENSORY = [['vision', 'Low vision or blind', 'eye'], ['hearing', 'Deaf or hard of hearing', 'ear'], ['quiet', 'A quiet space helps me', 'quiet']];
  OS.COMMS = [['', 'No preference', 'chat'], ['text', 'Written messages', 'chat'], ['voice', 'Voice notes or a call', 'phone'], ['easy', 'Easy read with pictures', 'picture'], ['sign', 'Sign language', 'sign'], ['carer', 'Through my carer', 'carer']];
  const links = () => D().carerLinks || [];
  api.carersOf = (pid) => links().filter((l) => l.personId === pid).map((l) => l.carerId).filter((id) => !api.player(id).deleted);
  api.supportedBy = (cid) => links().filter((l) => l.carerId === cid).map((l) => l.personId).filter((id) => !api.player(id).deleted);
  api.isCarerOf = (cid, pid) => links().some((l) => l.carerId === cid && l.personId === pid);
  // "own account" = anyone with a phone number, a PIN or a past registration. Only people added without a phone
  // (a child or someone a carer added) have no account; a PIN reset does not change this.
  api.ownAccount = (p) => !!(p && (p.phone || p.pinHash || p.registeredAt));
  api.canManage = (pid) => { const m = me(); return !!m && (m.id === pid || api.isCarerOf(m.id, pid)); };
  api.canActFor = (pid, gid) => { const m = me(); return !!m && api.isCarerOf(m.id, pid) && !!api.member(gid, pid); };
  // organisers = real group admins (not the platform owner): the people who run the game
  api.isOrganiser = (gid, pid) => { const x = api.member(gid, pid); return !!(x && x.isAdmin); };
  api.access = (pid) => { const a = api.player(pid).access; return a && typeof a === 'object' ? a : null; };
  api.hasAccess = (a) => !!a && !!(a.mobility || (a.sensory && a.sensory.length) || a.comm || a.helps || (a.carer && (a.carer.name || a.carer.phone)));
  // sharing is consented per group: only organisers of a group the person ticked can see it. A group joined
  // later (or one an admin adds them to by phone) sees nothing until the person, or their carer, says yes.
  api.shareGroups = (a) => (a && a.share && Array.isArray(a.groups) ? a.groups : []);
  api.sharedNeeds = (gid, pid) => {
    const m = me(); if (!m || !api.isOrganiser(gid, m.id) || !api.member(gid, pid)) return null;
    const a = api.access(pid); return a && api.shareGroups(a).includes(gid) && api.hasAccess(a) ? a : null;
  };
  // groups the person is in that were never offered to them (someone who shares with at least one group)
  api.shareAskable = (pid) => {
    const a = api.access(pid); if (!a || !a.share || !api.hasAccess(a)) return [];
    const done = new Set([...(a.groups || []), ...(a.asked || [])]);
    return api.groupsOf(pid).filter((gr) => !done.has(gr.id));
  };
  api.answerShare = (pid, gid, yes) => {
    if (!api.canManage(pid)) fail('Only the player or their carer can change this.');
    const p = api.player(pid); const a = api.access(pid); if (!a || !api.member(gid, pid)) return;
    if (me().id !== pid && api.ownAccount(p)) fail('Only the player can turn sharing on.');
    a.asked = [...new Set([...(a.asked || []), gid])];
    if (yes) { a.groups = [...new Set([...(a.groups || []), gid])]; a.share = true; a.consentAt = Date.now(); a.consentBy = me().id; }
    OS.save();
  };
  // upgrade: data shared before per-group consent keeps going only to the groups the person was already in when
  // they agreed (membership addedAt <= consentAt). Groups joined later, or with no join date, are not shared and
  // stay askable, so the person (or their carer) is asked about each of them instead of sharing widening silently.
  api.migrateShare = () => {
    let ch = false;
    D().players.forEach((p) => {
      const a = p.access; if (!a || typeof a !== 'object' || Array.isArray(a.groups)) return;
      const at = a.consentAt || 0;
      a.groups = a.share && at ? api.groupsOf(p.id).filter((gr) => { const m = api.member(gr.id, p.id) || {}; return typeof m.addedAt === 'number' && m.addedAt <= at; }).map((gr) => gr.id) : [];
      a.asked = a.groups.slice(); ch = true;
    });
    if (ch) OS.save();
  };
  const load0 = OS.load;
  OS.load = async () => { const db = await load0(); api.migrateShare(); return db; };
  const pick = (v, list) => (list.some((x) => x[0] === v) ? v : '');
  api.saveAccess = (pid, o) => {
    if (!api.canManage(pid)) fail('Only the player or their carer can change this.');
    const p = api.player(pid); const old = api.access(pid) || {};
    const a = {
      mobility: pick(o.mobility, OS.MOBILITY),
      sensory: (o.sensory || []).filter((k) => OS.SENSORY.some((x) => x[0] === k)),
      comm: pick(o.comm, OS.COMMS),
      helps: String(o.helps || '').trim().slice(0, 280),
      carer: { name: String(o.carerName || '').trim().slice(0, 60), phone: String(o.carerPhone || '').replace(/\D/g, '').slice(0, 15) },
      share: false, groups: [], v: OS.ACCESS_V, updatedAt: Date.now(), updatedBy: me().id,
    };
    const byOther = me().id !== pid;
    if (byOther && !o.guardian) fail('Please confirm you are their carer or guardian.');
    // which groups' organisers may see it: the ticked groups (form), or with share:true and no list, the
    // groups already consented to, else every group the person is in now
    const mineG = api.groupsOf(pid).map((gr) => gr.id); const oldG = api.shareGroups(old);
    let groups = Array.isArray(o.groups) ? o.groups.map(Number) : o.share ? (oldG.length ? oldG : mineG) : [];
    groups = [...new Set(groups)].filter((id) => mineG.includes(id) || oldG.includes(id));
    // an adult with their own account decides about sharing; their carer may only edit the details
    if (byOther && api.ownAccount(p)) {
      if (groups.some((id) => !oldG.includes(id))) fail('Only the player can turn sharing on.');
      groups = oldG.slice(); a.asked = (old.asked || []).slice();
    } else a.asked = [...new Set([...(old.asked || []), ...mineG])];
    a.groups = groups; a.share = groups.length > 0;
    if (a.share) { const same = groups.every((id) => oldG.includes(id)) && old.v === OS.ACCESS_V; a.consentAt = same ? old.consentAt : Date.now(); a.consentBy = same ? old.consentBy : me().id; }
    if (!a.carer.name && !a.carer.phone) delete a.carer;
    if (!api.hasAccess(a)) { delete p.access; OS.save(); return null; }
    p.access = a; OS.save(); return a;
  };
  api.deleteAccess = (pid) => { if (!api.canManage(pid)) fail('Only the player or their carer can change this.'); delete api.player(pid).access; OS.save(); };
  api.linkCarer = (personId, carerId) => {
    const m = me(); if (!m) return;
    const shared = api.groupsOf(personId).some((gr) => api.isOrganiser(gr.id, m.id));
    if (personId === carerId) fail('Choose someone else as the carer.');
    if (m.id !== personId) {
      if (api.ownAccount(api.player(personId))) fail('Only the player can add a carer.');
      // an existing carer may add another one; an organiser only for someone who has no carer yet
      if (!api.isCarerOf(m.id, personId)) {
        if (!shared) fail('Only the player or an organiser can add a carer.');
        if (api.carersOf(personId).length) fail('They already have a carer. Only their carer can change this.');
      }
    }
    if (!api.isCarerOf(carerId, personId)) { (D().carerLinks = D().carerLinks || []).push({ carerId, personId, by: m.id, at: Date.now() }); api.notify(carerId, null, null, 'carer', '🤝 ' + api.player(personId).name, 'You can now answer for them in OmniSports.'); }
    OS.save();
  };
  api.unlinkCarer = (personId, carerId) => {
    const m = me(); const l = links().find((x) => x.carerId === carerId && x.personId === personId); if (!m || !l) return;
    // the player, that carer or another carer of the same person; an organiser only a link they made themselves
    const shared = api.groupsOf(personId).some((gr) => api.isOrganiser(gr.id, m.id));
    if (m.id !== personId && m.id !== carerId && !api.isCarerOf(m.id, personId) && !(shared && l.by === m.id)) fail('Only the player or their carer can remove this.');
    D().carerLinks = links().filter((l) => !(l.carerId === carerId && l.personId === personId)); api.cleanupOrphans(); OS.save();
  };
  // nobody left to look after it: support info of a person without an account and without a carer is removed,
  // and rota roles stop pointing at deleted players
  api.cleanupOrphans = () => {
    D().players.forEach((p) => { if (p.access && !api.ownAccount(p) && !api.carersOf(p.id).length) delete p.access; });
    D().matches.forEach((m) => (m.rota || []).forEach((s) => { if (s.pairPid && api.player(s.pairPid).deleted) s.pairPid = null; if (s.playerId && api.player(s.playerId).deleted) s.playerId = null; }));
  };
  // a carer adds the person they support to one of their groups (no phone or account needed)
  api.addSupported = (gid, name) => {
    const m = me(); if (!api.member(gid, m.id)) fail('Choose one of your groups.');
    name = String(name || '').trim(); if (name.length < 2) fail('Please enter their name.');
    const p = { id: ++D().seq, name, phone: '', emoji: '🙂', createdAt: Date.now(), approved: true, prefs: {}, pinHash: null };
    D().players.push(p);
    D().members.push({ groupId: gid, playerId: p.id, isAdmin: false, isGuest: false, active: true, yellow: 0, avail: 'available', addedAt: Date.now() });
    (D().carerLinks = D().carerLinks || []).push({ carerId: m.id, personId: p.id, by: m.id, at: Date.now() });
    api.sysPost(gid, null, '🤝 ' + m.name + ' added ' + name + '.');
    OS.save(); return p;
  };
  // registering takes over your own record: carer links made by someone else are dropped (add your carer
  // yourself), and sharing someone else turned on is switched off until you turn it on
  const reg0 = api.register;
  api.register = async (o) => {
    const p = await reg0(o);
    if (p && D().carerLinks) D().carerLinks = D().carerLinks.filter((l) => l.personId !== p.id || l.by === p.id);
    // support info someone else wrote (a carer, or the previous holder of this number) is removed: the new
    // account holder adds their own
    if (p && p.access && p.access.updatedBy !== p.id) delete p.access;
    OS.save(); return p;
  };
  // resetting a PIN hands the record to whoever registers next with that number, so the support info and the
  // carers the player chose go with the reset; they can add them again
  const rp0 = api.resetPin;
  api.resetPin = (gid, pid) => {
    rp0(gid, pid); const p = api.player(pid);
    delete p.access;
    // as a carer too: the next holder of this number must not answer for, or read, the people they supported.
    // Anyone left with no carer and no account of their own loses their support info (never exposed).
    if (D().carerLinks) D().carerLinks = D().carerLinks.filter((l) => l.personId !== pid && l.carerId !== pid);
    api.cleanupOrphans(); OS.save();
  };
  OS.on('resetPin', async (pid) => {
    const n = api.supportedBy(+pid).length;
    const body = t('They will register again with a new PIN.') + ' ' + t('Their support info is removed too; they can add it again.') + (n ? ' ' + f(n === 1 ? 'They are a carer for 1 person. That link is removed; if they have no other carer, they lose their support info.' : 'They are a carer for {0} people. Those links are removed; anyone left without a carer loses their support info.', n) : '');
    if (await OS.confirm(t('Reset PIN?'), body, t('Reset'), n > 0)) { api.resetPin(g().id, +pid); OS.toast(t('PIN reset')); }
  });
  // leaving OmniSports also removes support info and carer links
  const del0 = api.deleteAccount;
  api.deleteAccount = () => {
    const m = me(); if (!m) return del0();
    if (api.isOwner(m)) return del0();
    delete m.access;
    if (D().carerLinks) D().carerLinks = D().carerLinks.filter((l) => l.carerId !== m.id && l.personId !== m.id);
    const r = del0(); api.cleanupOrphans(); OS.save(); return r;
  };

  /* ======================= buddy / volunteer rota ======================= */
  OS.ROTA_ROLES = [['buddy', 'Buddy', 'buddy'], ['welcome', 'Welcome & guide', 'person'], ['setup', 'Set-up', 'cone'], ['score', 'Scorer / timer', 'clock'], ['firstaid', 'First aid', 'first'], ['lift', 'Lift / transport', 'car']];
  const roleOf = (k) => OS.ROTA_ROLES.find((x) => x[0] === k) || OS.ROTA_ROLES[0];
  const needAdmin = (gid) => { if (!api.amAdmin(gid)) fail('Only an admin can do this.'); };
  api.rotaStart = (mid) => { const m = api.match(mid); needAdmin(m.groupId); if (!m.rota) m.rota = ['buddy', 'buddy', 'welcome', 'setup', 'score', 'firstaid'].map((role) => ({ id: OS.uid(), role, playerId: null, pairPid: null })); OS.save(); };
  api.rotaAdd = (mid, role) => { const m = api.match(mid); needAdmin(m.groupId); (m.rota = m.rota || []).push({ id: OS.uid(), role: roleOf(role)[0], playerId: null, pairPid: null }); OS.save(); };
  api.rotaRemove = (mid, sid) => { const m = api.match(mid); needAdmin(m.groupId); m.rota = (m.rota || []).filter((s) => s.id !== sid); OS.save(); };
  api.rotaClaim = (mid, sid) => {
    const m = api.match(mid); const s = (m.rota || []).find((x) => x.id === sid); const pid = me().id; if (!s) return;
    if (!api.member(m.groupId, pid)) fail('Join the group first.');
    if (s.playerId && s.playerId !== pid) fail('Someone already took this role.');
    s.playerId = s.playerId === pid ? null : pid; OS.save(); return !!s.playerId;
  };
  api.rotaAssign = (mid, sid, pid, pairPid) => { const m = api.match(mid); needAdmin(m.groupId); const s = (m.rota || []).find((x) => x.id === sid); if (!s) return; if (pid !== undefined) s.playerId = pid || null; if (pairPid !== undefined) s.pairPid = pairPid || null; OS.save(); };
  // who may see a buddy pairing: organisers, the buddy, the person and their carers. Others see only "Buddy ✓".
  const seesPair = (m, s) => { const id = me().id; return api.isOrganiser(m.groupId, id) || s.playerId === id || s.pairPid === id || (s.pairPid && api.isCarerOf(id, s.pairPid)); };

  /* ======================= mixed-ability (unified) teams ======================= */
  OS.UNIFIED = [['', 'Not set'], ['athlete', 'Athlete'], ['partner', 'Partner']];
  api.balanceMixed = (mid) => {
    const m = api.match(mid); needAdmin(m.groupId);
    if (m.teamsLocked) fail('Unlock the teams first.');
    const ids = api.inList(m).filter((a) => !a.isSub).map((a) => a.playerId);
    const elo = api.elo(m.groupId, m.activity); const r = (pid) => elo.rating(pid);
    // groups used only inside this function; the result never names them
    const cat = (pid) => { const x = api.member(m.groupId, pid) || {}; if (x.unified) return x.unified; return api.sharedNeeds(m.groupId, pid) ? 'support' : 'open'; };
    const keep = (pid) => OS.isKeeperRole((api.member(m.groupId, pid) || {}).role || '');
    const A = [], B = []; const sumR = (T) => OS.sum(T.map(r));
    const order = ['athlete', 'support', 'partner', 'open'];
    const byCat = {}; ids.forEach((pid) => { const c = keep(pid) ? 'keeper' : cat(pid); (byCat[c] = byCat[c] || []).push(pid); });
    ['keeper'].concat(order).forEach((c) => {
      (byCat[c] || []).sort((a, b) => r(b) - r(a)).forEach((pid) => {
        const toA = A.length < B.length || (A.length === B.length && (A.filter((x) => (keep(x) ? 'keeper' : cat(x)) === c).length < B.filter((x) => (keep(x) ? 'keeper' : cat(x)) === c).length || (A.filter((x) => (keep(x) ? 'keeper' : cat(x)) === c).length === B.filter((x) => (keep(x) ? 'keeper' : cat(x)) === c).length && sumR(A) <= sumR(B))));
        (toA ? A : B).push(pid);
      });
    });
    // swap like-for-like only, so the mix stays even, while it narrows the rating gap
    const key = (pid) => (keep(pid) ? 'keeper' : cat(pid));
    const gap = () => Math.abs(sumR(A) - sumR(B));
    for (let it = 0, improved = true; improved && it < 60; it++) {
      improved = false;
      for (let i = 0; i < A.length && !improved; i++) for (let j = 0; j < B.length && !improved; j++) {
        if (key(A[i]) !== key(B[j])) continue;
        const g0 = gap(); [A[i], B[j]] = [B[j], A[i]]; if (gap() < g0 - 0.01) improved = true; else [A[i], B[j]] = [B[j], A[i]];
      }
    }
    api.setTeams(mid, A, B); m.lineup = null; OS.save(); return api.winProb(m);
  };

  /* ======================= easy read ======================= */
  OS.easyOn = () => !!OS.prefs().easy;
  const at0 = OS.applyTheme;
  OS.applyTheme = () => { at0(); document.documentElement.dataset.easy = OS.easyOn() ? '1' : '0'; };
  const sayDate = (ms) => new Date(ms).toLocaleDateString(OS.locale(), { weekday: 'long', day: 'numeric', month: 'long' });
  const statusOf = (m, pid) => { const a = api.att(m, pid); if (!a) return ''; if (a.answer === 'in' && !a.dropped) return 'in'; return a.answer; };
  const statusText = (st, other) => (st === 'in' || st === 'waiting' ? t(other ? 'Coming' : 'You said: I will come') + (st === 'waiting' ? ' · ' + t('Waiting list') : '') : st === 'absent' ? t(other ? 'Not coming' : 'You said: I can’t come') : st === 'maybe' ? t(other ? 'Not sure' : 'You said: I am not sure') : t(other ? 'No answer yet' : 'You have not answered yet'));
  OS.easyCard = (m, pid) => {
    pid = pid || me().id; const p = api.player(pid); const other = pid !== me().id; const st = statusOf(m, pid);
    const past = api.isPast(m); const closed = !m.selfEnrol && !api.amAdmin(m.groupId);
    const lines = [['ball', m.activity + (m.title && m.title !== m.activity ? ' · ' + m.title : '')], ['cal', sayDate(m.startsAt)], ['clock', OS.fmtTime(m.startsAt)]];
    if (m.place) lines.push(['place', m.place]);
    const tags = tagsOf(m).map((k) => t(OS.VENUE_TAGS.find((x) => x[0] === k)[1]));
    const say = (other ? p.name + '. ' : '') + lines.map((l) => l[1]).join('. ') + '. ' + (tags.length ? t('Venue access') + ': ' + tags.join(', ') + '. ' : '') + statusText(st, other) + '. ' + (past ? '' : t(other ? 'Will they come?' : 'Will you come?'));
    const b = (ans, label, icon) => '<button class="ez ez-' + ans + '" data-a="easyRsvp" data-v="' + m.id + ':' + ans + ':' + pid + '" aria-pressed="' + ((st === ans || (ans === 'in' && st === 'waiting')) ? 'true' : 'false') + '">' + OS.pg(icon) + '<span>' + esc(t(label)) + '</span></button>';
    return '<section class="card ezcard" aria-label="' + esc(t('Easy read')) + '"><div class="row between" style="gap:8px"><h2 class="ez-h">' + (other ? esc(p.name) : esc(t('Easy read'))) + '</h2><button class="btn ghost ez-say" data-a="speak" data-say="' + esc(say) + '">' + OS.pg('speak') + '<span>' + esc(t('Read aloud')) + '</span></button></div>' +
      '<ul class="ez-lines">' + lines.map(([ic, txt]) => '<li>' + OS.pg(ic) + '<span>' + esc(txt) + '</span></li>').join('') + '</ul>' + OS.venueChips(m) +
      '<p class="ez-status" role="status">' + esc(statusText(st, other)) + '</p>' +
      (past || closed ? '' : '<p class="ez-q">' + esc(t(other ? 'Will they come?' : 'Will you come?')) + '</p><div class="ez-btns">' + b('in', other ? 'Yes, coming' : 'Yes, I will come', 'yes') + b('absent', other ? 'No, not coming' : 'No, I can’t come', 'no') + b('maybe', 'Not sure', 'maybe') + '</div>') + '</section>';
  };
  OS.on('easyRsvp', (v) => {
    const [mid, ans, pid] = v.split(':'); const self = me().id; const forPid = +pid === self ? undefined : +pid;
    const m = api.match(+mid); const a = api.att(m, forPid || self);
    const msg = api.enrol(+mid, ans, ans === 'in' ? 'any' : undefined, forPid);
    if (forPid) api.notify(forPid, m.groupId, m.id, 'carer', '🤝 ' + api.player(self).name, (ans === 'in' ? 'Said you are coming to ' : ans === 'absent' ? 'Said you can’t come to ' : 'Said you are not sure about ') + m.title + '.');
    OS.refresh(); OS.toast(forPid ? '✓ ' + t('Saved') : t(msg)); OS.haptic(a ? 15 : 30);
  });

  /* ======================= screens: Accessibility & support hub ======================= */
  const accLine = (a) => {
    if (!api.hasAccess(a)) return '<span class="muted">' + esc(t('Nothing added yet')) + '</span>';
    const bits = [];
    if (a.mobility) bits.push(OS.pg(OS.MOBILITY.find((x) => x[0] === a.mobility)[2]) + esc(t(OS.MOBILITY.find((x) => x[0] === a.mobility)[1])));
    (a.sensory || []).forEach((k) => { const x = OS.SENSORY.find((y) => y[0] === k); if (x) bits.push(OS.pg(x[2]) + esc(t(x[1]))); });
    if (a.comm) { const x = OS.COMMS.find((y) => y[0] === a.comm); bits.push(OS.pg(x[2]) + esc(t(x[1]))); }
    if (a.helps) bits.push(OS.pg('helps') + esc(a.helps));
    if (a.carer && (a.carer.name || a.carer.phone)) bits.push(OS.pg('carer') + esc(t('Carer')) + ': ' + esc(a.carer.name || '') + (a.carer.phone ? ' · ' + OS.ltr('+' + esc(a.carer.phone)) : ''));
    return '<ul class="acc-list">' + bits.map((b) => '<li>' + b + '</li>').join('') + '</ul>';
  };
  const shareBadge = (a) => (api.shareGroups(a).length && api.hasAccess(a) ? '<span class="acc-state on">' + OS.pg('share') + esc(f('Shared with organisers of {0}', api.shareGroups(a).map((id) => (api.group(id) || {}).name).filter(Boolean).join(', '))) + '</span>' : '<span class="acc-state">' + OS.pg('lock') + esc(t('Private: only you and your carer')) + '</span>');
  OS.shareAsk = () => {
    const m = me(); if (!m) return '';
    const ppl = [m.id].concat(api.supportedBy(m.id).filter((pid) => !api.ownAccount(api.player(pid))));
    return ppl.map((pid) => api.shareAskable(pid).map((gr) => '<div class="card acc-ask" role="group" aria-labelledby="ask' + pid + '-' + gr.id + '"><div class="row" style="gap:10px">' + OS.pg('share', 'lg') + '<div class="grow"><b id="ask' + pid + '-' + gr.id + '">' + esc(t('New group: share with its organisers?')) + '</b><br><span class="small muted">' + esc(pid === m.id ? gr.name : f('{0} in {1}', api.player(pid).name, gr.name)) + '</span></div></div>' +
      '<p class="small muted" style="margin:8px 0">' + esc(t('Your support info is shared with your other groups. This group sees nothing unless you say yes.')) + '</p>' +
      '<div class="btnrow"><button class="btn primary" data-a="shareAnswer" data-v="' + pid + ':' + gr.id + ':1">' + t('Share') + '</button><button class="btn ghost" data-a="shareAnswer" data-v="' + pid + ':' + gr.id + ':0">' + t('Don’t share') + '</button></div></div>').join('')).join('');
  };
  OS.on('shareAnswer', (v) => { const [pid, gid, yes] = v.split(':').map(Number); api.answerShare(pid, gid, !!yes); OS.refresh(); OS.toast(yes ? t('Saved and shared with your organisers') : t('Saved. Private.')); });
  const personCard = (pid, self) => {
    const p = api.player(pid); const a = api.access(pid);
    return '<div class="card acc-card"><div class="row" style="gap:12px">' + OS.av(p, 'md') + '<div class="grow"><h3 class="ell" style="margin:0">' + esc(p.name) + '</h3>' + shareBadge(a) + '</div></div>' + accLine(a) +
      '<div class="btnrow" style="margin-top:12px"><button class="btn primary" data-a="accessEdit" data-v="' + pid + '">' + OS.pg('pencil') + (api.hasAccess(a) ? t('Change') : t('Add support info')) + '</button>' + (api.hasAccess(a) ? '<button class="btn ghost danger-text" data-a="accessDelete" data-v="' + pid + '">' + OS.icon('trash', 'sm') + t('Delete') + '</button>' : '') + '</div></div>';
  };
  OS.route('/access', () => {
    const p = me(); const prefs = OS.prefs();
    const carers = api.carersOf(p.id); const supported = api.supportedBy(p.id);
    return back() + '<h1 style="margin:14px 0 4px">' + t('Accessibility & support') + '</h1><p class="muted" style="margin:0 0 14px">' + esc(t('Everything here is optional. Add only what helps you play.')) + '</p>' +
      '<div class="card"><label class="switch"><span class="row" style="gap:10px">' + OS.pg('picture', 'lg') + '<span><b>' + esc(t('Easy read')) + '</b><br><span class="small muted">' + esc(t('Big buttons, pictures and read-aloud.')) + '</span></span></span><input type="checkbox" data-a="easyToggle"' + (prefs.easy ? ' checked' : '') + '></label>' +
      '<label class="switch"><span><b>' + esc(t('Large text')) + '</b></span><input type="checkbox" data-a="large"' + (prefs.large ? ' checked' : '') + '></label>' +
      '<button class="btn ghost block" style="margin-top:6px" data-a="speak" data-say="' + esc(t('This is how read-aloud sounds. Tap the speaker on any easy-read card.')) + '">' + OS.pg('speak') + t('Try read-aloud') + '</button></div>' +
      OS.shareAsk() + OS.sec('My support info') + personCard(p.id, true) +
      OS.sec('Carers') + '<div class="card"><p class="small muted" style="margin-top:0">' + esc(t('A carer can answer “I’m in” for you and help with your support info.')) + '</p>' +
      (carers.length ? '<div class="list">' + carers.map((cid) => '<div class="li">' + OS.av(api.player(cid), 'sm') + '<span class="grow ttl">' + esc(api.player(cid).name) + '</span><button class="btn sm ghost" data-a="carerRemove" data-v="' + p.id + ':' + cid + '">' + t('Remove') + '</button></div>').join('') + '</div>' : '') +
      '<button class="btn ghost block" style="margin-top:8px" data-a="carerAdd" data-v="' + p.id + '">' + OS.pg('carer') + t('Add a carer') + '</button></div>' +
      OS.sec('People I support') + (supported.length ? supported.map((pid) => personCard(pid, false) + '<div class="btnrow" style="margin:-4px 0 12px"><button class="btn sm ghost" data-a="carerRemove" data-v="' + pid + ':' + p.id + '">' + t('Stop supporting') + '</button></div>').join('') : '<p class="small muted">' + esc(t('If you are a parent, carer or guardian, add the person you support. You can then answer for them.')) + '</p>') +
      '<button class="btn ghost block" data-a="supportAdd">' + OS.pg('buddy') + t('Add someone I support') + '</button>' +
      OS.sec('Adaptive / para sports') + '<div class="chips adx">' + OS.ADAPTIVE_EXAMPLES.map((a) => '<button class="fchip adx-chip" data-a="adaptiveGroup" data-v="' + esc(a.name) + '">' + a.emoji + ' ' + esc(t(a.name)) + '</button>').join('') + '</div><p class="tiny muted">' + esc(t('Tap one to start a group. Clubs pay their normal season price: no extra charge for adaptive features. Players, carers and disability NGOs use OmniSports free.')) + '</p>' +
      OS.sec('Your privacy') + OS.privacyCard();
  });
  OS.privacyCard = () => '<div class="card flat privacy"><p><b>' + esc(t('Why we ask')) + '</b> ' + esc(t('So your organiser can plan a game that works for you, for example step-free access, a buddy or a quiet space.')) + '</p>' +
    '<p><b>' + esc(t('What we keep')) + '</b> ' + esc(t('Only what you choose to add. No diagnoses or medical records.')) + '</p>' +
    '<p><b>' + esc(t('Who sees it')) + '</b> ' + esc(t('You and your carer. Your group organisers see it only if you switch sharing on. Other players never see it.')) + '</p>' +
    '<p style="margin-bottom:0"><b>' + esc(t('Your choice')) + '</b> ' + esc(t('Change it, stop sharing or delete it at any time. Under Qatar’s data protection law (PDPPL) this is treated as sensitive personal data.')) + '</p></div>';
  OS.on('easyToggle', (_, el) => setTimeout(() => { OS.setDisplay({ easy: el.checked }); OS.toast(el.checked ? t('Easy read is on') : t('Easy read is off')); }, 0));

  /* ---------- support info form ---------- */
  const opt = (type, name, val, label, icon, on) => '<label class="adopt"><input class="vh" type="' + type + '" name="' + name + '" value="' + esc(val) + '"' + (on ? ' checked' : '') + '>' + OS.pg(icon) + '<span>' + esc(t(label)) + '</span></label>';
  OS.on('accessEdit', (v) => {
    const pid = +v; if (!api.canManage(pid)) fail('Only the player or their carer can change this.');
    const p = api.player(pid); const a = api.access(pid) || {}; const self = pid === me().id;
    const grs = api.groupsOf(pid); const sg = api.shareGroups(a); const lock = !self && api.ownAccount(p);
    OS.sheet('<h2>' + esc(self ? t('My support info') : f('Support info for {0}', p.name)) + '</h2><p class="small muted" style="margin-top:-6px">' + esc(t('Optional. Add only what helps. No diagnoses or medical details.')) + '</p>' +
      '<form data-f="accessSave" class="accform"><input type="hidden" name="pid" value="' + pid + '">' +
      '<fieldset><legend>' + OS.pg('wheel') + t('Getting around') + '</legend><div class="adopts">' + OS.MOBILITY.map(([k, l, ic]) => opt('radio', 'mobility', k, l, ic, (a.mobility || '') === k)).join('') + '</div></fieldset>' +
      '<fieldset><legend>' + OS.pg('eye') + t('Seeing, hearing and noise') + '</legend><div class="adopts">' + OS.SENSORY.map(([k, l, ic]) => opt('checkbox', 'sens[]', k, l, ic, (a.sensory || []).includes(k))).join('') + '</div></fieldset>' +
      '<fieldset><legend>' + OS.pg('chat') + t('How to talk to me') + '</legend><div class="adopts">' + OS.COMMS.map(([k, l, ic]) => opt('radio', 'comm', k, l, ic, (a.comm || '') === k)).join('') + '</div></fieldset>' +
      '<fieldset><legend>' + OS.pg('carer') + t('Carer contact') + '</legend><div class="grid2"><div class="field"><label for="acn">' + t('Name') + '</label><input class="input" id="acn" name="carerName" maxlength="60" autocomplete="off" value="' + esc((a.carer || {}).name || '') + '"></div><div class="field"><label for="acp">' + t('Mobile number') + '</label><input class="input" id="acp" name="carerPhone" inputmode="tel" maxlength="18" autocomplete="off" placeholder="97455551234" value="' + esc((a.carer || {}).phone || '') + '"></div></div></fieldset>' +
      '<div class="field"><label for="ach">' + OS.pg('helps') + t('What helps me') + '</label><textarea class="input" id="ach" name="helps" rows="3" maxlength="280" placeholder="' + esc(t('For example: show me the drill first; a 2-minute warning before we start.')) + '">' + esc(a.helps || '') + '</textarea></div>' +
      '<div class="consent"><fieldset class="sharefs"><legend><b>' + esc(t('Share with organisers of:')) + '</b></legend>' + (grs.length ? grs.map((gr) => '<label class="switch"><span>' + esc(gr.name) + '</span><input type="checkbox" name="sg[]" value="' + gr.id + '"' + (sg.includes(gr.id) ? ' checked' : '') + (lock ? ' disabled' : '') + '></label>').join('') : '<p class="small muted" style="margin:0">' + esc(t('Not in a group yet.')) + '</p>') + '<p class="small muted" style="margin:4px 0 0">' + esc(t('Off by default. Only the organisers (admins) of the groups you tick can see it.')) + '</p></fieldset>' + (lock ? '<p class="tiny muted" style="margin:0">' + esc(f('Only {0} can turn sharing on or off.', p.name)) + '</p>' : '') +
      (self ? '' : '<label class="check"><input type="checkbox" name="guardian"><span>' + esc(t('I am their carer or guardian and I agree on their behalf.')) + '</span></label>') +
      '<p class="tiny muted" style="margin:8px 0 0">' + esc(t('Used only to plan games. You can stop sharing or delete it at any time.')) + '</p></div>' +
      '<button class="btn primary block" style="margin-top:14px">' + t('Save') + '</button><button type="button" class="btn ghost block" style="margin-top:8px" data-a="close">' + t('Cancel') + '</button></form>');
  });
  OS.on('accessSave', (d) => {
    const pid = +d.pid; const a = api.saveAccess(pid, { mobility: d.mobility, sensory: d._multi['sens[]'] || [], comm: d.comm, helps: d.helps, carerName: d.carerName, carerPhone: d.carerPhone, groups: (d._multi['sg[]'] || []).map(Number), guardian: d.guardian });
    OS.closeSheet(); OS.refresh(); OS.toast(!a ? t('Nothing saved: all fields are empty') : a.share ? t('Saved and shared with your organisers') : t('Saved. Private.'));
  });
  OS.on('accessDelete', async (v) => {
    const pid = +v; const p = api.player(pid);
    if (await OS.confirm(t('Delete support info?'), f('All support info for {0} is removed. Organisers can no longer see it.', p.name), t('Delete'), true)) { api.deleteAccess(pid); OS.refresh(); OS.toast(t('Deleted')); }
  });

  /* ---------- carers ---------- */
  const knownPeople = (pid) => { const ids = new Set(); api.groupsOf(pid).forEach((gr) => api.members(gr.id).forEach((x) => { if (x.playerId !== pid && !x.p.deleted && !x.isGuest) ids.add(x.playerId); })); return [...ids].map(api.player).sort((a, b) => a.name.localeCompare(b.name)); };
  OS.on('carerAdd', (v) => {
    const pid = +v; const ppl = knownPeople(pid).filter((x) => !api.isCarerOf(x.id, pid));
    OS.sheet('<h2>' + t('Add a carer') + '</h2><p class="small muted" style="margin-top:-6px">' + esc(t('Choose someone from your groups. They can then answer “I’m in” for you.')) + '</p>' +
      (ppl.length ? '<div class="list" style="max-height:55vh;overflow:auto">' + ppl.map((x) => '<button class="li" data-a="carerPick" data-v="' + pid + ':' + x.id + '">' + OS.av(x, 'sm') + '<span class="grow ttl">' + esc(x.name) + '</span>' + OS.icon('chev', 'sm chev') + '</button>').join('') + '</div>' : '<p class="muted">' + esc(t('Invite your carer to the group first.')) + '</p>'));
  });
  OS.on('carerPick', (v) => { const [pid, cid] = v.split(':').map(Number); api.linkCarer(pid, cid); OS.closeSheet(); OS.refresh(); OS.toast(f('{0} can now answer for you', api.player(cid).name.split(' ')[0])); });
  OS.on('carerRemove', async (v) => { const [pid, cid] = v.split(':').map(Number); if (await OS.confirm(t('Remove this carer link?'), t('They will no longer answer for this player.'), t('Remove'), true)) { api.unlinkCarer(pid, cid); OS.refresh(); } });
  OS.on('supportAdd', () => {
    const gs = api.groupsOf(me().id); if (!gs.length) fail('Join or create a group first.');
    OS.sheet('<h2>' + t('Add someone I support') + '</h2><p class="small muted" style="margin-top:-6px">' + esc(t('They join the group with you as their carer. No phone or account needed.')) + '</p><form data-f="supportSave"><div class="field"><label for="spn">' + t('Their name') + '</label><input class="input" id="spn" name="name" required maxlength="60" autofocus></div><div class="field"><label for="spg">' + t('Group') + '</label><select class="input" id="spg" name="gid">' + gs.map((x) => '<option value="' + x.id + '"' + (g() && g().id === x.id ? ' selected' : '') + '>' + esc(x.emoji + ' ' + x.name) + '</option>').join('') + '</select></div><button class="btn primary block">' + t('Add') + '</button></form>');
  });
  OS.on('supportSave', (d) => { const p = api.addSupported(+d.gid, d.name); OS.closeSheet(); OS.refresh(); OS.toast(f('{0} added. You can answer for them.', p.name)); });
  OS.on('adaptiveGroup', (name) => { OS.acts.newGroup(); setTimeout(() => { const s = OS.$('#sheet select[name=activity]'); if (!s) return; const o = Array.from(s.options).find((x) => x.text.endsWith(' ' + name)); if (o) s.value = o.value; }, 0); });

  /* ---------- organiser view ---------- */
  OS.on('viewNeeds', (v) => {
    const [gid, pid] = v.split(':').map(Number); const p = api.player(pid); const a = api.sharedNeeds(gid, pid);
    const carers = api.isOrganiser(gid, me().id) ? api.carersOf(pid) : [];
    OS.sheet('<div class="row" style="margin-bottom:10px;gap:12px">' + OS.av(p, 'lg') + '<div><h2 style="margin:0">' + esc(p.name) + '</h2><div class="small muted">' + esc(t('Support info')) + '</div></div></div>' +
      (a ? accLine(a) + '<p class="tiny muted">' + esc(f('Shared on {0}. Only organisers of this group can see it. Please don’t copy it elsewhere.', OS.fmtDate(a.consentAt || a.updatedAt, { day: 'numeric', month: 'short', year: 'numeric' }))) + '</p>' +
        (a.carer && a.carer.phone ? '<div class="btnrow"><a class="btn ghost" href="tel:+' + esc(a.carer.phone) + '">' + OS.pg('phone') + t('Call carer') + '</a><button class="btn wa" data-a="waTo" data-v="' + esc(a.carer.phone) + '">WhatsApp</button></div>' : '')
        : '<p class="muted">' + esc(t('Nothing shared with organisers.')) + '</p>') +
      (carers.length ? '<div class="lbl" style="margin-top:14px">' + t('Carers') + '</div><div class="row wrap" style="gap:6px;margin-top:6px">' + carers.map((c) => '<span class="badge-pill">' + OS.pg('carer') + esc(api.player(c).name) + '</span>').join('') + '</div>' : ''));
  });
  if (!OS.acts.waTo) OS.on('waTo', (ph) => OS.wa('', ph));

  /* ======================= wire into existing screens ======================= */
  // More: entry point
  const more0 = routeFn('/more');
  OS.reroute('/more', () => { const r = more0(); const h = htmlOf(r); const k = h.indexOf('<div class="list" style="margin-top:14px">'); if (k < 0) return r; const k2 = k + '<div class="list" style="margin-top:14px">'.length; return withHtml(r, h.slice(0, k2) + '<button class="li" data-a="go" data-v="#/access"><span class="ic">♿</span><span class="grow ttl">' + esc(t('Accessibility & support')) + '</span>' + OS.icon('chev', 'sm chev') + '</button>' + h.slice(k2)); });
  // Display: easy read next to large text
  const disp0 = routeFn('/display');
  OS.reroute('/display', () => { const r = disp0(); const h = htmlOf(r); const k = h.indexOf('<button class="li" style="padding:0" data-a="customize"'); if (k < 0) return r; return withHtml(r, h.slice(0, k) + '<label class="switch"><span>' + esc(t('Easy read')) + '</span><input type="checkbox" data-a="easyToggle"' + (OS.easyOn() ? ' checked' : '') + '></label>' + h.slice(k)); });

  // Discover: Adaptive / para filter
  let discAdaptive = false;
  OS.discKeep = (x) => !discAdaptive || OS.isAdaptiveGroup(x);
  const disc0 = routeFn('/discover');
  OS.reroute('/discover', () => { const r = disc0(); const h = htmlOf(r); const k = h.indexOf('<div class="chips" style="margin:12px 0">'); if (k < 0) return r; return withHtml(r, h.slice(0, k) + '<div class="chips" style="margin:12px 0 0" role="group" aria-label="' + esc(t('Sport')) + '"><button class="fchip' + (!discAdaptive ? ' on' : '') + '" data-a="discA" data-v="" aria-pressed="' + !discAdaptive + '">' + t('All sports') + '</button><button class="fchip' + (discAdaptive ? ' on' : '') + '" data-a="discA" data-v="1" aria-pressed="' + discAdaptive + '">♿ ' + t('Adaptive / para') + '</button></div>' + h.slice(k)); });
  OS.on('discA', (v) => { discAdaptive = !!v; OS.render(false); });

  // Group screen: adaptive switch for admins, support info for organisers
  const grp0 = routeFn('/group');
  OS.reroute('/group', () => {
    const r = grp0(); const gr = g(); if (!gr) return r; let h = htmlOf(r);
    if (api.amAdmin(gr.id)) { const k = h.indexOf('<label class="li switch"><span class="ic">🧭</span>'); if (k > 0) h = h.slice(0, k) + '<label class="li switch"><span class="ic">♿</span><span class="grow ttl">' + esc(t('Adaptive / inclusive group')) + '<br><span class="small muted">' + esc(t('Buddy rota, mixed-ability teams and the Adaptive filter')) + '</span></span><input type="checkbox" data-a="adaptiveOn"' + (OS.isAdaptiveGroup(gr) ? ' checked' : '') + (OS.isAdaptiveActivity(gr.activity) ? ' disabled' : '') + '></label>' + h.slice(k); }
    return withHtml(r, h);
  });
  OS.on('adaptiveOn', (_, el) => setTimeout(() => { const gr = g(); if (!api.amAdmin(gr.id)) return; gr.adaptive = el.checked; OS.save(); OS.synced(); }, 0));

  // member menu (admin): support info, carer; member form: unified role and carer
  const mm0 = OS.acts.memberMenu;
  OS.on('memberMenu', (pid) => {
    mm0(pid); const gr = g(); const list = OS.$('#sheet .list'); if (!list || !api.isOrganiser(gr.id, me().id)) return;
    const shared = !!api.sharedNeeds(gr.id, +pid); const carers = api.carersOf(+pid);
    list.insertAdjacentHTML('afterbegin', '<button class="li" data-a="viewNeeds" data-v="' + gr.id + ':' + pid + '"><span class="ic">♿</span><span class="grow">' + esc(t('Support info')) + '<br><span class="small muted">' + esc(shared ? t('Shared with organisers') : t('Nothing shared')) + (carers.length ? ' · ' + esc(t('Carer')) + ': ' + esc(carers.map((c) => api.player(c).name.split(' ')[0]).join(', ')) : '') + '</span></span></button>');
  });
  const memberExtra = (pid) => {
    const gr = g(); const x = pid ? api.member(gr.id, pid) : null; const cur = pid ? api.carersOf(pid)[0] : null;
    const mine = !pid || links().filter((l) => l.personId === pid).every((l) => l.by === me().id);
    const note = pid && api.ownAccount(api.player(pid)) ? 'Players with their own account add a carer themselves.' : !mine ? 'Only their carer can change who answers for them.' : '';
    const opts = api.members(gr.id).filter((y) => y.playerId !== pid && !y.isGuest);
    return '<div class="field"><label for="mun">' + t('Unified sports role') + '</label><select class="input" id="mun" name="unified">' + OS.UNIFIED.map(([k, l]) => '<option value="' + k + '"' + (((x && x.unified) || '') === k ? ' selected' : '') + '>' + esc(t(l)) + '</option>').join('') + '</select><p class="tiny muted">' + esc(t('Organisers only. Used to mix teams fairly; never shown to players.')) + '</p></div>' +
      (note ? '<p class="tiny muted">' + esc(t(note)) + '</p>' : '<div class="field" id="mcaf"><label for="mca">' + t('Carer who can answer for them') + '</label><select class="input" id="mca" name="carer"><option value="">' + esc(t('No carer')) + '</option>' + opts.map((y) => '<option value="' + y.playerId + '"' + (cur === y.playerId ? ' selected' : '') + '>' + esc(y.p.name) + '</option>').join('') + '</select><p class="tiny muted">' + esc(t('Only with the player’s or family’s agreement.')) + '</p></div>');
  };
  const injectMember = (pid) => {
    const fm = OS.$('#sheet form[data-f=saveMember]'); const sw = fm && OS.$('label.switch', fm); if (!sw) return;
    sw.insertAdjacentHTML('beforebegin', memberExtra(pid));
    // someone with a phone number has (or will have) their own account: they add a carer themselves
    const ph = OS.$('input[name=phone]', fm), sel = OS.$('#mca', fm), box = OS.$('#mcaf', fm);
    if (ph && sel && box) {
      box.insertAdjacentHTML('afterend', '<p class="tiny muted" id="mcan" style="display:none">' + esc(t('Players with their own account add a carer themselves.')) + '</p>');
      const sync = () => { const has = /\d/.test(ph.value); box.style.display = has ? 'none' : ''; sel.disabled = has; OS.$('#mcan', fm).style.display = has ? '' : 'none'; };
      ph.addEventListener('input', sync); sync();
    }
  };
  const am0 = OS.acts.addMember, em0 = OS.acts.editMember;
  OS.on('addMember', (v) => { am0(v); injectMember(null); });
  OS.on('editMember', (pid) => { em0(pid); injectMember(+pid); });
  const sm0 = OS.acts.saveMember;
  let memberPending = null;
  OS.on('saveMember', (d, fm) => { memberPending = d.unified != null ? { unified: d.unified, carer: d.carer === undefined ? undefined : d.carer ? +d.carer : null } : null; try { return sm0(d, fm); } finally { memberPending = null; } });
  const apiSaveMember0 = api.saveMember;
  api.saveMember = (gid, o) => {
    const extra = memberPending; const before = o.playerId ? api.player(o.playerId) : null;
    const first0 = before ? api.carersOf(before.id)[0] || null : null;
    const change = !!extra && extra.carer !== undefined && extra.carer !== first0;
    // check before saving anything, so a refused carer change leaves the member untouched
    if (change) {
      const phone = String(o.phone || '').replace(/\D/g, '');
      if (phone || (before && api.ownAccount(before))) fail('Only the player can add a carer.');
      if (first0 && links().some((l) => l.personId === before.id && l.by !== me().id)) fail('They already have a carer. Only their carer can change this.');
    }
    if (before && !before.phone && String(o.phone || '').replace(/\D/g, '') && links().some((l) => l.personId === before.id && l.by !== me().id)) fail('Only their carer can change this.');
    const ph0 = String(o.phone || '').replace(/\D/g, '');
    const ex = before || (ph0 ? D().players.find((x) => x.phone === ph0 && !x.deleted) : null); const wasIn = !!(ex && api.member(gid, ex.id));
    const p = apiSaveMember0(gid, o);
    if (p && ex && ex.id === p.id && !wasIn && p.id !== me().id && api.ownAccount(p)) api.notify(p.id, gid, null, 'group', '➕ ' + ((api.group(gid) || {}).name || ''), me().name + ' added you to this group.');
    if (extra && p) {
      const x = api.member(gid, p.id); if (x) { if (extra.unified) x.unified = pick(extra.unified, OS.UNIFIED); else delete x.unified; }
      if (change) {
        const old = links().filter((l) => l.personId === p.id);
        D().carerLinks = links().filter((l) => l.personId !== p.id); // all made by this organiser (checked above)
        try { if (extra.carer) api.linkCarer(p.id, extra.carer); } catch (e) { D().carerLinks = links().concat(old); throw e; }
        api.cleanupOrphans();
      }
      OS.save();
    }
    return p;
  };

  // match cards: venue access
  const mc0 = OS.matchCard;
  OS.matchCard = (m) => { const h = mc0(m); const v = OS.venueChips(m, true); if (!v) return h; const end = '</div></div></div>'; return h.endsWith(end) ? h.slice(0, -end.length) + v + end : h + v; };

  // match form: venue access tags (copied from the last game at the same place)
  const mf0 = OS.matchForm;
  OS.matchForm = (m) => {
    mf0(m); const form = OS.$('#sheet form[data-f=saveMatch]'); if (!form) return;
    const gr = g(); const last = api.matches(gr.id).filter((x) => !x.deleted).sort((a, b) => b.createdAt - a.createdAt)[0];
    const src = m || last; const tags = tagsOf(src);
    const place = form.querySelector('input[name=place]'); const field = place && place.closest('.field'); if (!field) return;
    field.insertAdjacentHTML('afterend', '<fieldset class="vpick"><legend>' + t('Venue access') + ' <span class="muted small">(' + t('optional') + ')</span></legend><div class="adopts">' + OS.VENUE_TAGS.map(([k, l, ic]) => opt('checkbox', 'va[]', k, l, ic, tags.includes(k))).join('') + '</div></fieldset>');
    // picking a recent place brings back the access tags used there before
    const mem = (OS.db.venueAccess || {});
    form.querySelectorAll('.chips .fchip').forEach((b) => b.addEventListener('click', () => setTimeout(() => { const tg = mem[String(place.value).trim().toLowerCase()]; if (tg) form.querySelectorAll('input[name="va[]"]').forEach((c) => { c.checked = tg.includes(c.value); }); }, 0)));
  };
  // keep the match form wrappers from extras (map picker) pointing at the new form
  OS.on('newMatch', () => { OS._lastSheetAct = () => OS.matchForm(null); OS.matchForm(null); });
  OS.on('editMatch', (id) => { OS._lastSheetAct = () => OS.matchForm(api.match(id)); OS.matchForm(api.match(id)); });
  const sv0 = OS.acts.saveMatch;
  let vaPending = null;
  OS.on('saveMatch', (d, fm) => { vaPending = (d._multi['va[]'] || []).filter((k) => OS.VENUE_TAGS.some((x) => x[0] === k)); try { return sv0(d, fm); } finally { vaPending = null; } });
  const apiSaveMatch0 = api.saveMatch;
  api.saveMatch = (o) => {
    if (vaPending) { if (vaPending.length || (o.id && api.match(o.id) && api.match(o.id).access)) o = Object.assign({}, o, { access: vaPending }); if (o.place && vaPending.length) { OS.db.venueAccess = OS.db.venueAccess || {}; OS.db.venueAccess[String(o.place).trim().toLowerCase()] = vaPending; } }
    return apiSaveMatch0(o);
  };
  // repeating weekly games keep their venue access and rota roles (people sign up again)
  const sm1 = api.saveMatch;
  if (api.makeReminders) {
    const mr0 = api.makeReminders;
    api.makeReminders = function () {
      const before = new Set(D().matches.map((x) => x.id)); const r = mr0.apply(this, arguments);
      D().matches.filter((x) => !before.has(x.id)).forEach((x) => { const prev = D().matches.filter((y) => y.groupId === x.groupId && y.repeatWeekly && y.id !== x.id && y.place === x.place && y.access).sort((a, b) => b.startsAt - a.startsAt)[0]; if (prev && !x.access) x.access = prev.access.slice(); if (prev && prev.rota && !x.rota) x.rota = prev.rota.map((s) => ({ id: OS.uid(), role: s.role, playerId: null, pairPid: null })); });
      return r;
    };
  }
  void sm1;

  // match page: easy card, venue access, carers, organiser support summary, helper rota
  const mp0 = OS.matchPage;
  OS.matchPage = (id) => {
    const r = mp0(id); const m = api.match(id); if (!r || !r.html || !m || m.deleted) return r;
    const gr = api.group(m.groupId); const admin = api.amAdmin(gr.id); const past = api.isPast(m); let h = r.html;
    const insertAt = (needle, html, after) => { const k = h.indexOf(needle); if (k < 0) { h += html; return; } const at = after ? k + needle.length : k; h = h.slice(0, at) + html + h.slice(at); };
    if (OS.easyOn()) insertAt('<div class="hero">', OS.easyCard(m));
    let mid = '';
    if (tagsOf(m).length) mid += '<div class="card vcard" style="margin-top:12px"><div class="lbl" style="margin-bottom:8px">' + t('Venue access') + '</div>' + OS.venueChips(m) + '</div>';
    const mine = api.supportedBy(me().id).filter((pid) => api.member(gr.id, pid));
    if (mine.length && !past) mid += OS.sec('People you support') + mine.map((pid) => OS.easyCard(m, pid)).join('');
    if (api.isOrganiser(gr.id, me().id)) {
      const ppl = m.att.filter((a) => (a.answer === 'in' && !a.dropped) || a.answer === 'maybe' || a.answer === 'waiting').map((a) => a.playerId).filter((pid) => api.sharedNeeds(gr.id, pid));
      if (ppl.length) mid += '<div class="card support-sum" style="margin-top:12px"><div class="row between"><b class="row" style="gap:8px">' + OS.pg('lock') + esc(t('Support info for this game')) + '</b><span class="tiny muted">' + esc(t('Organisers only')) + '</span></div><div class="list" style="margin-top:6px">' + ppl.map((pid) => '<button class="li" data-a="viewNeeds" data-v="' + gr.id + ':' + pid + '">' + OS.av(api.player(pid), 'sm') + '<span class="grow ttl">' + esc(api.player(pid).name) + '</span>' + OS.icon('chev', 'sm chev') + '</button>').join('') + '</div></div>';
    }
    insertAt('<div id="weather"></div>', mid);
    h += OS.rotaSection(m, admin, gr, past);
    return { html: h, after: r.after };
  };
  OS.reroute('/match/:id', (id) => OS.matchPage(id));
  OS.reroute('/match/:id/money', (id) => { const r = OS.matchPage(id); return { html: r.html, after: (v) => { if (r.after) r.after(v); const el = OS.$('#sec-money'); if (el) el.scrollIntoView({ behavior: OS.scrollMode() }); } }; });

  OS.rotaSection = (m, admin, gr, past) => {
    const rota = m.rota || [];
    if (!rota.length) return admin && !past && OS.isAdaptiveGroup(gr) ? '<div class="card flat" style="margin-top:12px"><div class="row" style="gap:12px">' + OS.pg('buddy', 'lg') + '<div class="grow"><b>' + esc(t('Helpers & buddies')) + '</b><div class="small muted">' + esc(t('Add a rota so volunteers can sign up for each role.')) + '</div></div></div><button class="btn primary block" style="margin-top:10px" data-a="rotaStart" data-v="' + m.id + '">' + t('Add helper rota') + '</button></div>' : '';
    const id = me().id;
    const rows = rota.map((s) => {
      const role = roleOf(s.role); const who = s.playerId ? api.player(s.playerId) : null; const mineS = s.playerId === id;
      const pair = s.role === 'buddy' && s.pairPid && seesPair(m, s) ? '<div class="tiny muted">' + esc(f('Buddy for {0}', api.player(s.pairPid).name)) + '</div>' : '';
      const btn = past ? '' : mineS ? '<button class="btn sm ghost" data-a="rotaClaim" data-v="' + m.id + ':' + s.id + '">' + t('Leave') + '</button>' : !who ? '<button class="btn sm primary" data-a="rotaClaim" data-v="' + m.id + ':' + s.id + '">' + t('I’ll help') + '</button>' : '';
      return '<div class="rota-row">' + OS.pg(role[2]) + '<div class="grow"><div class="ttl">' + esc(t(role[1])) + '</div>' + (who ? '<div class="small">' + esc(who.name) + (mineS ? ' <span class="muted">(' + t('you') + ')</span>' : '') + '</div>' : '<div class="small muted">' + esc(t('Open')) + '</div>') + pair + '</div>' + btn + (admin ? '<button class="iconbtn rota-more" data-a="rotaMenu" data-v="' + m.id + ':' + s.id + '" aria-label="' + esc(f('Options for {0}', t(role[1]))) + '">' + OS.icon('edit', 'sm') + '</button>' : '') + '</div>';
    }).join('');
    const open = rota.filter((s) => !s.playerId).length;
    return OS.sec('Helpers & buddies') + '<div class="card rota"><div class="small muted" style="margin-bottom:6px">' + esc(open ? f('{0} roles still open', open) : t('Every role is covered. Thank you!')) + '</div>' + rows +
      (!past ? '<div class="btnrow" style="margin-top:12px">' + (open ? '<button class="btn sm wa" data-a="rotaAsk" data-v="' + m.id + '">' + t('Ask for helpers on WhatsApp') + '</button>' : '') + (admin ? '<button class="btn sm ghost" data-a="rotaAddSheet" data-v="' + m.id + '">＋ ' + t('Add a role') + '</button>' : '') + '</div>' : '') + '</div>';
  };
  OS.on('rotaStart', (mid) => { api.rotaStart(+mid); OS.refresh(); });
  OS.on('rotaClaim', (v) => { const [mid, sid] = v.split(':'); const on = api.rotaClaim(+mid, sid); OS.refresh(); OS.toast(on ? t('Thank you for helping!') : t('Removed')); });
  OS.on('rotaAddSheet', (mid) => OS.sheet('<h2>' + t('Add a role') + '</h2><div class="list">' + OS.ROTA_ROLES.map(([k, l, ic]) => '<button class="li" data-a="rotaAdd" data-v="' + mid + ':' + k + '"><span class="ic">' + OS.pg(ic) + '</span><span class="grow ttl">' + esc(t(l)) + '</span></button>').join('') + '</div>'));
  OS.on('rotaAdd', (v) => { const [mid, k] = v.split(':'); api.rotaAdd(+mid, k); OS.closeSheet(); OS.refresh(); });
  OS.on('rotaMenu', (v) => {
    const [mid, sid] = v.split(':'); const m = api.match(+mid); const s = (m.rota || []).find((x) => x.id === sid); if (!s) return;
    const mem = api.members(m.groupId).filter((x) => !x.isGuest);
    const ins = api.inList(m).map((a) => a.playerId);
    OS.sheet('<h2>' + esc(t(roleOf(s.role)[1])) + '</h2><form data-f="rotaSave"><input type="hidden" name="v" value="' + esc(v) + '"><div class="field"><label for="rwho">' + t('Helper') + '</label><select class="input" id="rwho" name="who"><option value="">' + esc(t('Open')) + '</option>' + mem.map((x) => '<option value="' + x.playerId + '"' + (s.playerId === x.playerId ? ' selected' : '') + '>' + esc(x.p.name) + '</option>').join('') + '</select></div>' +
      (s.role === 'buddy' ? '<div class="field"><label for="rpair">' + t('Buddy for') + '</label><select class="input" id="rpair" name="pair"><option value="">—</option>' + mem.filter((x) => ins.includes(x.playerId) || x.playerId === s.pairPid).map((x) => '<option value="' + x.playerId + '"' + (s.pairPid === x.playerId ? ' selected' : '') + '>' + esc(x.p.name) + '</option>').join('') + '</select><p class="tiny muted">' + esc(t('Only organisers, the buddy, the player and their carer see who is paired.')) + '</p></div>' : '') +
      '<button class="btn primary block">' + t('Save') + '</button><button type="button" class="btn danger block" style="margin-top:8px" data-a="rotaRemove" data-v="' + esc(v) + '">' + t('Remove this role') + '</button></form>');
  });
  OS.on('rotaSave', (d) => { const [mid, sid] = d.v.split(':'); api.rotaAssign(+mid, sid, d.who ? +d.who : null, d.pair !== undefined ? (d.pair ? +d.pair : null) : undefined); OS.closeSheet(); OS.refresh(); });
  OS.on('rotaRemove', (v) => { const [mid, sid] = v.split(':'); api.rotaRemove(+mid, sid); OS.closeSheet(); OS.refresh(); });
  OS.on('rotaAsk', (mid) => { const m = api.match(+mid); const open = (m.rota || []).filter((s) => !s.playerId).map((s) => '• ' + t(roleOf(s.role)[1])); OS.wa('🤝 ' + t('Helpers needed') + ' · ' + m.title + ' · ' + OS.fmtWhen(m.startsAt) + '\n' + open.join('\n') + '\n' + t('Tap to sign up') + ' 👉 ' + OS.appUrl('#/match/' + m.id)); });

  // teams: mixed-ability balance for adaptive groups
  const ts0 = OS.teamsSection;
  OS.teamsSection = (m, admin) => {
    const h = ts0(m, admin); const gr = api.group(m.groupId);
    if (!admin || m.scoreA != null || !OS.isAdaptiveGroup(gr)) return h;
    const needle = '<button class="btn sm ghost" data-a="lockTeams"'; const k = h.indexOf(needle); if (k < 0) return h;
    return h.slice(0, k) + '<button class="btn sm ghost" data-a="balanceMixed" data-v="' + m.id + '"' + (m.teamsLocked ? ' disabled' : '') + '>🤝 ' + t('Mixed ability') + '</button>' + h.slice(k) + '';
  };
  OS.on('balanceMixed', (mid) => { const wp = api.balanceMixed(+mid); OS.refresh(); OS.toast(t('Mixed-ability teams: an even mix on both sides.') + (wp ? ' A ' + Math.round(wp.a * 100) + '% · B ' + Math.round((1 - wp.a) * 100) + '%' : '')); });

  // Home: easy card for the next game, and quick answers for the people you support
  const home0 = routeFn('/home');
  OS.reroute('/home', () => {
    const r = home0(); const gr = g(); if (!gr) return r; let h = htmlOf(r);
    const nx = api.nextMatch(gr.id);
    let add = OS.shareAsk();
    if (nx && OS.easyOn()) add += OS.easyCard(nx);
    const mine = api.supportedBy(me().id).filter((pid) => api.member(gr.id, pid));
    if (nx && mine.length) add += OS.sec('People you support') + mine.map((pid) => OS.easyCard(nx, pid)).join('');
    if (!add) return r;
    const k = h.indexOf('<div class="hero" data-hero>'); h = k < 0 ? add + h : h.slice(0, k) + add + h.slice(k);
    return withHtml(r, h);
  });

  /* ======================= easy-read sign-up ======================= */
  let easyAuthMode = 'register';
  const ra0 = OS.renderAuth;
  const authEasy = () => !!OS.lsGet('omnisports.display', {}).easy;
  OS.renderAuth = () => {
    if (!authEasy()) { ra0(); const langs = OS.$('#app .auth > .row'); if (langs) langs.insertAdjacentHTML('beforebegin', '<button class="btn ghost block ez-auth-toggle" data-a="easyAuth" data-v="1">' + OS.pg('picture') + t('Easy read sign-up') + '</button>'); return; }
    const cc = OS.lsGet('omnisports.cc', 'QA');
    const sel = '<select class="input ccode" name="cc" aria-label="' + esc(t('Country')) + '">' + OS.COUNTRIES.map((x, i) => (i === 5 ? '<option disabled>──────</option>' : '') + '<option value="' + x[0] + '"' + (x[0] === cc ? ' selected' : '') + '>' + x[4] + ' +' + x[2] + '</option>').join('') + '</select>';
    const step = (n, icon, label, help, input) => '<li class="ez-step"><div class="ez-step-h">' + OS.pg(icon, 'lg') + '<span class="ez-n">' + n + '</span><label for="ez' + n + '">' + esc(t(label)) + '</label></div>' + (help ? '<p class="small muted">' + esc(t(help)) + '</p>' : '') + input.replace('<input', '<input id="ez' + n + '"').replace('<select class="input"', '<select class="input" id="ez' + n + '"') + '</li>';
    const phone = '<div class="inputrow">' + sel + '<input class="input" name="num" inputmode="numeric" autocomplete="tel-national" required></div>';
    const reg = easyAuthMode === 'register';
    const steps = reg
      ? [step(1, 'person', 'Write your name', '', '<input class="input" name="name" autocomplete="name" required>'), step(2, 'phone', 'Write your phone number', '', phone), step(3, 'key', 'Choose 4 numbers', 'This is your PIN. Keep it secret.', '<input class="input pin" name="pin" type="password" inputmode="numeric" maxlength="8" required>'), step(4, 'key', 'Write the 4 numbers again', '', '<input class="input pin" name="pin2" type="password" inputmode="numeric" maxlength="8" required>')]
      : [step(1, 'phone', 'Write your phone number', '', phone), step(2, 'key', 'Write your 4 numbers (PIN)', '', '<input class="input pin" name="pin" type="password" inputmode="numeric" maxlength="8" autocomplete="current-password" required>')];
    const say = (reg ? t('Make your account.') + ' ' + t('Step 1: write your name. Step 2: write your phone number. Step 3: choose 4 numbers. This is your PIN. Step 4: write the 4 numbers again. Then press the big green button.') : t('Sign in. Step 1: write your phone number. Step 2: write your 4 numbers. Then press the big green button.'));
    OS.$('#app').innerHTML = '<div class="auth ezauth" data-say-root><div class="bg"></div>' + OS.logoSvg(56) + '<h1>' + esc(t(reg ? 'Make your account' : 'Sign in')) + '</h1>' +
      '<button class="btn ghost block ez-say" data-a="speak" data-say="' + esc(say) + '">' + OS.pg('speak') + t('Read aloud') + '</button>' +
      '<div class="ez-modes" role="group"><button class="ez ez-mode" data-a="easyAuthMode" data-v="register" aria-pressed="' + reg + '">' + OS.pg('person') + '<span>' + t('I am new') + '</span></button><button class="ez ez-mode" data-a="easyAuthMode" data-v="signin" aria-pressed="' + !reg + '">' + OS.pg('key') + '<span>' + t('I have an account') + '</span></button></div>' +
      '<form data-f="' + (reg ? 'register' : 'signin') + '"><ol class="ez-steps">' + steps.join('') + '</ol><button class="ez ez-in ez-go">' + OS.pg('yes') + '<span>' + t(reg ? 'Make my account' : 'Sign in') + '</span></button></form>' +
      '<button class="btn ghost block" style="margin-top:14px" data-a="easyAuth" data-v="">' + t('Standard sign-up') + '</button>' +
      '<div class="card flat" style="margin-top:14px"><div class="row"><span style="font-size:26px" aria-hidden="true">✨</span><div class="grow"><b>' + t('Explore the demo') + '</b></div><button class="btn primary" data-a="demo">' + t('Go') + '</button></div></div>' +
      '<div class="row" style="margin-top:18px;justify-content:center;gap:6px;flex-wrap:wrap">' + OS.LANGS.map(([k, n]) => '<button class="fchip' + (OS.lang === k ? ' on' : '') + '" data-a="lang" data-v="' + k + '" lang="' + k + '">' + n + '</button>').join('') + '</div>' +
      '<p class="footer-note">OmniSports · ' + OS.PUBLISHER + '</p></div>';
  };
  OS.on('easyAuth', (v) => { OS.lsSet('omnisports.display', Object.assign(OS.lsGet('omnisports.display', {}), { easy: !!v })); OS.applyTheme(); OS.renderAuth(); });
  OS.on('easyAuthMode', (v) => { easyAuthMode = v === 'signin' ? 'signin' : 'register'; OS.renderAuth(); });

  /* ======================= demo: an inclusive group (only for a fresh demo) ======================= */
  const seed0 = OS.seed;
  OS.seed = async () => {
    const db = await seed0(); const now = Date.now(); const pin = db.players[0].pinHash;
    const P = (name, emoji, phone) => { const p = { id: ++db.seq, name, phone: phone || '', pinHash: phone ? pin : null, emoji, createdAt: now - 60 * OS.DAY, approved: true, prefs: {}, lastSeen: now - OS.DAY }; db.players.push(p); return p; };
    const adam = P('Adam Benali', '🦁'), yousef = P('Yousef Al-Marri', '⚡', '97450002001'), fatima = P('Fatima Hassan', '🌟', '97450002002'), lina = P('Lina Saleh', '🌊', '97450002003');
    const gid = ++db.seq;
    db.groups.push({ id: gid, name: 'Doha Unified Sports', activity: 'Unified football', emoji: '🤝', maxPlayers: 10, currency: 'QAR', color: '#3D6BFF', clubName: 'Doha Unified Sports', carryDebt: false, targets: { pts: { ...OS.PDEF }, elo: true, kpi: { ...OS.KDEF }, maxYellow: 4 }, createdBy: 1, createdAt: now - 60 * OS.DAY, publicOn: true, country: 'QA', warmup: [], adaptive: true });
    const mem = [[1, 'partner', true], [3, 'partner'], [4, 'partner'], [6, 'partner'], [8, 'partner'], [adam.id, 'athlete'], [yousef.id, 'athlete'], [fatima.id, 'athlete'], [lina.id, 'partner'], [12, 'athlete']];
    mem.forEach(([pid, unified, admin]) => db.members.push({ groupId: gid, playerId: pid, isAdmin: !!admin, isGuest: false, active: true, yellow: 0, avail: 'available', addedAt: now - 60 * OS.DAY, unified }));
    db.carerLinks = [{ carerId: 6, personId: adam.id, by: 6, at: now - 50 * OS.DAY }];
    adam.access = { mobility: '', sensory: ['quiet'], comm: 'carer', helps: 'Short instructions and a 2-minute warning before we start.', carer: { name: 'Rayan Benali', phone: '97450001005' }, share: true, groups: [gid], asked: [gid], v: OS.ACCESS_V, consentAt: now - 50 * OS.DAY, consentBy: 6, updatedAt: now - 50 * OS.DAY, updatedBy: 6 };
    fatima.access = { mobility: '', sensory: ['hearing'], comm: 'text', helps: 'Face me when you talk, and raise a hand with the whistle.', share: true, groups: [gid], asked: [gid], v: OS.ACCESS_V, consentAt: now - 40 * OS.DAY, consentBy: fatima.id, updatedAt: now - 40 * OS.DAY, updatedBy: fatima.id };
    yousef.access = { mobility: 'stepfree', sensory: [], comm: '', helps: '', share: false, v: OS.ACCESS_V, updatedAt: now - 30 * OS.DAY, updatedBy: yousef.id };
    const place = 'Community sports hall · Al Rayyan';
    const access = ['step', 'toilet', 'parking', 'shade'];
    const base = { place, mapUrl: '', lat: 25.2919, lng: 51.4244, selfEnrol: true, closeH: 2, lateDropPays: false, repeatWeekly: false, teamA: [], teamB: [], teamsLocked: false, scoreA: null, scoreB: null, scoreAt: null, lineup: null, guestSplit: false, details: {}, live: null, banned: [], collectorId: 1, costs: [], att: [], bring: [], carpool: [], groupId: gid, createdAt: now - 10 * OS.DAY, access };
    const att = (pid, o) => Object.assign({ playerId: pid, answer: 'in', team: null, seq: 0, isGuest: false, isSub: false, dropped: false, status: 'pending', amountPaid: 0, noShow: false, sponsorId: null, result: null, warm: false, at: now - 2 * OS.DAY }, o);
    let t1 = new Date(now - 5 * OS.DAY); t1.setHours(17, 0, 0, 0);
    const ids = mem.map((x) => x[0]);
    db.matches.push(Object.assign({}, base, { id: ++db.seq, title: 'Saturday unified football', activity: 'Unified football', startsAt: t1.getTime(), maxPlayers: 10, scoreA: 3, scoreB: 3, scoreAt: t1.getTime() + OS.HOUR, teamsLocked: true, att: ids.map((pid, i) => att(pid, { seq: i + 1, team: i % 2 ? 'B' : 'A', status: 'paid' })) }));
    let t2 = new Date(now + 4 * OS.DAY); t2.setHours(17, 0, 0, 0);
    const up = Object.assign({}, base, { id: ++db.seq, title: 'Saturday unified football', activity: 'Unified football', startsAt: t2.getTime(), maxPlayers: 10, repeatWeekly: true, att: [3, 4, adam.id, fatima.id, lina.id, 12].map((pid, i) => att(pid, { seq: i + 1, team: i % 2 ? 'B' : 'A' })).concat([att(yousef.id, { answer: 'maybe', seq: 7 })]) });
    up.rota = [{ id: OS.uid(), role: 'buddy', playerId: 4, pairPid: adam.id }, { id: OS.uid(), role: 'buddy', playerId: null, pairPid: null }, { id: OS.uid(), role: 'welcome', playerId: lina.id, pairPid: null }, { id: OS.uid(), role: 'setup', playerId: null, pairPid: null }, { id: OS.uid(), role: 'score', playerId: null, pairPid: null }, { id: OS.uid(), role: 'firstaid', playerId: 1, pairPid: null }];
    db.matches.push(up);
    let t3 = new Date(now + 6 * OS.DAY); t3.setHours(10, 0, 0, 0);
    db.matches.push(Object.assign({}, base, { id: ++db.seq, title: 'Boccia morning', activity: 'Boccia', startsAt: t3.getTime(), maxPlayers: 8, access: ['step', 'toilet', 'parking', 'quiet'], att: [adam.id, yousef.id, 3].map((pid, i) => att(pid, { seq: i + 1, team: i % 2 ? 'B' : 'A' })) }));
    db.messages.push({ id: ++db.seq, groupId: gid, matchId: null, senderId: 1, kind: 'text', body: 'Welcome everyone! Buddies, please sign up on the game page 🙌', replyTo: null, media: null, reactions: { '🙌': [3, 6] }, pinned: true, deleted: false, at: now - 20 * OS.HOUR });
    db.venueAccess = { [place.toLowerCase()]: access };
    return db;
  };

})(window.OS);
