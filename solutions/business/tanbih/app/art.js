/* Tanbih icons (24px stroke set) and original illustrations: white-walled city, arches, sun, sea, a calendar that rings.
   Drawn for Tanbih by Auress Labs; no logo, flag, seal or emblem of any administration. */
(function () {
  const P = {
    bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M8 14h2M14 14h2M8 17h2"/>',
    map: '<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6z"/><path d="M9 4v14M15 6v14"/>',
    scale: '<path d="M12 4v16M6 20h12M4 8h16"/><path d="m6.5 8-3 6a3 3 0 0 0 6 0zM17.5 8l-3 6a3 3 0 0 0 6 0z"/>',
    brief: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
    chat: '<path d="M4.5 19.5 6 15.6A8 8 0 1 1 9 18.6z"/><path d="M9.2 9.5c.3 2.4 2.2 4.6 5.3 5.3l1-1.2-1.8-1-1 .9c-1-.4-1.9-1.3-2.3-2.3l.9-1-1-1.8z"/>',
    mail: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m4 7 8 6 8-6"/>',
    down: '<path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/>',
    up: '<path d="M12 15.5V4.5M7 9l5-5 5 5M5 19.5h14"/>',
    share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    alert: '<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17h.01"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 8.5-8.5M16 7l2.5 2.5M14 9l2 2"/>',
    users: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 5.2a3.5 3.5 0 0 1 0 6.6M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>',
    filter: '<path d="M4 5h16l-6 7.5V19l-4 1.5v-8z"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    locate: '<circle cx="12" cy="12" r="3.5"/><circle cx="12" cy="12" r="8"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22"/>',
    pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.5"/>',
    next: '<path d="m9 5 7 7-7 7"/>',
    prev: '<path d="m15 5-7 7 7 7"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
    print: '<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="8" rx="2"/><path d="M7 14h10v6.5H7z"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    timeline: '<path d="M4 12h16"/><circle cx="7" cy="12" r="2"/><circle cx="13" cy="12" r="2"/><path d="M7 6v4M13 14v4M18 6v6"/>',
    ext: '<path d="M14 4.5h5.5V10M19.5 4.5 11 13M18 14v5.5H4.5V6H10"/>',
    building: '<path d="M4 20.5h16M6 20.5V5.5l7-2v17M13 8.5h5v12"/><path d="M8.5 8h2M8.5 11.5h2M8.5 15h2M15.5 12h1M15.5 15.5h1"/>',
    shop: '<path d="M4 9.5 5.5 4.5h13L20 9.5"/><path d="M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0"/><path d="M5.5 11.5v9h13v-9M10 20.5v-5h4v5"/>',
    laptop: '<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M2.5 19h19l-2-4h-15z"/>',
    doc: '<path d="M7 3.5h7l4.5 4.5v12.5H7z"/><path d="M14 3.5V8h4.5M9.5 12.5h6M9.5 16h6"/>',
    shield: '<path d="M12 3.5 5 6v5.5c0 4.3 3 7.7 7 9 4-1.3 7-4.7 7-9V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
    spark: '<path d="M12 3.5 13.8 10 20.5 12l-6.7 2-1.8 6.5-1.8-6.5L3.5 12l6.7-2z"/>',
    file: '<path d="M6 3.5h8l4.5 4.5v12.5H6z"/><path d="M14 3.5V8h4.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M21.5 12h-3M5.5 12h-3M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1M18.7 18.7l-2.1-2.1M7.4 7.4 5.3 5.3"/>',
    wifi0: '<path d="M3 3l18 18M8.5 16.5a5 5 0 0 1 7 0M5 12.5a10 10 0 0 1 4-2.4M15 10.1a10 10 0 0 1 4 2.4M12 20h.01"/>',
    hist: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5M12 8v4.5l3 1.8"/>',
  };
  const icon = (n, cls) => '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (P[n] || '') + '</svg>';

  // logo: a bell inside a calendar tab, with an eight-point star clapper (geometry, not an emblem)
  const logo = '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect x="4" y="8" width="56" height="52" rx="16" fill="#2B3CC4"/><rect x="4" y="8" width="56" height="14" rx="7" fill="#1F2C99"/><rect x="17" y="3" width="6" height="12" rx="3" fill="#E59A2C"/><rect x="41" y="3" width="6" height="12" rx="3" fill="#E59A2C"/><path d="M21 44V35a11 11 0 0 1 22 0v9l3 4H18z" fill="#fff"/><circle cx="32" cy="52" r="4" fill="#E59A2C"/><path d="M32 29l1.6 3.4 3.4 1.6-3.4 1.6L32 39l-1.6-3.4L27 34l3.4-1.6z" fill="#2B3CC4"/></svg>';

  // hero: white city on the hill, arches, sea, a sun that is also a clock, and the calendar page that rings
  const hero = '<svg viewBox="0 0 360 240" preserveAspectRatio="xMidYMid slice" role="presentation" aria-hidden="true" focusable="false">' +
    '<defs><linearGradient id="tbSky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#7F8CFF" stop-opacity=".55"/><stop offset="1" stop-color="#2B3CC4" stop-opacity="0"/></linearGradient></defs>' +
    '<rect width="360" height="240" fill="url(#tbSky)"/>' +
    '<circle cx="280" cy="62" r="34" fill="#F2B24E"/><path d="M280 44v18l12 8" stroke="#7A4A06" stroke-width="5" stroke-linecap="round" fill="none"/>' +
    '<path d="M0 178c40-10 70-8 110-2s80 6 120-2 90-10 130 0v66H0z" fill="#1A2470" opacity=".55"/>' +
    '<g fill="#F7F4EC"><rect x="18" y="118" width="44" height="60" rx="3"/><rect x="58" y="98" width="38" height="80" rx="3"/><rect x="92" y="126" width="52" height="52" rx="3"/><rect x="140" y="106" width="34" height="72" rx="3"/><rect x="170" y="132" width="46" height="46" rx="3"/></g>' +
    '<g fill="#C9CEF5"><rect x="62" y="98" width="34" height="6"/><rect x="140" y="106" width="34" height="6"/></g>' +
    '<g fill="#2B3CC4" opacity=".85"><path d="M28 178v-18a8 8 0 0 1 16 0v18z"/><path d="M104 178v-20a9 9 0 0 1 18 0v20z"/><path d="M180 178v-16a7 7 0 0 1 14 0v16z"/><rect x="68" y="116" width="8" height="12" rx="4"/><rect x="80" y="116" width="8" height="12" rx="4"/><rect x="148" y="124" width="7" height="11" rx="3.5"/><rect x="159" y="124" width="7" height="11" rx="3.5"/><rect x="46" y="132" width="8" height="10" rx="4"/></g>' +
    '<path d="M120 126a14 14 0 0 1 28 0" fill="#E9ECFF" transform="translate(-10 0)"/><rect x="136" y="96" width="4" height="12" fill="#F7F4EC"/>' +
    '<g transform="translate(228 104) rotate(6)"><rect width="104" height="100" rx="14" fill="#fff"/><rect width="104" height="26" rx="13" fill="#E59A2C"/><rect y="13" width="104" height="13" fill="#E59A2C"/>' +
    '<rect x="20" y="-8" width="8" height="18" rx="4" fill="#1F2C99"/><rect x="76" y="-8" width="8" height="18" rx="4" fill="#1F2C99"/>' +
    '<text x="52" y="76" text-anchor="middle" font-family="system-ui,Segoe UI,Roboto,sans-serif" font-size="40" font-weight="800" fill="#1F2C99">20</text>' +
    '<g class="ring"><path d="M84 30v-6a10 10 0 0 1 20 0v6l3 4H81z" fill="#2B3CC4" stroke="#fff" stroke-width="2.5"/><circle cx="94" cy="38" r="3.4" fill="#2B3CC4"/></g></g>' +
    '<g stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"><path d="M24 206h40M90 214h56M190 208h30M250 218h64"/></g></svg>';

  // small scenes for the four profiles
  const scene = (bg, body) => '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect width="64" height="64" rx="16" fill="' + bg + '"/>' + body + '</svg>';
  const pics = {
    ae: scene('#E9ECFF', '<rect x="14" y="20" width="36" height="22" rx="3" fill="#2B3CC4"/><rect x="18" y="24" width="28" height="14" rx="1.5" fill="#fff"/><path d="M8 46h48l-4 5H12z" fill="#1F2C99"/><circle cx="46" cy="16" r="7" fill="#E59A2C"/><path d="M43 16l2 2 4-4" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 34l5-5 4 3 7-7" stroke="#E59A2C" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
    ifu: scene('#FFF3DF', '<path d="M10 24l4-10h36l4 10z" fill="#E59A2C"/><path d="M10 24h11v3a5.5 5.5 0 0 1-11 0zM21 24h11v3a5.5 5.5 0 0 1-11 0zM32 24h11v3a5.5 5.5 0 0 1-11 0zM43 24h11v3a5.5 5.5 0 0 1-11 0z" fill="#fff" stroke="#E59A2C" stroke-width="1.5"/><rect x="13" y="32" width="38" height="22" fill="#F7F4EC" stroke="#1F2C99" stroke-width="2"/><path d="M27 54V42a5 5 0 0 1 10 0v12" fill="#2B3CC4"/><rect x="16" y="36" width="8" height="8" rx="1.5" fill="#0F7C74"/><rect x="40" y="36" width="8" height="8" rx="1.5" fill="#0F7C74"/>'),
    reel: scene('#E1F4F1', '<rect x="16" y="10" width="30" height="40" rx="3" fill="#fff" stroke="#0F7C74" stroke-width="2"/><path d="M21 19h20M21 25h20M21 31h12" stroke="#0F7C74" stroke-width="2.4" stroke-linecap="round"/><circle cx="44" cy="44" r="11" fill="#2B3CC4"/><circle cx="40" cy="40" r="2.4" fill="#fff"/><circle cx="48" cy="48" r="2.4" fill="#fff"/><path d="M48.5 39.5l-9 9" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>'),
    simp: scene('#FFF0E8', '<rect x="13" y="18" width="38" height="30" rx="5" fill="#F47230"/><path d="M25 18v-4a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v4" stroke="#B9461A" stroke-width="2.6" fill="none"/><rect x="13" y="28" width="38" height="4" fill="#B9461A"/><circle cx="46" cy="46" r="9" fill="#fff" stroke="#B9461A" stroke-width="2"/><text x="46" y="50" text-anchor="middle" font-size="10" font-weight="800" fill="#B9461A" font-family="system-ui">T</text>'),
    societe: scene('#EDE9FF', '<path d="M10 54h44" stroke="#1F2C99" stroke-width="2.4" stroke-linecap="round"/><rect x="14" y="16" width="20" height="38" rx="2" fill="#2B3CC4"/><rect x="34" y="26" width="16" height="28" rx="2" fill="#7F8CFF"/><g fill="#fff"><rect x="18" y="21" width="4" height="5" rx="1"/><rect x="26" y="21" width="4" height="5" rx="1"/><rect x="18" y="30" width="4" height="5" rx="1"/><rect x="26" y="30" width="4" height="5" rx="1"/><rect x="18" y="39" width="4" height="5" rx="1"/><rect x="26" y="39" width="4" height="5" rx="1"/><rect x="38" y="31" width="3" height="4" rx="1"/><rect x="44" y="31" width="3" height="4" rx="1"/><rect x="38" y="39" width="3" height="4" rx="1"/><rect x="44" y="39" width="3" height="4" rx="1"/></g><path d="M22 54v-7h4v7" fill="#E59A2C"/><circle cx="46" cy="14" r="6" fill="#E59A2C"/>'),
    none: scene('#F1F3F9', '<circle cx="32" cy="26" r="9" fill="#C6CCDD"/><path d="M16 52a16 16 0 0 1 32 0z" fill="#C6CCDD"/>'),
    small: scene('#E1F4F1', '<circle cx="24" cy="24" r="7" fill="#0F7C74"/><path d="M12 48a12 12 0 0 1 24 0z" fill="#0F7C74"/><circle cx="42" cy="27" r="6" fill="#4FD1C2"/><path d="M32 48a10 10 0 0 1 20 0z" fill="#4FD1C2"/>'),
    large: scene('#E9ECFF', '<g fill="#2B3CC4"><circle cx="18" cy="22" r="5"/><circle cx="32" cy="20" r="6"/><circle cx="46" cy="22" r="5"/></g><g fill="#7F8CFF"><path d="M9 42a9 9 0 0 1 18 0z"/><path d="M37 42a9 9 0 0 1 18 0z"/></g><path d="M21 46a11 11 0 0 1 22 0z" fill="#2B3CC4"/><rect x="8" y="48" width="48" height="4" rx="2" fill="#1F2C99"/>'),
  };

  // empty states
  const empty = {
    clients: '<svg viewBox="0 0 200 140" aria-hidden="true" focusable="false"><rect x="20" y="24" width="160" height="100" rx="16" fill="var(--card2)" stroke="var(--line2)" stroke-width="2"/><rect x="36" y="44" width="40" height="40" rx="12" fill="var(--acc-soft)"/><circle cx="56" cy="58" r="8" fill="var(--acc)"/><path d="M42 80a14 14 0 0 1 28 0z" fill="var(--acc)"/><rect x="88" y="50" width="70" height="8" rx="4" fill="var(--line2)"/><rect x="88" y="66" width="48" height="8" rx="4" fill="var(--line)"/><circle cx="160" cy="28" r="16" fill="#E59A2C"/><path d="M160 20v16M152 28h16" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/></svg>',
    done: '<svg viewBox="0 0 200 140" aria-hidden="true" focusable="false"><circle cx="100" cy="70" r="50" fill="var(--good-soft)"/><path d="m76 72 16 16 32-34" stroke="#0aac23" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="160" cy="32" r="6" fill="#E59A2C"/><circle cx="40" cy="110" r="4" fill="var(--acc)"/><circle cx="34" cy="38" r="5" fill="var(--sea)"/></svg>',
    map: '<svg viewBox="0 0 200 140" aria-hidden="true" focusable="false"><path d="M30 30l45-12 50 14 45-12v92l-45 12-50-14-45 12z" fill="var(--card2)" stroke="var(--line2)" stroke-width="2"/><path d="M75 18v92M125 32v92" stroke="var(--line2)" stroke-width="2"/><path d="M100 96s-18-16-18-30a18 18 0 0 1 36 0c0 14-18 30-18 30z" fill="var(--acc)"/><circle cx="100" cy="66" r="7" fill="#fff"/></svg>',
  };
  self.TA = { icon, logo, hero, pics, empty, P };
})();
