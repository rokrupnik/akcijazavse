/* ===========================================================
   MAJHNA BOLHA — gibanje bolhe: plazenje po vsem, kar drži (tla,
   stene, kožuh), poskoki, nabiti skok z lokom, jahanje in kamera.
   Točka p.pos je stik s podlago, p.n njena normala.
   =========================================================== */
import { THREE, TAU, V, clamp, damp, lerp, smooth, angDiff, sfx, rumble, views } from "../sokol/core.js";
import * as FX from "../sokol/fx.js";
import * as MO from "./models.js";
import { G, PL, two, alive, dyn, quake } from "./stanje.js";
import { stageOf, D } from "./life.js";

export const GRAV = 60;
/* kako hitro na čem pojenja oprijem (delež na sekundo); 0 = drži brez konca */
export const SLIP = { cloth: 0, carpet: 0, grass: 0, dirt: 0, food: 0, leaf: 0.02, leather: 0.03, paper: 0.045, stone: 0.05, rubber: 0.05, wood: 0.055, plaster: 0.055, plastic: 0.09, tile: 0.13, metal: 0.16, glass: 0.4 };
const UP = V(0, 1, 0), a1 = V(0, 0, 0), a2 = V(0, 0, 0), a3 = V(0, 0, 0), a4 = V(0, 0, 0), a5 = V(0, 0, 0), qa = new THREE.Quaternion(), mx = new THREE.Matrix4(), bx = V(0, 0, 0), by = V(0, 0, 0), bz = V(0, 0, 0);
const hit = (p, a) => { const I = p.v.inp; return !!I.now[a] && !I.was[a]; }, held = (p, a) => !!p.v.inp.now[a];
export const tight = (p) => held(p, "sprint") || held(p, "nade");
export const setAct = (p, a, d = 1) => { p.act = a; p.at = 0; p.ad = d; };
const weak = (p) => (p.D.food < 12 || p.D.zz < 12 || p.D.warm < 12 ? 0.74 : 1);
const swatch = (p) => FX.dust(p.pos, 5, p.n, "#cbbfa8", 0.45);

