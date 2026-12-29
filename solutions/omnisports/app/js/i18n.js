/* One shared dictionary: English is the key. Format: English|Arabic|French|Spanish.
   Leading emojis/symbols are kept and only the words are translated (spec §23). */
'use strict';
(function (OS) {
  const RAW = `
Home|الرئيسية|Accueil|Inicio
Country|الدولة|Pays|País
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
players still owe|لاعبين لم يدفعوا بعد|joueurs doivent encore payer|jugadores aún deben
Remind all|تذكير الجميع|Relancer tout le monde|Recordar a todos
How to pay|طريقة الدفع|Comment payer|Cómo pagar
Then tap “I’ve paid” here|ثم اضغط «دفعت» هنا|Puis appuie sur « J’ai payé » ici|Luego toca «He pagado» aquí
Welcome to|مرحبًا بك في|Bienvenue dans|Bienvenido a
Add 4 members|أضف 4 أعضاء|Ajoute 4 membres|Añade 4 miembros
Create your weekly match|أنشئ مباراتك الأسبوعية|Crée ton match hebdo|Crea tu partido semanal
Invite the group on WhatsApp|ادعُ المجموعة عبر واتساب|Invite le groupe sur WhatsApp|Invita al grupo por WhatsApp
Get your group going|انطلق بمجموعتك|Lance ton groupe|Pon en marcha tu grupo
Go|ابدأ|Go|Ir
Confirm all|تأكيد الكل|Tout confirmer|Confirmar todo
Fair play update|تحديث اللعب النظيف|Fair-play : du nouveau|Novedades de juego limpio
Yellow card|بطاقة صفراء|Carton jaune|Tarjeta amarilla
Red card|بطاقة حمراء|Carton rouge|Tarjeta roja
Fair player award|جائزة اللاعب النظيف|Prix du fair-play|Premio al juego limpio
OK|حسنًا|OK|OK
days|يوم|jours|días
hrs|ساعة|h|h
min|دقيقة|min|min
sec|ثانية|s|s
in|مشارك|inscrits|apuntados
Waiting for the admin to confirm|بانتظار تأكيد المسؤول|En attente de confirmation de l’admin|Esperando la confirmación del admin
Legend behaviour. Respect.|تصرّف أسطوري. احترام.|Comportement de légende. Respect.|Comportamiento de leyenda. Respeto.
You will still owe|سيبقى عليك|Tu devras quand même|Aún deberás
It also counts against your reliability.|ويُحتسب أيضًا ضد موثوقيتك.|Cela compte aussi contre ta fiabilité.|También cuenta contra tu fiabilidad.
It counts against your reliability.|يُحتسب ضد موثوقيتك.|Cela compte contre ta fiabilité.|Cuenta contra tu fiabilidad.
Drop out after the deadline?|الانسحاب بعد الموعد النهائي؟|Te désister après la date limite ?|¿Retirarte después del plazo?
Drop out|انسحاب|Me désister|Retirarme
Pay the collector in cash or by transfer, then tap “I’ve paid”. The admin confirms.|ادفع للمحصّل نقدًا أو بتحويل، ثم اضغط «دفعت». يؤكد المسؤول.|Paie le trésorier en espèces ou par virement, puis appuie sur « J’ai payé ». L’admin confirme.|Paga al cobrador en efectivo o por transferencia y toca «He pagado». El admin confirma.
Collector|المحصّل|Trésorier|Cobrador
Hi|مرحبًا|Salut|Hola
how should I pay you for|كيف أدفع لك مقابل|comment je te paie pour|cómo te pago por
Confirm all reported payments?|تأكيد كل المدفوعات المُبلّغ عنها؟|Confirmer tous les paiements signalés ?|¿Confirmar todos los pagos avisados?
payments confirmed|مدفوعات مؤكدة|paiements confirmés|pagos confirmados
Copied|تم النسخ|Copié|Copiado
Reliable|موثوق|Fiable|Fiable
Provisional|مؤقت|Provisoire|Provisional
How to pay me|طريقة الدفع لي|Comment me payer|Cómo pagarme
Shown in the pay screen and in reminders.|يظهر في شاشة الدفع وفي التذكيرات.|Affiché dans l’écran de paiement et les relances.|Se muestra en la pantalla de pago y en los recordatorios.
Round each share up to|تقريب كل حصة إلى|Arrondir chaque part à|Redondear cada parte a
No rounding (exact split)|بدون تقريب (تقسيم دقيق)|Pas d’arrondi (partage exact)|Sin redondeo (reparto exacto)
Easier with cash. The extra goes to the group kitty. Applies to new matches.|أسهل نقدًا. الفائض يذهب إلى صندوق المجموعة. يُطبَّق على المباريات الجديدة.|Plus simple en espèces. Le surplus va à la cagnotte du groupe. S’applique aux nouveaux matchs.|Más fácil en efectivo. Lo sobrante va al bote del grupo. Se aplica a partidos nuevos.
Duration (minutes)|المدة (بالدقائق)|Durée (minutes)|Duración (minutos)
Create|إنشاء|Créer|Crear
Created!|تم الإنشاء!|Créé !|¡Creado!
Now send it to the group on WhatsApp so everyone can answer.|أرسلها الآن إلى المجموعة عبر واتساب ليردّ الجميع.|Envoie-le maintenant au groupe sur WhatsApp pour que chacun réponde.|Ahora envíalo al grupo por WhatsApp para que todos respondan.
Rounded up for cash|تقريب للدفع النقدي|Arrondi pour les espèces|Redondeado para efectivo
to the group kitty|إلى صندوق المجموعة|pour la cagnotte|al bote del grupo
Exact score 3 pts · right result 1 pt|النتيجة الدقيقة 3 نقاط · النتيجة الصحيحة نقطة|Score exact 3 pts · bon résultat 1 pt|Resultado exacto 3 pts · ganador correcto 1 pt
predictions in. Revealed at kick-off.|توقعات مسجلة. تُكشف عند انطلاق المباراة.|pronostics reçus. Dévoilés au coup d’envoi.|pronósticos. Se revelan al empezar.
on OmniSports|على OmniSports|sur OmniSports|en OmniSports
Tap the link, sign in with your number and you are in the group|اضغط الرابط وسجّل الدخول برقمك وستنضم للمجموعة|Appuie sur le lien, connecte-toi avec ton numéro et tu es dans le groupe|Toca el enlace, entra con tu número y ya estás en el grupo
Scan to join|امسح للانضمام إلى|Scanne pour rejoindre|Escanea para unirte a
Position / role|المركز / الدور|Poste / rôle|Posición / rol
Good morning|صباح الخير|Bonjour|Buenos días
Good afternoon|مساء الخير|Bon après-midi|Buenas tardes
Good evening|مساء الخير|Bonsoir|Buenas noches
Gold|ذهبي|Or|Oro
Silver|فضي|Argent|Plata
Bronze|برونزي|Bronze|Bronce
Rookie|مبتدئ|Débutant|Novato
Any position|أي مركز|Tout poste|Cualquier posición
Goalkeeper|حارس مرمى|Gardien|Portero
Defender|مدافع|Défenseur|Defensa
Midfielder|لاعب وسط|Milieu|Centrocampista
Forward|مهاجم|Attaquant|Delantero
Wicket-keeper|حارس الويكيت|Gardien de guichet|Guardameta (wicket)
Batter|ضارب|Batteur|Bateador
Bowler|رامٍ|Lanceur|Lanzador
All-rounder|لاعب شامل|Polyvalent|Todoterreno
Setter|مُعِد|Passeur|Colocador
Guard|صانع ألعاب|Meneur|Base
Forward / centre|جناح / ارتكاز|Ailier / pivot|Alero / pívot
Join|انضم|Rejoindre|Unirse
Wins|انتصارات|Victoires|Victorias
Played|لعب|Joués|Jugados
Seniority|الأقدمية|Ancienneté|Antigüedad
Share card|مشاركة البطاقة|Partager la carte|Compartir tarjeta
I'm in|سأشارك|Je viens|Me apunto
Round robin|دوري كامل|Championnat|Liguilla
Groups + knockout|مجموعات + إقصاء|Poules + élimination|Grupos + eliminatoria
Single elimination|إقصاء مباشر|Élimination directe|Eliminación directa
Swiss|النظام السويسري|Système suisse|Sistema suizo
Americano (padel)|أمريكانو (بادل)|Americano (padel)|Americano (pádel)
Mexicano (padel)|مكسيكانو (بادل)|Mexicano (padel)|Mexicano (pádel)
King of the Court|ملك الملعب|Roi du terrain|Rey de la pista
Format|النظام|Format|Formato
Teams (one per line)|الفرق (فريق في كل سطر)|Équipes (une par ligne)|Equipos (uno por línea)
Players (one per line)|اللاعبون (لاعب في كل سطر)|Joueurs (un par ligne)|Jugadores (uno por línea)
Rounds (optional)|الجولات (اختياري)|Tours (facultatif)|Rondas (opcional)
Courts (optional)|الملاعب (اختياري)|Terrains (facultatif)|Pistas (opcional)
New tournament|بطولة جديدة|Nouveau tournoi|Nuevo torneo
Fixtures|المباريات|Matchs|Partidos
Table|الترتيب|Classement|Clasificación
Bracket|شجرة الإقصاء|Tableau|Cuadro
Next round|الجولة التالية|Tour suivant|Siguiente ronda
Public link|رابط عام|Lien public|Enlace público
Copy link|نسخ الرابط|Copier le lien|Copiar enlace
Open|فتح|Ouvrir|Abrir
Champion|البطل|Champion|Campeón
Leader|المتصدر|En tête|Líder
Resting|في راحة|Au repos|Descansan
Knockout|الأدوار الإقصائية|Phase finale|Eliminatoria
Final|النهائي|Finale|Final
Semi-finals|نصف النهائي|Demi-finales|Semifinales
Quarter-finals|ربع النهائي|Quarts de finale|Cuartos de final
LIVE|مباشر|EN DIRECT|EN VIVO
FINISHED|انتهت|TERMINÉ|TERMINADO
NOT STARTED|لم تبدأ|PAS COMMENCÉ|SIN EMPEZAR
Player|اللاعب|Joueur|Jugador
Team|الفريق|Équipe|Equipo
For|له|Pour|A favor
players|لاعبين|joueurs|jugadores
teams|فرق|équipes|equipos
What's new|ما الجديد|Nouveautés|Novedades
Got it|فهمت|Compris|Entendido
Display currency|عملة العرض|Devise d'affichage|Moneda de visualización
Same as the group|نفس عملة المجموعة|Comme le groupe|Igual que el grupo
Point|نقطة|Point|Punto
Undo|تراجع|Annuler|Deshacer
Sets|المجموعات|Sets|Sets
Set|المجموعة|Set|Set
Game|الشوط|Jeu|Juego
Games|الأشواط|Jeux|Juegos
Tie-break|كسر التعادل|Tie-break|Tie-break
Golden point|النقطة الذهبية|Point en or|Punto de oro
Deuce|تعادل|Égalité|Iguales
Golden point at 40–40|نقطة ذهبية عند 40–40|Point en or à 40–40|Punto de oro en 40–40
Share live|مشاركة مباشرة|Partager en direct|Compartir en vivo
POINTS HISTORY|سجل النقاط|HISTORIQUE DES POINTS|HISTORIAL DE PUNTOS
Points history|سجل النقاط|Historique des points|Historial de puntos
No-show|غياب|Absence|No presentado
Win|فوز|Victoire|Victoria
Draw|تعادل|Nul|Empate
Loss|خسارة|Défaite|Derrota
No points yet this season|لا نقاط بعد هذا الموسم|Pas encore de points cette saison|Aún no hay puntos esta temporada
AWARDS NIGHT|حفل الجوائز|SOIRÉE DES TROPHÉES|NOCHE DE PREMIOS
Awards night|حفل الجوائز|Soirée des trophées|Noche de premios
Awards|الجوائز|Trophées|Premios
History|السجل|Historique|Historial
This season|هذا الموسم|Cette saison|Esta temporada
Star player|النجم|Joueur star|Jugador estrella
Best win rate|أفضل نسبة فوز|Meilleur taux de victoire|Mejor porcentaje de victorias
Iron player|اللاعب الحديدي|Joueur de fer|Jugador de hierro
Highest rating|أعلى تقييم|Meilleure note|Mejor valoración
Mr Reliable|الأكثر التزامًا|Toujours présent|Siempre presente
Still sealed|لم تُكشف بعد|Encore sous scellé|Aún sellado
Reveal next award|اكشف الجائزة التالية|Révéler le trophée suivant|Revelar el siguiente premio
Reveal all|اكشف الكل|Tout révéler|Revelar todo
Share the poster|شارك الملصق|Partager l'affiche|Compartir el póster
Start again|ابدأ من جديد|Recommencer|Empezar de nuevo
No awards yet|لا جوائز بعد|Pas encore de trophées|Aún no hay premios
Pick the venue|اختر المكان|Choisir le lieu|Elegir el lugar
Tap the map to drop the pin.|انقر على الخريطة لوضع الدبوس.|Touchez la carte pour placer l'épingle.|Toca el mapa para colocar el pin.
My location|موقعي|Ma position|Mi ubicación
Use this spot|استخدم هذا المكان|Utiliser ce lieu|Usar este lugar
Loading map…|جارٍ تحميل الخريطة…|Chargement de la carte…|Cargando mapa…
Pick on the map|اختر على الخريطة|Choisir sur la carte|Elegir en el mapa
Venue pinned|تم تثبيت المكان|Lieu épinglé|Lugar fijado
Games near you|مباريات قريبة منك|Matchs près de vous|Partidos cerca de ti
Rate the court|قيّم الملعب|Notez le terrain|Valora la pista
ratings|تقييمات|avis|valoraciones
Thanks for rating|شكرًا على التقييم|Merci pour votre note|Gracias por valorar
Recent places — tap to reuse|أماكن حديثة — انقر لإعادة الاستخدام|Lieux récents — touchez pour réutiliser|Lugares recientes — toca para reutilizar
Load older messages|تحميل الرسائل الأقدم|Charger les messages plus anciens|Cargar mensajes anteriores
Videos can be up to 60 seconds.|الفيديو حتى 60 ثانية.|Les vidéos durent 60 secondes maximum.|Los vídeos pueden durar hasta 60 segundos.
Round {0}|الجولة {0}|Tour {0}|Ronda {0}
Best of {0}|الأفضل من {0}|Au meilleur des {0}|Al mejor de {0}
TEAM A|الفريق أ|ÉQUIPE A|EQUIPO A
TEAM B|الفريق ب|ÉQUIPE B|EQUIPO B
games|مباريات|matchs|partidos
No cards|بدون بطاقات|Aucun carton|Sin tarjetas
Never missed|لم يغب أبدًا|Jamais absent|Nunca faltó
no-shows|غيابات|absences|ausencias
Games to 6 (win by 2), tie-break at 6–6.|الأشواط حتى 6 (بفارق 2)، وكسر التعادل عند 6–6.|Jeux jusqu'à 6 (2 d'écart), tie-break à 6–6.|Juegos a 6 (diferencia de 2), tie-break en 6–6.
The saved result is the number of sets won.|النتيجة المحفوظة هي عدد المجموعات الفائزة.|Le résultat enregistré est le nombre de sets gagnés.|El resultado guardado es el número de sets ganados.
Sets to {0} (win by 2), deciding set to {1}.|المجموعة حتى {0} (بفارق 2)، والحاسمة حتى {1}.|Sets à {0} (2 d'écart), set décisif à {1}.|Sets a {0} (diferencia de 2), set decisivo a {1}.
Bye · 3 pts|راحة · 3 نقاط|Exempt · 3 pts|Descansa · 3 pts
pts|نقاط|pts|pts
`;
  const DICT = {};
  RAW.trim().split('\n').forEach((line) => { const [en, ar, fr, es] = line.split('|'); DICT[en] = { ar, fr, es }; });
  OS.LANGS = [['en', 'English'], ['ar', 'العربية'], ['fr', 'Français'], ['es', 'Español']];
  OS.lang = OS.lsGet ? OS.lsGet('omnisports.lang', null) || (navigator.language || 'en').slice(0, 2) : 'en';
  try { const q = new URLSearchParams(location.search).get('lang'); if (['en', 'ar', 'fr', 'es'].includes(q)) { OS.lang = q; if (OS.lsSet) OS.lsSet('omnisports.lang', q); } } catch (e) {} // a page link with ?lang=ar opens the app (and its sign-in screen) in that language
  if (!['en', 'ar', 'fr', 'es'].includes(OS.lang)) OS.lang = 'en';
  OS.t = (s) => {
    if (OS.lang === 'en' || s == null) return s;
    const d = DICT[s]; if (d && d[OS.lang]) return d[OS.lang];
    const m = String(s).match(/^([^\p{L}]*)(.*?)([^\p{L}]*)$/u);
    if (m && m[2] && DICT[m[2]] && DICT[m[2]][OS.lang]) return m[1] + DICT[m[2]][OS.lang] + m[3];
    return s;
  };
  // later modules add their own lines in the same English|Arabic|French|Spanish format
  OS.addDict = (raw) => raw.trim().split('\n').forEach((line) => { const [en, ar, fr, es] = line.split('|'); DICT[en] = { ar, fr, es }; });
  OS.setLang = (l) => { OS.lang = l; OS.lsSet('omnisports.lang', l); document.documentElement.lang = l; document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr'; };
  OS.dictSize = () => Object.keys(DICT).length;
})(window.OS);
