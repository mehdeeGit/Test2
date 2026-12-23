/* Auress Labs: one search for every app, and "Your dock" (favourites kept on this device only).
   Source of truth: Test2 search/search.js. _studio/search-build.mjs copies it, search.css and search-index.json to
   auress-apps site/ and adds <script src="/search/search.js?v=..."> to every page with the site header.
   No outside service, no tracking: the index is a static JSON file and everything the visitor keeps (dock, recent
   searches, last app, bigger text) stays in this browser's localStorage. Voice search uses the browser's own speech
   recognition, only where it exists and the page allows the microphone. */
(function () {
  'use strict';
  if (window.__alSearch) return; window.__alSearch = 1;
  var D = document, H = D.documentElement;
  H.classList.add('srch-js'); // the hearts written into the page work now (the head sets it first; this is the fallback)
  var me = D.currentScript || D.querySelector('script[src*="/search/search.js"]');
  var VER = ((me && me.src) || '').split('v=')[1] || '0';
  var IDX_URL = '/search-index.json?v=' + VER;

  /* ---------- words (EN, AR, FR) ---------- */
  var T = {
    en: { search: 'Search', open: 'Search apps', ph: 'Try “zakat”, “passport”, “موعد”, “padel”…', label: 'Search Auress Labs', voice: 'Search by voice', listening: 'Listening… speak now', close: 'Close', cancel: 'Cancel',
      res: function (n) { return n === 1 ? '1 result' : n + ' results'; }, also: 'Also searching:', none: 'Nothing matches “{q}” yet.', noneP: 'Tell us what you need. If it helps people, we may build it.', noneB: 'Tell us what you need',
      noneM: 'I searched the Auress Labs site for “{q}” and found nothing. What I need: ', intents: 'Try one of these', recent: 'Recent searches', clear: 'Clear', cont: 'Continue where you left off',
      dock: 'Your dock', note: 'Saved on this device only', empty: 'Tap the heart on any app to keep it here.', find: 'Find an app', add: function (n) { return 'Add ' + n + ' to your dock'; }, addS: 'Add to your dock',
      big: 'Bigger text', move: 'Move my dock to another phone', moveP: 'Scan this code with the other phone, or send it the link. Your list travels inside the link: nothing is stored on our side.',
      copy: 'Copy link', copied: 'Link copied', share: 'Share', reorder: 'Reorder', done: 'Done', up: function (n) { return 'Move ' + n + ' earlier'; }, down: function (n) { return 'Move ' + n + ' later'; }, moved: function (a) { return a[0] + ' moved to ' + a[1]; },
      rm: function (n) { return 'Remove ' + n + ' from your dock'; }, imp: function (n) { return n === 1 ? 'Add this app to your dock?' : 'Add these ' + n + ' apps to your dock?'; }, impB: 'Add them', impNo: 'No thanks',
      blocked: 'Your browser is blocking storage, so your dock lasts until you close this tab.', free: 'Free', 'new': 'New', early: 'Early access', forever: 'Free forever', foreverL: 'Free forever: no account, no ads, no paid tier',
      all: 'All', allApps: 'All apps', showAll: function (n) { return 'Show all ' + n + ' apps'; }, keys: '↑ ↓ move · Enter opens · Esc closes', faithH: 'Faith and culture apps are free, forever', faithB: 'See Zakati and Wirdna',
      bar: 'Your dock', sheet: 'Search', loading: 'Loading the app list…', offline: 'The app list could not load. Check your connection and try again.', more: 'More' },
    ar: { search: 'بحث', open: 'ابحث في التطبيقات', ph: 'جرّب «زكاة» أو «جواز» أو «موعد» أو «بادل»…', label: 'ابحث في Auress Labs', voice: 'البحث بالصوت', listening: 'أستمع إليك… تكلّم الآن', close: 'إغلاق', cancel: 'إلغاء',
      res: function (n) { return n === 1 ? 'نتيجة واحدة' : n === 2 ? 'نتيجتان' : n <= 10 ? n + ' نتائج' : n + ' نتيجة'; }, also: 'نبحث أيضًا عن:', none: 'لا يوجد ما يطابق «{q}» بعد.', noneP: 'أخبرنا بما تحتاجه. إن كان يفيد الناس فقد نبنيه.', noneB: 'أخبرنا بما تحتاجه',
      noneM: 'بحثت في موقع Auress Labs عن «{q}» ولم أجد شيئًا. ما أحتاجه: ', intents: 'جرّب أحد هذه', recent: 'عمليات البحث الأخيرة', clear: 'مسح', cont: 'أكمل من حيث توقفت',
      dock: 'تطبيقاتك المفضّلة', note: 'محفوظة على هذا الجهاز فقط', empty: 'اضغط على القلب في أي تطبيق لتحتفظ به هنا.', find: 'ابحث عن تطبيق', add: function (n) { return 'أضف ' + n + ' إلى المفضّلة'; }, addS: 'أضف إلى المفضّلة',
      big: 'خط أكبر', move: 'انقل المفضّلة إلى هاتف آخر', moveP: 'امسح هذا الرمز بالهاتف الآخر، أو أرسل إليه الرابط. القائمة داخل الرابط نفسه، ولا نحفظ شيئًا عندنا.',
      copy: 'نسخ الرابط', copied: 'تم نسخ الرابط', share: 'مشاركة', reorder: 'إعادة الترتيب', done: 'تم', up: function (n) { return 'قدّم ' + n; }, down: function (n) { return 'أخّر ' + n; }, moved: function (a) { return 'نُقل ' + a[0] + ' إلى الموضع ' + a[1]; },
      rm: function (n) { return 'أزل ' + n + ' من المفضّلة'; }, imp: function (n) { return n === 1 ? 'أتضيف هذا التطبيق إلى مفضّلتك؟' : 'أتضيف هذه التطبيقات (' + n + ') إلى مفضّلتك؟'; }, impB: 'أضفها', impNo: 'لا، شكرًا',
      blocked: 'متصفحك يمنع الحفظ، لذلك تبقى المفضّلة حتى تغلق هذه الصفحة.', free: 'مجاني', 'new': 'جديد', early: 'وصول مبكر', forever: 'مجاني دائمًا', foreverL: 'مجاني دائمًا: بلا حساب، بلا إعلانات، بلا اشتراك مدفوع',
      all: 'الكل', allApps: 'كل التطبيقات', showAll: function (n) { return 'اعرض كل التطبيقات (' + n + ')'; }, keys: '↑ ↓ للتنقل · Enter للفتح · Esc للإغلاق', faithH: 'تطبيقات الإيمان والثقافة مجانية دائمًا', faithB: 'اكتشف زكاتي ووِردنا',
      bar: 'تطبيقاتك المفضّلة', sheet: 'البحث', loading: 'نحمّل قائمة التطبيقات…', offline: 'تعذّر تحميل قائمة التطبيقات. تحقّق من الاتصال وحاول مجددًا.', more: 'المزيد' },
    fr: { search: 'Rechercher', open: 'Rechercher une app', ph: 'Essayez « zakat », « passeport », « موعد », « padel »…', label: 'Rechercher sur Auress Labs', voice: 'Recherche vocale', listening: 'Je vous écoute… parlez', close: 'Fermer', cancel: 'Annuler',
      res: function (n) { return n < 2 ? n + ' résultat' : n + ' résultats'; }, also: 'Nous cherchons aussi :', none: 'Rien ne correspond à « {q} » pour l’instant.', noneP: 'Dites-nous ce qu’il vous faut. Si cela aide, nous pourrions le créer.', noneB: 'Dites-nous ce qu’il vous faut',
      noneM: 'J’ai cherché « {q} » sur le site Auress Labs sans rien trouver. Ce qu’il me faut : ', intents: 'Essayez', recent: 'Recherches récentes', clear: 'Effacer', cont: 'Reprendre là où vous en étiez',
      dock: 'Vos favoris', note: 'Enregistrés sur cet appareil uniquement', empty: 'Touchez le cœur d’une app pour la garder ici.', find: 'Trouver une app', add: function (n) { return 'Ajouter ' + n + ' à vos favoris'; }, addS: 'Ajouter à vos favoris',
      big: 'Texte plus grand', move: 'Transférer mes favoris sur un autre téléphone', moveP: 'Scannez ce code avec l’autre téléphone, ou envoyez-lui le lien. Votre liste voyage dans le lien : rien n’est gardé chez nous.',
      copy: 'Copier le lien', copied: 'Lien copié', share: 'Partager', reorder: 'Réorganiser', done: 'Terminé', up: function (n) { return 'Avancer ' + n; }, down: function (n) { return 'Reculer ' + n; }, moved: function (a) { return a[0] + ' déplacé en position ' + a[1]; },
      rm: function (n) { return 'Retirer ' + n + ' de vos favoris'; }, imp: function (n) { return n === 1 ? 'Ajouter cette app à vos favoris ?' : 'Ajouter ces ' + n + ' apps à vos favoris ?'; }, impB: 'Les ajouter', impNo: 'Non merci',
      blocked: 'Votre navigateur bloque l’enregistrement : vos favoris restent jusqu’à la fermeture de cet onglet.', free: 'Gratuit', 'new': 'Nouveau', early: 'Accès anticipé', forever: 'Gratuit pour toujours', foreverL: 'Gratuit pour toujours : sans compte, sans publicité, sans offre payante',
      all: 'Toutes', allApps: 'Toutes les apps', showAll: function (n) { return 'Voir les ' + n + ' apps'; }, keys: '↑ ↓ choisir · Entrée ouvre · Échap ferme', faithH: 'Les apps de foi et de culture sont gratuites, pour toujours', faithB: 'Découvrir Zakati et Wirdna',
      bar: 'Vos favoris', sheet: 'Recherche', loading: 'Chargement de la liste des apps…', offline: 'La liste des apps n’a pas pu se charger. Vérifiez la connexion et réessayez.', more: 'Plus' }
  };
  function lang() { var l = (H.getAttribute('lang') || 'en').slice(0, 2).toLowerCase(); return T[l] ? l : 'en'; }
  function t(k, a) { var v = T[lang()][k]; if (v == null) v = T.en[k]; return typeof v === 'function' ? v(a) : v; }

  /* ---------- storage: localStorage behind try/catch, memory when it is blocked ---------- */
  var mem = {}, canStore = (function () { try { var k = '__al_t'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return true; } catch (e) { return false; } })();
  function get(k, d) { if (canStore) { try { var v = localStorage.getItem(k); if (v != null) return JSON.parse(v); } catch (e) { } } return k in mem ? mem[k] : d; }
  function put(k, v) { mem[k] = v; if (canStore) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } }
  var dock = clean(get('al-dock', [])); function clean(a) { return Array.isArray(a) ? a.filter(function (x, i) { return typeof x === 'string' && /^[a-z0-9-]{2,40}$/.test(x) && a.indexOf(x) === i; }).slice(0, 24) : []; }
  function setDock(a) { dock = clean(a); put('al-dock', dock); renderAll(); }
  function inDock(id) { return dock.indexOf(id) >= 0; }
  function toggle(id) { setDock(inDock(id) ? dock.filter(function (x) { return x !== id; }) : dock.concat(id)); }

  /* ---------- bigger text ---------- */
  function applyBig() { H.classList.toggle('srch-big', !!get('al-big', false)); }
  applyBig();

  /* ---------- text matching: Arabic letters, accents, one typo, three languages ---------- */
  var STOP = { my: 1, a: 1, an: 1, the: 1, to: 1, 'for': 1, i: 1, need: 1, want: 1, how: 1, of: 1, and: 1, 'in': 1, on: 1, me: 1, app: 1,
    'في': 1, 'من': 1, 'على': 1, 'الى': 1, 'عن': 1, 'اريد': 1, 'كيف': 1, 'تطبيق': 1, 'لي': 1,
    le: 1, la: 1, les: 1, un: 1, une: 1, des: 1, de: 1, du: 1, mon: 1, ma: 1, mes: 1, pour: 1, je: 1, et: 1, 'à': 1, en: 1, l: 1, d: 1 };
  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[’'`«»“”"()\[\]{}.,;:!?؟،؛·\/\\|+*&_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function stem(w) { return /^[\u0600-\u06FF]/.test(w) && w.length > 4 && w.slice(0, 2) === 'ال' ? w.slice(2) : w; }
  function words(s) { var n = norm(s); return n ? n.split(' ').map(stem) : []; }
  // true when a and b differ by at most one insertion, deletion, substitution or swap of two neighbours
  function near(a, b) {
    var la = a.length, lb = b.length; if (Math.abs(la - lb) > 1) return false; if (a === b) return true;
    var i = 0; while (i < la && i < lb && a[i] === b[i]) i++;
    if (la === lb) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
    return la > lb ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  }
  function hit(q, w) { // 3 exact, 2 prefix, 1 one typo, 0 none
    if (w === q) return 3; if (q.length >= 2 && w.indexOf(q) === 0) return 2;
    if (q.length >= 4 && (near(q, w) || (w.length > q.length && near(q, w.slice(0, q.length))))) return 1;
    return 0;
  }
  function prep(a) { // cached word lists of one entry
    if (a._p) return a._p; var n = [], k = [], l = [];
    ['en', 'ar', 'fr'].forEach(function (x) { if (a.n[x]) n = n.concat(words(a.n[x])); if (a.l && a.l[x]) l = l.concat(words(a.l[x])); });
    n.push(norm(a.n.en).replace(/ /g, ''));
    (a.k || []).forEach(function (g) { var parts = g.split('|'); k.push({ g: parts, w: parts.map(words) }); });
    return (a._p = { n: n, k: k, l: l, c: words(catName(a.c, 'en') + ' ' + catName(a.c, 'ar') + ' ' + catName(a.c, 'fr')) });
  }
  function best(q, list, f) { var b = 0; f = f || hit; for (var i = 0; i < list.length && b < 3; i++) { var h = f(q, list[i]); if (h > b) b = h; } return b; }
  // in a name, a word inside the name counts too ("padel" in "cuatropadel"), and so does one typo inside it ("padle", "pdel")
  function nameHit(q, w) {
    var h = hit(q, w); if (h || q.length < 4 || w.length <= q.length) return h;
    if (w.indexOf(q) > 0) return 2;
    for (var L = q.length - 1; L <= q.length + 1; L++) for (var k = 1; k + L <= w.length; k++) if (near(q, w.substr(k, L))) return 1;
    return 0;
  }
  // returns {r: [{a, s, also}], also} best first. Every word must match something; else entries that match some words.
  // A typo match only counts for a word that nothing matches exactly or by its start ("prayer" is not "player").
  // The app's own name weighs most.
  function find(query, apps) {
    var qs = words(query); if (!qs.length) return { r: [], also: [] };
    var real = qs.filter(function (w) { return !STOP[w]; }); if (real.length) qs = real;
    var rows = [], strong = qs.map(function () { return false; }), alsoAll = [];
    apps.forEach(function (a) {
      var p = prep(a), per = [], also = [];
      qs.forEach(function (q, qi) {
        var hi = 0, lo = 0, up = function (v, lvl) { if (lvl >= 2) { if (v > hi) hi = v; } if (v > lo) lo = v; };
        var h = best(q, p.n, nameHit); if (h) up([0, 6, 11, 14][h], h);
        if (q.length < 2) { per.push(h >= 2 ? [hi, hi] : [0, 0]); return; }
        p.k.forEach(function (g) {
          g.w.forEach(function (ws, gi) { var x = best(q, ws); if (x) { up([0, 4, 7, 9][x], x); if (x === 3 && ws.length === 1) g.g.forEach(function (o, oi) { if (oi !== gi && also.indexOf(o) < 0) also.push(o); }); } });
        });
        var hl = best(q, p.l); if (hl) up([0, 1, 3, 3][hl], hl);
        var hc = best(q, p.c); if (hc >= 2) up(2, 2);
        if (hi) strong[qi] = true; per.push([hi, lo]);
      });
      rows.push({ a: a, per: per, also: also });
    });
    var out = [];
    rows.forEach(function (x) {
      var s = 0, got = 0; x.per.forEach(function (v, qi) { var sc = strong[qi] ? v[0] : v[1]; if (sc) { s += sc; got++; } });
      if (got) out.push({ a: x.a, s: s + (got === qs.length ? 100 : 0) + (x.a.y === 'app' ? 1 : 0), full: got === qs.length, also: x.also });
    });
    var full = out.filter(function (x) { return x.full; }); if (full.length) out = full;
    out.sort(function (x, y) { return y.s - x.s || x.a.n.en.localeCompare(y.a.n.en); });
    out.forEach(function (x) { x.also.forEach(function (o) { if (alsoAll.indexOf(o) < 0 && words(o).join(' ') !== qs.join(' ')) alsoAll.push(o); }); });
    return { r: out.slice(0, 30), also: alsoAll.slice(0, 3) };
  }

  /* ---------- the index (static JSON, cached on the device for offline use) ---------- */
  var IDX = null, waiting = [];
  function catName(c, l) { var x = IDX && IDX.cats[c]; return x ? x[l || lang()] || x.en : ''; }
  function byId(id) { return IDX && IDX.byId[id]; }
  function dApp(id) { var a = byId(id); return a && a.y === 'app' ? a : null; } // the dock holds apps only (not hubs or pages)
  function ready(fn) { if (IDX) fn(); else { waiting.push(fn); load(); } }
  var loading = false;
  function use(j) { if (!j || !j.apps) return false; j.byId = {}; j.apps.forEach(function (a) { j.byId[a.id] = a; }); IDX = j; var w = waiting; waiting = []; w.forEach(function (f) { f(); }); return true; }
  function load() {
    if (IDX || loading) return; loading = true;
    var c = get('al-sidx', null);
    fetch(IDX_URL, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (j) { use(j); try { if (canStore) localStorage.setItem('al-sidx', JSON.stringify(j)); } catch (e) { } })
      .catch(function () { loading = false; if (!(c && use(c))) { var w = waiting; waiting = []; failed = true; w.forEach(function (f) { f(); }); } });
  }
  var failed = false;

  /* ---------- small DOM helpers ---------- */
  function el(tag, attrs, kids) {
    var e = D.createElement(tag); if (attrs) for (var k in attrs) { var v = attrs[k]; if (v == null || v === false) continue; if (k === 'text') e.textContent = v; else if (k === 'on') { for (var ev in v) e.addEventListener(ev, v[ev]); } else e.setAttribute(k, v === true ? '' : v); }
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === 'string' ? D.createTextNode(c) : c); }); return e;
  }
  var NS = 'http://www.w3.org/2000/svg';
  function svg(d, fill) { var s = D.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false'); var p = D.createElementNS(NS, 'path'); p.setAttribute('d', d); if (fill) p.setAttribute('fill', 'currentColor'); else { p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', '2'); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round'); } s.appendChild(p); return s; }
  var I = { q: 'M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM15.5 15.5 20 20', heart: 'M12 20s-7-4.4-8.9-8.8C1.9 8.1 4 5 7.2 5c1.9 0 3.2 1 4.8 2.8C13.6 6 14.9 5 16.8 5 20 5 22.1 8.1 20.9 11.2 19 15.6 12 20 12 20z',
    mic: 'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3', x: 'M6 6l12 12M18 6 6 18', up: 'M15 18l-6-6 6-6', down: 'M9 18l6-6-6-6', clock: 'M12 7v5l3 2M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z', star: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z' };
  function icon(a, cls) {
    if (a.i) return el('img', { 'class': cls || 'srch-ic', src: a.i, alt: '', width: 48, height: 48, loading: 'lazy', decoding: 'async' });
    var c = IDX && IDX.cats[a.c]; return el('span', { 'class': (cls || 'srch-ic') + ' srch-mono', style: '--sc:' + (c ? c.c : '#5EEAD4'), 'aria-hidden': 'true', text: (a.n[lang()] || a.n.en).charAt(0) });
  }
  function name(a) { return a.n[lang()] || a.n.en; }
  function alt(a) { var l = lang(), o = l === 'ar' ? a.n.en : a.n.ar; return o && o !== name(a) ? o : ''; }
  function href(a) { var u = a.u, l = lang(); return a.ml && l !== 'en' ? u + (u.indexOf('?') < 0 ? '?' : '&') + 'lang=' + l : u; }
  function tags(a) {
    var box = el('span', { 'class': 'srch-tags' }); var c = catName(a.c); if (c) box.appendChild(el('span', { 'class': 'srch-tag', text: c }));
    (a.t || []).forEach(function (x) { if (x === 'free' && (a.t || []).indexOf('forever') >= 0) return; box.appendChild(el('span', { 'class': 'srch-tag srch-t-' + x, text: t(x) })); });
    return box;
  }
  function heart(a, extra) {
    var on = inDock(a.id), b = el('button', { type: 'button', 'class': 'srch-h' + (extra ? ' ' + extra : ''), 'aria-pressed': on ? 'true' : 'false', 'aria-label': t('add', name(a)), 'data-srch-heart': a.id, title: t('add', name(a)) }, [svg(I.heart, false)]);
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); toggle(a.id); });
    return b;
  }
  function syncHearts() { D.querySelectorAll('[data-srch-heart]').forEach(function (b) { b.setAttribute('aria-pressed', inDock(b.getAttribute('data-srch-heart')) ? 'true' : 'false'); }); }

  /* ---------- result rows and cards ---------- */
  function row(a, i) {
    var link = el('a', { 'class': 'srch-ra', href: href(a), id: 'srch-o-' + a.id, 'data-i': i, on: { click: function () { remember(); } } }, [icon(a),
      el('span', { 'class': 'srch-rt' }, [el('span', { 'class': 'srch-rn' }, [el('b', { text: name(a) }), alt(a) ? el('span', { 'class': 'srch-alt', lang: lang() === 'ar' ? 'en' : 'ar', dir: lang() === 'ar' ? 'ltr' : 'rtl', text: alt(a) }) : null]),
        el('small', { text: (a.l && (a.l[lang()] || a.l.en)) || '' }), tags(a)])]);
    return el('li', { 'class': 'srch-r' }, [link, a.y === 'app' ? heart(a) : null]);
  }
  function card(a) {
    return el('li', { 'class': 'srch-card' + (a.c === 'faith' ? ' srch-faith' : '') }, [
      el('a', { 'class': 'srch-ca', href: href(a), 'data-srch-go': a.id }, [icon(a, 'srch-ic srch-ic-l'), el('span', { 'class': 'srch-rt' }, [el('b', { text: name(a) }), alt(a) ? el('span', { 'class': 'srch-alt', lang: lang() === 'ar' ? 'en' : 'ar', dir: lang() === 'ar' ? 'ltr' : 'rtl', text: alt(a) }) : null])]),
      el('p', { text: (a.l && (a.l[lang()] || a.l.en)) || '' }), tags(a), heart(a)]);
  }

  /* ---------- the sheet: full screen on phones, a command palette on wider screens ---------- */
  var dlg, inp, list, hint, pre, voiceB, lastQ = '';
  function build() {
    if (dlg) return;
    inp = el('input', { type: 'search', id: 'srch-q', 'class': 'srch-in', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'go', 'aria-describedby': 'srch-hint', maxlength: 80 });
    voiceB = el('button', { type: 'button', 'class': 'srch-ib srch-voice', hidden: true }, [svg(I.mic)]);
    var closeB = el('button', { type: 'button', 'class': 'srch-x', 'data-srch-close': '' });
    hint = el('p', { id: 'srch-hint', 'class': 'srch-hint', role: 'status', 'aria-live': 'polite' });
    list = el('ul', { 'class': 'srch-list', id: 'srch-list' });
    pre = el('div', { 'class': 'srch-pre' });
    var foot = el('div', { 'class': 'srch-foot' }, [el('span', { 'class': 'srch-keys', 'data-k': 'keys' }), bigToggle()]);
    dlg = el('dialog', { 'class': 'srch-dlg', 'aria-labelledby': 'srch-h' }, [
      el('h2', { id: 'srch-h', 'class': 'srch-vh' }),
      el('form', { 'class': 'srch-top', role: 'search', on: { submit: function (e) { e.preventDefault(); go(0); } } }, [
        el('label', { 'for': 'srch-q', 'class': 'srch-vh', id: 'srch-lb' }),
        el('div', { 'class': 'srch-field' }, [svg(I.q), inp, voiceB]), closeB]),
      hint, list, pre, el('div', { 'class': 'srch-sdock', 'data-srch-dock': 'sheet' }), foot]);
    D.body.appendChild(dlg);
    inp.addEventListener('input', function () { draw(); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); close(); return; } if (e.key === 'ArrowDown') { var f = dlg.querySelector('.srch-ra,.srch-chip'); if (f) { e.preventDefault(); f.focus(); } } });
    dlg.addEventListener('keydown', onListKey);
    closeB.addEventListener('click', close);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
    dlg.addEventListener('close', function () { H.classList.remove('srch-lock'); stopVoice(); });
    setupVoice(voiceB, function (txt) { inp.value = txt; draw(); inp.focus(); });
  }
  function words2() {
    dlg.querySelector('#srch-h').textContent = t('sheet'); dlg.querySelector('#srch-lb').textContent = t('label');
    inp.placeholder = t('ph'); voiceB.setAttribute('aria-label', t('voice')); voiceB.title = t('voice');
    var c = dlg.querySelector('.srch-x'); c.textContent = t('cancel'); c.setAttribute('aria-label', t('close'));
    dlg.querySelector('[data-k=keys]').textContent = t('keys'); dlg.setAttribute('dir', H.dir || 'ltr'); dlg.setAttribute('lang', lang());
  }
  var opener = null;
  function open(q) {
    build(); words2(); opener = D.activeElement;
    if (typeof q === 'string') inp.value = q;
    if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } }
    H.classList.add('srch-lock'); draw(); inp.focus(); if (inp.value) inp.select();
    ready(draw);
  }
  function close() { if (dlg && dlg.open) dlg.close(); if (opener && opener.focus && D.contains(opener)) { try { opener.focus(); } catch (e) { } } }
  function onListKey(e) {
    var items = [].slice.call(dlg.querySelectorAll('.srch-ra')); var i = items.indexOf(D.activeElement);
    if (i < 0) { var chips = [].slice.call(dlg.querySelectorAll('.srch-pre .srch-chip')); var ci = chips.indexOf(D.activeElement);
      if (ci >= 0 && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); var fw = e.key === 'ArrowDown' || e.key === (H.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'); var n = ci + (fw ? 1 : -1); if (n < 0) inp.focus(); else if (chips[n]) chips[n].focus(); }
      return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); if (items[i + 1]) items[i + 1].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (i > 0) items[i - 1].focus(); else inp.focus(); }
    else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); (e.key === 'Home' ? items[0] : items[items.length - 1]).focus(); }
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { inp.focus(); }
  }
  var lastRes = [];
  function go(i) { var a = lastRes[i]; if (!a) return; remember(); location.href = href(a.a || a); }
  function remember() { var q = (inp && inp.value || '').trim(); if (q.length < 2) return; var r = get('al-recent', []).filter(function (x) { return typeof x === 'string' && norm(x) !== norm(q); }); r.unshift(q.slice(0, 60)); put('al-recent', r.slice(0, 6)); }
  function draw() {
    if (!dlg) return; var q = inp.value.trim(); list.textContent = ''; pre.textContent = '';
    if (!IDX) { hint.textContent = failed ? t('offline') : t('loading'); return; }
    if (!q) { hint.textContent = ''; lastRes = []; drawPre(); return; }
    var f = find(q, IDX.apps); lastRes = f.r;
    if (!f.r.length) { hint.textContent = t('none').replace('{q}', q); list.appendChild(noneCard(q)); return; }
    hint.textContent = t('res', f.r.length) + (f.also.length ? ' · ' + t('also') + ' ' : '');
    f.also.forEach(function (o, i) { if (i) hint.appendChild(D.createTextNode(lang() === 'ar' ? '، ' : ', ')); hint.appendChild(el('bdi', { text: o })); });
    f.r.forEach(function (x, i) { list.appendChild(row(x.a, i)); });
  }
  function noneCard(q) {
    var l = lang(), m = t('noneM').replace('{q}', q.slice(0, 60));
    var u = '/contact/?topic=other&src=search&q=' + encodeURIComponent(q.slice(0, 60)) + '&m=' + encodeURIComponent(m) + (l !== 'en' ? '&lang=' + l : '');
    return el('li', { 'class': 'srch-none' }, [el('p', { text: t('noneP') }), el('a', { 'class': 'srch-btn', href: u, on: { click: remember } }, [t('noneB')])]);
  }
  function chip(label, q) { return el('button', { type: 'button', 'class': 'srch-chip', on: { click: function () { inp.value = q; draw(); inp.focus(); } } }, [label]); }
  function drawPre() {
    var its = (IDX.intents && (IDX.intents[lang()] || IDX.intents.en)) || [];
    pre.appendChild(el('h3', { 'class': 'srch-sub', text: t('intents') }));
    pre.appendChild(el('div', { 'class': 'srch-chips' }, its.map(function (x) { return chip(x[0], x[1]); })));
    var r = get('al-recent', []).filter(function (x) { return typeof x === 'string'; });
    if (r.length) {
      pre.appendChild(el('div', { 'class': 'srch-subrow' }, [el('h3', { 'class': 'srch-sub', text: t('recent') }), el('button', { type: 'button', 'class': 'srch-link', on: { click: function () { put('al-recent', []); draw(); inp.focus(); } } }, [t('clear')])]));
      pre.appendChild(el('div', { 'class': 'srch-chips' }, r.map(function (x) { var c = chip(x, x); c.insertBefore(svg(I.clock), c.firstChild); return c; })));
    }
    var c = contLink(); if (c) { pre.appendChild(el('h3', { 'class': 'srch-sub', text: t('cont') })); pre.appendChild(c); }
  }

  /* ---------- continue where you left off ---------- */
  function contLink() {
    var L = get('al-last', null); if (!L || !IDX) return null; var a = byId(L.id); if (!a) return null;
    var h = typeof L.h === 'string' && /^(\/(?![\/\\])|https:\/\/beenatna\.pplx\.app\/)/.test(L.h) ? L.h : href(a);
    if (h.split('?')[0] === location.pathname) return null;
    return el('a', { 'class': 'srch-cont', href: h }, [icon(a), el('span', {}, [el('b', { text: name(a) }), el('small', { text: (a.l && (a.l[lang()] || a.l.en)) || '' })]), el('span', { 'class': 'srch-arr', 'aria-hidden': 'true', text: H.dir === 'rtl' ? '‹' : '›' })]);
  }
  function track() {
    D.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]'); if (!a || !IDX) return;
      var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
      var full = u.origin === location.origin ? u.pathname : u.origin + u.pathname;
      for (var i = 0; i < IDX.apps.length; i++) { var x = IDX.apps[i]; if (x.a && full.indexOf(x.a) === 0) { put('al-last', { id: x.id, h: (u.origin === location.origin ? '' : u.origin) + u.pathname + u.search, t: Date.now() }); return; } }
    }, true);
    var here = IDX.apps.filter(function (x) { return x.y === 'app' && x.u === location.pathname; })[0];
    if (here) put('al-last', { id: here.id, h: location.pathname + location.search, t: Date.now() });
  }

  /* ---------- the dock ---------- */
  var editing = false;
  function renderDock(box) {
    box.textContent = ''; var sheet = box.getAttribute('data-srch-dock') === 'sheet';
    var apps = dock.map(dApp).filter(Boolean);
    if (sheet && !apps.length) return;
    var hid = 'srch-dk-' + (sheet ? 's' : 'p');
    var head = el('div', { 'class': 'srch-dhead' }, [el(sheet ? 'h3' : 'h2', { id: hid, 'class': sheet ? 'srch-sub' : 'srch-dh', text: t('dock') }), el('span', { 'class': 'srch-note' }, [svg(I.star), t('note')])]);
    box.appendChild(head); box.setAttribute('aria-labelledby', hid);
    if (!canStore) box.appendChild(el('p', { 'class': 'srch-warn', text: t('blocked') }));
    if (!apps.length) {
      box.appendChild(el('div', { 'class': 'srch-dempty' }, [el('p', { text: t('empty') }), el('button', { type: 'button', 'class': 'srch-btn', on: { click: function () { open(''); } } }, [t('find')])]));
    } else {
      var ul = el('ul', { 'class': 'srch-dlist' + (editing && !sheet ? ' srch-edit' : '') });
      apps.forEach(function (a, i) {
        var li = el('li', { 'class': 'srch-dt', 'data-id': a.id }, [el('a', { href: href(a), 'class': 'srch-dta' }, [icon(a, 'srch-ic srch-ic-s'), el('span', { text: name(a) })])]);
        if (editing && !sheet) {
          li.setAttribute('draggable', 'true');
          li.appendChild(el('span', { 'class': 'srch-dctl' }, [
            el('button', { type: 'button', 'class': 'srch-ib', 'aria-label': t('up', name(a)), title: t('up', name(a)), disabled: i === 0, on: { click: function () { move(a.id, -1); } } }, [svg(H.dir === 'rtl' ? I.down : I.up)]),
            el('button', { type: 'button', 'class': 'srch-ib', 'aria-label': t('down', name(a)), title: t('down', name(a)), disabled: i === apps.length - 1, on: { click: function () { move(a.id, 1); } } }, [svg(H.dir === 'rtl' ? I.up : I.down)]),
            el('button', { type: 'button', 'class': 'srch-ib', 'aria-label': t('rm', name(a)), title: t('rm', name(a)), on: { click: function () { var nx = apps[i + 1] || apps[i - 1]; toggle(a.id); var b = nx && box.querySelector('.srch-dt[data-id="' + nx.id + '"] .srch-dctl .srch-ib:last-child') || box.querySelector('.srch-dtools .srch-btn2,.srch-dempty .srch-btn'); if (b) b.focus(); } } }, [svg(I.x)])]));
          li.addEventListener('dragstart', function (e) { e.dataTransfer.setData('text/plain', a.id); e.dataTransfer.effectAllowed = 'move'; li.classList.add('srch-drag'); });
          li.addEventListener('dragend', function () { li.classList.remove('srch-drag'); });
          li.addEventListener('dragover', function (e) { e.preventDefault(); });
          li.addEventListener('drop', function (e) { e.preventDefault(); var id = e.dataTransfer.getData('text/plain'); if (!id || id === a.id) return; var d = dock.filter(function (x) { return x !== id; }); d.splice(d.indexOf(a.id) + (dock.indexOf(id) < dock.indexOf(a.id) ? 1 : 0), 0, id); setDock(d); });
        }
        ul.appendChild(li);
      });
      box.appendChild(ul);
      if (!sheet) {
        box.appendChild(el('div', { 'class': 'srch-dtools' }, [
          el('button', { type: 'button', 'class': 'srch-btn2', 'aria-pressed': editing ? 'true' : 'false', on: { click: function () { editing = !editing; renderAll(); var b = box.querySelector('.srch-dtools .srch-btn2'); if (b) b.focus(); } } }, [editing ? t('done') : t('reorder')]),
          el('button', { type: 'button', 'class': 'srch-btn2', on: { click: function () { moveSheet(); } } }, [t('move')]), bigToggle()]));
      }
    }
    if (!sheet) { var c = contLink(); if (c) { box.appendChild(el('h3', { 'class': 'srch-sub', text: t('cont') })); box.appendChild(c); } }
  }
  // keyboard reorder: focus stays on the button that was pressed (its twin if that one is now disabled), and a polite
  // message says where the app went
  function move(id, d) {
    var i = dock.indexOf(id), j = i + d; if (i < 0 || j < 0 || j >= dock.length) return; var a = dock.slice(); a[i] = a[j]; a[j] = id;
    var inSheet = D.activeElement && D.activeElement.closest && D.activeElement.closest('[data-srch-dock]'); setDock(a);
    var box = inSheet && inSheet.isConnected ? inSheet : D.querySelector('[data-srch-dock]:not([data-srch-dock=sheet])') || D;
    var bs = box.querySelectorAll('.srch-dt[data-id="' + id + '"] .srch-dctl .srch-ib'), want = d < 0 ? 0 : 1, b = bs[want] && !bs[want].disabled ? bs[want] : bs[1 - want];
    if (b) b.focus(); say(t('moved', [name(byId(id)), j + 1]));
  }
  var sayEl; function say(m) { if (!sayEl) { sayEl = el('p', { 'class': 'srch-vh', role: 'status', 'aria-live': 'polite' }); D.body.appendChild(sayEl); } sayEl.textContent = ''; setTimeout(function () { sayEl.textContent = m; }, 60); }
  function bigToggle() {
    var on = !!get('al-big', false);
    return el('button', { type: 'button', 'class': 'srch-btn2 srch-big-b', 'aria-pressed': on ? 'true' : 'false', 'data-srch-big': '', on: { click: function () { put('al-big', !get('al-big', false)); applyBig(); D.querySelectorAll('[data-srch-big]').forEach(function (b) { b.setAttribute('aria-pressed', get('al-big', false) ? 'true' : 'false'); }); } } }, [el('span', { 'aria-hidden': 'true', 'class': 'srch-aa', text: 'A+' }), t('big')]);
  }

  /* ---------- move the dock to another phone: the list rides in the link, nothing is stored on a server ---------- */
  function dockLink() { return location.origin + '/solutions/?dock=' + dock.join(',') + (lang() !== 'en' ? '&lang=' + lang() : '') + '#dock'; }
  var mv;
  function moveSheet() {
    if (!mv) { mv = el('dialog', { 'class': 'srch-dlg srch-mv', 'aria-labelledby': 'srch-mvh' }); D.body.appendChild(mv); mv.addEventListener('click', function (e) { if (e.target === mv) mv.close(); }); }
    var link = dockLink(), qr = el('div', { 'class': 'srch-qr', role: 'img', 'aria-label': t('move') }), msg = el('p', { 'class': 'srch-hint', role: 'status' });
    mv.textContent = ''; mv.setAttribute('dir', H.dir || 'ltr'); mv.setAttribute('lang', lang());
    var acts = [el('button', { type: 'button', 'class': 'srch-btn', on: { click: function () { (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { msg.textContent = t('copied'); }, function () { var f = mv.querySelector('input'); f.focus(); f.select(); }); } } }, [t('copy')])];
    if (navigator.share) acts.push(el('button', { type: 'button', 'class': 'srch-btn2', on: { click: function () { navigator.share({ url: link, title: t('dock') }).catch(function () { }); } } }, [t('share')]));
    acts.push(el('button', { type: 'button', 'class': 'srch-btn2', on: { click: function () { mv.close(); } } }, [t('close')]));
    [el('h2', { id: 'srch-mvh', 'class': 'srch-dh', text: t('move') }), el('p', { text: t('moveP') }), qr,
      el('input', { 'class': 'srch-in srch-link-in', readonly: true, value: link, 'aria-label': t('copy'), dir: 'ltr' }), el('div', { 'class': 'srch-acts' }, acts), msg].forEach(function (x) { mv.appendChild(x); });
    try { mv.showModal(); } catch (e) { mv.setAttribute('open', ''); }
    qrSvg(link, function (s) { if (s) qr.innerHTML = s; else qr.hidden = true; });
  }
  // the QR helper already on the site (qrcode-generator, MIT, used by Mawid and Souq Link), loaded only when asked for
  function qrSvg(text, cb) {
    function make() { try { window.qrcode.stringToBytes = window.qrcode.stringToBytesFuncs['UTF-8']; var q = window.qrcode(0, 'M'); q.addData(text); q.make(); cb(q.createSvgTag({ cellSize: 6, margin: 2, scalable: true })); } catch (e) { cb(''); } }
    if (window.qrcode) return make();
    var s = D.createElement('script'); s.src = '/solutions/business/shared/qr.js?v=1'; s.onload = make; s.onerror = function () { cb(''); }; D.head.appendChild(s);
  }
  function importDock() {
    var p = new URLSearchParams(location.search).get('dock'); if (!p) return;
    var ids = clean(p.split(',')).filter(function (id) { return dApp(id) && !inDock(id); });
    var u = new URL(location.href); u.searchParams.delete('dock'); try { history.replaceState(null, '', u.pathname + u.search + u.hash); } catch (e) { }
    if (!ids.length) return;
    var box = el('div', { 'class': 'srch-imp', role: 'region', 'aria-label': t('dock') }, [
      el('p', { text: t('imp', ids.length) }), el('ul', { 'class': 'srch-dlist' }, ids.map(function (id) { var a = byId(id); return el('li', { 'class': 'srch-dt' }, [el('span', { 'class': 'srch-dta' }, [icon(a, 'srch-ic srch-ic-s'), el('span', { text: name(a) })])]); })),
      el('div', { 'class': 'srch-acts' }, [el('button', { type: 'button', 'class': 'srch-btn', on: { click: function () { setDock(dock.concat(ids)); box.remove(); } } }, [t('impB')]), el('button', { type: 'button', 'class': 'srch-btn2', on: { click: function () { box.remove(); } } }, [t('impNo')])])]);
    var at = D.querySelector('[data-srch-dock]:not([data-srch-dock=sheet])') || D.querySelector('main') || D.body; at.parentNode.insertBefore(box, at);
    var b = box.querySelector('button'); if (b) b.focus({ preventScroll: true }); box.scrollIntoView({ block: 'center' });
  }

  /* ---------- the phone bar: the dock at the bottom of every page ---------- */
  var bar;
  function renderBar() {
    var apps = dock.map(dApp).filter(Boolean).slice(0, 4);
    if (!apps.length || !D.querySelector('[data-srch-open]')) { if (bar) bar.hidden = true; H.classList.remove('srch-hasbar'); return; }
    if (!bar) { bar = el('nav', { 'class': 'srch-bar' }); D.body.appendChild(bar); }
    bar.hidden = false; bar.textContent = ''; bar.setAttribute('aria-label', t('bar')); H.classList.add('srch-hasbar');
    bar.appendChild(el('button', { type: 'button', 'class': 'srch-bq', 'aria-label': t('open'), on: { click: function () { open(''); } } }, [svg(I.q)]));
    apps.forEach(function (a) { bar.appendChild(el('a', { 'class': 'srch-bt', href: href(a), title: name(a) }, [icon(a, 'srch-ic srch-ic-s'), el('span', { text: name(a) })])); });
  }

  /* ---------- inline search and app grid (home and /solutions/) ---------- */
  var cat = 'all', showAll = false, gridQ = '';
  function setupInline() {
    var f = D.querySelector('[data-srch-inline]'); if (!f) return;
    var q = f.querySelector('input'), v = f.querySelector('[data-srch-voice]');
    f.addEventListener('submit', function (e) { e.preventDefault(); var first = D.querySelector('[data-srch-grid] .srch-ca'); if (gridQ && first) { recent(gridQ); location.href = first.href; } });
    q.addEventListener('input', function () { gridQ = q.value.trim(); if (gridQ) cat = 'all'; renderGrid(); });
    q.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown') { var a = D.querySelector('[data-srch-grid] .srch-ca'); if (a) { e.preventDefault(); a.focus(); } } });
    if (v) setupVoice(v, function (txt) { q.value = txt; gridQ = txt; renderGrid(); q.focus(); });
    var ch = D.querySelector('[data-srch-intents]');
    if (ch) ready(function () { ch.textContent = ''; ((IDX && IDX.intents && (IDX.intents[lang()] || IDX.intents.en)) || []).forEach(function (x) { ch.appendChild(el('button', { type: 'button', 'class': 'srch-chip', on: { click: function () { q.value = x[1]; gridQ = x[1]; cat = 'all'; renderGrid(); var g = D.querySelector('[data-srch-grid]'); if (g) g.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); } } }, [x[0]])); }); });
  }
  function recent(q) { var r = get('al-recent', []).filter(function (x) { return typeof x === 'string' && norm(x) !== norm(q); }); r.unshift(q.slice(0, 60)); put('al-recent', r.slice(0, 6)); }
  function renderGrid() {
    var g = D.querySelector('[data-srch-grid]'); if (!g || !IDX) return;
    var apps = IDX.apps.filter(function (a) { return a.y === 'app'; }), res;
    if (gridQ) res = find(gridQ, apps).r.map(function (x) { return x.a; }); else res = apps.filter(function (a) { return cat === 'all' || a.c === cat; });
    g.textContent = '';
    var head = el('div', { 'class': 'srch-ghead' }, [el('h2', { id: 'srch-gh', 'class': 'srch-dh', text: gridQ ? t('res', res.length) : cat === 'all' ? t('allApps') : catName(cat) })]);
    var cats = ['all'].concat(Object.keys(IDX.cats).filter(function (c) { return apps.some(function (a) { return a.c === c; }); }));
    head.appendChild(el('div', { 'class': 'srch-cats', role: 'group', 'aria-label': t('allApps') }, cats.map(function (c) {
      return el('button', { type: 'button', 'class': 'srch-cat', 'aria-pressed': !gridQ && cat === c ? 'true' : 'false', style: c === 'all' ? null : '--sc:' + IDX.cats[c].c, on: { click: function () { cat = c; gridQ = ''; showAll = c !== 'all'; var qi = D.querySelector('[data-srch-inline] input'); if (qi) qi.value = ''; renderGrid(); var b = D.querySelector('.srch-cat[aria-pressed=true]'); if (b) b.focus(); } } }, [c === 'all' ? t('all') : catName(c)]);
    })));
    g.appendChild(head); g.setAttribute('aria-labelledby', 'srch-gh');
    var live = D.getElementById('srch-glive'); if (live) live.textContent = gridQ ? t('res', res.length) : '';
    if (!res.length) { g.appendChild(el('ul', { 'class': 'srch-grid' }, [noneCardInline(gridQ)])); return; }
    var lim = gridQ || showAll ? res.length : 8, ul = el('ul', { 'class': 'srch-grid' });
    res.slice(0, lim).forEach(function (a) { ul.appendChild(card(a)); }); g.appendChild(ul);
    ul.addEventListener('keydown', function (e) { var items = [].slice.call(ul.querySelectorAll('.srch-ca')), i = items.indexOf(D.activeElement); if (i < 0) return; if (e.key === 'ArrowDown' || e.key === 'ArrowRight' && H.dir !== 'rtl' || e.key === 'ArrowLeft' && H.dir === 'rtl') { if (items[i + 1]) { e.preventDefault(); items[i + 1].focus(); } } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' && H.dir !== 'rtl' || e.key === 'ArrowRight' && H.dir === 'rtl') { e.preventDefault(); if (i > 0) items[i - 1].focus(); else { var q = D.querySelector('[data-srch-inline] input'); if (q) q.focus(); } } });
    if (res.length > lim) g.appendChild(el('button', { type: 'button', 'class': 'srch-btn2 srch-more', on: { click: function () { showAll = true; renderGrid(); var c = g.querySelectorAll('.srch-ca')[lim]; if (c) c.focus(); } } }, [t('showAll', res.length)]));
  }
  function noneCardInline(q) { var li = noneCard(q); li.insertBefore(el('p', { 'class': 'srch-none-h', text: t('none').replace('{q}', q) }), li.firstChild); return li; }

  /* ---------- hearts on product pages and on app cards; "Free forever" on faith pages ---------- */
  function decorate() {
    var here = IDX.apps.filter(function (a) { return a.u === location.pathname; })[0];
    var pre = here && D.querySelector('.srch-hp[data-srch-heart="' + here.id + '"]'); // written into the page by the build
    if (pre && !pre._on) { pre._on = 1; pre.addEventListener('click', function () { toggle(here.id); }); }
    if (here && here.y === 'app' && !D.querySelector('.srch-hp')) {
      var b = el('button', { type: 'button', 'class': 'srch-hp', 'aria-pressed': inDock(here.id) ? 'true' : 'false', 'data-srch-heart': here.id, on: { click: function () { toggle(here.id); } } }, [svg(I.heart), el('span', { 'data-srch-t': 'addS', text: t('addS') })]);
      var h1 = D.querySelector('main h1'), cr = h1 && h1.parentElement && h1.parentElement.querySelector('.cr');
      if (cr) cr.appendChild(b); else if (h1) h1.parentNode.insertBefore(el('div', { 'class': 'srch-hpw' }, [b]), h1.nextSibling);
      if ((here.t || []).indexOf('forever') >= 0 && h1 && !D.querySelector('.srch-forever')) h1.parentNode.insertBefore(el('p', { 'class': 'srch-forever', 'data-srch-t': 'foreverL', text: t('foreverL') }), h1);
    }
    if (location.pathname === '/solutions/faith/' && !D.querySelector('.srch-band')) {
      var hero = D.querySelector('main section'); if (hero) hero.parentNode.insertBefore(faithBand(), hero.nextSibling);
    }
    var byPath = {}; IDX.apps.forEach(function (a) { if (a.y === 'app') byPath[a.u] = a; });
    D.querySelectorAll('main article.c, main .na > div, main .appc').forEach(function (c) {
      if (c.querySelector('.srch-h') || c.closest('[data-srch-grid]') || c.querySelector('.more ~ *, ul li a + a')) return;
      var ids = {}; c.querySelectorAll('a[href]').forEach(function (a) { var p; try { p = new URL(a.href, location.href); } catch (e) { return; } if (p.origin === location.origin && byPath[p.pathname] && !p.hash) ids[byPath[p.pathname].id] = byPath[p.pathname]; });
      var k = Object.keys(ids); if (k.length !== 1 || c.tagName === 'A') return;
      c.classList.add('srch-hc'); c.appendChild(heart(ids[k[0]], 'srch-hcb'));
    });
    // whole-card links (a.c): the heart cannot sit inside a link, so the card goes into a box with the heart beside it
    D.querySelectorAll('main a.c[href]').forEach(function (a) {
      if (a.parentNode.classList.contains('srch-hw') || a.closest('[data-srch-grid]')) return; var p; try { p = new URL(a.href, location.href); } catch (e) { return; }
      var x = p.origin === location.origin && !p.hash && byPath[p.pathname]; if (!x) return;
      var box = el('div', { 'class': 'srch-hw' }); a.parentNode.insertBefore(box, a); box.appendChild(a); box.appendChild(heart(x, 'srch-hcb'));
    });
  }
  function faithBand() {
    return el('section', { 'class': 'srch-band' }, [el('div', { 'class': 'w srch-bandw' }, [el('h2', { 'data-srch-t': 'faithH', text: t('faithH') }), el('p', { 'data-srch-t': 'foreverL', text: t('foreverL') })])]);
  }
  function retext() { D.querySelectorAll('[data-srch-t]').forEach(function (e) { var k = e.getAttribute('data-srch-t'); if (T.en[k] != null) e.textContent = t(k); }); D.querySelectorAll('[data-srch-ta]').forEach(function (e) { var p = e.getAttribute('data-srch-ta').split(':'); e.setAttribute(p[0], t(p[1])); }); }

  /* ---------- voice: the browser's own speech recognition, only where it exists and the microphone is allowed ---------- */
  var rec = null, voiceDead = false;
  function voiceOk() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return null;
    try { var p = D.permissionsPolicy || D.featurePolicy; if (p && p.allowsFeature && !p.allowsFeature('microphone')) return null; } catch (e) { }
    return SR;
  }
  function setupVoice(btn, done) {
    var SR = voiceOk(); if (!SR || voiceDead) { btn.hidden = true; return; }
    btn.hidden = false; btn.setAttribute('aria-label', t('voice')); btn.title = t('voice');
    btn.addEventListener('click', function () {
      if (rec) { stopVoice(); return; }
      try { rec = new SR(); } catch (e) { btn.hidden = true; return; }
      rec.lang = { ar: 'ar-QA', fr: 'fr-FR', en: 'en-GB' }[lang()]; rec.interimResults = false; rec.maxAlternatives = 1;
      var h = btn.closest('.srch-dlg') ? D.getElementById('srch-hint') : D.getElementById('srch-glive'), was = h ? h.textContent : '';
      btn.setAttribute('aria-pressed', 'true'); btn.classList.add('srch-on'); if (h) h.textContent = t('listening');
      var reset = function () { btn.removeAttribute('aria-pressed'); btn.classList.remove('srch-on'); rec = null; if (h && h.textContent === t('listening')) h.textContent = was; };
      // blocked or unavailable (no permission, no speech service, Safari's start failure): the button goes away for this visit
      var off = function () { reset(); voiceDead = true; D.querySelectorAll('.srch-voice,[data-srch-voice]').forEach(function (b) { b.hidden = true; }); var f = btn.closest('form,.srch-field'), q = f && f.querySelector('input'); if (q) q.focus(); };
      rec.onresult = function (e) { var x = e.results && e.results[0] && e.results[0][0]; if (x) done(x.transcript.slice(0, 80)); };
      rec.onend = reset;
      rec.onerror = function (e) { var c = e && e.error; if (c === 'no-speech' || c === 'aborted') reset(); else off(); };
      try { rec.start(); } catch (e) { off(); }
    });
  }
  function stopVoice() { if (rec) { try { rec.abort(); } catch (e) { } rec = null; } }

  /* ---------- keyboard: "/" or Ctrl/Cmd+K opens the search ---------- */
  D.addEventListener('keydown', function (e) {
    var tg = e.target, typing = tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName));
    var ours = typing && tg.closest && tg.closest('.srch-dlg,[data-srch-inline]');
    if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey) && !e.altKey && (!typing || ours)) { e.preventDefault(); openOrFocus(); }
    else if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); openOrFocus(); }
  });
  function openOrFocus() {
    if (dlg && dlg.open) { inp.focus(); inp.select(); return; }
    var q = D.querySelector('[data-srch-inline] input');
    if (q) { var r = q.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) { q.focus(); q.select(); return; } }
    css(function () { open(); });
  }

  /* ---------- wiring ---------- */
  function renderAll() {
    syncHearts();
    if (!IDX) return;
    D.querySelectorAll('[data-srch-dock]').forEach(function (b) { if (b.getAttribute('data-srch-dock') === 'sheet' && !(dlg && dlg.open)) { b.textContent = ''; return; } renderDock(b); });
    renderBar();
  }
  // search.css: blocking on home and /solutions/; elsewhere only preloaded, so it is added here and nothing of ours is
  // drawn or opened before it has loaded (or failed, or 4 s went by)
  var cssOk = false, cssWait = [];
  function css(fn) { if (cssOk) fn(); else cssWait.push(fn); }
  function loadCss() {
    var done = function () { if (cssOk) return; cssOk = true; var w = cssWait; cssWait = []; w.forEach(function (f) { f(); }); };
    var have = D.querySelector('link[rel=stylesheet][href*="/search/search.css"]'); if (have && have.sheet) return done();
    var l = have || el('link', { rel: 'stylesheet', href: '/search/search.css?v=' + VER });
    l.addEventListener('load', done); l.addEventListener('error', done); setTimeout(done, 4000);
    if (!have) D.head.appendChild(l);
  }
  function start() {
    loadCss();
    retext();
    D.querySelectorAll('[data-srch-open]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.preventDefault(); css(function () { open(''); }); });
      b.setAttribute('aria-label', t('open')); var s = b.querySelector('[data-srch-t]'); if (s) s.textContent = t('search');
    });
    setupInline();
    var grid = D.querySelector('[data-srch-grid]'), needNow = grid || dock.length || D.querySelector('[data-srch-dock]') || /[?&]dock=/.test(location.search);
    var run = function () { ready(function () { if (!IDX) { if (grid) { grid.textContent = ''; grid.appendChild(el('p', { 'class': 'srch-warn', text: t('offline') })); } return; } decorate(); renderGrid(); renderAll(); importDock(); track(); }); };
    var run0 = run; run = function () { css(run0); };
    if (needNow) run(); else (window.requestIdleCallback || function (f) { setTimeout(f, 300); })(run);
    window.addEventListener('storage', function (e) { if (e.key === 'al-dock') { dock = clean(get('al-dock', [])); renderAll(); } if (e.key === 'al-big') applyBig(); });
  }
  var _open = open; open = function (q) { _open(q); var s = dlg && dlg.querySelector('[data-srch-dock=sheet]'); if (s && IDX) renderDock(s); else if (s) ready(function () { renderDock(s); }); };
  window.AuressSearch = { open: function (q) { open(q || ''); }, find: function (q) { return IDX ? find(q, IDX.apps).r.map(function (x) { return x.a.id; }) : null; }, urls: function (q) { return IDX ? find(q, IDX.apps).r.map(function (x) { return x.a.u; }) : null; }, norm: norm, near: near, _find: find, ready: ready, dock: function () { return dock.slice(); } };
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
})();
