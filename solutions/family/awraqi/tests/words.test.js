// Every English UI string passed to t('...') in the app code must have an Arabic and a French entry.
// Usage: node tests/words.test.js   (fails, listing the strings, if any is missing)
const fs = require('fs'), path = require('path');
const APP = path.join(__dirname, '..', 'app');
const vm = require('vm'); const box = { window: {} }; box.window.window = box.window; vm.createContext(box);
for (const l of ['ar', 'fr']) vm.runInContext(fs.readFileSync(path.join(APP, 'words/' + l + '.js'), 'utf8').replace(/^window\.AW_W=window\.AW_W\|\|\{\};AW_W\./m, 'window.AW_W=window.AW_W||{};window.AW_W.'), box);
const window = box.window;
const W = window.AW_W, files = ['app.js', 'guides.js', 'tools.js', 'places.js'].map((f) => path.join(APP, f));
const keys = new Set();
for (const f of files) { const s = fs.readFileSync(f, 'utf8');
  for (const m of s.matchAll(/\bt\(\s*'((?:[^'\\]|\\.)*)'/g)) keys.add(m[1].replace(/\\'/g, "'").replace(/\\\\/g, '\\'));
  // labels handed to t() later through a helper: f('key', 'Label', ...) in the editor and similar
  for (const m of s.matchAll(/\bf\(\s*'[a-z]+'\s*,\s*'((?:[^'\\]|\\.)*)'/g)) keys.add(m[1].replace(/\\'/g, "'"));
}
const IGNORE = new Set(['Awraqi', 'Gmail', 'Outlook']); // brand names, same in every language
let fail = 0;
for (const k of [...keys].sort()) { if (IGNORE.has(k)) continue; for (const l of ['ar', 'fr']) if (!Object.prototype.hasOwnProperty.call(W[l], k) || !W[l][k]) { fail++; console.log('MISSING ' + l + ': ' + JSON.stringify(k)); } }
console.log('words: ' + keys.size + ' strings checked, ' + fail + ' missing'); process.exit(fail ? 1 : 0);
