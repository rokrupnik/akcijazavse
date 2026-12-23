/* ===========================================================
   ANDREJEV DNEVNIK ŽIVALI — morje: delfin, želva, hobotnica,
   konjiček, rakovica, klovn, meduza, skat, kit.
   Plavalci: y = 0 je sredina telesa; userData.low = koliko trebuha
   je pod njo (na dnu naj bo m.position.y = dno + low).
   =========================================================== */
import { THREE, TAU, lerp, clamp, smooth, damp, rnd, Skin, V3, C, mix, n3, rng, furMat, eyes, set, template, make, TEX, detail, face, pulse, makeYoung } from "./kit.js";
import * as LV from "../levcek/animals.js";
const { sin, cos, abs, min, max, hypot, sqrt, exp, PI, atan2 } = Math;

/* ===========================================================
   SKUPNO ORODJE (uporablja ga tudi z-led.js)
   =========================================================== */
/* mokra gladka koža: komaj vidne proge in pike */
TEX.mokra ||= () => detail((x, s) => { const R = rng(21); x.fillStyle = "#888"; x.fillRect(0, 0, s, s); for (let i = 0; i < 900; i++) { const v = 100 + R() * 80 | 0, a = R() * s, b = R() * s, r = 6 + R() * 26; for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { if (a + dx < -30 || a + dx > s + 30 || b + dy < -30 || b + dy > s + 30) continue; const g = x.createRadialGradient(a + dx, b + dy, 0, a + dx, b + dy, r); g.addColorStop(0, `rgba(${v},${v},${v},.28)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = g; x.fillRect(a + dx - r, b + dy - r, r * 2, r * 2); } } }, 1.2);
/* drobne bradavičke: hobotnica, rakovica, konjiček */
TEX.zrna ||= () => detail((x, s) => { const R = rng(33); x.fillStyle = "#777"; x.fillRect(0, 0, s, s); for (let i = 0; i < 2600; i++) { const a = R() * s, b = R() * s, r = 2 + R() * R() * 11, v = 120 + R() * 120 | 0; for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { if (a + dx < -14 || a + dx > s + 14 || b + dy < -14 || b + dy > s + 14) continue; const g = x.createRadialGradient(a + dx, b + dy, 0, a + dx, b + dy, r); g.addColorStop(0, `rgba(${v},${v},${v},.95)`); g.addColorStop(0.6, `rgba(${v},${v},${v},.5)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = g; x.fillRect(a + dx - r, b + dy - r, r * 2, r * 2); } } }, 1.3);

/* snov s senčilniškim dodatkom: x = { key, u: enote, pars: funkcije, col: barva (diffuseColor, vRp, vMt; xh = višina reliefa v m) } */
export function skinMat(o, x) {
  const m = furMat(o), base = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { base(s, r); Object.assign(s.uniforms, x.u || {});
    s.fragmentShader = (x.pars || "") + "\n" + s.fragmentShader.replace("max(1.+fh*uK.y*2., .05);", "max(1.+fh*uK.y*2., .05);\n float xh = 0.;\n" + (x.col || "")).replace("vec3 gr = sign(dt)", "dh += vec2(dFdx(xh), dFdy(xh)); vec3 gr = sign(dt)");
    if (x.em) s.fragmentShader = s.fragmentShader.replace("totalEmissiveRadiance += diffuseColor.rgb*", x.em + "\n totalEmissiveRadiance += diffuseColor.rgb*"); };
  m.customProgramCacheKey = () => "azvkozuh-" + x.key; return m;
}
export const HASH = `
vec3 h33(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); float a = mix(mix(h33(i).x,h33(i+vec3(1,0,0)).x,f.x),mix(h33(i+vec3(0,1,0)).x,h33(i+vec3(1,1,0)).x,f.x),f.y), b = mix(mix(h33(i+vec3(0,0,1)).x,h33(i+vec3(1,0,1)).x,f.x),mix(h33(i+vec3(0,1,1)).x,h33(i+vec3(1,1,1)).x,f.x),f.y); return mix(a,b,f.z); }
/* celice: x = razdalja do najbližjega središča, y = do drugega, z = naključje celice */
vec3 wor(vec3 p){ vec3 i = floor(p), f = fract(p); float a = 9., b = 9., k = 0.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g = vec3(x,y,z), h = h33(i+g), r = g+h*.8+.1-f; float d = dot(r,r); if(d<a){ b = a; a = d; k = h.x; } else if(d<b) b = d; } return vec3(sqrt(a), sqrt(b), k); }
`;
/* predloga; x = dodatek k snovi */
export function tpl(key, mk, mo, x) { const t = template(key, mk, mo); if (x && !t.xm) { t.mat = skinMat(mo, x); t.xm = 1; } return t; }
/* lastna snov za eno žival (barva, sijaj) */
export function ownMat(g, mat) { for (const l of g.children[0].levels) l.object.material = mat; g.addEventListener("removed", () => mat.dispose()); return g; }

/* stanje gibanja: čas, zglajene vrednosti in uteži dejanj */
export function state(m, s, dt, acts, rate = 3.5) {
  const u = m.userData, A = u.A || (u.A = { t: Math.random() * 40, ph: Math.random() * 6, v: 0, tu: 0, look: 0, lp: 0, air: 0, vy: 0, w: {}, a0: {}, ro: 0, bl: rnd(1, 5), bk: 0, ef: 9, es: 1, et: 0 });
  dt = min(dt, 0.1); A.dt = dt; A.t += dt; A.v = damp(A.v, abs(s.v || 0), 4, dt); A.tu = damp(A.tu, clamp(s.turn || 0, -2, 2), 4, dt); A.look = damp(A.look, clamp(s.look || 0, -1.2, 1.2), 4, dt); A.lp = damp(A.lp, clamp(s.lookP || 0, -0.8, 0.8), 4, dt); A.air = damp(A.air, s.air ? 1 : 0, 10, dt); A.vy = damp(A.vy, s.vy || 0, 14, dt);
  for (const k of acts) { const on = s.act === k; if (on && !(A.w[k] > 0.02)) A.a0[k] = A.t; A.w[k] = damp(A.w[k] || 0, on ? 1 : 0, rate, dt); if (A.w[k] < 0.002) A.w[k] = 0; } return A;
}

/* obrisni valj: prof = [z, y sredine, polširina, gor, dol] po vrsti od gobca do repa; konca sta zaobljena */
export function loft(prof, sx = 1) {
  const N = 420, z0 = prof[0][0], z1 = prof[prof.length - 1][0], K = [1, 2, 3, 4].map((c) => {
    const y = prof.map((p) => (c > 1 ? p[c] * p[c] * (c === 2 ? sx * sx : 1) : p[c])), n = y.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (prof[i + 1][0] - prof[i][0]));
    for (let i = 0; i < n; i++) { const a = d[i - 1] ?? d[0], b = d[i] ?? d[n - 2]; m.push(i && i < n - 1 ? (a * b <= 0 ? 0 : 2 * a * b / (a + b)) : i ? a : b); }
    const T = new Float64Array(N + 2); let j = 0; for (let i = 0; i <= N; i++) { const z = lerp(z0, z1, i / N); while (j < n - 2 && z > prof[j + 1][0]) j++; const h = prof[j + 1][0] - prof[j][0], t = (z - prof[j][0]) / h, t2 = t * t, t3 = t2 * t; T[i] = (2 * t3 - 3 * t2 + 1) * y[j] + (t3 - 2 * t2 + t) * h * m[j] + (3 * t2 - 2 * t3) * y[j + 1] + (t3 - t2) * h * m[j + 1]; } T[N + 1] = T[N]; return T; });
  const st = N / (z1 - z0), e = 1e-7;
  const F = (x, y, z) => { const c = clamp(z, z0, z1), q = (c - z0) * st, i = min(q | 0, N - 1), t = q - i, cy = lerp(K[0][i], K[0][i + 1], t), w = sqrt(max(e, lerp(K[1][i], K[1][i + 1], t))), H = y > cy ? K[2] : K[3], h = sqrt(max(e, lerp(H[i], H[i + 1], t))), a = x / w, b = (y - cy) / h, k0 = sqrt(a * a + b * b), k1 = sqrt(a * a / (w * w) + b * b / (h * h)), sl = min(3, abs((H[i + 1] - H[i]) * st / (2 * h)) + abs((K[1][i + 1] - K[1][i]) * st / (2 * w))) * 0.6;
    const d = (k0 < 1e-5 ? -min(w, h) : k0 * (k0 - 1) / k1) / sqrt(1 + sl * sl); return z === c ? d : hypot(max(d, 0), z - c); };
  F.at = (z) => { const q = (clamp(z, z0, z1) - z0) * st, i = min(q | 0, N - 1), t = q - i, g = (n) => lerp(K[n][i], K[n][i + 1], t); return { y: g(0), w: sqrt(max(e, g(1))), u: sqrt(max(e, g(2))), d: sqrt(max(e, g(3))) }; }; return F;
}
export const put = (S, ch, f, k = 0.04, o = {}) => { S.P.push({ c: S.ci[ch], k, g: o.g || 0, sg: o.sig || S.sig, sub: !!o.sub, f }); return S; };
/* usta: spodnja čeljust (skupina 1) je iz istega obrisa odrezana po črti ust ml(z); zc = kotiček. Kliči za vsemi drugimi gradniki glave. */
export function mouthCut(S, F, ml, zc, sh = 0.003, k = 0.008) { S.mouth = { ml, zc }; put(S, "body", (x, y, z) => max(y - ml(z), z - zc) * 0.8, k * 2.5, { sub: 1 }); const q = S.scale, L = 0.15 * q;   /* za kotičkom čeljust za las prekrije režo in potone v telo */
  put(S, "jaw", (x, y, z) => F(x, y, z) + sh - (0.0045 * q + sh) * smooth(zc - 0.05 * q, zc, z) + 0.017 * q * smooth(zc + 0.02 * q, zc + L, z), k, { g: 1 }); put(S, "jaw", (x, y, z) => min(ml(min(z, zc)) - sh * 0.4 - y - max(0, z - zc) * 0.35, zc + L - z) * 0.8, k * 3, { g: 1, sub: 1 }); }
