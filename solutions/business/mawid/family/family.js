/* Mawid Care family page: /solutions/business/mawid/family/#<slug>.<token>
   The token stays in the address fragment, so it is never sent when the page loads; it goes only in the body of our own API calls.
   Nothing is stored on this device. */
(function () {
  'use strict';
  const iso = (x) => '\u2068' + String(x == null ? '' : x) + '\u2069'; // first-strong isolate: a name keeps its order inside a sentence in the other direction
  const { $, $$, esc, t } = B;
  const pg = $('#pg');
  const m = /^#([a-z0-9-]{3,40})\.([A-Za-z0-9_-]{30,64})$/.exec(location.hash);
  let d = null; let busy = false; let state = '';
  // the link carries the family's language (?lang=). Changing it here is not saved: nothing about this visit is kept on the phone.
  const langSel = () => B.langSelect().replace(/ onchange="[^"]*"/, ' data-lang');
  document.addEventListener('change', (e) => { if (e.target.matches('[data-lang]')) B.setLang(e.target.value, true); });

  B.words(`
Sessions for {0}|جلسات {0}|Séances de {0}
Next session|الجلسة القادمة|Prochaine séance
Coming up|القادمة|À venir
With {0}|مع {0}|Avec {0}
Room: {0}|الغرفة: {0}|Salle : {0}
Will you come?|هل ستحضرون؟|Viendrez-vous ?
Yes, we will come|نعم، سنحضر|Oui, nous viendrons
We cannot come|لا نستطيع الحضور|Nous ne pouvons pas venir
You confirmed. Thank you!|أكّدتم الحضور. شكراً لكم!|Vous avez confirmé. Merci !
Cancelled by you|ألغيتموها|Annulée par vous
Cancelled by the centre|ألغاها المركز|Annulée par le centre
Cancel this session?|إلغاء هذه الجلسة؟|Annuler cette séance ?
The centre will see it at once, and the time can be given to another child.|سيرى المركز ذلك فوراً، ويمكن إعطاء الوقت لطفل آخر.|Le centre le verra tout de suite, et le créneau pourra être donné à un autre enfant.
Yes, cancel it|نعم، ألغِها|Oui, annuler
Thank you, the centre can see your answer.|شكراً، يمكن للمركز رؤية ردّكم.|Merci, le centre voit votre réponse.
No sessions booked at the moment.|لا جلسات محجوزة حالياً.|Aucune séance réservée pour le moment.
Home practice|تمارين البيت|Exercices à la maison
From the session on {0}|من جلسة {0}|Séance du {0}
Notes from the therapist appear here after a session.|تظهر هنا ملاحظات المعالج بعد كل جلسة.|Les notes du thérapeute apparaissent ici après une séance.
Message the centre|راسل المركز|Écrire au centre
Map|الخريطة|Plan
Your privacy|خصوصيتكم|Votre vie privée
This page is private to your family. Please do not forward the link.|هذه الصفحة خاصة بعائلتكم. يرجى عدم مشاركة الرابط.|Cette page est réservée à votre famille. Merci de ne pas transférer le lien.
{0} is asked to keep only your child's first name or initials, your name and WhatsApp number, session times, attendance and home-practice notes, to arrange sessions. Your family's details are deleted 180 days after the last session. To correct anything, message the centre. Nothing is kept on this phone.|يُطلب من {0} الاحتفاظ فقط بالاسم الأول لطفلكم أو أحرفه الأولى، واسمكم ورقم واتسابكم، ومواعيد الجلسات والحضور وملاحظات تمارين البيت، لتنظيم الجلسات. تُحذف بيانات عائلتكم بعد 180 يوماً من آخر جلسة. لتصحيح أي معلومة، راسلوا المركز. لا يُحفظ شيء على هذا الهاتف.|{0} s'engage à ne garder que le prénom ou les initiales de votre enfant, votre nom et numéro WhatsApp, les horaires, la présence et les notes d'exercices, pour organiser les séances. Les données de votre famille sont supprimées 180 jours après la dernière séance. Pour corriger une information, écrivez au centre. Rien n'est gardé sur ce téléphone.
Ask to delete our data|اطلب حذف بياناتنا|Demander la suppression de nos données
Hello {0}, please delete our family's data from Mawid Care.|مرحباً {0}، يرجى حذف بيانات عائلتنا من موعد للرعاية.|Bonjour {0}, merci de supprimer les données de notre famille de Mawid Care.
This link is not complete.|هذا الرابط غير مكتمل.|Ce lien est incomplet.
Open the link the centre sent you on WhatsApp.|افتح الرابط الذي أرسله لكم المركز على واتساب.|Ouvrez le lien que le centre vous a envoyé sur WhatsApp.
This link no longer works.|هذا الرابط لم يعد يعمل.|Ce lien ne fonctionne plus.
Ask the centre to send you a new one.|اطلبوا من المركز إرسال رابط جديد.|Demandez au centre de vous en envoyer un nouveau.
This page is paused.|هذه الصفحة متوقفة مؤقتاً.|Cette page est en pause.
Please contact the centre directly.|يرجى التواصل مع المركز مباشرة.|Merci de contacter le centre directement.
That session can no longer be changed.|لم يعد بالإمكان تغيير هذه الجلسة.|Cette séance ne peut plus être modifiée.
Mawid Care by Auress Labs|موعد للرعاية من Auress Labs|Mawid Care par Auress Labs
`);

  const fail = (h3, p) => { pg.innerHTML = '<div class="empty" style="padding-top:70px"><div class="e">🔒</div><h1 style="font-size:22px">' + esc(t(h3)) + '</h1><p>' + esc(t(p)) + '</p></div>' + langRow(); };
  const langRow = () => '<div class="center" style="margin-top:24px">' + langSel() + '</div>';
  async function load(body) {
    if (!m) return fail('This link is not complete.', 'Open the link the centre sent you on WhatsApp.');
    busy = true;
    try { d = await B.api('POST', 'p/' + m[1] + '/fam', Object.assign({ t: m[2] }, body || {})); }
    catch (e) {
      busy = false;
      if (e.status === 404) return fail('This link no longer works.', 'Ask the centre to send you a new one.');
      if (e.status === 409 && e.code === 'paused') return fail('This page is paused.', 'Please contact the centre directly.');
      if (e.status === 409 && body) { B.toast(t('That session can no longer be changed.'), true); return load(); }
      pg.innerHTML = '<div class="empty" style="padding-top:70px"><div class="e">📶</div><h1 style="font-size:22px">' + esc(B.errText(e)) + '</h1><button class="btn p" id="retry">' + esc(t('Try again')) + '</button></div>'; $('#retry').onclick = () => load(); return;
    }
    busy = false;
    document.documentElement.style.setProperty('--acc', d.biz.color || '#0F766E');
    render();
  }
  B.onLang = () => { if (d) render(); else load(); };
  const fmt = (r) => B.fmtDate(r.at, { weekday: 'long', day: 'numeric', month: 'long' }, d.biz.tz) + ' · ' + B.fmtTime(r.at, d.biz.tz);
  function sessionCard(r, first) {
    const meta = '<div class="mute" dir="auto">' + esc(t(r.svcName)) + '</div><div class="mute">' + esc(t('With {0}', iso(r.staffName))) + (r.roomName ? ' · ' + esc(t('Room: {0}', iso(r.roomName))) : '') + '</div>';
    let a;
    if (r.status === 'cancelled') a = '<div class="state" style="color:var(--bad-t)">✕ ' + esc(t(r.cby === 'family' ? 'Cancelled by you' : 'Cancelled by the centre')) + '</div>';
    else if (r.pc === 'yes') a = '<div class="state" style="color:var(--ok-t)">✓ ' + esc(t('You confirmed. Thank you!')) + '</div><div class="ans"><button class="btn" data-no="' + r.id + '">' + esc(t('We cannot come')) + '</button></div>';
    else a = (first ? '<p class="b" style="margin:14px 0 0">' + esc(t('Will you come?')) + '</p>' : '') + '<div class="ans"><button class="btn p" data-yes="' + r.id + '">' + B.icon('check') + esc(t('Yes, we will come')) + '</button><button class="btn" data-no="' + r.id + '">' + esc(t('We cannot come')) + '</button></div>';
    return '<section class="card ses' + (first ? ' next' : '') + '" aria-labelledby="s' + r.id + '">' + (first ? '<div class="k">' + esc(t('Next session')) + '</div>' : '') + '<h3 class="when2" id="s' + r.id + '"' + (first ? '' : ' style="font-size:18px"') + '>' + esc(fmt(r)) + '</h3>' + meta + a + '</section>';
  }
  function render() {
    const b = d.biz; const up = d.upcoming; const first = up[0];
    document.title = t('Sessions for {0}', iso(d.child)) + ' · ' + b.name;
    let h = '<header class="hd"><div class="lg">' + (b.logo ? '<img src="' + B.imgUrl(b.slug, b.logo) + '" alt="">' : '🧩') + '</div><div class="grow"><b>' + esc(b.name) + '</b><small>' + esc(t('Mawid Care by Auress Labs')) + '</small></div>' + langSel() + '</header>' +
      '<h1>' + esc(t('Sessions for {0}', iso(d.child))) + '</h1>' + (state ? '<div class="banner" role="status" style="margin-top:12px"><span>✓</span><div class="small">' + esc(t(state)) + '</div></div>' : '');
    h += '<div style="margin-top:16px">' + (first ? sessionCard(first, true) : '<div class="card empty"><div class="e">🗓️</div><h3>' + esc(t('No sessions booked at the moment.')) + '</h3></div>') + '</div>';
    if (up.length > 1) h += '<h2 style="margin:26px 0 10px">' + esc(t('Coming up')) + '</h2>' + up.slice(1).map((r) => sessionCard(r, false)).join('');
    h += '<h2 style="margin:28px 0 10px">' + esc(t('Home practice')) + '</h2>' + (d.notes.length ? d.notes.map((n) => '<article class="card ses"><div class="small mute b">' + esc(t('From the session on {0}', B.fmtDate(n.at, { weekday: 'long', day: 'numeric', month: 'long' }, b.tz))) + ' · <bdi>' + esc(n.staffName) + '</bdi></div><p class="note" dir="auto">' + esc(n.text) + '</p></article>').join('') : '<div class="card"><p class="mute" style="margin:0">' + esc(t('Notes from the therapist appear here after a session.')) + '</p></div>');
    h += '<div class="btns" style="margin-top:22px;flex-wrap:wrap"><a class="btn wa" href="' + B.wa(b.phone, t('Hello {0}', b.name)) + '" target="_blank" rel="noopener">' + B.icon('wa') + esc(t('Message the centre')) + '</a>' + (b.maps ? '<a class="btn" href="' + esc(b.maps) + '" target="_blank" rel="noopener">' + B.icon('pin') + esc(t('Map')) + '</a>' : '') + '</div>' + (b.address ? '<p class="small mute" style="margin-top:8px">📍 ' + esc(b.address) + '</p>' : '');
    h += '<section class="card" style="margin-top:26px;box-shadow:none" aria-labelledby="privH"><h2 id="privH" style="font-size:17px">🔒 ' + esc(t('Your privacy')) + '</h2><p class="priv">' + esc(t('This page is private to your family. Please do not forward the link.')) + ' ' + esc(t('{0} is asked to keep only your child\'s first name or initials, your name and WhatsApp number, session times, attendance and home-practice notes, to arrange sessions. Your family\'s details are deleted 180 days after the last session. To correct anything, message the centre. Nothing is kept on this phone.', b.name)) + '</p><a class="btn ghost sm" style="white-space:normal;text-align:center;line-height:1.3;padding-block:8px;max-width:100%" href="' + B.wa(b.phone, t('Hello {0}, please delete our family\'s data from Mawid Care.', b.name)) + '" target="_blank" rel="noopener">' + esc(t('Ask to delete our data')) + '</a></section>';
    pg.innerHTML = h;
    $$('[data-yes]').forEach((x) => { x.onclick = () => answer(x.dataset.yes, 'yes'); });
    $$('[data-no]').forEach((x) => { x.onclick = async () => { if (await B.confirm(t('Cancel this session?'), t('The centre will see it at once, and the time can be given to another child.'), t('Yes, cancel it'), true)) answer(x.dataset.no, 'no'); else x.focus(); }; });
  }
  async function answer(id, a) {
    if (busy) return; state = 'Thank you, the centre can see your answer.';
    await load({ id, a });
    const h = $('#s' + id); if (h) { h.setAttribute('tabindex', '-1'); h.focus(); }
  }
  load();
})();
