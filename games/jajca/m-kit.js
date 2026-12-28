/* ===========================================================
   ZMAJEVA JAJCA — orodje za modele: kipar z oblačili, okostje
   dvonožcev in skupno gibanje. Stopala in dlani vodi obratna
   kinematika, zato noge ne drsijo in roke držijo predmete.
   =========================================================== */
import { THREE, TAU, lerp, clamp, smooth, damp, rnd, LITE, tr, tex } from "../sokol/core.js";
import * as AN from "../levcek/animals.js";
export { THREE, TAU, lerp, clamp, smooth, damp, rnd, LITE, tr, tex, AN };
export const { Skin, V3, C, mix, n3, rng, furMat, eye, lid, set, template, make, detail, face, pulse, TEX } = AN;
const { sin, cos, abs, min, max, hypot, sqrt, PI, atan2, exp, sign } = Math, NO = [0, 0];
export const one = (S, b) => [[S.bi[b], 1], NO, NO, NO];
export const shade = (c, k, to = "#2a1408") => { const q = [...(typeof c === "string" ? C(c) : c)]; mix(q, to, k); return q; }, tint = (c, k) => shade(c, k, "#ffffff");
export const at = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), V3(sx, sy, sz));
export const L3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

/* kipar, pri katerem ima lahko skupina svoje uteži kosti (krila, plašči): wf[g](x, y, z) → [[ime, utež] …] */
export class Kip extends Skin {
  constructor(b) { super(b); this.later = []; this.wf = {}; }
  weights(x, y, z, g = 0, L = this.P) { const f = this.wf[g]; if (!f) return super.weights(x, y, z, g, L); return [this.W(f(x, y, z)), "krilo"]; }
  W(l) { const r = l.filter((e) => e[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4), q = r.reduce((a, b) => a + b[1], 0) || 1, o = r.map(([n, k]) => [typeof n === "string" ? this.bi[n] : n, k / q]); while (o.length < 4) o.push(NO); this.cw = {}; return o; }
  /* zaobljen kvader */
  bx(ch, P, R, r, k = 0.01, o = {}) {
    const [px, py, pz] = P, rt = o.rot || [0, 0, 0], [rx, ry, rz] = R.map((v) => max(v - r, 0.0001));
    this._pr(ch, o, px, k, (s) => { const e = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rt[0], rt[1] * s, rt[2] * s, "YXZ")).elements, X = px * s; return (x, y, z) => { x -= X; y -= py; z -= pz; const a = abs(x * e[0] + y * e[1] + z * e[2]) - rx, b = abs(x * e[4] + y * e[5] + z * e[6]) - ry, c = abs(x * e[8] + y * e[9] + z * e[10]) - rz; return hypot(max(a, 0), max(b, 0), max(c, 0)) + min(max(a, b, c), 0) - r; }; }); return this;
  }
  /* poljubno polje; cut = odvzem (f < 0 je luknja) */
  fn(ch, g, k, f, sg) { this.P.push({ c: this.ci[ch], k, g, sg: sg || this.sig, sub: false, f }); return this; }
  cut(ch, g, k, f) { this.P.push({ c: this.ci[ch], k, g, sg: 0.02, sub: true, f }); return this; }
  /* zrcalna mreža na obeh straneh */
  two(b, c, g) { for (const s of [1, -1]) this.mesh(s > 0 ? b : [-b[3], b[1], b[2], -b[0], b[4], b[5]], c, g); return this; }
}
/* ploščat trak po ploskvi: pts točke, nr normale (ali funkcija točke), w širina, th debelina */
export function band(S, pts, nr, w, th, col, bone, o = {}) {
  const cv = new THREE.CatmullRomCurve3(pts, !!o.closed), n = AN.LOW ? Math.ceil((o.n || pts.length * 3) * 0.6) : o.n || pts.length * 3, W = Array.isArray(bone) ? bone : typeof bone === "function" ? null : one(S, bone), b0 = S.o.p.length / 3, T1 = V3(), N = V3(), B = V3(), q = V3(), m = V3(), K = [[-1, 0.2], [-0.86, 1], [0.86, 1], [1, 0.2], [1, -1], [-1, -1]], KN = [[-1, 0.3], [-0.25, 1], [0.25, 1], [1, 0.3], [0.6, -0.8], [-0.6, -0.8]];
  for (let i = 0; i <= n; i++) { const t = i / n, p = cv.getPoint(t); cv.getTangent(t, T1); if (typeof nr === "function") N.copy(nr(p, t)); else { const f = t * (nr.length - (o.closed ? 0 : 1)), j = Math.floor(f), a = nr[j % nr.length], b = nr[min(j + 1, o.closed ? 1e9 : nr.length - 1) % nr.length]; N.copy(a).lerp(b, f - j); } N.addScaledVector(T1, -N.dot(T1)).normalize(); B.crossVectors(T1, N).normalize(); const ww = typeof w === "function" ? w(t) : w, wt = W || bone(p);
    for (let k = 0; k < 6; k++) { const c0 = typeof col === "function" ? col(t, K[k][0]) : col, c = typeof c0 === "string" ? C(c0) : c0; q.copy(p).addScaledVector(B, K[k][0] * ww).addScaledVector(N, K[k][1] * th); m.copy(B).multiplyScalar(KN[k][0]).addScaledVector(N, KN[k][1]).normalize(); S._v(q.x, q.y, q.z, m.x, m.y, m.z, c, c, -1, o.gl || 0, o.fu ?? 0.25, 0, wt); } }
  const I = S.o.i; for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) { const a = b0 + i * 6 + k, b = b0 + i * 6 + (k + 1) % 6; I.push(a, b, a + 6, b, b + 6, a + 6); } if (!o.closed) for (let k = 1; k < 5; k++) { I.push(b0, b0 + k + 1, b0 + k); const e = b0 + n * 6; I.push(e, e + k, e + k + 1); } return S;
}
/* vrtenina iz profila [[r, y] …]; wob(a, r, y) → [faktor r, premik y, faktor z] */
export function lathe(S, bone, M4, prof, col, o = {}) {
  const seg = AN.LOW ? 12 : LITE ? 18 : o.seg || 28, g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(max(r, 1e-4), y)), seg), P = g.attributes.position; if (o.wob) { for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = hypot(x, z), q = o.wob(atan2(x, -z), r, y); P.setXYZ(i, x * (q[0] ?? 1), y + (q[1] || 0), z * (q[0] ?? 1) * (q[2] ?? 1)); } g.computeVertexNormals(); const N = g.attributes.normal, h = prof.length; for (let j = 0; j < h; j++) { const a = j, b = seg * h + j, n = V3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, n.x, n.y, n.z); N.setXYZ(b, n.x, n.y, n.z); } }
  const ph = prof.length; S.add(g, M4, bone, typeof col === "function" ? (p, i) => col(p, (i % ph) / (ph - 1), i % ph) : col, { gl: o.gl, fu: o.fu ?? 0.3 }); return S;
}
export const ball = (S, bone, x, y, z, r, col, gl = 0.6, sy = 1, sz = 1, rot = [0, 0, 0]) => S.add(new THREE.SphereGeometry(r, AN.LOW ? 6 : 12, AN.LOW ? 4 : 8), at(x, y, z, ...rot, 1, sy, sz), bone, col, { gl });
/* tog zaobljen kvader */
export function brick(S, bone, M4, a, b, c, col, o = {}) { const g = new THREE.BoxGeometry(2, 2, 2, 5, 5, 3), P = g.attributes.position, N = g.attributes.normal, r = o.r ?? min(a, b, c) * 0.6; for (let i = 0; i < P.count; i++) { const q = V3(P.getX(i) * a, P.getY(i) * b, P.getZ(i) * c), k = V3(clamp(q.x, r - a, a - r), clamp(q.y, r - b, b - r), clamp(q.z, r - c, c - r)), d = q.clone().sub(k); if (d.lengthSq() > 1e-12) { const n = d.normalize(); q.copy(k).addScaledVector(n, r); N.setXYZ(i, n.x, n.y, n.z); } P.setXYZ(i, q.x, q.y, q.z); } S.add(g, M4, bone, col, { gl: o.gl || 0.2, fu: o.fu ?? 0.2 }); }
/* list z debelino: fn(u, v) → točka, u −1..1, v 0..1; barva col(u, v, stran); uteži bone ali o.w(u, v, p) */
export function sheet(S, bone, fn, nu, nv, th, col, o = {}) {
  if (AN.LOW) { nu = Math.ceil(nu / 2); nv = Math.ceil(nv / 2); } const W = o.w ? null : Array.isArray(bone) ? bone : one(S, bone), P = [], b0 = S.o.p.length / 3, w = nu + 1, e = 1e-3, I = S.o.i;
  for (const s of [1, -1]) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, v = j / nv, p = fn(u, v), du = fn(min(u + e, 1), v).sub(fn(max(u - e, -1), v)), dv = fn(u, min(v + e, 1)).sub(fn(u, max(v - e, 0))), n = du.cross(dv); if (n.lengthSq() < 1e-16) n.copy(P.length ? P[P.length - 1] : V3(0, 1, 0)); n.normalize(); P.push(n.clone()); const ed = o.round === 0 ? 1 : sqrt(max(0, 1 - max(abs(u) ** 8, abs(v * 2 - 1) ** 10))), wt = W || o.w(u, v, p), q = p.clone().addScaledVector(n, s * th * max(ed, 0.02)), c0 = typeof col === "function" ? col(u, v, s, p) : col, c = typeof c0 === "string" ? C(c0) : c0; S._v(q.x, q.y, q.z, n.x * s, n.y * s, n.z * s, c, c, -1, typeof o.gl === "function" ? o.gl(u, v, s) : o.gl || 0, o.fu ?? 0.3, 0, wt); }
  const m = w * (nv + 1), quad = (a, b, c, d) => I.push(a, b, c, a, c, d); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b0 + j * w + i; quad(a, a + 1, a + w + 1, a + w); quad(a + m, a + m + w, a + m + w + 1, a + m + 1); }
  const rim = []; for (let i = 0; i < nu; i++) rim.push(i); for (let j = 0; j < nv; j++) rim.push(j * w + nu); for (let i = nu; i > 0; i--) rim.push(nv * w + i); for (let j = nv; j > 0; j--) rim.push(j * w); rim.forEach((a, i) => { const b = rim[(i + 1) % rim.length]; quad(b0 + a, b0 + a + m, b0 + b + m, b0 + b); }); return S;
}
/* tkanina v pasu okrog telesa: fn(a, t) → točka (a kot, t 0..1 od roba navzdol), pnt(o, a, t, zunaj) barva kot pri koži, w(p) uteži [[ime, k] …] */
export function loft(S, a0, a1, nu, nv, fn, th, pnt, w) {
  if (AN.LOW) { nu = Math.ceil(nu / 2); nv = Math.ceil(nv / 2); } const b0 = S.o.p.length / 3, W = nu + 1, m = W * (nv + 1), e = 2e-3, I = S.o.i, cl = abs(a1 - a0 - TAU) < 1e-6, o = { a: [0, 0, 0], b: [0, 0, 0] };
  for (const s of [1, -1]) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = lerp(a0, a1, i / nu), t = j / nv, p = fn(a, t), du = fn(a + e, t).sub(fn(a - e, t)), dv = fn(a, min(t + e, 1)).sub(fn(a, max(t - e, 0))), n = du.cross(dv).normalize(); if (n.x * p.x + n.z * p.z < 0 && !w.any) n.negate(); const wt = S.W(w(p, a, t)), ed = j === nv || j === 0 || (!cl && (i === 0 || i === nu)) ? 0.35 : 1; p.addScaledVector(n, s * th * ed); o.f = -1; o.fu = 0.3; o.gl = 0; pnt(o, a, t, s > 0, p); S._v(p.x, p.y, p.z, n.x * s, n.y * s, n.z * s, o.a, o.b, clamp(o.f, -0.05, 0.05), o.gl, o.fu, 0, wt); }
  const q0 = S.o.p, A = V3(), B = V3(), D = V3(), quad = (a, b, c, d) => { A.fromArray(q0, a * 3); B.fromArray(q0, b * 3).sub(A); D.fromArray(q0, c * 3).sub(A); B.cross(D); const N = S.o.n; if (B.x * N[a * 3] + B.y * N[a * 3 + 1] + B.z * N[a * 3 + 2] + B.x * N[c * 3] + B.y * N[c * 3 + 1] + B.z * N[c * 3 + 2] < 0) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); };
  for (const k of [0, m]) for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b0 + k + j * W + i; quad(a, a + 1, a + W + 1, a + W); } for (let i = 0; i < nu; i++) { const a = b0 + nv * W + i; quad(a, a + 1, a + 1 + m, a + m); } if (!cl) for (let j = 0; j < nv; j++) for (const i of [0, nu]) { const a = b0 + j * W + i; quad(a, a + W, a + W + m, a + m); } return S;
}
/* krempelj, rog, zob: stožec po krivulji */
export const spike = (S, bone, pts, r, c0, c1, o = {}) => S.tube(pts.map((p) => (p.isVector3 ? p : V3(...p))), (t) => r * (1 - t ** (o.pw || 1) * 0.97), (t) => { const q = [...(typeof c0 === "string" ? C(c0) : c0)]; mix(q, c1, t); return q; }, bone, { n: o.n || 6, seg: o.seg || 7, gl: o.gl ?? 0.6, flat: o.flat, up: o.up });