/* mreža glave v prostoru, kjer je črta ust ravna: rob ustnic je potem gladek, brez stopnic */
export function headMesh(S, B, c, g = 0) {
  const { ml, zc } = S.mouth; if (B[2] > zc) return S.mesh(B, c, g); const P0 = S.P, w0 = S.weights, p0 = S.paint, b0 = S.o.p.length / 3, e = 0.004 * S.scale, dm = (z) => (ml(z + e) - ml(z - e)) / (2 * e); let a = 1e9, b = -1e9; for (let i = 0; i <= 40; i++) { const m = ml(lerp(B[2], B[5], i / 40)); a = min(a, m); b = max(b, m); }
  S.P = P0.map((q) => ({ ...q, f: (x, y, z) => q.f(x, y + ml(z), z) })); S.weights = (x, y, z, k) => w0(x, y + ml(z), z, k); S.paint = (p, x, y, z, nx, ny, nz, ch, cw) => { const v = nz - dm(z) * ny, l = hypot(nx, ny, v) || 1; p0(p, x, y + ml(z), z, nx / l, ny / l, v / l, ch, cw); };
  S.mesh([B[0], B[1] - b, B[2], B[3], B[4] - a, B[5]], c, g); S.P = P0; S.weights = w0; S.paint = p0; const { p, n } = S.o; for (let i = b0; i < p.length / 3; i++) { const z = p[i * 3 + 2], v = n[i * 3 + 2] - dm(z) * n[i * 3 + 1], l = hypot(n[i * 3], n[i * 3 + 1], v) || 1; p[i * 3 + 1] += ml(z); n[i * 3] /= l; n[i * 3 + 1] /= l; n[i * 3 + 2] = v / l; } return S;
}
/* uteži po dolžini telesa: naprej od korena [kost, z, širina], nazaj enako */
export function zWeights(S, base, fwd, back) {
  const W = (z) => { const r = [[S.bi[base], 1]]; for (const [l, d] of [[fwd, -1], [back, 1]]) for (const [b, p, w] of l) { const t = smooth(-w, w, (z - p) * d); if (t > 0) { for (const e of r) e[1] *= 1 - t; r.push([S.bi[b], t]); } } const q = r.filter((e) => e[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4), s = q.reduce((a, b) => a + b[1], 0); for (const e of q) e[1] /= s; while (q.length < 4) q.push([0, 0]); return q; };
  S.wz = W; S.weights = (x, y, z, g = 0) => { S.cw = {}; return g === 1 ? [[[S.bi.jaw, 1], [0, 0], [0, 0], [0, 0]], "jaw"] : [W(z), "body"]; }; return W;
}
/* urejena mreža r×c: at(i, k) → V3, w(i, k, p) → uteži, paint(o, p, n, i/r, k/c); wrap = sklenjena po k */
export function grid(S, r, c, at, w, paint, o = {}) {
  const P = [], n = o.wrap ? c : c + 1, N = [], I = [], ix = (i, k) => i * n + (o.wrap ? k % c : k), e1 = V3(), e2 = V3(), q = V3(), cen = V3(); for (let i = 0; i <= r; i++) for (let k = 0; k < n; k++) { const p = at(i, k); P.push(p); N.push(V3()); cen.add(p); } cen.multiplyScalar(1 / P.length);
  for (let i = 0; i < r; i++) for (let k = 0; k < c; k++) { const a = ix(i, k), b = ix(i, k + 1), d = ix(i + 1, k), f = ix(i + 1, k + 1); I.push(a, b, d, b, f, d); }
  let vol = 0; for (let i = 0; i < I.length; i += 3) { const [a, b, d] = [P[I[i]], P[I[i + 1]], P[I[i + 2]]]; q.crossVectors(e1.subVectors(b, a), e2.subVectors(d, a)); vol += o.out ? q.dot(o.out) : q.dot(e1.subVectors(a, cen)); for (let j = 0; j < 3; j++) N[I[i + j]].add(q); }
  const fl = (vol < 0) !== !!o.flip, b0 = S.o.p.length / 3, z = { a: [0, 0, 0], b: [0, 0, 0], f: -1, gl: 0, fu: 1, lg: 0 };
  for (let i = 0; i <= r; i++) for (let k = 0; k < n; k++) { const j = i * n + k, p = P[j], v = N[j]; if (v.lengthSq() < 1e-20) v.set(0, 1, 0); v.normalize(); if (fl) v.negate(); z.f = -1; z.gl = 0; z.fu = 1; z.lg = 0; z.g = 0; paint(z, p, v, i / r, k / c); S._v(p.x, p.y, p.z, v.x, v.y, v.z, z.a, z.b, z.f, z.gl, z.fu, z.lg, w(i / r, k / c, p)); }
  for (let i = 0; i < I.length; i += 3) S.o.i.push(b0 + I[i], b0 + I[fl ? i + 2 : i + 1], b0 + I[fl ? i + 1 : i + 2]); return S;
}
const low = (n, k = 0.55) => (LV.LOW ? Math.max(3, Math.ceil(n * k)) : n);
/* plavut: postaje [vodilni rob, zadnji rob, debelina] od korena do konice, profil krila; w(t, p) uteži, paint(o, p, n, t, c, zgoraj) */
export function foil(S, st, w, paint, o = {}) {
  const n = low(o.n || 12), m = low(o.m || 8), A = new THREE.CatmullRomCurve3(st.map((q) => q[0])), B = new THREE.CatmullRomCurve3(st.map((q) => q[1])), L = st.length - 1, th = (t) => { const i = min(t * L | 0, L - 1); return lerp(st[i][2], st[i + 1][2], t * L - i); }, a = V3(), b = V3(), c = V3(), d = V3(), N = V3();
  const at = (i, k) => { const t = i / n, top = k <= m, q = top ? k / m : (2 * m - k) / m, u = (1 - cos(PI * q)) / 2; A.getPoint(t, a); B.getPoint(t, b); const t2 = min(1, t + 0.02), t1 = max(0, t - 0.02); c.copy(A.getPoint(t2)).add(B.getPoint(t2)); d.copy(A.getPoint(t1)).add(B.getPoint(t1)); N.subVectors(b, a).cross(c.sub(d)).normalize(); let y = th(t) * 1.3 * sqrt(u) * (1 - u); const p = a.clone().lerp(b, u); if (o.shape) y += o.shape(t, u) || 0; return p.addScaledVector(N, top ? y : -y); };
  return grid(S, n, m * 2, at, (t, k, p) => w(t, p), (z, p, nr, t, k) => paint(z, p, nr, t, k <= 0.5 ? (1 - cos(PI * k * 2)) / 2 : (1 - cos(PI * (2 - k * 2))) / 2, k <= 0.5), { wrap: 1 });
}
export const mirrorX = (st, s) => st.map(([a, b, t]) => [V3(a.x * s, a.y, a.z), V3(b.x * s, b.y, b.z), t]);
/* mehki prehod uteži med kostmi b[0..] vzdolž t */
export const blendT = (S, b, cuts, w = 0.12) => (t) => { const r = [[S.bi[b[0]], 1]]; for (let i = 1; i < b.length; i++) { const k = smooth(cuts[i - 1] - w, cuts[i - 1] + w, t); for (const e of r) e[1] *= 1 - k; r.push([S.bi[b[i]], k]); } r.sort((x, y) => y[1] - x[1]); while (r.length < 4) r.push([0, 0]); const q = r.slice(0, 4), s = q.reduce((x, y) => x + y[1], 0); for (const e of q) e[1] /= s; return q; };
/* cev poljubnega prereza po krivulji; rad(t, kot) → polmer, up = smer kota 90° */
export function sweep(S, pts, n, sg, rad, w, paint, o = {}) {
  n = low(n, 0.6); sg = low(sg, 0.7); const cv = new THREE.CatmullRomCurve3(pts, false, "centripetal"), T = V3(), U = o.up || V3(0, 1, 0), X = V3(), Y = V3(), F = []; for (let i = 0; i <= n; i++) { const t = o.map ? o.map(i / n) : i / n, p = cv.getPoint(t); cv.getTangent(t, T); X.crossVectors(T, U); if (X.lengthSq() < 1e-4) X.set(1, 0, 0); X.normalize(); if (o.side) X.copy(o.side); Y.crossVectors(X, T).normalize(); F.push([p, X.clone(), Y.clone(), t]); }
  return grid(S, n, sg, (i, k) => { const [p, x, y, t] = F[i], a = k / sg * TAU, r = (i === 0 && !o.open) || i === n ? 1e-4 : rad(t, a); return p.clone().addScaledVector(x, cos(a) * r).addScaledVector(y, sin(a) * r); }, (t, k, p) => w(o.map ? o.map(t) : t, p), (z, p, nr, t, k) => paint(z, p, nr, o.map ? o.map(t) : t, k * TAU), { wrap: 1 });
}
export const sph = (S, p, r, bone, col, o = {}) => S.add(new THREE.SphereGeometry(1, LV.LOW ? 6 : o.n || 10, LV.LOW ? 4 : o.m || 7), new THREE.Matrix4().compose(p, o.q || new THREE.Quaternion(), Array.isArray(r) ? V3(...r) : V3(r, r, r)), bone, col, o);
const near = (a) => { a %= TAU; return a > PI ? a - TAU : a < -PI ? a + TAU : a; };

/* ===========================================================
   KITI: delfin, kit grbavec, orka (z-led.js)
   =========================================================== */
/* D: prof, z: {ch, hd, t1, t2, t3}, mouth {ml, zc, y}, eye {p, r, o}, fin [postaje], finB [kosti pri t], dor [postaje], fl {z, w}, paint(o, x, y, z, nx, ny, nz, notri), cells, scale, jawB, extra(S, F) */
export function cetSkin(D) {
  const Z = D.z, F = loft(D.prof), hd = F.at(Z.hd), f0 = D.fin[0][0].clone().lerp(D.fin[0][1], 0.4), f1 = D.fin.length > 3 ? D.fin[D.fin.length >> 1][0].clone().lerp(D.fin[D.fin.length >> 1][1], 0.5) : f0;
  const S = new Skin({ root: [null, 0, 0, 0], pel: ["root", 0, 0, Z.pel || 0], chest: ["pel", 0, 0, Z.ch], head: ["chest", 0, hd.y, Z.hd], jaw: ["head", 0, D.mouth.ml(D.mouth.zc), D.mouth.zc], lidR: ["head", 0.1, 0, Z.hd], t1: ["pel", 0, F.at(Z.t1).y, Z.t1], t2: ["t1", 0, F.at(Z.t2).y, Z.t2], t3: ["t2", 0, F.at(Z.t3).y, Z.t3], fAR: ["chest", f0.x, f0.y, f0.z], fBR: ["fAR", f1.x, f1.y, f1.z] });
  S.scale = D.scale; S.sig = 0.05 * D.scale; S.later = []; S.chain("body", [["pel"]], [0, 0, D.prof[0][0]]); S.chain("jaw", [["jaw"]], [0, 0, D.prof[0][0]]);
  const w = D.scale; zWeights(S, "pel", [["chest", Z.ch, 0.24 * w], ["head", Z.hd, 0.16 * w]], [["t1", Z.t1, 0.2 * w], ["t2", Z.t2, 0.18 * w], ["t3", Z.t3, 0.1 * w]]);
  put(S, "body", F, 0.05 * w); if (D.extra) D.extra(S, F); mouthCut(S, F, D.mouth.ml, D.mouth.zc, 0.0025 * w, 0.006 * w);
  S.paint = (p, x, y, z, nx, ny, nz) => { const fi = F(x, y, z), inn = z < D.mouth.zc + 0.01 * w && (p.g === 1 ? ny > 0.2 && fi < -0.006 * w : ny < -0.2 && fi < -0.006 * w || nz < -0.5 && fi < -0.02 * w); D.paint(p, x, y, z, nx, ny, nz); if (inn) { const e = smooth(D.lip ?? -0.012, (D.lip ?? -0.012) * 2.2, fi / w), c = [...C("#d88c86")]; mix(c, "#8a3f42", smooth(-0.03, -0.09, fi / w)); if (p.f > 0) p.a = [...p.b]; p.f = -1; mix(p.a, c, e); p.gl = 0.3; p.lg = 0; p.fu = 0; } };
  eyes(S, D.eye.p, D.eye.d || [0.97, 0.1, -0.22], D.eye.r, D.eye.sink ?? 0.35, D.eye.o);
  for (const [b, c, g] of D.cells) headMesh(S, b, c, g || 0); S.later.forEach((f) => f());
  const pt = (o, p, n) => D.paint(o, p.x, p.y, p.z, n.x, n.y, n.z, 1);
  for (const s of [1, -1]) { const n = s > 0 ? "R" : "L"; foil(S, mirrorX(D.fin, s), blendT(S, ["fA" + n, "fB" + n], [0.45], 0.25), (o, p, nr, t, c, up) => D.finPaint(o, p, nr, t, c), { n: D.finN || 12, m: 7, shape: D.finShape });
    const k = D.fl.w, q = D.fl.z, y = F.at(q).y, e = (x, z) => V3(s * x * k, y, q + z * k), sw = D.fl.saw || 0; foil(S, [[e(0, -0.62), e(0, 0.1), 0.2 * k], [e(0.18, -0.42), e(0.16, 0.26), 0.15 * k], [e(0.45, -0.18), e(0.42, 0.36 + sw), 0.1 * k], [e(0.75, 0.14), e(0.72, 0.44), 0.06 * k], [e(0.93, 0.4), e(0.93, 0.55), 0.03 * k], [e(1, 0.58), e(1.0, 0.6), 0]], blendT(S, ["t3"], []), (o, p, nr, t, c) => (D.flPaint || D.finPaint)(o, p, nr, t, c), { n: 12, m: 6 }); }
  foil(S, D.dor, (t, p) => S.wz(p.z), (o, p, nr, t, c) => (D.dorPaint || D.finPaint)(o, p, nr, t, c), { n: D.dorN || 10, m: 7 });
  if (D.post) D.post(S, F);
  S.info = { mouth: [0, D.mouth.ml(D.prof[0][0]), D.prof[0][0]], anim: animCet, lo: 1.0, lc: -0.7, cet: D.k }; return S;
}
const CACT = ["play", "jump", "care", "call", "swim", "watch", "sleep"];
export function animCet(m, s, dt) {
  const u = m.userData, B = u.B, K = u.T.info.cet, A = state(m, s, dt, CACT, 2.6), t = A.t, W = A.w; dt = A.dt; const L = K.L, wa = W.watch, ca = W.call, pl = W.play, ju = max(W.jump, A.air), cr = W.care, mv = max(smooth(0.05, K.v, A.v), W.swim * 0.85, cr * 0.5, pl * 0.7, ju * (1 - A.air * 0.7));
  A.ph += dt * K.f * (0.75 + mv * 1.5 + pl * 0.8 + W.jump * 2.2 * (1 - A.air)); const p = A.ph, am = (0.28 + 0.72 * mv) * (1 - wa * 0.55) * (1 - ca * 0.6), tu = A.tu;
  const v = clamp(A.vy / (K.vj || 6), -1.2, 1.2), pj = A.air * v * 0.95 + W.jump * (1 - A.air) * 0.25; A.ro = pl > 0.5 ? A.ro + dt * K.spin : damp(near(A.ro), 0, 2.2, dt);
  const R = B.root; R.position.set(0, L * (0.012 * am * sin(p + 0.6) + 0.004 * sin(t * 0.9)) + pl * L * 0.05 * sin(t * 1.4) - wa * (K.wy - L * 0.012 * sin(t * 1.1)) , 0); R.rotation.set(pj + wa * 1.42 - ca * 0.5 + pl * 0.28 * sin(t * 1.4 + 1.2) + cr * 0.05 * sin(t * 0.8) + (1 - wa) * clamp(A.vy, -1, 1) * 0.12 * (1 - A.air), wa * 0.7 * sin(t * 0.35) + ca * 0.25 * sin(t * 0.3), clamp(tu * 0.4, -0.6, 0.6) + A.ro + cr * (0.16 + 0.05 * sin(t * 0.7)) + ca * 0.12 * sin(t * 0.45));
  const arc = -A.air * 0.14 * (1 - v * 0.4), n = A.look + cr * 0.45 + wa * 0.25 * sin(t * 0.6);
  B.pel.rotation.set(0.05 * am * sin(p), 0, 0); B.chest.rotation.set(-0.045 * am * sin(p - 0.2) + arc + wa * 0.06, tu * 0.13 + n * 0.16, 0); B.head.rotation.set(-0.05 * am * sin(p + 0.2) + arc * 1.2 + A.lp * 0.25 - cr * 0.18 + ca * 0.12 * sin(t * 1.3) + pl * 0.16 * sin(t * 4.2) - wa * 0.22, tu * 0.1 + n * 0.26 + pl * 0.12 * sin(t * 3.1), 0);
  B.t1.rotation.set(0.13 * am * sin(p - 0.7) - arc * 0.9, -tu * 0.13, 0); B.t2.rotation.set(0.19 * am * sin(p - 1.35) - arc * 1.1, -tu * 0.15, 0); B.t3.rotation.set(0.36 * am * sin(p - 2.2) - arc * 1.2, -tu * 0.08, 0);
  for (const S of [1, -1]) { const N = S > 0 ? "R" : "L", fl = sin(t * K.ff + (S > 0 ? 0 : 0.5)), sl = 0.12 * sin(p * 0.5) + 0.08 * fl; B["fA" + N].rotation.set(0.12 * fl + ca * 0.2 + wa * 0.3, S * (tu * 0.12 * S - 0.18 * mv + ca * 0.45 + wa * 0.35 + pl * 0.2 * sin(t * 5)), S * (sl + ca * (0.42 + 0.12 * sin(t * 0.9)) + wa * (0.25 + 0.25 * sin(t * 1.7)) + pl * 0.35 * sin(t * 5 + S) - tu * 0.2 * S)); B["fB" + N].rotation.set(0, 0, S * (0.14 * sin(p * 0.5 - 0.8) + 0.12 * sin(t * K.ff - 0.9) + ca * 0.16)); }
  const sing = ca * (0.5 + 0.5 * sin(t * 1.9)), jw = max(pl * (0.3 + 0.24 * sin(t * 6)), sing * (K.jc || 0.3), wa * max(0, sin(t * 0.9) - 0.3) * 0.35, A.air * 0.25, W.jump * 0.1, (K.idleJ || 0) * max(0, sin(t * 0.7) - 0.9) * 4); B.jaw.rotation.x = -jw * (K.jm || 1);
  if (B.nk) B.nk.scale.setScalar(1 + sing * 0.05); face(u, A, { ear: 0, lid: max(cr * (0.45 + 0.2 * sin(t * 0.8)), sing * 0.4, W.sleep, pl * 0.15) }, dt);
}
const DOL = { c: "#4b2d18", c2: "#120a06", pu: 0.62, ir: 1.02, w: "#54585c", lid: "#5d6f7c", rim: "#222a31" };
function dolphinSkin(yg) {
  const ml = (z) => -0.042 + 0.052 * smooth(-1.05, -0.83, z) + 0.01 * smooth(-1.13, -1.23, z);
  return cetSkin({ scale: 1, k: { L: 2.7, f: 3.1, v: 2.2, spin: 2.6, ff: 1.7, vj: 6, jm: 0.8, wy: 0.6, idleJ: 1 },
    prof: [[-1.235, -0.036, 0, 0, 0], [-1.2, -0.037, 0.05, 0.034, 0.034], [-1.12, -0.04, 0.066, 0.042, 0.05], [-1.045, -0.036, 0.08, 0.056, 0.066], [-1.0, -0.03, 0.1, 0.118, 0.08], [-0.93, -0.02, 0.134, 0.178, 0.104], [-0.8, -0.005, 0.165, 0.196, 0.142], [-0.6, 0, 0.212, 0.222, 0.196], [-0.25, 0, 0.246, 0.246, 0.24], [0.1, 0, 0.236, 0.242, 0.236], [0.45, 0, 0.176, 0.2, 0.182], [0.8, 0.004, 0.098, 0.132, 0.112], [1.05, 0.006, 0.043, 0.07, 0.062], [1.24, 0.006, 0.012, 0.018, 0.018]],
    z: { ch: -0.4, hd: -0.74, t1: 0.3, t2: 0.68, t3: 1.05 }, mouth: { ml, zc: -0.835 }, eye: { p: [0.17, 0.028, -0.79], d: [0.96, 0.12, -0.26], r: 0.027, sink: 0.42, o: DOL },
    extra(S) { S.el("body", [0.142, 0.03, -0.79], [0.036, 0.04, 0.055], 0.04, { one: 1 }); S.el("body", [-0.142, 0.03, -0.79], [0.036, 0.04, 0.055], 0.04, { one: 1 }); S.el("body", [0, 0.2, 0.1], [0.03, 0.05, 0.24], 0.08); },
    paint(p, x, y, z, nx, ny, nz) { const w = n3(x * 5, y * 5, z * 3), ax = smooth(0.95, 0.2, z); set(p, yg ? "#7f94a2" : "#637a8a"); mix(p.a, yg ? "#5f7482" : "#3d4f5d", smooth(0.03, 0.2, y + 0.04 * sin(z * 3 + 1) + w * 0.03 - 0.05 * ax * smooth(0, 0.8, abs(z)))); mix(p.a, yg ? "#a9bac4" : "#94a7b3", smooth(0.02, -0.09, y + w * 0.02) * 0.8); mix(p.a, "#f0ece6", smooth(-0.06, -0.145, y + w * 0.018 + 0.1 * smooth(0.4, 1, z))); if (p.g === 1) mix(p.a, "#f1ece6", smooth(-0.86, -1.02, z)); mix(p.a, "#4a5b67", smooth(0.012, 0.004, abs(y - ml(z))) * smooth(-0.84, -0.86, z) * 0.75);
      const ed = hypot(z + 0.8, (y - 0.028) * 1.25); mix(p.a, "#36454f", smooth(0.062, 0.03, ed) * smooth(0.06, 0.13, abs(x)) * 0.85); mix(p.a, "#4a5c69", smooth(0.02, 0, abs(y - 0.028 + (z + 0.8) * 0.12)) * smooth(-0.98, -0.94, z) * smooth(-0.8, -0.84, z) * 0.6); mix(p.a, "#1c252c", smooth(0.022, 0.012, hypot(x, z + 0.74)) * smooth(0.1, 0.16, y)); p.gl = 0.3; },
    cells: [[[-0.3, -0.28, -0.86, 0.3, 0.3, 0.62], 0.036], [[-0.19, -0.21, 0.54, 0.19, 0.24, 1.26], [0.018, 0.018, 0.034]], [[-0.23, -0.22, -1.28, 0.23, 0.26, -0.8], [0.014, 0.0125, 0.017]], [[-0.19, -0.2, -1.28, 0.19, 0.03, -0.75], [0.015, 0.0125, 0.018], 1]],
    fin: [[V3(0.13, -0.1, -0.52), V3(0.13, -0.11, -0.3), 0.07], [V3(0.25, -0.17, -0.48), V3(0.24, -0.18, -0.26), 0.05], [V3(0.35, -0.24, -0.4), V3(0.33, -0.25, -0.2), 0.035], [V3(0.43, -0.3, -0.27), V3(0.41, -0.3, -0.14), 0.02], [V3(0.47, -0.325, -0.13), V3(0.465, -0.325, -0.11), 0]],
    dor: [[V3(0, 0.17, -0.14), V3(0, 0.17, 0.32), 0.05], [V3(0, 0.29, 0.0), V3(0, 0.28, 0.24), 0.034], [V3(0, 0.39, 0.12), V3(0, 0.375, 0.26), 0.022], [V3(0, 0.46, 0.24), V3(0, 0.45, 0.31), 0.012], [V3(0, 0.485, 0.35), V3(0, 0.482, 0.36), 0]],
    fl: { z: 1.2, w: 0.36 }, finPaint(o, p, n, t, c) { set(o, "#526776"); mix(o.a, "#36454f", 0.25 + 0.6 * t); mix(o.a, "#7f929e", (1 - c) * 0.1); o.gl = 0.3; } });
}
export function delfin(o = {}) { const y = !!o.young, g = make("delfin", tpl("delfin" + y, () => dolphinSkin(y), { t: "mokra", s: 1.2, n: 0.002, d: 0.25, rim: 0.7, rough: 0.42, r: 0.002, env: 1.1 }), 1, { r: 0.45, h: 0.75, len: 2.7, low: 0.26 }); return y ? makeYoung(g, 0.55, 1.13) : g; }

/* ---- kit grbavec, 11 m ---- */
const PLEATS = { key: "kit", pars: HASH, col: `
  { float m = smoothstep(.02,.5,vMt.w); if(m > .001){ float an = atan(vRp.x, -(vRp.y-.15)), k = an*9.2 + .12*sin(vRp.z*1.7), q = abs(fract(k)-.5)*2.; float g = smoothstep(.62,.98,q); float e = clamp(fwidth(k)*1.6,0.,1.); g = mix(g,.28,e); diffuseColor.rgb *= 1.-g*m*.62; xh -= g*m*.02*(1.-e); }
    }` };
function whaleSkin() {
  const ml = (z) => lerp(-0.1, 0.0, smooth(-5.4, -4.5, z)) - 0.42 * smooth(-4.1, -3.05, z), R = rng(4), belly = (x, y, z) => smooth(-0.32, -0.75, y + 0.28 * n3(x * 0.9 + 3, y * 0.9, z * 0.7) + 0.12 * n3(x * 3, y * 3, z * 3));
  const fin = [[V3(0.7, -0.45, -2.75), V3(0.7, -0.5, -1.85), 0.34], [V3(1.35, -0.72, -2.7), V3(1.25, -0.75, -1.8), 0.24], [V3(2.05, -1.0, -2.4), V3(1.9, -1.02, -1.55), 0.19], [V3(2.75, -1.28, -1.95), V3(2.6, -1.3, -1.2), 0.15], [V3(3.35, -1.5, -1.35), V3(3.2, -1.51, -0.78), 0.1], [V3(3.75, -1.62, -0.72), V3(3.7, -1.62, -0.5), 0.05], [V3(3.86, -1.65, -0.42), V3(3.86, -1.65, -0.4), 0]];
  for (const [i, k] of [[1, 0.08], [2, -0.05], [3, 0.06], [4, -0.05]]) fin[i][0].z -= k;
  return cetSkin({ scale: 4, lip: -0.022, k: { L: 11, f: 1.05, v: 1.6, spin: 0.7, ff: 0.75, vj: 9, jm: 0.8, jc: 0.42, wy: 3 },
    prof: [[-5.35, -0.12, 0, 0, 0], [-5.22, -0.12, 0.34, 0.12, 0.22], [-4.8, -0.13, 0.64, 0.22, 0.46], [-4.2, -0.13, 0.85, 0.36, 0.74], [-3.5, -0.1, 1.02, 0.56, 0.98], [-2.7, -0.05, 1.16, 0.82, 1.13], [-1.6, 0, 1.24, 1.02, 1.18], [-0.3, 0, 1.2, 1.12, 1.1], [1.1, 0, 0.94, 1.02, 0.88], [2.5, 0.02, 0.56, 0.74, 0.6], [3.7, 0.04, 0.26, 0.44, 0.38], [4.6, 0.05, 0.11, 0.22, 0.2], [5.2, 0.05, 0.03, 0.05, 0.05]],
    z: { ch: -1.7, hd: -2.9, t1: 1.3, t2: 2.9, t3: 4.5 }, mouth: { ml, zc: -3.08 }, eye: { p: [1.06, -0.24, -2.95], d: [0.96, 0.02, -0.28], r: 0.1, sink: 0.42, o: { ...DOL, lid: "#2f3a44", rim: "#141a20", w: "#4a4d50" } },
    extra(S) { for (const s of [1, -1]) S.el("body", [s * 0.98, -0.2, -2.95], [0.14, 0.17, 0.26], 0.16, { one: 1 }); S.el("body", [0, 1.0, 1.2], [0.16, 0.2, 0.75], 0.3); S.rc("body", [0, -0.02, -5.1], [0, 0.42, -3.6], 0.06, 0.12, 0.3); for (const s of [1, -1]) S.el("body", [s * 0.1, 0.62, -3.0], [0.07, 0.1, 0.34], 0.2, { one: 1, rot: [0.3, 0, 0] }); },
    paint(p, x, y, z, nx, ny, nz, fin) { const w = n3(x * 1.3, y * 1.3, z * 0.9), b = fin ? 0 : belly(x, y, z) * smooth(2.6, 0.6, z); set(p, "#33424f"); mix(p.a, "#1f2a34", smooth(0.1, 0.9, y + w * 0.3)); mix(p.a, "#536472", 0.35 * smooth(0.2, 0.8, w)); p.b = C("#dfe4e4"); p.f = -1; if (b > 0) { p.f = clamp((b - 0.5) * 0.4, -0.2, 0.2); mix(p.b, "#b8c2c6", 0.4 * smooth(0, 0.8, w)); } p.lg = fin ? 0 : smooth(ml(z) - 0.12, ml(z) - 0.3, y) * smooth(1.0, 0.2, z) * smooth(-0.1, -0.35, y); mix(p.a, "#141b22", smooth(0.05, 0.015, abs(y - ml(z))) * smooth(-3.0, -3.15, z) * 0.7); p.gl = 0.22; },
    cells: [[[-1.4, -1.35, -3.12, 1.4, 1.35, 1.9], [0.15, 0.14, 0.16]], [[-0.9, -0.85, 1.7, 0.9, 1.05, 5.25], [0.085, 0.085, 0.14]], [[-1.25, -1.2, -5.45, 1.25, 1.1, -2.9], [0.075, 0.066, 0.085]], [[-1.25, -1.25, -5.45, 1.25, 0.05, -2.8], [0.085, 0.075, 0.095], 1]],
    fin, finN: 26, finShape: (t, u) => 0.02 * smooth(0.35, 0, u) * max(0, sin(t * 48)), fl: { z: 4.95, w: 1.95, saw: 0.03 },
    finPaint(o, p, n, t, c) { set(o, "#2b3843"); const w = n3(p.x * 2, p.y * 2, p.z * 2); o.b = C("#e4e8e8"); o.f = n.y < -0.1 ? 0.12 : clamp((t * 0.5 + w * 0.5 - 0.42 + (1 - c) * 0.25) * 0.25, -0.1, 0.1); if (t < 0.05) o.f = -0.1; o.gl = 0.22; },
    flPaint(o, p, n, t, c) { const w = n3(p.x * 1.6, p.y * 2, p.z * 1.6); set(o, "#273440"); o.b = C("#e4e8e8"); o.f = n.y < 0 ? clamp((0.32 + w * 0.6 - c * 0.5) * 0.2, -0.1, 0.1) : -0.1; o.gl = 0.22; },
    dor: [[V3(0, 0.95, 0.75), V3(0, 0.95, 1.75), 0.2], [V3(0, 1.2, 1.1), V3(0, 1.15, 1.68), 0.14], [V3(0, 1.38, 1.42), V3(0, 1.32, 1.72), 0.08], [V3(0, 1.45, 1.68), V3(0, 1.44, 1.74), 0]], dorPaint(o, p, n, t) { set(o, "#26323d"); o.gl = 0.22; },
    /* bradavice na glavi in čeljusti, školjčice na bradi */
    post(S, F) { const b = (x, y, z, r, c, bone = "head") => { const q = S.hit([x * 1.0, y, z], [-x, y > 0.5 ? -3 : 0, 0], bone === "jaw" ? 1 : 0); sph(S, q, [r, r * 0.75, r], bone, c, { n: 7, m: 5, gl: 0.2 }); }; for (let i = 0; i < 9; i++) { const z = -5.05 + i * 0.22, w = F.at(z); sph(S, V3(0, w.y + w.u + 0.035 + 0.006 * i, z), [0.05, 0.04, 0.06], "head", "#36454f", { n: 7, m: 5, gl: 0.2 }); for (const s of [1, -1]) { const a = 0.95, W = F.at(z + 0.08); sph(S, V3(s * W.w * cos(a) * 1.0, W.y + W.u * sin(a), z + 0.08), 0.045 + R() * 0.012, "head", "#3a4954", { n: 7, m: 5, gl: 0.2 }); if (i < 8) { const y = ml(z) - 0.12 - 0.03 * sin(i * 2), q = S.hit([s * 2, y, z + 0.05], [-s, 0, 0], 1); sph(S, q, 0.042 + R() * 0.012, "jaw", "#46555f", { n: 7, m: 5, gl: 0.2 }); } } }
      for (let i = 0; i < 16; i++) { const a = (R() - 0.5) * 1.5, z = -5.08 + R() * 0.35, w = F.at(z); sph(S, V3(sin(a) * w.w, w.y - w.d * cos(a), z), 0.022 + R() * 0.02, "jaw", R() < 0.5 ? "#cfcabb" : "#e6e1d2", { n: 6, m: 4 }); } } });
}
export function kit(o = {}) { const g = make("kit", tpl("kit", whaleSkin, { t: "mokra", s: 0.35, n: 0.006, d: 0.45, rim: 0.6, rough: 0.5, r: 0.05, env: 1 }, PLEATS), 1, { r: 1.4, h: 2.8, len: 11, low: 1.25 }); return o.young ? makeYoung(g, 0.42, 1.08) : g; }
/* ===========================================================
   MORSKA ŽELVA
   =========================================================== */
const SCUTES = { key: "zelva", pars: HASH + `
float shc(vec2 p, out vec2 d, out float kk){ float a = 9., b = 9.; d = vec2(0.); kk = 0.; p.x = abs(p.x); vec3 c[10]; c[0]=vec3(0.,-.315,1.); c[1]=vec3(0.,-.165,2.); c[2]=vec3(0.,.01,3.); c[3]=vec3(0.,.175,4.); c[4]=vec3(0.,.315,5.); c[5]=vec3(.2,-.25,6.); c[6]=vec3(.255,-.08,7.); c[7]=vec3(.245,.105,8.); c[8]=vec3(.175,.265,9.); c[9]=vec3(-.2,-.25,0.);
  for(int i=0;i<9;i++){ vec2 q = p-c[i].xy; float l = length(q*vec2(1.,1.08)); if(l<a){ b = a; a = l; d = q; kk = c[i].z; } else if(l<b) b = l; } return b-a; }`, col: `
  if(vMt.w > .5){ float rim = vRp.y; vec2 q; float kk; float e = shc(vRp.xz, q, kk); float an = atan(q.y, q.x), sd = sign(vRp.x)*step(.01, abs(q.x)+kk*.0); float ma = atan(vRp.x, vRp.z*.92)*4.3; float me = abs(fract(ma)-.5); float isM = smoothstep(.046,.042,rim);
    float ln = mix(smoothstep(.0,.014,e)*smoothstep(.046,.054,rim), smoothstep(.5,.45,me)*smoothstep(.042,.036,rim)*smoothstep(-.02,-.012,rim), isM); float ry = vn(vec3(an*2.6+kk*7., length(q)*5., kk*3.)); ry = mix(ry, vn(vec3(ma*3.,rim*26.,2.)), isM); float rr = smoothstep(.3,.75,ry), r2 = vn(vRp*38.);
    ry += (r2-.5)*.22+(vn(vRp*90.)-.5)*.12; rr = smoothstep(.3,.75,ry); vec3 sc = mix(vec3(.075,.05,.02), vec3(.27,.165,.055), rr); sc = mix(sc, vec3(.50,.36,.14), smoothstep(.66,.86,ry)*.7); sc = mix(sc, vec3(.13,.16,.05), smoothstep(.55,.85,vn(vRp*9.+4.))*.5);
    diffuseColor.rgb = mix(vec3(.60,.50,.27), sc, ln); xh += ln*.007 + (r2-.5)*.0022 + smoothstep(.0,.06,e)*.004*(1.-isM); }
  else { vec3 w = wor(vRp*(vRp.z < -.37 ? 21. : 12.5)+2.); float e = w.y-w.x, ln = smoothstep(.05,.17,e); vec3 dk = mix(diffuseColor.rgb, vec3(.12,.13,.055)*(.75+.6*w.z), .88); float k = vMt.z; diffuseColor.rgb = mix(diffuseColor.rgb, dk, ln*k); xh += ln*.0035*k; if(vRn.y < -.4 && abs(vRp.z) < .36 && abs(vRp.x) < .27){ float pl = min(abs(vRp.x), abs(fract(vRp.z*6.2+.5)-.5)/6.2); diffuseColor.rgb *= 1.-.38*smoothstep(.007,.002,pl)*smoothstep(-.4,-.7,vRn.y); } }` };
function turtleSkin() {
  const SH = loft([[-0.42, 0.0, 0, 0, 0], [-0.39, 0.0, 0.17, 0.075, 0.045], [-0.29, 0, 0.31, 0.145, 0.075], [-0.12, 0, 0.395, 0.195, 0.09], [0.06, 0, 0.385, 0.19, 0.09], [0.24, 0, 0.29, 0.14, 0.075], [0.38, -0.005, 0.15, 0.07, 0.05], [0.46, -0.012, 0, 0, 0]]), RM = loft([[-0.435, 0.006, 0, 0, 0], [-0.4, 0.004, 0.2, 0.025, 0.02], [-0.29, 0, 0.345, 0.028, 0.022], [-0.12, -0.005, 0.432, 0.028, 0.022], [0.06, -0.008, 0.422, 0.028, 0.022], [0.24, -0.01, 0.325, 0.026, 0.02], [0.38, -0.012, 0.18, 0.022, 0.018], [0.485, -0.016, 0, 0, 0]]);
  const HD = loft([[-0.685, -0.002, 0, 0, 0], [-0.67, -0.004, 0.03, 0.028, 0.03], [-0.625, 0, 0.058, 0.056, 0.05], [-0.56, 0.004, 0.08, 0.075, 0.062], [-0.49, 0, 0.076, 0.066, 0.06], [-0.41, -0.006, 0.072, 0.056, 0.06], [-0.3, -0.012, 0.09, 0.056, 0.06], [-0.2, -0.012, 0.06, 0.03, 0.03]]);
  const S = new Skin({ root: [null, 0, 0, 0], pel: ["root", 0, 0, 0.05], nk1: ["pel", 0, -0.005, -0.36], head: ["nk1", 0, 0, -0.47], jaw: ["head", 0, -0.022, -0.575], lidR: ["head", 0.07, 0.03, -0.6], t1: ["pel", 0, -0.02, 0.42], fAR: ["pel", 0.29, -0.02, -0.27], fBR: ["fAR", 0.5, -0.04, -0.3], hAR: ["pel", 0.2, -0.03, 0.3] });
  S.scale = 0.7; S.sig = 0.02; S.later = []; S.chain("body", [["pel"]], [0, 0, -0.6]); S.chain("jaw", [["jaw"]], [0, 0, -0.6]); zWeights(S, "pel", [["nk1", -0.385, 0.025], ["head", -0.47, 0.035]], [["t1", 0.44, 0.03]]);
  put(S, "body", SH, 0.02); put(S, "body", RM, 0.02); put(S, "body", HD, 0.02); S.rc("body", [0, -0.02, 0.4], [0, -0.03, 0.56], 0.028, 0.01, 0.03); for (const s of [1, -1]) S.el("body", [s * 0.066, 0.036, -0.592], [0.024, 0.024, 0.032], 0.02, { one: 1 }); const ml = (z) => -0.028 + 0.012 * smooth(-0.6, -0.685, z) + 0.008 * smooth(-0.6, -0.565, z); mouthCut(S, HD, ml, -0.572, 0.0015, 0.004);
  eyes(S, [0.082, 0.04, -0.598], [0.9, 0.12, -0.42], 0.0205, 0.35, { c: "#3a2412", c2: "#0c0704", pu: 0.6, ir: 1.05, w: "#5a5648", lid: "#8a8452", rim: "#24230f" });
  S.paint = (p, x, y, z, nx, ny, nz) => { const fi = HD(x, y, z), top = min(SH(x, y, z), RM(x, y, z)) < 0.011 && fi > 0.004 && ny > -0.35, w = n3(x * 14, y * 14, z * 14); if (top) { set(p, "#a8925a"); p.lg = 1; p.fu = 0.5; p.gl = 0; return; }
    set(p, "#d9c58a"); mix(p.a, "#efe2b4", smooth(0.2, -0.5, ny)); p.fu = z < -0.38 ? smooth(-0.045, -0.02, y) : smooth(-0.2, 0.3, ny); p.gl = 0.3; if (z < -0.655) { mix(p.a, "#8a7a4a", 0.6); p.fu = 0; } if (fi < -0.009 && z < -0.565) { set(p, "#c98a78"); p.fu = 0; } mix(p.a, "#6a5f34", smooth(0.005, 0.001, abs(y - ml(z))) * smooth(-0.57, -0.58, z)); if (p.g === 1) p.fu *= 0.3; };
  S.mesh([-0.47, -0.13, -0.47, 0.47, 0.22, 0.58], [0.024, 0.017, 0.024]); headMesh(S, [-0.11, -0.09, -0.7, 0.11, 0.1, -0.42], [0.0095, 0.009, 0.0095]); headMesh(S, [-0.09, -0.09, -0.7, 0.09, 0.01, -0.54], [0.0095, 0.0085, 0.01], 1); S.later.forEach((f) => f());
  const skin = (o, p, n, t, c) => { set(o, "#e2d096"); o.fu = n.y > 0 ? 1 : 0.35 * smooth(0.2, 0.5, t); o.gl = 0.3; mix(o.a, "#f2e6bc", n.y < 0 ? 0.6 : 0); };
  for (const s of [1, -1]) { const n = s > 0 ? "R" : "L"; foil(S, mirrorX([[V3(0.13, 0.0, -0.33), V3(0.15, 0.0, -0.17), 0.08], [V3(0.25, -0.015, -0.375), V3(0.27, -0.02, -0.18), 0.07], [V3(0.36, -0.025, -0.41), V3(0.39, -0.03, -0.2), 0.05], [V3(0.5, -0.035, -0.42), V3(0.52, -0.04, -0.2), 0.036], [V3(0.64, -0.045, -0.35), V3(0.61, -0.05, -0.16), 0.028], [V3(0.76, -0.055, -0.22), V3(0.7, -0.058, -0.08), 0.02], [V3(0.835, -0.06, -0.07), V3(0.8, -0.062, 0.0), 0.012], [V3(0.86, -0.062, 0.04), V3(0.855, -0.062, 0.045), 0]], s), blendT(S, ["pel", "fA" + n, "fB" + n], [0.16, 0.47], 0.12), skin, { n: 20, m: 8 });
    foil(S, mirrorX([[V3(0.13, -0.03, 0.27), V3(0.1, -0.035, 0.38), 0.05], [V3(0.25, -0.035, 0.31), V3(0.17, -0.04, 0.45), 0.035], [V3(0.345, -0.04, 0.4), V3(0.25, -0.045, 0.52), 0.022], [V3(0.385, -0.045, 0.5), V3(0.32, -0.045, 0.56), 0.012], [V3(0.385, -0.045, 0.56), V3(0.37, -0.045, 0.575), 0]], s), blendT(S, ["hA" + n], []), skin, { n: 10, m: 6 }); }
  for (const s of [1, -1]) sph(S, V3(s * 0.012, 0.022, -0.679), [0.004, 0.003, 0.004], "head", "#2a2412", { n: 6, m: 4 });
  S.info = { mouth: [0, -0.02, -0.68], anim: animTurtle, lo: 1.0, lc: -0.7 }; return S;
}
export function zelva() { return make("zelva", tpl("zelva", turtleSkin, { t: "mokra", s: 3, n: 0.001, d: 0.15, rim: 0.4, rough: 0.5, env: 0.9 }, SCUTES), 1.15, { r: 0.55, h: 0.35, len: 1.35, low: 0.115 }); }
function animTurtle(m, s, dt) {
  const u = m.userData, B = u.B, A = state(m, s, dt, ["eat", "swim", "sleep"], 2.4), t = A.t, W = A.w; dt = A.dt; const sl = W.sleep, ea = W.eat, mv = max(smooth(0.03, 0.8, A.v), W.swim * 0.85) * (1 - sl), rest = max(sl, ea);
  A.ph += dt * (0.9 + 1.25 * mv); const p = A.ph, am = (0.22 + 0.4 * mv) * (1 - rest * 0.88), tug = smooth(0.55, 0.95, sin(t * 1.5)), ch = sin(t * 7);
  B.root.position.y = 0.025 * am * -sin(p - 0.5) * 2 + 0.012 * sin(t * 0.8) * (1 - rest) + 0.085 * ea; B.root.rotation.set(-0.08 * ea + 0.07 * am * cos(p - 0.4) + clamp(A.vy, -1, 1) * 0.35, 0.03 * sin(t * 0.6) * ea, clamp(A.tu * 0.4, -0.5, 0.5) + 0.05 * sin(t * 0.5) * (1 - rest));
  for (const S of [1, -1]) { const n = S > 0 ? "R" : "L", q = sin(p), v = cos(p), tr = A.tu * 0.15 * S; B["fA" + n].rotation.set(0.45 * am * 1.6 * v - 0.12 * ea, S * (0.3 * am * v - 0.45 * sl - 0.1 * ea + 0.12 * ea * sin(t * 0.8 + S)) + tr, S * (am * 1.5 * q + 0.1 * (1 - rest) - 0.13 * sl - 0.1 * ea)); B["fB" + n].rotation.set(0, -S * (0.5 * sl), S * (am * 0.95 * sin(p - 0.8) + 0.06 * sl)); B["hA" + n].rotation.set(0, S * (0.18 * sin(p * 0.5 + S) * (1 - sl) + 0.25 * sl) - A.tu * 0.2, S * (0.12 * sin(p + 1) * (1 - rest) - 0.05)); }
  B.nk1.rotation.set(0.1 * am * sin(p) - 0.24 * ea + 0.12 * ea * tug - 0.1 * sl + A.lp * 0.4, A.look * 0.4 + A.tu * 0.15 + 0.22 * ea * sin(t * 0.55), 0); B.head.rotation.set(-0.12 * am * sin(p) - 0.16 * ea + 0.3 * ea * tug + 0.04 * sl + A.lp * 0.4, A.look * 0.5 + A.tu * 0.12 + ea * (0.18 * sin(t * 0.55 - 0.5) + tug * 0.12 * sin(t * 14)), 0.12 * ea * sin(t * 1.1)); B.jaw.rotation.x = -(ea * (0.16 + 0.15 * ch) + 0.02); B.t1.rotation.y = 0.2 * sin(p * 0.6);
  face(u, A, { ear: 0, lid: sl * 1.3 + ea * 0.15 }, dt);
}

/* ===========================================================
   HOBOTNICA: osem lovk iz verig kosti, barva v senčilniku
   =========================================================== */
const OCT = { key: "hobot", pars: HASH + `
uniform vec4 uO; vec3 pal(float x){ x = fract(x)*4.; vec3 a = vec3(.62,.10,.05), b = vec3(.33,.10,.55), c = vec3(.03,.42,.50), d = vec3(.92,.62,.14); return x<1. ? mix(a,b,smoothstep(.25,.75,x)) : x<2. ? mix(b,c,smoothstep(.25,.75,x-1.)) : x<3. ? mix(c,d,smoothstep(.25,.75,x-2.)) : mix(d,a,smoothstep(.25,.75,x-3.)); }`, col: `
  { float k = vMt.z; float lu = dot(diffuseColor.rgb, vec3(.3,.6,.1)); float s1 = vn(vRp*9.), s2 = vn(vRp*26.+5.); float dist = length(vRp-vec3(0.,.3,-.1)); vec3 a = pal(uO.z*.16 - dist*.55); vec3 w = wor(vRp*13.); float ring = smoothstep(.16,.24,w.x)*smoothstep(.42,.34,w.x), dt0 = smoothstep(.2,.13,w.x); a = mix(a, vec3(.98,.93,.8), (dt0*.85+ring*.0)*step(.35,w.z)); a = mix(a, a*.35, ring*step(.35,w.z)*.8);
    diffuseColor.rgb = mix(diffuseColor.rgb, a*(.65+.9*s1), uO.x*k);
    vec3 sa = mix(vec3(.50,.40,.25), vec3(.22,.19,.13), smoothstep(.38,.66,s1)); sa = mix(sa, vec3(.68,.60,.45), smoothstep(.6,.8,s2)); diffuseColor.rgb = mix(diffuseColor.rgb, sa*(.7+.5*s2), uO.y*(.25+.75*k)); xh += (s2*.006*uO.y + dt0*.002*uO.x)*k; }` };
const ARM = 8, AJ = [0, 0.17, 0.36, 0.55, 0.74], armDir = (i) => { const a = (i + 0.5) / ARM * TAU; return V3(sin(a), 0, -cos(a)); };
const armP = (i, t) => { const d = armDir(i), q = V3(d.z, 0, -d.x).multiplyScalar(i % 2 ? 1 : -1), r = 0.07 + 0.76 * sin(min(t, 1) * 1.35) / sin(1.35), c = 0.2 * smooth(0.35, 1, t) ** 1.4; return d.multiplyScalar(r).addScaledVector(q, c).add(V3(0, 0.075 * (1 - t) ** 2.5 + armR(t) * 0.92 + 0.08 * smooth(0.74, 1, t) ** 2, 0)); };
function armR(t) { return 0.056 * max(0, 1 - t) ** 0.85 + 0.0055; }
function octopusSkin() {
  const bn = { root: [null, 0, 0, 0], pel: ["root", 0, 0.11, 0], mant: ["pel", 0, 0.24, 0.06], head: ["pel", 0, 0.2, -0.02], lidR: ["head", 0.08, 0.34, -0.12], sif: ["head", 0.1, 0.2, 0.02] }; for (let i = 0; i < ARM; i++) for (let j = 0; j < 5; j++) { const p = armP(i, AJ[j]); bn[`a${i}${j}`] = [j ? `a${i}${j - 1}` : "pel", p.x, p.y, p.z]; }
  const S = new Skin(bn); S.scale = 0.6; S.sig = 0.04; S.later = []; S.chain("body", [["pel"]], [0, 0.3, 0]); S.chain("mant", [["mant"]], [0, 0.5, 0.3]); S.chain("head", [["head"]], [0, 0.4, -0.1]);
  S.el("mant", [0, 0.375, 0.155], [0.155, 0.165, 0.215], 0.09, { rot: [0.55, 0, 0] }).el("mant", [0, 0.47, 0.27], [0.09, 0.1, 0.11], 0.1).el("head", [0, 0.265, -0.045], [0.115, 0.115, 0.115], 0.09).rc("body", [0, 0.2, -0.01], [0, 0.09, 0], 0.11, 0.17, 0.1).el("head", [0.082, 0.35, -0.085], [0.048, 0.052, 0.05], 0.035);
  for (let i = 0; i < ARM; i++) { const d = armDir(i); S.rc("body", [d.x * 0.08, 0.115, d.z * 0.08], [d.x * 0.19, 0.075, d.z * 0.19], 0.055, 0.03, 0.05, { one: 1 }); }
  eyes(S, [0.1, 0.36, -0.115], [0.62, 0.16, -0.77], 0.0375, 0.38, { c: "#f0b93a", c2: "#7a3410", pu: 0.5, ir: 1.0, w: "#f6e8cf", lid: "#b5533a", rim: "#4a1a10" });
  const base = (p, x, y, z, under) => { const w = n3(x * 9, y * 9, z * 9), w2 = n3(x * 26, y * 26, z * 26); set(p, "#a8452c"); mix(p.a, "#7c2a1c", smooth(0.1, 0.7, w)); mix(p.a, "#cf7448", smooth(0.0, 0.8, w2) * 0.55); mix(p.a, "#eec09c", under * 0.92); p.fu = 1 - under * 0.7; p.gl = 0.28; };
  S.paint = (p, x, y, z, nx, ny, nz) => { base(p, x, y, z, smooth(-0.35, -0.85, ny)); mix(p.a, "#7a2a1c", smooth(0.066, 0.05, hypot(abs(x) - 0.098, (y - 0.36), z + 0.11)) * 0.4); };
  S.mesh([-0.24, 0.0, -0.24, 0.24, 0.64, 0.44], [0.0205, 0.0205, 0.0205]); S.later.forEach((f) => f());
  sweep(S, [V3(0.07, 0.2, 0.05), V3(0.125, 0.2, 0.0), V3(0.165, 0.215, -0.045), V3(0.185, 0.23, -0.07)], 8, 9, (t) => lerp(0.032, 0.021, t), () => [[S.bi.sif, 1], [0, 0], [0, 0], [0, 0]], (o, p, n, t) => { base(o, p.x, p.y, p.z, 0.25); if (t > 0.97) set(o, "#4a1c14"); });
  for (let i = 0; i < ARM; i++) {
    const pts = Array.from({ length: 15 }, (_, k) => armP(i, k / 14)), W = blendT(S, [0, 1, 2, 3, 4].map((j) => `a${i}${j}`), AJ.slice(1), 0.085), up = V3(0, 1, 0), Wr = (t) => { const r = W(t); if (t < 0.12) { const k = smooth(0.12, 0.02, t) * 0.7; return [[S.bi.pel, k], [r[0][0], 1 - k], [0, 0], [0, 0]]; } return r; };
    sweep(S, pts, 34, 11, (t, a) => armR(t) * (1 + 0.1 * cos(a * 2)), Wr, (o, p, n, t, a) => { const un = smooth(-0.25, -0.75, sin(a)); base(o, p.x, p.y, p.z, un); });
    /* priseski v dveh vrstah */
    const cv = new THREE.CatmullRomCurve3(pts, false, "centripetal"), T = V3(), X = V3(), Y = V3(); for (let k = 0; k < (LV.LOW ? 8 : 19); k++) { const t = 0.1 + 0.85 * (k / (LV.LOW ? 8 : 19)) ** 0.93, r = armR(t), c = cv.getPoint(t); cv.getTangent(t, T); X.crossVectors(T, up).normalize(); Y.crossVectors(X, T).normalize(); for (const s of [1, -1]) { const n = X.clone().multiplyScalar(s * 0.8).addScaledVector(Y, -0.6), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), n), sz = r * 0.36; S.add(new THREE.CylinderGeometry(0.75, 1, 0.55, LV.LOW ? 5 : 7, 1, true), new THREE.Matrix4().compose(c.clone().addScaledVector(n, r * 1.0), q, V3(sz, sz, sz)), W(t), "#f3cdb0", { gl: 0.3, fu: 0.35 }); if (!LV.LOW) S.add(new THREE.CircleGeometry(0.76, 7).rotateX(-PI / 2), new THREE.Matrix4().compose(c.clone().addScaledVector(n, r * 1.0 + sz * 0.2), q, V3(sz, sz, sz)), W(t), "#a95f4c", { gl: 0.2, fu: 0.2 }); } }
  }
  S.info = { mouth: [0, 0.12, -0.16], anim: animOcto, lo: 1.1, lc: -0.6 }; return S;
}
const OMO = { t: "zrna", s: 2.6, n: 0.006, d: 0.28, rim: 0.6, rough: 0.45, env: 1 };
export function hobotnica() { const U = { uO: { value: new THREE.Vector4() } }, g = ownMat(make("hobotnica", template("hobotnica", octopusSkin, OMO), 0.9, { r: 0.45, h: 0.52, len: 1.4, low: 0 }), skinMat(OMO, { ...OCT, u: U })); g.userData.uO = U.uO.value; return g; }
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _y = V3(0, 1, 0), _k = V3();
function animOcto(m, s, dt) {
  const u = m.userData, B = u.B, A = state(m, s, dt, ["show", "hide", "walk"], 2.2), t = A.t, W = A.w; dt = A.dt; const mv = max(smooth(0.03, 0.4, A.v), W.walk * 0.9), sh = W.show, pk = 0.5 + 0.5 * sin(t * 0.55), hi = W.hide * (0.86 + 0.14 * pk);
  u.uO.set(sh, max(hi * 0.96, 0), t, 0); A.ph += dt * (1.2 + mv * 3.4); const p = A.ph, br = sin(t * 1.7), rise = sh * 0.05 + mv * 0.05 + 0.006 * br - hi * 0.045;
  B.pel.position.y = 0.13 + 0.035 * hi + rise + 0.014 * mv * sin(p * 2); B.pel.rotation.set(-0.06 * mv, 0.04 * sin(p) * mv, 0.05 * mv * sin(p)); const infl = 1 + 0.045 * br + 0.09 * sh * (0.5 + 0.5 * sin(t * 2.2)); B.mant.scale.set(infl * (1 + 0.12 * hi), infl * (1 - 0.3 * hi), infl * (1 + 0.06 * hi)); B.mant.rotation.set(0.1 * sin(t * 0.8) - 0.18 * sh + 0.42 * hi + 0.18 * mv, 0.08 * sin(t * 0.6), 0.09 * sin(p) * mv + 0.05 * sin(t * 0.7));
  B.head.position.y = 0.09 - 0.035 * hi + 0.02 * pk * hi; B.head.rotation.set(A.lp * 0.4 + 0.05 * sin(t * 0.9), A.look * 0.6 + 0.16 * sin(t * 0.5) * (0.4 + hi), 0.05 * sin(t * 0.7)); B.sif.scale.setScalar(1 + 0.12 * br); B.sif.rotation.y = 0.2 * br;
  for (let i = 0; i < ARM; i++) {
    const d = armDir(i), c = i % 2 ? 1 : -1, sd = Math.sign(d.x) || 1, ph = p + i * 2.36, st = max(0, sin(ph)), sw = -cos(ph); _k.crossVectors(d, _y);   /* + kot okoli _k dvigne konico */
    for (let j = 0; j < 5; j++) { const f = j / 4;
      let li = [0.0, -0.02, 0.02, 0.05, 0.1][j] + 0.035 * sin(t * 1.1 + i * 1.9 - j * 0.8) - (j === 0 ? rise * 2.2 : 0) + (j === 1 ? rise * 1.6 : 0), ya = (0.05 + 0.09 * f) * sin(t * 0.85 + i * 1.7 - j * 0.9);
      li += mv * st * [0.42, 0.12, -0.32, -0.3, 0.2][j]; ya += mv * (sd * sw * abs(d.x) * [0.3, 0.12, 0.02, -0.1, -0.12][j]); li += mv * abs(d.z) * sw * (d.z < 0 ? 1 : -1) * [0.0, 0.1, -0.16, 0.06, 0][j];
      li += sh * ([0.22, 0.08, 0.12, 0.3, 0.5][j] + 0.16 * sin(t * 2 - j * 0.9 + i * 0.8)); ya += sh * c * [0, 0.05, 0.12, 0.35, 0.55][j];
      li = lerp(li, [0.3, -0.1, -0.16, 0.1 + 0.12 * (i % 3), 0.1][j] + 0.03 * sin(t * 0.9 + i + j), hi); ya = lerp(ya, [0.45, 0.95, 0.95, 0.85, 1.1][j] * (1 - 0.1 * (i % 2)) - c * 0.22 * f, hi);
      _q.setFromAxisAngle(_k, li); _q2.setFromAxisAngle(_y, ya); B[`a${i}${j}`].quaternion.copy(_q2).multiply(_q); }
  }
  face(u, A, { ear: 0, lid: 0.12 + hi * 0.38 * (1 - pk * 0.6) - sh * 0.1 }, dt);
}

