/* Souq Link public shop: auresslabs.com/s/<slug>  (?table=5 for restaurant tables) */
(function () {
  'use strict';
  const { $, $$, esc, t } = B;
  const slug = (location.pathname.split('/')[2] || '').toLowerCase();
  const table = (new URLSearchParams(location.search).get('table') || '').slice(0, 10);
  const pg = $('#pg'); const bar = $('#bar');
  const CART = 'souq.cart.' + slug;
  let p = null; let cart = B.get(CART, []); let cat = ''; let done = null; let sending = false;
  const me = B.get('souq.me', { name: '', phone: '', address: '' });

  B.words(`
Order online|اطلب أونلاين|Commander en ligne
All|الكل|Tout
Sold out|نفدت الكمية|Épuisé
Add to cart|أضف إلى السلة|Ajouter au panier
View cart|عرض السلة|Voir le panier
Your order|طلبك|Votre commande
Your cart is empty|سلتك فارغة|Votre panier est vide
Choose one|اختر واحداً|Choisissez-en un
Optional|اختياري|Facultatif
Required|مطلوب|Obligatoire
Please choose: {0}|يرجى اختيار: {0}|Veuillez choisir : {0}
Anything to add? (optional)|هل تريد إضافة شيء؟ (اختياري)|Une précision ? (facultatif)
How do you want it?|كيف تريد استلامه؟|Comment le recevoir ?
Delivery address|عنوان التوصيل|Adresse de livraison
Area, street, building and a landmark|المنطقة والشارع والمبنى وعلامة مميزة|Quartier, rue, immeuble et un repère
Table number|رقم الطاولة|Numéro de table
We deliver to: {0}|نوصّل إلى: {0}|Nous livrons à : {0}
Subtotal|المجموع الفرعي|Sous-total
Delivery fee|رسوم التوصيل|Frais de livraison
Total|المجموع|Total
Minimum order {0}|الحد الأدنى للطلب {0}|Commande minimum {0}
Add {0} more to order.|أضف {0} لإتمام الطلب.|Ajoutez {0} pour commander.
Your name|اسمك|Votre nom
WhatsApp number|رقم واتساب|Numéro WhatsApp
Note for the shop (optional)|ملاحظة للمتجر (اختياري)|Note pour la boutique (facultatif)
Send order|أرسل الطلب|Envoyer la commande
Sending…|جارٍ الإرسال…|Envoi…
Order sent|تم إرسال الطلب|Commande envoyée
{0} will reply on WhatsApp.|سيرد {0} على واتساب.|{0} vous répondra sur WhatsApp.
Send it on WhatsApp too|أرسله على واتساب أيضاً|L'envoyer aussi sur WhatsApp
Gets you a faster answer.|للحصول على رد أسرع.|Pour une réponse plus rapide.
Pay now|ادفع الآن|Payer maintenant
Order something else|اطلب شيئاً آخر|Commander autre chose
This shop does not exist.|هذا المتجر غير موجود.|Cette boutique n'existe pas.
Check the link, or create your own shop with Souq Link.|تحقق من الرابط، أو أنشئ متجرك مع سوق لينك.|Vérifiez le lien, ou créez votre boutique avec Souq Link.
Create a shop|أنشئ متجراً|Créer une boutique
Chat on WhatsApp|تواصل عبر واتساب|Discuter sur WhatsApp
Not taking orders right now|لا نستقبل طلبات حالياً|Commandes fermées pour le moment
You can still browse, or message us on WhatsApp.|يمكنك التصفح، أو مراسلتنا على واتساب.|Vous pouvez parcourir, ou nous écrire sur WhatsApp.
Delivery {0}|توصيل {0}|Livraison {0}
Free delivery|توصيل مجاني|Livraison gratuite
Pickup|استلام|À emporter
Dine in|في المطعم|Sur place
Delivery|توصيل|Livraison
Your details are shared only with {0}.|تُشارك بياناتك مع {0} فقط.|Vos coordonnées sont partagées uniquement avec {0}.
Please add your delivery address.|يرجى إضافة عنوان التوصيل.|Ajoutez votre adresse de livraison.
The shop is closed right now.|المتجر مغلق حالياً.|La boutique est fermée pour le moment.
The order is below the minimum.|الطلب أقل من الحد الأدنى.|La commande est sous le minimum.
Some items are no longer available. Please check your cart.|بعض المنتجات لم تعد متوفرة. يرجى مراجعة سلتك.|Certains articles ne sont plus disponibles. Vérifiez votre panier.
Map|الخريطة|Plan
Hello {0}|مرحباً {0}|Bonjour {0}
Try again|حاول مرة أخرى|Réessayer
Remove|إزالة|Retirer
Search|بحث|Rechercher
No results|لا نتائج|Aucun résultat
`);

  const load = async () => {
    try { p = await B.api('GET', 'p/' + slug); }
    catch (e) { p = null; if (e.status === 404) return notFound(); pg.innerHTML = '<div class="empty" style="padding-top:80px"><div class="e">📶</div><h3>' + esc(B.errText(e)) + '</h3><button class="btn p" onclick="location.reload()">' + esc(t('Try again')) + '</button></div>'; return; }
    if (p.kind !== 'souq') return notFound();
    if (!B.get('auress.biz.lang', null) && !new URLSearchParams(location.search).get('lang') && p.lang !== B.lang) B.setLang(p.lang, true);
    document.documentElement.style.setProperty('--acc', p.color); $('meta[name=theme-color]').content = p.color;
    document.title = p.name + ' · ' + t('Order online');
    cart = cart.filter((l) => p.items.some((it) => it.id === l.id && !it.out)); save();
    render();
  };
  const notFound = () => { pg.innerHTML = '<div class="empty" style="padding-top:90px"><div class="e">🛍️</div><h3>' + esc(t('This shop does not exist.')) + '</h3><p>' + esc(t('Check the link, or create your own shop with Souq Link.')) + '</p><a class="btn p" href="/solutions/business/souq-link/">' + esc(t('Create a shop')) + '</a></div>'; };
  B.onLang = () => { if (p) { render(); if ($('#sheet')) B.close(); } else notFound(); };
  const save = () => B.set(CART, cart);
  const item = (id) => p.items.find((x) => x.id === id);
  const lineTotal = (l) => { const it = item(l.id); return it ? S.unit(it, l.picks) * l.qty : 0; };
  const sub = () => cart.reduce((s, l) => s + lineTotal(l), 0);
  const count = () => cart.reduce((s, l) => s + l.qty, 0);
  const m = (c) => B.money(c, p.currency);
  const img = (id) => B.imgUrl(slug, id);
  const emo = () => S.typeOf(p.type)[1];

  function render() {
    if (p.demo && B.demo) B.demo(p); // demo business: banner, no WhatsApp
    if (done) return renderDone();
    const ty = S.typeOf(p.type); const food = p.mode === 'food';
    document.body.classList.toggle('food', food);
    const cats = p.cats.filter((c) => p.items.some((it) => it.cat === c));
    const loose = p.items.filter((it) => !cats.includes(it.cat));
    let h = '<div class="cover"' + (p.cover ? ' style="background-image:url(' + img(p.cover) + ')"' : '') + '><div class="lg">' + B.langSelect() + '</div></div>' +
      '<div class="head"><div class="logo">' + (p.logo ? '<img src="' + img(p.logo) + '" alt="">' : ty[1]) + '</div><div class="grow" style="padding-bottom:4px">' + (table ? '<span class="chip acc">🍽 ' + esc(t('Table {0}', table)) + '</span>' : '') + '</div></div>' +
      '<h1 style="margin-top:12px">' + esc(p.name) + '</h1><div class="mute" style="margin-top:4px">' + esc(t(ty[2])) + (p.city ? ' · ' + esc(p.city) : '') + '</div>' + (p.tagline ? '<p style="margin:8px 0 0">' + esc(p.tagline) + '</p>' : '') +
      '<div class="row wrap" style="margin-top:12px;gap:6px">' + (p.pickup ? '<span class="chip">🛍 ' + esc(t('Pickup')) + '</span>' : '') + (p.delivery ? '<span class="chip">🛵 ' + esc(p.fee ? t('Delivery {0}', m(p.fee)) : t('Free delivery')) + '</span>' : '') + (p.dineIn ? '<span class="chip">🍽 ' + esc(t('Dine in')) + '</span>' : '') + (p.min ? '<span class="chip">' + esc(t('Minimum order {0}', m(p.min))) + '</span>' : '') + '</div>' +
      '<div class="row wrap" style="margin-top:12px;gap:8px"><a class="btn sm wa" href="' + B.wa(p.phone, t('Hello {0}', p.name)) + '" target="_blank" rel="noopener">' + B.icon('wa') + esc(t('Chat on WhatsApp')) + '</a>' + (p.maps ? '<a class="btn sm" href="' + esc(p.maps) + '" target="_blank" rel="noopener">' + B.icon('pin') + esc(t('Map')) + '</a>' : '') + (p.instagram ? '<a class="btn sm" href="https://instagram.com/' + esc(p.instagram) + '" target="_blank" rel="noopener">@' + esc(p.instagram) + '</a>' : '') + '</div>' + B.ctBadge(p) +
      (p.closed ? '<div class="banner" style="margin-top:16px"><span>⏸</span><div><b>' + esc(t('Not taking orders right now')) + '</b><div class="small mute">' + esc(t('You can still browse, or message us on WhatsApp.')) + '</div></div></div>' : '') +
      (p.note ? '<div class="banner" style="margin-top:12px"><span>ℹ️</span><div class="small">' + esc(p.note) + '</div></div>' : '');
    const groups = cats.map((c) => [c, p.items.filter((it) => it.cat === c)]).concat(loose.length ? [[cats.length ? t('More') : '', loose]] : []);
    if (groups.length > 1) h += '<div class="cats" id="cats"><button class="' + (!cat ? 'on' : '') + '" data-cat="">' + esc(t('All')) + '</button>' + groups.map(([c]) => '<button class="' + (cat === c ? 'on' : '') + '" data-cat="' + esc(c) + '">' + esc(t(c)) + '</button>').join('') + '</div>';
    else h += '<div style="height:18px"></div>';
    groups.filter(([c]) => !cat || c === cat).forEach(([c, xs]) => { if (c) h += '<h2 class="secT">' + esc(t(c)) + '</h2>'; h += '<div class="items">' + xs.map(card).join('') + '</div>'; });
    if (p.badge) h += '<div class="center" style="margin:38px 0 10px"><a class="badge-ad" href="/solutions/business/souq-link/?ref=' + esc(slug) + '">🛍️ ' + esc(t('Made with {0}', 'Souq Link')) + ' · Auress Labs</a></div>';
    pg.innerHTML = h; drawBar();
    $$('[data-cat]').forEach((b) => { b.onclick = () => { cat = b.dataset.cat; render(); const c = $('#cats'); if (c) scrollTo({ top: c.offsetTop - 4, behavior: (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth') }); }; });
    $$('[data-item]').forEach((b) => { b.onclick = () => openItem(b.dataset.item); });
    const on = $('#cats .on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  const card = (it) => '<button class="it' + (it.out ? ' out' : '') + '" data-item="' + it.id + '"' + (it.out ? ' disabled' : '') + '><div class="im">' + (it.img ? '<img src="' + img(it.img) + '" alt="" loading="lazy">' : emo()) + '</div>' + (p.mode !== 'food' ? tagH(it) : '') +
    '<span class="add" aria-hidden="true">' + B.icon('plus') + '</span><div class="bd">' + (p.mode === 'food' ? tagH(it) : '') + '<div class="nm">' + esc(t(it.name)) + '</div>' + (it.desc ? '<div class="ds">' + esc(it.desc) + '</div>' : '') + '<div class="pr">' + esc(it.price ? m(it.price) : t('Free')) + (it.was > it.price ? '<span class="was">' + esc(m(it.was)) + '</span>' : '') + '</div></div></button>';
  const tagH = (it) => (it.out ? '<span class="chip tag bad">' + esc(t('Sold out')) + '</span>' : it.tag ? '<span class="chip tag acc">' + esc(it.tag) + '</span>' : '');
  function drawBar() {
    const n = count();
    bar.innerHTML = n && !done ? '<button class="btn p" id="cartBtn"><span class="n">' + n + '</span><span>' + esc(t('View cart')) + '</span><span>' + esc(m(sub())) + '</span></button>' : '';
    const b = $('#cartBtn'); if (b) b.onclick = openCart;
  }

  function openItem(id) {
    const it = item(id); if (!it || it.out) return;
    const picks = (it.opts || []).map((o) => (o.req && !o.multi ? [0] : []));
    let qty = 1;
    const s = B.sheet((it.img ? '<div class="bigim"><img src="' + img(it.img) + '" alt=""></div>' : '') + '<h2>' + esc(t(it.name)) + '</h2>' + (it.desc ? '<p class="mute" style="margin:6px 0 0;white-space:pre-line">' + esc(it.desc) + '</p>' : '') +
      '<div class="b" style="font-size:18px;margin-top:8px">' + esc(m(it.price)) + (it.was > it.price ? ' <span class="was">' + esc(m(it.was)) + '</span>' : '') + '</div>' +
      (it.opts || []).map((o, oi) => '<div class="card" style="margin-top:14px;box-shadow:none;padding:10px 16px"><div class="row between" style="min-height:36px"><b>' + esc(t(o.name)) + '</b><span class="chip' + (o.req ? ' warn' : '') + '">' + esc(o.req ? t('Required') : t('Optional')) + '</span></div>' +
        o.ch.map((c, ci) => '<label class="opt"><input type="' + (o.multi ? 'checkbox' : 'radio') + '" name="o' + oi + '" value="' + ci + '"' + (picks[oi].includes(ci) ? ' checked' : '') + '><span class="grow">' + esc(t(c.n)) + '</span>' + (c.d ? '<span class="mute small">' + (c.d > 0 ? '+' : '−') + esc(m(Math.abs(c.d))) + '</span>' : '') + '</label>').join('') + '</div>').join('') +
      '<label class="f" style="margin-top:14px"><span>' + esc(t('Anything to add? (optional)')) + '</span><input class="in" id="iNote" maxlength="120"></label>' +
      '<div class="row" style="margin-top:6px;gap:12px"><div class="qty"><button data-q="-1" aria-label="-">−</button><b id="qn">1</b><button data-q="1" aria-label="+">+</button></div><button class="btn p grow" id="addGo"></button></div>');
    const upd = () => { $('#qn', s).textContent = qty; $('#addGo', s).textContent = t('Add to cart') + ' · ' + m(S.unit(it, picks) * qty); };
    $$('input[name^=o]', s).forEach((inp) => { inp.onchange = () => { const oi = +inp.name.slice(1); const o = it.opts[oi]; picks[oi] = $$('input[name=o' + oi + ']', s).filter((x) => x.checked).map((x) => +x.value).slice(0, o.multi ? 12 : 1); upd(); }; });
    $$('[data-q]', s).forEach((b) => { b.onclick = () => { qty = Math.max(1, Math.min(99, qty + +b.dataset.q)); upd(); }; });
    $('#addGo', s).onclick = () => {
      const miss = (it.opts || []).find((o, oi) => o.req && !picks[oi].length); if (miss) return B.toast(t('Please choose: {0}', t(miss.name)), true);
      const note = $('#iNote', s).value.trim(); const key = JSON.stringify([id, picks, note]);
      const ex = cart.find((l) => JSON.stringify([l.id, l.picks, l.note]) === key); if (ex) ex.qty = Math.min(99, ex.qty + qty); else cart.push({ id, qty, picks, note });
      save(); B.close(); drawBar(); B.toast('✓ ' + t(it.name));
    };
    upd();
  }

  function openCart() {
    if (!cart.length) { B.close(); drawBar(); return; }
    const hows = [['pickup', p.pickup, '🛍'], ['delivery', p.delivery, '🛵'], ['dinein', p.dineIn, '🍽']].filter((x) => x[1]);
    let how = B.get('souq.how', '') ; if (table && p.dineIn) how = 'dinein'; if (!hows.some((x) => x[0] === how)) how = (hows[0] || ['pickup'])[0];
    const cc = (B.CODES.find((c) => p.phone.startsWith(c[0])) || ['974'])[0];
    const s = B.sheet('<h2>' + esc(t('Your order')) + '</h2><div id="lines" style="margin-top:8px"></div>' +
      (hows.length > 1 ? '<div class="small b" style="margin:16px 0 8px">' + esc(t('How do you want it?')) + '</div><div class="seg" id="how">' + hows.map(([k, , e]) => '<button data-h="' + k + '">' + e + ' ' + esc(t(S.HOW[k])) + '</button>').join('') + '</div>' : '') +
      '<form id="co" onsubmit="return false" style="margin-top:14px"><div id="hx"></div><div class="grid g2 st"><label class="f"><span>' + esc(t('Your name')) + '</span><input class="in" name="name" autocomplete="name" value="' + esc(me.name) + '"></label><label class="f"><span>' + esc(t('WhatsApp number')) + '</span>' + B.phoneInput('phone', me.phone, cc) + '</label></div>' +
      '<label class="f"><span>' + esc(t('Note for the shop (optional)')) + '</span><input class="in" name="note" maxlength="200"></label></form><div id="tot"></div><p class="hint">🔒 ' + esc(t('Your details are shared only with {0}.', p.name)) + '</p><button class="btn p block" id="send" style="min-height:56px;margin-top:6px"></button>', { wide: true });
    const draw = () => {
      $('#lines', s).innerHTML = cart.map((l, i) => { const it = item(l.id); const pk = S.pickNames(it, l.picks); return '<div class="row" style="padding:10px 0;border-top:1px solid var(--line);align-items:center"><div class="thumb" style="width:52px;height:52px;font-size:22px">' + (it.img ? '<img src="' + img(it.img) + '" alt="">' : emo()) + '</div><div class="grow"><div class="b ell">' + esc(t(it.name)) + '</div>' + (pk.length ? '<div class="small mute ell">' + esc(pk.map(t).join(', ')) + '</div>' : '') + (l.note ? '<div class="small mute ell">💬 ' + esc(l.note) + '</div>' : '') + '<div class="small b">' + esc(m(lineTotal(l))) + '</div></div><div class="qty sm"><button data-l="' + i + '" data-d="-1" aria-label="-">' + (l.qty === 1 ? '×' : '−') + '</button><b>' + l.qty + '</b><button data-l="' + i + '" data-d="1" aria-label="+">+</button></div></div>'; }).join('');
      $$('#how button', s).forEach((b) => b.classList.toggle('on', b.dataset.h === how));
      const hx = $('#hx', s); const keepA = hx.querySelector('[name=address]'); const aVal = keepA ? keepA.value : me.address;
      hx.innerHTML = how === 'delivery' ? '<label class="f"><span>' + esc(t('Delivery address')) + '</span><textarea class="in" name="address" rows="2" maxlength="200" placeholder="' + esc(t('Area, street, building and a landmark')) + '">' + esc(aVal) + '</textarea>' + (p.areas ? '<small class="hint">' + esc(t('We deliver to: {0}', p.areas)) + '</small>' : '') + '</label>' : how === 'dinein' ? '<label class="f"><span>' + esc(t('Table number')) + '</span><input class="in" name="table" value="' + esc(table) + '" maxlength="10" inputmode="numeric"></label>' : '';
      const st = sub(); const fee = how === 'delivery' ? p.fee : 0; const short = p.min && st < p.min ? p.min - st : 0;
      $('#tot', s).innerHTML = '<div class="card" style="box-shadow:none;padding:12px 16px;margin-top:4px"><div class="row between"><span class="mute">' + esc(t('Subtotal')) + '</span><span>' + esc(m(st)) + '</span></div>' + (how === 'delivery' ? '<div class="row between"><span class="mute">' + esc(t('Delivery fee')) + '</span><span>' + esc(fee ? m(fee) : t('Free')) + '</span></div>' : '') + '<div class="row between" style="font-size:18px;margin-top:4px"><b>' + esc(t('Total')) + '</b><b>' + esc(m(st + fee)) + '</b></div></div>' + (short ? '<div class="banner" style="margin-top:10px"><span>ℹ️</span><div class="small">' + esc(t('Minimum order {0}', m(p.min))) + '. ' + esc(t('Add {0} more to order.', m(short))) + '</div></div>' : '');
      const sb = $('#send', s); sb.disabled = !!short || sending || p.closed; sb.innerHTML = p.closed ? esc(t('Not taking orders right now')) : sending ? esc(t('Sending…')) : B.icon('send') + esc(t('Send order')) + ' · ' + esc(m(st + fee));
      $$('[data-l]', s).forEach((b) => { b.onclick = () => { const l = cart[+b.dataset.l]; l.qty += +b.dataset.d; if (l.qty < 1) cart.splice(+b.dataset.l, 1); save(); drawBar(); if (!cart.length) { B.close(); return; } draw(); }; });
    };
    $$('#how button', s).forEach((b) => { b.onclick = () => { how = b.dataset.h; B.set('souq.how', how); draw(); }; });
    $('#send', s).onclick = async () => {
      const f = $('#co', s); const name = f.name.value.trim(); const phone = B.phoneFrom(f, 'phone'); const address = f.address ? f.address.value.trim() : ''; const tb = f.table ? f.table.value.trim() : '';
      if (name.length < 2 || phone.length < 8) return B.toast(t('Please add your name and WhatsApp number.'), true);
      if (how === 'delivery' && address.length < 3) return B.toast(t('Please add your delivery address.'), true);
      Object.assign(me, { name, phone }); if (address) me.address = address; B.set('souq.me', me);
      sending = true; draw();
      try {
        const body = { lines: cart.map((l) => ({ id: l.id, qty: l.qty, opts: l.picks, note: l.note })), how, address, table: tb, name, phone, note: f.note.value.trim() };
        const r = await B.api('POST', 'p/' + slug + '/req', body);
        done = { ref: r.ref, total: r.total, how, address, table: tb, name, note: body.note, fee: how === 'delivery' ? p.fee : 0, lines: cart.map((l) => { const it = item(l.id); return { qty: l.qty, name: t(it.name), picks: S.pickNames(it, l.picks).map(t), unit: S.unit(it, l.picks), note: l.note }; }) };
        cart = []; save(); sending = false; B.close(); render(); scrollTo(0, 0);
      } catch (e) {
        sending = false;
        const map = { closed: t('The shop is closed right now.'), min: t('The order is below the minimum.'), empty: t('Some items are no longer available. Please check your cart.'), address: t('Please add your delivery address.') };
        B.toast(map[e.code] || B.errText(e), true);
        if (e.code === 'empty' || e.code === 'closed') { try { p = await B.api('GET', 'p/' + slug); cart = cart.filter((l) => p.items.some((it) => it.id === l.id && !it.out)); save(); } catch (er) { /* keep */ } render(); B.close(); return; }
        draw();
      }
    };
    draw();
  }

  function renderDone() {
    const o = done; bar.innerHTML = '';
    pg.innerHTML = '<div class="cover" style="height:90px"><div class="lg">' + B.langSelect() + '</div></div><div class="done"><div class="big">✓</div><h1>' + esc(t('Order sent')) + '</h1><p class="mute" style="margin:6px 0 0">' + esc(t('{0} will reply on WhatsApp.', p.name)) + '</p></div>' +
      '<div class="card" style="max-width:560px;margin:0 auto"><div class="row between"><b>' + esc(t('Your order')) + '</b><span class="chip acc">' + esc(o.ref) + '</span></div>' + o.lines.map((l) => '<div class="row between small" style="margin-top:8px"><span>' + l.qty + ' × ' + esc(l.name) + (l.picks.length ? ' <span class="mute">(' + esc(l.picks.join(', ')) + ')</span>' : '') + '</span><span>' + esc(m(l.unit * l.qty)) + '</span></div>').join('') + (o.fee ? '<div class="row between small mute" style="margin-top:8px"><span>' + esc(t('Delivery fee')) + '</span><span>' + esc(m(o.fee)) + '</span></div>' : '') + '<div class="row between" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line)"><b>' + esc(t('Total')) + '</b><b>' + esc(m(o.total)) + '</b></div></div>' +
      '<div style="max-width:560px;margin:16px auto 0"><a class="btn wa block" style="min-height:56px" id="waGo" href="' + B.wa(p.phone, S.msg.order(p, o)) + '" target="_blank" rel="noopener">' + B.icon('wa') + esc(t('Send it on WhatsApp too')) + '</a><p class="hint center">' + esc(t('Gets you a faster answer.')) + '</p>' +
      (p.payLink ? '<a class="btn block" href="' + esc(p.payLink) + '" target="_blank" rel="noopener" style="margin-top:8px">' + B.icon('money') + esc(t('Pay now')) + '</a>' : '') +
      '<button class="btn ghost block" id="again" style="margin-top:10px">' + esc(t('Order something else')) + '</button></div>' +
      (p.badge ? '<div class="center" style="margin:34px 0 10px"><a class="badge-ad" href="/solutions/business/souq-link/?ref=' + esc(slug) + '">🛍️ ' + esc(t('Made with {0}', 'Souq Link')) + ' · Auress Labs</a></div>' : '');
    $('#again').onclick = () => { done = null; render(); scrollTo(0, 0); };
  }
  B.words(`
More|المزيد|Plus
Free|مجاني|Gratuit
`);
  load();
})();
