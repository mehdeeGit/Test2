/* Sandouq: daily cash book for restaurants. Plain JS, no build step.
   Money is stored as integer cents (data.v = 2). Every value written into HTML goes through esc().
   Sales figures stay in this browser (localStorage); only log-in goes to the account server. */
'use strict';
const T={
app_name:['Sandouq','Sandouq','صندوق'],
tagline:['Daily cash book for your restaurant','Le livre de caisse de votre restaurant','دفتر الصندوق اليومي لمطعمك'],
login:['Log in','Connexion','تسجيل الدخول'],
phone:['Phone number','Numéro de téléphone','رقم الهاتف'],
pin:['PIN','Code PIN','الرمز السري'],
pin6:['PIN (6 digits)','Code PIN (6 chiffres)','الرمز السري (6 أرقام)'],
old_pin:['Current PIN','PIN actuel','الرمز الحالي'],
new_pin:['New PIN (6 digits)','Nouveau PIN (6 chiffres)','الرمز الجديد (6 أرقام)'],
first_time:['First time? Set up the owner account','Première fois ? Créer le compte propriétaire','أول مرة؟ أنشئ حساب المالك'],
back_login:['Back to log in','Retour à la connexion','العودة لتسجيل الدخول'],
name:['Name','Nom','الاسم'],
email:['Email (for the owner)','E-mail (propriétaire)','البريد الإلكتروني (للمالك)'],
setup_code:['Setup code','Code d’installation','رمز الإعداد'],
create_owner:['Create owner account','Créer le compte propriétaire','إنشاء حساب المالك'],
logout:['Log out','Déconnexion','خروج'],
change_pin_title:['Choose a new PIN','Choisissez un nouveau PIN','اختر رمزًا سريًا جديدًا'],
save:['Save','Enregistrer','حفظ'],
today:['Today','Aujourd’hui','اليوم'],
cash:['Cash count','Comptage caisse','جرد الصندوق'],
purchases:['Purchases','Achats','المشتريات'],
dashboard:['Dashboard','Tableau de bord','لوحة المتابعة'],
settings:['Settings','Réglages','الإعدادات'],
sections:['Sections','Sections','الأقسام'],
language:['Language','Langue','اللغة'],
skip:['Skip to content','Aller au contenu','انتقل إلى المحتوى'],
date:['Date','Date','التاريخ'],
revenue:['Revenue','Recette','الإيراد'],
float:['Cash set aside','Caisse mise de côté','الصندوق المحجوز'],
float_hint:['Cash taken out of the drawer today (to the bank, the safe or the owner).','Espèces retirées de la caisse aujourd’hui (banque, coffre ou propriétaire).','النقد المسحوب من الدرج اليوم (للبنك أو الخزنة أو المالك).'],
total_purchases:['Total purchases','Total achats','إجمالي المشتريات'],
start_cash:['Cash at start of day','Espèces en début de journée','النقد في بداية اليوم'],
expected:['Expected cash in drawer','Espèces attendues en caisse','النقد المتوقع في الدرج'],
opening_balance:['Opening cash balance','Solde de caisse d’ouverture','الرصيد النقدي الافتتاحي'],
opening_locked:['The opening balance is fixed because a day has been closed. Add a dated cash adjustment instead.','Le solde d’ouverture est figé car une journée a été clôturée. Ajoutez plutôt un ajustement daté.','الرصيد الافتتاحي ثابت لأن يومًا أُغلق. أضف تعديلًا نقديًا مؤرخًا بدلًا من ذلك.'],
adjustments:['Cash adjustments','Ajustements de caisse','تعديلات نقدية'],
adj_amount:['Amount (use − for money taken out)','Montant (− pour un retrait)','المبلغ (− للمبلغ المسحوب)'],
adj_add:['Add adjustment','Ajouter l’ajustement','إضافة التعديل'],
adj_after:['Choose a date after the last closed day ({d}).','Choisissez une date après la dernière journée clôturée ({d}).','اختر تاريخًا بعد آخر يوم مغلق ({d}).'],
before_closed:['This day is before the last closed day ({d}), so it cannot be changed. To change it, the owner reopens the later days first, newest first.','Cette journée précède la dernière journée clôturée ({d}) et ne peut pas être modifiée. Pour la modifier, le propriétaire rouvre d’abord les journées suivantes, de la plus récente à la plus ancienne.','هذا اليوم قبل آخر يوم مغلق ({d})، لذا لا يمكن تغييره. لتغييره، يعيد المالك فتح الأيام اللاحقة أولًا، من الأحدث إلى الأقدم.'],
open:['Open','Ouvert','مفتوح'],
closed:['Closed','Clôturé','مغلق'],
close_day:['Close day','Clôturer la journée','إغلاق اليوم'],
reopen_day:['Reopen day (owner)','Rouvrir (propriétaire)','إعادة فتح اليوم (المالك)'],
day_locked:['This day is closed and locked.','Cette journée est clôturée.','هذا اليوم مغلق.'],
not_counted_close:['The cash has not been counted for this day. Close it anyway?','Les espèces n’ont pas été comptées ce jour. Clôturer quand même ?','لم يُعدّ النقد لهذا اليوم. هل تريد الإغلاق على أي حال؟'],
supplier:['Supplier','Fournisseur','المورّد'],
category:['Category','Catégorie','الفئة'],
amount:['Amount','Montant','المبلغ'],
note:['Note','Note','ملاحظة'],
add:['Add purchase','Ajouter l’achat','إضافة الشراء'],
remove:['Remove','Supprimer','حذف'],
remove_purchase:['Remove this purchase?','Supprimer cet achat ?','حذف هذا الشراء؟'],
none_yet:['No purchases for this day yet.','Aucun achat pour cette journée.','لا توجد مشتريات لهذا اليوم بعد.'],
denomination:['Note or coin','Billet ou pièce','ورقة أو قطعة'],
quantity:['How many','Nombre','العدد'],
qty_of:['How many of {d}','Nombre de {d}','عدد {d}'],
subtotal:['Subtotal','Sous-total','المجموع الفرعي'],
counted:['Counted cash','Espèces comptées','النقد المعدود'],
not_counted:['Not counted yet','Pas encore compté','لم يُعدّ بعد'],
clear_count:['Clear count','Effacer le comptage','مسح العدّ'],
variance:['Variance','Écart','الفرق'],
variance_hint:['Counted cash minus expected cash. Each day starts from the previous day’s counted cash.','Espèces comptées moins espèces attendues. Chaque jour part des espèces comptées la veille.','النقد المعدود ناقص النقد المتوقع. كل يوم يبدأ من نقد اليوم السابق المعدود.'],
month:['Month','Mois','الشهر'],
purchases_pct:['Purchases % of revenue','Achats en % de la recette','المشتريات % من الإيراد'],
days_closed:['Days closed','Jours clôturés','أيام مغلقة'],
total_variance:['Total variance (counted days)','Écart total (jours comptés)','إجمالي الفرق (الأيام المعدودة)'],
chart_label:['Revenue and purchases per day for the month','Recette et achats par jour pour le mois','الإيراد والمشتريات لكل يوم في الشهر'],
export_csv:['Export days (CSV)','Exporter les jours (CSV)','تصدير الأيام (CSV)'],
export_pur:['Export purchases (CSV)','Exporter les achats (CSV)','تصدير المشتريات (CSV)'],
csv_sep:['CSV format','Format CSV','تنسيق CSV'],
csv_comma:['Comma (,) with 1234.50','Virgule (,) avec 1234.50','فاصلة (,) مع 1234.50'],
csv_semi:['Semicolon (;) with 1234,50 (Excel in French)','Point-virgule (;) avec 1234,50 (Excel en français)','فاصلة منقوطة (;) مع 1234,50'],
print:['Print day report','Imprimer le rapport','طباعة تقرير اليوم'],
restaurant:['Restaurant','Restaurant','المطعم'],
rest_name_en:['Restaurant name (English)','Nom du restaurant (anglais)','اسم المطعم (إنجليزي)'],
rest_name_fr:['Restaurant name (French)','Nom du restaurant (français)','اسم المطعم (فرنسي)'],
rest_name_ar:['Restaurant name (Arabic)','Nom du restaurant (arabe)','اسم المطعم (عربي)'],
logo:['Logo (PNG or JPEG)','Logo (PNG ou JPEG)','الشعار (PNG أو JPEG)'],
remove_logo:['Remove logo','Retirer le logo','إزالة الشعار'],
currency:['Currency','Devise','العملة'],
currency_label:['Currency label','Libellé de la devise','رمز العملة'],
denoms:['Notes and coins (custom)','Billets et pièces (personnalisé)','الأوراق والقطع (مخصص)'],
denoms_hint:['Values separated by spaces, for example: 500 200 100 50 0.5','Valeurs séparées par des espaces, par exemple : 500 200 100 50 0,5','قيم مفصولة بمسافات، مثلًا: 500 200 100 50 0.5'],
custom:['Other (custom)','Autre (personnalisé)','أخرى (مخصص)'],
staff:['Staff accounts (max 4 in total)','Comptes du personnel (4 au total)','حسابات الموظفين (4 كحد أقصى)'],
role:['Role','Rôle','الدور'],
owner:['Owner','Propriétaire','المالك'],
manager:['Manager','Gérant','مدير'],
cashier:['Cashier','Caissier','أمين صندوق'],
temp_pin:['Temporary PIN','PIN temporaire','رمز مؤقت'],
temp_pin6:['Temporary PIN (6 digits)','PIN temporaire (6 chiffres)','رمز مؤقت (6 أرقام)'],
add_staff:['Add staff','Ajouter un membre','إضافة موظف'],
reset_pin:['Reset PIN','Réinitialiser le PIN','إعادة تعيين الرمز'],
deactivate:['Deactivate','Désactiver','تعطيل'],
activate:['Activate','Activer','تفعيل'],
del_staff:['Delete','Supprimer','حذف'],
confirm_del_staff:['Delete {n} and their personal data? This cannot be undone.','Supprimer {n} et ses données personnelles ? C’est définitif.','حذف {n} وبياناته الشخصية؟ لا يمكن التراجع.'],
my_data:['Download my data','Télécharger mes données','تنزيل بياناتي'],
del_me:['Delete my account','Supprimer mon compte','حذف حسابي'],
confirm_del_me:['Delete your account and personal data from the server? This cannot be undone.','Supprimer votre compte et vos données personnelles du serveur ? C’est définitif.','حذف حسابك وبياناتك الشخصية من الخادم؟ لا يمكن التراجع.'],
confirm_del_owner:['Delete the Sandouq account for everyone (you and all staff)? This cannot be undone. Sales figures saved in this browser are not deleted.','Supprimer le compte Sandouq pour tous (vous et toute l’équipe) ? C’est définitif. Les chiffres enregistrés dans ce navigateur ne sont pas supprimés.','حذف حساب صندوق للجميع (أنت وكل الموظفين)؟ لا يمكن التراجع. أرقام المبيعات المحفوظة في هذا المتصفح لا تُحذف.'],
enter_pin:['Enter your PIN to confirm','Saisissez votre PIN pour confirmer','أدخل رمزك السري للتأكيد'],
cancel:['Cancel','Annuler','إلغاء'],
reset_pin_for:['Reset PIN for {n}','Réinitialiser le PIN de {n}','إعادة تعيين رمز {n}'],
temp_pin_note:['{n} logs in once with this PIN, then chooses their own.','{n} se connecte une fois avec ce PIN, puis choisit le sien.','يسجّل {n} الدخول مرة واحدة بهذا الرمز، ثم يختار رمزه الخاص.'],
deleted:['Account deleted.','Compte supprimé.','تم حذف الحساب.'],
inactive:['inactive','inactif','معطّل'],
account:['Your account','Votre compte','حسابك'],
backup:['Backup and restore','Sauvegarde et restauration','نسخ احتياطي واستعادة'],
backup_export:['Download backup','Télécharger la sauvegarde','تنزيل النسخة'],
backup_import:['Restore from backup','Restaurer une sauvegarde','استعادة من نسخة'],
undo_restore:['Undo last restore','Annuler la dernière restauration','التراجع عن آخر استعادة'],
confirm_undo:['Put back the data that was on this device before the last restore?','Remettre les données présentes avant la dernière restauration ?','إعادة البيانات التي كانت على هذا الجهاز قبل آخر استعادة؟'],
backup_note:['Your sales figures stay on this device. Download a backup at least once a week and keep it somewhere safe.','Vos chiffres restent sur cet appareil. Téléchargez une sauvegarde au moins une fois par semaine et gardez-la en lieu sûr.','أرقامك تبقى على هذا الجهاز. نزّل نسخة احتياطية مرة في الأسبوع على الأقل واحفظها في مكان آمن.'],
backup_none:['You have not downloaded a backup yet.','Vous n’avez encore téléchargé aucune sauvegarde.','لم تنزّل أي نسخة احتياطية بعد.'],
backup_days:['Last backup {n} days ago.','Dernière sauvegarde il y a {n} jours.','آخر نسخة احتياطية قبل {n} يومًا.'],
backup_ok:['Last backup: {d}.','Dernière sauvegarde : {d}.','آخر نسخة احتياطية: {d}.'],
saved:['Saved','Enregistré','تم الحفظ'],
restored:['Backup restored','Sauvegarde restaurée','تمت الاستعادة'],
confirm_restore:['Replace all data on this device with this backup ({n} days, {a} to {b})? You can undo this afterwards.','Remplacer toutes les données de cet appareil par cette sauvegarde ({n} jours, du {a} au {b}) ? Vous pourrez annuler ensuite.','استبدال كل البيانات على هذا الجهاز بهذه النسخة ({n} يومًا، من {a} إلى {b})؟ يمكنك التراجع بعد ذلك.'],
e_backup:['This file is not a valid Sandouq backup. Nothing was changed.','Ce fichier n’est pas une sauvegarde Sandouq valide. Rien n’a été modifié.','هذا الملف ليس نسخة صندوق صالحة. لم يتغير شيء.'],
e_amount:['Enter an amount like 1500 or 1500.50, with no letters and no minus sign.','Saisissez un montant comme 1500 ou 1500,50, sans lettres ni signe moins.','أدخل مبلغًا مثل 1500 أو 1500.50، بدون حروف أو إشارة سالب.'],
e_amount_pos:['Enter an amount greater than zero.','Saisissez un montant supérieur à zéro.','أدخل مبلغًا أكبر من صفر.'],
e_qty:['Enter a whole number, for example 3.','Saisissez un nombre entier, par exemple 3.','أدخل عددًا صحيحًا، مثلًا 3.'],
e_denoms:['Enter between 1 and 20 different values, like 500 200 100 0.5.','Saisissez de 1 à 20 valeurs différentes, comme 500 200 100 0,5.','أدخل من 1 إلى 20 قيمة مختلفة، مثل 500 200 100 0.5.'],
e_storage:['Could not save on this device (storage full or blocked).','Impossible d’enregistrer sur cet appareil (stockage plein ou bloqué).','تعذّر الحفظ على هذا الجهاز (المساحة ممتلئة أو محظورة).'],
e_invalid_credentials:['Wrong phone number or PIN.','Téléphone ou PIN incorrect.','رقم الهاتف أو الرمز غير صحيح.'],
e_locked:['Too many attempts. Wait a few minutes and try again.','Trop d’essais. Patientez quelques minutes puis réessayez.','محاولات كثيرة. انتظر بضع دقائق ثم حاول من جديد.'],
e_owner_exists:['The owner account already exists.','Le compte propriétaire existe déjà.','حساب المالك موجود بالفعل.'],
e_bad_setup_code:['Wrong setup code.','Code d’installation incorrect.','رمز الإعداد غير صحيح.'],
e_bad_pin:['PIN must be 6 digits.','Le PIN doit avoir 6 chiffres.','يجب أن يتكون الرمز من 6 أرقام.'],
e_wrong_pin:['Wrong PIN.','PIN incorrect.','الرمز السري غير صحيح.'],
e_weak_pin:['This PIN is too easy to guess. Avoid 123456, 000000 and the end of your phone number.','Ce PIN est trop facile à deviner. Évitez 123456, 000000 et la fin de votre numéro.','هذا الرمز سهل التخمين. تجنّب 123456 و000000 وآخر أرقام هاتفك.'],
e_bad_email:['Enter a valid email or leave it empty.','E-mail invalide : corrigez-le ou laissez vide.','أدخل بريدًا إلكترونيًا صحيحًا أو اتركه فارغًا.'],
e_not_found:['This account no longer exists.','Ce compte n’existe plus.','هذا الحساب لم يعد موجودًا.'],
e_bad_phone:['Enter a valid phone number.','Numéro de téléphone invalide.','أدخل رقم هاتف صحيحًا.'],
e_user_limit:['Maximum of 4 accounts reached.','Maximum de 4 comptes atteint.','تم بلوغ الحد الأقصى (4 حسابات).'],
e_forbidden:['Only the owner can do this.','Réservé au propriétaire.','للمالك فقط.'],
e_unauthorized:['Session expired. Please log in again.','Session expirée. Reconnectez-vous.','انتهت الجلسة. سجّل الدخول من جديد.'],
e_duplicate:['This phone number is already used.','Ce numéro est déjà utilisé.','رقم الهاتف مستخدم بالفعل.'],
e_network:['No connection. Check your internet.','Pas de connexion internet.','لا يوجد اتصال بالإنترنت.'],
e_generic:['Something went wrong.','Une erreur est survenue.','حدث خطأ ما.'],
rec_title:['Sandouq could not open your data','Sandouq n’a pas pu ouvrir vos données','تعذّر على صندوق فتح بياناتك'],
rec_text:['Your data has not been deleted. Download it first, then send the file to Auress Labs or reset the app.','Vos données n’ont pas été supprimées. Téléchargez-les d’abord, puis envoyez le fichier à Auress Labs ou réinitialisez l’application.','لم تُحذف بياناتك. نزّلها أولًا، ثم أرسل الملف إلى أوريس لابز أو أعد ضبط التطبيق.'],
rec_download:['Download raw data','Télécharger les données brutes','تنزيل البيانات الخام'],
rec_reset:['Reset the app','Réinitialiser l’application','إعادة ضبط التطبيق'],
rec_confirm:['Start again with an empty book? A copy of the current data is kept on this device.','Recommencer avec un livre vide ? Une copie des données actuelles est gardée sur cet appareil.','البدء بدفتر فارغ؟ تُحفظ نسخة من البيانات الحالية على هذا الجهاز.'],
pilot:['Sandouq is in early access, free while we test it with the first restaurants. To set up your restaurant, ask us for a setup code.','Sandouq est en accès anticipé, gratuit pendant nos essais avec les premiers restaurants. Pour créer votre restaurant, demandez-nous un code d’installation.','صندوق في مرحلة الوصول المبكر، مجاناً خلال تجربته مع أول المطاعم. لإعداد مطعمك، اطلب منا رمز الإعداد.'],pilot_ask:['Ask to join','Demander à rejoindre','اطلب الانضمام'],
pilot_msg:['I would like to join Sandouq early access for my restaurant.','Je souhaite rejoindre l’accès anticipé de Sandouq pour mon restaurant.','أودّ الانضمام إلى الوصول المبكر لتطبيق صندوق لمطعمي.'],
c_food:['Food','Alimentation','مواد غذائية'],
c_bread:['Bread','Pain','خبز'],
c_meat:['Meat','Viande','لحوم'],
c_veg:['Vegetables','Légumes','خضر'],
c_drinks:['Drinks','Boissons','مشروبات'],
c_cleaning:['Cleaning','Entretien','تنظيف'],
c_utilities:['Utilities','Charges','فواتير'],
c_transport:['Transport','Transport','نقل'],
c_wages:['Wages and advances','Salaires et avances','أجور وسلف'],
c_other:['Other','Autre','أخرى'],
by:['by Auress Labs','par Auress Labs','من أوريس لابز']
};
const CATS=['food','bread','meat','veg','drinks','cleaning','utilities','transport','wages','other'];
/* Notes and coins in cents, largest first. */
const PRESETS={
QAR:[50000,20000,10000,5000,1000,500,100],
DZD:[200000,100000,50000,20000,10000,5000,2000,1000,500],
MAD:[20000,10000,5000,2000,1000,500,200,100,50],
TND:[5000,2000,1000,500,200,100,50,20,10],
SAR:[50000,20000,10000,5000,1000,500,200,100,50,25]
};
const LEGACY_DENOMS=[200000,100000,50000,20000,10000,5000,2000,1000,500]; // the v1 list (DZD) in cents
const MAX_CENTS=1e13, MAX_QTY=1e6, MAX_DAYS=20000, MAX_PURCH=500, MAX_ADJ=1000, MAX_LOGO=400000;
const DAY_RE=/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const LANGS=['en','fr','ar'];
const LS={data:'sq_data_v1',prev:'sq_data_prev',pre:'sq_data_v1_pre_v2',broken:'sq_data_broken',sess:'sq_session_v1',lang:'sq_lang_v1',bk:'sq_last_backup',csv:'sq_csv_sep'};
const SB_URL='https://ptbdpvgzrvcisknzoemt.supabase.co';
const SB_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB0YmRwdmd6cnZjaXNrbnpvZW10Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY1NzA2NTMsImV4cCI6MjExMjE0NjY1M30.90EDiDHc0d-doepWERlWFbgMq8lUCEIQrrT1I8XZLpA'; // public anon key: the server only exposes sq_* functions