/* ---- lastne teksture: tkanina in kamnita koža ---- */
TEX.platno = TEX.platno || (() => detail((x, s) => { const R = rng(12), n = 64, w = s / n; x.fillStyle = "#777"; x.fillRect(0, 0, s, s); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = (i + j) % 2, v = (o ? 170 : 120) + R() * 40 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.ellipse((i + 0.5) * w, (j + 0.5) * w, w * (o ? 0.62 : 0.4), w * (o ? 0.4 : 0.62), 0, 0, TAU); x.fill(); } }, 1));
/* zgubana koža velikanov in trolov: pore, gube, bradavice */
TEX.kozura = TEX.kozura || (() => detail((x, s) => { const R = rng(23); x.fillStyle = "#8c8c8c"; x.fillRect(0, 0, s, s); const wr = (a, b, r, f) => { for (const dx of a < r ? [0, s] : a > s - r ? [0, -s] : [0]) for (const dy of b < r ? [0, s] : b > s - r ? [0, -s] : [0]) f(a + dx, b + dy); }; for (let i = 0; i < 900; i++) { const v = 105 + R() * 90 | 0, a = R() * s, b = R() * s, r = 6 + R() * 18; x.fillStyle = `rgba(${v},${v},${v},.22)`; wr(a, b, 26, (a, b) => { x.beginPath(); x.ellipse(a, b, r * 1.3, r, R() * 3, 0, TAU); x.fill(); }); } for (let i = 0; i < 5200; i++) { const a = R() * s, b = R() * s, r = 0.6 + R() * 1.5; x.fillStyle = `rgba(40,40,40,${0.12 + R() * 0.3})`; wr(a, b, 4, (a, b) => { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); }); } for (let i = 0; i < 300; i++) { const a = R() * s, b = R() * s, q = (R() - 0.5) * 1.4, l = 14 + R() * 40; x.strokeStyle = `rgba(30,30,30,${0.1 + R() * 0.25})`; x.lineWidth = 0.8 + R() * 1.4; wr(a, b, 60, (a, b) => { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + cos(q) * l * 0.5 + 4, b + sin(q) * l * 0.5 - 5, a + cos(q) * l, b + sin(q) * l); x.stroke(); }); } }, 1.3));

/* ===========================================================
   OKOSTJE DVONOŽCA iz tabele mer
   D: pel sp chest neck head hc = [y, z]; sh elb wr hip kn an toe = [x, y, z] (desna stran); hs velikost dlani, heel, tip
   =========================================================== */
