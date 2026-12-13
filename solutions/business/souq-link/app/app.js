/* Souq Link owner app: build a catalogue or menu, take orders, answer on WhatsApp. */
(function () {
  'use strict';
  const { $, $$, esc, t } = B;
  const main = $('#main'); const nav = $('#nav');
  const ACCOUNT = 'souq.acct'; let trials = {}; // free trials this page can still start (from /me)
  const COLORS = ['#0F766E', '#B45309', '#DB2777', '#6D28D9', '#2563EB', '#111827', '#BE123C', '#15803D'];
  let acct = B.get(ACCOUNT, null);
  let p = null; let plan = 'free'; let license = null;
  let items = []; let lastPoll = 0; let pollT = 0; let seen = new Set(B.get('souq.seen', []));
  let tab = B.get('souq.tab', 'orders'); let filter = 'new'; let sound = B.get('souq.sound', true);

  const hm = /#k=([a-z0-9-]+)\.([A-Za-z0-9_-]{20,})/.exec(location.hash);
  if (hm) { acct = { slug: hm[1], key: hm[2] }; B.set(ACCOUNT, acct); history.replaceState(null, '', location.pathname + location.search); }
  const ownerLink = () => location.origin + '/solutions/business/souq-link/app/#k=' + acct.slug + '.' + acct.key;
  const api = (m, path, body) => B.api(m, 'p/' + acct.slug + (path ? '/' + path : ''), body, acct.key);
  const link = () => S.shopUrl(acct.slug);
  const isPro = () => plan === 'pro';
  const LIMIT = 15;
  const m = (c) => B.money(c, p.currency);
  const slugify = (s) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

  /* ========== onboarding ========== */
  const freshOb = () => ({ step: 0, type: '', name: '', phone: '', city: '', slug: '', items: [], cats: [], currency: 'QAR', lang: B.lang, color: COLORS[0], pickup: true, delivery: true, dineIn: false, fee: 0, min: 0 });
  let ob = B.get('souq.draft', null) || freshOb();
  const saveDraft = () => B.set('souq.draft', ob);

  function welcome() {
    nav.hidden = true; setTop();
    main.innerHTML = '<div class="ob"><div style="text-align:center;padding:30px 10px 10px"><div style="font-size:54px">🛍️</div><h1 style="font-size:30px;margin-top:8px">' + esc(t('Your shop or menu online, orders on WhatsApp')) + '</h1><p class="mute" style="font-size:17px;max-width:540px;margin:10px auto 0">' + esc(t('Customers see your photos and prices, fill a cart and send you a clear order. No more “how much?” messages.')) + '</p></div>' +
      '<div class="card" style="margin-top:22px"><ul style="margin:0;padding-inline-start:20px;line-height:2">' + ['Photos, prices, sizes and extras', 'Pickup, delivery and table orders with QR codes', 'Mark items sold out in one tap', 'Free for up to 15 products'].map((x) => '<li>' + esc(t(x)) + '</li>').join('') + '</ul></div>' +
      '<div class="btns" style="margin-top:18px"><button class="btn p block" data-act="start" style="min-height:56px">' + esc(t('Create my shop')) + '</button></div><div class="center" style="margin-top:14px"><button class="btn ghost sm" data-act="haveLink">' + esc(t('I already have a shop')) + '</button></div></div>';
  }
  function onboarding() {
    nav.hidden = true; setTop(); const st = ob.step;
    let h = '<div class="ob"><div class="steps">' + [0, 1, 2, 3].map((i) => '<i class="' + (i <= st ? 'on' : '') + '"></i>').join('') + '</div>';
    if (st === 0) h += '<h1>' + esc(t('What do you sell?')) + '</h1><p class="mute">' + esc(t('We will add a few example products. You can change everything later.')) + '</p><div class="types" style="margin-top:16px">' + S.TYPES.map(([k, e, n]) => '<button class="type' + (ob.type === k ? ' on' : '') + '" data-act="obType" data-id="' + k + '"><span>' + e + '</span>' + esc(t(n)) + '</button>').join('') + '</div>';
    else if (st === 1) h += '<h1>' + esc(t('About your shop')) + '</h1><form id="obf" class="card" style="margin-top:16px" onsubmit="return false">' +
      '<label class="f"><span>' + esc(t('Shop name')) + '</span><input class="in" name="name" value="' + esc(ob.name) + '" maxlength="60" autofocus></label>' +
      '<label class="f"><span>' + esc(t('WhatsApp number for orders')) + '</span>' + B.phoneInput('phone', ob.phone, '974') + '</label>' +
      '<label class="f"><span>' + esc(t('City or area')) + '</span><input class="in" name="city" value="' + esc(ob.city) + '" maxlength="60"></label>' +
      '<label class="f"><span>' + esc(t('Your link')) + '</span><div class="row" style="gap:0;direction:ltr"><span class="in" style="width:auto;flex:none;border-start-end-radius:0;border-end-end-radius:0;color:var(--mute);display:flex;align-items:center;background:var(--bg2)">' + esc(location.host) + '/s/</span><input class="in" name="slug" value="' + esc(ob.slug) + '" maxlength="40" style="border-start-start-radius:0;border-end-start-radius:0" autocapitalize="off" spellcheck="false"></div><small class="hint" id="slugMsg"></small></label>' +
      '<div class="grid g2"><label class="f"><span>' + esc(t('Currency')) + '</span><select class="in" name="currency">' + B.CURRENCIES.map((c) => '<option' + (c === ob.currency ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></label><label class="f"><span>' + esc(t('Page language')) + '</span><select class="in" name="lang">' + [['en', 'English'], ['ar', 'العربية'], ['fr', 'Français']].map(([k, n]) => '<option value="' + k + '"' + (k === ob.lang ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label></div></form>';
    else if (st === 2) {
      if (!ob.items.length) { const s = S.STARTER[ob.type] || S.STARTER.other; ob.cats = s.cats.map((c) => t(c)); ob.items = s.items.map((it) => Object.assign({ id: B.uid() }, JSON.parse(JSON.stringify(it)), { name: t(it.name), cat: t(it.cat) })); }
      h += '<h1>' + esc(t('Your first products')) + '</h1><p class="mute">' + esc(t('Change the names and prices. You can add photos, sizes and extras after.')) + '</p><div class="card" style="margin-top:14px" id="prods"><div class="prow small mute b" style="margin:0"><span>' + esc(t('Product')) + '</span><span>' + esc(t('Price')) + '</span><span></span></div>' +
        ob.items.map((it, i) => '<div class="prow" data-i="' + i + '"><input class="in" name="n" value="' + esc(it.name) + '" maxlength="70"><input class="in" name="p" inputmode="decimal" value="' + (it.price ? B.plain(it.price) : '') + '" placeholder="0"><button class="ibtn" data-act="obDel" data-id="' + i + '" aria-label="' + esc(t('Delete')) + '">' + B.icon('x') + '</button></div>').join('') +
        '<button class="btn ghost sm" style="margin-top:12px" data-act="obAdd">' + B.icon('plus') + esc(t('Add a product')) + '</button></div>';
    } else {
      h += '<h1>' + esc(t('How customers get their order')) + '</h1><form id="obo" class="card" style="margin-top:16px" onsubmit="return false">' +
        '<label class="sw"><input type="checkbox" name="pickup"' + (ob.pickup ? ' checked' : '') + '><span><b>🛍 ' + esc(t('Pickup')) + '</b><br><small class="mute">' + esc(t('Customers collect from you')) + '</small></span></label>' +
        '<label class="sw"><input type="checkbox" name="delivery"' + (ob.delivery ? ' checked' : '') + '><span><b>🛵 ' + esc(t('Delivery')) + '</b><br><small class="mute">' + esc(t('You or a driver bring it to them')) + '</small></span></label>' +
        '<label class="sw"><input type="checkbox" name="dineIn"' + (ob.dineIn ? ' checked' : '') + '><span><b>🍽 ' + esc(t('Dine in')) + '</b><br><small class="mute">' + esc(t('Table QR codes for cafés and restaurants')) + '</small></span></label>' +
        '<div class="grid g2" style="margin-top:10px"><label class="f"><span>' + esc(t('Delivery fee')) + '</span><input class="in" name="fee" inputmode="decimal" value="' + (ob.fee ? B.plain(ob.fee) : '') + '" placeholder="0"></label><label class="f"><span>' + esc(t('Minimum order')) + '</span><input class="in" name="min" inputmode="decimal" value="' + (ob.min ? B.plain(ob.min) : '') + '" placeholder="0"></label></div></form>';
    }
    h += '<div class="btns" style="margin-top:20px">' + (st > 0 ? '<button class="btn" data-act="obBack">' + B.icon('back', 'flip') + esc(t('Back')) + '</button>' : '<button class="btn ghost" data-act="obCancel">' + esc(t('Cancel')) + '</button>') + '<button class="btn p" data-act="obNext"' + (st === 0 && !ob.type ? ' disabled' : '') + '>' + esc(st === 3 ? t('Publish my shop') : t('Next')) + '</button></div></div>';
    main.innerHTML = h;
    if (st === 1) {
      const f = $('#obf'); let typed = !!ob.slug; let ct = 0;
      const check = () => { clearTimeout(ct); const s = f.slug.value = slugify(f.slug.value); const msg = $('#slugMsg'); msg.dataset.ok = ''; if (s.length < 3) { msg.textContent = t('Use 3–40 small letters, numbers or dashes.'); msg.style.color = ''; return; } msg.textContent = t('Checking…'); ct = setTimeout(async () => { try { const r = await B.api('GET', 'check/' + s); if (f.slug.value !== s) return; msg.textContent = r.ok ? '✓ ' + t('Available') : t('That link name is taken. Try another.'); msg.style.color = r.ok ? 'var(--ok-t)' : 'var(--bad-t)'; msg.dataset.ok = r.ok ? '1' : ''; } catch (e) { msg.textContent = ''; } }, 350); };
      f.name.oninput = () => { if (!typed) { f.slug.value = slugify(f.name.value); check(); } };
      f.slug.oninput = () => { typed = true; check(); };
      if (f.slug.value) check();
    }
  }
  function readOb() {
    if (ob.step === 1) { const f = $('#obf'); Object.assign(ob, { name: f.name.value.trim(), phone: B.phoneFrom(f, 'phone'), city: f.city.value.trim(), slug: slugify(f.slug.value), currency: f.currency.value, lang: f.lang.value }); }
    if (ob.step === 2) ob.items = $$('#prods .prow[data-i]').map((r) => Object.assign({}, ob.items[+r.dataset.i], { name: r.querySelector('[name=n]').value.trim(), price: B.cents(r.querySelector('[name=p]').value) }));
    if (ob.step === 3) { const f = $('#obo'); Object.assign(ob, { pickup: f.pickup.checked, delivery: f.delivery.checked, dineIn: f.dineIn.checked, fee: B.cents(f.fee.value), min: B.cents(f.min.value) }); }
    saveDraft();
  }
  async function obNext() {
    readOb();
    if (ob.step === 1) {
      if (ob.name.length < 2) return B.toast(t('Please add the business name.'), true);
      if (ob.phone.length < 8) return B.toast(t('Please add a WhatsApp number.'), true);
      if (!/^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/.test(ob.slug)) return B.toast(t('Use 3–40 small letters, numbers or dashes.'), true);
      if (!$('#slugMsg').dataset.ok) { try { const r = await B.api('GET', 'check/' + ob.slug); if (!r.ok) return B.toast(t('That link name is taken. Try another.'), true); } catch (e) { return B.toast(B.errText(e), true); } }
    }
    if (ob.step === 2) { ob.items = ob.items.filter((x) => x.name); if (!ob.items.length) return B.toast(t('Add at least one product.'), true); }
    if (ob.step < 3) { ob.step++; saveDraft(); onboarding(); scrollTo(0, 0); return; }
    if (!ob.pickup && !ob.delivery && !ob.dineIn) return B.toast(t('Choose at least one way to get the order.'), true);
    const btn = $('[data-act=obNext]'); btn.disabled = true; btn.textContent = t('Publishing…');
    try {
      const food = S.typeOf(ob.type)[3] === 'food';
      const profile = { name: ob.name, type: ob.type, mode: food ? 'food' : 'shop', city: ob.city, phone: ob.phone, currency: ob.currency, lang: ob.lang, color: ob.color, tz: B.tz(), cats: ob.cats, items: ob.items.slice(0, LIMIT), pickup: ob.pickup, delivery: ob.delivery, dineIn: ob.dineIn, fee: ob.fee, min: ob.min };
      const r = await B.api('POST', 'p/' + ob.slug, { kind: 'souq', profile });
      acct = { slug: r.slug, key: r.key }; B.set(ACCOUNT, acct); B.del('souq.draft'); tab = 'orders'; B.set('souq.tab', tab);
      await boot(); readySheet(true);
    } catch (e) { B.toast(B.errText(e), true); btn.disabled = false; btn.textContent = t('Publish my shop'); if (e.code === 'taken') { ob.step = 1; onboarding(); } }
  }

  /* ========== the app ========== */
  const TABS = [['orders', 'inbox', 'Orders'], ['products', 'store', 'Products'], ['share', 'qr', 'Share'], ['settings', 'gear', 'Settings']];
  function setTop() {
    const ty = p ? S.typeOf(p.type) : null;
    $('#mk').innerHTML = p && p.logo ? '<img src="' + B.imgUrl(acct.slug, p.logo) + '" alt="">' : ty ? ty[1] : '🛍️';
    $('#bname').textContent = p ? p.name : 'Souq Link'; $('#bsub').textContent = p ? t('Souq Link · shop') : t('Orders on WhatsApp');
    $('#topR').innerHTML = (p ? '<a class="btn sm" href="/s/' + esc(acct.slug) + '" target="_blank" rel="noopener" aria-label="' + esc(t('View shop')) + '">' + B.icon('eye') + '<span class="hide-s">' + esc(t('View shop')) + '</span></a> ' : '') + B.langSelect();
    if (p) { document.documentElement.style.setProperty('--acc', p.color); $('meta[name=theme-color]').content = p.color; }
  }
  const orders = () => items.filter((r) => r.type === 'order');
  const newCount = () => orders().filter((r) => r.status === 'new').length;
  function drawNav() {
    nav.hidden = false; const n = newCount();
    nav.innerHTML = TABS.map(([k, ic, nm]) => '<button class="' + (tab === k ? 'on' : '') + '" data-act="tab" data-id="' + k + '">' + B.icon(ic) + '<span>' + esc(t(nm)) + '</span>' + (k === 'orders' && n ? '<i class="dot">' + n + '</i>' : '') + '</button>').join('');
    document.title = (n ? '(' + n + ') ' : '') + (p ? p.name + ' · ' : '') + 'Souq Link';
  }
  function render() { if (!acct) return ob.step || ob.type ? onboarding() : welcome(); if (!p) return; setTop(); drawNav(); ({ orders: vOrders, products: vProducts, share: vShare, settings: vSettings }[tab] || vOrders)(); }
  B.onLang = render;

  async function boot() {
    try { const me = await api('GET', 'me'); p = me.profile; plan = me.plan; license = me.license; trials = me.trials || {}; }
    catch (e) {
      if (e.code === 'forbidden' || e.status === 404) { B.del(ACCOUNT); acct = null; render(); B.toast(t('This device is not signed in as the owner.'), true); return; }
      main.innerHTML = '<div class="empty" style="padding-top:60px"><div class="e">📶</div><h3>' + esc(B.errText(e)) + '</h3><button class="btn p" data-act="reload">' + esc(t('Try again')) + '</button></div>'; return;
    }
    await poll(true); render();
    clearInterval(pollT); pollT = setInterval(() => { if (!document.hidden) poll(); }, 20000);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && acct && p) poll(); });
  async function poll(full) {
    try {
      const r = await api('GET', 'inbox' + (full ? '' : '?since=' + (lastPoll - 2000)));
      if (full) items = r.items; else r.items.forEach((x) => { const i = items.findIndex((y) => y.id === x.id); if (i >= 0) items[i] = x; else items.unshift(x); });
      lastPoll = r.now;
      const fresh = orders().filter((o) => o.status === 'new' && !seen.has(o.id));
      fresh.forEach((o) => seen.add(o.id)); B.set('souq.seen', [...seen].slice(-300));
      if (!full && fresh.length) { B.toast('🔔 ' + t('New order {0}', fresh[0].ref)); ding(); if (navigator.vibrate) navigator.vibrate([120, 80, 120]); render(); }
    } catch (e) { /* next time */ }
  }
  let actx = null;
  function ding() { if (!sound) return; try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); [0, 0.18].forEach((d, i) => { const o = actx.createOscillator(); const g = actx.createGain(); o.frequency.value = i ? 1320 : 880; g.gain.setValueAtTime(0.0001, actx.currentTime + d); g.gain.exponentialRampToValueAtTime(0.25, actx.currentTime + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + d + 0.25); o.connect(g).connect(actx.destination); o.start(actx.currentTime + d); o.stop(actx.currentTime + d + 0.3); }); } catch (e) { /* no sound */ } }

  /* ---------- Orders ---------- */
  const ST = { new: ['warn', 'New'], accepted: ['acc', 'Preparing'], ready: ['ok', 'Ready'], done: ['', 'Done'], cancelled: ['bad', 'Cancelled'] };
  const chip = (o) => { const s = ST[o.status] || ['', o.status]; return '<span class="chip ' + s[0] + '">' + esc(t(s[1])) + '</span>'; };
  const howTxt = (o) => (o.how === 'delivery' ? '🛵 ' + t('Delivery') : o.how === 'dinein' ? '🍽 ' + t('Table {0}', o.table || '-') : '🛍 ' + t('Pickup'));
  const z = (ms) => B.zparts(ms, p.tz);
  function vOrders() {
    const os = orders(); const td = z(Date.now()).iso;
    const today = os.filter((o) => z(o.created).iso === td && o.status !== 'cancelled');
    const sales = today.reduce((s, o) => s + o.total, 0);
    const groups = { new: os.filter((o) => o.status === 'new'), active: os.filter((o) => o.status === 'accepted' || o.status === 'ready'), past: os.filter((o) => o.status === 'done' || o.status === 'cancelled') };
    groups.new.sort((a, b) => a.created - b.created); groups.active.sort((a, b) => a.created - b.created);
    if (filter === 'new' && !groups.new.length && groups.active.length) filter = 'active';
    let h = '<div class="openbar' + (p.closed ? ' off' : '') + '"><span style="font-size:22px">' + (p.closed ? '⏸' : '🟢') + '</span><div class="grow"><b>' + esc(p.closed ? t('Shop is closed') : t('Taking orders')) + '</b><div class="small mute">' + esc(p.closed ? t('Customers can browse but not order.') : t('Turn off when you are busy or closed.')) + '</div></div><label class="sw" style="min-height:0"><input type="checkbox" data-act="toggleOpen"' + (p.closed ? '' : ' checked') + ' aria-label="' + esc(t('Taking orders')) + '"></label></div>' +
      '<div class="grid st3" style="margin-top:14px"><div class="stat"><b>' + today.length + '</b><span>' + esc(t('Orders today')) + '</span></div><div class="stat"><b>' + esc(m(sales)) + '</b><span>' + esc(t('Sales today')) + '</span></div><div class="stat"><b>' + (groups.new.length + groups.active.length) + '</b><span>' + esc(t('Open orders')) + '</span></div></div>' +
      '<div class="sec"><h1 style="font-size:22px">' + esc(t('Orders')) + '</h1><button class="ibtn" data-act="sound" title="' + esc(t('Sound for new orders')) + '">' + (sound ? '🔔' : '🔕') + '</button></div>' +
      '<div class="seg">' + [['new', 'New'], ['active', 'In progress'], ['past', 'Past']].map(([k, n]) => '<button class="' + (filter === k ? 'on' : '') + '" data-act="filter" data-id="' + k + '">' + esc(t(n)) + (groups[k].length && k !== 'past' ? ' · ' + groups[k].length : '') + '</button>').join('') + '</div>';
    const list = filter === 'past' ? groups.past.sort((a, b) => b.created - a.created).slice(0, 100) : groups[filter];
    if (!list.length) h += '<div class="card empty" style="margin-top:12px"><div class="e">' + (filter === 'new' ? '📭' : '🧾') + '</div><h3>' + esc(t(filter === 'new' ? 'No new orders' : filter === 'active' ? 'Nothing in progress' : 'No past orders yet')) + '</h3>' + (filter === 'new' && !os.length ? '<p class="small">' + esc(t('Share your link to get your first order.')) + '</p><button class="btn p sm" data-act="tab" data-id="share">' + B.icon('share') + esc(t('Share my shop')) + '</button>' : '') + '</div>';
    else h += '<div class="grid g2 st" style="align-items:start">' + list.map(orderCard).join('') + '</div>';
    if (filter === 'past' && isPro() && groups.past.length) h += '<div class="center" style="margin-top:16px"><button class="btn ghost sm" data-act="csv">' + B.icon('down') + esc(t('Export orders (CSV)')) + '</button></div>';
    else if (filter === 'past' && !isPro() && groups.past.length) h += '<div class="center" style="margin-top:16px"><button class="btn ghost sm" data-act="pro">' + B.icon('lock') + esc(t('Export orders (CSV)')) + ' · Pro</button></div>';
    main.innerHTML = h;
  }
  function orderCard(o) {
    let a = '';
    if (o.status === 'new') a = '<button class="btn danger" data-act="decline" data-id="' + o.id + '">' + esc(t('Decline')) + '</button><button class="btn wa" data-act="accept" data-id="' + o.id + '">' + B.icon('wa') + esc(t('Accept')) + '</button>';
    else if (o.status === 'accepted') a = '<button class="btn wa block" data-act="ready" data-id="' + o.id + '">' + B.icon('wa') + esc(o.how === 'delivery' ? t('Out for delivery') : t('Ready')) + '</button>';
    else if (o.status === 'ready') a = '<button class="btn p block" data-act="done" data-id="' + o.id + '">' + B.icon('check') + esc(o.how === 'delivery' ? t('Delivered') : t('Collected')) + '</button>';
    return '<div class="card ord' + (o.status === 'new' ? ' new' : '') + '"><div class="row between"><div><b style="font-size:17px">' + esc(o.ref) + '</b> <span class="small mute">· ' + esc(B.ago(o.created)) + '</span></div>' + chip(o) + '</div>' +
      '<div class="row between" style="margin-top:8px"><div class="grow"><div class="b"><bdi>' + esc(o.name) + '</bdi></div><a class="small mute" dir="ltr" href="tel:+' + esc(o.phone) + '">' + esc(B.prettyPhone(o.phone)) + '</a></div><span class="chip">' + esc(howTxt(o)) + '</span></div>' +
      '<div style="margin:10px 0;padding:10px 0;border-block:1px dashed var(--line)">' + o.lines.map((l) => '<div class="ln"><span><b>' + l.qty + '×</b> ' + esc(t(l.name)) + (l.picks && l.picks.length ? ' <span class="mute">(' + esc(l.picks.map(t).join(', ')) + ')</span>' : '') + (l.note ? '<br><span class="small mute">💬 ' + esc(l.note) + '</span>' : '') + '</span><span class="num">' + esc(m(l.unit * l.qty)) + '</span></div>').join('') + (o.fee ? '<div class="ln mute"><span>' + esc(t('Delivery fee')) + '</span><span>' + esc(m(o.fee)) + '</span></div>' : '') + '<div class="ln" style="font-size:16px"><b>' + esc(t('Total')) + '</b><b>' + esc(m(o.total)) + '</b></div></div>' +
      (o.address ? '<div class="small">📍 ' + esc(o.address) + '</div>' : '') + (o.note ? '<div class="small">💬 ' + esc(o.note) + '</div>' : '') +
      '<div class="btns" style="margin-top:12px">' + a + '</div><div class="row" style="margin-top:6px;gap:6px"><a class="btn ghost sm" href="' + B.wa(o.phone, t('Hello {0}', o.name.split(' ')[0])) + '" target="_blank" rel="noopener">' + B.icon('wa') + esc(t('Message')) + '</a><a class="btn ghost sm" href="tel:+' + esc(o.phone) + '">' + B.icon('phone') + esc(t('Call')) + '</a>' + (o.status !== 'new' && o.status !== 'cancelled' && o.status !== 'done' ? '<button class="btn ghost sm danger" data-act="cancelO" data-id="' + o.id + '">' + esc(t('Cancel')) + '</button>' : '') + (o.status === 'done' || o.status === 'cancelled' ? '<button class="btn ghost sm" data-act="reopen" data-id="' + o.id + '">' + esc(t('Reopen')) + '</button>' : '') + '</div></div>';
  }
  async function setSt(id, status) {
    try { const r = await api('POST', 'inbox/' + id, { status }); const i = items.findIndex((x) => x.id === id); if (i >= 0) items[i] = Object.assign(items[i], r.item); render(); return true; }
    catch (e) { B.toast(B.errText(e), true); return false; }
  }
  function acceptSheet(id) {
    const o = items.find((x) => x.id === id); const def = p.prep || 20;
    const s = B.sheet('<h2>' + esc(t('Accept order {0}', o.ref)) + '</h2><p class="mute small">' + esc(o.how === 'delivery' ? t('About how long until it reaches the customer?') : t('About how long until it is ready?')) + '</p><div class="mins" style="margin-top:12px">' + [10, 15, 20, 30, 45, 60, 90].map((n) => '<button class="btn' + (n === def ? ' p' : '') + '" data-min="' + n + '">' + n + ' ' + esc(t('min')) + '</button>').join('') + '<button class="btn ghost" data-min="0">' + esc(t('Skip')) + '</button></div><p class="hint">' + esc(t('WhatsApp opens with the message ready. Just press send.')) + '</p>');
    $$('[data-min]', s).forEach((b) => { b.onclick = () => { B.openWa(o.phone, S.msg.accept(p, txt(o), +b.dataset.min)); B.close(); setSt(id, 'accepted'); }; });
  }
  const txt = (o) => Object.assign({}, o, { lines: o.lines.map((l) => Object.assign({}, l, { name: t(l.name), picks: (l.picks || []).map(t) })) });

  /* ---------- Products ---------- */
  function vProducts() {
    const n = p.items.length; const lim = isPro() ? 400 : LIMIT;
    const cats = p.cats.slice(); const loose = p.items.filter((it) => !cats.includes(it.cat));
    let h = '<div class="sec" style="margin-top:0"><h1>' + esc(t('Products')) + '</h1><div class="row"><button class="btn sm" data-act="cats" aria-label="' + esc(t('Categories')) + '">' + B.icon('list') + '<span class="hide-s">' + esc(t('Categories')) + '</span></button><button class="btn sm p" data-act="itemEdit" data-id="">' + B.icon('plus') + esc(t('Add')) + '</button></div></div>' +
      '<p class="small mute" style="margin:-4px 0 12px">' + esc(t('{0} of {1} products', n, lim)) + (isPro() ? '' : ' · <a href="#" data-act="pro">' + esc(t('Need more? Go Pro')) + '</a>') + '</p>';
    const block = (title, xs) => (title ? '<h3 style="margin:18px 0 8px">' + esc(t(title)) + '</h3>' : '') + '<div class="card" style="padding:0;overflow:hidden">' + xs.map((it) => '<div class="li"><div class="ic">' + (it.img ? '<img src="' + B.imgUrl(acct.slug, it.img) + '" alt="">' : S.typeOf(p.type)[1]) + '</div><button class="grow" data-act="itemEdit" data-id="' + it.id + '" style="all:unset;cursor:pointer;min-width:0;flex:1"><div class="t ell">' + esc(t(it.name)) + (it.tag ? ' <span class="chip acc">' + esc(it.tag) + '</span>' : '') + '</div><div class="s">' + esc(m(it.price)) + (it.was > it.price ? ' · <s>' + esc(m(it.was)) + '</s>' : '') + ((it.opts || []).length ? ' · ' + esc(t('{0} options', it.opts.length)) : '') + '</div></button><label class="sw small" style="min-height:44px;gap:8px" title="' + esc(t('In stock')) + '"><span class="hide-s mute">' + esc(it.out ? t('Sold out') : t('In stock')) + '</span><input type="checkbox" data-act="stock" data-id="' + it.id + '"' + (it.out ? '' : ' checked') + '></label></div>').join('') + '</div>';
    if (!n) h += '<div class="card empty"><div class="e">📦</div><h3>' + esc(t('No products yet')) + '</h3><button class="btn p" data-act="itemEdit" data-id="">' + esc(t('Add your first product')) + '</button></div>';
    cats.forEach((c) => { const xs = p.items.filter((it) => it.cat === c); if (xs.length) h += block(c, xs); });
    if (loose.length) h += block(cats.length ? 'Other' : '', loose);
    main.innerHTML = h;
  }
  async function saveProfile(patch, msg) {
    try { const r = await api('PUT', '', { profile: patch }); p = r.profile; plan = r.plan; if (msg !== false) B.toast(msg || t('Saved')); render(); return true; }
    catch (e) { B.toast(B.errText(e), true); return false; }
  }
  function itemEdit(id) {
    if (!id && p.items.length >= (isPro() ? 400 : LIMIT)) return proSheet(t('Add more products'));
    const it = JSON.parse(JSON.stringify(p.items.find((x) => x.id === id) || { id: '', name: '', desc: '', price: 0, was: 0, cat: p.cats[0] || '', img: '', out: false, tag: '', opts: [] }));
    let img = it.img;
    const optHtml = () => it.opts.map((o, oi) => '<div class="optg" data-oi="' + oi + '"><div class="row"><input class="in" name="on" value="' + esc(t(o.name)) + '" placeholder="' + esc(t('e.g. Size')) + '" maxlength="30"><button type="button" class="ibtn" data-rmopt="' + oi + '" aria-label="' + esc(t('Remove')) + '">' + B.icon('trash') + '</button></div><div class="row wrap" style="gap:14px;margin-top:4px"><label class="sw" style="min-height:40px"><input type="checkbox" name="oreq"' + (o.req ? ' checked' : '') + '><span class="small">' + esc(t('Customer must choose')) + '</span></label><label class="sw" style="min-height:40px"><input type="checkbox" name="omulti"' + (o.multi ? ' checked' : '') + '><span class="small">' + esc(t('Can pick several')) + '</span></label></div><label class="f" style="margin:4px 0 0"><span>' + esc(t('Choices, one per line. Add any extra price after an = sign.')) + '</span><textarea class="in" name="och" rows="3" placeholder="Regular&#10;Large = 5">' + esc(o.ch.map((c) => t(c.n) + (c.d ? ' = ' + B.plain(c.d) : '')).join('\n')) + '</textarea></label></div>').join('');
    const s = B.sheet('<h2>' + esc(id ? t('Edit product') : t('New product')) + '</h2><form id="itf" onsubmit="return false" style="margin-top:12px">' +
      '<label class="drop" id="imgDrop"><div class="thumb" id="imgPv">' + (img ? '<img src="' + B.imgUrl(acct.slug, img) + '" alt="">' : B.icon('img')) + '</div><div class="grow"><b>' + esc(t('Photo')) + '</b><div class="small mute">' + esc(t('A clear photo sells more. Square works best.')) + '</div></div><input type="file" accept="image/*" hidden id="imgIn"></label>' + (img ? '<button type="button" class="btn ghost sm" id="imgRm" style="margin-top:6px">' + esc(t('Remove photo')) + '</button>' : '') +
      '<label class="f" style="margin-top:12px"><span>' + esc(t('Name')) + '</span><input class="in" name="name" value="' + esc(t(it.name)) + '" maxlength="70" autofocus></label>' +
      '<label class="f"><span>' + esc(t('Description (optional)')) + '</span><textarea class="in" name="desc" rows="2" maxlength="300">' + esc(it.desc) + '</textarea></label>' +
      '<div class="grid g2"><label class="f"><span>' + esc(t('Price')) + ' (' + p.currency + ')</span><input class="in" name="price" inputmode="decimal" value="' + (it.price ? B.plain(it.price) : '') + '" placeholder="0"></label><label class="f"><span>' + esc(t('Old price (optional)')) + '</span><input class="in" name="was" inputmode="decimal" value="' + (it.was ? B.plain(it.was) : '') + '" placeholder="—"></label></div>' +
      '<div class="grid g2"><label class="f"><span>' + esc(t('Category')) + '</span><select class="in" name="cat">' + p.cats.map((c) => '<option' + (c === it.cat ? ' selected' : '') + ' value="' + esc(c) + '">' + esc(t(c)) + '</option>').join('') + '<option value="">' + esc(t('No category')) + '</option><option value="__new">+ ' + esc(t('New category')) + '</option></select></label><label class="f"><span>' + esc(t('Label (optional)')) + '</span><input class="in" name="tag" value="' + esc(it.tag) + '" maxlength="20" placeholder="' + esc(t('e.g. New, Bestseller')) + '"></label></div>' +
      '<div class="sec" style="margin:8px 0 0"><h3>' + esc(t('Options')) + '</h3><button type="button" class="btn ghost sm" id="addOpt">' + B.icon('plus') + esc(t('Size, extras…')) + '</button></div><div id="opts">' + optHtml() + '</div>' +
      '<label class="sw" style="margin-top:10px"><input type="checkbox" name="out"' + (it.out ? ' checked' : '') + '><span>' + esc(t('Sold out for now')) + '</span></label></form>' +
      '<div class="btns" style="margin-top:12px">' + (id ? '<button class="btn danger" id="itDel" aria-label="' + esc(t('Delete')) + '">' + B.icon('trash') + '</button>' : '') + '<button class="btn" onclick="B.close()">' + esc(t('Cancel')) + '</button><button class="btn p" id="itGo">' + esc(t('Save')) + '</button></div>', { sticky: true });
    const readOpts = () => { it.opts = $$('#opts .optg', s).map((g) => ({ name: g.querySelector('[name=on]').value.trim(), req: g.querySelector('[name=oreq]').checked, multi: g.querySelector('[name=omulti]').checked, ch: g.querySelector('[name=och]').value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 12).map((x) => { const [n, d] = x.split('='); return { n: n.trim(), d: B.cents(d || '0') }; }) })); };
    const bindOpts = () => $$('[data-rmopt]', s).forEach((b) => { b.onclick = () => { readOpts(); it.opts.splice(+b.dataset.rmopt, 1); $('#opts', s).innerHTML = optHtml(); bindOpts(); }; });
    $('#addOpt', s).onclick = () => { readOpts(); if (it.opts.length >= 4) return; it.opts.push({ name: '', req: false, multi: false, ch: [] }); $('#opts', s).innerHTML = optHtml(); bindOpts(); $$('#opts [name=on]', s).pop().focus(); };
    bindOpts();
    $('#imgIn', s).onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return; $('#imgPv', s).innerHTML = '<div class="sk" style="width:100%;height:100%"></div>';
      try { const data = await B.compress(f, 900, 0.75); const r = await api('POST', 'img', { data }); img = r.id; $('#imgPv', s).innerHTML = '<img src="' + data + '" alt="">'; }
      catch (er) { $('#imgPv', s).innerHTML = B.icon('img'); B.toast(er.code === 'limit_images' ? t('Photo limit reached on the free plan.') : B.errText(er.code ? er : { code: 'image' }), true); }
    };
    const rm = $('#imgRm', s); if (rm) rm.onclick = () => { img = ''; $('#imgPv', s).innerHTML = B.icon('img'); rm.remove(); };
    $('[name=cat]', s).onchange = (e) => { if (e.target.value !== '__new') return; const c = (prompt(t('Name of the new category')) || '').trim().slice(0, 30); if (!c) { e.target.value = it.cat; return; } const o = document.createElement('option'); o.value = c; o.textContent = c; o.selected = true; e.target.insertBefore(o, e.target.firstChild); };
    $('#itGo', s).onclick = async () => {
      const f = $('#itf', s); readOpts();
      const bad = it.opts.find((o) => !o.name || !o.ch.length); if (bad) return B.toast(t('Each option needs a name and at least one choice.'), true);
      const n = { id: it.id || B.uid(), name: f.name.value.trim(), desc: f.desc.value.trim(), price: B.cents(f.price.value), was: B.cents(f.was.value), cat: f.cat.value === '__new' ? '' : f.cat.value, img, out: f.out.checked, tag: f.tag.value.trim(), opts: it.opts };
      if (!n.name) return B.toast(t('Please add a name.'), true);
      const list = p.items.slice(); const i = list.findIndex((x) => x.id === it.id); if (i >= 0) list[i] = n; else list.push(n);
      const cats = p.cats.slice(); if (n.cat && !cats.includes(n.cat)) cats.push(n.cat);
      if (await saveProfile({ items: list, cats })) B.close();
    };
    const del = $('#itDel', s); if (del) del.onclick = async () => { if (await B.confirm(t('Delete this product?'), t(it.name), t('Delete'), true)) saveProfile({ items: p.items.filter((x) => x.id !== id) }); };
  }
  function catsSheet() {
    const draw = () => '<h2>' + esc(t('Categories')) + '</h2><p class="small mute">' + esc(t('They appear as tabs on your shop, in this order.')) + '</p><div id="cl" style="margin-top:10px">' + cats.map((c, i) => '<div class="row" style="margin-top:8px"><input class="in" value="' + esc(c) + '" data-ci="' + i + '" maxlength="30"><button class="ibtn" data-up="' + i + '"' + (i ? '' : ' disabled') + ' aria-label="up">↑</button><button class="ibtn" data-rm="' + i + '" aria-label="' + esc(t('Remove')) + '">' + B.icon('trash') + '</button></div>').join('') + '</div><button class="btn ghost sm" style="margin-top:10px" id="cAdd">' + B.icon('plus') + esc(t('Add a category')) + '</button><div class="btns" style="margin-top:14px"><button class="btn" onclick="B.close()">' + esc(t('Cancel')) + '</button><button class="btn p" id="cGo">' + esc(t('Save')) + '</button></div>';
    const cats = p.cats.slice(); const orig = p.cats.slice();
    const s = B.sheet(draw()); const read = () => $$('[data-ci]', s).forEach((x) => { cats[+x.dataset.ci] = x.value.trim(); });
    const bind = () => {
      $$('[data-up]', s).forEach((b) => { b.onclick = () => { read(); const i = +b.dataset.up; [cats[i - 1], cats[i]] = [cats[i], cats[i - 1]]; [orig[i - 1], orig[i]] = [orig[i], orig[i - 1]]; s.innerHTML = '<div class="grab"></div>' + draw(); bind(); }; });
      $$('[data-rm]', s).forEach((b) => { b.onclick = () => { read(); cats.splice(+b.dataset.rm, 1); orig.splice(+b.dataset.rm, 1); s.innerHTML = '<div class="grab"></div>' + draw(); bind(); }; });
      $('#cAdd', s).onclick = () => { read(); if (cats.length >= (isPro() ? 40 : 6)) return B.toast(t('Category limit reached.'), true); cats.push(''); orig.push(null); s.innerHTML = '<div class="grab"></div>' + draw(); bind(); $$('[data-ci]', s).pop().focus(); };
      $('#cGo', s).onclick = async () => { read(); const ren = {}; orig.forEach((o, i) => { if (o && cats[i] && o !== cats[i]) ren[o] = cats[i]; }); const its = p.items.map((it) => (ren[it.cat] ? Object.assign({}, it, { cat: ren[it.cat] }) : it)); if (await saveProfile({ cats: cats.filter(Boolean), items: its })) B.close(); };
    };
    bind();
  }

  /* ---------- Share ---------- */
  function vShare() {
    let h = '<h1>' + esc(t('Share your shop')) + '</h1><div class="split" style="margin-top:16px"><div><div class="card"><div class="big-link">' + esc(link().replace(/^https?:\/\//, '')) + '</div><p class="small mute" style="margin:6px 0 14px">' + esc(t('Put it in your Instagram bio, WhatsApp status and Google Maps listing.')) + '</p><div class="grid g2"><button class="btn" data-act="copyLink">' + B.icon('copy') + esc(t('Copy link')) + '</button><button class="btn" data-act="shareLink">' + B.icon('share') + esc(t('Share')) + '</button><a class="btn wa" href="' + B.wa('', t('Order from {0} here: {1}', p.name, link())) + '" target="_blank" rel="noopener">' + B.icon('wa') + esc(t('Share on WhatsApp')) + '</a><a class="btn" href="/s/' + esc(acct.slug) + '" target="_blank" rel="noopener">' + B.icon('eye') + esc(t('Open my shop')) + '</a></div></div>' +
      '<div class="card"><h2>' + esc(t('Ideas that bring orders')) + '</h2><ul class="small" style="padding-inline-start:18px;line-height:1.9;margin:8px 0 0"><li>' + esc(t('Add the link to your Instagram bio and story highlights.')) + '</li><li>' + esc(t('Reply to “price?” comments with the link.')) + '</li><li>' + esc(t('Print the QR poster for your counter or delivery bags.')) + '</li><li>' + esc(t('Put a label like “New” on this week’s product.')) + '</li></ul></div></div>' +
      '<div><div class="card center"><h2>' + esc(t('QR code')) + '</h2><div class="qr" style="max-width:230px;margin:14px auto">' + B.qrSvg(link()) + '</div><button class="btn" data-act="poster">' + B.icon('print') + esc(t('Print a poster')) + '</button></div>' +
      (p.dineIn ? '<div class="card"><h2>' + esc(t('Table QR codes')) + '</h2><p class="small mute" style="margin:6px 0 12px">' + esc(t('Each code opens your menu with the table number filled in.')) + '</p><div class="row"><input class="in" type="number" id="nt" min="1" max="60" value="' + B.get('souq.tables', 10) + '" style="max-width:110px" aria-label="' + esc(t('Number of tables')) + '"><button class="btn p" data-act="tables">' + B.icon('print') + esc(t('Print table codes')) + '</button></div></div>' : '') + '</div></div>';
    main.innerHTML = h;
  }
  function printWin(body) {
    const w = window.open('', '_blank'); if (!w) return;
    w.document.write('<!doctype html><meta charset="utf-8"><title>' + esc(p.name) + '</title><style>body{font-family:system-ui,sans-serif;text-align:center;color:#111;margin:24px}h1{font-size:38px;margin:0}p{font-size:21px}.q svg{width:100%;height:auto}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}.g div{border:1px dashed #999;border-radius:12px;padding:12px;break-inside:avoid}.g b{font-size:22px}</style>' + body + '<script>setTimeout(()=>print(),300)<\/script>'); w.document.close();
  }

  /* ---------- Settings ---------- */
  function vSettings() {
    const cc = (B.CODES.find((c) => p.phone.startsWith(c[0])) || ['974'])[0];
    main.innerHTML = '<h1>' + esc(t('Settings')) + '</h1><div class="split" style="margin-top:16px"><div><form id="pf" class="card" onsubmit="return false"><h2 style="margin-bottom:12px">' + esc(t('Shop profile')) + '</h2>' +
      '<div class="row" style="gap:14px;margin-bottom:14px"><div class="thumb" style="width:72px;height:72px">' + (p.logo ? '<img src="' + B.imgUrl(acct.slug, p.logo) + '" alt="">' : S.typeOf(p.type)[1]) + '</div><div class="grow"><label class="btn sm" style="cursor:pointer">' + B.icon('img') + esc(t(p.logo ? 'Change logo' : 'Add logo')) + '<input type="file" accept="image/*" hidden data-img="logo"></label>' + (p.logo ? ' <button class="btn ghost sm" data-act="rmImg" data-id="logo">' + esc(t('Remove')) + '</button>' : '') + '</div></div>' +
      '<div class="cover-pv" style="' + (p.cover ? 'background-image:url(' + B.imgUrl(acct.slug, p.cover) + ')' : '') + '"></div><label class="btn sm" style="cursor:pointer">' + B.icon('img') + esc(t(p.cover ? 'Change cover photo' : 'Add cover photo')) + '<input type="file" accept="image/*" hidden data-img="cover"></label>' + (p.cover ? ' <button class="btn ghost sm" data-act="rmImg" data-id="cover">' + esc(t('Remove')) + '</button>' : '') + '<div style="height:14px"></div>' +
      '<label class="f"><span>' + esc(t('Shop name')) + '</span><input class="in" name="name" value="' + esc(p.name) + '" maxlength="60"></label>' +
      '<label class="f"><span>' + esc(t('One line about you (optional)')) + '</span><input class="in" name="tagline" value="' + esc(p.tagline) + '" maxlength="140"></label>' +
      '<div class="grid g2"><label class="f"><span>' + esc(t('Type of shop')) + '</span><select class="in" name="type">' + S.TYPES.map(([k, e, n]) => '<option value="' + k + '"' + (k === p.type ? ' selected' : '') + '>' + e + ' ' + esc(t(n)) + '</option>').join('') + '</select></label><label class="f"><span>' + esc(t('Layout')) + '</span><select class="in" name="mode"><option value="shop"' + (p.mode === 'shop' ? ' selected' : '') + '>' + esc(t('Photo grid (shops)')) + '</option><option value="food"' + (p.mode === 'food' ? ' selected' : '') + '>' + esc(t('Menu list (food)')) + '</option></select></label></div>' +
      '<label class="f"><span>' + esc(t('WhatsApp number for orders')) + '</span>' + B.phoneInput('phone', p.phone, cc) + '</label>' +
      '<div class="grid g2"><label class="f"><span>' + esc(t('City or area')) + '</span><input class="in" name="city" value="' + esc(p.city) + '" maxlength="60"></label><label class="f"><span>' + esc(t('Instagram (optional)')) + '</span><input class="in" name="instagram" value="' + esc(p.instagram) + '" placeholder="yourname" dir="ltr"></label></div>' +
      '<label class="f"><span>' + esc(t('Pickup address (sent when an order is ready)')) + '</span><input class="in" name="address" value="' + esc(p.address) + '" maxlength="160"></label>' +
      '<label class="f"><span>' + esc(t('Google Maps link (optional)')) + '</span><input class="in" name="maps" value="' + esc(p.maps) + '" placeholder="https://maps.app.goo.gl/…" dir="ltr"></label>' +
      '<label class="f"><span>' + esc(t('Note shown on your shop (optional)')) + '</span><textarea class="in" name="note" rows="2" maxlength="300">' + esc(p.note) + '</textarea></label>' +
      '<div class="grid g2"><label class="f"><span>' + esc(t('Currency')) + '</span><select class="in" name="currency">' + B.CURRENCIES.map((c) => '<option' + (c === p.currency ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></label><label class="f"><span>' + esc(t('Page language')) + '</span><select class="in" name="lang">' + [['en', 'English'], ['ar', 'العربية'], ['fr', 'Français']].map(([k, n]) => '<option value="' + k + '"' + (k === p.lang ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label></div>' +
      '<div class="small b" style="margin:4px 0 8px">' + esc(t('Colour')) + '</div><div class="row wrap" id="sw">' + COLORS.map((c) => '<button type="button" class="swatch' + (c.toLowerCase() === p.color.toLowerCase() ? ' on' : '') + '" style="background:' + c + '" data-c="' + c + '" aria-label="' + c + '"></button>').join('') + '</div><input type="hidden" name="color" value="' + esc(p.color) + '">' +
      '<h2 style="margin:22px 0 8px">' + esc(t('Ordering')) + '</h2>' +
      '<label class="sw"><input type="checkbox" name="pickup"' + (p.pickup ? ' checked' : '') + '><span>🛍 ' + esc(t('Pickup')) + '</span></label><label class="sw"><input type="checkbox" name="delivery"' + (p.delivery ? ' checked' : '') + '><span>🛵 ' + esc(t('Delivery')) + '</span></label><label class="sw"><input type="checkbox" name="dineIn"' + (p.dineIn ? ' checked' : '') + '><span>🍽 ' + esc(t('Dine in')) + '</span></label>' +
      '<div class="grid g2"><label class="f"><span>' + esc(t('Delivery fee')) + '</span><input class="in" name="fee" inputmode="decimal" value="' + (p.fee ? B.plain(p.fee) : '') + '" placeholder="0"></label><label class="f"><span>' + esc(t('Minimum order')) + '</span><input class="in" name="min" inputmode="decimal" value="' + (p.min ? B.plain(p.min) : '') + '" placeholder="0"></label></div>' +
      '<label class="f"><span>' + esc(t('Areas you deliver to (optional)')) + '</span><input class="in" name="areas" value="' + esc(p.areas) + '" maxlength="300"></label>' +
      '<div class="grid g2"><label class="f"><span>' + esc(t('Usual preparation time (min)')) + '</span><input class="in" name="prep" type="number" min="0" max="600" value="' + (p.prep || 20) + '"></label><label class="f"><span>' + esc(t('Payment link (optional)')) + '</span><input class="in" name="payLink" value="' + esc(p.payLink) + '" placeholder="https://…" dir="ltr"></label></div>' +
      '<button class="btn p block" data-act="saveProfile">' + esc(t('Save')) + '</button></form></div><div>' + planCard() + B.ctCard(p, isPro()) +
      '<div class="card"><h2>' + esc(t('Your devices')) + '</h2><p class="small mute" style="margin:6px 0 12px">' + esc(t('Your owner link signs a phone or computer in to this page. Keep it private, like a password.')) + '</p><div class="btns"><button class="btn" data-act="ownerLink">' + B.icon('lock') + esc(t('Owner link')) + '</button><button class="btn" data-act="ownerQr">' + B.icon('qr') + esc(t('Add a device')) + '</button></div></div>' +
      '<div class="card"><h2>' + esc(t('Danger zone')) + '</h2><div class="btns" style="margin-top:12px"><button class="btn" data-act="signOut">' + esc(t('Sign out of this device')) + '</button><button class="btn danger" data-act="deletePage">' + B.icon('trash') + esc(t('Delete my shop')) + '</button></div></div>' +
      '<p class="small mute center" style="margin-top:16px">' + esc(t('Customer details are kept for 90 days, then deleted.')) + ' <a href="/solutions/business/souq-link/#privacy">' + esc(t('Privacy')) + '</a></p></div></div>';
    $$('#sw .swatch').forEach((b) => { b.onclick = () => { $$('#sw .swatch').forEach((x) => x.classList.remove('on')); b.classList.add('on'); $('#pf').color.value = b.dataset.c; document.documentElement.style.setProperty('--acc', b.dataset.c); }; });
  }
  function planCard() {
    if (isPro()) return '<div class="card"><div class="row between"><h2>' + esc(t('Your plan')) + '</h2><span class="chip pro">★ Pro</span></div><p class="small mute" style="margin:6px 0 0">' + esc(license && license.until ? t('Active until {0}', B.fmtDate(license.until, { year: 'numeric', weekday: undefined })) : t('Active')) + (license && license.trial ? ' · ' + esc(t('Free trial')) : '') + '</p>' + (license && license.trial ? '<button class="btn sm p" style="margin-top:12px" data-act="pro">' + esc(t('Keep Pro')) + '</button>' : '') + '</div>';
    return '<div class="card"><div class="row between"><h2>' + esc(t('Your plan')) + '</h2><span class="chip">' + esc(t('Free')) + '</span></div><p class="small mute" style="margin:6px 0 12px">' + esc(t('{0} of {1} products', p.items.length, LIMIT)) + '</p><div style="height:8px;border-radius:4px;background:var(--bg2);overflow:hidden"><div style="height:100%;width:' + Math.min(100, (p.items.length / LIMIT) * 100) + '%;background:var(--acc)"></div></div><button class="btn p block" style="margin-top:14px" data-act="pro">★ ' + esc(t('Go Pro')) + '</button></div>';
  }
  function proSheet(title) {
    B.pro({ app: 'souq', title: title || t('Souq Link Pro'), why: t('For shops that sell every day.'), perks: [t('Up to 400 products with photos'), t('No "Made with Souq Link" badge'), t('Order history export (CSV)'), t('Up to 40 categories')], price: '$12', period: t('a month'), checkout: '', trial: !!trials.pro,
      onKey: async (k) => { await api('POST', 'license', { key: k }); await boot(); } });
  }
  function readySheet(first) {
    B.sheet('<div class="center">' + (first ? '<div style="font-size:46px">🎉</div><h2>' + esc(t('Your shop is live')) + '</h2>' : '') + '<div class="qr" style="max-width:220px;margin:16px auto">' + B.qrSvg(link()) + '</div><div class="big-link">' + esc(link().replace(/^https?:\/\//, '')) + '</div></div>' +
      '<div class="grid g2" style="margin-top:16px"><button class="btn" data-act="copyLink">' + B.icon('copy') + esc(t('Copy link')) + '</button><a class="btn" href="/s/' + esc(acct.slug) + '" target="_blank" rel="noopener">' + B.icon('eye') + esc(t('Open my shop')) + '</a></div>' +
      (first ? '<div class="banner" style="margin-top:16px"><span>🔑</span><div class="grow"><b>' + esc(t('Save your owner link')) + '</b><div class="small mute">' + esc(t('It is the only way to open this dashboard on another phone or if you clear your browser. Send it to yourself on WhatsApp.')) + '</div><div class="btns" style="margin-top:10px"><a class="btn sm wa" href="' + B.wa('', t('My Souq Link owner link (keep it private): {0}', ownerLink())) + '" target="_blank" rel="noopener">' + B.icon('wa') + esc(t('Send to myself')) + '</a><button class="btn sm" data-act="copyOwner">' + B.icon('copy') + esc(t('Copy')) + '</button></div></div></div>' : '') +
      '<button class="btn p block" style="margin-top:14px" onclick="B.close()">' + esc(t('Next: add photos')) + '</button>');
  }
  function csv() {
    const rows = [['Ref', 'Status', 'Date', 'How', 'Customer', 'Phone', 'Items', 'Delivery fee', 'Total', 'Address', 'Note']].concat(orders().sort((a, b) => a.created - b.created).map((o) => [o.ref, o.status, new Date(o.created).toISOString().slice(0, 16).replace('T', ' '), o.how, o.name, '+' + o.phone, o.lines.map((l) => l.qty + 'x ' + l.name + (l.picks && l.picks.length ? ' (' + l.picks.join(', ') + ')' : '')).join('; '), B.plain(o.fee), B.plain(o.total), o.address || o.table || '', o.note || '']));
    const s = '﻿' + rows.map((r) => r.map(B.csvCell).join(',')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'text/csv' })); a.download = 'souq-' + acct.slug + '-orders.csv'; a.click();
  }

  /* ---------- actions ---------- */
  const ACT = {
    start: () => { ob = freshOb(); onboarding(); },
    haveLink: () => { const s = B.sheet('<h2>' + esc(t('Open my shop on this device')) + '</h2><p class="mute small">' + esc(t('Paste the owner link you saved when you created your page.')) + '</p><input class="in" id="olk" dir="ltr" placeholder="https://…#k=…" style="margin-top:10px"><div class="btns" style="margin-top:12px"><button class="btn" onclick="B.close()">' + esc(t('Cancel')) + '</button><button class="btn p" id="olGo">' + esc(t('Open')) + '</button></div>'); $('#olGo', s).onclick = () => { const mm = /#k=([a-z0-9-]+)\.([A-Za-z0-9_-]{20,})/.exec($('#olk', s).value); if (!mm) return B.toast(t('That is not an owner link.'), true); acct = { slug: mm[1], key: mm[2] }; B.set(ACCOUNT, acct); B.close(); boot(); }; },
    obType: (id) => { ob.type = id; ob.items = []; ob.color = { food: '#B45309', kitchen: '#B45309', sweets: '#DB2777', coffee: '#B45309', fashion: '#111827', beauty: '#BE123C', flowers: '#DB2777', grocery: '#15803D', crafts: '#6D28D9' }[id] || COLORS[0]; ob.dineIn = ['food', 'coffee'].includes(id); document.documentElement.style.setProperty('--acc', ob.color); ob.step = 1; saveDraft(); onboarding(); },
    obNext, obBack: () => { readOb(); ob.step--; saveDraft(); onboarding(); }, obCancel: () => { ob = freshOb(); B.del('souq.draft'); welcome(); },
    obAdd: () => { readOb(); if (ob.items.length >= LIMIT) return B.toast(t('{0} of {1} products', LIMIT, LIMIT), true); ob.items.push({ id: B.uid(), name: '', price: 0, cat: ob.cats[0] || '', opts: [] }); onboarding(); $$('#prods [name=n]').pop().focus(); },
    obDel: (i) => { readOb(); ob.items.splice(+i, 1); onboarding(); },
    tab: (id) => { B.$$('.toast.bad').forEach((x) => x.remove()); tab = id; B.set('souq.tab', id); render(); scrollTo(0, 0); }, filter: (id) => { filter = id; render(); },
    sound: () => { sound = !sound; B.set('souq.sound', sound); if (sound) ding(); render(); },
    toggleOpen: (id, b) => saveProfile({ closed: !b.checked }, b.checked ? t('Taking orders') : t('Shop is closed')),
    accept: acceptSheet,
    decline: async (id) => { const o = items.find((x) => x.id === id); if (!(await B.confirm(t('Decline order {0}?', o.ref), o.name, t('Decline'), true))) return; B.openWa(o.phone, S.msg.cancel(p, txt(o))); setSt(id, 'cancelled'); },
    ready: (id) => { const o = items.find((x) => x.id === id); B.openWa(o.phone, S.msg.ready(p, txt(o))); setSt(id, 'ready'); },
    done: (id) => setSt(id, 'done'), reopen: (id) => setSt(id, 'accepted'),
    cancelO: async (id) => { const o = items.find((x) => x.id === id); if (!(await B.confirm(t('Cancel order {0}?', o.ref), o.name, t('Cancel order'), true))) return; B.openWa(o.phone, S.msg.cancel(p, txt(o))); setSt(id, 'cancelled'); },
    csv: () => (isPro() ? csv() : proSheet()), pro: () => proSheet(),
    itemEdit, cats: catsSheet,
    stock: (id, b) => { const list = p.items.map((it) => (it.id === id ? Object.assign({}, it, { out: !b.checked }) : it)); saveProfile({ items: list }, b.checked ? t('Back in stock') : t('Marked sold out')); },
    saveProfile: () => { const f = $('#pf'); const d = B.formData(f); d.phone = B.phoneFrom(f, 'phone'); delete d.phone_cc; d.fee = B.cents(d.fee); d.min = B.cents(d.min); d.prep = +d.prep || 0; if (!d.pickup && !d.delivery && !d.dineIn) return B.toast(t('Choose at least one way to get the order.'), true); saveProfile(d); },
    rmImg: (id) => saveProfile({ [id]: '' }),
    ctSave: () => saveProfile({ ct: B.ctRead() }),
    copyLink: () => B.copy(link()), shareLink: () => B.share(p.name, t('Order from {0} here:', p.name), link()), copyOwner: () => B.copy(ownerLink()),
    poster: () => printWin('<h1>' + esc(p.name) + '</h1><p>' + esc(t('Order online')) + ' · ' + esc(t('Scan with your phone camera')) + '</p><div class="q" style="width:340px;margin:24px auto">' + B.qrSvg(link(), { margin: 1 }) + '</div><p><b>' + esc(link().replace(/^https?:\/\//, '')) + '</b></p>'),
    tables: () => { const n = Math.max(1, Math.min(60, +$('#nt').value || 10)); B.set('souq.tables', n); let h = '<h1 style="font-size:26px">' + esc(p.name) + '</h1><p>' + esc(t('Scan to order from your table')) + '</p><div class="g">'; for (let i = 1; i <= n; i++) h += '<div><div class="q">' + B.qrSvg(link() + '?table=' + i, { margin: 1 }) + '</div><b>' + esc(t('Table {0}', i)) + '</b></div>'; printWin(h + '</div>'); },
    ownerLink: () => B.sheet('<h2>' + esc(t('Owner link')) + '</h2><p class="mute small">' + esc(t('Anyone with this link can manage your page. Only share it with people you trust.')) + '</p><div class="in" dir="ltr" style="word-break:break-all;height:auto;padding:12px;margin-top:10px;font-size:13px">' + esc(ownerLink()) + '</div><div class="btns" style="margin-top:12px"><a class="btn wa" href="' + B.wa('', t('My Souq Link owner link (keep it private): {0}', ownerLink())) + '" target="_blank" rel="noopener">' + B.icon('wa') + esc(t('Send to myself')) + '</a><button class="btn" data-act="copyOwner">' + B.icon('copy') + esc(t('Copy')) + '</button></div>'),
    ownerQr: () => B.sheet('<div class="center"><h2>' + esc(t('Add a device')) + '</h2><p class="mute small">' + esc(t('Scan this with the camera of the other phone. Keep it private.')) + '</p><div class="qr" style="max-width:240px;margin:14px auto">' + B.qrSvg(ownerLink(), { ec: 'L' }) + '</div><button class="btn p" onclick="B.close()">' + esc(t('Done')) + '</button></div>'),
    signOut: async () => { if (!(await B.confirm(t('Sign out of this device?'), t('You will need your owner link to come back.'), t('Sign out'), true))) return; B.del(ACCOUNT); location.reload(); },
    deletePage: async () => { if (!(await B.confirm(t('Delete your shop?'), t('Your link stops working and all orders are deleted. This cannot be undone.'), t('Delete forever'), true))) return; try { await api('DELETE'); B.del(ACCOUNT); location.reload(); } catch (e) { B.toast(B.errText(e), true); } },
    reload: () => location.reload(),
  };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const f = ACT[b.dataset.act]; if (!f) return; if (b.type === 'checkbox') return; e.preventDefault(); f(b.dataset.id, b); });
  document.addEventListener('change', async (e) => {
    const c = e.target.closest('input[type=checkbox][data-act]'); if (c && ACT[c.dataset.act]) return ACT[c.dataset.act](c.dataset.id, c);
    const inp = e.target.closest('[data-img]'); if (!inp || !inp.files[0]) return;
    const which = inp.dataset.img; B.toast(t('Uploading…'));
    try { const data = await B.compress(inp.files[0], which === 'logo' ? 400 : 1400, 0.75); const r = await api('POST', 'img', { data }); await saveProfile({ [which]: r.id }, t('Photo saved')); }
    catch (er) { B.toast(er.code === 'limit_images' ? t('Photo limit reached on the free plan.') : B.errText(er.code ? er : { code: 'image' }), true); }
  });

  B.words(`
Your shop or menu online, orders on WhatsApp|متجرك أو قائمتك أونلاين، والطلبات على واتساب|Votre boutique ou menu en ligne, les commandes sur WhatsApp
Customers see your photos and prices, fill a cart and send you a clear order. No more “how much?” messages.|يرى العملاء صورك وأسعارك، ويملؤون السلة ويرسلون لك طلباً واضحاً. لا مزيد من رسائل «بكم؟».|Vos clients voient photos et prix, remplissent un panier et vous envoient une commande claire. Fini les « c'est combien ? ».
Photos, prices, sizes and extras|صور وأسعار وأحجام وإضافات|Photos, prix, tailles et suppléments
Pickup, delivery and table orders with QR codes|استلام وتوصيل وطلبات من الطاولة برموز QR|À emporter, livraison et commande à table par QR code
Mark items sold out in one tap|حدد المنتجات النافدة بلمسة واحدة|Marquez un article épuisé en un geste
Free for up to 15 products|مجاني حتى 15 منتجاً|Gratuit jusqu'à 15 produits
Create my shop|أنشئ متجري|Créer ma boutique
I already have a shop|لدي متجر بالفعل|J'ai déjà une boutique
What do you sell?|ماذا تبيع؟|Que vendez-vous ?
We will add a few example products. You can change everything later.|سنضيف بعض المنتجات كمثال. يمكنك تغيير كل شيء لاحقاً.|Nous ajoutons quelques produits d'exemple. Vous pourrez tout modifier.
About your shop|عن متجرك|Votre boutique
Shop name|اسم المتجر|Nom de la boutique
WhatsApp number for orders|رقم واتساب للطلبات|Numéro WhatsApp pour les commandes
Your first products|منتجاتك الأولى|Vos premiers produits
Change the names and prices. You can add photos, sizes and extras after.|غيّر الأسماء والأسعار. يمكنك إضافة الصور والأحجام والإضافات لاحقاً.|Modifiez noms et prix. Photos, tailles et suppléments ensuite.
Product|المنتج|Produit
Add a product|أضف منتجاً|Ajouter un produit
How customers get their order|كيف يستلم العملاء طلباتهم|Comment vos clients reçoivent leur commande
Customers collect from you|يستلم العملاء منك|Le client vient chercher
You or a driver bring it to them|أنت أو سائق توصلها إليهم|Vous ou un livreur l'apportez
Table QR codes for cafés and restaurants|رموز QR للطاولات في المقاهي والمطاعم|QR codes de table pour cafés et restaurants
Delivery fee|رسوم التوصيل|Frais de livraison
Minimum order|الحد الأدنى للطلب|Commande minimum
Publish my shop|انشر متجري|Publier ma boutique
Add at least one product.|أضف منتجاً واحداً على الأقل.|Ajoutez au moins un produit.
Choose at least one way to get the order.|اختر طريقة واحدة على الأقل لاستلام الطلب.|Choisissez au moins un mode de retrait.
Orders|الطلبات|Commandes
Products|المنتجات|Produits
Share|مشاركة|Partager
Souq Link · shop|سوق لينك · متجر|Souq Link · boutique
Orders on WhatsApp|طلبات عبر واتساب|Commandes sur WhatsApp
View shop|عرض المتجر|Voir la boutique
New order {0}|طلب جديد {0}|Nouvelle commande {0}
Preparing|قيد التحضير|En préparation
Ready|جاهز|Prête
Shop is closed|المتجر مغلق|Boutique fermée
Taking orders|نستقبل الطلبات|Commandes ouvertes
Customers can browse but not order.|يمكن للعملاء التصفح دون الطلب.|Les clients peuvent parcourir sans commander.
Turn off when you are busy or closed.|أوقفه عندما تكون مشغولاً أو مغلقاً.|Désactivez quand vous êtes débordé ou fermé.
Orders today|طلبات اليوم|Commandes du jour
Sales today|مبيعات اليوم|Ventes du jour
Open orders|طلبات مفتوحة|Commandes en cours
Sound for new orders|صوت للطلبات الجديدة|Son pour les nouvelles commandes
In progress|قيد التنفيذ|En cours
New|جديد|Nouveau
Past|السابقة|Passées
Cancelled|ملغى|Annulée
No new orders|لا طلبات جديدة|Aucune nouvelle commande
Nothing in progress|لا شيء قيد التنفيذ|Rien en cours
No past orders yet|لا طلبات سابقة بعد|Aucune commande passée
Share your link to get your first order.|شارك رابطك لتحصل على أول طلب.|Partagez votre lien pour recevoir votre première commande.
Share my shop|شارك متجري|Partager ma boutique
Export orders (CSV)|تصدير الطلبات (CSV)|Exporter les commandes (CSV)
Accept|قبول|Accepter
Out for delivery|خرج للتوصيل|En livraison
Delivered|تم التوصيل|Livrée
Collected|تم الاستلام|Récupérée
Reopen|إعادة فتح|Rouvrir
Accept order {0}|قبول الطلب {0}|Accepter la commande {0}
About how long until it reaches the customer?|كم من الوقت تقريباً حتى يصل إلى العميل؟|Dans combien de temps chez le client ?
About how long until it is ready?|كم من الوقت تقريباً حتى يجهز؟|Dans combien de temps prête ?
Skip|تخطَّ|Passer
WhatsApp opens with the message ready. Just press send.|يُفتح واتساب والرسالة جاهزة. فقط اضغط إرسال.|WhatsApp s'ouvre avec le message prêt. Appuyez sur envoyer.
Categories|الفئات|Catégories
{0} of {1} products|{0} من {1} منتجاً|{0} produits sur {1}
Need more? Go Pro|تحتاج المزيد؟ اشترك في Pro|Besoin de plus ? Passez à Pro
{0} options|{0} خيارات|{0} options
In stock|متوفر|En stock
Sold out|نفدت الكمية|Épuisé
No products yet|لا منتجات بعد|Aucun produit
Add your first product|أضف منتجك الأول|Ajoutez votre premier produit
Other|أخرى|Autres
Add more products|أضف المزيد من المنتجات|Ajouter plus de produits
e.g. Size|مثال: الحجم|ex. Taille
Customer must choose|يجب على العميل الاختيار|Choix obligatoire
Can pick several|يمكن اختيار أكثر من واحد|Plusieurs choix possibles
Choices, one per line. Add any extra price after an = sign.|الخيارات، كل خيار في سطر. أضف السعر الإضافي بعد علامة =.|Choix, un par ligne. Ajoutez le supplément après un signe =.
Edit product|تعديل المنتج|Modifier le produit
New product|منتج جديد|Nouveau produit
Photo|الصورة|Photo
A clear photo sells more. Square works best.|الصورة الواضحة تبيع أكثر. الصورة المربعة هي الأفضل.|Une photo nette vend mieux. Le format carré est idéal.
Remove photo|إزالة الصورة|Retirer la photo
Description (optional)|الوصف (اختياري)|Description (facultatif)
Old price (optional)|السعر القديم (اختياري)|Ancien prix (facultatif)
Category|الفئة|Catégorie
No category|بدون فئة|Sans catégorie
New category|فئة جديدة|Nouvelle catégorie
Label (optional)|شارة (اختياري)|Étiquette (facultatif)
e.g. New, Bestseller|مثال: جديد، الأكثر مبيعاً|ex. Nouveau, Best-seller
Options|الخيارات|Options
Size, extras…|الحجم، الإضافات…|Taille, suppléments…
Sold out for now|نفدت حالياً|Épuisé pour le moment
Name of the new category|اسم الفئة الجديدة|Nom de la nouvelle catégorie
Each option needs a name and at least one choice.|كل خيار يحتاج إلى اسم واختيار واحد على الأقل.|Chaque option doit avoir un nom et au moins un choix.
Delete this product?|حذف هذا المنتج؟|Supprimer ce produit ?
They appear as tabs on your shop, in this order.|تظهر كتبويبات في متجرك بهذا الترتيب.|Elles apparaissent en onglets dans votre boutique, dans cet ordre.
Add a category|أضف فئة|Ajouter une catégorie
Category limit reached.|وصلت إلى حد الفئات.|Limite de catégories atteinte.
Share your shop|شارك متجرك|Partagez votre boutique
Order from {0} here: {1}|اطلب من {0} من هنا: {1}|Commandez chez {0} ici : {1}
Order from {0} here:|اطلب من {0} من هنا:|Commandez chez {0} ici :
Open my shop|افتح متجري|Ouvrir ma boutique
Ideas that bring orders|أفكار تجلب الطلبات|Idées pour recevoir des commandes
Add the link to your Instagram bio and story highlights.|أضف الرابط إلى نبذة إنستغرام وقصصك المميزة.|Ajoutez le lien à votre bio Instagram et à vos stories à la une.
Reply to “price?” comments with the link.|ردّ على تعليقات «السعر؟» بالرابط.|Répondez aux commentaires « prix ? » avec le lien.
Print the QR poster for your counter or delivery bags.|اطبع ملصق QR للكاونتر أو أكياس التوصيل.|Imprimez l'affiche QR pour le comptoir ou les sacs de livraison.
Put a label like “New” on this week’s product.|ضع شارة مثل «جديد» على منتج هذا الأسبوع.|Mettez une étiquette « Nouveau » sur le produit de la semaine.
Print a poster|اطبع ملصقاً|Imprimer une affiche
Table QR codes|رموز QR للطاولات|QR codes de table
Each code opens your menu with the table number filled in.|كل رمز يفتح قائمتك مع رقم الطاولة.|Chaque code ouvre votre menu avec le numéro de table.
Number of tables|عدد الطاولات|Nombre de tables
Print table codes|اطبع رموز الطاولات|Imprimer les codes de table
Scan to order from your table|امسح للطلب من طاولتك|Scannez pour commander depuis votre table
Shop profile|ملف المتجر|Profil de la boutique
Change logo|تغيير الشعار|Changer le logo
Add logo|أضف شعاراً|Ajouter un logo
Change cover photo|تغيير صورة الغلاف|Changer la photo de couverture
Add cover photo|أضف صورة غلاف|Ajouter une photo de couverture
Type of shop|نوع المتجر|Type de boutique
Layout|الشكل|Présentation
Photo grid (shops)|شبكة صور (متاجر)|Grille de photos (boutiques)
Menu list (food)|قائمة طعام|Liste menu (restauration)
Pickup address (sent when an order is ready)|عنوان الاستلام (يُرسل عند جاهزية الطلب)|Adresse de retrait (envoyée quand c'est prêt)
Note shown on your shop (optional)|ملاحظة تظهر في متجرك (اختياري)|Note affichée dans votre boutique (facultatif)
Ordering|الطلب|Commandes
Areas you deliver to (optional)|المناطق التي توصل إليها (اختياري)|Zones de livraison (facultatif)
Usual preparation time (min)|مدة التحضير المعتادة (دقيقة)|Temps de préparation habituel (min)
Payment link (optional)|رابط الدفع (اختياري)|Lien de paiement (facultatif)
Delete my shop|احذف متجري|Supprimer ma boutique
Souq Link Pro|سوق لينك Pro|Souq Link Pro
For shops that sell every day.|للمتاجر التي تبيع كل يوم.|Pour les boutiques qui vendent tous les jours.
Up to 400 products with photos|حتى 400 منتج مع الصور|Jusqu'à 400 produits avec photos
No "Made with Souq Link" badge|بدون شارة «صُنع باستخدام سوق لينك»|Sans le badge « Fait avec Souq Link »
Order history export (CSV)|تصدير سجل الطلبات (CSV)|Export de l'historique (CSV)
Up to 40 categories|حتى 40 فئة|Jusqu'à 40 catégories
Your shop is live|متجرك أصبح متاحاً|Votre boutique est en ligne
My Souq Link owner link (keep it private): {0}|رابط المالك في سوق لينك (احتفظ به سراً): {0}|Mon lien propriétaire Souq Link (à garder secret) : {0}
Next: add photos|التالي: أضف الصور|Ensuite : ajoutez des photos
Open my shop on this device|افتح متجري على هذا الجهاز|Ouvrir ma boutique sur cet appareil
Decline order {0}?|رفض الطلب {0}؟|Refuser la commande {0} ?
Cancel order {0}?|إلغاء الطلب {0}؟|Annuler la commande {0} ?
Cancel order|إلغاء الطلب|Annuler la commande
Back in stock|عاد متوفراً|De nouveau en stock
Marked sold out|تم تحديده كنافد|Marqué épuisé
Delete your shop?|حذف متجرك؟|Supprimer votre boutique ?
Your link stops working and all orders are deleted. This cannot be undone.|سيتوقف رابطك عن العمل وستُحذف كل الطلبات. لا يمكن التراجع.|Votre lien cessera de fonctionner et toutes les commandes seront supprimées. Action irréversible.
Order online|اطلب أونلاين|Commander en ligne
`);

  if (acct) boot(); else render();
})();
