/* ===========================================================
   ANDREJEV DNEVNIK ŽIVALI — zveri: medved, lisica, volk, ris,
   tiger in črni panter z mladiči. Tu sta tudi orodji repro
   (nova razmerja iz obstoječega modela) in acting (drže vrste).
   =========================================================== */
import { THREE, Skin, TAU, lerp, clamp, smooth, damp, V3, C, mix, n3, rng, furMat, eyes, frame, isLeg, set, template, make, catSkin, COAT, ACTS, POSE, pulse, poseAdd as add, poseFoot as foot } from "./kit.js";
import { animate } from "../levcek/animals.js";
const { sin, cos, max, min, abs, hypot, sqrt, PI, floor } = Math;

/* ---------- razmerja: vsaka kost dobi svoje merilo (število ali [x,y,z]), koža se prelije za njo ----------
   K: { ime kosti (brez R/L): merilo }, o: { eye: povečava oči, y: dvig, col(a, b, m, p0, i), pos(p, p0, m), info, mat } */
const rtc = new Map();
export function repro(key, T, K, o = {}) {
  let r = rtc.get(key); if (r) return r;
  const bs = T.bs, sc = bs.map((b) => { let s = K[b.n]; if (s === undefined && /[RL]$/.test(b.n)) s = K[b.n.slice(0, -1)]; s ??= 1; return Array.isArray(s) ? s : [s, s, s]; }), np = []; bs.forEach((b, i) => { if (b.p < 0) { np.push([b.x, b.y, b.z]); return; } const p = bs[b.p], s = sc[b.p], n = np[b.p]; np.push([n[0] + s[0] * (b.x - p.x), n[1] + s[1] * (b.y - p.y), n[2] + s[2] * (b.z - p.z)]); });
  for (const n of ["lidR", "lidL"]) if (T.bi[n] !== undefined) sc[T.bi[n]] = sc[T.bi.head];   // veka raste z očesom
  const ek = o.eye || 1, li = ["lidR", "lidL"].map((n) => T.bi[n]).filter((i) => i !== undefined), at = (b, v) => { const q = bs[b], s = sc[b], n = np[b]; return [n[0] + s[0] * (v[0] - q.x), n[1] + s[1] * (v[1] - q.y), n[2] + s[2] * (v[2] - q.z)]; }; let y0 = 1e9;
  const go = (g0) => {
    const g = g0.clone(), P = g.attributes.position, N = g.attributes.normal, I = g.attributes.skinIndex, W = g.attributes.skinWeight, A = g.attributes.color, Bc = g.attributes.cb, M = g.attributes.mt, v = [0, 0, 0];
    for (let i = 0; i < P.count; i++) { v[0] = P.getX(i); v[1] = P.getY(i); v[2] = P.getZ(i); let x = 0, y = 0, z = 0, a = 0, b = 0, c = 0; for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k); if (!w) continue; const j = I.getComponent(i, k), q = at(j, v), s = sc[j]; x += q[0] * w; y += q[1] * w; z += q[2] * w; a += N.getX(i) / s[0] * w; b += N.getY(i) / s[1] * w; c += N.getZ(i) / s[2] * w; }
      for (const l of li) { const b0 = bs[l], d = hypot(v[0] - b0.x, v[1] - b0.y, v[2] - b0.z); if (I.getX(i) === l || (M.getY(i) >= 1 && d < (o.er || 0.05))) { const n = np[l], h = sc[l], u = (h[0] + h[1] + h[2]) / 3 * ek; x = n[0] + (v[0] - b0.x) * u; y = n[1] + (v[1] - b0.y) * u; z = n[2] + (v[2] - b0.z) * u; } }
      const p = [x, y, z]; if (o.pos) o.pos(p, v, [M.getX(i), M.getY(i), M.getZ(i), M.getW(i)], i); const l = hypot(a, b, c) || 1; P.setXYZ(i, ...p); N.setXYZ(i, a / l, b / l, c / l); if (g0 === T.geo) y0 = min(y0, p[1]);
      if (o.col) { const e = [A.getX(i), A.getY(i), A.getZ(i)], f = [Bc.getX(i), Bc.getY(i), Bc.getZ(i)], m = [M.getX(i), M.getY(i), M.getZ(i), M.getW(i)]; o.col(e, f, m, v, [N.getX(i), N.getY(i), N.getZ(i)]); A.setXYZ(i, ...e); Bc.setXYZ(i, ...f); M.setXYZW(i, ...m); } } return g; };
  const geo = go(T.geo), geoL = go(T.geoL), dy = o.y ?? -y0; for (const g of [geo, geoL]) { g.translate(0, dy, 0); g.computeBoundingSphere(); }
  const nb = bs.map((b, i) => ({ n: b.n, p: b.p, x: np[i][0], y: np[i][1] + (b.p < 0 ? 0 : dy), z: np[i][2] })), sph = geo.boundingSphere.clone(); sph.radius *= 1.35; const mo = at(T.info.trunk ? T.bi["k" + T.info.trunk] : T.bi.head, T.info.mouth); mo[1] += dy;
  r = { geo, geoL, mat: o.mat ? furMat(o.mat) : T.mat, bs: nb, inv: nb.map((b) => new THREE.Matrix4().makeTranslation(-b.x, -b.y, -b.z)), sph, bi: T.bi, info: { ...T.info, mouth: mo, ...o.info }, eyes: T.eyes }; rtc.set(key, r); return r;
}

/* ---------- drže vrste: poses zamenja skupne drže samo med animacijo te živali; after(m, s, dt, A, w) popravi kosti ---------- */
const BASE = { ...POSE }, SLOW = { sit: 3.2, lie: 3, sleep: 3, bask: 3 }; let cur = null;   // cur = stanje trenutne živali za drže
export { BASE };
export const now = () => cur;
export function acting(T, poses = {}, after, slow = {}) {
  if (T.info.acting) return T; const base = T.info.anim || null, I = T.info = { ...T.info, acting: true }, rate = { ...SLOW, ...slow };
  for (const k in poses) { if (!ACTS.includes(k)) ACTS.push(k); if (!POSE[k]) POSE[k] = () => {}; }
  I.anim = function self(m, s, dt) {
    const u = m.userData, old = {}, act = s.act || "", w = u.sw || (u.sw = {}); dt = min(dt, 0.1); cur = { m, u, s, A: u.A };
    /* mirnejši prehodi: teža drže gre po naši krivulji, ne po hitri iz lova */
    if (act && w[act] === undefined) w[act] = 0; for (const k in w) { const on = k === act; w[k] = damp(w[k], on ? 1 : 0, rate[k] || 5, dt); if (!on && w[k] < 0.004) { delete w[k]; if (u.A && u.A.w) u.A.w[k] = 0; continue; } if (u.A && u.A.w && !base) { const r = on ? (k === "sit" || k === "lie" || k === "sleep" ? 6 : 16) : 13, e = 1 - Math.exp(-r * dt); u.A.w[k] = on ? (w[k] - e) / (1 - e) || 1e-6 : max(w[k] / (1 - e), 1e-6); } }
    for (const k in poses) { old[k] = POSE[k]; POSE[k] = poses[k]; } I.anim = base; try { animate(m, s, dt); if (after) after(m, s, dt, u.A, (k) => w[k] || 0); } finally { I.anim = self; Object.assign(POSE, old); cur = null; }
  }; return T;
}
/* prameni od m0 naprej se senčijo kot koža pod njimi, da se zlijejo s kožuhom */
const soft = (S, m0, n, k = 0.8) => { const N = S.o.n, P = S.o.p, G = S.G0; for (let j = m0 / 4; j < S.o.m.length / 4; j++) { S.weights(P[j * 3], P[j * 3 + 1], P[j * 3 + 2], 0, G)[0].forEach(([b, w], i) => { S.o.si[j * 4 + i] = b; S.o.sw[j * 4 + i] = w; }); S.o.m[j * 4 + 2] = 0.45; const a = [n.x, n.y, n.z].map((v, i) => lerp(N[j * 3 + i], v, k)), l = hypot(...a) || 1; for (let i = 0; i < 3; i++) N[j * 3 + i] = a[i] / l; } };
/* pramen kožuha po ploskvi: src(R, t) → [od, smer] žarka, dir(q, R) smer dlake */
export function shag(S, R, n, src, dir, len, w, lift, k = 0.22) {
  for (let i = 0; i < n; i++) { const [O, D] = src(R, i / n), q = S.hit(O, D); if (S.earAt(q)) continue; const c0 = S.sample(q), c1 = [...c0], v = (R() - 0.4) * 0.3; mix(c0, "#000000", k * 0.5); mix(c1, v > 0 ? "#ffffff" : "#000000", k * abs(v) * 1.6); for (let j = 0; j < 3; j++) { c0[j] *= S.dim || 0.88; c1[j] *= S.dim || 0.88; } const m0 = S.o.m.length, nq = S.nrm(q); S.lay(q, dir(q, R).normalize(), len * (0.7 + R() * 0.6), w * (0.8 + R() * 0.45), c0, c1, { lift: lift * (0.3 + R() * 0.8), flat: 0.38, n: 3 }); soft(S, m0, nq); }
}
/* redkejša mreža za vrste, ki jih gradi skupna mačka */
const coarse = (q, f) => () => { Skin.prototype.q = q; try { return f(); } finally { delete Skin.prototype.q; } };
/* koža nad petnim sklepom ne sme slediti stopalu, sicer se pri ležanju na kolenu naredi jeziček */
export function knees(T) {
  if (T.knees) return T; T.knees = 1; const L = []; for (const f of ["f", "h"]) for (const s of ["R", "L"]) { const [b, c, d] = ["B", "C", "D"].map((k) => T.bi[f + k + s]); if (d === undefined) return T; const lo = T.bs[c].y, hi = T.bs[b].y; L.push({ b, c, d, y0: lerp(lo, hi, 0.22), y1: lerp(lo, hi, 0.5) }); }
  for (const g of [T.geo, T.geoL]) { const P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight; for (let i = 0; i < I.count; i++) { const y = P.getY(i); for (const l of L) { if (y < l.y0) continue; const q = smooth(l.y0, l.y1, y); let kb = -1, mv = 0; for (let k = 0; k < 4; k++) { const j = I.getComponent(i, k), w = W.getComponent(i, k); if (j === l.b && w > 0) kb = k; } for (let k = 0; k < 4; k++) { const j = I.getComponent(i, k), w = W.getComponent(i, k); if ((j === l.c || j === l.d) && w > 0) { if (kb < 0) { I.setComponent(i, k, l.b); kb = k; continue; } if (k !== kb) { W.setComponent(i, k, w * (1 - q)); mv += w * q; } } } if (mv) W.setComponent(i, kb, W.getComponent(i, kb) + mv); } } I.needsUpdate = W.needsUpdate = true; }
  return T;
}
/* zaprt gobec skrije podočnike */
const fangs = (p, v, m, H = 1) => { if (abs(m[1] - 0.75) < 0.01) { p[1] += max(0, 0.745 - v[1]) * 1.1; p[2] += 0.006; } };
export { coarse };
const sph = (rx, ry, rz) => new THREE.SphereGeometry(1, rx, ry || 10), ell = (p, r, e = [0, 0, 0]) => new THREE.Matrix4().compose(V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...e)), V3(...r));