export function handAxes(D) {
  const e = V3(...D.elb), w = V3(...D.wr), U = w.clone().sub(e).normalize(), F = V3(0, 0, -1).addScaledVector(U, U.z).normalize(), P = V3().crossVectors(U, F).normalize(); if (P.x > 0) P.negate();
  const h = D.hs || 1; return { U, F, P, h3: (u, f, p) => [w.x + (U.x * u + F.x * f + P.x * p) * h, w.y + (U.y * u + F.y * f + P.y * p) * h, w.z + (U.z * u + F.z * f + P.z * p) * h] };
}
export function bframe(D) {
  const z0 = (p) => [0, p[0], p[1]], X = D.X = handAxes(D), k = D.k = D.hip[1] / 0.515, F = D.face || {}, B = { root: [null, 0, 0, 0], pel: ["root", ...z0(D.pel)], sp: ["pel", ...z0(D.sp)], chest: ["sp", ...z0(D.chest)], neck: ["chest", ...z0(D.neck)], head: ["neck", ...z0(D.head)] };
  if (F.jaw) B.jaw = ["head", ...F.jaw]; if (F.mou) B.mou = ["head", ...F.mou]; if (F.brow) B.browR = ["head", ...F.brow]; if (F.eye) B.lidR = ["head", ...F.eye]; if (F.ear) B.earR = ["head", ...F.ear];
  Object.assign(B, { fAR: ["chest", ...D.sh], fBR: ["fAR", ...D.elb], fCR: ["fBR", ...D.wr], fDR: ["fCR", ...X.h3(0.05, 0, 0)], fER: ["fDR", ...X.h3(0.071, 0, 0.001)], fTR: ["fCR", ...X.h3(0.016, 0.02, 0.004)], hAR: ["pel", ...D.hip], hBR: ["hAR", ...D.kn], hCR: ["hBR", ...D.an], hDR: ["hCR", ...D.toe] }, D.ex || {});
  const S = new Kip(B); S.scale = 0.6 * k; S.sig = 0.022 * k; S.D = D; const hc = z0(D.hc);
  S.chain("body", [["pel"], ["sp", 0.06 * k], ["chest", 0.06 * k], ["neck", 0.03 * k], ["head", 0.022 * k]], hc); S.chain("trunk", [["pel"], ["sp", 0.06 * k], ["chest", 0.06 * k]], z0(D.neck)); S.chain("head", [["head"]], hc); if (F.jaw) S.chain("jaw", [["jaw"]], [0, F.jaw[1] - 0.05, F.jaw[2] - 0.1]); if (F.ear) S.chain("ear", [["earR"]], [F.ear[0] + 0.05, F.ear[1], F.ear[2]], 1);
  S.chain("arm", [["fAR"], ["fBR", 0.034 * k], ["fCR", 0.018 * k]], X.h3(0.05, 0, 0), 1); S.chain("fin", [["fCR"], ["fDR", 0.01 * D.hs], ["fER", 0.007 * D.hs]], X.h3(0.1, 0, 0), 1); S.chain("thu", [["fCR"], ["fTR", 0.01 * D.hs]], X.h3(0.045, 0.045, 0), 1);
  S.chain("leg", [["hAR"], ["hBR", 0.045 * k], ["hCR", 0.02 * k]], D.toe, 1); S.chain("foot", [["hCR"], ["hDR", 0.018 * k]], [D.toe[0], D.toe[1] * 0.9, D.toe[2] - 0.065 * k], 1);
  S.info = { D }; return S;
}
/* dlani: g skupina, o.n prstov, o.f debelina, o.claw barva krempljev */
export function hands(S, g, o = {}) {
  const X = S.D.X, h = S.D.hs, n = o.n || 4, f0 = o.f || 1, H = X.h3, sg = { g, sig: 0.008 * h }, L = o.len || 1, sp = 0.0284 * (n > 3 ? 1 : 1.35) * (o.w || 1);
  S.rc("arm", H(-0.012, 0, 0), H(0.012, 0, 0), 0.0195 * h * f0, 0.018 * h * f0, 0.012 * h, { g }).el("fin", H(0.029, 0, 0), [0.0125 * h * f0, 0.03 * h, 0.0265 * h * (o.w || 1)], 0.012 * h, { g, rot: [0.16, 0, 0.3] });
  for (let i = 0; i < n; i++) { const c = (n - 1) / 2, f = (0.75 - (i / (n - 1)) * 1.5) * sp, l = (n > 3 ? [0.036, 0.041, 0.037, 0.028] : [0.037, 0.041, 0.034])[i] * L, r = 0.0092 * f0 * (n > 3 ? 1 : 1.25); S.rc("fin", H(0.048 - abs(i - c + 0.2) * 0.002, f, 0), H(0.071 * (0.7 + 0.3 * L), f * 1.04, 0.002), r * h, r * 0.95 * h, 0.006 * h, sg).rc("fin", H(0.071 * (0.7 + 0.3 * L), f * 1.04, 0.002), H(0.05 + l, f * 1.08, 0.009), r * 0.95 * h, r * (o.claw ? 0.75 : 0.83) * h, 0.004 * h, sg);
    if (o.claw) S.later.push(() => { for (const s of [1, -1]) { const m = (p) => V3(p[0] * s, p[1], p[2]); spike(S, "fE" + (s > 0 ? "R" : "L"), [m(H(0.047 + l, f * 1.08, 0.008)), m(H(0.062 + l, f * 1.09, 0.0105)), m(H(0.074 + l, f * 1.09, 0.02))], r * 0.72 * h, o.claw, o.claw2 || o.claw, { n: 4, seg: 6 }); } }); else if (o.nail) S.later.push(() => { for (const s of [1, -1]) { const p = H(0.046 + l, f * 1.08, 0.009 - r * 0.82); S.add(new THREE.SphereGeometry(1, 7, 5), new THREE.Matrix4().compose(V3(p[0] * s, p[1], p[2]), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), V3(-X.P.x * s, -X.P.y, -X.P.z)), V3(r * 0.62 * h, r * 0.2 * h, r * 0.62 * h)), "fE" + (s > 0 ? "R" : "L"), o.nail, { gl: 0.5 }); } }); }
  S.rc("thu", H(0.012, 0.018, 0.004), H(0.034, 0.0355, 0.008), 0.0125 * h * f0, 0.0105 * h * f0, 0.012 * h, sg).rc("thu", H(0.034, 0.0355, 0.008), H(0.02 + 0.034 * L, 0.0385, 0.011), 0.0103 * h * f0, 0.0082 * h * f0, 0.004 * h, sg);
  if (o.claw) S.later.push(() => { for (const s of [1, -1]) { const m = (p) => V3(p[0] * s, p[1], p[2]), a = 0.02 + 0.034 * L; spike(S, "fT" + (s > 0 ? "R" : "L"), [m(H(a, 0.0385, 0.011)), m(H(a + 0.014, 0.04, 0.014)), m(H(a + 0.022, 0.038, 0.021))], 0.0068 * h * f0, o.claw, o.claw2 || o.claw, { n: 4, seg: 6 }); } });
  return S;
}
/* kvader, ki zajame desno dlan */
export function handBox(D, L = 1, pad = 0.02) { const H = D.X.h3, h = D.hs, a = [H(-0.03, 0, 0), H(0.1 * L + 0.012, 0.03, 0.01), H(0.1 * L + 0.012, -0.036, 0.01), H(0.06 * L, 0.055, 0.01), H(0.03, -0.045, 0.0)], lo = [0, 1, 2].map((i) => min(...a.map((p) => p[i])) - pad * h), hi = [0, 1, 2].map((i) => max(...a.map((p) => p[i])) + pad * h); return [...lo, ...hi]; }

/* ===========================================================
   GIBANJE DVONOŽCA
   =========================================================== */
const qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), qI = new THREE.Quaternion(), eU = new THREE.Euler(0, 0, 0, "YXZ"), m4 = new THREE.Matrix4(), xa = V3(), ya = V3(), za = V3(), t1 = V3(), t2 = V3(), t3 = V3(), za2 = V3(), zb2 = V3(), za3 = V3(), zb3 = V3(), zc3 = V3();
export function frameQ(a, n, out) { xa.copy(a).normalize(); za.copy(n).addScaledVector(xa, -n.dot(xa)); if (za.lengthSq() < 1e-9) za.set(xa.y, -xa.x, 0.01).addScaledVector(xa, -za.dot(xa)); za.normalize(); ya.crossVectors(za, xa); return out.setFromRotationMatrix(m4.makeBasis(xa, ya, za)); }
/* ud iz dveh kosti (A–B–C); s = stran */
export function limb(a, b, c, s = 1) { const f = (v) => V3(v.x * s, v.y, v.z), A = f(a), B = f(b), D = f(c), u = B.clone().sub(A), w = D.clone().sub(B), n = V3().crossVectors(u, w).normalize(); return { la: u.length(), lb: w.length(), qa: frameQ(u, n, new THREE.Quaternion()).invert(), qb: frameQ(w, n, new THREE.Quaternion()).invert(), E: V3(), qU: new THREE.Quaternion(), qL: new THREE.Quaternion(), end: V3() }; }
export function solve(l, S, G, pole) {
  const d = t1.copy(G).sub(S), L0 = d.length(), L = clamp(L0, abs(l.la - l.lb) + 0.02 * l.la, (l.la + l.lb) * 0.9985); d.multiplyScalar(1 / (L0 || 1)); const p = t2.copy(pole).addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-8) p.set(0, 0.01, 1).addScaledVector(d, -d.z); p.normalize();
  const a = (l.la * l.la - l.lb * l.lb + L * L) / (2 * L), h = sqrt(max(0, l.la * l.la - a * a)), n = t3.crossVectors(p, d); l.E.copy(S).addScaledVector(d, a).addScaledVector(p, h); l.end.copy(S).addScaledVector(d, L);
  frameQ(za2.copy(l.E).sub(S), n, l.qU).multiply(l.qa); frameQ(zb2.copy(l.end).sub(l.E), n, l.qL).multiply(l.qb); return l;
}
const SB = ["pel", "sp", "chest", "neck", "head"], node = Object.fromEntries(SB.map((k) => [k, { p: V3(), q: new THREE.Quaternion() }]));
function rigB(T) {
  if (T.rb) return T.rb; const p = (n) => { const b = T.bs[T.bi[n]]; return V3(b.x, b.y, b.z); }, D = T.info.D, R = T.rb = { J: {} }; for (const n of SB) R.J[n] = p(n);
  Object.assign(R.J, { sh: p("fAR"), elb: p("fBR"), wr: p("fCR"), hip: p("hAR"), kn: p("hBR"), an: p("hCR"), toe: p("hDR") }); const J = R.J; R.L = J.hip.y; R.A = J.sh.distanceTo(J.elb) + J.elb.distanceTo(J.wr); R.la = J.sh.distanceTo(J.elb); R.lb = J.elb.distanceTo(J.wr);
  R.aR = limb(J.sh, J.elb, J.wr, 1); R.aL = limb(J.sh, J.elb, J.wr, -1); R.hR = limb(J.hip, J.kn, J.an, 1); R.hL = limb(J.hip, J.kn, J.an, -1); const X = D.X; R.X = X; R.HQ = [1, -1].map((s) => frameQ(V3(X.U.x * s, X.U.y, X.U.z), V3(X.P.x * s, X.P.y, X.P.z), new THREE.Quaternion()).invert());
  const oy = J.an.y - J.toe.y, oz = J.an.z - J.toe.z; R.ft = [oy, oz, D.digi ? oy : J.an.y, D.digi ? oz : -(D.heel ?? 0.066 * R.L), D.digi]; return R;
}
const setFoot = (R, f, y, z, m) => { const c = cos(m), s = sin(m), [ty, tz, hy, hz, dg] = R.ft, oy = m < 0 ? ty : hy, oz = m < 0 ? tz : hz; f.y = y + oy * c - oz * s - oy; f.z = z + oy * s + oz * c - oz; f.m = m; f.p = m < 0 || dg ? -m * 0.9 : 0; };
/* prosta gibanja: P = kot trupa, H = dlani, F = stopala; enote: L = višina kolka, A = dolžina roke */
export const P = {}, KEYS = ["y", "z", "x", "lean", "sp", "ch", "nk", "hd", "pyaw", "cyaw", "hyaw", "proll", "croll", "hroll", "jaw", "brow", "ang", "lid", "ear", "rx", "ry", "rz", "rv", "up", "mo", "kup"];
const H = [0, 1].map(() => ({ w: V3(), e: V3(), u: V3(), p: V3(), qk: 0, c: 0, th: 0 })), F = [0, 1].map(() => ({ x: 0, y: 0, z: 0, m: 0, p: 0, o: 0, kx: 0 })); let RG = null, W1 = 1;
export const add = (o) => { for (const k in o) P[k] += o[k] * W1; }, mixP = (o) => { for (const k in o) P[k] += (o[k] - P[k]) * W1; };
/* dlan i (0 desna): cilj [ven, gor, naprej] od rame v dolžinah roke, komolec [ven, gor, naprej] kot smer, c stisk, U smer prstov, PL smer dlani */
export const hand = (i, w, e, c = 0.4, U = null, PL = null, th = 0.2, k = 1) => { k = clamp(k * W1, 0, 1); if (k <= 0.002) return; const h = H[i], d = i ? -1 : 1, A = RG.A, s = RG.J.sh; h.w.lerp(t1.set((s.x + w[0] * A) * d, s.y + w[1] * A, s.z - w[2] * A), k); h.e.lerp(t1.set(e[0] * d, e[1], -e[2]), k); h.c = lerp(h.c, c, k); h.th = lerp(h.th, th, k); if (U) { h.u.multiplyScalar(1 - k).addScaledVector(t1.set(U[0] * d, U[1], -U[2]).normalize(), k); h.p.multiplyScalar(1 - k).addScaledVector(t1.set(PL[0] * d, PL[1], -PL[2]).normalize(), k); h.qk = lerp(h.qk, 1, k); } else h.qk *= 1 - k; };
/* stopalo i: odmik [ven, gor, naprej] v L, m naklon, p prsti, o zasuk ven, kx koleno ven */
export const foot = (i, w, m = 0, p = 0, o = 0, kx = 0, k = 1) => { k = clamp(k * W1, 0, 1); const f = F[i], d = i ? -1 : 1, L = RG.L; f.x = lerp(f.x, w[0] * d * L, k); f.y = lerp(f.y, w[1] * L, k); f.z = lerp(f.z, -w[2] * L, k); f.m = lerp(f.m, m, k); f.p = lerp(f.p, p, k); f.o = lerp(f.o, o * -d, k); f.kx = lerp(f.kx, kx * d, k); };
export const setW = (w) => { W1 = w; }, nowW = () => W1;
export const bones = () => ({ node, H, F, RG });
/* za trup na konjskem telesu ali jezdeca: hand() in arms() delata s tem okostjem */
export const useRig = (T) => (RG = rigB(T));

