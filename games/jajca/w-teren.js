/* ===========================================================
   ZMAJEVA JAJCA — oblika sveta: območja, višine, reka, jezero,
   soteska, zmajeva gora s spiralno potjo, poti in barve tal.
   (x = desno, -z = naprej; gladina vode je povsod na y = 0)
   =========================================================== */
import { THREE, TAU, lerp, clamp, smooth, V, noise, fbm, segDist } from "../dnevnik/w-narava.js";

export const SIZE = 460, SEG = 368, LIM = 207, WY = 0;
/* rob zemljevida: zaobljen kvadrat */
export const edgeD = (x, z) => Math.pow(Math.pow(Math.abs(x) / 100, 6) + Math.pow(Math.abs(z) / 100, 6), 1 / 6) * 100;

/* ---------- območja ---------- */
export const REG = [
  { id: "vas", n: ["VAS LIPNICA", "LINDEN VILLAGE"], x: 12, z: 138, r: 62 },
  { id: "gozd", n: ["ŠEPETAJOČI GOZD", "WHISPERING FOREST"], x: -132, z: 72, r: 76 },
  { id: "barje", n: ["MEGLENO POKOPALIŠČE", "FOGGY GRAVEYARD"], x: -138, z: -118, r: 62 },
  { id: "ravnina", n: ["KENTAVRSKA RAVNINA", "CENTAUR PLAINS"], x: 136, z: 76, r: 74 },
  { id: "hribi", n: ["HRIBI VELIKANOV", "GIANTS' HILLS"], x: 142, z: -106, r: 66 },
  { id: "soteska", n: ["PAJKOVA SOTESKA", "SPIDER GORGE"], x: -48, z: -74, r: 44 },
  { id: "gora", n: ["ZMAJEVA GORA", "DRAGON MOUNTAIN"], x: 28, z: -146, r: 70 },
];
const RI = Object.fromEntries(REG.map((r, i) => [r.id, i]));

