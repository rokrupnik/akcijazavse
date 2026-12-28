/* ===========================================================
   KOCKOGRAD — čarobni načrti: pripravljene stavbe iz blokov (brez three.js)
   PLANS: [{ id, n:[sl,en], ic, size:[w,h,d], blocks:[[x,y,z,v],…] }]   v = id | stanje << 8
     Izhodišče (0,0,0) je sredina tlorisa, y = 0 je prvi blok NAD tlemi, y = -1 so tla stavbe.
     Pročelje gleda proti +Z (smer 2). blocks so urejeni po vrsti gradnje (od spodaj navzgor).
     air: [[x,y,z],…] prostor, ki mora biti prazen. beds, doors, lamps: položaji za vaščane.
   planBlocks(plan, rot) -> bloki, zasukani za rot četrtin (smer 0→1→2→3).
   Stamp: orodje za risanje stavb; isto uporablja tudi generator sveta.
   =========================================================== */
import { B, BLOCKS, rotState, DX, DZ } from "./w-blocks.js";

export const S = (k, r = 0) => { if (typeof k === "number") return k; const id = k === "air" ? 0 : B[k]; if (id === undefined) throw new Error("ni bloka " + k); return id | r << 8; };
const K0 = 512, key = (x, y, z) => ((y + 64) * 1024 + (z + K0)) * 1024 + (x + K0);
export class Stamp {
  constructor() { this.m = new Map(); }
  put(x, y, z, k, r = 0) { this.m.set(key(x, y, z), S(k, r)); return this; }
  get(x, y, z) { return this.m.get(key(x, y, z)); }
  del(x, y, z) { this.m.delete(key(x, y, z)); return this; }
  box(x0, y0, z0, x1, y1, z1, k, r = 0) { const v = typeof k === "function" ? null : S(k, r); for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.m.set(key(x, y, z), v === null ? S(k(x, y, z)) : v); return this; }
  walls(x0, y0, z0, x1, y1, z1, k) { this.box(x0, y0, z0, x1, y1, z0, k); this.box(x0, y0, z1, x1, y1, z1, k); this.box(x0, y0, z0, x0, y1, z1, k); return this.box(x1, y0, z0, x1, y1, z1, k); }
  /* valj; t = debelina stene (0 = poln) */
  cyl(cx, cz, r, y0, y1, k, t = 0) { const R = Math.ceil(r); for (let y = y0; y <= y1; y++) for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, z); if (d <= r && (!t || d > r - t)) this.put(cx + x, y, cz + z, typeof k === "function" ? k(cx + x, y, cz + z) : k); } return this; }
  /* dvokapnica: sleme vzdolž osi ax; w = polnilo zatrepa */
  gable(x0, z0, x1, z1, y, mat, ax = "x", w = null, over = 1) {
    const X = ax === "x", a0 = X ? z0 : x0, a1 = X ? z1 : x1, b0 = (X ? x0 : z0) - over, b1 = (X ? x1 : z1) + over, sl = mat + "_kl", P = (a, yy, b, k, r) => (X ? this.put(b, yy, a, k, r) : this.put(a, yy, b, k, r));
    for (let k = -over; ; k++) { const lo = a0 + k, hi = a1 - k, yy = y + k; if (lo > hi) break; if (lo === hi) { for (let b = b0; b <= b1; b++) P(lo, yy, b, mat); break; }
      for (let b = b0; b <= b1; b++) { P(lo, yy, b, sl, X ? 2 : 1); P(hi, yy, b, sl, X ? 0 : 3); }
      if (w && k >= 0) for (const b of [b0 + over, b1 - over]) for (let a = lo + 1; a < hi; a++) P(a, yy, b, w); } return this;
  }
  /* štirikapnica s koničastim vrhom */
  hip(x0, z0, x1, z1, y, mat, over = 1, tip = null) {
    const sl = mat + "_kl"; let k = -over, yy = y - over; for (; ; k++, yy++) { const a = x0 + k, b = x1 - k, c = z0 + k, e = z1 - k; if (a > b || c > e) break; if (a === b && c === e) { this.put(a, yy, c, mat); yy++; break; } if (a === b) { for (let z = c; z <= e; z++) this.put(a, yy, z, mat); yy++; break; } if (c === e) { for (let x = a; x <= b; x++) this.put(x, yy, c, mat); yy++; break; }
      for (let x = a + 1; x < b; x++) { this.put(x, yy, c, sl, 2); this.put(x, yy, e, sl, 0); } for (let z = c + 1; z < e; z++) { this.put(a, yy, z, sl, 1); this.put(b, yy, z, sl, 3); } this.put(a, yy, c, sl, 1 | 8); this.put(b, yy, c, sl, 2 | 8); this.put(b, yy, e, sl, 3 | 8); this.put(a, yy, e, sl, 8); }
    if (tip) this.put((x0 + x1) >> 1, yy, (z0 + z1) >> 1, tip); return yy;
  }
  /* okrogla koničasta streha */
  cone(cx, cz, r, y, mat, h = r * 1.6, tip = null) { let yy = y; for (let i = 0; i < h; i++, yy++) { const q = (r + 0.4) * (1 - i / h) ** 0.92; this.cyl(cx, cz, q, yy, yy, mat, q > 2 ? 1.6 : 0); } this.put(cx, yy, cz, mat); if (tip) this.put(cx, yy + 1, cz, tip); return this; }
  /* zobci vzdolž roba pravokotnika */
  crenel(x0, z0, x1, z1, y, k) { for (let x = x0; x <= x1; x++) for (const z of [z0, z1]) if ((x - x0) % 2 === 0) this.put(x, y, z, k); for (let z = z0; z <= z1; z++) for (const x of [x0, x1]) if ((z - z0) % 2 === 0) this.put(x, y, z, k); return this; }
  door(x, y, z, r = 2, k = "vrata") { return this.put(x, y, z, k, r).put(x, y + 1, z, k, r | 8); }
  /* postelja: (x,z) nožni del, vzglavje v smeri r */
  bed(x, y, z, r) { return this.put(x, y, z, "postelja", r).put(x + DX[r], y, z + DZ[r], "postelja", r | 8); }
  add(st, dx = 0, dy = 0, dz = 0, rot = 0) { for (const [x, y, z, v] of st.list()) { const [a, b] = turn(x, z, rot); this.m.set(key(a + dx, y + dy, b + dz), rotState(v, rot)); } return this; }
  list() { const o = []; for (const [k, v] of this.m) { const x = k % 1024, q = Math.floor(k / 1024), z = q % 1024, y = Math.floor(q / 1024); o.push([x - K0, y - 64, z - K0, v]); } return o; }
}
/* zasuk tlorisa za r četrtin v smeri urinega kazalca (sever → vzhod) */
export const turn = (x, z, r) => (r &= 3, r === 0 ? [x, z] : r === 1 ? [-z, x] : r === 2 ? [-x, -z] : [z, -x]);

