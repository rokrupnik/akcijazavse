/* ===========================================================
   ANDREJEV DNEVNIK ŽIVALI — GORE: Julijske Alpe. Turkizno jezero s
   slapom pod steno, planšarska koča in kozolec, cvetoči travniki,
   skalne police, naravno okno, kraška jama s kapniki in jezercem
   človeške ribice, na obzorju Triglav. Skupni del je v w-narava.js.
   =========================================================== */
import { tr } from "../sokol/core.js";
import { THREE, TAU, LITE, lerp, clamp, smooth, V, T, M, TM, wind, noise, fbm, hemi, n3, mulb, segDist, face, U, LIGHT, Narava, limb, rockM, dripM, landM, farM, barkM, motes, mist, butterflies, signpost, burrow, home, shO } from "./w-narava.js";
import { tracks } from "./w-gozd.js";

const WY = 0, LIM = 112;
/* ---- jama: u = globina od vhoda proti zahodu, q = bočna lega (−1..1 med stenama) ---- */
const CX = -66, FL = 0.3, CE = 24, POOL = [-91, -4.6, 3.7];
const cvc = (u) => -6 + 2.4 * Math.sin(Math.max(0, u) * 0.17) * smooth(0, 9, u), cw = (u) => lerp(2.75, 7.5, smooth(11, 20, u)), cce = (u) => lerp(3.7, 6.4, smooth(10, 21, u));
const caveIn = (x, z) => { const u = CX - x, d = z - cvc(Math.min(u, CE)); return u > CE ? Math.hypot((u - CE) / 8.5, d / 7.5) : Math.abs(d) / cw(u); };
const caveTop = (x, z) => { const u = CX - x, q = caveIn(x, z); return q >= 1 ? -9 : FL + cce(u) * Math.pow(1 - q ** 2.6, 0.5) + n3(x * 0.5, 3, z * 0.5) * 0.25; };
/* 1 = tla so izrezana do dna jame */
const cut = (x, z) => { const u = CX - x; if (u < -9 || u > 36) return 0; const d = z - cvc(Math.min(u, CE)), l = u > CE ? smooth(1.27, 1.17, caveIn(x, z)) : smooth(cw(u) + 2, cw(u) + 1.3, Math.abs(d)); return l * smooth(-9, -3, u); };

const PEN = [58, 104], PATHS = [[0, 70, 3, 44], [3, 44, 4, 27], [3, 44, -16, 27], [-16, 27, -25, 6], [-25, 6, -45, -4], [-45, -4, -64, -6], [0, 70, -14, 77], [3, 48, -22, 40], [-22, 40, -37, 39], [-37, 39, -51, 51], [4, 27, 27, 17], [27, 17, 35, 0], [35, 0, 31, -24], [31, -24, 24, -38], [27, 17, 46, 16], [46, 16, 66, 14], [0, 70, 30, 62], [30, 62, 56, 60], [56, 60, 76, 58], [66, 14, 80, -4], [-25, 6, -30, -24], [-30, -24, -47.9, -53.6], [-47.9, -53.6, -56.1, -62.4], [-56.1, -62.4, -68, -61], [35, 0, 56, -26], [66, 14, 70, 36], [70, 36, 76, 58]];

const PAL = {
  jutro: { top: "#6d9fdc", hor: "#ffd9bc", sunC: "#ffc692", dir: [0.82, 0.34, 0.34], sun: 4.6, hemi: 1.1, exp: 1.1, hemiS: "#d6dcf0", hemiG: "#7c7448", fog: "#dfd0d0", near: 40, far: 2100, cloud: 0.36, sunGlow: 1.2, stars: 0, waterC: "#2f8f96", cuL: "#ffe4cc", cuD: "#b9b3d0", cuO: 0.9, lamps: 1 },
  dan: { top: "#1f66bf", hor: "#c4e0f4", sunC: "#fff3d8", dir: [0.46, 0.74, 0.5], sun: 4.5, hemi: 1.0, exp: 1.04, hemiS: "#cfe4f6", hemiG: "#75773f", fog: "#b9d3e8", near: 80, far: 2700, cloud: 0.3, sunGlow: 1.2, stars: 0, waterC: "#12929c", cuL: "#ffffff", cuD: "#9fb4d2", cuO: 0.97, lamps: 1 },
  vecer: { top: "#4f74bc", hor: "#ffc896", sunC: "#ffb878", dir: [-0.66, 0.3, 0.62], sun: 4.9, hemi: 1.15, exp: 1.12, hemiS: "#ccc0da", hemiG: "#80683f", fog: "#e2b8a4", near: 50, far: 2100, cloud: 0.48, sunGlow: 1.25, stars: 0, waterC: "#3f8790", cuL: "#ffd0a4", cuD: "#9f86b4", cuO: 0.92, lamps: 1 },
  noc: { top: "#0a1a48", hor: "#365c98", sunC: "#bcd2ff", dir: [0.36, 0.66, 0.6], sun: 2.7, hemi: 1.5, exp: 1.42, hemiS: "#7c9fe2", hemiG: "#46526e", fog: "#2a4878", near: 60, far: 1900, cloud: 0.24, sunGlow: 0.15, stars: 1, waterC: "#17607c", cuL: "#5f7fb8", cuD: "#1f3566", cuO: 0.5, lamps: 1 },
};

/* jezero: velik krog in severni zaliv pod slapom */
const lakeD = (x, z) => { const a = Math.atan2(z + 2, x - 6), d1 = Math.hypot(x - 6, z + 2) - 23 * (1 + 0.13 * noise(Math.cos(a) * 1.4, Math.sin(a) * 1.4, 7)), d2 = Math.hypot(x - 12, (z + 30) * 0.9) - 10, k = clamp(0.5 + (d1 - d2) / 12, 0, 1); return lerp(d1, d2, k) - 6 * k * (1 - k); };
const pathK = (x, z) => { let k = 0; const f = noise(x * 0.5, z * 0.5, 12) * 0.35, wx = x + noise(x * 0.09, z * 0.09, 41), wz = z + noise(x * 0.09, z * 0.09, 42); for (const q of PATHS) { const d = segDist(wx, wz, q); if (d < 2) k = Math.max(k, 1 - smooth(0.3, 1.05, d + f)); } return k; };
const cliffK = (x, z) => smooth(-43.8, -48.8, z + noise(x * 0.07, 2, 6) * 3.4 + noise(x * 0.22, 5, 6) * 1.1) * smooth(-42, -28, x) * smooth(60, 44, x);
const ridge = (x, z, s) => 1 - Math.abs(noise(x, z, s));
/* površje brez jame */
const hill = (x, z) => {
  const r = Math.hypot(x, z); let h = 2.4 + fbm(x * 0.017, z * 0.017, 11, 3) * 3 + fbm(x * 0.07, z * 0.07, 15, 2) * 0.6; h = 0.8 + Math.log(1 + Math.exp((h - 0.8) * 1.5)) / 1.5;
  h += 21 * smooth(44, 116, x) * smooth(100, 50, z) + 6 * smooth(50, 112, x) * smooth(60, 90, z) + 6 * smooth(64, 118, -x);
  h += cliffK(x, z) * (18 + 3 * noise(x * 0.12, z * 0.12, 8)); if (z < -50) h += smooth(-54, -140, z) * 24 * smooth(20, 90, Math.abs(x + 15));
  h += 11.5 * smooth(-65.5, -72.5, x + noise(z * 0.2, 1, 5) * 1.4) * smooth(24, 13, Math.abs(z + 5) + noise(x * 0.15, z * 0.15, 5) * 2);
  /* nad mejo pohoda: strma pobočja na severu, na jugu se odpre dolina */
  const s = z / (r + 1), n = smooth(0.62, 0.05, s); if (r > LIM) h += smooth(LIM, 210, r) * (n * lerp(1, 0.2, smooth(130, 40, Math.abs(x + 25 - z * 0.1)) * smooth(-40, -100, z)) * (32 + 22 * noise(x * 0.014, z * 0.014, 3)) - (1 - n) * 46);
  if (r > 190) { const R = ridge(x * 0.0042, z * 0.0042, 21), R2 = ridge(x * 0.011, z * 0.011, 22); h += smooth(190, 760, r) * (Math.pow(R, 2) * 285 + R2 * R2 * 62 + noise(x * 0.03, z * 0.03, 23) * 16 - 60) * lerp(0.5, 0.92, n) * lerp(1, 0.1, smooth(420, 170, Math.abs(x - z * 0.125)) * smooth(-120, -260, z)); }
  const d = lakeD(x, z), w = z < -34 ? 4.5 : 13; h = lerp(h, lerp(-4.6, lerp(WY + 0.35, h, smooth(1.4, w, d)), smooth(-9, 1, d)), smooth(w + 1, w, d));
  return h;
};
const base = (x, z) => { const h = hill(x, z), k = cut(x, z); if (!k) return h; const p = Math.hypot(x - POOL[0], z - POOL[1]), f = lerp(-1.05, FL, smooth(POOL[2] * 0.55, POOL[2] + 0.5, p + noise(x * 0.6, z * 0.6, 4) * 0.5)); return lerp(h, f, k); };
/* točka na bregu jezera v smeri a iz (x0, z0); off = odmik od roba */
const edge = (x0, z0, a, off) => { let d = 0; while (d < 60 && base(x0 + Math.cos(a) * d, z0 + Math.sin(a) * d) < WY) d += 0.05; return [x0 + Math.cos(a) * (d + off), z0 + Math.sin(a) * (d + off)]; };
const DR1 = edge(6, -2, 2.95, 0.8), DR2 = edge(6, -2, 0.12, 0.8);

