/* ===========================================================
   ANDREJEV DNEVNIK ŽIVALI — GOZD: slovenski gozd bukev, smrek in
   hrastov. Jasa s starim hrastom in čebelnjakom, potok z mostičkom,
   mlaka z lokvanji, medvedov brlog, risja skala, podrta debla,
   gozdna cesta. Skupni del (tla, drevesa, voda) je v w-narava.js.
   =========================================================== */
import { tr } from "../sokol/core.js";
import { THREE, TAU, LITE, lerp, clamp, smooth, V, M, TM, noise, fbm, mulb, segDist, face, Narava, limb, barkM, birchM, petM, landM, rockM, motes, mist, sunbeams, butterflies, fallingLeaves, signpost, burrow, home, ID } from "./w-narava.js";

const WY = -0.9, LIM = 112;
/* potok: sredina in polovica širine */
const sz = (x) => -26 + 9 * Math.sin(x * 0.03 + 0.4) + 3 * Math.sin(x * 0.083), sw = (x) => 2.3 + 0.45 * Math.sin(x * 0.11 + 1);
const sd = (x, z) => { const d = sz(x + 0.5) - sz(x - 0.5); return Math.abs(z - sz(x)) / Math.hypot(1, d); };
const roadZ = (x) => 84 + 2.2 * Math.sin(x * 0.028);
const PONDS = [[-56, 12, 11], [80, 6, 7]], BRX = 25, BRZ = sz(BRX), DEN = { x: -58, z: -58, yaw: -2.356 };
/* jase: [x, z, polmer] */
const OPEN = [[8, 16, 21], [0, 52, 7], [-17, 58, 10.5], [-86, 22, 9], [-58, -58, 9], [34, -50, 8], [70, -54, 8], [66, -32, 8], [36, 46, 6], [-10, -86, 6], [-56, 12, 17], [80, 6, 12]];
/* poti: [x0, z0, x1, z1, polovica širine] */
const PATHS = [[0, 52, 5, 32], [5, 32, 14, 6], [14, 6, BRX, BRZ + 7], [BRX, BRZ + 7, BRX, BRZ - 8], [BRX, BRZ - 8, 34, -50], [34, -50, 70, -54], [BRX, BRZ - 8, 2, -40], [2, -40, -30, -47], [-30, -47, -50, -52], [2, -40, -10, -84], [-2, 20, -36, 24, 2.4], [-36, 24, -44, 18], [-44, 18, -48, 30], [-48, 30, -70, 31], [-70, 31, -84, 24], [-84, 24, -88, -4], [0, 52, -14, 57], [0, 52, 34, 46], [34, 46, 48, 62], [48, 62, 40, 82], [22, 14, 71, 10], [34, 46, 82, 36], [82, 36, 80, 16], [-14, 57, -40, 58], [-40, 58, -70, 50], [24, 76, 24, 92, 3], [60, 9, 66, -32]];

const PAL = {
  jutro: { top: "#7fa6d8", hor: "#ffd8b4", sunC: "#ffc48c", dir: [0.8, 0.36, 0.42], sun: 5.0, hemi: 1.45, exp: 1.2, hemiS: "#d8d6e4", hemiG: "#77683f", fog: "#efd6bc", near: 8, far: 330, cloud: 0.34, sunGlow: 1.2, stars: 0, waterC: "#38493c", cuL: "#ffe6cc", cuD: "#c3b3c8", cuO: 0.85, lamps: 0 },
  dan: { top: "#2f78cc", hor: "#cfe6f2", sunC: "#fff0cf", dir: [0.42, 0.78, 0.46], sun: 4.8, hemi: 1.2, exp: 1.1, hemiS: "#cfe2e8", hemiG: "#76703e", fog: "#cbdfd8", near: 22, far: 520, cloud: 0.28, sunGlow: 1.3, stars: 0, waterC: "#2c4a3c", cuL: "#ffffff", cuD: "#a9bcd6", cuO: 0.95, lamps: 0 },
  vecer: { top: "#5a7cbc", hor: "#ffc98a", sunC: "#ffbd7c", dir: [-0.82, 0.3, 0.36], sun: 5.2, hemi: 1.45, exp: 1.2, hemiS: "#d3bfc8", hemiG: "#80663c", fog: "#f0c08c", near: 10, far: 360, cloud: 0.46, sunGlow: 1.25, stars: 0, waterC: "#3e4436", cuL: "#ffd6a0", cuD: "#b090b0", cuO: 0.9, lamps: 0 },
  noc: { top: "#0d1d4a", hor: "#3c5f96", sunC: "#b8d0ff", dir: [0.42, 0.72, 0.5], sun: 3.0, hemi: 2.0, exp: 1.5, hemiS: "#7fa2e2", hemiG: "#465270", fog: "#2f4d7c", near: 14, far: 330, cloud: 0.26, sunGlow: 0.15, stars: 1, waterC: "#152c40", cuL: "#5f7fb8", cuD: "#1f3566", cuO: 0.5, lamps: 0 },
};

