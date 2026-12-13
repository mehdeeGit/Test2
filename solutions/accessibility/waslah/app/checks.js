/* Waslah Check: static accessibility checks on one HTML page.
   Runs on an inert copy of the page (DOMParser): no script on the page runs, no image or style sheet loads. So it sees the
   HTML as sent by the server, not what JavaScript builds later, and it knows colours only where they are written in the
   HTML itself (style="..." or old bgcolor/color attributes). Each check says which WCAG 2.2 success criterion it relates to.
   kind "fail": the HTML shows the problem. kind "check": a likely problem that a person has to confirm.
   Exposes window.WaslahChecks = { run(doc) -> { findings, facts, rulesRun } }. Pure: reads the document, changes nothing. */
(function () {
  'use strict';
  const RULES = {
    'html-lang': ['3.1.1', 'fail', 'serious'], 'html-lang-valid': ['3.1.1', 'fail', 'serious'], 'lang-mismatch': ['3.1.1', 'check', 'moderate'],
    'rtl-dir': ['1.3.2', 'fail', 'serious'], 'lang-part-valid': ['3.1.2', 'fail', 'moderate'], 'doc-title': ['2.4.2', 'fail', 'serious'],
    'meta-viewport': ['1.4.4', 'fail', 'serious'], 'meta-refresh': ['2.2.1', 'fail', 'serious'],
    'img-alt': ['1.1.1', 'fail', 'critical'], 'img-alt-suspicious': ['1.1.1', 'check', 'minor'], 'input-image-alt': ['1.1.1', 'fail', 'critical'],
    'area-alt': ['1.1.1', 'fail', 'critical'], 'svg-img-name': ['1.1.1', 'fail', 'serious'],
    'form-label': ['4.1.2', 'fail', 'critical'], 'button-name': ['4.1.2', 'fail', 'critical'], 'link-name': ['2.4.4', 'fail', 'serious'],
    'link-vague': ['2.4.4', 'check', 'minor'], 'frame-title': ['4.1.2', 'fail', 'serious'], 'aria-hidden-focus': ['4.1.2', 'fail', 'serious'],
    'role-valid': ['4.1.2', 'fail', 'serious'], 'aria-ref': ['4.1.2', 'fail', 'serious'], 'dup-id-ref': ['4.1.2', 'fail', 'serious'],
    'heading-empty': ['2.4.6', 'fail', 'moderate'], 'table-headers': ['1.3.1', 'check', 'moderate'], 'list-li': ['1.3.1', 'fail', 'moderate'],
    'contrast': ['1.4.3', 'fail', 'serious'], 'autoplay': ['1.4.2', 'check', 'serious'], 'blink': ['2.2.2', 'fail', 'serious'],
    'tabindex-positive': ['2.4.3', 'check', 'moderate'], 'autocomplete-valid': ['1.3.5', 'fail', 'serious'], 'focus-outline': ['2.4.7', 'check', 'serious'],
    'bypass': ['2.4.1', 'fail', 'serious'], 'heading-skip': ['bp', 'check', 'moderate'], 'page-h1': ['bp', 'check', 'moderate'], 'landmark-main': ['bp', 'check', 'moderate'],
  };
  const MAX_NODES = 40;
  const ROLES = new Set(('alert alertdialog application article banner blockquote button caption cell checkbox code columnheader combobox comment complementary contentinfo definition deletion dialog directory document emphasis feed figure form generic grid gridcell group heading img insertion link list listbox listitem log main mark marquee math menu menubar menuitem menuitemcheckbox menuitemradio meter navigation none note option paragraph presentation progressbar radio radiogroup region row rowgroup rowheader scrollbar search searchbox separator slider spinbutton status strong subscript superscript suggestion switch tab table tablist tabpanel term textbox time timer toolbar tooltip tree treegrid treeitem doc-abstract doc-acknowledgments doc-afterword doc-appendix doc-backlink doc-biblioentry doc-bibliography doc-biblioref doc-chapter doc-colophon doc-conclusion doc-cover doc-credit doc-credits doc-dedication doc-endnote doc-endnotes doc-epigraph doc-epilogue doc-errata doc-example doc-footnote doc-foreword doc-glossary doc-glossref doc-index doc-introduction doc-noteref doc-notice doc-pagebreak doc-pagelist doc-part doc-preface doc-prologue doc-pullquote doc-qna doc-subtitle doc-tip doc-toc graphics-document graphics-object graphics-symbol').split(' '));
  const AC_TOKENS = new Set(('on off name honorific-prefix given-name additional-name family-name honorific-suffix nickname username new-password current-password one-time-code organization-title organization street-address address-line1 address-line2 address-line3 address-level4 address-level3 address-level2 address-level1 country country-name postal-code cc-name cc-given-name cc-additional-name cc-family-name cc-number cc-exp cc-exp-month cc-exp-year cc-csc cc-type transaction-currency transaction-amount language bday bday-day bday-month bday-year sex url photo tel tel-country-code tel-national tel-area-code tel-local tel-local-prefix tel-local-suffix tel-extension email impp webauthn home work mobile fax pager shipping billing').split(' '));
  const RTL_LANGS = /^(ar|he|iw|fa|ur|ps|sd|ckb|ug|yi|dv)(-|$)/i;
  const LANG_RE = /^[a-z]{2,3}(-[a-z0-9]{1,8})*$/i;
  const VAGUE = new Set(['click here', 'click', 'here', 'more', 'read more', 'learn more', 'link', 'this link', 'details', 'more info', 'continue', 'go',
    '\u0627\u0636\u063a\u0637 \u0647\u0646\u0627', '\u0627\u0646\u0642\u0631 \u0647\u0646\u0627', '\u0647\u0646\u0627', '\u0627\u0644\u0645\u0632\u064a\u062f', '\u0627\u0642\u0631\u0623 \u0627\u0644\u0645\u0632\u064a\u062f', '\u0627\u0644\u062a\u0641\u0627\u0635\u064a\u0644', '\u062a\u0641\u0627\u0635\u064a\u0644', '\u0627\u0636\u063a\u0637', '\u0627\u0646\u0642\u0631', '\u0631\u0627\u0628\u0637', '\u0627\u0644\u0645\u0632\u064a\u062f \u0645\u0646 \u0627\u0644\u0645\u0639\u0644\u0648\u0645\u0627\u062a',
    'cliquez ici', 'ici', 'plus', 'lire la suite', 'en savoir plus', 'suite', 'lien', 'd\u00e9tails', 'voir plus']);
  const GENERIC_ALT = /^(image|img|photo|picture|pic|graphic|icon|banner|logo image|untitled|placeholder|spacer|\u0635\u0648\u0631\u0629|\u0635\u0648\u0631\u0647|\u0627\u064a\u0642\u0648\u0646\u0629|\u0623\u064a\u0642\u0648\u0646\u0629|\u0634\u0639\u0627\u0631 \u0627\u0644\u0635\u0648\u0631\u0629|\u0628\u0627\u0646\u0631|illustration|visuel)$/i;
  const FILE_ALT = /(\.(jpe?g|png|gif|webp|svg|avif|bmp|tiff?)$)|^(img|dsc|dscn|pxl|screenshot|screen shot|whatsapp image)[ _-]?\d/i;

  const low = (s) => String(s || '').toLowerCase();
  const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const attr = (el, n) => el.getAttribute(n);
  const has = (el, n) => el.hasAttribute(n);

  // Elements a browser would not show (hidden, display:none written in the HTML, aria-hidden) are left out of most checks.
  function hiddenSelf(el) {
    if (has(el, 'hidden') || low(attr(el, 'aria-hidden')) === 'true') return true;
    const st = low(attr(el, 'style')).replace(/\s/g, '');
    return /display:none|visibility:hidden/.test(st);
  }
  function hidden(el) { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { if (hiddenSelf(e)) return true; if (e.tagName === 'TEMPLATE' || e.tagName === 'NOSCRIPT') return true; } return false; }

  // A simplified accessible name: aria-labelledby, aria-label, then the element's own sources (label, alt, text), then title.
  function textOf(node, doc, depth) {
    if (depth > 30) return '';
    let out = '';
    for (const c of node.childNodes) {
      if (c.nodeType === 3) out += c.nodeValue;
      else if (c.nodeType === 1) {
        const t = c.tagName;
        if (t === 'SCRIPT' || t === 'STYLE' || t === 'TEMPLATE' || hiddenSelf(c)) continue;
        const al = clean(attr(c, 'aria-label'));
        if (al) { out += ' ' + al + ' '; continue; }
        if (t === 'IMG' || (t === 'INPUT' && low(attr(c, 'type')) === 'image') || t === 'AREA') { out += ' ' + (attr(c, 'alt') || '') + ' '; continue; }
        if (t === 'SVG' || t === 'svg') { const ti = c.querySelector('title'); out += ' ' + (ti ? ti.textContent : '') + ' '; continue; }
        out += ' ' + textOf(c, doc, depth + 1) + ' ';
      }
    }
    return out;
  }
  function byIds(doc, ids) { return String(ids || '').split(/\s+/).filter(Boolean).map((id) => doc.getElementById(id)).filter(Boolean); }
  function name(el, doc) {
    const lb = attr(el, 'aria-labelledby');
    if (lb) { const n = clean(byIds(doc, lb).map((e) => clean(attr(e, 'aria-label')) || textOf(e, doc, 0)).join(' ')); if (n) return n; }
    const al = clean(attr(el, 'aria-label')); if (al) return al;
    const t = el.tagName, type = low(attr(el, 'type'));
    if (t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA' || t === 'METER' || t === 'PROGRESS' || t === 'OUTPUT') {
      if (t === 'INPUT' && type === 'image') { const a = clean(attr(el, 'alt')); if (a) return a; }
      if (t === 'INPUT' && (type === 'submit' || type === 'reset' || type === 'button')) { const v = clean(attr(el, 'value')); if (v) return v; if (type !== 'button') return type === 'submit' ? 'Submit' : 'Reset'; }
      const labels = [];
      if (el.id) doc.querySelectorAll('label[for]').forEach((l) => { if (attr(l, 'for') === el.id) labels.push(l); });
      const wrap = el.closest('label'); if (wrap) labels.push(wrap);
      const n = clean(labels.map((l) => textOf(l, doc, 0)).join(' ')); if (n) return n;
    }
    if (t === 'IMG' || t === 'AREA') { const a = attr(el, 'alt'); if (a != null && clean(a)) return clean(a); }
    if (t === 'svg' || t === 'SVG') { const ti = el.querySelector('title'); if (ti && clean(ti.textContent)) return clean(ti.textContent); }
    if (t === 'A' || t === 'BUTTON' || t === 'SUMMARY' || /^H[1-6]$/.test(t) || ['button', 'link', 'heading', 'tab', 'menuitem', 'option'].includes(low(attr(el, 'role')))) {
      const n = clean(textOf(el, doc, 0)); if (n) return n;
    }
    if (t === 'FIELDSET') { const lg = el.querySelector('legend'); if (lg && clean(lg.textContent)) return clean(lg.textContent); }
    return clean(attr(el, 'title'));
  }

  // Short, safe-to-show description of an element: its opening tag (long values cut) and the start of its text.
  function snippet(el) {
    if (!el || el.nodeType !== 1) return '';
    const tag = el.tagName.toLowerCase();
    let s = '<' + tag;
    for (const a of el.attributes) { let v = a.value; if (/^data:/i.test(v)) v = v.slice(0, 30) + '\u2026'; else if (v.length > 80) v = v.slice(0, 77) + '\u2026'; s += ' ' + a.name + (a.value === '' ? '' : '="' + v.replace(/"/g, '&quot;') + '"'); if (s.length > 260) { s += ' \u2026'; break; } }
    s += '>';
    if (!/^(img|input|br|hr|meta|link|area|source|track|wbr|col|embed|base|param)$/.test(tag)) { const tx = clean(el.textContent); s += (tx.length > 60 ? tx.slice(0, 57) + '\u2026' : tx) + '</' + tag + '>'; }
    return s.slice(0, 340);
  }
  function where(el) {
    const parts = [];
    for (let e = el; e && e.nodeType === 1 && parts.length < 5; e = e.parentElement) {
      const t = e.tagName.toLowerCase(); if (t === 'html') break;
      if (e.id && /^[A-Za-z][\w-]{0,40}$/.test(e.id)) { parts.unshift(t + '#' + e.id); break; }
      let p = t; const cls = (attr(e, 'class') || '').trim().split(/\s+/).filter((c) => /^[A-Za-z_][\w-]{0,30}$/.test(c))[0]; if (cls) p += '.' + cls;
      const par = e.parentElement; if (par) { const same = [...par.children].filter((c) => c.tagName === e.tagName); if (same.length > 1) p += ':nth-of-type(' + (same.indexOf(e) + 1) + ')'; }
      parts.unshift(p);
    }
    return parts.join(' > ');
  }

  // ---- colours (only what the HTML itself says) ----
  const NAMED = { black: '#000000', white: '#ffffff', red: '#ff0000', green: '#008000', blue: '#0000ff', yellow: '#ffff00', gray: '#808080', grey: '#808080', silver: '#c0c0c0', orange: '#ffa500', navy: '#000080', maroon: '#800000', purple: '#800080', teal: '#008080', olive: '#808000', lime: '#00ff00', aqua: '#00ffff', cyan: '#00ffff', fuchsia: '#ff00ff', magenta: '#ff00ff', pink: '#ffc0cb', gold: '#ffd700', lightgray: '#d3d3d3', lightgrey: '#d3d3d3', darkgray: '#a9a9a9', darkgrey: '#a9a9a9', whitesmoke: '#f5f5f5', gainsboro: '#dcdcdc', beige: '#f5f5dc', ivory: '#fffff0', khaki: '#f0e68c', lightblue: '#add8e6', lightgreen: '#90ee90', lightyellow: '#ffffe0', skyblue: '#87ceeb', darkblue: '#00008b', darkred: '#8b0000', darkgreen: '#006400' };
  function parseColor(v) {
    v = low(v).trim().replace(/!important/, '').trim(); if (!v) return null;
    if (NAMED[v]) v = NAMED[v];
    let m = /^#([0-9a-f]{3,8})$/.exec(v);
    if (m) { let h = m[1]; if (h.length === 3 || h.length === 4) h = h.split('').map((c) => c + c).join(''); if (h.length !== 6 && h.length !== 8) return null; return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1 }; }
    m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(v);
    if (m) { let a = m[4] == null ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]); return { r: +m[1], g: +m[2], b: +m[3], a }; }
    return null; // hsl(), var(), gradients, currentColor: not judged
  }
  function decl(el, prop) { // the value of one property in style="..."
    const st = attr(el, 'style') || ''; let out = null;
    st.split(';').forEach((d) => { const i = d.indexOf(':'); if (i > 0 && low(d.slice(0, i)).trim() === prop) out = d.slice(i + 1).trim(); });
    return out;
  }
  function fgOf(el) { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const c = decl(e, 'color') || (e.tagName === 'FONT' ? attr(e, 'color') : null); if (c) return parseColor(c); } return null; }
  function bgOf(el) {
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      let c = decl(e, 'background-color'); if (!c) { const b = decl(e, 'background'); if (b) { if (/url\(|gradient/i.test(b)) return null; c = b.split(/\s+/).find((x) => parseColor(x)); } }
      if (!c && attr(e, 'bgcolor')) c = attr(e, 'bgcolor');
      if (c) { const p = parseColor(c); return p && p.a >= 1 ? p : null; } // a see-through background: what is behind it is unknown
    }
    return null;
  }
  const lum = (c) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  function ratio(fg, bg) { const f = fg.a < 1 ? { r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a) } : fg; const a = lum(f), b = lum(bg); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }
  function large(el) {
    let size = null, bold = false;
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      if (size == null) { const fs = decl(e, 'font-size'); if (fs) { const m = /^([\d.]+)(px|pt|rem|em)$/.exec(low(fs)); if (m) size = m[2] === 'pt' ? +m[1] * 4 / 3 : m[2] === 'px' ? +m[1] : +m[1] * 16; } }
      if (!bold) { const fw = low(decl(e, 'font-weight')); if (fw === 'bold' || fw === 'bolder' || +fw >= 700) bold = true; if (/^(B|STRONG|H[1-6]|TH)$/.test(e.tagName)) bold = true; }
      if (size == null && /^H[12]$/.test(e.tagName)) size = e.tagName === 'H1' ? 32 : 24;
    }
    return size != null && (size >= 24 || (bold && size >= 18.66));
  }

  function run(doc) {
    const out = {}; const add = (r, el, data) => { const f = out[r] || (out[r] = { r, sc: RULES[r][0], kind: RULES[r][1], sev: RULES[r][2], n: 0, nodes: [] }); f.n++; if (el && f.nodes.length < MAX_NODES) f.nodes.push({ snip: snippet(el), where: where(el), data: data || null }); else if (!el && !f.nodes.length) f.nodes.push({ snip: '', where: '', data: data || null }); };
    const html = doc.documentElement, body = doc.body || html;
    const all = [...doc.querySelectorAll('body *')].filter((e) => !hidden(e));
    const styleText = [...doc.querySelectorAll('style')].map((s) => s.textContent).join('\n');

    // language and direction
    const lang = clean(attr(html, 'lang') || attr(html, 'xml:lang'));
    if (!lang) add('html-lang', null, { snip: '<html>' }); else if (!LANG_RE.test(lang)) add('html-lang-valid', null, { lang });
    const bodyText = clean(textOf(body, doc, 0)); const arab = (bodyText.match(/[\u0600-\u06ff\u0750-\u077f\ufb50-\ufdff\ufe70-\ufeff]/g) || []).length, latin = (bodyText.match(/[A-Za-z\u00c0-\u024f]/g) || []).length;
    if (lang && LANG_RE.test(lang) && arab + latin >= 200) {
      if (arab / (arab + latin) > 0.6 && !RTL_LANGS.test(lang)) add('lang-mismatch', null, { lang, script: 'ar', share: Math.round(100 * arab / (arab + latin)) });
      else if (/^ar(-|$)/i.test(lang) && latin / (arab + latin) > 0.8) add('lang-mismatch', null, { lang, script: 'latin', share: Math.round(100 * latin / (arab + latin)) });
    }
    const dir = low(attr(html, 'dir')) || low(attr(body, 'dir'));
    if (RTL_LANGS.test(lang) && dir !== 'rtl' && !/direction\s*:\s*rtl/i.test(styleText + (attr(html, 'style') || '') + (attr(body, 'style') || ''))) add('rtl-dir', null, { lang, dir: dir || '' });
    doc.querySelectorAll('body [lang]').forEach((e) => { const v = clean(attr(e, 'lang')); if (v && !LANG_RE.test(v) && !hidden(e)) add('lang-part-valid', e, { lang: v }); });

    // title, viewport, refresh
    const title = doc.querySelector('title'); if (!title || !clean(title.textContent)) add('doc-title', title || null, null);
    doc.querySelectorAll('meta[name="viewport" i]').forEach((m) => {
      const c = low(attr(m, 'content')).replace(/\s/g, ''); const us = /user-scalable=(no|0)(,|$)/.test(c); const mx = /maximum-scale=([\d.]+)/.exec(c);
      if (us || (mx && +mx[1] < 2)) add('meta-viewport', m, null);
    });
    doc.querySelectorAll('meta[http-equiv="refresh" i]').forEach((m) => { const d = parseFloat(attr(m, 'content')); if (d > 0 && d < 72000) add('meta-refresh', m, { s: d }); });

    // images and other non-text content
    let imgs = 0, imgsAlt = 0;
    for (const el of all) {
      const t = el.tagName, role = low(attr(el, 'role'));
      if (t === 'IMG') {
        imgs++; if (has(el, 'alt')) imgsAlt++;
        if (role === 'none' || role === 'presentation') continue;
        if (!has(el, 'alt') && !name(el, doc)) add('img-alt', el);
        else if (has(el, 'alt')) { const a = clean(attr(el, 'alt')); if (a && (GENERIC_ALT.test(a) || FILE_ALT.test(a))) add('img-alt-suspicious', el, { alt: a.slice(0, 60) }); }
      } else if (t === 'INPUT' && low(attr(el, 'type')) === 'image') { if (!name(el, doc)) add('input-image-alt', el); }
      else if (t === 'AREA') { if (has(el, 'href') && !name(el, doc)) add('area-alt', el); }
      else if ((t === 'svg' || t === 'SVG') && role === 'img') { if (!name(el, doc)) add('svg-img-name', el); }
    }

    // form fields and buttons
    let fields = 0;
    for (const el of all) {
      const t = el.tagName, type = low(attr(el, 'type')), role = low(attr(el, 'role'));
      if ((t === 'INPUT' && !['hidden', 'submit', 'reset', 'button', 'image'].includes(type)) || t === 'SELECT' || t === 'TEXTAREA') {
        fields++;
        if (!name(el, doc)) add('form-label', el, { ph: !!clean(attr(el, 'placeholder')) });
        const ac = clean(attr(el, 'autocomplete'));
        if (ac && !ac.toLowerCase().split(/\s+/).every((x) => AC_TOKENS.has(x) || /^section-/.test(x))) add('autocomplete-valid', el, { ac: ac.slice(0, 40) });
      } else if (t === 'BUTTON' || (t === 'INPUT' && ['submit', 'reset', 'button'].includes(type)) || (role === 'button' && t !== 'A')) {
        if (!name(el, doc)) add('button-name', el);
      }
    }

    // links
    let links = 0;
    for (const el of all) {
      if (el.tagName !== 'A' || !has(el, 'href')) continue; links++;
      const n = name(el, doc);
      if (!n) add('link-name', el);
      else if (VAGUE.has(low(n).replace(/[.\u2026:!\u00bb\u00ab>\u203a\u2192\u2190]+/g, '').trim())) add('link-vague', el, { text: n.slice(0, 40) });
    }

    // headings and page structure
    const hs = all.filter((e) => /^H[1-6]$/.test(e.tagName) || low(attr(e, 'role')) === 'heading');
    const outline = []; let prev = 0;
    for (const h of hs) {
      const lvl = /^H[1-6]$/.test(h.tagName) ? +h.tagName[1] : (+attr(h, 'aria-level') || 2); const n = name(h, doc);
      if (outline.length < 60) outline.push({ l: lvl, t: n.slice(0, 90) });
      if (!n) add('heading-empty', h);
      if (prev && lvl > prev + 1) add('heading-skip', h, { from: prev, to: lvl });
      prev = lvl;
    }
    const hasMain = !!doc.querySelector('main:not([hidden]), [role="main"]');
    if (!hs.some((h) => h.tagName === 'H1' || (low(attr(h, 'role')) === 'heading' && attr(h, 'aria-level') === '1'))) add('page-h1', null, null);
    if (!hasMain) add('landmark-main', null, null);
    const firstLinks = [...doc.querySelectorAll('a[href]')].slice(0, 5);
    const skip = firstLinks.some((a) => { const h = attr(a, 'href'); return h && h.length > 1 && h[0] === '#' && doc.getElementById(decodeURIComponent(h.slice(1))); });
    if (!hasMain && !skip && !hs.length && links > 5) add('bypass', null, null);

    // frames, tables, lists
    for (const el of all) {
      const t = el.tagName;
      if ((t === 'IFRAME' || t === 'FRAME') && !['none', 'presentation'].includes(low(attr(el, 'role'))) && !name(el, doc)) add('frame-title', el);
      if (t === 'TABLE' && !['none', 'presentation'].includes(low(attr(el, 'role')))) {
        const rows = [...el.querySelectorAll('tr')].filter((r) => r.closest('table') === el);
        const cols = rows.reduce((m, r) => Math.max(m, r.children.length), 0);
        if (rows.length >= 2 && cols >= 2 && !el.querySelector('th, [role="columnheader"], [role="rowheader"]')) add('table-headers', el, { rows: rows.length, cols });
      }
      if (t === 'LI') { const p = el.parentElement; if (p && !/^(UL|OL|MENU)$/.test(p.tagName) && !['list', 'directory'].includes(low(attr(p, 'role')))) add('list-li', el); }
      if (t === 'MARQUEE' || t === 'BLINK') add('blink', el);
      if ((t === 'VIDEO' || t === 'AUDIO') && has(el, 'autoplay') && !has(el, 'muted')) add('autoplay', el);
    }

    // ARIA and keyboard
    const ids = {}; doc.querySelectorAll('[id]').forEach((e) => { ids[e.id] = (ids[e.id] || 0) + 1; });
    const focusable = (e) => { const t = e.tagName; const ti = attr(e, 'tabindex'); if (ti != null && +ti < 0) return false; if (has(e, 'disabled')) return false; return (t === 'A' && has(e, 'href')) || t === 'BUTTON' || t === 'SELECT' || t === 'TEXTAREA' || (t === 'INPUT' && low(attr(e, 'type')) !== 'hidden') || t === 'SUMMARY' || (ti != null && +ti >= 0); };
    doc.querySelectorAll('body [aria-hidden="true" i]').forEach((h) => { [h, ...h.querySelectorAll('*')].filter(focusable).slice(0, 5).forEach((e) => add('aria-hidden-focus', e)); });
    for (const el of doc.querySelectorAll('body *')) {
      const ti = attr(el, 'tabindex'); if (ti != null && +ti > 0 && !hidden(el)) add('tabindex-positive', el, { ti: +ti });
      const role = clean(attr(el, 'role')); if (role && !hidden(el) && !role.toLowerCase().split(/\s+/).some((r) => ROLES.has(r))) add('role-valid', el, { role: role.slice(0, 40) });
      for (const a of ['aria-labelledby', 'aria-describedby']) { const v = attr(el, a); if (v && !hidden(el)) { const miss = v.split(/\s+/).filter((id) => id && !ids[id]); if (miss.length) add('aria-ref', el, { attr: a, ids: miss.slice(0, 3).join(' ') }); const dup = v.split(/\s+/).filter((id) => ids[id] > 1); if (dup.length) add('dup-id-ref', el, { id: dup[0] }); } }
      if (el.tagName === 'LABEL' && has(el, 'for')) { const f = attr(el, 'for'); if (f && ids[f] > 1) add('dup-id-ref', el, { id: f }); }
    }

    // contrast, where the colours are written in the HTML
    let contrastChecked = 0;
    for (const el of all) {
      const own = [...el.childNodes].some((c) => c.nodeType === 3 && c.nodeValue.trim()); if (!own) continue;
      if (!decl(el, 'color') && !decl(el, 'background-color') && !decl(el, 'background') && !(el.tagName === 'FONT' && has(el, 'color')) && !has(el, 'bgcolor')) continue;
      const fg = fgOf(el), bg = bgOf(el); if (!fg || !bg) continue;
      contrastChecked++;
      const r = ratio(fg, bg), need = large(el) ? 3 : 4.5;
      if (r < need) add('contrast', el, { ratio: Math.round(r * 100) / 100, need });
    }

    // focus outline removed in the page's own <style> (outside style sheets are not read)
    const css = styleText.replace(/\/\*[\s\S]*?\*\//g, '');
    const ruleRe = /([^{}]+)\{([^{}]*)\}/g; let m;
    while ((m = ruleRe.exec(css))) {
      const sel = m[1].trim(), body2 = low(m[2]).replace(/\s/g, '');
      if (/(^|[\s,]):focus(?!-within|-visible)|(^|,)\s*\*\s*(,|$)/.test(sel) && /outline:(none|0)(;|$|!)|outline-style:none/.test(body2) && !/box-shadow|border|background|text-decoration/.test(body2)) add('focus-outline', null, { css: (sel + ' { ' + m[2].trim() + ' }').slice(0, 160) });
    }

    const findings = Object.values(out);
    const facts = { title: title ? clean(title.textContent).slice(0, 160) : '', lang, dir: dir || '', imgs, imgsAlt, links, fields, headings: hs.length, outline, hasMain, contrastChecked, elements: all.length };
    return { findings, facts, rulesRun: Object.keys(RULES).length };
  }
  window.WaslahChecks = { run, RULES };
})();
