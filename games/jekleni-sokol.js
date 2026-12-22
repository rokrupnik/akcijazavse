/* ===========================================================
   JEKLENI SOKOL  (ideja: Simon)
   3D akcijska igra iz prve osebe: si vojak, zbiraš puške,
   vohuniš z daljnogledom, letiš z reaktivcem in se boriš proti
   vojski robotov. Pet misij + preživetje. Igra se z Xbox
   kontrolerjem, miško in tipkami ali na dotik.

   sokol/core.js     izris, vnos, zvok       sokol/world.js  svet in trki
   sokol/models.js   orožja, roboti, letala  sokol/fx.js     učinki
   sokol/ui.js       prikaz in meniji        sokol/missions.js  misije
   =========================================================== */
import { THREE, TAU, LITE, TOUCH, V, rnd, lerp, clamp, pick, damp, angDiff, tr, save, store, renderer, scene, camera, render, autoQuality, M, inp, pollInput, hit, held, lock, unlock, rumble, sfx, audio, setVol, engineSound, music, stepMusic, canvas, freeTree } from "./sokol/core.js";
import { World, hemi, sun } from "./sokol/world.js";
import * as FX from "./sokol/fx.js";
import * as MD from "./sokol/models.js";
import { WEAPONS, WORDER } from "./sokol/models.js";
import { H, Menu, key, controlsHTML, arsenalHTML, padLine } from "./sokol/ui.js";
import { MISSIONS } from "./sokol/missions.js";

