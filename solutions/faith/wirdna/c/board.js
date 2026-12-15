/* Wirdna read-only board: what an organiser shares with the group. The board is packed into the #fragment of the link, which
   browsers never send to a server, so this page has nothing to fetch and keeps nothing (only the language, if you pick one).
   It holds the circle's name, the organiser's line, the target date and first names. Each part opens on quran.com. */
(function () {
  'use strict';
  const t = B.t, esc = B.esc, $ = B.$;
  let R = null, err = '', ki = 0;
  const bdi = (s) => '<bdi>' + esc(s) + '</bdi>';
  function render() {
    B.applyLang(); $('#bname').textContent = t('Wirdna'); $('#bsub').textContent = t('Group khatma, shared out in a minute'); $('#skip').textContent = t('Skip to content');
    $('#langbox').innerHTML = WD.langSelect();
    const m = $('#main');
    if (!R) { document.title = t('Wirdna'); m.innerHTML = '<div class="wrapw"><div class="empty"><div class="e" aria-hidden="true">📖</div><h1 style="font-size:20px">' + esc(err || t('Opening the board…')) + '</h1>' + (err ? '<p class="small mute">' + esc(t('Ask the organiser to send the link again.')) + '</p>' : '') + '</div>' + foot() + '</div>'; return; }
    document.title = R.t + ' · ' + t('Wirdna');
    const k = R.k[ki], N = k.length, done = k.filter((x) => x[1]).length, taken = k.filter((x) => x[0] >= 0).length;
    let h = '<div class="wrapw"><h1 style="font-size:24px;margin:4px 0 0">' + bdi(R.t) + '</h1><p class="lead">' + esc([R.u ? WD.purposeName(R.u) : '', R.r > 1 ? t('Round {0}', R.r) : '', R.g ? t('Finish by {0}', WD.dateLong(R.g)) : ''].filter(Boolean).join(' · ')) + '</p>';
    if (R.d) h += '<p class="ded">' + bdi(R.d) + '</p>';
    if (R.k.length > 1) h += '<div class="tabs" role="group" aria-label="' + esc(t('Khatma')) + '">' + R.k.map((x, i) => '<button type="button" data-k="' + i + '" aria-pressed="' + (i === ki) + '">' + esc(t('Khatma {0}', i + 1)) + '</button>').join('') + '</div>';
    h += '<div class="prog">' + WD.ring(done, N) + '<div><b>' + esc(t('{0} of {1} read', done, N)) + '</b><span class="small mute">' + esc(t('{0} taken · {1} free', taken, N - taken)) + '</span></div></div>';
    h += '<p class="legend small" style="margin-top:14px"><span><i class="swatch free"></i>' + esc(t('free')) + '</span><span><i class="swatch taken"></i>' + esc(t('taken')) + '</span><span><i class="swatch done">✓</i>' + esc(t('read')) + '</span></p>';
    h += '<div class="tiles' + (R.s === 'hizb' ? ' h60' : '') + '">' + k.map((x, i) => { const p = i + 1, who = x[0] >= 0 ? R.m[x[0]] : '', st = x[1] ? 'done' : who ? 'taken' : 'free';
      return '<a class="tile ' + st + '" href="' + esc(WD.qurl(R.s, p)) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc(WD.partName(R.s, p) + ', ' + (who || t('free')) + (x[1] ? ', ' + t('read') : '') + '. ' + t('Opens quran.com')) + '"><b>' + p + '</b><span class="nm">' + (who ? bdi(who) : esc(t('free'))) + '</span>' + (x[1] ? '<span class="ck" aria-hidden="true">' + B.icon('check') + '</span>' : '') + '</a>'; }).join('') + '</div>';
    h += '<p class="small mute" style="margin:10px 0 0">' + esc(t('Tap a part to read it on quran.com.')) + '</p>';
    h += '<div class="card notice stale"><p class="small" style="margin:0">' + esc(R.at ? t('This is the board as the organiser sent it on {0}. To take a free part or say you have finished, reply to the organiser.', WD.dateLong(R.at)) : t('To take a free part or say you have finished, reply to the organiser.')) + '</p></div>';
    m.innerHTML = h + foot() + '</div>';
  }
  const foot = () => '<p class="foot"><a href="/solutions/faith/wirdna/?lang=' + B.lang + '">' + esc(t('Make your own circle with Wirdna')) + '</a> · <a href="/privacy/wirdna/?lang=' + B.lang + '">' + esc(t('Privacy')) + '</a></p>';
  async function load() {
    const s = (location.hash.match(/[#&]s=([01][A-Za-z0-9_-]+)/) || [])[1];
    R = null; err = '';
    if (!s) err = t('This link has no board in it.');
    else { try { R = await WD.decode(s); ki = 0; } catch (e) { err = e && e.message === 'old' ? t('This browser is too old to open the board. Try another browser.') : t('This link is not complete. It may have been cut when it was copied.'); } }
    render();
  }
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b && R) { ki = +b.dataset.k; render(); const x = $('[data-k="' + ki + '"]'); if (x) x.focus(); } });
  document.addEventListener('change', (e) => { if (e.target.id === 'lang') B.setLang(e.target.value); });
  B.onLang = () => { render(); const l = $('#lang'); if (l) l.focus(); };
  addEventListener('hashchange', load);
  B.words(`
Opening the board…|جارٍ فتح اللوحة…|Ouverture du tableau…
Ask the organiser to send the link again.|اطلب من المنظّم أن يرسل الرابط مرة أخرى.|Demandez à l’organisateur de renvoyer le lien.
Finish by {0}|الإتمام قبل {0}|Finir d’ici le {0}
Khatma|الختمة|Khatma
{0} taken · {1} free|محجوز: {0} · متاح: {1}|{0} prises · {1} libres
taken|محجوز|prise
read|قُرئ|lue
Opens quran.com|يفتح quran.com|Ouvre quran.com
Tap a part to read it on quran.com.|اضغط على جزء لتقرأه على quran.com.|Touchez une partie pour la lire sur quran.com.
This is the board as the organiser sent it on {0}. To take a free part or say you have finished, reply to the organiser.|هذه اللوحة كما أرسلها المنظّم يوم {0}. لتأخذ جزءاً متاحاً أو لتقول إنك أنهيت، ردّ على المنظّم.|Voici le tableau tel que l’organisateur l’a envoyé le {0}. Pour prendre une partie libre ou dire que vous avez fini, répondez à l’organisateur.
To take a free part or say you have finished, reply to the organiser.|لتأخذ جزءاً متاحاً أو لتقول إنك أنهيت، ردّ على المنظّم.|Pour prendre une partie libre ou dire que vous avez fini, répondez à l’organisateur.
Make your own circle with Wirdna|أنشئ مجموعتك مع وِردنا|Créez votre propre cercle avec Wirdna
Privacy|الخصوصية|Confidentialité
This link has no board in it.|هذا الرابط لا يحتوي على لوحة.|Ce lien ne contient pas de tableau.
This browser is too old to open the board. Try another browser.|هذا المتصفح قديم ولا يستطيع فتح اللوحة. جرّب متصفحاً آخر.|Ce navigateur est trop ancien pour ouvrir le tableau. Essayez-en un autre.
This link is not complete. It may have been cut when it was copied.|هذا الرابط غير مكتمل. ربما قُطع عند نسخه.|Ce lien est incomplet. Il a peut-être été coupé lors de la copie.
`);
  load();
})();
