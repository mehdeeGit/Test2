// Site-wide search and "Your dock": builds search-index.json from the real pages and adds the search button, stylesheet
// and script to every page that carries the site header, here (Test2) and in auress-apps site/.
// Idempotent: run it as often as you like; a page that already has the current version is left alone.
//   node _studio/search-build.mjs --site ../auress-apps/site        (Test2 and the site/ pages)
//   node _studio/search-build.mjs                                    (Test2 pages only: keeps the committed search-index.json,
//                                                                     which only a --site run rebuilds, since the tags and some
//                                                                     pages live in site/)
//   node _studio/search-build.mjs --check [--site ...]               (changes nothing; exits 1 if anything is out of date)
// Run it last, after menu-add.mjs, family-menu-add.mjs, _studio/build.mjs and _privacy/build.mjs (they rewrite headers).
// What it reads from each page: that the page exists, its icon (<link rel="icon">), whether it has the EN/AR/FR switch,
// and the menu's one-line description in three languages (from solutions/family/index.html, the menu every page shares).
// Tags come from the pages too: "New" and "Early access" from the "New this month" strip on the home page.
// The task words people type (keywords, in EN|AR|FR) are written here, in APPS. A new product page with no entry fails the run.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2), CHECK = argv.includes('--check');
const SITE = argv.includes('--site') ? path.resolve(argv[argv.indexOf('--site') + 1]) : null;
if (SITE && !fs.existsSync(path.join(SITE, '_worker.js'))) throw new Error('--site must be the auress-apps site/ folder');

