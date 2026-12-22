/* Awraqi vault crypto: everything is encrypted on the phone with the Web Crypto API, nothing is sent anywhere.
   - One random 256-bit data key (AES-GCM) encrypts each record with its own 96-bit IV; the record id is bound as
     additional data, so a record cannot be swapped for another.
   - The data key is wrapped (AES-KW) by a key derived from the passphrase: PBKDF2-SHA-256, 600,000 iterations, 16-byte salt.
   - Optionally a second wrap by a passkey: the WebAuthn PRF extension gives 32 secret bytes that only that passkey (and the
     person's face, finger or PIN) can produce again; HKDF-SHA-256 turns them into a wrapping key. Without PRF support the
     option is simply not offered.
   - An export file is the same encrypted records plus the passphrase wrap: useless without the passphrase.
   Pure functions over SubtleCrypto: the same code runs in the browser and in Node's tests. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.AwVault = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const C = () => globalThis.crypto; const S = () => globalThis.crypto.subtle;
  const enc = new TextEncoder(), dec = new TextDecoder();
  const ITER = 600000, CHECK = 'awraqi-vault-v1';
  const b64 = (buf) => { const u = buf instanceof Uint8Array ? buf : new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = (s) => { const b = atob(String(s || '')); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  const rnd = (n) => C().getRandomValues(new Uint8Array(n));

  async function kekFromPass(pass, salt, iter) {
    const base = await S().importKey('raw', enc.encode(String(pass).normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
    return S().deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, base, { name: 'AES-KW', length: 256 }, false, ['wrapKey', 'unwrapKey']);
  }
  async function kekFromSecret(secret, salt, info) {
    const base = await S().importKey('raw', secret, 'HKDF', false, ['deriveKey']);
    return S().deriveKey({ name: 'HKDF', hash: 'SHA-256', salt, info: enc.encode(info) }, base, { name: 'AES-KW', length: 256 }, false, ['wrapKey', 'unwrapKey']);
  }
  const unwrap = (wrapped, kek) => S().unwrapKey('raw', wrapped, kek, 'AES-KW', { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);

  async function sealCheck(dek) { const iv = rnd(12); const ct = await S().encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode('check') }, dek, enc.encode(CHECK)); return { iv: b64(iv), ct: b64(ct) }; }
  async function testCheck(dek, chk) { try { const pt = await S().decrypt({ name: 'AES-GCM', iv: unb64(chk.iv), additionalData: enc.encode('check') }, dek, unb64(chk.ct)); return dec.decode(pt) === CHECK; } catch (e) { return false; } }

  /** New vault: returns { meta, dek }. meta is safe to store (it holds no secret in the clear). */
  async function create(pass, opts) {
    if (String(pass || '').length < 8) throw new Error('pass_short');
    const iter = (opts && opts.iter) || ITER; const salt = rnd(16);
    const dek = await S().generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
    const kek = await kekFromPass(pass, salt, iter);
    const meta = { v: 1, kdf: { name: 'PBKDF2', hash: 'SHA-256', iter, salt: b64(salt) }, wrapPass: b64(await S().wrapKey('raw', dek, kek, 'AES-KW')), check: await sealCheck(dek), passkeys: [], created: Date.now() };
    return { meta, dek };
  }
  /** Unlock with the passphrase. Throws Error('wrong_pass') when it does not open the vault. */
  async function unlock(meta, pass) {
    const kek = await kekFromPass(pass, unb64(meta.kdf.salt), meta.kdf.iter);
    let dek; try { dek = await unwrap(unb64(meta.wrapPass), kek); } catch (e) { throw new Error('wrong_pass'); }
    if (!(await testCheck(dek, meta.check))) throw new Error('wrong_pass');
    return dek;
  }
  /** New passphrase: the data key (and every record) stays the same; only the wrap changes. */
  async function rekey(meta, dek, newPass, opts) {
    if (String(newPass || '').length < 8) throw new Error('pass_short');
    const iter = (opts && opts.iter) || meta.kdf.iter || ITER, salt = rnd(16); const kek = await kekFromPass(newPass, salt, iter);
    return Object.assign({}, meta, { kdf: { name: 'PBKDF2', hash: 'SHA-256', iter, salt: b64(salt) }, wrapPass: b64(await S().wrapKey('raw', dek, kek, 'AES-KW')) });
  }
  /** Passkey wrap: secret = the 32 bytes from the WebAuthn PRF extension for this credential. */
  async function addPasskey(meta, dek, credId, secret) {
    const salt = rnd(16); const kek = await kekFromSecret(secret, salt, 'awraqi-passkey-v1');
    const pk = { id: credId, salt: b64(salt), wrap: b64(await S().wrapKey('raw', dek, kek, 'AES-KW')), added: Date.now() };
    return Object.assign({}, meta, { passkeys: (meta.passkeys || []).filter((p) => p.id !== credId).concat([pk]) });
  }
  async function unlockPasskey(meta, credId, secret) {
    const pk = (meta.passkeys || []).find((p) => p.id === credId); if (!pk) throw new Error('no_passkey');
    const kek = await kekFromSecret(secret, unb64(pk.salt), 'awraqi-passkey-v1');
    let dek; try { dek = await unwrap(unb64(pk.wrap), kek); } catch (e) { throw new Error('wrong_passkey'); }
    if (!(await testCheck(dek, meta.check))) throw new Error('wrong_passkey');
    return dek;
  }
  // the PRF input: fixed per vault, so the same passkey gives the same secret each time (WebAuthn hashes it with a context)
  const prfSalt = (meta) => enc.encode('awraqi-prf:' + meta.kdf.salt);

  /** Records: JSON objects bound to their id. */
  async function seal(dek, id, obj) { const iv = rnd(12); const ct = await S().encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode('rec:' + id) }, dek, enc.encode(JSON.stringify(obj))); return { id, iv: b64(iv), ct: new Uint8Array(ct) }; }
  async function open(dek, rec) { const ct = typeof rec.ct === 'string' ? unb64(rec.ct) : rec.ct; const pt = await S().decrypt({ name: 'AES-GCM', iv: unb64(rec.iv), additionalData: enc.encode('rec:' + rec.id) }, dek, ct); return JSON.parse(dec.decode(pt)); }
  /** Binary (a scanned page, a JPEG): bytes in, bytes out. */
  async function sealBytes(dek, id, bytes) { const iv = rnd(12); const ct = await S().encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode('bin:' + id) }, dek, bytes); return { id, iv: b64(iv), ct: new Uint8Array(ct) }; }
  async function openBytes(dek, rec) { const ct = typeof rec.ct === 'string' ? unb64(rec.ct) : rec.ct; return new Uint8Array(await S().decrypt({ name: 'AES-GCM', iv: unb64(rec.iv), additionalData: enc.encode('bin:' + rec.id) }, dek, ct)); }

  /** Export file: the records stay encrypted; passkey wraps are left out (a passkey belongs to one device). */
  function exportFile(meta, recs, bins) {
    return JSON.stringify({ format: 'awraqi-vault', v: 1, exported: new Date().toISOString(), meta: { v: meta.v, kdf: meta.kdf, wrapPass: meta.wrapPass, check: meta.check, created: meta.created, passkeys: [] },
      recs: recs.map((r) => ({ id: r.id, iv: r.iv, ct: typeof r.ct === 'string' ? r.ct : b64(r.ct) })), bins: (bins || []).map((r) => ({ id: r.id, iv: r.iv, ct: typeof r.ct === 'string' ? r.ct : b64(r.ct) })) });
  }
  /** Import: checks the passphrase and every record before anything is written; returns { meta, dek, recs, bins }. */
  const MAX_FILE = 200 * 1024 * 1024, ITER_MIN = 100000, ITER_MAX = 5000000;
  const isB64 = (x, max) => typeof x === 'string' && x.length > 0 && x.length <= max && /^[A-Za-z0-9+/=_-]+$/.test(x);
  const isId = (x) => typeof x === 'string' && x.length > 0 && x.length <= 80 && /^[A-Za-z0-9_:.-]+$/.test(x);
  async function importFile(text, pass) {
    if (typeof text !== 'string' || text.length > MAX_FILE) throw new Error('bad_file');
    let f; try { f = JSON.parse(text); } catch (e) { throw new Error('bad_file'); }
    if (!f || f.format !== 'awraqi-vault' || f.v !== 1 || !f.meta || typeof f.meta !== 'object' || !Array.isArray(f.recs) || (f.bins != null && !Array.isArray(f.bins))) throw new Error('bad_file');
    // Only the fields a vault needs, with their types checked: anything else in the file is dropped, and the id is always 'vault'.
    const m = f.meta, k = m.kdf || {};
    if (k.name !== 'PBKDF2' || k.hash !== 'SHA-256' || !Number.isInteger(k.iter) || k.iter < ITER_MIN || k.iter > ITER_MAX || !isB64(k.salt, 64) || !isB64(m.wrapPass, 128) || !m.check || typeof m.check !== 'object') throw new Error('bad_file');
    const meta = { id: 'vault', v: 1, kdf: { name: 'PBKDF2', hash: 'SHA-256', iter: k.iter, salt: k.salt }, wrapPass: m.wrapPass, check: { iv: String(m.check.iv || ''), ct: String(m.check.ct || '') }, created: Number.isFinite(m.created) ? m.created : Date.now(), passkeys: [] };
    const row = (r) => { if (!r || !isId(r.id) || !isB64(r.iv, 32) || !isB64(r.ct, MAX_FILE)) throw new Error('bad_file'); return { id: r.id, iv: r.iv, ct: unb64(r.ct) }; };
    const recs = f.recs.map(row), bins = (f.bins || []).map(row);
    const dek = await unlock(meta, pass);
    // every record and every scanned page must decrypt under this key before the caller replaces anything
    for (const r of recs) { try { await open(dek, r); } catch (e) { throw new Error('bad_record'); } }
    for (const r of bins) { try { await openBytes(dek, r); } catch (e) { throw new Error('bad_record'); } }
    return { meta, dek, recs, bins };
  }
  /** A rough strength hint for the passphrase screen (length and variety; no dictionary, nothing leaves the phone). */
  function strength(p) { p = String(p || ''); let s = 0; if (p.length >= 8) s++; if (p.length >= 12) s++; if (p.length >= 16) s++; if (/[a-z\u0600-\u06ff]/.test(p) && /[A-Z0-9]/.test(p)) s++; if (/[^A-Za-z0-9\u0600-\u06ff]/.test(p)) s++; if (/^(.)\1+$/.test(p) || /^(?:1234|abcd|azerty|qwerty|password)/i.test(p)) s = Math.min(s, 1); return Math.min(4, s); }

  return { create, unlock, rekey, addPasskey, unlockPasskey, prfSalt, seal, open, sealBytes, openBytes, exportFile, importFile, strength, b64, unb64, ITER };
});
