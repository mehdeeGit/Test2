#!/usr/bin/env python3
# Builds /solutions/family/awraqi/ (product page) from the Daftar Bayti page shell, so the header, footer, menu script and N
# dictionaries stay identical to the rest of the site, and adds the Awraqi card to the family hub. Idempotent. No prices.
# Usage: gen_page.py <site-root> [shots-dir]   (with a shots dir, the three .webp pictures are remade from app screenshots)
import json, re, sys, os, html
R = sys.argv[1]; SH = sys.argv[2] if len(sys.argv) > 2 else None; HERE = os.path.dirname(os.path.abspath(__file__))
IC = json.load(open(os.path.join(HERE, 'icons.json')))
DB = R + '/solutions/family/daftar-bayti/index.html'; src = open(DB, encoding='utf-8').read()
# the phone pictures in the hero must never be wider than the screen (Daftar Bayti and Awraqi share this page shell)
PHFIX = '.ph{max-width:100%}.ph img{max-width:100%;height:auto}'
if PHFIX not in src: src = src.replace('</style>', PHFIX + '\n</style>', 1); open(DB, 'w', encoding='utf-8').write(src)
assert ':root{--acc:#9A3412;--acc2:#FDBA74}' in src and 'xAwrS' in src, 'run _studio/family-menu-add.mjs first'
head_end = src.index('<section class="hero">'); main_end = src.index('</main>')
foot = src[main_end:]; D_start = foot.index('const D='); D_end = foot.index('};\n// header menu') + 2
tail = foot[D_end:]; foot_html = foot[:D_start]
URL = 'https://auresslabs.com/solutions/family/awraqi/'
ic = lambda n: IC[n].replace('class="ic "', 'class="ic"').replace('width="24" height="24"', 'width="28" height="28"')

