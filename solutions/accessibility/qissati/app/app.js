/* Qissati: picture stories in Gulf Arabic, English and French that help a child know what will happen.
   Everything stays on this device: settings and story text in localStorage, photos and voice recordings in IndexedDB.
   No server calls for app data, no analytics. The AuressLabs sign-in (shared/gate.js) only checks the session. Built from Jadwali (pictures, photos, print) and Sawti (voice, safe file import). */
(function () {
  'use strict';
  var KEY = 'qissati:v1';
  var P = window.QPICS, GROUPS = window.QGROUPS, TPL = window.QTEMPLATES || [], REV = window.QREVIEW || {};
  // own(): only real entries, never inherited names such as "constructor" or "__proto__" (story files are untrusted)
  var own = function (o, k) { return typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k); };
  var ID = /^[A-Za-z0-9_-]{1,40}$/;
  var LIM = { stories: 100, pages: 30, title: 80, text: 240, file: 30e6, img: 3e6, snd: 2e6, media: 60e6, recSec: 20 };
  var EMOJI = ['🙂', '😀', '😢', '😟', '😴', '🤗', '👍', '👋', '🤲', '🙏', '🕌', '🌙', '⭐', '🏠', '🚗', '🚌', '✈️', '🧳', '🏥', '🩺', '💧', '🚿', '🛁', '🪥', '🍽️', '🥛', '🍎', '🎁', '🎈', '👕', '👟', '📚', '🧸', '⚽', '🎧', '⏰', '🌅', '🌇', '👵', '👴', '👶', '🐱', '🌳', '🏖️', '💇', '🦷', '🛒', '🎂'];
  var root = document.documentElement;

  // ---------------- words ----------------
  var T = {
    en: {
      app: 'Qissati', skip: 'Skip to content', stories: 'Stories', tips: 'Tips', adults: 'Grown-ups',
      libH: 'Picture stories', libHint: 'A picture story shows a child what will happen, one page at a time. Read a ready-made story, or make it yours with your own photos and voice.',
      search: 'Search stories', mine: 'My stories', ready: 'Ready-made stories', noMine: 'No stories of your own yet. Start from a ready-made story below, or make a new one.', noMatch: 'No story matches “{x}”.',
      newStory: 'New empty story', untitled: 'My story', openFile: 'Open a story file', read: 'Read', makeMine: 'Make it mine', edit: 'Edit', pages: '{n} pages',
      revPending: 'Steps only. These steps are being checked by an imam.', revDone: 'Steps only. Checked by an imam on {d}.', faith: 'For the rules, ask your imam.',
      editH: 'Edit the story', titleL: 'Story title', page: 'Page {n}', pageOf: 'Page {n} of {t}', addPage: 'Add a page', pagesL: 'Pages',
      textL: 'What happens on this page', textHint: 'One short sentence in the child’s words. Say what happens; do not give orders.',
      picture: 'Picture', takePhoto: 'Take a photo', choosePhoto: 'Choose a photo', ourPics: 'Our pictures', emoji: 'Emoji', removePic: 'Remove the picture', noPic: 'No picture',
      voice: 'Voice', rec: 'Record your voice', stop: 'Stop recording', play: 'Play', delVoice: 'Delete the recording', recHint: 'Read the sentence aloud, up to {n} seconds. Your voice is played first when the story is read.',
      recording: 'Recording. Tap Stop when you finish.', hasVoice: 'Your voice is recorded for this page.', noVoice: 'No recording yet. The phone voice reads the page if it is turned on.',
      noRec: 'This browser cannot record sound.', micErr: 'The microphone could not be used. Check the browser permission.',
      earlier: 'Move earlier', later: 'Move later', delPage: 'Delete this page', delPageQ: 'Delete page {n}?', onePage: 'A story needs at least one page.',
      readStory: 'Read the story', print: 'Print or PDF', share: 'Save a story file', delStory: 'Delete this story', delStoryQ: 'Delete the story “{x}”? Its photos and voice recordings are deleted from this device too.',
      saved: 'Saved', deleted: 'Deleted', storyLang: 'Language of this story', limStories: 'You have {n} stories, the most this device keeps. Delete one first.', limPages: 'A story can have up to {n} pages.',
      close: 'Close the story', back: 'Back', next: 'Next', readAloud: 'Read aloud', theEnd: 'The end', again: 'Read again', toLib: 'Back to stories', toEdit: 'Back to editing',
      noVoiceLang: 'There is no {l} voice on this phone and this page has no recording.',
      printH: 'Print or save as PDF', printHint: 'In the print window, choose your printer, or “Save as PDF” to send the story.', layout: 'Layout', lay1: 'One page per sheet (A4)', lay2: 'Booklet: two pages per sheet (cut into A5)', printGo: 'Print',
      printFoot: 'Made with Qissati, free picture stories by Auress Labs · auresslabs.com', printName: 'Name:',
      shareP: 'This saves one file (.qissati) with the story. You can send it yourself on WhatsApp or by email, and the other person opens it in Qissati.',
      shareWarn: 'The file holds your photos and your recorded voice. Check them, and only send the file to people you trust.', withMedia: 'Include photos and voice recordings', shareGo: 'Save the file', cancel: 'Cancel',
      imported: 'Story added: {x}', importBad: 'This file is not a Qissati story.', importBig: 'This file is too big, or this device is full.', impMedia: 'The photos and voices in this file are too big (more than {n} MB).', impSkip: 'Some pictures or sounds in the file were not safe to open and were left out.',
      choose: 'Choose a picture', chooseEmoji: 'Choose an emoji', g_people: 'People and feelings', g_day: 'Every day', g_prayer: 'Wudu and prayer', g_ramadan: 'Ramadan and Eid', g_visits: 'Trips and visits',
      language: 'Language', child: 'Words for my child', boy: 'Boy', girl: 'Girl', childHint: 'Changes words like “ready” in Arabic and French in the ready-made stories.',
      display: 'Display', colours: 'Colours', auto: 'Like the phone', light: 'Light', dark: 'Dark', textSize: 'Text size', ts1: 'Normal', ts2: 'Large', ts3: 'Extra large', still: 'No movement',
      speech: 'Reading aloud', speak: 'Use the phone voice when a page has no recording', autoRead: 'Read each page aloud when it opens',
      voiceOk: 'A {l} voice is ready on this device.', voiceNo: 'There is no {l} voice on this device. Record your own voice for each page, or add one: open the phone settings, search for “Text-to-speech” and install the {l} voice.',
      noSpeech: 'This browser cannot speak. Record your own voice for each page instead.', tryVoice: 'Try the voice', tryText: 'Hello. This is a picture story.',
      privacy: 'Privacy', privacyText: 'Qissati has no ads and no tracking. Your AuressLabs account only opens the app; it never receives your data. Your stories, photos and voice recordings are stored only in this browser on this device. Nothing is sent to us or to anyone else. Clearing the browser data deletes them, so save a story file of the stories you want to keep.',
      about: 'About Qissati', notTherapy: 'Qissati helps families and teachers make picture stories that help a child know what to expect. It is not therapy, a treatment or a medical device, and it does not replace advice from your child’s therapist, doctor or teacher. The religious stories show simple steps only; for rulings, ask your imam.',
      credits: 'Credits', creditsText: 'All pictures are original drawings by Auress Labs. No third-party symbol sets are used. Your photos and voice stay yours and stay on your device.',
      erase: 'Delete everything on this device', eraseQ: 'Delete all your stories, photos and voice recordings on this device? This cannot be undone.', erased: 'Everything was deleted',
      offline: 'Works without internet on this device.', offlineNot: 'Open Qissati once with internet so it can work offline.', ok: 'OK',
      langName: { en: 'English', ar: 'Arabic', fr: 'French' }, camErr: 'That photo could not be opened. Try another one.',
      tipsH: 'How to write a picture story', tipsLead: 'Picture stories are a common home and school way to help a child know what will happen. These tips are our own; adapt them with your child’s teacher or therapist.',
      tipsList: [
        ['Describe, do not order', 'Say what happens and what people do: “The nurse calls my name.” Avoid “You must sit still.”'],
        ['One idea per page', 'One short sentence and one picture on each page. Five to eight pages is enough.'],
        ['Use the child’s words', 'Write in the first person (“I”), in the words your child uses at home.'],
        ['Stay positive and true', 'Say what your child can do: “I can wear my headphones.” Do not promise what you cannot keep, like “It will not hurt.”'],
        ['Use real photos', 'A photo of the real mosque, clinic or grandma’s house helps more than any drawing. Photos stay on your phone.'],
        ['Add a way out', 'Include what to do if it gets too much: a break, a quiet room, holding a hand.'],
        ['Read it before, at a calm time', 'Read it together for a few days before the event, when your child is relaxed. Your recorded voice helps.'],
        ['Steps, not rulings', 'The wudu, prayer and Ramadan stories show simple steps. For the rules, ask your imam.']
      ]
    },
    ar: {
      app: 'قصّتي', skip: 'انتقل إلى المحتوى', stories: 'القصص', tips: 'نصائح', adults: 'للكبار',
      libH: 'قصص مصوّرة', libHint: 'القصة المصوّرة تُري الطفل ما سيحدث، صفحة بعد صفحة. اقرأ قصة جاهزة، أو اجعلها قصتك بصورك وصوتك.',
      search: 'ابحث في القصص', mine: 'قصصي', ready: 'قصص جاهزة', noMine: 'لا توجد قصص خاصة بك بعد. ابدأ من قصة جاهزة في الأسفل، أو اصنع قصة جديدة.', noMatch: 'لا توجد قصة تطابق «{x}».',
      newStory: 'قصة جديدة فارغة', untitled: 'قصتي', openFile: 'فتح ملف قصة', read: 'اقرأ', makeMine: 'اجعلها قصتي', edit: 'تعديل', pages: '{n} صفحات',
      revPending: 'خطوات فقط. يراجع إمامٌ هذه الخطوات حاليًا.', revDone: 'خطوات فقط. راجعها إمام بتاريخ {d}.', faith: 'للأحكام، اسأل إمام المسجد.',
      editH: 'تعديل القصة', titleL: 'عنوان القصة', page: 'الصفحة {n}', pageOf: 'الصفحة {n} من {t}', addPage: 'إضافة صفحة', pagesL: 'الصفحات',
      textL: 'ماذا يحدث في هذه الصفحة', textHint: 'جملة قصيرة واحدة بكلمات الطفل. صِف ما يحدث، ولا تُعطِ أوامر.',
      picture: 'الصورة', takePhoto: 'التقاط صورة', choosePhoto: 'اختيار صورة', ourPics: 'رسوماتنا', emoji: 'إيموجي', removePic: 'إزالة الصورة', noPic: 'لا توجد صورة',
      voice: 'الصوت', rec: 'سجّل صوتك', stop: 'إيقاف التسجيل', play: 'تشغيل', delVoice: 'حذف التسجيل', recHint: 'اقرأ الجملة بصوت مسموع، حتى {n} ثانية. يُشغَّل صوتك أولًا عند قراءة القصة.',
      recording: 'جارٍ التسجيل. اضغط «إيقاف» عندما تنتهي.', hasVoice: 'صوتك مسجّل لهذه الصفحة.', noVoice: 'لا يوجد تسجيل بعد. يقرأ صوت الهاتف الصفحة إذا كان مفعّلًا.',
      noRec: 'هذا المتصفح لا يستطيع تسجيل الصوت.', micErr: 'تعذّر استخدام الميكروفون. تحقّق من إذن المتصفح.',
      earlier: 'نقل إلى قبل', later: 'نقل إلى بعد', delPage: 'حذف هذه الصفحة', delPageQ: 'حذف الصفحة {n}؟', onePage: 'تحتاج القصة صفحة واحدة على الأقل.',
      readStory: 'اقرأ القصة', print: 'طباعة أو PDF', share: 'حفظ ملف القصة', delStory: 'حذف هذه القصة', delStoryQ: 'حذف القصة «{x}»؟ ستُحذف صورها وتسجيلاتها الصوتية من هذا الجهاز أيضًا.',
      saved: 'تم الحفظ', deleted: 'تم الحذف', storyLang: 'لغة هذه القصة', limStories: 'لديك {n} قصة، وهو الحد الأقصى على هذا الجهاز. احذف قصة أولًا.', limPages: 'يمكن أن تحتوي القصة على {n} صفحة كحد أقصى.',
      close: 'إغلاق القصة', back: 'السابق', next: 'التالي', readAloud: 'اقرأ بصوت', theEnd: 'النهاية', again: 'اقرأ مرة ثانية', toLib: 'العودة إلى القصص', toEdit: 'العودة إلى التعديل',
      noVoiceLang: 'لا يوجد صوت {l} على هذا الهاتف، ولا يوجد تسجيل لهذه الصفحة.',
      printH: 'طباعة أو حفظ PDF', printHint: 'في نافذة الطباعة، اختر الطابعة، أو «حفظ بتنسيق PDF» لإرسال القصة.', layout: 'التخطيط', lay1: 'صفحة في كل ورقة (A4)', lay2: 'كتيّب: صفحتان في كل ورقة (تُقص إلى A5)', printGo: 'طباعة',
      printFoot: 'صُنعت بتطبيق قصّتي، قصص مصوّرة مجانية من Auress Labs · auresslabs.com', printName: 'الاسم:',
      shareP: 'يحفظ هذا ملفًا واحدًا (.qissati) فيه القصة. يمكنك أن ترسله بنفسك عبر واتساب أو البريد، ويفتحه الشخص الآخر في قصّتي.',
      shareWarn: 'يحتوي الملف على صورك وصوتك المسجّل. راجِعها، ولا ترسل الملف إلا لمن تثق به.', withMedia: 'تضمين الصور والتسجيلات الصوتية', shareGo: 'حفظ الملف', cancel: 'إلغاء',
      imported: 'تمت إضافة القصة: {x}', importBad: 'هذا الملف ليس قصة من قصّتي.', importBig: 'هذا الملف كبير جدًا، أو أن ذاكرة الجهاز ممتلئة.', impMedia: 'الصور والأصوات في هذا الملف كبيرة جدًا (أكثر من {n} ميغابايت).', impSkip: 'بعض الصور أو الأصوات في الملف لم تكن آمنة للفتح، فلم تُضَف.',
      choose: 'اختر صورة', chooseEmoji: 'اختر إيموجي', g_people: 'الناس والمشاعر', g_day: 'كل يوم', g_prayer: 'الوضوء والصلاة', g_ramadan: 'رمضان والعيد', g_visits: 'السفر والزيارات',
      language: 'اللغة', child: 'الكلمات لطفلي', boy: 'ولد', girl: 'بنت', childHint: 'يغيّر كلمات مثل «جاهز» و«جاهزة» في القصص الجاهزة بالعربية والفرنسية.',
      display: 'العرض', colours: 'الألوان', auto: 'مثل الهاتف', light: 'فاتح', dark: 'داكن', textSize: 'حجم النص', ts1: 'عادي', ts2: 'كبير', ts3: 'كبير جدًا', still: 'بدون حركة',
      speech: 'القراءة بصوت', speak: 'استخدام صوت الهاتف عندما لا يوجد تسجيل للصفحة', autoRead: 'قراءة كل صفحة بصوت عند فتحها',
      voiceOk: 'يوجد صوت {l} جاهز على هذا الجهاز.', voiceNo: 'لا يوجد صوت {l} على هذا الجهاز. سجّل صوتك لكل صفحة، أو أضف صوتًا: افتح إعدادات الهاتف، وابحث عن «تحويل النص إلى كلام»، وثبّت الصوت {l}.',
      noSpeech: 'هذا المتصفح لا يستطيع النطق. سجّل صوتك لكل صفحة بدلًا من ذلك.', tryVoice: 'تجربة الصوت', tryText: 'مرحبًا. هذه قصة مصوّرة.',
      privacy: 'الخصوصية', privacyText: 'لا يعرض قصّتي إعلانات ولا يتتبّع أحدًا. حسابك في AuressLabs يفتح التطبيق فقط، ولا يستلم بياناتك أبدًا. تُحفظ قصصك وصورك وتسجيلاتك الصوتية في هذا المتصفح على هذا الجهاز فقط، ولا يُرسل أي شيء إلينا أو إلى غيرنا. مسح بيانات المتصفح يحذفها، فاحفظ ملفًا للقصص التي تريد الاحتفاظ بها.',
      about: 'عن قصّتي', notTherapy: 'يساعد قصّتي العائلات والمعلمين على صنع قصص مصوّرة تساعد الطفل على معرفة ما ينتظره. وهو ليس علاجًا ولا جهازًا طبيًا، ولا يغني عن نصيحة المعالج أو الطبيب أو المعلم. القصص الدينية تعرض خطوات بسيطة فقط؛ وللأحكام اسأل إمام المسجد.',
      credits: 'الحقوق', creditsText: 'كل الرسومات أصلية من Auress Labs، ولا نستخدم مجموعات رموز من جهات أخرى. صورك وصوتك ملكك وتبقى على جهازك.',
      erase: 'حذف كل شيء من هذا الجهاز', eraseQ: 'حذف كل قصصك وصورك وتسجيلاتك الصوتية من هذا الجهاز؟ لا يمكن التراجع.', erased: 'تم حذف كل شيء',
      offline: 'يعمل دون إنترنت على هذا الجهاز.', offlineNot: 'افتح قصّتي مرة واحدة مع الإنترنت ليعمل دون اتصال.', ok: 'حسنًا',
      langName: { en: 'إنجليزي', ar: 'عربي', fr: 'فرنسي' }, camErr: 'تعذّر فتح هذه الصورة. جرّب صورة أخرى.',
      tipsH: 'كيف تكتب قصة مصوّرة', tipsLead: 'القصص المصوّرة طريقة شائعة في البيت والمدرسة تساعد الطفل على معرفة ما سيحدث. هذه النصائح من عندنا؛ عدّلها مع معلمة طفلك أو معالجه.',
      tipsList: [
        ['صِف ولا تأمر', 'قل ما يحدث وما يفعله الناس: «الممرضة تنادي اسمي». وتجنّب: «لازم تقعد بهدوء».'],
        ['فكرة واحدة في كل صفحة', 'جملة قصيرة واحدة وصورة واحدة في كل صفحة. من خمس إلى ثماني صفحات تكفي.'],
        ['استخدم كلمات الطفل', 'اكتب بصيغة المتكلم («أنا»)، وبالكلمات التي يستخدمها طفلك في البيت.'],
        ['كن إيجابيًا وصادقًا', 'قل ما يستطيع طفلك فعله: «أقدر ألبس سماعاتي». ولا تَعِد بما لا تملكه، مثل «ما راح يعوّر».'],
        ['استخدم صورًا حقيقية', 'صورة المسجد أو العيادة أو بيت الجدة الحقيقي تساعد أكثر من أي رسم. تبقى الصور على هاتفك.'],
        ['أضف مخرجًا', 'اذكر ما يمكن فعله إذا صار الأمر صعبًا: استراحة، غرفة هادئة، إمساك اليد.'],
        ['اقرأها قبلها وفي وقت هادئ', 'اقرآها معًا لأيام قبل المناسبة، عندما يكون طفلك مرتاحًا. صوتك المسجّل يساعد.'],
        ['خطوات وليست أحكامًا', 'قصص الوضوء والصلاة ورمضان تعرض خطوات بسيطة. للأحكام، اسأل إمام المسجد.']
      ]
    },
    fr: {
      app: 'Qissati', skip: 'Aller au contenu', stories: 'Histoires', tips: 'Conseils', adults: 'Adultes',
      libH: 'Histoires en images', libHint: "Une histoire en images montre à l'enfant ce qui va se passer, une page à la fois. Lisez une histoire prête, ou faites-la vôtre avec vos photos et votre voix.",
      search: 'Chercher une histoire', mine: 'Mes histoires', ready: 'Histoires prêtes', noMine: "Pas encore d'histoire à vous. Partez d'une histoire prête ci-dessous, ou créez-en une.", noMatch: 'Aucune histoire ne correspond à « {x} ».',
      newStory: 'Nouvelle histoire vide', untitled: 'Mon histoire', openFile: 'Ouvrir un fichier histoire', read: 'Lire', makeMine: 'La faire mienne', edit: 'Modifier', pages: '{n} pages',
      revPending: 'Étapes uniquement. Un imam relit ces étapes.', revDone: 'Étapes uniquement. Relu par un imam le {d}.', faith: 'Pour les règles, demandez à votre imam.',
      editH: "Modifier l'histoire", titleL: "Titre de l'histoire", page: 'Page {n}', pageOf: 'Page {n} sur {t}', addPage: 'Ajouter une page', pagesL: 'Pages',
      textL: 'Ce qui se passe sur cette page', textHint: "Une phrase courte, avec les mots de l'enfant. Décrivez ce qui se passe ; ne donnez pas d'ordre.",
      picture: 'Image', takePhoto: 'Prendre une photo', choosePhoto: 'Choisir une photo', ourPics: 'Nos dessins', emoji: 'Emoji', removePic: "Retirer l'image", noPic: "Pas d'image",
      voice: 'Voix', rec: 'Enregistrer votre voix', stop: "Arrêter l'enregistrement", play: 'Écouter', delVoice: "Supprimer l'enregistrement", recHint: "Lisez la phrase à voix haute, jusqu'à {n} secondes. Votre voix passe en premier quand on lit l'histoire.",
      recording: 'Enregistrement en cours. Touchez Arrêter quand vous avez fini.', hasVoice: 'Votre voix est enregistrée pour cette page.', noVoice: 'Pas encore d’enregistrement. La voix du téléphone lit la page si elle est activée.',
      noRec: "Ce navigateur ne peut pas enregistrer le son.", micErr: "Impossible d'utiliser le micro. Vérifiez l'autorisation du navigateur.",
      earlier: 'Avancer', later: 'Reculer', delPage: 'Supprimer cette page', delPageQ: 'Supprimer la page {n} ?', onePage: 'Une histoire a besoin d’au moins une page.',
      readStory: "Lire l'histoire", print: 'Imprimer ou PDF', share: 'Enregistrer un fichier histoire', delStory: 'Supprimer cette histoire', delStoryQ: "Supprimer l'histoire « {x} » ? Ses photos et enregistrements sont aussi supprimés de cet appareil.",
      saved: 'Enregistré', deleted: 'Supprimé', storyLang: 'Langue de cette histoire', limStories: "Vous avez {n} histoires, le maximum sur cet appareil. Supprimez-en une d'abord.", limPages: "Une histoire peut avoir jusqu'à {n} pages.",
      close: "Fermer l'histoire", back: 'Retour', next: 'Suivant', readAloud: 'Lire à voix haute', theEnd: 'Fin', again: 'Relire', toLib: 'Retour aux histoires', toEdit: 'Retour à la modification',
      noVoiceLang: "Il n'y a pas de voix {l} sur ce téléphone et cette page n'a pas d'enregistrement.",
      printH: 'Imprimer ou enregistrer en PDF', printHint: "Dans la fenêtre d'impression, choisissez l'imprimante, ou « Enregistrer au format PDF » pour envoyer l'histoire.", layout: 'Mise en page', lay1: 'Une page par feuille (A4)', lay2: 'Livret : deux pages par feuille (à couper en A5)', printGo: 'Imprimer',
      printFoot: 'Fait avec Qissati, histoires en images gratuites par Auress Labs · auresslabs.com', printName: 'Prénom :',
      shareP: "Ceci enregistre un fichier (.qissati) avec l'histoire. Vous l'envoyez vous-même par WhatsApp ou par e-mail, et l'autre personne l'ouvre dans Qissati.",
      shareWarn: "Le fichier contient vos photos et votre voix enregistrée. Vérifiez-les, et n'envoyez le fichier qu'à des personnes de confiance.", withMedia: 'Inclure les photos et les enregistrements', shareGo: 'Enregistrer le fichier', cancel: 'Annuler',
      imported: 'Histoire ajoutée : {x}', importBad: "Ce fichier n'est pas une histoire Qissati.", importBig: 'Ce fichier est trop gros, ou cet appareil est plein.', impMedia: 'Les photos et sons de ce fichier sont trop gros (plus de {n} Mo).', impSkip: "Des images ou des sons du fichier n'étaient pas sûrs et ont été laissés de côté.",
      choose: 'Choisir une image', chooseEmoji: 'Choisir un emoji', g_people: 'Personnes et émotions', g_day: 'Tous les jours', g_prayer: 'Wudu et prière', g_ramadan: 'Ramadan et Aïd', g_visits: 'Voyages et visites',
      language: 'Langue', child: 'Mots pour mon enfant', boy: 'Garçon', girl: 'Fille', childHint: 'Change des mots comme « prêt » ou « prête » en arabe et en français dans les histoires prêtes.',
      display: 'Affichage', colours: 'Couleurs', auto: 'Comme le téléphone', light: 'Clair', dark: 'Sombre', textSize: 'Taille du texte', ts1: 'Normale', ts2: 'Grande', ts3: 'Très grande', still: 'Sans animation',
      speech: 'Lecture à voix haute', speak: "Utiliser la voix du téléphone quand une page n'a pas d'enregistrement", autoRead: "Lire chaque page à voix haute à l'ouverture",
      voiceOk: 'Une voix {l} est prête sur cet appareil.', voiceNo: "Il n'y a pas de voix {l} sur cet appareil. Enregistrez votre voix pour chaque page, ou ajoutez-en une : ouvrez les réglages, cherchez « Synthèse vocale » et installez la voix {l}.",
      noSpeech: 'Ce navigateur ne sait pas parler. Enregistrez plutôt votre voix pour chaque page.', tryVoice: 'Essayer la voix', tryText: 'Bonjour. Ceci est une histoire en images.',
      privacy: 'Confidentialité', privacyText: "Qissati n'a ni publicité, ni suivi. Votre compte AuressLabs ouvre seulement l'app ; il ne reçoit jamais vos données. Vos histoires, photos et enregistrements sont stockés uniquement dans ce navigateur, sur cet appareil. Rien n'est envoyé, ni à nous ni à personne. Effacer les données du navigateur les supprime : enregistrez un fichier des histoires à garder.",
      about: 'À propos de Qissati', notTherapy: "Qissati aide les familles et les enseignants à créer des histoires en images qui aident un enfant à savoir à quoi s'attendre. Ce n'est ni une thérapie, ni un traitement, ni un dispositif médical, et il ne remplace pas les conseils du thérapeute, du médecin ou de l'enseignant de votre enfant. Les histoires religieuses montrent des étapes simples ; pour les règles, demandez à votre imam.",
      credits: 'Crédits', creditsText: "Tous les dessins sont originaux, faits par Auress Labs. Aucun jeu de symboles tiers n'est utilisé. Vos photos et votre voix restent à vous et sur votre appareil.",
      erase: 'Tout effacer sur cet appareil', eraseQ: 'Effacer toutes vos histoires, photos et enregistrements de cet appareil ? Impossible à annuler.', erased: 'Tout a été effacé',
      offline: 'Fonctionne sans internet sur cet appareil.', offlineNot: 'Ouvrez Qissati une fois avec internet pour qu’il marche hors ligne.', ok: 'OK',
      langName: { en: 'anglaise', ar: 'arabe', fr: 'française' }, camErr: "Impossible d'ouvrir cette photo. Essayez-en une autre.",
      tipsH: 'Comment écrire une histoire en images', tipsLead: "Les histoires en images sont un moyen courant, à la maison et à l'école, d'aider un enfant à savoir ce qui va se passer. Ces conseils sont les nôtres ; adaptez-les avec l'enseignant ou le thérapeute de votre enfant.",
      tipsList: [
        ['Décrire, pas ordonner', "Dites ce qui se passe et ce que font les gens : « L'infirmière appelle mon prénom. » Évitez « Tu dois rester tranquille. »"],
        ['Une idée par page', 'Une phrase courte et une image par page. Cinq à huit pages suffisent.'],
        ["Les mots de l'enfant", "Écrivez à la première personne (« je »), avec les mots que votre enfant utilise à la maison."],
        ['Positif et vrai', "Dites ce que votre enfant peut faire : « Je peux mettre mon casque. » Ne promettez pas ce que vous ne pouvez pas tenir, comme « Ça ne fera pas mal. »"],
        ['De vraies photos', "Une photo de la vraie mosquée, de la clinique ou de la maison de mamie aide plus qu'un dessin. Les photos restent sur votre téléphone."],
        ['Une porte de sortie', "Ajoutez quoi faire si c'est trop : une pause, une pièce calme, tenir une main."],
        ['Lire avant, au calme', "Lisez-la ensemble quelques jours avant, quand votre enfant est détendu. Votre voix enregistrée aide."],
        ['Des étapes, pas des règles', 'Les histoires du wudu, de la prière et du Ramadan montrent des étapes simples. Pour les règles, demandez à votre imam.']
      ]
    }
  };

  // ---------------- state ----------------
  var uid = function () { return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3); };
  function guessLang() {
    try { var q = new URLSearchParams(location.search).get('lang'); if (own(T, q)) return q; } catch (e) {}
    var n = (navigator.language || 'en').slice(0, 2).toLowerCase();
    return own(T, n) ? n : 'ar';
  }
  function defaults() { return { v: 1, lang: guessLang(), theme: 'auto', ts: 1, still: false, speech: true, auto: false, g: 'm', stories: [] }; }
  var str = function (v, n) { return typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, n) : ''; };
  // cleanPage() / cleanStory(): rebuild from known fields only, with checked types and sizes (localStorage and story files)
  function cleanPage(o, media) {
    o = o && typeof o === 'object' && !Array.isArray(o) ? o : {};
    var okM = function (v) { return typeof v === 'string' && ID.test(v) && (!media || own(media, v)) ? v : null; };
    return { id: typeof o.id === 'string' && ID.test(o.id) ? o.id : uid(), t: str(o.t, LIM.text), p: own(P, o.p) ? o.p : null, e: EMOJI.indexOf(o.e) >= 0 ? o.e : null, ph: okM(o.ph), vo: okM(o.vo) };
  }
  function cleanStory(o, media) {
    if (!o || typeof o !== 'object' || Array.isArray(o) || !Array.isArray(o.pages)) return null;
    var seen = {}, pages = o.pages.slice(0, LIM.pages).map(function (p) { var c = cleanPage(p, media); if (seen[c.id]) c.id = uid(); seen[c.id] = 1; return c; });
    if (!pages.length) return null;
    return { id: typeof o.id === 'string' && ID.test(o.id) && o.id.slice(0, 2) !== 't-' ? o.id : uid(), title: str(o.title, LIM.title), lang: own(T, o.lang) ? o.lang : S0lang(), tpl: TPL.some(function (x) { return x.id === o.tpl; }) ? o.tpl : null, pages: pages, at: typeof o.at === 'number' && isFinite(o.at) ? o.at : Date.now() };
  }
  function S0lang() { return S ? S.lang : 'ar'; }
  function clean(o) {
    var d = defaults(); if (!o || typeof o !== 'object' || Array.isArray(o)) return d;
    if (own(T, o.lang)) d.lang = o.lang;
    if (['auto', 'light', 'dark'].indexOf(o.theme) >= 0) d.theme = o.theme;
    if ([1, 1.5, 2].indexOf(o.ts) >= 0) d.ts = o.ts;
    ['still', 'speech', 'auto'].forEach(function (k) { if (typeof o[k] === 'boolean') d[k] = o[k]; });
    d.g = o.g === 'f' ? 'f' : 'm';
    var ids = {};
    d.stories = Array.isArray(o.stories) ? o.stories.slice(0, LIM.stories).map(function (s) { return cleanStory(s); }).filter(function (s) { if (!s || ids[s.id]) return false; ids[s.id] = 1; return true; }) : [];
    return d;
  }
  var S = null;
  try { S = clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) { S = defaults(); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch (e) { toast(t('importBig')); return false; } }
  var ui = { view: null, id: null, pg: 0, sel: 0, q: '', from: null, end: false };

  // ---------------- photos and voices (IndexedDB) ----------------
  var dbp = null, urls = {}, busy = {};
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (ok, no) {
      try { var r = indexedDB.open('qissati', 1); r.onupgradeneeded = function () { r.result.createObjectStore('photos'); r.result.createObjectStore('voices'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; } catch (e) { no(e); }
    });
    return dbp;
  }
  function tx(store, mode, fn) { return db().then(function (d) { return new Promise(function (ok, no) { var x = d.transaction(store, mode), st = x.objectStore(store), r = fn(st); x.oncomplete = function () { ok(r && r.result); }; x.onerror = function () { no(x.error); }; x.onabort = function () { no(x.error); }; }); }); }
  var put = function (store, id, blob) { return tx(store, 'readwrite', function (st) { return st.put(blob, id); }); };
  var get = function (store, id) { return tx(store, 'readonly', function (st) { return st.get(id); }); };
  var del = function (store, id) { if (urls[id]) { URL.revokeObjectURL(urls[id]); delete urls[id]; } return tx(store, 'readwrite', function (st) { return st.delete(id); }); };
  var keys = function (store) { return tx(store, 'readonly', function (st) { return st.getAllKeys(); }); };
  // sweepMedia(): deletes photos and voices that no saved story uses (and that are not being written right now)
  function sweepMedia() {
    var used = {}; S.stories.forEach(function (s) { s.pages.forEach(function (p) { if (p.ph) used[p.ph] = 1; if (p.vo) used[p.vo] = 1; }); });
    ['photos', 'voices'].forEach(function (st) { keys(st).then(function (ks) { (ks || []).forEach(function (k) { if (!own(used, k) && !own(busy, k)) del(st, k).catch(function () {}); }); }).catch(function () {}); });
  }
  function hydrate(scope) {
    (scope || document).querySelectorAll('img[data-ph]:not([src])').forEach(function (img) {
      var id = img.getAttribute('data-ph');
      if (urls[id]) { img.src = urls[id]; return; }
      get('photos', id).then(function (b) { if (b) { urls[id] = urls[id] || URL.createObjectURL(b); img.src = urls[id]; } }).catch(function () {});
    });
  }
  // shrink(): every photo is redrawn on a canvas (max 1024 px, JPEG): smaller, and the camera's hidden details (such as GPS) are dropped
  function shrink(file) {
    return new Promise(function (ok, no) {
      var u = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var m = 1024, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, m / Math.max(w, h));
        if (!w || !h) { URL.revokeObjectURL(u); no(new Error('img')); return; }
        var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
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
  var dirOf = function (l) { return l === 'ar' ? 'rtl' : 'ltr'; };
  var tplById = function (id) { return TPL.filter(function (x) { return x.id === id; })[0] || null; };
  var storyById = function (id) { return S.stories.filter(function (s) { return s.id === id; })[0] || null; };
  // a ready-made story, in the app language, as a story object that is read but never saved
  function tplStory(tp, lang) { lang = lang || S.lang; return { id: 't-' + tp.id, title: L(tp.title, lang), lang: lang, tpl: tp.id, ro: true, pages: tp.pages.map(function (p, i) { return { id: 'p' + i, t: L(p.t, lang), p: p.p, e: null, ph: null, vo: null }; }) }; }
  function refStory(ref) { if (typeof ref !== 'string') return null; if (ref.slice(0, 2) === 't-') { var tp = tplById(ref.slice(2)); return tp ? tplStory(tp) : null; } return storyById(ref); }
  var sTitle = function (s) { return s.title || t('untitled'); };
  // nPages(): "1 page", "8 pages"; Arabic has its own forms for one, two, 3 to 10 and 11 or more
  function nPages(n) {
    if (S.lang === 'ar') return n === 1 ? 'صفحة واحدة' : n === 2 ? 'صفحتان' : n <= 10 ? n + ' صفحات' : n + ' صفحة';
    return n === 1 ? (S.lang === 'fr' ? '1 page' : '1 page') : t('pages', { n: n });
  }
  function pic(pg, big) {
    if (pg && pg.ph) return '<span class="pic' + (big ? ' big' : '') + '"><img alt="" data-ph="' + esc(pg.ph) + '"' + (urls[pg.ph] ? ' src="' + urls[pg.ph] + '"' : '') + '></span>';
    if (pg && pg.e) return '<span class="pic emo' + (big ? ' big' : '') + '"><span aria-hidden="true">' + esc(pg.e) + '</span></span>';
    if (pg && pg.p) return '<span class="pic' + (big ? ' big' : '') + '">' + qpicSvg(pg.p) + '</span>';
    return '<span class="pic none' + (big ? ' big' : '') + '">' + I.img + '</span>';
  }
  var coverOf = function (s) { return s.pages.filter(function (p) { return p.ph || p.e || p.p; })[0] || s.pages[0]; };
  var I = {
    stories: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5.5c3-1.5 6-1.5 9 .5v14c-3-2-6-2-9-.5zM21 5.5c-3-1.5-6-1.5-9 .5v14c3-2 6-2 9-.5z"/></svg>',
    tips: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>',
    adults: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
    read: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7h-2"/><path d="M7 14h10v7H7z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    img: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/></svg>',
    shapes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7.5" cy="7.5" r="4"/><path d="M13 20l4-8 4 8z"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><path d="M14 4h7v6h-7z"/></svg>',
    smile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c2 2 5 2 7 0"/><path d="M9 9.5h.01M15 9.5h.01" stroke-width="3"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    stop: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
    sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>',
    prev: '<svg class="flip" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    next: '<svg class="flip" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    again: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5"/></svg>',
    file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M4 20h16"/></svg>',
    open: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M7 9l5-5 5 5M4 20h16"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>'
  };
  var live = function (msg) { var l = document.getElementById('live'); l.textContent = ''; setTimeout(function () { l.textContent = msg; }, 60); };
  var tt;
  function toast(msg) { var el = document.getElementById('toast'); el.textContent = msg; el.hidden = false; clearTimeout(tt); tt = setTimeout(function () { el.hidden = true; }, 3200); live(msg); }
  var calm = function () { return S.still || matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var focusK = function (k) { var el = document.querySelector('[data-k="' + k + '"]'); if (el) { (el.matches('label') ? el.querySelector('input') : el).focus(); return true; } return false; };

  // ---------------- sound: recorded voice first, then the phone voice ----------------
  var canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  function voiceFor(l) {
    if (!canSpeak) return null;
    var vs = speechSynthesis.getVoices() || [];
    var m = vs.filter(function (v) { return (v.lang || '').toLowerCase().replace('_', '-').indexOf(l) === 0; });
    return m.filter(function (v) { return v.localService; })[0] || m[0] || null;
  }
  if (canSpeak) { speechSynthesis.getVoices(); speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', function () { if (ui.view === 'adults') render(true); }); }
  var curAudio = null, SPK = 0;
  function stopSound() { SPK++; if (curAudio) { try { curAudio.pause(); } catch (e) {} curAudio = null; } if (canSpeak) { try { speechSynthesis.cancel(); } catch (e) {} } }
  function playVoice(id) {
    return get('voices', id).then(function (b) {
      if (!b) throw new Error('none');
      return new Promise(function (ok, no) {
        var u = URL.createObjectURL(b), a = new Audio(u); curAudio = a;
        var end = function (good) { URL.revokeObjectURL(u); if (curAudio === a) curAudio = null; good ? ok() : no(new Error('play')); };
        a.onended = function () { end(true); }; a.onerror = function () { end(false); };
        var p = a.play(); if (p && p.catch) p.catch(function () { end(false); });
      });
    });
  }
  function ttsSay(text, lang) {
    var v = voiceFor(lang); if (!v || !text) return false;
    try { var u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = 0.85; speechSynthesis.speak(u); return true; } catch (e) { return false; }
  }
  // readPage(): the parent's recording first; the phone voice only when there is none (or it cannot play) and speech is on
  function readPage(pg, lang, quiet) {
    stopSound(); var gen = SPK;
    var fallback = function () { if (gen !== SPK) return; if (S.speech && ttsSay(pg.t, lang)) return; if (!quiet) toast(!S.speech ? t('noVoice') : !canSpeak ? t('noSpeech') : t('noVoiceLang', { l: T[S.lang].langName[lang] })); };
    if (pg.vo) playVoice(pg.vo).catch(fallback); else fallback();
  }

  // ---------------- views ----------------
  var TABS = ['stories', 'tips', 'adults'];
  var HASH = { stories: '#stories', tips: '#tips', adults: '#grown-ups' };
  function parseHash() {
    var h = location.hash || '', m;
    if ((m = /^#read\/([A-Za-z0-9_-]{1,40})$/.exec(h))) return { view: 'read', id: m[1] };
    if ((m = /^#edit\/([A-Za-z0-9_-]{1,40})$/.exec(h))) return { view: 'edit', id: m[1] };
    for (var k in HASH) if (h === HASH[k]) return { view: k };
    return { view: 'stories' };
  }

  function storyCard(s) {
    var n = s.pages.length;
    return '<li class="scard"><span class="cover">' + pic(coverOf(s)) + '</span><div class="sbody"><h3 lang="' + s.lang + '" dir="' + dirOf(s.lang) + '">' + esc(sTitle(s)) + '</h3><p class="meta">' + esc(nPages(n)) + '</p>' +
      '<div class="row"><a class="btn pri" href="#read/' + esc(s.id) + '" data-k="r-' + esc(s.id) + '">' + I.read + esc(t('read')) + '<span class="sr">: ' + esc(sTitle(s)) + '</span></a>' +
      '<a class="btn" href="#edit/' + esc(s.id) + '" data-k="e-' + esc(s.id) + '">' + I.edit + esc(t('edit')) + '<span class="sr">: ' + esc(sTitle(s)) + '</span></a></div></div></li>';
  }
  function revNote(id) {
    var r = own(REV, id) ? REV[id] : null; if (!r) return '';
    return '<p class="rev">' + esc(r.status === 'reviewed' && r.date ? t('revDone', { d: r.date }) : t('revPending')) + '</p>';
  }
  function tplCard(tp) {
    var s = tplStory(tp);
    return '<li class="scard"><span class="cover">' + pic({ p: tp.cover }) + '</span><div class="sbody"><h3>' + esc(s.title) + '</h3><p class="meta">' + esc(nPages(s.pages.length)) + '</p>' + (tp.faith ? revNote(tp.id) : '') +
      '<div class="row"><a class="btn" href="#read/t-' + esc(tp.id) + '" data-k="r-t-' + esc(tp.id) + '">' + I.read + esc(t('read')) + '<span class="sr">: ' + esc(s.title) + '</span></a>' +
      '<button type="button" class="btn pri" data-act="makeMine" data-id="' + esc(tp.id) + '" data-k="m-' + esc(tp.id) + '">' + I.edit + esc(t('makeMine')) + '<span class="sr">: ' + esc(s.title) + '</span></button></div></div></li>';
  }
  function lists() {
    var q = ui.q.trim().toLowerCase(), m = function (s) { return !q || s.toLowerCase().indexOf(q) >= 0; };
    var mine = S.stories.slice().sort(function (a, b) { return b.at - a.at; }).filter(function (s) { return m(sTitle(s)); });
    var tps = TPL.filter(function (tp) { return m(L(tp.title)) || m(L(tp.title, 'en')); });
    var h = '<section aria-labelledby="hMine"><h2 id="hMine" class="sec">' + esc(t('mine')) + '</h2>';
    h += mine.length ? '<ul class="cards">' + mine.map(storyCard).join('') + '</ul>' : '<p class="empty">' + esc(q ? t('noMatch', { x: ui.q.trim() }) : t('noMine')) + '</p>';
    h += '<div class="row"><button type="button" class="btn" data-act="newStory" data-k="newStory">' + I.plus + esc(t('newStory')) + '</button><label class="btn" data-k="import">' + I.open + esc(t('openFile')) + '<input class="sr" type="file" data-chg="import"></label></div></section>';
    h += '<section aria-labelledby="hReady"><h2 id="hReady" class="sec">' + esc(t('ready')) + '</h2>';
    h += tps.length ? '<ul class="cards">' + tps.map(tplCard).join('') + '</ul>' : '<p class="empty">' + esc(t('noMatch', { x: ui.q.trim() })) + '</p>';
    return h + '</section>';
  }
  function vStories() {
    var h = '<div class="hd"><h1 id="h" tabindex="-1">' + esc(t('libH')) + '</h1></div><p class="hint">' + esc(t('libHint')) + '</p>';
    h += '<div class="searchbox"><label for="q" class="sr">' + esc(t('search')) + '</label>' + I.search + '<input type="search" id="q" data-k="q" autocomplete="off" placeholder="' + esc(t('search')) + '" value="' + esc(ui.q) + '"></div>';
    return h + '<div id="lists">' + lists() + '</div>';
  }

  function vTips() {
    var h = '<div class="hd"><h1 id="h" tabindex="-1">' + esc(t('tipsH')) + '</h1></div><p class="hint">' + esc(t('tipsLead')) + '</p><ol class="tips">';
    h += T[S.lang].tipsList.map(function (x, i) { return '<li class="card"><span class="no" aria-hidden="true">' + (i + 1) + '</span><div><h2>' + esc(x[0]) + '</h2><p>' + esc(x[1]) + '</p></div></li>'; }).join('');
    return h + '</ol><div class="row" style="margin-top:16px"><a class="btn pri" href="#stories">' + I.stories + esc(t('stories')) + '</a></div>';
  }

  // ----- read mode -----
  function vRead() {
    var s = refStory(ui.id); if (!s) { location.replace('#stories'); return ''; }
    var n = s.pages.length; if (ui.pg >= n) ui.pg = n - 1; if (ui.pg < 0) ui.pg = 0;
    var back = ui.from || '#stories', h = '<div class="reader">';
    h += '<div class="rbar"><a class="iconbtn" href="' + esc(back) + '" data-k="close" aria-label="' + esc(t('close')) + '">' + I.x + '</a><h1 id="h" tabindex="-1" lang="' + s.lang + '" dir="' + dirOf(s.lang) + '">' + esc(sTitle(s)) + '</h1>' +
      (ui.end ? '' : '<span class="pno">' + esc(t('pageOf', { n: ui.pg + 1, t: n })) + '</span>') + '</div>';
    if (ui.end) {
      h += '<div class="rpage end"><span class="pic big">' + qpicSvg('star') + '</span><p class="rtext">' + esc(t('theEnd')) + '</p></div>';
      h += '<div class="rnav"><button type="button" class="btn big pri" data-act="again" data-k="again">' + I.again + esc(t('again')) + '</button><a class="btn big" href="' + esc(back) + '" data-k="toBack">' + esc(back.indexOf('#edit/') === 0 ? t('toEdit') : t('toLib')) + '</a></div>';
      return h + '</div>';
    }
    var pg = s.pages[ui.pg];
    h += '<div class="rpage" id="rpage">' + pic(pg, true) + '<p class="rtext" lang="' + s.lang + '" dir="' + dirOf(s.lang) + '">' + esc(pg.t) + '</p></div>';
    h += '<div class="dots" aria-hidden="true">' + s.pages.map(function (x, i) { return '<span' + (i === ui.pg ? ' class="on"' : '') + '></span>'; }).join('') + '</div>';
    h += '<div class="rnav"><button type="button" class="btn big" data-act="prev" data-k="prev"' + (ui.pg ? '' : ' disabled') + '>' + I.prev + esc(t('back')) + '</button>' +
      '<button type="button" class="btn big" data-act="say" data-k="say">' + I.sound + esc(t('readAloud')) + '</button>' +
      '<button type="button" class="btn big pri next" data-act="next" data-k="next">' + esc(t('next')) + I.next + '</button></div>';
    return h + '</div>';
  }
  function turn(d) {
    var s = refStory(ui.id); if (!s) return;
    stopSound();
    if (ui.end) { if (d < 0) { ui.end = false; ui.pg = s.pages.length - 1; } else return; }
    else if (d > 0 && ui.pg >= s.pages.length - 1) { ui.end = true; }
    else { var j = ui.pg + d; if (j < 0) return; ui.pg = j; }
    render(false);
    var rp = document.getElementById('rpage'); if (rp && !calm()) rp.classList.add('in');
    focusK(ui.end ? 'again' : (d < 0 && !ui.pg ? 'next' : (d > 0 ? 'next' : 'prev'))) || focusK('next');
    live(ui.end ? t('theEnd') : t('pageOf', { n: ui.pg + 1, t: s.pages.length }) + '. ' + s.pages[ui.pg].t);
    if (!ui.end && S.auto) readPage(s.pages[ui.pg], s.lang, true);
  }

  // ----- editor -----
  function vEdit() {
    var s = storyById(ui.id); if (!s) { location.replace('#stories'); return ''; }
    if (ui.sel >= s.pages.length) ui.sel = s.pages.length - 1; if (ui.sel < 0) ui.sel = 0;
    var pg = s.pages[ui.sel], n = s.pages.length, sl = s.lang, h = '';
    h += '<div class="hd"><h1 id="h" tabindex="-1">' + esc(t('editH')) + '</h1><a class="btn pri" href="#read/' + esc(s.id) + '" data-k="readStory">' + I.read + esc(t('readStory')) + '</a></div>';
    h += '<div class="card stack"><div class="field"><label for="st">' + esc(t('titleL')) + '</label><input type="text" id="st" data-k="st" maxlength="' + LIM.title + '" autocomplete="off" lang="' + sl + '" dir="' + dirOf(sl) + '" value="' + esc(s.title) + '" data-chg="title"></div>' +
      '<div><p class="lab" id="slL">' + esc(t('storyLang')) + '</p><div class="seg" role="group" aria-labelledby="slL">' + [['ar', 'العربية'], ['en', 'English'], ['fr', 'Français']].map(function (o) { return '<button type="button" class="chip" lang="' + o[0] + '" data-act="slang" data-v="' + o[0] + '" data-k="sl' + o[0] + '" aria-pressed="' + (sl === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div></div></div>';
    h += '<div class="ed"><section class="strip" aria-labelledby="pL"><h2 id="pL" class="sec">' + esc(t('pagesL')) + '</h2><ol>' + s.pages.map(function (p, i) {
      return '<li><button type="button" class="thumb" data-act="sel" data-i="' + i + '" data-k="pg-' + esc(p.id) + '" aria-current="' + (i === ui.sel ? 'true' : 'false') + '">' + pic(p) + '<span><b>' + esc(t('page', { n: i + 1 })) + '</b><span class="tx" lang="' + sl + '" dir="' + dirOf(sl) + '">' + esc(p.t || '…') + '</span></span></button></li>';
    }).join('') + '</ol><button type="button" class="btn" data-act="addPage" data-k="addPage"' + (n >= LIM.pages ? ' disabled' : '') + '>' + I.plus + esc(t('addPage')) + '</button></section>';
    // the page editor
    h += '<section class="card pe" aria-labelledby="peH"><h2 id="peH">' + esc(t('pageOf', { n: ui.sel + 1, t: n })) + '</h2>';
    h += '<div class="prev">' + pic(pg, true) + '<p class="ptext" id="ptext" lang="' + sl + '" dir="' + dirOf(sl) + '">' + esc(pg.t) + '</p></div>';
    h += '<div class="field"><label for="pt">' + esc(t('textL')) + '</label><textarea id="pt" data-k="pt" rows="3" maxlength="' + LIM.text + '" lang="' + sl + '" dir="' + dirOf(sl) + '" data-chg="ptext" aria-describedby="ptH">' + esc(pg.t) + '</textarea><p class="small" id="ptH">' + esc(t('textHint')) + '</p></div>';
    h += '<h3>' + esc(t('picture')) + '</h3><div class="row">' +
      '<label class="btn" data-k="cam">' + I.cam + esc(t('takePhoto')) + '<input class="sr" type="file" accept="image/*" capture="environment" data-chg="photo"></label>' +
      '<label class="btn" data-k="file">' + I.img + esc(t('choosePhoto')) + '<input class="sr" type="file" accept="image/*" data-chg="photo"></label>' +
      '<button type="button" class="btn" data-act="pickSym" data-k="pickSym">' + I.shapes + esc(t('ourPics')) + '</button>' +
      '<button type="button" class="btn" data-act="pickEmo" data-k="pickEmo">' + I.smile + esc(t('emoji')) + '</button>' +
      (pg.ph || pg.e || pg.p ? '<button type="button" class="btn ghost" data-act="rmPic" data-k="rmPic">' + I.trash + esc(t('removePic')) + '</button>' : '') + '</div>';
    var recOn = REC.pid === pg.id;
    h += '<h3>' + esc(t('voice')) + '</h3><p class="small">' + esc(t('recHint', { n: LIM.recSec })) + '</p><p class="vstate' + (recOn ? ' on' : '') + '" role="status">' + esc(recOn ? t('recording') : pg.vo ? t('hasVoice') : t('noVoice')) + '</p><div class="row">' +
      (recOn ? '<button type="button" class="btn pri rec" data-act="recStop" data-k="recStop">' + I.stop + esc(t('stop')) + '</button>'
        : '<button type="button" class="btn" data-act="recGo" data-k="recGo"' + (REC.pid ? ' disabled' : '') + '>' + I.mic + esc(t('rec')) + '</button>') +
      (pg.vo && !recOn ? '<button type="button" class="btn" data-act="playVo" data-k="playVo">' + I.sound + esc(t('play')) + '</button><button type="button" class="btn ghost" data-act="delVo" data-k="delVo">' + I.trash + esc(t('delVoice')) + '</button>' : '') + '</div>';
    h += '<div class="row sep"><button type="button" class="btn" data-act="mv" data-d="-1" data-k="mv-"' + (ui.sel ? '' : ' disabled') + '>' + I.prev + esc(t('earlier')) + '</button>' +
      '<button type="button" class="btn" data-act="mv" data-d="1" data-k="mv+"' + (ui.sel < n - 1 ? '' : ' disabled') + '>' + esc(t('later')) + I.next + '</button>' +
      '<button type="button" class="btn danger" data-act="delPage" data-k="delPage">' + I.trash + esc(t('delPage')) + '</button></div></section></div>';
    h += '<div class="card row end2"><button type="button" class="btn" data-act="print" data-k="print">' + I.print + esc(t('print')) + '</button><button type="button" class="btn" data-act="share" data-k="share">' + I.file + esc(t('share')) + '</button><button type="button" class="btn danger" data-act="delStory" data-k="delStory">' + I.trash + esc(t('delStory')) + '</button></div>';
    return h;
  }

  function vAdults() {
    var h = '<div class="hd"><h1 id="h" tabindex="-1">' + esc(t('adults')) + '</h1></div><div class="set">';
    var seg = function (act, val, opts, lab) { return '<div class="seg" role="group" aria-label="' + esc(lab) + '">' + opts.map(function (o) { return '<button type="button" class="chip" data-act="' + act + '" data-v="' + o[0] + '" data-k="' + act + o[0] + '" aria-pressed="' + (String(val) === String(o[0])) + '"' + (o[2] ? ' lang="' + o[2] + '"' : '') + '>' + esc(o[1]) + '</button>'; }).join('') + '</div>'; };
    var sw = function (k, label) { return '<label class="switch"><span>' + esc(label) + '</span><input type="checkbox" data-chg="sw" data-v="' + k + '" data-k="sw' + k + '"' + (S[k] ? ' checked' : '') + '></label>'; };
    h += '<section class="card" aria-labelledby="sL"><h2 id="sL">' + esc(t('language')) + '</h2>' + seg('lang', S.lang, [['ar', 'العربية', 'ar'], ['en', 'English', 'en'], ['fr', 'Français', 'fr']], t('language')) +
      '<h2 style="margin-top:18px" id="sG">' + esc(t('child')) + '</h2><p>' + esc(t('childHint')) + '</p>' + seg('g', S.g, [['m', t('boy')], ['f', t('girl')]], t('child')) + '</section>';
    h += '<section class="card" aria-labelledby="sD"><h2 id="sD">' + esc(t('display')) + '</h2><p class="lab">' + esc(t('colours')) + '</p>' + seg('theme', S.theme, [['auto', t('auto')], ['light', t('light')], ['dark', t('dark')]], t('colours')) +
      '<p class="lab" style="margin-top:12px">' + esc(t('textSize')) + '</p>' + seg('ts', S.ts, [[1, t('ts1')], [1.5, t('ts2')], [2, t('ts3')]], t('textSize')) +
      '<div style="margin-top:10px">' + sw('still', t('still')) + '</div></section>';
    var v = voiceFor(S.lang), ln = T[S.lang].langName[S.lang];
    h += '<section class="card" aria-labelledby="sS"><h2 id="sS">' + esc(t('speech')) + '</h2>' + sw('speech', t('speak')) + sw('auto', t('autoRead')) +
      '<p class="' + (v ? '' : 'warn') + '" style="margin-top:8px">' + esc(!canSpeak ? t('noSpeech') : v ? t('voiceOk', { l: ln }) : t('voiceNo', { l: ln })) + '</p>' +
      '<button type="button" class="btn" data-act="tryVoice" data-k="tryVoice"' + (S.speech && v ? '' : ' disabled') + '>' + I.sound + esc(t('tryVoice')) + '</button>' +
      '<p style="margin-top:10px">' + esc(navigator.serviceWorker && navigator.serviceWorker.controller ? t('offline') : t('offlineNot')) + '</p></section>';
    h += '<section class="card" aria-labelledby="sV" id="privacy"><h2 id="sV">' + esc(t('privacy')) + '</h2><p class="note">' + esc(t('privacyText')) + '</p>' +
      '<h2 style="margin-top:16px">' + esc(t('about')) + '</h2><p>' + esc(t('notTherapy')) + '</p>' +
      '<h2 style="margin-top:16px">' + esc(t('credits')) + '</h2><p>' + esc(t('creditsText')) + '</p>' +
      '<button type="button" class="btn danger" data-act="erase" data-k="erase">' + I.trash + esc(t('erase')) + '</button></section>';
    return h + '</div><p class="foot"><a href="../">Qissati</a> · <a href="/privacy/qissati/' + (S.lang === 'en' ? '' : '?lang=' + S.lang) + '">' + esc(t('privacy')) + '</a> · Auress Labs</p>';
  }

  // ---------------- render ----------------
  function apply() {
    root.lang = S.lang; root.dir = dirOf(S.lang);
    if (S.theme === 'auto') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', S.theme);
    root.classList.toggle('ts15', S.ts === 1.5); root.classList.toggle('ts2', S.ts === 2); root.classList.toggle('still', !!S.still);
    root.classList.toggle('reading', ui.view === 'read');
    var dark = S.theme === 'dark' || (S.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.querySelector('meta[name=theme-color]').content = dark ? '#151319' : '#F6F3EF';
    var vt = ui.view === 'read' ? (refStory(ui.id) ? sTitle(refStory(ui.id)) : t('stories')) : ui.view === 'edit' ? t('editH') : t(ui.view);
    document.title = t('app') + ' · ' + vt;
    document.getElementById('skip').textContent = t('skip');
    document.getElementById('bname').textContent = t('app');
    document.querySelectorAll('#langs button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === S.lang); });
    var nav = document.getElementById('nav'), cur = ui.view === 'edit' || ui.view === 'read' ? 'stories' : ui.view;
    nav.setAttribute('aria-label', t('app')); nav.hidden = ui.view === 'read';
    nav.innerHTML = TABS.map(function (k) { return '<a href="' + HASH[k] + '"' + (cur === k ? ' aria-current="page"' : '') + '>' + I[k] + '<span>' + esc(t(k)) + '</span></a>'; }).join('');
  }
  function render(keep) {
    var a = document.activeElement, fk = keep && a && a.getAttribute ? a.getAttribute('data-k') : null;
    apply();
    var m = document.getElementById('main');
    m.innerHTML = { stories: vStories, tips: vTips, read: vRead, edit: vEdit, adults: vAdults }[ui.view]();
    hydrate(m);
    if (fk) { var el = m.querySelector('[data-k="' + fk + '"]'); if (el && !el.disabled) (el.matches('label') ? el.querySelector('input') : el).focus(); else { var h = document.getElementById('h'); h && h.focus(); } }
  }
  function go() {
    var r = parseHash(), changed = r.view !== ui.view || r.id !== ui.id, prev = ui.view, prevId = ui.id;
    if (changed) {
      stopSound(); if (REC.pid) recStop(true); closeDlg();
      if (r.view === 'read') { ui.pg = 0; ui.end = false; ui.from = prev === 'edit' && prevId === r.id ? '#edit/' + r.id : '#stories'; }
      if (r.view === 'edit' && !(prev === 'read' && prevId === r.id)) ui.sel = 0;
    }
    ui.view = r.view; ui.id = r.id || null;
    render(false);
    if (changed && go.ready) {
      window.scrollTo(0, 0);
      if (r.view === 'read') { focusK('next'); var s = refStory(ui.id); if (s && S.auto) readPage(s.pages[0], s.lang, true); }
      else if (r.view === 'stories' && prev === 'read' && prevId) { focusK('r-' + prevId) || focusH(); }
      else if (r.view === 'stories' && prev === 'edit' && prevId) { focusK('e-' + prevId) || focusH(); }
      else focusH();
    }
    go.ready = true;
  }
  var focusH = function () { var h = document.getElementById('h'); h && h.focus({ preventScroll: true }); };

  // ---------------- dialog (pictures, emoji, print, share) ----------------
  var dlg = document.getElementById('dlg'), dlgBack = null, dlgCb = null;
  function openDlg(title, body, cb) {
    dlgBack = document.activeElement; dlgCb = cb || null;
    document.getElementById('dlgT').textContent = title;
    document.getElementById('dlgX').setAttribute('aria-label', t('close'));
    document.getElementById('dlgB').innerHTML = body; hydrate(dlg);
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    var f = dlg.querySelector('.body [data-pick], .body input, .body button'); f && f.focus();
  }
  function closeDlg() { if (!dlg.open) return; if (dlg.close) dlg.close(); else { dlg.removeAttribute('open'); onDlgClose(); } }
  function onDlgClose() { dlgCb = null; if (dlgBack && document.contains(dlgBack)) dlgBack.focus(); else focusH(); }
  dlg.addEventListener('close', onDlgClose);
  dlg.addEventListener('click', function (e) {
    if (e.target === dlg || e.target.closest('#dlgX')) { closeDlg(); return; }
    var b = e.target.closest('[data-pick]'); if (!b) return;
    var cb = dlgCb; dlgCb = null; var v = b.getAttribute('data-pick'); closeDlg(); cb && cb(v);
  });
  function symPicker(cb) {
    var h = Object.keys(GROUPS).map(function (g) {
      return '<p class="sec">' + esc(t('g_' + g)) + '</p><div class="pgrid">' + GROUPS[g].filter(function (k) { return own(P, k); }).map(function (k) { return '<button type="button" data-pick="' + k + '">' + pic({ p: k }) + '<span>' + esc(L(P[k].l)) + '</span></button>'; }).join('') + '</div>';
    }).join('');
    openDlg(t('choose'), h, cb);
  }
  function emoPicker(cb) { openDlg(t('chooseEmoji'), '<div class="egrid">' + EMOJI.map(function (e, i) { return '<button type="button" data-pick="' + i + '" aria-label="' + esc(t('emoji')) + ' ' + (i + 1) + '"><span aria-hidden="true">' + e + '</span></button>'; }).join('') + '</div>', cb); }

  // ---------------- voice recording (from Sawti) ----------------
  var REC = { mr: null, stream: null, timer: null, pid: null };
  function recStop(discard) {
    clearTimeout(REC.timer);
    if (REC.mr) { var mr = REC.mr; REC.mr = null; mr.__discard = !!discard; try { mr.state !== 'inactive' && mr.stop(); } catch (e) {} }
    if (REC.stream) { REC.stream.getTracks().forEach(function (x) { x.stop(); }); REC.stream = null; }
    if (discard) REC.pid = null;
  }
  function recGo() {
    var s = storyById(ui.id), pg = s && s.pages[ui.sel]; if (!pg) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { toast(t('noRec')); return; }
    stopSound();
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      if (ui.view !== 'edit' || ui.id !== s.id) { stream.getTracks().forEach(function (x) { x.stop(); }); return; }
      var types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'], mime = '';
      for (var i = 0; i < types.length; i++) if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(types[i])) { mime = types[i]; break; }
      var mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream), parts = [], pid = pg.id, sid = s.id;
      mr.ondataavailable = function (ev) { if (ev.data && ev.data.size) parts.push(ev.data); };
      mr.onstop = function () {
        REC.pid = null;
        if (mr.__discard) return;
        var type = (mr.mimeType || mime || 'audio/webm').split(';')[0], blob = new Blob(parts, { type: type });
        var done = function () { if (ui.view === 'edit' && ui.id === sid) { render(false); focusK('playVo') || focusK('recGo'); } };
        if (!blob.size || blob.size > LIM.snd) { done(); return; }
        var id = uid(); busy[id] = 1;
        put('voices', id, blob).then(function () {
          var st = storyById(sid), p = st && st.pages.filter(function (x) { return x.id === pid; })[0];
          if (p) { p.vo = id; st.at = Date.now(); save(); toast(t('saved')); }
          delete busy[id]; sweepMedia(); done();
        }).catch(function () { delete busy[id]; toast(t('importBig')); done(); });
      };
      REC.mr = mr; REC.stream = stream; REC.pid = pg.id; mr.start();
      REC.timer = setTimeout(function () { recStop(false); }, LIM.recSec * 1000);
      render(false); focusK('recStop');
    }).catch(function () { toast(t('micErr')); });
  }

  // ---------------- actions ----------------
  function curStory() { return storyById(ui.id); }
  function curPage() { var s = curStory(); return s ? s.pages[ui.sel] : null; }
  function touch(s) { s.at = Date.now(); save(); }
  function newStoryFrom(pages, title, tpl) {
    if (S.stories.length >= LIM.stories) { toast(t('limStories', { n: LIM.stories })); return null; }
    var s = { id: uid(), title: title, lang: S.lang, tpl: tpl || null, pages: pages, at: Date.now() };
    S.stories.push(s); if (!save()) { S.stories.pop(); return null; }
    return s;
  }
  var A = {
    makeMine: function (el) {
      var tp = tplById(el.getAttribute('data-id')); if (!tp) return;
      var v = tplStory(tp), s = newStoryFrom(v.pages.map(function (p) { return { id: uid(), t: p.t, p: p.p, e: null, ph: null, vo: null }; }), v.title, tp.id);
      if (s) { try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {} location.hash = '#edit/' + s.id; toast(t('saved')); }
    },
    newStory: function () { var s = newStoryFrom([{ id: uid(), t: '', p: null, e: null, ph: null, vo: null }], '', null); if (s) { location.hash = '#edit/' + s.id; setTimeout(function () { focusK('st'); }, 30); } },
    prev: function () { turn(-1); }, next: function () { turn(1); },
    again: function () { ui.end = false; ui.pg = 0; render(false); focusK('next'); var s = refStory(ui.id); if (s && S.auto) readPage(s.pages[0], s.lang, true); },
    say: function () { var s = refStory(ui.id); if (s && !ui.end) readPage(s.pages[ui.pg], s.lang); },
    sel: function (el) { ui.sel = +el.getAttribute('data-i'); render(false); focusK('pt'); },
    slang: function (el) { var s = curStory(); s.lang = el.getAttribute('data-v'); touch(s); render(true); },
    addPage: function () {
      var s = curStory(); if (s.pages.length >= LIM.pages) { toast(t('limPages', { n: LIM.pages })); return; }
      s.pages.splice(ui.sel + 1, 0, { id: uid(), t: '', p: null, e: null, ph: null, vo: null }); ui.sel++; touch(s); render(false); focusK('pt'); live(t('pageOf', { n: ui.sel + 1, t: s.pages.length }));
    },
    mv: function (el) {
      var s = curStory(), i = ui.sel, j = i + (+el.getAttribute('data-d')); if (j < 0 || j >= s.pages.length) return;
      var x = s.pages.splice(i, 1)[0]; s.pages.splice(j, 0, x); ui.sel = j; touch(s);
      var k = el.getAttribute('data-k'); render(false); if (!focusK(k) || document.activeElement.disabled) focusK(k === 'mv-' ? 'mv+' : 'mv-');
      live(t('pageOf', { n: j + 1, t: s.pages.length }));
    },
    delPage: function () {
      var s = curStory(); if (s.pages.length < 2) { toast(t('onePage')); return; }
      if (!confirm(t('delPageQ', { n: ui.sel + 1 }))) return;
      s.pages.splice(ui.sel, 1); if (ui.sel >= s.pages.length) ui.sel = s.pages.length - 1; touch(s); sweepMedia(); render(false); focusK('pg-' + s.pages[ui.sel].id); toast(t('deleted'));
    },
    pickSym: function () { symPicker(function (k) { var p = curPage(); if (!p || !own(P, k)) return; p.p = k; p.e = null; p.ph = null; touch(curStory()); sweepMedia(); render(false); focusK('pickSym'); }); },
    pickEmo: function () { emoPicker(function (i) { var p = curPage(), e = EMOJI[+i]; if (!p || !e) return; p.e = e; p.p = null; p.ph = null; touch(curStory()); sweepMedia(); render(false); focusK('pickEmo'); }); },
    rmPic: function () { var p = curPage(); p.p = null; p.e = null; p.ph = null; touch(curStory()); sweepMedia(); render(false); focusK('pickSym'); },
    recGo: function () { recGo(); },
    recStop: function () { recStop(false); },
    playVo: function () { var p = curPage(); if (p && p.vo) { stopSound(); playVoice(p.vo).catch(function () {}); } },
    delVo: function () { var p = curPage(); p.vo = null; touch(curStory()); sweepMedia(); render(false); focusK('recGo'); toast(t('deleted')); },
    delStory: function () {
      var s = curStory(); if (!confirm(t('delStoryQ', { x: sTitle(s) }))) return;
      S.stories = S.stories.filter(function (x) { return x !== s; }); save(); sweepMedia(); location.hash = '#stories'; toast(t('deleted'));
    },
    print: function () {
      openDlg(t('printH'), '<p>' + esc(t('printHint')) + '</p><fieldset class="radios"><legend>' + esc(t('layout')) + '</legend>' +
        '<label><input type="radio" name="lay" value="1" checked> ' + esc(t('lay1')) + '</label><label><input type="radio" name="lay" value="2"> ' + esc(t('lay2')) + '</label></fieldset>' +
        '<div class="row end"><button type="button" class="btn" data-act="dlgCancel">' + esc(t('cancel')) + '</button><button type="button" class="btn pri" data-act="printGo">' + I.print + esc(t('printGo')) + '</button></div>');
    },
    printGo: function () { var r = dlg.querySelector('input[name=lay]:checked'), lay = r && r.value === '2' ? 2 : 1; closeDlg(); doPrint(curStory(), lay); },
    share: function () {
      openDlg(t('share'), '<p>' + esc(t('shareP')) + '</p><p class="note warnbox">' + esc(t('shareWarn')) + '</p><label class="switch"><span>' + esc(t('withMedia')) + '</span><input type="checkbox" id="xm" checked></label>' +
        '<div class="row end"><button type="button" class="btn" data-act="dlgCancel">' + esc(t('cancel')) + '</button><button type="button" class="btn pri" data-act="shareGo">' + I.file + esc(t('shareGo')) + '</button></div>');
    },
    shareGo: function () { var m = document.getElementById('xm'), media = m ? m.checked : true; closeDlg(); doExport(curStory(), media); },
    dlgCancel: function () { closeDlg(); },
    lang: function (el) { S.lang = el.getAttribute('data-v'); save(); render(true); },
    g: function (el) { S.g = el.getAttribute('data-v'); save(); render(true); },
    theme: function (el) { S.theme = el.getAttribute('data-v'); save(); render(true); },
    ts: function (el) { S.ts = +el.getAttribute('data-v'); save(); render(true); },
    tryVoice: function () { stopSound(); ttsSay(t('tryText'), S.lang); },
    erase: function () {
      if (!confirm(t('eraseQ'))) return;
      Promise.all(['photos', 'voices'].map(function (st) { return keys(st).then(function (ks) { return Promise.all((ks || []).map(function (k) { return del(st, k); })); }); })).catch(function () {}).then(function () {
        var keep = { lang: S.lang, theme: S.theme, ts: S.ts, still: S.still }; S = defaults(); Object.keys(keep).forEach(function (k) { S[k] = keep[k]; }); save(); render(false); toast(t('erased')); focusH();
      });
    }
  };
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]'); if (!el || el.disabled || !A[el.getAttribute('data-act')]) return;
    A[el.getAttribute('data-act')](el);
  });
  var tSave = null;
  document.addEventListener('input', function (e) {
    var el = e.target, k = el.getAttribute && el.getAttribute('data-chg');
    if (el.id === 'q') { ui.q = el.value.slice(0, 60); document.getElementById('lists').innerHTML = lists(); hydrate(document.getElementById('lists')); return; }
    if (k === 'ptext') {
      var p = curPage(); if (!p) return; p.t = str(el.value, LIM.text);
      document.getElementById('ptext').textContent = p.t;
      var th = document.querySelector('[data-k="pg-' + p.id + '"] .tx'); if (th) th.textContent = p.t || '…';
      clearTimeout(tSave); tSave = setTimeout(function () { touch(curStory()); }, 400);
    }
    if (k === 'title') { var s = curStory(); if (!s) return; s.title = str(el.value, LIM.title); clearTimeout(tSave); tSave = setTimeout(function () { touch(s); }, 400); }
  });
  document.addEventListener('change', function (e) {
    var el = e.target, k = el.getAttribute && el.getAttribute('data-chg'); if (!k) return;
    if (k === 'ptext' || k === 'title') { clearTimeout(tSave); var s0 = curStory(); s0 && touch(s0); }
    if (k === 'sw') { S[el.getAttribute('data-v')] = el.checked; save(); render(true); }
    if (k === 'photo' && el.files && el.files[0]) {
      var s = curStory(), p = curPage(); if (!p) return; var pid = p.id, sid = s.id;
      shrink(el.files[0]).then(function (b) {
        var id = uid(); busy[id] = 1;
        return put('photos', id, b).then(function () {
          var st = storyById(sid), pg = st && st.pages.filter(function (x) { return x.id === pid; })[0];
          if (pg) { urls[id] = URL.createObjectURL(b); pg.ph = id; pg.p = null; pg.e = null; touch(st); toast(t('saved')); }
          delete busy[id]; sweepMedia();
          if (ui.view === 'edit' && ui.id === sid) { render(false); focusK('pt'); }
        }).catch(function (x) { delete busy[id]; throw x; });
      }).catch(function () { toast(t('camErr')); });
      try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (x) {}
    }
    if (k === 'import' && el.files && el.files[0]) { readImport(el.files[0]); el.value = ''; }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && dlg.open) { closeDlg(); return; }
    if (ui.view !== 'read' || dlg.open || e.altKey || e.ctrlKey || e.metaKey) return;
    var rtl = root.dir === 'rtl';
    if (e.key === 'ArrowRight') { e.preventDefault(); turn(rtl ? -1 : 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); turn(rtl ? 1 : -1); }
    else if (e.key === 'Escape') { e.preventDefault(); location.hash = ui.from || '#stories'; }
  });
  // swipe in read mode: towards the reading direction turns the page
  var sw0 = null;
  document.addEventListener('pointerdown', function (e) { sw0 = ui.view === 'read' && e.isPrimary && e.pointerType !== 'mouse' && e.target.closest('.reader') ? { x: e.clientX, y: e.clientY } : null; });
  document.addEventListener('pointerup', function (e) {
    if (!sw0 || ui.view !== 'read') return; var dx = e.clientX - sw0.x, dy = e.clientY - sw0.y; sw0 = null;
    if (Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx) * 0.7) return;
    var fwd = root.dir === 'rtl' ? dx > 0 : dx < 0; turn(fwd ? 1 : -1);
  });
  document.addEventListener('pointercancel', function () { sw0 = null; });

  // ---------------- print (Jadwali print, one story page per sheet or an A5 booklet) ----------------
  function doPrint(s, lay) {
    if (!s) return;
    var pr = document.getElementById('print'), ps = document.getElementById('pstyle');
    ps.textContent = '@media print{@page{size:A4 ' + (lay === 2 ? 'landscape' : 'portrait') + ';margin:10mm}}';
    pr.className = lay === 2 ? 'lay2' : 'lay1'; pr.setAttribute('dir', dirOf(s.lang)); pr.setAttribute('lang', s.lang);
    var tl = function (k) { return t(k, null, s.lang); };
    var sheet = function (inner, cls) { return '<section class="sheet ' + (cls || '') + '">' + inner + '</section>'; };
    var h = sheet('<h1>' + esc(sTitle(s)) + '</h1>' + pic(coverOf(s), true) + '<p class="who">' + esc(tl('printName')) + ' ______________________</p>', 'cover');
    h += s.pages.map(function (p, i) { return sheet(pic(p, true) + '<p class="ptx">' + esc(p.t) + '</p><p class="pn">' + (i + 1) + ' / ' + s.pages.length + '</p>'); }).join('');
    h += sheet(qpicSvgWrap('star') + '<p class="ptx">' + esc(tl('theEnd')) + '</p><p class="pf">' + esc(tl('printFoot')) + '</p>', 'endp');
    pr.innerHTML = h;
    var imgs = [].slice.call(pr.querySelectorAll('img[data-ph]')); hydrate(pr);
    Promise.all(imgs.map(function (im) { return new Promise(function (ok) { if (im.complete && im.src) ok(); else { im.onload = im.onerror = ok; setTimeout(ok, 2000); } }); })).then(function () { window.print(); });
  }
  var qpicSvgWrap = function (k) { return '<span class="pic big">' + qpicSvg(k) + '</span>'; };

  // ---------------- story files (.qissati): export, and a safe import (Sawti's media checks) ----------------
  function b64(blob) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { var base = (blob.type || '').split(';')[0]; ok(String(r.result).replace(/^data:[^,]*,/, 'data:' + base + ';base64,')); }; r.onerror = no; r.readAsDataURL(blob); }); }
  function doExport(s, media) {
    if (!s) return;
    var out = {}, jobs = [];
    var pages = s.pages.map(function (p) { return { t: p.t, p: p.p, e: p.e, ph: media ? p.ph : null, vo: media ? p.vo : null }; });
    var grab = function (store, id) { jobs.push(get(store, id).then(function (b) { return b ? b64(b).then(function (d) { out[id] = d; }) : null; }).catch(function () {})); };
    pages.forEach(function (p) { if (p.ph) grab('photos', p.ph); if (p.vo) grab('voices', p.vo); });
    Promise.all(jobs).then(function () {
      pages.forEach(function (p) { if (p.ph && !own(out, p.ph)) p.ph = null; if (p.vo && !own(out, p.vo)) p.vo = null; });
      var data = JSON.stringify({ app: 'qissati', kind: 'story', v: 1, saved: new Date().toISOString(), story: { title: s.title, lang: s.lang, tpl: s.tpl, pages: pages }, media: out });
      var slug = (s.tpl || sTitle(s)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'story';
      var a = document.createElement('a'), u = URL.createObjectURL(new Blob([data], { type: 'application/octet-stream' }));
      a.href = u; a.download = 'qissati-' + slug + '-' + new Date().toISOString().slice(0, 10) + '.qissati'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 4000); toast(t('saved'));
    });
  }
  // media from a file: only base64 pictures (JPEG, PNG, WebP) and sounds whose first bytes match their type
  var MEDIA = /^data:(image\/(?:jpeg|png|webp)|audio\/(?:webm|ogg|mp4|mpeg|wav|x-wav|aac|x-m4a));base64,([A-Za-z0-9+\/]+={0,2})$/;
  function magicOk(type, u8) {
    var s = function (o, txt) { for (var i = 0; i < txt.length; i++) if (u8[o + i] !== txt.charCodeAt(i)) return false; return true; };
    switch (type) {
      case 'image/jpeg': return u8[0] === 0xFF && u8[1] === 0xD8 && u8[2] === 0xFF;
      case 'image/png': return u8[0] === 0x89 && s(1, 'PNG');
      case 'image/webp': return s(0, 'RIFF') && s(8, 'WEBP');
      case 'audio/webm': return u8[0] === 0x1A && u8[1] === 0x45 && u8[2] === 0xDF && u8[3] === 0xA3;
      case 'audio/ogg': return s(0, 'OggS');
      case 'audio/mp4': case 'audio/x-m4a': return s(4, 'ftyp');
      case 'audio/mpeg': return s(0, 'ID3') || (u8[0] === 0xFF && (u8[1] & 0xE0) === 0xE0);
      case 'audio/aac': return u8[0] === 0xFF && (u8[1] & 0xF6) === 0xF0;
      case 'audio/wav': case 'audio/x-wav': return s(0, 'RIFF') && s(8, 'WAVE');
    }
    return false;
  }
  // imgDims(): width and height from the PNG, JPEG or WebP header, read without decoding the picture
  function imgDims(type, u8) {
    var be16 = function (o) { return (u8[o] << 8) | u8[o + 1]; }, le24 = function (o) { return u8[o] | (u8[o + 1] << 8) | (u8[o + 2] << 16); };
    var tag = function (o) { return String.fromCharCode(u8[o], u8[o + 1], u8[o + 2], u8[o + 3]); };
    if (type === 'image/png') return tag(12) === 'IHDR' ? { w: ((u8[16] << 24) | (u8[17] << 16) | be16(18)) >>> 0, h: ((u8[20] << 24) | (u8[21] << 16) | be16(22)) >>> 0 } : null;
    if (type === 'image/webp') {
      var c = tag(12);
      if (c === 'VP8X') return { w: 1 + le24(24), h: 1 + le24(27) };
      if (c === 'VP8 ' && u8[23] === 0x9D && u8[24] === 0x01 && u8[25] === 0x2A) return { w: (u8[26] | (u8[27] << 8)) & 0x3FFF, h: (u8[28] | (u8[29] << 8)) & 0x3FFF };
      if (c === 'VP8L' && u8[20] === 0x2F) return { w: 1 + (((u8[22] & 0x3F) << 8) | u8[21]), h: 1 + (((u8[24] & 0xF) << 10) | (u8[23] << 2) | ((u8[22] & 0xC0) >> 6)) };
      return null;
    }
    if (type === 'image/jpeg') {
      var i = 2;
      while (i + 9 < u8.length) {
        if (u8[i] !== 0xFF) return null;
        var mk = u8[i + 1];
        if (mk === 0xFF) { i++; continue; }
        if (mk === 0x01 || (mk >= 0xD0 && mk <= 0xD8)) { i += 2; continue; }
        if (mk >= 0xC0 && mk <= 0xCF && mk !== 0xC4 && mk !== 0xC8 && mk !== 0xCC) return { h: be16(i + 5), w: be16(i + 7) };
        if (mk === 0xD9 || mk === 0xDA) return null;
        i += 2 + be16(i + 2);
      }
    }
    return null;
  }
  var MAXPX = 4096;
  function decodeMedia(d, want) {
    if (typeof d !== 'string' || d.length > (want === 'image' ? LIM.img : LIM.snd) * 1.4) return Promise.resolve(null);
    var m = MEDIA.exec(d); if (!m || m[1].split('/')[0] !== want) return Promise.resolve(null);
    var bin; try { bin = atob(m[2]); } catch (e) { return Promise.resolve(null); }
    var u8 = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    if (u8.length < 12 || !magicOk(m[1], u8)) return Promise.resolve(null);
    if (want === 'image') { var dm = imgDims(m[1], u8); if (!dm || !dm.w || !dm.h || dm.w > MAXPX || dm.h > MAXPX) return Promise.resolve(null); }
    var blob = new Blob([u8], { type: m[1] });
    return want === 'image' ? shrink(blob).catch(function () { return null; }) : Promise.resolve(blob);
  }
  function readImport(file) {
    if (file.size > LIM.file) { toast(t('importBig')); return; }
    if (S.stories.length >= LIM.stories) { toast(t('limStories', { n: LIM.stories })); return; }
    var r = new FileReader();
    r.onload = function () {
      var d; try { d = JSON.parse(r.result); } catch (e) { d = null; }
      if (!d || typeof d !== 'object' || Array.isArray(d) || d.app !== 'qissati' || d.kind !== 'story' || d.v !== 1) { toast(t('importBad')); return; }
      var media = d.media && typeof d.media === 'object' && !Array.isArray(d.media) ? d.media : {};
      var c = cleanStory(d.story, media); if (!c) { toast(t('importBad')); return; }
      // every picture and sound gets a fresh id on this device, so a file can never point at, or overwrite, existing data
      var jobs = [], written = [], bytes = 0, skipped = 0, cache = {};
      c.pages.forEach(function (p) {
        p.id = uid();
        if (p.ph) { jobs.push({ src: p.ph, kind: 'image', pg: p, f: 'ph' }); p.ph = null; }
        if (p.vo) { jobs.push({ src: p.vo, kind: 'audio', pg: p, f: 'vo' }); p.vo = null; }
      });
      var undo = function () { return Promise.all(written.map(function (w) { delete busy[w[1]]; return del(w[0], w[1]).catch(function () {}); })); };
      jobs.reduce(function (chain, j) {
        return chain.then(function () {
          var key = j.kind + ':' + j.src;
          if (!own(cache, key)) cache[key] = decodeMedia(media[j.src], j.kind).catch(function () { return null; });
          return cache[key].then(function (blob) {
            if (!blob) { skipped++; return; } // not allowed: the page keeps its text (and our picture, if any)
            bytes += blob.size; if (bytes > LIM.media) throw new Error('media');
            var store = j.kind === 'image' ? 'photos' : 'voices', id = uid(); busy[id] = 1; written.push([store, id]);
            return put(store, id, blob).then(function () { j.pg[j.f] = id; if (j.f === 'ph') { j.pg.p = null; j.pg.e = null; } });
          });
        });
      }, Promise.resolve()).then(function () {
        if (S.stories.length >= LIM.stories) throw new Error('lim');
        c.id = uid(); c.at = Date.now(); S.stories.push(c);
        if (!save()) { S.stories.pop(); throw new Error('full'); }
        written.forEach(function (w) { delete busy[w[1]]; }); cache = {};
        ui.q = ''; if (ui.view === 'stories') { render(false); focusK('r-' + c.id); } else location.hash = '#stories';
        toast(t('imported', { x: sTitle(c) }) + (skipped ? ' ' + t('impSkip') : ''));
      }).catch(function (err) {
        var m = err && err.message; cache = {};
        undo().then(function () { toast(m === 'media' ? t('impMedia', { n: Math.round(LIM.media / 1e6) }) : m === 'lim' ? t('limStories', { n: LIM.stories }) : t('importBig')); });
      });
    };
    r.onerror = function () { toast(t('importBad')); };
    r.readAsText(file);
  }

  // ---------------- start ----------------
  document.getElementById('langs').innerHTML = [['ar', 'ع', 'العربية'], ['en', 'EN', 'English'], ['fr', 'FR', 'Français']].map(function (l) {
    return '<button type="button" data-act="lang" data-v="' + l[0] + '" lang="' + l[0] + '" aria-pressed="false">' + l[1] + '<span class="sr"> ' + l[2] + '</span></button>';
  }).join('');
  window.addEventListener('hashchange', go);
  matchMedia('(prefers-color-scheme: dark)').addEventListener && matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { apply(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { stopSound(); if (REC.pid) recStop(false); } });
  go();
  sweepMedia();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();