export const PLANS = [], PLAN = {};
function plan(id, sl, en, ic, f, o = {}) {
  const s = new Stamp(); f(s); const all = s.list(), blocks = all.filter((b) => b[3]), air = all.filter((b) => !b[3]).map((b) => b.slice(0, 3));
  const late = (v) => { const sh = BLOCKS[v & 255].shape; return ["door", "torch", "ladder", "cross", "flag", "pane", "boxes", "gate"].includes(sh) && !BLOCKS[v & 255].full ? 1 : 0; };
  blocks.sort((a, b) => a[1] + late(a[3]) * 1.5 - b[1] - late(b[3]) * 1.5 || a[2] - b[2] || a[0] - b[0]);
  const mn = [99, 99, 99], mx = [-99, -99, -99]; for (const b of all) for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], b[i]); mx[i] = Math.max(mx[i], b[i]); }
  const at = (k) => blocks.filter((b) => BLOCKS[b[3] & 255].k.startsWith(k) && !(b[3] >> 8 & 8)).map((b) => b.slice(0, 3));
  const p = { id, n: [sl, en], ic, blocks, air, min: mn, max: mx, size: [mx[0] - mn[0] + 1, mx[1] - mn[1] + 1, mx[2] - mn[2] + 1], beds: at("postelja"), doors: at("vrata"), lamps: blocks.filter((b) => BLOCKS[b[3] & 255].light).map((b) => b.slice(0, 3)), ...o }; PLANS.push(p); PLAN[id] = p; return p;
}
export const planBlocks = (p, rot = 0) => { const q = typeof p === "string" ? PLAN[p] : p; return rot & 3 ? q.blocks.map(([x, y, z, v]) => [...((t) => [t[0], y, t[1]])(turn(x, z, rot)), rotState(v, rot)]) : q.blocks; };

