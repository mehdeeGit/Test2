/* Mawid shared logic: business types, starter services, free time slots and messages. */
(function () {
  'use strict';
  const M = (window.M = {});
  const t = B.t;
  M.TYPES = [
    ['salon', '💇‍♀️', 'Hair salon'], ['barber', '💈', 'Barber'], ['nails', '💅', 'Nails and beauty'], ['clinic', '🩺', 'Clinic'], ['physio', '🦴', 'Physio and massage'],
    ['tutor', '📚', 'Tutor'], ['car', '🚗', 'Car care'], ['fitness', '🏋️', 'Personal trainer'], ['photo', '📷', 'Photographer'], ['other', '✨', 'Other'],
  ];
  M.typeOf = (k) => M.TYPES.find((x) => x[0] === k) || M.TYPES[M.TYPES.length - 1];
  const S = (name, min, price, from) => ({ name, min, price: price * 100, from: !!from });
  M.STARTER = {
    salon: [S('Haircut and blow-dry', 60, 150), S('Blow-dry', 45, 100), S('Hair colour', 120, 350, 1), S('Kids haircut', 30, 60)],
    barber: [S('Haircut', 30, 50), S('Beard trim', 20, 30), S('Haircut and beard', 45, 70), S('Kids haircut', 25, 40)],
    nails: [S('Manicure', 45, 90), S('Pedicure', 60, 120), S('Gel polish', 60, 150), S('Eyebrow threading', 15, 40)],
    clinic: [S('Consultation', 20, 200), S('Follow-up visit', 15, 100)],
    physio: [S('Assessment', 60, 350), S('Treatment session', 45, 300), S('Sports massage', 60, 280)],
    tutor: [S('Private lesson', 60, 150), S('Trial lesson', 30, 0)],
    car: [S('Exterior wash', 30, 40), S('Full wash inside and out', 60, 90), S('Polish', 120, 300, 1)],
    fitness: [S('Personal training', 60, 200), S('Trial session', 30, 0)],
    photo: [S('Portrait session', 60, 500), S('Event photography (per hour)', 60, 600, 1)],
    other: [S('Appointment', 30, 0)],
  };
  // Gulf week: Saturday to Thursday all day, Friday afternoon
  M.DEFAULT_HOURS = { 0: [['10:00', '22:00']], 1: [['10:00', '22:00']], 2: [['10:00', '22:00']], 3: [['10:00', '22:00']], 4: [['10:00', '22:00']], 5: [['16:00', '22:00']], 6: [['10:00', '22:00']] };
  M.dur = (min) => (min >= 60 ? (Math.floor(min / 60) + ' ' + t('h') + (min % 60 ? ' ' + (min % 60) + ' ' + t('min') : '')) : min + ' ' + t('min'));
  M.price = (s, cur) => (s.price ? (s.from ? t('from') + ' ' : '') + B.money(s.price, cur) : t('Free'));
  const hm = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
  const pad = (n) => String(n).padStart(2, '0');

  // Free start times for one service on one business day. busy = [[startMs, minutes, staffId], ...]
  M.slots = (p, busy, iso, svc, staffId, now) => {
    now = now || Date.now();
    const dow = new Date(iso + 'T12:00:00Z').getUTCDay();
    const staffList = staffId && staffId !== 'any' ? p.staff.filter((s) => s.id === staffId) : p.staff;
    const out = [];
    (p.hours[dow] || []).forEach(([a, b]) => {
      for (let m = hm(a); m + svc.min <= hm(b); m += p.step) {
        const at = B.zepoch(iso, pad(Math.floor(m / 60)) + ':' + pad(m % 60), p.tz);
        if (at < now + (p.lead || 0) * 6e4) continue;
        const free = staffList.find((st) => !(st.off || []).includes(dow) && !busy.some(([t0, mins, sid]) => sid === st.id && at < t0 + mins * 6e4 && t0 < at + svc.min * 6e4));
        if (free) out.push({ at, staff: free.id });
      }
    });
    return out;
  };
  M.days = (p) => { const today = B.zparts(Date.now(), p.tz).iso; const out = []; for (let i = 0; i < (p.horizon || 14); i++) out.push(B.addDays(today, i)); return out; };
  M.openNow = (p) => { const z = B.zparts(Date.now(), p.tz); const m = z.hh * 60 + z.mm; return (p.hours[z.dow] || []).some(([a, b]) => m >= hm(a) && m < hm(b)); };
  M.bookingUrl = (slug) => location.origin + '/b/' + slug;

  // WhatsApp messages, written in the language the app is shown in
  M.msg = {
    request: (p, r) => t('Hello {0}, I would like to book:', p.name) + '\n• ' + r.svcName + '\n• ' + B.fmtDate(r.at, { weekday: 'long', day: 'numeric', month: 'long' }, p.tz) + ' · ' + B.fmtTime(r.at, p.tz) + (p.staff.length > 1 && r.staffName ? '\n• ' + t('With {0}', r.staffName) : '') + '\n' + t('Name: {0}', r.name) + (r.note ? '\n' + t('Note: {0}', r.note) : '') + '\n' + t('Booking ref {0}', r.ref),
    confirm: (p, r) => t('Hi {0}, your booking at {1} is confirmed ✅', r.name.split(' ')[0], p.name) + '\n📅 ' + B.fmtDate(r.at, { weekday: 'long', day: 'numeric', month: 'long' }, p.tz) + ' · ' + B.fmtTime(r.at, p.tz) + '\n✂️ ' + r.svcName + (r.price ? ' · ' + B.money(r.price, p.currency) : '') + (p.address ? '\n📍 ' + p.address : '') + (p.maps ? '\n' + p.maps : '') + (p.deposit ? '\n' + t('To hold your booking, please pay the deposit here: {0}', p.deposit) : '') + '\n' + t('See you soon!'),
    decline: (p, r) => t('Hi {0}, sorry, we cannot take your booking on {1} at {2}.', r.name.split(' ')[0], B.fmtDate(r.at, null, p.tz), B.fmtTime(r.at, p.tz)) + '\n' + t('Choose another time here: {0}', M.bookingUrl(p.slug)),
    remind: (p, r) => t('Hi {0}, a reminder of your booking at {1}:', r.name.split(' ')[0], p.name) + '\n📅 ' + B.fmtDate(r.at, { weekday: 'long', day: 'numeric', month: 'long' }, p.tz) + ' · ' + B.fmtTime(r.at, p.tz) + '\n✂️ ' + r.svcName + '\n' + t('Reply if you need to change it. See you soon!'),
    moved: (p, r) => t('Hi {0}, your booking at {1} has moved to:', r.name.split(' ')[0], p.name) + '\n📅 ' + B.fmtDate(r.at, { weekday: 'long', day: 'numeric', month: 'long' }, p.tz) + ' · ' + B.fmtTime(r.at, p.tz) + '\n' + t('Reply if this time does not suit you.'),
  };
  M.ics = (p, r) => {
    const f = (ms) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const s = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Auress Labs//Mawid//EN', 'BEGIN:VEVENT', 'UID:' + p.slug + '-' + r.ref.replace('#', '') + '@auresslabs.com', 'DTSTAMP:' + f(Date.now()), 'DTSTART:' + f(r.at), 'DTEND:' + f(r.at + r.min * 6e4), 'SUMMARY:' + (r.svcName + ' · ' + p.name).replace(/[,;]/g, ' '), 'LOCATION:' + (p.address || p.city || '').replace(/[,;]/g, ' '), 'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', 'DESCRIPTION:' + r.svcName.replace(/[,;]/g, ' '), 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'text/calendar' })); a.download = 'booking.ics'; a.click();
  };

  B.words(`
Hair salon|صالون شعر|Salon de coiffure
Barber|حلاق|Barbier
Nails and beauty|أظافر وتجميل|Ongles et beauté
Clinic|عيادة|Cabinet médical
Physio and massage|علاج طبيعي ومساج|Kiné et massage
Tutor|مدرّس خصوصي|Cours particuliers
Car care|عناية بالسيارات|Entretien auto
Personal trainer|مدرب شخصي|Coach sportif
Photographer|مصور|Photographe
Other|أخرى|Autre
Haircut and blow-dry|قص وسشوار|Coupe et brushing
Blow-dry|سشوار|Brushing
Hair colour|صبغة شعر|Coloration
Kids haircut|قص شعر أطفال|Coupe enfant
Haircut|قص شعر|Coupe
Beard trim|تهذيب اللحية|Taille de barbe
Haircut and beard|قص ولحية|Coupe et barbe
Manicure|مانيكير|Manucure
Pedicure|باديكير|Pédicure
Gel polish|طلاء جل|Vernis gel
Eyebrow threading|تنظيف الحواجب بالخيط|Épilation des sourcils au fil
Consultation|استشارة|Consultation
Follow-up visit|زيارة متابعة|Visite de suivi
Assessment|تقييم|Bilan
Treatment session|جلسة علاج|Séance
Sports massage|مساج رياضي|Massage sportif
Private lesson|درس خصوصي|Cours particulier
Trial lesson|درس تجريبي|Cours d'essai
Exterior wash|غسيل خارجي|Lavage extérieur
Full wash inside and out|غسيل كامل داخلي وخارجي|Lavage complet intérieur et extérieur
Polish|تلميع|Polissage
Personal training|تدريب شخصي|Coaching personnel
Trial session|جلسة تجريبية|Séance d'essai
Portrait session|جلسة تصوير شخصية|Séance portrait
Event photography (per hour)|تصوير مناسبات (بالساعة)|Photo d'événement (par heure)
Appointment|موعد|Rendez-vous
h|س|h
min|د|min
from|من|à partir de
Hello {0}, I would like to book:|مرحباً {0}، أود حجز:|Bonjour {0}, je souhaite réserver :
With {0}|مع {0}|Avec {0}
Name: {0}|الاسم: {0}|Nom : {0}
Note: {0}|ملاحظة: {0}|Note : {0}
Booking ref {0}|رقم الحجز {0}|Réf. réservation {0}
Hi {0}, your booking at {1} is confirmed ✅|أهلاً {0}، تم تأكيد حجزك لدى {1} ✅|Bonjour {0}, votre réservation chez {1} est confirmée ✅
To hold your booking, please pay the deposit here: {0}|لتثبيت حجزك، يرجى دفع العربون هنا: {0}|Pour garder votre réservation, réglez l'acompte ici : {0}
See you soon!|نراك قريباً!|À bientôt !
Hi {0}, sorry, we cannot take your booking on {1} at {2}.|أهلاً {0}، نعتذر، لا يمكننا قبول حجزك يوم {1} الساعة {2}.|Bonjour {0}, désolé, nous ne pouvons pas prendre votre réservation le {1} à {2}.
Choose another time here: {0}|اختر وقتاً آخر من هنا: {0}|Choisissez un autre créneau ici : {0}
Hi {0}, a reminder of your booking at {1}:|أهلاً {0}، تذكير بحجزك لدى {1}:|Bonjour {0}, rappel de votre réservation chez {1} :
Reply if you need to change it. See you soon!|ردّ إذا احتجت إلى تغييره. نراك قريباً!|Répondez si vous devez la modifier. À bientôt !
Hi {0}, your booking at {1} has moved to:|أهلاً {0}، تم نقل حجزك لدى {1} إلى:|Bonjour {0}, votre réservation chez {1} est déplacée au :
Reply if this time does not suit you.|ردّ إذا لم يناسبك هذا الوقت.|Répondez si ce créneau ne vous convient pas.
`);
})();
