/* ===========================================================
   ANDREJEV DNEVNIK ŽIVALI — opica, gorila in lenivec z mladiči.
   Koža v štirinožni drži; gibanje: drže v številih, ki se zlivajo,
   dlani in stopala pa z obratno kinematiko najdejo tla, vejo ali usta.
   Pri visenju (hang, climb; lenivec vedno) je y = 0 vrh veje, ki teče
   vzdolž smeri pogleda (lokalna os Z), telo je pod njo.
   =========================================================== */
import { THREE, TAU, lerp, clamp, smooth, damp, rnd, Skin, V3, C, mix, n3, rng, eyes, set, template, make, face, pulse } from "./kit.js";
const { sin, cos, abs, min, max, hypot, PI, sqrt } = Math;

/* ===========================================================
   OBRATNA KINEMATIKA v prostoru okostja (root); v mirovanju so vse kosti neobrnjene
   =========================================================== */
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _p1 = V3(), _p2 = V3(), _d = V3(), _pv = V3(), _e1 = V3(), _e2 = V3(), _n = V3(), _y = V3(), _m = new THREE.Matrix4(), _eu = new THREE.Euler(0, 0, 0, "YXZ"), _s = V3();
function mq(b, q, p, all) { if (b.parent && b.parent.isBone && (all || b.parent.name !== "root")) { mq(b.parent, q, p, all); p.add(_s.copy(b.position).applyQuaternion(q)); q.multiply(b.quaternion); } else { p.copy(b.position); q.copy(b.quaternion); } }
/* lega kosti v prostoru živali (brez merila) */
export function modelOf(b) { const q = new THREE.Quaternion(), p = V3(); mq(b, q, p, true); return [q, p]; }
const basis = (o, e, n) => { _y.crossVectors(n, e); return o.setFromRotationMatrix(_m.makeBasis(e, _y, n)); };
function restOf(T, n) {
  const c = T.ikr || (T.ikr = {}); if (c[n[0]]) return c[n[0]]; const P = n.map((k) => { const b = T.bs[T.bi[k]]; return V3(b.x, b.y, b.z); }), d1 = P[1].clone().sub(P[0]), d2 = P[2].clone().sub(P[1]), l1 = d1.length(), l2 = d2.length(); d1.normalize(); d2.normalize();
  const dir = P[2].clone().sub(P[0]).normalize(), pv = d1.clone().addScaledVector(dir, -d1.dot(dir)).normalize(), nn = V3().crossVectors(pv, dir).normalize(); return (c[n[0]] = { l1, l2, i1: basis(new THREE.Quaternion(), d1, nn).invert(), i2: basis(new THREE.Quaternion(), d2, nn).invert() });
}
/* členi n = [rama, komolec, zapestje]: zapestje v (tx,ty,tz), komolec proti (px,py,pz), dlan zasukana (ex,ey,ez) glede na mirovanje (prsti proti −Z, dlan dol) */
export function ik(u, n, tx, ty, tz, px, py, pz, ex, ey, ez) {
  const r = restOf(u.T, n), B = u.B, A = B[n[0]], E = B[n[1]], H = B[n[2]]; mq(A.parent, _q1, _p1); _p1.add(_p2.copy(A.position).applyQuaternion(_q1));
  _d.set(tx, ty, tz).sub(_p1); let l = _d.length() || 1e-4; _d.multiplyScalar(1 / l); l = clamp(l, abs(r.l1 - r.l2) * 1.03 + 0.002, (r.l1 + r.l2) * 0.998);
  _pv.set(px, py, pz); _pv.addScaledVector(_d, -_pv.dot(_d)); if (_pv.lengthSq() < 1e-6) _pv.set(0, 0, 1).addScaledVector(_d, -_d.z); _pv.normalize(); const ca = clamp((r.l1 * r.l1 + l * l - r.l2 * r.l2) / (2 * r.l1 * l), -1, 1), sa = sqrt(1 - ca * ca);
  _e1.copy(_d).multiplyScalar(ca).addScaledVector(_pv, sa); _e2.copy(_d).multiplyScalar(l).addScaledVector(_e1, -r.l1).normalize(); _n.crossVectors(_pv, _d).normalize();
  basis(_qa, _e1, _n).multiply(r.i1); basis(_qb, _e2, _n).multiply(r.i2); A.quaternion.copy(_q1.invert()).multiply(_qa); E.quaternion.copy(_qa.invert()).multiply(_qb); _eu.set(ex, ey, ez); _q3.setFromEuler(_eu); H.quaternion.copy(_qb.invert()).multiply(_q3);
}

/* ===========================================================
   DRŽA kot seznam števil: 0–5 medenica, 6–11 hrbtenica, 12–14 glava (v prostoru živali), 15–18 obraz, 19–42 rep, 43+ udi
   =========================================================== */
const NL = 43, NN = NL + 40;
class Drza {
  constructor() { this.a = new Float32Array(NN); }
  b(x, y, z, rx, ry = 0, rz = 0) { this.a.set([x, y, z, rx, ry, rz], 0); return this; }
  s(sx, cx, sy = 0, sz = 0, cy = 0, cz = 0) { this.a.set([sx, cx, sy, sz, cy, cz], 6); return this; }
  h(yaw, pit, rol = 0) { this.a.set([yaw, pit, rol], 12); return this; }
  f(jaw, lid = 0, ear = 0, look = 1) { this.a.set([jaw, lid, ear, look], 15); return this; }
  /* rep: smer vsakega člena — vzpon in zasuk; en par (začetek, prirastek) ali seznama */
  t(p, dp, y = 0, dy = 0, wv = 0.06, T = 0) { for (let i = 0; i < 12; i++) { this.a[19 + i] = (Array.isArray(p) ? p[min(i, p.length - 1)] : p + dp * i) + wv * 0.6 * sin(T * 1.3 - i * 0.6); this.a[31 + i] = (Array.isArray(y) ? y[min(i, y.length - 1)] : y + dy * i) + wv * sin(T * 1.1 - i * 0.7 + 1); } return this; }
  /* ud i: 0 desna roka, 1 leva, 2 desna noga, 3 leva; x, y, z zapestja, k smer komolca, e zasuk dlani, c stisk prstov (merjeno za desno stran, leva se zrcali) */
  l(i, x, y, z, kx, ky, kz, ex = 0, ey = 0, ez = 0, c = 0.15) { const s = i & 1 ? -1 : 1; this.a.set([x * s, y, z, kx * s, ky, kz, ex, ey * s, ez * s, c], NL + i * 10); return this; }
  /* pri obrnjenem telesu je desna stran na −X */
  v(i, x, y, z, kx, ky, kz, ex, ey, ez, c) { return this.l(i, -x, y, z, -kx, ky, kz, ex, -ey, -ez, c); }
  lr(j, ...q) { this.l(j * 2, ...q); this.l(j * 2 + 1, ...q); return this; }
}
const TMP = new Drza(), OUT = new Float32Array(NN), Qc = new THREE.Quaternion(), Qh = new THREE.Quaternion(), Qp = new THREE.Quaternion(), Qi = new THREE.Quaternion();
/* skupni gib: info.poses = { ime: (o, t, A, u) }, info.pick(act, v, A) → ime drže */
function animPrim(m, s, dt) {
  const u = m.userData, B = u.B, I = u.T.info; dt = min(dt, 0.1); let A = u.A; if (!A) A = u.A = { t: rnd(0, 40), ph: Math.random(), v: 0, tu: 0, look: 0, lp: 0, w: {}, bl: rnd(0.5, 4), bk: 0, ef: 9, es: 1, et: 0, first: 1, id: Math.random() * TAU };
  const t = A.t += dt, act = s.act || ""; A.v = damp(A.v, abs(s.v || 0) / u.sc, 7, dt); A.tu = damp(A.tu, s.turn || 0, 6, dt); A.look = damp(A.look, clamp(s.look || 0, -1.3, 1.3), 4, dt); A.lp = damp(A.lp, s.lookP || 0, 4, dt); A.air = damp(A.air || 0, s.air ? 1 : 0, 9, dt);
  const eff = max(A.v, min(abs(A.tu) * 0.12 * (I.St || 0.5), 0.4)); A.eff = eff; A.ph = (A.ph + dt * eff / ((I.St || 0.5) * (1 + 0.5 * smooth(1, 4, eff)))) % 1;
  const cur = I.pick(act, eff, s), k0 = I.blend || 5; let sm = 0; if (A.first) { A.w[cur] = 1; A.first = 0; } if (A.w[cur] === undefined) A.w[cur] = 0; for (const k in A.w) { A.w[k] = damp(A.w[k], k === cur ? 1 : 0, k0, dt); if (A.w[k] < 0.002) A.w[k] = 0; sm += A.w[k]; }
  OUT.fill(0); for (const k in A.w) if (A.w[k]) { TMP.a.fill(0); I.poses[k](TMP, t, A, u); const w = A.w[k] / sm; for (let i = 0; i < NN; i++) OUT[i] += TMP.a[i] * w; } const O = OUT; A.sm = sm;
  const br = sin(t * (I.br || 1.8)) * 0.012; B.root.rotation.set(0, 0, 0); B.root.position.set(0, 0, 0); if (I.root) I.root(m, A, t, dt);
  B.pel.position.set(O[0], O[1], O[2]); B.pel.rotation.set(O[3], O[4], O[5]); B.sp1.rotation.set(O[6] + br, O[8], O[9]); B.chest.rotation.set(O[7] + br, O[10], O[11]);
  /* glava gleda v prostoru živali, vrat si zasuk razdeli */
  mq(B.chest, Qc, _p1); _eu.set(O[13] + A.lp * 0.6 * O[18] + br, O[12] + A.look * O[18], O[14]); Qh.setFromEuler(_eu); const nk = I.neck, n = nk.length + 1; Qp.copy(Qc); for (let i = 1; i <= n; i++) { Qi.copy(Qc).slerp(Qh, i / n); const b = i < n ? B[nk[i - 1]] : B.head; b.quaternion.copy(_q2.copy(Qp).invert()).multiply(Qi); Qp.copy(Qi); }
  if (I.tail) { mq(B.pel, Qp, _p1); for (let i = 0; i < I.tail; i++) { _eu.set(-O[19 + i], O[31 + i], 0); Qi.setFromEuler(_eu); B["t" + (i + 1)].quaternion.copy(_q2.copy(Qp).invert()).multiply(Qi); Qp.copy(Qi); } }
  for (let i = 0; i < 4; i++) { const q = NL + i * 10, c = i < 2 ? "f" : "h", S = i & 1 ? "L" : "R", N = NAM[i]; ik(u, N, O[q], O[q + 1], O[q + 2], O[q + 3], O[q + 4], O[q + 5], O[q + 6], O[q + 7], O[q + 8]); B[c + "D" + S].rotation.set(-O[q + 9], 0, 0); }
  B.jaw.rotation.x = (I.jz || 0) * smooth(0.12, 0, O[15]) - max(0, O[15]) * (I.jw ?? 0.5);
  /* pri vzravnanem trupu se vrat skrči, sicer je žival dolgovrata */
  { const k = 1 - (I.nks || 0) * smooth(0.45, 1.0, O[3]), P = A.np || (A.np = [...nk, "head"].map((b) => [B[b], B[b].position.clone()])); for (const [b, q] of P) b.position.copy(q).multiplyScalar(k); }
   face(u, A, { ear: O[17], lid: O[16] }, dt); if (I.after) I.after(m, A, t, dt, O);
}
const NAM = ["fR", "fL", "hR", "hL"].map((k) => ["A", "B", "C"].map((c) => k[0] + c + k[1]));
const wt = (A, k) => (A.w[k] || 0) / (A.sm || 1);
/* štirinožna hoja: x, z mirovanja sprednjih in zadnjih udov */
function hodi(o, A, W) {
  const mv = smooth(0.03, 0.35, A.eff), St = W.St * (1 + 0.5 * smooth(1, 4, A.eff)), du = 0.62, p = A.ph; for (let i = 0; i < 4; i++) { const f = i < 2, q = (p + [0.0, 0.5, 0.25, 0.75][W.tr ? [0, 1, 3, 2][i] : i] + 1) % 1, st = q < du, a = st ? q / du : (q - du) / (1 - du), z = (st ? lerp(-0.5, 0.5, a) : lerp(0.5, -0.5, smooth(0, 1, a))) * St * du * mv, up = st ? 0 : sin(PI * a) * W.lift * mv, R = f ? W.f : W.h; o.l(i, R[0], R[1] + up, R[2] + z, R[3], R[4], R[5], (R[6] || 0) - up * (W.fl || 3) + (st ? -max(0, a - 0.7) * (f ? 0 : 1.6) * mv : 0), R[7] || 0, 0, R[8] ?? 0.1); }
  A.bob = cos(p * 2 * TAU) * mv; A.sw = sin(p * TAU) * mv; return mv;
}