/* ---------- telesa, na katerih se da sedeti ---------- */
const loc = V(0, 0, 0);
/* žival: pripenjanje na kosti */
export function animalBody(m, kind, R, o = {}) { const u = m.userData; return { kind, m, R, fur: true, off: 0.55, on: true, ...o, near(w) { loc.copy(w); m.worldToLocal(loc); const r = u.near(loc); m.localToWorld(r.p); r.n.transformDirection(m.matrixWorld); return r; }, pin(w, n) { const a = m.worldToLocal(w.clone()), q = new THREE.Matrix4().copy(m.matrixWorld).invert(); return u.pin(a, n.clone().transformDirection(q)); }, at(h, p, n) { u.at(h, p, n); m.localToWorld(p); if (n) n.transformDirection(m.matrixWorld); }, mid(v) { return v.set(0, (u.h || 60) * 0.5, 0).applyMatrix4(m.matrixWorld); } }; }
/* trdna oblika v prostoru predmeta: kvader { x, y, z, hx, hy, hz }, valj { x, y, z, r, hy } ali krogla { x, y, z, r } */
export function shapeBody(m, kind, S, o = {}) {
  const rr = S.hx !== undefined ? Math.hypot(S.hx, S.hy, S.hz) : Math.hypot(S.r, S.hy || 0), inv = new THREE.Matrix4();
  const cl = (p) => { const n = V(0, 1, 0), x = p.x - S.x, y = p.y - S.y, z = p.z - S.z; let d; if (S.hx !== undefined) { const qx = clamp(x, -S.hx, S.hx), qy = clamp(y, -S.hy, S.hy), qz = clamp(z, -S.hz, S.hz); d = Math.hypot(x - qx, y - qy, z - qz); if (d > 1e-5) n.set(x - qx, y - qy, z - qz).divideScalar(d); else { const e = [S.hx - Math.abs(x), S.hy - y, S.hz - Math.abs(z)], k = e[1] <= e[0] && e[1] <= e[2] ? 1 : e[0] < e[2] ? 0 : 2; d = -e[k]; n.set(k === 0 ? Math.sign(x) || 1 : 0, k === 1 ? 1 : 0, k === 2 ? Math.sign(z) || 1 : 0); } }
    else if (S.hy !== undefined) { const l = Math.hypot(x, z) || 1e-5, k = Math.min(1, S.r / l), qx = x * k, qz = z * k, qy = clamp(y, -S.hy, S.hy); d = Math.hypot(x - qx, y - qy, z - qz); if (d > 1e-5) n.set(x - qx, y - qy, z - qz).divideScalar(d); else if (S.hy - y <= S.r - l) { d = -(S.hy - y); } else { d = -(S.r - l); n.set(x / l, 0, z / l); } }
    else { const l = Math.hypot(x, y, z) || 1e-5; n.set(x / l, y / l, z / l); d = l - S.r; } return { d, n, p: V(p.x - n.x * d, p.y - n.y * d, p.z - n.z * d) }; };
  return { kind, m, R: rr + 4, off: 0, on: true, ...o, near(w) { m.updateWorldMatrix(true, false); const r = cl(m.worldToLocal(loc.copy(w))); m.localToWorld(r.p); r.n.transformDirection(m.matrixWorld); return r; }, pin(w, n) { m.updateWorldMatrix(true, false); inv.copy(m.matrixWorld).invert(); return { p: w.clone().applyMatrix4(inv), n: n.clone().transformDirection(inv) }; }, at(h, p, n) { m.updateWorldMatrix(true, false); p.copy(h.p).applyMatrix4(m.matrixWorld); if (n) n.copy(h.n).transformDirection(m.matrixWorld); }, mid(v) { m.updateWorldMatrix(true, false); return v.set(S.x, S.y, S.z).applyMatrix4(m.matrixWorld); } };
}
/* telo z resnično obliko vrha: ob nalaganju se iz trikotnikov modela nariše zemljevid višin (vozila, robot, pikapolonica), da bolha stoji na njem in ne v njem */
export function topBody(m, kind, S, o = {}) {
  const st = S.st || 1, nx = Math.ceil(S.hx * 2 / st) + 1, nz = Math.ceil(S.hz * 2 / st) + 1, H = new Float32Array(nx * nz).fill(-1e3), inv = new THREE.Matrix4(), M = new THREE.Matrix4(), T = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)], z0 = S.z || 0; m.updateWorldMatrix(true, true); inv.copy(m.matrixWorld).invert();
  m.traverse((q) => { if (!q.isMesh || !q.geometry.attributes.position) return; const g = q.geometry, I = g.index, n = I ? I.count : g.attributes.position.count; M.multiplyMatrices(inv, q.matrixWorld); for (let t = 0; t < n; t += 3) { for (let k = 0; k < 3; k++) q.getVertexPosition(I ? I.getX(t + k) : t + k, T[k]).applyMatrix4(M); const [a, b, c] = T, gx = (v) => (v.x + S.hx) / st, gz = (v) => (v.z - z0 + S.hz) / st, ax = gx(a), az = gz(a), bx2 = gx(b), bz2 = gz(b), cx = gx(c), cz = gz(c), dt = (bz2 - cz) * (ax - cx) + (cx - bx2) * (az - cz); if (Math.abs(dt) < 1e-7) continue;
    for (let j = Math.max(0, Math.ceil(Math.min(az, bz2, cz))); j <= Math.min(nz - 1, Math.max(az, bz2, cz)); j++) for (let i = Math.max(0, Math.ceil(Math.min(ax, bx2, cx))); i <= Math.min(nx - 1, Math.max(ax, bx2, cx)); i++) { const u = ((bz2 - cz) * (i - cx) + (cx - bx2) * (j - cz)) / dt, v = ((cz - az) * (i - cx) + (ax - cx) * (j - cz)) / dt; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue; const y = a.y * u + b.y * v + c.y * (1 - u - v); if (y > H[j * nx + i]) H[j * nx + i] = y; } } });
  /* zapolni luknje na robu, razširi vrhove in zgladi stopnice */
  const pass = (f) => { const A = H.slice(); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const L = []; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const x = i + a, z = j + b; if (x >= 0 && z >= 0 && x < nx && z < nz && A[z * nx + x] > -900) L.push(A[z * nx + x]); } H[j * nx + i] = f(A[j * nx + i], L); } }; for (let k = 0; k < 40 && H.some((v) => v < -900); k++) pass((v, L) => (v > -900 || !L.length ? v : L.reduce((a, b) => a + b, 0) / L.length)); if (S.fill) { pass((v, L) => Math.max(...L)); pass((v, L) => L.reduce((a, b) => a + b, 0) / L.length); }
  let top = 0; for (const v of H) top = Math.max(top, v); const hAt = (x, z) => { const u = clamp((x + S.hx) / st, 0, nx - 1.001), v = clamp((z - z0 + S.hz) / st, 0, nz - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, q = j * nx + i; return lerp(lerp(H[q], H[q + 1], a), lerp(H[q + nx], H[q + nx + 1], a), b); };
  const nAt = (x, z) => { const e = st, a = clamp((hAt(x - e, z) - hAt(x + e, z)) / (2 * e), -1.1, 1.1), b = clamp((hAt(x, z - e) - hAt(x, z + e)) / (2 * e), -1.1, 1.1); return V(a, 1, b).normalize(); }, low = S.y0 || 0;
  const cl = (p) => { let x = clamp(p.x, -S.hx, S.hx), z = clamp(p.z, z0 - S.hz, z0 + S.hz); if (S.round) { const l = Math.hypot(p.x, p.z), k = l > S.hx ? S.hx / l : 1; x = p.x * k; z = p.z * k; } const h = hAt(x, z), out = Math.hypot(p.x - x, p.z - z), side = S.round ? S.hx - Math.hypot(p.x, p.z) : Math.min(S.hx - Math.abs(p.x), S.hz - Math.abs(p.z - z0)); if (out > 1e-5) { const y = clamp(p.y, low, h), d = Math.hypot(out, p.y - y), n = V(p.x - x, p.y - y, p.z - z).divideScalar(d); return { d, n, p: V(x, y, z) }; }
    if (p.y > h - 0.02 || h - p.y < side + 1.2) { const n = nAt(x, z); return { d: (p.y - h) * (p.y > h ? 1 : n.y), n, p: V(x, h, z) }; } if (S.round) { const l = Math.hypot(p.x, p.z) || 1; return { d: -side, n: V(p.x / l, 0, p.z / l), p: V(p.x / l * S.hx, p.y, p.z / l * S.hx) }; } const n = V(0, 0, 0), sx = S.hx - Math.abs(p.x) < S.hz - Math.abs(p.z - z0); if (sx) n.x = Math.sign(p.x) || 1; else n.z = Math.sign(p.z - z0) || 1; return { d: -side, n, p: V(sx ? n.x * S.hx : p.x, p.y, sx ? p.z : z0 + n.z * S.hz) }; };
  const b = shapeBody(m, kind, { x: 0, y: top / 2, z: z0, hx: S.hx, hy: top / 2, hz: S.hz }, o); b.near = (w) => { m.updateWorldMatrix(true, false); const r = cl(m.worldToLocal(loc.copy(w))); m.localToWorld(r.p); r.n.transformDirection(m.matrixWorld); return r; }; b.hAt = hAt; return b;
}
function touchBody(c, r, not) { let b = null, bd = r, res = null; for (const q of G.bodies) { if (!q.on || q === not || q.mid(a5).distanceTo(c) > q.R + r) continue; const h = q.near(c); if (h.d < bd) { bd = h.d; b = q; res = h; } } return b ? { b, ...res } : null; }

