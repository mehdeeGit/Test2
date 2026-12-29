// Cache-bust check: a changed file must reach phones that already have the old one.
// Usage: node tools/check-cachebust.mjs [base-ref]   (default origin/main; the workflow passes the PR base or the previous push)
// Fails when, between base and HEAD:
//   1. a served file changed but a page, script, stylesheet or service worker still links it with the same ?v= value;
//   2. a file an app's service worker covers changed (any file in the app's folder, or a file named in sw.js) but the
//      worker's CACHE name did not change, so installed copies would keep the old files.
// And, on the current files (whatever changed):
//   3. a service worker and its app's index.html name the same file with different ?v= values (the offline copy would be stale).
// Only text files tracked by git are read; nothing is fetched.
import { execFileSync } from 'node:child_process';
import { posix } from 'node:path';

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 64 << 20 });
const show = (ref, f) => { try { return git('show', `${ref}:${f}`); } catch { return null; } };
const base = process.argv[2] || process.env.BASE_REF || 'origin/main';
let baseSha;
try { baseSha = git('merge-base', base, 'HEAD').trim(); } catch { baseSha = base; }

const SKIP = /^(\.claude|\.github|tools)\//;
const changed = git('diff', '--name-only', '--diff-filter=AMR', baseSha, 'HEAD').split('\n').filter((f) => f && !SKIP.test(f));
const changedSet = new Set(changed);
const tracked = git('ls-files').split('\n').filter((f) => f && !SKIP.test(f));
const TEXT = /\.(html|js|mjs|css|webmanifest)$/;
const REF = /(["'(=\s])((?:\/|\.{1,2}\/|[\w-])[\w./-]*?\.(?:js|mjs|css|json|svg|png|webp|avif|jpe?g|woff2?|webmanifest|ico))\?v=([\w.-]+)/g;

const resolveRef = (from, ref) => {
  const p = ref.startsWith('/') ? ref.slice(1) : posix.join(posix.dirname(from), ref);
  return posix.normalize(p);
};
const refsIn = (file, text) => {
  const out = new Map(); // target -> Set of versions
  if (!text) return out;
  for (const m of text.matchAll(REF)) {
    if (/^(https?:)?\/\//.test(m[2])) continue;
    const t = resolveRef(file, m[2]);
    if (!out.has(t)) out.set(t, new Set());
    out.get(t).add(m[3]);
  }
  return out;
};
const errors = [];

// 1. ?v= bumped wherever a changed file is linked
const changedServed = changed.filter((f) => !/\.html$/.test(f) && !/(^|\/)sw\.js$/.test(f));
if (changedServed.length) {
  for (const f of tracked.filter((x) => TEXT.test(x))) {
    const now = refsIn(f, show('HEAD', f));
    let before = null;
    for (const [t, vers] of now) {
      if (!changedSet.has(t) || t === f) continue;
      before ??= refsIn(f, show(baseSha, f));
      const old = before.get(t);
      if (!old) continue; // a new link: nothing cached under it yet
      for (const v of vers) if (old.has(v)) errors.push(`${t} changed, but ${f} still links it as ?v=${v}: bump the number`);
    }
  }
}

// 2. service worker cache name bumped
const cacheName = (txt) => (txt && (txt.match(/\b(?:const|let|var)\s+CACHE\w*\s*=\s*['"`]([^'"`]+)['"`]/) || [])[1]) || null;
for (const sw of tracked.filter((f) => /(^|\/)sw\.js$/.test(f))) {
  const dir = posix.dirname(sw) + '/';
  const head = show('HEAD', sw), old = show(baseSha, sw);
  if (!old) continue; // new worker
  const named = new Set([...refsIn(sw, head).keys()]);
  for (const m of head.matchAll(/['"`](\/[\w./-]+\.\w+)['"`]/g)) named.add(m[1].slice(1));
  const hits = changed.filter((f) => f !== sw && (f.startsWith(dir) || named.has(f)));
  if (!hits.length) continue;
  const a = cacheName(old), b = cacheName(head);
  if (!b) { console.log(`note: ${sw} has no CACHE name constant; not checked`); continue; }
  if (a === b) errors.push(`${hits.slice(0, 3).join(', ')}${hits.length > 3 ? ' …' : ''} changed, but ${sw} still uses cache '${b}': bump it`);
}

// 3. service worker and its page agree on ?v= values
for (const sw of tracked.filter((f) => /(^|\/)sw\.js$/.test(f))) {
  const page = posix.dirname(sw) + '/index.html';
  const inSw = refsIn(sw, show('HEAD', sw)), inPage = refsIn(page, show('HEAD', page));
  for (const [t, v] of inSw) {
    const pv = inPage.get(t);
    if (pv && ![...v].some((x) => pv.has(x))) errors.push(`${sw} caches ${t}?v=${[...v].join('/')} but ${page} links ?v=${[...pv].join('/')}: make them match`);
  }
}

console.log(`cache-bust check against ${baseSha.slice(0, 7)}: ${changed.length} changed files`);
if (errors.length) { for (const e of [...new Set(errors)]) console.log('FAIL ' + e); process.exit(1); }
console.log('ok');