/* ===========================================================
   OKOSTJE in dlani
   =========================================================== */
function ogrodje(D) {
  const z = (p) => [0, p[0], p[1]], B = { root: [null, 0, 0, 0], pel: ["root", ...z(D.pel)], sp1: ["pel", ...z(D.sp1)], chest: ["sp1", ...z(D.chest)] }; let pr = "chest"; const nk = D.nk.map((p, i) => { B["nk" + (i + 1)] = [pr, ...z(p)]; return (pr = "nk" + (i + 1)); });
  Object.assign(B, { head: [pr, ...z(D.head)], jaw: ["head", ...z(D.jaw)], earR: ["head", ...D.ear], lidR: ["head", 0.01, ...D.hc] }); const T = D.tail || [], tn = T.slice(0, -1).map((p, i) => { B["t" + (i + 1)] = [i ? "t" + i : "pel", ...z(p)]; return ["t" + (i + 1), D.tw]; });
  for (const c of ["f", "h"]) D[c].slice(0, 4).forEach((p, i) => { B[c + "ABCD"[i] + "R"] = [i ? c + "ABCD"[i - 1] + "R" : c === "f" ? "chest" : "pel", ...p]; });
  const S = new Skin(B), k = D.k; S.scale = k; S.sig = 0.022 * k; S.later = []; S.q = 1.12; S.chain("body", [["pel"], ["sp1", 0.1 * k], ["chest", 0.1 * k], ...nk.map((n) => [n, 0.05 * k]), ["head", 0.035 * k]], z(D.hc)); S.chain("head", [["head"]], z(D.hc)); S.chain("ear", [["earR"]], D.earE, 1); S.chain("jaw", [["jaw"]], z(D.jawE)); if (tn.length) S.chain("tail", tn, z(T[T.length - 1]));
  for (const c of ["f", "h"]) S.chain(c + "l", [[c + "AR"], [c + "BR", 0.028 * k], [c + "CR", 0.02 * k], [c + "DR", 0.012 * k]], D[c][4], 1); for (const s of ["R", "L"]) for (const c of ["f", "h"]) { const J = S.chains[S.ci[c + "l" + s]].L[3]; J.d = V3(0, -0.55, -0.835); }   // ravnina prstov ne sme zajeti kolena
  /* kapice na komolcih in kolenih, da se pregiban ud ne splošči */
  S.kape = (rf, rh) => { for (const [c, r] of [["f", rf], ["h", rh]]) for (const s of [1, -1]) { const p = V3(D[c][1][0] * s, D[c][1][1], D[c][1][2]), q = p.clone().add(V3(0, 0, (c === "f" ? 1 : -1) * r)), col = S.sample(q); S.add(new THREE.SphereGeometry(r, 9, 7), new THREE.Matrix4().makeTranslation(p.x, p.y, p.z), [[S.bi[c + "A" + (s > 0 ? "R" : "L")], 0.6], [S.bi[c + "B" + (s > 0 ? "R" : "L")], 0.4], [0, 0], [0, 0]], col, { fu: 1, lg: 1 }); } };
  S.info = { neck: nk, tail: tn.length, anim: animPrim }; return S;
}
/* dlan ali stopalo: blazina, n prstov, palec na notranji strani */
function dlan(S, c, w, kn, o) {
  const [x, y, z] = kn, r = o.r, n = o.n || 4; S.el(c, [x, y + (o.py || 0), (z + w[2]) / 2 - o.r * 0.4], [o.w, o.th, abs(z - w[2]) / 2 + r * 1.3], r * 1.2); for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) / ((n - 1) / 2), l = o.len * (1 - 0.14 * abs(q) ** 1.5 - (q > 0.9 ? 0.1 : 0)); S.rc(c, [x + q * (o.w - r * 0.8), y - o.th * 0.15, z + r * 0.4], [x + q * (o.w - r * 0.8) * (o.sp || 1.18), y - o.th * 0.3, z - l], r, r * 0.82, r * 0.35, { sig: r * 0.6 }); }
  const t = o.tl || o.len * 0.75; S.rc(c, [x - o.w * 0.75, y - o.th * 0.1, w[2] + (z - w[2]) * (o.tz ?? 0.35)], [x - o.w * 0.75 - t * 0.66, y - o.th * 0.2, w[2] + (z - w[2]) * (o.tz ?? 0.35) - t * 0.75], r * 1.1, r * 0.85, r * 0.8, { sig: r * 0.6 });
}
/* daljša dlaka */
const tuft = (S, O, D, d, len, wd, lift, tint = 0) => { const q = S.hit(O, D); if (S.earAt(q)) return; const c = S.sample(q), e = [...c]; for (let i = 0; i < 3; i++) e[i] *= 1 + tint * 0.5; S.lay(q, d.normalize(), len, wd, c, e, { lift, flat: 0.42, n: 3 }); };
/* dlake okoli uda od A do B, smer proti B */
function udlake(S, R, n, A, B, rad, len, wd, lift, tint = 0.12) { const a = V3(...A), b = V3(...B), ax = b.clone().sub(a).normalize(), s1 = V3().crossVectors(ax, V3(0, 0, 1)).normalize(), s2 = V3().crossVectors(ax, s1); for (const s of [1, -1]) for (let i = 0; i < n; i++) { const t = 1 - i / n, an = R() * TAU, u = s1.clone().multiplyScalar(cos(an)).addScaledVector(s2, sin(an)), c = a.clone().lerp(b, t), O = c.addScaledVector(u, rad * 1.6); u.x *= s; O.x *= s; const q = S.hit([O.x, O.y, O.z], [-u.x, -u.y, -u.z]); const col = S.sample(q), k = 1 + (R() < 0.5 ? 1 : -1) * tint * 0.7, e = col.map((v) => v * k); S.lay(q, V3(ax.x * s, ax.y, ax.z).addScaledVector(u, 0.15).normalize(), len * (0.7 + R() * 0.6), wd, col, e, { lift: lift * (0.4 + R()), flat: 0.42, n: 3 }); } }

/* ===========================================================
   OPICA (kapucinka): kremast obraz, temna čepica, dolg oprijemalen rep
   =========================================================== */
