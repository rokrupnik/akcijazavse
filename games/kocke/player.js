/* ===========================================================
   KOCKOGRAD — igralec: hoja, tek, skok, letenje, plavanje, lestev,
   vstop v vozilo in kamera (prva ali tretja oseba, za avtom, iz kabine)
   =========================================================== */
import { THREE, V, TAU, clamp, lerp, damp, smooth, rnd, angDiff, tr, sfx, rumble, save } from "../sokol/core.js";
import * as FX from "../sokol/fx.js";
import { kbd, G, PL, two, team, fwd, lit, on, hit, off, free, d2, kbKey, isPad, yawOf } from "./g.js";
import { hero, handView, animate, HEROES } from "./models.js";
import { nudge, spot } from "./drive.js";
import { huds } from "./ui.js";
import { BLOCKS, B, SEA, blockMesh } from "./world.js";

const HALF = V(0.29, 0.88, 0.29), a1 = V(0, 0, 0), a2 = V(0, 0, 0), a3 = V(0, 0, 0);
const heroes = {}, hands = {};
export function setHero(p) { const k = save.skin[p.i], key = p.i + ":" + k; if (p.key === key) return; if (p.m) p.m.visible = false; if (p.hand) p.hand.visible = false; p.key = key; p.m = heroes[key]; if (!p.m) { p.m = heroes[key] = hero(k); p.v.cam.parent.add(p.m); } p.hand = hands[key]; if (!p.hand) { p.hand = hands[key] = handView(k); p.v.cam.add(p.hand); const u = p.hand.userData.view; p.hand.position.set(u.p[0] * 1.12, u.p[1] * 1.1, u.p[2]); p.hand.scale.setScalar(0.8); p.hand.rotation.set(...u.r); p.hand.traverse((o) => { o.renderOrder = 4; }); } p.m.visible = true; p.hand.visible = false; p.hk = p.hk2 = undefined; huds[p.i].hero(); }
export function resetP(p) { p.vel.set(0, 0, 0); p.car = null; p.seat = 0; p.fly = false; p.sm = 0; p.gnd = false; p.jt = 9; p.at = 1; p.act = ""; p.run = false; p.crash = 0; p.cd = 0; p.fall = 0; p.wt = 0; p.bed = null; p.idle = 0; p.cyaw = p.yaw; p.cpit = -0.22; p.look = 0; p.camD = 0; p.cinit = false; }

