/* Nawbah team page: the read-only roster a manager shares as one link or QR code. No account, nothing to install.
   The roster id is in the #fragment, so it never reaches a server log or a Referer. The only thing this page keeps is
   which name you picked, in this browser. Asking to swap opens WhatsApp with the text ready: you choose the chat. */
(function () {
  'use strict';
  const t = B.t, esc = B.esc, $ = B.$;
  const id = (location.hash.slice(1).match(/^[A-Za-z0-9_-]{16}$/) || [''])[0];
  const meKey = 'nawbah.me.' + id, langKey = 'auress.biz.lang';
  let R = null, wi = 0, me = id ? B.get(meKey, '') : '', err = '';
  const chose = (() => { try { return !!localStorage.getItem(langKey) || /[?&]lang=/.test(location.search); } catch (e) { return false; } })();

  function cellHtml(c) {
    if (c === 'off') return '<span class="tm" style="color:var(--mute)">' + esc(t('Day off')) + '</span>';
    if (!Array.isArray(c)) return '<span class="tm" style="color:var(--mute)" aria-label="' + esc(t('No shift')) + '">—</span>';
    return '<span><span class="tm">' + esc(NB.cellText(c)) + '</span>' + (NB.cellLabel(c) ? '<span class="lb">' + esc(NB.cellLabel(c)) + '</span>' : '') + '</span>';
  }
  function render() {
    B.applyLang(); $('#bname').textContent = t('Nawbah'); $('#bsub').textContent = t('Staff rota for small teams'); $('#skip').textContent = t('Skip to content');
    $('#langbox').innerHTML = NB.langSelect();
    const m = $('#main');
    if (!R) { document.title = t('Nawbah'); m.innerHTML = '<div class="wrapw">' + (err ? '<div class="empty"><div class="e" aria-hidden="true">🗓️</div><h1 style="font-size:20px">' + esc(err) + '</h1><p class="small mute">' + esc(t('Ask your manager for the current link.')) + '</p>' + (err === NB.err({ message: 'offline' }) ? '<button type="button" class="btn p" data-act="retry">' + esc(t('Try again')) + '</button>' : '') + '</div>' : '<p class="empty">' + esc(t('Loading…')) + '</p>') + '</div>'; return; }
    document.title = R.name + ' · ' + t('Nawbah');
    const wk = R.weeks[wi], g = NB.grid(wk), days = NB.days(wk.start), td = NB.today(R.tz);
    const si = wk.staff.findIndex((p) => p.n === me);
    let h = '<div class="wrapw"><h1><bdi>' + esc(R.name) + '</bdi></h1><p class="lead">' + esc(t('The team roster. Choose your name to see your own shifts.')) + '</p>';
    if (R.weeks.length > 1) h += '<div class="tabs" role="group" aria-label="' + esc(t('Week')) + '">' + R.weeks.map((w, i) => '<button type="button" data-w="' + i + '" aria-pressed="' + (i === wi) + '">' + esc(NB.range(w.start)) + '</button>').join('') + '</div>';
    else h += '<p class="small" style="margin:10px 0 0"><b>' + esc(NB.weekOf(wk.start)) + '</b> · ' + esc(NB.range(wk.start)) + '</p>';
    h += '<label class="lbl" for="who" style="margin-top:14px">' + esc(t('Show')) + '</label><select class="in" id="who"><option value="">' + esc(t('Everyone')) + '</option>' + wk.staff.map((p) => '<option value="' + esc(p.n) + '"' + (p.n === me ? ' selected' : '') + '>' + esc(p.n) + '</option>').join('') + '</select>';
    if (wk.ramadan) h += '<p class="status" style="margin-top:12px">🌙 ' + esc(t('Ramadan hours this week')) + '</p>';
    if (wk.note) h += '<div class="card notice"><b>📝 ' + esc(t('Note from your manager')) + '</b><p dir="auto" style="margin:4px 0 0">' + esc(wk.note) + '</p></div>';
    if (si >= 0) {
      const p = wk.staff[si], row = g[si];
      h += '<div class="card notice mine"><div class="row between wrap"><span><span class="small mute">' + esc(t('Your hours this week')) + '</span><br><span class="bigtot">' + esc(NB.hrs(NB.total(row))) + '</span></span><span class="dot" style="background:' + esc(p.c) + ';width:22px;height:22px" aria-hidden="true"></span></div>' +
        '<div class="btns"><button type="button" class="btn p" data-act="ics">' + B.icon('cal') + esc(t('Add to my calendar')) + '</button><button type="button" class="btn wa" data-act="swap">' + B.icon('wa') + esc(t('Ask to swap a shift')) + '</button></div></div>';
      h += '<div class="card dcard mine" style="margin-top:12px">' + days.map((d) => '<div class="srow' + (d.dow === 5 ? ' fri' : '') + '"><span class="n">' + esc(NB.dayFull(d.iso)) + (d.iso === td ? ' · ' + esc(t('Today')) : '') + '</span>' + cellHtml(row[d.i]) + '</div>').join('') + '</div>';
    } else {
      h += '<div class="days-list">' + days.map((d) => { const on = wk.staff.map((p, k) => [p, g[k][d.i], k]).filter((x) => x[1]);
        return '<section class="card dcard' + (d.dow === 5 ? ' fri' : '') + '" aria-labelledby="d' + d.i + '"><h3 id="d' + d.i + '"><span>' + esc(NB.dayFull(d.iso)) + '</span>' + (d.iso === td ? '<span>' + esc(t('Today')) + '</span>' : '') + '</h3>' +
          (on.length ? on.sort((a, b) => (a[1] === 'off') - (b[1] === 'off')).map(([p, c]) => '<div class="srow"><span class="n"><span class="dot" style="background:' + esc(p.c) + '" aria-hidden="true"></span><bdi>' + esc(p.n) + '</bdi></span>' + cellHtml(c) + '</div>').join('') : '<div class="srow"><span class="n mute">' + esc(t('No shifts')) + '</span></div>') + '</section>'; }).join('') + '</div>';
    }
    h += '<div class="card notice"><p class="small" style="margin:0">🗓️ ' + esc(t('This week is deleted automatically on {0}.', NB.deleteOn(wk.expiresAt))) + '</p><p class="small mute" style="margin:6px 0 0">' + esc(t('Your manager made this roster with Nawbah and shares it with the team. Only display names and shift times are kept. Your choice of name stays in this browser.')) + '</p>' + NB.privacyMore() + '</div>';
    h += '<p class="foot"><a href="/solutions/productivity/nawbah/?lang=' + B.lang + '">' + esc(t('Make a roster for your own team')) + '</a> · ' + esc(t('A product of Auress Labs')) + '</p></div>';
    m.innerHTML = h;
  }
  function swapSheet() {
    const wk = R.weeks[wi], si = wk.staff.findIndex((p) => p.n === me), g = NB.grid(wk)[si], days = NB.days(wk.start);
    const opts = days.filter((d) => Array.isArray(g[d.i]));
    const s = B.sheet('<h2 id="swT" tabindex="-1">' + esc(t('Ask to swap a shift')) + '</h2>' + (opts.length ? '<p class="small mute">' + esc(t('Pick the shift. WhatsApp opens with your message ready: choose your manager’s chat and tap send.')) + '</p><div class="btns" style="flex-direction:column;align-items:stretch">' +
      opts.map((d) => '<button type="button" class="btn" data-sw="' + d.i + '">' + esc(NB.dayFull(d.iso)) + ' · <span dir="ltr">' + esc(NB.cellText(g[d.i])) + '</span></button>').join('') + '</div>' : '<p>' + esc(t('You have no shifts this week.')) + '</p>') +
      '<div class="btns"><button type="button" class="btn" data-x="close">' + esc(t('Close')) + '</button></div>');
    const bg = s.parentNode; s.setAttribute('aria-labelledby', 'swT'); setTimeout(() => $('#swT').focus(), 30);
    bg.addEventListener('click', (e) => { const b = e.target.closest('[data-sw]'); if (b) { window.open(B.wa('', NB.swapText(R.name, wk, si, +b.dataset.sw)), '_blank', 'noopener'); B.close(); } else if (e.target.closest('[data-x=close]')) B.close(); });
  }
  async function load() {
    if (!id) { err = t('This link is not complete.'); render(); return; }
    try {
      R = await NB.api('GET', 'r/' + id); if (!R.weeks || !R.weeks.length) throw Object.assign(new Error('gone'), { status: 410 });
      if (!chose && ['en', 'ar', 'fr'].includes(R.lang)) B.lang = R.lang; // the team's language, until this person picks one
      const td = NB.today(R.tz); wi = Math.max(0, R.weeks.findIndex((w) => B.addDays(w.start, 6) >= td)); if (R.weeks.findIndex((w) => B.addDays(w.start, 6) >= td) < 0) wi = R.weeks.length - 1;
      err = '';
    } catch (e) { R = null; err = NB.err(e); }
    render();
  }
  document.addEventListener('click', (e) => {
    const w = e.target.closest('[data-w]'); if (w) { wi = +w.dataset.w; render(); $('[data-w="' + wi + '"]').focus(); return; }
    const a = e.target.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'retry') load();
    else if (a.dataset.act === 'swap') swapSheet();
    else if (a.dataset.act === 'ics') { const wk = R.weeks[wi], si = wk.staff.findIndex((p) => p.n === me); NB.giveFile(NB.ics(R.name, R.tz, wk, si, id, location.href), NB.slug(R.name) + '-' + wk.start + '.ics', 'text/calendar'); }
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'lang') B.setLang(e.target.value);
    else if (e.target.id === 'who') { me = e.target.value; if (me) B.set(meKey, me); else B.del(meKey); render(); $('#who').focus(); }
  });
  B.onLang = () => { render(); const l = $('#lang'); if (l) l.focus(); };
  addEventListener('hashchange', () => location.reload());
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && R) load(); });
  render(); load();
})();