const banana = () => {   /* olupljena banana: os X, konica proti −X */
  const g = new THREE.Group(), mk = (geo, c, r = 0.6) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, roughness: r })); m.castShadow = true; g.add(m); return m; }, cv = new THREE.CatmullRomCurve3([V3(0.055, 0.012, 0), V3(0.02, -0.004, 0), V3(-0.03, -0.002, 0), V3(-0.082, 0.022, 0)]), tube = (a, b, r0, r1, seg = 9) => { const G = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 7 }, (_, i) => cv.getPoint(lerp(a, b, i / 6)))), 10, 1, seg), p = G.attributes.position; for (let i = 0; i <= 10; i++) { const c = cv.getPoint(lerp(a, b, i / 10)), r = (typeof r0 === "function" ? r0(i / 10) : lerp(r0, r1, i / 10)); for (let j = 0; j <= seg; j++) { const k = i * (seg + 1) + j; p.setXYZ(k, c.x + (p.getX(k) - c.x) * r, c.y + (p.getY(k) - c.y) * r, c.z + (p.getZ(k) - c.z) * r); } } G.computeVertexNormals(); return G; };
  mk(tube(0, 0.55, (t) => 0.0165 * (0.35 + 0.65 * smooth(0, 0.3, t)), 0), "#f2c41c"); mk(tube(0.5, 1, (t) => 0.0135 * sqrt(max(0.01, 1 - t ** 5)), 0), "#fbf0cc", 0.8); mk(new THREE.CylinderGeometry(0.004, 0.006, 0.02, 7).rotateZ(-1.2).translate(0.063, 0.0165, 0), "#6a5a1c");
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.5, G = new THREE.SphereGeometry(1, 8, 6), p = G.attributes.position; for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j), t = (1 - y) / 2, o = 0.013 + 0.034 * sin(t * 2.1), d = -0.014 + 0.05 * t * t - 0.012 * t; p.setXYZ(j, d + x * 0.002, cos(a) * (o + x * 0.0022) - sin(a) * z * 0.0105 * (1 - t * 0.5), sin(a) * (o + x * 0.0022) + cos(a) * z * 0.0105 * (1 - t * 0.5)); } G.computeVertexNormals(); mk(G, "#f0c62c").material.side = 2; }
  return g;
};
const OT = Array.from({ length: 10 }, (_, i) => [0.41 - 0.0 * i, 0.215 + i * 0.082]);
function opicaSkin(y0) {
  const H = y0 ? 1.42 : 1.12, hc = y0 ? [0.545, -0.255] : [0.535, -0.25], h = (x, y, z) => [x * H, hc[0] + y * H, hc[1] + z * H], h2 = (y, z) => h(0, y, z).slice(1), G = y0 ? { body: "#8a5f3a", dark: "#5a3a22", low: "#dcbf96", face: "#f3d8b4", skin: "#c79a78", cap: "#5e3d24" } : { body: "#7d5431", dark: "#4a2e1a", low: "#d2ab7c", face: "#efd0a8", skin: "#8a6048", cap: "#3c2516" };
  const D = { k: 0.55, pel: [0.4, 0.17], sp1: [0.415, 0.05], chest: [0.415, -0.08], nk: [[0.445, -0.16]], head: h2(-0.03, 0.035), hc, jaw: h2(-0.03, -0.02), jawE: h2(-0.06, -0.09), ear: h(0.07, 0.005, 0.005), earE: h(0.12, 0.02, 0.01), tail: OT, tw: 0.03,
    f: [[0.072, 0.4, -0.1], [0.09, 0.215, -0.075], [0.08, 0.03, -0.105], [0.08, 0.016, -0.15], [0.08, 0.01, -0.2]], h: [[0.055, 0.38, 0.165], [0.082, 0.21, 0.095], [0.07, 0.04, 0.185], [0.07, 0.016, 0.115], [0.07, 0.01, 0.06]] };
  const S = ogrodje(D);
  S.el("body", [0, 0.405, -0.075], [0.082, 0.085, 0.1], 0.04).rc("body", [0, 0.4, -0.04], [0, 0.395, 0.1], 0.082, 0.074, 0.05).el("body", [0, 0.395, 0.155], [0.072, 0.074, 0.075], 0.04).rc("body", [0, 0.43, -0.12], h(0, -0.03, 0.03), 0.055, 0.048, 0.05);
  S.el("fl", [0.066, 0.395, -0.1], [0.036, 0.05, 0.042], 0.035).rc("fl", D.f[0], D.f[1], 0.031, 0.0225, 0.03).rc("fl", D.f[1], D.f[2], 0.0235, 0.0145, 0.012); S.el("hl", [0.055, 0.345, 0.15], [0.042, 0.075, 0.055], 0.04, { rot: [0.35, 0, 0] }).rc("hl", D.h[0], D.h[1], 0.042, 0.027, 0.03).rc("hl", D.h[1], D.h[2], 0.026, 0.0155, 0.014);
  dlan(S, "fl", D.f[2], D.f[3], { r: 0.0068, w: 0.02, th: 0.0115, len: 0.046, tl: 0.03 }); dlan(S, "hl", D.h[2], D.h[3], { r: 0.0072, w: 0.021, th: 0.0135, len: 0.042, tl: 0.04, tz: 0.55 });
  for (let i = 0; i < 9; i++) S.rc("tail", [0, ...OT[i]], [0, ...OT[i + 1]], lerp(0.021, 0.012, i / 9), lerp(0.021, 0.012, (i + 1) / 9), i ? 0.004 : 0.03, { sig: 0.015 });
  /* glava */
  S.el("head", h(0, 0.008, 0.004), [0.074 * H, 0.07 * H, 0.075 * H], 0.02).el("head", h(0, -0.026, -0.052), [0.04 * H, 0.033 * H, 0.034 * H], 0.022 * H).el("head", h(0.036, -0.014, -0.036), [0.03 * H, 0.034 * H, 0.032 * H], 0.02 * H).el("head", h(0.027, 0.03, -0.057), [0.028 * H, 0.012 * H, 0.016 * H], 0.016 * H).el("head", h(0, -0.013, -0.082), [0.0145 * H, 0.0105 * H, 0.01 * H], 0.01 * H);
  S.rc("head", h(0, -0.041, -0.04), h(0, -0.0415, -0.088), 0.0042 * H, 0.0036 * H, 0.003 * H, { sub: 1, sx: 3.6 }); const cav = S.P[S.P.length - 1].f; S.el("jaw", h(0, -0.044, -0.045), [0.028 * H, 0.0165 * H, 0.03 * H], 0.01, { g: 1 }).el("jaw", h(0, -0.0275, -0.06), [0.05 * H, 0.0125 * H, 0.05 * H], 0.003, { g: 1, sub: 1 });
  S.el("ear", h(0.083, 0.01, 0.01), [0.026 * H, 0.03 * H, 0.011 * H], 0.012, { rot: [0, -0.45, -0.15], sig: 0.008 }).el("ear", h(0.0865, 0.01, 0.0), [0.018 * H, 0.022 * H, 0.0085 * H], 0.004, { rot: [0, -0.45, -0.15], sub: 1 });
  const er = (y0 ? 0.0152 : 0.0138) * H, ep = eyes(S, h(0.0285, 0.007, -0.075), [0.2, 0.02, -1], er, 0.4, { c: "#7a4214", c2: "#2a1206", pu: 0.56, ir: 1.12, w: "#efe4d2", lid: G.face, rim: "#2a160c" });
  S.paint = (p, x, y, z, nx, ny, nz, c, cw) => {
    const ax = abs(x), w1 = n3(x * 22, y * 22, z * 22), w2 = n3(x * 60, y * 60, z * 60), hd = c === "head" || c.startsWith("ear"), leg = (cw.flR || 0) + (cw.flL || 0) + (cw.hlR || 0) + (cw.hlL || 0); p.lg = leg; p.f = -0.05;
    if (p.g === 1) { set(p, G.face); const k = smooth(-0.047, -0.0445, (y - hc[0]) / H); mix(p.a, "#4a1a1e", k); p.fu = 0.3 * (1 - k); return; }
    set(p, G.body); mix(p.a, G.dark, smooth(0.42, 0.48, y + w1 * 0.01) * 0.6); mix(p.a, G.low, smooth(-0.1, -0.8, ny) * (1 - leg) * 0.9); if (z < -0.13 && !hd) mix(p.a, G.low, smooth(0.1, 0.7, -nz) * 0.9);
    if (leg > 0.4) { const f = z < 0; mix(p.a, G.dark, smooth(0.24, 0.12, y + w1 * 0.02) * 0.9); mix(p.a, G.skin, smooth(0.03, 0.022, y) * 1); if (y < 0.026) p.fu = 0.15; if (y > 0.28 && f) mix(p.a, G.low, 0.45 * (1 - smooth(-0.2, 0.6, nz))); }
    if (c === "tail") { set(p, G.body); mix(p.a, G.dark, smooth(0.3, 0.8, z)); }
    if (hd) { const X = ax / H, Y = (y - hc[0]) / H, Z = (z - hc[1]) / H, fr = smooth(-0.02, -0.036, Z), hr = hypot(X * 0.86, (Y + 0.002) * (Y > 0 ? 1.12 : 0.86)); set(p, G.body); mix(p.a, G.cap, smooth(0.0, 0.03, Y + w1 * 0.004));
      const k = smooth(0.0575, 0.051, hr + w2 * 0.0014 + smooth(0.014, 0, X) * smooth(0.02, 0.05, Y) * 0.014) * smooth(-0.0, -0.022, Z); mix(p.a, G.face, k); mix(p.a, G.low, (1 - k) * smooth(0.01, -0.03, Y) * 0.8 * smooth(0.05, 0.0, Z)); p.fu = 1 - k * 0.75;
      const m = smooth(0.036, 0.028, hypot(X * 0.95, (Y + 0.03) * 1.15)) * smooth(-0.05, -0.065, Z); mix(p.a, "#dca988", m * 0.6); mix(p.a, "#e8917a", smooth(0.022, 0.006, hypot(X - 0.045, Y + 0.022)) * k * 0.35);
      for (const s of [1]) mix(p.a, "#3a1a12", smooth(0.0036, 0.0018, hypot(X - 0.0058 * s, (Y + 0.0165) * 1.4)) * smooth(-0.08, -0.087, Z)); mix(p.a, "#7a4a34", smooth(1.34, 1.08, hypot(ax - ep.x, y - ep.y, z - ep.z) / er) * 0.85);
      const q = Z < -0.03 ? smooth(0.0022, 0.0006, abs(cav(x, y, z))) : 0; mix(p.a, "#4a1c1a", q); if (Z < -0.045 && X < 0.034) { p.b = C("#6a3626"); p.f = 0.0012 * H - abs(Y - (-0.0405 + 9 * max(0, X - 0.012) ** 2)) * H; }
      if (c.startsWith("ear")) { set(p, "#d9a888"); mix(p.a, G.body, smooth(0.1, 0.6, nz)); p.fu = 0.4; p.f = -1; } }
    mix(p.a, w1 > 0 ? "#fff" : "#2a1408", abs(w1) * 0.06); p.f = clamp(p.f, -0.05, 0.05);
  };
  S.mesh([-0.125 * H, hc[0] - 0.078 * H, hc[1] - 0.105 * H, 0.125 * H, hc[0] + 0.09 * H, hc[1] + 0.092 * H], 0.0066 * H); S.mesh([-0.125, 0.205, -0.29, 0.125, hc[0] - 0.078 * H + 0.024, hc[1] + 0.092 * H + 0.004], [0.0115, 0.0118, 0.0125]); S.mesh([-0.125, 0.205, hc[1] + 0.092 * H - 0.012, 0.125, 0.53, 0.245], [0.0115, 0.0118, 0.0135]);
  { const b = (a, q) => [-q[0], a[1], a[2], q[0], q[1], q[2]]; S.mesh(b([0.045, 0.034, -0.15], [0.13, 0.225, -0.03]), [0.0072, 0.0125, 0.0075]); S.mesh(b([0.025, 0.034, 0.05], [0.13, 0.225, 0.225]), [0.0076, 0.0125, 0.0085]); S.mesh(b([0.024, -0.004, -0.212], [0.12, 0.052, -0.07]), 0.0052); S.mesh(b([0.012, -0.004, 0.055], [0.11, 0.052, 0.215]), 0.0056); }
  S.mesh([-0.03, 0.38, 0.228, 0.03, 0.44, 0.985], [0.0078, 0.0078, 0.0135]); S.mesh([-0.04 * H, hc[0] - 0.07 * H, hc[1] - 0.085 * H, 0.04 * H, hc[0] - 0.02 * H, hc[1]], 0.0062 * H, 1);
  S.later.forEach((f) => f()); S.kape(0.0245, 0.0285); const R = rng(11);
  for (let i = 0; i < 70; i++) { const s = R() < 0.5 ? 1 : -1, an = R() * 0.8, z = lerp(-0.12, 0.2, R()); tuft(S, [s * sin(an) * 0.25, 0.4 + cos(an) * 0.25, z], [-s * sin(an), -cos(an), 0], V3(s * 0.1, -0.5 * sin(an), 1), 0.045 * (0.7 + R() * 0.6), 0.0068, 0.005 * (0.3 + R()), R() < 0.5 ? 0.12 : -0.18); }
  udlake(S, R, 20, D.f[0], D.f[1], 0.05, 0.036, 0.0066, 0.006); udlake(S, R, 18, D.f[1], [0.082, 0.07, -0.1], 0.04, 0.034, 0.006, 0.006); udlake(S, R, 14, [0.058, 0.33, 0.145], D.h[1], 0.06, 0.036, 0.0066, 0.006); udlake(S, R, 14, D.h[1], [0.072, 0.09, 0.158], 0.04, 0.032, 0.0052, 0.006);
  for (let i = 0; i < 110; i++) { const an = R() * TAU, z = lerp(0.24, 0.92, 1 - i / 110); tuft(S, [sin(an) * 0.08, 0.41 + cos(an) * 0.08, z], [-sin(an), -cos(an), 0], V3(sin(an) * 0.12, cos(an) * 0.12, 1), 0.042, 0.0055, 0.006 * R() + 0.002, R() < 0.5 ? 0.12 : -0.2); }
  /* čepica in ličnice */
  for (let i = 0; i < 90; i++) { const x = (R() - 0.5) * 0.1, z = lerp(-0.055, 0.06, R()); tuft(S, h(x, 0.3, z), [0, -1, 0], V3(x * 6, 0.1, z < -0.03 ? 0.6 : 1), (y0 ? 0.03 : 0.026) * H, 0.0056 * H, 0.009 * R() + 0.003, -0.15); } for (let i = 0; i < 70; i++) { const s = i % 2 ? 1 : -1; tuft(S, h(s * 0.3, lerp(-0.055, -0.005, R()), lerp(-0.008, 0.045, R())), [-s, 0, 0], V3(s * 0.25, -0.6, 0.8), 0.026 * H, 0.005 * H, 0.008 * R() + 0.002, 0.15); }
  Object.assign(S.info, { mouth: h(0, -0.042, -0.09), St: 0.46, jw: 0.42, jz: 0.035, nks: 0.38, lo: 0.95, lc: -0.7, ear: 0.4, pick: (a, v) => (a === "eat" || a === "drink" || a === "graze" ? "eat" : a === "hang" || a === "groom" || a === "sleep" || a === "climb" || a === "call" || a === "held" ? a : a === "play" ? "hang" : a === "sit" || a === "care" || a === "watch" || a === "bask" ? "sit" : "walk"),
    poses: OPOSE, root(m, A, t) { const k = wt(A, "hang"); m.userData.B.root.rotation.z = k * (0.2 * sin(t * 1.55) + 0.05 * sin(t * 2.3)); }, after(m, A, t, dt, O) { drzi(m, "banana", wt(A, "eat"), banana, "fDR", 0.0, -0.022, -0.012, 0, 0, 0); } });
  return S;
}
/* predmet v dlani: visi na skupini, ne na kosti, da ga LOD ne skrije */
function drzi(m, key, w, mk, bone, x, y, z, rx, ry, rz) { const u = m.userData, P = u.props || (u.props = {}); let g = P[key]; if (!g) { if (w < 0.3) return; g = P[key] = mk(); m.add(g); } g.visible = w > 0.3; if (!g.visible) return; const [q, p] = modelOf(u.B[bone]); g.quaternion.copy(q).multiply(_q3.setFromEuler(_eu.set(rx, ry, rz))); g.position.set(x, y, z).applyQuaternion(q).add(p).multiplyScalar(u.sc); g.scale.setScalar(u.sc * smooth(0.3, 0.7, w)); }
const sedi = (o, t) => o.b(0, 0.092, 0.09, 1.12).s(-0.12, -0.2).lr(1, 0.095, 0.04, -0.095, 0.55, 1, -0.5, 0, -0.35, 0, 0.1).t([-0.02, 0, 0.02, 0.02, 0.02, 0.05, 0.1, 0.25, 0.45], 0, [0.35, 0.7, 1.05, 1.4, 1.8, 2.2, 2.6, 2.95, 3.3], 0, 0.03, t);
const OPOSE = {
  walk(o, t, A) { const mv = hodi(o, A, { St: 0.46, lift: 0.05, f: [0.08, 0.034, -0.12, 0.4, 0.1, 1], h: [0.075, 0.042, 0.175, 0.5, 0.2, -1] }), g = A.air || 0; o.b(0, 0.385 + 0.006 * A.bob, 0.17, 0.02).s(0.02, 0.04, 0.05 * A.sw).h((1 - mv) * 0.5 * sin(t * 0.5) * smooth(0.2, 0.6, abs(sin(t * 0.31))), 0.02).f(0, 0, 0).t([-0.1, 0.25, 0.6, 0.95, 1.25, 1.45, 1.7, 2.2, 2.9], 0, 0, 0, 0.12, t); if (g > 0.01) { o.l(0, 0.09, 0.2, -0.3, 0.4, 0, 1); o.l(1, 0.09, 0.2, -0.3, 0.4, 0, 1); o.l(2, 0.08, 0.15, 0.32, 0.5, 0, -1); o.l(3, 0.08, 0.15, 0.32, 0.5, 0, -1); } },
  sit(o, t) { sedi(o, t).h(0.5 * sin(t * 0.5), 0.0).f(0).lr(0, 0.085, 0.215, -0.13, 0.8, -0.3, 0.6, -0.5, 0.1, -0.2, 0.5); },
  /* banana: k ustom, ugrizne, žveči */
  eat(o, t) { const c = (t * 0.36) % 1, a = pulse(c, 0.02, 0.16, 0.34, 0.5), bt = pulse(c, 0.14, 0.2, 0.24, 0.31), ch = smooth(0.32, 0.4, c) * (0.5 + 0.5 * sin(t * 12)); sedi(o, t).h(0.12 * sin(t * 0.7) * (1 - a), -0.05 - 0.12 * a + 0.05 * bt).f(0.8 * bt + 0.28 * ch, 0.15 * a).l(0, lerp(0.105, 0.062, a), lerp(0.3, 0.352, a), lerp(-0.165, -0.142, a), 1, -0.5, 0.35, 0.35, lerp(0.35, 0.8, a), lerp(-1.25, -1.05, a), 1.75).l(1, 0.075, 0.2, -0.135, 0.9, -0.3, 0.5, -0.4, 0.2, -0.2, 0.5); },
  /* visi: desnica drži vejo, rep se je ovije, levica se občasno prime ali popraska */
  hang(o, t) { const c = (t * 0.13) % 1, g = pulse(c, 0.0, 0.1, 0.5, 0.6), k = pulse(c, 0.66, 0.74, 0.9, 0.98), w = sin(t * 9) * 0.02 * k; o.b(0.012, -0.585, 0.1, 1.2 + 0.05 * sin(t * 1.3)).s(0.05, 0.08, 0, 0, 0, 0.05).h(-0.25 + 0.7 * sin(t * 0.43), 0.12).f(0.18 + 0.1 * sin(t * 0.7)).l(0, 0.056, -0.05, -0.085, 1, -0.4, 0.2, 1.45, 1.5, 0, 1.5);
    const L = lerp; o.l(1, L(L(0.16, 0.056, g), 0.06, k), L(L(-0.66, -0.05, g), -0.46, k) + w, L(L(-0.05, 0.02, g), -0.1, k), 1, -0.3, 0.5, L(L(-1.3, 1.45, g), 0.3, k), L(L(0, 1.5, g), 1.2, k), L(0, -1.2, k), L(0.4, 1.5, g)); o.l(2, 0.085, -0.77 + 0.02 * sin(t * 1.7), -0.05 + 0.05 * sin(t * 1.55 + 0.6), 0.5, 0.4, -1, -0.7, 0, 0, 0.4).l(3, 0.095, -0.74 + 0.02 * sin(t * 1.5 + 2), -0.09 + 0.05 * sin(t * 1.55 + 1.6), 0.5, 0.4, -1, -0.6, 0, 0, 0.4);
    o.t([0.35, 1.2, 1.5, 1.52, 1.52, 1.52, 1.5, 0.6, -0.75], 0, [0.9, 0.9, 0.5, 0.2, 0, 0, 0, -1.57, -1.57], 0, 0.015, t); },
  /* si čisti kožuh: z desnico prebira dlako na levi roki, najdeno nese v usta */
  groom(o, t) { const c = (t * 0.22) % 1, m = pulse(c, 0.7, 0.78, 0.86, 0.95), p = sin(t * 8) * (1 - m), q = sin(t * 1.1) * 0.03; sedi(o, t).h(lerp(-0.18, 0, m) + 0.05 * sin(t * 1.1), lerp(-0.5, -0.1, m), 0.12 * (1 - m)).f(0.25 * m * (0.5 + 0.5 * sin(t * 14)), 0.32 * (1 - m)).l(1, 0.03, 0.27, -0.2, 1, -0.5, 0.2, 0.25, 0.75, -0.3, 0.35).l(0, lerp(0.05 + q * 0.6, 0.045, m), lerp(0.315 + 0.009 * p, 0.375, m), lerp(-0.165 + q, -0.155, m), 1, 0.05, 0.3, lerp(-0.45, 0.5, m), lerp(0.7, 0.9, m), lerp(-0.3, -0.8, m), 0.75 + 0.3 * p); },
  /* spi leže na veji (y = 0 je vrh veje): udi in rep visijo */
  sleep(o, t) { const b = 0.004 * sin(t * 1.5); o.b(0, 0.082 + b, 0.15, 0.02).s(-0.08, -0.34).h(0.75, -0.2, -0.3).f(0, 1.4, 0.1, 0).l(0, 0.115, -0.18, -0.15, 1, 0, 0.3, -1.3, 0, 0, 0.4).l(1, 0.105, -0.12, -0.2, 1, 0, 0.3, -1.3, 0, 0, 0.4).l(2, 0.125, -0.16, 0.13, 1, 0.2, -0.6, -1.2, 0, 0, 0.3).l(3, 0.125, -0.2, 0.17, 1, 0.2, -0.6, -1.2, 0, 0, 0.3).t([-0.3, -0.9, -1.35, -1.5, -1.5, -1.5, -1.45, -1.2, -0.7, -0.1], 0, 0.3, 0, 0.05, t); },
  /* pleza po deblu pred seboj; y = 0 je v višini stopal */
  climb(o, t, A) { const p = A.ph * TAU, a = sin(p) * 0.07, b = -a; o.b(0, 0.24, 0.08, 1.35).s(0.05, 0.05).h(0, 0.35).f(0).l(0, 0.06, 0.6 + a, -0.14, 1, -0.4, 0.5, 1.4, 0.35, 0, 0.5).l(1, 0.06, 0.6 + b, -0.14, 1, -0.4, 0.5, 1.4, 0.35, 0, 0.5).l(2, 0.075, 0.09 + b, -0.1, 1, 0.3, -0.4, 1.1, 0.35, 0, 0.5).l(3, 0.075, 0.09 + a, -0.1, 1, 0.3, -0.4, 1.1, 0.35, 0, 0.5).t([-1.2, -0.9, -0.5, -0.1, 0.3, 0.7, 1.1, 1.5], 0, 0, 0, 0.1, t); },
  call(o, t) { const c = (t * 0.7) % 1, k = pulse(c, 0.05, 0.2, 0.5, 0.7); sedi(o, t).h(0.3 * sin(t * 0.5), 0.12 + 0.25 * k).f(1.1 * k, 0.2 * k).lr(0, 0.085, 0.2, -0.13, 0.8, -0.3, 0.6, -0.4, 0.2, -0.2, 0.5); },
  /* mladič v naročju ali na hrbtu */
  held(o, t) { o.b(0, 0.07, 0.12, 0.35).s(-0.1, -0.05).h(0.3 * sin(t * 0.6), 0.1).f(0.05).lr(0, 0.13, 0.08, -0.12, 1, 0.2, 0.3, 0.1, 0.4, 0.4, 0.7).lr(1, 0.13, 0.06, 0.06, 1, 0.5, -0.6, 0, -0.4, 0.4, 0.5).t([-0.5, -0.2, 0.2, 0.6, 1], 0, 0.6, 0.25, 0.08, t); },
};