const isInt=(n,min,max)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=min&&n<=max;
const str=(s,max)=>typeof s==='string'?s.slice(0,max):'';

const Core={
isoToday(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')},
emptyData(cur){cur=cur||'QAR';return {v:2,opening:0,adj:[],days:{},settings:{names:{en:'',fr:'',ar:''},logo:'',currency:cur,preset:PRESETS[cur]?cur:'custom',denoms:(PRESETS[cur]||PRESETS.QAR).slice()}}},
emptyDay(){return {revenue:0,float:0,closed:false,counted:false,count:{},purchases:[],snap:null}},
day(data,d){return data.days[d]||Core.emptyDay()},
/* Strict amount parser. Returns integer cents, or null when the text is not a clear amount.
   Accepts 1500, 1500.5, 1500,50, 1 500,50, 1.500 / 1,500 / 1.500.000 (thousands). Rejects -5, 1e3, 0x10, 1.234,56 and anything else. */
parse(v){let s=String(v==null?'':v).replace(/[\s    ]/g,'');
 s=s.replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-0x660)).replace(/٫/g,',').replace(/٬/g,'');
 if(!s)return null;let whole,frac='';
 let m=/^(\d+)(?:[.,](\d{1,2}))?$/.exec(s);
 if(m){whole=m[1];frac=m[2]||''}
 else if((m=/^(\d{1,3})((?:\.\d{3})+|(?:,\d{3})+)$/.exec(s))){whole=m[1]+m[2].replace(/[.,]/g,'')}
 else return null;
 whole=whole.replace(/^0+(?=\d)/,'');if(whole.length>11)return null;
 const c=Number(whole)*100+Number((frac+'00').slice(0,2));
 return isInt(c,0,MAX_CENTS)?c:null},