/* ---------- hiše ---------- */
export function cottage(s, o = {}) {
  const { w = "omet", roof = "strh_r", floor = "deske", post = "hrast", base = "tlak", ped = "mak" } = o; s.box(-4, -1, -3, 4, -1, 3, base).box(-3, -1, -2, 3, -1, 2, floor); s.box(-3, 0, -2, 3, 3, 2, "air");
  s.walls(-4, 0, -3, 4, 3, 3, w); s.walls(-4, 0, -3, 4, 0, 3, base); for (const x of [-4, 4]) for (const z of [-3, 3]) s.box(x, 0, z, x, 3, z, post);
  s.door(0, 0, 3); for (const x of [-2, 2]) for (const z of [-3, 3]) s.box(x, 1, z, x, 2, z, "okno"); s.box(-4, 1, 0, -4, 2, 0, "okno", 1); s.box(4, 1, 0, 4, 2, 0, "okno", 1);
  s.gable(-4, -3, 4, 3, 4, roof, "x", w === "omet" ? "predalcje" : w); for (const x of [-4, 4]) s.put(x, 5, 0, "okno", 1);
  s.bed(-3, 0, -1, 0); s.put(-2, 0, -2, "omarica").put(2, 0, -2, "pec").put(3, 0, -2, "omarica").put(3, 0, 1, "miza").put(2, 0, 1, "stol", 1).put(3, 1, 1, "loncek"); s.put(0, 3, 0, "lucka"); s.box(-1, 0, -1, 1, 0, 0, "preproga");
  s.box(2, 4, -2, 2, 7, -2, "opeka").put(2, 8, -2, "kamin"); for (const x of [-2, 2]) s.put(x, 0, 4, ped); s.put(-1, 2, 4, "bakla", 1).put(1, 2, 4, "bakla", 1); s.put(0, -1, 4, base).put(0, 0, 4, "air").put(0, 1, 4, "air"); return s;
}
plan("hiska", "Hiška", "Cottage", "🏠", (s) => cottage(s));
export function bigHouse(s, o = {}) {
  const { w1 = "opeka", w2 = "omet", roof = "strh_m" } = o; s.box(-7, -1, -5, 7, -1, 5, "tlak").box(-6, -1, -4, 6, -1, 4, "deske_r"); s.box(-6, 0, -4, 6, 7, 4, "air"); s.walls(-7, 0, -5, 7, 3, 5, w1); s.box(-7, 4, -5, 7, 4, 5, "deske"); s.walls(-7, 4, -5, 7, 4, 5, "deske_t"); s.walls(-7, 5, -5, 7, 7, 5, w2);
  for (const x of [-7, -3, 3, 7]) for (const z of [-5, 5]) s.box(x, 5, z, x, 7, z, "hrast"); for (const x of [-7, 7]) for (const z of [-5, 5]) s.box(x, 0, z, x, 3, z, "grajski"); s.door(0, 0, 5).door(-1, 0, 5);
  for (const z of [-5, 5]) for (const x of [-5, 5]) { s.box(x, 1, z, x, 2, z, "okno"); s.box(x, 5 + 1, z, x, 6, z, "okno"); s.box(x + (x < 0 ? 1 : -1), 1, z, x + (x < 0 ? 1 : -1), 2, z, "okno"); } for (const x of [-1, 0, 1]) { s.put(x, 6, 5, "okno"); if (x) s.put(x, 6, -5, "okno"); } for (const x of [-7, 7]) for (const z of [-2, 2]) { s.box(x, 1, z, x, 2, z, "okno", 1); s.put(x, 6, z, "okno", 1); }
  s.gable(-7, -5, 7, 5, 8, roof, "x", w2); for (const x of [-7, 7]) for (const z of [-1, 0, 1]) s.box(x, 9, z, x, 10, z, "okno", 1);
  /* stopnice v nadstropje */
  for (let i = 0; i < 5; i++) { s.put(-6 + i + 1, i, -4, "deske_st", 1); if (i) s.box(-5 + i, 0, -4, -5 + i, i - 1, -4, "deske"); } s.box(-5, 4, -4, -2, 4, -4, "air").put(-1, 4, -4, "deske_st", 1); s.box(-5, 5, -3, -2, 5, -3, "ograja");
  s.put(6, 0, -4, "pec").put(5, 0, -4, "omarica").put(4, 0, -4, "omarica").put(3, 0, 1, "miza").put(4, 0, 1, "miza").put(2, 0, 1, "stol", 1).put(5, 0, 1, "stol", 3).put(3, 1, 1, "loncek"); s.box(-3, 0, 0, 0, 0, 2, "preproga"); s.put(-6, 0, 3, "klop", 3).put(-6, 0, 2, "klop", 3);
  s.bed(5, 5, -3, 0).bed(3, 5, -3, 0).bed(-6, 5, 2, 0); s.put(4, 5, -4, "omarica").put(6, 5, 4, "skrinja").put(-6, 5, 4, "omarica").put(-5, 5, 4, "loncek"); s.put(-3, 3, 1, "lucka").put(3, 3, 1, "lucka").put(3, 7, 0, "lucka").put(-3, 7, 0, "lucka"); s.box(5, 8, -3, 5, 13, -3, "opeka").put(5, 14, -3, "kamin");
  /* vhodna streha in rože */
  s.box(-2, -1, 6, 1, -1, 7, "tlak").box(-2, 0, 6, 1, 2, 7, "air"); for (const x of [-2, 1]) s.box(x, 0, 7, x, 2, 7, "ograja"); s.box(-2, 3, 6, 1, 3, 7, "deske_t_pl"); for (const x of [-5, -4, 4, 5]) s.put(x, 0, 6, x % 2 ? "zvoncica" : "ivanjscica"); s.put(-3, 2, 6, "bakla", 1).put(2, 2, 6, "bakla", 1); return s;
}
plan("velika", "Velika hiša", "Big house", "🏡", (s) => bigHouse(s));