const LOW = [[-13, 41, 5], [38, 74, 5], [24, 46, 5], [-60, 28, 5], [-57, -17, 4], [31, -31, 4], [-34, 50, 5], [54, -10, 5], [DR1[0] - 3, DR1[1], 5], [DR2[0] + 3, DR2[1], 5]], BARE = [[-10.4, 38.6, 1.6], [40.4, 71.8, 1.6], [-16, 78, 4.6], [-44, 43.4, 3]];
const C1 = new THREE.Color(), GH = (x, z) => fbm(x * 0.05, z * 0.05, 9, 2);
const shade = (o, x, y, z, ny) => {
  const w = noise(x * 0.045, z * 0.045, 9) * 0.5 + 0.5, f = noise(x * 0.23, z * 0.23, 12), k = cut(x, z), under = k > 0.02 && y < hill(x, z) - 0.6; o.lit = 0; o.wet = 0; o.hi = 0.6 + w * 0.42;
  if (under) { const u = CX - x, dk = lerp(1, 0.7, smooth(-1, 9, u)); o.c.set("#a8977c").lerp(C1.set("#8b7a62"), clamp(f + 0.4, 0, 1)).multiplyScalar(dk); o.g = 0; o.rock = 0.35 + 0.65 * smooth(0.9, 0.7, ny); o.wet = smooth(0.24, 0.0, y - WY) + 0.25 * smooth(6, 14, u); return; }
  o.rock = smooth(0.82, 0.68, ny + f * 0.05); o.c.set("#64923a").lerp(C1.set("#7f9f42"), w).lerp(C1.set("#4f7f34"), smooth(0.1, 0.6, noise(x * 0.08, z * 0.08, 33)) * 0.6).lerp(C1.set("#a3a659"), smooth(8, 26, y) * 0.45);
  if (o.rock > 0) o.c.lerp(C1.set(w > 0.5 ? "#c2bdb0" : "#aeaaa2"), smooth(0.1, 0.7, o.rock) * 0.94);
  o.g = clamp(1.02 + f * 0.2, 0, 1);
  /* melišče pod steno in skalni izdanki na strminah */
  const sc = Math.max(cliffK(x, z - 4.5) * (1 - smooth(9, 15, y)), smooth(0.18, 0.42, GH(x + 90, z)) * smooth(10, 18, y) * 0.9) * smooth(-0.35, 0.3, f + 0.12); if (sc > 0) { o.c.lerp(C1.set("#b9b3a4"), sc * 0.9); o.g *= 1 - sc; }
  let di = pathK(x, z) * 0.95; for (const q of BARE) di = Math.max(di, 0.92 * (1 - smooth(q[2] - 1, q[2] + 1.2, Math.hypot(x - q[0], z - q[1]) + f * 0.8))); if (di > 0) { o.c.lerp(C1.set(w > 0.5 ? "#c0ae8c" : "#ad9a78"), di); o.g *= 1 - di; }
  /* prodnata obala */
  const sh = 1 - smooth(WY + 0.3, WY + 0.62, y + f * 0.16); if (sh > 0) { o.c.lerp(C1.set(y < WY - 1 ? "#9fc0b0" : "#cfc7b2"), sh); o.g *= 1 - sh; o.wet = 1 - smooth(WY, WY + 0.2, y); }
  for (const q of LOW) { const e = smooth(q[2] + 1.5, q[2] - 0.5, Math.hypot(x - q[0], z - q[1])); if (e > 0) { o.hi *= 1 - e * 0.4; o.g *= 1 - e * 0.25; } }
};
/* daljava: spodaj smrekov gozd, više trava in ruševje, nato skala in sneg */
const farShade = (o, x, y, z, ny) => {
  const w = noise(x * 0.02, z * 0.02, 9) * 0.5 + 0.5, f = noise(x * 0.012, z * 0.012, 4) * 22, st = smooth(0.8, 0.6, ny), up = smooth(105, 165, y + f), r = Math.max(up, st * smooth(28, 90, y)); o.c.set("#3c6638").lerp(C1.set("#527a3a"), w).lerp(C1.set("#86a24e"), smooth(48, 92, y + f)); o.c.lerp(C1.set("#93969a"), r); o.f = 1 - r; o.sn = smooth(175, 250, y + f) * smooth(0.5, 0.74, ny + w * 0.1); if (o.sn > 0) o.c.lerp(C1.set("#f3f7ff"), o.sn);
};

