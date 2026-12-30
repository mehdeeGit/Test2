// Builds the public Education page /solutions/education/ (EN, AR, FR): what Himma (همّة) is, and the way in.
// The app itself is the himma Worker (mehdeeGit/auress-apps, himma/) on /solutions/education/himma/; nothing of it is here.
// Rules for this page: no exam content (G1: links and descriptions only), the Arabic name is always «همّة» (never «الهمّة»),
// and every claim matches the app (free, sign-in needed, Algeria now, Morocco and Tunisia later, link-only papers).
// The header menu, its translations (N) and the footer come from solutions/family/index.html, like the other pages.
// Usage: node _education/build.mjs, then node _studio/search-build.mjs --site <auress-apps>/site (adds the search to the page).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ORIGIN = 'https://auresslabs.com', BASE = '/solutions/education/', APP = BASE + 'himma/';
// The Android app (a Trusted Web Activity, mehdeeGit/auress-apps android/himma/): the APK is served by the site Worker at
// /assets/Himma-<version>.apk, with its SHA-256 pinned in tools/site-deploy.sh. Update these three with every new APK.
const APK = { version: '1.0.0', bytes: 540723, sha256: '0c00cb9b5a77121a1b507b24a8a21bd4abd8fd81d0fd35bcb42fa2396b3c3b3e' };
const APK_URL = '/assets/Himma-' + APK.version + '.apk', KB = Math.round(APK.bytes / 1024);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const js = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

