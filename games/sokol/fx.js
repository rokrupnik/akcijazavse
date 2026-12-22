/* ===========================================================
   JEKLENI SOKOL — učinki: dim, iskre, sledi strel, razbitine,
   eksplozije, luknje v stenah
   =========================================================== */
import { THREE, TAU, LITE, rnd, pick, clamp, V, T, M, scene, views, layout, sfx, rumble, cur } from "./core.js";

const root = new THREE.Group(); scene.add(root);
class Parts {
  constructor(n, map, add) {
    this.n = n; this.i = 0; this.o = Array.from({ length: n }, () => ({ l: 0 })); this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.s = new Float32Array(n);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(this.p, 3)); g.setAttribute("col", new THREE.BufferAttribute(this.c, 4)); g.setAttribute("size", new THREE.BufferAttribute(this.s, 1));
    const m = new THREE.ShaderMaterial({ uniforms: { t: { value: map }, h: { value: 500 } }, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: "attribute vec4 col; attribute float size; varying vec4 vC; uniform float h; void main(){ vC = col; vec4 p = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*p; gl_PointSize = min(size*h*projectionMatrix[1][1]/max(.1,-p.z), 700.); }",
      fragmentShader: "uniform sampler2D t; varying vec4 vC; void main(){ vec4 c = texture2D(t, gl_PointCoord)*vC; if(c.a<.004) discard; gl_FragColor = c;\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" });
    this.m = new THREE.Points(g, m); this.m.frustumCulled = false; this.m.renderOrder = add ? 6 : 5; root.add(this.m); this.tc = new THREE.Color();
  }
  add(p, v, life, s0, s1, col, a = 1, k = 1, grav = 0, drag = 0) { const o = this.o[this.i]; this.i = (this.i + 1) % this.n; this.tc.set(col); o.x = p.x; o.y = p.y; o.z = p.z; o.vx = v.x; o.vy = v.y; o.vz = v.z; o.l = o.m = life; o.s0 = s0; o.s1 = s1; o.r = this.tc.r * k; o.g = this.tc.g * k; o.b = this.tc.b * k; o.a = a; o.gr = grav; o.dr = drag; }
  step(dt) {
    for (let i = 0; i < this.n; i++) { const o = this.o[i]; if (o.l <= 0) { if (this.s[i]) this.s[i] = 0, this.c[i * 4 + 3] = 0; continue; } o.l -= dt; const q = Math.exp(-o.dr * dt); o.vx *= q; o.vy = o.vy * q - o.gr * dt; o.vz *= q; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const k = Math.max(0, 1 - o.l / o.m);
      this.p[i * 3] = o.x; this.p[i * 3 + 1] = o.y; this.p[i * 3 + 2] = o.z; this.s[i] = o.s0 + (o.s1 - o.s0) * Math.sqrt(k); this.c[i * 4] = o.r; this.c[i * 4 + 1] = o.g; this.c[i * 4 + 2] = o.b; this.c[i * 4 + 3] = o.a * (1 - k) * Math.min(1, k * 12 + 0.3); }
    const a = this.m.geometry.attributes; a.position.needsUpdate = a.col.needsUpdate = a.size.needsUpdate = true;
  }
}
const smoke = new Parts(LITE ? 220 : 520, T.smoke, false), fire = new Parts(LITE ? 400 : 1100, T.dot, true);
const O = V(0, 0, 0), t1 = V(0, 0, 0), t2 = V(0, 0, 0), Z = V(0, 0, 1), qd = new THREE.Quaternion(), md = new THREE.Matrix4(), cd = new THREE.Color();
const rv = (s, up = 0) => { const a = rnd(0, TAU), y = rnd(-1, 1), r = Math.sqrt(1 - y * y), k = s * rnd(0.3, 1); return t1.set(Math.cos(a) * r * k, y * k + up, Math.sin(a) * r * k); };

/* sledi / žarki: raztegnjeni kvadri */
const NL = 420, lineM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), NL);
lineM.frustumCulled = false; lineM.renderOrder = 7; root.add(lineM); for (let i = 0; i < NL; i++) lineM.setColorAt(i, cd.set("#fff")); let nl = 0; const streaks = [];
/* izriši črto samo za to sličico */
export function line(p, d, len, w, col, k = 1) { if (nl >= NL) return; qd.setFromUnitVectors(Z, d); md.compose(t2.copy(p).addScaledVector(d, len / 2), qd, t1.set(w, w, len)); lineM.setMatrixAt(nl, md); cd.set(col).multiplyScalar(k); lineM.setColorAt(nl++, cd); }
export function tracer(a, b, col = "#ffd27a", w = 0.03) { const d = b.clone().sub(a), l = d.length(); if (l < 1.5) return; d.divideScalar(l); streaks.push({ p: a.clone(), d, l, t: 0, col, w, k: 0 }); }
export function beam(a, b, col, w = 0.05, life = 0.14) { const d = b.clone().sub(a), l = d.length(); if (l < 0.01) return; d.divideScalar(l); streaks.push({ p: a.clone(), d, l, t: 0, col, w, k: 1, life }); }
export function bolt(a, b, col) { let p = a.clone(); const n = Math.max(2, Math.ceil(a.distanceTo(b) / 1.6)); for (let i = 1; i <= n; i++) { const q = a.clone().lerp(b, i / n); if (i < n) q.add(rv(0.32)); beam(p, q, col, rnd(0.02, 0.06), 0.09); p = q; } }

