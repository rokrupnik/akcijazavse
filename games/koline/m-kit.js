/* ===========================================================
   MESAR NA KOLINAH — kiparsko orodje za modele te igre.
   Koža iz polja razdalj je iz games/levcek/animals.js (prek
   games/dnevnik/kit.js); tu so dodatki: trakovi, vrtenine, listi,
   zaobljeni kvadri, snovi in gradnja togih predmetov.
   =========================================================== */
import { THREE, TAU, lerp, clamp, smooth, damp, rnd, Skin as Skin0, V3, C, mix, n3, rng, furMat, eyes, set, template, make, face, pulse, TEX, detail } from "../dnevnik/kit.js";
import * as AN from "../levcek/animals.js";   // živi izvoz LOW (redkejša mreža za daljavo)
import { LITE } from "../sokol/core.js";
export { THREE, TAU, lerp, clamp, smooth, damp, rnd, V3, C, mix, n3, rng, furMat, eyes, set, template, make, face, pulse, TEX, detail, AN, LITE };
const { sin, cos, abs, min, max, hypot, sqrt, PI, atan2 } = Math;
/* cevi v skupnem orodju so obrnjene navznoter; tu jih obrnemo navzven */
export class Skin extends Skin0 { tube(...a) { const I = this.o.i, n = I.length; super.tube(...a); for (let i = n; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } return this; } }
export const reskin = (S) => Object.setPrototypeOf(S, Skin.prototype);
export const NO = [0, 0], one = (S, b) => [[S.bi[b], 1], NO, NO, NO], wts = (S, ...l) => { const r = l.filter((e) => e[1] > 1e-4).slice(0, 4).map(([n, k]) => [S.bi[n], k]); while (r.length < 4) r.push(NO); return r; };
export const shade = (c, k, to = "#2a1408") => { const q = typeof c === "string" ? [...C(c)] : [...c]; mix(q, to, k); return q; }, tint = (c, k) => shade(c, k, "#ffffff");

/* tkanina: drobno tkanje z rahlimi gubicami; pletenina: kitke */
TEX.kTkan = TEX.kTkan || (() => detail((x, s) => { const R = rng(71); x.fillStyle = "#888"; x.fillRect(0, 0, s, s); const n = 64, w = s / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = ((i + j) & 1 ? 172 : 112) + (R() - 0.5) * 46 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.ellipse((i + 0.5) * w, (j + 0.5) * w, w * ((i + j) & 1 ? 0.62 : 0.4), w * ((i + j) & 1 ? 0.4 : 0.62), 0, 0, TAU); x.fill(); } for (let i = 0; i < 90; i++) { const a = R() * s, b = R() * s, l = s * (0.05 + R() * 0.12), q = R() * PI, v = R() < 0.5 ? 40 : 230; x.strokeStyle = `rgba(${v},${v},${v},.10)`; x.lineWidth = 3 + R() * 7; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + cos(q) * l * 0.5 + 6, b + sin(q) * l * 0.5, a + cos(q) * l, b + sin(q) * l); x.stroke(); } }, 1.1));
/* meso: vzdolžna vlakna in marmoriranost */
TEX.kMeso = TEX.kMeso || (() => detail((x, s) => { const R = rng(72); x.fillStyle = "#8a8a8a"; x.fillRect(0, 0, s, s); for (let i = 0; i < 2600; i++) { const v = 90 + R() * 110 | 0, a = R() * s, b = R() * s, l = s * (0.03 + R() * 0.1), h = (R() - 0.5) * 9; x.strokeStyle = `rgba(${v},${v},${v},.4)`; x.lineWidth = 0.8 + R() * 2.6; for (const d of [-s, 0, s]) { x.beginPath(); x.moveTo(a + d, b); x.quadraticCurveTo(a + d + l * 0.5, b + h, a + d + l, b + h * 0.4); x.stroke(); } } }, 1));
/* gladka koža s porami */
TEX.kKoza = TEX.kKoza || (() => detail((x, s) => { const R = rng(73); x.fillStyle = "#9a9a9a"; x.fillRect(0, 0, s, s); for (let i = 0; i < 5200; i++) { const v = R() < 0.6 ? 120 + R() * 40 : 165 + R() * 40, a = R() * s, b = R() * s, r = 0.8 + R() * 2.4; x.fillStyle = `rgba(${v | 0},${v | 0},${v | 0},.5)`; x.beginPath(); x.ellipse(a, b, r * 1.5, r, R() * 3, 0, TAU); x.fill(); } for (let i = 0; i < 700; i++) { const a = R() * s, b = R() * s, l = 8 + R() * 22, q = (R() - 0.5) * 0.7; x.strokeStyle = `rgba(${R() < 0.6 ? "70,70,70" : "220,220,220"},.22)`; x.lineWidth = 0.8 + R(); x.beginPath(); x.moveTo(a, b); x.lineTo(a + cos(q) * l, b + sin(q) * l); x.stroke(); } }, 1.1));

