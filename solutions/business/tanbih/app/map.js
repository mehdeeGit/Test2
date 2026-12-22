/* Tanbih map. Leaflet 1.9.4 served from this folder. Works offline: Algeria's outline (Natural Earth) and the wilaya capitals
   (GeoNames) are drawn as vectors. When online and allowed, the standard OpenStreetMap tiles go underneath, with the
   attribution the OSM tile policy asks for and a Referer (the img referrerpolicy overrides the page's no-referrer).
   The service worker never stores tiles. */
(function () {
  'use strict';
  let map = null;
  function css(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim() || '#2B3CC4'; }
  function destroy() { if (map) { map.remove(); map = null; } }
  function mount(el, o) {
    destroy();
    if (!self.L || !el) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    map = L.map(el, { zoomControl: true, attributionControl: true, minZoom: 4, maxZoom: 18, zoomSnap: 0.5, worldCopyJump: false, maxBounds: [[14, -14], [42, 18]], zoomAnimation: !reduce, fadeAnimation: !reduce, markerZoomAnimation: !reduce });
    map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
    if (o.tiles) {
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, referrerPolicy: 'strict-origin-when-cross-origin', crossOrigin: false,
        attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
      }).addTo(map);
    }
    const acc = css('--acc');
    const outline = L.polygon(o.DZ.outline, { color: acc, weight: 2, fillColor: acc, fillOpacity: o.tiles ? 0.04 : 0.1, interactive: false }).addTo(map);
    map.attributionControl.addAttribution('Natural Earth · <a href="https://www.geonames.org/" target="_blank" rel="noopener">GeoNames</a>');
    let selLL = null;
    for (const w of o.DZ.wilayas) {
      if (w.length < 5) continue;
      const on = w[0] === o.sel; const ll = [w[3], w[4]];
      const mk = L.circleMarker(ll, { radius: on ? 10 : 6, color: '#fff', weight: 2, fillColor: on ? css('--sun') : acc, fillOpacity: 1, bubblingMouseEvents: false, keyboard: true, title: o.wName(w) }).addTo(map);
      mk.bindTooltip(o.wName(w), { direction: 'top', offset: [0, -6] });
      mk.on('click', () => { if (o.onPick) setTimeout(() => o.onPick(w[0]), 0); });
      if (on) selLL = ll;
    }
    if (selLL && o.tiles) map.setView(selLL, 9, { animate: false }); else map.fitBounds(outline.getBounds(), { padding: [12, 12], animate: false });
    setTimeout(() => map && map.invalidateSize(), 60);
  }
  self.TMAP = { mount, destroy };
})();
