/* Demo businesses (/b/demo-salon and /s/demo-shop): the Worker marks their profile demo: true and gives them no phone.
   This adds a "Demo" banner above the page and, instead of opening WhatsApp, explains what a real page would do.
   Loaded only by the public booking and shop pages; does nothing for a real business. */
(function () {
  'use strict';
  if (!window.B) return;
  const B = window.B, t = B.t, esc = B.esc;
  B.words(`
Demo|تجريبي|Démo
A made-up business, to try {0}. Nothing you send here is saved or reaches anyone.|نشاط وهمي لتجربة {0}. لا يُحفظ أي شيء ترسله هنا، ولا يصل إلى أحد.|Un commerce fictif, pour essayer {0}. Rien de ce que vous envoyez ici n'est enregistré ni transmis.
Get a page like this|احصل على صفحة مثل هذه|Obtenir une page comme celle-ci
This is a demo|هذه نسخة تجريبية|Ceci est une démo
On a real page, this button opens WhatsApp with the message ready, sent to the business's own number.|في الصفحة الحقيقية، يفتح هذا الزر واتساب والرسالة جاهزة، إلى رقم النشاط نفسه.|Sur une vraie page, ce bouton ouvre WhatsApp avec le message prêt, vers le numéro du commerce.
Close|إغلاق|Fermer
`);
  let on = false;
  const svc = () => '/services/' + (B.lang !== 'en' ? '?lang=' + B.lang : '');
  B.demo = (p) => {
    if (!p || !p.demo) return;
    let bar = document.getElementById('demoBar');
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'demoBar'; bar.setAttribute('role', 'note');
      bar.style.cssText = 'position:relative;z-index:40;background:#1F2937;color:#fff;padding:10px 16px;font-size:14px;line-height:1.45';
      document.body.prepend(bar);
    }
    const app = p.kind === 'souq' ? 'Souq Link' : 'Mawid';
    bar.innerHTML = '<div style="max-width:720px;margin:0 auto;display:flex;flex-wrap:wrap;gap:4px 12px;align-items:center"><b style="background:#FBBF24;color:#1F2937;border-radius:99px;padding:2px 10px">' + esc(t('Demo')) + '</b><span style="flex:1;min-width:200px">' + esc(t('A made-up business, to try {0}. Nothing you send here is saved or reaches anyone.', app)) + '</span><a href="' + esc(svc()) + '" style="color:#fff;font-weight:700;display:inline-flex;align-items:center;min-height:48px;text-underline-offset:3px">' + esc(t('Get a page like this')) + ' →</a></div>';
    if (on) return; on = true;
    // WhatsApp buttons (a wa.me link with no number on a demo): explain instead of opening WhatsApp
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[href^="https://wa.me/"]'); if (!a) return;
      e.preventDefault(); e.stopPropagation();
      const s = B.sheet('<h2>' + esc(t('This is a demo')) + '</h2><p class="mute">' + esc(t('On a real page, this button opens WhatsApp with the message ready, sent to the business\'s own number.')) + '</p><div class="btns"><button class="btn" type="button" data-x>' + esc(t('Close')) + '</button><a class="btn p" href="' + esc(svc()) + '">' + esc(t('Get a page like this')) + '</a></div>');
      s.setAttribute('aria-label', t('This is a demo'));
      s.querySelector('[data-x]').onclick = () => { B.close(); a.focus(); };
      setTimeout(() => s.querySelector('[data-x]').focus(), 30);
    }, true);
  };
})();
