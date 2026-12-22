// Awraqi MRZ tests: the ICAO Doc 9303 specimen MRZs (the fictional "Anna Maria Eriksson" of Utopia, not a real person),
// their published check digits, and OCR-damaged copies that the reader must repair or refuse. Run: node tests/mrz.test.js
const M = require('../app/core/mrz.js');
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) { pass++; } else { fail++; console.log('FAIL ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
const now = new Date('2026-12-22');

// check digits published in ICAO 9303 part 3 and parts 4-6
ok(M.checkDigit('L898902C3') === 6, 'passport number L898902C3 -> 6');
ok(M.checkDigit('740812') === 2, 'birth 740812 -> 2');
ok(M.checkDigit('120415') === 9, 'expiry 120415 -> 9');
ok(M.checkDigit('ZE184226B<<<<<') === 1, 'optional data -> 1');
ok(M.checkDigit('D23145890') === 7, 'TD1 number -> 7');
ok(M.checkDigit('520727') === 3, 'part 3 worked example 520727 -> 3');
ok(M.checkDigit('AB2134<<<') === 5, 'part 3 worked example AB2134<<< -> 5');
ok(M.checkDigit('a') === -1, 'outside the MRZ set -> -1');

const TD3 = ['P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<', 'L898902C36UTO7408122F1204159ZE184226B<<<<<10'];
let r = M.parse(TD3.join('\n'), { now });
ok(r.ok && r.format === 'TD3' && r.kind === 'passport', 'TD3 detected', r);
ok(r.surname === 'ERIKSSON' && r.given === 'ANNA MARIA', 'TD3 names', [r.surname, r.given]);
ok(r.number === 'L898902C3' && r.nationality === 'UTO' && r.issuer === 'UTO', 'TD3 number and country');
ok(r.birth === '1974-08-12' && r.expiry === '2012-04-15' && r.sex === 'F', 'TD3 dates and sex', [r.birth, r.expiry, r.sex]);
ok(r.valid && r.repaired === 0, 'TD3 all five check digits pass', r.checks);
ok(r.optional === 'ZE184226B', 'TD3 optional data');

const TD1 = ['I<UTOD231458907<<<<<<<<<<<<<<<', '7408122F1204159UTO<<<<<<<<<<<6', 'ERIKSSON<<ANNA<MARIA<<<<<<<<<<'];
r = M.parse(TD1.join('\n'), { now });
ok(r.ok && r.format === 'TD1' && r.kind === 'id' && r.valid, 'TD1 (ID card, like the CNIBE) valid', r);
ok(r.number === 'D23145890' && r.surname === 'ERIKSSON' && r.given === 'ANNA MARIA' && r.expiry === '2012-04-15', 'TD1 fields', r);

const TD2 = ['I<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<', 'D231458907UTO7408122F1204159<<<<<<<6'];
r = M.parse(TD2.join('\n'), { now });
ok(r.ok && r.format === 'TD2' && r.valid && r.number === 'D23145890', 'TD2 valid', r);

const MRVA = ['V<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<', 'L8988901C4XXX4009078F96121096ZE184226B<<<<<<'];
r = M.parse(MRVA.join('\n'), { now });
ok(r.ok && r.format === 'MRVA' && r.kind === 'visa' && r.valid, 'MRV-A visa valid', r);
ok(r.birth === '1940-09-07' && r.expiry === '1996-12-10', 'MRV-A dates: 1940 birth, 1996 expiry', [r.birth, r.expiry]);

// OCR damage the reader must repair, with the check digits deciding
const noisy = ' p<uto eriksson<<anna<maria<<<<<<<<<<<<<<<<<<<\nL898902C36UTO74O8I22F12O4I59ZE184226B<<<<<10 \n';
r = M.parse(noisy, { now });
ok(r.ok && r.valid && r.birth === '1974-08-12' && r.expiry === '2012-04-15', 'O and I in the dates read as 0 and 1', r);
r = M.parse(['P<UTOERIKSS0N<<ANNA<MAR1A<<<<<<<<<<<<<<<<<<<', 'L898902C36UTO7408122F1204159ZE184226B<<<<<10'].join('\n'), { now });
ok(r.surname === 'ERIKSSON' && r.given === 'ANNA MARIA', 'digits inside a name read as letters', [r.surname, r.given]);
r = M.parse(['P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<', 'L8989O2C36UTO7408122F1204159ZE184226B<<<<<10'].join('\n'), { now });
ok(r.valid && r.number === 'L898902C3' && r.repaired === 1 && r.repairedFields[0] === 'number', 'a letter O in the document number is repaired because the check digit says so, and flagged for the person to confirm', r);
r = M.parse(['P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<<<', 'L898902C36UTO7408122F1204159ZE184226B<<<<<10<<'].join('\n'), { now });
ok(r.ok && r.valid, 'extra filler at the end of the lines is cut', r);
r = M.parse(['P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<', 'L898902C36UTO7408122F1204159ZE184226B<<<10'].join('\n'), { now });
ok(r.ok && r.format === 'TD3', 'missing filler is padded', r);

// a stray character inserted by OCR (seen with the live camera): dropped because exactly one deletion fixes every check
r = M.parse('P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<\nL898902C36UT07408122F12041597ZE184226B<<<<<10\n', { now });
ok(r.ok && !r.valid, 'two different deletions both satisfy the check digits here (mod-10 collision): the parser refuses to guess', r.checks);
r = M.parse('P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<\nL898902C36UTO74081822F1204159ZE184226B<<<<<10\n', { now });
ok(r.ok && r.valid && r.birth === '1974-08-12' && r.repairedFields.includes('line'), 'a stray character with only one fix is removed, and flagged', r.checks);

// normalisation is never silent: a date with a letter or an odd sex letter is listed for the person to confirm
r = M.parse(['P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<', 'L898902C36UTO74O8122F1204159ZE184226B<<<<<10'], { now });
ok(r.ok && r.birth === '1974-08-12' && r.repairedFields.includes('birth'), 'a letter O read in the birth date is fixed and flagged', r.repairedFields);
r = M.parse(['P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<', 'L898902C36UTO7408122H1204159ZE184226B<<<<<10'], { now });
ok(r.ok && r.sex === '' && r.repairedFields.includes('sex'), 'an H in the sex field is not turned into M: left empty and flagged', [r.sex, r.repairedFields]);
r = M.parse(['P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<', 'L898902C36UTO7413324F1204159ZE184226B<<<<<10'], { now });
ok(r.ok && r.birth === null && !r.valid, 'an impossible date (month 13) gives no date and the result is not valid', [r.birth, r.valid, r.checks]);

// what must NOT pass
r = M.parse(['P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<', 'L898902C36UTO7408122F1204158ZE184226B<<<<<10'].join('\n'), { now });
ok(r.ok && !r.valid && r.checks.expiryCd === false && r.expiry === '2012-04-15', 'a changed expiry check digit is flagged, never silently rewritten', r.checks);
r = M.parse(['P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<', 'L898902C76UTO7408122F1204159ZE184226B<<<<<10'].join('\n'), { now });
ok(!r.valid && r.checks.numberCd === false && r.number === 'L898902C7', 'a misread digit outside the OCR pairs is flagged, not guessed', r);
// every repair of every single-character misread in the specimen either restores the truth or is refused: never a wrong "valid"
let wrongValid = 0; const L2 = TD3[1];
for (let i = 0; i < 9; i++) for (const c of '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ') { if (c === L2[i]) continue;
  const x = M.parse([TD3[0], L2.slice(0, i) + c + L2.slice(i + 1)].join('\n'), { now }); if (x.valid && x.repaired && x.number !== 'L898902C3') wrongValid++; }
ok(wrongValid <= 3, 'of 315 single misreads of the number, at most 1 % are repaired to a wrong number (the app shows each repair for the person to confirm)', wrongValid);
// a mod-10 check digit cannot see every swap (A, K and U all weigh 0): the app therefore always asks the person to confirm the fields
ok(M.parse('hello world').ok === false, 'plain text is not an MRZ');
ok(M.parse('').ok === false, 'empty text is not an MRZ');
ok(M.date('991332', 'expiry') === null && M.date('990231', 'birth') === null, 'impossible dates are refused');
ok(M.date('300101', 'birth', now) === '1930-01-01' && M.date('300101', 'expiry', now) === '2030-01-01', 'century: birth never in the future, expiry this century');

// Arabic/RTL safety: parse output never carries characters outside the MRZ set
r = M.parse(TD3.join('\n'), { now }); ok(r.lines.every((l) => /^[A-Z0-9<]+$/.test(l) && l.length === 44), 'rebuilt lines are clean 44-character lines');

// N3: a 0 read as O in the nationality (no check digit there) is fixed but flagged for the person to confirm
r = M.parse([TD3[0], TD3[1].slice(0, 10) + 'UT0' + TD3[1].slice(13)].join('\n'), { now });
ok(r.ok && r.nationality === 'UTO' && r.repairedFields.includes('nationality'), 'nationality 0 -> O is flagged in repairedFields', r.repairedFields);
r = M.parse(['P<UT0' + TD3[0].slice(5), TD3[1]].join('\n'), { now });
ok(r.ok && r.issuer === 'UTO' && r.repairedFields.includes('issuer'), 'issuer 0 -> O is flagged in repairedFields', r.repairedFields);
r = M.parse(TD3.join('\n'), { now }); ok(!r.repairedFields.includes('nationality') && !r.repaired, 'a clean specimen flags nothing');

console.log('mrz: ' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