/* gostota jase 0..1 in gola tla na poteh */
const openK = (x, z) => { let k = 0; const n = noise(x * 0.13, z * 0.13, 5) * 3 + noise(x * 0.4, z * 0.4, 6); for (const q of OPEN) k = Math.max(k, smooth(q[2] + 3.5, q[2] - 3.5, Math.hypot(x - q[0], z - q[1]) + n)); return k; };
const pathK = (x, z) => { let k = 0; const f = noise(x * 0.5, z * 0.5, 12) * 0.35, wx = x + noise(x * 0.09, z * 0.09, 41) * 0.9, wz = z + noise(x * 0.09, z * 0.09, 42) * 0.9; for (const q of PATHS) { const d = segDist(wx, wz, q); if (d < 2) k = Math.max(k, 1 - smooth(0.35, 1.15, d + f)); } return k; };
const base = (x, z) => {
  const r = Math.hypot(x, z); let h = 1.3 + fbm(x * 0.017, z * 0.017, 11, 3) * 3.4 + fbm(x * 0.07, z * 0.07, 15, 2) * 0.7;
  h += 9 * smooth(34, 6, Math.hypot(x + 80, z + 82)) + 5 * smooth(26, 5, Math.hypot(x - 88, z + 74)) + 2.4 * smooth(16, 4, Math.hypot(x - 47, z - 53)); h = -0.1 + Math.log(1 + Math.exp((h + 0.1) * 1.6)) / 1.6;
  h += smooth(LIM + 2, 175, r) * (5 + 9 * (noise(x * 0.012, z * 0.012, 3) * 0.5 + 0.5)); if (r > 170) h += smooth(170, 700, r) * (60 + fbm(x * 0.0035, z * 0.0035, 21, 4) * 150);
  { const d = sd(x, z), w = sw(x), k = smooth(230, 170, Math.abs(x)); h = lerp(h, lerp(WY - 0.5 - 0.12 * noise(x * 0.3, z * 0.3, 4), lerp(WY + 0.45, h, smooth(w + 1.2, w + 9, d)), smooth(w * 0.55, w + 1.1, d)), k); }
  for (const p of PONDS) { const a = Math.atan2(z - p[1], x - p[0]), R = p[2] * (1 + noise(Math.cos(a) * 1.3 + p[0], Math.sin(a) * 1.3, 7) * 0.2), d = Math.hypot(x - p[0], z - p[1]); h = lerp(-2.4, lerp(WY + 0.3, h, smooth(R + 1.6, R + 10, d)), smooth(R * 0.3, R + 0.9, d)); }
  { const d = Math.abs(z - roadZ(x)), k = smooth(LIM + 30, LIM, Math.abs(x)); h = lerp(h, lerp(1.0 + 0.4 * Math.sin(x * 0.03), h, smooth(3.2, 9, d)), k); }
  return h;
};
/* točka na bregu: iz (x0, z0) v smeri a do vode; off = odmik od roba */
const edge = (x0, z0, a, off) => { let d = 0; while (d < 40 && base(x0 + Math.cos(a) * d, z0 + Math.sin(a) * d) < WY) d += 0.05; return [x0 + Math.cos(a) * (d + off), z0 + Math.sin(a) * (d + off)]; };
const DR1 = edge(3, sz(3), Math.PI / 2 + 0.25, 1.05), DR2 = edge(PONDS[0][0], PONDS[0][1], 2.75, 1.05), FR = [edge(-56, 12, 0.35, 0.35), edge(-56, 12, 0.75, 0.5), edge(-56, 12, 1.1, 0.7)], FR2 = [edge(80, 6, 2.0, 0.35), edge(80, 6, 1.45, 0.5), edge(80, 6, 2.55, 0.7)];
/* tla, kjer majhnih živali ne sme skriti trava: [x, z, r] */
const LOW = [[-22, 40, 4], [54, 70, 4], [11, 38, 5], [-30, -54, 5], [84, 34, 5], [24, 84, 7], [36, 46, 3.5], [-70, 50, 4], [-88, -8, 4], [-10, -86, 4], ...FR.map((p) => [...p, 2]), ...FR2.map((p) => [...p, 2])];
const BARE = [[42, 49.5, 2.6], [-73, 53, 2.4], [-88, -8, 3.6], [-12, -88, 3], [-58, -58, 5], [-17, 58, 5], [8.6, 38.5, 0.8], [35, 26, 3]];

const C1 = new THREE.Color();
const shade = (o, x, y, z, ny) => {
  const w = noise(x * 0.05, z * 0.05, 9) * 0.5 + 0.5, f = noise(x * 0.23, z * 0.23, 12), cl = openK(x, z), pk = pathK(x, z), moss = smooth(-0.12, 0.3, noise(x * 0.09, z * 0.09, 27) + f * 0.4), rd = Math.abs(z - roadZ(x)), rk = smooth(3.0, 2.3, rd + f * 0.3);
  o.rock = smooth(0.8, 0.64, ny); o.wet = 0; o.hi = lerp(0.75, 0.95 + w * 0.5, cl);
  o.c.set("#6e8a3a").lerp(C1.set("#86a044"), w).lerp(C1.set("#a3ad55"), cl * smooth(0.1, 0.6, noise(x * 0.06, z * 0.06, 33)) * 0.6); if (cl < 1) o.c.lerp(C1.set("#5d7a2e"), (1 - cl) * 0.8);
  o.g = clamp(lerp(0.05 + moss * 0.72, 1.05 + f * 0.2, cl), 0, 1); o.lit = clamp((1 - cl * 1.4) * (1.05 - moss * 0.75), 0, 1);
  /* breg: mokra prst in bujna trava */
  const nw = 1 - smooth(WY + 0.45, WY + 1.7, y + f * 0.3); if (nw > 0) { o.c.lerp(C1.set("#6f9a3a"), nw * 0.8); o.g = clamp(o.g + nw * 0.45, 0, 1); o.lit *= 1 - nw * 0.8; }
  let di = pk * 0.95; for (const q of BARE) di = Math.max(di, 0.95 * (1 - smooth(q[2] - 1, q[2] + 1.4, Math.hypot(x - q[0], z - q[1]) + f * 0.9)));
  if (di > 0) { o.c.lerp(C1.set(w > 0.5 ? "#a08258" : "#8c7048"), di); o.g *= 1 - di; o.lit = lerp(o.lit, 0.16, di * 0.9); }
  if (rk > 0) { const rut = Math.min(1, Math.exp(-(((rd - 0.85) / 0.42) ** 2)) * 1.1), mid = smooth(0.42, 0.18, rd + f * 0.12); o.c.lerp(C1.set("#b3a78e").lerp(new THREE.Color("#93866c"), rut), rk * (1 - mid * 0.8)); o.g = lerp(o.g, mid * 0.75, rk); o.hi = lerp(o.hi, 0.5, rk); o.lit *= 1 - rk; o.rock *= 1 - rk; }
  const mud = 1 - smooth(WY + 0.04, WY + 0.32, y + f * 0.1); if (mud > 0) { o.c.lerp(C1.set(y < WY - 0.2 ? "#9a8f72" : "#7a6546"), mud * 0.92); o.g *= 1 - mud; o.lit *= 1 - mud; o.wet = 1 - smooth(WY, WY + 0.24, y); }
  { const k = smooth(3.4, 2, Math.hypot(x + 90.5, z + 10.5) + f * 0.6); if (k > 0) { o.c.lerp(C1.set("#6a5136"), k); o.wet = Math.max(o.wet, k); o.g *= 1 - k; o.lit *= 1 - k; } }
  for (const q of LOW) { const k = smooth(q[2] + 1.5, q[2] - 0.5, Math.hypot(x - q[0], z - q[1])); if (k > 0) { o.hi *= 1 - k * 0.45; o.g *= 1 - k * 0.35; } }
  { const c = Math.cos(DEN.yaw), s = Math.sin(DEN.yaw), dx = x - DEN.x, dz = z - DEN.z, lx = dx * c - dz * s, lz = dx * s + dz * c, k = smooth(8, 10.6, lz) * smooth(17, 14, lz) * smooth(4.2, 2.6, Math.abs(lx)); if (k > 0) { o.c.multiplyScalar(1 - k * 0.7); o.g *= 1 - k; } }
};
/* daljni griči: krošnje gozda */
const farShade = (o, x, y, z, ny) => { const w = noise(x * 0.02, z * 0.02, 9) * 0.5 + 0.5, k = noise(x * 0.09, z * 0.09, 4); o.f = 1; o.sn = 0; o.c.set("#3f6a30").lerp(C1.set("#5c8438"), w).lerp(C1.set("#2c5232"), smooth(0, 0.5, k)); };

