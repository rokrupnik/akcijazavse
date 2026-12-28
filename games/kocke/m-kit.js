/* ===========================================================
   KOCKOGRAD — orodje za modele.
   Vsak model je ena sama mreža (barve, sijaj in luči so v ogliščih)
   na lastnem okostju, zato je en model = en klic izrisa (+ steklo).
   Kost 0 ne premika ničesar: v njeni matriki potujejo podatki
   primerka (barva laka, luči, blato, svetloba kocke).
   =========================================================== */
import { THREE, TAU, lerp, clamp, smooth, damp } from "../sokol/core.js";
export { THREE, TAU, lerp, clamp, smooth, damp };
const { sin, cos, abs, min, max, hypot, PI, sign, floor } = Math;
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _c = new THREE.Color();
export const lin = (c) => (Array.isArray(c) ? c : (_c.set(c), [_c.r, _c.g, _c.b]));
export const mixc = (a, b, t) => { a = lin(a); b = lin(b); return [0, 1, 2].map((i) => lerp(a[i], b[i], t)); };

/* ---- snovi: r hrapavost, m kovina, px moč pik, ps pik na meter, d koliko se prime blato, p lak (1, 2), e kanal luči, k moč, g potemnitev spodaj ---- */
const PRE = {
  paint: { r: 0.2, m: 0.05, px: 0.03, ps: 16, d: 1, p: 1, g: 0.1 }, paint2: { r: 0.22, m: 0.05, px: 0.03, ps: 16, d: 1, p: 2, g: 0.1 }, lak: { r: 0.22, m: 0.05, px: 0.03, ps: 16, d: 1, g: 0.08 },
  plast: { r: 0.62, m: 0, px: 0.09, ps: 32, d: 0.8, g: 0.12 }, gum: { r: 0.86, m: 0, px: 0.14, ps: 32, d: 1, g: 0 }, chrome: { r: 0.14, m: 0.95, px: 0.02, ps: 16, d: 0.4, g: 0 }, metal: { r: 0.36, m: 0.75, px: 0.08, ps: 32, d: 0.7, g: 0.06 },
  cloth: { r: 0.88, m: 0, px: 0.09, ps: 32, d: 0, g: 0.12 }, skin: { r: 0.62, m: 0, px: 0.035, ps: 32, d: 0, g: 0.04 }, hair: { r: 0.6, m: 0, px: 0.13, ps: 32, d: 0, g: 0.14 }, fur: { r: 0.9, m: 0, px: 0.13, ps: 24, d: 0, g: 0.12 }, wool: { r: 0.98, m: 0, px: 0.16, ps: 14, d: 0, g: 0.1 },
  leather: { r: 0.5, m: 0, px: 0.1, ps: 32, d: 0, g: 0.12 }, wood: { r: 0.72, m: 0, px: 0.16, ps: 24, d: 0.3, g: 0.08 }, gloss: { r: 0.12, m: 0, px: 0, ps: 1, d: 0, g: 0 }, flat: { r: 0.8, m: 0, px: 0, ps: 1, d: 0, g: 0 }, stone: { r: 0.88, m: 0, px: 0.2, ps: 16, d: 0.3, g: 0.1 },
  lamp: { r: 0.12, m: 0, px: 0.03, ps: 32, d: 0, e: 1, k: 3, g: 0 }, glass: { r: 0.05, m: 0, px: 0, ps: 1, d: 0.35, g: 0 },
};
export const S = (pre, c = "#ffffff", o) => ({ ...PRE[pre], c: lin(c), ...o });
/* kanali luči (u.ch): 1 žarometi, 2 zadnje, 3 zavorne, 4 levi smernik, 5 desni smernik, 6 vedno sveti / okras, 7 pogon (plamen, sirena) */
export const CH = { head: 1, tail: 2, brake: 3, left: 4, right: 5, on: 6, fx: 7 };

const FONT = { A: "010101111101101", B: "110101110101110", C: "011100100100011", D: "110101101101110", E: "111100110100111", F: "111100110100100", G: "011100101101011", H: "101101111101101", I: "111010010010111", J: "001001001101010", K: "101101110101101", L: "100100100100111", M: "101111111101101", N: "110101101101101", O: "010101101101010", P: "110101110100100", R: "110101110101101", S: "011100010001110", T: "111010010010010", U: "101101101101111", V: "101101101101010", X: "101101010101101", Y: "101101010010010", Z: "111001010100111", 0: "111101101101111", 1: "010110010010111", 2: "110001010100111", 3: "110001010001110", 4: "101101111001001", 5: "111100110001110", 6: "011100111101111", 7: "111001010010010", 8: "111101111101111", 9: "111101111001110", "-": "000000111000000", " ": "000000000000000", "+": "000010111010000", "!": "010010010000010" };