/* ===========================================================
   MORSKI KONJIČEK
   =========================================================== */
function seahorseSkin() {
  const L = [[0.178, 0.006], [0.15, 0.03], [0.112, 0.043], [0.07, 0.036], [0.025, 0.014], [-0.025, 0.002], [-0.075, 0.012], [-0.12, 0.034], [-0.165, 0.044], [-0.21, 0.034], [-0.245, 0.006], [-0.254, -0.032], [-0.236, -0.064], [-0.205, -0.07], [-0.184, -0.05], [-0.19, -0.026], [-0.208, -0.024], [-0.213, -0.038]].map(([y, z]) => V3(0, y, z)), cv = new THREE.CatmullRomCurve3(L, false, "centripetal"), tn = (y0, from = 0) => { for (let i = Math.round(from * 400); i < 400; i++) if (cv.getPoint(i / 400).y < y0) return i / 400; return 1; };
  const tN = tn(0.135), tC = tn(0.065), T = [tn(-0.085), tn(-0.15), tn(-0.215), 0.665, 0.75, 0.83, 0.9], pp = (t) => { const p = cv.getPoint(t); return [0, p.y, p.z]; }, bn = { root: [null, 0, 0, 0], pel: ["root", 0, -0.03, 0.005], chest: ["pel", ...pp(tC)], nk1: ["chest", ...pp(tN)], head: ["nk1", 0, 0.172, 0.004], lidR: ["head", 0.02, 0.2, -0.05], fAR: ["head", 0.03, 0.165, -0.005], dor: ["pel", 0, -0.02, 0.052] }; T.forEach((t, i) => (bn["t" + (i + 1)] = [i ? "t" + i : "pel", ...pp(t)]));
  const S = new Skin(bn); S.scale = 0.3; S.sig = 0.012; S.later = []; S.chain("head", [["head"]], [0, 0.2, -0.1]); S.weights = () => { S.cw = {}; return [[[S.bi.head, 1], [0, 0], [0, 0], [0, 0]], "head"]; };
  const H = S; H.el("head", [0, 0.194, -0.036], [0.03, 0.034, 0.042], 0.02).el("head", [0, 0.172, -0.01], [0.026, 0.028, 0.03], 0.025).rc("head", [0, 0.186, -0.066], [0, 0.166, -0.142], 0.0165, 0.0105, 0.02).el("head", [0, 0.1625, -0.152], [0.0125, 0.0145, 0.011], 0.008).rc("head", [0, 0.222, -0.03], [0, 0.244, -0.02], 0.015, 0.009, 0.012).el("head", [0.021, 0.2, -0.046], [0.014, 0.0165, 0.0165], 0.008).el("head", [0, 0.205, -0.09], [0.004, 0.009, 0.016], 0.01);
  eyes(S, [0.032, 0.202, -0.048], [0.94, 0.08, -0.33], 0.0148, 0.4, { c: "#f2e2a0", c2: "#b0641a", pu: 0.52, ir: 1.0, w: "#f0c050", lid: "#d8952a", rim: "#5a2f0c" });
  const col = (p, x, y, z, k = 0) => { const w = n3(x * 24, y * 24, z * 24); set(p, "#edae26"); mix(p.a, "#c06a16", smooth(-0.1, 0.75, w) * 0.8); mix(p.a, "#f8dc84", k); p.gl = 0.25; };
  S.paint = (p, x, y, z, nx, ny) => { col(p, x, y, z, smooth(0.0, -0.7, ny) * 0.6); const a = atan2(y - 0.202, z + 0.048), d = hypot(y - 0.202, z + 0.048); mix(p.a, "#fbe9a8", smooth(0.35, 0.8, sin(a * 9)) * smooth(0.015, 0.02, d) * smooth(0.042, 0.03, d) * 0.85); if (z < -0.075) mix(p.a, "#8c4a14", 0.55 * smooth(0.3, 0.7, sin(z * 190))); if (z < -0.158) set(p, "#5c2810"); };
  S.mesh([-0.045, 0.135, -0.075, 0.045, 0.262, 0.03], [0.0054, 0.0054, 0.0054]); S.mesh([-0.025, 0.142, -0.17, 0.025, 0.216, -0.066], [0.0042, 0.0042, 0.005]); S.later.forEach((f) => f());
  /* telo z obročki koščenih ploščic */
  const rad = (t) => { const y = cv.getPoint(t).y; if (t < tC) return lerp(0.027, 0.045, smooth(tN * 0.7, tC, t)); if (t < T[0]) { const q = (t - tC) / (T[0] - tC); return lerp(0.045, 0.029, q) + 0.017 * sin(PI * q ** 0.8); } return lerp(0.029, 0.0062, ((t - T[0]) / (1 - T[0])) ** 0.72); }, RN = 40, ringT = (t) => { const d = (t * RN) % 1; return 1 - abs(d - 0.5) * 2; };
  const W = blendT(S, ["nk1", "chest", "pel", ...T.map((_, i) => "t" + (i + 1))], [tN, tC, ...T], 0.03), front = V3(0, 0, -1), side = V3(1, 0, 0);
  sweep(S, L, 164, 16, (t, a) => { const r = rad(t), q = ringT(t), trunk = smooth(T[0] + 0.04, T[0] - 0.05, t) * smooth(tN * 0.5, tC, t); return r * (1 + 0.13 * (q - 0.45)) * (1 + 0.06 * cos((t < T[0] ? 8 : 4) * a + (t < T[0] ? 0 : PI))) * (1 + 0.2 * trunk * abs(sin(a)) - 0.08 * trunk * abs(cos(a))); }, (t) => W(t), (o, p, n, t, a) => { col(o, p.x, p.y, p.z, smooth(-0.2, -0.95, n.z) * 0.75 * smooth(T[0] + 0.1, T[0], t)); mix(o.a, "#8c4712", smooth(0.45, 0.0, ringT(t)) * 0.5); mix(o.a, "#a85a14", smooth(0.55, 0.9, sin(t * RN * TAU / 5)) * 0.55); mix(o.a, "#fdeba8", smooth(0.7, 1, ringT(t)) * 0.35); }, { side });
  /* bodičke na grebenih obročkov, krona */
  const T3 = V3(), sp = (c, d, l, r, w) => S.tube([c, c.clone().addScaledVector(d, l)], (t) => r * (1 - t * 0.9), (t) => (t > 0.5 ? "#ffe9a0" : "#e0941e"), w, { n: 1, seg: 5, gl: 0.3 }); for (let i = 1; i < 31; i++) { const t = (i + 0.5) / RN, c = cv.getPoint(t); cv.getTangent(t, T3); const Y = V3().crossVectors(side, T3).normalize(), r = rad(t), l = (t < T[0] ? 0.011 : 0.008) * (1 - t * 0.5); for (const a of t < T[0] ? [0.25, 0.75, 1.25, 1.75] : [0.25, 0.75, 1.25, 1.75]) { const d = V3(cos(a * PI), 0, 0).addScaledVector(Y, sin(a * PI)).normalize(); if (!(LV.LOW && i % 2)) sp(c.clone().addScaledVector(d, r * 0.98), d, l, 0.0042 * (1 - t * 0.6), W(t)); } }
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; sp(V3(sin(a) * 0.006, 0.246, -0.021 - cos(a) * 0.006), V3(sin(a) * 0.55, 0.9, -cos(a) * 0.55 + 0.1).normalize(), 0.017, 0.0048, [[S.bi.head, 1], [0, 0], [0, 0], [0, 0]]); } for (const s of [1, -1]) { sp(S.hit([s * 0.016, 0.3, -0.05], [0, -1, 0]).add(V3(0, -0.002, 0)), V3(s * 0.5, 0.8, -0.3).normalize(), 0.01, 0.004, [[S.bi.head, 1], [0, 0], [0, 0], [0, 0]]); sp(V3(s * 0.024, 0.172, -0.03), V3(s * 0.8, -0.6, 0).normalize(), 0.009, 0.004, [[S.bi.head, 1], [0, 0], [0, 0], [0, 0]]); }
  /* plavutke: pahljača na hrbtu in za lici */
  const ray = (o, p, n, t, c, k) => { set(o, "#f8d668"); mix(o.a, "#d98a1c", smooth(0.2, 0.9, sin(t * k * TAU)) * 0.7); mix(o.a, "#8f4a12", smooth(0.86, 0.95, c) * 0.8); o.gl = 0.3; };
  foil(S, Array.from({ length: 9 }, (_, i) => { const q = i / 8, a = lerp(0.95, -0.75, q), l = 0.062 * sin(PI * (0.12 + 0.76 * q)) ** 0.5; return [V3(0, lerp(0.022, -0.052, q), 0.048 + 0.006 * sin(q * PI)), V3(0, lerp(0.022, -0.052, q) + sin(a) * l * 0.75, 0.05 + cos(a) * l), 0.005]; }), blendT(S, ["dor"], []), (o, p, n, t, c) => ray(o, p, n, t, c, 11), { n: 44, m: 5, shape: (t) => 0.0011 * sin(t * 11 * TAU) });
  for (const s of [1, -1]) foil(S, mirrorX(Array.from({ length: 6 }, (_, i) => { const a = lerp(1.0, -1.0, i / 5); return [V3(0.024, 0.166 + sin(a) * 0.008, 0.0), V3(0.036, 0.166 + sin(a) * 0.03, 0.004 + cos(a) * 0.034), 0.004]; }), s), blendT(S, [s > 0 ? "fAR" : "fAL"], []), (o, p, n, t, c) => ray(o, p, n, t, c, 7), { n: 24, m: 4 });
  S.info = { mouth: [0, 0.162, -0.162], anim: animSeahorse, lo: 1.1, lc: -0.7 }; return S;
}
export function konjicek() { return make("konjicek", tpl("konjicek", seahorseSkin, { t: "zrna", s: 6, n: 0.0012, d: 0.25, rim: 0.7, rough: 0.5, r: 0.001, env: 1 }), 1.15, { r: 0.14, h: 0.6, len: 0.3, low: 0.3 }); }
function animSeahorse(m, s, dt) {
  const u = m.userData, B = u.B, A = state(m, s, dt, ["hang", "swim", "eat"], 2.6), t = A.t, W = A.w; dt = A.dt; const ha = W.hang, ea = W.eat, mv = max(smooth(0.02, 0.3, A.v), W.swim), sw = 0.24 * sin(t * 0.8) + 0.08 * sin(t * 1.7), q = (t * 0.42) % 1, aim = pulse(q, 0.1, 0.5, 0.56, 0.6) * ea, snap = pulse(q, 0.56, 0.6, 0.66, 0.85) * ea;
  /* ko se drži z repkom, se telo ziba okoli repka */
  const rz = ha * sw + 0.04 * sin(t * 0.7) * (1 - ha) - 0, rx = -0.1 * mv - 0.05 + ha * 0.13 * sin(t * 0.63 + 1) - 0.2 * aim, py = -0.235 * ha; B.root.rotation.set(rx, 0.1 * sin(t * 0.4), rz + clamp(A.tu * 0.2, -0.3, 0.3)); B.root.position.set(py * sin(rz), 0.018 * sin(t * 1.3) * (1 - ha) + py * (1 - cos(rz)), py * -sin(rx) * -1 * ha);
  B.chest.rotation.set(0.04 * sin(t * 1.1) - 0.1 * aim, 0, -0.3 * rz); B.nk1.rotation.set(0.04 * sin(t * 1.3 - 0.4) - 0.16 * aim + 0.1 * snap + A.lp * 0.4, A.look * 0.5 + 0.1 * sin(t * 0.45), -0.35 * rz); B.head.rotation.set(0.05 * sin(t * 1.3 - 0.8) - 0.3 * aim + 0.42 * snap + A.lp * 0.4, A.look * 0.5 + 0.12 * sin(t * 0.45 - 0.5) + ea * 0.15 * sin(t * 0.9), 0);
  for (let i = 1; i <= 7; i++) { const op = mv * [0.02, 0.06, 0.14, 0.3, 0.32, 0.2, 0.1][i - 1], cu = ha * [-0.02, -0.03, -0.06, -0.16, -0.12, -0.1, -0.1][i - 1]; B["t" + i].rotation.set(-op + 0.05 * sin(t * 1.2 - i * 0.6) * (1 - ha * 0.8) + cu * -1 * -1, 0, (i < 4 ? -rz * 0.25 * ha : 0) + 0.03 * sin(t * 0.9 - i * 0.5) * (1 - ha)); }
  B.dor.rotation.set(0.05 * sin(t * 17), 0.5 * sin(t * 25), 0); for (const S of [1, -1]) B[S > 0 ? "fAR" : "fAL"].rotation.set(0.2 * sin(t * 23), S * (0.35 + 0.4 * sin(t * 27 + S)), 0); face(u, A, { ear: 0, lid: 0.05 }, dt);
}

