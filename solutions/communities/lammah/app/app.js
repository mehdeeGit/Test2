/* Lammah host app: make a gathering, send one private link, see who is coming, who brings what and who has paid their share.
   The host key of each gathering is kept in this browser only (localStorage), never in an address that reaches a server.
   Lammah never moves money and never sends a message: WhatsApp opens with the text ready, and the host taps send. */
(function () {
  'use strict';
  const t = B.t, esc = B.esc, $ = B.$, $$ = B.$$;
  const HK = 'lammah.h.v1';
  const ID = /^[A-Za-z0-9_-]{16}$/, KEY = /^[A-Za-z0-9_-]{16,64}$/;

  /* ---------- the gatherings on this phone: id, host key and a little to list them ---------- */
  const mine = () => { const a = B.get(HK, []); return (Array.isArray(a) ? a : []).filter((g) => g && ID.test(g.id) && KEY.test(g.key)).slice(0, 60); };
  const remember = (id, key, ev) => { const a = mine().filter((g) => g.id !== id); a.unshift({ id, key, title: String(ev.title).slice(0, 80), start: ev.start, tz: ev.tz, type: ev.type, allDay: !!ev.allDay }); B.set(HK, a.slice(0, 60)); };
  const forget = (id) => B.set(HK, mine().filter((g) => g.id !== id));
  const keyOf = (id) => (mine().find((g) => g.id === id) || {}).key || '';

  /* ---------- state ---------- */
  let view = 'home', cur = null, tab = 'share', busy = false;
  const NAV = [['home', 'list', 'My gatherings'], ['new', 'plus', 'New gathering'], ['set', 'gear', 'Settings']];
  const go = (v) => { view = v; render(); const m = $('#main'); m.focus({ preventScroll: true }); scrollTo(0, 0); };
  async function act(fn) { if (busy) return; busy = true; try { await fn(); } catch (e) { B.toast(L.err(e), true); if (cur && (e.status === 404 || e.status === 410)) { forget(cur.id); cur = null; go('home'); } } finally { busy = false; } }
  const hdr = () => ({ 'x-host-key': cur.key });
  const statusText = (s) => t({ yes: 'Coming', maybe: 'Maybe', no: 'Not coming' }[s] || 'Coming');
  const chipCls = (s) => (s === 'yes' ? 'ok' : s === 'maybe' ? 'warn' : '');

  // sheets give focus back to the button that opened them
  let back = null; const close0 = B.close;
  B.close = () => { const had = !!$('#sheet'); close0(); if (had && back && document.contains(back)) { const b = back; back = null; b.focus(); } };
  function sheet(html, opt) { const from = document.activeElement; const s = B.sheet(html, opt); back = from; const h = $('h2', s); if (h) { if (!h.id) h.id = 'shT'; s.setAttribute('aria-labelledby', h.id); h.setAttribute('tabindex', '-1'); setTimeout(() => h.focus(), 30); } return s; }

  /* ---------- screens ---------- */
  function render() {
    B.applyLang(); document.title = (view === 'ev' && cur && cur.d ? cur.d.ev.title + ' · ' : '') + t('Lammah');
    $('#bname').textContent = t('Lammah'); $('#bsub').textContent = t('Gatherings made easy'); $('#skip').textContent = t('Skip to content');
    $('#nav').setAttribute('aria-label', t('Lammah'));
    $('#nav').innerHTML = NAV.map(([k, ic, l]) => '<button type="button" data-go="' + k + '"' + (view === k || (view === 'ev' && k === 'home') ? ' class="on" aria-current="page"' : '') + '>' + B.icon(ic) + '<span>' + esc(t(l)) + '</span></button>').join('');
    $('#main').innerHTML = '<div class="wrapw">' + (view === 'ev' && cur && cur.d ? evView() : view === 'new' ? newView() : view === 'set' ? setView() : home()) + '<p class="foot"><a href="/solutions/communities/lammah/?lang=' + B.lang + '">' + esc(t('About Lammah')) + '</a> · ' + esc(t('A product of Auress Labs')) + '</p></div>';
  }
  const tiles = () => '<div class="tiles">' + Object.entries(L.TYPES).map(([k, ty]) => '<button type="button" class="tile" data-new="' + k + '"><span class="e" aria-hidden="true">' + ty.i + '</span><b>' + esc(t(ty.n)) + '</b><small>' + esc(t(ty.d)) + '</small></button>').join('') +
    '<a class="tile sport" href="' + L.BEENATNA + '"><span class="e" aria-hidden="true">⚽</span><b>' + esc(t('Sport game')) + '</b><small>' + esc(t('Use Beenatna, made for sports groups')) + '</small></a></div>';
  function row(g) {
    const ty = L.TYPES[g.type] || L.TYPES.other;
    return '<button type="button" class="li" data-open="' + g.id + '"><span class="ic" aria-hidden="true">' + ty.i + '</span><span class="grow"><span class="t" dir="auto">' + esc(g.title) + '</span><span class="s">' + esc(L.when({ start: g.start, tz: g.tz, allDay: g.allDay })) + '</span></span><span class="chip">' + esc(L.rel(g)) + '</span>' + B.icon('chev') + '</button>';
  }
  function home() {
    const all = mine(), now = Date.now() - 864e5;
    const up = all.filter((g) => g.start >= now).sort((a, b) => a.start - b.start), past = all.filter((g) => g.start < now).sort((a, b) => b.start - a.start);
    let h = '<div class="row between wrap"><div><h1>' + esc(t('My gatherings')) + '</h1><p class="lead">' + esc(t('One private link for answers, a bring-list and who has paid their share. Guests need no app and no account.')) + '</p></div>' +
      '<button type="button" class="btn p" data-go="new">' + B.icon('plus') + esc(t('New gathering')) + '</button></div>';
    if (!all.length) h += '<div class="card notice"><h2>' + esc(t('Plan a gathering in a minute')) + '</h2><p class="small mute" style="margin:6px 0 0">' + esc(t('What kind of gathering?')) + '</p>' + tiles() + '</div>';
    if (up.length) h += '<div class="sec"><h2>' + esc(t('Upcoming')) + '</h2></div><div class="list">' + up.map(row).join('') + '</div>';
    if (past.length) h += '<div class="sec"><h2>' + esc(t('Earlier')) + '</h2></div><div class="list">' + past.map(row).join('') + '</div>';
    return h;
  }
  function newView() {
    return '<h1>' + esc(t('New gathering')) + '</h1><p class="lead">' + esc(t('What kind of gathering?')) + '</p>' + tiles() +
      '<div class="rule"><b>⚽ ' + esc(t('Sports games')) + '</b><p class="small">' + esc(t('For football, padel or any sports group, use Beenatna: teams, payments and scores are built in.')) + '</p><a class="btn sm" style="margin-top:10px" href="' + L.BEENATNA + '">' + esc(t('Open Beenatna')) + '</a></div>';
  }
  function setView() {
    const all = mine();
    return '<h1>' + esc(t('Settings')) + '</h1><div class="grid2" style="margin-top:14px"><div class="card"><h2>' + esc(t('Language')) + '</h2><div style="margin-top:10px">' + L.langSelect() + '</div></div>' +
      '<div class="card"><h2>🔒 ' + esc(t('Privacy')) + '</h2><p class="small" style="margin:6px 0 0">' + esc(t('Lammah keeps each gathering on our server only until 60 days after it ends, then deletes it by itself. Guests give a first name and a headcount; no phone numbers, emails or accounts. We never send messages for you: WhatsApp opens with the text ready, and you tap send.')) + '</p><p class="small" style="margin:6px 0 0">' + esc(t('We store your gathering only to run its link. We never sell it, never use it for advertising and never message your guests.')) + '</p><p class="small mute" style="margin:6px 0 0">' + esc(t('Please only add what your guests would expect: no ID numbers, health details or bank details.')) + '</p>' + L.privacyMore() + '</div></div>' +
      '<div class="card notice"><h2>' + esc(t('Gatherings on this phone')) + '</h2><p class="small mute" style="margin:6px 0 0">' + esc(t('Your host links are kept only in this browser. If you clear it, open the gathering again from the host link you copied.')) + '</p>' +
      (all.length ? '<div class="list" style="margin-top:10px">' + all.map((g) => '<div class="ans"><div class="grow"><span dir="auto"><b>' + esc(g.title) + '</b></span><div class="small mute">' + esc(L.when({ start: g.start, tz: g.tz, allDay: g.allDay })) + '</div></div><button type="button" class="btn sm" data-forget="' + g.id + '">' + esc(t('Forget on this phone')) + '</button></div>').join('') + '</div>' : '') + '</div>';
  }

  /* ---------- one gathering ---------- */
  const TABS = [['share', 'Share'], ['guests', 'Guests'], ['list', 'Bring-list'], ['money', 'Money']];
  function evView() {
    const d = cur.d, ev = d.ev, ty = L.TYPES[ev.type] || L.TYPES.other;
    let h = '<button type="button" class="btn sm" data-go="home">' + B.icon('back') + esc(t('Back')) + '</button>' +
      '<div class="card notice"><div class="ehead"><span class="e" aria-hidden="true">' + ty.i + '</span><div class="grow"><h1 dir="auto">' + esc(ev.title) + '</h1><p class="lead">' + esc(L.when(ev, true)) + (ev.place ? ' · <span dir="auto">' + esc(ev.place) + '</span>' : '') + '</p></div>' +
      '<button type="button" class="btn icon-btn" data-act="edit" aria-label="' + esc(t('Edit the gathering')) + '">' + B.icon('edit') + '</button></div>' +
      '<div class="counts"><div><b>' + (d.counts.adults + d.counts.children) + '</b><span>' + esc(t('{0} adults · {1} children', d.counts.adults, d.counts.children)) + '</span></div><div><b>' + d.counts.maybe + '</b><span>' + esc(t('Maybe')) + '</span></div><div><b>' + d.counts.no + '</b><span>' + esc(t('Not coming')) + '</span></div></div></div>';
    h += '<div class="tabs" role="tablist" aria-label="' + esc(ev.title) + '">' + TABS.map(([k, l]) => '<button type="button" role="tab" id="tab-' + k + '" aria-controls="panel" aria-selected="' + (tab === k) + '"' + (tab === k ? '' : ' tabindex="-1"') + ' data-tab="' + k + '">' + esc(t(l)) + (k === 'guests' && d.rsvps.length ? ' (' + d.rsvps.length + ')' : '') + '</button>').join('') + '</div>';
    h += '<div id="panel" role="tabpanel" aria-labelledby="tab-' + tab + '">' + (tab === 'guests' ? guestsTab() : tab === 'list' ? listTab() : tab === 'money' ? moneyTab() : shareTab()) + '</div>';
    return h;
  }
  function shareTab() {
    const d = cur.d, url = L.guestUrl(cur.id), qr = B.qrSvg ? B.qrSvg(url) : '';
    return '<div class="grid2"><div class="card"><h2>' + esc(t('Send the invitation')) + '</h2><p class="small mute" style="margin:6px 0 0">' + esc(t('Anyone with this link can answer. Send it only to the people you invite.')) + '</p>' +
      '<div class="linkbox"><code>' + esc(url) + '</code><button type="button" class="btn sm" data-act="copy">' + B.icon('copy') + esc(t('Copy')) + '</button></div>' +
      '<div class="btns"><button type="button" class="btn p" data-act="wa">' + B.icon('wa') + esc(t('Invite on WhatsApp')) + '</button><button type="button" class="btn" data-act="ics">' + B.icon('cal') + esc(t('Add to my calendar')) + '</button></div>' +
      (qr ? '<details style="margin-top:10px"><summary class="btn sm" style="list-style:none">' + B.icon('qr') + esc(t('Show the QR code')) + '</summary><div class="qr" role="img" aria-label="' + esc(t('Scan to answer')) + '">' + qr + '</div></details>' : '') + '</div>' +
      '<div class="card"><h2>' + esc(t('Manage from another phone')) + '</h2><p class="small mute" style="margin:6px 0 0">' + esc(t('This is your host link. Anyone with it can change or delete the gathering, so keep it to yourself.')) + '</p><div class="btns"><button type="button" class="btn" data-act="hostlink">' + B.icon('link') + esc(t('Copy the host link')) + '</button></div>' +
      '<p class="small mute" style="margin:14px 0 0">🗓️ ' + esc(t('Deleted automatically on {0}', L.deleteOn(d.expiresAt, d.ev.tz))) + '</p><div class="btns"><button type="button" class="btn" data-act="del" style="color:var(--bad-t)">' + B.icon('trash') + esc(t('Delete the gathering')) + '</button></div></div></div>';
  }
  const norm = (s) => String(s || '').trim().toLowerCase();
  function guestsTab() {
    const d = cur.d, answered = new Set(d.rsvps.map((r) => norm(r.name))), waiting = (d.inv || []).filter((n) => !answered.has(norm(n)));
    const order = { yes: 0, maybe: 1, no: 2 }, list = d.rsvps.slice().sort((a, b) => order[a.status] - order[b.status] || a.at - b.at);
    let h = list.length ? '<div class="card" style="padding:0">' + list.map((r) => '<div class="ans"><div class="grow"><bdi class="nm">' + esc(r.name) + '</bdi>' + (r.status !== 'no' ? '<div class="small mute">' + esc(t('{0} adults · {1} children', r.adults, r.children)) + '</div>' : '') + (r.msg ? '<div class="msg" dir="auto">“' + esc(r.msg) + '”</div>' : '') + '</div><span class="chip ' + chipCls(r.status) + '">' + esc(statusText(r.status)) + '</span><button type="button" class="btn icon-btn" data-unrsvp="' + r.id + '" aria-label="' + esc(t('Remove this answer?') + ' ' + r.name) + '">' + B.icon('trash') + '</button></div>').join('') + '</div>'
      : '<div class="empty"><div class="e" aria-hidden="true">💬</div><h3>' + esc(t('No answers yet')) + '</h3><p>' + esc(t('Send the link and answers appear here.')) + '</p><button type="button" class="btn p" data-act="wa">' + B.icon('wa') + esc(t('Invite on WhatsApp')) + '</button></div>';
    h += '<div class="sec"><h2>' + esc(t('Invited, no answer yet')) + '</h2><button type="button" class="btn sm" data-act="inv">' + B.icon('edit') + esc(t('Edit the invite list')) + '</button></div>';
    h += waiting.length ? '<div class="card" style="padding:0">' + waiting.map((n, i) => '<div class="ans"><bdi class="nm grow">' + esc(n) + '</bdi><button type="button" class="btn sm" data-remind="' + i + '">' + B.icon('wa') + esc(t('Remind on WhatsApp')) + '</button></div>').join('') + '</div>'
      : '<p class="small mute" style="margin:0 4px">' + esc(t('Names only, one per line. Only you see this list, to know who has not answered.')) + '</p>';
    if (d.rsvps.length) h += '<div class="btns"><button type="button" class="btn" data-act="csv">' + B.icon('down') + esc(t('Export the guest list (CSV)')) + '</button></div>';
    return h;
  }
  function listTab() {
    const d = cur.d, opts = d.rsvps.filter((r) => r.status !== 'no');
    let h = '<div class="row between wrap" style="margin-bottom:10px"><span></span><button type="button" class="btn sm" data-act="items">' + B.icon('edit') + esc(t('Edit the list')) + '</button></div>';
    if (!d.items.length) return h + '<div class="empty"><div class="e" aria-hidden="true">🧺</div><h3>' + esc(t('Nothing on the list yet.')) + '</h3><button type="button" class="btn p" data-act="items">' + B.icon('plus') + esc(t('Edit the list')) + '</button></div>';
    return h + '<div class="card" style="padding:0">' + d.items.map((it) => {
      const pct = Math.round((it.by.length / it.qty) * 100), free = opts.filter((r) => !it.by.some((b) => b.id === r.id));
      return '<div class="item" style="flex-wrap:wrap"><div class="grow" style="min-width:160px"><div dir="auto"><b>' + esc(it.label) + '</b>' + (it.qty > 1 ? ' <span class="small mute">×' + it.qty + '</span>' : '') + '</div>' +
        '<div class="who">' + (it.by.length ? it.by.map((b) => '<span class="row" style="display:inline-flex;gap:4px"><bdi>' + esc(b.name) + '</bdi><button type="button" class="btn sm icon-btn" data-free="' + it.id + '" data-r="' + b.id + '" aria-label="' + esc(t('Free it') + ': ' + b.name + ', ' + it.label) + '">' + B.icon('x') + '</button></span>').join(' ') : esc(t('Nobody yet'))) + '</div>' +
        '<div class="bar" aria-hidden="true"><i style="width:' + pct + '%"></i></div></div>' +
        (it.by.length < it.qty && free.length ? '<label class="vh" for="as-' + it.id + '">' + esc(t('Who brings it?') + ' ' + it.label) + '</label><select class="in" style="width:auto;min-height:48px" id="as-' + it.id + '" data-assign="' + it.id + '"><option value="">' + esc(t('Assign')) + '…</option>' + free.map((r) => '<option value="' + r.id + '">' + esc(r.name) + '</option>').join('') + '</select>' : '') + '</div>';
    }).join('') + '</div>';
  }
  const dueOf = (r, ev) => (r.status !== 'yes' || ev.share !== 'fixed' ? 0 : ev.shareBy === 'rsvp' ? ev.shareCents : ev.shareCents * r.adults);
  function moneyTab() {
    const d = cur.d, ev = d.ev;
    if (ev.share !== 'fixed' || !ev.shareCents) return '<div class="empty"><div class="e" aria-hidden="true">🤝</div><h3>' + esc(t('No cost to share for this gathering.')) + '</h3><button type="button" class="btn" data-act="edit">' + esc(t('Set a share')) + '</button></div>';
    const yes = d.rsvps.filter((r) => r.status === 'yes'), exp = yes.reduce((a, r) => a + dueOf(r, ev), 0), got = yes.filter((r) => r.paid).reduce((a, r) => a + dueOf(r, ev), 0);
    let h = '<div class="counts money"><div><b>' + esc(B.money(exp, ev.currency)) + '</b><span>' + esc(t('Expected')) + '</span></div><div><b>' + esc(B.money(got, ev.currency)) + '</b><span>' + esc(t('Ticked as paid')) + '</span></div><div><b>' + esc(B.money(exp - got, ev.currency)) + '</b><span>' + esc(t('Still to settle')) + '</span></div></div>' +
      '<div class="rule"><b>' + esc(t(ev.shareBy === 'rsvp' ? 'The host suggests {0} per answer.' : 'The host suggests {0} per adult.', B.money(ev.shareCents, ev.currency))) + '</b><p class="small">' + esc(t('Ticks are only for you. Guests never see them, and Lammah never takes or sends money.')) + '</p></div>';
    if (!yes.length) return h + '<div class="empty"><h3>' + esc(t('No answers yet')) + '</h3></div>';
    return h + '<div class="card notice" style="padding:0">' + yes.map((r) => '<div class="ans" style="flex-wrap:wrap"><div class="grow" style="min-width:140px"><bdi class="nm">' + esc(r.name) + '</bdi><div class="small mute">' + esc(B.money(dueOf(r, ev), ev.currency)) + '</div></div><div class="paid"><label class="chk"><input type="checkbox" data-paid="' + r.id + '"' + (r.paid ? ' checked' : '') + '><span>' + esc(t('Paid')) + '<span class="vh"> · ' + esc(r.name) + '</span></span></label>' +
      '<label class="vh" for="pm-' + r.id + '">' + esc(t('How') + ' · ' + r.name) + '</label><select class="in" style="width:auto" id="pm-' + r.id + '" data-method="' + r.id + '"><option value="">' + esc(t('How')) + '…</option>' + L.METHODS.map((m) => '<option value="' + m + '"' + (r.method === m ? ' selected' : '') + '>' + esc(t(m)) + '</option>').join('') + '</select></div></div>').join('') + '</div>';
  }

  /* ---------- the form: create and edit ---------- */
  const parseItems = (txt, old) => {
    const out = [], left = (old || []).slice();
    String(txt || '').split(/\n/).map((s) => s.trim()).filter(Boolean).slice(0, 40).forEach((line) => {
      const m = /^(.*?)\s*[×xX]\s*(\d{1,2})$/.exec(line); const label = (m ? m[1] : line).slice(0, 60).trim(), qty = m ? Math.max(1, Math.min(20, +m[2])) : 1; if (!label) return;
      const i = left.findIndex((o) => norm(o.label) === norm(label)); const prev = i >= 0 ? left.splice(i, 1)[0] : null;
      out.push(prev ? { id: prev.id, label, qty } : { label, qty });
    });
    return out;
  };
  const itemsText = (items) => items.map((i) => i.label + (i.qty > 1 ? ' ×' + i.qty : '')).join('\n');
  function editForm(type) {
    const ed = cur && cur.d && view === 'ev' && !type, ev = ed ? cur.d.ev : null, ty = L.TYPES[type || (ev && ev.type)] || L.TYPES.other;
    const tz = ev ? ev.tz : B.tz(), p = ev ? B.zparts(ev.start, tz) : null, pe = ev && ev.end ? B.zparts(ev.end, tz) : null;
    const tomorrow = B.addDays(B.zparts(Date.now(), tz).iso, 1), pad = (n) => String(n).padStart(2, '0');
    const share = ev ? ev.share : ty.share ? 'fixed' : 'none', cur0 = ev ? ev.currency : 'QAR';
    const s = sheet('<h2>' + esc(ed ? t('Edit the gathering') : ty.i + ' ' + t(ty.n)) + '</h2><form id="ef" novalidate>' +
      '<label class="lbl" for="f-title">' + esc(t('Name of the gathering')) + '</label><input class="in" id="f-title" name="title" maxlength="80" required dir="auto" placeholder="' + esc(t('e.g. Friday lunch at Mum\'s')) + '" value="' + esc(ev ? ev.title : type && type !== 'other' ? t(ty.n) : '') + '">' +
      '<div class="two" style="margin-top:12px"><div><label class="lbl" for="f-date">' + esc(t('Date')) + '</label><input class="in" type="date" id="f-date" name="date" required value="' + (p ? p.iso : tomorrow) + '"></div>' +
      '<div><label class="lbl" for="f-time">' + esc(t('Start time')) + '</label><input class="in" type="time" id="f-time" name="time" value="' + (p ? pad(p.hh) + ':' + pad(p.mm) : '13:00') + '"></div></div>' +
      '<div class="two" style="margin-top:4px"><div><label class="lbl" for="f-end" style="margin-top:8px">' + esc(t('End time (optional)')) + '</label><input class="in" type="time" id="f-end" name="end" value="' + (pe ? pad(pe.hh) + ':' + pad(pe.mm) : '') + '"></div><div style="display:flex;align-items:flex-end"><label class="chk"><input type="checkbox" name="allDay"' + (ev && ev.allDay ? ' checked' : '') + '><span>' + esc(t('All day')) + '</span></label></div></div>' +
      '<label class="lbl" for="f-place" style="margin-top:12px">' + esc(t('Place (optional)')) + '</label><input class="in" id="f-place" name="place" maxlength="120" dir="auto" placeholder="' + esc(t('e.g. Our house, Al Waab')) + '" value="' + esc(ev ? ev.place : '') + '">' +
      '<label class="lbl" for="f-map" style="margin-top:12px">' + esc(t('Map link (optional)')) + '</label><input class="in" id="f-map" name="mapUrl" type="url" inputmode="url" maxlength="300" dir="ltr" aria-describedby="f-map-h" value="' + esc(ev ? ev.mapUrl : '') + '"><p class="small mute" id="f-map-h" style="margin:4px 0 0">' + esc(t('Paste a Google Maps, Apple Maps, Waze or OpenStreetMap link.')) + '</p>' +
      '<label class="lbl" for="f-host" style="margin-top:12px">' + esc(t('Your name, as guests know you')) + '</label><input class="in" id="f-host" name="host" maxlength="40" dir="auto" autocomplete="given-name" value="' + esc(ev ? ev.host : B.get('lammah.host', '') || '') + '">' +
      '<label class="lbl" for="f-note" style="margin-top:12px">' + esc(t('A note for guests (optional)')) + '</label><textarea class="in" id="f-note" name="note" maxlength="400" rows="2" dir="auto">' + esc(ev ? ev.note : '') + '</textarea>' +
      '<label class="lbl" for="f-items" style="margin-top:12px">' + esc(t('Items to bring')) + '</label><textarea class="in" id="f-items" name="items" rows="4" dir="auto" aria-describedby="f-items-h">' + esc(ed ? itemsText(cur.d.items) : ty.items.map((x) => t(x)).join('\n')) + '</textarea><p class="small mute" id="f-items-h" style="margin:4px 0 0">' + esc(t('One per line. Add ×2 for two people to bring it.')) + '</p>' +
      '<fieldset style="margin-top:14px"><legend>' + esc(t('Share the cost')) + '</legend><div class="choice" style="grid-template-columns:repeat(2,minmax(0,1fr))"><label><input type="radio" name="share" value="none"' + (share !== 'fixed' ? ' checked' : '') + '>' + esc(t('No money involved')) + '</label><label><input type="radio" name="share" value="fixed"' + (share === 'fixed' ? ' checked' : '') + '>' + esc(t('A fixed share')) + '</label></div>' +
      '<div id="sharebox"' + (share === 'fixed' ? '' : ' hidden') + '><div class="two" style="margin-top:10px"><div><label class="lbl" for="f-amt">' + esc(t('Amount')) + '</label><input class="in" id="f-amt" name="amount" inputmode="decimal" maxlength="10" dir="ltr" value="' + (ev && ev.shareCents ? B.plain(ev.shareCents) : '') + '"></div><div><label class="lbl" for="f-cur">' + esc(t('Currency')) + '</label><select class="in" id="f-cur" name="currency">' + L.CUR.map((c) => '<option' + (c === cur0 ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></div></div>' +
      '<div class="choice" style="grid-template-columns:repeat(2,minmax(0,1fr));margin-top:10px"><label><input type="radio" name="shareBy" value="adult"' + (!ev || ev.shareBy !== 'rsvp' ? ' checked' : '') + '>' + esc(t('Per adult coming')) + '</label><label><input type="radio" name="shareBy" value="rsvp"' + (ev && ev.shareBy === 'rsvp' ? ' checked' : '') + '>' + esc(t('Per answer')) + '</label></div></div></fieldset>' +
      '<label class="chk"><input type="checkbox" name="showGuests"' + (ev && ev.showGuests ? ' checked' : '') + '><span>' + esc(t('Show guests who else is coming')) + '</span></label><p class="small mute" style="margin:0 0 4px">' + esc(t('Off by default: guests see only the totals.')) + '</p>' +
      '<div class="btns"><button type="button" class="btn" data-x="cancel">' + esc(t('Cancel')) + '</button><button class="btn p" type="submit">' + esc(ed ? t('Save changes') : t('Create and get the link')) + '</button></div></form>', { wide: true, sticky: true });
    const f = $('#ef', s);
    $('[data-x=cancel]', s).onclick = () => B.close();
    f.addEventListener('change', (e) => { if (e.target.name === 'share') $('#sharebox', s).hidden = e.target.value !== 'fixed'; if (e.target.name === 'allDay') { f.time.disabled = f.end.disabled = e.target.checked; } });
    f.time.disabled = f.end.disabled = f.allDay.checked;
    f.onsubmit = (e) => {
      e.preventDefault();
      const title = f.title.value.trim(); if (!title) { B.toast(t('Please give the gathering a name.'), true); f.title.focus(); return; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date.value)) { B.toast(t('Please choose a date.'), true); f.date.focus(); return; }
      const allDay = f.allDay.checked, time = allDay || !f.time.value ? '00:00' : f.time.value;
      const start = B.zepoch(f.date.value, allDay ? '00:00' : time, tz);
      let end = 0; if (!allDay && f.end.value) { end = B.zepoch(f.date.value, f.end.value, tz); if (end <= start) end += 864e5; }
      const mapUrl = f.mapUrl.value.trim();
      const body = { ev: { title, type: ed ? ev.type : type || 'other', start, end, allDay, tz, place: f.place.value, mapUrl, host: f.host.value, note: f.note.value, share: f.share.value, shareCents: f.share.value === 'fixed' ? Math.max(0, B.cents(f.amount.value)) : 0, shareBy: f.shareBy.value, currency: f.currency.value, showGuests: f.showGuests.checked, lang: B.lang }, items: parseItems(f.items.value, ed ? cur.d.items : []) };
      B.set('lammah.host', f.host.value.trim().slice(0, 40));
      act(async () => {
        let d;
        if (ed) { d = await L.api('PUT', 'e/' + cur.id, body, hdr()); cur.d = d; remember(cur.id, cur.key, d.ev); }
        else { d = await L.api('POST', 'e', Object.assign(body, { inv: [] })); remember(d.id, d.key, d.ev); cur = { id: d.id, key: d.key, d }; tab = 'share'; view = 'ev'; }
        B.close(); render(); $('#main').focus();
        if (mapUrl && !d.ev.mapUrl) B.toast(t('That map link is not from a map app we know, so it was left out.'), true); else B.toast(ed ? t('Saved') : t('Gathering created. Now send the link.'));
      });
    };
  }
  function textSheet(title, help, value, onSave) {
    const s = sheet('<h2>' + esc(title) + '</h2><form id="tf" novalidate><label class="vh" for="tf-t">' + esc(title) + '</label><textarea class="in" id="tf-t" rows="8" dir="auto" aria-describedby="tf-h">' + esc(value) + '</textarea><p class="small mute" id="tf-h" style="margin:6px 0 0">' + esc(help) + '</p><div class="btns"><button type="button" class="btn" data-x="cancel">' + esc(t('Cancel')) + '</button><button class="btn p" type="submit">' + esc(t('Save changes')) + '</button></div></form>', { wide: true, sticky: true });
    $('[data-x=cancel]', s).onclick = () => B.close();
    $('#tf', s).onsubmit = (e) => { e.preventDefault(); const v = $('#tf-t', s).value; act(async () => { await onSave(v); B.close(); render(); B.toast(t('Saved')); }); };
  }

  /* ---------- opening a gathering ---------- */
  async function open(id, key) {
    cur = { id, key, d: null };
    await act(async () => { const d = await L.api('GET', 'e/' + id, undefined, { 'x-host-key': key }); if (!d.host) { const err = new Error('forbidden'); err.status = 403; throw err; } cur.d = d; remember(id, key, d.ev); view = 'ev'; render(); $('#main').focus(); });
  }
  async function refresh() { if (!cur || !cur.d || busy) return; try { cur.d = await L.api('GET', 'e/' + cur.id, undefined, hdr()); const a = document.activeElement, aid = a && a.id; render(); if (aid && $('#' + aid)) $('#' + aid).focus(); } catch (e) { if (e.status === 404 || e.status === 410) { forget(cur.id); cur = null; B.toast(L.err(e), true); go('home'); } } }
  function csv() {
    const d = cur.d, ev = d.ev, items = (r) => d.items.filter((i) => i.by.some((b) => b.id === r.id)).map((i) => i.label).join('; ');
    const rows = [[t('Name'), t('Status'), t('Adults'), t('Children'), t('Note'), t('Items'), t('Share due'), t('Paid'), t('How')]].concat(d.rsvps.map((r) => [r.name, statusText(r.status), r.adults, r.children, r.msg, items(r), ev.share === 'fixed' ? B.plain(dueOf(r, ev)) + ' ' + ev.currency : '', r.paid ? t('Yes') : '', r.method ? t(r.method) : '']));
    L.giveFile('﻿' + rows.map((r) => r.map(B.csvCell).join(',')).join('\r\n') + '\r\n', L.slug(ev.title) + '-guests.csv', 'text/csv');
  }

  /* ---------- events ---------- */
  document.addEventListener('click', async (e) => {
    const g = e.target.closest('[data-go]'); if (g) { B.close(); if (g.dataset.go !== 'ev') cur = null; go(g.dataset.go); return; }
    const n = e.target.closest('[data-new]'); if (n) return editForm(n.dataset.new);
    const o = e.target.closest('[data-open]'); if (o) { tab = 'guests'; return open(o.dataset.open, keyOf(o.dataset.open)); }
    const tb = e.target.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; render(); $('#tab-' + tab).focus(); return; }
    const fg = e.target.closest('[data-forget]'); if (fg) { forget(fg.dataset.forget); render(); return; }
    const ur = e.target.closest('[data-unrsvp]'); if (ur) { const r = cur.d.rsvps.find((x) => x.id === ur.dataset.unrsvp); if (r && (await B.confirm(t('Remove this answer?'), t("Remove {0}'s answer. Items they took are freed.", r.name), t('Remove'), true))) act(async () => { cur.d = await L.api('DELETE', 'e/' + cur.id + '/rsvp/' + r.id, undefined, hdr()); render(); B.toast(t('Answer removed')); }); return; }
    const fr = e.target.closest('[data-free]'); if (fr) return act(async () => { cur.d = await L.api('POST', 'e/' + cur.id + '/claim', { item: fr.dataset.free, rsvp: fr.dataset.r, take: false }, hdr()); render(); });
    const rm = e.target.closest('[data-remind]'); if (rm) { const ev = cur.d.ev; window.open(B.wa('', t('Hi! Just a reminder about {0}. Can you tell me if you are coming?', ev.title) + '\n' + L.guestUrl(cur.id)), '_blank', 'noopener'); return; }
    const a = e.target.closest('[data-act]'); if (!a) return;
    const x = a.dataset.act;
    if (x === 'edit') editForm();
    else if (x === 'copy') B.copy(L.guestUrl(cur.id));
    else if (x === 'hostlink') B.copy(L.hostUrl(cur.id, cur.key));
    else if (x === 'wa') window.open(B.wa('', L.invite(cur.d.ev, cur.id)), '_blank', 'noopener');
    else if (x === 'ics') L.giveFile(L.ics(cur.d.ev, cur.id), L.slug(cur.d.ev.title) + '.ics', 'text/calendar');
    else if (x === 'csv') csv();
    else if (x === 'items') textSheet(t('Edit the list'), t('One per line. Add ×2 for two people to bring it.'), itemsText(cur.d.items), async (v) => { cur.d = await L.api('PUT', 'e/' + cur.id, { items: parseItems(v, cur.d.items) }, hdr()); });
    else if (x === 'inv') textSheet(t('Invite list'), t('Names only, one per line. Only you see this list, to know who has not answered.'), (cur.d.inv || []).join('\n'), async (v) => { cur.d = await L.api('PUT', 'e/' + cur.id, { inv: v.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 120) }, hdr()); });
    else if (x === 'del') { if (await B.confirm(t('Delete this gathering now?'), t('Every answer, the list and the paid ticks are deleted for everyone. The link stops working.'), t('Delete'), true)) act(async () => { await L.api('DELETE', 'e/' + cur.id, undefined, hdr()); forget(cur.id); cur = null; B.toast(t('Deleted')); go('home'); }); }
  });
  document.addEventListener('keydown', (e) => { // arrow keys move between tabs
    const tb = e.target.closest && e.target.closest('[data-tab]'); if (!tb || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    const ks = TABS.map((k) => k[0]); let i = ks.indexOf(tab); const rtl = document.documentElement.dir === 'rtl';
    if (e.key === 'Home') i = 0; else if (e.key === 'End') i = ks.length - 1; else i = (i + ((e.key === 'ArrowRight') !== rtl ? 1 : -1) + ks.length) % ks.length;
    e.preventDefault(); tab = ks[i]; render(); $('#tab-' + tab).focus();
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.id === 'lang') B.setLang(el.value);
    else if (el.dataset.assign) { const rid = el.value; if (rid) act(async () => { cur.d = await L.api('POST', 'e/' + cur.id + '/claim', { item: el.dataset.assign, rsvp: rid }, hdr()); render(); B.toast(t('Saved')); }); }
    else if (el.dataset.paid || el.dataset.method) {
      const rid = el.dataset.paid || el.dataset.method, r = cur.d.rsvps.find((x) => x.id === rid); if (!r) return;
      const paid = el.dataset.paid ? el.checked : r.paid, method = el.dataset.method ? el.value : r.method, fid = el.id || '';
      act(async () => { cur.d = await L.api('PUT', 'e/' + cur.id + '/rsvp/' + rid, { paid, method }, hdr()); render(); const back1 = fid ? $('#' + fid) : $('[data-paid="' + rid + '"]'); if (back1) back1.focus(); });
    }
  });
  B.onLang = () => { render(); const l = $('#lang'); if (l) l.focus(); };
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && view === 'ev' && !$('#sheet')) refresh(); });

  // a host link (#h=<id>.<key>) opened on this phone: keep the key here, then take it out of the address bar
  const m = /^#h=([A-Za-z0-9_-]{16})\.([A-Za-z0-9_-]{16,64})$/.exec(location.hash);
  history.replaceState(null, '', location.pathname + location.search);
  render();
  if (m) open(m[1], m[2]).then(() => { if (!cur || !cur.d) B.toast(t('That host link does not work. It may be wrong, or the gathering was deleted.'), true); else B.toast(t('Opened from the host link')); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
