// Awraqi engine tests: PDF writer, scanner maths, calendar and mail links. Run: node tests/engines.test.js [out-dir]
// With an out-dir, the generated PDF and .ics are written there so outside tools (pdfinfo, pypdf) can check them too.
const fs = require('fs'), path = require('path');
const P = require('../app/core/pdf.js'), S = require('../app/core/scan.js'), L = require('../app/core/links.js');
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
const out = process.argv[2];

// a tiny valid baseline JPEG (8x8 grey), made once with Pillow
const JPEG = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABALDA4MChAODQ4SERATGCgaGBYWGDEjJR0oOjM9PDkzODdASFxOQERXRTc4UG1RV19iZ2hnPk1xeXBkeFxlZ2P/wAALCAAIAAgBAREA/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/9oACAEBAAA/ACv/2Q==', 'base64');
const sz = P.jpegSize(new Uint8Array(JPEG)); ok(sz.w === 8 && sz.h === 8 && sz.comps === 1, 'JPEG size from SOF', sz);
const pdf = P.make([{ jpeg: new Uint8Array(JPEG) }, { jpeg: new Uint8Array(JPEG) }], { title: 'جواز السفر · Passeport', date: new Date('2026-12-22T10:00:00Z') });
const txt = Buffer.from(pdf).toString('latin1');
ok(txt.startsWith('%PDF-1.4') && txt.trimEnd().endsWith('%%EOF'), 'PDF header and trailer');
ok(/\/Count 2/.test(txt) && (txt.match(/\/Type \/Page /g) || []).length === 2, 'two pages');
ok(/\/ColorSpace \/DeviceGray/.test(txt) && /\/Filter \/DCTDecode/.test(txt), 'grey JPEG kept as DCTDecode');
const xref = +txt.match(/startxref\n(\d+)/)[1]; ok(txt.slice(xref, xref + 4) === 'xref', 'startxref points at the xref table');
const rows = txt.slice(xref).split('\n').slice(3, 12); let good = true; rows.forEach((r, i) => { const off = +r.slice(0, 10); if (!txt.slice(off).startsWith((i + 1) + ' 0 obj')) good = false; }); ok(good, 'every xref offset points at its object');
ok(txt.includes('/Title <FEFF062C'), 'the title is UTF-16 (Arabic safe)');
ok(P.fileName('Passeport', 'Ériksson', 'Anna Maria', new Date('2026-12-22')) === 'Passeport_ERIKSSON_Anna-Maria_2026-12-22.pdf', 'clear ASCII file name', P.fileName('Passeport', 'Ériksson', 'Anna Maria', new Date('2026-12-22')));
let threw = false; try { P.jpegSize(new Uint8Array([1, 2, 3])); } catch (e) { threw = e.message === 'not_jpeg'; } ok(threw, 'non-JPEG bytes are refused');
if (out) { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'sample.pdf'), pdf); }