/* les: letnice in grče */
TEX.kLes = TEX.kLes || (() => detail((x, s) => { const R = rng(74); x.fillStyle = "#a2a2a2"; x.fillRect(0, 0, s, s); for (let i = 0; i < 260; i++) { const v = 70 + R() * 130 | 0, b = R() * s, h = (R() - 0.5) * s * 0.05; x.strokeStyle = `rgba(${v},${v},${v},.35)`; x.lineWidth = 0.8 + R() * 3; x.beginPath(); x.moveTo(-4, b); x.bezierCurveTo(s * 0.3, b + h, s * 0.7, b - h, s + 4, b); x.stroke(); } }, 1));

/* zaobljen kvader v polju razdalj: P sredina, R polmere, r zaokrožitev */
export function rbx(S, ch, P, R, r, k = 0.01, o = {}) {
  const [px, py, pz] = P, rt = o.rot || [0, 0, 0], [rx, ry, rz] = R.map((v) => max(v - r, 0.0001));
  S._pr(ch, o, px, k, (s) => { const e = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rt[0], rt[1] * s, rt[2] * s, "YXZ")).elements, X = px * s; return (x, y, z) => { x -= X; y -= py; z -= pz; const a = abs(x * e[0] + y * e[1] + z * e[2]) - rx, b = abs(x * e[4] + y * e[5] + z * e[6]) - ry, c = abs(x * e[8] + y * e[9] + z * e[10]) - rz; return hypot(max(a, 0), max(b, 0), max(c, 0)) + min(max(a, b, c), 0) - r; }; }); return S;
}
/* poljubna funkcija razdalje (sub = odvzem) */
export const put = (S, ch, f, k = 0.01, o = {}) => { S.P.push({ c: S.ci[ch], k, g: o.g || 0, sg: o.sig || S.sig, sub: !!o.sub, f }); return S; };
export const fieldOf = (S, gs) => { const L = S.P.filter((q) => gs.includes(q.g)); return (x, y, z) => S.field(L, x, y, z); };
/* zadetek žarka na izbranih plasteh oblačil */
export function hitG(S, gs, O, D) { const key = gs.join(), L = (S.hg = S.hg || {})[key] || (S.hg[key] = S.P.filter((q) => gs.includes(q.g) && !S.chains[q.c].n.startsWith("arm"))), p = V3(...O), d = V3(...D).normalize(); let f = 0; for (let i = 0; i < 90; i++) { f = S.field(L, p.x, p.y, p.z); if (f < 0.0005) break; p.addScaledVector(d, f * 0.75); } p.miss = f > 0.01; return p; }
export function nrmG(S, gs, p) { const key = gs.join(), L = S.hg[key], h = 0.003, f = (x, y, z) => S.field(L, x, y, z); return V3(f(p.x + h, p.y, p.z) - f(p.x - h, p.y, p.z), f(p.x, p.y + h, p.z) - f(p.x, p.y - h, p.z), f(p.x, p.y, p.z + h) - f(p.x, p.y, p.z - h)).normalize(); }