/* ---------- hoja ---------- */
export function walk(p, dt, ctl) {
  const W = G.W, I = p.v.inp; p.look = Math.abs(I.lx) + Math.abs(I.ly); p.yaw -= I.lx; p.pitch = clamp(p.pitch - I.ly, -1.5, 1.5);
  if (p.bed) return inBed(p, dt); const mx = ctl ? I.mx : 0, my = ctl ? I.my : 0, L = Math.min(1, Math.hypot(mx, my)); if (hit(p, "run") && isPad(p)) p.run = !p.run; const run = (isPad(p) ? p.run : on(p, "run")) && L > 0.3; if (L < 0.2) p.run = false;
  const w = W.waterAt(p.pos.x, p.pos.y + 0.5, p.pos.z), wet = w !== null && w - p.pos.y > 1.05; const s = Math.sin(p.yaw), c = Math.cos(p.yaw), dx = mx * c - my * s, dz = -mx * s - my * c;
  /* dvakrat skok = letenje */
  p.jt += dt; if (ctl && hit(p, "jump") && free() && !(p.plan && isPad(p))) { if (p.jt < 0.34 && !wet) { p.fly = !p.fly; p.vel.y = 0; p.jt = 9; if (p.fly) { sfx("whoosh", p.pos, 0.6); if (!p.st.flew) { p.st.flew = 1; huds[p.i].msg(tr("Letiš!", "You can fly!"), `${kbd(p, "jump")} ${tr("gor", "up")} &nbsp; ${kbd(p, "down")} ${tr("dol", "down")} &nbsp; 2× ${kbd(p, "jump")} ${tr("pristanek", "land")}`, 3.5); } } } else p.jt = 0; }
  const jmp = ctl && on(p, "jump") && !(p.plan && isPad(p) && !p.fly), dn = ctl && on(p, "down"), climb = p.lad && !p.fly; let sp = p.fly ? (run ? 19 : 9.5) : wet ? (run ? 4.8 : 3.4) : run ? 7.4 : 4.6; const acc = p.fly ? 6 : p.gnd ? 14 : wet ? 5 : 4.5; if (w !== null && !wet && !p.fly) sp *= 0.72;
  p.vel.x = damp(p.vel.x, dx * sp, acc, dt); p.vel.z = damp(p.vel.z, dz * sp, acc, dt);
  if (p.fly) p.vel.y = damp(p.vel.y, ((jmp ? 1 : 0) - (dn ? 1 : 0)) * (run ? 13 : 8), 8, dt); else if (climb) { const up = my * (p.pitch < -0.7 && my > 0 ? -1 : 1); p.vel.y = jmp ? 3.4 : dn ? -3.4 : up * 3.2; if (Math.abs(p.vel.y) < 0.1) p.vel.y = 0; } else if (wet) { p.vel.y = damp(p.vel.y, jmp ? 3.6 : dn ? -3 : (w - p.pos.y - 1.32) * 2.4, 4, dt); if (jmp && w - p.pos.y < 1.3) p.vel.y = 5.4; } else { p.vel.y -= 24 * dt; if (p.vel.y < -46) p.vel.y = -46; if (jmp && p.gnd && !(p.jcd > 0)) { p.vel.y = 8.4; p.gnd = false; p.jcd = 0.28; sfx("jump", p.pos, 0.5); } } p.jcd = (p.jcd || 0) - dt;
  const y0 = p.pos.y, vy = p.vel.y, wasG = p.gnd, o = W.moveBox(p.pos, HALF, p.vel, dt, p.fly ? 0.1 : p.gnd || wet ? 1.05 : 0.3); shove(p); p.sm += o.stepped; p.sm = damp(p.sm, 0, 13, dt); p.gnd = o.ground; p.lad = o.climb; p.gid = o.id; if (o.head && p.fly) p.vel.y = 0; if (o.stepped > 0.6) sfx("step", p.pos, 0.35);
  if (p.fly && o.ground && dn) p.fly = false; if (!p.gnd && !p.fly && !wet && !climb) p.fall += Math.max(0, y0 - p.pos.y); if (p.gnd && !wasG && vy < -3) { sfx("land", p.pos, clamp(-vy / 24, 0.15, 0.8)); FX.dust(p.pos, 4, null, "#d8c8a0", 0.4); if (p.fall > 14) { huds[p.i].msg(tr("BUM! Mehak pristanek.", "BUMP! A soft landing."), tr("Kocke so prijazne.", "Blocks are friendly."), 1.8); p.act = "cheer"; p.at = 0; p.ad = 0.7; FX.debris(p.pos, 14, ["#ffd34e", "#ff8a5a", "#7ad0f0"], 5, 0.12); } } if (p.gnd || wet || p.fly) p.fall = 0;
  if (wet && !p.wet) { sfx("splash", p.pos, 0.7); for (let i = 0; i < 8; i++) FX.puff(a1.set(p.pos.x + rnd(-0.4, 0.4), w, p.pos.z + rnd(-0.4, 0.4)), "#e4f5fd", 0.4, 0.6, 2, 0.7); } p.wet = wet;
  if (o.lava || W.id(p.pos.x, p.pos.y - 0.1, p.pos.z) === B.lava) { p.vel.y = 13; p.vel.x *= -0.6; p.vel.z *= -0.6; FX.sparks(p.pos, 12, null, "#ff9a30", 5); sfx("hot", p.pos); if (!(p.hotT > 0)) huds[p.i].msg(tr("Joj, vroče!", "Ouch, hot!"), "", 1.2); p.hotT = 2; p.act = "jump"; } p.hotT = (p.hotT || 0) - dt;
  const v = Math.hypot(p.vel.x, p.vel.z); p.spd = v; if (p.gnd && v > 1.2 || climb && Math.abs(p.vel.y) > 1) { p.wt += v * dt; if (p.wt > (v > 6 ? 2.3 : 1.7)) { p.wt = 0; const q = BLOCKS[p.gid]; sfx("st_" + (q ? q.snd : "stone"), p.pos, 0.5); } }
  p.idle = v < 0.2 && p.look < 0.002 ? p.idle + dt : 0;
}
function inBed(p, dt) { const b = p.bed; b.t += dt; p.vel.set(0, 0, 0); if (b.t > 0.6 && (hit(p, "jump") || hit(p, "use") || Math.hypot(p.v.inp.mx, p.v.inp.my) > 0.5)) { p.bed = null; p.pos.copy(b.back); } }