/* ===========================================================
   MEDVED
   =========================================================== */
function bearSkin() {
  const hy = 0.93, hz = -0.93, h = (x, y, z) => [x, hy + y, hz + z], G = { top: "#6b4527", side: "#5c391f", low: "#4a2c18", leg: "#38210f", face: "#8a6038", muz: "#a9825a", dark: "#1a100a" };
  const D = { k: 1.35, pel: [0.78, 0.5], sp1: [0.83, 0.12], chest: [0.8, -0.3], nk: [[0.86, -0.56]], head: [0.92, -0.8], hc: [hy, hz], jaw: h(0, -0.06, -0.02).slice(1), jawE: h(0, -0.12, -0.32).slice(1), ear: h(0.115, 0.115, 0.05), earE: h(0.17, 0.24, 0.05), tail: [[0.82, 0.76], [0.77, 0.84], [0.71, 0.87]], tng: h(0, -0.07, -0.1).slice(1),
    sh: [0.18, 0.72, -0.4], elb: [0.2, 0.45, -0.27], wr: [0.185, 0.15, -0.35], fp: [0.185, 0.055, -0.4], hip: [0.17, 0.72, 0.5], kn: [0.21, 0.42, 0.34], hk: [0.185, 0.13, 0.58], hp: [0.185, 0.052, 0.47], rf: [0.18, 0.14, 0.108, 0.085], rh: [0.22, 0.165, 0.102, 0.085], cf: 0.102, ch: 0.095, hw: 0.07, nw: 0.12 };
  const S = frame(D); S.later = []; S.q = 1.28; S.dim = 0.84;
  S.el("body", [0, 0.71, -0.33], [0.285, 0.33, 0.33], 0.1).rc("body", [0, 0.73, -0.22], [0, 0.68, 0.34], 0.335, 0.34, 0.14, { sx: 0.95 }).el("body", [0, 0.74, 0.5], [0.285, 0.31, 0.31], 0.14).el("body", [0, 0.98, -0.36], [0.17, 0.13, 0.24], 0.16).rc("body", [0, 0.84, -0.5], [0, 0.915, -0.84], 0.27, 0.2, 0.14, { sx: 0.95 });
  S.el("fl", [0.18, 0.68, -0.38], [0.125, 0.24, 0.17], 0.12).el("hl", [0.17, 0.62, 0.47], [0.145, 0.25, 0.22], 0.14, { rot: [0.3, 0, 0] });
  S.el("head", h(0, 0.012, 0), [0.17, 0.155, 0.175], 0.07).el("head", h(0.085, -0.04, -0.015), [0.085, 0.09, 0.115], 0.07).el("head", h(0, 0.06, -0.09), [0.11, 0.075, 0.09], 0.06).rc("head", h(0, -0.03, -0.13), h(0, -0.05, -0.285), 0.088, 0.06, 0.05).el("head", h(0.03, -0.07, -0.27), [0.042, 0.04, 0.05], 0.03).el("head", h(0.06, 0.06, -0.13), [0.04, 0.022, 0.035], 0.035, { rot: [0.3, 0, 0.2] });
  S.rc("head", h(0, -0.115, -0.11), h(0, -0.125, -0.29), 0.038, 0.036, 0.014, { sub: 1 }); const cav = S.P[S.P.length - 1].f;
  S.rc("jaw", h(0, -0.09, -0.05), h(0, -0.1, -0.245), 0.068, 0.041, 0.02, { g: 1 }).rc("jaw", h(0, -0.045, -0.05), h(0, -0.055, -0.4), 0.034, 0.036, 0.012, { g: 1, sub: 1 }).rc("tng", h(0, -0.082, -0.04), h(0, -0.086, -0.24), 0.03, 0.026, 0.01, { g: 2, sx: 1.2 });
  S.el("ear", h(0.142, 0.16, 0.045), [0.062, 0.066, 0.034], 0.035, { rot: [0, -0.35, -0.4], sig: 0.018 }).el("ear", h(0.146, 0.168, 0.012), [0.04, 0.044, 0.026], 0.012, { rot: [0, -0.35, -0.4], sub: 1 });
  S.rc("tail", [0, 0.8, 0.74], [0, 0.74, 0.85], 0.07, 0.05, 0.06);
  for (const [c, p, l] of [["fl", D.fp, 0.075], ["hl", D.hp, 0.09]]) { S.el(c, [p[0], 0.05, p[2] - 0.01], [0.092, 0.052, l + 0.02], 0.05); for (const i of [-2, -1, 0, 1, 2]) S.el(c, [p[0] + i * 0.034, 0.038, p[2] - l - 0.035 + abs(i) * 0.012], [0.021, 0.036, 0.036], 0.012); }
  const ec = eyes(S, h(0.066, 0.034, -0.145), [0.46, 0.08, -0.88], 0.0245, 0.5, { c: "#7a4a20", c2: "#2a1408", pu: 0.52, w: "#4a3020", lid: "#4d2f19", rim: "#120a06" });
  S.paint = (p, x, y, z, nx, ny, nz, c, cw) => {
    const ax = abs(x), leg = isLeg(cw), w1 = n3(x * 6, y * 6, z * 6), w2 = n3(x * 20, y * 20, z * 20), Y = y - hy, Z = z - hz, hd = c === "head" || c.startsWith("ear"); p.lg = leg; set(p, G.side); p.b = C(G.dark);
    if (p.g === 2) { set(p, "#d9707c"); p.fu = 0; p.gl = 0.4; return; } if (p.g === 1) { set(p, G.muz); mix(p.a, G.side, smooth(-0.16, -0.05, Z)); const k = smooth(0.25, 0.7, ny); mix(p.a, "#6a2a30", k); p.fu = 1 - k; return; }
    mix(p.a, G.top, smooth(0.7, 0.98, y + w1 * 0.06) * 0.9); mix(p.a, "#8d6540", smooth(0.85, 1.08, y + w1 * 0.05) * smooth(0.3, -0.2, z) * 0.75); mix(p.a, G.low, smooth(0, -0.8, ny) * 0.8); if (leg > 0.3) mix(p.a, G.leg, smooth(0.62, 0.28, y + w1 * 0.05) * leg);
    if (hd) { mix(p.a, G.face, smooth(-0.02, 0.12, Y + w1 * 0.03) * 0.35 + 0.3); const mu = smooth(-0.13, -0.19, Z); mix(p.a, G.muz, mu * 0.85); mix(p.a, "#7a5230", mu * smooth(0.035, 0.012, ax) * smooth(-0.04, 0.0, Y) * 0.5); mix(p.a, G.dark, smooth(0.05, 0.03, hypot(ax - ec.x, y - ec.y, z - ec.z)) * 0.75);
      const k = Z < -0.05 ? smooth(0.008, 0.003, abs(cav(x, y, z))) * smooth(-0.05, -0.07, Y) : 0; mix(p.a, "#3a1618", k); p.fu = 1 - k; if (c.startsWith("ear")) { mix(p.a, G.top, 0.6); mix(p.a, "#c49a70", smooth(0.1, 0.6, -nz) * 0.65); } mix(p.a, G.dark, smooth(0.004, 0.0015, ax) * smooth(-0.075, -0.085, Y) * smooth(-0.29, -0.31, Z) * 0.7); }
    mix(p.a, w2 > 0 ? "#c09468" : "#140a04", abs(w2) * 0.13); p.f = -1;
  };
  S.mesh([-0.27, 0.58, -1.32, 0.27, 1.24, -0.77], [0.0175, 0.0175, 0.019]); S.mesh([-0.42, 0.12, -0.8, 0.42, 1.18, 0.96], [0.037, 0.037, 0.039]); S.mesh([-0.34, -0.006, -0.6, 0.34, 0.15, -0.22], [0.0175, 0.017, 0.0185]); S.mesh([-0.34, -0.006, 0.28, 0.34, 0.15, 0.72], [0.0175, 0.017, 0.0185]); S.mesh([-0.11, 0.75, -1.26, 0.11, 0.91, -0.9], 0.0165, 1); S.mesh([-0.05, 0.8, -1.22, 0.05, 0.89, -0.95], 0.016, 2);
  S.later.forEach((f) => f()); const R = rng(21);
  /* kosmata dlaka: grba, vrat, boki, trebuh, lica, zadnjica, noge */
  shag(S, R, 70, (R) => [[(R() - 0.5) * 0.36, 1.6, lerp(-0.75, 0.7, R())], [0, -1, 0]], (q, R) => V3((R() - 0.5) * 0.5 + q.x, -0.1, 1), 0.17, 0.021, 0.022);
  for (const s of [1, -1]) { shag(S, R, 60, (R) => [[s * 0.8, lerp(0.5, 1.0, R()), lerp(-0.72, 0.72, R())], [-s, 0, 0]], (q, R) => V3(s * 0.05, -0.75, 0.6 + R() * 0.3), 0.16, 0.021, 0.014); shag(S, R, 24, (R) => [[s * 0.8, lerp(0.38, 0.55, R()), lerp(-0.25, 0.4, R())], [-s, 0, 0]], () => V3(-s * 0.15, -1, 0.35), 0.14, 0.02, 0.016);
    shag(S, R, 22, (R) => [h(s * 0.6, lerp(0.05, -0.11, R()), lerp(-0.05, 0.12, R())), [-s, 0, 0]], (q, R) => V3(s * 0.15, -0.55, 0.8), 0.09, 0.015, 0.016); shag(S, R, 10, (R) => [[s * 0.8, lerp(0.2, 0.55, R()), -0.38 + R() * 0.14], [-s, 0, 0]], () => V3(0, -1, 0.35), 0.11, 0.018, 0.012); shag(S, R, 10, (R) => [[s * 0.8, lerp(0.2, 0.55, R()), 0.4 + R() * 0.16], [-s, 0, 0]], () => V3(0, -1, 0.4), 0.11, 0.018, 0.012); }
  shag(S, R, 20, (R) => [[(R() - 0.5) * 0.4, lerp(0.5, 0.95, R()), 1.5], [0, 0, -1]], () => V3(0, -1, 0.3), 0.14, 0.021, 0.018); shag(S, R, 16, (R) => [[(R() - 0.5) * 0.24, lerp(0.5, 0.75, R()), -1.4], [0, 0, 1]], () => V3(0, -1, 0.1), 0.12, 0.024, 0.02);
  S.add(sph(20, 12), ell(h(0, -0.026, -0.332), [0.04, 0.029, 0.022], [-0.25, 0, 0]), "head", "#0e0908", { gl: 0.65 }); for (const s of [1, -1]) S.add(sph(8, 6), ell(h(s * 0.018, -0.032, -0.351), [0.0085, 0.006, 0.004], [0, 0, s * 0.5]), "head", "#000000", { gl: 0.2 });
  for (const s of [1, -1]) { for (const [x, y, z, l, r, b, u] of [[0.03, -0.08, -0.272, 0.03, 0.008, "head", 1], [0.026, -0.094, -0.255, 0.026, 0.007, "jaw", -1]]) S.tube([V3(...h(s * x, y, z)), V3(...h(s * x, y - u * l * 0.5, z - 0.004)), V3(...h(s * x, y - u * l, z + 0.004))], (t) => r * (1 - t * 0.9), "#f3e6c8", b, { n: 4, seg: 7, gl: 0.7 });
    for (const [c, p, l, cl] of [["f", D.fp, 0.075, 0.05], ["h", D.hp, 0.09, 0.03]]) for (const i of [-2, -1, 0, 1, 2]) { const q = V3(s * (p[0] + i * 0.034), 0.046, p[2] - l - 0.062 + abs(i) * 0.012); S.tube([q, q.clone().add(V3(0, -0.006, -cl * 0.6)), q.clone().add(V3(0, -0.036, -cl))], (t) => 0.0085 * (1 - t * 0.85), "#cdb592", c + "D" + (s > 0 ? "R" : "L"), { n: 4, seg: 6, gl: 0.45 }); } }
  Object.assign(S.info, { mouth: h(0, -0.1, -0.31), k: "hyena", gait: { trot: 2.6, gallop: 8, S: 0.92, lift: 0.85, fl: 0.7, spine: 0.6, nk: 0.8 }, ghd: -0.72, jw: 0.5, ear: 0.7, ts: 0.2, tw: 0.6, tf: -9, ly: -0.52, lp: -0.02, lw: 0.2 }); return S;
}

