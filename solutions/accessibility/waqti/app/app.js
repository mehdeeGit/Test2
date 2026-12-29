/* Waqti: a calm day clock anchored to the prayers, for a person living with memory loss, set up by the family.
   Everything stays on this tablet: settings and the plan in localStorage, photos and voice recordings in IndexedDB.
   Prayer times and the Hijri date are worked out here (pt.js). No server calls for app data, no analytics. The AuressLabs sign-in (shared/gate.js) only checks the session; the set-up clock opens without it.
   Built from Qissati (photos, recorded voice) and Jawazi (settings, offline). */
(function () {
  'use strict';
  var W = window.WaqtiWords, PT = window.WaqtiPT, T = W.T;
  var KEY = 'waqti:v1';
  var LIM = { events: 30, voices: 12, text: 80, label: 40, name: 30, place: 40, recSec: 60, img: 15e6, snd: 4e6 };
  var PR = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  var ID = /^[A-Za-z0-9_-]{1,40}$/, HM = /^([01]\d|2[0-3]):[0-5]\d$/, YMD = /^\d{4}-\d{2}-\d{2}$/;
  var root = document.documentElement;
  var own = function (o, k) { return typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k); };
  var uid = function () { return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3); };
  var PLACE = {}; W.PLACES.forEach(function (p) { PLACE[p[0]] = p; });

  // ---------------- state ----------------
  function guessLang() {
    try { var q = new URLSearchParams(location.search).get('lang'); if (own(T, q)) return q; } catch (e) {}
    var n = (navigator.language || 'ar').slice(0, 2).toLowerCase();
    return own(T, n) ? n : 'ar';
  }
  function defaults() {
    var l = guessLang();
    return { v: 1, setup: false, lang: l, clang: l, help: '', name: '', place: { c: 'doha' }, method: 'qatar', asr: 1, hshift: 0,
      ts: 1, theme: 'auto', clock: 'digital', h12: l !== 'fr', digits: 'arab', dim: true, still: false, speak: true, pray: false,
      pin: null, events: [], voices: [], ticks: { d: '', on: {} }, played: { d: '', ids: [] } };
  }
  var str = function (v, n) { return typeof v === 'string' ? v.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : ''; };
  var num = function (v, lo, hi, d) { return typeof v === 'number' && isFinite(v) && v >= lo && v <= hi ? v : d; };
  var okId = function (v) { return typeof v === 'string' && ID.test(v) ? v : null; };
  function cleanWhen(o, offs) {
    o = o && typeof o === 'object' ? o : {};
    var k = ['none', 'time', 'after', 'off'].indexOf(o.k) >= 0 ? o.k : 'none';
    return { k: k, t: HM.test(o.t) ? o.t : '16:00', p: PR.indexOf(o.p) >= 0 ? o.p : 'asr', off: offs ? num(o.off, 0, 120, 0) : 0 };
  }
  var days = function (a) { return Array.isArray(a) ? a.filter(function (x, i) { return typeof x === 'number' && x >= 0 && x <= 6 && a.indexOf(x) === i; }).sort() : []; };
  function cleanEvent(o) {
    if (!o || typeof o !== 'object') return null;
    var e = { id: okId(o.id) || uid(), text: str(o.text, LIM.text), help: str(o.help, LIM.text), when: cleanWhen(o.when), rep: ['once', 'daily', 'weekly'].indexOf(o.rep) >= 0 ? o.rep : 'once', date: YMD.test(o.date) ? o.date : ymd(new Date()), days: days(o.days), ph: okId(o.ph) };
    if (e.when.k === 'off') e.when.k = 'none';
    return e.text ? e : null;
  }
  function cleanVoice(o) {
    if (!o || typeof o !== 'object' || !okId(o.vo)) return null;
    var v = { id: okId(o.id) || uid(), label: str(o.label, LIM.label), vo: o.vo, when: cleanWhen(o.when, true), days: days(o.days) };
    if (v.when.k === 'none') v.when.k = 'off';
    return v;
  }
  function clean(o) {
    var d = defaults(); if (!o || typeof o !== 'object' || Array.isArray(o)) return d;
    d.setup = o.setup === true;
    if (own(T, o.lang)) d.lang = o.lang; d.clang = own(T, o.clang) ? o.clang : d.lang;
    d.help = own(T, o.help) && o.help !== d.lang ? o.help : '';
    d.name = str(o.name, LIM.name);
    var p = o.place && typeof o.place === 'object' ? o.place : {};
    if (p.c === 'custom' && typeof p.lat === 'number' && typeof p.lng === 'number' && Math.abs(p.lat) <= 66 && Math.abs(p.lng) <= 180) d.place = { c: 'custom', lat: p.lat, lng: p.lng, n: str(p.n, LIM.place) };
    else if (own(PLACE, p.c)) d.place = { c: p.c };
    if (own(PT.METHODS, o.method)) d.method = o.method;
    d.asr = o.asr === 2 ? 2 : 1; d.hshift = num(o.hshift, -2, 2, 0) | 0;
    if ([1, 1.25, 1.5].indexOf(o.ts) >= 0) d.ts = o.ts;
    if (['auto', 'light', 'dark'].indexOf(o.theme) >= 0) d.theme = o.theme;
    if (['digital', 'analog', 'none'].indexOf(o.clock) >= 0) d.clock = o.clock;
    d.digits = o.digits === 'latn' ? 'latn' : 'arab';
    ['h12', 'dim', 'still', 'speak', 'pray'].forEach(function (k) { if (typeof o[k] === 'boolean') d[k] = o[k]; });
    if (o.pin && typeof o.pin.s === 'string' && /^[0-9a-f]{64}$/.test(o.pin.h || '') && /^[0-9a-z]{8,40}$/.test(o.pin.s)) d.pin = { s: o.pin.s, h: o.pin.h };
    var seen = {};
    d.events = (Array.isArray(o.events) ? o.events : []).slice(0, LIM.events).map(cleanEvent).filter(function (e) { if (!e || seen[e.id]) return false; seen[e.id] = 1; return true; });
    d.voices = (Array.isArray(o.voices) ? o.voices : []).slice(0, LIM.voices).map(cleanVoice).filter(function (v) { if (!v || seen[v.id]) return false; seen[v.id] = 1; return true; });
    if (o.ticks && YMD.test(o.ticks.d)) { d.ticks.d = o.ticks.d; PR.forEach(function (k) { if (o.ticks.on && o.ticks.on[k] === true) d.ticks.on[k] = true; }); }
    if (o.played && YMD.test(o.played.d) && Array.isArray(o.played.ids)) { d.played = { d: o.played.d, ids: o.played.ids.filter(okId).slice(0, 50) }; if (okId(o.played.pend)) d.played.pend = o.played.pend; }
    return d;
  }
  var S;
  try { S = clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) { S = defaults(); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch (e) { toast(t('storeFull')); return false; } }
  var ui = { view: '', step: 1, tab: 'today', unlocked: false, edit: null, draft: null, audioOk: false, last: '', pend: null, playing: null, trying: null };

  // ---------------- photos and voices (IndexedDB) ----------------
  var dbp = null, urls = {}, busy = {};
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (ok, no) {
      try { var r = indexedDB.open('waqti', 1); r.onupgradeneeded = function () { r.result.createObjectStore('photos'); r.result.createObjectStore('voices'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; } catch (e) { no(e); }
    });
    dbp.catch(function () { dbp = null; });
    return dbp;
  }
  function tx(store, mode, fn) { return db().then(function (d) { return new Promise(function (ok, no) { var x = d.transaction(store, mode), r = fn(x.objectStore(store)); x.oncomplete = function () { ok(r && r.result); }; x.onerror = function () { no(x.error); }; x.onabort = function () { no(x.error); }; }); }); }
  var put = function (st, id, b) { return tx(st, 'readwrite', function (s) { return s.put(b, id); }); };
  var get = function (st, id) { return tx(st, 'readonly', function (s) { return s.get(id); }); };
  var del = function (st, id) { if (urls[id]) { URL.revokeObjectURL(urls[id]); delete urls[id]; } return tx(st, 'readwrite', function (s) { return s.delete(id); }); };
  var keys = function (st) { return tx(st, 'readonly', function (s) { return s.getAllKeys(); }); };
  // sweepMedia(): deletes photos and voices that nothing saved uses (and that are not being edited right now)
  function sweepMedia() {
    var used = {};
    S.events.forEach(function (e) { if (e.ph) used[e.ph] = 1; }); S.voices.forEach(function (v) { used[v.vo] = 1; });
    if (ui.draft) { if (ui.draft.ph) used[ui.draft.ph] = 1; if (ui.draft.vo) used[ui.draft.vo] = 1; }
    ['photos', 'voices'].forEach(function (st) { keys(st).then(function (ks) { (ks || []).forEach(function (k) { if (!own(used, k) && !own(busy, k)) del(st, k).catch(function () {}); }); }).catch(function () {}); });
  }
  function hydrate() {
    document.querySelectorAll('img[data-ph]:not([src])').forEach(function (img) {
      var id = img.getAttribute('data-ph');
      if (urls[id]) { img.src = urls[id]; return; }
      get('photos', id).then(function (b) { if (b) { urls[id] = urls[id] || URL.createObjectURL(b); img.src = urls[id]; } }).catch(function () {});
    });
  }
  // shrink(): every photo is redrawn on a canvas (max 1024 px, JPEG): smaller, and the camera's hidden details (such as GPS) are dropped
  function shrink(file) {
    return new Promise(function (ok, no) {
      var u = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var m = 1024, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, m / Math.max(w, h));
        if (!w || !h) { URL.revokeObjectURL(u); no(new Error('img')); return; }
        var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        c.toBlob(function (b) { b ? ok(b) : no(new Error('blob')); }, 'image/jpeg', 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(u); no(new Error('img')); };
      img.src = u;
    });
  }

  // ---------------- words and numbers ----------------
  var VL = S.lang; // the language of the screen being drawn: the clock uses S.lang, the family screens S.clang
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function t(k, vars, lang) { var v = (T[lang || VL] || T.en)[k]; if (v == null) v = T.en[k]; v = String(v); if (vars) Object.keys(vars).forEach(function (x) { v = v.split('{' + x + '}').join(vars[x]); }); return v; }
  var tt = function (k, lang) { return (T[lang || VL] || T.en)[k]; };
  var dirOf = function (l) { return l === 'ar' ? 'rtl' : 'ltr'; };
  function loc(l) { return l === 'ar' ? 'ar-u-nu-' + (S.digits === 'latn' ? 'latn' : 'arab') : l === 'fr' ? 'fr-FR' : 'en-GB'; }
  function digits(s, l) { return l === 'ar' && S.digits !== 'latn' ? String(s).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }) : String(s); }
  var FMT = {};
  function fmt(l, k, o) { var id = l + k + S.h12 + S.digits; if (!FMT[id]) { try { FMT[id] = new Intl.DateTimeFormat(loc(l), o); } catch (e) { FMT[id] = new Intl.DateTimeFormat(l, o); } } return FMT[id]; }
  var cap = function (s) { return s ? s.charAt(0).toLocaleUpperCase() + s.slice(1) : s; };
  var fTime = function (d, l) { l = l || VL; return d ? fmt(l, 't', { hour: 'numeric', minute: '2-digit', hour12: S.h12 }).format(d) : '–'; };
  var fWeek = function (d, l) { return cap(fmt(l || VL, 'w', { weekday: 'long' }).format(d)); };
  var fDate = function (d, l) { return fmt(l || VL, 'd', { day: 'numeric', month: 'long', year: 'numeric' }).format(d); };
  function hijriWith(n, l) { var s0 = S.hshift; S.hshift = n; var s = fHijri(new Date(), l); S.hshift = s0; return s; }
  function fHijri(d, l) { l = l || VL; var h = PT.hijri(d, S.hshift); return digits(h.d, l) + ' ' + W.HIJRI[l][h.m - 1] + ' ' + digits(h.y, l) + ' ' + t('ah', null, l); }
  var pName = function (k, l) { return tt('prayers', l)[k]; };
  // dur(): "about 1 hour", "25 minutes": calm, rounded wording (to 5 minutes from 15, to half hours from 1 hour)
  function dur(min, l) {
    l = l || VL;
    if (min < 60) {
      var m = min < 15 ? Math.max(1, min) : Math.round(min / 5) * 5;
      if (m >= 60) return dur(60, l);
      if (l === 'ar') return m === 1 ? 'دقيقة' : m === 2 ? 'دقيقتين' : m <= 10 ? digits(m, l) + '\u00a0دقائق' : digits(m, l) + '\u00a0دقيقة';
      return m === 1 ? '1\u00a0minute' : m + '\u00a0minutes';
    }
    var hh = Math.round(min / 30) / 2, w = Math.floor(hh), half = hh !== w;
    if (l === 'ar') {
      var a = w === 1 ? 'ساعة' : w === 2 ? 'ساعتين' : w <= 10 ? digits(w, l) + '\u00a0ساعات' : digits(w, l) + '\u00a0ساعة';
      return a + (half ? ' ونصف' : '') + ' تقريبًا';
    }
    if (l === 'fr') return 'environ ' + w + (w === 1 ? '\u00a0heure' : '\u00a0heures') + (half ? ' et demie' : '');
    return 'about ' + w + (half ? ' and a half' : '') + (w === 1 && !half ? '\u00a0hour' : '\u00a0hours');
  }
  function ymd(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function ymdDate(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); }
  function weekOrder(l) { return l === 'fr' ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6]; }
  function dayName(i, l) { return fWeek(new Date(2026, 11, 13 + i, 12), l); } // 13 December 2026 was a Sunday
  function placeName(l) { if (S.place.c === 'custom') return S.place.n ? '\u2068' + S.place.n + '\u2069' : (digits(S.place.lat.toFixed(2), l) + ', ' + digits(S.place.lng.toFixed(2), l)); var p = PLACE[S.place.c]; return p[l === 'ar' ? 5 : l === 'fr' ? 6 : 4]; }
  function coords() { if (S.place.c === 'custom') return [S.place.lat, S.place.lng]; var p = PLACE[S.place.c]; return [p[1], p[2]]; }

  // ---------------- the day, anchored to the prayers ----------------
  function timesOn(d) {
    // Umm al-Qura's 120-minute Isha follows the night: from the first night of Ramadan to the last, not on the eve of Eid
    var c = coords();
    return PT.times(d.getFullYear(), d.getMonth() + 1, d.getDate(), c[0], c[1], { method: S.method, asr: S.asr, ramadan: PT.ramadanNight(d, S.hshift) });
  }
  function dayModel(now) {
    var y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
    var tt0 = timesOn(now), tm = timesOn(new Date(y, m, d + 1, 12)), ty = timesOn(new Date(y, m, d - 1, 12));
    var at = function (k) { return tt0[k] ? tt0[k].getTime() : NaN; }, n = now.getTime();
    var part = n < at('fajr') ? 'night1' : n < at('sunrise') ? 'dawn' : n < at('dhuhr') ? 'morning' : n < at('asr') ? 'midday' : n < at('maghrib') ? 'afternoon' : n < at('isha') ? 'evening' : 'night2';
    var next = null, prev = null;
    PR.forEach(function (k) { var x = at(k); if (x > n && !next) next = { k: k, at: tt0[k] }; if (x <= n) prev = { k: k, at: tt0[k] }; });
    if (!next) next = { k: 'fajr', at: tm.fajr };
    if (!prev) prev = { k: 'isha', at: ty.isha };
    var span = next.at - prev.at, frac = span > 0 ? Math.min(1, Math.max(0, (n - prev.at) / span)) : 0;
    var isNow = n - prev.at < 20 * 60000; // for 20 minutes after a prayer's time: "It is time for Asr"
    var night = S.dim && (n < at('fajr') || n >= at('isha') + 3600000);
    return { now: now, times: tt0, part: part, next: next, prev: prev, frac: frac, isNow: isNow, mins: Math.ceil((next.at - n) / 60000), night: night };
  }
  function eventDue(e, M) { if (e.when.k === 'time') { var p = e.when.t.split(':'); return new Date(M.now.getFullYear(), M.now.getMonth(), M.now.getDate(), +p[0], +p[1]); } if (e.when.k === 'after' && M.times[e.when.p]) return M.times[e.when.p]; return null; }
  function eventToday(e, d) { var s = ymd(d); return e.rep === 'daily' || (e.rep === 'once' && e.date === s) || (e.rep === 'weekly' && e.days.indexOf(d.getDay()) >= 0); }
  // todayList(): what the clock shows (at most 3): things with no time first, then by time; when there are more, earlier ones make room for what is next
  function todayList(M) {
    var list = S.events.filter(function (e) { return eventToday(e, M.now); }).map(function (e) { var d = eventDue(e, M); return { e: e, due: d ? d.getTime() : -1 }; });
    list.sort(function (a, b) { return a.due - b.due; });
    var n = M.now.getTime();
    while (list.length > 3) { var i = list.findIndex(function (x) { return x.due >= 0 && x.due < n - 3600000; }); list.splice(i >= 0 ? i : list.length - 1, 1); }
    return list;
  }
  function whenText(w, l, M) { if (w.k === 'time') { var p = w.t.split(':'); return t('atT', { t: fTime(new Date(2026, 0, 1, +p[0], +p[1]), l) }, l); } if (w.k === 'after') return t('after', { p: pName(w.p, l) }, l); return ''; }

  // ---------------- sound: one audio element, unlocked by the first touch ----------------
  var AU = new Audio(); AU.preload = 'auto';
  var SILENT = (function () { // a 0.1 s silent WAV, made here so nothing is downloaded
    var n = 800, b = new ArrayBuffer(44 + n), v = new DataView(b), w = function (o, s) { for (var i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true);
    for (var i = 0; i < n; i++) v.setUint8(44 + i, 128);
    return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
  })();
  var curUrl = null;
  function unlockAudio() { if (ui.audioOk) return; try { AU.src = SILENT; var p = AU.play(); if (p && p.then) p.then(function () { ui.audioOk = true; if (ui.pend) { var v = ui.pend; ui.pend = null; playClip(v).then(function () { markPlayed(v.id); }).catch(function () {}); } else if (ui.view === 'clock') drawClock(true); }).catch(function () {}); else ui.audioOk = true; } catch (e) {} }
  function stopSound() { try { AU.pause(); } catch (e) {} if (curUrl) { URL.revokeObjectURL(curUrl); curUrl = null; } ui.playing = null; if (canSpeak) { try { speechSynthesis.cancel(); } catch (e) {} } }
  function playClip(v, fromFamily) {
    stopSound();
    return get('voices', v.vo).then(function (b) {
      if (!b) throw new Error('none');
      curUrl = URL.createObjectURL(b); AU.src = curUrl; ui.playing = v.id;
      AU.onended = function () { if (ui.playing === v.id) { ui.playing = null; redraw(); } };
      var p = AU.play(); redraw();
      return p && p.catch ? p.catch(function (e) { ui.playing = null; if (!fromFamily) { ui.pend = v; ui.audioOk = false; } redraw(); throw e; }) : null;
    });
  }
  function redraw() { if (ui.view === 'clock') drawClock(true); else if (ui.view === 'care') render(); }
  var canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  function voiceFor(l) {
    if (!canSpeak) return null;
    var vs = speechSynthesis.getVoices() || [], m = vs.filter(function (v) { return (v.lang || '').toLowerCase().replace('_', '-').indexOf(l) === 0; });
    return m.filter(function (v) { return v.localService; })[0] || m[0] || null;
  }
  if (canSpeak) { try { speechSynthesis.getVoices(); speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', function () { if (ui.view === 'care' && ui.tab === 'display') render(); }); } catch (e) {} }
  function sayNow() {
    if (!S.speak) return; var l = S.lang, v = voiceFor(l); if (!v) return;
    var M = dayModel(new Date()), list = todayList(M);
    var txt = [t('sayDay', { w: fWeek(M.now, l), d: fDate(M.now, l) }, l), tt('parts', l)[M.part] + '.', S.clock !== 'none' ? t('sayTime', { t: fTime(M.now, l) }, l) : '', nextLine(M, l) + '.'];
    if (list.length) txt.push(t('sayToday', { x: list.map(function (x) { return x.e.text; }).join(l === 'ar' ? '، ' : ', ') }, l));
    stopSound();
    try { var u = new SpeechSynthesisUtterance(txt.filter(Boolean).join(' ')); u.voice = v; u.lang = v.lang; u.rate = 0.85; speechSynthesis.speak(u); } catch (e) {}
  }
  function nextLine(M, l) { return M.isNow ? t('nowTime', { p: pName(M.prev.k, l) }, l) : t('nextIn', { p: pName(M.next.k, l), d: dur(M.mins, l) }, l); }

  // scheduled family voices: each plays once a day, up to 10 minutes late (for example after the tablet was asleep)
  function voiceDue(v, M) {
    if (v.when.k === 'off' || (v.days.length && v.days.indexOf(M.now.getDay()) < 0)) return null;
    if (v.when.k === 'time') { var p = v.when.t.split(':'); return new Date(M.now.getFullYear(), M.now.getMonth(), M.now.getDate(), +p[0], +p[1]).getTime(); }
    return M.times[v.when.p] ? M.times[v.when.p].getTime() + v.when.off * 60000 : null;
  }
  // a voice counts as played only once the browser has really started it; until then it waits (and survives a reload)
  function markPlayed(id) { if (S.played.ids.indexOf(id) < 0) S.played.ids.push(id); if (S.played.pend === id) delete S.played.pend; save(); }
  function setPend(v) { ui.pend = v; if (S.played.pend !== v.id) { S.played.pend = v.id; save(); } drawClock(true); }
  function schedule(M) {
    var d = ymd(M.now); if (S.played.d !== d) { S.played = { d: d, ids: [] }; ui.pend = null; save(); }
    var n = M.now.getTime();
    // a message waiting for a touch expires 10 minutes after it was due: it never plays hours late, and it never holds back the next one
    var pid = ui.pend ? ui.pend.id : S.played.pend;
    if (pid && !ui.playing && !ui.trying) {
      var pv = voById(pid), pd = pv ? voiceDue(pv, M) : null; if (pv && ui.pend) ui.pend = pv;
      if (pd == null || n - pd > 10 * 60000) {
        var shown = !!ui.pend; ui.pend = null; if (S.played.pend) { delete S.played.pend; save(); }
        if (shown) { drawClock(true); return; }
      }
    }
    if (ui.playing || ui.trying || ui.pend) return;
    for (var i = 0; i < S.voices.length; i++) {
      var v = S.voices[i], due = voiceDue(v, M);
      if (due == null || n < due || n - due > 10 * 60000 || S.played.ids.indexOf(v.id) >= 0) continue;
      if (!ui.audioOk) { setPend(v); return; }
      ui.trying = v.id;
      playClip(v).then(function () { ui.trying = null; markPlayed(v.id); }, function (e) {
        ui.trying = null;
        if (e && e.message === 'none') markPlayed(v.id); // the recording is gone: nothing to wait for
        else if (ui.pend === v) { S.played.pend = v.id; save(); }
      });
      return;
    }
  }

  // ---------------- keep the screen on ----------------
  var wl = null, canWake = 'wakeLock' in navigator;
  function wake() { if (!canWake || wl || ui.view !== 'clock' || document.visibilityState !== 'visible') return; navigator.wakeLock.request('screen').then(function (l) { wl = l; l.addEventListener && l.addEventListener('release', function () { wl = null; }); }).catch(function () {}); }
  function sleep() { if (wl) { try { wl.release(); } catch (e) {} wl = null; } }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { wake(); if (ui.view === 'clock') drawClock(); } });

  // ---------------- icons ----------------
  var I = {
    sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/></svg>',
    tick: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    circle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="8"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    stop: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    back: '<svg class="flip" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };
  // analogue face: hour marks, the 12, 3, 6 and 9, and two thick hands
  function face(d, l) {
    var h = d.getHours() % 12, m = d.getMinutes(), ha = (h + m / 60) * 30, ma = m * 6, s = '';
    for (var i = 0; i < 12; i++) s += '<line x1="50" y1="6" x2="50" y2="' + (i % 3 ? 11 : 14) + '" transform="rotate(' + i * 30 + ' 50 50)"/>';
    var nn = [[12, 50, 24], [3, 79, 53.5], [6, 50, 83], [9, 21, 53.5]].map(function (x) { return '<text x="' + x[1] + '" y="' + x[2] + '">' + digits(x[0], l) + '</text>'; }).join('');
    return '<svg class="face" viewBox="0 0 100 100" role="img" aria-label="' + esc(fTime(d, l)) + '"><circle cx="50" cy="50" r="47"/><g class="mk">' + s + '</g><g class="nn">' + nn + '</g><line class="hh" x1="50" y1="50" x2="50" y2="27" transform="rotate(' + ha + ' 50 50)"/><line class="mh" x1="50" y1="50" x2="50" y2="15" transform="rotate(' + ma + ' 50 50)"/><circle class="pin" cx="50" cy="50" r="3.5"/></svg>';
  }

  // ---------------- the clock (the only screen the person sees) ----------------
  var main = document.getElementById('main');
  function clockHtml(M) {
    var l = S.lang, hl = S.help, h = '';
    if (S.name) { var g = tt('hello', l)[M.now.getHours() < 12 ? 'm' : 'e']; h += '<p class="greet">' + esc(g.replace('{n}', '\u2068' + S.name + '\u2069')) + '</p>'; }
    h += '<div class="now"><h1 class="wd">' + esc(fWeek(M.now, l)) + '</h1><p class="part">' + esc(tt('parts', l)[M.part]) + '</p>';
    h += '<p class="date"><span class="dt">' + esc(fDate(M.now, l)) + '</span><span class="sep" aria-hidden="true"> · </span><br class="brk"><span class="dt">' + esc(fHijri(M.now, l)) + '</span></p>';
    if (hl) h += '<p class="help" lang="' + hl + '" dir="' + dirOf(hl) + '">' + esc(fWeek(M.now, hl) + ' · ' + tt('parts', hl)[M.part]) + '</p>';
    if (S.clock === 'digital') h += '<p class="time">' + esc(fTime(M.now, l)) + '</p>';
    if (S.clock === 'analog') h += face(M.now, l);
    h += '</div>';
    // next prayer, with a bar from the last prayer to the next
    var pct = Math.round(M.frac * 100);
    h += '<section class="next card' + (M.isNow ? ' is-now' : '') + '" aria-labelledby="nx"><p class="nx" id="nx">' + esc(nextLine(M, l)) + '</p>';
    if (!M.isNow) h += '<div class="bar" aria-hidden="true"><i style="width:' + pct + '%"></i></div><p class="at"><span>' + esc(pName(M.prev.k, l)) + ' ' + esc(fTime(M.prev.at, l)) + '</span><span>' + esc(pName(M.next.k, l)) + ' ' + esc(fTime(M.next.at, l)) + '</span></p>';
    if (hl) h += '<p class="help" lang="' + hl + '" dir="' + dirOf(hl) + '">' + esc(nextLine(M, hl)) + '</p>';
    h += '</section>';
    // today
    var list = todayList(M);
    h += '<section class="today card" aria-labelledby="td"><h2 id="td">' + esc(t('today', null, l)) + '</h2>';
    if (!list.length) h += '<p class="none">' + esc(t('nothingToday', null, l)) + '</p>';
    else h += '<ul class="ev">' + list.map(function (x) {
      var e = x.e, w = whenText(e.when, l, M);
      return '<li>' + (e.ph ? '<span class="ph"><img alt="" data-ph="' + esc(e.ph) + '"' + (urls[e.ph] ? ' src="' + urls[e.ph] + '"' : '') + '></span>' : '<span class="ph none">' + I.cal + '</span>') +
        '<span class="tx"><b>' + esc(e.text) + '</b>' + (w ? '<span class="wh">' + esc(w) + '</span>' : '') + (hl && e.help ? '<span class="help" lang="' + hl + '" dir="' + dirOf(hl) + '">' + esc(e.help) + (e.when.k !== 'none' ? ' · ' + esc(whenText(e.when, hl, M)) : '') + '</span>' : '') + '</span></li>';
    }).join('') + '</ul>';
    h += '</section>';
    if (S.pray) {
      var on = S.ticks.d === ymd(M.now) ? S.ticks.on : {};
      h += '<section class="pray card" aria-labelledby="pq"><h2 id="pq">' + esc(t('prayedQ', null, l)) + '</h2><div class="ticks">' + PR.map(function (k) {
        var y = !!on[k];
        return '<button type="button" class="tk" data-a="tick" data-v="' + k + '" data-k="tk-' + k + '" aria-pressed="' + y + '" aria-label="' + esc(t(y ? 'prayedOn' : 'prayedOff', { p: pName(k, l) }, l)) + '">' + (y ? I.tick : I.circle) + '<span>' + esc(pName(k, l)) + '</span></button>';
      }).join('') + '</div></section>';
    }
    // a voice message playing, or waiting for the first touch
    var pv = ui.playing && S.voices.filter(function (v) { return v.id === ui.playing; })[0];
    if (pv) h += '<div class="msg" role="status">' + I.sound + '<b>' + esc(t('msgFrom', { x: pv.label || '…' }, l)) + '</b><button type="button" class="btn" data-a="stopMsg" data-k="stopMsg">' + esc(t('stopMsg', null, l)) + '</button></div>';
    else if (ui.pend) h += '<button type="button" class="msg tap" data-a="unlock" data-k="unlock">' + I.sound + '<b>' + esc(t('tapSound', null, l)) + '</b></button>';
    h += '<div class="ctl">' + (S.speak && voiceFor(l) ? '<button type="button" class="btn hear" data-a="say" data-k="say">' + I.sound + '<span>' + esc(t('hear', null, l)) + '</span></button>' : '') +
      '<button type="button" class="btn fam" id="fam" data-k="fam" aria-describedby="famh">' + I.gear + '<span>' + esc(t('family', null, l)) + '</span><i class="ring" aria-hidden="true"></i></button><span class="sr" id="famh">' + esc(t(S.pin ? 'familyHint' : 'familyHintHold', null, l)) + '</span></div>';
    h += '<p class="meth">' + esc(t('methodLine', { c: placeName(l), m: W.METHOD_NAMES[l][S.method] }, l)) + '</p>';
    return h;
  }
  var tickT = null;
  function drawClock(force) {
    if (ui.view !== 'clock') return;
    var M = dayModel(new Date());
    if (S.ticks.d && S.ticks.d !== ymd(M.now)) { S.ticks = { d: '', on: {} }; save(); }
    root.classList.toggle('night', !!M.night);
    var h = clockHtml(M);
    if (force || h !== ui.last) {
      var fk = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('data-k');
      ui.last = h; main.innerHTML = h; hydrate(); bindFamily();
      if (fk) { var el = main.querySelector('[data-k="' + fk + '"]'); if (el) el.focus(); }
    }
    schedule(M);
  }

  // the Family button: hold for 2 seconds, or press it 3 times within 3 seconds (works with a keyboard or a switch too)
  var famN = 0, famT = null, holdT = null, held = false;
  function bindFamily() {
    var b = document.getElementById('fam'); if (!b) return;
    var cancel = function () { clearTimeout(holdT); b.classList.remove('hold'); };
    b.addEventListener('pointerdown', function () { cancel(); b.classList.add('hold'); holdT = setTimeout(function () { cancel(); famN = 0; held = true; openFamily(); }, 2000); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { b.addEventListener(ev, cancel); });
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    b.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { cancel(); b.classList.add('hold'); holdT = setTimeout(function () { cancel(); famN = 0; held = true; openFamily(); }, 2000); } });
    b.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') cancel(); });
    b.addEventListener('click', function () {
      if (held) { held = false; return; }
      famN++; clearTimeout(famT); famT = setTimeout(function () { famN = 0; }, 3000);
      if (!S.pin) { famN = 0; toast(t('holdOnly', null, S.lang)); return; }
      if (famN >= 3) { famN = 0; openFamily(); return; }
      toast(t('holdMore', null, S.lang));
    });
  }
  function openFamily() { stopSound(); location.hash = S.pin && !ui.unlocked ? '#family' : '#family/' + ui.tab; }

  // ---------------- family screens ----------------
  function langButtons() {
    return ['ar', 'en', 'fr'].map(function (l) { return '<button type="button" data-a="clang" data-v="' + l + '" data-k="cl-' + l + '" lang="' + l + '" aria-pressed="' + (S.clang === l) + '">' + (l === 'ar' ? 'ع' : l.toUpperCase()) + '<span class="sr"> ' + T[l].langName[l] + '</span></button>'; }).join('');
  }
  function shell(title, body) {
    return '<div class="fam-top"><h1>' + esc(title) + '</h1><div class="lang" role="group" aria-label="Language · اللغة · Langue">' + langButtons() + '</div></div>' + body;
  }
  var radio = function (name, val, cur, label, k) { return '<label class="opt"><input type="radio" name="' + name + '" value="' + esc(val) + '"' + (String(cur) === String(val) ? ' checked' : '') + ' data-f="' + name + '"' + (k ? ' data-k="' + k + '"' : '') + '><span>' + esc(label) + '</span></label>'; };
  var check = function (name, on, label, k) { return '<label class="opt"><input type="checkbox" data-f="' + name + '"' + (on ? ' checked' : '') + ' data-k="' + (k || name) + '"><span>' + esc(label) + '</span></label>'; };
  function placeFields() {
    var l = VL, h = '<div class="field"><label for="f-place">' + esc(t('placeL')) + '</label><select id="f-place" data-f="place" data-k="place">';
    h += W.PLACES.map(function (p) { return '<option value="' + p[0] + '"' + (S.place.c === p[0] ? ' selected' : '') + '>' + esc(p[l === 'ar' ? 5 : l === 'fr' ? 6 : 4]) + '</option>'; }).join('');
    h += '<option value="custom"' + (S.place.c === 'custom' ? ' selected' : '') + '>' + esc(t('otherPlace')) + '</option></select></div>';
    if (S.place.c === 'custom') {
      h += '<div class="row3"><div class="field"><label for="f-pn">' + esc(t('placeNameL')) + '</label><input id="f-pn" data-f="pn" maxlength="' + LIM.place + '" value="' + esc(S.place.n || '') + '"></div>' +
        '<div class="field"><label for="f-lat">' + esc(t('latL')) + '</label><input id="f-lat" data-f="lat" inputmode="decimal" dir="ltr" value="' + S.place.lat + '"></div>' +
        '<div class="field"><label for="f-lng">' + esc(t('lngL')) + '</label><input id="f-lng" data-f="lng" inputmode="decimal" dir="ltr" value="' + S.place.lng + '"></div></div>';
    }
    h += '<div class="field"><label for="f-method">' + esc(t('methodL')) + '</label><select id="f-method" data-f="method" data-k="method">' + Object.keys(PT.METHODS).map(function (k) { return '<option value="' + k + '"' + (S.method === k ? ' selected' : '') + '>' + esc(W.METHOD_NAMES[l][k]) + '</option>'; }).join('') + '</select></div>';
    h += '<fieldset><legend>' + esc(t('asrL')) + '</legend>' + radio('asr', 1, S.asr, t('asr1'), 'asr1') + radio('asr', 2, S.asr, t('asr2'), 'asr2') + '</fieldset>';
    h += '<div class="field"><label for="f-hs">' + esc(t('hijriL')) + '</label><select id="f-hs" data-f="hshift" data-k="hshift">' + [-2, -1, 0, 1, 2].map(function (n) { return '<option value="' + n + '"' + (S.hshift === n ? ' selected' : '') + '>' + esc(n === 0 && !PT.hasUmmAlQura ? t('hijri0Tab') : tt('hijriShift')[n]) + ' · ' + esc(hijriWith(n, l)) + '</option>'; }).join('') + '</select></div>';
    // today's times, so the family can compare them with the mosque
    var M = dayModel(new Date());
    h += '<div class="times card"><h3>' + esc(t('todayTimes')) + ' · ' + esc(placeName(l)) + '</h3><table><tbody>' + ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map(function (k) { return '<tr><th scope="row">' + esc(pName(k)) + '</th><td>' + esc(fTime(M.times[k])) + '</td></tr>'; }).join('') + '</tbody></table><p class="note">' + esc(t('checkMosque')) + '</p></div>';
    return h;
  }
  function setupHtml() {
    var n = ui.step, h = '<p class="step">' + esc(t('stepOf', { n: digits(n, VL), t: digits(3, VL) })) + '</p><div class="prog" aria-hidden="true"><i style="width:' + Math.round(n / 3 * 100) + '%"></i></div>';
    if (n === 1) {
      h += '<h2 id="sh" tabindex="-1">' + esc(t('s1h')) + '</h2><p class="hint">' + esc(t('s1p')) + '</p><fieldset><legend class="sr">' + esc(t('s1h')) + '</legend><div class="big3">' + ['ar', 'en', 'fr'].map(function (l) { return '<label class="opt big"><input type="radio" name="lang" value="' + l + '" data-f="lang" data-k="lang-' + l + '"' + (S.lang === l ? ' checked' : '') + '><span lang="' + l + '">' + T[l].langName[l] + '</span></label>'; }).join('') + '</div></fieldset>';
      h += helpField();
    } else if (n === 2) {
      h += '<h2 id="sh" tabindex="-1">' + esc(t('s2h')) + '</h2><p class="hint">' + esc(t('s2p')) + '</p>' + placeFields();
    } else {
      h += '<h2 id="sh" tabindex="-1">' + esc(t('s3h')) + '</h2><p class="hint">' + esc(t('s3p')) + '</p>' +
        '<div class="field"><label for="f-name">' + esc(t('nameL')) + '</label><input id="f-name" data-f="name" maxlength="' + LIM.name + '" value="' + esc(S.name) + '" aria-describedby="f-name-h" autocomplete="off"><p class="hint" id="f-name-h">' + esc(t('nameHint')) + '</p></div>' +
        '<div class="field"><label for="f-pin">' + esc(t('pinSetL')) + '</label><input id="f-pin" type="password" inputmode="numeric" autocomplete="new-password" maxlength="6" dir="ltr" aria-describedby="f-pin-h"><p class="hint" id="f-pin-h">' + esc(t('pinSetHint')) + ' ' + esc(t('pinRec')) + '</p></div>' +
        '<p class="note">' + esc(t('kiosk')) + '</p><p class="note">' + esc(t('notMed')) + '</p>';
    }
    h += '<div class="nav2">' + (n > 1 ? '<button type="button" class="btn" data-a="stepBack" data-k="stepBack">' + I.back + '<span>' + esc(t('back')) + '</span></button>' : '<span></span>') +
      (n < 3 ? '<button type="button" class="btn bp" data-a="stepNext" data-k="stepNext"><span>' + esc(t('next')) + '</span></button>' : '<button type="button" class="btn bp big" data-a="finish" data-k="finish"><span>' + esc(t('start')) + '</span></button>') + '</div>';
    return shell(t('setupH'), '<section class="panel">' + h + '</section>');
  }
  function helpField() {
    return '<div class="field"><label for="f-help">' + esc(t('helpL')) + '</label><select id="f-help" data-f="help" data-k="help" aria-describedby="f-help-h"><option value="">' + esc(t('helpNone')) + '</option>' + ['ar', 'en', 'fr'].filter(function (l) { return l !== S.lang; }).map(function (l) { return '<option value="' + l + '"' + (S.help === l ? ' selected' : '') + '>' + T[l].langName[l] + '</option>'; }).join('') + '</select><p class="hint" id="f-help-h">' + esc(t('helpHint')) + '</p></div>';
  }
  function pinHtml() {
    return '<section class="panel narrow"><h1 id="sh" tabindex="-1">' + esc(t('pinH')) + '</h1><form data-form="pin" novalidate><div class="field"><label for="f-pin-in">' + esc(t('pinL')) + '</label><input id="f-pin-in" type="password" inputmode="numeric" autocomplete="off" maxlength="6" dir="ltr" data-k="pinIn"></div><p class="err" id="pinErr" role="alert"></p>' +
      '<div class="nav2"><button type="button" class="btn" data-a="toClock" data-k="toClock">' + I.back + '<span>' + esc(t('pinBack')) + '</span></button><button type="submit" class="btn bp" data-k="pinGo"><span>' + esc(t('pinGo')) + '</span></button></div></form><p class="note">' + esc(t('pinForgot')) + '</p></section>';
  }
  function careHtml() {
    var tabs = ['today', 'voices', 'prayer', 'display', 'more'];
    var h = '<div class="fam-top"><button type="button" class="btn bp" data-a="toClock" data-k="toClock">' + I.back + '<span>' + esc(t('toClock')) + '</span></button><div class="lang" role="group" aria-label="Language · اللغة · Langue">' + langButtons() + '</div></div>';
    h += '<h1 class="ch" id="sh" tabindex="-1">' + esc(t('careH')) + '</h1><nav class="tabs" aria-label="' + esc(t('careH')) + '">' + tabs.map(function (k) { return '<a href="#family/' + k + '" data-k="tab-' + k + '"' + (ui.tab === k ? ' aria-current="page"' : '') + '>' + esc(tt('tabs')[k]) + '</a>'; }).join('') + '</nav>';
    h += '<section class="panel" aria-labelledby="ph">' + ({ today: tabToday, voices: tabVoices, prayer: tabPrayer, display: tabDisplay, more: tabMore }[ui.tab])() + '</section>';
    return h;
  }
  function daysPick(sel, name) {
    return '<div class="days">' + weekOrder(VL).map(function (i) { return '<label class="opt day"><input type="checkbox" data-f="' + name + '" value="' + i + '" data-k="' + name + i + '"' + (sel.indexOf(i) >= 0 ? ' checked' : '') + '><span>' + esc(dayName(i)) + '</span></label>'; }).join('') + '</div>';
  }
  function repText(e) {
    if (e.rep === 'daily') return t('evEvery');
    if (e.rep === 'weekly') return t('evDays', { d: weekOrder(VL).filter(function (i) { return e.days.indexOf(i) >= 0; }).map(function (i) { return dayName(i); }).join(VL === 'ar' ? '، ' : ', ') });
    var d = ymdDate(e.date); return t('evOnce', { d: fWeek(d) + ' ' + fDate(d) }) + (e.date < ymd(new Date()) ? ' · ' + t('evPast') : '');
  }
  function tabToday() {
    var h = '<h2 id="ph">' + esc(t('evH')) + '</h2><p class="hint">' + esc(t('evP')) + '</p>';
    if (ui.edit && ui.edit.type === 'ev') return h + eventForm();
    var M = dayModel(new Date());
    h += S.events.length ? '<ul class="list">' + S.events.map(function (e) {
      var w = whenText(e.when, VL, M);
      return '<li>' + (e.ph ? '<span class="ph"><img alt="" data-ph="' + esc(e.ph) + '"' + (urls[e.ph] ? ' src="' + urls[e.ph] + '"' : '') + '></span>' : '<span class="ph none">' + I.cal + '</span>') +
        '<span class="tx"><b>' + esc(e.text) + '</b><span>' + esc(repText(e) + (w ? ' · ' + w : '')) + (eventToday(e, M.now) ? ' · <em>' + esc(t('evShown')) + '</em>' : '') + '</span></span>' +
        '<span class="acts"><button type="button" class="btn sm" data-a="evEdit" data-v="' + e.id + '" data-k="ee-' + e.id + '" aria-label="' + esc(t('evEdit') + ': ' + e.text) + '">' + esc(t('evEdit')) + '</button><button type="button" class="btn sm danger" data-a="evDel" data-v="' + e.id + '" data-k="ed-' + e.id + '" aria-label="' + esc(t('evDel') + ': ' + e.text) + '">' + esc(t('evDel')) + '</button></span></li>';
    }).join('') + '</ul>' : '<p class="empty">' + esc(t('evNone')) + '</p>';
    h += '<button type="button" class="btn bp" data-a="evNew" data-k="evNew">' + I.plus + '<span>' + esc(t('evAdd')) + '</span></button>';
    return h;
  }
  function eventForm() {
    var d = ui.draft, h = '<form class="form" data-form="ev" novalidate>';
    h += '<div class="field"><label for="f-tx">' + esc(t('evTextL')) + '</label><input id="f-tx" data-f="text" data-k="text" maxlength="' + LIM.text + '" value="' + esc(d.text) + '" aria-describedby="f-tx-h" autocomplete="off"><p class="hint" id="f-tx-h">' + esc(t('evTextHint')) + '</p></div>';
    if (S.help) h += '<div class="field"><label for="f-hx">' + esc(t('evHelpL', { l: T[S.help].langName[S.help] })) + '</label><input id="f-hx" data-f="help" lang="' + S.help + '" dir="' + dirOf(S.help) + '" maxlength="' + LIM.text + '" value="' + esc(d.help) + '" autocomplete="off"></div>';
    h += '<fieldset><legend>' + esc(t('whenL')) + '</legend>' + radio('wk', 'none', d.when.k, t('whenNone'), 'wk-none') + radio('wk', 'time', d.when.k, t('whenTime'), 'wk-time') + radio('wk', 'after', d.when.k, t('whenAfter'), 'wk-after') + '</fieldset>';
    if (d.when.k === 'time') h += '<div class="field"><label for="f-t">' + esc(t('timeL')) + '</label><input id="f-t" type="time" data-f="wt" value="' + d.when.t + '" dir="ltr"></div>';
    if (d.when.k === 'after') h += prayerSelect(d.when.p);
    h += '<fieldset><legend>' + esc(t('repL')) + '</legend>' + radio('rep', 'once', d.rep, t('repOnce'), 'rep-once') + radio('rep', 'daily', d.rep, t('repDaily'), 'rep-daily') + radio('rep', 'weekly', d.rep, t('repWeekly'), 'rep-weekly') + '</fieldset>';
    if (d.rep === 'once') h += '<div class="field"><label for="f-d">' + esc(t('dateL')) + '</label><input id="f-d" type="date" data-f="date" value="' + d.date + '" dir="ltr"></div>';
    if (d.rep === 'weekly') h += '<fieldset><legend>' + esc(t('daysL')) + '</legend>' + daysPick(d.days, 'evday') + '</fieldset>';
    h += '<fieldset><legend>' + esc(t('photoL')) + '</legend>' + (d.ph ? '<span class="ph big"><img alt="" data-ph="' + esc(d.ph) + '"' + (urls[d.ph] ? ' src="' + urls[d.ph] + '"' : '') + '></span>' : '') +
      '<div class="row"><label class="btn file" data-k="photo"><input type="file" accept="image/*" data-f="photo" class="sr">' + esc(t(d.ph ? 'photoChange' : 'photoAdd')) + '</label>' + (d.ph ? '<button type="button" class="btn" data-a="phDel" data-k="phDel">' + esc(t('photoDel')) + '</button>' : '') + '</div><p class="hint">' + esc(t('photoNote')) + '</p></fieldset>';
    h += '<p class="err" id="formErr" role="alert"></p><div class="nav2"><button type="button" class="btn" data-a="cancel" data-k="cancel">' + esc(t('evCancel')) + '</button><button type="submit" class="btn bp" data-k="saveEv">' + esc(t('evSave')) + '</button></div></form>';
    return h;
  }
  function prayerSelect(p, name) { return '<div class="field"><label for="f-p">' + esc(t('prayerL')) + '</label><select id="f-p" data-f="' + (name || 'wp') + '">' + PR.map(function (k) { return '<option value="' + k + '"' + (p === k ? ' selected' : '') + '>' + esc(pName(k)) + '</option>'; }).join('') + '</select></div>'; }
  function voWhen(v) {
    if (v.when.k === 'off') return t('voManual');
    var M = dayModel(new Date()), w = v.when.k === 'time' ? whenText(v.when, VL, M) : t('after', { p: pName(v.when.p) }) + (v.when.off ? ' + ' + dur(v.when.off) : '');
    var dd = v.days.length && v.days.length < 7 ? ' · ' + weekOrder(VL).filter(function (i) { return v.days.indexOf(i) >= 0; }).map(function (i) { return dayName(i); }).join(VL === 'ar' ? '، ' : ', ') : ' · ' + t('voAll');
    return t('voPlays', { w: w }) + dd;
  }
  function tabVoices() {
    var h = '<h2 id="ph">' + esc(t('voH')) + '</h2><p class="hint">' + esc(t('voP')) + '</p>';
    if (ui.edit && ui.edit.type === 'vo') return h + voiceForm();
    h += S.voices.length ? '<ul class="list">' + S.voices.map(function (v) {
      var on = ui.playing === v.id;
      return '<li><span class="ph none">' + I.mic + '</span><span class="tx"><b>' + esc(v.label || t('recorded')) + '</b><span>' + esc(voWhen(v)) + '</span></span><span class="acts">' +
        '<button type="button" class="btn sm" data-a="' + (on ? 'stopVo' : 'playVo') + '" data-v="' + v.id + '" data-k="pv-' + v.id + '" aria-label="' + esc(t(on ? 'stop' : 'play') + ': ' + (v.label || t('recorded'))) + '">' + (on ? I.stop : I.play) + '<span>' + esc(t(on ? 'stop' : 'play')) + '</span></button>' +
        '<button type="button" class="btn sm" data-a="voEdit" data-v="' + v.id + '" data-k="ve-' + v.id + '" aria-label="' + esc(t('evEdit') + ': ' + (v.label || t('recorded'))) + '">' + esc(t('evEdit')) + '</button>' +
        '<button type="button" class="btn sm danger" data-a="voDel" data-v="' + v.id + '" data-k="vd-' + v.id + '" aria-label="' + esc(t('evDel') + ': ' + (v.label || t('recorded'))) + '">' + esc(t('evDel')) + '</button></span></li>';
    }).join('') + '</ul>' : '<p class="empty">' + esc(t('voNone')) + '</p>';
    h += '<button type="button" class="btn bp" data-a="voNew" data-k="voNew">' + I.mic + '<span>' + esc(t('voAdd')) + '</span></button><p class="note">' + esc(t('soundNote')) + '</p>';
    return h;
  }
  function voiceForm() {
    var d = ui.draft, rec = !!REC.mr, h = '<form class="form" data-form="vo" novalidate>';
    h += '<div class="field"><label for="f-lb">' + esc(t('voLabelL')) + '</label><input id="f-lb" data-f="label" data-k="label" maxlength="' + LIM.label + '" value="' + esc(d.label) + '" aria-describedby="f-lb-h" autocomplete="off"><p class="hint" id="f-lb-h">' + esc(t('voLabelHint')) + '</p></div>';
    h += '<div class="rec card">' + (rec ? '<p class="recing" role="status"><i class="dot" aria-hidden="true"></i>' + esc(t('recing', { n: digits(LIM.recSec, VL) })) + '</p><button type="button" class="btn danger" data-a="recStop" data-k="recStop">' + I.stop + '<span>' + esc(t('recStop')) + '</span></button>'
      : '<div class="row"><button type="button" class="btn' + (d.vo ? '' : ' bp') + '" data-a="recGo" data-k="recGo">' + I.mic + '<span>' + esc(t(d.vo ? 'recAgain' : 'rec')) + '</span></button>' + (d.vo ? '<button type="button" class="btn" data-a="' + (ui.playing === 'draft' ? 'stopVo' : 'playDraft') + '" data-k="playDraft">' + (ui.playing === 'draft' ? I.stop : I.play) + '<span>' + esc(t(ui.playing === 'draft' ? 'stop' : 'play')) + '</span></button>' : '') + '</div>') + '</div>';
    h += '<fieldset><legend>' + esc(t('voWhenL')) + '</legend>' + radio('vk', 'off', d.when.k, t('voWhenOff'), 'vk-off') + radio('vk', 'time', d.when.k, t('voWhenTime'), 'vk-time') + radio('vk', 'after', d.when.k, t('voWhenAfter'), 'vk-after') + '</fieldset>';
    if (d.when.k === 'time') h += '<div class="field"><label for="f-t">' + esc(t('timeL')) + '</label><input id="f-t" type="time" data-f="wt" value="' + d.when.t + '" dir="ltr"></div>';
    if (d.when.k === 'after') h += '<div class="row2">' + prayerSelect(d.when.p) + '<div class="field"><label for="f-off">' + esc(t('voOffL')) + '</label><select id="f-off" data-f="off">' + [0, 5, 10, 15, 30, 45, 60, 90, 120].map(function (n) { return '<option value="' + n + '"' + (d.when.off === n ? ' selected' : '') + '>' + digits(n, VL) + '</option>'; }).join('') + '</select></div></div>';
    if (d.when.k !== 'off') h += '<fieldset><legend>' + esc(t('voDaysL')) + '</legend>' + check('vall', !d.days.length, t('voAll'), 'vall') + (d.days.length ? daysPick(d.days, 'voday') : '') + '</fieldset>';
    h += '<p class="err" id="formErr" role="alert"></p><div class="nav2"><button type="button" class="btn" data-a="cancel" data-k="cancel">' + esc(t('evCancel')) + '</button><button type="submit" class="btn bp" data-k="saveVo">' + esc(t('evSave')) + '</button></div></form>';
    return h;
  }
  function tabPrayer() {
    return '<h2 id="ph">' + esc(t('prH')) + '</h2>' + placeFields() + '<h3 class="sub">' + esc(t('prayH')) + '</h3><p class="hint">' + esc(t('prayP')) + '</p>' + check('pray', S.pray, t('prayOn'));
  }
  function tabDisplay() {
    var h = '<h2 id="ph">' + esc(t('diH')) + '</h2>';
    h += '<fieldset><legend>' + esc(t('s1h')) + '</legend><div class="big3">' + ['ar', 'en', 'fr'].map(function (l) { return '<label class="opt"><input type="radio" name="lang" value="' + l + '" data-f="lang" data-k="lang-' + l + '"' + (S.lang === l ? ' checked' : '') + '><span lang="' + l + '">' + T[l].langName[l] + '</span></label>'; }).join('') + '</div></fieldset>' + helpField();
    h += '<fieldset><legend>' + esc(t('tsL')) + '</legend>' + [1, 1.25, 1.5].map(function (n) { return radio('ts', n, S.ts, tt('ts')[n], 'ts' + n); }).join('') + '</fieldset>';
    h += '<fieldset><legend>' + esc(t('themeL')) + '</legend>' + ['auto', 'light', 'dark'].map(function (k) { return radio('theme', k, S.theme, tt('theme')[k], 'th-' + k); }).join('') + '</fieldset>';
    h += '<fieldset><legend>' + esc(t('clockL')) + '</legend>' + ['digital', 'analog', 'none'].map(function (k) { return radio('clock', k, S.clock, tt('clock')[k], 'ck-' + k); }).join('') + '<p class="hint">' + esc(t('clockHint')) + '</p></fieldset>';
    h += check('h12', S.h12, t('h12L'));
    if (S.lang === 'ar' || S.help === 'ar' || S.clang === 'ar') h += '<fieldset><legend>' + esc(t('digitsL')) + '</legend>' + radio('digits', 'arab', S.digits, '١٢٣', 'dg-arab') + radio('digits', 'latn', S.digits, '123', 'dg-latn') + '</fieldset>';
    h += check('dim', S.dim, t('dimL')) + check('still', S.still, t('stillL'));
    var ln = T[S.lang].langName[S.lang];
    h += check('speak', S.speak, t('speakL')) + '<p class="hint">' + esc(voiceFor(S.lang) ? t('speakOk', { l: ln }) : t('speakNo', { l: ln })) + '</p>';
    h += '<h3 class="sub">' + esc(t('wakeH')) + '</h3><p class="hint">' + esc(canWake ? t('wakeOk') : t('wakeNo')) + '</p>';
    if (document.fullscreenEnabled) h += '<button type="button" class="btn" data-a="full" data-k="full">' + esc(t('full')) + '</button>';
    h += '<p class="note">' + esc(t('install')) + '</p>';
    return h;
  }
  function tabMore() {
    var h = '<h2 id="ph">' + esc(t('moreH')) + '</h2>';
    h += '<div class="field"><label for="f-name">' + esc(t('nameNow')) + '</label><input id="f-name" data-f="name" maxlength="' + LIM.name + '" value="' + esc(S.name) + '" aria-describedby="f-name-h" autocomplete="off"><p class="hint" id="f-name-h">' + esc(t('nameHint')) + '</p></div>';
    h += '<form class="field" data-form="pinset" novalidate><h3 class="sub">' + esc(t('pinChange')) + '</h3><p class="hint">' + esc(t(S.pin ? 'pinNow' : 'pinNone')) + '</p><label for="f-pin">' + esc(t('pinSetL')) + '</label><input id="f-pin" type="password" inputmode="numeric" autocomplete="new-password" maxlength="6" dir="ltr" aria-describedby="f-pin-h"><p class="hint" id="f-pin-h">' + esc(t('pinSetHint')) + '</p><p class="err" id="pinErr" role="alert"></p><div class="row"><button type="submit" class="btn" data-k="pinSave">' + esc(t('pinSave')) + '</button>' + (S.pin ? '<button type="button" class="btn" data-a="pinDel" data-k="pinDel">' + esc(t('pinDel')) + '</button>' : '') + '</div></form>';
    h += '<button type="button" class="btn" data-a="redo" data-k="redo">' + esc(t('redo')) + '</button>';
    h += '<h3 class="sub">' + esc(t('privacyH')) + '</h3><p>' + esc(t('privacyP')) + '</p><p><a class="lnk" href="/privacy/waqti/' + (S.clang === 'en' ? '' : '?lang=' + S.clang) + '">' + esc(t('privacyLink')) + '</a></p><p class="note">' + esc(t('notMed')) + '</p>';
    h += '<button type="button" class="btn danger" data-a="delAll" data-k="delAll">' + esc(t('delAll')) + '</button>';
    return h;
  }

  // ---------------- drawing and routing ----------------
  function applyLook() {
    root.setAttribute('data-theme', S.theme === 'auto' ? '' : S.theme); if (S.theme === 'auto') root.removeAttribute('data-theme');
    root.classList.toggle('ts125', S.ts === 1.25); root.classList.toggle('ts15', S.ts === 1.5); root.classList.toggle('still', S.still);
  }
  function setLang(l) { VL = l; root.lang = l; root.dir = dirOf(l); document.getElementById('skip').textContent = t('skip'); document.title = t('app') + (l === 'ar' ? ' · Waqti' : ' · وقتي'); }
  function parse() {
    var h = location.hash || '', m;
    if (!S.setup) { m = /^#setup\/([123])$/.exec(h); return { view: 'setup', step: m ? +m[1] : 1 }; }
    if (h === '#family') return { view: ui.unlocked || !S.pin ? 'care' : 'pin', tab: ui.tab };
    if ((m = /^#family\/(today|voices|prayer|display|more)$/.exec(h))) return ui.unlocked || !S.pin ? { view: 'care', tab: m[1] } : { view: 'pin' };
    return { view: 'clock' };
  }
  function render(focusTop) {
    var r = parse(), was = ui.view;
    if (r.view !== 'care' && r.view !== 'pin') ui.unlocked = false;
    if (r.tab && r.tab !== ui.tab) { ui.tab = r.tab; ui.edit = null; ui.draft = null; }
    if (r.step) ui.step = r.step;
    ui.view = r.view; applyLook();
    root.classList.toggle('is-clock', r.view === 'clock'); if (r.view !== 'clock') root.classList.remove('night');
    if (r.view === 'clock') { setLang(S.lang); ui.last = ''; drawClock(true); wake(); if (was !== 'clock') main.focus({ preventScroll: true }); return; }
    sleep(); setLang(S.clang);
    var fk = !focusTop && document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('data-k');
    main.innerHTML = r.view === 'setup' ? setupHtml() : r.view === 'pin' ? pinHtml() : careHtml();
    hydrate();
    var el = fk && main.querySelector('[data-k="' + fk + '"]');
    if (el) el.focus(); else if (focusTop || was !== r.view) { var hd = document.getElementById(r.view === 'pin' ? 'f-pin-in' : 'sh'); if (hd) hd.focus(); window.scrollTo(0, 0); }
  }
  window.addEventListener('hashchange', function () { stopRec(true); render(true); });

  // ---------------- toast, dialog ----------------
  var live = function (msg) { var l = document.getElementById('live'); l.textContent = ''; setTimeout(function () { l.textContent = msg; }, 60); };
  var toT;
  function toast(msg) { var el = document.getElementById('toast'); el.textContent = msg; el.hidden = false; clearTimeout(toT); toT = setTimeout(function () { el.hidden = true; }, 3200); live(msg); }
  function ask(q, yes, fn) {
    var dl = document.getElementById('dlg');
    if (!dl.showModal) { if (window.confirm(q)) fn(); return; }
    var back = document.activeElement;
    document.getElementById('dlgT').textContent = q;
    document.getElementById('dlgB').innerHTML = '<div class="nav2"><button type="button" class="btn" id="dNo">' + esc(t('no')) + '</button><button type="button" class="btn danger" id="dYes">' + esc(yes) + '</button></div>';
    var close = function () { dl.close(); if (back && back.focus && document.contains(back)) back.focus(); };
    document.getElementById('dNo').onclick = close;
    document.getElementById('dYes').onclick = function () { dl.close(); fn(); };
    dl.showModal(); document.getElementById('dNo').focus();
  }

  // ---------------- PIN (a light lock against accidental taps, not a password) ----------------
  function hashPin(pin, salt) {
    var s = salt + ':' + pin;
    if (window.crypto && crypto.subtle && window.TextEncoder) return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); });
    var h = 0x811c9dc5, out = ''; for (var r = 0; r < 8; r++) { for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i) + r; h = Math.imul(h, 16777619) >>> 0; } out += ('0000000' + h.toString(16)).slice(-8); }
    return Promise.resolve(out);
  }
  var pinOk = function (v) { return /^\d{4,6}$/.test(v); };
  function setPin(v) { var salt = uid() + uid(); return hashPin(v, salt).then(function (h) { S.pin = { s: salt, h: h }; save(); }); }

  // ---------------- recording ----------------
  var REC = { mr: null, stream: null, timer: null };
  function stopRec(discard) {
    clearTimeout(REC.timer);
    if (REC.mr) { var mr = REC.mr; REC.mr = null; mr.__discard = !!discard; try { mr.state !== 'inactive' && mr.stop(); } catch (e) {} }
    if (REC.stream) { REC.stream.getTracks().forEach(function (x) { x.stop(); }); REC.stream = null; }
  }
  function recGo() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { toast(t('noRec')); return; }
    stopSound();
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      if (!ui.edit || ui.edit.type !== 'vo') { stream.getTracks().forEach(function (x) { x.stop(); }); return; }
      var types = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'], mime = '';
      for (var i = 0; i < types.length; i++) if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(types[i])) { mime = types[i]; break; }
      var mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream), parts = [], draft = ui.draft;
      mr.ondataavailable = function (ev) { if (ev.data && ev.data.size) parts.push(ev.data); };
      mr.onstop = function () {
        if (mr.__discard) { render(); return; }
        var blob = new Blob(parts, { type: (mr.mimeType || mime || 'audio/webm').split(';')[0] });
        if (!blob.size || blob.size > LIM.snd) { toast(t(blob.size ? 'storeFull' : 'recEmpty')); render(); return; }
        var id = uid(); busy[id] = 1;
        put('voices', id, blob).then(function () { var old = draft.vo; draft.vo = id; delete busy[id]; if (old && !S.voices.some(function (v) { return v.vo === old; })) del('voices', old).catch(function () {}); toast(t('recorded')); render(); var b = main.querySelector('[data-k="playDraft"]'); if (b) b.focus(); })
          .catch(function () { delete busy[id]; toast(t('storeFull')); render(); });
      };
      REC.mr = mr; REC.stream = stream; mr.start();
      REC.timer = setTimeout(function () { stopRec(false); }, LIM.recSec * 1000);
      render(); var b = main.querySelector('[data-k="recStop"]'); if (b) b.focus();
    }).catch(function () { toast(t('micErr')); });
  }

  // ---------------- actions ----------------
  function evById(id) { return S.events.filter(function (e) { return e.id === id; })[0]; }
  function voById(id) { return S.voices.filter(function (v) { return v.id === id; })[0]; }
  var copy = function (o) { return JSON.parse(JSON.stringify(o)); };
  var A = {
    say: function () { unlockAudio(); sayNow(); },
    unlock: function () { unlockAudio(); },
    stopMsg: function () { stopSound(); drawClock(true); },
    tick: function (el) {
      var k = el.getAttribute('data-v'), d = ymd(new Date()); if (S.ticks.d !== d) S.ticks = { d: d, on: {} };
      if (S.ticks.on[k]) delete S.ticks.on[k]; else S.ticks.on[k] = true; save(); drawClock(true);
    },
    clang: function (el) { S.clang = el.getAttribute('data-v'); save(); render(); },
    stepNext: function () { location.hash = '#setup/' + (ui.step + 1); },
    stepBack: function () { location.hash = '#setup/' + (ui.step - 1); },
    finish: function () {
      var pin = (document.getElementById('f-pin') || {}).value || '';
      if (pin && !pinOk(pin)) { toast(t('pinErr')); document.getElementById('f-pin').focus(); return; }
      var go = function () { S.setup = true; save(); unlockAudio(); try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {} location.hash = ''; render(true); };
      if (pin) setPin(pin).then(go); else go();
    },
    toClock: function () { stopRec(true); stopSound(); ui.unlocked = false; ui.edit = null; ui.draft = null; sweepMedia(); unlockAudio(); location.hash = ''; render(true); },
    evNew: function () {
      if (S.events.length >= LIM.events) { toast(t('evLim', { n: LIM.events })); return; }
      ui.edit = { type: 'ev', id: null }; ui.draft = { id: uid(), text: '', help: '', when: { k: 'none', t: '16:00', p: 'asr', off: 0 }, rep: 'once', date: ymd(new Date()), days: [], ph: null }; render(); focusId('f-tx');
    },
    evEdit: function (el) { var e = evById(el.getAttribute('data-v')); if (!e) return; ui.edit = { type: 'ev', id: e.id }; ui.draft = copy(e); render(); focusId('f-tx'); },
    evDel: function (el) { var e = evById(el.getAttribute('data-v')); if (!e) return; ask(t('evDelQ', { x: e.text }), t('evDel'), function () { S.events = S.events.filter(function (x) { return x !== e; }); save(); sweepMedia(); render(); focusId('ph'); }); },
    phDel: function () { ui.draft.ph = null; render(); focusK('photo'); },
    cancel: function () { var type = ui.edit && ui.edit.type; stopRec(true); stopSound(); ui.edit = null; ui.draft = null; sweepMedia(); render(); focusK(type === 'vo' ? 'voNew' : 'evNew'); },
    voNew: function () {
      if (S.voices.length >= LIM.voices) { toast(t('voLim', { n: LIM.voices })); return; }
      ui.edit = { type: 'vo', id: null }; ui.draft = { id: uid(), label: '', vo: null, when: { k: 'after', t: '16:00', p: 'asr', off: 0 }, days: [] }; render(); focusId('f-lb');
    },
    voEdit: function (el) { var v = voById(el.getAttribute('data-v')); if (!v) return; ui.edit = { type: 'vo', id: v.id }; ui.draft = copy(v); render(); focusId('f-lb'); },
    voDel: function (el) { var v = voById(el.getAttribute('data-v')); if (!v) return; ask(t('evDelQ', { x: v.label || t('recorded') }), t('evDel'), function () { stopSound(); S.voices = S.voices.filter(function (x) { return x !== v; }); save(); sweepMedia(); render(); focusId('ph'); }); },
    playVo: function (el) { var v = voById(el.getAttribute('data-v')); if (v) playClip(v, true).catch(function () {}); },
    playDraft: function () { if (ui.draft && ui.draft.vo) { playClip({ id: 'draft', vo: ui.draft.vo }, true).catch(function () {}); } },
    stopVo: function () { stopSound(); render(); },
    recGo: recGo,
    recStop: function () { stopRec(false); },
    full: function () { try { root.requestFullscreen && root.requestFullscreen().catch(function () {}); } catch (e) {} location.hash = ''; },
    pinDel: function () { S.pin = null; save(); toast(t('pinRemoved')); render(); },
    redo: function () { S.setup = false; save(); location.hash = '#setup/1'; },
    delAll: function () {
      ask(t('delAllQ'), t('yes'), function () {
        stopSound(); try { localStorage.removeItem(KEY); } catch (e) {}
        var done = function () { S = defaults(); S.lang = S.clang = VL; ui.unlocked = false; toast(t('deleted')); location.hash = '#setup/1'; render(true); };
        try { db().then(function (d) { d.close(); }).catch(function () {}).then(function () { dbp = null; var r = indexedDB.deleteDatabase('waqti'); r.onsuccess = done; r.onblocked = function () { toast(t('delBlocked')); }; r.onerror = function () { toast(t('delFail')); }; }); } catch (e) { done(); }
      });
    }
  };
  var focusId = function (id) { setTimeout(function () { var el = document.getElementById(id); if (el) el.focus(); }, 0); };
  var focusK = function (k) { setTimeout(function () { var el = main.querySelector('[data-k="' + k + '"]'); if (el) el.focus(); }, 0); };

  // a tap anywhere on the clock speaks the day and time (and unlocks sound for the family's messages)
  main.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]');
    if (ui.view === 'clock' && !e.target.closest('button,a')) { unlockAudio(); sayNow(); return; }
    if (b && own(A, b.getAttribute('data-a'))) { e.preventDefault(); A[b.getAttribute('data-a')](b); }
  });
  // form fields: settings apply at once; event and voice forms keep a draft until Save
  var DRAFT = { text: 1, help: 1, label: 1, wk: 1, vk: 1, wt: 1, wp: 1, off: 1, rep: 1, date: 1, evday: 1, voday: 1, vall: 1, photo: 1 };
  function onDraft(e, el, f, v) {
    var d = ui.draft, structural = false;
    if (f === 'photo') { if (e.type === 'change') addPhoto(el); return; }
    if (f === 'text') d.text = str(v, LIM.text);
    else if (f === 'help') d.help = str(v, LIM.text);
    else if (f === 'label') d.label = str(v, LIM.label);
    else if (f === 'wk' || f === 'vk') { d.when.k = v; structural = true; }
    else if (f === 'wt') { if (HM.test(v)) d.when.t = v; }
    else if (f === 'wp') d.when.p = PR.indexOf(v) >= 0 ? v : 'asr';
    else if (f === 'off') d.when.off = num(+v, 0, 120, 0);
    else if (f === 'rep') { d.rep = v; structural = true; }
    else if (f === 'date') { if (YMD.test(v)) d.date = v; }
    else if (f === 'evday' || f === 'voday') { var i = +v; d.days = d.days.filter(function (x) { return x !== i; }); if (el.checked) d.days.push(i); d.days.sort(); if (f === 'voday' && !d.days.length) structural = true; }
    else if (f === 'vall') { d.days = el.checked ? [] : [0, 1, 2, 3, 4, 5, 6]; structural = true; }
    if (structural && e.type === 'change') render();
  }
  function onField(e) {
    var el = e.target, f = el.getAttribute && el.getAttribute('data-f'); if (!f) return;
    var v = el.value;
    if (ui.edit && ui.draft && own(DRAFT, f)) { onDraft(e, el, f, v); return; }
    if (e.type === 'input' && ['name', 'pn', 'lat', 'lng'].indexOf(f) < 0) return;
    var redraw = true;
    if (f === 'lang') { S.lang = v; if (S.help === v) S.help = ''; if (ui.view === 'setup') S.clang = v; S.h12 = v !== 'fr'; }
    else if (f === 'help') S.help = own(T, v) && v !== S.lang ? v : '';
    else if (f === 'name') { S.name = str(v, LIM.name); redraw = false; }
    else if (f === 'place') { if (v === 'custom') { var c = coords(); S.place = { c: 'custom', lat: c[0], lng: c[1], n: '' }; } else if (own(PLACE, v)) { S.place = { c: v }; S.method = PLACE[v][3]; } }
    else if (f === 'pn') { S.place.n = str(v, LIM.place); redraw = false; }
    else if (f === 'lat' || f === 'lng') { var x = parseFloat(String(v).replace(',', '.')); if (isFinite(x) && Math.abs(x) <= (f === 'lat' ? 66 : 180)) S.place[f] = x; redraw = e.type === 'change'; }
    else if (f === 'method') { if (own(PT.METHODS, v)) S.method = v; }
    else if (f === 'asr') S.asr = v === '2' ? 2 : 1;
    else if (f === 'hshift') S.hshift = num(+v, -2, 2, 0);
    else if (f === 'ts') S.ts = +v;
    else if (['theme', 'clock', 'digits'].indexOf(f) >= 0) S[f] = v;
    else if (['h12', 'dim', 'still', 'speak', 'pray'].indexOf(f) >= 0) S[f] = el.checked;
    else return;
    FMT = {}; save(); if (redraw) render();
  }
  main.addEventListener('change', onField);
  main.addEventListener('input', onField);
  function addPhoto(el) {
    var file = el.files && el.files[0], d = ui.draft; el.value = '';
    if (!file || !/^image\//.test(file.type) || file.size > LIM.img) { toast(t('photoErr')); return; }
    shrink(file).then(function (b) { var id = uid(); busy[id] = 1; return put('photos', id, b).then(function () { delete busy[id]; d.ph = id; render(); focusK('photo'); }); }).catch(function () { toast(t('photoErr')); });
  }
  main.addEventListener('submit', function (e) {
    var f = e.target.getAttribute('data-form'); if (!f) return; e.preventDefault();
    var err = function (msg, id) { var x = document.getElementById(f === 'pin' || f === 'pinset' ? 'pinErr' : 'formErr'); if (x) x.textContent = msg; if (id) focusId(id); };
    if (f === 'pin') {
      var v = document.getElementById('f-pin-in').value;
      hashPin(v, S.pin.s).then(function (h) { if (h === S.pin.h) { ui.unlocked = true; location.hash = '#family/' + ui.tab; } else { err(t('pinBad')); document.getElementById('f-pin-in').value = ''; focusId('f-pin-in'); } });
      return;
    }
    if (f === 'pinset') { var p = document.getElementById('f-pin').value; if (!pinOk(p)) { err(t('pinErr'), 'f-pin'); return; } setPin(p).then(function () { toast(t('pinSaved')); render(); }); return; }
    var d = ui.draft; if (!d) return;
    if (f === 'ev') {
      d.text = str(document.getElementById('f-tx').value, LIM.text);
      if (!d.text) { err(t('evNeedText'), 'f-tx'); return; }
      if (d.rep === 'weekly' && !d.days.length) d.rep = 'daily';
      var c = cleanEvent(d); if (!c) return;
      var i = S.events.findIndex(function (x) { return x.id === c.id; }); if (i >= 0) S.events[i] = c; else S.events.push(c);
    } else {
      if (!d.vo) { err(t('voNeed'), null); focusK('recGo'); return; }
      d.label = str(document.getElementById('f-lb').value, LIM.label);
      var cv = cleanVoice(d); if (!cv) return;
      var j = S.voices.findIndex(function (x) { return x.id === cv.id; }); if (j >= 0) S.voices[j] = cv; else S.voices.push(cv);
      if (S.played.ids.indexOf(cv.id) >= 0) S.played.ids = S.played.ids.filter(function (x) { return x !== cv.id; });
    }
    var type = ui.edit.type; stopSound(); ui.edit = null; ui.draft = null; save(); sweepMedia(); toast(t('saved')); render(); focusK(type === 'vo' ? 'voNew' : 'evNew');
  });
  document.getElementById('dlgX').addEventListener('click', function () { document.getElementById('dlg').close(); });

  // start
  applyLook(); render(true);
  setInterval(function () { if (ui.view === 'clock') drawClock(); }, 10000);
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(function () {});
})();
