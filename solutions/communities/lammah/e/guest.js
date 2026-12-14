/* Lammah guest page: /solutions/communities/lammah/e/#<id>. The id is in the address fragment, so it never reaches a server
   log or a Referer. A guest answers with a first name and a headcount; their own guest key (to change or remove the answer)
   is kept in this browser only. */
(function () {
  'use strict';
  const t = B.t, esc = B.esc, $ = B.$;
  const GK = 'lammah.g.v1';
  const id = (location.hash.match(/^#([A-Za-z0-9_-]{16})$/) || [])[1] || '';
  let D = null, busy = false, editing = false, form = { status: 'yes', adults: 1, children: 0 };
  const keys = () => { const k = B.get(GK, {}); return k && typeof k === 'object' ? k : {}; };
  const myKey = () => { const k = keys()[id]; return typeof k === 'string' && /^[A-Za-z0-9_-]{16,64}$/.test(k) ? k : ''; };
  const setKey = (v) => { const k = keys(); if (v) k[id] = v; else delete k[id]; B.set(GK, k); };
  const hdr = () => (myKey() ? { 'x-guest-key': myKey() } : {});

  async function load() {
    if (!id) return show('<div class="empty"><div class="e" aria-hidden="true">🔗</div><h1 class="h3">' + esc(t('This link is not complete. Ask the host to send it again.')) + '</h1></div>');
    try { D = await L.api('GET', 'e/' + id, undefined, hdr()); if (!D.me && myKey()) setKey(''); if (D.me) form = { status: D.me.status, adults: D.me.adults, children: D.me.children, name: D.me.name, msg: D.me.msg }; render(); }
    catch (e) {
      if (e.status === 404 || e.status === 410) { setKey(''); return show('<div class="empty"><div class="e" aria-hidden="true">🍃</div><h1 class="h3">' + esc(L.err(e)) + '</h1><p><a class="btn" href="/solutions/communities/lammah/">' + esc(t('Make your own gathering')) + '</a></p></div>'); }
      show('<div class="empty"><div class="e" aria-hidden="true">📶</div><h1 class="h3">' + esc(L.err(e)) + '</h1><p><button type="button" class="btn" data-act="retry">' + esc(t('Try again')) + '</button></p></div>');
    }
  }
  function chrome() {
    B.applyLang(); $('#skip').textContent = t('Skip to content'); $('#bname').textContent = t('Lammah'); $('#bsub').textContent = t('Gatherings made easy');
    $('#langbox').innerHTML = L.langSelect();
  }
  function show(html) { chrome(); document.title = t('Lammah'); $('#main').innerHTML = '<div class="wrapw">' + html + foot() + '</div>'; }
  const foot = () => '<p class="foot"><a href="/solutions/communities/lammah/?lang=' + B.lang + '">' + esc(t('About Lammah')) + '</a> · ' + esc(t('A product of Auress Labs')) + '</p>';
  const statusText = (s) => t({ yes: 'Coming', maybe: 'Maybe', no: 'Not coming' }[s] || 'Coming');
  const chipCls = (s) => (s === 'yes' ? 'ok' : s === 'maybe' ? 'warn' : '');

  function render() {
    const ev = D.ev, ty = L.TYPES[ev.type] || L.TYPES.other, me = D.me;
    document.title = ev.title + ' · ' + t('Lammah');
    let h = '<div class="card"><div class="ehead"><span class="e" aria-hidden="true">' + ty.i + '</span><div class="grow"><h1 dir="auto">' + esc(ev.title) + '</h1>' + (ev.host ? '<p class="lead">' + esc(t('Hosted by {0}', ev.host)) + '</p>' : '') + '</div></div>' +
      '<ul class="facts"><li>' + B.icon('cal') + '<span><b>' + esc(L.when(ev, true)) + '</b> <span class="chip">' + esc(L.rel(ev)) + '</span></span></li>' +
      (ev.place ? '<li>' + B.icon('pin') + '<span dir="auto">' + esc(ev.place) + '</span></li>' : '') +
      (ev.mapUrl ? '<li>' + B.icon('link') + '<a href="' + esc(ev.mapUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(t('Open the map')) + '</a></li>' : '') + '</ul>' +
      (ev.note ? '<p dir="auto" style="white-space:pre-line;margin:12px 0 0">' + esc(ev.note) + '</p>' : '') +
      '<div class="counts" aria-label="' + esc(t('Answers')) + '"><div><b>' + (D.counts.adults + D.counts.children) + '</b><span>' + esc(t('Coming')) + '</span></div><div><b>' + D.counts.maybe + '</b><span>' + esc(t('Maybe')) + '</span></div><div><b>' + D.counts.no + '</b><span>' + esc(t('Not coming')) + '</span></div></div>' +
      '<div class="btns"><button type="button" class="btn" data-act="ics">' + B.icon('cal') + esc(t('Add to my calendar')) + '</button></div></div>';
    // the answer
    if (me && !editing) {
      h += '<div class="card notice" id="mine"><div class="row between wrap"><h2>' + esc(t('Your answer')) + '</h2><span class="chip ' + chipCls(me.status) + '">' + esc(statusText(me.status)) + '</span></div>' +
        '<p style="margin:8px 0 0"><bdi><b>' + esc(me.name) + '</b></bdi>' + (me.status !== 'no' ? ' · ' + esc(t('{0} adults · {1} children', me.adults, me.children)) : '') + '</p>' + (me.msg ? '<p class="small mute" dir="auto" style="margin:4px 0 0">' + esc(me.msg) + '</p>' : '') +
        '<div class="btns"><button type="button" class="btn" data-act="edit">' + B.icon('edit') + esc(t('Change my answer')) + '</button><button type="button" class="btn" data-act="unrsvp">' + B.icon('trash') + esc(t('Remove my answer')) + '</button></div></div>';
    } else h += answerForm(me);
    // bring-list
    if (D.items.length) {
      h += '<div class="sec"><h2>' + esc(t('Bring-list')) + '</h2></div><div class="card" style="padding:0">' + D.items.map((it) => {
        const mine = me && it.by.some((b) => b.id === me.id), full = it.by.length >= it.qty;
        const names = it.by.filter((b) => b.name).map((b) => '<bdi>' + esc(b.id === (me && me.id) ? t('You bring this') : b.name) + '</bdi>');
        const who = it.by.length ? (names.length ? names.join(', ') : '') + (it.by.length > names.length ? (names.length ? ', ' : '') + esc(t('Someone')) : '') : esc(t('Free'));
        const btn = !me || me.status === 'no' ? '' : mine ? '<button type="button" class="btn sm" data-give="' + it.id + '">' + esc(t('Give it back')) + '</button>' : full ? '<span class="chip">' + esc(t('Taken')) + '</span>' : '<button type="button" class="btn sm p" data-take="' + it.id + '">' + esc(t("I'll bring it")) + '</button>';
        return '<div class="item"><div class="grow"><div dir="auto"><b>' + esc(it.label) + '</b>' + (it.qty > 1 ? ' <span class="small mute">×' + it.qty + '</span>' : '') + '</div><div class="who">' + who + (it.qty > 1 ? ' · ' + esc(t('{0} of {1} taken', it.by.length, it.qty)) : '') + '</div></div>' + btn + '</div>';
      }).join('') + '</div>' + (!me ? '<p class="small mute" style="margin:8px 4px 0">' + esc(t('Answer first, then take something from the list.')) + '</p>' : '');
    }
    // money (a suggestion only)
    if (ev.share === 'fixed' && ev.shareCents > 0) h += '<div class="rule"><b>' + B.icon('money') + ' ' + esc(t(ev.shareBy === 'rsvp' ? 'The host suggests {0} per answer.' : 'The host suggests {0} per adult.', B.money(ev.shareCents, ev.currency))) + '</b><p class="small">' + esc(t('Settle it with the host directly.')) + ' ' + esc(t('Lammah never moves money.')) + '</p></div>';
    // who is coming
    if (ev.showGuests && D.rsvps.length) h += '<div class="sec"><h2>' + esc(t('Who is coming')) + '</h2></div><div class="card" style="padding:0">' + D.rsvps.map((r) => '<div class="ans"><div class="grow"><bdi class="nm">' + esc(r.name) + '</bdi>' + (r.status !== 'no' ? '<div class="small mute">' + esc(t('{0} adults · {1} children', r.adults, r.children)) + '</div>' : '') + '</div><span class="chip ' + chipCls(r.status) + '">' + esc(statusText(r.status)) + '</span></div>').join('') + '</div>';
    else if (!ev.showGuests) h += '<p class="small mute" style="margin:14px 4px 0">' + esc(t('Only the host sees who is coming. You see the totals.')) + '</p>';
    h += '<div class="btns"><button type="button" class="btn" data-act="share">' + B.icon('wa') + esc(t('Share with WhatsApp')) + '</button></div>';
    h += '<div class="card notice"><h2 class="h3">🔒 ' + esc(t('Your privacy')) + '</h2><p class="small" style="margin:6px 0 0">' + esc(t('Lammah keeps only the first name and headcount you give, for this gathering only. Only the host sees your note. No phone number, no email, no account.')) + '</p><p class="small" style="margin:6px 0 0">' + esc(t('We use it only so the host can plan this gathering. By sending your answer, you agree to this.')) + '</p><p class="small mute" style="margin:6px 0 0">' + esc(t('Everything is deleted on {0}, 60 days after the gathering. You can remove your answer at any time.', L.deleteOn(D.expiresAt, ev.tz))) + '</p>' + L.privacyMore() + '</div>';
    h += '<p class="foot"><a href="/solutions/communities/lammah/app/">' + esc(t('Make your own gathering')) + '</a></p>';
    show(h);
  }
  function answerForm(me) {
    const f = form, rad = (v, l) => '<label><input type="radio" name="status" value="' + v + '"' + (f.status === v ? ' checked' : '') + '>' + esc(t(l)) + '</label>';
    const step = (k, l, min) => '<div class="step" data-step="' + k + '"><span id="l-' + k + '">' + esc(t(l)) + '</span><span class="ctl"><button type="button" data-d="-1" aria-label="− ' + esc(t(l)) + '"' + (f[k] <= min ? ' disabled' : '') + '>−</button><output aria-live="polite" aria-labelledby="l-' + k + '">' + f[k] + '</output><button type="button" data-d="1" aria-label="+ ' + esc(t(l)) + '"' + (f[k] >= 20 ? ' disabled' : '') + '>+</button></span></div>';
    return '<form class="card notice" id="rf" novalidate><h2>' + esc(me ? t('Change my answer') : t('Are you coming?')) + '</h2>' +
      '<fieldset style="margin-top:10px"><legend class="vh">' + esc(t('Are you coming?')) + '</legend><div class="choice">' + rad('yes', 'Yes') + rad('maybe', 'Maybe') + rad('no', 'No') + '</div></fieldset>' +
      '<label class="lbl" for="rn">' + esc(t('Your first name')) + '</label><input class="in" id="rn" name="name" maxlength="30" autocomplete="given-name" required value="' + esc(f.name || '') + '" dir="auto"><p class="small mute" style="margin:4px 0 10px">' + esc(t('A first name or a nickname is enough.')) + '</p>' +
      (f.status === 'no' ? '' : step('adults', 'Adults', 0) + step('children', 'Children', 0)) +
      '<label class="lbl" for="rm" style="margin-top:8px">' + esc(t('A note for the host (optional)')) + '</label><textarea class="in" id="rm" name="msg" maxlength="140" rows="2" dir="auto" aria-describedby="rm-h">' + esc(f.msg || '') + '</textarea><p class="small mute" id="rm-h" style="margin:4px 0 0">' + esc(t("Please don't include health or other sensitive details.")) + '</p>' +
      '<div class="btns">' + (me ? '<button type="button" class="btn" data-act="cancel">' + esc(t('Cancel')) + '</button>' : '') + '<button class="btn p" type="submit">' + B.icon('send') + esc(me ? t('Save my answer') : t('Send my answer')) + '</button></div></form>';
  }
  const keepForm = () => { const f = $('#rf'); if (!f) return; form.name = f.name.value; form.msg = f.msg.value; };
  async function act(fn) { if (busy) return; busy = true; try { await fn(); } catch (e) { B.toast(L.err(e), true); if (e.status === 404 || e.status === 410) load(); } finally { busy = false; } }

  document.addEventListener('click', (e) => {
    const s = e.target.closest('[data-step] button'); if (s) { keepForm(); const k = s.closest('[data-step]').dataset.step; form[k] = Math.max(0, Math.min(20, form[k] + +s.dataset.d)); render(); const b = $('[data-step=' + k + '] button[data-d="' + s.dataset.d + '"]'); if (b && !b.disabled) b.focus(); else { const o = $('[data-step=' + k + '] output'); if (o) o.previousElementSibling.focus(); } return; }
    const tk = e.target.closest('[data-take],[data-give]'); if (tk) return act(async () => { const take = !!tk.dataset.take; D = await L.api('POST', 'e/' + id + '/claim', { item: tk.dataset.take || tk.dataset.give, take }, hdr()); render(); B.toast(t('Saved')); });
    const a = e.target.closest('[data-act]'); if (!a) return;
    const x = a.dataset.act;
    if (x === 'retry') load();
    else if (x === 'ics') L.giveFile(L.ics(D.ev, id), L.slug(D.ev.title) + '.ics', 'text/calendar');
    else if (x === 'share') window.open(B.wa('', L.invite(D.ev, id)), '_blank', 'noopener');
    else if (x === 'edit') { editing = true; render(); const n = $('#rn'); if (n) n.focus(); }
    else if (x === 'cancel') { editing = false; render(); }
    else if (x === 'unrsvp') act(async () => { if (!(await B.confirm(t('Remove your answer?'), t('The host will no longer see it, and items you took are freed.'), t('Remove'), true))) return; D = await L.api('DELETE', 'e/' + id + '/rsvp/' + D.me.id, undefined, hdr()); setKey(''); form = { status: 'yes', adults: 1, children: 0 }; render(); B.toast(t('Answer removed')); });
  });
  document.addEventListener('change', (e) => {
    if (e.target.name === 'status') { keepForm(); form.status = e.target.value; if (form.status !== 'no' && form.adults + form.children < 1) form.adults = 1; render(); const r = $('input[name=status][value=' + form.status + ']'); if (r) r.focus(); }
    else if (e.target.id === 'lang') B.setLang(e.target.value);
  });
  document.addEventListener('submit', (e) => {
    if (e.target.id !== 'rf') return; e.preventDefault(); keepForm();
    const name = String(form.name || '').trim(); if (!name) { B.toast(t('Please write a first name.'), true); $('#rn').focus(); return; }
    if (form.status !== 'no' && form.adults + form.children < 1) { B.toast(t('Count at least one person, or answer No.'), true); return; }
    const body = { name, status: form.status, adults: form.adults, children: form.children, msg: form.msg || '' };
    act(async () => {
      if (D.me) { D = await L.api('PUT', 'e/' + id + '/rsvp/' + D.me.id, body, hdr()); B.toast(t('Answer saved')); }
      else { D = await L.api('POST', 'e/' + id + '/rsvp', body); if (D.guestKey) setKey(D.guestKey); delete D.guestKey; B.toast(t('Thank you. The host can see your answer.')); }
      editing = false; render(); const m = $('#mine'); if (m) { m.setAttribute('tabindex', '-1'); m.focus(); }
    });
  });
  B.onLang = () => { if (D) render(); else load(); const l = $('#lang'); if (l) l.focus(); };
  addEventListener('hashchange', () => location.reload());
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && D && !editing && !$('#rf:focus-within')) load(); });
  chrome(); show('<p class="empty">' + esc(t('Loading…')) + '</p>'); load();
})();
