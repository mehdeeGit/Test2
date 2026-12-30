/* Jadwali: picture schedules, first-then boards, a visual timer and a feelings board.
   Everything stays on this device: settings and schedules in localStorage, photos in IndexedDB.
   No server calls for app data, no analytics. The AuressLabs sign-in (shared/gate.js) only checks the session. */
(function () {
  'use strict';
  var KEY = 'jadwali:v1';
  var P = window.JPICS;
  // own(): only real entries, never inherited names such as "constructor" or "__proto__" (backup files are untrusted)
  var own = function (o, k) { return typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k); };
  var ID = /^[A-Za-z0-9_-]{1,40}$/;
  var root = document.documentElement;

  // ---------------- words ----------------
  var T = {
    en: {
      app: 'Jadwali', skip: 'Skip to content', today: 'My day', ft: 'First, then', timer: 'Timer', feel: 'Feelings', adults: 'Grown-ups',
      first: 'First', then: 'Then', done: 'Done', now: 'Now', step: 'Step {n} of {t}',
      allDone: 'All done!', wellDone: 'Well done', edit: 'Edit', finishEdit: 'Finish editing', addStep: 'Add a step',
      up: 'Move up', down: 'Move down', remove: 'Remove', again: 'Start again', print: 'Print for school',
      newSched: 'New schedule', schedName: 'Schedule name', delSched: 'Delete this schedule', delSchedQ: 'Delete the schedule “{x}”?',
      morning: 'Morning', afterschool: 'After school', bedtime: 'Bedtime', mySched: 'My schedule',
      empty: 'No steps yet. Tap Edit, then Add a step.', choose: 'Choose a picture', close: 'Close', change: 'Change',
      myCards: 'My photos and cards', routines: 'Daily routines', feelings: 'How I feel', needs: 'I need',
      ftHint: 'Tap a picture to hear it. Tick First when it is finished.',
      todayHint: 'Tap a picture to hear it. Tick each step when it is finished.',
      start: 'Start', pause: 'Pause', resume: 'Continue', min: '{n} min', minutes: 'Minutes', timeLeft: 'Time left', timeUp: 'Time is up',
      afterTimer: 'After the timer', none: 'Nothing', timerHint: 'The coloured part gets smaller as time passes.', plus1: '+1 min', minus1: '−1 min',
      feelHint: 'Tap a picture to show how you feel or what you need.',
      language: 'Language', display: 'Display', colours: 'Colours', auto: 'Like the phone', light: 'Light', dark: 'Dark',
      big: 'Big text', still: 'No movement', sound: 'Soft sound when the timer ends', speech: 'Speech', speak: 'Read the words aloud',
      voiceOk: 'A {l} voice is ready on this device.', voiceNo: 'There is no {l} voice on this device, so the word is shown big on the screen instead. To add one, open the phone settings, search for “Text-to-speech” and install the {l} voice data.',
      noSpeech: 'This browser cannot speak, so words are shown big on the screen instead.', tryVoice: 'Try the voice',
      child: 'Words for my child', boy: 'Boy', girl: 'Girl', childHint: 'Changes words like “happy” in Arabic and French.',
      library: 'My photos and cards', libHint: 'Add photos of real things: your home, the school gate, family, a favourite toy. Photos stay on this device.',
      cardLabel: 'Word under the picture', takePhoto: 'Take a photo', fromFile: 'Choose a photo', orPic: 'Use a pictogram', saveCard: 'Save card',
      noCards: 'No cards yet.', del: 'Delete', delCardQ: 'Delete the card “{x}”? It is also removed from schedules.', needLabel: 'Type a word for the card first.', needPic: 'Take a photo or choose a picture first.',
      saved: 'Saved', backup: 'Backup', backupHint: 'Everything is saved only on this device. Save a backup file to keep it safe, move to a new phone or share routines with a teacher.',
      exportB: 'Save backup file', importB: 'Open backup file', importQ: 'Replace everything on this device with this backup?', importOk: 'Backup opened', importBad: 'This file is not a Jadwali backup.', importBig: 'This file is too big for a Jadwali backup, or this device is full.',
      twoLang: 'Print a second language under each word',
      privacy: 'Privacy', privacyText: 'Jadwali has no ads and no tracking. Your AuressLabs account only opens the app; it never receives your data. Your schedules, photos and settings are stored only in this browser on this device. Nothing is sent to us or to anyone else. Clearing the browser data deletes them, so keep a backup file.',
      about: 'About Jadwali', notTherapy: 'Jadwali is an organising tool that supports routines at home and at school. It is not therapy, a treatment or a medical device, and it does not replace advice from your child’s therapist, doctor or teacher.',
      credits: 'Credits and licences', creditsText: 'All pictograms are original drawings made for Jadwali by Auress Labs. No third-party symbol sets are used. Your photos stay yours and stay on your device.',
      erase: 'Delete everything on this device', eraseQ: 'Delete all schedules, cards and photos on this device? This cannot be undone.', erased: 'Everything was deleted',
      offline: 'Works without internet on this device.', offlineNot: 'Open Jadwali once with internet so it can work offline.',
      printName: 'Name:', printFoot: 'Made with Jadwali, free picture schedules by Auress Labs · auresslabs.com', ok: 'OK',
      langName: { en: 'English', ar: 'Arabic', fr: 'French' }, photo: 'Photo', camErr: 'That photo could not be opened. Try another one.'
    },
    ar: {
      app: 'جدولي', skip: 'انتقل إلى المحتوى', today: 'يومي', ft: 'أولًا ثم', timer: 'المؤقّت', feel: 'مشاعري', adults: 'للكبار',
      first: 'أولًا', then: 'ثم', done: 'تمّ', now: 'الآن', step: 'الخطوة {n} من {t}',
      allDone: 'انتهينا!', wellDone: { m: 'أحسنت', f: 'أحسنتِ' }, edit: 'تعديل', finishEdit: 'إنهاء التعديل', addStep: 'إضافة خطوة',
      up: 'إلى الأعلى', down: 'إلى الأسفل', remove: 'حذف', again: 'البدء من جديد', print: 'طباعة للمدرسة',
      newSched: 'جدول جديد', schedName: 'اسم الجدول', delSched: 'حذف هذا الجدول', delSchedQ: 'حذف الجدول «{x}»؟',
      morning: 'الصباح', afterschool: 'بعد المدرسة', bedtime: 'وقت النوم', mySched: 'جدولي',
      empty: 'لا توجد خطوات بعد. اضغط «تعديل» ثم «إضافة خطوة».', choose: 'اختر صورة', close: 'إغلاق', change: 'تغيير',
      myCards: 'صوري وبطاقاتي', routines: 'الروتين اليومي', feelings: 'كيف أشعر', needs: 'أحتاج',
      ftHint: 'اضغط على الصورة لتسمعها. ضع علامة على «أولًا» عند الانتهاء منه.',
      todayHint: 'اضغط على الصورة لتسمعها. ضع علامة على كل خطوة عند الانتهاء منها.',
      start: 'ابدأ', pause: 'إيقاف مؤقت', resume: 'متابعة', min: '{n} د', minutes: 'الدقائق', timeLeft: 'الوقت المتبقي', timeUp: 'انتهى الوقت',
      afterTimer: 'بعد المؤقّت', none: 'لا شيء', timerHint: 'يصغر الجزء الملوّن مع مرور الوقت.', plus1: '+1 د', minus1: '−1 د',
      feelHint: 'اضغط على صورة لتقول كيف تشعر أو ماذا تحتاج.',
      language: 'اللغة', display: 'العرض', colours: 'الألوان', auto: 'مثل الهاتف', light: 'فاتح', dark: 'داكن',
      big: 'نص كبير', still: 'بدون حركة', sound: 'صوت هادئ عند انتهاء المؤقّت', speech: 'النطق', speak: 'قراءة الكلمات بصوت مسموع',
      voiceOk: 'يوجد صوت {l} جاهز على هذا الجهاز.', voiceNo: 'لا يوجد صوت {l} على هذا الجهاز، لذلك تظهر الكلمة كبيرة على الشاشة بدلًا من ذلك. لإضافته افتح إعدادات الهاتف وابحث عن «تحويل النص إلى كلام» وثبّت بيانات الصوت {l}.',
      noSpeech: 'هذا المتصفح لا يستطيع النطق، لذلك تظهر الكلمات كبيرة على الشاشة.', tryVoice: 'تجربة الصوت',
      child: 'الكلمات لطفلي', boy: 'ولد', girl: 'بنت', childHint: 'يغيّر كلمات مثل «سعيد» و«سعيدة» بالعربية والفرنسية.',
      library: 'صوري وبطاقاتي', libHint: 'أضف صورًا لأشياء حقيقية: البيت، بوابة المدرسة، العائلة، لعبة مفضلة. تبقى الصور على هذا الجهاز.',
      cardLabel: 'الكلمة تحت الصورة', takePhoto: 'التقاط صورة', fromFile: 'اختيار صورة', orPic: 'استخدام رمز', saveCard: 'حفظ البطاقة',
      noCards: 'لا توجد بطاقات بعد.', del: 'حذف', delCardQ: 'حذف البطاقة «{x}»؟ ستُحذف من الجداول أيضًا.', needLabel: 'اكتب كلمة للبطاقة أولًا.', needPic: 'التقط صورة أو اختر صورة أولًا.',
      saved: 'تم الحفظ', backup: 'نسخة احتياطية', backupHint: 'كل شيء محفوظ على هذا الجهاز فقط. احفظ ملف نسخة احتياطية لحمايته أو لنقله إلى هاتف جديد أو لمشاركة الروتين مع المعلمة.',
      exportB: 'حفظ ملف النسخة', importB: 'فتح ملف نسخة', importQ: 'استبدال كل ما على هذا الجهاز بهذه النسخة؟', importOk: 'تم فتح النسخة', importBad: 'هذا الملف ليس نسخة من جدولي.', importBig: 'هذا الملف أكبر من أن يكون نسخة من جدولي، أو أن ذاكرة الجهاز ممتلئة.',
      twoLang: 'طباعة لغة ثانية تحت كل كلمة',
      privacy: 'الخصوصية', privacyText: 'لا يعرض جدولي إعلانات ولا يتتبّع أحدًا. حسابك في AuressLabs يفتح التطبيق فقط، ولا يستلم بياناتك أبدًا. تُحفظ الجداول والصور والإعدادات في هذا المتصفح على هذا الجهاز فقط، ولا يُرسل أي شيء إلينا أو إلى غيرنا. مسح بيانات المتصفح يحذفها، فاحتفظ بملف نسخة احتياطية.',
      about: 'عن جدولي', notTherapy: 'جدولي أداة تنظيم تدعم الروتين في البيت والمدرسة. وهو ليس علاجًا ولا جهازًا طبيًا، ولا يغني عن نصيحة المعالج أو الطبيب أو المعلم.',
      credits: 'الحقوق والتراخيص', creditsText: 'جميع الرموز رسومات أصلية صُمّمت لجدولي من Auress Labs، ولا نستخدم مجموعات رموز من جهات أخرى. صورك ملكك وتبقى على جهازك.',
      erase: 'حذف كل شيء من هذا الجهاز', eraseQ: 'حذف كل الجداول والبطاقات والصور من هذا الجهاز؟ لا يمكن التراجع.', erased: 'تم حذف كل شيء',
      offline: 'يعمل دون إنترنت على هذا الجهاز.', offlineNot: 'افتح جدولي مرة واحدة مع الإنترنت ليعمل دون اتصال.',
      printName: 'الاسم:', printFoot: 'صُنع بتطبيق جدولي، جداول مصوّرة مجانية من Auress Labs · auresslabs.com', ok: 'حسنًا',
      langName: { en: 'إنجليزي', ar: 'عربي', fr: 'فرنسي' }, photo: 'صورة', camErr: 'تعذّر فتح هذه الصورة. جرّب صورة أخرى.'
    },
    fr: {
      app: 'Jadwali', skip: 'Aller au contenu', today: 'Ma journée', ft: "D'abord, après", timer: 'Minuteur', feel: 'Émotions', adults: 'Adultes',
      first: "D'abord", then: 'Après', done: 'Fini', now: 'Maintenant', step: 'Étape {n} sur {t}',
      allDone: 'Tout est fini !', wellDone: 'Bravo', edit: 'Modifier', finishEdit: 'Terminer', addStep: 'Ajouter une étape',
      up: 'Monter', down: 'Descendre', remove: 'Retirer', again: 'Recommencer', print: "Imprimer pour l'école",
      newSched: 'Nouveau planning', schedName: 'Nom du planning', delSched: 'Supprimer ce planning', delSchedQ: 'Supprimer le planning « {x} » ?',
      morning: 'Le matin', afterschool: "Après l'école", bedtime: 'Le coucher', mySched: 'Mon planning',
      empty: 'Pas encore d’étapes. Touchez Modifier, puis Ajouter une étape.', choose: 'Choisir une image', close: 'Fermer', change: 'Changer',
      myCards: 'Mes photos et cartes', routines: 'La journée', feelings: 'Ce que je ressens', needs: "J'ai besoin",
      ftHint: "Touchez une image pour l'entendre. Cochez D'abord quand c'est fini.",
      todayHint: "Touchez une image pour l'entendre. Cochez chaque étape quand elle est finie.",
      start: 'Démarrer', pause: 'Pause', resume: 'Reprendre', min: '{n} min', minutes: 'Minutes', timeLeft: 'Temps restant', timeUp: "C'est l'heure",
      afterTimer: 'Après le minuteur', none: 'Rien', timerHint: 'La partie colorée diminue avec le temps.', plus1: '+1 min', minus1: '−1 min',
      feelHint: 'Touchez une image pour dire ce que tu ressens ou ce dont tu as besoin.',
      language: 'Langue', display: 'Affichage', colours: 'Couleurs', auto: 'Comme le téléphone', light: 'Clair', dark: 'Sombre',
      big: 'Grand texte', still: 'Sans animation', sound: 'Son doux à la fin du minuteur', speech: 'Voix', speak: 'Lire les mots à voix haute',
      voiceOk: 'Une voix {l} est prête sur cet appareil.', voiceNo: "Il n'y a pas de voix {l} sur cet appareil : le mot s'affiche en grand à la place. Pour en ajouter une, ouvrez les réglages du téléphone, cherchez « Synthèse vocale » et installez la voix {l}.",
      noSpeech: "Ce navigateur ne sait pas parler : les mots s'affichent en grand à la place.", tryVoice: 'Essayer la voix',
      child: 'Mots pour mon enfant', boy: 'Garçon', girl: 'Fille', childHint: 'Change des mots comme « content » ou « contente » en arabe et en français.',
      library: 'Mes photos et cartes', libHint: "Ajoutez des photos de vraies choses : la maison, l'entrée de l'école, la famille, un jouet préféré. Les photos restent sur cet appareil.",
      cardLabel: "Mot sous l'image", takePhoto: 'Prendre une photo', fromFile: 'Choisir une photo', orPic: 'Utiliser un pictogramme', saveCard: 'Enregistrer la carte',
      noCards: 'Pas encore de cartes.', del: 'Supprimer', delCardQ: 'Supprimer la carte « {x} » ? Elle sera retirée des plannings.', needLabel: "Écrivez d'abord un mot pour la carte.", needPic: "Prenez une photo ou choisissez une image d'abord.",
      saved: 'Enregistré', backup: 'Sauvegarde', backupHint: "Tout est enregistré uniquement sur cet appareil. Enregistrez un fichier de sauvegarde pour le garder, changer de téléphone ou partager une routine avec l'enseignant.",
      exportB: 'Enregistrer la sauvegarde', importB: 'Ouvrir une sauvegarde', importQ: 'Remplacer tout le contenu de cet appareil par cette sauvegarde ?', importOk: 'Sauvegarde ouverte', importBad: "Ce fichier n'est pas une sauvegarde Jadwali.", importBig: "Ce fichier est trop gros pour une sauvegarde Jadwali, ou cet appareil est plein.",
      twoLang: 'Imprimer une deuxième langue sous chaque mot',
      privacy: 'Confidentialité', privacyText: "Jadwali n'a ni publicité, ni suivi. Votre compte AuressLabs ouvre seulement l'app ; il ne reçoit jamais vos données. Vos plannings, photos et réglages sont enregistrés uniquement dans ce navigateur, sur cet appareil. Rien n'est envoyé, ni à nous ni à personne. Effacer les données du navigateur les supprime : gardez une sauvegarde.",
      about: 'À propos de Jadwali', notTherapy: "Jadwali est un outil d'organisation qui soutient les routines à la maison et à l'école. Ce n'est ni une thérapie, ni un traitement, ni un dispositif médical, et il ne remplace pas les conseils du thérapeute, du médecin ou de l'enseignant de votre enfant.",
      credits: 'Crédits et licences', creditsText: 'Tous les pictogrammes sont des dessins originaux créés pour Jadwali par Auress Labs. Aucun jeu de symboles tiers n’est utilisé. Vos photos restent à vous et sur votre appareil.',
      erase: 'Tout effacer sur cet appareil', eraseQ: 'Effacer tous les plannings, cartes et photos de cet appareil ? Impossible à annuler.', erased: 'Tout a été effacé',
      offline: 'Fonctionne sans internet sur cet appareil.', offlineNot: 'Ouvrez Jadwali une fois avec internet pour qu’il marche hors ligne.',
      printName: 'Prénom :', printFoot: 'Fait avec Jadwali, plannings en images gratuits par Auress Labs · auresslabs.com', ok: 'OK',
      langName: { en: 'anglaise', ar: 'arabe', fr: 'française' }, photo: 'Photo', camErr: "Impossible d'ouvrir cette photo. Essayez-en une autre."
    }
  };

  // ---------------- state ----------------
  var uid = function () { return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3); };
  var today = function () { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  function guessLang() {
    try { var q = new URLSearchParams(location.search).get('lang'); if (own(T, q)) return q; } catch (e) {}
    var n = (navigator.language || 'en').slice(0, 2).toLowerCase();
    return own(T, n) ? n : 'ar';
  }
  var mk = function (list) { return list.map(function (c) { return { id: uid(), c: c, d: false }; }); };
  function defaults() {
    return {
      v: 1, lang: guessLang(), theme: 'auto', big: false, still: false, speech: true, sound: true, g: 'm', two: true,
      cards: [],
      scheds: [
        { id: uid(), k: 'morning', items: mk(['wake', 'toilet', 'teeth', 'dress', 'eat', 'shoes', 'bag', 'school']) },
        { id: uid(), k: 'afterschool', items: mk(['home', 'wash', 'snack', 'quiet', 'play']) },
        { id: uid(), k: 'bedtime', items: mk(['eat', 'bath', 'pajamas', 'teeth', 'book', 'sleep']) }
      ],
      cur: null, ft: { a: 'teeth', b: 'tablet', d: false }, timer: { secs: 300, then: 'play' }
    };
  }
  // clean(): builds the state from known fields only, with checked types and sizes (used for localStorage and for backup files)
  function clean(o) {
    var d = defaults(); if (!o || typeof o !== 'object' || Array.isArray(o)) return d;
    var s = d, okId = function (v) { return typeof v === 'string' && ID.test(v) ? v : uid(); }, seen = {};
    if (own(T, o.lang)) s.lang = o.lang;
    if (['auto', 'light', 'dark'].indexOf(o.theme) >= 0) s.theme = o.theme;
    ['big', 'still', 'speech', 'sound', 'two'].forEach(function (k) { if (typeof o[k] === 'boolean') s[k] = o[k]; });
    s.g = o.g === 'f' ? 'f' : 'm';
    s.cards = Array.isArray(o.cards) ? o.cards.filter(function (c) { if (!c || typeof c.id !== 'string' || !ID.test(c.id) || typeof c.label !== 'string' || seen[c.id]) return false; seen[c.id] = 1; return true; }).slice(0, 300).map(function (c) {
      return { id: c.id, label: c.label.slice(0, 60), pic: own(P, c.pic) ? c.pic : null, photo: typeof c.photo === 'string' && ID.test(c.photo) ? c.photo : null };
    }) : [];
    if (Array.isArray(o.scheds)) {
      var sc = o.scheds.filter(function (x) { return x && typeof x === 'object' && Array.isArray(x.items); }).slice(0, 50).map(function (x) {
        return { id: okId(x.id), k: ['morning', 'afterschool', 'bedtime'].indexOf(x.k) >= 0 ? x.k : null, name: typeof x.name === 'string' ? x.name.slice(0, 60) : null, day: typeof x.day === 'string' ? x.day.slice(0, 10) : null,
          items: x.items.filter(function (i) { return i && valid(i.c, s); }).slice(0, 100).map(function (i) { return { id: okId(i.id), c: i.c, d: i.d === true }; }) };
      });
      if (sc.length) s.scheds = sc;
    }
    s.cur = typeof o.cur === 'string' ? o.cur : null;
    var ft = o.ft && typeof o.ft === 'object' ? o.ft : {}, tm = o.timer && typeof o.timer === 'object' ? o.timer : {};
    s.ft = { a: valid(ft.a, s) ? ft.a : 'teeth', b: valid(ft.b, s) ? ft.b : 'tablet', d: ft.d === true };
    s.timer = { secs: Math.min(3600, Math.max(60, Math.round(+tm.secs) || 300)), then: tm.then === null ? null : valid(tm.then, s) ? tm.then : 'play' };
    return s;
  }
  function valid(ref, s) { if (typeof ref !== 'string') return false; if (ref.slice(0, 2) === 'u:') return (s || S).cards.some(function (c) { return c.id === ref.slice(2); }); return own(P, ref); }
  var S;
  try { S = clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) { S = defaults(); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('⚠'); } }
  var ui = { view: null, edit: false, feel: null, pickCb: null };

  // ---------------- photos (IndexedDB) ----------------
  var dbp = null, urls = {};
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (ok, no) {
      try { var r = indexedDB.open('jadwali', 1); r.onupgradeneeded = function () { r.result.createObjectStore('photos'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; } catch (e) { no(e); }
    });
    return dbp;
  }
  function tx(mode, fn) { return db().then(function (d) { return new Promise(function (ok, no) { var t = d.transaction('photos', mode), st = t.objectStore('photos'), r = fn(st); t.oncomplete = function () { ok(r && r.result); }; t.onerror = function () { no(t.error); }; }); }); }
  var putPhoto = function (id, blob) { return tx('readwrite', function (st) { return st.put(blob, id); }); };
  var getPhoto = function (id) { return tx('readonly', function (st) { return st.get(id); }); };
  var delPhoto = function (id) { if (urls[id]) { URL.revokeObjectURL(urls[id]); delete urls[id]; } return tx('readwrite', function (st) { return st.delete(id); }); };
  var allPhotoIds = function () { return tx('readonly', function (st) { return st.getAllKeys(); }); };
  function hydrate(scope) {
    (scope || document).querySelectorAll('img[data-ph]:not([src])').forEach(function (img) {
      var id = img.getAttribute('data-ph');
      if (urls[id]) { img.src = urls[id]; return; }
      getPhoto(id).then(function (b) { if (b) { urls[id] = urls[id] || URL.createObjectURL(b); img.src = urls[id]; } }).catch(function () {});
    });
  }
  function shrink(file) {
    return new Promise(function (ok, no) {
      var u = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var m = 480, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, m / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        c.toBlob(function (b) { b ? ok(b) : no(new Error('blob')); }, 'image/jpeg', 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(u); no(new Error('img')); };
      img.src = u;
    });
  }

  // ---------------- helpers ----------------
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function pickG(v) { return v && typeof v === 'object' ? (v[S.g] || v.m) : v; }
  function t(k, vars, lang) { var v = pickG((T[lang || S.lang] || T.en)[k]); if (v == null) v = pickG(T.en[k]); v = String(v); if (vars) Object.keys(vars).forEach(function (x) { v = v.split('{' + x + '}').join(vars[x]); }); return v; }
  function L(v, lang) { lang = lang || S.lang; return pickG(v[lang] != null ? v[lang] : v.en); }
  function card(ref, lang) {
    if (typeof ref === 'string' && ref.slice(0, 2) === 'u:') {
      var c = S.cards.filter(function (x) { return x.id === ref.slice(2); })[0];
      if (!c) return { label: '?', say: '?', pic: '<span class="pic"></span>' };
      return { label: c.label, say: c.label, pic: '<span class="pic">' + (c.photo ? '<img alt="" data-ph="' + esc(c.photo) + '"' + (urls[c.photo] ? ' src="' + urls[c.photo] + '"' : '') + '>' : jpicSvg(c.pic || 'star')) + '</span>' };
    }
    var p = own(P, ref) ? P[ref] : P.star;
    return { label: L(p.l, lang), say: p.say ? L(p.say, lang) : L(p.l, lang), pic: '<span class="pic">' + jpicSvg(own(P, ref) ? ref : 'star') + '</span>' };
  }
  var cur = function () { return S.scheds.filter(function (s) { return s.id === S.cur; })[0] || S.scheds[0]; };
  var sName = function (s) { return s.name || (s.k ? t(s.k) : t('mySched')); };
  var I = {
    today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11"/><path d="M3.5 6l1.5 1.5L7 5M3.5 12l1.5 1.5L7 11"/><circle cx="5" cy="18" r="1.4"/></svg>',
    ft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="flip"><rect x="2.5" y="6" width="7" height="12" rx="2"/><rect x="14.5" y="6" width="7" height="12" rx="2"/><path d="M11 12h2.5M12.5 10.5L14 12l-1.5 1.5"/></svg>',
    timer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 13V9M9.5 2.5h5"/><path d="M12 13l3 2" /></svg>',
    feel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c2 2 5 2 7 0"/><path d="M9 9.5h.01M15 9.5h.01" stroke-width="3"/></svg>',
    adults: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
    print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7h-2"/><path d="M7 14h10v7H7z"/></svg>',
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    again: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5"/></svg>',
    arrow: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 20h26M23 11l9 9-9 9"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
    cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    img: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/></svg>',
    down2: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M4 20h16"/></svg>',
    up2: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M7 9l5-5 5 5M4 20h16"/></svg>',
    star: '<svg class="sparkle" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6l7.6 16 17.4 2.2-12.8 12 3.3 17.3L32 45l-15.5 8.5 3.3-17.3L7 24.2 24.4 22z" fill="#E9B949"/></svg>'
  };
  var live = function (msg) { var l = document.getElementById('live'); l.textContent = ''; setTimeout(function () { l.textContent = msg; }, 60); };
  var tt;
  function toast(msg) { var el = document.getElementById('toast'); el.textContent = msg; el.hidden = false; clearTimeout(tt); tt = setTimeout(function () { el.hidden = true; }, 2600); live(msg); }
  var calm = function () { return S.still || matchMedia('(prefers-reduced-motion: reduce)').matches; };

  // ---------------- speech ----------------
  var canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  function voiceFor(l) {
    if (!canSpeak) return null;
    var vs = speechSynthesis.getVoices() || [];
    var m = vs.filter(function (v) { return (v.lang || '').toLowerCase().replace('_', '-').indexOf(l) === 0; });
    return m.filter(function (v) { return v.localService; })[0] || m[0] || null;
  }
  if (canSpeak) { speechSynthesis.getVoices(); speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', function () { if (ui.view === 'adults') render(true); }); }
  function say(text, pic) {
    if (!S.speech) return;
    var v = voiceFor(S.lang);
    if (v) { try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = 0.85; speechSynthesis.speak(u); return; } catch (e) {} }
    showBig(text, pic);
  }
  function showBig(text, pic) {
    var back = document.activeElement, o = document.createElement('div');
    o.className = 'bigsay'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', text);
    o.innerHTML = '<div>' + (pic || '') + '<p class="lbl">' + esc(text) + '</p><button class="btn pri" type="button">' + esc(t('ok')) + '</button></div>';
    var bk = back && back.getAttribute ? back.getAttribute('data-k') : null;
    var shut = function () { o.remove(); document.removeEventListener('keydown', key); var to = back && back.isConnected ? back : (bk && document.querySelector('[data-k="' + bk + '"]')); if (to && to.focus) to.focus(); };
    var key = function (e) { if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); if (e.key === 'Escape') shut(); } };
    o.addEventListener('click', shut); document.addEventListener('keydown', key);
    document.body.appendChild(o); hydrate(o); o.querySelector('button').focus();
  }

  // ---------------- views ----------------
  var VIEWS = ['today', 'ft', 'timer', 'feel', 'adults'];
  var HASH = { today: '#my-day', ft: '#first-then', timer: '#timer', feel: '#feelings', adults: '#grown-ups' };
  function viewFromHash() { for (var k in HASH) if (location.hash === HASH[k]) return k; return 'today'; }
  // k: the button's data-k, so focus can find it again after a redraw
  function sayBtn(c, inner, cls, k) {
    if (!S.speech) return '<div class="say ' + (cls || '') + '">' + inner + '</div>';
    return '<button type="button" class="say ' + (cls || '') + '" data-act="say" data-text="' + esc(c.say) + '"' + (k ? ' data-k="' + esc(k) + '"' : '') + '>' + inner + '</button>';
  }

  function vToday() {
    var s = cur(), it = s.items, nowI = -1, n = it.length, h = '';
    if (s.day && s.day !== today()) { it.forEach(function (i) { i.d = false; }); s.day = null; save(); }
    for (var i = 0; i < n; i++) if (!it[i].d) { nowI = i; break; }
    h += '<div class="hd"><h1 id="h" tabindex="-1">' + esc(sName(s)) + '</h1>';
    h += ui.edit ? '<button type="button" class="btn pri" data-act="editOff" data-k="editOff">' + I.check + esc(t('finishEdit')) + '</button>'
      : '<button type="button" class="btn" data-act="editOn" data-k="editOn">' + I.edit + esc(t('edit')) + '</button><button type="button" class="btn" data-act="print" data-k="print"' + (n ? '' : ' disabled') + '>' + I.print + esc(t('print')) + '</button>';
    h += '</div>';
    h += '<div class="chips" role="group" aria-label="' + esc(t('today')) + '">' + S.scheds.map(function (x) {
      return '<button type="button" class="chip" data-act="sched" data-id="' + esc(x.id) + '" data-k="s-' + esc(x.id) + '" aria-pressed="' + (x === s) + '">' + esc(sName(x)) + '</button>';
    }).join('') + (ui.edit ? '<button type="button" class="chip" data-act="newSched" data-k="newSched">+ ' + esc(t('newSched')) + '</button>' : '') + '</div>';
    if (ui.edit) {
      h += '<div class="card stack"><div class="field"><label for="sn">' + esc(t('schedName')) + '</label><input type="text" id="sn" maxlength="60" value="' + esc(sName(s)) + '" data-chg="rename" autocomplete="off"></div>';
      h += it.length ? '<ol class="stack" style="list-style:none;margin:0;padding:0">' + it.map(function (x, i) {
        var c = card(x.c);
        return '<li class="edit-step">' + c.pic + '<span class="lbl">' + esc(c.label) + '</span>' +
          '<button type="button" class="iconbtn" data-act="mv" data-d="-1" data-id="' + esc(x.id) + '" data-k="up-' + esc(x.id) + '" aria-label="' + esc(t('up') + ': ' + c.label) + '"' + (i ? '' : ' disabled') + '>' + I.up + '</button>' +
          '<button type="button" class="iconbtn" data-act="mv" data-d="1" data-id="' + esc(x.id) + '" data-k="dn-' + esc(x.id) + '" aria-label="' + esc(t('down') + ': ' + c.label) + '"' + (i < n - 1 ? '' : ' disabled') + '>' + I.down + '</button>' +
          '<button type="button" class="iconbtn" data-act="rm" data-id="' + esc(x.id) + '" data-k="rm-' + esc(x.id) + '" aria-label="' + esc(t('remove') + ': ' + c.label) + '">' + I.trash + '</button></li>';
      }).join('') + '</ol>' : '<p class="empty">' + esc(t('empty')) + '</p>';
      h += '<div class="row"><button type="button" class="btn pri" data-act="addStep" data-k="addStep">' + I.plus + esc(t('addStep')) + '</button>' +
        (S.scheds.length > 1 ? '<button type="button" class="btn danger" data-act="delSched" data-k="delSched">' + I.trash + esc(t('delSched')) + '</button>' : '') + '</div></div>';
      return h;
    }
    h += '<p class="hint">' + esc(t('todayHint')) + '</p>';
    if (!n) return h + '<p class="empty card">' + esc(t('empty')) + '</p>';
    h += '<ol class="sched" aria-label="' + esc(sName(s)) + '">' + it.map(function (x, i) {
      var c = card(x.c), cls = x.d ? ' done' : (i === nowI ? ' now' : '');
      var meta = '<span class="n">' + esc(t('step', { n: i + 1, t: n })) + (i === nowI ? ' · ' + esc(t('now')) : '') + '</span>';
      return '<li class="step' + cls + '"' + (i === nowI ? ' aria-current="step"' : '') + '>' + sayBtn(c, c.pic + '<span>' + meta + '<span class="lbl">' + esc(c.label) + '</span></span>', '', 'p-' + x.id) +
        '<button type="button" class="tick" data-act="tick" data-id="' + esc(x.id) + '" data-k="t-' + esc(x.id) + '" aria-pressed="' + x.d + '" aria-label="' + esc(t('done') + ': ' + c.label) + '">' + I.check + '</button>' + I.star + '</li>';
    }).join('') + '</ol>';
    var all = it.every(function (x) { return x.d; });
    if (all) h += '<div class="alldone" role="status"><span class="pic glow">' + jpicSvg('star') + '</span><div class="grow"><p class="lbl">' + esc(t('allDone')) + '</p><p>' + esc(t('wellDone')) + '</p></div></div>';
    if (it.some(function (x) { return x.d; })) h += '<div class="row" style="margin-top:14px"><button type="button" class="btn" data-act="resetDay" data-k="resetDay">' + I.again + esc(t('again')) + '</button></div>';
    return h;
  }

  function vFt() {
    var f = S.ft, a = card(f.a), b = card(f.b), h = '';
    h += '<div class="hd"><h1 id="h" tabindex="-1">' + esc(t('ft')) + '</h1></div><p class="hint">' + esc(t('ftHint')) + '</p>';
    h += '<div class="ft"><section class="panel' + (f.d ? ' done' : ' on') + '" aria-labelledby="ftA"><h2 id="ftA">' + esc(t('first')) + '</h2>' + sayBtn(a, a.pic + '<span class="lbl">' + esc(a.label) + '</span>', '', 'pA') +
      '<div class="row" style="justify-content:center"><button type="button" class="btn' + (f.d ? ' pri' : '') + '" data-act="ftDone" data-k="ftDone" aria-pressed="' + f.d + '">' + I.check + esc(t('done')) + '</button><button type="button" class="btn ghost" data-act="ftPick" data-w="a" data-k="ftA">' + esc(t('change')) + '<span class="sr">: ' + esc(t('first')) + '</span></button></div>' + I.star + '</section>';
    h += '<div class="arrow">' + I.arrow + '</div>';
    h += '<section class="panel' + (f.d ? ' on' : '') + '" aria-labelledby="ftB"><h2 id="ftB">' + esc(t('then')) + '</h2>' + sayBtn(b, b.pic + '<span class="lbl">' + esc(b.label) + '</span>', '', 'pB') +
      '<div class="row" style="justify-content:center"><button type="button" class="btn ghost" data-act="ftPick" data-w="b" data-k="ftB">' + esc(t('change')) + '<span class="sr">: ' + esc(t('then')) + '</span></button></div></section></div>';
    if (f.d) h += '<div class="row" style="margin-top:14px;justify-content:center"><button type="button" class="btn" data-act="ftReset" data-k="ftReset">' + I.again + esc(t('again')) + '</button></div>';
    return h;
  }

  // timer runtime
  var TM = { run: false, end: 0, left: null, iv: null, wl: null, fin: false };
  var fmt = function (ms) { var s = Math.ceil(ms / 1000), m = Math.floor(s / 60); return m + ':' + ('0' + (s % 60)).slice(-2); };
  function wedge(f) {
    if (f <= 0) return '';
    if (f >= 0.9999) return 'M100 10a90 90 0 1 1 0 180a90 90 0 1 1 0-180z';
    var a = f * 2 * Math.PI, x = (100 + 90 * Math.sin(a)).toFixed(2), y = (100 - 90 * Math.cos(a)).toFixed(2);
    return 'M100 100L100 10A90 90 0 ' + (f > 0.5 ? 1 : 0) + ' 1 ' + x + ' ' + y + 'Z';
  }
  var left = function () { return TM.run ? Math.max(0, TM.end - Date.now()) : (TM.left == null ? S.timer.secs * 1000 : TM.left); };
  function vTimer() {
    var l = left(), tot = S.timer.secs * 1000, nx = S.timer.then ? card(S.timer.then) : null, ticks = '';
    for (var i = 0; i < 12; i++) { var a = i * Math.PI / 6; ticks += '<path d="M' + (100 + 94 * Math.sin(a)).toFixed(1) + ' ' + (100 - 94 * Math.cos(a)).toFixed(1) + 'L' + (100 + 99 * Math.sin(a)).toFixed(1) + ' ' + (100 - 99 * Math.cos(a)).toFixed(1) + '"/>'; }
    var h = '<div class="hd"><h1 id="h" tabindex="-1">' + esc(t('timer')) + '</h1></div><p class="hint">' + esc(t('timerHint')) + '</p><div class="timer">';
    h += '<div class="dial"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="98" style="fill:var(--card);stroke:var(--line)" stroke-width="2"/><circle cx="100" cy="100" r="90" style="fill:var(--bg)"/><path id="wedge" style="fill:var(--acc)" d="' + wedge(l / tot) + '"/><g style="stroke:var(--mute)" stroke-width="2.5" stroke-linecap="round">' + ticks + '</g><circle cx="100" cy="100" r="7" style="fill:var(--ink)"/></svg></div>';
    h += '<div class="stack" style="justify-items:center"><div class="time" id="tm" role="timer" aria-label="' + esc(t('timeLeft')) + '">' + fmt(l) + '</div>';
    h += '<p class="finished" id="fin"' + (TM.fin ? '' : ' hidden') + '>' + esc(t('timeUp')) + '</p>';
    h += '<div class="row" style="justify-content:center">' + (TM.run ? '<button type="button" class="btn pri" data-act="tPause" data-k="tGo">' + I.pause + esc(t('pause')) + '</button>' :
      '<button type="button" class="btn pri" data-act="tGo" data-k="tGo"' + (l <= 0 ? ' disabled' : '') + '>' + I.play + esc(TM.left != null && TM.left < tot && TM.left > 0 ? t('resume') : t('start')) + '</button>') +
      '<button type="button" class="btn" data-act="tReset" data-k="tReset">' + I.again + esc(t('again')) + '</button></div>';
    h += '<div class="presets" role="group" aria-label="' + esc(t('minutes')) + '">' + [1, 2, 3, 5, 10, 15, 20].map(function (m) {
      return '<button type="button" class="chip" data-act="tSet" data-m="' + m + '" data-k="m' + m + '" aria-pressed="' + (S.timer.secs === m * 60) + '"' + (TM.run ? ' disabled' : '') + '>' + esc(t('min', { n: m })) + '</button>';
    }).join('') + '</div><div class="row" style="justify-content:center"><button type="button" class="btn sm" data-act="tAdd" data-m="-1" data-k="tm1"' + (TM.run || S.timer.secs <= 60 ? ' disabled' : '') + '>' + esc(t('minus1')) + '</button><button type="button" class="btn sm" data-act="tAdd" data-m="1" data-k="tp1"' + (TM.run || S.timer.secs >= 3600 ? ' disabled' : '') + '>' + esc(t('plus1')) + '</button></div>';
    h += '<div class="card next" style="width:100%;max-width:420px"><span class="grow"><span class="n" style="color:var(--mute);font-weight:600">' + esc(t('afterTimer')) + '</span>' + (nx ? '<span class="lbl" style="display:block">' + esc(nx.label) + '</span>' : '<span style="display:block">' + esc(t('none')) + '</span>') + '</span>' + (nx ? nx.pic : '') +
      '<button type="button" class="btn ghost" data-act="tPick" data-k="tPick">' + esc(t('change')) + '<span class="sr">: ' + esc(t('afterTimer')) + '</span></button></div></div></div>';
    return h;
  }
  function tUpdate() {
    var l = left(), w = document.getElementById('wedge'), m = document.getElementById('tm');
    if (w) w.setAttribute('d', wedge(l / (S.timer.secs * 1000)));
    if (m) m.textContent = fmt(l);
    if (TM.run && l <= 0) tFinish();
  }
  function tFinish() {
    TM.run = false; TM.left = 0; TM.fin = true; clearInterval(TM.iv); TM.iv = null;
    if (TM.wl) { try { TM.wl.release(); } catch (e) {} TM.wl = null; }
    if (S.sound) chime();
    try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {}
    var nx = S.timer.then ? card(S.timer.then) : null;
    live(t('timeUp') + (nx ? '. ' + t('then') + ': ' + nx.label : ''));
    if (ui.view === 'timer') render(true);
    say(t('timeUp') + (nx ? '. ' + t('then') + ' ' + nx.say : ''), nx ? nx.pic : jpicSvg('wait'));
  }
  var actx = null;
  function chime() {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      [523.25, 659.25].forEach(function (f, i) {
        var o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + i * 0.45;
        o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.18, t0 + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.2);
        o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + 1.3);
      });
    } catch (e) {}
  }

  function vFeel() {
    var h = '<div class="hd"><h1 id="h" tabindex="-1">' + esc(t('feel')) + '</h1></div><p class="hint">' + esc(t('feelHint')) + '</p>';
    if (ui.feel) { var c = card(ui.feel); h += '<div class="said" aria-live="polite">' + c.pic + '<p class="lbl">' + esc(c.say) + '</p></div>'; }
    else h += '<div aria-live="polite"></div>';
    var grid = function (g) {
      return '<div class="grid">' + Object.keys(P).filter(function (k) { return P[k].g === g; }).map(function (k) {
        var c = card(k);
        return '<button type="button" class="tile" data-act="feel" data-id="' + k + '" data-k="f-' + k + '" aria-pressed="' + (ui.feel === k) + '">' + c.pic + '<span class="lbl">' + esc(c.label) + '</span></button>';
      }).join('') + '</div>';
    };
    return h + '<h2 style="margin:6px 0 10px">' + esc(t('feelings')) + '</h2>' + grid('f') + '<h2 style="margin:20px 0 10px">' + esc(t('needs')) + '</h2>' + grid('n');
  }

  var draft = { label: '', photo: null, blob: null, pic: null, url: null };
  function vAdults() {
    var h = '<div class="hd"><h1 id="h" tabindex="-1">' + esc(t('adults')) + '</h1></div><div class="set">';
    var seg = function (act, val, opts) { return '<div class="seg" role="group">' + opts.map(function (o) { return '<button type="button" class="chip" data-act="' + act + '" data-v="' + o[0] + '" data-k="' + act + o[0] + '" aria-pressed="' + (val === o[0]) + '"' + (o[2] ? ' lang="' + o[2] + '"' : '') + '>' + esc(o[1]) + '</button>'; }).join('') + '</div>'; };
    var sw = function (k, label) { return '<label class="switch"><span>' + esc(label) + '</span><input type="checkbox" data-chg="sw" data-v="' + k + '" data-k="sw' + k + '"' + (S[k] ? ' checked' : '') + '></label>'; };
    // language and display
    h += '<section class="card" aria-labelledby="sL"><h2 id="sL">' + esc(t('language')) + '</h2>' + seg('lang', S.lang, [['ar', 'العربية', 'ar'], ['en', 'English', 'en'], ['fr', 'Français', 'fr']]) +
      '<h2 style="margin-top:18px">' + esc(t('child')) + '</h2><p>' + esc(t('childHint')) + '</p>' + seg('g', S.g, [['m', t('boy')], ['f', t('girl')]]) + '</section>';
    h += '<section class="card" aria-labelledby="sD"><h2 id="sD">' + esc(t('display')) + '</h2><p style="margin-bottom:8px">' + esc(t('colours')) + '</p>' + seg('theme', S.theme, [['auto', t('auto')], ['light', t('light')], ['dark', t('dark')]]) +
      '<div style="margin-top:10px">' + sw('big', t('big')) + sw('still', t('still')) + sw('sound', t('sound')) + sw('two', t('twoLang')) + '</div></section>';
    // speech
    var v = voiceFor(S.lang), ln = T[S.lang].langName[S.lang];
    h += '<section class="card" aria-labelledby="sS"><h2 id="sS">' + esc(t('speech')) + '</h2>' + sw('speech', t('speak')) +
      '<p class="' + (v ? '' : 'warn') + '" style="margin-top:8px">' + esc(!canSpeak ? t('noSpeech') : v ? t('voiceOk', { l: ln }) : t('voiceNo', { l: ln })) + '</p>' +
      '<button type="button" class="btn" data-act="tryVoice" data-k="tryVoice"' + (S.speech ? '' : ' disabled') + '>' + esc(t('tryVoice')) + '</button></section>';
    // library
    h += '<section class="card" aria-labelledby="sP" id="library"><h2 id="sP">' + esc(t('library')) + '</h2><p>' + esc(t('libHint')) + '</p>';
    h += S.cards.length ? '<div class="mylib">' + S.cards.map(function (c) {
      var k = card('u:' + c.id);
      return '<figure>' + k.pic + '<figcaption>' + esc(c.label) + '</figcaption><button type="button" class="btn sm danger" data-act="delCard" data-id="' + esc(c.id) + '" data-k="dc-' + esc(c.id) + '" aria-label="' + esc(t('del') + ': ' + c.label) + '">' + I.trash + '</button></figure>';
    }).join('') + '</div>' : '<p class="empty" style="padding:10px">' + esc(t('noCards')) + '</p>';
    h += '<div class="field"><label for="cl">' + esc(t('cardLabel')) + '</label><input type="text" id="cl" maxlength="60" autocomplete="off" value="' + esc(draft.label) + '" data-chg="draftLabel"></div>';
    h += '<div class="row"><label class="btn" data-k="cam">' + I.cam + esc(t('takePhoto')) + '<input class="sr" type="file" accept="image/*" capture="environment" data-chg="photo"></label>' +
      '<label class="btn" data-k="file">' + I.img + esc(t('fromFile')) + '<input class="sr" type="file" accept="image/*" data-chg="photo"></label>' +
      '<button type="button" class="btn" data-act="draftPic" data-k="draftPic">' + esc(t('orPic')) + '</button></div>';
    if (draft.url || draft.pic) h += '<div class="preview"><span class="pic">' + (draft.url ? '<img alt="" src="' + draft.url + '">' : jpicSvg(draft.pic)) + '</span><span class="lbl">' + esc(draft.label) + '</span></div>';
    h += '<button type="button" class="btn pri" data-act="saveCard" data-k="saveCard" style="margin-top:10px">' + I.plus + esc(t('saveCard')) + '</button></section>';
    // backup
    h += '<section class="card" aria-labelledby="sB"><h2 id="sB">' + esc(t('backup')) + '</h2><p>' + esc(t('backupHint')) + '</p><div class="row">' +
      '<button type="button" class="btn pri" data-act="export" data-k="export">' + I.down2 + esc(t('exportB')) + '</button>' +
      '<label class="btn" data-k="import">' + I.up2 + esc(t('importB')) + '<input class="sr" type="file" accept="application/json,.json" data-chg="import"></label></div>' +
      '<p style="margin-top:10px">' + esc(navigator.serviceWorker && navigator.serviceWorker.controller ? t('offline') : t('offlineNot')) + '</p></section>';
    // privacy, about, credits
    h += '<section class="card" aria-labelledby="sV" id="privacy"><h2 id="sV">' + esc(t('privacy')) + '</h2><p class="note">' + esc(t('privacyText')) + '</p>' +
      '<h2 style="margin-top:16px">' + esc(t('about')) + '</h2><p>' + esc(t('notTherapy')) + '</p>' +
      '<h2 style="margin-top:16px">' + esc(t('credits')) + '</h2><p>' + esc(t('creditsText')) + '</p>' +
      '<button type="button" class="btn danger" data-act="erase" data-k="erase">' + I.trash + esc(t('erase')) + '</button></section>';
    return h + '</div><p class="foot"><a href="../">Jadwali</a> · Auress Labs</p>';
  }

  // ---------------- render ----------------
  function apply() {
    root.lang = S.lang; root.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
    if (S.theme === 'auto') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', S.theme);
    root.classList.toggle('big', !!S.big); root.classList.toggle('still', !!S.still);
    var dark = S.theme === 'dark' || (S.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.querySelector('meta[name=theme-color]').content = dark ? '#121416' : '#F5F3EE';
    document.title = t('app') + ' · ' + t(ui.view || 'today');
    document.getElementById('skip').textContent = t('skip');
    document.getElementById('bname').textContent = t('app');
    document.querySelectorAll('#langs button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === S.lang); });
    document.getElementById('nav').setAttribute('aria-label', t('app'));
    document.getElementById('nav').innerHTML = VIEWS.map(function (k) { return '<a href="' + HASH[k] + '"' + (ui.view === k ? ' aria-current="page"' : '') + '>' + I[k] + '<span>' + esc(t(k)) + '</span></a>'; }).join('');
  }
  function render(keep) {
    var a = document.activeElement, fk = keep && a && a.getAttribute ? a.getAttribute('data-k') : null;
    apply();
    var m = document.getElementById('main');
    m.innerHTML = { today: vToday, ft: vFt, timer: vTimer, feel: vFeel, adults: vAdults }[ui.view]();
    hydrate(m);
    if (fk) { var el = m.querySelector('[data-k="' + fk + '"]'); if (el) { var f = el.matches('label') ? el.querySelector('input') : el; f.focus(); } else document.getElementById('h').focus(); }
  }
  function go() {
    var v = viewFromHash(), changed = v !== ui.view;
    if (changed) ui.edit = false;
    ui.view = v; render(false);
    if (changed && go.ready) { var h = document.getElementById('h'); h && h.focus({ preventScroll: true }); window.scrollTo(0, 0); }
    go.ready = true;
  }

  // ---------------- picker ----------------
  var dlg = document.getElementById('pick'), pickBack = null;
  function openPicker(cb, withNone) {
    ui.pickCb = cb; pickBack = document.activeElement;
    var sec = function (title, ids) { return ids.length ? '<p class="sec">' + esc(title) + '</p><div class="pgrid">' + ids.map(function (r) { var c = card(r); return '<button type="button" data-pick="' + esc(r) + '" data-k="pk-' + esc(r) + '">' + c.pic + '<span>' + esc(c.label) + '</span></button>'; }).join('') + '</div>' : ''; };
    var keys = function (g) { return Object.keys(P).filter(function (k) { return P[k].g === g; }); };
    document.getElementById('pickT').textContent = t('choose');
    document.getElementById('pickX').setAttribute('aria-label', t('close'));
    document.getElementById('pickB').innerHTML = (withNone ? '<div class="row" style="margin-bottom:6px"><button type="button" class="btn" data-pick="" data-k="pk-none">' + esc(t('none')) + '</button></div>' : '') +
      sec(t('myCards'), S.cards.map(function (c) { return 'u:' + c.id; })) + sec(t('routines'), keys('r')) + sec(t('needs'), keys('n')) + sec(t('feelings'), keys('f'));
    hydrate(dlg);
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    var first = dlg.querySelector('[data-pick]'); first && first.focus();
  }
  function closePicker() { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); }
  dlg.addEventListener('close', function () { if (pickBack && document.contains(pickBack)) pickBack.focus(); });
  dlg.addEventListener('click', function (e) {
    if (e.target === dlg || e.target.closest('#pickX')) { closePicker(); return; }
    var b = e.target.closest('[data-pick]'); if (!b) return;
    var cb = ui.pickCb; closePicker(); cb && cb(b.getAttribute('data-pick'));
  });

  // ---------------- actions ----------------
  function celebrate(li) {
    if (!li || calm()) return; var sp = li.querySelector('.sparkle'); if (!sp) return;
    sp.classList.remove('go'); void sp.getBoundingClientRect(); sp.classList.add('go');
  }
  var A = {
    say: function (el) { var li = el.closest('.step,.panel'); say(el.getAttribute('data-text'), el.querySelector('.pic') ? el.querySelector('.pic').outerHTML : ''); },
    sched: function (el) { S.cur = el.getAttribute('data-id'); save(); render(true); },
    editOn: function () { ui.edit = true; render(false); document.getElementById('h').focus(); },
    editOff: function () { ui.edit = false; render(false); document.getElementById('h').focus(); },
    tick: function (el) {
      var s = cur(), it = s.items.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; if (!it) return;
      it.d = !it.d; s.day = today(); save(); render(true);
      if (it.d) {
        celebrate(document.querySelector('[data-k="t-' + it.id + '"]').closest('li'));
        var c = card(it.c), all = s.items.every(function (x) { return x.d; });
        live(t('done') + ': ' + c.label + (all ? '. ' + t('allDone') : ''));
        if (S.speech && voiceFor(S.lang)) say(all ? t('allDone') + ' ' + t('wellDone') : t('wellDone'));
      }
    },
    resetDay: function () { var s = cur(); s.items.forEach(function (x) { x.d = false; }); s.day = null; save(); render(false); var f = document.querySelector('.tick'); f && f.focus(); },
    newSched: function () { var s = { id: uid(), k: null, name: t('newSched'), items: [] }; S.scheds.push(s); S.cur = s.id; save(); render(false); var i = document.getElementById('sn'); i.focus(); i.select(); },
    delSched: function () { var s = cur(); if (S.scheds.length < 2 || !confirm(t('delSchedQ', { x: sName(s) }))) return; S.scheds = S.scheds.filter(function (x) { return x !== s; }); S.cur = S.scheds[0].id; save(); render(false); document.getElementById('h').focus(); },
    addStep: function () { openPicker(function (r) { if (!r) return; var it = { id: uid(), c: r, d: false }; cur().items.push(it); save(); render(false); var b = document.querySelector('[data-k="rm-' + it.id + '"]'); b && b.focus(); live(t('addStep') + ': ' + card(r).label); }); },
    mv: function (el) {
      var it = cur().items, i = it.findIndex(function (x) { return x.id === el.getAttribute('data-id'); }), j = i + (+el.getAttribute('data-d'));
      if (i < 0 || j < 0 || j >= it.length) return; var x = it.splice(i, 1)[0]; it.splice(j, 0, x); save();
      var k = el.getAttribute('data-k'); render(false);
      var b = document.querySelector('[data-k="' + k + '"]'); if (!b || b.disabled) b = document.querySelector('[data-k="' + (k.slice(0, 2) === 'up' ? 'dn-' : 'up-') + x.id + '"]'); b && b.focus();
      live(card(x.c).label + ': ' + (j + 1) + '/' + it.length);
    },
    rm: function (el) {
      var it = cur().items, i = it.findIndex(function (x) { return x.id === el.getAttribute('data-id'); }); if (i < 0) return;
      var x = it.splice(i, 1)[0]; save(); render(false); live(t('remove') + ': ' + card(x.c).label);
      var nb = it[i] || it[i - 1]; var f = nb ? document.querySelector('[data-k="rm-' + nb.id + '"]') : document.querySelector('[data-k="addStep"]'); f && f.focus();
    },
    print: function () { doPrint(); },
    ftDone: function (el) {
      S.ft.d = !S.ft.d; save(); render(true);
      if (S.ft.d) { celebrate(document.querySelector('.panel')); var b = card(S.ft.b); live(t('then') + ': ' + b.label); if (S.speech && voiceFor(S.lang)) say(t('wellDone') + '. ' + t('then') + ' ' + b.say, b.pic); }
    },
    ftReset: function () { S.ft.d = false; save(); render(false); document.querySelector('[data-k="ftDone"]').focus(); },
    ftPick: function (el) { var w = el.getAttribute('data-w'); openPicker(function (r) { if (!r) return; S.ft[w] = r; if (w === 'a') S.ft.d = false; save(); render(false); var b = document.querySelector('[data-k="ft' + w.toUpperCase() + '"]'); b && b.focus(); }); },
    tGo: function () {
      var l = left(); if (l <= 0) return;
      TM.run = true; TM.fin = false; TM.end = Date.now() + l; TM.left = null;
      if (S.sound) { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume && actx.resume(); } catch (e) {} }
      try { navigator.wakeLock && navigator.wakeLock.request('screen').then(function (w) { TM.wl = w; }).catch(function () {}); } catch (e) {}
      clearInterval(TM.iv); TM.iv = setInterval(tUpdate, 250); render(true);
    },
    tPause: function () { TM.left = left(); TM.run = false; clearInterval(TM.iv); TM.iv = null; if (TM.wl) { try { TM.wl.release(); } catch (e) {} TM.wl = null; } render(true); },
    tReset: function () { TM.run = false; TM.left = null; TM.fin = false; clearInterval(TM.iv); TM.iv = null; render(true); },
    tSet: function (el) { S.timer.secs = +el.getAttribute('data-m') * 60; TM.left = null; TM.fin = false; save(); render(true); },
    tAdd: function (el) { S.timer.secs = Math.min(3600, Math.max(60, S.timer.secs + 60 * +el.getAttribute('data-m'))); TM.left = null; TM.fin = false; save(); render(true); },
    tPick: function () { openPicker(function (r) { S.timer.then = r || null; save(); render(false); document.querySelector('[data-k="tPick"]').focus(); }, true); },
    feel: function (el) { var id = el.getAttribute('data-id'); ui.feel = id; render(true); var c = card(id); say(c.say, c.pic); },
    lang: function (el) { S.lang = el.getAttribute('data-v'); save(); render(true); },
    g: function (el) { S.g = el.getAttribute('data-v'); save(); render(true); },
    theme: function (el) { S.theme = el.getAttribute('data-v'); save(); render(true); },
    tryVoice: function () { var c = card('happy'); say(c.say, c.pic); },
    draftPic: function () { openPicker(function (r) { if (!r || r.slice(0, 2) === 'u:') return; draft.pic = r; if (draft.url) URL.revokeObjectURL(draft.url); draft.url = null; draft.blob = null; if (!draft.label) draft.label = card(r).label; render(false); document.querySelector('[data-k="saveCard"]').focus(); }); },
    saveCard: function () {
      var lbl = (document.getElementById('cl').value || '').trim();
      if (!lbl) { toast(t('needLabel')); document.getElementById('cl').focus(); return; }
      if (!draft.blob && !draft.pic) { toast(t('needPic')); return; }
      var c = { id: uid(), label: lbl.slice(0, 60), pic: draft.pic, photo: null };
      var done = function () { S.cards.push(c); save(); if (draft.url) { urls[c.photo] = draft.url; } draft = { label: '', photo: null, blob: null, pic: null, url: null }; render(false); toast(t('saved')); document.querySelector('[data-k="saveCard"]').focus(); };
      try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
      if (draft.blob) { c.photo = uid(); c.pic = null; putPhoto(c.photo, draft.blob).then(done).catch(function () { toast(t('camErr')); }); } else done();
    },
    delCard: function (el) {
      var id = el.getAttribute('data-id'), c = S.cards.filter(function (x) { return x.id === id; })[0]; if (!c || !confirm(t('delCardQ', { x: c.label }))) return;
      S.cards = S.cards.filter(function (x) { return x !== c; });
      S.scheds.forEach(function (s) { s.items = s.items.filter(function (i) { return i.c !== 'u:' + id; }); });
      ['a', 'b'].forEach(function (w) { if (S.ft[w] === 'u:' + id) S.ft[w] = w === 'a' ? 'teeth' : 'tablet'; });
      if (S.timer.then === 'u:' + id) S.timer.then = null;
      if (c.photo) delPhoto(c.photo).catch(function () {});
      save(); render(false); document.querySelector('[data-k="saveCard"]').focus();
    },
    export: function () { doExport(); },
    erase: function () {
      if (!confirm(t('eraseQ'))) return;
      allPhotoIds().then(function (ids) { return Promise.all((ids || []).map(delPhoto)); }).catch(function () {}).then(function () {
        var lang = S.lang; try { localStorage.removeItem(KEY); } catch (e) {} if (draft.url) URL.revokeObjectURL(draft.url); draft = { label: '', photo: null, blob: null, pic: null, url: null }; A.tReset(); ui.feel = null; S = defaults(); S.lang = lang; save(); render(false); toast(t('erased')); document.getElementById('h').focus();
      });
    }
  };
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]'); if (!el || el.disabled || !A[el.getAttribute('data-act')]) return;
    if (el.closest('#langs')) { S.lang = el.getAttribute('data-v'); save(); render(true); return; }
    A[el.getAttribute('data-act')](el);
  });
  document.addEventListener('change', function (e) {
    var el = e.target, k = el.getAttribute && el.getAttribute('data-chg'); if (!k) return;
    if (k === 'rename') { var v = el.value.trim(); if (v) { var s = cur(); s.name = v.slice(0, 60); s.k = null; save(); document.getElementById('h').textContent = s.name; var chip = document.querySelector('[data-k="s-' + s.id + '"]'); chip && (chip.textContent = s.name); } }
    if (k === 'sw') { S[el.getAttribute('data-v')] = el.checked; save(); render(true); }
    if (k === 'draftLabel') { draft.label = el.value.slice(0, 60); }
    if (k === 'photo' && el.files && el.files[0]) {
      draft.label = (document.getElementById('cl').value || '').trim();
      shrink(el.files[0]).then(function (b) { if (draft.url) URL.revokeObjectURL(draft.url); draft.blob = b; draft.url = URL.createObjectURL(b); draft.pic = null; render(false); var i = document.getElementById('cl'); i.focus(); })
        .catch(function () { toast(t('camErr')); });
    }
    if (k === 'import' && el.files && el.files[0]) doImport(el.files[0]);
  });
  document.addEventListener('input', function (e) { if (e.target.getAttribute && e.target.getAttribute('data-chg') === 'draftLabel') draft.label = e.target.value.slice(0, 60); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && dlg.open) closePicker(); });

  // ---------------- print ----------------
  function doPrint() {
    var s = cur(), second = S.two ? (S.lang === 'en' ? 'ar' : 'en') : null, pr = document.getElementById('print');
    pr.setAttribute('dir', S.lang === 'ar' ? 'rtl' : 'ltr');
    pr.innerHTML = '<h1>' + esc(sName(s)) + '</h1><p class="who">' + esc(t('printName')) + ' ______________________</p><ol>' + s.items.map(function (x, i) {
      var c = card(x.c), c2 = second && x.c.slice(0, 2) !== 'u:' ? card(x.c, second) : null;
      return '<li><span class="no">' + (i + 1) + '</span><span class="box"></span>' + c.pic + '<span class="l1">' + esc(c.label) + '</span>' + (c2 ? '<span class="l2" lang="' + second + '" dir="' + (second === 'ar' ? 'rtl' : 'ltr') + '">' + esc(c2.label) + '</span>' : '') + '</li>';
    }).join('') + '</ol><p class="pf">' + esc(t('printFoot')) + '</p>';
    var imgs = [].slice.call(pr.querySelectorAll('img[data-ph]')); hydrate(pr);
    Promise.all(imgs.map(function (im) { return new Promise(function (ok) { if (im.complete && im.src) ok(); else { im.onload = im.onerror = ok; setTimeout(ok, 1500); } }); })).then(function () { window.print(); });
  }

  // ---------------- backup ----------------
  function b2d(b) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = no; r.readAsDataURL(b); }); }
  function doExport() {
    var ids = S.cards.map(function (c) { return c.photo; }).filter(Boolean), photos = {};
    Promise.all(ids.map(function (id) { return getPhoto(id).then(function (b) { return b ? b2d(b).then(function (d) { photos[id] = d; }) : null; }).catch(function () {}); })).then(function () {
      var data = JSON.stringify({ app: 'jadwali', v: 1, saved: new Date().toISOString(), state: S, photos: photos });
      var a = document.createElement('a'), u = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
      a.href = u; a.download = 'jadwali-backup-' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 4000); toast(t('saved'));
    });
  }
  function doImport(file) {
    if (file.size > 25e6) { toast(t('importBig')); return; }
    var r = new FileReader();
    r.onload = function () {
      var d; try { d = JSON.parse(r.result); } catch (e) { d = null; }
      if (!d || typeof d !== 'object' || d.app !== 'jadwali' || !d.state || typeof d.state !== 'object') { toast(t('importBad')); return; }
      if (!confirm(t('importQ'))) return;
      var ns = clean(d.state), ph = d.photos && typeof d.photos === 'object' ? d.photos : {}, need = {};
      ns.cards.forEach(function (c) { if (c.photo) need[c.photo] = 1; });
      // the new state is written first: if this device has no room, nothing has been changed yet
      try { localStorage.setItem(KEY, JSON.stringify(ns)); } catch (e) { toast(t('importBig')); return; }
      S = ns;
      allPhotoIds().then(function (ids) { return Promise.all((ids || []).map(delPhoto)); }).catch(function () {}).then(function () {
        return Promise.all(Object.keys(need).filter(function (k) { return typeof ph[k] === 'string' && ph[k].length < 4e6 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(ph[k]); }).map(function (k) {
          return fetch(ph[k]).then(function (x) { return x.blob(); }).then(function (b) { return putPhoto(k, b); }).catch(function () {});
        }));
      }).then(function () { render(false); toast(t('importOk')); document.getElementById('h').focus(); });
    };
    r.readAsText(file);
  }

  // ---------------- start ----------------
  document.getElementById('langs').innerHTML = [['ar', 'ع', 'العربية'], ['en', 'EN', 'English'], ['fr', 'FR', 'Français']].map(function (l) {
    return '<button type="button" data-act="lang" data-v="' + l[0] + '" lang="' + l[0] + '" aria-pressed="false">' + l[1] + '<span class="sr"> ' + l[2] + '</span></button>';
  }).join('');
  window.addEventListener('hashchange', go);
  matchMedia('(prefers-color-scheme: dark)').addEventListener && matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { apply(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && TM.run) tUpdate(); });
  go();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();
