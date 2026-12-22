// Awraqi vault crypto tests (Node's Web Crypto, the same API as the browser). Sample data only. Run: node tests/vault.test.js
const V = require('../app/core/vault.js');
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL ' + n + (x !== undefined ? ' -> ' + x : '')); } };
const rejects = async (p, msg) => { try { await p; return false; } catch (e) { return !msg || e.message === msg; } };
(async () => {
  const t0 = Date.now(); const { meta, dek } = await V.create('correct horse battery'); const ms = Date.now() - t0;
  ok(meta.kdf.iter === 600000 && meta.kdf.hash === 'SHA-256' && V.unb64(meta.kdf.salt).length === 16, 'PBKDF2-SHA-256, 600,000 iterations, 16-byte salt');
  ok(!JSON.stringify(meta).includes('correct horse'), 'the passphrase is never stored');
  console.log('  (create with 600k iterations took ' + ms + ' ms)');
  const sample = { type: 'passport', holder: 'ERIKSSON ANNA MARIA', number: 'L898902C3', expiry: '2012-04-15' };
  const rec = await V.seal(dek, 'doc1', sample);
  ok(rec.ct instanceof Uint8Array && !Buffer.from(rec.ct).toString('latin1').includes('L898902C3'), 'ciphertext does not contain the plaintext');
  ok(V.unb64(rec.iv).length === 12, '96-bit IV');
  const rec2 = await V.seal(dek, 'doc1', sample); ok(rec2.iv !== rec.iv, 'a fresh IV each time');
  const dek2 = await V.unlock(meta, 'correct horse battery');
  ok(JSON.stringify(await V.open(dek2, rec)) === JSON.stringify(sample), 'unlock with the passphrase opens the record');
  ok(await rejects(V.unlock(meta, 'wrong horse battery'), 'wrong_pass'), 'a wrong passphrase is refused');
  ok(await rejects(V.open(dek2, Object.assign({}, rec, { id: 'doc2' }))), 'a record moved to another id does not open (id bound as AAD)');
  const tampered = Object.assign({}, rec, { ct: rec.ct.slice() }); tampered.ct[3] ^= 1;
  ok(await rejects(V.open(dek2, tampered)), 'a changed byte is detected (GCM tag)');
  ok(await rejects(V.create('short'), 'pass_short'), 'passphrases under 8 characters are refused');
  ok('مفتاح سري طويل'.length >= 8 && !!(await V.create('مفتاح سري طويل', { iter: 1000 })), 'an Arabic passphrase works');
  const m2 = await V.create('café sûr 2026', { iter: 1000 });
  ok(!!(await V.unlock(m2.meta, 'cafe\u0301 sûr 2026')), 'passphrases are NFC-normalised (é typed two ways)');

  // binary pages
  const img = new Uint8Array(5000).map((_, i) => (i * 7) & 255); const b = await V.sealBytes(dek, 'pg1', img);
  const back = await V.openBytes(dek2, b); ok(back.length === img.length && back.every((x, i) => x === img[i]), 'a scanned page round-trips byte for byte');

  // new passphrase keeps the records
  const meta3 = await V.rekey(meta, dek2, 'a brand new passphrase');
  ok(await rejects(V.unlock(meta3, 'correct horse battery'), 'wrong_pass'), 'after a change the old passphrase no longer opens');
  const dek3 = await V.unlock(meta3, 'a brand new passphrase'); ok((await V.open(dek3, rec)).number === 'L898902C3', 'the new passphrase opens the same records');

  // passkey (PRF) wrap
  const secret = new Uint8Array(32).map((_, i) => i + 1);
  const meta4 = await V.addPasskey(meta3, dek3, 'cred-A', secret);
  ok(meta4.passkeys.length === 1 && !JSON.stringify(meta4).includes(V.b64(secret)), 'passkey wrap added, the PRF secret is not stored');
  const dek4 = await V.unlockPasskey(meta4, 'cred-A', secret); ok((await V.open(dek4, rec)).holder === sample.holder, 'the passkey secret opens the vault');
  const wrongS = secret.slice(); wrongS[0] ^= 1; ok(await rejects(V.unlockPasskey(meta4, 'cred-A', wrongS), 'wrong_passkey'), 'another secret is refused');
  ok(await rejects(V.unlockPasskey(meta4, 'cred-B', secret), 'no_passkey'), 'an unknown passkey is refused');
  ok(V.prfSalt(meta4).length > 10, 'PRF input is derived from the vault');

  // export / import
  const file = V.exportFile(meta4, [rec], [b]);
  ok(!file.includes('L898902C3') && !file.includes('ERIKSSON'), 'the export file holds no plaintext');
  ok(JSON.parse(file).meta.passkeys.length === 0, 'passkeys stay on the device (not exported)');
  const imp = await V.importFile(file, 'a brand new passphrase');
  ok((await V.open(imp.dek, imp.recs[0])).number === 'L898902C3' && (await V.openBytes(imp.dek, imp.bins[0])).length === 5000, 'import restores records and pages');
  ok(await rejects(V.importFile(file, 'nope nope nope'), 'wrong_pass'), 'import with a wrong passphrase is refused');
  ok(await rejects(V.importFile('{"format":"x"}', 'x'), 'bad_file') && await rejects(V.importFile('not json', 'x'), 'bad_file'), 'a file that is not an Awraqi vault is refused');
  const bad = JSON.parse(file); bad.recs[0].ct = V.b64(new Uint8Array(40)); ok(await rejects(V.importFile(JSON.stringify(bad), 'a brand new passphrase'), 'bad_record'), 'a damaged record stops the import before anything is written');

  // a hostile or broken backup can never change the vault's id, add fields, or slip past with a weak or huge KDF
  const evil = JSON.parse(file); evil.meta.id = 'not-vault'; evil.meta.extra = '<script>'; let r2 = await V.importFile(JSON.stringify(evil), 'a brand new passphrase');
  ok(r2.meta.id === 'vault' && !('extra' in r2.meta) && r2.meta.passkeys.length === 0, 'import keeps only the vault fields and forces id "vault"');
  for (const it of [1000, 99999, 5000001, 1e9, '600000']) { const w = JSON.parse(file); w.meta.kdf.iter = it; ok(await rejects(V.importFile(JSON.stringify(w), 'x'), 'bad_file'), 'KDF rounds out of range are refused: ' + it); }
  const badBin = JSON.parse(file); badBin.bins[0].ct = V.b64(new Uint8Array(60)); ok(await rejects(V.importFile(JSON.stringify(badBin), 'a brand new passphrase'), 'bad_record'), 'a damaged scanned page also stops the import');
  const badId = JSON.parse(file); badId.recs[0].id = '../x y'; ok(await rejects(V.importFile(JSON.stringify(badId), 'a brand new passphrase'), 'bad_file'), 'a record id with odd characters is refused');

  ok(V.strength('aaaaaaaaaaaa') <= 1 && V.strength('Tamanrasset-2026 dunes!') >= 3, 'strength hint');
  console.log('vault: ' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
