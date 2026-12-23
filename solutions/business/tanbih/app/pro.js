/* Tanbih Pro: the client board for accountants. Clients live in IndexedDB on this device only. Reminders open the cabinet's own
   WhatsApp, Gmail or Outlook with the message written; Tanbih sends nothing. Licence codes are checked offline (ECDSA P-256)
   against the public keys in keys.js. Without a licence: a free preview of up to FREE clients, and a sample firm that is never saved. */
(function () {
  'use strict';
  const FREE = 5;
  const A = () => self.TAPP;
  let db = null, clients = [], meta = {}, demo = false, tab = 'board', loaded = false, lic = null;
  const F = { prof: '', w: '', st: 'all', q: '', key: null, sent: {} };

  // ---------- storage ----------
  function open() {
    if (db) return Promise.resolve(db);
    return new Promise((res, rej) => {
      let rq; try { rq = indexedDB.open('tanbih-pro', 1); } catch (e) { return rej(e); }
      rq.onupgradeneeded = () => { const d = rq.result; if (!d.objectStoreNames.contains('clients')) d.createObjectStore('clients', { keyPath: 'id' }); if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'k' }); };
      rq.onsuccess = () => { db = rq.result; res(db); }; rq.onerror = () => rej(rq.error);
    });
  }
  const tx = (st, mode, fn) => open().then((d) => new Promise((res, rej) => { const x = d.transaction(st, mode); const o = fn(x.objectStore(st)); x.oncomplete = () => res(o && o.result); x.onerror = () => rej(x.error); }));
  const all = (st) => tx(st, 'readonly', (s) => s.getAll());
  const put = (st, v) => tx(st, 'readwrite', (s) => s.put(v));
  const del = (st, k) => tx(st, 'readwrite', (s) => s.delete(k));
  const clear = (st) => tx(st, 'readwrite', (s) => s.clear());
  async function load() {
    try { clients = await all('clients'); const m = await all('meta'); meta = {}; for (const x of m) meta[x.k] = x.v; } catch (e) { clients = []; meta = {}; }
    loaded = true; if (meta.licence) lic = await verify(meta.licence);
  }
  const setMeta = (k, v) => { meta[k] = v; return demo ? Promise.resolve() : put('meta', { k, v }); };
  const saveClient = (c) => (demo ? Promise.resolve() : put('clients', c));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // ---------- licence (offline) ----------
  const b64u = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  async function verify(code) {
    try {
      const m = /^TNB1\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/.exec(String(code || '').trim()); if (!m || !crypto.subtle) return null;
      const payload = b64u(m[1]), sig = b64u(m[2]);
      for (const jwk of self.TANBIH_KEYS || []) {
        const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
        if (await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, sig, payload)) { const p = JSON.parse(new TextDecoder().decode(payload)); p.valid = !p.exp || p.exp >= A().today(); return p; }
      }
    } catch (e) { /* bad code */ }
    return null;
  }
  const isPro = () => !!(lic && lic.valid);
  // how many clients may be kept: FREE without a licence, the licence's n when it sets one (null or 0 = no limit)
  const cap = () => (isPro() ? (lic.n > 0 ? lic.n : Infinity) : FREE);
  const capMsg = () => (isPro() ? A().t('lic_limit', { n: cap() }) : A().t('c_limit', { n: FREE }));
  async function activate(code) {
    const p = await verify(code); const { t, toast, fmt } = A();
    if (!p) { toast((self.TANBIH_KEYS || []).length ? t('lic_bad') : t('lic_none')); return false; }
    lic = p; await setMeta('licence', String(code).trim());
    toast(p.valid ? t('lic_ok', { c: p.c, d: p.exp ? fmt(p.exp) : '∞' }) : t('lic_exp', { d: fmt(p.exp) })); return true;
  }
  async function activateFromHash() {
    const m = /^#pro=([A-Za-z0-9._-]+)/.exec(location.hash); if (!m) return;
    history.replaceState(null, '', location.pathname + location.search + '#/pro');
    if (!loaded) await load(); await activate(m[1]); A().render();
  }

  // ---------- sample firm (never saved) ----------
  function sample() {
    const T = A().today(); const ago = (d) => A().TB.addDays(T, -d);
    const C = [
      ['Boulangerie Les Amandiers', 'ifu', 'small', 16, 'fr'], ['Atelier Couture Yasmine', 'ae', 'none', 31, 'ar'], ['SARL Horizon Logistique', 'societe', 'large', 9, 'fr'],
      ['Cabinet dentaire Dr Benali', 'reel', 'small', 25, 'fr'], ['Studio Web Numidia', 'ae', 'none', 6, 'fr'], ['EURL Sahara Froid', 'societe', 'small', 30, 'ar'],
      ['Librairie El Fikr', 'ifu', 'none', 19, 'ar'], ['Transport Ouled Naïl', 'ifu', 'small', 17, 'ar'], ['SPA Médina Agro', 'societe', 'large', 23, 'fr'],
      ['Pharmacie du Centre', 'reel', 'large', 13, 'fr'], ['Traiteur Lalla Fatma', 'ae', 'none', 15, 'ar'], ['Garage Auto Atlas', 'ifu', 'small', 5, 'fr'],
    ];
    return C.map(([name, p, e, w, lg], k) => ({ id: 'demo' + k, name: name + ' (démo)', p, e, w, lang: lg, phone: '', email: k % 3 === 2 ? '' : 'contact' + (k + 1) + '@exemple.example', ref: 'D-' + String(101 + k), notes: '', done: {}, created: ago(90), _seed: k }));
  }
  function seedDone(list) { // mark some recent deadlines done so the board looks lived in
    const { TB } = A();
    for (const c of list) for (const i of instFor(c)) if ((i.days < 0 && c._seed % 5 !== 1) || (i.days >= 0 && i.days < 12 && (c._seed + i.date.charCodeAt(9)) % 3 !== 0)) c.done[i.key] = A().today();
  }

  // ---------- deadlines per client ----------
  const winDays = () => +(meta.window || 45);
  function instFor(c, from, to) { const { TB, R, today } = A(); return TB.instances(R, { profile: c.p, employer: c.p === 'ae' ? 'none' : c.e, from: from || TB.addDays(today(), -60), to: to || TB.addDays(today(), winDays()), today: today() }).filter((i) => !i.ob.optional); }
  function columns(cs) {
    const map = new Map();
    for (const c of cs) for (const i of instFor(c)) { if (i.days < 0 && c.done[i.key]) continue; if (!map.has(i.key)) map.set(i.key, i); }
    // keep overdue columns only while someone is still late
    return [...map.values()].filter((i) => i.days >= 0 || cs.some((c) => applies(c, i) && !c.done[i.key])).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id < b.id ? -1 : 1));
  }
  const applies = (c, i) => A().TB.applies(i.ob, c.p, c.p === 'ae' ? 'none' : c.e);
  function cellState(c, i) { if (!applies(c, i)) return 'na'; if (c.done[i.key]) return 'done'; return A().urg(i.days).k; }
  const list0 = () => (demo ? demoList : clients);
  let demoList = [];
  function filtered() {
    const q = F.q.trim().toLowerCase();
    return list0().filter((c) => (!F.prof || c.p === F.prof) && (!F.w || +c.w === +F.w) && (!q || (c.name + ' ' + (c.ref || '') + ' ' + (c.email || '')).toLowerCase().includes(q)));
  }
  function worst(c, cols) { let s = 99; for (const i of cols) { const st = cellState(c, i); const r = { over: 0, crit: 1, serious: 2, warn: 3, later: 4 }[st]; if (r != null && r < s) s = r; } return s; }

  // ---------- render ----------
  async function render(m) {
    const { t, esc, TA } = A(); const I = TA.icon;
    if (!loaded) { m.innerHTML = '<p class="muted">…</p>'; await load(); }
    const cur = list0();
    const head = '<div class="pro-hero fade"><div><span class="ea">' + I('spark', 's') + esc(t('ea')) + '</span><h1 style="margin-top:10px">' + esc(t('pro_title')) + '</h1><p>' + esc(t('pro_lead')) + '</p>' +
      '<ul class="small" style="padding-inline-start:20px;margin:0 0 12px">' + ['pro_b1', 'pro_b2', 'pro_b3', 'pro_b4'].map((k) => '<li>' + esc(t(k)) + '</li>').join('') + '</ul>' +
      '<div class="btns">' + (isPro() ? '<span class="chip">' + I('check', 's') + esc(t('lic_ok', { c: lic.c, d: lic.exp ? A().fmt(lic.exp) : '∞' })) + '</span>' : '<a class="btn p" href="' + esc(eaLink()) + '">' + I('chat', 's') + esc(t('ea_join')) + '</a><button class="btn" data-pro="lic">' + I('key', 's') + esc(t('ea_have')) + '</button>') +
      (demo ? '<button class="btn" data-pro="demo-off">' + I('x', 's') + esc(t('demo_off')) + '</button>' : '<button class="btn g" data-pro="demo">' + I('users', 's') + esc(t('demo')) + '</button>') + '</div>' +
      (demo ? '<p class="note" style="margin-top:12px">' + esc(t('demo_on')) + '</p>' : !isPro() ? '<p class="tiny" style="margin-top:10px">' + esc(t('preview', { n: FREE })) + '</p>' : '') + '</div>' +
      '<div aria-hidden="true">' + boardArt() + '</div></div>';
    const TABS = [['board', 'grid', 't_board'], ['timeline', 'timeline', 't_timeline'], ['clients', 'users', 't_clients'], ['remind', 'chat', 't_remind'], ['data', 'file', 't_data'], ['settings', 'gear', 't_settings']];
    const tabs = '<div class="tabs" role="tablist" aria-label="' + esc(t('pro_title')) + '">' + TABS.map(([k, ic, w]) => '<button role="tab" id="tab-' + k + '" aria-controls="pane" aria-selected="' + (tab === k) + '" tabindex="' + (tab === k ? 0 : -1) + '" data-pro="tab" data-v="' + k + '">' + I(ic, 's') + esc(t(w)) + '</button>').join('') + '</div>';
    let body = '';
    if (!cur.length && !['data', 'settings'].includes(tab)) body = '<div class="card empty">' + TA.empty.clients + '<p>' + esc(t('c_empty')) + '</p><div class="btns"><button class="btn p" data-pro="add">' + I('plus', 's') + esc(t('c_add')) + '</button><button class="btn" data-pro="tab" data-v="data">' + I('up', 's') + esc(t('d_import')) + '</button><button class="btn g" data-pro="demo">' + esc(t('demo')) + '</button></div></div>';
    else body = ({ board, timeline, clients: clientsPane, remind, data: dataPane, settings })[tab]();
    m.innerHTML = head + tabs + '<div id="pane" role="tabpanel" aria-labelledby="tab-' + tab + '">' + body + '</div>';
    wire(m);
  }
  function boardArt() {
    const cols = ['#0aac23', '#fbb315', '#dc3c3d', '#f18a59', '#C6CCDD'];
    let g = '<svg viewBox="0 0 220 150" style="width:100%;max-width:300px" aria-hidden="true"><rect x="4" y="4" width="212" height="142" rx="18" fill="var(--card)" stroke="var(--line2)"/>';
    for (let r = 0; r < 5; r++) { g += '<rect x="16" y="' + (22 + r * 24) + '" width="54" height="10" rx="5" fill="var(--line2)"/>'; for (let c = 0; c < 6; c++) g += '<rect x="' + (84 + c * 21) + '" y="' + (18 + r * 24) + '" width="16" height="16" rx="5" fill="' + cols[(r * 7 + c * 3) % 5] + '"/>'; }
    return g + '<circle cx="196" cy="20" r="14" fill="#E59A2C"/><path d="M190 20l4 4 8-8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  function eaLink() {
    const { t } = A(); const msg = t('ea_join') + ' : Tanbih Pro.';
    const wa = self.TANBIH_EA_WA; // business number, set in keys.js by the Founder; until then the contact form
    return wa ? 'https://wa.me/' + wa + '?text=' + encodeURIComponent(msg) : '/contact/?topic=project&m=' + encodeURIComponent(msg);
  }
  const SYM = { done: '✓', over: '!', na: '–' };
  function board() {
    const { t, esc, fmt, TA, wName, wil, R } = A(); const I = TA.icon;
    const cs = filtered(); const cols = columns(list0());
    const st = F.st; const rows = cs.filter((c) => st === 'all' || (st === 'late' && cols.some((i) => cellState(c, i) === 'over')) || (st === 'week' && cols.some((i) => ['over', 'crit', 'serious'].includes(cellState(c, i)))) || (st === 'open' && cols.some((i) => !['done', 'na', 'later'].includes(cellState(c, i))))).sort((a, b) => worst(a, cols) - worst(b, cols) || a.name.localeCompare(b.name));
    const lgd = [['done', 'lg_done'], ['over', 'lg_over'], ['crit', 'lg_crit'], ['serious', 'lg_serious'], ['warn', 'lg_warn'], ['later', 'lg_later'], ['na', 'lg_na']];
    const filters = '<div class="card"><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px"><div><label class="f" for="fq" style="margin-top:0">' + esc(t('b_search')) + '</label><input class="in" id="fq" type="search" value="' + esc(F.q) + '"></div>' +
      '<div><label class="f" for="fp" style="margin-top:0">' + esc(t('b_prof')) + '</label><select class="in" id="fp"><option value="">' + esc(t('s_all')) + '</option>' + Object.keys(R.profiles).map((k) => '<option value="' + k + '"' + (F.prof === k ? ' selected' : '') + '>' + esc(A().pick(R.profiles[k]).split(' (')[0]) + '</option>').join('') + '</select></div>' +
      '<div><label class="f" for="fw" style="margin-top:0">' + esc(t('b_w')) + '</label><select class="in" id="fw"><option value="">' + esc(t('s_all')) + '</option>' + [...new Set(list0().map((c) => +c.w).filter(Boolean))].sort((a, b) => a - b).map((n) => '<option value="' + n + '"' + (+F.w === n ? ' selected' : '') + '>' + A().pad2(n) + ' · ' + esc(wName(wil(n))) + '</option>').join('') + '</select></div></div>' +
      '<div class="seg" style="margin-top:10px" role="group" aria-label="' + esc(t('b_status')) + '">' + [['all', 's_all'], ['late', 's_late'], ['week', 's_week'], ['open', 's_open']].map(([k, w]) => '<button class="fchip" data-pro="st" data-v="' + k + '" aria-pressed="' + (F.st === k) + '">' + esc(t(w)) + '</button>').join('') + '</div></div>';
    const legend = '<div class="lg-row">' + lgd.map(([k, w]) => '<span class="c-' + k + '"><i style="' + (k === 'na' ? 'border:1px solid var(--line2)' : '') + '" class="' + (k === 'done' ? '' : '') + '">' + (SYM[k] || '') + '</i>' + esc(t(w)) + '</span>').join('') + '</div>';
    const shortD = (s) => fmt(s, { day: 'numeric', month: 'short' });
    const thead = '<thead><tr><th class="cl" scope="col">' + esc(t('c_count', { n: rows.length })) + '</th>' + cols.map((i) => '<th scope="col" title="' + esc(A().pick(i.ob.title) + ' · ' + A().TB.periodText(i, A().lang)) + '"><span class="form">' + esc(i.ob.form) + '</span><small>' + esc(shortD(i.date)) + '</small></th>').join('') + '</tr></thead>';
    const tbody = '<tbody>' + rows.map((c) => '<tr><th class="cl" scope="row"><button class="btn g sm" style="padding:0;min-height:48px;justify-content:flex-start;color:var(--ink);font-weight:600;max-width:100%;display:block;width:100%;text-align:start;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" data-pro="client" data-id="' + esc(c.id) + '">' + esc(c.name) + '</button><small>' + esc(A().pick(R.profiles[c.p]).split(' (')[0]) + (c.w ? ' · ' + esc(wName(wil(c.w))) : '') + '</small></th>' +
      cols.map((i) => { const s = cellState(c, i); if (s === 'na') return '<td class="c-na" aria-label="' + esc(t('lg_na')) + '">–</td>'; const lab = t('b_mark', { c: c.name, f: i.ob.form, d: fmt(i.date), s: s === 'done' ? t('lg_done') : A().urg(i.days).l }); return '<td><button class="cell c-' + s + '" data-pro="cell" data-id="' + esc(c.id) + '" data-k="' + esc(i.key) + '" aria-label="' + esc((!SYM[s] && i.days >= 0 ? i.days + ' · ' : '') + lab) + '" aria-pressed="' + (s === 'done') + '"><i>' + (SYM[s] || (i.days >= 0 ? i.days : '')) + '</i></button></td>'; }).join('') + '</tr>').join('') + '</tbody>';
    return filters + '<p class="tiny" style="margin:12px 0 0">' + esc(t('b_window', { n: winDays() })) + '</p>' + legend + (cols.length ? '<div class="board-wrap"><table class="board">' + thead + tbody + '</table></div>' : '<div class="card empty">' + TA.empty.done + '</div>');
  }
  function timeline() {
    const { t, esc, fmt, TA, R } = A(); const I = TA.icon;
    const cs = list0(); const cols = columns(cs);
    if (!cols.length) return '<div class="card empty">' + TA.empty.done + '</div>';
    return '<div class="card"><ul class="tl">' + cols.map((i) => {
      const con = cs.filter((c) => applies(c, i)); const done = con.filter((c) => c.done[i.key]).length; const pend = con.length - done; const u = A().urg(i.days);
      const w = (n) => (con.length ? (n / con.length) * 100 : 0);
      return '<li><div class="when">' + esc(fmt(i.date, { day: 'numeric', month: 'short' })) + '<small>' + esc(A().when(i.days)) + '</small></div><div><b><span class="form">' + esc(i.ob.form) + '</span> ' + esc(A().pick(i.ob.title)) + '</b><div class="tiny">' + esc(A().TB.periodText(i, A().lang)) + ' · ' + esc(A().pick(R.families[i.ob.family])) + '</div>' +
        '<div class="prog" role="img" aria-label="' + esc(t('lg_done') + ' ' + done + ' / ' + con.length) + '"><i style="width:' + w(done) + '%;background:var(--good)"></i><i style="width:' + w(pend) + '%;background:var(--' + ({ over: 'crit', crit: 'crit', serious: 'serious', warn: 'warn', later: 'line2' }[u.k]) + ')"></i></div>' +
        '<div class="row between"><span class="small"><span class="urg ' + u.c + '"><i></i>' + esc(u.l) + '</span> · ' + esc(t('lg_done')) + ' ' + done + '/' + con.length + '</span>' + (pend ? '<button class="btn sm" data-pro="remind-k" data-k="' + esc(i.key) + '">' + I('chat', 's') + esc(t('r_pending', { n: pend })) + '</button>' : '<span class="urg u-good"><i></i>' + esc(t('r_none')) + '</span>') + '</div></div></li>';
    }).join('') + '</ul></div>';
  }
  function clientsPane() {
    const { t, esc, TA, R, wName, wil } = A(); const I = TA.icon;
    const cs = filtered().slice().sort((a, b) => a.name.localeCompare(b.name));
    return '<div class="card"><div class="row between"><h2 style="margin:0">' + esc(t('c_count', { n: list0().length })) + '</h2><div class="btns"><button class="btn p" data-pro="add">' + I('plus', 's') + esc(t('c_add')) + '</button><button class="btn" data-pro="report-all">' + I('print', 's') + esc(t('rep_all')) + '</button></div></div>' +
      '<label class="f" for="fq">' + esc(t('b_search')) + '</label><input class="in" id="fq" type="search" value="' + esc(F.q) + '"><div style="overflow:auto;margin-top:12px"><table class="t"><thead><tr><th>' + esc(t('c_name')) + '</th><th>' + esc(t('b_prof')) + '</th><th>' + esc(t('b_w')) + '</th><th>' + esc(t('c_phone')) + '</th><th><span class="vh">' + esc(t('c_edit')) + '</span></th></tr></thead><tbody>' +
      cs.map((c) => '<tr><td><b>' + esc(c.name) + '</b>' + (c.ref ? '<br><span class="tiny">' + esc(c.ref) + '</span>' : '') + '</td><td>' + esc(A().pick(R.profiles[c.p]).split(' (')[0]) + '</td><td>' + esc(c.w ? wName(wil(c.w)) : '') + '</td><td>' + esc(c.phone || '') + (c.email ? '<br><span class="tiny">' + esc(c.email) + '</span>' : '') + '</td><td><div class="btns" style="flex-wrap:nowrap"><button class="btn sm" data-pro="edit" data-id="' + esc(c.id) + '" aria-label="' + esc(t('c_edit') + ' ' + c.name) + '">' + I('edit', 's') + '</button><button class="btn sm" data-pro="report" data-id="' + esc(c.id) + '" aria-label="' + esc(t('c_report') + ' ' + c.name) + '">' + I('print', 's') + '</button><button class="btn sm d" data-pro="del" data-id="' + esc(c.id) + '" aria-label="' + esc(t('c_del') + ' ' + c.name) + '">' + I('trash', 's') + '</button></div></td></tr>').join('') + '</tbody></table></div></div>';
  }
  function msgFor(c, i, bulk) {
    const { t, fmtL, TB, lang } = A(); const l = c ? c.lang || 'fr' : (lang === 'ar' ? 'ar' : 'fr');
    const W = self.TW[l] || self.TW.fr; const tpl = (l === 'ar' ? meta.tpl_ar : meta.tpl_fr) || W.tpl;
    const date = TB.fmtDate(i.date, l, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const v = { client: bulk ? (l === 'ar' ? 'زبائننا الكرام' : 'à toutes et à tous') : c.name, cabinet: meta.cabinet || (l === 'ar' ? 'مكتبكم' : 'votre cabinet'), form: i.ob.form, title: TB.pick(i.ob.title, l), period: TB.periodText(i, l), date };
    return { body: TB.fill(tpl, v), subj: TB.fill(W.subj, v) };
  }
  function remind() {
    const { t, esc, fmt, TA, TB } = A(); const I = TA.icon;
    const cs = list0(); const cols = columns(cs).filter((i) => cs.some((c) => applies(c, i) && !c.done[i.key]));
    if (!cols.length) return '<div class="card empty">' + TA.empty.done + '<p>' + esc(t('r_none')) + '</p></div>';
    if (!F.key || !cols.find((i) => i.key === F.key)) F.key = cols[0].key;
    const i = cols.find((x) => x.key === F.key); const pend = cs.filter((c) => applies(c, i) && !c.done[i.key]);
    const sent = F.sent[i.key] || (F.sent[i.key] = {});
    const mails = pend.filter((c) => c.email).map((c) => c.email);
    const bulk = msgFor(null, i, true);
    return '<div class="card"><label class="f" for="rk" style="margin-top:0">' + esc(t('r_pick')) + '</label><select class="in" id="rk">' + cols.map((x) => '<option value="' + esc(x.key) + '"' + (x.key === F.key ? ' selected' : '') + '>' + esc(x.ob.form + ' · ' + fmt(x.date) + ' · ' + A().pick(x.ob.title)) + '</option>').join('') + '</select>' +
      '<p class="small" style="margin-top:10px"><b>' + esc(t('r_pending', { n: pend.length })) + '</b> · ' + esc(A().when(i.days)) + '</p><p class="note small">' + I('info', 's') + ' ' + esc(t('r_queue')) + '</p>' +
      (mails.length > 1 ? '<a class="btn sm" href="' + esc('https://mail.google.com/mail/?view=cm&fs=1&bcc=' + encodeURIComponent(mails.join(',')) + '&su=' + encodeURIComponent(bulk.subj) + '&body=' + encodeURIComponent(bulk.body)) + '" target="_blank" rel="noopener">' + I('mail', 's') + esc(t('r_bcc')) + ' (' + mails.length + ')</a>' : '') +
      '<ul class="queue" style="margin-top:10px">' + pend.map((c) => {
        const m = msgFor(c, i); const ph = TB.waNumber(c.phone);
        const wa = demo ? 'https://wa.me/?text=' + encodeURIComponent(m.body) : ph ? TB.links.wa(m.body, ph) : '';
        return '<li class="' + (sent[c.id] ? 'sent' : '') + '"><span class="nm"><b>' + esc(c.name) + '</b><br><span class="tiny">' + esc(c.lang === 'ar' ? 'العربية' : 'Français') + (sent[c.id] ? ' · ' + esc(t('r_sent')) : '') + '</span></span>' +
          (wa ? '<a class="btn sm p" href="' + esc(wa) + '" target="_blank" rel="noopener" data-pro="sent" data-id="' + esc(c.id) + '">' + I('chat', 's') + esc(t('r_wa')) + '</a>' : '<span class="tiny">' + esc(t('r_no_phone')) + '</span>') +
          (c.email ? '<a class="btn sm" href="' + esc(TB.links.gmail(c.email, m.subj, m.body)) + '" target="_blank" rel="noopener" data-pro="sent" data-id="' + esc(c.id) + '">' + esc(t('r_gmail')) + '</a><a class="btn sm" href="' + esc(TB.links.outlookMail(c.email, m.subj, m.body)) + '" target="_blank" rel="noopener" data-pro="sent" data-id="' + esc(c.id) + '">' + esc(t('r_outlook')) + '</a><a class="btn sm g" href="' + esc(TB.links.mailto(c.email, m.subj, m.body)) + '" data-pro="sent" data-id="' + esc(c.id) + '">' + I('mail', 's') + '<span class="vh">' + esc(t('r_mail')) + '</span></a>' : '') +
          '<button class="btn sm g" data-pro="cell" data-id="' + esc(c.id) + '" data-k="' + esc(i.key) + '">' + I('check', 's') + esc(t('r_mark_done')) + '</button></li>';
      }).join('') + '</ul><details style="margin-top:12px"><summary class="small" style="min-height:48px;display:flex;align-items:center;cursor:pointer">' + esc(t('r_tpl')) + '</summary><pre style="white-space:pre-wrap;font:inherit;font-size:14px" class="note">' + esc(pend[0] ? msgFor(pend[0], i).body : '') + '</pre></details></div>';
  }
  function dataPane() {
    const { t, esc, TA } = A(); const I = TA.icon;
    return '<div class="grid g2"><section class="card"><h2>' + I('up') + ' ' + esc(t('d_import')) + '</h2><p class="small muted">' + esc(t('d_import_hint')) + '</p><div class="drop"><label class="btn p" for="imp" style="cursor:pointer">' + I('file', 's') + esc(t('d_import')) + '</label><input id="imp" class="vh" type="file" accept=".xlsx,.csv,.txt,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></div>' +
      '<div class="btns" style="margin-top:12px"><button class="btn sm g" data-pro="model">' + I('down', 's') + esc(t('d_model')) + '</button></div><div class="btns" style="margin-top:12px"><button class="btn" data-pro="exp-x"' + (list0().length ? '' : ' disabled') + '>' + I('down', 's') + esc(t('d_exp_x')) + '</button><button class="btn" data-pro="exp-c"' + (list0().length ? '' : ' disabled') + '>' + I('down', 's') + esc(t('d_exp_c')) + '</button></div></section>' +
      '<section class="card"><h2>' + I('lock') + ' ' + esc(t('d_backup')) + '</h2><p class="small muted">' + esc(t('d_backup_lead')) + '</p><label class="f" for="bp">' + esc(t('d_pass')) + '</label><input class="in" id="bp" type="password" autocomplete="new-password" minlength="10" aria-describedby="bps"><p class="tiny" id="bps" aria-live="polite">' + esc(t('pw_hint')) + '</p>' +
      '<div class="btns" style="margin-top:12px"><button class="btn p" data-pro="backup"' + (demo || !clients.length ? ' disabled' : '') + '>' + I('lock', 's') + esc(t('d_save')) + '</button><label class="btn" for="rst" style="cursor:pointer">' + I('up', 's') + esc(t('d_restore')) + '</label><input id="rst" class="vh" type="file" accept=".tanbih,application/json"></div></section></div>';
  }
  function settings() {
    const { t, esc, TA } = A(); const I = TA.icon;
    return '<div class="grid g2"><form class="card" id="setF"><h2>' + I('gear') + ' ' + esc(t('t_settings')) + '</h2><label class="f" for="sc">' + esc(t('s_cabinet')) + '</label><input class="in" id="sc" maxlength="80" value="' + esc(meta.cabinet || '') + '"><p class="hint">' + esc(t('s_cabinet_hint')) + '</p>' +
      '<label class="f" for="sw">' + esc(t('s_window')) + '</label><select class="in" id="sw">' + [30, 45, 60, 90].map((n) => '<option value="' + n + '"' + (winDays() === n ? ' selected' : '') + '>' + esc(t('s_days', { n })) + '</option>').join('') + '</select>' +
      '<label class="f" for="tf">' + esc(t('s_tpl_fr')) + '</label><textarea class="in" id="tf" lang="fr" dir="ltr">' + esc(meta.tpl_fr || self.TW.fr.tpl) + '</textarea><label class="f" for="ta">' + esc(t('s_tpl_ar')) + '</label><textarea class="in" id="ta" lang="ar" dir="rtl">' + esc(meta.tpl_ar || self.TW.ar.tpl) + '</textarea><p class="hint">' + esc(t('vars')) + '</p>' +
      '<button class="btn p" type="submit" style="margin-top:12px">' + esc(t('c_save')) + '</button></form>' +
      '<section class="card"><h2>' + I('key') + ' ' + esc(t('lic_enter')) + '</h2><p class="small muted">' + esc(t('lic_hint')) + '</p><label class="f" for="lc">' + esc(t('lic_enter')) + '</label><input class="in" id="lc" autocomplete="off" spellcheck="false" dir="ltr" value="' + esc(meta.licence || '') + '"><button class="btn" data-pro="lic-go" style="margin-top:10px">' + esc(t('lic_activate')) + '</button>' +
      (lic ? '<p class="note">' + esc(lic.valid ? t('lic_ok', { c: lic.c, d: lic.exp ? A().fmt(lic.exp) : '∞' }) : t('lic_exp', { d: A().fmt(lic.exp) })) + '</p>' : '') +
      '<h2 class="sec">' + I('shield') + ' ' + esc(A().t('ab_priv')) + '</h2><p class="small">' + esc(t('s_privacy')) + '</p><button class="btn d" data-pro="wipe"' + (demo ? ' disabled' : '') + '>' + I('trash', 's') + esc(t('s_wipe')) + '</button></section></div>';
  }

  // ---------- client form ----------
  function clientForm(c) {
    const { t, esc, dialog, R, DZ, wName, pad2, TA } = A(); const I = TA.icon; c = c || { p: 'ifu', e: 'none', w: '', lang: 'fr' };
    dialog('<div class="dlg-h"><h2 id="dlgT">' + esc(c.id ? t('c_edit') : t('c_add')) + '</h2><button class="ibtn" data-act="close" aria-label="' + esc(t('close')) + '">' + I('x') + '</button></div><form id="cF" novalidate>' +
      '<label class="f" for="cn">' + esc(t('c_name')) + '</label><input class="in" id="cn" required maxlength="120" value="' + esc(c.name || '') + '"><p class="hint" id="cnE" role="alert"></p>' +
      '<div class="grid g2" style="gap:12px"><div><label class="f" for="cp">' + esc(t('b_prof')) + '</label><select class="in" id="cp">' + Object.keys(R.profiles).map((k) => '<option value="' + k + '"' + (c.p === k ? ' selected' : '') + '>' + esc(A().pick(R.profiles[k])) + '</option>').join('') + '</select></div>' +
      '<div><label class="f" for="ce">' + esc(t('wz_q2')) + '</label><select class="in" id="ce">' + [['none', 'emp_none'], ['small', 'emp_small'], ['large', 'emp_large']].map(([k, w]) => '<option value="' + k + '"' + (c.e === k ? ' selected' : '') + '>' + esc(t(w)) + '</option>').join('') + '</select></div>' +
      '<div><label class="f" for="cw">' + esc(t('b_w')) + '</label><select class="in" id="cw"><option value=""></option>' + DZ.wilayas.map((w) => '<option value="' + w[0] + '"' + (+c.w === w[0] ? ' selected' : '') + '>' + pad2(w[0]) + ' · ' + esc(wName(w)) + '</option>').join('') + '</select></div>' +
      '<div><label class="f" for="cl">' + esc(t('c_lang')) + '</label><select class="in" id="cl"><option value="fr"' + (c.lang !== 'ar' ? ' selected' : '') + '>Français</option><option value="ar"' + (c.lang === 'ar' ? ' selected' : '') + '>العربية</option></select></div>' +
      '<div><label class="f" for="ct">' + esc(t('c_phone')) + '</label><input class="in" id="ct" type="tel" inputmode="tel" dir="ltr" value="' + esc(c.phone || '') + '" placeholder="05 50 00 00 00"></div><div><label class="f" for="cm">' + esc(t('c_email')) + '</label><input class="in" id="cm" type="email" dir="ltr" value="' + esc(c.email || '') + '"></div></div>' +
      '<label class="f" for="cr">' + esc(t('c_ref')) + '</label><input class="in" id="cr" maxlength="60" value="' + esc(c.ref || '') + '"><label class="f" for="co">' + esc(t('c_notes')) + '</label><textarea class="in" id="co" maxlength="1000">' + esc(c.notes || '') + '</textarea>' +
      '<div class="btns" style="margin-top:14px"><button class="btn p" type="submit">' + esc(t('c_save')) + '</button><button class="btn" type="button" data-act="close">' + esc(t('close')) + '</button></div></form>', (d) => {
      A().$('#cF', d).addEventListener('submit', async (e) => {
        e.preventDefault(); const $ = (s) => A().$(s, d); const name = $('#cn').value.trim();
        if (!name) { $('#cnE').textContent = t('c_name_req'); $('#cn').setAttribute('aria-invalid', 'true'); $('#cn').focus(); return; }
        if (!c.id && !demo && clients.length >= cap()) { A().toast(capMsg()); return; }
        const n = Object.assign({}, c, { id: c.id || uid(), name, p: $('#cp').value, e: $('#cp').value === 'ae' ? 'none' : $('#ce').value, w: $('#cw').value ? +$('#cw').value : null, lang: $('#cl').value, phone: $('#ct').value.trim(), email: $('#cm').value.trim(), ref: $('#cr').value.trim(), notes: $('#co').value.trim(), done: c.done || {}, created: c.created || A().today() });
        const L = list0(); const k = L.findIndex((x) => x.id === n.id); if (k >= 0) L[k] = n; else L.push(n);
        await saveClient(n); A().closeDialog(); A().toast(t('c_saved')); rerender();
      });
    });
  }
  function clientMenu(c) {
    const { t, esc, dialog, TA, TB, R } = A(); const I = TA.icon;
    const its = instFor(c, A().TB.addDays(A().today(), -30), A().TB.addDays(A().today(), 120));
    dialog('<div class="dlg-h"><h2 id="dlgT">' + esc(c.name) + '</h2><button class="ibtn" data-act="close" aria-label="' + esc(t('close')) + '">' + I('x') + '</button></div><p class="tiny">' + esc(A().pick(R.profiles[c.p])) + '</p><ul class="dl">' +
      its.map((i) => '<li class="row between" style="padding:8px 0"><span><span class="form">' + esc(i.ob.form) + '</span> ' + esc(A().fmt(i.date)) + '<br><span class="tiny">' + esc(A().pick(i.ob.title)) + '</span></span>' + (c.done[i.key] ? '<span class="urg u-good"><i></i>' + esc(t('lg_done')) + '</span>' : '<span class="urg ' + A().urg(i.days).c + '"><i></i>' + esc(A().urg(i.days).l) + '</span>') + '</li>').join('') + '</ul>' +
      '<div class="btns" style="margin-top:12px"><button class="btn" data-pro="edit" data-id="' + esc(c.id) + '">' + I('edit', 's') + esc(t('c_edit')) + '</button><button class="btn" data-pro="report" data-id="' + esc(c.id) + '">' + I('print', 's') + esc(t('c_report')) + '</button></div>');
  }

  // ---------- report (print) ----------
  function report(cs, ym) {
    const { t, esc, TB, R } = A(); const l = A().lang; ym = ym || A().today().slice(0, 7);
    const from = ym + '-01', to = TB.addDays(TB.addMonths(from, 1), -1); const cab = meta.cabinet || 'Tanbih';
    const pages = cs.map((c) => {
      const its = instFor(c, from, to);
      return '<section class="pg" dir="' + (l === 'ar' ? 'rtl' : 'ltr') + '"><p style="margin:0;font-weight:600">' + esc(cab) + '</p><h1>' + esc(t('rep_title', { m: TB.monthName(ym, l) })) + '</h1><p><b>' + esc(c.name) + '</b>' + (c.ref ? ' · ' + esc(c.ref) : '') + ' · ' + esc(A().pick(R.profiles[c.p])) + '</p>' +
        (its.length ? '<table><thead><tr><th>' + esc(t('d_date')) + '</th><th>' + esc(t('r_pick')) + '</th><th>' + esc(t('d_basis')) + '</th><th>' + esc(t('rep_status')) + '</th></tr></thead><tbody>' + its.map((i) => '<tr><td>' + esc(A().fmtL(i.date)) + (i.override ? '<br><small>' + esc(t('f_ext')) + '</small>' : '') + '</td><td><b>' + esc(i.ob.form) + '</b> ' + esc(A().pick(i.ob.title)) + '<br><small>' + esc(TB.periodText(i, l)) + '</small></td><td><small>' + esc(i.ob.legal) + '</small></td><td>' + esc(c.done[i.key] ? t('lg_done') + ' (' + A().fmt(c.done[i.key]) + ')' : i.days < 0 ? t('lg_over') : t('s_open')) + '</td></tr>').join('') + '</tbody></table>' : '<p>' + esc(t('rep_none')) + '</p>') +
        '<p style="margin-top:16px;font-size:10pt">' + esc(t('rep_prepared', { c: cab, d: A().fmt(A().today()) })) + ' ' + esc(t('disclaimer')) + '</p></section>';
    });
    const el = document.getElementById('print'); el.innerHTML = pages.join(''); el.setAttribute('aria-hidden', 'false');
    setTimeout(() => { window.print(); el.setAttribute('aria-hidden', 'true'); }, 50);
  }

  // ---------- import / export ----------
  const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]/g, '');
  const HEAD = { name: ['nom', 'name', 'client', 'raisonsociale', 'الاسم', 'التسمية', 'denomination'], p: ['statut', 'status', 'regime', 'profil', 'الوضعية', 'النظام'], e: ['salaries', 'employees', 'effectif', 'staff', 'الأجراء', 'العمال'], w: ['wilaya', 'الولاية'], phone: ['telephone', 'tel', 'phone', 'mobile', 'whatsapp', 'الهاتف'], email: ['email', 'mail', 'courriel', 'البريد'], ref: ['reference', 'ref', 'dossier', 'code', 'المرجع'], notes: ['notes', 'note', 'remarques', 'ملاحظات'], lang: ['langue', 'language', 'اللغة'] };
  function mapProfile(v) { v = norm(v); if (/auto|^ae$|anae|مقاول/.test(v)) return 'ae'; if (/soci|sarl|eurl|spa|snc|شركة|^ibs/.test(v)) return 'societe'; if (/simpl|bnc|liberal|libéral|مبسط|حرة/.test(v)) return 'simp'; if (/reel|حقيقي|real|actual/.test(v)) return 'reel'; return 'ifu'; }
  function mapEmp(v) { const s = norm(v); const n = parseInt(s, 10); if (!isNaN(n)) return n <= 0 ? 'none' : n < 10 ? 'small' : 'large'; if (/large|10|plus|أكثر/.test(s)) return 'large'; if (/small|moins|petit|أقل/.test(s)) return 'small'; return 'none'; }
  function mapW(v) { const n = parseInt(v, 10); if (n >= 1 && n <= 69) return n; const k = norm(v); const w = A().DZ.wilayas.find((x) => norm(x[1]) === k || norm(x[2]) === k); return w ? w[0] : null; }
  function rowsToClients(rows) {
    if (!rows.length) return { list: [], skipped: 0 };
    rows = rows.map((r) => r.map((c) => self.TSHEET.unsafe(c)));
    const h = rows[0].map(norm); const idx = {}; for (const [k, names] of Object.entries(HEAD)) { const i = h.findIndex((x) => names.map(norm).includes(x)); if (i >= 0) idx[k] = i; }
    if (idx.name == null) idx.name = 0;
    let skipped = 0; const out = [];
    for (const r of rows.slice(1)) {
      const g = (k) => (idx[k] != null ? String(r[idx[k]] == null ? '' : r[idx[k]]).trim() : '');
      const name = g('name').replace(/^'/, ''); if (!name) { skipped++; continue; }
      const p = mapProfile(g('p'));
      out.push({ id: uid(), name: name.slice(0, 120), p, e: p === 'ae' ? 'none' : mapEmp(g('e')), w: mapW(g('w')), phone: g('phone').replace(/^'/, ''), email: g('email'), ref: g('ref').replace(/^'/, '').slice(0, 60), notes: g('notes').slice(0, 1000), lang: /ar|عرب/.test(norm(g('lang'))) ? 'ar' : 'fr', done: {}, created: A().today() });
    }
    return { list: out, skipped };
  }
  async function importFile(f) {
    const { t, toast } = A();
    try {
      const buf = await f.arrayBuffer(); const head = new Uint8Array(buf.slice(0, 2));
      const rows = head[0] === 0x50 && head[1] === 0x4b ? await self.TSHEET.readXlsx(buf) : self.TSHEET.parseCSV(new TextDecoder().decode(buf));
      const { list, skipped } = rowsToClients(rows); let room = list.length;
      if (!demo) room = Math.max(0, cap() - clients.length);
      const take = list.slice(0, room); for (const c of take) { list0().push(c); await saveClient(c); }
      toast(t('d_imported', { n: take.length }) + (skipped ? ' ' + t('d_skipped', { n: skipped }) : '') + (take.length < list.length ? ' ' + capMsg() : ''));
      tab = 'board'; rerender();
    } catch (e) { toast(t('d_bad_file')); }
  }
  const COLS = ['nom', 'statut', 'salaries', 'wilaya', 'telephone', 'email', 'reference', 'notes', 'langue'];
  const EMPN = { none: 0, small: 1, large: 10 };
  function exportRows() { return [COLS].concat(list0().map((c) => [c.name, c.p, EMPN[c.e] || 0, c.w || '', c.phone || '', c.email || '', c.ref || '', c.notes || '', c.lang || 'fr'])); }
  function boardRows() {
    const cols = columns(list0()); const { fmt } = A();
    return [['client'].concat(cols.map((i) => i.ob.form + ' ' + i.date))].concat(list0().map((c) => [c.name].concat(cols.map((i) => { const s = cellState(c, i); return s === 'na' ? '' : s === 'done' ? 'fait ' + (c.done[i.key] || '') : s; }))));
  }

  // ---------- encrypted backup (AES-GCM, PBKDF2-SHA256) ----------
  // OWASP 2023 guidance for PBKDF2-HMAC-SHA256. Older backups (310 000) still open: the count is read from the file.
  const ITER = 600000;
  const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = (s) => { const b = atob(s); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  async function keyFrom(pass, salt, iter) { const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
  async function backup(pass) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await keyFrom(pass, salt, ITER);
    const data = new TextEncoder().encode(JSON.stringify({ v: 1, at: A().today(), clients, meta: Object.assign({}, meta, { licence: meta.licence || '' }) }));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data));
    return JSON.stringify({ app: 'tanbih', v: 1, kdf: 'PBKDF2-SHA256', iter: ITER, salt: b64(salt), iv: b64(iv), data: b64(ct) });
  }
  async function restore(text, pass) {
    const o = JSON.parse(text); if (o.app !== 'tanbih') throw new Error('file');
    const it = o.iter || 310000; if (!(it >= 100000 && it <= 5000000)) throw new Error('iter');
    const key = await keyFrom(pass, unb64(o.salt), it);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(o.iv) }, key, unb64(o.data));
    const d = JSON.parse(new TextDecoder().decode(pt));
    await clear('clients'); for (const c of d.clients || []) await put('clients', c);
    for (const [k, v] of Object.entries(d.meta || {})) await put('meta', { k, v });
    await load(); return clients.length;
  }

  // ---------- events ----------
  function rerender() { const m = document.getElementById('main'); if (m && location.hash.startsWith('#/pro')) render(m); }
  function wire(m) {
    const { $, t } = A();
    const q = $('#fq', m); if (q) q.addEventListener('input', (e) => { F.q = e.target.value; const pos = e.target.selectionStart; rerender(); const n = $('#fq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
    const fp = $('#fp', m); if (fp) fp.addEventListener('change', (e) => { F.prof = e.target.value; rerender(); $('#fp').focus(); });
    const fw = $('#fw', m); if (fw) fw.addEventListener('change', (e) => { F.w = e.target.value; rerender(); $('#fw').focus(); });
    const rk = $('#rk', m); if (rk) rk.addEventListener('change', (e) => { F.key = e.target.value; rerender(); $('#rk').focus(); });
    const bpi = $('#bp', m); if (bpi) bpi.addEventListener('input', () => { const v = bpi.value, k = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(v)).length; $('#bps', m).textContent = !v ? t('pw_hint') : v.length >= 14 && k >= 3 ? t('pw_strong') : v.length >= 10 ? t('pw_ok') : t('pw_weak'); });
    const imp = $('#imp', m); if (imp) imp.addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) importFile(f); });
    const rst = $('#rst', m); if (rst) rst.addEventListener('change', async (e) => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return; const pass = $('#bp').value; const { t, toast } = A();
      try { const n = await restore(await f.text(), pass); demo = false; toast(t('d_restored', { n })); rerender(); } catch (er) { toast(t('d_bad_pass')); }
    });
    const sf = $('#setF', m); if (sf) sf.addEventListener('submit', async (e) => {
      e.preventDefault(); await setMeta('cabinet', $('#sc').value.trim()); await setMeta('window', +$('#sw').value); await setMeta('tpl_fr', $('#tf').value); await setMeta('tpl_ar', $('#ta').value); A().toast(A().t('s_saved'));
    });
    const tl = $('[role=tablist]', m); if (tl) tl.addEventListener('keydown', (e) => {
      const tabs = Array.from(tl.querySelectorAll('[role=tab]')); const i = tabs.indexOf(document.activeElement); if (i < 0) return;
      const rtl = document.documentElement.dir === 'rtl'; let n = null;
      if (e.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) n = (i + 1) % tabs.length; else if (e.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) n = (i - 1 + tabs.length) % tabs.length; else if (e.key === 'Home') n = 0; else if (e.key === 'End') n = tabs.length - 1;
      if (n != null) { e.preventDefault(); tab = tabs[n].dataset.v; rerender(); const b = document.getElementById('tab-' + tab); if (b) b.focus(); }
    });
  }
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-pro]'); if (!b) return; const a = b.dataset.pro; const { t, toast, download, dialog, esc, TA, $ } = A();
    const find = (id) => list0().find((c) => c.id === id);
    if (a === 'sent') { const k = F.key; (F.sent[k] || (F.sent[k] = {}))[b.dataset.id] = true; setTimeout(rerender, 400); return; } // the link opens normally
    e.preventDefault();
    if (a === 'tab') { tab = b.dataset.v; rerender(); const nb = document.getElementById('tab-' + tab); if (nb) nb.focus(); }
    else if (a === 'demo') { demo = true; demoList = sample(); seedDone(demoList); tab = 'board'; rerender(); }
    else if (a === 'demo-off') { demo = false; demoList = []; rerender(); }
    else if (a === 'st') { F.st = b.dataset.v; rerender(); const nb = document.querySelector('[data-pro=st][data-v=' + F.st + ']'); if (nb) nb.focus(); }
    else if (a === 'cell') {
      const c = find(b.dataset.id); if (!c) return; const k = b.dataset.k; const was = c.done[k];
      if (was) delete c.done[k]; else c.done[k] = A().today(); await saveClient(c);
      const label = b.getAttribute('aria-label'); rerender();
      const nb = document.querySelector('[data-pro=cell][data-id="' + c.id + '"][data-k="' + k + '"]'); if (nb) nb.focus();
      toast(was ? t('s_open') : t('lg_done'), { label: t('undo'), fn: async () => { if (was) c.done[k] = was; else delete c.done[k]; await saveClient(c); rerender(); } });
    }
    else if (a === 'add') { if (!demo && clients.length >= cap()) return toast(capMsg()); clientForm(); }
    else if (a === 'edit') clientForm(find(b.dataset.id));
    else if (a === 'client') clientMenu(find(b.dataset.id));
    else if (a === 'del') { const c = find(b.dataset.id); if (!c || !confirm(t('c_del_q', { n: c.name }))) return; const L = list0(); L.splice(L.indexOf(c), 1); if (!demo) await del('clients', c.id); rerender(); }
    else if (a === 'report') { A().closeDialog(); report([find(b.dataset.id)].filter(Boolean)); }
    else if (a === 'report-all') report(filtered());
    else if (a === 'remind-k') { F.key = b.dataset.k; tab = 'remind'; rerender(); }
    else if (a === 'model') download('tanbih-modele.xlsx', self.TSHEET.xlsx([COLS, ['Boulangerie Exemple', 'ifu', 3, 16, '0550 00 00 00', 'contact@exemple.example', 'D-001', '', 'fr']], 'Clients'));
    else if (a === 'exp-x') { const day = A().today(); download('tanbih-clients-' + day + '.xlsx', self.TSHEET.xlsx(exportRows(), 'Clients')); }
    else if (a === 'exp-c') { const day = A().today(); download('tanbih-clients-' + day + '.csv', self.TSHEET.toCSV(exportRows()), 'text/csv;charset=utf-8'); download('tanbih-tableau-' + day + '.csv', self.TSHEET.toCSV(boardRows()), 'text/csv;charset=utf-8'); }
    else if (a === 'backup') { const p = $('#bp').value; if (p.length < 10) { toast(t('d_short')); $('#bp').focus(); return; } download('tanbih-' + A().today() + '.tanbih', await backup(p), 'application/json'); }
    else if (a === 'wipe') { if (!confirm(t('s_wipe_q'))) return; await clear('clients'); await clear('meta'); clients = []; meta = {}; lic = null; rerender(); }
    else if (a === 'lic') { tab = 'settings'; rerender(); const l = document.getElementById('lc'); if (l) l.focus(); }
    else if (a === 'lic-go') { const v = $('#lc').value; if (await activate(v)) rerender(); }
  });
  window.addEventListener('hashchange', () => { if (/^#pro=/.test(location.hash)) activateFromHash(); });
  // clients per wilaya for the map's heat layer, counted on this device; sample: the sample firm (never saved)
  async function wilayaCounts(useSample) {
    if (!loaded) await load();
    const src = useSample ? sample() : list0(); const c = {};
    for (const x of src) if (x.w) c[+x.w] = (c[+x.w] || 0) + 1;
    return { c, total: src.length, licensed: !!lic, sample: !!useSample || demo };
  }
  self.TPRO = { render, activateFromHash, wilayaCounts, _test: { rowsToClients, verify, backup, restore, sample, cap } };
})();