/* ---------- vozilo ---------- */
export function enter(p, c) {
  if (c.gone) return; const free1 = !c.drv; if (!free1 && (c.pas || !c.m.userData.seat2)) return; p.car = c; p.seat = free1 ? 0 : 1; if (free1) c.drv = p; else c.pas = p; p.bed = null; p.fly = false; p.vel.set(0, 0, 0); p.act = ""; p.cyaw = 0; p.cpit = 0; p.camD = 0.0; p.door = 1; sfx("door", c.pos); const st = p.seat ? c.m.userData.seat2 : c.m.userData.seat; st.add(p.m); p.m.position.set(0, 0, 0); p.m.rotation.set(0, 0, 0); p.m.userData.hold(null); p.hk2 = undefined; if (free1) { sfx("start", c.pos); c.stuck = 0; } if (G.onEnter) G.onEnter(p, c);
}
export function leave(p) {
  const c = p.car; if (!c) return; if (p.seat) c.pas = null; else { c.drv = null; c.boostK = 0; if (c.pas) { const q = c.pas; c.pas = null; c.drv = q; q.seat = 0; c.m.userData.seat.add(q.m); } } p.car = null; p.v.cam.parent.add(p.m); const W = G.W, e = c.m.userData[p.seat ? "exitR" : "exitL"]; let ok = false; for (const [x, z] of [[e[0], e[2]], [-e[0], e[2]], [0, c.D.len / 2 + 0.8], [0, -c.D.len / 2 - 0.8], [e[0] * 1.6, 1.5], [-e[0] * 1.6, 1.5]]) { c.wp(x, z, a1); const y = c.fly ? c.pos.y : W.ground(a1.x, a1.z, c.pos.y + 0.4, 1.1).y + 0.02; a1.y = y; if (Math.abs(y - c.pos.y) < 2.4 && W.free(a1, HALF)) { p.pos.copy(a1); ok = true; break; } } if (!ok) { p.pos.copy(c.pos); p.pos.y += c.D.h + 0.1; } p.seat = 0; p.yaw = c.yaw; p.pitch = -0.1; p.vel.set(c.vx * 0.3, 0, c.vz * 0.3); p.gnd = false; p.sm = 0; p.camD = 0; p.cinit = false; p.fly = false; if (c.fly && free()) { p.fly = true; } sfx("door", p.pos); if (G.onLeave) G.onLeave(p, c);
}
const CT = {};
export function driveCtl(p, dt, ctl) {
  const c = p.car, I = p.v.inp, C = p.ctl || (p.ctl = {}); C.gas = C.brake = C.steer = 0; C.hand = C.boost = C.up = C.down = false; C.nudge = 0; if (!ctl) return C; let s = I.mx; if (kbKey("arrowleft") && I.src !== "kbx" && !isPad(p)) s -= 1; if (kbKey("arrowright") && !isPad(p)) s += 1; C.steer = clamp(s, -1, 1); C.gas = p.gas; C.brake = p.brk; C.hand = on(p, "hand"); C.boost = on(p, "boost"); if (c.air) { C.up = on(p, "boost"); C.down = on(p, "hand"); C.boost = C.hand = false; if (c.id === "balon" && isPad(p)) { C.gas = Math.max(C.gas, I.my); C.brake = Math.max(C.brake, -I.my); } } else if (isPad(p) && C.gas < 0.05 && C.brake < 0.05 && Math.abs(I.my) > 0.5 && save.easy) { if (I.my > 0) C.gas = I.my; else C.brake = -I.my; }
  if (save.assist && !p.v.i || save.p2.assist && p.v.i) C.nudge = nudge(c, C.steer); if (window.__ctl) Object.assign(C, window.__ctl, { nudge: 0 }); return C;
}