/* ===========================================================
   LISICA IN VOLK: skupno pasje ogrodje, vsak s svojimi merami
   =========================================================== */
const DOG = {
  lisica: { H: 1.06, ml: 0.104, mw: 0.9, er: 1.08, eb: 1.08, ex: 0, leg: 0.86, bd: 0.9, top: "#c2521a", side: "#de7228", low: "#f7efe2", face: "#fbf5ea", dark: "#191110", ear: "#1c1312", eye: "#e0a02c", eye2: "#6e3608", nose: "#0d0908",
    tail: [[0.665, 0.37], [0.61, 0.46], [0.52, 0.56], [0.42, 0.67], [0.34, 0.8], [0.31, 0.95], [0.33, 1.1]], tr: [0.042, 0.058, 0.078, 0.092, 0.095, 0.078, 0.022] },
  volk: { H: 1.3, ml: 0.108, mw: 1.28, er: 0.72, eb: 1.2, ex: 0.006, leg: 1.05, bd: 1.04, top: "#5d564d", side: "#978b7a", low: "#ddd3c2", face: "#efe8da", dark: "#1c1917", ear: "#5a4c3e", eye: "#bd8630", eye2: "#6a4210", nose: "#0d0b0a",
    tail: [[0.665, 0.37], [0.6, 0.445], [0.51, 0.49], [0.41, 0.515], [0.31, 0.53], [0.22, 0.55]], tr: [0.042, 0.05, 0.06, 0.064, 0.054, 0.018] },
};
function dogSkin(id) {
  const Q = DOG[id], fox = id === "lisica", H = Q.H, HY = fox ? 0.86 : 0.875, HZ = -0.53, h = (x, y, z) => [x * H, HY + y * H, HZ + z * H], h2 = (y, z) => h(0, y, z).slice(1), lg = Q.leg, bd = Q.bd, ml = Q.ml, mw = Q.mw, eb = Q.eb;
  const D = { pel: [0.63, 0.28], sp1: [0.645, 0.05], chest: [0.635, -0.18], nk: [[0.71, -0.32]], head: [HY - 0.035, -0.46], hc: [HY, HZ], jaw: h2(-0.04, -0.02), jawE: h2(-0.08, -0.09 - ml), ear: h(0.045, 0.055, 0.02), earE: h(0.075, 0.2, 0.02), tail: Q.tail, tng: h2(-0.045, -0.06), tw: 0.045,
    sh: [0.078, 0.575, -0.255], elb: [0.086, 0.39, -0.175], wr: [0.078, 0.12, -0.21], fp: [0.078, 0.034, -0.24], hip: [0.07, 0.575, 0.27], kn: [0.095, 0.39, 0.165], hk: [0.08, 0.195, 0.345], hp: [0.08, 0.034, 0.29], rf: [0.06, 0.041, 0.029, 0.027].map((v) => v * lg), rh: [0.08, 0.055, 0.0275, 0.027].map((v) => v * lg), cf: 0.027 * lg, ch: 0.026 * lg, hw: 0.05, nw: 0.08 };
  const S = frame(D); S.later = []; S.q = 1.28;
  S.el("body", [0, 0.59, -0.19], [0.112 * bd, 0.16 * bd, 0.17], 0.05).rc("body", [0, 0.605, -0.14], [0, 0.625, 0.17], 0.146 * bd, 0.112 * bd, 0.08, { sx: 0.86 }).el("body", [0, 0.61, 0.27], [0.1 * bd, 0.118 * bd, 0.14], 0.08).rc("body", [0, 0.665, -0.28], [0, HY - 0.03, -0.46], fox ? 0.115 : 0.16, fox ? 0.08 : 0.118, 0.08, { sx: 0.92 });
  S.el("fl", [0.076, 0.55, -0.22], [0.05 * lg, 0.12, 0.085], 0.07).el("hl", [0.074, 0.525, 0.265], [0.06 * lg, 0.135, 0.11], 0.07, { rot: [0.35, 0, 0] });
  S.el("head", h(0, 0, 0), [0.081, 0.073, 0.088], 0.03).el("head", h(0, 0.03, -0.035), [0.06, 0.044, 0.055], 0.03).el("head", h(0.045, -0.026, -0.006), [0.045, 0.047, 0.062], 0.035).rc("head", h(0, -0.012, -0.062), h(0, -0.034, -0.07 - ml), 0.045 * mw, 0.0255 * mw, 0.032).el("head", h(0.0135 * mw, -0.041, -0.055 - ml), [0.021 * mw, 0.019, 0.03], 0.016).el("head", h(0.036, 0.031, -0.062), [0.026, 0.012, 0.022], 0.018, { rot: [0.35, 0, 0.25] });
  S.rc("head", h(0, -0.066, -0.05), h(0, -0.071, -0.08 - ml), 0.021 * mw ** 0.5, 0.0185 * mw ** 0.5, 0.007, { sub: 1 }); const cav = S.P[S.P.length - 1].f;
  S.rc("jaw", h(0, -0.052, -0.035), h(0, -0.0605, -0.052 - ml), 0.032 * mw, 0.0165 * mw, 0.01, { g: 1 }).rc("jaw", h(0, -0.022, -0.04), h(0, -0.032, -0.14 - ml), 0.02, 0.02, 0.006, { g: 1, sub: 1 }).rc("tng", h(0, -0.047, -0.05), h(0, -0.0515, -0.045 - ml), 0.0145 * mw, 0.012 * mw, 0.006, { g: 2, sx: 1.2 });
  const e = Q.er, xr = Q.ex; S.rc("ear", h(0.05 + xr, 0.062, 0.018), h(0.066 + xr, 0.062 + 0.1 * e, 0.018), 0.036 * eb, 0.008, 0.02, { sig: 0.012 }).rc("ear", h(0.053 + xr, 0.066, -0.016), h(0.067 + xr, 0.06 + 0.093 * e, -0.002), 0.026 * eb, 0.006, 0.007, { sub: 1 });
  const tp = Q.tail; for (let i = 0; i < tp.length - 1; i++) S.rc("tail", [0, ...tp[i]], [0, ...tp[i + 1]], Q.tr[i], Q.tr[i + 1], i ? 0.02 : 0.05, { sig: 0.03 });
  for (const [c, p] of [["fl", D.fp], ["hl", D.hp]]) { S.el(c, [p[0], 0.032, p[2] - 0.01], [0.038 * lg, 0.032, 0.05], 0.022); for (const i of [-1.5, -0.5, 0.5, 1.5]) S.el(c, [p[0] + i * 0.0175 * lg, 0.023, p[2] - (abs(i) > 1 ? 0.047 : 0.061)], [0.0112 * lg, 0.0225, 0.0225], 0.006); }
  const ec = eyes(S, h(0.036, 0.0145, -0.066), [0.52, 0.08, -0.85], (fox ? 0.0185 : 0.0165) * H, 0.45, { c: Q.eye, c2: Q.eye2, pu: 0.5, w: "#6a4c2c", lid: fox ? "#c8662a" : "#7d7264", rim: "#0e0807" });
  S.paint = (p, x, y, z, nx, ny, nz, c, cw) => {
    const ax = abs(x), leg = isLeg(cw), w1 = n3(x * 10, y * 10, z * 10), w2 = n3(x * 30, y * 30, z * 30), X = ax / H, Y = (y - HY) / H, Z = (z - HZ) / H, hd = c === "head" || c.startsWith("ear"), mz = smooth(-0.07, -0.1, Z), up = Y - lerp(-0.012, -0.032, clamp((-Z - 0.06) / (ml + 0.01), 0, 1)); p.lg = leg; set(p, Q.side); p.b = C(Q.dark);
    if (p.g === 2) { set(p, "#dd6f7d"); p.fu = 0; p.gl = 0.4; return; } if (p.g === 1) { set(p, Q.face); const k = smooth(0.25, 0.7, ny); mix(p.a, "#5e2229", k); mix(p.a, "#1c1210", smooth(0.2, -0.1, abs(ny)) * 0.4); p.fu = 1 - k; return; }
    mix(p.a, Q.top, smooth(0.6, 0.73, y + w1 * 0.03) * 0.9); if (!hd && c !== "tail") mix(p.a, Q.low, smooth(0.15, -0.6, ny + w1 * 0.15) * (1 - leg));
    if (c === "body" && z < -0.16 && !hd) mix(p.a, Q.low, smooth(0.15, -0.45, nz * 0.75 + ny * 0.6 + w1 * 0.12) * smooth(-0.14, -0.24, z));
    if (fox) { if (leg > 0.3) { mix(p.a, Q.dark, smooth(0.36, 0.25, y + w1 * 0.03) * 0.96); mix(p.a, Q.low, smooth(0.2, 0.8, -nx * Math.sign(x)) * smooth(0.36, 0.44, y) * 0.8); } if (c === "tail") { mix(p.a, Q.top, 0.4); mix(p.a, "#5a2a14", smooth(0.62, 0.8, z + w1 * 0.05) * 0.4); mix(p.a, "#fffaf0", smooth(0.93, 0.955, z + w1 * 0.015)); } }
    else { const sd = smooth(0.59, 0.71, y + w1 * 0.05 + 0.03 * smooth(0.1, -0.2, z)); if (!hd) { mix(p.a, "#2e2a27", sd * (0.35 + 0.5 * smooth(-0.2, 0.5, w2)) * (1 - smooth(0.2, 0.35, z) * 0.4)); mix(p.a, "#b39a78", smooth(0.62, 0.5, y) * smooth(0.45, 0.6, y + 0.1) * 0.4 * (1 - leg)); } if (leg > 0.3) { mix(p.a, "#cdbb9e", smooth(0.48, 0.3, y) * 0.8); mix(p.a, Q.low, smooth(0.2, 0.8, -nx * Math.sign(x)) * 0.7); } if (c === "tail") { mix(p.a, Q.top, 0.45 * smooth(0.0, 0.5, ny * 0.4 + nz)); mix(p.a, Q.dark, smooth(0.33, 0.26, y + w1 * 0.02) * 0.95); } }
    if (hd) {
      set(p, Q.side); mix(p.a, Q.top, smooth(0.01, 0.06, Y) * (fox ? 0.5 : 0.75)); if (!fox) mix(p.a, "#3a3430", smooth(0.02, 0.06, Y + w1 * 0.01) * 0.35);
      const ck = smooth(0.004, -0.008, up + (fox ? 0.002 : -0.002) + w2 * 0.003 - smooth(0.05, 0.09, X) * (fox ? 0.012 : 0.03)); mix(p.a, Q.face, ck * smooth(0.055, 0.02, Z)); mix(p.a, Q.face, smooth(0.0185, 0.012, hypot(X - 0.03, (Y - 0.041) * 1.35)) * smooth(-0.03, -0.05, Z) * (fox ? 0.25 : 0.7));
      mix(p.a, Q.dark, smooth(0.0045, 0.002, abs(up + 0.0 - 0.006 + (X - 0.02) * 0.25)) * mz * smooth(0.014, 0.02, X) * (fox ? 0.55 : 0.15)); const de = hypot(ax - ec.x, y - ec.y, z - ec.z) / H; mix(p.a, Q.dark, smooth(0.0245, 0.0195, de)); mix(p.a, Q.dark, smooth(0.005, 0.002, abs(Y - 0.006 + (X - 0.026) * 1.1 + 0.004)) * smooth(0.03, 0.022, X) * smooth(0.012, 0.018, X) * mz * 0.0);
      const k = Z < -0.02 ? smooth(0.005 * H, 0.002 * H, abs(cav(x, y, z))) * smooth(-0.035, -0.045, Y) : 0; mix(p.a, "#2a1214", k); p.fu = 1 - k;
      if (c.startsWith("ear")) { set(p, Q.side); mix(p.a, Q.ear, smooth(-0.1, 0.35, nz) * smooth(0.07, 0.1, Y) * (fox ? 1 : 0.7)); mix(p.a, fox ? "#f3e6d4" : "#d9c8ae", smooth(0.2, 0.55, -nz) * smooth(0.06, 0.08, Y) * 0.9); mix(p.a, Q.dark, smooth(0.135 * e, 0.155 * e, Y) * 0.8); } }
    mix(p.a, w1 > 0 ? "#ffffff" : "#1a0c04", abs(w1) * 0.07); p.f = -1;
  };
  const hx = 0.15 * H, zH = -0.44, ov = 0.014, ty = tp.map((q) => q[0]); S.mesh([-hx, HY - 0.13 * H, HZ - 0.24 * H, hx, HY + 0.24 * H, zH + ov * 0.6], fox ? 0.0102 : 0.0112); S.mesh([-0.2, 0.1, zH - ov * 1.2, 0.2, HY + 0.12, 0.425 + ov * 0.4], [0.0205, 0.0205, 0.0215]); S.mesh([-0.2, 0.5, HZ - 0.09, 0.2, HY - 0.13 * H + ov, zH - ov * 0.5], 0.0205);
  S.mesh([-0.14, -0.003, -0.34, 0.14, 0.125, -0.17], 0.0112); S.mesh([-0.14, -0.003, 0.2, 0.14, 0.125, 0.4], 0.0112); S.mesh([-0.11, min(...ty) - 0.11, 0.425 - ov, 0.11, 0.73, tp[tp.length - 1][1] + 0.05], fox ? 0.0185 : 0.0165); S.mesh([-0.06 * H, HY - 0.115 * H, HZ - 0.235 * H, 0.06 * H, HY - 0.02, HZ], 0.0098, 1); S.mesh([-0.03 * H, HY - 0.08 * H, HZ - 0.22 * H, 0.03 * H, HY - 0.025 * H, HZ - 0.02], 0.0095, 2);
  S.later.forEach((f) => f()); const R = rng(fox ? 31 : 32), F = fox ? 0.85 : 1.15;
  for (const s of [1, -1]) {
    shag(S, R, fox ? 26 : 34, (R) => [h(s * 0.4, lerp(0.02, -0.06, R()), lerp(-0.01, 0.075, R())), [-s, 0, 0]], () => V3(s * 0.35, -0.5, 0.85), 0.062 * F, 0.0105, 0.018 * F); shag(S, R, fox ? 20 : 34, (R) => [[s * 0.5, lerp(0.56, 0.8, R()), lerp(-0.42, -0.2, R())], [-s, 0, 0]], () => V3(s * 0.1, -0.7, 0.75), 0.08 * F, 0.0125, 0.014 * F);
    shag(S, R, 26, (R) => [[s * 0.5, lerp(0.48, 0.7, R()), lerp(-0.2, 0.36, R())], [-s, 0, 0]], () => V3(s * 0.05, -0.55, 0.85), 0.075 * F, 0.012, 0.009); shag(S, R, 10, (R) => [[s * 0.5, lerp(0.36, 0.5, R()), 0.28 + R() * 0.08], [-s, 0, 0]], () => V3(0, -0.8, 0.7), 0.06 * F, 0.011, 0.012);
    /* dlačice v uhlju */ for (let i = 0; i < 8; i++) { const u = i / 7, n = s > 0 ? "R" : "L"; S.lock(V3(...h(s * (0.03 + u * 0.03 + xr), 0.07 - u * 0.006, -0.012)), V3(s * (0.25 + R() * 0.4), 0.9, -0.1).normalize(), (0.03 + R() * 0.022) * H * e, 0.004, Q.low, Q.face, { nr: V3(0, 0.1, -1).normalize(), dr: 0, W: [[S.bi["ear" + n], 0.8], [S.bi.head, 0.2], [0, 0], [0, 0]] }); }
    for (let i = 0; i < 4; i++) { const q = S.hit(h(s * 0.2, -0.042 - (i % 2) * 0.008, -0.05 - ml + (i >> 1) * 0.02), [-s, 0, 0]); S.tube([q, q.clone().add(V3(s * 0.035, 0.002, 0.008)), q.clone().add(V3(s * 0.065, -0.012, 0.03))], (t) => 0.0007 * (1 - t * 0.7), "#6a5a4a", "head", { n: 4, seg: 3 }); }
    for (const [x, y, z, l, r, b, u] of [[0.0165 * mw, -0.047, -0.058 - ml, 0.017, 0.0036, "head", 1], [0.013 * mw, -0.056, -0.046 - ml, 0.014, 0.0032, "jaw", -1]]) S.tube([V3(...h(s * x, y, z)), V3(...h(s * x, y - u * l * 0.5, z - 0.002)), V3(...h(s * x, y - u * l, z + 0.002))], (t) => r * H * (1 - t * 0.92), "#fbf4e2", b, { n: 3, seg: 6, gl: 0.7 }); }
  shag(S, R, fox ? 24 : 44, (R) => [[(R() - 0.5) * 0.16, 1.4, lerp(fox ? -0.4 : -0.42, 0.34, R() ** (fox ? 1 : 1.5))], [0, -1, 0]], (q) => V3(q.x, -0.05, 1), 0.085 * F, 0.013, 0.014 * F); shag(S, R, fox ? 26 : 34, (R) => [[(R() - 0.5) * 0.12, lerp(0.52, 0.76, R()), -1.2], [0, 0, 1]], () => V3(0, -1, 0.15), 0.08 * F, 0.013, 0.014 * F); shag(S, R, 26, (R) => [[(R() - 0.5) * 0.12, 0.2, lerp(-0.2, 0.2, R())], [0, 1, 0]], () => V3(0, -0.3, 1), 0.07 * F, 0.012, 0.012 * F);
  { const cv = new THREE.CatmullRomCurve3(tp.map((q) => V3(0, ...q))), n = fox ? 110 : 64; for (let i = 0; i < n; i++) { const t = 0.12 + 0.86 * (1 - i / n), a = R() * TAU, T = cv.getTangent(t), u = V3(cos(a), 0, 0).add(V3(0, T.z, -T.y).multiplyScalar(sin(a))), q0 = cv.getPoint(t), m0 = S.o.m.length, q = S.hit(q0.clone().addScaledVector(u, 0.25).toArray(), u.clone().negate().toArray()), c0 = S.sample(q), c1 = [...c0]; mix(c0, "#000000", 0.1); mix(c1, "#ffffff", R() * 0.15); S.lay(q, T.clone().addScaledVector(u, 0.25).normalize(), (fox ? 0.11 : 0.09) * (0.7 + R() * 0.6), 0.0145, c0, c1, { lift: 0.018 * (0.5 + R()), flat: 0.42, n: 3 }); soft(S, m0, u, 0.7); } }
  S.add(sph(18, 12), ell(h(0, -0.024, -0.085 - ml), [0.0165 * mw ** 0.6 * H, 0.0135 * H, 0.0125 * H], [-0.25, 0, 0]), "head", Q.nose, { gl: 0.65 }); for (const s of [1, -1]) S.add(sph(8, 6), ell(h(s * 0.008, -0.0265, -0.095 - ml), [0.0035 * H, 0.0026 * H, 0.002 * H]), "head", "#000000", { gl: 0.2 });
  Object.assign(S.info, { mouth: h(0, -0.06, -0.085 - ml), k: "hyena", gait: { trot: 2.7, gallop: 8, S: 1.02, spine: 0.7, nk: 0.8 }, ghd: -0.72, jw: 0.55, ear: 0.9, ts: fox ? 0.8 : 1, tw: 1.1, tf: fox ? 0.095 : 0.06, ly: -0.7, lp: -0.03, lw: 0.13, lo: 1.0 }); return S;
}