export function mount(p, b, at, n) { p.mode = "ride"; p.on = b; p.pos.copy(at); p.n.copy(n); p.h = b.pin(at, n); p.vel.set(0, 0, 0); p.bv = V(0, 0, 0); p.rideT = 0; sfx("cling", p.pos, 0.6); rumble(0.1, 0.2, 60, p.v.inp); swatch(p); if (b.onMount) b.onMount(p); }
export function fall(p, vx = 0, vy = 0, vz = 0, nc = 0.3) { p.mode = "air"; p.on = p.h = null; p.vel.set(vx, vy, vz); p.pos.addScaledVector(p.n, 0.25); p.nc = nc; p.n.set(0, 1, 0); p.airT = 0; p.from = p.pos.clone(); p.charged = 0; }
export function place(p, x, y, z, yaw) { p.mode = "ground"; p.on = p.h = null; p.pos.set(x, y, z); p.vel.set(0, 0, 0); p.n.set(0, 1, 0); p.up.set(0, 1, 0); if (yaw !== undefined) { p.cy = yaw; p.f.set(-Math.sin(yaw), 0, -Math.cos(yaw)); } p.focus.copy(p.pos).y += 0.9; p.cd = 3; p.ch = 0; p.grip = 1; p.cam.copy(p.focus); }
/* udarec, ki bolho odnese; ne škodi oklepu */
export function knock(p, dx, dy, dz, stun = 0.5) { if (p.act === "squash" || p.out > 0) return; fall(p, dx, dy, dz, 0.5); p.stun = Math.max(p.stun, stun); p.ch = 0; setAct(p, "hurt", 0.5); sfx("hurtf", p.pos); }

/* ---------- skok ---------- */
const el = (p) => clamp(0.82 + p.cp * 0.95, 0.16, 1.42), POW = (k) => lerp(21, 60, k);
function jumpDir(p, out) { const e = el(p); out.set(-Math.sin(p.cy) * Math.cos(e), Math.sin(e), -Math.cos(p.cy) * Math.cos(e)); const k = out.dot(p.n); if (k < 0.22) out.addScaledVector(p.n, 0.22 - k + 0.12).normalize(); return out; }
const speedOf = (p, k) => POW(k) * stageOf(G.L.age).jump * (weak(p) < 1 ? 0.86 : 1) * (p.carry ? 0.93 : 1);
function launch(p, k) {
  const v = speedOf(p, k), d = jumpDir(p, a1); const bv = p.bv || a2.set(0, 0, 0); const vx = d.x * v + bv.x * 0.5, vy = d.y * v + Math.max(0, bv.y * 0.3), vz = d.z * v + bv.z * 0.5; swatch(p); p.f.set(d.x, 0, d.z).normalize(); const b = p.on; fall(p, vx, vy, vz, 0.12); p.no = b; p.noT = 0.35; p.charged = k; sfx(k > 0.35 ? "boing" : "hop", p.pos, 0.6 + k * 0.4); rumble(0.15 + k * 0.4, 0.4, 90, p.v.inp); G.L.book.hops++; if (G.onJump) G.onJump(p, k);
}
/* predogled loka: točke in mesto pristanka */
export const arc = [0, 1].map(() => ({ n: 0, pts: Array.from({ length: 34 }, () => V(0, 0, 0)), hit: null, nn: V(0, 1, 0), body: null, m: null }));
function preview(p) {
  const A = arc[p.i], v = speedOf(p, p.ch), d = jumpDir(p, a1), q = a2.copy(p.pos).addScaledVector(p.n, 0.6), w = a3.copy(d).multiplyScalar(v); if (p.bv) w.addScaledVector(p.bv, 0.5); A.hit = A.body = null; A.n = 0; const h = 0.055;
  for (let i = 0; i < 34; i++) { A.pts[A.n++].copy(q); a4.copy(w).multiplyScalar(h); a4.y -= 0.5 * GRAV * h * h; const l = a4.length(), r = G.W.ray(q, a4.divideScalar(l), l); if (r) { A.hit = r.p; A.nn.copy(r.n); break; } q.addScaledVector(a4, l); w.y -= GRAV * h; if (i > 1) { const b = touchBody(q, 1.2, p.on); if (b) { A.hit = b.p.clone(); A.nn.copy(b.n); A.body = b.b; break; } } }
}
let ringG = null; const ringMat = [0, 1].map(() => new THREE.MeshBasicMaterial({ color: "#fff2b0", transparent: true, opacity: 0.9, depthTest: false, depthWrite: false, fog: false })), DZ = V(0, 0, 1);
export function arcMeshes() { ringG = new THREE.RingGeometry(0.75, 1, 40); for (const i of [0, 1]) { const m = arc[i].m = new THREE.Mesh(ringG, ringMat[i]); m.visible = false; m.renderOrder = 8; m.frustumCulled = false; dyn.add(m); } }
function drawArc(p) { const A = arc[p.i]; A.m.visible = p.ch > 0.04 && !!A.hit; if (p.ch <= 0.04) return; const c = A.body ? "#9dff9a" : A.nn.y > 0.5 ? "#fff0a8" : "#a8e4ff"; for (let i = 1; i < A.n; i++) { a1.copy(A.pts[i]).sub(A.pts[i - 1]); const l = a1.length(); if (l < 0.01) continue; FX.line(A.pts[i - 1], a1.divideScalar(l).clone(), l * 0.5, 0.06 + i * 0.011, c, 0.55 + p.ch * 0.6); } if (A.hit) { A.m.position.copy(A.hit).addScaledVector(A.nn, 0.15); A.m.quaternion.setFromUnitVectors(DZ, a1.copy(p.v.cam.position).sub(A.hit).normalize().multiplyScalar(0.55).add(A.nn).normalize()); /* obroč se malo nagne h kameri, da je viden tudi daleč na tleh */ A.m.scale.setScalar(1.3 + Math.sin(G.t * 9) * 0.12 + A.hit.distanceTo(p.v.cam.position) * 0.03); ringMat[p.i].color.set(c); } }