/* ---------- kamera ---------- */
export function camera(p, dt) {
  const cam = p.v.cam, W = G.W, sh = p.v.shake; p.v.shake = Math.max(0, sh - dt * 2.2); cam.up.set(0, 1, 0); let fov = 70;
  if (p.car) {
    const c = p.car, m = c.m, I = p.v.inp, arrows = !isPad(p) && (kbKey("arrowleft") || kbKey("arrowright") || kbKey("arrowup") || kbKey("arrowdown")); if (!arrows) { p.cyaw = clamp(p.cyaw - I.lx * 1.1, -3.6, 3.6); p.cpit = clamp(p.cpit - I.ly * 0.8, -0.6, 0.7); } if (Math.abs(I.lx) + Math.abs(I.ly) > 0.0005 && !arrows) p.lookT = 1.1; else p.lookT = (p.lookT || 0) - dt; if (p.lookT < 0 && c.speed > 2) { p.cyaw = damp(p.cyaw, 0, 3, dt); p.cpit = damp(p.cpit, 0, 3, dt); }
    const sp = c.speed, cock = p.cock && !(p.seat && c.id === "letalo"); fov = lerp(64, cock ? 84 : 82, smooth(6, 44, sp)) + (c.bo ? 5 : 0);
    if (cock) { m.updateMatrixWorld(true); const e = p.seat && m.userData.seat2 ? p.m.userData.eye : m.userData.eye; e.getWorldPosition(a1); cam.position.copy(a1); cam.rotation.set(c.pit * 0.7 + p.cpit - 0.06, c.yaw + p.cyaw, c.rol * 0.6, "YXZ"); p.camY = undefined; }
    else {
      const balloon = c.id === "balon", H = balloon ? 4.4 : c.D.h, R = balloon ? 15 : c.D.len * 1.05 + 3.6 + sp * 0.045, back = c.sv < -2 && !p.seat ? 1 : 0; p.back = damp(p.back || 0, 0, 3, dt); if (!p.cinit) { p.lag = c.yaw; p.cy = c.pos.y; p.cinit = true; p.camD = R; } const e = angDiff(p.lag, c.yaw); p.lag += e * (1 - Math.exp(-dt * lerp(3.2, 5.6, smooth(3, 22, sp)))); p.cy = damp(p.cy, c.pos.y, c.fly ? 9 : 7, dt); if (Math.abs(p.cy - c.pos.y) > 6) p.cy = c.pos.y; const yaw = p.lag + p.cyaw, pt = -0.25 + p.cpit - (balloon ? 0.05 : 0), ty = p.cy + H * 0.62 + 0.55; a1.set(c.pos.x, ty, c.pos.z); a2.set(Math.sin(yaw) * Math.cos(pt), -Math.sin(pt), Math.cos(yaw) * Math.cos(pt)); const h = W.ray(a1, a2, R + 0.4, { soft: false }); let D = h ? Math.max(1.6, h.d - 0.45) : R; /* še malo nad kamero, da veja ne zakrije pol slike */ a3.set(a1.x, a1.y + 0.55, a1.z); const h2 = W.ray(a3, a2, D + 0.3, { soft: false }); if (h2 && h2.d < D) D = Math.max(1.6, h2.d - 0.35); p.camD = D < p.camD ? damp(p.camD, D, 18, dt) : damp(p.camD, D, 2.6, dt); if (D < p.camD - 1.2) p.camD = D; cam.position.copy(a1).addScaledVector(a2, p.camD); a3.copy(a1); a3.y += 0.25; cam.lookAt(a3); if (c.fly) cam.rotateZ(c.rol * 0.25);
    }
    const k = (c.bang || 0) * 0.12 + sh * 0.1; if (k > 0.002) { cam.position.x += rnd(-k, k); cam.position.y += rnd(-k, k); }
  } else {
    const eye = p.bed ? 0.7 : p.wet ? 1.45 : 1.6; a1.set(p.pos.x, p.pos.y + eye - p.sm, p.pos.z); fov = 70 + smooth(5, 16, p.spd || 0) * 9; p.eyeP = (p.eyeP || V(0, 0, 0)).copy(a1); cam.rotation.set(p.pitch, p.yaw, 0, "YXZ");
    if (p.first && !p.bed) { cam.position.copy(a1); const w = (p.wt || 0) * 1.8; if (p.gnd) cam.position.y += Math.abs(Math.sin(w)) * 0.035 * clamp((p.spd || 0) / 5, 0, 1); p.camD = 0; } else { fwd(p.yaw, a3); a2.set(0, 0, 1).applyEuler(cam.rotation); const rx = Math.cos(p.yaw) * 0.42, rz = -Math.sin(p.yaw) * 0.42; a1.x += rx; a1.z += rz; a1.y += 0.12; const R = p.bed ? 5 : 4.3, h = W.ray(a1, a2, R + 0.3, { soft: false }), D = h ? Math.max(0.35, h.d - 0.3) : R; p.camD = D < p.camD ? D : damp(p.camD, D, 6, dt); cam.position.copy(a1).addScaledVector(a2, p.camD); }
    if (sh > 0.01) cam.position.y += rnd(-1, 1) * sh * 0.04;
  }
  if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = damp(cam.fov, fov, 6, dt); cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
}
/* izbrana kocka v roki (geometrija je skupna, zato je ni treba sproščati) */
function held(p, m, first) {
  const id = p.plan || p.bed || p.fly || p.wet || p.lad ? 0 : p.hot[p.slot], K = first ? "hk" : "hk2"; if (p[K] === id) return; p[K] = id; if (!id) { m.userData.hold(null); return; } const q = BLOCKS[id], big = q.shape === "door" || q.bed, b = blockMesh(id, 0), g = new THREE.Group(); b.position.set(-0.5, big ? -0.9 : -0.5, -0.5); b.traverse((o) => { if (o.isMesh) { o.castShadow = !first && o.castShadow; o.frustumCulled = false; if (first) { o.renderOrder = 4; o.receiveShadow = false; } } }); g.add(b);
  if (first) m.userData.hold(g, { scale: big ? 0.15 : 0.21, pos: [-0.03, 0.09, -0.13], rot: [0.1, 0.7, 0] }); else m.userData.hold(g, { scale: big ? 0.18 : 0.27 });
}
/* ---------- model junaka ---------- */
export function drawP(p, dt) {
  const m = p.m, s = p.s || (p.s = {}); if (!m) return; m.visible = true; p.at = Math.min(1, p.at + dt / (p.ad || 0.3)); if (p.at >= 1 && p.act) p.act = "";
  if (p.car) { const c = p.car, st = c.m.userData.sitStyle; s.v = 0; s.air = 0; s.carry = 0; s.steer = c.st; s.throttle = c.s.throttle; s.horn = p.horn; s.car = c.m; s.act = p.act === "wave" || p.act === "cheer" && 0 ? p.act : st === "stand" ? null : p.seat ? "sit" : "drive"; s.at = null; s.look = clamp(-c.st * 0.5, -1, 1); s.lookP = 0; const l = c.li; if (l) m.userData.setLight(l.sky, Math.max(l.r, l.g, l.b)); animate(m, s, dt); p.pos.set(c.pos.x, c.pos.y, c.pos.z); return; }
  s.car = null; s.horn = 0; const v = Math.hypot(p.vel.x, p.vel.z), my = v > 0.3 ? Math.atan2(-p.vel.x, -p.vel.z) : p.yaw; p.by = p.by ?? p.yaw; let dir = angDiff(p.yaw, my), back = Math.abs(dir) > 1.75; const face = v > 0.4 && !p.first ? (back ? my + Math.PI : my) : p.yaw + clamp(angDiff(p.yaw, p.by), -0.6, 0.6); const ob = p.by; p.by += angDiff(p.by, face) * (1 - Math.exp(-dt * 11)); s.turn = angDiff(ob, p.by) / Math.max(dt, 0.001); s.v = v * (back ? -1 : 1); s.dir = clamp(angDiff(p.by, my), -1.5, 1.5) * 0; if (p.first && v > 0.4) s.dir = -clamp(back ? angDiff(p.by + Math.PI, my) : angDiff(p.by, my), -1.2, 1.2);
  s.look = clamp(angDiff(p.by, p.yaw), -1.1, 1.1); s.lookP = clamp(p.pitch, -0.8, 0.7); s.air = !p.gnd && !p.wet && !p.fly && !p.lad ? 1 : 0; s.vy = p.vel.y; s.climbV = p.vel.y; s.act = p.bed ? "sleep" : p.wet ? "swim" : p.fly && !p.act ? "fly" : p.lad && !p.gnd ? "climb" : p.act || (p.idle > 9 && p.idle % 14 < 3 ? "wave" : null); s.at = p.act ? p.at : null; m.position.set(p.pos.x, p.pos.y - p.sm - (p.wet ? 0 : 0), p.pos.z); if (p.bed) { m.position.set(p.bed.x, p.bed.y + 0.5, p.bed.z); m.rotation.set(0, p.bed.yaw, 0); } else m.rotation.set(0, p.by, 0); lit(p, m, p.pos.x, p.pos.y + 1, p.pos.z, dt); held(p, m, false); animate(m, s, dt);
  if (p.first && p.hand) { const h = p.h || (p.h = {}); h.v = p.gnd ? v : 0; h.act = p.act === "place" || p.act === "break" ? p.act : null; h.at = p.at; const l = p.li; if (l) p.hand.userData.setLight(l.sky, Math.max(l.r, l.g, l.b)); { const u = p.hand.userData.view, k = clamp(p.v.cam.aspect / 1.6, 0.5, 1); p.hand.position.x = u.p[0] * 1.12 * k; p.hand.scale.setScalar(0.8 * (0.55 + 0.45 * k)); } held(p, p.hand, true); animate(p.hand, h, dt); }
}
export function doAct(p, a, d = 0.28) { p.act = a; p.at = 0; p.ad = d; }
/* postavi igralca na varno mesto ob točki */
/* skozi vozilo se ne da: igralec zdrsne ob njem (če ob njem ni prostora, ga pusti) */
function shove(p) { for (const c of G.cars) { const dy = p.pos.y - c.pos.y; if (c.gone || c.fly || dy > c.D.h - 0.2 || dy < -1.6) continue; const dx = p.pos.x - c.pos.x, dz = p.pos.z - c.pos.z, s = Math.sin(c.yaw), k = Math.cos(c.yaw), lx = dx * k - dz * s, lz = dx * s + dz * k, ex = c.D.w / 2 + 0.55 - Math.abs(lx), ez = c.D.len / 2 + 0.55 - Math.abs(lz); if (ex <= 0 || ez <= 0) continue; for (const side of ex < ez ? [0, 1] : [1, 0]) { const X = side ? 0 : Math.sign(lx || 1) * ex, Z = side ? Math.sign(lz || 1) * ez : 0; a3.set(p.pos.x + X * k + Z * s, p.pos.y + 0.02, p.pos.z - X * s + Z * k); if (G.W.free(a3, HALF)) { p.pos.x = a3.x; p.pos.z = a3.z; break; } } } }
export function standAt(p, x, z, y) { const W = G.W; for (let k = 0; k < 60; k++) { const a = k * 2.4, r = Math.sqrt(k) * 0.8, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, g = W.ground(X, Z, y === undefined ? undefined : y + 1.2, 0.8); a1.set(X, g.raw + 0.02, Z); if (W.free(a1, HALF) && !G.cars.some((c) => Math.abs(c.pos.y - a1.y) < 3 && Math.hypot(c.pos.x - X, c.pos.z - Z) < c.D.len / 2 + 0.6) && (y === undefined || Math.abs(a1.y - y) < 3)) { p.pos.copy(a1); break; } if (k === 59) p.pos.set(x, W.heightAt(x, z) + 0.1, z); } p.vel.set(0, 0, 0); p.gnd = false; p.sm = 0; p.fall = 0; p.cinit = false; }
export { HALF as BODY };