const DIFF = [{ n: tr("Lahko", "Easy"), dmg: 0.45, acc: 1.7, see: 0.7, hp: 0.75 }, { n: tr("Normalno", "Normal"), dmg: 1, acc: 1, see: 1, hp: 1 }, { n: tr("Težko", "Hard"), dmg: 1.6, acc: 0.65, see: 1.3, hp: 1.2 }];
const D = () => DIFF[save.diff];
const UP = V(0, 1, 0), v1 = V(0, 0, 0), v2 = V(0, 0, 0), v3 = V(0, 0, 0);
const fwd = (yaw, pitch = 0) => V(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
const yawTo = (a, b) => Math.atan2(a.x - b.x, a.z - b.z);

const P = { pos: V(0, 0, 0), vel: V(0, 0, 0), yaw: 0, pitch: 0, hp: 100, eye: 1.7, mag: {}, res: {}, w: "pistol", own: ["pistol"], nades: 3 };
const J = { pos: V(0, 0, 0), vel: V(0, 0, 0), yaw: 0, pitch: 0, roll: 0, spd: 80 };
export const G = { mode: "menu", P, J, ents: [], shots: [], picks: [], uses: [], photos: [], decor: [], after: [], W: null, L: null };
const dyn = new THREE.Group(); scene.add(dyn);

/* ===========================================================
   TARČE IN SOVRAŽNIKI
   =========================================================== */
const TY = {
  trooper: { hp: 70, sp: 3.4, dmg: 8, burst: 3, gap: 0.13, cd: 1.7, view: 48, near: 9, far: 24 },
  scout: { hp: 45, sp: 5.6, dmg: 6, burst: 4, gap: 0.09, cd: 1.3, view: 50, near: 5, far: 13 },
  sniper: { hp: 60, sp: 0, dmg: 30, burst: 1, gap: 0, cd: 3.4, view: 100, near: 0, far: 100, charge: 1.15, v: 150 },
  elite: { hp: 130, sp: 4.3, dmg: 10, burst: 5, gap: 0.1, cd: 1.5, view: 56, near: 8, far: 22 },
  heavy: { hp: 430, sp: 1.9, dmg: 7, burst: 16, gap: 0.07, cd: 2.4, view: 52, near: 7, far: 20 },
  drone: { hp: 42, sp: 6, dmg: 6, burst: 2, gap: 0.14, cd: 1.6, view: 55, near: 9, far: 18, fly: 1 },
  turret: { hp: 260, sp: 0, dmg: 8, burst: 6, gap: 0.12, cd: 1.8, view: 52, near: 0, far: 60 },
  tank: { hp: 1150, sp: 2.4, dmg: 42, burst: 1, gap: 0, cd: 3.4, view: 75, near: 16, far: 34, shell: 1 },
  giant: { hp: 2600, sp: 2.6, view: 200 },
  /* v zraku */
  adrone: { hp: 45, sp: 48, dmg: 5, air: 1, r: 4 }, fighter: { hp: 130, sp: 82, dmg: 7, air: 1, r: 4.6 }, ace: { hp: 800, sp: 100, dmg: 9, air: 1, r: 5 }, bomber: { hp: 900, sp: 42, dmg: 6, air: 1, r: 7 },
  aa: { hp: 170, dmg: 6, r: 4, gnd: 1 }, ship: { hp: 1000, dmg: 6, r: 8, gnd: 1 }, gen: { hp: 900, r: 7, gnd: 1 },
};
const COLS = { trooper: ["#59654a", "#30352c", "#9aa08b"], scout: ["#9c5a2c", "#2f2a26", "#d9a56a"], sniper: ["#8a8468", "#38352a"], elite: ["#2a2e38", "#c23a2a"], heavy: ["#6d7277", "#33373b", "#d8a52e"], drone: ["#3b4148", "#c23a2a"] };
G.enemy = (type, x, z, o = {}) => {
  const T = TY[type], W = G.W, rob = ["trooper", "scout", "sniper", "elite", "heavy"].includes(type);
  const m = rob ? MD.robot(type) : { drone: MD.drone, turret: MD.turret, tank: MD.tank, giant: MD.giant, adrone: MD.drone, fighter: () => MD.jet(true), ace: () => MD.jet(true), bomber: MD.bomber, aa: () => MD.turret(2.6), ship: MD.ship, gen: MD.generator }[type]();
  if (type === "adrone") m.scale.setScalar(5); if (type === "ace") m.scale.setScalar(1.4);
  const y = o.y ?? (T.air ? 120 : type === "ship" ? W.waterY - 0.2 : W.floor(x, W.H(x, z) + 0.6, z) + (T.fly ? 3.4 : 0));
  const hp = T.hp * (T.hp > 200 ? lerp(1, D().hp, 0.7) : D().hp) * (o.hpk || 1);
  const e = Object.assign({ enemy: true, type, T, m, rob, pos: V(x, y, z), home: V(x, y, z), yaw: o.face ?? rnd(0, TAU), hp, max: hp, alive: true, state: "patrol", det: 0, vis: 0, t: rnd(0, 9), cd: rnd(0.6, 1.6), burst: 0, wp: 0, strafe: pick([-1, 1]), st: 0, tick: rnd(0, 0.2), last: V(x, y, z), lost: 0, v: V(0, 0, 0), pitch: 0, roll: 0, wait: 0, flash: 0 }, o);
  e.face0 = e.yaw; m.position.copy(e.pos); m.rotation.y = e.yaw; dyn.add(m); G.ents.push(e);
  if (o.hunt) { e.state = "combat"; e.det = 1; e.last.copy(P.pos); }
  if (type === "giant") giantInit(e); return e;
};
/* neživa tarča: radar, sod … */
G.target = (m, x, z, o) => { const e = Object.assign({ m, pos: V(x, o.y ?? G.W.floor(x, G.W.H(x, z) + 0.6, z), z), alive: true, max: o.hp, type: "target" }, o); m.position.copy(e.pos); dyn.add(m); if (o.half) e.box = G.W.solid(x - o.half, e.pos.y, z - o.half, x + o.half, e.pos.y + (o.h || 2), z + o.half, { ent: e }); G.ents.push(e); return e; };
G.barrel = (x, z) => G.target(MD.barrel(), x, z, { hp: 20, half: 0.34, h: 1, onDead: (e) => { G.later(0.07, () => explode(e.pos.clone().setY(e.pos.y + 0.6), 5.5, 150, "x", 1.15)); } });
G.radar = (x, z, o = {}) => G.target(MD.radar(), x, z, Object.assign({ hp: 380, half: 1.2, h: 4, spin: 1, armor: 0.35, onDead: (e) => { FX.boom(e.pos.clone().setY(e.pos.y + 3), 2.4, { debris: ["#d5dbdf", "#7c8388", "#c23a2a"] }); } }, o));
G.later = (t, fn) => G.after.push({ t, fn });

const SP = Array.from({ length: 12 }, () => ({ x: 0, y: 0, z: 0, r: 0, m: 1, k: "" })); let ns = 0;
const sp = (x, y, z, r, m, k) => { const s = SP[ns++]; s.x = x; s.y = y; s.z = z; s.r = r; s.m = m; s.k = k; };
function spheres(e) {
  ns = 0; const p = e.pos, T = e.T;
  if (e.rob) { const s = e.m.userData.s; sp(p.x, p.y + 1.77 * s, p.z, 0.2 * s, 0, "head"); sp(p.x, p.y + 1.35 * s, p.z, 0.37 * s, 1); sp(p.x, p.y + 0.85 * s, p.z, 0.27 * s, 1); sp(p.x, p.y + 0.38 * s, p.z, 0.25 * s, 0.8); }
  else if (e.type === "drone") sp(p.x, p.y, p.z, 0.62, 1);
  else if (e.type === "turret") { sp(p.x, p.y + 1.45, p.z, 0.72, 1); sp(p.x, p.y + 0.5, p.z, 0.85, 0.6); }
  else if (e.type === "tank") { const f = fwd(e.yaw); for (const k of [-1.6, 0, 1.6]) sp(p.x + f.x * k, p.y + 0.95, p.z + f.z * k, 1.35, k < 0 ? 1.5 : 0.8); sp(p.x, p.y + 1.8, p.z, 1.05, 1); }
  else if (e.type === "giant") { const u = e.m.userData; u.guns.forEach((g, i) => { if (e.guns[i] > 0) { g.getWorldPosition(v3); sp(v3.x, v3.y, v3.z, 1.35, 1, "g" + i); } }); u.core.getWorldPosition(v3); sp(v3.x, v3.y, v3.z, e.open ? 1.35 : 1.3, e.open ? 1 : 0, "core"); sp(p.x, e.m.userData.body.position.y + p.y + 2, p.z, 2.3, 0, "body"); }
  else if (e.type === "ship") { const f = fwd(e.yaw); for (const k of [-14, -5, 5, 14]) sp(p.x + f.x * k, p.y + 4, p.z + f.z * k, 7.5, 1); }
  else if (e.type === "gen") { sp(p.x, p.y + 23, p.z, 6.5, 1); sp(p.x, p.y + 10, p.z, 7, 0.5); }
  else if (T) sp(p.x, p.y + (T.gnd ? 2.5 : 0), p.z, T.r, 1);
  else if (e.r) sp(p.x, p.y + (e.cy || 0), p.z, e.r, 1);
}
/* žarek proti svetu in tarčam; widen = pomoč pri merjenju v zraku */
function shootRay(o, d, max, pierce, widen = 0) {
  const w = G.W.ray(o, d, max, true), lim = w ? w.t : max, out = [];
  for (const e of G.ents) {
    if (!e.alive || (e.box && !e.r)) continue; spheres(e); let bt = 1e9, bm = null;
    for (let i = 0; i < ns; i++) { const s = SP[i], x = s.x - o.x, y = s.y - o.y, z = s.z - o.z, b = x * d.x + y * d.y + z * d.z; if (b < -s.r) continue; const r = s.r + b * widen, q = x * x + y * y + z * z - b * b; if (q > r * r) continue; const t = Math.max(0, b - Math.sqrt(r * r - q)); if (t < bt) { bt = t; bm = { m: s.m, k: s.k }; } }
    if (bm && bt < lim) out.push({ e, t: bt, m: bm.m, k: bm.k });
  }
  out.sort((a, b) => a.t - b.t); if (w && w.box && w.box.ent && w.box.ent.alive && (!out.length || pierce)) out.push({ e: w.box.ent, t: w.t, m: 1, k: "", wall: true });
  return { w, hits: pierce ? out : out.slice(0, 1) };
}
function hurtEnt(e, d, part = "", info = {}) {
  if (!e.alive) return; if (e.armor && !info.boom) d *= e.armor;
  if (e.type === "giant") return giantHurt(e, d, part, info);
  if (e.enemy && e.state !== "combat" && !e.T.air && !e.T.gnd) { d *= 1.6; alert(e, 1); }
  if (e.type === "tank" && !info.boom) d *= 0.45;
  e.hp -= d; e.flash = 0.07; if (e.hp <= 0) kill(e, part, info); else if (info.mine) H.hitmark(false);
}
function setFlash(e, on) { if (!!e.fl === on) return; e.fl = on; e.m.traverse((o) => { if (!o.isMesh || o.material === M.glow && !on) return; if (on) { if (!o.userData.mm) o.userData.mm = o.material; o.material = M.white; } else if (o.userData.mm) o.material = o.userData.mm; }); }
function kill(e, part, info = {}) {
  e.alive = false; setFlash(e, false); const c = e.pos.clone();
  if (info.mine) { H.hitmark(true); sfx("kill"); G.kills += e.enemy ? 1 : 0; rumble(0.3, 0.5, 90); }
  if (e.enemy) {
    c.y += e.rob ? 1.1 : e.T.fly || e.T.air ? 0 : 1.2; const big = { heavy: 1.2, tank: 2.8, turret: 1.4, fighter: 3.4, bomber: 6, ace: 5, ship: 7, gen: 8, aa: 3, adrone: 2.4 }[e.type];
    if (info.silent) { FX.sparks(c, 24, null, "#7fd8ff", 4); FX.debris(c, 9, COLS[e.type] || ["#555"], 3); sfx("clang", c); }
    else if (big) { FX.boom(c, big, { debris: COLS[e.type] || ["#5b646c", "#2a2e32", "#a82a1e"] }); if (big > 5) for (let i = 1; i < 5; i++) G.later(i * 0.22, () => FX.boom(c.clone().add(V(rnd(-8, 8), rnd(-2, 6), rnd(-8, 8))), rnd(2, 4))); }
    else { FX.debris(c, 13, COLS[e.type] || ["#555", "#222"], 5.5); FX.sparks(c, 26, null, "#ffc860", 7); FX.puff(c, "#444", 1.4, 1.4, 1, 0.7); FX.ember(c, "#ffb050", 1.6, 0.18); FX.flash(c, "#ffa050", 40, 0.2); sfx("boom", c, 0.35); }
    if ((e.rob || e.T.fly) && Math.random() < (e.type === "heavy" ? 1 : 0.42) && !G.L.air) G.pickup(Math.random() < 0.3 ? "med" : "ammo", c.x, c.z, { temp: 1 });
  }
  if (e.box) G.W.removeSolid(e.box); if (e.onDead) e.onDead(e); dyn.remove(e.m);
}
function explode(p, r, dmg, from, vis) {
  FX.boom(p, vis || r / 5); G.noise(p, 55);
  for (const e of G.ents.slice()) { if (!e.alive) continue; spheres(e); let best = 1e9, bk = ""; for (let i = 0; i < ns; i++) { const d = Math.hypot(SP[i].x - p.x, SP[i].y - p.y, SP[i].z - p.z) - SP[i].r; if (d < best && (e.type !== "giant" || SP[i].m)) { best = d; bk = SP[i].k; } } if (e.box && !e.r) best = Math.max(0, Math.hypot(e.pos.x - p.x, e.pos.y + (e.h || 1) * 0.4 - p.y, e.pos.z - p.z) - (e.half || 0.5)); if (best < r && (from !== "e" || !e.enemy)) hurtEnt(e, dmg * (1 - 0.65 * Math.max(0, best) / r), bk === "head" ? "" : bk, { boom: true, mine: from === "p" }); }
  if (!G.L.air) { const d = Math.max(0, Math.hypot(P.pos.x - p.x, P.pos.y + 0.9 - p.y, P.pos.z - p.z) - 0.5); if (d < r) { hurtP(dmg * (1 - d / r) * (from === "e" ? 1 : 0.3), p, from === "e"); v1.copy(P.pos).setY(P.pos.y + 1).sub(p).normalize(); P.vel.addScaledVector(v1, 5 * (1 - d / r)); } }
}
/* hrup: bližnji roboti pridejo pogledat */
G.noise = (p, r) => { if (G.L.air) return; for (const e of G.ents) if (e.alive && e.enemy && e.state !== "combat" && e.pos.distanceTo(p) < r) { e.det = Math.max(e.det, 0.55); e.last.copy(p).add(V(rnd(-3, 3), 0, rnd(-3, 3))); if (e.state !== "search") { e.state = "search"; e.lost = 0; e.wait = rnd(0.2, 0.8); sfx("huh", e.pos); } } };
function alert(e, share) { if (e.state === "combat") return; e.state = "combat"; e.det = 1; e.lost = 0; e.last.copy(P.pos); e.cd = Math.max(e.cd, rnd(0.35, 0.9)); e.seenT = 0; if (share) sfx("spot", e.pos, 0.8); if (share && !G.L.stealth) for (const q of G.ents) if (q.alive && q.enemy && q !== e && q.state !== "combat" && q.pos.distanceTo(e.pos) < 24) { q.state = "combat"; q.det = 1; q.lost = 0; q.last.copy(P.pos); q.cd = rnd(0.8, 2); } }
G.alarm = (on = true) => { if (on && !G.alarmT) { sfx("siren"); H.msg(tr("ALARM!", "ALARM!"), tr("Skrij se, da te nehajo iskati", "Hide until they stop searching"), 2.4); if (G.L.onAlarm) G.L.onAlarm(G); } G.alarmT = on ? 24 : 0; G.spotted = true; };

function canSee(e) {
  const T = e.T, ey = v1.set(e.pos.x, e.pos.y + (e.rob ? 1.7 * e.m.userData.s : T.fly ? 0 : 1.6), e.pos.z), d = e.pos.distanceTo(P.pos); let R = T.view * lerp(1, D().see, 0.6);
  if (e.state !== "combat") { if (G.L.night) R *= G.W.nearLamp && G.W.nearLamp > 0 ? 0.62 : 0.42; if (P.crouch) R *= 0.6; if (d < 2.2) R = 99; }
  if (d > R) return 0; const a = Math.abs(angDiff(e.yaw, yawTo(e.pos, P.pos))); if (e.state === "patrol" && a > 1.05 && d > 2.2) return 0; if (e.state !== "patrol" && a > 2 && d > 6) return 0;
  const ey2 = ey.clone(); if (!G.W.los(ey2, v2.set(P.pos.x, P.pos.y + P.eye - 0.05, P.pos.z)) && !G.W.los(ey2, v2.set(P.pos.x, P.pos.y + P.eye * 0.55, P.pos.z))) return 0; return clamp(1.25 - d / R, 0.15, 1);
}
function shoot(e, from, dir, o = {}) { G.shots.push(Object.assign({ p: from.clone(), v: dir.clone().multiplyScalar(o.sp || 58), life: 3, dmg: e.T.dmg, from: "e", src: e.pos.clone(), col: "#ff5a30", len: 1.3, w: 0.07 }, o)); }
function aimDir(from, err) { const mv = Math.hypot(P.vel.x, P.vel.z) * 0.006; err = (err + mv) * D().acc; return v2.set(P.pos.x, P.pos.y + P.eye * 0.72, P.pos.z).sub(from).normalize().add(v3.set(rnd(-err, err), rnd(-err, err) * 0.7, rnd(-err, err))).normalize(); }

function stepEnemy(e, dt) {
  const T = e.T, W = G.W; e.t += dt; if (e.flash > 0) { e.flash -= dt; setFlash(e, e.flash > 0); }
  if (e.type === "giant") return stepGiant(e, dt); if (T.air) return stepAir(e, dt); if (T.gnd) return stepGround(e, dt);
  e.tick -= dt; if (e.tick <= 0) { e.tick = 0.14 + rnd(0, 0.06); e.vis = G.dead ? 0 : canSee(e); }
  const d = e.pos.distanceTo(P.pos); let mx = 0, mz = 0, spd = 0, look = null;
  if (e.state !== "combat") {
    if (e.vis) { e.det += dt * e.vis * D().see * (G.L.night ? 0.85 : 1.8) * (d < 8 ? 2.2 : 1); e.last.copy(P.pos); look = P.pos; if (e.det > 0.45 && e.state === "patrol") { e.state = "search"; e.wait = 0.7; e.lost = 0; sfx("huh", e.pos); } if (e.det >= 1) alert(e, 1); } else e.det = Math.max(0, e.det - dt * 0.09);
    if (e.state === "patrol") { const path = e.path; if (e.wait > 0) { e.wait -= dt; } else if (path && T.sp) { const q = path[e.wp]; if (Math.hypot(q[0] - e.pos.x, q[1] - e.pos.z) < 0.8) { e.wp = (e.wp + 1) % path.length; e.wait = rnd(0.8, 2.6); } else { mx = q[0] - e.pos.x; mz = q[1] - e.pos.z; spd = Math.min(1.7, T.sp * 0.5); } } else if (!path) look = v1.copy(e.pos).add(fwd(e.face0 + Math.sin(e.t * 0.45) * 0.8)); }
    else { e.wait -= dt; e.lost += dt; const l = Math.hypot(e.last.x - e.pos.x, e.last.z - e.pos.z); if (!look) look = e.last; if (e.wait <= 0 && l > 2 && T.sp && !e.vis) { mx = e.last.x - e.pos.x; mz = e.last.z - e.pos.z; spd = T.sp * 0.62; } else if (l <= 2) look = v1.copy(e.pos).add(fwd(e.t * 0.9)); if (e.lost > 13) { e.state = "patrol"; e.det = 0; } }
  } else {
    if (e.vis) { e.last.copy(P.pos); e.lost = 0; e.seenT = (e.seenT || 0) + dt; if (G.L.stealth && e.seenT > 1.3) { if (!G.alarmT) G.alarm(); else G.alarmT = 24; } } else e.lost += dt;
    look = e.last; e.st -= dt; if (e.st <= 0) { e.st = rnd(0.8, 2.3); e.strafe = pick([-1, 1, e.type === "sniper" ? 0 : 1, 0]); }
    if (T.sp) { const dx = e.last.x - e.pos.x, dz = e.last.z - e.pos.z, l = Math.hypot(dx, dz) || 1, f = e.vis ? (l > T.far ? 1 : l < T.near ? -0.8 : 0.12) : l > 1.5 ? 1 : 0; mx = dx / l * f - dz / l * e.strafe * (e.vis ? 0.8 : 0.15); mz = dz / l * f + dx / l * e.strafe * (e.vis ? 0.8 : 0.15); spd = T.sp * (e.burst > 0 && !T.fly ? 0.35 : 1) * Math.min(1, Math.hypot(mx, mz)); }
    if (e.lost > (G.L.hunt ? 1e9 : 11)) { e.state = "search"; e.lost = 4; e.det = 0.6; }
    /* streljanje */
    e.cd -= dt; const ready = Math.abs(angDiff(e.yaw, yawTo(e.pos, P.pos))) < 0.35;
    if (T.charge) { if (e.vis && ready && e.cd <= 0) { e.ch = (e.ch || 0) + dt; muz(e, v1); const a = v1.clone(), b = v2.set(P.pos.x, P.pos.y + P.eye * 0.75, P.pos.z).clone(), dd = b.sub(a), l = dd.length(); FX.line(a, dd.divideScalar(l), l, 0.018, "#ff2040", 0.5 + e.ch * 2.5); if (e.ch > T.charge) { e.ch = 0; e.cd = T.cd; shoot(e, a, aimDir(a, 0.007), { sp: T.v, dmg: T.dmg, len: 5, w: 0.09, col: "#ff3060" }); sfx("sniper", e.pos, 0.8); } } else e.ch = Math.max(0, (e.ch || 0) - dt * 2); }
    else if (e.burst > 0) { e.bt -= dt; if (e.bt <= 0) { e.bt = T.gap; e.burst--; muz(e, v1); const a = v1.clone(), dir = aimDir(a, e.type === "heavy" ? 0.05 : 0.028).clone(); if (T.shell) { shoot(e, a, dir, { sp: 42, splash: 5, dmg: T.dmg, len: 1.6, w: 0.22, col: "#ffb040", smoke: 1 }); sfx("cannon", a); FX.dust(a, 10, dir, "#999", 1.6); FX.flash(a, "#ffb060", 90, 0.15); } else { shoot(e, a, dir); sfx("bolt", a, 0.8); FX.ember(a, "#ff7a40", 0.45, 0.07); } if (e.m.userData) e.m.userData.kick = -0.09; } }
    else if (e.vis && ready && e.cd <= 0) { e.burst = T.burst; e.bt = 0; e.cd = T.cd * rnd(0.8, 1.35) + T.burst * T.gap; }
  }
  /* premik */
  const l = Math.hypot(mx, mz); if (l > 0.01 && spd > 0) { mx /= l; mz /= l; if (e.av > 0) { e.av -= dt; const s = e.avs, a = mx; mx = -mz * s * 0.9 + mx * 0.2; mz = a * s * 0.9 + mz * 0.2; } if (T.fly) { e.pos.x += mx * spd * dt; e.pos.z += mz * spd * dt; } else if (W.move(e.pos, mx * spd * dt, mz * spd * dt, e.type === "tank" ? 1.7 : 0.4, 1.7) && !(e.av > 0)) { e.av = rnd(0.5, 1.2); e.avs = pick([-1, 1]); } }
  if (e.rob && spd > 0) for (const q of G.ents) if (q !== e && q.alive && q.rob) { const ax = e.pos.x - q.pos.x, az = e.pos.z - q.pos.z, a = Math.hypot(ax, az); if (a < 0.9 && a > 0.01) W.move(e.pos, ax / a * dt * 2, az / a * dt * 2, 0.4, 1.7); }
  const ty = look ? yawTo(e.pos, look) : l > 0.01 ? Math.atan2(-mx, -mz) : e.yaw, turn = e.state === "combat" ? 6 : 3;
  if (e.type === "tank") { const u = e.m.userData; if (l > 0.01) e.yaw += clamp(angDiff(e.yaw, Math.atan2(-mx, -mz)), -0.8 * dt, 0.8 * dt); e.ty = (e.ty ?? e.yaw) + clamp(angDiff(e.ty ?? e.yaw, ty), -1.3 * dt, 1.3 * dt); u.head.rotation.y = e.ty - e.yaw; const f = fwd(e.yaw), a = W.H(e.pos.x + f.x * 2, e.pos.z + f.z * 2), b = W.H(e.pos.x - f.x * 2, e.pos.z - f.z * 2); e.pos.y = (a + b) / 2; e.m.rotation.set(Math.atan2(a - b, 4), e.yaw, 0, "YXZ"); if (e.hp < e.max * 0.5 && Math.random() < dt * 9) FX.puff(v1.copy(e.pos).setY(e.pos.y + 2.2), "#333", 1.4, 1.8, 1.8, 0.7); const save0 = e.yaw; e.yawT = save0; }
  else if (e.type === "turret") { e.yaw += clamp(angDiff(e.yaw, ty), -2.2 * dt, 2.2 * dt); e.m.rotation.y = 0; e.m.userData.head.rotation.y = e.yaw; }
  else { e.yaw += clamp(angDiff(e.yaw, ty), -turn * dt, turn * dt); e.m.rotation.y = e.yaw; }
  if (T.fly) { const g = Math.max(W.H(e.pos.x, e.pos.z), W.floor(e.pos.x, 99, e.pos.z)) + (e.state === "combat" ? 4 : 3.2) + Math.sin(e.t * 1.7) * 0.5; e.pos.y = damp(e.pos.y, g, 2.2, dt); e.m.userData.rot.forEach((r, i) => (r.rotation.y += dt * 40 * (i % 2 ? 1 : -1))); e.m.rotation.x = -spd * 0.03; }
  else if (e.type !== "tank" && !e.fix) { const g = W.floor(e.pos.x, e.pos.y, e.pos.z); e.pos.y = g < e.pos.y - 0.4 ? Math.max(g, e.pos.y - 9 * dt) : damp(e.pos.y, g, 14, dt); }
  e.m.position.copy(e.pos); if (e.rob) { e.aim = damp(e.aim || 0, e.state === "patrol" ? 0 : 1, 6, dt); e.sp = damp(e.sp || 0, l > 0.01 ? spd : 0, 8, dt); e.ph = (e.ph || 0) + e.sp * dt * 2.3 / e.m.userData.s; MD.animRobot(e.m, e.ph, e.sp, e.aim); }
}
function muz(e, out) { const u = e.m.userData; out.copy(u.muz).applyAxisAngle(UP, e.type === "tank" ? e.ty ?? e.yaw : e.yaw).add(e.pos); return out; }

/* ===========================================================
   JEKLENI VELIKAN
   =========================================================== */
function giantInit(e) { const k = lerp(1, D().hp, 0.8); e.guns = [520 * k, 520 * k]; e.core = e.coreMax = 1300 * k; e.gm = 520 * k; e.open = false; e.at = 3; e.mode = ""; e.waves = []; e.state = "combat"; }
function giantHurt(e, d, part, info) {
  if (!e.alive) return; const i = part === "g0" ? 0 : part === "g1" ? 1 : -1;
  if (i >= 0 && e.guns[i] > 0) { e.guns[i] -= d; if (info.mine) H.hitmark(false); e.gf = [i, 0.07]; if (e.guns[i] <= 0) { const g = e.m.userData.guns[i]; g.getWorldPosition(v3); FX.boom(v3.clone(), 3, { debris: ["#6a737a", "#b23527", "#23282c"] }); g.visible = false; sfx("roar", e.pos, 1.5); H.hitmark(true); if (e.guns[0] <= 0 && e.guns[1] <= 0) { e.open = true; e.m.userData.shield.visible = false; H.msg(tr("Ščit je padel!", "The shield is down!"), tr("Streljaj v modro srce na prsih", "Shoot the blue heart on its chest")); e.at = 2.5; } else H.radio(tr("Poveljnik", "Commander"), tr("Odlično! Zdaj še drugi top!", "Excellent! Now the other cannon!")); } }
  else if (part === "core" && e.open) { e.core -= d; if (info.mine) H.hitmark(false); e.flash = 0.05; if (e.core <= 0) { e.alive = false; G.kills++; H.hitmark(true); sfx("roar", e.pos, 2); const c = e.pos.clone(); for (let k = 0; k < 12; k++) G.later(k * 0.22, () => FX.boom(c.clone().add(V(rnd(-4, 4), rnd(1, 11), rnd(-4, 4))), rnd(1.2, 2.6), { debris: ["#7d868d", "#b23527", "#4d545b"] })); G.later(2.7, () => { FX.boom(c.clone().setY(c.y + 6), 7, { debris: ["#7d868d", "#b23527", "#4d545b"] }); dyn.remove(e.m); e.gone = true; }); } }
  else if (info.mine && !info.boom) sfx("clang", e.pos);
}
function stepGiant(e, dt) {
  const u = e.m.userData, W = G.W, d = Math.hypot(P.pos.x - e.pos.x, P.pos.z - e.pos.z), rage = e.open ? 1.35 : 1; if (e.gf) { const g = u.guns[e.gf[0]]; e.gf[1] -= dt; const on = e.gf[1] > 0; g.scale.setScalar(on ? 1.06 : 1); if (!on) e.gf = null; }
  const ty = yawTo(e.pos, P.pos); e.yaw += clamp(angDiff(e.yaw, ty), -0.75 * rage * dt, 0.75 * rage * dt); let walk = 0;
  if (e.mode !== "stomp" && d > 20) { const f = fwd(e.yaw), n = v1.copy(e.pos).addScaledVector(f, e.T.sp * rage * dt); if (Math.hypot(n.x - e.home.x, n.z - e.home.z) < 26) { e.pos.x = n.x; e.pos.z = n.z; walk = 1; } }
  e.ph = (e.ph || 0) + walk * dt * 1.9 * rage; const a = Math.sin(e.ph) * 0.42 * walk; const s0 = Math.sign(Math.sin(e.ph)); if (walk && s0 !== e.s0) { e.s0 = s0; sfx("stomp", e.pos, 0.9); FX.shakeAt(e.pos, 0.5); }
  u.legs[0].th.rotation.x = a - 0.12; u.legs[1].th.rotation.x = -a - 0.12; u.legs[0].sh.rotation.x = 0.24 + Math.max(0, a) * 0.5; u.legs[1].sh.rotation.x = 0.24 + Math.max(0, -a) * 0.5;
  e.pos.y = W.H(e.pos.x, e.pos.z); u.body.position.y = 6 + Math.abs(Math.sin(e.ph)) * 0.25 * walk + Math.sin(e.t * 1.2) * 0.08 + (e.lift || 0); const pt = Math.atan2(P.pos.y + 1.2 - (e.pos.y + 8.2), d); u.guns.forEach((g) => (g.rotation.x = damp(g.rotation.x, pt, 3, dt))); u.head.rotation.x = pt * 0.6; u.core.scale.setScalar(1 + Math.sin(e.t * 6) * 0.05);
  e.m.position.copy(e.pos); e.m.rotation.y = e.yaw; if (e.open && Math.random() < dt * 14) FX.puff(v1.set(e.pos.x + rnd(-3, 3), e.pos.y + 9, e.pos.z + rnd(-2, 2)), "#333", 2, 2, 2, 0.6);
  e.at -= dt; e.mt = (e.mt || 0) + dt;
  if (!e.mode && e.at <= 0) { e.mt = 0; e.n = 0; e.mode = d < 13 ? "stomp" : pick(e.open ? ["rain", "stomp", "burst", "rain", "drones"] : ["sweep", "sweep", "rain", "stomp"]); if (e.mode === "drones" && G.ents.filter((q) => q.alive && q.type === "drone").length > 3) e.mode = "burst"; if (e.mode === "stomp") sfx("warn"); }
  if (e.mode === "sweep" || e.mode === "burst") { const N = e.mode === "sweep" ? 22 : 30; if (e.mt > 0.6 + e.n * 0.11) { const live = u.guns.filter((_, i) => e.guns[i] > 0), g = live[e.n % Math.max(1, live.length)]; if (g) v1.set(0, -0.1, -3.4).applyMatrix4(g.matrixWorld); else u.core.getWorldPosition(v1); const a0 = v1.clone(); shoot(e, a0, aimDir(a0, 0.045).clone(), { sp: 46, dmg: 8, len: 2.2, w: 0.16, col: g ? "#ffb030" : "#40d0ff" }); sfx("bolt", a0, 1.3); FX.ember(a0, "#ffb050", 1, 0.08); e.n++; } if (e.n >= N) { e.mode = ""; e.at = rnd(1.6, 2.6) / rage; } }
  else if (e.mode === "rain") { const N = e.open ? 9 : 6; if (e.mt > e.n * 0.22 && e.n < N) { const t = V(P.pos.x + P.vel.x * 0.8 + rnd(-1, 1) * e.n * 1.3, 0, P.pos.z + P.vel.z * 0.8 + rnd(-1, 1) * e.n * 1.3); t.y = W.H(t.x, t.z); const from = V(e.pos.x + rnd(-2, 2), e.pos.y + 10, e.pos.z + 1.5); sfx("rocket", from, 0.7); FX.puff(from, "#bbb", 2, 1.2, 3, 0.7); G.rain.push({ from, to: t, t: 0, dur: 1.75 }); e.n++; } if (e.n >= N && e.mt > N * 0.22 + 1.2) { e.mode = ""; e.at = rnd(1.4, 2.4) / rage; } }
  else if (e.mode === "stomp") { e.lift = e.mt < 0.9 ? damp(e.lift || 0, 2.2, 5, dt) : 0; if (e.mt > 0.9 && !e.n) { e.n = 1; sfx("stomp", e.pos, 2); FX.shakeAt(e.pos, 1.6); FX.dust(v1.copy(e.pos), 30, UP, "#b89a70", 3); e.waves.push({ p: e.pos.clone(), r: 2 }); if (e.open) G.later(0.55, () => e.alive && e.waves.push({ p: e.pos.clone(), r: 2 })); } if (e.mt > 1.7) { e.mode = ""; e.at = rnd(1.4, 2.4) / rage; } }
  else if (e.mode === "drones") { for (let i = 0; i < 3; i++) G.enemy("drone", e.pos.x + rnd(-6, 6), e.pos.z + rnd(-6, 6), { y: e.pos.y + 9, hunt: 1 }); sfx("warn"); e.mode = ""; e.at = 2.5; }
  /* udarni val: preskoči ga! */
  for (let i = e.waves.length - 1; i >= 0; i--) { const w = e.waves[i]; w.r += 15 * dt; for (let k = 0; k < (LITE ? 14 : 30); k++) { const q = rnd(0, TAU), x = w.p.x + Math.cos(q) * w.r, z = w.p.z + Math.sin(q) * w.r; FX.ember(v1.set(x, W.H(x, z) + 0.25, z), "#ff9a30", 1.1, 0.22); } const dd = Math.hypot(P.pos.x - w.p.x, P.pos.z - w.p.z); if (!w.hit && Math.abs(dd - w.r) < 0.8) { w.hit = true; if (P.pos.y < W.H(P.pos.x, P.pos.z) + 0.45) { hurtP(28, w.p, true); P.vel.y = 5; } } if (w.r > 46) e.waves.splice(i, 1); }
}
function stepRain(dt) { for (let i = G.rain.length - 1; i >= 0; i--) { const r = G.rain[i]; r.t += dt; const k = r.t / r.dur, p = v1.lerpVectors(r.from, r.to, k); p.y += Math.sin(k * Math.PI) * 16; if (r.old) { v2.copy(p).sub(r.old); const l = v2.length() || 1; FX.line(p.clone(), v2.clone().divideScalar(-l), 1.8, 0.28, "#ffb060", 2.5); if (!LITE || Math.random() < 0.4) FX.puff(p, "#999", 0.8, 0.7, 0.2, 0.4); } r.old = p.clone(); if (Math.floor(r.t * 7) !== r.b) { r.b = Math.floor(r.t * 7); FX.ring(r.to, 2 + k * 1.2, "#ff3a20", 0.22); } if (k >= 1) { G.rain.splice(i, 1); explode(r.to.clone().setY(r.to.y + 0.4), 4.6, 38, "e", 1.1); } } }

/* ===========================================================
   ZRAČNI BOJ
   =========================================================== */
function stepAir(e, dt) {
  const T = e.T, W = G.W, to = v1.copy(J.pos).sub(e.pos), d = to.length();
  if (e.type === "bomber") { const a = e.course ?? 0; e.yaw += clamp(angDiff(e.yaw, a), -0.2 * dt, 0.2 * dt); if (Math.hypot(e.pos.x, e.pos.z) > 1100) e.course = yawTo(e.pos, v2.set(0, 0, 0)); e.pitch = 0; e.roll = 0; }
  else {
    e.st -= dt; if (e.st <= 0 || !e.goal) { e.mode = e.mode === "att" || d < 90 ? "pass" : "att"; e.st = e.mode === "att" ? rnd(6, 11) : rnd(2.2, 4); e.goal = V(J.pos.x + rnd(-1, 1) * 380, clamp(J.pos.y + rnd(-60, 120), 90, 420), J.pos.z + rnd(-1, 1) * 380); }
    const goal = e.mode === "att" ? v2.copy(J.pos).addScaledVector(J.vel, clamp(d / 260, 0, 1.2)) : v2.copy(e.goal); if (d < 45 && e.mode === "att") { e.mode = "pass"; e.st = 3; }
    const g = W.H(e.pos.x, e.pos.z) + 45; if (e.pos.y < g) goal.y = g + 90; goal.sub(e.pos); const wy = Math.atan2(-goal.x, -goal.z), wp = Math.atan2(goal.y, Math.hypot(goal.x, goal.z)), tr0 = e.type === "ace" ? 1.05 : e.type === "adrone" ? 0.9 : 0.72, dy = clamp(angDiff(e.yaw, wy), -tr0, tr0); e.yaw += dy * dt; e.pitch += clamp(wp - e.pitch, -0.7 * dt, 0.7 * dt); e.roll = damp(e.roll, dy * 1.3, 3, dt);
  }
  const f = fwd(e.yaw, e.pitch); e.v.copy(f).multiplyScalar(T.sp); e.pos.addScaledVector(e.v, dt); e.m.position.copy(e.pos); e.m.rotation.set(e.pitch, e.yaw, e.roll, "YXZ"); if (e.m.userData.rot) e.m.userData.rot.forEach((r) => (r.rotation.y += dt * 40));
  e.cd -= dt; if (d < 520 && e.cd <= 0 && !G.dead) { to.divideScalar(d); if (e.type === "bomber" || to.dot(f) > 0.965) { if (!(e.burst > 0)) e.burst = e.type === "ace" ? 9 : e.type === "bomber" ? 4 : 5; const lead = v2.copy(J.pos).addScaledVector(J.vel, d / 330).sub(e.pos).normalize(), er = 0.02 * D().acc; lead.add(v3.set(rnd(-er, er), rnd(-er, er), rnd(-er, er))).normalize(); shoot(e, e.pos.clone().addScaledVector(lead, 9), lead, { sp: 330, len: 9, w: 0.5, life: 2.2, r: 4 }); if (d < 350) sfx("bolt", e.pos, 6); e.burst--; e.cd = e.burst > 0 ? 0.13 : rnd(1.6, 2.8); } else e.cd = 0.1; }
  if (e.hp < e.max * 0.5 && Math.random() < dt * 25) FX.puff(e.pos, "#3a3a3a", 4, 1.6, 0.5, 0.7);
}
function stepGround(e, dt) {
  const T = e.T, to = v1.copy(J.pos).sub(e.pos), d = to.length(); if (e.type === "ship") { const f = fwd(e.yaw); e.pos.addScaledVector(f, 6 * dt); e.yaw += 0.02 * dt; e.m.rotation.y = e.yaw; } if (e.type === "gen") { e.m.userData.head.rotation.y += dt * 0.8; e.m.userData.head.position.y = 23 + Math.sin(e.t) * 0.6; e.m.position.copy(e.pos); return; }
  if (e.type === "aa") { const y = yawTo(e.pos, J.pos); e.m.userData.head.rotation.y = y; e.m.userData.head.rotation.x = clamp(Math.atan2(to.y, Math.hypot(to.x, to.z)), -0.1, 1.2); e.m.rotation.y = 0; }
  e.m.position.copy(e.pos); e.cd -= dt; if (d < 620 && e.cd <= 0 && !G.dead) { if (!(e.burst > 0)) e.burst = 5; const from = v2.copy(e.pos).setY(e.pos.y + (e.type === "ship" ? 9 : 5)).clone(), lead = v3.copy(J.pos).addScaledVector(J.vel, d / 280).sub(from).normalize().clone(), er = 0.035 * D().acc; lead.x += rnd(-er, er); lead.y += rnd(-er, er); lead.z += rnd(-er, er); lead.normalize(); if (!G.W.ray(from, lead, Math.min(d, 300), true)) shoot(e, from, lead, { sp: 280, len: 8, w: 0.5, life: 2.6, r: 4 }); e.burst--; e.cd = e.burst > 0 ? 0.16 : rnd(1.8, 3.2); }
}
function stepJet(dt) {
  const dead = G.dead; J.mx = clamp((J.mx || 0) * Math.exp(-1.6 * dt) + (inp.dx || 0), -1, 1); J.my = clamp((J.my || 0) * Math.exp(-1.6 * dt) + (inp.dy || 0), -1, 1);
  let sx = clamp(inp.mx + inp.sx + J.mx, -1, 1), sy = clamp(inp.my - inp.sy - J.my, -1, 1); if (save.inv) sy = -sy; if (dead) sx = sy = 0;
  const g = G.W.H(J.pos.x, J.pos.z), alt = J.pos.y - Math.max(g, G.W.waterY ?? -99), r = Math.hypot(J.pos.x, J.pos.z), lim = G.L.radius || 1150;
  J.bo = held("sprint") || held("melee"); const br = held("crouch") || held("aim") && inp.dev !== "kb"; J.spd = damp(J.spd, J.bo ? 145 : br ? 48 : 88, 1.4, dt);
  if (r > lim) { const y = yawTo(J.pos, v1.set(0, 0, 0)); if (Math.abs(angDiff(J.yaw, y)) > 0.5) sx = -Math.sign(angDiff(J.yaw, y)); if (!G.bw || G.t - G.bw > 5) { G.bw = G.t; H.msg(tr("Nazaj na bojišče!", "Back to the battle!"), "", 1.6); } }
  if (alt < 16 && J.pitch < 0.1) { sy = 1; J.pitch += dt * 1.8; if (!G.gw || G.t - G.gw > 2) { G.gw = G.t; sfx("warn"); H.msg(tr("DVIGNI!", "PULL UP!"), "", 0.9); } } if (J.pos.y > 480 && J.pitch > 0) J.pitch = damp(J.pitch, -0.05, 2, dt);
  J.ys = damp(J.ys || 0, sx * 1.05, 4, dt); J.ps = damp(J.ps || 0, sy * 0.95, 4, dt); J.yaw -= J.ys * dt; J.pitch = clamp(J.pitch + J.ps * dt, -1.15, 1.15); if (!sy) J.pitch = damp(J.pitch, 0, 0.35, dt); J.roll = damp(J.roll, -J.ys * 1.05, 5, dt);
  const f = fwd(J.yaw, J.pitch); J.vel.copy(f).multiplyScalar(J.spd); J.pos.addScaledVector(J.vel, dt); const fl = Math.max(G.W.H(J.pos.x, J.pos.z), G.W.waterY ?? -99) + 3.5; if (J.pos.y < fl) { J.pos.y = fl + 2; J.pitch = 0.5; hurtP(22, null, true); FX.sparks(J.pos, 30, UP, "#ffc860", 20); FX.shakeAt(J.pos, 1); }
  J.m.position.copy(J.pos); J.m.rotation.set(J.pitch, J.yaw, J.roll, "YXZ"); J.m.updateMatrixWorld(); P.pos.copy(J.pos); P.vel.copy(J.vel); P.yaw = J.yaw;
  if (!dead) for (const x of J.m.userData.ex) FX.ember(v1.copy(x).applyMatrix4(J.m.matrixWorld), J.bo ? "#ffb060" : "#60b0ff", J.bo ? 1.5 : 1, 0.05 + (J.bo ? 0.06 : 0));
  engineSound(!dead, (J.spd - 45) / 100);
  /* top: ravno naprej, z mehko pomočjo */
  J.gc = (J.gc || 0) - dt; const aim = v2.copy(f).clone(), from = v3.copy(J.pos).addScaledVector(f, 7).clone(); const tg = nearestAir(f, [0.05, 0.1, 0.16][+save.assist], 900); J.lead = tg;
  if (held("fire") && J.gc <= 0 && !dead) { J.gc = 0.07; let dir = aim; if (tg) dir = tg.pos.clone(), dir.y += tg.T.gnd ? tg.type === "gen" ? 22 : 3 : 0, dir.sub(from).normalize(); const R = shootRay(from, dir, 1000, false, 0.004), h = R.hits[0], end = from.clone().addScaledVector(dir, h ? h.t : R.w ? R.w.t : 900); G.fired++; if (h) { G.hit++; hurtEnt(h.e, 17 * (h.m || 1), h.k, { mine: true }); sfx("hitm"); FX.sparks(end, 7, null, "#ffc860", 24); FX.ember(end, "#ffb050", 4, 0.12); } else if (R.w) FX.dust(end, 3, UP, "#b8a888", 6); J.side = -(J.side || 1); const a = v1.set(J.side * 1.5, -0.3, -3).applyMatrix4(J.m.matrixWorld).clone(); FX.tracer(a, end, "#ffd890", 0.22); sfx("smg", null, 0.45); rumble(0.12, 0.3, 60); }
  /* rakete z zaklepom */
  J.mis = Math.min(6, (J.mis ?? 6) + dt / 3.2); const cand = nearestAir(f, 0.24, 950); if (cand !== J.cand) { J.cand = cand; J.lk = 0; } if (cand) { const o = J.lk; J.lk += dt; if (o < 0.75 && J.lk >= 0.75) sfx("locked"); else if (J.lk < 0.75 && Math.floor(o * 7) !== Math.floor(J.lk * 7)) sfx("lock"); }
  if ((hit("jump") || hit("nade") || hit("use") || (inp.dev === "kb" && hit("aim"))) && !dead) { if (J.mis >= 1) { J.mis--; const t = J.lk >= 0.75 ? J.cand : null; J.ms = -(J.ms || 1); const a = v1.set(J.ms * 2.6, -0.6, 0).applyMatrix4(J.m.matrixWorld).clone(); G.shots.push({ p: a, v: f.clone().multiplyScalar(J.spd + 40), life: 6, dmg: 210, from: "p", splash: 14, col: "#ffc070", len: 3, w: 0.4, tgt: t, misl: 1, smoke: 1, big: 1 }); sfx("rocket"); rumble(0.6, 0.4, 200); } else sfx("dry"); }
}
function nearestAir(f, ang, max) { let b = null, bs = 1e9; for (const e of G.ents) { if (!e.alive || !e.enemy) continue; v1.copy(e.pos).sub(J.pos); if (e.T.gnd) v1.y += e.type === "gen" ? 22 : 3; const d = v1.length(); if (d > max) continue; const a = Math.acos(clamp(v1.dot(f) / d, -1, 1)); if (a < ang + e.T.r / d && a * 900 + d * 0.15 < bs) { bs = a * 900 + d * 0.15; b = e; } } return b; }

/* ===========================================================
   IGRALEC NA TLEH
   =========================================================== */
const gun = new THREE.Group(); camera.add(gun); const guns = {}; const SIGHT = { pistol: 0.066, smg: 0.112, rifle: 0.125, shotgun: 0.072, sniper: 0.115, rocket: 0.16, laser: 0.1, arc: 0.17 };
const VM = { swap: 0, sway: V(0, 0, 0), kick: 0, bob: 0, ads: 0, rel: 0, mel: 0 };
function equip(id, quiet) { if (!P.own.includes(id)) return; if (guns[P.w]) guns[P.w].visible = false; P.w = id; if (!guns[id]) { guns[id] = MD.viewGun(id); gun.add(guns[id]); } guns[id].visible = true; VM.swap = 1; P.rel = 0; P.cool = Math.max(P.cool || 0, 0.28); if (!quiet) { sfx("swap"); H.weapons(P.own, id); } }
function giveW(id) { const W = WEAPONS[id]; if (!P.own.includes(id)) { P.own.push(id); P.own.sort((a, b) => WORDER.indexOf(a) - WORDER.indexOf(b)); } P.mag[id] = W.mag; P.res[id] = Math.max(P.res[id] || 0, Math.round(W.res * 0.7)); if (!save.owned.includes(id)) { save.owned.push(id); store(); } }
function hurtP(d, from, enemy) {
  if (G.dead || G.mode !== "play" || G.inv > 0) return; if (enemy) d *= D().dmg; P.hp -= d; P.hurtT = 0; const ang = from ? yawTo(P.pos, from) : null; H.hurt(clamp(d / 45, 0.18, 0.8), ang); sfx("hurt"); FX.cam.shake = Math.min(1, FX.cam.shake + d * 0.012); rumble(clamp(d / 40, 0.2, 1), 0.4, 160);
  if (P.hp <= 0) { P.hp = 0; G.dead = 2.6; G.deaths++; sfx("lose"); if (G.L.air) { FX.boom(J.pos.clone(), 5, { debris: ["#8f9aa3", "#2f6fb5"] }); J.m.visible = false; engineSound(false); } H.msg(tr("Izločen!", "Taken out!"), G.L.survive ? "" : tr("Nadaljuješ od zadnje točke", "Back to the last checkpoint"), 2.2); }
}
function respawn() {
  G.dead = 0; if (G.L.survive) return finish(false); H.fade(1); G.later(0.4, () => H.fade(0)); P.hp = 100; G.inv = 2.5; G.shots.length = 0; G.rain.length = 0; H.reset(); const c = G.cp;
  if (G.L.air) { J.pos.copy(c.p); J.yaw = c.yaw; J.pitch = 0; J.spd = 88; J.m.visible = true; return; }
  P.pos.copy(c.p); P.vel.set(0, 0, 0); P.yaw = c.yaw; P.pitch = 0; for (const w of P.own) P.res[w] = Math.max(P.res[w] || 0, WEAPONS[w].mag * 2); P.nades = Math.max(P.nades, 2);
  for (const e of G.ents) if (e.alive && e.enemy && e.type !== "giant" && !G.L.hunt) { e.state = "patrol"; e.det = 0; } else if (e.type === "giant") { e.waves.length = 0; e.at = 3; e.mode = ""; e.lift = 0; } G.alarmT = 0;
}
function fire() {
  const W = WEAPONS[P.w]; if (P.mag[P.w] <= 0) { if (hit("fire")) { sfx("dry"); reload(); } return; }
  P.mag[P.w]--; P.cool = 1 / W.rate; P.rel = 0; G.fired++; VM.kick = Math.min(1.6, VM.kick + W.kick * 26); P.rcl = (P.rcl || 0) + W.kick * (VM.ads > 0.5 ? 0.7 : 1); P.pitch += W.kick * 0.55; P.yaw += rnd(-W.kick, W.kick) * 0.3; P.bloom = Math.min(0.05, (P.bloom || 0) + W.kick * 0.5);
  sfx(W.snd); rumble(clamp(W.kick * 14, 0.12, 1), 0.35, 50 + W.kick * 1500); G.noise(P.pos, W.noise); camera.updateMatrixWorld();
  const ads = VM.ads, o = camera.position.clone(), base = fwd(P.yaw, P.pitch), mz = v1.set(lerp(0.2, 0, ads), lerp(-0.17, -0.06, ads), W.muz - 0.35).applyMatrix4(camera.matrixWorld).clone();
  if (P.w !== "pistol") { FX.flash(mz, W.beam || "#ffc070", W.beam ? 18 : 26, 0.07, 10); if (!W.beam) FX.ember(mz, "#ffc070", 0.28, 0.045); } if (!W.beam && P.w !== "pistol" && Math.random() < 0.6) FX.puff(mz, "#bbb", 0.18, 0.5, 0.5, 0.25);
  const mv = Math.hypot(P.vel.x, P.vel.z) * 0.0025, spr = (W.spr * lerp(1, W.scope ? 0.01 : 0.35, ads) + (P.bloom || 0) * lerp(1, 0.4, ads) + mv * lerp(1, 0.4, ads)) * (P.crouch ? 0.75 : 1);
  if (+save.assist && inp.dev !== "kb" && !shootRay(o, base, W.range || 260).hits.some((h) => h.m || h.k === "head")) { const t = aimTarget(o, base, (+save.assist > 1 ? 0.075 : 0.05) * (W.scope ? lerp(1, 0.4, ads) : 1), W.scope ? 170 : 85); if (t) base.lerp(t.d, 0.8).normalize(); }
  if (W.proj) { G.shots.push({ p: mz, v: base.clone().multiplyScalar(48), life: 5, dmg: W.dmg, from: "p", splash: 6, col: "#ffc070", len: 1.2, w: 0.16, smoke: 1 }); return; }
  let any = false; const mul = P.w === "pistol" && G.L.stealth ? 1.35 : 1;
  for (let i = 0; i < (W.pel || 1); i++) {
    const d = base.clone().add(v2.set(rnd(-spr, spr), rnd(-spr, spr), rnd(-spr, spr))).normalize(), R = shootRay(o, d, W.range || 260, W.pierce); let end = R.w ? R.w.p : o.clone().addScaledVector(d, W.range || 200); const seen = [];
    for (const h of R.hits) { const p = o.clone().addScaledVector(d, h.t); let dm = W.dmg * mul * (h.k === "head" ? W.head : h.m); if (W.fall) dm *= clamp(1.4 - h.t / W.fall, 0.25, 1); if (h.k === "head" && dm > 60 && h.e.hp <= dm) H.msg(tr("V glavo!", "Headshot!"), "", 0.7); any = true; seen.push(h.e); if (h.m || h.k === "head") { FX.sparks(p, 6, d.clone().negate(), W.beam || "#ffc860", 4); hurtEnt(h.e, dm, h.k, { mine: true }); } else { sfx("clang", p); FX.sparks(p, 5, d.clone().negate()); } if (!W.pierce) end = p; }
    if (W.chain && seen[0]) { let a = end, n = 0; const got = new Set(seen); for (const e of G.ents) { if (n >= 3 || !e.alive || !e.enemy || got.has(e)) continue; const c = e.pos.clone().setY(e.pos.y + (e.rob ? 1.2 : 0)); if (c.distanceTo(a) < 9) { FX.bolt(a, c, W.beam); hurtEnt(e, W.dmg * 0.6, "", { mine: true }); a = c; got.add(e); n++; } } }
    if (R.w && !R.hits.some((h) => !W.pierce)) { if (!R.w.box || !R.w.box.ent) { FX.hole(R.w.p, R.w.n, W.dmg > 60 ? 1.8 : 1); if (R.w.ground) FX.dust(R.w.p, 4, R.w.n, "#a89878", 0.5); else { FX.dust(R.w.p, 2, R.w.n, "#bbb", 0.35); FX.sparks(R.w.p, 3, R.w.n); } if (i < 2) sfx(R.w.ground ? "thud" : "clang", R.w.p, 0.5); } }
    if (W.chain) FX.bolt(mz, end, W.beam); else if (W.beam) FX.beam(mz, end, W.beam, 0.055, 0.15); else if (P.w !== "pistol" && (!W.pel || i % 2)) FX.tracer(mz, end, "#ffd890", 0.022);
  }
  if (any) { G.hit++; sfx("hitm"); } if (P.mag[P.w] <= 0) G.later(0.25, () => G.mode === "play" && P.mag[P.w] <= 0 && reload());
}
function reload() { const W = WEAPONS[P.w]; if (!P.res[P.w] && !P.mag[P.w]) { const n = P.own.slice().reverse().find((w) => w !== "rocket" && P.mag[w] + P.res[w] > 0) || "pistol"; return equip(n); } if (P.rel > 0 || P.mag[P.w] >= W.mag || !(P.res[P.w] > 0)) return; P.rel = W.rel; sfx("rel1"); }
const aimPts = (e) => {   // kam meriti: robot v prsi, velikan najprej v živa topova, nato v odprto jedro
  if (e.type !== "giant") return [[0, e.rob ? 1.35 * e.m.userData.s : e.type === "drone" ? 0 : 1.3, 0, 0]];
  const u = e.m.userData, at = (m, k) => { const w = m.getWorldPosition(V(0, 0, 0)).sub(e.pos); return [w.x, w.y, w.z, k]; }; return e.open ? [at(u.core, 9)] : [0, 1].filter((i) => e.guns[i] > 0).map((i) => at(u.guns[i], i));
};
function aimTarget(o, f, ang, max) { let b = null, ba = ang; for (const e of G.ents) { if (!e.alive || !e.enemy) continue; for (const [x, y, z, k] of aimPts(e)) { const d = V(e.pos.x + x - o.x, e.pos.y + y - o.y, e.pos.z + z - o.z), l = d.length(); if (l > max) continue; d.divideScalar(l); const a = Math.acos(clamp(d.dot(f), -1, 1)); if (a < ba && G.W.los(o, v3.set(e.pos.x + x, e.pos.y + y, e.pos.z + z))) { ba = a; b = { e, d, a, l, x, y, z, k }; } } } return b; }

/* Pomoč pri merjenju (plošček in dotik; 1 = običajna, 2 = močna). Vrne, koliko se upočasni pogled.
   1. ko pritisneš merjenje (LT), pogled skoči na najbližjega robota blizu sredine,
   2. ko je robot blizu križca, se pogled upočasni in mu sledi, tudi če se premika on ali ti,
   3. križec te nežno vleče proti njemu. */
const bearing = (q) => { const c = camera.position, e = q.e.pos, dx = e.x + q.x - c.x, dy = e.y + q.y - c.y, dz = e.z + q.z - c.z; q.by = Math.atan2(-dx, -dz); q.bp = Math.atan2(dy, Math.hypot(dx, dz)); q.a = Math.hypot(angDiff(P.yaw, q.by) * Math.cos(P.pitch), q.bp - P.pitch); return q; };
function aimAssist(dt, dead) {
  const lv = +save.assist, on = lv > 0 && inp.dev !== "kb" && !P.binoc && !dead, f = () => fwd(P.yaw, P.pitch), z = clamp(camera.fov / 60, 0.3, 1), far = WEAPONS[P.w].scope ? 170 : 85;
  P.at = (P.at || 0) - dt; if (dead || P.binoc) { P.tg = P.snap = null; P.amw = false; return 1; }
  if (P.at <= 0) { P.at = 0.08; const o = P.tg, t = aimTarget(camera.position, f(), 0.15 * z, far); P.tg = t; if (t && o && o.e === t.e && o.k === t.k) { t.by = o.by; t.bp = o.bp; } else if (t) bearing(t); }
  if (!on) { P.snap = null; if (P.tg) bearing(P.tg); return 1; }
  const am = held("aim") && P.rel <= 0; if (am && !P.amw) { P.snap = aimTarget(camera.position, f(), lv > 1 ? 0.42 : 0.26, far); P.snT = 0.28; } P.amw = am;
  if (!held("aim")) P.snap = null;
  if (P.snap) {
    P.snT -= dt; const q = bearing(P.snap); if (!q.e.alive || P.snT <= 0) P.snap = null; else { const w = 1 - Math.exp(-17 * dt); P.yaw += angDiff(P.yaw, q.by) * w; P.pitch += (q.bp - P.pitch) * w; P.tg = q; return 0.25; }
  }
  const q = P.tg; if (!q || !q.e.alive) return 1; const oy = q.by, op = q.bp; bearing(q); const n = clamp(1.25 - q.a / (0.12 * z), 0, 1), ads = VM.ads > 0.5; if (!n) return 1;
  const busy = Math.abs(inp.lx) + Math.abs(inp.ly) + Math.abs(inp.mx) + Math.abs(inp.my) > 0.002 || held("fire") || ads, fol = (lv > 1 ? 0.9 : 0.6) * n;
  if (busy) { P.yaw += clamp(angDiff(oy, q.by), -0.1, 0.1) * fol; P.pitch += clamp(q.bp - op, -0.1, 0.1) * fol; const s = (ads ? 3.4 : 1.8) * (lv > 1 ? 1.7 : 1) * n * dt; P.yaw += angDiff(P.yaw, q.by) * s; P.pitch += (q.bp - P.pitch) * s; }
  return 1 - n * (lv > 1 ? 0.62 : 0.5);
}
function stepFoot(dt) {
  const W = G.W, dead = G.dead > 0, we = WEAPONS[P.w]; P.cool = (P.cool || 0) - dt; P.bloom = Math.max(0, (P.bloom || 0) - dt * 0.09);
  /* pogled */
  let k = camera.fov / 72; if (P.binoc) k *= 0.9; if (inp.dev === "pad" && VM.ads > 0.5) k *= 0.8; k *= aimAssist(dt, dead);
  if (!dead) { P.yaw -= inp.lx * k; P.pitch = clamp(P.pitch - inp.ly * k, -1.5, 1.5); } if (P.rcl > 0) { const q = P.rcl * Math.min(1, dt * 7); P.rcl -= q; P.pitch -= q * 0.4; }
  /* premik */
  if (hit("crouch") && !dead && !(P.crouch && W.hits(P.pos.x, P.pos.y, P.pos.z, 0.34, 1.75))) P.crouch = !P.crouch; const aiming = held("aim") && !P.binoc && P.rel <= 0 && !dead; if (P.crouch && (P.sprint || hit("jump")) && !W.hits(P.pos.x, P.pos.y, P.pos.z, 0.34, 1.75)) P.crouch = false;
  if (held("sprint") && inp.dev === "pad" && hit("sprint")) P.spl = true; if (inp.my < 0.4) P.spl = false; P.sprint = !dead && inp.my > 0.4 && (held("sprint") || P.spl) && !aiming && !held("fire") && !P.binoc; const sp0 = P.sprint ? 8.3 : P.crouch ? 2.7 : aiming || P.binoc ? 3 : 5.4;
  const s = Math.sin(P.yaw), c = Math.cos(P.yaw), ix = dead ? 0 : inp.mx, iy = dead ? 0 : inp.my, tx = (ix * c - iy * s) * sp0, tz = (-ix * s - iy * c) * sp0, ac = P.gnd ? 13 : 3; P.vel.x = damp(P.vel.x, tx, ac, dt); P.vel.z = damp(P.vel.z, tz, ac, dt);
  if (hit("jump") && P.gnd && !dead) { P.vel.y = 6.6; P.gnd = false; sfx("jump"); } const h = P.crouch ? 1.2 : 1.8; W.move(P.pos, P.vel.x * dt, P.vel.z * dt, 0.34, h);
  P.vel.y -= 18 * dt; const ny = P.pos.y + P.vel.y * dt, fl = W.floor(P.pos.x, P.pos.y, P.pos.z); if (P.vel.y > 0 && W.hits(P.pos.x, ny, P.pos.z, 0.3, h)) P.vel.y = 0; else P.pos.y = ny;
  if (P.pos.y <= fl || (P.gnd && P.pos.y - fl < 0.5 && P.vel.y <= 0)) { if (!P.gnd && P.vel.y < -7) { sfx("land"); VM.kick += 0.5; if (P.vel.y < -17) hurtP(-P.vel.y * 1.6, null, false); } P.pos.y = P.pos.y < fl ? Math.min(fl, P.pos.y + Math.max(5 * dt, (fl - P.pos.y) * 0.4)) : fl; if (fl - P.pos.y > 1) P.pos.y = fl; P.vel.y = 0; P.gnd = true; } else P.gnd = false;
  const v = Math.hypot(P.vel.x, P.vel.z); if (P.gnd && v > 0.6) { const o = VM.bob; VM.bob += v * dt * 1.25; if (Math.floor(o / Math.PI) !== Math.floor(VM.bob / Math.PI) && !P.crouch) { sfx("step", null, P.sprint ? 1.5 : 1); if (P.sprint) G.noise(P.pos, 9); } }
  P.hurtT = (P.hurtT || 0) + dt; if (P.hurtT > 5 && P.hp < 100 && !dead) P.hp = Math.min(100, P.hp + 16 * dt);
  /* naprave */
  if (!dead && (hit("binoc") || hit("dU"))) { P.binoc = !P.binoc; sfx("swap"); } if (hit("nv") || hit("dD")) { G.nv = !G.nv; sfx("ok"); } hemi.intensity = W.hemiI * (G.nv ? 2 : 1) + (G.nv ? 0.9 : 0);
  if (P.binoc && (held("fire") || held("aim")) && hit("fire") && !G.photos.some((p) => !p.done)) P.binoc = false;
  const cyc = (hit("next") || hit("dR") ? 1 : 0) - (hit("prev") || hit("dL") ? 1 : 0); if (cyc && !dead) { const i = P.own.indexOf(P.w); equip(P.own[(i + cyc + P.own.length) % P.own.length]); } if (inp.slot >= 0) { const id = WORDER[inp.slot]; inp.slot = -1; if (P.own.includes(id) && id !== P.w) equip(id); }
  /* uporaba / polnjenje */
  let use = null, ud = 1e9; if (!dead) for (const u of G.uses) { if (u.done || (u.on && !u.on(G))) continue; const d = Math.hypot(u.p.x - P.pos.x, u.p.z - P.pos.z); if (d < (u.r || 2.4) && Math.abs(u.p.y - P.pos.y) < 3 && d < ud) { ud = d; use = u; } } G.use = use;
  if (use && held("use")) { if (use.hold) { use.v = (use.v || 0) + dt / use.hold; if (Math.floor(use.v * 9) !== use.vb) { use.vb = Math.floor(use.v * 9); sfx("tick"); } } if (!use.hold && hit("use") || use.v >= 1) { use.done = !use.many; use.v = 0; sfx("ok"); use.fn(G, use); } } else if (use) use.v = 0;
  if (!use && hit("reload") && !dead) reload(); if (P.rel > 0) { const o = P.rel; P.rel -= dt; if (o > we.rel * 0.35 && P.rel <= we.rel * 0.35) sfx("rel2"); if (P.rel <= 0) { const n = Math.min(we.mag - P.mag[P.w], P.res[P.w]); P.mag[P.w] += n; P.res[P.w] -= n; } }
  /* boj */
  if (!dead && !P.binoc) {
    if (P.cool <= 0 && P.rel <= 0 && (we.auto ? held("fire") : hit("fire"))) fire(); else if (P.rel > 0 && P.mag[P.w] > 0 && hit("fire")) P.rel = 0;
    if (hit("nade") && P.nades > 0) { P.nades--; const f = fwd(P.yaw, P.pitch + 0.14); G.shots.push({ p: camera.position.clone().addScaledVector(f, 0.6), v: f.multiplyScalar(17).add(v1.copy(P.vel).multiplyScalar(0.6)), life: 1.7, dmg: 150, splash: 6.5, from: "p", nade: 1, grav: 14, m: dyn.add(nadeMesh()) && dyn.children[dyn.children.length - 1] }); sfx("throw"); VM.mel = 0.6; }
    if (hit("melee") && VM.mel <= 0) { VM.mel = 1; sfx("swing"); const f = fwd(P.yaw); for (const e of G.ents) { if (!e.alive || !e.enemy || e.type === "giant") continue; const d = v1.copy(e.pos).sub(P.pos); d.y = 0; const l = d.length(); if (l < 2.6 && d.dot(f) / l > 0.45 && Math.abs(e.pos.y - P.pos.y) < 4) { G.later(0.1, () => { if (!e.alive) return; if (e.rob && e.state !== "combat" && e.type !== "heavy") { e.hp = 0; kill(e, "", { mine: true, silent: true }); H.msg(tr("Tiha izločitev", "Silent takedown"), "", 1); G.silent++; } else { hurtEnt(e, 65, "", { mine: true }); sfx("clang", e.pos); } rumble(0.7, 0.5, 120); }); break; } } }
  }
  if (P.binoc) stepPhoto(dt); else G.pf = 0;
  /* kamera */
  P.eye = damp(P.eye, dead ? 0.4 : P.crouch ? 1.05 : 1.7, 11, dt); VM.ads = damp(VM.ads, aiming ? 1 : 0, 13, dt); const zf = P.binoc ? 14 : lerp(72, we.zoom, VM.ads) + (P.sprint ? 5 : 0); camera.fov = damp(camera.fov, zf, P.binoc ? 16 : 14, dt); camera.updateProjectionMatrix();
  const b = Math.min(1, v / 5) * (P.gnd ? 1 : 0) * (1 - VM.ads * 0.8), sh = FX.cam.shake; camera.position.set(P.pos.x, P.pos.y + P.eye + Math.abs(Math.sin(VM.bob)) * 0.05 * b, P.pos.z); camera.position.x += Math.cos(VM.bob) * 0.022 * b * c; camera.position.z -= Math.cos(VM.bob) * 0.022 * b * s; VM.lean = damp(VM.lean || 0, -ix * 0.014, 6, dt); camera.rotation.set(P.pitch + rnd(-sh, sh) * 0.02, P.yaw + rnd(-sh, sh) * 0.02, VM.lean + rnd(-sh, sh) * 0.015 + (dead ? 0.5 : 0), "YXZ");
  /* orožje v rokah */
  VM.swap = Math.max(0, VM.swap - dt * 4); VM.kick = damp(VM.kick, 0, 12, dt); VM.mel = Math.max(0, VM.mel - dt * 3.4); VM.spr = damp(VM.spr || 0, P.sprint ? 1 : 0, 9, dt); VM.sway.x = damp(VM.sway.x, clamp(-inp.lx * 1.4, -0.09, 0.09), 8, dt); VM.sway.y = damp(VM.sway.y, clamp(inp.ly * 1.4, -0.07, 0.07), 8, dt);
  const a = VM.ads, R = P.rel > 0 ? Math.sin(clamp(1 - P.rel / we.rel, 0, 1) * Math.PI) : 0, q = Math.sin(VM.mel * Math.PI), h2 = 1 - a, sc = Math.tan(camera.fov * Math.PI / 360) / Math.tan(36 * Math.PI / 180); gun.scale.set(sc, sc, 1); gun.visible = !P.binoc && !dead && !(we.scope && a > 0.8);
  gun.position.set((lerp(0.21, 0, a) + VM.sway.x * h2 + Math.cos(VM.bob) * 0.013 * b - q * 0.1) * sc, (lerp(-0.2, -SIGHT[P.w], a) + VM.sway.y * h2 - Math.abs(Math.sin(VM.bob)) * 0.014 * b - VM.swap * 0.28 - R * 0.13 - VM.spr * 0.05) * sc, lerp(-0.52, -0.36, a) + VM.kick * 0.075 - q * 0.16); gun.rotation.set(VM.kick * 0.07 * (h2 * 0.8 + 0.2) - R * 0.45 - VM.swap * 0.6 - VM.spr * 0.22, VM.sway.x * 0.8 + VM.spr * 0.5 + q * 0.7, R * 0.35 + VM.spr * 0.12);
}
const nadeG = new THREE.SphereGeometry(0.09, 12, 10), nadeMt = new THREE.MeshStandardMaterial({ color: "#46532f", roughness: 0.5 }); function nadeMesh() { const m = new THREE.Mesh(nadeG, nadeMt); m.userData.shared = true; m.castShadow = true; return m; }
/* vohunska fotografija */
function stepPhoto(dt) {
  const f = fwd(P.yaw, P.pitch); let c = null; for (const p of G.photos) { if (p.done) continue; v1.copy(p.p).sub(camera.position); const l = v1.length(); if (l > 170 || v1.dot(f) / l < 0.9965 - Math.min(0.05, (p.r || 3) / l * 0.12)) continue; const d = v1.clone().divideScalar(l), w = G.W.ray(camera.position, d, l - (p.r || 3), true); if (!w) c = p; }
  G.pc = c; if (c) { const o = G.pf || 0; G.pf = o + dt / 1.1; if (Math.floor(o * 6) !== Math.floor(G.pf * 6)) sfx("tick"); if (G.pf >= 1) { G.pf = 0; c.done = true; sfx("shutter"); H.shot(); H.msg("📸 " + c.n, G.photos.filter((x) => x.done).length + " / " + G.photos.length); } } else G.pf = Math.max(0, (G.pf || 0) - dt * 2);
  for (const e of G.ents) if (e.enemy && e.alive && !e.tag) { v1.copy(e.pos).setY(e.pos.y + 1).sub(camera.position); const l = v1.length(); if (l < 170 && v1.dot(f) / l > 0.994 && G.W.los(camera.position, v2.copy(e.pos).setY(e.pos.y + 1.4))) { e.tag = true; sfx("tick"); } }
}

/* ===========================================================
   IZSTRELKI, POBIRANJE
   =========================================================== */
function stepShots(dt) {
  const air = G.L.air;
  for (let i = G.shots.length - 1; i >= 0; i--) {
    const s = G.shots[i]; s.life -= dt; let end = s.life <= 0; if (s.grav) s.v.y -= s.grav * dt;
    if (s.misl) { const sp1 = Math.min(270, s.v.length() + 130 * dt); if (s.tgt && s.tgt.alive) { v1.copy(s.tgt.pos); if (s.tgt.T.gnd) v1.y += s.tgt.type === "gen" ? 22 : 3; v1.sub(s.p).normalize(); s.v.normalize().lerp(v1, Math.min(1, dt * 5)).normalize(); } else s.v.normalize(); s.v.multiplyScalar(sp1); }
    const l = s.v.length() || 1, d = v1.copy(s.v).divideScalar(l).clone(), st = l * dt;
    if (s.nade) { const w = G.W.ray(s.p, d, st + 0.1); if (w) { const dn = s.v.dot(w.n); s.v.addScaledVector(w.n, -1.55 * dn).multiplyScalar(0.6); if (Math.abs(dn) > 2) sfx("clang", s.p, 0.4); } else s.p.addScaledVector(d, st); s.m.position.copy(s.p); if (G.ents.some((e) => e.alive && e.enemy && e.type !== "giant" && Math.hypot(e.pos.x - s.p.x, e.pos.y + (e.rob ? 1 : 0) - s.p.y, e.pos.z - s.p.z) < 0.9)) end = true; if (end) { dyn.remove(s.m); G.shots.splice(i, 1); explode(s.p, s.splash, s.dmg, "p", 1.35); } continue; }
    let boomAt = null;
    if (s.from === "e") {
      const c = air ? J.pos : v2.set(P.pos.x, P.pos.y + P.eye * 0.62, P.pos.z), r = s.r || 0.42, t = clamp(v3.copy(c).sub(s.p).dot(d), 0, st); v3.copy(s.p).addScaledVector(d, t); const hy = air ? 1 : 0.6; const dd = Math.hypot(v3.x - c.x, (v3.y - c.y) * hy, v3.z - c.z);
      const w = air ? (s.p.y < G.W.H(s.p.x, s.p.z) ? { p: s.p.clone(), n: UP } : null) : G.W.ray(s.p, d, st, true); if (dd < r && !G.dead && (!w || w.t > t)) { if (s.splash) boomAt = v3.clone(); else hurtP(s.dmg, s.src, true); end = true; } else if (w) { if (s.splash) boomAt = w.p; else if (!air) { FX.sparks(w.p, 4, w.n, s.col, 4); FX.hole(w.p, w.n, 0.8); } end = true; }
    } else { const R = shootRay(s.p, d, st + 0.2, false, 0), h = R.hits[0]; if (h) { boomAt = s.p.clone().addScaledVector(d, Math.max(0, h.t - 0.2)); if (s.misl) { hurtEnt(h.e, s.dmg, h.k, { boom: true, mine: true }); } end = true; } else if (R.w) { boomAt = R.w.p.clone().addScaledVector(R.w.n, 0.2); end = true; } if (s.misl && s.tgt && s.tgt.alive) { v2.copy(s.tgt.pos); if (s.tgt.T.gnd) v2.y += s.tgt.type === "gen" ? 22 : 3; if (v2.distanceTo(s.p) < s.tgt.T.r + 4 && !boomAt) { boomAt = s.p.clone(); hurtEnt(s.tgt, s.dmg, "", { boom: true, mine: true }); end = true; } } }
    if (boomAt) { if (s.big) FX.boom(boomAt, 3.2); else explode(boomAt, s.splash, s.dmg, s.from, s.splash / 4.6); }
    if (end) { G.shots.splice(i, 1); continue; } FX.line(s.p, v3.copy(d).negate(), s.len, s.w, s.col, 3); s.p.addScaledVector(d, st); if (s.smoke) { FX.puff(s.p, "#aaa", s.big ? 2.4 : 0.6, 0.9, 0.1, 0.5); FX.ember(s.p, "#ffb060", s.big ? 2 : 0.5, 0.1); }
  }
}
G.pickup = (k, x, z, o = {}) => { const m = new THREE.Group(), id = o.id; m.add(k === "ammo" ? MD.ammoBox() : k === "med" ? MD.medBox() : k === "medal" ? MD.medal() : MD.gunModel(id)); if (k === "medal") m.children[0].scale.setScalar(1.35); if (k === "weapon") m.children[0].scale.setScalar(1.5); const y = (o.y ?? G.W.floor(x, G.W.H(x, z) + 0.6, z)); m.position.set(x, y, z); dyn.add(m); const p = Object.assign({ k, m, p: V(x, y, z), t: rnd(0, 6) }, o); G.picks.push(p); return p; };
G.medal = (x, z, y) => G.pickup("medal", x, z, { y });
function stepPicks(dt) {
  const air = G.L.air;
  for (let i = G.picks.length - 1; i >= 0; i--) {
    const q = G.picks[i]; q.t += dt; if (q.temp && q.t > 45) { dyn.remove(q.m); G.picks.splice(i, 1); continue; }
    if (q.k === "weapon" || q.k === "medal") { q.m.rotation.y = q.t * 1.4; q.m.position.y = q.p.y + 1 + Math.sin(q.t * 2) * 0.1; FX.line(v1.copy(q.p), UP, q.k === "weapon" ? 9 : 4, 0.05, q.k === "weapon" ? "#5fd0ff" : "#ffc62e", 0.7); }
    const d = Math.hypot(q.p.x - P.pos.x, q.p.z - P.pos.z); if (d > 1.7 || Math.abs(q.p.y - P.pos.y) > 1.7 || G.dead || air) continue;
    if (q.k === "ammo") { let full = true; for (const w of P.own) { const W = WEAPONS[w]; if (W.res === Infinity) continue; if (P.res[w] < W.res) full = false; } if (full && P.nades >= 5) continue; for (const w of P.own) { const W = WEAPONS[w]; if (W.res !== Infinity) P.res[w] = Math.min(W.res, P.res[w] + Math.ceil(W.mag * (w === "rocket" ? 2 : 1))); } P.nades = Math.min(5, P.nades + 1); sfx("ammo"); if (q.stay) { q.p.y -= 100; q.m.visible = false; G.later(18, () => { q.p.y += 100; q.m.visible = true; }); continue; } }
    else if (q.k === "med") { if (P.hp >= 100) continue; P.hp = Math.min(100, P.hp + 50); sfx("gain"); }
    else if (q.k === "medal") { G.medals++; sfx("medal"); H.msg(tr("🏅 Zlata medalja", "🏅 Gold medal"), G.medals + " / 3", 1.6); }
    else { const nw = !save.owned.includes(q.id); giveW(q.id); equip(q.id); sfx("weapon"); H.msg(WEAPONS[q.id].ic + " " + WEAPONS[q.id].n, nw ? tr("Nova puška v tvoji orožarni!", "New weapon in your armoury!") : "", 2.4); if (q.fn) q.fn(G); }
    rumble(0.2, 0.4, 90); dyn.remove(q.m); G.picks.splice(i, 1);
  }
}

/* ===========================================================
   POTEK MISIJE
   =========================================================== */
G.checkpoint = () => { G.cp = G.L.air ? { p: J.pos.clone(), yaw: J.yaw } : { p: P.pos.clone(), yaw: P.yaw }; };
G.radio = (t, who) => H.radio(who || tr("Poveljnik", "Commander"), t);
G.hurt = hurtEnt; G.H = H; G.FX = FX; G.sfx = sfx; G.MD = MD; G.dyn = dyn; G.giveW = giveW; G.explode = explode; G.key = key;
G.alive = (f) => G.ents.filter((e) => e.alive && e.enemy && (!f || f(e))).length;
function nextStep() { G.si++; const s = G.L.steps[G.si]; if (!s) return finish(true); if (s.init) s.init(G); if (G.si) { sfx("obj"); if (P.gnd || G.L.air) G.checkpoint(); H.msg(tr("Nova naloga", "New objective"), typeof s.t === "function" ? s.t(G) : s.t, 3); } }
function clearLevel() { for (const o of dyn.children.slice()) dyn.remove(o); G.ents = []; G.shots = []; G.picks = []; G.uses = []; G.photos = []; G.after = []; G.rain = []; G.decor = []; G.tick = null; G.boss = G.tank = null; G.plans = G.gone = G.waves = 0; FX.clearFx(); if (G.W) G.W.dispose(); G.W = null; engineSound(false); }
function load(mi, demo) {
  clearLevel(); const L = MISSIONS[mi]; G.L = L; G.mi = mi; G.W = L.world(); G.W.finishLater = true;
  Object.assign(G, { t: 0, si: -1, kills: 0, deaths: 0, medals: 0, fired: 0, hit: 0, silent: 0, spotted: false, alarmT: 0, dead: 0, inv: 0, nv: false, wave: 0, use: null, pc: null, pf: 0, ld: 0, gw: 0, bw: 0 });
  P.own = WORDER.filter((w) => save.owned.includes(w)); for (const w of WORDER) { P.mag[w] = WEAPONS[w].mag; P.res[w] = WEAPONS[w].res === Infinity ? Infinity : Math.round(WEAPONS[w].res * 0.6); } Object.assign(P, { hp: 100, nades: 3, crouch: false, binoc: false, rel: 0, cool: 0, pitch: 0, eye: 1.7, spl: false, gnd: true, rcl: 0, bloom: 0 }); P.vel.set(0, 0, 0);
  const s = L.spawn; P.yaw = s[2] || 0; P.pos.set(s[0], 0, s[1]); L.build(G, G.W); G.W.finish(); P.pos.y = G.W.floor(s[0], G.W.H(s[0], s[1]) + 1, s[1]);
  if (L.air) { J.m = MD.jet(false); dyn.add(J.m); J.pos.set(s[0], s[3] || 140, s[1]); Object.assign(J, { yaw: s[2] || 0, pitch: 0, roll: 0, spd: 88, mis: 6, ys: 0, ps: 0, cand: null, lk: 0, mx: 0, my: 0 }); gun.visible = false; J.cam = null; }
  else { const w = L.weapon && P.own.includes(L.weapon) ? L.weapon : P.own.includes("rifle") && !L.stealth ? "rifle" : "pistol"; equip(w, true); }
  G.checkpoint(); renderer.compile(scene, camera);
}
function begin(mi) {
  G.mode = "load"; Menu.hide(); H.play(false); Menu.show(`<h2>${MISSIONS[mi].n}</h2><p>${MISSIONS[mi].brief}</p><p>${tr("Nalagam …", "Loading …")}</p>`, () => {}, null, true); unlock();
  setTimeout(() => { load(mi); Menu.show(`<h2>${MISSIONS[mi].n}</h2><p>${MISSIONS[mi].brief}</p><button class="pri" data-a="go">${tr("V akcijo!", "Into action!")}</button><p style="opacity:.8">${TOUCH ? "" : padLine()}</p>`, () => { H.reset(); resume(); H.fade(0); nextStep(); if (G.L.intro) G.L.intro.forEach((t) => G.radio(t)); }, null, true); }, 60);
}
function resume() { Menu.hide(); H.play(true); G.mode = "play"; inp.wantLock = true; inp.lost = false; music.mood = 0; lock(); }
function pause() {
  if (G.mode !== "play") return; G.mode = "pause"; inp.wantLock = false; unlock(); engineSound(false); H.play(false); const s = G.L.steps[G.si];
  Menu.show(`<h2>${tr("Premor", "Paused")}</h2><p>${s ? (typeof s.t === "function" ? s.t(G) : s.t) : ""}</p><div class="row"><button class="pri" data-a="r">${tr("Nadaljuj", "Resume")}</button><button data-a="s">${tr("Nastavitve", "Settings")}</button><button data-a="a">${tr("Znova", "Restart")}</button><button data-a="q">${tr("Izhod v meni", "Quit to menu")}</button></div>${controlsHTML()}`, (a) => { if (a === "r") resume(); else if (a === "a") begin(G.mi); else if (a === "s") settings(() => { G.mode = "play"; pause(); }); else home(); }, resume);
}
function finish(win) {
  if (G.mode === "end") return; G.mode = "end"; inp.wantLock = false; unlock(); engineSound(false); H.play(false); H.reset(); const L = G.L, tm = `${Math.floor(G.t / 60)}:${String(Math.floor(G.t % 60)).padStart(2, "0")}`, acc = G.fired ? Math.round(Math.min(1, G.hit / G.fired) * 100) : 0; let stars = 0, html;
  if (L.survive) { const rec = G.wave > save.best; if (rec) save.best = G.wave; store(); sfx(rec ? "win" : "lose"); html = `<h2>${tr("Val", "Wave")} ${G.wave}</h2><p>${rec ? tr("Nov rekord!", "New record!") : tr("Rekord: val ", "Record: wave ") + save.best}</p>`; }
  else { const a = [1, G.deaths === 0 ? 1 : 0, G.medals >= 3 ? 1 : 0]; stars = a[0] + a[1] + a[2]; const old = save.done[L.id] || [0, 0, 0]; save.done[L.id] = old.map((v, i) => v | a[i]); if (L.reward) giveW(L.reward); store(); sfx("win"); html = `<h2>${tr("Misija opravljena!", "Mission complete!")}</h2><div style="font-size:3em;line-height:1">${"⭐".repeat(stars)}${"☆".repeat(3 - stars)}</div><p>${a[0] ? "✅" : "⬜"} ${tr("misija opravljena", "mission complete")} &nbsp; ${a[1] ? "✅" : "⬜"} ${tr("nikoli izločen", "never taken out")} &nbsp; ${a[2] ? "✅" : "⬜"} ${tr("vse 3 medalje", "all 3 medals")}</p>${L.stealth ? `<p>${G.spotted ? tr("Sprožil si alarm. Poskusi še enkrat neopazno!", "You set off the alarm. Try again unseen!") : tr("🥷 Pravi vohun: nihče te ni opazil!", "🥷 A true spy: nobody spotted you!")}</p>` : ""}${L.reward ? `<p>${WEAPONS[L.reward].ic} ${tr("Nagrada", "Reward")}: <b>${WEAPONS[L.reward].n}</b></p>` : ""}${L.outro ? `<p>${L.outro}</p>` : ""}`; }
  const nx = win && !L.survive && MISSIONS[G.mi + 1] ? `<button class="pri" data-a="n">${tr("Naslednja misija", "Next mission")}</button>` : ""; html += `<p>${tr("Čas", "Time")} ${tm} · ${tr("uničeni roboti", "robots destroyed")} ${G.kills} · ${tr("zadetki", "accuracy")} ${acc} %</p><div class="row" style="justify-content:center">${nx}<button data-a="a" class="${nx ? "" : "pri"}">${tr("Še enkrat", "Play again")}</button><button data-a="m">${tr("Meni", "Menu")}</button></div>`;
  Menu.show(html, (a) => (a === "n" ? begin(G.mi + 1) : a === "a" ? begin(G.mi) : home()), null, true);
}
/* ---------- meniji ---------- */
const open = (i) => i === 0 || !!save.done[MISSIONS[MISSIONS[i].survive ? 0 : i - 1].id];
function home() {
  inp.wantLock = false; unlock(); H.play(false); H.fade(0); if (G.mode !== "menu" || !G.W || G.mi !== 0) { load(0); G.ents.slice().forEach((e) => { if (e.enemy) { e.alive = false; dyn.remove(e.m); } }); } G.mode = "menu"; gun.visible = false; music.mood = 0;
  const nxt = Math.max(0, MISSIONS.findIndex((m, i) => open(i) && !save.done[m.id] && !m.survive));
  Menu.show(`<h2>${tr("Jekleni sokol", "Steel Falcon")}</h2><p>${tr("Vojska robotov je zasedla otoke. Ti si vojak, vohun in pilot — ustavi jo!", "An army of robots has taken the islands. You are a soldier, a spy and a pilot — stop it!")}</p>
  <div class="mis">${MISSIONS.map((m, i) => { const o = open(i), d = save.done[m.id]; return `<button data-a="m${i}" ${o ? "" : "disabled"} class="${i === nxt ? "pri" : ""}" ${i === nxt ? 'style="background:rgba(178,53,39,.9);color:#fff"' : ""}><b>${o ? m.ic : "🔒"} ${m.n}</b><span>${o ? m.d : tr("Najprej opravi prejšnjo misijo", "Finish the previous mission first")}</span><em>${m.survive ? (save.best ? tr("Rekord: val ", "Record: wave ") + save.best : "") : d ? "★".repeat(d.reduce((a, b) => a + b, 0)) + "☆".repeat(3 - d.reduce((a, b) => a + b, 0)) : ""}</em></button>`; }).join("")}</div>
  <div class="row"><button data-a="ars">🔫 ${tr("Orožarna", "Armoury")} ${save.owned.length}/${WORDER.length}</button><button data-a="set">⚙️ ${tr("Nastavitve", "Settings")}</button><button data-a="ctl">🎮 ${tr("Upravljanje", "Controls")}</button></div><p id="padl">${TOUCH ? tr("📱 Najbolje na celem zaslonu, ležeče", "📱 Best in full screen, landscape") : padLine()}</p>`, (a) => {
    if (a[0] === "m") begin(+a.slice(1)); else if (a === "set") settings(home); else Menu.show((a === "ars" ? arsenalHTML() : controlsHTML()) + `<div class="row"><button class="pri" data-a="b">${tr("Nazaj", "Back")}</button></div>`, home, home);
  });
}
function settings(back, f) {
  const yn = (v) => (v ? tr("DA", "YES") : tr("NE", "NO")); Menu.show(`<h2>${tr("Nastavitve", "Settings")}</h2><button data-a="d">${tr("Težavnost", "Difficulty")}: <b>${DIFF[save.diff].n}</b></button><button data-a="s">${tr("Občutljivost pogleda", "Look sensitivity")}: <b>${save.sens}</b> / 10</button><button data-a="i">${tr("Obrni gor–dol", "Invert up–down")}: <b>${yn(save.inv)}</b></button><button data-a="h">${tr("Pomoč pri merjenju", "Aim assist")}: <b>${[tr("NE", "OFF"), tr("običajna", "normal"), tr("močna", "strong")][+save.assist]}</b><br><small style="font-weight:500;opacity:.85">${tr("Za kontroler in telefon: približno pomeri proti robotu in drži LT (🎯). Pogled skoči nanj in mu sledi. Rdeč okvir pokaže, koga držiš.", "For controller and phone: look roughly at a robot and hold LT (🎯). The view snaps to it and follows. A red frame shows your target.")}</small></button><button data-a="v">${tr("Glasnost", "Volume")}: <b>${save.vol}</b> / 10</button><button data-a="m">${tr("Glasba", "Music")}: <b>${yn(save.music)}</b></button><button class="pri" data-a="b">${tr("Nazaj", "Back")}</button>`, (a) => { if (a === "b") return back(); if (a === "d") save.diff = (save.diff + 1) % 3; if (a === "s") save.sens = save.sens % 10 + 1; if (a === "i") save.inv = !save.inv; if (a === "h") save.assist = (+save.assist + 1) % 3; if (a === "v") { save.vol = (save.vol + 1) % 11; setVol(); } if (a === "m") save.music = !save.music; store(); settings(back, a); }, back);
  Menu.focus(document.querySelector(`#ui-overlay [data-a="${f || "d"}"]`));
}

/* ===========================================================
   GLAVNA ZANKA
   =========================================================== */
function marks() {
  const out = [], s = G.L.steps[G.si], air = G.L.air; const eye = air ? J.pos : P.pos; if (s && s.marks) for (const p of s.marks(G)) out.push({ p: p.p || p, i: p.i || "◆", c: "o", t: Math.round(eye.distanceTo(p.p || p)) + " m", edge: true });
  for (const e of G.ents) { if (!e.alive || !e.enemy) continue; const d = eye.distanceTo(e.pos); if (air) { out.push({ p: v1.copy(e.pos).setY(e.pos.y + (e.type === "gen" ? 22 : e.T.gnd ? 3 : 0)).clone(), i: e === J.cand ? (J.lk >= 0.75 ? "⌖" : "▢") : "▽", c: e === J.cand ? "l" : "e", t: e === J.cand ? Math.round(d) + " m" : "", edge: d < 900, oi: "▲" }); } else if (e.tag && d > 3) out.push({ p: V(e.pos.x, e.pos.y + (e.rob ? 2.2 * e.m.userData.s : 1.2), e.pos.z), i: "▼", c: "e", a: 0.85 }); }
  if (!air && +save.assist && inp.dev !== "kb" && P.tg && P.tg.e.alive && !P.binoc && P.tg.a < 0.09) out.push({ p: V(P.tg.x, P.tg.y, P.tg.z).add(P.tg.e.pos), i: "", c: "a", a: P.snap || VM.ads > 0.5 ? 1 : 0.6 });
  for (const q of G.picks) if (!air && (q.k === "weapon" || q.k === "medal")) { const d = q.p.distanceTo(P.pos); if (d < 38) out.push({ p: V(q.p.x, q.p.y + 1.6, q.p.z), i: q.k === "medal" ? "🏅" : "🔫", c: "m", a: clamp(1.4 - d / 38, 0.2, 1) }); }
  return out;
}
let hudT = 0; function hudStep(dt) {
  const s = G.L.steps[G.si], air = G.L.air, W = WEAPONS[P.w], bl = []; const ms = marks(); if (s && s.marks) for (const p of s.marks(G)) bl.push({ p: p.p || p, c: "#ffd23a", edge: 1 }); for (const e of G.ents) if (e.alive && e.enemy && (air || e.tag || e.state !== "patrol" || !G.L.stealth && e.pos.distanceTo(P.pos) < 45)) bl.push({ p: e.pos, c: e.state === "patrol" && !air ? "#ff9a5a" : "#ff3a2a" });
  let st = null; if (G.L.stealth) { let m = 0, cb = false; for (const e of G.ents) if (e.alive && e.enemy) { m = Math.max(m, e.det); if (e.state === "combat") cb = true; } m = Math.max(m, G.ld || 0); st = G.alarmT > 0 ? { t: "🚨 " + tr("ALARM ", "ALARM ") + Math.ceil(G.alarmT), c: "#ff4a36", v: G.alarmT / 24 } : cb ? { t: tr("Videli so te!", "You've been seen!"), c: "#ff4a36", v: 1 } : m > 0.03 ? { t: "👁 " + tr("Sumijo …", "Suspicious …"), c: "#ffd23a", v: Math.min(1, m) } : { t: tr("Neopažen", "Hidden"), c: "#8fe3a8", v: 0 }; }
  const g = G.ents.find((e) => e.type === "giant" && !e.gone) || G.ents.find((e) => e.alive && (e.type === "tank" || e.type === "ace") && (air || e.state === "combat")); let boss = null; if (g) boss = g.type === "giant" ? { n: tr("JEKLENI VELIKAN", "STEEL GIANT") + (g.open ? "" : " — " + tr("uniči oba topa", "destroy both cannons")), v: g.open ? g.core / g.coreMax : (Math.max(0, g.guns[0]) + Math.max(0, g.guns[1])) / (2 * g.gm) } : { n: g.type === "tank" ? "TANK" : tr("RDEČI KAPITAN", "RED CAPTAIN"), v: g.hp / g.max };
  const spr = air ? 0.02 : (W.spr * lerp(1, 0.35, VM.ads) + (P.bloom || 0) + Math.hypot(P.vel.x, P.vel.z) * 0.0025) / Math.tan(camera.fov * Math.PI / 360) / 2, res = P.res[P.w] === Infinity ? "∞" : P.res[P.w]; const u = G.use;
  H.update(dt, { air, hp: P.hp, low: P.hp < 35 && P.hp > 0, yaw: air ? J.yaw : P.yaw, pos: air ? J.pos : P.pos, range: air ? 900 : 70, cross: air || (!P.binoc && VM.ads < 0.6 && !G.dead), spread: spr, onEnemy: air ? !!J.lead : !!(P.tg && P.tg.a < 0.03), wname: air ? tr("Top + rakete", "Cannon + missiles") : `${W.ic} ${W.n}`, ammo: air ? `🚀 ${Math.floor(J.mis)}<small> / 6</small>` : P.rel > 0 ? `<small>${tr("polnim …", "reloading …")}</small>` : `${P.mag[P.w]}<small> / ${res}</small>`, extra: air ? `${Math.round(J.spd * 10)} km/h · ${Math.round(J.pos.y - (G.W.waterY ?? 0))} m` : `💣 ${P.nades}   🏅 ${G.medals}/3`, obH: G.L.n.toUpperCase(), ob: s ? (typeof s.t === "function" ? s.t(G) : s.t) : "", stealth: st, boss, use: u ? { t: `${key("use")} ${u.t}`, hold: !!u.hold, v: u.v } : null, nv: G.nv, scope: !air && W.scope && VM.ads > 0.8 && !P.binoc, binoc: !air && P.binoc ? (G.pc ? "📸 " + G.pc.n : tr("Drži cilj v sredini", "Keep the target centred")) : "", photo: G.pf || 0, marks: ms, blips: bl });
}
function step(dt) {
  G.t += dt; G.inv = Math.max(0, G.inv - dt); if (G.alarmT > 0) { G.alarmT -= dt; if (G.alarmT <= 0) { G.alarmT = 0; H.msg(tr("Alarm je mimo", "Alarm over"), "", 1.8); for (const e of G.ents) if (e.enemy && e.alive) { e.state = "patrol"; e.det = 0; } } }
  if (G.dead > 0) { G.dead -= dt; if (G.dead < 0.5) H.fade(1); if (G.dead <= 0) { respawn(); if (G.mode !== "play") return; } }
  if (G.L.air) stepJet(dt); else stepFoot(dt); for (let i = 0; i < G.ents.length; i++) { const e = G.ents[i]; if (!e.alive) continue; if (e.enemy) { stepEnemy(e, dt); if (G.mode !== "play") return; } else { if (e.flash > 0) { e.flash -= dt; setFlash(e, e.flash > 0); } if (e.spin && e.m.userData.head) e.m.userData.head.rotation.y += dt * 0.7; } }
  if (G.t % 3 < dt) G.ents = G.ents.filter((e) => e.alive || (e.type === "giant" && !e.gone));
  stepShots(dt); stepRain(dt); stepPicks(dt); for (let i = G.after.length - 1; i >= 0; i--) { const a = G.after[i]; a.t -= dt; if (a.t <= 0) { G.after.splice(i, 1); a.fn(); if (G.mode !== "play") return; } }
  if (G.tick) G.tick(dt); const s = G.L.steps[G.si]; if (s && !G.dead && s.done(G)) nextStep(); const cb = G.ents.some((e) => e.alive && e.enemy && (e.state === "combat" || G.L.air)); music.mood = cb ? 2 : G.L.stealth || G.alarmT ? 1 : 0;
}
function jetCam(dt) { const f = fwd(J.yaw, J.pitch), sh = FX.cam.shake; const want = v1.copy(J.pos).addScaledVector(f, -15 - J.spd * 0.03).add(v2.set(0, 4.4, 0)); if (!J.cam) J.cam = want.clone(); J.cam.lerp(want, 1 - Math.exp(-11 * dt)); camera.position.copy(J.cam); camera.position.x += rnd(-sh, sh) * 0.4; camera.position.y = Math.max(camera.position.y + rnd(-sh, sh) * 0.4, G.W.H(J.cam.x, J.cam.z) + 2, (G.W.waterY ?? -99) + 2); camera.up.set(0, 1, 0); camera.lookAt(v2.copy(J.pos).addScaledVector(f, 260)); camera.rotateZ(J.roll * 0.22); camera.fov = damp(camera.fov, J.bo ? 82 : 70, 3, dt); camera.updateProjectionMatrix(); }
let lastT = 0, menuT = 0;
function frame(now) {
  requestAnimationFrame(frame); let dt = (now - lastT) / 1000; lastT = now; if (dt > 0.001 && dt < 0.5) autoQuality(dt * 1000); dt = clamp(dt, 0.001, 0.05); tickGame(dt);
}
function tickGame(dt) {
  pollInput(dt); stepMusic(); const W = G.W;
  if (Menu.open) { if (G.mode === "pause" && hit("pause")) resume(); else Menu.step(); } else if (G.mode === "play") { if (hit("pause") || (inp.lost && inp.dev === "kb")) { inp.lost = false; pause(); } else { step(dt); if (G.mode === "play" && G.L.air) jetCam(dt); } }
  if (!G.W) return; if (G.mode === "menu") { menuT += dt; const a = menuT * 0.05 + 0.6; camera.position.set(Math.sin(a) * 74, 25 + Math.sin(a * 0.7) * 5, 10 + Math.cos(a) * 74); camera.up.set(0, 1, 0); camera.lookAt(0, 4, -20); camera.fov = 58; camera.updateProjectionMatrix(); gun.visible = false; for (const e of G.ents) if (e.spin) e.m.userData.head.rotation.y += dt * 0.7; hemi.intensity = G.W.hemiI; }
  else if (G.L.air && G.mode === "end") jetCam(dt);
  const live = G.mode === "play" || G.mode === "menu" || G.mode === "end"; if (live) { FX.step(dt, G.W, renderer.domElement.height); G.W.update(dt, camera, G.L.air ? J.pos : G.mode === "menu" ? v1.set(0, 5, -20) : P.pos); FX.flush(); if (G.L.anim) G.L.anim(G, dt); }
  if (G.mode === "play") hudStep(dt); if (G.mode !== "load" && !G.noDraw) render();
}
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); }); window.addEventListener("blur", () => { if (inp.dev === "kb") pause(); });
window.addEventListener("gamepadconnected", () => { const p = document.getElementById("padl"); if (p) p.innerHTML = padLine(); }); window.addEventListener("gamepaddisconnected", () => { if (inp.dev === "pad") pause(); const p = document.getElementById("padl"); if (p) p.innerHTML = padLine(); });
if (/[?&]test\b/.test(location.search) && location.hostname === "localhost") Object.assign(window, { __g: { G, P, J, begin, load, resume, home, step, tickGame, inp, save, camera, finish, equip, giveW, hurtEnt, render } });
home(); requestAnimationFrame(frame);
