/* ===========================================================
   ANDREJEV DNEVNIK ŽIVALI — savana: napajališče, kraljeva skala, levji
   brlog, velikanski kruhovec, mesto termitov, opazovalnica in mirni ribnik.
   Razred Savanna je iz games/levcek/savanna.js.
   (x = desno, -z = naprej; yaw 0 gleda proti -z)
   =========================================================== */
import { THREE, TAU, LITE, V, M, T, tr, lerp, clamp, smooth } from "../sokol/core.js";
import { noise, fbm } from "../sokol/world.js";
import { Savanna, limb, barkM, segDist, fwd } from "../levcek/savanna.js";
import { ridgeMat } from "./sky.js";
import { sign, fireflies, butterflies, flock, yawTo } from "./w-kit.js";

const G0 = { g0: "#c79c50", g1: "#b0823c", g2: "#d8b568", lush: "#8b9440", d0: "#b98f64", d1: "#a77d54", mud: "#6e5236", rock: "#b8a48c", tip: "#e0b868" };
const PAL = {
  jutro: { top: "#6d8fd0", hor: "#ffd0b4", sunC: "#ffc092", dir: [0.74, 0.3, 0.5], sun: 4.0, hemi: 1.0, exp: 1.08, hemiS: "#dccbe0", hemiG: "#a07c58", fog: "#f6cbb2", near: 22, far: 470, cloud: 0.42, sunGlow: 1.1, mount: "#8086b8", snow: "#ffe6dc", cuL: "#ffd8c4", cuD: "#b998be", cuO: 0.85, waterC: "#5f6a5a" },
  dan: { top: "#1f66c4", hor: "#b4d8f0", sunC: "#fff0d2", dir: [0.42, 0.74, 0.35], sun: 4.4, hemi: 0.9, exp: 1.0, hemiS: "#bcd8f0", hemiG: "#a08458", fog: "#c6dcea", near: 80, far: 680, cloud: 0.3, sunGlow: 1.3, mount: "#6488b4", snow: "#ffffff", cuL: "#ffffff", cuD: "#a9bcd6", cuO: 0.97, waterC: "#46583f" },
  vecer: { top: "#4a6cb8", hor: "#ffc47c", sunC: "#ffb45e", dir: [-0.74, 0.27, -0.5], sun: 4.7, hemi: 1.0, exp: 1.1, hemiS: "#cdb6cc", hemiG: "#a87c4c", fog: "#f7bd86", near: 26, far: 500, cloud: 0.5, sunGlow: 1.25, mount: "#8878a8", snow: "#ffd8ae", cuL: "#ffcf98", cuD: "#a47c9c", cuO: 0.92, waterC: "#58543c" },
  noc: { top: "#0c1a46", hor: "#3a5a92", sunC: "#b8ceff", dir: [-0.5, 0.52, -0.62], sun: 2.5, hemi: 1.25, exp: 1.42, hemiS: "#7698dc", hemiG: "#4c4c60", fog: "#304c7c", near: 30, far: 460, cloud: 0.3, sunGlow: 0.2, stars: 1, mount: "#1f3462", snow: "#8fb0e0", cuL: "#6f8cc4", cuD: "#26386a", cuO: 0.6, waterC: "#1a3654", moon: 1 },
};

const R0 = 118, WY = -1.1, SEED = 34, LEDGE = 0.42;
const SPAWN = { x: 0, z: 72, yaw: 0 }, CAMP = { x: 19, z: 66 }, POND = [0, 2, 17], POND2 = [-74, 58, 9], K = { x: 58, z: -34, yaw: Math.PI, r: 12, h: 1.2, top: 8.4 }, DEN = { x: -56, z: -40, yaw: -2.3 }, TREE = { x: -36, z: 14 }, TERM = { x: -26, z: -92 }, LOOK = { x: 31, z: 20 };
const KOPJE = [[86, 34, 1, 23], [-92, 14, 1.05, 27], [14, -84, 0.9, 29]], BAO = [[44, 62, 1.05], [-20, -58, 1.1], [92, -14, 0.95], [-60, 92, 0.95]];

