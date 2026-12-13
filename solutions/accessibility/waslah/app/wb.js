/* Waslah Check bookmark: runs in the page the person is looking at, after its scripts and styles have loaded.
   Loads axe-core (MPL-2.0, served from our own site) and Waslah's own language and right-to-left checks, runs them, shows a
   small panel, and on "Open the report" opens the Waslah app and hands it the results by postMessage, only to that window
   and only after it says it is ready. Nothing is sent to any server. The page's address is passed without its query string
   or #fragment, which can hold private tokens. The panel lives in a shadow root and is left out of the checks. */
(function () {
  'use strict';
  if (window.__waslahPanel) { try { window.__waslahPanel.focus(); } catch (e) { /* gone */ } return; }
  const me = document.currentScript; if (!me) return;
  const src = new URL(me.src), base = new URL('./', src), app = new URL('./', src).href;
  const L = ['en', 'ar', 'fr'].includes(src.searchParams.get('l')) ? src.searchParams.get('l') : 'en';
  const W = {
    en: { name: 'Waslah Check', run: 'Checking this page…', done: 'Done: {f} problems and {c} things to check by hand.', open: 'Open the report', close: 'Close', fail: 'The check could not run on this page.', blocked: 'This site blocks outside scripts, so the check cannot run here. Use the address check or paste the HTML instead.', popup: 'Your browser blocked the report window. Allow pop-ups for this site, then try again.' },
    ar: { name: 'وصلة', run: 'جارٍ فحص هذه الصفحة…', done: 'انتهى: {f} مشكلة و{c} تحتاج فحصًا يدويًا.', open: 'افتح التقرير', close: 'إغلاق', fail: 'تعذّر تشغيل الفحص في هذه الصفحة.', blocked: 'هذا الموقع يمنع البرمجيات الخارجية، فلا يمكن تشغيل الفحص هنا. استخدم فحص العنوان أو الصق شيفرة HTML.', popup: 'منع المتصفح نافذة التقرير. اسمح بالنوافذ المنبثقة لهذا الموقع ثم حاول مجددًا.' },
    fr: { name: 'Waslah Check', run: 'Vérification de cette page…', done: 'Terminé : {f} problèmes et {c} points à vérifier à la main.', open: 'Ouvrir le rapport', close: 'Fermer', fail: 'La vérification n’a pas pu se lancer sur cette page.', blocked: 'Ce site bloque les scripts externes : la vérification ne peut pas se lancer ici. Utilisez la vérification par adresse ou collez le HTML.', popup: 'Votre navigateur a bloqué la fenêtre du rapport. Autorisez les fenêtres pour ce site, puis réessayez.' },
  }[L];

  // ---- the panel ----
  const host = document.createElement('div'); host.id = 'waslah-check-panel';
  const root = host.attachShadow({ mode: 'open' });
  const css = ':host{all:initial}.p{position:fixed;z-index:2147483647;bottom:16px;inset-inline-end:16px;max-width:min(380px,calc(100vw - 32px));background:#fff;color:#141A26;border:2px solid #1D4ED8;border-radius:14px;padding:14px 16px;font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans Arabic",sans-serif;box-shadow:0 12px 32px rgba(0,0,0,.25)}'
    + 'b{display:block;margin-bottom:4px}p{margin:0 0 10px}.r{display:flex;gap:8px;flex-wrap:wrap}button{min-height:48px;min-width:48px;padding:0 16px;border-radius:10px;border:2px solid #1D4ED8;background:#fff;color:#1D4ED8;font:inherit;font-weight:700;cursor:pointer}'
    + 'button.m{background:#1D4ED8;color:#fff}button:focus-visible{outline:3px solid #B4410C;outline-offset:2px}[hidden]{display:none}';
  try { const sh = new CSSStyleSheet(); sh.replaceSync(css); root.adoptedStyleSheets = [sh]; } catch (e) { const st = document.createElement('style'); st.textContent = css; root.append(st); }
  const p = document.createElement('div'); p.className = 'p'; p.setAttribute('role', 'region'); p.setAttribute('aria-label', W.name); p.lang = L; p.dir = L === 'ar' ? 'rtl' : 'ltr'; p.tabIndex = -1;
  const h = document.createElement('b'); h.textContent = W.name;
  const msg = document.createElement('p'); msg.setAttribute('role', 'status'); msg.textContent = W.run;
  const row = document.createElement('div'); row.className = 'r';
  const open = document.createElement('button'); open.type = 'button'; open.className = 'm'; open.textContent = W.open; open.hidden = true;
  const close = document.createElement('button'); close.type = 'button'; close.textContent = W.close;
  row.append(open, close); p.append(h, msg, row); root.append(p);
  (document.body || document.documentElement).append(host);
  window.__waslahPanel = p; p.focus();
  let data = null, win = null;
  const onMsg = (e) => { if (!win || e.source !== win || !e.data || e.data.waslah !== 'ready' || !data) return; win.postMessage({ waslah: 'result', data }, base.origin); };
  window.addEventListener('message', onMsg);
  close.addEventListener('click', () => { window.removeEventListener('message', onMsg); host.remove(); window.__waslahPanel = null; });
  open.addEventListener('click', () => { win = window.open(app + '?lang=' + L + '#from=bm', '_blank'); if (!win) msg.textContent = W.popup; });

  // ---- load the checkers from our site, then run them ----
  const load = (file) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL(file, base).href; s.onload = ok; s.onerror = no; (document.head || document.documentElement).append(s); });
  const cut = (v, n) => String(v == null ? '' : v).slice(0, n);
  (async () => {
    try {
      if (!window.WaslahChecks) await load('checks.js?v=1');
      if (!window.axe) await load('axe.min.js?v=4.14.1');
    } catch (e) { msg.textContent = W.blocked; return; }
    try {
      const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
      const res = await window.axe.run({ exclude: [['#waslah-check-panel']] }, { runOnly: { type: 'tag', values: tags }, resultTypes: ['violations', 'incomplete'] });
      const pick = (list) => list.slice(0, 120).map((r) => ({ id: r.id, impact: r.impact, tags: r.tags.filter((x) => /^wcag\d{3,4}$|^best-practice$/.test(x)), help: cut(r.help, 200), helpUrl: cut(String(r.helpUrl || '').split('?')[0], 200), n: r.nodes.length,
        nodes: r.nodes.slice(0, 40).map((n) => ({ html: cut(n.html, 340), target: cut((n.target || []).map(String).join(' '), 200), summary: cut(n.failureSummary, 400) })) }));
      const ours = window.WaslahChecks.run(document);
      data = { axe: window.axe.version, url: location.origin + location.pathname, when: Date.now(), rules: window.axe.getRules(tags).length, violations: pick(res.violations), incomplete: pick(res.incomplete), ours: ours.findings, facts: ours.facts };
      const f = res.violations.reduce((a, r) => a + r.nodes.length, 0), c = res.incomplete.reduce((a, r) => a + r.nodes.length, 0);
      msg.textContent = W.done.replace('{f}', f).replace('{c}', c); open.hidden = false; open.focus();
    } catch (e) { msg.textContent = W.fail; }
  })();
})();