// scanner: a white page drawn as a rotated quad on a dark table must be found and straightened
const W = 400, H = 300, img = { width: W, height: H, data: new Uint8ClampedArray(W * H * 4) };
const quad = [[80, 40], [330, 60], [310, 260], [60, 240]];
const inside = (x, y) => { let c = false; for (let i = 0, j = 3; i < 4; j = i++) { const [xi, yi] = quad[i], [xj, yj] = quad[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = (y * W + x) * 4, v = inside(x + 0.5, y + 0.5) ? 235 : 40; img.data[k] = img.data[k + 1] = img.data[k + 2] = v; img.data[k + 3] = 255; }
const det = S.detect(img); ok(det.found, 'page found on a dark table');
const err = Math.max(...det.corners.map((c, i) => Math.hypot(c[0] - quad[i][0], c[1] - quad[i][1]))); ok(err < 8, 'corners within 8 px', { err, corners: det.corners });
const flat = S.warp(img, quad, 600); ok(flat.width > 200 && flat.height > 150, 'warp gives a rectangle', [flat.width, flat.height]);
let white = 0; for (let i = 0; i < flat.data.length; i += 4) if (flat.data[i] > 200) white++; ok(white / (flat.width * flat.height) > 0.97, 'the straightened page is the page, not the table', white / (flat.width * flat.height));
const blank = { width: 50, height: 40, data: new Uint8ClampedArray(50 * 40 * 4).fill(128) }; ok(!S.detect(blank).found && S.detect(blank).corners.length === 4, 'a flat photo falls back to an inset frame');
// black and white survives a shadow: dark text on a page whose right half is in shadow
const tw = 240, thh = 120, t = { width: tw, height: thh, data: new Uint8ClampedArray(tw * thh * 4) };
for (let y = 0; y < thh; y++) for (let x = 0; x < tw; x++) { const k = (y * tw + x) * 4; const paper = x < tw / 2 ? 230 : 120; const ink = (y > 50 && y < 56 && x % 20 < 12); const v = ink ? paper * 0.3 : paper; t.data[k] = t.data[k + 1] = t.data[k + 2] = v; t.data[k + 3] = 255; }
const bw = S.enhance(t, 'bw'); const px = (x, y) => bw.data[(y * tw + x) * 4];
ok(px(30, 20) === 255 && px(180, 20) === 255, 'paper is white in light and in shadow');
ok(px(4, 53) === 0 && px(184, 53) === 0, 'ink is black in light and in shadow');
const r = S.rotate90({ width: 2, height: 1, data: new Uint8ClampedArray([1, 1, 1, 255, 9, 9, 9, 255]) }); ok(r.width === 1 && r.height === 2 && r.data[0] === 1 && r.data[4] === 9, 'rotate a quarter turn');
const hmat = S.homography([[0, 0], [10, 0], [10, 10], [0, 10]], [[0, 0], [10, 0], [10, 10], [0, 10]]); ok(hmat && Math.abs(hmat[0] - 1) < 1e-9 && Math.abs(hmat[4] - 1) < 1e-9, 'identity homography');

// calendar and mail links
const ev = [{ uid: 'p1-6m', date: '2027-03-01', title: 'جواز السفر: نافذة التجديد تُفتح، Passeport : renouvellement possible, a long title to force folding past seventy five octets', note: 'Renouvelable 6 mois avant expiration.\nSource: consulat', alarmDays: [1, 0] }];
const cal = L.ics(ev, 'Awraqi');
ok(cal.startsWith('BEGIN:VCALENDAR\r\n') && cal.endsWith('END:VCALENDAR\r\n'), 'ics wrapper with CRLF');
ok(/DTSTART;VALUE=DATE:20270301/.test(cal) && /DTEND;VALUE=DATE:20270302/.test(cal), 'all-day event, end is the next day');
ok(/TRIGGER:-P0DT15H/.test(cal) && /TRIGGER:PT9H/.test(cal), 'alarms at 9:00 the day before and on the day');
ok(cal.split('\r\n').every((l) => Buffer.byteLength(l) <= 75), 'every line folded to 75 octets or less');
ok(/DESCRIPTION:Renouvelable 6 mois avant expiration\.\\nSource: consulat/.test(cal.replace(/\r\n /g, '')), 'newlines escaped in text');
ok(L.google(ev[0]).startsWith('https://calendar.google.com/calendar/render?action=TEMPLATE&text=') && L.google(ev[0]).includes('&dates=20270301/20270302'), 'Google Calendar one-tap link');
ok(L.outlook(ev[0]).startsWith('https://outlook.live.com/calendar/0/deeplink/compose?') && L.outlook(ev[0]).includes('startdt=2027-03-01') && L.outlook(ev[0], true).includes('outlook.office.com'), 'Outlook personal and work links');
ok(L.gmail('a@b.co', 'Sujet', 'Corps').includes('view=cm&fs=1&to=a%40b.co&su=Sujet&body=Corps'), 'Gmail compose link');
ok(L.outlookMail('', 'S', 'B').startsWith('https://outlook.live.com/mail/0/deeplink/compose?to=&subject=S&body=B'), 'Outlook compose link');
ok(L.mailto('a@b.co', 'S', 'B') === 'mailto:a%40b.co?subject=S&body=B', 'mailto');
ok(L.whatsapp('مرحبا') === 'https://wa.me/?text=' + encodeURIComponent('مرحبا') && L.whatsapp('x', '+974 5555') === 'https://wa.me/9745555?text=x', 'wa.me with and without a number');
ok(L.validEmail('') && L.validEmail('a.b@c.dz') && !L.validEmail('a@b') && !L.validEmail('x y@c.dz') && L.validEmail('a@b.fr, c@d.qa'), 'email check');
if (out) fs.writeFileSync(path.join(out, 'sample.ics'), cal);
console.log('engines: ' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
