/* Counter Talk: a big two-way typing screen for a counter. Each person types in their own half and the words appear,
   big, on the other half as they type. Nothing is stored (no cookies, no localStorage) and nothing is sent: closing the
   page wipes it. The page never needs speech recognition; reading aloud uses the device's own voice and is optional.
   A business can add its own quick phrases in the link: #p=<base64url JSON {n: name, p: [phrases]}>. */
(function () {
  'use strict';
  const LANGS = ['en', 'ar', 'fr'];
  const T = {
    en: { title: 'Counter Talk', you: 'You', other: 'Other person', says: 'The other person says', typing: 'typing…', empty: 'Their words appear here, big.', type: 'Type here', show: 'Show', repeat: 'Repeat', clear: 'Clear', speak: 'Read aloud', phrases: 'Quick phrases', face: 'Face to face', size: 'Text size', sizeN: 'Text size {n} of 4', newc: 'New conversation', cleared: 'Cleared. Nothing was saved.', help: 'How it works', close: 'Close', lang: 'Language: English, EN. Change', nothing: 'Nothing to repeat yet.',
      h1: 'Put the phone or tablet on the counter between you. Turn on Face to face and the top half turns to face the other person.',
      h2: 'Each person types in their own half. The words appear big on the other half while they type.',
      h3: 'Tap Show, or a quick phrase, to keep a message on screen. Repeat shows your last message again.',
      h4: 'Each half has its own language button, so each person can use English, Arabic or French.',
      priv: 'Nothing you type is saved or sent anywhere. It stays on this screen until you clear it or close the page.',
      honest: 'Counter Talk is a typing tool. It is not sign language and does not replace an interpreter.',
      tts: 'Read aloud uses your device’s own voice, when it has one. It is optional.',
      off: 'After the first visit it also works without internet.',
      P: ['Hello!', 'Yes', 'No', 'Thank you', 'One moment, please.', 'Please wait here.', 'Could you write that again?', 'I can’t hear well. Let’s type.', 'How much is it?', 'I have a booking.', 'It will be ready in a few minutes.', 'Can I pay by card?'] },
    ar: { title: 'تحدّث بالكتابة', you: 'أنت', other: 'الطرف الآخر', says: 'يقول الطرف الآخر', typing: 'يكتب…', empty: 'يظهر كلامه هنا بخط كبير.', type: 'اكتب هنا', show: 'اعرض', repeat: 'كرّر', clear: 'امسح', speak: 'اقرأ بصوت', phrases: 'عبارات سريعة', face: 'وجهًا لوجه', size: 'حجم الخط', sizeN: 'حجم الخط {n} من 4', newc: 'محادثة جديدة', cleared: 'تم المسح. لم يُحفظ شيء.', help: 'طريقة الاستخدام', close: 'إغلاق', lang: 'اللغة: العربية. تغيير', nothing: 'لا توجد رسالة لتكرارها بعد.',
      h1: 'ضع الهاتف أو الجهاز اللوحي على الطاولة بينكما. فعّل «وجهًا لوجه» فينقلب النصف العلوي باتجاه الطرف الآخر.',
      h2: 'يكتب كل شخص في نصفه. يظهر الكلام بخط كبير في النصف الآخر أثناء الكتابة.',
      h3: 'اضغط «اعرض» أو عبارة سريعة لإبقاء الرسالة على الشاشة. «كرّر» يعرض رسالتك الأخيرة من جديد.',
      h4: 'لكل نصف زر لغة خاص به، فيستطيع كل شخص استخدام العربية أو الإنجليزية أو الفرنسية.',
      priv: 'لا يُحفظ ما تكتبه ولا يُرسل إلى أي مكان. يبقى على هذه الشاشة حتى تمسحه أو تغلق الصفحة.',
      honest: 'هذه أداة للكتابة. ليست لغة إشارة ولا تغني عن المترجم.',
      tts: 'القراءة بصوت تستخدم صوت جهازك إن وُجد، وهي اختيارية.',
      off: 'بعد الزيارة الأولى يعمل أيضًا دون إنترنت.',
      P: ['مرحبًا!', 'نعم', 'لا', 'شكرًا', 'لحظة من فضلك.', 'الرجاء الانتظار هنا.', 'هل يمكنك كتابتها مرة أخرى؟', 'لا أسمع جيدًا، لنكتب.', 'كم السعر؟', 'عندي حجز.', 'سيكون جاهزًا خلال دقائق.', 'هل يمكنني الدفع بالبطاقة؟'] },
    fr: { title: 'Counter Talk', you: 'Vous', other: 'L’autre personne', says: 'L’autre personne dit', typing: 'écrit…', empty: 'Ses mots s’affichent ici, en grand.', type: 'Écrivez ici', show: 'Afficher', repeat: 'Répéter', clear: 'Effacer', speak: 'Lire à voix haute', phrases: 'Phrases rapides', face: 'Face à face', size: 'Taille du texte', sizeN: 'Taille du texte {n} sur 4', newc: 'Nouvelle conversation', cleared: 'Effacé. Rien n’a été enregistré.', help: 'Mode d’emploi', close: 'Fermer', lang: 'Langue : français, FR. Changer', nothing: 'Rien à répéter pour l’instant.',
      h1: 'Posez le téléphone ou la tablette sur le comptoir entre vous. Activez Face à face : la moitié du haut se tourne vers l’autre personne.',
      h2: 'Chacun écrit dans sa moitié. Les mots s’affichent en grand de l’autre côté pendant la saisie.',
      h3: 'Touchez Afficher, ou une phrase rapide, pour garder le message à l’écran. Répéter réaffiche votre dernier message.',
      h4: 'Chaque moitié a son bouton de langue : chacun peut utiliser le français, l’arabe ou l’anglais.',
      priv: 'Rien de ce que vous écrivez n’est enregistré ni envoyé. Tout reste sur cet écran jusqu’à ce que vous l’effaciez ou fermiez la page.',
      honest: 'Counter Talk est un outil d’écriture. Ce n’est pas de la langue des signes et cela ne remplace pas un interprète.',
      tts: 'La lecture à voix haute utilise la voix de votre appareil, s’il en a une. Elle est facultative.',
      off: 'Après la première visite, il fonctionne aussi sans internet.',
      P: ['Bonjour !', 'Oui', 'Non', 'Merci', 'Un instant, s’il vous plaît.', 'Veuillez patienter ici.', 'Pouvez-vous le réécrire ?', 'J’entends mal. Écrivons.', 'Combien ça coûte ?', 'J’ai une réservation.', 'Ce sera prêt dans quelques minutes.', 'Puis-je payer par carte ?'] }
  };
  const VOICE = { en: 'en-GB', ar: 'ar', fr: 'fr-FR' };
  const $ = (s, r) => (r || document).querySelector(s);
  const root = document.documentElement;
  const q = new URLSearchParams(location.search);
  const start = LANGS.includes(q.get('lang')) ? q.get('lang') : (LANGS.find((l) => (navigator.language || '').toLowerCase().startsWith(l)) || 'en');

  // the business's own name and phrases travel in the link's #fragment, which the browser never sends to a server
  let biz = { n: '', p: [] };
  try {
    const m = /(?:^#|&)p=([A-Za-z0-9_-]+)/.exec(location.hash);
    if (m) {
      const b = atob(m[1].replace(/-/g, '+').replace(/_/g, '/'));
      const j = JSON.parse(new TextDecoder().decode(Uint8Array.from(b, (c) => c.charCodeAt(0))));
      biz.n = typeof j.n === 'string' ? j.n.slice(0, 80) : '';
      biz.p = Array.isArray(j.p) ? j.p.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim().slice(0, 80)).slice(0, 12) : [];
    }
  } catch (e) { biz = { n: '', p: [] }; }

  // everything lives in memory only
  const S = { me: { lang: start, last: '', el: $('#me') }, them: { lang: start, last: '', el: $('#them') }, size: 1, face: false };
  const other = (k) => (k === 'me' ? 'them' : 'me');
  const t = (k, key) => T[S[k].lang][key];
  const canSpeak = 'speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function';

  function setText(el, s) { el.textContent = s; }
  function paintHalf(k) {
    const h = S[k].el, L = S[k].lang;
    h.lang = L; h.dir = L === 'ar' ? 'rtl' : 'ltr';
    setText($('h2', h), k === 'me' ? T[L].you : T[L].other);
    const lb = $('.lb', h); lb.textContent = L === 'ar' ? 'ع' : L.toUpperCase(); lb.setAttribute('aria-label', T[L].lang);
    setText($('.saidk', h), T[L].says); setText($('.typing', h), T[L].typing);
    $('label', h).textContent = T[L].type; $('.in', h).placeholder = T[L].type;
    h.querySelectorAll('.acts .b').forEach((b) => { b.textContent = T[L][b.dataset.a]; });
    const sp = $('.sp', h); sp.hidden = !canSpeak; sp.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/></svg>'; const sl = document.createElement('span'); sl.className = 'spl'; sl.textContent = T[L].speak; sp.append(sl);
    const phr = $('.phr', h); phr.setAttribute('aria-label', T[L].phrases); phr.textContent = '';
    const list = (k === 'me' ? biz.p.map((x) => [x, 1]) : []).concat(T[L].P.map((x) => [x, 0]));
    for (const [x, own] of list) { const b = document.createElement('button'); b.type = 'button'; b.textContent = x; b.dir = 'auto'; if (own) b.className = 'own'; b.dataset.say = x; phr.append(b); }
    showFor(other(k));
  }
  function paintTop() {
    const L = S.me.lang;
    root.lang = L; root.dir = L === 'ar' ? 'rtl' : 'ltr';
    document.title = T[L].title + (biz.n ? ' · ' + biz.n : '');
    setText($('#bname'), T[L].title);
    const bb = $('#bbiz'); bb.hidden = !biz.n; bb.textContent = biz.n;
    setText($('#faceL'), T[L].face); $('#face').setAttribute('aria-pressed', String(S.face));
    setText($('#sizeL'), T[L].sizeN.replace('{n}', S.size));
    setText($('#newL'), T[L].newc); setText($('#helpL'), T[L].help); setText($('#dlgXL'), T[L].close);
  }
  // what half k shows: the other person's words (live while they type, or their last message)
  function showFor(k) {
    const h = S[k].el, o = S[other(k)], live = $('.in', o.el).value.trim();
    const txt = live || o.last, el = $('.saidt', h);
    el.classList.toggle('empty', !txt); el.textContent = txt || T[S[k].lang].empty; el.scrollTop = live ? el.scrollHeight : 0; // while they type, the newest words stay in view
    $('.typing', h).hidden = !live || live === o.last;
    $('.sp', h).disabled = !txt;
  }
  function flash(k) { const s = $('.said', S[k].el); s.classList.remove('flash'); void s.offsetWidth; s.classList.add('flash'); clearTimeout(s._t); s._t = setTimeout(() => s.classList.remove('flash'), 1600); }
  function show(k, text) {
    const s = (text == null ? $('.in', S[k].el).value : text).trim(); if (!s) return;
    S[k].last = s; $('.in', S[k].el).value = ''; showFor(other(k)); flash(other(k));
    const sr = $('#sr'); sr.textContent = ''; setTimeout(() => { sr.textContent = (k === 'me' ? T[S.me.lang].you : T[S.me.lang].other) + ': ' + s; }, 50);
  }
  function speak(k) {
    if (!canSpeak) return; const o = S[other(k)]; const txt = $('.in', o.el).value.trim() || o.last; if (!txt) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(txt);
      u.lang = /[؀-ۿ]/.test(txt) ? 'ar' : VOICE[o.lang];
      speechSynthesis.speak(u);
    } catch (e) { /* optional */ }
  }
  let tt;
  function toast(s) { const el = $('#toast'); el.textContent = s; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), 2600); }
  function layout(face) { S.face = face; document.body.classList.toggle('face', face); paintTop(); }

  // wiring (no inline handlers: the page forbids them)
  for (const k of ['me', 'them']) {
    const h = S[k].el, inp = $('.in', h);
    inp.addEventListener('input', () => showFor(other(k)));
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); show(k); } });
    h.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || !h.contains(b)) return;
      if (b.dataset.say) { show(k, b.dataset.say); return; }
      if (b.classList.contains('lb')) { S[k].lang = LANGS[(LANGS.indexOf(S[k].lang) + 1) % 3]; paintHalf(k); if (k === 'me') paintTop(); b.focus(); return; }
      if (b.classList.contains('sp')) { speak(k); return; }
      const a = b.dataset.a;
      if (a === 'show') { show(k); inp.focus(); }
      else if (a === 'repeat') { if (!S[k].last) { toast(t(k, 'nothing')); return; } showFor(other(k)); flash(other(k)); }
      else if (a === 'clear') { inp.value = ''; S[k].last = ''; showFor(other(k)); inp.focus(); }
    });
  }
  $('#face').addEventListener('click', () => layout(!S.face));
  $('#size').addEventListener('click', () => { S.size = S.size % 4 + 1; root.style.setProperty('--fs', [1, 1.25, 1.55, 1.9][S.size - 1]); paintTop(); });
  $('#newc').addEventListener('click', () => { for (const k of ['me', 'them']) { S[k].last = ''; $('.in', S[k].el).value = ''; } showFor('me'); showFor('them'); if (canSpeak) speechSynthesis.cancel(); toast(T[S.me.lang].cleared); });
  const dlg = $('#dlg');
  $('#help').addEventListener('click', () => {
    const L = T[S.me.lang], b = $('#dlgB'); b.textContent = '';
    setText($('#dlgT'), L.help);
    const ol = document.createElement('ol'); for (const x of [L.h1, L.h2, L.h3, L.h4]) { const li = document.createElement('li'); li.textContent = x; ol.append(li); }
    const p = (x, c) => { const e = document.createElement('p'); e.textContent = x; if (c) e.className = c; return e; };
    b.append(ol, p(L.priv, 'note'), p(L.honest), p(L.tts), p(L.off));
    dlg.showModal();
  });
  $('#dlgX').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

  // keep the screen awake while the page is open, where the browser allows it
  let lock = null;
  async function wake() { try { if ('wakeLock' in navigator && document.visibilityState === 'visible' && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch (e) { lock = null; } }
  document.addEventListener('visibilitychange', wake); document.addEventListener('pointerdown', wake, { once: true });

  layout(!matchMedia('(min-width: 900px)').matches);
  paintHalf('them'); paintHalf('me');
  wake();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