/* ===========================================================
   GORILA: srebrnohrbti samec, hodi po členkih; mladič je črn in puhast
   =========================================================== */
function gorilaSkin(y0) {
  const H = y0 ? 1.62 : 1.14, hc = y0 ? [1.27, -0.5] : [1.25, -0.52], h = (x, y, z) => [x * H, hc[0] + y * H, hc[1] + z * H], h2 = (y, z) => h(0, y, z).slice(1), L = (a, b) => (y0 ? b : a), G = y0 ? { fur: "#3a302a", hi: "#5a4a3e", skin: "#6a5850", face: "#77635a", back: "#3a302a" } : { fur: "#29272a", hi: "#454246", skin: "#33302f", face: "#403a39", back: "#a6a6a6" };
  const D = { k: 1.5, pel: [0.76, 0.4], sp1: [0.86, 0.16], chest: [0.96, -0.1], nk: [[1.08, -0.3]], head: h2(-0.03, 0.06), hc, jaw: h2(-0.05, -0.02), jawE: h2(-0.13, -0.17), ear: h(0.12, 0.0, 0.03), earE: h(0.17, 0.02, 0.04),
    f: [[0.25, 1.0, -0.2], [0.335, 0.545, -0.13], [0.29, 0.07, -0.22], [0.29, 0.045, -0.335], [0.29, 0.03, -0.45]], h: [[0.14, 0.68, 0.4], [0.2, 0.385, 0.25], [0.175, 0.085, 0.42], [0.175, 0.04, 0.26], [0.175, 0.03, 0.15]] };
  const S = ogrodje(D), t0 = L(1, 0.84);
  S.el("body", [0, 0.96, -0.1], [0.285 * t0, 0.28 * t0, 0.27], 0.12).rc("body", [0, 0.92, -0.02], [0, 0.79, 0.3], 0.31 * t0, 0.27 * t0, 0.15, { sx: 1.02 }).el("body", [0, 0.755, 0.4], [0.225, 0.205, 0.2], 0.12).el("body", [0.17, 1.06, -0.17], [0.14 * t0, 0.12, 0.16], 0.12).rc("body", [0, 1.06, -0.25], h(0, -0.01, 0.06), 0.19 * t0, 0.15, 0.12).el("body", [0.115, 0.83, -0.28], [0.13 * t0, 0.11, 0.09], 0.07);
  S.el("fl", [0.25, 0.97, -0.19], [0.13 * t0, 0.17, 0.15], 0.1).rc("fl", D.f[0], D.f[1], 0.125 * t0, 0.088, 0.09).rc("fl", D.f[1], D.f[2], 0.1, 0.055, 0.05).el("fl", [0.325, 0.42, -0.14], [0.088, 0.14, 0.085], 0.06); S.el("hl", [0.145, 0.61, 0.37], [0.125, 0.19, 0.16], 0.1, { rot: [0.35, 0, 0] }).rc("hl", D.h[0], D.h[1], 0.125, 0.085, 0.08).rc("hl", D.h[1], D.h[2], 0.085, 0.056, 0.05);
  dlan(S, "fl", D.f[2], D.f[3], { r: 0.024, w: 0.066, th: 0.038, len: 0.115, tl: 0.085 }); dlan(S, "hl", D.h[2], D.h[3], { r: 0.023, w: 0.062, th: 0.042, len: 0.095, tl: 0.1, tz: 0.6 });
  /* glava: greben, nadočesni lok, širok nos */
  S.el("head", h(0, 0.03, 0.01), [0.125 * H, 0.13 * H, 0.15 * H], 0.05).rc("head", h(0, L(0.12, 0.06), -0.02), h(0, L(0.15, 0.06), 0.085), 0.06 * H, 0.07 * H, 0.1 * H).rc("head", h(0.001, 0.046, -0.13), h(0.066, 0.042, -0.115), 0.028 * H, 0.026 * H, 0.03 * H).el("head", h(0, -0.055, -0.1), [0.088 * H, 0.075 * H, 0.09 * H], 0.05 * H).el("head", h(0, -0.075, -0.15), [0.066 * H, 0.05 * H, 0.05 * H], 0.03 * H).el("head", h(0.062, -0.03, -0.075), [0.05 * H, 0.055 * H, 0.06 * H], 0.04 * H);
  S.rc("head", h(0, 0.02, -0.14), h(0, -0.025, -0.175), 0.02 * H, 0.024 * H, 0.02 * H).el("head", h(0.024, -0.036, -0.182), [0.024 * H, 0.0175 * H, 0.02 * H], 0.012 * H).el("head", h(0.0215, -0.0385, -0.206), [0.0105 * H, 0.0088 * H, 0.014 * H], 0.005 * H, { sub: 1 });
  S.rc("head", h(0, -0.103, -0.06), h(0, -0.104, -0.21), 0.01 * H, 0.0075 * H, 0.006 * H, { sub: 1, sx: 4 }); const cav = S.P[S.P.length - 1].f; S.el("jaw", h(0, -0.108, -0.1), [0.075 * H, 0.04 * H, 0.088 * H], 0.02, { g: 1 }).el("jaw", h(0, -0.0665, -0.13), [0.14 * H, 0.032 * H, 0.15 * H], 0.008, { g: 1, sub: 1 });
  S.el("ear", h(0.133, 0.005, 0.03), [0.02 * H, 0.032 * H, 0.016 * H], 0.02, { rot: [0, -0.4, -0.1], sig: 0.015 }).el("ear", h(0.138, 0.005, 0.017), [0.012 * H, 0.021 * H, 0.012 * H], 0.006, { rot: [0, -0.4, -0.1], sub: 1 });
  const er = L(0.0195, 0.0225) * H, ep = eyes(S, h(0.045, 0.008, -0.15), [0.16, 0.0, -1], er, 0.32, { c: "#6e3c18", c2: "#241006", pu: 0.55, ir: 1.08, w: "#c8b49a", lid: G.skin, rim: "#0c0808" });
  S.paint = (p, x, y, z, nx, ny, nz, c, cw) => {
    const ax = abs(x), w1 = n3(x * 8, y * 8, z * 8), w2 = n3(x * 24, y * 24, z * 24), hd = c === "head" || c.startsWith("ear"), leg = (cw.flR || 0) + (cw.flL || 0) + (cw.hlR || 0) + (cw.hlL || 0); p.lg = leg; p.f = -0.05;
    if (p.g === 1) { set(p, G.face); const k = smooth(-0.108, -0.103, (y - hc[0]) / H); mix(p.a, "#1e0f11", k); p.fu = 0.3 * (1 - k); p.gl = 0.15; return; }
    set(p, G.fur); mix(p.a, G.hi, clamp(0.35 + w1 * 0.5 + w2 * 0.3, 0, 1) * 0.6);
    if (!hd && c === "body") { const k = smooth(0.02, 0.42, ny + w1 * 0.12) * smooth(-0.2, 0.02, z + w2 * 0.03); mix(p.a, G.back, k * L(0.88, 0)); mix(p.a, G.skin, smooth(0.2, 0.7, -nz) * smooth(0.95, 0.85, y) * smooth(0.2, 0.12, ax) * L(0.75, 0.2)); } if (!y0 && c === "hl") mix(p.a, G.back, smooth(0.45, 0.62, y) * 0.35);
    if (leg > 0.4 && y < 0.09) { mix(p.a, G.skin, smooth(0.085, 0.06, y)); p.fu = 1 - 0.8 * smooth(0.085, 0.06, y); p.gl = 0.12; }
    if (hd) { const X = ax / H, Y = (y - hc[0]) / H, Z = (z - hc[1]) / H, k = smooth(0.1, 0.09, hypot(X * 0.95, (Y + 0.028) * (Y > -0.02 ? 1.12 : 0.8)) + w2 * 0.002) * smooth(-0.055, -0.08, Z); mix(p.a, "#4a2c1e", smooth(0.08, 0.14, Y) * L(0.45, 0.1)); mix(p.a, G.face, k); p.fu = 1 - k * 0.8; p.gl = 0.16 * k; mix(p.a, L("#5a504c", "#7a665c"), k * smooth(0.055, 0.02, hypot(X, (Y + 0.085) * 1.2)) * 0.45); mix(p.a, "#151213", k * smooth(0.012, 0.004, abs(X - 0.02 - (0.005 - Y) * 0.35)) * smooth(0.0, -0.02, Y) * smooth(-0.06, -0.04, Y) * 0.6);
      mix(p.a, "#0c090a", smooth(1.6, 1.1, hypot(ax - ep.x, y - ep.y, z - ep.z) / er) * 0.7); mix(p.a, "#050404", smooth(0.0135, 0.008, hypot(X - 0.0215, (Y + 0.0385) * 1.2)) * smooth(-0.18, -0.19, Z)); const q = Z < -0.08 ? smooth(0.004, 0.001, abs(cav(x, y, z))) : 0; mix(p.a, "#160c0d", q);
      if (Z < -0.09 && X < 0.062) { p.b = C("#0f0b0c"); p.f = 0.0026 * H - abs(Y - (-0.101 + 4 * max(0, X - 0.02) ** 2)) * H; } if (c.startsWith("ear")) { set(p, G.skin); p.fu = 0.3; p.f = -1; } } p.f = clamp(p.f, -0.05, 0.05);
  };
  S.mesh([-0.215 * H, hc[0] - 0.135 * H, hc[1] - 0.235 * H, 0.215 * H, hc[0] + 0.25 * H, hc[1] + 0.12 * H], 0.0128 * H); S.mesh([-0.45, 0.52, hc[1] + 0.12 * H - 0.045, 0.45, 1.6, 0.63], [0.03, 0.03, 0.031]); S.mesh([-0.45, 0.52, -0.66, 0.45, hc[0] - 0.135 * H + 0.095, hc[1] + 0.12 * H + 0.035], [0.03, 0.03, 0.031]);
  { const b = (a, q) => [-q[0], a[1], a[2], q[0], q[1], q[2]]; S.mesh(b([0.18, 0.1, -0.36], [0.46, 0.56, 0.0]), [0.024, 0.034, 0.024]); S.mesh(b([0.02, 0.115, 0.1], [0.34, 0.56, 0.55]), [0.024, 0.033, 0.025]); S.mesh(b([0.15, -0.01, -0.48], [0.4, 0.145, -0.12]), 0.0165); S.mesh(b([0.04, -0.01, 0.13], [0.3, 0.16, 0.52]), 0.017); }
  S.mesh([-0.09 * H, hc[0] - 0.165 * H, hc[1] - 0.2 * H, 0.09 * H, hc[0] - 0.05 * H, hc[1]], 0.0135 * H, 1);
  S.later.forEach((f) => f()); S.kape(0.096, 0.09); const R = rng(21);
  for (let i = 0; i < 170; i++) { const s = R() < 0.5 ? 1 : -1, an = R() * 2.2, z = lerp(-0.25, 0.52, 1 - i / 170), cy = lerp(0.98, 0.77, (z + 0.25) / 0.77); tuft(S, [s * sin(an) * 0.8, cy + cos(an) * 0.8, z], [-s * sin(an), -cos(an), 0], V3(s * 0.15, -0.25 - 0.8 * sin(an), 0.8), L(0.125, 0.14) * (0.7 + R() * 0.6), 0.0175, L(0.02, 0.035) * (0.3 + R()), R() < 0.5 ? 0.12 : -0.25); }
  const fd = L(0.026, 0.04); udlake(S, R, 38, [0.27, 0.95, -0.19], D.f[1], 0.2, 0.13, 0.0165, fd, 0.14); udlake(S, R, 46, D.f[1], [0.295, 0.17, -0.2], 0.16, 0.13, 0.0155, fd, 0.14); udlake(S, R, 28, [0.15, 0.6, 0.36], D.h[1], 0.2, 0.11, 0.0165, 0.02, 0.14); udlake(S, R, 26, D.h[1], [0.18, 0.16, 0.38], 0.14, 0.1, 0.0145, 0.02, 0.14);
  for (let i = 0; i < 110; i++) { const x = (R() - 0.5) * 0.2, z = lerp(-0.075, 0.12, R()); tuft(S, h(x, 0.6, z), [0, -1, 0], V3(x * 5, 0.2, 1), 0.06 * H, 0.0115 * H, 0.014 * R() + 0.004, L(-0.2, 0.15)); } for (let i = 0; i < 70; i++) { const s = i % 2 ? 1 : -1; tuft(S, h(s * 0.5, lerp(-0.12, 0.08, R()), lerp(-0.04, 0.09, R())), [-s, 0, 0], V3(s * 0.2, -0.7, 0.75), 0.06 * H, 0.0115 * H, 0.016 * R() + 0.003, 0.1); }
  Object.assign(S.info, { mouth: h(0, -0.105, -0.2), St: 1.15, br: 1.5, jw: 0.42, lo: 0.5, lc: -0.7, ear: 0.2, blend: 4, pick: (a, v, s) => (a === "eat" || a === "graze" || a === "drink" ? "eat" : a === "show" || a === "call" || a === "play" ? "show" : a === "care" || a === "sleep" || a === "held" ? a : a === "sit" || a === "bask" || a === "groom" || a === "watch" ? "sit" : "walk"), poses: GPOSE,
    after(m, A, t, dt, O) { const u = m.userData; drzi(m, "listje", wt(A, "eat"), listje, "fDR", 0, -0.05, -0.03, 0, 0, 0); if (u.kid) { const w = wt(A, "care"), k = u.kid; k.visible = w > 0.35; if (k.visible) { const [q, p] = modelOf(u.B.chest), c = sin(t * 1.1); k.position.set(-0.03, 0.3 + 0.012 * c, -0.5).multiplyScalar(u.sc); k.rotation.set(0.12, 0.35 + 0.08 * c, 0.1, "YXZ"); k.scale.setScalar(smooth(0.35, 0.8, w)); u.kidAnim(k, { act: "held" }, dt); } } } });
  return S;
}
const listje = () => { const g = new THREE.Group(), R = rng(3), st = new THREE.MeshStandardMaterial({ color: "#6a7a34", roughness: 0.8 }), lf = [0, 1, 2].map((i) => new THREE.MeshStandardMaterial({ color: ["#4f8a2c", "#6aa23a", "#3f7426"][i], roughness: 0.6, side: 2 })); for (let i = 0; i < 5; i++) { const a = V3(0.05, 0, 0), e = V3(-0.3 - R() * 0.08, 0.05 + (R() - 0.5) * 0.22, (R() - 0.5) * 0.2), cv = new THREE.QuadraticBezierCurve3(a, V3(-0.12, 0, 0), e), m = new THREE.Mesh(new THREE.TubeGeometry(cv, 6, 0.005, 5), st); m.castShadow = true; g.add(m); for (let j = 0; j < 8; j++) { const p = cv.getPoint(0.4 + j * 0.085), G = new THREE.SphereGeometry(1, 6, 4).scale(0.052, 0.0025, 0.021).translate(-0.05, 0, 0).rotateY((j & 1 ? 1 : -1) * 0.8).rotateX(R() * 2).translate(p.x, p.y, p.z), l = new THREE.Mesh(G, lf[(i + j) % 3]); l.castShadow = true; g.add(l); } } return g; };
const gsedi = (o) => o.b(0, 0.225, 0.2, 1.02).s(0.0, -0.05).lr(1, 0.33, 0.1, -0.33, 0.7, 1, -0.35, 0.1, -0.45, 0, 0.1);
const GPOSE = {
  /* po členkih: zapestje je dvignjeno, prsti spodvihani */
  walk(o, t, A) { const mv = hodi(o, A, { St: 1.15, lift: 0.1, fl: 2, f: [0.3, 0.178, -0.3, 0.6, 0.1, 1, -1.35, 0, 1.55], h: [0.185, 0.085, 0.44, 0.6, 0.2, -1] }); o.b(0, 0.745 + 0.012 * A.bob, 0.4, 0.02, 0.04 * A.sw).s(0.02, 0.02, -0.05 * A.sw, 0.03 * A.sw).h((1 - mv) * 0.45 * sin(t * 0.45), -0.02 + 0.03 * A.bob).f(0); },
  sit(o, t) { gsedi(o).h(0.5 * sin(t * 0.4), 0).f(0).lr(0, 0.29, 0.42, -0.36, 1, -0.2, 0.4, -0.5, 0.2, -0.3, 0.6); },
  eat(o, t) { const c = (t * 0.3) % 1, a = pulse(c, 0.04, 0.2, 0.4, 0.56), ch = smooth(0.25, 0.4, c) * (0.5 + 0.5 * sin(t * 9)); gsedi(o).h(0.1 * sin(t * 0.6) * (1 - a), -0.08 - 0.08 * a).f(0.55 * pulse(c, 0.14, 0.2, 0.27, 0.34) + 0.35 * ch).l(0, lerp(0.3, 0.2, a), lerp(0.5, 0.78, a), lerp(-0.42, -0.44, a), 1, -0.4, 0.3, 0.5, lerp(0.5, 0.85, a), -1.2, 1.5).l(1, 0.27, 0.42, -0.36, 1, -0.2, 0.4, -0.5, 0.25, -0.3, 0.6); },
  /* vzravna se in izmenično tolče po prsih, vmes zahuka */
  show(o, t) { const c = (t * 0.19) % 1, bt = pulse(c, 0.06, 0.12, 0.72, 0.8), p = t * 15, a = max(0, sin(p)) * bt, b = max(0, -sin(p)) * bt, k = pulse(c, 0.78, 0.84, 0.94, 1), y = 0.62 + 0.02 * sin(p * 0.5); o.b(0, y, 0.12, 1.12 + 0.03 * sin(p)).s(0.08, 0.1, 0.05 * (a - b)).h(0.12 * sin(t * 1.3), 0.12 + 0.12 * k).f(0.2 * bt + 0.9 * k, 0, 0, 0.6).lr(1, 0.26, 0.085, 0.1, 0.8, 0.1, -1, 0, -0.45, 0, 0.1);
    const L = lerp; o.l(0, L(0.36, L(0.36, 0.285, a), bt), L(0.95, L(1.1, 1.0, a), bt), L(-0.3, L(-0.62, -0.345, a), bt), 1, -0.3 + 0.2 * bt, 0.3, L(-0.2, 0.1, bt), L(0.3, 1.25, bt), L(0, -1.35, bt), 0.35).l(1, L(0.36, L(0.36, 0.285, b), bt), L(0.95, L(1.1, 1.0, b), bt), L(-0.3, L(-0.62, -0.345, b), bt), 1, -0.3 + 0.2 * bt, 0.3, L(-0.2, 0.1, bt), L(0.3, 1.25, bt), L(0, -1.35, bt), 0.35); },
  /* pestuje: mladič v naročju, z desnico ga boža */
  care(o, t) { const c = sin(t * 1.1), k = sin(t * 1.7); gsedi(o).b(0, 0.225, 0.2, 0.98 + 0.02 * c).h(0.12 + 0.08 * sin(t * 0.5), -0.55 + 0.05 * c, 0.1 * c).f(0.05, 0.4, 0, 0.3).l(1, 0.14, 0.42, -0.62, 1, -0.2, 0.2, 0.05, 1.35, -0.5, 0.5).l(0, 0.21, 0.66 + 0.05 * k, -0.52 + 0.02 * k, 1, 0.1, 0.3, 0.2, 0.7, -1.0, 0.4); },
  /* spi na trebuhu, brada na prekrižanih podlahteh */
  sleep(o, t) { const b = 0.014 * sin(t * 1.3); o.b(0, 0.31, 0.42, -0.4).s(-0.14, -0.14 + b).h(0.45, -0.2, 0.3).f(0, 1.4, 0, 0).l(0, -0.02, 0.09, -0.78, 1, 0.05, 0.25, 0, 1.25, 0, 0.3).l(1, -0.02, 0.1, -0.66, 1, 0.05, 0.25, 0, 1.25, 0, 0.3).lr(1, 0.36, 0.09, 0.34, 0.8, 0.5, -1, 0, -0.5, 0, 0.2); },
  held(o, t) { o.b(0, 0.25, 0.3, 0.75).s(-0.12, -0.1).h(0.25 * sin(t * 0.7), 0.2).f(0.05, 0.2 + 0.2 * sin(t * 0.4), 0, 0).lr(0, 0.22, 0.48 + 0.03 * sin(t * 1.3), -0.42, 1, -0.2, 0.3, 0.6, 0.3, -0.4, 0.6).lr(1, 0.28, 0.22, -0.12, 1, 0.6, -0.4, 0.6, -0.4, 0, 0.4); },
};