parseSigned(v){let s=String(v==null?'':v).trim();let neg=false;if(/^[-−]/.test(s)){neg=true;s=s.slice(1)}const c=Core.parse(s);return c===null?null:(neg?-c:c)},
purchTotal(day){return (day.purchases||[]).reduce((s,p)=>s+p.amount,0)},
countTotal(day){const c=day.count||{};return Object.keys(c).reduce((s,k)=>s+Number(k)*c[k],0)},
/* One pass over the days in order. Each day starts from the previous day's counted cash (or its expected cash when it was not counted;
   the opening balance for the first day), plus dated adjustments. Closed days use the figures frozen when they were closed. */
ledger(data,extra){const keys=Object.keys(data.days);if(extra&&!data.days[extra])keys.push(extra);keys.sort();
 const adj=(data.adj||[]).slice().sort((a,b)=>a.date<b.date?-1:1);let ai=0,base=data.opening,out={};
 for(const k of keys){let a=0;while(ai<adj.length&&adj[ai].date<=k){a+=adj[ai].amount;ai++}
  const x=data.days[k]||Core.emptyDay();const start=base+a;let r;
  if(x.closed&&x.snap)r={start,expected:x.snap.expected,counted:x.snap.counted,variance:x.snap.variance};
  else{const exp=start+x.revenue-Core.purchTotal(x)-x.float;const cnt=x.counted?Core.countTotal(x):null;r={start,expected:exp,counted:cnt,variance:cnt===null?null:cnt-exp}}
  out[k]=r;base=r.counted!==null?r.counted:r.expected}
 return out},
snapshot(data,d){const r=Core.ledger(data,d)[d];return {expected:r.expected,counted:r.counted,variance:r.variance}},
month(data,ym){const L=Core.ledger(data);const keys=Object.keys(data.days).filter(k=>k.startsWith(ym)).sort();let rev=0,pur=0,closed=0,vari=0,counted=0;
 keys.forEach(k=>{const x=data.days[k];rev+=x.revenue;pur+=Core.purchTotal(x);if(x.closed)closed++;const v=L[k].variance;if(v!==null){vari+=v;counted++}});
 return {keys,L,rev,pur,closed,vari,counted,pct:rev>0?pur*100/rev:0}},
lastClosed(data){return Object.keys(data.days).filter(k=>data.days[k].closed).sort().pop()||''},
frozen(data,d){const l=Core.lastClosed(data);return Core.day(data,d).closed||(!!l&&d<l)},
openingLocked(data){return Object.keys(data.days).some(k=>data.days[k].closed)},
/* Fill snapshots for closed days that have none (old data), in date order so each one starts from the frozen day before it. */
freeze(data){Object.keys(data.days).sort().forEach(k=>{const x=data.days[k];if(x.closed&&!x.snap)x.snap=Core.snapshot(data,k)});return data},
/* Turn v1 data (amounts as decimal numbers) into v2 (integer cents). Missing amounts become 0; anything that is not a number is refused. */
migrate(o){const c=n=>{if(n==null||n==='')return 0;if(typeof n==='number'&&isFinite(n)&&n>=0&&n<=MAX_CENTS/100)return Math.round(n*100);throw new Error('bad:v1 amount')};
 if(!o||typeof o!=='object'||Array.isArray(o)||!o.days||typeof o.days!=='object'||Array.isArray(o.days))throw new Error('bad:v1 root');
 const src=o;const s=src.settings&&typeof src.settings==='object'?src.settings:{};
 const cur=typeof s.currency==='string'&&s.currency.trim()?s.currency.trim().slice(0,8):'DZD';
 const out={v:2,opening:c(src.opening),adj:[],days:{},settings:{names:s.names&&typeof s.names==='object'?s.names:{},logo:s.logo,currency:cur,preset:cur==='DZD'?'DZD':'custom',denoms:LEGACY_DENOMS.slice()}};
 const days=src.days&&typeof src.days==='object'?src.days:{};
 for(const k of Object.keys(days)){const x=days[k];if(!x||typeof x!=='object')continue;const count={};
  if(x.count&&typeof x.count==='object')for(const d of Object.keys(x.count)){const q=x.count[d];if(!/^\d{1,6}$/.test(d)||!isInt(q,0,MAX_QTY))throw new Error('bad:v1 count');if(q>0)count[String(Number(d)*100)]=q}
  out.days[k]={revenue:c(x.revenue),float:c(x.float),closed:x.closed===true,counted:Object.keys(count).length>0,count,
   purchases:Array.isArray(x.purchases)?x.purchases.map(p=>p&&typeof p==='object'?{id:p.id,supplier:p.supplier,category:p.category,amount:c(p.amount),note:p.note}:null).filter(Boolean):[],snap:null}}
 return out},