const CATS = {
  sports: { en: 'Sports', ar: 'الرياضة', fr: 'Sport', c: '#7DD3FC' },
  business: { en: 'Business', ar: 'الأعمال', fr: 'Commerce', c: '#A5B4FC' },
  family: { en: 'Family and home', ar: 'العائلة والبيت', fr: 'Famille et maison', c: '#FDBA74' },
  faith: { en: 'Faith and culture', ar: 'الإيمان والثقافة', fr: 'Foi et culture', c: '#F2C14E' },
  access: { en: 'Accessibility', ar: 'إمكانية الوصول', fr: 'Accessibilité', c: '#86EFAC' },
  community: { en: 'Communities', ar: 'المجتمعات', fr: 'Communautés', c: '#F9A8D4' },
  productivity: { en: 'Productivity', ar: 'الإنتاجية', fr: 'Productivité', c: '#C4B5FD' },
  education: { en: 'Education', ar: 'التعليم', fr: 'Éducation', c: '#5EEAD4' },
  page: { en: 'Auress Labs', ar: 'Auress Labs', fr: 'Auress Labs', c: '#CBD5E1' },
};
// id, url, category, Arabic and French names (used when the menu has none), the app's own address (for "Continue where you
// left off"), and keywords: each "en|ar|fr" group is one idea in three languages, so a word in one finds the other two.
const APPS = [
  { id: 'beenatna', u: '/solutions/sports/beenatna/', c: 'sports', ar: 'بيناتنا', i: '/img/beenatna-96.webp', a: 'https://beenatna.pplx.app/app/', free: 1,
    k: ['football|كرة القدم|football', 'soccer|كرة قدم|foot', 'match|مباراة|match', 'team|فريق|équipe', 'sports group|مجموعة رياضية|groupe sportif', 'line-up|تشكيلة|composition', 'waiting list|قائمة انتظار|liste d’attente', 'cost split|تقسيم التكاليف|partage des frais', 'who paid|من دفع|qui a payé', 'volleyball|كرة الطائرة|volley', 'basketball|كرة السلة|basket', 'padel|بادل|padel', 'man of the match|رجل المباراة|homme du match', 'tournament|بطولة|tournoi', 'points|نقاط|points', 'chat|دردشة|discussion', 'strava|سترافا|strava', 'health connect|هيلث كونكت|health connect', 'whatsapp group|قروب واتساب|groupe whatsapp', 'play|العب|jouer', 'plan a match|نظم مباراة|organiser un match', 'para sports|رياضات ذوي الإعاقة|handisport'] },
  { id: 'clubs', u: '/solutions/sports/clubs/', c: 'sports', i: '/img/beenatna-96.webp', free: 1,
    k: ['club|نادي|club', 'academy|أكاديمية|académie', 'league|دوري|ligue', 'tournament|بطولة|tournoi', 'live score|نتيجة مباشرة|score en direct', 'tv overlay|شاشة البث|incrustation tv', 'player stats|إحصائيات اللاعبين|statistiques joueurs', 'website widget|ودجت للموقع|widget de site', 'fixtures|جدول المباريات|calendrier des matchs', 'demo|عرض تجريبي|démo'] },
  { id: 'digisports', u: '/solutions/sports/digisports/', c: 'sports', ar: 'ديجي سبورتس', i: '', a: '/digisports/', free: 1,
    k: ['scoreboard|لوحة النتائج|tableau de score', 'score|نتيجة|score', 'timer|مؤقت|minuteur', 'interval|تمارين متقطعة|fractionné', 'training log|سجل التدريب|carnet d’entraînement', 'workout|تمرين|séance', 'stopwatch|ساعة إيقاف|chronomètre', 'hiit|هيت|hiit', 'offline|بدون إنترنت|hors ligne'] },
  { id: 'omnisports', u: '/solutions/sports/omnisports/', c: 'sports', ar: 'أومني سبورتس', a: '/solutions/sports/omnisports/app/', free: 1,
    k: ['every sport|كل الرياضات|tous les sports', 'match|مباراة|match', 'event|فعالية|événement', 'waiting list|قائمة انتظار|liste d’attente', 'cost split|تقسيم التكاليف|partage des frais', 'balanced teams|فرق متوازنة|équipes équilibrées', 'season table|ترتيب الموسم|classement de la saison', 'league|دوري|ligue', 'adaptive sport|رياضة مهيأة|sport adapté'] },
  { id: 'cuatropadel', u: '/solutions/sports/cuatropadel/', c: 'sports', ar: 'كواترو بادل', a: '/solutions/sports/cuatropadel/app/', free: 1,
    k: ['padel|بادل|padel', 'americano|أمريكانو|americano', 'mexicano|مكسيكانو|mexicano', 'court|ملعب|terrain', 'leaderboard|ترتيب|classement', 'racket|مضرب|raquette', 'social night|أمسية|soirée', 'rounds|جولات|tours'] },
  { id: 'kickabout', u: '/solutions/sports/kickabout/', c: 'sports', ar: 'كيك أباوت', a: '/solutions/sports/kickabout/app/', free: 1,
    k: ['football|كرة القدم|football', 'five a side|خماسي|foot à 5', 'seven a side|سباعي|foot à 7', 'goalkeeper|حارس مرمى|gardien', 'golden boot|الحذاء الذهبي|soulier d’or', 'pitch|ملعب|terrain', 'winner stays on|الفائز يبقى|le gagnant reste', 'match timer|مؤقت المباراة|chrono du match', 'scorers|الهدافون|buteurs'] },
  { id: 'over-by-over', u: '/solutions/sports/over-by-over/', c: 'sports', ar: 'أوفر باي أوفر', a: '/solutions/sports/over-by-over/app/', free: 1,
    k: ['cricket|كريكيت|cricket', 'scorecard|بطاقة النتائج|feuille de match', 'run rate|معدل الركض|taux de points', 'overs|أوفرات|overs', 'wicket|ويكيت|guichet', 'league table|جدول الدوري|classement', 'ball by ball|كرة بكرة|balle par balle'] },
  { id: 'tools', u: '/tools/', c: 'sports', i: '', free: 1,
    k: ['team generator|مولد الفرق|générateur d’équipes', 'random teams|فرق عشوائية|équipes au hasard', 'pick teams|اختيار الفرق|faire les équipes', 'americano|أمريكانو|americano', 'widget|ودجت|widget', 'free tools|أدوات مجانية|outils gratuits'] },
  { id: 'mawid', u: '/solutions/business/mawid/', c: 'business', ar: 'موعد', fr: 'Mawid', a: '/solutions/business/mawid/app/',
    k: ['booking|حجز|réservation', 'reservation|حجز موعد|résa', 'rdv|موعد|rdv', 'appointment|موعد|rendez-vous', 'take bookings|استقبال الحجوزات|prendre des réservations', 'salon|صالون|salon', 'clinic|عيادة|clinique', 'barber|حلاق|coiffeur', 'beauty|تجميل|beauté', 'coach|مدرب|coach', 'calendar|تقويم|agenda', 'whatsapp|واتساب|whatsapp', 'therapy centre|مركز علاج|centre de thérapie', 'reminder|تذكير|rappel'] },
  { id: 'souq-link', u: '/solutions/business/souq-link/', c: 'business', ar: 'سوق لينك', fr: 'Souq Link', a: '/solutions/business/souq-link/app/',
    k: ['shop|متجر|boutique', 'online store|متجر إلكتروني|boutique en ligne', 'menu|قائمة الطعام|menu', 'order|طلب|commande', 'take orders|استقبال الطلبات|prendre des commandes', 'restaurant|مطعم|restaurant', 'cafe|مقهى|café', 'sell|بيع|vendre', 'catalogue|كتالوج|catalogue', 'delivery|توصيل|livraison', 'whatsapp|واتساب|whatsapp'] },
  { id: 'fatoora', u: '/solutions/business/fatoora/', c: 'business', ar: 'فاتورة لايت', fr: 'Fatoora Lite', a: '/solutions/business/fatoora/app/',
    k: ['invoice|فاتورة|facture', 'quote|عرض سعر|devis', 'bill|فاتورة|note', 'receipt|إيصال|reçu', 'payment|دفع|paiement', 'vat|ضريبة القيمة المضافة|tva', 'freelancer|مستقل|indépendant', 'pdf|pdf|pdf'] },
  { id: 'sandouq', u: '/solutions/business/sandouq/', c: 'business', ar: 'صندوق', fr: 'Sandouq', a: '/solutions/business/sandouq/app/',
    k: ['cash book|دفتر الصندوق|livre de caisse', 'cash|نقد|espèces', 'daily sales|المبيعات اليومية|ventes du jour', 'restaurant|مطعم|restaurant', 'expenses|مصاريف|dépenses', 'till|درج النقود|tiroir-caisse', 'closing|إقفال الصندوق|clôture de caisse', 'cashier|كاشير|caissier'] },
  { id: 'tanbih', u: '/solutions/business/tanbih/', c: 'business', ar: 'تنبيه', fr: 'Tanbih', a: '/solutions/business/tanbih/app/',
    k: ['tax|ضريبة|impôt', 'taxes|ضرائب|impôts', 'deadline|آجال|échéance', 'tax deadline|آجال الضرائب|échéance fiscale', 'tax payment|تسديد الضرائب|paiement des impôts', 'due dates|مواعيد التسديد|dates limites', 'filing and payment dates|مواعيد التصريح والتسديد|dates de déclaration et de paiement', 'tax due|تسديد|paiement fiscal', 'tax payments|تسديدات|paiements fiscaux', 'algeria|الجزائر|algérie', 'cnas|cnas|cnas', 'casnos|casnos|casnos', 'g50|g50|g50', 'dgi|dgi|dgi', 'declaration|تصريح|déclaration', 'social security|الضمان الاجتماعي|sécurité sociale', 'tax calendar|رزنامة جبائية|calendrier fiscal', 'accountant|محاسب|comptable', 'ifu|ifu|ifu', 'company|شركة|entreprise', 'reminder|تذكير|rappel'] },
  { id: 'jadwali', u: '/solutions/accessibility/jadwali/', c: 'access', a: '/solutions/accessibility/jadwali/app/', free: 1,
    k: ['visual schedule|جدول مصور|planning visuel', 'schedule|جدول|planning', 'pictures|صور|images', 'autism|توحد|autisme', 'routine|روتين|routine', 'child|طفل|enfant', 'school|مدرسة|école', 'first then|أولا ثم|d’abord puis'] },
  { id: 'sawti', u: '/solutions/accessibility/sawti/', c: 'access', a: '/solutions/accessibility/sawti/app/', free: 1,
    k: ['speak|كلام|parler', 'talk|تكلم|parler', 'help someone speak|ساعد شخصا على الكلام|aider quelqu’un à parler', 'speech|نطق|parole', 'aac|تواصل بديل|caa', 'autism|توحد|autisme', 'communication board|لوحة تواصل|tableau de communication', 'nonverbal|غير ناطق|non verbal', 'gulf arabic|اللهجة الخليجية|arabe du golfe', 'voice|صوت|voix'] },
  { id: 'qissati', u: '/solutions/accessibility/qissati/', c: 'access', a: '/solutions/accessibility/qissati/app/', free: 1,
    k: ['social story|قصة اجتماعية|scénario social', 'story|قصة|histoire', 'pictures|صور|images', 'child|طفل|enfant', 'autism|توحد|autisme', 'new situation|موقف جديد|situation nouvelle', 'gulf arabic|اللهجة الخليجية|arabe du golfe'] },
  { id: 'jawazi', u: '/solutions/accessibility/jawazi/', c: 'access', a: '/solutions/accessibility/jawazi/app/', free: 1,
    k: ['about me|عني|à propos de moi', 'communication passport|جواز تواصل|passeport de communication', 'emergency card|بطاقة طوارئ|carte d’urgence', 'qr code|رمز qr|code qr', 'medical|طبي|médical', 'needs|احتياجات|besoins', 'carer|مرافق|aidant'] },
  { id: 'waqti', u: '/solutions/accessibility/waqti/', c: 'access', a: '/solutions/accessibility/waqti/app/', free: 1,
    k: ['clock|ساعة|horloge', 'day clock|ساعة اليوم|horloge du jour', 'dementia|خرف|démence', 'alzheimer|الزهايمر|alzheimer', 'memory loss|فقدان الذاكرة|perte de mémoire', 'prayer times|أوقات الصلاة|heures de prière', 'elderly parent|والد مسن|parent âgé', 'grandmother|جدة|grand-mère', 'calm|هادئ|calme'] },
  { id: 'counter-talk', u: '/solutions/accessibility/counter-talk/', c: 'access', a: '/solutions/accessibility/counter-talk/app/', free: 1,
    k: ['deaf|أصم|sourd', 'hard of hearing|ضعيف السمع|malentendant', 'type to talk|اكتب لتتحدث|écrire pour parler', 'counter|كاونتر|comptoir', 'reception|استقبال|accueil', 'pharmacy|صيدلية|pharmacie', 'conversation|محادثة|conversation'] },
  { id: 'waslah', u: '/solutions/accessibility/waslah/', c: 'access', a: '/solutions/accessibility/waslah/app/', free: 1,
    k: ['accessibility check|فحص إمكانية الوصول|vérifier l’accessibilité', 'website|موقع|site web', 'wcag|wcag|wcag', 'audit|تدقيق|audit', 'contrast|تباين|contraste', 'screen reader|قارئ الشاشة|lecteur d’écran'] },
  { id: 'daftar-bayti', u: '/solutions/family/daftar-bayti/', c: 'family', a: '/solutions/family/daftar-bayti/app/', free: 1,
    k: ['renewal|تجديد|renouvellement', 'istimara|استمارة|istimara', 'qid|البطاقة الشخصية|qid', 'fahes|فحص|fahes', 'car|سيارة|voiture', 'home|بيت|maison', 'reminder|تذكير|rappel', 'passport|جواز|passeport', 'ac service|صيانة المكيف|entretien clim', 'water tank|خزان الماء|réservoir d’eau', 'expiry|انتهاء|expiration', 'family|عائلة|famille'] },
  { id: 'awraqi', u: '/solutions/family/awraqi/', c: 'family', a: '/solutions/family/awraqi/app/', free: 1,
    k: ['passport|جواز|passeport', 'renew a passport|تجديد جواز السفر|renouveler un passeport', 'id card|بطاقة التعريف|carte d’identité', 'cnibe|cnibe|cnibe', 'consulate|قنصلية|consulat', 'apostille|تصديق|apostille', 'power of attorney|وكالة|procuration', 'birth certificate|شهادة الميلاد|acte de naissance', 'algeria|الجزائر|algérie', 'papers|أوراق|papiers', 'documents|وثائق|documents', 'abroad|في الخارج|à l’étranger', 'expiry reminder|تذكير بالانتهاء|rappel d’expiration'] },
  { id: 'lammah', u: '/solutions/communities/lammah/', c: 'community', a: '/solutions/communities/lammah/app/', free: 1,
    k: ['gathering|تجمع|réunion', 'invitation|دعوة|invitation', 'invite|ادعو|inviter', 'party|حفلة|fête', 'eid|عيد|aïd', 'rsvp|تأكيد الحضور|réponse', 'headcount|عدد الحضور|nombre d’invités', 'who brings what|من يجلب ماذا|qui apporte quoi', 'family|عائلة|famille', 'wedding|عرس|mariage', 'share costs|تقسيم المصاريف|partager les frais'] },
  { id: 'nawbah', u: '/solutions/productivity/nawbah/', c: 'productivity', a: '/solutions/productivity/nawbah/app/', free: 1,
    k: ['rota|جدول المناوبات|planning', 'shift|نوبة|service', 'staff|موظفين|personnel', 'schedule|جدول|horaire', 'team|فريق|équipe', 'roster|قائمة المناوبات|tableau de service', 'swap shifts|تبديل النوبات|échanger des services'] },
  { id: 'wirdna', u: '/solutions/faith/wirdna/', c: 'faith', a: '/solutions/faith/wirdna/app/', free: 1, forever: 1,
    k: ['quran|القرآن|coran', 'khatma|ختمة|khatma', 'juz|جزء|juz', 'hizb|حزب|hizb', 'read together|نقرأ معا|lire ensemble', 'family|عائلة|famille', 'ramadan|رمضان|ramadan', 'wird|ورد|wird', 'group reading|قراءة جماعية|lecture en groupe'] },
  { id: 'zakati', u: '/solutions/faith/zakati/', c: 'faith', en: 'Zakati', ar: 'زكاتي', fr: 'Zakati', a: '/solutions/faith/zakati/app/', free: 1, forever: 1,
    k: ['zakat|زكاة|zakat', 'pay my zakat|إخراج الزكاة|payer ma zakat', 'nisab|نصاب|nisab', 'gold|ذهب|or', 'silver|فضة|argent', 'cash|نقود|liquidités', 'savings|مدخرات|épargne', 'shares|أسهم|actions', 'livestock|أنعام|bétail', 'harvest|زروع|récolte', 'charity|صدقة|aumône', 'hawl|حول|hawl', 'calculator|حاسبة|calculatrice', 'zakat al fitr|زكاة الفطر|zakat al-fitr'] },
  // Himma: the page is /solutions/education/ (Test2), the app the himma Worker. The Arabic name is always «همّة».
  { id: 'himma', u: '/solutions/education/', c: 'education', ar: 'همّة', fr: 'Himma', en: 'Himma', i: '/solutions/education/icon.svg', a: '/solutions/education/himma/', free: 1,
    l: { en: 'Exam revision for students in Algeria', ar: 'مراجعة الامتحانات لتلاميذ الجزائر', fr: 'Réviser ses examens en Algérie' },
    k: ['bac|بكالوريا|bac', 'baccalaureate|البكالوريا|baccalauréat', 'bem|شهادة التعليم المتوسط|bem', 'exam|امتحان|examen', 'past papers|مواضيع السنوات الماضية|annales', 'revision|مراجعة|révision', 'revise|راجع|réviser', 'study plan|خطة مراجعة|plan de révision', 'student|تلميذ|élève', 'teacher|أستاذ|professeur', 'class|قسم|classe', 'school|مدرسة|école', 'education|تعليم|éducation', 'maths|رياضيات|maths', 'algeria|الجزائر|algérie', 'himma|همة|himma', 'past papers with solutions|مواضيع مع الحل|sujets corrigés', 'tests and exams|فروض واختبارات|devoirs et compositions', 'chapter summary|ملخص الدرس|résumé de cours'] },
  // pages (shown after the apps, no heart)
  // Himma's public catalogue (server-rendered by the himma Worker, no file in this repo): the pages people search for
  { id: 'himma-bac', u: '/solutions/education/himma/dz/3as/', c: 'education', y: 'page', i: '/solutions/education/icon.svg', free: 1,
    n: { en: 'BAC past papers with solutions', ar: 'مواضيع البكالوريا مع الحل', fr: 'Sujets du BAC avec corrigés' }, l: { en: 'Every stream and subject, free, no account needed', ar: 'كل الشعب والمواد، مجانًا وبدون حساب', fr: 'Toutes les filières et matières, gratuit, sans compte' },
    k: ['bac 2024|بكالوريا 2024|bac 2024', 'bac papers|مواضيع بكالوريا|sujets bac', 'with solution|مع الحل|avec corrigé', 'maths|رياضيات|maths', 'experimental sciences|علوم تجريبية|sciences expérimentales', 'physics|فيزياء|physique', 'philosophy|فلسفة|philosophie', 'mock exam|امتحان تجريبي|examen blanc', 'third year secondary|السنة الثالثة ثانوي|3e année secondaire'] },
  { id: 'himma-bem', u: '/solutions/education/himma/dz/4am/', c: 'education', y: 'page', i: '/solutions/education/icon.svg', free: 1,
    n: { en: 'BEM past papers', ar: 'مواضيع شهادة التعليم المتوسط', fr: 'Sujets du BEM' }, l: { en: 'BEM papers, class tests and term exams by subject', ar: 'مواضيع الشهادة والفروض والاختبارات حسب المادة', fr: 'Sujets du BEM, devoirs et compositions par matière' },
    k: ['bem|شهادة التعليم المتوسط|bem', 'class tests|فروض|devoirs', 'term exams|اختبارات|compositions', 'tests and exams|فروض واختبارات|devoirs et compositions', 'fourth year middle|السنة الرابعة متوسط|4e année moyenne'] },
  { id: 'himma-map', u: '/solutions/education/himma/dz/map/', c: 'education', y: 'page', i: '/solutions/education/icon.svg', free: 1,
    n: { en: 'BAC and BEM results by wilaya', ar: 'نتائج البكالوريا والشهادة حسب الولاية', fr: 'Résultats BAC et BEM par wilaya' }, l: { en: 'Papers and published pass rates for every wilaya', ar: 'المواضيع ونسب النجاح المنشورة لكل ولاية', fr: 'Sujets et taux de réussite publiés par wilaya' },
    k: ['pass rate|نسبة النجاح|taux de réussite', 'wilaya|ولاية|wilaya', 'results|نتائج|résultats', 'mock exams by wilaya|امتحانات تجريبية حسب الولاية|examens blancs par wilaya'] },
  { id: 'start', u: '/start/', c: 'page', y: 'page', n: { en: 'Start a project', ar: 'ابدأ مشروعًا', fr: 'Démarrer un projet' }, l: { en: 'Ask us to build an app or a website for you', ar: 'اطلب منا بناء تطبيق أو موقع لك', fr: 'Demandez-nous de créer une app ou un site' },
    k: ['build an app|بناء تطبيق|créer une app', 'project|مشروع|projet', 'custom software|برمجيات مخصصة|logiciel sur mesure', 'website|موقع|site web', 'quote|عرض سعر|devis', 'hire|توظيف|embaucher'] },
  { id: 'services', u: '/services/', c: 'page', y: 'page', n: { en: 'Services', ar: 'الخدمات', fr: 'Services' }, l: { en: 'What we build for businesses and groups', ar: 'ما نبنيه للأعمال والمجموعات', fr: 'Ce que nous créons pour les entreprises et les groupes' },
    k: ['services|خدمات|services', 'development|تطوير|développement', 'design|تصميم|design', 'website|موقع|site web'] },
  { id: 'contact', u: '/contact/', c: 'page', y: 'page', n: { en: 'Contact us', ar: 'تواصل معنا', fr: 'Nous contacter' }, l: { en: 'Send a message or ask for help', ar: 'أرسل رسالة أو اطلب المساعدة', fr: 'Envoyez un message ou demandez de l’aide' },
    k: ['contact|تواصل|contact', 'help|مساعدة|aide', 'support|دعم|assistance', 'message|رسالة|message', 'email|بريد|e-mail', 'whatsapp|واتساب|whatsapp', 'question|سؤال|question'] },
  { id: 'guides', u: '/guides/', c: 'page', y: 'page', n: { en: 'Guides', ar: 'الأدلة', fr: 'Guides' }, l: { en: 'Step-by-step guides for groups and clubs', ar: 'أدلة خطوة بخطوة للمجموعات والأندية', fr: 'Guides pas à pas pour groupes et clubs' },
    k: ['guide|دليل|guide', 'how to|كيف|comment', 'tutorial|شرح|tutoriel', 'help|مساعدة|aide'] },
  { id: 'privacy', u: '/privacy/', c: 'page', y: 'page', n: { en: 'Privacy', ar: 'الخصوصية', fr: 'Confidentialité' }, l: { en: 'How our apps treat your data', ar: 'كيف تتعامل تطبيقاتنا مع بياناتك', fr: 'Comment nos apps traitent vos données' },
    k: ['privacy|خصوصية|confidentialité', 'data|بيانات|données', 'delete my data|حذف بياناتي|supprimer mes données', 'gdpr|حماية البيانات|rgpd'] },
];
// category hubs, as results after the apps
const HUBS = [['sports', '/solutions/sports/'], ['business', '/solutions/business/'], ['access', '/solutions/accessibility/'], ['family', '/solutions/family/'], ['community', '/solutions/communities/'], ['productivity', '/solutions/productivity/'], ['faith', '/solutions/faith/']];
const INTENTS = {
  en: [['Pay my zakat', 'zakat'], ['Renew a passport', 'passport'], ['Plan a match', 'match'], ['Take bookings', 'booking'], ['Meet my tax deadline', 'tax deadline'], ['Help someone speak', 'speak']],
  ar: [['أخرج زكاتي', 'زكاة'], ['جدّد جواز السفر', 'جواز'], ['نظّم مباراة', 'مباراة'], ['استقبل الحجوزات', 'حجز'], ['لا تفوّت مواعيد التصريح والتسديد', 'مواعيد التصريح والتسديد'], ['ساعد شخصًا على الكلام', 'كلام']],
  fr: [['Payer ma zakat', 'zakat'], ['Renouveler un passeport', 'passeport'], ['Organiser un match', 'match'], ['Prendre des réservations', 'réservation'], ['Tenir mes échéances fiscales', 'échéance fiscale'], ['Aider quelqu’un à parler', 'parler']],
};