/* ===========================================================
   VELIKE MAČKE: na skupni mački iz levčka, z odraslimi merami
   =========================================================== */
Object.assign(COAT, {
  dtiger: { top: "#cf5a12", side: "#e67a1e", low: "#fff2e0", face: "#fff8ee", dark: "#15100d", tip: "#15100d", ear: "#15100d", eye: "#e8b62a", eye2: "#7a5a08", nose: "#d9817a", stripe: 1.05, ruff: 1 },
  dtigrc: { top: "#dc6c1e", side: "#ee8a30", low: "#fff0dc", face: "#fff6ea", dark: "#1b110d", tip: "#1b110d", ear: "#1b110d", eye: "#7fc0dc", eye2: "#2a5a80", nose: "#e8938a", stripe: 0.95 },
  dpanter: { top: "#141218", side: "#1b181f", low: "#221e27", face: "#29242e", dark: "#060508", tip: "#09080b", ear: "#0d0b10", eye: "#ffd21e", eye2: "#8a6a04", nose: "#17131a", stripe: 0.0001 },
  dris: { top: "#a47a50", side: "#c49c70", low: "#f4ebdc", face: "#f5ecdd", dark: "#4a3222", tip: "#120c0a", ear: "#2a1f19", eye: "#d9b040", eye2: "#6a4a10", nose: "#b0705f", spot: "#120b07", ruff: 1 },
});
/* ris: čopki na uhljih in dolga dlaka ob licih */
function lynxSkin() {
  const S = catSkin("dris", 0.8), R = rng(44), eb = S.bone("earR"), hc = S.bone("head"), H = lerp(1.26, 0.93, 0.8), hy = lerp(0.872, 0.822, 0.8), hz = lerp(-0.535, -0.66, 0.8), h = (x, y, z) => V3(x * H, hy + y * H, hz + z * H);
  for (const s of [1, -1]) { const n = s > 0 ? "R" : "L", W = [[S.bi["ear" + n], 1], [0, 0], [0, 0], [0, 0]]; for (let i = 0; i < 9; i++) S.lock(h(s * (0.128 + (R() - 0.5) * 0.01), 0.178, 0.012 + (R() - 0.5) * 0.012), V3(s * (0.3 + (R() - 0.5) * 0.35), 1, 0.12 + (R() - 0.5) * 0.3).normalize(), 0.06 + R() * 0.022, 0.0085, "#0d0908", "#0d0908", { nr: V3(0, 0, -1), dr: -0.05, W });
    for (let i = 0; i < 46; i++) { const u = i / 46, q = S.hit(h(s * 0.4, lerp(-0.12, -0.02, u) , 0.0 + R() * 0.05).toArray(), [-s, 0, 0]), dk = false; if (!S.earAt(q)) S.lay(q, V3(s * 0.35, -0.9, 0.35).normalize(), (0.095 + R() * 0.05) * (1.1 - u * 0.5), 0.0115, dk ? "#2a1e18" : "#d8c4a4", dk ? "#120c0a" : "#fbf4e6", { lift: 0.018 + R() * 0.018, flat: 0.45 }); } }
  /* kratek čokat rep s črno konico */
  { const t = [1, 2, 3, 4, 5, 6].map((i) => S.bone("t" + i)); t.push(t[5].clone().multiplyScalar(2).sub(t[4])); const o = S.o, a0 = t[0].clone(), d = V3(0, -0.45, 0.9).normalize(), at = (u) => a0.clone().addScaledVector(d, u * 0.033), v = V3(), q = V3(), e = V3();
    for (let j = 0; j < o.p.length / 3; j++) { let w = 0; for (let k = 0; k < 4; k++) if (/^t\d$/.test(S.bones[o.si[j * 4 + k]].n)) w += o.sw[j * 4 + k]; if (!w) continue; v.fromArray(o.p, j * 3); let bd = 9, bu = 0; for (let i = 0; i < 6; i++) { e.copy(t[i + 1]).sub(t[i]); const u = clamp(q.copy(v).sub(t[i]).dot(e) / e.lengthSq(), i ? 0 : -1, i === 5 ? 1.6 : 1), dd = q.copy(t[i]).addScaledVector(e, u).distanceTo(v); if (dd < bd) { bd = dd; bu = i + u; } }
      const i = clamp(floor(bu), 0, 5), c = t[i].clone().lerp(t[i + 1], 0).addScaledVector(q.copy(t[i + 1]).sub(t[i]), bu - i), f = v.clone().sub(c).multiplyScalar(bu > 5 ? 1.0 : 1.45).add(at(bu)); v.lerp(f, smooth(0, 0.9, w)); v.toArray(o.p, j * 3); }
    for (let i = 1; i < 7; i++) { const b = S.bones[S.bi["t" + i]], p = at(i - 1); b.y = p.y; b.z = p.z; } }
  S.info.k = "cat"; return S;
}