/* ===========================================================
   GRADITELJ
   =========================================================== */
const _p = V3(), _n = V3(), _a = V3(), _b = V3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
export const TR = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), V3(sx, sy, sz));
export class Build {
  /* bones: { ime: [starš, x, y, z] } v mirovanju, y navzgor, model gleda v −Z */
  constructor(bones) { this.bones = [["_", null, 0, 0, 0], ...Object.entries(bones).map(([k, v]) => [k, ...v])]; this.bi = {}; this.bones.forEach((b, i) => (this.bi[b[0]] = i)); this.L = {}; this.lay = "body"; this.st = []; this.M = null; this.warp = null; this.bone = "root"; }
  layer(n, fn) { const o = this.lay; this.lay = n; fn(); this.lay = o; return this; }
  at(m, fn) { const o = this.M; this.M = o ? o.clone().multiply(m) : m; fn(); this.M = o; return this; }
  on(bone, fn) { const o = this.bone; this.bone = bone; fn(); this.bone = o; return this; }
  bend(f, fn) { const o = this.warp; this.warp = f; fn(); this.warp = o; return this; }
  sym(fn) { fn(1, "R"); fn(-1, "L"); return this; }
  get g() { return this.L[this.lay] || (this.L[this.lay] = { p: [], n: [], c: [], a: [], b: [], w: [], j: [], i: [] }); }
  /* oglišče: položaj, normala, snov, barvni množitelj, uteži [[kost, utež] …] */
  v(P, N, s, k = 1, w = null, col = null) {
    const g = this.g; _p.copy(P); _n.copy(N);
    if (this.warp) { const h = 1e-3, q = this.warp(_p.clone()), J = [V3(h, 0, 0), V3(0, h, 0), V3(0, 0, h)].map((d) => this.warp(_p.clone().add(d)).sub(q).divideScalar(h)); const n = V3().addScaledVector(V3().crossVectors(J[1], J[2]), _n.x).addScaledVector(V3().crossVectors(J[2], J[0]), _n.y).addScaledVector(V3().crossVectors(J[0], J[1]), _n.z); if (J[0].dot(V3().crossVectors(J[1], J[2])) < 0) n.negate(); _p.copy(q); _n.copy(n); }
    if (this.M) { _p.applyMatrix4(this.M); _n.transformDirection(this.M); } _n.normalize();
    g.p.push(_p.x, _p.y, _p.z); g.n.push(_n.x, _n.y, _n.z); const c = col || s.c; g.c.push(c[0] * k, c[1] * k, c[2] * k);
    g.a.push(s.r, s.m, s.e || 0, s.p || 0); g.b.push(s.px, s.ps, s.d, s.k || 0);
    const W = w || [[this.bone, 1]]; for (let i = 0; i < 2; i++) { const q = W[i]; g.j.push(q ? this.bi[q[0]] ?? this.no(q[0]) : 0); g.w.push(q ? q[1] : 0); } g.j.push(0, 0); g.w.push(0, 0);
    return g.p.length / 3 - 1;
  }
  no(b) { throw new Error("kocke: ni kosti " + b); }
  /* trikotnik; smer obrne sam po normalah */
  t(a, b, c) { const g = this.g, P = g.p, N = g.n; const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2]; const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (nx * nx + ny * ny + nz * nz < 1e-18) return; const d = nx * (N[a * 3] + N[b * 3] + N[c * 3]) + ny * (N[a * 3 + 1] + N[b * 3 + 1] + N[c * 3 + 1]) + nz * (N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2]); if (d < 0) g.i.push(a, c, b); else g.i.push(a, b, c); }
  quad(a, b, c, d) { this.t(a, b, c); this.t(a, c, d); }

  /* zaobljen šesterec iz 8 oglišč (bit 1 = +x, 2 = +y, 4 = +z): notranji lik, razširjen za r */
  hex(s, C, r = 0.02, seg = 1, o = {}) {
    const ctr = C.reduce((a, p) => a.add(p), V3()).multiplyScalar(1 / 8), F = [];
    let me = 1e9; for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) me = min(me, C[i].distanceTo(C[i | b])); r = max(min(r, me * 0.48), 1e-5);
    for (let a = 0; a < 3; a++) for (let q = 0; q < 2; q++) { const b = 1 << a, u = 1 << ((a + 1) % 3), v = 1 << ((a + 2) % 3), k = q ? b : 0, c = [k, k | u, k | u | v, k | v], n = V3().crossVectors(_a.subVectors(C[c[2]], C[c[0]]), _b.subVectors(C[c[3]], C[c[1]])).normalize(), m = V3(); for (const i of c) m.addScaledVector(C[i], 0.25); if (n.dot(_a.subVectors(m, ctr)) < 0) n.negate(); F.push({ c, n, d: n.dot(m) - r }); }
    const Q = C.map((p, i) => { const f = [0, 1, 2].map((a) => F[a * 2 + ((i >> a) & 1)]), D = f[0].n.dot(_a.crossVectors(f[1].n, f[2].n)); if (abs(D) < 1e-4) return p.clone(); return V3().addScaledVector(V3().crossVectors(f[1].n, f[2].n), f[0].d / D).addScaledVector(V3().crossVectors(f[2].n, f[0].n), f[1].d / D).addScaledVector(V3().crossVectors(f[0].n, f[1].n), f[2].d / D); });
    const y0 = min(...C.map((p) => p.y)), y1 = max(...C.map((p) => p.y)), gr = s.g || 0, wf = o.w, c2 = s.c2 && lin(s.c2);
    const put = (i, n) => { const P = V3().copy(Q[i]).addScaledVector(n, r), t = clamp((P.y - y0) / (y1 - y0 || 1), 0, 1); return this.v(P, n, s, 1 - gr * (1 - t), wf ? wf(P) : null, c2 ? mixc(c2, s.c, t) : null); };
    for (const f of F) { const q = f.c.map((i) => put(i, f.n)); this.quad(...q); }
    const mid = (n, m, t) => V3().copy(n).lerp(m, t).normalize();
    for (let a = 0; a < 3; a++) for (let i = 0; i < 8; i++) if (!(i & (1 << a))) { const j = i | (1 << a), b = (a + 1) % 3, c = (a + 2) % 3, f = F[b * 2 + ((i >> b) & 1)].n, g = F[c * 2 + ((i >> c) & 1)].n; let p0 = put(i, f), q0 = put(j, f); for (let k = 1; k <= seg; k++) { const n = mid(f, g, k / seg), p1 = put(i, n), q1 = put(j, n); this.quad(p0, q0, q1, p1); p0 = p1; q0 = q1; } }
    for (let i = 0; i < 8; i++) { const [x, y, z] = [0, 1, 2].map((a) => F[a * 2 + ((i >> a) & 1)].n), G = []; for (let u = 0; u <= seg; u++) { G.push([]); for (let v = 0; v <= seg - u; v++) G[u].push(put(i, V3().addScaledVector(x, u).addScaledVector(y, v).addScaledVector(z, seg - u - v).normalize())); } for (let u = 0; u < seg; u++) for (let v = 0; v < seg - u; v++) { this.t(G[u][v], G[u + 1][v], G[u][v + 1]); if (v < seg - u - 1) this.t(G[u + 1][v], G[u + 1][v + 1], G[u][v + 1]); } }
    return this;
  }
  /* kvader: (x, y, z) središče; o: r zaobljenost, seg, rx ry rz, tx tz = merilo zgornje ploskve, bx = merilo spredaj (−z), sx sz = zamik vrha */
  box(s, x, y, z, w, h, d, o = {}) {
    const C = []; for (let i = 0; i < 8; i++) { const X = i & 1 ? 0.5 : -0.5, Y = i & 2 ? 0.5 : -0.5, Z = i & 4 ? 0.5 : -0.5, up = i & 2, fr = !(i & 4); C.push(V3(X * w * (up ? o.tx ?? 1 : 1) * (fr ? o.bx ?? 1 : 1) + (up ? o.sx || 0 : 0), Y * h * (fr ? o.by ?? 1 : 1) + (fr ? o.ly || 0 : 0), Z * d * (up ? o.tz ?? 1 : 1) + (up ? o.sz || 0 : 0))); }
    const m = TR(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0), wf = o.w; return this.at(m, () => this.hex(s, C, o.r ?? min(w, h, d) * 0.22, o.seg || 1, wf ? { w: (p) => wf(p.clone().applyMatrix4(m)) } : {}));
  }
  /* nosilec med dvema točkama: širina w (x), debelina d */
  beam(s, A, B, w, d, o = {}) { const a = V3(...A), b = V3(...B), l = a.distanceTo(b), m = new THREE.Matrix4(), y = b.clone().sub(a).normalize(), z = o.z ? V3(...o.z) : abs(y.z) > 0.94 ? V3(0, 1, 0) : V3(0, 0, 1), x = V3().crossVectors(y, z).normalize(); z.crossVectors(x, y); m.makeBasis(x, y, z).setPosition(a.add(b).multiplyScalar(0.5)); return this.at(m, () => this.box(s, 0, 0, 0, w, l + (o.e || 0), d, { r: o.r, tx: o.tx, tz: o.tz, seg: o.seg })); }
  /* plošča iz štirih točk (steklo, zastava): debelina th */
  pane(s, P, th = 0.012, o = {}) { const q = P.map((p) => V3(...p)), n = V3().crossVectors(q[2].clone().sub(q[0]), q[3].clone().sub(q[1])).normalize().multiplyScalar(th / 2), C = [q[0], q[1], q[3], q[2]], A = []; for (let i = 0; i < 8; i++) A.push(C[i & 3].clone().addScaledVector(n, i & 4 ? 1 : -1)); return this.hex(s, A, o.r ?? th * 0.4, 1); }

  /* izvlečen obris: točke [z, y], od x0 do x1, r = posnetje roba; o.ax "z": točke [x, y], globina po z */
  ext(s, P, x0, x1, r = 0.04, o = {}) {
    if (x0 > x1) [x0, x1] = [x1, x0]; r = min(r, (x1 - x0) * 0.49); const n = P.length, A = P.reduce((a, p, i) => { const q = P[(i + 1) % n]; return a + p[0] * q[1] - q[0] * p[1]; }, 0); if (A < 0) P = [...P].reverse();
    const EN = P.map((p, i) => { const q = P[(i + 1) % n], a = q[0] - p[0], b = q[1] - p[1], l = hypot(a, b) || 1; return [b / l, -a / l]; }), y0 = min(...P.map((p) => p[1])), y1 = max(...P.map((p) => p[1])), gr = s.g || 0, seg = o.seg || 3, zx = o.ax === "z", c2 = s.c2 && lin(s.c2);
    const X = (a, y, x) => (zx ? V3(a, y, x) : V3(x, y, a)), put = (a, y, x, na, ny, nx) => { const t = (y - y0) / (y1 - y0); return this.v(X(a, y, x), X(na, ny, nx), s, 1 - gr * (1 - t), null, c2 ? mixc(c2, s.c, t) : null); };
    const mit = P.map((p, i) => { const a = EN[(i + n - 1) % n], b = EN[i], k = 1 + a[0] * b[0] + a[1] * b[1]; return [(a[0] + b[0]) / max(k, 0.35), (a[1] + b[1]) / max(k, 0.35), a[0] * b[0] + a[1] * b[1]]; });
    const ins = P.map((p, i) => [p[0] - mit[i][0] * r, p[1] - mit[i][1] * r]), T = THREE.ShapeUtils.triangulateShape(ins.map((p) => new THREE.Vector2(...p)), []);
    for (const sd of o.one ? [o.one] : [-1, 1]) {
      const xe = sd > 0 ? x1 : x0, cap = ins.map((p) => put(p[0], p[1], xe, 0, 0, sd)); for (const t of T) this.t(cap[t[0]], cap[t[1]], cap[t[2]]);
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, ends = [[i, mit[i][2] > 0.76 ? mit[i] : EN[i]], [j, mit[j][2] > 0.76 ? mit[j] : EN[i]]].map(([q, N]) => { const l = hypot(N[0], N[1]); return [q, N[0] / l, N[1] / l]; }); let pr = null; for (let k = 0; k <= seg; k++) { const a = (k / seg) * PI / 2, cs = cos(a), sn = sin(a), row = ends.map(([q, na, ny]) => put(ins[q][0] + mit[q][0] * r * sn, ins[q][1] + mit[q][1] * r * sn, xe - sd * r * (1 - cs), na * sn, ny * sn, sd * cs)); if (pr) this.quad(pr[0], pr[1], row[1], row[0]); pr = row; } }
    }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, N = [[i, mit[i][2] > 0.76 ? mit[i] : EN[i]], [j, mit[j][2] > 0.76 ? mit[j] : EN[i]]], V = []; for (const [q, m] of N) { const l = hypot(m[0], m[1]); for (const x of [x0 + r, x1 - r]) V.push(put(P[q][0], P[q][1], x, m[0] / l, m[1] / l, 0)); } this.quad(V[0], V[1], V[3], V[2]); }
    return this;
  }
  /* vrtenina okoli osi (x privzeto): profil [[vzdolž, polmer] …]; ostri robovi se ločijo sami */
  rev(s, P, seg = 24, o = {}) {
    const ax = o.ax || "x", N = [], n = P.length; for (let i = 0; i < n - 1; i++) { const a = P[i + 1][0] - P[i][0], b = P[i + 1][1] - P[i][1], l = hypot(a, b) || 1; N.push([-b / l, a / l]); } const a0 = o.a0 || 0, a1 = o.a1 ?? TAU;
    const X = (l, a, r) => (ax === "x" ? V3(l, cos(a) * r, -sin(a) * r) : ax === "y" ? V3(sin(a) * r, l, -cos(a) * r) : V3(sin(a) * r, cos(a) * r, l));
    for (let i = 0; i < n - 1; i++) { const pick = (k, q) => { const m = N[q]; if (m && m[0] * N[i][0] + m[1] * N[i][1] > 0.7) { const x = m[0] + N[i][0], y = m[1] + N[i][1], l = hypot(x, y); return [x / l, y / l]; } return N[i]; }, A = pick(i, i - 1), B = pick(i + 1, i + 1), ss = P[i][2] || s; let p0, p1; for (let j = 0; j <= seg; j++) { const a = a0 + (a1 - a0) * j / seg, ca = X(0, a, 1), f = (q, m) => this.v(X(q[0], a, q[1]), V3().addScaledVector(ca, m[1]).add(X(m[0], 0, 0)), ss, 1, o.w ? o.w(X(q[0], a, q[1])) : null); const u = f(P[i], A), v = f(P[i + 1], B); if (j) this.quad(p0, p1, v, u); p0 = u; p1 = v; } }
    return this;
  }
  /* cev skozi točke */
  tube(s, pts, r, o = {}) {
    const cv = new THREE.CatmullRomCurve3(pts.map((p) => V3(...p)), !!o.closed, "catmullrom", o.ten ?? 0.5), n = o.n || pts.length * 4, m = o.seg || 8, R = typeof r === "function" ? r : () => r, up = V3(), T = V3(), A = V3(), B = V3(); let pr = null; cv.getTangent(0, T); up.set(0, 1, 0); if (abs(T.y) > 0.9) up.set(1, 0, 0);
    for (let i = 0; i <= n; i++) { const t = i / n, p = cv.getPoint(t); cv.getTangent(t, T); A.crossVectors(T, up).normalize(); B.crossVectors(A, T).normalize(); up.copy(B); const row = []; for (let k = 0; k <= m; k++) { const a = k / m * TAU, N = V3().addScaledVector(A, cos(a)).addScaledVector(B, sin(a)); row.push(this.v(p.clone().addScaledVector(N, R(t)), N, s, 1, o.w ? o.w(p, t) : null)); } if (pr) for (let k = 0; k < m; k++) this.quad(pr[k], pr[k + 1], row[k + 1], row[k]); pr = row; if (!o.closed && (i === 0 || i === n)) { const N = T.clone().multiplyScalar(i ? 1 : -1), c = this.v(p, N, s, 1, o.w ? o.w(p, t) : null), q = []; for (let k = 0; k <= m; k++) { const a = k / m * TAU; q.push(this.v(p.clone().addScaledVector(A, cos(a) * R(t)).addScaledVector(B, sin(a) * R(t)), N, s, 1, o.w ? o.w(p, t) : null)); } for (let k = 0; k < m; k++) this.t(c, q[k], q[k + 1]); } }
    return this;
  }
  ball(s, x, y, z, r, o = {}) { const g = new THREE.SphereGeometry(1, o.n || 14, o.m || 10), P = g.attributes.position, id = [], S3 = V3(1, o.sy ?? 1, o.sz ?? 1); for (let i = 0; i < P.count; i++) { const p = V3().fromBufferAttribute(P, i), q = p.clone().multiply(S3).multiplyScalar(r); id.push(this.v(q.add(V3(x, y, z)), p.clone().divide(S3).normalize(), s)); } const I = g.index.array; for (let i = 0; i < I.length; i += 3) this.t(id[I[i]], id[I[i + 1]], id[I[i + 2]]); g.dispose(); return this; }
  /* steber s prerezom zaobljenega pravokotnika skozi obroče { x, y, z, w, d, r, W: uteži, s: snov }; o.ax "z": obroči vzdolž z (w širina, d višina) */
  loft(s, R, o = {}) {
    const az = o.ax === "z", cs = o.cs || 1, dir = (q) => { const L = []; for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) for (let k = 0; k <= cs; k++) { const t0 = sx * sz > 0 ? k / cs : 1 - k / cs, a = t0 * PI / 2; L.push([sx, sz, cos(a) * sx, sin(a) * sz]); } return L; }, D = dir(), m = D.length, n = R.length, gr = s.g || 0;
    const ptOf = (q, d) => { const r = min(q.r ?? min(q.w, q.d) * 0.25, min(q.w, q.d) * 0.499), a = d[0] * (q.w / 2 - r) + d[2] * r, b = d[1] * (q.d / 2 - r) + d[3] * r; return az ? V3((q.x || 0) + a, (q.y || 0) + b, q.z) : V3((q.x || 0) + a, q.y, (q.z || 0) + b); };
    const rows = R.map((q) => D.map((d) => ptOf(q, d))), ids = [], y0 = o.y0 ?? min(...R.map((q) => q.y || 0)), y1 = o.y1 ?? max(...R.map((q) => q.y || 0));
    const sh = (p) => (gr && y1 > y0 ? 1 - gr * (1 - clamp((p.y - y0) / (y1 - y0), 0, 1)) : 1);
    for (let i = 0; i < n; i++) ids.push(D.map((d, k) => { const N = az ? V3(d[2], d[3], 0) : V3(d[2], 0, d[3]), T = _a.subVectors(rows[min(i + 1, n - 1)][k], rows[max(i - 1, 0)][k]); N.addScaledVector(T, -N.dot(T) / max(T.lengthSq(), 1e-9)).normalize(); const f = i === 0 || i === n - 1; if (f && !o.open) { const C = V3((R[i].x || 0), (R[i].y || 0), (R[i].z || 0)), e = C.clone().sub(V3(R[i ? n - 2 : 1].x || 0, R[i ? n - 2 : 1].y || 0, R[i ? n - 2 : 1].z || 0)).normalize(); N.addScaledVector(e, 0.8).normalize(); } return this.v(rows[i][k], N, R[i].s || s, sh(rows[i][k]) * (R[i].k ?? 1), R[i].W); }));
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < m; k++) this.quad(ids[i][k], ids[i][(k + 1) % m], ids[i + 1][(k + 1) % m], ids[i + 1][k]);
    if (!o.open) for (const e of [0, n - 1]) { const q = R[e], p = R[e ? n - 2 : 1], N = V3((q.x || 0) - (p.x || 0), (q.y || 0) - (p.y || 0), (q.z || 0) - (p.z || 0)).normalize(), c = V3(q.x || 0, q.y || 0, q.z || 0), id = rows[e].map((v) => this.v(v, N, q.s || s, sh(v) * (q.k ?? 1), q.W)), o0 = this.v(c, N, q.s || s, sh(c) * (q.k ?? 1), q.W); for (let k = 0; k < m; k++) this.t(o0, id[k], id[(k + 1) % m]); }
    return this;
  }
  /* napis iz pik: matrika m postavi ravnino (x desno, y gor, gleda v +z); h = višina črk */
  text(s, str, m, h, o = {}) { const u = h / 5, W = str.length * 4 - 1, th = o.th ?? 0.004; this.at(m, () => { [...str].forEach((c, i) => { const f = FONT[c] || FONT[" "]; for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if (f[y * 3 + x] === "1") { let e = x; while (e < 2 && f[y * 3 + e + 1] === "1") e++; const w = e - x + 1; this.face(s, (i * 4 + x - W / 2) * u, (4 - y) * u - h / 2, w * u, u, th); x = e; } }); }); return this; }
  /* ploskev v ravnini xy na globini z (nalepka) */
  face(s, x, y, w, h, z = 0.004) { const N = V3(0, 0, 1), a = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map((p) => this.v(V3(p[0], p[1], z), N, s)); this.quad(...a); return this; }
  /* pikčasta slika: vrstice znakov, slovar barv → snov */
  pix(rows, dict, m, u, z = 0.004) { const h = rows.length, w = rows[0].length; this.at(m, () => rows.forEach((r, y) => { for (let x = 0; x < w; x++) { const c = r[x]; if (!dict[c]) continue; let e = x; while (e < w - 1 && r[e + 1] === c) e++; this.face(dict[c], (x - w / 2) * u, (h / 2 - 1 - y) * u, (e - x + 1) * u, u, z); x = e; } })); return this; }

  done() {
    const out = {}; for (const k in this.L) { const g = this.L[k], b = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n); b.setAttribute("position", F(g.p, 3)); b.setAttribute("normal", F(g.n, 3)); b.setAttribute("color", F(g.c, 3)); b.setAttribute("aA", F(g.a, 4)); b.setAttribute("aB", F(g.b, 4)); b.setAttribute("skinIndex", new THREE.Uint8BufferAttribute(g.j, 4)); b.setAttribute("skinWeight", F(g.w, 4)); b.setIndex(g.i); b.computeBoundingBox(); b.computeBoundingSphere(); out[k] = b; }
    return { geo: out, bones: this.bones, bi: this.bi };
  }
}