/* ---------- plazenje ---------- */
function crawl(p, dir, dist) {
  const W = G.W, n = p.n, o = a2.copy(p.pos).addScaledVector(n, 0.75), h = W.ray(o, dir, dist + 0.45);
  if (h) { const e = -dir.dot(h.n); if (h.n.y > 0.5) { p.pos.copy(h.p); p.n.copy(h.n); return true; }
    if (h.n.y > -0.3 && e > 0.55 && (SLIP[h.mat] ?? 0.06) < 0.39) { p.push = (p.push || 0) + dist; if (p.push > 1.1 && p.grip > 0.15) { p.pos.copy(h.p); p.n.copy(h.n); p.push = 0; sfx("cling", p.pos, 0.35); return true; } if (n.y > 0.5) return false; }
    dir.addScaledVector(h.n, e); const l = dir.length(); if (l < 0.15) return false; dist *= l; dir.divideScalar(l); if (W.ray(o, dir, dist + 0.45)) return false; } else p.push = 0;
  const q = a3.copy(p.pos).addScaledVector(dir, dist), g = W.ray(a4.copy(q).addScaledVector(n, 0.75), a5.copy(n).negate(), 2.5);
  if (g && g.n.dot(n) > 0.35 && g.n.y > -0.35) { p.pos.copy(g.p); p.n.copy(g.n); return true; }
  if (n.y > 0.6) { p.pos.copy(q); return "edge"; }
  /* rob stene: preplezaj ga */
  const w = W.ray(a4.copy(q).addScaledVector(n, -0.45), a5.copy(dir).negate(), dist + 1.4); if (w && w.n.y > -0.3) { p.pos.copy(w.p); p.n.copy(w.n); return true; } return false;
}
function squeeze(p) { const c = a2.copy(p.pos).addScaledVector(p.n, 0.62), x = c.x, y = c.y, z = c.z; if (G.W.push(c, 0.42)) { a3.set(c.x - x, c.y - y, c.z - z); a3.addScaledVector(p.n, -a3.dot(p.n)); if (a3.length() < 0.6) p.pos.add(a3); } }

