/* Tanbih map. Leaflet 1.9.4 served from this folder. A vector map that needs no network: the 69 wilaya boundaries
   (OpenStreetMap, ODbL) and the land around Algeria (Natural Earth) come from data/dz-geo.js, loaded when the map opens and kept
   by the service worker; the capitals come from data/dz.js. Every wilaya is a click and tap target, and every capital marker is
   a keyboard stop (arrow keys move to the next wilaya in that direction, Enter opens it).
   The standard OpenStreetMap tiles go underneath only after the person turns them on (privacy notice in the app); they carry
   the attribution the OSM tile policy asks for and a Referer (the img referrerpolicy overrides the page's no-referrer).
   The service worker never stores tiles. Colours live in app.css (light and dark), not here. */
(function () {
  'use strict';
  let st = null;
  const GEO_URL = 'data/dz-geo.js?v=3';
  function loadGeo() {
    if (self.TANBIH_GEO) return Promise.resolve();
    if (loadGeo.p) return loadGeo.p;
    loadGeo.p = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = GEO_URL; s.async = true;
      s.onload = () => (self.TANBIH_GEO ? res() : rej(new Error('geo')));
      s.onerror = () => { loadGeo.p = null; s.remove(); rej(new Error('geo')); };
      document.head.appendChild(s);
    });
    return loadGeo.p;
  }
  // Leaflet (46 KB) is only needed once the map opens, so it is no longer part of the first load; the service worker keeps it
  // for offline use. Its stylesheet goes before app.css, which restyles it.
  const LF_CSS = 'leaflet/leaflet.css?v=2', LF_JS = 'leaflet/leaflet.js?v=2';
  function loadLeaflet() {
    if (self.L) return Promise.resolve();
    if (loadLeaflet.p) return loadLeaflet.p;
    const css = new Promise((res) => {
      let l = document.querySelector('link[data-leaflet]');
      if (l) return res();
      l = document.createElement('link'); l.rel = 'stylesheet'; l.href = LF_CSS; l.setAttribute('data-leaflet', '');
      l.onload = l.onerror = () => res();
      document.head.insertBefore(l, document.querySelector('link[rel=stylesheet][href^="app.css"]'));
    });
    const js = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = LF_JS; s.async = true;
      s.onload = () => (self.L ? res() : rej(new Error('leaflet')));
      s.onerror = () => { loadLeaflet.p = null; s.remove(); rej(new Error('leaflet')); };
      document.head.appendChild(s);
    });
    loadLeaflet.p = Promise.all([css, js]);
    return loadLeaflet.p;
  }
  // delta-encoded rings in thousandths of a degree -> [[lat, lon], ...]
  const dec = (r) => { const o = []; let a = 0, b = 0; for (let i = 0; i < r.length; i += 2) { a += r[i]; b += r[i + 1]; o.push([a / 1000, b / 1000]); } return o; };
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ICON = {
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    fit: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.2 3.6 3.2 14.4 0 18M12 3c-3.2 3.6-3.2 14.4 0 18"/>',
    full: '<path d="M9 4H4v5M20 9V4h-5M15 20h5v-5M4 15v5h5"/>', exit: '<path d="M4 9h5V4M15 4v5h5M20 15h-5v5M9 20v-5H4"/>',
  };
  const svg = (n) => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + ICON[n] + '</svg>';

  // a zoom animation's end timer still runs after remove(): Leaflet 1.9 skips it when no zoom is animating
  function destroy() { if (!st) return; const s = st; st = null; try { s.map.stop(); s.map._animatingZoom = false; s.map.off(); s.map.remove(); } catch (e) { /* already gone */ } }

  // o: { el, DZ, sel, mine, open, tiles, t, wName, capName, label(n) -> aria label, onPick(n, how), onEscape(), onFull(), panel() -> element or null, counts }
  async function mount(o) {
    destroy();
    if (!o.el) return null;
    const token = {}; mount.token = token;
    await Promise.all([loadLeaflet(), loadGeo()]);
    if (!self.L) return null;
    if (mount.token !== token || !o.el.isConnected) return null;
    const G = self.TANBIH_GEO, DZ = o.DZ, rtl = document.documentElement.dir === 'rtl';
    const rm = reduce();
    const map = L.map(o.el, {
      zoomControl: false, keyboard: false, attributionControl: true, minZoom: 4, maxZoom: o.tiles ? 17 : 11, zoomSnap: 0.25, zoomDelta: 0.5,
      wheelPxPerZoomLevel: 110, maxBounds: [[11, -18], [42.5, 22]], maxBoundsViscosity: 0.9, worldCopyJump: false,
      zoomAnimation: !rm, fadeAnimation: !rm, markerZoomAnimation: !rm, inertia: !rm,
    });
    const s = st = { map, o, poly: {}, mk: {}, lbl: {}, sel: null, focusN: null, heat: null, me: null };
    s.bounds = L.polygon(G.out.map(dec)).getBounds();
    setMin(); fit(false); // the map needs a view before its layers draw
    map.attributionControl.setPrefix(false);
    map.attributionControl.addAttribution('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a> · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> · Natural Earth · <a href="https://www.geonames.org/" target="_blank" rel="noopener">GeoNames</a>');
    for (const [name, z] of [['land', 250], ['dzshadow', 390], ['wil', 400], ['lbl', 450]]) { const p = map.createPane(name); p.style.zIndex = z; }
    map.getPane('lbl').style.pointerEvents = 'none';
    o.el.classList.toggle('has-tiles', !!o.tiles);
    if (o.tiles) {
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, referrerPolicy: 'strict-origin-when-cross-origin', crossOrigin: false,
        attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
      }).addTo(map);
    }
    const rLand = L.svg({ pane: 'land', padding: 0.6 }), rShadow = L.svg({ pane: 'dzshadow', padding: 0.6 }), rWil = L.svg({ pane: 'wil', padding: 0.6 });
    if (!o.tiles) L.polygon(G.land.map(dec), { renderer: rLand, className: 'land', interactive: false, weight: 1, smoothFactor: 0.6 }).addTo(map);
    L.polygon(G.out.map(dec), { renderer: rShadow, className: 'dz-out', interactive: false, weight: 0, smoothFactor: 0.6 }).addTo(map);

    // wilayas: the click and tap targets
    for (const w of DZ.wilayas) {
      const n = w[0]; const rings = G.w[n]; if (!rings) continue;
      const pg = L.polygon(rings.map((poly) => poly.map(dec)), { renderer: rWil, className: 'wz', weight: 1, smoothFactor: 0.4, bubblingMouseEvents: false }).addTo(map);
      pg.on('click', (e) => { L.DomEvent.stop(e); pick(n, 'pointer'); });
      if (matchMedia('(hover: hover)').matches) pg.bindTooltip(esc(o.wName(w)), { sticky: true, direction: 'top', offset: [0, -10], className: 'wtip', opacity: 1 });
      s.poly[n] = pg;
      if (n === o.mine) pg.getElement().classList.add('own');
      pg.getElement().setAttribute('data-n', n);
    }
    // labels under their capital, shown when they fit (see place())
    for (const w of DZ.wilayas) {
      const n = w[0]; if (w.length < 5) continue; const ll = [w[3], w[4]];
      const m = L.marker(ll, { pane: 'lbl', interactive: false, keyboard: false, icon: L.divIcon({ className: 'wl', iconSize: null, html: '<span dir="auto"></span>' }) }).addTo(map);
      s.lbl[n] = { m, w: 0, h: 0 };
    }
    s.sea = L.marker([37.75, 3.2], { pane: 'lbl', interactive: false, keyboard: false, icon: L.divIcon({ className: 'wl sea', iconSize: null, html: '<span dir="auto">' + esc(o.t('m_sea')) + '</span>' }) }).addTo(map);
    // capitals: markers, and the keyboard stops (one tab stop for the whole map, arrows move between wilayas)
    for (const w of DZ.wilayas) {
      const n = w[0]; if (w.length < 5) continue;
      const m = L.marker([w[3], w[4]], { keyboard: false, riseOnHover: true, icon: L.divIcon({ className: 'capm' + (n === o.mine ? ' own' : ''), iconSize: [28, 28], iconAnchor: [14, 14], html: '<span class="cap"></span>' }) }).addTo(map);
      const el = m.getElement();
      el.setAttribute('role', 'button'); el.setAttribute('aria-label', o.label(n)); el.removeAttribute('title'); el.tabIndex = -1; el.dataset.n = n;
      m.on('click', (e) => { L.DomEvent.stop(e); pick(n, 'pointer'); });
      el.addEventListener('keydown', (e) => onKey(e, n));
      el.addEventListener('focus', () => { s.focusN = n; setKf(n); map.panInside([w[3], w[4]], { padding: [70, 70], animate: !reduce() }); });
      el.addEventListener('blur', () => setKf(null));
      s.mk[n] = m;
    }
    roving(o.sel || o.mine || 16);

    // controls: zoom, all of Algeria, full screen (48px, mirrored in right to left)
    const Ctl = L.Control.extend({
      onAdd() {
        const d = L.DomUtil.create('div', 'mapx-ctl');
        d.innerHTML = '<button type="button" data-z="in" aria-label="' + esc(o.t('m_zin')) + '" title="' + esc(o.t('m_zin')) + '">' + svg('plus') + '</button>' +
          '<button type="button" data-z="out" aria-label="' + esc(o.t('m_zout')) + '" title="' + esc(o.t('m_zout')) + '">' + svg('minus') + '</button>' +
          '<button type="button" data-z="fit" aria-label="' + esc(o.t('m_fit')) + '" title="' + esc(o.t('m_fit')) + '">' + svg('fit') + '</button>' +
          '<button type="button" data-z="full" aria-pressed="false" aria-label="' + esc(o.t('m_full')) + '" title="' + esc(o.t('m_full')) + '">' + svg('full') + '</button>';
        L.DomEvent.disableClickPropagation(d); L.DomEvent.disableScrollPropagation(d);
        d.addEventListener('click', (e) => {
          const b = e.target.closest('button'); if (!b) return; const z = b.dataset.z;
          if (z === 'in') map.zoomIn(); else if (z === 'out') map.zoomOut(); else if (z === 'fit') fit(true); else if (z === 'full' && o.onFull) o.onFull();
        });
        return d;
      },
    });
    new Ctl({ position: rtl ? 'topright' : 'topleft' }).addTo(map); // inline start: the card opens at the inline end
    map.attributionControl.setPosition(rtl ? 'bottomleft' : 'bottomright');

    map.on('zoomend moveend resize', place);
    map.on('click', () => { /* the sea or a neighbour: nothing to open */ });
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { if (st === s) { map.invalidateSize({ animate: false }); setMin(); } }) : null;
    if (ro) { ro.observe(o.el); map.on('unload', () => ro.disconnect()); }

    // first view: the open wilaya, else the person's own wilaya with its neighbours, else all of Algeria
    const start = o.open ? o.sel : o.mine;
    if (start && s.poly[start]) map.fitBounds(s.poly[start].getBounds().pad(o.open ? 0.35 : 1.1), Object.assign({ animate: false, maxZoom: 8 }, pad()));
    if (o.open && o.sel) select(o.sel, { fly: false });
    if (o.counts) setHeat(o.counts);
    place();
    s.api = {
      select, setHeat, here, whereIs, map,
      fit: () => fit(true),
      focus: (n) => focusMarker(n || s.sel || s.rov),
      refresh: () => { map.invalidateSize({ animate: false }); setMin(); place(); },
      setFull: (on) => { const b = o.el.querySelector('[data-z=full]'); if (!b) return; b.setAttribute('aria-pressed', String(!!on)); const l = o.t(on ? 'm_full_x' : 'm_full'); b.setAttribute('aria-label', l); b.title = l; b.innerHTML = svg(on ? 'exit' : 'full'); setTimeout(() => s.api.refresh(), 30); },
    };
    return s.api;

    function pick(n, how) { if (o.onPick) o.onPick(n, how); }
    function setMin() { const z = map.getBoundsZoom(s.bounds, false, L.point(16, 16)); map.setMinZoom(Math.max(3, Math.floor((z - 0.75) * 4) / 4)); }
    function fit(anim) { map.fitBounds(s.bounds, { padding: [16, 16], animate: !!anim && !reduce() }); }
    function setKf(n) { for (const k in s.poly) s.poly[k].getElement().classList.toggle('kf', +k === n); }
    function roving(n) { for (const k in s.mk) s.mk[k].getElement().tabIndex = +k === +n ? 0 : -1; s.rov = +n; }
    function onKey(e, n) {
      const k = e.key;
      const dirs = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
      if (dirs[k]) { e.preventDefault(); const nx = neighbour(n, dirs[k]); if (nx) focusMarker(nx); return; }
      if (k === 'Enter' || k === ' ') { e.preventDefault(); pick(n, 'key'); return; }
      if (k === '+' || k === '=') { e.preventDefault(); map.zoomIn(); return; }
      if (k === '-' || k === '_') { e.preventDefault(); map.zoomOut(); return; }
      if (k === 'Home') { e.preventDefault(); fit(true); return; }
      if (k === 'Escape' && o.onEscape) { o.onEscape(); }
    }
    // the closest capital in a 100° cone around the arrow's compass direction (the map is never mirrored)
    function neighbour(n, [dx, dy]) {
      const a = DZ.wilayas.find((w) => w[0] === n); const c = Math.cos(a[3] * Math.PI / 180); let best = null, bs = Infinity;
      for (const w of DZ.wilayas) {
        if (w[0] === n || w.length < 5) continue;
        const x = (w[4] - a[4]) * c, y = w[3] - a[3]; const along = x * dx + y * dy; if (along <= 0) continue;
        const across = Math.abs(x * dy - y * dx); if (across > along * 1.2) continue;
        const sc = Math.hypot(x, y) * (1 + across / along); if (sc < bs) { bs = sc; best = w[0]; }
      }
      return best;
    }
    function focusMarker(n) { const m = s.mk[n]; if (!m) return; roving(n); m.getElement().focus({ preventScroll: true }); }
    // keep wilayas clear of the side panel or the bottom sheet when flying to them
    function pad() {
      const p = o.panel && o.panel(); const base = { paddingTopLeft: L.point(24, 24), paddingBottomRight: L.point(24, 24) };
      if (!p) return base;
      const m = o.el.getBoundingClientRect(), r = p.getBoundingClientRect(); if (!r.width || !r.height) return base;
      if (r.top > m.top + m.height * 0.35) base.paddingBottomRight.y = Math.max(24, m.bottom - r.top + 24); // bottom sheet
      else if (r.left > m.left + m.width / 2) base.paddingBottomRight.x = Math.max(24, m.right - r.left + 24); // side panel at the right
      else base.paddingTopLeft.x = Math.max(24, r.right - m.left + 24); // side panel at the left (right to left)
      return base;
    }
    function select(n, opt) {
      opt = opt || {};
      for (const k in s.poly) s.poly[k].closeTooltip();
      if (s.sel && s.poly[s.sel]) s.poly[s.sel].getElement().classList.remove('sel');
      if (s.sel && s.mk[s.sel]) s.mk[s.sel].getElement().classList.remove('sel');
      s.sel = n || null;
      if (n && s.poly[n]) { s.poly[n].getElement().classList.add('sel'); s.poly[n].bringToFront(); }
      if (n && s.mk[n]) { s.mk[n].getElement().classList.add('sel'); roving(n); }
      if (n && opt.fly && s.poly[n]) {
        const b = s.poly[n].getBounds(); const po = Object.assign({ maxZoom: 8 }, pad());
        if (reduce() || opt.instant) map.fitBounds(b, Object.assign(po, { animate: false })); else map.flyToBounds(b, Object.assign(po, { duration: 0.75, easeLinearity: 0.3 }));
      }
      place();
    }
    // labels: the selected and own wilaya first, then the biggest on screen, never overlapping
    function place() {
      if (st !== s) return;
      const z = map.getZoom(), size = map.getSize(); o.el.dataset.zoom = z;
      const dots = {}; for (const k in s.mk) { const q = map.latLngToContainerPoint(s.mk[k].getLatLng()); dots[k] = [q.x - 8, q.y - 8, q.x + 8, q.y + 8]; }
      const boxes = [];
      const order = DZ.wilayas.map((w) => w[0]).filter((n) => s.lbl[n]).map((n) => {
        const b = s.poly[n] ? s.poly[n].getBounds() : null; let area = 0, pw = 0, ph = 0;
        if (b) { const a = map.latLngToContainerPoint(b.getNorthWest()), c = map.latLngToContainerPoint(b.getSouthEast()); pw = c.x - a.x; ph = c.y - a.y; area = pw * ph; }
        return { n, area, pw, ph, force: n === s.sel || n === o.mine, c: s.heat ? (s.heat.c[n] || 0) : 0 };
      }).sort((a, b) => (b.force - a.force) || (b.c - a.c) || (b.area - a.area)); // with the heat layer, wilayas with clients first
      for (const it of order) {
        const L1 = s.lbl[it.n]; const el = L1.m.getElement(); if (!el) continue;
        const span = el.firstChild; const txt = labelText(it.n);
        if (span.dataset.t !== txt) { span.innerHTML = txt; span.dataset.t = txt; L1.w = 0; }
        if (!L1.w) { L1.w = span.offsetWidth || 60; L1.h = span.offsetHeight || 20; }
        const p = map.latLngToContainerPoint(L1.m.getLatLng());
        const box = [p.x - L1.w / 2 - 3, p.y + 6, p.x + L1.w / 2 + 3, p.y + 10 + L1.h];
        const hit = (q) => !(box[2] < q[0] || box[0] > q[2] || box[3] < q[1] || box[1] > q[3]);
        const inView = box[2] > 0 && box[0] < size.x && box[3] > 0 && box[1] < size.y;
        const fits = it.force || (it.c > 0 && z >= 5.5) || (it.pw > L1.w * 0.6 && it.ph > L1.h * 1.5);
        const free = !boxes.some(hit) && (it.force || !Object.keys(dots).some((k) => +k !== it.n && hit(dots[k])));
        const on = inView && fits && free;
        el.classList.toggle('on', on); el.classList.toggle('sel', it.n === s.sel); el.classList.toggle('own', it.n === o.mine);
        if (on) boxes.push(box);
      }
      o.el.classList.toggle('z-lo', z < 6);
      const se = s.sea.getElement();
      if (se) { const q = map.latLngToContainerPoint(s.sea.getLatLng()), sw = se.firstChild.offsetWidth || 160; se.classList.toggle('on', z <= 7 && !o.tiles && q.x - sw / 2 > 70 && q.x + sw / 2 < size.x - 10 && q.y > 20 && q.y < size.y - 40 && !boxes.some((b) => !(q.x + sw / 2 < b[0] || q.x - sw / 2 > b[2] || q.y + 24 < b[1] || q.y > b[3]))); }
    }
    function labelText(n) {
      const w = DZ.wilayas.find((x) => x[0] === n); let h = esc(o.wName(w));
      if (s.heat && s.heat.c[n]) h += ' <b>' + s.heat.c[n] + '</b>';
      return h;
    }
    function setHeat(counts) {
      s.heat = counts || null; o.el.classList.toggle('heat', !!counts);
      const steps = counts ? breaks(counts.c) : null;
      for (const k in s.poly) { const el = s.poly[k].getElement(); const v = counts ? (counts.c[k] || 0) : 0; if (counts) el.setAttribute('data-h', bin(v, steps)); else el.removeAttribute('data-h'); }
      if (counts && !s.sel) { // show where the clients are
        let b = null; for (const k in counts.c) if (counts.c[k] && s.poly[k]) b = b ? b.extend(s.poly[k].getBounds()) : L.latLngBounds(s.poly[k].getBounds().getSouthWest(), s.poly[k].getBounds().getNorthEast());
        if (b) map.fitBounds(b, Object.assign({ maxZoom: 8, animate: !reduce() }, pad()));
      }
      place();
      return steps;
    }
    function here(lat, lon) {
      if (s.me) s.me.remove();
      s.me = L.marker([lat, lon], { keyboard: false, interactive: false, icon: L.divIcon({ className: 'mem', iconSize: [22, 22], iconAnchor: [11, 11], html: '<span></span>' }) }).addTo(map);
    }
    function whereIs(lat, lon) { // the wilaya that holds a point, from the boundaries
      for (const k in s.poly) if (inPoly(L.latLng(lat, lon), s.poly[k].getLatLngs())) return +k;
      return null;
    }
  }
  function inPoly(p, lls) { // Leaflet nested latlngs: [[outer, hole...], ...] or [outer, hole...]
    const polys = Array.isArray(lls[0]) && Array.isArray(lls[0][0]) ? lls : [lls];
    const inRing = (r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a.lat > p.lat) !== (b.lat > p.lat) && p.lng < ((b.lng - a.lng) * (p.lat - a.lat)) / (b.lat - a.lat) + a.lng) c = !c; } return c; };
    return polys.some((poly) => inRing(poly[0]) && !poly.slice(1).some(inRing));
  }
  // heat steps: 1 to 5, each count its own step up to 5 clients, then quantiles of the largest count
  function breaks(c) {
    const max = Math.max(0, ...Object.values(c));
    if (max <= 5) return [1, 2, 3, 4, 5].filter((x) => x <= Math.max(1, max)).map((x) => [x, x]);
    const q = [0.2, 0.4, 0.6, 0.8].map((f) => Math.max(1, Math.round(max * f)));
    const lo = [1].concat(q.map((x) => x + 1)); const hi = q.concat([max]);
    return lo.map((l, i) => [l, hi[i]]).filter(([l, h]) => l <= h);
  }
  // the colour (1 to 5) of step i among k steps, spread over the whole scale so the largest count is always the darkest
  const shade = (i, k) => (k <= 1 ? 4 : Math.round(1 + (i * 4) / (k - 1)));
  function bin(v, steps) { if (!v) return 0; let i = steps.findIndex((st) => v <= st[1]); if (i < 0) i = steps.length - 1; return shade(i, steps.length); }

  self.TMAP = { mount, destroy, loadGeo, loadLeaflet, breaks, bin, shade, _inPoly: inPoly };
})();
