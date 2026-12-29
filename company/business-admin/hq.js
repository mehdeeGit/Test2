/* AuressLabs Business admin: the Founder's private dashboard (pipeline, money, team journal, ideas, audit trail).
   This file holds no company data: everything is loaded from /api/biz/hq/* after signing in with mobile number + PIN. */
(() => {
  'use strict';
  const API = '/api/biz/hq/';
  const alToken = () => { try { const v = localStorage.getItem('alx_token') || ''; return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v) ? v : ''; } catch (e) { return ''; } };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } } };
  const app = $('#app');
  const DAY = 864e5;

  /* ---------- reference lists ---------- */
  const STAGES = [['new', 'To contact'], ['messaged', 'Messaged'], ['replied', 'Replied'], ['interested', 'Interested'], ['paid', 'Ready to pay'], ['won', 'Paying'], ['no', 'Not now']];
  const SL = Object.fromEntries(STAGES);
  const FUNNEL = ['new', 'messaged', 'replied', 'interested', 'paid', 'won'];
  const APPS = [['beenatna', 'Beenatna'], ['mawid', 'Mawid'], ['souq', 'Souq Link'], ['fatoora', 'Fatoora Lite'], ['padel', 'CuatroPadel'], ['football', 'Kickabout · OmniSports'], ['cricket', 'Over-by-Over'], ['digisports', 'DigiSports'], ['sandouq', 'Sandouq'], ['tanbih', 'Tanbih'], ['himma', 'Himma · Education'], ['services', 'Custom build · Services'], ['buyer', 'Buyers']];
  const PAY_APPS = [['beenatna', 'Beenatna for Clubs'], ['mawid', 'Mawid'], ['souq', 'Souq Link'], ['fatoora', 'Fatoora Lite'], ['padel', 'CuatroPadel'], ['football', 'Kickabout · OmniSports'], ['cricket', 'Over-by-Over'], ['digisports', 'DigiSports'], ['sandouq', 'Sandouq'], ['tanbih', 'Tanbih'], ['himma', 'Himma · Education'], ['services', 'Custom build · Services'], ['sale', 'App sale']];
  const AL = Object.assign(Object.fromEntries(APPS), { sale: 'App sale' });
  const appName = (k) => AL[k] || k || '—';
  const METHODS = [['fawran', 'Fawran'], ['bank', 'Bank transfer'], ['skipcash', 'SkipCash'], ['cash', 'Cash']];
  const ML = Object.fromEntries(METHODS);
  const TEAM = [['Founder', 'Owner · final decisions', 'F', 1], ['Chief of Staff', '@auresslabs · plans and briefings', 'CS', 1], ['Auress', 'CTO · website, apps, servers', 'A'], ['AuressAM', 'Sales and accounts', 'AM'], ['AuressGrowth', 'Marketing', 'G'], ['AuressCare', 'Customer success', 'C'], ['AuressQA', 'Quality and security', 'QA'], ['AuressCFO', 'Finance and admin', '$'], ['AuressNext', 'R&D and innovation', 'N']];
  const ACT = {
    signin_ok: ['Signed in', 'ok', 'sec'], signin_fail: ['Wrong number or PIN', 'bad', 'sec'], signin_locked: ['Sign-in blocked while locked', 'bad', 'sec'],
    signout: ['Signed out', '', 'sec'], signout_all: ['Signed out all devices', 'warn', 'sec'], pin_change: ['PIN changed', 'warn', 'sec'], pin_change_fail: ['PIN change refused: wrong current PIN', 'bad', 'sec'],
    setup: ['Sign-in set up from the admin device', 'warn', 'sec'], setup_refused: ['Set-up refused: no admin key', 'bad', 'sec'], reset: ['PIN reset from the admin device', 'warn', 'sec'], reset_refused: ['Reset refused: no admin key', 'bad', 'sec'],
    block_refused: ['Research refresh refused: no import key', 'bad', 'sec'],
    passkey_added: ['Passkey added', 'warn', 'sec'], passkey_removed: ['Passkey removed', 'warn', 'sec'], passkey_fallback: ['Passkey setting changed', 'warn', 'sec'],
    passkey_recovery: ['Recovery code used', 'warn', 'sec'], passkey_recovery_fail: ['Wrong recovery code', 'bad', 'sec'], passkey_counter: ['Passkey refused: counter went back (possible copy)', 'bad', 'sec'],
    passkey_fail: ['Passkey sign-in refused', 'bad', 'sec'], passkey_add_fail: ['Passkey not added: wrong PIN', 'bad', 'sec'], passkey_pin_fail: ['Passkey change refused: wrong PIN', 'bad', 'sec'], passkey_paused: ['Passkey tries paused', 'bad', 'sec'],
    create: ['Created', 'ok', 'data'], update: ['Changed', '', 'data'], delete: ['Deleted', 'bad', 'data'], import: ['Imported', '', 'data'],
  };
  const COLL = { leads: 'Lead', ledger: 'Payment', log: 'Journal entry', ideas: 'Idea', content: 'Playbook', a11y: 'Accessibility app' };
  const FIELD = { app: 'App', name: 'Name', area: 'Area', contact: 'Contact', wa: 'WhatsApp', link: 'Link', why: 'Why', also: 'Also', status: 'Stage', note: 'Note', order: 'Order', apps: 'Apps offered', date: 'Date', lead: 'Client', months: 'Months', amount: 'Amount', method: 'Method', by: 'By', employee: 'Employee', what: 'What', result: 'Result', next: 'Next', title: 'Title', problem: 'Problem', owner: 'Owner', score: 'Score', body: 'Text', rows: 'Rows', en: 'English templates', ar: 'Arabic templates',
    category: 'Category', users: 'Who it is for', solution: 'Solution', gap: 'Gap', competitors: 'Competitors', pricing: 'Pricing', buyers: 'Buyers', effort: 'Effort', fit: 'Fit', risk: 'Risk', phase: 'Phase', extends: 'Builds on', milestones: 'Milestones', sources: 'Sources', stale: 'Not in latest research', src: 'Research by', market: 'Market figures', roadmap: 'Roadmap', funding: 'Funding', rdate: 'Research date' };

  /* ---------- formatting ---------- */
  const qar = (c) => { c = Math.round(c || 0); return 'QAR ' + (c / 100).toLocaleString('en', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 }); };
  const compact = (c) => { const v = c / 100; return v >= 1e6 ? (v / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : v >= 1e3 ? (v / 1e3).toFixed(1).replace(/\.0$/, '') + 'k' : String(Math.round(v)); };
  const tdate = (t) => { const d = new Date(t); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
  const ttime = (t) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const tfull = (t) => tdate(t) + ', ' + ttime(t);
  const ago = (t) => { const s = (Date.now() - t) / 1e3; if (s < 60) return 'just now'; if (s < 3600) return Math.round(s / 60) + ' min ago'; if (s < 86400) return Math.round(s / 3600) + ' h ago'; if (s < 7 * 86400) return Math.round(s / 86400) + ' d ago'; return tdate(t); };
  const mon = (y, m) => new Date(y, m, 1).toLocaleString('en', { month: 'short' });
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const toCents = (s) => { s = String(s || '').replace(/[, ]/g, ''); if (!/^\d+(\.\d{0,2})?$/.test(s)) return NaN; const [a, b = ''] = s.split('.'); return parseInt(a, 10) * 100 + parseInt((b + '00').slice(0, 2), 10); };
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

  /* ---------- theme ---------- */
  const applyTheme = (t) => { if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; };
  applyTheme(ls.get('hq.theme', 'auto'));
  const adminKey = () => { try { const v = JSON.parse(localStorage.getItem('auress.admin') || 'null'); return typeof v === 'string' ? v : ''; } catch (e) { return ''; } };

  /* ---------- API ---------- */
  let resetRid = ''; // links a reset to the set-up that follows on this device
  let D = null; let AUD = null; let signedIn = false; let expTimer = 0;
  async function call(method, path, body, headers) {
    const h = Object.assign({ accept: 'application/json' }, headers || {}); if (method !== 'GET') h['x-hq'] = '1';
    const at = alToken(); if (at) h['x-al-token'] = at; // step 1: the Worker checks this AuressLabs session is the owner's, on every call
    if (body) h['content-type'] = 'application/json';
    let r; try { r = await fetch(API + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin', cache: 'no-store' }); }
    catch (e) { const er = new Error('offline'); er.code = 'offline'; throw er; }
    let j = {}; try { j = await r.json(); } catch (e) { /* empty body */ }
    if (!r.ok) { const e = new Error(j.error || 'error'); e.code = j.error || 'error'; e.status = r.status; e.data = j; if (r.status === 401 && j.error === 'signin' && signedIn) signedOut('Your session ended. Sign in again.');
      if (r.status === 401 && j.error === 'al_signin') { const was = signedIn; signedIn = false; D = null; AUD = null; clearTimeout(expTimer); acctView(was ? 'Your AuressLabs session ended. Sign in again.' : ''); }
      if (r.status === 401 && j.error === 'passkey') { signedIn = false; D = null; AUD = null; clearTimeout(expTimer); closeDlg(); passkeyView(); }
      if (r.status === 403 && j.error === 'not_owner') { signedIn = false; D = null; AUD = null; clearTimeout(expTimer); notOwnerView(); }
      throw e; }
    return j;
  }
  let toastT = 0;
  function toast(msg, bad) { const t = $('#toast'); t.textContent = msg; t.classList.toggle('bad', !!bad); t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3600); }
  const errMsg = (e) => e.code === 'offline' ? 'No connection. Check your internet and try again.' : e.code === 'changed' ? 'This was changed on another device. The latest version is now shown.' : 'Could not save. Try again.';

  /* ---------- boot ---------- */
  async function boot() {
    app.setAttribute('aria-busy', 'true');
    if (!alToken()) return acctView();
    let st; try { st = await call('GET', 'status'); } catch (e) { if (e.code === 'al_signin' || e.code === 'not_owner') return; if (e.code === 'busy') return authShell('<h1>Too many checks</h1><p class="mute">Wait a few minutes, then reload the page.</p><button class="btn p block" data-act="reload">Try again</button>'); return authShell('<h1>Can’t reach the server</h1><p class="mute">Check your connection, then reload the page.</p><button class="btn p block" data-act="reload">Try again</button>'); }
    if (!st.setup) return adminKey() ? setupView() : notSetView();
    if (!st.signedIn) return signInView();
    if (st.passkey) return passkeyView();
    await enter();
  }
  async function enter() {
    try { D = await call('GET', 'data'); } catch (e) { if (e.code === 'al_signin' || e.code === 'not_owner' || e.code === 'passkey') return; if (e.status === 401) return signInView(); return authShell('<h1>Something went wrong</h1><p class="mute">Reload the page to try again.</p><button class="btn p block" data-act="reload">Reload</button>'); }
    signedIn = true; shell(); route();
    clearTimeout(expTimer); const left = D.me.exp - Date.now(); if (left > 0 && left < 2 ** 31) expTimer = setTimeout(() => signedOut('Your 12-hour session ended. Sign in again.'), left + 1000);
  }
  // Passkeys are set up (on Auress HQ): the PIN alone no longer opens Business admin. Sign in with the passkey on
  // /company/hq/ (same session), then come back. The PIN plus the recovery code also works there.
  function passkeyView() {
    authShell(`<h1>Use your passkey</h1><p class="mute">You added a passkey, so Business admin needs it too. Open Auress HQ, tap <b>Use passkey</b> and confirm with your fingerprint, face or device PIN, then come back here.</p>
      <a class="btn p block" href="/company/hq/">Open Auress HQ</a>
      <button class="btn block sec" data-act="reload" type="button">I signed in, reload</button>
      <p class="small mute">Lost your passkey? On Auress HQ, choose “Lost your passkey?” and use your PIN with your recovery code.</p>
      <button class="btn block sec" data-act="logout" type="button">Sign out</button>`);
  }
  function signedOut(msg) { signedIn = false; D = null; AUD = null; clearTimeout(expTimer); signInView(msg); }

  /* ---------- step 1: the AuressLabs account (signed in on /account/, where the security check runs) ---------- */
  function acctView(msg) {
    const next = encodeURIComponent('/company/business-admin/');
    authShell(`<p class="step">Step 1 of 2</p><h1>Sign in with your AuressLabs account</h1><p class="mute">Business admin is for the company owner. First sign in with your AuressLabs account; then enter your mobile number and PIN.</p>
      ${msg ? `<p class="lockbar" role="status">${esc(msg)}</p>` : ''}
      <a class="btn p block" href="/account/?do=signin&amp;next=${next}">Sign in to AuressLabs</a>`);
  }
  function notOwnerView() {
    authShell(`<h1>This account can’t open Business admin</h1><p class="mute">You are signed in to AuressLabs, but not with the owner’s account. Sign out on your account page, then sign in with the owner’s account.</p>
      <a class="btn p block" href="/account/?next=${encodeURIComponent('/company/business-admin/')}">Open my account</a>`);
  }
  // signing out of AuressLabs (in this tab or another) ends the admin view at once; the server ends the admin session too
  window.addEventListener('storage', (e) => { if (e.key === 'alx_token' || e.key === null) { if (!alToken()) { signedIn = false; D = null; AUD = null; clearTimeout(expTimer); acctView('You signed out of AuressLabs, so Business admin closed.'); } else if (signedIn) location.reload(); } });

  /* ---------- sign-in, set-up, reset ---------- */
  const brandBlock = '<div class="auth-brand"><span class="mk" aria-hidden="true">A</span><div><b>AuressLabs</b><span>Business admin</span></div></div>';
  function authShell(inner) { app.removeAttribute('aria-busy'); document.title = 'Business admin'; app.innerHTML = `<main class="auth"><div class="auth-card">${brandBlock}${inner}</div></main>`; const f = $('input', app); if (f) f.focus(); }
  const honest = '<p class="auth-note">Your mobile number works like a username. No text messages or codes are sent (that would cost money), so your PIN is the key: keep it to yourself. After 5 wrong tries, sign-in pauses for 15 minutes, then longer.</p>';
  function signInView(msg) {
    const ak = adminKey();
    authShell(`<p class="step">Step 2 of 2</p><h1>Sign in</h1><p class="mute">The company’s private dashboard: clients, money, the team’s journal and the audit trail.</p>
      ${msg ? `<p class="lockbar" role="status">${esc(msg)}</p>` : ''}
      <form id="f-login" novalidate>
        <label class="f" for="ph">Mobile number</label><input id="ph" name="phone" type="tel" inputmode="tel" autocomplete="username" placeholder="+974 …" required>
        <label class="f" for="pin">PIN</label><input id="pin" name="pin" type="password" inputmode="numeric" autocomplete="current-password" maxlength="12" required>
        <p class="err" id="err" role="alert"></p>
        <button class="btn p block" type="submit">Sign in</button>
      </form>
      ${honest}
      <details class="forgot"><summary>Forgot your PIN?</summary>
        ${ak ? '<p class="small mute">This device holds the admin key, so you can remove the old PIN here and choose a new one. Type the mobile number you registered. Your records and the audit trail stay as they are; every device is signed out.</p><label class="f" for="rph">Registered mobile number</label><input id="rph" type="tel" inputmode="tel" autocomplete="username" placeholder="+974 …"><button class="btn danger block sec" data-act="reset" type="button">Reset the PIN on this device</button>'
        : '<p class="small mute">Open this page on the phone you use for the Pro switch admin page. Only that device can reset the PIN.</p>'}
      </details>`);
  }
  function notSetView() {
    authShell(`<h1>Not set up yet</h1><p class="mute">Business admin needs a one-time set-up. Open this page on the phone that holds your Pro switch admin key (the device you used to claim auresslabs.com/solutions/business/admin/). Only that device can choose the mobile number and PIN.</p>${honest}`);
  }
  function setupView() {
    authShell(`<h1>Set up your sign-in</h1><p class="mute">This device holds the admin key, so it can choose how you sign in. You do this once.</p>
      <form id="f-setup" novalidate>
        <label class="f" for="ph">Your mobile number</label><input id="ph" type="tel" inputmode="tel" autocomplete="username" placeholder="+974 …" required>
        <p class="hint">A Qatar number can be typed without +974.</p>
        <label class="f" for="pin">Choose a PIN</label><input id="pin" type="password" inputmode="numeric" autocomplete="new-password" maxlength="12" required>
        <p class="hint" id="pinhint">6 digits or more is best (4 is the minimum). Avoid 123456 or repeated digits.</p>
        <label class="f" for="pin2">Type the PIN again</label><input id="pin2" type="password" inputmode="numeric" autocomplete="new-password" maxlength="12" required>
        <p class="err" id="err" role="alert"></p>
        <button class="btn p block" type="submit">Save and sign in</button>
      </form>${honest}`);
  }
  const pinProblem = (p, p2) => { if (!/^\d+$/.test(p)) return 'Use digits only.'; if (p.length < 4) return 'Use at least 4 digits (6 or more is best).'; if (p.length > 12) return 'Use 12 digits or fewer.'; if (/^(\d)\1+$/.test(p) || '01234567890123456789'.includes(p) || '98765432109876543210'.includes(p)) return 'That PIN is too easy to guess. Try another.'; if (p2 !== undefined && p !== p2) return 'The two PINs don’t match.'; return ''; };
  const lockText = (until) => { const m = Math.max(1, Math.ceil((until - Date.now()) / 6e4)); return `Too many wrong tries. Sign-in is paused for ${m >= 120 ? Math.round(m / 60) + ' hours' : plural(m, 'minute')}.`; };

  document.addEventListener('submit', async (e) => {
    const f = e.target; if (!f.id) return; e.preventDefault();
    const btn = $('button[type=submit]', f); const err = $('#err', f) || $('.err', f);
    const busy = (b) => { if (btn) btn.disabled = b; };
    if (f.id === 'f-login') {
      const phone = $('#ph', f).value.trim(); const pin = $('#pin', f).value;
      if (phone.replace(/\D/g, '').length < 8) { err.textContent = 'Type your mobile number.'; return; }
      if (!/^\d{4,12}$/.test(pin)) { err.textContent = 'Type your PIN (digits only).'; return; }
      busy(true); err.textContent = '';
      try { await call('POST', 'login', { phone, pin }); $('#pin', f).value = ''; await enter(); }
      catch (x) { busy(false); $('#pin', f).value = ''; err.textContent = x.code === 'locked' ? lockText(x.data.until) : x.code === 'wrong' && x.data.left === 0 ? lockText(Date.now() + 15 * 6e4) : x.code === 'wrong' ? 'That mobile number and PIN don’t match.' + (x.data.left > 0 && x.data.left <= 2 ? ` ${plural(x.data.left, 'try')} left before a pause.`.replace('trys', 'tries') : '') : x.code === 'not_set' ? 'Sign-in is not set up yet.' : errMsg(x); }
      return;
    }
    if (f.id === 'f-setup') {
      const phone = $('#ph', f).value.trim(); const p = $('#pin', f).value; const p2 = $('#pin2', f).value;
      if (phone.replace(/\D/g, '').length < 8) { err.textContent = 'Type your full mobile number.'; return; }
      const pr = pinProblem(p, p2); if (pr) { err.textContent = pr; return; }
      busy(true); err.textContent = '';
      try { await call('POST', 'setup', { phone, pin: p, rid: resetRid }, { 'x-admin-key': adminKey() }); resetRid = ''; f.reset(); toast('Sign-in is set up. Welcome.'); await enter(); }
      catch (x) { busy(false); err.textContent = x.code === 'admin_only' ? 'This device’s admin key was not accepted. Use the phone that claimed the admin page.' : x.code === 'already_set' ? 'Sign-in is already set up. Reload the page.' : x.code === 'weak_pin' ? 'That PIN is too easy to guess. Try another.' : x.code === 'phone' ? 'That mobile number doesn’t look right.' : errMsg(x); }
      return;
    }
    if (f.id === 'f-pin') {
      const cur = $('#pc', f).value; const p = $('#pn', f).value; const p2 = $('#pn2', f).value;
      if (!/^\d{4,12}$/.test(cur)) { err.textContent = 'Type your current PIN.'; return; }
      const pr = pinProblem(p, p2); if (pr) { err.textContent = pr; return; }
      if (p === cur) { err.textContent = 'Choose a PIN that is different from the current one.'; return; }
      busy(true); err.textContent = '';
      try { await call('POST', 'pin', { current: cur, pin: p }); f.reset(); closeDlg(); toast('PIN changed. Other devices were signed out.'); auditChanged(); }
      catch (x) { busy(false); err.textContent = x.code === 'wrong' ? 'The current PIN is not right.' : x.code === 'locked' ? lockText(x.data.until) : x.code === 'weak_pin' ? 'That PIN is too easy to guess. Try another.' : errMsg(x); }
      return;
    }
    if (f.id === 'f-pay') return submitPayment(f, err, busy);
    if (f.id === 'f-rec') return submitRec(f, err, busy);
  });
  document.addEventListener('input', (e) => {
    if (e.target.id === 'pin' && $('#f-setup')) { const p = e.target.value; const h = $('#pinhint'); h.textContent = !p ? '6 digits or more is best (4 is the minimum). Avoid 123456 or repeated digits.' : pinProblem(p) || (p.length >= 6 ? 'Strong enough.' : 'OK. 6 digits or more would be stronger.'); }
  });

  /* ---------- shell and routing ---------- */
  const ICONS = {
    products: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><path d="M16.5 13v7M13 16.5h7"/>',
    overview: '<path d="M4 13h6V4H4zm10 7h6V11h-6zM4 20h6v-4H4zm10-11h6V4h-6z"/>', pipeline: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>', money: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
    team: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 11a3 3 0 1 0 0-6M21 20c0-2.6-1.6-4.8-4-5.6"/>', ideas: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>', audit: '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    access: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="7.2" r="1.3"/><path d="M7.5 9.8l4.5 1 4.5-1M12 10.8v3.4l-2.2 4M12 14.2l2.2 4"/>',
  };
  const ico = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg>`;
    /* ---------- Products: every product on auresslabs.com, with its sales numbers (hq-sync, Dec 2026) ----------
     Names, taglines, categories and links come from the site's own catalogue (/search-index.json, public), so a new product
     shows here as soon as it is on the site. PRODUCTS adds its status and date (public facts too); a product the catalogue
     has and PRODUCTS does not is shown as "Not in Business admin yet". Leads, paying clients and money come from this
     page's private data (never from this file). This view has its own language switch (EN, AR right to left, FR). */
  const PRODUCTS = {
    beenatna: { s: 'live', by: 'perplexity', k: 'beenatna' }, clubs: { s: 'building', by: 'perplexity', k: 'beenatna' }, digisports: { s: 'live', k: 'digisports' },
    omnisports: { s: 'live', d: '2026-12-03', k: 'football' }, cuatropadel: { s: 'live', d: '2026-12-03', k: 'padel' }, kickabout: { s: 'live', d: '2026-12-03', k: 'football' }, 'over-by-over': { s: 'live', d: '2026-12-03', k: 'cricket' },
    tools: { s: 'live', cat: 'tools' },
    mawid: { s: 'live', d: '2026-12-04', k: 'mawid' }, 'souq-link': { s: 'live', d: '2026-12-04', k: 'souq' }, fatoora: { s: 'live', d: '2026-12-04', k: 'fatoora' },
    sandouq: { s: 'early', d: '2026-12-06', k: 'sandouq' }, tanbih: { s: 'live', d: '2026-12-22', k: 'tanbih' },
    himma: { s: 'live', d: '2026-12-24', k: 'himma' },
    wirdna: { s: 'live', d: '2026-12-15' }, zakati: { s: 'live', d: '2026-12-21' },
    jadwali: { s: 'live', d: '2026-12-05' }, sawti: { s: 'live', d: '2026-12-06' }, 'counter-talk': { s: 'live', d: '2026-12-10' }, waslah: { s: 'live', d: '2026-12-13' },
    qissati: { s: 'live', d: '2026-12-15' }, jawazi: { s: 'live', d: '2026-12-15' }, waqti: { s: 'live', d: '2026-12-16' },
    'daftar-bayti': { s: 'live', d: '2026-12-14' }, awraqi: { s: 'live', d: '2026-12-22' }, lammah: { s: 'live', d: '2026-12-14' }, nawbah: { s: 'live', d: '2026-12-15' } };
  const PCATS = ['sports', 'business', 'education', 'faith', 'access', 'family', 'community', 'productivity', 'tools'];
  const PCATX = { tools: { en: 'Tools', ar: 'الأدوات', fr: 'Outils' } };
  const PRT = {
    en: { title: 'Products', sub: '{n} products on auresslabs.com, from the site’s own catalogue, with what each one brings in.', lang: 'Language', all: 'All', live: 'Live', early: 'Early access', building: 'Building', byp: 'by Perplexity', check: 'Not in Business admin yet',
      since: 'On the site since {d}', earlier: 'On the site before December 2026', leads: 'Leads', paying: 'Paying', cash: 'Money in', free: 'Free for everyone: no sales here', freeF: 'Free forever: never sold', page: 'Page', app: 'Open app', pipe: 'Leads',
      kAll: 'Products', kSell: 'Products we sell', kLeads: 'Open leads', kPay: 'Paying clients', loading: 'Loading the site catalogue…', err: 'The site catalogue could not load. Use Refresh to try again.', checkNote: 'New on the site: add it to PRODUCTS in company/business-admin/hq.js.', cat: 'Category' },
    ar: { title: 'المنتجات', sub: '{n} منتجًا على auresslabs.com، من فهرس الموقع نفسه، مع ما يجلبه كل منتج.', lang: 'اللغة', all: 'الكل', live: 'منشور', early: 'وصول مبكر', building: 'قيد البناء', byp: 'تبنيه Perplexity', check: 'غير مسجّل في لوحة الأعمال',
      since: 'على الموقع منذ {d}', earlier: 'على الموقع قبل ديسمبر 2026', leads: 'العملاء المحتملون', paying: 'يدفعون', cash: 'المبالغ المحصّلة', free: 'مجاني للجميع: لا مبيعات هنا', freeF: 'مجاني دائمًا: لا يُباع أبدًا', page: 'الصفحة', app: 'فتح التطبيق', pipe: 'العملاء',
      kAll: 'المنتجات', kSell: 'منتجات نبيعها', kLeads: 'عملاء محتملون مفتوحون', kPay: 'عملاء يدفعون', loading: 'جارٍ تحميل فهرس الموقع…', err: 'تعذّر تحميل فهرس الموقع. اضغط تحديث للمحاولة مجددًا.', checkNote: 'جديد على الموقع: أضفه إلى PRODUCTS في company/business-admin/hq.js.', cat: 'الفئة' },
    fr: { title: 'Produits', sub: '{n} produits sur auresslabs.com, tirés du catalogue du site, avec ce que chacun rapporte.', lang: 'Langue', all: 'Tous', live: 'En ligne', early: 'Accès anticipé', building: 'En construction', byp: 'par Perplexity', check: 'Absent de Business admin',
      since: 'Sur le site depuis le {d}', earlier: 'Sur le site avant décembre 2026', leads: 'Prospects', paying: 'Payants', cash: 'Encaissé', free: 'Gratuit pour tous : rien à vendre', freeF: 'Gratuit pour toujours : jamais vendu', page: 'Page', app: 'Ouvrir l’app', pipe: 'Prospects',
      kAll: 'Produits', kSell: 'Produits que nous vendons', kLeads: 'Prospects ouverts', kPay: 'Clients payants', loading: 'Chargement du catalogue du site…', err: 'Le catalogue du site n’a pas pu se charger. Touchez Actualiser pour réessayer.', checkNote: 'Nouveau sur le site : ajoutez-le à PRODUCTS dans company/business-admin/hq.js.', cat: 'Catégorie' } };
  const PRL = { lang: ['en', 'ar', 'fr'].includes(ls.get('hq.prlang', 'en')) ? ls.get('hq.prlang', 'en') : 'en', cat: 'all' };
  let CAT = null, CATP = null;
  const prT = (k, o) => String((PRT[PRL.lang] || PRT.en)[k] ?? PRT.en[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => (o && o[x] != null ? o[x] : ''));
  const PLOC = { en: 'en-GB', ar: 'ar-u-nu-latn', fr: 'fr-FR' };
  const prNum = (n) => new Intl.NumberFormat(PLOC[PRL.lang]).format(n || 0);
  const prDate = (d) => new Date(d + 'T12:00:00').toLocaleDateString(PLOC[PRL.lang], { day: 'numeric', month: 'short', year: 'numeric' });
  function catalogue() {
    if (!CATP) CATP = fetch('/search-index.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((j) => { CAT = j && Array.isArray(j.apps) ? j : false; if (view === 'products') render(); }).catch(() => { CAT = false; if (view === 'products') render(); });
    return CAT;
  }
  // catalogue links: only https:// or a same-site path, never javascript: or data: (the catalogue is data, not code)
  const safeU = (u) => { u = String(u || ''); return /^(https:\/\/|\/(?![\/\\]))/i.test(u) ? u : '#'; };
  const prCat = (c) => ((CAT && CAT.cats && CAT.cats[c]) || PCATX[c] || {})[PRL.lang] || c;
  function productsHTML() {
    const head = `<div class="ph"><div><h1>${esc(prT('title'))}</h1><p>${CAT ? esc(prT('sub', { n: prNum(CAT.apps.filter((a) => a.y === 'app').length) })) : ''}</p></div>
      <div class="acts"><div class="seg" role="group" aria-label="${esc(prT('lang'))}">${[['en', 'English'], ['ar', 'العربية'], ['fr', 'Français']].map(([k, l]) => `<button type="button" data-pr="lang|${k}" lang="${k}" aria-pressed="${PRL.lang === k}">${l}</button>`).join('')}</div></div></div>`;
    const c = catalogue();
    if (c === null) return head + `<div class="empty">${esc(prT('loading'))}</div>`;
    if (c === false) return head + `<div class="empty">${esc(prT('err'))}</div>`;
    const all = c.apps.filter((a) => a.y === 'app').map((a) => { const m = PRODUCTS[a.id]; return { a, m, cat: (m && m.cat) || a.c, s: m ? m.s : 'check', k: m && m.k }; })
      .sort((x, y) => (PCATS.indexOf(x.cat) + 1 || 99) - (PCATS.indexOf(y.cat) + 1 || 99));
    const sales = (k) => { const ls2 = D.leads.filter((l) => l.app === k); return { leads: ls2.filter((l) => l.status !== 'won' && l.status !== 'no').length, paying: ls2.filter((l) => l.status === 'won').length, cash: D.ledger.filter((p) => p.app === k).reduce((s, p) => s + (p.amount || 0), 0) }; };
    const keys = [...new Set(all.filter((p) => p.k).map((p) => p.k))], tot = keys.map(sales);
    const cats = PCATS.filter((x) => all.some((p) => p.cat === x)).concat([...new Set(all.map((p) => p.cat))].filter((x) => !PCATS.includes(x)));
    if (PRL.cat !== 'all' && !cats.includes(PRL.cat)) PRL.cat = 'all';
    const list = all.filter((p) => PRL.cat === 'all' || p.cat === PRL.cat);
    const pill = (p) => `<span class="pill${p.s === 'live' ? ' good' : p.s === 'check' ? ' bad' : ' warn'}">${esc(prT(p.s))}${p.m && p.m.by === 'perplexity' && p.s === 'building' ? ' · ' + esc(prT('byp')) : ''}</span>`;
    return head + `
      <div class="mini"><div class="kpi"><span class="l">${esc(prT('kAll'))}</span><span class="v">${prNum(all.length)}</span></div><div class="kpi"><span class="l">${esc(prT('kSell'))}</span><span class="v">${prNum(all.filter((p) => p.k).length)}</span></div>
        <div class="kpi"><span class="l">${esc(prT('kLeads'))}</span><span class="v">${prNum(tot.reduce((s, x) => s + x.leads, 0))}</span></div><div class="kpi"><span class="l">${esc(prT('kPay'))}</span><span class="v">${prNum(tot.reduce((s, x) => s + x.paying, 0))}</span></div></div>
      <div class="filters"><div class="chips" role="group" aria-label="${esc(prT('cat'))}">${[['all', prT('all'), all.length]].concat(cats.map((x) => [x, prCat(x), all.filter((p) => p.cat === x).length])).map(([k, l, n]) => `<button type="button" class="chip" data-pr="cat|${esc(k)}" aria-pressed="${PRL.cat === k}">${esc(l)} <span class="n">${prNum(n)}</span></button>`).join('')}</div></div>
      <div class="prgrid">${list.map((p) => { const a = p.a, nm = a.n[PRL.lang] || a.n.en, tl = (a.l && (a.l[PRL.lang] || a.l.en)) || '', x = p.k ? sales(p.k) : null, forever = (a.t || []).includes('forever');
        return `<article class="card prc${p.s === 'check' ? ' check' : ''}"><header><h2><bdi>${esc(nm)}</bdi></h2>${pill(p)}</header><p class="small mute">${esc(tl)}</p>
          <p class="tiny mute">${esc(prCat(p.cat))} · ${esc(p.s === 'check' ? prT('checkNote') : p.m.d ? prT('since', { d: prDate(p.m.d) }) : prT('earlier'))}</p>
          ${x ? `<dl class="prs"><div><dt>${esc(prT('leads'))}</dt><dd>${prNum(x.leads)}</dd></div><div><dt>${esc(prT('paying'))}</dt><dd>${prNum(x.paying)}</dd></div><div><dt>${esc(prT('cash'))}</dt><dd class="num" dir="ltr">${esc(qar(x.cash))}</dd></div></dl>` : `<p class="small prfree">${esc(prT(forever ? 'freeF' : 'free'))}</p>`}
          <div class="acts">${x ? `<a class="btn sm p" href="#pipeline" data-goapp="${esc(p.k)}">${esc(prT('pipe'))}</a>` : ''}<a class="btn sm" href="${esc(safeU(a.u))}" target="_blank" rel="noopener noreferrer">${esc(prT('page'))}</a>${a.a ? `<a class="btn sm" href="${esc(safeU(a.a))}" target="_blank" rel="noopener noreferrer">${esc(prT('app'))}</a>` : ''}</div></article>`; }).join('')}</div>`;
  }
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-pr]'); if (!t || !D) return;
    const [k, v] = t.dataset.pr.split('|');
    if (k === 'lang') { PRL.lang = v; ls.set('hq.prlang', v); render(); const b = $(`[data-pr="lang|${v}"]`); if (b) b.focus(); return; }
    if (k === 'cat') { PRL.cat = v; render(); const b = $(`[data-pr="cat|${CSS.escape(v)}"]`); if (b) b.focus(); }
  });
  const VIEWS = [['overview', 'Overview'], ['pipeline', 'Pipeline'], ['products', 'Products'], ['money', 'Money'], ['team', 'Team & journal'], ['ideas', 'Ideas'], ['access', 'Accessibility apps'], ['audit', 'Audit']];
  let view = 'overview';
  function shell() {
    app.removeAttribute('aria-busy');
    app.innerHTML = `<a class="skip" href="#view" data-act="skip">Skip to content</a><div class="shell">
      <header class="top"><a class="brand" href="#overview"><span class="mk" aria-hidden="true">A</span><span class="bt"><b>Business admin</b><span>AuressLabs</span></span></a>
        <div class="top-acts">
          <button class="ib" data-act="refresh" type="button" aria-label="Refresh"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></svg></button>
          <button class="ib" data-act="theme" type="button" aria-label="Light or dark look"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg></button>
          <button class="ib" data-act="account" type="button" aria-label="Account and security"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/></svg></button>
        </div></header>
      <nav class="nav" aria-label="Sections">${VIEWS.map(([k, l]) => `<a href="#${k}" data-v="${k}">${ico(k)}<span>${l}</span></a>`).join('')}
        <div class="nav-foot">Signed in · number ending ${esc(D.me.hint)}<br>Session ends ${esc(ttime(D.me.exp))}</div></nav>
      <main class="main" id="view" tabindex="-1"></main></div>`;
  }
  function route() {
    const h = (location.hash || '').slice(1); view = VIEWS.some(([k]) => k === h) ? h : 'overview';
    $$('.nav a').forEach((a) => (a.dataset.v === view ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    const cur = $('.nav a[aria-current]'); if (cur && cur.scrollIntoView && innerWidth < 1024) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
    document.title = (VIEWS.find(([k]) => k === view) || [])[1] + ' · Business admin';
    render(true);
    if (view === 'audit') loadAudit('full'); else if (view === 'overview') loadAudit(AUD && AUD.full ? 'since' : 'recent');
  }
  window.addEventListener('hashchange', () => { if (signedIn && D) { route(); const v = $('#view'); if (v) v.focus({ preventScroll: true }); scrollTo(0, 0); } });
  function render(animate) {
    const v = $('#view'); if (!v || !D) return;
    v.innerHTML = ({ overview: overviewHTML, pipeline: pipelineHTML, products: productsHTML, money: moneyHTML, team: teamHTML, ideas: ideasHTML, access: accessHTML, audit: auditHTML })[view]();
    if (view === 'access' || view === 'products') { const lg = view === 'access' ? AXL.lang : PRL.lang; v.setAttribute('dir', lg === 'ar' ? 'rtl' : 'ltr'); v.setAttribute('lang', lg); } else { v.removeAttribute('dir'); v.removeAttribute('lang'); }
    if (animate) { v.classList.remove('view-in'); void v.offsetWidth; v.classList.add('view-in'); }
    after(v);
  }
  // CSP allows no inline style attributes, so widths and charts are set here
  function after(root) {
    $$('[data-w]', root).forEach((el) => { el.style.width = Math.max(0, Math.min(100, +el.dataset.w)) + '%'; });
    $$('[data-chart]', root).forEach(drawChart);
    $$('[data-color]', root).forEach((el) => { el.style.background = `var(--st-${el.dataset.color})`; });
  }
  async function refresh(quiet) {
    try { const d = await call('GET', 'data'); D = d; if (!quiet || !busyEditing()) render(); if (!quiet) toast('Up to date'); auditChanged(); }
    catch (e) { if (!quiet && e.status !== 401) toast(errMsg(e), true); }
  }
  const busyEditing = () => { const a = document.activeElement; return (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.closest('#view')) || !!$('dialog[open]'); };
  setInterval(() => { if (signedIn && document.visibilityState === 'visible') refresh(true); }, 60000);
  document.addEventListener('visibilitychange', () => { if (signedIn && document.visibilityState === 'visible') refresh(true); });
  // Overview needs only the newest few events (plus the sign-in index); the Audit view loads up to 5000 once, then only newer ones
  async function loadAudit(mode) {
    if (mode === 'full' && AUD && AUD.full) mode = 'since';
    if (mode === 'since' && !(AUD && AUD.full)) mode = 'full';
    const q = mode === 'recent' ? 'audit?limit=8' : mode === 'since' ? 'audit?limit=5000&since=' + AUD.maxN : 'audit?limit=5000';
    try {
      const a = await call('GET', q); if (!D) return;
      const keep = mode === 'since' ? AUD.items : [];
      const map = new Map(keep.map((x) => [x.n, x])); for (const x of a.items.concat(a.key || [])) map.set(x.n, x);
      const items = [...map.values()].sort((x, y) => y.n - x.n);
      AUD = { items, total: a.total, maxN: items.length ? items[0].n : 0, full: mode !== 'recent' };
      if ((view === 'audit' || view === 'overview') && !busyEditing()) render();
    } catch (e) { /* the views show "Loading…" until it works */ }
  }
  function auditChanged() { if (view === 'audit' || (AUD && AUD.full)) loadAudit('since'); else if (view === 'overview') loadAudit('recent'); }

  /* ---------- analytics ---------- */
  const leads = () => D.leads; const L = (id) => D.leads.find((l) => l.id === id);
  const content = (id) => D.content.find((c) => c.id === id);
  const statusAt = (l, t) => { const H = l.hist || []; if (!(H[0] && H[0].imp) && (l.created || 0) > t) return null; let s = null; H.forEach((h, i) => { if (h.t <= t || (i === 0 && h.imp)) s = h.s; }); return s || (H.length ? null : l.status); };
  const addMonths = (t, m) => { const d = new Date(t); d.setMonth(d.getMonth() + m); return d.getTime(); };
  const payT = (p) => Date.parse(p.date + 'T00:00:00');
  const mrrAt = (t) => D.ledger.filter((p) => p.app !== 'sale' && p.months > 0).reduce((a, p) => { const s = payT(p); return s <= t && t < addMonths(s, p.months) ? a + p.amount / p.months : a; }, 0);
  function monthStart(off) { const n = new Date(); return new Date(n.getFullYear(), n.getMonth() + off, 1).getTime(); }
  function kpis() {
    const now = Date.now(); const m0 = monthStart(0); const m1 = monthStart(-1); const endLM = m0 - 1;
    const cash = (a, b) => D.ledger.filter((p) => { const t = payT(p); return t >= a && t < b; }).reduce((s, p) => s + p.amount, 0);
    const count = (st, t) => D.leads.filter((l) => (t == null ? l.status : statusAt(l, t)) === st).length;
    const total = D.ledger.reduce((s, p) => s + p.amount, 0);
    return {
      won: [count('won'), count('won', endLM)], mrr: [Math.round(mrrAt(now)), Math.round(mrrAt(endLM))], month: [cash(m0, Infinity), cash(m1, m0)],
      total: [total, total - cash(m0, Infinity)], pay: [count('paid'), count('paid', endLM)], lm: mon(new Date(m1).getFullYear(), new Date(m1).getMonth()),
    };
  }
  function renewals(days = 30) {
    const now = Date.now(); const last = {};
    for (const p of D.ledger) { if (p.app === 'sale' || !(p.months > 0)) continue; const k = (p.lead || 'x:' + p.id) + '|' + p.app; const end = addMonths(payT(p), p.months); if (!last[k] || end > last[k].end) last[k] = { end, p }; }
    return Object.values(last).filter((r) => r.end >= now - DAY && r.end <= now + days * DAY).sort((a, b) => a.end - b.end);
  }
  const reached = (l) => { let m = -1; for (const s of [...(l.hist || []).map((h) => h.s), l.status]) { const i = FUNNEL.indexOf(s); if (i > m) m = i; } return m; };
  function weeks(n) { const d = new Date(); d.setHours(0, 0, 0, 0); const dow = (d.getDay() + 6) % 7; const mon0 = d.getTime() - dow * DAY; const out = []; for (let i = n - 1; i >= 0; i--) out.push(mon0 - i * 7 * DAY); return out; }
  const wkLabel = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

  /* ---------- charts (inline SVG, drawn at the card's real width) ---------- */
  const CH = {};
  let chartSeq = 0;
  function chart(kind, data, label) { const id = 'c' + (++chartSeq); CH[id] = { kind, data, label }; return `<div class="viz" data-chart="${id}" role="group" aria-label="${esc(label)}"></div>`; }
  function ticks(max, n = 4, whole) { if (!(max > 0)) return [0, 1]; const raw = max / n; const p = Math.max(whole ? 1 : 0, 10 ** Math.floor(Math.log10(raw))); const s = (whole ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10]).map((x) => x * p).find((x) => x >= raw); const out = []; for (let v = 0; ; v += s) { out.push(v); if (v >= max) break; } return out; }
  const barUp = (x, y, w, h, r = 4) => { if (h <= 0.5) return ''; r = Math.min(r, w / 2, h); return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`; };
  const barRight = (x, y, w, h, r = 4) => { if (w <= 0.5) return ''; r = Math.min(r, h / 2, w); return `M${x},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x}Z`; };
  const tipAttr = (s) => ` data-tip="${esc(s)}"`;
  function drawChart(el) {
    const c = CH[el.dataset.chart]; if (!c) return; const W = Math.max(260, Math.floor(el.clientWidth || 300)); el.dataset.w0 = W;
    el.innerHTML = ({ revenue: chRevenue, funnel: chFunnel, byApp: chByApp, moves: chMoves, heat: chHeat })[c.kind](c.data, W, c.label);
  }
  let rsz = 0; window.addEventListener('resize', () => { clearTimeout(rsz); rsz = setTimeout(() => $$('[data-chart]').forEach((el) => { if (Math.abs((el.clientWidth || 0) - (+el.dataset.w0 || 0)) > 8) drawChart(el); }), 150); });
  const svg = (W, H, inner, label) => `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${inner}</svg>`;
  function chRevenue(d, W, label) {
    const H = 240, l = 46, r = 8, t = 12, b = 28; const pw = W - l - r, ph = H - t - b; const n = d.length; const bw = pw / n;
    const max = Math.max(...d.map((x) => Math.max(x.cash, x.mrr)), 0); const tk = ticks(max); const top = tk[tk.length - 1] || 1; const y = (v) => t + ph - (v / top) * ph;
    let g = tk.map((v) => `<line class="grid-l" x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}"/><text x="${l - 8}" y="${y(v) + 4}" text-anchor="end">${max ? compact(v) : ''}</text>`).join('');
    const every = n > 8 && W < 560 ? 2 : 1;
    d.forEach((x, i) => { const bx = l + i * bw + bw * 0.2; g += `<path class="b1" d="${barUp(bx, y(x.cash), bw * 0.6, t + ph - y(x.cash))}"/>`; if (i % every === (n - 1) % every) g += `<text x="${l + i * bw + bw / 2}" y="${H - 8}" text-anchor="middle">${esc(x.label)}</text>`; });
    const pts = d.map((x, i) => [l + i * bw + bw / 2, y(x.mrr)]);
    if (d.some((x) => x.mrr > 0)) g += `<path class="ln" d="M${pts.map((p) => p.join(',')).join('L')}"/>` + pts.map((p, i) => (d[i].mrr > 0 ? `<circle class="dot" cx="${p[0]}" cy="${p[1]}" r="4"/>` : '')).join('');
    g += `<line class="axis" x1="${l}" x2="${W - r}" y1="${t + ph}" y2="${t + ph}"/>`;
    g += d.map((x, i) => `<rect class="hit" x="${l + i * bw}" y="${t}" width="${bw}" height="${ph}"${tipAttr(`${x.full}\nCash in: ${qar(x.cash)}\nMRR at month end: ${qar(x.mrr)}`)}/>`).join('');
    if (!max) g += `<text class="empty-t" x="${l + pw / 2}" y="${t + ph / 2}" text-anchor="middle">No payments yet. The first one shows here.</text>`;
    return `<ul class="legend"><li><i class="b1-k"></i>Cash in per month</li><li><i class="ln-k"></i>Monthly recurring revenue (MRR)</li></ul>` + svg(W, H, g, label);
  }
  function chFunnel(d, W, label) {
    const rowH = 34, gap = 10, lw = Math.min(120, W * 0.32), rw = 92; const H = d.rows.length * (rowH + gap); const pw = W - lw - rw; const max = Math.max(...d.rows.map((x) => x.n), 1);
    const g = d.rows.map((x, i) => { const y0 = i * (rowH + gap); const w = (x.n / max) * pw; const conv = i ? (d.rows[i - 1].n ? Math.round((x.n / d.rows[i - 1].n) * 100) + '%' : '–') : '';
      return `<text x="0" y="${y0 + rowH / 2 + 4}">${esc(x.label)}</text><path class="q${i + 1}" d="${barRight(lw, y0, Math.max(w, x.n ? 3 : 0), rowH)}"/>` +
        `<text class="val" x="${lw + Math.max(w, 0) + 8}" y="${y0 + rowH / 2 + 4}">${x.n}${conv ? ` <tspan class="mute">· ${conv}</tspan>` : ''}</text>` +
        `<rect class="hit" x="0" y="${y0}" width="${W}" height="${rowH}"${tipAttr(`${x.label}: ${plural(x.n, 'lead')} reached this stage${conv ? `\n${conv} of the stage before` : ''}`)}/>`; }).join('');
    return svg(W, H, g, label) + `<p class="small mute">Leads that ever reached each stage; % is the conversion from the stage before. Not now: ${d.no}.</p>`;
  }
  function chByApp(d, W, label) {
    const rowH = 26, gap = 12, lw = Math.min(150, W * 0.36), rw = 36; const rows = d.rows; const H = rows.length * (rowH + gap); const pw = W - lw - rw; const max = Math.max(...rows.map((x) => x.total), 1);
    const g = rows.map((x, i) => { const y0 = i * (rowH + gap); let cx = lw; let s = `<text x="0" y="${y0 + rowH / 2 + 4}">${esc(x.label)}</text>`;
      for (const [k] of STAGES) { const n = x.by[k] || 0; if (!n) continue; const w = (n / max) * pw; s += `<rect class="f-${k}" x="${cx}" y="${y0}" width="${Math.max(w - 2, 1)}" height="${rowH}" rx="3"${tipAttr(`${x.label} · ${SL[k]}: ${n}`)}/>`; cx += w; }
      return s + `<text class="val" x="${cx + 6}" y="${y0 + rowH / 2 + 4}">${x.total}</text>`; }).join('');
    return `<ul class="legend">${STAGES.map(([k, lab]) => `<li><i class="k-${k}"></i>${lab}</li>`).join('')}</ul>` + svg(W, H, g, label);
  }
  function chMoves(d, W, label) {
    const H = 220, l = 30, r = 8, t = 10, b = 28; const pw = W - l - r, ph = H - t - b; const n = d.length; const bw = pw / n; const keys = STAGES.map(([k]) => k).filter((k) => k !== 'new');
    const max = Math.max(...d.map((x) => keys.reduce((a, k) => a + (x.by[k] || 0), 0)), 0); const tk = ticks(Math.max(max, 4), 4, true); const top = tk[tk.length - 1]; const y = (v) => t + ph - (v / top) * ph;
    let g = tk.map((v) => `<line class="grid-l" x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}"/><text x="${l - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('');
    d.forEach((x, i) => { let acc = 0; const bx = l + i * bw + bw * 0.22; for (const k of keys) { const v = x.by[k] || 0; if (!v) continue; const y1 = y(acc + v), y0 = y(acc); g += `<rect class="f-${k}" x="${bx}" y="${y1}" width="${bw * 0.56}" height="${Math.max(y0 - y1 - 2, 1)}" rx="2"/>`; acc += v; }
      g += `<text x="${l + i * bw + bw / 2}" y="${H - 8}" text-anchor="middle">${esc(wkLabel(x.t))}</text>`;
      g += `<rect class="hit" x="${l + i * bw}" y="${t}" width="${bw}" height="${ph}"${tipAttr(`Week of ${wkLabel(x.t)}\n` + (keys.filter((k) => x.by[k]).map((k) => `${SL[k]}: ${x.by[k]}`).join('\n') || 'No stage changes'))}/>`; });
    g += `<line class="axis" x1="${l}" x2="${W - r}" y1="${t + ph}" y2="${t + ph}"/>`;
    if (!max) g += `<text class="empty-t" x="${l + pw / 2}" y="${t + ph / 2}" text-anchor="middle">No stage changes yet</text>`;
    return `<ul class="legend">${keys.map((k) => `<li><i class="k-${k}"></i>${SL[k]}</li>`).join('')}</ul>` + svg(W, H, g, label);
  }
  function chHeat(d, W, label) {
    const lw = Math.min(118, W * 0.34), cg = 3, rowH = 30, n = d.weeks.length; const cw = (W - lw) / n; const H = d.rows.length * (rowH + cg) + 22;
    const lvl = (v) => (v <= 0 ? 0 : v === 1 ? 1 : v <= 3 ? 2 : v <= 6 ? 3 : 4);
    let g = d.weeks.map((t, j) => (j % (W < 520 ? 2 : 1) === (n - 1) % (W < 520 ? 2 : 1) ? `<text x="${lw + j * cw + cw / 2}" y="12" text-anchor="middle">${esc(wkLabel(t))}</text>` : '')).join('');
    d.rows.forEach((r, i) => { const y0 = 20 + i * (rowH + cg); g += `<text x="0" y="${y0 + rowH / 2 + 4}">${esc(r.name)}</text>`;
      r.n.forEach((v, j) => { const L2 = lvl(v); g += `<rect class="h${L2}" x="${lw + j * cw}" y="${y0}" width="${cw - cg}" height="${rowH}" rx="4"${tipAttr(`${r.name} · week of ${wkLabel(d.weeks[j])}: ${plural(v, 'entry')}`.replace('entrys', 'entries'))}/>` + (v ? `<text class="${L2 >= 3 ? 'on-dark' : 'on-light'}" x="${lw + j * cw + (cw - cg) / 2}" y="${y0 + rowH / 2 + 4}" text-anchor="middle">${v}</text>` : ''); }); });
    return svg(W, H, g, label);
  }
  // tooltip
  const tip = $('#tip');
  function showTip(el, x, y) { tip.textContent = el.dataset.tip; tip.hidden = false; const r = tip.getBoundingClientRect(); let L2 = x + 14, T = y + 14; if (L2 + r.width > innerWidth - 8) L2 = x - r.width - 14; if (T + r.height > innerHeight - 8) T = y - r.height - 14; tip.style.left = Math.max(8, L2) + 'px'; tip.style.top = Math.max(8, T) + 'px'; }
  document.addEventListener('pointermove', (e) => { const el = e.target.closest && e.target.closest('[data-tip]'); if (el) showTip(el, e.clientX, e.clientY); else tip.hidden = true; });
  document.addEventListener('scroll', () => { tip.hidden = true; }, true);
  const table = (head, rows, cls = '', label = 'Table') => `<div class="tw" tabindex="0" role="region" aria-label="${esc(label)}"><table class="${cls}"><thead><tr>${head.map((h) => `<th${h.r ? ' class="r"' : ''}>${esc(h.t || h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td data-l="${esc(head[i].t || head[i])}"${head[i].r ? ' class="r num"' : ''}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const tview = (head, rows, label) => `<details class="tbl"><summary>Show as a table</summary>${table(head, rows, '', label || 'Chart data')}</details>`;

  /* ---------- chart data ---------- */
  function revenueData() {
    const n = new Date(); const out = [];
    for (let i = 11; i >= 0; i--) { const a = new Date(n.getFullYear(), n.getMonth() - i, 1); const b = new Date(n.getFullYear(), n.getMonth() - i + 1, 1); const ym = a.getFullYear() + '-' + String(a.getMonth() + 1).padStart(2, '0');
      out.push({ label: mon(a.getFullYear(), a.getMonth()), full: a.toLocaleString('en', { month: 'long', year: 'numeric' }), cash: D.ledger.filter((p) => String(p.date).startsWith(ym)).reduce((s, p) => s + p.amount, 0), mrr: Math.round(mrrAt(Math.min(b.getTime() - 1, Date.now()))) }); }
    return out;
  }
  function revenueCard(title) {
    const d = revenueData();
    return `<section class="card span2"><div class="card-h"><div><h2>${title || 'Revenue'}</h2><p>Last 12 months, in QAR. One scale for both.</p></div></div>${chart('revenue', d, 'Cash in per month and monthly recurring revenue, last 12 months')}${tview(['Month', { t: 'Cash in', r: 1 }, { t: 'MRR', r: 1 }], d.map((x) => [esc(x.full), esc(qar(x.cash)), esc(qar(x.mrr))]))}</section>`;
  }
  function funnelCard() {
    const rows = FUNNEL.map((k, i) => ({ label: SL[k], n: D.leads.filter((l) => reached(l) >= i).length }));
    const no = D.leads.filter((l) => l.status === 'no').length;
    return `<section class="card"><div class="card-h"><div><h2>Pipeline funnel</h2><p>How far leads have got, and conversion between stages.</p></div></div>${chart('funnel', { rows, no }, 'Pipeline funnel')}${tview(['Stage', { t: 'Leads', r: 1 }, { t: 'From stage before', r: 1 }], rows.map((x, i) => [esc(x.label), x.n, i ? (rows[i - 1].n ? Math.round((x.n / rows[i - 1].n) * 100) + '%' : '–') : '']))}</section>`;
  }
  function byAppCard() {
    const rows = APPS.map(([k, lab]) => { const ls2 = D.leads.filter((l) => l.app === k); const by = {}; ls2.forEach((l) => { by[l.status] = (by[l.status] || 0) + 1; }); return { k, label: lab, by, total: ls2.length }; });
    return `<section class="card"><div class="card-h"><div><h2>Leads by app and stage</h2><p>${plural(D.leads.length, 'lead')} in total.</p></div></div>${chart('byApp', { rows }, 'Leads by app, split by stage')}${tview(['App', ...STAGES.map(([, l]) => ({ t: l, r: 1 })), { t: 'Total', r: 1 }], rows.map((x) => [esc(x.label), ...STAGES.map(([k]) => x.by[k] || 0), x.total]))}</section>`;
  }
  function movesCard() {
    const ws = weeks(8); const d = ws.map((t) => ({ t, by: {} }));
    for (const l of D.leads) (l.hist || []).slice(1).forEach((h) => { for (let i = ws.length - 1; i >= 0; i--) if (h.t >= ws[i]) { if (h.t < ws[i] + 7 * DAY) d[i].by[h.s] = (d[i].by[h.s] || 0) + 1; break; } });
    const keys = STAGES.map(([k]) => k).filter((k) => k !== 'new');
    return `<section class="card"><div class="card-h"><div><h2>Stage changes per week</h2><p>Each move of a lead to a new stage, by the stage it moved to.</p></div></div>${chart('moves', d, 'Stage changes per week, last 8 weeks')}${tview(['Week of', ...keys.map((k) => ({ t: SL[k], r: 1 }))], d.map((x) => [esc(wkLabel(x.t)), ...keys.map((k) => x.by[k] || 0)]))}</section>`;
  }
  function heatData() {
    const ws = weeks(8); const rows = TEAM.map(([name]) => ({ name, n: ws.map((t) => D.log.filter((x) => String(x.employee || '').toLowerCase() === name.toLowerCase()).filter((x) => { const tt = Date.parse(x.date); return tt >= t && tt < t + 7 * DAY; }).length) }));
    return { weeks: ws, rows };
  }
  function heatCard() {
    const d = heatData();
    return `<section class="card"><div class="card-h"><div><h2>Team activity</h2><p>Journal entries per person per week (last 8 weeks).</p></div></div>${chart('heat', d, 'Journal entries per employee per week')}${tview(['Who', ...d.weeks.map((t) => ({ t: wkLabel(t), r: 1 }))], d.rows.map((r) => [esc(r.name), ...r.n]))}</section>`;
  }
  function renewCard() {
    const rs = renewals(30);
    return `<section class="card ren"><div class="card-h"><div><h2>Renewals due</h2><p>Paid plans that end in the next 30 days.</p></div></div>${rs.length ? `<ul>${rs.map(({ end, p }) => { const l = p.lead && L(p.lead); const days = Math.ceil((end - Date.now()) / DAY); const wa = l && String(l.wa || '').replace(/\D/g, '');
      const msg = `Hello ${l ? l.name : ''}, a quick note from Auress Labs: your ${appName(p.app)} plan ends on ${tdate(end)}. Would you like to renew? I can send the payment details.`;
      return `<li><div><b dir="auto"><bdi>${esc(l ? l.name : p.note || 'Client')}</bdi></b><div class="small mute">${esc(appName(p.app))} · ends ${esc(tdate(end))}</div></div><div class="acts">${days <= 7 ? `<span class="pill warn">${days <= 0 ? 'Today' : 'In ' + plural(days, 'day')}</span>` : `<span class="pill">In ${days} days</span>`}${wa ? ` <a class="btn wa sm" target="_blank" rel="noopener noreferrer" href="https://wa.me/${wa}?text=${encodeURIComponent(msg)}">Remind</a>` : ''}</div></li>`; }).join('')}</ul>` : '<div class="empty">No renewals due in the next 30 days.</div>'}</section>`;
  }

  /* ---------- Overview ---------- */
  const delta = (now, then, money, lm) => { const d = now - then; if (!d) return `<span class="d">No change vs ${esc(lm)}</span>`; const up = d > 0; return `<span class="d ${up ? 'up' : 'down'}"><span aria-hidden="true">${up ? '▲' : '▼'}</span>${esc(money ? qar(Math.abs(d)) : Math.abs(d))} <span class="sr">${up ? 'up' : 'down'}</span> vs ${esc(lm)}</span>`; };
  function kpiRow(k) {
    return `<div class="kpis">
      <div class="kpi hero"><span class="l">Paying clients</span><span class="v">${k.won[0]}</span>${delta(k.won[0], k.won[1], 0, k.lm)}</div>
      <div class="kpi"><span class="l">Monthly recurring revenue</span><span class="v">${esc(qar(k.mrr[0]))}</span>${delta(k.mrr[0], k.mrr[1], 1, k.lm)}</div>
      <div class="kpi"><span class="l">Cash in this month</span><span class="v">${esc(qar(k.month[0]))}</span>${delta(k.month[0], k.month[1], 1, k.lm)}</div>
      <div class="kpi"><span class="l">Cash in since launch</span><span class="v">${esc(qar(k.total[0]))}</span>${delta(k.total[0], k.total[1], 1, 'end of ' + k.lm)}</div>
      <div class="kpi"><span class="l">Ready to pay now</span><span class="v">${k.pay[0]}</span>${delta(k.pay[0], k.pay[1], 0, k.lm)}</div></div>`;
  }
  function productsStrip() {
    return `<section class="sec"><h2>Products</h2><div class="prods">${APPS.filter(([k]) => k !== 'buyer').map(([k, lab], i) => { const ls2 = D.leads.filter((l) => l.app === k); const paying = ls2.filter((l) => l.status === 'won').length; const cash = D.ledger.filter((p) => p.app === k).reduce((s, p) => s + p.amount, 0);
      return `<a class="prod${i === 0 ? ' flag' : ''}" href="#pipeline" data-goapp="${k}">${i === 0 ? '<span class="flagtag">Flagship</span>' : ''}<b>${esc(lab)}</b><span class="small mute">${plural(ls2.length, 'lead')} · ${paying} paying</span><span class="small mute num">${esc(qar(cash))} in</span></a>`; }).join('')}</div></section>`;
  }
  function alertCard() {
    const al = (D.alerts || []).slice().sort((x, y) => x.t - y.t); if (!al.length) return '';
    return `<section class="alert" role="alert"><h2>Check this: your sign-in was changed</h2><ul>${al.map((a) => `<li>${a.act === 'reset' ? 'The PIN was reset' : 'Sign-in was set up'} from the admin device on ${esc(tfull(a.t))}${a.ua ? ' · ' + esc(a.ua) : ''}${a.cc ? ' · ' + esc(a.cc) : ''}</li>`).join('')}</ul><p>This happened since your previous sign-in. If it was you, there is nothing to do. If not: on your admin phone, reset the PIN now and then sign out all devices.</p><a class="btn" href="#audit">Open the audit trail</a></section>`;
  }
  function securityCard() {
    const keys = AUD ? AUD.items.filter((a) => ['signin_ok', 'setup', 'reset', 'reset_refused', 'pin_change', 'signout_all', 'import'].includes(a.act) && !(a.act === 'import' && !a.counts && !/^replace/.test(a.note || ''))).slice(0, 6) : null;
    return `<section class="card"><div class="card-h"><div><h2>Sign-ins and security</h2><p>Kept separately, so a flood of failed tries can’t push these out.</p></div></div>${keys ? keys.length ? `<ul class="journal">${keys.map((a) => `<li><div><div class="d">${esc(tfull(a.t))}</div><div>${esc(actLabel(a))}${a.ua ? ' · ' + esc(a.ua) : ''}${a.cc ? ' · ' + esc(a.cc) : ''}</div></div></li>`).join('')}</ul>` : '<div class="empty">Nothing yet.</div>' : '<div class="empty">Loading…</div>'}</section>`;
  }
  function recentCard() {
    const items = AUD ? AUD.items.slice(0, 7) : null;
    return `<section class="card"><div class="card-h"><div><h2>Recent activity</h2><p>From the audit trail.</p></div><a class="btn sm" href="#audit">Open audit</a></div>${items ? items.length ? `<ul class="journal">${items.map((a) => `<li><div><div class="d">${esc(ago(a.t))} · ${esc(a.by)}</div><div>${esc(actLabel(a))}${a.label ? ': <bdi dir="auto">' + esc(a.label) + '</bdi>' : ''}</div></div></li>`).join('')}</ul>` : '<div class="empty">Nothing yet.</div>' : '<div class="empty">Loading…</div>'}</section>`;
  }
  function overviewHTML() {
    const k = kpis(); const n = new Date();
    const contacted = D.leads.filter((l) => l.status !== 'new').length;
    return `<div class="ph"><div><h1>Overview</h1><p>${esc(n.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))} · ${plural(D.leads.length, 'lead')}, ${contacted} contacted</p></div><div class="acts"><a class="btn p" href="#money" data-focus="pay">Record a payment</a></div></div>
      ${alertCard()}${kpiRow(k)}
      <div class="grid g2">${revenueCard()}${funnelCard()}${byAppCard()}${movesCard()}${heatCard()}${renewCard()}${recentCard()}${securityCard()}</div>
      ${productsStrip()}`;
  }

  /* ---------- Pipeline ---------- */
  const PF = { app: ls.get('hq.app', 'all'), stage: '', q: '', lang: ls.get('hq.lang', 'en') === 'ar' ? 'ar' : 'en' };
  function msgFor(l, lang) { const t = content('templates'); const s = t && t[lang || PF.lang] && t[lang || PF.lang][l.app]; return s ? s.replace(/\{name\}/g, l.name || '').replace(/\{apps\}/g, l.apps || '') : ''; }
  function leadCard(l) {
    const wa = String(l.wa || '').replace(/\D/g, ''); const m = msgFor(l); const src = /^https:\/\//.test(l.link || '') ? l.link : '';
    return `<article class="lead st-${esc(l.status)}" data-id="${esc(l.id)}">
      <header><h3 dir="auto"><bdi>${esc(l.name)}</bdi></h3><span class="tag">${esc(appName(l.app))}</span></header>
      <div class="meta" dir="auto">${esc(l.area || '')}${l.contact ? ` · <span class="num" dir="ltr">${esc(l.contact)}</span>` : ''}</div>
      ${l.why ? `<p class="why" dir="auto">${esc(l.why)}</p>` : ''}${l.also ? `<div class="also" dir="auto">${esc(l.also)}</div>` : ''}
      <div class="acts">${wa && m ? `<a class="btn wa sm" target="_blank" rel="noopener noreferrer" href="https://wa.me/${wa}?text=${encodeURIComponent(m)}">WhatsApp${PF.lang === 'ar' ? ' (AR)' : ''}</a>` : wa ? `<a class="btn wa sm" target="_blank" rel="noopener noreferrer" href="https://wa.me/${wa}">WhatsApp</a>` : ''}${src ? `<a class="btn sm" target="_blank" rel="noopener noreferrer" href="${esc(src)}">${wa ? 'Source' : 'Find contact'}</a>` : ''}${m ? `<button class="btn sm" type="button" data-copy="${esc(l.id)}">Copy message</button>` : ''}</div>
      ${m ? `<details class="msg"><summary>Preview message</summary><p class="msgtext${PF.lang === 'ar' ? ' ar' : ''}" dir="${PF.lang === 'ar' ? 'rtl' : 'ltr'}" lang="${PF.lang}">${esc(m)}</p></details>` : ''}
      <div class="row2"><div><label class="sr" for="st-${esc(l.id)}">Stage</label><select id="st-${esc(l.id)}" data-st="${esc(l.id)}">${STAGES.map(([k, lab]) => `<option value="${k}"${k === l.status ? ' selected' : ''}>${lab}</option>`).join('')}</select></div>
        <div><label class="sr" for="nt-${esc(l.id)}">Note</label><textarea id="nt-${esc(l.id)}" data-nt="${esc(l.id)}" rows="1" dir="auto" maxlength="1000" placeholder="Note: who replied, what they said">${esc(l.note || '')}</textarea></div></div>
      <div class="foot"><span>Updated ${esc(ago(l.updated || l.created))}</span><button class="link" type="button" data-edit="leads:${esc(l.id)}">Edit</button></div></article>`;
  }
  function filteredLeads() {
    const q = PF.q.trim().toLowerCase();
    return D.leads.filter((l) => (PF.app === 'all' || l.app === PF.app) && (!PF.stage || l.status === PF.stage) && (!q || [l.name, l.area, l.contact, l.note, l.why].join(' ').toLowerCase().includes(q))).sort((a, b) => (a.order || 0) - (b.order || 0) || String(a.name).localeCompare(String(b.name)));
  }
  function pipelineHTML() {
    const n = (k) => D.leads.filter((l) => l.status === k).length; const tot = D.leads.length || 1; const rows = filteredLeads();
    return `<div class="ph"><div><h1>Pipeline</h1><p>${plural(D.leads.length, 'lead')}, ${D.leads.length - n('new')} contacted, ${n('paid') + n('won')} ready to pay or paying</p></div><div class="acts"><button class="btn p" type="button" data-new="leads">Add a lead</button></div></div>
      <div class="stages" role="group" aria-label="Filter by stage">${STAGES.map(([k, lab]) => `<button type="button" class="stg ${k}" data-stage="${k}" aria-pressed="${PF.stage === k}"><b>${n(k)}</b><span>${lab}</span><span class="bar"><i data-w="${Math.round((n(k) / tot) * 100)}" data-color="${k}"></i></span></button>`).join('')}</div>
      <div class="filters"><div class="chips" role="group" aria-label="Filter by app">${[['all', 'All']].concat(APPS).map(([k, lab]) => `<button type="button" class="chip" data-app="${k}" aria-pressed="${PF.app === k}">${esc(lab)} <span class="n">${k === 'all' ? D.leads.length : D.leads.filter((l) => l.app === k).length}</span></button>`).join('')}</div></div>
      <div class="tools"><div><label class="sr" for="lq">Search leads</label><input id="lq" type="search" placeholder="Search name, area, note…" value="${esc(PF.q)}"></div>
        <div class="seg" role="group" aria-label="Message language"><button type="button" data-lang="en" aria-pressed="${PF.lang === 'en'}">English</button><button type="button" data-lang="ar" aria-pressed="${PF.lang === 'ar'}" lang="ar">العربية</button></div></div>
      <div class="leads" id="leadlist">${rows.length ? rows.map(leadCard).join('') : `<div class="empty">${D.leads.length ? 'No leads match. Clear the search or tap the stage again to show all.' : 'No leads yet. Add the first one.'}</div>`}</div>
      ${playbookHTML()}`;
  }
  function prose(text) {
    const out = []; let list = null;
    const close = () => { if (list) { out.push(`<${list.t}>${list.items.map((x) => `<li>${esc(x)}</li>`).join('')}</${list.t}>`); list = null; } };
    for (const raw of String(text || '').split('\n')) { const line = raw.trim(); let m;
      if (!line) { close(); continue; }
      if ((m = /^[-•]\s+(.*)$/.exec(line))) { if (!list || list.t !== 'ul') { close(); list = { t: 'ul', items: [] }; } list.items.push(m[1]); continue; }
      if ((m = /^\d+[.)]\s+(.*)$/.exec(line))) { if (!list || list.t !== 'ol') { close(); list = { t: 'ol', items: [] }; } list.items.push(m[1]); continue; }
      close(); if (line.length < 48 && !/[.:!?]$/.test(line)) out.push(`<h4>${esc(line)}</h4>`); else out.push(`<p>${esc(line)}</p>`); }
    close(); return out.join('');
  }
  function playbookHTML() {
    const pr = content('prices'); const secs = D.content.filter((c) => !['templates', 'prices', 'a11y'].includes(c.id)).sort((a, b) => (a.order || 0) - (b.order || 0));
    return `<section class="sec"><h2>Playbook</h2>
      ${pr ? `<section class="card"><div class="card-h"><div><h3>${esc(pr.title || 'Prices')}</h3><p>${esc(pr.body || '')}</p></div></div>${table(['App', 'Who pays', 'List price', 'Founding offer', 'Why this price'], (pr.rows || []).map((r) => [`<b>${esc(r.app)}</b>`, esc(r.who), `<span class="num">${esc(r.list)}</span>`, `<span class="num">${esc(r.offer)}</span>`, esc(r.why)]), 'stack', 'Prices to offer')}</section>` : ''}
      <div class="playbook sec">${secs.map((c) => `<section class="card"><div class="card-h"><h3>${esc(c.title)}</h3><button class="link" type="button" data-edit="content:${esc(c.id)}">Edit</button></div><div class="prose">${prose(c.body)}</div></section>`).join('')}</div></section>`;
  }

  /* ---------- Money ---------- */
  function payForm() {
    const opts = [...D.leads].filter((l) => l.app !== 'buyer').sort((a, b) => ({ paid: 0, won: 1, interested: 2 }[a.status] ?? 9) - ({ paid: 0, won: 1, interested: 2 }[b.status] ?? 9) || String(a.name).localeCompare(String(b.name)));
    return `<section class="card" id="paycard"><div class="card-h"><div><h2>Record a payment</h2><p>Saves to the ledger, marks the client as Paying and adds a journal entry.</p></div></div>
      <form id="f-pay" class="payform" novalidate>
        <div><label class="f" for="pd">Date</label><input id="pd" name="date" type="date" value="${today()}" required></div>
        <div><label class="f" for="pa">Amount (QAR)</label><input id="pa" name="amount" inputmode="decimal" placeholder="0.00" autocomplete="off" required></div>
        <div class="full"><label class="f" for="pl">Client</label><select id="pl" name="lead"><option value="">Other / not in the list</option>${opts.map((l) => `<option value="${esc(l.id)}">${esc(l.name)}${l.status === 'paid' ? ' (ready to pay)' : l.status === 'won' ? ' (paying)' : ''}</option>`).join('')}</select></div>
        <div><label class="f" for="pp">App</label><select id="pp" name="app">${PAY_APPS.map(([k, lab]) => `<option value="${k}">${esc(lab)}</option>`).join('')}</select></div>
        <div><label class="f" for="pm">Months</label><input id="pm" name="months" type="number" min="0" max="36" value="1" inputmode="numeric"></div>
        <div class="full"><label class="f" for="pw">Method</label><select id="pw" name="method">${METHODS.map(([k, lab]) => `<option value="${k}">${lab}</option>`).join('')}</select></div>
        <div class="full"><label class="f" for="pn">Licence code or note</label><input id="pn" name="note" maxlength="200" placeholder="AL-XXXX-XXXX-XXXX" autocomplete="off"></div>
        <p class="err full" id="err" role="alert"></p>
        <button class="btn p block full" type="submit">Save payment</button></form></section>`;
  }
  function moneyHTML() {
    const k = kpis(); const rows = [...D.ledger].sort((a, b) => String(b.date).localeCompare(String(a.date)) || b.created - a.created); const total = rows.reduce((s, p) => s + p.amount, 0); const due = renewals(30).length;
    return `<div class="ph"><div><h1>Money</h1><p>Every payment received, in QAR. Stored as whole cents.</p></div></div>
      <div class="kpis"><div class="kpi hero"><span class="l">Cash in this month</span><span class="v">${esc(qar(k.month[0]))}</span>${delta(k.month[0], k.month[1], 1, k.lm)}</div>
        <div class="kpi"><span class="l">Monthly recurring revenue</span><span class="v">${esc(qar(k.mrr[0]))}</span>${delta(k.mrr[0], k.mrr[1], 1, k.lm)}</div>
        <div class="kpi"><span class="l">Cash in since launch</span><span class="v">${esc(qar(total))}</span><span class="d">${plural(rows.length, 'payment')}</span></div>
        <div class="kpi"><span class="l">Paying clients</span><span class="v">${k.won[0]}</span>${delta(k.won[0], k.won[1], 0, k.lm)}</div>
        <div class="kpi"><span class="l">Renewals due in 30 days</span><span class="v">${due}</span><span class="d">${due ? 'See the list below' : 'Nothing due'}</span></div></div>
      <div class="grid g2">${revenueCard('Revenue over time')}${payForm()}${renewCard()}</div>
      <section class="sec card"><div class="card-h"><div><h2>Ledger</h2><p>${plural(rows.length, 'payment')} · ${esc(qar(total))}</p></div></div>
        ${rows.length ? `<div class="tw" tabindex="0" role="region" aria-label="Ledger: all payments"><table class="stack"><thead><tr><th>Date</th><th>Client</th><th>App</th><th class="r">Months</th><th class="r">Amount</th><th>Method</th><th>Note</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${rows.map((p) => { const l = p.lead && L(p.lead);
          return `<tr><td data-l="Date" class="num">${esc(tdate(payT(p)))}</td><td data-l="Client" dir="auto"><bdi>${esc(l ? l.name : '—')}</bdi></td><td data-l="App">${esc(appName(p.app))}</td><td data-l="Months" class="r num">${p.months || '—'}</td><td data-l="Amount" class="r num"><b>${esc(qar(p.amount))}</b></td><td data-l="Method">${esc(ML[p.method] || p.method || '')}</td><td data-l="Note">${esc(p.note || '')}</td><td data-l=""><button class="link" type="button" data-del="ledger:${esc(p.id)}">Delete</button></td></tr>`; }).join('')}</tbody><tfoot><tr><td colspan="4">Total</td><td class="r num">${esc(qar(total))}</td><td colspan="3"></td></tr></tfoot></table></div>` : '<div class="empty">No payments yet. The first one goes here when a client pays.</div>'}</section>`;
  }
  async function submitPayment(f, err, busy) {
    const E = f.elements; const raw = String(E.amount.value || '').replace(/[, ]/g, ''); if (/^\d*\.\d{3,}$/.test(raw)) { err.textContent = 'Amounts are kept in whole dirhams and fils: use at most 2 decimals.'; E.amount.focus(); return; }
    const amount = toCents(raw); if (!(amount > 0)) { err.textContent = 'Type the amount in QAR, for example 39 or 39.50.'; E.amount.focus(); return; }
    if (!E.date.value) { err.textContent = 'Pick the date.'; return; }
    busy(true); err.textContent = '';
    try { const r = await call('POST', 'payment', { date: E.date.value, lead: E.lead.value, app: E.app.value, months: +E.months.value || 0, amount, method: E.method.value, note: E.note.value });
      merge(r.recs); const l = E.lead.value && L(E.lead.value); toast(`Saved: ${qar(amount)}${l ? ' from ' + l.name : ''}.`); render(); auditChanged(); }
    catch (x) { busy(false); err.textContent = x.code === 'amount_cents' ? 'Amounts are kept in whole dirhams and fils: use at most 2 decimals.' : errMsg(x); }
  }

  /* ---------- Team & journal ---------- */
  const JF = { who: '', n: 30 };
  function teamHTML() {
    const week = Date.now() - 7 * DAY; const logs = [...D.log].sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const list = logs.filter((x) => !JF.who || String(x.employee).toLowerCase() === JF.who.toLowerCase());
    return `<div class="ph"><div><h1>Team & journal</h1><p>Every employee ends their work with a journal entry. ${plural(D.log.filter((x) => Date.parse(x.date) > week).length, 'entry').replace('entrys', 'entries')} this week.</p></div><div class="acts"><button class="btn p" type="button" data-new="log">Write an entry</button></div></div>
      <div class="team">${TEAM.map(([name, role, ini, boss]) => { const mine = logs.filter((x) => String(x.employee || '').toLowerCase() === name.toLowerCase()); const last = mine[0]; const wk = mine.filter((x) => Date.parse(x.date) > week).length;
        return `<article class="mate${boss ? ' boss' : ''}"><div class="who"><span class="av" aria-hidden="true">${esc(ini)}</span><div><h3>${esc(name)}</h3><div class="small mute">${esc(role)}</div></div></div>${last ? `<div class="small">${esc(last.what)}</div><div class="tiny mute">${esc(tdate(last.date))} · ${wk} this week · ${mine.length} in total</div>` : '<div class="tiny mute">No journal entries yet</div>'}</article>`; }).join('')}</div>
      <div class="grid g2 sec">${heatCard()}
      <section class="card"><div class="card-h"><div><h2>Company journal</h2><p>${plural(list.length, 'entry').replace('entrys', 'entries')}</p></div><div><label class="sr" for="jw">Show entries by</label><select id="jw"><option value="">Everyone</option>${TEAM.map(([n]) => `<option${JF.who === n ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></div></div>
        ${list.length ? `<ul class="journal">${list.slice(0, JF.n).map((x) => `<li><div><div class="d">${esc(tdate(x.date))} · <b>${esc(x.employee)}</b></div><div dir="auto">${esc(x.what)}</div>${x.why ? `<div class="small mute" dir="auto">Why: ${esc(x.why)}</div>` : ''}${x.result ? `<div class="small mute" dir="auto">${esc(x.result)}</div>` : ''}${x.next ? `<div class="nx" dir="auto">Next: ${esc(x.next)}</div>` : ''}</div><div><button class="link" type="button" data-edit="log:${esc(x.id)}">Edit</button></div></li>`).join('')}</ul>${list.length > JF.n ? '<button class="btn block" type="button" data-more="journal">Show more</button>' : ''}` : '<div class="empty">Nothing written yet.</div>'}</section></div>`;
  }

  /* ---------- Ideas ---------- */
  const IST = ['untested', 'testing', 'proven', 'building', 'shipped', 'dropped'];
  function ideasHTML() {
    const list = [...D.ideas].sort((a, b) => (b.score || 0) - (a.score || 0) || b.created - a.created);
    return `<div class="ph"><div><h1>Ideas</h1><p>New product and feature ideas, scored 0 to 10 by evidence. AuressNext keeps this board.</p></div><div class="acts"><button class="btn p" type="button" data-new="ideas">Add an idea</button></div></div>
      <section class="card">${list.length ? list.map((i) => `<div class="idea"><div class="score">${esc(i.score ?? '–')}<small>score</small></div><div><h3 dir="auto">${esc(i.title)}</h3><p class="small mute" dir="auto">${esc(i.problem || '')}</p><p class="tiny mute">${i.owner ? esc(i.owner) + ' · ' : ''}added ${esc(tdate(i.created))}</p>
        <div class="ctl"><label class="sr" for="is-${esc(i.id)}">Score</label><select id="is-${esc(i.id)}" data-iscore="${esc(i.id)}">${Array.from({ length: 11 }, (_, n) => `<option value="${n}"${n === i.score ? ' selected' : ''}>Score ${n}</option>`).join('')}</select>
        <label class="sr" for="it-${esc(i.id)}">Status</label><select id="it-${esc(i.id)}" data-istatus="${esc(i.id)}">${[...new Set(IST.concat(i.status ? [i.status] : []))].map((s) => `<option${s === i.status ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>
        <button class="link" type="button" data-edit="ideas:${esc(i.id)}">Edit</button></div></div></div>`).join('') : '<div class="empty">No ideas yet. Ask @auressnext what to build next.</div>'}</section>`;
  }

  /* ---------- Accessibility apps (research by AuressAM, decisions by the Founder) ----------
     Data: content record 'a11y' (summary, market, roadmap, funding, sources) + one 'a11y' record per app.
     Research is refreshed only by deploy-business-admin.sh --content-only; the Founder changes status and note here.
     Every change is in the audit trail. This view has its own language switch (EN, AR right to left, FR). */
  const AX_ST = ['idea', 'approved', 'building', 'live', 'dropped'];
  const AXT = {
    en: { title: 'Accessibility apps', sub: '{n} app ideas for people with disabilities, researched worldwide', by: 'Research by {who}', dated: 'file dated {d}', loaded: 'loaded {t} by {who}', lang: 'Language', summary: 'Summary', market: 'Market', moreFig: 'Show all {n} figures', fewer: 'Show fewer', apps: 'Apps', all: 'All', phase: 'Phase', phAll: 'All phases', now: 'Now', next: 'Next', later: 'Later', sort: 'Sort', sFit: 'Best fit first', sRoad: 'Roadmap order', sEffort: 'Smallest build first', fit: 'Fit', fitOf: 'Fit {n} of 5', S: 'Small build', M: 'Medium build', L: 'Large build', idea: 'Idea', approved: 'Approved', building: 'Building', live: 'Live', dropped: 'Dropped', noMatch: 'No apps match. Choose All to see every app.', open: 'Details', ext: 'Builds on {x}', stale: 'Not in the latest research', added: 'Added {t} by {who}', changed: 'Changed {t} by {who}', roadmap: 'Roadmap', board: 'Now, next, later', timeline: 'By period', funding: 'Funding and grants', sources: 'Sources', allSrc: 'All {n} sources', empty: 'No research loaded yet. When AuressAM’s research is loaded it shows here, and every change goes into the audit trail.', decision: 'Your decision', statusL: 'Status', note: 'Your note', saveNote: 'Save note', notePh: 'Why, next step, who to call…', users: 'Who it is for', problem: 'Problem', solution: 'What we would build', gap: 'Gap in the market', competitors: 'Competitors', price: 'Price', unver: 'Unverified', pricing: 'How we would charge', buyers: 'Who pays', risk: 'Risks', milestones: 'Milestones', history: 'History of this app', histEmpty: 'No changes yet.', loading: 'Loading…', audit: 'Open in the audit trail', saved: 'Saved', statusSet: 'Status: {s}', srcNote: 'The research text is in English.', kApps: 'Apps researched', kNow: 'In “Now”', kGo: 'Approved or building', kLive: 'Live', allApps: 'All apps', fundL: 'Funding', close: 'Close', nothing: 'Nothing planned here yet.', source: 'Source', goal: 'Goal', hImp: 'Added from the research', hUpd: 'Changed' },
    ar: { title: 'تطبيقات الإتاحة', sub: '{n} فكرة تطبيق لذوي الإعاقة، من بحث في الأسواق حول العالم', by: 'البحث من إعداد {who}', dated: 'تاريخ الملف {d}', loaded: 'حُمّل {t} بواسطة {who}', lang: 'اللغة', summary: 'الملخص', market: 'السوق', moreFig: 'عرض كل الأرقام ({n})', fewer: 'عرض أقل', apps: 'التطبيقات', all: 'الكل', phase: 'المرحلة', phAll: 'كل المراحل', now: 'الآن', next: 'التالي', later: 'لاحقًا', sort: 'الترتيب', sFit: 'الأنسب أولًا', sRoad: 'ترتيب خارطة الطريق', sEffort: 'الأسهل بناءً أولًا', fit: 'الملاءمة', fitOf: 'الملاءمة {n} من 5', S: 'بناء صغير', M: 'بناء متوسط', L: 'بناء كبير', idea: 'فكرة', approved: 'موافَق عليه', building: 'قيد البناء', live: 'منشور', dropped: 'متروك', noMatch: 'لا توجد تطبيقات مطابقة. اختر «الكل» لعرض كل التطبيقات.', open: 'التفاصيل', ext: 'يبني على {x}', stale: 'غير موجود في أحدث بحث', added: 'أُضيف {t} بواسطة {who}', changed: 'عُدّل {t} بواسطة {who}', roadmap: 'خارطة الطريق', board: 'الآن، التالي، لاحقًا', timeline: 'حسب الفترة', funding: 'التمويل والمنح', sources: 'المصادر', allSrc: 'كل المصادر ({n})', empty: 'لم يُحمَّل أي بحث بعد. عند تحميل بحث AuressAM يظهر هنا، ويُسجَّل كل تغيير في سجل التدقيق.', decision: 'قرارك', statusL: 'الحالة', note: 'ملاحظتك', saveNote: 'حفظ الملاحظة', notePh: 'السبب، الخطوة التالية، بمن نتصل…', users: 'لمن هو', problem: 'المشكلة', solution: 'ما سنبنيه', gap: 'الفجوة في السوق', competitors: 'المنافسون', price: 'السعر', unver: 'غير مؤكد', pricing: 'كيف نحصّل المال', buyers: 'من يدفع', risk: 'المخاطر', milestones: 'المحطات', history: 'سجل هذا التطبيق', histEmpty: 'لا تغييرات بعد.', loading: 'جارٍ التحميل…', audit: 'فتح في سجل التدقيق', saved: 'تم الحفظ', statusSet: 'الحالة: {s}', srcNote: 'نص البحث باللغة الإنجليزية.', kApps: 'تطبيقات مدروسة', kNow: 'في مرحلة «الآن»', kGo: 'موافَق عليها أو قيد البناء', kLive: 'منشورة', allApps: 'كل التطبيقات', fundL: 'التمويل', close: 'إغلاق', nothing: 'لا شيء مخطط هنا بعد.', source: 'المصدر', goal: 'الهدف', hImp: 'أُضيف من البحث', hUpd: 'عُدّل' },
    fr: { title: 'Applications d’accessibilité', sub: '{n} idées d’applications pour les personnes handicapées, étudiées dans le monde entier', by: 'Recherche par {who}', dated: 'fichier du {d}', loaded: 'chargée le {t} par {who}', lang: 'Langue', summary: 'Résumé', market: 'Marché', moreFig: 'Voir les {n} chiffres', fewer: 'Voir moins', apps: 'Applications', all: 'Toutes', phase: 'Phase', phAll: 'Toutes les phases', now: 'Maintenant', next: 'Ensuite', later: 'Plus tard', sort: 'Tri', sFit: 'Meilleure adéquation', sRoad: 'Ordre de la feuille de route', sEffort: 'Plus simple à construire', fit: 'Adéquation', fitOf: 'Adéquation {n} sur 5', S: 'Petit chantier', M: 'Chantier moyen', L: 'Gros chantier', idea: 'Idée', approved: 'Approuvée', building: 'En construction', live: 'En ligne', dropped: 'Abandonnée', noMatch: 'Aucune application ne correspond. Choisissez « Toutes » pour tout voir.', open: 'Détails', ext: 'S’appuie sur {x}', stale: 'Absente de la dernière recherche', added: 'Ajoutée le {t} par {who}', changed: 'Modifiée le {t} par {who}', roadmap: 'Feuille de route', board: 'Maintenant, ensuite, plus tard', timeline: 'Par période', funding: 'Financements et subventions', sources: 'Sources', allSrc: 'Les {n} sources', empty: 'Aucune recherche chargée pour l’instant. Dès que la recherche d’AuressAM est chargée, elle s’affiche ici, et chaque changement va dans le journal d’audit.', decision: 'Votre décision', statusL: 'Statut', note: 'Votre note', saveNote: 'Enregistrer la note', notePh: 'Pourquoi, prochaine étape, qui appeler…', users: 'Pour qui', problem: 'Problème', solution: 'Ce que nous construirions', gap: 'Manque sur le marché', competitors: 'Concurrents', price: 'Prix', unver: 'Non vérifié', pricing: 'Comment nous facturerions', buyers: 'Qui paie', risk: 'Risques', milestones: 'Étapes', history: 'Historique de cette application', histEmpty: 'Aucun changement pour l’instant.', loading: 'Chargement…', audit: 'Ouvrir dans le journal d’audit', saved: 'Enregistré', statusSet: 'Statut : {s}', srcNote: 'Le texte de la recherche est en anglais.', kApps: 'Applications étudiées', kNow: 'En « Maintenant »', kGo: 'Approuvées ou en construction', kLive: 'En ligne', allApps: 'Toutes les applications', fundL: 'Financement', close: 'Fermer', nothing: 'Rien de prévu ici pour l’instant.', source: 'Source', goal: 'Objectif', hImp: 'Ajoutée depuis la recherche', hUpd: 'Modifiée' },
  };
  const AXCAT = {
    speech: ['Speech and communication', 'النطق والتواصل', 'Parole et communication'], neuro: ['Neurodivergent', 'التنوع العصبي', 'Neurodiversité'], mobility: ['Mobility', 'الحركة', 'Mobilité'],
    carers: ['Carers', 'مقدّمو الرعاية', 'Aidants'], hearing: ['Deaf and hard of hearing', 'الصم وضعاف السمع', 'Sourds et malentendants'], vision: ['Blind and low vision', 'المكفوفون وضعاف البصر', 'Aveugles et malvoyants'],
    cognitive: ['Cognitive', 'الإدراك', 'Cognitif'], education: ['Education', 'التعليم', 'Éducation'], employment: ['Work and hiring', 'العمل والتوظيف', 'Emploi'], other: ['Other', 'أخرى', 'Autre'],
  };
  const AXI = { speech: '<path d="M4 5h16v10H9l-5 4z"/><path d="M8 9h8M8 12h5"/>', neuro: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><path d="M13 16.5h7M16.5 13v7"/>', mobility: '<circle cx="12" cy="4.5" r="1.8"/><path d="M12 7v6h5l2 5M12 10h4"/><path d="M9.5 11a5 5 0 1 0 6.2 6.6"/>', carers: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>', hearing: '<path d="M7 9a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-5.5 1.6"/><path d="M10 9.5a2 2 0 0 1 4 0"/>', vision: '<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/>', cognitive: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>', education: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5"/>', employment: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>', other: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>' };
  const AXL = { lang: ['en', 'ar', 'fr'].includes(ls.get('hq.axlang', 'en')) ? ls.get('hq.axlang', 'en') : 'en', cat: 'all', phase: 'all', sort: ls.get('hq.axsort', 'fit'), rm: ls.get('hq.axrm', 'board'), figs: false };
  const axT = (k, v) => String((AXT[AXL.lang] || AXT.en)[k] ?? AXT.en[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => (v && v[x] != null ? v[x] : ''));
  const axLoc = () => ({ en: 'en-GB', ar: 'ar-QA-u-nu-latn', fr: 'fr-FR' })[AXL.lang];
  const axDate = (t) => { const d = new Date(t); return isNaN(d) ? '' : d.toLocaleDateString(axLoc(), { day: 'numeric', month: 'short', year: 'numeric' }); };
  const axWhen = (t) => axDate(t) + ', ' + new Date(t).toLocaleTimeString(axLoc(), { hour: '2-digit', minute: '2-digit' });
  const axCat = (c) => { const r = AXCAT[c]; return r ? r[{ en: 0, ar: 1, fr: 2 }[AXL.lang]] : c ? c.charAt(0).toUpperCase() + c.slice(1) : axT('other'); };
  const axIco = (c) => `<svg class="axi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${AXI[c] || AXI.other}</svg>`;
  const axApps = () => (D.a11y || []);
  const axBlock = () => (D.content || []).find((c) => c.id === 'a11y');
  const axApp = (id) => axApps().find((a) => a.id === id);
  const axHost = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
  const axLink = (u, label) => (/^https:\/\//.test(u || '') ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" dir="auto">${esc(label || axHost(u))}<span class="sr"> (opens a new tab)</span><span aria-hidden="true"> ↗</span></a>` : esc(label || u || ''));
  const AXEXT = { omnisports: 'OmniSports', football: 'OmniSports', mawid: 'Mawid', souq: 'Souq Link', fatoora: 'Fatoora Lite', padel: 'CuatroPadel', cricket: 'Over-by-Over', beenatna: 'Beenatna', digisports: 'DigiSports' };
  const axExt = (x) => AXEXT[String(x || '').toLowerCase()] || appName(x);
  const axUnver = (p) => /not checked|to verify|unverified|unknown|tbc/i.test(p || '');
  const axShort = (n) => String(n || '').split(/\s+[-–—]\s+|\s+\(/)[0];
  const axFit = (n) => `<span class="fitm" role="img" aria-label="${esc(axT('fitOf', { n: n || 0 }))}">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= (n || 0) ? 'on' : ''}"></i>`).join('')}</span>`;
  const axStPill = (s) => `<span class="axst x-${esc(s || 'idea')}">${esc(axT(s || 'idea'))}</span>`;
  const axPh = (p) => `<span class="axph ${esc(p || 'later')}">${esc(axT(p || 'later'))}</span>`;
  const axWho = (w) => esc(String(w || '—').replace(/ \(research\)$/, AXL.lang === 'en' ? ' (research)' : ''));
  const axTrace = (r) => `${esc(axT('added', { t: axDate(r.created), who: '' }))}<b>${axWho(r.cBy || 'Import')}</b>${r.updated && r.updated !== r.created && r.v > 1 ? ` · ${esc(axT('changed', { t: axWhen(r.updated), who: '' }))}<b>${axWho(r.upBy)}</b>` : ''}`;
  function axSorted(list) {
    const ef = { S: 1, M: 2, L: 3 };
    return [...list].sort((a, b) => (AXL.sort === 'road' ? 0 : AXL.sort === 'effort' ? (ef[a.effort] || 4) - (ef[b.effort] || 4) || (b.fit || 0) - (a.fit || 0) : (b.fit || 0) - (a.fit || 0)) || (a.order || 0) - (b.order || 0));
  }
  function axCard(a) {
    return `<article class="axc${a.status === 'dropped' ? ' is-dropped' : ''}${a.stale ? ' is-stale' : ''}">
      <div class="axc-top"><span class="axcat">${axIco(a.category)}${esc(axCat(a.category))}</span>${axPh(a.phase)}</div>
      <h3 dir="auto"><button type="button" class="axopen" data-ax="open|${esc(a.id)}"><bdi>${esc(a.name)}</bdi></button></h3>
      <p class="axp" dir="auto">${esc(a.problem || a.solution || '')}</p>
      <div class="axmeta">${axFit(a.fit)}${a.effort ? `<span class="pill">${esc(axT(a.effort))}</span>` : ''}${axStPill(a.status)}${a.extends ? `<span class="pill good">${esc(axT('ext', { x: axExt(a.extends) }))}</span>` : ''}${a.stale ? `<span class="pill warn">${esc(axT('stale'))}</span>` : ''}</div>
      ${a.note ? `<p class="axnote" dir="auto">${esc(a.note)}</p>` : ''}
      <div class="axfoot">${axTrace(a)}</div></article>`;
  }
  function axItem(text) {
    const m = /^([a-z0-9][a-z0-9_.-]*):\s*(.*)$/i.exec(String(text || '')); const a = m && axApp(m[1]);
    if (a) return `<li><button type="button" class="axchip" data-ax="open|${esc(a.id)}">${esc(axShort(a.name))}</button> <span dir="auto">${esc(m[2])}</span></li>`;
    if (m && /^(all|funding)$/i.test(m[1])) return `<li><span class="axchip ${m[1].toLowerCase()}">${esc(m[1].toLowerCase() === 'all' ? axT('allApps') : axT('fundL'))}</span> <span dir="auto">${esc(m[2])}</span></li>`;
    return `<li dir="auto">${esc(text)}</li>`;
  }
  function accessHTML() {
    const b = axBlock(); const apps = axApps(); const head = `<div class="ph"><div><h1>${esc(axT('title'))}</h1><p>${b || apps.length ? esc(axT('sub', { n: apps.filter((a) => !a.stale).length })) : ''}</p></div>
      <div class="acts"><div class="seg" role="group" aria-label="${esc(axT('lang'))}">${[['en', 'English'], ['ar', 'العربية'], ['fr', 'Français']].map(([k, l]) => `<button type="button" data-ax="lang|${k}" lang="${k}" aria-pressed="${AXL.lang === k}">${l}</button>`).join('')}</div></div></div>`;
    if (!b && !apps.length) return head + `<div class="empty">${esc(axT('empty'))}</div>`;
    const cats = [...new Set(apps.map((a) => a.category || 'other'))];
    const list = axSorted(apps.filter((a) => (AXL.cat === 'all' || (a.category || 'other') === AXL.cat) && (AXL.phase === 'all' || a.phase === AXL.phase)));
    const n = (f) => apps.filter(f).length; const mk = (b && b.market) || []; const figs = AXL.figs ? mk : mk.slice(0, 6);
    const ph = ['now', 'next', 'later'];
    return head + `
      <section class="card axhero"><div class="axhero-t"><h2>${esc(axT('summary'))}</h2>
        ${b ? `<p class="axby">${esc(axT('by', { who: '' }))}<b>${esc(b.src || 'AuressAM')}</b>${b.rdate ? ' · ' + esc(axT('dated', { d: b.rdate })) : ''} · ${esc(axT('loaded', { t: axWhen(b.updated && b.v > 1 ? b.updated : b.created), who: '' }))}<b>${axWho(b.v > 1 ? b.upBy : b.cBy)}</b></p>` : ''}</div>
        ${b && b.body ? `<p class="axsum" dir="auto">${esc(b.body)}</p>` : ''}${AXL.lang !== 'en' ? `<p class="tiny mute">${esc(axT('srcNote'))}</p>` : ''}</section>
      <div class="mini axk"><div class="kpi"><span class="l">${esc(axT('kApps'))}</span><span class="v">${n((a) => !a.stale)}</span></div><div class="kpi"><span class="l">${esc(axT('kNow'))}</span><span class="v">${n((a) => a.phase === 'now' && !a.stale)}</span></div>
        <div class="kpi"><span class="l">${esc(axT('kGo'))}</span><span class="v">${n((a) => a.status === 'approved' || a.status === 'building')}</span></div><div class="kpi"><span class="l">${esc(axT('kLive'))}</span><span class="v">${n((a) => a.status === 'live')}</span></div></div>
      ${mk.length ? `<section class="sec" aria-labelledby="ax-m"><h2 id="ax-m">${esc(axT('market'))}</h2><div class="axfigs">${figs.map((f) => `<div class="axfig"><span class="l" dir="auto">${esc(f.label)}</span><p dir="auto">${esc(f.value)}</p>${f.source ? `<span class="tiny mute">${esc(axT('source'))}: ${/^https:\/\//.test(f.source) ? axLink(f.source) : `<span dir="auto">${esc(f.source)}</span>`}</span>` : ''}</div>`).join('')}</div>
        ${mk.length > 6 ? `<button type="button" class="btn sec-s" data-ax="figs" aria-expanded="${AXL.figs}">${esc(AXL.figs ? axT('fewer') : axT('moreFig', { n: mk.length }))}</button>` : ''}</section>` : ''}
      <section class="sec" aria-labelledby="ax-a"><h2 id="ax-a">${esc(axT('apps'))}</h2>
        <div class="filters"><div class="chips" role="group" aria-label="${esc(axT('apps'))}">${[['all', axT('all'), apps.length]].concat(cats.map((c) => [c, axCat(c), apps.filter((a) => (a.category || 'other') === c).length])).map(([k, l, c]) => `<button type="button" class="chip" data-ax="cat|${esc(k)}" aria-pressed="${AXL.cat === k}">${k !== 'all' ? axIco(k) : ''}${esc(l)} <span class="n">${c}</span></button>`).join('')}</div></div>
        <div class="axtools"><div class="seg" role="group" aria-label="${esc(axT('phase'))}">${['all'].concat(ph).map((k) => `<button type="button" data-ax="phase|${k}" aria-pressed="${AXL.phase === k}">${esc(k === 'all' ? axT('phAll') : axT(k))}</button>`).join('')}</div>
          <label class="axsort"><span>${esc(axT('sort'))}</span><select id="axsort">${[['fit', 'sFit'], ['road', 'sRoad'], ['effort', 'sEffort']].map(([k, l]) => `<option value="${k}"${AXL.sort === k ? ' selected' : ''}>${esc(axT(l))}</option>`).join('')}</select></label></div>
        <div class="axgrid">${list.length ? list.map(axCard).join('') : `<div class="empty">${esc(axT('noMatch'))}</div>`}</div></section>
      <section class="sec" aria-labelledby="ax-r"><div class="axrh"><h2 id="ax-r">${esc(axT('roadmap'))}</h2><div class="seg" role="group" aria-label="${esc(axT('roadmap'))}">${[['board', 'board'], ['timeline', 'timeline']].map(([k, l]) => `<button type="button" data-ax="rm|${k}" aria-pressed="${AXL.rm === k}">${esc(axT(l))}</button>`).join('')}</div></div>
        ${AXL.rm === 'board' ? `<div class="axboard">${ph.map((p) => { const col = axSorted(apps.filter((a) => a.phase === p && !a.stale)); return `<div class="axcol ${p}"><h3>${esc(axT(p))} <span class="n">${col.length}</span></h3>${col.length ? `<ul>${col.map((a) => `<li><button type="button" data-ax="open|${esc(a.id)}"><b dir="auto"><bdi>${esc(axShort(a.name))}</bdi></b><span class="axrow">${axFit(a.fit)}${axStPill(a.status)}</span></button></li>`).join('')}</ul>` : `<p class="tiny mute">${esc(axT('nothing'))}</p>`}</div>`; }).join('')}</div>`
        : `<ol class="axtl">${((b && b.roadmap) || []).map((r, i) => `<li${i === 0 ? ' class="first"' : ''}><span class="dot" aria-hidden="true"></span><span class="per" dir="auto">${esc(r.period)}</span>${r.goal ? `<p class="goal" dir="auto"><span class="sr">${esc(axT('goal'))}: </span>${esc(r.goal)}</p>` : ''}${(r.items || []).length ? `<ul>${r.items.map(axItem).join('')}</ul>` : ''}</li>`).join('') || `<li><p class="tiny mute">${esc(axT('nothing'))}</p></li>`}</ol>`}</section>
      ${b && (b.funding || []).length ? `<section class="sec" aria-labelledby="ax-f" id="ax-funding"><h2 id="ax-f">${esc(axT('funding'))}</h2><div class="axfund">${b.funding.map((f) => `<div class="card"><h3 dir="auto">${f.url ? axLink(f.url, f.name) : esc(f.name)}</h3>${f.note ? `<p class="small mute" dir="auto">${esc(f.note)}</p>` : ''}</div>`).join('')}</div></section>` : ''}
      ${b && (b.sources || []).length ? `<section class="sec"><details class="axsrc"><summary>${esc(axT('allSrc', { n: b.sources.length }))}</summary><ol>${b.sources.map((s) => `<li>${axLink(s.url, s.title || axHost(s.url))}${s.title && s.url ? ` <span class="tiny mute">${esc(axHost(s.url))}</span>` : ''}</li>`).join('')}</ol></details></section>` : ''}`;
  }
  function axDetailHTML(a) {
    const sec = (k, v) => (v ? `<section class="axd-s"><h3>${esc(axT(k))}</h3><p dir="auto">${esc(v)}</p></section>` : '');
    return `${dlgHead(a.name)}<div class="axd-top"><span class="axcat">${axIco(a.category)}${esc(axCat(a.category))}</span>${axPh(a.phase)}${axFit(a.fit)}${a.effort ? `<span class="pill">${esc(axT(a.effort))}</span>` : ''}${a.extends ? `<span class="pill good">${esc(axT('ext', { x: axExt(a.extends) }))}</span>` : ''}${a.stale ? `<span class="pill warn">${esc(axT('stale'))}</span>` : ''}</div>
      <p class="tiny mute axd-tr">${axTrace(a)}</p>
      <section class="axdec"><h3>${esc(axT('decision'))}</h3><div class="axsteps" role="group" aria-label="${esc(axT('statusL'))}">${AX_ST.map((s) => `<button type="button" class="x-${s}" data-ax="status|${esc(a.id)}|${s}" aria-pressed="${(a.status || 'idea') === s}">${esc(axT(s))}</button>`).join('')}</div>
        <label class="f" for="axn">${esc(axT('note'))}</label><textarea id="axn" rows="3" dir="auto" maxlength="1000" placeholder="${esc(axT('notePh'))}">${esc(a.note || '')}</textarea>
        <div class="acts"><button type="button" class="btn p" data-ax="note|${esc(a.id)}">${esc(axT('saveNote'))}</button></div></section>
      ${AXL.lang !== 'en' ? `<p class="tiny mute">${esc(axT('srcNote'))}</p>` : ''}
      <div class="axd-g">${sec('users', a.users)}${sec('problem', a.problem)}${sec('solution', a.solution)}${sec('gap', a.gap)}${sec('pricing', a.pricing)}${sec('buyers', a.buyers)}${sec('risk', a.risk)}</div>
      ${(a.competitors || []).length ? `<section class="axd-s"><h3>${esc(axT('competitors'))}</h3><ul class="axcomp">${a.competitors.map((c) => `<li><b dir="auto">${c.url ? axLink(c.url, c.name) : esc(c.name)}</b><span dir="auto">${axUnver(c.price) ? `<span class="pill warn">${esc(axT('unver'))}</span> ` : ''}${esc(c.price || '')}</span></li>`).join('')}</ul></section>` : ''}
      ${(a.milestones || []).length ? `<section class="axd-s"><h3>${esc(axT('milestones'))}</h3><ol class="axms">${a.milestones.map((m) => `<li><span class="when" dir="auto">${esc(m.when)}</span><span dir="auto">${esc(m.what)}</span></li>`).join('')}</ol></section>` : ''}
      ${(a.sources || []).length ? `<section class="axd-s"><h3>${esc(axT('sources'))}</h3><ol class="axsl">${a.sources.map((s) => `<li>${axLink(s.url, s.title || axHost(s.url))}</li>`).join('')}</ol></section>` : ''}
      <section class="axd-s"><h3>${esc(axT('history'))}</h3><div id="axh" class="small mute">${esc(axT('loading'))}</div><button type="button" class="link" data-ax="audit">${esc(axT('audit'))}</button></section>`;
  }
  const axFmt = (f, v) => {
    if (v === '' || v == null || v === '[]') return '—'; if (f === 'status') return axT(v);
    if (/^\[/.test(v)) { try { const arr = JSON.parse(v); v = arr.map((x) => (typeof x === 'string' ? x : x.name || x.what || x.title || x.label || x.period || x.url || '')).join(' · '); } catch (e) { /* cut at 400 chars by the server: show as is */ } }
    return String(v).length > 160 ? String(v).slice(0, 160) + '…' : String(v);
  };
  const axFld = (f) => (f === 'status' ? axT('statusL') : f === 'note' ? axT('note') : FIELD[f] || f);
  async function axHistory(id) {
    try {
      const ent = 'a11y/' + id; const r = await call('GET', 'audit?limit=5000&key=0&ent=' + encodeURIComponent(ent)); const el = $('#axh'); if (!el) return;
      const items = (r.items || []).filter((a) => a.ent === ent);
      el.innerHTML = items.length ? `<ul class="journal">${items.map((a) => `<li><div><div class="d">${esc(axWhen(a.t))} · <b>${axWho(a.by)}</b></div><div>${esc(a.act === 'import' || a.act === 'create' ? axT('hImp') : a.act === 'update' ? axT('hUpd') : actLabel(a))}</div>${a.act === 'import' ? '' : a.ch && a.ch.length ? `<ul class="chg">${a.ch.slice(0, 10).map(([f, b2, c]) => `<li><span class="fld">${esc(axFld(f))}</span>${a.act === 'update' ? `<del dir="auto">${esc(axFmt(f, b2))}</del><span aria-hidden="true">→</span><span class="sr">changed to</span>` : ''}<ins dir="auto">${esc(axFmt(f, c))}</ins></li>`).join('')}${a.ch.length > 10 ? `<li class="mute">+${a.ch.length - 10}</li>` : ''}</ul>` : ''}</div></li>`).join('')}</ul>` : esc(axT('histEmpty'));
    } catch (e) { const el = $('#axh'); if (el) el.textContent = errMsg(e); }
  }
  function axOpen(id, keepFocus) {
    const a = axApp(id); if (!a) return;
    let d = $('dialog[open].axdlg');
    if (d && d.dataset.id === id) { $('.dlg', d).innerHTML = axDetailHTML(a); } else {
      d = dlg(axDetailHTML(a)); d.classList.add('axdlg', 'wide'); d.dataset.id = id;
      // a save re-renders the view, so the button that opened the dialog is gone: send focus back to this app's new card
      d.addEventListener('close', () => setTimeout(() => { const ae = document.activeElement; if (!ae || ae === document.body) { const b = $(`#view [data-ax="open|${id}"]`); if (b) b.focus(); } }, 0));
    }
    d.setAttribute('dir', AXL.lang === 'ar' ? 'rtl' : 'ltr'); d.setAttribute('lang', AXL.lang);
    const f = keepFocus && $(keepFocus, d); (f || $('[data-act=close]', d)).focus();
    axHistory(id);
  }
  document.addEventListener('click', async (e) => {
    const t = e.target.closest && e.target.closest('[data-ax]'); if (!t || !D) return;
    const [k, a1, a2] = t.dataset.ax.split('|');
    if (k === 'lang') { AXL.lang = a1; ls.set('hq.axlang', a1); render(); const b = $(`[data-ax="lang|${a1}"]`); if (b) b.focus(); return; }
    if (k === 'cat') { AXL.cat = a1; return render(); }
    if (k === 'phase') { AXL.phase = a1; return render(); }
    if (k === 'rm') { AXL.rm = a1; ls.set('hq.axrm', a1); render(); const b = $(`[data-ax="rm|${a1}"]`); if (b) b.focus(); return; }
    if (k === 'figs') { AXL.figs = !AXL.figs; render(); const b = $('[data-ax=figs]'); if (b) b.focus(); return; }
    if (k === 'open') return axOpen(a1);
    if (k === 'audit') { closeDlg(); AF.coll = 'a11y'; AF.q = ''; AF.n = 100; location.hash = '#audit'; return; }
    if (k === 'status') { const cur = axApp(a1); if (!cur || cur.status === a2) return; t.disabled = true; const r = await patch('a11y', a1, { status: a2 }, true); if (r) { toast(axT('statusSet', { s: axT(a2) })); render(); } axOpen(a1, `[data-ax="status|${a1}|${a2}"]`); return; }
    if (k === 'note') { const v = ($('#axn') || {}).value; if (v == null) return; t.disabled = true; const r = await patch('a11y', a1, { note: v.slice(0, 1000) }, true); if (r) { toast(axT('saved')); render(); } axOpen(a1, `[data-ax="note|${a1}"]`); }
  });
  document.addEventListener('change', (e) => { if (e.target.id === 'axsort') { AXL.sort = e.target.value; ls.set('hq.axsort', AXL.sort); render(); const s = $('#axsort'); if (s) s.focus(); } });

  /* ---------- Audit ---------- */
  const AF = { q: '', kind: '', coll: '', from: '', to: '', n: 100 };
  const actLabel = (a) => (ACT[a.act] || [a.act])[0];
  function auditRows() {
    if (!AUD) return [];
    const q = AF.q.trim().toLowerCase(); const from = AF.from ? Date.parse(AF.from + 'T00:00:00') : 0; const to = AF.to ? Date.parse(AF.to + 'T00:00:00') + DAY : Infinity;
    return AUD.items.filter((a) => { const cat = (ACT[a.act] || [])[2];
      if (AF.kind === 'sec' && cat !== 'sec') return false; if (AF.kind === 'fail' && !/fail|locked|refused/.test(a.act)) return false; if (AF.kind === 'data' && cat !== 'data') return false; if (AF.kind === 'pay' && !(a.grp || '').startsWith('pay')) return false;
      if (AF.coll && !(a.ent || '').startsWith(AF.coll + '/')) return false; if (a.t < from || a.t >= to) return false;
      if (q && ![actLabel(a), a.label, a.ent, a.by, a.sid, a.cc, a.ua, a.note, ...(a.ch || []).flat()].join(' ').toLowerCase().includes(q)) return false; return true; });
  }
  function auditHTML() {
    if (!AUD) return '<div class="ph"><div><h1>Audit trail</h1><p>Loading…</p></div></div>';
    const rows = auditRows(); const d30 = Date.now() - 30 * DAY; const last = AUD.items.filter((a) => a.t > d30);
    const fmtV = (f, v) => { if (v === '') return '<i>empty</i>'; if (f === 'amount' && /^\d+$/.test(v)) return esc(qar(+v)); if (f === 'status') return esc(SL[v] || v); if (f === 'lead') { const l = L(v); return esc(l ? l.name : v); } if (f === 'app') return esc(appName(v)); return esc(v); };
    return `<div class="ph"><div><h1>Audit trail</h1><p>Every sign-in, sign-out, PIN change and edit, with field-by-field before and after. Entries can’t be edited or deleted.</p></div><div class="acts"><button class="btn" type="button" data-act="csv">Export CSV</button></div></div>
      <div class="mini"><div class="kpi"><span class="l">Events, all time</span><span class="v">${AUD.total}</span></div><div class="kpi"><span class="l">Sign-ins, 30 days</span><span class="v">${last.filter((a) => a.act === 'signin_ok').length}</span></div>
        <div class="kpi"><span class="l">Failed or blocked, 30 days</span><span class="v">${last.filter((a) => /fail|locked|refused/.test(a.act)).length}</span></div><div class="kpi"><span class="l">Changes, 30 days</span><span class="v">${last.filter((a) => (ACT[a.act] || [])[2] === 'data').length}</span></div></div>
      <div class="afilters" role="search"><label class="q">Search<input id="aq" type="search" value="${esc(AF.q)}" placeholder="Name, field, device, country…"></label>
        <label>Type<select id="ak"><option value="">Everything</option><option value="sec"${AF.kind === 'sec' ? ' selected' : ''}>Sign-in and security</option><option value="fail"${AF.kind === 'fail' ? ' selected' : ''}>Failed or blocked</option><option value="data"${AF.kind === 'data' ? ' selected' : ''}>Changes to records</option><option value="pay"${AF.kind === 'pay' ? ' selected' : ''}>Payments</option></select></label>
        <label>Record<select id="ac"><option value="">All records</option>${Object.entries(COLL).map(([k, v]) => `<option value="${k}"${AF.coll === k ? ' selected' : ''}>${v}s</option>`).join('')}</select></label>
        <label>From<input id="af" type="date" value="${esc(AF.from)}"></label><label>To<input id="at" type="date" value="${esc(AF.to)}"></label></div>
      <section class="card"><div class="card-h"><p>${rows.length === AUD.items.length ? plural(rows.length, 'event') : `${rows.length} of ${AUD.items.length} events`}${AUD.total > AUD.items.length ? ` (newest ${AUD.items.length} loaded)` : ''}</p></div>
        ${rows.length ? rows.slice(0, AF.n).map((a) => { const A = ACT[a.act] || [a.act, '']; const [coll] = String(a.ent || '').split('/');
          return `<div class="ev"><div class="t">${esc(tdate(a.t))}<br><span class="small mute">${esc(new Date(a.t).toLocaleTimeString('en-GB'))}</span></div>
            <div class="what"><span class="badge ${A[1]}">${esc(A[0])}</span>${coll ? `<b>${esc(COLL[coll] || coll)}</b> ` : ''}${a.label ? `<bdi dir="auto">${esc(a.label)}</bdi>` : ''}${a.note ? `<div class="small mute">${esc(a.note)}</div>` : ''}${a.rep > 1 ? `<div class="small mute">Repeated ${a.rep} times, last at ${esc(new Date(a.lastT).toLocaleTimeString('en-GB'))}</div>` : ''}
              ${a.ch && a.ch.length ? `<ul class="chg">${a.ch.slice(0, 14).map(([f, b, c]) => `<li><span class="fld">${esc(FIELD[f] || f)}</span>${a.act === 'update' ? `<del>${fmtV(f, b)}</del><span aria-hidden="true">→</span><span class="sr">changed to</span>` : ''}${a.act === 'delete' ? `<del>${fmtV(f, b)}</del>` : `<ins dir="auto">${fmtV(f, c)}</ins>`}</li>`).join('')}${a.ch.length > 14 ? `<li class="mute">+${a.ch.length - 14} more fields (in the CSV)</li>` : ''}</ul>` : ''}</div>
            <div class="where">${esc(a.by)}${a.sid ? ` · device ${esc(a.sid)}` : ''}<br>${esc(a.ua || '')}${a.cc ? ' · ' + esc(a.cc) : ''}<br><span class="tiny">#${a.n} · IP ${esc(a.ip || '—')}</span></div></div>`; }).join('') + (rows.length > AF.n ? '<button class="btn block sec" type="button" data-more="audit">Show 100 more</button>' : '') : '<div class="empty">No events match these filters.</div>'}</section>`;
  }
  function csv() {
    const rows = auditRows(); const cell = (v) => { let s = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const out = [['event', 'time_utc', 'action', 'who', 'device', 'record', 'label', 'field', 'before', 'after', 'country', 'browser', 'ip_hash', 'note', 'group', 'repeats'].join(',')];
    for (const a of rows) { const base = [a.n, new Date(a.t).toISOString(), actLabel(a), a.by, a.sid, a.ent, a.label]; const tail = [a.cc, a.ua, a.ip, a.note, a.grp, a.rep || 1];
      if (a.ch && a.ch.length) for (const [f, b, c] of a.ch) out.push(base.concat([f, b, c], tail).map(cell).join(',')); else out.push(base.concat(['', '', ''], tail).map(cell).join(',')); }
    const blob = new Blob(['﻿' + out.join('\r\n')], { type: 'text/csv;charset=utf-8' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `auresslabs-audit-${today()}.csv`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    toast(`Exported ${plural(rows.length, 'event')}.`);
  }

  /* ---------- records: merge, edit dialogs ---------- */
  function merge(recs) { for (const r of [].concat(recs || [])) { const c = r._c; if (!D[c]) continue; const i = D[c].findIndex((x) => x.id === r.id); if (i >= 0) D[c][i] = r; else D[c].push(r); } }
  async function patch(coll, id, data, silent) {
    const cur = D[coll].find((x) => x.id === id); if (!cur) return;
    try { const r = await call('PATCH', `rec/${coll}/${encodeURIComponent(id)}`, { data, v: cur.v }); merge(r.rec); if (!silent) toast('Saved'); auditChanged(); return r.rec; }
    catch (e) { if (e.code === 'changed' && e.data.rec) merge(e.data.rec); toast(errMsg(e), true); render(); }
  }
  const FORMS = {
    leads: [['name', 'Name', 'text', 1], ['app', 'App', APPS], ['status', 'Stage', STAGES], ['area', 'Area'], ['contact', 'Contact (as shown)'], ['wa', 'WhatsApp number (digits, with country code)', 'tel'], ['link', 'Source link (https://…)', 'url'], ['why', 'Why they fit', 'area'], ['also', 'Also'], ['apps', 'Apps to offer (buyers)'], ['note', 'Note', 'area'], ['order', 'Order', 'number']],
    log: [['employee', 'Who', TEAM.map(([n]) => [n, n])], ['what', 'What was done', 'area', 1], ['why', 'Why'], ['result', 'Result'], ['next', 'Next']],
    ideas: [['title', 'Idea', 'text', 1], ['problem', 'Problem and evidence', 'area'], ['owner', 'Owner', TEAM.map(([n]) => [n, n])], ['score', 'Score (0–10)', 'number'], ['status', 'Status', IST.map((s) => [s, s])]],
    content: [['title', 'Title', 'text', 1], ['body', 'Text (one paragraph per line; start a line with "- " for a bullet or "1. " for a numbered step)', 'area']],
  };
  const TITLES = { leads: ['Add a lead', 'Edit lead'], log: ['Write a journal entry', 'Edit journal entry'], ideas: ['Add an idea', 'Edit idea'], content: ['', 'Edit playbook section'] };
  function dlg(html) { closeDlg(); const d = document.createElement('dialog'); d.innerHTML = `<div class="dlg">${html}</div>`; document.body.appendChild(d); d.addEventListener('close', () => d.remove()); d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); d.showModal(); const f = $('input,select,textarea', d); if (f) f.focus(); return d; }
  function closeDlg() { $$('dialog[open]').forEach((d) => d.close()); }
  const dlgHead = (t) => `<div class="dlg-h"><h2>${esc(t)}</h2><button class="ib" type="button" data-act="close" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;
  function recDialog(coll, id) {
    const r = id ? D[coll].find((x) => x.id === id) : { status: 'new', app: PF.app !== 'all' ? PF.app : 'beenatna', employee: 'Founder', owner: 'AuressNext', score: 5, status2: '' };
    if (coll === 'ideas' && !id) r.status = 'untested';
    const fld = ([k, lab, t, req]) => { const v = r[k] == null ? '' : r[k]; const idA = 'r-' + k;
      if (Array.isArray(t)) return `<label class="f" for="${idA}">${esc(lab)}</label><select id="${idA}" name="${k}">${t.map(([a, b]) => `<option value="${esc(a)}"${a === v ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
      if (t === 'area') return `<label class="f" for="${idA}">${esc(lab)}</label><textarea id="${idA}" name="${k}" rows="${k === 'body' ? 10 : 3}" dir="auto"${req ? ' required' : ''}>${esc(v)}</textarea>`;
      return `<label class="f" for="${idA}">${esc(lab)}</label><input id="${idA}" name="${k}" type="${t === 'number' ? 'number' : t === 'tel' ? 'tel' : t === 'url' ? 'url' : 'text'}" value="${esc(v)}" dir="auto"${req ? ' required' : ''}>`; };
    dlg(`${dlgHead(TITLES[coll][id ? 1 : 0])}<form id="f-rec" data-coll="${coll}" data-id="${esc(id || '')}" novalidate>${FORMS[coll].map(fld).join('')}<p class="err" role="alert"></p>
      <div class="acts">${id && coll !== 'content' ? `<button class="btn danger" type="button" data-del="${coll}:${esc(id)}">Delete</button><span class="spacer"></span>` : ''}<button class="btn" type="button" data-act="close">Cancel</button><button class="btn p" type="submit">Save</button></div></form>`);
  }
  async function submitRec(f, err, busy) {
    const coll = f.dataset.coll; const id = f.dataset.id; const data = {};
    for (const [k, , t] of FORMS[coll]) { const el = f.elements[k]; if (!el) continue; data[k] = t === 'number' ? (el.value === '' ? 0 : +el.value) : el.value; }
    const need = FORMS[coll].find((x) => x[3]); if (need && !String(data[need[0]]).trim()) { err.textContent = `Fill in “${need[1]}”.`; return; }
    if (coll === 'log' && !id) data.date = new Date().toISOString();
    busy(true);
    try { if (id) { const cur = D[coll].find((x) => x.id === id); const r = await call('PATCH', `rec/${coll}/${encodeURIComponent(id)}`, { data, v: cur.v }); merge(r.rec); } else { const r = await call('POST', `rec/${coll}`, { data }); merge(r.rec); }
      closeDlg(); toast('Saved'); render(); auditChanged(); }
    catch (x) { busy(false); if (x.code === 'changed' && x.data.rec) { merge(x.data.rec); } err.textContent = errMsg(x); }
  }
  async function delRec(coll, id) {
    const r = D[coll].find((x) => x.id === id); if (!r) return;
    const what = coll === 'ledger' ? `the payment of ${qar(r.amount)} on ${tdate(payT(r))}` : `“${r.name || r.title || r.what}”`;
    if (!confirm(`Delete ${what}? The audit trail keeps a record of it.`)) return;
    try { await call('DELETE', `rec/${coll}/${encodeURIComponent(id)}`); D[coll] = D[coll].filter((x) => x.id !== id); closeDlg(); toast('Deleted'); render(); auditChanged(); } catch (e) { toast(errMsg(e), true); }
  }

  /* ---------- account ---------- */
  async function accountDialog() {
    const d = dlg(`${dlgHead('Account and security')}<p class="small mute">Signed in as the Founder · number ending ${esc(D.me.hint)} · this device: ${esc(D.me.sid)}. This session ends at ${esc(ttime(D.me.exp))}.</p>
      <h3 class="sec">Look</h3><div class="seg" role="group" aria-label="Look">${['auto', 'light', 'dark'].map((t) => `<button type="button" data-look="${t}" aria-pressed="${ls.get('hq.theme', 'auto') === t}">${t === 'auto' ? 'Automatic' : t === 'light' ? 'Light' : 'Dark'}</button>`).join('')}</div>
      <h3 class="sec">Signed-in devices</h3><div id="devs" class="small mute">Loading…</div>
      <div class="menu sec"><button class="btn" type="button" data-act="pin">Change PIN</button><button class="btn" type="button" data-act="logout">Sign out</button><button class="btn danger" type="button" data-act="logout-all">Sign out all devices</button></div>`);
    try { const r = await call('GET', 'sessions'); const el = $('#devs', d); if (el) el.innerHTML = r.sessions.sort((a, b) => b.created - a.created).map((s) => `<div class="dev"><span>${esc(s.ua)}${s.cc ? ' · ' + esc(s.cc) : ''}${s.current ? ' <span class="pill good">This device</span>' : ''}</span><span class="num">since ${esc(tfull(s.created))}</span></div>`).join(''); } catch (e) { /* ignore */ }
  }
  function pinDialog() {
    dlg(`${dlgHead('Change PIN')}<form id="f-pin" novalidate><label class="f" for="pc">Current PIN</label><input id="pc" type="password" inputmode="numeric" autocomplete="current-password" maxlength="12">
      <label class="f" for="pn">New PIN</label><input id="pn" type="password" inputmode="numeric" autocomplete="new-password" maxlength="12"><p class="hint">6 digits or more is best.</p>
      <label class="f" for="pn2">New PIN again</label><input id="pn2" type="password" inputmode="numeric" autocomplete="new-password" maxlength="12">
      <p class="err" role="alert"></p><div class="acts"><button class="btn" type="button" data-act="close">Cancel</button><button class="btn p" type="submit">Change PIN</button></div></form>`);
  }

  /* ---------- events ---------- */
  document.addEventListener('click', async (e) => {
    const t = e.target.closest('[data-act],[data-stage],[data-app],[data-lang],[data-copy],[data-edit],[data-new],[data-del],[data-more],[data-look],[data-goapp],[data-focus]'); if (!t) return;
    const ds = t.dataset;
    if (ds.goapp) { PF.app = ds.goapp; PF.stage = ''; ls.set('hq.app', PF.app); return; }
    if (ds.focus === 'pay') { setTimeout(() => { const a = $('#pa'); if (a) { a.focus(); a.scrollIntoView({ block: 'center' }); } }, 60); return; }
    if (ds.stage) { PF.stage = PF.stage === ds.stage ? '' : ds.stage; return render(); }
    if (ds.app) { PF.app = ds.app; ls.set('hq.app', PF.app); return render(); }
    if (ds.lang) { PF.lang = ds.lang; ls.set('hq.lang', PF.lang); return render(); }
    if (ds.copy) { const l = L(ds.copy); try { await navigator.clipboard.writeText(msgFor(l)); toast('Message copied'); } catch (x) { toast('Could not copy. Use Preview message and copy by hand.', true); } return; }
    if (ds.edit) { const [c, id] = ds.edit.split(':'); return recDialog(c, id); }
    if (ds.new) return recDialog(ds.new, '');
    if (ds.del) { const [c, id] = ds.del.split(':'); return delRec(c, id); }
    if (ds.more === 'audit') { AF.n += 100; return render(); }
    if (ds.more === 'journal') { JF.n += 30; return render(); }
    if (ds.look) { ls.set('hq.theme', ds.look); applyTheme(ds.look); $$('button[data-look]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.look === ds.look)); if (D) render(); return; }
    switch (ds.act) {
      case 'skip': { e.preventDefault(); const v = $('#view'); if (v) { v.focus(); v.scrollIntoView(); } return; }
      case 'reload': return location.reload();
      case 'close': return closeDlg();
      case 'refresh': return refresh(false);
      case 'account': return accountDialog();
      case 'pin': return pinDialog();
      case 'csv': return csv();
      case 'theme': { const cur = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); const nx = cur === 'dark' ? 'light' : 'dark'; ls.set('hq.theme', nx); applyTheme(nx); if (D) render(); return; }
      case 'logout': try { await call('POST', 'logout'); } catch (x) { /* already gone */ } closeDlg(); return signedOut('Signed out.');
      case 'logout-all': if (!confirm('Sign out every device, including this one?')) return; try { await call('POST', 'logout-all'); } catch (x) { /* already gone */ } closeDlg(); return signedOut('All devices are signed out.');
      case 'reset': {
        const rph = ($('#rph') || {}).value || ''; if (rph.replace(/\D/g, '').length < 8) { toast('Type the mobile number you registered first.', true); const i = $('#rph'); if (i) i.focus(); return; }
        if (!confirm('Remove the current PIN and choose a new one on this device? Every device will be signed out. Your records stay.')) return;
        try { const r = await call('POST', 'reset', { phone: rph }, { 'x-admin-key': adminKey() }); resetRid = (r && r.rid) || ''; toast('PIN removed. Choose a new one.'); return setupView(); } catch (x) { toast(x.code === 'admin_only' ? 'Not accepted. Use your admin phone and the number you registered.' : x.code === 'paused' ? 'Too many wrong numbers. Resets are paused for an hour.' : errMsg(x), true); }
      }
    }
  });
  document.addEventListener('change', async (e) => {
    const t = e.target; const ds = t.dataset;
    if (ds.st) { const r = await patch('leads', ds.st, { status: t.value }, true); if (r) { toast(`Stage: ${SL[r.status]}`); render(); } return; }
    if (ds.nt) { await patch('leads', ds.nt, { note: t.value.slice(0, 1000) }); return; }
    if (ds.iscore) { await patch('ideas', ds.iscore, { score: +t.value }); render(); return; }
    if (ds.istatus) { await patch('ideas', ds.istatus, { status: t.value }); return; }
    if (t.id === 'jw') { JF.who = t.value; JF.n = 30; return render(); }
    if (t.id === 'pl') { const l = L(t.value); const sel = $('#pp'); if (l && sel && PAY_APPS.some(([k]) => k === l.app)) sel.value = l.app; return; }
    if (['ak', 'ac', 'af', 'at'].includes(t.id)) { AF[{ ak: 'kind', ac: 'coll', af: 'from', at: 'to' }[t.id]] = t.value; AF.n = 100; return render(); }
  });
  let qT = 0;
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'lq' || t.id === 'aq') { clearTimeout(qT); qT = setTimeout(() => { if (t.id === 'lq') { PF.q = t.value; const box = $('#leadlist'); if (box) { const rows = filteredLeads(); box.innerHTML = rows.length ? rows.map(leadCard).join('') : '<div class="empty">No leads match. Clear the search or tap the stage again to show all.</div>'; } } else { AF.q = t.value; AF.n = 100; const pos = t.selectionStart; render(); const n = $('#aq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } } }, 160); }
  });
  // keep Arabic names readable inside selects and auto-size note boxes
  document.addEventListener('focusin', (e) => { if (e.target.matches && e.target.matches('.lead textarea')) e.target.rows = 3; });
  document.addEventListener('focusout', (e) => { if (e.target.matches && e.target.matches('.lead textarea') && !e.target.value) e.target.rows = 1; });

  boot();
})();