/* čebelnjak s poslikanimi panjskimi končnicami */
function beehouse(W, x, z, yaw) {
  const y = W.H(x, z), m = new THREE.Matrix4().multiplyMatrices(TM(x, y, z), TM(0, 0, 0, 0, yaw, 0)), B = W.b, keep = B.base; B.base = m;
  B.box(M.wood, 0, 0.12, 0, 4.6, 0.3, 2.3, "#8b7355"); for (const e of [-2.15, 2.15]) { B.box(M.wood, e, 1.35, 0, 0.12, 2.2, 2.1, "#9b7a52"); B.box(M.wood, e, 1.35, 0.98, 0.18, 2.3, 0.18, "#6f5336"); B.box(M.wood, e, 1.35, -0.98, 0.18, 2.3, 0.18, "#6f5336"); } B.box(M.wood, 0, 1.35, -0.98, 4.3, 2.2, 0.1, "#94744e"); B.box(M.wood, 0, 0.42, 0.98, 4.2, 0.34, 0.12, "#a07e56"); B.box(M.wood, 0, 2.35, 0.98, 4.3, 0.24, 0.16, "#6f5336");
  const cs = ["#d8473a", "#f0c03a", "#3f86c8", "#5aa04a", "#f2ead2", "#e88a3a", "#4a5fb0", "#c9d86a", "#e6a0b4"], R = mulb(3); for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) { const X = -1.84 + i * 0.46, Y = 0.8 + j * 0.42, c = cs[(i * 4 + j * 5 + (R() * 3 | 0)) % 9]; B.box(M.wood, X, Y, 0.96, 0.43, 0.38, 0.1, c); B.box(M.matte, X, Y - 0.155, 1.03, 0.24, 0.032, 0.03, "#1d140c"); B.box(M.wood, X, Y - 0.185, 1.06, 0.3, 0.02, 0.1, "#caa878");
    const f = (dx, dy, r, k, sx = 1) => B.geo(M.matte, new THREE.CircleGeometry(r, 12), TM(X + dx, Y + dy, 1.0142, 0, 0, 0, sx, 1, 1), k), q = (i * 7 + j * 3) % 5, ink = c === "#f2ead2" || c === "#c9d86a" || c === "#f0c03a" ? "#8a3a22" : "#fff4d8"; if (q === 0) { for (let k = 0; k < 6; k++) f(Math.cos(k * 1.047) * 0.055, 0.03 + Math.sin(k * 1.047) * 0.055, 0.032, ink); f(0, 0.03, 0.03, "#e8b02a"); } else if (q === 1) { f(-0.035, 0.06, 0.05, ink); f(0.035, 0.06, 0.05, ink); f(0, 0.01, 0.05, ink); } else if (q === 2) { f(0, 0.02, 0.085, ink, 1.3); f(0.09, 0.07, 0.04, ink); } else if (q === 3) f(0, 0.03, 0.085, ink); else { f(-0.06, 0.03, 0.04, ink); f(0.06, 0.03, 0.04, ink); f(0, 0.08, 0.04, ink); f(0, -0.02, 0.04, ink); } }
  for (const e of [1, -1]) { for (let r = 0; r < 7; r++) { const t = r / 7; for (let i = 0; i < 14; i++) B.box(M.wood, -2.6 + (i + 0.5) * 0.372, 2.52 + (1 - t) * 0.86 - 0.02, e * (0.1 + t * 1.45 + 0.11), 0.36, 0.045, 0.32, ["#8d5b3e", "#9c6746", "#7f5038", "#a57250"][(i * 3 + r * 5 + (e > 0 ? 0 : 1)) % 4], 0, e * 0.56); } }
  for (const e of [-1, 1]) for (const f of [1, -1]) B.box(M.wood, e * 2.18, 2.88, f * 0.52, 0.1, 0.1, 1.5, "#6f5336", 0, f * 0.56); { const s = new THREE.Shape(); s.moveTo(-1.05, 0); s.lineTo(1.05, 0); s.lineTo(0, 0.86); for (const e of [-2.16, 2.12]) B.geo(M.wood, new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false }), TM(e, 2.45, 0, 0, Math.PI / 2, 0), "#94744e"); } B.box(M.wood, 0, 3.4, 0, 5.3, 0.09, 0.2, "#6f5336"); B.base = keep;
  const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)), hw = 2.35 * c + 1.2 * s, hd = 2.35 * s + 1.2 * c; W.solid(x - hw, y - 1, z - hd, x + hw, y + 3.4, z + hd); W.take(x, z, 3.4); W.clear(x, z, 3.2);
}
/* mostiček čez potok: lok iz desk, ograja iz okroglic */
function bridge(W, x, z, L) {
  const y0 = W.H(x, z + L / 2) + 0.02, y1 = W.H(x, z - L / 2) + 0.02, n = Math.round(L / 0.3), Y = (t) => lerp(y0, y1, t) + Math.sin(t * Math.PI) * 0.5, R = mulb(5);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, Z = z + L / 2 - t * L, y = Y(t), sl = Math.atan2(Y(t + 0.01) - Y(t - 0.01), 0.02 * L); W.b.box(M.wood, x + (R() - 0.5) * 0.06, y - 0.045, Z, 2.1, 0.09, 0.265, ["#b9ab92", "#a99a80", "#c4b69c", "#9c8d74"][R() * 4 | 0], (R() - 0.5) * 0.03, sl); W.solid(x - 1.05, y - 0.5, Z - 0.16, x + 1.05, y, Z + 0.16, { see: true }); }
  for (const e of [-1, 1]) { const X = x + e * 0.98, pt = [0, 0.2, 0.4, 0.6, 0.8, 1]; limb(W.b, barkM, pt.map((t) => [x + e * 0.8, Y(t) - 0.2, z + L / 2 - t * L]), [0.13, 0.14, 0.13], "#8d7658", 9, 3); limb(W.b, barkM, pt.map((t) => [X, Y(t) + 0.86, z + L / 2 - t * L]), [0.05, 0.055, 0.05], "#a88d68", 8, 3); limb(W.b, barkM, pt.map((t) => [X, Y(t) + 0.48, z + L / 2 - t * L]), [0.035, 0.04, 0.035], "#a88d68", 7, 3); for (const t of pt) { const Z = z + L / 2 - t * L; limb(W.b, barkM, [[X, Y(t) - 0.35, Z], [X, Y(t) + 0.96, Z]], [0.065, 0.055], "#8d7658", 8, 1); } W.solid(X - 0.07, WY - 1, z - L / 2, X + 0.07, Math.max(y0, y1) + 1.2, z + L / 2, { see: true }); }
  W.take(x, z, 2.5); W.take(x, z + L / 2, 2); W.take(x, z - L / 2, 2);
}
/* medvedov brlog: votlina med balvani; (x, z) = sredina dvorišča, votlina leži za njim */
function den(W, x, z, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw), P = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c], y0 = W.H(x, z), inC = (X, Y, Z) => { const dx = X - x, dz = Z - z, lx = dx * c - dz * s, lz = dx * s + dz * c; return 1 - 0.8 * smooth(8.7, 11.4, lz) * smooth(3.5, 2.3, Math.abs(lx)) * smooth(4.1, 3.1, Y - y0); };
  const put = (lx, ly, lz, a, b, d, k = {}) => { const [X, Z] = P(lx, lz); W.stone(X, y0 + ly, Z, a, b, d, Object.assign({ ry: yaw + (k.r || 0), dark: inC, seed: lx * 7 + lz * 13 + 90 }, k)); };
  put(-4.5, 1.2, 11, 2.1, 2.9, 3.1, { r: 0.2 }); put(4.6, 1.1, 11.2, 2.2, 2.6, 3, { r: -0.25 }); put(0, 1.6, 15, 4.2, 3.2, 2.1); put(0.2, 4.15, 11.6, 5.3, 1.25, 3.7, { rx: 0.07, r: 0.06, e: 3.2 }); put(-1.6, 5.4, 13.6, 3.1, 1.7, 2.5); put(2.4, 5, 14, 2.3, 1.4, 2.1);
  put(-6.2, 2, 16.8, 3.4, 4, 3.2); put(5.6, 1.8, 17.2, 3.6, 3.8, 3); put(-7.7, 0.8, 12.8, 2.3, 2.1, 2.6); put(7.8, 0.7, 13, 2.4, 1.9, 2.4); put(-6.7, 0.3, 8.9, 1.15, 0.95, 1.05); put(6.9, 0.3, 9.1, 1, 0.8, 1.1); put(-9.6, 0.2, 10.4, 0.9, 0.7, 0.8); put(9.8, 0.3, 10.8, 1.2, 0.95, 1);
  const [cx, cz] = P(0, 15); W.clear(cx, cz, 9.5); W.take(cx, cz, 9.5); W.plant.push(["sme1", ...P(-1, 18.5), 0.8], ["les", ...P(-9.8, 8), 0.9], ["pra", ...P(5.2, 8.4), 1.1], ["pra", ...P(-5.4, 7.7), 1.2], ["pra", ...P(8.6, 9.6), 1.2], ["kup", ...P(0.4, 12), 1.25]);
  /* praprot na strehi */
  for (const [lx, lz] of [[-2.2, 12.4], [1.6, 12.6], [3.6, 13.2]]) W.plant.push(["pra", ...P(lx, lz), 0.9]); return P;
}