/* luči za bliske */
const lights = [0, 1].slice(0, LITE ? 1 : 2).map(() => { const l = new THREE.PointLight("#ffb060", 0, 30, 1.7); scene.add(l); l.userData.d = 0; return l; }); let li = 0;
export function flash(p, col, power, dur, dist = 14) { const l = lights[li = (li + 1) % lights.length]; l.position.copy(p); l.color.set(col); l.intensity = power; l.distance = dist; l.userData.d = power / dur; }
/* udarni obroč */
const rings = Array.from({ length: 6 }, () => { const s = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: T.ring, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); s.visible = false; s.rotation.x = -Math.PI / 2; root.add(s); return s; }); let ri = 0;
export function ring(p, size, col = "#ffc070", dur = 0.45) { const r = rings[ri = (ri + 1) % rings.length]; r.visible = true; r.position.copy(p); r.position.y += 0.15; r.material.color.set(col); r.userData = { t: 0, size, dur }; }
/* razbitine */
const ND = LITE ? 60 : 170, deb = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.4 }), ND), DB = Array.from({ length: ND }, () => ({ l: 0 })); deb.frustumCulled = false; deb.castShadow = true; root.add(deb); let di = 0; const dq = new THREE.Quaternion(), de = new THREE.Euler(); md.makeScale(0, 0, 0); for (let i = 0; i < ND; i++) { deb.setMatrixAt(i, md); deb.setColorAt(i, cd.set("#fff")); }
export function debris(p, n, cols, sp = 6, s = 0.16) { for (let i = 0; i < n; i++) { const k = di = (di + 1) % ND, o = DB[k], v = rv(sp, sp * 0.6); Object.assign(o, { x: p.x + v.x * 0.03, y: p.y + v.y * 0.02, z: p.z + v.z * 0.03, vx: v.x, vy: v.y, vz: v.z, a: rnd(0, 6), b: rnd(0, 6), w: rnd(-9, 9), sx: s * rnd(0.5, 1.9), sy: s * rnd(0.4, 1.1), sz: s * rnd(0.5, 1.6), l: rnd(3, 5) }); deb.setColorAt(k, cd.set(pick(cols))); } deb.instanceColor.needsUpdate = true; }
/* luknje strel */
const NH = 70, holes = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshBasicMaterial({ map: T.dot, color: "#0c0c0c", transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), NH); holes.frustumCulled = false; root.add(holes); let hi = 0; md.makeScale(0, 0, 0); for (let i = 0; i < NH; i++) holes.setMatrixAt(i, md);
export function hole(p, n, s = 1) { hi = (hi + 1) % NH; qd.setFromUnitVectors(Z, n); md.compose(t2.copy(p).addScaledVector(n, 0.012), qd, t1.set(s, s, s)); holes.setMatrixAt(hi, md); holes.instanceMatrix.needsUpdate = true; }

