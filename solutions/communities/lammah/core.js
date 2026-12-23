/* Lammah core, shared by the host app (app/) and the guest page (e/): the server calls, dates in the gathering's own time
   zone, calendar files, gathering types and every word in English, Arabic and French.
   Lammah keeps first names and headcounts only. It never moves money and never sends a message: WhatsApp opens with the
   text ready, and the person taps send. */
(function () {
  'use strict';
  const t = B.t;
  const L = (window.L = {});
  L.VERSION = '1.0';
  L.KEEP_DAYS = 60;
  L.TYPES = {
    lunch: { i: '🍲', n: 'Family lunch', d: 'Who is coming, and who brings what', items: ['Rice', 'Salad', 'Dessert', 'Drinks'] },
    majlis: { i: '☕', n: 'Majlis', d: 'An evening for guests at home', items: ['Arabic coffee', 'Dates', 'Sweets'] },
    iftar: { i: '🌙', n: 'Iftar', d: 'Breaking the fast together', items: ['Dates', 'Laban', 'Soup', 'Samosas', 'Dessert'] },
    trip: { i: '🏕️', n: 'Trip', d: 'Desert, beach or a day out', items: ['Water', 'Snacks', 'Mat and chairs', 'First-aid kit'] },
    gift: { i: '🎁', n: 'Group gift', d: 'Everyone puts in for one gift', items: [], share: true },
    birthday: { i: '🎂', n: 'Birthday', d: 'Cake, candles and a headcount', items: ['Cake', 'Drinks', 'Plates and cups', 'Balloons'] },
    other: { i: '✨', n: 'Something else', d: 'Any gathering', items: [] },
  };
  L.CUR = ['QAR', 'SAR', 'AED', 'KWD', 'BHD', 'OMR', 'EGP', 'JOD', 'MAD', 'EUR', 'USD', 'GBP'];
  L.METHODS = ['cash', 'transfer', 'other'];
  L.BEENATNA = '/solutions/sports/beenatna/';
  L.guestUrl = (id) => location.origin + '/solutions/communities/lammah/e/#' + id;
  L.hostUrl = (id, key) => location.origin + '/solutions/communities/lammah/app/#h=' + id + '.' + key;

  /* ---------- server ---------- */
  L.api = async (method, path, body, headers) => {
    let r;
    try {
      const at = window.AuressGate && window.AuressGate.token; // AuressLabs sign-in (the host app only; the guest page has no gate)
      r = await fetch('/api/biz/lammah/' + path, { method, headers: Object.assign({ 'content-type': 'application/json', 'x-lammah': '1' }, at ? { 'x-al-token': at } : {}, headers || {}), body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' });
    } catch (e) { const err = new Error('offline'); err.status = 0; throw err; }
    let j = null; try { j = await r.json(); } catch (e) { /* not JSON */ }
    if (!r.ok) { const err = new Error((j && j.error) || 'server'); err.status = r.status; if (window.AuressGate && (err.message === 'signin' || (j && j.gate === 'busy'))) window.AuressGate.recheck(j && j.gate); throw err; }
    return j;
  };
  L.err = (e) => {
    const c = (e && e.message) || '';
    return t({ offline: 'No connection. Try again when you are online.', not_found: 'This gathering was not found. It may have been deleted.', gone: 'This gathering has ended and was deleted.', rate_min: 'Too many changes in a minute. Wait a moment and try again.', rate_hour: 'Too many changes this hour. Try again later.', busy: 'Lammah is busy right now. Try again in a few minutes.', taken: 'Someone took that just now.', forbidden: 'This link does not allow that.', full: 'This gathering has the most answers it can take.', name: 'Please write a first name.', count: 'Count at least one person, or answer No.', title: 'Please give the gathering a name.', start: 'Please choose a date.' }[c] || 'Something went wrong. Try again.');
  };

  /* ---------- dates, always in the gathering's own time zone ---------- */
  L.when = (ev, long) => {
    const day = B.fmtDate(ev.start, long ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { weekday: 'short', day: 'numeric', month: 'short' }, ev.tz);
    if (ev.allDay) return day;
    let s = day + ' · ' + B.fmtTime(ev.start, ev.tz);
    if (ev.end) { const same = B.zparts(ev.end, ev.tz).iso === B.zparts(ev.start, ev.tz).iso; s += ' – ' + (same ? '' : B.fmtDate(ev.end, { weekday: 'short', day: 'numeric', month: 'short' }, ev.tz) + ' ') + B.fmtTime(ev.end, ev.tz); }
    return s;
  };
  L.rel = (ev) => {
    const a = B.zparts(Date.now(), ev.tz).iso, b = B.zparts(ev.start, ev.tz).iso;
    const n = Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
    if (n === 0) return t('Today'); if (n === 1) return t('Tomorrow'); if (n < 0) return t('Past'); return t('In {0} days', L.nd(n));
  };
  // Arabic counts agree with the number: يوم واحد، يومين، 3 أيام، 11 يوماً
  L.nd = (n) => (B.lang === 'ar' ? (n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : n <= 10 ? n + ' أيام' : n + ' يوماً') : n);
  L.deleteOn = (expiresAt, tz) => B.fmtDate(expiresAt, { weekday: undefined, day: 'numeric', month: 'long', year: 'numeric' }, tz);

  /* ---------- calendar file (.ics) with two alarms ---------- */
  const icsEsc = (s) => String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
  const fold = (line) => { const enc = new TextEncoder(); const out = []; let cur = '', n = 0; for (const ch of line) { const b = enc.encode(ch).length; if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; n = 0; } cur += ch; n += b; } out.push(cur); return out.join('\r\n '); };
  const z = (ms) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  L.ics = (ev, id, extra) => {
    const ty = L.TYPES[ev.type] || L.TYPES.other;
    const desc = [ev.note, extra, t('Lammah link: {0}', L.guestUrl(id))].filter(Boolean).join('\n\n');
    const E = ['BEGIN:VEVENT', 'UID:' + id + '@lammah.auresslabs.com', 'DTSTAMP:' + z(Date.now())];
    if (ev.allDay) { const d = B.zparts(ev.start, ev.tz).iso; E.push('DTSTART;VALUE=DATE:' + d.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + B.addDays(d, 1).replace(/-/g, '')); }
    else E.push('DTSTART:' + z(ev.start), 'DTEND:' + z(ev.end || ev.start + 2 * 3600e3));
    E.push('SUMMARY:' + icsEsc(ty.i + ' ' + ev.title));
    if (ev.place) E.push('LOCATION:' + icsEsc(ev.place));
    E.push('DESCRIPTION:' + icsEsc(desc));
    E.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-P1D', 'DESCRIPTION:' + icsEsc(ev.title), 'END:VALARM');
    E.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:' + (ev.allDay ? 'PT9H' : '-PT2H'), 'DESCRIPTION:' + icsEsc(ev.title), 'END:VALARM', 'END:VEVENT');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Auress Labs//Lammah ' + L.VERSION + '//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', ...E, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
  };
  L.giveFile = async (text, name, type) => {
    const blob = new Blob([text], { type });
    try { const f = new File([blob], name, { type }); if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: name }); return true; } } catch (e) { if (e && e.name === 'AbortError') return false; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return true;
  };
  L.slug = (s) => String(s || 'lammah').toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'lammah';

  /* ---------- the invitation text (WhatsApp opens with it; the person taps send) ---------- */
  L.invite = (ev, id) => {
    const ty = L.TYPES[ev.type] || L.TYPES.other;
    const lines = [ty.i + ' ' + ev.title, '📅 ' + L.when(ev, true)];
    if (ev.place) lines.push('📍 ' + ev.place);
    lines.push('', t('Tap to say if you are coming:'), L.guestUrl(id));
    if (ev.host) lines.push('', t('From {0}', ev.host));
    return lines.join('\n');
  };
  // who keeps the data, where, and how to ask about it (PDPPL basics), shown on the guest page and in the host's settings
  L.privacyMore = () => '<p class="small mute" style="margin:6px 0 0">' + B.esc(t('Auress Labs runs Lammah and keeps this data. It is stored with our hosting provider, Cloudflare, possibly outside Qatar, and Cloudflare uses it only on our instructions.')) + '</p><p class="small" style="margin:2px 0 0"><a class="plink" href="/contact/?topic=privacy&lang=' + B.lang + '">' + B.esc(t('To see, correct or delete your data, or to complain, contact us')) + '</a></p><p class="small" style="margin:0"><a class="plink" href="/privacy/lammah/?lang=' + B.lang + '">' + B.esc(t('Full privacy notice')) + '</a></p>';
  L.langSelect = () => '<label class="vh" for="lang">' + B.esc(t('Language')) + '</label><select class="in lang" id="lang">' + [['en', 'English'], ['ar', 'العربية'], ['fr', 'Français']].map(([v, l]) => '<option value="' + v + '" lang="' + v + '"' + (v === B.lang ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>';

  /* ---------- words: English | Arabic | French ---------- */
  B.words(`
Lammah|لمّة|Lammah
Gatherings made easy|جمعات العائلة والأصحاب بسهولة|Réunions faciles
Skip to content|انتقل إلى المحتوى|Aller au contenu
Language|اللغة|Langue
Family lunch|غداء العائلة|Déjeuner en famille
Who is coming, and who brings what|من سيحضر، ومن يجلب ماذا|Qui vient, et qui apporte quoi
Majlis|مجلس|Majlis
An evening for guests at home|أمسية للضيوف في البيت|Une soirée pour recevoir à la maison
Iftar|إفطار|Iftar
Breaking the fast together|نفطر معاً|Rompre le jeûne ensemble
Trip|رحلة|Sortie
Desert, beach or a day out|برّ أو بحر أو نزهة|Désert, plage ou journée dehors
Group gift|هدية جماعية|Cadeau commun
Everyone puts in for one gift|الكل يشارك في هدية واحدة|Chacun participe à un cadeau
Birthday|عيد ميلاد|Anniversaire
Cake, candles and a headcount|كيكة وشموع وعدد الحضور|Gâteau, bougies et nombre d'invités
Something else|شيء آخر|Autre chose
Any gathering|أي جمعة|Toute réunion
Rice|عيش|Riz
Salad|سلطة|Salade
Dessert|حلى|Dessert
Drinks|مشروبات|Boissons
Arabic coffee|قهوة عربية|Café arabe
Dates|تمر|Dattes
Sweets|حلويات|Douceurs
Laban|لبن|Laban
Soup|شوربة|Soupe
Samosas|سمبوسة|Samoussas
Water|ماء|Eau
Snacks|سناكات|En-cas
Mat and chairs|فرشة وكراسي|Tapis et chaises
First-aid kit|حقيبة إسعافات أولية|Trousse de premiers secours
Cake|كيكة|Gâteau
Plates and cups|صحون وأكواب|Assiettes et gobelets
Balloons|بالونات|Ballons
Sport game|مباراة رياضية|Match de sport
Use Beenatna, made for sports groups|استخدم بيناتنا، المصمم لمجموعات الرياضة|Utilisez Beenatna, fait pour les groupes de sport
No connection. Try again when you are online.|لا يوجد اتصال. حاول مرة أخرى عند الاتصال.|Pas de connexion. Réessayez une fois en ligne.
This gathering was not found. It may have been deleted.|لم نجد هذه الجمعة. ربما حُذفت.|Cette réunion est introuvable. Elle a peut-être été supprimée.
This gathering has ended and was deleted.|انتهت هذه الجمعة وحُذفت.|Cette réunion est terminée et a été supprimée.
Too many changes in a minute. Wait a moment and try again.|تغييرات كثيرة خلال دقيقة. انتظر قليلاً وحاول مجدداً.|Trop de changements en une minute. Attendez un peu et réessayez.
Too many changes this hour. Try again later.|تغييرات كثيرة خلال هذه الساعة. حاول لاحقاً.|Trop de changements cette heure-ci. Réessayez plus tard.
Lammah is busy right now. Try again in a few minutes.|لمّة مشغولة الآن. حاول بعد دقائق.|Lammah est occupé. Réessayez dans quelques minutes.
Someone took that just now.|أخذه شخص آخر للتو.|Quelqu'un vient de le prendre.
This link does not allow that.|هذا الرابط لا يسمح بذلك.|Ce lien ne le permet pas.
This gathering has the most answers it can take.|وصلت هذه الجمعة إلى أقصى عدد من الردود.|Cette réunion a atteint le nombre maximum de réponses.
Please write a first name.|يرجى كتابة الاسم الأول.|Écrivez un prénom.
Count at least one person, or answer No.|احسب شخصاً واحداً على الأقل، أو أجب بـ لا.|Comptez au moins une personne, ou répondez Non.
Please give the gathering a name.|يرجى تسمية الجمعة.|Donnez un nom à la réunion.
Please choose a date.|يرجى اختيار التاريخ.|Choisissez une date.
Something went wrong. Try again.|حدث خطأ. حاول مرة أخرى.|Un problème est survenu. Réessayez.
Today|اليوم|Aujourd'hui
Tomorrow|غداً|Demain
Past|انتهت|Passée
In {0} days|بعد {0}|Dans {0} jours
Lammah link: {0}|رابط لمّة: {0}|Lien Lammah : {0}
Tap to say if you are coming:|اضغط لتخبرنا إن كنت ستحضر:|Touchez pour dire si vous venez :
From {0}|من {0}|De la part de {0}
Coming|سيحضر|Vient
Maybe|ربما|Peut-être
Not coming|لن يحضر|Ne vient pas
Yes|نعم|Oui
No|لا|Non
Adults|الكبار|Adultes
Children|الأطفال|Enfants
adults|كبار|adultes
children|أطفال|enfants
{0} adults · {1} children|{0} كبار · {1} أطفال|{0} adultes · {1} enfants
Bring-list|قائمة الأغراض|Qui apporte quoi
Guests|الضيوف|Invités
Money|المبالغ|Argent
Share|مشاركة|Partager
Add to my calendar|أضف إلى تقويمي|Ajouter à mon agenda
Open the map|افتح الخريطة|Ouvrir la carte
Hosted by {0}|المضيف: {0}|Organisé par {0}
Answers|الردود|Réponses
Free|متاح|Libre
I'll bring it|سأحضره|Je l'apporte
Give it back|لن أحضره|Je ne l'apporte plus
You bring this|أنت ستحضر هذا|Vous l'apportez
Taken|محجوز|Pris
{0} of {1} taken|{0} من {1} محجوز|{0} sur {1} pris
Someone|شخص ما|Quelqu'un
Nothing on the list yet.|لا شيء في القائمة بعد.|Rien sur la liste pour l'instant.
Lammah never moves money.|لمّة لا تحوّل أي أموال.|Lammah ne déplace jamais d'argent.
Your answer|ردك|Votre réponse
Are you coming?|هل ستحضر؟|Vous venez ?
Your first name|اسمك الأول|Votre prénom
A first name or a nickname is enough.|يكفي الاسم الأول أو اسم مختصر.|Un prénom ou un surnom suffit.
A note for the host (optional)|ملاحظة للمضيف (اختياري)|Un mot pour l'organisateur (facultatif)
Send my answer|أرسل ردي|Envoyer ma réponse
Save my answer|احفظ ردي|Enregistrer ma réponse
Change my answer|غيّر ردي|Modifier ma réponse
Remove my answer|احذف ردي|Supprimer ma réponse
Remove your answer?|حذف ردك؟|Supprimer votre réponse ?
The host will no longer see it, and items you took are freed.|لن يراه المضيف بعد الآن، وتُلغى الأغراض التي اخترتها.|L'organisateur ne la verra plus, et ce que vous apportiez est libéré.
Remove|احذف|Supprimer
Cancel|إلغاء|Annuler
Thank you. The host can see your answer.|شكراً. يستطيع المضيف رؤية ردك.|Merci. L'organisateur voit votre réponse.
Answer saved|تم حفظ الرد|Réponse enregistrée
Answer removed|تم حذف الرد|Réponse supprimée
Answer first, then take something from the list.|أجب أولاً، ثم اختر شيئاً من القائمة.|Répondez d'abord, puis choisissez dans la liste.
Your privacy|خصوصيتك|Votre vie privée
Lammah keeps only the first name and headcount you give, for this gathering only. Only the host sees your note. No phone number, no email, no account.|تحتفظ لمّة فقط بالاسم الأول وعدد الحضور الذي تكتبه، ولهذه الجمعة فقط. ملاحظتك يراها المضيف وحده. لا رقم هاتف ولا بريد ولا حساب.|Lammah garde seulement le prénom et le nombre de personnes que vous indiquez, pour cette réunion seulement. Seul l'organisateur voit votre mot. Ni numéro, ni e-mail, ni compte.
Everything is deleted on {0}, 60 days after the gathering. You can remove your answer at any time.|يُحذف كل شيء في {0}، بعد 60 يوماً من الجمعة. ويمكنك حذف ردك في أي وقت.|Tout est supprimé le {0}, 60 jours après la réunion. Vous pouvez supprimer votre réponse à tout moment.
Only the host sees who is coming. You see the totals.|المضيف وحده يرى من سيحضر. وأنت ترى الأعداد.|Seul l'organisateur voit qui vient. Vous voyez les totaux.
Who is coming|من سيحضر|Qui vient
Share with WhatsApp|شارك عبر واتساب|Partager sur WhatsApp
The host suggests {0} per adult.|يقترح المضيف {0} لكل شخص بالغ.|L'organisateur propose {0} par adulte.
The host suggests {0} per answer.|يقترح المضيف {0} لكل رد.|L'organisateur propose {0} par réponse.
Settle it with the host directly.|تتم التسوية مع المضيف مباشرة.|À régler directement avec l'organisateur.
Loading…|جارٍ التحميل…|Chargement…
Try again|حاول مرة أخرى|Réessayer
This link is not complete. Ask the host to send it again.|هذا الرابط غير مكتمل. اطلب من المضيف إرساله مرة أخرى.|Ce lien est incomplet. Demandez à l'organisateur de le renvoyer.
Make your own gathering|أنشئ جمعتك|Créer votre réunion
About Lammah|عن لمّة|À propos de Lammah
A product of Auress Labs|من منتجات Auress Labs|Un produit d'Auress Labs
Ready|جاهز|Prêt
My gatherings|جمعاتي|Mes réunions
New gathering|جمعة جديدة|Nouvelle réunion
Settings|الإعدادات|Réglages
Plan a gathering in a minute|خطّط لجمعتك في دقيقة|Organisez une réunion en une minute
One private link for answers, a bring-list and who has paid their share. Guests need no app and no account.|رابط خاص واحد للردود وقائمة الأغراض ومن دفع حصته. الضيوف لا يحتاجون تطبيقاً ولا حساباً.|Un lien privé pour les réponses, la liste de qui apporte quoi et qui a payé sa part. Sans appli ni compte pour les invités.
What kind of gathering?|ما نوع الجمعة؟|Quel type de réunion ?
Upcoming|القادمة|À venir
Earlier|السابقة|Passées
No gatherings yet|لا جمعات بعد|Pas encore de réunion
Pick a kind above to start.|اختر نوعاً من الأعلى للبدء.|Choisissez un type ci-dessus pour commencer.
Name of the gathering|اسم الجمعة|Nom de la réunion
e.g. Friday lunch at Mum's|مثلاً: غداء الجمعة عند الوالدة|ex. Déjeuner du vendredi chez Maman
Date|التاريخ|Date
Start time|وقت البدء|Heure de début
End time (optional)|وقت الانتهاء (اختياري)|Heure de fin (facultatif)
All day|طوال اليوم|Toute la journée
Place (optional)|المكان (اختياري)|Lieu (facultatif)
e.g. Our house, Al Waab|مثلاً: بيتنا، الوعب|ex. Chez nous, Al Waab
Map link (optional)|رابط الخريطة (اختياري)|Lien de carte (facultatif)
Paste a Google Maps, Apple Maps, Waze or OpenStreetMap link.|الصق رابطاً من خرائط Google أو Apple أو Waze أو OpenStreetMap.|Collez un lien Google Maps, Plans d'Apple, Waze ou OpenStreetMap.
That map link is not from a map app we know, so it was left out.|رابط الخريطة ليس من تطبيق خرائط نعرفه، لذا لم يُضَف.|Ce lien ne vient pas d'une appli de carte connue, il a été retiré.
Your name, as guests know you|اسمك كما يعرفك الضيوف|Votre nom, tel que les invités vous connaissent
A note for guests (optional)|ملاحظة للضيوف (اختياري)|Un mot pour les invités (facultatif)
Items to bring|الأغراض المطلوبة|Ce qu'il faut apporter
One per line. Add ×2 for two people to bring it.|غرض في كل سطر. أضف ×2 ليحضره شخصان.|Un par ligne. Ajoutez ×2 pour que deux personnes l'apportent.
Share the cost|تقسيم التكلفة|Partager les frais
No money involved|بدون مبالغ|Pas d'argent
A fixed share|حصة ثابتة|Une part fixe
Amount|المبلغ|Montant
Currency|العملة|Devise
Per adult coming|لكل شخص بالغ يحضر|Par adulte présent
Per answer|لكل رد|Par réponse
Show guests who else is coming|اعرض للضيوف من سيحضر غيرهم|Montrer aux invités qui d'autre vient
Off by default: guests see only the totals.|مُطفأ افتراضياً: يرى الضيوف الأعداد فقط.|Désactivé par défaut : les invités ne voient que les totaux.
Create and get the link|أنشئ واحصل على الرابط|Créer et obtenir le lien
Save changes|احفظ التغييرات|Enregistrer
Edit|تعديل|Modifier
Edit the gathering|عدّل الجمعة|Modifier la réunion
Edit the list|عدّل القائمة|Modifier la liste
Refresh|تحديث|Actualiser
Delete the gathering|احذف الجمعة|Supprimer la réunion
Delete this gathering now?|حذف هذه الجمعة الآن؟|Supprimer cette réunion maintenant ?
Every answer, the list and the paid ticks are deleted for everyone. The link stops working.|تُحذف كل الردود والقائمة وعلامات الدفع للجميع، ويتوقف الرابط عن العمل.|Toutes les réponses, la liste et les coches de paiement sont supprimées pour tous. Le lien ne marche plus.
Delete|احذف|Supprimer
Deleted|تم الحذف|Supprimé
Saved|تم الحفظ|Enregistré
Copy|نسخ|Copier
Copied|تم النسخ|Copié
Copy this link|انسخ هذا الرابط|Copiez ce lien
Send the invitation|أرسل الدعوة|Envoyer l'invitation
Guest link|رابط الضيوف|Lien des invités
Anyone with this link can answer. Send it only to the people you invite.|أي شخص لديه هذا الرابط يستطيع الرد. أرسله فقط لمن تدعوهم.|Toute personne qui a ce lien peut répondre. Envoyez-le seulement à vos invités.
Invite on WhatsApp|ادعُ عبر واتساب|Inviter sur WhatsApp
Show the QR code|اعرض رمز QR|Afficher le QR code
Scan to answer|امسح للرد|Scannez pour répondre
Manage from another phone|أدِر من هاتف آخر|Gérer depuis un autre téléphone
This is your host link. Anyone with it can change or delete the gathering, so keep it to yourself.|هذا رابط المضيف. من يملكه يستطيع تعديل الجمعة أو حذفها، فاحتفظ به لنفسك.|Ceci est votre lien d'organisateur. Avec lui, on peut modifier ou supprimer la réunion : gardez-le pour vous.
Copy the host link|انسخ رابط المضيف|Copier le lien d'organisateur
No answers yet|لا ردود بعد|Pas encore de réponse
Send the link and answers appear here.|أرسل الرابط وستظهر الردود هنا.|Envoyez le lien, les réponses s'afficheront ici.
Invited, no answer yet|مدعوون لم يردّوا بعد|Invités sans réponse
Remind on WhatsApp|ذكّر عبر واتساب|Relancer sur WhatsApp
Invite list|قائمة المدعوين|Liste des invités
Names only, one per line. Only you see this list, to know who has not answered.|أسماء فقط، اسم في كل سطر. أنت وحدك ترى هذه القائمة لتعرف من لم يرد.|Des noms seulement, un par ligne. Vous seul voyez cette liste, pour savoir qui n'a pas répondu.
Edit the invite list|عدّل قائمة المدعوين|Modifier la liste des invités
Remove this answer?|حذف هذا الرد؟|Supprimer cette réponse ?
Remove {0}'s answer. Items they took are freed.|حذف رد {0}. تُلغى الأغراض التي اختارها.|Supprimer la réponse de {0}. Ce qu'il apportait est libéré.
Who brings it?|من سيحضره؟|Qui l'apporte ?
Nobody yet|لا أحد بعد|Personne pour l'instant
Assign|عيّن|Attribuer
Free it|ألغِ التعيين|Libérer
Hi! Just a reminder about {0}. Can you tell me if you are coming?|مرحباً! تذكير بـ {0}. هل تخبرني إن كنت ستحضر؟|Bonjour ! Petit rappel pour {0}. Pouvez-vous me dire si vous venez ?
Paid|مدفوع|Payé
Not yet|لم يدفع|Pas encore
How|الطريقة|Comment
cash|نقداً|espèces
transfer|تحويل|virement
other|أخرى|autre
Expected|المتوقع|Prévu
Ticked as paid|المؤشَّر كمدفوع|Coché payé
Still to settle|المتبقي|Reste à régler
Ticks are only for you. Guests never see them, and Lammah never takes or sends money.|العلامات لك وحدك. لا يراها الضيوف، ولمّة لا تأخذ ولا ترسل أي أموال.|Les coches sont pour vous seul. Les invités ne les voient pas, et Lammah ne prend ni n'envoie d'argent.
No cost to share for this gathering.|لا تكلفة مقسّمة لهذه الجمعة.|Pas de frais à partager pour cette réunion.
Set a share|حدّد حصة|Fixer une part
Export the guest list (CSV)|صدّر قائمة الضيوف (CSV)|Exporter la liste (CSV)
Status|الحالة|Statut
Note|ملاحظة|Note
Items|الأغراض|Articles
Share due|الحصة المستحقة|Part due
Deleted automatically on {0}|يُحذف تلقائياً في {0}|Supprimé automatiquement le {0}
Gatherings on this phone|الجمعات على هذا الهاتف|Réunions sur ce téléphone
Your host links are kept only in this browser. If you clear it, open the gathering again from the host link you copied.|روابط المضيف محفوظة في هذا المتصفح فقط. إذا مسحته، افتح الجمعة مرة أخرى من رابط المضيف الذي نسخته.|Vos liens d'organisateur restent seulement dans ce navigateur. Si vous l'effacez, rouvrez la réunion avec le lien d'organisateur copié.
Forget on this phone|انسَ على هذا الهاتف|Oublier sur ce téléphone
Privacy|الخصوصية|Confidentialité
Lammah keeps each gathering on our server only until 60 days after it ends, then deletes it by itself. Guests give a first name and a headcount; no phone numbers, emails or accounts. We never send messages for you: WhatsApp opens with the text ready, and you tap send.|تحتفظ لمّة بكل جمعة على خادمنا حتى 60 يوماً بعد انتهائها فقط، ثم يحذفها تلقائياً. يكتب الضيوف الاسم الأول وعدد الحضور فقط؛ بلا أرقام هواتف أو بريد أو حسابات. لا نرسل رسائل نيابة عنك: يفتح واتساب والنص جاهز، وأنت تضغط إرسال.|Lammah garde chaque réunion sur notre serveur seulement jusqu'à 60 jours après sa fin, puis la supprime tout seul. Les invités donnent un prénom et un nombre de personnes ; ni numéro, ni e-mail, ni compte. Nous n'envoyons jamais de message pour vous : WhatsApp s'ouvre avec le texte prêt, et vous touchez Envoyer.
Gathering created. Now send the link.|تم إنشاء الجمعة. أرسل الرابط الآن.|Réunion créée. Envoyez maintenant le lien.
Back|رجوع|Retour
Opened from the host link|فُتحت من رابط المضيف|Ouverte depuis le lien d'organisateur
That host link does not work. It may be wrong, or the gathering was deleted.|رابط المضيف لا يعمل. ربما هو خاطئ أو حُذفت الجمعة.|Ce lien d'organisateur ne marche pas. Il est peut-être faux, ou la réunion a été supprimée.
Sports games|المباريات الرياضية|Matchs de sport
For football, padel or any sports group, use Beenatna: teams, payments and scores are built in.|لكرة القدم أو البادل أو أي مجموعة رياضية، استخدم بيناتنا: الفرق والمدفوعات والنتائج جاهزة فيه.|Pour le foot, le padel ou tout groupe de sport, utilisez Beenatna : équipes, paiements et scores inclus.
Open Beenatna|افتح بيناتنا|Ouvrir Beenatna
{0} going|{0} سيحضرون|{0} viennent
{0} maybe|{0} ربما|{0} peut-être
{0} not coming|{0} لن يحضروا|{0} ne viennent pas
Auress Labs runs Lammah and keeps this data. It is stored with our hosting provider, Cloudflare, possibly outside Qatar, and Cloudflare uses it only on our instructions.|تدير Auress Labs لمّة وتحتفظ بهذه البيانات. وهي مخزّنة لدى مزوّد الاستضافة لدينا، Cloudflare، وقد تكون خارج قطر، ولا تستخدمها Cloudflare إلا وفق تعليماتنا.|Auress Labs gère Lammah et conserve ces données. Elles sont stockées chez notre hébergeur, Cloudflare, peut-être hors du Qatar, et Cloudflare ne les utilise que selon nos instructions.
To see, correct or delete your data, or to complain, contact us|للاطلاع على بياناتك أو تصحيحها أو حذفها، أو لتقديم شكوى، تواصل معنا|Pour consulter, corriger ou supprimer vos données, ou faire une réclamation, contactez-nous
Full privacy notice|إشعار الخصوصية الكامل|Politique de confidentialité complète
We use it only so the host can plan this gathering. By sending your answer, you agree to this.|نستخدمها فقط ليتمكّن المضيف من التحضير لهذه الجمعة. بإرسال ردّك، فإنك توافق على ذلك.|Nous l'utilisons seulement pour que l'organisateur prépare cette réunion. En envoyant votre réponse, vous l'acceptez.
We store your gathering only to run its link. We never sell it, never use it for advertising and never message your guests.|نخزّن جمعتك فقط لتشغيل رابطها. لا نبيعها أبداً، ولا نستخدمها للإعلانات، ولا نراسل ضيوفك.|Nous gardons votre réunion uniquement pour faire fonctionner son lien. Nous ne la vendons jamais, ne l'utilisons pas pour de la publicité et n'écrivons jamais à vos invités.
Please only add what your guests would expect: no ID numbers, health details or bank details.|يرجى إضافة ما يتوقعه ضيوفك فقط: لا أرقام هويات، ولا معلومات صحية، ولا بيانات بنكية.|N'ajoutez que ce que vos invités attendent : ni numéro d'identité, ni détail de santé, ni coordonnées bancaires.
Please don't include health or other sensitive details.|يرجى عدم كتابة معلومات صحية أو أي تفاصيل حساسة أخرى.|Merci de ne pas indiquer d'informations de santé ou d'autres détails sensibles.
`);
})();