/* ===========================================================
   LENIVEC: dolga kuštrava dlaka, trije kremplji, nasmejan obraz; vedno visi pod vejo
   =========================================================== */
function lenivecSkin(y0) {
  const H = y0 ? 1.4 : 1.12, hc = [0.455, -0.385], h = (x, y, z) => [x * H, hc[0] + y * H, hc[1] + z * H], h2 = (y, z) => h(0, y, z).slice(1), G = y0 ? { fur: "#a89472", dark: "#7c6a4c", lt: "#d9c8a2", face: "#eadcbc", strip: "#5a4630", alg: "#a89472" } : { fur: "#8f7f5e", dark: "#64563c", lt: "#cdbc94", face: "#e6d6b2", strip: "#46351f", alg: "#7f8a48" };
  const D = { k: 0.6, pel: [0.4, 0.2], sp1: [0.41, 0.07], chest: [0.41, -0.07], nk: [[0.42, -0.18], [0.43, -0.25]], head: h2(-0.01, 0.055), hc, jaw: h2(-0.03, -0.01), jawE: h2(-0.05, -0.08), ear: h(0.07, 0.0, 0.03), earE: h(0.09, 0.0, 0.03), tail: [[0.41, 0.275], [0.4, 0.32]], tw: 0.03,
    f: [[0.095, 0.395, -0.12], [0.135, 0.2, -0.085], [0.11, 0.02, -0.13], [0.11, 0.016, -0.168], [0.11, 0.01, -0.24]], h: [[0.08, 0.38, 0.19], [0.125, 0.215, 0.12], [0.1, 0.035, 0.19], [0.1, 0.018, 0.145], [0.1, 0.01, 0.07]] };
  const S = ogrodje(D);
  S.el("body", [0, 0.4, -0.06], [0.105, 0.1, 0.12], 0.05).rc("body", [0, 0.395, -0.02], [0, 0.39, 0.14], 0.108, 0.104, 0.06).el("body", [0, 0.39, 0.19], [0.095, 0.094, 0.085], 0.05).rc("body", [0, 0.41, -0.12], h(0, -0.005, 0.03), 0.078, 0.062, 0.05).rc("tail", [0, 0.41, 0.26], [0, 0.4, 0.31], 0.026, 0.018, 0.02);
  S.rc("fl", D.f[0], D.f[1], 0.047, 0.036, 0.045).rc("fl", D.f[1], D.f[2], 0.038, 0.025, 0.02).el("fl", [0.11, 0.018, -0.148], [0.023, 0.017, 0.03], 0.015); S.rc("hl", D.h[0], D.h[1], 0.052, 0.04, 0.045).rc("hl", D.h[1], D.h[2], 0.04, 0.026, 0.02).el("hl", [0.1, 0.02, 0.165], [0.023, 0.018, 0.034], 0.015);
  S.el("head", h(0, 0.003, 0.004), [0.076 * H, 0.071 * H, 0.071 * H], 0.02).el("head", h(0, -0.02, -0.047), [0.045 * H, 0.037 * H, 0.036 * H], 0.028 * H).el("head", h(0.034, -0.02, -0.03), [0.034 * H, 0.034 * H, 0.034 * H], 0.02 * H).el("head", h(0, -0.009, -0.081), [0.0165 * H, 0.012 * H, 0.011 * H], 0.01 * H); S.rc("head", h(0, -0.0395, -0.03), h(0, -0.0395, -0.085), 0.004 * H, 0.0034 * H, 0.003 * H, { sub: 1, sx: 4 }); const cav = S.P[S.P.length - 1].f; S.el("jaw", h(0, -0.041, -0.036), [0.034 * H, 0.0165 * H, 0.034 * H], 0.01, { g: 1 }).el("jaw", h(0, -0.025, -0.05), [0.05 * H, 0.0125 * H, 0.05 * H], 0.003, { g: 1, sub: 1 });
  const er = 0.0112 * H, ep = eyes(S, h(0.034, 0.008, -0.062), [0.32, 0.02, -1], er, 0.3, { c: "#4a2a14", c2: "#1c0e06", pu: 0.72, ir: 1.2, w: "#4a3626", lid: G.strip, rim: "#1c120a" });
  S.paint = (p, x, y, z, nx, ny, nz, c, cw) => {
    const ax = abs(x), w1 = n3(x * 18, y * 18, z * 18), w2 = n3(x * 60, y * 60, z * 60), hd = c === "head" || c.startsWith("ear"), leg = (cw.flR || 0) + (cw.flL || 0) + (cw.hlR || 0) + (cw.hlL || 0); p.lg = leg; p.f = -0.05; if (p.g === 1) { set(p, G.face); const k = smooth(-0.0425, -0.0405, (y - hc[0]) / H); mix(p.a, "#4a2220", k); p.fu = 0.6 * (1 - k); return; }
    set(p, G.fur); mix(p.a, G.dark, clamp(0.3 - w1 * 0.7, 0, 1) * 0.6); mix(p.a, G.lt, clamp(w1 * 0.8 + w2 * 0.3, 0, 1) * 0.5); mix(p.a, G.alg, smooth(0.1, 0.8, ny) * clamp(0.5 + w1, 0, 1) * 0.55 * (1 - leg)); mix(p.a, G.lt, smooth(-0.3, -0.9, ny) * (1 - leg) * 0.4); if (leg > 0.4) mix(p.a, G.lt, smooth(0.12, 0.04, y) * 0.5);
    if (hd) { const X = ax / H, Y = (y - hc[0]) / H, Z = (z - hc[1]) / H, k = smooth(0.061, 0.054, hypot(X * 0.9, Y * (Y > 0 ? 1.25 : 0.95)) + w2 * 0.0015) * smooth(-0.005, -0.028, Z); mix(p.a, G.dark, smooth(0.02, 0.06, Y) * 0.5); mix(p.a, G.face, k); p.fu = 1 - k * 0.4;
      const sx = X - 0.03, ln = Y - 0.008 + sx * 0.55; p.b = C(G.strip); p.f = X > 0.018 ? (0.0135 * smooth(0.016, 0.032, X) * smooth(0.075, 0.06, X) - abs(ln) + w2 * 0.0014) * H : -1; if (Z > -0.02) p.f = min(p.f, (-0.012 - Z) * H * 0.5);
      const mz = smooth(0.03, 0.02, hypot(X * 0.85, (Y + 0.014) * 1.05)) * smooth(-0.06, -0.07, Z); mix(p.a, "#b89a74", mz * 0.55); const ns = smooth(0.0165, 0.0135, hypot(X * 0.95, (Y + 0.008) * 1.35)) * smooth(-0.075, -0.082, Z); mix(p.a, "#17100e", ns); p.gl = ns * 0.6; p.fu *= 1 - ns; if (ns > 0.2) p.f = -1;
      if (Z < -0.028 && X < 0.05 && Y < -0.018) { const sm = 0.0019 * H * smooth(0.05, 0.044, X) - abs(Y - (-0.039 + 11 * max(0, X - 0.008) ** 2)) * H; if (sm > -0.004) { p.f = sm; p.b = C("#3a2416"); } } const q = Z < -0.03 ? smooth(0.002, 0.0006, abs(cav(x, y, z))) : 0; mix(p.a, "#4a2220", q); mix(p.a, "#140c08", smooth(1.35, 1.1, hypot(ax - ep.x, y - ep.y, z - ep.z) / er)); } p.f = clamp(p.f, -0.05, 0.05);
  };
  S.mesh([-0.092 * H, hc[0] - 0.08 * H, hc[1] - 0.105 * H, 0.092 * H, hc[0] + 0.085 * H, hc[1] + 0.055 * H], 0.0068 * H); S.mesh([-0.17, 0.2, hc[1] + 0.055 * H - 0.014, 0.17, 0.545, 0.34], [0.0138, 0.0138, 0.015]);
  { const b = (a, q) => [-q[0], a[1], a[2], q[0], q[1], q[2]]; S.mesh(b([0.06, -0.006, -0.2], [0.19, 0.216, -0.03]), [0.0098, 0.0135, 0.0098]); S.mesh(b([0.05, -0.006, 0.07], [0.185, 0.216, 0.24]), [0.01, 0.0135, 0.0102]); } S.mesh([-0.045 * H, hc[0] - 0.066 * H, hc[1] - 0.08 * H, 0.045 * H, hc[0] - 0.02 * H, hc[1] + 0.005], 0.0066 * H, 1);
  S.later.forEach((f) => f()); S.kape(0.039, 0.0425); const R = rng(31);
  /* trije dolgi ukrivljeni kremplji na vsaki taci */
  for (const s of [1, -1]) for (const [b, x, y, z] of [["fD", 0.11, 0.016, -0.168], ["hD", 0.1, 0.018, 0.14]]) for (let i = -1; i <= 1; i++) S.tube([[x + i * 0.0145, y, z + 0.008], [x + i * 0.0165, y + 0.006, z - 0.032], [x + i * 0.0175, y - 0.006, z - 0.068], [x + i * 0.0175, y - 0.045, z - 0.092]].map((p) => V3(p[0] * s, p[1], p[2])), (t) => 0.0092 * (1 - t ** 1.8 * 0.85), (t) => (t < 0.12 ? "#6a5a3e" : t < 0.7 ? "#d9c9a2" : "#efe4c6"), b + (s > 0 ? "R" : "L"), { n: 9, seg: 6, gl: 0.35, up: V3(1, 0, 0) });
  /* kuštrava dlaka: pri visenju pada od trebuha proti hrbtu */
  for (let i = 0; i < 210; i++) { const s = R() < 0.5 ? 1 : -1, an = R() * PI, z = lerp(-0.2, 0.27, R()); tuft(S, [s * sin(an) * 0.3, 0.395 + cos(an) * 0.3, z], [-s * sin(an), -cos(an), 0], V3(s * (0.25 + 0.35 * cos(an)), 0.75, 0.35), 0.085 * (0.65 + R() * 0.7), 0.0118, 0.019 * (0.25 + R()), R() < 0.5 ? 0.18 : -0.22); }
  udlake(S, R, 36, D.f[0], D.f[1], 0.08, 0.075, 0.0108, 0.014, 0.14); udlake(S, R, 38, D.f[1], [0.112, 0.045, -0.125], 0.07, 0.07, 0.01, 0.014, 0.14); udlake(S, R, 32, D.h[0], D.h[1], 0.09, 0.075, 0.0108, 0.014, 0.14); udlake(S, R, 32, D.h[1], [0.102, 0.06, 0.18], 0.07, 0.068, 0.01, 0.014, 0.14);
  for (let i = 0; i < 150; i++) { const a = lerp(-2.6, 2.6, R()), z = lerp(-0.03, 0.05, R()), u = [sin(a), cos(a)]; tuft(S, h(u[0] * 0.3, u[1] * 0.3, z), [-u[0], -u[1], 0], V3(u[0] * 0.5, u[1] * 0.5 - 0.35, 0.9), 0.04 * H, 0.0068 * H, 0.012 * R() + 0.004, R() < 0.5 ? 0.18 : -0.18); }
  Object.assign(S.info, { mouth: h(0, -0.041, -0.085), St: 0.34, br: 1.1, jw: 0.4, lo: 0.72, lc: -0.7, ear: 0, blend: 1.8, pick: (a, v) => (a === "sleep" ? "sleep" : a === "climb" || v > 0.03 ? "climb" : a === "cling" ? "cling" : "hang"), poses: LPOSE,
    root(m, A, t) { m.userData.B.root.rotation.z = 0.03 * sin(t * 0.7); }, after(m, A, t, dt, O) { const u = m.userData, k = u.kid; if (k) { k.position.set(0, O[1] + 0.075, 0.13).multiplyScalar(u.sc); k.rotation.set(0.1, 0, 0.03 * sin(t * 0.7)); u.kidAnim(k, { act: "cling", look: 0.5 * sin(t * 0.35) }, dt); } } });
  return S;
}
const HK = [1.35, 1.5, 0, 0.35];   // krempelj čez vejo
const LPOSE = {
  /* visi: trebuh gor, glava pokonci gleda naokoli; vsake toliko počasi iztegne roko */
  hang(o, t) { const c = (t * 0.07) % 1, k = pulse(c, 0.3, 0.45, 0.6, 0.75); o.b(0, -0.43 + 0.006 * sin(t * 0.8), 0.17, 0.1, 0, PI).s(-0.06, -0.1).h(0.95 * sin(t * 0.27), 0.05 + 0.05 * sin(t * 0.4), 0.15 * sin(t * 0.33)).f(0.06, 0.12).v(0, 0.078, -0.045, -0.2, 1, -0.3, 0.3, ...HK).v(1, lerp(0.078, 0.2, k), lerp(-0.045, -0.24 + 0.03 * sin(t * 1.6), k), lerp(-0.1, -0.36, k), 1, -0.3, 0.3, lerp(1.35, 0.7, k), lerp(1.5, 0.2, k), 0, lerp(0.35, 0.1, k)).v(2, 0.078, -0.045, 0.2, 1, -0.2, -0.4, ...HK).v(3, 0.078, -0.045, 0.29, 1, -0.2, -0.4, ...HK).t(-0.3, 0, PI, 0); },
  climb(o, t, A) { const p = A.ph, w = (i) => { const q = (p + [0, 0.5, 0.25, 0.75][i]) % 1, st = q < 0.72, a = st ? q / 0.72 : (q - 0.72) / 0.28; return [(st ? lerp(-0.5, 0.5, a) : lerp(0.5, -0.5, smooth(0, 1, a))) * 0.245, st ? 0 : sin(a * PI)]; }; o.b(0, -0.42 + 0.008 * cos(p * 2 * TAU), 0.17, 0.12, 0.05 * sin(p * TAU), PI + 0.06 * sin(p * TAU)).s(-0.04, -0.08, 0.05 * sin(p * TAU)).h(0.45 * sin(t * 0.3), 0.15, 0).f(0.05, 0.05); for (let i = 0; i < 4; i++) { const [z, up] = w(i), f = i < 2; o.v(i, 0.078 + 0.05 * up, -0.045 + 0.035 * up - 0.03 * up, (f ? -0.2 : 0.24) + z, 1, -0.3, f ? 0.3 : -0.4, 1.35 - 0.3 * up, 1.5 - 0.5 * up, 0, 0.35 - 0.5 * up); } o.t(-0.3, 0, PI, 0); },
  /* spi: zvit, glava na prsih, veke zaprte */
  sleep(o, t) { const b = 0.01 * sin(t * 0.9); o.b(0, -0.41 + b, 0.13, 0.42, 0, PI).s(-0.3, -0.4 + b).h(-0.95, -0.25, -0.15).f(0, 1.4, 0, 0).v(0, 0.078, -0.045, -0.1, 1, -0.3, 0.3, ...HK).v(1, 0.078, -0.045, -0.02, 1, -0.3, 0.3, ...HK).v(2, 0.078, -0.045, 0.1, 1, -0.2, -0.4, ...HK).v(3, 0.078, -0.045, 0.18, 1, -0.2, -0.4, ...HK).t(-0.3, 0, PI, 0); },
  /* mladič leži na maminem trebuhu in se je oklepa */
  cling(o, t) { o.b(0, 0.13 + 0.004 * sin(t * 1.4), 0.16, 0.06).s(0.0, 0.05).h(0.25 * sin(t * 0.5), 0.12, 0.12 * sin(t * 0.37)).f(0.05, 0.15).lr(0, 0.2, 0.05, -0.2, 1, 0.4, 0.3, -0.5, 0.3, 0.6, 0.2).lr(1, 0.19, 0.03, 0.14, 1, 0.5, -0.4, -0.4, -0.2, 0.6, 0.2).t(-0.3, 0, 0, 0); },
};

