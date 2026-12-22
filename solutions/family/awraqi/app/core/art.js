/* Awraqi pictures: an original line-icon set and a few illustrations, all inline SVG drawn for Awraqi (no State emblem,
   no official logo, no brand mark). They take their colours from the page (currentColor and CSS variables), so they follow
   light and dark mode. */
(function () {
  'use strict';
  const P = {
    wallet: '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18a2 2 0 0 1 2 2v1"/><rect x="3" y="7.5" width="18" height="12" rx="2.5"/><path d="M16 13.5h2.5"/><path d="M3 10.5h18" opacity=".35"/>',
    guide: '<path d="M5 4.5h9.5L19 9v10.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-14a1 1 0 0 1 1-1Z"/><path d="M14 4.5V9h5"/><path d="m7.5 13 1.6 1.6L12 11.7"/><path d="M13.5 14.5h3"/><path d="m7.5 17.5 1.6 1.1"/>',
    scan: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M7.5 12h9"/><path d="M8 9h8M8 15h5" opacity=".45"/>',
    map: '<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4Z"/><path d="M9 4v14M15 6v14" opacity=".45"/>',
    safe: '<rect x="3.5" y="4" width="17" height="15" rx="2.5"/><circle cx="12" cy="11.5" r="3.5"/><path d="M12 8v1.2M12 13.8V15M8.5 11.5h1.2M14.3 11.5h1.2"/><path d="M6.5 19v1.5M17.5 19v1.5"/>',
    passport: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="10" r="3.2"/><path d="M8.8 10h6.4M12 6.8c-1 1-1.4 2-1.4 3.2s.4 2.2 1.4 3.2c1-1 1.4-2 1.4-3.2S13 7.8 12 6.8"/><path d="M8.5 16.5h7"/>',
    idcard: '<rect x="2.5" y="5" width="19" height="14" rx="2.2"/><circle cx="8" cy="11" r="2.2"/><path d="M4.8 16c.6-1.5 1.8-2.3 3.2-2.3s2.6.8 3.2 2.3"/><path d="M13.5 9.5H19M13.5 12.5H19M13.5 15.5h3"/>',
    stamp: '<path d="M9.5 12.5 8.8 7a3.2 3.2 0 1 1 6.4 0l-.7 5.5"/><rect x="4.5" y="12.5" width="15" height="4" rx="1"/><path d="M5.5 20h13"/>',
    pen: '<path d="M14.5 5.5 18.5 9.5 9 19H5v-4l9.5-9.5Z"/><path d="m12.5 7.5 4 4"/><path d="M14 20h6" opacity=".5"/>',
    seal: '<circle cx="12" cy="10" r="6"/><circle cx="12" cy="10" r="3.3" opacity=".5"/><path d="m8.5 15-1.5 6 5-2.3 5 2.3-1.5-6"/>',
    scroll: '<path d="M7 4h11a2 2 0 0 1 0 4h-1v10a2 2 0 0 1-2 2H6a2 2 0 0 1 0-4h1V6a2 2 0 0 1 2-2"/><path d="M6 16h9a2 2 0 0 0 0 4"/><path d="M10 9h4M10 12h4" opacity=".5"/>',
    scale: '<path d="M12 4v16M8 20h8M5 7h14"/><path d="m5 7-2.5 6a2.5 2.5 0 0 0 5 0L5 7ZM19 7l-2.5 6a2.5 2.5 0 0 0 5 0L19 7Z"/>',
    rings: '<circle cx="9" cy="14" r="5"/><circle cx="15" cy="14" r="5"/><path d="m10.5 5 1.5-2 1.5 2-1.5 1.5z"/>',
    shield: '<path d="M12 3.5 5 6v5.5c0 4.3 2.9 7.7 7 9 4.1-1.3 7-4.7 7-9V6l-7-2.5Z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
    car: '<path d="M5 16.5V12l1.8-4.2A2 2 0 0 1 8.6 6.5h6.8a2 2 0 0 1 1.8 1.3L19 12v4.5"/><rect x="3.5" y="11.5" width="17" height="5.5" rx="1.5"/><circle cx="7.5" cy="14.2" r="1"/><circle cx="16.5" cy="14.2" r="1"/><path d="M6 17v2M18 17v2"/>',
    camera: '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.3-2h6.4l1.3 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5v-9Z"/><circle cx="12" cy="12.8" r="3.4"/>',
    upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4.5 14.5V18a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3.5"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><path d="M12 14.5v2"/>',
    unlock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 7.7-1.5"/><path d="M12 14.5v2"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 8.5-8.5M16 7l2.5 2.5M14 9l2 2"/>',
    finger: '<path d="M7.5 9.5a4.5 4.5 0 0 1 9 0v2.5"/><path d="M5 12V9.5a7 7 0 0 1 12.2-4.7"/><path d="M10 10a2 2 0 0 1 4 0v3.5c0 2.6-1 4.8-2.6 6.5"/><path d="M12 11.5v2c0 2.2-.8 4.2-2.3 5.7M7.5 13v.5c0 1.8-.5 3.4-1.5 4.7M16.5 15c-.2 1.8-.8 3.4-1.6 4.8"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><path d="M8 13h2.5M13.5 13H16M8 16.5h2.5" opacity=".6"/>',
    mail: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.5 7 8.5 6.2L20.5 7"/>',
    chat: '<path d="M4.5 19.5 6 15.6A8 8 0 1 1 9 18.7l-4.5.8Z"/><path d="M9.5 9.8c.3 1.8 2 3.6 4 4.2l1.2-1.2 1.6.8c-.2 1-1 1.7-2 1.6-2.9-.3-5.6-3-5.9-5.9 0-1 .7-1.8 1.6-2l.8 1.6-1.3.9Z" opacity=".75"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.8 12.2a1.5 1.5 0 0 0 1.5 1.3h6.4a1.5 1.5 0 0 0 1.5-1.3L17.5 7"/><path d="M10 11v5.5M14 11v5.5" opacity=".6"/>',
    download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M4.5 16v2a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-2"/>',
    share: '<circle cx="6.5" cy="12" r="2.5"/><circle cx="17.5" cy="6" r="2.5"/><circle cx="17.5" cy="18" r="2.5"/><path d="m8.7 10.8 6.6-3.6M8.7 13.2l6.6 3.6"/>',
    pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.4"/>',
    phone: '<path d="M6.5 4h2.8l1.4 4-2 1.3a10 10 0 0 0 5.9 6l1.3-2 4 1.4v2.8a1.5 1.5 0 0 1-1.6 1.5C10.7 18.6 5.4 13.3 5 6.1A1.5 1.5 0 0 1 6.5 4Z"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.3 2.4 3.5 5.2 3.5 8.5s-1.2 6.1-3.5 8.5c-2.3-2.4-3.5-5.2-3.5-8.5S9.7 5.9 12 3.5Z"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    alert: '<path d="M12 4 2.8 19.5h18.4L12 4Z"/><path d="M12 10v4.2M12 17v.3"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 8v.3"/>',
    chev: '<path d="m9.5 6 6 6-6 6"/>',
    back: '<path d="m14.5 6-6 6 6 6"/>',
    rotate: '<path d="M19 12a7 7 0 1 1-2.1-5"/><path d="M19.5 4v4.5H15"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z"/>',
    spark: '<path d="M12 3.5c.6 3.9 2.6 5.9 6.5 6.5-3.9.6-5.9 2.6-6.5 6.5-.6-3.9-2.6-5.9-6.5-6.5 3.9-.6 5.9-2.6 6.5-6.5Z"/><path d="M18.5 15.5c.3 1.7 1.2 2.6 2.9 2.9-1.7.3-2.6 1.2-2.9 2.9-.3-1.7-1.2-2.6-2.9-2.9 1.7-.3 2.6-1.2 2.9-2.9Z"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    user: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.8 20c.9-3.6 3.6-5.8 7.2-5.8s6.3 2.2 7.2 5.8"/>',
    users: '<circle cx="9" cy="8.5" r="3.3"/><path d="M3 19.5c.7-3.2 3-5 6-5s5.3 1.8 6 5"/><path d="M15.5 5.6a3.3 3.3 0 0 1 0 6M17.5 14.8c1.8.7 3 2.3 3.5 4.7"/>',
    file: '<path d="M6 3.5h8l4.5 4.5v11.5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1Z"/><path d="M13.5 3.5V8.5h5"/>',
    pdf: '<path d="M6 3.5h8l4.5 4.5v11.5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1Z"/><path d="M13.5 3.5V8.5h5"/><path d="M8 16.5v-4h1.3a1.2 1.2 0 0 1 0 2.4H8M12 12.5v4h1a2 2 0 0 0 0-4h-1ZM16.5 12.5H15v4M15 14.5h1.3"/>',
    printer: '<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="7.5" rx="1.5"/><path d="M7 14h10v6.5H7z"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
    edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
    compass: '<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
    plane: '<path d="M10.5 13.5 3 11l1.5-1.5 7.5.5 4.5-5a2 2 0 0 1 2.8 2.8l-5 4.5.5 7.5L13.5 21 11 13.5"/><path d="m6 17 2 2" opacity=".5"/>',
    home: '<path d="M4 11 12 4l8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
    bolt: '<path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z"/>',
    layers: '<path d="m12 4 8.5 4.5L12 13 3.5 8.5 12 4Z"/><path d="m3.5 12.5 8.5 4.5 8.5-4.5M3.5 16 12 20.5 20.5 16" opacity=".55"/>',
    crop: '<path d="M6.5 3v14.5H21"/><path d="M3 6.5h14.5V21"/>',
    contrast: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 0 0 0-17Z" fill="currentColor" stroke="none"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    news: '<path d="M4.5 5h12v13.5a1.5 1.5 0 0 0 1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5V5Z"/><path d="M16.5 9h3v9.5a1.5 1.5 0 0 1-3 0M7.5 8.5h6M7.5 12h6M7.5 15.5h4"/>',
    up: '<path d="m6 14.5 6-6 6 6"/>', down: '<path d="m6 9.5 6 6 6-6"/>',
  };
  const ic = (n, cls) => '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (P[n] || P.file) + '</svg>';

  // Illustrations, drawn for Awraqi. Colours: --ink (lines), --acc (green), --sand (warm accent), --paper, --tint
  const ILL = {
    // the welcome scene: a booklet, an ID card, a page with a seal-like stamp (generic star, no emblem), a plane on a dotted path and a pin
    hero: '<svg viewBox="0 0 360 240" role="img" aria-labelledby="ill-hero-t"><title id="ill-hero-t">Papers: a passport booklet, an ID card and a stamped page, with a plane flying home</title>' +
      '<defs><linearGradient id="hg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--acc)"/><stop offset="1" stop-color="var(--acc-deep)"/></linearGradient>' +
      '<linearGradient id="hg2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--sand-soft)"/><stop offset="1" stop-color="var(--sand)"/></linearGradient>' +
      '<pattern id="hgl" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 8 8 0" stroke="#fff" stroke-opacity=".09" stroke-width="1"/></pattern></defs>' +
      '<ellipse cx="180" cy="214" rx="150" ry="14" fill="var(--tint)"/>' +
      '<path d="M40 70c40-46 110-58 160-34s92 20 120-6" fill="none" stroke="var(--sand)" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"/>' +
      '<g transform="translate(300 26) rotate(18)"><path d="M0 0 22 8 30 0 36 2 30 12 36 22 30 24 22 16 0 24 6 12Z" fill="var(--sand)"/></g>' +
      '<g transform="translate(190 64) rotate(8)"><rect width="126" height="150" rx="10" fill="var(--paper)" stroke="var(--line)"/><rect x="16" y="22" width="70" height="7" rx="3.5" fill="var(--tint-2)"/><rect x="16" y="40" width="94" height="5" rx="2.5" fill="var(--tint-2)"/><rect x="16" y="53" width="84" height="5" rx="2.5" fill="var(--tint-2)"/><rect x="16" y="66" width="90" height="5" rx="2.5" fill="var(--tint-2)"/><rect x="16" y="79" width="60" height="5" rx="2.5" fill="var(--tint-2)"/>' +
      '<g transform="translate(86 116)"><circle r="20" fill="none" stroke="var(--sand)" stroke-width="2.5"/><circle r="14" fill="none" stroke="var(--sand)" stroke-width="1.2" stroke-dasharray="2 2.5"/><path d="M0-8 2.4-2.4 8-2.4 3.6 1.2 5.2 7 0 3.6-5.2 7-3.6 1.2-8-2.4-2.4-2.4Z" fill="var(--sand)"/></g>' +
      '<path d="M16 120c8-10 16 6 24-4s14 4 20-2" fill="none" stroke="var(--ink-soft)" stroke-width="1.6" stroke-linecap="round"/></g>' +
      '<g transform="translate(64 54) rotate(-9)"><rect width="112" height="156" rx="12" fill="url(#hg1)"/><rect width="112" height="156" rx="12" fill="url(#hgl)"/><rect x="0" y="0" width="12" height="156" rx="6" fill="#000" fill-opacity=".14"/>' +
      '<circle cx="62" cy="62" r="24" fill="none" stroke="var(--sand-soft)" stroke-width="2"/><path d="M38 62h48M62 38c-7 7-10 15-10 24s3 17 10 24c7-7 10-15 10-24s-3-17-10-24Z" fill="none" stroke="var(--sand-soft)" stroke-width="2"/>' +
      '<rect x="30" y="104" width="64" height="5" rx="2.5" fill="var(--sand-soft)" fill-opacity=".8"/><rect x="40" y="116" width="44" height="4" rx="2" fill="var(--sand-soft)" fill-opacity=".55"/>' +
      '<rect x="22" y="134" width="80" height="3" rx="1.5" fill="#fff" fill-opacity=".35"/><rect x="22" y="141" width="80" height="3" rx="1.5" fill="#fff" fill-opacity=".35"/></g>' +
      '<g transform="translate(132 142) rotate(4)"><rect width="128" height="80" rx="10" fill="url(#hg2)"/><rect x="10" y="14" width="34" height="42" rx="6" fill="var(--paper)" fill-opacity=".85"/><circle cx="27" cy="29" r="7" fill="var(--sand)"/><path d="M15 52c2-7 7-10 12-10s10 3 12 10" fill="var(--sand)"/>' +
      '<rect x="54" y="18" width="60" height="6" rx="3" fill="var(--paper)" fill-opacity=".85"/><rect x="54" y="31" width="48" height="5" rx="2.5" fill="var(--paper)" fill-opacity=".7"/><rect x="54" y="43" width="54" height="5" rx="2.5" fill="var(--paper)" fill-opacity=".7"/>' +
      '<rect x="10" y="64" width="108" height="3" rx="1.5" fill="var(--ink)" fill-opacity=".25"/><rect x="10" y="70" width="108" height="3" rx="1.5" fill="var(--ink)" fill-opacity=".25"/></g>' +
      '<g transform="translate(36 152)"><path d="M14 40S0 27 0 15a14 14 0 0 1 28 0c0 12-14 25-14 25Z" fill="var(--sand)"/><circle cx="14" cy="15" r="5.5" fill="var(--paper)"/></g>' +
      '<g transform="translate(300 150)" fill="var(--acc)"><path d="M10 0c.6 5.6 3.4 8.4 9 9-5.6.6-8.4 3.4-9 9-.6-5.6-3.4-8.4-9-9 5.6-.6 8.4-3.4 9-9Z"/></g></svg>',
    // the safe: a vault door with a lock and a key
    vault: '<svg viewBox="0 0 240 180" role="img" aria-labelledby="ill-v-t"><title id="ill-v-t">A safe with a round door, locked</title><ellipse cx="120" cy="166" rx="92" ry="9" fill="var(--tint)"/>' +
      '<rect x="44" y="20" width="152" height="140" rx="18" fill="var(--acc-deep)"/><rect x="52" y="28" width="136" height="124" rx="13" fill="var(--acc)"/>' +
      '<circle cx="120" cy="90" r="44" fill="var(--acc-deep)"/><circle cx="120" cy="90" r="36" fill="none" stroke="var(--sand-soft)" stroke-width="2" stroke-dasharray="3 5"/>' +
      '<circle cx="120" cy="90" r="14" fill="var(--sand)"/><path d="M120 54v12M120 114v12M84 90h12M144 90h12" stroke="var(--sand-soft)" stroke-width="4" stroke-linecap="round"/>' +
      '<rect x="60" y="150" width="20" height="10" rx="3" fill="var(--acc-deep)"/><rect x="160" y="150" width="20" height="10" rx="3" fill="var(--acc-deep)"/>' +
      '<g transform="translate(176 26) rotate(30)"><circle r="11" fill="none" stroke="var(--sand)" stroke-width="5"/><path d="M11 0h28M30 0v8M36 0v6" stroke="var(--sand)" stroke-width="5" stroke-linecap="round"/></g></svg>',
    // the scanner: a phone over a page with a light beam
    scan: '<svg viewBox="0 0 240 170" role="img" aria-labelledby="ill-s-t"><title id="ill-s-t">A phone photographing a page; the page comes out straight and clean</title><ellipse cx="120" cy="158" rx="96" ry="8" fill="var(--tint)"/>' +
      '<g transform="translate(36 52) rotate(-7)"><rect width="100" height="96" rx="6" fill="var(--paper)" stroke="var(--line)"/><rect x="12" y="14" width="56" height="6" rx="3" fill="var(--tint-2)"/><rect x="12" y="28" width="76" height="4" rx="2" fill="var(--tint-2)"/><rect x="12" y="38" width="70" height="4" rx="2" fill="var(--tint-2)"/><rect x="12" y="48" width="74" height="4" rx="2" fill="var(--tint-2)"/><rect x="12" y="58" width="50" height="4" rx="2" fill="var(--tint-2)"/></g>' +
      '<path d="M128 40 96 132h60L188 40Z" fill="var(--acc)" fill-opacity=".14"/>' +
      '<g transform="translate(126 12)"><rect width="64" height="112" rx="12" fill="var(--ink)"/><rect x="5" y="9" width="54" height="94" rx="6" fill="var(--acc)"/><path d="M14 30h8v-6h-8M50 30h-8v-6h8M14 82h8v6h-8M50 82h-8v6h8" stroke="var(--sand-soft)" stroke-width="2" fill="none"/><rect x="16" y="40" width="32" height="34" rx="3" fill="var(--paper)"/><path d="M20 47h20M20 53h24M20 59h18M20 65h22" stroke="var(--tint-2)" stroke-width="2"/></g>' +
      '<g transform="translate(196 92)"><circle r="16" fill="var(--sand)"/><path d="m-7 0 5 5 9-10" stroke="var(--paper)" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></svg>',
    // consulates: a globe with pins and the route to Algeria
    world: '<svg viewBox="0 0 240 170" role="img" aria-labelledby="ill-w-t"><title id="ill-w-t">A globe with pins on the consulates</title><ellipse cx="120" cy="160" rx="90" ry="8" fill="var(--tint)"/>' +
      '<circle cx="120" cy="84" r="66" fill="var(--acc)"/><path d="M60 64c18 4 22-8 40-4s12 22 30 20 18-14 38-8M58 102c22-6 30 8 50 4s20-16 44-10 14 12 28 8" fill="none" stroke="var(--sand-soft)" stroke-width="2" stroke-opacity=".7"/>' +
      '<ellipse cx="120" cy="84" rx="28" ry="66" fill="none" stroke="var(--sand-soft)" stroke-opacity=".5" stroke-width="1.5"/><path d="M54 84h132" stroke="var(--sand-soft)" stroke-opacity=".5" stroke-width="1.5"/>' +
      '<path d="M98 56c16-22 48-24 62 8" fill="none" stroke="var(--paper)" stroke-width="2.2" stroke-dasharray="2 6" stroke-linecap="round"/>' +
      '<g transform="translate(90 34)"><path d="M10 28S0 19 0 10a10 10 0 0 1 20 0c0 9-10 18-10 18Z" fill="var(--sand)"/><circle cx="10" cy="10" r="4" fill="var(--paper)"/></g>' +
      '<g transform="translate(152 46)"><path d="M10 28S0 19 0 10a10 10 0 0 1 20 0c0 9-10 18-10 18Z" fill="var(--paper)"/><circle cx="10" cy="10" r="4" fill="var(--acc)"/></g>' +
      '<g transform="translate(128 92)"><path d="M8 22S0 15 0 8a8 8 0 0 1 16 0c0 7-8 14-8 14Z" fill="var(--sand)"/><circle cx="8" cy="8" r="3" fill="var(--paper)"/></g></svg>',
    // the procuration: a page, a pen and a fingerprint
    proc: '<svg viewBox="0 0 240 170" role="img" aria-labelledby="ill-p-t"><title id="ill-p-t">One page, one language, a pen and a fingerprint</title><ellipse cx="120" cy="160" rx="90" ry="8" fill="var(--tint)"/>' +
      '<g transform="translate(64 14) rotate(-4)"><rect width="110" height="140" rx="8" fill="var(--paper)" stroke="var(--line)"/><rect x="34" y="14" width="42" height="7" rx="3.5" fill="var(--acc)"/><rect x="14" y="34" width="82" height="4" rx="2" fill="var(--tint-2)"/><rect x="14" y="44" width="76" height="4" rx="2" fill="var(--tint-2)"/><rect x="14" y="54" width="80" height="4" rx="2" fill="var(--tint-2)"/><rect x="14" y="64" width="60" height="4" rx="2" fill="var(--tint-2)"/><rect x="14" y="74" width="72" height="4" rx="2" fill="var(--tint-2)"/>' +
      '<path d="M16 112c6-8 12 4 18-3s10 3 15-1" fill="none" stroke="var(--ink-soft)" stroke-width="1.6" stroke-linecap="round"/><rect x="70" y="100" width="26" height="30" rx="4" fill="none" stroke="var(--line)" stroke-dasharray="3 3"/>' +
      '<g transform="translate(83 115)" fill="none" stroke="var(--sand)" stroke-width="1.3"><ellipse rx="7" ry="9"/><ellipse rx="4.5" ry="6"/><ellipse rx="2" ry="3"/></g></g>' +
      '<g transform="translate(176 40) rotate(38)"><rect width="12" height="86" rx="3" fill="var(--sand)"/><path d="M0 86h12L6 102Z" fill="var(--ink)"/><rect y="10" width="12" height="6" fill="var(--acc-deep)"/></g></svg>',
  };
  window.AwArt = { ic, ill: (n) => ILL[n] || '', names: Object.keys(P) };
})();