/* ---------- krivulje ---------- */
const curve = (p, st) => { const c = new THREE.CatmullRomCurve3(p.map((q) => V(q[0], q[2] || 0, q[1]))), n = Math.ceil(c.getLength() / st), o = []; for (let i = 0; i <= n; i++) { const q = c.getPointAt(i / n); o.push([q.x, q.z, q.y]); } return o; };
export const RIVER = curve([[262, -2], [190, -10], [150, -3], [118, -15], [95, -20], [68, -8], [46, 12], [20, 35], [-10, 46], [-38, 38], [-64, 14], [-82, -7], [-98, -22], [-126, -42], [-168, -48], [-262, -62]], 4);
export const BROOK = curve([[78, -80], [74, -64], [64, -46], [62, -26], [56, 0]], 3);
export const GORGE = curve([[-20, -26], [-29, -46], [-47, -60], [-52, -82], [-67, -97], [-84, -114]], 2);
const near = (L, x, z) => { let b = 1e9, bi = 0, bt = 0; for (let i = 0; i < L.length - 1; i++) { const p = L[i], q = L[i + 1], dx = q[0] - p[0], dz = q[1] - p[1], t = clamp(((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t); if (d < b) { b = d; bi = i; bt = t; } } return [b, bi + bt]; };
const NO = [1e9, 0];
export const riverD = (x, z) => near(RIVER, x, z), brookD = (x, z) => (x > 20 && x < 115 && z > -115 && z < 30 ? near(BROOK, x, z) : NO);
/* soteska: [razdalja do sredine, razdalja vzdolž] */
export const gorgeD = (x, z) => (x > -140 && x < 40 && z > -170 && z < 30 ? near(GORGE, x, z) : NO);
const GN = GORGE.length - 1;
/* jezero z otočkom */
export const LAKE = { x: -62, z: 158, r: 26, ix: -65, iz: 161, ir: 5.2 };
export const POOL = { x: 80, z: -86, r: 8.5 };
/* grič sredi barja, do njega vodi brv */
export const ISLE = { x: -172, z: -98 };
/* prehodi čez reko */
export const FORD = { x: -98, z: -22 }, WBR = { x: 20, z: 35, L: 22 }, TBR = { x: 95, z: -20, L: 34 };
/* prostori, ki jih potrebujejo stavbe: [x, z, r, višina, prehod] */
export const PADS = [
  { x: 12, z: 138, r: 27, h: 3.1, f: 16 }, { x: 64, z: 168, r: 9, h: 9.4, f: 19 }, { x: -112, z: -140, r: 19, h: 2.5, f: 9 }, { x: -146, z: 44, r: 10, h: 3.6, f: 10 },
  { x: 136, z: 66, r: 15, h: 5.0, f: 20 }, { x: 170, z: 116, r: 15, h: 3.8, f: 15 }, { x: 146, z: -112, r: 21, h: 6.6, f: 14 }, { x: 95, z: -42, r: 5, h: 4.2, f: 9 }, { x: 95, z: 2, r: 5, h: 4.2, f: 9 }, { x: 20, z: 50, r: 4, h: 2.1, f: 8 }, { x: 20, z: 20, r: 4, h: 2.1, f: 8 }, { x: -108.5, z: -101, r: 4.5, h: 2.3, f: 7 },
];
/* gora: spirala poti */
export const MT = { x: 28, z: -146, a0: Math.PI / 2 + 0.05, turns: 1.45, r0: 61, r1: 17, h0: 5.2, h1: 47, w: 4.6 };
const mtR = (s) => MT.r0 + (MT.r1 - MT.r0) * s, mtH = (s) => MT.h0 + (MT.h1 - MT.h0) * clamp(s, 0, 1);
export const mtP = (s, off = 0) => { const a = MT.a0 + s * MT.turns * TAU, r = mtR(s) + off; return [MT.x + Math.cos(a) * r, MT.z + Math.sin(a) * r, mtH(s)]; };
/* za točko na gori: [višina, u = 0 na poti … 1 na naslednjem zavoju, s] */
export function mount(x, z) {
  const dx = x - MT.x, dz = z - MT.z, r = Math.hypot(dx, dz), T = MT.turns * TAU; if (r < MT.r1 + 1) return [MT.h1, 0, 1];
  let a = Math.atan2(dz, dx) - MT.a0; const per = 1 / MT.turns; let s = a / T; s -= Math.floor(s / per) * per; const s0 = (MT.r0 - r) / (MT.r0 - MT.r1); s += Math.floor((s0 - s) / per) * per;
  /* s = zavoj pod točko (zunaj), s + per = zavoj nad njo (znotraj) */
  const rn = mtR(s), rm = Math.max(mtR(s + per), MT.r1), D = rn - rm, u = clamp((rn - r) / D, 0, 1), k = MT.w / D, top = s + per > 1 ? 1 : 0;
  const uu = clamp(u + (noise(x * 0.13, z * 0.13, 64) * 0.13 + noise(x * 0.31, z * 0.31, 65) * 0.06) * smooth(k, k + 0.16, u) * smooth(1, 0.86, u), 0, 1); let sh = smooth(k, lerp(0.72, 0.9, noise(x * 0.06, z * 0.06, 3) * 0.5 + 0.5), uu); if (!top) sh = smooth(k, 1 - k * 0.9, uu);
  if (s < -0.02) { const h = lerp(MT.h0, mtH(s + per), smooth(0.0, 1 - k * 0.9, u) ** 1.5); return [h, u, s, s + per]; }
  return [lerp(mtH(s), mtH(s + per), sh), u, s, s + per];
}

/* ---------- poti po deželi: [x0, z0, x1, z1, polovica širine] ---------- */
const poly = (w, ...p) => p.slice(1).map((q, i) => [p[i][0], p[i][1], q[0], q[1], w]);
const smoothP = (w, ...p) => { const c = curve(p, 6); return poly(w, ...c); };
export const PATHS = [
  ...smoothP(1.9, [12, 138], [14, 112], [7, 82], [16, 60], [20, 48]), ...smoothP(1.8, [20, 22], [14, 6], [-4, -8], [-20, -26]), ...smoothP(1.8, [14, 6], [30, -22], [32, -54], [28, -82]),
  ...smoothP(1.9, [12, 138], [46, 132], [84, 112], [112, 88], [124, 72]), ...smoothP(1.8, [124, 72], [112, 44], [98, 18], [95, 0]), ...smoothP(1.9, [95, -40], [102, -62], [120, -80], [136, -96]),
  ...smoothP(1.8, [12, 138], [-20, 128], [-54, 118], [-92, 98], [-118, 76]), ...smoothP(1.7, [-118, 76], [-136, 54], [-134, 24], [-116, -2], [-98, -14]), ...smoothP(1.7, [-98, -30], [-104, -56], [-98, -88], [-108, -120]),
  ...smoothP(1.7, [-108, -120], [-96, -118], [-84, -114]), ...smoothP(1.7, [102, -62], [76, -52], [50, -62], [30, -80]), ...smoothP(1.6, [46, 132], [56, 148], [62, 160]), ...smoothP(1.6, [136, 66], [152, 88], [168, 112]),
  ...smoothP(1.5, [-118, 76], [-150, 88], [-176, 108]), ...smoothP(1.4, [-54, 118], [-52, 130]), ...GORGE.slice(1).map((q, i) => [GORGE[i][0], GORGE[i][1], q[0], q[1], 2.4]),
];
/* hitro iskanje poti: mreža 16 m */
const pg = new Map(); for (const q of PATHS) for (let i = Math.floor((Math.min(q[0], q[2]) - 6) / 16); i <= Math.floor((Math.max(q[0], q[2]) + 6) / 16); i++) for (let j = Math.floor((Math.min(q[1], q[3]) - 6) / 16); j <= Math.floor((Math.max(q[1], q[3]) + 6) / 16); j++) { const k = i * 999 + j; if (!pg.has(k)) pg.set(k, []); pg.get(k).push(q); }
export const pathD = (x, z) => { let b = 9; const l = pg.get(Math.floor(x / 16) * 999 + Math.floor(z / 16)); if (l) for (const q of l) b = Math.min(b, segDist(x, z, q) - q[4]); return b; };
const pathK = (x, z) => { const wx = x + noise(x * 0.09, z * 0.09, 41) * 0.9, wz = z + noise(x * 0.09, z * 0.09, 42) * 0.9; return 1 - smooth(-0.9, 0.7, pathD(wx, wz) + noise(x * 0.5, z * 0.5, 12) * 0.4); };

/* ---------- uteži območij ---------- */
const wA = new Float32Array(7);
export function weights(x, z) {
  const n = noise(x * 0.03, z * 0.03, 71) * 9 + noise(x * 0.09, z * 0.09, 72) * 3; for (let i = 0; i < 7; i++) { const q = REG[i]; wA[i] = smooth(q.r + 12, q.r - 14, Math.hypot(x - q.x, z - q.z) + n); }
  const [g, gs] = gorgeD(x, z), gr = lerp(26, 9, Math.max(smooth(GN * 0.88, GN, gs), smooth(GN * 0.1, 0, gs))); wA[5] = smooth(gr + 6, gr - 3, g + n * 0.3); const m = Math.hypot(x - MT.x, z - MT.z); wA[6] = smooth(74, 64, m + n * 0.4); wA[6] *= 1 - wA[5]; const o = 1 - Math.max(wA[5], wA[6]); for (let i = 0; i < 5; i++) wA[i] *= o; return wA;
}
export function regionAt(x, z) { let b = 0, k = 1e9; for (let i = 0; i < 7; i++) { const q = REG[i]; let d = Math.hypot(x - q.x, z - q.z) / q.r; if (i === 5) d = gorgeD(x, z)[0] / 26; if (d < k) { k = d; b = i; } } return REG[b].id; }

/* ---------- višine ---------- */
const MND = [[118, -138, 20, 9], [186, -92, 24, 12], [176, -150, 26, 13], [122, -168, 20, 8], [184, -46, 20, 7], [150, -62, 15, 5.5], [100, -112, 12, 5], [160, 24, 17, 4.5], [186, 62, 18, 5], [92, 58, 15, 3.4], [-172, 60, 20, 7], [-108, 120, 18, 5], [-170, 132, 24, 8], [-88, 58, 14, 3.5], [-24, 88, 20, 4], [52, 78, 18, 4], [64, 168, 30, 3], [110, 158, 24, 6], [-14, 178, 20, 5], [-40, 4, 16, 4], [62, -24, 0.1, 0], [-178, -14, 24, 8], [-60, 74, 16, 3]];
export function base(x, z) {
  const e = edgeD(x, z), wm = smooth(76, 62, Math.hypot(x - MT.x, z - MT.z));
  let h = 3.4 + fbm(x * 0.011, z * 0.011, 11, 3) * 4.4 + fbm(x * 0.05, z * 0.05, 15, 2) * 0.9;
  for (const m of MND) { const d = Math.hypot(x - m[0], z - m[1]); if (d < m[2] * 1.2) h += m[3] * smooth(m[2], m[2] * 0.12, d + noise(x * 0.07, z * 0.07, 5) * 4); }
  { const w = smooth(78, 50, Math.hypot(x - 136, z - 76)); h = lerp(h, 3.6 + (h - 3.6) * 0.62, w); }
  h = 1.0 + Math.log(1 + Math.exp((h - 1.0) * 1.3)) / 1.3;
  /* hribi velikanov: skalne stopnje */
  { const w = smooth(72, 50, Math.hypot(x - 142, z + 106)); if (w > 0) { const q = h * 1.22 + 0.6 + noise(x * 0.045, z * 0.045, 91) * 1.8 + noise(x * 0.16, z * 0.16, 92) * 0.5, st = 3.8, f = q / st, i = Math.floor(f), u = f - i; h = lerp(h, (i + smooth(0.55, 0.98, u) * 0.62 + u * 0.38) * st, w * smooth(-0.35, 0.25, noise(x * 0.03, z * 0.03, 93))); } }
  /* barje */
  { const w = smooth(58, 34, Math.hypot(x + 150, z + 104) + noise(x * 0.04, z * 0.04, 8) * 8); if (w > 0) h = lerp(h, 0.12 + noise(x * 0.075, z * 0.075, 51) * 0.62 + noise(x * 0.21, z * 0.21, 52) * 0.2, w); }
  h = Math.max(h, lerp(2.3, -2, smooth(2.2, 12, Math.hypot(x - ISLE.x, z - ISLE.z) + noise(x * 0.3, z * 0.3, 53) * 0.8)));
  if (wm > 0) { const m = mount(x, z), k = 1 - smooth(0, 0.16, m[1]), cr = m[2] > 0.985 || Math.hypot(x - MT.x, z - MT.z) < MT.r1 ? 0.12 : 1; h = lerp(h, m[0] + (fbm(x * 0.13, z * 0.13, 61, 3) * 4.6 + (1 - Math.abs(noise(x * 0.11, z * 0.11, 62))) * 2.6 - 1.4) * (1 - k) * smooth(1, 0.86, m[1]) * cr + noise(x * 0.4, z * 0.4, 63) * 0.12, wm); }
  /* soteska: dve steni, vmes ravno dno */
  { const [d0, s] = gorgeD(x, z); if (d0 < 40) { const d = d0 + noise(x * 0.11, z * 0.11, 33) * 1.5, w = 5.6 + 6.5 * Math.exp(-(((s - GN * 0.58) / (GN * 0.13)) ** 2)), op = smooth(0.4, GN * 0.15, s) * smooth(GN - 0.4, GN * 0.85, s), top = 13.5 + noise(x * 0.05, z * 0.05, 34) * 4 + fbm(x * 0.14, z * 0.14, 35, 2) * 2.4; h = lerp(h, 2.6, smooth(w + 6, w, d) * smooth(-0.5, 1.5, s + 0.6)); { const q = clamp((d - w) / 6.4, 0, 1), st = lerp(smooth(0, 1, q), (Math.floor(q * 3) + smooth(0.25, 0.8, (q * 3) % 1)) / 3, 0.55); h += (top - 2) * (q >= 1 ? 1 : st) * smooth(w + 26, w + 14, d) * op; } } }
  /* hrib za slapom */
  { const d = Math.hypot(x - 80, z + 106) + noise(x * 0.12, z * 0.12, 57) * 2.5; if (d < 18) h = Math.max(h, lerp(12.5, h, smooth(5, 17, d))); }
  for (const p of PADS) { const d = Math.max(0, Math.hypot(x - p.x, z - p.z) - p.r); if (d < p.f) h = lerp(p.h, h, smooth(0, p.f, d)); }
  /* rob sveta: gozdnata pobočja, daleč visoke gore */
  if (e > LIM - 14) { h += smooth(LIM - 8, LIM + 46, e) * (17 + 12 * (noise(x * 0.012, z * 0.012, 3) * 0.5 + 0.5)); if (e > 240) h += smooth(240, 860, e) * (70 + fbm(x * 0.0034, z * 0.0034, 21, 5) * 250 + (1 - Math.abs(noise(x * 0.006, z * 0.006, 25))) * 70); }
  /* vode */
  { const [d, i] = riverD(x, z), fo = smooth(9, 4, Math.hypot(x - FORD.x, z - FORD.z)), w = (4.6 + 0.8 * Math.sin(i * 0.31) + noise(x * 0.12, z * 0.12, 81) * 0.9) * lerp(1, 0.86, smooth(26, 10, Math.hypot(x - TBR.x, z - TBR.z))), k = smooth(LIM + 60, LIM + 18, e); if (d < 24) { const b = lerp(-2.3 + noise(x * 0.2, z * 0.2, 82) * 0.3, -0.42, fo); h = lerp(h, lerp(b, lerp(0.55 + noise(x * 0.1, z * 0.1, 83) * 0.2, h, smooth(w + 1.4, w + 13, d)), smooth(w * 0.35, w + 1.3, d)), k); } }
  { const [d, i] = brookD(x, z); if (d < 14) { const w = 1.5 + 0.35 * Math.sin(i * 1.1); h = lerp(-0.5, lerp(0.42, h, smooth(w + 0.8, w + 8, d)), smooth(w * 0.4, w + 0.9, d)); } }
  { const L = LAKE, a = Math.atan2(z - L.z, x - L.x), R = L.r * (1 + noise(Math.cos(a) * 1.4 + 3, Math.sin(a) * 1.4, 7) * 0.22), d = Math.hypot(x - L.x, z - L.z); if (d < R + 16) h = lerp(-3, lerp(0.42, h, smooth(R + 1.6, R + 14, d)), smooth(R * 0.45, R + 0.9, d)); const q = Math.hypot(x - L.ix, z - L.iz); h = Math.max(h, lerp(1.15, -4, smooth(1.5, 13, q + noise(x * 0.3, z * 0.3, 9)))); }
  { const L = POOL, d = Math.hypot(x - L.x, z - L.z) + noise(x * 0.16, z * 0.16, 17) * 1.2; if (d < L.r + 10) h = lerp(-1.9, lerp(0.4, h, smooth(L.r + 0.8, L.r + 7, d)), smooth(L.r * 0.35, L.r + 0.8, d)); }
  return h;
}

/* gola tla v stavbah in šotorih: [x, z, r] ali [x, z, pol širine, pol globine] */
export const BARE = [[180, 127, 5.3], [160, 127, 3.2], [184, 108, 3.3], [162, 103, 3.1], [196, 118, 2.9], [146, -112, 13.4, 13], [-112, -150, 5.2, 7.4], [28, -146, 7]];
const bare = (x, z) => { for (const q of BARE) if (q.length > 3 ? Math.abs(x - q[0]) < q[2] && Math.abs(z - q[1]) < q[3] : Math.hypot(x - q[0], z - q[1]) < q[2]) return true; return false; };

/* ---------- barve tal ---------- */
const C1 = new THREE.Color(), C2 = new THREE.Color(), GRAVE = [-112, -140, 19];
const C3 = new THREE.Color(), mixC = (c, a, k) => c.lerp(C3.set(a), clamp(k, 0, 1));
export function shade(o, x, y, z, ny) {
  const w = noise(x * 0.05, z * 0.05, 9) * 0.5 + 0.5, f = noise(x * 0.23, z * 0.23, 12), W = weights(x, z), [va, go, ba, ra, hr, so, gr] = W, pk = pathK(x, z), big = noise(x * 0.018, z * 0.018, 27);
  o.c.set("#5d8436").lerp(C1.set("#759a40"), w); o.g = 1.0; o.hi = 0.95 + w * 0.4; o.lit = 0; o.wet = 0; o.rock = smooth(0.8, 0.62, ny);
  mixC(o.c, "#a3ad50", smooth(0.1, 0.6, noise(x * 0.06, z * 0.06, 33)) * 0.55);
  if (va > 0) { o.hi = lerp(o.hi, 0.78 + w * 0.25, va); mixC(o.c, "#6d9c3a", va * 0.45); }
  if (go > 0) { const ms = smooth(-0.15, 0.35, noise(x * 0.09, z * 0.09, 28) + f * 0.4); mixC(o.c, "#4e7430", go * 0.85); o.g = lerp(o.g, 0.12 + ms * 0.75, go); o.lit = lerp(0, clamp(1.05 - ms * 0.8, 0, 1), go); o.hi = lerp(o.hi, 0.85, go); }
  if (ra > 0) { C2.set("#c0983e").lerp(C1.set("#d8b352"), w).lerp(C1.set("#9d8a3a"), smooth(0.0, 0.5, big)); o.c.lerp(C2, ra * 0.95); o.hi = lerp(o.hi, 1.25 + w * 0.4, ra); o.g = lerp(o.g, 1.05, ra); }
  if (hr > 0) { mixC(o.c, w > 0.5 ? "#7c9a4a" : "#6d8b44", hr * 0.7); o.rock = Math.max(o.rock, hr * smooth(0.9, 0.78, ny)); o.hi = lerp(o.hi, 1.0, hr); }
  if (ba > 0) { C2.set("#6a7040").lerp(C1.set("#555c38"), w).lerp(C1.set("#7d7a48"), smooth(0.1, 0.5, f)); o.c.lerp(C2, ba * 0.92); o.g = lerp(o.g, 0.62 + f * 0.4, ba); o.hi = lerp(o.hi, 1.05, ba); o.lit *= 1 - ba; const md = smooth(0.75, 0.1, y + f * 0.2) * ba; mixC(o.c, "#4a4230", md); o.g *= 1 - md * 0.8; o.wet = Math.max(o.wet, md * 0.8); }
  if (so > 0) { const fl = smooth(5, 3.2, y); C2.set("#54505a").lerp(C1.set("#7f7981"), clamp(w * 0.6 + f * 0.5 + 0.2, 0, 1)); mixC(C2, "#4a5a52", smooth(0.15, 0.55, noise(x * 0.12, z * 0.12, 37)) * 0.6); o.c.lerp(C2, so * (1 - 0.0 * fl)); o.g *= 1 - so * lerp(0.82, 0.96, fl); o.rock = Math.max(o.rock, so * lerp(smooth(0.95, 0.8, ny), 0.12 + smooth(0, 0.4, f) * 0.4, fl)); o.lit *= 1 - so; if (y > 11) { const t = smooth(11, 14, y) * smooth(0.75, 0.9, ny) * so; mixC(o.c, "#5f7a4a", t); o.g = lerp(o.g, 0.8, t); o.rock *= 1 - t; } }
  if (gr > 0) { const hh = smooth(5, 22, y), cr = Math.hypot(x - MT.x, z - MT.z) < MT.r1 + 2; C2.set("#6b5f58").lerp(C1.set("#4b4240"), clamp(hh * 0.75 + w * 0.35, 0, 1)); if (cr) C2.set("#5a4a42").lerp(C1.set("#74604f"), w); o.c.lerp(C2, gr * smooth(0.25, 0.8, gr + hh * 0.3 + f * 0.1)); o.g *= 1 - gr * smooth(0.1, 0.5, gr * 0.5 + hh + f * 0.15); o.rock = lerp(o.rock, smooth(0.93, 0.78, ny), gr); o.lit *= 1 - gr; const m = mount(x, z), on = 1 - smooth(0.05, 0.2, m[1]); if (gr > 0.6 && m[2] > -0.05 && !cr) { mixC(o.c, w > 0.5 ? "#8a7360" : "#7b6656", on * 0.85); o.rock *= 1 - on * 0.8; } }
  /* gola prst na poteh in trgih */
  let di = pk * 0.95; { const d = Math.hypot(x - 12, z - 138) + f * 1.6 + noise(x * 0.12, z * 0.12, 6) * 2.5; di = Math.max(di, smooth(12.5, 8, d)); const d2 = Math.hypot(x - 170, z - 116) + f * 1.5; di = Math.max(di, smooth(10, 6, d2) * 0.7); const d3 = Math.hypot(x - 146, z + 112) + f; di = Math.max(di, smooth(17, 13, d3) * 0.75); const d4 = Math.hypot(x + 146, z - 44) + f * 1.5; di = Math.max(di, smooth(7, 4, d4) * 0.8); }
  if (bare(x, z)) { o.g = 0; di = Math.max(di, 0.6); }
  if (di > 0) { const dc = ra > 0.5 ? (w > 0.5 ? "#c2a066" : "#ad8c56") : ba > 0.5 ? "#6b5c44" : so > 0.5 ? "#6d6876" : gr > 0.5 ? "#7d6858" : w > 0.5 ? "#a88a5e" : "#94764e"; mixC(o.c, dc, di); o.g *= 1 - di; o.lit = lerp(o.lit, 0.12 * go, di * 0.9); o.rock *= 1 - di; }
  /* bregovi: mivka, blato, bujna trava */
  if (y < 2 && gr < 0.5 && so < 0.5) { const nw = (1 - smooth(0.6, 1.6, y + f * 0.3)) * (1 - ba); if (nw > 0) { mixC(o.c, "#6f9a3a", nw * 0.6); o.lit *= 1 - nw * 0.8; } const mud = 1 - smooth(0.12, 0.42, y + f * 0.12); if (mud > 0) { mixC(o.c, ba > 0.4 ? "#3f3a2a" : y < -0.3 ? "#8a8468" : "#a08c62", mud * 0.92); o.g *= 1 - mud; o.lit *= 1 - mud; o.wet = Math.max(o.wet, 1 - smooth(0.02, 0.26, y)); o.rock *= 1 - mud; } }
  /* zelenica na pokopališču */
  { const d = Math.hypot(x - GRAVE[0], z - GRAVE[1]); if (d < 24) { const k = smooth(22, 16, d + f); mixC(o.c, "#5a6a44", k * 0.6); o.hi *= 1 - k * 0.4; o.g = lerp(o.g, 0.7 * (1 - di), k); } }
}
export function farShade(o, x, y, z, ny) { const w = noise(x * 0.02, z * 0.02, 9) * 0.5 + 0.5, k = noise(x * 0.09, z * 0.09, 4), up = smooth(62, 105, y + k * 14 + w * 14), st = smooth(0.82, 0.62, ny); o.f = 1 - Math.max(up, st * 0.9); o.sn = smooth(120, 165, y + k * 22) * smooth(0.5, 0.76, ny); o.c.set("#46703a").lerp(C1.set("#61893f"), w).lerp(C1.set("#2f5734"), smooth(0, 0.5, k)); if (o.f < 1) o.c.lerp(C1.set("#94909a"), 1 - o.f); if (o.sn > 0) o.c.lerp(C1.set("#f2f6fc"), o.sn); }
export { GN, RI, curve, poly, pathK };