/* skupna dejanja vseh dvonožcev; q = napredek 0..1, t = čas, A = stanje, I = podatki vrste */
export const BASE = {
  hurt(q, t) { const a = pulse(q, 0, 0.14, 0.35, 1), s = sin(t * 30) * 0.04 * a; add({ y: -0.1 * a, z: 0.1 * a, lean: 0.2 * a, sp: 0.16 * a, nk: -0.2 * a, hd: -0.25 * a + s, hroll: 0.2 * a, lid: 0.9 * a, jaw: 0.5 * a, mo: 0.4 * a, cyaw: 0.25 * a, brow: 0.5 * a }); hand(0, [0.45, -0.1, 0.35], [1, -0.4, -0.2], 0.2, null, null, 0, a); hand(1, [0.5, 0.05, 0.3], [1, -0.2, -0.2], 0.2, null, null, 0, a); foot(1, [0, 0, -0.28], 0, 0, 0, 0, a); },
  /* pade na hrbet: najprej sede, nato leže; roke in noge še enkrat odskočijo */
  down(q, t, A, I) { const a = smooth(0, 0.3, q), b = smooth(0.18, 0.62, q), j = pulse(q, 0.55, 0.64, 0.66, 0.82), k0 = W1, th = I.thk ?? 0.16; mixP({ rx: 1.52 * b + 0.05 * j, rv: 0, up: th * b, y: -0.4 * a * (1 - b), z: 0.18 * a * (1 - b), lean: 0.25 * a * (1 - b) + 0.03, sp: 0.1 * a * (1 - b), ch: 0, nk: -0.3 * a * (1 - b) + 0.05 * b, hd: -0.2 * a * (1 - b) - 0.12 * j, hyaw: 0.35 * b, hroll: 0.1 * b, cyaw: 0, pyaw: 0, proll: 0, croll: 0, lid: 1.4 * smooth(0.5, 0.7, q), jaw: 0.35 * a, mo: -0.2 }); hand(0, [0.55, lerp(0.35, -0.35, b), lerp(0.5, -0.02, b) + 0.2 * j], [1, -0.3, -0.1], 0.3); hand(1, [0.6, lerp(0.4, 0.25, b), lerp(0.4, -0.02, b) + 0.25 * j], [1, 0.2, -0.1], 0.25); foot(0, [0.04, 0.12 * a * (1 - b) + 0.05 * j, 0.32 * a * (1 - b)], -0.35 * b, 0, 0.3 * b, 0.3); foot(1, [0.1, 0.3 * a * (1 - b) + 0.34 * b, 0.2 * (1 - b) + 0.12 * b + 0.1 * j], 0.0, 0, 0.3 * b, 0.6); W1 = k0; },
  /* zbudi se: sede, zmaje z glavo, vstane */
  wake(q, t, A, I) { const up = smooth(0.08, 0.36, q), st = smooth(0.55, 0.9, q), sh = pulse(q, 0.34, 0.4, 0.5, 0.58), th = I.thk ?? 0.16, si = up * (1 - st), l = 1 - up; mixP({ rx: 1.52 * l, rv: 0, up: th * l, y: -0.8 * si, z: 0.4 * si, lean: 0.12 * si, sp: -0.12 * si, ch: -0.05 * si, nk: 0.05, hd: -0.05 + 0.1 * si, hyaw: 0.35 * l + 0.4 * sin(q * 60) * sh, hroll: 0.1 * l, cyaw: 0, pyaw: 0, proll: 0, croll: 0, lid: 1.4 * (1 - smooth(0.1, 0.3, q)) + 0.4 * sh, jaw: 0.3 * (1 - st), brow: 0.6 * si }); hand(0, [0.5 * l + 0.28 * si, lerp(-0.35, -0.82, up), -0.02 * l - 0.35 * si], [1, -0.2, -0.6], 0.2, null, null, 0.1, 1 - st); hand(1, [0.55 * l + 0.28 * si, lerp(0.25, -0.82, up), -0.02 * l - 0.35 * si], [1, -0.2, -0.6], 0.2, null, null, 0.1, 1 - st); foot(0, [0.03, 0.0, 0.62 * si - 0.05 * l], lerp(0.35 * si - 0.35 * l, 0, st), 0, 0.2, 0.3, 1 - st * st); foot(1, [0.06, 0.34 * l, 0.42 * si + 0.12 * l], 0, 0, 0.25, 0.4, 1 - st * st); },
  talk(q, t) { const a = sin(t * 2.3), b = sin(t * 3.1 + 1); add({ nk: 0.03 * b, hyaw: 0.1 * a, hroll: 0.06 * sin(t * 1.7), brow: 0.4 * max(0, a), cyaw: 0.05 * a }); P.mo += W1 * (0.25 + 0.35 * sin(t * 15) * smooth(-0.6, 0.2, sin(t * 1.9))); P.jaw += W1 * (0.25 + 0.25 * sin(t * 14)); hand(0, [0.18 + 0.1 * a, -0.42 + 0.12 * max(0, b), 0.45], [0.7, -1, -0.2], 0.25, [0.15, 0.35 + 0.3 * b, 1], [-0.4, 0.8, 0.2], 0.0, 0.5 + 0.5 * smooth(-0.3, 0.5, sin(t * 0.9))); hand(1, [0.2 - 0.08 * b, -0.45 + 0.1 * max(0, a), 0.42], [0.7, -1, -0.2], 0.25, [0.15, 0.3 + 0.3 * a, 1], [-0.4, 0.8, 0.2], 0.0, smooth(0, 0.6, sin(t * 0.7 + 2))); },
  wave(q, t) { const a = sin(t * 9); hand(0, [0.42 + 0.1 * a, 0.62, 0.15], [1, -0.4, -0.1], 0.06, [0.1 + 0.4 * a, 1, 0.05], [0, 0, 1], -0.2); add({ hroll: -0.1, mo: 0.4, brow: 0.8, croll: -0.05 }); },
};
const OPEN = { hurt: 1, down: 1, wake: 1 };
/* acts: tabela dejanj vrste; vrne A (stanje) */
export function animB(m, s = {}, dt = 0.016, X = {}) {
  const u = m.userData, B = u.B, T = u.T, I = T.info, sc = u.sc, R = RG = rigB(T), J = R.J, L = R.L, ST = I.st || {}; dt = min(dt, 0.1);
  let A = u.A; if (!A) A = u.A = { t: Math.random() * 40, ph: Math.random(), rs: 0, tu: 0, cr: 0, al: 0, air: 0, vy: 0, w: {}, at: {}, it: {}, bl: rnd(0.5, 4), bk: 0, ef: rnd(1, 5), es: 1, et: 0, land: 0, gl: 0, gy: 0, gt: 2, lp: 0, mo: 0.6, br: 0, an: ST.ang || 0, jw: 0, sp: 0, kp: 0, sw: 0, tl: 0, ca: 0, dx: 0, dv: 0, dz: 0, pv: 0, ac: 0, foot: -1 }, u.steps = 0;
  A.t += dt; const t = A.t, act = s.act || "", acts = I.acts || BASE; const v0 = abs(s.v || 0) / sc / L;
  A.rs = damp(A.rs, v0, 12, dt); A.tu = damp(A.tu, s.turn || 0, 9, dt); A.cr = damp(A.cr, +s.crouch || (act === "sneak" ? 1 : 0), 9, dt); A.al = damp(A.al, +s.alert || 0, 6, dt); A.sw = damp(A.sw, s.swim || act === "swim" ? 1 : 0, 6, dt); const wa = A.air; A.air = damp(A.air, s.air && !A.sw ? 1 : 0, s.air ? 12 : 18, dt); if (wa > 0.5 && !s.air) A.land = max(A.land, clamp(-A.vy / 7, 0.2, 1)); A.vy = damp(A.vy, s.vy || 0, 14, dt); A.land = damp(A.land, 0, 7, dt); A.lp = damp(A.lp, s.lookP || 0, 8, dt); A.ac = damp(A.ac, (v0 - A.pv) / max(dt, 1e-3), 6, dt); A.pv = v0;
  for (const k in acts) { const on = k === act; if (on) { if (A.on !== k) A.at[k + "0"] = t; A.w[k] = damp(A.w[k] || 0, 1, I.sl && I.sl[k] ? I.sl[k] : OPEN[k] ? 18 : 13, dt); A.at[k] = s.at || 0; } else if (A.w[k]) { A.w[k] = damp(A.w[k], 0, OPEN[k] ? 9 : 11, dt); if (A.w[k] < 0.004) A.w[k] = 0; } } A.on = act;
  let rest = max(A.w.down || 0, A.w.wake || 0, A.w.sleep || 0, A.w.sit || 0, A.w.collapse || 0, A.w.rise || 0); const still = rest > 0.4, rs = A.rs, SW = A.sw, gnd = 1 - SW, mv = smooth(0.06, 0.6, rs) * gnd * (1 - rest), [r0, r1] = ST.run || [2.6, 5], G = smooth(r0, r1, rs) * (1 - A.cr * 0.6), G2 = smooth(r1 * 1.05, r1 * 2, rs), CR = A.cr * gnd;
  for (const k of KEYS) P[k] = 0; P.mo = 0.6; W1 = 1;
  /* ogledovanje naokrog, ko stoji */
  A.gt -= dt; if (A.gt < 0) { A.gt = rnd(1.6, 4.6) * (ST.slow || 1); A.gy = Math.random() < 0.45 ? 0 : rnd(-0.6, 0.6); } A.gl = damp(A.gl, clamp((act || s.look ? 0 : A.gy) * (1 - 0.8 * mv) + (s.look || 0), -1.25, 1.25), 3.4 / (ST.slow || 1) + (s.look ? 3 : 0), dt);
  /* ---- korak ---- */
  const step = rs + (1 - smooth(0.2, 1, rs)) * min(abs(A.tu) * 0.32, 1) * (1 - rest), be = lerp(lerp(ST.be || 0.62, 0.42, G), 0.3, G2), St = (lerp(lerp(0.33, 0.7, smooth(0, 2.7, step)), 0.86, G) * (1 - 0.15 * CR) + 0.12 * G2) * (ST.S || 1), fr = step * be / St; A.ph = (A.ph + fr * dt) % 1; const ph = A.ph, trav = fr > 1e-3 ? rs * be / fr : 0, stm = smooth(0.06, 0.6, step) * gnd * (1 - A.air) * (1 - rest), lim = ST.limp || 0, c1 = cos(TAU * ph), s1 = sin(TAU * ph), c2 = cos(2 * TAU * (ph - be / 2)), wd = ST.wide || 0;
  for (let i = 0; i < 2; i++) {
    const f = F[i], q = (ph + i * 0.5) % 1, sd = i ? -1 : 1, dr = i && lim ? lim : 0; let z, y = 0, mm; const ho = lerp(0.62, 0.95, G) * stm * (ST.fl || 1) * (1 - dr), tu = lerp(0.3, 0.1, G) * stm * (ST.fl || 1) * (R.ft[4] ? 0.3 : 1) * (1 - dr);
    if (q < be) { const a = q / be; z = lerp(-0.5, 0.5, a) * trav; mm = tu * (1 - smooth(0, 0.22, a)) - ho * smooth(0.5, 1, a); if (stm > 0.4 && q < 0.2 && A.foot !== i) { A.foot = i; u.steps++; u.stepFoot = i; } } else { const a = (q - be) / (1 - be), e = a * a * (3 - 2 * a); z = lerp(0.5, -0.5, e) * trav + lerp(0, 0.17, G) * sin(PI * min(1, a * 1.5)) * (a < 0.667 ? 1 : 0); y = lerp(0.107, 0.33 + 0.12 * G2, G) * (ST.lift || 1) * (1 - dr) * sin(PI * a ** 0.8) * stm; mm = a < 0.62 ? lerp(-ho, -ho * 0.35, smooth(0, 0.62, a)) - 0.45 * G * sin(PI * a / 0.62) * stm : lerp(-ho * 0.35, tu, smooth(0.62, 1, a)); }
    f.x = (-0.031 * sd * G + sd * wd) * L; f.o = -0.12 * sd * (1 - G) - sd * (ST.toe || 0); f.kx = 0; setFoot(R, f, y * L, (z + lerp(0, 0.07, G)) * L, mm); if (dr) f.o -= 0.5 * dr;
  }
  /* ---- telo ---- */
  const slow = ST.slow || 1, br = sin(t * (1.9 + rs * 0.25) / slow) * (1 - 0.5 * mv), ws = sin(t * 0.55 / slow) * (1 - mv) * gnd * (1 - rest), bob = ST.bob || 1;
  P.y = -0.012 - 0.023 * mv - 0.062 * G - (ST.squat || 0) * (1 - rest) + lerp(0.021, -0.05, G) * c2 * mv * bob + 0.004 * br - 0.25 * CR - 0.145 * A.land * gnd; P.x = (0.023 * ws + 0.023 * mv * (1 - G) * sin(TAU * (ph + 0.05)) * (ST.sway || 1)); P.lean = -0.05 * mv - 0.13 * G - 0.09 * G2 - 0.22 * CR - (ST.lean || 0) * (1 - rest); P.sp = -0.03 * mv - 0.05 * G - 0.2 * CR - 0.18 * A.land * gnd - (ST.stoop || 0) * (1 - rest * 0.5); P.ch = 0.008 * br - 0.02 * G - (ST.stoop || 0) * 0.5 * (1 - rest * 0.5); P.nk = 0.02 + 0.1 * CR; P.hd = -P.lean * 0.55 - P.sp * 0.5 - P.ch * 0.5 + 0.018 * br + 0.05 * CR + (ST.hd || 0); P.hyaw = A.gl + clamp(A.tu * 0.1, -0.35, 0.35); P.hroll = 0.02 * ws + (ST.hroll || 0); P.pyaw = 0.1 * c1 * mv; P.cyaw = -0.2 * c1 * mv * (1 + 0.4 * G) * (ST.cy ?? 1); P.proll = 0.03 * s1 * mv * (ST.sway || 1) - 0.03 * ws; P.croll = -0.035 * s1 * mv * (ST.sway || 1) + 0.035 * ws + lim * 0.12 * sin(TAU * ph) * mv; P.ang = ST.ang || 0; P.jaw = ST.jaw || 0; P.brow = 0;
  const side = clamp(-A.tu * min(rs, 9) * 0.0085, -0.22, 0.22) * gnd * (1 - rest); if (A.al > 0.003) { W1 = A.al; add({ nk: 0.08, ang: 0.4, lean: -0.04 }); W1 = 1; }
  /* ---- roke v prostem gibanju ---- */
  for (let i = 0; i < 2; i++) { const h = H[i], sd = i ? -1 : 1, sw = -c1 * sd * mv * (ST.asw ?? 1), a = lerp(0.03 + sw * 0.42, -0.12 + sw * 0.72, G) + 0.02 * br + (ST.aa || 0), ab = lerp(0.2, 0.24, G) + 0.02 * br + 0.05 * ws * sd + 0.12 * CR + (ST.ab || 0), el = lerp(0.3 + 0.16 * mv + max(0, sw) * 0.25 + (ST.el || 0), 1.5 + 0.2 * sw, G * (ST.rarm ?? 1)) + 0.25 * CR, a2 = a + el, ab2 = lerp(ab * 0.55, -0.3, G * (ST.rarm ?? 1)), S = J.sh; h.e.set(sin(ab) * sd, -cos(ab) * cos(a), -cos(ab) * sin(a)).multiplyScalar(R.la); h.w.set(sin(ab2) * sd, -cos(ab2) * cos(a2), -cos(ab2) * sin(a2)).multiplyScalar(R.lb).add(h.e); h.w.x += S.x * sd; h.w.y += S.y; h.w.z += S.z; h.e.multiplyScalar(1 / R.la); h.qk = 0; h.u.set(0, 0, 0); h.p.set(0, 0, 0); h.c = (ST.fist ?? 0.42) + 0.8 * G; h.th = 0.1 + 0.3 * G; }
  if (I.idle) I.idle(t, A, mv, s, u);
  if (A.air > 0.003) { W1 = A.air; const r = clamp(A.vy / 5, -1, 1) * 0.5 + 0.5, fl = sin(t * 13) * 0.04 * (1 - r); foot(0, [0, lerp(0.1, 0.38, r), lerp(0.1, 0.23, r)], lerp(-0.25, -0.5, r)); foot(1, [0, lerp(0.19, 0.145, r), lerp(-0.1, -0.33, r)], lerp(-0.4, -1.0, r)); for (let i = 0; i < 2; i++) { const d = i ? -1 : 1; hand(i, [lerp(0.7, 0.6, r), lerp(0.48, 0.2, r) + fl, lerp(0.12, d * 0.35 + 0.12, r)], [1, lerp(0.2, -0.4, r), -0.1], 0.15); } add({ y: 0.05, mo: 0.25, brow: 0.5 }); P.lean = lerp(P.lean, lerp(-0.16, -0.06, r), W1); W1 = 1; }
  /* ---- plavanje ---- */
  let tilt = 0; if (SW > 0.003) {
    W1 = SW; const go = smooth(0.4, 2.4, A.rs); A.sp = (A.sp + dt * lerp(0.42, 0.62, go)) % 1; A.kp += dt * lerp(3.4, 9, go); A.tl = damp(A.tl, lerp(-0.32, -1.25, go) + clamp(A.vy, -2.5, 2.5) * 0.12, 4, dt); tilt = A.tl * SW; const c = A.sp, pull = smooth(0.05, 0.42, c) * (1 - smooth(0.62, 0.95, c)), gl = 1 - pull;
    mixP({ y: 0, z: 0, lean: 0.05 * sin(A.kp * 0.5), sp: 0.1 * go + 0.03 * sin(A.kp), nk: 0.12 + 0.36 * go, hd: 0.1 + 0.42 * go, hyaw: A.gl * 0.6 + clamp(A.tu * 0.2, -0.5, 0.5), cyaw: 0, pyaw: 0.04 * sin(A.kp) });
    for (let i = 0; i < 2; i++) { const f = sin(A.kp + (i ? PI : 0)), am = lerp(0.145, 0.185, go), sc2 = sin(t * 2.3 + (i ? 0.5 : 0)); foot(i, [0.02, lerp(0.09, 0.02, go) + 0.06 * max(0, f), -lerp(0.06, 0.1, go) - am * f], lerp(-0.75, -1.12, go) + 0.35 * cos(A.kp + (i ? PI : 0)), -0.12 - 0.25 * cos(A.kp + (i ? PI : 0))); hand(i, [lerp(0.58 + 0.1 * sc2, lerp(-0.15, 0.6, sin(PI * min(1, pull * 0.98))), go), lerp(-0.35, lerp(0.9, -0.22, pull), go), lerp(0.4, 0.4, go)], [1, lerp(-0.2, 0.1, gl * go), -0.1], 0.12, [lerp(0.75, 0.1, gl * go), lerp(-0.1, 1, gl * go), 0.5], [0.1, -0.6, 0.8 * go + 0.2], 0.05); }
    A.wob = 0.024 * sin(t * 1.4); W1 = 1;
  }
  /* ---- dejanja ---- */
  const FP = I.first || []; for (const k of FP) if (A.w[k]) { W1 = A.w[k]; acts[k](A.at[k], t, A, I, s, u); }
  for (const k in acts) if (A.w[k] && !FP.includes(k)) { W1 = A.w[k]; acts[k](A.at[k], t, A, I, s, u); } W1 = 1;
  if (I.over) I.over(t, A, mv, s, u, dt);
  /* ---- zapis hrbtenice ---- */
  const y = P.y * L, zz = P.z * L, setN = (k, par, x, yy, z, rx, ry, rz) => { const n = node[k], b = B[k]; b.position.set(x, yy, z); b.quaternion.setFromEuler(eU.set(rx, ry, rz, "YXZ")); if (par) { n.p.copy(b.position).applyQuaternion(node[par].q).add(node[par].p); n.q.copy(node[par].q).multiply(b.quaternion); } else { n.p.copy(b.position); n.q.copy(b.quaternion); } }, rel = (k, par) => [J[k].x - J[par].x, J[k].y - J[par].y, J[k].z - J[par].z];
  const rt = B.root; { const pv = lerp(P.rv * L, 1.4 * L, SW); rt.quaternion.setFromEuler(eU.set(P.rx + tilt, P.ry, P.rz + side * (1 + 2 * SW) - A.tu * 0.12 * SW, "YXZ")); t1.set(0, -pv, 0).applyQuaternion(rt.quaternion); rt.position.set(t1.x, pv + t1.y + P.up * L + (A.wob || 0) * SW * L, t1.z); }
  const hy = P.hyaw, pc = P.cyaw - P.pyaw, rc = P.croll - P.proll; P.hd += A.lp * 0.7; P.nk += A.lp * 0.3;
  setN("pel", null, P.x * L, J.pel.y + y, J.pel.z + zz, P.lean, P.pyaw, P.proll); setN("sp", "pel", ...rel("sp", "pel"), P.sp, pc * 0.4, rc * 0.5); setN("chest", "sp", ...rel("chest", "sp"), P.ch + P.sp * 0.35, pc * 0.6, rc * 0.5); setN("neck", "chest", ...rel("neck", "chest"), P.nk, (hy - P.cyaw * (1 - rest)) * 0.4, -P.croll * 0.5 + P.hroll * 0.4); setN("head", "neck", ...rel("head", "neck"), P.hd, (hy - P.cyaw * (1 - rest)) * 0.6, -P.croll * 0.5 + P.hroll * 0.6 - side * 0.5); const e1 = 1 + 0.012 * br * (I.brt || 1); B.chest.scale.set(e1, 1, e1);
  /* ---- noge ---- */
  for (let i = 0; i < 2; i++) { const n = i ? "L" : "R", d = i ? -1 : 1, f = F[i], l = R["h" + n], S = za3.copy(J.hip); S.x *= d; S.sub(J.pel).applyQuaternion(node.pel.q).add(node.pel.p); const T0 = zb3.set(J.an.x * d + f.x, J.an.y + f.y, J.an.z + f.z); solve(l, S, T0, zc3.set(f.o * -0.5 + d * (0.06 + (ST.knee || 0)) + f.kx * 0.5, P.kup || 0, -1)); qI.copy(node.pel.q).invert(); B["hA" + n].quaternion.copy(qI).multiply(l.qU); B["hB" + n].quaternion.copy(qI.copy(l.qU).invert()).multiply(l.qL); qB.setFromEuler(eU.set(f.m, f.o, 0, "YXZ")); B["hC" + n].quaternion.copy(qI.copy(l.qL).invert()).multiply(qB); B["hD" + n].rotation.set(f.p, 0, 0); }
  /* ---- roke ---- */
  arms(B, R, node.chest, J.chest);
  /* ---- obraz ---- */
  A.mo = damp(A.mo, P.mo, 14, dt); A.br = damp(A.br, P.brow, 10, dt); A.an = damp(A.an, P.ang, 8, dt); A.jw = damp(A.jw, P.jaw, 20, dt); if (B.mou) B.mou.scale.set(1 + 0.05 * (A.mo - 0.6), clamp(A.mo, 0.05, 1.5), 1); if (B.jaw) B.jaw.rotation.x = (I.jc ?? 0.3) - (I.jo ?? 0.9) * clamp(A.jw, 0, 1.3);
  if (B.browR) for (const n of ["R", "L"]) { const d = n === "R" ? 1 : -1, b = B["brow" + n], q = T.bs[T.bi["brow" + n]], hq = T.bs[T.bi.head]; b.position.y = q.y - hq.y + (0.016 * A.br - 0.006 * A.an + 0.004 * sin(t * 0.8)) * L * 0.55 * (I.bs || 1); b.rotation.z = d * (0.42 * A.an - 0.12 * A.br); }
  face(u, A, { ear: P.ear, lid: clamp(P.lid, 0, 1.4) }, dt);
  if (I.dang) dangle(I.dang, u, A, B, rs, G, c2 * mv, dt, P.lean + P.sp * 1.35 + P.ch, gnd);
  if (I.after) I.after(t, A, mv, s, u, dt); return A;
}
/* roke: dlani H v okviru prsnega koša (kost c, mirovna lega j) */
export function arms(B, R, c, j) {
  const fr = (v, out) => out.copy(v).sub(j).applyQuaternion(c.q).add(c.p), X = R.X, HU = X.U, HF = X.F;
  for (let i = 0; i < 2; i++) { const n = i ? "L" : "R", d = i ? -1 : 1, h = H[i], l = R["a" + n], S = za3.copy(R.J.sh); S.x *= d; fr(S.clone(), S); const W = fr(h.w, zb3); zc3.copy(h.e).applyQuaternion(c.q); if (h.qk > 0.001) { h.u.applyQuaternion(c.q); h.p.applyQuaternion(c.q); }
    solve(l, S, W, zc3); qI.copy(c.q).invert(); B["fA" + n].quaternion.copy(qI).multiply(l.qU); B["fB" + n].quaternion.copy(qI.copy(l.qU).invert()).multiply(l.qL); const hu = t1.set(HU.x * d, HU.y, HU.z), Q = B["fC" + n].quaternion; t2.set(-d, 0.05, 0.3).applyQuaternion(c.q); frameQ(t3.copy(hu).applyQuaternion(l.qL), t2, qB).multiply(R.HQ[i]); if (h.qk > 0.002 && h.u.lengthSq() > 1e-6) qB.slerp(frameQ(h.u, h.p, qA).multiply(R.HQ[i]), h.qk); Q.copy(qI.copy(l.qL).invert()).multiply(qB); if (Q.w < 0) Q.set(-Q.x, -Q.y, -Q.z, -Q.w);
    t1.set(HU.x * d, HU.y, HU.z); const tw = clamp(2 * atan2(Q.x * t1.x + Q.y * t1.y + Q.z * t1.z, Q.w), -2.2, 2.2) * 0.55; qA.setFromAxisAngle(t1, tw); B["fB" + n].quaternion.multiply(qA); Q.premultiply(qA.invert());
    if (B["fD" + n]) { B["fD" + n].quaternion.setFromAxisAngle(t1.copy(HF), -d * h.c * 0.85); B["fE" + n].quaternion.setFromAxisAngle(t1, -d * h.c * 1.05); B["fT" + n].quaternion.setFromAxisAngle(t1.set(HU.x * d, HU.y, HU.z), d * -h.th * 0.9); } }
}
/* viseči deli (plašč, kite, brada, rep, predpasnik): vzmet, ki zaostaja za telesom
   l: [{ b: [imena kosti od zgoraj], k moč hitrosti, lo, hi meje nagiba, z bočno, w nihanje }] */