/* Build a clean v2 object field by field. Throws on anything that is not a valid Sandouq book. Never returns the parsed object itself. */
clean(o){const bad=f=>{throw new Error('bad:'+f)};
 if(!o||typeof o!=='object'||Array.isArray(o))bad('root');if(o.v!==2)bad('v');
 if(!isInt(o.opening,0,MAX_CENTS))bad('opening');
 const s=o.settings;if(!s||typeof s!=='object')bad('settings');
 const names={};for(const l of LANGS){const n=s.names&&s.names[l];if(n!=null&&typeof n!=='string')bad('names');names[l]=str(n||'',60).trim()}
 let logo='';if(s.logo){if(typeof s.logo!=='string'||s.logo.length>MAX_LOGO||!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(s.logo))bad('logo');logo=s.logo}
 if(typeof s.currency!=='string'||!s.currency.trim()||s.currency.length>8)bad('currency');
 const preset=s.preset==='custom'||PRESETS[s.preset]?s.preset:bad('preset');
 let denoms;if(preset==='custom'){if(!Array.isArray(s.denoms)||!s.denoms.length||s.denoms.length>20||!s.denoms.every(d=>isInt(d,1,1e8))||new Set(s.denoms).size!==s.denoms.length)bad('denoms');denoms=s.denoms.slice().sort((a,b)=>b-a)}
 else denoms=PRESETS[preset].slice();
 if(!o.days||typeof o.days!=='object'||Array.isArray(o.days))bad('days');
 const dk=Object.keys(o.days);if(dk.length>MAX_DAYS)bad('days');
 const days={};
 for(const k of dk){if(!DAY_RE.test(k))bad('day key');const x=o.days[k];if(!x||typeof x!=='object')bad('day '+k);
  if(!isInt(x.revenue,0,MAX_CENTS)||!isInt(x.float,0,MAX_CENTS))bad('amount '+k);
  if(typeof x.closed!=='boolean'||typeof x.counted!=='boolean')bad('flags '+k);
  const count={};if(!x.count||typeof x.count!=='object'||Array.isArray(x.count))bad('count '+k);
  for(const d of Object.keys(x.count)){if(!/^[1-9]\d{0,8}$/.test(d)||Number(d)>1e8||!isInt(x.count[d],0,MAX_QTY))bad('count '+k);if(x.count[d]>0)count[d]=x.count[d]}
  if(!Array.isArray(x.purchases)||x.purchases.length>MAX_PURCH)bad('purchases '+k);
  const purchases=x.purchases.map((p,i)=>{if(!p||typeof p!=='object'||!isInt(p.amount,1,MAX_CENTS)||!CATS.includes(p.category))bad('purchase '+k);
   if(p.supplier!=null&&typeof p.supplier!=='string'||p.note!=null&&typeof p.note!=='string')bad('purchase '+k);
   return {id:isInt(p.id,0,9e15)?p.id:i+1,supplier:str(p.supplier||'',60).trim(),category:p.category,amount:p.amount,note:str(p.note||'',120).trim()}});
  let snap=null;if(x.snap!=null){const z=x.snap;if(typeof z!=='object'||!isInt(z.expected,-MAX_CENTS*100,MAX_CENTS*100)||!(z.counted===null||isInt(z.counted,0,MAX_CENTS*100))||!(z.variance===null||isInt(z.variance,-MAX_CENTS*100,MAX_CENTS*100)))bad('snap '+k);snap={expected:z.expected,counted:z.counted,variance:z.variance}}
  days[k]={revenue:x.revenue,float:x.float,closed:x.closed,counted:x.counted,count,purchases,snap:x.closed?snap:null}}
 const adj=[];if(o.adj!=null){if(!Array.isArray(o.adj)||o.adj.length>MAX_ADJ)bad('adj');
  o.adj.forEach((a,i)=>{if(!a||typeof a!=='object'||!DAY_RE.test(a.date)||!isInt(a.amount,-MAX_CENTS,MAX_CENTS)||a.amount===0||(a.note!=null&&typeof a.note!=='string'))bad('adj');adj.push({id:isInt(a.id,0,9e15)?a.id:i+1,date:a.date,amount:a.amount,note:str(a.note||'',120).trim()})})}
 return Core.freeze({v:2,opening:o.opening,adj,days,settings:{names,logo,currency:s.currency.trim(),preset,denoms}})},
/* Read any stored or backed-up book: v2 is cleaned as it is, v1 (no v) is converted first. */
load(o){if(o&&typeof o==='object'&&o.v===undefined)o=Core.migrate(o);return Core.clean(o)},
csvCell(v,sep){const s=String(v==null?'':v);const safe=typeof v==='string'&&/^[=+\-@\t\r]/.test(s)&&!/^-?\d+([.,]\d+)?$/.test(s)?"'"+s:s;
 return (safe.includes(sep)||/["\r\n]/.test(safe))?'"'+safe.replace(/"/g,'""')+'"':safe},
plain(c,dec){const neg=c<0;c=Math.abs(c);const w=Math.floor(c/100),f=c%100;return (neg?'-':'')+w+(f?dec+String(f).padStart(2,'0'):'')},
csv(data,ym,title,sep){sep=sep===';'?';':',';const dec=sep===';'?',':'.';const NL='\r\n';const m=Core.month(data,ym);const P=c=>c===null?'':Core.plain(c,dec);
 const rows=[[title,ym,data.settings.currency],['date','revenue','purchases','cash_set_aside','cash_at_start','expected_cash','counted_cash','variance','status']];
 m.keys.forEach(k=>{const x=data.days[k],r=m.L[k];rows.push([k,P(x.revenue),P(Core.purchTotal(x)),P(x.float),P(r.start),P(r.expected),P(r.counted),P(r.variance),x.closed?'closed':'open'])});
 rows.push(['total',P(m.rev),P(m.pur),'','','','',P(m.vari),m.closed+'/'+m.keys.length]);
 return '﻿'+rows.map(r=>r.map(v=>Core.csvCell(v,sep)).join(sep)).join(NL)+NL},
csvPurchases(data,ym,title,sep){sep=sep===';'?';':',';const dec=sep===';'?',':'.';const NL='\r\n';
 const rows=[[title,ym,data.settings.currency],['date','supplier','category','amount','note']];const cats={};
 Object.keys(data.days).filter(k=>k.startsWith(ym)).sort().forEach(k=>data.days[k].purchases.forEach(p=>{rows.push([k,p.supplier,p.category,Core.plain(p.amount,dec),p.note]);cats[p.category]=(cats[p.category]||0)+p.amount}));
 rows.push([]);rows.push(['category','total']);CATS.forEach(c=>{if(cats[c])rows.push([c,Core.plain(cats[c],dec)])});
 return '﻿'+rows.map(r=>r.map(v=>Core.csvCell(v,sep)).join(sep)).join(NL)+NL}
};

/* ---------- state ---------- */
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"'`=]/g,c=>'&#'+c.charCodeAt(0)+';');
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}};
const lsDel=k=>{try{localStorage.removeItem(k)}catch(e){}};
function guessLang(){for(const l of (navigator.languages||[navigator.language||'']))for(const c of LANGS)if(String(l).toLowerCase().startsWith(c))return c;return 'en'}
function guessCur(){for(const l of (navigator.languages||[navigator.language||''])){const r=(String(l).split('-')[1]||'').toUpperCase();const m={QA:'QAR',DZ:'DZD',MA:'MAD',TN:'TND',SA:'SAR'}[r];if(m)return m}return 'QAR'}
let lang=lsGet(LS.lang);if(!LANGS.includes(lang))lang=lsGet(LS.data)?'fr':guessLang(); // existing books kept the old French default
let loadError=null;
/* Read the book from storage. Old (v1) books are copied untouched to sq_data_v1_pre_v2 before they are converted. */
function readStored(){const raw=lsGet(LS.data);if(!raw)return Core.emptyData(guessCur());
 const o=JSON.parse(raw);
 if(o&&typeof o==='object'&&o.v===undefined){if(!lsGet(LS.pre))lsSet(LS.pre,raw);const d=Core.load(o);lsSet(LS.data,JSON.stringify(d));return d}
 return Core.clean(o)}
let data;try{data=readStored()}catch(e){loadError=e;data=Core.emptyData(guessCur())}
let sess=null;try{const s=JSON.parse(lsGet(LS.sess));if(s&&typeof s.token==='string')sess={token:s.token,role:String(s.role||''),name:String(s.name||''),must_change_pin:s.must_change_pin===true}}catch(e){}
let view='today',date=Core.isoToday(),month=Core.isoToday().slice(0,7),authMode='login',msg='';

const t=k=>{const r=T[k];return r?r[LANGS.indexOf(lang)]:''};
const tf=(k,o)=>t(k).replace(/\{(\w+)\}/g,(_,n)=>o[n]);
const LOC={en:'en-US',fr:'fr-FR',ar:'ar-u-nu-latn'};
function fmtNum(c){const neg=c<0;c=Math.abs(c);const w=Math.floor(c/100),f=c%100;const nf=new Intl.NumberFormat(LOC[lang]);
 const dec=(nf.formatToParts(1.5).find(p=>p.type==='decimal')||{value:'.'}).value;return (neg?'−':'')+nf.format(w)+(f?dec+String(f).padStart(2,'0'):'')}
const money=c=>`<bdi class='num'>${esc(fmtNum(c||0)+' '+data.settings.currency)}</bdi>`;
const moneyText=c=>fmtNum(c||0)+' '+data.settings.currency;
const inputVal=c=>c?Core.plain(c,lang==='fr'?',':'.'):'';
const denomText=c=>fmtNum(c)+' '+data.settings.currency;
function save(){if(!lsSet(LS.data,JSON.stringify(data))){toast(t('e_storage'),1);return false}return true}
/* Every change re-reads the stored book first, so a second tab's work is never overwritten, then applies the change and saves. */
/* commit(): re-reads the saved data (another tab may have changed it), applies fn and saves. fn returns false to change
   nothing: then nothing is saved and the screen is redrawn, so a day closed meanwhile shows as locked. */
function commit(fn){try{const raw=lsGet(LS.data);if(raw)data=Core.load(JSON.parse(raw))}catch(e){}if(fn(data)===false){render();if(Core.frozen(data,date))toast(Core.day(data,date).closed?t('day_locked'):tf('before_closed',{d:Core.lastClosed(data)}));return false}return save()}
const restName=()=>data.settings.names[lang]||data.settings.names.fr||data.settings.names.en||data.settings.names.ar||t('app_name');
function errText(e){const m=String(e&&e.message||e||'');if(m==='network')return t('e_network');
 for(const k of ['invalid_credentials','locked','owner_exists','bad_setup_code','bad_pin','weak_pin','bad_email','not_found','bad_phone','user_limit','forbidden','unauthorized'])if(m.includes(k))return t('e_'+k);
 if(m.includes('duplicate')||m.includes('unique'))return t('e_duplicate');return t('e_generic')}
async function rpc(fn,args){let r;
 try{r=await fetch(SB_URL+'/rest/v1/rpc/'+fn,{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY,Authorization:'Bearer '+SB_KEY},body:JSON.stringify(args||{})})}catch(e){throw new Error('network')}
 const txt=await r.text();let j=null;try{j=txt?JSON.parse(txt):null}catch(e){}
 if(!r.ok)throw new Error((j&&j.message)||'error');return j}
/* In-page PIN dialog (never window.prompt(), which shows the PIN in clear and cannot be translated or styled).
   o: title, text, label, secret (password field), ok, danger, submit(pin) -> '' to close or an error shown in the dialog.
   Native <dialog>: focus stays inside, Esc cancels, and focus returns to the button that opened it.
   A session that ended on the server (unauthorized) closes the dialog and goes back to the login screen. */