export function stepP(p, dt) {
  const I = p.v.inp, W = G.W, st = stageOf(G.L.age); p.inv = Math.max(0, p.inv - dt); p.stun = Math.max(0, p.stun - dt); p.nc = Math.max(0, (p.nc || 0) - dt); p.noT = Math.max(0, (p.noT || 0) - dt); if (!p.noT) p.no = null; p.sense = Math.max(0, p.sense - dt);
  if (p.act && p.ad) { p.at += dt / p.ad; if (p.at >= 1) { const a = p.act; p.act = ""; p.at = 0; if (a === "squash") { setAct(p, "dizzy", 1.3); sfx("star", p.pos, 0.7); } } }
  p.cy -= I.lx; p.cp = clamp(p.cp - I.ly, -1.3, 1.05); if (I.lx || I.ly) p.lookT = 0; else p.lookT = (p.lookT || 0) + dt;
  const free = !p.stun && p.act !== "squash" && p.act !== "sleep" && !p.busy && !(p.out > 0), wl = Math.min(1, Math.hypot(I.mx, I.my)); const w = p.wish.set(0, 0, 0); if (free && wl > 0.05) w.set(Math.cos(p.cy) * I.mx - Math.sin(p.cy) * I.my, 0, -Math.sin(p.cy) * I.mx - Math.cos(p.cy) * I.my);
  p.v0 = 0; const flat = p.n.y > 0.6;
  /* nabijanje skoka */
  if (free && p.mode !== "air") { if (held(p, "fire") && !p.chNo) { if (!p.ch) sfx("charge", p.pos); p.ch = Math.min(1, p.ch + dt / 0.75); if (hit(p, "crouch") || hit(p, "back")) { p.ch = 0; p.chNo = true; } } else { if (p.ch > 0 && !held(p, "fire")) { const k = p.ch; p.ch = 0; launch(p, k); } if (!held(p, "fire")) p.chNo = false; } } else if (p.mode === "air") { p.chNo = held(p, "fire"); p.ch = 0; } else p.ch = 0;
  if (p.ch > 0.04) preview(p);
  if (p.mode !== "air") {
    const wall = !flat; if (!p.ch && w.lengthSq() > 0.01) { if (wall) w.applyQuaternion(qa.setFromUnitVectors(UP, p.n)); w.addScaledVector(p.n, -w.dot(p.n)); const l = w.length() || 1, dir = a1.copy(w).divideScalar(l), sp = (p.on ? 8.5 : wall ? 11.5 : 14.5) * st.sp * weak(p) * (p.carry ? 0.85 : 1) * (p.stickT > 0 ? 0.45 : 1) * wl; p.f.lerp(dir, 1 - Math.exp(-14 * dt)).normalize(); p.v0 = sp;
      if (p.on) { const q = a3.copy(p.pos).addScaledVector(dir, sp * dt).addScaledVector(p.n, 0.1), r = p.on.near(q); if (r.n.y > -0.25) { p.pos.copy(r.p); p.n.lerp(r.n, 0.5).normalize(); p.h = p.on.pin(p.pos, p.n); } }
      else { const r = crawl(p, dir.clone(), sp * dt); if (r === "edge") { fall(p, dir.x * sp, 2, dir.z * sp, 0.25); p.mode = "air"; } else { if (r) p.stepD = (p.stepD || 0) + sp * dt; if (p.stepD > 5.5) { p.stepD = 0; sfx(p.soft ? "tapsoft" : "tap", p.pos, 0.5); } } } }
  }
  if (p.mode === "ground") {
    if (p.n.y <= 0.6) { const g = G.W.ray(a2.copy(p.pos).addScaledVector(p.n, 0.6), a3.copy(p.n).negate(), 1.6), s = g ? SLIP[g.mat] ?? 0.06 : 0.06; p.wallMat = g ? g.mat : ""; p.grip = Math.max(0, p.grip - s * dt * (p.v0 ? 1 : 0.55)); if (s === 0) p.grip = Math.min(1, p.grip + dt * 0.25); if (!g) fall(p, 0, 0, 0, 0.1); else if (p.grip <= 0) { sfx("slip", p.pos, 0.6); fall(p, p.n.x * 7, 0, p.n.z * 7, 0.9); } }
    else { p.grip = Math.min(1, p.grip + dt * 0.7); if (W.floor(p.pos.x, p.pos.y + 0.8, p.pos.z) < p.pos.y - 1.6) fall(p, 0, 0, 0, 0.1); }
    if (p.mode === "ground") squeeze(p); p.bv = null;
    if (free && p.mode === "ground") {
      if (hit(p, "crouch") && p.n.y <= 0.6) { fall(p, p.n.x * 5, 1, p.n.z * 5, 0.6); }
      else if (hit(p, "jump") || (flat && !p.ch && tight(p) && w.lengthSq() > 0.08 && (p.hopT = (p.hopT || 0) + dt) > 0.05)) { p.hopT = 0; const s = 27 * st.sp * weak(p) * (p.carry ? 0.88 : 1), wl2 = Math.min(1, w.length()); swatch(p); if (flat) fall(p, w.x * s, hit(p, "jump") ? 21 : 13, w.z * s, 0.05); else fall(p, p.n.x * 17 + w.x * 9, 12 + Math.max(0, w.y) * 12, p.n.z * 17 + w.z * 9, 0.2); void wl2; sfx("hop", p.pos, 0.35); }
      else { const b = touchBody(a2.copy(p.pos).addScaledVector(p.n, 0.45), p.v0 ? 0.5 : 0.15, p.no); if (b && !b.b.noWalk) { if (b.n.y > -0.2) mount(p, b.b, b.p, b.n); else p.pos.addScaledVector(a3.set(b.n.x, 0, b.n.z), 0.3); } }
    }
  } else if (p.mode === "ride") {
    const b = p.on; if (!b || !b.on) fall(p, 0, 4, 0); else { a3.copy(p.pos); b.at(p.h, p.pos, p.n); if (!p.bv) p.bv = V(0, 0, 0); a3.subVectors(p.pos, a3).divideScalar(Math.max(dt, 1e-3)); if (a3.length() < 400 && !p.v0) p.bv.lerp(a3, 0.35); p.rideT += dt; p.grip = Math.min(1, p.grip + dt * 0.7);
      if (p.rideT > 2.5 && !p.rideD) { p.rideD = 1; const R = G.L.book.rides; if (!R[b.kind]) { R[b.kind] = 1; if (G.onRide) G.onRide(p, b); } else R[b.kind]++; }
      if (p.n.y < -0.75 && !b.fur) fall(p, 0, 0, 0); else if (free && hit(p, "crouch")) fall(p, p.n.x * 12 + p.bv.x * 0.5, 7, p.n.z * 12 + p.bv.z * 0.5, 0.6), p.no = b, p.noT = 1; else if (free && hit(p, "jump")) { const s = 22; fall(p, w.x * s + p.n.x * 8 + p.bv.x * 0.5, 19, w.z * s + p.n.z * 8 + p.bv.z * 0.5, 0.05); p.no = b; p.noT = 0.3; sfx("hop", p.pos, 0.4); } }
    if (p.mode !== "ride") p.rideD = 0;
  } else air(p, dt, w);
  if (p.mode === "ground") p.rideD = 0; p.stickT = Math.max(0, (p.stickT || 0) - dt);
  if (p.pos.y < -45) { const s = W.spawn; place(p, s.x, s.y, s.z, s.yaw); }
  /* vrt ima rob: nevidna stena drži že trk, tu samo za vsak primer */
  p.up.lerp(p.n, 1 - Math.exp(-(p.mode === "air" ? 5 : 13) * dt)); if (p.up.lengthSq() < 0.01) p.up.copy(p.n); p.up.normalize();
}
function air(p, dt, w) {
  p.airT = (p.airT || 0) + dt; const v = p.vel, W = G.W; v.y -= GRAV * dt; if (v.y < -95) v.y = -95; const cap = 30, h = Math.hypot(v.x, v.z); if (w.lengthSq() > 0.02) { v.x += w.x * 30 * dt; v.z += w.z * 30 * dt; const h2 = Math.hypot(v.x, v.z), m = Math.max(cap, h); if (h2 > m) { v.x *= m / h2; v.z *= m / h2; } p.f.lerp(a1.set(w.x, 0, w.z).normalize(), 1 - Math.exp(-4 * dt)).normalize(); }
  let left = dt; for (let k = 0; k < 4 && left > 1e-4; k++) {
    const c = a2.copy(p.pos); c.y += 0.42; const l = v.length() * left; if (l < 1e-4) break; const d = a3.copy(v).normalize(), r = W.ray(c, d, l + 0.42);
    const reach = r ? r.d : l + 0.42, b = touchBody(a4.copy(c).addScaledVector(d, Math.min(l, reach)), 0.75, p.no); if (b && !b.b.noAir) { const vy = v.y; mount(p, b.b, b.p, b.n); if (vy < -40) sfx("lands", p.pos, 0.6); if (G.onLand) G.onLand(p); record(p); return; }
    if (!r) { p.pos.addScaledVector(d, l); break; }
    if (r.n.y > 0.5) { land(p, r); return; }
    const cl = SLIP[r.mat] ?? 0.06; if (!p.nc && !held(p, "crouch") && r.n.y > -0.3 && p.grip > 0.12 && cl < 0.39 && !p.stun) { p.mode = "ground"; p.pos.copy(r.p); p.n.copy(r.n); v.set(0, 0, 0); p.wallMat = r.mat; sfx("cling", p.pos, 0.6); rumble(0.1, 0.25, 60, p.v.inp); swatch(p); record(p); if (G.onCling) G.onCling(p); return; }
    const adv = Math.max(0, r.d - 0.42), vn = v.dot(r.n); p.pos.addScaledVector(d, adv); left -= left * clamp(adv / Math.max(l, 1e-4), 0, 1); v.addScaledVector(r.n, -vn * (r.n.y < -0.3 ? 1.05 : 1.25)); if (-vn > 16) sfx("landw", p.pos, 0.4);
  }
  const c = a2.copy(p.pos); c.y += 0.42; const q = W.push(c, 0.4); if (q) { p.pos.copy(c); p.pos.y -= 0.42; const vn = v.dot(q.n); if (vn < 0) v.addScaledVector(q.n, -vn); if (q.n.y > 0.55 && v.y < 1) { const g = W.ray(c, a3.set(0, -1, 0), 1.6); if (g && g.n.y > 0.5) land(p, g); } }
  p.high = Math.max(p.high || 0, p.pos.y);
}
function record(p) { if (p.from && p.charged > 0) { const d = Math.hypot(p.pos.x - p.from.x, p.pos.z - p.from.z), up = Math.max(0, p.pos.y - p.from.y), B = G.L.book; if (d > B.jump) { const o = B.jump; B.jump = d; if (G.onRecord && d > o + 4 && d > 40) G.onRecord(p, d); } if (up > B.high) B.high = up; } p.charged = 0; }
function land(p, r) { const vy = p.vel.y, I = p.v.inp; p.mode = "ground"; p.pos.copy(r.p); p.n.copy(r.n); p.vel.set(0, 0, 0); p.landMat = r.mat; const k = clamp(-vy / 60, 0, 1.4); p.soft = !!(r.s && r.s.soft) || r.mat === "carpet" || r.mat === "cloth" || r.mat === "grass"; sfx(p.soft ? "lands" : r.mat === "metal" || r.mat === "glass" ? "landm" : "landw", p.pos, 0.25 + k * 0.5); if (k > 0.35) { FX.dust(p.pos, 6 + k * 8 | 0, null, p.soft ? "#b9a890" : "#d8cdb8", 0.6 + k * 0.5); rumble(k * 0.3, k * 0.3, 80, I); } record(p); p.hopT = 0; if (G.onLand) G.onLand(p, k); }

