/* Jawazi reader page: opened from a QR card. The passport is in the address after the #, which the phone never sends
   to any server. This page only reads it, checks it (jz.js unpack) and shows it. It stores nothing and sends nothing. */
(function () {
  'use strict';
  var JZ = window.JZ, esc = JZ.esc, root = document.documentElement;
  var MSG = {
    en: { none: 'This page shows a Jawazi passport from a QR card. There is no passport in this link.', bad: 'This link is damaged or is not a Jawazi passport. Ask the person or their family to show you their card.', long: 'This link is too long to be a Jawazi passport.', empty: 'This passport is empty.', what: 'Jawazi is an “about me” passport. The person or their family wrote it to help you communicate with them.', skip: 'Skip to content', app: 'Jawazi', make: 'Make your own passport' },
    ar: { none: 'تعرض هذه الصفحة جواز «جوازي» من بطاقة QR، ولا يوجد جواز في هذا الرابط.', bad: 'هذا الرابط تالف أو ليس جوازًا من «جوازي». اطلب من الشخص أو عائلته أن يُروك بطاقته.', long: 'هذا الرابط أطول من أن يكون جوازًا من «جوازي».', empty: 'هذا الجواز فارغ.', what: '«جوازي» جواز «عنّي». كتبه الشخص أو عائلته ليساعدك على التواصل معه.', skip: 'انتقل إلى المحتوى', app: 'جوازي', make: 'اصنع جوازك' },
    fr: { none: 'Cette page affiche un passeport Jawazi depuis une carte QR. Ce lien ne contient pas de passeport.', bad: 'Ce lien est abîmé ou n’est pas un passeport Jawazi. Demandez à la personne ou à sa famille de vous montrer sa carte.', long: 'Ce lien est trop long pour être un passeport Jawazi.', empty: 'Ce passeport est vide.', what: 'Jawazi est un passeport « à propos de moi ». La personne ou sa famille l’a écrit pour vous aider à communiquer avec elle.', skip: 'Aller au contenu', app: 'Jawazi', make: 'Créer votre passeport' }
  };
  var lang = (function () { var n = (navigator.language || 'en').slice(0, 2).toLowerCase(); return JZ.LANGS.indexOf(n) >= 0 ? n : 'en'; })();
  function render() {
    var r = JZ.unpack(location.hash), m = document.getElementById('main'), M = MSG[lang];
    root.lang = lang; root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.getElementById('skip').textContent = M.skip; document.getElementById('bname').textContent = M.app;
    document.querySelectorAll('#langs button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === lang); });
    if (r.p) {
      document.title = (r.p.name || '…') + ' · ' + JZ.W[lang].about;
      m.innerHTML = '<div class="big">' + JZ.card(r.p, lang, {}) + '</div><p class="small vwhat">' + esc(M.what) + '</p>';
    } else {
      document.title = JZ.W[lang].about + ' · ' + M.app;
      m.innerHTML = '<div class="card verr"><h1 id="h" tabindex="-1">' + esc(JZ.W[lang].about) + '</h1><p>' + esc(M[r.err] || M.bad) + '</p><p class="small">' + esc(M.what) + '</p><p><a class="btn" href="../">' + esc(M.make) + '</a></p></div>';
    }
  }
  document.getElementById('langs').innerHTML = [['ar', 'ع', 'العربية'], ['en', 'EN', 'English'], ['fr', 'FR', 'Français']].map(function (l) {
    return '<button type="button" data-v="' + l[0] + '" lang="' + l[0] + '" aria-label="' + l[2] + '" aria-pressed="false">' + l[1] + '</button>';
  }).join('');
  document.getElementById('langs').addEventListener('click', function (e) { var b = e.target.closest('button[data-v]'); if (!b) return; lang = b.dataset.v; render(); var f = document.querySelector('#langs button[data-v="' + lang + '"]'); f && f.focus(); });
  window.addEventListener('hashchange', render);
  render();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) navigator.serviceWorker.register('../sw.js').catch(function () {});
})();
