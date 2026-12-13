/* Auress admin: turn Pro on by hand for clients who paid by bank transfer, Fawran or a payment link.
   The admin key lives only on this device (and in the admin link you save). Never share the admin link. */
(() => {
  const esc = B.esc; const $ = (s) => document.querySelector(s); const main = $('#main');
  const KEY = 'auress.admin';
  const APPN = { mawid: 'Mawid', souq: 'Souq Link', fatoora: 'Fatoora Lite', care: 'Mawid Care' };
  const KIND = (app) => (app === 'care' ? 'mawid' : app); // Mawid Care is an add-on for a Mawid page
  const DAY = 864e5;
  // an admin link (#a=...) moves the key to this device and is removed from the address bar at once
  const m = /#a=([A-Za-z0-9_-]{20,})/.exec(location.hash);
  if (m) { B.set(KEY, m[1]); history.replaceState(null, '', location.pathname); }
  let key = B.get(KEY, '');
  const call = async (method, path, body) => {
    const h = { accept: 'application/json' }; if (body) h['content-type'] = 'application/json'; if (key) h['x-admin-key'] = key;
    const r = await fetch('/api/biz/admin/' + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
    let j = {}; try { j = await r.json(); } catch (e) { /* empty */ }
    if (!r.ok) { const e = new Error(j.error || 'error'); e.code = j.error || 'error'; e.status = r.status; throw e; }
    return j;
  };
  const adminLink = () => location.origin + location.pathname + '#a=' + key;
  const slugOf = (v) => { v = String(v || '').trim().toLowerCase(); const mm = /\/(?:b|s)\/([a-z0-9-]{3,40})/.exec(v); return mm ? mm[1] : v.replace(/^@/, ''); };
  const fmt = (t) => B.fmtDate(t, { day: 'numeric', month: 'short', year: 'numeric' });

  async function start() {
    let st; try { st = await call('GET', 'status'); } catch (e) { main.innerHTML = '<div class="card"><h2>Could not reach the server</h2><p class="mute">Check your connection and reload.</p></div>'; return; }
    if (!st.claimed) return claimView();
    if (!key) return lockedView(st);
    try { const d = await call('GET', 'list'); render(d.keys || []); }
    catch (e) { if (e.status === 403) { B.del(KEY); key = ''; return lockedView(st, true); } main.innerHTML = '<div class="card"><h2>Something went wrong</h2><p class="mute">Reload the page.</p></div>'; }
  }

  function claimView() {
    main.innerHTML = '<div class="card"><h1 style="margin:0 0 8px">Auress admin</h1><p>This page lets you turn Pro on for clients who paid you directly. It is not set up yet.</p>' +
      '<div class="banner" style="margin:14px 0"><span>🔒</span><div><b>Only do this on your own phone or computer.</b><div class="small mute">The first device to tap the button becomes the only admin. Nobody can claim it after you.</div></div></div>' +
      '<button class="btn p block" id="claim">Make this device the admin</button></div>';
    $('#claim').onclick = async () => {
      try { const r = await call('POST', 'claim'); key = r.key; B.set(KEY, key); saveLinkSheet(true); start(); }
      catch (e) { B.toast('Someone has already set up this admin page. Tell Claude straight away.', true); start(); }
    };
  }
  function lockedView(st, wrong) {
    main.innerHTML = '<div class="card"><h1 style="margin:0 0 8px">Auress admin</h1><p>' + (wrong ? 'The admin key on this device is no longer valid.' : 'This admin page was set up on ' + esc(fmt(st.claimedAt)) + '.') + ' Open your saved admin link on this device to use it here.</p>' +
      '<p class="small mute">If you did not set it up yourself on that date, tell Claude straight away so the admin can be reset.</p></div>';
  }
  function saveLinkSheet(first) {
    const link = adminLink();
    const s = B.sheet('<h2>' + (first ? 'Save your admin link' : 'Admin link') + '</h2><p class="mute">This link is your admin key. Keep it somewhere private, such as a note only you can open. Anyone with it can turn Pro on or off. Open it on another device to use the admin there.</p>' +
      '<div class="card" style="text-align:center;margin:12px 0">' + B.qrSvg(link, { size: 200 }) + '</div>' +
      '<div class="btns"><button class="btn" id="cp">Copy admin link</button><button class="btn p" id="ok">Done</button></div>', { sticky: true });
    s.querySelector('#cp').onclick = () => B.copy(link); s.querySelector('#ok').onclick = B.close;
  }

  function render(keys) {
    const now = Date.now(); const live = keys.filter((k) => !k.revoked && k.until > now);
    main.innerHTML = '<div class="row between" style="margin-bottom:14px"><div><h1 style="margin:0">Pro licences</h1><p class="small mute" style="margin:4px 0 0">' + live.length + ' active · ' + keys.length + ' issued</p></div><button class="btn sm" id="lnk">Admin link</button></div>' +
      '<div class="card"><h2 style="margin:0">Turn Pro on</h2><p class="small mute" style="margin:4px 0 0">After the client has paid you. Pro starts now, or when their free trial ends, and runs for the months you choose.</p>' +
      '<form id="g" autocomplete="off"><div class="grid2"><div><label class="f" for="app">App</label><select class="in" id="app" name="app"><option value="mawid">Mawid (booking page)</option><option value="souq">Souq Link (shop)</option><option value="fatoora">Fatoora Lite (invoices)</option><option value="care">Mawid Care (add-on for a Mawid page)</option></select></div>' +
      '<div><label class="f" for="months">How long</label><select class="in" id="months" name="months"><option value="1">1 month</option><option value="3">3 months</option><option value="6">6 months</option><option value="12" selected>12 months</option></select></div></div>' +
      '<div id="bizRow"><label class="f" for="slug">Their link</label><input class="in" id="slug" name="slug" placeholder="auresslabs.com/b/their-name" required><div class="found" id="found"></div></div>' +
      '<p class="small mute" id="careHint" hidden>Mawid Care works on top of Mawid Pro: turn Pro on for the same link too. For a pilot, give both the same months.</p>' +
      '<p class="small mute" id="fatHint" hidden>Fatoora Lite keeps data on the client\'s phone, so you get a key to send them. They paste it in Settings, Plan, “I have a license key”.</p>' +
      '<label class="f" for="note">Note for you</label><input class="in" id="note" name="note" placeholder="e.g. Paid QAR 468 by Fawran on 4 Dec, Petit Gâteau" maxlength="200">' +
      '<button class="btn p block" style="margin-top:14px" type="submit">Turn Pro on</button></form></div>' +
      '<div class="card" style="margin-top:14px"><h2 style="margin:0 0 6px">Issued</h2>' + (keys.length ? keys.map(row).join('') : '<p class="mute">Nothing yet. Licences you issue appear here.</p>') + '</div>';
    $('#lnk').onclick = () => saveLinkSheet(false);
    const sync = () => { const f = $('#app').value === 'fatoora'; $('#bizRow').hidden = f; $('#slug').required = !f; $('#fatHint').hidden = !f; $('#careHint').hidden = $('#app').value !== 'care'; $('#g button[type=submit]').textContent = $('#app').value === 'care' ? 'Turn Mawid Care on' : 'Turn Pro on'; if ($('#slug').value) lookup(); };
    $('#app').onchange = sync; sync();
    let lk = 0; $('#slug').oninput = () => { clearTimeout(lk); lk = setTimeout(lookup, 450); };
    $('#g').onsubmit = grant;
    main.querySelectorAll('[data-act]').forEach((b) => { b.onclick = () => act(b.dataset.act, b.dataset.code, keys.find((k) => k.code === b.dataset.code)); });
  }
  function row(k) {
    const now = Date.now(); const on = !k.revoked && k.until > now;
    const state = k.revoked ? '<span class="pill off">Turned off</span>' : on ? '<span class="pill on">Active</span>' : '<span class="pill off">Expired</span>';
    const who = k.slug ? (k.app === 'souq' ? '/s/' : '/b/') + k.slug : (k.app === 'fatoora' ? 'key for the client' : 'not used yet');
    return '<div class="lic"><div><b>' + esc(APPN[k.app] || k.app) + '</b> · <span class="small">' + esc(who) + '</span> ' + state +
      '<div class="small mute">' + (on ? 'Until ' + esc(fmt(k.until)) + ' (' + Math.ceil((k.until - now) / DAY) + ' days left)' : 'Ended ' + esc(fmt(k.revoked || k.until))) + (k.note ? ' · ' + esc(k.note) : '') + '</div>' +
      '<div class="small mute" style="font-family:ui-monospace,Menlo,monospace">' + esc(k.code) + '</div></div>' +
      '<div class="acts"><button class="btn sm" data-act="ext1" data-code="' + esc(k.code) + '">+1 month</button><button class="btn sm" data-act="ext12" data-code="' + esc(k.code) + '">+12 months</button>' +
      (k.app === 'fatoora' ? '<button class="btn sm" data-act="send" data-code="' + esc(k.code) + '">Send key</button>' : '') +
      (on ? '<button class="btn sm" data-act="off" data-code="' + esc(k.code) + '">Turn off</button>' : '') + '</div></div>';
  }
  async function lookup() {
    const f = $('#found'); const slug = slugOf($('#slug').value); if (slug.length < 3) { f.textContent = ''; return; }
    try { const r = await call('GET', 'business/' + encodeURIComponent(slug));
      if (r.missing) { f.innerHTML = '<span style="color:var(--bad-t)">No business at that link.</span>'; return; }
      const app = $('#app').value; const wrong = r.kind !== KIND(app);
      const careOn = r.care && r.care.until > Date.now();
      f.innerHTML = '<b>' + esc(r.name) + '</b> · ' + esc(APPN[r.kind] || r.kind) + ' · now on ' + (r.plan === 'pro' ? 'Pro' + (r.license && r.license.until ? ' until ' + esc(fmt(r.license.until)) : '') + (r.license && r.license.trial ? ' (free trial)' : '') : 'Free') +
        (r.kind === 'mawid' ? ' · Mawid Care ' + (careOn ? 'on until ' + esc(fmt(r.care.until)) : 'off') + (!careOn && r.careOff ? ' (its data is deleted on ' + esc(fmt(r.careOff + 90 * 864e5)) + ')' : '') : '') +
        (app === 'care' && !wrong && r.plan !== 'pro' ? '<div style="color:var(--warn-t)">Not on Pro yet: Mawid Care only works with Pro. Turn Pro on for this link too.</div>' : '') +
        (wrong ? '<div style="color:var(--bad-t)">This is a ' + esc(APPN[r.kind]) + ' link. ' + (app === 'care' ? 'Mawid Care is only for Mawid pages.' : 'Change the app above.') + '</div>' : '');
    } catch (e) { f.innerHTML = '<span style="color:var(--bad-t)">Use their link, like auresslabs.com/b/their-name.</span>'; }
  }
  async function grant(e) {
    e.preventDefault(); const d = B.formData(e.target); const body = { app: d.app, months: +d.months, note: d.note };
    if (d.app !== 'fatoora') body.slug = slugOf(d.slug);
    try { const r = await call('POST', 'grant', body);
      B.toast('★ ' + (d.app === 'care' ? 'Mawid Care' : 'Pro') + ' is on until ' + fmt(r.k.until));
      if (d.app === 'fatoora') sendKey(r.code, r.k); else thanks(r.k);
      start();
    } catch (er) { B.toast({ not_found: 'No business at that link.', other_app: 'That link belongs to another app.', slug: 'Check their link.' }[er.code] || 'That did not work. Try again.', true); }
  }
  function thanks(k) {
    const text = k.app === 'care' ? 'Thank you! Mawid Care is on until ' + fmt(k.until) + '. Open your Mawid app: you will see a new Care tab. — Auress Labs'
      : 'Thank you! Your ' + APPN[k.app] + ' Pro is on until ' + fmt(k.until) + '. Open your app and you will see ★ Pro under Settings. — Auress Labs';
    const s = B.sheet('<h2>' + (k.app === 'care' ? 'Mawid Care is on' : 'Pro is on') + '</h2><p class="mute">Let them know. This opens WhatsApp with the message written; choose their chat.</p><p class="card small">' + esc(text) + '</p><div class="btns"><button class="btn" id="x">Close</button><a class="btn p" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(text) + '">Send on WhatsApp</a></div>');
    s.querySelector('#x').onclick = B.close;
  }
  function sendKey(code, k) {
    const text = 'Thank you! Here is your Fatoora Lite Pro key: ' + code + '\nOpen Fatoora Lite, go to Settings, Plan, “I have a license key” and paste it. It is valid until ' + fmt(k.until) + '. — Auress Labs';
    const s = B.sheet('<h2>Fatoora Lite key</h2><p class="key">' + esc(code) + '</p><p class="small mute">Valid until ' + esc(fmt(k.until)) + '. It works on one client only: the first business that enters it.</p><div class="btns"><button class="btn" id="cp">Copy key</button><a class="btn p" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(text) + '">Send on WhatsApp</a></div>');
    s.querySelector('#cp').onclick = () => B.copy(code);
  }
  async function act(a, code, k) {
    if (a === 'send') return sendKey(code, k);
    if (a === 'off' && !(await B.confirm(k && k.app === 'care' ? 'Turn Mawid Care off?' : 'Turn Pro off?', k && k.app === 'care' ? 'The Care tab and family links pause straight away. Their families, sessions and notes are kept for 90 days, then deleted. You can turn it back on with +1 month before then.' : 'Their app goes back to the free plan straight away. You can turn it back on with +1 month.', 'Turn off', true))) return;
    try { const r = await call('POST', a === 'off' ? 'revoke' : 'extend', { code, months: a === 'ext12' ? 12 : 1 });
      B.toast(a === 'off' ? (k && k.app === 'care' ? 'Mawid Care is off' : 'Pro is off') : '★ Now until ' + fmt(r.k.until)); start();
    } catch (e) { B.toast('That did not work. Try again.', true); }
  }
  start();
})();