export function build() {
  const pads = [{ x: 0, z: 52, r: 4, h: 1.2, f: 9, green: 1 }, { x: 4, z: 34, r: 7, h: 1.3, f: 13, green: 1 }, { x: 9, z: 14, r: 10, h: 1.35, f: 16, green: 1 }, { x: -17, z: 58, r: 9.5, h: 1.25, f: 8, green: 1 }, { x: DEN.x, z: DEN.z, r: 12, h: 1.4, f: 12, green: 1 }, { x: DEN.x - 8, z: DEN.z - 8, r: 7, h: 1.4, f: 6, green: 1 }, { x: 34, z: -50, r: 5, h: 1.4, f: 8, green: 1 }, { x: 72, z: -56, r: 7, h: 1.6, f: 9, green: 1 }, { x: 34.5, z: 26, r: 4, h: 1.5, f: 7, green: 1 }, { x: DR1[0], z: DR1[1], r: 1, h: WY + 0.2, f: 2.4, green: 1 }, { x: DR2[0], z: DR2[1], r: 1, h: WY + 0.2, f: 2.4, green: 1 }, ...[...FR, ...FR2].map((p) => ({ x: p[0], z: p[1], r: 0.5, h: WY + 0.16, f: 1.6, green: 1 }))];
  const lim = (x, z) => Math.hypot(x, z) < LIM + noise(x * 0.05, z * 0.05, 2) * 3;
  const sp = { shade, farShade, paths: [...PATHS, [-LIM - 40, 84, LIM + 40, 84, 4.6]], tip: "#c4d278", rock: "#a9a698", moss: [0.13, 0.2, 0.045, 0.95], strata: 0.25, cu: 12, cuY: 30, water: { sh: [0.27, 0.25, 0.13], flow: 1, calm: [-56, 12, 16], rip: 0.15, murk: 1.0, env: 0.55 } };
  const W = new Narava({ seed: 91, sp, sky: PAL.dan, pads, base, lim, minH: WY - 0.95, water: WY, waterC: "#2c4a3c" }), G = (k, x, z, s, o) => W.put(k, x, z, s, o);
  for (const q of [[0, 52, 6], [-17, 58, 10], [24, 84, 9], [8, 14, 19], [3, -8, 5], [-22, 40, 4.5], [54, 70, 4.5], [11, 38, 5], [-30, -54, 5.5], [84, 34, 5.5], [36, 46, 6], [-70, 50, 5.5], [-88, -8, 6], [-10, -86, 6], [-86, 22, 8], [-58, -58, 9], [34, -50, 7.5], [71, -55, 6], [66, -32, 8.5], [...DR1, 4], [...DR2, 4], [27, 22, 5], [BRX, BRZ + 9, 5], [BRX, BRZ - 9, 4], [44, 51, 4.5], [-74, 53.6, 4.5], [69, -50, 5], [-51, 21, 5], [80, 17, 4]]) W.clear(...q);

  /* ---- znamenitosti ---- */
  const D = den(W, DEN.x, DEN.z, DEN.yaw); bridge(W, BRX, BRZ, 10.4); beehouse(W, 34.5, 26, -1.75);
  G("hraS", -13, 3, 1, { ry: 0, r: 6 }); G("hraS", 57, -38, 0.94, { ry: 0.4, r: 6 });
  /* risja skala: ploščata miza, za njo višji skalni stolp */
  { const x = 74, z = -60, y = W.H(x, z); W.stone(x, y + 0.35, z, 4.3, 1.9, 3.1, { flat: 0.62, ry: 0.35, seed: 41, np: 5 }); W.stone(x + 3.2, y + 1.6, z - 3.4, 3.4, 4.6, 2.8, { seed: 52, ry: 0.8 }); W.stone(x - 2.6, y + 1.2, z - 4.1, 2.9, 3.2, 2.4, { seed: 63 }); W.stone(x + 0.6, y + 3.4, z - 5.4, 3.6, 4.4, 2.9, { seed: 77, ry: 0.2 }); W.stone(x + 6, y + 0.5, z - 0.6, 1.9, 1.7, 1.8, { seed: 81 }); W.stone(x - 5.4, y + 0.3, z - 1.4, 1.5, 1.2, 1.4, { seed: 84 }); W.stone(x - 3.9, y + 0.1, z + 2.7, 0.8, 0.6, 0.9, { seed: 88 }); W.stone(x + 3.7, y + 0.1, z + 3, 1, 0.7, 0.8, { seed: 89 }); W.take(x, z - 2, 8); W.clear(x, z - 2, 7); W.plant.push(["sme1", x + 7.4, z - 5, 0.9], ["sme2", x - 6.4, z - 4, 1], ["pra", x - 4.6, z + 1.2, 1.1], ["pra", x + 5, z + 1.6, 1.1]); }
  /* podrta debla: velikan ob poti, deblo čez potok */
  W.log(47, 0, 60, 4.4, 0.72, 0.42, { stub: 1 }); W.log(-14, -23, -14.6, -36, 0.46, 0.34, { ya: 0.05, yb: 0.05 }); W.log(-38, 66, -30, 73, 0.5, 0.34, { stub: 1 }); W.log(12, -62, 21, -58, 0.42, 0.3, { stub: 1 }); W.log(-72, -26, -64, -21, 0.4, 0.28); W.log(98, -8, 92, 2, 0.48, 0.3, { stub: 1 });
  /* izruvana korenina podrtega velikana */
  { const x = 46.2, z = -0.3, y = W.H(x, z); for (let i = 0; i < 15; i++) { const a = i * 2.4, l = 0.9 + (i % 4) * 0.28; limb(W.b, barkM, [[x + 0.5, y + 0.55, z + 0.15], [x - 0.05, y + 0.6 + Math.sin(a) * l * 0.55, z + Math.cos(a) * l * 0.55], [x - 0.35 - (i % 3) * 0.16, y + 0.6 + Math.sin(a) * l, z + Math.cos(a) * l]], [0.2, 0.11, 0.02], "#7a6048", 6, 2); } }
  /* smerokaza z velikimi napisi */
  signpost(W, 3.4, 45.6, [[tr("MLAKA", "POND"), face(3.4, 45.6, -50, 18)], [tr("MOST", "BRIDGE"), face(3.4, 45.6, 25, -10)], [tr("CESTA", "ROAD"), face(3.4, 45.6, 40, 80)]]); signpost(W, 21.6, BRZ - 9.4, [[tr("SKALA", "ROCK"), face(21, -24, 72, -56)], [tr("BRLOG", "DEN"), face(21, -24, -50, -52)]]);
  /* lisičji brlog: peščen nasip z luknjo */
  for (const [x, z, a] of [[45.4, 51.6, 0.9], [-76, 54.6, 0.75]]) { const y = W.H(x, z), nx = -Math.sin(a), nz = -Math.cos(a); W.stone(x, y - 0.1, z, 2.3, 1.45, 2.1, { c: "#8f7a50", seed: x * 3 + 200, np: 5, ry: a }); for (const [q, d, s] of [[0.9, 2.5, 0.55], [-0.9, 2.5, 0.48], [0.45, 3.0, 0.24]]) W.stone(x - Math.sin(a + q) * d, y + s * 0.2, z - Math.cos(a + q) * d, s, s * 0.8, s, { seed: x + q * 9 + 300 }); for (let i = 0; i < 5; i++) { const q = a + Math.PI + (i - 2) * 0.62; W.plant.push([i % 2 ? "grm" : "pra", x - Math.sin(q) * 2.35, z - Math.cos(q) * 2.35, i % 2 ? 0.75 : 1.2]); } burrow(W, x, z, nx, nz, 0.42, 0.44, "#9a7a4e"); W.take(x, z, 3); }

  /* drevesa, na katera pleza veverica: gola bukova debla; polmer v prsni višini 0,3 */
  const SQ = [[15.4, 36.4, 11.6, 39.4], [-34, -56, -29.4, -52.6], [88, 31, 83.6, 35]]; for (const [x, z, a, b] of SQ) { G("buk2", x, z, 1.05, { ry: 0.6, r: 3 }); G("sto", a, b, 0.92, { ry: 1, r: 1 }); }
  /* gozd: bukve prevladujejo, smreke na severu in ob robu, hrasti in breze ob jasah */
  const mix = (x, z, r) => { const n = noise(x * 0.028, z * 0.028, 61) + (Math.hypot(x, z) > 100 ? 0.12 : 0), b = Math.hypot(x - 8, z - 16) < 32; if (b && r < 0.3) return r < 0.16 ? "bre" : "hra"; if (n > 0.06 ? r < 0.8 : r < 0.14) return r * 50 % 1 < 0.6 ? "sme" : "sme1"; if (r > 0.95) return "hra"; return ["buk", "buk1", "buk2"][r * 97 % 3 | 0]; };
  G("sme", -44, 44, 1.45, { r: 4 }); W.sow(mix, 640, { r1: LIM + 2, gap: 2.55, s: [0.8, 1.16], tries: 20 }); W.sow(mix, 800, { r0: LIM - 2, r1: 158, gap: 2.1, s: [0.85, 1.25], pw: 0, tries: 14 }); W.sow(["sme2"], 130, { r1: LIM + 8, gap: 1.1, s: [0.55, 1.2] });
  W.sow(["les", "les", "grm"], 230, { r1: LIM + 4, gap: 1.35, s: [0.65, 1.15] }); W.sow(["les", "grm", "sme2"], 420, { r0: LIM + 1, r1: LIM + 14, gap: 0.5, s: [1, 1.6], pw: 0 });
  /* balvani z mahom, štori */
  for (let i = 0; i < 130; i++) { const a = W.r(0, TAU), d = Math.sqrt(W.r(0.02, 1)) * (LIM + 6), x = Math.cos(a) * d, z = Math.sin(a) * d, s = i % 5 ? W.r(0.3, 0.75) : W.r(1, 1.8); if (W.free(x, z, s + 0.5)) { W.stone(x, W.H(x, z) + s * 0.1, z, s, s * 0.78, s * W.r(0.8, 1.15)); W.take(x, z, s + 0.2); } } W.sow(["sto"], 34, { r1: LIM, gap: 1, s: [0.7, 1.2] });
  /* potok: kamni v strugi in na bregu */
  for (let i = 0; i < 230; i++) { const x = W.r(-128, 128), e = W.r(-1, 1), z = sz(x) + e * (sw(x) + 1.1), s = W.r(0.12, i % 7 ? 0.42 : 0.8); if (Math.abs(x - BRX) < 1.6 || Math.hypot(x - DR1[0], z - DR1[1]) < 2.6 || PONDS.some((p) => Math.hypot(x - p[0], z - p[1]) < p[2])) continue; W.stone(x, Math.max(W.H(x, z), WY - 0.32) + s * 0.12, z, s * 1.2, s * 0.72, s, { flat: 0.8, det: s > 0.4 ? 3 : 2, solid: s > 0.3 ? undefined : false }); }
  /* podrast: praprot, borovničevje, gobe, cvetlice */
  const bright = (x, z) => openK(x, z) > 0.55 && W.H(x, z) > WY + 0.5 && pathK(x, z) < 0.2 && Math.abs(z - roadZ(x)) > 3.4, dim = (x, z) => openK(x, z) < 0.5;
  for (let i = 0; i < 190; i++) { const a = W.r(0, TAU), d = Math.sqrt(W.rand()) * LIM, x = Math.cos(a) * d, z = Math.sin(a) * d; if (dim(x, z)) W.sow(["pra"], 10, { x, z, r1: 3.6, gap: 0.42, s: [0.7, 1.35], tries: 3 }); }
  W.sow(["pra"], 46, { x: -42, z: 58, r1: 13, gap: 0.5, s: [0.9, 1.6], tries: 6, pw: 0.6 }); W.sow(["pra"], 190, { r1: LIM, gap: 0.5, s: [0.7, 1.2], test: (x, z) => sd(x, z) < 8 && sd(x, z) > 3.6 });
  for (const [x, z, r, n] of [[39, -46, 3.4, 26], [34, -56.4, 3, 20], [-66, -50, 3, 20], [-50, -64, 3, 18]]) for (let i = 0; i < n; i++) { const a = i * 2.4, d = Math.sqrt((i + 0.5) / n) * r; W.plant.push(["bor", x + Math.cos(a) * d, z + Math.sin(a) * d, W.r(0.85, 1.35)]); W.take(x, z, r * 0.8); }
  for (let i = 0; i < 70; i++) { const a = W.r(0, TAU), d = Math.sqrt(W.rand()) * LIM; W.sow(["bor"], 7, { x: Math.cos(a) * d, z: Math.sin(a) * d, r1: 2.2, gap: 0.35, s: [0.7, 1.2], tries: 3, test: dim }); }
  W.sow(["mus", "jur", "mus", "jur", "jur"], 190, { r1: LIM, gap: 0.3, s: [0.8, 1.35], test: dim, pw: 0.62 }); for (const [x, z, r, k] of [[-46, 62, 1.7, "mus"]]) for (let i = 0; i < 13; i++) W.plant.push([k, x + Math.cos(i / 13 * TAU) * r, z + Math.sin(i / 13 * TAU) * r, W.r(0.8, 1.2)]);
  W.sow(["vej"], 420, { r1: LIM, gap: 0.2, keep: false, s: [0.7, 1.3], test: dim, pw: 0 }); W.sow(["peb"], 240, { r1: LIM, gap: 0, keep: false, s: [0.6, 1.2], pw: 0, test: (x, z) => pathK(x, z) > 0.4 || Math.abs(z - roadZ(x)) < 3 });
  for (let i = 0; i < 74; i++) { const a = W.r(0, TAU), d = Math.sqrt(W.rand()) * LIM, x = Math.cos(a) * d, z = Math.sin(a) * d, k = ["vet", "cik", "tro", "zvo"][i % 4]; if (dim(x, z)) for (let j = 0; j < 10; j++) { const X = x + W.r(-2.6, 2.6), Z = z + W.r(-2.6, 2.6); if (W.free(X, Z, 0.1, 0.6)) W.plant.push([k, X, Z, W.r(0.9, 1.4)]); } }
  for (let i = 0, n = 0; i < 700 && n < 74; i++) { const q = OPEN[i % OPEN.length], a = W.r(0, TAU), d = Math.sqrt(W.rand()) * q[2], x = q[0] + Math.cos(a) * d, z = q[1] + Math.sin(a) * d; if (!bright(x, z) || Math.hypot(x + 17, z - 58) < 9) continue; n++; const k = ["mar", "zla", "det", "zvo", "mar"][n % 5]; for (let j = 0; j < 12; j++) { const X = x + W.r(-2.8, 2.8), Z = z + W.r(-2.8, 2.8); if (bright(X, Z)) W.plant.push([k, X, Z, W.r(0.9, 1.35)]); } }
  /* mlaki: lokvanji, rogoz, kamni za žabe */
  PONDS.forEach((p, i) => { for (let k = 0; k < (i ? 9 : 22); k++) { const a = k * 2.4 + 0.5, d = p[2] * (0.35 + 0.5 * W.rand()), x = p[0] + Math.cos(a) * d, z = p[1] + Math.sin(a) * d; if (W.H(x, z) < WY - 0.25) W.plant.push(["lok", x, z, W.r(0.9, 1.5), WY + 0.01]); } for (let k = 0; k < (i ? 16 : 34); k++) { const a = k / (i ? 16 : 34) * TAU, [x, z] = edge(p[0], p[1], a, -0.45); if (noise(Math.cos(a) * 2, Math.sin(a) * 2, 8 + i) > -0.12 && ![...FR, ...FR2, DR2].some((q) => Math.hypot(q[0] - x, q[1] - z) < 2.6)) W.plant.push(["rog", x, z, W.r(0.85, 1.25), W.H(x, z)], ["rog", x + W.r(-0.8, 0.8), z + W.r(-0.8, 0.8), W.r(0.7, 1.1)]); } });
  for (const [fx, fz, s] of [[...FR[0], 1], [...FR2[0], 0.8]]) for (const [dx, dz, q] of [[1.5, 0.9, 0.5], [-0.2, -1.7, 0.42], [1.2, -1.3, 0.34]]) W.stone(fx + dx, W.H(fx + dx, fz + dz) + 0.05, fz + dz, q * 1.3, q * 0.7, q, { flat: 0.75 });
  { const [x, z] = edge(-56, 12, 0.1, -1.1), y = WY - 0.05; W.stone(x, y, z, 0.62, 0.3, 0.5, { flat: 0.7, seed: 17, e: 2.4 }); }
  /* ležaji iz listja in visoka trava za spanje */
  for (const [x, z, s] of [[-23.4, 38.6, 0.85], [55.4, 68.6, 0.8], [-85.4, -11.6, 1.5], [-7.6, -83.8, 1.4], [38.4, 43.2, 1.1], [-67, 47.4, 1.1], [30.4, -47.4, 1.5]]) W.plant.push(["kup", x, z, s]); W.patch(17.5, 25, 3.2, { h: 0.62 }); W.patch(-2, 5.5, 2.4, { h: 0.7 }); W.patch(-91, 27, 3.2, { h: 0.62 }); W.patch(24, 5, 2.2, { h: 0.7 }); W.patch(-4, 30, 2, { h: 0.65 });
  W.finish();

  /* ---- domovi ---- */
  /* veja starega hrasta: zgornji rob pri krajevnem x */
  const branch = (tx, tz, s, ry, lx) => { const cv = new THREE.CatmullRomCurve3([[0.3, 2.75, 0.1], [1.2, 3.25, 0.12], [2.4, 3.3, 0], [3.7, 3.55, 0.25], [4.7, 3.95, 0.3]].map((p) => V(...p))); let t = 0; while (t < 1 && cv.getPoint(t).x < lx) t += 0.005; const p = cv.getPoint(t), rs = [0.34, 0.2, 0.15, 0.09, 0.025], q = t * 4, i = Math.min(3, q | 0), r = lerp(rs[i], rs[i + 1], q - i); return { x: tx + (p.x * Math.cos(ry) + p.z * Math.sin(ry)) * s, y: W.H(tx, tz) - 0.05 * s + (p.y + r * 0.96) * s, z: tz + (-p.x * Math.sin(ry) + p.z * Math.cos(ry)) * s }; };
  const owl = (tx, tz, s, ry, fly) => { const a = branch(tx, tz, s, ry, 1.95), b = branch(tx, tz, s, ry, 3.05), yaw = ry + Math.PI, c = fly; return { x: tx, y: W.H(tx, tz), z: tz, r: 5, acts: { sleep: { ...a, yaw, perch: true }, call: { ...b, yaw, perch: true }, fly: { x: c.x + c.R, y: c.y, z: c.z, yaw: Math.PI, perch: true } }, fly }; };
  const climb = (x, z, a) => { const r = 0.315 * 1.05, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; return [px, pz, x, z, { y: W.H(x, z) + 0.95, perch: true }]; };
  const T1 = { top: true }, L = (lx, lz) => D(lx, lz), at = (a, b, q) => [...a, ...b, q], Ry = W.H(74, -60);
  const homes = {
    veverica: SQ.map(([x, z, a, b], i) => { const sx = a, sz2 = b, mx = (x + a) / 2, mz = (z + b) / 2, an = Math.atan2(b - z, a - x); return home(W, mx, mz, 5, { eat: [sx, sz2, sx * 2 - x, sz2 * 2 - z, T1], climb: climb(x, z, an), dig: [a + (a - x) * 0.32 + 0.9 * Math.sign(b - z || 1), b + 1.5, x, z], sleep: [x + Math.cos(an + 0.9) * 0.95, z + Math.sin(an + 0.9) * 0.95, a, b] }); }),
    jelen: [home(W, 6, 12, 12, { graze: [4, 14, 0, 30], drink: [...DR1, 3, sz(3)], call: [12, 6, -4, 24], sleep: [17.5, 25, 8, 30] }), home(W, -86, 22, 8, { graze: [-84, 21, -76, 28], drink: [...DR2, -56, 12], call: [-87.5, 17, -76, 26], sleep: [-91, 27, -82, 30] })],
    lisica: [home(W, 36, 46, 5, { play: [35, 45.6, 24, 48], dig: [41.2, 48.2, 45.4, 51.6], sleep: [38.4, 43.2, 30, 46, T1] }), home(W, -70, 50, 5, { play: [-68.5, 51, -60, 54], dig: [-72.2, 51.4, -76, 54.6], sleep: [-67, 47.4, -60, 54, T1] })],
    jez: [home(W, -22, 40, 3.5, { eat: [-20.6, 41.2, -14, 44], curl: [-21.4, 39.6, -14, 44], sleep: [-23.4, 38.6, -14, 44, T1] }), home(W, 54, 70, 3.5, { eat: [53, 71.4, 48, 66], curl: [54, 70.2, 48, 66], sleep: [55.4, 68.6, 48, 66, T1] })],
    sova: [owl(-13, 3, 1, 0, { x: 7, y: W.H(7, 15) + 6, z: 15, R: 11 }), owl(57, -38, 0.94, 0.4, { x: 67, y: W.H(67, -31) + 5.5, z: -31, R: 7 })],
    zaba: [home(W, FR[1][0], FR[1][1], 3.5, { call: [...FR[0], -56, 12], sit: [...FR[1], -60, 8], jump: [...FR[2], -56, 14] }), home(W, FR2[1][0], FR2[1][1], 3, { call: [...FR2[0], 80, 6], sit: [...FR2[1], 82, 4], jump: [...FR2[2], 80, 6] })],
    prasic: [home(W, -88, -8, 5, { dig: [-88.6, -8.6, -92, -12], care: [-86, -6, -80, 0], sleep: [-85.4, -11.6, -80, -4, T1] }), home(W, -10, -86, 5, { dig: [-11.4, -87.2, -14, -90], care: [-9.6, -85, -4, -78], sleep: [-7.6, -83.8, -2, -78, T1] })],
    medved: [home(W, DEN.x, DEN.z, 8, { eat: at(L(4.6, -3.4), [-50, -64]), groom: at(L(-4.6, 3), [-42, -46]), care: at(L(1, 1.4), [-44, -44]), sleep: at(L(0.4, 11.4), L(0.4, 0), { y: W.H(...L(0.4, 11.4)) + 0.12 }) }), home(W, 34, -50, 6, { eat: [35.6, -47.6, 39, -46], groom: [31.6, -52.4, 26, -46], care: [33.4, -49.4, 26, -40], sleep: [30.4, -47.4, 26, -38, T1] })],
    ris: [home(W, 74, -60, 3, { watch: [73, -57.9, 62, -46, T1], groom: [75.6, -59.6, 66, -46, T1], sleep: [72.2, -60.4, 62, -52, T1] })],
  };
  const y = (x, z) => W.H(x, z), help = { jezek: { x: 24, z: 76.5, from: { x: 24, z: 76.5 }, to: { x: 24, z: 91.5 }, road: [{ x: -66, z: roadZ(-66) }, { x: 96, z: roadZ(96) }] }, srnica: { x: -36, z: 24, baby: { x: -36, y: y(-36, 24), z: 24 }, mum: { x: 4, y: y(4, 17), z: 17 } } };

  /* ---- drobni detajli ---- */
  const fl = motes(W, LITE ? 90 : 460, { col: [2.6, 3.2, 0.7], size: 0.12, blink: 1, y0: 0.25, y1: 2.1, R: 32, mv: 1.8 }), dust = motes(W, LITE ? 60 : 240, { col: [1.1, 0.95, 0.6], size: 0.012, lit: 1, y0: 0.3, y1: 5, R: 15, mv: 1.2, dr: 0.12 });
  const bf = butterflies(W, [[8, 14, 9], [2, 22, 6], [16, 20, 6], [-84, 22, 5], [34, -50, 5], [66, -32, 5]], LITE ? 8 : 20, ["#f2c22e", "#ffffff", "#e8772e", "#6f9be8"]), dr = butterflies(W, [[-56, 12, 9], [80, 6, 5]], 7, ["#3fb0d8", "#48c89a"], { size: 0.045, beat: 38 }), lv = fallingLeaves(W, LITE ? 14 : 44, ["#c79a3e", "#a8703a", "#8fae48", "#d8b04e"]);
  const ml = []; for (let i = 0; i < 26; i++) { const x = -108 + i * 8.6; ml.push([x, WY + 0.8, sz(x), 8, 0.12, 0.02, 0.05, 26, 0.5]); } for (let i = 0; i < 12; i++) { const a = i * 2.4, d = 3 + (i % 4) * 3; ml.push([-56 + Math.cos(a) * d, WY + 0.7, 12 + Math.sin(a) * d, 8, 0.1, 0.015, 0.06, 30, 0.5]); } for (let i = 0; i < 14; i++) { const a = i * 2.4, d = 4 + (i % 5) * 3.4; ml.push([8 + Math.cos(a) * d, y(8, 16) + 0.8, 16 + Math.sin(a) * d, 10, 0.1, 0.01, 0.05, 34, 0.32]); }
  const ms = mist(W, ml, { flat: 1 }), bp = []; for (let i = 0; i < 1500 && bp.length < (LITE ? 24 : 80); i++) { const a = W.r(0, TAU), d = Math.sqrt(W.rand()) * LIM, x = Math.cos(a) * d, z = Math.sin(a) * d; if (openK(x, z) < 0.5) bp.push([x, y(x, z), z, W.r(0.35, 1.1)]); } const sb = sunbeams(W, bp); let mk = 0;
  const tick = (dt, t, env) => {
    const n = env && env.k !== undefined ? env.k : W.sky.stars ? 1 : 0, rk = (env && env.rk) || 0, ph = env && env.phase, dawn = ph === "jutro" ? 1 : ph === "noc" ? 0.42 : ph === "vecer" ? 0.3 : 0.04; mk += (dawn - mk) * Math.min(1, dt * 0.5);
    fl.op.value = n * (1 - rk * 0.7); fl.m.visible = n > 0.02; dust.op.value = (1 - n) * (1 - rk); dust.m.visible = n < 0.98; bf.tick(t, n < 0.4 && rk < 0.4); dr.tick(t, n < 0.4 && rk < 0.4); lv.tick(dt, t, W.focus); ms.op.value = mk * 0.55 + rk * 0.12; ms.m.visible = ms.op.value > 0.02; sb.op.value = (1 - n) * (1 - rk) * (0.4 + mk * 0.6); sb.m.visible = sb.op.value > 0.02; W.wet((env && env.wet) || 0);
  };
  return { W, spawn: { x: 0, z: 52, yaw: 0 }, spawn2: { x: 2.4, z: 53, yaw: 0 }, camp: { x: -17, z: 58, yaw: face(-17, 58, 0, 52) }, size: 240, pal: PAL, homes, tracks: tracks(W, [["jelen", [2, 36], [6, 24], [4, 15]], ["lisica", [14, 50], [26, 48], [35, 46]], ["medved", [-22, -45], [-38, -49], [-53, -55]], ["prasic", [-85, 14], [-87, 4], [-87.6, -5]], ["ris", [46, -51], [58, -52], [70, -54.6]]]), help, limit: LIM, under: false, wetMats: [], tick,
    spots: [{ id: "hrast", x: -13, z: 3 }, { id: "cebelnjak", x: 31, z: 26 }, { id: "most", x: BRX, z: BRZ }, { id: "mlaka", x: -56, z: 12 }, { id: "brlog", x: DEN.x, z: DEN.z }, { id: "skala", x: 74, z: -60 }, { id: "deblo", x: 53, z: 2 }, { id: "cesta", x: 24, z: 84 }] };
}
/* sledi: [vrsta, [x, z], …] → { sp, pts } */
export const tracks = (W, l) => l.map(([sp, ...p]) => ({ sp, pts: p.map(([x, z], i) => { const a = p[Math.min(i, p.length - 2)], b = p[Math.min(i, p.length - 2) + 1]; return { x, y: W.H(x, z), z, yaw: face(a[0], a[1], b[0], b[1]) }; }) }));