function pinDialog(o){const opener=document.activeElement;const d=document.createElement('dialog');d.className='dlg';d.setAttribute('aria-labelledby','dlg-t');if(o.text)d.setAttribute('aria-describedby','dlg-d');
 d.innerHTML=`<form id='dlg-f' novalidate><h2 id='dlg-t'>${esc(o.title)}</h2>${o.text?`<p id='dlg-d'>${esc(o.text)}</p>`:''}<label for='dlg-i'>${esc(o.label)}</label><input id='dlg-i' name='pin' type='${o.secret?'password':'text'}' inputmode='numeric' maxlength='6' dir='ltr' autocomplete='${o.secret?'current-password':'off'}' aria-describedby='dlg-e' aria-invalid='false'><p class='ferr' id='dlg-e' role='alert'></p><div class='btns'><button type='button' class='btn sec' id='dlg-c'>${esc(t('cancel'))}</button><button class='btn${o.danger?' dng':''}' id='dlg-ok'>${esc(o.ok)}</button></div></form>`;
 document.body.appendChild(d);const i=d.querySelector('#dlg-i'),er=d.querySelector('#dlg-e'),ok=d.querySelector('#dlg-ok');
 d.addEventListener('close',()=>{d.remove();if(opener&&opener.isConnected&&opener.focus)opener.focus()});
 d.querySelector('#dlg-c').onclick=()=>d.close();
 d.querySelector('form').onsubmit=async ev=>{ev.preventDefault();if(ok.disabled)return;ok.disabled=true;let m='';
  try{m=await o.submit(i.value.trim().replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-0x660)))}catch(x){if(String(x&&x.message).includes('unauthorized')){d.close();setSess(null);msg=t('e_unauthorized');render();const ph=document.querySelector('#af input[name=phone]');if(ph)ph.focus();return}m=errText(x)}
  ok.disabled=false;if(!d.open)return;if(m){er.textContent=m;i.setAttribute('aria-invalid','true');i.select();i.focus()}else d.close()};
 i.oninput=()=>{if(er.textContent){er.textContent='';i.setAttribute('aria-invalid','false')}};
 d.showModal();i.focus()}
function setSess(s){sess=s;if(s)lsSet(LS.sess,JSON.stringify(s));else lsDel(LS.sess)}
function setLang(l){if(!LANGS.includes(l))return;lang=l;lsSet(LS.lang,l);render()}
let toastTimer;function toast(m,bad){const el=$('#toast');if(!el)return;el.textContent=m;el.className='toast show'+(bad?' bad':'');clearTimeout(toastTimer);toastTimer=setTimeout(()=>{el.className='toast'},bad?5000:2600)}
function can(p){const r=sess&&sess.role;if(p==='close'||p==='dash')return r==='owner'||r==='manager';if(p==='owner')return r==='owner';return !!r}
const roleText=r=>['owner','manager','cashier'].includes(r)?t(r):'';
function setDate(v){date=DAY_RE.test(v)?v:Core.isoToday()}
function fieldErr(input,errId,text){input.setAttribute('aria-invalid',text?'true':'false');const e=$('#'+errId);if(e)e.textContent=text||'';if(text)input.focus()}

/* ---------- views ---------- */
function head(){
 const logo=data.settings.logo?`<img class='lg' src='${esc(data.settings.logo)}' alt=''>`:`<span class='lg ini' aria-hidden='true'>${esc(Array.from(restName().trim()).slice(0,2).join('').toUpperCase())}</span>`;
 const lsel=LANGS.map(l=>`<button type='button' class='ln' data-lang='${l}' aria-pressed='${l===lang}' lang='${l}'>${l.toUpperCase()}</button>`).join('');
 return `<header class='top'>${logo}<p class='tt'><b>${esc(restName())}</b><small>${esc(t('app_name'))}<span class='by'> · ${esc(t('by'))}</span></small></p><div class='lns' role='group' aria-label='${esc(t('language'))}'>${lsel}</div></header>`}
function render(){
 const root=$('#app');const ae=document.activeElement;const key=ae&&ae!==document.body?(ae.id?'#'+ae.id:ae.dataset&&ae.dataset.v?`[data-v="${ae.dataset.v}"]`:ae.dataset&&ae.dataset.lang?`[data-lang="${ae.dataset.lang}"]`:null):null;
 try{renderInner(root)}catch(e){console.error(e);recovery(root,e);return}
 if(key){const el=document.querySelector(key);if(el&&el.focus)el.focus()}}
function renderInner(root){
 document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';document.title=t('app_name')+(sess?' · '+restName():'');
 if(loadError)throw loadError;
 if(!sess){root.innerHTML=head()+authView();bindAuth();bindLang();return}
 if(sess.must_change_pin){root.innerHTML=head()+changePinView();bindChangePin();bindLang();return}
 const tabs=['today','cash','purchases'];if(can('dash'))tabs.push('dashboard');tabs.push('settings');if(!tabs.includes(view))view='today';
 const body={today:todayView,cash:cashView,purchases:purchView,dashboard:dashView,settings:settingsView}[view];
 root.innerHTML=`<a class='skip' href='#main'>${esc(t('skip'))}</a>`+head()+`<nav class='tabs' aria-label='${esc(t('sections'))}'>${tabs.map(v=>`<button type='button' data-v='${v}'${v===view?" aria-current='page'":''}>${esc(t(v))}</button>`).join('')}</nav><main class='pg' id='main' tabindex='-1'><h1 class='vt' id='vt' tabindex='-1'>${esc(t(view))}</h1>${body()}</main>`;
 document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{view=b.dataset.v;render()});
 bindLang();({today:bindToday,cash:bindCash,purchases:bindPurch,dashboard:bindDash,settings:bindSettings}[view])()}
function bindLang(){document.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>setLang(b.dataset.lang))}
function recovery(root,e){
 document.documentElement.dir=lang==='ar'?'rtl':'ltr';
 root.innerHTML=`<main class='rec' id='main'><h1>${esc(t('rec_title'))}</h1><p>${esc(t('rec_text'))}</p><p class='mut'>${esc(String(e&&e.message||e).slice(0,120))}</p><div class='btns'><button type='button' class='btn' id='rdl'>${esc(t('rec_download'))}</button><button type='button' class='btn dng' id='rrs'>${esc(t('rec_reset'))}</button></div></main>`;
 $('#rdl').onclick=()=>{const all={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith('sq_')&&k!==LS.sess)all[k]=localStorage.getItem(k)}}catch(x){}download(JSON.stringify(all,null,1),'sandouq-raw-'+Core.isoToday()+'.json','application/json');lsSet(LS.bk,String(Date.now()))};
 $('#rrs').onclick=()=>{if(!confirm(t('rec_confirm')))return;const raw=lsGet(LS.data);if(raw)lsSet(LS.broken+'_'+Date.now(),raw);lsDel(LS.data);loadError=null;data=Core.emptyData(guessCur());render()};
 $('#rdl').focus()}
function authView(){const setup=authMode==='setup';
 return `<main class='pg narrow' id='main'><h1 class='vt'>${esc(setup?t('create_owner'):t('login'))}</h1><p class='mut'>${esc(t('tagline'))}</p>${pilotNote()}
<form id='af' autocomplete='on' novalidate>
${setup?`<label>${esc(t('name'))}<input name='name' required maxlength='80' autocomplete='name'></label>`:''}
<label>${esc(t('phone'))}<input name='phone' type='tel' inputmode='tel' required maxlength='20' autocomplete='username' dir='ltr'></label>
<label>${esc(setup?t('pin6'):t('pin'))}<input name='pin' type='password' inputmode='numeric' pattern='${setup?'[0-9]{6}':'[0-9]{4,6}'}' maxlength='6' required autocomplete='${setup?'new-password':'current-password'}' dir='ltr'></label>
${setup?`<label>${esc(t('email'))}<input name='email' type='email' maxlength='120' autocomplete='email' dir='ltr'></label><label>${esc(t('setup_code'))}<input name='code' required maxlength='64' autocomplete='off'></label>`:''}
<p class='err' id='aerr' role='alert'>${esc(msg)}</p>
<button class='btn' type='submit'>${esc(setup?t('create_owner'):t('login'))}</button></form>
<button type='button' class='lnk' id='swap'>${esc(setup?t('back_login'):t('first_time'))}</button></main>`}
// early access: a new restaurant needs a setup code from us; the link opens the contact form with the request filled in
function pilotNote(){return `<p class='pilot'>${esc(t('pilot'))} <a href='/contact/?topic=project${lang!=='en'?'&amp;lang='+lang:''}&amp;m=${encodeURIComponent(t('pilot_msg'))}'>${esc(t('pilot_ask'))}</a></p>`}
function bindAuth(){
 $('#swap').onclick=()=>{authMode=authMode==='login'?'setup':'login';msg='';render();const f=$('#af input');if(f)f.focus()};
 $('#af').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const btn=e.target.querySelector('button[type=submit]');
  if(!(authMode==='setup'?/^[0-9]{6}$/:/^[0-9]{4,6}$/).test(String(f.get('pin')))){msg=t(authMode==='setup'?'e_bad_pin':'e_invalid_credentials');$('#aerr').textContent=msg;return}
  btn.disabled=true;
  try{let r;
   if(authMode==='setup')r=await rpc('sq_setup_owner',{p_name:String(f.get('name')).trim(),p_phone:String(f.get('phone')).trim(),p_pin:f.get('pin'),p_email:String(f.get('email')||'').trim(),p_setup_code:String(f.get('code')).trim()});
   else r=await rpc('sq_login',{p_phone:String(f.get('phone')).trim(),p_pin:f.get('pin')});
   if(!r||!r.ok||typeof r.token!=='string')throw new Error(r&&r.error||'invalid_credentials');
   setSess({token:r.token,role:String(r.role||''),name:String(r.name||''),must_change_pin:r.must_change_pin===true});msg='';authMode='login';view='today';persist();render();const h=$('#vt');if(h)h.focus()
  }catch(err){msg=errText(err);$('#aerr').textContent=msg;btn.disabled=false}}}
