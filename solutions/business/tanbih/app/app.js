/* Tanbih app: profile wizard, dashboard, calendar, penalty estimator, wilaya map (drawn by map.js), sources. Pro board lives in pro.js.
   No network calls of its own: the rules ship in rules.js, the wilayas in data/dz.js and data/dz-geo.js; map tiles only after the opt-in. Profile and reminders stay in localStorage. */
(function () {
  'use strict';
  const R = self.TANBIH_RULES, TB = self.TB, TA = self.TA, DZ = self.TANBIH_DZ, TW = self.TW;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('tanbih.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('tanbih.' + k, JSON.stringify(v)); } catch (e) { /* private mode: keep going */ } },
  };
  const LANGS = ['fr', 'ar', 'en'];
  const qs = new URLSearchParams(location.search);
  let lang = LANGS.includes(qs.get('lang')) ? qs.get('lang') : store.get('lang', null) || ((navigator.language || '').startsWith('ar') ? 'ar' : (navigator.language || '').startsWith('en') ? 'en' : 'fr');
  if (!LANGS.includes(lang)) lang = 'fr';
  const ORIGIN = /(^|\.)auresslabs\.com$/.test(location.hostname) ? location.origin : 'https://auresslabs.com';
  const BASE = '/solutions/business/tanbih/';
  const S = { profile: store.get('profile', null), mine: store.get('mine', []), theme: store.get('theme', null), calView: 'month', calFam: 'all', calMonth: null, calDay: null, chartTable: false, wz: null, pen: null, mapW: null, mapPanel: false, mapView: store.get('mapView', 'map'), mapLayer: store.get('mapLayer', 'base'), mapFull: false, heatSample: false, tiles: store.get('tiles', false) }; // OpenStreetMap tiles only after the person turns them on (privacy notice)
  const today = () => TB.todayISO();
  // a word that changes with a count (Intl plural categories: one, two, few, many, other), falling back to the plain key
  const tp = (k, n) => { let c = 'other'; try { c = new Intl.PluralRules(lang).select(n); } catch (e) { /* old browser */ } const w = TW[lang] || TW.fr; return t(w[k + '_' + c] != null ? k + '_' + c : w[k + '_other'] != null ? k + '_other' : k, { n }); };
  const t = (k, v) => { let s = (TW[lang] || TW.fr)[k]; if (s == null) s = TW.fr[k]; if (s == null) { if (self.TANBIH_DEBUG) console.warn('word', k); s = k; } return v ? TB.fill(s, v) : s; };
  const I = TA.icon;
  const pick = (o) => TB.pick(o, lang);
  const fmt = (s, o) => TB.fmtDate(s, lang, o);
  const fmtL = (s) => fmt(s, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const wil = (n) => DZ.wilayas.find((w) => w[0] === +n);
  const wName = (w) => (w ? (lang === 'ar' ? w[2] : (lang === 'en' && DZ.en && DZ.en[w[0]]) || w[1]) : '');
  const pad2 = (n) => String(n).padStart(2, '0');

  // ---------- theme, language ----------
  function applyTheme() { const r = document.documentElement; if (S.theme) r.setAttribute('data-theme', S.theme); else r.removeAttribute('data-theme'); }
  const isDark = () => S.theme ? S.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  function setLang(l) {
    lang = l; store.set('lang', l);
    document.documentElement.lang = l === 'ar' ? 'ar-DZ' : l === 'fr' ? 'fr-DZ' : 'en';
    document.documentElement.dir = t('dir');
    const u = new URL(location.href); u.searchParams.set('lang', l); history.replaceState(null, '', u.pathname + u.search + u.hash);
    document.title = t('name') + ' · ' + t('tag');
  }

  // ---------- toasts, live region, dialog ----------
  let toastT = 0;
  function toast(msg, act) {
    const el = $('#toast'); el.innerHTML = esc(msg) + (act ? ' <button class="btn sm g" style="color:inherit;min-height:48px" id="toastAct">' + esc(act.label) + '</button>' : '');
    el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), act ? 6000 : 3200);
    if (act) $('#toastAct').onclick = () => { el.classList.remove('on'); act.fn(); };
  }
  const say = (m) => { const el = $('#live'); el.textContent = ''; setTimeout(() => { el.textContent = m; }, 30); };
  let lastFocus = null;
  function dialog(html, onReady) {
    const d = $('#dlg'); lastFocus = document.activeElement;
    d.innerHTML = '<div class="dlg">' + html + '</div>'; d.setAttribute('aria-labelledby', 'dlgT');
    if (!d.open) d.showModal();
    const h = $('#dlgT', d); if (h) { h.setAttribute('tabindex', '-1'); h.focus(); }
    if (onReady) onReady(d);
  }
  function closeDialog() { const d = $('#dlg'); if (d.open) d.close(); }
  document.addEventListener('DOMContentLoaded', () => {
    const d = $('#dlg');
    d.addEventListener('close', () => { if (lastFocus && document.contains(lastFocus)) lastFocus.focus(); });
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  });
  function download(name, data, type) {
    const b = data instanceof Blob ? data : new Blob([data], { type: type || 'application/octet-stream' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  // ---------- deadlines for the profile ----------
  const P = () => S.profile || { p: 'ifu', e: 'none', w: 16 };
  function list(from, to, prof) {
    const p = prof || P();
    return TB.instances(R, { profile: p.p, employer: p.p === 'ae' ? 'none' : p.e, from: from || TB.addDays(today(), -45), to: to || TB.addDays(today(), 400), today: today() });
  }
  function urg(days) {
    if (days < 0) return { c: 'u-over', l: t('u_over'), k: 'over' };
    if (days <= 3) return { c: 'u-crit', l: t('u_crit'), k: 'crit' };
    if (days <= 10) return { c: 'u-serious', l: t('u_serious'), k: 'serious' };
    if (days <= 30) return { c: 'u-warn', l: t('u_warn'), k: 'warn' };
    return { c: 'u-later', l: t('u_later'), k: 'later' };
  }
  const urgHtml = (days) => { const u = urg(days); return '<span class="urg ' + u.c + '"><i></i>' + esc(u.l) + '</span>'; };
  const when = (d) => (d === 0 ? t('today') : d === 1 ? t('tomorrow') : d < 0 ? t('overdue_n', { n: -d }) : t('in_n', { n: d }));
  const famColor = { fiscal: 'var(--s1)', social: 'var(--s2)', legal: 'var(--s3)' };
  function flags(i) {
    const f = [];
    if (i.override) f.push('<span class="flag ext">' + I('hist', 's') + esc(t('f_ext')) + '</span>');
    if (i.moved) f.push('<span class="flag mv">' + esc(t('f_moved')) + (i.estimated ? ' · ' + esc(t('f_est')) : '') + '</span>');
    if (i.weekend) f.push('<span class="flag">' + esc(t('f_we')) + '</span>');
    if (i.stale) f.push('<span class="flag chk">' + I('alert', 's') + esc(t('f_check')) + '</span>');
    if (i.ob.optional) f.push('<span class="flag">' + esc(t(/^ifu_i/.test(i.id) ? 'f_opt' : 'f_optional')) + '</span>');
    return f.join('');
  }
  function shortTitle(i) { return pick(i.ob.title); }
  function itemHtml(i) {
    const d = new Date(TB.ms(i.date));
    const mon = d.toLocaleDateString(lang === 'ar' ? 'ar-DZ' : lang === 'fr' ? 'fr-DZ' : 'en-GB', { month: 'short', timeZone: 'UTC' });
    return '<li><button class="di" data-act="open" data-k="' + esc(i.key) + '"><span class="d" style="border-inline-start:4px solid ' + famColor[i.ob.family] + '"><b>' + d.getUTCDate() + '</b><small>' + esc(mon) + '</small></span>' +
      '<span class="t"><b><span class="form">' + esc(i.ob.form) + '</span> ' + esc(shortTitle(i)) + '</b><span>' + esc(TB.periodText(i, lang)) + ' · ' + esc(pick(R.families[i.ob.family])) + '</span><span class="flags">' + flags(i) + '</span></span>' +
      '<span class="r">' + urgHtml(i.days) + '<span class="tiny">' + esc(when(i.days)) + '</span></span></button></li>';
  }
  function waText(i) {
    return t('wa_msg', { form: i.ob.form, title: shortTitle(i), period: TB.periodText(i, lang), date: fmtL(i.date), legal: i.ob.legal }) + '\n' + ORIGIN + BASE + '?lang=' + lang;
  }
  const feedFile = (p) => p.p + (p.p === 'ae' ? '' : p.e === 'small' ? '-e1' : p.e === 'large' ? '-e10' : '') + '-' + lang + '.ics';
  const feedUrl = (p) => ORIGIN + BASE + 'cal/' + feedFile(p || P());
  const icsWords = () => ({ extended: t('f_ext'), moved: t('f_moved'), estimated: t('f_est'), weekend: t('f_we'), legal: t('d_basis'), checked: t('d_checked', { d: '' }).trim(), disclaimer: t('disclaimer') });

  // ---------- shell ----------
  const NAV = [['home', 'home', 'n_home'], ['cal', 'cal', 'n_cal'], ['map', 'map', 'n_map'], ['pen', 'scale', 'n_pen'], ['pro', 'brief', 'n_pro']];
  function route() { const h = location.hash.replace(/^#\/?/, ''); const r = h.split('?')[0].split('/')[0]; return ['home', 'cal', 'map', 'pen', 'pro', 'about', 'setup'].includes(r) ? r : (S.profile ? 'home' : 'setup'); }
  function shell() {
    const p = S.profile; const r = route();
    const prof = p ? esc(pick(R.profiles[p.p]).split(' (')[0]) + (p.w ? ' · ' + esc(wName(wil(p.w))) : '') : '';
    return '<a class="skip" href="#main">' + esc(t('skip')) + '</a>' +
      '<header class="top"><a class="brand" href="#/home" aria-label="' + esc(t('name') + ' ' + t('tag') + ', ' + t('n_home')) + '">' + TA.logo + '<span>' + esc(t('name')) + ' <small>' + esc(t('tag')) + '</small></span></a><span class="sp"></span>' +
      '<span class="chip offline-pill">' + I('wifi0', 's') + esc(t('offline')) + '</span>' +
      (p ? '<button class="chip prof" data-act="setup" title="' + esc(t('edit_prof')) + '" aria-label="' + esc(t('edit_prof') + ': ' + prof.replace(/&[^;]+;/g, ' ')) + '">' + I('edit', 's') + '<span>' + prof + '</span></button>' : '') +
      '<div class="langs" role="group" aria-label="' + esc(t('lang')) + '">' + LANGS.map((l) => '<button data-act="lang" data-l="' + l + '" lang="' + l + '" aria-pressed="' + (l === lang) + '">' + (l === 'ar' ? 'ع' : l.toUpperCase()) + '</button>').join('') + '</div>' +
      '<button class="ibtn" data-act="theme" aria-label="' + esc(t('theme')) + '">' + I(isDark() ? 'sun' : 'moon') + '</button>' +
      '<a class="ibtn" href="#/about" aria-label="' + esc(t('n_about')) + '">' + I('info') + '</a></header>' +
      '<div class="layout">' + (r === 'setup' ? '' : '<nav class="nav" aria-label="' + esc(t('name')) + '">' + NAV.map(([id, ic, w]) => '<a href="#/' + id + '"' + (r === id ? ' aria-current="page"' : '') + '>' + I(ic) + '<span>' + esc(t(w)) + '</span>' + (id === 'pro' ? '<span class="pro-dot">' + (lang === 'ar' ? 'جديد' : 'NEW') + '</span>' : '') + '</a>').join('') +
      '<div class="side-extra">' + esc(t('disclaimer')) + '<br><a href="' + BASE + '?lang=' + lang + '">' + esc(t('back_site')) + '</a></div></nav>') +
      '<main id="main" tabindex="-1"></main></div>';
  }
  let curRoute = null;
  function render(keepFocus) {
    const r = route(); const app = $('#app');
    const changed = r !== curRoute; curRoute = r;
    if (r !== 'map') { if (self.TMAP) self.TMAP.destroy(); S.mapFull = false; document.documentElement.classList.remove('map-full'); }
    app.innerHTML = shell();
    const m = $('#main');
    ({ setup: viewSetup, home: viewHome, cal: viewCal, map: viewMap, pen: viewPen, pro: viewPro, about: viewAbout })[r](m);
    if (r !== 'setup') m.insertAdjacentHTML('beforeend', '<footer class="app">' + esc(t('foot')) + ' · <a href="#/about">' + esc(t('n_about')) + '</a> · <a href="/privacy/tanbih/">' + esc(t('ab_priv')) + '</a></footer>');
    if (changed && !keepFocus) { window.scrollTo(0, 0); m.focus({ preventScroll: true }); }
  }

  // ---------- wizard ----------
  function viewSetup(m) {
    const wz = S.wz || (S.wz = { step: 1, p: S.profile ? S.profile.p : null, e: S.profile ? S.profile.e : 'none', w: S.profile ? S.profile.w : null });
    const steps = '<div class="steps" aria-hidden="true">' + [1, 2, 3].map((n) => '<i class="' + (n <= wz.step ? 'on' : '') + '"></i>').join('') + '</div><p class="tiny">' + esc(t('wz_step', { n: wz.step })) + '</p>';
    let body = '';
    if (wz.step === 1) {
      body = '<h2 id="q">' + esc(t('wz_q1')) + '</h2><div class="opts" role="group" aria-labelledby="q">' + Object.keys(R.profiles).map((k) => '<button class="opt" data-act="wz-p" data-v="' + k + '" aria-pressed="' + (wz.p === k) + '"><span class="pic">' + TA.pics[k] + '</span><span><b>' + esc(pick(R.profiles[k])) + '</b><span>' + esc(t(k + '_d')) + '</span></span></button>').join('') + '</div>';
    } else if (wz.step === 2) {
      body = '<h2 id="q">' + esc(t('wz_q2')) + '</h2><div class="opts" role="group" aria-labelledby="q">' + [['none', 'emp_none'], ['small', 'emp_small'], ['large', 'emp_large']].map(([k, w]) => '<button class="opt" data-act="wz-e" data-v="' + k + '" aria-pressed="' + (wz.e === k) + '"><span class="pic">' + TA.pics[k] + '</span><span><b>' + esc(t(w)) + '</b><span>' + esc(t(w + '_d')) + '</span></span></button>').join('') + '</div>';
    } else {
      body = '<h2><label for="wzW">' + esc(t('wz_q3')) + '</label></h2><select class="in" id="wzW"><option value="">' + esc(t('choose_w')) + '</option>' + DZ.wilayas.map((w) => '<option value="' + w[0] + '"' + (+wz.w === w[0] ? ' selected' : '') + '>' + pad2(w[0]) + ' · ' + esc(wName(w)) + '</option>').join('') + '</select><p class="hint">' + esc(t('wz_wil_hint')) + '</p>';
    }
    const canNext = wz.step === 1 ? !!wz.p : true;
    m.innerHTML = '<div class="wiz fade"><div class="wiz-head"><div><h1>' + esc(t('wz_title')) + '</h1><p class="muted">' + esc(t('wz_lead')) + '</p><p class="tiny">' + I('lock', 's') + ' ' + esc(t('wz_priv')) + '</p></div><div class="art">' + TA.hero + '</div></div>' +
      '<div class="card">' + steps + body + '<div class="btns" style="margin-top:18px">' + (wz.step > 1 ? '<button class="btn" data-act="wz-back">' + I('prev', 's flip') + esc(t('back')) + '</button>' : '') +
      (wz.step < 3 ? '<button class="btn p" data-act="wz-next"' + (canNext ? '' : ' disabled') + '>' + esc(t('next')) + I('next', 's flip') + '</button>' : '<button class="btn p" data-act="wz-done">' + esc(t('finish')) + I('next', 's flip') + '</button>') + '</div></div></div>';
  }

  // ---------- home ----------
  function viewHome(m) {
    const all = list(); const td = today();
    const up = all.filter((i) => i.days >= 0);
    const next = up.find((i) => !i.ob.optional) || up[0];
    let html = '';
    if (next) {
      const d = next.days;
      html += '<section class="hero fade" aria-labelledby="nx"><div><div class="lab">' + I('bell', 's') + ' ' + esc(t('next_dl')) + '</div><div style="margin-top:10px"><span class="form">' + esc(next.ob.form) + '</span></div>' +
        '<h1 id="nx">' + esc(shortTitle(next)) + '</h1><div class="when">' + esc(fmtL(next.date)) + ' · ' + esc(TB.periodText(next, lang)) + '</div>' +
        '<div class="count" aria-live="off"><b>' + (d === 0 ? '0' : d) + '</b><span>' + esc(d === 0 ? t('today') : d === 1 ? t('day_left') : t('days_left')) + '</span></div>' +
        (next.override ? '<p class="small" style="opacity:.95">' + I('hist', 's') + ' ' + esc(pick(next.override.note)) + '</p>' : '') +
        '<div class="btns"><button class="btn" data-act="open" data-k="' + esc(next.key) + '">' + esc(t('details')) + '</button><a class="btn g" href="' + esc(TB.links.wa(waText(next))) + '" target="_blank" rel="noopener">' + I('chat', 's') + esc(t('share_wa')) + '</a></div></div>' +
        '<div class="art">' + TA.hero + '</div></section>';
    } else html += '<div class="card"><p>' + esc(t('nothing')) + '</p></div>';
    const ym = td.slice(0, 7);
    const nMonth = all.filter((i) => i.date.slice(0, 7) === ym && i.days >= 0).length;
    const n30 = up.filter((i) => i.days <= 30).length;
    const nExt = R.overrides.filter((v) => v.date.slice(0, 4) === '2026').length;
    html += '<div class="tiles"><div class="tile"><b>' + nMonth + '</b><span>' + esc(t('t_month')) + '</span></div><div class="tile"><b>' + n30 + '</b><span>' + esc(t('t_30')) + '</span></div><div class="tile"><b>' + nExt + '</b><span>' + esc(t('t_ext')) + '</span></div></div>';
    html += '<div class="grid g21 sec"><section class="card" aria-labelledby="ld"><div class="row between"><div><h2 id="ld">' + esc(t('load_title')) + '</h2><p class="tiny" style="margin:0">' + esc(t('load_sub')) + '</p></div><button class="btn sm" data-act="chart-toggle" aria-pressed="' + S.chartTable + '">' + I(S.chartTable ? 'grid' : 'list', 's') + esc(S.chartTable ? t('chart_view') : t('table_view')) + '</button></div>' + chart(up) + '</section>';
    html += '<section class="card radar" aria-labelledby="rd">' + radar() + '</section></div>';
    html += '<section class="card sec" aria-labelledby="sb">' + subscribe() + '</section>';
    html += '<section class="card sec" aria-labelledby="upc"><div class="row between"><h2 id="upc">' + esc(t('upcoming')) + '</h2><a class="btn sm g" href="#/cal">' + esc(t('see_all')) + I('next', 's flip') + '</a></div><ul class="dl">' + up.slice(0, 7).map(itemHtml).join('') + '</ul><p class="disc">' + I('info', 's') + '<span>' + esc(t('disclaimer')) + '</span></p></section>';
    m.innerHTML = html;
    wireChart(m);
  }
  // stacked bars, one per month, three administrations; totals on top; tooltip on hover and focus; table view
  function chart(up) {
    const td = today(); const months = [];
    for (let k = 0; k < 12; k++) { const s = TB.addMonths(td.slice(0, 8) + '01', k); months.push(s.slice(0, 7)); }
    const fams = ['fiscal', 'social', 'legal'];
    const data = months.map((ym) => { const o = { ym, fiscal: 0, social: 0, legal: 0, items: [] }; for (const i of up) if (i.date.slice(0, 7) === ym && !i.ob.optional) { o[i.ob.family]++; o.items.push(i); } o.total = o.fiscal + o.social + o.legal; return o; });
    const max = Math.max(4, ...data.map((d) => d.total)); const top = Math.ceil(max / 2) * 2;
    const mname = (ym, f) => new Date(TB.ms(ym + '-01')).toLocaleDateString(lang === 'ar' ? 'ar-DZ' : lang === 'fr' ? 'fr-DZ' : 'en-GB', { month: f || 'short', timeZone: 'UTC' });
    const legend = '<div class="legend">' + fams.map((f) => '<span><i class="sw" style="background:' + famColor[f] + '"></i>' + esc(pick(R.families[f])) + '</span>').join('') + '</div>';
    if (S.chartTable) {
      return legend + '<div style="overflow:auto"><table class="t"><thead><tr><th>' + esc(t('month')) + '</th>' + fams.map((f) => '<th class="n">' + esc(pick(R.families[f])) + '</th>').join('') + '<th class="n">' + esc(t('total')) + '</th></tr></thead><tbody>' +
        data.map((d) => '<tr><td>' + esc(mname(d.ym, 'long')) + ' ' + d.ym.slice(0, 4) + '</td>' + fams.map((f) => '<td class="n">' + d[f] + '</td>').join('') + '<td class="n"><b>' + d.total + '</b></td></tr>').join('') + '</tbody></table></div>';
    }
    const narrow = innerWidth < 600; const W = narrow ? 400 : 720, H = 230, L = 28, B = 196, T = 18, bw = (W - L) / 12, barW = Math.min(30, bw * 0.56);
    const y = (v) => B - (v / top) * (B - T);
    const rtl = lang === 'ar';
    let g = '';
    for (let v = 0; v <= top; v += top / 2) g += '<line class="grid" x1="' + L + '" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text class="axis" x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '</text>';
    data.forEach((d, idx) => {
      const pos = rtl ? 11 - idx : idx; const cx = L + bw * pos + bw / 2, x = cx - barW / 2;
      let base = B; const segs = fams.filter((f) => d[f]);
      segs.forEach((f, si) => {
        const h = (d[f] / top) * (B - T); const yTop = base - h; const isTop = si === segs.length - 1; const gap = si > 0 ? 2 : 0;
        const yy = yTop, hh = Math.max(0, h - gap);
        if (isTop && hh >= 4) g += '<path d="M' + x + ' ' + (yy + hh) + 'V' + (yy + 4) + 'Q' + x + ' ' + yy + ' ' + (x + 4) + ' ' + yy + 'H' + (x + barW - 4) + 'Q' + (x + barW) + ' ' + yy + ' ' + (x + barW) + ' ' + (yy + 4) + 'V' + (yy + hh) + 'Z" fill="' + famColor[f] + '"/>';
        else g += '<rect x="' + x + '" y="' + yy + '" width="' + barW + '" height="' + hh + '" fill="' + famColor[f] + '"/>';
        base = yTop;
      });
      if (d.total) g += '<text class="val" x="' + cx + '" y="' + (y(d.total) - 6) + '" text-anchor="middle">' + d.total + '</text>';
      g += '<text class="axis" x="' + cx + '" y="' + (B + 18) + '" text-anchor="middle">' + esc(mname(d.ym).replace('.', '')) + '</text>';
      const lab = mname(d.ym, 'long') + ' ' + d.ym.slice(0, 4) + ' : ' + fams.map((f) => pick(R.families[f]) + ' ' + d[f]).join(', ') + ' · ' + t('total') + ' ' + d.total;
      g += '<rect class="hit" x="' + (L + bw * pos) + '" y="' + T + '" width="' + bw + '" height="' + (B - T + 24) + '" rx="8" tabindex="0" role="img" aria-label="' + esc(lab) + '" data-i="' + idx + '"/>';
    });
    g += '<line class="base" x1="' + L + '" x2="' + W + '" y1="' + B + '" y2="' + B + '"/>';
    S._chart = data;
    return legend + '<div class="chart"><svg viewBox="0 0 ' + W + ' ' + H + '" role="group" aria-label="' + esc(t('load_title')) + '">' + g + '</svg><div class="tip" role="presentation"></div></div>';
  }
  function wireChart(m) {
    const c = $('.chart', m); if (!c) return; const tip = $('.tip', c);
    const show = (el) => {
      const d = S._chart[+el.dataset.i]; if (!d) return;
      const names = d.items.slice(0, 5).map((i) => esc(i.ob.form) + ' · ' + esc(fmt(i.date, { day: 'numeric', month: 'short' }))).join('<br>');
      tip.innerHTML = '<b>' + esc(new Date(TB.ms(d.ym + '-01')).toLocaleDateString(lang === 'ar' ? 'ar-DZ' : lang === 'fr' ? 'fr-DZ' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })) + ' · ' + d.total + '</b>' + (names || esc(t('fam_none')));
      const r = el.getBoundingClientRect(), cr = c.getBoundingClientRect();
      let left = r.left - cr.left + r.width / 2 - 110; left = Math.max(0, Math.min(left, cr.width - 230));
      tip.style.left = left + 'px'; tip.style.top = '0px'; tip.classList.add('on');
    };
    const hide = () => tip.classList.remove('on');
    $$('.hit', c).forEach((el) => { el.addEventListener('mouseenter', () => show(el)); el.addEventListener('focus', () => show(el)); el.addEventListener('mouseleave', hide); el.addEventListener('blur', hide); });
  }
  function radar() {
    const p = P();
    const ov = R.overrides.filter((v) => v.history && R.obligations.find((o) => o.id === v.key.split(':')[0] && TB.applies(o, p.p, p.e))).sort((a, b) => (b.history.length - a.history.length))[0] || R.overrides.find((v) => v.history);
    if (!ov) return '';
    const ob = R.obligations.find((o) => o.id === ov.key.split(':')[0]);
    const per = ov.key.split(':')[1];
    const occ = TB.occurrences(ob.rec, (+per.slice(0, 4) - 1) + '-01-01', (+per.slice(0, 4) + 2) + '-12-31').find((o) => o.period === per);
    const steps = [{ d: occ ? occ.due : null, l: t('radar_legal') }].concat((ov.history || []).map((h) => ({ d: h.date, src: h.src }))).concat([{ d: ov.date, l: t('radar_now'), now: true, src: ov.src }]);
    return '<h2 id="rd">' + I('spark', 's') + ' ' + esc(t('radar_title')) + '</h2><p class="small muted">' + esc(t('radar_lead')) + '</p><p class="small"><span class="form">' + esc(ob.form) + '</span> ' + esc(pick(ob.title)) + '</p><ol>' +
      steps.filter((s) => s.d).map((s, k, arr) => '<li class="' + (s.now ? 'now' : '') + '">' + (k < arr.length - 1 ? '<s>' + esc(fmt(s.d)) + '</s>' : '<b>' + esc(fmt(s.d)) + '</b>') + (s.l ? ' <span class="tiny">' + esc(s.l) + '</span>' : '') + (s.src && R.sources[s.src] ? '<br><a class="tiny" href="' + esc(R.sources[s.src].url) + '" target="_blank" rel="noopener">' + esc(R.sources[s.src].title.split(':')[0]) + '</a>' : '') + '</li>').join('') + '</ol>';
  }
  function subscribe() {
    const u = feedUrl(); const name = 'Tanbih';
    return '<div class="sub"><svg class="art" viewBox="0 0 64 64" aria-hidden="true"><rect x="6" y="10" width="52" height="46" rx="12" fill="var(--acc-soft)"/><rect x="6" y="10" width="52" height="13" rx="6.5" fill="var(--acc)"/><path d="M22 40l7 7 14-15" stroke="var(--acc)" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="50" cy="14" r="9" fill="#E59A2C"/><path d="M47 14h6M50 11v6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>' +
      '<div><h2 id="sb">' + esc(t('sub_title')) + '</h2><p class="small muted">' + esc(t('sub_lead')) + '</p><div class="cal-btns">' +
      '<a class="btn" href="' + esc(TB.links.googleSub(u)) + '" target="_blank" rel="noopener"><span class="lg" style="background:#1a73e8">G</span>' + esc(t('g_cal')) + '</a>' +
      '<a class="btn" href="' + esc(TB.links.outlookSub(u, name)) + '" target="_blank" rel="noopener"><span class="lg" style="background:#0a64ad">O</span>' + esc(t('o_cal')) + '</a>' +
      '<a class="btn" href="' + esc(TB.links.outlookSub(u, name, true)) + '" target="_blank" rel="noopener"><span class="lg" style="background:#123b6d">365</span>' + esc(t('o365')) + '</a>' +
      '<a class="btn" href="' + esc(TB.links.webcal(u)) + '"><span class="lg" style="background:#3a3a3c">' + I('cal', 's') + '</span>' + esc(t('apple')) + '</a></div>' +
      '<div class="btns" style="margin-top:10px"><button class="btn sm" data-act="dl-ics">' + I('down', 's') + esc(t('dl_ics')) + '</button><button class="btn sm g" data-act="copy" data-v="' + esc(u) + '">' + esc(t('copy_link')) + '</button></div><p class="tiny" style="margin-top:8px">' + esc(t('sub_note')) + '</p><details class="how"><summary>' + I('bell', 's') + esc(t('how_t')) + '</summary><p class="small">' + esc(t('how_g')) + '</p><p class="small">' + esc(t('how_i')) + '</p></details></div></div>';
  }

  // ---------- detail ----------
  function openDetail(key) {
    const i = list(TB.addDays(today(), -400), TB.addDays(today(), 800)).find((x) => x.key === key); if (!i) return;
    const ob = i.ob; const off = R.offices[ob.office];
    const details = TB.eventText(R, i, lang, icsWords());
    const ttl = ob.form + ' · ' + pick(ob.title);
    const day = new Date(TB.ms(i.date)).toLocaleDateString(lang === 'ar' ? 'ar-DZ' : lang === 'fr' ? 'fr-DZ' : 'en-GB', { weekday: 'long', timeZone: 'UTC' });
    let notes = '';
    if (i.override) notes += '<div class="note ext"><b>' + I('hist', 's') + ' ' + esc(t('d_ext')) + '</b><br>' + esc(pick(i.override.note)) + (R.sources[i.override.src] ? '<br><a href="' + esc(R.sources[i.override.src].url) + '" target="_blank" rel="noopener">' + esc(R.sources[i.override.src].title) + '</a>' : '') + '</div>';
    if (i.moved) notes += '<div class="note mv">' + esc(t('d_moved', { a: fmt(i.legalDate), h: pick(i.holiday), b: fmtL(i.date) })) + (i.estimated ? ' ' + esc(t('d_est')) : '') + '</div>';
    if (i.weekend) notes += '<div class="note">' + esc(t('d_we', { day })) + '</div>';
    if (i.stale) notes += '<div class="note warn">' + I('alert', 's') + ' ' + esc(t('d_stale')) + '</div>';
    const pen = ob.penalty;
    dialog('<div class="dlg-h"><div style="flex:1"><span class="form">' + esc(ob.form) + '</span> ' + urgHtml(i.days) + '<h2 id="dlgT">' + esc(pick(ob.title)) + '</h2></div><button class="ibtn" data-act="close" aria-label="' + esc(t('close')) + '">' + I('x') + '</button></div>' +
      '<dl class="kv"><dt>' + esc(t('d_date')) + '</dt><dd><b>' + esc(fmtL(i.date)) + '</b> · ' + esc(when(i.days)) + (i.start ? '<br><span class="tiny">' + esc(fmt(i.start)) + ' → ' + esc(fmt(i.date)) + '</span>' : '') + '</dd>' +
      (i.legalDate !== i.date ? '<dt>' + esc(t('d_legal_date')) + '</dt><dd><s>' + esc(fmtL(i.legalDate)) + '</s></dd>' : '') +
      '<dt>' + esc(t('d_period')) + '</dt><dd>' + esc(TB.periodText(i, lang)) + '</dd><dt>' + esc(t('d_office')) + '</dt><dd>' + esc(pick(off)) + '</dd></dl>' + notes +
      '<h3>' + esc(t('d_who')) + '</h3><p>' + esc(pick(ob.who)) + '</p><h3>' + esc(t('d_basis')) + '</h3><p>' + esc(ob.legal) + '</p><h3>' + esc(t('d_sources')) + '</h3><ul class="srcs">' +
      TB.srcList(R, ob.src).map((s) => '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + I('ext', 's') + '<span>' + esc(s.title) + '</span></a></li>').join('') + '</ul>' +
      '<p class="tiny">' + I('shield', 's') + ' ' + esc(t('d_checked', { d: fmt(ob.checked) })) + '</p>' +
      '<div class="btns" style="margin-top:12px"><a class="btn sm" href="' + esc(TB.links.googleEvent(ttl, i.date, details)) + '" target="_blank" rel="noopener">' + I('cal', 's') + esc(t('add_g')) + '</a><a class="btn sm" href="' + esc(TB.links.outlookEvent(ttl, i.date, details)) + '" target="_blank" rel="noopener">' + I('cal', 's') + esc(t('add_o')) + '</a><button class="btn sm" data-act="ics1" data-k="' + esc(i.key) + '">' + I('down', 's') + esc(t('add_ics')) + '</button>' +
      '<a class="btn sm" href="' + esc(TB.links.wa(waText(i))) + '" target="_blank" rel="noopener">' + I('chat', 's') + esc(t('share_wa')) + '</a>' + (pen ? '<button class="btn sm" data-act="pen-from" data-k="' + esc(i.key) + '">' + I('scale', 's') + esc(t('estimate')) + '</button>' : '') +
      '<button class="btn sm g" data-act="map-from" data-o="' + esc(ob.office) + '">' + I('map', 's') + esc(t('d_find')) + '</button></div>' +
      '<p class="disc">' + I('info', 's') + '<span>' + esc(t('disclaimer')) + '</span></p>');
  }

  // ---------- calendar ----------
  function viewCal(m) {
    const all = list(TB.addDays(today(), -400), TB.addDays(today(), 800));
    const fam = S.calFam; const shown = all.filter((i) => fam === 'all' || i.ob.family === fam);
    const ym = S.calMonth || today().slice(0, 7);
    const head = '<div class="row between"><h1>' + esc(t('cal_title')) + '</h1><div class="seg" role="group" aria-label="' + esc(t('cal_title')) + '"><button data-act="calv" data-v="month" aria-pressed="' + (S.calView === 'month') + '">' + I('grid', 's') + esc(t('view_month')) + '</button><button data-act="calv" data-v="list" aria-pressed="' + (S.calView === 'list') + '">' + I('list', 's') + esc(t('view_list')) + '</button></div></div>' +
      '<div class="seg" style="margin:10px 0 14px" role="group" aria-label="' + esc(t('all')) + '">' + ['all', 'fiscal', 'social', 'legal'].map((f) => '<button class="fchip" data-act="calf" data-v="' + f + '" aria-pressed="' + (fam === f) + '">' + (f !== 'all' ? '<i class="sw" style="background:' + famColor[f] + '"></i>' : '') + esc(f === 'all' ? t('all') : pick(R.families[f])) + '</button>').join('') + '</div>';
    let body = '';
    if (S.calView === 'list') {
      const up = shown.filter((i) => i.days >= -31 && i.days <= 400); let cur = '';
      body = '<div class="card">';
      for (const i of up) { const k = i.date.slice(0, 7); if (k !== cur) { if (cur) body += '</ul>'; cur = k; body += '<h2 style="margin-top:14px;text-transform:capitalize">' + esc(TB.monthName(k, lang)) + '</h2><ul class="dl">'; } body += itemHtml(i); }
      body += (cur ? '</ul>' : '<p>' + esc(t('nothing')) + '</p>') + '</div>';
    } else {
      const y = +ym.slice(0, 4), mo = +ym.slice(5, 7); const first = TB.ymd(y, mo, 1); const start = TB.addDays(first, -TB.dow(first));
      const wd = []; for (let k = 0; k < 7; k++) wd.push(new Date(TB.ms(TB.addDays(start, k))).toLocaleDateString(lang === 'ar' ? 'ar-DZ' : lang === 'fr' ? 'fr-DZ' : 'en-GB', { weekday: 'short', timeZone: 'UTC' }));
      const sel = S.calDay && S.calDay.slice(0, 7) === ym ? S.calDay : null;
      const wdn = []; for (let k = 0; k < 7; k++) { let n = wd[k]; if (lang === 'ar') { try { n = new Date(TB.ms(TB.addDays(start, k))).toLocaleDateString('ar-DZ', { weekday: 'narrow', timeZone: 'UTC' }); } catch (e) { /* old browser: keep the short name */ } } wdn.push(n); }
      let cells = wd.map((w, k) => '<div class="wd" aria-hidden="true">' + (wdn[k] !== w ? '<span class="wl">' + esc(w) + '</span><span class="wn">' + esc(wdn[k]) + '</span>' : esc(w)) + '</div>').join('');
      const mine = S.mine;
      for (let k = 0; k < 42; k++) {
        const d = TB.addDays(start, k); const inM = d.slice(0, 7) === ym; if (k >= 35 && !inM) break;
        const its = shown.filter((i) => i.date === d); const hol = TB.holidayOn(R, d); const we = TB.isWeekend(R, d);
        const own = mine.filter((r) => r.date === d || (r.yearly && r.date.slice(5) === d.slice(5) && r.date <= d));
        const lab = fmtL(d) + (hol ? ' · ' + t('holiday') + ' : ' + pick(hol.name) + (hol.est ? ' (' + t('est_short') + ')' : '') : '') + (its.length ? ' · ' + its.map((i) => i.ob.form).join(', ') : '') + (own.length ? ' · ' + own.map((r) => r.title).join(', ') : '');
        cells += '<button class="' + (inM ? '' : 'out ') + (we ? 'we ' : '') + (hol ? 'hol ' : '') + (d === today() ? 'today' : '') + '" data-act="calday" data-v="' + d + '" aria-pressed="' + (d === sel) + '" aria-label="' + esc(lab) + '"><span>' + (+d.slice(8)) + (hol && hol.est ? '<sup>~</sup>' : '') + '</span><span class="dots">' + its.slice(0, 4).map((i) => '<i style="background:' + famColor[i.ob.family] + '"></i>').join('') + own.slice(0, 2).map(() => '<i style="background:var(--sun)"></i>').join('') + '</span></button>';
      }
      const dayList = sel ? shown.filter((i) => i.date === sel) : shown.filter((i) => i.date.slice(0, 7) === ym);
      const hol = sel ? TB.holidayOn(R, sel) : null;
      const own = sel ? mine.filter((r) => r.date === sel || (r.yearly && r.date.slice(5) === sel.slice(5))) : [];
      body = '<div class="cal-wrap"><section class="card"><div class="mhead"><button class="ibtn" data-act="calm" data-v="-1" aria-label="' + esc(t('prev_m')) + '">' + I('prev', 'flip') + '</button><h2 aria-live="polite">' + esc(TB.monthName(ym, lang)) + '</h2><button class="btn sm g" data-act="calm" data-v="0">' + esc(t('today_btn')) + '</button><button class="ibtn" data-act="calm" data-v="1" aria-label="' + esc(t('next_m')) + '">' + I('next', 'flip') + '</button></div><div class="month">' + cells + '</div>' +
        '<div class="legend" style="margin-top:12px"><span><i class="sw" style="background:var(--sea-soft);border:1px solid var(--sea)"></i>' + esc(t('holiday')) + ' (~ ' + esc(t('est_short')) + ')</span><span><i class="sw" style="border:1px solid var(--line2)"></i>' + esc(t('weekend')) + '</span><span><i class="sw" style="background:var(--sun)"></i>' + esc(t('mine')) + '</span></div></section>' +
        '<section class="card"><h2>' + esc(sel ? fmtL(sel) : TB.monthName(ym, lang)) + '</h2>' + (hol ? '<p class="note mv">' + esc(t('holiday')) + ' : ' + esc(pick(hol.name)) + (hol.est ? ' · ' + esc(t('d_est')) : '') + '</p>' : '') +
        own.map((r) => '<p class="note ext">' + I('bell', 's') + ' ' + esc(r.title) + '</p>').join('') +
        (dayList.length ? '<ul class="dl">' + dayList.map(itemHtml).join('') + '</ul>' : '<p class="muted">' + esc(t('no_dl_day')) + '</p>') + '</section></div>';
    }
    // my reminders and event-based periods
    const p = P();
    const evs = R.events.filter((e) => e.profiles.includes(p.p) && (!e.employer || p.e !== 'none'));
    body += '<div class="grid g2 sec"><section class="card" aria-labelledby="mn"><h2 id="mn">' + I('bell') + ' ' + esc(t('mine')) + '</h2><p class="small muted">' + esc(t('mine_lead')) + '</p>' +
      (S.mine.length ? '<ul class="dl">' + S.mine.slice().sort((a, b) => (a.date < b.date ? -1 : 1)).map((r) => '<li class="row between" style="padding:8px 0"><span><b>' + esc(r.title) + '</b><br><span class="tiny">' + esc(fmtL(r.date)) + (r.yearly ? ' · ' + esc(t('r_yearly')) : '') + '</span></span><button class="btn sm d" data-act="mine-del" data-v="' + esc(r.id) + '" aria-label="' + esc(t('del') + ' ' + r.title) + '">' + I('trash', 's') + '</button></li>').join('') + '</ul>' : '<p class="tiny">' + esc(t('mine_empty')) + '</p>') +
      '<form id="mineF" class="sec" style="margin-top:12px"><label class="f" for="mT">' + esc(t('r_title')) + '</label><input class="in" id="mT" list="mP" required maxlength="120"><datalist id="mP">' + ['p_anae', 'p_cnrc', 'p_ins', 'p_lease'].map((k) => '<option value="' + esc(t(k)) + '">').join('') + '</datalist>' +
      '<label class="f" for="mD">' + esc(t('r_date')) + '</label><input class="in" id="mD" type="date" required><label class="check"><input type="checkbox" id="mY"> ' + esc(t('r_yearly')) + '</label><button class="btn p" type="submit">' + I('plus', 's') + esc(t('add')) + '</button></form></section>' +
      '<section class="card" aria-labelledby="ev"><h2 id="ev">' + I('clock') + ' ' + esc(t('events_title')) + '</h2><p class="small muted">' + esc(t('events_lead')) + '</p><ul class="dl">' + evs.map((e) => '<li style="padding:10px 0"><b>' + esc(pick(e.title)) + '</b><br><span class="tiny">' + esc(e.legal) + '</span>' + (e.unverified ? ' <span class="flag chk">' + esc(t('f_check')) + '</span>' : '') + '</li>').join('') + '</ul></section></div>';
    m.innerHTML = head + body;
    const f = $('#mineF', m);
    if (f) f.addEventListener('submit', (e) => { e.preventDefault(); const ti = $('#mT').value.trim(), d = $('#mD').value; if (!ti || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return; S.mine.push({ id: Date.now().toString(36), title: ti, date: d, yearly: $('#mY').checked }); store.set('mine', S.mine); toast(t('saved')); render(true); });
  }

  // ---------- penalty ----------
  const PT = ['pay_cash', 'ifu_file', 'ifu_pay', 'annual_file', 'cnas'];
  function viewPen(m) {
    const st = S.pen || (S.pen = { type: 'pay_cash', amount: '', due: TB.addDays(today(), -10), paid: today(), lateFiling: false, nil: false, notice: false });
    m.innerHTML = '<h1>' + esc(t('pen_title')) + '</h1><p class="muted">' + esc(t('pen_lead')) + '</p><div class="grid g2"><form class="card" id="penF" novalidate>' +
      '<label class="f" for="pT">' + esc(t('pen_type')) + '</label><select class="in" id="pT">' + PT.map((k) => '<option value="' + k + '"' + (st.type === k ? ' selected' : '') + '>' + esc(t('pt_' + k)) + '</option>').join('') + '</select>' +
      '<label class="f" for="pA">' + esc(t('pen_amount')) + '</label><input class="in" id="pA" inputmode="decimal" autocomplete="off" value="' + esc(st.amount) + '" placeholder="150 000">' +
      '<div class="grid g2" style="gap:12px"><div><label class="f" for="pD">' + esc(t('pen_due')) + '</label><input class="in" id="pD" type="date" value="' + esc(st.due) + '"></div><div><label class="f" for="pP">' + esc(t('pen_paid')) + '</label><input class="in" id="pP" type="date" value="' + esc(st.paid) + '"></div></div>' +
      '<label class="check" id="oLF"><input type="checkbox" id="pLF"' + (st.lateFiling ? ' checked' : '') + '> ' + esc(t('pen_late_filing')) + '</label><label class="check" id="oNil"><input type="checkbox" id="pNil"' + (st.nil ? ' checked' : '') + '> ' + esc(t('pen_nil')) + '</label><label class="check" id="oNo"><input type="checkbox" id="pNo"' + (st.notice ? ' checked' : '') + '> ' + esc(t('pen_notice')) + '</label>' +
      '</form><section class="card" aria-live="polite" id="penR"></section></div>';
    const upd = () => {
      st.type = $('#pT').value; st.amount = $('#pA').value; st.due = $('#pD').value; st.paid = $('#pP').value; st.lateFiling = $('#pLF').checked; st.nil = $('#pNil').checked; st.notice = $('#pNo').checked;
      $('#oLF').hidden = st.type !== 'pay_cash'; $('#oNil').hidden = !['ifu_file', 'annual_file'].includes(st.type); $('#oNo').hidden = !(st.type === 'annual_file' || (st.type === 'pay_cash' && st.lateFiling));
      const out = $('#penR'); const P0 = R.penalties[st.type];
      const cents = st.nil ? 0 : TB.parseDA(st.amount);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(st.due) || !/^\d{4}-\d{2}-\d{2}$/.test(st.paid)) { out.innerHTML = ''; return; }
      if (cents == null && !st.nil) { out.innerHTML = '<p class="muted">' + esc(t('bad_amount')) + '</p><p class="tiny">' + esc(P0.legal) + '</p>'; return; }
      const r = TB.penalty(R, st.type, cents || 0, st.due, st.paid, { lateFiling: st.lateFiling && st.type === 'pay_cash', nil: st.nil && ['ifu_file', 'annual_file'].includes(st.type), notice: st.notice && (st.type === 'annual_file' || (st.type === 'pay_cash' && st.lateFiling)) });
      if (r.late <= 0) { out.innerHTML = '<div class="pen-res ok"><h2>' + I('check') + ' ' + esc(t('pen_ontime')) + '</h2></div><p class="tiny" style="margin-top:10px">' + esc(P0.legal) + '</p>'; return; }
      const pct = (bp) => (bp / 100).toLocaleString(lang === 'ar' ? 'ar-DZ' : lang === 'fr' ? 'fr-DZ' : 'en-GB', { maximumFractionDigits: 2 }) + ' %';
      const parts = r.parts.map((p) => p.k === 'monthly' ? '<li>' + esc(t('part_monthly', { p: pct(p.bp), n: p.months })) + '</li>' : p.k === 'fine' ? '<li>' + esc(t('part_fine')) + ' : ' + esc(TB.da(p.da * 100, lang)) + '</li>' : '<li>' + esc(t('part_' + p.k)) + ' : ' + pct(p.bp) + '</li>').join('');
      const cap = P0.cap_bp || P0.tiers ? 2500 : null;
      out.innerHTML = '<div class="pen-res"><p class="lab" style="margin:0;font-weight:600">' + esc(t('pen_res')) + '</p><p class="big">' + esc(TB.da(r.cents, lang)) + '</p><p style="margin:0">' + (r.fine ? '' : esc(t('pen_rate')) + ' <b>' + pct(r.bp) + '</b> · ') + esc(t('pen_late')) + ' <b>' + esc(t('pen_days', { n: r.late })) + '</b></p>' +
        (cap && !r.fine && r.recovery_bp == null ? '<div class="meter" role="img" aria-label="' + esc(pct(r.bp) + ' / 25 %') + '"><i style="width:' + Math.min(100, (r.bp / 2500) * 100) + '%"></i></div><p class="tiny" style="margin:0">' + pct(r.bp) + ' / 25 % ' + esc(t('pen_cap')) + '</p>' : '') + '</div>' +
        '<ul class="small" style="margin-top:12px">' + parts + '</ul>' + (r.capped ? '<p class="note">' + esc(t('capped')) + '</p>' : '') + (r.combined ? '<p class="note">' + esc(t('combined')) + '</p>' : '') + (st.type === 'cnas' ? '<p class="note">' + esc(t('cnas_red')) + '</p>' : '') +
        (cents ? '<p>' + esc(t('pen_total')) + ' : <b>' + esc(TB.da(cents + r.cents, lang)) + '</b></p>' : '') + '<p class="tiny">' + esc(t('d_basis')) + ' : ' + esc(P0.legal) + '</p><p class="disc">' + I('info', 's') + '<span>' + esc(t('disclaimer')) + '</span></p>';
    };
    $('#penF', m).addEventListener('input', upd); $('#penF', m).addEventListener('change', upd); upd();
  }

  // ---------- map ----------
  // official online services, each address read on the body's own site (Tanbih holds no office address: see map_why)
  const ESERV = [['dgi', 'https://www.mfdgi.gov.dz/', 'doc'], ['cnas', 'https://teledeclaration.cnas.dz/', 'shield'], ['casnos', 'https://damancom.casnos.dz/', 'shield'], ['cnrc', 'https://sidjilcom.cnrc.dz/', 'building'], ['anae', 'https://anae.dz/', 'laptop']];
  const OFF_IC = { dgi: 'doc', cnas: 'shield', casnos: 'shield', cnrc: 'building', anae: 'laptop' };
  const MV = { api: null, tok: null, heat: null, from: null };
  // search: accents, Arabic short vowels, tatweel, hamza and alef forms, and a leading el / al / ال do not matter
  const normQ = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ئ/g, 'ي').replace(/ؤ/g, 'و')
    .toLowerCase().replace(/(^|[\s-])ال/g, '$1').replace(/(^|\s)(el|al)[\s'’-]+/g, '$1').replace(/[^a-z0-9\u0621-\u064A]/g, '');
  const wEn = (w) => (DZ.en && DZ.en[w[0]]) || w[1];
  function findW(q) {
    const k = normQ(q); if (!k) return [];
    const res = [];
    for (const w of DZ.wilayas) {
      let sc = null;
      if (/^\d+$/.test(k)) { if (w[0] === +k) sc = 0; else if (String(w[0]).startsWith(String(+k)) && k.length === 1) sc = 3; }
      else for (const nm of [w[1], w[2], wEn(w)].concat((DZ.alias || {})[w[0]] || [])) { const v = normQ(nm); if (v === k) sc = Math.min(sc == null ? 9 : sc, 0); else if (v.startsWith(k)) sc = Math.min(sc == null ? 9 : sc, 1); else if (v.includes(k)) sc = Math.min(sc == null ? 9 : sc, 2); }
      if (sc != null) res.push([sc, w]);
    }
    return res.sort((a, b) => a[0] - b[0] || a[1][0] - b[1][0]).slice(0, 8).map((x) => x[1]);
  }
  const mineW = () => (S.profile && S.profile.w ? +S.profile.w : null);
  function wLabel(n) {
    const w = wil(n); let s = pad2(n) + ' · ' + wName(w) + '. ' + t('m_capital', { c: wName(w) });
    if (n === mineW()) s += '. ' + t('m_yours');
    if (MV.heat && S.mapLayer === 'heat' && MV.heat.c[n]) s += '. ' + tp('m_heat_in', MV.heat.c[n]);
    return s;
  }
  function viewMap(m) {
    const mine = mineW(); if (S.mapW == null) S.mapW = mine || 16;
    const view = S.mapView || 'map', layer = S.mapLayer || 'base';
    MV.api = null; MV.tok = null;
    const seg = (act, cur, opts, label) => '<div class="seg mseg ' + act + '" role="group" aria-label="' + esc(label) + '">' + opts.map(([v, ic, w, extra]) => '<button type="button" data-act="' + act + '" data-v="' + v + '" aria-pressed="' + (cur === v) + '">' + I(ic, 's') + '<span class="sg-t">' + esc(t(w)) + '</span>' + (extra || '') + '</button>').join('') + '</div>';
    m.innerHTML = '<div class="mapx-head"><h1>' + esc(t('map_title')) + '</h1><p class="muted">' + esc(t('map_lead')) + '</p></div>' +
      '<div class="mapx' + (S.mapFull ? ' full' : '') + '" id="mapx">' +
      '<div class="mapx-bar"><div class="msearch"><label class="vh" for="mq">' + esc(t('m_search')) + '</label>' + I('search', 's') +
      '<input class="in" id="mq" type="search" role="combobox" aria-expanded="false" aria-controls="mqList" aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="' + esc(t('m_search_ph')) + '">' +
      '<ul class="mq-list" id="mqList" role="listbox" aria-label="' + esc(t('m_search')) + '" hidden></ul></div>' +
      seg('mview', view, [['map', 'map', 'm_v_map'], ['list', 'list', 'm_v_list']], t('m_view')) +
      seg('mlayer', layer, [['base', 'grid', 'm_l_base'], ['heat', 'users', 'm_l_heat', '<span class="pro-tag">Pro</span>']], t('m_layer')) + '</div>' +
      '<div class="mapx-stage">' +
      '<div id="map" dir="ltr" role="region" aria-label="' + esc(t('m_region')) + '" aria-describedby="mapKeys"' + (view === 'list' ? ' hidden' : '') + '><p class="map-msg">' + esc(t('m_loading')) + '</p></div>' +
      '<p class="vh" id="mapKeys">' + esc(t('m_keys')) + '</p>' +
      '<div class="mapx-legend" id="mapLegend"' + (view === 'list' ? ' hidden' : '') + '></div>' +
      '<div class="wlist-wrap" id="mapList"' + (view === 'map' ? ' hidden' : '') + '><h2 class="vh">' + esc(t('m_list_h')) + '</h2><ul class="wlist">' + listItems() + '</ul></div>' +
      '<aside class="wpanel" id="wpanel" aria-labelledby="wpT" hidden></aside></div></div>' +
      '<div class="mapx-foot">' +
      '<label class="switch"><input type="checkbox" role="switch" id="tl"' + (S.tiles ? ' checked' : '') + (navigator.onLine ? '' : ' disabled') + '><span class="sw-ui" aria-hidden="true"></span><span class="sw-t"><b>' + esc(t('tiles')) + '</b><span class="tiny">' + esc(t('tiles_note')) + '</span>' + (navigator.onLine ? '' : '<span class="tiny"> ' + esc(t('map_off')) + '</span>') + '</span></label>' +
      '<div class="near-box"><button class="btn sm" data-act="near">' + I('locate', 's') + esc(t('near')) + '</button><span class="tiny">' + esc(t('near_hint')) + '</span></div>' +
      '<p class="tiny">' + esc(t('map_why')) + '</p><p class="tiny">' + esc(t('ab_credits_t')) + '</p></div>';
    legend();
    $('#tl', m).addEventListener('change', (e) => { S.tiles = e.target.checked; store.set('tiles', S.tiles); render(true); const x = $('#tl'); if (x) x.focus(); });
    bindSearch(m);
    m.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if ($('#mqList') && !$('#mqList').hidden) return;
      if (S.mapPanel) { e.preventDefault(); closePanel(true); } else if (S.mapFull) { e.preventDefault(); toggleFull(); }
    });
    document.documentElement.classList.toggle('map-full', !!S.mapFull);
    if (S.mapPanel) openPanel(+S.mapW, 'restore');
    if (layer === 'heat') loadHeat();
    if (view === 'map') mountMap(m);
  }
  function mountMap(m) {
    if (!self.TMAP) return;
    const tok = MV.tok = {};
    self.TMAP.mount({ el: $('#map', m), DZ, sel: +S.mapW, mine: mineW(), open: !!S.mapPanel, tiles: S.tiles && navigator.onLine, t, wName, label: wLabel,
      onPick: (n, how) => openPanel(n, how), onEscape: () => { if (S.mapPanel) closePanel(true); else if (S.mapFull) toggleFull(); }, onFull: toggleFull,
      panel: () => { const e = $('#wpanel'); return e && !e.hidden ? e : null; } })
      .then((api) => { if (MV.tok !== tok || !api) return; MV.api = api; const msg = $('#map .map-msg'); if (msg) msg.remove(); if (S.mapFull) api.setFull(true); if (S.mapLayer === 'heat' && MV.heat && MV.heat.total) api.setHeat(MV.heat); })
      .catch(() => { const msg = $('#map .map-msg'); if (msg) msg.textContent = t('m_geo_err'); });
  }
  function listItems() {
    const mine = mineW(); const c = S.mapLayer === 'heat' && MV.heat ? MV.heat.c : {};
    return DZ.wilayas.map((w) => '<li><button type="button" class="wli" data-act="wsel" data-v="' + w[0] + '" aria-pressed="' + (S.mapPanel && +S.mapW === w[0]) + '"><span class="wli-c">' + pad2(w[0]) + '</span><span class="wli-n"><b>' + esc(wName(w)) + '</b><small' + (lang === 'ar' ? ' lang="fr" dir="ltr">' + esc(w[1]) : ' lang="ar" dir="rtl">' + esc(w[2])) + '</small></span>' +
      (w[0] === mine ? '<span class="wli-b own">' + I('home', 's') + '<span>' + esc(t('m_yours')) + '</span></span>' : '') + (c[w[0]] ? '<span class="wli-b"><span aria-hidden="true">' + c[w[0]] + '</span><span class="vh">' + esc(tp('cl', c[w[0]])) + '</span></span>' : '') + '</button></li>').join('');
  }
  function legend() {
    const el = $('#mapLegend'); if (!el) return;
    if (S.mapLayer !== 'heat') { el.innerHTML = '<h2 class="vh">' + esc(t('m_legend')) + '</h2><ul><li><i class="lg-cap"></i>' + esc(t('lg_cap')) + '</li>' + (mineW() ? '<li><i class="lg-own"></i>' + esc(t('m_yours')) + '</li>' : '') + '<li><i class="lg-sel"></i>' + esc(t('lg_sel')) + '</li></ul>'; return; }
    const h = MV.heat;
    if (!h) { el.innerHTML = '<p class="tiny">' + esc(t('m_loading')) + '</p>'; return; }
    if (!h.total) { el.innerHTML = '<h2>' + esc(t('m_heat_t')) + '</h2><p class="small">' + esc(t('m_heat_empty')) + '</p><div class="btns"><button class="btn sm" data-act="heat-demo">' + I('spark', 's') + esc(t('m_heat_demo')) + '</button><a class="btn sm g" href="#/pro">' + esc(t('m_open_pro')) + '</a></div>'; return; }
    const steps = self.TMAP ? self.TMAP.breaks(h.c) : [];
    el.innerHTML = '<h2>' + esc(t('m_heat_t')) + (h.sample ? ' <span class="chip sm-chip">' + esc(t('m_heat_sample')) + '</span>' : '') + '</h2><ul class="lg-steps">' +
      steps.map(([a, b], i) => '<li><i data-h="' + self.TMAP.shade(i, steps.length) + '"></i>' + (a === b ? a : a + '–' + b) + '</li>').join('') + '</ul><p class="tiny">' + esc(t('m_heat_priv')) + '</p>';
  }
  async function loadHeat() {
    if (!self.TPRO || !self.TPRO.wilayaCounts) return;
    try { MV.heat = await self.TPRO.wilayaCounts(!!S.heatSample); } catch (e) { MV.heat = { c: {}, total: 0 }; }
    if (route() !== 'map') return;
    legend();
    const ul = $('.wlist'); if (ul) ul.innerHTML = listItems();
    if (MV.api) MV.api.setHeat(MV.heat.total ? MV.heat : null);
    if (S.mapPanel) { const el = $('#wpanel'); if (el && !el.hidden) { const sc = el.scrollTop; el.innerHTML = panelHtml(+S.mapW); el.scrollTop = sc; } }
  }
  function panelHtml(n) {
    const w = wil(n); if (!w) return '';
    const mine = mineW(); const cap = wName(w);
    const names = [];
    if (lang !== 'fr' && !(lang === 'en' && wEn(w) === w[1])) names.push(['fr', w[1], 'ltr']);
    if (lang !== 'ar') names.push(['ar', w[2], 'rtl']);
    if (lang !== 'en' && wEn(w) !== w[1]) names.push(['en', wEn(w), 'ltr']);
    const alt = names.map(([l, v, d]) => '<span lang="' + l + '" dir="' + d + '">' + esc(v) + '</span>').join(' · ');
    const qName = lang === 'ar' ? w[2] : w[1];
    const up = list().filter((i) => i.days >= 0 && !i.ob.optional).slice(0, 3);
    const hc = S.mapLayer === 'heat' && MV.heat && MV.heat.total ? (MV.heat.c[n] || 0) : null;
    const gDir = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(w[1] + ', Algérie');
    const oDir = w.length >= 5 ? 'https://www.openstreetmap.org/directions?route=%3B' + w[3] + '%2C' + w[4] + '#map=11/' + w[3] + '/' + w[4] : null;
    return '<div class="wp-grab" aria-hidden="true"><i></i></div>' +
      '<div class="wp-head"><span class="wp-code" aria-hidden="true">' + pad2(n) + '</span><div class="wp-tt"><h2 id="wpT" tabindex="-1">' + esc(cap) + '</h2>' +
      (alt ? '<p class="wp-alt">' + alt + '</p>' : '') + '<p class="wp-meta">' + esc(t('m_code', { n: pad2(n) })) + ' · ' + esc(t('m_capital', { c: cap })) + '</p>' +
      '<div class="wp-chips">' + (n === mine ? '<span class="chip own">' + I('home', 's') + esc(t('m_yours')) + '</span>' : '') + (n >= 59 ? '<span class="chip">' + esc(t('m_new')) + '</span>' : '') +
      (hc != null ? '<span class="chip heat-chip">' + I('users', 's') + esc(hc ? tp('m_heat_in', hc) : t('m_heat_none')) + '</span>' : '') + '</div></div>' +
      '<button type="button" class="ibtn wp-x" data-act="wp-close" aria-label="' + esc(t('m_close')) + '">' + I('x') + '</button></div>' +
      '<div class="wp-body">' +
      '<p class="wp-lbl">' + I('pin', 's') + esc(t('m_dir')) + '</p><div class="btns wp-acts"><a class="btn p sm" href="' + esc(gDir) + '" target="_blank" rel="noopener" aria-label="' + esc(t('m_dir_g')) + '">' + esc(t('gmaps')) + '</a>' + (oDir ? '<a class="btn sm" href="' + esc(oDir) + '" target="_blank" rel="noopener" aria-label="' + esc(t('m_dir_o')) + '">' + esc(t('osm')) + '</a>' : '') +
      (S.profile && n !== mine ? '<button type="button" class="btn sm g" data-act="wsetmine" data-v="' + n + '">' + I('home', 's') + esc(t('m_setmine')) + '</button>' : '') + '</div>' +
      (n >= 59 ? '<p class="note small">' + esc(t('new_w')) + '</p>' : '') +
      '<section class="wp-sec" aria-labelledby="wpN"><h3 id="wpN">' + I('bell', 's') + esc(t('m_next')) + '</h3>' + (up.length ? '<ul class="dl">' + up.map(itemHtml).join('') + '</ul>' : '<p class="small muted">' + esc(t('nothing')) + '</p>') + '<p class="tiny">' + esc(t('m_next_note')) + '</p></section>' +
      '<section class="wp-sec" aria-labelledby="wpF"><h3 id="wpF">' + I('search', 's') + esc(t('m_find')) + '</h3><p class="tiny">' + esc(t('m_find_hint', { c: cap })) + '</p><ul class="wp-off">' +
      Object.entries(R.offices).map(([k, o]) => { const q = (o.q[lang === 'ar' ? 'ar' : 'fr'] || o.q.fr) + ' ' + qName; return '<li><span class="oi">' + I(OFF_IC[k] || 'building', 's') + '</span><span class="wp-on">' + esc(pick(o)) + '</span><span class="wp-ob"><a class="btn sm" href="' + esc(TB.links.osm(q)) + '" target="_blank" rel="noopener" aria-label="' + esc(pick(o) + ', ' + cap + ' : ' + t('osm')) + '">' + esc(t('osm')) + '</a><a class="btn sm" href="' + esc(TB.links.gmaps(q)) + '" target="_blank" rel="noopener" aria-label="' + esc(pick(o) + ', ' + cap + ' : ' + t('gmaps')) + '">' + esc(t('gmaps')) + '</a></span></li>'; }).join('') + '</ul></section>' +
      '<section class="wp-sec" aria-labelledby="wpE"><h3 id="wpE">' + I('laptop', 's') + esc(t('m_eserv')) + '</h3><ul class="wp-es">' + ESERV.map(([k, u, ic]) => '<li><a href="' + esc(u) + '" target="_blank" rel="noopener">' + I(ic, 's') + '<span>' + esc(t('es_' + k)) + '</span>' + I('ext', 's') + '</a></li>').join('') + '</ul></section>' +
      '<details class="wp-sec"><summary>' + esc(t('your_file')) + '</summary><p class="small">' + esc(pick(R.dgi_structures)) + '</p></details></div>';
  }
  function openPanel(n, how) {
    const el = $('#wpanel'); if (!el || !wil(n)) return;
    const again = S.mapPanel && +S.mapW === n && !el.hidden;
    S.mapW = n; S.mapPanel = true;
    if (how === 'key' || how === 'search' || how === 'list') MV.from = document.activeElement;
    el.innerHTML = panelHtml(n); el.scrollTop = 0; el.hidden = false; el.style.transform = ''; el.classList.remove('tall');
    // phones: bring the map under the header so the wilaya shows above the sheet
    if (how !== 'restore' && S.mapView !== 'list' && !S.mapFull && !matchMedia('(min-width: 960px)').matches) { const x = $('#mapx .mapx-stage'); if (x) { const top = x.getBoundingClientRect().top + scrollY - (($('.top') || {}).offsetHeight || 64); if (Math.abs(scrollY - top) > 4) window.scrollTo({ top, behavior: 'instant' }); } }
    if (reduceMotion()) el.classList.add('open'); else requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('open')));
    $$('.wlist [data-act=wsel]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.v === n)));
    bindSheet(el);
    if (how !== 'restore') say(t('m_opened', { w: wName(wil(n)) }));
    if (how === 'key' || how === 'search' || how === 'list' || how === 'near') { const h = $('#wpT'); if (h) h.focus({ preventScroll: true }); }
    if (MV.api && how !== 'restore') MV.api.select(n, { fly: !again });
  }
  // Escape also closes the card (or leaves full screen) when focus is outside the map, as after a mouse or touch pick (focus on body)
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented || !$('#mapx') || $('dialog[open]')) return;
    if ($('#mapx').contains(e.target) && e.target !== document.body) return; // the map's own listener handles it
    if (S.mapPanel) { e.preventDefault(); closePanel(false); } else if (S.mapFull) { e.preventDefault(); toggleFull(); }
  });
  function closePanel(back) {
    const el = $('#wpanel'); if (!el) return;
    S.mapPanel = false; el.classList.remove('open', 'tall'); el.style.transform = '';
    const done = () => { if (!S.mapPanel) { el.hidden = true; el.innerHTML = ''; } };
    if (reduceMotion()) done(); else setTimeout(done, 260);
    $$('.wlist [data-act=wsel]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    if (MV.api) MV.api.select(null);
    if (back) {
      const f = MV.from; MV.from = null;
      if (f && f.isConnected) f.focus({ preventScroll: true });
      else if (S.mapView !== 'list' && MV.api) MV.api.focus(+S.mapW);
      else { const b = $('.wlist [data-act=wsel][data-v="' + S.mapW + '"]'); if (b) b.focus(); }
    }
  }
  const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // the bottom sheet follows a downward swipe on its handle or header, and closes past 90 px
  function bindSheet(el) {
    if (el.dataset.sheet) return; el.dataset.sheet = '1';
    el.addEventListener('scroll', () => { if (el.scrollTop > 8) el.classList.add('tall'); }, { passive: true });
    let y0 = null, dy = 0;
    el.addEventListener('touchstart', (e) => { if (!e.target.closest('.wp-grab, .wp-head') || e.target.closest('button, a') || matchMedia('(min-width: 960px)').matches) return; y0 = e.touches[0].clientY; dy = 0; el.style.transition = 'none'; }, { passive: true });
    el.addEventListener('touchmove', (e) => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); el.style.transform = 'translateY(' + dy + 'px)'; }, { passive: true });
    el.addEventListener('touchend', () => { if (y0 == null) return; y0 = null; el.style.transition = ''; if (dy > 90) closePanel(false); else el.style.transform = ''; });
  }
  function toggleFull() {
    S.mapFull = !S.mapFull; const x = $('#mapx'); if (x) x.classList.toggle('full', S.mapFull);
    document.documentElement.classList.toggle('map-full', S.mapFull);
    if (MV.api) MV.api.setFull(S.mapFull);
    const b = $('#map [data-z=full]'); if (b) b.focus();
  }
  function bindSearch(m) {
    const q = $('#mq', m), ul = $('#mqList', m); let res = [], act = -1;
    const draw = () => {
      ul.innerHTML = res.length ? res.map((w, i) => '<li role="option" id="mqo' + w[0] + '" data-v="' + w[0] + '" aria-selected="' + (i === act) + '"><span class="wli-c">' + pad2(w[0]) + '</span><b>' + esc(wName(w)) + '</b><small' + (lang === 'ar' ? ' lang="fr" dir="ltr">' + esc(w[1]) : ' lang="ar" dir="rtl">' + esc(w[2])) + '</small></li>').join('') : '<li class="mq-none" role="option" aria-disabled="true" aria-selected="false">' + esc(t('m_noresult')) + '</li>';
      const open = !!q.value.trim(); ul.hidden = !open; q.setAttribute('aria-expanded', String(open));
      if (act >= 0 && res[act]) q.setAttribute('aria-activedescendant', 'mqo' + res[act][0]); else q.removeAttribute('aria-activedescendant');
    };
    const go = (n) => {
      q.value = ''; res = []; act = -1; draw();
      if (S.mapView === 'list') { openPanel(n, 'search'); const b = $('.wlist [data-act=wsel][data-v="' + n + '"]'); if (b) b.scrollIntoView({ block: 'nearest' }); }
      else openPanel(n, 'search');
    };
    q.addEventListener('input', () => { res = findW(q.value); act = res.length ? 0 : -1; draw(); if (q.value.trim()) say(res.length ? t('m_results', { n: res.length }) : t('m_noresult')); });
    q.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' && res.length) { e.preventDefault(); act = (act + 1) % res.length; draw(); }
      else if (e.key === 'ArrowUp' && res.length) { e.preventDefault(); act = (act - 1 + res.length) % res.length; draw(); }
      else if (e.key === 'Enter') { e.preventDefault(); if (res[act]) go(res[act][0]); }
      else if (e.key === 'Escape' && !ul.hidden) { e.preventDefault(); e.stopPropagation(); q.value = ''; res = []; act = -1; draw(); }
    });
    ul.addEventListener('mousedown', (e) => e.preventDefault());
    ul.addEventListener('click', (e) => { const li = e.target.closest('li[data-v]'); if (li) go(+li.dataset.v); });
    q.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== q) { ul.hidden = true; q.setAttribute('aria-expanded', 'false'); } }, 150));
  }
  function nearMe() {
    if (!navigator.geolocation) return toast(t('near_err'));
    navigator.geolocation.getCurrentPosition((pos) => {
      const { latitude: la, longitude: lo } = pos.coords; let best = null, bd = 1e9;
      let n = MV.api ? MV.api.whereIs(la, lo) : null;
      if (!n) { for (const w of DZ.wilayas) if (w.length >= 5) { const d = (w[3] - la) ** 2 + ((w[4] - lo) * Math.cos(la * Math.PI / 180)) ** 2; if (d < bd) { bd = d; best = w; } } n = best && best[0]; }
      if (!n) return toast(t('near_err'));
      if (MV.api) MV.api.here(la, lo);
      if (route() === 'map' && $('#wpanel')) openPanel(n, 'near'); else { S.mapW = n; S.mapPanel = true; render(true); }
      toast(t('near_found', { w: wName(wil(n)) }));
    }, () => toast(t('near_err')), { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 });
  }

  // ---------- pro ----------
  function viewPro(m) { if (self.TPRO) self.TPRO.render(m); else m.innerHTML = '<p>…</p>'; }

  // ---------- about ----------
  function viewAbout(m) {
    const H = TB.holidays(R, +today().slice(0, 4)), H2 = TB.holidays(R, +today().slice(0, 4) + 1);
    const hol = Object.entries(Object.assign({}, H, H2)).filter(([d]) => d >= today()).sort().slice(0, 16);
    m.innerHTML = '<h1>' + esc(t('about_title')) + '</h1><div class="grid g2"><section class="card"><h2>' + I('shield') + ' ' + esc(t('ab_rules', { d: fmt(R.checked) })) + '</h2><p>' + esc(t('ab_rules_lead')) + '</p><p class="tiny">' + esc(t('d_basis')) + ' · v' + R.version + '</p></section>' +
      '<section class="card"><h2>' + I('lock') + ' ' + esc(t('ab_priv')) + '</h2><p>' + esc(t('ab_priv_lead')) + '</p><a class="btn sm" href="/privacy/tanbih/">' + esc(t('ab_priv_link')) + '</a></section></div>' +
      '<section class="card sec"><h2>' + esc(t('ab_hol')) + '</h2><table class="t"><tbody>' + hol.map(([d, h]) => '<tr><td>' + esc(fmtL(d)) + '</td><td>' + esc(pick(h.name)) + (h.est ? ' <span class="flag mv">' + esc(t('est_short')) + '</span>' : '') + '</td></tr>').join('') + '</tbody></table><p class="tiny" style="margin-top:8px">' + esc(R.holidays.hijri_note) + '</p></section>' +
      '<section class="card sec"><h2>' + esc(t('ab_src')) + '</h2><ul class="srcs">' + Object.values(R.sources).map((s) => '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + I('ext', 's') + '<span>' + esc(s.title) + '</span></a></li>').join('') + '</ul></section>' +
      '<section class="card sec"><h2>' + esc(t('ab_credits')) + '</h2><p class="small">' + esc(t('ab_credits_t')) + '</p><p class="disc">' + I('info', 's') + '<span>' + esc(t('disclaimer')) + '</span></p></section>';
  }

  // ---------- actions ----------
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act;
    const A = {
      lang: () => { setLang(b.dataset.l); render(true); const nb = $('[data-act=lang][data-l=' + b.dataset.l + ']'); if (nb) nb.focus(); },
      theme: () => { S.theme = isDark() ? 'light' : 'dark'; store.set('theme', S.theme); applyTheme(); render(true); const nb = $('[data-act=theme]'); if (nb) nb.focus(); },
      setup: () => { S.wz = null; location.hash = '#/setup'; },
      'wz-p': () => { S.wz.p = b.dataset.v; render(true); const nb = $('[data-act=wz-p][data-v=' + b.dataset.v + ']'); if (nb) nb.focus(); },
      'wz-e': () => { S.wz.e = b.dataset.v; render(true); const nb = $('[data-act=wz-e][data-v=' + b.dataset.v + ']'); if (nb) nb.focus(); },
      'wz-next': () => { S.wz.step = S.wz.step === 1 && S.wz.p === 'ae' ? 3 : S.wz.step + 1; if (S.wz.p === 'ae') S.wz.e = 'none'; render(true); const h = $('#main h2'); if (h) { h.setAttribute('tabindex', '-1'); h.focus(); } },
      'wz-back': () => { S.wz.step = S.wz.step === 3 && S.wz.p === 'ae' ? 1 : S.wz.step - 1; render(true); },
      'wz-done': () => { const w = $('#wzW') && $('#wzW').value; S.profile = { p: S.wz.p, e: S.wz.p === 'ae' ? 'none' : S.wz.e, w: w ? +w : null }; store.set('profile', S.profile); S.wz = null; S.mapW = null; location.hash = '#/home'; },
      open: () => openDetail(b.dataset.k),
      close: closeDialog,
      'chart-toggle': () => { S.chartTable = !S.chartTable; render(true); const nb = $('[data-act=chart-toggle]'); if (nb) nb.focus(); },
      'dl-ics': () => { const l = list(TB.addDays(today(), -31), TB.addDays(today(), 460)); download('tanbih-' + feedFile(P()), TB.ics(R, l, { lang, words: icsWords(), name: 'Tanbih', custom: S.mine }), 'text/calendar'); },
      ics1: () => { const i = list(TB.addDays(today(), -400), TB.addDays(today(), 800)).find((x) => x.key === b.dataset.k); if (i) download('tanbih-' + i.key.replace(/[^a-z0-9]+/gi, '-') + '.ics', TB.ics(R, [i], { lang, words: icsWords(), name: 'Tanbih' }), 'text/calendar'); },
      copy: () => { const v = b.dataset.v; (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(() => toast(t('copied')), () => { prompt(t('copy_link'), v); }); },
      'pen-from': () => { const i = list(TB.addDays(today(), -400), TB.addDays(today(), 800)).find((x) => x.key === b.dataset.k); if (!i) return; S.pen = { type: i.ob.penalty, amount: '', due: i.date, paid: TB.addDays(i.date, 20), lateFiling: false, nil: false, notice: false }; closeDialog(); location.hash = '#/pen'; },
      'map-from': () => { closeDialog(); S.mapW = P().w || 16; S.mapPanel = true; S.mapView = 'map'; location.hash = '#/map'; },
      'wp-close': () => closePanel(true),
      wsel: () => openPanel(+b.dataset.v, 'list'),
      mview: () => { S.mapView = b.dataset.v; store.set('mapView', S.mapView); render(true); const nb = $('[data-act=mview][data-v=' + b.dataset.v + ']'); if (nb) nb.focus(); },
      mlayer: () => { S.mapLayer = b.dataset.v; store.set('mapLayer', S.mapLayer); if (S.mapLayer !== 'heat') S.heatSample = false; render(true); const nb = $('[data-act=mlayer][data-v=' + b.dataset.v + ']'); if (nb) nb.focus(); },
      'heat-demo': () => { S.heatSample = true; loadHeat().then(() => { const h = $('#mapLegend h2'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }); },
      wsetmine: () => { if (!S.profile) return; S.profile = Object.assign({}, S.profile, { w: +b.dataset.v }); store.set('profile', S.profile); toast(t('m_setmine_ok', { w: wName(wil(+b.dataset.v)) })); render(true); const h = $('#wpT'); if (h) h.focus({ preventScroll: true }); },
      calv: () => { S.calView = b.dataset.v; render(true); },
      calf: () => { S.calFam = b.dataset.v; render(true); const nb = $('[data-act=calf][data-v=' + b.dataset.v + ']'); if (nb) nb.focus(); },
      calm: () => { const v = +b.dataset.v; const cur = S.calMonth || today().slice(0, 7); S.calMonth = v === 0 ? today().slice(0, 7) : TB.addMonths(cur + '-01', v).slice(0, 7); S.calDay = v === 0 ? today() : null; render(true); const nb = $('[data-act=calm][data-v="' + v + '"]'); if (nb) nb.focus(); },
      calday: () => { S.calDay = b.dataset.v; S.calMonth = b.dataset.v.slice(0, 7); render(true); const nb = $('[data-act=calday][data-v="' + b.dataset.v + '"]'); if (nb) nb.focus(); },
      'mine-del': () => { const id = b.dataset.v; const old = S.mine.slice(); S.mine = S.mine.filter((r) => r.id !== id); store.set('mine', S.mine); render(true); toast(t('saved'), { label: t('undo'), fn: () => { S.mine = old; store.set('mine', old); render(true); } }); },
      near: nearMe,
    };
    if (A[a]) { e.preventDefault(); A[a](); }
  });
  window.addEventListener('hashchange', () => {
    const h = location.hash;
    if (/^#pro=/.test(h)) return; // handled by pro.js
    render();
  });
  const net = () => document.body.classList.toggle('offline', !navigator.onLine);
  window.addEventListener('online', net); window.addEventListener('offline', net);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (!S.theme) render(true); });

  // shared with pro.js and map.js
  self.TAPP = { R, TB, TA, DZ, t, esc, $, $$, store, toast, say, dialog, closeDialog, download, pick, fmt, fmtL, wil, wName, urg, when, list, get lang() { return lang; }, today, render, ORIGIN, BASE, famColor, pad2 };

  function start() {
    applyTheme(); setLang(lang); net();
    if (/^#pro=/.test(location.hash) && self.TPRO) self.TPRO.activateFromHash();
    render();
    if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