/* ploščat trak: pts točke, nr normale (ali funkcija točke), w širina, th debelina */
export function band(S, pts, nr, w, th, col, bone, o = {}) {
  const cv = new THREE.CatmullRomCurve3(pts, !!o.closed), n = AN.LOW ? Math.ceil((o.n || pts.length * 3) * 0.6) : o.n || pts.length * 3, W = Array.isArray(bone) ? bone : typeof bone === "function" ? null : one(S, bone), b0 = S.o.p.length / 3, T1 = V3(), N = V3(), B = V3(), q = V3(), m = V3(), K = [[-1, 0.2], [-0.86, 1], [0.86, 1], [1, 0.2], [1, -1], [-1, -1]], KN = [[-1, 0.3], [-0.25, 1], [0.25, 1], [1, 0.3], [0.6, -0.8], [-0.6, -0.8]];
  for (let i = 0; i <= n; i++) { const t = i / n, p = cv.getPoint(t); cv.getTangent(t, T1); if (typeof nr === "function") N.copy(nr(p, t)); else { const f = t * (nr.length - (o.closed ? 0 : 1)), j = Math.floor(f), a = nr[j % nr.length], b = nr[min(j + 1, o.closed ? 1e9 : nr.length - 1) % nr.length]; N.copy(a).lerp(b, f - j); } N.addScaledVector(T1, -N.dot(T1)).normalize(); B.crossVectors(T1, N).normalize(); const ww = typeof w === "function" ? w(t) : w, c0 = typeof col === "function" ? col(t) : col, c = typeof c0 === "string" ? C(c0) : c0, wt = W || bone(p, t);
    for (let k = 0; k < 6; k++) { q.copy(p).addScaledVector(B, K[k][0] * ww).addScaledVector(N, K[k][1] * th); m.copy(B).multiplyScalar(KN[k][0]).addScaledVector(N, KN[k][1]).normalize(); S._v(q.x, q.y, q.z, m.x, m.y, m.z, c, c, -1, o.gl || 0, o.fu ?? 0.25, 0, wt); } }
  const I = S.o.i; for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) { const a = b0 + i * 6 + k, b = b0 + i * 6 + (k + 1) % 6; I.push(a, b, a + 6, b, b + 6, a + 6); } if (!o.closed) for (let k = 1; k < 5; k++) { I.push(b0, b0 + k + 1, b0 + k); const e = b0 + n * 6; I.push(e, e + k, e + k + 1); } return S;
}
/* vrtenina iz profila [[r, y] …]; wob(a, r, y) → [množilnik r, premik y, sploščenost z] */
export function lathe(S, bone, M4, prof, col, o = {}) {
  const seg = AN.LOW ? 14 : LITE ? 20 : o.seg || 32, g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(max(r, 1e-4), y)), seg), P = g.attributes.position; if (o.wob) { for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = hypot(x, z), q = o.wob(atan2(x, -z), r, y); P.setXYZ(i, x * (q[0] ?? 1), y + (q[1] || 0), z * (q[0] ?? 1) * (q[2] ?? 1)); } g.computeVertexNormals(); const N = g.attributes.normal, h = prof.length; for (let j = 0; j < h; j++) { const a = j, b = seg * h + j, n = V3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, n.x, n.y, n.z); N.setXYZ(b, n.x, n.y, n.z); } }
  const ph = prof.length; S.add(g, M4, bone, typeof col === "function" ? (p, i) => col(p, (i % ph) / (ph - 1), i % ph) : col, { gl: o.gl, fu: o.fu ?? 0.3 }); return S;
}
export const at = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), V3(sx, sy, sz));
export const ball = (S, bone, x, y, z, r, col, gl = 0.6, sy = 1, sz = 1, o = {}) => S.add(new THREE.SphereGeometry(r, AN.LOW ? 6 : o.n || 12, AN.LOW ? 4 : o.m || 8), at(x, y, z, 0, 0, 0, 1, sy, sz), bone, col, { gl, fu: o.fu || 0 });
/* list z debelino: fn(u, v) → točka, u −1..1, v 0..1 */
export function sheet(S, bone, fn, nu, nv, th, col, o = {}) {
  if (AN.LOW) { nu = Math.ceil(nu / 2); nv = Math.ceil(nv / 2); } const W0 = Array.isArray(bone) ? bone : typeof bone === "function" ? null : one(S, bone), P = [], b0 = S.o.p.length / 3, w = nu + 1, e = 1e-3, I = S.o.i;
  for (const s of [1, -1]) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, v = j / nv, p = fn(u, v), du = fn(min(u + e, 1), v).sub(fn(max(u - e, -1), v)), dv = fn(u, min(v + e, 1)).sub(fn(u, max(v - e, 0))), n = du.cross(dv); if (n.lengthSq() < 1e-16) n.copy(P.length ? P[P.length - 1] : V3(0, 1, 0)); n.normalize(); P.push(n.clone()); const ed = o.round === 0 ? 1 : sqrt(max(0, 1 - max(abs(u) ** 8, abs(v * 2 - 1) ** 10))), W = W0 || bone(p, u, v), q = p.clone().addScaledVector(n, s * th * max(ed, 0.02)), c0 = typeof col === "function" ? col(u, v, s) : col, c = typeof c0 === "string" ? C(c0) : c0; S._v(q.x, q.y, q.z, n.x * s, n.y * s, n.z * s, c, o.b ? C(o.b) : c, o.f ? o.f(u, v, s) : -1, o.gl || 0, o.fu ?? 0.3, o.lg || 0, W); }
  const m = w * (nv + 1), quad = (a, b, c, d) => I.push(a, b, c, a, c, d); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b0 + j * w + i; quad(a, a + 1, a + w + 1, a + w); quad(a + m, a + m + w, a + m + w + 1, a + m + 1); }
  const rim = []; for (let i = 0; i < nu; i++) rim.push(i); for (let j = 0; j < nv; j++) rim.push(j * w + nu); for (let i = nu; i > 0; i--) rim.push(nv * w + i); for (let j = nv; j > 0; j--) rim.push(j * w); rim.forEach((a, i) => { const b = rim[(i + 1) % rim.length]; quad(b0 + a, b0 + a + m, b0 + b + m, b0 + b); }); return S;
}
/* zaobljen kvader kot mreža */
export function box(S, bone, x, y, z, a, b, c, col, o = {}) { const g = new THREE.BoxGeometry(2, 2, 2, o.nx || 5, o.ny || 5, o.nz || 5), P = g.attributes.position, N = g.attributes.normal, r = o.r ?? min(a, b, c) * 0.6; for (let i = 0; i < P.count; i++) { const f = (v) => Math.sign(v) * abs(v) ** 0.6, q = V3(f(P.getX(i)) * a, f(P.getY(i)) * b, f(P.getZ(i)) * c), k = V3(clamp(q.x, r - a, a - r), clamp(q.y, r - b, b - r), clamp(q.z, r - c, c - r)), d = q.clone().sub(k); if (d.lengthSq() > 1e-12) { const n = d.normalize(); q.copy(k).addScaledVector(n, r); N.setXYZ(i, n.x, n.y, n.z); } if (o.wob) o.wob(q); P.setXYZ(i, q.x, q.y, q.z); } S.add(g, o.m || at(x, y, z, ...(o.rot || [0, 0, 0])), bone, col, { gl: o.gl, fu: o.fu ?? 0.25, lg: o.lg }); return S; }
/* zglajene normale tudi čez podvojena oglišča */
export function smoothN(g) { const P = g.attributes.position, mp = new Map(), id = []; for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map((v) => Math.round(v * 2e4)).join(); let q = mp.get(k); if (q === undefined) mp.set(k, q = mp.size); id.push(q); } const N = Array.from({ length: mp.size }, () => V3(0, 0, 0)), a = V3(0, 0, 0), b = V3(0, 0, 0), c = V3(0, 0, 0), I = g.index ? g.index.array : id.map((_, i) => i); for (let i = 0; i < I.length; i += 3) { a.fromBufferAttribute(P, I[i]); b.fromBufferAttribute(P, I[i + 1]).sub(a); c.fromBufferAttribute(P, I[i + 2]).sub(a); b.cross(c); for (let k = 0; k < 3; k++) N[id[I[i + k]]].add(b); } N.forEach((n) => n.normalize()); const o = new Float32Array(P.count * 3); id.forEach((q, i) => N[q].toArray(o, i * 3)); g.setAttribute("normal", new THREE.BufferAttribute(o, 3)); return g; }