/* zaobljen obris: točke [a, b, polmer] */
export function roundPoly(P, seg = 5) {
  const out = [], n = P.length; P.forEach((p, i) => { const r = p[2] || 0; if (!r) return out.push([p[0], p[1]]); const a = P[(i + n - 1) % n], b = P[(i + 1) % n], u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]], lu = hypot(...u), lv = hypot(...v), k = min(r, lu * 0.49, lv * 0.49), A = [p[0] + u[0] / lu * k, p[1] + u[1] / lu * k], B = [p[0] + v[0] / lv * k, p[1] + v[1] / lv * k]; for (let j = 0; j <= seg; j++) { const t = j / seg; out.push([(1 - t) ** 2 * A[0] + 2 * t * (1 - t) * p[0] + t * t * B[0], (1 - t) ** 2 * A[1] + 2 * t * (1 - t) * p[1] + t * t * B[1]]); } }); return out;
}
/* lok kolesnega izreza: od zadaj (z+) čez vrh naprej, do višine y0 */
export const arch = (z, y, r, y0, n = 14) => { const a0 = Math.asin(clamp((y0 - y) / r, -1, 1)), o = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, PI - a0, i / n); o.push([z + cos(a) * r, y + sin(a) * r]); } return o; };

/* ===========================================================
   SNOV: en sam senčilnik za vse modele
   =========================================================== */