export function dangle(l, u, A, B, rs, G, jolt, dt, pit, gnd = 1) {
  A.dv += (-70 * (A.dx + min(rs, 10) * 0.045 * gnd + jolt * 0.05 + clamp(A.ac, -9, 9) * 0.012) - 8 * A.dv) * dt; A.dx = clamp(A.dx + A.dv * dt, -1.2, 0.9); A.dz = damp(A.dz, clamp(A.tu * 0.08, -0.5, 0.5), 5, dt);
  for (const e of l) for (const n of e.b[0].endsWith("R") ? ["R", "L"] : [""]) e.b.forEach((b0, i) => { const b = n ? b0.slice(0, -1) + n : b0, o = B[b], N = e.b.length, w = (e.w ?? 0.05) * sin(A.t * (1.6 + rs * 0.35) - i * 0.9 + (n === "L" ? 1 : 0) + (e.p || 0)) * (1 + G * 1.2), x = clamp((A.dx * (e.k ?? 1) - (i ? 0 : pit * (e.g ?? 1))) * (i ? 0.45 : 1) + w * (0.5 + i * 0.4) + (e.x || 0), e.lo ?? -1.3, e.hi ?? 0.1); o.rotation.set(x, 0, (A.dz * (e.z ?? 1) + w * 0.5 * (e.zz ?? 1)) / N * (i ? 0.8 : 1) + (n ? (n === "R" ? 1 : -1) * (e.sp || 0) : 0)); });
}
/* predmet na kosti: naredi se enkrat, w = vidnost 0..1 */
export function itemOn(u, key, w, mk, bone, rest) { const A = u.A, T = u.T; let g = A.it[key]; if (!g) { g = A.it[key] = mk(); g.visible = false; u.B[bone].add(g); const b = T.bs[T.bi[bone]]; g.userData.o = V3(b.x, b.y, b.z); if (rest) rest(g, g.userData.o); g.userData.s0 = g.scale.x; } g.visible = w > 0.05; if (g.visible) g.scale.setScalar(g.userData.s0 * smooth(0, 0.6, w)); return g; }
/* postavi ročaj v dlan: +Y predmeta gleda proti palcu, sprednja stran (−Z) stran od dlani */
export function inHand(g, T, i, off = [0, 0, 0], q = null) { const X = T.info.D.X, d = i ? -1 : 1, w = T.bs[T.bi[i ? "fCL" : "fCR"]], p = X.h3(0.046 + off[0], off[1], 0.016 + off[2]); g.position.set(p[0] * d - w.x, p[1] - w.y, p[2] - w.z); frameQ(V3(X.F.x * d, X.F.y, X.F.z), V3(X.U.x * d, X.U.y, X.U.z), qA); g.quaternion.copy(qA).multiply(frameQ(V3(0, 1, 0), V3(0, 0, -1), qB).invert()); if (q) g.quaternion.multiply(q); return g; }