/* ===========================================================
   DRŽE
   =========================================================== */
const { sit, lie, sleep, eat, watch, play } = BASE;
/* mačje umivanje: sedi, liže tačko in si z njo pogladi lice */
const wash = (q, t, I) => { sit(q, t, I); const c = (t * 0.16) % 1, r = pulse(c, 0.55, 0.65, 0.9, 1), l = sin(t * 7) * (1 - r), g = sin(t * 4.6) * r; add({ nk: -0.6 - 0.03 * l, hd: -0.2 + 0.07 * l - 0.1 * r, hyaw: -0.16 - 0.1 * r, hroll: 0.12 + 0.2 * r, jaw: (0.2 + 0.12 * l) * (1 - r), tng: (0.8 + 0.7 * l) * (1 - r), lid: 0.62 + 0.3 * r, ear: 0.1 + 0.25 * r }); foot(0, 0.7 + 0.16 * r + 0.04 * l + 0.09 * g, -0.46 - 0.02 * r + 0.03 * g, -1.75, -2.2, -0.1 + 0.12 * r); };
const watchSit = (q, t, I) => { sit(q, t, I); const l = sin(t * 0.45) + 0.3 * sin(t * 1.17); add({ nk: 0.08, hd: 0.02, hyaw: 0.7 * clamp(l * 1.4, -1, 1), ear: -0.6 + 0.2 * sin(t * 1.9), lid: -0.1 }); };
const catSleep = (q, t, I) => { lie(q, t, I); add({ roll: 0.1, gnd: 0.96, ghd: 0.68, hroll: -0.1, lid: 1.4, ear: 0.22, hyaw: 0.55, cyaw: 0.35, y: 0.012 * sin(t * 1.4), sp: 0.012 * sin(t * 1.4) }); foot(0, 0, -0.5, 0.95, 0, 0.02); foot(1, 0, -0.3, 0.95, 0, -0.1); };
const curl = (k) => (q, t, I) => { lie(q, t, I); add({ gnd: 0.9, ghd: 0.62, lid: 1.4, ear: 0.3, cyaw: 1.5 * k, hyaw: 2.1 * k, hroll: 0.25 * k, y: 0.012 * sin(t * 1.5), sp: 0.015 * sin(t * 1.5) }); };
/* zvit rep: ovije se okrog telesa do smrčka */
const wrapTail = (n, a0, a1, y) => { const d = around(a0, a1, n, y); return (m, s, dt, A, w) => { tailTo(m, d, w("sleep")); wag(m, w("play"), A); }; };

