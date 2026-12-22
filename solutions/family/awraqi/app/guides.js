/* Awraqi guides: the procedures, step by step, each step with its official source and the day it was checked. Steps a
   consulate published for its own post are labelled with that post; steps we could not confirm everywhere carry
   "check with your consulate". The apostille wizard answers "apostille or legalisation?" from the issuing ministry and
   the country. Mail and WhatsApp are drafts the person sends from their own app. */
(function () {
  'use strict';
  const Aw = window.Aw, t = Aw.t, esc = Aw.esc, ic = Aw.ic, $ = Aw.$, $$ = Aw.$$, L = Aw.L, S = window.AwStore;
  const ticks = (id) => (S.prefs().ticks || {})[id] || [];
  const setTicks = (id, arr) => { const all = S.prefs().ticks || {}; all[id] = arr; S.setPref('ticks', all); };
  const postName = (missions, id) => { const m = missions.list.find((x) => x.id === id); return m ? L(m.city) : id; };

  Aw.views.guides = async (main) => {
    const { rules } = await Aw.data();
    main.innerHTML = '<span class="kicker">' + esc(t('Guides')) + '</span><h1>' + esc(t('Algerian procedures from abroad')) + '</h1><p class="mute">' + esc(t('Each step links to the official page it comes from. Last checked: {0}.', Aw.fdate(rules.checked))) + '</p>' +
      '<div class="glist">' + rules.procs.map((p) => { const n = ticks(p.id).length, tot = p.docs.length; return '<a class="gitem" href="#/guide/' + esc(p.id) + '"><span class="gico ' + esc(p.hue) + '">' + ic(p.icon) + '</span><span class="grow"><b>' + esc(L(p.title)) + '</b><small>' + esc(L(p.lead)) + '</small>' + (n ? '<span class="chip ok" style="margin-top:6px">' + esc(t('{0} of {1} ready', n, tot)) + '</span>' : '') + '</span></a>'; }).join('') +
      '<a class="gitem" href="#/apostille"><span class="gico violet">' + ic('seal') + '</span><span><b>' + esc(t('Apostille or legalisation?')) + '</b><small>' + esc(t('Two questions, one answer, with the sources.')) + '</small></span></a>' +
      '<a class="gitem" href="#/proc"><span class="gico amber">' + ic('pen') + '</span><span><b>' + esc(t('Prepare a procuration')) + '</b><small>' + esc(t('A one-page PDF that follows the consulate’s published rules.')) + '</small></span></a></div>' +
      '<div class="sec"><h2>' + esc(t('What changed')) + '</h2><a class="btn ghost sm" href="#/news">' + esc(t('All')) + '</a></div><section class="card"><ul class="list news">' + rules.news.slice(0, 3).map(newsLi(rules)).join('') + '</ul></section>';
  };
  const newsLi = (rules) => (n) => '<li><time datetime="' + esc(n.date) + '">' + esc(Aw.fdate(n.date)) + '</time><div class="grow">' + esc(L(n.t)) + Aw.srcChips(rules, n.src) + '</div></li>';
  Aw.views.news = async (main) => { const { rules } = await Aw.data(); main.innerHTML = '<a class="back" href="#/guides">' + ic('back') + esc(t('Guides')) + '</a><h1>' + esc(t('What changed')) + '</h1><section class="card"><ul class="list news">' + rules.news.map(newsLi(rules)).join('') + '</ul></section>'; };

  Aw.views.guide = async (main, [id]) => {
    const { rules, missions } = await Aw.data();
    const p = rules.procs.find((x) => x.id === id); if (!p) { location.hash = '#/guides'; return; }
    const mine = S.prefs().mission; const tk = ticks(p.id);
    const stepLi = (s) => { const vfy = s.tag === 'verify'; const at = (s.at || []).map((a) => '<span class="chip info">' + ic('pin') + esc(t('As published by {0}', postName(missions, a))) + '</span>').join('');
      const other = mine && s.at && s.at.length && !s.at.includes(mine);
      return '<li class="' + (vfy ? 'vfy' : '') + '"><div>' + esc(L(s.t)) + '</div><div class="row" style="margin-top:6px;gap:6px">' + at + (vfy ? '<span class="chip warn">' + ic('alert') + esc(t('Check with your consulate')) + '</span>' : '') + (other ? '<span class="chip">' + esc(t('Your consulate may differ')) + '</span>' : '') + '</div>' + Aw.srcChips(rules, s.src) + '</li>'; };
    main.innerHTML = '<a class="back" href="#/guides">' + ic('back') + esc(t('Guides')) + '</a>' +
      '<div class="row nw" style="align-items:flex-start;gap:14px;margin:6px 0 10px"><span class="gico ' + esc(p.hue) + '" style="width:56px;height:56px">' + ic(p.icon, 'lg') + '</span><div><h1 style="margin-bottom:4px">' + esc(L(p.title)) + '</h1><p class="mute" style="margin:0">' + esc(L(p.lead)) + '</p></div></div>' +
      '<div class="note" style="margin-bottom:16px">' + ic('info') + '<div>' + esc(t('Consulates do not all publish the same list. Awraqi shows what each official page says and names the post; call or check your consulate’s site before you go.')) + (mine ? ' <b>' + esc(t('Your consulate: {0}.', postName(missions, mine))) + '</b>' : ' <a class="tap" href="#/map">' + esc(t('Choose your consulate')) + '</a>') + '</div></div>' +
      '<div class="grid2" style="align-items:start"><section class="card"><h2>' + esc(t('Steps')) + '</h2><ol class="steps">' + p.steps.map(stepLi).join('') + '</ol></section>' +
      '<div class="stack">' + (p.docs.length ? '<section class="card"><h2>' + esc(t('Documents to bring')) + '</h2><div class="prog" aria-live="polite"><div class="bar"><i id="pbar" style="width:' + Math.round((tk.length / p.docs.length) * 100) + '%"></i></div><span class="small mute" id="pcount">' + esc(t('{0} of {1} ready', tk.length, p.docs.length)) + '</span></div>' +
        '<ul class="checks">' + p.docs.map((d, i) => '<li><label><input type="checkbox" data-i="' + i + '"' + (tk.includes(i) ? ' checked' : '') + '><span>' + esc(L(d.t)) + (d.at ? ' <span class="chip info">' + esc(postName(missions, d.at[0])) + '</span>' : '') + '</span></label></li>').join('') + '</ul></section>' : '') +
      (p.id === 'apostille' ? '<a class="btn p block" href="#/apostille">' + ic('seal') + esc(t('Answer two questions')) + '</a>' : '') + (p.id === 'procuration' ? '<a class="btn p block" href="#/proc">' + ic('pen') + esc(t('Prepare my procuration')) + '</a>' : '') +
      '<section class="card"><h2>' + esc(t('Send or share')) + '</h2><p class="mute small">' + esc(t('Drafts open in your own app; you check them and send them yourself.')) + '</p><div class="acts">' +
        '<button class="btn" type="button" data-m="gmail">' + ic('mail') + esc(t('Gmail')) + '</button><button class="btn" type="button" data-m="outlook">' + ic('mail') + esc(t('Outlook')) + '</button><button class="btn" type="button" data-m="mailto">' + ic('mail') + esc(t('Mail app')) + '</button><button class="btn" type="button" data-m="wa">' + ic('chat') + esc(t('WhatsApp')) + '</button></div>' +
        '<div class="btns" style="margin-top:10px"><button class="btn sm" type="button" id="askc">' + ic('mail') + esc(t('Write to my consulate')) + '</button></div></section>' +
      '<section class="card" style="background:linear-gradient(140deg,var(--acc),var(--acc-deep));color:var(--on-acc);border:0"><div class="row nw" style="align-items:flex-start"><span class="gico" style="background:rgba(255,255,255,.16);color:#fff">' + ic('shield') + '</span><div><h2 style="color:#fff">' + esc(t('Have your file checked')) + '</h2><p style="opacity:.92">' + esc(t('A person from Auress Labs reviews your documents list before your appointment, on WhatsApp. Price on request.')) + '</p><a class="btn" style="background:#fff;color:var(--acc-deep);border-color:#fff" href="/api/biz/awraqi/check?p=' + esc(p.id) + '&amp;l=' + esc(Aw.lang) + '" target="_blank" rel="noopener noreferrer">' + ic('chat') + esc(t('Request a dossier check')) + '</a></div></div></section>' +
      '</div></div><p class="mute small" style="margin-top:14px">' + esc(t('Sources checked on {0}. Rules change: the official page always wins.', Aw.fdate(rules.checked))) + '</p>';
    $$('.checks input').forEach((c) => { c.onchange = () => { const arr = $$('.checks input').filter((x) => x.checked).map((x) => +x.dataset.i); setTicks(p.id, arr); $('#pbar').style.width = Math.round((arr.length / p.docs.length) * 100) + '%'; $('#pcount').textContent = t('{0} of {1} ready', arr.length, p.docs.length); }; });
    const body = () => { const tk2 = ticks(p.id); const lines = [L(p.title), '', t('Documents to bring') + ':'].concat(p.docs.map((d, i) => (tk2.includes(i) ? '[x] ' : '[ ] ') + L(d.t))).concat(['', t('Steps') + ':']).concat(p.steps.map((s, i) => (i + 1) + '. ' + L(s.t) + (s.tag === 'verify' ? ' (' + t('check with your consulate') + ')' : '')));
      const srcs = [...new Set(p.steps.concat(p.docs).flatMap((x) => x.src || []))].map((sid) => Aw.src(rules, sid)).filter(Boolean).map((s) => '- ' + s.url);
      return lines.concat(['', t('Official sources (checked on {0}):', rules.checked)]).concat(srcs).concat(['', t('Prepared with Awraqi')]).join('\n'); };
    const subj = () => t('Checklist: {0}', L(p.title));
    $$('[data-m]').forEach((b) => { b.onclick = () => { const m = b.dataset.m, bd = body();
      if (m === 'gmail') Aw.open(AwLinks.gmail('', subj(), bd)); else if (m === 'outlook') Aw.open(AwLinks.outlookMail('', subj(), bd)); else if (m === 'mailto') location.href = AwLinks.mailto('', subj(), bd); else Aw.open(AwLinks.whatsapp(subj() + '\n\n' + bd)); }; });
    $('#askc').onclick = () => consulateMail(p, missions);
  };

  // a polite AR or FR message to the consulate, asking it to confirm the list (consulates write in Arabic and French)
  function consulateMail(p, missions) {
    const mine = S.prefs().mission; const m = missions.list.find((x) => x.id === mine);
    const sh = Aw.sheet(t('Write to my consulate'), '<p class="mute">' + esc(m ? t('To: {0}', L(m.city)) : t('Choose your consulate first on the Consulates page, or type its address in your mail app.')) + '</p>' +
      '<div class="f" id="cl-l">' + esc(t('Language of the message')) + '</div><div class="seg" role="group" aria-labelledby="cl-l" style="margin-bottom:12px"><button type="button" data-cl="ar" aria-pressed="true" lang="ar">العربية</button><button type="button" data-cl="fr" aria-pressed="false" lang="fr">Français</button></div>' +
      '<div class="acts"><button class="btn" type="button" data-cm="gmail">' + ic('mail') + 'Gmail</button><button class="btn" type="button" data-cm="outlook">' + ic('mail') + 'Outlook</button><button class="btn" type="button" data-cm="mailto">' + ic('mail') + esc(t('Mail app')) + '</button></div>' +
      (m && !m.email ? '<p class="hint">' + esc(t('This post publishes no email address we could confirm: use its website or phone.')) + '</p>' : ''));
    let cl = 'ar'; $$('[data-cl]', sh.el).forEach((b) => { b.onclick = () => { cl = b.dataset.cl; $$('[data-cl]', sh.el).forEach((x) => x.setAttribute('aria-pressed', x === b)); }; });
    $$('[data-cm]', sh.el).forEach((b) => { b.onclick = () => { const title = p.title[cl];
      const su = cl === 'ar' ? 'استفسار حول: ' + title : 'Demande d’information : ' + title;
      const bd = cl === 'ar' ? 'السلام عليكم،\n\nأنا مواطن(ة) جزائري(ة) مسجل(ة) لدى مصالحكم، وأود التأكد من قائمة الوثائق المطلوبة لـ: ' + title + '.\nهل يمكنكم من فضلكم تأكيد القائمة والرسوم وطريقة أخذ الموعد؟\n\nتقبلوا فائق الاحترام.\n[الاسم واللقب]\n[رقم الهاتف]'
        : 'Madame, Monsieur,\n\nRessortissant(e) algérien(ne) immatriculé(e) auprès de vos services, je souhaite confirmer la liste des pièces à fournir pour : ' + title + '.\nPourriez-vous me confirmer la liste, les frais et la façon de prendre rendez-vous ?\n\nVeuillez agréer mes salutations distinguées.\n[Nom et prénom]\n[Téléphone]';
      const to = (m && m.email) || ''; const k = b.dataset.cm; if (k === 'gmail') Aw.open(AwLinks.gmail(to, su, bd)); else if (k === 'outlook') Aw.open(AwLinks.outlookMail(to, su, bd)); else location.href = AwLinks.mailto(to, su, bd); }; });
  }

  /* ---------- apostille or legalisation ---------- */
  Aw.views.apostille = async (main, parts, q) => {
    const { rules } = await Aw.data(); const A = rules.apostille;
    let dir = q.get('dir') === 'in' ? 'in' : 'out', issuer = q.get('i') || '', cc = q.get('c') || '';
    const draw = () => {
      const iss = A.issuers.find((x) => x.id === issuer), c = A.countries.find((x) => x.id === cc);
      const ready = c && (dir === 'in' || iss);
      main.innerHTML = '<a class="back" href="#/guides">' + ic('back') + esc(t('Guides')) + '</a><span class="kicker">' + esc(t('In force in Algeria since 9 July 2026')) + '</span><h1>' + esc(t('Apostille or legalisation?')) + '</h1>' +
        '<div class="seg" role="group" aria-label="' + esc(t('Direction')) + '" style="margin:6px 0 16px"><button type="button" data-dir="out" aria-pressed="' + (dir === 'out') + '">' + esc(t('An Algerian paper, to use abroad')) + '</button><button type="button" data-dir="in" aria-pressed="' + (dir === 'in') + '">' + esc(t('A foreign paper, to use in Algeria')) + '</button></div>' +
        '<div class="grid2" style="align-items:start"><div class="stack">' +
        (dir === 'out' ? '<section class="card"><h2>' + esc(t('1. Who issued the paper?')) + '</h2><div class="opts">' + A.issuers.map((x) => '<button class="opt" type="button" data-i="' + esc(x.id) + '" aria-pressed="' + (x.id === issuer) + '">' + ic(x.apostille ? 'seal' : 'stamp') + '<span>' + esc(L(x.name)) + '</span></button>').join('') + '</div></section>' : '') +
        '<section class="card"><h2>' + esc(dir === 'out' ? t('2. Where will it be used?') : t('Which country issued it?')) + '</h2><div class="ccs">' + A.countries.map((x) => '<button class="opt" type="button" data-c="' + esc(x.id) + '" aria-pressed="' + (x.id === cc) + '"><span>' + esc(L(x.name)) + '</span></button>').join('') + '<button class="opt" type="button" data-c="XX" aria-pressed="' + (cc === 'XX') + '"><span>' + esc(t('Another country')) + '</span></button></div></section></div>' +
        '<div id="vd" aria-live="polite">' + (cc === 'XX' ? other() : ready ? verdict(dir, iss, c) : '<div class="card empty">' + Aw.ill('proc').replace('<svg', '<svg class="ill sm"') + '<p>' + esc(t('Answer on the left: the result appears here.')) + '</p></div>') + '</div></div>';
      $$('[data-dir]').forEach((b) => { b.onclick = () => { dir = b.dataset.dir; draw(); }; });
      $$('[data-i]').forEach((b) => { b.onclick = () => { issuer = b.dataset.i; draw(); focusV(); }; });
      $$('[data-c]').forEach((b) => { b.onclick = () => { cc = b.dataset.c; draw(); focusV(); }; });
    };
    const focusV = () => { const v = $('#vd h3'); if (v && matchMedia('(max-width:759px)').matches) v.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
    const src = (ids) => Aw.srcChips(rules, ids);
    const box = (cls, icn, h, body, ids, vfy) => '<div class="verdict ' + cls + '"><h3>' + ic(icn) + esc(h) + '</h3>' + body + (vfy ? '<p><span class="chip warn">' + ic('alert') + esc(t('Check with your consulate')) + '</span></p>' : '') + src(ids) + '</div>';
    const other = () => box('free', 'globe', t('Check the country on the Hague list'), '<p>' + esc(t('If the country is a party to the Apostille Convention and did not object to Algeria joining, an apostille is enough for papers from the five ministries. Otherwise, legalisation.')) + '</p>', ['hcch_status', 'hcch_obj', 'mfa_leg']);
    function verdict(dir, iss, c) {
      const cn = L(c.name);
      if (dir === 'out') {
        if (c.status === 'exempt') return box('free', 'check', t('Nothing to do for {0}', cn), '<p>' + esc(t('Algerian public papers for use in France need no legalisation (article 36 of the Algerian-French judicial protocol of 1962), as the Ministry of Foreign Affairs states.')) + '</p>', ['mfa_leg']);
        if (c.status === 'party' && iss.apostille) return box('apo', 'seal', t('Apostille'), '<p>' + esc(t('{0} applies the Apostille Convention with Algeria, and your paper comes from one of the five ministries that issue it. Ask for the apostille on apostille.gov.dz or at the ministry. No embassy stamp after that.', cn)) + '</p><a class="btn p" href="https://apostille.gov.dz" target="_blank" rel="noopener noreferrer">' + ic('link') + 'apostille.gov.dz</a>', ['mfa_leg', 'apostille_portal', 'hcch_status']);
        const why = c.status === 'objected' ? t('{0} objected to Algeria joining the Convention, so it does not apply between the two countries.', cn) : c.status === 'none' ? t('{0} is not a party to the Apostille Convention.', cn) : t('Papers from this ministry are not covered by the apostille in Algeria yet.');
        return box('leg', 'stamp', t('Legalisation'), '<p>' + esc(why) + '</p><ol class="steps" style="margin-top:6px"><li>' + esc(t('Stamp of the ministry that issued the paper.')) + '</li><li>' + esc(t('Legalisation by the Ministry of Foreign Affairs: in person, or through the T@SDIK service at post offices in daïra seats (20 DA stamp per paper).')) + '</li>' + (c.status !== 'party' ? '<li>' + esc(t('Then, often, the stamp of the {0} embassy or ministry: ask whoever will receive it.', cn)) + '</li>' : '') + '</ol>', c.status === 'objected' ? ['mfa_leg', 'hcch_obj'] : ['mfa_leg', 'hcch_status'], c.status !== 'party');
      }
      if (c.status === 'party') return box('apo', 'seal', t('Apostille from {0}', cn), '<p>' + esc(t('Since 9 July 2026, a paper from {0} with its apostille is accepted in Algeria without consular legalisation.', cn)) + '</p>', ['hcch_status', 'jo_apostille']);
      if (c.status === 'exempt') return box('free', 'check', t('Probably nothing to do'), '<p>' + esc(t('The 1962 protocol exempts public papers between Algeria and France from legalisation. The Ministry of Foreign Affairs states it for Algerian papers going to France; for French papers coming to Algeria, confirm with the office that will receive it.')) + '</p>', ['mfa_leg'], true);
      return box('leg', 'stamp', t('Legalisation in {0}, then by Algeria', cn), '<p>' + esc(c.status === 'objected' ? t('{0} objected to Algeria joining the Convention, so it does not apply between the two countries.', cn) : t('{0} is not a party to the Apostille Convention.', cn)) + '</p><ol class="steps" style="margin-top:6px"><li>' + esc(t('Legalisation by the foreign ministry of {0}.', cn)) + '</li><li>' + esc(t('Then by the Algerian embassy or consulate there.')) + '</li></ol>', ['hcch_status', 'mfa_leg'], true);
    }
    draw();
  };
})();
