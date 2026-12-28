/* OmniSports UI kit: icons, router, actions, sheets, toasts, theming, splash, stories,
   command palette, confetti, sharing. */
'use strict';
(function (OS) {
  const { esc, t } = OS;

  /* ---------- icons (stroke, 24 grid) ---------- */
  const P = {
    home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
    cal: 'M4 5h16v16H4zM4 10h16M9 3v4M15 3v4',
    chat: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z',
    log: 'M5 4h11l3 3v13H5zM9 9h6M9 13h6M9 17h4',
    users: 'M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20M9.5 10.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM21 20v-1.5a4 4 0 0 0-3-3.8M15.5 3.6a3.5 3.5 0 0 1 0 6.8',
    club: 'M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z M9 12l2 2 4-4',
    menu: 'M4 7h16M4 12h16M4 17h16',
    plus: 'M12 5v14M5 12h14',
    bell: 'M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9zM10 20a2 2 0 0 0 4 0',
    search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-3.5-3.5',
    chev: 'M9 6l6 6-6 6', back: 'M15 6l-6 6 6 6', x: 'M6 6l12 12M18 6L6 18', check: 'M5 12.5l4.5 4.5L19 7.5',
    pin: 'M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
    clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
    share: 'M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v14',
    wallet: 'M3 7a2 2 0 0 1 2-2h13v4M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2zM16 14.5h.01',
    trophy: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3',
    star: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z',
    mic: 'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zM19 11a7 7 0 0 1-14 0M12 18v3',
    img: 'M4 5h16v14H4zM4 15l4-4 5 5M14 13l2-2 4 4M9 9.5a1.5 1.5 0 1 0 0-.01',
    send: 'M4 12l16-8-6 16-2.5-6.5z',
    settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1A2 2 0 1 1 4.3 17l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1A2 2 0 1 1 7 4.3l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1A2 2 0 1 1 19.7 7l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
    palette: 'M12 21a9 9 0 1 1 9-9c0 2.5-2 3.5-3.5 3.5H15a2 2 0 0 0-1.5 3.3A1.5 1.5 0 0 1 12 21zM7.5 11.5h.01M10 7.5h.01M14.5 7.5h.01M17 11h.01',
    globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18',
    logout: 'M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3',
    trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
    info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7.5v.01',
    bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
    flame: 'M12 22c4 0 7-2.8 7-7 0-4.5-4-6.5-4-11-3 1.5-5 4.5-5 7.5-1-1-1.5-2-1.5-3C6 10 5 12.5 5 15c0 4.2 3 7 7 7z',
    qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2M14 18h2v2M18 18h2v2',
    dumbbell: 'M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11',
    edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
    copy: 'M8 8h12v12H8zM16 8V4H4v12h4',
    tv: 'M3 6h18v12H3zM8 21h8M12 18v3',
    sparkle: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6',
    phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
    car: 'M5 17h14M6 17v2M18 17v2M4 13l2-6h12l2 6v4H4zM7.5 14h.01M16.5 14h.01',
    bag: 'M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2',
    sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
    chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
    poll: 'M5 20V10M12 20V4M19 20v-6',
    whistle: 'M3 11a6 6 0 1 0 12 0h6V7H9a6 6 0 0 0-6 4zM9 11h.01',
    download: 'M12 3v13M7 11l5 5 5-5M4 21h16',
  };
  OS.icon = (n, cls) => '<svg class="i ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + (P[n] || P.info) + '"/></svg>';

  /* ---------- small renderers ---------- */
  OS.av = (p, cls) => { p = p || {}; const h = OS.hue(p.id || p.name); return '<span class="av ' + (cls || '') + '" style="--h:' + h + '" aria-hidden="true">' + (p.photo ? '<img src="' + p.photo + '" alt="">' : esc(p.emoji || OS.initials(p.name))) + '</span>'; };
  OS.chip = (txt, kind) => '<span class="chip ' + (kind || '') + '">' + esc(txt) + '</span>';
  OS.ring = (val, size, stroke, color, inner) => {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r, off = c * (1 - OS.clamp(val, 0, 100) / 100);
    return '<div class="ring" style="width:' + size + 'px;height:' + size + 'px"><svg width="' + size + '" height="' + size + '"><circle class="track" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" stroke-width="' + stroke + '"/><circle class="arc" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" stroke-width="' + stroke + '" stroke="' + color + '" stroke-dasharray="' + c + '" stroke-dashoffset="' + c + '" data-off="' + off + '"/></svg>' + (inner ? '<div class="lbl2">' + inner + '</div>' : '') + '</div>';
  };
  OS.multiRing = (vals, size) => {
    // concentric rings: [{v, color}]
    const sw = 10, gap = 3; let out = '<svg width="' + size + '" height="' + size + '" style="transform:rotate(-90deg)">';
    vals.forEach((x, i) => { const r = size / 2 - sw / 2 - i * (sw + gap); const c = 2 * Math.PI * r; out += '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" stroke-width="' + sw + '" fill="none" stroke="' + x.color + '" opacity=".16"/><circle class="arc" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" stroke-width="' + sw + '" fill="none" stroke-linecap="round" stroke="' + x.color + '" stroke-dasharray="' + c + '" stroke-dashoffset="' + c + '" data-off="' + c * (1 - OS.clamp(x.v, 0, 100) / 100) + '"/>'; });
    return '<div class="ring" style="width:' + size + 'px;height:' + size + 'px">' + out + '</svg></div>';
  };
  OS.spark = (vals, color) => {
    if (!vals || vals.length < 2) return '';
    const w = 300, h = 44, min = Math.min(...vals), max = Math.max(...vals), rng = max - min || 1;
    const pts = vals.map((v, i) => [(i / (vals.length - 1)) * w, h - 4 - ((v - min) / rng) * (h - 8)]);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    return '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none"><defs><linearGradient id="sg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="' + color + '" stop-opacity=".35"/><stop offset="1" stop-color="' + color + '" stop-opacity="0"/></linearGradient></defs><path d="' + d + ' L' + w + ' ' + h + ' L0 ' + h + 'Z" fill="url(#sg)"/><path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>';
  };
  OS.empty = (em, title, body, btn) => '<div class="empty"><div class="em">' + em + '</div><h3>' + esc(title) + '</h3><p class="small">' + esc(body || '') + '</p>' + (btn || '') + '</div>';
  OS.sec = (title, link, linkAct) => '<div class="sec-title"><h2>' + esc(t(title)) + '</h2>' + (link ? '<button class="link" data-a="' + linkAct + '">' + esc(t(link)) + ' ›</button>' : '') + '</div>';
  OS.payChip = (st) => (st === 'paid' ? OS.chip(t('PAID') + ' ✓', 'ok') : st === 'reported' ? OS.chip(t('PAID') + ' ?', 'warn') : st === 'pending' ? OS.chip(t('PENDING'), 'bad') : '');

  /* ---------- actions ---------- */
  OS.acts = {};
  OS.on = (name, fn) => { OS.acts[name] = fn; };
  document.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-a]'); if (!el) return;
    const fn = OS.acts[el.dataset.a]; if (!fn) return;
    if (!(el.tagName === 'INPUT' && (el.type === 'checkbox' || el.type === 'radio'))) e.preventDefault();
    OS.haptic(8);
    try { await fn(el.dataset.v, el, e); } catch (err) { OS.toast(err.message || String(err), true); console.error(err); }
  });
  document.addEventListener('submit', async (e) => {
    const f = e.target.closest('form[data-f]'); if (!f) return; e.preventDefault();
    const fn = OS.acts[f.dataset.f]; if (!fn) return;
    const data = Object.fromEntries(new FormData(f).entries());
    f.querySelectorAll('input[type=checkbox]').forEach((c) => { if (!c.name.endsWith('[]')) data[c.name] = c.checked; });
    data._multi = {}; f.querySelectorAll('input[type=checkbox][name$="[]"]:checked').forEach((c) => { (data._multi[c.name] = data._multi[c.name] || []).push(c.value); });
    try { await fn(data, f); } catch (err) { OS.toast(err.message || String(err), true); console.error(err); }
  });

  /* ---------- toast / sync ---------- */
  let toastT;
  OS.toast = (msg, err) => {
    OS.$$('.toast').forEach((x) => x.remove()); clearTimeout(toastT);
    const d = document.createElement('div'); d.className = 'toast' + (err ? ' err' : ''); d.setAttribute('role', 'status'); d.textContent = msg; document.body.appendChild(d);
    if (err) OS.haptic([20, 40, 20]);
    toastT = setTimeout(() => d.remove(), err ? 4200 : 2600);
  };
  OS.synced = () => { const s = OS.$('#syncpill'); if (!s) return; s.textContent = '✓ ' + t('Updated'); s.classList.add('show'); setTimeout(() => s.classList.remove('show'), 900); };

  /* ---------- sheets ---------- */
  // keyboard: focus moves into the sheet, Tab stays inside it, Escape closes it, and focus returns to the opener.
  // A form someone has typed into is not thrown away by one stray Escape or tap outside: the first one warns,
  // a second one within a few seconds discards.
  const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  let opener = null;
  OS.sheet = (html, opts) => {
    const prev = document.activeElement; const keep = OS.$('#sheet') ? opener : prev;
    OS.closeSheet(true); opener = keep && keep !== document.body ? keep : null;
    const scrim = document.createElement('div'); scrim.className = 'scrim'; scrim.id = 'scrim';
    const sh = document.createElement('div'); sh.className = 'sheet'; sh.id = 'sheet'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.tabIndex = -1;
    sh.innerHTML = '<div class="grab"></div>' + html;
    const h = sh.querySelector('h1,h2'); if (h) { h.id = h.id || 'sheetTitle'; sh.setAttribute('aria-labelledby', h.id); }
    let dirty = false, warned = 0;
    sh.addEventListener('input', () => { dirty = true; }); sh.addEventListener('change', () => { dirty = true; });
    sh._dismiss = (how) => {
      if (dirty && Date.now() - warned > 4000) { warned = Date.now(); OS.toast(t(how === 'tap' ? 'You have unsaved changes. Tap outside again to discard them.' : 'You have unsaved changes. Press Escape again to discard them.')); return; }
      OS.closeSheet();
    };
    scrim.onclick = () => sh._dismiss('tap');
    document.body.append(scrim, sh);
    OS.animate(sh);
    const f = sh.querySelector('[autofocus]');
    if (f) setTimeout(() => { if (f.isConnected) f.focus(); }, 350); else sh.focus({ preventScroll: true });
    if (opts && opts.after) opts.after(sh);
    return sh;
  };
  OS.closeSheet = (silent) => {
    const had = OS.$$('#sheet,#scrim'); had.forEach((x) => x.remove());
    had.forEach((x) => { if (x._onClose) { const f = x._onClose; x._onClose = null; f(); } }); // a confirm closed with Escape answers "no"
    if (silent !== true && had.length && opener) { const o = opener; opener = null; if (o.isConnected) o.focus({ preventScroll: true }); }
  };
  document.addEventListener('keydown', (e) => {
    const sh = OS.$('#sheet'); if (!sh) return;
    if (e.key === 'Escape') { e.preventDefault(); if (sh._dismiss) sh._dismiss('key'); else OS.closeSheet(); return; }
    if (e.key !== 'Tab') return;
    const items = OS.$$(FOCUSABLE, sh).filter((x) => x.offsetParent !== null);
    if (!items.length) { e.preventDefault(); sh.focus(); return; }
    const first = items[0], last = items[items.length - 1];
    if (!sh.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && (document.activeElement === first || document.activeElement === sh)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  OS.on('close', () => OS.closeSheet());
  OS.confirm = (title, body, okLabel, danger) => new Promise((res) => {
    const sh = OS.sheet('<h2>' + esc(title) + '</h2><p class="muted">' + esc(body || '') + '</p><div class="btnrow" style="margin-top:18px"><button class="btn ghost" id="cNo">' + t('Cancel') + '</button><button class="btn ' + (danger ? 'danger' : 'primary') + '" id="cYes">' + esc(okLabel || 'OK') + '</button></div>');
    sh._onClose = () => res(false); // Escape, a tap outside or another sheet replacing it all mean "no"
    OS.$('#cNo').onclick = () => { OS.closeSheet(); res(false); };
    OS.$('#cYes').onclick = () => { sh._onClose = null; OS.closeSheet(); res(true); };
  });
  OS.prompt = (title, label, value, type) => new Promise((res) => {
    const sh = OS.sheet('<h2>' + esc(title) + '</h2><div class="field"><label>' + esc(label) + '</label><input class="input" id="pIn" type="' + (type || 'text') + '" inputmode="' + (type === 'number' ? 'decimal' : 'text') + '" value="' + esc(value || '') + '" autofocus></div><div class="btnrow"><button class="btn ghost" id="pNo">' + t('Cancel') + '</button><button class="btn primary" id="pYes">' + t('Save') + '</button></div>');
    sh._onClose = () => res(null);
    OS.$('#pNo').onclick = () => { OS.closeSheet(); res(null); };
    OS.$('#pYes').onclick = () => { const v = OS.$('#pIn').value; sh._onClose = null; OS.closeSheet(); res(v); };
  });

  /* ---------- animations after render ---------- */
  OS.animate = (root) => {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      OS.$$('.arc[data-off]', root).forEach((c) => { c.style.strokeDashoffset = c.dataset.off; });
      OS.$$('[data-count]', root).forEach((el) => {
        const end = +el.dataset.count; const dur = 900; const t0 = performance.now(); const fmt = el.dataset.fmt;
        const step = (now) => { const k = Math.min(1, (now - t0) / dur); const v = Math.round(end * (1 - Math.pow(1 - k, 3))); el.textContent = fmt === 'money' ? OS.money(v, el.dataset.cur) : v; if (k < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step);
      });
    }));
  };

  /* ---------- confetti ---------- */
  OS.confetti = () => {
    const c = document.createElement('canvas'); c.className = 'confetti'; c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
    const x = c.getContext('2d'); const cs = getComputedStyle(document.documentElement);
    const cols = [cs.getPropertyValue('--primary'), cs.getPropertyValue('--accent'), '#fff', '#FF5A7A', '#4C6FFF'];
    const ps = Array.from({ length: 140 }, () => ({ x: innerWidth / 2, y: innerHeight * 0.4, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4, s: 5 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, c: cols[Math.floor(Math.random() * cols.length)] }));
    let f = 0; const tick = () => { x.clearRect(0, 0, c.width, c.height); ps.forEach((p) => { p.vy += 0.35; p.x += p.vx; p.y += p.vy; p.r += p.vr; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); }); if (++f < 140) requestAnimationFrame(tick); else c.remove(); };
    tick(); OS.haptic([10, 30, 10, 30, 40]);
  };

  /* ---------- sharing (WhatsApp opens wa.me; the user taps Send) ---------- */
  OS.wa = (text, phone) => { const url = 'https://wa.me/' + (phone ? String(phone).replace(/\D/g, '') : '') + '?text=' + encodeURIComponent(text); OS.api.log('whatsapp'); if (window.OSNative && OSNative.openUrl) OSNative.openUrl(url); else window.open(url, '_blank', 'noopener'); };
  OS.shareText = async (text) => { try { if (window.OSNative && OSNative.shareText) return OSNative.shareText(text); if (navigator.share) return await navigator.share({ text }); } catch (e) { return; } OS.copy(text); };
  OS.copy = async (text) => { try { await navigator.clipboard.writeText(text); OS.toast('Copied ✓'); } catch (e) { OS.toast('Copy failed', true); } };
  OS.shareCanvas = async (canvas, name) => {
    const dataUrl = canvas.toDataURL('image/png');
    if (window.OSNative && OSNative.shareImage) return OSNative.shareImage(dataUrl.split(',')[1], name || 'omnisports.png');
    try {
      const blob = await (await fetch(dataUrl)).blob(); const file = new File([blob], name || 'omnisports.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) return await navigator.share({ files: [file] });
    } catch (e) { /* fall through to download */ }
    const a = document.createElement('a'); a.href = dataUrl; a.download = name || 'omnisports.png'; a.click();
  };
  // one CSV cell (security audit M3): a text that a spreadsheet could run as a formula (= + - @, tab, return) gets a leading ',
  // then any cell with a quote, comma or line break is quoted; real numbers stay numbers
  OS.csvCell = (v) => { let s = v == null ? '' : String(v); if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(s) && !/^\+[\d ]+$/.test(s)) s = "'" + s; return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  OS.download = (filename, mime, content) => {
    if (window.OSNative && OSNative.saveFile) return OSNative.saveFile(filename, mime, btoa(unescape(encodeURIComponent(content))));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], { type: mime })); a.download = filename; a.click();
  };

  /* ---------- theme ---------- */
  OS.THEMES = [
    ['classic', 'Classic', ['#00A86B', '#F2B705', '#003D2A']], ['midnight', 'Midnight Gold', ['#08080A', '#E2BE68', '#2A2210']], ['arena', 'Arena Light', ['#FAFAF8', '#0B0B0B', '#FF4D2E']],
    ['neon', 'Neon Pulse', ['#05040D', '#C6FF3D', '#FF2BD6']], ['desert', 'Desert Sand', ['#F7F0E4', '#B5541C', '#E9B872']], ['ocean', 'Ocean Breeze', ['#023A47', '#4FD8E6', '#FF9E7D']], ['nordic', 'Nordic Frost', ['#F5F7FA', '#3B5BDB', '#A5B4FC']],
  ];
  OS.prefs = () => { const me = OS.api && OS.api.me(); return Object.assign({ theme: 'classic', mode: 'auto', large: false }, OS.lsGet('omnisports.display', {}), me ? me.prefs : {}); };
  OS.applyTheme = () => {
    const p = OS.prefs(); const root = document.documentElement;
    const dark = p.mode === 'dark' || (p.mode === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    root.dataset.theme = p.theme; root.dataset.mode = dark ? 'dark' : 'light'; root.dataset.large = p.large ? '1' : '0';
    const meta = OS.$('meta[name=theme-color]'); if (meta) meta.content = getComputedStyle(root).getPropertyValue('--bg').trim();
    if (window.OSNative && OSNative.setBars) try { OSNative.setBars(getComputedStyle(root).getPropertyValue('--bg').trim(), dark); } catch (e) {}
  };
  OS.setDisplay = (patch) => { OS.lsSet('omnisports.display', Object.assign(OS.lsGet('omnisports.display', {}), patch)); if (OS.api.me()) OS.api.setPrefs(patch); OS.applyTheme(); };
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', OS.applyTheme); } catch (e) {}

  /* ---------- router ---------- */
  OS.routes = [];
  OS.route = (pattern, fn) => OS.routes.push({ re: new RegExp('^' + pattern.replace(/:(\w+)/g, '([^/]+)') + '$'), fn });
  OS.go = (hash) => { if (location.hash === hash) OS.render(); else location.hash = hash; };
  OS.back = () => { if (history.length > 1) history.back(); else OS.go('#/home'); };
  OS.on('go', (v) => OS.go(v));
  OS.on('back', () => OS.back());
  window.addEventListener('hashchange', () => { OS._loggedOut = false; OS.closeSheet(); OS.render(true); });

  OS.render = (fresh) => {
    const me = OS.api.me();
    if (!me) { const h = location.hash; if (h && h !== '#/home' && h !== '#/' && !OS._loggedOut) OS.lsSet('omnisports.next', h); OS.renderAuth(); return; }
    const hash = location.hash || '#/home';
    const path = hash.slice(1);
    let html = null, after = null;
    for (const r of OS.routes) { const m = path.match(r.re); if (m) { const out = r.fn(...m.slice(1)); if (typeof out === 'string') html = out; else { html = out.html; after = out.after; } break; } }
    if (html == null) { OS.go('#/home'); return; }
    OS.renderShell();
    const view = OS.$('#view'); const y = window.scrollY;
    view.innerHTML = html;
    if (fresh) { view.classList.remove('view-enter'); void view.offsetWidth; view.classList.add('view-enter'); window.scrollTo(0, 0); } else window.scrollTo(0, y);
    OS.animate(view);
    if (after) after(view);
    document.title = 'OmniSports';
  };
  OS.refresh = () => { OS.render(false); OS.synced(); };

  /* ---------- shell: top bar, tabs, FAB ---------- */
  OS.currentGroup = () => {
    const me = OS.api.me(); const gs = OS.api.groupsOf(me.id);
    let gid = OS.lsGet('omnisports.gid', null);
    if (!gs.find((g) => g.id === gid)) { gid = gs[0] ? gs[0].id : null; OS.lsSet('omnisports.gid', gid); }
    return gid ? OS.api.group(gid) : null;
  };
  OS.renderShell = () => {
    const app = OS.$('#app'); const g = OS.currentGroup();
    if (!OS.$('#view')) app.innerHTML = '<header class="topbar" id="topbar"></header><main id="view" tabindex="-1"></main><nav class="tabbar" id="tabbar" aria-label="Main"></nav><div id="fabslot"></div><div class="syncpill" id="syncpill"></div>';
    const tab = (location.hash.split('/')[1] || 'home');
    const nUnread = g ? OS.api.unread(g.id, null) : 0; const nNotif = OS.api.unreadNotifs();
    OS.$('#topbar').innerHTML =
      '<button class="gsw" data-a="groupSwitch" aria-label="Switch group">' + (g ? '<span class="glogo" style="--gc:' + esc(g.color || '') + '">' + esc(g.emoji) + '</span><span class="grow"><div class="gname">' + esc(g.clubName || g.name) + ' <span class="muted" style="font-weight:600">▾</span></div><div class="gsub">' + esc(g.activity) + ' · ' + OS.api.members(g.id).length + ' ' + t('Members').toLowerCase() + '</div></span>' : '<span class="glogo">' + OS.logoSvg(26) + '</span><span class="gname">OmniSports</span>') + '</button>' +
      '<button class="iconbtn" data-a="palette" aria-label="' + t('Search') + '">' + OS.icon('search') + '</button>' +
      '<button class="iconbtn" data-a="notifs" aria-label="' + t('Notifications') + '">' + OS.icon('bell') + (nNotif ? '<span class="dot">' + nNotif + '</span>' : '') + '</button>';
    const isEvents = g && !OS.hasTeams(g.activity);
    const tabs = [['home', 'home', 'Home'], ['matches', 'cal', isEvents ? 'Events' : 'Matches'], ['chat', 'chat', 'Chat', nUnread], ['log', 'log', 'My log'], ['group', 'users', 'Group'], ['club', 'club', 'Club'], ['more', 'menu', 'More']];
    OS.$('#tabbar').innerHTML = tabs.map(([k, ic, lb, badge]) => '<button class="tab' + (tab === k || (k === 'matches' && tab === 'match') ? ' on' : '') + '" data-a="go" data-v="#/' + k + '" aria-label="' + esc(t(lb)) + '"' + (tab === k ? ' aria-current="page"' : '') + '>' + OS.icon(ic) + '<span>' + esc(t(lb)) + '</span>' + (badge ? '<i class="badge">' + badge + '</i>' : '') + '</button>').join('');
    const showFab = g && OS.api.amAdmin(g.id) && (tab === 'home' || tab === 'matches');
    OS.$('#fabslot').innerHTML = showFab ? '<button class="fab" data-a="newMatch">' + OS.icon('plus') + esc(t('New ' + OS.eventNoun(g.activity))) + '</button>' : '';
  };

  /* ---------- logo & splash art ---------- */
  OS.logoSvg = (s) => '<svg class="logo" width="' + s + '" height="' + s + '" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2BE29A"/><stop offset="1" stop-color="#00875A"/></linearGradient><linearGradient id="lg2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE08A"/><stop offset="1" stop-color="#F2B705"/></linearGradient></defs><circle cx="32" cy="32" r="26" fill="none" stroke="url(#lg1)" stroke-width="9"/><path d="M32 6 A26 26 0 0 1 58 32" fill="none" stroke="url(#lg2)" stroke-width="9" stroke-linecap="round"/><circle cx="32" cy="32" r="7.5" fill="url(#lg2)"/></svg>';
  OS.splashArt = (cc) => {
    const W = 400, H = 800;
    const sky = { QA: ['#5A0F24', '#8D1B3D'], DZ: ['#00402A', '#006233'], FR: ['#0B1B4A', '#1E3A8A'] }[cc] || ['#04150E', '#0B3A28'];
    let land = '';
    if (cc === 'QA') { // Doha skyline: towers + serrated flag stripe
      land = '<path d="M0 0h70l-20 20 20 20-20 20 20 20-20 20 20 20-20 20 20 20-20 20 20 20-20 20 20 20H0z" fill="#fff" opacity=".9"/>' +
        [[90, 520, 34, 280], [130, 470, 28, 330], [165, 430, 40, 370], [215, 500, 30, 300], [255, 455, 36, 345], [300, 520, 26, 280], [335, 490, 34, 310]].map(([x, y, w, h], i) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (i === 2 ? 20 : 4) + '" fill="#fff" opacity="' + (0.12 + i * 0.03) + '"/>').join('') + '<path d="M185 430 q0 -60 0 -90" stroke="#fff" stroke-width="3" opacity=".4"/>';
    } else if (cc === 'DZ') { // Maqam Echahid: three palm leaves
      land = '<rect x="0" y="0" width="200" height="800" fill="#fff" opacity=".07"/><circle cx="270" cy="250" r="60" fill="none" stroke="#D21034" stroke-width="16" opacity=".85"/><circle cx="290" cy="250" r="50" fill="' + sky[1] + '"/><path d="M300 222l8 20 22 1-17 13 6 21-19-12-18 12 6-21-17-13 22-1z" fill="#D21034" opacity=".85"/>' +
        '<path d="M200 800 C180 640 190 520 200 400 C210 520 220 640 200 800z" fill="#fff" opacity=".22"/><path d="M200 800 C150 660 140 560 150 450 C180 540 200 650 200 800z" fill="#fff" opacity=".16"/><path d="M200 800 C250 660 260 560 250 450 C220 540 200 650 200 800z" fill="#fff" opacity=".16"/>';
    } else if (cc === 'FR') { // Eiffel Tower silhouette
      land = '<rect x="0" y="0" width="133" height="800" fill="#1E3A8A" opacity=".5"/><rect x="267" y="0" width="133" height="800" fill="#D21034" opacity=".35"/><path d="M200 300 L206 300 L230 520 L270 800 L240 800 L215 640 L185 640 L160 800 L130 800 L170 520 L194 300z" fill="#fff" opacity=".25"/><path d="M175 520h50M190 420h20" stroke="#fff" stroke-width="5" opacity=".3"/>';
    } else { // generic sports mosaic: ball, bike, tent, court
      land = '<g fill="none" stroke="#fff" stroke-width="3" opacity=".14"><circle cx="80" cy="150" r="42"/><path d="M38 150h84M80 108v84M50 120q30 30 60 0M50 180q30-30 60 0"/><circle cx="300" cy="230" r="34"/><circle cx="370" cy="230" r="34"/><path d="M300 230l30-40h30l10 40M330 190l-10-14"/><path d="M60 640l60-90 60 90zM120 550v90"/><rect x="220" y="560" width="140" height="190" rx="4"/><path d="M220 655h140M290 560v190"/></g>';
    }
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + sky[0] + '"/><stop offset="1" stop-color="' + sky[1] + '"/></linearGradient><radialGradient id="gl" cx=".5" cy=".42" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="' + W + '" height="' + H + '" fill="url(#sk)"/>' + land + '<rect width="' + W + '" height="' + H + '" fill="url(#gl)"/></svg>';
  };
  // keep numbers, scores and money left-to-right inside Arabic text
  OS.ltr = (html) => '<bdi dir="ltr">' + html + '</bdi>';
  OS.splash = () => new Promise((res) => {
    const me = OS.api.me(); const cc = me ? OS.countryOfPhone(me.phone) : null;
    const d = document.createElement('div'); d.className = 'splash';
    d.innerHTML = OS.splashArt(cc) + '<div class="brand">' + OS.logoSvg(96) + '<h1>OmniSports</h1><p>' + t('Every sport. One app.') + '</p></div>';
    document.body.appendChild(d);
    // short on purpose (under a second) and a tap skips it
    let gone = false; const end = () => { if (gone) return; gone = true; d.classList.add('out'); res(); setTimeout(() => d.remove(), 300); };
    d.addEventListener('pointerdown', end); setTimeout(end, 650);
  });

  /* ---------- stories (Wrapped, match recap) ---------- */
  OS.story = (slides, opts) => {
    let i = 0; const d = document.createElement('div'); d.className = 'story';
    const draw = () => {
      const s = slides[i];
      d.style.background = s.bg || '#000';
      d.innerHTML = '<div class="bars">' + slides.map((_, k) => '<i class="' + (k < i ? 'done' : k === i ? 'run' : '') + '"><b></b></i>').join('') + '</div><button class="iconbtn x" aria-label="Close" style="background:rgba(255,255,255,.15);color:#fff;border:0">' + OS.icon('x') + '</button><div class="slide">' + s.html + '</div><div class="tapzones"><div data-z="p"></div><div data-z="n"></div></div><div class="foot">' + (opts && opts.share ? '<button class="btn white block" data-z="share">' + OS.icon('share') + ' Share</button>' : '') + '</div>';
      d.querySelector('.x').onclick = close; OS.animate(d);
    };
    let timer; const sched = () => { clearTimeout(timer); timer = setTimeout(() => next(1), 5000); };
    const next = (k) => { i += k; if (i < 0) i = 0; if (i >= slides.length) return close(); draw(); sched(); };
    const close = () => { clearTimeout(timer); d.remove(); };
    d.addEventListener('click', (e) => { const z = e.target.closest('[data-z]'); if (!z) return; if (z.dataset.z === 'share') { opts.share(); return; } next(z.dataset.z === 'n' ? 1 : -1); });
    document.body.appendChild(d); draw(); sched();
  };

  /* ---------- command palette ---------- */
  OS.on('palette', () => {
    const me = OS.api.me(); const g = OS.currentGroup();
    const items = [];
    const add = (icon, label, sub, go) => items.push({ icon, label, sub, go });
    add('🏠', t('Home'), '', '#/home'); add('📅', t('Matches'), '', '#/matches'); add('💬', t('Chat'), '', '#/chat'); add('🏆', t('Points table'), '', '#/table'); add('👛', t('My wallet'), '', '#/wallet'); add('🎨', t('Display'), '', '#/display'); add('🏟️', t('Tournaments'), '', '#/tournaments'); add('📊', t('Polls'), '', '#/polls'); add('🔮', t('Predictions'), '', '#/predictions'); add('💪', t('Workouts & stretching'), '', '#/workouts'); add('✨', t('Wrapped'), t('Your year in sport'), '#/home?wrapped'); add('🧭', t('Discover'), '', '#/discover');
    if (g) { OS.api.members(g.id).forEach((m) => add(m.p.emoji || '👤', m.p.name, t('Player card'), '#/player/' + m.playerId)); OS.api.matches(g.id).slice(-12).reverse().forEach((m) => add(OS.activity(m.activity).emoji, m.title, OS.fmtWhen(m.startsAt), '#/match/' + m.id)); }
    OS.api.groupsOf(me.id).forEach((x) => add(x.emoji, x.name, t('Group'), 'group:' + x.id));
    const scrim = document.createElement('div'); scrim.className = 'scrim'; scrim.id = 'scrim';
    const p = document.createElement('div'); p.className = 'palette'; p.id = 'sheet';
    p.innerHTML = '<input placeholder="' + t('Search') + ' — players, matches, actions…" aria-label="Search" autofocus><div class="res"></div>';
    document.body.append(scrim, p); scrim.onclick = OS.closeSheet;
    const inp = p.querySelector('input'); const res = p.querySelector('.res');
    const draw = () => {
      const q = inp.value.toLowerCase().trim();
      const list = items.filter((x) => !q || (x.label + ' ' + x.sub).toLowerCase().includes(q)).slice(0, 30);
      res.innerHTML = list.map((x) => '<button class="li" data-go="' + esc(x.go) + '"><span class="ic">' + x.icon + '</span><span class="grow"><div class="ttl">' + esc(x.label) + '</div>' + (x.sub ? '<div class="sub">' + esc(x.sub) + '</div>' : '') + '</span>' + OS.icon('chev', 'sm chev') + '</button>').join('') || '<div class="empty small">No results</div>';
    };
    res.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (!b) return; const go = b.dataset.go; OS.closeSheet(); if (go.startsWith('group:')) { OS.lsSet('omnisports.gid', +go.slice(6)); OS.go('#/home'); OS.render(true); } else if (go === '#/home?wrapped') OS.acts.wrapped(); else OS.go(go); });
    inp.addEventListener('input', draw); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const b = res.querySelector('[data-go]'); if (b) b.click(); } if (e.key === 'Escape') OS.closeSheet(); });
    draw(); setTimeout(() => inp.focus(), 50);
  });
  document.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && OS.api.me()) { e.preventDefault(); OS.acts.palette(); } });

  /* ---------- .ics ---------- */
  OS.ics = (m) => {
    const f = (ms) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Auress Labs//OmniSports//EN', 'BEGIN:VEVENT', 'UID:os-' + m.id + '@omnisports', 'DTSTAMP:' + f(Date.now()), 'DTSTART:' + f(m.startsAt), 'DTEND:' + f(m.startsAt + 90 * 60000), 'SUMMARY:' + m.title, 'LOCATION:' + (m.place || ''), 'DESCRIPTION:' + (m.mapUrl || ''), 'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', 'DESCRIPTION:' + m.title, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  };
  // Every ".field > label" names its control for screen readers: labels written without for= are linked to the
  // field's first input, select or textarea that has no aria-label of its own (so "Mobile number" goes to the number,
  // not to the country picker). Runs on every render and sheet; it only adds ids and for=, it never moves anything.
  let lblN = 0;
  OS.linkLabels = (root) => {
    (root || document).querySelectorAll('.field > label:not([for])').forEach((l) => {
      const cs = [].slice.call(l.parentElement.querySelectorAll('input:not([type=hidden]),select,textarea'));
      const c = cs.find((x) => !x.hasAttribute('aria-label') && !x.hasAttribute('aria-labelledby')) || cs[0];
      if (!c) return; if (!c.id) c.id = 'fl' + (++lblN); l.htmlFor = c.id;
    });
  };
  if (typeof MutationObserver === 'function' && document.body) new MutationObserver(() => OS.linkLabels()).observe(document.body, { childList: true, subtree: true });
})(window.OS);