/* domovi: točke v tlorisu; f(kot) = točka na bregu */
function layout1(shore) {
  const D = (c, a, d) => { const q = shore(c[0], c[1], a), x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d; return [x, z, yawTo(x, z, c[0], c[1])]; };
  return {
    zebra: [{ c: [-15, 44, 9], graze: [-15, 46, 0.7], play: [-20, 40, -1.2], sleep: [-24, 49, 2.2], drink: D(POND, 1.95, 1.0) }, { c: [40, -2, 9], graze: [38, -4, 0.9], play: [44, 3, 2.4], sleep: [48, -4, -2], drink: D(POND, -0.2, 1.0) }, { c: [-52, 66, 8], graze: [-50, 68, 1.4], play: [-46, 62, -0.6], sleep: [-55, 74, 0.4], drink: D(POND2, 0.35, 1.0) }],
    zirafa: [{ c: [-37, 62, 8], eat: [-35.5, 56.5, 0], watch: [-30, 62, -0.8], drink: D(POND2, -0.1, 1.5), tree: [-35.5, 51.2, "aca1", 0.98] }, { c: [28, -22, 8], eat: [30, -25, -0.6], watch: [23, -20, 2.6], drink: D(POND, -0.95, 1.5), tree: [33, -29.4, "aca1", 1] }],
    slon: [{ c: [14, 32, 10], drink: D(POND, 1.25, 2.4), eat: [15, 37, -1.9], call: [22, 32, 0.6], care: [7, 38, -2.6] }, { c: [-34, -16, 10], drink: D(POND, 3.5, 2.4), eat: [-34, -20, 0.8], call: [-30, -10, -2], care: [-39, -13, -1] }],
    gazela: [{ c: [18, 48, 8], graze: [16, 50, 0.6], jump: [11, 45, -0.7], care: [21, 52, 1.3], sleep: [26, 46, 0.2] }, { c: [-62, 30, 8], graze: [-60, 29, -1.8], jump: [-66, 33, 0.9], care: [-57, 34, 2.4], sleep: [-68, 26, -0.4] }, { c: [58, 14, 8], graze: [57, 13, 1.2], jump: [63, 18, 2.6], care: [52, 17, -0.9], sleep: [65, 9, 0.5] }],
    levinja: [{ c: [DEN.x, DEN.z, 8], den: 1 }, { c: [70, 52, 7], sleep: [73, 54, 1.1], care: [67, 50, 0.4], play: [69, 57, -2.2], call: [64, 55, 0.7], tree: [76, 56.5, "aca1", 1.2] }, { king: 1 }],
    krokodil: [{ c: [-20, -4, 5], bask: D(POND, 3.05, 2.2), sleep: D(POND, 3.27, 2.4), show: D(POND, 2.82, 2.2) }, { c: [-72, 46, 5], bask: D(POND2, -1.2, 2.1), sleep: D(POND2, -0.72, 2.4), show: D(POND2, -1.7, 2.1) }],
    hijena: [{ c: [-80, 2, 7], sleep: [-83, 4, -1.8], call: [-76, 1, -0.6], play: [-79, -4, 2.5] }, { c: [76, 28, 7], sleep: [76.5, 31, -2.4], call: [71, 27, 1.0], play: [74, 23, 0.2] }],
    luskavec: [{ c: [TERM.x, TERM.z, 6], eat: [TERM.x - 1.1, TERM.z - 0.2, 0], curl: [TERM.x + 2.6, TERM.z - 2.6, 2.3], walk: [TERM.x + 1.4, TERM.z + 3.0, -2.4] }],
  };
}

