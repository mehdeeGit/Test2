/* Awraqi consulates: the Algerian embassies and consulates of the Gulf and France, each with the address and contact its
   own official site publishes, and its position from OpenStreetMap (ODbL). The map loads only when you ask for it: then
   your phone fetches map pictures from OpenStreetMap's servers. "Near me" sorts the list on the phone; your position is
   never sent anywhere. */
(function () {
  'use strict';
  const Aw = window.Aw, t = Aw.t, esc = Aw.esc, ic = Aw.ic, $ = Aw.$, $$ = Aw.$$, L = Aw.L, S = window.AwStore;
  const CN = { QA: ['قطر', 'Qatar', 'Qatar'], AE: ['الإمارات', 'Émirats', 'UAE'], SA: ['السعودية', 'Arabie saoudite', 'Saudi Arabia'], KW: ['الكويت', 'Koweït', 'Kuwait'], OM: ['عُمان', 'Oman', 'Oman'], BH: ['البحرين', 'Bahreïn', 'Bahrain'], FR: ['فرنسا', 'France', 'France'] };
  const cname = (c) => (CN[c] ? CN[c][{ ar: 0, fr: 1, en: 2 }[Aw.lang]] : c);
  const km = (a, b) => { const R = 6371, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r, x = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
  const pinSVG = (mine) => '<svg class="pinm" viewBox="0 0 34 44" aria-hidden="true"><path d="M17 43S2 29 2 17a15 15 0 0 1 30 0c0 12-15 26-15 26Z" fill="' + (mine ? '#C08A2E' : '#0F6B52') + '" stroke="#fff" stroke-width="2.5"/><circle cx="17" cy="17" r="6" fill="#fff"/></svg>';
  let map = null;

  Aw.views.map = async (main) => {
    const { missions } = await Aw.data();
    let cc = S.prefs().mapCC || 'all', here = null; const mine = () => S.prefs().mission;
    Aw.onLeave(() => { if (map) { map.remove(); map = null; } });
    const dirs = (m) => 'https://www.google.com/maps/dir/?api=1&destination=' + (m.lat ? m.lat + ',' + m.lon : encodeURIComponent(m.address));
    const card = (m) => { const kind = m.kind === 'embassy' ? t('Embassy of Algeria') : t('Consulate of Algeria'); const d = here && m.lat ? km(here, [m.lat, m.lon]) : null;
      return '<article class="card mcard' + (mine() === m.id ? ' mine' : '') + '" id="m-' + esc(m.id) + '"><div class="row nw"><span class="gico">' + ic(m.kind === 'embassy' ? 'globe' : 'pin') + '</span><div class="grow"><h3 style="margin:0">' + esc(L(m.city)) + '</h3><div class="mute small">' + esc(kind) + ' · ' + esc(cname(m.country)) + (d != null ? ' · ' + esc(t('{0} km', Math.round(d).toLocaleString(Aw.loc()))) : '') + '</div></div>' + (mine() === m.id ? '<span class="chip sand">' + ic('check') + esc(t('My consulate')) + '</span>' : '') + '</div>' +
        '<div class="addr" dir="ltr" style="text-align:start">' + esc(m.address) + '</div>' + (m.lat ? '' : '<div class="small mute">' + esc(t('Not on the map: OpenStreetMap has no position for it yet.')) + '</div>') +
        '<div class="btns">' + (m.phone ? '<a class="btn sm" href="tel:' + esc(m.phone.replace(/[^+\d]/g, '')) + '">' + ic('phone') + '<span dir="ltr">' + esc(m.phone) + '</span></a>' : '') + '<a class="btn sm" href="' + esc(m.web) + '" target="_blank" rel="noopener noreferrer">' + ic('globe') + esc(t('Website')) + '</a>' + (m.email ? '<a class="btn sm" href="mailto:' + esc(m.email) + '">' + ic('mail') + esc(t('Email')) + '</a>' : '') + '<a class="btn sm" href="' + esc(dirs(m)) + '" target="_blank" rel="noopener noreferrer">' + ic('compass') + esc(t('Directions')) + '</a>' +
        (mine() === m.id ? '' : '<button class="btn sm sand" type="button" data-mine="' + esc(m.id) + '">' + ic('pin') + esc(t('This is my consulate')) + '</button>') + '</div>' +
        '<div class="srcs">' + (m.src && m.src !== 'osm' ? '<a class="chip" href="' + esc(m.src) + '" target="_blank" rel="noopener noreferrer">' + ic('link') + esc(t('Official source, checked {0}', Aw.fdate(m.checked))) + '</a>' : '<span class="chip warn">' + ic('alert') + esc(t('Address from OpenStreetMap only: check it')) + '</span>') + (m.osm ? '<a class="chip" href="https://www.openstreetmap.org/' + esc(m.osm) + '" target="_blank" rel="noopener noreferrer">' + ic('map') + 'OpenStreetMap</a>' : '') + '</div></article>'; };
    const list = () => { let ls = missions.list.filter((m) => cc === 'all' || m.country === cc); if (here) ls = ls.slice().sort((a, b) => (a.lat ? km(here, [a.lat, a.lon]) : 1e9) - (b.lat ? km(here, [b.lat, b.lon]) : 1e9)); return ls; };
    const draw = () => {
      $('#mfil').innerHTML = [['all', t('All')]].concat(Object.keys(CN).map((c) => [c, cname(c)])).map(([c, l]) => '<button type="button" data-cc="' + c + '" aria-pressed="' + (c === cc) + '">' + esc(l) + '</button>').join('');
      $('#mls').innerHTML = list().map(card).join('');
      $$('[data-cc]').forEach((b) => { b.onclick = () => { cc = b.dataset.cc; S.setPref('mapCC', cc); draw(); fit(); }; });
      $$('[data-mine]').forEach((b) => { b.onclick = () => { S.setPref('mission', b.dataset.mine); draw(); markers(); Aw.toast(t('Saved: the guides will point out steps published by other posts.')); }; });
    };
    main.innerHTML = '<span class="kicker">' + esc(t('Consulates')) + '</span><h1>' + esc(t('Algerian embassies and consulates')) + '</h1><p class="mute">' + esc(t('Gulf and France. Addresses as each official site publishes them; positions from OpenStreetMap. Opening hours change: check the website before you go.')) + '</p>' +
      '<div class="mapwrap" id="mw"><div class="mapgate">' + Aw.ill('world').replace('<svg', '<svg class="ill sm"') + '<p style="max-width:30em">' + esc(t('The map pictures come from OpenStreetMap’s servers: showing the map tells them your IP address. Your papers never leave the phone.')) + '</p><button class="btn p" type="button" id="mshow">' + ic('map') + esc(t('Show the map')) + '</button></div></div>' +
      '<div class="row" style="margin:14px 0 6px"><div class="ccfilter grow" id="mfil" role="group" aria-label="' + esc(t('Country')) + '"></div><button class="btn sm" type="button" id="mnear">' + ic('target') + esc(t('Near me')) + '</button></div><div class="mlist" id="mls"></div>' +
      '<p class="lic" style="margin-top:14px">' + esc(t('Positions © OpenStreetMap contributors, ODbL. Checked on {0}.', Aw.fdate(missions.checked))) + ' <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">openstreetmap.org/copyright</a></p>';
    draw();
    let layer = null;
    const markers = () => { if (!map) return; if (layer) layer.remove(); layer = window.L.layerGroup().addTo(map);
      missions.list.filter((m) => m.lat).forEach((m) => { const mk = window.L.marker([m.lat, m.lon], { icon: window.L.divIcon({ html: pinSVG(mine() === m.id), className: '', iconSize: [34, 44], iconAnchor: [17, 43], popupAnchor: [0, -38] }), title: L(m.city), alt: L(m.city), keyboard: false }); // keyboard and screen reader users get the same in the list below
        const div = document.createElement('div'); div.innerHTML = '<b>' + esc(L(m.city)) + '</b><br><span dir="ltr">' + esc(m.address) + '</span><br><a href="#m-' + esc(m.id) + '">' + esc(t('Details')) + '</a> · <a href="' + esc(dirs(m)) + '" target="_blank" rel="noopener noreferrer">' + esc(t('Directions')) + '</a>';
        mk.bindPopup(div); mk.addTo(layer); }); };
    const fit = () => { if (!map) return; const pts = list().filter((m) => m.lat).map((m) => [m.lat, m.lon]); if (here) pts.push(here); if (pts.length === 1) map.setView(pts[0], 13); else if (pts.length) map.fitBounds(pts, { padding: [30, 30], maxZoom: 12 }); };
    const show = async () => { S.setPref('mapOK', true); const mw = $('#mw'); mw.innerHTML = '<div class="mapgate"><span class="spin"></span></div>';
      try { if (!$('link[data-leaf]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'vendor/leaflet194/leaflet.css'; l.dataset.leaf = '1'; document.head.appendChild(l); } await Aw.lazy('vendor/leaflet194/leaflet.js'); } catch (e) { mw.innerHTML = '<div class="mapgate"><p>' + esc(t('The map could not load. The list below has everything.')) + '</p></div>'; return; }
      mw.innerHTML = '<div id="mapel" style="height:100%" role="region" aria-label="' + esc(t('Map of the consulates')) + '"></div>';
      map = window.L.map('mapel', { zoomControl: true, attributionControl: true, worldCopyJump: true }).setView([30, 25], 3);
      window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, referrerPolicy: 'strict-origin-when-cross-origin', attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>' }).addTo(map);
      map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener noreferrer">Leaflet</a>');
      markers(); fit(); };
    $('#mshow').onclick = show; if (S.prefs().mapOK) show();
    $('#mnear').onclick = () => { if (!navigator.geolocation) { Aw.toast(t('Location is not available here.')); return; } const b = $('#mnear'); b.disabled = true;
      navigator.geolocation.getCurrentPosition((p) => { b.disabled = false; here = [p.coords.latitude, p.coords.longitude]; cc = 'all'; draw(); fit(); if (map) window.L.circleMarker(here, { radius: 8, color: '#1F5AA6', fillOpacity: 0.8 }).addTo(map); Aw.toast(t('Sorted by distance, on your phone.')); },
        () => { b.disabled = false; Aw.toast(t('Location was refused. Choose a country instead.')); }, { maximumAge: 600000, timeout: 15000 }); };
  };
})();