/* položi rep v želene smeri (v prostoru telesa): dirs = [[x,y,z] …] za vsak člen, e = teža */
const _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _p = new THREE.Quaternion(), _a = V3(), _b = V3();
export function tailTo(m, dirs, e) {
  if (e < 0.01) return; const { B, T } = m.userData; _p.copy(B.pel.quaternion);
  for (let i = 0; i < dirs.length; i++) { const b = T.bs[T.bi["t" + (i + 1)]], c = T.bi["t" + (i + 2)] !== undefined ? T.bs[T.bi["t" + (i + 2)]] : null, bone = B["t" + (i + 1)]; if (!bone) break; if (c) _a.set(0, c.y - b.y, c.z - b.z).normalize(); _q.setFromUnitVectors(_a, _b.set(...dirs[i]).normalize()); _r.copy(_p).invert().multiply(_q); bone.quaternion.slerp(_r, e); _p.copy(_q); }
}
const around = (a0, a1, n, y) => Array.from({ length: n }, (_, i) => { const a = lerp(a0, a1, i / (n - 1)); return [-sin(a), y[min(i, y.length - 1)], cos(a)]; });
export { catSleep, wash, watchSit, fangs };
export const lieTail = (acts, a0 = 0.15, a1 = 1.9) => { const d = around(a0, a1, 6, [-0.62, -0.4, -0.12, 0, 0, 0]); return (m, s, dt, A, w) => tailTo(m, d, min(1, acts.reduce((q, k) => q + w(k), 0))); };
const bearPose = {
  eat(q, t) { const c = sin(t * 8), g = sin(t * 0.9); add({ y: -0.04, gnd: 0.82, ghd: 0.16 + 0.06 * c + 0.1 * g, jaw: 0.25 + 0.22 * c, tng: 0.3 + 0.4 * c, hyaw: 0.35 * g, hroll: 0.15 * sin(t * 1.4), lid: 0.2, ear: 0.05 }); foot(0, 0, -0.14, 0, 0, 0.05); foot(1, 0, 0.06); },
  groom(q, t, I) { sit(q, t, I); const c = sin(t * 9); add({ nk: 0.12, hd: 0.12 + 0.03 * c, hroll: 0.32, hyaw: 0.25, lid: 0.75, jaw: 0.25, tng: 0.3, ear: 0.1 + 0.1 * c, roll: 0.025 * c, cyaw: 0.05 * c }); foot(0, 0.66 + 0.11 * c, -0.3 + 0.03 * c, -1.3, -1.9, -0.32); },
  sleep(q, t, I) { lie(q, t, I); add({ gnd: 0.97, ghd: 0.62, lid: 1.4, ear: 0.2, hyaw: 0.4, cyaw: 0.3, hroll: 0.1, y: 0.018 * sin(t * 1.2), sp: 0.015 * sin(t * 1.2) }); foot(0, 0, -0.35, 0.6, 0, 0.12); foot(1, 0, -0.3, 0.6, 0, -0.16); },
};
/* vabilo k igri: prsi pri tleh, zadek v zraku, potem poskok */
export const bow = (q, t) => { const c = (t * 0.32) % 1, b = pulse(c, 0.02, 0.14, 0.56, 0.64), j = pulse(c, 0.62, 0.7, 0.76, 0.86), j2 = pulse(c, 0.84, 0.9, 0.93, 1), h = j + j2, tp = b * max(0, sin(t * 11)); add({ y: -0.1 * b + 0.24 * h, z: 0.06 * b, pit: -0.52 * b + 0.16 * j - 0.1 * j2, sp: 0.06 * b, nk: 0.4 * b, hd: 0.16 * b, jaw: 0.42 * b + 0.3 * h, tng: 0.3 * b, hyaw: 0.35 * sin(t * 2.4) * b, hroll: 0.24 * sin(t * 2.9) * b, ear: 0.15 * h, tp: -0.7 * b - 0.3 * h, roll: 0.04 * sin(t * 6) * b }); foot(0, 0.08 * tp + 0.2 * h, -0.34 * b - 0.14 * j, 0.55 * b - 0.6 * h, -0.6 * h, 0.1 * b); foot(1, 0.16 * h, -0.4 * b - 0.1 * j, 0.55 * b - 0.6 * h, -0.6 * h, -0.1 * b); foot(2, 0.18 * h, 0.12 * h, -0.4 * h, -0.4 * h, 0.05 * b); foot(3, 0.2 * h, 0.16 * h, -0.4 * h, -0.4 * h, -0.05 * b); };
/* maha z repom, ko se igra */
export const wag = (m, w, A) => { if (w < 0.01) return; const B = m.userData.B; for (let i = 1; i < 7 && B["t" + i]; i++) B["t" + i].rotation.y += w * 0.2 * sin(A.t * 13 - i * 0.6); };
const howl = (q, t, I) => { sit(q, t, I); const c = (t * 0.16) % 1, o = pulse(c, 0.06, 0.2, 0.82, 0.96), v = sin(t * 23) * 0.012 * o; add({ nk: 0.42 * o + 0.05, hd: 0.72 * o + v, jaw: 0.42 * o + 0.1 * o * sin(t * 1.9), ear: 0.75 * o, lid: 0.8 * o, ch: 0.05 * o, pit: 0.04 * o }); };
const tigerPose = {
  sleep: catSleep, groom(q, t, I) { lie(q, t, I); const l = sin(t * 6.5), r = 0.5 + 0.5 * sin(t * 0.5); add({ nk: -0.34 + 0.03 * l, hd: -0.38 + 0.08 * l, hyaw: -0.12 + 0.1 * r, hroll: 0.14, jaw: 0.24 + 0.14 * l, tng: 0.9 + 0.7 * l, lid: 0.6, ear: 0.08 }); foot(0, 0.2 + 0.02 * l, -0.62, -0.5, -1.0, -0.12); foot(1, 0, -0.46, 0.95, 0, -0.05); },
};