const F = (o) => ({ s: 6, rim: 0.6, n: 0.008, ...o }), kidOf = (g, k) => { k.userData.isKid = true; g.add(k); g.userData.kid = k; g.userData.kidAnim = animPrim; return g; };
const mkOpica = (y) => { const s = y ? 0.78 : 1.35; return make("opica", template("dOpi" + !!y, () => opicaSkin(!!y), F({ s: 6.5 })), s, { r: 0.18 * s, h: 0.68 * s, len: 0.75 * s, young: !!y }); };
const mkGorila = (y) => { const s = y ? 0.46 : 1.08; return make("gorila", template("dGor" + !!y, () => gorilaSkin(!!y), F({ s: 2.6, n: 0.016, d: 0.75, rim: 0.9 })), s, { r: 0.48 * s, h: 1.5 * s, len: 1.35 * s, young: !!y }); };
const mkLeni = (y) => { const s = y ? 0.7 : 1.45; return make("lenivec", template("dLen" + !!y, () => lenivecSkin(!!y), F({ s: 5, d: 0.8, n: 0.01 })), s, { r: 0.2 * s, h: 0.56 * s, len: 0.8 * s, young: !!y, hang: true }); };
export const ANIMALS = {
  opica: { make: (o = {}) => mkOpica(o.young), move: "walk", speed: 0.9, acts: ["eat", "hang", "groom", "sleep"] },
  /* odrasla gorila ima svojega mladiča v naročju (viden le pri dejanju care) */
  gorila: { make: (o = {}) => (o.young ? mkGorila(1) : kidOf(mkGorila(0), mkGorila(1))), move: "walk", speed: 0.95, acts: ["eat", "show", "care", "sleep"] },
  /* kid:true = mama z mladičem na trebuhu; lenivec vedno visi: y skupine = vrh veje */
  lenivec: { make: (o = {}) => (o.young ? mkLeni(1) : o.kid ? kidOf(mkLeni(0), mkLeni(1)) : mkLeni(0)), move: "climb", speed: 0.09, acts: ["hang", "climb", "sleep"] },
};
