/* One shared dictionary: English is the key. Format: English|Arabic|French|Spanish.
   Leading emojis/symbols are kept and only the words are translated (spec §23). */
'use strict';
(function (OS) {
  const RAW = `
Home|الرئيسية|Accueil|Inicio
Matches|المباريات|Matchs|Partidos
Events|الفعاليات|Événements|Eventos
Chat|الدردشة|Discussion|Chat
My log|سجلي|Mon journal|Mi registro
Group|المجموعة|Groupe|Grupo
Club|النادي|Club|Club
More|المزيد|Plus|Más
NEXT MATCH|المباراة القادمة|PROCHAIN MATCH|PRÓXIMO PARTIDO
I'm in|أنا مشارك|Je suis là|Me apunto
I'm out|لن أشارك|Je ne viens pas|No voy
Maybe|ربما|Peut-être|Quizás
Open match|فتح المباراة|Ouvrir le match|Abrir partido
No upcoming match yet|لا توجد مباراة قادمة بعد|Aucun match prévu|Aún no hay partido
Create the next match|أنشئ المباراة القادمة|Créer le prochain match|Crear el próximo partido
New match|مباراة جديدة|Nouveau match|Nuevo partido
All paid up|كل شيء مدفوع|Tout est réglé|Todo pagado
You owe|عليك|Vous devez|Debes
Pay now|ادفع الآن|Payer|Pagar ahora
My wallet|محفظتي|Mon portefeuille|Mi monedero
Full table|الجدول الكامل|Classement complet|Tabla completa
Group pulse|نبض المجموعة|Pouls du groupe|Pulso del grupo
Last match|آخر مباراة|Dernier match|Último partido
Kouhh list|قائمة الكوه|Liste Kouhh|Lista Kouhh
These players still owe money:|هؤلاء اللاعبون ما زالوا مدينين:|Ces joueurs doivent encore de l'argent :|Estos jugadores aún deben dinero:
Share the Kouhh list on WhatsApp|شارك قائمة الكوه على واتساب|Partager la liste Kouhh sur WhatsApp|Compartir la lista Kouhh en WhatsApp
Remind|ذكّر|Relancer|Recordar
My status|حالتي|Mon statut|Mi estado
Available|متاح|Disponible|Disponible
Injured|مصاب|Blessé|Lesionado
Travelling|مسافر|En voyage|De viaje
Attendance|الحضور|Présence|Asistencia
Reliability|الالتزام|Fiabilité|Fiabilidad
Fair play|اللعب النظيف|Fair-play|Juego limpio
Payments|المدفوعات|Paiements|Pagos
Win rate|نسبة الفوز|Taux de victoire|Victorias
OmniScore|أومني سكور|OmniScore|OmniScore
Streak|سلسلة|Série|Racha
Badges|الشارات|Badges|Insignias
Customize|تخصيص|Personnaliser|Personalizar
Reset|إعادة ضبط|Réinitialiser|Restablecer
Upcoming|القادمة|À venir|Próximos
Past|السابقة|Passés|Pasados
Who is playing?|من يلعب؟|Qui joue ?|¿Quién juega?
Substitutes|البدلاء|Remplaçants|Suplentes
Waiting list|قائمة الانتظار|Liste d'attente|Lista de espera
Team A|الفريق أ|Équipe A|Equipo A
Team B|الفريق ب|Équipe B|Equipo B
Any team (fill the free place)|أي فريق (املأ المكان الشاغر)|N'importe quelle équipe|Cualquier equipo
Teams & score|الفرق والنتيجة|Équipes et score|Equipos y marcador
Balance by Elo|توازن حسب Elo|Équilibrer par Elo|Equilibrar por Elo
Balance by KPI|توازن حسب الأداء|Équilibrer par KPI|Equilibrar por KPI
Shuffle|خلط|Mélanger|Mezclar
Lock|قفل|Verrouiller|Bloquear
Unlock|فتح|Déverrouiller|Desbloquear
Final score|النتيجة النهائية|Score final|Resultado final
Save score|حفظ النتيجة|Enregistrer le score|Guardar resultado
Line-up|التشكيلة|Composition|Alineación
Share line-up picture|شارك صورة التشكيلة|Partager la composition|Compartir alineación
Costs|التكاليف|Coûts|Costes
Total|المجموع|Total|Total
My share|حصتي|Ma part|Mi parte
I've paid — mark as paid|دفعت — علّم كمدفوع|J'ai payé — marquer payé|He pagado — marcar
Confirm payment|تأكيد الدفع|Confirmer le paiement|Confirmar pago
Reset to not paid|إرجاع إلى غير مدفوع|Remettre à non payé|Marcar no pagado
FULLY PAID|مدفوع بالكامل|ENTIÈREMENT PAYÉ|TODO PAGADO
PAYMENT PENDING|الدفع معلّق|PAIEMENT EN ATTENTE|PAGO PENDIENTE
PAID|مدفوع|PAYÉ|PAGADO
PENDING|معلّق|EN ATTENTE|PENDIENTE
Man of the Match|رجل المباراة|Homme du match|Jugador del partido
Vote|صوّت|Voter|Votar
Predictions|التوقعات|Pronostics|Predicciones
Polls|الاستطلاعات|Sondages|Encuestas
Who brings what|من يحضر ماذا|Qui apporte quoi|Quién trae qué
I bring it|سأحضره|Je l'apporte|Lo llevo yo
Carpool|مشاركة السيارة|Covoiturage|Compartir coche
I have seats|لدي مقاعد|J'ai des places|Tengo plazas
Join|انضم|Rejoindre|Unirse
Leave|غادر|Quitter|Salir
Add to calendar|أضف إلى التقويم|Ajouter au calendrier|Añadir al calendario
Share on WhatsApp|شارك على واتساب|Partager sur WhatsApp|Compartir en WhatsApp
Match chat|دردشة المباراة|Discussion du match|Chat del partido
Live score|النتيجة المباشرة|Score en direct|Marcador en vivo
Finish & save|إنهاء وحفظ|Terminer et enregistrer|Terminar y guardar
Weather|الطقس|Météo|Tiempo
Workouts & stretching|التمارين والإطالة|Exercices et étirements|Ejercicios y estiramientos
Warm-up|الإحماء|Échauffement|Calentamiento
Stretching|الإطالة|Étirements|Estiramientos
Workout|التمرين|Entraînement|Entrenamiento
Training plans|خطط التدريب|Plans d'entraînement|Planes de entrenamiento
Done ✓|تم ✓|Fait ✓|Hecho ✓
Results|النتائج|Résultats|Resultados
My result|نتيجتي|Mon résultat|Mi resultado
Distance km|المسافة كم|Distance km|Distancia km
Time min|الوقت د|Temps min|Tiempo min
Members|الأعضاء|Membres|Miembros
Add member|أضف عضوًا|Ajouter un membre|Añadir miembro
Invite a friend|ادعُ صديقًا|Inviter un ami|Invitar a un amigo
Invite by QR|دعوة عبر QR|Inviter par QR|Invitar por QR
Points table|جدول النقاط|Classement|Clasificación
Season|الموسم|Saison|Temporada
Year|السنة|Année|Año
All-time|كل الأوقات|Toujours|Histórico
Last season|الموسم الماضي|Saison dernière|Temporada pasada
Group settings|إعدادات المجموعة|Paramètres du groupe|Ajustes del grupo
Records|السجلات|Records|Registros
Add record|أضف سجلًا|Ajouter un record|Añadir registro
Leaderboard|لوحة الصدارة|Classement|Clasificación
Discover|اكتشف|Découvrir|Descubrir
My profile|ملفي الشخصي|Mon profil|Mi perfil
Language & country|اللغة والبلد|Langue et pays|Idioma y país
Display|العرض|Affichage|Pantalla
Theme|السمة|Thème|Tema
Dark|داكن|Sombre|Oscuro
Light|فاتح|Clair|Claro
Auto|تلقائي|Auto|Auto
Large text|نص كبير|Grand texte|Texto grande
Tournaments|البطولات|Tournois|Torneos
Show the tour again|اعرض الجولة مرة أخرى|Revoir la visite|Ver el tour de nuevo
About & documentation|حول والتوثيق|À propos et documentation|Acerca de y documentación
Install on iPhone|التثبيت على آيفون|Installer sur iPhone|Instalar en iPhone
Delete my account|احذف حسابي|Supprimer mon compte|Eliminar mi cuenta
Log out|تسجيل الخروج|Se déconnecter|Cerrar sesión
Sign in|تسجيل الدخول|Se connecter|Iniciar sesión
Create account|إنشاء حساب|Créer un compte|Crear cuenta
Mobile number|رقم الجوال|Numéro de mobile|Número móvil
PIN|الرمز السري|Code PIN|PIN
Full name|الاسم الكامل|Nom complet|Nombre completo
Create a 4-digit PIN|أنشئ رمزًا من 4 أرقام|Créez un PIN à 4 chiffres|Crea un PIN de 4 dígitos
Confirm PIN|أكّد الرمز|Confirmez le PIN|Confirma el PIN
Email (optional)|البريد (اختياري)|E-mail (facultatif)|Correo (opcional)
Forgot PIN?|نسيت الرمز؟|PIN oublié ?|¿Olvidaste el PIN?
Explore the demo|استكشف النسخة التجريبية|Explorer la démo|Explorar la demo
Save|حفظ|Enregistrer|Guardar
Cancel|إلغاء|Annuler|Cancelar
Delete|حذف|Supprimer|Eliminar
Edit|تعديل|Modifier|Editar
Close|إغلاق|Fermer|Cerrar
Send|إرسال|Envoyer|Enviar
Back|رجوع|Retour|Atrás
Search|بحث|Rechercher|Buscar
Notifications|الإشعارات|Notifications|Notificaciones
Message|رسالة|Message|Mensaje
Type a message|اكتب رسالة|Écrire un message|Escribe un mensaje
Reply|رد|Répondre|Responder
Copy|نسخ|Copier|Copiar
Pin|تثبيت|Épingler|Fijar
just now|الآن|à l'instant|ahora
Date & time|التاريخ والوقت|Date et heure|Fecha y hora
Place|المكان|Lieu|Lugar
Players per match|اللاعبون في كل مباراة|Joueurs par match|Jugadores por partido
Choose players|اختر اللاعبين|Choisir les joueurs|Elegir jugadores
More options (court, money, players)|خيارات إضافية (الملعب، المال، اللاعبون)|Plus d'options (terrain, argent, joueurs)|Más opciones (pista, dinero, jugadores)
Self-enrol|التسجيل الذاتي|Inscription libre|Autoinscripción
Close enrolment hours before|إغلاق التسجيل قبل ساعات|Fermer les inscriptions (heures avant)|Cerrar inscripción (horas antes)
Late drop-outs still pay|المنسحبون المتأخرون يدفعون|Les désistements tardifs paient|Las bajas tardías pagan
Repeat weekly|تكرار أسبوعي|Répéter chaque semaine|Repetir cada semana
Wallet|المحفظة|Portefeuille|Monedero
Balance|الرصيد|Solde|Saldo
Request top-up|طلب شحن|Demander une recharge|Solicitar recarga
Statement|كشف الحساب|Relevé|Extracto
payments to confirm|مدفوعات للتأكيد|paiements à confirmer|pagos por confirmar
pending top-ups|طلبات شحن معلّقة|recharges en attente|recargas pendientes
matches without a score|مباريات بلا نتيجة|matchs sans score|partidos sin resultado
Admin to-do|مهام المشرف|À faire (admin)|Tareas de admin
Season & score|الموسم والنتيجة|Saison et score|Temporada y puntuación
Champion of|بطل|Champion de|Campeón de
Wrapped|الحصاد|Bilan|Resumen
Your year in sport|عامك الرياضي|Votre année sportive|Tu año deportivo
Every sport. One app.|كل الرياضات. تطبيق واحد.|Tous les sports. Une app.|Todos los deportes. Una app.
Play together · Split fair|العبوا معًا · قسّموا بعدل|Jouez ensemble · Partagez juste|Jugad juntos · Pagad justo
Your groups|مجموعاتك|Vos groupes|Tus grupos
Create a new group|أنشئ مجموعة جديدة|Créer un groupe|Crear un grupo
You are not in any group yet.|لست في أي مجموعة بعد.|Vous n'êtes dans aucun groupe.|Aún no estás en ningún grupo.
Win probability|احتمال الفوز|Probabilité de victoire|Probabilidad de victoria
Momentum|الزخم|Dynamique|Impulso
Story|القصة|Story|Historia
Player card|بطاقة اللاعب|Carte joueur|Tarjeta de jugador
Quick actions|إجراءات سريعة|Actions rapides|Acciones rápidas
Waiting for approval|بانتظار الموافقة|En attente d'approbation|Esperando aprobación
No internet connection.|لا يوجد اتصال بالإنترنت.|Pas de connexion internet.|Sin conexión a internet.
Saving…|جارٍ الحفظ…|Enregistrement…|Guardando…
Updated|تم التحديث|Mis à jour|Actualizado
`;
  const DICT = {};
  RAW.trim().split('\n').forEach((line) => { const [en, ar, fr, es] = line.split('|'); DICT[en] = { ar, fr, es }; });
  OS.LANGS = [['en', 'English'], ['ar', 'العربية'], ['fr', 'Français'], ['es', 'Español']];
  OS.lang = OS.lsGet ? OS.lsGet('omnisports.lang', null) || (navigator.language || 'en').slice(0, 2) : 'en';
  if (!['en', 'ar', 'fr', 'es'].includes(OS.lang)) OS.lang = 'en';
  OS.t = (s) => {
    if (OS.lang === 'en' || s == null) return s;
    const d = DICT[s]; if (d && d[OS.lang]) return d[OS.lang];
    const m = String(s).match(/^([^\p{L}]*)(.*?)([^\p{L}]*)$/u);
    if (m && m[2] && DICT[m[2]] && DICT[m[2]][OS.lang]) return m[1] + DICT[m[2]][OS.lang] + m[3];
    return s;
  };
  OS.setLang = (l) => { OS.lang = l; OS.lsSet('omnisports.lang', l); document.documentElement.lang = l; document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr'; };
  OS.dictSize = () => Object.keys(DICT).length;
})(window.OS);
