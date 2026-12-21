/* Waslah Check bookmark: runs in the page the person is looking at, after its scripts and styles have loaded.
   Loads axe-core (MPL-2.0, served from our own site) and Waslah's own language and right-to-left checks, runs them, shows a
   small panel, and on "Open the report" opens the Waslah app and hands it the results by postMessage, only to that window
   and only after it says it is ready. Its files come from our site with referrerPolicy no-referrer (the page's address is not
   sent with them); the page's content and the results are never sent to any server. The page's address is passed to the
   report without its query string or #fragment, which can hold private tokens. The panel lives in a shadow root and is left out of the checks. */
(function () {
  'use strict';
  if (window.__waslahPanel) { try { window.__waslahPanel.focus(); } catch (e) { /* gone */ } return; }
  const me = document.currentScript; if (!me) return;
  const src = new URL(me.src), base = new URL('./', src), app = new URL('./', src).href;
  const L = ['en', 'ar', 'fr'].includes(src.searchParams.get('l')) ? src.searchParams.get('l') : 'en';
  const W = {
    en: { name: 'Waslah Check', run: 'Checking this page\u2026', done: 'Done: {f} problems and {c} things to check by hand.', open: 'Open the report', close: 'Close', fail: 'The check could not run on this page.', blocked: 'This site blocks outside scripts, so the check cannot run here. Use the address check or paste the HTML instead.', popup: 'Your browser blocked the report window. Allow pop-ups for this site, then try again.' },
    ar: { name: '\u0648\u0635\u0644\u0629', run: '\u062c\u0627\u0631\u064d \u0641\u062d\u0635 \u0647\u0630\u0647 \u0627\u0644\u0635\u0641\u062d\u0629\u2026', done: '\u0627\u0646\u062a\u0647\u0649: {f} \u0645\u0634\u0643\u0644\u0629 \u0648{c} \u062a\u062d\u062a\u0627\u062c \u0641\u062d\u0635\u064b\u0627 \u064a\u062f\u0648\u064a\u064b\u0627.', open: '\u0627\u0641\u062a\u062d \u0627\u0644\u062a\u0642\u0631\u064a\u0631', close: '\u0625\u063a\u0644\u0627\u0642', fail: '\u062a\u0639\u0630\u0651\u0631 \u062a\u0634\u063a\u064a\u0644 \u0627\u0644\u0641\u062d\u0635 \u0641\u064a \u0647\u0630\u0647 \u0627\u0644\u0635\u0641\u062d\u0629.', blocked: '\u0647\u0630\u0627 \u0627\u0644\u0645\u0648\u0642\u0639 \u064a\u0645\u0646\u0639 \u0627\u0644\u0628\u0631\u0645\u062c\u064a\u0627\u062a \u0627\u0644\u062e\u0627\u0631\u062c\u064a\u0629\u060c \u0641\u0644\u0627 \u064a\u0645\u0643\u0646 \u062a\u0634\u063a\u064a\u0644 \u0627\u0644\u0641\u062d\u0635 \u0647\u0646\u0627. \u0627\u0633\u062a\u062e\u062f\u0645 \u0641\u062d\u0635 \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0623\u0648 \u0627\u0644\u0635\u0642 \u0634\u064a\u0641\u0631\u0629 HTML.', popup: '\u0645\u0646\u0639 \u0627\u0644\u0645\u062a\u0635\u0641\u062d \u0646\u0627\u0641\u0630\u0629 \u0627\u0644\u062a\u0642\u0631\u064a\u0631. \u0627\u0633\u0645\u062d \u0628\u0627\u0644\u0646\u0648\u0627\u0641\u0630 \u0627\u0644\u0645\u0646\u0628\u062b\u0642\u0629 \u0644\u0647\u0630\u0627 \u0627\u0644\u0645\u0648\u0642\u0639 \u062b\u0645 \u062d\u0627\u0648\u0644 \u0645\u062c\u062f\u062f\u064b\u0627.' },
    fr: { name: 'Waslah Check', run: 'V\u00e9rification de cette page\u2026', done: 'Termin\u00e9 : {f} probl\u00e8mes et {c} points \u00e0 v\u00e9rifier \u00e0 la main.', open: 'Ouvrir le rapport', close: 'Fermer', fail: 'La v\u00e9rification n\u2019a pas pu se lancer sur cette page.', blocked: 'Ce site bloque les scripts externes : la v\u00e9rification ne peut pas se lancer ici. Utilisez la v\u00e9rification par adresse ou collez le HTML.', popup: 'Votre navigateur a bloqu\u00e9 la fen\u00eatre du rapport. Autorisez les fen\u00eatres pour ce site, puis r\u00e9essayez.' },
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
  const back = document.activeElement; // focus goes back here when the panel closes
  (document.body || document.documentElement).append(host);
  window.__waslahPanel = p; p.focus();
  let data = null, win = null;
  const onMsg = (e) => { if (!win || e.source !== win || !e.data || e.data.waslah !== 'ready' || !data) return; win.postMessage({ waslah: 'result', data }, base.origin); };
  window.addEventListener('message', onMsg);
  const shut = () => { window.removeEventListener('message', onMsg); host.remove(); window.__waslahPanel = null; try { if (back && back.isConnected && back.focus) back.focus(); } catch (e) { /* nothing to return to */ } };
  close.addEventListener('click', shut);
  p.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); shut(); } });
  open.addEventListener('click', () => { win = window.open(app + '?lang=' + L + '#from=bm&o=' + encodeURIComponent(location.origin), '_blank'); if (!win) msg.textContent = W.popup; });

  // ---- load the checkers from our site, then run them ----
  const load = (file) => new Promise((ok, no) => { const s = document.createElement('script'); s.charset = 'utf-8'; s.referrerPolicy = 'no-referrer'; s.src = new URL(file, base).href; s.onload = () => { s.remove(); ok(); }; s.onerror = no; (document.head || document.documentElement).append(s); });
  const cut = (v, n) => String(v == null ? '' : v).slice(0, n);
  (async () => {
    // Always our own copies, never an axe or WaslahChecks the page already has; the page's own ones are put back after.
    let axe, checks; const had = { axe: window.axe, wc: window.WaslahChecks };
    try {
      window.WaslahChecks = undefined; await load('checks.js?v=2'); checks = window.WaslahChecks;
      window.axe = undefined; await load('axe.min.js?v=4.14.1'); axe = window.axe;
    } catch (e) { msg.textContent = W.blocked; return; } finally { window.axe = had.axe; window.WaslahChecks = had.wc; }
    if (!axe || !checks) { msg.textContent = W.fail; return; }
    try {
      const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
      const res = await axe.run({ exclude: [['#waslah-check-panel']] }, { runOnly: { type: 'tag', values: tags }, resultTypes: ['violations', 'incomplete'] });
      const pick = (list) => list.slice(0, 120).map((r) => ({ id: r.id, impact: r.impact, tags: r.tags.filter((x) => /^wcag\d{3,4}$|^best-practice$/.test(x)), help: cut(r.help, 200), helpUrl: cut(String(r.helpUrl || '').split('?')[0], 200), n: r.nodes.length,
        nodes: r.nodes.slice(0, 40).map((n) => ({ html: cut(n.html, 340), target: cut((n.target || []).map(String).join(' '), 200), summary: cut(n.failureSummary, 400) })) }));
      const ours = checks.run(document);
      data = { axe: axe.version, url: location.origin + location.pathname, when: Date.now(), rules: axe.getRules(tags).length, violations: pick(res.violations), incomplete: pick(res.incomplete), ours: ours.findings, facts: ours.facts };
      const f = res.violations.reduce((a, r) => a + r.nodes.length, 0), c = res.incomplete.reduce((a, r) => a + r.nodes.length, 0);
      msg.textContent = W.done.replace('{f}', f).replace('{c}', c); open.hidden = false; open.focus();
    } catch (e) { msg.textContent = W.fail; }
  })();
})();