EN = {
 'title': 'Awraqi — your papers, encrypted on your phone, and every Algerian procedure from abroad, by Auress Labs',
 'desc': 'A private safe for Algerians abroad: the camera reads your passport, Awraqi reminds you before it expires, scans clean PDFs and guides you through consular procedures, each step linked to its official source. Arabic, French, English.',
 'kick': 'Solutions · Family and home · Awraqi', 'h1': 'Every paper. One private safe. <em>Every procedure, with its source.</em>',
 'l1': 'For Algerians abroad and their families. Awraqi reads your passport with the camera, reminds you well before anything expires, turns your phone into a clean PDF scanner and walks you through consular procedures, each step linked to the official page it comes from. Your papers never leave your phone.',
 'open': 'Open Awraqi', 'howB': 'How it works', 'free': 'Free · No account · Encrypted on your phone · Works offline · العربية, Français, English',
 'a1': 'Awraqi in Arabic on a phone: the expiry radar and the wallet with a passport, an ID card, a residence card and a visa (sample papers)',
 'a2': 'The passport renewal guide in English, in dark mode: each step names the consulate that published it',
 'a3': 'Awraqi on a computer, in French: the expiry radar and the paper cards',
 'howK': 'How it works', 'howH': 'Two minutes to add a passport, <em>no more surprises at the counter.</em>',
 's1h': 'Point the camera at the code', 's1p': 'The two lines at the bottom of your passport or ID card are read on your phone. Every check digit is verified, and the picture is wiped at once.',
 's2h': 'Get reminded in time', 's2p': 'The expiry radar shows what is due. One tap puts the reminders in Google Calendar, Outlook or your phone’s calendar, with alarms.',
 's3h': 'Follow the right procedure', 's3p': 'Step by step, with the documents to bring, what differs between consulates, and a link to the official page for every rule.',
 'capK': 'What it does', 'capH': 'A premium papers app, <em>built for the consulate queue.</em>',
 'c1h': 'Reads your passport', 'c1p': 'The machine-readable code of passports, ID cards and visas, read by the camera on your phone, checked digit by digit.',
 'c2h': 'A scanner in your pocket', 'c2p': 'Finds the page edges, straightens it, makes it crisp in black and white, and builds one PDF named the way consulates like.',
 'c3h': 'An encrypted safe', 'c3p': 'AES-256 encryption on the phone, opened by your passphrase or your face or fingerprint. Locks itself. Encrypted backups.',
 'c4h': 'Expiry radar', 'c4p': 'Passports, CNIBE, residence cards, visas and licences for the whole family, with reminders months before the date.',
 'c5h': '10 procedures, with sources', 'c5p': 'Passport, CNIBE, registration, procuration, legalisation, 12S, criminal record, marriage, national service, CCR.',
 'c6h': 'Apostille or legalisation?', 'c6p': 'Algeria joined the Apostille Convention, in force on 9 July 2026. Two questions tell you which stamp your paper needs.',
 'c7h': 'Procuration, ready to sign', 'c7p': 'A one-page draft in one language with no empty field, filled from your passport, checked against the published rules.',
 'c8h': 'Consulates on a map', 'c8p': 'Embassies and consulates in the Gulf and France, with official addresses, phone, email, directions and “near me”.',
 'c9h': 'Gmail, Outlook, WhatsApp', 'c9p': 'Write to your consulate in Arabic or French, or share a checklist: drafts open in your own app, and you send them.',
 'rK': 'Rules we track', 'rH': 'Checked against official pages, <em>with the date.</em>',
 'r1h': 'Apostille from 9 July 2026', 'r1p': 'Algeria’s accession to the Hague Apostille Convention enters into force on 9 July 2026. Some countries objected, and several Gulf states are not parties: Awraqi shows which.',
 'r2h': 'Remote passport renewal', 'r2p': 'Since June 2026, the Interior Ministry has run an online service to renew a biometric passport from abroad. Awraqi says where it has been announced and what to check first.',
 'r3h': 'Each consulate, its own list', 'r3p': 'Doha, Paris and Kuwait do not publish the same requirements. Awraqi names the post behind every step and marks the rest « à vérifier auprès du consulat ».',
 'src': 'Source', 'hK': 'Honest by design', 'hH': 'Private, <em>and clear about what it is not.</em>',
 'h1h': 'Your papers never leave your phone', 'h1p': 'No account, no server, no tracking in the app. The safe is encrypted on your phone, and we could not read it even if we wanted to.',
 'h2h': 'Not a government app', 'h2p': 'Awraqi is not a State service and does not speak for any consulate. It shows no official emblem. It never files anything for you.',
 'h3h': 'Never an invented rule', 'h3p': 'Every requirement links to its official page with the date we checked it. Where pages disagree or stay silent, Awraqi says so.',
 'qK': 'Questions', 'qH': 'Good to know.',
 'q1': 'Is Awraqi free?', 'a1x': 'Yes. The app is free, with no ads and no account. If you want a person to check your dossier before your appointment, that is a separate service, with the price given on request.',
 'q2': 'Is it safe to keep my passport details in it?', 'a2x': 'They are encrypted on your phone with AES-256, with a key only your passphrase or passkey can unlock. We never receive them. Keep an encrypted backup, because a forgotten passphrase cannot be recovered.',
 'q3': 'Does it book appointments or send my file to the consulate?', 'a3x': 'No. It prepares you: checklists, a clean PDF, a procuration draft and email or WhatsApp drafts that you send yourself.',
 'q4': 'Which consulates does it cover?', 'a4x': 'The guides draw on the published pages of the embassy in Doha, the consulate general in Paris and other posts, with Gulf and French missions on the map. Rules differ between consulates, so Awraqi always names its source.',
 'q5': 'Does the camera reading work offline?', 'a5x': 'Yes, after the first time. The reading engine is downloaded once from our site (about 7 MB) and then works without a connection.',
 'q6': 'Can my family use it?', 'a6x': 'Yes. Add papers for your spouse, children or parents and see them grouped by person on the radar.',
 'ctaH': 'Appointment coming up?', 'ctaP': 'Ask a person at Auress Labs to check your list of documents on WhatsApp before you go. Price on request.', 'ctaB': 'Request a dossier check',
 'xPrivN': 'Privacy notice',
}
AR = {
 'title': 'أوراقي — أوراقك مشفّرة على هاتفك، وكل إجراء جزائري من الخارج، من Auress Labs',
 'desc': 'خزنة خاصة للجزائريين في الخارج: تقرأ الكاميرا جواز سفرك، ويذكّرك أوراقي قبل انتهائه، ويمسح ملفات PDF نظيفة، ويرافقك في الإجراءات القنصلية، وكل خطوة مرتبطة بمصدرها الرسمي. بالعربية والفرنسية والإنجليزية.',
 'kick': 'الحلول · العائلة والبيت · أوراقي', 'h1': 'كل أوراقك. خزنة خاصة واحدة. <em>وكل إجراء بمصدره.</em>',
 'l1': 'للجزائريين في الخارج وعائلاتهم. يقرأ أوراقي جواز سفرك بالكاميرا، ويذكّرك قبل انتهاء أي وثيقة بوقت كافٍ، ويحوّل هاتفك إلى ماسح PDF نظيف، ويرافقك في الإجراءات القنصلية، وكل خطوة مرتبطة بالصفحة الرسمية التي جاءت منها. أوراقك لا تغادر هاتفك.',
 'open': 'افتح أوراقي', 'howB': 'طريقة العمل', 'free': 'مجاني · بلا حساب · مشفّر على هاتفك · يعمل دون إنترنت · العربية وFrançais وEnglish',
 'a1': 'أوراقي بالعربية على هاتف: رادار الصلاحية والمحفظة فيها جواز سفر وبطاقة تعريف وبطاقة إقامة وتأشيرة (أوراق نموذجية)',
 'a2': 'دليل تجديد جواز السفر بالإنجليزية في الوضع الداكن: كل خطوة تذكر القنصلية التي نشرتها',
 'a3': 'أوراقي على حاسوب بالفرنسية: رادار الصلاحية وبطاقات الأوراق',
 'howK': 'طريقة العمل', 'howH': 'دقيقتان لإضافة جواز سفر، <em>ولا مفاجآت عند الشبّاك.</em>',
 's1h': 'وجّه الكاميرا نحو الرمز', 's1p': 'السطران في أسفل جواز سفرك أو بطاقتك يُقرآن على هاتفك. يُتحقق من كل رقم تحقق، وتُمحى الصورة فوراً.',
 's2h': 'تذكير في الوقت المناسب', 's2p': 'يعرض رادار الصلاحية ما حان وقته. ولمسة واحدة تضع التذكيرات في Google Calendar أو Outlook أو رزنامة هاتفك، مع المنبّهات.',
 's3h': 'اتبع الإجراء الصحيح', 's3p': 'خطوة بخطوة، مع الوثائق المطلوبة، وما يختلف بين القنصليات، ورابط الصفحة الرسمية لكل قاعدة.',
 'capK': 'ماذا يفعل', 'capH': 'تطبيق أوراق متقن، <em>صُنع لطابور القنصلية.</em>',
 'c1h': 'يقرأ جواز سفرك', 'c1p': 'الرمز المقروء آلياً في جوازات السفر وبطاقات التعريف والتأشيرات، تقرؤه الكاميرا على هاتفك ويُتحقق منه رقماً رقماً.',
 'c2h': 'ماسح ضوئي في جيبك', 'c2p': 'يجد حواف الصفحة ويقوّمها ويجعلها واضحة بالأبيض والأسود، ثم يصنع ملف PDF واحداً بالتسمية التي تفضّلها القنصليات.',
 'c3h': 'خزنة مشفّرة', 'c3p': 'تشفير AES-256 على الهاتف، تفتحه عبارة مرورك أو وجهك أو بصمتك. تُغلق نفسها. ونسخ احتياطية مشفّرة.',
 'c4h': 'رادار الصلاحية', 'c4p': 'الجوازات وبطاقات التعريف والإقامات والتأشيرات والرخص للعائلة كلها، مع تذكيرات قبل الموعد بأشهر.',
 'c5h': '10 إجراءات، مع المصادر', 'c5p': 'الجواز، بطاقة التعريف، التسجيل القنصلي، الوكالة، التصديق، شهادة الميلاد 12S، صحيفة السوابق، الزواج، الخدمة الوطنية، CCR.',
 'c6h': 'أبوستيل أم تصديق؟', 'c6p': 'انضمت الجزائر إلى اتفاقية الأبوستيل، وتدخل حيز التنفيذ في 9 جويلية 2026. سؤالان يخبرانك أي ختم تحتاجه وثيقتك.',
 'c7h': 'وكالة جاهزة للتوقيع', 'c7p': 'مسودة من صفحة واحدة بلغة واحدة دون أي خانة فارغة، تُملأ من جوازك وتُراجع وفق القواعد المنشورة.',
 'c8h': 'القنصليات على الخريطة', 'c8p': 'السفارات والقنصليات في الخليج وفرنسا، بعناوينها الرسمية وهواتفها وبريدها والاتجاهات و«بالقرب مني».',
 'c9h': 'Gmail وOutlook وواتساب', 'c9p': 'راسل قنصليتك بالعربية أو الفرنسية، أو شارك قائمة: المسودات تُفتح في تطبيقك، وأنت من يرسلها.',
 'rK': 'قواعد نتابعها', 'rH': 'محقَّقة من الصفحات الرسمية، <em>مع التاريخ.</em>',
 'r1h': 'الأبوستيل ابتداءً من 9 جويلية 2026', 'r1p': 'يدخل انضمام الجزائر إلى اتفاقية لاهاي للأبوستيل حيز التنفيذ في 9 جويلية 2026. اعترضت بعض الدول، وعدة دول خليجية ليست أطرافاً فيها: يبيّن لك أوراقي أيّها.',
 'r2h': 'تجديد الجواز عن بُعد', 'r2p': 'منذ جوان 2026 تتيح وزارة الداخلية خدمة إلكترونية لتجديد جواز السفر البيومتري من الخارج. يذكر أوراقي أين أُعلن عنها وما الذي يجب التحقق منه أولاً.',
 'r3h': 'لكل قنصلية قائمتها', 'r3p': 'لا تنشر الدوحة وباريس والكويت المتطلبات نفسها. يذكر أوراقي البعثة وراء كل خطوة، ويضع على الباقي «تحقّق من قنصليتك».',
 'src': 'المصدر', 'hK': 'الصدق في التصميم', 'hH': 'خاص، <em>وواضح فيما ليس هو.</em>',
 'h1h': 'أوراقك لا تغادر هاتفك', 'h1p': 'لا حساب ولا خادم ولا تتبّع داخل التطبيق. الخزنة مشفّرة على هاتفك، ولا نستطيع قراءتها حتى لو أردنا.',
 'h2h': 'ليس تطبيقاً حكومياً', 'h2p': 'أوراقي ليس خدمة حكومية ولا يتكلم باسم أي قنصلية، ولا يعرض أي شعار رسمي، ولا يقدّم أي ملف نيابة عنك.',
 'h3h': 'لا قاعدة مخترعة أبداً', 'h3p': 'كل متطلب مرتبط بصفحته الرسمية مع تاريخ تحققنا منه. وحيث تختلف الصفحات أو تسكت، يقول أوراقي ذلك.',
 'qK': 'أسئلة', 'qH': 'من المفيد أن تعرف.',
 'q1': 'هل أوراقي مجاني؟', 'a1x': 'نعم. التطبيق مجاني، بلا إعلانات ولا حساب. وإذا أردت أن يراجع شخص ملفك قبل موعدك، فتلك خدمة منفصلة، سعرها عند الطلب.',
 'q2': 'هل حفظ بيانات جوازي فيه آمن؟', 'a2x': 'تُشفَّر على هاتفك بـ AES-256، بمفتاح لا تفتحه إلا عبارة مرورك أو مفتاح المرور. لا تصل إلينا أبداً. احتفظ بنسخة احتياطية مشفّرة، لأن العبارة المنسية لا يمكن استعادتها.',
 'q3': 'هل يحجز المواعيد أو يرسل ملفي إلى القنصلية؟', 'a3x': 'لا. إنه يجهّزك: قوائم وملف PDF نظيف ومسودة وكالة ومسودات بريد أو واتساب ترسلها بنفسك.',
 'q4': 'أي القنصليات يغطي؟', 'a4x': 'تعتمد الأدلة على الصفحات المنشورة لسفارة الدوحة والقنصلية العامة بباريس وبعثات أخرى، مع بعثات الخليج وفرنسا على الخريطة. تختلف القواعد بين القنصليات، لذلك يذكر أوراقي مصدره دائماً.',
 'q5': 'هل تعمل القراءة بالكاميرا دون إنترنت؟', 'a5x': 'نعم، بعد المرة الأولى. يُنزَّل محرّك القراءة مرة واحدة من موقعنا (حوالي 7 ميغابايت) ثم يعمل دون اتصال.',
 'q6': 'هل يمكن لعائلتي استعماله؟', 'a6x': 'نعم. أضف أوراق زوجك أو أبنائك أو والديك، وستراها مجمّعة حسب الشخص على الرادار.',
 'ctaH': 'موعدك قريب؟', 'ctaP': 'اطلب من شخص في Auress Labs مراجعة قائمة وثائقك عبر واتساب قبل أن تذهب. السعر عند الطلب.', 'ctaB': 'اطلب مراجعة الملف',
 'xPrivN': 'إشعار الخصوصية',
}
FR = {
 'title': 'Awraqi — vos papiers chiffrés sur votre téléphone, et chaque démarche algérienne depuis l’étranger, par Auress Labs',
 'desc': 'Un coffre privé pour les Algériens de l’étranger : l’appareil photo lit votre passeport, Awraqi vous prévient avant l’expiration, scanne des PDF nets et vous guide dans les démarches consulaires, chaque étape reliée à sa source officielle. Arabe, français, anglais.',
 'kick': 'Solutions · Famille et maison · Awraqi', 'h1': 'Tous vos papiers. Un coffre privé. <em>Chaque démarche, avec sa source.</em>',
 'l1': 'Pour les Algériens de l’étranger et leur famille. Awraqi lit votre passeport avec l’appareil photo, vous prévient bien avant chaque expiration, fait de votre téléphone un scanner PDF net et vous guide dans les démarches consulaires, chaque étape reliée à la page officielle d’où elle vient. Vos papiers ne quittent jamais votre téléphone.',
 'open': 'Ouvrir Awraqi', 'howB': 'Comment ça marche', 'free': 'Gratuit · Sans compte · Chiffré sur votre téléphone · Hors ligne · العربية, Français, English',
 'a1': 'Awraqi en arabe sur un téléphone : le radar des échéances et le portefeuille avec un passeport, une carte d’identité, un titre de séjour et un visa (papiers d’exemple)',
 'a2': 'Le guide du renouvellement du passeport en anglais, en mode sombre : chaque étape nomme le consulat qui l’a publiée',
 'a3': 'Awraqi sur ordinateur, en français : le radar des échéances et les cartes des papiers',
 'howK': 'Comment ça marche', 'howH': 'Deux minutes pour ajouter un passeport, <em>plus de surprise au guichet.</em>',
 's1h': 'Visez le code avec l’appareil photo', 's1p': 'Les deux lignes au bas de votre passeport ou de votre carte sont lues sur votre téléphone. Chaque chiffre de contrôle est vérifié, et l’image est effacée aussitôt.',
 's2h': 'Soyez prévenu à temps', 's2p': 'Le radar montre ce qui arrive à échéance. Un geste ajoute les rappels à Google Agenda, Outlook ou l’agenda de votre téléphone, avec alarmes.',
 's3h': 'Suivez la bonne démarche', 's3p': 'Étape par étape, avec les pièces à fournir, ce qui change d’un consulat à l’autre, et le lien vers la page officielle de chaque règle.',
 'capK': 'Ce qu’il fait', 'capH': 'Une app de papiers haut de gamme, <em>pensée pour la file du consulat.</em>',
 'c1h': 'Lit votre passeport', 'c1p': 'Le code lisible par machine des passeports, cartes d’identité et visas, lu par l’appareil photo sur votre téléphone, vérifié chiffre par chiffre.',
 'c2h': 'Un scanner dans la poche', 'c2p': 'Trouve les bords, redresse la page, la rend nette en noir et blanc, et crée un seul PDF nommé comme les consulats l’aiment.',
 'c3h': 'Un coffre chiffré', 'c3p': 'Chiffrement AES-256 sur le téléphone, ouvert par votre phrase secrète, votre visage ou votre empreinte. Verrouillage automatique. Sauvegardes chiffrées.',
 'c4h': 'Radar des échéances', 'c4p': 'Passeports, CNIBE, titres de séjour, visas et permis de toute la famille, avec des rappels des mois avant la date.',
 'c5h': '10 démarches, avec sources', 'c5p': 'Passeport, CNIBE, immatriculation, procuration, légalisation, 12S, casier judiciaire, mariage, service national, CCR.',
 'c6h': 'Apostille ou légalisation ?', 'c6p': 'L’Algérie a adhéré à la Convention Apostille, en vigueur le 9 juillet 2026. Deux questions disent quel cachet il faut à votre papier.',
 'c7h': 'Procuration prête à signer', 'c7p': 'Un brouillon d’une page, dans une seule langue, sans champ vide, rempli depuis votre passeport et vérifié selon les règles publiées.',
 'c8h': 'Les consulats sur une carte', 'c8p': 'Ambassades et consulats du Golfe et de France, avec adresses officielles, téléphone, e-mail, itinéraire et « près de moi ».',
 'c9h': 'Gmail, Outlook, WhatsApp', 'c9p': 'Écrivez à votre consulat en arabe ou en français, ou partagez une liste : les brouillons s’ouvrent dans votre app, et c’est vous qui envoyez.',
 'rK': 'Les règles suivies', 'rH': 'Vérifiées sur les pages officielles, <em>avec la date.</em>',
 'r1h': 'L’apostille dès le 9 juillet 2026', 'r1p': 'L’adhésion de l’Algérie à la Convention Apostille de La Haye entre en vigueur le 9 juillet 2026. Certains pays ont fait objection et plusieurs États du Golfe n’y sont pas parties : Awraqi indique lesquels.',
 'r2h': 'Renouvellement du passeport à distance', 'r2p': 'Depuis juin 2026, le ministère de l’Intérieur propose un service en ligne pour renouveler le passeport biométrique depuis l’étranger. Awraqi indique où il a été annoncé et quoi vérifier d’abord.',
 'r3h': 'À chaque consulat sa liste', 'r3p': 'Doha, Paris et Koweït ne publient pas les mêmes exigences. Awraqi nomme le poste derrière chaque étape et marque le reste « à vérifier auprès du consulat ».',
 'src': 'Source', 'hK': 'Honnête par conception', 'hH': 'Privé, <em>et clair sur ce qu’il n’est pas.</em>',
 'h1h': 'Vos papiers ne quittent jamais votre téléphone', 'h1p': 'Pas de compte, pas de serveur, pas de pistage dans l’app. Le coffre est chiffré sur votre téléphone, et nous ne pourrions pas le lire même si nous le voulions.',
 'h2h': 'Pas une app de l’État', 'h2p': 'Awraqi n’est pas un service de l’État et ne parle au nom d’aucun consulat. Il n’affiche aucun emblème officiel et ne dépose rien à votre place.',
 'h3h': 'Jamais une règle inventée', 'h3p': 'Chaque exigence renvoie à sa page officielle avec la date de notre vérification. Quand les pages divergent ou se taisent, Awraqi le dit.',
 'qK': 'Questions', 'qH': 'Bon à savoir.',
 'q1': 'Awraqi est-il gratuit ?', 'a1x': 'Oui. L’application est gratuite, sans publicité ni compte. Si vous voulez qu’une personne vérifie votre dossier avant votre rendez-vous, c’est un service à part, au prix indiqué sur demande.',
 'q2': 'Est-ce sûr d’y garder les données de mon passeport ?', 'a2x': 'Elles sont chiffrées sur votre téléphone en AES-256, avec une clé que seule votre phrase secrète ou votre clé d’accès peut ouvrir. Nous ne les recevons jamais. Gardez une sauvegarde chiffrée : une phrase oubliée ne peut pas être retrouvée.',
 'q3': 'Prend-il rendez-vous ou envoie-t-il mon dossier au consulat ?', 'a3x': 'Non. Il vous prépare : listes, PDF net, brouillon de procuration et brouillons d’e-mail ou de WhatsApp que vous envoyez vous-même.',
 'q4': 'Quels consulats couvre-t-il ?', 'a4x': 'Les guides s’appuient sur les pages publiées de l’ambassade à Doha, du consulat général à Paris et d’autres postes, avec les missions du Golfe et de France sur la carte. Les règles diffèrent selon les consulats : Awraqi cite toujours sa source.',
 'q5': 'La lecture par l’appareil photo marche-t-elle hors ligne ?', 'a5x': 'Oui, après la première fois. Le moteur de lecture est téléchargé une fois depuis notre site (environ 7 Mo), puis fonctionne sans connexion.',
 'q6': 'Ma famille peut-elle l’utiliser ?', 'a6x': 'Oui. Ajoutez les papiers de votre conjoint, de vos enfants ou de vos parents : ils sont regroupés par personne sur le radar.',
 'ctaH': 'Un rendez-vous approche ?', 'ctaP': 'Demandez à une personne d’Auress Labs de vérifier votre liste de pièces sur WhatsApp avant d’y aller. Prix sur demande.', 'ctaB': 'Demander une vérification',
 'xPrivN': 'Confidentialité',
}
assert set(EN) == set(AR) == set(FR), (set(EN) ^ set(AR), set(EN) ^ set(FR))
e = lambda k: EN[k] if k in ('h1', 'howH', 'capH', 'rH', 'hH') else html.escape(EN[k], quote=False)
SRC = {'r1': 'https://www.hcch.net/en/instruments/conventions/status-table/?cid=41', 'r2': 'https://www.aps.dz/fr/algerie/education-et-technologie/mqs8mko0-lancement-d-un-service-numerique-pour-le-renouvellement-a-distance-du-passeport-biometrique', 'r3': 'https://consulat-paris-algerie.fr/les-principales-missions-dun-consulat/passeport/'}
SRCN = {'r1': 'HCCH', 'r2': 'APS', 'r3': 'consulat-paris-algerie.fr'}