const C = {
  en: {
    title: 'Himma: free exam revision for students in Algeria | Auress Labs',
    desc: 'Himma (همّة) helps students in Algeria revise for the BEM and the Bac: find past papers on their official sources, plan your revision, get reminders and join your teacher\'s class. Free, with a free AuressLabs account.',
    skip: 'Skip to content', xEdu: 'Education', crumbT: 'Himma',
    kick: 'Education · Algeria', h1: 'Revise with <em>Himma</em>', l1: 'Find past BEM and Bac papers in seconds, plan your revision day by day, and work with your teacher\'s class. In Arabic, French and English.',
    open: 'Open Himma', browse: 'Browse papers without an account', cal9: 'School holidays 2026-2027', ex9: 'Exam calendar 2027', free: 'Free. Sign in with your free AuressLabs account to start.',
    whatH: 'What Himma does',
    c1h: 'Find past papers fast', c1p: 'Search by subject, topic or year, in Arabic, French, English or Darija. Each paper opens on its official source.',
    c2h: 'A plan for your exam date', c2p: 'Pick your exam and the days you can study. Himma suggests a pace and you can add it to your calendar.',
    c3h: 'Reminders, when you want them', c3p: 'Choose your study times and quiet hours. Phone notifications are off until you turn them on.',
    c4h: 'Your teacher\'s class', c4p: 'Join with a class code. Teachers share papers and see how the class is doing, without seeing anything private.',
    honH: 'Official papers, linked, not copied', honP: 'Himma does not host exam papers. It links to each paper where its publisher put it, and shows which source it came from. If a link stops working, tell us and we fix it.',
    whereH: 'Where Himma works', whereP: 'Algeria now: every wilaya, the BEM and the Bac with its streams. Morocco and Tunisia are next.',
    faqH: 'Questions',
    fq1: 'Is Himma free?', fa1: 'Yes. Himma is free, with no adverts. You need a free AuressLabs account to use it.',
    fq2: 'Why do I need to sign in?', fa2: 'Your plan, your progress and your class are kept on your account, so you can switch phones without losing them. Himma keeps only what it needs: see the privacy notice.',
    fq3: 'Is there an age limit?', fa3: 'No. Himma asks no age. Every student gets the same protective settings: a nickname only, rankings off unless you turn them on, no private messages, a filter, and report and block.',
    fq4: 'Where do the papers come from?', fa4: 'From their official publishers. Himma links to them and never changes them.',
    privL: 'Himma privacy notice',
    ctaH: 'Your exam, one day at a time', ctaP: 'Free. Algeria now, Morocco and Tunisia next.',
    andJump: 'Get the Android app',
    andH: 'Get the Android app', andP: 'Himma on your home screen: it opens full screen, and your reminders arrive as phone notifications. Same account, same plan and same class as on the web.',
    andBtn: 'Download for Android', andMeta: `APK · version ${APK.version} · ${KB} KB · Android 7.0 or newer`,
    andHowH: 'How to install',
    andS1: 'Tap Download for Android. If your browser warns you about this type of file, choose Download anyway.',
    andS2: 'Open the downloaded file. If Android asks, turn on “Allow from this source” for your browser, then go back. On Android 7, turn on Settings\u00a0> Security\u00a0> Unknown sources instead.',
    andS3: 'Tap Install, then Open, and sign in with your AuressLabs account.',
    andS4: 'Optional check: the file’s SHA-256 must be exactly this.', andCopy: 'Copy', andCopied: 'Copied',
    andNote: 'Google Play: coming later. On iPhone or a computer, use Himma on the web.',
  },
  ar: {
    title: 'همّة: مراجعة مجانية للامتحانات لتلاميذ الجزائر | Auress Labs',
    desc: 'همّة يساعد التلاميذ في الجزائر على التحضير لشهادة التعليم المتوسط والبكالوريا: ابحث عن مواضيع السنوات الماضية في مصادرها الرسمية، ونظّم مراجعتك، واحصل على تذكيرات، وانضم إلى قسم أستاذك. مجاني، بحساب AuressLabs مجاني.',
    skip: 'انتقل إلى المحتوى', xEdu: 'التعليم', crumbT: 'همّة',
    kick: 'التعليم · الجزائر', h1: 'راجع مع <em>همّة</em>', l1: 'اعثر على مواضيع شهادة التعليم المتوسط والبكالوريا في ثوانٍ، ونظّم مراجعتك يومًا بيوم، واعمل مع قسم أستاذك. بالعربية والفرنسية والإنجليزية.',
    open: 'افتح همّة', browse: 'تصفّح المواضيع بدون حساب', cal9: 'العطل المدرسية 2026-2027', ex9: 'رزنامة الامتحانات 2027', free: 'مجاني. سجّل الدخول بحساب AuressLabs المجاني لتبدأ.',
    whatH: 'ماذا يفعل همّة',
    c1h: 'اعثر على المواضيع بسرعة', c1p: 'ابحث حسب المادة أو المحور أو السنة، بالعربية أو الفرنسية أو الإنجليزية أو الدارجة. كل موضوع يُفتح في مصدره الرسمي.',
    c2h: 'خطة حتى يوم امتحانك', c2p: 'اختر امتحانك والأيام التي تستطيع فيها المراجعة. يقترح همّة وتيرة، ويمكنك إضافتها إلى تقويمك.',
    c3h: 'تذكيرات حين تريدها', c3p: 'اختر أوقات مراجعتك وساعات الهدوء. إشعارات الهاتف متوقفة حتى تفعّلها بنفسك.',
    c4h: 'قسم أستاذك', c4p: 'انضم برمز القسم. يشارك الأساتذة المواضيع ويتابعون تقدّم القسم، دون رؤية أي شيء خاص.',
    honH: 'مواضيع رسمية، بالرابط لا بالنسخ', honP: 'همّة لا يستضيف مواضيع الامتحانات. بل يضع رابط كل موضوع حيث نشره ناشره، ويبيّن مصدره. إذا توقف رابط، أخبرنا ونصلحه.',
    whereH: 'أين يعمل همّة', whereP: 'الجزائر الآن: كل الولايات، وشهادة التعليم المتوسط، والبكالوريا بشُعبها. المغرب وتونس قريبًا.',
    faqH: 'أسئلة',
    fq1: 'هل همّة مجاني؟', fa1: 'نعم. همّة مجاني وبلا إعلانات. تحتاج إلى حساب AuressLabs مجاني لاستعماله.',
    fq2: 'لماذا يجب أن أسجّل الدخول؟', fa2: 'خطتك وتقدّمك وقسمك محفوظة في حسابك، فلا تضيع إذا غيّرت هاتفك. يحتفظ همّة فقط بما يحتاجه: راجع إشعار الخصوصية.',
    fq3: 'هل هناك حد للعمر؟', fa3: 'لا. لا يسأل همّة عن العمر. لكل تلميذ الإعدادات الحامية نفسها: اسم مستعار فقط، والترتيب مُطفأ إلا إذا شغّلته، ولا رسائل خاصة، وفلتر، وزرّا الإبلاغ والحظر.',
    fq4: 'من أين تأتي المواضيع؟', fa4: 'من ناشريها الرسميين. همّة يضع روابطها ولا يغيّرها أبدًا.',
    privL: 'إشعار الخصوصية في همّة',
    ctaH: 'امتحانك، يومًا بيوم', ctaP: 'مجاني. الجزائر الآن، والمغرب وتونس قريبًا.',
    andJump: 'حمّل تطبيق أندرويد',
    andH: 'حمّل تطبيق أندرويد', andP: 'همّة على شاشتك الرئيسية: يُفتح بملء الشاشة، وتصلك التذكيرات إشعاراتٍ على الهاتف. الحساب نفسه والخطة نفسها والقسم نفسه كما على الويب.',
    andBtn: 'تحميل لأندرويد', andMeta: `ملف APK · الإصدار ${APK.version} · ${KB} كيلوبايت · أندرويد 7.0 أو أحدث`,
    andHowH: 'طريقة التثبيت',
    andS1: 'اضغط «تحميل لأندرويد». إذا نبّهك المتصفح إلى نوع الملف، فاختر «تحميل على أي حال».',
    andS2: 'افتح الملف الذي نزّلته. إذا طلب أندرويد ذلك، ففعّل «السماح من هذا المصدر» لمتصفحك، ثم ارجع. على أندرويد 7، فعّل بدلًا من ذلك: الإعدادات\u00a0← الأمان\u00a0← مصادر غير معروفة.',
    andS3: 'اضغط «تثبيت» ثم «فتح»، وسجّل الدخول بحساب AuressLabs.',
    andS4: 'للتحقق (اختياري): يجب أن تكون بصمة SHA-256 للملف هذه تمامًا.', andCopy: 'نسخ', andCopied: 'تم النسخ',
    andNote: 'متجر Google Play لاحقًا. على آيفون أو الحاسوب، استعمل همّة على الويب.',
  },
  fr: {
    title: 'Himma : réviser ses examens gratuitement en Algérie | Auress Labs',
    desc: 'Himma (همّة) aide les élèves en Algérie à réviser le BEM et le Bac : trouvez les sujets des années passées sur leurs sources officielles, planifiez vos révisions, recevez des rappels et rejoignez la classe de votre professeur. Gratuit, avec un compte AuressLabs gratuit.',
    skip: 'Aller au contenu', xEdu: 'Éducation', crumbT: 'Himma',
    kick: 'Éducation · Algérie', h1: 'Révisez avec <em>Himma</em>', l1: 'Trouvez les sujets du BEM et du Bac en quelques secondes, planifiez vos révisions jour après jour et travaillez avec la classe de votre professeur. En arabe, en français et en anglais.',
    open: 'Ouvrir Himma', browse: 'Voir les sujets sans compte', cal9: 'Vacances scolaires 2026-2027', ex9: 'Calendrier des examens 2027', free: 'Gratuit. Connectez-vous avec votre compte AuressLabs gratuit pour commencer.',
    whatH: 'Ce que fait Himma',
    c1h: 'Trouver les sujets vite', c1p: 'Cherchez par matière, chapitre ou année, en arabe, en français, en anglais ou en darija. Chaque sujet s’ouvre sur sa source officielle.',
    c2h: 'Un plan jusqu’à l’examen', c2p: 'Choisissez votre examen et vos jours de révision. Himma propose un rythme, que vous pouvez ajouter à votre agenda.',
    c3h: 'Des rappels, quand vous voulez', c3p: 'Choisissez vos heures de révision et vos heures calmes. Les notifications restent coupées tant que vous ne les activez pas.',
    c4h: 'La classe de votre professeur', c4p: 'Rejoignez-la avec un code. Le professeur partage des sujets et suit la classe, sans rien voir de privé.',
    honH: 'Des sujets officiels, en lien, jamais copiés', honP: 'Himma n’héberge aucun sujet d’examen. Il renvoie à chaque sujet là où son éditeur l’a publié et indique sa source. Si un lien ne marche plus, dites-le-nous et nous le corrigeons.',
    whereH: 'Où Himma fonctionne', whereP: 'En Algérie aujourd’hui : toutes les wilayas, le BEM et le Bac avec ses filières. Le Maroc et la Tunisie suivront.',
    faqH: 'Questions',
    fq1: 'Himma est-il gratuit ?', fa1: 'Oui. Himma est gratuit et sans publicité. Il faut un compte AuressLabs gratuit pour l’utiliser.',
    fq2: 'Pourquoi faut-il se connecter ?', fa2: 'Votre plan, vos progrès et votre classe sont liés à votre compte : vous les retrouvez si vous changez de téléphone. Himma ne garde que le nécessaire : voir la politique de confidentialité.',
    fq3: 'Y a-t-il une limite d’âge ?', fa3: 'Non. Himma ne demande pas l’âge. Chaque élève a les mêmes réglages protecteurs : un pseudo seulement, le classement éteint sauf si vous l’activez, pas de messages privés, un filtre, et signaler et bloquer.',
    fq4: 'D’où viennent les sujets ?', fa4: 'De leurs éditeurs officiels. Himma renvoie vers eux et ne les modifie jamais.',
    privL: 'Politique de confidentialité de Himma',
    ctaH: 'Votre examen, un jour à la fois', ctaP: 'Gratuit. L’Algérie aujourd’hui, le Maroc et la Tunisie ensuite.',
    andJump: 'L’application Android',
    andH: 'L’application Android', andP: 'Himma sur votre écran d’accueil : elle s’ouvre en plein écran et vos rappels arrivent en notifications. Même compte, même plan et même classe que sur le web.',
    andBtn: 'Télécharger pour Android', andMeta: `APK · version ${APK.version} · ${KB} Ko · Android 7.0 ou plus récent`,
    andHowH: 'Comment l’installer',
    andS1: 'Touchez «\u00a0Télécharger pour Android\u00a0». Si le navigateur vous avertit sur ce type de fichier, choisissez «\u00a0Télécharger quand même\u00a0».',
    andS2: 'Ouvrez le fichier téléchargé. Si Android le demande, activez «\u00a0Autoriser cette source\u00a0» pour votre navigateur, puis revenez. Sur Android 7, activez plutôt Paramètres\u00a0> Sécurité\u00a0> Sources inconnues.',
    andS3: 'Touchez «\u00a0Installer\u00a0», puis «\u00a0Ouvrir\u00a0», et connectez-vous avec votre compte AuressLabs.',
    andS4: 'Vérification (facultative) : l’empreinte SHA-256 du fichier doit être exactement celle-ci.', andCopy: 'Copier', andCopied: 'Copié',
    andNote: 'Google Play : plus tard. Sur iPhone ou sur ordinateur, utilisez Himma sur le web.',
  },
};
// guards: the same keys in every language, the Arabic name always «همّة», never «الهمّة»
for (const l of ['ar', 'fr']) for (const k of Object.keys(C.en)) if (!C[l][k]) throw new Error('education page: ' + l + '.' + k + ' is missing');
for (const v of Object.values(C.ar)) if (/الهم[ّ]?ة/.test(v)) throw new Error('education page: the Arabic name is «همّة», never «الهمّة»: ' + v);
for (const l of ['en', 'fr']) for (const v of Object.values(C[l])) if (/\bAl[- ]?Himma\b/i.test(v)) throw new Error('education page: the name is Himma, not Al Himma');

