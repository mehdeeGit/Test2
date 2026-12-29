/* Fatoora Lite: bilingual quotes and invoices. Everything is stored on this device (local-first). */
(function () {
  'use strict';
  const { $, $$, esc, t } = B;
  const main = $('#main'); const nav = $('#nav');
  const DB = 'fatoora.db'; const PRO = 'fatoora.pro'; const FREE = 5;
  const COUNTRIES = [['SA', 'Saudi Arabia', 'SAR', 15], ['AE', 'United Arab Emirates', 'AED', 5], ['QA', 'Qatar', 'QAR', 0], ['KW', 'Kuwait', 'KWD', 0], ['BH', 'Bahrain', 'BHD', 10], ['OM', 'Oman', 'OMR', 5], ['EG', 'Egypt', 'EGP', 14], ['JO', 'Jordan', 'JOD', 16], ['MA', 'Morocco', 'MAD', 20], ['DZ', 'Algeria', 'DZD', 19], ['TN', 'Tunisia', 'TND', 19], ['FR', 'France', 'EUR', 20], ['XX', 'Other', 'USD', 0]];
  const COLORS = ['#2563EB', '#0F766E', '#6D28D9', '#111827', '#B45309', '#BE123C'];
  const blank = () => ({ v: 1, biz: { name: '', nameAr: '', address: '', addressAr: '', vatNo: '', crNo: '', phone: '', email: '', logo: '', color: COLORS[0], country: 'SA', currency: 'SAR', vat: 15, incl: false, docLang: 'en-ar', terms: 7, invPrefix: 'INV', quotePrefix: 'Q', bank: '', notes: '' }, customers: [], docs: [], items: [], seq: {}, lastBackup: 0 });
  let db = Object.assign(blank(), B.get(DB, {}));
  const save = () => { if (!B.set(DB, db)) B.toast(t('This device is out of storage. Download a backup and delete old documents.'), true); };
  let view = { v: 'home' }; let docTab = 'invoice'; let docFilter = 'all'; let q = '';

  /* ---------- money and dates ---------- */
  const cur = () => db.biz.currency;
  const m = (c, currency) => B.money(c, currency || cur());
  const dec = (c) => B.dec(c || cur());
  const nf = (c, currency) => new Intl.NumberFormat('en-US', { minimumFractionDigits: dec(currency), maximumFractionDigits: dec(currency) }).format((c || 0) / 100);
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const fmtD = (iso) => (iso ? B.fmtDate(Date.parse(iso + 'T12:00:00Z'), { weekday: undefined, day: 'numeric', month: 'short', year: 'numeric' }, 'UTC') : '');
  const calc = (d) => {
    const gross = d.lines.reduce((s, l) => s + Math.round((+l.qty || 0) * (l.price || 0)), 0); const disc = Math.min(d.disc || 0, gross); const r = +d.vat || 0;
    let net; let vat; let total;
    if (d.incl) { total = gross - disc; net = Math.round((total * 100) / (100 + r)); vat = total - net; } else { net = gross - disc; vat = Math.round((net * r) / 100); total = net + vat; }
    const paid = (d.payments || []).reduce((s, p) => s + p.amt, 0);
    return { gross, disc, net, vat, total, paid, due: Math.max(0, total - paid) };
  };
  const status = (d) => {
    if (d.kind === 'quote') return d.status || 'draft';
    if (d.void) return 'void'; const c = calc(d);
    if (c.total > 0 && c.due <= 0) return 'paid'; if (d.due && d.due < today()) return 'overdue'; if (c.paid > 0) return 'partial'; return 'unpaid';
  };
  const STATUS = { paid: ['ok', 'Paid'], unpaid: ['warn', 'Unpaid'], overdue: ['bad', 'Overdue'], partial: ['acc', 'Part paid'], void: ['', 'Cancelled'], draft: ['', 'Draft'], sent: ['acc', 'Sent'], accepted: ['ok', 'Accepted'], declined: ['bad', 'Declined'], invoiced: ['ok', 'Invoiced'] };
  const chip = (d) => { const s = STATUS[status(d)]; return '<span class="chip ' + s[0] + '">' + esc(t(s[1])) + '</span>'; };
  const pro = () => { const l = B.get(PRO, null); return !!(l && (!l.until || l.until > Date.now())); };
  const monthCount = () => { const mk = today().slice(0, 7); return db.docs.filter((d) => new Date(d.created).toISOString().slice(0, 7) === mk).length; };
  const nextNo = (kind) => { const y = today().slice(0, 4); const k = kind + y; db.seq[k] = (db.seq[k] || 0) + 1; return (kind === 'invoice' ? db.biz.invPrefix || 'INV' : db.biz.quotePrefix || 'Q') + '-' + y + '-' + String(db.seq[k]).padStart(4, '0'); };
  const addDaysIso = (iso, n) => B.addDays(iso, n);

  /* ---------- navigation (phone back button works) ---------- */
  const go = (v, id, replace) => { B.$$('.toast.bad').forEach((x) => x.remove()); view = { v, id }; (replace ? history.replaceState : history.pushState).call(history, view, ''); render(); scrollTo(0, 0); };
  addEventListener('popstate', (e) => { view = e.state || { v: 'home' }; B.close(); render(); });
  history.replaceState(view, '');

  const TABS = [['home', 'home', 'Home'], ['docs', 'file', 'Documents'], ['customers', 'users', 'Customers'], ['settings', 'gear', 'Settings']];
  function chrome() {
    const b = db.biz; document.documentElement.style.setProperty('--acc', b.color || COLORS[0]); $('meta[name=theme-color]').content = b.color || COLORS[0];
    $('#mk').innerHTML = b.logo ? '<img src="' + b.logo + '" alt="">' : '🧾';
    $('#bname').textContent = b.name || 'Fatoora Lite'; $('#bsub').textContent = b.name ? 'Fatoora Lite' + (pro() ? ' · Pro' : '') : t('Quotes and invoices');
    $('#topR').innerHTML = B.langSelect();
    const tabOf = { edit: 'docs', view: 'docs', customer: 'customers' }[view.v] || view.v;
    nav.hidden = !b.name; nav.innerHTML = TABS.map(([k, ic, n]) => '<button class="' + (tabOf === k ? 'on' : '') + '" data-act="tab" data-id="' + k + '">' + B.icon(ic) + '<span>' + esc(t(n)) + '</span>' + (k === 'docs' && overdue().length ? '<i class="dot">' + overdue().length + '</i>' : '') + '</button>').join('');
  }
  const overdue = () => db.docs.filter((d) => d.kind === 'invoice' && status(d) === 'overdue');
  function render() {
    chrome();
    if (!db.biz.name) return setup();
    ({ home: vHome, docs: vDocs, customers: vCustomers, settings: vSettings, edit: vEdit, view: vView }[view.v] || vHome)();
  }
  B.onLang = render;

  /* ---------- first run ---------- */
  function setup() {
    const c = db.biz.country;
    main.innerHTML = '<div class="ob"><div style="text-align:center;padding:24px 10px 6px"><div style="font-size:52px">🧾</div><h1 style="font-size:29px;margin-top:6px">' + esc(t('Professional invoices in Arabic and English')) + '</h1><p class="mute" style="font-size:17px;max-width:540px;margin:10px auto 0">' + esc(t('Make a quote or invoice in a minute, print it or save it as PDF, and send reminders on WhatsApp.')) + '</p></div>' +
      '<form id="su" class="card" style="margin-top:20px" onsubmit="return false"><h2 style="margin-bottom:12px">' + esc(t('Your business')) + '</h2>' +
      '<div class="grid g2 st"><label class="f"><span>' + esc(t('Business name (English)')) + '</span><input class="in" name="name" maxlength="80" autofocus></label><label class="f"><span>' + esc(t('Business name (Arabic, optional)')) + '</span><input class="in" name="nameAr" dir="rtl" maxlength="80"></label></div>' +
      '<label class="f"><span>' + esc(t('Country')) + '</span><select class="in" name="country">' + COUNTRIES.map(([k, n]) => '<option value="' + k + '"' + (k === c ? ' selected' : '') + '>' + esc(t(n)) + '</option>').join('') + '</select><small class="hint" id="suHint"></small></label>' +
      '<label class="f"><span>' + esc(t('VAT number (optional)')) + '</span><input class="in" name="vatNo" dir="ltr" inputmode="numeric" maxlength="20"></label>' +
      '<label class="f"><span>' + esc(t('Phone (optional)')) + '</span><input class="in" name="phone" dir="ltr" inputmode="tel" maxlength="20"></label>' +
      '<button class="btn p block" data-act="setupGo" style="min-height:54px">' + esc(t('Start')) + '</button></form>' +
      '<p class="small mute center" style="margin-top:14px">🔒 ' + esc(t('Your documents stay on this device. Nothing is uploaded.')) + '</p><div class="center"><label class="btn ghost sm" style="cursor:pointer">' + B.icon('down') + esc(t('Restore a backup')) + '<input type="file" accept="application/json,.json" hidden data-restore="1"></label></div></div>';
    const hint = () => { const k = $('#su').country.value; const x = COUNTRIES.find((y) => y[0] === k); $('#suHint').textContent = t('Currency {0}, VAT {1}%. You can change this later.', x[2], x[3]); };
    $('#su').country.onchange = hint; hint();
  }

  /* ---------- Home ---------- */
  function vHome() {
    const inv = db.docs.filter((d) => d.kind === 'invoice' && !d.void);
    const unpaid = inv.filter((d) => ['unpaid', 'partial', 'overdue'].includes(status(d)));
    const od = overdue(); const mk = today().slice(0, 7);
    const paidMonth = inv.reduce((s, d) => s + (d.payments || []).filter((p) => (p.date || '').slice(0, 7) === mk).reduce((a, p) => a + p.amt, 0), 0);
    const n = monthCount();
    let h = '<div class="row between wrap"><div><h1>' + esc(t('Hello {0}', db.biz.name)) + '</h1><p class="mute" style="margin:4px 0 0">' + esc(B.fmtDate(Date.now(), { weekday: 'long', day: 'numeric', month: 'long' })) + '</p></div><div class="row"><button class="btn" data-act="new" data-id="quote">' + B.icon('plus') + esc(t('Quote')) + '</button><button class="btn p" data-act="new" data-id="invoice">' + B.icon('plus') + esc(t('Invoice')) + '</button></div></div>' +
      '<div class="grid g2 g4 stats" style="margin-top:18px"><div class="stat"><b>' + esc(m(unpaid.reduce((s, d) => s + calc(d).due, 0))) + '</b><span>' + esc(t('Waiting to be paid')) + ' · ' + unpaid.length + '</span></div><div class="stat"' + (od.length ? ' style="border-color:color-mix(in srgb,var(--bad) 40%,var(--line))"' : '') + '><b' + (od.length ? ' style="color:var(--bad-t)"' : '') + '>' + esc(m(od.reduce((s, d) => s + calc(d).due, 0))) + '</b><span>' + esc(t('Overdue')) + ' · ' + od.length + '</span></div><div class="stat"><b>' + esc(m(paidMonth)) + '</b><span>' + esc(t('Paid this month')) + '</span></div><div class="stat"><b>' + (pro() ? n : n + '<small class="mute" style="font-size:15px"> / ' + FREE + '</small>') + '</b><span>' + esc(t('Documents this month')) + '</span></div></div>';
    if (db.docs.length && Date.now() - (db.lastBackup || 0) > 30 * 864e5) h += '<div class="banner" style="margin-top:14px"><span>💾</span><div class="grow"><b>' + esc(t('Keep a backup')) + '</b><div class="small mute">' + esc(t('Your invoices live only on this device. Download a backup file and keep it in your email or drive.')) + '</div></div><button class="btn sm" data-act="backup">' + esc(t('Download')) + '</button></div>';
    h += '<div class="split" style="margin-top:6px"><div><div class="sec"><h2>' + esc(t('Recent')) + '</h2>' + (db.docs.length ? '<button class="btn ghost sm" data-act="tab" data-id="docs">' + esc(t('See all')) + '</button>' : '') + '</div>';
    if (!db.docs.length) h += '<div class="card empty"><div class="e">✍️</div><h3>' + esc(t('Make your first invoice')) + '</h3><p class="small">' + esc(t('It takes about a minute. You can print it or save it as PDF.')) + '</p><button class="btn p" data-act="new" data-id="invoice">' + B.icon('plus') + esc(t('New invoice')) + '</button></div>';
    else h += '<div class="card" style="padding:0;overflow:hidden">' + db.docs.slice().sort((a, b) => b.created - a.created).slice(0, 8).map(row).join('') + '</div>';
    h += '</div><div><div class="sec"><h2>' + esc(t('Overdue')) + '</h2></div>' + (od.length ? '<div class="card" style="padding:0;overflow:hidden">' + od.map((d) => '<div class="li"><div class="grow"><div class="t ell" dir="auto">' + esc(d.cust.name || '—') + '</div><div class="s"><span class="no">' + esc(d.no) + '</span> · <span class="nw">' + esc(t('Due {0}', fmtD(d.due))) + '</span></div></div><b class="num" style="color:var(--bad-t)">' + esc(m(calc(d).due, d.currency)) + '</b><button class="btn sm wa" data-act="remind" data-id="' + d.id + '" aria-label="' + esc(t('Send reminder')) + '">' + B.icon('wa') + '<span class="hide-s">' + esc(t('Remind')) + '</span></button></div>').join('') + '</div>' : '<div class="card empty" style="padding:24px"><div class="e">👌</div><h3>' + esc(t('Nothing overdue')) + '</h3></div>') + '</div></div>';
    main.innerHTML = h;
  }
  const row = (d) => { const c = calc(d); return '<button class="li doc-row" data-act="open" data-id="' + d.id + '"><div class="ic">' + (d.kind === 'quote' ? '📝' : '🧾') + '</div><div class="grow"><div class="t ell" dir="auto">' + esc(d.cust.name || t('No customer')) + '</div><div class="s"><span class="no">' + esc(d.no) + '</span> · <span class="nw">' + esc(fmtD(d.date)) + '</span></div></div><div style="text-align:end"><b class="num">' + esc(m(c.total, d.currency)) + '</b><div>' + chip(d) + '</div></div></button>'; };

  /* ---------- Documents ---------- */
  function vDocs() {
    let list = db.docs.filter((d) => d.kind === docTab);
    if (docFilter !== 'all') list = list.filter((d) => (docFilter === 'open' ? ['unpaid', 'partial', 'overdue', 'draft', 'sent'].includes(status(d)) : status(d) === docFilter));
    if (q) { const s = q.toLowerCase(); list = list.filter((d) => (d.no + ' ' + d.cust.name + ' ' + d.lines.map((l) => l.d).join(' ')).toLowerCase().includes(s)); }
    list.sort((a, b) => (b.date === a.date ? b.created - a.created : b.date < a.date ? -1 : 1));
    const filters = docTab === 'invoice' ? [['all', 'All'], ['open', 'Unpaid'], ['overdue', 'Overdue'], ['paid', 'Paid']] : [['all', 'All'], ['open', 'Open'], ['accepted', 'Accepted'], ['invoiced', 'Invoiced']];
    let h = '<div class="sec" style="margin-top:0"><h1>' + esc(t('Documents')) + '</h1><button class="btn p sm" data-act="new" data-id="' + docTab + '">' + B.icon('plus') + esc(t(docTab === 'invoice' ? 'New invoice' : 'New quote')) + '</button></div>' +
      '<div class="seg" style="max-width:420px">' + [['invoice', 'Invoices'], ['quote', 'Quotes']].map(([k, n]) => '<button class="' + (docTab === k ? 'on' : '') + '" data-act="docTab" data-id="' + k + '">' + esc(t(n)) + ' · ' + db.docs.filter((d) => d.kind === k).length + '</button>').join('') + '</div>' +
      '<div class="docs-filter" style="margin:12px 0"><div class="pills" style="margin:0">' + filters.map(([k, n]) => '<button class="pill' + (docFilter === k ? ' on' : '') + '" data-act="docFilter" data-id="' + k + '">' + esc(t(n)) + '</button>').join('') + '</div><input class="in" id="q" type="search" placeholder="' + esc(t('Search')) + '" value="' + esc(q) + '"></div>';
    if (!list.length) h += '<div class="card empty"><div class="e">🗂️</div><h3>' + esc(t('Nothing here yet')) + '</h3></div>';
    else h += '<div class="card" style="padding:0;overflow:hidden">' + list.map(row).join('') + '</div>' + (docTab === 'invoice' ? '<div class="row between wrap" style="margin-top:10px"><p class="small mute" style="margin:0">' + esc(t('Total shown: {0}', m(list.reduce((s, d) => s + (d.void ? 0 : calc(d).total), 0)))) + '</p><button class="btn ghost sm" data-act="csv">' + B.icon(pro() ? 'down' : 'lock') + esc(t('Export for accountant (CSV)')) + '</button></div>' : '');
    main.innerHTML = h;
    const qi = $('#q'); qi.oninput = () => { q = qi.value; const pos = qi.selectionStart; vDocs(); const n = $('#q'); n.focus(); n.setSelectionRange(pos, pos); };
  }

  /* ---------- Editor ---------- */
  let draft = null;
  function newDoc(kind, from) {
    if (!pro() && monthCount() >= FREE) return proSheet(t('You have made {0} documents this month', FREE));
    const b = db.biz; const d0 = today();
    draft = Object.assign({ id: B.uid(), kind, no: '', date: d0, due: kind === 'invoice' ? addDaysIso(d0, +b.terms || 0) : addDaysIso(d0, 30), cust: { name: '', vat: '', phone: '', address: '' }, lines: [{ d: '', qty: 1, price: 0 }], disc: 0, vat: b.vat, incl: b.incl, notes: b.notes, lang: b.docLang, currency: b.currency, payments: [], created: Date.now(), isNew: true }, from || {});
    go('edit', draft.id);
  }
  function vEdit() {
    if (!draft || draft.id !== view.id) { const d = db.docs.find((x) => x.id === view.id); if (!d) return go('docs', null, true); draft = JSON.parse(JSON.stringify(d)); }
    const d = draft; const inv = d.kind === 'invoice';
    const rates = [0, 5, 10, 14, 15, 16, 19, 20]; if (!rates.includes(+d.vat)) rates.push(+d.vat);
    main.innerHTML = '<div class="ob" style="max-width:860px"><div class="row between"><button class="btn ghost sm" data-act="back">' + B.icon('back', 'flip') + esc(t('Back')) + '</button><span class="chip acc">' + esc(d.no || t(inv ? 'New invoice' : 'New quote')) + '</span></div>' +
      '<h1 style="margin-top:12px">' + esc(t(inv ? 'Invoice' : 'Quote')) + '</h1><form id="ed" onsubmit="return false">' +
      '<div class="card" style="margin-top:14px"><h2 style="margin-bottom:10px">' + esc(t('Customer')) + '</h2><datalist id="custs">' + db.customers.map((c) => '<option value="' + esc(c.name) + '">').join('') + '</datalist>' +
      '<div class="grid g2 st"><label class="f"><span>' + esc(t('Name or company')) + '</span><input class="in" name="cname" dir="auto" list="custs" value="' + esc(d.cust.name) + '" maxlength="100" autocomplete="off"></label><label class="f"><span>' + esc(t('WhatsApp or phone (optional)')) + '</span><input class="in" name="cphone" dir="ltr" inputmode="tel" value="' + esc(d.cust.phone ? '+' + d.cust.phone : '') + '" placeholder="+966 5…"></label></div>' +
      '<div class="grid g2 st"><label class="f"><span>' + esc(t('Customer VAT number (optional)')) + '</span><input class="in" name="cvat" dir="ltr" value="' + esc(d.cust.vat) + '" maxlength="20"></label><label class="f"><span>' + esc(t('Address (optional)')) + '</span><input class="in" name="caddr" dir="auto" value="' + esc(d.cust.address) + '" maxlength="200"></label></div></div>' +
      '<div class="card"><div class="grid g2"><label class="f"><span>' + esc(t('Date')) + '</span><input class="in" type="date" name="date" value="' + d.date + '"></label><label class="f"><span>' + esc(t(inv ? 'Due date' : 'Valid until')) + '</span><input class="in" type="date" name="due" value="' + (d.due || '') + '"></label></div></div>' +
      '<div class="card"><div class="row between"><h2>' + esc(t('Items')) + '</h2><span class="small mute">' + esc(d.currency) + '</span></div><datalist id="itemsDl">' + db.items.map((x) => '<option value="' + esc(x.d) + '">').join('') + '</datalist><div id="lines" style="margin-top:6px"></div><button type="button" class="btn ghost sm" data-act="addLine" style="margin-top:8px">' + B.icon('plus') + esc(t('Add a line')) + '</button></div>' +
      '<div class="card"><div class="grid g2"><label class="f"><span>' + esc(t('VAT rate')) + '</span><select class="in" name="vat">' + rates.sort((a, b) => a - b).map((r) => '<option value="' + r + '"' + (r === +d.vat ? ' selected' : '') + '>' + r + '%</option>').join('') + '</select></label><label class="f"><span>' + esc(t('Discount (optional)')) + '</span><input class="in" name="disc" inputmode="decimal" value="' + (d.disc ? B.plain(d.disc) : '') + '" placeholder="0"></label></div>' +
      '<label class="sw"><input type="checkbox" name="incl"' + (d.incl ? ' checked' : '') + '><span>' + esc(t('My prices already include VAT')) + '</span></label><div id="tots" style="margin-top:10px"></div></div>' +
      '<div class="card"><label class="f"><span>' + esc(t('Notes or terms (optional)')) + '</span><textarea class="in" name="notes" dir="auto" rows="3" maxlength="800">' + esc(d.notes || '') + '</textarea></label><label class="f" style="margin:0"><span>' + esc(t('Document language')) + '</span><select class="in" name="lang">' + [['en-ar', 'English + العربية'], ['en', 'English'], ['ar', 'العربية'], ['fr', 'Français'], ['fr-ar', 'Français + العربية']].map(([k, n]) => '<option value="' + k + '"' + (k === d.lang ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label></div>' +
      '</form><div class="btns" style="margin-top:16px"><button class="btn" data-act="back">' + esc(t('Cancel')) + '</button><button class="btn p" data-act="saveDoc">' + B.icon('check') + esc(t('Save and preview')) + '</button></div></div>';
    drawLines(); bindEditor();
  }
  function drawLines() {
    $('#lines').innerHTML = draft.lines.map((l, i) => '<div class="ln" data-i="' + i + '"><input class="in d" name="ld" dir="auto" list="itemsDl" value="' + esc(l.d) + '" placeholder="' + esc(t('Description')) + '" maxlength="200"><input class="in" name="lq" inputmode="decimal" value="' + (l.qty === '' ? '' : l.qty) + '" placeholder="' + esc(t('Qty')) + '" aria-label="' + esc(t('Qty')) + '"><input class="in" name="lp" inputmode="decimal" value="' + (l.price ? B.plain(l.price) : '') + '" placeholder="' + esc(t('Unit price')) + '" aria-label="' + esc(t('Unit price')) + '"><button type="button" class="ibtn" data-act="delLine" data-id="' + i + '" aria-label="' + esc(t('Delete')) + '">' + B.icon('x') + '</button><div class="amt">' + esc(m(Math.round((+l.qty || 0) * (l.price || 0)), draft.currency)) + '</div></div>').join('');
    totals();
  }
  function readEditor() {
    const f = $('#ed'); if (!f) return; const d = draft;
    d.cust = { name: f.cname.value.trim(), phone: f.cphone.value.replace(/[٠-٩]/g, (x) => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/\D/g, ''), vat: f.cvat.value.trim(), address: f.caddr.value.trim() };
    d.date = f.date.value || today(); d.due = f.due.value; d.vat = +f.vat.value; d.disc = B.cents(f.disc.value); d.incl = f.incl.checked; d.notes = f.notes.value.trim(); d.lang = f.lang.value;
    d.lines = $$('#lines .ln').map((r) => ({ d: r.querySelector('[name=ld]').value.trim(), qty: parseFloat(String(r.querySelector('[name=lq]').value).replace(/[٠-٩]/g, (x) => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(',', '.')) || 0, price: B.cents(r.querySelector('[name=lp]').value) }));
  }
  function totals() {
    const c = calc(draft); const cu = draft.currency;
    $('#tots').innerHTML = '<div class="tot"><span class="mute">' + esc(t('Subtotal')) + '</span><span class="num">' + esc(m(c.gross, cu)) + '</span></div>' + (c.disc ? '<div class="tot"><span class="mute">' + esc(t('Discount')) + '</span><span class="num">−' + esc(m(c.disc, cu)) + '</span></div>' : '') + '<div class="tot"><span class="mute">' + esc(t('VAT {0}%', draft.vat)) + (draft.incl ? ' (' + esc(t('included')) + ')' : '') + '</span><span class="num">' + esc(m(c.vat, cu)) + '</span></div><div class="tot" style="font-size:18px;border-top:1px solid var(--line);margin-top:4px;padding-top:8px"><b>' + esc(t('Total')) + '</b><b class="num">' + esc(m(c.total, cu)) + '</b></div>';
  }
  function bindEditor() {
    const f = $('#ed');
    f.addEventListener('input', (e) => {
      readEditor();
      if (e.target.name === 'ld') { const it = db.items.find((x) => x.d === e.target.value); const r = e.target.closest('.ln'); if (it && !B.cents(r.querySelector('[name=lp]').value)) { r.querySelector('[name=lp]').value = B.plain(it.price); readEditor(); } }
      if (e.target.name === 'cname') { const c = db.customers.find((x) => x.name === e.target.value); if (c) { f.cphone.value = c.phone ? '+' + c.phone : ''; f.cvat.value = c.vat || ''; f.caddr.value = c.address || ''; readEditor(); } }
      $$('#lines .ln').forEach((r, i) => { const l = draft.lines[i]; r.querySelector('.amt').textContent = m(Math.round((+l.qty || 0) * (l.price || 0)), draft.currency); });
      totals();
    });
    f.addEventListener('change', () => { readEditor(); totals(); });
  }
  function saveDoc() {
    readEditor(); const d = draft;
    d.lines = d.lines.filter((l) => l.d || l.price);
    if (!d.lines.length) { d.lines = [{ d: '', qty: 1, price: 0 }]; drawLines(); return B.toast(t('Add at least one line.'), true); }
    if (d.lines.some((l) => !l.d)) return B.toast(t('Each line needs a description.'), true);
    if (d.isNew) { if (!pro() && monthCount() >= FREE) return proSheet(t('You have made {0} documents this month', FREE)); d.no = nextNo(d.kind); delete d.isNew; d.created = Date.now(); db.docs.push(d); }
    else { const i = db.docs.findIndex((x) => x.id === d.id); db.docs[i] = d; }
    d.updated = Date.now();
    if (d.cust.name) { const c = db.customers.find((x) => x.name.toLowerCase() === d.cust.name.toLowerCase()); if (c) Object.assign(c, d.cust); else db.customers.push(Object.assign({ id: B.uid() }, d.cust)); }
    d.lines.forEach((l) => { const it = db.items.find((x) => x.d === l.d); if (it) it.price = l.price; else db.items.unshift({ d: l.d, price: l.price }); }); db.items = db.items.slice(0, 300);
    save(); draft = null; B.toast(t('Saved')); go('view', d.id, true);
  }

  /* ---------- the A4 document ---------- */
  const L = {
    invoice: ['Invoice', 'فاتورة', 'Facture'], taxInvoice: ['Tax invoice', 'فاتورة ضريبية', 'Facture'], simple: ['Simplified tax invoice', 'فاتورة ضريبية مبسطة', 'Facture simplifiée'], quote: ['Quotation', 'عرض سعر', 'Devis'],
    no: ['No.', 'رقم', 'N°'], date: ['Date', 'التاريخ', 'Date'], due: ['Due date', 'تاريخ الاستحقاق', 'Échéance'], valid: ['Valid until', 'صالح حتى', 'Valable jusqu\'au'], billTo: ['Bill to', 'العميل', 'Client'], from: ['From', 'من', 'De'],
    vatNo: ['VAT no.', 'الرقم الضريبي', 'N° TVA'], cr: ['CR no.', 'السجل التجاري', 'RC'], desc: ['Description', 'الوصف', 'Désignation'], qty: ['Qty', 'الكمية', 'Qté'], unit: ['Unit price', 'سعر الوحدة', 'Prix unitaire'], amt: ['Amount', 'المبلغ', 'Montant'],
    sub: ['Subtotal', 'المجموع الفرعي', 'Sous-total'], disc: ['Discount', 'الخصم', 'Remise'], net: ['Total before VAT', 'الإجمالي قبل الضريبة', 'Total HT'], vat: ['VAT', 'ضريبة القيمة المضافة', 'TVA'], total: ['Total', 'الإجمالي', 'Total TTC'], paid: ['Paid', 'المدفوع', 'Payé'], bal: ['Balance due', 'المبلغ المستحق', 'Reste à payer'],
    bank: ['Payment details', 'بيانات الدفع', 'Coordonnées de paiement'], notes: ['Notes', 'ملاحظات', 'Notes'], paidStamp: ['PAID', 'مدفوعة', 'PAYÉE'], void: ['CANCELLED', 'ملغاة', 'ANNULÉE'], thanks: ['Thank you for your business.', 'شكراً لتعاملكم معنا.', 'Merci pour votre confiance.'],
  };
  const LI = { en: 0, ar: 1, fr: 2 };
  function paper(d) {
    const b = db.biz; const c = calc(d); const langs = (d.lang || 'en-ar').split('-'); const cu = d.currency || b.currency; const pa = b.color || COLORS[0];
    const one = (k, li) => L[k][LI[li]];
    const lab = (k, inline) => (langs.length === 1 ? (langs[0] === 'ar' ? '<span class="ar">' + one(k, 'ar') + '</span>' : esc(one(k, langs[0]))) : esc(one(k, langs[0])) + (inline ? ' · ' : '<br>') + '<span class="ar">' + one(k, langs[1]) + '</span>');
    const rtl = langs.length === 1 && langs[0] === 'ar';
    const title = d.kind === 'quote' ? 'quote' : b.vatNo && +d.vat > 0 ? (d.cust.vat ? 'taxInvoice' : 'simple') : 'invoice';
    const showQr = d.kind === 'invoice' && b.vatNo && +d.vat > 0;
    const st = status(d);
    const kv = (k, v) => '<div class="kv"><span class="muted">' + lab(k, true) + '</span><b>' + v + '</b></div>';
    return '<div id="paper" style="--pa:' + pa + '"' + (rtl ? ' dir="rtl"' : ' dir="ltr"') + '>' +
      '<div class="hd"><div>' + (b.logo ? '<img class="logo" src="' + b.logo + '" alt="">' : '') + '<div style="font-size:17px;font-weight:600;margin-top:6px">' + esc(b.name) + '</div>' + (b.nameAr && langs.includes('ar') ? '<div class="ar" style="font-size:16px;font-weight:600">' + esc(b.nameAr) + '</div>' : '') +
      '<div class="muted" style="margin-top:4px">' + esc(b.address) + (b.addressAr && langs.includes('ar') ? '<div class="ar">' + esc(b.addressAr) + '</div>' : '') + '</div><div class="muted">' + [b.phone, b.email].filter(Boolean).map(esc).join(' · ') + '</div>' + (b.vatNo ? '<div>' + lab('vatNo', true) + ': <b dir="ltr">' + esc(b.vatNo) + '</b></div>' : '') + (b.crNo ? '<div>' + lab('cr', true) + ': <b dir="ltr">' + esc(b.crNo) + '</b></div>' : '') + '</div>' +
      '<div style="text-align:end"><h1>' + lab(title) + '</h1><div style="margin-top:10px;min-width:220px">' + kv('no', '<span dir="ltr">' + esc(d.no) + '</span>') + kv('date', esc(d.date)) + (d.due ? kv(d.kind === 'quote' ? 'valid' : 'due', esc(d.due)) : '') + '</div>' + (st === 'paid' ? '<div style="margin-top:14px"><span class="stamp">' + lab('paidStamp', true) + '</span></div>' : st === 'void' ? '<div style="margin-top:14px"><span class="stamp" style="color:#DC2626;border-color:#DC2626">' + lab('void', true) + '</span></div>' : '') + '</div></div>' +
      '<div class="meta"><div class="box"><div class="muted" style="font-size:11px;text-transform:uppercase;letter-spacing:.05em">' + lab('billTo', true) + '</div><div style="font-weight:600;font-size:15px;margin-top:2px">' + esc(d.cust.name || '—') + '</div>' + (d.cust.address ? '<div>' + esc(d.cust.address) + '</div>' : '') + (d.cust.phone ? '<div dir="ltr" style="text-align:start">+' + esc(d.cust.phone) + '</div>' : '') + (d.cust.vat ? '<div>' + lab('vatNo', true) + ': <b dir="ltr">' + esc(d.cust.vat) + '</b></div>' : '') + '</div><div></div></div>' +
      '<table><thead><tr><th style="width:44%">' + lab('desc') + '</th><th class="r">' + lab('qty') + '</th><th class="r">' + lab('unit') + '</th><th class="r">' + lab('amt') + ' <span class="muted">(' + esc(cu) + ')</span></th></tr></thead><tbody>' +
      d.lines.map((l) => '<tr><td>' + esc(l.d) + '</td><td class="r">' + esc(String(l.qty)) + '</td><td class="r">' + nf(l.price, cu) + '</td><td class="r">' + nf(Math.round(l.qty * l.price), cu) + '</td></tr>').join('') + '</tbody></table>' +
      '<div class="sum">' + (c.disc ? kv('sub', nf(c.gross, cu)) + kv('disc', '−' + nf(c.disc, cu)) : '') + kv('net', nf(c.net, cu)) + kv('vat', '<span class="muted" style="font-weight:600">' + d.vat + '%</span> ' + nf(c.vat, cu)) + '<div class="kv grand"><span>' + lab('total', true) + '</span><span>' + esc(cu) + ' ' + nf(c.total, cu) + '</span></div>' + (d.kind === 'invoice' && c.paid ? kv('paid', nf(c.paid, cu)) + kv('bal', esc(cu) + ' ' + nf(c.due, cu)) : '') + '</div>' +
      '<div class="foot"><div style="flex:1">' + (b.bank && d.kind === 'invoice' ? '<div class="muted" style="font-size:11px;text-transform:uppercase;letter-spacing:.05em">' + lab('bank', true) + '</div><div style="white-space:pre-line">' + esc(b.bank) + '</div>' : '') + (d.notes ? '<div class="muted" style="font-size:11px;text-transform:uppercase;letter-spacing:.05em;margin-top:10px">' + lab('notes', true) + '</div><div style="white-space:pre-line">' + esc(d.notes) + '</div>' : '') + '<div style="margin-top:14px;font-weight:600">' + lab('thanks', true) + '</div>' + (pro() ? '' : '<div class="muted" style="margin-top:10px;font-size:10px">Made with Fatoora Lite · auresslabs.com</div>') + '</div>' +
      (showQr ? '<div class="qrb">' + B.qrSvg(tlv(d, c), { margin: 0, ec: 'M' }) + '<div style="margin-top:4px">' + esc(t('Simplified-invoice QR. Not a ZATCA-connected (Phase 2) e-invoice.')) + '</div></div>' : '') + '</div></div>';
  }
  // Saudi simplified-invoice QR: seller, VAT no, time, total, VAT as TLV in base64
  function tlv(d, c) {
    const enc = new TextEncoder(); const out = []; const b = db.biz;
    [[1, b.nameAr || b.name], [2, b.vatNo], [3, new Date(d.date + 'T' + new Date(d.created).toISOString().slice(11, 19) + 'Z').toISOString().replace('.000', '')], [4, (c.total / 100).toFixed(2)], [5, (c.vat / 100).toFixed(2)]].forEach(([k, v]) => { const bytes = enc.encode(String(v)).slice(0, 255); out.push(k, bytes.length, ...bytes); });
    return btoa(String.fromCharCode(...out));
  }

  /* ---------- view one document ---------- */
  function vView() {
    const d = db.docs.find((x) => x.id === view.id); if (!d) return go('docs', null, true);
    const st = status(d); const c = calc(d); const inv = d.kind === 'invoice';
    let a = '<button class="btn p" data-act="print">' + B.icon('print') + esc(t('Print or PDF')) + '</button><button class="btn wa" data-act="send" data-id="' + d.id + '">' + B.icon('wa') + esc(t('Send on WhatsApp')) + '</button>';
    if (inv && !d.void && c.due > 0) a += '<button class="btn" data-act="pay" data-id="' + d.id + '">' + B.icon('money') + esc(t('Record payment')) + '</button>';
    if (inv && st === 'overdue') a += '<button class="btn" data-act="remind" data-id="' + d.id + '">' + B.icon('bell') + esc(t('Remind')) + '</button>';
    if (!inv && st !== 'invoiced') a += '<button class="btn" data-act="toInvoice" data-id="' + d.id + '">' + B.icon('file') + esc(t('Turn into invoice')) + '</button>';
    let more = '<button class="btn ghost sm" data-act="edit" data-id="' + d.id + '">' + B.icon('edit') + esc(t('Edit')) + '</button><button class="btn ghost sm" data-act="dup" data-id="' + d.id + '">' + B.icon('copy') + esc(t('Duplicate')) + '</button>';
    if (!inv && st !== 'invoiced') more += '<button class="btn ghost sm" data-act="qStatus" data-st="accepted" data-id="' + d.id + '">' + esc(t('Mark accepted')) + '</button><button class="btn ghost sm" data-act="qStatus" data-st="declined" data-id="' + d.id + '">' + esc(t('Mark declined')) + '</button>';
    if (inv) more += d.void ? '<button class="btn ghost sm" data-act="unvoid" data-id="' + d.id + '">' + esc(t('Restore')) + '</button>' : '<button class="btn ghost sm danger" data-act="void" data-id="' + d.id + '">' + esc(t('Cancel invoice')) + '</button>';
    more += '<button class="btn ghost sm danger" data-act="del" data-id="' + d.id + '">' + B.icon('trash') + esc(t('Delete')) + '</button>';
    main.innerHTML = '<div class="noprint"><div class="row between"><button class="btn ghost sm" data-act="back">' + B.icon('back', 'flip') + esc(t('Back')) + '</button>' + chip(d) + '</div><div class="row wrap acts" style="gap:8px;margin:14px 0 6px">' + a + '</div><div class="row wrap" style="gap:4px;margin-bottom:12px">' + more + '</div>' +
      ((d.payments || []).length ? '<div class="card" style="margin-bottom:14px"><b>' + esc(t('Payments')) + '</b>' + d.payments.map((p, i) => '<div class="row between small" style="margin-top:6px"><span>' + esc(fmtD(p.date)) + ' · ' + esc(t(p.how || 'Other')) + '</span><span class="row"><b class="num">' + esc(m(p.amt, d.currency)) + '</b><button class="ibtn" data-act="rmPay" data-id="' + d.id + '" data-i="' + i + '" aria-label="' + esc(t('Remove')) + '">' + B.icon('x') + '</button></span></div>').join('') + '</div>' : '') +
      '<p class="hint" style="margin:0 0 10px">💡 ' + esc(t('To attach the invoice in WhatsApp: tap Print or PDF, choose “Save as PDF”, then attach the file.')) + '</p></div><div class="paperwrap">' + paper(d) + '</div>';
    fitPaper();
  }
  function fitPaper() { const w = $('.paperwrap'); const p = $('#paper'); if (w && p) p.style.zoom = Math.min(1, w.clientWidth / 820); }
  addEventListener('resize', fitPaper);
  const docText = (d) => { const c = calc(d); const cu = d.currency; const first = d.cust.name || '';
    const lines = d.lines.slice(0, 8).map((l) => '• ' + l.d + (l.qty !== 1 ? ' × ' + l.qty : '') + ' — ' + m(Math.round(l.qty * l.price), cu)).join('\n') + (d.lines.length > 8 ? '\n• …' : '');
    if (d.kind === 'quote') return t('Hello {0}, here is our quote {1}:', first, d.no) + '\n' + lines + '\n*' + t('Total: {0}', m(c.total, cu)) + '*' + (d.due ? '\n' + t('Valid until {0}.', fmtD(d.due)) : '') + '\n' + t('Reply here to accept. Thank you!') + '\n— ' + db.biz.name;
    return t('Hello {0}, here is invoice {1}:', first, d.no) + '\n' + lines + '\n*' + t('Total: {0}', m(c.total, cu)) + '*' + (d.due ? '\n' + t('Please pay by {0}.', fmtD(d.due)) : '') + (db.biz.bank ? '\n\n' + db.biz.bank : '') + '\n' + t('Thank you!') + '\n— ' + db.biz.name; };
  const remindText = (d) => { const c = calc(d); return t('Hello {0}, a friendly reminder that invoice {1} for {2} was due on {3}.', d.cust.name || '', d.no, m(c.due, d.currency), fmtD(d.due)) + (db.biz.bank ? '\n\n' + db.biz.bank : '') + '\n' + t('Thank you!') + '\n— ' + db.biz.name; };
  function paySheet(id) {
    const d = db.docs.find((x) => x.id === id); const c = calc(d);
    const s = B.sheet('<h2>' + esc(t('Record payment')) + '</h2><p class="mute small">' + esc(d.no) + ' · ' + esc(t('Balance due')) + ' ' + esc(m(c.due, d.currency)) + '</p><form id="pf" onsubmit="return false" style="margin-top:12px"><div class="grid g2"><label class="f"><span>' + esc(t('Amount')) + '</span><input class="in" name="amt" inputmode="decimal" value="' + B.plain(c.due) + '" autofocus></label><label class="f"><span>' + esc(t('Date')) + '</span><input class="in" type="date" name="date" value="' + today() + '"></label></div><div class="seg" id="how">' + ['Bank transfer', 'Cash', 'Card', 'Other'].map((h, i) => '<button type="button" class="' + (i ? '' : 'on') + '" data-h="' + h + '">' + esc(t(h)) + '</button>').join('') + '</div></form><div class="btns" style="margin-top:14px"><button class="btn" onclick="B.close()">' + esc(t('Cancel')) + '</button><button class="btn p" id="pGo">' + esc(t('Save')) + '</button></div>');
    $$('#how button', s).forEach((b) => { b.onclick = () => { $$('#how button', s).forEach((x) => x.classList.remove('on')); b.classList.add('on'); }; });
    $('#pGo', s).onclick = () => { const f = $('#pf', s); const amt = B.cents(f.amt.value); if (amt <= 0) return B.toast(t('Enter an amount.'), true); (d.payments = d.payments || []).push({ amt, date: f.date.value || today(), how: $('#how .on', s).dataset.h }); save(); B.close(); B.toast(calc(d).due <= 0 ? '✓ ' + t('Paid in full') : t('Payment saved')); render(); };
  }

  /* ---------- Customers ---------- */
  function vCustomers() {
    const stats = (c) => { const ds = db.docs.filter((d) => d.kind === 'invoice' && !d.void && d.cust.name.toLowerCase() === c.name.toLowerCase()); return { n: ds.length, total: ds.reduce((s, d) => s + calc(d).total, 0), due: ds.reduce((s, d) => s + calc(d).due, 0) }; };
    let h = '<div class="sec" style="margin-top:0"><h1>' + esc(t('Customers')) + '</h1><button class="btn sm p" data-act="custEdit" data-id="">' + B.icon('plus') + esc(t('Add')) + '</button></div>';
    if (!db.customers.length) h += '<div class="card empty"><div class="e">👥</div><h3>' + esc(t('No customers yet')) + '</h3><p class="small">' + esc(t('Customers are saved when you make a document.')) + '</p></div>';
    else h += '<div class="card" style="padding:0;overflow:hidden">' + db.customers.slice().sort((a, b) => a.name.localeCompare(b.name)).map((c) => { const s = stats(c); return '<button class="li" data-act="custEdit" data-id="' + c.id + '"><div class="ic">' + esc((c.name[0] || '?').toUpperCase()) + '</div><div class="grow"><div class="t ell" dir="auto">' + esc(c.name) + '</div><div class="s">' + esc(t('{0} invoices', s.n)) + ' · ' + esc(m(s.total)) + '</div></div>' + (s.due ? '<span class="chip warn">' + esc(m(s.due)) + '</span>' : '') + '</button>'; }).join('') + '</div>';
    main.innerHTML = h;
  }
  function custEdit(id) {
    const c = db.customers.find((x) => x.id === id) || { id: '', name: '', phone: '', vat: '', address: '' };
    const s = B.sheet('<h2>' + esc(id ? c.name : t('New customer')) + '</h2><form id="cf" onsubmit="return false" style="margin-top:12px"><label class="f"><span>' + esc(t('Name or company')) + '</span><input class="in" name="name" value="' + esc(c.name) + '" maxlength="100"></label><label class="f"><span>' + esc(t('WhatsApp or phone (optional)')) + '</span><input class="in" name="phone" dir="ltr" value="' + esc(c.phone ? '+' + c.phone : '') + '"></label><label class="f"><span>' + esc(t('Customer VAT number (optional)')) + '</span><input class="in" name="vat" dir="ltr" value="' + esc(c.vat) + '"></label><label class="f"><span>' + esc(t('Address (optional)')) + '</span><input class="in" name="address" value="' + esc(c.address) + '"></label></form>' +
      '<div class="btns" style="margin-top:12px">' + (id ? '<button class="btn danger" id="cDel" aria-label="' + esc(t('Delete')) + '">' + B.icon('trash') + '</button><button class="btn" id="cInv">' + B.icon('plus') + esc(t('Invoice')) + '</button>' : '') + '<button class="btn p" id="cGo">' + esc(t('Save')) + '</button></div>');
    const read = () => { const f = $('#cf', s); return { name: f.name.value.trim(), phone: f.phone.value.replace(/\D/g, ''), vat: f.vat.value.trim(), address: f.address.value.trim() }; };
    $('#cGo', s).onclick = () => { const n = read(); if (!n.name) return B.toast(t('Please add a name.'), true); if (id) Object.assign(c, n); else db.customers.push(Object.assign({ id: B.uid() }, n)); save(); B.close(); render(); };
    if (id) { $('#cDel', s).onclick = async () => { if (await B.confirm(t('Delete this customer?'), t('Their documents are kept.'), t('Delete'), true)) { db.customers = db.customers.filter((x) => x.id !== id); save(); render(); } }; $('#cInv', s).onclick = () => { B.close(); newDoc('invoice', { cust: read() }); }; }
  }

  /* ---------- Settings ---------- */
  function vSettings() {
    const b = db.biz; const l = B.get(PRO, null);
    main.innerHTML = '<h1>' + esc(t('Settings')) + '</h1><div class="split" style="margin-top:16px"><div><form id="sf" class="card" onsubmit="return false"><h2 style="margin-bottom:12px">' + esc(t('Your business')) + '</h2>' +
      '<div class="row" style="gap:14px;margin-bottom:14px"><div class="thumb" style="width:72px;height:72px;background:#fff">' + (b.logo ? '<img src="' + b.logo + '" alt="" style="object-fit:contain">' : '🧾') + '</div><label class="btn sm" style="cursor:pointer">' + B.icon('img') + esc(t(b.logo ? 'Change logo' : 'Add logo')) + '<input type="file" accept="image/*" hidden data-logo="1"></label>' + (b.logo ? '<button class="btn ghost sm" data-act="rmLogo">' + esc(t('Remove')) + '</button>' : '') + '</div>' +
      '<div class="grid g2 st"><label class="f"><span>' + esc(t('Business name (English)')) + '</span><input class="in" name="name" value="' + esc(b.name) + '" maxlength="80"></label><label class="f"><span>' + esc(t('Business name (Arabic, optional)')) + '</span><input class="in" name="nameAr" dir="rtl" value="' + esc(b.nameAr) + '" maxlength="80"></label></div>' +
      '<div class="grid g2 st"><label class="f"><span>' + esc(t('Address (English)')) + '</span><input class="in" name="address" value="' + esc(b.address) + '" maxlength="200"></label><label class="f"><span>' + esc(t('Address (Arabic, optional)')) + '</span><input class="in" name="addressAr" dir="rtl" value="' + esc(b.addressAr) + '" maxlength="200"></label></div>' +
      '<div class="grid g2"><label class="f"><span>' + esc(t('VAT number (optional)')) + '</span><input class="in" name="vatNo" dir="ltr" value="' + esc(b.vatNo) + '" maxlength="20"></label><label class="f"><span>' + esc(t('CR number (optional)')) + '</span><input class="in" name="crNo" dir="ltr" value="' + esc(b.crNo) + '" maxlength="20"></label></div>' +
      '<div class="grid g2"><label class="f"><span>' + esc(t('Phone (optional)')) + '</span><input class="in" name="phone" dir="ltr" value="' + esc(b.phone) + '" maxlength="20"></label><label class="f"><span>' + esc(t('Email (optional)')) + '</span><input class="in" name="email" dir="ltr" type="email" value="' + esc(b.email) + '" maxlength="80"></label></div>' +
      '<label class="f"><span>' + esc(t('Payment details (bank, IBAN or payment link)')) + '</span><textarea class="in" name="bank" rows="3" maxlength="400" placeholder="Bank · IBAN SA00 0000 …">' + esc(b.bank) + '</textarea></label>' +
      '<label class="f"><span>' + esc(t('Default notes or terms (optional)')) + '</span><textarea class="in" name="notes" rows="2" maxlength="800">' + esc(b.notes) + '</textarea></label>' +
      '<h2 style="margin:20px 0 10px">' + esc(t('Defaults')) + '</h2><div class="grid g2"><label class="f"><span>' + esc(t('Currency')) + '</span><select class="in" name="currency">' + B.CURRENCIES.map((x) => '<option' + (x === b.currency ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></label><label class="f"><span>' + esc(t('VAT rate')) + ' (%)</span><input class="in" name="vat" type="number" min="0" max="30" step="0.5" value="' + b.vat + '"></label></div>' +
      '<div class="grid g2"><label class="f"><span>' + esc(t('Days to pay')) + '</span><input class="in" name="terms" type="number" min="0" max="120" value="' + b.terms + '"></label><label class="f"><span>' + esc(t('Document language')) + '</span><select class="in" name="docLang">' + [['en-ar', 'English + العربية'], ['en', 'English'], ['ar', 'العربية'], ['fr', 'Français'], ['fr-ar', 'Français + العربية']].map(([k, n]) => '<option value="' + k + '"' + (k === b.docLang ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label></div>' +
      '<div class="grid g2"><label class="f"><span>' + esc(t('Invoice number prefix')) + '</span><input class="in" name="invPrefix" dir="ltr" value="' + esc(b.invPrefix) + '" maxlength="8"></label><label class="f"><span>' + esc(t('Quote number prefix')) + '</span><input class="in" name="quotePrefix" dir="ltr" value="' + esc(b.quotePrefix) + '" maxlength="8"></label></div>' +
      '<label class="sw"><input type="checkbox" name="incl"' + (b.incl ? ' checked' : '') + '><span>' + esc(t('My prices already include VAT')) + '</span></label>' +
      '<div class="small b" style="margin:10px 0 8px">' + esc(t('Colour')) + '</div><div class="row wrap" id="sw">' + COLORS.map((c) => '<button type="button" class="swatch" style="width:40px;height:40px;border-radius:12px;border:3px solid var(--card);cursor:pointer;background:' + c + ';box-shadow:0 0 0 ' + (c === b.color ? '3px var(--ink)' : '1.5px var(--line)') + '" data-c="' + c + '" aria-label="' + c + '"></button>').join('') + '</div><input type="hidden" name="color" value="' + esc(b.color) + '">' +
      '<button class="btn p block" style="margin-top:16px" data-act="saveSettings">' + esc(t('Save')) + '</button></form></div><div>' +
      '<div class="card"><div class="row between"><h2>' + esc(t('Your plan')) + '</h2>' + (pro() ? '<span class="chip pro">★ Pro</span>' : '<span class="chip">' + esc(t('Free')) + '</span>') + '</div>' + (pro() ? '<p class="small mute" style="margin:6px 0 0">' + esc(l && l.until ? t('Active until {0}', B.fmtDate(l.until, { year: 'numeric', weekday: undefined })) : t('Active')) + (l && l.trial ? ' · ' + esc(t('Free trial')) : '') + '</p>' : '<p class="small mute" style="margin:6px 0 12px">' + esc(t('{0} of {1} free documents used this month.', monthCount(), FREE)) + '</p><button class="btn p block" data-act="pro">★ ' + esc(t('Go Pro')) + '</button>') + '</div>' +
      '<div class="card"><h2>' + esc(t('Backup')) + '</h2><p class="small mute" style="margin:6px 0 12px">' + esc(t('Your documents are stored only in this browser. Download a backup regularly, and use it to move to a new phone or computer.')) + (db.lastBackup ? ' ' + esc(t('Last backup: {0}', B.fmtDate(db.lastBackup, { year: 'numeric' }))) : '') + '</p><div class="btns"><button class="btn" data-act="backup">' + B.icon('down') + esc(t('Download backup')) + '</button><label class="btn" style="cursor:pointer">' + B.icon('share') + esc(t('Restore')) + '<input type="file" accept="application/json,.json" hidden data-restore="1"></label></div></div>' +
      '<div class="card"><h2>' + esc(t('About the QR code')) + '</h2><p class="small mute" style="margin:6px 0 0">' + esc(t('When you add a VAT number, invoices show a QR code in the simplified-invoice format (seller, VAT number, time, total, VAT). Fatoora Lite is not connected to ZATCA and is not a Phase 2 e-invoicing solution. If your business must use Phase 2, use an approved provider.')) + '</p></div>' +
      '<div class="card"><h2>' + esc(t('Danger zone')) + '</h2><button class="btn danger" style="margin-top:12px" data-act="wipe">' + B.icon('trash') + esc(t('Delete all data on this device')) + '</button></div></div></div>';
    $$('#sw .swatch').forEach((x) => { x.onclick = () => { $$('#sw .swatch').forEach((y) => { y.style.boxShadow = '0 0 0 1.5px var(--line)'; }); x.style.boxShadow = '0 0 0 3px var(--ink)'; $('#sf').color.value = x.dataset.c; document.documentElement.style.setProperty('--acc', x.dataset.c); }; });
  }
  function proSheet(why) {
    B.pro({ app: 'fatoora', title: t('Fatoora Lite Pro'), why, perks: [t('Unlimited quotes and invoices'), t('No “Made with Fatoora Lite” line on your documents'), t('Export invoices to Excel (CSV) for your accountant')], price: '$9', period: t('a month, or $59 a year'), checkout: '',
      onKey: async (k) => { const r = await B.api('POST', 'license', { app: 'fatoora', key: k }); B.set(PRO, { key: k, until: r.until || 0, trial: !!r.trial }); render(); } });
  }
  function backup() {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(db, null, 1)], { type: 'application/json' })); a.download = 'fatoora-backup-' + today() + '.json'; a.click();
    db.lastBackup = Date.now(); save(); B.toast(t('Backup downloaded')); if (view.v === 'home' || view.v === 'settings') render();
  }

  /* ---------- actions ---------- */
  const ACT = {
    setupGo: () => { const f = $('#su'); const name = f.name.value.trim(); if (name.length < 2) return B.toast(t('Please add the business name.'), true); const c = COUNTRIES.find((x) => x[0] === f.country.value); Object.assign(db.biz, { name, nameAr: f.nameAr.value.trim(), country: c[0], currency: c[2], vat: c[3], vatNo: f.vatNo.value.trim(), phone: f.phone.value.trim(), docLang: B.lang === 'fr' ? 'fr-ar' : 'en-ar' }); save(); go('home', null, true); },
    tab: (id) => go(id), back: () => { draft = null; if (history.state && history.length > 1) history.back(); else go('docs'); },
    new: (kind) => newDoc(kind), open: (id) => go('view', id), edit: (id) => { draft = null; go('edit', id); },
    docTab: (id) => { docTab = id; docFilter = 'all'; render(); }, docFilter: (id) => { docFilter = id; render(); },
    addLine: () => { readEditor(); draft.lines.push({ d: '', qty: 1, price: 0 }); drawLines(); $$('#lines [name=ld]').pop().focus(); },
    delLine: (i) => { readEditor(); draft.lines.splice(+i, 1); if (!draft.lines.length) draft.lines.push({ d: '', qty: 1, price: 0 }); drawLines(); },
    saveDoc, print: () => print(),
    send: (id) => { const d = db.docs.find((x) => x.id === id); B.openWa(d.cust.phone, docText(d)); if (d.kind === 'quote' && (!d.status || d.status === 'draft')) { d.status = 'sent'; save(); render(); } },
    remind: (id) => { const d = db.docs.find((x) => x.id === id); B.openWa(d.cust.phone, remindText(d)); (d.reminders = d.reminders || []).push(Date.now()); save(); },
    pay: paySheet,
    rmPay: async (id, b) => { const d = db.docs.find((x) => x.id === id); if (!(await B.confirm(t('Remove this payment?'), '', t('Remove'), true))) return; d.payments.splice(+b.dataset.i, 1); save(); render(); },
    toInvoice: (id) => { const q0 = db.docs.find((x) => x.id === id); if (!pro() && monthCount() >= FREE) return proSheet(t('You have made {0} documents this month', FREE)); const d0 = today(); const inv = Object.assign(JSON.parse(JSON.stringify(q0)), { id: B.uid(), kind: 'invoice', no: nextNo('invoice'), date: d0, due: addDaysIso(d0, +db.biz.terms || 0), payments: [], status: undefined, fromQuote: q0.no, created: Date.now() }); q0.status = 'invoiced'; db.docs.push(inv); save(); B.toast(t('Invoice {0} created', inv.no)); go('view', inv.id); },
    qStatus: (id, b) => { const d = db.docs.find((x) => x.id === id); d.status = b.dataset.st; save(); render(); },
    dup: (id) => { const d = db.docs.find((x) => x.id === id); const c = JSON.parse(JSON.stringify(d)); delete c.no; newDoc(d.kind, { cust: c.cust, lines: c.lines, disc: c.disc, vat: c.vat, incl: c.incl, notes: c.notes, lang: c.lang }); },
    void: async (id) => { if (!(await B.confirm(t('Cancel this invoice?'), t('It stays in your list, marked as cancelled. Its number is not reused.'), t('Cancel invoice'), true))) return; db.docs.find((x) => x.id === id).void = true; save(); render(); },
    unvoid: (id) => { db.docs.find((x) => x.id === id).void = false; save(); render(); },
    del: async (id) => { if (!(await B.confirm(t('Delete this document?'), t('This cannot be undone. For invoices, cancelling is usually better.'), t('Delete'), true))) return; db.docs = db.docs.filter((x) => x.id !== id); save(); go('docs', null, true); },
    custEdit, pro: () => proSheet(),
    csv: () => { if (!pro()) return proSheet(); const rows = [['Number', 'Date', 'Due', 'Status', 'Customer', 'Customer VAT', 'Currency', 'Net', 'VAT %', 'VAT', 'Total', 'Paid', 'Balance']].concat(db.docs.filter((d) => d.kind === 'invoice').sort((a, b) => (a.no < b.no ? -1 : 1)).map((d) => { const c = calc(d); return [d.no, d.date, d.due || '', status(d), d.cust.name, d.cust.vat, d.currency, B.plain(c.net), d.vat, B.plain(c.vat), B.plain(c.total), B.plain(c.paid), B.plain(c.due)]; })); const s = '\ufeff' + rows.map((r) => r.map(B.csvCell).join(',')).join('\r\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'text/csv' })); a.download = 'invoices-' + today() + '.csv'; a.click(); },
    saveSettings: () => { const f = $('#sf'); const d = B.formData(f); d.vat = Math.max(0, Math.min(30, +d.vat || 0)); d.terms = Math.max(0, +d.terms || 0); if (!d.name) return B.toast(t('Please add the business name.'), true); Object.assign(db.biz, d); save(); B.toast(t('Saved')); render(); },
    rmLogo: () => { db.biz.logo = ''; save(); render(); },
    backup,
    wipe: async () => { if (!(await B.confirm(t('Delete all data on this device?'), t('All documents and customers on this device are deleted. Download a backup first if you need them.'), t('Delete forever'), true))) return; B.del(DB); db = blank(); go('home', null, true); },
  };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const f = ACT[b.dataset.act]; if (!f) return; e.preventDefault(); f(b.dataset.id, b); });
  document.addEventListener('change', async (e) => {
    const lg = e.target.closest('[data-logo]');
    if (lg && lg.files[0]) { try { db.biz.logo = await B.compress(lg.files[0], 360, 0.85); save(); render(); B.toast(t('Photo saved')); } catch (er) { B.toast(B.errText({ code: 'image' }), true); } return; }
    const rs = e.target.closest('[data-restore]');
    if (rs && rs.files[0]) {
      try { const data = JSON.parse(await rs.files[0].text()); if (!data || !data.biz || !Array.isArray(data.docs)) throw new Error('bad'); if (db.docs.length && !(await B.confirm(t('Replace the data on this device?'), t('The backup has {0} documents. What is on this device now will be replaced.', data.docs.length), t('Restore'), true))) return; db = Object.assign(blank(), data); save(); B.toast(t('Backup restored')); go('home', null, true); }
      catch (er) { B.toast(t('That file is not a Fatoora Lite backup.'), true); }
    }
  });

  B.words(`
Quotes and invoices|عروض أسعار وفواتير|Devis et factures
Home|الرئيسية|Accueil
Documents|المستندات|Documents
Customers|العملاء|Clients
Professional invoices in Arabic and English|فواتير احترافية بالعربية والإنجليزية|Des factures pro en arabe et en français/anglais
Make a quote or invoice in a minute, print it or save it as PDF, and send reminders on WhatsApp.|أنشئ عرض سعر أو فاتورة في دقيقة، اطبعها أو احفظها PDF، وأرسل التذكيرات على واتساب.|Créez un devis ou une facture en une minute, imprimez ou enregistrez en PDF, et relancez sur WhatsApp.
Your business|نشاطك التجاري|Votre entreprise
Business name (English)|اسم النشاط (بالإنجليزية)|Nom de l'entreprise (latin)
Business name (Arabic, optional)|اسم النشاط (بالعربية، اختياري)|Nom en arabe (facultatif)
Country|الدولة|Pays
Saudi Arabia|السعودية|Arabie saoudite
United Arab Emirates|الإمارات|Émirats arabes unis
Qatar|قطر|Qatar
Kuwait|الكويت|Koweït
Bahrain|البحرين|Bahreïn
Oman|عُمان|Oman
Egypt|مصر|Égypte
Jordan|الأردن|Jordanie
Morocco|المغرب|Maroc
Algeria|الجزائر|Algérie
Tunisia|تونس|Tunisie
France|فرنسا|France
Other|أخرى|Autre
Currency {0}, VAT {1}%. You can change this later.|العملة {0}، الضريبة {1}٪. يمكنك تغيير ذلك لاحقاً.|Devise {0}, TVA {1} %. Modifiable ensuite.
VAT number (optional)|الرقم الضريبي (اختياري)|N° de TVA (facultatif)
Phone (optional)|الهاتف (اختياري)|Téléphone (facultatif)
Start|ابدأ|Commencer
Your documents stay on this device. Nothing is uploaded.|تبقى مستنداتك على هذا الجهاز. لا يُرفع أي شيء.|Vos documents restent sur cet appareil. Rien n'est envoyé.
Restore a backup|استعادة نسخة احتياطية|Restaurer une sauvegarde
Quote|عرض سعر|Devis
Invoice|فاتورة|Facture
Waiting to be paid|بانتظار الدفع|En attente de paiement
Overdue|متأخرة|En retard
Paid this month|المدفوع هذا الشهر|Encaissé ce mois-ci
Documents this month|مستندات هذا الشهر|Documents ce mois-ci
Keep a backup|احتفظ بنسخة احتياطية|Gardez une sauvegarde
Your invoices live only on this device. Download a backup file and keep it in your email or drive.|فواتيرك محفوظة على هذا الجهاز فقط. نزّل ملف نسخة احتياطية واحفظه في بريدك أو في السحابة.|Vos factures ne sont que sur cet appareil. Téléchargez une sauvegarde et gardez-la dans vos e-mails ou votre drive.
Download|تنزيل|Télécharger
Recent|الأحدث|Récents
See all|عرض الكل|Tout voir
Make your first invoice|أنشئ فاتورتك الأولى|Créez votre première facture
It takes about a minute. You can print it or save it as PDF.|تستغرق دقيقة تقريباً. يمكنك طباعتها أو حفظها PDF.|Environ une minute. Imprimez-la ou enregistrez-la en PDF.
New invoice|فاتورة جديدة|Nouvelle facture
New quote|عرض سعر جديد|Nouveau devis
Due {0}|تستحق {0}|Échéance {0}
Send reminder|أرسل تذكيراً|Envoyer un rappel
Remind|ذكّر|Relancer
Nothing overdue|لا شيء متأخر|Rien en retard
No customer|بدون عميل|Sans client
Paid|مدفوعة|Payée
Unpaid|غير مدفوعة|Impayée
Part paid|مدفوعة جزئياً|Payée en partie
Cancelled|ملغاة|Annulée
Draft|مسودة|Brouillon
Sent|مُرسلة|Envoyé
Accepted|مقبول|Accepté
Declined|مرفوض|Refusé
Invoiced|تمت فوترته|Facturé
Invoices|الفواتير|Factures
Quotes|عروض الأسعار|Devis
All|الكل|Tout
Open|مفتوحة|En cours
Search|بحث|Rechercher
Nothing here yet|لا شيء هنا بعد|Rien pour l'instant
Total shown: {0}|إجمالي المعروض: {0}|Total affiché : {0}
You have made {0} documents this month|أنشأت {0} مستندات هذا الشهر|Vous avez créé {0} documents ce mois-ci
Customer|العميل|Client
Name or company|الاسم أو الشركة|Nom ou société
WhatsApp or phone (optional)|واتساب أو هاتف (اختياري)|WhatsApp ou téléphone (facultatif)
Customer VAT number (optional)|الرقم الضريبي للعميل (اختياري)|N° TVA du client (facultatif)
Address (optional)|العنوان (اختياري)|Adresse (facultatif)
Date|التاريخ|Date
Due date|تاريخ الاستحقاق|Échéance
Valid until|صالح حتى|Valable jusqu'au
Items|البنود|Lignes
Add a line|أضف بنداً|Ajouter une ligne
Description|الوصف|Désignation
Qty|الكمية|Qté
Unit price|سعر الوحدة|Prix unitaire
VAT rate|نسبة الضريبة|Taux de TVA
Discount (optional)|الخصم (اختياري)|Remise (facultatif)
My prices already include VAT|أسعاري تشمل الضريبة|Mes prix incluent la TVA
Notes or terms (optional)|ملاحظات أو شروط (اختياري)|Notes ou conditions (facultatif)
Document language|لغة المستند|Langue du document
Save and preview|احفظ واعرض|Enregistrer et voir
Subtotal|المجموع الفرعي|Sous-total
Discount|الخصم|Remise
VAT {0}%|الضريبة {0}٪|TVA {0} %
included|مشمولة|incluse
Add at least one line.|أضف بنداً واحداً على الأقل.|Ajoutez au moins une ligne.
Each line needs a description.|كل بند يحتاج إلى وصف.|Chaque ligne doit avoir une désignation.
Simplified-invoice QR. Not a ZATCA-connected (Phase 2) e-invoice.|رمز QR بصيغة الفاتورة المبسطة. ليست فاتورة إلكترونية مربوطة بهيئة الزكاة (المرحلة الثانية).|QR au format facture simplifiée. Pas une e-facture connectée à la ZATCA (phase 2).
Print or PDF|طباعة أو PDF|Imprimer ou PDF
Send on WhatsApp|أرسل على واتساب|Envoyer sur WhatsApp
Record payment|سجّل دفعة|Enregistrer un paiement
Turn into invoice|حوّل إلى فاتورة|Transformer en facture
Duplicate|نسخ|Dupliquer
Mark accepted|حدده مقبولاً|Marquer accepté
Mark declined|حدده مرفوضاً|Marquer refusé
Restore|استعادة|Restaurer
Cancel invoice|إلغاء الفاتورة|Annuler la facture
Payments|الدفعات|Paiements
To attach the invoice in WhatsApp: tap Print or PDF, choose “Save as PDF”, then attach the file.|لإرفاق الفاتورة في واتساب: اضغط طباعة أو PDF، واختر «حفظ بصيغة PDF»، ثم أرفق الملف.|Pour joindre la facture sur WhatsApp : touchez Imprimer ou PDF, choisissez « Enregistrer en PDF », puis joignez le fichier.
Hello {0}, here is our quote {1}:|مرحباً {0}، إليك عرض السعر {1}:|Bonjour {0}, voici notre devis {1} :
Hello {0}, here is invoice {1}:|مرحباً {0}، إليك الفاتورة {1}:|Bonjour {0}, voici la facture {1} :
Total: {0}|المجموع: {0}|Total : {0}
Valid until {0}.|صالح حتى {0}.|Valable jusqu'au {0}.
Reply here to accept. Thank you!|ردّ هنا للموافقة. شكراً لك!|Répondez ici pour accepter. Merci !
Please pay by {0}.|يرجى الدفع قبل {0}.|Merci de régler avant le {0}.
Thank you!|شكراً لك!|Merci !
Hello {0}, a friendly reminder that invoice {1} for {2} was due on {3}.|مرحباً {0}، تذكير ودي بأن الفاتورة {1} بمبلغ {2} كانت مستحقة في {3}.|Bonjour {0}, petit rappel : la facture {1} de {2} était due le {3}.
Balance due|المبلغ المستحق|Reste à payer
Amount|المبلغ|Montant
Bank transfer|تحويل بنكي|Virement
Cash|نقداً|Espèces
Card|بطاقة|Carte
Enter an amount.|أدخل المبلغ.|Saisissez un montant.
Paid in full|تم الدفع بالكامل|Payée en totalité
Payment saved|تم حفظ الدفعة|Paiement enregistré
No customers yet|لا عملاء بعد|Aucun client
Customers are saved when you make a document.|يُحفظ العملاء عند إنشاء مستند.|Les clients sont enregistrés à la création d'un document.
{0} invoices|{0} فواتير|{0} factures
New customer|عميل جديد|Nouveau client
Delete this customer?|حذف هذا العميل؟|Supprimer ce client ?
Their documents are kept.|تبقى مستنداته محفوظة.|Ses documents sont conservés.
Address (English)|العنوان (بالإنجليزية)|Adresse (latin)
Address (Arabic, optional)|العنوان (بالعربية، اختياري)|Adresse en arabe (facultatif)
CR number (optional)|رقم السجل التجاري (اختياري)|N° RC (facultatif)
Email (optional)|البريد الإلكتروني (اختياري)|E-mail (facultatif)
Payment details (bank, IBAN or payment link)|بيانات الدفع (البنك أو الآيبان أو رابط الدفع)|Coordonnées de paiement (banque, IBAN ou lien)
Default notes or terms (optional)|ملاحظات أو شروط افتراضية (اختياري)|Notes ou conditions par défaut (facultatif)
Defaults|الإعدادات الافتراضية|Par défaut
Days to pay|أيام السداد|Délai de paiement (jours)
Invoice number prefix|بادئة رقم الفاتورة|Préfixe des factures
Quote number prefix|بادئة رقم عرض السعر|Préfixe des devis
{0} of {1} free documents used this month.|استُخدم {0} من {1} مستندات مجانية هذا الشهر.|{0} documents gratuits sur {1} utilisés ce mois-ci.
Backup|النسخ الاحتياطي|Sauvegarde
Your documents are stored only in this browser. Download a backup regularly, and use it to move to a new phone or computer.|مستنداتك محفوظة في هذا المتصفح فقط. نزّل نسخة احتياطية بانتظام، واستخدمها للانتقال إلى هاتف أو حاسوب جديد.|Vos documents ne sont stockés que dans ce navigateur. Téléchargez une sauvegarde régulièrement, et utilisez-la pour changer d'appareil.
Last backup: {0}|آخر نسخة: {0}|Dernière sauvegarde : {0}
Download backup|نزّل نسخة احتياطية|Télécharger la sauvegarde
About the QR code|عن رمز QR|À propos du QR code
When you add a VAT number, invoices show a QR code in the simplified-invoice format (seller, VAT number, time, total, VAT). Fatoora Lite is not connected to ZATCA and is not a Phase 2 e-invoicing solution. If your business must use Phase 2, use an approved provider.|عند إضافة رقم ضريبي، تظهر في الفواتير رمز QR بصيغة الفاتورة المبسطة (البائع، الرقم الضريبي، الوقت، الإجمالي، الضريبة). فاتورة لايت غير مربوطة بهيئة الزكاة والضريبة والجمارك وليست حلاً للفوترة الإلكترونية (المرحلة الثانية). إذا كان نشاطك ملزماً بالمرحلة الثانية، فاستخدم مزوداً معتمداً.|Avec un n° de TVA, les factures affichent un QR code au format facture simplifiée (vendeur, n° TVA, heure, total, TVA). Fatoora Lite n'est pas connecté à la ZATCA et n'est pas une solution de facturation électronique phase 2. Si votre entreprise y est soumise, utilisez un prestataire agréé.
Delete all data on this device|احذف كل البيانات من هذا الجهاز|Supprimer toutes les données de cet appareil
Fatoora Lite Pro|فاتورة لايت Pro|Fatoora Lite Pro
Unlimited quotes and invoices|عروض أسعار وفواتير بلا حدود|Devis et factures illimités
No “Made with Fatoora Lite” line on your documents|بدون سطر «صُنع باستخدام فاتورة لايت» في مستنداتك|Sans la mention « Fait avec Fatoora Lite » sur vos documents
Export invoices to Excel (CSV) for your accountant|صدّر الفواتير إلى Excel (CSV) لمحاسبك|Export des factures vers Excel (CSV) pour votre comptable
Export for accountant (CSV)|تصدير للمحاسب (CSV)|Export comptable (CSV)
a month, or $59 a year|شهرياً، أو 59$ سنوياً|par mois, ou 59 $ par an
Backup downloaded|تم تنزيل النسخة الاحتياطية|Sauvegarde téléchargée
Remove this payment?|إزالة هذه الدفعة؟|Retirer ce paiement ?
Invoice {0} created|تم إنشاء الفاتورة {0}|Facture {0} créée
Cancel this invoice?|إلغاء هذه الفاتورة؟|Annuler cette facture ?
It stays in your list, marked as cancelled. Its number is not reused.|تبقى في قائمتك بعلامة ملغاة، ولا يُعاد استخدام رقمها.|Elle reste dans la liste, marquée annulée. Son numéro n'est pas réutilisé.
Delete this document?|حذف هذا المستند؟|Supprimer ce document ?
This cannot be undone. For invoices, cancelling is usually better.|لا يمكن التراجع. في الفواتير، الإلغاء أفضل عادةً.|Action irréversible. Pour une facture, mieux vaut l'annuler.
Delete all data on this device?|حذف كل البيانات من هذا الجهاز؟|Supprimer toutes les données de cet appareil ?
All documents and customers on this device are deleted. Download a backup first if you need them.|ستُحذف كل المستندات والعملاء من هذا الجهاز. نزّل نسخة احتياطية أولاً إذا كنت تحتاجها.|Tous les documents et clients de cet appareil seront supprimés. Téléchargez d'abord une sauvegarde si besoin.
Replace the data on this device?|استبدال البيانات على هذا الجهاز؟|Remplacer les données de cet appareil ?
The backup has {0} documents. What is on this device now will be replaced.|تحتوي النسخة على {0} مستندات. سيتم استبدال ما على هذا الجهاز.|La sauvegarde contient {0} documents. Les données actuelles seront remplacées.
Backup restored|تمت استعادة النسخة|Sauvegarde restaurée
That file is not a Fatoora Lite backup.|هذا الملف ليس نسخة احتياطية من فاتورة لايت.|Ce fichier n'est pas une sauvegarde Fatoora Lite.
This device is out of storage. Download a backup and delete old documents.|مساحة التخزين ممتلئة. نزّل نسخة احتياطية واحذف المستندات القديمة.|Plus d'espace sur cet appareil. Téléchargez une sauvegarde et supprimez d'anciens documents.
Change logo|تغيير الشعار|Changer le logo
Add logo|أضف شعاراً|Ajouter un logo
VAT rate|نسبة الضريبة|Taux de TVA
`);

  render();
})();
