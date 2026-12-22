// Tanbih builder. Run after any change to solutions/business/tanbih/rules/deadlines-dz.json (a DGI extension, a new rule):
//   node _tanbih/build.mjs
// It writes, from the rules file and the same engine the app uses:
//   solutions/business/tanbih/cal/<profile>[-e1|-e10]-<fr|ar|en>.ics   the subscribable calendars (static: GitHub Pages serves them,
//       the auress-biz Worker passes /solutions/business/* through). Google, Outlook and Apple re-read them about every 12 to 24 hours,
//       so an extension reaches every subscriber's phone without anyone doing anything.
//   solutions/business/tanbih/app/rules.js   the rules as a script, so the app works offline from its first open
//   solutions/business/tanbih/index.html     the product page (EN/AR/FR), with the site header, menu and footer of solutions/family/
// No dependencies. Idempotent: running it twice gives the same files.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'solutions/business/tanbih');
const require = createRequire(import.meta.url);
const TB = require(path.join(DIR, 'engine.js'));
const R = JSON.parse(fs.readFileSync(path.join(DIR, 'rules/deadlines-dz.json'), 'utf8'));
const ORIGIN = 'https://auresslabs.com', BASE = '/solutions/business/tanbih/';

// ---- checks: a rules file that breaks these never reaches a calendar
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const fail = (m) => { console.error('rules: ' + m); process.exit(1); };
if (!ISO.test(R.checked)) fail('checked');
const ids = new Set();
for (const o of R.obligations) {
  if (ids.has(o.id)) fail('duplicate id ' + o.id); ids.add(o.id);
  if (!ISO.test(o.checked || '')) fail(o.id + ': checked');
  if (!o.legal) fail(o.id + ': legal basis missing');
  if (!(o.src || []).length || o.src.some((k) => !R.sources[k])) fail(o.id + ': unknown source');
  for (const l of ['fr', 'ar', 'en']) if (!o.title[l] || !o.who[l] || !o.period[l]) fail(o.id + ': missing ' + l);
  if (!R.families[o.family]) fail(o.id + ': family');
  if (o.penalty && !R.penalties[o.penalty]) fail(o.id + ': penalty');
}
for (const v of R.overrides) { if (!ISO.test(v.date) || !R.sources[v.src] || !ids.has(v.key.split(':')[0])) fail('override ' + v.key); }
for (const s of Object.values(R.sources)) if (!/^https:\/\//.test(s.url)) fail('source url ' + s.url);
for (const [k, v] of Object.entries((R.holidays && R.holidays.confirmed) || {})) if (!/^\d{4}-\d{1,2}-\d{1,2}$/.test(k) || !ISO.test(v.date || '') || !R.sources[v.src]) fail('confirmed holiday ' + k);
for (const o of R.obligations) if (!(o.stale_days > 0 && o.stale_days <= 365)) fail(o.id + ': stale_days');
for (const o of R.obligations) if (o.rec.type === 'after' && !ids.has(o.rec.ref)) fail(o.id + ': rec.ref');
// the feeds must always reach at least 12 months past the last check, or subscribers would see the calendar run dry
if (R.horizon.to < TB.addDays(R.checked, 365)) fail('horizon.to ' + R.horizon.to + ' is less than a year after checked ' + R.checked + ': extend it');

// ---- calendar feeds
const W = {
  fr: { extended: 'Prorogé', moved: 'Reporté (jour férié)', estimated: 'date de fête estimée', weekend: 'Tombe un week-end : aucun texte ne reporte l’échéance, déposez avant.', legal: 'Base légale', checked: 'Vérifié le', disclaimer: 'Tanbih (Auress Labs) : information tirée des textes officiels, pas un conseil fiscal. Vérifiez auprès de votre administration ou de votre comptable.' },
  ar: { extended: 'تمديد', moved: 'تأجيل (عطلة رسمية)', estimated: 'تاريخ العيد تقديري', weekend: 'يصادف نهاية الأسبوع: لا نص يؤجل الأجل، أودعوا قبله.', legal: 'السند القانوني', checked: 'تم التحقق في', disclaimer: 'تنبيه (Auress Labs): معلومات من النصوص الرسمية وليست استشارة جبائية. تحققوا لدى إدارتكم أو محاسبكم.' },
  en: { extended: 'Extended', moved: 'Moved (public holiday)', estimated: 'holiday date estimated', weekend: 'Falls on a weekend: no text moves the deadline, file before.', legal: 'Legal basis', checked: 'Checked on', disclaimer: 'Tanbih (Auress Labs): information from the official texts, not tax advice. Check with your tax office or accountant.' },
};
const NAME = { fr: 'Tanbih · échéances', ar: 'تنبيه · الآجال', en: 'Tanbih · deadlines' };
const EMP = { none: '', small: '-e1', large: '-e10' };
const feeds = [];
for (const p of Object.keys(R.profiles)) for (const e of p === 'ae' ? ['none'] : ['none', 'small', 'large']) feeds.push({ p, e, file: p + EMP[e] });
fs.mkdirSync(path.join(DIR, 'cal'), { recursive: true });
const from = TB.addDays(R.checked, -31), to = R.horizon.to;
let n = 0;
const keep = new Set();
for (const f of feeds) for (const lang of ['fr', 'ar', 'en']) {
  const list = TB.instances(R, { profile: f.p, employer: f.e, from, to, today: R.checked });
  const name = NAME[lang] + ' · ' + R.profiles[f.p][lang];
  const body = TB.ics(R, list, { lang, words: W[lang], name, desc: W[lang].disclaimer, url: ORIGIN + BASE + 'app/?lang=' + lang, uidSuffix: '-' + f.file + '-' + lang });
  const file = f.file + '-' + lang + '.ics'; keep.add(file);
  fs.writeFileSync(path.join(DIR, 'cal', file), body); n++;
}
for (const f of fs.readdirSync(path.join(DIR, 'cal'))) if (f.endsWith('.ics') && !keep.has(f)) fs.unlinkSync(path.join(DIR, 'cal', f));
// the list of feeds, for the app and the page
fs.writeFileSync(path.join(DIR, 'app/rules.js'), '/* generated by _tanbih/build.mjs from rules/deadlines-dz.json: do not edit */\nself.TANBIH_RULES=' + JSON.stringify(R).replace(/</g, '\\u003c') + ';\n');
console.log('feeds: ' + n + ' calendars, ' + from + ' to ' + to);

// ---- product page
const pageMod = path.join(ROOT, '_tanbih/page.mjs');
if (fs.existsSync(pageMod)) { const { buildPage } = await import(pageMod); buildPage({ ROOT, DIR, R, TB }); console.log('page: solutions/business/tanbih/index.html'); }
