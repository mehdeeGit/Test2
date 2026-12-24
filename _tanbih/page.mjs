// Tanbih product page (EN, AR, FR), built by _tanbih/build.mjs. Do not run alone.
// The header menu, its translations (N) and the footer come from solutions/family/index.html, like the studio pages.
// The "try it" block runs the same engine and rules as the app, in the visitor's browser: nothing is sent anywhere.
import fs from 'node:fs'; import path from 'node:path';

const ORIGIN = 'https://auresslabs.com', BASE = '/solutions/business/tanbih/';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const js = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

// Inline icons (24px, 1.8 stroke, currentColor). Drawn for this page: no logos of other companies or of the State.
const P = {
  sync: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M9 15.5a3 3 0 0 1 5.2-2M15 14.5a3 3 0 0 1-5.2 2"/><path d="M14.5 11.5v2h-2M9.5 18.5v-2h2"/>',
  law: '<path d="M12 3v18M7 21h10M5 7h14"/><path d="M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z"/>',
  holiday: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M14.5 13.2a3 3 0 1 0 0 4.6 3.6 3.6 0 0 1 0-4.6z"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8 7h8M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>',
  chat: '<path d="M4 20l1.4-4A8 8 0 1 1 8 18.6z"/><path d="M9 10.5c.5 2 2 3.5 4.5 4.5l1.2-1.3 1.8.9"/>',
  pin: '<path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  offline: '<path d="M2 8.5a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0"/><circle cx="12" cy="19" r="1.2"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14.5v2.5"/>',
  board: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M9 9v11"/><circle cx="13" cy="13" r="1.3"/><circle cx="17" cy="13" r="1.3"/><circle cx="13" cy="17" r="1.3"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/>',
  sheet: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M8.5 12.5h7M8.5 16h7M12 11v7"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  down: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  case: '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 12h18"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
};
const ic = (n, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;

// ---------------- copy (English is in the HTML; Arabic and French are applied in the browser) ----------------
const C = {
  en: {
    title: 'Tanbih: Algerian tax and CNAS deadlines in your calendar | Auress Labs',
    desc: 'G50, G12, IBS, IRG, CNAS, CASNOS and CNRC deadlines worked out from the law, moved when the DGI extends them, and put in Google Calendar or Outlook. Free, in French, Arabic and English.',
    skip: 'Skip to content', crumbT: 'Tanbih', kick: 'Solutions · Business · Tanbih',
    h1: 'Every tax and CNAS deadline, <em>in your calendar.</em>',
    l1: 'G50, G12, IBS, IRG, CNAS, CASNOS, CNRC: Tanbih works out your dates from the law, follows every DGI extension and puts them in Google Calendar or Outlook. Subscribe once: when a date moves, your calendar follows.',
    open: 'Open Tanbih', tryB: 'See my deadlines', free: 'Free · No account · Works offline · French, Arabic, English',
    a1: 'Tanbih on a phone, in French: the next deadline, the G50 return, 29 days away, with a WhatsApp share button',
    a2: 'The Tanbih calendar in Arabic, right to left, with the deadlines of the month marked on the days',
    a3: 'Tanbih Pro on a computer: a board of clients and deadlines with colour codes, overdue items in red',
    tryK: 'Try it here', tryH: 'Your deadlines <em>in ten seconds.</em>', tryP: 'Choose your status. The dates below come from the same rules as the app, worked out in your browser.',
    q1: 'You are', q2: 'Employees', e_none: 'None', e_small: 'Fewer than 10', e_large: '10 or more',
    next: 'Your next deadlines', inN: 'in {n} days', in1: 'tomorrow', in0: 'today', moved: 'Extended by the DGI', we: 'Falls on a weekend: file before',
    subH: 'Put them in your calendar', subP: 'Subscribe once. When a date moves, your calendar updates itself.',
    g: 'Google Calendar', o: 'Outlook.com', o365: 'Microsoft 365', ap: 'iPhone and Mac', dl: 'Download .ics',
    tryNote: 'Nothing you choose here is sent to us.', how_t: 'Getting alerts', how_d: 'The .ics file carries alerts 3 days and 1 day before, but does not update. A subscription updates, but Google Calendar and Outlook do not show its alerts: turn on notifications for the Tanbih calendar if its settings offer them, or add key deadlines one by one from the app. On iPhone: Settings › Calendar › Accounts › Subscribed Calendars › Tanbih, turn off “Remove Alerts”.', full: 'Open the full app',
    capK: 'What it does', capH: 'Built for the way <em>Algerian deadlines really work.</em>',
    c1h: 'Your calendar, not ours', c1p: 'Subscribe once in Google Calendar, Outlook or on your iPhone. When the DGI extends a date, your phone updates by itself.',
    c2h: 'The law behind every date', c2p: 'Each deadline shows its article, the official source and the day we last checked it. Not checked for 30 days? It says so.',
    c3h: 'Holidays handled', c3p: 'A deadline on a public holiday moves to the next working day, as the law says. Eid dates are estimated and marked as such.',
    c4h: 'Penalty estimator', c4p: 'See what a late G50, IFU or CNAS payment costs, month by month, worked out from the articles of the codes.',
    c5h: 'Share on WhatsApp', c5p: 'Send a reminder to a partner or your accountant in one tap, with the date and its legal basis.',
    c6h: 'Find the right office', c6p: 'Pick your wilaya, out of all 69: Tanbih says which office handles your file and opens the search in OpenStreetMap or Google Maps.',
    c7h: 'Works offline', c7p: 'Install it on your phone. It opens without a connection, in French, Arabic or English, light or dark.',
    c8h: 'Stays on your phone', c8p: 'No account and no tracking in the app. Your profile and your notes never leave your device.',
    rulesK: 'Rules move', rulesH: 'In 2026, the G1 date <em>moved twice.</em>', rulesP: 'A printed calendar was wrong for weeks. Tanbih records each DGI communiqué, keeps the history and updates every subscribed calendar.',
    tl0: 'Date in the law', tl1: 'First extension', tl2: 'Second extension, in force',
    proK: 'Tanbih Pro', ea: 'Early access · founding offer', proH: 'For accountants, fiscal agents and <em>domiciliation centres.</em>',
    proP: 'All your clients and all their deadlines on one board. Reminders go out from your own WhatsApp and email, in one gesture.',
    p1: 'Client board with traffic-light urgency, filters and a timeline', p2: 'WhatsApp, Gmail and Outlook reminders written in French or Arabic, with your firm’s name: you press send',
    p3: 'Import and export Excel and CSV, and a monthly report per client to print', p4: 'Client files stay in your browser, with a password-encrypted backup. Nothing on our servers',
    join: 'Join Pro early access', demo: 'Try the demo firm',
    joinM: 'I would like to join Tanbih Pro early access for my firm.',
    honH: 'Not tax advice', honP: 'Tanbih reads the official texts and shows its sources, but the law and your own situation decide. Check with your tax office or your accountant before you file.',
    srcH: 'Official sources', srcP: 'Rules last checked on {d}. Each deadline in the app lists the articles it rests on.', privL: 'How Tanbih handles your data',
    faqH: 'Questions', fq1: 'Is it free?', fa1: 'Yes. The calendar, the reminders, the penalty estimator and the map are free. Tanbih Pro, for firms that follow many clients, is in early access.',
    fq2: 'Who is it for?', fa2: 'Auto-entrepreneurs with the ANAE card, traders and craftsmen on the IFU, individuals on the actual-profit regime, liberal professions on the simplified regime (quarterly G50), and companies (SARL, EURL, SPA), with or without employees.',
    fq3: 'What if a date changes?', fa3: 'We follow the DGI and CNAS communiqués. When a date moves, we update the rules, and subscribed calendars pick it up within about a day.',
    fq4: 'Does Tanbih file for me?', fa4: 'No. It reminds you and shows what to file and where. You file as usual, online or at your tax office, CNAS or CASNOS agency.',
    fq5: 'Is my data safe?', fa5: 'The free app keeps your profile on your phone. Pro keeps client files in your browser; the backup file is encrypted with your password. Nothing reaches our servers.',
    ctaH: 'Never miss a deadline again.', ctaP: 'Free, in French, Arabic and English.',
  },
  fr: {
    title: 'Tanbih : échéances fiscales et CNAS en Algérie, dans votre agenda | Auress Labs',
    desc: 'G50, G12, IBS, IRG, CNAS, CASNOS et CNRC : vos échéances calculées selon la loi, mises à jour à chaque prorogation de la DGI, dans Google Agenda ou Outlook. Gratuit, en français, arabe et anglais.',
    skip: 'Aller au contenu', crumbT: 'Tanbih', kick: 'Solutions · Entreprises · Tanbih',
    h1: 'Toutes vos échéances fiscales et CNAS, <em>dans votre agenda.</em>',
    l1: 'G50, G12, IBS, IRG, CNAS, CASNOS, CNRC : Tanbih calcule vos dates selon la loi, suit chaque prorogation de la DGI et les place dans Google Agenda ou Outlook. Abonnez-vous une fois : quand une date bouge, votre agenda suit.',
    open: 'Ouvrir Tanbih', tryB: 'Voir mes échéances', free: 'Gratuit · Sans compte · Hors ligne · Français, arabe, anglais',
    a1: 'Tanbih sur un téléphone, en français : la prochaine échéance, la G50, dans 29 jours, avec un bouton de partage WhatsApp',
    a2: 'Le calendrier Tanbih en arabe, de droite à gauche, avec les échéances du mois sur les jours',
    a3: 'Tanbih Pro sur un ordinateur : un tableau clients et échéances avec code couleur, les retards en rouge',
    tryK: 'Essayez ici', tryH: 'Vos échéances <em>en dix secondes.</em>', tryP: 'Choisissez votre statut. Les dates ci-dessous viennent des mêmes règles que l’app, calculées dans votre navigateur.',
    q1: 'Vous êtes', q2: 'Salariés', e_none: 'Aucun', e_small: 'Moins de 10', e_large: '10 ou plus',
    next: 'Vos prochaines échéances', inN: 'dans {n} jours', in1: 'demain', in0: 'aujourd’hui', moved: 'Prorogé par la DGI', we: 'Tombe un week-end : déposez avant',
    subH: 'Mettez-les dans votre agenda', subP: 'Abonnez-vous une fois. Quand une date change, votre agenda se met à jour tout seul.',
    g: 'Google Agenda', o: 'Outlook.com', o365: 'Microsoft 365', ap: 'iPhone et Mac', dl: 'Fichier .ics',
    tryNote: 'Rien de ce que vous choisissez ici ne nous est envoyé.', how_t: 'Recevoir les alertes', how_d: 'Le fichier .ics porte des alertes 3 jours et 1 jour avant, mais ne se met pas à jour. L’abonnement se met à jour, mais Google Agenda et Outlook n’affichent pas ses alertes : activez les notifications du calendrier Tanbih si ses réglages le proposent, ou ajoutez les échéances clés une par une depuis l’app. Sur iPhone : Réglages › Calendrier › Comptes › Calendriers abonnés › Tanbih, désactivez « Supprimer les alertes ».', full: 'Ouvrir l’app complète',
    capK: 'Ce qu’il fait', capH: 'Pensé pour les échéances <em>telles qu’elles sont en Algérie.</em>',
    c1h: 'Votre agenda, pas le nôtre', c1p: 'Abonnez-vous une fois dans Google Agenda, Outlook ou sur iPhone. Quand la DGI proroge une date, votre téléphone se met à jour seul.',
    c2h: 'La loi derrière chaque date', c2p: 'Chaque échéance affiche son article, la source officielle et la date de notre dernière vérification. Plus de 30 jours ? C’est indiqué.',
    c3h: 'Jours fériés pris en compte', c3p: 'Une échéance qui tombe un jour férié passe au premier jour ouvrable, comme le prévoit la loi. Les dates de l’Aïd sont estimées, et signalées.',
    c4h: 'Estimateur de pénalités', c4p: 'Voyez ce que coûte une G50, un IFU ou une CNAS payés en retard, mois par mois, d’après les articles des codes.',
    c5h: 'Partage WhatsApp', c5p: 'Envoyez un rappel à un associé ou à votre comptable en un geste, avec la date et sa base légale.',
    c6h: 'Le bon guichet', c6p: 'Choisissez votre wilaya parmi les 69 : Tanbih indique le service qui gère votre dossier et ouvre la recherche dans OpenStreetMap ou Google Maps.',
    c7h: 'Fonctionne hors ligne', c7p: 'Installez-le sur votre téléphone. Il s’ouvre sans connexion, en français, arabe ou anglais, clair ou sombre.',
    c8h: 'Reste sur votre téléphone', c8p: 'Pas de compte, pas de pistage dans l’app. Votre profil et vos notes ne quittent jamais votre appareil.',
    rulesK: 'Les règles bougent', rulesH: 'En 2026, la date de la G1 <em>a changé deux fois.</em>', rulesP: 'Un calendrier imprimé était faux pendant des semaines. Tanbih enregistre chaque communiqué de la DGI, garde l’historique et met à jour chaque agenda abonné.',
    tl0: 'Date légale', tl1: 'Première prorogation', tl2: 'Seconde prorogation, en vigueur',
    proK: 'Tanbih Pro', ea: 'Accès anticipé · offre fondateur', proH: 'Pour les comptables, agents fiscaux et <em>centres de domiciliation.</em>',
    proP: 'Tous vos clients et toutes leurs échéances sur un seul tableau. Les relances partent de votre WhatsApp et de votre e-mail, en un geste.',
    p1: 'Tableau clients avec code couleur d’urgence, filtres et chronologie', p2: 'Relances WhatsApp, Gmail et Outlook rédigées en français ou en arabe, au nom de votre cabinet : vous appuyez sur envoyer',
    p3: 'Import et export Excel et CSV, et un rapport mensuel par client à imprimer', p4: 'Les dossiers clients restent dans votre navigateur, avec une sauvegarde chiffrée par mot de passe. Rien sur nos serveurs',
    join: 'Rejoindre l’accès anticipé Pro', demo: 'Essayer le cabinet de démo',
    joinM: 'Je souhaite rejoindre l’accès anticipé de Tanbih Pro pour mon cabinet.',
    honH: 'Pas un conseil fiscal', honP: 'Tanbih lit les textes officiels et cite ses sources, mais c’est la loi et votre situation qui décident. Vérifiez auprès de votre administration ou de votre comptable avant de déposer.',
    srcH: 'Sources officielles', srcP: 'Règles vérifiées le {d}. Dans l’app, chaque échéance cite les articles sur lesquels elle repose.', privL: 'Comment Tanbih traite vos données',
    faqH: 'Questions', fq1: 'C’est gratuit ?', fa1: 'Oui. Le calendrier, les rappels, l’estimateur de pénalités et la carte sont gratuits. Tanbih Pro, pour les cabinets qui suivent de nombreux clients, est en accès anticipé.',
    fq2: 'Pour qui ?', fa2: 'Auto-entrepreneurs titulaires de la carte ANAE, commerçants et artisans à l’IFU, personnes physiques au réel, professions libérales au régime simplifié (G50 trimestrielle), et sociétés (SARL, EURL, SPA), avec ou sans salariés.',
    fq3: 'Et si une date change ?', fa3: 'Nous suivons les communiqués de la DGI et de la CNAS. Quand une date bouge, nous mettons les règles à jour, et les agendas abonnés la reçoivent en un jour environ.',
    fq4: 'Tanbih dépose-t-il pour moi ?', fa4: 'Non. Il vous prévient et montre quoi déposer et où. Vous déposez comme d’habitude, en ligne ou à votre centre des impôts, à la CNAS ou à la CASNOS.',
    fq5: 'Mes données sont-elles protégées ?', fa5: 'L’app gratuite garde votre profil sur votre téléphone. Pro garde les dossiers clients dans votre navigateur ; le fichier de sauvegarde est chiffré par votre mot de passe. Rien n’arrive sur nos serveurs.',
    ctaH: 'Ne ratez plus aucune échéance.', ctaP: 'Gratuit, en français, arabe et anglais.',
  },
  ar: {
    title: 'تنبيه: مواعيد التصريح والتسديد للضرائب والضمان الاجتماعي في الجزائر، في رزنامتك | Auress Labs',
    desc: 'G50 وG12 والضريبة على أرباح الشركات والدخل الإجمالي وCNAS وCASNOS والسجل التجاري: مواعيد التصريح والتسديد محسوبة وفق القانون، ومحدَّثة مع كل تمديد من المديرية العامة للضرائب، في رزنامة Google أو Outlook. مجاني بالعربية والفرنسية والإنجليزية.',
    skip: 'انتقل إلى المحتوى', crumbT: 'تنبيه', kick: 'الحلول · الأعمال · تنبيه',
    h1: 'كل مواعيد التصريح والتسديد للضرائب والضمان الاجتماعي، <em>في رزنامتك.</em>',
    l1: 'G50 وG12 وIBS وIRG وCNAS وCASNOS والسجل التجاري: يحسب «تنبيه» تواريخك وفق القانون، ويتابع كل تمديد من المديرية العامة للضرائب، ويضعها في رزنامة Google أو Outlook. اشترك مرة واحدة: حين يتغير تاريخ، تتبعه رزنامتك.',
    open: 'افتح تنبيه', tryB: 'اعرض مواعيدي', free: 'مجاني · بلا حساب · يعمل دون اتصال · بالعربية والفرنسية والإنجليزية',
    a1: 'تنبيه على هاتف بالفرنسية: الأجل القادم، تصريح G50، بعد 29 يوماً، مع زر مشاركة عبر واتساب',
    a2: 'رزنامة تنبيه بالعربية من اليمين إلى اليسار، ومواعيد التصريح والتسديد معلَّمة على أيام الشهر',
    a3: 'تنبيه برو على حاسوب: جدول الزبائن ومواعيدهم بالألوان، والمتأخر بالأحمر',
    tryK: 'جرّبه هنا', tryH: 'مواعيدك <em>في عشر ثوانٍ.</em>', tryP: 'اختر وضعيتك. التواريخ أدناه من نفس قواعد التطبيق، محسوبة في متصفحك.',
    q1: 'أنت', q2: 'الأجراء', e_none: 'لا أحد', e_small: 'أقل من 10', e_large: '10 أو أكثر',
    next: 'مواعيدك القادمة', inN: 'بعد {n} يوماً', in1: 'غداً', in0: 'اليوم', moved: 'مدَّدته المديرية العامة للضرائب', we: 'يصادف نهاية الأسبوع: أودِع قبله',
    subH: 'ضعها في رزنامتك', subP: 'اشترك مرة واحدة. حين يتغير تاريخ، تتحدّث رزنامتك وحدها.',
    g: 'رزنامة Google', o: 'Outlook.com', o365: 'Microsoft 365', ap: 'آيفون وماك', dl: 'ملف ‎.ics',
    tryNote: 'لا يُرسَل إلينا شيء مما تختاره هنا.', how_t: 'تلقّي التنبيهات', how_d: 'ملف ‎.ics يحمل تنبيهات قبل 3 أيام وقبل يوم، لكنه لا يتحدث. أما الاشتراك فيتحدث، لكن رزنامة Google وOutlook لا تعرضان تنبيهاته: فعّل إشعارات رزنامة تنبيه إن وفّرتها إعداداتها، أو أضف المواعيد المهمة واحداً واحداً من التطبيق. على الآيفون: الإعدادات › التقويم › الحسابات › التقويمات المشترك بها › تنبيه، وأوقف «إزالة التنبيهات».', full: 'افتح التطبيق كاملاً',
    capK: 'ما يقدّمه', capH: 'مصمَّم لمواعيد التصريح والتسديد <em>كما هي فعلاً في الجزائر.</em>',
    c1h: 'رزنامتك أنت', c1p: 'اشترك مرة في رزنامة Google أو Outlook أو على الآيفون. حين تمدّد المديرية العامة للضرائب أجلاً، يتحدّث هاتفك وحده.',
    c2h: 'القانون وراء كل تاريخ', c2p: 'يعرض كل أجل مادته القانونية ومصدره الرسمي وتاريخ آخر تحقق منه. إن مرّ 30 يوماً دون تحقق، يُشار إلى ذلك.',
    c3h: 'العطل الرسمية محسوبة', c3p: 'الأجل الذي يصادف عطلة رسمية ينتقل إلى أول يوم عمل، كما ينص القانون. تواريخ العيدين تقديرية ومعلَّمة كذلك.',
    c4h: 'حاسبة الغرامات', c4p: 'اعرف كلفة تأخير G50 أو الضريبة الجزافية أو اشتراكات CNAS شهراً بشهر، وفق مواد القوانين.',
    c5h: 'مشاركة عبر واتساب', c5p: 'أرسل تذكيراً لشريكك أو محاسبك بلمسة واحدة، مع التاريخ وسنده القانوني.',
    c6h: 'المكتب المناسب', c6p: 'اختر ولايتك من بين 69 ولاية: يحدد تنبيه المصلحة التي تتولى ملفك ويفتح البحث في OpenStreetMap أو خرائط Google.',
    c7h: 'يعمل دون اتصال', c7p: 'ثبّته على هاتفك. يفتح دون اتصال، بالعربية أو الفرنسية أو الإنجليزية، فاتحاً أو داكناً.',
    c8h: 'يبقى في هاتفك', c8p: 'بلا حساب ولا تتبّع داخل التطبيق. وضعيتك وملاحظاتك لا تغادر جهازك أبداً.',
    rulesK: 'القواعد تتغير', rulesH: 'في 2026، تغيّر أجل G1 <em>مرتين.</em>', rulesP: 'ظلّت الرزنامة المطبوعة خاطئة أسابيع. يسجّل تنبيه كل بيان للمديرية العامة للضرائب، ويحفظ التاريخ، ويحدّث كل رزنامة مشترِكة.',
    tl0: 'التاريخ القانوني', tl1: 'التمديد الأول', tl2: 'التمديد الثاني، الساري',
    proK: 'تنبيه برو', ea: 'وصول مبكر · عرض المؤسسين', proH: 'للمحاسبين والوكلاء الجبائيين <em>ومراكز التوطين.</em>',
    proP: 'كل زبائنك وكل مواعيد تصريحهم وتسديدهم في جدول واحد. التذكيرات تخرج من واتسابك وبريدك أنت، بحركة واحدة.',
    p1: 'جدول الزبائن بألوان الاستعجال، مع مرشّحات وخط زمني', p2: 'تذكيرات واتساب وGmail وOutlook مكتوبة بالعربية أو الفرنسية باسم مكتبك: أنت من يضغط إرسال',
    p3: 'استيراد وتصدير Excel وCSV، وتقرير شهري لكل زبون للطباعة', p4: 'ملفات الزبائن تبقى في متصفحك، مع نسخة احتياطية مشفّرة بكلمة سر. لا شيء على خوادمنا',
    join: 'انضم إلى الوصول المبكر لبرو', demo: 'جرّب المكتب التجريبي',
    joinM: 'أرغب في الانضمام إلى الوصول المبكر لتنبيه برو لمكتبي.',
    honH: 'ليس استشارة جبائية', honP: 'يقرأ تنبيه النصوص الرسمية ويذكر مصادره، لكن القانون ووضعيتك هما الفيصل. تحقّق لدى إدارتك أو محاسبك قبل الإيداع.',
    srcH: 'المصادر الرسمية', srcP: 'آخر تحقق من القواعد: {d}. في التطبيق، يذكر كل أجل المواد التي يستند إليها.', privL: 'كيف يتعامل تنبيه مع بياناتك',
    faqH: 'أسئلة', fq1: 'هل هو مجاني؟', fa1: 'نعم. الرزنامة والتذكيرات وحاسبة الغرامات والخريطة مجانية. تنبيه برو، للمكاتب التي تتابع زبائن كثيرين، في مرحلة الوصول المبكر.',
    fq2: 'لمن هو؟', fa2: 'للمقاولين الذاتيين حاملي بطاقة الوكالة الوطنية، وللتجار والحرفيين الخاضعين للضريبة الجزافية الوحيدة، وللأشخاص الطبيعيين في النظام الحقيقي، وللمهن الحرة في النظام المبسط (G50 فصلي)، وللشركات (ش.ذ.م.م، ش.ذ.أ…)، بأجراء أو دونهم.',
    fq3: 'وإن تغيّر تاريخ؟', fa3: 'نتابع بيانات المديرية العامة للضرائب والصندوق الوطني للتأمينات الاجتماعية. حين يتغير تاريخ نحدّث القواعد، وتتلقاه الرزنامات المشترِكة في نحو يوم.',
    fq4: 'هل يودع تنبيه التصريح عني؟', fa4: 'لا. هو يذكّرك ويبيّن ما تودعه وأين. تودع كالمعتاد، عبر الإنترنت أو لدى مركز الضرائب أو وكالة CNAS أو CASNOS.',
    fq5: 'هل بياناتي في أمان؟', fa5: 'التطبيق المجاني يحفظ وضعيتك في هاتفك. وبرو يحفظ ملفات الزبائن في متصفحك، وملف النسخة الاحتياطية مشفّر بكلمة سرك. لا يصل شيء إلى خوادمنا.',
    ctaH: 'لا تفوّت أي أجل بعد اليوم.', ctaP: 'مجاني بالعربية والفرنسية والإنجليزية.',
  },
};
for (const l of ['fr', 'ar']) for (const k of Object.keys(C.en)) if (!(k in C[l])) throw new Error('tanbih page: ' + l + ' is missing ' + k);

export function buildPage({ ROOT, DIR, R, TB }) {
  const FAM = fs.readFileSync(path.join(ROOT, 'solutions/family/index.html'), 'utf8');
  const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('family page: ' + a + ' not found'); return s.slice(i, j + b.length); };
  const HEADER = cut(FAM, '<header>', '</header>'), FOOTER = cut(FAM, '<footer>', '</footer>');
  const N = JSON.parse(/const N=(\{.*?\});\n/.exec(FAM)[1]);
  const t = C.en, url = ORIGIN + BASE;
  const LOC = { en: 'en-GB', fr: 'fr-FR', ar: 'ar-DZ' };
  const dateL = (s, l) => new Date(s + 'T12:00:00Z').toLocaleDateString(LOC[l], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  // localized per-language strings that hold dates or links
  const joinHref = (l) => '/contact/?topic=project&m=' + encodeURIComponent(C[l].joinM) + (l === 'en' ? '' : '&lang=' + l);
  const D = {};
  for (const l of ['ar', 'fr']) D[l] = Object.assign({}, C[l], { srcP: C[l].srcP.replace('{d}', dateL(R.checked, l)), joinHref: joinHref(l) });
  // the G1 timeline, from the rules file (the legal date, then each recorded extension)
  const g1 = R.overrides.find((o) => o.key === 'irg_g1:2025');
  if (!g1) throw new Error('tanbih page: the irg_g1:2025 override is missing');
  const legal = TB.instances(R, { profile: 'reel', employer: 'none', from: '2026-01-01', to: '2026-12-31', today: '2026-01-01' }).find((i) => i.key === 'irg_g1:2025');
  const steps = [{ d: legal ? legal.legalDate : '2026-06-30', k: 'tl0' }, ...g1.history.map((h) => ({ d: h.date, k: 'tl1', src: h.src })), { d: g1.date, k: 'tl2', src: g1.src }];
  for (const l of ['ar', 'fr']) steps.forEach((s, i) => { D[l]['tld' + i] = dateL(s.d, l); });
  const timeline = steps.map((s, i) => `<li class="${i === steps.length - 1 ? 'now' : 'old'}"><b data-t="tld${i}">${esc(dateL(s.d, 'en'))}</b><span data-t="${s.k}">${esc(t[s.k])}</span>${s.src ? `<a href="${esc(R.sources[s.src].url)}" rel="noopener" target="_blank">${esc(R.sources[s.src].title.split(' : ')[0].split(' (')[0])}</a>` : ''}</li>`).join('');
  const srcs = Object.values(R.sources).filter((s) => !/radioalgerie|aps\.dz/.test(s.url)).map((s) => `<li><a href="${esc(s.url)}" rel="noopener" target="_blank">${esc(s.title)}</a></li>`).join('');
  const profiles = Object.keys(R.profiles);
  const PIC = { ae: 'bell', ifu: 'calc', reel: 'law', simp: 'case', societe: 'board' };
  const SHORT = { en: { ae: 'Auto-entrepreneur', ifu: 'IFU trader or craftsman', reel: 'Actual-profit regime', simp: 'Liberal profession, simplified', societe: 'Company' }, fr: { ae: 'Auto-entrepreneur', ifu: 'Commerçant ou artisan IFU', reel: 'Personne physique au réel', simp: 'Profession libérale, simplifié', societe: 'Société' }, ar: { ae: 'مقاول ذاتي', ifu: 'تاجر أو حرفي (ضريبة جزافية)', reel: 'شخص طبيعي (نظام حقيقي)', simp: 'مهنة حرة (نظام مبسط)', societe: 'شركة' } };
  for (const l of ['ar', 'fr']) for (const p of profiles) D[l]['pf_' + p] = SHORT[l][p];
  for (const l of ['ar', 'fr']) Object.assign(D[l], { a1: C[l].a1, a2: C[l].a2, a3: C[l].a3 });
  const card = (n, k) => `<div class="c"><div class="ic2" aria-hidden="true">${ic(n)}</div><h3 data-t="${k}h">${esc(t[k + 'h'])}</h3><p data-t="${k}p">${esc(t[k + 'p'])}</p></div>`;
  const jsonld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'SoftwareApplication', name: 'Tanbih', alternateName: 'تنبيه', applicationCategory: 'BusinessApplication', operatingSystem: 'Web, Android, iOS', url, inLanguage: ['fr', 'ar', 'en'], isAccessibleForFree: true, description: t.desc, publisher: { '@type': 'Organization', name: 'Auress Labs', url: ORIGIN + '/' }, areaServed: { '@type': 'Country', name: 'Algeria' } },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: ORIGIN + '/' }, { '@type': 'ListItem', position: 2, name: 'Business apps', item: ORIGIN + '/solutions/business/' }, { '@type': 'ListItem', position: 3, name: 'Tanbih', item: url }] },
  ] };
  const h = (k, tag, attrs = '') => `<${tag}${attrs ? ' ' + attrs : ''} data-t="${k}" data-h>${t[k]}</${tag}>`;
  const s = (k, tag = 'span', attrs = '') => `<${tag}${attrs ? ' ' + attrs : ''} data-t="${k}">${esc(t[k])}</${tag}>`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(t.title)}</title><meta name="description" content="${esc(t.desc)}">
