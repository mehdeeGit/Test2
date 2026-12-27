// Adds Education (Himma) to every site menu and footer: an "Education" heading with Himma under the Faith and culture
// column of the Solutions menu (right after Zakati), an "Education" link in the footer's Solutions column, and the Arabic
// and French words to each page's N dictionary (right after xZakS). The Arabic name is always «همّة», never «الهمّة».
// Idempotent: a page that already has the entry is left alone.
//   node _studio/edu-menu-add.mjs [--site <auress-apps>/site]
//   then: node _studio/build.mjs && node _privacy/build.mjs && node _tanbih/build.mjs && node _education/build.mjs
//         && node _studio/search-build.mjs --site ... (and in auress-apps: node tools/home-i18n-build.mjs)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2), SITE = argv.includes('--site') ? path.resolve(argv[argv.indexOf('--site') + 1]) : null;
const W = { xEduH: { en: 'Education', ar: 'التعليم', fr: 'Éducation' }, xHim: { en: 'Himma', ar: 'همّة', fr: 'Himma' }, xHimS: { en: 'Exam revision for students in Algeria', ar: 'مراجعة الامتحانات لتلاميذ الجزائر', fr: 'Réviser ses examens en Algérie' } };
const skip = new Set(['node_modules', '.git', '_studio', '_privacy', '_tanbih', '_education', 'handover']);
const list = (root) => { const out = []; (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (skip.has(e.name)) continue; const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/^(index|404)\.html$/.test(e.name)) out.push(p); } })(root); return out; };
const ZAK = /<a href="\/solutions\/faith\/zakati\/"><b( data-t="xZak")?>Zakati<\/b><small( data-t="xZakS")?>[^<]*<\/small><\/a>/;
function addWords(s) {
  if (/"xHimS":/.test(s)) return s;
  return s.replace(/"xZakS":(\s*)"([^"]*)"/g, (m, sp, v) => { const l = /[\u0600-\u06FF]/.test(v) ? 'ar' : 'fr'; return m + ['xEduH', 'xHim', 'xHimS'].map((k) => ',' + (sp ? ' ' : '') + '"' + k + '":' + sp + '"' + W[k][l] + '"').join(''); });
}
let changed = 0; const out = [];
for (const f of list(ROOT).concat(SITE ? list(SITE) : [])) {
  let s = fs.readFileSync(f, 'utf8'); const before = s;
  // the Solutions menu
  if (!s.includes('href="/solutions/education/"><b')) s = s.replace(ZAK, (m, a) => { const dt = (k) => (a ? ' data-t="' + k + '"' : '');
    return m + `<h4 style="margin-top:16px"${dt('xEduH')}>Education</h4><a href="/solutions/education/"><b${dt('xHim')}>Himma</b><small${dt('xHimS')}>${W.xHimS.en}</small></a>`; });
  // the footer's Solutions column
  const i = s.indexOf('<footer'), j = s.indexOf('</footer>', i);
  if (i >= 0 && j > i) {
    let ft = s.slice(i, j);
    if (!ft.includes('/solutions/education/')) {
      const fam = /<a href="\/solutions\/family\/"( data-t="xFamH")?>Family and home<\/a>/;
      if (fam.test(ft)) ft = ft.replace(fam, (m, a) => m + `<a href="/solutions/education/"${a ? ' data-t="xEduH"' : ''}>Education</a>`);
      else ft = ft.replace(/<a href="[^"]*solutions\/sports\/beenatna\/"[^>]*>Beenatna<\/a>/, (m) => '<a href="/solutions/education/">Education</a>' + m);
      s = s.slice(0, i) + ft + s.slice(j);
    }
  }
  s = addWords(s);
  if (s !== before) { fs.writeFileSync(f, s); changed++; out.push(path.relative(path.join(ROOT, '..'), f)); }
}
console.log('edu-menu-add: ' + changed + ' files changed' + (changed ? '\n  ' + out.join('\n  ') : ''));