// ---------- read the pages ----------
const rd = (f) => fs.readFileSync(f, 'utf8');
function pageFile(u) { // where a URL's HTML lives: Test2 for its own folders, site/ for the rest
  const t2 = u.replace(/^\/solutions\/sports\/(omnisports|cuatropadel|kickabout|over-by-over)\//, '/solutions/$1/');
  const a = path.join(ROOT, t2, 'index.html'); if (fs.existsSync(a)) return a;
  if (SITE) { const b = path.join(SITE, u, 'index.html'); if (fs.existsSync(b)) return b; }
  return null;
}
const FAM = rd(path.join(ROOT, 'solutions/family/index.html'));
const N = JSON.parse(/const N=(\{.*?\});\n/.exec(FAM)[1]);
const HEAD = FAM.slice(FAM.indexOf('<header'), FAM.indexOf('</header>'));
const MENU = {}; // url -> {en,ar,fr name, en,ar,fr line}
for (const m of HEAD.matchAll(/<a href="([^"]+)"[^>]*><b(?: data-t="(\w+)")?>([^<]+)<\/b><small(?: data-t="(\w+)")?>([^<]+)<\/small>/g)) {
  MENU[m[1]] = { n: { en: m[3], ar: m[2] && N.ar[m[2]], fr: m[2] && N.fr[m[2]] }, l: { en: m[5], ar: m[4] && N.ar[m[4]], fr: m[4] && N.fr[m[4]] } };
}
// "New this month" on the home page: New and Early access tags
const HOME = SITE ? rd(path.join(SITE, 'index.html')) : '';
const NEWS = {}, NA = (/<div class="na">(.*?)<\/section>/s.exec(HOME) || [])[1] || '';
for (const m of NA.matchAll(/<a href="([^"]+)"[^>]*>(.*?)<\/a>/gs)) { const k = /class="(new|soon)"/.exec(m[2]); if (k) NEWS[m[1]] = k[1] === 'new' ? 'new' : 'early'; }
if (SITE && !Object.keys(NEWS).length) throw new Error('home page: the "New this month" strip was not found');
const FALLBACK_LINES = { // only for entries the shared menu does not carry yet
  zakati: { en: 'Private zakat calculator', ar: 'حاسبة زكاة خاصة', fr: 'Calculateur de zakat privé' },
};
const fail = []; const apps = [];
for (const e of APPS) {
  const f = pageFile(e.u); if (!f && !(e.u.startsWith('/solutions/sports/') || e.u.startsWith('/solutions/education/himma/') || ['/tools/', '/contact/', '/guides/'].includes(e.u)) ) fail.push('no page for ' + e.u);
  const html = f ? rd(f) : '', menu = MENU[e.u] || {};
  // icons are absolute paths: the index is read from every depth of the site ("../favicon.svg" would break on deeper pages)
  let icon = e.i != null ? e.i : ((/<link rel=["']icon["'][^>]*href=["']([^"']+\.svg)["']/.exec(html) || [])[1] || '');
  if (icon && !/^https?:/.test(icon)) icon = new URL(icon, 'https://auresslabs.com' + e.u).pathname;
  if (icon && !/^\/(?![\/\\])/.test(icon)) fail.push('icon of ' + e.id + ' is not an absolute path: ' + icon);
  const n = e.n || { en: (menu.n && menu.n.en) || e.en, ar: (menu.n && menu.n.ar) || e.ar || (menu.n && menu.n.en), fr: (menu.n && menu.n.fr) || e.fr || (menu.n && menu.n.en) };
  const l = e.l || (menu.l && menu.l.en ? menu.l : FALLBACK_LINES[e.id]);
  if (!l || !l.en || !l.ar || !l.fr) fail.push('no one-line description in three languages for ' + e.id);
  if (!n.en) fail.push('no name for ' + e.id);
  const tags = []; if (e.free) tags.push('free'); if (e.forever) tags.push('forever'); if (NEWS[e.u]) tags.push(NEWS[e.u]);
  const o = { id: e.id, y: e.y || 'app', u: e.u, c: e.c, n, l: l && { en: l.en.replace(/ · Early access$/, ''), ar: l.ar.replace(/ · وصول مبكر$/, ''), fr: l.fr.replace(/ · Accès anticipé$/, '') } };
  if (icon) o.i = icon; if (tags.length) o.t = tags; if (e.a) o.a = e.a; if (/data-l=["']ar["']/.test(html)) o.ml = 1; o.k = e.k;
  apps.push(o);
}
for (const [c, u] of HUBS) {
  const m = MENU[u], f = pageFile(u); if (!f) fail.push('no hub page ' + u);
  const n = c === 'sports' ? { en: 'Sports', ar: 'الرياضة', fr: 'Sport' } : { en: CATS[c].en, ar: CATS[c].ar, fr: CATS[c].fr };
  const l = m ? m.l : { en: 'All ' + CATS[c].en.toLowerCase() + ' apps', ar: 'كل تطبيقات ' + CATS[c].ar, fr: 'Toutes les apps ' + CATS[c].fr.toLowerCase() };
  apps.push({ id: 'hub-' + c, y: 'hub', u, c, n, l: { en: l.en, ar: l.ar || l.en, fr: l.fr || l.en }, ...(f && /data-l=["']ar["']/.test(rd(f)) ? { ml: 1 } : {}), k: [CATS[c].en.toLowerCase() + '|' + CATS[c].ar + '|' + CATS[c].fr.toLowerCase()] });
}
// every product page must be in the index (keeps search in sync with the site)
const known = new Set(APPS.map(e => e.u.replace(/^\/solutions\/sports\/(omnisports|cuatropadel|kickabout|over-by-over)\//, '/solutions/$1/')));
for (const cat of fs.readdirSync(path.join(ROOT, 'solutions'))) {
  const d = path.join(ROOT, 'solutions', cat); if (!fs.statSync(d).isDirectory()) continue;
  if (['omnisports', 'cuatropadel', 'kickabout', 'over-by-over'].includes(cat)) continue;
  for (const p of fs.readdirSync(d)) { if (p === 'admin' || p === 'shared' || p === 'app') continue; if (fs.existsSync(path.join(d, p, 'index.html')) && !known.has('/solutions/' + cat + '/' + p + '/')) fail.push('product page /solutions/' + cat + '/' + p + '/ has no entry in APPS (_studio/search-build.mjs)'); }
}
if (SITE && fail.length) { console.error('search-build: ' + fail.join('\n  ')); process.exit(1); }

const index = { cats: CATS, intents: INTENTS, apps };
// a Test2-only run (no --site) cannot see the home page's tags or the site/ pages, so it keeps the committed index
const JSON_TXT = SITE ? JSON.stringify(index) : rd(path.join(ROOT, 'search-index.json')).trim();
for (const a of JSON.parse(JSON_TXT).apps) if (a.i && !/^\/(?![\/\\])/.test(a.i)) { console.error('search-build: relative icon in the index: ' + a.id + ' ' + a.i); process.exit(1); }
const JS = rd(path.join(ROOT, 'search/search.js')), CSS = rd(path.join(ROOT, 'search/search.css')), HEADCSS = rd(path.join(ROOT, 'search/head.css'));
const V = crypto.createHash('sha256').update(JS).update(CSS).update(HEADCSS).update(JSON_TXT).digest('hex').slice(0, 10);

// ---------- write the files and the page includes ----------
let changed = 0, out = [];
function write(f, s) { if (fs.existsSync(f) && rd(f) === s) return; changed++; out.push(path.relative(path.join(ROOT, '..'), f)); if (!CHECK) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); } }
write(path.join(ROOT, 'search-index.json'), JSON_TXT + '\n');
if (SITE) { write(path.join(SITE, 'search-index.json'), JSON_TXT + '\n'); write(path.join(SITE, 'search/search.js'), JS); write(path.join(SITE, 'search/search.css'), CSS); }

const SKIP_DIR = new Set(['node_modules', '.git', '_studio', '_privacy', '_tanbih', 'search', 'app', 'b', 's', 'c', 'e', 't', 'v', 'admin', 'business-admin', 'hq', 'family', 'digisports', 'assets', 'img', 'vendor', 'handover']);
const KEEP_FAMILY = (p) => /\/solutions\/family$/.test(p); // the Family hub folder is a real page folder (not Mawid's private family/)
function pages(root) {
  const res = [];
  (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name);
    if (e.isDirectory()) { if (SKIP_DIR.has(e.name) && !(e.name === 'family' && KEEP_FAMILY(p)) && !(e.name === 'digisports' && p.includes(path.join('solutions', 'sports')))) continue; walk(p); }
    else if (/^(index|404)\.html$/.test(e.name)) res.push(p); } })(root);
  return res;
}
const BTN = (q, l) => `<button class=${q}srch-b${q} type=${q}button${q} data-srch-open aria-label=${q}${esc(txl(l, 'open'))}${q} aria-keyshortcuts=${q}/ Control+K Meta+K${q}><svg viewBox=${q}0 0 24 24${q} width=${q}22${q} height=${q}22${q} aria-hidden=${q}true${q} focusable=${q}false${q}><path d=${q}M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM15.5 15.5 20 20${q} fill=${q}none${q} stroke=${q}currentColor${q} stroke-width=${q}2${q} stroke-linecap=${q}round${q}/></svg><span class=${q}srch-bl${q} data-srch-t=${q}search${q}>${esc(txl(l, 'search'))}</span><kbd aria-hidden=${q}true${q}>/</kbd></button>`;
// Every page: the header button's style inline (head.css, comments and line breaks dropped), then search.css. Home and
// /solutions/ (<html class="obs">) need search.css for their first screen, so it blocks there; elsewhere it is only
// preloaded and search.js adds it, so it never holds up the first paint.
const HEAD_STYLE = '<style id="srch-css0">' + HEADCSS.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n+/g, '') + '</style>';
// Fonts: Readex Pro from auresslabs.com (/s.css names the two files, Latin and Arabic). Both are font-display optional (drawn
// only if there at first paint, so nothing moves), so the page preloads what it draws: the Latin file everywhere, the Arabic
// one on <html lang="ar">. Pages that turn Arabic in the browser (?lang=ar, or a phone in Arabic) ask for it in the head's
// first script, before the body is read. English and French pages never fetch the Arabic file (head.css).
if (!SITE) throw new Error('search-build needs --site <auress-apps>/site (the fonts are named in its s.css)');
const SCSS = rd(path.join(SITE, 's.css')), FONT_URL = (k) => { const m = new RegExp(`url\\((/fonts/readex-pro-${k}-[0-9a-f]{8}\\.woff2)\\)`).exec(SCSS); if (!m) throw new Error('s.css: no Readex Pro ' + k + ' file'); return m[1]; };
const FONT_LA = FONT_URL('latin'), FONT_AR = FONT_URL('arabic');
// The type rules, checked on every page with the header (and the shared CSS), so they cannot drift back: no Google Fonts,
// none of the old families (Inter, Space Grotesk, Plus Jakarta Sans, IBM Plex Sans Arabic, Noto Kufi Arabic), and no weight
// of 700 to 900 in the pages' own CSS (headings stop at 500 and bold at 600: search/head.css). Fails the build and --check.
const TYPE_BAD = [];
function typeGuard(f, html, source) {
  const where = path.relative(path.join(ROOT, '..'), f) + (source ? ' (as committed)' : '');
  if (/fonts\.(?:googleapis|gstatic)\.com/.test(html)) TYPE_BAD.push(where + ': Google Fonts');
  const css = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).concat([...html.matchAll(/\sstyle=(["'])(.*?)\1/g)].map((m) => m[2])).join('\n');
  const fam = /Noto Kufi|Space Grotesk|Plus Jakarta|IBM Plex|(?<![\w-])Inter(?![\w-])/.exec(css); if (fam) TYPE_BAD.push(where + ': old font family ' + fam[0]);
  const w = /font-weight\s*:\s*(?:[7-9]00|bold(?!er))\b|\bfont\s*:\s*(?:[7-9]00|bold)\s/.exec(css); if (w) TYPE_BAD.push(where + ': ' + w[0].trim() + ' (at most 600)');
}
const PRE = (id, u) => `<link id="srch-${id}" rel="preload" href="${u}" as="font" type="font/woff2" crossorigin>`;
// <html class="srch-js"> before the first paint, so the hearts (hidden without JavaScript, see head.css) never blink in
// It is the first thing in <head>: a preload written there starts before the stylesheets (a script after them waits for them,
// and the Arabic file then came too late on a 4G-like link). document.write makes it part of the page as parsed. In a function
// of its own: the pages' scripts declare their own d, h, l at the top level.
const HEAD_JS = '<script id="srch-js0">(function(){var d=document,h=d.documentElement,l=new URLSearchParams(location.search).get("lang")||(navigator.language||"").slice(0,2);h.classList.add("srch-js");'
  + `if(l==="ar"&&h.lang!=="ar")d.write('<link rel="preload" href="${FONT_AR}" as="font" type="font/woff2" crossorigin>')})()</script>`;
const CSS_TAG = `<link rel="stylesheet" href="/search/search.css?v=${V}">`, CSS_PRE = `<link rel="preload" href="/search/search.css?v=${V}" as="style">`, JS_TAG = `<script src="/search/search.js?v=${V}" defer></script>`;
// ---------- the first screen of home and /solutions/, written into the HTML (no layout shift while the script loads) ----------
// Between <!--srch:NAME--> and <!--/srch-->: the intent chips, the empty dock and the first 8 app cards, in the page's
// language (<html lang>: en, ar or fr; the Arabic and French copies of home and /solutions/ are built by auress-apps
// tools/home-i18n-build.mjs), with the same markup search.js renders (it replaces them as soon as it runs, in that same
// language and with the visitor's dock, so nothing moves).
const TSRC = /\n  var T = (\{[\s\S]*?\n  \});\n/.exec(JS); if (!TSRC) throw new Error('search.js: the words (var T) were not found');
const TALL = new Function('return ' + TSRC[1])(), TE = TALL.en;
const txl = (l, k, a) => { const v = TALL[l] && TALL[l][k] != null ? TALL[l][k] : TE[k]; return typeof v === 'function' ? v(a) : v; }, tx = (k, a) => txl('en', k, a);
const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const IX = JSON.parse(JSON_TXT), SVG = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg>`;
const ICONS = Object.fromEntries([...JS.matchAll(/\b(heart|star): '([^']+)'/g)].map(m => [m[1], m[2]]));
// the same rules as search.js name(), alt(), href() and catName()
const nm = (a, l) => a.n[l] || a.n.en, cn = (c, l) => (IX.cats[c] && (IX.cats[c][l] || IX.cats[c].en)) || '';
const ssrIcon = (a, cls, l) => a.i ? `<img class="${cls}" src="${esc(a.i)}" alt="" width="48" height="48" loading="lazy" decoding="async">` : `<span class="${cls} srch-mono" style="--sc:${IX.cats[a.c] ? IX.cats[a.c].c : '#5EEAD4'}" aria-hidden="true">${esc(nm(a, l).charAt(0))}</span>`;
function ssrCard(a, l) {
  const tags = (a.t || []).filter(x => !(x === 'free' && a.t.includes('forever'))).map(x => `<span class="srch-tag srch-t-${x}">${esc(txl(l, x))}</span>`).join('');
  const o = l === 'ar' ? a.n.en : a.n.ar, al = o && o !== nm(a, l) ? `<span class="srch-alt" lang="${l === 'ar' ? 'en' : 'ar'}" dir="${l === 'ar' ? 'ltr' : 'rtl'}">${esc(o)}</span>` : '';
  const u = a.ml && l !== 'en' ? a.u + (a.u.includes('?') ? '&' : '?') + 'lang=' + l : a.u;
  return `<li class="srch-card${a.c === 'faith' ? ' srch-faith' : ''}"><a class="srch-ca" href="${esc(u)}" data-srch-go="${a.id}">${ssrIcon(a, 'srch-ic srch-ic-l', l)}<span class="srch-rt"><b>${esc(nm(a, l))}</b>${al}</span></a><p>${esc((a.l && (a.l[l] || a.l.en)) || '')}</p><span class="srch-tags"><span class="srch-tag">${esc(cn(a.c, l))}</span>${tags}</span><button type="button" class="srch-h" aria-pressed="false" aria-label="${esc(txl(l, 'add', nm(a, l)))}" data-srch-heart="${a.id}" title="${esc(txl(l, 'add', nm(a, l)))}">${SVG(ICONS.heart)}</button></li>`;
}
const GAPPS = IX.apps.filter(a => a.y === 'app');
// product pages: the heart button by the main buttons (or under the title) and, on faith apps, "Free forever" above the
// title; the faith hub: the gold band under its hero. Wrapped in <!--srch-ssr--> so the next run replaces them.
const BY_FILE = new Map(); for (const a of GAPPS) { const f = pageFile(a.u); if (f) BY_FILE.set(f, a); }
// the Arabic and French copies of a product page (the site's l10n/<lang>/<path>, from tools/home-i18n-build.mjs) get them too
if (SITE) for (const a of GAPPS) for (const l of ['ar', 'fr']) { const f = path.join(SITE, 'l10n', l, a.u, 'index.html'); if (fs.existsSync(f)) BY_FILE.set(f, a); }
const W = (h) => '<!--srch-ssr-->' + h + '<!--/srch-ssr-->';
function ssrPage(f, s, l) {
  const tx = (k, x) => txl(l || 'en', k, x); // in the page's language
  s = s.replace(/<!--srch-ssr-->[\s\S]*?<!--\/srch-ssr-->/g, '');
  const a = BY_FILE.get(f), main = s.indexOf('<main');
  if (a && main >= 0) {
    const h1 = s.indexOf('<h1', main); if (h1 < 0) return s;
    const hp = `<button type="button" class="srch-hp" aria-pressed="false" data-srch-heart="${a.id}">${SVG(ICONS.heart)}<span data-srch-t="addS">${esc(tx('addS'))}</span></button>`;
    const end = s.indexOf('</section>', h1), cr = s.indexOf('<div class="cr">', h1);
    const crEnd = cr >= 0 && cr < end ? s.indexOf('</div>', cr) : -1;
    if (crEnd > 0 && s.slice(cr + 16, crEnd).indexOf('<div') < 0) s = s.slice(0, crEnd) + W(hp) + s.slice(crEnd);
    else { const e1 = s.indexOf('</h1>', h1) + 5; s = s.slice(0, e1) + W('<div class="srch-hpw">' + hp + '</div>') + s.slice(e1); }
    if ((a.t || []).includes('forever')) s = s.slice(0, h1) + W(`<p class="srch-forever" data-srch-t="foreverL">${esc(tx('foreverL'))}</p>`) + s.slice(h1);
  }
  if (/[\/\\]solutions[\/\\]faith[\/\\]index\.html$/.test(f) && main >= 0) {
    const e = s.indexOf('</section>', main) + 10;
    s = s.slice(0, e) + W(`<section class="srch-band"><div class="w srch-bandw"><h2 data-srch-t="faithH">${esc(tx('faithH'))}</h2><p data-srch-t="foreverL">${esc(tx('foreverL'))}</p></div></section>`) + s.slice(e);
  }
  return s;
}
const SSR = (l) => ({
  intents: (IX.intents[l] || IX.intents.en || []).map(x => `<button type="button" class="srch-chip">${esc(x[0])}</button>`).join(''),
  dock: `<div class="srch-dhead"><h2 id="srch-dk-p" class="srch-dh">${esc(txl(l, 'dock'))}</h2><span class="srch-note">${SVG(ICONS.star)}${esc(txl(l, 'note'))}</span></div><div class="srch-dempty"><p>${esc(txl(l, 'empty'))}</p><button type="button" class="srch-btn">${esc(txl(l, 'find'))}</button></div>`,
  grid: `<div class="srch-ghead"><h2 id="srch-gh" class="srch-dh">${esc(txl(l, 'allApps'))}</h2><div class="srch-cats" role="group" aria-label="${esc(txl(l, 'allApps'))}">`
    + ['all'].concat(Object.keys(IX.cats).filter(c => GAPPS.some(a => a.c === c))).map(c => `<button type="button" class="srch-cat" aria-pressed="${c === 'all'}"${c === 'all' ? '' : ` style="--sc:${IX.cats[c].c}"`}>${esc(c === 'all' ? txl(l, 'all') : cn(c, l))}</button>`).join('')
    + `</div></div><ul class="srch-grid">${GAPPS.slice(0, 8).map(a => ssrCard(a, l)).join('')}</ul>` + (GAPPS.length > 8 ? `<button type="button" class="srch-btn2 srch-more">${esc(txl(l, 'showAll', GAPPS.length))}</button>` : ''),
});
const SSR_BY = {}; for (const l of Object.keys(TALL)) SSR_BY[l] = SSR(l);
let pagesDone = 0;
for (const f of pages(ROOT).concat(SITE ? pages(SITE) : [])) {
  let s = rd(f); const before = s;
  const hr = /<div class=(["'])hr\1>/.exec(s); if (!hr) continue;
  if (/<meta http-equiv=["']refresh/i.test(s)) continue;
  const q = hr[1];
  // button: first thing in the header's right-hand group (before "Talk to us" and the menu button)
  s = s.replace(/<button class=(["'])srch-b\1[^>]*>.*?<\/button>/s, '');
  const pl = ((/<html[^>]*\slang="([a-z]{2})/.exec(s) || [])[1] || 'en');
  s = s.replace(hr[0], hr[0] + BTN(q, TALL[pl] ? pl : 'en'));
  // stylesheet in the head, script at the end of the body (replacing any older version)
  s = s.replace(/<script id="srch-js0">.*?<\/script>/gs, '').replace(/<link id="srch-f[0-9]"[^>]*>/g, '').replace(/<style id="srch-css0">.*?<\/style>/gs, '').replace(/<link rel="(?:stylesheet|preload)" href="\/search\/search\.css\?v=[^"]*"(?: as="style")?>/g, '').replace(/<script src="\/search\/search\.js\?v=[^"]*" defer><\/script>/g, '');
  // in the head; pages that leave out </head> get it just before the skip link or the header, where the body starts
  // the head's first script right after <meta charset> (or <head>), the rest at the end of the head
  { const m = /<meta charset="?utf-8"?>/i.exec(s) || /<head>/i.exec(s); if (!m) throw new Error(f + ': no <head>'); s = s.slice(0, m.index + m[0].length) + HEAD_JS + s.slice(m.index + m[0].length); }
  const TAGS = PRE('f0', FONT_LA) + (/<html[^>]*\slang="ar"/.test(s) ? PRE('f1', FONT_AR) : '') + HEAD_STYLE + (/<html[^>]*class="[^"]*\bobs\b/.test(s) ? CSS_TAG : CSS_PRE);
  if (/<\/head>/i.test(s)) s = s.replace(/<\/head>/i, TAGS + '</head>');
  else { const at = [s.indexOf('<a class="skip"'), s.indexOf("<a class='skip'"), s.indexOf('<header')].filter(i => i >= 0).sort((a, b) => a - b)[0]; s = s.slice(0, at) + TAGS + s.slice(at); }
  const end = s.lastIndexOf('</body>'); s = end >= 0 ? s.slice(0, end) + JS_TAG + s.slice(end) : s + JS_TAG;
  // no Google Fonts: the pages draw Readex Pro from auresslabs.com (above); a link or preconnect left in a page is dropped
  s = s.replace(/<link\b[^>]*\bhref=(["'])https:\/\/fonts\.(?:googleapis|gstatic)\.com[^"']*\1[^>]*>\n?/g, '');
  pagesDone++;
  typeGuard(f, s); if (CHECK) typeGuard(f, before, true);
  s = ssrPage(f, s, TALL[pl] ? pl : 'en');
  const blocks = SSR_BY[pl] || SSR_BY.en;
  s = s.replace(/<!--srch:(\w+)-->[\s\S]*?<!--\/srch-->/g, (m, k) => { if (!(k in blocks)) throw new Error(f + ': unknown block srch:' + k); return '<!--srch:' + k + '-->' + blocks[k] + '<!--/srch-->'; });
  if (s !== before) write(f, s);
}
for (const [n, t] of [['search/head.css', HEADCSS], ['search/search.css', rd(path.join(ROOT, 'search', 'search.css'))], ['site/s.css', SCSS]]) typeGuard(n, '<style>' + t + '</style>');
if (TYPE_BAD.length) { console.error('search-build: the type rules (Readex Pro from auresslabs.com, nothing heavier than 600) are broken:\n  ' + TYPE_BAD.join('\n  ')); process.exit(1); }
console.log(`search-build: version ${V}, ${apps.length} entries, ${pagesDone} pages with the header, ${changed} files ${CHECK ? 'out of date' : 'written'}`);
if (CHECK && changed) { console.log('  ' + out.join('\n  ')); process.exit(1); }
