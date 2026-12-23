/* Sawti (صوتي): an Arabic-first talking picture board (AAC).
   Everything stays on this device: settings and boards in localStorage, photos and recorded voices in IndexedDB.
   No server calls for app data, no analytics. The AuressLabs sign-in (shared/gate.js) only checks the session. Board files from other people are untrusted: they are rebuilt from
   known fields only, and their pictures and sounds are checked before anything is stored. */
(function () {
  'use strict';
  var KEY = 'sawti:v1';
  var P = window.SPICS, W = window.SWORDS, BD = window.SBOARDS;
  // own(): only real entries, never inherited names such as "constructor" or "__proto__"
  var own = function (o, k) { return typeof k === 'string' && o != null && Object.prototype.hasOwnProperty.call(o, k); };
  var ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/;
  var okId = function (v) { return typeof v === 'string' && ID.test(v); };
  var root = document.documentElement;
  var CATS = ['p', 'a', 'd', 'n', 's', 'q', 'x', 'l'];
  var BK = {}; BD.forEach(function (b) { BK[b.k] = b; });
  var LIM = { boards: 60, items: 200, btns: 400, label: 60, name: 40, sent: 40, file: 20e6, img: 3e6, snd: 1.5e6, media: 50e6 };

  // ---------------- words ----------------
  var T = {
    en: {
      app: 'Sawti', skip: 'Skip to content', talk: 'Talk', grown: 'Grown-ups',
      sentence: 'Sentence', sentHint: 'Tap pictures to make a sentence', speak: 'Speak', delLast: 'Delete the last word', clear: 'Clear the sentence', cleared: 'Sentence cleared', added: 'Added: {x}',
      boards: 'Boards', edit: 'Edit', finishEdit: 'Done', editHint: 'Tap a button to change it, record a voice or hide it. Hidden buttons keep their place, so the others do not move.',
      add: 'Add', addWhat: 'Add to this board', newBtn: 'A new button with a photo', libWord: 'A word from Sawti', newFolder: 'A new folder', folder: 'folder', hidden: 'Hidden',
      backTo: 'Back to {x}', page: 'Page {n} of {t}', prev: 'Previous page', next: 'Next page', boardName: 'Board name', newBoard: 'New board', delBoard: 'Delete this board', delBoardQ: 'Delete the board “{x}” and its folders?',
      editBtn: 'Change this button', word: 'Word', picture: 'Picture', takePhoto: 'Take a photo', fromFile: 'Choose a photo', orPic: 'Choose a pictogram', colour: 'Colour group',
      voice: 'Recorded voice', record: 'Record', stop: 'Stop', play: 'Play', delVoice: 'Delete the recording', recHint: 'Ask a family member to say the word clearly. Recording stops by itself after 6 seconds.',
      recording: 'Recording… tap Stop when finished.', noRec: 'This browser cannot record sound. Sawti will use the phone’s voice, or show the words big on the screen.', micErr: 'The microphone could not be opened. Check that this browser may use it.', hasVoice: 'A recorded voice is ready.', noVoiceYet: 'No recording yet.',
      showB: 'Show this button', hideB: 'Hide this button', earlier: 'Move earlier', later: 'Move later', removeB: 'Remove from this board', removeQ: 'Remove “{x}” from this board?',
      save: 'Save', cancel: 'Cancel', close: 'Close', needLabel: 'Type a word first.', saved: 'Saved', builtIn: 'Sawti word', builtHint: 'Record your own voice for this word, hide it or move it. To use a photo, add a new button instead.',
      openF: 'Open the folder', folderName: 'Folder name', choose: 'Choose a picture', allWords: 'All Sawti words',
      language: 'Language', arWords: 'Arabic words', gulf: 'Gulf Arabic', msa: 'Modern Standard Arabic', arHint: 'Used when Sawti is in Arabic. Gulf Arabic is the everyday spoken form; Modern Standard Arabic is the form used at school.',
      child: 'Words for my child', boy: 'Boy', girl: 'Girl', childHint: 'Changes words like “happy” and “tired” in Arabic and French.',
      gridT: 'Button size', gridHint: 'Fewer, bigger buttons are easier to press. A board with more buttons than fit gets pages.', cols: 'Columns', rows: 'Rows', fewer: 'Fewer {x}', moreX: 'More {x}',
      speech: 'Voice', tts: 'Use the phone’s voice', recUse: 'Use recorded voices first', tapSay: 'Say each word when it is tapped', rate: 'Speed', normal: 'Normal', slow: 'Slow',
      voiceOk: 'A {l} voice is ready on this device.', voiceNo: 'There is no {l} voice on this device, so Sawti plays recorded voices or shows the words big on the screen. To add one, open the phone settings, search for “Text-to-speech” and install the {l} voice data.',
      noSpeech: 'This browser cannot speak, so Sawti plays recorded voices or shows the words big on the screen.', tryVoice: 'Try the voice', recCount: 'Recorded voices: {n}. To record one, tap Edit on a board, then tap a button.',
      display: 'Display', colours: 'Colours', auto: 'Like the phone', light: 'Light', dark: 'Dark', big: 'Big text', hc: 'High contrast', still: 'No movement',
      scanT: 'Switch scanning', scanHint: 'For people who use a switch or a keyboard instead of touch. A box moves over the rows, then over the buttons in the chosen row.',
      off: 'Off', one: 'One switch', two: 'Two switches', oneHint: 'One switch: the box moves by itself. Press Space or Enter, or tap the screen, to choose. Escape goes back to the rows.', twoHint: 'Two switches: Space moves the box, Enter chooses.', speedS: 'Scanning speed', sec: '{n} s',
      share: 'Share boards', shareHint: 'Send a board to a family, a school or a therapist as a file. The file holds only words, pictures and voices, never code.',
      whichBoard: 'Board to share', withMedia: 'Include photos and recorded voices', exportOne: 'Save this board as a file', exportAll: 'Save all boards', importB: 'Open a board file',
      impT: 'Open board file', impQ: 'This file has {n} boards: {x}.', impAdd: 'Add to my boards', impRep: 'Replace all my boards', importOk: 'Boards added', importBad: 'This file is not a Sawti board file.', importBig: 'This file is too big, or this device is full.',
      privacy: 'Privacy', privacyText: 'Sawti has no ads and no tracking. Your AuressLabs account only opens the app; it never receives your data. Boards, photos, recorded voices and settings are stored only in this browser on this device. Nothing is sent to us or to anyone else. Clearing the browser data deletes them, so save your boards as a file.',
      about: 'About Sawti', notTherapy: 'Sawti is a communication tool. It is not therapy and not a medical device, and it does not diagnose or treat anything. Use it alongside the advice of your speech therapist, doctor or teacher.',
      credits: 'Credits and licences', creditsText: 'All pictograms are original drawings made for Sawti by Auress Labs. No third-party symbol sets are used. Your photos and recordings stay yours and stay on your device.',
      erase: 'Delete everything on this device', eraseQ: 'Delete all boards, photos and recorded voices on this device? This cannot be undone.', erased: 'Everything was deleted',
      offline: 'Works without internet on this device.', offlineNot: 'Open Sawti once with internet so it can work offline.', ok: 'OK',
      langName: { en: 'English', ar: 'Arabic', fr: 'French' }, camErr: 'That photo could not be opened. Try another one.', board: 'Board',
      limBoards: 'Sawti can keep up to {n} boards and folders. Delete one to make room for another.', limItems: 'A board can hold up to {n} buttons. Put more in a new folder or a new board.', limBtns: 'Sawti can keep up to {n} buttons that you made. Remove some to make room.',
      impLim: 'Nothing was added. {x}', impFail: 'The boards could not be saved, perhaps because this device is full. Nothing was changed.', impMedia: 'Nothing was added: the photos and voices in this file come to more than {n} MB.', elsewhere: 'This was changed in another window.', impAgain: 'Your boards were changed in another window while this file was opening. Nothing was added. Please open the file again.', impRepQ: 'Replace all your boards, photos and recorded voices with the ones in this file? Your boards on this device will be deleted. This cannot be undone.',
      oldT: 'Your saved boards could not be opened', oldText: 'Sawti is showing the starter boards for now. Your old boards are still on this device. Save them as a file to keep them safe.', oldHeld: 'Changes are not being saved, so your old boards are not written over. Save the old boards as a file, then delete them here to start saving again.', oldDl: 'Save the old boards as a file', oldDel: 'Delete the old boards', oldDelQ: 'Delete the old boards that could not be opened? Save them as a file first if you may need them. This cannot be undone.', oldGone: 'The old boards were deleted', oldImpQ: 'Your old boards that could not be opened will be written over. Save them as a file first if you may need them. Continue?', notSaved: 'Not saved: your old boards are kept until you save them as a file and delete them.', blockedT: 'Nothing can be saved', blocked: 'This browser is not letting Sawti save anything, so changes will be lost when it closes.',
      bn: { core: 'Core words', food: 'Food and drink', feelings: 'Feelings', body: 'Body and pain', places: 'Places', people: 'People', school: 'School', routine: 'Prayer and routine', fruit: 'Fruit' },
      cat: { p: 'People', a: 'Actions', d: 'Describing', n: 'Things', s: 'Social', q: 'Questions', x: 'No and stop', l: 'Places' }
    },
    ar: {
      app: 'صوتي', skip: 'انتقل إلى المحتوى', talk: 'الكلام', grown: 'للكبار',
      sentence: 'الجملة', sentHint: 'اضغط على الصور لتكوين جملة', speak: 'انطق', delLast: 'حذف آخر كلمة', clear: 'مسح الجملة', cleared: 'تم مسح الجملة', added: 'أُضيفت: {x}',
      boards: 'اللوحات', edit: 'تعديل', finishEdit: 'تم', editHint: 'اضغط على زر لتغييره أو تسجيل صوت له أو إخفائه. الأزرار المخفية تحتفظ بمكانها حتى لا تتحرك بقية الأزرار.',
      add: 'إضافة', addWhat: 'إضافة إلى هذه اللوحة', newBtn: 'زر جديد بصورة', libWord: 'كلمة من صوتي', newFolder: 'مجلد جديد', folder: 'مجلد', hidden: 'مخفي',
      backTo: 'رجوع إلى {x}', page: 'الصفحة {n} من {t}', prev: 'الصفحة السابقة', next: 'الصفحة التالية', boardName: 'اسم اللوحة', newBoard: 'لوحة جديدة', delBoard: 'حذف هذه اللوحة', delBoardQ: 'حذف اللوحة «{x}» ومجلداتها؟',
      editBtn: 'تغيير هذا الزر', word: 'الكلمة', picture: 'الصورة', takePhoto: 'التقاط صورة', fromFile: 'اختيار صورة', orPic: 'اختيار رمز', colour: 'مجموعة اللون',
      voice: 'الصوت المسجّل', record: 'تسجيل', stop: 'إيقاف', play: 'تشغيل', delVoice: 'حذف التسجيل', recHint: 'اطلب من أحد أفراد العائلة أن يقول الكلمة بوضوح. يتوقف التسجيل وحده بعد 6 ثوانٍ.',
      recording: 'جارٍ التسجيل… اضغط «إيقاف» عند الانتهاء.', noRec: 'هذا المتصفح لا يستطيع تسجيل الصوت. سيستخدم صوتي صوت الهاتف أو يعرض الكلمات كبيرة على الشاشة.', micErr: 'تعذّر فتح الميكروفون. تأكد أن هذا المتصفح مسموح له باستخدامه.', hasVoice: 'يوجد صوت مسجّل جاهز.', noVoiceYet: 'لا يوجد تسجيل بعد.',
      showB: 'إظهار هذا الزر', hideB: 'إخفاء هذا الزر', earlier: 'تقديم', later: 'تأخير', removeB: 'إزالة من هذه اللوحة', removeQ: 'إزالة «{x}» من هذه اللوحة؟',
      save: 'حفظ', cancel: 'إلغاء', close: 'إغلاق', needLabel: 'اكتب كلمة أولًا.', saved: 'تم الحفظ', builtIn: 'كلمة من صوتي', builtHint: 'سجّل صوتك لهذه الكلمة أو أخفِها أو انقلها. لاستخدام صورة، أضف زرًا جديدًا.',
      openF: 'فتح المجلد', folderName: 'اسم المجلد', choose: 'اختر صورة', allWords: 'كل كلمات صوتي',
      language: 'اللغة', arWords: 'الكلمات العربية', gulf: 'اللهجة الخليجية', msa: 'العربية الفصحى', arHint: 'تُستخدم عندما يكون صوتي بالعربية. اللهجة الخليجية هي لغة الكلام اليومي، والفصحى هي لغة المدرسة.',
      child: 'الكلمات لطفلي', boy: 'ولد', girl: 'بنت', childHint: 'يغيّر كلمات مثل «فرحان» و«تعبان» بالعربية والفرنسية.',
      gridT: 'حجم الأزرار', gridHint: 'الأزرار الأقل والأكبر أسهل في الضغط. إذا كانت أزرار اللوحة أكثر مما يتسع، تظهر صفحات.', cols: 'الأعمدة', rows: 'الصفوف', fewer: 'أقل: {x}', moreX: 'أكثر: {x}',
      speech: 'الصوت', tts: 'استخدام صوت الهاتف', recUse: 'استخدام الأصوات المسجّلة أولًا', tapSay: 'نطق كل كلمة عند الضغط عليها', rate: 'السرعة', normal: 'عادية', slow: 'بطيئة',
      voiceOk: 'يوجد صوت {l} جاهز على هذا الجهاز.', voiceNo: 'لا يوجد صوت {l} على هذا الجهاز، لذلك يشغّل صوتي الأصوات المسجّلة أو يعرض الكلمات كبيرة على الشاشة. لإضافته افتح إعدادات الهاتف وابحث عن «تحويل النص إلى كلام» وثبّت بيانات الصوت {l}.',
      noSpeech: 'هذا المتصفح لا يستطيع النطق، لذلك يشغّل صوتي الأصوات المسجّلة أو يعرض الكلمات كبيرة على الشاشة.', tryVoice: 'تجربة الصوت', recCount: 'الأصوات المسجّلة: {n}. للتسجيل اضغط «تعديل» في لوحة ثم اضغط على زر.',
      display: 'العرض', colours: 'الألوان', auto: 'مثل الهاتف', light: 'فاتح', dark: 'داكن', big: 'نص كبير', hc: 'تباين عالٍ', still: 'بدون حركة',
      scanT: 'المسح بالمفتاح', scanHint: 'لمن يستخدم مفتاحًا (سويتش) أو لوحة مفاتيح بدل اللمس. يتحرك إطار على الصفوف، ثم على أزرار الصف المختار.',
      off: 'إيقاف', one: 'مفتاح واحد', two: 'مفتاحان', oneHint: 'مفتاح واحد: يتحرك الإطار وحده. اضغط المسافة أو Enter أو المس الشاشة للاختيار. Escape يرجع إلى الصفوف.', twoHint: 'مفتاحان: المسافة تحرّك الإطار، وEnter يختار.', speedS: 'سرعة المسح', sec: '{n} ث',
      share: 'مشاركة اللوحات', shareHint: 'أرسل لوحة إلى عائلة أو مدرسة أو معالج على شكل ملف. يحتوي الملف على كلمات وصور وأصوات فقط، ولا يحتوي أبدًا على برمجيات.',
      whichBoard: 'اللوحة المراد مشاركتها', withMedia: 'تضمين الصور والأصوات المسجّلة', exportOne: 'حفظ هذه اللوحة كملف', exportAll: 'حفظ كل اللوحات', importB: 'فتح ملف لوحة',
      impT: 'فتح ملف لوحة', impQ: 'يحتوي هذا الملف على {n} لوحات: {x}.', impAdd: 'إضافة إلى لوحاتي', impRep: 'استبدال كل لوحاتي', importOk: 'تمت إضافة اللوحات', importBad: 'هذا الملف ليس ملف لوحات من صوتي.', importBig: 'هذا الملف كبير جدًا، أو أن ذاكرة الجهاز ممتلئة.',
      privacy: 'الخصوصية', privacyText: 'لا يعرض صوتي إعلانات ولا يتتبّع أحدًا. حسابك في AuressLabs يفتح التطبيق فقط، ولا يستلم بياناتك أبدًا. تُحفظ اللوحات والصور والأصوات المسجّلة والإعدادات في هذا المتصفح على هذا الجهاز فقط، ولا يُرسل أي شيء إلينا أو إلى غيرنا. مسح بيانات المتصفح يحذفها، فاحفظ لوحاتك في ملف.',
      about: 'عن صوتي', notTherapy: 'صوتي أداة تواصل. وهو ليس علاجًا ولا جهازًا طبيًا، ولا يشخّص ولا يعالج أي شيء. استخدمه إلى جانب نصيحة أخصائي النطق أو الطبيب أو المعلم.',
      credits: 'الحقوق والتراخيص', creditsText: 'جميع الرموز رسومات أصلية صُمّمت لصوتي من Auress Labs، ولا نستخدم مجموعات رموز من جهات أخرى. صورك وتسجيلاتك ملكك وتبقى على جهازك.',
      erase: 'حذف كل شيء من هذا الجهاز', eraseQ: 'حذف كل اللوحات والصور والأصوات المسجّلة من هذا الجهاز؟ لا يمكن التراجع.', erased: 'تم حذف كل شيء',
      offline: 'يعمل دون إنترنت على هذا الجهاز.', offlineNot: 'افتح صوتي مرة واحدة مع الإنترنت ليعمل دون اتصال.', ok: 'حسنًا',
      langName: { en: 'إنجليزي', ar: 'عربي', fr: 'فرنسي' }, camErr: 'تعذّر فتح هذه الصورة. جرّب صورة أخرى.', board: 'لوحة',
      limBoards: 'يحتفظ صوتي بما يصل إلى {n} لوحة ومجلد. احذف واحدة لإفساح المجال لأخرى.', limItems: 'تتسع اللوحة لما يصل إلى {n} زر. ضع الباقي في مجلد جديد أو لوحة جديدة.', limBtns: 'يحتفظ صوتي بما يصل إلى {n} زر من صنعك. احذف بعضها لإفساح المجال.',
      impLim: 'لم تُضف أي لوحة. {x}', impFail: 'تعذّر حفظ اللوحات، ربما لأن ذاكرة الجهاز ممتلئة. لم يتغيّر شيء.', impMedia: 'لم تُضف أي لوحة: الصور والأصوات في هذا الملف أكبر من {n} ميغابايت.', elsewhere: 'تم تغيير هذا في نافذة أخرى.', impAgain: 'تغيّرت لوحاتك في نافذة أخرى أثناء فتح هذا الملف. لم تُضف أي لوحة. افتح الملف مرة أخرى.', impRepQ: 'استبدال كل لوحاتك وصورك والأصوات المسجّلة بما في هذا الملف؟ ستُحذف لوحاتك الموجودة على هذا الجهاز. لا يمكن التراجع.',
      oldT: 'تعذّر فتح لوحاتك المحفوظة', oldText: 'يعرض صوتي اللوحات الأساسية مؤقتًا. لوحاتك القديمة ما زالت على هذا الجهاز، فاحفظها في ملف لتبقى بأمان.', oldHeld: 'التغييرات لا تُحفظ الآن حتى لا تُكتب فوق لوحاتك القديمة. احفظ اللوحات القديمة في ملف، ثم احذفها من هنا ليعود الحفظ.', oldDl: 'حفظ اللوحات القديمة في ملف', oldDel: 'حذف اللوحات القديمة', oldDelQ: 'حذف اللوحات القديمة التي تعذّر فتحها؟ احفظها في ملف أولًا إن كنت قد تحتاجها. لا يمكن التراجع.', oldGone: 'تم حذف اللوحات القديمة', oldImpQ: 'ستُكتب فوق لوحاتك القديمة التي تعذّر فتحها. احفظها في ملف أولًا إن كنت قد تحتاجها. هل تريد المتابعة؟', notSaved: 'لم يُحفظ: لوحاتك القديمة محفوظة إلى أن تحفظها في ملف وتحذفها.', blockedT: 'لا يمكن حفظ أي شيء', blocked: 'هذا المتصفح لا يسمح لصوتي بحفظ أي شيء، لذلك ستضيع التغييرات عند إغلاقه.',
      bn: { core: 'الكلمات الأساسية', food: 'الأكل والشرب', feelings: 'المشاعر', body: 'الجسم والألم', places: 'الأماكن', people: 'الناس', school: 'المدرسة', routine: 'الصلاة والروتين', fruit: 'الفواكه' },
      cat: { p: 'الناس', a: 'الأفعال', d: 'الوصف', n: 'الأشياء', s: 'التحية والآداب', q: 'الأسئلة', x: 'لا وتوقّف', l: 'الأماكن' }
    },
    fr: {
      app: 'Sawti', skip: 'Aller au contenu', talk: 'Parler', grown: 'Adultes',
      sentence: 'Phrase', sentHint: 'Touchez des images pour faire une phrase', speak: 'Dire', delLast: 'Effacer le dernier mot', clear: 'Effacer la phrase', cleared: 'Phrase effacée', added: 'Ajouté : {x}',
      boards: 'Tableaux', edit: 'Modifier', finishEdit: 'Terminé', editHint: 'Touchez un bouton pour le changer, enregistrer une voix ou le masquer. Les boutons masqués gardent leur place : les autres ne bougent pas.',
      add: 'Ajouter', addWhat: 'Ajouter à ce tableau', newBtn: 'Un nouveau bouton avec une photo', libWord: 'Un mot de Sawti', newFolder: 'Un nouveau dossier', folder: 'dossier', hidden: 'Masqué',
      backTo: 'Retour à {x}', page: 'Page {n} sur {t}', prev: 'Page précédente', next: 'Page suivante', boardName: 'Nom du tableau', newBoard: 'Nouveau tableau', delBoard: 'Supprimer ce tableau', delBoardQ: 'Supprimer le tableau « {x} » et ses dossiers ?',
      editBtn: 'Changer ce bouton', word: 'Mot', picture: 'Image', takePhoto: 'Prendre une photo', fromFile: 'Choisir une photo', orPic: 'Choisir un pictogramme', colour: 'Groupe de couleur',
      voice: 'Voix enregistrée', record: 'Enregistrer', stop: 'Arrêter', play: 'Écouter', delVoice: "Supprimer l'enregistrement", recHint: "Demandez à un proche de dire le mot clairement. L'enregistrement s'arrête seul après 6 secondes.",
      recording: 'Enregistrement… touchez Arrêter quand c’est fini.', noRec: "Ce navigateur ne peut pas enregistrer le son. Sawti utilisera la voix du téléphone ou affichera les mots en grand.", micErr: "Le micro n'a pas pu être ouvert. Vérifiez que ce navigateur a le droit de l'utiliser.", hasVoice: 'Une voix enregistrée est prête.', noVoiceYet: "Pas encore d'enregistrement.",
      showB: 'Afficher ce bouton', hideB: 'Masquer ce bouton', earlier: 'Avancer', later: 'Reculer', removeB: 'Retirer de ce tableau', removeQ: 'Retirer « {x} » de ce tableau ?',
      save: 'Enregistrer', cancel: 'Annuler', close: 'Fermer', needLabel: "Écrivez d'abord un mot.", saved: 'Enregistré', builtIn: 'Mot de Sawti', builtHint: 'Enregistrez votre voix pour ce mot, masquez-le ou déplacez-le. Pour une photo, ajoutez plutôt un nouveau bouton.',
      openF: 'Ouvrir le dossier', folderName: 'Nom du dossier', choose: 'Choisir une image', allWords: 'Tous les mots de Sawti',
      language: 'Langue', arWords: 'Mots en arabe', gulf: 'Arabe du Golfe', msa: 'Arabe standard', arHint: "Utilisé quand Sawti est en arabe. L'arabe du Golfe est la langue parlée au quotidien ; l'arabe standard est celui de l'école.",
      child: 'Mots pour mon enfant', boy: 'Garçon', girl: 'Fille', childHint: 'Change des mots comme « content » ou « fatigué » en arabe et en français.',
      gridT: 'Taille des boutons', gridHint: 'Moins de boutons, plus grands, c’est plus facile à toucher. Un tableau trop rempli passe sur plusieurs pages.', cols: 'Colonnes', rows: 'Lignes', fewer: 'Moins de {x}', moreX: 'Plus de {x}',
      speech: 'Voix', tts: 'Utiliser la voix du téléphone', recUse: "Utiliser d'abord les voix enregistrées", tapSay: 'Dire chaque mot touché', rate: 'Vitesse', normal: 'Normale', slow: 'Lente',
      voiceOk: 'Une voix {l} est prête sur cet appareil.', voiceNo: "Il n'y a pas de voix {l} sur cet appareil : Sawti joue les voix enregistrées ou affiche les mots en grand. Pour en ajouter une, ouvrez les réglages du téléphone, cherchez « Synthèse vocale » et installez la voix {l}.",
      noSpeech: "Ce navigateur ne sait pas parler : Sawti joue les voix enregistrées ou affiche les mots en grand.", tryVoice: 'Essayer la voix', recCount: 'Voix enregistrées : {n}. Pour en enregistrer une, touchez Modifier sur un tableau, puis un bouton.',
      display: 'Affichage', colours: 'Couleurs', auto: 'Comme le téléphone', light: 'Clair', dark: 'Sombre', big: 'Grand texte', hc: 'Contraste élevé', still: 'Sans animation',
      scanT: 'Défilement par contacteur', scanHint: "Pour les personnes qui utilisent un contacteur ou un clavier plutôt que le toucher. Un cadre passe sur les lignes, puis sur les boutons de la ligne choisie.",
      off: 'Désactivé', one: 'Un contacteur', two: 'Deux contacteurs', oneHint: "Un contacteur : le cadre avance seul. Appuyez sur Espace ou Entrée, ou touchez l'écran, pour choisir. Échap revient aux lignes.", twoHint: 'Deux contacteurs : Espace déplace le cadre, Entrée choisit.', speedS: 'Vitesse du défilement', sec: '{n} s',
      share: 'Partager des tableaux', shareHint: "Envoyez un tableau à une famille, une école ou un orthophoniste sous forme de fichier. Le fichier ne contient que des mots, des images et des voix, jamais de code.",
      whichBoard: 'Tableau à partager', withMedia: 'Inclure les photos et les voix enregistrées', exportOne: 'Enregistrer ce tableau dans un fichier', exportAll: 'Enregistrer tous les tableaux', importB: 'Ouvrir un fichier de tableau',
      impT: 'Ouvrir un fichier de tableau', impQ: 'Ce fichier contient {n} tableaux : {x}.', impAdd: 'Ajouter à mes tableaux', impRep: 'Remplacer tous mes tableaux', importOk: 'Tableaux ajoutés', importBad: "Ce fichier n'est pas un fichier de tableaux Sawti.", importBig: 'Ce fichier est trop gros, ou cet appareil est plein.',
      privacy: 'Confidentialité', privacyText: "Sawti n'a ni publicité, ni suivi. Votre compte AuressLabs ouvre seulement l'app ; il ne reçoit jamais vos données. Les tableaux, photos, voix enregistrées et réglages sont enregistrés uniquement dans ce navigateur, sur cet appareil. Rien n'est envoyé, ni à nous ni à personne. Effacer les données du navigateur les supprime : enregistrez vos tableaux dans un fichier.",
      about: 'À propos de Sawti', notTherapy: "Sawti est un outil de communication. Ce n'est ni une thérapie ni un dispositif médical, et il ne pose aucun diagnostic et ne soigne rien. Utilisez-le avec les conseils de l'orthophoniste, du médecin ou de l'enseignant.",
      credits: 'Crédits et licences', creditsText: 'Tous les pictogrammes sont des dessins originaux créés pour Sawti par Auress Labs. Aucun jeu de symboles tiers n’est utilisé. Vos photos et enregistrements restent à vous et sur votre appareil.',
      erase: 'Tout effacer sur cet appareil', eraseQ: 'Effacer tous les tableaux, photos et voix enregistrées de cet appareil ? Impossible à annuler.', erased: 'Tout a été effacé',
      offline: 'Fonctionne sans internet sur cet appareil.', offlineNot: 'Ouvrez Sawti une fois avec internet pour qu’il marche hors ligne.', ok: 'OK',
      langName: { en: 'anglaise', ar: 'arabe', fr: 'française' }, camErr: "Impossible d'ouvrir cette photo. Essayez-en une autre.", board: 'Tableau',
      limBoards: 'Sawti peut garder jusqu’à {n} tableaux et dossiers. Supprimez-en un pour faire de la place.', limItems: 'Un tableau peut contenir jusqu’à {n} boutons. Mettez les autres dans un nouveau dossier ou un nouveau tableau.', limBtns: 'Sawti peut garder jusqu’à {n} boutons créés par vous. Retirez-en quelques-uns pour faire de la place.',
      impLim: 'Rien n’a été ajouté. {x}', impFail: 'Les tableaux n’ont pas pu être enregistrés, peut-être parce que cet appareil est plein. Rien n’a changé.', impMedia: 'Rien n’a été ajouté : les photos et voix de ce fichier dépassent {n} Mo.', elsewhere: 'Ceci a été modifié dans une autre fenêtre.', impAgain: 'Vos tableaux ont été modifiés dans une autre fenêtre pendant l’ouverture de ce fichier. Rien n’a été ajouté. Ouvrez à nouveau le fichier.', impRepQ: 'Remplacer tous vos tableaux, photos et voix enregistrées par ceux de ce fichier ? Les tableaux de cet appareil seront supprimés. Impossible à annuler.',
      oldT: 'Vos tableaux enregistrés n’ont pas pu être ouverts', oldText: 'Sawti affiche pour l’instant les tableaux de départ. Vos anciens tableaux sont toujours sur cet appareil : enregistrez-les dans un fichier pour les garder en sécurité.', oldHeld: 'Les changements ne sont pas enregistrés, pour ne pas écraser vos anciens tableaux. Enregistrez-les dans un fichier, puis supprimez-les ici pour enregistrer à nouveau.', oldDl: 'Enregistrer les anciens tableaux dans un fichier', oldDel: 'Supprimer les anciens tableaux', oldDelQ: 'Supprimer les anciens tableaux qui n’ont pas pu être ouverts ? Enregistrez-les d’abord dans un fichier si vous pouvez en avoir besoin. Impossible à annuler.', oldGone: 'Les anciens tableaux ont été supprimés', oldImpQ: 'Vos anciens tableaux qui n’ont pas pu être ouverts seront écrasés. Enregistrez-les d’abord dans un fichier si vous pouvez en avoir besoin. Continuer ?', notSaved: 'Non enregistré : vos anciens tableaux sont gardés jusqu’à ce que vous les enregistriez dans un fichier et les supprimiez.', blockedT: 'Rien ne peut être enregistré', blocked: 'Ce navigateur ne laisse pas Sawti enregistrer : les changements seront perdus à sa fermeture.',
      bn: { core: 'Mots de base', food: 'Manger et boire', feelings: 'Émotions', body: 'Corps et douleur', places: 'Lieux', people: 'Personnes', school: 'École', routine: 'Prière et routine', fruit: 'Fruits' },
      cat: { p: 'Personnes', a: 'Actions', d: 'Description', n: 'Objets', s: 'Politesse', q: 'Questions', x: 'Non et stop', l: 'Lieux' }
    }
  };

  // ---------------- state ----------------
  var uid = function () { return 'x' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4); };
  function guessLang() {
    try { var q = new URLSearchParams(location.search).get('lang'); if (own(T, q)) return q; } catch (e) {}
    var n = (navigator.language || 'ar').slice(0, 2).toLowerCase();
    return own(T, n) ? n : 'ar';
  }
  function starterBoards() {
    // fixed ids, so two tabs opened before anything is saved show the same boards and can merge their first saves
    // (board files always get fresh ids on import, so these never clash with anything)
    var ids = {}; BD.forEach(function (b) { ids[b.k] = 's-' + b.k; });
    return BD.map(function (b) {
      return { id: ids[b.k], k: b.k, n: null, ic: b.ic, f: !!b.f, items: b.items.map(function (r) { return { r: r.slice(0, 2) === 'b:' ? 'b:' + ids[r.slice(2)] : r, h: false }; }) };
    });
  }
  function defaults() {
    var wide = Math.min(window.innerWidth || 400, screen.width || 400) >= 700;
    var s = { v: 1, lang: guessLang(), dial: 'gulf', g: 'm', theme: 'auto', big: false, still: false, hc: false, tts: true, recFirst: true, tapSay: true, rate: 'n',
      cols: wide ? 6 : 4, rows: 6, scan: 'off', scanMs: 1500, btns: [], rec: {}, boards: starterBoards(), cur: null, rev: null, anc: [] };
    s.cur = s.boards[0].id;
    return s;
  }
  var str = function (v, n) { return typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/[\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n) : ''; };
  var RECKEY = /^(gulf|msa|en|fr):([a-z]{1,20})$/;
  // cleanData(): rebuilds boards, buttons and recordings from known fields only, with checked types, ids and sizes.
  // Used for this device's own saved state and for board files from other people. It never cuts lists short:
  // the device's own boards are always kept whole. Size limits apply to new things only (see overLim and atLim).
  function cleanData(o) {
    var out = { boards: [], btns: [], rec: {} }; if (!o || typeof o !== 'object' || Array.isArray(o)) return out;
    var seenBtn = new Map(), boardIds = new Map();
    (Array.isArray(o.btns) ? o.btns : []).forEach(function (b) {
      if (!b || typeof b !== 'object' || !okId(b.id) || seenBtn.has(b.id)) return;
      var l = str(b.l, LIM.label); if (!l) return;
      seenBtn.set(b.id, 1);
      out.btns.push({ id: b.id, l: l, p: own(P, b.p) ? b.p : null, ph: okId(b.ph) ? b.ph : null, vo: okId(b.vo) ? b.vo : null, c: CATS.indexOf(b.c) >= 0 ? b.c : 'n' });
    });
    var raw = (Array.isArray(o.boards) ? o.boards : []).filter(function (b) { return b && typeof b === 'object' && okId(b.id); });
    raw.forEach(function (b) { boardIds.set(b.id, 1); });
    var seen = new Map();
    var refOk = function (r, self) {
      if (typeof r !== 'string') return false;
      if (r.slice(0, 2) === 'u:') return seenBtn.has(r.slice(2));
      if (r.slice(0, 2) === 'b:') return r.slice(2) !== self && boardIds.has(r.slice(2));
      return own(W, r);
    };
    raw.forEach(function (b) {
      if (seen.has(b.id)) return; seen.set(b.id, 1);
      var items = (Array.isArray(b.items) ? b.items : []).filter(function (i) { return i && typeof i === 'object' && refOk(i.r, b.id); }).map(function (i) { return { r: i.r, h: i.h === true }; });
      out.boards.push({ id: b.id, k: own(BK, b.k) ? b.k : null, n: str(b.n, LIM.name) || null, ic: own(P, b.ic) ? b.ic : 'folder', f: b.f === true, items: items });
    });
    if (o.rec && typeof o.rec === 'object' && !Array.isArray(o.rec)) Object.keys(o.rec).forEach(function (k) {
      var m = RECKEY.exec(k); if (m && own(W, m[2]) && okId(o.rec[k])) out.rec[k] = o.rec[k];
    });
    return out;
  }
  // overLim(): which limit a state would break, as a message, or '' when it fits
  function overLim(st) {
    if (st.boards.length > LIM.boards) return t('limBoards', { n: LIM.boards });
    if (st.boards.some(function (b) { return b.items.length > LIM.items; })) return t('limItems', { n: LIM.items });
    if (st.btns.length > LIM.btns) return t('limBtns', { n: LIM.btns });
    return '';
  }
  function clean(o) {
    var d = defaults(); if (!o || typeof o !== 'object' || Array.isArray(o)) return d;
    var s = d;
    if (own(T, o.lang)) s.lang = o.lang;
    if (o.dial === 'msa') s.dial = 'msa';
    s.g = o.g === 'f' ? 'f' : 'm';
    if (['auto', 'light', 'dark'].indexOf(o.theme) >= 0) s.theme = o.theme;
    ['big', 'still', 'hc', 'tts', 'recFirst', 'tapSay'].forEach(function (k) { if (typeof o[k] === 'boolean') s[k] = o[k]; });
    s.rate = o.rate === 's' ? 's' : 'n';
    s.cols = Math.min(6, Math.max(2, Math.round(+o.cols) || s.cols)); s.rows = Math.min(8, Math.max(2, Math.round(+o.rows) || s.rows));
    if (['off', 'auto', 'step'].indexOf(o.scan) >= 0) s.scan = o.scan;
    if ([1000, 1500, 2000, 3000].indexOf(o.scanMs) >= 0) s.scanMs = o.scanMs;
    var c = cleanData(o);
    if (c.boards.some(function (b) { return !b.f; })) { s.boards = c.boards; s.btns = c.btns; s.rec = c.rec; }
    s.rev = okId(o.rev) ? o.rev : null; s.anc = Array.isArray(o.anc) ? o.anc.filter(okId).slice(0, ANC) : [];
    s.cur = okId(o.cur) && s.boards.some(function (b) { return b.id === o.cur; }) ? o.cur : s.boards.filter(function (b) { return !b.f; })[0].id;
    return s;
  }
  // readable(): a saved state this app wrote and can use (clean() falls back to the starter boards otherwise)
  function readable(o) { return !!o && typeof o === 'object' && !Array.isArray(o) && cleanData(o).boards.some(function (b) { return !b.f; }); }
  // FALLBACK: the saved boards could not be read (or storage is blocked), so the app is showing starter boards.
  // Photos and voices in IndexedDB may then belong to boards we cannot see, so nothing is ever swept while it holds.
  // KEEP (stored) makes that last across reloads: once boards were unreadable, their media is kept until Erase.
  // UNREAD holds a whole copy of boards that could not be read, so the family can save it as a file. HOLD: that
  // copy could not be stored (too big for what is left of this browser's storage), so the original stays under KEY
  // and nothing is saved over it until the family saves the old boards as a file and deletes them, or erases all.
  // BLOCKED: this browser lets Sawti read or write nothing at all. LAST: the saved text this tab last read or wrote.
  var S, BOOT = null, FALLBACK = false, HOLD = false, BLOCKED = false, LAST = null, KEEP = KEY + ':keepmedia', BUSY = KEY + ':busy', UNREAD = KEY + ':unread';
  (function () {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { FALLBACK = true; BLOCKED = true; S = defaults(); return; }
    LAST = raw;
    var o = null; try { o = JSON.parse(raw); } catch (e) {}
    if (raw != null && !readable(o)) {
      FALLBACK = true; var copied = false;
      try { localStorage.setItem(KEEP, '1'); } catch (e) {}
      try { if (localStorage.getItem(UNREAD) == null) localStorage.setItem(UNREAD, raw); copied = localStorage.getItem(UNREAD) === raw; } catch (e) {}
      HOLD = !copied; // never a cut-short copy: a copy is only trusted when it is the whole text
    }
    if (raw == null) FALLBACK = 'fresh'; // nothing saved yet: lifted below once IndexedDB is known to be empty
    S = clean(o); // settings are kept even when the boards could not be read
    if (raw == null) BOOT = JSON.parse(JSON.stringify(S)); // what a first save started from (see wrote())
  })();
  // save(): quiet skips the message for changes the family did not ask to keep (such as which board is open)
  function save(quiet) {
    if (HOLD) { if (!quiet) toast(t('notSaved')); return false; }
    var prev = LAST, rev = S.rev, anc = S.anc;
    try { stamp(S); var s = JSON.stringify(S); localStorage.setItem(KEY, s); LAST = s; wrote(prev, S); return true; }
    catch (e) { S.rev = rev; S.anc = anc; if (!quiet) toast(t(BLOCKED ? 'blocked' : 'importBig')); return false; }
  }
  // Every save carries rev (a new id) and anc (the revs it was built on, newest first). localStorage has no locking
  // between tabs, and Chromium shows one tab another tab's write only a moment later, so two saves a few ms apart
  // can both start from the same older boards, and the later one would write over the earlier. PEND remembers this
  // tab's own saves until another tab's state shows it was built on them; until then, a state that was not built
  // on them gets this tab's change put back on top (merge3) and saved again (see incoming()).
  // ANC: how many earlier saves each save names. PTTL: PEND is dropped this long after this tab's last
  // save. A tab that has not seen another tab's saves for longer than that only takes them, never merges into them,
  // so a tab woken from the background (or a long gap) can never bring back what was deleted meanwhile.
  var ANC = 12, PTTL = 8000;
  var PEND = null; // { base: the state this tab's changes started from, mine: its last save, revs: its save ids, hist: rev -> save }
  function stamp(st) { st.anc = (st.rev ? [st.rev] : []).concat(st.anc || []).filter(okId).slice(0, ANC); st.rev = uid(); }
  function wrote(prevText, st) {
    var mine = JSON.parse(JSON.stringify(st));
    if (!PEND) { var b = null; try { b = JSON.parse(prevText); } catch (e) {} if (prevText == null) b = BOOT; BOOT = null; PEND = { base: readable(b) ? b : null, revs: [], hist: {} }; } // nothing readable before: nothing to merge
    PEND.mine = mine; PEND.revs.push(st.rev); PEND.hist[st.rev] = mine; PEND.at = Date.now();
    while (PEND.revs.length > 6) delete PEND.hist[PEND.revs.shift()];
  }
  var seen = function (o, r) { return !!o && (o.rev === r || (Array.isArray(o.anc) && o.anc.indexOf(r) >= 0)); };
  // descends(): o was built on this tab's latest save, so nothing this tab did is missing from it
  function descends(o) { return !!PEND && seen(o, PEND.revs[PEND.revs.length - 1]); }
  // known(): the newest of this tab's saves that o was built on, so only what came after it is put back
  function known(o) { for (var i = PEND.revs.length - 1; i >= 0; i--) if (seen(o, PEND.revs[i])) return PEND.hist[PEND.revs[i]]; return PEND.base; }
  // sync(): before any change, take boards another tab saved a moment ago, even if its "storage" event has not
  // reached this tab yet, so this tab never writes over them with an older copy (like Sandouq's commit()).
  // Returns true when the boards changed under this tab.
  function sync() {
    var raw; try { raw = localStorage.getItem(KEY); } catch (e) { return false; }
    return incoming(raw);
  }
  function hasUnread() { try { return localStorage.getItem(UNREAD) != null; } catch (e) { return false; } }
  var ui = { view: null, edit: false, page: 0, trail: [], sent: [] };

  // ---------------- photos and voices (IndexedDB) ----------------
  var dbp = null, urls = {};
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (ok, no) {
      try { var r = indexedDB.open('sawti', 1); r.onupgradeneeded = function () { r.result.createObjectStore('photos'); r.result.createObjectStore('voices'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; } catch (e) { no(e); }
    });
    return dbp;
  }
  function tx(store, mode, fn) { return db().then(function (d) { return new Promise(function (ok, no) { var x = d.transaction(store, mode), st = x.objectStore(store), r = fn(st); x.oncomplete = function () { ok(r && r.result); }; x.onerror = function () { no(x.error); }; x.onabort = function () { no(x.error); }; }); }); }
  var put = function (store, id, blob) { return tx(store, 'readwrite', function (st) { return st.put(blob, id); }); };
  var get = function (store, id) { return tx(store, 'readonly', function (st) { return st.get(id); }); };
  var del = function (store, id) { if (urls[id]) { URL.revokeObjectURL(urls[id]); delete urls[id]; } return tx(store, 'readwrite', function (st) { return st.delete(id); }); };
  var keys = function (store) { return tx(store, 'readonly', function (st) { return st.getAllKeys(); }); };
  // nothing saved but photos or voices stored: they belong to boards that were lost, so keep them (see KEEP)
  if (FALLBACK === 'fresh') keysAll().then(function (n) { if (FALLBACK !== 'fresh') return; if (n) { try { localStorage.setItem(KEEP, '1'); } catch (e) {} } FALLBACK = false; }).catch(function () {});
  function keysAll() { return Promise.all([keys('photos'), keys('voices')]).then(function (a) { return (a[0] || []).length + (a[1] || []).length; }); }
  function wipeMedia() { return Promise.all(['photos', 'voices'].map(function (s) { return keys(s).then(function (ids) { return Promise.all((ids || []).map(function (id) { return del(s, id); })); }); })).catch(function () {}); }
  // sweepMedia(): deletes stored photos and voices that nothing in S points at any more. Deleting only by
  // "nobody uses it" means a photo shared by two buttons is never removed from under the other one.
  // busy: ids being written right now, not yet in a saved state. Shared with other tabs through localStorage, so a
  // sweep in one tab never deletes a photo another tab has stored but not saved yet. One key per id (BUSY + ':' + id = when it was marked), never one shared list: two tabs rewriting a shared list
  // from slightly old copies would drop each other's marks. Marks older than an hour are stale and pruned.
  // A grace mark ('s' + time, see soon()) set before this tab loaded is ignored: this tab read that save when it loaded.
  var busyHere = new Set(), soonHere = new Set(), LOADED = Date.now();
  var marked = function (v, now) { if (typeof v !== 'string' || !v) return false; var g = v.charAt(0) === 's', t = +(g ? v.slice(1) : v) || 0; return g ? now - t < 3e4 && t >= LOADED : now - t < 36e5; };
  var bget = function (id) { try { return localStorage.getItem(BUSY + ':' + id); } catch (e) { return null; } };
  var bset = function (id, v) { try { if (v) localStorage.setItem(BUSY + ':' + id, String(v)); else localStorage.removeItem(BUSY + ':' + id); } catch (e) {} };
  var busy = {
    add: function (id) { busyHere.add(id); soonHere.delete(id); bset(id, Date.now()); },
    delete: function (id) { busyHere.delete(id); soonHere.delete(id); bset(id, 0); },
    // a tab's own grace marks never stop its own sweep: its boards are current, so what they do not use is unused
    has: function (id) { if (busyHere.has(id)) return true; if (soonHere.has(id)) return false; return marked(bget(id), Date.now()); },
    // just saved: kept from other tabs' sweeps for 30 s, in case one sweeps before it has seen this save
    soon: function (id) { busyHere.delete(id); soonHere.add(id); bset(id, 's' + Date.now()); },
    prune: function () {
      try {
        var now = Date.now(), old = [];
        for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf(BUSY + ':') === 0) { var v = localStorage.getItem(k), g = v && v.charAt(0) === 's'; if (!(now - (+(g ? v.slice(1) : v) || 0) < (g ? 3e4 : 36e5))) old.push(k); } }
        old.forEach(function (k) { localStorage.removeItem(k); }); localStorage.removeItem(BUSY); // BUSY: the shared list of v3
      } catch (e) {}
    }
  };
  function mediaRefs(st) {
    var r = new Set(); st.btns.forEach(function (u) { if (u.ph) r.add(u.ph); if (u.vo) r.add(u.vo); });
    Object.keys(st.rec).forEach(function (k) { r.add(st.rec[k]); }); return r;
  }
  // Before deleting anything it re-reads the state just saved (another tab may have saved newer boards that use
  // a photo this tab has never seen) and keeps everything either state uses. It does nothing in fallback mode.
  function sweepMedia() {
    var kept = function () { try { return FALLBACK || localStorage.getItem(KEEP) === '1'; } catch (e) { return true; } };
    busy.prune(); // forget expired marks
    if (kept()) return Promise.resolve();
    return Promise.all(['photos', 'voices'].map(function (s) {
      return keys(s).then(function (ids) {
        if (kept()) return;
        var o; try { o = JSON.parse(localStorage.getItem(KEY)); } catch (e) { return; }
        if (!readable(o)) return;
        var r = mediaRefs(S); mediaRefs(cleanData(o)).forEach(function (id) { r.add(id); });
        return Promise.all((ids || []).filter(function (id) { return !r.has(id) && !busy.has(id); }).map(function (id) { return del(s, id); }));
      });
    })).catch(function () {});
  }
  function hydrate(scope) {
    (scope || document).querySelectorAll('img[data-ph]:not([src])').forEach(function (img) {
      var id = img.getAttribute('data-ph'); if (!okId(id)) return;
      if (urls[id]) { img.src = urls[id]; return; }
      get('photos', id).then(function (b) { if (b) { urls[id] = urls[id] || URL.createObjectURL(b); img.src = urls[id]; } }).catch(function () {});
    });
  }
  // shrink(): every photo, from the camera or from a board file, is redrawn into a small JPEG, so only plain pixels are kept
  function shrink(blob) {
    return new Promise(function (ok, no) {
      var u = URL.createObjectURL(blob), img = new Image();
      img.onload = function () {
        var m = 480, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, m / Math.max(w, h));
        if (!w || !h) { URL.revokeObjectURL(u); no(new Error('size')); return; }
        var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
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
  function t(k, vars) { var v = pickG((T[S.lang] || T.en)[k]); if (v == null) v = pickG(T.en[k]); v = String(v); if (vars) Object.keys(vars).forEach(function (x) { v = v.split('{' + x + '}').join(vars[x]); }); return v; }
  var vk = function () { return S.lang === 'ar' ? S.dial : S.lang; };
  function wordLabel(k) { var w = W[k]; return pickG(S.lang === 'ar' ? (S.dial === 'msa' ? w.ms : w.gu) : w[S.lang]); }
  var svg = function (k) { return window.spicSvg(own(P, k) ? k : 'star'); };
  var boardById = function (id) { return S.boards.filter(function (b) { return b.id === id; })[0] || null; };
  var btnById = function (id) { return S.btns.filter(function (b) { return b.id === id; })[0] || null; };
  function bname(b) { if (!b) return '?'; if (b.n) return b.n; var bn = (T[S.lang] || T.en).bn; return b.k && own(bn, b.k) ? bn[b.k] : t('board'); }
  function info(ref) {
    if (typeof ref !== 'string') return null;
    if (ref.slice(0, 2) === 'u:') {
      var u = btnById(ref.slice(2)); if (!u) return null;
      return { kind: 'u', label: u.l, c: u.c, rec: u.vo, pic: u.ph ? '<img alt="" data-ph="' + esc(u.ph) + '"' + (urls[u.ph] ? ' src="' + urls[u.ph] + '"' : '') + '>' : svg(u.p || 'star') };
    }
    if (ref.slice(0, 2) === 'b:') { var b = boardById(ref.slice(2)); if (!b) return null; return { kind: 'b', label: bname(b), c: 'f', pic: svg(b.ic || 'folder'), board: b }; }
    if (!own(W, ref)) return null;
    var rk = vk() + ':' + ref;
    return { kind: 'w', label: wordLabel(ref), c: W[ref].c, rec: own(S.rec, rk) ? S.rec[rk] : null, pic: svg(W[ref].p || ref) };
  }
  var curBoard = function () { return boardById(S.cur) || S.boards.filter(function (b) { return !b.f; })[0]; };
  var I = {
    speak: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="flip"><path d="M9 5h11v14H9l-6-7z"/><path d="M12 9.5l5 5M17 9.5l-5 5"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>',
    talk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="flip"><path d="M15 5l-7 7 7 7"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="flip"><path d="M9 5l7 7-7 7"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    stop: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    img: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/></svg>',
    down2: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M4 20h16"/></svg>',
    up2: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M7 9l5-5 5 5M4 20h16"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h0"/></svg>',
    eyeOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s4-7 10-7c2 0 3.8.7 5.3 1.7M22 12s-4 7-10 7c-2 0-3.8-.7-5.3-1.7M3 3l18 18"/></svg>'
  };
  var live = function (msg) { var l = document.getElementById('live'); l.textContent = ''; setTimeout(function () { l.textContent = msg; }, 60); };
  var tt;
  function toast(msg) { var el = document.getElementById('toast'); el.textContent = msg; el.hidden = false; clearTimeout(tt); tt = setTimeout(function () { el.hidden = true; }, 2800); live(msg); }

  // ---------------- speech: phone voice, recorded voices, or the words shown big ----------------
  var canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  var GULF = ['ar-qa', 'ar-sa', 'ar-ae', 'ar-kw', 'ar-bh', 'ar-om'];
  function voiceFor() {
    if (!canSpeak || !S.tts) return null;
    var l = S.lang, vs = speechSynthesis.getVoices() || [];
    var m = vs.filter(function (v) { return (v.lang || '').toLowerCase().replace('_', '-').indexOf(l) === 0; });
    if (l === 'ar' && S.dial === 'gulf') { var g = m.filter(function (v) { return GULF.indexOf((v.lang || '').toLowerCase().replace('_', '-')) >= 0; }); if (g.length) m = g; }
    return m.filter(function (v) { return v.localService; })[0] || m[0] || null;
  }
  if (canSpeak) { speechSynthesis.getVoices(); speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', function () { if (ui.view === 'grown') render(true); }); }
  var SPK = 0, curAudio = null;
  function stopSound() { if (curAudio) { try { curAudio.pause(); } catch (e) {} curAudio = null; } if (canSpeak) { try { speechSynthesis.cancel(); } catch (e) {} } }
  function ttsSay(text, v) {
    return new Promise(function (ok) {
      var done = false, fin = function () { if (!done) { done = true; ok(); } };
      try { var u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = S.rate === 's' ? 0.7 : 0.95; u.onend = fin; u.onerror = fin; speechSynthesis.speak(u); } catch (e) { fin(); }
      setTimeout(fin, 2500 + text.length * 160);
    });
  }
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
  // parts: [{ label, rec }]. Recorded clips play in order; the words between them go to the phone's voice as one phrase.
  function speakParts(parts, sentence) {
    var gen = ++SPK; stopSound();
    var v = voiceFor(), chunks = [];
    parts.forEach(function (p) {
      if (p.rec && (S.recFirst || !v)) chunks.push({ a: p.rec, p: p });
      else { var last = chunks[chunks.length - 1]; if (last && last.t != null) last.t += ' ' + p.label; else chunks.push({ t: p.label }); }
    });
    if (chunks.some(function (c) { return c.t != null; }) && !v) { if (sentence) showBig(parts); else flash(parts[0]); }
    var i = 0;
    (function next() {
      if (gen !== SPK || i >= chunks.length) return; var c = chunks[i++];
      if (c.a) playVoice(c.a).then(next, function () { if (v && gen === SPK) ttsSay(c.p.label, v).then(next); else { if (!sentence) flash(c.p); next(); } });
      else if (v) ttsSay(c.t, v).then(next); else next();
    })();
  }
  function showBig(parts) {
    var back = document.activeElement, o = document.createElement('div');
    o.className = 'bigsay'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', parts.map(function (p) { return p.label; }).join(' '));
    o.innerHTML = '<div class="box"><p class="words">' + parts.map(function (p) { return '<span class="bw"><span class="pic">' + p.pic + '</span><span class="lbl">' + esc(p.label) + '</span></span>'; }).join('') + '</p><button class="btn pri" type="button">' + esc(t('ok')) + '</button></div>';
    var shut = function () { o.remove(); document.removeEventListener('keydown', key, true); if (back && back.focus && document.contains(back)) back.focus(); scanStart(); };
    var key = function (e) { if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); if (e.key === 'Escape') shut(); } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); shut(); } };
    o.addEventListener('click', shut); document.addEventListener('keydown', key, true);
    scanStop(); document.body.appendChild(o); hydrate(o); o.querySelector('button').focus();
  }
  var flt;
  function flash(p) {
    var f = document.getElementById('flash'); if (!p || !f) return;
    f.innerHTML = '<span class="pic">' + p.pic + '</span><span class="lbl">' + esc(p.label) + '</span>'; hydrate(f); f.hidden = false;
    clearTimeout(flt); flt = setTimeout(function () { f.hidden = true; }, 1400);
  }

  // ---------------- views ----------------
  var HASH = { talk: '#talk', grown: '#grown-ups' };
  function viewFromHash() { return location.hash === HASH.grown ? 'grown' : 'talk'; }
  function chips(list) {
    return list.map(function (r) { var c = info(r); return c ? '<span class="chipw c-' + c.c + '"><span class="pic">' + c.pic + '</span><span>' + esc(c.label) + '</span></span>' : ''; }).join('');
  }
  function parentOf(b) {
    if (ui.trail.length) return boardById(ui.trail[ui.trail.length - 1]);
    return S.boards.filter(function (x) { return x.items.some(function (i) { return i.r === 'b:' + b.id; }); })[0] || null;
  }
  function topBoard(b) { var seen = 0; while (b && b.f && seen++ < 20) { var p = parentOf(b); if (!p || p === b) break; b = p; } return b; }
  function vTalk() {
    var b = curBoard(), per = S.cols * S.rows, list = ui.edit ? b.items.concat([{ add: 1 }]) : b.items;
    var pages = Math.max(1, Math.ceil(list.length / per)); ui.page = Math.min(Math.max(0, ui.page), pages - 1);
    var top = b.f ? (ui.trail.length ? boardById(ui.trail[0]) : topBoard(b)) : b, h = '';
    h += '<h1 id="h" class="sr" tabindex="-1">' + esc(bname(b)) + '</h1>';
    if (BLOCKED || HOLD || hasUnread()) h += '<a class="oldbar" href="#grown-ups" data-k="oldbar">' + I.warn + '<span>' + esc(t(BLOCKED ? 'blocked' : 'oldT')) + '</span></a>';
    h += '<div class="bar"><div class="sent" id="sent" role="group" aria-label="' + esc(t('sentence')) + '" data-tap="speak">' + (ui.sent.length ? chips(ui.sent) : '<span class="ph">' + esc(t('sentHint')) + '</span>') + '</div>' +
      '<div class="barbtns"><button type="button" class="iconbtn" data-act="delLast" data-k="delLast" aria-label="' + esc(t('delLast')) + '"' + (ui.sent.length ? '' : ' disabled') + '>' + I.back + '</button>' +
      '<button type="button" class="iconbtn" data-act="clear" data-k="clear" aria-label="' + esc(t('clear')) + '"' + (ui.sent.length ? '' : ' disabled') + '>' + I.x + '</button>' +
      '<button type="button" class="speak" data-act="speak" data-k="speak">' + I.speak + '<span>' + esc(t('speak')) + '</span></button></div></div>';
    h += '<div class="strip"><div class="tabs" role="group" aria-label="' + esc(t('boards')) + '">' + S.boards.filter(function (x) { return !x.f; }).map(function (x) {
      return '<button type="button" class="tab" data-act="board" data-id="' + esc(x.id) + '" data-k="b-' + esc(x.id) + '" aria-pressed="' + (x === top) + '"><span class="pic">' + svg(x.ic) + '</span><span>' + esc(bname(x)) + '</span></button>';
    }).join('') + '</div><button type="button" class="btn sm ' + (ui.edit ? 'pri' : 'ghost') + '" data-act="' + (ui.edit ? 'editOff' : 'editOn') + '" data-k="edit">' + (ui.edit ? I.check + esc(t('finishEdit')) : I.edit + esc(t('edit'))) + '</button></div>';
    if (b.f) { var par = parentOf(b); h += '<div class="crumb"><button type="button" class="btn sm" data-act="up" data-k="up">' + I.prev + esc(t('backTo', { x: bname(par) })) + '</button><span class="lbl">' + esc(bname(b)) + '</span></div>'; }
    if (ui.edit) {
      h += '<div class="editbar"><p class="hint">' + esc(t('editHint')) + '</p>';
      if (!b.k) h += '<div class="field inline"><label for="bn">' + esc(b.f ? t('folderName') : t('boardName')) + '</label><input type="text" id="bn" maxlength="40" autocomplete="off" value="' + esc(bname(b)) + '" data-chg="bname"></div>';
      var lims = [atLim('item'), atLim('board'), S.btns.length >= LIM.btns ? atLim('btn') : ''].filter(function (x, i, a) { return x && a.indexOf(x) === i; });
      if (lims.length) h += '<p class="hint warn" id="limHint">' + lims.map(esc).join(' ') + '</p>';
      h += '<div class="row">' + (!b.f ? '<button type="button" class="btn sm" data-act="newBoard" data-k="newBoard"' + (atLim('board') ? ' disabled aria-describedby="limHint"' : '') + '>' + I.plus + esc(t('newBoard')) + '</button>' : '') +
        (!b.f && S.boards.filter(function (x) { return !x.f; }).length > 1 ? '<button type="button" class="btn sm danger" data-act="delBoard" data-k="delBoard">' + I.trash + esc(t('delBoard')) + '</button>' : '') + '</div></div>';
    }
    h += '<div class="grid' + (ui.edit ? ' editing' : '') + '" id="grid">' + list.slice(ui.page * per, ui.page * per + per).map(function (it, j) {
      var idx = ui.page * per + j;
      if (it.add) return '<button type="button" class="cell add" data-act="add" data-k="add"' + (atLim('item') ? ' disabled aria-describedby="limHint"' : '') + '><span class="pic">' + I.plus + '</span><span class="w">' + esc(t('add')) + '</span></button>';
      if (it.h && !ui.edit) return '<span class="cell gap" aria-hidden="true"></span>';
      var c = info(it.r); if (!c) return '<span class="cell gap" aria-hidden="true"></span>';
      return '<button type="button" class="cell c-' + c.c + (c.kind === 'b' ? ' folder' : '') + (it.h ? ' hid' : '') + '" data-act="cell" data-i="' + idx + '" data-k="c-' + idx + '">' +
        (ui.edit ? '<span class="sr">' + esc(t('edit')) + ': </span>' : '') + '<span class="pic">' + c.pic + '</span><span class="w">' + esc(c.label) + '</span>' +
        (c.kind === 'b' ? '<span class="sr"> (' + esc(t('folder')) + ')</span>' : '') + (c.rec ? '<span class="vdot" aria-hidden="true">' + I.mic + '</span>' : '') +
        (ui.edit && it.h ? '<span class="badge">' + esc(t('hidden')) + '</span>' : '') + '</button>';
    }).join('') + '</div>';
    if (pages > 1) h += '<div class="pager"><button type="button" class="iconbtn" data-act="pg" data-d="-1" data-k="pgp" aria-label="' + esc(t('prev')) + '"' + (ui.page ? '' : ' disabled') + '>' + I.prev + '</button><span>' + esc(t('page', { n: ui.page + 1, t: pages })) + '</span><button type="button" class="iconbtn" data-act="pg" data-d="1" data-k="pgn" aria-label="' + esc(t('next')) + '"' + (ui.page < pages - 1 ? '' : ' disabled') + '>' + I.next + '</button></div>';
    return h;
  }
  // oldCard(): what happened to boards that could not be opened, and the family's two choices
  function oldCard() {
    if (BLOCKED) return '<section class="card old" aria-labelledby="sO"><h2 id="sO">' + I.warn + esc(t('blockedT')) + '</h2><p>' + esc(t('blocked')) + '</p></section>';
    if (!HOLD && !hasUnread()) return '';
    return '<section class="card old" aria-labelledby="sO"><h2 id="sO">' + I.warn + esc(t('oldT')) + '</h2><p>' + esc(t('oldText')) + '</p>' + (HOLD ? '<p><strong>' + esc(t('oldHeld')) + '</strong></p>' : '') +
      '<div class="row"><button type="button" class="btn pri" data-act="oldDl" data-k="oldDl">' + I.down2 + esc(t('oldDl')) + '</button><button type="button" class="btn danger" data-act="oldDel" data-k="oldDel">' + I.trash + esc(t('oldDel')) + '</button></div></section>';
  }
  function recCount() { return Object.keys(S.rec).length + S.btns.filter(function (b) { return b.vo; }).length; }
  function vGrown() {
    var h = '<div class="hd"><h1 id="h" tabindex="-1">' + esc(t('grown')) + '</h1></div><div class="set">' + oldCard();
    var seg = function (act, val, opts, label) { return '<div class="seg" role="group"' + (label ? ' aria-label="' + esc(label) + '"' : '') + '>' + opts.map(function (o) { return '<button type="button" class="chip" data-act="' + act + '" data-v="' + o[0] + '" data-k="' + act + o[0] + '" aria-pressed="' + (String(val) === String(o[0])) + '"' + (o[2] ? ' lang="' + o[2] + '"' : '') + '>' + esc(o[1]) + '</button>'; }).join('') + '</div>'; };
    var sw = function (k, label) { return '<label class="switch"><span>' + esc(label) + '</span><input type="checkbox" data-chg="sw" data-v="' + k + '" data-k="sw' + k + '"' + (S[k] ? ' checked' : '') + '></label>'; };
    var step = function (k, max, min, name) { return '<div class="stepper"><span class="sl">' + esc(name) + '</span><button type="button" class="iconbtn" data-act="grid" data-v="' + k + '" data-d="-1" data-k="g' + k + '-" aria-label="' + esc(t('fewer', { x: name })) + '"' + (S[k] <= min ? ' disabled' : '') + '>−</button><output aria-live="polite">' + S[k] + '</output><button type="button" class="iconbtn" data-act="grid" data-v="' + k + '" data-d="1" data-k="g' + k + '+" aria-label="' + esc(t('moreX', { x: name })) + '"' + (S[k] >= max ? ' disabled' : '') + '>+</button></div>'; };
    h += '<section class="card" aria-labelledby="sL"><h2 id="sL">' + esc(t('language')) + '</h2>' + seg('lang', S.lang, [['ar', 'العربية', 'ar'], ['en', 'English', 'en'], ['fr', 'Français', 'fr']], t('language')) +
      '<h2 class="mt">' + esc(t('arWords')) + '</h2><p>' + esc(t('arHint')) + '</p>' + seg('dial', S.dial, [['gulf', t('gulf')], ['msa', t('msa')]], t('arWords')) +
      '<h2 class="mt">' + esc(t('child')) + '</h2><p>' + esc(t('childHint')) + '</p>' + seg('g', S.g, [['m', t('boy')], ['f', t('girl')]], t('child')) + '</section>';
    h += '<section class="card" aria-labelledby="sG"><h2 id="sG">' + esc(t('gridT')) + '</h2><p>' + esc(t('gridHint')) + '</p>' +
      seg('preset', S.cols + 'x' + S.rows, [['2x2', '2 × 2'], ['3x3', '3 × 3'], ['4x4', '4 × 4'], ['4x6', '4 × 6'], ['5x6', '5 × 6'], ['6x6', '6 × 6'], ['6x8', '6 × 8']], t('gridT')) +
      '<div class="steps">' + step('cols', 6, 2, t('cols')) + step('rows', 8, 2, t('rows')) + '</div></section>';
    var v = voiceFor(), ln = T[S.lang].langName[S.lang];
    h += '<section class="card" aria-labelledby="sS"><h2 id="sS">' + esc(t('speech')) + '</h2>' + sw('tts', t('tts')) + sw('recFirst', t('recUse')) + sw('tapSay', t('tapSay')) +
      '<p class="lab">' + esc(t('rate')) + '</p>' + seg('rate', S.rate, [['n', t('normal')], ['s', t('slow')]], t('rate')) +
      '<p class="' + (v || !S.tts ? '' : 'warn') + ' mt">' + esc(!canSpeak ? t('noSpeech') : v ? t('voiceOk', { l: ln }) : t('voiceNo', { l: ln })) + '</p>' +
      '<p>' + esc(t('recCount', { n: recCount() })) + '</p><button type="button" class="btn" data-act="tryVoice" data-k="tryVoice">' + I.speak + esc(t('tryVoice')) + '</button></section>';
    h += '<section class="card" aria-labelledby="sD"><h2 id="sD">' + esc(t('display')) + '</h2><p class="lab">' + esc(t('colours')) + '</p>' + seg('theme', S.theme, [['auto', t('auto')], ['light', t('light')], ['dark', t('dark')]], t('colours')) +
      '<div class="mt">' + sw('big', t('big')) + sw('hc', t('hc')) + sw('still', t('still')) + '</div></section>';
    h += '<section class="card" aria-labelledby="sC"><h2 id="sC">' + esc(t('scanT')) + '</h2><p>' + esc(t('scanHint')) + '</p>' + seg('scan', S.scan, [['off', t('off')], ['auto', t('one')], ['step', t('two')]], t('scanT')) +
      (S.scan !== 'off' ? '<p class="note mt">' + esc(S.scan === 'auto' ? t('oneHint') : t('twoHint')) + '</p>' : '') +
      (S.scan === 'auto' ? '<p class="lab">' + esc(t('speedS')) + '</p>' + seg('scanMs', S.scanMs, [[1000, t('sec', { n: 1 })], [1500, t('sec', { n: 1.5 })], [2000, t('sec', { n: 2 })], [3000, t('sec', { n: 3 })]], t('speedS')) : '') + '</section>';
    var cb = curBoard(); cb = cb.f ? topBoard(cb) : cb;
    h += '<section class="card" aria-labelledby="sH" id="share"><h2 id="sH">' + esc(t('share')) + '</h2><p>' + esc(t('shareHint')) + '</p>' +
      '<div class="field"><label for="xb">' + esc(t('whichBoard')) + '</label><select id="xb" data-k="xb">' + S.boards.filter(function (b) { return !b.f; }).map(function (b) { return '<option value="' + esc(b.id) + '"' + (b === cb ? ' selected' : '') + '>' + esc(bname(b)) + '</option>'; }).join('') + '</select></div>' +
      '<label class="switch"><span>' + esc(t('withMedia')) + '</span><input type="checkbox" id="xm" data-k="xm" checked></label>' +
      '<div class="row mt"><button type="button" class="btn pri" data-act="exportOne" data-k="exportOne">' + I.down2 + esc(t('exportOne')) + '</button><button type="button" class="btn" data-act="exportAll" data-k="exportAll">' + I.down2 + esc(t('exportAll')) + '</button>' +
      '<label class="btn" data-k="import">' + I.up2 + esc(t('importB')) + '<input class="sr" type="file" accept="application/json,.json" data-chg="import"></label></div>' +
      '<p class="mt">' + esc(navigator.serviceWorker && navigator.serviceWorker.controller ? t('offline') : t('offlineNot')) + '</p></section>';
    h += '<section class="card" aria-labelledby="sV" id="privacy"><h2 id="sV">' + esc(t('privacy')) + '</h2><p class="note">' + esc(t('privacyText')) + '</p>' +
      '<h2 class="mt">' + esc(t('about')) + '</h2><p>' + esc(t('notTherapy')) + '</p>' +
      '<h2 class="mt">' + esc(t('credits')) + '</h2><p>' + esc(t('creditsText')) + '</p>' +
      '<button type="button" class="btn danger" data-act="erase" data-k="erase">' + I.trash + esc(t('erase')) + '</button></section>';
    return h + '</div><p class="foot"><a href="../">Sawti</a> · Auress Labs</p>';
  }

  // ---------------- render ----------------
  function apply() {
    root.lang = S.lang; root.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
    if (S.theme === 'auto') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', S.theme);
    root.classList.toggle('big', !!S.big); root.classList.toggle('still', !!S.still); root.classList.toggle('hc', !!S.hc);
    root.style.setProperty('--cols', S.cols); root.style.setProperty('--rows', S.rows);
    var dark = S.theme === 'dark' || (S.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.querySelector('meta[name=theme-color]').content = dark ? (S.hc ? '#000000' : '#121416') : (S.hc ? '#FFFFFF' : '#F5F3EE');
    document.title = t('app') + ' · ' + t(ui.view === 'grown' ? 'grown' : 'talk');
    document.getElementById('skip').textContent = t('skip');
    document.getElementById('bname').textContent = t('app');
    var hb = document.getElementById('hbtn'), g = ui.view === 'grown';
    hb.setAttribute('href', g ? HASH.talk : HASH.grown); hb.innerHTML = (g ? I.talk : I.gear) + '<span>' + esc(t(g ? 'talk' : 'grown')) + '</span>';
  }
  function fit() {
    var g = document.getElementById('grid'); if (!g) return;
    var pg = document.querySelector('.pager'), top = g.getBoundingClientRect().top + window.scrollY;
    var avail = window.innerHeight - top - (pg ? pg.offsetHeight + 8 : 0) - 12;
    var gap = parseFloat(getComputedStyle(g).rowGap) || 6, need = S.rows * 52 + (S.rows - 1) * gap;
    g.style.height = Math.round(Math.max(avail, need)) + 'px';
  }
  function render(keep) {
    var a = document.activeElement, fk = keep && a && a.getAttribute ? a.getAttribute('data-k') : null;
    apply();
    var m = document.getElementById('main');
    m.className = ui.view;
    m.innerHTML = ui.view === 'grown' ? vGrown() : vTalk();
    hydrate(m); fit();
    if (fk) { var el = m.querySelector('[data-k="' + fk + '"]'); if (el) { var f = el.matches('label') ? el.querySelector('input') : el; if (f.disabled) f = document.getElementById('h'); f.focus({ preventScroll: true }); } else document.getElementById('h').focus({ preventScroll: true }); }
    scanStart();
  }
  function go() {
    var v = viewFromHash(), changed = v !== ui.view;
    if (changed) ui.edit = false;
    ui.view = v; render(false);
    if (changed && go.ready) { var h = document.getElementById('h'); h && h.focus({ preventScroll: true }); window.scrollTo(0, 0); }
    go.ready = true;
  }

  // ---------------- dialogs ----------------
  var dlg = document.getElementById('dlg'), dlgBack = null, dlgOnClose = null;
  function openDlg(title, body, onClose) {
    if (!dlg.open) dlgBack = document.activeElement; dlgOnClose = onClose || null;
    document.getElementById('dlgT').textContent = title;
    document.getElementById('dlgX').setAttribute('aria-label', t('close'));
    document.getElementById('dlgB').innerHTML = body; hydrate(dlg);
    scanStop();
    if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
    var f = dlg.querySelector('#dlgB [data-pick], #dlgB input[type=text], #dlgB button'); f && f.focus();
  }
  function setDlgBody(body, focusK) { document.getElementById('dlgB').innerHTML = body; hydrate(dlg); if (focusK) { var e = dlg.querySelector('[data-k="' + focusK + '"]'); if (e) (e.matches('label') ? e.querySelector('input') : e).focus(); } }
  function closeDlg() { if (dlg.close) dlg.close(); else { dlg.removeAttribute('open'); dlg.dispatchEvent(new Event('close')); } }
  dlg.addEventListener('close', function () {
    recStop(true); var cb = dlgOnClose; dlgOnClose = null; cb && cb();
    if (dlgBack && document.contains(dlgBack)) dlgBack.focus(); else { var h = document.getElementById('h'); h && h.focus(); }
    scanStart();
  });
  function picker(cb, words) {
    var sec = function (title, ids) { return ids.length ? '<p class="sec">' + esc(title) + '</p><div class="pgrid">' + ids.join('') + '</div>' : ''; };
    var body = '';
    if (words) {
      BD.forEach(function (b) { body += sec(bname({ k: b.k }), b.items.filter(function (r) { return own(W, r); }).map(function (r) { return '<button type="button" data-pick="' + esc(r) + '"><span class="pic">' + svg(W[r].p || r) + '</span><span>' + esc(wordLabel(r)) + '</span></button>'; })); });
    } else {
      body = '<div class="pgrid">' + Object.keys(P).map(function (k) { return '<button type="button" data-pick="' + esc(k) + '" aria-label="' + esc(own(W, k) ? wordLabel(k) : k) + '"><span class="pic">' + svg(k) + '</span><span>' + esc(own(W, k) ? wordLabel(k) : '') + '</span></button>'; }).join('') + '</div>';
    }
    var prev = dlg.open ? { title: document.getElementById('dlgT').textContent, body: document.getElementById('dlgB').innerHTML } : null;
    PK.cb = cb; PK.prev = prev;
    openDlg(words ? t('allWords') : t('choose'), body, dlgOnClose);
  }
  var PK = { cb: null, prev: null };
  dlg.addEventListener('click', function (e) {
    if (e.target === dlg || e.target.closest('#dlgX')) { closeDlg(); return; }
    var b = e.target.closest('[data-pick]'); if (!b || !PK.cb) return;
    var cb = PK.cb; PK.cb = null; var r = b.getAttribute('data-pick');
    sync(); cb(r);
  });

  // ---------------- button editor ----------------
  var ED = null, REC = { mr: null, timer: null, stream: null };
  function edBody() {
    var e = ED, h = '', nm = e.kind === 'b' ? t('folderName') : t('word');
    var prevPic = e.url ? '<img alt="" src="' + e.url + '">' : e.ph ? '<img alt="" data-ph="' + esc(e.ph) + '"' + (urls[e.ph] ? ' src="' + urls[e.ph] + '"' : '') + '>' : svg(e.p || (e.kind === 'b' ? 'folder' : 'star'));
    h += '<div class="preview c-' + (e.kind === 'b' ? 'f' : e.c) + '"><span class="pic">' + prevPic + '</span><span class="lbl">' + esc(e.label || '…') + '</span></div>';
    if (e.kind === 'w') h += '<p class="hint">' + esc(t('builtIn')) + '. ' + esc(t('builtHint')) + '</p>';
    else {
      h += '<div class="field"><label for="el">' + esc(nm) + '</label><input type="text" id="el" maxlength="' + (e.kind === 'b' ? LIM.name : LIM.label) + '" autocomplete="off" value="' + esc(e.label) + '" data-chg="edLabel"></div>';
      h += '<p class="lab">' + esc(t('picture')) + '</p><div class="row">' + (e.kind === 'u' ? '<label class="btn" data-k="cam">' + I.cam + esc(t('takePhoto')) + '<input class="sr" type="file" accept="image/*" capture="environment" data-chg="photo"></label>' +
        '<label class="btn" data-k="file">' + I.img + esc(t('fromFile')) + '<input class="sr" type="file" accept="image/*" data-chg="photo"></label>' : '') +
        '<button type="button" class="btn" data-act="edPic" data-k="edPic">' + esc(t('orPic')) + '</button></div>';
      if (e.kind === 'u') h += '<p class="lab">' + esc(t('colour')) + '</p><div class="seg cats" role="group" aria-label="' + esc(t('colour')) + '">' + CATS.map(function (c) { return '<button type="button" class="chip c-' + c + '" data-act="edCat" data-v="' + c + '" data-k="cat' + c + '" aria-pressed="' + (e.c === c) + '">' + esc((T[S.lang] || T.en).cat[c]) + '</button>'; }).join('') + '</div>';
    }
    if (e.kind !== 'b') {
      var rec = !!REC.mr, has = !e.voDel && (e.voUrl || e.vo);
      h += '<p class="lab">' + esc(t('voice')) + '</p><p class="hint">' + esc(t('recHint')) + '</p><div class="row">' +
        (rec ? '<button type="button" class="btn rec" data-act="recStop" data-k="recStop">' + I.stop + esc(t('stop')) + '</button>' : '<button type="button" class="btn" data-act="recGo" data-k="recGo">' + I.mic + esc(t('record')) + '</button>') +
        (has && !rec ? '<button type="button" class="btn" data-act="recPlay" data-k="recPlay">' + I.play + esc(t('play')) + '</button><button type="button" class="btn danger" data-act="recDel" data-k="recDel">' + I.trash + esc(t('delVoice')) + '</button>' : '') + '</div>' +
        '<p class="hint" role="status">' + esc(rec ? t('recording') : has ? t('hasVoice') : t('noVoiceYet')) + '</p>';
    }
    if (e.idx != null) {
      var it = curBoard().items[e.idx];
      h += '<div class="row mt"><button type="button" class="btn" data-act="edHide" data-k="edHide">' + (it.h ? I.eye + esc(t('showB')) : I.eyeOff + esc(t('hideB'))) + '</button>' +
        '<button type="button" class="btn" data-act="edMove" data-d="-1" data-k="edMv-"' + (e.idx ? '' : ' disabled') + '>' + I.prev + esc(t('earlier')) + '</button>' +
        '<button type="button" class="btn" data-act="edMove" data-d="1" data-k="edMv+"' + (e.idx < curBoard().items.length - 1 ? '' : ' disabled') + '>' + esc(t('later')) + I.next + '</button>' +
        (e.kind === 'b' ? '<button type="button" class="btn" data-act="edOpen" data-k="edOpen">' + esc(t('openF')) + '</button>' : '') +
        '<button type="button" class="btn danger" data-act="edRemove" data-k="edRemove">' + I.trash + esc(t('removeB')) + '</button></div>';
    }
    h += '<div class="row mt end"><button type="button" class="btn" data-act="edCancel" data-k="edCancel">' + esc(t('cancel')) + '</button><button type="button" class="btn pri" data-act="edSave" data-k="edSave">' + I.check + esc(t('save')) + '</button></div>';
    return h;
  }
  function edRefresh(focusK) { if (ED) setDlgBody(edBody(), focusK); }
  function edDrop() { if (!ED) return; if (ED.url) URL.revokeObjectURL(ED.url); if (ED.voUrl) URL.revokeObjectURL(ED.voUrl); ED = null; }
  function openEditor(idx, kind) {
    var b = curBoard(), it = idx != null ? b.items[idx] : null, c = it ? info(it.r) : null;
    ED = { bid: b.id, ref: it ? it.r : null, idx: idx, kind: c ? c.kind : kind, label: '', p: null, ph: null, blob: null, url: null, vo: null, voBlob: null, voUrl: null, voDel: false, c: 'n' };
    if (c && c.kind === 'w') { ED.label = c.label; ED.p = W[it.r].p || it.r; ED.vo = c.rec; ED.c = c.c; ED.word = it.r; }
    if (c && c.kind === 'u') { var u = btnById(it.r.slice(2)); ED.label = u.l; ED.p = u.p; ED.ph = u.ph; ED.vo = u.vo; ED.c = u.c; ED.btn = u; }
    if (c && c.kind === 'b') { ED.label = bname(c.board); ED.p = c.board.ic; ED.board = c.board; }
    openDlg(c ? t('editBtn') : (kind === 'b' ? t('newFolder') : t('newBtn')), edBody(), edDrop);
  }
  function recStop(discard) {
    clearTimeout(REC.timer);
    if (REC.mr) { var mr = REC.mr; REC.mr = null; if (discard) mr.ondataavailable = null; mr.__discard = !!discard; try { mr.state !== 'inactive' && mr.stop(); } catch (e) {} }
    if (REC.stream) { REC.stream.getTracks().forEach(function (x) { x.stop(); }); REC.stream = null; }
  }
  function recGo() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { toast(t('noRec')); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      if (!ED) { stream.getTracks().forEach(function (x) { x.stop(); }); return; }
      var types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'], mime = '';
      for (var i = 0; i < types.length; i++) if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(types[i])) { mime = types[i]; break; }
      var mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream), parts = [];
      mr.ondataavailable = function (ev) { if (ev.data && ev.data.size) parts.push(ev.data); };
      mr.onstop = function () {
        if (mr.__discard || !ED) return;
        var type = (mr.mimeType || mime || 'audio/webm').split(';')[0], blob = new Blob(parts, { type: type });
        if (!blob.size || blob.size > LIM.snd) { edRefresh('recGo'); return; }
        if (ED.voUrl) URL.revokeObjectURL(ED.voUrl);
        ED.voBlob = blob; ED.voUrl = URL.createObjectURL(blob); ED.voDel = false; edRefresh('recPlay');
      };
      REC.mr = mr; REC.stream = stream; mr.start();
      REC.timer = setTimeout(function () { recStop(false); }, 6000);
      edRefresh('recStop');
    }).catch(function () { toast(t('micErr')); });
  }
  function edSave() {
    var e = ED, b = curBoard();
    if (e.kind !== 'w') { var el = document.getElementById('el'); e.label = str(el ? el.value : e.label, e.kind === 'b' ? LIM.name : LIM.label); if (!e.label) { toast(t('needLabel')); el && el.focus(); return; } }
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (x) {}
    if (e.idx == null && atLim(e.kind === 'b' ? 'folder' : 'btn')) { toast(atLim(e.kind === 'b' ? 'folder' : 'btn')); return; }
    // new photos and voices are written first under new ids; the old ones are deleted by sweepMedia() only after the save
    var jobs = [], voiceId = e.vo, fresh = [];
    var write = function (store, blob) { var id = uid(); busy.add(id); fresh.push(id); jobs.push(put(store, id, blob)); return id; };
    if (e.kind !== 'b') {
      if (e.voDel && e.vo) voiceId = null;
      if (e.voBlob) voiceId = write('voices', e.voBlob);
    }
    var photoId = e.ph;
    if (e.blob) photoId = write('photos', e.blob);
    else if (e.p && e.ph && e.picChosen) photoId = null;
    var unbusy = function (kept) { fresh.forEach(function (id) { kept ? busy.soon(id) : busy.delete(id); }); };
    Promise.all(jobs).then(function () {
      sync(); // another tab may have saved while the photo was being stored: apply this change to its boards
      if (e.gone) { unbusy(); sweepMedia(); return; } // removed in another tab while the photo was being stored
      b = boardById(e.bid) || curBoard();
      if (e.kind === 'w') { var rk = vk() + ':' + e.word; if (voiceId) S.rec[rk] = voiceId; else delete S.rec[rk]; }
      else if (e.kind === 'u') {
        var u = e.btn || { id: uid() }; u.l = e.label; u.p = photoId ? null : (e.p || 'star'); u.ph = photoId; u.vo = voiceId; u.c = e.c;
        if (e.url && photoId) { urls[photoId] = e.url; e.url = null; }
        if (!e.btn) { S.btns.push(u); b.items.push({ r: 'u:' + u.id, h: false }); }
      } else if (e.kind === 'b') {
        if (e.board) { e.board.n = e.label; e.board.k = null; e.board.ic = e.p || 'folder'; }
        else { var nb = { id: uid(), k: null, n: e.label, ic: e.p || 'folder', f: true, items: [] }; S.boards.push(nb); b.items.push({ r: 'b:' + nb.id, h: false }); }
      }
      var isNew = e.idx == null, ok = save(); unbusy(ok); if (ok) sweepMedia(); closeDlg(); if (ok) toast(t('saved'));
      if (isNew) { ui.page = Math.floor((b.items.length - 1) / (S.cols * S.rows)); }
      render(false);
      var f = document.querySelector('[data-k="' + (isNew ? 'add' : 'c-' + e.idx) + '"]'); f && f.focus();
    }).catch(function () { unbusy(); sweepMedia(); toast(t('importBig')); });
  }
  // atLim(): the reason a new folder, button or board cannot be added, or '' when there is room
  function atLim(what) {
    if ((what === 'folder' || what === 'board') && S.boards.length >= LIM.boards) return t('limBoards', { n: LIM.boards });
    if ((what === 'folder' || what === 'btn' || what === 'item') && curBoard().items.length >= LIM.items) return t('limItems', { n: LIM.items });
    if (what === 'btn' && S.btns.length >= LIM.btns) return t('limBtns', { n: LIM.btns });
    return '';
  }
  // gc(): forget folders, buttons, photos and voices that no board uses any more
  // (their photos and voices are then removed by sweepMedia() once the new state is saved)
  function gc(st) {
    st = st || S; var changed = true;
    while (changed) {
      changed = false; var used = new Set(), ids = new Set();
      st.boards.forEach(function (b) { b.items.forEach(function (i) { if (i.r.slice(0, 2) === 'b:') used.add(i.r.slice(2)); }); });
      var keep = st.boards.filter(function (b) { return !b.f || used.has(b.id); });
      if (keep.length !== st.boards.length) { st.boards = keep; changed = true; }
      st.boards.forEach(function (b) { ids.add(b.id); });
      st.boards.forEach(function (b) { var n = b.items.length; b.items = b.items.filter(function (i) { return i.r.slice(0, 2) !== 'b:' || ids.has(i.r.slice(2)); }); if (b.items.length !== n) changed = true; });
    }
    var usedB = new Set(); st.boards.forEach(function (b) { b.items.forEach(function (i) { if (i.r.slice(0, 2) === 'u:') usedB.add(i.r.slice(2)); }); });
    st.btns = st.btns.filter(function (u) { return usedB.has(u.id); });
  }

  // ---------------- switch scanning ----------------
  var SC = { lvl: 0, gi: 0, ii: 0, iv: null, groups: [], loops: 0, inject: false };
  var scanOn = function () { return S.scan !== 'off' && ui.view === 'talk' && !ui.edit && !dlg.open && !document.querySelector('.bigsay'); };
  function scanGroups() {
    var g = [], rows = [], last = null;
    document.querySelectorAll('#grid .cell').forEach(function (c) {
      var top = Math.round(c.offsetTop); if (last === null || Math.abs(top - last) > 4) { rows.push([]); last = top; }
      if (c.tagName === 'BUTTON') rows[rows.length - 1].push(c);
    });
    rows.forEach(function (r) { if (r.length) g.push(r); });
    var pick = function (sel) { var l = [].slice.call(document.querySelectorAll(sel)).filter(function (e) { return !e.disabled; }); if (l.length) g.push(l); };
    pick('.pager button'); pick('.crumb button'); pick('.barbtns button'); pick('.tabs button');
    return g;
  }
  function scanStop() { clearInterval(SC.iv); SC.iv = null; var b = document.getElementById('scanbox'); if (b) b.hidden = true; root.classList.remove('scanning'); }
  function scanStart() {
    scanStop(); if (!scanOn()) return;
    SC.groups = scanGroups(); SC.lvl = 0; SC.gi = 0; SC.ii = 0; SC.loops = 0; root.classList.add('scanning');
    if (!SC.groups.length) return;
    scanDraw(); if (S.scan === 'auto') SC.iv = setInterval(scanTick, S.scanMs);
  }
  function scanTick() {
    if (!scanOn() || !SC.groups.length) return;
    if (SC.lvl === 0) { SC.gi = (SC.gi + 1) % SC.groups.length; }
    else { SC.ii++; if (SC.ii >= SC.groups[SC.gi].length) { SC.ii = 0; if (++SC.loops >= 2) { SC.lvl = 0; SC.loops = 0; } } }
    scanDraw();
  }
  function scanDraw() {
    var box = document.getElementById('scanbox'), els = SC.lvl === 0 ? SC.groups[SC.gi] : [SC.groups[SC.gi][SC.ii]]; if (!els || !els[0]) return;
    var r = els.reduce(function (a, e) { var x = e.getBoundingClientRect(); return a ? { l: Math.min(a.l, x.left), t: Math.min(a.t, x.top), r: Math.max(a.r, x.right), b: Math.max(a.b, x.bottom) } : { l: x.left, t: x.top, r: x.right, b: x.bottom }; }, null);
    if (r.t < 0 || r.b > window.innerHeight) { els[0].scrollIntoView({ block: 'nearest' }); return scanDraw(); }
    box.style.left = (r.l - 6) + 'px'; box.style.top = (r.t - 6) + 'px'; box.style.width = (r.r - r.l + 12) + 'px'; box.style.height = (r.b - r.t + 12) + 'px';
    box.className = SC.lvl === 0 ? 'row' : 'item'; box.hidden = false;
  }
  function scanPress() {
    if (!SC.groups.length) return;
    if (SC.lvl === 0 && SC.groups[SC.gi].length > 1) { SC.lvl = 1; SC.ii = 0; SC.loops = 0; scanDraw(); if (S.scan === 'auto') { clearInterval(SC.iv); SC.iv = setInterval(scanTick, S.scanMs); } return; }
    var el = SC.lvl === 0 ? SC.groups[SC.gi][0] : SC.groups[SC.gi][SC.ii];
    SC.inject = true; try { el.click(); } finally { SC.inject = false; }
    if (scanOn() && document.contains(el)) scanStart(); // the click did not re-render (for example a disabled-looking button)
  }
  document.addEventListener('keydown', function (e) {
    if (!scanOn() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault(); e.stopPropagation(); if (e.repeat) return;
      if (S.scan === 'step' && e.key === ' ') scanTick(); else scanPress();
    } else if (e.key === 'Escape' && SC.lvl === 1) { e.preventDefault(); SC.lvl = 0; scanDraw(); }
  }, true);
  document.addEventListener('click', function (e) {
    if (SC.inject || !scanOn() || e.target.closest('.top, .skip')) return;
    e.preventDefault(); e.stopPropagation(); scanPress();
  }, true);

  // ---------------- actions ----------------
  function addWord(ref) {
    var c = info(ref); if (!c) return;
    if (ui.sent.length < LIM.sent) ui.sent.push(ref);
    var s = document.getElementById('sent'); if (s) { s.innerHTML = chips(ui.sent); hydrate(s); s.scrollLeft = S.lang === 'ar' ? -s.scrollWidth : s.scrollWidth; }
    document.querySelectorAll('.barbtns .iconbtn').forEach(function (b) { b.disabled = false; });
    live(t('added', { x: c.label }));
    if (S.tapSay) speakParts([c], false);
  }
  function openBoard(id, push) {
    var b = boardById(id); if (!b) return;
    if (push) ui.trail.push(S.cur); else ui.trail = [];
    S.cur = id; ui.page = 0; save(true); render(false); document.getElementById('h').focus({ preventScroll: true });
    live(bname(b));
  }
  var A = {
    cell: function (el) {
      var i = +el.getAttribute('data-i'), it = curBoard().items[i]; if (!it) return;
      if (ui.edit) { openEditor(i); return; }
      if (it.r.slice(0, 2) === 'b:') { openBoard(it.r.slice(2), true); return; }
      addWord(it.r);
    },
    speak: function () {
      var parts = ui.sent.map(info).filter(Boolean); if (!parts.length) { live(t('sentHint')); return; }
      speakParts(parts, true);
    },
    delLast: function () { ui.sent.pop(); render(true); },
    clear: function () { ui.sent = []; stopSound(); render(false); var s = document.querySelector('[data-k="speak"]'); s && s.focus(); live(t('cleared')); },
    board: function (el) { openBoard(el.getAttribute('data-id'), false); },
    up: function () { var b = curBoard(), p = parentOf(b); if (ui.trail.length) ui.trail.pop(); if (p) { S.cur = p.id; ui.page = 0; save(true); render(false); document.getElementById('h').focus({ preventScroll: true }); live(bname(p)); } },
    pg: function (el) { ui.page += +el.getAttribute('data-d'); render(true); },
    editOn: function () { ui.edit = true; render(true); },
    editOff: function () { ui.edit = false; render(true); },
    add: function () {
      if (atLim('item')) { toast(atLim('item')); return; }
      var lb = atLim('btn'), lf = atLim('folder'), why = [lb, lf].filter(function (x, i, a) { return x && a.indexOf(x) === i; });
      openDlg(t('addWhat'), (why.length ? '<p class="hint warn" id="addLim">' + why.map(esc).join(' ') + '</p>' : '') + '<div class="stack"><button type="button" class="btn big" data-act="addNew" data-k="addNew"' + (lb ? ' disabled aria-describedby="addLim"' : '') + '>' + I.cam + esc(t('newBtn')) + '</button><button type="button" class="btn big" data-act="addWord" data-k="addWord">' + I.talk + esc(t('libWord')) + '</button><button type="button" class="btn big" data-act="addFolder" data-k="addFolder"' + (lf ? ' disabled aria-describedby="addLim"' : '') + '>' + I.plus + esc(t('newFolder')) + '</button></div>');
    },
    addNew: function () { openEditor(null, 'u'); },
    addFolder: function () { openEditor(null, 'b'); },
    addWord: function () {
      picker(function (r) { if (!own(W, r)) return; if (atLim('item')) { toast(atLim('item')); return; } var b = curBoard(); b.items.push({ r: r, h: false }); save(); closeDlg(); ui.page = Math.floor(b.items.length / (S.cols * S.rows)); render(false); var f = document.querySelector('[data-k="add"]'); f && f.focus(); live(t('added', { x: wordLabel(r) })); }, true);
    },
    newBoard: function () { if (atLim('board')) { toast(atLim('board')); return; } var b = { id: uid(), k: null, n: t('newBoard'), ic: 'star', f: false, items: [] }; S.boards.push(b); S.cur = b.id; ui.trail = []; ui.page = 0; save(); render(false); var i = document.getElementById('bn'); i && (i.focus(), i.select()); },
    delBoard: function () {
      var b = curBoard(); if (b.f || S.boards.filter(function (x) { return !x.f; }).length < 2 || !confirm(t('delBoardQ', { x: bname(b) }))) return;
      S.boards = S.boards.filter(function (x) { return x !== b; }); S.boards.forEach(function (x) { x.items = x.items.filter(function (i) { return i.r !== 'b:' + b.id; }); });
      gc(); S.cur = S.boards.filter(function (x) { return !x.f; })[0].id; ui.trail = []; ui.page = 0; save() && sweepMedia(); render(false); document.getElementById('h').focus();
    },
    // editor
    edPic: function () {
      var keep = edBody;
      picker(function (r) { if (!own(P, r)) return; ED.p = r; ED.picChosen = true; if (ED.url) URL.revokeObjectURL(ED.url); ED.url = null; ED.blob = null; if (ED.kind !== 'w' && !document.getElementById('el') && !ED.label && own(W, r)) ED.label = wordLabel(r); document.getElementById('dlgT').textContent = ED.idx != null ? t('editBtn') : (ED.kind === 'b' ? t('newFolder') : t('newBtn')); setDlgBody(keep(), 'edPic'); }, false);
    },
    edCat: function (el) { var v = el.getAttribute('data-v'); if (CATS.indexOf(v) >= 0) { ED.c = v; edRefresh('cat' + v); } },
    recGo: function () { recGo(); },
    recStop: function () { recStop(false); },
    recPlay: function () {
      if (ED.voUrl) { stopSound(); var a = new Audio(ED.voUrl); curAudio = a; a.play().catch(function () {}); }
      else if (ED.vo) { stopSound(); playVoice(ED.vo).catch(function () {}); }
    },
    recDel: function () { if (ED.voUrl) URL.revokeObjectURL(ED.voUrl); ED.voUrl = null; ED.voBlob = null; ED.voDel = true; edRefresh('recGo'); },
    edHide: function () { var it = curBoard().items[ED.idx]; it.h = !it.h; save(); render(false); edRefresh('edHide'); },
    edMove: function (el) {
      var it = curBoard().items, i = ED.idx, j = i + (+el.getAttribute('data-d')); if (j < 0 || j >= it.length) return;
      var x = it.splice(i, 1)[0]; it.splice(j, 0, x); ED.idx = j; save(); ui.page = Math.floor(j / (S.cols * S.rows)); render(false);
      edRefresh(el.getAttribute('data-k')); dlgBack = document.querySelector('[data-k="c-' + j + '"]');
    },
    edOpen: function () { var id = ED.board.id; closeDlg(); openBoard(id, true); },
    edRemove: function () {
      var b = curBoard(), it = b.items[ED.idx], c = info(it.r); if (!confirm(t('removeQ', { x: c ? c.label : '?' }))) return;
      b.items.splice(ED.idx, 1); gc(); save() && sweepMedia(); closeDlg(); render(false); var f = document.querySelector('[data-k="c-' + Math.min(ED ? ED.idx : 0, b.items.length - 1) + '"]') || document.querySelector('[data-k="add"]'); f && f.focus();
    },
    edCancel: function () { closeDlg(); },
    edSave: function () { edSave(); },
    // grown-ups
    lang: function (el) { var v = el.getAttribute('data-v'); if (own(T, v)) { S.lang = v; save(); render(true); } },
    dial: function (el) { S.dial = el.getAttribute('data-v') === 'msa' ? 'msa' : 'gulf'; save(); render(true); },
    g: function (el) { S.g = el.getAttribute('data-v') === 'f' ? 'f' : 'm'; save(); render(true); },
    theme: function (el) { var v = el.getAttribute('data-v'); if (['auto', 'light', 'dark'].indexOf(v) >= 0) { S.theme = v; save(); render(true); } },
    rate: function (el) { S.rate = el.getAttribute('data-v') === 's' ? 's' : 'n'; save(); render(true); },
    scan: function (el) { var v = el.getAttribute('data-v'); if (['off', 'auto', 'step'].indexOf(v) >= 0) { S.scan = v; save(); render(true); } },
    scanMs: function (el) { var v = +el.getAttribute('data-v'); if ([1000, 1500, 2000, 3000].indexOf(v) >= 0) { S.scanMs = v; save(); render(true); } },
    preset: function (el) { var m = /^([2-6])x([2-8])$/.exec(el.getAttribute('data-v')); if (m) { S.cols = +m[1]; S.rows = +m[2]; ui.page = 0; save(); render(true); } },
    grid: function (el) { var k = el.getAttribute('data-v'), d = +el.getAttribute('data-d'); if (k === 'cols') S.cols = Math.min(6, Math.max(2, S.cols + d)); if (k === 'rows') S.rows = Math.min(8, Math.max(2, S.rows + d)); ui.page = 0; save(); render(true); },
    tryVoice: function () { speakParts(['hello', 'i', 'want', 'play'].map(info), true); },
    exportOne: function () { var id = document.getElementById('xb').value; doExport(boardById(id) ? [id] : null); },
    exportAll: function () { doExport(null); },
    erase: function () {
      if (!confirm(t('eraseQ'))) return;
      wipeMedia().then(function () {
        var lang = S.lang; try { localStorage.removeItem(KEY); localStorage.removeItem(KEEP); localStorage.removeItem(UNREAD); } catch (e) {} FALLBACK = false; HOLD = false; LAST = null; PEND = null; ui.sent = []; ui.trail = []; ui.page = 0; S = defaults(); S.lang = lang; save(); render(false); toast(t('erased')); document.getElementById('h').focus();
      });
    },
    oldDl: function () {
      var raw = null; try { raw = localStorage.getItem(UNREAD); if (raw == null && HOLD) raw = localStorage.getItem(KEY); } catch (e) {}
      if (raw == null) { render(true); return; }
      var a = document.createElement('a'), u = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
      a.href = u; a.download = 'sawti-old-boards-' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 4000); toast(t('saved'));
    },
    oldDel: function () {
      if (!confirm(t('oldDelQ'))) return;
      try { localStorage.removeItem(UNREAD); localStorage.removeItem(KEEP); } catch (e) {}
      // the old boards are gone by choice: start saving again, and let unused photos and voices be tidied
      HOLD = false; FALLBACK = false; PEND = null; if (save()) sweepMedia(); render(false); toast(t('oldGone')); document.getElementById('h').focus();
    },
    impAdd: function () { finishImport('add'); },
    impRep: function () { finishImport('replace'); },
    impCancel: function () { IMP = null; closeDlg(); }
  };
  document.addEventListener('click', function (e) {
    var tap = e.target.closest('[data-tap=speak]'); if (tap) { A.speak(); return; }
    var el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
    var a = el.getAttribute('data-act'); if (!own(A, a)) return;
    // another tab saved a moment ago: start from its boards. A tapped button is found again by what it is, not by
    // its old place; if it is gone, or an open editor's button is gone, the tap is dropped and the board redrawn.
    var cb0 = curBoard(), tapped = a === 'cell' ? cb0.items[+el.getAttribute('data-i')] : null, ref = tapped && tapped.r;
    if (sync()) {
      var i2 = a === 'cell' && curBoard().id === cb0.id ? curBoard().items.map(function (x) { return x.r; }).indexOf(ref) : -1;
      if ((a === 'cell' && i2 < 0) || (/^(ed|rec)[A-Z]/.test(a) && a !== 'editOn' && a !== 'editOff' && !ED)) { if (!dlg.open) render(true); return; }
      if (a === 'cell') el.setAttribute('data-i', i2);
    }
    A[a](el);
  });
  document.addEventListener('change', function (e) {
    var el = e.target, k = el.getAttribute && el.getAttribute('data-chg'); if (!k) return;
    if (k === 'sw' || k === 'bname') sync();
    if (k === 'sw') { var v = el.getAttribute('data-v'); if (['big', 'still', 'hc', 'tts', 'recFirst', 'tapSay'].indexOf(v) >= 0) { S[v] = el.checked; save(); render(true); } }
    if (k === 'bname') { var n = str(el.value, LIM.name); if (n) { var b = curBoard(); b.n = n; b.k = null; save(); render(true); } }
    if (k === 'edLabel' && ED) { ED.label = str(el.value, LIM.label); var pl = dlg.querySelector('.preview .lbl'); pl && (pl.textContent = ED.label || '…'); }
    if (k === 'photo' && el.files && el.files[0] && ED) {
      var lb = document.getElementById('el'); if (lb) ED.label = str(lb.value, LIM.label);
      shrink(el.files[0]).then(function (b) { if (!ED) return; if (ED.url) URL.revokeObjectURL(ED.url); ED.blob = b; ED.url = URL.createObjectURL(b); ED.p = null; edRefresh('el'); }).catch(function () { toast(t('camErr')); });
    }
    if (k === 'import' && el.files && el.files[0]) { readImport(el.files[0]); el.value = ''; }
  });
  document.addEventListener('input', function (e) { if (ED && e.target.id === 'el') { ED.label = str(e.target.value, LIM.label); var pl = dlg.querySelector('.preview .lbl'); pl && (pl.textContent = ED.label || '…'); } });
  // arrow keys move between buttons on the board (left and right follow the reading direction)
  document.addEventListener('keydown', function (e) {
    var c = e.target.closest && e.target.closest('#grid .cell'); if (!c || scanOn()) return;
    var d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: S.cols, ArrowUp: -S.cols }[e.key]; if (!d) return;
    if (root.dir === 'rtl' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) d = -d;
    var all = [].slice.call(document.querySelectorAll('#grid .cell')), i = all.indexOf(c), j = i + d;
    while (j >= 0 && j < all.length && all[j].tagName !== 'BUTTON') j += d > 0 ? 1 : -1;
    if (j >= 0 && j < all.length) { e.preventDefault(); all[j].focus(); }
  });

  // ---------------- share: board files ----------------
  function b64(blob) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { var base = (blob.type || '').split(';')[0]; ok(String(r.result).replace(/^data:[^,]*,/, 'data:' + base + ';base64,')); }; r.onerror = no; r.readAsDataURL(blob); }); }
  function doExport(ids) {
    var media = document.getElementById('xm') ? document.getElementById('xm').checked : true;
    var pick = {};
    var walk = function (id, n) { if (own(pick, id) || n > 30) return; var b = boardById(id); if (!b) return; pick[id] = 1; b.items.forEach(function (i) { if (i.r.slice(0, 2) === 'b:') walk(i.r.slice(2), n + 1); }); };
    (ids || S.boards.map(function (b) { return b.id; })).forEach(function (id) { walk(id, 0); });
    var boards = S.boards.filter(function (b) { return own(pick, b.id); }), usedB = {}, words = {};
    boards.forEach(function (b) { b.items.forEach(function (i) { if (i.r.slice(0, 2) === 'u:') usedB[i.r.slice(2)] = 1; else if (own(W, i.r)) words[i.r] = 1; }); });
    var btns = S.btns.filter(function (u) { return own(usedB, u.id); }).map(function (u) { return { id: u.id, l: u.l, p: u.p, ph: media ? u.ph : null, vo: media ? u.vo : null, c: u.c }; });
    var rec = {}; if (media) Object.keys(S.rec).forEach(function (k) { var m = RECKEY.exec(k); if (m && own(words, m[2])) rec[k] = S.rec[k]; });
    var out = {}, jobs = [];
    var grab = function (store, id) { jobs.push(get(store, id).then(function (b) { return b ? b64(b).then(function (d) { out[id] = d; }) : null; }).catch(function () {})); };
    btns.forEach(function (u) { if (u.ph) grab('photos', u.ph); if (u.vo) grab('voices', u.vo); });
    Object.keys(rec).forEach(function (k) { grab('voices', rec[k]); });
    Promise.all(jobs).then(function () {
      var data = JSON.stringify({ app: 'sawti', kind: 'boards', v: 1, saved: new Date().toISOString(), boards: boards, btns: btns, rec: rec, media: out });
      var first = ids && ids.length === 1 ? bname(boardById(ids[0])) : 'boards', slug = first.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'board';
      var a = document.createElement('a'), u = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
      a.href = u; a.download = 'sawti-' + slug + '-' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(a); a.click(); a.remove();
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
  var IMP = null;
  function readImport(file) {
    if (file.size > LIM.file) { toast(t('importBig')); return; }
    var r = new FileReader();
    r.onload = function () {
      var d; try { d = JSON.parse(r.result); } catch (e) { d = null; }
      if (!d || typeof d !== 'object' || Array.isArray(d) || d.app !== 'sawti' || d.kind !== 'boards' || d.v !== 1) { toast(t('importBad')); return; }
      var c = cleanData(d); if (!c.boards.length) { toast(t('importBad')); return; }
      var probe = { boards: c.boards.slice(), btns: c.btns.slice(), rec: {} }; gc(probe);
      var lim = overLim(probe); if (lim) { toast(t('impLim', { x: lim })); return; }
      IMP = { c: c, media: d.media && typeof d.media === 'object' && !Array.isArray(d.media) ? d.media : {} };
      var top = c.boards.filter(function (b) { return !b.f; }); if (!top.length) { c.boards[0].f = false; top = [c.boards[0]]; }
      var names = top.slice(0, 8).map(function (b) { return bname(b); }).join(', ') + (top.length > 8 ? '…' : '');
      openDlg(t('impT'), '<p>' + esc(t('impQ', { n: top.length, x: names })) + '</p><div class="stack mt"><button type="button" class="btn pri" data-act="impAdd" data-k="impAdd">' + I.plus + esc(t('impAdd')) + '</button><button type="button" class="btn danger" data-act="impRep" data-k="impRep">' + esc(t('impRep')) + '</button><button type="button" class="btn" data-act="impCancel" data-k="impCancel">' + esc(t('cancel')) + '</button></div>');
    };
    r.readAsText(file);
  }
  function finishImport(mode) {
    if (!IMP) return;
    if (mode === 'replace' && !confirm(t('impRepQ'))) return; // a second, plain question before anything is deleted
    if (HOLD && !confirm(t('oldImpQ'))) return; // the only copy of the old boards would be written over
    var c = IMP.c, media = IMP.media; IMP = null; closeDlg();
    // every id from the file gets a fresh id on this device, so a file can never point at, or overwrite, existing data
    var bm = new Map(), um = new Map();
    c.boards.forEach(function (b) { bm.set(b.id, uid()); }); c.btns.forEach(function (u) { um.set(u.id, uid()); });
    var src = function (id) { return id && own(media, id) ? id : null; };
    var topKeys = {}; if (mode === 'add') S.boards.forEach(function (b) { if (b.k && !b.f) topKeys[b.k] = 1; });
    var boards = c.boards.map(function (b) {
      var k = b.k, n = b.n; if (mode === 'add' && k && !b.f && own(topKeys, k)) { n = bname(b) + ' (2)'; k = null; }
      return { id: bm.get(b.id), k: k, n: n, ic: b.ic, f: b.f, items: b.items.map(function (i) { var r = i.r; if (r.slice(0, 2) === 'b:') r = 'b:' + bm.get(r.slice(2)); else if (r.slice(0, 2) === 'u:') r = 'u:' + um.get(r.slice(2)); return { r: r, h: i.h }; }) };
    });
    var btns = c.btns.map(function (u) { return { id: um.get(u.id), l: u.l, p: u.p, ph: null, vo: null, c: u.c, _ph: src(u.ph), _vo: src(u.vo) }; });
    // the new state is built on a copy; S stays as it is until the copy is safely saved
    var ns = JSON.parse(JSON.stringify(S));
    if (mode === 'replace') { ns.boards = boards; ns.btns = btns; ns.rec = {}; }
    else { ns.boards = ns.boards.concat(boards); ns.btns = ns.btns.concat(btns); }
    gc(ns); // drop folders and buttons that no imported board uses
    var lim = overLim(ns); if (lim) { toast(t('impLim', { x: lim })); return; }
    // one job per use: every button and recording gets its own copy of a picture or sound, so deleting one never
    // removes another's. Each file item is decoded once, and the jobs run one after another to keep memory low.
    var jobs = [];
    ns.btns.forEach(function (u) {
      if (!own(u, '_ph')) return;
      if (u._ph) jobs.push({ src: u._ph, kind: 'image', done: function (id) { u.ph = id; } });
      if (u._vo) jobs.push({ src: u._vo, kind: 'audio', done: function (id) { u.vo = id; } });
      delete u._ph; delete u._vo;
    });
    Object.keys(c.rec).forEach(function (k) { var sid = src(c.rec[k]); if (sid && (mode === 'replace' || !own(ns.rec, k))) jobs.push({ src: sid, kind: 'audio', done: function (id) { ns.rec[k] = id; } }); });
    var cache = new Map(), written = [], bytes = 0, base = S, saved = false;
    var decode = function (j) { var key = j.kind + ':' + j.src; if (!cache.has(key)) cache.set(key, decodeMedia(media[j.src], j.kind).catch(function () { return null; })); return cache.get(key); };
    var undo = function () { return Promise.all(written.map(function (w) { busy.delete(w[1]); return del(w[0], w[1]).catch(function () {}); })); };
    jobs.reduce(function (chain, j) {
      return chain.then(function () {
        return decode(j).then(function (blob) {
          if (!blob) return; // a picture or sound that is not allowed is left out; the button keeps a pictogram
          bytes += blob.size; if (bytes > LIM.media) throw new Error('media'); // checked before each write
          var store = j.kind === 'image' ? 'photos' : 'voices', id = uid(); busy.add(id); written.push([store, id]);
          return put(store, id, blob).then(function () { j.done(id); }); // a failed write fails the whole import
        });
      });
    }, Promise.resolve()).then(function () {
      ns.btns.forEach(function (u) { if (!u.ph && !u.p) u.p = 'star'; });
      var first = boards.filter(function (b) { return !b.f && ns.boards.indexOf(b) >= 0; })[0]; if (first) ns.cur = first.id;
      if (!ns.boards.some(function (b) { return b.id === ns.cur && !b.f; })) ns.cur = ns.boards.filter(function (b) { return !b.f; })[0].id;
      sync(); if (S !== base) throw new Error('again'); // another tab saved boards meanwhile: never overwrite them
      var prevText = LAST; stamp(ns); var txt = JSON.stringify(ns); localStorage.setItem(KEY, txt); // throws when the device is full
      wrote(prevText, ns);
      // saved: from here on the new photos and voices belong to saved boards, so nothing below may undo them
      var done = written; written = []; saved = true; LAST = txt; HOLD = false;
      S = ns; done.forEach(function (w) { busy.soon(w[1]); }); cache.clear();
      ui.trail = []; ui.page = 0; ui.sent = [];
      sweepMedia(); // only now are the old photos and voices (after Replace) or unused ones removed
      render(false); toast(t('importOk')); document.getElementById('h').focus();
    }).catch(function (err) {
      var m = err && err.message;
      if (saved) { try { toast(t('importOk')); } catch (x) {} return; } // the boards were saved; a later error (drawing the page) must not delete their media
      cache.clear(); undo().then(function () { toast(m === 'media' ? t('impMedia', { n: Math.round(LIM.media / 1e6) }) : m === 'again' ? t('impAgain') : t('impFail')); });
    });
  }

  // ---------------- other tabs ----------------
  // Another tab (or window) saved: take its boards, keep this tab's place, and re-point an open editor at the
  // same button. Every later save then starts from the newest boards, so tabs never undo each other's work.
  function reloadFromStorage(raw) {
    var o; try { if (raw === undefined) raw = localStorage.getItem(KEY); o = JSON.parse(raw); } catch (e) { return false; }
    if (!readable(o)) return false;
    var cur = S.cur; S = clean(o); LAST = raw; if (FALLBACK) FALLBACK = false; HOLD = false;
    if (boardById(cur)) S.cur = cur; else { ui.trail = []; ui.page = 0; }
    ui.trail = ui.trail.filter(function (id) { return !!boardById(id); });
    ui.sent = ui.sent.filter(function (r) { return !!info(r); });
    if (ED) {
      var bb = boardById(ED.bid), idx = bb && ED.ref ? bb.items.map(function (i) { return i.r; }).indexOf(ED.ref) : null;
      if (!bb || idx === -1 || (ED.btn && !btnById(ED.btn.id)) || (ED.board && !boardById(ED.board.id))) { ED.gone = true; closeDlg(); toast(t('elsewhere')); }
      else {
        if (ED.btn) ED.btn = btnById(ED.btn.id);
        if (ED.board) ED.board = boardById(ED.board.id);
        if (idx != null && idx !== ED.idx) { ED.idx = idx; if (!PK.cb) { var a = document.activeElement; edRefresh(a && a.getAttribute && a.getAttribute('data-k')); } }
      }
    }
    return true;
  }
  // incoming(): the saved text changed under this tab. Returns true when this tab's boards changed.
  function incoming(raw) {
    if (raw === LAST || raw == null) return false;
    var o; try { o = JSON.parse(raw); } catch (e) { return false; }
    if (!readable(o)) return false;
    if (descends(o)) PEND = null; // the other tab built on this tab's saves: nothing of ours is missing
    if (PEND && !(Date.now() - PEND.at < PTTL)) PEND = null; // too long ago to merge safely (see PTTL)
    if (!okId(o.rev)) PEND = null; // saved by an older Sawti (v3) that does not stamp its saves: take it as it is
    if (!PEND) return reloadFromStorage(raw);
    // the other tab saved without having seen this tab's last change: put that change back on top and save
    var base = known(o); if (!base) { PEND = null; return reloadFromStorage(raw); }
    var m = merge3(base, PEND.mine, o);
    m.rev = o.rev; m.anc = PEND.revs.slice().reverse().concat(o.anc || []).slice(0, ANC - 1);
    reloadFromStorage(JSON.stringify(m));
    PEND.base = o; save(true); // anc now names both tabs' saves, so the other tab takes this one as it is
    return true;
  }
  // merge3(): theirs, plus what this tab changed between base and mine, field by field. The tab doing the merge is
  // the one whose save was written over, so its save was the earlier one: where both tabs changed the same field,
  // theirs (the later save) stands. Built from clean() states, so the result is as safe as either.
  function merge3(b0, m0, t0) {
    var B = clean(b0), M = clean(m0), R = clean(t0);
    // take: this tab's value for field k, unless the other tab changed that field too
    var take = function (r, b, m, k) { if (m[k] !== b[k] && r[k] === b[k]) r[k] = m[k]; };
    ['lang', 'dial', 'g', 'theme', 'big', 'still', 'hc', 'tts', 'recFirst', 'tapSay', 'rate', 'cols', 'rows', 'scan', 'scanMs'].forEach(function (k) { take(R, B, M, k); });
    var byId = function (l) { var x = new Map(); l.forEach(function (i) { x.set(i.id, i); }); return x; };
    var bB = byId(B.btns), rB = byId(R.btns);
    M.btns.forEach(function (u) {
      var o = bB.get(u.id), r = rB.get(u.id);
      if (!o) { if (!r) R.btns.push(u); return; } // added here
      if (!r) return; // removed in the other tab: that stands
      // changed here: a new picture is one change (ph and p together), the label, voice and colour are each their own
      if ((u.ph !== o.ph || u.p !== o.p) && r.ph === o.ph && r.p === o.p) { r.ph = u.ph; r.p = u.p; }
      ['l', 'vo', 'c'].forEach(function (k) { take(r, o, u, k); });
    });
    var bBd = byId(B.boards), mBd = byId(M.boards);
    B.boards.forEach(function (b) { if (!mBd.has(b.id)) { R.boards = R.boards.filter(function (x) { return x.id !== b.id; }); R.boards.forEach(function (x) { x.items = x.items.filter(function (i) { return i.r !== 'b:' + b.id; }); }); } });
    M.boards.forEach(function (mb) {
      var bb = bBd.get(mb.id), rb = byId(R.boards).get(mb.id);
      if (!bb) { if (!rb) R.boards.push(mb); return; } // a board or folder added here
      if (!rb) return; // deleted in the other tab: that stands
      ['n', 'k', 'ic', 'f'].forEach(function (k) { take(rb, bb, mb, k); });
      rb.items = mergeItems(bb.items, mb.items, rb.items);
    });
    var ks = {}; Object.keys(B.rec).concat(Object.keys(M.rec)).forEach(function (k) { ks[k] = 1; });
    Object.keys(ks).forEach(function (k) { var bv = own(B.rec, k) ? B.rec[k] : null, mv = own(M.rec, k) ? M.rec[k] : null; var rv = own(R.rec, k) ? R.rec[k] : null; if (bv !== mv && rv === bv) { if (mv) R.rec[k] = mv; else delete R.rec[k]; } });
    gc(R);
    if (!R.boards.some(function (b) { return !b.f; })) return clean(t0); // never leave no boards: keep theirs
    return R;
  }
  function mergeItems(b, m, r) {
    var key = function (l) { var x = new Map(); l.forEach(function (i) { if (!x.has(i.r)) x.set(i.r, i); }); return x; };
    var kb = key(b), km = key(m);
    var out = r.filter(function (i) { return !(kb.has(i.r) && !km.has(i.r)); }).map(function (i) { return { r: i.r, h: i.h }; }); // removed here
    var ko = key(out);
    var kr = key(r);
    m.forEach(function (i) { var o = kb.get(i.r), x = ko.get(i.r), t = kr.get(i.r); if (o && x && t && o.h !== i.h && t.h === o.h) x.h = i.h; }); // hidden or shown here
    var both = new Set(b.filter(function (i) { return km.has(i.r); }).map(function (i) { return i.r; }));
    var seq = function (l) { return l.filter(function (i) { return both.has(i.r); }).map(function (i) { return i.r; }).join('\n'); };
    if (seq(b) !== seq(m)) { // moved here: the buttons both sides had follow this tab's order, the rest keep their places
      var mine = m.filter(function (i) { return both.has(i.r) && ko.has(i.r); }).map(function (i) { return ko.get(i.r); }), k = 0;
      out = out.map(function (i) { return both.has(i.r) ? (mine[k++] || i) : i; });
    }
    m.forEach(function (i) { if (!kb.has(i.r) && !ko.has(i.r)) { out.push({ r: i.r, h: i.h }); ko.set(i.r, 1); } }); // added here
    return out;
  }
  // back from the back-forward cache: storage events were missed meanwhile, so take the saved boards as they are
  window.addEventListener('pageshow', function (e) { if (!e.persisted) return; PEND = null; if (sync()) render(!dlg.open); });
  window.addEventListener('storage', function (e) {
    if (e.key === UNREAD) { if (!dlg.open) render(true); return; } // the old boards were deleted in another tab
    if (e.key !== KEY && e.key !== null) return;
    if (PEND && e.newValue) { try { if (descends(JSON.parse(e.newValue))) PEND = null; } catch (x) {} }
    var raw; try { raw = localStorage.getItem(KEY); } catch (x) { return; }
    if (incoming(raw)) render(!dlg.open);
  });

  // ---------------- start ----------------
  window.addEventListener('hashchange', go);
  var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { fit(); if (SC.groups.length && scanOn()) { SC.groups = scanGroups(); scanDraw(); } }, 120); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener && matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { apply(); });
  go();
  if (FALLBACK === true) toast(t(BLOCKED ? 'blocked' : 'oldT')); // said once on opening; the notice stays on screen
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();
