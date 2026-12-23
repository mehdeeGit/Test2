// Adds business apps to the Business column of every site menu, just before "All business apps",
// and their Arabic and French menu words to each page's N dictionary (right after xSandS).
// Idempotent: an app already in a page's menu is left alone. Add a new app to APPS and run again:
//   node _studio/menu-add.mjs && node _studio/build.mjs && node _privacy/build.mjs
// The studio and privacy pages take their menu from solutions/family/index.html, so rebuild them after.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const APPS = [
  { slug: 'tanbih', name: 'Tanbih', key: 'xTanS', en: 'Algerian tax and CNAS deadlines', fr: 'Échéances fiscales et CNAS, Algérie', ar: 'مواعيد تسديد الضرائب والضمان الاجتماعي، الجزائر' },
];
const skip = new Set(['node_modules', '.git', '_studio', '_privacy', '_tanbih']);
const files = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (skip.has(e.name)) continue; const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name === 'index.html') files.push(p); } })(ROOT);
const ALL = /<a href=(["'])\/solutions\/business\/\1><b( data-t="xAllBiz")?>All business apps<\/b>/g;
const SANDOUQ = { fr: 'Caisse des restaurants · Accès anticipé', ar: 'دفتر الصندوق للمطاعم · وصول مبكر' };
// adds "key":"word" after the anchor key (default xSandS) in each AR/FR dictionary, keeping the page's own spacing (": " or ":")
function addWords(s, key, w, anchor = 'xSandS') {
  if (new RegExp('"' + key + '":').test(s)) return s;
  return s.replace(new RegExp('"' + anchor + '":(\\s*)"([^"]*)"', 'g'), (m, sp, v) => m + ',' + (sp ? ' ' : '') + '"' + key + '":' + sp + '"' + (/[\u0600-\u06FF]/.test(v) ? w.ar : w.fr) + '"');
}
let changed = 0;
for (const f of files) {
  let s = fs.readFileSync(f, 'utf8'); const before = s;
  for (const a of APPS) {
    const href = '/solutions/business/' + a.slug + '/';
    if (!s.includes('href="' + href + '"><b>' + a.name + '</b><small') && !s.includes("href='" + href + "'><b>" + a.name + '</b><small')) {
      s = s.replace(ALL, (m, q, dt) => `<a href=${q}${href}${q}><b>${a.name}</b><small${dt ? ` data-t="${a.key}"` : ''}>${a.en}</small></a>` + m);
    }
    if (s.includes(`data-t="${a.key}"`) && !new RegExp('"' + a.key + '":').test(s)) s = addWords(s, a.key, a);
  }
  // pages whose dictionaries never got Sandouq's words (older generators): add them after Fatoora's, then the apps above after them
  if (s.includes('data-t="xSandS"') && !/"xSandS":/.test(s)) { s = addWords(s, 'xSandS', SANDOUQ, 'xFatS'); for (const a of APPS) if (s.includes(`data-t="${a.key}"`)) s = addWords(s, a.key, a); }
  if (s !== before) { fs.writeFileSync(f, s); changed++; }
}
console.log('menu-add: ' + changed + ' pages updated, ' + files.length + ' scanned');