const VERT = `attribute vec4 aA; attribute vec4 aB; varying vec4 vA; varying vec4 vB; varying vec3 vBP; varying vec3 vBN; varying vec3 vEm; varying vec2 vLt; varying vec2 vDt;\n`;
const patch = (glass) => (sh) => {
  sh.vertexShader = VERT + sh.vertexShader.replace("#include <skinbase_vertex>", `#include <skinbase_vertex>
    mat4 kP = getBoneMatrix(0.); vA = aA; vB = aB; vBP = position; vBN = normal; vLt = vec2(kP[0].w, kP[1].w); vDt = vec2(kP[3].w, position.y);
    if(aA.w > 1.5) vColor.rgb *= kP[1].rgb; else if(aA.w > .5) vColor.rgb *= kP[0].rgb;
    float kc = aA.z, ke = kc < .5 ? 0. : kc < 1.5 ? kP[2].x : kc < 2.5 ? kP[2].y : kc < 3.5 ? kP[2].z : kc < 4.5 ? kP[2].w : kc < 5.5 ? kP[3].x : kc < 6.5 ? kP[3].y : kP[3].z; vEm = vColor.rgb*aB.w*ke;`);
  sh.fragmentShader = `varying vec4 vA; varying vec4 vB; varying vec3 vBP; varying vec3 vBN; varying vec3 vEm; varying vec2 vLt; varying vec2 vDt; float kMud = 0.;
    float kH(vec3 p){ p = fract(p*vec3(.1031,.1130,.0973)+.13); p += dot(p, p.yzx+33.33); return fract((p.x+p.y)*p.z); }
    ` + sh.fragmentShader
    .replace("#include <color_fragment>", `#include <color_fragment>
    { vec3 q = vBP*vB.y+vBN*.21+.317, w = fwidth(vBP*vB.y); float fd = 1.-smoothstep(.3,.9,max(w.x,max(w.y,w.z))); diffuseColor.rgb *= 1.+vB.x*((kH(floor(q))*2.-1.)*fd+(kH(floor(q/3.)+7.)-.5)*(.4+.6*fd));
      if(vB.z*vDt.x > .001){ vec3 e = vBP*14.+vBN*.21+.317; float h = kH(floor(e)), h2 = kH(floor(e/3.)+3.); kMud = step(1.-vDt.x*vB.z, h*.35+h2*.3+.42*(1.-smoothstep(.15,1.5,vDt.y))-.06); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.105,.058,.028)*(.75+.5*h), kMud*.93); ${glass ? "diffuseColor.a = mix(diffuseColor.a, .9, kMud);" : ""} } }`)
    .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(vA.x, .95, kMud);").replace("#include <metalnessmap_fragment>", "float metalnessFactor = vA.y*(1.-kMud);")
    .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += vEm*(1.-kMud*.8);")
    .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
    { float s = vLt.x; reflectedLight.directDiffuse *= s; reflectedLight.directSpecular *= s; reflectedLight.indirectDiffuse *= s; reflectedLight.indirectSpecular *= .15+.85*s;
      reflectedLight.indirectDiffuse += diffuseColor.rgb*(vec3(1.,.72,.42)*vLt.y*(.75+.25*vBN.y)+vec3(.012,.014,.02)); }`);
};
const mk = (o, k) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...o }); m.onBeforeCompile = patch(k === "glass"); m.customProgramCacheKey = () => "kocke-" + k; m.userData.shared = true; return m; };
export const MAT = mk({ roughness: 1, metalness: 1 }, "body"), GLASS = mk({ roughness: 1, metalness: 1, transparent: true, opacity: 0.27, depthWrite: false }, "glass"), TWO = mk({ roughness: 1, metalness: 1, side: THREE.DoubleSide }, "body");
/* snop žarometov in plamen: seštevalna prosojna mreža, moč iz istih kanalov */
export const BEAM = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
BEAM.onBeforeCompile = (sh) => { sh.vertexShader = "attribute vec4 aA; attribute vec4 aB; varying float vK;\n" + sh.vertexShader.replace("#include <skinbase_vertex>", "#include <skinbase_vertex>\n mat4 kP = getBoneMatrix(0.); float kc = aA.z; vK = aB.w*(kc < 1.5 ? kP[2].x : kc < 6.5 ? kP[3].y : kP[3].z);"); sh.fragmentShader = "varying float vK;\n" + sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb *= vK;"); }; BEAM.customProgramCacheKey = () => "kocke-beam";
/* svet lahko poda okolje (odsevi); brez njega se uporabi scene.environment */
export function setEnv(tex, k = 1) { for (const m of [MAT, GLASS, TWO]) { m.envMap = tex; m.envMapIntensity = k; m.needsUpdate = true; } }
export const envLevel = (k) => { for (const m of [MAT, GLASS, TWO]) m.envMapIntensity = k; };

/* ===========================================================
   PRIMERKI
   =========================================================== */
const TPL = new Map();
export function template(key, fn) { let t = TPL.get(key); if (!t) TPL.set(key, (t = fn().done())); return t; }
class Skel extends THREE.Skeleton { constructor(b, inv, dat) { super(b, inv); this.dat = dat; } update() { super.update(); this.boneMatrices.set(this.dat, 0); } }
export function make(key, fn, ud = {}) {
  const T = template(key, fn), g = new THREE.Group(), B = {}, list = [], abs3 = {}, inv = [];
  for (const [n, par, x, y, z] of T.bones) { const b = new THREE.Bone(); b.name = n; const q = par ? abs3[par] : null; if (par && !q) throw new Error("kocke: vrstni red kosti " + n); b.position.set(x - (q ? q[0] : 0), y - (q ? q[1] : 0), z - (q ? q[2] : 0)); b.userData.o = b.position.clone(); abs3[n] = [x, y, z]; (par ? B[par] : g).add(b); B[n] = b; list.push(b); inv.push(new THREE.Matrix4().makeTranslation(-x, -y, -z)); }
  const dat = new Float32Array(16); dat.set([1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0]); const sk = new Skel(list, inv, dat), I = new THREE.Matrix4(), ms = {};
  for (const k in T.geo) { const m = new THREE.SkinnedMesh(T.geo[k], k === "glass" ? GLASS : k === "beam" ? BEAM : k === "two" ? TWO : MAT); m.bind(sk, I); m.castShadow = k === "body" || k === "two"; m.receiveShadow = k !== "beam"; const s = T.geo[k].boundingSphere, c = T.geo[k].boundingBox.getCenter(V3()); m.boundingSphere = new THREE.Sphere(s.center.clone(), s.radius * 1.25 + (ud.slack ?? 0.35)); m.boundingBox = T.geo[k].boundingBox.clone(); m.userData.shared = true; if (k === "glass") m.renderOrder = 2; if (k === "beam") { m.renderOrder = 3; m.visible = false; } g.add(m); ms[k] = m; }
  Object.assign(g.userData, ud, { bones: B, skel: sk, dat, meshes: ms, t: Math.random() * 9, S: {},
    setColor(c, c2) { if (c) dat.set(lin(c), 0); if (c2) dat.set(lin(c2), 4); g.userData.color = c || g.userData.color; return g; },
    /* svetloba kocke, v kateri stoji: nebo 0..1, luči 0..1 */
    setLight(s = 1, b = 0) { dat[3] = s; dat[7] = b; }, ch(i, v) { dat[7 + i] = v; if (ms.beam && (i === 1 || i >= 6)) ms.beam.visible = dat[8] > 0.02 || dat[13] > 1.02 || dat[14] > 0.02; }, setMud(v) { dat[15] = clamp(v, 0, 1); }, get mud() { return dat[15]; },
    dispose() { sk.dispose(); g.removeFromParent(); } });
  return g;
}
/* pomožno za gibanje */
export const pulse = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t));
export const wrap = (t) => t - floor(t);
export const ease = (cur, to, dt, tau = 0.13) => lerp(cur, to, 1 - Math.exp(-dt / tau));