def card(icon, k): return f'<div class="c"><div class="ic aw" aria-hidden="true">{ic(icon)}</div><h3 data-t="{k}h">{e(k + "h")}</h3><p data-t="{k}p">{e(k + "p")}</p></div>'

MAIN = f'''<section class="hero"><div class="w"><div class="crumb"><a href="/" data-t="xHome">Home</a> / <a href="/solutions/" data-t="xSol">Solutions</a> / <a href="/solutions/family/" data-t="xFamH">Family and home</a> / <span data-t="xAwr">Awraqi</span></div>
<div class="g2" style="align-items:center;gap:40px"><div>
<div class="langs" role="group" aria-label="Language · اللغة · Langue"><a href="?lang=ar" data-l="ar" lang="ar">العربية</a><a href="?lang=en" data-l="en" lang="en" aria-current="true">English</a><a href="?lang=fr" data-l="fr" lang="fr">Français</a></div>
<span class="k" data-t="kick">{e('kick')}</span><h1 data-t="h1" data-h>{e('h1')}</h1>
<p class="l1" data-t="l1">{e('l1')}</p>
<div class="cr"><a class="btn bp" href="/solutions/family/awraqi/app/" data-t="open" data-app>{e('open')}</a><a class="btn bg" href="#how" data-t="howB">{e('howB')}</a></div>
<p style="margin-top:14px;font-size:14px;color:var(--ink2)" data-t="free">{e('free')}</p></div>
<div class="ph"><img src="/solutions/family/awraqi/shot1.webp" alt="{html.escape(EN['a1'])}" width="390" height="844" data-ta="a1"><img src="/solutions/family/awraqi/shot2.webp" alt="{html.escape(EN['a2'])}" width="390" height="844" loading="lazy" data-ta="a2"></div></div></div></section>
<section id="how" style="padding-top:20px"><div class="w"><div class="sh"><span class="k" data-t="howK">{e('howK')}</span><h2 data-t="howH" data-h>{e('howH')}</h2></div><div class="g3 steps3">
<div class="c"><b class="n">1</b><h3 data-t="s1h">{e('s1h')}</h3><p data-t="s1p">{e('s1p')}</p></div>
<div class="c"><b class="n">2</b><h3 data-t="s2h">{e('s2h')}</h3><p data-t="s2p">{e('s2p')}</p></div>
<div class="c"><b class="n">3</b><h3 data-t="s3h">{e('s3h')}</h3><p data-t="s3p">{e('s3p')}</p></div></div></div></section>
<section style="padding-top:0"><div class="w"><div class="sh"><span class="k" data-t="capK">{e('capK')}</span><h2 data-t="capH" data-h>{e('capH')}</h2></div><div class="g3">
{card('passport','c1')}
{card('scan','c2')}
{card('lock','c3')}
{card('calendar','c4')}
{card('file','c5')}
{card('stamp','c6')}
{card('pen','c7')}
{card('map','c8')}
{card('mail','c9')}
</div></div></section>
<section style="padding-top:0"><div class="w"><img class="shot" src="/solutions/family/awraqi/desk.webp" alt="{html.escape(EN['a3'])}" width="1440" height="900" loading="lazy" data-ta="a3"></div></section>
<section id="rules" style="padding-top:0"><div class="w"><div class="sh"><span class="k" data-t="rK">{e('rK')}</span><h2 data-t="rH" data-h>{e('rH')}</h2></div><div class="g3">
''' + '\n'.join(f'<div class="c"><div class="ic aw" aria-hidden="true">{ic(i)}</div><h3 data-t="{k}h">{e(k + "h")}</h3><p data-t="{k}p">{e(k + "p")}</p><a class="more" href="{SRC[k]}" rel="noopener"><span data-t="src">Source</span>: {SRCN[k]}</a></div>' for i, k in (('globe', 'r1'), ('passport', 'r2'), ('compass', 'r3'))) + f'''
</div></div></section>
<section id="honest" style="padding-top:0"><div class="w"><div class="sh"><span class="k" data-t="hK">{e('hK')}</span><h2 data-t="hH" data-h>{e('hH')}</h2></div><div class="g3">
{card('shield','h1')}
{card('alert','h2')}
{card('check','h3')}
</div></div></section>
<section style="padding-top:0"><div class="w"><div class="sh"><span class="k" data-t="qK">{e('qK')}</span><h2 data-t="qH">{e('qH')}</h2></div><div class="faq">
''' + '\n'.join(f'<details><summary data-t="q{i}">{e("q%d" % i)}</summary><p data-t="a{i}x">{e("a%dx" % i)}</p></details>' for i in range(1, 7)) + f'''
</div></div></section>
<section><div class="w"><div class="cta"><div><h2 data-t="ctaH">{e('ctaH')}</h2><p data-t="ctaP">{e('ctaP')}</p></div><a class="btn" href="/api/biz/awraqi/check?p=other&amp;l=en" data-t="ctaB" data-check rel="nofollow">{e('ctaB')}</a></div></div></section>
'''
h = src[:head_end]
h = re.sub(r'<title>.*?</title>', '<title>' + html.escape(EN['title'], quote=False) + '</title>', h, flags=re.S)
for a, b in (('name="description"', EN['desc']), ('property="og:title"', 'Awraqi — your papers, encrypted on your phone'), ('property="og:description"', EN['desc'])):
    h = re.sub(r'<meta ' + a + r' content="[^"]*">', '<meta ' + a + ' content="' + html.escape(b) + '">', h)
