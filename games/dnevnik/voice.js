/* ===========================================================
   ANDREJEV DNEVNIK ŽIVALI — pripovedovalec. Vsa besedila so
   posneta vnaprej (assets/dnevnik-zivali/glas, glej tools/glas.py);
   če posnetka ni, bere brskalnik.
   =========================================================== */
import { LANG, save } from "../sokol/core.js";
const enc = new TextEncoder(), DIR = new URL("../../assets/dnevnik-zivali/glas/", import.meta.url).href, au = new Audio(); au.preload = "auto";
const fnv = (b, h) => { for (const c of b) h = Math.imul(h ^ c, 16777619) >>> 0; return h; };
export const fileOf = (l, t) => { const b = enc.encode(l + "|" + t); return fnv(b, 2166136261).toString(16).padStart(8, "0") + (fnv(b, 84696351) & 0xffff).toString(16).padStart(4, "0") + ".mp3"; };
let q = [], now = null, tm = 0, gap = 0; const L = LANG === "en" ? 1 : 0;
const vol = () => Math.min(1, (save.voice ?? 9) / 9);
function next() { now = q.shift() || null; if (!now) return; const t = now, end = () => { if (now === t) { now = null; clearTimeout(tm); gap = performance.now() + 160; } };
  au.onended = end; au.onerror = () => { if (now === t) speak(t.t, end); }; au.volume = vol(); au.src = DIR + fileOf(LANG, t.t); const p = au.play(); if (p) p.catch((e) => { if (now === t && e.name === "NotAllowedError") end(); }); clearTimeout(tm); tm = setTimeout(end, 4000 + t.t.length * 130); }
function speak(t, end) { if (!window.speechSynthesis) return end(); const v = speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith(LANG)); if (!v) return end(); const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = v.lang; u.rate = 0.95; u.volume = vol(); u.onend = u.onerror = end; speechSynthesis.speak(u); }
/* say(besedila, prednost): posamezen par [sl, en] ali seznam parov; prednost 2 prekine vse, 1 se doda v vrsto, 0 se izpusti, če kdo že govori */
export function say(p, pr = 1) { if (!vol() || !p) return; const l = (Array.isArray(p[0]) ? p : [p]).filter(Boolean).map((x) => ({ t: x[L] })); if (pr === 0 && (now || q.length)) return; if (pr === 2) hush(); if (q.length > 5) q = q.slice(-3); q.push(...l); if (!now) next(); }
export function hush() { q = []; now = null; clearTimeout(tm); au.pause(); if (window.speechSynthesis) speechSynthesis.cancel(); }
export const talking = () => !!now || q.length > 0;
export function stepVoice() { if (!now && q.length && performance.now() > gap) next(); }