/* ---------- pohojena! ---------- */
export function squash(p, dmg, why) {
  if (p.inv > 0 || p.out > 0 || p.act === "squash") return false; if (p.act === "sleep") G.wake && G.wake(p); p.mode = "ground"; p.on = p.h = null; const g = G.W.ray(a2.copy(p.pos).addScaledVector(UP, 0.8), a3.set(0, -1, 0), 60); if (g) { p.pos.copy(g.p); p.n.copy(g.n.y > 0.5 ? g.n : UP); }
  setAct(p, "squash", 1.6); p.stun = 1.9; p.inv = 5; p.ch = 0; p.D.shell = Math.max(0, Math.round((p.D.shell - dmg) * 2) / 2); G.L.book.hits++; sfx("squash", p.pos); rumble(1, 0.8, 400, p.v.inp); p.v.shake = 0.6; FX.dust(p.pos, 16, UP, "#d9ceb8", 1.2); if (G.onHurt) G.onHurt(p, dmg, why); return true;
}
/* manjša škoda (pajek, ptica, pršilo) */
export function hurt(p, dmg, why, dx = 0, dy = 18, dz = 0) { if (p.inv > 0 || p.out > 0) return false; if (p.act === "sleep") G.wake && G.wake(p); p.inv = 3; p.D.shell = Math.max(0, Math.round((p.D.shell - dmg) * 2) / 2); G.L.book.hits++; knock(p, dx, dy, dz, 0.5); rumble(0.7, 0.6, 250, p.v.inp); p.v.shake = 0.35; if (G.onHurt) G.onHurt(p, dmg, why); return true; }

