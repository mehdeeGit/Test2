// Builds the privacy pages /privacy/ and /privacy/lammah/ (EN, AR, FR).
//   _privacy/config.json  THE ONE PLACE for who runs the apps (the controller), the place and the notice date
//   this file             the notice text (from AuressCFO's PDPPL review, 1.5), with the facts checked against the code
// The header menu, its translations and the footer come from solutions/family/index.html, so the pages share one menu.
// Usage: node _privacy/build.mjs     (no dependencies; writes the two index.html files; commit them)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const C = JSON.parse(rd('_privacy/config.json'));
const LANGS = ['en', 'ar', 'fr'], ORIGIN = 'https://auresslabs.com';
if (!/^\d{4}-\d{2}-\d{2}$/.test(C.lammah_updated)) throw new Error('config.json lammah_updated must be YYYY-MM-DD');
// the repository is public: refuse anything that looks like a personal email or phone number in the controller lines
for (const l of LANGS) for (const k of ['controller', 'place']) { const v = C[k][l]; if (typeof v !== 'string' || !v) throw new Error('config.json ' + k + '.' + l + ' is missing'); if (/@|\+?\d[\d\s-]{6,}/.test(v)) throw new Error('config.json ' + k + '.' + l + ': no email or phone number here'); }

const FAM = rd('solutions/family/index.html');
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('family page: ' + a + ' not found'); return s.slice(i, j + b.length); };
const HEADER = cut(FAM, '<header>', '</header>');
let FOOTER = cut(FAM, '<footer>', '</footer>');
if (!FOOTER.includes('href="/privacy/"')) FOOTER = FOOTER.replace('<a href="/contact/" data-t="xContact">', '<a href="/privacy/" data-t="xPrivacy">Privacy</a><a href="/contact/" data-t="xContact">');
const N = JSON.parse(/const N=(\{.*?\});\n/.exec(FAM)[1]);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const js = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
const date = (l) => new Date(C.lammah_updated + 'T12:00:00Z').toLocaleDateString(l === 'ar' ? 'ar-QA-u-nu-latn' : l === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const WHO = (l) => esc(C.controller[l]), WHERE = (l) => esc(C.place[l]), DAYS = String(C.reply_days);
const contact = (l, label) => `<a href="/contact/?topic=privacy${l === 'en' ? '' : '&amp;lang=' + l}">${label}</a>`;

// ---- interface words ----
const UI = {
  en: { skip: 'Skip to content', home: 'Home', privacy: 'Privacy', lang_group: 'Language', updated: 'Last updated' },
  ar: { skip: 'انتقل إلى المحتوى', home: 'الرئيسية', privacy: 'الخصوصية', lang_group: 'اللغة', updated: 'آخر تحديث' },
  fr: { skip: 'Aller au contenu', home: 'Accueil', privacy: 'Confidentialité', lang_group: 'Langue', updated: 'Dernière mise à jour' },
};

// ---- /privacy/lammah/ : the notice, one block per language ----
const LAMMAH = {
  en: {
    title: 'Lammah privacy notice — Auress Labs', desc: 'What Lammah collects, why, who sees it, where it is stored, how long it is kept, and your rights.',
    h1: 'Lammah privacy notice', lead: 'Lammah helps a host organise a gathering: who is coming, who brings what. Here is exactly what it keeps, and for how long.',
    body: [
      ['Who we are', `<p>Lammah is run by ${WHO('en')}, ${WHERE('en')} (“we”). We decide how Lammah data is stored and used. To reach us about your data, use ${contact('en', 'our contact form')} and choose “Privacy request”.</p>`],
      ['What we collect', `<ul><li><b>From guests:</b> the first name or nickname you type, your answer (yes, maybe or no), how many adults and children are coming (numbers only), an optional short note, and any list items you take.</li><li><b>From hosts:</b> the gathering’s title, date and place, an optional map link and note, the bring-list, any expenses entered, and the “paid” ticks the host sets.</li><li><b>Technical:</b> your IP address, used only to stop abuse (rate limits). We never store it. To count requests, we keep a one-way code made from it (a hash that changes every day) in the server’s memory only, and it is deleted within two hours. Cloudflare, our host, also handles IP addresses to deliver and protect the pages.</li><li>We do <b>not</b> collect phone numbers, emails, accounts, ID numbers or payment details. We do not use advertising or tracking cookies. Host links are saved only in the host’s own browser.</li></ul>`],
      ['Why, and on what basis', `<p>We use this data only to run the gathering the host created: to show the details, collect answers, share the list and give the host totals. We process guest data because you choose to send your answer (your consent), and because it is needed to provide the service you and the host asked for (PDPPL, Article 4). We never sell data, never use it for advertising and never send marketing messages.</p>`],
      ['Who can see it', `<p>The host sees who is coming, notes and paid ticks. Guests see the gathering details, totals and which items are taken, but not other guests’ names, unless the host turns on “Show guests who else is coming”. Then guests also see each guest’s name, answer and numbers, and who is bringing what. Notes and paid ticks stay visible to the host only. We can technically access stored data. We look at it only to fix a problem or to answer a request from you.</p>`],
      ['Where it is stored', `<p>On Cloudflare, our hosting provider. Its servers may be outside Qatar. Cloudflare processes the data only on our instructions and under its data processing terms.</p>`],
      ['How long', `<p>Each gathering, with every answer, list item and paid tick, is deleted automatically 60 days after it ends. A host can delete a gathering at any time. A guest can remove their own answer at any time.</p>`],
      ['Your rights', `<p>You may ask to:</p><ul><li>see the data we hold about you and get a copy;</li><li>correct it;</li><li>delete it;</li><li>withdraw your consent;</li><li>object to its use.</li></ul><p>You can change or remove your own answer directly on the gathering page. For anything else, ${contact('en', 'send us a privacy request')}. We will reply within ${DAYS} days. If you are not satisfied, you can complain to Qatar’s personal data protection authority.</p>`],
      ['Children', `<p>Lammah is for adults who organise gatherings. Guests give only the <em>number</em> of children coming, never their names or details.</p>`],
      ['Sensitive details', `<p>Please don’t write health, religious or other sensitive details in notes. Lammah does not need them.</p>`],
      ['Security', `<p>Links are random and unlisted. Only the host link can change a gathering. Changes are rate-limited, and pages are not indexed by search engines. If a breach could seriously harm you, we will tell the hosts and post a notice on the affected pages, as PDPPL Article 14 requires, and we will inform the authority.</p>`],
      ['Changes', `<p>If we change this notice, we update the date above. Important changes are shown on Lammah’s pages.</p>`],
    ],
  },
  ar: {
    title: 'إشعار الخصوصية في لمّة — Auress Labs', desc: 'ما الذي تجمعه لمّة، ولماذا، ومن يراه، وأين يُخزَّن، وكم يُحفظ، وما حقوقك.',
    h1: 'إشعار الخصوصية في لمّة', lead: 'تساعد لمّة المضيف على تنظيم الجمعة: من سيحضر، ومن يُحضر ماذا. هذا بالضبط ما تحفظه، ولأي مدة.',
    body: [
      ['من نحن', `<p>تُدير لمّة ${WHO('ar')}، ${WHERE('ar')} («نحن»). نحن من نحدد كيفية تخزين بيانات لمّة واستخدامها. للتواصل معنا بشأن بياناتك، استخدم ${contact('ar', 'نموذج التواصل')} واختر «طلب خصوصية».</p>`],
      ['ما الذي نجمعه', `<ul><li><b>من الضيوف:</b> الاسم الأول أو اللقب الذي تكتبه، وردّك (نعم أو ربما أو لا)، وعدد البالغين والأطفال الحاضرين (أرقام فقط)، وملاحظة قصيرة اختيارية، والأغراض التي تختار إحضارها.</li><li><b>من المضيفين:</b> عنوان الجمعة وتاريخها ومكانها، ورابط خريطة وملاحظة اختياريين، وقائمة الأغراض، وأي مصاريف تُسجَّل، وعلامات «دفع» التي يضعها المضيف.</li><li><b>بيانات تقنية:</b> عنوان IP الخاص بك، نستخدمه فقط لمنع إساءة الاستخدام (حدود عدد الطلبات). لا نخزّنه أبداً؛ ولعدّ الطلبات نحتفظ برمز أحادي الاتجاه مشتق منه (بصمة تتغير كل يوم) في ذاكرة الخادم فقط، ويُحذف خلال ساعتين. وتتعامل Cloudflare، مزوّد الاستضافة لدينا، أيضاً مع عناوين IP لتوصيل الصفحات وحمايتها.</li><li>لا نجمع أرقام الهواتف ولا البريد الإلكتروني ولا الحسابات ولا أرقام الهويات ولا بيانات الدفع. ولا نستخدم ملفات تعريف الارتباط للإعلانات أو التتبع. وتُحفظ روابط المضيف في متصفحه فقط.</li></ul>`],
      ['لماذا، وعلى أي أساس', `<p>نستخدم هذه البيانات فقط لتشغيل الجمعة التي أنشأها المضيف: لعرض تفاصيلها، وجمع الردود، ومشاركة القائمة، وإعطاء المضيف الأعداد. نعالج بيانات الضيوف لأنك اخترت إرسال ردّك (موافقتك)، ولأنها لازمة لتقديم الخدمة التي طلبتها أنت والمضيف (المادة 4 من قانون حماية خصوصية البيانات الشخصية). لا نبيع البيانات أبداً، ولا نستخدمها للإعلانات، ولا نرسل رسائل تسويقية.</p>`],
      ['من يستطيع رؤيتها', `<p>يرى المضيف من سيحضر والملاحظات وعلامات الدفع. ويرى الضيوف تفاصيل الجمعة والأعداد والأغراض المحجوزة، دون أسماء الضيوف الآخرين، إلا إذا فعّل المضيف خيار «اعرض للضيوف من سيحضر غيرهم»؛ عندها يرى الضيوف أيضاً اسم كل ضيف وردّه وأعداده، ومن سيُحضر كل غرض. وتبقى الملاحظات وعلامات الدفع للمضيف وحده. نستطيع تقنياً الوصول إلى البيانات المخزّنة، ولا نطّلع عليها إلا لإصلاح خلل أو للرد على طلب منك.</p>`],
      ['أين تُخزَّن', `<p>لدى Cloudflare، مزوّد الاستضافة لدينا، وقد تكون خوادمها خارج قطر. ولا تعالج Cloudflare البيانات إلا وفق تعليماتنا وبموجب شروطها لمعالجة البيانات.</p>`],
      ['مدة الاحتفاظ', `<p>تُحذف كل جمعة تلقائياً، مع جميع الردود والأغراض وعلامات الدفع، بعد 60 يوماً من انتهائها. ويستطيع المضيف حذف الجمعة في أي وقت، ويستطيع الضيف حذف ردّه في أي وقت.</p>`],
      ['حقوقك', `<p>يحق لك أن تطلب:</p><ul><li>الاطلاع على بياناتك لدينا والحصول على نسخة منها؛</li><li>تصحيحها؛</li><li>حذفها؛</li><li>سحب موافقتك؛</li><li>الاعتراض على استخدامها.</li></ul><p>يمكنك تعديل ردّك أو حذفه مباشرة من صفحة الجمعة، ولأي طلب آخر ${contact('ar', 'أرسل لنا طلب خصوصية')}، وسنرد خلال ${DAYS} يوماً. وإن لم تكن راضياً، يمكنك تقديم شكوى إلى الجهة المختصة بحماية البيانات الشخصية في قطر.</p>`],
      ['الأطفال', `<p>لمّة موجّهة للبالغين الذين ينظّمون الجمعات. يذكر الضيوف <em>عدد</em> الأطفال الحاضرين فقط، دون أسمائهم أو أي تفاصيل عنهم.</p>`],
      ['التفاصيل الحساسة', `<p>يرجى عدم كتابة معلومات صحية أو دينية أو غيرها من التفاصيل الحساسة في الملاحظات، فلمّة لا تحتاجها.</p>`],
      ['الأمان', `<p>الروابط عشوائية وغير مُدرجة في محركات البحث، ورابط المضيف وحده يستطيع تعديل الجمعة، وعدد التعديلات محدود. وإذا وقع اختراق قد يُلحق بك ضرراً جسيماً، فسنُبلغ المضيفين وننشر إشعاراً على الصفحات المتأثرة ونُبلغ الجهة المختصة، وفق المادة 14 من القانون.</p>`],
      ['التغييرات', `<p>إذا غيّرنا هذا الإشعار، نحدّث التاريخ أعلاه، ونعرض التغييرات المهمة على صفحات لمّة.</p>`],
    ],
  },
  fr: {
    title: 'Confidentialité de Lammah — Auress Labs', desc: 'Ce que Lammah collecte, pourquoi, qui le voit, où c’est stocké, combien de temps, et vos droits.',
    h1: 'Politique de confidentialité de Lammah', lead: 'Lammah aide un organisateur à préparer une réunion : qui vient, qui apporte quoi. Voici exactement ce qu’elle garde, et combien de temps.',
    body: [
      ['Qui sommes-nous', `<p>Lammah est gérée par ${WHO('fr')}, ${WHERE('fr')} (« nous »). Nous décidons comment les données de Lammah sont stockées et utilisées. Pour nous écrire au sujet de vos données, utilisez ${contact('fr', 'notre formulaire de contact')} et choisissez « Demande de confidentialité ».</p>`],
      ['Ce que nous collectons', `<ul><li><b>Invités :</b> le prénom ou surnom saisi, votre réponse (oui, peut-être ou non), le nombre d’adultes et d’enfants (des chiffres seulement), un mot court facultatif et les éléments de la liste que vous prenez.</li><li><b>Organisateurs :</b> le titre, la date et le lieu de la réunion, un lien de carte et une note facultatifs, la liste, les dépenses saisies et les coches « payé » de l’organisateur.</li><li><b>Technique :</b> votre adresse IP, utilisée uniquement contre les abus (limites de requêtes). Nous ne la stockons jamais : pour compter les requêtes, nous gardons un code à sens unique calculé à partir d’elle (une empreinte qui change chaque jour), en mémoire du serveur seulement, et il est effacé en moins de deux heures. Cloudflare, notre hébergeur, traite aussi les adresses IP pour livrer et protéger les pages.</li><li>Nous ne collectons <b>ni</b> numéro de téléphone, ni e-mail, ni compte, ni numéro d’identité, ni donnée de paiement. Aucun cookie publicitaire ou de suivi. Les liens d’organisateur restent dans son propre navigateur.</li></ul>`],
      ['Pourquoi, et sur quelle base', `<p>Nous utilisons ces données uniquement pour faire fonctionner la réunion créée par l’organisateur : afficher les détails, recueillir les réponses, partager la liste et donner les totaux à l’organisateur. Nous traitons les données des invités parce que vous choisissez d’envoyer votre réponse (votre consentement), et parce que c’est nécessaire au service demandé par vous et l’organisateur (PDPPL, article 4). Nous ne vendons jamais de données, ne faisons pas de publicité et n’envoyons aucun message marketing.</p>`],
      ['Qui peut les voir', `<p>L’organisateur voit qui vient, les mots et les coches « payé ». Les invités voient les détails, les totaux et les éléments pris, mais pas les noms des autres invités, sauf si l’organisateur active « Montrer aux invités qui d’autre vient ». Ils voient alors aussi le prénom, la réponse et le nombre de personnes de chaque invité, et qui apporte quoi. Les mots et les coches « payé » restent visibles par l’organisateur seul. Nous pouvons techniquement accéder aux données stockées. Nous ne les consultons que pour corriger un problème ou répondre à votre demande.</p>`],
      ['Où elles sont stockées', `<p>Chez Cloudflare, notre hébergeur, dont les serveurs peuvent être hors du Qatar. Cloudflare ne traite les données que selon nos instructions et selon ses conditions de traitement des données.</p>`],
      ['Durée de conservation', `<p>Chaque réunion, avec toutes les réponses, la liste et les coches de paiement, est supprimée automatiquement 60 jours après sa fin. L’organisateur peut la supprimer à tout moment, et un invité peut supprimer sa réponse à tout moment.</p>`],
      ['Vos droits', `<p>Vous pouvez demander à :</p><ul><li>consulter vos données et en obtenir une copie ;</li><li>les corriger ;</li><li>les supprimer ;</li><li>retirer votre consentement ;</li><li>vous opposer à leur utilisation.</li></ul><p>Vous pouvez modifier ou supprimer votre réponse directement sur la page de la réunion. Pour le reste, ${contact('fr', 'envoyez-nous une demande de confidentialité')} ; nous répondons sous ${DAYS} jours. Si la réponse ne vous satisfait pas, vous pouvez saisir l’autorité qatarie de protection des données personnelles.</p>`],
      ['Enfants', `<p>Lammah s’adresse aux adultes qui organisent. Les invités indiquent seulement le <em>nombre</em> d’enfants, jamais leurs noms ni d’autres détails.</p>`],
      ['Détails sensibles', `<p>N’écrivez pas d’informations de santé, de religion ou d’autres détails sensibles dans les mots. Lammah n’en a pas besoin.</p>`],
      ['Sécurité', `<p>Les liens sont aléatoires et non indexés. Seul le lien d’organisateur permet de modifier une réunion, et les modifications sont limitées. En cas de violation pouvant vous causer un préjudice grave, nous prévenons les organisateurs, affichons un avis sur les pages concernées et informons l’autorité, comme le prévoit l’article 14 du PDPPL.</p>`],
      ['Modifications', `<p>Si nous modifions cette politique, nous changeons la date ci-dessus. Les changements importants sont signalés sur les pages de Lammah.</p>`],
    ],
  },
};

// ---- /privacy/ : the short index ----
const INDEX = {
  en: {
    title: 'Privacy — Auress Labs', desc: 'How Auress Labs apps treat your data, and how to ask about it.', h1: 'Privacy', lead: 'Our apps collect as little as they can, never show ads and never sell data. Each app that keeps personal data has its own notice.',
    body: [
      ['Notices', `<ul class="pl"><li><a href="/privacy/lammah/">Lammah privacy notice</a></li><li><a href="https://beenatna.pplx.app/privacy.html">Beenatna privacy policy</a></li></ul>`],
      ['Who runs the apps', `<p>${WHO('en')}, ${WHERE('en')}.</p>`],
      ['Ask about your data', `<p>To see, correct or delete your data, or to complain, ${contact('en', 'send us a privacy request')}. We will reply within ${DAYS} days.</p>`],
    ],
  },
  ar: {
    title: 'الخصوصية — Auress Labs', desc: 'كيف تتعامل تطبيقات Auress Labs مع بياناتك، وكيف تسأل عنها.', h1: 'الخصوصية', lead: 'تجمع تطبيقاتنا أقل ما يمكن، ولا تعرض إعلانات، ولا تبيع البيانات أبداً. ولكل تطبيق يحفظ بيانات شخصية إشعاره الخاص.',
    body: [
      ['الإشعارات', `<ul class="pl"><li><a href="/privacy/lammah/?lang=ar">إشعار الخصوصية في لمّة</a></li><li><a href="https://beenatna.pplx.app/privacy.html">سياسة الخصوصية في Beenatna</a></li></ul>`],
      ['من يدير التطبيقات', `<p>${WHO('ar')}، ${WHERE('ar')}.</p>`],
      ['اسأل عن بياناتك', `<p>للاطلاع على بياناتك أو تصحيحها أو حذفها، أو لتقديم شكوى، ${contact('ar', 'أرسل لنا طلب خصوصية')}. وسنرد خلال ${DAYS} يوماً.</p>`],
    ],
  },
  fr: {
    title: 'Confidentialité — Auress Labs', desc: 'Comment les apps d’Auress Labs traitent vos données, et comment nous interroger.', h1: 'Confidentialité', lead: 'Nos apps collectent le moins possible, n’affichent pas de publicité et ne vendent jamais de données. Chaque app qui garde des données personnelles a sa propre politique.',
    body: [
      ['Politiques', `<ul class="pl"><li><a href="/privacy/lammah/?lang=fr">Politique de confidentialité de Lammah</a></li><li><a href="https://beenatna.pplx.app/privacy.html">Politique de confidentialité de Beenatna</a></li></ul>`],
      ['Qui gère les apps', `<p>${WHO('fr')}, ${WHERE('fr')}.</p>`],
      ['Vos données', `<p>Pour consulter, corriger ou supprimer vos données, ou pour vous plaindre, ${contact('fr', 'envoyez-nous une demande de confidentialité')}. Nous répondons sous ${DAYS} jours.</p>`],
    ],
  },
};

function page(slug, crumbs, P, showDate) {
  const url = ORIGIN + '/' + slug, en = P.en;
  const art = (l) => `<article class="pv" lang="${l}" dir="${l === 'ar' ? 'rtl' : 'ltr'}" data-l="${l}"${l === 'en' ? '' : ' hidden'}>
<h1>${esc(P[l].h1)}</h1><p class="lead2">${esc(P[l].lead)}</p>${showDate ? `<p class="upd">${UI[l].updated}: <time datetime="${C.lammah_updated}">${date(l)}</time></p>` : ''}
${P[l].body.map(([h, b]) => `<h2>${esc(h)}</h2>${b}`).join('\n')}
</article>`;
  const D = {}; for (const l of ['ar', 'fr']) D[l] = Object.assign({ title: P[l].title, desc: P[l].desc }, UI[l]);
  const ld = { '@context': 'https://schema.org', '@type': 'WebPage', name: en.h1, url, inLanguage: ['en', 'ar', 'fr'], publisher: { '@type': 'Organization', name: 'Auress Labs', url: ORIGIN + '/' }, ...(showDate ? { dateModified: C.lammah_updated } : {}) };
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(en.title)}</title><meta name="description" content="${esc(en.desc)}">
<link rel="canonical" href="${url}"><link rel="alternate" hreflang="en" href="${url}"><link rel="alternate" hreflang="ar" href="${url}?lang=ar"><link rel="alternate" hreflang="fr" href="${url}?lang=fr"><link rel="alternate" hreflang="x-default" href="${url}">
<meta property="og:type" content="website"><meta property="og:url" content="${url}"><meta property="og:title" content="${esc(en.title)}"><meta property="og:description" content="${esc(en.desc)}"><meta property="og:site_name" content="Auress Labs">
<link rel="icon" href="/auress-mark.png"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&family=IBM+Plex+Sans+Arabic:wght@400;600;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="/s.css">
<style>
[hidden]{display:none!important}
[dir=rtl] body,article[lang=ar]{font-family:"IBM Plex Sans Arabic",var(--f)}
[dir=rtl] .hero::before{right:auto;left:-200px}[dir=rtl] .mm{left:auto;right:0}
@media(min-width:901px){.dd .mm:not(.two){grid-template-columns:repeat(4,minmax(0,1fr));min-width:780px}}
@media(min-width:901px) and (max-width:1180px){nav.m{margin-inline-start:4px}.dd>button,nav.m>a{padding:10px 8px;font-size:14px}header .w{gap:12px}}
.langs{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:18px}.langs a{min-height:48px;min-width:48px;display:inline-grid;place-items:center;padding:0 14px;border:1px solid var(--line);border-radius:999px;text-decoration:none;font-weight:700;background:var(--bg2)}.langs a[aria-current=true]{background:var(--acc);border-color:var(--acc);color:#fff}
@media(prefers-color-scheme:dark){.langs a[aria-current=true]{color:#14110F}}
.fg a,.crumb a,.mm a{min-height:24px}.crumb a{text-decoration:underline;text-underline-offset:3px}.fb{color:var(--ink2)!important}.fg h3{margin:0 0 12px;font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:var(--ink2)}
.skip{position:absolute;inset-inline-start:12px;top:-200px;z-index:100;display:inline-flex;align-items:center;min-height:48px;padding:0 18px;border-radius:12px;background:var(--ink);color:var(--bg);font-weight:700;text-decoration:none}.skip:focus{top:11px}#main:focus{outline:none}
.hero{padding:56px 0 72px}h1{font-size:clamp(32px,5vw,54px)}
.pv{max-width:760px}.pv h2{font-size:clamp(21px,2.6vw,26px);margin:36px 0 8px;letter-spacing:-.01em}.pv p,.pv li{font-size:17px;line-height:1.65;color:var(--ink2)}.pv b{color:var(--ink)}
.pv ul{padding-inline-start:22px;margin:8px 0}.pv li{margin:6px 0}.pv a{text-decoration:underline;text-underline-offset:3px;font-weight:600}
.pv p a,.pv li a{display:inline-block;min-height:24px}
.pv ul.pl{list-style:none;padding:0}.pv ul.pl a{display:flex;align-items:center;min-height:48px;padding:0 18px;border:1px solid var(--line);border-radius:14px;background:var(--bg2);text-decoration:none}
.lead2{font-size:19px!important;margin:12px 0 0}.upd{font-size:15px!important;margin-top:10px}
@media(max-width:620px){.hero{padding:36px 0 48px}}
@media(prefers-reduced-motion:reduce){*{transition:none!important;scroll-behavior:auto!important;animation:none!important}}
</style>
<script type="application/ld+json">${js(ld)}</script>
</head><body><a class="skip" href="#main" data-t="skip">${esc(UI.en.skip)}</a>
${HEADER}<main id="main" tabindex="-1">
<section class="hero"><div class="w"><div class="crumb"><a href="/" data-t="home">${UI.en.home}</a> / ${crumbs}</div>
<div class="langs" role="group" aria-label="${UI.en.lang_group} · اللغة · Langue"><a href="?lang=ar" data-l="ar" lang="ar" hreflang="ar">العربية</a><a href="?lang=en" data-l="en" lang="en" hreflang="en" aria-current="true">English</a><a href="?lang=fr" data-l="fr" lang="fr" hreflang="fr">Français</a></div>
${LANGS.map(art).join('\n')}
</div></section>
</main>${FOOTER}
<script>
document.querySelectorAll('.dd>button').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();const d=b.parentElement,o=!d.classList.contains('o');document.querySelectorAll('.dd').forEach(x=>{x.classList.remove('o');x.firstElementChild.setAttribute('aria-expanded','false')});if(o){d.classList.add('o');b.setAttribute('aria-expanded','true')}}));
const ddClose=()=>document.querySelectorAll('.dd').forEach(x=>{x.classList.remove('o');x.firstElementChild.setAttribute('aria-expanded','false')});
document.addEventListener('click',ddClose);
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const o=document.querySelector('.dd.o');if(o){ddClose();o.firstElementChild.focus();return}if(nv.classList.contains('o')){setM(false);bg.focus()}});
const ML={o:'Open menu',c:'Close menu'};const bg=document.getElementById('bg'),nv=document.getElementById('nav');const setM=o=>{nv.classList.toggle('o',o);bg.setAttribute('aria-expanded',o);bg.textContent=o?'✕':'☰';bg.setAttribute('aria-label',o?ML.c:ML.o);document.body.style.overflow=o?'hidden':''};bg.onclick=e=>{e.stopPropagation();setM(!nv.classList.contains('o'))};nv.addEventListener('click',e=>{e.stopPropagation();if(e.target.closest('a'))setM(false)});document.addEventListener('click',()=>setM(false));
(function(){
const D=${js(D)};
const N=${js(N)};
const hasL=k=>Object.prototype.hasOwnProperty.call(D,k);let l=new URLSearchParams(location.search).get('lang');if(!hasL(l)&&l!=='en'){l=(navigator.language||'').slice(0,2);if(!hasL(l))l='en'}
document.querySelectorAll('.langs a').forEach(a=>a.setAttribute('aria-current',a.dataset.l===l?'true':'false'));
document.querySelectorAll('article.pv').forEach(a=>{a.hidden=a.dataset.l!==l});
document.querySelectorAll('a[href^="/privacy/"],a[href^="/solutions/accessibility/"],a[href^="/solutions/family/"],a[href^="/solutions/communities/"]').forEach(a=>{if(a.closest('article.pv'))return;const u=new URL(a.href);if(l!=='en'){u.searchParams.set('lang',l);a.href=u.pathname+u.search+u.hash}});
if(!hasL(l))return;const d=Object.assign({},N[l],D[l]);ML.o=d.xOpen;ML.c=d.xClose;bg.setAttribute('aria-label',d.xOpen);
document.querySelectorAll('[data-ta]').forEach(e=>{const p=e.dataset.ta.split(':'),v=d[p[1]];if(v!=null)e.setAttribute(p[0],v)});document.documentElement.lang=l;if(l==='ar')document.documentElement.dir='rtl';document.title=d.title;
const md=document.querySelector('meta[name=description]');if(md)md.setAttribute('content',d.desc);
document.querySelectorAll('[data-t]').forEach(e=>{const v=d[e.dataset.t];if(v!=null)e.textContent=v});
})();
</script></body></html>
`;
}

const out = (rel, html) => { const f = path.join(ROOT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); console.log('wrote', rel, html.length, 'bytes'); };
out('privacy/index.html', page('privacy/', '<span data-t="privacy">Privacy</span>', INDEX, false));
out('privacy/lammah/index.html', page('privacy/lammah/', '<a href="/privacy/" data-t="privacy">Privacy</a> / <span data-t="xLam">Lammah</span>', LAMMAH, true));
