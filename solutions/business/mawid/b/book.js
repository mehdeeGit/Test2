/* Mawid public booking page: auresslabs.com/b/<slug> */
(function () {
  'use strict';
  const { $, $$, esc, t } = B;
  const slug = (location.pathname.split('/')[2] || '').toLowerCase();
  const pg = $('#pg');
  let p = null; let sel = { svc: null, staff: 'any', day: null, slot: null }; let sending = false; let done = null;
  const me = B.get('mawid.me', { name: '', phone: '' });

  B.words(`
Book online|احجز أونلاين|Réserver en ligne
Open now|مفتوح الآن|Ouvert
Closed now|مغلق الآن|Fermé
Choose a service|اختر الخدمة|Choisissez une prestation
Who would you like?|مع من تفضّل؟|Avec qui ?
Anyone|أي شخص|Peu importe
Pick a day|اختر اليوم|Choisissez un jour
Pick a time|اختر الوقت|Choisissez une heure
Morning|صباحاً|Matin
Afternoon|بعد الظهر|Après-midi
Evening|مساءً|Soir
No free times this day. Try another day.|لا توجد أوقات متاحة في هذا اليوم. جرّب يوماً آخر.|Aucun créneau libre ce jour-là. Essayez un autre jour.
Closed|مغلق|Fermé
Today|اليوم|Aujourd'hui
Your details|بياناتك|Vos coordonnées
Your name|اسمك|Votre nom
WhatsApp number|رقم واتساب|Numéro WhatsApp
Anything we should know? (optional)|هل هناك ما يجب أن نعرفه؟ (اختياري)|Quelque chose à savoir ? (facultatif)
Request booking|اطلب الحجز|Demander la réservation
Sending…|جارٍ الإرسال…|Envoi…
Request sent|تم إرسال الطلب|Demande envoyée
{0} will confirm on WhatsApp.|سيؤكد {0} الحجز على واتساب.|{0} confirmera sur WhatsApp.
Send it on WhatsApp too|أرسله على واتساب أيضاً|L'envoyer aussi sur WhatsApp
Gets you a faster answer.|للحصول على رد أسرع.|Pour une réponse plus rapide.
Add to my calendar|أضف إلى تقويمي|Ajouter à mon agenda
Book something else|احجز شيئاً آخر|Réserver autre chose
This booking page does not exist.|صفحة الحجز هذه غير موجودة.|Cette page de réservation n'existe pas.
Check the link, or create your own booking page with Mawid.|تحقق من الرابط، أو أنشئ صفحة حجز خاصة بك مع موعد.|Vérifiez le lien, ou créez votre propre page avec Mawid.
Create a booking page|أنشئ صفحة حجز|Créer une page de réservation
Chat on WhatsApp|تواصل عبر واتساب|Discuter sur WhatsApp
Map|الخريطة|Plan
Choose a service and a time|اختر الخدمة والوقت|Choisissez une prestation et une heure
Your details are shared only with {0}.|تُشارك بياناتك مع {0} فقط.|Vos coordonnées sont partagées uniquement avec {0}.
Online booking is paused for now|الحجز الإلكتروني متوقف حالياً|La réservation en ligne est en pause
Message us on WhatsApp and we will find you a time.|راسلنا على واتساب وسنجد لك وقتاً.|Écrivez-nous sur WhatsApp et nous trouverons un créneau.
Ref|المرجع|Réf.
`);

  const load = async () => {
    try { p = await B.api('GET', 'p/' + slug); }
    catch (e) { p = null; if (e.status === 404 || e.code === 'slug') return notFound(); pg.innerHTML = '<div class="empty" style="padding-top:80px"><div class="e">📶</div><h3>' + esc(B.errText(e)) + '</h3><button class="btn p" onclick="location.reload()">' + esc(t('Try again')) + '</button></div>'; return; }
    if (!B.get('auress.biz.lang', null) && !new URLSearchParams(location.search).get('lang') && p.lang !== B.lang) B.setLang(p.lang, true);
    document.documentElement.style.setProperty('--acc', p.color);
    $('meta[name=theme-color]').content = p.color;
    document.title = p.name + ' · ' + t('Book online');
    if (p.services.length === 1) sel.svc = p.services[0].id;
    render();
  };
  const notFound = () => { pg.innerHTML = '<div class="empty" style="padding-top:90px"><div class="e">🗓️</div><h3>' + esc(t('This booking page does not exist.')) + '</h3><p>' + esc(t('Check the link, or create your own booking page with Mawid.')) + '</p><a class="btn p" href="/solutions/business/mawid/">' + esc(t('Create a booking page')) + '</a></div>'; };
  B.onLang = () => { if (p) render(); else if (!pg.querySelector('.sk')) notFound(); };

  const svc = () => p.services.find((s) => s.id === sel.svc);
  const group = (ms) => { const h = B.zparts(ms, p.tz).hh; return h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening'; };

  function render() {
    if (p.demo && B.demo) B.demo(p); // demo business: banner, no WhatsApp
    if (done) return renderDone();
    const ty = M.typeOf(p.type); const open = M.openNow(p);
    const imgs = (id) => B.imgUrl(slug, id);
    let h = '<div class="cover">' + (p.cover ? '<img src="' + imgs(p.cover) + '" alt="">' : '') + '<div class="lg">' + B.langSelect() + '</div></div>' +
      '<div class="head"><div class="logo">' + (p.logo ? '<img src="' + imgs(p.logo) + '" alt="">' : ty[1]) + '</div><div class="grow" style="padding-bottom:4px"><span class="chip ' + (open ? 'ok' : '') + '">' + (open ? '● ' + esc(t('Open now')) : esc(t('Closed now'))) + '</span></div></div>' +
      '<h1 style="margin-top:12px">' + esc(p.name) + '</h1><div class="mute" style="margin-top:4px">' + esc(t(ty[2])) + (p.city ? ' · ' + esc(p.city) : '') + '</div>' + (p.tagline ? '<p style="margin:8px 0 0">' + esc(p.tagline) + '</p>' : '') +
      '<div class="row wrap" style="margin-top:14px;gap:8px"><a class="btn sm wa" href="' + B.wa(p.phone, t('Hello {0}', p.name)) + '" target="_blank" rel="noopener">' + B.icon('wa') + esc(t('Chat on WhatsApp')) + '</a>' + (p.maps ? '<a class="btn sm" href="' + esc(p.maps) + '" target="_blank" rel="noopener">' + B.icon('pin') + esc(t('Map')) + '</a>' : '') + (p.instagram ? '<a class="btn sm" href="https://instagram.com/' + esc(p.instagram) + '" target="_blank" rel="noopener">@' + esc(p.instagram) + '</a>' : '') + '</div>' + B.ctBadge(p) +
      (p.note ? '<div class="banner" style="margin-top:16px"><span>ℹ️</span><div class="small">' + esc(p.note) + '</div></div>' : '');
    if (p.full) {
      h += '<div class="card" style="margin-top:22px;text-align:center"><div style="font-size:40px">📅</div><h2>' + esc(t('Online booking is paused for now')) + '</h2><p class="mute">' + esc(t('Message us on WhatsApp and we will find you a time.')) + '</p><a class="btn wa block" href="' + B.wa(p.phone, t('Hello {0}', p.name)) + '" target="_blank" rel="noopener">' + B.icon('wa') + esc(t('Chat on WhatsApp')) + '</a></div>';
      pg.innerHTML = h + footer(); return;
    }
    // 1. service
    h += '<div class="stepT"><i>1</i><h2>' + esc(t('Choose a service')) + '</h2></div>' + p.services.map((s) => '<button class="svc' + (sel.svc === s.id ? ' on' : '') + '" data-svc="' + s.id + '"><div class="grow"><div class="b">' + esc(t(s.name)) + '</div>' + (s.desc ? '<div class="small mute">' + esc(s.desc) + '</div>' : '') + '<div class="small mute" style="margin-top:2px">' + B.icon('clock', 'tiny') + ' ' + esc(M.dur(s.min)) + '</div></div><div class="r b">' + esc(M.price(s, p.currency)) + '</div></button>').join('');
    let n = 2;
    if (svc()) {
      if (p.staff.length > 1) h += '<div class="stepT"><i>' + n++ + '</i><h2>' + esc(t('Who would you like?')) + '</h2></div><div class="pills">' + [['any', t('Anyone')]].concat(p.staff.map((s) => [s.id, s.name])).map(([id, nm]) => '<button class="pill' + (sel.staff === id ? ' on' : '') + '" data-staff="' + id + '">' + esc(nm) + '</button>').join('') + '</div>';
      const days = M.days(p); if (!sel.day) sel.day = days.find((d) => M.slots(p, p.busy, d, svc(), sel.staff).length) || days[0];
      h += '<div class="stepT"><i>' + n++ + '</i><h2>' + esc(t('Pick a day')) + '</h2></div><div class="days">' + days.map((d, i) => { const ms = B.zepoch(d, '12:00', p.tz); const has = M.slots(p, p.busy, d, svc(), sel.staff).length; return '<button class="day' + (sel.day === d ? ' on' : '') + '" data-day="' + d + '"' + (has ? '' : ' disabled') + '><small>' + esc(i === 0 ? t('Today') : B.fmtDate(ms, { weekday: 'short', day: undefined, month: undefined }, p.tz)) + '</small><b>' + B.zparts(ms, p.tz).d + '</b><small>' + (has ? esc(B.fmtDate(ms, { month: 'short', weekday: undefined, day: undefined }, p.tz)) : esc(t('Closed'))) + '</small></button>'; }).join('') + '</div>';
      const sl = M.slots(p, p.busy, sel.day, svc(), sel.staff);
      h += '<div class="stepT"><i>' + n++ + '</i><h2>' + esc(t('Pick a time')) + '</h2></div>';
      if (!sl.length) h += '<p class="mute">' + esc(t('No free times this day. Try another day.')) + '</p>';
      else ['Morning', 'Afternoon', 'Evening'].forEach((g) => { const xs = sl.filter((s) => group(s.at) === g); if (xs.length) h += '<div class="small mute b" style="margin:12px 0 8px">' + esc(t(g)) + '</div><div class="times">' + xs.map((s) => '<button class="tm' + (sel.slot && sel.slot.at === s.at ? ' on' : '') + '" data-at="' + s.at + '" data-st="' + s.staff + '">' + esc(B.fmtTime(s.at, p.tz)) + '</button>').join('') + '</div>'; });
      if (sel.slot) {
        const cc = (B.CODES.find((c) => p.phone.startsWith(c[0])) || ['974'])[0];
        h += '<div class="stepT"><i>' + n++ + '</i><h2>' + esc(t('Your details')) + '</h2></div><form id="who" class="card" style="margin-top:10px" onsubmit="return false"><label class="f"><span>' + esc(t('Your name')) + '</span><input class="in" name="name" autocomplete="name" value="' + esc(me.name) + '" required></label><label class="f"><span>' + esc(t('WhatsApp number')) + '</span>' + B.phoneInput('phone', me.phone, cc) + '</label><label class="f" style="margin:0"><span>' + esc(t('Anything we should know? (optional)')) + '</span><input class="in" name="note" maxlength="200"></label><p class="hint">🔒 ' + esc(t('Your details are shared only with {0}.', p.name)) + '</p></form>';
      }
    }
    const s = svc();
    h += footer() + '<div class="bar"><div><div class="grow small">' + (s && sel.slot ? '<b class="ell" style="display:block">' + esc(t(s.name)) + '</b><span class="mute">' + esc(B.fmtDate(sel.slot.at, null, p.tz)) + ' · ' + esc(B.fmtTime(sel.slot.at, p.tz)) + '</span>' : '<span class="mute">' + esc(t('Choose a service and a time')) + '</span>') + '</div><button class="btn p" id="go"' + (s && sel.slot && !sending ? '' : ' disabled') + '>' + esc(sending ? t('Sending…') : t('Request booking')) + '</button></div></div>';
    pg.innerHTML = h;
    $$('[data-svc]').forEach((b) => { b.onclick = () => { sel.svc = b.dataset.svc; sel.slot = null; sel.day = null; render(); }; });
    $$('[data-staff]').forEach((b) => { b.onclick = () => { sel.staff = b.dataset.staff; sel.slot = null; render(); }; });
    $$('[data-day]').forEach((b) => { b.onclick = () => { sel.day = b.dataset.day; sel.slot = null; render(); }; });
    $$('[data-at]').forEach((b) => { b.onclick = () => { sel.slot = { at: +b.dataset.at, staff: b.dataset.st }; render(); setTimeout(() => { const f = $('#who'); if (f) f.scrollIntoView({ behavior: (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'), block: 'center' }); }, 30); }; });
    const go = $('#go'); if (go) go.onclick = submit;
    const day = $('.day.on'); if (day) day.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  const footer = () => (p.plan !== 'pro' ? '<div class="center" style="margin:34px 0 10px"><a class="badge-ad" href="/solutions/business/mawid/?ref=' + esc(slug) + '">🗓️ ' + esc(t('Made with {0}', 'Mawid')) + ' · Auress Labs</a></div>' : '');

  async function submit() {
    const f = $('#who'); if (!f) return;
    const name = f.name.value.trim(); const phone = B.phoneFrom(f, 'phone');
    if (name.length < 2 || phone.length < 8) { B.toast(t('Please add your name and WhatsApp number.'), true); return; }
    me.name = name; me.phone = phone; B.set('mawid.me', me);
    sending = true; render();
    try {
      const s = svc(); const st = p.staff.find((x) => x.id === sel.slot.staff) || p.staff[0];
      const r = await B.api('POST', 'p/' + slug + '/req', { service: s.id, staff: st.id, at: sel.slot.at, name, phone, note: f.note.value.trim() });
      done = { ref: r.ref, svcName: t(s.name), min: s.min, price: s.price, at: sel.slot.at, staffName: st.name, name, note: f.note.value.trim() };
      const mine = B.get('mawid.bookings', []); mine.unshift(Object.assign({ slug, biz: p.name }, done)); B.set('mawid.bookings', mine.slice(0, 20));
    } catch (e) {
      B.toast(B.errText(e), true);
      if (e.code === 'taken_slot' || e.code === 'time') { sel.slot = null; try { p = await B.api('GET', 'p/' + slug); } catch (er) { /* keep */ } }
    }
    sending = false; render(); scrollTo(0, 0);
  }
  function renderDone() {
    const r = done;
    pg.innerHTML = '<div class="cover" style="height:90px"><div class="lg">' + B.langSelect() + '</div></div><div class="done"><div class="big">✓</div><h1>' + esc(t('Request sent')) + '</h1><p class="mute" style="margin:6px 0 0">' + esc(t('{0} will confirm on WhatsApp.', p.name)) + '</p></div>' +
      '<div class="card"><div class="row between"><b>' + esc(r.svcName) + '</b><span class="chip acc">' + esc(t('Ref')) + ' ' + esc(r.ref) + '</span></div><div class="mute" style="margin-top:8px">📅 ' + esc(B.fmtDate(r.at, { weekday: 'long', day: 'numeric', month: 'long' }, p.tz)) + ' · ' + esc(B.fmtTime(r.at, p.tz)) + '</div><div class="mute">⏱ ' + esc(M.dur(r.min)) + (r.price ? ' · ' + esc(B.money(r.price, p.currency)) : '') + '</div>' + (p.address ? '<div class="mute">📍 ' + esc(p.address) + '</div>' : '') + '</div>' +
      '<a class="btn wa block" style="margin-top:16px;min-height:56px" id="waGo" href="' + B.wa(p.phone, M.msg.request(p, r)) + '" target="_blank" rel="noopener">' + B.icon('wa') + esc(t('Send it on WhatsApp too')) + '</a><p class="hint center">' + esc(t('Gets you a faster answer.')) + '</p>' +
      '<div class="btns"><button class="btn" id="ics">' + B.icon('cal') + esc(t('Add to my calendar')) + '</button><button class="btn ghost" id="again">' + esc(t('Book something else')) + '</button></div>' + footer();
    $('#ics').onclick = () => M.ics(p, r);
    $('#again').onclick = async () => { done = null; sel = { svc: null, staff: 'any', day: null, slot: null }; try { p = await B.api('GET', 'p/' + slug); } catch (e) { /* keep */ } render(); };
  }
  B.words(`
Hello {0}|مرحباً {0}|Bonjour {0}
Try again|حاول مرة أخرى|Réessayer
`);
  load();
})();
