/* Jawazi: an "about me" communication passport in Arabic, English and French, printed as a wallet card with a QR code.
   Everything stays on this device: passports and settings in localStorage, the photo in IndexedDB.
   The QR holds the passport after the # of a link (see jz.js); no server ever receives it. No analytics. The AuressLabs sign-in (shared/gate.js) only checks the session; a saved card opens without it. */
(function () {
  'use strict';
  var KEY = 'jawazi:v1', JZ = window.JZ, own = JZ.own, esc = JZ.esc, LIM = JZ.LIM, SEC = JZ.SEC, CH = JZ.CH;
  var MAXP = 10, root = document.documentElement;
  // QR limits. The wallet card prints the QR 40 mm wide, the A4 page about 55 mm (inside its 62 mm box), both with the 4-module quiet zone (app.css #print .fqr, .a4qr).
  // Card: version 16 is 81 modules + 8 = 89, so each dot is 0.45 mm; at version 18 on the old 33 mm QR (0.34 mm) most low-resolution
  // phones failed to decode it (AuressQA). A4: version 25 (125 modules) at 55 mm is 0.44 mm a dot.
  var Q = { easy: 14, card: 16, max: 25 };

  // ---------------- words ----------------
  var T = {
    en: {
      app: 'Jawazi', skip: 'Skip to content', home: 'My passports', settings: 'Settings', close: 'Close',
      newP: 'Make a passport', welcomeH: 'An “about me” passport for people who communicate differently',
      welcomeP: 'Fill it in once. Jawazi makes a wallet card with a QR code, so a nurse, a teacher or an officer who doesn’t know you can read in 30 seconds how to talk to you and what helps.',
      prom1: 'It stays on this phone. Nothing is sent to us.', prom2: 'You choose what the QR code shows. Contacts are left out unless you add them.', prom3: 'It is not a medical record or an ID. Only write what you are happy for a stranger to read.',
      show: 'Show to staff', qrPrint: 'QR and print', edit: 'Edit', del: 'Delete passport', delQ: 'Delete the passport for {n} from this phone? Cards you already printed keep working.', deleted: 'Passport deleted',
      checkBy: 'Check by {d}', checkOld: 'Time to check this passport', untitled: 'No name yet', full: 'You can keep up to 10 passports on this phone.',
      step: 'Step {n} of {t}', back: 'Back', next: 'Next', finish: 'Finish and see it', s1: 'My name and photo', s2: 'Languages I understand', s8: 'Contacts and other things to know',
      nameL: 'Name', callL: 'What should people call me? (optional)', photoL: 'Photo (optional)', photoP: 'The photo stays on this phone and on the printed card. It is never in the QR code.',
      takePhoto: 'Take or choose a photo', removePhoto: 'Remove photo', photoBad: 'This picture could not be opened.',
      pick: 'Tap everything that fits. The first ones you choose are shown first.', pickEasy: 'Tap the ones that are true.', chosen: '{n} chosen',
      moreL: 'Anything else? (optional)', strangers: 'Only write what you are happy for a stranger holding this card to read.', left: '{n} characters left',
      contactsL: 'Contacts (up to 3)', contactsP: 'Contacts are printed on the card and put in the QR code only if you choose so when you print.', cName: 'Name', cRel: 'Who is this?', cPhone: 'Phone number', addC: 'Add a contact', removeC: 'Remove this contact',
      notesL: 'Things staff should know (optional)', notesP: 'For example an allergy, or “I take medicine every day at 4 pm”. It is shown exactly as you write it.',
      diagL: 'My condition, in our words (optional)', diagP: 'Only if you want to. This is private health information: anyone who reads the card can see it. It stays out of the QR code unless you choose to add it.',
      chkL: 'When should Jawazi remind you to check it?', m3: 'In 3 months', m6: 'In 6 months', m12: 'In 12 months',
      seeAs: 'Language for staff', showHint: 'Turn the screen towards the person helping you.',
      prLang: 'Language of the printed card', qrShows: 'What the QR code shows', qrAlways: 'Always: the name and everything you chose or wrote in the 7 sections. Never the photo.',
      incC: 'Contacts', incN: 'Things staff should know', incD: 'My condition', readable: 'Anyone who scans the card can read everything in the QR code. It is not locked.',
      qrAlwaysText: 'Text only: the name, what to call you, the languages and your first choices in each section. Never the photo, and never what you wrote yourself.', textNoExtra: 'Contacts, things staff should know and the condition are never in a text-only QR code. These switches still decide what is printed on the card and the A4 page.',
      qrType: 'Kind of QR code', qLink: 'Link: opens the passport in Arabic, English or French (recommended)', qText: 'Text only: the key facts in one language, readable without internet',
      qEasy: 'Easy to scan.', qDense: 'Dense: after printing, test it with two different phones before you rely on it.', qBig: 'Too dense for a wallet card. It still fits on the A4 page, or shorten what you wrote.',
      qTooBig: 'Too long for a QR code. Shorten what you wrote, or choose “Text only”.', qTrim: 'To fit, the text QR code shows only the first {k} choices of each section.', qSize: 'QR size: {b} bytes, version {v} of 40.',
      printCard: 'Print wallet card', printA4: 'Print A4 page', saveQR: 'Save QR picture', qrSaved: 'QR picture saved', cardHow: 'Cut along the dashed line, fold in the middle, and keep it in a wallet or bag.', scanMe: 'Scan me: how to talk to me',
      langL: 'Language', theme: 'Look', tAuto: 'Like my phone', tLight: 'Light', tDark: 'Dark', ts: 'Text size', easy: 'Easy Read: bigger pictures, fewer words', still: 'No movement',
      privH: 'Privacy', privP: 'Your passports and photos stay on this phone, in this browser. Nothing is sent to Auress Labs. The QR code holds the passport inside the link, after the # sign: phones never send that part to a website.', privLink: 'Read the privacy notice',
      notMedH: 'What Jawazi is', notMedP: 'Jawazi helps people who don’t know you understand how to communicate with you. It is not a medical record or an ID, and no hospital, school or authority has checked or endorsed it.',
      erase: 'Delete everything on this device', eraseQ: 'Delete all passports and photos on this phone? Cards you already printed keep working.', erased: 'Everything was deleted',
      credits: 'Made by Auress Labs. QR codes by Kazuhiko Arase’s generator and compression by lz-string (pieroxy), both MIT licence.', saveFail: 'This phone’s storage is full, so the last change was not saved.'
    },
    ar: {
      app: 'جوازي', skip: 'انتقل إلى المحتوى', home: 'جوازاتي', settings: 'الإعدادات', close: 'إغلاق',
      newP: 'اصنع جوازًا', welcomeH: 'جواز «عنّي» للأشخاص الذين يتواصلون بطريقة مختلفة',
      welcomeP: 'املأه مرة واحدة. يصنع جوازي بطاقة للمحفظة فيها رمز QR، حتى يعرف الممرض أو المعلم أو الشرطي الذي لا يعرفك خلال 30 ثانية كيف يتكلم معك وما الذي يساعدك.',
      prom1: 'يبقى على هذا الهاتف. ولا يُرسل إلينا شيء.', prom2: 'أنت تختار ما يعرضه رمز QR. أرقام التواصل لا تُضاف إلا إذا اخترت ذلك.', prom3: 'ليس سجلًا طبيًا ولا بطاقة هوية. اكتب فقط ما لا تمانع أن يقرأه شخص غريب.',
      show: 'اعرضه للموظف', qrPrint: 'رمز QR والطباعة', edit: 'تعديل', del: 'حذف الجواز', delQ: 'حذف جواز {n} من هذا الهاتف؟ البطاقات التي طبعتها تبقى صالحة.', deleted: 'حُذف الجواز',
      checkBy: 'يُراجَع قبل {d}', checkOld: 'حان وقت مراجعة هذا الجواز', untitled: 'بدون اسم بعد', full: 'يمكنك حفظ 10 جوازات كحد أقصى على هذا الهاتف.',
      step: 'الخطوة {n} من {t}', back: 'رجوع', next: 'التالي', finish: 'إنهاء وعرض الجواز', s1: 'اسمي وصورتي', s2: 'اللغات التي أفهمها', s8: 'أرقام التواصل ومعلومات أخرى',
      nameL: 'الاسم', callL: 'بماذا يناديني الناس؟ (اختياري)', photoL: 'صورة (اختياري)', photoP: 'تبقى الصورة على هذا الهاتف وعلى البطاقة المطبوعة فقط، ولا تكون أبدًا داخل رمز QR.',
      takePhoto: 'التقط صورة أو اخترها', removePhoto: 'إزالة الصورة', photoBad: 'تعذّر فتح هذه الصورة.',
      pick: 'اضغط على كل ما ينطبق. ما تختاره أولًا يظهر أولًا.', pickEasy: 'اضغط على ما هو صحيح.', chosen: 'اخترت {n}',
      moreL: 'شيء آخر؟ (اختياري)', strangers: 'اكتب فقط ما لا تمانع أن يقرأه شخص غريب يحمل هذه البطاقة.', left: 'بقي {n} حرفًا',
      contactsL: 'أرقام التواصل (حتى 3)', contactsP: 'تُطبع أرقام التواصل على البطاقة وتُضاف إلى رمز QR فقط إذا اخترت ذلك عند الطباعة.', cName: 'الاسم', cRel: 'من هو؟', cPhone: 'رقم الهاتف', addC: 'أضف جهة اتصال', removeC: 'إزالة جهة الاتصال هذه',
      notesL: 'معلومات مهمة لمن يساعدني (اختياري)', notesP: 'مثلًا حساسية من دواء، أو «آخذ دوائي كل يوم الساعة 4 عصرًا». تظهر كما كتبتها تمامًا.',
      diagL: 'حالتي، بكلماتنا (اختياري)', diagP: 'فقط إذا أردت. هذه معلومات صحية خاصة، وكل من يقرأ البطاقة يستطيع رؤيتها. لا تُضاف إلى رمز QR إلا إذا اخترت ذلك.',
      chkL: 'متى يذكّرك جوازي بمراجعته؟', m3: 'بعد 3 أشهر', m6: 'بعد 6 أشهر', m12: 'بعد 12 شهرًا',
      seeAs: 'لغة الموظف', showHint: 'أدر الشاشة نحو الشخص الذي يساعدك.',
      prLang: 'لغة البطاقة المطبوعة', qrShows: 'ما يعرضه رمز QR', qrAlways: 'دائمًا: الاسم وكل ما اخترته أو كتبته في الأقسام السبعة. والصورة أبدًا لا.',
      incC: 'أرقام التواصل', incN: 'معلومات مهمة لمن يساعدني', incD: 'حالتي', readable: 'كل من يمسح البطاقة يستطيع قراءة كل ما في رمز QR، فهو غير مقفل.',
      qrAlwaysText: 'نص فقط: الاسم، وبماذا يناديك الناس، واللغات، وأول اختياراتك في كل قسم. والصورة أبدًا لا، ولا ما كتبته بنفسك.', textNoExtra: 'لا تكون أرقام التواصل والمعلومات المهمة والحالة أبدًا في رمز النص فقط. وما زالت هذه الخيارات تحدد ما يُطبع على البطاقة وصفحة A4.',
      qrType: 'نوع رمز QR', qLink: 'رابط: يفتح الجواز بالعربية أو الإنجليزية أو الفرنسية (مستحسن)', qText: 'نص فقط: أهم المعلومات بلغة واحدة، ويُقرأ بدون إنترنت',
      qEasy: 'سهل المسح.', qDense: 'كثيف: بعد الطباعة جرّبه بهاتفين مختلفين قبل أن تعتمد عليه.', qBig: 'كثيف جدًا لبطاقة المحفظة. ما زال يناسب صفحة A4، أو اختصر ما كتبته.',
      qTooBig: 'طويل جدًا على رمز QR. اختصر ما كتبته، أو اختر «نص فقط».', qTrim: 'ليتّسع، يعرض رمز النص أول {k} اختيارات فقط من كل قسم.', qSize: 'حجم الرمز: {b} بايت، الإصدار {v} من 40.',
      printCard: 'اطبع بطاقة المحفظة', printA4: 'اطبع صفحة A4', saveQR: 'احفظ صورة الرمز', qrSaved: 'حُفظت صورة الرمز', cardHow: 'قصّ على الخط المتقطع، واطوِها من المنتصف، واحفظها في المحفظة أو الحقيبة.', scanMe: 'امسحني: كيف تتكلم معي',
      langL: 'اللغة', theme: 'المظهر', tAuto: 'مثل هاتفي', tLight: 'فاتح', tDark: 'داكن', ts: 'حجم النص', easy: 'قراءة سهلة: صور أكبر وكلمات أقل', still: 'بدون حركة',
      privH: 'الخصوصية', privP: 'تبقى جوازاتك وصورك على هذا الهاتف، في هذا المتصفح. لا يُرسل شيء إلى Auress Labs. يحمل رمز QR الجواز داخل الرابط بعد علامة #، والهواتف لا ترسل هذا الجزء إلى أي موقع.', privLink: 'اقرأ إشعار الخصوصية',
      notMedH: 'ما هو جوازي', notMedP: 'يساعد جوازي من لا يعرفك على فهم طريقة التواصل معك. ليس سجلًا طبيًا ولا بطاقة هوية، ولم يراجعه أو يعتمده أي مستشفى أو مدرسة أو جهة رسمية.',
      erase: 'حذف كل شيء من هذا الجهاز', eraseQ: 'حذف كل الجوازات والصور من هذا الهاتف؟ البطاقات التي طبعتها تبقى صالحة.', erased: 'حُذف كل شيء',
      credits: 'من Auress Labs. رموز QR بمولّد Kazuhiko Arase والضغط بمكتبة lz-string (pieroxy)، وكلاهما برخصة MIT.', saveFail: 'مساحة التخزين في هذا الهاتف ممتلئة، فلم يُحفظ آخر تغيير.'
    },
    fr: {
      app: 'Jawazi', skip: 'Aller au contenu', home: 'Mes passeports', settings: 'Réglages', close: 'Fermer',
      newP: 'Créer un passeport', welcomeH: 'Un passeport « à propos de moi » pour les personnes qui communiquent autrement',
      welcomeP: 'Remplissez-le une fois. Jawazi crée une carte de portefeuille avec un QR code : une infirmière, un enseignant ou un agent qui ne vous connaît pas lit en 30 secondes comment vous parler et ce qui vous aide.',
      prom1: 'Il reste sur ce téléphone. Rien ne nous est envoyé.', prom2: 'Vous choisissez ce que montre le QR code. Les contacts n’y sont que si vous les ajoutez.', prom3: 'Ce n’est ni un dossier médical ni une pièce d’identité. N’écrivez que ce qu’un inconnu peut lire.',
      show: 'Montrer au personnel', qrPrint: 'QR code et impression', edit: 'Modifier', del: 'Supprimer le passeport', delQ: 'Supprimer le passeport de {n} de ce téléphone ? Les cartes déjà imprimées continuent de fonctionner.', deleted: 'Passeport supprimé',
      checkBy: 'À vérifier avant le {d}', checkOld: 'Il est temps de vérifier ce passeport', untitled: 'Sans nom pour l’instant', full: 'Vous pouvez garder jusqu’à 10 passeports sur ce téléphone.',
      step: 'Étape {n} sur {t}', back: 'Retour', next: 'Suivant', finish: 'Terminer et voir', s1: 'Mon nom et ma photo', s2: 'Les langues que je comprends', s8: 'Contacts et autres choses à savoir',
      nameL: 'Nom', callL: 'Comment m’appeler ? (facultatif)', photoL: 'Photo (facultatif)', photoP: 'La photo reste sur ce téléphone et sur la carte imprimée. Elle n’est jamais dans le QR code.',
      takePhoto: 'Prendre ou choisir une photo', removePhoto: 'Retirer la photo', photoBad: 'Impossible d’ouvrir cette image.',
      pick: 'Touchez tout ce qui convient. Les premiers choix s’affichent en premier.', pickEasy: 'Touchez ce qui est vrai.', chosen: '{n} choisis',
      moreL: 'Autre chose ? (facultatif)', strangers: 'N’écrivez que ce que vous acceptez qu’un inconnu qui tient cette carte puisse lire.', left: 'Encore {n} caractères',
      contactsL: 'Contacts (jusqu’à 3)', contactsP: 'Les contacts sont imprimés sur la carte et mis dans le QR code seulement si vous le choisissez à l’impression.', cName: 'Nom', cRel: 'Qui est-ce ?', cPhone: 'Numéro de téléphone', addC: 'Ajouter un contact', removeC: 'Retirer ce contact',
      notesL: 'À savoir pour le personnel (facultatif)', notesP: 'Par exemple une allergie, ou « je prends un médicament tous les jours à 16 h ». C’est affiché exactement comme vous l’écrivez.',
      diagL: 'Ma situation, avec nos mots (facultatif)', diagP: 'Seulement si vous le voulez. C’est une information de santé privée : toute personne qui lit la carte peut la voir. Elle n’est dans le QR code que si vous le choisissez.',
      chkL: 'Quand Jawazi doit-il vous rappeler de le vérifier ?', m3: 'Dans 3 mois', m6: 'Dans 6 mois', m12: 'Dans 12 mois',
      seeAs: 'Langue pour le personnel', showHint: 'Tournez l’écran vers la personne qui vous aide.',
      prLang: 'Langue de la carte imprimée', qrShows: 'Ce que montre le QR code', qrAlways: 'Toujours : le nom et tout ce que vous avez choisi ou écrit dans les 7 parties. Jamais la photo.',
      incC: 'Contacts', incN: 'À savoir pour le personnel', incD: 'Ma situation', readable: 'Toute personne qui scanne la carte peut lire tout ce qui est dans le QR code. Il n’est pas verrouillé.',
      qrAlwaysText: 'Texte seul : le nom, comment vous appeler, les langues et vos premiers choix dans chaque partie. Jamais la photo, ni ce que vous avez écrit vous-même.', textNoExtra: 'Les contacts, les choses à savoir et la situation ne sont jamais dans un QR code texte seul. Ces boutons décident toujours de ce qui est imprimé sur la carte et la page A4.',
      qrType: 'Type de QR code', qLink: 'Lien : ouvre le passeport en arabe, anglais ou français (recommandé)', qText: 'Texte seul : l’essentiel dans une langue, lisible sans internet',
      qEasy: 'Facile à scanner.', qDense: 'Dense : après l’impression, testez-le avec deux téléphones différents avant de compter dessus.', qBig: 'Trop dense pour une carte de portefeuille. Il tient encore sur la page A4, ou raccourcissez le texte.',
      qTooBig: 'Trop long pour un QR code. Raccourcissez le texte, ou choisissez « Texte seul ».', qTrim: 'Pour tenir, le QR code texte ne montre que les {k} premiers choix de chaque partie.', qSize: 'Taille du QR code : {b} octets, version {v} sur 40.',
      printCard: 'Imprimer la carte', printA4: 'Imprimer une page A4', saveQR: 'Enregistrer l’image du QR code', qrSaved: 'Image du QR code enregistrée', cardHow: 'Découpez le long des pointillés, pliez au milieu, et gardez-la dans un portefeuille ou un sac.', scanMe: 'Scannez-moi : comment me parler',
      langL: 'Langue', theme: 'Apparence', tAuto: 'Comme mon téléphone', tLight: 'Clair', tDark: 'Sombre', ts: 'Taille du texte', easy: 'Facile à lire : images plus grandes, moins de mots', still: 'Sans animation',
      privH: 'Confidentialité', privP: 'Vos passeports et photos restent sur ce téléphone, dans ce navigateur. Rien n’est envoyé à Auress Labs. Le QR code contient le passeport dans le lien, après le signe # : les téléphones n’envoient jamais cette partie à un site.', privLink: 'Lire la politique de confidentialité',
      notMedH: 'Ce qu’est Jawazi', notMedP: 'Jawazi aide les personnes qui ne vous connaissent pas à comprendre comment communiquer avec vous. Ce n’est ni un dossier médical ni une pièce d’identité, et aucun hôpital, aucune école ni aucune autorité ne l’a vérifié ou approuvé.',
      erase: 'Tout effacer sur cet appareil', eraseQ: 'Effacer tous les passeports et photos de ce téléphone ? Les cartes déjà imprimées continuent de fonctionner.', erased: 'Tout a été effacé',
      credits: 'Créé par Auress Labs. QR codes avec le générateur de Kazuhiko Arase et compression avec lz-string (pieroxy), tous deux sous licence MIT.', saveFail: 'La mémoire de ce téléphone est pleine : la dernière modification n’a pas été enregistrée.'
    }
  };
  var STEPS = 8;

  // ---------------- state ----------------
  var uid = function () { return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3); };
  var ID = /^[a-z0-9]{6,16}$/;
  function guessLang() {
    try { var q = new URLSearchParams(location.search).get('lang'); if (own(T, q)) return q; } catch (e) {}
    var n = (navigator.language || 'en').slice(0, 2).toLowerCase(); return own(T, n) ? n : 'ar';
  }
  function defaults() { return { v: 1, lang: guessLang(), theme: 'auto', ts: 1, still: false, easy: false, list: [] }; }
  function cleanOne(o) {
    var p = JZ.clean(o); p.id = o && typeof o.id === 'string' && ID.test(o.id) ? o.id : uid(); p.ph = !!(o && o.ph);
    var q = o && o.q && typeof o.q === 'object' ? o.q : {}; p.q = { c: !!q.c, n: !!q.n, d: !!q.d, text: !!q.text, pl: own(T, q.pl) ? q.pl : null };
    return p;
  }
  function load() {
    var s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    var d = defaults(); if (!s || typeof s !== 'object') return d;
    if (own(T, s.lang)) d.lang = s.lang; if (['auto', 'light', 'dark'].indexOf(s.theme) >= 0) d.theme = s.theme;
    if ([1, 1.5, 2].indexOf(s.ts) >= 0) d.ts = s.ts; d.still = !!s.still; d.easy = !!s.easy;
    d.list = (Array.isArray(s.list) ? s.list : []).slice(0, MAXP).map(cleanOne);
    return d;
  }
  var S = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch (e) { toast(t('saveFail')); return false; } }
  var byId = function (id) { return S.list.filter(function (p) { return p.id === id; })[0] || null; };
  var ui = { view: 'home', id: null, step: 1, rl: null };

  // ---------------- photo (IndexedDB, one per passport) ----------------
  var DBP = null, purl = {};
  function db() { if (!DBP) DBP = new Promise(function (ok, no) { var r = indexedDB.open('jawazi', 1); r.onupgradeneeded = function () { r.result.createObjectStore('photos'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; }); return DBP; }
  function tx(mode, fn) { return db().then(function (d) { return new Promise(function (ok, no) { var x = d.transaction('photos', mode), r = fn(x.objectStore('photos')); x.oncomplete = function () { ok(r && r.result); }; x.onerror = x.onabort = function () { no(x.error); }; }); }); }
  var putPh = function (id, b) { return tx('readwrite', function (st) { return st.put(b, id); }); };
  var getPh = function (id) { return tx('readonly', function (st) { return st.get(id); }); };
  var delPh = function (id) { if (purl[id]) { URL.revokeObjectURL(purl[id]); delete purl[id]; } return tx('readwrite', function (st) { return st.delete(id); }).catch(function () {}); };
  function photoUrl(id) { if (purl[id]) return Promise.resolve(purl[id]); return getPh(id).then(function (b) { if (b instanceof Blob) { purl[id] = URL.createObjectURL(b); return purl[id]; } return null; }).catch(function () { return null; }); }
  // fills <img data-ph="id"> once the photo is read
  function hydrate(scope) { [].slice.call(scope.querySelectorAll('img[data-ph]')).forEach(function (im) { photoUrl(im.getAttribute('data-ph')).then(function (u) { if (u) im.src = u; else im.hidden = true; }); }); }
  // a smaller copy, re-drawn on a canvas: this also drops hidden details such as the location
  function shrink(file) {
    return new Promise(function (ok, no) {
      if (!file || !/^image\//.test(file.type || '') || file.size > 20e6) { no(new Error('type')); return; }
      var u = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var m = 600, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, m / Math.max(w, h));
        if (!w || !h) { URL.revokeObjectURL(u); no(new Error('img')); return; }
        var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        c.toBlob(function (b) { b ? ok(b) : no(new Error('blob')); }, 'image/jpeg', 0.85);
      };
      img.onerror = function () { URL.revokeObjectURL(u); no(new Error('img')); };
      img.src = u;
    });
  }

  // ---------------- helpers ----------------
  function t(k, vars, lang) { var v = (T[lang || S.lang] || T.en)[k]; if (v == null) v = T.en[k]; v = String(v); if (vars) Object.keys(vars).forEach(function (x) { v = v.split('{' + x + '}').join(vars[x]); }); return v; }
  var dirOf = function (l) { return l === 'ar' ? 'rtl' : 'ltr'; };
  var pname = function (p) { return p.name || t('untitled'); };
  var addMonths = function (n) { var d = new Date(); d.setMonth(d.getMonth() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var I = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="11" r="2"/><path d="M5.5 16c.6-1.6 1.7-2.4 3-2.4s2.4.8 3 2.4M14 10h4M14 13.5h3"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>',
    show: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    qr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7h-2"/><path d="M7 14h10v7H7z"/></svg>',
    save: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M4 20h16"/></svg>',
    prev: '<svg class="flip" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    next: '<svg class="flip" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
  };
  var live = function (msg) { var l = document.getElementById('live'); l.textContent = ''; setTimeout(function () { l.textContent = msg; }, 60); };
  var tt;
  function toast(msg) { var el = document.getElementById('toast'); el.textContent = msg; el.hidden = false; clearTimeout(tt); tt = setTimeout(function () { el.hidden = true; }, 3200); live(msg); }
  var focusH = function () { var h = document.getElementById('h'); h && h.focus({ preventScroll: true }); };

  // ---------------- views ----------------
  function parseHash() {
    var h = (location.hash || '').replace(/^#/, ''), m;
    if (h === 'settings') return { view: 'settings' };
    if ((m = /^edit\/([a-z0-9]{6,16})(?:\/([1-8]))?$/.exec(h)) && byId(m[1])) return { view: 'edit', id: m[1], step: +(m[2] || 1) };
    if ((m = /^show\/([a-z0-9]{6,16})$/.exec(h)) && byId(m[1])) return { view: 'show', id: m[1] };
    return { view: 'home' };
  }
  function vHome() {
    var h = '<div class="hd"><h1 id="h" tabindex="-1">' + esc(t('home')) + '</h1></div>';
    if (!S.list.length) {
      h += '<section class="card welcome"><h2>' + esc(t('welcomeH')) + '</h2><p>' + esc(t('welcomeP')) + '</p><ul class="prom">' + ['prom1', 'prom2', 'prom3'].map(function (k, i) { return '<li><span class="em" aria-hidden="true">' + ['📱', '🔒', '📝'][i] + '</span><span>' + esc(t(k)) + '</span></li>'; }).join('') + '</ul>'
        + '<button type="button" class="btn pri big" data-act="new" data-k="new">' + I.plus + esc(t('newP')) + '</button></section>';
      return h;
    }
    var today = JZ.today();
    h += '<ul class="cards">' + S.list.map(function (p) {
      var old = p.chk && p.chk < today;
      return '<li class="pcard"><div class="who">' + (p.ph ? '<img class="av" data-ph="' + p.id + '" alt="">' : '<span class="av ini" aria-hidden="true">' + esc((p.name || '?').charAt(0)) + '</span>') + '<div><h2 dir="auto">' + esc(pname(p)) + '</h2>' + (p.chk ? '<p class="' + (old ? 'rev' : 'meta') + '">' + esc(old ? t('checkOld') : t('checkBy', { d: JZ.day(p.chk, S.lang) })) + '</p>' : '') + '</div></div>'
        + '<div class="acts"><a class="btn pri big" href="#show/' + p.id + '" data-k="s-' + p.id + '">' + I.show + esc(t('show')) + '</a><button type="button" class="btn" data-act="qr" data-id="' + p.id + '">' + I.qr + esc(t('qrPrint')) + '</button><a class="btn" href="#edit/' + p.id + '" data-k="e-' + p.id + '">' + I.edit + esc(t('edit')) + '</a></div></li>';
    }).join('') + '</ul>';
    if (S.list.length < MAXP) h += '<button type="button" class="btn" data-act="new" data-k="new">' + I.plus + esc(t('newP')) + '</button>';
    return h;
  }
  function counter(k, n, v) { return '<p class="small" id="cn-' + k + '">' + esc(t('left', { n: n - (v || '').length })) + '</p>'; }
  function chips(sec, sel) {
    return '<div class="chs' + (sec === 'lang' ? ' langs' : '') + '" role="group" aria-labelledby="h">' + Object.keys(CH[sec]).map(function (k) {
      var c = CH[sec][k], on = sel.indexOf(k) >= 0;
      return '<button type="button" class="ch" data-act="tog" data-sec="' + sec + '" data-v="' + k + '" data-k="ch-' + k + '" aria-pressed="' + on + '">' + (c.e ? '<span class="em" aria-hidden="true">' + c.e + '</span>' : '') + '<span class="tx">' + esc(c[S.lang]) + '</span><span class="tick" aria-hidden="true">' + I.check + '</span></button>';
    }).join('') + '</div>';
  }
  function vEdit() {
    var p = byId(ui.id), n = ui.step, sec = n >= 3 && n <= 7 ? SEC[n - 3] : null;
    var title = n === 1 ? t('s1') : n === 2 ? t('s2') : n === 8 ? t('s8') : sec[S.lang];
    var h = '<div class="stepbar"><p class="pno">' + esc(t('step', { n: n, t: STEPS })) + '</p><div class="bar" aria-hidden="true"><span style="width:' + Math.round(n / STEPS * 100) + '%"></span></div></div>';
    h += '<div class="hd"><h1 id="h" tabindex="-1">' + (sec ? '<span class="em" aria-hidden="true">' + sec.e + '</span> ' : '') + esc(title) + '</h1></div>';
    h += '<p class="pwho" dir="auto">' + esc(pname(p)) + '</p>';
    if (n === 1) {
      h += '<div class="card stack"><div class="field"><label for="f-name">' + esc(t('nameL')) + '</label><input type="text" id="f-name" data-f="name" maxlength="' + LIM.name + '" value="' + esc(p.name) + '" autocomplete="off" dir="auto"></div>'
        + '<div class="field"><label for="f-call">' + esc(t('callL')) + '</label><input type="text" id="f-call" data-f="call" maxlength="' + LIM.call + '" value="' + esc(p.call) + '" autocomplete="off" dir="auto"></div>'
        + '<div class="field"><p class="lab">' + esc(t('photoL')) + '</p><div class="phrow">' + (p.ph ? '<img class="av big" data-ph="' + p.id + '" alt="">' : '<span class="av big ini" aria-hidden="true">' + I.cam + '</span>') + '<div class="stack"><label class="btn" data-k="photo">' + I.cam + esc(t('takePhoto')) + '<input type="file" accept="image/*" class="sr" data-act="photo"></label>' + (p.ph ? '<button type="button" class="btn danger" data-act="unphoto">' + I.trash + esc(t('removePhoto')) + '</button>' : '') + '</div></div><p class="small">' + esc(t('photoP')) + '</p></div></div>';
    } else if (n === 2) {
      h += '<p class="hint">' + esc(t(S.easy ? 'pickEasy' : 'pick')) + '</p>' + chips('lang', p.lang);
    } else if (sec) {
      h += '<p class="hint">' + esc(t(S.easy ? 'pickEasy' : 'pick')) + '</p>' + chips(sec.k, p.ch[sec.k]) + '<p class="small" id="nsel">' + esc(t('chosen', { n: p.ch[sec.k].length })) + '</p>';
      h += '<div class="card field more"><label for="f-tx">' + esc(t('moreL')) + '</label><textarea id="f-tx" data-f="tx" data-sec="' + sec.k + '" rows="3" maxlength="' + LIM.text + '" dir="auto" aria-describedby="cn-tx st">' + esc(p.tx[sec.k]) + '</textarea>' + counter('tx', LIM.text, p.tx[sec.k]) + '<p class="small warn" id="st">' + esc(t('strangers')) + '</p></div>';
    } else {
      h += '<section class="card stack"><h2>' + esc(t('contactsL')) + '</h2><p class="small">' + esc(t('contactsP')) + '</p>' + p.contacts.map(function (c, i) {
        return '<fieldset class="ct"><legend class="sr">' + esc(t('contactsL')) + ' ' + (i + 1) + '</legend><div class="field"><label for="c-n' + i + '">' + esc(t('cName')) + '</label><input type="text" id="c-n' + i + '" data-c="n" data-i="' + i + '" maxlength="' + LIM.cname + '" value="' + esc(c.n) + '" dir="auto" autocomplete="off"></div>'
          + '<div class="field"><label for="c-r' + i + '">' + esc(t('cRel')) + '</label><select id="c-r' + i + '" data-c="r" data-i="' + i + '">' + Object.keys(JZ.REL).map(function (r) { return '<option value="' + r + '"' + (c.r === r ? ' selected' : '') + '>' + esc(JZ.REL[r][S.lang]) + '</option>'; }).join('') + '</select></div>'
          + '<div class="field"><label for="c-p' + i + '">' + esc(t('cPhone')) + '</label><input type="tel" id="c-p' + i + '" data-c="p" data-i="' + i + '" maxlength="' + LIM.phone + '" value="' + esc(c.p) + '" dir="ltr" inputmode="tel" autocomplete="off"></div>'
          + '<button type="button" class="btn danger" data-act="rmc" data-i="' + i + '">' + I.trash + esc(t('removeC')) + '</button></fieldset>';
      }).join('') + (p.contacts.length < 3 ? '<button type="button" class="btn" data-act="addc" data-k="addc">' + I.plus + esc(t('addC')) + '</button>' : '') + '</section>';
      h += '<div class="card field"><label for="f-notes">' + esc(t('notesL')) + '</label><p class="small" id="nh">' + esc(t('notesP')) + '</p><textarea id="f-notes" data-f="notes" rows="3" maxlength="' + LIM.notes + '" dir="auto" aria-describedby="nh cn-notes">' + esc(p.notes) + '</textarea>' + counter('notes', LIM.notes, p.notes) + '</div>';
      h += '<div class="card field warnbox"><label for="f-diag">' + esc(t('diagL')) + '</label><p class="small" id="dh">' + esc(t('diagP')) + '</p><textarea id="f-diag" data-f="diag" rows="2" maxlength="' + LIM.diag + '" dir="auto" aria-describedby="dh cn-diag">' + esc(p.diag) + '</textarea>' + counter('diag', LIM.diag, p.diag) + '</div>';
      h += '<fieldset class="card radios"><legend>' + esc(t('chkL')) + '</legend>' + [3, 6, 12].map(function (m) { var v = addMonths(m); return '<label><input type="radio" name="chk" value="' + m + '" data-act="chk"' + (p.chk === v ? ' checked' : '') + '><span>' + esc(t('m' + m)) + ' · ' + esc(JZ.day(v, S.lang)) + '</span></label>'; }).join('') + '</fieldset>';
    }
    h += '<div class="stepnav">' + (n > 1 ? '<a class="btn big" href="#edit/' + p.id + '/' + (n - 1) + '" data-k="back">' + I.prev + esc(t('back')) + '</a>' : '<a class="btn big" href="#home" data-k="back">' + I.prev + esc(t('home')) + '</a>')
      + (n < STEPS ? '<a class="btn pri big" href="#edit/' + p.id + '/' + (n + 1) + '" data-k="next">' + esc(t('next')) + I.next + '</a>' : '<a class="btn pri big" href="#show/' + p.id + '" data-k="next">' + esc(t('finish')) + I.next + '</a>') + '</div>';
    if (n === STEPS) h += '<div class="row sep"><button type="button" class="btn danger" data-act="del" data-id="' + p.id + '">' + I.trash + esc(t('del')) + '</button></div>';
    return h;
  }
  function vShow() {
    var p = byId(ui.id), rl = ui.rl || S.lang;
    var h = '<div class="showbar"><a class="btn" href="#home" data-k="close">' + I.x + esc(t('close')) + '</a><div class="seg" role="group" aria-label="' + esc(t('seeAs')) + '">' + JZ.LANGS.map(function (l) { return '<button type="button" class="chip" data-act="rl" data-v="' + l + '" lang="' + l + '" aria-pressed="' + (rl === l) + '">' + { ar: 'العربية', en: 'English', fr: 'Français' }[l] + '</button>'; }).join('') + '</div></div>';
    h += '<p class="hint showhint">' + esc(t('showHint')) + '</p>';
    h += '<div class="big">' + JZ.card(p, rl, { photo: '' }) + '</div>';
    h += '<div class="row end2"><button type="button" class="btn" data-act="qr" data-id="' + p.id + '">' + I.qr + esc(t('qrPrint')) + '</button><a class="btn" href="#edit/' + p.id + '">' + I.edit + esc(t('edit')) + '</a></div>';
    return h;
  }
  function seg(name, opts, cur) { return '<div class="seg" role="group" aria-label="' + esc(t(name)) + '">' + opts.map(function (o) { return '<button type="button" class="chip" data-act="set" data-n="' + name + '" data-v="' + o[0] + '" data-k="set-' + name + '-' + o[0] + '" aria-pressed="' + (String(cur) === String(o[0])) + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>'; }
  function vSettings() {
    return '<div class="hd"><h1 id="h" tabindex="-1">' + esc(t('settings')) + '</h1></div><div class="set">'
      + '<section class="card"><h2>' + esc(t('langL')) + '</h2>' + seg('langL', [['ar', 'العربية'], ['en', 'English'], ['fr', 'Français']], S.lang) + '</section>'
      + '<section class="card"><h2>' + esc(t('theme')) + '</h2>' + seg('theme', [['auto', t('tAuto')], ['light', t('tLight')], ['dark', t('tDark')]], S.theme)
      + '<h2 class="h2b">' + esc(t('ts')) + '</h2>' + seg('ts', [[1, '100%'], [1.5, '150%'], [2, '200%']], S.ts)
      + '<label class="switch"><span>' + esc(t('easy')) + '</span><input type="checkbox" data-act="easy"' + (S.easy ? ' checked' : '') + '></label><label class="switch"><span>' + esc(t('still')) + '</span><input type="checkbox" data-act="still"' + (S.still ? ' checked' : '') + '></label></section>'
      + '<section class="card"><h2>' + esc(t('privH')) + '</h2><p>' + esc(t('privP')) + '</p><p><a href="/privacy/jawazi/' + (S.lang === 'en' ? '' : '?lang=' + S.lang) + '" class="lk">' + esc(t('privLink')) + '</a></p></section>'
      + '<section class="card"><h2>' + esc(t('notMedH')) + '</h2><p class="note">' + esc(t('notMedP')) + '</p></section>'
      + '<section class="card"><button type="button" class="btn danger" data-act="erase">' + I.trash + esc(t('erase')) + '</button><p class="small cr">' + esc(t('credits')) + '</p></section></div>';
  }

  // ---------------- render ----------------
  function apply() {
    root.lang = S.lang; root.dir = dirOf(S.lang);
    if (S.theme === 'auto') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', S.theme);
    root.classList.toggle('ts15', S.ts === 1.5); root.classList.toggle('ts2', S.ts === 2); root.classList.toggle('still', S.still); root.classList.toggle('easy', S.easy);
    root.classList.toggle('showing', ui.view === 'show');
    var dark = S.theme === 'dark' || (S.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.querySelector('meta[name=theme-color]').content = dark ? '#121518' : '#F6F3EF';
    var p = ui.id && byId(ui.id);
    document.title = t('app') + ' · ' + (ui.view === 'settings' ? t('settings') : p ? pname(p) : t('home'));
    document.getElementById('skip').textContent = t('skip'); document.getElementById('bname').textContent = t('app');
    document.querySelectorAll('#langs button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === S.lang); });
    var nav = document.getElementById('nav'), cur = ui.view === 'settings' ? 'settings' : 'home';
    nav.setAttribute('aria-label', t('app')); nav.hidden = ui.view === 'show';
    nav.innerHTML = ['home', 'settings'].map(function (k) { return '<a href="#' + k + '"' + (cur === k ? ' aria-current="page"' : '') + '>' + I[k] + '<span>' + esc(t(k)) + '</span></a>'; }).join('');
  }
  function render(keep) {
    var a = document.activeElement, fk = keep && a && a.getAttribute ? a.getAttribute('data-k') : null;
    apply();
    var m = document.getElementById('main');
    m.innerHTML = { home: vHome, edit: vEdit, show: vShow, settings: vSettings }[ui.view]();
    if (ui.view === 'show') { var p = byId(ui.id); if (p && p.ph) { var hd = m.querySelector('.pph'); if (hd) { var im = document.createElement('img'); im.className = 'ppimg'; im.alt = ''; im.setAttribute('data-ph', p.id); hd.insertBefore(im, hd.firstChild); } } }
    hydrate(m);
    if (fk) { var el = m.querySelector('[data-k="' + fk + '"]'); if (el) (el.matches('label') ? el.querySelector('input') : el).focus(); else focusH(); }
  }
  function go() {
    var r = parseHash(), changed = r.view !== ui.view || r.id !== ui.id || r.step !== ui.step, prev = ui.view, prevId = ui.id;
    if (changed) closeDlg();
    if (r.view === 'show' && (prev !== 'show' || r.id !== prevId)) ui.rl = S.lang;
    ui.view = r.view; ui.id = r.id || null; ui.step = r.step || 1;
    render(false);
    if (changed && go.ready) {
      window.scrollTo(0, 0);
      if (r.view === 'home' && prevId && (prev === 'show' || prev === 'edit')) { var el = document.querySelector('[data-k="' + (prev === 'show' ? 's-' : 'e-') + prevId + '"]'); el ? el.focus() : focusH(); }
      else focusH();
    }
    go.ready = true;
  }

  // ---------------- dialog ----------------
  var dlg = document.getElementById('dlg'), dlgBack = null;
  function openDlg(title, body) {
    dlgBack = document.activeElement;
    document.getElementById('dlgT').textContent = title; document.getElementById('dlgX').setAttribute('aria-label', t('close'));
    document.getElementById('dlgB').innerHTML = body;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    var f = dlg.querySelector('.body input[type=radio]:checked') || dlg.querySelector('.body input, .body button'); f && f.focus();
  }
  function closeDlg() { if (!dlg.open) return; if (dlg.close) dlg.close(); else { dlg.removeAttribute('open'); onDlgClose(); } }
  function onDlgClose() { qrState = null; if (dlgBack && document.contains(dlgBack)) dlgBack.focus(); else focusH(); }
  dlg.addEventListener('close', onDlgClose);
  dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('#dlgX')) closeDlg(); });

  // ---------------- QR and print ----------------
  var qrState = null;
  // what goes into the QR: a link (all sections, any language) or plain text (key facts, one language, trimmed to fit)
  function buildQR(p) {
    var q = p.q, pl = q.pl || S.lang, opt = { contacts: q.c, notes: q.n, diag: q.d };
    if (!q.text) { var l = JZ.link(p, opt), r = JZ.qr(l); return { text: l, r: r, kind: 'link', keep: 0 }; }
    for (var k = 12; k >= 1; k--) { var s = JZ.plain(p, pl, k), rr = JZ.qr(s); if (rr && rr.ver <= Q.card) return { text: s, r: rr, kind: 'text', keep: k, trimmed: k < 12 && SEC.some(function (x) { return p.ch[x.k].length > k; }) }; }
    var s1 = JZ.plain(p, pl, 1); return { text: s1, r: JZ.qr(s1), kind: 'text', keep: 1, trimmed: true };
  }
  function qrLevel(b) { var v = b.r ? b.r.ver : 99; return v <= Q.easy ? 'easy' : v <= Q.card ? 'dense' : v <= Q.max ? 'big' : 'too'; }
  function qrBody(p) {
    var b = buildQR(p), lv = qrLevel(b), pl = p.q.pl || S.lang; qrState = { id: p.id, b: b, lv: lv };
    var cb = function (k, label) { return '<label class="switch"><span>' + esc(label) + '</span><input type="checkbox" data-q="' + k + '"' + (p.q[k] ? ' checked' : '') + '></label>'; };
    var h = '<fieldset class="radios"><legend>' + esc(t('prLang')) + '</legend>' + JZ.LANGS.map(function (l) { return '<label><input type="radio" name="pl" value="' + l + '" data-q="pl"' + (pl === l ? ' checked' : '') + '><span lang="' + l + '">' + { ar: 'العربية', en: 'English', fr: 'Français' }[l] + '</span></label>'; }).join('') + '</fieldset>';
    var extra = (p.contacts.length ? cb('c', t('incC')) : '') + (p.notes ? cb('n', t('incN')) : '') + (p.diag ? cb('d', t('incD')) : '');
    // a text-only QR never carries contacts, notes or the condition (JZ.plain); the switches still choose what is printed
    h += '<h3 class="h3">' + esc(t('qrShows')) + '</h3><p class="small">' + esc(t(p.q.text ? 'qrAlwaysText' : 'qrAlways')) + '</p>' + extra + (p.q.text && extra ? '<p class="small" id="qnx">' + esc(t('textNoExtra')) + '</p>' : '');
    h += '<p class="note warnbox">' + esc(t('readable')) + '</p>';
    h += '<fieldset class="radios"><legend>' + esc(t('qrType')) + '</legend><label><input type="radio" name="qt" value="0" data-q="text"' + (!p.q.text ? ' checked' : '') + '><span>' + esc(t('qLink')) + '</span></label><label><input type="radio" name="qt" value="1" data-q="text"' + (p.q.text ? ' checked' : '') + '><span>' + esc(t('qText')) + '</span></label></fieldset>';
    h += '<div class="qrbox lv-' + lv + '">' + (b.r && lv !== 'too' ? '<div class="qrimg" role="img" aria-label="QR">' + b.r.svg.replace('role="img"', 'aria-hidden="true"') + '</div>' : '') + '<div><p class="qlv"><b>' + esc(t({ easy: 'qEasy', dense: 'qDense', big: 'qBig', too: 'qTooBig' }[lv])) + '</b></p>' + (b.r ? '<p class="small">' + esc(t('qSize', { b: b.r.bytes, v: b.r.ver })) + '</p>' : '') + (b.trimmed ? '<p class="small warn">' + esc(t('qTrim', { k: b.keep })) + '</p>' : '') + '</div></div>';
    h += '<div class="row end"><button type="button" class="btn pri" data-pr="card"' + (lv === 'easy' || lv === 'dense' ? '' : ' disabled') + '>' + I.print + esc(t('printCard')) + '</button><button type="button" class="btn" data-pr="a4"' + (lv === 'too' ? ' disabled' : '') + '>' + I.print + esc(t('printA4')) + '</button><button type="button" class="btn" data-pr="png"' + (lv === 'too' ? ' disabled' : '') + '>' + I.save + esc(t('saveQR')) + '</button></div>';
    return h;
  }
  function openQR(id) { var p = byId(id); if (!p) return; openDlg(t('qrPrint'), '<div id="qrb">' + qrBody(p) + '</div>'); }
  dlg.addEventListener('change', function (e) {
    var el = e.target, k = el.getAttribute('data-q'); if (!k || !qrState) return;
    var p = byId(qrState.id); if (!p) return;
    if (k === 'pl') p.q.pl = el.value; else if (k === 'text') p.q.text = el.value === '1'; else p.q[k] = el.checked;
    save();
    var box = document.getElementById('qrb'), key = k === 'pl' || k === 'text' ? '[data-q="' + k + '"][value="' + el.value + '"]' : '[data-q="' + k + '"]';
    box.innerHTML = qrBody(p); var f = box.querySelector(key); f && f.focus();
    live(t({ easy: 'qEasy', dense: 'qDense', big: 'qBig', too: 'qTooBig' }[qrState.lv]));
  });
  dlg.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pr]'); if (!b || b.disabled || !qrState) return;
    var p = byId(qrState.id), kind = b.getAttribute('data-pr');
    if (kind === 'png') savePng(qrState.b, p); else doPrint(p, qrState.b, kind);
  });
  function savePng(b, p) {
    var n = b.r.n + 8, px = Math.max(4, Math.floor(1200 / n)), c = document.createElement('canvas'); c.width = c.height = n * px;
    var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000';
    var m = /d="([^"]+)"/.exec(b.r.svg.split('<path ')[1] || ''); var re = /M(\d+) (\d+)h1v1h-1z/g, mm;
    while (m && (mm = re.exec(m[1]))) x.fillRect(+mm[1] * px, +mm[2] * px, px, px);
    c.toBlob(function (bl) { if (!bl) return; var a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = 'jawazi-' + (p.name || 'qr').replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 30) + '.png'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000); toast(t('qrSaved')); }, 'image/png');
  }
  function doPrint(p, b, kind) {
    var pr = document.getElementById('print'), pl = p.q.pl || S.lang, tl = function (k, v) { return t(k, v, pl); };
    document.getElementById('pstyle').textContent = '@media print{@page{size:A4 portrait;margin:10mm}}';
    pr.className = 'p-' + kind; pr.setAttribute('dir', dirOf(pl)); pr.setAttribute('lang', pl);
    var ph = p.ph ? '<img class="pimg" data-ph="' + p.id + '" alt="">' : '';
    var keyLines = SEC.slice(0, 3).map(function (s) { var l = p.ch[s.k].slice(0, 2); return l.length ? '<li><b>' + esc(s.k === 'ups' ? JZ.W[pl].avoid : s[pl]) + ':</b> ' + l.map(function (x) { return esc(JZ.lab(x, pl)); }).join(' · ') + '</li>' : ''; }).join('');
    var h;
    if (kind === 'card') {
      var cts = p.q.c ? p.contacts.filter(function (c) { return c.p; }).slice(0, 2).map(function (c) { return '<li><b dir="auto">' + esc(c.n || JZ.REL[c.r][pl]) + '</b> <span dir="ltr">' + esc(c.p) + '</span></li>'; }).join('') : '';
      h = '<p class="how">' + esc(tl('cardHow')) + '</p><div class="wc"><div class="face front"><div class="fhead"><span>' + esc(JZ.W[pl].about) + '</span><span class="brand2">' + esc(tl('app')) + '</span></div><div class="fbody"><div class="fwho">' + ph + '<p class="fname" dir="auto">' + esc(p.name) + '</p>' + (p.call ? '<p class="fcall" dir="auto">' + esc(p.call) + '</p>' : '') + '<p class="fscan">' + esc(b.kind === 'link' ? tl('scanMe') : JZ.W[pl].first) + '</p></div><div class="fqr">' + b.r.svg + '</div></div></div>'
        + '<div class="face back"><p class="bh">' + esc(JZ.W[pl].first) + '</p><ul class="bl">' + keyLines + '</ul>' + (cts ? '<p class="bh">' + esc(JZ.W[pl].contacts) + '</p><ul class="bl">' + cts + '</ul>' : '') + (p.chk ? '<p class="bchk">' + esc(tl('checkBy', { d: JZ.day(p.chk, pl) })) + '</p>' : '') + '</div></div>';
    } else {
      var pp = { name: p.name, call: p.call, w: p.w, lang: p.lang, ch: p.ch, tx: p.tx, contacts: p.q.c ? p.contacts : [], notes: p.q.n ? p.notes : '', diag: p.q.d ? p.diag : '', upd: p.upd, chk: p.chk };
      h = '<div class="a4"><div class="a4main">' + JZ.card(pp, pl, {}) + '</div><aside class="a4qr">' + b.r.svg + '<p>' + esc(b.kind === 'link' ? tl('scanMe') : JZ.W[pl].first) + '</p></aside></div>';
    }
    pr.innerHTML = h;
    if (kind === 'a4' && p.ph) { var hd = pr.querySelector('.pph'); if (hd) hd.insertAdjacentHTML('afterbegin', ph.replace('pimg', 'pimg ppimg')); }
    var imgs = [].slice.call(pr.querySelectorAll('img[data-ph]')); hydrate(pr);
    Promise.all(imgs.map(function (im) { return new Promise(function (ok) { if (im.complete && im.naturalWidth) ok(); else { im.onload = im.onerror = ok; setTimeout(ok, 1500); } }); })).then(function () { window.print(); });
  }

  // ---------------- actions ----------------
  var cur = function () { return byId(ui.id); };
  function touch(p) { p.upd = JZ.today(); save(); }
  function newP() {
    if (S.list.length >= MAXP) { toast(t('full')); return; }
    var p = cleanOne({ w: S.lang, chk: addMonths(6), upd: JZ.today() }); S.list.push(p); save(); location.hash = '#edit/' + p.id + '/1';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b || b.disabled || dlg.contains(b) && !b.closest('#dlgB')) return;
    var a = b.getAttribute('data-act'), p = cur();
    if (a === 'lang') { S.lang = b.dataset.v; save(); render(true); return; }
    if (a === 'new') { newP(); return; }
    if (a === 'qr') { openQR(b.dataset.id); return; }
    if (a === 'rl') { ui.rl = b.dataset.v; render(true); live(b.textContent); return; }
    if (a === 'set') {
      var n = b.dataset.n, v = b.dataset.v;
      if (n === 'langL') S.lang = v; else if (n === 'theme') S.theme = v; else if (n === 'ts') S.ts = +v;
      save(); render(true); return;
    }
    if (a === 'erase') {
      if (!confirm(t('eraseQ'))) return;
      S.list.forEach(function (x) { delPh(x.id); }); S.list = []; save(); toast(t('erased')); render(false); focusH(); return;
    }
    if (a === 'del') {
      var d = byId(b.dataset.id); if (!d || !confirm(t('delQ', { n: pname(d) }))) return;
      delPh(d.id); S.list = S.list.filter(function (x) { return x !== d; }); save(); toast(t('deleted')); location.hash = '#home'; return;
    }
    if (!p) return;
    if (a === 'tog') {
      var sec = b.dataset.sec, k = b.dataset.v, arr = sec === 'lang' ? p.lang : p.ch[sec], i = arr.indexOf(k);
      if (i >= 0) arr.splice(i, 1); else arr.push(k);
      b.setAttribute('aria-pressed', i < 0); touch(p);
      var ns = document.getElementById('nsel'); if (ns) ns.textContent = t('chosen', { n: arr.length });
      return;
    }
    if (a === 'addc') { if (p.contacts.length < 3) { p.contacts.push({ n: '', r: 'm', p: '' }); touch(p); render(false); var f = document.getElementById('c-n' + (p.contacts.length - 1)); f && f.focus(); } return; }
    if (a === 'rmc') { p.contacts.splice(+b.dataset.i, 1); touch(p); render(false); focusK('addc') || focusH(); return; }
    if (a === 'unphoto') { delPh(p.id); p.ph = false; touch(p); render(false); focusK('photo'); return; }
  });
  var focusK = function (k) { var el = document.querySelector('[data-k="' + k + '"]'); if (el) { (el.matches('label') ? el.querySelector('input') : el).focus(); return true; } return false; };
  document.getElementById('main').addEventListener('input', function (e) {
    var el = e.target, p = cur(); if (!p) return;
    var f = el.getAttribute('data-f'), c = el.getAttribute('data-c');
    if (f === 'name') p.name = JZ.str(el.value, LIM.name);
    else if (f === 'call') p.call = JZ.str(el.value, LIM.call);
    else if (f === 'tx') { p.tx[el.dataset.sec] = JZ.text(el.value, LIM.text); upd('tx', LIM.text, el.value); }
    else if (f === 'notes') { p.notes = JZ.text(el.value, LIM.notes); upd('notes', LIM.notes, el.value); }
    else if (f === 'diag') { p.diag = JZ.text(el.value, LIM.diag); upd('diag', LIM.diag, el.value); }
    else if (c) { var q = p.contacts[+el.dataset.i]; if (!q) return; if (c === 'n') q.n = JZ.str(el.value, LIM.cname); else if (c === 'p') q.p = JZ.phone(el.value); }
    else return;
    // p.w is the language the free text was written in (the reader's "Written in …" line): only those fields set it
    if (f === 'tx' || f === 'notes' || f === 'diag') p.w = S.lang;
    touch(p);
  });
  function upd(k, n, v) { var c = document.getElementById('cn-' + k); if (c) c.textContent = t('left', { n: n - v.length }); }
  document.addEventListener('change', function (e) {
    var el = e.target, a = el.getAttribute('data-act'), p = cur();
    if (a === 'easy') { S.easy = el.checked; save(); apply(); return; }
    if (a === 'still') { S.still = el.checked; save(); apply(); return; }
    if (!p) return;
    if (el.getAttribute('data-c') === 'r') { var q = p.contacts[+el.dataset.i]; if (q && own(JZ.REL, el.value)) { q.r = el.value; touch(p); } return; }
    if (a === 'chk') { p.chk = addMonths(+el.value); touch(p); return; }
    if (a === 'photo') {
      var file = el.files && el.files[0]; el.value = ''; if (!file) return;
      shrink(file).then(function (bl) { return delPh(p.id).then(function () { return putPh(p.id, bl); }); }).then(function () { p.ph = true; touch(p); render(false); focusK('photo'); })
        .catch(function () { toast(t('photoBad')); });
    }
  });

  // ---------------- start ----------------
  document.getElementById('langs').innerHTML = [['ar', 'ع', 'العربية'], ['en', 'EN', 'English'], ['fr', 'FR', 'Français']].map(function (l) {
    return '<button type="button" data-act="lang" data-v="' + l[0] + '" lang="' + l[0] + '" aria-pressed="false">' + l[1] + '<span class="sr"> ' + l[2] + '</span></button>';
  }).join('');
  window.addEventListener('hashchange', go);
  matchMedia('(prefers-color-scheme: dark)').addEventListener && matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { apply(); });
  go();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) navigator.serviceWorker.register('sw.js').catch(function () {});
})();