h = h.replace('/solutions/family/daftar-bayti/', '/solutions/family/awraqi/')
h = h.replace(':root{--acc:#9A3412;--acc2:#FDBA74}', ':root{--acc:#0F6B52;--acc2:#6EE7B7}').replace('@media(prefers-color-scheme:dark){:root{--acc:#FDBA74;--acc2:#FDBA74}', '@media(prefers-color-scheme:dark){:root{--acc:#6EE7B7;--acc2:#6EE7B7}')
assert ':root{--acc:#0F6B52' in h and '--acc:#6EE7B7;--acc2' in h
h = h.replace('</style>', '.ic.aw{display:grid;place-items:center;color:var(--acc)}.ic.aw svg{width:28px;height:28px}.faq summary{min-height:48px}\n</style>', 1)
ld = {"@context": "https://schema.org", "@type": "SoftwareApplication", "name": "Awraqi", "alternateName": "أوراقي", "applicationCategory": "UtilitiesApplication", "operatingSystem": "Web", "offers": {"@type": "Offer", "price": "0", "priceCurrency": "QAR"}, "publisher": {"@type": "Organization", "name": "Auress Labs", "url": "https://auresslabs.com/"}, "inLanguage": ["ar", "fr", "en"], "url": URL}
h = re.sub(r'<script type="application/ld\+json">.*?</script>', lambda m: '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False) + '</script>', h, flags=re.S)
h = h.replace('<a href="/solutions/family/awraqi/"><b data-t="xAwr">', '<a href="/solutions/family/awraqi/" aria-current="page"><b data-t="xAwr">').replace('<a href="/solutions/family/daftar-bayti/" aria-current="page">', '<a href="/solutions/family/daftar-bayti/">')
assert 'daftar-bayti/icon' not in h and 'aria-current="page"><b data-t="xAwr">' in h
f = foot_html
f = re.sub(r'<div><h3 data-t="xDb">Daftar Bayti</h3>.*?</div>\n', '<div><h3 data-t="xAwr">Awraqi</h3><a href="/solutions/family/awraqi/app/" data-t="xWebApp" data-app>Web app</a><a href="#how" data-t="howB">How it works</a><a href="#rules" data-t="rK">Rules we track</a><a href="/privacy/awraqi/" data-t="xPrivN">Privacy notice</a></div>\n', f, count=1, flags=re.S)
assert 'data-t="xPrivN"' in f
D = {'ar': AR, 'fr': FR}
t = tail.replace("'/solutions/family/daftar-bayti/app/?lang='", "'/solutions/family/awraqi/app/?lang='")
assert "awraqi/app/?lang='" in t
t = t.replace("document.querySelectorAll('[data-app]')", "document.querySelectorAll('[data-check]').forEach(a=>a.href='/api/biz/awraqi/check?p=other&l='+l);document.querySelectorAll('main a[href^=\"/privacy/\"],footer a[href^=\"/privacy/\"]').forEach(a=>{if(l!=='en')a.search='?lang='+l});\ndocument.querySelectorAll('[data-app]')", 1)
out = h + MAIN + f + 'const D=' + json.dumps(D, ensure_ascii=False).replace('</', '<\\/') + t
os.makedirs(R + '/solutions/family/awraqi', exist_ok=True)
open(R + '/solutions/family/awraqi/index.html', 'w', encoding='utf-8').write(out)
for a, b, size in (() if not SH else (('app-ar-light-wallet.png', 'shot1.webp', (390, 844)), ('app-en-dark-guide-passport.png', 'shot2.webp', (390, 844)), ('desk-fr-light-wallet.png', 'desk.webp', (1440, 900)))):
    from PIL import Image
    im = Image.open(os.path.join(SH, a)).convert('RGB'); assert im.size == size, (a, im.size); im.save(R + '/solutions/family/awraqi/' + b, 'WEBP', quality=78, method=6)

# ---- family hub: the Awraqi card after Daftar Bayti, and its words in the page's D dictionary
p = R + '/solutions/family/index.html'; s = open(p, encoding='utf-8').read()
if 'id="t-awr"' not in s:
    CARD = '<article class="c" aria-labelledby="t-awr"><img src="/solutions/family/awraqi/icon.svg" alt="" width="56" height="56"><h3 id="t-awr" style="margin-top:12px"><a href="/solutions/family/awraqi/" data-t="awrName">Awraqi</a></h3><p data-t="awrP">For Algerians abroad: your passport and family papers encrypted on your phone, read by the camera, with expiry reminders and every consular procedure linked to its official source.</p><ul><li data-t="awr1">Free, no account</li><li data-t="awr2">Encrypted on your phone</li><li data-t="awr3">Arabic, French and English</li></ul></article>\n'
    k = s.index('<div class="c"><div class="ic" aria-hidden="true">🧭</div>'); s = s[:k] + CARD + s[k:]
    W = {'ar': {'awrName': 'أوراقي', 'awrP': 'للجزائريين في الخارج: جواز سفرك وأوراق عائلتك مشفّرة على هاتفك، تقرؤها الكاميرا، مع تذكيرات قبل الانتهاء وكل إجراء قنصلي مرتبط بمصدره الرسمي.', 'awr1': 'مجاني، بلا حساب', 'awr2': 'مشفّر على هاتفك', 'awr3': 'بالعربية والفرنسية والإنجليزية'},
         'fr': {'awrName': 'Awraqi', 'awrP': 'Pour les Algériens de l’étranger : votre passeport et les papiers de la famille chiffrés sur votre téléphone, lus par l’appareil photo, avec rappels d’échéance et chaque démarche consulaire reliée à sa source officielle.', 'awr1': 'Gratuit, sans compte', 'awr2': 'Chiffré sur votre téléphone', 'awr3': 'Arabe, français et anglais'}}
    for l in ('ar', 'fr'):
        anchor = '"db3": ' + json.dumps({'ar': 'بالعربية والإنجليزية والفرنسية', 'fr': 'Arabe, anglais et français'}[l], ensure_ascii=False)
        assert anchor in s, anchor
        s = s.replace(anchor, anchor + ', ' + ', '.join(json.dumps(a, ensure_ascii=False) + ': ' + json.dumps(b, ensure_ascii=False) for a, b in W[l].items()), 1)
    open(p, 'w', encoding='utf-8').write(s)
print('page', len(out), 'bytes; hub ok')