function changePinView(){return `<main class='pg narrow' id='main'><h1 class='vt'>${esc(t('change_pin_title'))}</h1><form id='cp'><label>${esc(t('old_pin'))}<input name='o' type='password' inputmode='numeric' maxlength='6' required autocomplete='current-password' dir='ltr'></label><label>${esc(t('new_pin'))}<input name='n' type='password' inputmode='numeric' pattern='[0-9]{6}' maxlength='6' required autocomplete='new-password' dir='ltr'></label><p class='err' id='cerr' role='alert'></p><button class='btn'>${esc(t('save'))}</button></form></main>`}
function bindChangePin(){$('#cp').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);
 if(!/^[0-9]{6}$/.test(String(f.get('n')))){$('#cerr').textContent=t('e_bad_pin');return}
 try{const r=await rpc('sq_change_pin',{p_token:sess.token,p_old:f.get('o'),p_new:f.get('n')});if(r&&r.ok===false)throw new Error(r.error||'invalid_credentials');sess.must_change_pin=false;setSess(sess);render()}
 catch(err){if(String(err.message).includes('unauthorized')){setSess(null);msg=t('e_unauthorized');render();const ph=document.querySelector('#af input[name=phone]');if(ph)ph.focus();return}$('#cerr').textContent=String(err.message)==='invalid_credentials'?t('e_wrong_pin'):errText(err)}}}
async function logout(){const s=sess;setSess(null);msg='';render();try{await rpc('sq_logout',{p_token:s.token})}catch(e){}}
const dateRow=()=>`<div class='row'><label class='g'>${esc(t('date'))}<input type='date' id='dt' value='${esc(date)}' max='9999-12-31'></label></div>`;
function backupNote(){if(!Object.keys(data.days).length)return '';const last=Number(lsGet(LS.bk))||0;const n=last?Math.floor((Date.now()-last)/864e5):null;
 if(n!==null&&n<7)return '';return `<div class='note' role='status'><p>${esc(n===null?t('backup_none'):tf('backup_days',{n}))}</p><button type='button' class='btn' id='bk2'>${esc(t('backup_export'))}</button></div>`}
function todayView(){const x=Core.day(data,date),r=Core.ledger(data,date)[date];const lock=Core.frozen(data,date);
 return `${backupNote()}${dateRow()}<p class='pill ${x.closed?'c':'o'}'>${esc(x.closed?t('closed'):t('open'))}</p>
${lockMsg()}
<div class='card'><label>${esc(t('revenue'))}<input id='rev' inputmode='decimal' autocomplete='off' value='${esc(inputVal(x.revenue))}' ${lock?'disabled':''} aria-describedby='rev-e'><span class='ferr' id='rev-e'></span></label>
<label>${esc(t('float'))}<input id='flt' inputmode='decimal' autocomplete='off' value='${esc(inputVal(x.float))}' ${lock?'disabled':''} aria-describedby='flt-h flt-e'><span class='hint' id='flt-h'>${esc(t('float_hint'))}</span><span class='ferr' id='flt-e'></span></label>
<div class='kv'><span>${esc(t('start_cash'))}</span><b>${money(r.start)}</b></div>
<div class='kv'><span>${esc(t('total_purchases'))}</span><b>${money(Core.purchTotal(x))}</b></div>
<div class='kv big'><span>${esc(t('expected'))}</span><b>${money(r.expected)}</b></div>
<div class='kv'><span>${esc(t('counted'))}</span><b>${r.counted===null?esc(t('not_counted')):money(r.counted)}</b></div>
<div class='kv'><span>${esc(t('variance'))}</span><b class='${r.variance===null?'':r.variance<0?'neg':r.variance>0?'pos':''}'>${r.variance===null?'—':money(r.variance)}</b></div>
<div class='btns'>${lock?(x.closed&&date===Core.lastClosed(data)&&can('owner')?`<button type='button' class='btn sec' id='reopen'>${esc(t('reopen_day'))}</button>`:''):`<button type='button' class='btn' id='saveday'>${esc(t('save'))}</button>${can('close')?`<button type='button' class='btn sec' id='closeday'>${esc(t('close_day'))}</button>`:''}`}
<button type='button' class='btn sec' id='prt'>${esc(t('print'))}</button></div></div>`}
function lockMsg(){if(!Core.frozen(data,date))return '';const x=Core.day(data,date);return `<p class='mut' role='note'>${esc(x.closed?t('day_locked'):tf('before_closed',{d:Core.lastClosed(data)}))}</p>`}
function bindDate(){$('#dt').onchange=e=>{setDate(e.target.value);render()};const b=$('#bk2');if(b)b.onclick=doBackup}
function bindToday(){bindDate();
 const sv=()=>{const r=$('#rev').value.trim(),f=$('#flt').value.trim();const rv=r===''?0:Core.parse(r),fv=f===''?0:Core.parse(f);
  fieldErr($('#flt'),'flt-e',fv===null?t('e_amount'):'');fieldErr($('#rev'),'rev-e',rv===null?t('e_amount'):'');if(rv===null||fv===null)return false;
  return commit(d=>{if(Core.frozen(d,date))return false;const x=d.days[date]||(d.days[date]=Core.emptyDay());x.revenue=rv;x.float=fv})};
 const s=$('#saveday');if(s)s.onclick=()=>{if(sv()){render();toast(t('saved'))}};
 const c=$('#closeday');if(c)c.onclick=()=>{if(!sv())return;if(!Core.day(data,date).counted&&!confirm(t('not_counted_close')))return;
  if(commit(d=>{const x=d.days[date];if(!x||Core.frozen(d,date))return false;x.snap=Core.snapshot(d,date);x.closed=true})){render();toast(t('saved'))}};
 const o=$('#reopen');if(o)o.onclick=()=>{if(!can('owner'))return;commit(d=>{const x=d.days[date];if(x&&date===Core.lastClosed(d)){x.closed=false;x.snap=null}});render()};
 $('#prt').onclick=()=>window.print()}
function denomList(x){const ds=data.settings.denoms.slice();Object.keys(x.count||{}).map(Number).forEach(d=>{if(!ds.includes(d))ds.push(d)});return ds.sort((a,b)=>b-a)}
function cashView(){const x=Core.day(data,date),lock=Core.frozen(data,date);const r=Core.ledger(data,date)[date];
 return `${dateRow()}<div class='card'><table class='tb'><caption class='vh'>${esc(t('cash'))}</caption><thead><tr><th scope='col'>${esc(t('denomination'))}</th><th scope='col'>${esc(t('quantity'))}</th><th scope='col' class='num'>${esc(t('subtotal'))}</th></tr></thead><tbody>
${denomList(x).map(d=>{const q=(x.count||{})[d]||0;return `<tr><th scope='row'><bdi class='num'>${esc(denomText(d))}</bdi></th><td><input class='q' id='q${d}' data-d='${d}' inputmode='numeric' autocomplete='off' value='${q?esc(q):''}' ${lock?'disabled':''} aria-label='${esc(tf('qty_of',{d:denomText(d)}))}'></td><td class='num'>${money(d*q)}</td></tr>`}).join('')}</tbody></table>
<p class='ferr' id='q-e' role='alert'></p>
<div class='kv'><span>${esc(t('counted'))}</span><b>${r.counted===null?esc(t('not_counted')):money(r.counted)}</b></div>
<div class='kv'><span>${esc(t('expected'))}</span><b>${money(r.expected)}</b></div>
<div class='kv big'><span>${esc(t('variance'))}</span><b class='${r.variance===null?'':r.variance<0?'neg':r.variance>0?'pos':''}'>${r.variance===null?'—':money(r.variance)}</b></div>
<p class='hint'>${esc(t('variance_hint'))}</p>
${lock?lockMsg():`<div class='btns'><button type='button' class='btn' id='savecnt'>${esc(t('save'))}</button>${x.counted?`<button type='button' class='btn sec' id='clrcnt'>${esc(t('clear_count'))}</button>`:''}</div>`}</div>`}
function bindCash(){bindDate();
 const s=$('#savecnt');if(s)s.onclick=()=>{const count={};let badEl=null;
  document.querySelectorAll('.q').forEach(i=>{const v=i.value.trim().replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-0x660));if(v===''){i.setAttribute('aria-invalid','false');return}
   if(!/^\d{1,6}$/.test(v)){i.setAttribute('aria-invalid','true');badEl=badEl||i;return}i.setAttribute('aria-invalid','false');const n=Number(v);if(n>0)count[i.dataset.d]=n});
  if(badEl){$('#q-e').textContent=t('e_qty');badEl.focus();return}
  if(commit(d=>{if(Core.frozen(d,date))return false;const x=d.days[date]||(d.days[date]=Core.emptyDay());x.count=count;x.counted=true})){render();toast(t('saved'))}};
 const c=$('#clrcnt');if(c)c.onclick=()=>{commit(d=>{const x=d.days[date];if(x&&!Core.frozen(d,date)){x.count={};x.counted=false}});render()}}
