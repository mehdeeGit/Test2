/* Awraqi MRZ reader: parses the machine-readable zone of passports (TD3), ID cards (TD1, such as the Algerian CNIBE),
   TD2 documents and visas (MRV-A, MRV-B) as ICAO Doc 9303 defines them, and checks every check digit.
   It also repairs the usual OCR mix-ups (O/0, I/1, B/8, S/5, Z/2, G/6) field by field, and keeps a repair only when the
   check digits then agree. Pure functions, no network, no storage: the text never leaves the phone. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.AwMRZ = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const W = [7, 3, 1];
  const val = (c) => (c === '<' ? 0 : c >= '0' && c <= '9' ? c.charCodeAt(0) - 48 : c >= 'A' && c <= 'Z' ? c.charCodeAt(0) - 55 : -1);
  // ICAO 9303 part 3, 4.9: weights 7, 3, 1 repeated, sum modulo 10. Returns -1 for a character outside the MRZ set.
  function checkDigit(s) { let t = 0; for (let i = 0; i < s.length; i++) { const v = val(s[i]); if (v < 0) return -1; t += v * W[i % 3]; } return t % 10; }
  const okDigit = (field, d) => d === '<' ? /^<*$/.test(field) : checkDigit(field) === +d && /\d/.test(d);

  // OCR confusions: what a letter most likely is when the field must be a digit, and the other way round
  const TO_DIGIT = { O: '0', Q: '0', D: '0', U: '0', I: '1', L: '1', T: '1', J: '1', Z: '2', B: '8', S: '5', G: '6', A: '4', E: '8', K: '<' };
  const TO_ALPHA = { 0: 'O', 1: 'I', 2: 'Z', 5: 'S', 6: 'G', 8: 'B', 4: 'A' };
  const digits = (s) => s.replace(/[^0-9<]/g, (c) => TO_DIGIT[c] || c);
  const alpha = (s) => s.replace(/[0-9]/g, (c) => TO_ALPHA[c] || c);

  // Clean what OCR gives: upper case, the filler and its look-alikes, no spaces; keep lines that look like MRZ lines
  function cleanLines(text) {
    const lines = String(text || '').toUpperCase().replace(/[«‹(\[{]/g, '<').replace(/[|]/g, 'I').split(/\r?\n/)
      .map((l) => l.replace(/\s+/g, '').replace(/[^A-Z0-9<]/g, ''))
      .filter((l) => l.length >= 25);
    return lines;
  }
  // Fit a line to its expected length: OCR often drops or adds filler at the end
  const fit = (l, n) => (l.length > n ? (l.slice(n).replace(/</g, '') === '' ? l.slice(0, n) : l.slice(0, n)) : l + '<'.repeat(n - l.length));

  function detect(lines) {
    // longest consistent block: 3 x 30 (TD1), 2 x 36 (TD2 / MRV-B), 2 x 44 (TD3 / MRV-A)
    for (let i = 0; i + 2 < lines.length; i++) { const b = lines.slice(i, i + 3); if (b.every((l) => l.length >= 28 && l.length <= 32) && /^[ACI]/.test(b[0])) return { fmt: 'TD1', lines: b.map((l) => fit(l, 30)) }; }
    for (let i = 0; i + 1 < lines.length; i++) {
      const b = lines.slice(i, i + 2);
      if (b.every((l) => l.length >= 41 && l.length <= 47)) return { fmt: b[0][0] === 'V' ? 'MRVA' : 'TD3', lines: b.map((l) => fit(l, 44)) };
      if (b.every((l) => l.length >= 34 && l.length <= 38)) return { fmt: b[0][0] === 'V' ? 'MRVB' : 'TD2', lines: b.map((l) => fit(l, 36)) };
    }
    if (lines.length >= 3 && lines.slice(-3).every((l) => l.length >= 28 && l.length <= 32)) return { fmt: 'TD1', lines: lines.slice(-3).map((l) => fit(l, 30)) };
    return null;
  }

  function names(field) {
    const f = alpha(field).replace(/<+$/, ''); const i = f.indexOf('<<');
    const sur = (i < 0 ? f : f.slice(0, i)).replace(/</g, ' ').trim(); const giv = (i < 0 ? '' : f.slice(i + 2)).replace(/</g, ' ').replace(/\s+/g, ' ').trim();
    return { surname: sur, given: giv };
  }
  // YYMMDD to ISO. Birth dates are never in the future; expiry dates are this century unless that is absurd
  function date(s, kind, now) {
    if (!/^\d{6}$/.test(s)) return null;
    const yy = +s.slice(0, 2), mm = +s.slice(2, 4), dd = +s.slice(4, 6); if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
    const cy = (now || new Date()).getFullYear() % 100; let y = kind === 'birth' ? (yy > cy ? 1900 + yy : 2000 + yy) : (yy >= 70 && yy - cy > 40 ? 1900 + yy : 2000 + yy);
    const d = new Date(Date.UTC(y, mm - 1, dd)); if (d.getUTCMonth() !== mm - 1) return null;
    return y + '-' + String(mm).padStart(2, '0') + '-' + String(dd).padStart(2, '0');
  }

  // Field layout per format: [name, line, start, length, kind]  kind: a alpha, n numeric, x either, c check digit
  const LAYOUT = {
    TD3: [['code', 0, 0, 2, 'a'], ['issuer', 0, 2, 3, 'a'], ['name', 0, 5, 39, 'a'], ['number', 1, 0, 9, 'x'], ['numberCd', 1, 9, 1, 'c'], ['nationality', 1, 10, 3, 'a'], ['birth', 1, 13, 6, 'n'], ['birthCd', 1, 19, 1, 'c'], ['sex', 1, 20, 1, 's'], ['expiry', 1, 21, 6, 'n'], ['expiryCd', 1, 27, 1, 'c'], ['optional', 1, 28, 14, 'x'], ['optionalCd', 1, 42, 1, 'c'], ['composite', 1, 43, 1, 'c']],
    TD2: [['code', 0, 0, 2, 'a'], ['issuer', 0, 2, 3, 'a'], ['name', 0, 5, 31, 'a'], ['number', 1, 0, 9, 'x'], ['numberCd', 1, 9, 1, 'c'], ['nationality', 1, 10, 3, 'a'], ['birth', 1, 13, 6, 'n'], ['birthCd', 1, 19, 1, 'c'], ['sex', 1, 20, 1, 's'], ['expiry', 1, 21, 6, 'n'], ['expiryCd', 1, 27, 1, 'c'], ['optional', 1, 28, 7, 'x'], ['composite', 1, 35, 1, 'c']],
    MRVA: [['code', 0, 0, 2, 'a'], ['issuer', 0, 2, 3, 'a'], ['name', 0, 5, 39, 'a'], ['number', 1, 0, 9, 'x'], ['numberCd', 1, 9, 1, 'c'], ['nationality', 1, 10, 3, 'a'], ['birth', 1, 13, 6, 'n'], ['birthCd', 1, 19, 1, 'c'], ['sex', 1, 20, 1, 's'], ['expiry', 1, 21, 6, 'n'], ['expiryCd', 1, 27, 1, 'c'], ['optional', 1, 28, 16, 'x']],
    MRVB: [['code', 0, 0, 2, 'a'], ['issuer', 0, 2, 3, 'a'], ['name', 0, 5, 31, 'a'], ['number', 1, 0, 9, 'x'], ['numberCd', 1, 9, 1, 'c'], ['nationality', 1, 10, 3, 'a'], ['birth', 1, 13, 6, 'n'], ['birthCd', 1, 19, 1, 'c'], ['sex', 1, 20, 1, 's'], ['expiry', 1, 21, 6, 'n'], ['expiryCd', 1, 27, 1, 'c'], ['optional', 1, 28, 8, 'x']],
    TD1: [['code', 0, 0, 2, 'a'], ['issuer', 0, 2, 3, 'a'], ['number', 0, 5, 9, 'x'], ['numberCd', 0, 14, 1, 'c'], ['optional1', 0, 15, 15, 'x'], ['birth', 1, 0, 6, 'n'], ['birthCd', 1, 6, 1, 'c'], ['sex', 1, 7, 1, 's'], ['expiry', 1, 8, 6, 'n'], ['expiryCd', 1, 14, 1, 'c'], ['nationality', 1, 15, 3, 'a'], ['optional', 1, 18, 11, 'x'], ['composite', 1, 29, 1, 'c'], ['name', 2, 0, 30, 'a']],
  };
  // what each check digit covers: [check field, covered fields...]
  const CHECKS = {
    TD3: [['numberCd', 'number'], ['birthCd', 'birth'], ['expiryCd', 'expiry'], ['optionalCd', 'optional'], ['composite', 'number', 'numberCd', 'birth', 'birthCd', 'expiry', 'expiryCd', 'optional', 'optionalCd']],
    TD2: [['numberCd', 'number'], ['birthCd', 'birth'], ['expiryCd', 'expiry'], ['composite', 'number', 'numberCd', 'birth', 'birthCd', 'expiry', 'expiryCd', 'optional']],
    MRVA: [['numberCd', 'number'], ['birthCd', 'birth'], ['expiryCd', 'expiry']],
    MRVB: [['numberCd', 'number'], ['birthCd', 'birth'], ['expiryCd', 'expiry']],
    TD1: [['numberCd', 'number'], ['birthCd', 'birth'], ['expiryCd', 'expiry'], ['composite', 'number', 'numberCd', 'optional1', 'birth', 'birthCd', 'expiry', 'expiryCd', 'optional']],
  };

  function split(fmt, lines) { const f = {}; for (const [k, li, s, n] of LAYOUT[fmt]) f[k] = lines[li].substr(s, n); return f; }
  function normalise(fmt, f) {
    const o = {}; for (const [k, , , , kind] of LAYOUT[fmt]) { const v = f[k];
      o[k] = kind === 'a' ? alpha(v) : kind === 'n' || kind === 'c' ? digits(v) : kind === 's' ? (/^[MF<X]$/.test(v) ? v : '<') : v;
      // a date, check digit, sex or country code the reader had to change is shown to the person to confirm
      // (nationality and issuer have no check digit, so a 0 read as O there is never silently trusted)
      if ((kind === 'n' || kind === 'c' || kind === 's' || k === 'nationality' || k === 'issuer') && o[k] !== v) (o._norm = o._norm || []).push(k); }
    return o;
  }
  function verify(fmt, f) {
    const res = {}; for (const [cd, ...cov] of CHECKS[fmt]) { const field = cov.map((k) => f[k]).join(''); res[cd] = cd === 'optionalCd' ? okDigit(field, f[cd]) : checkDigit(field) === +f[cd] && /\d/.test(f[cd]); }
    return res;
  }
  // For a field that failed its check, try the likely OCR swaps one or two at a time and keep a version that passes
  // only the six classic OCR pairs: a wider list would let chance satisfy a check digit (one try in ten does)
  const SWAP = { 0: 'O', O: '0', 1: 'I', I: '1', 2: 'Z', Z: '2', 5: 'S', S: '5', 6: 'G', G: '6', 8: 'B', B: '8' };
  function repair(fmt, f, res) {
    const changed = [];
    for (const [cd, ...cov] of CHECKS[fmt]) {
      if (res[cd] || cov.length !== 1) continue; const k = cov[0]; const v = f[k];
      const tries = [];
      // swap only towards the field's own character class: a letter inside a mostly-digit number becomes a digit, and the
      // other way round. A swap against the class would be a guess that a check digit could confirm by chance.
      const body = v.replace(/</g, ''), nd = (body.match(/\d/g) || []).length, digitsMostly = nd >= body.length * 0.6, lettersMostly = nd <= body.length * 0.4;
      for (let i = 0; i < v.length; i++) for (const c of SWAP[v[i]] || '') { const toDigit = /\d/.test(c);
        if ((toDigit && digitsMostly) || (!toDigit && lettersMostly)) tries.push(v.slice(0, i) + c + v.slice(i + 1)); }
      const kind = (LAYOUT[fmt].find((x) => x[0] === k) || [])[4];
      // a date field must stay digits; the check digit itself is never rewritten (that would hide a real misread)
      const hits = tries.filter((t) => (kind !== 'n' || /^\d+$/.test(t)) && checkDigit(t) === +f[cd]);
      if (hits.length === 1) { f[k] = hits[0]; changed.push(k); } // two or more fits: ambiguous, so the person decides
    }
    return changed;
  }

  /** parse(text) -> { ok, format, fields..., checks: {name: bool}, valid: all checks pass, repaired: n, lines } or { ok:false, error } */
  function parse(text, opts) {
    const lines = Array.isArray(text) ? text.map((l) => String(l).toUpperCase().replace(/\s+/g, '')) : cleanLines(text);
    const first = parseLines(lines, opts); if (!first.ok || first.valid) return first;
    // OCR sometimes adds one stray character to a line (a speck read as a letter). Try dropping each character of an
    // over-long line in turn; keep a version only if it makes every check digit agree, and only if exactly one does.
    const W = { TD1: 30, TD2: 36, MRVB: 36, TD3: 44, MRVA: 44 }[first.format];
    const hits = [];
    lines.forEach((l, li) => { if (l.length !== W + 1 && l.length !== W + 2) return; const seen = new Set();
      for (let i = 0; i < l.length; i++) { const cand = l.slice(0, i) + l.slice(i + 1); if (seen.has(cand)) continue; seen.add(cand);
        const ls = lines.slice(); ls[li] = cand.length > W && /<$/.test(cand) ? cand.slice(0, W) : cand; const r = parseLines(ls, opts); if (r.ok && r.valid && !r.repaired) hits.push(r); } }); // a deletion that also needs a letter swap is a guess: refused
    const uniq = [...new Map(hits.map((r) => [r.lines.join('|'), r])).values()];
    if (uniq.length === 1) { const r = uniq[0]; r.repaired += 1; r.repairedFields = r.repairedFields.concat(['line']); return r; }
    return first;
  }
  function parseLines(lines, opts) {
    const d = detect(lines); if (!d) return { ok: false, error: 'no_mrz', lines };
    let f = normalise(d.fmt, split(d.fmt, d.lines)); let checks = verify(d.fmt, f); let repaired = [];
    if (!Object.values(checks).every(Boolean)) { repaired = repair(d.fmt, f, checks); if (repaired.length) checks = verify(d.fmt, f); }
    const nm = names(f.name), now = opts && opts.now; const normd = (f._norm || []);
    if (normd.length) repaired = [...new Set(repaired.concat(normd))];
    const kind = f.code[0] === 'P' ? 'passport' : f.code[0] === 'V' ? 'visa' : /^[ACI]/.test(f.code) ? 'id' : 'other';
    const out = {
      ok: true, format: d.fmt, kind, code: f.code.replace(/<+$/, ''), issuer: f.issuer.replace(/</g, ''), nationality: f.nationality.replace(/</g, ''),
      surname: nm.surname, given: nm.given, number: f.number.replace(/<+$/, ''), birth: date(f.birth, 'birth', now), expiry: date(f.expiry, 'expiry', now),
      sex: f.sex === '<' ? '' : f.sex, optional: ((f.optional1 || '') + (f.optional || '')).replace(/<+/g, ' ').trim(),
      checks, valid: Object.values(checks).every(Boolean) && !!date(f.birth, 'birth', now) && !!date(f.expiry, 'expiry', now), repaired: repaired.length, repairedFields: repaired,
      lines: rebuild(d.fmt, f),
    };
    return out;
  }
  function rebuild(fmt, f) { const n = fmt === 'TD1' ? 3 : 2, w = fmt === 'TD1' ? 30 : fmt === 'TD3' || fmt === 'MRVA' ? 44 : 36; const L = Array.from({ length: n }, () => '<'.repeat(w).split(''));
    for (const [k, li, s, len] of LAYOUT[fmt]) { const v = (f[k] + '<'.repeat(len)).slice(0, len); for (let i = 0; i < len; i++) L[li][s + i] = v[i]; } return L.map((x) => x.join('')); }

  return { parse, checkDigit, cleanLines, date, _repairPairs: SWAP };
});
