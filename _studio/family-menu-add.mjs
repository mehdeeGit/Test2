// Adds family apps to the "Family and home" column of every site menu (right after Daftar Bayti), to the footer's
// Solutions column, and their Arabic and French menu words to each page's N dictionary (right after xDbS).
// Idempotent: an app already in a page's menu is left alone. Add a new app to APPS and run again:
//   node _studio/family-menu-add.mjs && node _studio/build.mjs && node _privacy/build.mjs
// The studio and privacy pages take their menu from solutions/family/index.html, so rebuild them after.
// Works beside _studio/menu-add.mjs (the Business column): the two touch different anchors and can run in any order.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const APPS = [
  { slug: 'awraqi', name: 'Awraqi', key: 'xAwr', keyS: 'xAwrS', en: 'Papers safe for Algerians abroad', ar: ['أوراقي', 'خزنة الأوراق للجزائريين في الخارج'], fr: ['Awraqi', 'Coffre à papiers des Algériens de l’étranger'] },
];
const skip = new Set(['node_modules', '.git', '_studio', '_privacy', '_tanbih']);
const files = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (skip.has(e.name)) continue; const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name === 'index.html') files.push(p); } })(ROOT);
const MENU = '<small data-t="xDbS">Home and car renewals</small></a>';
const FOOT = '<a href="/solutions/family/daftar-bayti/" data-t="xDb">Daftar Bayti</a>';
// the business and sports pages carry a static English menu with no data-t: add the same entry there, in English
const PLAIN = '<a href="/solutions/family/daftar-bayti/"><b>Daftar Bayti</b><small>Home and car renewals</small></a>';
let changed = 0;
for (const f of files) {
  let s = fs.readFileSync(f, 'utf8'); const before = s;
  for (const a of APPS) {
    const href = '/solutions/family/' + a.slug + '/';
    if (s.includes(MENU) && !s.includes(`<a href="${href}"><b data-t="${a.key}">`) && !s.includes(`<a href="${href}" aria-current="page"><b data-t="${a.key}">`)) {
      s = s.split(MENU).join(MENU + `<a href="${href}"><b data-t="${a.key}">${a.name}</b><small data-t="${a.keyS}">${a.en}</small></a>`);
    }
    if (s.includes(PLAIN) && !s.includes(`<a href="${href}"><b>${a.name}</b>`)) s = s.split(PLAIN).join(PLAIN + `<a href="${href}"><b>${a.name}</b><small>${a.en}</small></a>`);
    if (s.includes(FOOT) && !s.includes(`<a href="${href}" data-t="${a.key}">`)) s = s.split(FOOT).join(FOOT + `<a href="${href}" data-t="${a.key}">${a.name}</a>`);
    if (s.includes(`data-t="${a.key}"`) && !s.includes(`"${a.keyS}":`)) {
      s = s.replace(/"xDbS":"([^"]*)"/g, (m, v) => { const w = /[\u0600-\u06FF]/.test(v) ? a.ar : a.fr; return m + `,"${a.key}":"${w[0]}","${a.keyS}":"${w[1]}"`; });
    }
  }
  if (s !== before) { fs.writeFileSync(f, s); changed++; }
}
console.log('family-menu-add: ' + changed + ' pages updated, ' + files.length + ' scanned');