/* ---------- vrste ---------- */
const FUR = { s: 2.4, n: 0.02, d: 0.85, rim: 0.7 };
const T = {
  medved: () => acting(knees(template("dn-medved", bearSkin, { ...FUR, s: 2, n: 0.026 })), bearPose),
  medvedek: () => { const t = T.medved(); return acting(repro("dn-medvedek", t, { head: [1.42, 1.44, 1.18], ear: 1.2, nk1: [1.1, 0.9, 0.85], chest: [0.98, 0.96, 0.84], sp1: [1, 0.97, 0.78], pel: [1, 0.98, 0.86], fA: [1.06, 0.85, 1.02], fB: [1.05, 0.88, 1.05], hA: [1.06, 0.88, 1.02], hB: [1.05, 0.88, 1.05] }, { eye: 1.15, er: 0.05, info: plain(t), col(a, b, m, p) { if (m[1] >= 1 || p[2] < -0.78) return; const k = smooth(0.07, 0.03, abs(p[2] + 0.62 - (p[1] - 0.7) * 0.25 + n3(p[0] * 9, p[1] * 9, p[2] * 9) * 0.02)) * smooth(0.5, 0.62, p[1]); mix(a, "#c9ac82", k * 0.5 * smooth(1.05, 0.8, p[1])); } }), bearPose); },
  lisica: () => acting(repro("dn-lisica", knees(template("dn-lisica0", () => dogSkin("lisica"), { s: 3.4, n: 0.016, d: 0.7, rim: 0.7 })), { fA: [1.05, 0.88, 1], fB: [1.1, 0.8, 1.05], hA: [1.05, 0.9, 1], hB: [1.05, 0.86, 1], hC: [1.05, 0.84, 1], sp1: [1.06, 1.06, 1], chest: [1.06, 1.05, 0.96], pel: [1.05, 1.04, 1], head: [1.08, 1.04, 1.02] }), { sleep: curl(1), play: bow }, wrapTail(6, 0.7, 3.1, [-0.35, -0.3, -0.1, 0, 0.02])),
  lisicka: () => { const t = T.lisica(); return acting(repro("dn-lisicka", t, { head: [1.55, 1.52, 1.2], ear: 0.9, nk1: [1.25, 0.7, 0.75], chest: [1.2, 1, 0.8], sp1: [1.2, 1, 0.72], pel: [1.15, 1, 0.8], fA: [1.3, 0.78, 1.2], fB: [1.35, 0.68, 1.2], fC: [1.25, 1, 1.2], fD: 1.2, hA: [1.25, 0.78, 1.1], hB: [1.3, 0.72, 1.05], hC: [1.35, 0.76, 1.2], hD: 1.25, t1: 0.75, t2: 0.7, t3: 0.65, t4: 0.62, t5: 0.6, t6: 0.6 }, { eye: 1.08, er: 0.04, pos: pup, info: { ...plain(t), tf: 0.07 }, col(a, b, m) { if (m[1] >= 1 && a[0] > a[2] * 2 && a[0] > 0.1) mix(a, "#4a3626", 0.72); if (m[1] < 0.3) mix(a, "#a0673a", 0.28); } }), { sleep: curl(1), play: bow }, wrapTail(6, 0.7, 3.1, [-0.35, -0.3, -0.1, 0, 0.02])); },
  volk: () => acting(knees(template("dn-volk", () => dogSkin("volk"), { s: 3, n: 0.02, d: 0.85, rim: 0.7 })), { sleep: curl(0.75), call: howl, play: bow }, wrapTail(5, 0.7, 2.6, [-0.5, -0.4, -0.15, 0, 0])),
  volcek: () => { const t = T.volk(); return acting(repro("dn-volcek", t, { head: [1.42, 1.42, 1.08], ear: 0.8, nk1: [1.15, 0.72, 0.76], chest: [1.16, 1, 0.8], sp1: [1.2, 1.02, 0.72], pel: [1.14, 1, 0.8], fA: [1.3, 0.78, 1.2], fB: [1.35, 0.68, 1.2], fC: [1.25, 1, 1.2], fD: 1.25, hA: [1.25, 0.78, 1.1], hB: [1.3, 0.72, 1.05], hC: [1.35, 0.76, 1.2], hD: 1.3, t1: 0.8, t2: 0.75, t3: 0.7, t4: 0.7, t5: 0.7 }, { eye: 1.12, er: 0.04, pos: pup, info: plain(t), col(a, b, m) { if (m[1] >= 1 && a[0] > a[2] * 2 && a[0] > 0.1) mix(a, "#3a4a58", 0.75); if (m[1] < 0.3) mix(a, "#6a5238", 0.36); } }), { sleep: curl(0.75), call: howl, play: bow }, wrapTail(5, 0.7, 2.6, [-0.5, -0.4, -0.15, 0, 0])); },
  ris: () => { const t = template("dn-ris0", coarse(1.3, lynxSkin), { s: 3.2, n: 0.016, rim: 0.7 }); return acting(repro("dn-ris", knees(t), { fA: [1.1, 1.1, 1.1], fB: [1.15, 1.1, 1.15], fC: [1.2, 1, 1.2], fD: 1.18, hA: [1.08, 1.14, 1.08], hB: [1.15, 1.12, 1.15], hC: [1.2, 1.05, 1.2], hD: 1.18, chest: [0.98, 1, 0.92], sp1: [0.98, 1, 0.88] }, { pos(p, v, m) { fangs(p, v, m); const y = (v[1] - 0.93) / 0.12; if (abs(v[0]) > 0.055 && y > 0 && v[2] > -0.68 && v[2] < -0.58 && m[1] < 0.3) { const x0 = Math.sign(p[0]) * 0.112, k = clamp(y, 0, 1); p[0] = x0 + (p[0] - x0) * (1 - 0.62 * k * k) + Math.sign(p[0]) * 0.012 * k; p[1] += 0.035 * k; } }, info: { ts: 0.7, tw: 0.8 } }), { watch: watchSit, groom: wash, sleep: catSleep }); },
  tiger: () => { const t = template("dn-tiger0", coarse(1.3, () => catSkin("dtiger", 0.95)), { s: 2.3, n: 0.014, rim: 0.6 }); return acting(repro("dn-tiger", knees(t), { head: [1.12, 1.1, 1.08], ear: 0.84, chest: [1.1, 1.06, 1.04], sp1: [1.06, 1.04, 1.06], pel: [1.06, 1.02, 1.02], fA: [1.16, 1, 1.12], fB: [1.18, 0.98, 1.14], fC: [1.18, 1, 1.12], fD: 1.14, hA: [1.08, 1, 1.05], hB: [1.12, 0.98, 1.08], hC: [1.14, 1, 1.1], hD: 1.12, t2: [1.2, 1.15, 1], t3: [1.25, 1.2, 1], t4: [1.25, 1.25, 1], t5: [1.25, 1.25, 1], t6: [1.25, 1.25, 1] }, { pos: fangs }), tigerPose, lieTail(["sleep", "groom"])); },
  tigrcek: () => acting(knees(template("dn-tigrcek", coarse(1.3, () => catSkin("dtigrc", 0)), { rim: 0.8 })), { sleep: catSleep, groom: wash }, lieTail(["sleep"])),
  panter: () => { const t = template("dn-panter0", coarse(1.3, () => catSkin("dpanter", 0.95)), { s: 2.8, n: 0.013, d: 0.5, rim: 1.3, rough: 0.55, env: 0.8 }); return acting(repro("dn-panter", knees(t), { head: [1.02, 1, 1.02], chest: [1.02, 1, 1], t1: [1.1, 1, 1.1], fA: [1.06, 1, 1.05], fB: [1.1, 1, 1.08], fD: 1.06 }, { pos: fangs, col(a, b, m, p, n) { if (m[1] >= 1 || m[2] < 0.05) return; if (max(...a) > 0.12 && p[1] > 0.88) { a[0] = a[1] = a[2] = 0.012; } for (let i = 0; i < 3; i++) a[i] *= [0.72, 0.62, 0.55][i]; const hd = p[2] < -0.52 && p[1] > 0.62; if (hd || p[1] < 0.12 || m[1] > 0.2) return; b[0] = b[1] = b[2] = 0; const g = 0.105, u = p[2], v = p[1] * 1.05 + (m[3] > 0.5 ? 0.35 : 0), i0 = floor(u / g), j0 = floor(v / g); let d = -1; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const A = i0 + i, B = j0 + j, r = rng(A * 131 + B * 977 + 5), x = (A + 0.5 + (r() - 0.5) * 0.45) * g, y = (B + 0.5 + (r() - 0.5) * 0.45) * g, e = hypot(u - x, v - y), an = Math.atan2(v - y, u - x); d = max(d, 0.0085 - abs(e - 0.033) - 0.007 * max(0, sin(an * 3 + r() * 6))); } m[0] = d; mix(a, "#322b30", 0.34); } }), { sleep: catSleep, watch: watchSit, groom: wash }, lieTail(["sleep"])); },
};
/* podatki za mladička brez že vgrajenih drž odraslega */
const pup = (p, v, m) => { if (v[1] > 0.7 && v[2] < -0.6) p[2] += (-0.6 - v[2]) * 0.42; if (abs(m[1] - 0.7) < 0.01) { p[0] *= 0.2; p[2] += 0.06; } };
const plain = (t) => ({ anim: undefined, acting: undefined, ear: t.info.ear });
export { plain };
const mk = (id, t, s, r, h, len, young) => make(id, t, s, { r: r * s, h: h * s, len: len * s, young: !!young });
const act = (id) => ACT[id]; const ACT = { medved: ["eat", "groom", "care", "sleep"], lisica: ["play", "dig", "sleep"], volk: ["call", "play", "sleep", "drink"], ris: ["watch", "groom", "sleep"], tiger: ["sleep", "groom", "drink", "care"], panter: ["sleep", "watch", "groom"] };
export const ANIMALS = {
  medved: { make: (o = {}) => (o.young ? mk("medved", T.medvedek(), 0.5, 0.4, 1.15, 1.8, 1) : mk("medved", T.medved(), 1.12, 0.45, 1.15, 2.1)), move: "walk", speed: 1.0, acts: act("medved") },
  lisica: { make: (o = {}) => (o.young ? mk("lisica", T.lisicka(), 0.38, 0.28, 0.95, 1.35, 1) : mk("lisica", T.lisica(), 0.66, 0.28, 1.05, 1.8)), move: "walk", speed: 0.9, acts: act("lisica") },
  volk: { make: (o = {}) => (o.young ? mk("volk", T.volcek(), 0.52, 0.28, 0.95, 1.2, 1) : mk("volk", T.volk(), 1.12, 0.3, 1.08, 1.45)), move: "walk", speed: 1.1, acts: act("volk") },
  ris: { make: () => mk("ris", T.ris(), 0.92, 0.32, 1.15, 1.25), move: "walk", speed: 0.9, acts: act("ris") },
  tiger: { make: (o = {}) => (o.young ? mk("tiger", T.tigrcek(), 0.72, 0.32, 0.95, 1.25, 1) : mk("tiger", T.tiger(), 1.42, 0.35, 0.95, 1.7)), move: "walk", speed: 1.0, acts: act("tiger") },
  panter: { make: () => mk("panter", T.panter(), 1.12, 0.33, 0.92, 1.6), move: "walk", speed: 1.0, acts: act("panter") },
};