function purchView(){const x=Core.day(data,date),lock=Core.frozen(data,date);
 return `${dateRow()}<div class='cols'><div class='card'><h2>${esc(t('purchases'))}</h2>${x.purchases.length?`<table class='tb pl'><tbody>${x.purchases.map(p=>`<tr><td>${esc(p.supplier||'—')}<br><small class='mut'>${esc(t('c_'+p.category))}${p.note?' · '+esc(p.note):''}</small></td><td class='num'>${money(p.amount)}</td><td>${lock?'':`<button type='button' class='x' data-del='${esc(p.id)}' aria-label='${esc(t('remove')+': '+(p.supplier||t('c_'+p.category))+' '+moneyText(p.amount))}'>✕</button>`}</td></tr>`).join('')}</tbody></table>`:`<p class='mut'>${esc(t('none_yet'))}</p>`}
<div class='kv'><span>${esc(t('total_purchases'))}</span><b>${money(Core.purchTotal(x))}</b></div></div>
${lock?lockMsg():`<form class='card' id='pf' novalidate><h2>${esc(t('add'))}</h2><label>${esc(t('supplier'))}<input name='s' id='ps' maxlength='60' autocomplete='off'></label>
<label>${esc(t('category'))}<select name='c' id='pc'>${CATS.map(c=>`<option value='${c}'>${esc(t('c_'+c))}</option>`).join('')}</select></label>
<label>${esc(t('amount'))}<input name='a' id='pa' inputmode='decimal' autocomplete='off' required aria-describedby='pa-e'><span class='ferr' id='pa-e'></span></label><label>${esc(t('note'))}<input name='n' id='pn' maxlength='120' autocomplete='off'></label>
<button class='btn' id='padd'>${esc(t('add'))}</button></form>`}</div>`}
function bindPurch(){bindDate();
 document.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{if(!confirm(t('remove_purchase')))return;const id=Number(b.dataset.del);commit(d=>{const x=d.days[date];if(x&&!Core.frozen(d,date))x.purchases=x.purchases.filter(p=>p.id!==id)});render();const h=$('#padd')||$('#vt');if(h)h.focus()});
 const f=$('#pf');if(f)f.onsubmit=e=>{e.preventDefault();const fd=new FormData(f);const a=Core.parse(fd.get('a'));const cat=String(fd.get('c'));
  if(a===null||a<=0){fieldErr($('#pa'),'pa-e',a===null?t('e_amount'):t('e_amount_pos'));return}fieldErr($('#pa'),'pa-e','');if(!CATS.includes(cat))return;
  const p={id:Date.now()*10+Math.floor(Math.random()*10),supplier:String(fd.get('s')).trim().slice(0,60),category:cat,amount:a,note:String(fd.get('n')).trim().slice(0,120)};
  if(commit(d=>{if(Core.frozen(d,date))return false;const x=d.days[date]||(d.days[date]=Core.emptyDay());if(x.purchases.length>=MAX_PURCH)return false;x.purchases.push(p)})){render();toast(t('saved'));const s=$('#ps');if(s)s.focus()}}}
function dashView(){const m=Core.month(data,month);const max=Math.max(1,...m.keys.map(k=>Math.max(data.days[k].revenue,Core.purchTotal(data.days[k]))));
 const bars=m.keys.map((k,i)=>{const x=data.days[k],w=100/Math.max(1,m.keys.length);const rh=x.revenue/max*100,ph=Core.purchTotal(x)/max*100;const f=n=>Number(n.toFixed(3));
  return `<rect class='r' x='${f(i*w+w*.08)}' y='${f(100-rh)}' width='${f(w*.38)}' height='${f(rh)}'/><rect class='p' x='${f(i*w+w*.5)}' y='${f(100-ph)}' width='${f(w*.38)}' height='${f(ph)}'/>`}).join('');
 const sep=lsGet(LS.csv)===';'?';':',';
 return `<div class='row'><label class='g'>${esc(t('month'))}<input type='month' id='mo' value='${esc(month)}'></label></div>
<div class='grid'><div class='card'><small>${esc(t('revenue'))}</small><b>${money(m.rev)}</b></div><div class='card'><small>${esc(t('total_purchases'))}</small><b>${money(m.pur)}</b></div>
<div class='card'><small>${esc(t('purchases_pct'))}</small><b><bdi>${esc(new Intl.NumberFormat(LOC[lang],{maximumFractionDigits:1}).format(m.pct))} %</bdi></b></div><div class='card'><small>${esc(t('days_closed'))}</small><b><bdi>${esc(m.closed+' / '+m.keys.length)}</bdi></b></div>
<div class='card'><small>${esc(t('total_variance'))}</small><b class='${m.vari<0?'neg':''}'>${m.counted?money(m.vari):'—'}</b></div></div>
<div class='card'><svg class='ch' viewBox='0 0 100 100' preserveAspectRatio='none' role='img' aria-label='${esc(t('chart_label'))}'>${bars}</svg><p class='mut'><span class='dot d1'></span>${esc(t('revenue'))} <span class='dot d2'></span>${esc(t('purchases'))}</p></div>
<div class='card noprint'><label>${esc(t('csv_sep'))}<select id='sep'><option value=','${sep===','?' selected':''}>${esc(t('csv_comma'))}</option><option value=';'${sep===';'?' selected':''}>${esc(t('csv_semi'))}</option></select></label>
<div class='btns'><button type='button' class='btn sec' id='csv'>${esc(t('export_csv'))}</button><button type='button' class='btn sec' id='csvp'>${esc(t('export_pur'))}</button></div></div>`}
function bindDash(){
 $('#mo').onchange=e=>{month=/^\d{4}-\d{2}$/.test(e.target.value)?e.target.value:month;render()};
 $('#sep').onchange=e=>lsSet(LS.csv,e.target.value===';'?';':',');
 const sep=()=>$('#sep').value;
 $('#csv').onclick=()=>download(Core.csv(data,month,restName(),sep()),'sandouq-days-'+month+'.csv','text/csv;charset=utf-8');
 $('#csvp').onclick=()=>download(Core.csvPurchases(data,month,restName(),sep()),'sandouq-purchases-'+month+'.csv','text/csv;charset=utf-8')}
function download(txt,name,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function doBackup(){download(JSON.stringify(data),'sandouq-backup-'+Core.isoToday()+'.json','application/json');lsSet(LS.bk,String(Date.now()));if(view==='today'||view==='settings')render()}
function settingsView(){const s=data.settings;const own=can('owner');const locked=Core.openingLocked(data);const last=Number(lsGet(LS.bk))||0;
 const curOpts=[...Object.keys(PRESETS),'custom'].map(c=>`<option value='${c}'${s.preset===c?' selected':''}>${esc(c==='custom'?t('custom'):c)}</option>`).join('');
 return `<div class='card'><h2>${esc(t('account'))}</h2><p>${esc(sess.name)}${roleText(sess.role)?' · '+esc(roleText(sess.role)):''}</p><div class='btns'><button type='button' class='btn sec' id='lo'>${esc(t('logout'))}</button><button type='button' class='btn sec' id='mydata'>${esc(t('my_data'))}</button><button type='button' class='btn dng' id='delme'>${esc(t('del_me'))}</button></div></div>
${own?`<form class='card' id='rf' novalidate><h2>${esc(t('restaurant'))}</h2>
<label>${esc(t('rest_name_en'))}<input name='en' maxlength='60' value='${esc(s.names.en)}' dir='auto'></label>
<label>${esc(t('rest_name_fr'))}<input name='fr' maxlength='60' value='${esc(s.names.fr)}' dir='auto'></label>
<label>${esc(t('rest_name_ar'))}<input name='ar' maxlength='60' dir='rtl' value='${esc(s.names.ar)}'></label>
<label>${esc(t('currency'))}<select name='preset' id='preset'>${curOpts}</select></label>
<label>${esc(t('currency_label'))}<input name='cur' id='cur' maxlength='8' value='${esc(s.currency)}' autocomplete='off'></label>
<label id='dnl'${s.preset==='custom'?'':' hidden'}>${esc(t('denoms'))}<input name='dn' id='dn' value='${esc(s.denoms.map(d=>Core.plain(d,'.')).join(' '))}' autocomplete='off' aria-describedby='dn-h dn-e' dir='ltr'><span class='hint' id='dn-h'>${esc(t('denoms_hint'))}</span><span class='ferr' id='dn-e'></span></label>
<label>${esc(t('opening_balance'))}<input name='open' id='open' inputmode='decimal' value='${esc(inputVal(data.opening))}' ${locked?'disabled aria-describedby="op-h"':'aria-describedby="op-e"'}>${locked?`<span class='hint' id='op-h'>${esc(t('opening_locked'))}</span>`:`<span class='ferr' id='op-e'></span>`}</label>
<label>${esc(t('logo'))}<input type='file' id='logof' accept='image/png,image/jpeg'></label>
${s.logo?`<img class='lgp' src='${esc(s.logo)}' alt=''><button type='button' class='btn sec' id='rmlogo'>${esc(t('remove_logo'))}</button>`:''}
<div class='btns'><button class='btn'>${esc(t('save'))}</button></div></form>
${locked||data.adj.length?`<form class='card' id='af2' novalidate><h2>${esc(t('adjustments'))}</h2>${data.adj.slice().sort((a,b)=>a.date<b.date?-1:1).map(a=>`<div class='kv adj'><span><bdi>${esc(a.date)}</bdi>${a.note?' · '+esc(a.note):''}</span><b>${money(a.amount)}</b></div>`).join('')}
<label>${esc(t('date'))}<input type='date' name='d' id='adjd' value='${esc(Core.isoToday())}'></label><label>${esc(t('adj_amount'))}<input name='a' id='adja' inputmode='decimal' autocomplete='off' aria-describedby='adja-e' dir='ltr'><span class='ferr' id='adja-e'></span></label><label>${esc(t('note'))}<input name='n' maxlength='120' autocomplete='off'></label><div class='btns'><button class='btn sec'>${esc(t('adj_add'))}</button></div></form>`:''}
<div class='card'><h2>${esc(t('staff'))}</h2><div id='stf' aria-live='polite'>…</div>
<form id='sf'><label>${esc(t('name'))}<input name='n' required maxlength='80'></label><label>${esc(t('phone'))}<input name='p' type='tel' required maxlength='20' dir='ltr'></label>
<label>${esc(t('role'))}<select name='r'><option value='cashier'>${esc(t('cashier'))}</option><option value='manager'>${esc(t('manager'))}</option></select></label>
<label>${esc(t('temp_pin6'))}<input name='pin' inputmode='numeric' pattern='[0-9]{6}' maxlength='6' required dir='ltr' autocomplete='off'></label><button class='btn'>${esc(t('add_staff'))}</button></form></div>`:''}
<div class='card'><h2>${esc(t('backup'))}</h2><p class='mut'>${esc(t('backup_note'))}</p>${last?`<p>${esc(tf('backup_ok',{d:new Date(last).toLocaleDateString(LOC[lang])}))}</p>`:''}<div class='btns'><button type='button' class='btn sec' id='bk'>${esc(t('backup_export'))}</button>${own?`<button type='button' class='btn sec' id='bkr'>${esc(t('backup_import'))}</button><input type='file' id='bkf' class='vh' accept='application/json,.json' tabindex='-1' aria-hidden='true'>${lsGet(LS.prev)?`<button type='button' class='btn dng' id='undo'>${esc(t('undo_restore'))}</button>`:''}`:''}</div></div>`}
async function loadStaff(){const box=$('#stf');if(!box)return;
 try{const staff=await rpc('sq_list_users',{p_token:sess.token});if(!Array.isArray(staff))throw new Error('error');const b=$('#stf');if(!b)return;
  b.innerHTML=staff.map(u=>{const id=String(u&&u.id||'');const role=String(u&&u.role||'');return `<div class='kv'><span>${esc(u.name)} · <bdi>${esc(u.phone)}</bdi>${roleText(role)?' · '+esc(roleText(role)):''}${u.active?'':' ('+esc(t('inactive'))+')'}</span>${role==='owner'?'':`<span><button type='button' class='lnk' data-rp='${esc(id)}' data-nm='${esc(u.name)}'>${esc(t('reset_pin'))}</button> <button type='button' class='lnk' data-ac='${esc(id)}' data-to='${u.active?0:1}'>${esc(u.active?t('deactivate'):t('activate'))}</button> <button type='button' class='lnk' data-dl='${esc(id)}' data-nm='${esc(u.name)}'>${esc(t('del_staff'))}</button></span>`}</div>`}).join('');
  b.querySelectorAll('[data-rp]').forEach(x=>x.onclick=()=>pinDialog({title:tf('reset_pin_for',{n:x.dataset.nm}),text:tf('temp_pin_note',{n:x.dataset.nm}),label:t('temp_pin6'),secret:false,ok:t('reset_pin'),
   submit:async p=>{if(!/^[0-9]{6}$/.test(p))return t('e_bad_pin');await rpc('sq_reset_staff_pin',{p_token:sess.token,p_user:x.dataset.rp,p_temp_pin:p});toast(t('saved'));return ''}}));
  b.querySelectorAll('[data-ac]').forEach(x=>x.onclick=async()=>{try{await rpc('sq_set_active',{p_token:sess.token,p_user:x.dataset.ac,p_active:x.dataset.to==='1'});loadStaff()}catch(e){toast(errText(e),1)}});
  b.querySelectorAll('[data-dl]').forEach(x=>x.onclick=async()=>{if(!confirm(tf('confirm_del_staff',{n:x.dataset.nm})))return;try{await rpc('sq_delete_staff',{p_token:sess.token,p_user:x.dataset.dl});toast(t('saved'));loadStaff()}catch(e){toast(errText(e),1)}});
 }catch(e){const b=$('#stf');if(b)b.textContent=errText(e)}}
function resizeLogo(file,cb){const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,256/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);const u=c.toDataURL('image/png');if(u.length<=MAX_LOGO)cb(u);else toast(t('e_generic'),1)};im.onerror=()=>toast(t('e_generic'),1);im.src=r.result};r.readAsDataURL(file)}
function parseDenoms(v){const parts=String(v).trim().split(/[\s;]+/).filter(Boolean);const out=[];for(const p of parts){const c=Core.parse(p);if(c===null||c<=0||c>1e8)return null;out.push(c)}
 return out.length&&out.length<=20&&new Set(out).size===out.length?out.sort((a,b)=>b-a):null}
