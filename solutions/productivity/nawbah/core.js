/* Nawbah core, shared by the manager app (app/) and the read-only team link (t/): the server calls, week dates, hours,
   the WhatsApp texts, the calendar file, the picture of the week and every word in English, Arabic and French.
   A week travels in one shape everywhere: { start: 'YYYY-MM-DD', ramadan, note, staff: [{ n, c }], sh: [[person, day, 'HH:MM',
   'HH:MM', label] | [person, day, 'off']] }. Nawbah never sends a message: WhatsApp opens with the text ready, and the person
   taps send. Hours are shift lengths (breaks included): a count for the manager, not a payroll or legal figure. */
(function () {
  'use strict';
  const t = B.t, esc = B.esc;
  const NB = (window.NB = {});
  NB.VERSION = '1.0';
  NB.KEEP_WEEKS = 8;
  NB.MAX_STAFF = 25;
  NB.COLOURS = ['#0E7490', '#B45309', '#7C3AED', '#BE123C', '#15803D', '#1D4ED8', '#A16207', '#C2410C', '#4338CA', '#0F766E', '#9D174D', '#475569'];
  // shift sets the manager starts from (labels are written in the manager's language when added; they can rename them)
  NB.SETS = {
    std: [{ l: 'Morning', segs: [['07:00', '15:00']] }, { l: 'Evening', segs: [['15:00', '23:00']] }, { l: 'Split', segs: [['10:00', '14:00'], ['18:00', '22:00']] }],
    ramadan: [{ l: 'Ramadan day', segs: [['09:00', '15:00']], r: 1 }, { l: 'Ramadan night', segs: [['20:00', '02:00']], r: 1 }],
  };
  NB.teamUrl = (id) => location.origin + '/solutions/productivity/nawbah/t/#' + id;

  /* ---------- server ---------- */
  NB.api = async (method, path, body, key) => {
    let r;
    const h = { 'content-type': 'application/json', 'x-nawbah': '1' }; if (key) h['x-nawbah-key'] = key;
    const at = window.AuressGate && window.AuressGate.token; if (at) h['x-al-token'] = at; // AuressLabs sign-in (the manager app only; the team page has no gate)
    try { r = await fetch('/api/biz/nawbah/' + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' }); } catch (e) { const err = new Error('offline'); err.status = 0; throw err; }
    let j = null; try { j = await r.json(); } catch (e) { /* not JSON */ }
    if (!r.ok) { const err = new Error((j && j.error) || 'server'); err.status = r.status; if (window.AuressGate && (err.message === 'signin' || (j && j.gate === 'busy'))) window.AuressGate.recheck(j && j.gate); throw err; }
    return j;
  };
  NB.err = (e) => {
    const c = (e && e.message) || '';
    return t({ offline: 'No connection. Try again when you are online.', not_found: 'This roster was not found. It may have been deleted.', gone: 'This roster has expired and was deleted.', rate_min: 'Too many changes in a minute. Wait a moment and try again.', rate_hour: 'Too many changes this hour. Try again later.', busy: 'Nawbah is busy right now. Try again in a few minutes.', forbidden: 'This link does not allow that.', full: 'This roster is too big to publish. Remove some weeks or people.', week: 'That week cannot be published: it is too far back or too far ahead.', name: 'Every person needs a display name.', staff: 'Add at least one person (up to 25).', shift: 'One of the shifts is not valid. Check the times.', trial_over: 'The free trial for the team link has ended. Your team can still open what you published.', payments_off: 'Team links are not available right now. You can still share the picture and the WhatsApp messages.' }[c] || 'Something went wrong. Try again.');
  };

  /* ---------- dates: a week is 7 calendar days from its first day (no time zone maths needed for the grid) ---------- */
  const noon = (iso) => Date.parse(iso + 'T12:00:00Z');
  NB.dow = (iso) => new Date(noon(iso)).getUTCDay();
  NB.days = (start) => Array.from({ length: 7 }, (_, i) => { const iso = B.addDays(start, i); return { iso, dow: NB.dow(iso), i }; });
  NB.weekStart = (iso, ws) => { const want = ws === 'sun' ? 0 : 6; let d = iso; while (NB.dow(d) !== want) d = B.addDays(d, -1); return d; };
  NB.today = (tz) => B.zparts(Date.now(), tz || B.tz()).iso;
  NB.dayName = (iso, long) => B.fmtDate(noon(iso), { weekday: long ? 'long' : 'short', day: undefined, month: undefined }, 'UTC');
  NB.dayDate = (iso) => B.fmtDate(noon(iso), { weekday: undefined, day: 'numeric', month: 'short' }, 'UTC');
  NB.dayFull = (iso) => B.fmtDate(noon(iso), { weekday: 'short', day: 'numeric', month: 'short' }, 'UTC');
  NB.range = (start) => { const end = B.addDays(start, 6); return B.fmtDate(noon(start), { weekday: undefined, day: 'numeric', month: 'short' }, 'UTC') + ' – ' + B.fmtDate(noon(end), { weekday: undefined, day: 'numeric', month: 'short', year: 'numeric' }, 'UTC'); };
  NB.weekOf = (start) => t('Week of {0}', NB.dayFull(start));
  NB.deleteOn = (ms) => B.fmtDate(ms, { weekday: undefined, day: 'numeric', month: 'long', year: 'numeric' }, 'UTC');

  /* ---------- hours ---------- */
  NB.mins = (hhmm) => { const [h, m] = String(hhmm).split(':').map(Number); return h * 60 + m; };
  NB.len = (s, e) => { const a = NB.mins(s), b = NB.mins(e); return b > a ? b - a : b + 1440 - a; }; // an end before the start is the next day
  NB.seg = (s, e) => s + '–' + e;
  NB.hrsNum = (min) => Math.round((min / 60) * 10) / 10;
  const nb = (s) => String(s).replace(/(\d) (?=\S+$)/, '$1\u00a0'); // '50 h' / '50 ساعة' never parts at the end of a line
  NB.hrs = (min) => { const n = NB.hrsNum(min); if (B.lang !== 'ar') return nb(t('{0} h', n)); if (!Number.isInteger(n)) return nb(n + ' ساعة'); return n === 1 ? 'ساعة واحدة' : n === 2 ? 'ساعتان' : nb(n >= 3 && n <= 10 ? n + ' ساعات' : n + ' ساعة'); };
  NB.hShort = (min) => nb(t('{0} h', NB.hrsNum(min))); // compact, for the grid
  // per person and day: 'off' or a list of { s, e, l }
  NB.grid = (wk) => { const g = wk.staff.map(() => Array.from({ length: 7 }, () => null));
    for (const x of wk.sh) { const row = g[x[0]]; if (!row) continue; if (x[2] === 'off') row[x[1]] = 'off'; else { if (!Array.isArray(row[x[1]])) row[x[1]] = []; row[x[1]].push({ s: x[2], e: x[3], l: x[4] || '' }); } }
    return g; };
  NB.total = (row) => row.reduce((a, c) => a + (Array.isArray(c) ? c.reduce((b, p) => b + NB.len(p.s, p.e), 0) : 0), 0);
  NB.cellText = (c) => (c === 'off' ? t('Day off') : Array.isArray(c) ? c.map((p) => NB.seg(p.s, p.e)).join(' + ') : '');
  NB.cellLabel = (c) => (Array.isArray(c) && c[0].l ? c[0].l : '');

  /* ---------- the WhatsApp texts (the person taps send) ---------- */
  // in that person's language: "your shifts this week"
  NB.personText = (team, wk, si, link, lang) => B.inLang(lang, () => {
    const g = NB.grid(wk)[si], p = wk.staff[si]; if (!g) return '';
    const lines = [t('Hi {0}, your shifts for the week of {1}:', p.n, NB.dayFull(wk.start)), ''];
    NB.days(wk.start).forEach((d, i) => { const c = g[i]; lines.push(NB.dayFull(d.iso) + ' · ' + (c === 'off' ? t('Day off') : Array.isArray(c) ? NB.cellText(c) + (NB.cellLabel(c) ? ' (' + NB.cellLabel(c) + ')' : '') : '—')); });
    lines.push('', t('Total: {0}', NB.hrs(NB.total(g))));
    if (wk.ramadan) lines.push('🌙 ' + t('Ramadan hours this week'));
    if (wk.note) lines.push('📝 ' + wk.note);
    if (link) lines.push('', t('Full roster: {0}', link));
    if (team) lines.push('', '— ' + team);
    return lines.join('\n');
  });
  NB.groupText = (team, wk, link) => [(team ? team + ' · ' : '') + NB.weekOf(wk.start), wk.ramadan ? '🌙 ' + t('Ramadan hours this week') : '', wk.note ? '📝 ' + wk.note : '', '', t('This week’s roster: {0}', link), t('Choose your name to see your own shifts.')].filter((x, i) => x || i === 3).join('\n');
  NB.swapText = (team, wk, si, di) => {
    const g = NB.grid(wk)[si], p = wk.staff[si], d = NB.days(wk.start)[di], c = g && g[di];
    return t('From the roster of {0}, week of {1}.', team, NB.dayFull(wk.start)) + '\n\n' + t('Hi, it’s {0}. Could I swap my shift on {1} ({2})? I can work instead:', p.n, NB.dayFull(d.iso), NB.cellText(c)) + ' ';
  };

  /* ---------- calendar file (.ics): one event per shift, in the team's time zone ---------- */
  const icsEsc = (s) => String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
  const fold = (line) => { const enc = new TextEncoder(); const out = []; let cur = '', n = 0; for (const ch of line) { const b = enc.encode(ch).length; if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; n = 0; } cur += ch; n += b; } out.push(cur); return out.join('\r\n '); };
  const z = (ms) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  NB.ics = (team, tz, wk, si, rid, link) => {
    const g = NB.grid(wk)[si] || [], E = [];
    NB.days(wk.start).forEach((d, i) => { const c = g[i]; if (!Array.isArray(c)) return; c.forEach((p, k) => {
      const a = B.zepoch(d.iso, p.s, tz); let b = B.zepoch(d.iso, p.e, tz); if (b <= a) b = B.zepoch(B.addDays(d.iso, 1), p.e, tz);
      E.push('BEGIN:VEVENT', 'UID:' + rid + '-' + d.iso + '-' + si + '-' + k + '@nawbah.auresslabs.com', 'DTSTAMP:' + z(Date.now()), 'DTSTART:' + z(a), 'DTEND:' + z(b),
        'SUMMARY:' + icsEsc((team ? team + ': ' : '') + (p.l || t('Shift'))), 'DESCRIPTION:' + icsEsc(t('Your shift from the Nawbah roster.') + (link ? '\n' + link : '')),
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT1H', 'DESCRIPTION:' + icsEsc(p.l || t('Shift')), 'END:VALARM', 'END:VEVENT'); }); });
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Auress Labs//Nawbah ' + NB.VERSION + '//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', ...E, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
  };
  NB.giveFile = async (blobOrText, name, type) => {
    const blob = blobOrText instanceof Blob ? blobOrText : new Blob([blobOrText], { type });
    try { const f = new File([blob], name, { type }); if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: name }); return true; } } catch (e) { if (e && e.name === 'AbortError') return false; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return true;
  };
  NB.slug = (s) => String(s || 'nawbah').toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'nawbah';

  /* ---------- the picture of the week (PNG for WhatsApp). The browser's own text engine shapes Arabic and lays it out right
     to left (ctx.direction), so names and day names join correctly. Always light, high contrast, readable on a phone. ---------- */
  NB.picture = (team, wk) => {
    const iso = (v) => '\u2068' + v + '\u2069'; // first-strong isolate: a Latin name stays whole in an Arabic picture
    const rtl = B.lang === 'ar', W = 1280, P = 40, NAME = 250, COL = (W - 2 * P - NAME) / 7, FONT = '"Readex Pro","Readex Pro Arabic","Segoe UI",Roboto,Tahoma,"Noto Sans Arabic","DejaVu Sans",sans-serif';
    const g = NB.grid(wk), days = NB.days(wk.start), LH = 25;
    const rowH = g.map((row) => Math.max(72, 22 + Math.max(1, ...row.map((c) => (Array.isArray(c) ? c.length + (c[0].l ? 1 : 0) : 1))) * LH));
    const top = 150 + (wk.ramadan || wk.note ? 44 : 0), headH = 66, H = top + headH + rowH.reduce((a, b) => a + b, 0) + 90;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    x.direction = rtl ? 'rtl' : 'ltr'; x.textBaseline = 'middle';
    const X = (left, w) => (rtl ? W - left - (w || 0) : left); // mirror a box for right to left
    const f = (w, s) => { x.font = w + ' ' + s + 'px ' + FONT; };
    const fit = (s, max) => { s = String(s); if (x.measureText(s).width <= max) return s; while (s.length > 1 && x.measureText(s + '…').width > max) s = s.slice(0, -1); return s + '…'; };
    x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#1D4ED8'; x.fillRect(0, 0, W, 10);
    x.textAlign = rtl ? 'right' : 'left'; const sx = rtl ? W - P : P;
    x.fillStyle = '#111827'; f(600, 40); x.fillText(iso(fit(team || t('Nawbah'), W - 2 * P)), sx, 62);
    x.fillStyle = '#374151'; f(600, 24); x.fillText(NB.weekOf(wk.start) + '  ·  ' + NB.range(wk.start), sx, 108);
    if (wk.ramadan || wk.note) { f(600, 21); x.fillStyle = '#1E3A8A'; x.fillText(fit([wk.ramadan ? '🌙 ' + t('Ramadan hours this week') : '', wk.note ? '\u2068' + wk.note + '\u2069' : ''].filter(Boolean).join('  ·  '), W - 2 * P), sx, 150); }
    // header row
    let y = top; x.fillStyle = '#F3F4F6'; x.fillRect(P, y, W - 2 * P, headH);
    days.forEach((d, i) => { const bx = X(P + NAME + i * COL, COL); if (d.dow === 5) { x.fillStyle = '#E0E7FF'; x.fillRect(bx, y, COL, headH); }
      x.textAlign = 'center'; x.fillStyle = '#111827'; f(600, 21); x.fillText(NB.dayName(d.iso), bx + COL / 2, y + 22); x.fillStyle = '#4B5563'; f(600, 18); x.fillText(NB.dayDate(d.iso), bx + COL / 2, y + 47); });
    x.textAlign = rtl ? 'right' : 'left'; x.fillStyle = '#4B5563'; f(600, 18); x.fillText(t('Team'), rtl ? W - P - 16 : P + 16, y + headH / 2);
    y += headH;
    g.forEach((row, si) => {
      const h = rowH[si], p = wk.staff[si];
      if (si % 2) { x.fillStyle = '#FAFAFA'; x.fillRect(P, y, W - 2 * P, h); }
      days.forEach((d, i) => { if (d.dow === 5) { x.fillStyle = 'rgba(224,231,255,.55)'; x.fillRect(X(P + NAME + i * COL, COL), y, COL, h); } });
      x.fillStyle = p.c || '#0E7490'; x.fillRect(X(P, 8), y + 10, 8, h - 20);
      x.textAlign = rtl ? 'right' : 'left'; x.fillStyle = '#111827'; f(600, 23); x.fillText(iso(fit(p.n, NAME - 40)), rtl ? W - P - 22 : P + 22, y + h / 2 - 12);
      x.fillStyle = '#4B5563'; f(600, 17); x.fillText(NB.hrs(NB.total(row)), rtl ? W - P - 22 : P + 22, y + h / 2 + 16);
      row.forEach((c, i) => { const cx = X(P + NAME + i * COL, COL) + COL / 2; x.textAlign = 'center';
        if (c === 'off') { x.fillStyle = '#6B7280'; f(600, 18); x.fillText(t('Off'), cx, y + h / 2); return; }
        if (!Array.isArray(c)) { x.fillStyle = '#9CA3AF'; f(600, 18); x.fillText('—', cx, y + h / 2); return; }
        const lines = (c[0].l ? 1 : 0) + c.length; let ly = y + h / 2 - ((lines - 1) * LH) / 2;
        if (c[0].l) { x.fillStyle = p.c || '#0E7490'; f(600, 16); x.fillText(iso(fit(c[0].l, COL - 10)), cx, ly); ly += LH; }
        x.fillStyle = '#111827'; f(600, 19); c.forEach((s) => { x.save(); x.direction = 'ltr'; x.fillText(NB.seg(s.s, s.e), cx, ly); x.restore(); ly += LH; }); });
      x.fillStyle = '#E5E7EB'; x.fillRect(P, y + h - 1, W - 2 * P, 1);
      y += h;
    });
    x.textAlign = rtl ? 'right' : 'left'; x.fillStyle = '#4B5563'; f(600, 17); x.fillText(fit(t('Hours are shift lengths, breaks included.'), W - 2 * P - 260), sx, y + 40);
    x.textAlign = rtl ? 'left' : 'right'; x.fillStyle = '#1D4ED8'; f(600, 17); x.fillText(t('Made with Nawbah · auresslabs.com'), rtl ? P : W - P, y + 40);
    return cv;
  };

  NB.langSelect = () => '<label class="vh" for="lang">' + esc(t('Language')) + '</label><select class="in lang" id="lang">' + [['en', 'English'], ['ar', 'العربية'], ['fr', 'Français']].map(([v, l]) => '<option value="' + v + '" lang="' + v + '"' + (v === B.lang ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>';
  // who keeps the data, where, and how to ask about it (PDPPL basics)
  NB.privacyMore = () => '<p class="small mute" style="margin:6px 0 0">' + esc(t('Auress Labs runs Nawbah and keeps the published roster. It is stored with our hosting provider, Cloudflare, possibly outside Qatar, and Cloudflare uses it only on our instructions.')) + '</p><p class="small" style="margin:2px 0 0"><a class="plink" href="/contact/?topic=privacy&lang=' + B.lang + '">' + esc(t('To see, correct or delete your data, or to complain, contact us')) + '</a></p><p class="small" style="margin:0"><a class="plink" href="/privacy/nawbah/?lang=' + B.lang + '">' + esc(t('Full privacy notice')) + '</a></p>';

  /* ---------- words: English | Arabic | French ---------- */
  B.words(`
Nawbah|نوبة|Nawbah
Staff rota for small teams|جدول مناوبات الفرق الصغيرة|Planning des petites équipes
Skip to content|انتقل إلى المحتوى|Aller au contenu
Language|اللغة|Langue
Morning|صباحي|Matin
Evening|مسائي|Soir
Split|مقسّم|Coupé
Ramadan day|رمضان نهاري|Ramadan jour
Ramadan night|رمضان ليلي|Ramadan nuit
Shift|مناوبة|Service
Day off|إجازة|Repos
Off|إجازة|Repos
Team|الفريق|Équipe
Week of {0}|أسبوع {0}|Semaine du {0}
{0} h|{0} س|{0} h
Total: {0}|المجموع: {0}|Total : {0}
Ramadan hours this week|دوام رمضان هذا الأسبوع|Horaires du Ramadan cette semaine
Hi {0}, your shifts for the week of {1}:|مرحباً {0}، هذه مناوباتك لأسبوع {1}:|Bonjour {0}, voici vos services pour la semaine du {1} :
Full roster: {0}|الجدول كاملاً: {0}|Planning complet : {0}
This week’s roster: {0}|جدول هذا الأسبوع: {0}|Le planning de la semaine : {0}
Choose your name to see your own shifts.|اختر اسمك لترى مناوباتك.|Choisissez votre nom pour voir vos services.
Hi, it’s {0}. Could I swap my shift on {1} ({2})? I can work instead:|مرحباً، أنا {0}. هل يمكنني تبديل مناوبتي يوم {1} ({2})؟ أستطيع العمل بدلاً منها في:|Bonjour, c’est {0}. Puis-je échanger mon service du {1} ({2}) ? Je peux travailler à la place :
From the roster of {0}, week of {1}.|من جدول {0}، أسبوع {1}.|Depuis le planning de {0}, semaine du {1}.
Your shift from the Nawbah roster.|مناوبتك من جدول نوبة.|Votre service, depuis le planning Nawbah.
Hours are shift lengths, breaks included.|الساعات هي مدة المناوبة شاملةً الاستراحة.|Les heures sont la durée des services, pauses comprises.
Made with Nawbah · auresslabs.com|صُنع بواسطة نوبة · auresslabs.com|Fait avec Nawbah · auresslabs.com
No connection. Try again when you are online.|لا يوجد اتصال. حاول مرة أخرى عند الاتصال.|Pas de connexion. Réessayez une fois en ligne.
This roster was not found. It may have been deleted.|لم نجد هذا الجدول. ربما حُذف.|Ce planning est introuvable. Il a peut-être été supprimé.
This roster has expired and was deleted.|انتهت مدة هذا الجدول وحُذف.|Ce planning a expiré et a été supprimé.
Too many changes in a minute. Wait a moment and try again.|تغييرات كثيرة خلال دقيقة. انتظر قليلاً وحاول مجدداً.|Trop de changements en une minute. Attendez un peu et réessayez.
Too many changes this hour. Try again later.|تغييرات كثيرة خلال هذه الساعة. حاول لاحقاً.|Trop de changements cette heure-ci. Réessayez plus tard.
Nawbah is busy right now. Try again in a few minutes.|نوبة مشغولة الآن. حاول بعد دقائق.|Nawbah est occupé. Réessayez dans quelques minutes.
This link does not allow that.|هذا الرابط لا يسمح بذلك.|Ce lien ne le permet pas.
This roster is too big to publish. Remove some weeks or people.|هذا الجدول أكبر من أن يُنشر. احذف بعض الأسابيع أو الأشخاص.|Ce planning est trop grand pour être publié. Retirez des semaines ou des personnes.
That week cannot be published: it is too far back or too far ahead.|لا يمكن نشر هذا الأسبوع: إنه بعيد جداً في الماضي أو المستقبل.|Cette semaine ne peut pas être publiée : elle est trop ancienne ou trop lointaine.
Every person needs a display name.|كل شخص يحتاج إلى اسم ظاهر.|Chaque personne a besoin d’un nom affiché.
Add at least one person (up to 25).|أضف شخصاً واحداً على الأقل (حتى 25).|Ajoutez au moins une personne (25 au plus).
One of the shifts is not valid. Check the times.|إحدى المناوبات غير صحيحة. راجع الأوقات.|Un des services n’est pas valide. Vérifiez les heures.
The free trial for the team link has ended. Your team can still open what you published.|انتهت التجربة المجانية لرابط الفريق. ما زال فريقك يستطيع فتح ما نشرته.|L’essai gratuit du lien d’équipe est terminé. Votre équipe peut toujours ouvrir ce que vous avez publié.
Team links are not available right now. You can still share the picture and the WhatsApp messages.|روابط الفريق غير متاحة الآن. ما زال بإمكانك مشاركة الصورة ورسائل واتساب.|Les liens d’équipe ne sont pas disponibles pour le moment. Vous pouvez toujours partager l’image et les messages WhatsApp.
Something went wrong. Try again.|حدث خطأ. حاول مرة أخرى.|Un problème est survenu. Réessayez.
Auress Labs runs Nawbah and keeps the published roster. It is stored with our hosting provider, Cloudflare, possibly outside Qatar, and Cloudflare uses it only on our instructions.|تدير Auress Labs نوبة وتحتفظ بالجدول المنشور. وهو مخزّن لدى مزوّد الاستضافة لدينا، Cloudflare، وقد يكون خارج قطر، ولا تستخدمه Cloudflare إلا وفق تعليماتنا.|Auress Labs gère Nawbah et conserve le planning publié. Il est stocké chez notre hébergeur, Cloudflare, peut-être hors du Qatar, et Cloudflare ne l’utilise que selon nos instructions.
To see, correct or delete your data, or to complain, contact us|للاطلاع على بياناتك أو تصحيحها أو حذفها، أو لتقديم شكوى، تواصل معنا|Pour consulter, corriger ou supprimer vos données, ou faire une réclamation, contactez-nous
Full privacy notice|إشعار الخصوصية الكامل|Politique de confidentialité complète
Cancel|إلغاء|Annuler
Copy|نسخ|Copier
Copied|تم النسخ|Copié
Copy this link|انسخ هذا الرابط|Copiez ce lien
Loading…|جارٍ التحميل…|Chargement…
Try again|حاول مرة أخرى|Réessayer
About Nawbah|عن نوبة|À propos de Nawbah
A product of Auress Labs|من منتجات Auress Labs|Un produit d’Auress Labs
Back|رجوع|Retour
Saved|تم الحفظ|Enregistré
This browser could not save. Free some space or leave private browsing.|لم يتمكن هذا المتصفح من الحفظ. أفرغ بعض المساحة أو اخرج من التصفح الخاص.|Ce navigateur n’a pas pu enregistrer. Libérez de l’espace ou quittez la navigation privée.
more than {0} on {1}|أكثر من {0} يوم {1}|plus de {0} le {1}
more than {0} this week ({1})|أكثر من {0} هذا الأسبوع ({1})|plus de {0} cette semaine ({1})
no rest day this week|لا يوم راحة هذا الأسبوع|aucun jour de repos cette semaine
fewer than {0} rest days this week|أقل من {0} أيام راحة هذا الأسبوع|moins de {0} jours de repos cette semaine
Your team’s week in two minutes|أسبوع فريقك في دقيقتين|La semaine de votre équipe en deux minutes
Plan the shifts, then send one link, a QR code for the staff room and a picture for WhatsApp. Your staff need no app and no account.|خطّط المناوبات، ثم أرسل رابطاً واحداً ورمز QR لغرفة الموظفين وصورة لواتساب. لا يحتاج موظفوك إلى تطبيق ولا إلى حساب.|Planifiez les services, puis envoyez un lien, un QR code pour la salle du personnel et une image pour WhatsApp. Votre équipe n’a besoin ni d’application ni de compte.
Business name|اسم النشاط التجاري|Nom de l’établissement
e.g. Karak Corner, West Bay|مثال: ركن الكرك، الخليج الغربي|ex. Karak Corner, West Bay
Your week starts on|يبدأ أسبوعك يوم|Votre semaine commence le
Your team: one name per line|فريقك: اسم واحد في كل سطر|Votre équipe : un nom par ligne
A first name or a nickname is enough. No phone numbers needed.|يكفي الاسم الأول أو اسم مختصر. لا حاجة لأرقام الهواتف.|Un prénom ou un surnom suffit. Pas besoin de numéros de téléphone.
Shifts to start with|مناوبات للبدء|Services pour commencer
Morning, Evening and Split|صباحي ومسائي ومقسّم|Matin, soir et coupé
Ramadan day and night|رمضان نهاري وليلي|Ramadan jour et nuit
You can change the times and names later.|يمكنك تغيير الأوقات والأسماء لاحقاً.|Vous pourrez changer les horaires et les noms plus tard.
Make my roster|أنشئ جدولي|Créer mon planning
See an example first|شاهد مثالاً أولاً|Voir d’abord un exemple
Private by default|خاص افتراضياً|Privé par défaut
Everything you type stays on this phone. Only when you publish a week do the display names and shift times go to our server, so the team link works. Phone numbers and roles never leave this phone.|كل ما تكتبه يبقى على هذا الهاتف. فقط عند نشر أسبوع تُرسل الأسماء الظاهرة وأوقات المناوبات إلى خادمنا ليعمل رابط الفريق. أرقام الهواتف والأدوار لا تغادر هذا الهاتف أبداً.|Tout ce que vous saisissez reste sur ce téléphone. Ce n’est qu’à la publication d’une semaine que les noms affichés et les horaires vont sur notre serveur, pour que le lien d’équipe fonctionne. Les numéros et les rôles ne quittent jamais ce téléphone.
No shift|لا مناوبة|Aucun service
reminder|تنبيه|rappel
Tap to set: {0}|اضغط لتعيين: {0}|Touchez pour mettre : {0}
choose a shift first|اختر مناوبة أولاً|choisissez d’abord un service
Add your team first|أضف فريقك أولاً|Ajoutez d’abord votre équipe
Add people|أضف أشخاصاً|Ajouter des personnes
Previous week|الأسبوع السابق|Semaine précédente
Next week|الأسبوع التالي|Semaine suivante
Published|منشور|Publié
Changes not published yet|تغييرات لم تُنشر بعد|Modifications pas encore publiées
Not published yet|لم يُنشر بعد|Pas encore publié
This week|هذا الأسبوع|Cette semaine
Copy last week|انسخ الأسبوع الماضي|Copier la semaine dernière
Ramadan week|أسبوع رمضان|Semaine de Ramadan
Clear the week|امسح الأسبوع|Vider la semaine
Share|شارك|Partager
Publish this week|انشر هذا الأسبوع|Publier cette semaine
Pick a shift, then tap the days|اختر مناوبة ثم اضغط على الأيام|Choisissez un service, puis touchez les jours
Other times|أوقات أخرى|Autres horaires
Rest day|يوم راحة|Jour de repos
Clear|مسح|Effacer
Other times…|أوقات أخرى…|Autres horaires…
Any start and end|أي بداية ونهاية|Début et fin au choix
Pick a shift, then tap the days. Tap again to remove it.|اختر مناوبة ثم اضغط على الأيام. اضغط مرة أخرى لإزالتها.|Choisissez un service, puis touchez les jours. Touchez à nouveau pour l’enlever.
Day|اليوم|Jour
Weekend|عطلة نهاية الأسبوع|Week-end
Week: {0}|الأسبوع: {0}|Semaine : {0}
Hours|الساعات|Heures
Reminder|تنبيه|Rappel
Your reminders|تنبيهاتك|Vos rappels
These are reminders you set in Settings, not legal advice.|هذه تنبيهات حدّدتها أنت في الإعدادات، وليست استشارة قانونية.|Ce sont des rappels que vous avez choisis dans Réglages, pas un conseil juridique.
A note for the team this week (optional)|ملاحظة للفريق هذا الأسبوع (اختياري)|Un mot pour l’équipe cette semaine (facultatif)
e.g. Stock count on Thursday night|مثال: جرد المخزون ليلة الخميس|ex. Inventaire jeudi soir
Everyone with the team link sees it. No personal details, please.|يراها كل من لديه رابط الفريق. من فضلك لا تكتب بيانات شخصية.|Tous ceux qui ont le lien d’équipe le voient. Pas de données personnelles, s’il vous plaît.
People|الأشخاص|Personnes
Usually off: {0}|إجازته المعتادة: {0}|Repos habituel : {0}
Move up|انقل للأعلى|Monter
Edit|تعديل|Modifier
Shifts|المناوبات|Services
Add a shift|أضف مناوبة|Ajouter un service
No shifts yet.|لا مناوبات بعد.|Aucun service pour l’instant.
Ramadan hours|دوام رمضان|Horaires du Ramadan
Add a Ramadan day and a Ramadan night shift, then tick “Ramadan week” on the roster. Change the times to your own hours.|أضف مناوبة رمضان نهارية وأخرى ليلية، ثم فعّل «أسبوع رمضان» في الجدول. غيّر الأوقات لتناسب دوامك.|Ajoutez un service Ramadan jour et un Ramadan nuit, puis cochez « Semaine de Ramadan » sur le planning. Adaptez les horaires aux vôtres.
Add the Ramadan shifts|أضف مناوبات رمضان|Ajouter les services du Ramadan
Share the roster|شارك الجدول|Partager le planning
Team link|رابط الفريق|Lien d’équipe
One link for the whole team: staff open it in any browser and choose their name. No app, no account.|رابط واحد لكل الفريق: يفتحه الموظفون في أي متصفح ويختارون أسماءهم. بلا تطبيق وبلا حساب.|Un seul lien pour toute l’équipe : chacun l’ouvre dans n’importe quel navigateur et choisit son nom. Sans application ni compte.
Publishing sends only the display names, a colour and the shift times to our server. Roles and phone numbers stay on this phone.|النشر يرسل إلى خادمنا الأسماء الظاهرة ولوناً وأوقات المناوبات فقط. الأدوار وأرقام الهواتف تبقى على هذا الهاتف.|La publication n’envoie à notre serveur que les noms affichés, une couleur et les horaires. Les rôles et les numéros restent sur ce téléphone.
This week is published|هذا الأسبوع منشور|Cette semaine est publiée
This week is not published yet|هذا الأسبوع لم يُنشر بعد|Cette semaine n’est pas encore publiée
Publish the changes|انشر التغييرات|Publier les modifications
Send to the team group|أرسل إلى مجموعة الفريق|Envoyer au groupe de l’équipe
Print the QR for the staff room|اطبع رمز QR لغرفة الموظفين|Imprimer le QR pour la salle du personnel
Show the QR code|اعرض رمز QR|Afficher le QR code
Scan to see the roster|امسح الرمز لرؤية الجدول|Scannez pour voir le planning
Anyone with this link can see the roster. It stays the same every week, so the QR on the wall keeps working.|يمكن لأي شخص لديه هذا الرابط رؤية الجدول. يبقى الرابط نفسه كل أسبوع، فيظل رمز QR على الحائط صالحاً.|Toute personne qui a ce lien peut voir le planning. Il reste le même chaque semaine, donc le QR au mur continue de fonctionner.
Opened by your team on {0} days|فتحه فريقك في {0} أيام|Ouvert par votre équipe {0} jours
The free trial has ended|انتهت الفترة التجريبية المجانية|L’essai gratuit est terminé
Your team can still open what you published until it expires. Paid plans are not open yet: talk to us if you want to keep publishing.|ما زال بإمكان فريقك فتح ما نشرته حتى تنتهي صلاحيته. الخطط المدفوعة غير متاحة بعد: تواصل معنا إن أردت متابعة النشر.|Votre équipe peut encore ouvrir ce que vous avez publié jusqu’à son expiration. Les offres payantes ne sont pas encore ouvertes : parlez-nous si vous voulez continuer à publier.
Talk to us|تواصل معنا|Parlez-nous
Free trial: you can publish until {0}.|فترة تجريبية مجانية: يمكنك النشر حتى {0}.|Essai gratuit : vous pouvez publier jusqu’au {0}.
Picture of the week|صورة الأسبوع|Image de la semaine
The same picture you used to send of the whiteboard, but clear. It is made on this phone.|مثل صورة السبورة التي كنت ترسلها، لكن واضحة. تُصنع على هذا الهاتف.|La même photo du tableau blanc que vous envoyiez, mais lisible. Elle est créée sur ce téléphone.
The roster for {0} as a picture|جدول {0} كصورة|Le planning du {0} en image
Share the picture|شارك الصورة|Partager l’image
Make the picture|اصنع الصورة|Créer l’image
Each person’s shifts|مناوبات كل شخص|Les services de chacun
WhatsApp opens with their shifts for this week, in their language. You tap send.|يُفتح واتساب ومعه مناوباته لهذا الأسبوع بلغته. وأنت تضغط إرسال.|WhatsApp s’ouvre avec ses services de la semaine, dans sa langue. Vous touchez Envoyer.
no number: choose the chat in WhatsApp|بلا رقم: اختر المحادثة في واتساب|pas de numéro : choisissez la discussion dans WhatsApp
Send|أرسل|Envoyer
More|المزيد|Plus
Export the week (CSV)|صدّر الأسبوع (CSV)|Exporter la semaine (CSV)
Take this week down|أزِل هذا الأسبوع|Retirer cette semaine
Turn off the team link|أوقف رابط الفريق|Désactiver le lien d’équipe
Each published week is deleted automatically 8 weeks after it ends.|يُحذف كل أسبوع منشور تلقائياً بعد 8 أسابيع من نهايته.|Chaque semaine publiée est supprimée automatiquement 8 semaines après sa fin.
Settings|الإعدادات|Réglages
Friday is shown as the weekend day in every grid.|يظهر يوم الجمعة كيوم عطلة في كل جدول.|Le vendredi est indiqué comme jour de week-end dans chaque grille.
Nawbah warns you when a person goes over the limits you choose here. These are your own reminders, not legal advice: check the rules that apply to your business.|تنبّهك نوبة عندما يتجاوز شخص الحدود التي تختارها هنا. هذه تنبيهاتك الخاصة وليست استشارة قانونية: تحقّق من القواعد التي تنطبق على نشاطك.|Nawbah vous prévient quand une personne dépasse les limites choisies ici. Ce sont vos propres rappels, pas un conseil juridique : vérifiez les règles qui s’appliquent à votre activité.
Most hours in a day|أقصى ساعات في اليوم|Heures maximum par jour
off|متوقف|désactivé
Most hours in a week|أقصى ساعات في الأسبوع|Heures maximum par semaine
Rest days each week, at least|أيام الراحة في الأسبوع، على الأقل|Jours de repos par semaine, au moins
Save|حفظ|Enregistrer
Backup and another phone|نسخة احتياطية وهاتف آخر|Sauvegarde et autre téléphone
Your roster lives in this browser. Save a backup file to keep it safe or to open it on another phone.|جدولك محفوظ في هذا المتصفح. احفظ ملفاً احتياطياً لحمايته أو لفتحه على هاتف آخر.|Votre planning est dans ce navigateur. Enregistrez une sauvegarde pour le garder ou l’ouvrir sur un autre téléphone.
Backup files contain your team’s phone numbers and your manager key; keep them private.|تحتوي ملفات النسخ الاحتياطي على أرقام هواتف فريقك ومفتاح المدير؛ احتفظ بها لنفسك.|Les fichiers de sauvegarde contiennent les numéros de votre équipe et votre clé de responsable ; gardez-les privés.
Save a backup file|احفظ ملفاً احتياطياً|Enregistrer une sauvegarde
Open a backup file|افتح ملفاً احتياطياً|Ouvrir une sauvegarde
Privacy|الخصوصية|Confidentialité
Nawbah keeps your planning on this phone. When you publish a week, our server keeps only the business name, display names, a colour per person, the shift times and your note, and deletes each week 8 weeks after it ends. No phone numbers, no roles, no accounts. We never send messages for you.|تحفظ نوبة تخطيطك على هذا الهاتف. عند نشر أسبوع، يحفظ خادمنا فقط اسم النشاط والأسماء الظاهرة ولوناً لكل شخص وأوقات المناوبات وملاحظتك، ويحذف كل أسبوع بعد 8 أسابيع من نهايته. لا أرقام هواتف ولا أدوار ولا حسابات. لا نرسل رسائل نيابةً عنك أبداً.|Nawbah garde votre planification sur ce téléphone. Quand vous publiez une semaine, notre serveur ne garde que le nom de l’établissement, les noms affichés, une couleur par personne, les horaires et votre mot, et supprime chaque semaine 8 semaines après sa fin. Pas de numéros, pas de rôles, pas de comptes. Nous n’envoyons jamais de messages à votre place.
Use first names or nicknames only, and tell your team that the roster is shared this way.|استخدم الأسماء الأولى أو أسماء مختصرة فقط، وأخبر فريقك أن الجدول يُشارك بهذه الطريقة.|Utilisez seulement des prénoms ou des surnoms, et dites à votre équipe que le planning est partagé ainsi.
Plan|الخطة|Offre
Planning, the picture and the WhatsApp messages work on this phone without the team link.|التخطيط والصورة ورسائل واتساب تعمل على هذا الهاتف دون رابط الفريق.|La planification, l’image et les messages WhatsApp fonctionnent sur ce téléphone sans le lien d’équipe.
This phone|هذا الهاتف|Ce téléphone
Delete the team, the shifts and every week from this browser. A published team link keeps working until you turn it off or it expires.|احذف الفريق والمناوبات وكل الأسابيع من هذا المتصفح. يبقى رابط الفريق المنشور يعمل حتى توقفه أو تنتهي صلاحيته.|Supprimez l’équipe, les services et toutes les semaines de ce navigateur. Un lien d’équipe publié continue de fonctionner jusqu’à ce que vous le désactiviez ou qu’il expire.
Delete everything on this phone|احذف كل شيء من هذا الهاتف|Tout supprimer sur ce téléphone
Add a person|أضف شخصاً|Ajouter une personne
Display name|الاسم الظاهر|Nom affiché
A first name or a nickname. Everyone with the team link sees it.|اسم أول أو اسم مختصر. يراه كل من لديه رابط الفريق.|Un prénom ou un surnom. Tous ceux qui ont le lien d’équipe le voient.
Role (optional, stays on this phone)|الدور (اختياري، يبقى على هذا الهاتف)|Rôle (facultatif, reste sur ce téléphone)
e.g. Barista|مثال: باريستا|ex. Barista
Colour|اللون|Couleur
Language for their messages|لغة رسائله|Langue de ses messages
WhatsApp number (optional)|رقم واتساب (اختياري)|Numéro WhatsApp (facultatif)
Stays on this phone only. It opens their chat directly when you send their shifts.|يبقى على هذا الهاتف فقط. يفتح محادثته مباشرة عند إرسال مناوباته.|Reste uniquement sur ce téléphone. Il ouvre directement sa discussion quand vous envoyez ses services.
Usual day off|الإجازة المعتادة|Jour de repos habituel
New weeks start with these days off.|تبدأ الأسابيع الجديدة بهذه الإجازات.|Les nouvelles semaines commencent avec ces jours de repos.
Remove|إزالة|Retirer
Remove {0}?|إزالة {0}؟|Retirer {0} ?
Their shifts are removed from every week on this phone. Published weeks change when you publish again.|تُزال مناوباته من كل الأسابيع على هذا الهاتف. تتغير الأسابيع المنشورة عند النشر مرة أخرى.|Ses services sont retirés de toutes les semaines sur ce téléphone. Les semaines publiées changent quand vous publiez à nouveau.
Removed|تمت الإزالة|Retiré
Add one with details|أضف شخصاً بالتفاصيل|En ajouter un avec détails
Add|أضف|Ajouter
Name|الاسم|Nom
e.g. Morning|مثال: صباحي|ex. Matin
Starts|يبدأ|Début
Ends|ينتهي|Fin
Second part, for a split shift (optional)|الجزء الثاني، للمناوبة المقسّمة (اختياري)|Deuxième partie, pour un service coupé (facultatif)
An end time before the start time means the next morning.|وقت انتهاء قبل وقت البدء يعني صباح اليوم التالي.|Une heure de fin avant l’heure de début signifie le lendemain matin.
Ramadan shift|مناوبة رمضان|Service du Ramadan
Changing a shift does not change days you already filled.|تغيير المناوبة لا يغيّر الأيام التي ملأتها سابقاً.|Modifier un service ne change pas les jours déjà remplis.
Delete|حذف|Supprimer
Deleted|تم الحذف|Supprimé
Please give the shift a name.|من فضلك أعطِ المناوبة اسماً.|Donnez un nom au service, s’il vous plaît.
Up to 12 shifts.|حتى 12 مناوبة.|Jusqu’à 12 services.
Label (optional)|التسمية (اختياري)|Libellé (facultatif)
Use these times|استخدم هذه الأوقات|Utiliser ces horaires
Now tap the days for these times.|الآن اضغط على الأيام لهذه الأوقات.|Touchez maintenant les jours pour ces horaires.
Please add the business name.|من فضلك أضف اسم النشاط التجاري.|Ajoutez le nom de l’établissement, s’il vous plaît.
Published. Now share the team link.|تم النشر. شارك الآن رابط الفريق.|Publié. Partagez maintenant le lien d’équipe.
Your team link has expired or was turned off. Publish again to make a new one.|انتهت صلاحية رابط فريقك أو تم إيقافه. انشر مرة أخرى لإنشاء رابط جديد.|Votre lien d’équipe a expiré ou a été désactivé. Publiez à nouveau pour en créer un nouveau.
Role|الدور|Rôle
Karak Corner (example)|ركن الكرك (مثال)|Karak Corner (exemple)
This is an example. Change anything, or delete it in Settings.|هذا مثال. غيّر ما تشاء، أو احذفه من الإعدادات.|Ceci est un exemple. Modifiez ce que vous voulez, ou supprimez-le dans Réglages.
Last week is empty on this phone.|الأسبوع الماضي فارغ على هذا الهاتف.|La semaine dernière est vide sur ce téléphone.
Copy last week?|نسخ الأسبوع الماضي؟|Copier la semaine dernière ?
This replaces the shifts already on this week.|سيستبدل هذا المناوبات الموجودة في هذا الأسبوع.|Cela remplace les services déjà prévus cette semaine.
Copy|نسخ|Copier
Last week copied|تم نسخ الأسبوع الماضي|Semaine dernière copiée
Clear this week?|مسح هذا الأسبوع؟|Vider cette semaine ?
Every shift and day off on this week is removed from this phone.|ستُزال كل المناوبات والإجازات في هذا الأسبوع من هذا الهاتف.|Tous les services et jours de repos de cette semaine sont retirés de ce téléphone.
Take this week down?|إزالة هذا الأسبوع؟|Retirer cette semaine ?
Your team will no longer see this week on the team link.|لن يرى فريقك هذا الأسبوع على رابط الفريق بعد الآن.|Votre équipe ne verra plus cette semaine sur le lien d’équipe.
Take it down|أزِله|La retirer
Taken down|تمت الإزالة|Retirée
Turn off the team link?|إيقاف رابط الفريق؟|Désactiver le lien d’équipe ?
Every published week is deleted now and the link and QR code stop working. Your planning stays on this phone.|تُحذف كل الأسابيع المنشورة الآن ويتوقف الرابط ورمز QR عن العمل. يبقى تخطيطك على هذا الهاتف.|Toutes les semaines publiées sont supprimées maintenant et le lien et le QR code cessent de fonctionner. Votre planification reste sur ce téléphone.
Turn off|إيقاف|Désactiver
The team link is off|رابط الفريق متوقف|Le lien d’équipe est désactivé
Delete everything on this phone?|حذف كل شيء من هذا الهاتف؟|Tout supprimer sur ce téléphone ?
Saved. Publish again so the team link uses the new week.|تم الحفظ. انشر مرة أخرى ليستخدم رابط الفريق الأسبوع الجديد.|Enregistré. Publiez à nouveau pour que le lien d’équipe utilise la nouvelle semaine.
That file is not a Nawbah backup.|هذا الملف ليس نسخة احتياطية من نوبة.|Ce fichier n’est pas une sauvegarde Nawbah.
Replace what is on this phone?|استبدال ما على هذا الهاتف؟|Remplacer ce qui est sur ce téléphone ?
The backup replaces the team, the shifts and the weeks on this phone.|تستبدل النسخة الاحتياطية الفريق والمناوبات والأسابيع على هذا الهاتف.|La sauvegarde remplace l’équipe, les services et les semaines sur ce téléphone.
Replace|استبدال|Remplacer
Backup opened|تم فتح النسخة الاحتياطية|Sauvegarde ouverte
Your roster is ready. Pick a shift, then tap the days.|جدولك جاهز. اختر مناوبة ثم اضغط على الأيام.|Votre planning est prêt. Choisissez un service, puis touchez les jours.
Ask your manager for the current link.|اطلب الرابط الحالي من مديرك.|Demandez le lien actuel à votre responsable.
The team roster. Choose your name to see your own shifts.|جدول الفريق. اختر اسمك لترى مناوباتك.|Le planning de l’équipe. Choisissez votre nom pour voir vos services.
Week|الأسبوع|Semaine
Show|اعرض|Afficher
Everyone|الجميع|Tout le monde
Note from your manager|ملاحظة من مديرك|Mot de votre responsable
Your hours this week|ساعاتك هذا الأسبوع|Vos heures cette semaine
Add to my calendar|أضف إلى تقويمي|Ajouter à mon agenda
Ask to swap a shift|اطلب تبديل مناوبة|Demander un échange de service
Today|اليوم|Aujourd’hui
No shifts|لا مناوبات|Aucun service
This week is deleted automatically on {0}.|يُحذف هذا الأسبوع تلقائياً في {0}.|Cette semaine est supprimée automatiquement le {0}.
Your manager made this roster with Nawbah and shares it with the team. Only display names and shift times are kept. Your choice of name stays in this browser.|أعدّ مديرك هذا الجدول بنوبة ويشاركه مع الفريق. تُحفظ الأسماء الظاهرة وأوقات المناوبات فقط. اختيارك لاسمك يبقى في هذا المتصفح.|Votre responsable a fait ce planning avec Nawbah et le partage avec l’équipe. Seuls les noms affichés et les horaires sont gardés. Le nom que vous choisissez reste dans ce navigateur.
Make a roster for your own team|أنشئ جدولاً لفريقك|Créer un planning pour votre équipe
Pick the shift. WhatsApp opens with your message ready: choose your manager’s chat and tap send.|اختر المناوبة. يُفتح واتساب ورسالتك جاهزة: اختر محادثة مديرك واضغط إرسال.|Choisissez le service. WhatsApp s’ouvre avec votre message prêt : choisissez la discussion de votre responsable et touchez Envoyer.
You have no shifts this week.|ليس لديك مناوبات هذا الأسبوع.|Vous n’avez aucun service cette semaine.
Close|إغلاق|Fermer
This link is not complete.|هذا الرابط غير مكتمل.|Ce lien est incomplet.
Barista|باريستا|Barista
Cashier|كاشير|Caissier
Kitchen|المطبخ|Cuisine
Supervisor|مشرف|Responsable
Roster|الجدول|Planning
Stock count on Thursday night|جرد المخزون ليلة الخميس|Inventaire jeudi soir
`);
})();