export function build(id) {
  const sp = { pal: { ...G0 }, seed: SEED, kili: -0.62, kd: 0.8, cu: [15, "#ffffff", "#a9bcd6", 0.97], mount: "#6488b4", dirt: [], paths: [] }, sd = SEED;
  const edge = (a) => R0 + noise(Math.cos(a) * 1.7 + 5, Math.sin(a) * 1.7, sd) * 4, lim = (x, z) => { const d = Math.hypot(x, z); return d < R0 - 5 || d < edge(Math.atan2(z, x)); };
  const pond = (p, x, z, h) => { const an = Math.atan2(z - p[1], x - p[0]), R = p[2] * (1 + noise(Math.cos(an) * 1.3 + p[0], Math.sin(an) * 1.3, sd) * 0.22), d = Math.hypot(x - p[0], z - p[1]); return lerp(-2.5, lerp(-0.35, h, smooth(R + 1.5, R + 13, d)), smooth(R * 0.35, R + 1.5, d)); };
  const base = (x, z) => {
    const r = Math.hypot(x, z), a = Math.atan2(z, x); let h = 1.5 + fbm(x * 0.013, z * 0.013, sd, 3) * 4.2 + fbm(x * 0.05, z * 0.05, sd + 5, 2) * 0.55; h = 0.55 + Math.log(1 + Math.exp((h - 0.55) * 1.6)) / 1.6;
    h += smooth(R0 - 2, R0 + 40, r) * (1.5 + 10 * smooth(-0.05, 0.5, noise(Math.cos(a) * 1.5 + sd, Math.sin(a) * 1.5, 3))) * (1 - smooth(300, 700, r) * 0.7) + smooth(200, 600, r) * fbm(x * 0.004, z * 0.004, sd + 9, 3) * 22; if (r > 150) h = Math.max(h, 0.4); return pond(POND2, x, z, pond(POND, x, z, h));
  };
  /* breg na papirju (pred gradnjo): kjer teren pogleda iz vode */
  const shore0 = (cx, cz, a) => { for (let d = 1; d < 40; d += 0.1) { const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (base(x, z) > WY + 0.05) return { x, z }; } }, L = layout1(shore0);
  const dcs = [Math.cos(DEN.yaw), Math.sin(DEN.yaw)], kl = (x, z) => { const dx = x - K.x, dz = z - K.z, c = Math.cos(K.yaw), s = Math.sin(K.yaw); return [dx * c - dz * s, dx * s + dz * c]; }, kw = (lx, lz) => { const c = Math.cos(K.yaw), s = Math.sin(K.yaw); return [K.x + lx * c + lz * s, K.z - lx * s + lz * c]; }, dw = (lx, lz) => [DEN.x + lx * dcs[0] + lz * dcs[1], DEN.z - lx * dcs[1] + lz * dcs[0]];
  const kingK = (x, z) => { const [lx, lz] = kl(x, z), e = Math.hypot(lx / 10.2, (lz - 30) / 8.6), p = smooth(1.12, 0.96, e), t = clamp(((lx - 27) * -18 + (lz - 21.5) * 7.5) / (18 * 18 + 7.5 * 7.5), 0, 1), d = Math.hypot(lx - 27 + 18 * t, lz - 21.5 - 7.5 * t); return Math.max(p, t * smooth(4.4, 2.7, d)); };
  /* levinja: v brlogu in na vrhu kraljeve skale */
  { const h = L.levinja[0], P = (lx, lz, y) => [...dw(lx, lz), DEN.yaw + y]; h.sleep = P(0.3, 9.6, 0.25); h.care = P(-2.6, 3.4, 0.6); h.call = P(1.2, -2.5, -0.2); h.play = P(3.2, 2.2, -0.9); }
  { const h = L.levinja[2], P = (lx, lz, y) => [...kw(lx, lz), K.yaw + y], q = 13; h.c = [...kw(0, 28), 8]; h.top = 1; h.call = P(0.2 - Math.sin(LEDGE) * q, 28 - Math.cos(LEDGE) * q, LEDGE); h.sleep = P(-5.2, 31, 0.7); h.care = P(3.6, 30.4, -0.5); h.play = P(-0.6, 27, 0.2); }
  const flat = []; for (const k in L) for (const h of L[k]) if (!h.top && !h.den && k !== "krokodil") flat.push(h);
  const pads = [{ x: CAMP.x, z: CAMP.z, r: 9.5, h: 1.3, f: 10 }, { x: SPAWN.x, z: SPAWN.z, r: 5, h: 1.3, f: 12 }, { x: DEN.x - fwd(DEN.yaw)[0] * 3, z: DEN.z - fwd(DEN.yaw)[1] * 3, r: 13, h: 1.2, f: 12 }, ...flat.map((h) => ({ x: h.c[0], z: h.c[1], r: h.c[2] * 0.5, h: 1.25, f: 11 })), { x: K.x, z: K.z, r: K.r, h: K.h, f: 12 }, { x: K.x - fwd(K.yaw)[0] * 24, z: K.z - fwd(K.yaw)[1] * 24, r: 24, h: K.h, f: 14 }, { x: LOOK.x, z: LOOK.z, r: 5, h: 1.2, f: 8 }];
  /* ribnika naj blazine ne zasujejo: teren pri vodi izračunamo še enkrat na koncu (makeHeights) */
  sp.paths.push([SPAWN.x, SPAWN.z + 2, -3, 52], [-3, 52, 4, 27], [-3, 52, -30, 34], [-30, 34, TREE.x - 2, TREE.z + 9], [4, 40, 44, 30], [44, 30, 70, 40], [44, 30, 46, 0], [46, 0, 40, -26], [-30, 34, -58, 48], [TREE.x, TREE.z + 8, -46, -16], [-46, -16, DEN.x + 6, DEN.z + 6], [-26, -22, -8, -52], [-8, -52, TERM.x + 8, TERM.z + 12], [SPAWN.x, SPAWN.z, CAMP.x, CAMP.z]);
  sp.dirt.push([DEN.x, DEN.z, 6.4], [...dw(0, 9), 6, 1], [K.x, K.z, K.r * 0.8, 0.78], [CAMP.x, CAMP.z, 6.5, 0.8], [LOOK.x, LOOK.z, 4, 0.7], [TERM.x, TERM.z, 7, 0.85], [TREE.x, TREE.z, 6, 0.75]); for (const k of KOPJE) sp.dirt.push([k[0], k[1], 7 * k[2], 0.7]); for (const b of BAO) sp.dirt.push([b[0], b[1], 3.4, 0.7]); for (const k in L) for (const h of L[k]) if (h.sleep && !h.top && !h.den) sp.dirt.push([h.sleep[0], h.sleep[1], 1.8, 0.62]);
  sp.caveAt = (x, z) => { const dx = x - DEN.x, dz = z - DEN.z, lx = dx * dcs[0] - dz * dcs[1], lz = dx * dcs[1] + dz * dcs[0]; return smooth(8.2, 11, lz) * smooth(16, 14, lz) * smooth(4.4, 2.6, Math.abs(lx)); }; sp.rockAt = (x, z) => smooth(0.04, 0.2, kingK(x, z));

  class Map1 extends Savanna {
    makeHeights() { super.makeHeights(); const n = this.seg + 1; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i * this.cell - this.size / 2, z = j * this.cell - this.size / 2, k = kingK(x, z), o = j * n + i; let h = this.hs[o]; for (const p of [POND, POND2]) { const d = Math.hypot(x - p[0], z - p[1]) - p[2] * 1.25; if (d < 9) h = lerp(base(x, z), h, smooth(1, 9, d)); } this.hs[o] = h + k * K.top; } }
    /* obzorje: namesto barv se zapišejo deleži (meglica, gora, sneg), da se gore barvajo z delom dneva */
    farLand() { const s = this.sky, p = this.sp; this.sky = { ...s, fog: "#f00", stars: 0 }; const m = p.mount; p.mount = "#0f0"; p.snow = "#00f"; super.farLand(); this.sky = s; p.mount = m; this.mount.material = ridgeMat(); }
  }
  const W = new Map1({ size: 300, seg: 240, seed: sd, sp, sky: PAL.dan, pads, base, lim, minH: WY - 0.35, waterY0: WY, water: WY, waterC: PAL.dan.waterC, rockC: G0.rock, plant: [], noGrass: [], shadowR: 38 });
  const keep = (x, z, r, g = r) => { W.clear(x, z, r); if (g) W.noGrass.push([x, z, g]); };
  keep(CAMP.x, CAMP.z, 11, 9.5); keep(SPAWN.x, SPAWN.z, 9, 4); keep(DEN.x, DEN.z, 13, 9); W.noGrass.push([...dw(0, 11), 11]); keep(K.x, K.z, K.r + 2, K.r); W.noGrass.push([...kw(0, 28), 24]); keep(LOOK.x, LOOK.z, 7, 6); keep(TREE.x, TREE.z, 8, 6); keep(TERM.x, TERM.z, 8, 6);
  /* proste poti med točkami vsakega doma */
  const lane = (a, b, r = 2.6) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 0; t <= l + 1; t += 2) W.clear(lerp(a[0], b[0], Math.min(1, t / l)), lerp(a[1], b[1], Math.min(1, t / l)), r); }, ACTS = (h) => Object.entries(h).filter(([k, v]) => Array.isArray(v) && k !== "c" && k !== "tree");
  for (const k in L) for (const h of L[k]) { const A = ACTS(h); A.forEach(([a, p], i) => { W.noGrass.push([p[0], p[1], k === "slon" || k === "krokodil" ? 4.5 : 3]); for (let j = i + 1; j < A.length; j++) lane(p, A[j][1], k === "slon" || k === "zirafa" ? 3.4 : 2.4); }); if (h.tree) { W.plant.push([h.tree[2], h.tree[0], h.tree[1], h.tree[3]]); W.taken.push([h.tree[0], h.tree[1], 4]); } }
  const help = { sloncek: { baby: [-24, 66], mum: [6, 31] }, gazelamreza: [-52, 0] }; lane(help.sloncek.baby, help.sloncek.mum, 3.4); lane(help.sloncek.baby, [0, 60]); keep(...help.gazelamreza, 5, 3.5); W.noGrass.push([...help.sloncek.baby, 3], [...help.sloncek.mum, 3]);

  /* ---- znamenitosti ---- */
  W.denRocks(DEN.x, DEN.z, DEN.yaw, { seed: sd }); K.solo = true; W.kingRocks(K); for (const k of KOPJE) W.kopje(...k);
  for (const [x, z, s] of BAO) { W.plant.push(["bao", x, z, s]); W.taken.push([x, z, 5]); W.clear(x, z, 5); } W.plant.push(["bao", TREE.x, TREE.z, 1.75]); W.taken.push([TREE.x, TREE.z, 8]);
  /* mesto termitov: visok grad v sredini, manjši stolpiči naokoli, zadaj gosto grmovje */
  { const y = W.H(TERM.x, TERM.z); W.termite(TERM.x - 1.1, TERM.z - 2.3, 2.7, 1); for (const [a, d, h] of [[0.3, 6.6, 2.1], [2.9, 6.4, 1.8], [3.7, 5.2, 2.5], [4.35, 6.6, 3.1], [5.1, 5.6, 2.2], [5.8, 7.2, 2.9], [2.2, 7.4, 1.3], [0.9, 8.2, 1.2]]) W.termite(TERM.x + Math.cos(a) * d, TERM.z + Math.sin(a) * d, h, 1); for (let i = 0; i < 9; i++) { const a = 3.2 + i * 0.34, d = 9 + (i % 2) * 1.6; W.plant.push([i % 3 ? "shrub" : "bush", TERM.x + Math.cos(a) * d, TERM.z + Math.sin(a) * d, 1.3 + (i % 3) * 0.25]); } }
  /* opazovalnica ob napajališču: lesena ploščad s slamnato streho in stopnicami */
  { const { x, z } = LOOK, y = W.H(x, z), h = 3.15, wd = "#a9865a", n = 7; for (const a of [-1, 1]) for (const b of [-1, 1]) { limb(W.b, barkM, [[x + a * 1.95, y - 0.5, z + b * 1.95], [x + a * 1.8, y + h, z + b * 1.8], [x + a * 1.75, y + h + 2.3, z + b * 1.75]], [0.17, 0.14, 0.1], "#8a7058", 8); W.solid(x + a * 1.88 - 0.16, y, z + b * 1.88 - 0.16, x + a * 1.88 + 0.16, y + h, z + b * 1.88 + 0.16, { see: true }); }
    W.box(M.wood, x, y + h - 0.2, z, 4.3, 0.2, 4.3, "#c4a274"); for (const e of [-1, 1]) W.b.box(M.wood, x, y + h - 0.32, z + e * 1.6, 4.4, 0.16, 0.18, "#7f6242");
    for (const [a, b, w, d] of [[-2.05, 0, 0.09, 4.2], [0, -2.05, 4.2, 0.09], [0, 2.05, 4.2, 0.09]]) { for (const q of [0.45, 0.95]) W.b.box(M.wood, x + a, y + h + q, z + b, w, 0.09, d, wd); for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6 * 4 - 2; W.b.cyl(M.wood, x + a + (w > 1 ? t : 0), y + h + 0.48, z + b + (d > 1 ? t : 0), 0.035, 0.035, 0.96, wd, 6); } W.solid(x + a - w / 2, y + h, z + b - d / 2, x + a + w / 2, y + h + 1, z + b + d / 2, { see: true }); }
    for (const b of [-1.45, 1.45]) { for (const q of [0.45, 0.95]) W.b.box(M.wood, x + 2.05, y + h + q, z + b, 0.09, 0.09, 1.2, wd); W.solid(x + 2, y + h, z + b - 0.6, x + 2.1, y + h + 1, z + b + 0.6, { see: true }); }
    for (let i = 0; i < n; i++) { const X = x + 2.4 + (n - 1 - i) * 0.5, tp = y + (i + 1) * h / n; W.box(M.wood, X, tp - 0.12, z, 0.56, 0.12, 1.5, "#b8966a"); } for (const e of [-0.78, 0.78]) limb(W.b, barkM, [[x + 2.1, y + h - 0.1, z + e], [x + 6, y - 0.05, z + e]], [0.08, 0.08], "#7f6242", 6, 2);
    for (const [r, yy, q] of [[3.3, 0, 1.15], [2.35, 0.62, 1.1], [1.35, 1.22, 1.05]]) { const g = new THREE.ConeGeometry(r, q, LITE ? 14 : 40, 3, true), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const k = 1 + noise(i * 1.7, r, 3) * 0.05 * (P.getY(i) < 0 ? 1.6 : 0.4); P.setXYZ(i, P.getX(i) * k, P.getY(i) - (P.getY(i) < -q * 0.4 ? Math.abs(noise(i * 2.3, 4, 8)) * 0.16 : 0), P.getZ(i) * k); } g.computeVertexNormals(); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 9, u.getY(i) * 0.7); W.b.geo(M.bark, g, new THREE.Matrix4().makeTranslation(x, y + h + 2.55 + yy, z), r > 3 ? "#d8b878" : r > 2 ? "#e2c488" : "#ecd098"); const f = new THREE.CircleGeometry(r * 0.97, 24); f.rotateX(Math.PI / 2); W.b.geo(M.matte, f, new THREE.Matrix4().makeTranslation(x, y + h + 2.05 + yy, z), "#6e5636"); }
    W.taken.push([x, z, 6], [x + 5, z, 3]); W.clear(x + 5, z, 4); }
  /* sedišči za jastreba: suho drevo z vodoravno vejo in nizek suh štor */
  const perch = (x, z, yaw, h) => { const y = W.H(x, z), c = Math.cos(yaw), s = Math.sin(yaw), P = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c], bc = "#a3988a"; limb(W.b, barkM, [P(0, -0.4, 0), P(0, 0.3, 0)], [0.5, 0.3], bc, 10, 2); limb(W.b, barkM, [P(0, 0, 0), P(0.12, h * 0.55, 0.05), P(-0.1, h + 0.1, 0), P(-0.5, h + 1.3, 0.1), P(-0.9, h + 2.3, 0)], [0.3, 0.24, 0.19, 0.1, 0.02], bc, 10); limb(W.b, barkM, [P(-0.05, h * 0.82, 0), P(0.7, h - 0.02, 0), P(1.6, h - 0.1, 0), P(2.6, h + 0.02, 0.1), P(3.3, h + 0.5, 0.2)], [0.16, 0.12, 0.1, 0.07, 0.015], bc, 8); limb(W.b, barkM, [P(0, h * 0.68, 0), P(-0.9, h * 0.95, 0.4), P(-1.7, h * 1.3, 0.9), P(-2, h * 1.6, 1)], [0.13, 0.09, 0.05, 0.012], bc, 7); limb(W.b, barkM, [P(-0.3, h + 0.8, 0.05), P(0.3, h + 1.5, -0.5), P(0.7, h + 2.2, -0.9)], [0.08, 0.04, 0.01], bc, 6); limb(W.b, barkM, [P(2.2, h, 0.05), P(2.6, h + 0.5, -0.4), P(2.8, h + 0.9, -0.8)], [0.05, 0.03, 0.008], bc, 5); W.solid(x - 0.25, y - 1, z - 0.25, x + 0.25, y + h, z + 0.25, { cx: x, cz: z, cr: 0.27, see: true }); W.taken.push([x, z, 5]); W.clear(x, z, 4); const q = P(1.5, h + 0.02, 0); return { x: q[0], y: q[1], z: q[2] }; };
  const V1 = perch(34, 44, 0.4, 3.1), V2 = perch(-48, -70, 2.6, 3.3);
  /* tabla z imenom kraja */
  sign(W, -4.6, 65, 0.42, tr("SAVANA", "SAVANNA")); W.clear(-4.6, 65, 3); W.noGrass.push([-4.6, 65, 2]);

  /* ---- rastje ---- */
  const inn = (x, z) => lim(x, z), out = (x, z) => !lim(x * 0.97, z * 0.97) && Math.max(Math.abs(x), Math.abs(z)) < 144, nz = SPAWN;
  const shore = (cx, cz, a, m = 40) => { for (let d = 1; d < m; d += 0.1) { const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (W.H(x, z) > WY + 0.06) return { x, z }; } };
  for (const k in L) for (const h of L[k]) if (h.c && !h.top && !h.den && k !== "luskavec") { const a0 = Math.atan2(nz.z - h.c[1], nz.x - h.c[0]); for (const q of [1.35, -1.6, 2.5, -2.7]) W.patchIf(h.c[0] + Math.cos(a0 + q) * (h.c[2] + W.r(4, 8)), h.c[1] + Math.sin(a0 + q) * (h.c[2] + W.r(4, 8)), W.r(2.6, 4.4)); }
  for (let i = 0; i < 120 && W.patches.length < 44; i++) { const a = W.r(0, TAU), d = Math.sqrt(W.r(0, 1)) * (R0 - 10), x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.hypot(x - nz.x, z - nz.z) > 16) W.patchIf(x, z, W.r(2.6, 5.2)); }
  for (const p of [POND, POND2]) for (let i = 0; i < 9; i++) { const q = shore(p[0], p[1], i / 9 * TAU + 0.4); if (q && !W.noGrass.some((e) => Math.hypot(e[0] - q.x, e[1] - q.z) < 4.6)) W.patch(q.x, q.z, W.r(2, 3), { reed: 1, h: 1.35 }); }
  for (const p of W.patches) W.taken.push([p.x, p.z, p.r * 0.6]);
  for (const [p, m] of [[POND, 7], [POND2, 6]]) for (let i = 0; i < m; i++) { const a = i / m * TAU + W.r(0, 0.7), d = p[2] + W.r(6, 13), x = p[0] + Math.cos(a) * d, z = p[1] + Math.sin(a) * d; if (W.free(x, z, 1)) { W.plant.push(["shrub", x, z, W.r(1, 1.7)]); W.taken.push([x, z, 1.6]); } }
  W.sow(["aca", "aca1", "aca2", "aca"], 62, { r1: R0, gap: 4.8, test: inn, s: [0.85, 1.35] }); W.sow(["aca", "aca2", "aca1"], 36, { r0: R0, r1: 160, gap: 5.5, test: out, s: [1, 1.5] }); W.sow(["dead"], 4, { r1: R0, gap: 5, test: inn, s: [0.9, 1.3] });
  for (let i = 0; i < 9; i++) { const a = W.r(0, TAU), d = Math.sqrt(W.r(0.05, 1)) * (R0 - 6), x = Math.cos(a) * d, z = Math.sin(a) * d; if (W.free(x, z, 2)) W.termite(x, z, W.r(1.2, 2.4)); }
  for (let i = 0; i < 54; i++) { const a = W.r(0, TAU), d = Math.sqrt(W.r(0.02, 1)) * R0, x = Math.cos(a) * d, z = Math.sin(a) * d, s = i % 6 ? W.r(0.35, 0.8) : W.r(1.1, 1.8); if (W.free(x, z, s + 0.6)) { W.stone(x, W.H(x, z) + s * 0.15, z, s, s * 0.8, s * W.r(0.8, 1.1)); W.taken.push([x, z, s + 0.5]); } }
  W.sow(["bush", "shrub", "bush", "shrub"], 150, { r1: R0, gap: 1.3, test: inn, s: [0.6, 1.25] });
  for (let a = 0; a < TAU; a += 0.0215) for (let k = 0; k < 2; k++) { const d = edge(a) + 1.6 + k * 2.8 + W.r(-0.4, 2.2), x = Math.cos(a) * d, z = Math.sin(a) * d, m = noise(a * 9, k, sd); W.plant.push([m > 0.1 ? "shrub" : "bush", x, z, W.r(1.2, 1.9) + (W.rand() < 0.2 ? 0.9 : 0)]); }
  for (let a = 0; a < TAU; a += 0.12) if (noise(a * 4, 5, sd) > 0) { const d = edge(a) + W.r(1.5, 6), x = Math.cos(a) * d, z = Math.sin(a) * d, s = W.r(1.3, 3); W.stone(x, W.H(x, z) + s * 0.1, z, s, s * 0.85, s, {}); }
  const o1 = { c: new THREE.Color() }; for (let i = 0; i < (LITE ? 1200 : 3800); i++) { const a = W.r(0, TAU), d = Math.sqrt(W.rand()) * R0, x = Math.cos(a) * d, z = Math.sin(a) * d; if (W.H(x, z) < WY) continue; W.shade(o1, x, W.H(x, z), z, 1); if (o1.g < 0.5 || i % 9 === 0) W.plant.push([i % 4 ? "peb" : "twig", x, z, W.r(0.6, 1.4), W.H(x, z)]); }
  /* cvetlice v gručah; ob njih letajo metulji */
  const fly = []; for (let i = 0, k = 0; i < 500 && k < 34; i++) { const a = W.r(0, TAU), d = Math.sqrt(W.r(0.01, 1)) * (R0 - 8); let cx = Math.cos(a) * d, cz = Math.sin(a) * d; if (k < 6) { cx = nz.x + W.r(-24, 24); cz = nz.z - W.r(4, 34); } W.shade(o1, cx, W.H(cx, cz), cz, 1); if (o1.g < 0.6 || !W.free(cx, cz, 0)) continue; const f = ["flW", "flY", "flP"][k++ % 3]; if (k < 16) fly.push([cx, W.H(cx, cz), cz], [cx + 1.5, W.H(cx, cz), cz - 1]); for (let j = 0; j < 12; j++) { const x = cx + W.r(-3.6, 3.6), z = cz + W.r(-3.6, 3.6), y = W.H(x, z); W.shade(o1, x, y, z, 1); if (o1.g > 0.45 && y > WY + 0.4) W.plant.push([f, x, z, W.r(0.8, 1.25), y + 0.05]); } }
  for (const p of [POND, POND2]) for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + 0.2, q = shore(p[0], p[1], a); if (q) for (let j = 0; j < 4; j++) { const X = q.x - Math.cos(a) * 2.6 + W.r(-1.6, 1.6), Z = q.z - Math.sin(a) * 2.6 + W.r(-1.6, 1.6), dp = WY - W.H(X, Z); if (dp > 0.25 && dp < 1.3 && !ACTS(L.slon[0]).concat(ACTS(L.zebra[0]), ACTS(L.zebra[1]), ACTS(L.zebra[2]), ACTS(L.zirafa[0]), ACTS(L.zirafa[1]), ACTS(L.slon[1])).some(([, e]) => Math.hypot(e[0] - X, e[1] - Z) < 5)) W.plant.push(["lily", X, Z, W.r(0.9, 1.4), WY]); } }
  for (let i = 0; i < 200; i++) { const a = W.r(0, TAU), d = lerp(166, 640, Math.pow(W.rand(), 1.4)), x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.max(Math.abs(x), Math.abs(z)) > 154) W.plant.push(["acaF", x, z, W.r(1, 1.7)]); }
  W.finish(); W.clouds.material.uniforms.op.value = 0.97;

  /* ---- domovi ---- */
  const homes = {}; for (const k in L) homes[k] = L[k].map((h) => { const acts = {}; for (const [a, p] of ACTS(h)) acts[a] = { x: p[0], y: h.top ? W.top(p[0], p[1]) : W.H(p[0], p[1]), z: p[1], yaw: p[2] }; return { x: h.c[0], y: h.top ? W.top(h.c[0], h.c[1]) : W.H(h.c[0], h.c[1]), z: h.c[1], r: h.c[2], acts }; });
  homes.jastreb = [[V1, 0.4 + Math.PI], [V2, 2.6]].map(([p, yaw], i) => { const f = { x: p.x + (i ? 8 : -4), y: 15 + i * 2, z: p.z + (i ? 10 : -8), R: 15 }; return { x: p.x, y: p.y, z: p.z, r: 3, fly: f, acts: { fly: { ...f, yaw: 0, perch: true }, show: { ...p, yaw, perch: true } } }; });
  const P2 = (q) => ({ x: q[0], y: W.H(q[0], q[1]), z: q[1] });
  /* drobna življenja: kresnice ob vodi, metulji nad cvetjem, jati ptic */
  const ff = []; for (let i = 0; i < 150; i++) { const p = i % 3 ? POND : POND2, a = W.r(0, TAU), d = p[2] + W.r(0, 15); const x = i % 5 ? p[0] + Math.cos(a) * d : nz.x + W.r(-26, 26), z = i % 5 ? p[1] + Math.sin(a) * d : nz.z - W.r(-4, 34); ff.push([x, W.H(x, z) + W.r(0.5, 1.9), z]); }
  const FF = fireflies(W, ff), BF = butterflies(W, fly, ["#ff9d2e", "#ffe04a", "#6fb8ff", "#ffffff", "#ff7f9e"]), B1 = flock(W, 9, 20, 46, -30, 90, "#3a3638", 0.8), B2 = flock(W, 5, -40, 34, 20, 60, "#4a4240", 0.6);
  const R = { W, id, spawn: SPAWN, spawn2: { x: SPAWN.x + 2.4, z: SPAWN.z, yaw: 0 }, camp: { ...CAMP, yaw: yawTo(CAMP.x, CAMP.z, SPAWN.x, SPAWN.z) }, size: 240, limit: R0, pal: PAL, homes, under: false,
    help: { sloncek: { x: help.sloncek.baby[0], z: help.sloncek.baby[1], baby: P2(help.sloncek.baby), mum: P2(help.sloncek.mum) }, gazelamreza: P2(help.gazelamreza) },
    tracks: [["luskavec", [-8, -52], [-16, -70], [TERM.x + 5, TERM.z + 7]], ["slon", [2, 50], [12, 36]], ["levinja", [-44, -14], [DEN.x + 5, DEN.z + 5]], ["hijena", [-58, 18], [-74, 6]], ["zebra", [-4, 60], [-15, 47]]].map(([sp, ...p]) => ({ sp, pts: p.map(P2) })),
    spots: [["NAPAJALIŠČE", "WATERHOLE", POND[0], POND[1] + 19], ["KRALJEVA SKALA", "KING ROCK", ...kw(27, 20)], ["LEVJI BRLOG", "LION DEN", DEN.x, DEN.z], ["VELIKI KRUHOVEC", "GIANT BAOBAB", TREE.x + 5, TREE.z + 4], ["MESTO TERMITOV", "TERMITE CITY", TERM.x + 3, TERM.z + 5], ["OPAZOVALNICA", "LOOKOUT", LOOK.x + 6, LOOK.z], ["RIBNIK", "POND", POND2[0] + 13, POND2[1]]].map(([a, b, x, z]) => ({ n: [a, b], x, y: W.H(x, z), z })),
    tick(dt, t, env) { const d = (env && env.F ? env : R.day) || { k: 0, dusk: 0, rk: 0 }; FF.set(smooth(0.25, 0.9, d.k) * (1 - d.rk)); BF.set((1 - smooth(0.05, 0.4, d.k)) * (1 - d.rk), 1 - d.k * 0.7); B1.set((1 - d.k) * (1 - d.rk * 0.8)); B2.set((1 - d.k) * (1 - d.rk)); } };
  return R;
}