const FAM = fs.readFileSync(path.join(ROOT, 'solutions/family/index.html'), 'utf8');
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('family page: ' + a + ' not found'); return s.slice(i, j + b.length); };
const HEADER = cut(FAM, '<header>', '</header>'), FOOTER = cut(FAM, '<footer>', '</footer>');
const N = JSON.parse(/const N=(\{.*?\});\n/.exec(FAM)[1]);
const t = C.en, url = ORIGIN + BASE, D = { ar: C.ar, fr: C.fr };

const P = { // 24px line icons, drawn for this page
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  plan: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4M8 14h3M8 17h6"/>',
  bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  class: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0M14.5 19a4 4 0 0 1 6.5-3"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  phone: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
  down: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
};
const ic = (n, c = 'i') => `<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${P[n]}</svg>`;
const s = (k, tag = 'span', attrs = '') => `<${tag}${attrs ? ' ' + attrs : ''} data-t="${k}">${esc(t[k])}</${tag}>`;
// the Sources and disclaimer page in the app, linked under the privacy notice (each language opens its own page)
const SRC = { en: ['?lang=en', 'Where Himma’s papers come from: sources and disclaimer'], ar: ['', 'من أين تأتي مواضيع همّة: المصادر وإخلاء المسؤولية'], fr: ['?lang=fr', 'D’où viennent les sujets de Himma : sources et avertissement'] };
for (const L of ['en', 'ar', 'fr']) C[L].srcL = `<a class="more" href="/solutions/education/himma/sources/${SRC[L][0]}">${esc(SRC[L][1])}${ic('arrow', 'flip')}</a>`;
const h = (k, tag, attrs = '') => `<${tag}${attrs ? ' ' + attrs : ''} data-t="${k}" data-h>${t[k]}</${tag}>`;
const card = (n, k) => `<div class="c"><div class="ic2" aria-hidden="true">${ic(n)}</div><h3 data-t="${k}h">${esc(t[k + 'h'])}</h3><p data-t="${k}p">${esc(t[k + 'p'])}</p></div>`;
const jsonld = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'SoftwareApplication', name: 'Himma', alternateName: 'همّة', applicationCategory: 'EducationalApplication', operatingSystem: 'Web, Android 7.0+', downloadUrl: ORIGIN + APK_URL, url, inLanguage: ['ar', 'fr', 'en'], isAccessibleForFree: true, description: t.desc, publisher: { '@type': 'Organization', name: 'Auress Labs', url: ORIGIN + '/' }, areaServed: { '@type': 'Country', name: 'Algeria' } },
  { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: ORIGIN + '/' }, { '@type': 'ListItem', position: 2, name: 'Education', item: url }] },
] };

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(t.title)}</title><meta name="description" content="${esc(t.desc)}">
<link rel="canonical" href="${url}"><link rel="alternate" hreflang="en" href="${url}"><link rel="alternate" hreflang="ar" href="${url}?lang=ar"><link rel="alternate" hreflang="fr" href="${url}?lang=fr"><link rel="alternate" hreflang="x-default" href="${url}">
<meta property="og:type" content="website"><meta property="og:url" content="${url}"><meta property="og:title" content="${esc(t.title)}"><meta property="og:description" content="${esc(t.desc)}"><meta property="og:site_name" content="Auress Labs">
<link rel="icon" href="${BASE}icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/s.css">
<style>
:root{--acc:#0F766E;--acc2:#C2410C;--soft:#E3F4F1}
@media(prefers-color-scheme:dark){:root{--acc:#5EEAD4;--acc2:#FDBA74;--soft:#0F2E2A}.bp,nav.m .mt{color:#062A26!important}.cta{color:#062A26}.cta .btn{background:#062A26;color:#fff}.langs a[aria-current=true]{color:#062A26!important}}
[hidden]{display:none!important}
[dir=rtl] body{font-family:"Readex Pro",var(--f)}
[dir=rtl] .hero::before{right:auto;left:-200px}[dir=rtl] .mm{left:auto;right:0}
@media(min-width:901px){.dd .mm:not(.two){grid-template-columns:repeat(4,minmax(0,1fr));min-width:780px}}
.langs{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:18px}.langs a{min-height:48px;min-width:48px;display:inline-grid;place-items:center;padding:0 14px;border:1px solid var(--line);border-radius:999px;text-decoration:none;font-weight:600;color:var(--ink)}.langs a[aria-current=true]{background:var(--acc);border-color:var(--acc);color:#fff}
.fg a,.crumb a,.mm a{min-height:24px}.crumb a{text-decoration:underline;text-underline-offset:3px}.fb{color:var(--ink2)!important}.fg h3{margin:0 0 12px;font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:var(--ink2)}
.skip{position:absolute;inset-inline-start:12px;top:-200px;z-index:100;display:inline-flex;align-items:center;min-height:48px;padding:0 18px;border-radius:12px;background:var(--ink);color:var(--bg);font-weight:600;text-decoration:none}.skip:focus{top:12px}
:focus-visible{outline:3px solid var(--acc);outline-offset:2px}
section{padding:64px 0}.hero{padding:56px 0 40px}
h1{font-size:clamp(34px,5.2vw,60px)}h2{font-size:clamp(26px,3.4vw,38px)}h1 em,h2 em{font-style:normal;color:var(--acc)}
.l1{max-width:640px}
.ic2{width:48px;height:48px;border-radius:14px;background:var(--soft);color:var(--acc);display:grid;place-items:center}.i{width:24px;height:24px}
.cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.honest{border-inline-start:4px solid var(--acc);background:var(--bg2);border-radius:16px;padding:22px 24px;display:grid;grid-template-columns:auto minmax(0,1fr);gap:16px;align-items:start}.honest p{margin:8px 0 0;color:var(--ink2)}
.pair{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px}
.faq{max-width:820px}.faq details{border-bottom:1px solid var(--line)}.faq summary{min-height:56px;display:flex;align-items:center;font-weight:600;cursor:pointer}.faq p{margin:0 0 18px;color:var(--ink2)}
.more{display:inline-flex;align-items:center;gap:6px;min-height:48px;font-weight:600}.flip{width:20px;height:20px}[dir=rtl] .flip{transform:scaleX(-1)}
.cta{margin-top:8px}.cta h2{color:inherit}
.andr{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;align-items:start}.andr>div{background:var(--bg2);border-radius:20px;padding:28px}
.andr h2{margin:16px 0 8px}.andr p{color:var(--ink2)}.andr .btn{margin-top:8px;gap:10px}.andr .btn .i{width:22px;height:22px}.andr .meta{font-size:14px;margin:12px 0 0}
.steps{margin:12px 0 0;padding:0;list-style:none;counter-reset:st}.steps li{counter-increment:st;display:grid;grid-template-columns:36px minmax(0,1fr);gap:12px;align-items:start;padding:10px 0;border-bottom:1px solid var(--line)}
.steps li::before{content:counter(st);width:36px;height:36px;border-radius:50%;background:var(--acc);color:#fff;display:grid;place-items:center;font-weight:600}
.sha{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:10px}.sha code{flex:1 1 260px;min-width:0;direction:ltr;text-align:left;font:13px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;overflow-wrap:anywhere;word-break:break-all;background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:10px 12px;color:var(--ink)}
.sha .btn{margin:0;min-height:48px;min-width:96px;font:inherit;font-weight:600;background:var(--bg);color:var(--ink);border:1px solid var(--line);cursor:pointer}
.jump{display:inline-flex;align-items:center;gap:8px;min-height:48px;font-weight:600;margin-top:4px}.jump .i{width:20px;height:20px}
.vh{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@media(prefers-color-scheme:dark){.steps li::before{color:#062A26}}
@media(max-width:900px){.cards{grid-template-columns:repeat(2,minmax(0,1fr))}.pair,.andr{grid-template-columns:1fr}}
@media(max-width:620px){.andr>div{padding:22px}section{padding:44px 0}.hero{padding:32px 0 20px}.cards{grid-template-columns:1fr}.cta{padding:36px 24px;border-radius:24px}.c{padding:20px}.honest{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){*{transition:none!important;scroll-behavior:auto!important;animation:none!important}}
.cal9l{margin:12px 0 0;display:flex;flex-wrap:wrap;align-items:center;gap:0 6px}.cal9l a{display:inline-flex;align-items:center;min-height:48px}
</style>
<script type="application/ld+json">${js(jsonld)}</script>
</head><body><a class="skip" href="#main" data-t="skip">Skip to content</a>
${HEADER}<main id="main" tabindex="-1">
<section class="hero"><div class="w"><div class="crumb"><a href="/" data-t="xHome">Home</a> / <a href="/solutions/" data-t="xSol">Solutions</a> / ${s('xEdu')}</div>
<div class="langs" role="group" aria-label="Language · اللغة · Langue"><a href="?lang=ar" data-l="ar" lang="ar" hreflang="ar">العربية</a><a href="?lang=en" data-l="en" lang="en" hreflang="en" aria-current="true">English</a><a href="?lang=fr" data-l="fr" lang="fr" hreflang="fr">Français</a></div>
${s('kick', 'span', 'class="k"')}${h('h1', 'h1')}${s('l1', 'p', 'class="l1"')}
<div class="cr"><a class="btn bp" href="${APP}" data-t="open" data-app>${esc(t.open)}</a><a class="btn" href="${APP}dz/" data-t="browse">${esc(t.browse)}</a></div>
<p class="cal9l"><a href="${APP}dz/calendar/" data-t="cal9">${esc(t.cal9)}</a> · <a href="${APP}dz/exams/" data-t="ex9">${esc(t.ex9)}</a></p>
${s('free', 'p', 'style="margin-top:14px;font-size:14px;color:var(--ink2)"')}
<a class="jump" href="#android">${ic('phone')}${s('andJump')}</a></div></section>

<section style="padding-top:12px" aria-labelledby="what-h"><div class="w">${s('whatH', 'h2', 'id="what-h" style="margin:0 0 20px"')}
<div class="cards">${card('search', 'c1')}${card('plan', 'c2')}${card('bell', 'c3')}${card('class', 'c4')}</div></div></section>

<section style="padding-top:0"><div class="w pair">
<div class="honest"><div class="ic2" aria-hidden="true">${ic('link')}</div><div>${s('honH', 'h3', 'style="margin:0"')}${s('honP', 'p')}</div></div>
<div class="honest"><div class="ic2" aria-hidden="true">${ic('plan')}</div><div>${s('whereH', 'h3', 'style="margin:0"')}${s('whereP', 'p')}</div></div>
</div></section>

<section style="padding-top:0" id="android" aria-labelledby="and-h"><div class="w andr">
<div><div class="ic2" aria-hidden="true">${ic('phone')}</div>${s('andH', 'h2', 'id="and-h"')}${s('andP', 'p')}
<a class="btn bp" href="${APK_URL}" type="application/vnd.android.package-archive" download>${ic('down')}${s('andBtn')}</a>
${s('andMeta', 'p', 'class="meta"')}${s('andNote', 'p', 'class="meta"')}</div>
<div>${s('andHowH', 'h3', 'style="margin:0"')}
<ol class="steps">${[1, 2, 3].map((i) => `<li data-t="andS${i}">${esc(t['andS' + i])}</li>`).join('')}</ol>
${s('andS4', 'p', 'style="margin:16px 0 0"')}
<div class="sha"><code id="apk-sha" translate="no">${APK.sha256}</code><button class="btn" type="button" id="apk-copy" data-t="andCopy">${esc(t.andCopy)}</button><span class="vh" role="status" aria-live="polite" id="apk-copied"></span></div></div>
</div></section>

<section style="padding-top:0"><div class="w faq">${s('faqH', 'h2')}
${[1, 2, 3, 4].map((i) => `<details><summary data-t="fq${i}">${esc(t['fq' + i])}</summary><p data-t="fa${i}">${esc(t['fa' + i])}</p></details>`).join('\n')}
<p><a class="more" href="/privacy/himma/"><span data-t="privL">${esc(t.privL)}</span>${ic('arrow', 'flip')}</a></p>${h('srcL', 'p')}</div></section>

<section style="padding-top:0"><div class="w"><div class="cta"><div>${s('ctaH', 'h2', 'style="margin:0"')}${s('ctaP', 'p', 'style="margin:8px 0 0"')}</div><a class="btn" href="${APP}" data-t="open" data-app>${esc(t.open)}</a></div></div></section>
</main>${FOOTER}
<script>
document.querySelectorAll('.dd>button').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();const d=b.parentElement,o=!d.classList.contains('o');document.querySelectorAll('.dd').forEach(x=>{x.classList.remove('o');x.firstElementChild.setAttribute('aria-expanded','false')});if(o){d.classList.add('o');b.setAttribute('aria-expanded','true')}}));
const ddClose=()=>document.querySelectorAll('.dd').forEach(x=>{x.classList.remove('o');x.firstElementChild.setAttribute('aria-expanded','false')});
document.addEventListener('click',ddClose);
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const o=document.querySelector('.dd.o');if(o){ddClose();o.firstElementChild.focus();return}if(nv.classList.contains('o')){setM(false);bg.focus()}});
const ML={o:'Open menu',c:'Close menu'};const bg=document.getElementById('bg'),nv=document.getElementById('nav');const setM=o=>{nv.classList.toggle('o',o);bg.setAttribute('aria-expanded',o);bg.textContent=o?'✕':'☰';bg.setAttribute('aria-label',o?ML.c:ML.o);document.body.style.overflow=o?'hidden':''};bg.onclick=e=>{e.stopPropagation();setM(!nv.classList.contains('o'))};nv.addEventListener('click',e=>{e.stopPropagation();if(e.target.closest('a'))setM(false)});document.addEventListener('click',()=>setM(false));
const D=${js(D)};
const N=${js(N)};
const hasL=k=>Object.prototype.hasOwnProperty.call(D,k);let l=new URLSearchParams(location.search).get('lang');if(!hasL(l)&&l!=='en'){l=(navigator.language||'').slice(0,2);if(!hasL(l))l='en'}
document.querySelectorAll('.langs a').forEach(a=>a.setAttribute('aria-current',a.dataset.l===l?'true':'false'));
document.querySelectorAll('a[data-app],a[href^="/privacy/"],a[href^="/solutions/"],a[href^="/contact/"]').forEach(a=>{if(a.closest('.langs')||l==='en')return;const u=new URL(a.href,location.href);if(!u.searchParams.has('lang'))u.searchParams.set('lang',l);a.href=u.pathname+u.search+u.hash});
if(hasL(l)){const d=Object.assign({},N[l],D[l]);ML.o=d.xOpen;ML.c=d.xClose;bg.setAttribute('aria-label',d.xOpen);document.documentElement.lang=l;if(l==='ar')document.documentElement.dir='rtl';document.title=d.title;
const md=document.querySelector('meta[name=description]');if(md)md.setAttribute('content',d.desc);const cn=document.querySelector('link[rel=canonical]');if(cn)cn.href=cn.href.split('?')[0]+'?lang='+l;
document.querySelectorAll('[data-t]').forEach(e=>{const v=d[e.dataset.t];if(v==null)return;if(e.hasAttribute('data-h'))e.innerHTML=v;else e.textContent=v})}
const cp=document.getElementById('apk-copy');if(cp)cp.addEventListener('click',()=>{const d=hasL(l)?D[l]:${js({ andCopy: C.en.andCopy, andCopied: C.en.andCopied })},el=document.getElementById('apk-sha'),st=document.getElementById('apk-copied');const sel=()=>{const r=document.createRange();r.selectNodeContents(el);const x=getSelection();x.removeAllRanges();x.addRange(r)};const done=()=>{cp.textContent=d.andCopied;st.textContent=d.andCopied;setTimeout(()=>{cp.textContent=d.andCopy;st.textContent=''},2000)};if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(el.textContent).then(done,sel);else sel()});
</script></body></html>
`;
const ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#0F766E"/><path d="M18 44V20m28 24V20M18 32h28" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="46" cy="14" r="4" fill="#FDBA74"/></svg>\n';
if (!/^[0-9a-f]{64}$/.test(APK.sha256) || !APK.bytes) throw new Error('education page: set APK.bytes and APK.sha256 (the signed Himma APK)');
const DIR = path.join(ROOT, 'solutions/education');
fs.mkdirSync(DIR, { recursive: true });
fs.writeFileSync(path.join(DIR, 'index.html'), html);
fs.writeFileSync(path.join(DIR, 'icon.svg'), ICON);
console.log('education page: solutions/education/index.html and icon.svg written (now run _studio/search-build.mjs --site ...)');