/* ---------- grad ---------- */
export function tower(s, x, z, h = 11, o = {}) {
  const k = o.k || "grajski", m = o.mix || k, W = (a, y, b) => ((a * 7 + y * 13 + b * 5) % 11 === 0 ? m : k); s.box(x - 3, -1, z - 3, x + 3, -1, z + 3, "tlak").box(x - 2, 0, z - 2, x + 2, h, z + 2, "air"); s.walls(x - 3, 0, z - 3, x + 3, h, z + 3, W); s.walls(x - 3, 0, z - 3, x + 3, 0, z + 3, "temni"); for (let y = 5; y < h; y += 5) s.box(x - 2, y, z - 2, x + 2, y, z + 2, "deske_r");
  s.box(x - 2, h, z - 2, x + 2, h, z + 2, "deske_r"); s.box(x - 4, h, z - 4, x + 4, h, z - 4, k + "_pl", 1).box(x - 4, h, z + 4, x + 4, h, z + 4, k + "_pl", 1).box(x - 4, h, z - 3, x - 4, h, z + 3, k + "_pl", 1).box(x + 4, h, z - 3, x + 4, h, z + 3, k + "_pl", 1);
  const T = h + 1; if (o.roof) { s.walls(x - 4, T, z - 4, x + 4, T, z + 4, k); for (const a of [-4, 4]) for (const b of [-4, 4]) s.box(x + a, T, z + b, x + a, T + 3, z + b, k); for (const a of [-1, 1]) for (const b of [-4, 4]) { s.box(x + a * 2, T + 1, z + b, x + a * 2, T + 3, z + b, k); s.box(x + b, T + 1, z + a * 2, x + b, T + 3, z + a * 2, k); } s.walls(x - 4, T + 3, z - 4, x + 4, T + 3, z + 4, k); s.hip(x - 4, z - 4, x + 4, z + 4, T + 4, o.roof, 1, o.flag || "zast_r"); s.put(x, T + 3, z, "lucka"); s.box(x - 3, T + 4, z, x + 3, T + 4, z, "deske_t"); }
  else { s.walls(x - 4, T, z - 4, x + 4, T, z + 4, k); s.crenel(x - 4, z - 4, x + 4, z + 4, T + 1, k); s.box(x, T, z, x, T + 1, z, "ograja").put(x, T + 2, z, o.flag || "zast_r"); }
  /* lestev v kotu skozi vsa nadstropja */
  for (let y = 0; y <= h; y++) s.put(x - 2, y, z - 2, "lestev", 0); s.put(x + 2, 3, z + 2, "lucka"); if (h > 9) s.put(x + 2, 8, z + 2, "lucka"); for (let y = 2; y < h - 1; y += 5) for (const [a, b, r] of [[0, -3, 0], [0, 3, 0], [-3, 0, 1], [3, 0, 1]]) { s.put(x + a, y, z + b, "okno_g", r); s.put(x + a, y + 1, z + b, "okno_g", r); }
  if (o.door !== undefined) { const r = o.door, X = x + DX[r] * 3, Z = z + DZ[r] * 3; s.door(X, 0, Z, r, "vrata_g"); s.put(X, 2, Z, k); } return s;
}
plan("stolp", "Stolp", "Tower", "🗼", (s) => { tower(s, 0, 0, 13, { roof: "strh_m", door: 2, flag: "zast_o" }); s.put(-1, 1, 4, "bakla", 1).put(1, 1, 4, "bakla", 1); });
/* zid: dolžina vzdolž X, zunanja stran +Z, pohodna pot na vrhu */
export function wall(s, x0, x1, z, o = {}) { const k = o.k || "grajski"; for (let x = x0; x <= x1; x++) { for (let y = -1; y <= 5; y++) for (let a = -1; a <= 1; a++) s.put(x, y, z + a, y < 1 ? "temni" : (x * 5 + y * 3) % 13 === 0 ? o.mix || k : k); const out = o.in ? -1 : 1; s.put(x, 5, z - 2 * out, k + "_pl", 1).put(x, 5, z + 2 * out, k + "_pl", 1).put(x, 6, z + 2 * out, k); if ((x - x0) % 2 === 0) s.put(x, 7, z + 2 * out, k); s.box(x, 6, z - 1, x, 7, z + 1, "air"); if ((x - x0) % 6 === 3) s.put(x, 3, z + 2 * out, "bakla", (out > 0 ? 0 : 2) + 1); } return s; }
plan("obzidje", "Obzidje", "Castle wall", "🧱", (s) => wall(s, -6, 6, 0), { snap: 13 });
export function gatehouse(s, x, z, o = {}) {
  const k = "grajski"; for (const a of [-6, 6]) { s.box(x + a - 2, -1, z - 2, x + a + 2, 9, z + 2, k); s.walls(x + a - 2, 0, z - 2, x + a + 2, 0, z + 2, "temni"); s.box(x + a - 1, 0, z - 1, x + a + 1, 8, z + 1, "air"); s.walls(x + a - 3, 9, z - 3, x + a + 3, 9, z + 3, k + "_pl", 1); s.walls(x + a - 3, 10, z - 3, x + a + 3, 10, z + 3, k); s.crenel(x + a - 3, z - 3, x + a + 3, z + 3, 11, k); s.put(x + a, 10, z, "ograja").put(x + a, 11, z, "ograja").put(x + a, 12, z, a < 0 ? "zast_r" : "zast_o"); for (let y = 0; y <= 9; y++) s.put(x + a, y, z - 1, "lestev", 0); s.door(x + a, 0, z - 2, 0, "vrata_g"); s.put(x + a, 4, z + 2, "okno_g").put(x + a, 5, z + 2, "okno_g").put(x + a, 6, z + 1, "lucka"); s.put(x + a, 2, z + 3, "bakla", 1); }
  s.box(x - 3, -1, z - 2, x + 3, -1, z + 2, "tlak").box(x - 3, 0, z - 2, x + 3, 5, z + 2, "air").box(x - 3, 6, z - 2, x + 3, 8, z + 2, k); s.put(x - 3, 5, z, k).put(x + 3, 5, z, k); for (const q of [-2, 2]) { s.put(x - 3, 5, z + q, "grajski_st", 3 | 4).put(x + 3, 5, z + q, "grajski_st", 1 | 4); } s.box(x - 2, 5, z + 1, x + 2, 5, z + 1, "resetka"); s.box(x - 1, 7, z + 2, x + 1, 7, z + 2, "grajski_okras"); s.crenel(x - 3, z - 2, x + 3, z + 2, 9, k); for (const q of [-1, 1]) s.put(x + q, 5, z - 1, "lucka"); s.box(x - 3, 9, z - 1, x + 3, 10, z + 1, "air"); return s;
}
plan("vrata_g", "Grajska vrata", "Castle gate", "🚪", (s) => gatehouse(s, 0, 0));
export function keep(s, x, z, o = {}) {
  const k = "grajski", r = o.roof || "strh_r"; s.box(x - 7, -1, z - 5, x + 7, -1, z + 5, "marmor"); s.box(x - 6, 0, z - 4, x + 6, 12, z + 4, "air"); s.walls(x - 7, 0, z - 5, x + 7, 12, z + 5, k); s.walls(x - 7, 0, z - 5, x + 7, 0, z + 5, "temni"); s.box(x - 6, 6, z - 4, x + 6, 6, z + 4, "deske_r");
  for (const a of [-7, 7]) for (const b of [-5, 5]) { s.box(x + a - 1, -1, z + b - 1, x + a + 1, 14, z + b + 1, k); s.hip(x + a - 1, z + b - 1, x + a + 1, z + b + 1, 15, "strh_m", 1, "zast_o"); }
  s.walls(x - 7, 13, z - 5, x + 7, 13, z + 5, k); s.gable(x - 5, z - 4, x + 5, z + 4, 13, r, "x", k, 0); for (const a of [-4, -2, 2, 4]) for (const b of [-5, 5]) { s.box(x + a, 2, z + b, x + a, 4, z + b, "okno_g"); s.box(x + a, 8, z + b, x + a, 10, z + b, "okno_g"); } for (const a of [-7, 7]) for (const b of [-2, 2]) { s.box(x + a, 2, z + b, x + a, 4, z + b, "okno_g", 1); s.box(x + a, 8, z + b, x + a, 10, z + b, "okno_g", 1); }
  s.door(x, 0, z + 5, 2, "vrata_g").door(x - 1, 0, z + 5, 2, "vrata_g"); s.box(x - 1, 3, z + 5, x, 3, z + 5, "grajski_okras"); s.box(x - 2, -1, z + 6, x + 1, -1, z + 6, "marmor");
  /* prestolna dvorana, zgoraj spalnica */
  s.box(x - 1, 0, z - 2, x, 0, z + 4, "preproga"); s.box(x - 2, 0, z - 4, x + 1, 0, z - 3, "marmor_pl"); s.put(x, 1, z - 4, "zlato").put(x - 1, 1, z - 4, "zlato").put(x, 2, z - 4, "zlato").put(x - 1, 2, z - 4, "zlato"); s.put(x, 1, z - 3, "stol").put(x - 1, 1, z - 3, "stol"); for (const a of [-5, 4]) { s.box(x + a, 0, z - 2, x + a, 5, z - 2, "steber").box(x + a, 0, z + 2, x + a, 5, z + 2, "steber"); s.put(x + a + 1, 5, z, "lucka"); }
  for (let i = 0; i < 7; i++) { s.put(x - 5 + i, i, z - 4, "deske_st", 1); if (i) s.put(x - 5 + i, i - 1, z - 4, "deske"); } s.box(x - 4, 6, z - 4, x, 6, z - 4, "air"); s.put(x + 1, 6, z - 4, "deske_st", 1); s.box(x - 4, 7, z - 3, x, 7, z - 3, "ograja"); s.bed(x + 4, 7, z - 2, 0).bed(x + 5, 7, z - 2, 0); s.put(x + 3, 7, z - 3, "omarica").put(x + 6, 7, z + 3, "skrinja").put(x - 5, 7, z + 3, "miza").put(x - 4, 7, z + 3, "stol", 1).put(x + 3, 11, z, "lucka").put(x - 3, 11, z, "lucka"); s.box(x + 2, 7, z, x + 5, 7, z + 1, "preproga"); return s;
}
plan("palas", "Grajska palača", "Castle keep", "👑", (s) => keep(s, 0, 0));
plan("grad", "Grad", "Castle", "🏰", (s) => {
  const R = 17; s.box(-R + 3, -1, -R + 3, R - 3, -1, R - 3, "trava").box(-R + 3, 0, -R + 3, R - 3, 8, R - 3, "air"); s.box(-3, -1, 5, 2, -1, R, "tlak"); s.box(-9, -1, 5, 8, -1, 7, "tlak");
  const side = (r) => { const q = new Stamp(); wall(q, -R + 4, R - 4, R); s.add(q, 0, 0, 0, r); }; side(0); side(1); side(2); side(3); keep(s, 0, -5, {});
  const roofs = ["strh_m", "strh_m", "strh_m", "strh_m"]; [[-R, -R], [R, -R], [R, R], [-R, R]].forEach(([x, z], i) => { tower(s, x, z, 10, { roof: roofs[i], flag: ["zast_r", "zast_o", "zast_r", "zast_o"][i], door: x < 0 ? 1 : 3 }); const dx = -Math.sign(x), dz = -Math.sign(z); for (const [a, b, r] of [[dx * 3, 0, 1], [0, dz * 3, 0]]) { s.box(x + a, 6, z + b, x + a, 7, z + b, "air"); s.put(x + a, 5, z + b, "grajski"); } });
  gatehouse(s, 0, R); for (const x of [-9, 9]) { s.box(x, 6, R, x, 8, R, "air"); }
  s.put(-10, -1, 9, "voda"); s.walls(-11, 0, 8, -9, 0, 10, "tlak").put(-10, 0, 9, "voda"); for (const a of [-11, -9]) for (const b of [8, 10]) s.box(a, 1, b, a, 2, b, "ograja"); s.hip(-11, 8, -9, 10, 3, "strh_r", 0);
  s.box(8, 0, 9, 11, 0, 11, "seno", 1).box(9, 1, 10, 10, 1, 11, "seno", 1); s.put(7, 0, 11, "sod").put(-12, 0, 12, "zaboj").put(-12, 1, 12, "zaboj").put(-11, 0, 12, "sod"); for (const x of [-6, 5]) for (const z of [9, 12]) s.put(x, 0, z, "ulicna").put(x, 1, z, "ulicna").put(x, 2, z, "svetilka"); for (const x of [-4, 3]) for (let z = 6; z < 14; z += 2) s.put(x, 0, z, z % 4 ? "mak" : "ivanjscica");
});
plan("most", "Most", "Bridge", "🌉", (s) => { const h = (x) => Math.round(3.4 * Math.cos(x / 10 * 1.45)); for (let x = -10; x <= 10; x++) { const y = h(x), n = h(x + (x < 0 ? -1 : 1)); for (let z = -2; z <= 2; z++) { s.put(x, y - 1, z, "tlak"); s.box(x, y, z, x, y + 2, z, "air"); if (n < y) s.put(x, y - 1, z, "tlak_st", x < 0 ? 1 : 3); if (Math.abs(x) < 8 && y > 1) s.put(x, y - 2, z, "grajski"); } for (const z of [-3, 3]) { s.box(x, Math.max(-1, y - 2), z, x, y, z, "grajski"); s.put(x, y + 1, z, "zidec"); } if (Math.abs(x) === 7) for (const z of [-3, 3]) s.box(x, -4, z, x, y - 2, z, "grajski"); } for (const x of [-10, 0, 10]) for (const z of [-3, 3]) s.put(x, h(x) + 1, z, "grajski").put(x, h(x) + 2, z, "svetilka"); });
export function garage(s) { s.box(-5, -1, -5, 5, -1, 5, "gladek").box(-4, 0, -4, 4, 4, 4, "air"); s.walls(-5, 0, -5, 5, 4, 5, "opeka_b"); s.walls(-5, 0, -5, 5, 0, 5, "opeka_s"); for (const x of [-5, 5]) s.box(x, 0, 5, x, 4, 5, "opeka"); s.box(-3, 0, 5, 3, 3, 5, "air"); s.box(-3, 3, 5, 3, 3, 5, "deske_t_pl", 1); s.box(-5, 5, -5, 5, 5, 5, "strh_s"); s.walls(-6, 5, -6, 6, 5, 6, "gladek_pl"); s.box(-5, 1, -2, -5, 2, 2, "okno", 1).box(5, 1, -2, 5, 2, 2, "okno", 1); s.put(-4, 0, -4, "zaboj").put(-3, 0, -4, "zaboj").put(-4, 1, -4, "zaboj").put(4, 0, -4, "sod").put(3, 0, -4, "omarica").put(-4, 0, -2, "miza"); for (const x of [-2, 2]) s.put(x, 4, 0, "svet_bela"); s.put(-4, 2, 6, "bakla", 1).put(4, 2, 6, "bakla", 1); s.box(-3, -1, 6, 3, -1, 8, "asfalt").box(-1, -1, 6, 1, -1, 6, "asf_rumena"); s.put(-1, 6, 0, "b_rdeca").put(0, 6, 0, "b_rumena").put(1, 6, 0, "b_modra"); return s; }
plan("garaza", "Garaža", "Garage", "🚗", garage);
export function well(s) { s.box(-2, -1, -2, 2, -1, 2, "tlak").box(-1, -4, -1, 1, -1, 1, "tlak").box(0, -3, 0, 0, 0, 0, "voda"); s.walls(-1, 0, -1, 1, 0, 1, "tlak"); for (const x of [-1, 1]) s.box(x, 1, 0, x, 2, 0, "ograja"); s.gable(-1, -1, 1, 1, 3, "strh_r", "x", null); s.put(0, 2, 0, "ograja"); return s; }
plan("vodnjak", "Vodnjak", "Well", "🪣", well);
plan("drevesna", "Drevesna hiša", "Tree house", "🌳", (s) => { s.box(-1, -1, -1, 1, 12, 1, "hrast"); for (const [x, z] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-2, -2], [2, 1]]) s.box(x, 0, z, x, (x + z) & 1 ? 1 : 2, z, "hrast"); s.box(-5, 6, -5, 5, 6, 5, "deske"); s.box(-4, 7, -4, 4, 9, 3, (x, y, z) => (Math.abs(x) < 2 && Math.abs(z) < 2 ? "hrast" : "air")); s.walls(-4, 7, -4, 4, 9, 3, "deske_r"); s.door(-3, 7, 3); s.put(2, 8, 3, "okno").put(3, 8, 3, "okno").put(-4, 8, 0, "okno", 1).put(4, 8, 0, "okno", 1).put(4, 8, -1, "okno", 1).put(-2, 8, -4, "okno").put(2, 8, -4, "okno"); s.box(-5, 7, 5, 5, 7, 5, "ograja").box(-5, 7, 4, -5, 7, 4, "ograja").box(5, 7, 4, 5, 7, 4, "ograja"); s.gable(-4, -4, 4, 3, 10, "slama", "x", "deske_r"); s.box(-1, 10, -1, 1, 16, 1, "hrast"); s.bed(3, 7, -2, 0).put(-3, 7, -3, "omarica").put(-3, 9, -1, "lucka").put(3, 9, 1, "lucka").put(3, 7, 2, "miza"); s.put(-4, 6, 5, "lestev", 2).put(-4, 7, 5, "air"); for (let y = 0; y <= 6; y++) { s.put(-4, y, 6, "ograja").put(-4, y, 5, "lestev", 2); } s.put(-4, 7, 6, "air"); for (const [x, y, z, r] of [[0, 18, 0, 4.6], [-4, 16, -2, 3], [4, 16.5, 1, 3], [1, 16, 4, 2.8], [0, 16, -4, 2.8]]) for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) for (let c = -5; c <= 5; c++) if (Math.hypot(a, b * 1.25, c) < r - ((a * 7 + b * 11 + c * 5) & 3) * 0.16) { const X = x + a, Y = Math.round(y + b), Z = z + c; if (Y > 14 && s.get(X, Y, Z) === undefined) s.put(X, Y, Z, "l_hrast"); } });
export function barn(s) { s.box(-6, -1, -5, 6, -1, 5, "pot").box(-5, 0, -4, 5, 5, 4, "air"); s.walls(-6, 0, -5, 6, 5, 5, "b_rdeca"); s.walls(-6, 0, -5, 6, 0, 5, "tlak"); for (const x of [-6, 6]) for (const z of [-5, 5]) s.box(x, 0, z, x, 5, z, "b_bela"); s.box(-2, 0, 5, 2, 3, 5, "air"); s.box(-3, 0, 5, -3, 4, 5, "b_bela").box(3, 0, 5, 3, 4, 5, "b_bela").box(-3, 4, 5, 3, 4, 5, "b_bela"); s.gable(-6, -5, 6, 5, 6, "strh_s", "z", "b_rdeca"); s.box(-1, 7, 5, 1, 8, 5, "okno"); s.box(-5, 0, -4, -3, 1, -2, "seno").put(-5, 2, -4, "seno").box(4, 0, -4, 5, 0, 1, "seno", 2); s.box(-5, 0, 1, -3, 0, 1, "ograja").put(-3, 0, 2, "vrtna_vrata", 1).put(-3, 0, 3, "ograja").put(-3, 0, 4, "ograja"); s.put(0, 5, 0, "lucka").put(5, 0, 4, "sod"); return s; }
plan("skedenj", "Skedenj", "Barn", "🐮", barn);
export function fountain(s) { s.cyl(0, 0, 5.4, -1, -1, "tlak").cyl(0, 0, 4.4, -2, -2, "tlak").cyl(0, 0, 4.4, -1, 0, "marmor", 1.2).cyl(0, 0, 3.3, -1, -1, "marmor").cyl(0, 0, 3.3, 0, 0, "voda"); s.box(0, -1, 0, 0, 2, 0, "steber"); s.cyl(0, 0, 1.5, 3, 3, "marmor_pl", 0).put(0, 4, 0, "kristal_m").put(0, 3, 0, "steber"); return s; }
plan("vodomet", "Vodomet", "Fountain", "⛲", fountain);
export function lighthouse(s, h = 22) { const R = (y) => 4.6 - y / h * 1.8; for (let y = -3; y <= h; y++) s.cyl(0, 0, R(Math.max(0, y)), y, y, y < 0 ? "tlak" : (y / 4 | 0) % 2 ? "b_bela" : "b_rdeca", y < 0 ? 0 : 1.25); for (let y = 0; y <= h; y++) s.cyl(0, 0, R(y) - 1.25, y, y, "air"); s.cyl(0, 0, 3.4, -1, -1, "gladek"); s.cyl(0, 0, 4.6, h + 1, h + 1, "gladek"); for (let y = 0; y <= h + 1; y++) { s.put(0, y, -1, "hrast").put(0, y, 0, "lestev", 0); } s.cyl(0, 0, 4.6, h + 2, h + 2, "zelezna", 1); s.cyl(0, 0, 2.5, h + 2, h + 5, "steklo", 1.1); s.cyl(0, 0, 1, h + 3, h + 4, "svetilka").put(0, h + 2, -1, "air").put(0, h + 2, 0, "air"); s.put(0, h + 2, 2, "air").put(0, h + 3, 2, "air"); s.cone(0, 0, 3.2, h + 6, "strh_r", 4, "zast_r"); const z = Math.round(4.2); s.box(0, 0, z - 1, 0, 1, z, "air"); s.door(0, 0, z); s.put(0, 2, z, "b_rdeca"); s.box(-1, -1, z, 1, -1, z + 2, "tlak"); s.put(2, 1, 1, "lucka").put(2, 11, 0, "lucka"); return s; }
plan("svetilnik", "Svetilnik", "Lighthouse", "💡", (s) => lighthouse(s, 16));
/* skakalnica za avto: zalet proti -Z, 3 bloke visoko */
export function jumpRamp(s, w = 2, h = 3) { for (let x = -w; x <= w; x++) for (let i = 0; i < h * 2; i++) { const z = h - 1 - i, y = i >> 1; s.box(x, 0, z, x, Math.max(0, y - 1), z, "deske_r"); s.put(x, y, z, "skakalnica", 0 | (i & 1) << 2); } for (const x of [-w - 1, w + 1]) for (let i = 0; i < h * 2; i++) { const z = h - 1 - i; s.box(x, 0, z, x, (i >> 1), z, "b_rdeca"); } return s; }
plan("skakalnica", "Skakalnica", "Jump ramp", "🛹", (s) => jumpRamp(s));
plan("igrisce", "Igrišče", "Playground", "🎠", (s) => { s.box(-6, -1, -5, 6, -1, 5, "pesek").box(-6, 0, -5, 6, 4, 5, "air"); s.walls(-7, -1, -6, 7, -1, 6, "deske"); s.box(-5, 3, -4, -3, 3, -2, "deske"); for (const x of [-5, -3]) for (const z of [-4, -2]) s.box(x, 0, z, x, 2, z, "ograja").box(x, 4, z, x, 5, z, "ograja"); s.hip(-5, -4, -3, -2, 6, "strh_z", 0, "zast_o"); for (let y = 0; y <= 3; y++) s.put(-6, y, -3, "lestev", 1); for (let i = 0; i < 4; i++) s.put(-2 + i, 3 - i - (i ? 0 : 0), -3, "strh_r_kl", 3).box(-2 + i, 0, -3, -2 + i, Math.max(-1, 2 - i), -3, "b_modra"); for (const x of [2, 6]) s.box(x, 0, 2, x, 3, 2, "hrast"); s.box(2, 4, 2, 6, 4, 2, "hrast", 1); for (const x of [3, 5]) s.put(x, 3, 2, "zelezna").put(x, 2, 2, "zelezna").put(x, 1, 2, "deske_pl"); s.put(-4, 0, 3, "klop", 2).put(-3, 0, 3, "klop", 2).put(0, 0, 4, "ulicna").put(0, 1, 4, "ulicna").put(0, 2, 4, "svetilka"); });