/* ---------- videz in kamera ---------- */
export function drawP(p, dt) { if (p.mode === "ride" && p.on && p.on.on) p.on.at(p.h, p.pos, p.n); /* velikani so se premaknili za bolho: poravnaj z njimi */
  const m = p.m; if (!m) return; const u = p.up, f = by.copy(p.f).addScaledVector(u, -p.f.dot(u)); if (f.lengthSq() < 0.002) f.set(-u.y, u.x, 0.01).addScaledVector(u, 0); f.normalize(); bz.copy(f).negate(); bx.crossVectors(u, bz).normalize(); bz.crossVectors(bx, u); mx.makeBasis(bx, u, bz); p.q.setFromRotationMatrix(mx); m.quaternion.slerp(p.q, 1 - Math.exp(-16 * dt)); m.position.copy(p.pos); if (p.on && p.on.off) m.position.addScaledVector(p.n, p.on.off);
  const yaw = Math.atan2(-p.f.x, -p.f.z); p.turn = damp(p.turn || 0, clamp(angDiff(p.ly0 ?? yaw, yaw) / Math.max(dt, 0.001), -7, 7), 9, dt); p.ly0 = yaw; const s = p.s; s.v = p.mode === "air" ? 0 : p.v0 || 0; s.turn = p.mode === "air" ? 0 : p.turn; s.air = p.mode === "air" ? 1 : 0; s.vy = p.vel.y; s.charge = p.ch; s.look = clamp(angDiff(yaw, p.cy), -1, 1) * (p.v0 ? 0.3 : 0.7); s.lookP = clamp(p.cp * 0.5, -0.5, 0.5); s.alert = p.danger ? 1 : 0; s.fill = p.D.food / 100; s.act = p.act || (p.mode !== "air" && p.n.y < 0.5 ? "cling" : p.carry ? "carry" : ""); s.at = p.act && p.ad && p.act !== "sleep" ? p.at : undefined; MO.animate(m, s, dt); m.visible = !(p.out > 0);
  const F = MO.furPress[p.i]; if (p.on && p.on.fur) F.set(m.position.x, m.position.y, m.position.z, 1.5); else F.set(0, -1e5, 0, 1); drawArc(p);
}
const skipC = (s) => s.see || s.wall;
const shoeYaw = (b) => { const e = b.m.matrixWorld.elements; return Math.atan2(e[8], e[10]); };
export function camP(p, dt, snap) {
  const c = p.v.cam, W = G.W, sl = p.act === "sleep", baby = stageOf(G.L.age).id === "young" ? 0.88 : 1, shoe = p.on && p.on.kind === "shoe", rideB = p.on && p.on.fur ? 9 : shoe ? 11 : p.on ? 7.5 : 0; const spd = p.mode === "air" ? p.vel.length() : 0;
  /* brez miške in palčke se kamera pri hoji počasi obrača za bolho */
  if (p.lookT > 0.8 && +p.v.inp.cfg.assist && p.v0 > 3 && p.n.y > 0.6 && Math.abs(p.v.inp.mx) > 0.25) p.cy -= p.v.inp.mx * dt * 0.9;
  if (shoe && p.lookT > 0.5) p.cy += angDiff(p.cy, shoeYaw(p.on) + Math.PI + 0.55) * (1 - Math.exp(-3.5 * dt));
  const want = (sl ? 5.4 : rideB || 5) * baby + clamp(spd * 0.055, 0, 3.2) + p.ch * 1.2 + (G.camAdd || 0); const f = a1.copy(p.pos).addScaledVector(p.up, 0.95); if (snap) p.focus.copy(f); else { const far = p.focus.distanceTo(f); p.focus.lerp(f, 1 - Math.exp(-(p.mode === "air" ? 20 : p.on ? 22 : 15) * dt)); if (far > 14) p.focus.lerp(f, 0.4); }
  const cp = p.cp, wall = p.n.y < 0.6 && !(p.on && p.on.fur), up = p.chc = snap ? 0 : damp(p.chc || 0, wall ? 0 : p.ch, 5, dt), pp = (cp < -0.08 || wall ? cp : -0.08 + (cp + 0.08) * 0.3) - up * 0.2 - (shoe ? 0.35 : 0), o = a2.set(Math.sin(p.cy) * Math.cos(pp), -Math.sin(pp), Math.cos(p.cy) * Math.cos(pp)); if (wall) { const k = o.dot(p.up); if (k < 0.42) o.addScaledVector(p.up, 0.42 - k).normalize(); } else if (p.on && p.on.fur) { const k = o.dot(p.up); if (k < 0.25) o.addScaledVector(p.up, 0.25 - k).normalize(); }
  /* prosta razdalja: žarek in krogla okoli kamere */
  const room = (v) => { const h = W.ray(p.focus, v, want + 0.5, skipC); return h ? h.d : want + 0.5; };
  /* v tesnem (zavetja, koti) se kamera dvigne nad bolho, namesto da bi se zarila vanjo */
  if (!p.on && !wall && p.mode !== "air") { p.tiltT = (p.tiltT || 0) - dt; if (p.tiltT < 0 || snap) { p.tiltT = 0.12; let b = room(o) + (p.tiltG ? 0 : 1.1), g = 0; if (b < 3.6) for (const e of [0.35, 0.7, 1.05]) { const q = Math.max(-1.45, pp - e), h = room(a4.set(Math.sin(p.cy) * Math.cos(q), -Math.sin(q), Math.cos(p.cy) * Math.cos(q))) - e * 0.35 + (p.tiltG === e ? 0.5 : 0); if (h > b) { b = h; g = e; } if (b > 2.7) break; } p.tiltG = g; } } else p.tiltG = 0;
  p.tilt = snap ? p.tiltG : damp(p.tilt || 0, p.tiltG || 0, 4, dt); if (p.tilt > 0.01) { const q = Math.max(-1.45, pp - p.tilt); o.set(Math.sin(p.cy) * Math.cos(q), -Math.sin(q), Math.cos(p.cy) * Math.cos(q)); }
  let d = want; const r = W.ray(p.focus, o, want + 0.5, skipC); if (r) d = Math.max(0.5, r.d - 0.4 / Math.max(0.3, -o.dot(r.n))); p.cd = snap ? d : d < p.cd ? damp(p.cd, d, 26, dt) : damp(p.cd, d, 3.2, dt); if (p.cd > d + 0.3) p.cd = d + 0.3; const q = a3.copy(p.focus).addScaledVector(o, p.cd); W.push(q, 0.34, skipC);
  for (const b of G.bodies) { if (!b.on || b.mid(a5).distanceTo(q) > b.R + 2) continue; const h = b.near(q), k = b.fur ? 2.6 : 0.8; if (h.d < k) q.addScaledVector(h.n, k - h.d); }
  if (shoe) { p.on.mid(a5); a5.x += Math.sin(shoeYaw(p.on)) * 11; a5.z += Math.cos(shoeYaw(p.on)) * 11; const dx = q.x - a5.x, dz = q.z - a5.z, l = Math.hypot(dx, dz) || 1; if (l < 20) { q.x += dx / l * (20 - l); q.z += dz / l * (20 - l); } }
  if (!r || true) { const back = a4.copy(q).sub(p.focus), l = back.length(); if (l > 0.3) { const h = W.ray(p.focus, back.divideScalar(l), l, skipC); if (h) q.copy(p.focus).addScaledVector(back, Math.max(0.35, h.d - 0.25)); } }
  p.cam.copy(q); c.position.copy(q); const lp = (cp > 0 && !wall ? cp * 0.58 : cp) ; a4.copy(p.focus).sub(q); const l = a4.length(); if (l > 0.9 && (wall || p.on || cp <= 0 || p.tilt > 0.1)) { a4.y += l * 0.1; c.up.copy(UP); c.lookAt(a5.copy(q).add(a4)); } else { c.up.copy(UP); c.lookAt(a5.set(q.x - Math.sin(p.cy) * Math.cos(lp), q.y + Math.sin(lp), q.z - Math.cos(p.cy) * Math.cos(lp))); }
  /* merjenje: v sliki morata biti bolha in mesto pristanka */
  { const A = arc[p.i]; let g = 0; if (p.ch > 0.04 && A.hit) { a4.copy(A.hit).sub(q); a5.copy(p.focus).sub(q); const pf = Math.atan2(a5.y, Math.hypot(a5.x, a5.z)), ph = Math.atan2(a4.y, Math.hypot(a4.x, a4.z)); c.getWorldDirection(a5); g = clamp((pf + ph) / 2, pf - 0.3, pf + 0.36) - Math.asin(clamp(a5.y, -1, 1)); } p.aimP = snap ? 0 : damp(p.aimP || 0, g, 7, dt); if (Math.abs(p.aimP) > 0.002) c.rotateX(p.aimP); }
  const sh = p.v.shake; if (sh > 0.002) { const k = sh * sh * 0.09 + sh * 0.012, t = G.t * 31; c.rotateX(Math.sin(t * 1.3) * k); c.rotateY(Math.sin(t * 1.7 + 1) * k); c.rotateZ(Math.sin(t + 2) * k * 0.7); }
  const fov = 60 + clamp(spd * 0.2, 0, 13) - (held(p, "aim") ? 14 : 0) + (two() ? 4 : 0); if (snap || Math.abs((p.fov || 60) - fov) > 0.05) { p.fov = snap ? fov : damp(p.fov || 60, fov, 7, dt); c.fov = p.fov; c.updateProjectionMatrix(); } c.updateMatrixWorld(); p.close = c.position.distanceTo(p.focus) < 1.15;
}
void views; void smooth; void TAU; void PL; void alive; void quake; void D;
