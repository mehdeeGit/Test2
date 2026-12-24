/* AuressLabs sign-in gate for the apps (Founder decision, 23 Dec 2026): using an app needs an AuressLabs account.
   Load it first in <head>, before the app's own scripts, with its stylesheet:
     <link rel="stylesheet" href="/solutions/business/shared/gate.css?v=5">
     <script src="/solutions/business/shared/gate.js?v=5" data-app="jadwali" data-name="Jadwali" data-name-ar="جدولي"></script>
   The app's CSP needs connect-src https://rxjxubfigtthbstylqxe.supabase.co (the session check) and nothing else.

   What it does
   - Signed in (the account token acct.js keeps in localStorage on auresslabs.com): the app opens at once. When online, the
     session is checked with the existing RPC al_gate at most every 10 minutes; a session the server no longer knows locks
     the app again. A token this device has never had confirmed waits for that check when online.
   - Offline: someone who signed in before keeps working with the cached session. Nobody is locked out of their own data
     for lack of signal.
   - Signed out: a full-screen "Sign in to use <App>" screen covers the app (everything else is inert). Sign in and Create
     account go to /account/ with ?next=<this address>, which comes straight back here, hash included.
   - The app's own data is never read, changed or sent: no upload happens on sign-in. Only alx_* account keys are touched.
     data-store="server" (apps that already keep a page or list on our server: Mawid, Souq Link, Lammah, Nawbah, Waslah Check)
     changes the gate's words from "stays on this device" to "signing in never uploads or copies it".
   - Screens a person must reach without an account (the emergency and "speak now" screens of the disability apps) are
     listed in OPEN below, so the whole line is in one place.
   - When signed in, an account button (name, email, My account, Sign out) goes in the app's header (header.top, or the
     element named by data-slot), or floats at the top corner when the app has no header. data-chip="off" leaves it out
     (site pages whose header already has the account menu of acct.js).
   No cookies other than al_s (the same session cookie acct.js sets, so the server can check owner requests). No analytics. */