/* ===========================================================
   RAKOVICA: hodi postrani, noge s kinematiko na tleh
   =========================================================== */
const LEG = [[-0.05, 0.42, -0.3], [0.0, 0.3, -0.1], [0.045, 0.3, 0.13], [0.085, 0.22, 0.32]].map(([z, r, a], i) => { const hx = 0.135 - i * 0.004, ln = [0.27, 0.295, 0.285, 0.24][i], az = [-0.42, -0.1, 0.2, 0.58][i]; return { h: [hx, 0.115, z], az, k: [hx + cos(az) * ln * 0.48, 0.2 - i * 0.006, z + sin(az) * ln * 0.48], t: [hx + cos(az) * ln, 0.004, z + sin(az) * ln] }; });
function crabSkin() {
  const bn = { root: [null, 0, 0, 0], pel: ["root", 0, 0.12, 0], head: ["pel", 0, 0.16, -0.09], lidR: ["head", 0.05, 0.24, -0.12], cAR: ["pel", 0.115, 0.125, -0.085], cBR: ["cAR", 0.215, 0.13, -0.155], cCR: ["cBR", 0.2, 0.135, -0.245], cFR: ["cCR", 0.178, 0.165, -0.305], mpR: ["pel", 0.02, 0.1, -0.125] }; LEG.forEach((l, i) => { bn[`l${i}AR`] = ["pel", ...l.h]; bn[`l${i}BR`] = [`l${i}AR`, ...l.k]; });
  const S = new Skin(bn), R = rng(9); S.scale = 0.4; S.sig = 0.012; S.later = []; S.chain("body", [["pel"]], [0, 0.2, 0]); S.chain("head", [["head"]], [0, 0.26, -0.13]); S.chain("claw", [["cAR"], ["cBR", 0.02], ["cCR", 0.015]], [0.17, 0.13, -0.36], 1);
  /* oklep: širok spredaj, zožen zadaj */
  S.el("body", [0, 0.135, -0.015], [0.188, 0.066, 0.125], 0.03).el("body", [0, 0.13, 0.055], [0.115, 0.052, 0.085], 0.05).el("body", [0, 0.105, -0.01], [0.135, 0.045, 0.11], 0.03); for (const [x, z, r] of [[0.06, -0.02, 0.045], [0.0, 0.05, 0.05], [0.095, 0.03, 0.035]]) S.el("body", [x, 0.18, z], [r, 0.014, r * 0.9], 0.02);
  for (let i = 0; i < 5; i++) { const a = -0.62 + i * 0.27, c = [cos(a) * 0.182, 0.135, -0.015 + sin(a) * 0.122]; S.rc("body", c, [c[0] * 1.13, 0.14, c[2] * 1.1 - 0.016], 0.013, 0.004, 0.01); } for (const x of [0.014, 0.034]) S.rc("body", [x, 0.147, -0.118], [x * 1.05, 0.15, -0.142], 0.009, 0.004, 0.008);
  S.rc("head", [0.045, 0.155, -0.1], [0.052, 0.208, -0.122], 0.0125, 0.0105, 0.012).el("head", [0.053, 0.226, -0.127], [0.024, 0.026, 0.024], 0.008);
  S.rc("claw", [0.11, 0.122, -0.08], [0.212, 0.128, -0.15], 0.025, 0.03, 0.012).rc("claw", [0.215, 0.13, -0.155], [0.203, 0.135, -0.225], 0.03, 0.028, 0.008).el("claw", [0.194, 0.14, -0.285], [0.037, 0.051, 0.066], 0.012, { rot: [0, 0.18, 0] }).rc("claw", [0.185, 0.118, -0.32], [0.158, 0.118, -0.4], 0.024, 0.008, 0.02);
  eyes(S, [0.053, 0.228, -0.13], [0.34, 0.12, -0.93], 0.0245, 0.75, { c: "#3a2010", c2: "#0c0604", pu: 0.72, ir: 1.12, w: "#f7f0e4", lid: "#d8542e", rim: "#4a150a" });
  const col = (p, x, y, z, un) => { const w = n3(x * 22, y * 22, z * 22), w2 = n3(x * 60, y * 60, z * 60); set(p, "#cf3f20"); mix(p.a, "#8f1f12", smooth(0.15, 0.75, w) * 0.7); mix(p.a, "#ee7a3c", smooth(0.15, 0.9, w2) * 0.6); mix(p.a, "#f3cfa0", un); p.gl = 0.45; };
  S.paint = (p, x, y, z, nx, ny, nz, c) => { col(p, x, y, z, smooth(-0.1, -0.7, ny) * 0.95 + (c === "clawR" || c === "clawL" ? 0 : 0)); if (c.startsWith("claw")) { mix(p.a, "#f0b080", smooth(0.1, -0.6, ny) * 0.5); mix(p.a, "#3a1510", smooth(-0.362, -0.38, z)); } if (c === "head") mix(p.a, "#f6d6a8", 0.5 * smooth(0.2, 0.15, y)); if (c === "body" && ny > 0.4) for (const [a, b, r] of [[0.075, -0.045, 0.011], [0.045, 0.01, 0.008], [0.1, 0.02, 0.009], [0.03, 0.07, 0.008], [0.12, -0.03, 0.007], [0, -0.05, 0.009]]) mix(p.a, "#fbd9a4", smooth(r, r * 0.55, hypot(abs(x) - a, z - b)) * 0.9); };
  S.mesh([-0.222, 0.045, -0.17, 0.222, 0.215, 0.155], [0.0105, 0.0085, 0.0105]); for (const s of [1, -1]) { S.mesh(s > 0 ? [0.02, 0.16, -0.16, 0.085, 0.262, -0.095] : [-0.085, 0.16, -0.16, -0.02, 0.262, -0.095], 0.0068); S.mesh(s > 0 ? [0.125, 0.07, -0.42, 0.262, 0.205, -0.085] : [-0.262, 0.07, -0.42, -0.125, 0.205, -0.085], [0.0085, 0.0088, 0.0095]); } S.later.forEach((f) => f());
  const mk = (pts, r, W, dark, fl = 0.8) => sweep(S, pts, 9, 8, (t, a) => r(t) * (1 - (1 - fl) * abs(cos(a))), () => W, (o, p, n, t) => { col(o, p.x, p.y, p.z, smooth(0.0, -0.8, n.y) * 0.6); if (dark) mix(o.a, "#3a1510", smooth(dark, dark + 0.12, t)); mix(o.a, "#f6b070", smooth(0.1, 0, t) * 0.6); });
  for (const s of [1, -1]) { const n = s > 0 ? "R" : "L", one = (b) => [[S.bi[b + n], 1], [0, 0], [0, 0], [0, 0]], v = (a) => V3(a[0] * s, a[1], a[2]);
    LEG.forEach((l, i) => { const h = v(l.h), k = v(l.k), t = v(l.t), mid = k.clone().lerp(t, 0.5).add(V3(s * 0.018, 0.012, 0)); mk([h.clone().lerp(k, -0.25), h.clone().lerp(k, 0.4).add(V3(0, 0.006, 0)), k], (q) => lerp(0.017, 0.0165, q) * (0.75 + 0.35 * sin(q * PI)), one(`l${i}A`)); sph(S, k, 0.0132, `l${i}A${n}`, "#c8411f", { gl: 0.4 }); mk([k, k.clone().lerp(mid, 0.5).add(V3(s * 0.005, 0.004, 0)), mid], (q) => 0.0135 * (0.75 + 0.35 * sin(q * PI)), one(`l${i}B`)); mk([mid.clone().lerp(k, 0.06), mid.clone().lerp(t, 0.5).add(V3(s * 0.007, 0, 0)), t], (q) => 0.0105 * (1 - q * 0.86), one(`l${i}B`), 0.62); });
    /* premični prst klešč in zobci */
    mk([v([0.19, 0.166, -0.3]), v([0.186, 0.184, -0.345]), v([0.166, 0.166, -0.392]), v([0.156, 0.14, -0.408])], (q) => 0.0215 * (1 - q * 0.72), one("cF"), 0.62, 0.75); for (let i = 0; i < 3; i++) sph(S, v([0.177 - i * 0.006, 0.137, -0.342 - i * 0.017]), 0.0062, "cC" + n, "#f7e2c4", { n: 6, m: 4, gl: 0.4 });
    mk([v([0.022, 0.12, -0.112]), v([0.024, 0.104, -0.134]), v([0.016, 0.086, -0.13])], (q) => 0.0125 * (1 - q * 0.4), one("mp")); S.tube([v([0.024, 0.145, -0.128]), v([0.036, 0.165, -0.17]), v([0.05, 0.16, -0.21])], (t) => 0.0026 * (1 - t * 0.8), "#a93a20", "head", { n: 4, seg: 4 }); }
  S.info = { mouth: [0, 0.1, -0.135], anim: animCrab, lo: 1.15, lc: -0.7 }; return S;
}
export function rakovica() { return make("rakovica", tpl("rakovica", crabSkin, { t: "zrna", s: 4.5, n: 0.0022, d: 0.3, rim: 0.5, rough: 0.55, env: 1.1 }), 0.98, { r: 0.28, h: 0.27, len: 0.45, low: 0 }); }
const LL = LEG.map((l) => { const a = hypot(hypot(l.k[0] - l.h[0], l.k[2] - l.h[2]), l.k[1] - l.h[1]), b = hypot(hypot(l.t[0] - l.k[0], l.t[2] - l.k[2]), l.t[1] - l.k[1]); return { a, b, ga: atan2(l.k[1] - l.h[1], hypot(l.k[0] - l.h[0], l.k[2] - l.h[2])), gb: atan2(l.t[1] - l.k[1], hypot(l.t[0] - l.k[0], l.t[2] - l.k[2])) }; });
const _e = new THREE.Euler(0, 0, 0, "YXZ");
function animCrab(m, s, dt) {
  const u = m.userData, B = u.B, A = state(m, s, dt, ["walk", "show", "eat"], 4), t = A.t, W = A.w, sc = u.sc; dt = A.dt; const sh = W.show, ea = W.eat, mv = max(smooth(0.02, 0.2, A.v), W.walk); A.sd ||= Math.random() < 0.5 ? 1 : -1; A.yw = damp(A.yw || 0, mv > 0.3 && (A.v > 0.03 || W.walk > 0.5) ? 1 : 0, 5, dt);
  /* telo je obrnjeno bočno na smer gibanja */
  B.root.rotation.y = A.sd * PI / 2 * A.yw; const v = max(A.v, W.walk * 0.35) / sc, be = 0.58, St = 0.085 * mv, fr = mv * max(0.9, v * be / 0.085); A.ph += dt * fr; const bob = 0.006 * sin(A.ph * TAU * 2) * mv + 0.016 * abs(sin(t * 3.4)) * sh + 0.002 * sin(t * 1.6), py = 0.12 + bob + 0.012 * sh - 0.012 * ea, tz = 0.05 * sin(t * 1.7) * sh, tx = 0.1 * sh - 0.05 * ea; B.pel.position.y = py; B.pel.rotation.set(tx, 0, tz + 0.03 * sin(A.ph * TAU) * mv);
  _e.set(tx, 0, B.pel.rotation.z); for (const S of [1, -1]) { const n = S > 0 ? "R" : "L"; LEG.forEach((l, i) => {
    /* smer hoje je lokalni ∓x telesa */
    const q = (A.ph + (i % 2 ? 0.5 : 0) + (S > 0 ? 0 : 0.5)) % 1, dx = q < be ? lerp(0.5, -0.5, q / be) : lerp(-0.5, 0.5, smooth(0, 1, (q - be) / (1 - be))), up = q < be ? 0 : sin(PI * (q - be) / (1 - be)), jig = sh * max(0, sin(t * 3.4 + i * 1.6 + S)) * 0.02; _k.set(l.t[0] * S + dx * St * A.sd * A.yw, l.t[1] + up * 0.045 * mv + jig, l.t[2] + dx * -St * (1 - A.yw)); _k.y -= py; _q.setFromEuler(_e).invert(); _k.applyQuaternion(_q); _k.x -= l.h[0] * S; _k.y -= l.h[1] - 0.12; _k.z -= l.h[2];
    const Q = LL[i], rr = hypot(_k.x, _k.z), d = clamp(hypot(rr, _k.y), 0.05, (Q.a + Q.b) * 0.998), az = atan2(_k.z, _k.x * S), g = atan2(_k.y, rr), al = Math.acos(clamp((Q.a * Q.a + d * d - Q.b * Q.b) / (2 * Q.a * d), -1, 1)), a1 = g + al, bx = cos(g) * d - cos(a1) * Q.a, by = sin(g) * d - sin(a1) * Q.a, a2 = atan2(by, bx);
    /* najprej v ravnino noge, tam upogib, potem nazaj na želeni azimut */
    const rot = (b, y, z0) => { _q.setFromAxisAngle(_y, y); _q2.setFromAxisAngle(_ax.set(-sin(l.az) * 1, 0, cos(l.az) * S), z0 * 1); b.quaternion.copy(_q).multiply(_q2); }; rot(B[`l${i}A${n}`], -(az - l.az) * S, a1 - Q.ga); rot(B[`l${i}B${n}`], 0, a2 - Q.gb - (a1 - Q.ga)); });
    const wv = t * 3.4, big = sh * (0.75 + 0.25 * sin(wv + (S > 0 ? 0 : PI))), f = (t * 0.55 + (S > 0 ? 0 : 0.5)) % 1, e = ea * pulse(f, 0.15, 0.4, 0.62, 0.85), pick = ea * (1 - pulse(f, 0.05, 0.3, 0.72, 0.95)), sn = max(0, sin(t * 9 + S * 1.4)) * sh, pin = ea * (0.35 * pulse(f, 0.86, 0.95, 0.99, 1.0) + 0.2 * pulse(f, 0, 0.03, 0.08, 0.14));
    B["cA" + n].rotation.set(0.15 * sin(t * 0.9 + S) * 0.15 + big * 0.55 - pick * 0.22 + e * 0.05, S * (-0.12 * mv - 0.15 * sh + 0.1 * e), S * (big * 0.5)); B["cB" + n].rotation.set(big * 0.75 - pick * 0.1 + e * 0.1, S * (0.1 - 0.15 * sh * sin(wv) + e * 1.0), 0); B["cC" + n].rotation.set(big * 0.35 + 0.05 * sin(t * 1.1) - pick * 0.2, S * (0.12 + e * 1.0 - sh * 0.25), S * -e * 0.4); B["cF" + n].rotation.x = 0.08 + 0.05 * sin(t * 1.3 + S) + sn * 0.55 + pin; B["mp" + n].rotation.set(0.12 * sin(t * (3 + 9 * ea) + S), S * 0.16 * sin(t * (2.4 + 9 * ea) + S), 0); }
  B.head.rotation.set(A.lp * 0.3 + 0.06 * sin(t * 1.2), A.look * 0.5 + 0.1 * sin(t * 0.8), 0.05 * sin(t * 1.9)); face(u, A, { ear: 0, lid: ea * 0.1 }, dt);
}
const _ax = V3();