<link rel="canonical" href="${url}"><link rel="alternate" hreflang="en" href="${url}"><link rel="alternate" hreflang="ar" href="${url}?lang=ar"><link rel="alternate" hreflang="fr" href="${url}?lang=fr"><link rel="alternate" hreflang="x-default" href="${url}">
<meta property="og:type" content="website"><meta property="og:url" content="${url}"><meta property="og:title" content="${esc(t.title)}"><meta property="og:description" content="${esc(t.desc)}"><meta property="og:image" content="${url}desk.webp"><meta property="og:site_name" content="Auress Labs">
<link rel="icon" href="${BASE}icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${BASE}app/icon-192.png"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&family=IBM+Plex+Sans+Arabic:wght@400;600;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="/s.css">
<style>
:root{--acc:#2B3CC4;--acc2:#E59A2C;--soft:#E9ECFF}
@media(prefers-color-scheme:dark){:root{--acc:#9EABFF;--acc2:#E59A2C;--soft:#1D2346}.bp,nav.m .mt{color:#0B1030!important}.cta{color:#0B1030}.cta .btn{background:#0B1030;color:#fff}.langs a[aria-current=true]{color:#0B1030!important}}
[hidden]{display:none!important}
[dir=rtl] body{font-family:"IBM Plex Sans Arabic",var(--f)}
[dir=rtl] .hero::before{right:auto;left:-200px}[dir=rtl] .mm{left:auto;right:0}
@media(min-width:901px){.dd .mm:not(.two){grid-template-columns:repeat(4,minmax(0,1fr));min-width:780px}}
.langs{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:18px}.langs a{min-height:48px;min-width:48px;display:inline-grid;place-items:center;padding:0 14px;border:1px solid var(--line);border-radius:999px;text-decoration:none;font-weight:700;background:var(--bg2)}.langs a[aria-current=true]{background:var(--acc);border-color:var(--acc);color:#fff}
.fg a,.crumb a,.mm a{min-height:24px}.crumb a{text-decoration:underline;text-underline-offset:3px}.fb{color:var(--ink2)!important}.fg h3{margin:0 0 12px;font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:var(--ink2)}
.skip{position:absolute;inset-inline-start:12px;top:-200px;z-index:100;display:inline-flex;align-items:center;min-height:48px;padding:0 18px;border-radius:12px;background:var(--ink);color:var(--bg);font-weight:700;text-decoration:none}.skip:focus{top:11px}#main:focus{outline:none}
:focus-visible{outline:3px solid var(--acc);outline-offset:2px}
section{padding:64px 0}.hero{padding:56px 0 40px}
h1{font-size:clamp(34px,5.2vw,60px)}h2{font-size:clamp(26px,3.4vw,38px)}h1 em,h2 em{font-style:normal;color:var(--acc)}
.btn.sec{border-color:var(--ink);color:var(--ink);background:transparent}
.ph{display:flex;gap:14px;justify-content:center}.ph img{width:min(46%,250px);height:auto;border-radius:28px;border:1px solid var(--line);box-shadow:0 30px 60px -30px rgba(10,16,60,.45)}.ph img+img{margin-top:44px}
.shot{width:100%;height:auto;border-radius:20px;border:1px solid var(--line);box-shadow:0 30px 60px -30px rgba(10,16,60,.4);display:block}
.ic2{width:48px;height:48px;border-radius:14px;background:var(--soft);color:var(--acc);display:grid;place-items:center}.i{width:24px;height:24px}
.try{background:var(--bg2);border:1px solid var(--line);border-radius:28px;padding:28px;display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);gap:32px}
.try fieldset{border:0;margin:0 0 18px;padding:0}.try legend{font-weight:800;margin-bottom:10px}
.chips{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.chips.e{grid-template-columns:repeat(3,minmax(0,1fr))}
.chips label{position:relative;display:flex;align-items:center;gap:10px;min-height:56px;padding:10px 14px;border:1.5px solid var(--line);border-radius:16px;font-weight:700;font-size:15px;line-height:1.25;cursor:pointer;background:var(--bg)}
.chips.e label{min-height:48px;justify-content:center;text-align:center;font-size:14px}
.chips input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}
.chips label:has(input:checked){border-color:var(--acc);background:var(--soft);color:var(--ink)}.chips label:has(input:focus-visible){outline:3px solid var(--acc);outline-offset:2px}
.chips .i{color:var(--acc);flex:none}
.dl{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.dl li{display:grid;grid-template-columns:58px minmax(0,1fr) auto;gap:12px;align-items:center;padding:10px 12px;border:1px solid var(--line);border-radius:16px;background:var(--bg)}
.dd2{border-radius:12px;background:var(--soft);color:var(--acc);text-align:center;padding:6px 0;line-height:1.1}.dd2 b{display:block;font-size:22px}.dd2 small{font-size:11.5px;font-weight:700;text-transform:uppercase}
.dl .tt{min-width:0}.dl .tt b{display:block;font-size:15px}.dl .tt span{display:block;font-size:13px;color:var(--ink2)}.dl .tt em{font-style:normal;display:inline-block;margin-top:3px;font-size:12px;font-weight:700;color:var(--ink2);border:1px solid var(--line);border-radius:999px;padding:1px 8px}
.dl .tt .form{display:inline-block;font-size:12px;font-weight:800;letter-spacing:.02em;background:var(--ink);color:var(--bg);border-radius:6px;padding:1px 6px;margin-inline-end:6px}
.days{font-size:13px;font-weight:700;white-space:nowrap}.days.u{color:#B3261E}@media(prefers-color-scheme:dark){.days.u{color:#FF8A80}}
.subs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px}.subs a{min-height:48px;justify-content:flex-start;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);padding:10px 14px;font-size:14.5px}
.lg{display:inline-grid;place-items:center;min-width:26px;height:26px;border-radius:7px;color:#fff;font-size:11px;font-weight:800;padding:0 4px}
.how{margin-top:12px;border-top:1px solid var(--line)}.how summary{min-height:48px;display:flex;align-items:center;gap:8px;font-weight:700;cursor:pointer}.how summary .i{color:var(--acc)}.how p{margin:0 0 10px;font-size:14px;color:var(--ink2)}
.note{font-size:13.5px;color:var(--ink2);margin:12px 0 0}
.tl{list-style:none;margin:20px 0 0;padding:0;display:grid;gap:0;max-width:640px}.tl li{position:relative;padding:0 0 20px;padding-inline-start:30px;display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline}
.tl li::before{content:"";position:absolute;inset-inline-start:0;top:4px;width:14px;height:14px;border-radius:50%;border:3px solid var(--acc2);background:var(--bg2)}.tl li.now::before{background:var(--acc2)}
.tl li::after{content:"";position:absolute;inset-inline-start:7px;top:22px;bottom:2px;width:2px;background:var(--line)}.tl li:last-child::after{display:none}
.tl li.old b{text-decoration:line-through;text-decoration-thickness:2px;color:var(--ink2)}.tl b{font-size:19px}.tl span{color:var(--ink2);font-size:14px}.tl a{flex-basis:100%;font-size:14px;color:var(--ink2);min-height:24px}
.pro{background:linear-gradient(135deg,#1B2585,#2B3CC4);color:#fff;border-radius:32px;padding:44px;display:grid;grid-template-columns:minmax(0,6fr) minmax(0,5fr);gap:36px;align-items:center}
.pro h2,.pro h2 em{color:#fff}.pro p{color:#DDE2FF}.pro ul{list-style:none;padding:0;margin:18px 0 22px;display:grid;gap:10px}.pro li{display:flex;gap:10px;align-items:flex-start;color:#fff}.pro li .i{flex:none;color:#FFC163;margin-top:1px}
.pill{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:800;border:1.5px solid #FFC163;color:#FFE2B0;border-radius:999px;padding:4px 12px;margin-bottom:14px}
.pro .btn.w1{background:#fff;color:#1B2585}.pro .btn.w2{border-color:#fff;color:#fff}.pro :focus-visible{outline-color:#FFC163}
.board{background:#fff;border-radius:20px;padding:16px;display:grid;gap:8px;box-shadow:0 30px 60px -30px rgba(0,0,0,.5)}.board div{display:grid;grid-template-columns:5fr repeat(6,1fr);gap:6px;align-items:center}.board i{display:block;height:20px;border-radius:6px}.board s{display:block;height:10px;border-radius:5px;background:#D9DCEB;text-decoration:none}
.honest{border-inline-start:4px solid var(--acc);background:var(--bg2);border-radius:16px;padding:22px 24px}.honest p{margin:8px 0 0;color:var(--ink2)}
.src{margin:10px 0 0;padding-inline-start:20px;color:var(--ink2);line-height:1.7;font-size:15px}.src a{min-height:24px}
.faq{max-width:820px}.faq details{border-bottom:1px solid var(--line)}.faq summary{min-height:56px;display:flex;align-items:center;font-weight:700;cursor:pointer}.faq p{margin:0 0 18px;color:var(--ink2)}
.flip{width:20px;height:20px}[dir=rtl] .flip{transform:scaleX(-1)}
.more{display:inline-flex;align-items:center;min-height:48px;font-weight:700}
.cta{margin-top:8px}.cta h2{color:inherit}
@media(max-width:900px){.try,.pro{grid-template-columns:1fr}.pro{padding:28px 22px}}
@media(max-width:620px){section{padding:44px 0}.hero{padding:32px 0 20px}.try{padding:18px 14px;border-radius:22px}.subs{grid-template-columns:1fr}.cta{padding:36px 24px;border-radius:24px}.c{padding:20px}.dl li{grid-template-columns:52px minmax(0,1fr)}.dl .days{grid-column:2}}
@media(prefers-reduced-motion:reduce){*{transition:none!important;scroll-behavior:auto!important;animation:none!important}}
</style>
<script type="application/ld+json">${js(jsonld)}</script>
<script src="${BASE}engine.js?v=2" defer></script><script src="${BASE}app/rules.js?v=2" defer></script>
</head><body><a class="skip" href="#main" data-t="skip">Skip to content</a>
${HEADER}<main id="main" tabindex="-1">
<section class="hero"><div class="w"><div class="crumb"><a href="/" data-t="xHome">Home</a> / <a href="/solutions/business/" data-t="xBiz">Business</a> / ${s('crumbT')}</div>
<div class="g2" style="align-items:center;gap:40px"><div>
<div class="langs" role="group" aria-label="Language · اللغة · Langue"><a href="?lang=ar" data-l="ar" lang="ar" hreflang="ar">العربية</a><a href="?lang=en" data-l="en" lang="en" hreflang="en" aria-current="true">English</a><a href="?lang=fr" data-l="fr" lang="fr" hreflang="fr">Français</a></div>
${s('kick', 'span', 'class="k"')}${h('h1', 'h1')}${s('l1', 'p', 'class="l1"')}
<div class="cr"><a class="btn bp" href="${BASE}app/" data-t="open" data-app>${esc(t.open)}</a><a class="btn sec" href="#try" data-t="tryB">${esc(t.tryB)}</a></div>
${s('free', 'p', 'style="margin-top:14px;font-size:14px;color:var(--ink2)"')}</div>
<div class="ph"><img src="${BASE}shot1.webp" alt="${esc(t.a1)}" width="390" height="844" data-ta="alt:a1" data-sa="${BASE}shot1-ar.webp"><img src="${BASE}shot2.webp" alt="${esc(t.a2)}" width="390" height="844" loading="lazy" data-ta="alt:a2"></div></div></div></section>

<section id="try" style="padding-top:12px" aria-labelledby="try-h"><div class="w"><div class="sh">${s('tryK', 'span', 'class="k"')}${h('tryH', 'h2', 'id="try-h"')}${s('tryP', 'p')}</div>
<div class="try"><form id="tf" onsubmit="return false">
<fieldset><legend data-t="q1">${esc(t.q1)}</legend><div class="chips">${profiles.map((p) => `<label>${ic(PIC[p])}<input type="radio" name="p" value="${p}"${p === 'societe' ? ' checked' : ''}><span data-t="pf_${p}">${esc(SHORT.en[p])}</span></label>`).join('')}</div></fieldset>
<fieldset id="fe"><legend data-t="q2">${esc(t.q2)}</legend><div class="chips e">${['none', 'small', 'large'].map((e) => `<label><input type="radio" name="e" value="${e}"${e === 'none' ? ' checked' : ''}><span data-t="e_${e}">${esc(t['e_' + e])}</span></label>`).join('')}</div></fieldset>
${s('tryNote', 'p', 'class="note"')}<p><a class="more" href="${BASE}app/" data-app id="full"><span data-t="full">${esc(t.full)}</span>&nbsp;${ic('arrow', 'i flip')}</a></p>
</form><div aria-live="polite"><h3 data-t="next" style="margin:0 0 12px">${esc(t.next)}</h3><ol class="dl" id="dl"><li><span class="tt"><b>…</b></span></li></ol>
<h3 data-t="subH" style="margin:22px 0 4px">${esc(t.subH)}</h3>${s('subP', 'p', 'class="note" style="margin:0"')}
<div class="subs"><a class="btn" id="sg" href="#" target="_blank" rel="noopener"><span class="lg" style="background:#1a73e8">G</span><span data-t="g">${esc(t.g)}</span></a><a class="btn" id="so" href="#" target="_blank" rel="noopener"><span class="lg" style="background:#0a64ad">O</span><span data-t="o">${esc(t.o)}</span></a><a class="btn" id="s3" href="#" target="_blank" rel="noopener"><span class="lg" style="background:#123b6d">365</span><span data-t="o365">${esc(t.o365)}</span></a><a class="btn" id="sa" href="#"><span class="lg" style="background:#3a3a3c">${ic('sync', 'i')}</span><span data-t="ap">${esc(t.ap)}</span></a><a class="btn" id="sd" href="#" download>${ic('down')}<span data-t="dl">${esc(t.dl)}</span></a></div><details class="how"><summary>${ic('bell')}<span data-t="how_t">${esc(t.how_t)}</span></summary><p data-t="how_d">${esc(t.how_d)}</p></details></div></div></div></section>

<section style="padding-top:0"><div class="w"><div class="sh">${s('capK', 'span', 'class="k"')}${h('capH', 'h2')}</div><div class="g4">
${card('sync', 'c1')}${card('law', 'c2')}${card('holiday', 'c3')}${card('calc', 'c4')}${card('chat', 'c5')}${card('pin', 'c6')}${card('offline', 'c7')}${card('lock', 'c8')}
</div></div></section>

<section style="padding-top:0"><div class="w"><div class="g2" style="gap:40px;align-items:start"><div>${s('rulesK', 'span', 'class="k"')}${h('rulesH', 'h2')}${s('rulesP', 'p', 'style="color:var(--ink2)"')}<ol class="tl">${timeline}</ol></div>
<div class="honest">${s('honH', 'h3', 'style="margin:0"')}${s('honP', 'p')}${s('srcH', 'h3', 'style="margin:18px 0 0;font-size:16px"')}<p data-t="srcP">${esc(t.srcP.replace('{d}', dateL(R.checked, 'en')))}</p><ul class="src">${srcs}</ul><p style="margin:12px 0 0"><a class="more" href="/privacy/tanbih/" data-t="privL">${esc(t.privL)}</a></p></div></div></div></section>

<section style="padding-top:0" aria-labelledby="pro-h"><div class="w"><div class="pro"><div><span class="pill">${ic('bell', 'i')}<span data-t="ea">${esc(t.ea)}</span></span>${s('proK', 'span', 'class="k" style="color:#FFC163;display:block"')}${h('proH', 'h2', 'id="pro-h"')}${s('proP', 'p')}
<ul>${['board', 'chat', 'sheet', 'shield'].map((n, i) => `<li>${ic(n)}<span data-t="p${i + 1}">${esc(t['p' + (i + 1)])}</span></li>`).join('')}</ul>
<div class="cr"><a class="btn w1" href="${esc(joinHref('en'))}" data-t="join" data-ta="href:joinHref">${esc(t.join)}</a><a class="btn w2" href="${BASE}app/#/pro" data-t="demo" data-app>${esc(t.demo)}</a></div></div>
<div class="board" aria-hidden="true">${[['#0aac23', '#dc3c3d', '#fbb315', '#D9DCEB', '#f18a59', '#0aac23'], ['#dc3c3d', '#0aac23', '#0aac23', '#fbb315', '#D9DCEB', '#f18a59'], ['#0aac23', '#f18a59', '#D9DCEB', '#0aac23', '#fbb315', '#0aac23'], ['#fbb315', '#0aac23', '#dc3c3d', '#0aac23', '#0aac23', '#D9DCEB'], ['#0aac23', '#0aac23', '#f18a59', '#D9DCEB', '#0aac23', '#fbb315']].map((r) => `<div><s></s>${r.map((c) => `<i style="background:${c}"></i>`).join('')}</div>`).join('')}</div></div></div></section>

<section style="padding-top:0"><div class="w"><img class="shot" src="${BASE}desk.webp" alt="${esc(t.a3)}" width="1440" height="900" loading="lazy" data-ta="alt:a3" data-sa="${BASE}desk-ar.webp"></div></section>

<section style="padding-top:0" class="faq-s"><div class="w faq">${s('faqH', 'h2')}
${[1, 2, 3, 4, 5].map((i) => `<details><summary data-t="fq${i}">${esc(t['fq' + i])}</summary><p data-t="fa${i}">${esc(t['fa' + i])}</p></details>`).join('\n')}</div></section>

<section style="padding-top:0"><div class="w"><div class="cta"><div>${s('ctaH', 'h2', 'style="margin:0"')}${s('ctaP', 'p', 'style="margin:8px 0 0"')}</div><a class="btn" href="${BASE}app/" data-t="open" data-app>${esc(t.open)}</a></div></div></section>
</main>${FOOTER}
<script>
document.querySelectorAll('.dd>button').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();const d=b.parentElement,o=!d.classList.contains('o');document.querySelectorAll('.dd').forEach(x=>{x.classList.remove('o');x.firstElementChild.setAttribute('aria-expanded','false')});if(o){d.classList.add('o');b.setAttribute('aria-expanded','true')}}));
const ddClose=()=>document.querySelectorAll('.dd').forEach(x=>{x.classList.remove('o');x.firstElementChild.setAttribute('aria-expanded','false')});
document.addEventListener('click',ddClose);
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const o=document.querySelector('.dd.o');if(o){ddClose();o.firstElementChild.focus();return}if(nv.classList.contains('o')){setM(false);bg.focus()}});
const ML={o:'Open menu',c:'Close menu'};const bg=document.getElementById('bg'),nv=document.getElementById('nav');const setM=o=>{nv.classList.toggle('o',o);bg.setAttribute('aria-expanded',o);bg.textContent=o?'✕':'☰';bg.setAttribute('aria-label',o?ML.c:ML.o);document.body.style.overflow=o?'hidden':''};bg.onclick=e=>{e.stopPropagation();setM(!nv.classList.contains('o'))};nv.addEventListener('click',e=>{e.stopPropagation();if(e.target.closest('a'))setM(false)});document.addEventListener('click',()=>setM(false));
const D=${js(D)};
const N=${js(N)};
const EN=${js(Object.assign({}, t, { joinHref: joinHref('en') }))};
const hasL=k=>Object.prototype.hasOwnProperty.call(D,k);let l=new URLSearchParams(location.search).get('lang');if(!hasL(l)&&l!=='en'){l=(navigator.language||'').slice(0,2);if(!hasL(l))l='en'}
const LANG=l,TX=Object.assign({},EN,hasL(l)?Object.assign({},N[l],D[l]):{});
document.querySelectorAll('.langs a').forEach(a=>a.setAttribute('aria-current',a.dataset.l===l?'true':'false'));
document.querySelectorAll('a[data-app],a[href^="/privacy/"],a[href^="/solutions/business/"],a[href^="/contact/"]').forEach(a=>{if(a.closest('.langs')||l==='en')return;const u=new URL(a.href,location.href);if(!u.searchParams.has('lang'))u.searchParams.set('lang',l);a.href=u.pathname+u.search+u.hash});
if(hasL(l)){const d=TX;ML.o=d.xOpen;ML.c=d.xClose;bg.setAttribute('aria-label',d.xOpen);
document.querySelectorAll('[data-ta]').forEach(e=>{const p=e.dataset.ta.split(':'),v=d[p[1]];if(v==null)return;if(p[0]==='href'){const u=new URL(v,location.href);u.searchParams.set('lang',l);e.setAttribute('href',u.pathname+u.search)}else e.setAttribute(p[0],v)});document.querySelectorAll('[data-sa]').forEach(e=>{if(!e.dataset.s0)e.dataset.s0=e.getAttribute('src');const v=l==='ar'?e.dataset.sa:e.dataset.s0;if(e.getAttribute('src')!==v)e.setAttribute('src',v)});document.documentElement.lang=l;if(l==='ar')document.documentElement.dir='rtl';document.title=d.title;
const md=document.querySelector('meta[name=description]');if(md)md.setAttribute('content',d.desc);const cn=document.querySelector('link[rel=canonical]');if(cn)cn.href=cn.href.split('?')[0]+'?lang='+l;
document.querySelectorAll('[data-t]').forEach(e=>{const v=d[e.dataset.t];if(v==null)return;if(e.hasAttribute('data-h'))e.innerHTML=v;else e.textContent=v})}
// ---- the free calendar, worked out here with the app's engine and rules (nothing leaves the page)
window.addEventListener('DOMContentLoaded',function(){
  const R=self.TANBIH_RULES,TB=self.TB;if(!R||!TB)return;
  const LG=(l==='ar'||l==='fr')?l:'en',FL=LG,f=document.getElementById('tf'),fe=document.getElementById('fe'),ul=document.getElementById('dl');
  const ORIGIN='${ORIGIN}',BASE='${BASE}';
  const x=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const LOC={fr:'fr-DZ',ar:'ar-DZ',en:'en-GB'};
  function draw(){
    const p=f.p.value,e=p==='ae'?'none':f.e.value;fe.hidden=p==='ae';
    const today=TB.todayISO(),list=TB.instances(R,{profile:p,employer:e,from:today,to:TB.addDays(today,400),today}).filter(i=>i.date>=today).slice(0,5);
    ul.innerHTML=list.map(i=>{const d=new Date(i.date+'T12:00:00Z'),n=TB.diffDays(today,i.date);
      const w=n===0?TX.in0:n===1?TX.in1:TX.inN.replace('{n}',n);
      const flag=i.override?TX.moved:i.weekend?TX.we:'';
      return '<li><span class="dd2"><b>'+d.toLocaleDateString(LOC[LG],{day:'numeric',timeZone:'UTC'})+'</b><small>'+x(d.toLocaleDateString(LOC[LG],{month:'short',timeZone:'UTC'}))+'</small></span><span class="tt"><b><span class="form">'+x(i.ob.form)+'</span>'+x(TB.title(i,LG))+'</b><span>'+x(TB.periodText(i,LG))+'</span>'+(flag?'<em>'+x(flag)+'</em>':'')+'</span><span class="days'+(n<=10?' u':'')+'">'+x(w)+'</span></li>'}).join('');
    const file=p+(p==='ae'?'':e==='small'?'-e1':e==='large'?'-e10':'')+'-'+FL+'.ics',u=ORIGIN+BASE+'cal/'+file;
    document.getElementById('sg').href=TB.links.googleSub(u);document.getElementById('so').href=TB.links.outlookSub(u,'Tanbih');document.getElementById('s3').href=TB.links.outlookSub(u,'Tanbih',true);
    document.getElementById('sa').href=TB.links.webcal(u);const sd=document.getElementById('sd');sd.href=BASE+'cal/'+file;sd.setAttribute('download','tanbih-'+file);
  }
  f.addEventListener('change',draw);draw();
});
</script></body></html>
`;
  fs.writeFileSync(path.join(DIR, 'index.html'), html);
}