(function () {
  'use strict';
  if (window.AuressGate) return;
  var RPC = 'https://rxjxubfigtthbstylqxe.supabase.co/rest/v1/rpc/', KEY = 'sb_publishable_r3xX3RREgqhd7HFT1_cKmw_yb2VclZH';
  var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  var CHECK_EVERY = 10 * 60 * 1000;
  var me = document.currentScript || {}, ds = me.dataset || {};
  var APP = ds.app || '', NAME = ds.name || document.title.split(/[·|–-]/)[0].trim() || 'this app';
  var root = document.documentElement;
  var LS = null; try { LS = window.localStorage; } catch (e) { }
  var get = function (k) { try { return LS ? LS.getItem(k) : null; } catch (e) { return null; } };
  var put = function (k, v) { try { if (LS) LS.setItem(k, v); } catch (e) { } };
  var del = function (k) { try { if (LS) LS.removeItem(k); } catch (e) { } };
  var readJSON = function (k) { try { return JSON.parse(get(k) || 'null'); } catch (e) { return null; } };

  // ---------- the line: what opens with no account ----------
  // Each entry: open(hash) -> true for a screen that never asks for an account; back: where the gate's "no sign-in" link goes.
  var OPEN = {
    // Jawazi: the "about me" card. Showing a saved passport (and the list of saved ones, with its QR button) stays open; making
    // or editing a passport and settings need an account. The QR reader page app/v/ has no gate at all (strangers scan it).
    jawazi: {
      open: function (h) { return /^#show\/[a-z0-9]{6,16}$/.test(h) || ((h === '' || h === '#' || h === '#home') && hasList('jawazi:v1')); },
      back: function () { return hasList('jawazi:v1') ? '#home' : ''; }, label: 'cards'
    },
    // Sawti: the talking board is a voice for someone who cannot speak: always open. Only the grown-ups' set-up needs an account.
    sawti: { open: function (h) { return h !== '#grown-ups'; }, back: function () { return '#talk'; }, label: 'talk' },
    // Jadwali: the feelings and needs board ("I feel", "I need") is a communication board: always open.
    jadwali: { open: function (h) { return h === '#feelings'; }, back: function () { return '#feelings'; }, label: 'feelings' },
    // Waqti: once a family has set it up, the day clock is what a person with memory loss looks at: it never shows a sign-in
    // screen. Setting it up and the family screens need an account.
    waqti: {
      open: function (h) { var s = readJSON('waqti:v1'); return !!(s && s.setup) && !/^#(setup|family)/.test(h); },
      back: function () { var s = readJSON('waqti:v1'); return s && s.setup ? '#' : ''; }, label: 'clock'
    }
  };
  function hasList(k) { var s = readJSON(k); return !!(s && s.list && s.list.length); }
  var rule = OPEN[APP] || null;
  var openHere = function () { return !!(rule && rule.open(location.hash || '')); };

  // ---------- words ----------
  var W = {
    en: {
      title: 'Sign in to use {app}',
      lead: '{app} is free. You use it with your AuressLabs account: one free account for all our apps.',
      why: 'What we keep',
      keep: 'Your name, country, phone and email, your sign-in sessions, roadmap votes and which sports apps you open. Tool data only if you turn on cloud save.',
      local: 'Your {app} data stays on this device. Signing in never uploads it.',
      server: 'Signing in never uploads or copies your {app} data. It stays where it is today.',
      noads: 'No ads. Your data is never sold.',
      signin: 'Sign in', create: 'Create a free account', privacy: 'Privacy',
      offline: 'You are offline. Connect to the internet to sign in.',
      expired: 'Your session has ended. Please sign in again.',
      checking: 'Checking your account…',
      cards: 'Show my cards (no sign-in)', talk: 'Back to talking (no sign-in)', feelings: 'Open the feelings board (no sign-in)', clock: 'Back to the clock (no sign-in)',
      lang: 'Language', account: 'Account', menu: 'Account menu', myacc: 'My account', signout: 'Sign out',
      confirm: 'Sign out of AuressLabs on this device? Your {app} data stays on this device.', bye: 'Signed out.',
      busy1: 'Too many sign-in checks from this connection.', busy2: 'Sign in again at {acc} or try again in a few minutes.', close: 'Close'
    },
    ar: {
      title: 'سجّل الدخول لاستخدام {app}',
      lead: '{app} مجاني. تستخدمه بحسابك في AuressLabs: حساب واحد مجاني لكل تطبيقاتنا.',
      why: 'ما نحتفظ به',
      keep: 'اسمك وبلدك ورقم هاتفك وبريدك الإلكتروني، وجلسات الدخول وأصواتك في خارطة الطريق والتطبيقات الرياضية التي تفتحها. بيانات الأدوات فقط إن فعّلت الحفظ السحابي.',
      local: 'تبقى بيانات {app} على هذا الجهاز. تسجيل الدخول لا يرفعها أبدًا.',
      server: 'تسجيل الدخول لا يرفع بيانات {app} ولا ينسخها أبدًا. تبقى حيث هي اليوم.',
      noads: 'بلا إعلانات. لا نبيع بياناتك أبدًا.',
      signin: 'تسجيل الدخول', create: 'إنشاء حساب مجاني', privacy: 'الخصوصية',
      offline: 'أنت غير متصل. اتصل بالإنترنت لتسجيل الدخول.',
      expired: 'انتهت جلستك. سجّل الدخول من جديد.',
      checking: 'نتحقق من حسابك…',
      cards: 'اعرض بطاقاتي (بلا تسجيل دخول)', talk: 'العودة إلى لوحة الكلام (بلا تسجيل دخول)', feelings: 'افتح لوحة المشاعر (بلا تسجيل دخول)', clock: 'العودة إلى الساعة (بلا تسجيل دخول)',
      lang: 'اللغة', account: 'الحساب', menu: 'قائمة الحساب', myacc: 'حسابي', signout: 'تسجيل الخروج',
      confirm: 'تسجيل الخروج من AuressLabs على هذا الجهاز؟ تبقى بيانات {app} على هذا الجهاز.', bye: 'تم تسجيل الخروج.',
      busy1: 'طلبات كثيرة للتحقق من الدخول من هذا الاتصال.', busy2: 'سجّل الدخول من جديد في {acc} أو حاول مجددًا بعد بضع دقائق.', close: 'إغلاق'
    },
    fr: {
      title: 'Connectez-vous pour utiliser {app}',
      lead: '{app} est gratuit. Vous l’utilisez avec votre compte AuressLabs : un seul compte gratuit pour toutes nos apps.',
      why: 'Ce que nous gardons',
      keep: 'Votre nom, votre pays, votre téléphone et votre e-mail, vos sessions de connexion, vos votes sur la feuille de route et les apps de sport que vous ouvrez. Les données des outils seulement si vous activez la sauvegarde en ligne.',
      local: 'Vos données {app} restent sur cet appareil. La connexion ne les envoie jamais.',
      server: 'La connexion n’envoie ni ne copie jamais vos données {app}. Elles restent là où elles sont aujourd’hui.',
      noads: 'Pas de publicité. Vos données ne sont jamais vendues.',
      signin: 'Se connecter', create: 'Créer un compte gratuit', privacy: 'Confidentialité',
      offline: 'Vous êtes hors ligne. Connectez-vous à Internet pour vous identifier.',
      expired: 'Votre session a pris fin. Merci de vous reconnecter.',
      checking: 'Vérification de votre compte…',
      cards: 'Afficher mes cartes (sans connexion)', talk: 'Revenir à la parole (sans connexion)', feelings: 'Ouvrir le tableau des émotions (sans connexion)', clock: 'Revenir à l’horloge (sans connexion)',
      lang: 'Langue', account: 'Compte', menu: 'Menu du compte', myacc: 'Mon compte', signout: 'Se déconnecter',
      confirm: 'Se déconnecter d’AuressLabs sur cet appareil ? Vos données {app} restent sur cet appareil.', bye: 'Déconnecté.',
      busy1: 'Trop de vérifications de connexion depuis cette connexion.', busy2: 'Reconnectez-vous sur {acc} ou réessayez dans quelques minutes.', close: 'Fermer'
    }
  };
  var pick = null; // a language chosen on the gate itself (the app's own switch is hidden behind it)
  function lang() {
    if (pick) return pick;
    var l = (root.getAttribute('lang') || '').slice(0, 2).toLowerCase();
    if (W[l]) return l;
    l = (navigator.language || 'en').slice(0, 2).toLowerCase();
    return W[l] ? l : 'en';
  }
  var appName = function () { var L = lang(); return (L === 'ar' && ds.nameAr) || (L === 'fr' && ds.nameFr) || NAME; };
  function t(k) { var L = lang(); return (W[L][k] || W.en[k] || k).replace(/\{app\}/g, appName()); }

  // ---------- session ----------
  var token = function () { var v = get('alx_token'); return v && UUID.test(v) ? v : null; };
  var cookie = function (v) { try { document.cookie = v ? 'al_s=' + v + ';path=/;max-age=31536000;secure;samesite=lax' : 'al_s=;path=/;max-age=0;secure;samesite=lax'; } catch (e) { } };
  // 4 seconds at most: a slow or hanging accounts service counts as unreachable, so the app opens with the cached session
  function rpc(fn, args) {
    // the 4 s limit covers the whole call, reading the answer included (the abort also stops a body that never ends)
    var ac = typeof AbortController === 'function' ? new AbortController() : null, tm = 0;
    var cap = new Promise(function (_, no) { tm = setTimeout(function () { if (ac) ac.abort(); no(new Error('timeout')); }, 4000); });
    var call = fetch(RPC + fn, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY }, body: JSON.stringify(args), cache: 'no-store', credentials: 'omit', signal: ac ? ac.signal : undefined })
      .then(function (r) { return r.ok ? r.json() : r.json().catch(function () { return null; }).then(function (j) { var m = (j && j.message) || ''; if (/AL_SIGNED_OUT/.test(m)) return false; throw new Error('http ' + r.status); }); });
    return Promise.race([call, cap]).then(function (x) { clearTimeout(tm); return x; }, function (e) { clearTimeout(tm); throw e; });
  }
  function forget() { del('alx_token'); del('alx_name'); del('alx_gate_at'); cookie(''); }
  var reason = ''; // '', 'expired'
  // true: confirmed (or cannot be checked now); false: the server does not know this session
  function check(force) {
    var tk = token(); if (!tk) return Promise.resolve(false);
    var at = +(get('alx_gate_at') || 0);
    if (!force && at && Date.now() - at < CHECK_EVERY) return Promise.resolve(true);
    if (navigator.onLine === false) return Promise.resolve(true);
    return rpc('al_gate', { p_token: tk }).then(function (ok) {
      if (ok === true) { put('alx_gate_at', String(Date.now())); return true; }
      if (token() === tk) { forget(); reason = 'expired'; }
      return false;
    }, function () { return true; }); // network or server trouble: keep the cached session
  }

  // ---------- the screen ----------
  var ov = null, lastLang = '';
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var SVG = 'http://www.w3.org/2000/svg';
  function icon(d) { var s = document.createElementNS(SVG, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false'); var p = document.createElementNS(SVG, 'path'); p.setAttribute('d', d); s.appendChild(p); return s; }
  var I_LOCK = 'M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5Zm-3 8V7a3 3 0 1 1 6 0v3H9Z';
  var I_PHONE = 'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm0 3v13h10V5H7Zm4 14.2h2v1.6h-2z';
  var I_ID = 'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm4 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM4.8 16.5h6.4c-.4-1.5-1.7-2.3-3.2-2.3s-2.8.8-3.2 2.3ZM13 9v1.6h6V9h-6Zm0 3.4V14h4.5v-1.6H13Z';
  function appIcon() {
    var l = document.querySelector('link[rel~="apple-touch-icon"]') || document.querySelector('link[rel~="icon"]');
    var href = l && l.getAttribute('href'); if (!href || /^(data:|javascript:)/i.test(href)) return null;
    var im = el('img', 'alg-ic'); im.alt = ''; im.width = 64; im.height = 64; im.src = href; im.onerror = function () { im.remove(); }; return im;
  }
  function accountUrl(mode) {
    var next = location.pathname + location.search + location.hash;
    return '/account/?do=' + mode + '&lang=' + lang() + '&app=' + encodeURIComponent(appName()) + '&next=' + encodeURIComponent(next);
  }
  function build() {
    var L = lang(); lastLang = L;
    var box = el('div', 'alg-box');
    var card = el('div', 'alg-card');
    var head = el('div', 'alg-head'), ic = appIcon(), badge = el('span', 'alg-lock'); badge.appendChild(icon(I_LOCK));
    if (ic) head.appendChild(ic); head.appendChild(badge);
    var brand = el('p', 'alg-brand', 'AuressLabs'); brand.setAttribute('lang', 'en'); brand.setAttribute('dir', 'ltr');
    var h = el('h1', 'alg-h', t('title')); h.id = 'alg-h'; h.tabIndex = -1;
    var lead = el('p', 'alg-lead', t('lead'));
    var msg = el('p', 'alg-msg'); msg.setAttribute('role', 'status');
    var m = reason === 'expired' ? t('expired') : navigator.onLine === false ? t('offline') : '';
    msg.textContent = m; msg.hidden = !m;
    var acts = el('div', 'alg-acts');
    var a1 = el('a', 'alg-btn alg-pri', t('signin')); a1.href = accountUrl('signin');
    var a2 = el('a', 'alg-btn', t('create')); a2.href = accountUrl('signup');
    acts.appendChild(a1); acts.appendChild(a2);
    var back = rule && rule.back && rule.back();
    var bk = null;
    if (back && rule.label) { bk = el('a', 'alg-back', t(rule.label)); bk.href = back; } // a hash link: the app's own router and update() follow it
    var facts = el('ul', 'alg-facts');
    [[I_ID, t('keep')], [I_PHONE, t(ds.store === 'server' ? 'server' : 'local')]].forEach(function (f) { var li = el('li'); var s = el('span', 'alg-fi'); s.appendChild(icon(f[0])); li.appendChild(s); li.appendChild(el('span', null, f[1])); facts.appendChild(li); });
    var why = el('h2', 'alg-why', t('why'));
    var foot = el('p', 'alg-foot'); foot.appendChild(document.createTextNode(t('noads') + ' '));
    var pv = el('a', null, t('privacy')); pv.href = '/privacy/' + (L === 'en' ? '#account' : '?lang=' + L + '#account-' + L); foot.appendChild(pv);
    // the gate's own language switch: the app's switch is behind the gate
    var ls = el('div', 'alg-langs'); ls.setAttribute('role', 'group'); ls.setAttribute('aria-label', t('lang'));
    [['en', 'English'], ['ar', 'العربية'], ['fr', 'Français']].forEach(function (x) {
      var b = el('button', 'alg-lb', x[1]); b.type = 'button'; b.setAttribute('lang', x[0]); b.setAttribute('aria-pressed', String(x[0] === L));
      b.addEventListener('click', function () { pick = x[0]; render(true); var nb = ov && ov.querySelector('.alg-lb[lang="' + x[0] + '"]'); if (nb) nb.focus(); });
      ls.appendChild(b);
    });
    // two columns on a desktop (the ask on one side, what we keep on the other), one column on a phone
    var main = el('div', 'alg-main'), side = el('div', 'alg-side');
    [head, brand, h, lead, msg, acts, bk].forEach(function (x) { if (x) main.appendChild(x); });
    [why, facts, foot].forEach(function (x) { side.appendChild(x); });
    card.appendChild(ls); card.appendChild(main); card.appendChild(side);
    box.appendChild(card);
    return box;
  }
  function checkingScreen() { var box = el('div', 'alg-box'); var c = el('div', 'alg-card alg-wait'); var s = el('span', 'alg-spin'); s.setAttribute('aria-hidden', 'true'); c.appendChild(s); var p = el('p', 'alg-lead', t('checking')); p.id = 'alg-h'; p.tabIndex = -1; c.appendChild(p); box.appendChild(c); return box; }
  function setInert(on) {
    var kids = document.body ? document.body.children : [];
    for (var i = 0; i < kids.length; i++) {
      var k = kids[i]; if (k === ov) continue;
      if (on) { if (!k.hasAttribute('data-alg-inert')) { k.setAttribute('data-alg-inert', k.hasAttribute('inert') ? 'keep' : '1'); k.setAttribute('inert', ''); } }
      else if (k.getAttribute('data-alg-inert') === '1') { k.removeAttribute('inert'); k.removeAttribute('data-alg-inert'); }
      else if (k.hasAttribute('data-alg-inert')) k.removeAttribute('data-alg-inert');
    }
  }
  var state = ''; // '', 'lock', 'wait'
  function render(force) {
    if (!document.body) return;
    var want = state;
    if (!want) { if (ov) { ov.remove(); ov = null; } setInert(false); root.classList.remove('alg-on'); return; }
    if (ov && !force && ov.getAttribute('data-state') === want && lastLang === lang()) return;
    var focusIn = !ov || force;
    if (!ov) { ov = el('div', 'alg'); ov.id = 'alg'; document.body.appendChild(ov); }
    ov.setAttribute('data-state', want);
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'alg-h');
    ov.setAttribute('lang', lang()); ov.setAttribute('dir', lang() === 'ar' ? 'rtl' : 'ltr');
    ov.textContent = ''; ov.appendChild(want === 'wait' ? checkingScreen() : build());
    root.classList.add('alg-on'); setInert(true);
    if (focusIn) { var f = ov.querySelector('#alg-h'); if (f) setTimeout(function () { try { f.focus({ preventScroll: true }); } catch (e) { } }, 0); }
  }
  function lock(on) { state = on ? 'lock' : ''; if (on) root.classList.add('alg-on'); render(false); chip(); }
  function update() {
    var tk = token();
    if (tk) { lock(false); return; }
    lock(!openHere());
  }

  // ---------- the account button (signed in) ----------
  var cb = null;
  function initials(n) { return (n || '?').split(/[\s@.]+/).filter(Boolean).slice(0, 2).map(function (x) { return x.charAt(0).toUpperCase(); }).join('') || '?'; }
  function chip() {
    if (!document.body) return;
    if (cb && (!token() || cb.getAttribute('data-lang') !== lang())) { cb.remove(); cb = null; }
    if (!token() || cb || ds.chip === 'off') return; // data-chip="off": the page already shows the account (site pages with acct.js)
    var name = get('alx_name') || '', email = get('alx_email') || '';
    var wrap = el('div', 'alg-acc'); wrap.setAttribute('data-lang', lang()); wrap.setAttribute('lang', lang()); wrap.setAttribute('dir', lang() === 'ar' ? 'rtl' : 'ltr');
    var btn = el('button', 'alg-av'); btn.type = 'button'; btn.setAttribute('aria-haspopup', 'true'); btn.setAttribute('aria-expanded', 'false');
    var ini = el('span', 'alg-ini', initials(name || email)); ini.setAttribute('aria-hidden', 'true');
    var vh = el('span', 'alg-vh', t('menu') + (name ? ': ' + name : ''));
    btn.appendChild(ini); btn.appendChild(vh);
    var menu = el('div', 'alg-menu'); menu.hidden = true;
    var who = el('div', 'alg-who'); who.appendChild(el('b', null, name || t('account'))); var em = el('span', null, email); em.setAttribute('dir', 'ltr'); who.appendChild(em); menu.appendChild(who);
    var a = el('a', 'alg-mi', t('myacc')); a.href = '/account/?lang=' + lang(); menu.appendChild(a);
    var so = el('button', 'alg-mi', t('signout')); so.type = 'button'; menu.appendChild(so);
    var close = function () { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', function (e) { e.stopPropagation(); var o = menu.hidden; menu.hidden = !o; btn.setAttribute('aria-expanded', String(o)); if (o) a.focus(); });
    menu.addEventListener('click', function (e) { e.stopPropagation(); });
    menu.addEventListener('keydown', function (e) { if (e.key === 'Escape') { close(); btn.focus(); } });
    document.addEventListener('click', function () { if (cb === wrap) close(); });
    so.addEventListener('click', function () {
      if (!window.confirm(t('confirm'))) return;
      var tk = token(); if (tk && navigator.onLine !== false) rpc('al_logout', { p_token: tk, p_all: false }).catch(function () { });
      forget(); reason = ''; close(); cb.remove(); cb = null; update(); say(t('bye'));
    });
    wrap.appendChild(btn); wrap.appendChild(menu);
    cb = wrap; place();
  }
  // where the button goes: the element named by data-slot, else header.top, else floating at the top corner (data-fab="off":
  // nowhere until the slot exists, for an app whose main screen must stay clear, like Waqti's clock). Apps that redraw their
  // header put it back on the next frame (watched below).
  function place() {
    if (!cb) return;
    var slot = (ds.slot && document.querySelector(ds.slot)) || (!ds.slot && document.querySelector('header.top')) || null;
    if (slot) { if (cb.parentNode !== slot) { cb.classList.remove('alg-fab'); slot.appendChild(cb); } return; }
    if (ds.fab === 'off') { if (cb.parentNode) cb.remove(); return; }
    if (cb.parentNode !== document.body) { cb.classList.add('alg-fab'); document.body.appendChild(cb); }
  }
  var placing = 0;
  function watch() { try { new MutationObserver(function () { if (cb && !placing) placing = requestAnimationFrame(function () { placing = 0; place(); }); }).observe(document.body, { childList: true, subtree: true }); } catch (e) { } }
  // the server refused to check the session for now (429, gate "busy"): say so, with the way out. It stays until the person
  // closes it (the button or Escape), so there is time to read it and reach the link.
  function busyNote() {
    var old = document.querySelector('.alg-toast.alg-busy'); if (old) old.remove();
    var s = el('div', 'alg-toast alg-busy'); s.setAttribute('role', 'alert'); s.setAttribute('dir', lang() === 'ar' ? 'rtl' : 'ltr'); s.setAttribute('lang', lang());
    var p = el('p', 'alg-busy-t'), parts = t('busy2').split('{acc}'), a = el('a', '', '/account/'); a.href = '/account/'; a.setAttribute('dir', 'ltr');
    p.appendChild(document.createTextNode(t('busy1') + ' ' + parts[0])); p.appendChild(a); p.appendChild(document.createTextNode(parts[1] || ''));
    var x = el('button', 'alg-busy-x'); x.type = 'button'; x.setAttribute('aria-label', t('close')); x.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M6.4 5 5 6.4 10.6 12 5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6L19 6.4 17.6 5 12 10.6z"/></svg>';
    var close = function () { s.remove(); document.removeEventListener('keydown', esc, true); };
    var esc = function (e) { if (e.key === 'Escape' && document.body.contains(s)) close(); };
    x.addEventListener('click', close); document.addEventListener('keydown', esc, true);
    s.appendChild(p); s.appendChild(x); document.body.appendChild(s);
  }
  function say(text) { var s = el('div', 'alg-toast', text); s.setAttribute('role', 'status'); document.body.appendChild(s); setTimeout(function () { s.remove(); }, 2600); }

  // ---------- start ----------
  // decided before the first paint: html.alg-on hides the page under the gate (gate.css) until it is drawn
  var tk0 = token();
  if (tk0) cookie(tk0);
  // a token never confirmed on this device: check first (at most 4 s), except on a screen that must always open at once
  var needWait = !!tk0 && !get('alx_gate_at') && navigator.onLine !== false && !openHere();
  if (needWait) { state = 'wait'; root.classList.add('alg-on'); }
  else if (!tk0 && !openHere()) { state = 'lock'; root.classList.add('alg-on'); }
  function ready() {
    render(true); chip(); watch();
    window.addEventListener('hashchange', update);
    window.addEventListener('popstate', update);
    window.addEventListener('online', function () { if (state === 'lock') render(true); check(false).then(function (ok) { if (!ok) update(); }); });
    window.addEventListener('offline', function () { if (state === 'lock') render(true); });
    // another tab signed in or out
    window.addEventListener('storage', function (e) { if (e.key === 'alx_token' || e.key === null) update(); });
    // the app changes its language: the gate and the account button follow
    try { new MutationObserver(function () { if (!pick && ov && lastLang !== lang()) render(true); if (cb && cb.getAttribute('data-lang') !== lang()) chip(); }).observe(root, { attributes: true, attributeFilter: ['lang'] }); } catch (e) { }
    if (tk0) check(needWait).then(function (ok) { state = ''; if (!ok) update(); else { render(false); chip(); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();

  window.AuressGate = {
    get signedIn() { return !!token(); },
    // the session token, for the app's own requests to /api/biz/* that send no cookies (header x-al-token)
    get token() { return token(); },
    // the server answered "signin" (401): check the session now and show the gate if it has ended;
    // "busy" (429 from the sign-in check): tell the person how to get going again, without a network call
    recheck: function (why) { if (why === 'busy') { busyNote(); return Promise.resolve(!!token()); } return check(true).then(function (ok) { if (!ok) update(); return ok; }); },
    get name() { return get('alx_name') || ''; },
    // for tests and support: what the gate would do on this screen
    get locked() { return state === 'lock'; },
    app: APP
  };
})();