/* ---- snovi in togi predmeti (vsak predmet ena mreža, skupna vsem kopijam) ---- */
const geos = new Map(), mats = new Map(), MO = {
  "": { t: "kTkan", s: 5, d: 0.12, n: 0.0015, r: 0.001, rim: 0.2, rough: 0.7 }, kov: { t: "hide", s: 5, d: 0.1, n: 0.0008, r: 0.001, rim: 0.1, rough: 0.36, metal: 0.75, env: 1.25 }, les: { t: "kLes", s: 2.6, d: 0.5, n: 0.007, r: 0.001, rim: 0.15, rough: 0.72 },
  tkan: { t: "kTkan", s: 7, d: 0.3, n: 0.0035, r: 0.001, rim: 0.35, rough: 0.9 }, meso: { t: "kMeso", s: 5, d: 0.16, n: 0.003, r: 0.0025, rim: 0.3, rough: 0.46, env: 0.9 }, koza: { t: "kKoza", s: 6, d: 0.12, n: 0.0022, r: 0.0025, rim: 0.4, rough: 0.55 }, usnje: { t: "hide", s: 6, d: 0.25, n: 0.004, r: 0.001, rim: 0.2, rough: 0.55 }, perje: { t: "fur", s: 5, d: 0.35, n: 0.006, r: 0.002, rim: 0.4 },
};
export const stuff = (k = "") => { let m = mats.get(k); if (!m) mats.set(k, m = furMat(MO[k])); return m; };
export const matOnce = (k, f) => { let m = mats.get(k); if (!m) mats.set(k, m = f()); return m; };
export const geoOnce = (k, f) => { let g = geos.get(k); if (!g) geos.set(k, g = f()); return g; };
export function solid(key, fn, mat = "", o = {}) {
  const g = geoOnce(key, () => { const S = new Skin({ root: [null, 0, 0, 0] }); S.chain("m", [["root"]], [0, 1, 0]); S.scale = o.scale || 0.4; S.paint = (p) => { set(p, "#ffffff"); }; fn(S); const g = S.geometry(); g.deleteAttribute("skinIndex"); g.deleteAttribute("skinWeight"); return g; });
  const m = new THREE.Mesh(g, typeof mat === "string" ? stuff(mat) : mat); m.userData.shared = true; m.castShadow = o.shadow !== false; m.receiveShadow = true; return m;
}
export const G1 = (mesh, u) => { const g = new THREE.Group(); (Array.isArray(mesh) ? mesh : [mesh]).forEach((x) => x && g.add(x)); Object.assign(g.userData, { r: 0.2, h: 0.2 }, u); return g; };
