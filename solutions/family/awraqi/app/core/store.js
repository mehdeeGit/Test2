/* Awraqi storage: IndexedDB on this phone, nothing else. Three stores: meta (the vault's wrapped key), recs (encrypted
   documents) and bins (encrypted scanned pages). Plain preferences (language, theme, ticked boxes, your consulate) stay
   in localStorage: they hold no personal data. */
(function () {
  'use strict';
  const DB = 'awraqi', VER = 1; let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => { let r; try { r = indexedDB.open(DB, VER); } catch (e) { rej(e); return; }
      r.onupgradeneeded = () => { const d = r.result; for (const s of ['meta', 'recs', 'bins']) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' }); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('blocked')); });
    dbp.catch(() => { dbp = null; }); return dbp;
  }
  const tx = async (store, mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(store, mode), s = t.objectStore(store); let out; const r = fn(s); if (r) r.onsuccess = () => { out = r.result; }; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('abort')); }); };
  const S = {
    get: (store, id) => tx(store, 'readonly', (s) => s.get(id)),
    all: (store) => tx(store, 'readonly', (s) => s.getAll()),
    put: (store, v) => tx(store, 'readwrite', (s) => s.put(v)),
    del: (store, id) => tx(store, 'readwrite', (s) => s.delete(id)),
    clear: async () => { for (const s of ['meta', 'recs', 'bins']) await tx(s, 'readwrite', (x) => x.clear()); },
    // write a whole vault in one go (import): all or nothing
    replaceAll: async (meta, recs, bins) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(['meta', 'recs', 'bins'], 'readwrite');
      t.objectStore('meta').clear(); t.objectStore('recs').clear(); t.objectStore('bins').clear();
      t.objectStore('meta').put(Object.assign({ id: 'vault' }, meta)); recs.forEach((r) => t.objectStore('recs').put(r)); bins.forEach((r) => t.objectStore('bins').put(r));
      t.oncomplete = () => res(); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('abort')); }); },
    ok: async () => { try { await db(); return true; } catch (e) { return false; } },
  };
  const PK = 'awraqi.prefs';
  S.prefs = () => { try { return JSON.parse(localStorage.getItem(PK)) || {}; } catch (e) { return {}; } };
  S.setPref = (k, v) => { const p = S.prefs(); p[k] = v; try { localStorage.setItem(PK, JSON.stringify(p)); } catch (e) { /* private mode: fine, in memory only */ } return p; };
  window.AwStore = S;
})();
