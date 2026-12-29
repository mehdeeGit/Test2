/* Jawazi: shared by the app and the reader page (v/).
   - CH: every tap-to-choose answer, pre-translated, with a short code that never changes (codes go into printed QR cards,
     so a code is never reused or renumbered: only add new ones at the end of a list).
   - pack()/unpack(): the passport <-> the text after # in the QR link. The part after # is never sent to any server.
     unpack() treats its input as hostile: size caps, known codes only, plain text only, no markup.
   - card(): the passport as HTML for a reader, every value escaped.
   - qr(): a QR code as SVG (shared/qr.js, MIT). */
(function () {
  'use strict';
  var LANGS = ['ar', 'en', 'fr'];
  var LINK = 'https://auresslabs.com/jawazi/v/#';
  var LIM = { name: 60, call: 30, text: 120, notes: 240, diag: 120, cname: 40, phone: 20, codes: 80, frag: 6000, json: 20000 };
  var c = function (e, en, ar, fr) { return { e: e, en: en, ar: ar, fr: fr }; };

  // ---- the sections, in reading order ----
  var SEC = [
    { k: 'com', e: '🗣️', en: 'How I communicate', ar: 'كيف أتواصل', fr: 'Comment je communique' },
    { k: 'talk', e: '👂', en: 'How to talk to me', ar: 'كيف تتكلم معي', fr: 'Comment me parler' },
    { k: 'ups', e: '⚠️', en: 'What upsets me', ar: 'ما يزعجني', fr: 'Ce qui me dérange' },
    { k: 'calm', e: '🤲', en: 'If I am upset', ar: 'إذا انزعجت', fr: 'Quand ça ne va pas' },
    { k: 'help', e: '💚', en: 'What helps me', ar: 'ما يساعدني', fr: 'Ce qui m’aide' }
  ];
  var CH = {
    lang: {
      la: c('', 'Arabic', 'العربية', 'Arabe'), le: c('', 'English', 'الإنجليزية', 'Anglais'), lf: c('', 'French', 'الفرنسية', 'Français'),
      lu: c('', 'Urdu', 'الأردية', 'Ourdou'), lh: c('', 'Hindi', 'الهندية', 'Hindi'), lm: c('', 'Malayalam', 'المالايالامية', 'Malayalam'),
      lt: c('', 'Tagalog', 'التاغالوغية', 'Tagalog'), lb: c('', 'Bengali', 'البنغالية', 'Bengali'), ln: c('', 'Nepali', 'النيبالية', 'Népalais'),
      ls: c('🤟', 'Qatari Sign Language', 'لغة الإشارة القطرية', 'Langue des signes qatarienne'),
      lx: c('🔤', 'Only simple words', 'الكلمات البسيطة فقط', 'Seulement des mots simples')
    },
    com: {
      c1: c('🗣️', 'I speak, but I need extra time to answer', 'أتكلم، لكني أحتاج وقتًا أطول للرد', 'Je parle, mais j’ai besoin de plus de temps pour répondre'),
      c2: c('💬', 'I say only a few words', 'أقول كلمات قليلة فقط', 'Je dis seulement quelques mots'),
      c3: c('🤐', 'I don’t speak', 'لا أتكلم', 'Je ne parle pas'),
      c4: c('👍', 'I answer yes or no with my thumb up or down', 'أجيب بنعم أو لا برفع إبهامي أو خفضه', 'Je réponds oui ou non avec le pouce levé ou baissé'),
      c5: c('👉', 'I point or show you', 'أشير بيدي أو أُريك', 'Je montre du doigt ou je vous montre'),
      c6: c('🤟', 'I use sign language', 'أستخدم لغة الإشارة', 'J’utilise la langue des signes'),
      c7: c('📱', 'I use a talking app or tablet', 'أستخدم تطبيقًا ناطقًا أو جهازًا لوحيًا', 'J’utilise une application qui parle ou une tablette'),
      c8: c('🖼️', 'I use pictures', 'أستخدم الصور', 'J’utilise des images'),
      c9: c('✍️', 'I can write or type', 'أستطيع الكتابة باليد أو على الهاتف', 'Je peux écrire ou taper'),
      ca: c('🧠', 'I understand more than I can say', 'أفهم أكثر مما أستطيع قوله', 'Je comprends plus que je ne peux dire'),
      cb: c('🔁', 'I may repeat your words; it does not always mean yes', 'قد أكرر كلامك، وهذا لا يعني دائمًا «نعم»', 'Je peux répéter vos mots ; ça ne veut pas toujours dire oui'),
      cc: c('🦻', 'I am deaf or hard of hearing', 'لديّ صمم أو ضعف في السمع', 'Je suis sourd ou malentendant'),
      cd: c('👀', 'I may not look at your face, but I am listening', 'قد لا أنظر إلى وجهك، لكني أسمعك', 'Je ne vous regarde peut-être pas, mais j’écoute')
    },
    talk: {
      t1: c('👋', 'Say my name first', 'قل اسمي أولًا', 'Dites d’abord mon prénom'),
      t2: c('🐢', 'Speak slowly and calmly', 'تكلّم ببطء وهدوء', 'Parlez lentement et calmement'),
      t3: c('✂️', 'Use short, simple words', 'استخدم كلمات قصيرة وبسيطة', 'Utilisez des mots courts et simples'),
      t4: c('☝️', 'Ask one question at a time', 'اسأل سؤالًا واحدًا في كل مرة', 'Posez une question à la fois'),
      t5: c('⏳', 'Wait for my answer: count to 10', 'انتظر ردّي: عُدّ إلى 10', 'Attendez ma réponse : comptez jusqu’à 10'),
      t6: c('✅', 'Ask questions I can answer with yes or no', 'اسألني أسئلة جوابها نعم أو لا', 'Posez des questions auxquelles je peux répondre par oui ou non'),
      t7: c('🖊️', 'Show me, write it down or draw it', 'أرني، أو اكتبها، أو ارسمها', 'Montrez-moi, écrivez-le ou dessinez-le'),
      t8: c('🙋', 'Talk to me, not only to the person with me', 'كلّمني أنا، لا مرافقي فقط', 'Parlez-moi à moi, pas seulement à la personne qui m’accompagne'),
      t9: c('🗓️', 'Tell me what will happen before it happens', 'أخبرني بما سيحدث قبل أن يحدث', 'Dites-moi ce qui va se passer avant que ça arrive'),
      ta: c('✋', 'Explain before you touch me', 'اشرح لي قبل أن تلمسني', 'Expliquez-moi avant de me toucher'),
      tb: c('🔇', 'Please don’t shout. I am not ignoring you', 'من فضلك لا ترفع صوتك، أنا لا أتجاهلك', 'Ne criez pas, s’il vous plaît. Je ne vous ignore pas'),
      tc: c('🔠', 'Use the same words each time', 'استخدم الكلمات نفسها في كل مرة', 'Utilisez les mêmes mots à chaque fois')
    },
    ups: {
      u1: c('🔊', 'Loud noise and alarms', 'الأصوات العالية وأجهزة الإنذار', 'Le bruit fort et les alarmes'),
      u2: c('✋', 'Being touched without warning', 'أن يلمسني أحد دون أن يخبرني', 'Être touché sans prévenir'),
      u3: c('💡', 'Bright or flashing lights', 'الأضواء القوية أو الوامضة', 'Les lumières fortes ou clignotantes'),
      u4: c('⏳', 'Waiting a long time', 'الانتظار طويلًا', 'Attendre longtemps'),
      u5: c('👥', 'Crowds', 'الزحام', 'La foule'),
      u6: c('🧍', 'People standing very close to me', 'وقوف الناس قريبًا جدًا مني', 'Les gens trop près de moi'),
      u7: c('🔀', 'Sudden changes', 'التغيير المفاجئ', 'Les changements soudains'),
      u8: c('👃', 'Strong smells', 'الروائح القوية', 'Les odeurs fortes'),
      u9: c('🏃', 'Being rushed', 'الاستعجال', 'Être pressé'),
      ua: c('❓', 'Many questions at once', 'كثرة الأسئلة دفعة واحدة', 'Trop de questions à la fois'),
      ub: c('👕', 'Taking off my clothes or shoes', 'خلع ملابسي أو حذائي', 'Enlever mes vêtements ou mes chaussures'),
      uc: c('💉', 'Needles', 'الإبر', 'Les aiguilles')
    },
    calm: {
      k1: c('🤲', 'Give me space and time', 'امنحني مساحة ووقتًا', 'Laissez-moi de l’espace et du temps'),
      k2: c('🤫', 'Say less, and speak calmly', 'قلّل الكلام، وتكلّم بهدوء', 'Parlez peu, et calmement'),
      k3: c('🚫', 'Don’t hold me unless I am in danger', 'لا تمسكني إلا إذا كنت في خطر', 'Ne me tenez pas sauf si je suis en danger'),
      k4: c('🔉', 'Turn down the noise and the light', 'خفّف الصوت والإضاءة', 'Baissez le bruit et la lumière'),
      k5: c('🧸', 'Let me hold my favourite object', 'دعني أمسك غرضي المفضّل', 'Laissez-moi tenir mon objet préféré'),
      k6: c('📞', 'Call my contact person', 'اتصل بالشخص المذكور للتواصل', 'Appelez ma personne à contacter'),
      k7: c('🙊', 'I may not answer. It is not rudeness', 'قد لا أرد، وهذا ليس قلة احترام', 'Je peux ne pas répondre. Ce n’est pas de l’impolitesse'),
      k8: c('🔁', 'I may rock, flap my hands or make sounds. This calms me', 'قد أتمايل أو أحرّك يديّ أو أصدر أصواتًا، وهذا يهدّئني', 'Je peux me balancer, agiter les mains ou faire des bruits. Ça me calme'),
      k9: c('🏃', 'I may try to leave. Please keep me safe', 'قد أحاول الخروج، فحافظ على سلامتي من فضلك', 'Je peux essayer de partir. Gardez-moi en sécurité, s’il vous plaît'),
      ka: c('🚪', 'Take me somewhere quiet', 'خذني إلى مكان هادئ', 'Emmenez-moi dans un endroit calme')
    },
    help: {
      h1: c('🤫', 'A quiet place', 'مكان هادئ', 'Un endroit calme'),
      h2: c('🧑‍🤝‍🧑', 'My parent or carer with me', 'وجود أحد والديّ أو مرافقي معي', 'Mon parent ou mon accompagnant avec moi'),
      h3: c('🎧', 'My headphones', 'سماعاتي', 'Mon casque'),
      h4: c('🧸', 'My favourite object', 'غرضي المفضّل', 'Mon objet préféré'),
      h5: c('🗓️', 'Knowing what comes next', 'أن أعرف ما الخطوة التالية', 'Savoir ce qui vient après'),
      h6: c('⏱️', 'Short waits, or waiting somewhere quiet', 'انتظار قصير، أو الانتظار في مكان هادئ', 'Attendre peu, ou attendre au calme'),
      h7: c('📱', 'My phone or tablet', 'هاتفي أو جهازي اللوحي', 'Mon téléphone ou ma tablette'),
      h8: c('🌗', 'Soft light', 'إضاءة خافتة', 'Une lumière douce'),
      h9: c('🚶', 'Space to move', 'مساحة للحركة', 'De l’espace pour bouger'),
      ha: c('🖐️', 'Something to hold and fiddle with', 'شيء صغير أمسكه وأحرّكه بيدي', 'Un petit objet à manipuler'),
      hb: c('🎵', 'Music', 'الموسيقى', 'La musique'),
      hc: c('💧', 'Water or a snack', 'ماء أو وجبة خفيفة', 'De l’eau ou un en-cas')
    }
  };
  var REL = {
    m: c('', 'Mother', 'الأم', 'Mère'), f: c('', 'Father', 'الأب', 'Père'), c: c('', 'Carer', 'المرافق أو مقدّم الرعاية', 'Accompagnant'),
    b: c('', 'Brother', 'الأخ', 'Frère'), s: c('', 'Sister', 'الأخت', 'Sœur'), t: c('', 'Teacher', 'المعلّم أو المعلّمة', 'Enseignant'),
    o: c('', 'Contact', 'جهة اتصال', 'Contact')
  };
  // words the reader sees (the app has its own, larger list)
  var W = {
    en: { about: 'About me', callMe: 'Please call me {a}', first: 'Please read first', avoid: 'Please avoid', iUnderstand: 'I understand', contacts: 'Contact', call: 'Call {n}', notes: 'Things to know', diag: 'My condition, in our words', typed: 'Written in {l} by me or my family', checked: 'Updated {u}. Check again by {e}.', old: 'This passport may be out of date (check date {e}).', foot: 'Written by me or my family with Jawazi. It is not a medical record and it is not checked by anyone else.', lname: { ar: 'Arabic', en: 'English', fr: 'French' } },
    ar: { about: 'عنّي', callMe: 'من فضلك ناديني {a}', first: 'اقرأ هذا أولًا', avoid: 'تجنّب من فضلك', iUnderstand: 'أفهم', contacts: 'للتواصل', call: 'اتصل بـ{n}', notes: 'معلومات مهمة', diag: 'حالتي، بكلماتنا', typed: 'كتبتُه أنا أو عائلتي باللغة {l}', checked: 'آخر تحديث {u}. يُراجَع قبل {e}.', old: 'قد تكون معلومات هذا الجواز قديمة (تاريخ المراجعة {e}).', foot: 'كتبتُه أنا أو عائلتي باستخدام جوازي. ليس سجلًا طبيًا، ولم تراجعه أي جهة أخرى.', lname: { ar: 'العربية', en: 'الإنجليزية', fr: 'الفرنسية' } },
    fr: { about: 'À propos de moi', callMe: 'Appelez-moi {a}, s’il vous plaît', first: 'À lire d’abord', avoid: 'À éviter', iUnderstand: 'Je comprends', contacts: 'Contact', call: 'Appeler {n}', notes: 'À savoir', diag: 'Ma situation, avec nos mots', typed: 'Écrit en {l} par moi ou ma famille', checked: 'Mis à jour le {u}. À vérifier avant le {e}.', old: 'Ce passeport n’est peut-être plus à jour (date de vérification : {e}).', foot: 'Écrit par moi ou ma famille avec Jawazi. Ce n’est pas un dossier médical, et personne d’autre ne l’a vérifié.', lname: { ar: 'arabe', en: 'anglais', fr: 'français' } }
  };
  var own = function (o, k) { return typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]; }); };
  // plain text only: no control characters and no direction overrides (they can make text look different from what it is)
  var str = function (v, n) { return typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B\u200E\u200F\u061C‪-‮⁦-⁩]/g, '').replace(/\s+/g, ' ').trim().slice(0, n) : ''; };
  var text = function (v, n) { return typeof v === 'string' ? v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B\u200E\u200F\u061C‪-‮⁦-⁩]/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, n) : ''; };
  // Arabic-Indic (٠-٩) and Persian (۰-۹) digits become 0-9 first, so a number typed on an Arabic keyboard is kept
  var digits = function (v) { return v.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, function (d) { var c = d.charCodeAt(0); return String(c - (c >= 0x06F0 ? 0x06F0 : 0x0660)); }); };
  var phone = function (v) { return typeof v === 'string' ? digits(v).replace(/[^0-9+ ]/g, '').replace(/(?!^)\+/g, '').replace(/\s+/g, ' ').trim().slice(0, LIM.phone) : ''; };
  var DATE_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
  var DATE = { test: function (v) { return typeof v === 'string' && DATE_RE.test(v); } };
  var secOf = {}; Object.keys(CH).forEach(function (s) { Object.keys(CH[s]).forEach(function (k) { secOf[k] = s; }); });
  function codes(v, want) {
    var out = [], s = typeof v === 'string' ? v.slice(0, LIM.codes * 2) : '';
    for (var i = 0; i + 1 < s.length; i += 2) { var k = s.substr(i, 2); if (own(secOf, k) && (!want || secOf[k] === want) && out.indexOf(k) < 0) out.push(k); }
    return out;
  }
  var TX = { com: 'c', talk: 't', ups: 'u', calm: 'k', help: 'h' };

  // ---- a passport, cleaned (from storage or from a QR) ----
  function clean(o) {
    o = o && typeof o === 'object' && !Array.isArray(o) ? o : {};
    var p = { name: str(o.name, LIM.name), call: str(o.call, LIM.call), w: LANGS.indexOf(o.w) >= 0 ? o.w : 'en', lang: [], ch: {}, tx: {}, contacts: [], notes: text(o.notes, LIM.notes), diag: text(o.diag, LIM.diag), upd: DATE.test(o.upd) ? o.upd : '', chk: DATE.test(o.chk) ? o.chk : '' };
    p.lang = codes(Array.isArray(o.lang) ? o.lang.join('') : o.lang, 'lang');
    SEC.forEach(function (s) { var src = o.ch && typeof o.ch === 'object' ? o.ch[s.k] : ''; p.ch[s.k] = codes(Array.isArray(src) ? src.join('') : src, s.k); p.tx[s.k] = text(o.tx && typeof o.tx === 'object' && own(o.tx, s.k) ? o.tx[s.k] : '', LIM.text); });
    (Array.isArray(o.contacts) ? o.contacts : []).slice(0, 3).forEach(function (x) { if (!x || typeof x !== 'object') return; var q = { n: str(x.n, LIM.cname), r: own(REL, x.r) ? x.r : 'o', p: phone(x.p) }; if (q.n || q.p) p.contacts.push(q); });
    return p;
  }
  // ---- QR link: short keys, codes joined, then lz-string ----
  function pack(p, opt) {
    opt = opt || {};
    var o = { v: 1, w: p.w };
    if (p.name) o.n = p.name; if (p.call) o.a = p.call;
    if (p.lang.length) o.L = p.lang.join('');
    var all = []; SEC.forEach(function (s) { all = all.concat(p.ch[s.k]); }); if (all.length) o.C = all.join('');
    var t = {}; SEC.forEach(function (s) { if (p.tx[s.k]) t[TX[s.k]] = p.tx[s.k]; }); if (Object.keys(t).length) o.t = t;
    if (opt.contacts && p.contacts.length) o.k = p.contacts.map(function (x) { return [x.n, x.r, x.p]; });
    if (opt.notes && p.notes) o.x = p.notes;
    if (opt.diag && p.diag) o.d = p.diag;
    if (p.upd) o.u = p.upd; if (p.chk) o.e = p.chk;
    return '1' + window.LZString.compressToEncodedURIComponent(JSON.stringify(o));
  }
  function unpack(frag) {
    var s = String(frag || '').replace(/^#/, '');
    if (!s) return { err: 'none' };
    if (s.length > LIM.frag) return { err: 'long' };
    if (s.charAt(0) !== '1' || !/^[A-Za-z0-9+\-$]+$/.test(s.slice(1))) return { err: 'bad' };
    var j = null, o = null;
    try { j = window.LZString.decompressFromEncodedURIComponent(s.slice(1)); } catch (e) { return { err: 'bad' }; }
    if (typeof j !== 'string' || !j || j.length > LIM.json) return { err: 'bad' };
    try { o = JSON.parse(j); } catch (e) { return { err: 'bad' }; }
    if (!o || typeof o !== 'object' || Array.isArray(o) || o.v !== 1) return { err: 'bad' };
    var all = codes(o.C), ch = {}, tx = {};
    SEC.forEach(function (sx) { ch[sx.k] = all.filter(function (k) { return secOf[k] === sx.k; }); tx[sx.k] = o.t && typeof o.t === 'object' && own(o.t, TX[sx.k]) ? o.t[TX[sx.k]] : ''; });
    var k = Array.isArray(o.k) ? o.k.map(function (x) { return Array.isArray(x) ? { n: x[0], r: x[1], p: x[2] } : null; }) : [];
    var p = clean({ name: o.n, call: o.a, w: o.w, lang: o.L, ch: ch, tx: tx, contacts: k, notes: o.x, diag: o.d, upd: o.u, chk: o.e });
    if (!p.name && !all.length) return { err: 'empty' };
    return { p: p };
  }
  var link = function (p, opt) { return LINK + pack(p, opt); };

  // ---- reading ----
  var lab = function (k, lang) { var s = secOf[k], x = s && CH[s][k]; return x ? (x[lang] || x.en) : ''; };
  function w(lang, k, vars) { var v = (W[lang] || W.en)[k]; if (vars) Object.keys(vars).forEach(function (x) { v = v.split('{' + x + '}').join(vars[x]); }); return v; }
  function day(d, lang) { if (!DATE.test(d)) return ''; try { return new Date(d + 'T12:00:00Z').toLocaleDateString(lang === 'ar' ? 'ar-QA-u-nu-latn' : lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); } catch (e) { return d; } }
  var today = function () { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var emo = function (e) { return e ? '<span class="em" aria-hidden="true">' + e + '</span>' : ''; };
  var free = function (s, p) { return s ? '<p class="free" dir="auto" lang="' + p.w + '">' + esc(s).replace(/\n/g, '<br>') + '</p>' : ''; };
  // o: { photo: url, hid: id for the h1 }
  function card(p, lang, o) {
    o = o || {}; lang = LANGS.indexOf(lang) >= 0 ? lang : 'en';
    var h = '<article class="pp" lang="' + lang + '" dir="' + (lang === 'ar' ? 'rtl' : 'ltr') + '">';
    h += '<header class="pph">' + (o.photo ? '<img class="ppimg" src="' + esc(o.photo) + '" alt="">' : '') + '<div><p class="ppk">' + esc(w(lang, 'about')) + '</p><h1 id="' + (o.hid || 'h') + '" tabindex="-1" dir="auto">' + esc(p.name || '…') + '</h1>' + (p.call ? (function () { var cm = w(lang, 'callMe').split('{a}'); return '<p class="ppa">' + esc(cm[0]) + '<b dir="auto">' + esc(p.call) + '</b>' + esc(cm[1] || '') + '</p>'; })() : '') + '</div></header>';
    if (p.chk && p.chk < today()) h += '<p class="ppold">' + esc(w(lang, 'old', { e: day(p.chk, lang) })) + '</p>';
    // the three things to read first: how I communicate, how to talk to me, what to avoid
    var top = function (k, label) { var l = p.ch[k].slice(0, 3); return l.length ? '<li>' + emo(SEC.filter(function (s) { return s.k === k; })[0].e) + '<span><b>' + esc(label) + ':</b> ' + l.map(function (x) { return esc(lab(x, lang)); }).join(' · ') + '</span></li>' : ''; };
    var key = top('com', SEC[0][lang]) + top('talk', SEC[1][lang]) + top('ups', w(lang, 'avoid'));
    if (key) h += '<section class="ppkey" aria-labelledby="pk"><h2 id="pk">' + esc(w(lang, 'first')) + '</h2><ul>' + key + '</ul></section>';
    if (p.lang.length) h += '<section class="pps"><h2>' + emo('🌐') + esc(w(lang, 'iUnderstand')) + '</h2><p class="pplangs">' + p.lang.map(function (x) { return esc(lab(x, lang)); }).join(' · ') + '</p></section>';
    SEC.forEach(function (s) {
      var l = p.ch[s.k], t = p.tx[s.k]; if (!l.length && !t) return;
      h += '<section class="pps"><h2>' + emo(s.e) + esc(s[lang]) + '</h2>' + (l.length ? '<ul class="ppl">' + l.map(function (x) { return '<li>' + emo(CH[s.k][x].e) + '<span>' + esc(lab(x, lang)) + '</span></li>'; }).join('') + '</ul>' : '') + free(t, p) + '</section>';
    });
    if (p.notes) h += '<section class="pps"><h2>' + emo('📝') + esc(w(lang, 'notes')) + '</h2>' + free(p.notes, p) + '</section>';
    if (p.diag) h += '<section class="pps"><h2>' + emo('🩺') + esc(w(lang, 'diag')) + '</h2>' + free(p.diag, p) + '</section>';
    if (p.contacts.length) h += '<section class="pps"><h2>' + emo('📞') + esc(w(lang, 'contacts')) + '</h2><ul class="ppc">' + p.contacts.map(function (x) {
      var tel = x.p.replace(/\s/g, '');
      return '<li><span><b dir="auto">' + esc(x.n || REL[x.r][lang]) + '</b>' + (x.n ? ' <span class="rel">(' + esc(REL[x.r][lang]) + ')</span>' : '') + (x.p ? '<br><span dir="ltr" class="tel">' + esc(x.p) + '</span>' : '') + '</span>' + (/^\+?\d{3,}$/.test(tel) ? '<a class="btn pri" href="tel:' + tel + '">' + esc(w(lang, 'call', { n: '\u2068' + (x.n || REL[x.r][lang]) + '\u2069' })) + '</a>' : '') + '</li>';
    }).join('') + '</ul></section>';
    var any = SEC.some(function (s) { return p.tx[s.k]; }) || p.notes || p.diag;
    h += '<footer class="ppf">' + (any && p.w !== lang ? '<p>' + esc(w(lang, 'typed', { l: W[lang].lname[p.w] })) + '</p>' : '') + (p.upd || p.chk ? '<p>' + esc(w(lang, 'checked', { u: day(p.upd, lang) || '—', e: day(p.chk, lang) || '—' })) + '</p>' : '') + '<p>' + esc(w(lang, 'foot')) + '</p></footer>';
    return h + '</article>';
  }
  // ---- plain-text QR (no link): the key facts in one language, for when the link is too long ----
  function plain(p, lang, keep) {
    var L = [w(lang, 'about').toUpperCase() + ': ' + p.name];
    if (p.call) L.push(w(lang, 'callMe', { a: p.call }));
    SEC.forEach(function (s) { var l = p.ch[s.k].slice(0, keep); if (l.length) L.push(s[lang] + ': ' + l.map(function (x) { return lab(x, lang); }).join('; ')); });
    if (p.lang.length) L.push(w(lang, 'iUnderstand') + ': ' + p.lang.map(function (x) { return lab(x, lang); }).join(', '));
    L.push('(Jawazi)');
    return L.join('\n');
  }
  // ---- QR as SVG; version 1-40 (bigger = denser); null if it does not fit at all ----
  function qr(textIn) {
    var q;
    try { window.qrcode.stringToBytes = window.qrcode.stringToBytesFuncs['UTF-8']; q = window.qrcode(0, 'M'); q.addData(textIn, 'Byte'); q.make(); } catch (e) { return null; }
    var n = q.getModuleCount(), m = 4, d = '';
    for (var r = 0; r < n; r++) for (var x = 0; x < n; x++) if (q.isDark(r, x)) d += 'M' + (x + m) + ' ' + (r + m) + 'h1v1h-1z';
    return { ver: (n - 17) / 4, n: n, bytes: unescape(encodeURIComponent(textIn)).length, svg: '<svg class="qr" viewBox="0 0 ' + (n + 2 * m) + ' ' + (n + 2 * m) + '" shape-rendering="crispEdges" role="img"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>' };
  }
  window.JZ = { LANGS: LANGS, LIM: LIM, SEC: SEC, CH: CH, REL: REL, W: W, esc: esc, str: str, text: text, phone: phone, clean: clean, pack: pack, unpack: unpack, link: link, card: card, plain: plain, qr: qr, lab: lab, day: day, today: today, own: own };
})();
