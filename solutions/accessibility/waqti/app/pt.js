/* Waqti prayer times and Hijri date, worked out on this device (no network).
   The sun's position comes from the standard low-precision formulas (US Naval Observatory, accurate to about a minute
   for prayer times until 2100). The methods follow the published angles: Qatar (Fajr 18°, Isha 90 minutes after Maghrib),
   Umm al-Qura, Dubai, Kuwait, Muslim World League and Egypt. Asr: shadow length one (Shafi'i, Maliki, Hanbali) or two (Hanafi).
   Every result is rounded to the nearest minute. Families are told to check with their local mosque. */
(function (G) {
  'use strict';
  var D2R = Math.PI / 180, R2D = 180 / Math.PI;
  var sin = function (d) { return Math.sin(d * D2R); }, cos = function (d) { return Math.cos(d * D2R); }, tan = function (d) { return Math.tan(d * D2R); };
  var asin = function (x) { return Math.asin(x) * R2D; }, acos = function (x) { return Math.acos(x) * R2D; }, atan2 = function (y, x) { return Math.atan2(y, x) * R2D; };
  var fix = function (a, b) { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; };

  // methods: fajr angle, isha angle or minutes after maghrib, and minute adjustments as the authority publishes them
  var METHODS = {
    qatar: { fajr: 18, isha: 0, ishaMin: 90 },
    ummalqura: { fajr: 18.5, isha: 0, ishaMin: 90, ramadanIshaMin: 120 },
    dubai: { fajr: 18.2, isha: 18.2, adj: { sunrise: -3, dhuhr: 3, asr: 3, maghrib: 3 } },
    kuwait: { fajr: 18, isha: 17.5 },
    mwl: { fajr: 18, isha: 17, adj: { dhuhr: 1 } },
    egypt: { fajr: 19.5, isha: 17.5, adj: { dhuhr: 1 } }
  };

  // sun(jd): declination (degrees) and equation of time (hours) for a Julian day
  function sun(jd) {
    var d = jd - 2451545.0;
    var g = fix(357.529 + 0.98560028 * d, 360), q = fix(280.459 + 0.98564736 * d, 360);
    var L = fix(q + 1.915 * sin(g) + 0.020 * sin(2 * g), 360), e = 23.439 - 0.00000036 * d;
    var ra = fix(atan2(cos(e) * sin(L), cos(L)) / 15, 24);
    var eqt = q / 15 - ra; eqt = eqt - 24 * Math.round(eqt / 24);
    return { decl: asin(sin(e) * sin(L)), eqt: eqt };
  }
  function julian(y, m, d) { if (m <= 2) { y -= 1; m += 12; } var A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5; }

  // times(y, m, d, lat, lng, opt): Date objects (absolute instants) for fajr, sunrise, dhuhr, asr, maghrib, isha
  // opt: { method: 'qatar', asr: 1|2, ramadan: bool } (ramadan: this evening is a night of Ramadan, see ramadanNight)
  function times(y, m, d, lat, lng, opt) {
    opt = opt || {};
    var M = METHODS[opt.method] || METHODS.qatar, asrF = opt.asr === 2 ? 2 : 1;
    var jd0 = julian(y, m, d) - lng / 360; // around local midnight
    var noonUT = function (h) { return 12 - lng / 15 - sun(jd0 + h / 24).eqt; };
    // hourAngle(alt, h): hours from noon at which the sun is at altitude alt (h: first guess in UT hours)
    var ha = function (alt, h) { var s = sun(jd0 + h / 24); return acos((sin(alt) - sin(lat) * sin(s.decl)) / (cos(lat) * cos(s.decl))) / 15; };
    var asrAlt = function (h) { var s = sun(jd0 + h / 24); return R2D * Math.atan(1 / (asrF + tan(Math.abs(lat - s.decl)))); };
    // two passes: guess, then refine with the sun's position at the guessed time
    var n0 = 12 - lng / 15, t = { fajr: n0 - 7, sunrise: n0 - 6, dhuhr: n0, asr: n0 + 3, maghrib: n0 + 6, isha: n0 + 7.5 }, i, z = {};
    for (i = 0; i < 3; i++) {
      z.dhuhr = noonUT(t.dhuhr);
      z.fajr = noonUT(t.fajr) - ha(-M.fajr, t.fajr);
      z.sunrise = noonUT(t.sunrise) - ha(-0.833, t.sunrise);
      z.asr = noonUT(t.asr) + ha(asrAlt(t.asr), t.asr);
      z.maghrib = noonUT(t.maghrib) + ha(-0.833, t.maghrib);
      z.isha = M.isha ? noonUT(t.isha) + ha(-M.isha, t.isha) : NaN;
      t = { fajr: z.fajr, sunrise: z.sunrise, dhuhr: z.dhuhr, asr: z.asr, maghrib: z.maghrib, isha: z.isha };
      // first guesses must stay numbers for the next pass
      ['fajr', 'isha'].forEach(function (k) { if (!isFinite(t[k])) t[k] = k === 'fajr' ? z.sunrise - 1.5 : z.maghrib + 1.5; });
    }
    // Isha as minutes after Maghrib (Qatar, Umm al-Qura; 120 minutes in Ramadan for Umm al-Qura)
    if (!M.isha) z.isha = z.maghrib + ((opt.ramadan && M.ramadanIshaMin) || M.ishaMin) / 60;
    // far from the equator the sun may not go low enough: never earlier than the middle of the night (as adhan-js does)
    var night = 24 - (z.maghrib - z.sunrise);
    if (!isFinite(z.fajr) || z.fajr < z.sunrise - night / 2) z.fajr = z.sunrise - night / 2;
    if (M.isha && (!isFinite(z.isha) || z.isha > z.maghrib + night / 2)) z.isha = z.maghrib + night / 2;
    var adj = M.adj || {}, base = Date.UTC(y, m - 1, d), out = {};
    ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach(function (k) {
      var min = z[k] * 60 + (adj[k] || 0);
      if (!isFinite(min)) { out[k] = null; return; }
      // round to the nearest minute
      out[k] = new Date(base + Math.round(min) * 60000);
    });
    return out;
  }

  // ---- Hijri date ----
  // hijri(date, shift): { d, m (1-12), y } by the Umm al-Qura calendar when the browser has it, else the tabular calendar.
  // shift: whole days the family adds or takes away to match the local moon sighting.
  var IFMT = null;
  try {
    IFMT = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });
    var r0 = IFMT.resolvedOptions(); if (!/islamic/.test(r0.calendar || '')) IFMT = null;
  } catch (e) { IFMT = null; }
  function tabular(jd) {
    // the arithmetical (Kuwaiti) Islamic calendar
    var l = Math.floor(jd + 0.5) - 1948440 + 10632, n = Math.floor((l - 1) / 10631);
    l = l - 10631 * n + 354;
    var j = Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) + Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
    l = l - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
    var m = Math.floor((24 * l) / 709), d = l - Math.floor((709 * m) / 24), y = 30 * n + j - 30;
    return { d: d, m: m, y: y };
  }
  function hijri(date, shift) {
    var y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate() + (shift || 0);
    var u = new Date(Date.UTC(y, m - 1, d, 12));
    if (IFMT) {
      try {
        var p = {}; IFMT.formatToParts(u).forEach(function (x) { p[x.type] = x.value; });
        var o = { d: +p.day, m: +p.month, y: parseInt(p.year || p.relatedYear, 10) };
        if (o.d >= 1 && o.d <= 30 && o.m >= 1 && o.m <= 12 && o.y > 1300) return o;
      } catch (e) {}
    }
    return tabular(julian(u.getUTCFullYear(), u.getUTCMonth() + 1, u.getUTCDate()));
  }

  // ramadanNight(date, shift): true when the night that starts at Maghrib on this civil day is a night of Ramadan.
  // The Hijri day begins at Maghrib, so this night belongs to the next day's Hijri date: the eve of 1 Ramadan is the
  // first night of Ramadan (Taraweeh starts), and the eve of 1 Shawwal (Eid) is not.
  function ramadanNight(date, shift) {
    return hijri(new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1, 12), shift).m === 9;
  }

  G.WaqtiPT = { times: times, hijri: hijri, ramadanNight: ramadanNight, METHODS: METHODS, hasUmmAlQura: !!IFMT, _tabular: tabular, _julian: julian };
})(typeof self !== 'undefined' ? self : globalThis);