/* ===========================================================
   MIRUJOČI PREDMETI: isti kipar brez okostja; geometrija je skupna
   =========================================================== */
const geos = new Map(), mats = new Map();
export const matOnce = (k, f) => { let m = mats.get(k); if (!m) mats.set(k, m = f()); return m; }, geoOnce = (k, f) => { let g = geos.get(k); if (!g) geos.set(k, g = f()); return g; };
export const stuff = (k = "") => matOnce("s" + k, () => furMat({ "": { s: 5, d: 0.2, n: 0.004, r: 0.0012, rim: 0.3 }, metal: { t: "kozura", s: 1.6, d: 0.12, n: 0.004, rim: 0.2, rough: 0.36, metal: 0.85, env: 1.5 } }[k]));
export function solid(key, fn, mat = "", shadow = true) {
  const g = geoOnce("o" + key, () => { const S = new Kip({ root: [null, 0, 0, 0] }); S.chain("m", [["root"]], [0, 1, 0]); S.scale = 0.6; S.paint = (o) => { set(o, "#ffffff"); }; fn(S); const g = S.geometry(); g.deleteAttribute("skinIndex"); g.deleteAttribute("skinWeight"); return g; });
  const m = new THREE.Mesh(g, typeof mat === "string" ? stuff(mat) : mat); m.userData.shared = true; m.castShadow = shadow; m.receiveShadow = true; return m;
}
export const TIME = { value: 0 };
let live = 0; const tick = () => { const n = performance.now(); TIME.value = (n / 1000) % 1000; };
export const stepTime = () => { const n = performance.now(); if (n - live > 4) { live = n; tick(); } };
/* plamen: tri križne ploskve z valovitim senčilnikom */
export const flameMat = () => matOnce("plamen", () => new THREE.ShaderMaterial({ uniforms: { tu: TIME }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: "varying vec2 vU; varying float vS; void main(){ vU = uv; vec4 o = modelMatrix*vec4(0.,0.,0.,1.); vS = o.x*1.7+o.z*2.3; vec4 c = modelViewMatrix*vec4(0.,position.y,0.,1.); float s = length(modelMatrix[0].xyz); c.x += position.x*s; gl_Position = projectionMatrix*c; }",
  fragmentShader: "uniform float tu; varying vec2 vU; varying float vS; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x), mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x), f.y); } void main(){ float t = tu*2.6+vS; vec2 p = vec2((vU.x-.5)*2., vU.y); float y = p.y; p.x += (n(vec2(p.y*2.5, t))-.5)*.9*y; float w = .62*pow(max(1.-y,0.),.62)*smoothstep(-.02,.16,y)+.02; float d = abs(p.x)/w+ (n(vec2(p.x*3.+7., y*3.-t*1.9))-.5)*.75*smoothstep(0.,.6,y); float a = 1.-smoothstep(.62,1.,d); float k = 1.-smoothstep(.1,.75,d+y*.55); vec3 c = mix(vec3(1.,.24,.03), vec3(1.,.72,.16), k); c = mix(c, vec3(1.,.96,.7), smoothstep(.55,1.,k)); a *= smoothstep(1.,.75,y); gl_FragColor = vec4(c*a*1.9, a*.75); }" }));
export function flame(w = 0.2, h = 0.34) { const m = new THREE.Mesh(geoOnce("plamen", () => new THREE.PlaneGeometry(1, 1, 1, 6).translate(0, 0.5, 0)), flameMat()); m.scale.set(w, h, w); m.userData.shared = true; m.renderOrder = 4; m.frustumCulled = false; return m; }
/* mehak sij */
export const glowTex = () => geoOnce("sijt", () => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,.45)"); g.addColorStop(0.6, "rgba(255,255,255,.1)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); });
export function glow(col, s, op = 0.5) { const m = new THREE.Sprite(matOnce("sij" + col + op, () => new THREE.SpriteMaterial({ map: glowTex(), color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending }))); m.scale.setScalar(s); m.userData.shared = true; m.renderOrder = 5; return m; }
