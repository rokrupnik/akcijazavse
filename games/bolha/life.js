/* ===========================================================
   MAJHNA BOLHA — življenje: dnevi, starost, potrebe, imena,
   družinsko drevo, knjiga življenja in shranjevanje (brez izrisa).
   Eno življenje = 100 bolhjih dni, en bolhji dan = 60 s igre.
   Hišni dan (sonce, družina velikanov) traja HOUSE_DAY sekund.
   =========================================================== */
import { tr, clamp, pick, rnd, save, store } from "../sokol/core.js";

export const LIFE = 100, DAY = 60, HOUSE_DAY = 600;
export const DIFF = [
  { n: tr("Lahko", "Easy"), need: 0.6, hit: 0.82, cat: 0.6, sp: 0.85 },
  { n: tr("Normalno", "Normal"), need: 1, hit: 1, cat: 1, sp: 1 },
  { n: tr("Težko", "Hard"), need: 1.4, hit: 1.12, cat: 1.5, sp: 1.15 }];
export const D = () => DIFF[save.diff] || DIFF[1];

export const STAGES = [
  { id: "young", from: 0, n: tr("mlada bolha", "young flea"), jump: 0.92, sp: 1.08, sense: 260 },
  { id: "adult", from: 16, n: tr("odrasla bolha", "adult flea"), jump: 1, sp: 1, sense: 330 },
  { id: "old", from: 74, n: tr("stara in modra bolha", "old and wise flea"), jump: 0.86, sp: 0.82, sense: 560 }];
export const stageOf = (age) => (age >= 74 ? STAGES[2] : age >= 16 ? STAGES[1] : STAGES[0]);

/* imena: predpona + končnica, vse izmišljeno */
const N1 = ["Bi", "Pi", "Ti", "Mi", "Ži", "Ska", "Po", "Lu", "Zu", "Ču", "Ki", "Fli", "Švi", "Ne", "Ro", "Ga", "Bo", "Pu"], N2 = ["ka", "pi", "ko", "la", "ba", "mi", "ki", "ta", "ni", "zi", "lo", "ra", "čka", "go", "na"];
export function newName(not = []) { for (let i = 0; i < 60; i++) { const n = pick(N1) + pick(N2); if (!not.includes(n) && !/(.)(.)\1\2|kaka|pipi|[Pp]iki|[Kk]ita|[Zz]izi|Puta|Bobo/i.test(n)) return n; } return "Bika"; }

export const newBook = () => ({ jump: 0, high: 0, dodged: 0, hits: 0, sleeps: 0, homes: [], rides: {}, foods: {}, places: [], shelters: [], friends: [], things: 0, swaps: 0, kids: 0, hops: 0, bites: 0, days: 0 });
export const newNeeds = () => ({ food: 82, zz: 90, warm: 72, shell: 3 });

/* celotno shranjeno življenje; g = zaporedna generacija */
export function newLife(o = {}) {
  return { v: 1, t: o.t ?? 0.3, hday: o.hday ?? 0, age: 0, gen: o.gen || 1, p: [{ name: o.name || newName(), skin: o.skin ?? save.skin[0], pos: null, ...newNeeds() }, { name: o.name2 || newName([o.name]), skin: o.skin2 ?? save.skin[1], pos: null, ...newNeeds() }],
    home: o.home ?? null, items: o.items || {}, extra: o.extra || [], eaten: {}, npc: o.npc || {}, mate: null, eggs: [], kids: [], tree: o.tree || [], book: newBook(), tips: o.tips || {}, over: null };
}
/* prebere shranjeno življenje in popravi, kar manjka (stara ali poškodovana shramba) */
export function loadLife() {
  const L = save.life; if (!L || L.v !== 1 || !Array.isArray(L.p) || L.p.length < 2) return null; const N = newLife({ name: L.p[0].name, name2: L.p[1].name }); for (const k in N) if (L[k] === undefined) L[k] = N[k];
  const num = (v, a, b, d) => (Number.isFinite(v) ? clamp(v, a, b) : d); L.age = num(L.age, 0, LIFE, 0); L.t = num(L.t, 0, 1, 0.3); L.hday = num(L.hday, 0, 1e6, 0); L.gen = num(L.gen, 1, 1e6, 1);
  for (const p of L.p) { const n = newNeeds(); for (const k in n) p[k] = num(p[k], 0, k === "shell" ? 3 : 100, n[k]); p.skin = num(p.skin, 0, 3, 0) | 0; p.name = String(p.name || newName()).replace(/[<>&"]/g, "").slice(0, 14); if (p.pos && !(Array.isArray(p.pos) && p.pos.length >= 3 && p.pos.every(Number.isFinite))) p.pos = null; }
  L.book = { ...newBook(), ...L.book }; return L;
}
export function keep(L) { save.life = L; store(); }

/* potrebe: vrne spremembo oklepa zaradi lakote ali mraza (večinoma 0) */
export function stepNeeds(p, dt, o) {
  const k = D().need, act = o.move ? 1.25 : 1; p.food = clamp(p.food - dt * 0.18 * k * act * (o.sleep ? 0.45 : 1), 0, 100);
  p.zz = clamp(p.zz + (o.sleep ? dt * (o.home ? 7.5 : 5) : -dt * 0.17 * k * act * (p.warm < 20 ? 1.6 : 1)), 0, 100);
  const goal = clamp(56 + o.warm * 70, 0, 100), r = goal > p.warm ? 0.07 : 0.022 * k; p.warm = clamp(p.warm + (goal - p.warm) * (1 - Math.exp(-r * dt)), 0, 100);
  p.bad = p.food <= 0 || p.warm < 4 ? (p.bad || 0) + dt : 0; if (p.bad > 60) { p.bad = 0; return -0.5; } return 0;
}
/* udobje doma: vsota udobja stvari, največ 30 → 0..1; zvezdice 0..5 */
export const cosy = (list, thing) => { let c = 0, w = 0; const kinds = new Set(); for (const id of list) { const t = thing[id]; if (!t) continue; c += t.comfort; w += t.warm; if (!kinds.has(id)) { kinds.add(id); c += 0.6; } } return { c, w, k: clamp(c / 26, 0, 1), stars: Math.min(5, Math.floor(c / 5)) }; };

export const treeEntry = (L, cause) => ({ n: L.p[0].name, s: L.p[0].skin, g: L.gen, d: Math.floor(L.age), c: cause, k: L.kids.map((q) => q.n) });
export const childOf = (L) => ({ n: newName([...L.tree.map((q) => q.n), ...L.kids.map((q) => q.n), ...L.p.map((q) => q.name)]), s: Math.random() < 0.5 ? L.p[0].skin : Math.floor(rnd(0, 4)), born: L.age });

/* pravilne slovenske oblike: 1 bolhji dan, 2 bolhja dneva, 3 bolhji dnevi, 5 bolhjih dni */
export const plural = (n, a, b, c, d) => { const m = Math.abs(n) % 100; return m === 1 ? a : m === 2 ? b : m === 3 || m === 4 ? c : d; };
export const days = (n) => n + " " + tr(plural(n, "bolhji dan", "bolhja dneva", "bolhji dnevi", "bolhjih dni"), n === 1 ? "flea day" : "flea days");