/* ===========================================================
   RIBA KLOVN
   =========================================================== */
const CLOWN = { key: "klovn", col: `
  if(vMt.w < .5){ float y = vRp.y, z = vRp.z; float a = abs(z+.128+.05*y+.9*y*y)-.0215-.05*max(y,0.), b = abs(z-.012+.028*cos(y*26.)*smoothstep(.09,0.,abs(y)))-.024+.05*abs(y), c = abs(z-.142)-.013; float d = min(a, min(b, c)); float e = max(fwidth(d), .0006); float w = 1.-smoothstep(-e, e, d), k = 1.-smoothstep(-e, e, d-.0085-.004*sin(y*60.)); vec3 bl = vec3(.012,.01,.012); diffuseColor.rgb = mix(diffuseColor.rgb, bl, k*vMt.z); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93,.95,.97), w*vMt.z); }` };
function clownSkin() {
  const F = loft([[-0.244, -0.006, 0, 0, 0], [-0.236, -0.006, 0.027, 0.025, 0.026], [-0.205, -0.003, 0.045, 0.054, 0.05], [-0.16, 0, 0.058, 0.082, 0.076], [-0.09, 0, 0.064, 0.106, 0.1], [-0.01, 0, 0.062, 0.114, 0.108], [0.07, 0, 0.046, 0.09, 0.086], [0.13, 0, 0.028, 0.056, 0.054], [0.17, 0, 0.016, 0.042, 0.041], [0.2, 0, 0.004, 0.036, 0.036]]), ml = (z) => -0.017 + 0.009 * smooth(-0.232, -0.215, z);
  const S = new Skin({ root: [null, 0, 0, 0], pel: ["root", 0, 0, -0.02], head: ["pel", 0, 0, -0.1], jaw: ["head", 0, -0.01, -0.21], lidR: ["head", 0.05, 0.02, -0.18], t1: ["pel", 0, 0, 0.05], t2: ["t1", 0, 0, 0.13], t3: ["t2", 0, 0, 0.19], fAR: ["pel", 0.058, -0.018, -0.082], vAR: ["pel", 0.022, -0.09, -0.07] });
  S.scale = 0.3; S.sig = 0.015; S.later = []; S.chain("body", [["pel"]], [0, 0, -0.2]); S.chain("jaw", [["jaw"]], [0, 0, -0.2]); const W = zWeights(S, "pel", [["head", -0.1, 0.03]], [["t1", 0.05, 0.035], ["t2", 0.12, 0.03], ["t3", 0.18, 0.02]]); put(S, "body", F, 0.01); for (const s of [1, -1]) S.el("body", [s * 0.047, 0.018, -0.176], [0.012, 0.022, 0.022], 0.012, { one: 1 }); mouthCut(S, F, ml, -0.214, 0.0008, 0.004);
  eyes(S, [0.058, 0.02, -0.18], [0.93, 0.08, -0.36], 0.0205, 0.42, { c: "#ffb347", c2: "#b04a08", pu: 0.72, ir: 1.08, w: "#fff3e0", lid: "#e8650f", rim: "#1a0a04" });
  const org = (p, x, y, z) => { set(p, "#f4690c"); mix(p.a, "#ffa02c", smooth(0.0, -0.08, y) * 0.75); mix(p.a, "#c93f05", smooth(0.05, 0.12, y) * 0.6); };
  S.paint = (p, x, y, z, nx, ny) => { org(p, x, y, z); p.gl = 0.45; if (z < -0.2 && F(x, y, z) < -0.005 && abs(ny) > 0.2) { set(p, "#a8402c"); p.lg = 1; } mix(p.a, "#8a2a06", smooth(0.0032, 0.001, abs(y - ml(z))) * smooth(-0.21, -0.216, z) * 0.7); };
  S.mesh([-0.075, -0.12, -0.2, 0.075, 0.125, 0.205], [0.0085, 0.0105, 0.0105]); headMesh(S, [-0.07, -0.085, -0.262, 0.07, 0.085, -0.188], [0.0046, 0.0038, 0.0046]); headMesh(S, [-0.05, -0.06, -0.262, 0.05, 0.0, -0.18], [0.0046, 0.0036, 0.0046], 1); S.later.forEach((f) => f());
  const fin = (N, band) => (o, p, n, t, c) => { org(o, p.x, p.y, p.z); mix(o.a, "#ffb648", (0.5 + 0.5 * sin(t * N * TAU)) * 0.35); mix(o.a, "#120a08", smooth(0.79, 0.84, c)); mix(o.a, "#ffe2bc", smooth(0.96, 0.985, c)); o.gl = 0.35; o.lg = band ? 0 : 1; o.fu = band ? smooth(0.84, 0.76, c) : 0; }, rip = (N, k = 0.0012) => (t, c) => k * sin(t * N * TAU) * c;
  /* hrbtna plavut z zarezo, predrepna, repna, prsni, trebušni */
  const dh = (q) => 0.05 * smooth(-0.02, 0.18, q) * (1 - 0.42 * exp(-(((q - 0.55) / 0.09) ** 2))) * (1 + 0.35 * smooth(0.6, 0.8, q)) * sqrt(max(0, 1 - max(0, (q - 0.82) / 0.185) ** 2)); foil(S, Array.from({ length: 17 }, (_, i) => { const q = i / 16, z = lerp(-0.115, 0.13, q), a = F.at(z); return [V3(0, a.y + a.u - 0.008, z), V3(0, a.y + a.u + dh(q) + 0.001, z + 0.02 * q + 0.012), 0.008]; }), (t, p) => W(p.z), fin(18, 1), { n: 44, m: 6, shape: rip(18) });
  foil(S, Array.from({ length: 9 }, (_, i) => { const q = i / 8, z = lerp(0.03, 0.13, q), a = F.at(z); return [V3(0, a.y - a.d + 0.008, z), V3(0, a.y - a.d - 0.058 * sin(PI * (0.08 + 0.84 * q)) ** 0.6, z + 0.03), 0.007]; }), (t, p) => W(p.z), fin(10, 1), { n: 26, m: 6, shape: rip(10) });
  foil(S, Array.from({ length: 11 }, (_, i) => { const a = lerp(1.0, -1.0, i / 10), l = 0.092 * (1 - 0.1 * abs(a) ** 3); return [V3(0, sin(a) * 0.04, 0.178), V3(0, sin(a) * l * 0.98, 0.178 + cos(a) * l), 0.008]; }), blendT(S, ["t3"], []), fin(13), { n: 40, m: 7, shape: rip(13) });
  for (const s of [1, -1]) { foil(S, mirrorX(Array.from({ length: 9 }, (_, i) => { const a = lerp(1.15, -1.25, i / 8), l = 0.078; return [V3(0.054, -0.018 + sin(a) * 0.018, -0.085 + 0.004), V3(0.054 + cos(a) * l * 0.62, -0.02 + sin(a) * l * 0.92, -0.08 + cos(a) * l * 0.8), 0.006]; }), s), blendT(S, [s > 0 ? "fAR" : "fAL"], []), fin(11), { n: 30, m: 6, shape: rip(11) });
    foil(S, mirrorX(Array.from({ length: 6 }, (_, i) => { const q = i / 5; return [V3(0.018, -0.088, -0.095 + q * 0.035), V3(0.03, -0.088 - 0.075 * sin(PI * (0.2 + 0.6 * q)) * (1 - q * 0.3), -0.075 + q * 0.07), 0.006]; }), s), blendT(S, [s > 0 ? "vAR" : "vAL"], []), fin(6), { n: 18, m: 5, shape: rip(6) }); }
  S.info = { mouth: [0, -0.01, -0.25], anim: animClown, lo: 1.15, lc: -0.7 }; return S;
}
export function klovn() { return make("klovn", tpl("klovn", clownSkin, { t: "scale", s: 7, n: 0.0011, d: 0.14, rim: 0.7, rough: 0.4, env: 1.1 }, CLOWN), 1.1, { r: 0.16, h: 0.33, len: 0.57, low: 0.17 }); }
function animClown(m, s, dt) {
  const u = m.userData, B = u.B, A = state(m, s, dt, ["hide", "swim", "care"], 3), t = A.t, W = A.w; dt = A.dt; const hi = W.hide, ca = W.care, mv = max(smooth(0.03, 0.8, A.v), W.swim * 0.8, hi * 0.45); A.ph += dt * (3.2 + 6 * mv); const p = A.ph, am = 0.35 + 0.65 * mv, pk = hi * smooth(-0.35, 0.35, sin(t * 0.75)), nz = ca * max(0, sin(t * 5.5)) * smooth(-0.2, 0.4, sin(t * 0.6));
  /* skrivanje: se gnezdi med lovkami, pokuka in zleze nazaj */
  B.root.position.set(hi * 0.035 * sin(t * 1.9), 0.012 * sin(t * 1.4) + hi * (-0.1 + 0.12 * pk) + 0.07 * ca, hi * (0.07 - 0.12 * pk) - nz * 0.03 + 0.008 * sin(p)); B.root.rotation.set(-0.42 * ca - 0.08 * nz + hi * (0.16 * pk - 0.1) + clamp(A.vy, -1, 1) * 0.4, hi * 0.35 * sin(t * 0.95) + ca * 0.2 * sin(t * 0.6), clamp(A.tu * 0.25, -0.4, 0.4) + hi * 0.18 * sin(t * 1.9) + 0.03 * sin(t * 1.1));
  B.pel.rotation.y = 0.07 * am * sin(p); B.head.rotation.set(A.lp * 0.3, -0.1 * am * sin(p - 0.3) + A.look * 0.4 + A.tu * 0.12, 0); B.t1.rotation.y = 0.17 * am * sin(p - 0.9) - A.tu * 0.14; B.t2.rotation.y = 0.28 * am * sin(p - 1.7) - A.tu * 0.14; B.t3.rotation.y = 0.4 * am * sin(p - 2.5); B.jaw.rotation.x = -(0.08 + 0.1 * sin(t * 2.4) + nz * 0.35 + ca * 0.05);
  for (const S of [1, -1]) { const n = S > 0 ? "R" : "L", f = t * (6 + 5 * ca + 3 * hi); B["fA" + n].rotation.set(0.3 * cos(f + S * 0.6), S * (0.25 + 0.5 * sin(f + S * 0.6)), S * (0.15 + 0.2 * sin(f * 0.5))); B["vA" + n].rotation.set(-0.15 * mv, 0, S * (0.15 + 0.12 * sin(t * 2.4 + S))); } face(u, A, { ear: 0, lid: 0.04 }, dt);
}