/* tresenje kamere: vsak igralec ima svoje */
export const cam = { get shake() { return views[cur].shake; }, set shake(v) { views[cur].shake = v; } };
export function shakeAt(p, k) { for (let i = 0; i < layout.n; i++) { const w = views[i], d = w.cam.position.distanceTo(p), v = k / (1 + d * 0.12); w.shake = Math.min(1.2, w.shake + v); if (v > 0.12) rumble(v, v * 0.8, 180 + v * 200, w.inp); } }
export function sparks(p, n, dir, col = "#ffc860", sp = 5) { for (let i = 0; i < n; i++) { const v = rv(sp); if (dir) v.addScaledVector(dir, sp * 0.7); fire.add(p, v, rnd(0.15, 0.45), 0.07, 0.02, col, 1, 4, 12, 1); } }
export function dust(p, n, dir, col = "#b8a888", s = 0.5) { for (let i = 0; i < n; i++) { const v = rv(1.2, 0.5); if (dir) v.addScaledVector(dir, 1.5); smoke.add(p, v, rnd(0.4, 0.9), s * 0.3, s * rnd(1, 1.8), col, 0.55, 1, 0, 2.5); } }
export function puff(p, col = "#777", s = 0.8, life = 1.2, up = 0.8, a = 0.5) { smoke.add(p, rv(0.5, up), life, s * 0.4, s * 1.8, col, a, 1, 0, 0.6); }
export function ember(p, col = "#ff8a30", s = 0.3, life = 0.3) { fire.add(p, rv(0.5, 0.4), life, s, s * 0.2, col, 0.9, 2.5); }
export function boom(p, s = 1, o = {}) {
  sfx("boom", p, 0.5 + s * 0.3); shakeAt(p, 0.35 * s + 0.1); flash(p, "#ffa850", 160 * s, 0.35, 16 + s * 14); ring(p, 6 * s, "#ffb868");
  fire.add(p, O, 0.12, 5 * s, 7 * s, "#fff0c8", 1, 4);
  for (let i = 0; i < 16; i++) fire.add(t2.copy(p).add(rv(0.7 * s)), rv(5 * s, 1.5 * s), rnd(0.25, 0.6), 1.3 * s, 2.6 * s, pick(["#ff9a35", "#ff6a1a", "#ffc860"]), 0.85, 2.2, 0, 3);
  sparks(p, LITE ? 10 : 26, null, "#ffc860", 13 * s);
  for (let i = 0; i < 13; i++) smoke.add(t2.copy(p).add(rv(0.8 * s)), rv(2.6 * s, 1.8), rnd(1.2, 2.6), 1.4 * s, 4.4 * s, pick(["#38342f", "#4b463f", "#2a2826", "#5c564c"]), 0.72, 1, -0.4, 1.4);
  if (o.debris) debris(p, 14, o.debris, 9 * Math.sqrt(s), 0.16 * s);
}
/* višina pogleda v pikah: velikost delcev */
export function px(h) { for (const p of [smoke, fire]) p.m.material.uniforms.h.value = h * 0.5; }
export function step(dt, W) {
  smoke.step(dt); fire.step(dt);
  for (let i = streaks.length - 1; i >= 0; i--) { const s = streaks[i]; s.t += dt; if (s.k) { if (s.t > s.life) { streaks.splice(i, 1); continue; } line(s.p, s.d, s.l, s.w * (1 - s.t / s.life * 0.7), s.col, 3.5 * (1 - s.t / s.life)); } else { const a = s.t * 260 - 3; if (a > s.l) { streaks.splice(i, 1); continue; } const b = Math.max(0, a); line(t2.copy(s.p).addScaledVector(s.d, b).clone(), s.d, Math.min(7, s.l - b), s.w, s.col, 3); } }
  for (const l of lights) if (l.intensity > 0) l.intensity = Math.max(0, l.intensity - l.userData.d * dt);
  for (const r of rings) if (r.visible) { const u = r.userData; u.t += dt / u.dur; if (u.t >= 1) r.visible = false; else { r.scale.setScalar(u.size * 2 * Math.sqrt(u.t)); r.material.opacity = 1 - u.t; } }
  for (let i = 0; i < ND; i++) { const o = DB[i]; if (o.l <= 0) continue; o.l -= dt; o.vy -= 16 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.a += o.w * dt; o.b += o.w * 0.7 * dt; const g = W ? W.H(o.x, o.z) + 0.05 : -1e9; if (o.y < g) { o.y = g; o.vy = Math.abs(o.vy) * 0.35; o.vx *= 0.6; o.vz *= 0.6; o.w *= 0.5; } const k = clamp(o.l * 2, 0, 1); md.compose(t2.set(o.x, o.y, o.z), dq.setFromEuler(de.set(o.a, o.b, 0)), t1.set(o.sx * k, o.sy * k, o.sz * k)); deb.setMatrixAt(i, md); }
  deb.instanceMatrix.needsUpdate = true; for (const w of views) w.shake = Math.max(0, w.shake - dt * 2.2 * (0.4 + w.shake));
}
/* črte se zbirajo skozi sličico; na koncu jih pošljemo na grafično */
export function flush() { lineM.count = nl; lineM.instanceMatrix.needsUpdate = true; lineM.instanceColor.needsUpdate = true; nl = 0; }
export function clearFx() { streaks.length = 0; for (const p of [smoke, fire]) p.o.forEach((o) => (o.l = 0)); DB.forEach((o, i) => { o.l = 0; md.makeScale(0, 0, 0); deb.setMatrixAt(i, md); }); md.makeScale(0, 0, 0); for (let i = 0; i < NH; i++) holes.setMatrixAt(i, md); holes.instanceMatrix.needsUpdate = true; lights.forEach((l) => (l.intensity = 0)); rings.forEach((r) => (r.visible = false)); views.forEach((w) => (w.shake = 0)); }