function bindSettings(){
 $('#lo').onclick=logout;
 $('#mydata').onclick=async()=>{try{const d=await rpc('sq_my_data',{p_token:sess.token});download(JSON.stringify(d,null,1),'sandouq-my-account-'+Core.isoToday()+'.json','application/json')}catch(e){toast(errText(e),1)}};
 $('#delme').onclick=()=>pinDialog({title:t('del_me'),text:t(can('owner')?'confirm_del_owner':'confirm_del_me'),label:t('enter_pin'),secret:true,ok:t('del_me'),danger:true,
  submit:async p=>{if(!/^[0-9]{4,6}$/.test(p))return t('e_wrong_pin');
   const r=await rpc('sq_delete_my_data',{p_token:sess.token,p_pin:p,p_confirm:'DELETE'});
   if(!r||r.ok!==true){const k=String(r&&r.error||'invalid_credentials');return k==='invalid_credentials'?t('e_wrong_pin'):errText(new Error(k))}
   setSess(null);msg=t('deleted');render();return ''}});
 const rf=$('#rf');
 if(rf){
  $('#preset').onchange=e=>{const p=e.target.value;$('#dnl').hidden=p!=='custom';if(p!=='custom')$('#cur').value=p};
  rf.onsubmit=e=>{e.preventDefault();const f=new FormData(rf);const preset=String(f.get('preset'));if(preset!=='custom'&&!PRESETS[preset])return;
   let denoms=PRESETS[preset];if(preset==='custom'){denoms=parseDenoms(f.get('dn'));fieldErr($('#dn'),'dn-e',denoms?'':t('e_denoms'));if(!denoms)return}
   let open=null;const oi=$('#open');if(!oi.disabled){const o=String(f.get('open')).trim();open=o===''?0:Core.parse(o);fieldErr(oi,'op-e',open===null?t('e_amount'):'');if(open===null)return}
   const cur=(String(f.get('cur')).trim()||(preset==='custom'?'':preset)).slice(0,8)||'QAR';
   if(commit(d=>{d.settings.names={en:String(f.get('en')).trim().slice(0,60),fr:String(f.get('fr')).trim().slice(0,60),ar:String(f.get('ar')).trim().slice(0,60)};
    d.settings.currency=cur;d.settings.preset=preset;d.settings.denoms=denoms.slice();if(open!==null&&!Core.openingLocked(d))d.opening=open})){render();toast(t('saved'))}};
  $('#logof').onchange=e=>{const fl=e.target.files[0];if(!fl||fl.size>5e6||!/^image\/(png|jpeg)$/.test(fl.type))return;resizeLogo(fl,u=>{commit(d=>{d.settings.logo=u});render()})};
  const rm=$('#rmlogo');if(rm)rm.onclick=()=>{commit(d=>{d.settings.logo=''});render()};
  const af=$('#af2');if(af)af.onsubmit=e=>{e.preventDefault();const f=new FormData(af);const dd=String(f.get('d'));const a=Core.parseSigned(f.get('a'));
   if(!DAY_RE.test(dd))return;if(a===null||a===0){fieldErr($('#adja'),'adja-e',t('e_amount'));return}
   {const l=Core.lastClosed(data);if(l&&dd<=l){fieldErr($('#adja'),'adja-e',tf('adj_after',{d:l}));return}}
   if(commit(d=>{const l=Core.lastClosed(d);if(l&&dd<=l)return;if(d.adj.length<MAX_ADJ)d.adj.push({id:Date.now(),date:dd,amount:a,note:String(f.get('n')).trim().slice(0,120)})})){render();toast(t('saved'))}};
  $('#sf').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);
   if(!/^[0-9]{6}$/.test(String(f.get('pin')))){toast(t('e_bad_pin'),1);return}
   try{await rpc('sq_add_staff',{p_token:sess.token,p_name:String(f.get('n')).trim(),p_phone:String(f.get('p')).trim(),p_role:f.get('r')==='manager'?'manager':'cashier',p_temp_pin:f.get('pin')});e.target.reset();toast(t('saved'));loadStaff()}catch(err){toast(errText(err),1)}};
  loadStaff()}
 $('#bk').onclick=doBackup;
 const br=$('#bkr');if(br)br.onclick=()=>$('#bkf').click();
 const bf=$('#bkf');if(bf)bf.onchange=e=>{const fl=e.target.files[0];e.target.value='';if(!fl||!can('owner'))return;if(fl.size>8e6){toast(t('e_backup'),1);return}
  const r=new FileReader();r.onload=()=>{let d;try{let o=JSON.parse(r.result);if(o&&typeof o==='object'&&!Array.isArray(o)&&!('days' in o)&&typeof o.sq_data_v1==='string')o=JSON.parse(o.sq_data_v1);d=Core.load(o)}catch(x){toast(t('e_backup'),1);return}
   const ks=Object.keys(d.days).sort();if(!confirm(tf('confirm_restore',{n:ks.length,a:ks[0]||'—',b:ks[ks.length-1]||'—'})))return;
   const cur=lsGet(LS.data);if(cur&&!lsSet(LS.prev,cur)){toast(t('e_storage'),1);return}
   data=d;if(save()){render();toast(t('restored'))}};r.readAsText(fl)};
 const u=$('#undo');if(u)u.onclick=()=>{if(!can('owner')||!confirm(t('confirm_undo')))return;const prev=lsGet(LS.prev);if(!prev)return;
  let d;try{d=Core.load(JSON.parse(prev))}catch(x){toast(t('e_backup'),1);return}data=d;if(save()){lsDel(LS.prev);render();toast(t('restored'))}}}
function persist(){try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}}

/* Another tab changed the book or logged out: show the new state. */
function keepTyping(fn){const typed=[...document.querySelectorAll('input[id]:not([type=file])')].filter(i=>i.value!==i.defaultValue).map(i=>[i.id,i.value]);fn();
 typed.forEach(([id,v])=>{const i=document.getElementById(id);if(i&&!i.disabled)i.value=v})}
window.addEventListener('storage',e=>{
 if(e.key===LS.data||e.key===null){keepTyping(()=>{try{data=readStored();loadError=null}catch(x){loadError=x}render()})}
 else if(e.key===LS.sess){try{const s=JSON.parse(e.newValue);sess=s&&typeof s.token==='string'?{token:s.token,role:String(s.role||''),name:String(s.name||''),must_change_pin:s.must_change_pin===true}:null}catch(x){sess=null}render()}
 else if(e.key===LS.lang&&LANGS.includes(e.newValue)){lang=e.newValue;render()}});

/* First paint straight away from the saved session; the server check runs behind it. */
render();
if(sess){persist();rpc('sq_me',{p_token:sess.token}).then(m=>{if(!sess||!m)return;const before=JSON.stringify(sess);sess.role=String(m.role||'');sess.name=String(m.name||'');sess.must_change_pin=m.must_change_pin===true;setSess(sess);if(JSON.stringify(sess)!==before)render()})
 .catch(e=>{if(String(e.message)!=='network'&&sess){setSess(null);msg=t('e_unauthorized');render()}})}
if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('sw.js').catch(()=>{});