/* ===========================================================
   MEDUZA: prosojen klobuk, utripa v senčilniku, ponoči sveti
   =========================================================== */
/* mt: x = faza, y = sijaj, z = prekrivnost, w = gibkost (0 klobuk … 1 konica lovke); cb: r = k (0 teme … 1 rob), g = polt */
function jellyMat(U) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0, envMapIntensity: 1.2, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = "attribute vec3 cb; attribute vec4 mt; varying vec4 vMt; varying vec3 vCb, vRp; uniform vec4 uJ;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
    vMt = mt; vCb = cb; vRp = position; { float k = cb.r, c = uJ.x, f = mt.w, ls = c*k*k; transformed.xz *= 1.-.34*ls*(1.-f*.35)+.05*(1.-c)*k*k; transformed.y += -.045*c*(1.-k)*0. + .035*c*(1.-k) - .05*ls;
      if(f > 0.){ float d = f*f, y = f*5.; transformed.x += d*.11*sin(uJ.y*1.5-y+mt.x*6.28)+d*uJ.z; transformed.z += d*.11*cos(uJ.y*1.2-y*.9+mt.x*9.)+d*.0; transformed.y += .07*f*c + d*uJ.w; } }`);
    s.fragmentShader = "varying vec4 vMt; varying vec3 vCb, vRp; uniform vec4 uJ; uniform vec4 uG;\n" + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
     float fr = 1.-abs(dot(normalize(vNormal), normalize(vViewPosition))); fr = fr*fr; diffuseColor.a = clamp(vMt.z*(.6+1.5*fr)+fr*.32*step(vMt.w,.001), 0., 1.);`).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
     { float wv = .55+.45*sin(uG.y*2.6 - (vCb.r*3.+vMt.w*7.)); totalEmissiveRadiance += diffuseColor.rgb*(.16+fr*.2); vec3 gc = mix(vec3(.25,.75,1.), vec3(.85,.35,1.), clamp(vCb.g,0.,1.)); totalEmissiveRadiance += gc*gc*(vMt.y*(.35+.75*wv)+fr*.4)*uG.x*1.25; diffuseColor.a = min(1., diffuseColor.a*(1.+uG.x*.55)); }`); };
  m.customProgramCacheKey = () => "azvmeduza"; return m;
}
function jellySkin() {
  const S = new Skin({ root: [null, 0, 0, 0], pel: ["root", 0, 0.1, 0], head: ["pel", 0, 0.12, 0] }), R0 = 0.3, W = [[S.bi.pel, 1], [0, 0], [0, 0], [0, 0]], w = () => W, sg = low(80, 0.6), R = rng(5), up = V3(0, 1, 0); S.scale = 0.5;
  const P = (o, k, tint, a, em, fx, ph) => { o.b = [k, tint, 0]; o.f = ph; o.gl = em; o.fu = a; o.lg = fx; }, bell = (k, a, q) => { const th = k * 1.78, sc = 1 + 0.03 * cos(a * 8) * smooth(0.75, 1, k), r = R0 * q * (sin(min(th, PI / 2)) + (th > PI / 2 ? -0.1 * (th - PI / 2) : 0)) * sc; return V3(cos(a) * r, 0.02 + 0.235 * q * cos(th) + (k > 0.9 ? -0.024 * (k - 0.9) * 10 * (0.5 + 0.5 * cos(a * 16)) : 0), sin(a) * r); };
  /* lovke ob robu */
  for (let i = 0; i < 32; i++) { const a = (i + 0.5) / 32 * TAU, e = bell(0.97, a, 0.97), ln = 0.55 + 0.4 * R(), ph = i / 32 * 3; sweep(S, [e, e.clone().add(V3(cos(a) * 0.03, -ln * 0.3, sin(a) * 0.03)), e.clone().add(V3(cos(a) * 0.01, -ln * 0.65, sin(a) * 0.01)), e.clone().add(V3(-cos(a) * 0.02, -ln, -sin(a) * 0.02))], 12, 4, (t) => 0.0052 * (1 - t * 0.6) * (1 + 0.35 * sin(t * 60)), w, (o, p, n, t) => { set(o, "#d9b8ff"); mix(o.a, "#ff9ed6", 0.5 * (i % 2)); P(o, 1, i % 2, 0.62, 0.75, max(0.002, t * 0.95), ph); }); }
  /* štirje nagubani ustni kraki */
  for (let j = 0; j < 4; j++) { const a = (j + 0.5) / 4 * TAU, n = low(96, 0.4), c = 8, d = V3(cos(a), 0, sin(a)), q = V3(-d.z, 0, d.x); grid(S, n, c, (i, k) => { const t = i / n, u = k / c * 2 - 1, wd = 0.062 * (1 - t * 0.55) * smooth(-0.05, 0.12, t), ru = 0.032 * abs(u) ** 1.3 * sin(t * 44 + u * 2.2 + j) * (1 - t * 0.35); return d.clone().multiplyScalar(0.045 + 0.05 * sin(t * 2.5) + ru).addScaledVector(q, u * wd + 0.012 * sin(t * 23 + u)).add(V3(0, 0.1 - t * 0.78, 0)); }, w, (o, p, nr, t, k) => { const e = abs(k * 2 - 1); set(o, "#f3dcff"); mix(o.a, "#e08ae0", e * 0.75); P(o, 0.3, 0.75, 0.42 + 0.35 * e, 0.45 + 0.5 * e, max(0.002, t * 0.85), 0.3 * j); }); }
  /* zavihani obročki v klobuku */
  for (let j = 0; j < 4; j++) { const a = j / 4 * TAU, c = V3(cos(a) * 0.098, 0.135, sin(a) * 0.098); sweep(S, Array.from({ length: 13 }, (_, i) => { const b = a + PI + 0.55 + (i / 12) * (TAU - 1.1); return c.clone().add(V3(cos(b) * 0.056, 0.006 * sin(i * 2), sin(b) * 0.056)); }), 26, 7, (t) => 0.0145 * (0.75 + 0.3 * sin(t * 40)) * sqrt(max(0.02, sin(PI * t))), w, (o) => { set(o, "#c65fd8"); mix(o.a, "#8f4be0", 0.4); P(o, 0.35, 0.8, 0.85, 0.9, 0, 0); }); }
  /* notranja in zunanja ploskev klobuka */
  for (const [q, inn] of [[0.86, 1], [1, 0]]) grid(S, low(20), sg, (i, k) => bell((i / low(20)) ** 0.9 * (inn ? 0.93 : 1), k / sg * TAU, q), w, (o, p, n, i, k) => { const a = k * TAU, kk = i ** 0.9, st = smooth(0.55, 0.95, cos(a * 8)) * smooth(0.32, 0.6, kk) * (1 - inn), dot = smooth(0.35, 0.8, n3(p.x * 34, p.y * 34, p.z * 34)) * (1 - inn); set(o, inn ? "#cfd8ff" : "#dcd0ff"); mix(o.a, "#8fb8ff", smooth(0.3, 0, kk) * 0.6); mix(o.a, "#8d3fd0", st * 0.85); mix(o.a, "#b06cf0", smooth(0.9, 0.98, kk) * 0.8); mix(o.a, "#ffffff", dot * 0.5); P(o, kk, st + smooth(0.8, 1, kk) * 0.5, inn ? 0.1 : 0.2 + 0.4 * st + 0.3 * smooth(0.9, 1, kk) + 0.12 * dot, inn ? 0.05 : 0.14 + 0.7 * st + 0.7 * smooth(0.92, 1, kk) + dot * 0.3, 0, 0); }, { wrap: 1 });
  S.info = { mouth: [0, 0.0, -0.1], anim: animJelly }; return S;
}
let halo; const haloTex = () => { if (halo) return halo; const c = document.createElement("canvas"), x = c.getContext("2d"); c.width = c.height = 128; const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(190,200,255,1)"); g.addColorStop(0.35, "rgba(130,120,255,.38)"); g.addColorStop(1, "rgba(80,60,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); halo = new THREE.CanvasTexture(c); halo.colorSpace = THREE.SRGBColorSpace; return halo; };
export function meduza() {
  const U = { uJ: { value: new THREE.Vector4() }, uG: { value: new THREE.Vector4() } }, g = ownMat(make("meduza", template("meduza", jellySkin, {}), 1.0, { r: 0.32, h: 1.1, len: 0.65, low: 0.75 }), jellyMat(U)); for (const l of g.children[0].levels) { l.object.castShadow = l.object.receiveShadow = false; l.object.renderOrder = 3; }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); sp.scale.setScalar(1.9); sp.renderOrder = 2; sp.raycast = () => {}; g.add(sp); Object.assign(g.userData, { uJ: U.uJ.value, uG: U.uG.value, sp }); return g;
}
function animJelly(m, s, dt) {
  const u = m.userData, B = u.B, A = state(m, s, dt, ["swim", "show", "sleep"], 1.8), t = A.t, W = A.w; dt = A.dt; const mv = max(smooth(0.02, 0.4, A.v), W.swim), sl = W.sleep; A.ph += dt * lerp(lerp(0.42, 0.75, mv), 0.16, sl); const q = A.ph % 1, c = pulse(q, 0, 0.24, 0.32, 0.95) * lerp(lerp(0.7, 1, mv), 0.22, sl), th = pulse(q, 0.06, 0.26, 0.4, 0.95);
  A.dx = damp(A.dx || 0, clamp(A.tu, -1, 1) * 0.12 + 0.04 * sin(t * 0.4), 1.5, dt); u.uJ.set(c, t, A.dx, mv * 0.1 * th); const gl = W.show * (0.85 + 0.25 * sin(t * 1.9)); u.uG.set(gl + 0.06, t, 0, 0); u.sp.material.opacity = gl * 0.55; u.sp.visible = gl > 0.01; u.sp.position.y = B.root.position.y;
  B.root.position.y = 0.05 * th * (1 - sl) + 0.02 * sin(t * 0.6); B.root.rotation.set(-0.35 * smooth(0.02, 0.5, A.v) + 0.08 * sin(t * 0.5), t * 0.03, 0.09 * sin(t * 0.37) + A.tu * 0.12);
}

/* ===========================================================
   SKAT
   =========================================================== */
const RAY = { key: "skat", pars: HASH + "uniform vec4 uS; uniform vec3 uSc;", col: `
  if(vMt.w > .5){ vec3 w = wor(vec3(vRp.x*7.5, .5, vRp.z*7.5)); float e = max(fwidth(w.x),.01), r = .17+.13*w.z; float fq = max(smoothstep(-.34,-.27,vRp.z), smoothstep(.2,.3,abs(vRp.x))); float s = fq*smoothstep(r+e, r-e, w.x), h = fq*smoothstep(r+.13+e,r+.05,w.x)-s; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.035,.04,.05), h*.5*vMt.z); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.83,.88,.88), s*vMt.z);
    float n = vn(vRp*7.)*.6+vn(vRp*19.)*.3+vn(vRp*60.)*.1; float k = smoothstep(.68,.56, n+(1.-uS.x)*.75-abs(vRp.x)*.12+vMt.y*.0); diffuseColor.rgb = mix(diffuseColor.rgb, uSc*(.8+.4*vn(vRp*140.)), k*.94); xh += k*.006*(.5+vn(vRp*40.)); }
  else { float x = abs(vRp.x), z = vRp.z; float mo = abs(z+.315-.10*x*x*6.)-.0085; mo = max(mo, x-.082); float e = .003; vec3 dk = vec3(.33,.17,.15); diffuseColor.rgb = mix(diffuseColor.rgb, dk, smoothstep(e,-e,mo)*vMt.z); float no = length((vec2(x,z)-vec2(.058,-.372))*vec2(1.,1.5))-.0135; diffuseColor.rgb = mix(diffuseColor.rgb, dk, smoothstep(e,-e,no)*vMt.z);
    for(int i=0;i<5;i++){ float g = max(abs(z+.235-float(i)*.036-.25*(x-.11)*(x-.11)*8.)-.0035, abs(x-.115+float(i)*.006)-.028); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.55,.36,.32), smoothstep(e,-e,g)*vMt.z*.8); } }` };
const RW = 0.88, rLead = (a) => -0.4 + 0.47 * a ** 1.35 - 0.1 * exp(-((a / 0.17) ** 2)), rTrail = (a) => 0.4 - 0.21 * a ** 0.85 - 0.075 * sin(a * PI) - 0.1 * a ** 5;
function raySkin() {
  const S = new Skin({ root: [null, 0, 0, 0], pel: ["root", 0, 0, 0.05], head: ["pel", 0, 0.03, -0.22], lidR: ["head", 0.09, 0.1, -0.33], wAR: ["pel", 0.17, 0, -0.02], wBR: ["wAR", 0.4, 0, 0.0], wCR: ["wBR", 0.62, 0, 0.05], t1: ["pel", 0, 0.012, 0.36], t2: ["t1", 0, 0.014, 0.6], t3: ["t2", 0, 0.014, 0.86], t4: ["t3", 0, 0.014, 1.12], hAR: ["pel", 0.05, 0, 0.36] }), up = V3(0, 1, 0);
  S.scale = 0.9; S.sig = 0.03; S.later = []; S.chain("body", [["pel"]], [0, 0, 0.3]); const thk = (a) => 0.022 + 0.155 * exp(-((a / 0.3) ** 2)) + 0.03 * (1 - a), wx = (x, z) => { const s = x > 0 ? "R" : "L", a = abs(x), r = [[S.bi.pel, 1]]; if (z < -0.12 && a < 0.2) { const h = smooth(-0.14, -0.3, z) * smooth(0.2, 0.12, a); r[0][1] = 1 - h; r.push([S.bi.head, h]); } for (const [b, c, w] of [["wA", 0.17, 0.09], ["wB", 0.4, 0.11], ["wC", 0.62, 0.11]]) { const k = smooth(c - w, c + w, a); if (k > 0) { for (const e of r) e[1] *= 1 - k; r.push([S.bi[b + s], k]); } } r.sort((p, q) => q[1] - p[1]); while (r.length < 4) r.push([0, 0]); const q = r.slice(0, 4), t = q.reduce((p, e) => p + e[1], 0); for (const e of q) e[1] /= t; return q; };
  const top = (o, p) => { const w = n3(p.x * 4, 0, p.z * 4), a = abs(p.x) / RW; set(o, "#4c545f"); mix(o.a, "#333b46", 0.5 + 0.5 * w); mix(o.a, "#6c7682", smooth(0.1, 0, abs(p.x)) * 0.25); mix(o.a, "#262c36", smooth(0.6, 1, a) * 0.6); o.lg = 1; o.fu = 1; o.gl = 0.25; };
  const N = low(64, 0.5), M = low(17, 0.6), at = (i, k) => { const q = i / N * 2 - 1, a = min(1, abs(q)) , u0 = k <= M ? k / M : (2 * M - k) / M, u = (1 - cos(PI * u0)) / 2, L = rLead(a), T = max(L + 0.002, rTrail(a) + (a > 0.9 ? 0 : 0)), z = lerp(L, T, u), y0 = 1.3 * sqrt(u) * (1 - u) + 0.32 * u * (1 - u), t = thk(a) * min(1, (1 - a) * 9 + 0.15), y = k <= M ? y0 * t * 1.25 : -y0 * t * 0.62; return V3(q * RW, y + 0.02 * a, z); };
  grid(S, N, M * 2, at, (t, k, p) => wx(p.x, p.z), (o, p, n, t, k) => { if (k < 0.5) top(o, p); else { set(o, "#f3efe6"); mix(o.a, "#6b7480", smooth(0.62, 0.95, abs(p.x) / RW) * 0.6); mix(o.a, "#7a828c", smooth(0.02, 0, abs(p.z - rLead(abs(p.x) / RW))) * 0.5); o.lg = 0; o.fu = 1; o.gl = 0.2; } }, { wrap: 1 });
  /* glava z očmi, ki gledata iz hrbta */
  S.el("body", [0, 0.035, -0.27], [0.105, 0.075, 0.185], 0.04).el("body", [0.085, 0.082, -0.31], [0.036, 0.034, 0.055], 0.035); S.weights = (x, y, z) => { S.cw = {}; const h = smooth(-0.14, -0.26, z); return [[[S.bi.head, h], [S.bi.pel, 1 - h], [0, 0], [0, 0]], "body"]; }; eyes(S, [0.115, 0.1, -0.325], [0.82, 0.42, -0.38], 0.031, 0.3, { c: "#e0b24a", c2: "#6a4410", pu: 0.55, ir: 1.0, w: "#cfc6a8", lid: "#4c545f", rim: "#15191f" });
  S.paint = (p, x, y, z, nx, ny) => { top(p, V3(x, y, z)); mix(p.a, "#15191f", smooth(0.02, 0.012, hypot(abs(x) - 0.092, (z + 0.235) * 0.8)) * smooth(0.02, 0.05, y) * 0.9); }; S.mesh([-0.14, 0.012, -0.45, 0.14, 0.135, -0.05], [0.0125, 0.011, 0.0125]); S.later.forEach((f) => f());
  sweep(S, [V3(0, 0.014, 0.26), V3(0, 0.014, 0.45), V3(0, 0.014, 0.75), V3(0, 0.014, 1.1), V3(0, 0.014, 1.42)], 26, 8, (t) => 0.03 * (1 - t) ** 0.9 + 0.0045, blendT(S, ["pel", "t1", "t2", "t3", "t4"], [0.09, 0.3, 0.52, 0.74], 0.09), (o, p, n, t) => { top(o, p); o.fu = 0; if (n.y < -0.4 && t < 0.4) mix(o.a, "#d8d4ca", 0.6); });
  for (const s of [1, -1]) foil(S, mirrorX([[V3(0.02, 0.008, 0.3), V3(0.0, 0.008, 0.42), 0.03], [V3(0.1, 0.006, 0.33), V3(0.06, 0.006, 0.5), 0.022], [V3(0.15, 0.004, 0.41), V3(0.11, 0.004, 0.53), 0.012], [V3(0.158, 0.004, 0.5), V3(0.15, 0.004, 0.53), 0]], s), blendT(S, [s > 0 ? "hAR" : "hAL"], []), (o, p, n) => { top(o, p); o.fu = 0.6; if (n.y < 0) set(o, "#e8e4da"); }, { n: 8, m: 5 });
  foil(S, [[V3(0, 0.02, 0.52), V3(0, 0.02, 0.62), 0.012], [V3(0, 0.05, 0.57), V3(0, 0.05, 0.63), 0.008], [V3(0, 0.066, 0.62), V3(0, 0.066, 0.635), 0]], blendT(S, ["t1"], []), (o, p) => { top(o, p); o.fu = 0; }, { n: 6, m: 5 });
  S.info = { mouth: [0, -0.03, -0.33], anim: animRay, lo: 1.55, lc: -0.5 }; return S;
}
const RMO = { t: "mokra", s: 2, n: 0.0015, d: 0.3, rim: 0.5, rough: 0.45, env: 1 }; let sandG = null;
/* nasutje peska čez robove skata, ko se skrije */
function sandRing() { if (sandG) return sandG; const n = 72, r = 7, P = [], I = [], C0 = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU, q = V3(sin(a), 0, -cos(a)), ax = abs(sin(a)); let R = 0; for (let k = 0; k <= 60; k++) { const d = k / 60, x = abs(q.x * d) / RW, z = q.z * d; if (x < 1 && z > rLead(x) && z < max(rTrail(x), rLead(x))) R = d; } for (let j = 0; j <= r; j++) { const t = j / r, w = n3(cos(a) * 5, t * 2, sin(a) * 5), d = R + lerp(-0.13, 0.17, t) + 0.03 * w, y = -0.055 + (0.075 + 0.022 * w) * sin(PI * clamp(t * 1.02, 0, 1)) ** 1.2; P.push(q.x * d, y, q.z * d); const c = 0.86 + 0.14 * n3(cos(a) * 14, t * 6, sin(a) * 14); C0.push(c, c, c); } } for (let i = 0; i < n; i++) for (let j = 0; j < r; j++) { const a = i * (r + 1) + j, b = a + r + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } sandG = new THREE.BufferGeometry(); sandG.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); sandG.setAttribute("color", new THREE.Float32BufferAttribute(C0, 3)); sandG.setIndex(I); sandG.computeVertexNormals(); return sandG; }
export function skat() {
  const U = { uS: { value: new THREE.Vector4() }, uSc: { value: new THREE.Color("#d8c08e") } }, g = ownMat(make("skat", template("skat", raySkin, RMO), 1, { r: 0.7, h: 0.3, len: 1.9, low: 0.055 }), skinMat(RMO, { ...RAY, u: U })); const sa = new THREE.Mesh(sandRing(), new THREE.MeshStandardMaterial({ vertexColors: true, color: "#d8c08e", roughness: 1, side: THREE.DoubleSide })); sa.userData.shared = true; sa.receiveShadow = true; sa.visible = false; g.add(sa); g.addEventListener("removed", () => sa.material.dispose());
  Object.assign(g.userData, { uS: U.uS.value, sand: sa, setSand(c) { U.uSc.value.set(c); sa.material.color.set(c); } }); return g;
}
function animRay(m, s, dt) {
  const u = m.userData, B = u.B, A = state(m, s, dt, ["swim", "hide", "eat"], 2.2), t = A.t, W = A.w; dt = A.dt; const hi = W.hide, ea = W.eat, mv = max(smooth(0.03, 0.9, A.v), W.swim * 0.9) * (1 - hi), a0 = t - (A.a0.hide || 0), shf = hi * exp(-a0 * 0.9) * 1.0 + hi * 0.1 * smooth(0.985, 1, sin(t * 0.5)); A.ph += dt * (1.5 + 1.1 * mv + ea * 1.6 + shf * 14); const p = A.ph, am = (0.1 + 0.33 * mv) * (1 - ea * 0.4) * (1 - hi) + shf * 0.12;
  u.uS.x = smooth(0.2, 1, hi); u.sand.visible = hi > 0.03; u.sand.scale.set(0.9 + 0.1 * hi, 0.02 + smooth(0.15, 0.95, hi), 0.9 + 0.1 * hi);
  B.root.position.y = -0.05 * am * sin(p - 0.5) * 1.6 - hi * 0.02 + ea * (0.045 + 0.012 * sin(t * 2.2)); B.root.rotation.set(-0.08 * ea + 0.05 * am * cos(p) + clamp(A.vy, -1, 1) * 0.35, ea * 0.16 * sin(t * 0.8), clamp(A.tu * 0.45, -0.6, 0.6) * (1 - hi));
  for (const S of [1, -1]) { const n = S > 0 ? "R" : "L", f = p + (ea * S * 0.8), q = 1 + 0.25 * S * A.tu; B["wA" + n].rotation.set(0.16 * am * cos(f), 0, S * (am * 1.0 * sin(f) * q + 0.05 * (1 - hi) - 0.02 * hi - 0.07 * ea)); B["wB" + n].rotation.set(0.35 * am * cos(f - 0.7), 0, S * (am * 1.05 * sin(f - 0.75) + 0.04 * (1 - hi) - 0.03 * hi - 0.08 * ea)); B["wC" + n].rotation.set(0.5 * am * cos(f - 1.4), 0, S * (am * 1.25 * sin(f - 1.5) - 0.05 * hi - 0.06 * ea)); B["hA" + n].rotation.z = S * 0.12 * sin(p * 0.7) * (1 - hi); }
  B.head.rotation.set(-0.1 * ea + 0.08 * ea * sin(t * 3) - 0.1 * am * sin(p), (A.look * 0.2 + A.tu * 0.08 + ea * 0.12 * sin(t * 1.3)) * (1 - hi), 0); for (let i = 1; i < 5; i++) B["t" + i].rotation.set(0.05 * am * sin(p - i) + 0.02 * (1 - hi) * i * 0.5, (0.1 * sin(t * 0.9 - i * 0.7) - A.tu * 0.12) * (1 - hi * 0.8), 0);
  face(u, A, { ear: 0, lid: 0.02 + hi * 0.3 * (0.5 + 0.5 * sin(t * 0.7)) }, dt);
}

/* ===========================================================
   IZVOZ
   =========================================================== */
export const ANIMALS = {
  delfin: { make: delfin, move: "swim", speed: 2.4, acts: ["play", "jump", "care"] },
  zelva: { make: zelva, move: "swim", speed: 0.7, acts: ["eat", "swim", "sleep"] },
  hobotnica: { make: hobotnica, move: "walk", speed: 0.4, acts: ["show", "hide", "walk"] },
  konjicek: { make: konjicek, move: "swim", speed: 0.25, acts: ["hang", "swim", "eat"] },
  rakovica: { make: rakovica, move: "walk", speed: 0.35, acts: ["walk", "show", "eat"] },
  klovn: { make: klovn, move: "swim", speed: 0.7, acts: ["hide", "swim", "care"] },
  meduza: { make: meduza, move: "swim", speed: 0.3, acts: ["swim", "show", "sleep"] },
  skat: { make: skat, move: "swim", speed: 1.0, acts: ["swim", "hide", "eat"] },
  kit: { make: kit, move: "swim", speed: 1.5, acts: ["call", "swim", "care"] },
};
