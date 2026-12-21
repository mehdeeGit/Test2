// Builds the privacy pages /privacy/, /privacy/lammah/, /privacy/nawbah/, /privacy/wirdna/, /privacy/qissati/, /privacy/jawazi/ and /privacy/waqti/ (EN, AR, FR).
//   _privacy/config.json  THE ONE PLACE for who runs the apps (the controller), the place and the notice date
//   this file             the notice text (from AuressCFO's PDPPL review, 1.5), with the facts checked against the code
// The header menu, its translations and the footer come from solutions/family/index.html, so the pages share one menu.
// Usage: node _privacy/build.mjs     (no dependencies; writes the two index.html files; commit them)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const C = JSON.parse(rd('_privacy/config.json'));
const LANGS = ['en', 'ar', 'fr'], ORIGIN = 'https://auresslabs.com';
for (const k of ['lammah_updated', 'nawbah_updated', 'wirdna_updated', 'qissati_updated', 'jawazi_updated', 'waqti_updated']) if (!/^\d{4}-\d{2}-\d{2}$/.test(C[k])) throw new Error('config.json ' + k + ' must be YYYY-MM-DD');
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
const date = (l, k) => new Date(C[k] + 'T12:00:00Z').toLocaleDateString(l === 'ar' ? 'ar-QA-u-nu-latn' : l === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const WHO = (l) => esc(C.controller[l]), WHERE = (l) => esc(C.place[l]), DAYS = String(C.reply_days);
const contact = (l, label) => `<a href="/contact/?topic=privacy${l === 'en' ? '' : '&amp;lang=' + l}">${label}</a>`;

// ---- interface words ----
const UI = {
  en: { skip: 'Skip to content', home: 'Home', privacy: 'Privacy', lang_group: 'Language', updated: 'Last updated', xQis: 'Qissati', xJaw: 'Jawazi', xWaq: 'Waqti' },
  ar: { skip: 'انتقل إلى المحتوى', home: 'الرئيسية', privacy: 'الخصوصية', lang_group: 'اللغة', updated: 'آخر تحديث', xQis: 'قصّتي', xJaw: 'جوازي', xWaq: 'وقتي' },
  fr: { skip: 'Aller au contenu', home: 'Accueil', privacy: 'Confidentialité', lang_group: 'Langue', updated: 'Dernière mise à jour', xQis: 'Qissati', xJaw: 'Jawazi', xWaq: 'Waqti' },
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

// ---- /privacy/nawbah/ : the notice, one block per language (facts checked against the nawbah() code in biz-worker.js) ----
const NAWBAH = {
  en: {
    title: 'Nawbah privacy notice — Auress Labs', desc: 'What Nawbah keeps when a manager shares a staff rota, why, who sees it, where it is stored, how long it is kept, and your rights.',
    h1: 'Nawbah privacy notice', lead: 'Nawbah helps a manager plan the team’s shifts and share them. Most of it stays on the manager’s phone. Here is exactly what reaches us, and for how long.',
    body: [
      ['Who we are', `<p>Nawbah is run by ${WHO('en')}, ${WHERE('en')} (“we”). We decide how the published roster is stored and used. The manager decides what to put in the roster and who gets the link. To reach us about your data, use ${contact('en', 'our contact form')} and choose “Privacy request”.</p>`],
      ['What stays on the manager’s phone', `<p>The team list, roles, WhatsApp numbers, each person’s language and usual day off, every week the manager plans and the reminder settings are saved only in the manager’s own browser. They are never sent to us. The picture of the week and the WhatsApp messages are made on that phone too.</p>`],
      ['What we keep when a week is published', `<ul><li><b>The roster:</b> the business name, the team’s week start, time zone and language, and for each published week the display names (a first name or nickname), a colour per person, the shift times and shift names, days off, the Ramadan flag, the manager’s short note and when each week was published.</li><li><b>For the manager:</b> when the roster was made, the end of the free trial, how many times weeks were published, and on how many days the team link was opened and the last day it was opened (a count and a date, with no names). The manager’s key is stored only as a one-way code (a hash).</li><li><b>Technical:</b> your IP address, used only to stop abuse (rate limits). We never store it. To count requests, we keep a one-way code made from it (a hash that changes every day) in the server’s memory only, and it is deleted within two hours. Cloudflare, our host, also handles IP addresses to deliver and protect the pages.</li><li>We do <b>not</b> collect phone numbers, emails, roles, accounts, ID numbers or payment details. We do not use advertising or tracking cookies. The name a team member picks on the team link is remembered only in their own browser.</li></ul>`],
      ['Why, and on what basis', `<p>We use this data only to show the roster to the team the manager shared it with. We process it because the manager asked us to provide this service. The manager is responsible for telling the team that the roster is shared this way, and for using first names or nicknames only. We never sell data, never use it for advertising and never send messages for anyone: WhatsApp messages are sent by the manager or the team member, from their own phone.</p>`],
      ['Who can see it', `<p>Anyone who has the team link or scans its QR code can see the published weeks: the business name, display names, colours, shift times, the note and when each week was published. The link is long and random and is hidden from search engines. Only the manager’s phone, which holds the key, can change or delete the roster. We can technically access stored data. We look at it only to fix a problem or to answer a request from you.</p>`],
      ['Where it is stored', `<p>On Cloudflare, our hosting provider. Its servers may be outside Qatar. Cloudflare processes the data only on our instructions and under its data processing terms.</p>`],
      ['How long', `<p>Each published week is deleted automatically 8 weeks after it ends. When no week is left, the whole roster is deleted. The manager can take a week down, or turn off the team link and delete everything, at any time.</p>`],
      ['Your rights', `<p>You may ask to:</p><ul><li>see the data we hold about you and get a copy;</li><li>correct it;</li><li>delete it;</li><li>object to its use.</li></ul><p>If you are on a team’s roster, the quickest way is to ask your manager, who can change or remove your name at once. You can also ${contact('en', 'send us a privacy request')}. We will reply within ${DAYS} days. If you are not satisfied, you can complain to Qatar’s personal data protection authority.</p>`],
      ['Sensitive details', `<p>Please don’t write health, religious or other sensitive details in names, shift names or notes. A shift marked “off” does not say why. Nawbah does not need the reason.</p>`],
      ['Reminders are not legal advice', `<p>The hour and rest-day reminders are limits the manager chooses on their own phone. Nawbah does not check labour law.</p>`],
      ['Security', `<p>Links are random and unlisted. Only the manager’s key can change a roster. Changes are rate-limited, and the team pages are not indexed by search engines, send no referrer and are not cached. If a breach could seriously harm you, we will tell the managers and post a notice on the affected pages, and we will inform the authority.</p>`],
      ['Changes', `<p>If we change this notice, we update the date above. Important changes are shown on Nawbah’s pages.</p>`],
    ],
  },
  ar: {
    title: 'إشعار الخصوصية في نوبة — Auress Labs', desc: 'ما الذي تحفظه نوبة عندما يشارك المدير جدول المناوبات، ولماذا، ومن يراه، وأين يُخزَّن، وكم يُحفظ، وما حقوقك.',
    h1: 'إشعار الخصوصية في نوبة', lead: 'تساعد نوبة المدير على تخطيط مناوبات فريقه ومشاركتها. معظم البيانات تبقى على هاتف المدير. هذا بالضبط ما يصل إلينا، ولأي مدة.',
    body: [
      ['من نحن', `<p>تُدير نوبة ${WHO('ar')}، ${WHERE('ar')} («نحن»). نحن من نحدد كيفية تخزين الجدول المنشور واستخدامه، والمدير هو من يقرر ما يضعه في الجدول ومن يحصل على الرابط. للتواصل معنا بشأن بياناتك، استخدم ${contact('ar', 'نموذج التواصل')} واختر «طلب خصوصية».</p>`],
      ['ما يبقى على هاتف المدير', `<p>قائمة الفريق والأدوار وأرقام واتساب ولغة كل شخص وإجازته المعتادة وكل أسبوع يخطّطه المدير وإعدادات التنبيهات تُحفظ فقط في متصفح المدير، ولا تُرسل إلينا أبداً. وتُصنع صورة الأسبوع ورسائل واتساب على ذلك الهاتف أيضاً.</p>`],
      ['ما نحفظه عند نشر أسبوع', `<ul><li><b>الجدول:</b> اسم النشاط، وبداية أسبوع الفريق ومنطقته الزمنية ولغته، ولكل أسبوع منشور: الأسماء الظاهرة (اسم أول أو اسم مختصر)، ولون لكل شخص، وأوقات المناوبات وأسماؤها، والإجازات، وعلامة رمضان، وملاحظة المدير القصيرة، ووقت نشر كل أسبوع.</li><li><b>للمدير:</b> وقت إنشاء الجدول، ونهاية الفترة التجريبية المجانية، وعدد مرات النشر، وعدد الأيام التي فُتح فيها رابط الفريق وآخر يوم فُتح فيه (عدد وتاريخ فقط، بلا أسماء). ويُحفظ مفتاح المدير كرمز أحادي الاتجاه فقط (بصمة).</li><li><b>بيانات تقنية:</b> عنوان IP الخاص بك، نستخدمه فقط لمنع إساءة الاستخدام (حدود عدد الطلبات). لا نخزّنه أبداً؛ ولعدّ الطلبات نحتفظ برمز أحادي الاتجاه مشتق منه (بصمة تتغير كل يوم) في ذاكرة الخادم فقط، ويُحذف خلال ساعتين. وتتعامل Cloudflare، مزوّد الاستضافة لدينا، أيضاً مع عناوين IP لتوصيل الصفحات وحمايتها.</li><li>لا نجمع أرقام الهواتف ولا البريد الإلكتروني ولا الأدوار ولا الحسابات ولا أرقام الهويات ولا بيانات الدفع. ولا نستخدم ملفات تعريف الارتباط للإعلانات أو التتبع. والاسم الذي يختاره عضو الفريق في رابط الفريق يُحفظ في متصفحه فقط.</li></ul>`],
      ['لماذا، وعلى أي أساس', `<p>نستخدم هذه البيانات فقط لعرض الجدول على الفريق الذي شاركه المدير معه. ونعالجها لأن المدير طلب منا تقديم هذه الخدمة. والمدير مسؤول عن إخبار فريقه بأن الجدول يُشارك بهذه الطريقة، وعن استخدام الأسماء الأولى أو الأسماء المختصرة فقط. لا نبيع البيانات أبداً، ولا نستخدمها للإعلانات، ولا نرسل رسائل نيابة عن أحد: يرسل المدير أو عضو الفريق رسائل واتساب من هاتفه.</p>`],
      ['من يستطيع رؤيتها', `<p>كل من لديه رابط الفريق أو يمسح رمز QR الخاص به يستطيع رؤية الأسابيع المنشورة: اسم النشاط والأسماء الظاهرة والألوان وأوقات المناوبات والملاحظة ووقت نشر كل أسبوع. الرابط طويل وعشوائي ومخفي عن محركات البحث. وهاتف المدير وحده، الذي يحمل المفتاح، يستطيع تعديل الجدول أو حذفه. نستطيع تقنياً الوصول إلى البيانات المخزّنة، ولا نطّلع عليها إلا لإصلاح خلل أو للرد على طلب منك.</p>`],
      ['أين تُخزَّن', `<p>لدى Cloudflare، مزوّد الاستضافة لدينا، وقد تكون خوادمها خارج قطر. ولا تعالج Cloudflare البيانات إلا وفق تعليماتنا وبموجب شروطها لمعالجة البيانات.</p>`],
      ['مدة الاحتفاظ', `<p>يُحذف كل أسبوع منشور تلقائياً بعد 8 أسابيع من نهايته، وعندما لا يبقى أي أسبوع يُحذف الجدول كاملاً. ويستطيع المدير إزالة أسبوع، أو إيقاف رابط الفريق وحذف كل شيء، في أي وقت.</p>`],
      ['حقوقك', `<p>يحق لك أن تطلب:</p><ul><li>الاطلاع على بياناتك لدينا والحصول على نسخة منها؛</li><li>تصحيحها؛</li><li>حذفها؛</li><li>الاعتراض على استخدامها.</li></ul><p>إن كنت في جدول أحد الفرق، فأسرع طريقة أن تطلب من مديرك، فهو يستطيع تغيير اسمك أو إزالته فوراً. ويمكنك أيضاً ${contact('ar', 'إرسال طلب خصوصية إلينا')}، وسنرد خلال ${DAYS} يوماً. وإن لم تكن راضياً، يمكنك تقديم شكوى إلى الجهة المختصة بحماية البيانات الشخصية في قطر.</p>`],
      ['التفاصيل الحساسة', `<p>يرجى عدم كتابة معلومات صحية أو دينية أو غيرها من التفاصيل الحساسة في الأسماء أو أسماء المناوبات أو الملاحظات. الإجازة في الجدول لا تذكر سببها، ونوبة لا تحتاج إلى السبب.</p>`],
      ['التنبيهات ليست استشارة قانونية', `<p>تنبيهات الساعات وأيام الراحة حدود يختارها المدير على هاتفه. ونوبة لا تتحقق من قانون العمل.</p>`],
      ['الأمان', `<p>الروابط عشوائية وغير مُدرجة في محركات البحث، ومفتاح المدير وحده يستطيع تعديل الجدول، وعدد التعديلات محدود، وصفحات الفريق لا تُفهرس ولا ترسل رابط الإحالة ولا تُحفظ مؤقتاً. وإذا وقع اختراق قد يُلحق بك ضرراً جسيماً، فسنُبلغ المديرين وننشر إشعاراً على الصفحات المتأثرة ونُبلغ الجهة المختصة.</p>`],
      ['التغييرات', `<p>إذا غيّرنا هذا الإشعار، نحدّث التاريخ أعلاه، ونعرض التغييرات المهمة على صفحات نوبة.</p>`],
    ],
  },
  fr: {
    title: 'Confidentialité de Nawbah — Auress Labs', desc: 'Ce que Nawbah garde quand un responsable partage un planning, pourquoi, qui le voit, où c’est stocké, combien de temps, et vos droits.',
    h1: 'Politique de confidentialité de Nawbah', lead: 'Nawbah aide un responsable à planifier les services de son équipe et à les partager. L’essentiel reste sur son téléphone. Voici exactement ce qui nous parvient, et combien de temps.',
    body: [
      ['Qui sommes-nous', `<p>Nawbah est gérée par ${WHO('fr')}, ${WHERE('fr')} (« nous »). Nous décidons comment le planning publié est stocké et utilisé. Le responsable décide de ce qu’il met dans le planning et de qui reçoit le lien. Pour nous écrire au sujet de vos données, utilisez ${contact('fr', 'notre formulaire de contact')} et choisissez « Demande de confidentialité ».</p>`],
      ['Ce qui reste sur le téléphone du responsable', `<p>La liste de l’équipe, les rôles, les numéros WhatsApp, la langue et le jour de repos habituel de chacun, chaque semaine planifiée et les réglages des rappels sont enregistrés uniquement dans le navigateur du responsable. Ils ne nous sont jamais envoyés. L’image de la semaine et les messages WhatsApp sont aussi créés sur ce téléphone.</p>`],
      ['Ce que nous gardons quand une semaine est publiée', `<ul><li><b>Le planning :</b> le nom de l’établissement, le début de semaine, le fuseau horaire et la langue de l’équipe, et pour chaque semaine publiée les noms affichés (prénom ou surnom), une couleur par personne, les horaires et noms des services, les jours de repos, l’indication Ramadan, le court mot du responsable et la date de publication de chaque semaine.</li><li><b>Pour le responsable :</b> la date de création du planning, la fin de l’essai gratuit, le nombre de publications, et le nombre de jours où le lien d’équipe a été ouvert et le dernier jour d’ouverture (un nombre et une date, sans noms). La clé du responsable n’est gardée que sous forme de code à sens unique (une empreinte).</li><li><b>Technique :</b> votre adresse IP, utilisée seulement contre les abus (limites de requêtes). Nous ne la stockons jamais : pour compter les requêtes, nous gardons un code à sens unique calculé à partir d’elle (une empreinte qui change chaque jour), uniquement en mémoire du serveur, effacé sous deux heures. Cloudflare, notre hébergeur, traite aussi les adresses IP pour livrer et protéger les pages.</li><li>Nous ne collectons <b>pas</b> de numéros de téléphone, d’e-mails, de rôles, de comptes, de numéros d’identité ni de données de paiement. Pas de cookies publicitaires ni de suivi. Le nom qu’un membre de l’équipe choisit sur le lien d’équipe n’est retenu que dans son propre navigateur.</li></ul>`],
      ['Pourquoi, et sur quelle base', `<p>Nous utilisons ces données uniquement pour montrer le planning à l’équipe avec qui le responsable l’a partagé. Nous les traitons parce que le responsable nous a demandé ce service. Le responsable doit prévenir son équipe que le planning est partagé ainsi, et n’utiliser que des prénoms ou des surnoms. Nous ne vendons jamais de données, ne faisons pas de publicité et n’envoyons de messages pour personne : les messages WhatsApp sont envoyés par le responsable ou le membre de l’équipe, depuis son téléphone.</p>`],
      ['Qui peut les voir', `<p>Toute personne qui a le lien d’équipe ou scanne son QR code peut voir les semaines publiées : le nom de l’établissement, les noms affichés, les couleurs, les horaires, le mot et la date de publication de chaque semaine. Le lien est long, aléatoire et caché des moteurs de recherche. Seul le téléphone du responsable, qui détient la clé, peut modifier ou supprimer le planning. Nous pouvons techniquement accéder aux données stockées. Nous ne les consultons que pour corriger un problème ou répondre à votre demande.</p>`],
      ['Où elles sont stockées', `<p>Chez Cloudflare, notre hébergeur. Ses serveurs peuvent se trouver hors du Qatar. Cloudflare ne traite les données que sur nos instructions et selon ses conditions de traitement des données.</p>`],
      ['Combien de temps', `<p>Chaque semaine publiée est supprimée automatiquement 8 semaines après sa fin. Quand il ne reste aucune semaine, tout le planning est supprimé. Le responsable peut retirer une semaine, ou désactiver le lien d’équipe et tout supprimer, à tout moment.</p>`],
      ['Vos droits', `<p>Vous pouvez demander à :</p><ul><li>consulter les données que nous avons sur vous et en obtenir une copie ;</li><li>les corriger ;</li><li>les supprimer ;</li><li>vous opposer à leur utilisation.</li></ul><p>Si vous figurez dans le planning d’une équipe, le plus rapide est de demander à votre responsable, qui peut modifier ou retirer votre nom tout de suite. Vous pouvez aussi ${contact('fr', 'nous envoyer une demande de confidentialité')}. Nous répondons sous ${DAYS} jours. Si vous n’êtes pas satisfait, vous pouvez vous plaindre auprès de l’autorité qatarie de protection des données personnelles.</p>`],
      ['Détails sensibles', `<p>N’écrivez pas d’informations de santé, de religion ou d’autres détails sensibles dans les noms, les noms de services ou les mots. Un jour marqué « repos » ne dit pas pourquoi. Nawbah n’a pas besoin de la raison.</p>`],
      ['Les rappels ne sont pas un conseil juridique', `<p>Les rappels d’heures et de jours de repos sont des limites que le responsable choisit sur son téléphone. Nawbah ne vérifie pas le droit du travail.</p>`],
      ['Sécurité', `<p>Les liens sont aléatoires et non répertoriés. Seule la clé du responsable peut modifier un planning. Les modifications sont limitées, et les pages d’équipe ne sont pas indexées, n’envoient pas de référent et ne sont pas mises en cache. Si une fuite pouvait vous causer un préjudice grave, nous préviendrons les responsables, publierons un avis sur les pages concernées et informerons l’autorité.</p>`],
      ['Modifications', `<p>Si nous modifions cette politique, nous changeons la date ci-dessus. Les changements importants sont signalés sur les pages de Nawbah.</p>`],
    ],
  },
};

// ---- /privacy/qissati/ : the notice, one block per language (facts checked against solutions/accessibility/qissati/app/: no fetch, no accounts, localStorage + IndexedDB only) ----
const QISSATI = {
  en: {
    title: 'Qissati privacy notice — Auress Labs', desc: 'Qissati keeps your picture stories, photos and voice recordings on your own device. Nothing is sent to us. Here is how it works and how to delete it.',
    h1: 'Qissati privacy notice', lead: 'Qissati helps you make picture stories for a child. Everything you make stays on your own phone or computer. We never receive it.',
    body: [
      ['Who we are', `<p>Qissati is made by ${WHO('en')}, ${WHERE('en')} (“we”). To ask us anything about privacy, use ${contact('en', 'our contact form')} and choose “Privacy request”.</p>`],
      ['What stays on your device', `<ul><li><b>Your stories:</b> titles, the words on each page and your settings (language, text size, theme).</li><li><b>Photos</b> you add from your camera or gallery. Qissati makes a smaller copy and removes hidden details such as the location before it saves it.</li><li><b>Voice recordings</b> you make for each page.</li></ul><p>They are saved only in your browser’s storage on this device (local storage and IndexedDB). There is no account and no sign-in. They are never uploaded to us or to anyone else.</p>`],
      ['What we receive', `<p>Nothing that you put in a story. Qissati has no server of its own: after the first visit it works offline. When you open the app, your browser downloads its files from our website like any web page. Cloudflare, our host, handles your IP address to deliver and protect the pages. We do not use analytics, advertising or tracking in the app.</p>`],
      ['Camera and microphone', `<p>The camera opens only when you tap to take a photo, and the microphone only while you record a page. Your browser asks you first, and you can say no. Recordings stop after 20 seconds.</p>`],
      ['Reading aloud with the phone voice', `<p>Your own recording always plays first. If a page has no recording and you turned on the phone voice, your browser reads the words with the voices on your device. Some browsers use an online voice service from the browser maker for this. You can turn it off in the Grown-ups section.</p>`],
      ['Sharing a story', `<p>Qissati shares nothing by itself. If you print, save a PDF or save a story file, you choose who gets it and how you send it. A story file can contain your photos and recordings. Qissati shows you a reminder and lets you leave the photos and voice out. Please think before you share photos of a child.</p>`],
      ['Opening a story file', `<p>When you open a story file, Qissati reads it on your device only. It checks the file, keeps only words, our pictures and valid photos and sounds, and ignores everything else.</p>`],
      ['How long, and how to delete', `<p>Your stories stay on the device until you delete them. You can delete one story, or everything, in the Grown-ups section (“Delete everything on this device”). Clearing this website’s data in your browser also deletes it. If you lose or reset the device, the stories are gone, so save a story file if you want a copy.</p>`],
      ['Children', `<p>Qissati is used by a parent, carer or teacher for a child. Children are never asked for any information. You do not need to write a child’s full name in a story.</p>`],
      ['Not therapy', `<p>Qissati helps you prepare a child for what will happen. It is not a therapy or a medical device, and it does not replace advice from a therapist, doctor or teacher.</p>`],
      ['Your rights', `<p>Because we hold no data from your stories, we cannot see, change or delete them for you: only you can, on your device. For any other question, or to complain, ${contact('en', 'send us a privacy request')}. We will reply within ${DAYS} days. You can also complain to Qatar’s personal data protection authority.</p>`],
      ['Changes', `<p>If we change this notice, we update the date above. Important changes are shown in the app.</p>`],
    ],
  },
  ar: {
    title: 'إشعار الخصوصية في قصّتي — Auress Labs', desc: 'يحفظ قصّتي قصصك المصوّرة وصورك وتسجيلاتك الصوتية على جهازك فقط، ولا يُرسل إلينا شيئاً. هكذا يعمل، وهكذا تحذفها.',
    h1: 'إشعار الخصوصية في قصّتي', lead: 'يساعدك قصّتي على صنع قصص مصوّرة لطفل. كل ما تصنعه يبقى على هاتفك أو حاسوبك، ولا يصل إلينا أبداً.',
    body: [
      ['من نحن', `<p>يصنع قصّتي ${WHO('ar')}، ${WHERE('ar')} («نحن»). لأي سؤال عن الخصوصية، استخدم ${contact('ar', 'نموذج التواصل')} واختر «طلب خصوصية».</p>`],
      ['ما يبقى على جهازك', `<ul><li><b>قصصك:</b> العناوين، والكلمات في كل صفحة، وإعداداتك (اللغة وحجم النص والمظهر).</li><li><b>الصور</b> التي تضيفها من الكاميرا أو المعرض. يصنع قصّتي نسخة أصغر ويحذف التفاصيل المخفية مثل الموقع قبل حفظها.</li><li><b>التسجيلات الصوتية</b> التي تسجّلها لكل صفحة.</li></ul><p>تُحفظ فقط في تخزين المتصفح على هذا الجهاز (التخزين المحلي وIndexedDB). لا يوجد حساب ولا تسجيل دخول، ولا تُرفع أبداً إلينا أو إلى أي جهة أخرى.</p>`],
      ['ما يصل إلينا', `<p>لا شيء مما تضعه في القصة. ليس لقصّتي خادم خاص به، وبعد الزيارة الأولى يعمل دون إنترنت. عند فتح التطبيق، يُنزّل متصفحك ملفاته من موقعنا مثل أي صفحة ويب، وتتعامل Cloudflare، مزوّد الاستضافة لدينا، مع عنوان IP الخاص بك لتوصيل الصفحات وحمايتها. لا نستخدم أدوات تحليل أو إعلانات أو تتبّع داخل التطبيق.</p>`],
      ['الكاميرا والميكروفون', `<p>لا تُفتح الكاميرا إلا عندما تضغط لالتقاط صورة، ولا يعمل الميكروفون إلا أثناء تسجيل صفحة. يسألك متصفحك أولاً، ويمكنك الرفض. ويتوقف التسجيل بعد 20 ثانية.</p>`],
      ['القراءة بصوت الهاتف', `<p>تسجيلك أنت يُشغَّل أولاً دائماً. إذا لم يكن للصفحة تسجيل وكان صوت الهاتف مفعّلاً، يقرأ متصفحك الكلمات بالأصوات الموجودة على جهازك. بعض المتصفحات تستخدم لذلك خدمة صوت عبر الإنترنت من الشركة المصنّعة للمتصفح. يمكنك إيقاف صوت الهاتف من قسم «للكبار».</p>`],
      ['مشاركة قصة', `<p>لا يشارك قصّتي أي شيء من تلقاء نفسه. إذا طبعت أو حفظت PDF أو ملف قصة، فأنت من يختار من يستلمه وكيف ترسله. قد يحتوي ملف القصة على صورك وتسجيلاتك، ويعرض لك قصّتي تذكيراً ويتيح لك استبعاد الصور والصوت. فكّر جيداً قبل مشاركة صور طفل.</p>`],
      ['فتح ملف قصة', `<p>عند فتح ملف قصة، يقرؤه قصّتي على جهازك فقط. يفحص الملف، ولا يحتفظ إلا بالكلمات ورسوماتنا والصور والأصوات السليمة، ويتجاهل كل ما عدا ذلك.</p>`],
      ['مدة الاحتفاظ وطريقة الحذف', `<p>تبقى قصصك على الجهاز حتى تحذفها. يمكنك حذف قصة واحدة أو كل شيء من قسم «للكبار» («حذف كل شيء من هذا الجهاز»). ومسح بيانات هذا الموقع من متصفحك يحذفها أيضاً. إذا فقدت الجهاز أو أعدت ضبطه تضيع القصص، لذا احفظ ملف قصة إذا أردت نسخة.</p>`],
      ['الأطفال', `<p>يستخدم قصّتي أحد الوالدين أو مقدّم الرعاية أو المعلم من أجل طفل. لا يُطلب من الأطفال أي معلومات أبداً، ولا تحتاج إلى كتابة اسم الطفل الكامل في القصة.</p>`],
      ['ليس علاجاً', `<p>يساعدك قصّتي على تهيئة الطفل لما سيحدث. وهو ليس علاجاً ولا جهازاً طبياً، ولا يغني عن نصيحة المعالج أو الطبيب أو المعلم.</p>`],
      ['حقوقك', `<p>لأننا لا نحتفظ بأي بيانات من قصصك، لا نستطيع الاطلاع عليها أو تعديلها أو حذفها نيابة عنك، فأنت وحدك تستطيع ذلك على جهازك. لأي سؤال آخر أو لتقديم شكوى، ${contact('ar', 'أرسل لنا طلب خصوصية')}، وسنرد خلال ${DAYS} يوماً. ويمكنك أيضاً تقديم شكوى إلى الجهة المختصة بحماية البيانات الشخصية في قطر.</p>`],
      ['التغييرات', `<p>إذا غيّرنا هذا الإشعار، نحدّث التاريخ أعلاه، ونعرض التغييرات المهمة داخل التطبيق.</p>`],
    ],
  },
  fr: {
    title: 'Confidentialité de Qissati — Auress Labs', desc: 'Qissati garde vos histoires en images, vos photos et vos enregistrements sur votre appareil. Rien ne nous est envoyé. Voici comment ça marche et comment tout supprimer.',
    h1: 'Politique de confidentialité de Qissati', lead: 'Qissati vous aide à créer des histoires en images pour un enfant. Tout ce que vous créez reste sur votre téléphone ou votre ordinateur. Nous ne le recevons jamais.',
    body: [
      ['Qui sommes-nous', `<p>Qissati est créé par ${WHO('fr')}, ${WHERE('fr')} (« nous »). Pour toute question de confidentialité, utilisez ${contact('fr', 'notre formulaire de contact')} et choisissez « Demande de confidentialité ».</p>`],
      ['Ce qui reste sur votre appareil', `<ul><li><b>Vos histoires :</b> les titres, les mots de chaque page et vos réglages (langue, taille du texte, thème).</li><li><b>Les photos</b> que vous ajoutez depuis l’appareil photo ou la galerie. Qissati en fait une copie plus petite et retire les détails cachés comme la position avant de l’enregistrer.</li><li><b>Les enregistrements</b> de votre voix pour chaque page.</li></ul><p>Ils sont enregistrés uniquement dans le stockage de votre navigateur sur cet appareil (stockage local et IndexedDB). Il n’y a ni compte ni connexion. Ils ne sont jamais envoyés, ni à nous ni à personne.</p>`],
      ['Ce que nous recevons', `<p>Rien de ce que vous mettez dans une histoire. Qissati n’a pas de serveur à lui : après la première visite, il fonctionne hors ligne. Quand vous ouvrez l’app, votre navigateur télécharge ses fichiers depuis notre site comme pour toute page web. Cloudflare, notre hébergeur, traite votre adresse IP pour livrer et protéger les pages. L’app n’utilise ni outil d’analyse, ni publicité, ni suivi.</p>`],
      ['Appareil photo et micro', `<p>L’appareil photo s’ouvre seulement quand vous touchez pour prendre une photo, et le micro seulement pendant que vous enregistrez une page. Votre navigateur vous le demande d’abord, et vous pouvez refuser. Les enregistrements s’arrêtent après 20 secondes.</p>`],
      ['Lecture avec la voix du téléphone', `<p>Votre propre enregistrement passe toujours en premier. Si une page n’a pas d’enregistrement et que la voix du téléphone est activée, votre navigateur lit les mots avec les voix de votre appareil. Certains navigateurs utilisent pour cela un service vocal en ligne de leur éditeur. Vous pouvez désactiver la voix du téléphone dans la partie Adultes.</p>`],
      ['Partager une histoire', `<p>Qissati ne partage rien tout seul. Si vous imprimez, enregistrez un PDF ou un fichier histoire, c’est vous qui choisissez à qui l’envoyer et comment. Un fichier histoire peut contenir vos photos et vos enregistrements. Qissati vous le rappelle et vous permet de les laisser de côté. Réfléchissez avant de partager des photos d’un enfant.</p>`],
      ['Ouvrir un fichier histoire', `<p>Quand vous ouvrez un fichier histoire, Qissati le lit uniquement sur votre appareil. Il vérifie le fichier, ne garde que les mots, nos dessins et les photos et sons valides, et ignore tout le reste.</p>`],
      ['Combien de temps, et comment supprimer', `<p>Vos histoires restent sur l’appareil jusqu’à ce que vous les supprimiez. Vous pouvez supprimer une histoire, ou tout, dans la partie Adultes (« Tout effacer sur cet appareil »). Effacer les données de ce site dans votre navigateur les supprime aussi. Si vous perdez ou réinitialisez l’appareil, les histoires sont perdues : enregistrez un fichier histoire si vous voulez une copie.</p>`],
      ['Enfants', `<p>Qissati est utilisé par un parent, un aidant ou un enseignant pour un enfant. On ne demande jamais rien aux enfants. Inutile d’écrire le nom complet d’un enfant dans une histoire.</p>`],
      ['Pas une thérapie', `<p>Qissati vous aide à préparer un enfant à ce qui va se passer. Ce n’est ni une thérapie ni un dispositif médical, et il ne remplace pas les conseils d’un thérapeute, d’un médecin ou d’un enseignant.</p>`],
      ['Vos droits', `<p>Comme nous ne détenons aucune donnée de vos histoires, nous ne pouvons pas les consulter, les modifier ou les supprimer pour vous : vous seul le pouvez, sur votre appareil. Pour toute autre question, ou pour vous plaindre, ${contact('fr', 'envoyez-nous une demande de confidentialité')}. Nous répondons sous ${DAYS} jours. Vous pouvez aussi vous plaindre auprès de l’autorité qatarie de protection des données personnelles.</p>`],
      ['Modifications', `<p>Si nous modifions cette politique, nous changeons la date ci-dessus. Les changements importants sont signalés dans l’app.</p>`],
    ],
  },
};

// ---- /privacy/zakati/ : the notice, one block per language (facts checked against solutions/faith/zakati/app/app.js: localStorage 'zakati.v1' only,
// one GET to /api/biz/zakati/prices with credentials 'omit' and no figures, backups and calendar files made on the device; and against zakatiPrices() in biz-worker.js).
// Self-contained so it merges cleanly with other notice work: it writes its own page and adds its link to /privacy/ after the main run.
// After the open privacy branches merge, fold it into the main lists (config check, INDEX lists, out() calls) and delete the queueMicrotask part.
if (!/^\d{4}-\d{2}-\d{2}$/.test(C.zakati_updated || '')) throw new Error('config.json: zakati_updated must be YYYY-MM-DD');
const ZAKATI = {
  en: {
    title: 'Zakati privacy notice — Auress Labs', desc: 'Zakati keeps everything you type about your wealth on your phone. The only thing it asks our server for is today’s gold, silver and currency prices. Here is what it keeps and how to delete it.',
    h1: 'Zakati privacy notice', lead: 'Zakati is a zakat calculator. What you own, what you owe, your livestock and your harvests stay on your phone. We never receive them.',
    body: [
      ['Who we are', `<p>Zakati is made by ${WHO('en')}, ${WHERE('en')} (“we”). To ask us anything about privacy, use ${contact('en', 'our contact form')} and choose “Privacy request”.</p>`],
      ['What stays on your phone', `<ul><li><b>Your figures:</b> the cash, gold, silver, shares, business, pension, crypto and other items you add, the money owed to you, your debts, your livestock and your harvests, with any names you give them.</li><li><b>Your choices:</b> the language, the currency, your school of law, gold or silver for the nisab, the zakat day, the Hijri adjustment, the display choices and any prices or exchange rates you type yourself.</li><li><b>The last prices</b> Zakati received, so it can work offline.</li></ul><p>They are saved in this browser’s storage on your phone. They are not sent to us or to anyone else.</p>`],
      ['Sensitive information', `<p>Your wealth is personal, and using a zakat calculator can say something about your faith. That is why Zakati keeps everything on your phone, asks for no account, name, email or phone number, and never puts your figures in a link or a request.</p>`],
      ['What we receive', `<p>Nothing that you type in Zakati. About once a day, and when you tap “Update prices”, the app asks our server for today’s gold, silver and currency prices. The request carries no figures, no account and no cookies. Our server gets these prices from a free public source and sends them back; your phone does not contact that source. When your phone opens the app, the browser downloads its files from our website like any web page. Cloudflare, our host, handles the IP address to deliver and protect the pages and the price request. We do not keep a record of who asked for prices, and we use no analytics, advertising or tracking in the app.</p>`],
      ['Backups, calendar and printing', `<p>“Save a backup” makes a file on your phone. If you add a passphrase, the file is encrypted on your phone (AES-256) and we cannot open it or recover a lost passphrase. “Add to calendar” makes a calendar file on your phone, with the zakat day only and no figures. “Print summary” uses your browser’s print window. None of these send anything to us.</p>`],
      ['How long, and how to delete', `<p>Everything stays on your phone until you delete it. You can delete one item at a time, or everything in Settings (“Delete everything”). Clearing this website’s data in your browser also deletes it.</p>`],
      ['A calculator, not a fatwa', `<p>Zakati follows published sources, which it names. No scholar or institution has endorsed it. Ask a scholar you trust about your own situation.</p>`],
      ['Your rights', `<p>Because we hold no data from Zakati, we cannot see, change or delete it for you: only you can, on your phone. For any other question, or to complain, ${contact('en', 'send us a privacy request')}. We will reply within ${DAYS} days. You can also complain to Qatar’s personal data protection authority.</p>`],
      ['Changes', `<p>If we change this notice, we update the date above. Important changes are shown in the app.</p>`],
    ],
  },
  ar: {
    title: 'إشعار الخصوصية في زكاتي — Auress Labs', desc: 'يحفظ زكاتي كل ما تكتبه عن مالك على هاتفك. والشيء الوحيد الذي يطلبه من خادمنا هو أسعار الذهب والفضة والعملات لليوم. هذا ما يحفظه، وهكذا تحذفه.',
    h1: 'إشعار الخصوصية في زكاتي', lead: 'زكاتي حاسبة زكاة. ما تملكه وما عليك وأنعامك وزروعك تبقى على هاتفك، ولا تصل إلينا أبداً.',
    body: [
      ['من نحن', `<p>يصنع زكاتي ${WHO('ar')}، ${WHERE('ar')} («نحن»). لأي سؤال عن الخصوصية، استخدم ${contact('ar', 'نموذج التواصل')} واختر «طلب خصوصية».</p>`],
      ['ما يبقى على هاتفك', `<ul><li><b>أرقامك:</b> النقد والذهب والفضة والأسهم والتجارة والتقاعد والعملات الرقمية وغيرها مما تضيفه، والديون التي لك، والديون التي عليك، وأنعامك وزروعك، مع أي أسماء تعطيها لها.</li><li><b>اختياراتك:</b> اللغة والعملة ومذهبك، والذهب أو الفضة للنصاب، ويوم الزكاة، وتعديل التاريخ الهجري، وخيارات العرض، وأي أسعار أو أسعار صرف تكتبها بنفسك.</li><li><b>آخر الأسعار</b> التي وصلت إلى زكاتي، ليعمل دون اتصال.</li></ul><p>تُحفظ في مساحة تخزين هذا المتصفح على هاتفك، ولا تُرسل إلينا ولا إلى أي أحد.</p>`],
      ['المعلومات الحساسة', `<p>مالك أمر شخصي، واستخدام حاسبة زكاة قد يدل على دينك. لذلك يحفظ زكاتي كل شيء على هاتفك، ولا يطلب حساباً ولا اسماً ولا بريداً ولا رقم هاتف، ولا يضع أرقامك أبداً في رابط أو طلب.</p>`],
      ['ما يصل إلينا', `<p>لا شيء مما تكتبه في زكاتي. مرة في اليوم تقريباً، وعندما تضغط «حدّث الأسعار»، يطلب التطبيق من خادمنا أسعار الذهب والفضة والعملات لليوم. لا يحمل الطلب أي أرقام ولا حساب ولا ملفات تعريف ارتباط. يأخذ خادمنا هذه الأسعار من مصدر عام مجاني ويعيدها إليك، ولا يتصل هاتفك بذلك المصدر. وعندما يفتح هاتفك التطبيق، يُنزّل المتصفح ملفاته من موقعنا مثل أي صفحة ويب، وتتعامل Cloudflare، مزوّد الاستضافة، مع عنوان IP لتوصيل الصفحات وطلب الأسعار وحمايتها. لا نحتفظ بسجل لمن طلب الأسعار، ولا نستخدم في التطبيق أي تحليلات أو إعلانات أو تتبّع.</p>`],
      ['النسخ الاحتياطية والتقويم والطباعة', `<p>«احفظ نسخة احتياطية» يصنع ملفاً على هاتفك. إذا أضفت عبارة مرور، يُشفَّر الملف على هاتفك (AES-256)، ولا نستطيع فتحه ولا استعادة عبارة مرور ضائعة. و«أضف إلى التقويم» يصنع ملف تقويم على هاتفك فيه يوم الزكاة فقط دون أي أرقام. و«اطبع الملخص» يستخدم نافذة الطباعة في متصفحك. ولا يرسل أي منها شيئاً إلينا.</p>`],
      ['مدة الاحتفاظ وطريقة الحذف', `<p>يبقى كل شيء على هاتفك حتى تحذفه. يمكنك حذف عنصر واحد كل مرة، أو كل شيء من الإعدادات («احذف كل شيء»). ومسح بيانات هذا الموقع من المتصفح يحذفها أيضاً.</p>`],
      ['حاسبة وليست فتوى', `<p>يتبع زكاتي مصادر منشورة يذكرها بأسمائها. لم يعتمده أي عالم أو مؤسسة. اسأل عالماً تثق به عن حالتك.</p>`],
      ['حقوقك', `<p>لأننا لا نحتفظ بأي بيانات من زكاتي، لا نستطيع الاطلاع عليها أو تعديلها أو حذفها نيابة عنك، فأنت وحدك تستطيع ذلك على هاتفك. لأي سؤال آخر أو لتقديم شكوى، ${contact('ar', 'أرسل لنا طلب خصوصية')}، وسنرد خلال ${DAYS} يوماً. ويمكنك أيضاً تقديم شكوى إلى الجهة المختصة بحماية البيانات الشخصية في قطر.</p>`],
      ['التغييرات', `<p>إذا غيّرنا هذا الإشعار، نحدّث التاريخ أعلاه، ونعرض التغييرات المهمة داخل التطبيق.</p>`],
    ],
  },
  fr: {
    title: 'Confidentialité de Zakati — Auress Labs', desc: 'Zakati garde tout ce que vous saisissez sur vos biens dans votre téléphone. La seule chose qu’il demande à notre serveur, ce sont les prix du jour de l’or, de l’argent et des devises. Voici ce qu’il garde et comment tout supprimer.',
    h1: 'Politique de confidentialité de Zakati', lead: 'Zakati est un calculateur de zakat. Ce que vous possédez, ce que vous devez, votre bétail et vos récoltes restent sur votre téléphone. Nous ne les recevons jamais.',
    body: [
      ['Qui sommes-nous', `<p>Zakati est créé par ${WHO('fr')}, ${WHERE('fr')} (« nous »). Pour toute question de confidentialité, utilisez ${contact('fr', 'notre formulaire de contact')} et choisissez « Demande de confidentialité ».</p>`],
      ['Ce qui reste sur votre téléphone', `<ul><li><b>Vos chiffres :</b> l’argent, l’or, l’argent métal, les actions, le commerce, la retraite, les cryptos et autres biens que vous ajoutez, l’argent qu’on vous doit, vos dettes, votre bétail et vos récoltes, avec les noms que vous leur donnez.</li><li><b>Vos choix :</b> la langue, la devise, votre école juridique, l’or ou l’argent pour le nisab, le jour de zakat, l’ajustement hégirien, l’affichage et les prix ou taux de change que vous saisissez vous-même.</li><li><b>Les derniers prix</b> reçus par Zakati, pour fonctionner hors ligne.</li></ul><p>Ils sont enregistrés dans le stockage de ce navigateur, sur votre téléphone. Ils ne sont envoyés ni à nous ni à personne.</p>`],
      ['Informations sensibles', `<p>Vos biens sont personnels, et utiliser un calculateur de zakat peut révéler votre religion. C’est pourquoi Zakati garde tout sur votre téléphone, ne demande ni compte, ni nom, ni e-mail, ni téléphone, et ne met jamais vos chiffres dans un lien ou une requête.</p>`],
      ['Ce que nous recevons', `<p>Rien de ce que vous saisissez dans Zakati. Environ une fois par jour, et quand vous touchez « Actualiser les prix », l’app demande à notre serveur les prix du jour de l’or, de l’argent et des devises. La requête ne contient aucun chiffre, aucun compte et aucun cookie. Notre serveur obtient ces prix d’une source publique gratuite et vous les renvoie ; votre téléphone ne contacte pas cette source. Quand votre téléphone ouvre l’app, le navigateur télécharge ses fichiers depuis notre site comme pour toute page web. Cloudflare, notre hébergeur, traite l’adresse IP pour livrer et protéger les pages et la demande de prix. Nous ne gardons pas de trace de qui demande les prix, et l’app n’utilise ni statistiques, ni publicité, ni pistage.</p>`],
      ['Sauvegardes, agenda et impression', `<p>« Enregistrer une sauvegarde » crée un fichier sur votre téléphone. Si vous ajoutez une phrase secrète, le fichier est chiffré sur votre téléphone (AES-256) et nous ne pouvons ni l’ouvrir ni retrouver une phrase perdue. « Ajouter à l’agenda » crée un fichier d’agenda sur votre téléphone, avec seulement le jour de zakat et aucun chiffre. « Imprimer le résumé » utilise la fenêtre d’impression de votre navigateur. Rien de cela ne nous envoie quoi que ce soit.</p>`],
      ['Combien de temps, et comment supprimer', `<p>Tout reste sur votre téléphone jusqu’à ce que vous le supprimiez. Vous pouvez supprimer un élément à la fois, ou tout dans les Réglages (« Tout effacer »). Effacer les données de ce site dans le navigateur les supprime aussi.</p>`],
      ['Un calculateur, pas une fatwa', `<p>Zakati suit des sources publiées, qu’il cite. Aucun savant ni aucune institution ne l’a approuvé. Demandez à un savant de confiance pour votre situation.</p>`],
      ['Vos droits', `<p>Comme nous ne détenons aucune donnée de Zakati, nous ne pouvons pas la consulter, la modifier ou la supprimer pour vous : vous seul le pouvez, sur votre téléphone. Pour toute autre question, ou pour vous plaindre, ${contact('fr', 'envoyez-nous une demande de confidentialité')}. Nous répondons sous ${DAYS} jours. Vous pouvez aussi vous plaindre auprès de l’autorité qatarie de protection des données personnelles.</p>`],
      ['Modifications', `<p>Si nous modifions cette politique, nous changeons la date ci-dessus. Les changements importants sont signalés dans l’app.</p>`],
    ],
  },
};
queueMicrotask(() => { // runs once the main list above has been written (out is defined at the end of this file)
  const ZN = { en: 'Zakati', ar: 'زكاتي', fr: 'Zakati' }; for (const l of LANGS) UI[l].xZak = ZN[l]; // crumb word, for this page only
  out('privacy/zakati/index.html', page('privacy/zakati/', '<a href="/privacy/" data-t="privacy">Privacy</a> / <span data-t="xZak">Zakati</span>', ZAKATI, 'zakati_updated'));
  for (const l of LANGS) delete UI[l].xZak;
  const f = path.join(ROOT, 'privacy/index.html'); let h = fs.readFileSync(f, 'utf8');
  const links = [['/privacy/waqti/">Waqti privacy notice</a></li>', '<li><a href="/privacy/zakati/">Zakati privacy notice</a></li>'],
    ['/privacy/waqti/?lang=ar">إشعار الخصوصية في وقتي</a></li>', '<li><a href="/privacy/zakati/?lang=ar">إشعار الخصوصية في زكاتي</a></li>'],
    ['/privacy/waqti/?lang=fr">Politique de confidentialité de Waqti</a></li>', '<li><a href="/privacy/zakati/?lang=fr">Politique de confidentialité de Zakati</a></li>']];
  for (const [after, li] of links) { if (h.includes(li)) continue; if (!h.includes(after)) throw new Error('privacy index: cannot place the Zakati link after ' + after); h = h.replace(after, after + li); }
  fs.writeFileSync(f, h); console.log('linked Zakati in privacy/index.html');
});

// ---- /privacy/jawazi/ : the notice, one block per language (facts checked against solutions/accessibility/jawazi/app/: no fetch, no accounts, localStorage + IndexedDB only; the QR carries the passport in the link after #) ----
const JAWAZI = {
  en: {
    title: 'Jawazi privacy notice — Auress Labs', desc: 'Jawazi keeps your “about me” passport and photo on your own device. The QR code carries it after the # in the link, which phones never send to a website. Here is how it works and how to delete it.',
    h1: 'Jawazi privacy notice', lead: 'Jawazi helps people who don’t know you understand how to communicate with you. Your passport stays on your own phone and on the cards you print. We never receive it.',
    body: [
      ['Who we are', `<p>Jawazi is made by ${WHO('en')}, ${WHERE('en')} (“we”). To ask us anything about privacy, use ${contact('en', 'our contact form')} and choose “Privacy request”.</p>`],
      ['What stays on your device', `<ul><li><b>Your passports:</b> the name, how you like to be called, the languages, your choices and words in each section, contacts, notes and the check date, and your settings (language, text size, theme).</li><li><b>A photo</b> if you add one. Jawazi makes a smaller copy and removes hidden details such as the location before it saves it.</li></ul><p>They are saved only in your browser’s storage on this device (local storage and IndexedDB). There is no account and no sign-in. They are never uploaded to us or to anyone else.</p>`],
      ['Health information is optional', `<p>No field is required except a name. If you write a condition or notes about health, you choose to. Jawazi reminds you to write only what you are happy for a stranger to read.</p>`],
      ['What the QR code carries', `<p>The QR code holds the passport itself, compressed into the link after the # sign (or as plain text, if you choose). Phones and browsers never send the part after # to a website, so the passport does not reach us or our host when someone scans the card. The photo is never in the QR code. Contacts, notes and the condition are left out of the QR code unless you tick them when you print.</p>`],
      ['Who can read a card', `<p>Like any card in a wallet, anyone who holds or scans it can read what is in the QR code. It is not locked or encrypted. A card cannot be switched off later: if something changes, or a card is lost, print a new one and throw the old one away.</p>`],
      ['What we receive', `<p>Nothing that you put in a passport. Jawazi has no server of its own, and the app works offline after the first visit. When you or a reader open a page, the browser downloads its files from our website like any web page: Cloudflare and GitHub, our hosts, handle the IP address to deliver and protect the pages. We do not keep it. Our public pages, such as the Jawazi product page, use Cloudflare Web Analytics to count visits, without cookies, and load their fonts from Google Fonts, so Google also sees the IP address. The Jawazi app and the reader page block both, so nothing you type is counted or seen. We use no cookies or advertising, and we never sell data.</p>`],
      ['The reader page', `<p>The page that opens from a link QR code needs internet. It shows the passport and does not store it: no cookies, no local storage, no offline copy and no list of who was scanned. But like any page, the reader’s browser may keep the link in its history, and the passport is inside that link, so someone who uses that browser later could open it again from the history. Staff who scan cards on a shared phone can delete it from the browser history. The text-only QR code opens no page: the phone shows the text itself, and some camera apps keep a list of what they scanned.</p>`],
      ['How long, and how to delete', `<p>Your passports stay on the device until you delete them. You can delete one passport (“Delete passport”), or everything, in Settings (“Delete everything on this device”). Clearing this website’s data in your browser also deletes them. Cards you already printed keep working, so destroy any you no longer want.</p>`],
      ['Children', `<p>A parent or carer can make a passport for a child. Children are never asked for any information. You do not need to write a child’s full name.</p>`],
      ['Not a medical record', `<p>Jawazi is not a medical record, an ID card or a medical device. No hospital, school, police force or airport has approved it, and staff may follow their own procedures.</p>`],
      ['Your rights', `<p>Because we hold no data from your passports, we cannot see, change or delete them for you: only you can, on your device. For any other question, or to complain, ${contact('en', 'send us a privacy request')}. We will reply within ${DAYS} days. You can also complain to Qatar’s personal data protection authority.</p>`],
      ['Changes', `<p>If we change this notice, we update the date above. Important changes are shown in the app.</p>`],
    ],
  },
  ar: {
    title: 'إشعار الخصوصية في جوازي — Auress Labs', desc: 'يحفظ جوازي جواز «عنّي» وصورتك على جهازك فقط. ويحمله رمز QR بعد علامة # في الرابط، وهو جزء لا ترسله الهواتف إلى أي موقع. هكذا يعمل، وهكذا تحذفه.',
    h1: 'إشعار الخصوصية في جوازي', lead: 'يساعد جوازي من لا يعرفك على فهم طريقة التواصل معك. يبقى جوازك على هاتفك وعلى البطاقات التي تطبعها، ولا يصل إلينا أبداً.',
    body: [
      ['من نحن', `<p>يصنع جوازي ${WHO('ar')}، ${WHERE('ar')} («نحن»). لأي سؤال عن الخصوصية، استخدم ${contact('ar', 'نموذج التواصل')} واختر «طلب خصوصية».</p>`],
      ['ما يبقى على جهازك', `<ul><li><b>جوازاتك:</b> الاسم، وكيف تحب أن تُنادى، واللغات، واختياراتك وكلماتك في كل قسم، وأرقام التواصل والملاحظات وتاريخ المراجعة، وإعداداتك (اللغة وحجم النص والمظهر).</li><li><b>صورة</b> إذا أضفتها. يصنع جوازي نسخة أصغر ويحذف التفاصيل المخفية مثل الموقع قبل حفظها.</li></ul><p>تُحفظ فقط في تخزين المتصفح على هذا الجهاز (التخزين المحلي وIndexedDB). لا يوجد حساب ولا تسجيل دخول، ولا تُرفع أبداً إلينا أو إلى أي جهة أخرى.</p>`],
      ['المعلومات الصحية اختيارية', `<p>لا يوجد حقل مطلوب غير الاسم. إذا كتبت حالة أو ملاحظات صحية فذلك باختيارك، ويذكّرك جوازي بأن تكتب فقط ما لا تمانع أن يقرأه شخص غريب.</p>`],
      ['ما يحمله رمز QR', `<p>يحمل رمز QR الجواز نفسه، مضغوطاً داخل الرابط بعد علامة # (أو نصاً فقط إذا اخترت ذلك). الهواتف والمتصفحات لا ترسل الجزء الذي بعد # إلى أي موقع، فلا يصل الجواز إلينا ولا إلى مزوّد الاستضافة عندما يمسح أحد البطاقة. الصورة لا تكون أبداً في رمز QR. ولا تُضاف أرقام التواصل والملاحظات والحالة إلى الرمز إلا إذا اخترتها عند الطباعة.</p>`],
      ['من يستطيع قراءة البطاقة', `<p>مثل أي بطاقة في المحفظة، كل من يحملها أو يمسحها يستطيع قراءة ما في رمز QR، فهو غير مقفل ولا مشفّر. ولا يمكن إيقاف البطاقة لاحقاً: إذا تغيّر شيء أو ضاعت البطاقة، اطبع بطاقة جديدة وتخلّص من القديمة.</p>`],
      ['ما يصل إلينا', `<p>لا شيء مما تضعه في الجواز. ليس لجوازي خادم خاص به، ويعمل التطبيق دون إنترنت بعد الزيارة الأولى. عندما تفتح أنت أو القارئ صفحة، يُنزّل المتصفح ملفاتها من موقعنا مثل أي صفحة ويب، وتتعامل Cloudflare وGitHub، مزوّدا الاستضافة لدينا، مع عنوان IP لتوصيل الصفحات وحمايتها. لا نحتفظ به. تستخدم صفحاتنا العامة، مثل صفحة تعريف جوازي، أداة Cloudflare Web Analytics لعدّ الزيارات دون ملفات تعريف الارتباط، وتُحمّل خطوطها من Google Fonts، فترى Google أيضاً عنوان IP. أما تطبيق جوازي وصفحة القراءة فيمنعان الاثنين، فلا يُعَدّ ولا يُرى شيء مما تكتبه. ولا نستخدم ملفات تعريف الارتباط ولا الإعلانات، ولا نبيع البيانات أبداً.</p>`],
      ['صفحة القراءة', `<p>الصفحة التي تُفتح من رمز الرابط تحتاج إلى إنترنت. تعرض الجواز ولا تحفظه: لا ملفات تعريف ارتباط، ولا تخزين محلي، ولا نسخة دون إنترنت، ولا قائمة بمن مُسحت بطاقته. لكن مثل أي صفحة، قد يحتفظ متصفح القارئ بالرابط في سجل التصفح، والجواز موجود داخل هذا الرابط، فيستطيع من يستخدم المتصفح نفسه لاحقاً أن يفتحه من السجل. ويمكن للموظفين الذين يمسحون البطاقات بهاتف مشترك حذفه من سجل المتصفح. أما رمز النص فقط فلا يفتح أي صفحة: يعرض الهاتف النص نفسه، وبعض تطبيقات الكاميرا تحتفظ بقائمة بما مسحته.</p>`],
      ['مدة الاحتفاظ وطريقة الحذف', `<p>تبقى جوازاتك على الجهاز حتى تحذفها. يمكنك حذف جواز واحد («حذف الجواز»)، أو كل شيء من الإعدادات («حذف كل شيء من هذا الجهاز»). ومسح بيانات هذا الموقع من متصفحك يحذفها أيضاً. البطاقات التي طبعتها تبقى صالحة، فأتلف ما لم تعد تريده منها.</p>`],
      ['الأطفال', `<p>يمكن لأحد الوالدين أو مقدّم الرعاية صنع جواز لطفل. لا يُطلب من الأطفال أي معلومات أبداً، ولا تحتاج إلى كتابة اسم الطفل الكامل.</p>`],
      ['ليس سجلاً طبياً', `<p>جوازي ليس سجلاً طبياً ولا بطاقة هوية ولا جهازاً طبياً. لم يعتمده أي مستشفى أو مدرسة أو جهة شرطة أو مطار، وقد يتبع الموظفون إجراءاتهم الخاصة.</p>`],
      ['حقوقك', `<p>لأننا لا نحتفظ بأي بيانات من جوازاتك، لا نستطيع الاطلاع عليها أو تعديلها أو حذفها نيابة عنك، فأنت وحدك تستطيع ذلك على جهازك. لأي سؤال آخر أو لتقديم شكوى، ${contact('ar', 'أرسل لنا طلب خصوصية')}، وسنرد خلال ${DAYS} يوماً. ويمكنك أيضاً تقديم شكوى إلى الجهة المختصة بحماية البيانات الشخصية في قطر.</p>`],
      ['التغييرات', `<p>إذا غيّرنا هذا الإشعار، نحدّث التاريخ أعلاه، ونعرض التغييرات المهمة داخل التطبيق.</p>`],
    ],
  },
  fr: {
    title: 'Confidentialité de Jawazi — Auress Labs', desc: 'Jawazi garde votre passeport « à propos de moi » et votre photo sur votre appareil. Le QR code le transporte après le # du lien, une partie que les téléphones n’envoient jamais à un site. Voici comment ça marche et comment tout supprimer.',
    h1: 'Politique de confidentialité de Jawazi', lead: 'Jawazi aide les personnes qui ne vous connaissent pas à comprendre comment communiquer avec vous. Votre passeport reste sur votre téléphone et sur les cartes que vous imprimez. Nous ne le recevons jamais.',
    body: [
      ['Qui sommes-nous', `<p>Jawazi est créé par ${WHO('fr')}, ${WHERE('fr')} (« nous »). Pour toute question de confidentialité, utilisez ${contact('fr', 'notre formulaire de contact')} et choisissez « Demande de confidentialité ».</p>`],
      ['Ce qui reste sur votre appareil', `<ul><li><b>Vos passeports :</b> le nom, comment vous aimez être appelé, les langues, vos choix et vos mots dans chaque partie, les contacts, les notes et la date de vérification, et vos réglages (langue, taille du texte, thème).</li><li><b>Une photo</b> si vous en ajoutez une. Jawazi en fait une copie plus petite et retire les détails cachés comme la position avant de l’enregistrer.</li></ul><p>Ils sont enregistrés uniquement dans le stockage de votre navigateur sur cet appareil (stockage local et IndexedDB). Il n’y a ni compte ni connexion. Ils ne sont jamais envoyés, ni à nous ni à personne.</p>`],
      ['Les informations de santé sont facultatives', `<p>Aucun champ n’est obligatoire à part le nom. Si vous écrivez une condition ou des notes de santé, c’est votre choix. Jawazi vous rappelle de n’écrire que ce qu’un inconnu peut lire.</p>`],
      ['Ce que contient le QR code', `<p>Le QR code contient le passeport lui-même, compressé dans le lien après le signe # (ou en texte seul, si vous le choisissez). Les téléphones et les navigateurs n’envoient jamais la partie après # à un site : le passeport n’arrive donc ni chez nous ni chez notre hébergeur quand quelqu’un scanne la carte. La photo n’est jamais dans le QR code. Les contacts, les notes et la condition restent hors du QR code sauf si vous les cochez à l’impression.</p>`],
      ['Qui peut lire une carte', `<p>Comme toute carte dans un portefeuille, quiconque la tient ou la scanne peut lire ce que contient le QR code. Il n’est ni verrouillé ni chiffré. Une carte ne peut pas être désactivée plus tard : si quelque chose change, ou si une carte est perdue, imprimez-en une nouvelle et jetez l’ancienne.</p>`],
      ['Ce que nous recevons', `<p>Rien de ce que vous mettez dans un passeport. Jawazi n’a pas de serveur à lui, et l’app fonctionne hors ligne après la première visite. Quand vous ou un lecteur ouvrez une page, le navigateur télécharge ses fichiers depuis notre site comme pour toute page web : Cloudflare et GitHub, nos hébergeurs, traitent l’adresse IP pour livrer et protéger les pages. Nous ne la conservons pas. Nos pages publiques, comme la page de présentation de Jawazi, utilisent Cloudflare Web Analytics pour compter les visites, sans cookie, et chargent leurs polices depuis Google Fonts : Google voit donc aussi l’adresse IP. L’app Jawazi et la page de lecture bloquent les deux, donc rien de ce que vous écrivez n’est compté ni vu. Nous n’utilisons ni cookie ni publicité, et nous ne vendons jamais de données.</p>`],
      ['La page de lecture', `<p>La page qui s’ouvre depuis un QR code lien a besoin d’internet. Elle affiche le passeport sans l’enregistrer : ni cookie, ni stockage local, ni copie hors ligne, ni liste des cartes scannées. Mais comme pour toute page, le navigateur du lecteur peut garder le lien dans son historique, et le passeport est dans ce lien : quelqu’un qui utilise ce navigateur plus tard pourrait le rouvrir depuis l’historique. Le personnel qui scanne des cartes sur un téléphone partagé peut l’effacer de l’historique. Le QR code texte seul n’ouvre aucune page : le téléphone affiche le texte lui-même, et certaines apps d’appareil photo gardent la liste de ce qu’elles ont scanné.</p>`],
      ['Combien de temps, et comment supprimer', `<p>Vos passeports restent sur l’appareil jusqu’à ce que vous les supprimiez. Vous pouvez supprimer un passeport (« Supprimer le passeport »), ou tout, dans les Réglages (« Tout effacer sur cet appareil »). Effacer les données de ce site dans votre navigateur les supprime aussi. Les cartes déjà imprimées continuent de fonctionner : détruisez celles dont vous ne voulez plus.</p>`],
      ['Enfants', `<p>Un parent ou un aidant peut créer un passeport pour un enfant. On ne demande jamais rien aux enfants. Inutile d’écrire le nom complet d’un enfant.</p>`],
      ['Pas un dossier médical', `<p>Jawazi n’est ni un dossier médical, ni une pièce d’identité, ni un dispositif médical. Aucun hôpital, aucune école, aucune police ni aucun aéroport ne l’a approuvé, et le personnel peut suivre ses propres procédures.</p>`],
      ['Vos droits', `<p>Comme nous ne détenons aucune donnée de vos passeports, nous ne pouvons pas les consulter, les modifier ou les supprimer pour vous : vous seul le pouvez, sur votre appareil. Pour toute autre question, ou pour vous plaindre, ${contact('fr', 'envoyez-nous une demande de confidentialité')}. Nous répondons sous ${DAYS} jours. Vous pouvez aussi vous plaindre auprès de l’autorité qatarie de protection des données personnelles.</p>`],
      ['Modifications', `<p>Si nous modifions cette politique, nous changeons la date ci-dessus. Les changements importants sont signalés dans l’app.</p>`],
    ],
  },
};

// ---- /privacy/waqti/ : the notice, one block per language (facts checked against solutions/accessibility/waqti/app/: no fetch, no accounts, no location request, localStorage + IndexedDB only; prayer times and the Hijri date are calculated on the device) ----
const WAQTI = {
  en: {
    title: 'Waqti privacy notice — Auress Labs', desc: 'Waqti keeps the family’s plan, photos and voice messages on the tablet only. Prayer times are calculated on the tablet. Here is what it keeps and how to delete it.',
    h1: 'Waqti privacy notice', lead: 'Waqti is a day clock that helps a person living with memory loss know the day and what is happening. Everything the family puts in it stays on the tablet. We never receive it.',
    body: [
      ['Who we are', `<p>Waqti is made by ${WHO('en')}, ${WHERE('en')} (“we”). To ask us anything about privacy, use ${contact('en', 'our contact form')} and choose “Privacy request”.</p>`],
      ['What stays on the tablet', `<ul><li><b>The plan:</b> what is happening today and on other days, when, and the words for a helper if you add them.</li><li><b>Photos</b> you add to the plan. Waqti makes a smaller copy and removes hidden details such as the location before it saves it.</li><li><b>Voice messages</b> the family records, and when they play.</li><li><b>Settings:</b> the language, the city and method for prayer times, the greeting name, the display choices, the “Did I pray?” ticks of the day, and the family PIN, saved only as a scrambled code (a hash).</li></ul><p>They are saved in this browser’s storage on the tablet (local storage and IndexedDB). They are not sent anywhere.</p>`],
      ['Prayer times and location', `<p>Waqti calculates the prayer times and the Hijri date on the tablet, from the city you choose (or the position you type in). It never asks for the tablet’s location and does not use the internet to do it.</p>`],
      ['Health information', `<p>Waqti does not ask about anyone’s health or diagnosis. Write only what helps the person through the day. Please do not use it for medicines and doses.</p>`],
      ['What we receive', `<p>Nothing that you put in Waqti. Waqti has no server of its own: after the first visit it works offline. When the tablet opens the app, the browser downloads its files from our website like any web page. Cloudflare, our host, handles the IP address to deliver and protect the pages. We do not use analytics, advertising or tracking in the app.</p>`],
      ['The microphone', `<p>The tablet asks for permission only when someone in the family taps “Record”. The recording stays on the tablet. Waqti never listens in the background.</p>`],
      ['How long, and how to delete', `<p>Everything stays on the tablet until you delete it. You can delete one item or one voice message in the family settings, or everything in “More” (“Delete everything on this tablet”). Clearing this website’s data in the browser also deletes it.</p>`],
      ['The person using the clock', `<p>The family sets up Waqti for a relative, with their best interests in mind. Please tell your relative, in a way they understand, that photos and voices of the family are on the tablet.</p>`],
      ['Not a medical device', `<p>Waqti helps a person know the day and what is happening. It is not a medical device, and it does not treat, slow or diagnose anything. No hospital, clinic or religious authority has endorsed it. Check prayer times with your local mosque.</p>`],
      ['Your rights', `<p>Because we hold no data from Waqti, we cannot see, change or delete it for you: only you can, on the tablet. For any other question, or to complain, ${contact('en', 'send us a privacy request')}. We will reply within ${DAYS} days. You can also complain to Qatar’s personal data protection authority.</p>`],
      ['Changes', `<p>If we change this notice, we update the date above. Important changes are shown in the app.</p>`],
    ],
  },
  ar: {
    title: 'إشعار الخصوصية في وقتي — Auress Labs', desc: 'يحفظ وقتي خطة العائلة وصورها ورسائلها الصوتية على الجهاز فقط، وتُحسب مواقيت الصلاة على الجهاز. هذا ما يحفظه، وهكذا تحذفه.',
    h1: 'إشعار الخصوصية في وقتي', lead: 'وقتي ساعة يوم تساعد من يعيش مع ضعف الذاكرة على معرفة اليوم وما يحدث فيه. كل ما تضعه العائلة فيه يبقى على الجهاز، ولا يصل إلينا أبداً.',
    body: [
      ['من نحن', `<p>يصنع وقتي ${WHO('ar')}، ${WHERE('ar')} («نحن»). لأي سؤال عن الخصوصية، استخدم ${contact('ar', 'نموذج التواصل')} واختر «طلب خصوصية».</p>`],
      ['ما يبقى على الجهاز', `<ul><li><b>الخطة:</b> ما يحدث اليوم وفي أيام أخرى، ومتى، والكلمات المكتوبة للعاملة إذا أضفتها.</li><li><b>الصور</b> التي تضيفها إلى الخطة. يصنع وقتي نسخة أصغر ويحذف التفاصيل المخفية مثل الموقع قبل حفظها.</li><li><b>الرسائل الصوتية</b> التي تسجّلها العائلة، ومواعيد تشغيلها.</li><li><b>الإعدادات:</b> اللغة، والمدينة وطريقة حساب مواقيت الصلاة، واسم التحية، وخيارات العرض، وعلامات «هل صلّيت؟» لليوم، ورمز العائلة محفوظاً فقط كرمز مشفّر لا يُقرأ (hash).</li></ul><p>تُحفظ في تخزين هذا المتصفح على الجهاز (التخزين المحلي وIndexedDB)، ولا تُرسل إلى أي مكان.</p>`],
      ['مواقيت الصلاة والموقع', `<p>يحسب وقتي مواقيت الصلاة والتاريخ الهجري على الجهاز من المدينة التي تختارها (أو الموقع الذي تكتبه). ولا يطلب موقع الجهاز أبداً، ولا يستخدم الإنترنت لذلك.</p>`],
      ['المعلومات الصحية', `<p>لا يسأل وقتي عن صحة أحد أو تشخيصه. اكتب فقط ما يساعد الشخص خلال يومه، ولا تستخدمه للأدوية والجرعات من فضلك.</p>`],
      ['ما يصل إلينا', `<p>لا شيء مما تضعه في وقتي. ليس لوقتي خادم خاص به، وبعد الزيارة الأولى يعمل دون إنترنت. عندما يفتح الجهاز التطبيق، يُنزّل المتصفح ملفاته من موقعنا مثل أي صفحة ويب، وتتعامل Cloudflare، مزوّد الاستضافة، مع عنوان IP لتوصيل الصفحات وحمايتها. لا نستخدم في التطبيق أي تحليلات أو إعلانات أو تتبّع.</p>`],
      ['الميكروفون', `<p>يطلب الجهاز الإذن فقط عندما يضغط أحد أفراد العائلة «سجّل». يبقى التسجيل على الجهاز، ولا يستمع وقتي في الخلفية أبداً.</p>`],
      ['مدة الاحتفاظ وطريقة الحذف', `<p>يبقى كل شيء على الجهاز حتى تحذفه. يمكنك حذف أمر واحد أو رسالة صوتية واحدة من إعدادات العائلة، أو كل شيء من «المزيد» («احذف كل شيء من هذا الجهاز»). ومسح بيانات هذا الموقع من المتصفح يحذفها أيضاً.</p>`],
      ['الشخص الذي يستخدم الساعة', `<p>تُعدّ العائلة وقتي لقريبها، مع مراعاة مصلحته. أخبروا قريبكم، بطريقة يفهمها، أن صور العائلة وأصواتها موجودة على الجهاز.</p>`],
      ['ليس جهازاً طبياً', `<p>يساعد وقتي الشخص على معرفة اليوم وما يحدث فيه. ليس جهازاً طبياً، ولا يعالج ولا يبطئ ولا يشخّص أي شيء. لم يعتمده أي مستشفى أو عيادة أو جهة دينية. تأكد من مواقيت الصلاة مع مسجدك.</p>`],
      ['حقوقك', `<p>لأننا لا نحتفظ بأي بيانات من وقتي، لا نستطيع الاطلاع عليها أو تعديلها أو حذفها نيابة عنك، فأنت وحدك تستطيع ذلك على الجهاز. لأي سؤال آخر أو لتقديم شكوى، ${contact('ar', 'أرسل لنا طلب خصوصية')}، وسنرد خلال ${DAYS} يوماً. ويمكنك أيضاً تقديم شكوى إلى الجهة المختصة بحماية البيانات الشخصية في قطر.</p>`],
      ['التغييرات', `<p>إذا غيّرنا هذا الإشعار، نحدّث التاريخ أعلاه، ونعرض التغييرات المهمة داخل التطبيق.</p>`],
    ],
  },
  fr: {
    title: 'Confidentialité de Waqti — Auress Labs', desc: 'Waqti garde le programme, les photos et les messages vocaux de la famille sur la tablette seulement. Les horaires de prière sont calculés sur la tablette. Voici ce qu’il garde et comment tout supprimer.',
    h1: 'Politique de confidentialité de Waqti', lead: 'Waqti est une horloge du jour qui aide une personne vivant avec des troubles de la mémoire à savoir quel jour on est et ce qui se passe. Tout ce que la famille y met reste sur la tablette. Nous ne le recevons jamais.',
    body: [
      ['Qui sommes-nous', `<p>Waqti est créé par ${WHO('fr')}, ${WHERE('fr')} (« nous »). Pour toute question de confidentialité, utilisez ${contact('fr', 'notre formulaire de contact')} et choisissez « Demande de confidentialité ».</p>`],
      ['Ce qui reste sur la tablette', `<ul><li><b>Le programme :</b> ce qui se passe aujourd’hui et les autres jours, quand, et les mots pour l’aide à domicile si vous les ajoutez.</li><li><b>Les photos</b> ajoutées au programme. Waqti en fait une copie plus petite et retire les détails cachés comme le lieu avant de l’enregistrer.</li><li><b>Les messages vocaux</b> enregistrés par la famille, et quand ils sont joués.</li><li><b>Les réglages :</b> la langue, la ville et la méthode des horaires de prière, le nom pour le bonjour, l’affichage, les coches « Ai-je prié ? » du jour, et le code de la famille, gardé seulement sous forme brouillée (un hachage).</li></ul><p>Ils sont enregistrés dans le stockage de ce navigateur sur la tablette (stockage local et IndexedDB). Ils ne sont envoyés nulle part.</p>`],
      ['Horaires de prière et position', `<p>Waqti calcule les horaires de prière et la date de l’hégire sur la tablette, à partir de la ville choisie (ou de la position saisie). Il ne demande jamais la position de la tablette et n’utilise pas internet pour cela.</p>`],
      ['Informations de santé', `<p>Waqti ne demande rien sur la santé ou le diagnostic de quiconque. N’écrivez que ce qui aide la personne dans sa journée. Merci de ne pas l’utiliser pour les médicaments et les doses.</p>`],
      ['Ce que nous recevons', `<p>Rien de ce que vous mettez dans Waqti. Waqti n’a pas de serveur à lui : après la première visite, il fonctionne hors ligne. Quand la tablette ouvre l’app, le navigateur télécharge ses fichiers depuis notre site comme pour toute page web. Cloudflare, notre hébergeur, traite l’adresse IP pour livrer et protéger les pages. L’app n’utilise ni statistiques, ni publicité, ni pistage.</p>`],
      ['Le micro', `<p>La tablette demande l’autorisation seulement quand un proche touche « Enregistrer ». L’enregistrement reste sur la tablette. Waqti n’écoute jamais en arrière-plan.</p>`],
      ['Combien de temps, et comment supprimer', `<p>Tout reste sur la tablette jusqu’à ce que vous le supprimiez. Vous pouvez supprimer un élément ou un message vocal dans les réglages de la famille, ou tout dans « Plus » (« Tout effacer sur cette tablette »). Effacer les données de ce site dans le navigateur les supprime aussi.</p>`],
      ['La personne qui utilise l’horloge', `<p>La famille configure Waqti pour un proche, dans son intérêt. Dites à votre proche, d’une façon qu’il comprend, que des photos et des voix de la famille sont sur la tablette.</p>`],
      ['Pas un dispositif médical', `<p>Waqti aide une personne à savoir quel jour on est et ce qui se passe. Ce n’est pas un dispositif médical : il ne soigne, ne ralentit ni ne diagnostique rien. Aucun hôpital, aucune clinique ni aucune autorité religieuse ne l’a approuvé. Vérifiez les horaires de prière auprès de votre mosquée.</p>`],
      ['Vos droits', `<p>Comme nous ne détenons aucune donnée de Waqti, nous ne pouvons pas la consulter, la modifier ou la supprimer pour vous : vous seul le pouvez, sur la tablette. Pour toute autre question, ou pour vous plaindre, ${contact('fr', 'envoyez-nous une demande de confidentialité')}. Nous répondons sous ${DAYS} jours. Vous pouvez aussi vous plaindre auprès de l’autorité qatarie de protection des données personnelles.</p>`],
      ['Modifications', `<p>Si nous modifions cette politique, nous changeons la date ci-dessus. Les changements importants sont signalés dans l’app.</p>`],
    ],
  },
};

// ---- /privacy/ : the short index ----
// ---- /privacy/wirdna/ : the notice, one block per language (facts checked against solutions/faith/wirdna/core.js: WD.snapshot, and app/app.js: 'wirdna.v1') ----
// Wirdna has no server. Joining a khatma can say something about a person's faith (sensitive data), so the notice says plainly what the link carries.
const WIRDNA = {
  en: {
    title: 'Wirdna privacy notice — Auress Labs', desc: 'Wirdna keeps your khatma on your phone. Here is exactly what the board link carries, who can see it, and your rights.',
    h1: 'Wirdna privacy notice', lead: 'Wirdna has no account and no server. Your khatma stays on your phone. The only thing that leaves it is what you choose to send.',
    body: [
      ['Who we are', `<p>Wirdna is made by ${WHO('en')}, ${WHERE('en')} (“we”). To reach us, use ${contact('en', 'our contact form')} and choose “Privacy request”.</p>`],
      ['What stays on your phone', `<p>The khatma title, the line about who it is for, the names you add, any WhatsApp numbers, who has which part, what is done, your reading plan and your settings are saved only in your own browser. They are never sent to us. The WhatsApp messages, the picture, the QR code, the calendar file and the backup file are all made on your phone.</p>`],
      ['What the board link carries', `<p>When you share the board, Wirdna packs it into the link itself, after the # sign. The link holds only what you typed: the title, the line about who it is for, the target date, the first names of the people who have a part, which part each one has and which parts are done. It <b>never</b> holds phone numbers. The part after the # is not sent to any server when someone opens the link, so we do not receive it.</p>`],
      ['Who can see it', `<p>Anyone who has the board link can see what it holds. Send it only to your group. If someone should no longer see it, start a new round or change the names, and share the new link: the old link keeps showing the board as it was when you shared it.</p>`],
      ['Faith is a sensitive matter', `<p>Taking part in a khatma can say something about a person’s faith. Please ask people before you add their name, and use a nickname if they prefer. Wirdna does not need surnames.</p>`],
      ['What we receive', `<p>Like any web page, Cloudflare and GitHub, our hosts, handle your IP address to deliver and protect the pages. We do not keep it. Our public pages, such as the Wirdna product page, use Cloudflare Web Analytics to count visits, without cookies. The Wirdna app and the board link block it, so nothing you type is counted or seen. We use no cookies or advertising, and we never sell data.</p>`],
      ['Links to quran.com', `<p>Each part opens on quran.com, a separate website with its own privacy policy. Wirdna does not host the Quran text.</p>`],
      ['Your rights', `<p>Your data is on your phone, so you can change or delete it at any time: in Wirdna, open “About and data”, then “Delete everything on this phone”. If your name is on someone’s board, ask the organiser to remove it. You can also ${contact('en', 'send us a privacy request')}. We will reply within ${DAYS} days. If you are not satisfied, you can complain to Qatar’s personal data protection authority.</p>`],
      ['Changes', `<p>If we change this notice, we update the date above.</p>`],
    ],
  },
  ar: {
    title: 'إشعار الخصوصية في وِردنا — Auress Labs', desc: 'يحفظ وِردنا ختمتك على هاتفك. هذا بالضبط ما يحمله رابط اللوحة، ومن يستطيع رؤيته، وما حقوقك.',
    h1: 'إشعار الخصوصية في وِردنا', lead: 'وِردنا بلا حساب وبلا خادم. ختمتك تبقى على هاتفك، ولا يخرج منه إلا ما تختار أنت إرساله.',
    body: [
      ['من نحن', `<p>يصنع وِردنا ${WHO('ar')}، ${WHERE('ar')} («نحن»). للتواصل معنا، استخدم ${contact('ar', 'نموذج التواصل')} واختر «طلب خصوصية».</p>`],
      ['ما يبقى على هاتفك', `<p>عنوان الختمة، والسطر الذي يذكر لمن هي، والأسماء التي تضيفها، وأي أرقام واتساب، ومن أخذ أي جزء، وما اكتمل، وخطة قراءتك، وإعداداتك، كلها تُحفظ في متصفحك فقط ولا تُرسل إلينا أبداً. وتُصنع رسائل واتساب والصورة ورمز QR وملف التقويم وملف النسخة الاحتياطية كلها على هاتفك.</p>`],
      ['ما يحمله رابط اللوحة', `<p>عندما تشارك اللوحة، يضعها وِردنا داخل الرابط نفسه بعد علامة #. ويحمل الرابط ما كتبته أنت فقط: العنوان، والسطر الذي يذكر لمن هي الختمة، والتاريخ المستهدف، والأسماء الأولى لمن لديهم أجزاء، وأي جزء مع كل واحد، وما اكتمل من الأجزاء. ولا يحمل أرقام الهواتف <b>أبداً</b>. والجزء الذي بعد علامة # لا يُرسل إلى أي خادم عند فتح الرابط، فلا يصلنا.</p>`],
      ['من يستطيع رؤيتها', `<p>كل من لديه رابط اللوحة يستطيع رؤية ما فيه، فأرسله إلى مجموعتك فقط. وإن أردت ألا يراها أحد بعد الآن، فابدأ جولة جديدة أو غيّر الأسماء وشارك الرابط الجديد: الرابط القديم يبقى يعرض اللوحة كما كانت وقت مشاركتها.</p>`],
      ['الإيمان أمر حساس', `<p>المشاركة في ختمة قد تكشف شيئاً عن إيمان الشخص. فاستأذن الناس قبل إضافة أسمائهم، واستخدم اسماً مختصراً إن فضّلوا ذلك. ولا يحتاج وِردنا إلى أسماء العائلة.</p>`],
      ['ما يصلنا', `<p>كأي صفحة ويب، تتعامل Cloudflare وGitHub، مزوّدا الاستضافة لدينا، مع عنوان IP الخاص بك لتوصيل الصفحات وحمايتها. لا نحتفظ به. تستخدم صفحاتنا العامة، مثل صفحة تعريف وِردنا، أداة Cloudflare Web Analytics لعدّ الزيارات دون ملفات تعريف الارتباط. أما تطبيق وِردنا ورابط اللوحة فيمنعانها، فلا يُعَدّ ولا يُرى شيء مما تكتبه. ولا نستخدم ملفات تعريف الارتباط ولا الإعلانات، ولا نبيع البيانات أبداً.</p>`],
      ['روابط quran.com', `<p>يُفتح كل جزء على quran.com، وهو موقع مستقل له سياسة خصوصية خاصة به. ولا يستضيف وِردنا نص القرآن.</p>`],
      ['حقوقك', `<p>بياناتك على هاتفك، فتستطيع تعديلها أو حذفها في أي وقت: في وِردنا افتح «حول التطبيق والبيانات» ثم «احذف كل شيء من هذا الهاتف». وإن كان اسمك في لوحة أحدهم، فاطلب من المنظّم إزالته. ويمكنك أيضاً ${contact('ar', 'إرسال طلب خصوصية إلينا')}، وسنرد خلال ${DAYS} يوماً. وإن لم تكن راضياً، يمكنك تقديم شكوى إلى الجهة المختصة بحماية البيانات الشخصية في قطر.</p>`],
      ['التغييرات', `<p>إذا غيّرنا هذا الإشعار، نحدّث التاريخ أعلاه.</p>`],
    ],
  },
  fr: {
    title: 'Confidentialité de Wirdna — Auress Labs', desc: 'Wirdna garde votre khatma sur votre téléphone. Voici exactement ce que contient le lien du tableau, qui peut le voir, et vos droits.',
    h1: 'Politique de confidentialité de Wirdna', lead: 'Wirdna n’a ni compte ni serveur. Votre khatma reste sur votre téléphone. Seul ce que vous choisissez d’envoyer en sort.',
    body: [
      ['Qui sommes-nous', `<p>Wirdna est conçue par ${WHO('fr')}, ${WHERE('fr')} (« nous »). Pour nous joindre, utilisez ${contact('fr', 'notre formulaire de contact')} et choisissez « Demande de confidentialité ».</p>`],
      ['Ce qui reste sur votre téléphone', `<p>Le titre de la khatma, la ligne qui dit pour qui elle est, les noms que vous ajoutez, les éventuels numéros WhatsApp, qui a quelle partie, ce qui est terminé, votre plan de lecture et vos réglages sont enregistrés uniquement dans votre navigateur. Ils ne nous sont jamais envoyés. Les messages WhatsApp, l’image, le code QR, le fichier d’agenda et la sauvegarde sont tous créés sur votre téléphone.</p>`],
      ['Ce que contient le lien du tableau', `<p>Quand vous partagez le tableau, Wirdna le place dans le lien lui-même, après le signe #. Le lien contient uniquement ce que vous avez saisi : le titre, la ligne qui dit pour qui elle est, la date visée, les prénoms des personnes qui ont une partie, la partie de chacun et les parties terminées. Il ne contient <b>jamais</b> de numéro de téléphone. La partie après le # n’est envoyée à aucun serveur quand on ouvre le lien : nous ne la recevons pas.</p>`],
      ['Qui peut le voir', `<p>Toute personne qui a le lien du tableau peut voir ce qu’il contient. Envoyez-le seulement à votre groupe. Si quelqu’un ne doit plus le voir, commencez un nouveau tour ou changez les noms, puis partagez le nouveau lien : l’ancien lien montre toujours le tableau tel qu’il était au moment du partage.</p>`],
      ['La foi est un sujet sensible', `<p>Participer à une khatma peut dire quelque chose de la foi d’une personne. Demandez l’accord des personnes avant d’ajouter leur nom, et utilisez un surnom si elles le préfèrent. Wirdna n’a pas besoin des noms de famille.</p>`],
      ['Ce que nous recevons', `<p>Comme pour toute page web, Cloudflare et GitHub, nos hébergeurs, traitent votre adresse IP pour livrer et protéger les pages. Nous ne la gardons pas. Nos pages publiques, comme la page de présentation de Wirdna, utilisent Cloudflare Web Analytics pour compter les visites, sans cookies. L’app Wirdna et le lien du tableau le bloquent : rien de ce que vous saisissez n’est compté ni vu. Nous n’utilisons ni cookies ni publicité, et nous ne vendons jamais de données.</p>`],
      ['Liens vers quran.com', `<p>Chaque partie s’ouvre sur quran.com, un site distinct qui a sa propre politique de confidentialité. Wirdna n’héberge pas le texte du Coran.</p>`],
      ['Vos droits', `<p>Vos données sont sur votre téléphone : vous pouvez les modifier ou les supprimer à tout moment. Dans Wirdna, ouvrez « À propos et données », puis « Tout supprimer de ce téléphone ». Si votre nom figure sur le tableau de quelqu’un, demandez à l’organisateur de le retirer. Vous pouvez aussi ${contact('fr', 'nous envoyer une demande de confidentialité')}. Nous répondons sous ${DAYS} jours. Si la réponse ne vous satisfait pas, vous pouvez vous plaindre auprès de l’autorité qatarienne de protection des données personnelles.</p>`],
      ['Modifications', `<p>Si nous modifions cette politique, nous changeons la date ci-dessus.</p>`],
    ],
  },
};

const INDEX = {
  en: {
    title: 'Privacy — Auress Labs', desc: 'How Auress Labs apps treat your data, and how to ask about it.', h1: 'Privacy', lead: 'Our apps collect as little as they can, never show ads and never sell data. Each app that keeps personal data has its own notice.',
    body: [
      ['Notices', `<ul class="pl"><li><a href="/privacy/lammah/">Lammah privacy notice</a></li><li><a href="/privacy/nawbah/">Nawbah privacy notice</a></li><li><a href="/privacy/wirdna/">Wirdna privacy notice</a></li><li><a href="https://beenatna.pplx.app/privacy.html">Beenatna privacy policy</a></li><li><a href="/privacy/qissati/">Qissati privacy notice</a></li><li><a href="/privacy/jawazi/">Jawazi privacy notice</a></li><li><a href="/privacy/waqti/">Waqti privacy notice</a></li></ul>`],
      ['Who runs the apps', `<p>${WHO('en')}, ${WHERE('en')}.</p>`],
      ['Ask about your data', `<p>To see, correct or delete your data, or to complain, ${contact('en', 'send us a privacy request')}. We will reply within ${DAYS} days.</p>`],
    ],
  },
  ar: {
    title: 'الخصوصية — Auress Labs', desc: 'كيف تتعامل تطبيقات Auress Labs مع بياناتك، وكيف تسأل عنها.', h1: 'الخصوصية', lead: 'تجمع تطبيقاتنا أقل ما يمكن، ولا تعرض إعلانات، ولا تبيع البيانات أبداً. ولكل تطبيق يحفظ بيانات شخصية إشعاره الخاص.',
    body: [
      ['الإشعارات', `<ul class="pl"><li><a href="/privacy/lammah/?lang=ar">إشعار الخصوصية في لمّة</a></li><li><a href="/privacy/nawbah/?lang=ar">إشعار الخصوصية في نوبة</a></li><li><a href="/privacy/wirdna/?lang=ar">إشعار الخصوصية في وِردنا</a></li><li><a href="https://beenatna.pplx.app/privacy.html">سياسة الخصوصية في Beenatna</a></li><li><a href="/privacy/qissati/?lang=ar">إشعار الخصوصية في قصّتي</a></li><li><a href="/privacy/jawazi/?lang=ar">إشعار الخصوصية في جوازي</a></li><li><a href="/privacy/waqti/?lang=ar">إشعار الخصوصية في وقتي</a></li></ul>`],
      ['من يدير التطبيقات', `<p>${WHO('ar')}، ${WHERE('ar')}.</p>`],
      ['اسأل عن بياناتك', `<p>للاطلاع على بياناتك أو تصحيحها أو حذفها، أو لتقديم شكوى، ${contact('ar', 'أرسل لنا طلب خصوصية')}. وسنرد خلال ${DAYS} يوماً.</p>`],
    ],
  },
  fr: {
    title: 'Confidentialité — Auress Labs', desc: 'Comment les apps d’Auress Labs traitent vos données, et comment nous interroger.', h1: 'Confidentialité', lead: 'Nos apps collectent le moins possible, n’affichent pas de publicité et ne vendent jamais de données. Chaque app qui garde des données personnelles a sa propre politique.',
    body: [
      ['Politiques', `<ul class="pl"><li><a href="/privacy/lammah/?lang=fr">Politique de confidentialité de Lammah</a></li><li><a href="/privacy/nawbah/?lang=fr">Politique de confidentialité de Nawbah</a></li><li><a href="/privacy/wirdna/?lang=fr">Politique de confidentialité de Wirdna</a></li><li><a href="https://beenatna.pplx.app/privacy.html">Politique de confidentialité de Beenatna</a></li><li><a href="/privacy/qissati/?lang=fr">Politique de confidentialité de Qissati</a></li><li><a href="/privacy/jawazi/?lang=fr">Politique de confidentialité de Jawazi</a></li><li><a href="/privacy/waqti/?lang=fr">Politique de confidentialité de Waqti</a></li></ul>`],
      ['Qui gère les apps', `<p>${WHO('fr')}, ${WHERE('fr')}.</p>`],
      ['Vos données', `<p>Pour consulter, corriger ou supprimer vos données, ou pour vous plaindre, ${contact('fr', 'envoyez-nous une demande de confidentialité')}. Nous répondons sous ${DAYS} jours.</p>`],
    ],
  },
};

function page(slug, crumbs, P, dk) {
  const showDate = !!dk;
  const url = ORIGIN + '/' + slug, en = P.en;
  const art = (l) => `<article class="pv" lang="${l}" dir="${l === 'ar' ? 'rtl' : 'ltr'}" data-l="${l}"${l === 'en' ? '' : ' hidden'}>
<h1>${esc(P[l].h1)}</h1><p class="lead2">${esc(P[l].lead)}</p>${showDate ? `<p class="upd">${UI[l].updated}: <time datetime="${C[dk]}">${date(l, dk)}</time></p>` : ''}
${P[l].body.map(([h, b]) => `<h2>${esc(h)}</h2>${b}`).join('\n')}
</article>`;
  const D = {}; for (const l of ['ar', 'fr']) D[l] = Object.assign({ title: P[l].title, desc: P[l].desc }, UI[l]);
  const ld = { '@context': 'https://schema.org', '@type': 'WebPage', name: en.h1, url, inLanguage: ['en', 'ar', 'fr'], publisher: { '@type': 'Organization', name: 'Auress Labs', url: ORIGIN + '/' }, ...(showDate ? { dateModified: C[dk] } : {}) };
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
document.querySelectorAll('a[href^="/privacy/"],a[href^="/solutions/accessibility/"],a[href^="/solutions/family/"],a[href^="/solutions/communities/"],a[href^="/solutions/productivity/"],a[href^="/solutions/faith/"]').forEach(a=>{if(a.closest('article.pv'))return;const u=new URL(a.href);if(l!=='en'){u.searchParams.set('lang',l);a.href=u.pathname+u.search+u.hash}});
if(!hasL(l))return;const d=Object.assign({},N[l],D[l]);ML.o=d.xOpen;ML.c=d.xClose;bg.setAttribute('aria-label',d.xOpen);
document.querySelectorAll('[data-ta]').forEach(e=>{const p=e.dataset.ta.split(':'),v=d[p[1]];if(v!=null)e.setAttribute(p[0],v)});document.documentElement.lang=l;if(l==='ar')document.documentElement.dir='rtl';document.title=d.title;
const md=document.querySelector('meta[name=description]');if(md)md.setAttribute('content',d.desc);
document.querySelectorAll('[data-t]').forEach(e=>{const v=d[e.dataset.t];if(v!=null)e.textContent=v});
})();
</script></body></html>
`;
}

const out = (rel, html) => { const f = path.join(ROOT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); console.log('wrote', rel, html.length, 'bytes'); };
out('privacy/index.html', page('privacy/', '<span data-t="privacy">Privacy</span>', INDEX, ''));
out('privacy/lammah/index.html', page('privacy/lammah/', '<a href="/privacy/" data-t="privacy">Privacy</a> / <span data-t="xLam">Lammah</span>', LAMMAH, 'lammah_updated'));
out('privacy/nawbah/index.html', page('privacy/nawbah/', '<a href="/privacy/" data-t="privacy">Privacy</a> / <span data-t="xNaw">Nawbah</span>', NAWBAH, 'nawbah_updated'));
out('privacy/wirdna/index.html', page('privacy/wirdna/', '<a href="/privacy/" data-t="privacy">Privacy</a> / <span data-t="xWird">Wirdna</span>', WIRDNA, 'wirdna_updated'));
out('privacy/qissati/index.html', page('privacy/qissati/', '<a href="/privacy/" data-t="privacy">Privacy</a> / <span data-t="xQis">Qissati</span>', QISSATI, 'qissati_updated'));
out('privacy/jawazi/index.html', page('privacy/jawazi/', '<a href="/privacy/" data-t="privacy">Privacy</a> / <span data-t="xJaw">Jawazi</span>', JAWAZI, 'jawazi_updated'));
out('privacy/waqti/index.html', page('privacy/waqti/', '<a href="/privacy/" data-t="privacy">Privacy</a> / <span data-t="xWaq">Waqti</span>', WAQTI, 'waqti_updated'));