/* TRIGLAV: širok skalni masiv s tremi vrhovi, police s snegom */
function triglav(W) {
  const nx = LITE ? 90 : 190, nz = LITE ? 40 : 90, w = 1340, d = 620, cx = -135, cz = -1060, P = [], C = [], F = [], I = [], o = shO();
  /* [x, z, višina, naklon levo, naklon desno] */
  const pk = [[0, 0, 600, 1.7, 1.5], [-190, 0, 470, 1.15, 1.6], [180, 0, 440, 1.7, 1.1], [-370, -30, 300, 0.8, 1.1], [360, -30, 285, 1.1, 0.75]], hh = (x, z) => { let h = 0; for (const p of pk) { const dx = x - p[0], dz = z - p[1], e = Math.abs(dx) * (dx < 0 ? p[3] : p[4]); h = Math.max(h, p[2] - Math.hypot(e, dz * 1.35) - Math.min(14, Math.abs(dx) * 0.1)); } const b = Math.pow(ridge(x * 0.013, z * 0.013, 31), 2) * 44 + ridge(x * 0.035, z * 0.03, 32) * 20 + noise(x * 0.09, z * 0.09, 33) * 6; h += (b - 42) * smooth(0, 90, h); const s = h / 34 + noise(x * 0.012, z * 0.012, 35) * 0.9, q = Math.floor(s); h = lerp(h, (q + smooth(0.12, 0.62, s - q) - noise(x * 0.012, z * 0.012, 35) * 0.9) * 34, 0.55); return Math.max(-30, h); };
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = (i / nx - 0.5) * w, z = (j / nz - 0.2) * d; P.push(cx + x, hh(x, z), cz + z); if (i && j) { const b = j * (nx + 1) + i, a = b - nx - 1; I.push(a - 1, b - 1, a, a, b - 1, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal;
  for (let i = 0; i < P.length; i += 3) { const y = P[i + 1], ny = N.getY(i / 3), f = noise(P[i] * 0.03, P[i + 2] * 0.03, 5), gr = smooth(120, 60, y + f * 30); o.c.set("#7d838d").lerp(C1.set("#a39f99"), clamp(f + 0.4, 0, 1)).lerp(C1.set("#6d8a4a"), gr * smooth(0.3, 0.6, ny)); const sn = smooth(230, 400, y + f * 60) * smooth(0.5, 0.68, ny + smooth(330, 540, y) * 0.16); o.c.lerp(C1.set("#f6f9ff"), sn); C.push(o.c.r, o.c.g, o.c.b); F.push(gr * 0.8, sn); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setAttribute("aF", new THREE.Float32BufferAttribute(F, 2)); const m = new THREE.Mesh(g, farM); m.frustumCulled = false; m.renderOrder = 2; W.root.add(m); W.mount2 = m;
}

/* jama: streha (površje hriba), notranje stene s senčenjem v globino, trki, kapniki, svetilke */
function cave(W, tick) {
  const R = mulb(7), n = W.seg + 1, c = W.cell, H2 = W.size / 2;
  { const P = [], C = [], K = [], N = [], I = [], id = new Map(), o = shO(), e = 0.6, vt = (i, j) => { const k = j * n + i; let q = id.get(k); if (q !== undefined) return q; const x = i * c - H2, z = j * c - H2, ct = cut(x, z), y = ct ? hill(x, z) : W.hs[k], nn = V(hill(x - e, z) - hill(x + e, z), 2 * e, hill(x, z - e) - hill(x, z + e)).normalize(); q = P.length / 3; id.set(k, q); P.push(x, y, z); N.push(nn.x, nn.y, nn.z); shade(o, x, y, z, nn.y); C.push(o.c.r, o.c.g, o.c.b); K.push(o.g, o.rock, 0, 0); return q; };
    const okV = (i, j) => { const x = i * c - H2, z = j * c - H2; return cut(x, z) < 0.001 || hill(x, z) > Math.max(caveTop(x, z), FL) + 0.35; };
    for (let j = Math.floor((-22 + H2) / c); j < (12 + H2) / c; j++) for (let i = Math.floor((-104 + H2) / c); i < (-56 + H2) / c; i++) { const x = i * c - H2, z = j * c - H2; if (Math.max(cut(x, z), cut(x + c, z), cut(x, z + c), cut(x + c, z + c)) < 0.001) continue; if (!(okV(i, j) && okV(i + 1, j) && okV(i, j + 1) && okV(i + 1, j + 1))) continue; const a = vt(i, j), b = vt(i + 1, j), d = vt(i, j + 1), f = vt(i + 1, j + 1); I.push(a, d, b, d, f, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(P.flatMap((_, i) => (i % 3 ? [] : [P[i] * 0.1, P[i + 2] * 0.1])), 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setAttribute("aK", new THREE.Float32BufferAttribute(K, 4)); g.setIndex(I); const m = new THREE.Mesh(g, landM); m.castShadow = m.receiveShadow = true; W.root.add(m); }
  /* notranjost */
  { const L = LITE ? 40 : 84, A = LITE ? 22 : 44, P = [], C = [], I = [], col = new THREE.Color(), c2 = new THREE.Color(); for (let i = 0; i <= L; i++) { const u = lerp(-0.6, CE + 8.5, i / L), v = cvc(Math.min(u, CE)), k = u > CE ? Math.sqrt(Math.max(0, 1 - ((u - CE) / 8.5) ** 2)) : 1, w = cw(u) * k, top = cce(u) * Math.pow(k, 0.77); for (let j = 0; j <= A; j++) { const a = Math.PI * j / A, s = Math.cos(a), q = Math.sign(s) * Math.pow(Math.abs(s), 0.62), h = Math.pow(Math.max(0, 1 - Math.abs(q) ** 2.6), 0.5); let x = CX - u, y = FL - 0.5 + (top + 0.5) * h, z = v + q * w; const nn = n3(x * 0.42, y * 0.55, z * 0.42) * 0.55 + n3(x * 1.1, y * 1.6, z * 1.1) * 0.24, e = 0.18 + nn * 0.6 * (j && j < A ? 1 : 0.4); z += q * e; y += h * e * 0.8; x -= k < 0.95 ? (1 - k) * nn * 0.8 : 0; P.push(x, y, z); const dk = lerp(1, 0.66, smooth(0, 9, u)) * lerp(0.7, 1, smooth(0, 1.6, y - FL)) * (0.86 + nn * 0.5); col.set("#b7a78c").lerp(c2.set("#9a8f86"), clamp(n3(x * 0.2, y * 0.3, z * 0.2) + 0.4, 0, 1)).multiplyScalar(dk); C.push(col.r, col.g, col.b); if (i && j) { const b = i * (A + 1) + j, d = b - A - 1; I.push(d - 1, d, b, d - 1, b, b - 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); { const Nn = g.attributes.normal, m = (12 * (A + 1) + (A >> 1)); if (Nn.getY(m) > 0) { for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } g.setIndex(I); g.computeVertexNormals(); } } const m = new THREE.Mesh(g, rockM); m.castShadow = m.receiveShadow = true; W.root.add(m); }
  /* trki: strop in stene */
  { const q = 0.4, x0 = -101, z0 = -17, nx = 88, nz = 62, tp = new Float32Array(nx * nz).fill(-1e9), bt = new Float32Array(nx * nz).fill(1e9); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * q, z = z0 + j * q, h = hill(x, z), u = CX - x, e = caveIn(x, z); if (cut(x, z) < 0.001) continue; const t = caveTop(x, z); if (e < 1 && h < t + 0.35) continue; if (e >= 1 && u < 0) continue; tp[j * nx + i] = h; bt[j * nx + i] = e >= 0.985 ? FL - 3 : t; } W.solid(x0, FL - 3, z0, x0 + (nx - 1) * q, 24, z0 + (nz - 1) * q, { tp, bt, nx, nz, c: q }); }
  /* skalni portal */
  const S = (x, y, z, a, b, d, o) => W.stone(x, y, z, a, b, d, o); S(-65.6, 1.6, -10.9, 1.7, 3.1, 1.9, { seed: 5, ry: 0.2 }); S(-65.4, 1.4, -1.1, 1.8, 2.9, 1.9, { seed: 11, ry: -0.3 }); S(-67.3, 5.0, -6, 1.9, 1.25, 5.2, { seed: 23, ry: 0.05, e: 3.2 }); S(-68.6, 6.3, -9.4, 1.8, 1.5, 2.6, { seed: 31 }); S(-68.8, 6.5, -2.6, 1.9, 1.6, 2.7, { seed: 37 }); S(-64, 0.7, -13.6, 1.4, 1.5, 1.7, { seed: 43 }); S(-63.8, 0.7, 1.4, 1.5, 1.4, 1.6, { seed: 47 }); S(-62.4, 0.5, -11.8, 0.7, 0.55, 0.8, { seed: 51 }); S(-61.9, 0.6, 0.2, 0.8, 0.6, 0.7, { seed: 53 }); W.take(-68, -6, 8);
  /* kapniki: stalaktiti, stalagmiti in stebri */
  const cone = (x, y, z, l, r, up) => limb(W.b, dripM, up ? [[x, y - 0.2, z], [x + 0.02, y + l * 0.45, z], [x, y + l, z]] : [[x, y + 0.35, z], [x + 0.02, y - l * 0.45, z - 0.02], [x, y - l, z]], [r, r * 0.52, r * 0.1], ["#a08c70", "#b39c7c", "#8f7f6a"][R() * 3 | 0], l > 0.8 ? 9 : 6, 3, (a, t) => 1 + Math.sin(a * 3 + t * 9) * 0.07 + Math.sin(t * 30) * 0.05);
  for (let i = 0; i < (LITE ? 90 : 260); i++) { const u = R() * 28 + 2.5, v = cvc(Math.min(u, CE)), x = CX - u, z = v + (R() * 2 - 1) * cw(u) * 0.86; if (caveIn(x, z) > 0.88) continue; const y = caveTop(x, z), big = R(), l = (big > 0.86 ? 1.1 + R() * 1.3 : 0.2 + R() * 0.7) * (u < 14 ? 0.55 : 1); if (y - l < FL + 2.3) continue; cone(x, y, z, l, 0.05 + l * 0.1, false); }
  const post = (x, z, r) => W.solid(x - r, FL - 1, z - r, x + r, FL + 3, z + r, { cx: x, cz: z, cr: r, see: true });
  for (const [x, z, l, r] of [[-84.6, -9.4, 1.7, 0.42], [-85.6, -10.1, 1.0, 0.3], [-85.2, 0.6, 1.5, 0.38], [-86.3, 1.2, 0.8, 0.26], [-90, 1.4, 1.9, 0.44], [-91.2, 1.6, 1.1, 0.3], [-96.6, -7.6, 1.6, 0.4], [-96.9, -6.4, 0.9, 0.26], [-93, -10.2, 1.2, 0.32], [-79.6, -6.6, 0.55, 0.16], [-82.4, -8.8, 0.7, 0.2]]) { if (caveIn(x, z) > 0.9) continue; cone(x, FL, z, l, r, true); cone(x, caveTop(x, z), z, l * 0.8, r * 0.7, false); post(x, z, r * 0.8); }
  /* mogočen steber */
  for (const [x, z] of [[-88.4, -10.6], [-95.8, -0.8]]) { const y = caveTop(x, z); limb(W.b, dripM, [[x, FL - 0.3, z], [x, FL + 1.2, z], [x + 0.06, lerp(FL, y, 0.55), z], [x, y - 0.9, z], [x, y + 0.5, z]], [0.75, 0.42, 0.3, 0.42, 0.85], "#b09a7c", 14, 5, (a, t) => 1 + Math.sin(a * 5 + t * 6) * 0.08 + Math.sin(t * 46) * 0.03); post(x, z, 0.5); }
  /* kamni ob jezercu in na dnu */
  for (let i = 0; i < 26; i++) { const a = i * 2.4, d = POOL[2] + 0.35 + (i % 4) * 0.2, x = POOL[0] + Math.cos(a) * d, z = POOL[1] + Math.sin(a) * d, s = 0.12 + R() * 0.2; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.75) continue; W.stone(x, W.H(x, z) + s * 0.2, z, s * 1.3, s * 0.8, s, { c: "#6f6454", noAO: 1, solid: false }); }
  for (const [dx, dz, s] of [[-1.7, 1.1, 0.42], [-2.1, 0.45, 0.32], [-1.25, 1.6, 0.3], [1.3, -1.5, 0.26], [0.4, 1.9, 0.2]]) { const x = POOL[0] + dx, z = POOL[1] + dz; W.stone(x, W.H(x, z) + s * 0.3, z, s * 1.2, s * 0.8, s, { c: "#7d7060", noAO: 1, solid: false }); }
  /* svetilke: topla sveča ob poti, modrikast sij nad jezercem */
  for (const [u, dz] of [[5.5, -2.05], [15, 2.9]]) { const x = CX - u, z = cvc(u) + dz; W.b.box(M.wood, x, FL + 0.72, z, 0.09, 1.5, 0.09, "#5c4630"); W.b.box(M.metal || M.matte, x, FL + 1.68, z, 0.24, 0.05, 0.24, "#33302c"); W.b.box(M.metal || M.matte, x, FL + 1.98, z, 0.26, 0.05, 0.26, "#33302c"); W.b.box(M.glow, x, FL + 1.83, z, 0.15, 0.22, 0.15, "#ffc870"); post(x, z, 0.12); W.lamps.push({ p: V(x, FL + 2.1, z + (dz > 0 ? -0.5 : 0.5)), c: "#ffc88a", i: 0.62 }); }
  W.lamps.push({ p: V(POOL[0] - 0.5, FL + 3.4, POOL[1]), c: "#a8e2ee", i: 1.5 });
  U.cave.value.set(POOL[0], POOL[1], 12, 1);
}

/* slap: curki drsijo po steni, spodaj pršec */
function fall(W, x) {
  let z0 = -40; while (z0 > -62 && W.H(x, z0) < 18) z0 -= 0.2; const top = W.H(x, z0) + 0.25, pts = []; let z = z0 - 2.4; pts.push([W.H(x, z) + 0.12, z]); for (let i = 0; i <= 44; i++) { const y = lerp(top, WY - 0.2, (i / 44) ** 1.0), t = Math.sqrt(Math.max(0, top - y)); let zz = z0 + t * 0.42; while (W.H(x, zz) > y - 0.25 && zz < -30) zz += 0.1; zz = Math.max(zz, pts[pts.length - 1][1]); pts.push([y, zz]); }
  const P = [], UV = [], I = [], S = 14; let L = 0; pts.forEach(([y, zz], i) => { if (i) L += Math.hypot(y - pts[i - 1][0], zz - pts[i - 1][1]); const w = 2.1 + 1.5 * smooth(2, 18, L); for (let j = 0; j <= S; j++) { const s = j / S * 2 - 1; P.push(x + s * w + noise(L * 0.16, 3, 3) * 0.5, y + (1 - s * s) * 0.22, zz + (1 - s * s) * 0.5); UV.push(s, L); if (i && j) { const b = i * (S + 1) + j, a = b - S - 1; I.push(a - 1, b - 1, a, a, b - 1, b); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: wind, L: LIGHT, len: { value: L } }, vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: `uniform float t, len; uniform vec3 L; varying vec2 v; float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); } float nn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x), mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x), f.y); } void main(){ float y = v.y, x = v.x*(1.+y*.02); float n = nn(vec2(x*4.5+3., y*.42-t*2.6))*.45+nn(vec2(x*10.+9., y*.7-t*4.1))*.33+nn(vec2(x*22., y*1.3-t*5.6))*.22, e = 1.-abs(v.x), foam = smoothstep(len*.72, len, y), k = smoothstep(.0,.38, e+(n-.55)*.9); vec3 q = mix(vec3(.34,.62,.74), vec3(1.08), clamp(smoothstep(.36,.64,n)+foam*.5, 0., 1.)); gl_FragColor = vec4(q*L*1.3, k*(.72+.28*smoothstep(.3,.6,n))*smoothstep(0.,1.5,y));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); m.renderOrder = 4; W.root.add(m); return { z: pts[pts.length - 1][1], top, z0 };
}

/* planšarska koča: kamnit podstavek, brunaste stene, strma skodlasta streha, balkon z rožami */
const winM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, emissive: "#ffb050", emissiveIntensity: 0 });
function cabin(W, x, z, yaw) {
  const y = W.H(x, z), m = TM(x, y, z, 0, yaw, 0), B = W.b, keep = B.base; B.base = m; const wd = ["#8a6240", "#7d5838", "#956c48"], R = mulb(12), X = 3.3, Z = 2.7;
  B.box(M.matte, 0, 0.3, 0, X * 2 + 0.3, 1.3, Z * 2 + 0.3, "#a29c90"); for (let i = 0; i < 46; i++) { const e = i % 2 ? 1 : -1, l = i % 4 < 2; const px = l ? (R() * 2 - 1) * X : e * (X + 0.13), pz = l ? e * (Z + 0.13) : (R() * 2 - 1) * Z, s = 0.2 + R() * 0.16; B.sph(M.matte, px, 0.12 + R() * 0.68, pz, s, ["#b5aea0", "#948e84", "#c4bdae"][i % 3], l ? 1.2 : 0.35, 0.7, l ? 0.35 : 1.2); }
  /* brune */
  for (let i = 0; i < 9; i++) { const Y = 1.08 + i * 0.26, c = wd[i % 3]; for (const e of [-1, 1]) { B.add ? 0 : 0; limb(B, barkM, [[-X - 0.32, Y, e * Z], [0, Y, e * Z], [X + 0.32, Y, e * Z]], [0.145, 0.145], c, 9, 1); limb(B, barkM, [[e * X, Y + 0.13, -Z - 0.32], [e * X, Y + 0.13, 0], [e * X, Y + 0.13, Z + 0.32]], [0.145, 0.145], c, 9, 1); } } B.box(M.matte, 0, 2.2, 0, X * 2 - 0.1, 2.5, Z * 2 - 0.1, "#4a3524");
  /* čela pod slemenom: pokončne deske */
  for (const e of [-1, 1]) for (let i = 0; i < 18; i++) { const zz = -Z + (i + 0.5) * Z * 2 / 18, h = (1 - Math.abs(zz) / (Z + 0.25)) * 2.85; B.box(M.wood, e * (X - 0.02), 3.4 + h / 2, zz, 0.1, h, Z * 2 / 18 - 0.02, i % 2 ? "#a07a50" : "#8f6b44"); }
  /* streha: vrste skodel */
  const hw = Z + 0.95, rise = 3.35, sl = Math.atan2(rise, hw), L = Math.hypot(rise, hw), nR = 13, nC = LITE ? 14 : 26; for (const e of [-1, 1]) for (let r = 0; r < nR; r++) for (let i = 0; i < nC; i++) { const t = (r + 0.5) / nR, sx = (X * 2 + 1.8) / nC; B.box(M.wood, -X - 0.9 + (i + 0.5) * sx, 6.42 - t * rise + 0.06, e * t * hw, sx - 0.015, 0.05, L / nR * 1.35, ["#8d8478", "#7d7468", "#9a9082", "#6f675c", "#857a6a"][R() * 5 | 0], 0, e * (sl - 0.05)); } B.box(M.wood, 0, 6.5, 0, X * 2 + 1.9, 0.12, 0.26, "#6a6256");
  for (const e of [-1, 1]) for (const f of [-1, 1]) B.box(M.wood, e * (X + 0.86), 6.3 - rise / 2, f * hw / 2, 0.1, 0.2, L, "#6b4a2e", 0, f * sl);
  /* dimnik */ B.box(M.matte, 1.4, 6.2, -1.2, 0.72, 2.2, 0.72, "#b3ada0"); B.box(M.matte, 1.4, 7.36, -1.2, 0.92, 0.12, 0.92, "#8f897e");
  /* pročelje (+z): vrata, okna s polkni, balkonska korita */
  const win = (px, py, pz, r) => { const q = keepM(px, py, pz, r); B.box(M.wood, ...q(0, 0, 0), ...q.s(1.0, 1.05, 0.1), "#f0e8d6"); B.box(winM, ...q(0, 0, 0.05), ...q.s(0.8, 0.85, 0.06), "#5a7488"); B.box(M.wood, ...q(0, 0, 0.09), ...q.s(0.05, 0.85, 0.04), "#f0e8d6"); B.box(M.wood, ...q(0, 0, 0.09), ...q.s(0.8, 0.05, 0.04), "#f0e8d6"); for (const e of [-1, 1]) { B.box(M.wood, ...q(e * 0.74, 0, 0.06), ...q.s(0.44, 1.05, 0.06), "#3f7a48"); B.box(M.wood, ...q(e * 0.74, 0, 0.1), ...q.s(0.16, 0.16, 0.02), "#f0e8d6"); } B.box(M.wood, ...q(0, -0.68, 0.22), ...q.s(1.15, 0.2, 0.26), "#7a5636"); for (let i = 0; i < 16; i++) B.sph(M.matte, ...q(-0.52 + (i % 8) * 0.148, -0.52 + (i > 7 ? 0.1 : 0) + R() * 0.05, 0.22 + (R() - 0.5) * 0.18), 0.075, i % 3 ? (i % 2 ? "#e0362e" : "#f0607a") : "#3f8a3a"); };
  const keepM = (px, py, pz, r) => { const f = (a, b, c) => (r ? [px + c * r, py + b, pz - a * r] : [px + a, py + b, pz + c]); f.s = (a, b, c) => (r ? [c, b, a] : [a, b, c]); return f; };
  win(-2.05, 2.25, Z + 0.13, 0); win(2.05, 2.25, Z + 0.13, 0); win(X + 0.13, 2.25, -0.9, 1); win(X + 0.03, 4.35, 0, 1); win(-X - 0.13, 2.25, 0.6, -1);
  B.box(M.wood, 0, 1.98, Z + 0.12, 1.12, 2.16, 0.12, "#5a3d24"); for (let i = 0; i < 5; i++) B.box(M.wood, -0.38 + i * 0.19, 1.95, Z + 0.19, 0.175, 1.98, 0.05, i % 2 ? "#a5703e" : "#98652f"); B.sph(M.matte, 0.34, 1.95, Z + 0.25, 0.045, "#2a2622"); B.box(M.wood, 0, 2.5, Z + 0.215, 0.34, 0.06, 0.02, "#6a4424");
  for (const [d, h] of [[0.5, 0.78], [0.85, 0.52], [1.2, 0.26]]) B.box(M.matte, 0, h / 2, Z + d, 1.7, h, 0.4, "#aaa498");
  /* klop in drva */ B.box(M.wood, -2.1, 0.5, Z + 0.75, 1.7, 0.09, 0.42, "#a88458"); for (const e of [-0.65, 0.65]) B.box(M.wood, -2.1 + e, 0.24, Z + 0.75, 0.1, 0.5, 0.36, "#7a5a3a");
  for (let r = 0; r < 5; r++) for (let i = 0; i < 9 - r % 2; i++) B.cyl(M.matte, X + 0.62, 0.17 + r * 0.24, 1.0 + (i + (r % 2) * 0.5) * 0.25 - 0.1, 0.12, 0.12, 0.8, ["#cda673", "#b98f5e", "#d6b283"][(i + r) % 3], 8, 0, 0, Math.PI / 2);
  B.base = keep; const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)); W.solid(x - (X + 0.35) * c - (Z + 0.35) * s, y - 1, z - (X + 0.35) * s - (Z + 0.35) * c, x + (X + 0.35) * c + (Z + 0.35) * s, y + 5, z + (X + 0.35) * s + (Z + 0.35) * c); W.take(x, z, 6.5); W.clear(x, z, 5.4);
  const at = (a, b, d) => { const v = V(a, b, d).applyMatrix4(m); return [v.x, v.y, v.z]; }; W.lamps.push({ p: V(...at(0, 2.7, Z + 1.2)), c: "#ffb868", i: 0.5, night: 1 }); return { chim: at(1.4, 7.5, -1.2) };
}
/* kozolec: stebri, late s senom, ozka streha */
function hayrack(W, x, z, yaw) {
  const y = W.H(x, z), B = W.b, keep = B.base, R = mulb(33), c = Math.cos(yaw), s = Math.sin(yaw), n = 4, D = 2.5; B.base = TM(x, y, z, 0, yaw, 0);
  for (let i = 0; i <= n; i++) { const X = (i - n / 2) * D; B.box(M.wood, X, 2.1, 0, 0.24, 4.9, 0.24, "#8d7354"); W.solid(x + X * c - 0.16, y - 1, z - X * s - 0.16, x + X * c + 0.16, y + 4, z - X * s + 0.16, { see: true }); for (const e of [-1, 1]) B.box(M.wood, X, 4.35, e * 0.42, 0.1, 0.1, 1.15, "#7a6248", 0, e * 0.9); }
  for (let k = 0; k < 7; k++) { const Y = 0.75 + k * 0.5; limb(B, barkM, [[-n * D / 2 - 0.35, Y, 0.16], [0, Y, 0.16], [n * D / 2 + 0.35, Y, 0.16]], [0.05, 0.05], "#a58a66", 7, 2); if (k < 1 || k > 5) continue; for (let i = 0; i < n * 26; i++) { const X = (i / (n * 26) - 0.5) * n * D; if (Math.abs(((X / D + 9) % 1) - 0) < 0.06 || (k > 3 && X > 1.5)) continue; const l = 0.44 + R() * 0.18; for (const e of [-1, 1]) B.box(M.matte, X, Y - l / 2 + 0.08, 0.16 + e * (0.07 + R() * 0.05), 0.1, l, 0.05, ["#b9a659", "#a3984e", "#c8b468", "#93904a"][R() * 4 | 0], (R() - 0.5) * 0.5, e * -0.14, (R() - 0.5) * 0.3); } }
  for (const e of [-1, 1]) for (let r = 0; r < 4; r++) for (let i = 0; i < 24; i++) B.box(M.wood, -n * D / 2 - 0.7 + (i + 0.5) * (n * D + 1.4) / 24, 5.05 - (r + 0.5) * 0.2, e * (r + 0.5) * 0.29, (n * D + 1.4) / 24 - 0.015, 0.045, 0.44, ["#8a8072", "#7a7164", "#989080"][R() * 3 | 0], 0, e * 0.6);
  B.base = keep; W.take(x, z, 6); W.clear(x, z, 3);
}

export function build() {
  const at = (x, z, r, f = r) => ({ x, z, r, h: Math.max(hill(x, z), WY + 0.5), f, green: 1 }), sh = (p) => ({ x: p[0], z: p[1], r: 0.9, h: WY + 0.2, f: 2, green: 1 });
  const pads = [at(0, 70, 4, 9), at(-16, 78, 9.5, 9), at(-44, 38, 6.5, 8), at(-58, 56, 6, 7), at(-58, -6, 4, 7), at(-13, 41, 4, 7), at(38, 74, 4, 7), at(24, 46, 4, 7), at(-60, 28, 4, 7), at(66, 14, 6, 9), at(82, 32, 5, 9), at(64, -32, 6, 9), at(80, 58, 6, 9), at(-34, 51, 3.5, 7), at(54, -8, 4, 8), at(-57, -17, 3, 4), at(32, -30, 2, 8), at(-70, -62, 4, 8), at(-30, -28, 4.5, 6), at(90, -6, 4, 8), at(DR1[0] - 5, DR1[1] + 1, 3.4, 5), at(DR2[0] + 5, DR2[1], 3.4, 5), sh(DR1), sh(DR2)];
  const lim = (x, z) => Math.hypot(x, z) < LIM + noise(x * 0.05, z * 0.05, 2) * 3;
  const sp = { shade, farShade, farMore: triglav, paths: PATHS, tip: "#b4c878", rock: "#bcb9b0", moss: [0.16, 0.22, 0.06, 0.55], strata: 0.8, cu: 11, cuY: 150, water: { sh: [0.42, 0.72, 0.64], flow: 0, rip: 0.12, murk: 0.75, env: 0.7, op: 0.9, only: (x, z) => Math.hypot(x - 6, z + 8) < 48 || x < -80 } };
  const W = new Narava({ seed: 57, sp, sky: PAL.dan, pads, base, lim, minH: WY - 0.95, water: WY, waterC: "#12929c" }), G = (k, x, z, s, o) => W.put(k, x, z, s, o);
  for (const q of [[0, 70, 6], [-16, 78, 10], [-13, 41, 5], [38, 74, 5], [24, 46, 5], [-60, 28, 5], [66, 14, 8], [82, 32, 6], [64, -32, 8], [80, 58, 8], [-34, 51, 5], [54, -8, 5], [-57, -17, 4], [32, -30, 3.4], [-70, -62, 6], [-30, -28, 7], [90, -6, 6], [-58, -6, 6], [DR1[0] - 4, DR1[1], 6], [DR2[0] + 4, DR2[1], 6], [-44, 43, 5], [3, 40, 9], [96, 78, 16], [112, 100, 24], [92, 118, 22], [-10, 24, 7]]) W.clear(...q);

  cave(W); const F = fall(W, 12), K = cabin(W, -44, 37, 0.5); hayrack(W, -60, 57, 0.45);
  signpost(W, 3.6, 62.6, [[tr("JEZERO", "LAKE"), face(3.6, 62.6, 5, 25)], [tr("KOČA", "HUT"), face(3.6, 62.6, -44, 40)], [tr("SLAP", "FALLS"), face(3.6, 62.6, 40, 0)]]); signpost(W, -46.5, -8, [[tr("JAMA", "CAVE"), face(-46.5, -8, -66, -6)]]);
  /* ograja planine */
  for (const [a, b, c, d] of [[-37, 46, -28, 44.5], [-52.5, 34, -57, 40], [-37, 29.6, -30, 31.6]]) { const L = Math.hypot(c - a, d - b), n = Math.round(L / 2); let p = null; for (let i = 0; i <= n; i++) { const x = lerp(a, c, i / n), z = lerp(b, d, i / n), y = W.H(x, z); limb(W.b, barkM, [[x, y - 0.3, z], [x, y + 1.05, z]], [0.075, 0.06], "#9c8462", 7, 1); if (p) { for (const h of [0.45, 0.85]) limb(W.b, barkM, [[p[0], p[1] + h, p[2]], [(p[0] + x) / 2, (p[1] + y) / 2 + h - 0.03, (p[2] + z) / 2], [x, y + h, z]], [0.045, 0.045], "#b09870", 6, 2); W.solid(Math.min(p[0], x) - 0.05, Math.min(p[1], y), Math.min(p[2], z) - 0.05, Math.max(p[0], x) + 0.05, Math.max(p[1], y) + 1, Math.max(p[2], z) + 0.05, { see: true }); } p = [x, y, z]; } W.take((a + c) / 2, (b + d) / 2, 2); }

  /* ---- skale in police ---- */
  const rk = (x, z, y, a, b, d, o) => W.stone(x, W.H(x, z) + y, z, a, b, d, o);
  /* kozorogova stolpa */
  rk(66, -36, 0.7, 3.6, 2.5, 2.7, { flat: 0.6, seed: 61, np: 5 }); rk(69.6, -39, 1.4, 3, 4, 2.7, { seed: 62 }); rk(62, -39.4, 0.8, 2.4, 2.6, 2.2, { seed: 63 }); rk(61.4, -35.8, 0.2, 0.9, 0.7, 0.8, { seed: 64 });
  rk(84, 60, 0.6, 3.2, 2.2, 2.6, { flat: 0.6, seed: 71, np: 5 }); rk(87, 63, 0.8, 2.6, 2.8, 2.4, { seed: 72 }); rk(87.6, 57, 0.3, 1.6, 1.3, 1.5, { seed: 73 });
  /* orlovi skali */
  rk(-34, -33, 2.2, 3.2, 4.4, 2.8, { flat: 0.72, seed: 81, np: 6 }); rk(-37.4, -35.4, 1, 2.6, 2.6, 2.4, { seed: 82 }); rk(-30.6, -35.6, 0.8, 2, 2, 2.2, { seed: 83 }); rk(95, -9, 1.8, 3, 4, 2.7, { flat: 0.7, seed: 84, np: 6 }); rk(98, -6, 0.8, 2.2, 2.4, 2, { seed: 85 });
  /* gamsje skale */
  rk(72, 17, 0.6, 2.4, 2, 2, { seed: 91 }); rk(74, 13.6, 0.9, 1.9, 2.6, 1.8, { seed: 92 }); rk(61, 20.4, 0.1, 0.9, 0.7, 0.8, { seed: 93 }); rk(88, 33, 0.9, 2.6, 2.7, 2.2, { seed: 94 }); rk(86, 37, 0.4, 1.4, 1.3, 1.3, { seed: 95 });
  /* svizčevi brlogi */
  for (const [x, z, a] of [[-9.4, 37.6, 0.7], [41.4, 70.8, 0.7]]) { const y = W.H(x, z), nx = -Math.sin(a + Math.PI / 2), nz = -Math.cos(a + Math.PI / 2); W.stone(x, y + 0.1, z, 1.2, 0.95, 1.1, { seed: x * 5 + 400 }); W.stone(x + 1.3, y, z - 0.8, 0.7, 0.55, 0.6, { seed: x + 410 }); burrow(W, x, z, nx, nz, 0.27, 0.27, "#a08a66"); W.take(x, z, 2); }
  /* naravno skalno okno */
  { const x = -52, z = -58, y = W.H(x, z), a = 0.75, c = Math.cos(a), s = Math.sin(a), p = (u, v, w = 0) => [x + u * c + w * s, y + v, z - u * s + w * c], g = limb(null, null, [p(-5.6, -1.2), p(-5.2, 2.5, 0.2), p(-3.2, 6.2), p(0.2, 7.5, -0.2), p(3.4, 6), p(5, 2.6, 0.2), p(5.5, -1.2)], [2.2, 1.8, 1.45, 1.25, 1.4, 1.8, 2.3], "#fff", 18, 7, (q, t) => 1 + n3(Math.cos(q) * 1.3 + t * 9, Math.sin(q) * 1.3, 5) * 0.36), P = g.attributes.position.array; for (let i = 0; i < P.length; i += 3) { const e = n3(P[i] * 0.7, P[i + 1] * 0.7, P[i + 2] * 0.7) * 0.3; P[i] += e; P[i + 1] += e * 0.6; P[i + 2] -= e; } W.addRock(P, Array.from(g.index.array), {}, 4, x, z); for (const u of [-7.6, 7.4]) { const q = p(u, 0); W.stone(q[0], y + 0.4, q[2], 1.7, 1.7, 1.6, { seed: u + 130 }); } W.take(x, z, 8); }
  /* kamni ob slapu in jezeru, mokri kamni močeradov */
  for (const [x, z, s] of [[8.4, -40.6, 1.1], [16, -40.2, 1.3], [18.6, -37.4, 0.9], [5.8, -38, 0.9], [21.6, -36, 0.7]]) W.stone(x, Math.max(W.H(x, z), WY - 0.4) + s * 0.2, z, s * 1.2, s * 0.9, s);
  for (const [x, z] of [[-57, -17], [32, -30]]) { const y = W.H(x, z); W.stone(x + 1.5, y + 0.34, z - 1.3, 1.25, 0.32, 0.95, { seed: x + 500, e: 3.2, solid: false }); W.stone(x + 2.5, y + 0.05, z - 1.6, 0.4, 0.42, 0.7, { seed: x + 510 }); W.stone(x + 1.3, y + 0.05, z - 2.3, 1, 0.45, 0.4, { seed: x + 515 }); W.stone(x - 1.8, y + 0.05, z + 0.4, 0.5, 0.34, 0.42, { seed: x + 520 }); for (let i = 0; i < 6; i++) W.plant.push(["pra", x + Math.cos(i * 1.05 + 3.2) * 2.7, z + Math.sin(i * 1.05 + 3.2) * 2.6, 0.85]); W.take(x, z, 3.4); }
  for (let i = 0; i < 110; i++) { const a = i * 2.39996, [x, z] = edge(6, -8, a, W.r(-0.5, 1.4)), s = W.r(0.12, i % 6 ? 0.4 : 0.9); if ([DR1, DR2].some((q) => Math.hypot(q[0] - x, q[1] - z) < 4) || PATHS.some((q) => segDist(x, z, q) < 1 + s) || W.H(x, z) > 1.4) continue; W.stone(x, Math.max(W.H(x, z), WY - 0.25) + s * 0.12, z, s * 1.25, s * 0.75, s, { solid: s > 0.35 ? undefined : false }); }
  for (let i = 0; i < 190; i++) { const a = W.r(0, TAU), d = Math.sqrt(W.r(0.05, 1)) * (LIM + 12), x = Math.cos(a) * d, z = Math.sin(a) * d, near = d > LIM - 6, s = near ? W.r(0.9, 2.6) : i % 6 ? W.r(0.25, 0.8) : W.r(1, 2.1); if (cut(x, z) > 0 || (x < -64 && Math.abs(z + 6) < 15)) continue; if (W.free(x, z, s + 0.4)) { W.stone(x, W.H(x, z) + s * 0.08, z, s, s * W.r(0.7, 1.05), s * W.r(0.8, 1.2)); W.take(x, z, s + 0.2); } }
  /* bloki v steni razbijejo gladko pobočje */
  for (let i = 0; i < 64; i++) { const x = W.r(-34, 52), y0 = W.r(0.5, 16); if (Math.abs(x - 12) < 6) continue; let z = -40; while (z > -60 && W.H(x, z) < y0) z -= 0.3; const s = W.r(1.3, 2.9); W.stone(x, y0, z - s * 0.62, s * W.r(1.3, 2.4), s * W.r(0.6, 1.2), s, { ry: W.r(-0.3, 0.3), e: 3.6, noAO: 1 }); }

  /* ---- rastje ---- */
  const free = (x, z) => W.H(x, z) > 1 && cut(x, z) === 0 && Math.abs(cliffK(x, z) - 0.5) > 0.48 && !(x < -62 && x > -76 && Math.abs(z + 6) < 14);
  const grove = (x, z) => noise(x * 0.03, z * 0.03, 61) > 0.1;
  G("mac", -24, 66, 1.05, { r: 3 }); G("mac", 14, 60, 0.95, { r: 3 }); G("mac1", 17.6, 57, 0.9, { r: 2 }); G("mac", -54, 30, 1.1, { r: 3 }); G("sme1", -35, 31, 1, { r: 2.6 }); G("mac", 40, -14, 1, { r: 3 }); G("mac1", -29, 14, 1, { r: 2.5 });
  W.sow(["mac", "mac1", "sme1", "mac", "sme"], 120, { r1: LIM + 4, gap: 2.3, s: [0.7, 1.1], test: (x, z) => free(x, z) && grove(x, z) && z > -36 && Math.hypot(x, z) > 40, tries: 40 }); W.sow(["sme", "sme1", "mac", "sme1"], 300, { r0: LIM + 1, r1: 158, gap: 2.1, s: [0.7, 1.15], pw: 0, test: (x, z) => free(x, z) && noise(x * 0.025, z * 0.025, 62) > -0.12 && z > -100, tries: 16 }); W.sow(["sme2"], 70, { r1: LIM + 6, gap: 1, s: [0.5, 1.1], test: (x, z) => free(x, z) && grove(x, z) });
  const steep = (x, z) => free(x, z) && noise(x * 0.05, z * 0.05, 64) > 0.02 && Math.hypot(x, z) > 34; W.sow(["rus"], 150, { r1: LIM + 8, gap: 1.8, s: [0.6, 1.15], test: steep, tries: 24 }); W.sow(["rus"], 90, { r0: LIM, r1: LIM + 12, gap: 1.2, s: [0.9, 1.5], pw: 0, test: free }); W.sow(["sle"], 170, { r1: LIM + 2, gap: 0.8, s: [0.7, 1.25], test: (x, z) => free(x, z) && noise(x * 0.06, z * 0.06, 65) > 0.05, tries: 20 });
  for (let i = 0; i < 26; i++) { const x = W.r(-98, -71), z = W.r(-21, 10), y = hill(x, z); if (y < 9 || !cut(x, z)) continue; W.plant.push([i % 3 ? "sle" : "rus", x, z, W.r(0.6, 0.95), y]); }
  const mead = (x, z) => free(x, z) && pathK(x, z) < 0.15 && W.H(x, z) > 0.9 && Math.hypot(x + 16, z - 78) > 9.5; for (let i = 0; i < 175; i++) { const a = W.r(0, TAU), d = Math.sqrt(W.rand()) * LIM, x = Math.cos(a) * d, z = Math.sin(a) * d, y = W.H(x, z); if (!mead(x, z)) continue; const L = y > 9 ? ["enc", "pla", "vet", "enc", "zvo"] : ["mar", "enc", "zla", "det", "zvo", "vet", "mar"], k = L[i % L.length]; for (let j = 0; j < 13; j++) { const X = x + W.r(-2.8, 2.8), Z = z + W.r(-2.8, 2.8); if (mead(X, Z)) W.plant.push([k, X, Z, W.r(0.9, 1.4)]); } }
  W.sow(["peb"], 330, { r1: LIM, gap: 0, keep: false, s: [0.7, 1.5], pw: 0, test: (x, z) => pathK(x, z) > 0.4 || (W.H(x, z) < 0.6 && cut(x, z) === 0) });
  W.patch(68, 9.6, 2.4, { h: 0.5 }); W.patch(-58.6, 30.6, 2, { h: 0.5 }); W.patch(-31, 50, 1.8, { h: 0.48 }); W.patch(21, 48.6, 1.8, { h: 0.45 }); W.patch(-22, 52, 2.6, { h: 0.55 });
  W.finish();

  /* ---- domovi ---- */
  const T1 = { top: true }, ey = (x, z) => W.top(x, z), H = (x, z) => W.H(x, z), eagle = (x, z, tx, tz, f) => home(W, x, z, 5, { watch: [x + 0.9, z + 0.9, tx, tz, T1], groom: [x - 0.9, z + 0.5, tx, tz, T1], sleep: [x, z - 0.6, tx, tz, T1], fly: [x, z, tx, tz, { y: f.y, perch: true }] }, { fly: f });
  const pool = (dx, dz, up) => ({ x: POOL[0] + dx, z: POOL[1] + dz, y: up === undefined ? H(POOL[0] + dx, POOL[1] + dz) + 0.06 : WY - up });
  const homes = {
    svizec: [home(W, -13, 41, 4, { watch: [-13.4, 40.4, 0, 52], call: [-11.6, 42.2, -2, 56], play: [-14.6, 42.4, -6, 50], sleep: [-12, 39.4, -6, 50] }), home(W, 38, 74, 4, { watch: [37.6, 72.6, 26, 64], call: [36.6, 74.4, 24, 66], play: [38.4, 75.8, 26, 72], sleep: [39.2, 73, 30, 66] })],
    zajec: [home(W, 24, 46, 4, { eat: [24.6, 45.2, 14, 52], jump: [22.8, 47, 12, 50], groom: [25.4, 47.6, 14, 56] }), home(W, -60, 28, 4, { eat: [-59, 27.4, -48, 26], jump: [-61, 26.6, -50, 20], groom: [-58.6, 29.4, -48, 30] })],
    krokar: [home(W, -34, 51, 4, { call: [-33.4, 52.2, -22, 56], play: [-35.2, 50.6, -24, 56], sleep: [-36, 52.4, -26, 60], fly: [-26, 46, -26, 36, { y: H(-34, 51) + 7, perch: true }] }, { fly: { x: -34, y: H(-34, 51) + 7, z: 46, R: 8 } }), home(W, 54, -8, 4, { call: [53, -8.6, 42, -2], play: [54.6, -6.8, 44, 4], sleep: [55.6, -9, 44, -4], fly: [62, -8, 62, -18, { y: H(54, -8) + 7, perch: true }] }, { fly: { x: 54, y: H(54, -8) + 7, z: -8, R: 8 } })],
    gams: [home(W, 66, 14, 6, { graze: [66.4, 13, 54, 20], jump: [64, 15, 56, 22], care: [67.4, 16.4, 56, 24], sleep: [68, 10, 56, 14] }), home(W, 82, 32, 5, { graze: [81, 31, 70, 36], jump: [80.6, 33.6, 70, 40], care: [83.4, 34, 72, 42], sleep: [84, 30.4, 72, 32] })],
    kozorog: [home(W, 64, -32, 6, { watch: [65.6, -35.4, 54, -22, T1], graze: [62, -30.4, 52, -22], bask: [65.4, -30, 54, -20], sleep: [60.4, -32.6, 50, -24] }), home(W, 80, 58, 6, { watch: [83.6, 60.2, 70, 56, T1], graze: [78, 57, 66, 56], bask: [79.4, 60.4, 68, 60], sleep: [80.6, 55, 68, 54] })],
    orel: [eagle(-34, -33, -20, -10, { x: 4, y: 20, z: 0, R: 27 }), eagle(95, -9, 78, 0, { x: 78, y: H(80, 4) + 14, z: 4, R: 17 })],
    mocerad: [home(W, -57, -17, 3, { walk: [-57.6, -16.4, -52, -10], eat: [-56.2, -15.8, -50, -10], hide: [-55.7, -17.9, -52, -8] }), home(W, 32, -30, 2.4, { walk: [31.4, -29.4, 26, -20], eat: [32.6, -28.6, 28, -20], hide: [33.3, -30.9, 30, -20] })],
    volk: [home(W, DR1[0] - 5, DR1[1] + 1, 5, { drink: [...DR1, 6, -2], call: [DR1[0] - 4.4, DR1[1] + 3, -10, 20], play: [DR1[0] - 5.4, DR1[1] - 0.4, -12, 16], sleep: [DR1[0] - 7.2, DR1[1] + 2, -14, 18] }), home(W, DR2[0] + 5, DR2[1], 5, { drink: [...DR2, 6, -2], call: [DR2[0] + 4.4, DR2[1] + 2, 28, 20], play: [DR2[0] + 5.6, DR2[1] - 1, 30, 14], sleep: [DR2[0] + 7, DR2[1] + 1.4, 30, 18] })],
    ribica: [{ x: POOL[0], y: WY - 0.4, z: POOL[1], r: 2.4, sea: true, acts: { swim: { ...pool(0.6, 0.2, 0.42), yaw: -1.2 }, sleep: { ...pool(0.7, 1.1), yaw: -0.7 }, hide: { ...pool(-1.05, 0.72), yaw: -1.4 } }, swim: { x: POOL[0] + 0.2, y: WY - 0.42, z: POOL[1] - 0.1, R: 1.5 } }],
  };
  const y = H, help = { krokarmreza: { x: 40, y: y(40, 38), z: 38 }, svizcek: { x: 34, z: 56, baby: { x: 34, y: y(34, 56), z: 56 }, mum: { x: -6, y: y(-6, 46), z: 46 } } };

  /* ---- drobni detajli ---- */
  const bf = butterflies(W, [[3, 40, 9], [-10, 62, 9], [24, 46, 6], [66, 14, 7], [-50, 48, 8], [80, 58, 6], [-60, 28, 6]], LITE ? 8 : 26, ["#f2f0e4", "#f2c22e", "#e8772e", "#5f93e8", "#ffffff"]), fl = motes(W, LITE ? 40 : 150, { col: [2.2, 2.7, 0.7], size: 0.1, blink: 1, y0: 0.3, y1: 1.8, R: 30, mv: 1.6 }), pol = motes(W, LITE ? 50 : 170, { col: [1, 0.95, 0.75], size: 0.012, lit: 1, y0: 0.3, y1: 4, R: 16, mv: 1.4, dr: 0.35 });
  const sp1 = []; for (let i = 0; i < 26; i++) { const a = i * 2.4; sp1.push([12 + Math.cos(a) * 2.2, WY + 0.4, F.z + 0.8 + Math.sin(a) * 1.4, 3.4, Math.cos(a) * 0.35, 0.75, 0.55, 4.5, 0.55]); } for (let i = 0; i < 8; i++) sp1.push([12, lerp(5, 17, i / 8), F.z + 0.2, 3, 0.1, -0.8, 0.4, 5, 0.22]); mist(W, sp1, { grow: 1 });
  const [cx, cy, cz] = K.chim, sm = []; for (let i = 0; i < 12; i++) sm.push([cx, cy, cz, 1.7, 0.4, 0.75, -0.12, 8, 0.5]); const smoke = mist(W, sm, { grow: 1, c: "#e4e4ea" });
  const ml = []; for (let i = 0; i < 34; i++) { const a = i * 2.4, d = 4 + (i % 7) * 3.2; ml.push([6 + Math.cos(a) * d, WY + 0.7, -4 + Math.sin(a) * d, 10, 0.12, 0.01, 0.06, 32, 0.45]); } const lm = mist(W, ml, { flat: 1 }); let mk = 0;
  /* odsevi vode na stropu jame in kapljice: tiho modro valovanje */
  let ni = 0; const v0 = W.view.bind(W); W.view = (i, cam, focus, other) => { U.cave.value.w = 1;
    const u = CX - cam.position.x, k = u > -2 && u < 34 && cut(cam.position.x, cam.position.z) > 0.3 && cam.position.y < Math.max(caveTop(cam.position.x, cam.position.z), FL) + 1.5 ? smooth(-1, 8, u) : 0; hemi.intensity = W.hemiI * lerp(1, 0.62, k); rockM.envMapIntensity = landM.envMapIntensity = dripM.envMapIntensity = lerp(1, 0.35, k);
    for (const l of W.lamps) if (l.night) l.i = (l.i0 ?? 0.5) * ni; v0(i, cam, focus, other);
  };
  const d0 = W.dispose.bind(W); W.dispose = () => { rockM.envMapIntensity = landM.envMapIntensity = dripM.envMapIntensity = 1; winM.emissiveIntensity = 0; d0(); };
  const tick = (dt, t, env) => {
    const n = env && env.k !== undefined ? env.k : W.sky.stars ? 1 : 0, rk = (env && env.rk) || 0, ph = env && env.phase, dusk = ph === "vecer" ? 0.6 : ph === "jutro" ? 0.25 : 0; ni = Math.max(n, dusk); winM.emissiveIntensity = ni * 2.2; mk += ((ph === "jutro" ? 1 : ph === "noc" ? 0.35 : 0.02) - mk) * Math.min(1, dt * 0.5);
    bf.tick(t, n < 0.4 && rk < 0.4); fl.op.value = n * 0.8 * (1 - rk * 0.7); fl.m.visible = n > 0.02; pol.op.value = (1 - n) * (1 - rk); pol.m.visible = n < 0.98; lm.op.value = mk * 0.6 + rk * 0.15; lm.m.visible = lm.op.value > 0.02; smoke.op.value = 0.8; W.wet((env && env.wet) || 0);
  };
  return { W, spawn: { x: 0, z: 70, yaw: 0 }, spawn2: { x: 2.4, z: 71, yaw: 0 }, camp: { x: -16, z: 78, yaw: face(-16, 78, 0, 66) }, size: 240, pal: PAL, homes, tracks: tracks(W, [["svizec", [-1, 58], [-6, 50], [-12, 43]], ["zajec", [8, 54], [16, 50], [23, 47]], ["volk", [-16, 27], [-22, 14], [DR1[0] - 5, DR1[1] + 4]], ["gams", [44, 16], [54, 15], [63, 14.4]], ["kozorog", [45, -14], [53, -23], [61, -30]]]), help, limit: LIM, under: false, wetMats: [], tick,
    spots: [{ id: "jezero", x: 4, z: 28 }, { id: "slap", x: 24, z: -38 }, { id: "koca", x: -40, z: 43 }, { id: "kozolec", x: -56, z: 53 }, { id: "jama", x: -60, z: -6 }, { id: "jezerce", x: -86.4, z: -4.6 }, { id: "okno", x: -48, z: -54 }, { id: "razgled", x: 78, z: 58 }] };
}
