/* Auress Labs prototype kit: i18n, storage, sheets, toasts and the Pro paywall.
   Payments: Stripe Payment Links (no monthly fee, test mode first). No secret keys
   live in this file or anywhere in the browser. See ../PAYMENTS.md. */
(function(){
  const K = window.KIT = {};
  const $ = K.$ = (s, r = document) => r.querySelector(s);
  K.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // ---- storage (every read/write guarded: private mode can throw) ----
  K.get = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
  K.set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  K.uid = () => Math.random().toString(36).slice(2, 9);
  // ---- i18n: rows "en|fr|es|ar" ----
  const LANGS = ['en','fr','es','ar'];
  const dict = {};
  K.addWords = rows => rows.trim().split('\n').forEach(r => { const p = r.split('|'); if (p.length === 4) dict[p[0].trim()] = p.map(x => x.trim()); });
  K.lang = K.get('auress.lang', (navigator.language || 'en').slice(0, 2));
  try { const q = new URLSearchParams(location.search).get('lang'); if (LANGS.includes(q)) K.lang = q; } catch {} // a link with ?lang=ar opens in Arabic
  if (!LANGS.includes(K.lang)) K.lang = 'en';
  K.loc = () => K.lang === 'ar' ? 'ar-u-nu-latn' : K.lang; // dates and amounts: western digits in Arabic, the same on every phone
  K.t = (s, ...a) => { const row = dict[s]; let out = row ? (row[LANGS.indexOf(K.lang)] || s) : s; a.forEach((v, i) => out = out.replace('{' + i + '}', v)); return out; };
  K.applyLang = () => { document.documentElement.lang = K.lang; document.documentElement.dir = K.lang === 'ar' ? 'rtl' : 'ltr'; };
  K.setLang = l => { K.lang = l; K.set('auress.lang', l); K.applyLang(); K.onLang && K.onLang(); };
  K.langSelect = () => `<select aria-label="Language" onchange="KIT.setLang(this.value)">${[['en','EN'],['fr','FR'],['es','ES'],['ar','عربي']].map(([v,l]) => `<option value="${v}" ${v===K.lang?'selected':''}>${l}</option>`).join('')}</select>`;
  // ---- money: integer cents only ----
  K.money = (cents, cur) => { try { return new Intl.NumberFormat(K.loc(), { style: 'currency', currency: cur }).format(cents / 100); } catch { return (cents / 100).toFixed(2) + ' ' + cur; } };
  // ---- UI bits ----
  K.toast = msg => { const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role','status'); d.textContent = msg; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); };
  K.sheet = html => { K.close(); const bg = document.createElement('div'); bg.className = 'sheet-bg'; bg.id = 'sheet'; bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`; bg.addEventListener('click', e => { if (e.target === bg) K.close(); }); document.body.appendChild(bg); };
  K.close = () => { const s = $('#sheet'); if (s) s.remove(); };
  K.addWords(`
Pro|Pro|Pro|برو
Unlock Pro|Débloquer Pro|Desbloquear Pro|افتح برو
Not now|Plus tard|Ahora no|ليس الآن
Pay securely with Stripe|Payer en sécurité avec Stripe|Paga de forma segura con Stripe|ادفع بأمان عبر Stripe
Test mode: no card is charged.|Mode test : aucune carte n'est débitée.|Modo de prueba: no se cobra ninguna tarjeta.|وضع الاختبار: لا يتم خصم أي بطاقة.
Payments are not switched on yet. Unlock Pro for this demo?|Les paiements ne sont pas encore activés. Débloquer Pro pour cette démo ?|Los pagos aún no están activos. ¿Desbloquear Pro para esta demo?|المدفوعات غير مفعّلة بعد. فتح برو لهذا العرض التجريبي؟
Unlock for the demo|Débloquer pour la démo|Desbloquear para la demo|افتح للعرض التجريبي
Pro unlocked. Thank you!|Pro débloqué. Merci !|Pro desbloqueado. ¡Gracias!|تم فتح برو. شكراً!
Checking your payment…|Vérification du paiement…|Comprobando tu pago…|جارٍ التحقق من الدفع…
We could not confirm that payment.|Nous n'avons pas pu confirmer ce paiement.|No pudimos confirmar ese pago.|تعذّر تأكيد هذه الدفعة.
Cancel anytime.|Résiliable à tout moment.|Cancela cuando quieras.|يمكنك الإلغاء في أي وقت.
Back|Retour|Atrás|رجوع
Save|Enregistrer|Guardar|حفظ
Delete|Supprimer|Eliminar|حذف
Share on WhatsApp|Partager sur WhatsApp|Compartir en WhatsApp|شارك على واتساب
Copied|Copié|Copiado|تم النسخ
A product of Auress Labs|Un produit Auress Labs|Un producto de Auress Labs|من منتجات Auress Labs
`);
  // ---- Pro entitlement ----
  // cfg = window.PAY = { app, plan:{name, price, cents, currency, interval}, paymentLink:'', verifyUrl:'' }
  const cfg = () => window.PAY || {};
  const key = () => 'auress.pro.' + (cfg().app || 'app');
  K.isPro = () => { const p = K.get(key(), null); return !!(p && (!p.until || p.until > Date.now())); };
  K.grantPro = (src, days) => { K.set(key(), { src, at: Date.now(), until: days ? Date.now() + days * 864e5 : 0 }); };
  // Call before any Pro-only action: KIT.needPro('why', () => doIt())
  K.needPro = (why, then) => {
    if (K.isPro()) return then && then();
    K._then = then;
    const c = cfg(), p = c.plan || {};
    const live = !!c.paymentLink;
    K.sheet(`<span class="chip pro">★ ${K.t('Pro')}</span>
      <h3>${K.esc(p.name || K.t('Unlock Pro'))}</h3>
      <p class="mute">${K.esc(why || '')}</p>
      <ul>${(p.perks || []).map(x => `<li>${K.esc(K.t(x))}</li>`).join('')}</ul>
      <p><span class="big" style="font-size:30px">${K.esc(p.price || '')}</span> <span class="mute">${K.esc(p.interval ? K.t(p.interval) : '')}</span></p>
      ${live
        ? `<a class="btn p w" id="payGo" href="${K.esc(K.linkWithRef(c.paymentLink))}">${K.t('Pay securely with Stripe')}</a>
           <p class="small mute">${c.testMode ? K.t('Test mode: no card is charged.') + ' ' : ''}${p.interval ? K.t('Cancel anytime.') : ''}</p>`
        : `<p class="small mute">${K.t('Payments are not switched on yet. Unlock Pro for this demo?')}</p>
           <button class="btn p w" id="payDemo">${K.t('Unlock for the demo')}</button>`}
      <button class="btn w" style="margin-top:10px" onclick="KIT.close()">${K.t('Not now')}</button>`);
    const d = $('#payDemo'); if (d) d.onclick = () => { K.grantPro('demo', 7); K.close(); K.toast(K.t('Pro unlocked. Thank you!')); K._then && K._then(); };
    const g = $('#payGo'); if (g) g.onclick = () => K.set('auress.pendingPay', { app: c.app, at: Date.now() });
  };
  // Payment Link carries our app id so the webhook / verify call knows the product
  K.linkWithRef = url => url + (url.includes('?') ? '&' : '?') + 'client_reference_id=' + encodeURIComponent((cfg().app || 'app') + '-' + K.deviceId());
  K.deviceId = () => { let d = K.get('auress.device', null); if (!d) { d = K.uid() + K.uid(); K.set('auress.device', d); } return d; };
  // On return from Stripe (?session_id=cs_...), ask our server to confirm it. Never trust the URL alone.
  K.handleReturn = async () => {
    const u = new URL(location.href), sid = u.searchParams.get('session_id');
    if (!sid) return;
    u.searchParams.delete('session_id'); history.replaceState(null, '', u.pathname + u.search + u.hash);
    const c = cfg();
    if (!c.verifyUrl) return;
    K.toast(K.t('Checking your payment…'));
    try {
      const r = await fetch(c.verifyUrl + '?session_id=' + encodeURIComponent(sid) + '&app=' + encodeURIComponent(c.app));
      const j = await r.json();
      if (j.paid) { K.grantPro('stripe', j.days || 0); K.set('auress.pro.session.' + c.app, sid); K.toast(K.t('Pro unlocked. Thank you!')); K.onLang && K.onLang(); }
      else K.toast(K.t('We could not confirm that payment.'));
    } catch { K.toast(K.t('We could not confirm that payment.')); }
  };
  K.wa = text => 'https://wa.me/?text=' + encodeURIComponent(text);
  K.applyLang();
  addEventListener('DOMContentLoaded', () => K.handleReturn());
})();
