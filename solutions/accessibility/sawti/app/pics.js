/* Sawti pictograms. Original, simple drawings made for Sawti and Jadwali by Auress Labs (64 x 64, thick outline,
   soft fills). No third-party symbol set is used. Each entry is the SVG body only; words live in words.js. */
(function () {
  'use strict';
  var Y = '#F6D77A', B = '#A9C6E8', W = '#FFFFFF', G = '#9FCFB2', R = '#EC9C86', S = '#F3D3C2', K = '#2F3238', T = '#F3E2B5', BL = '#7FB8E6', GR = '#C3CBD3';
  var RD = '#E0585B', OR = '#F5A142', PU = '#C9B6EC', BR = '#B07A4A', DG = '#6DB37F', HJ = '#8E7CC3';
  var dot = function (x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + (r || 2.6) + '" fill="' + K + '" stroke="none"/>'; };
  var eyes = dot(23, 27) + dot(41, 27);
  var face = function (fill, inner) { return '<circle cx="32" cy="32" r="26" fill="' + fill + '"/>' + inner; };
  var q = function (x, y, k) { // a question mark centred on x, y
    k = k || 1; return '<path d="M' + (x - 6 * k) + ' ' + (y - 6 * k) + 'a' + 6 * k + ' ' + 6 * k + ' 0 1 1 ' + 9 * k + ' 5.2c-2 1.2-3 2.8-3 4.8v2" stroke-width="' + 3.5 * k + '"/>' + dot(x, y + 11 * k, 2.2 * k);
  };
  // people: a body and a face; "top" is drawn over the head (scarf, ghutra, hair)
  var body = function (x, k, fill) { return '<path d="M' + (x - 15 * k) + ' 58v' + (-12 * k) + 'a' + 15 * k + ' ' + 15 * k + ' 0 0 1 ' + 30 * k + ' 0v' + 12 * k + 'z" fill="' + fill + '"/>'; };
  var head = function (x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + S + '"/>' + dot(x - r * 0.38, y - r * 0.05, r * 0.13) + dot(x + r * 0.38, y - r * 0.05, r * 0.13); };
  var scarf = function (x, y, r, fill) { return '<path d="M' + (x - r - 4) + ' ' + (y + 1) + 'a' + (r + 4) + ' ' + (r + 4) + ' 0 0 1 ' + (2 * r + 8) + ' 0v' + (r * 0.9) + 'c0 ' + r * 0.5 + '-' + (r * 0.6) + ' ' + r + ' -' + (r + 4) + ' ' + r + 's-' + (r + 4) + ' -' + r * 0.5 + ' -' + (r + 4) + ' -' + r + 'z" fill="' + fill + '"/>'; };
  var ghutra = function (x, y, r) { return '<path d="M' + (x - r - 3) + ' ' + (y + 2) + 'c0-' + (r + 4) + ' ' + (r * 0.5) + ' -' + (r + 6) + ' ' + (r + 3) + ' -' + (r + 6) + 's' + (r + 3) + ' 2 ' + (r + 3) + ' ' + (r + 6) + 'l3 ' + (r + 6) + 'H' + (x - r - 6) + 'z" fill="' + W + '"/>'; };
  var agal = function (x, y, r) { return '<path d="M' + (x - r) + ' ' + (y - r * 0.55) + 'c' + r * 0.6 + ' -' + r * 0.35 + ' ' + r * 1.4 + ' -' + r * 0.35 + ' ' + 2 * r + ' 0" stroke-width="3.5"/>'; };
  var mum = function (x, k, fill) { var y = 58 - 12 * k - 15 * k - 12 * k, r = 8 * k; return body(x, k, fill || HJ) + scarf(x, y, r, fill || HJ) + head(x, y, r); };
  var dad = function (x, k) { var y = 58 - 12 * k - 15 * k - 12 * k, r = 8 * k; return body(x, k, W) + ghutra(x, y, r) + head(x, y + 1, r * 0.92) + agal(x, y + 1, r); };
  var boy = function (x, k, fill) { var y = 58 - 12 * k - 15 * k - 11 * k, r = 8.5 * k; return body(x, k, fill) + head(x, y, r) + '<path d="M' + (x - r) + ' ' + (y - 1) + 'a' + r + ' ' + r + ' 0 0 1 ' + 2 * r + ' 0c-' + r * 0.7 + ' -' + r * 0.4 + ' -' + r * 1.3 + ' -' + r * 0.4 + ' -' + 2 * r + ' 0z" fill="' + K + '"/>'; };
  var girl = function (x, k, fill) { var y = 58 - 12 * k - 15 * k - 11 * k, r = 8.5 * k; return body(x, k, fill) + '<circle cx="' + (x - r - 2) + '" cy="' + (y - 2) + '" r="' + r * 0.45 + '" fill="' + BR + '"/><circle cx="' + (x + r + 2) + '" cy="' + (y - 2) + '" r="' + r * 0.45 + '" fill="' + BR + '"/>' + head(x, y, r) + '<path d="M' + (x - r) + ' ' + (y - 1) + 'a' + r + ' ' + r + ' 0 0 1 ' + 2 * r + ' 0c-' + r * 0.7 + ' -' + r * 0.5 + ' -' + r * 1.3 + ' -' + r * 0.5 + ' -' + 2 * r + ' 0z" fill="' + BR + '"/>'; };
  var hand = '<path d="M20 36V17a3 3 0 0 1 6 0v13V11a3 3 0 0 1 6 0v19V13a3 3 0 0 1 6 0v17V19a3 3 0 0 1 6 0v20c0 11-6 19-14 19h-2c-6 0-10-4-13-9l-7-10c-2-3 2-6 5-3z" fill="' + S + '"/>';
  var flat = '<path d="M6 42h18l16-5c5-1 7 5 2 7l-12 6c-3 2-7 3-11 3H6z" fill="' + S + '"/><path d="M24 42l9-3"/>';
  var heart = function (x, y, k, fill) { return '<path transform="translate(' + x + ' ' + y + ') scale(' + k + ')" d="M0 13S-12 6-12-2a6 6 0 0 1 12-1.5A6 6 0 0 1 12-2C12 6 0 13 0 13z" fill="' + fill + '" stroke-width="' + (3 / k) + '"/>'; };
  var torso = '<path d="M18 8c4 3 24 3 28 0l4 50H14z" fill="' + S + '"/>';
  var mark = function (x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="7" fill="' + RD + '" stroke="' + RD + '"/><circle cx="' + x + '" cy="' + y + '" r="12" stroke="' + RD + '" stroke-width="2.5"/>'; };

  var P = {
    // ---------- core words ----------
    i: boy(26, 1, Y) + '<path d="M62 40H46M52 34l-6 6 6 6" stroke="' + K + '"/>',
    you: '<path d="M4 40h16M14 34l6 6-6 6"/>' + boy(40, 1, BL),
    want: flat + '<path d="M38 6v20M30 18l8 8 8-8" stroke-width="3.5"/><circle cx="16" cy="18" r="8" fill="' + Y + '"/>',
    like: heart(32, 30, 2, R),
    go: '<path d="M6 25h28V13l24 19-24 19V39H6z" fill="' + G + '"/>',
    stop: '<path d="M22 5h20l17 17v20L42 59H22L5 42V22z" fill="' + RD + '"/><rect x="15" y="28" width="34" height="8" rx="2" fill="' + W + '"/>',
    more: '<circle cx="21" cy="41" r="13" fill="' + Y + '"/><circle cx="45" cy="45" r="10" fill="' + Y + '"/><path d="M45 9v22M34 20h22" stroke-width="5"/>',
    finished: '<path d="M14 60V6"/><path d="M14 8h40v28H14z" fill="' + W + '"/><path d="M14 8h10v7H14zM34 8h10v7H34zM24 15h10v7H24zM44 15h10v7H44zM14 22h10v7H14zM34 22h10v7H34zM24 29h10v7H24zM44 29h10v7H44z" fill="' + K + '" stroke="none"/>',
    yes: '<circle cx="32" cy="32" r="26" fill="' + G + '"/><path d="M19 33l9 9 18-19" stroke-width="5"/>',
    no: '<circle cx="32" cy="32" r="26" fill="' + R + '"/><path d="M21 21l22 22M43 21L21 43" stroke-width="5"/>',
    look: '<path d="M4 32c9-13 47-13 56 0-9 13-47 13-56 0z" fill="' + W + '"/><circle cx="32" cy="32" r="10" fill="' + BL + '"/>' + dot(32, 32, 4.5) + '<path d="M22 12l-3-6M32 10V4M42 12l3-6M22 52l-3 6M32 54v6M42 52l3 6"/>',
    come: hand + '<path d="M10 14c-6 6-6 14 0 20M10 34l-1-8M10 34l7-3" stroke="' + K + '"/>',
    give: flat + '<rect x="24" y="22" width="16" height="14" rx="2" fill="' + Y + '"/><path d="M44 18h14M52 12l6 6-6 6" stroke-width="3.5"/>',
    open: '<path d="M14 58V6h36v52"/><path d="M14 6l22 6v52l-22-6z" fill="' + B + '"/>' + dot(31, 36, 2.6) + '<path d="M6 58h52"/>',
    good: '<path d="M10 30h10v26H10z" fill="' + B + '"/><path d="M20 32l10-20c3-4 9-2 8 4l-3 10h15a5 5 0 0 1 5 6l-4 18a6 6 0 0 1-6 6H20z" fill="' + S + '"/>',
    bad: '<path d="M10 34h10V8H10z" fill="' + B + '"/><path d="M20 32l10 20c3 4 9 2 8-4l-3-10h15a5 5 0 0 0 5-6l-4-18a6 6 0 0 0-6-6H20z" fill="' + S + '"/>',
    big: '<circle cx="28" cy="36" r="20" fill="' + Y + '"/><circle cx="55" cy="51" r="4" fill="' + Y + '"/><path d="M48 6h10v10M58 6L46 18"/>',
    small: '<circle cx="18" cy="38" r="17" fill="' + GR + '"/><circle cx="48" cy="46" r="6" fill="' + Y + '"/><path d="M40 10l8 8M48 10v8h-8"/>',
    hot: '<rect x="20" y="6" width="12" height="38" rx="6" fill="' + W + '"/><circle cx="26" cy="48" r="10" fill="' + RD + '"/><path d="M26 44V18" stroke="' + RD + '" stroke-width="5"/><path d="M42 18c4 4-4 8 0 12s-4 8 0 12M52 14c4 4-4 8 0 12s-4 8 0 12"/>',
    cold: '<path d="M32 4v56M8 18l48 28M8 46l48-28" stroke="' + BL + '" stroke-width="5"/><path d="M26 8l6 6 6-6M26 56l6-6 6 6M8 26l8-2-2-8M56 38l-8 2 2 8M8 38l8 2-2 8M56 26l-8-2 2-8" stroke="' + BL + '" stroke-width="3"/>',
    what: '<path d="M6 12a6 6 0 0 1 6-6h40a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6H26l-12 12V46h-2a6 6 0 0 1-6-6z" fill="' + PU + '"/>' + q(32, 20, 1.1),
    where: '<path d="M24 60S6 40 6 24a18 18 0 0 1 36 0c0 16-18 36-18 36z" fill="' + R + '"/><circle cx="24" cy="24" r="7" fill="' + W + '"/>' + q(51, 22, 1),
    who: '<circle cx="24" cy="22" r="11" fill="' + GR + '"/><path d="M4 58c0-14 9-22 20-22s20 8 20 22z" fill="' + GR + '"/>' + q(51, 22, 1),
    here: '<ellipse cx="32" cy="52" rx="22" ry="7" fill="' + Y + '"/><path d="M32 6v32M21 27l11 11 11-11" stroke-width="4"/>',
    hello: hand + '<path d="M12 10c-6 4-8 10-6 16M50 6c6 3 9 8 9 14" stroke="' + K + '"/>',
    bye: hand + '<path d="M48 50h12M54 44l6 6-6 6M12 10c-6 4-8 10-6 16" stroke="' + K + '"/>',
    thanks: heart(30, 26, 1.9, R) + '<path d="M38 60c-4-8 0-14 6-16l10-4c4-1 6 4 2 6l-6 3" fill="' + S + '"/>',
    please: '<path d="M31 58V16c0-6-8-6-8 0v20l-8 12 6 10z" fill="' + S + '"/><path d="M33 58V16c0-6 8-6 8 0v20l8 12-6 10z" fill="' + S + '"/>',
    sorry: face(Y, eyes + '<path d="M17 20l9 3M47 20l-9 3M24 45c5-4 11-4 16 0"/>') + heart(50, 50, .8, R),
    // ---------- people ----------
    mum: mum(32, 1),
    dad: dad(32, 1),
    brother: boy(32, .9, BL),
    sister: girl(32, .9, R),
    grandma: mum(28, 1, GR) + '<path d="M50 24v34M50 24c0-6 8-6 8 0"/>',
    grandpa: dad(28, 1) + '<path d="M50 24v34M50 24c0-6 8-6 8 0"/>',
    teacher: '<rect x="30" y="6" width="30" height="22" rx="2" fill="' + DG + '"/><path d="M36 14h10M36 20h16" stroke="' + W + '"/>' + mum(20, .85, BL),
    friend: boy(18, .75, BL) + girl(46, .75, Y),
    baby: '<circle cx="32" cy="20" r="11" fill="' + S + '"/>' + dot(28, 20, 1.6) + dot(36, 20, 1.6) + '<path d="M18 36c0-6 6-8 14-8s14 2 14 8v14c0 6-6 9-14 9s-14-3-14-9z" fill="' + B + '"/><path d="M26 38h12"/>',
    doctor: '<rect x="10" y="12" width="44" height="44" rx="4" fill="' + W + '"/><path d="M27 22h10v9h9v10h-9v9H27v-9h-9V31h9z" fill="' + R + '"/>',
    // ---------- food ----------
    eat: '<circle cx="32" cy="34" r="19" fill="' + W + '"/><circle cx="32" cy="34" r="11" fill="' + T + '"/><path d="M6 12v12a4 4 0 0 0 8 0V12M10 12v44"/><path d="M57 12c-5 0-6 7-6 14h6v30"/>',
    drink: '<path d="M15 10h34l-5 46H20z" fill="' + W + '"/><path d="M18 28h28l-3 28H21z" fill="' + BL + '"/>',
    water: '<path d="M26 4h12v7l5 7v38a4 4 0 0 1-4 4H25a4 4 0 0 1-4-4V18l5-7z" fill="' + B + '"/><path d="M21 28h22v14H21z" fill="' + W + '"/><path d="M32 30s-4 4-4 7a4 4 0 0 0 8 0c0-3-4-7-4-7z" fill="' + BL + '" stroke-width="2"/>',
    milk: '<path d="M18 22l6-14h16l6 14v36H18z" fill="' + W + '"/><path d="M18 22h28M24 8l-2 14"/><path d="M18 34h28v12H18z" fill="' + BL + '"/>',
    juice: '<path d="M14 18h30l-4 40H18z" fill="' + W + '"/><path d="M16 30h26l-3 28H19z" fill="' + OR + '"/><path d="M34 30l10-26h8"/>',
    tea: '<path d="M12 26h34v14a14 14 0 0 1-14 14h-6a14 14 0 0 1-14-14z" fill="' + W + '"/><path d="M16 30h26v8a10 10 0 0 1-10 10h-6a10 10 0 0 1-10-10z" fill="' + BR + '" stroke="none"/><path d="M46 30h4a6 6 0 0 1 0 12h-5M6 58h46M22 6c-3 4 3 8 0 12M32 6c-3 4 3 8 0 12"/>',
    rice: '<path d="M12 30c2-10 10-16 20-16s18 6 20 16z" fill="' + W + '"/><path d="M6 30h52a26 26 0 0 1-52 0z" fill="' + B + '"/><path d="M24 22l2 1M32 19l2 1M40 22l2 1M30 26l2 1" stroke-width="2.5"/>',
    bread: '<ellipse cx="32" cy="34" rx="27" ry="20" fill="' + T + '"/><path d="M20 28l3 2M34 24l3 2M42 36l3 2M26 40l3 2M38 44l3 2" stroke-width="2.5"/>',
    chicken: '<path d="M40 8c10 0 17 8 17 17s-7 16-16 16c-3 0-5-1-7-2l-9 9c2 3 1 7-2 8s-6-1-6-4c-3 0-5-3-4-6s5-4 8-2l9-9c-1-2-2-4-2-7C28 17 30 8 40 8z" fill="' + OR + '"/>',
    fish: '<path d="M4 32c10-14 30-16 40 0-10 16-30 14-40 0z" fill="' + BL + '"/><path d="M44 32l14-12v24z" fill="' + BL + '"/>' + dot(16, 30, 2.6) + '<path d="M28 24c3 5 3 11 0 16"/>',
    egg: '<path d="M10 34c-4-14 8-24 20-22 8-8 26-2 24 12 8 8 2 24-12 24-6 6-20 6-24-2-6 0-10-6-8-12z" fill="' + W + '"/><circle cx="32" cy="34" r="10" fill="' + Y + '"/>',
    cheese: '<path d="M6 46V30L44 12l14 18v16z" fill="' + Y + '"/><path d="M6 30h52"/><circle cx="20" cy="38" r="3" fill="' + T + '"/><circle cx="36" cy="40" r="4" fill="' + T + '"/><circle cx="48" cy="36" r="2.5" fill="' + T + '"/>',
    dates: '<ellipse cx="20" cy="40" rx="9" ry="15" fill="' + BR + '" transform="rotate(-25 20 40)"/><ellipse cx="44" cy="40" rx="9" ry="15" fill="' + BR + '" transform="rotate(25 44 40)"/><ellipse cx="32" cy="24" rx="9" ry="15" fill="' + BR + '"/>',
    sweets: '<circle cx="32" cy="32" r="13" fill="' + R + '"/><path d="M19 32L6 22v20zM45 32l13-10v20z" fill="' + Y + '"/><path d="M26 26c4 2 8 8 12 12"/>',
    icecream: '<path d="M20 34h24L32 60z" fill="' + T + '"/><path d="M24 40l12 8M28 50l6-6"/><circle cx="26" cy="26" r="9" fill="' + R + '"/><circle cx="38" cy="26" r="9" fill="' + W + '"/><circle cx="32" cy="14" r="9" fill="' + B + '"/>',
    apple: '<path d="M32 19c-6-4-20-4-20 12 0 14 10 24 16 24 2 0 3-1 4-1s2 1 4 1c6 0 16-10 16-24 0-16-14-16-20-12z" fill="' + R + '"/><path d="M32 19c0-6 2-9 6-11"/><path d="M34 14c4-5 10-4 12-3-3 4-8 5-12 3z" fill="' + G + '"/>',
    banana: '<path d="M10 16c-2 22 14 40 40 38 6 0 8-6 2-7-20-1-32-14-34-31-1-4-8-4-8 0z" fill="' + Y + '"/><path d="M10 16l-2-6"/>',
    orange: '<circle cx="32" cy="36" r="21" fill="' + OR + '"/><path d="M32 15c0-4 2-7 5-8"/><path d="M33 12c4-5 11-4 13-2-3 4-9 5-13 2z" fill="' + G + '"/>' + dot(26, 30, 1.2) + dot(38, 40, 1.2) + dot(30, 46, 1.2),
    grapes: '<path d="M32 12V5M32 9c4-4 10-4 14-2"/><g fill="' + PU + '"><circle cx="22" cy="20" r="7"/><circle cx="36" cy="20" r="7"/><circle cx="29" cy="31" r="7"/><circle cx="43" cy="31" r="7"/><circle cx="15" cy="31" r="7"/><circle cx="22" cy="42" r="7"/><circle cx="36" cy="42" r="7"/><circle cx="29" cy="53" r="7"/></g>',
    watermelon: '<path d="M4 22h56a28 28 0 0 1-56 0z" fill="' + DG + '"/><path d="M10 22h44a22 22 0 0 1-44 0z" fill="' + RD + '"/>' + dot(24, 30, 2) + dot(32, 36, 2) + dot(40, 30, 2) + dot(32, 28, 2),
    hungry: '<circle cx="32" cy="34" r="19" fill="' + W + '"/><circle cx="32" cy="34" r="11" fill="' + T + '"/><path d="M6 12v12a4 4 0 0 0 8 0V12M10 12v44"/><path d="M57 12c-5 0-6 7-6 14h6v30"/>',
    thirsty: '<path d="M15 10h34l-5 46H20z" fill="' + W + '"/><path d="M18 28h28l-3 28H21z" fill="' + BL + '"/>',
    // ---------- feelings ----------
    happy: face(Y, eyes + '<path d="M20 38c6 9 18 9 24 0"/>'),
    sad: face(Y, eyes + '<path d="M18 21l8-3M46 21l-8-3M22 47c6-7 14-7 20 0"/><path d="M23 33c-2 3-3 5-1 7 3 0 3-3 1-7z" fill="' + BL + '" stroke-width="1.5"/>'),
    angry: face(R, eyes + '<path d="M17 19l11 5M47 19l-11 5M22 47c6-5 14-5 20 0"/>'),
    scared: face(Y, '<circle cx="23" cy="27" r="6" fill="' + W + '"/><circle cx="41" cy="27" r="6" fill="' + W + '"/>' + dot(23, 28, 2.4) + dot(41, 28, 2.4) + '<path d="M17 16l9-2M47 16l-9-2"/><ellipse cx="32" cy="45" rx="5" ry="6" fill="' + K + '"/>'),
    tired: face(Y, '<path d="M18 29c3 3 7 3 10 0M36 29c3 3 7 3 10 0M27 44h10"/><path d="M48 4h7l-7 7h7" stroke-width="2.5"/>'),
    calm: face(G, '<path d="M18 29c3-3 7-3 10 0M36 29c3-3 7-3 10 0M25 41c4 4 10 4 14 0"/>'),
    sick: face(G, '<path d="M18 27h10M36 27h10M24 44c5-3 11-3 16 0"/><path d="M38 44l20-12" stroke-width="5" stroke="' + K + '"/><path d="M38 44l20-12" stroke-width="2" stroke="' + RD + '"/>'),
    bored: face(Y, '<path d="M17 27h12M35 27h12"/>' + dot(23, 30, 2.4) + dot(41, 30, 2.4) + '<path d="M24 44h16"/>'),
    love: heart(24, 26, 1.4, R) + heart(42, 38, 1.4, RD),
    hurt: face(Y, eyes + '<path d="M22 46c6-5 14-5 20 0"/><rect x="34" y="34" width="20" height="8" rx="3" fill="' + S + '" transform="rotate(-30 44 38)"/>'),
    help: '<path d="M20 36V17a3 3 0 0 1 6 0v13V11a3 3 0 0 1 6 0v19V13a3 3 0 0 1 6 0v17V19a3 3 0 0 1 6 0v20c0 11-6 19-14 19h-2c-6 0-10-4-13-9l-7-10c-2-3 2-6 5-3z" fill="' + S + '"/>',
    break: '<circle cx="32" cy="32" r="25" fill="' + B + '"/><rect x="23" y="20" width="6" height="24" rx="2" fill="' + W + '"/><rect x="35" y="20" width="6" height="24" rx="2" fill="' + W + '"/>',
    loud: '<path d="M7 24h10l14-12v40L17 40H7z" fill="' + GR + '"/><path d="M39 23c4 4 4 14 0 18M45 17c8 8 8 22 0 30M51 11c11 12 11 30 0 42"/>',
    hug: '<path d="M32 54S8 40 8 23a12 12 0 0 1 24-3 12 12 0 0 1 24 3c0 17-24 31-24 31z" fill="' + R + '"/>',
    // ---------- body and pain ----------
    head: '<circle cx="30" cy="34" r="22" fill="' + S + '"/><path d="M8 32c0-14 10-24 22-24s22 10 22 24c-6-8-14-10-22-10S14 24 8 32z" fill="' + K + '"/>' + dot(22, 38) + dot(38, 38) + '<path d="M24 47c4 3 8 3 12 0"/>' + mark(52, 12),
    eye: '<path d="M4 34c9-14 47-14 56 0-9 14-47 14-56 0z" fill="' + W + '"/><circle cx="32" cy="34" r="11" fill="' + BL + '"/>' + dot(32, 34, 5) + '<path d="M14 24l-4-6M24 20l-2-7M40 20l2-7M50 24l4-6"/>',
    ear: '<path d="M26 54c-6-4-10-10-10-22 0-14 8-24 20-24s16 8 16 18c0 9-7 12-9 16s-2 12-9 12c-4 0-6-2-8 0z" fill="' + S + '"/><path d="M28 34c0-8 3-12 8-12s7 4 7 8-4 6-6 6"/>',
    mouth: '<path d="M6 32c8-9 17-11 26-6 9-5 18-3 26 6-8 11-17 15-26 15S14 43 6 32z" fill="' + R + '"/><path d="M6 32c13 4 39 4 52 0"/>',
    tooth: '<path d="M16 14c5-5 11-1 16-1s11-4 16 1c4 5 2 13 0 19-2 6-2 20-7 20s-4-12-9-12-4 12-9 12-5-14-7-20c-2-6-4-14 0-19z" fill="' + W + '"/>',
    throat: '<circle cx="32" cy="20" r="15" fill="' + S + '"/>' + dot(26, 18) + dot(38, 18) + '<path d="M24 34v24h16V34" fill="' + S + '"/>' + mark(32, 46),
    tummy: torso + '<path d="M18 8c4 3 24 3 28 0" />' + dot(32, 36, 1.8) + mark(32, 38),
    back: torso + '<path d="M32 12v42" stroke-dasharray="3 4"/>' + mark(32, 34),
    arm: '<path d="M6 46h22l10-24a5 5 0 0 1 9 4l-8 26c-1 3-4 5-7 5H6z" fill="' + S + '"/><circle cx="45" cy="16" r="8" fill="' + S + '"/>',
    hand: '<path d="M20 36V17a3 3 0 0 1 6 0v13V11a3 3 0 0 1 6 0v19V13a3 3 0 0 1 6 0v17V19a3 3 0 0 1 6 0v20c0 11-6 19-14 19h-2c-6 0-10-4-13-9l-7-10c-2-3 2-6 5-3z" fill="' + S + '"/>',
    leg: '<path d="M22 4h16l-2 30 2 16h14a5 5 0 0 1 0 10H24l2-26z" fill="' + S + '"/>',
    foot: '<path d="M22 60c-8 0-10-10-8-22s6-18 12-18 10 6 10 16-4 24-14 24z" fill="' + S + '"/><circle cx="24" cy="10" r="4" fill="' + S + '"/><circle cx="34" cy="10" r="3.4" fill="' + S + '"/><circle cx="42" cy="14" r="3" fill="' + S + '"/><circle cx="47" cy="20" r="2.6" fill="' + S + '"/><circle cx="16" cy="12" r="2.6" fill="' + S + '"/>',
    itchy: '<path d="M6 46h22l10-24a5 5 0 0 1 9 4l-8 26c-1 3-4 5-7 5H6z" fill="' + S + '"/><path d="M12 30l6-8M20 32l6-8M28 30l4-6" stroke="' + RD + '"/>',
    medicine: '<path d="M10 42l18-18a10 10 0 0 1 14 14L24 56a10 10 0 0 1-14-14z" fill="' + W + '"/><path d="M19 33l14 14" /><path d="M10 42l9-9 14 14-9 9a10 10 0 0 1-14-14z" fill="' + R + '"/><circle cx="48" cy="16" r="9" fill="' + B + '"/><path d="M42 22l12-12"/>',
    // ---------- places ----------
    home: '<path d="M14 28v28h36V28" fill="' + T + '"/><path d="M8 31L32 11l24 20"/><rect x="27" y="40" width="10" height="16" fill="' + R + '"/><rect x="18" y="33" width="7" height="7" fill="' + W + '"/><rect x="39" y="33" width="7" height="7" fill="' + W + '"/>',
    school: '<path d="M11 26h42v30H11z" fill="' + T + '"/><path d="M6 28L32 11l26 17"/><path d="M32 11V4h8v4h-8"/><rect x="27" y="41" width="10" height="15" fill="' + B + '"/><rect x="16" y="32" width="8" height="8" fill="' + W + '"/><rect x="40" y="32" width="8" height="8" fill="' + W + '"/>',
    park: '<circle cx="50" cy="13" r="6" fill="' + Y + '"/><path d="M24 57V40M24 46l-6-5M24 44l6-5"/><circle cx="24" cy="27" r="15" fill="' + G + '"/><path d="M5 57h54"/><path d="M42 57V45h12v12" fill="' + W + '"/>',
    mall: '<path d="M6 58V20h52v38z" fill="' + GR + '"/><path d="M4 20l6-12h44l6 12z" fill="' + B + '"/><path d="M24 34h16v24H24z" fill="' + W + '"/><path d="M32 34v24"/><path d="M8 28h10v8H8zM46 28h10v8H46z" fill="' + W + '"/>',
    shop: '<path d="M4 10h8l6 30h32l5-22H15" fill="none"/><path d="M15 18h40l-5 22H19z" fill="' + T + '"/><circle cx="22" cy="51" r="5" fill="' + W + '"/><circle cx="46" cy="51" r="5" fill="' + W + '"/>',
    mosque: '<path d="M14 58V36a18 18 0 0 1 36 0v22z" fill="' + G + '"/><path d="M32 18v-6"/><path d="M29 7a4 4 0 1 0 5 5 3.5 3.5 0 0 1-5-5z" fill="' + Y + '" stroke-width="2"/><path d="M27 58V46a5 5 0 0 1 10 0v12" fill="' + W + '"/><path d="M52 58V22h8v36z" fill="' + W + '"/><path d="M50 22l6-10 6 10" fill="' + G + '"/><path d="M4 58h58"/>',
    hospital: '<path d="M8 58V14h48v44z" fill="' + W + '"/><path d="M27 20h10v8h8v10h-8v8H27v-8h-8V28h8z" fill="' + RD + '"/><path d="M26 58v-8h12v8"/>',
    beach: '<circle cx="50" cy="13" r="7" fill="' + Y + '"/><path d="M4 46c6-4 10-4 14 0s8 4 14 0 10-4 14 0 8 4 14 0" stroke="' + BL + '"/><path d="M4 56c6-4 10-4 14 0s8 4 14 0 10-4 14 0 8 4 14 0" stroke="' + BL + '"/><path d="M22 40V14"/><path d="M6 20a16 10 0 0 1 32 0z" fill="' + R + '"/>',
    outside: '<path d="M8 58V8h24v50" fill="' + T + '"/><path d="M8 8l14 6v50l-14-6z" fill="' + B + '"/><path d="M36 32h22M50 24l8 8-8 8" stroke-width="3.5"/><circle cx="52" cy="10" r="5" fill="' + Y + '"/>',
    restaurant: '<path d="M8 46a24 24 0 0 1 48 0z" fill="' + GR + '"/><path d="M4 46h56v6H4z" fill="' + W + '"/><circle cx="32" cy="18" r="3" fill="' + K + '"/>',
    car: '<path d="M6 44v-8l6-3 7-12h24l9 12 6 3v8z" fill="' + BL + '"/><path d="M22 25h8v8H15zM34 25h7l5 8H34z" fill="' + W + '"/><circle cx="18" cy="46" r="6" fill="' + K + '"/><circle cx="46" cy="46" r="6" fill="' + K + '"/>',
    bus: '<rect x="8" y="10" width="48" height="38" rx="6" fill="' + Y + '"/><rect x="13" y="16" width="38" height="14" rx="2" fill="' + W + '"/><path d="M32 16v14M13 40h6M45 40h6"/><circle cx="19" cy="51" r="5" fill="' + K + '"/><circle cx="45" cy="51" r="5" fill="' + K + '"/>',
    // ---------- school ----------
    book: '<path d="M32 17c-7-4-17-5-25-4v38c8-1 18 0 25 4 7-4 17-5 25-4V13c-8-1-18 0-25 4z" fill="' + W + '"/><path d="M32 17v38M13 22h12M13 29h12M13 36h12M39 22h12M39 29h12M39 36h12"/>',
    pencil: '<path d="M10 54l4-14L44 10l10 10-30 30z" fill="' + Y + '"/><path d="M38 16l10 10M14 40l10 10"/><path d="M10 54l2-7 5 5z" fill="' + K + '"/>',
    write: '<rect x="6" y="8" width="34" height="48" rx="2" fill="' + W + '"/><path d="M12 18h20M12 26h20M12 34h12"/><path d="M48 14l8 8-22 22-10 2 2-10z" fill="' + Y + '"/>',
    draw: '<rect x="7" y="9" width="34" height="46" rx="2" fill="' + W + '"/><path d="M13 44c4-8 8 2 12-6"/><path d="M47 14l7 7-21 21-10 3 3-10z" fill="' + Y + '"/><path d="M42 19l7 7"/>',
    bag: '<path d="M24 16v-4a8 8 0 0 1 16 0v4"/><rect x="13" y="16" width="38" height="41" rx="9" fill="' + R + '"/><rect x="19" y="34" width="26" height="15" rx="3" fill="' + S + '"/><path d="M19 40h26"/>',
    classroom: '<rect x="6" y="8" width="52" height="34" rx="3" fill="' + DG + '"/><path d="M14 20l5-6 5 6M15 18h8M30 14v10h4a3 3 0 0 0 0-6h-4M30 18h4a3 3 0 0 0 0-4h-4M48 15a5 5 0 1 0 0 8" stroke="' + W + '" stroke-width="2.5"/><path d="M14 42v8M50 42v8M8 56h48"/>',
    recess: '<path d="M32 8c-10 0-14 8-14 18v12l-6 8h40l-6-8V26c0-10-4-18-14-18z" fill="' + Y + '"/><circle cx="32" cy="52" r="5" fill="' + Y + '"/><path d="M32 4v4M8 14l6 4M56 14l-6 4"/>',
    tablet: '<rect x="12" y="6" width="40" height="52" rx="6" fill="' + K + '"/><rect x="16" y="12" width="32" height="38" rx="2" fill="' + B + '"/><path d="M28 24v14l11-7z" fill="' + W + '"/>',
    music: '<path d="M24 46V14l26-6v32"/><circle cx="17" cy="46" r="7" fill="' + BL + '"/><circle cx="43" cy="40" r="7" fill="' + BL + '"/><path d="M24 22l26-6"/>',
    play: '<rect x="8" y="37" width="18" height="18" rx="2" fill="' + R + '"/><rect x="26" y="37" width="18" height="18" rx="2" fill="' + BL + '"/><rect x="17" y="19" width="18" height="18" rx="2" fill="' + Y + '"/><circle cx="50" cy="24" r="8" fill="' + G + '"/>',
    quiet: '<path d="M12 38V32a20 20 0 0 1 40 0v6"/><rect x="7" y="34" width="12" height="20" rx="5" fill="' + G + '"/><rect x="45" y="34" width="12" height="20" rx="5" fill="' + G + '"/>',
    wait: '<path d="M16 6h32M16 58h32"/><path d="M20 6c0 14 12 18 12 26s-12 12-12 26h24c0-14-12-18-12-26S44 20 44 6z" fill="' + W + '"/><path d="M24 53c2-6 6-8 8-8s6 2 8 8z" fill="' + Y + '"/>',
    // ---------- prayer and daily routine ----------
    wake: '<path d="M6 46h52"/><path d="M17 46a15 15 0 0 1 30 0z" fill="' + Y + '"/><path d="M32 22v-9M17 30l-6-5M47 30l6-5M12 40H5M52 40h7"/>',
    toilet: '<rect x="12" y="8" width="17" height="20" rx="3" fill="' + W + '"/><path d="M9 28h46c0 9-7 15-17 16l2 12H20l2-13C14 40 9 35 9 28z" fill="' + W + '"/><path d="M16 14h9"/>',
    wash: '<path d="M8 16h24a9 9 0 0 1 9 9v6h-9v-5H8z" fill="' + GR + '"/><path d="M18 16V9M12 9h12"/><path d="M36 37s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11z" fill="' + BL + '"/><circle cx="50" cy="44" r="4" fill="' + W + '"/><circle cx="20" cy="48" r="5" fill="' + W + '"/><circle cx="52" cy="56" r="2.5" fill="' + W + '"/>',
    wudu: '<path d="M14 26c0-8 6-12 14-12s14 4 14 12v20c0 6-6 10-14 10s-14-4-14-10z" fill="' + B + '"/><path d="M20 14c0-4 4-7 8-7s8 3 8 7"/><path d="M42 30l12-8 2 4-12 10"/><path d="M14 30c-6 0-8 4-8 8s4 6 8 4"/><path d="M57 34s-3 4-3 6a3 3 0 0 0 6 0c0-2-3-6-3-6z" fill="' + BL + '" stroke-width="2"/>',
    pray: '<rect x="14" y="5" width="36" height="52" rx="3" fill="' + G + '"/><path d="M22 23a10 10 0 0 1 20 0v27H22z" fill="' + W + '"/><path d="M18 57v4M24 57v4M30 57v4M36 57v4M42 57v4M46 57v4"/>',
    quran: '<path d="M12 58l40-22M52 58L12 36"/><path d="M32 30c-6-4-16-5-24-4l2-16c8-1 16 0 22 4 6-4 14-5 22-4l2 16c-8-1-18 0-24 4z" fill="' + DG + '"/><path d="M32 14v16"/><path d="M38 20h8M18 20h8" stroke="' + Y + '"/>',
    bismillah: '<path d="M6 12a6 6 0 0 1 6-6h40a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6H26l-12 12V46h-2a6 6 0 0 1-6-6z" fill="' + G + '"/><path d="M28 14a11 11 0 1 0 12 15 9 9 0 0 1-12-15z" fill="' + W + '"/>',
    alhamdulillah: '<path d="M30 58c-10 0-18-8-20-18L6 22c-1-4 5-6 7-2l5 10V12a3 3 0 0 1 6 0v18c0 4 2 6 6 8z" fill="' + S + '"/><path d="M34 58c10 0 18-8 20-18l4-18c1-4-5-6-7-2l-5 10V12a3 3 0 0 0-6 0v18c0 4-2 6-6 8z" fill="' + S + '"/>',
    teeth: '<path d="M12 11c4-3 8 0 10 0s6-3 10 0c3 3 1 9-1 13-1 3-1 9-4 9s-2-7-5-7-2 7-5 7-3-6-4-9c-2-4-4-10-1-13z" fill="' + W + '"/><rect x="6" y="44" width="36" height="8" rx="4" fill="' + BL + '"/><rect x="40" y="40" width="18" height="12" rx="3" fill="' + W + '"/><path d="M44 40v-7M49 40v-7M54 40v-7"/>',
    bath: '<path d="M12 32V15a6 6 0 0 1 12 0"/><path d="M6 32h52v5a13 13 0 0 1-13 13H19A13 13 0 0 1 6 37z" fill="' + W + '"/><path d="M15 50l-3 6M49 50l3 6"/><circle cx="32" cy="24" r="4" fill="' + B + '"/><circle cx="43" cy="20" r="5" fill="' + B + '"/><circle cx="50" cy="27" r="3" fill="' + B + '"/>',
    dress: '<path d="M23 8L9 15l5 13 7-3v31h22V25l7 3 5-13-14-7c-1 5-5 8-9 8s-8-3-9-8z" fill="' + G + '"/>',
    shoes: '<path d="M6 46V26h14c2 6 8 9 16 10l16 3c4 1 6 3 6 7v2H6z" fill="' + R + '"/><path d="M6 52h52M24 31l4-3M30 34l4-3"/>',
    pajamas: '<path d="M23 8L9 15l5 13 7-3v31h22V25l7 3 5-13-14-7c-1 5-5 8-9 8s-8-3-9-8z" fill="' + B + '"/><path d="M27 36l1.5 3 3.5.5-2.5 2.5.6 3.5-3.1-1.6-3.1 1.6.6-3.5-2.5-2.5 3.5-.5z" fill="' + Y + '" stroke-width="1.5"/>',
    sleep: '<path d="M6 22v34M58 38v18"/><rect x="6" y="36" width="52" height="12" rx="2" fill="' + B + '"/><rect x="10" y="28" width="15" height="9" rx="4" fill="' + W + '"/><path d="M38 8h9l-9 9h9M48 20h6l-6 6h6"/>',
    // ---------- used by the app ----------
    folder: '<path d="M6 16a4 4 0 0 1 4-4h14l6 6h24a4 4 0 0 1 4 4v30a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4z" fill="' + T + '"/><path d="M6 26h52"/>',
    star: '<path d="M32 6l7.6 16 17.4 2.2-12.8 12 3.3 17.3L32 45l-15.5 8.5 3.3-17.3L7 24.2 24.4 22z" fill="' + Y + '"/>',
    speak: '<path d="M6 12a6 6 0 0 1 6-6h40a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6H26l-12 12V46h-2a6 6 0 0 1-6-6z" fill="' + B + '"/><path d="M22 20v12M30 16v20M38 20v12M46 24v4" stroke-width="3.5"/>'
  };
  window.SPICS = P;
  window.spicSvg = function (id) {
    if (!Object.prototype.hasOwnProperty.call(P, id)) return '';
    return '<svg viewBox="0 0 64 64" width="100%" height="100%" fill="none" stroke="' + K + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + P[id] + '</svg>';
  };
})();
