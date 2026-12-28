/* ===========================================================
   KOCKOGRAD — shranjevanje svetov v IndexedDB
   trgovina "svet": ključ = reža (0..2) → podatki sveta (igralca, vozila, napredek, sličica)
   trgovina "kos":  ključ = reža * 10000 + številka kosa → Uint16Array sprememb
   Če IndexedDB ni na voljo (zasebno okno), igra teče naprej brez shranjevanja: ok() === false.
   =========================================================== */
let db = null, dead = false; const NAME = "azv-kocke";
function open() {
  if (db) return Promise.resolve(db); if (dead) return Promise.resolve(null);
  return new Promise((r) => { let q; const no = () => { dead = true; r(null); }, t = setTimeout(no, 4000); try { q = indexedDB.open(NAME, 1); } catch (e) { clearTimeout(t); return no(); } q.onupgradeneeded = () => { const d = q.result; if (!d.objectStoreNames.contains("svet")) d.createObjectStore("svet"); if (!d.objectStoreNames.contains("kos")) d.createObjectStore("kos"); }; q.onsuccess = () => { clearTimeout(t); db = q.result; db.onversionchange = () => { db.close(); db = null; }; r(db); }; q.onerror = () => { clearTimeout(t); no(); }; q.onblocked = () => {}; });
}
export const ok = () => !dead;
const done = (tx) => new Promise((r, j) => { tx.oncomplete = () => r(true); tx.onerror = tx.onabort = () => j(tx.error || new Error("shranjevanje")); });
const req = (q) => new Promise((r, j) => { q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); });
const range = (s) => IDBKeyRange.bound(s * 10000, s * 10000 + 9999);
export async function list() { const d = await open(); if (!d) return [null, null, null]; const s = d.transaction("svet").objectStore("svet"); return Promise.all([0, 1, 2].map((i) => req(s.get(i)).then((v) => v || null))); }
/* chunks: { številka kosa: Uint16Array } ; prazen kos = izbriši */
export async function put(slot, meta, chunks) { const d = await open(); if (!d) return false; const tx = d.transaction(["svet", "kos"], "readwrite"), k = tx.objectStore("kos"); tx.objectStore("svet").put(meta, slot); for (const i in chunks) if (chunks[i].length) k.put(chunks[i], slot * 10000 + +i); else k.delete(slot * 10000 + +i); return done(tx); }
export async function get(slot) { const d = await open(); if (!d) return null; const tx = d.transaction(["svet", "kos"]), k = tx.objectStore("kos"), [meta, keys, vals] = await Promise.all([req(tx.objectStore("svet").get(slot)), req(k.getAllKeys(range(slot))), req(k.getAll(range(slot)))]); if (!meta) return null; const chunks = {}; keys.forEach((q, i) => { chunks[q - slot * 10000] = vals[i]; }); return { meta, chunks }; }
export async function del(slot) { const d = await open(); if (!d) return false; const tx = d.transaction(["svet", "kos"], "readwrite"); tx.objectStore("svet").delete(slot); tx.objectStore("kos").delete(range(slot)); return done(tx); }
