/* ===========================================================
   MESAR NA KOLINAH — glavna igra (zamisel: Andrej).
   Mesar hodi po vasi od hiše do hiše, pomaga pri kolinah, zasluži
   denar, kupuje orodje in na koncu odpre svojo mesnico.
   Delo pri hiši: koline/steps.js, prikaz: koline/ui.js.
   =========================================================== */
import { THREE, TAU, V, rnd, clamp, lerp, pick, damp, smooth, angDiff, tr, save, store, scene, canvas, renderer, render, precompile, autoQuality, inp, minp, pollInput, useMenu, hit, held, lock, unlock, usesKb, views, useView, setLayout, viewPx, ptr, sfx, setVol, music, stepMusic, rumble } from "./sokol/core.js";
import * as FX from "./sokol/fx.js";
import { buildVillage } from "./koline/village.js";
import * as PP from "./koline/people.js";
import { bike, van, shopFront } from "./koline/extras.js";
import { createHouse } from "./koline/steps.js";
import { HA, Menu, G2, btn, sayAttr, key, L, controlsHTML, padLine } from "./koline/ui.js";
import { say, hush, stepVoice, talking } from "./koline/voice.js";
import { ambient } from "./koline/sound.js";
import { LINES, FARMS, SHOP, LOOKN, STEP, spoken, pair } from "./koline/data.js";

const { sin, cos, PI, abs, min, max, hypot, atan2 } = Math, a1 = V(0, 0, 0), a2 = V(0, 0, 0), a3 = V(0, 0, 0), yawOf = (dx, dz) => atan2(-dx, -dz), d2 = (a, b) => hypot(a.x - b.x, a.z - b.z), nap = (ms = 0) => new Promise((r) => setTimeout(r, ms));
for (const [k, d] of Object.entries({ who: 0, money: 0, n: 0, all: true, own: {}, cur: null, eve: false, seen: false, tale: false, won: false, voice: 9, tot: 0, st: 0 })) if (save[k] === undefined) save[k] = d;
const GOAL = SHOP.find((s) => s.id === "mesnica").c, COL = PP.LOOKS.map((l) => l.c);
const G = { mode: "load", t: 0, noDraw: false, cut: null, zone: "" }, dyn = new THREE.Group(); scene.add(dyn);
let v, W, H, home0, front, rides = {};
const mkA = (m, k) => ({ k, m, pos: V(0, 0, 0), yaw: 0, s: {}, vis: false });
const me = mkA(null, "mesar"), fam = {}, folk = [], beasts = [], pigs = [], cars = [], butchers = [];
Object.assign(me, { vx: 0, vz: 0, vy: 0, cy: 0, cp: -0.16, lookT: 9, ride: "" });
const later = [], after = (t, fn) => later.push({ t, fn });

/* ---------- kamera: prosta (za mesarjem) ali delovna (mirna, ob postaji) ---------- */
const CAM = { free: true, e: V(0, 2, 5), a: V(0, 1, 0), te: V(0, 2, 5), ta: V(0, 1, 0), f: 50, tf: 50 };
const shot = (e, a, f = 42, now) => { CAM.te.copy(e); CAM.ta.copy(a); CAM.tf = f; if (now || CAM.free || CAM.snap) { CAM.e.copy(e); CAM.a.copy(a); CAM.f = f; } CAM.free = false; };
function camera(dt) {
  const c = views[0].cam; c.up.set(0, 1, 0);
  if (!CAM.free) { CAM.e.lerp(CAM.te, 1 - Math.exp(-3.4 * dt)); CAM.a.lerp(CAM.ta, 1 - Math.exp(-3.4 * dt)); CAM.f = damp(CAM.f, CAM.tf, 3.4, dt); c.position.copy(CAM.e); c.position.y += sin(G.t * 0.7) * 0.008; c.fov = CAM.f; c.lookAt(CAM.a); c.updateProjectionMatrix(); return; }
  const r = me.ride === "kombi" ? 2 : me.ride ? 1 : 0, cp = cos(me.cp), f = a1.set(me.pos.x, (me.fy = me.fy === undefined || abs(me.fy - me.pos.y) > 3 ? me.pos.y : damp(me.fy, me.pos.y, 10, dt)) + 1.25 + r * 0.2, me.pos.z), d = a2.set(sin(me.cy) * cp, -sin(me.cp), cos(me.cy) * cp), want = [3.7, 4.6, 6.6][r], h = W.ray(f, d, want + 0.3), D = h ? min(want, max(0.7, h.t - 0.28)) : want; me.cn = me.cn === undefined || D < me.cn ? D : damp(me.cn, D, 5, dt);
  c.position.copy(f).addScaledVector(d, me.cn); const g = W.H(c.position.x, c.position.z) + 0.3; if (c.position.y < g) c.position.y = g; a3.copy(c.position).addScaledVector(d, -10); a3.y += 0.5; c.lookAt(a3); c.fov = damp(c.fov, 58 + (hypot(me.vx, me.vz) > 6 ? 5 : 0), 6, dt); c.updateProjectionMatrix();
}

/* ---------- nalaganje: vse se zgradi in prevede za zaslonom ---------- */
async function load() {
  v = buildVillage(); W = v.W; scene.add(W.root); await nap();
  const jobs = PP.prebuild(), made = []; let t = performance.now(); for (const j of jobs) { made.push(j()); if (performance.now() - t > 60) { await nap(); t = performance.now(); } }
  for (const o of made) { const k = o.userData.kind; if (k === "person" && o.userData.k === "mesar") butchers.push(mkA(o, "mesar")); else if (k === "person") fam[o.userData.k] = mkA(o, o.userData.k); else if (k === "pig") pigs.push(o); else if (k === "carcass") cars.push(o); }
  const stay = (o) => { dyn.add(o); o.visible = false; return o; }; butchers.forEach((b) => stay(b.m)); for (const k in fam) stay(fam[k].m); pigs.forEach(stay); cars.forEach(stay);
  /* vaščani: trgovka, kovač, sprehajalca */
  const vill = (k, p, yaw, act, tool, path) => { const A = mkA(stay(PP.person({ k })), k); A.pos.set(p[0], W.floor(p[0], 99, p[1]), p[1]); A.pos.y = W.floor(p[0], W.H(p[0], p[1]) + 0.5, p[1], 0.2); A.yaw = yaw; A.s = { act }; A.act = act; A.vis = true; A.path = path; A.u = 0; if (tool) PP.hold(A.m, "R", PP.tool(tool)); folk.push(A); return A; };
  vill("mama", [v.shop.x - 1.3, v.shop.z - 0.9], PI, "talk"); vill("sosed", [v.smith.x + 1.2, v.smith.z - 0.8], PI + 0.4, "talk"); vill("ded", [v.square.x + 2.2, v.square.z + 0.8], 2.6, "talk"); vill("babica", [v.square.x + 3.1, v.square.z + 1.5], 0.9, "talk", "bag"); vill("fant", [v.square.x - 3.2, v.square.z + 1.4], -1.2, "cheer"); vill("dekle", [v.square.x - 4.6, v.square.z + 1.9], 1.9, "clap");
  const rz = v.road.filter((p) => p[0] > -64 && p[0] < 30).map((p) => [p[0], p[1] + 1.9]); if (rz.length > 3) { vill("oce", rz[0], 0, "", "bucket", rz); vill("mama", rz[rz.length - 1], 0, "", "bag", rz.slice().reverse()); }
  /* živali: pes in kure pri vsaki hiši, mački v vasi */
  const beast = (m, an, p, acts, r) => { stay(m); const A = { m, an, pos: V(p.x, p.y, p.z), yaw: p.yaw || 0, h: p, r, acts, s: {}, t: rnd(1, 5), act: acts[0], go: null, vis: true }; beasts.push(A); return A; };
  v.farms.forEach((f, i) => { G["dog" + i] = beast(PP.dog(), PP.animateDog, f.dog, ["sit", "wag", "lie", "sniff", "wag"], 1.6); f.hens.slice(0, 4).forEach((p, j) => beast(PP.hen(j === 0 ? { rooster: 1 } : { c: (i + j) % 3 }), PP.animateHen, p, j === 0 ? ["peck", "crow", "", "scratch"] : ["peck", "scratch", "peck", ""], 1.8)); });
  beast(PP.cat(), PP.animateCat, { ...v.shop, x: v.shop.x + 1.9, z: v.shop.z - 1 }, ["sit", "wash", "lie"], 1.2); beast(PP.cat({ c: 1 }), PP.animateCat, { ...v.home, x: v.home.x - 2.2 }, ["sit", "sleep", "wash"], 1.4);
  for (const [k, f] of [["kolo", bike], ["kombi", van]]) { const m = f(); stay(m); const p = v.park; m.position.set(p.x + (k === "kombi" ? 0.2 : 1.4), p.y, p.z - (k === "kombi" ? 0.6 : -1.6)); m.rotation.y = p.yaw; rides[k] = { m, pos: m.position, yaw: p.yaw }; }
  front = shopFront(); stay(front); front.position.set(v.home.x, W.H(v.home.x, v.home.z), v.home.z + 2.55); front.rotation.y = 0; makeConf(); confetti(0.01); cfM.visible = false; home0 = v.home; await nap();
  H = createHouse({ v, me, fam, shot, pigs, cars, dyn, cam: () => views[0].cam, gloves: () => (save.own.rok ? "#c8322a" : "#dfe6ea"), time: (t) => { if (G.time !== t) { G.time = t; v.setTime(t, true); } }, trans, free, behind, saved: (k) => { save.cur = { i: H.i, k, st: H.stars.map((x) => +x.toFixed(2)) }; store(); }, finish, pay: (n) => { save.money += n; save.tot += n; store(); } }); await nap();
  setHero(save.who); v.snow(0.3); newDay(true);
  /* predprevod: vse snovi naenkrat v prizoru, z različnih strani in ob vseh delih dneva */
  const all = [...made, ...H.props(), ...butchers.map((b) => b.m), front, rides.kolo.m, rides.kombi.m], old = all.map((o) => [o, o.parent, o.visible]), tmp = new THREE.Group(); scene.add(tmp); const c = views[0].cam; all.forEach((o, i) => { o.visible = true; if (!o.parent) { tmp.add(o); } }); for (const q of cars) q.setState({ pose: "hang", now: true, open: 1, split: 1, clean: 1, head: false }), q.step(0.01); tmp.position.copy(v.spawn); const vis = []; scene.traverse((o) => { if (o.isMesh && !o.visible) { vis.push(o); o.visible = true; } if (o.isMesh || o.isPoints) { o.userData.fc = o.frustumCulled; o.frustumCulled = false; } });
  c.position.set(v.spawn.x, v.spawn.y + 2, v.spawn.z + 6); c.lookAt(v.spawn.x, v.spawn.y + 1, v.spawn.z); c.updateMatrixWorld(); await precompile(scene, c); render(prep); await nap(); render(prep); scene.traverse((o) => { if (o.userData.fc !== undefined) { o.frustumCulled = o.userData.fc; delete o.userData.fc; } }); vis.forEach((o) => (o.visible = false)); for (const [o, p, w] of old) { o.visible = w; if (!p) o.removeFromParent(); } scene.remove(tmp);
  for (const q of cars) { q.setState({ pose: "side", now: true, open: 0, split: 0, clean: 0, head: true, peel: 0, scald: 0 }); q.step(0.01); }
  for (const i of [H.i, (H.i + 1) % 6, 1, 3]) { const f = v.farms[i]; for (const [x, y, z] of [[0, 2, 9], [3, 2, -5], [-4, 2, -7]]) { c.position.copy(H.R0(i, x, y, z)); c.lookAt(H.R0(i, x * 0.3, 0.8, z - 6)); c.updateMatrixWorld(); W.view(0, c, c.position, null); render(prep); } await nap(); }
  for (const A of [...folk, ...beasts]) A.m.visible = true;
  for (let x = -110; x <= 110; x += 22) { for (let k = 0; k < 4; k++) { const z = v.road.reduce((b, r) => (abs(r[0] - x) < abs(b[0] - x) ? r : b))[1]; c.position.set(x, W.H(x, z) + 2.4, z); c.lookAt(x + sin(k * PI / 2) * 9, c.position.y - 0.5, z + cos(k * PI / 2) * 9); c.updateMatrixWorld(); W.view(0, c, c.position, null); render(prep); } await nap(); }
  for (const p of ["vecer", "noc", "jutro"]) { v.setTime(p, true); W.tick(0.016); render(prep); await nap(); } G.time = -1; newDay(true);
}

/* ---------- potek dneva ---------- */
const farmNow = () => save.n % 6, lastWalk = V(0, 0, 0);
/* pripravi jutro (ali večer) glede na shranjeno igro */
function newDay(quiet) {
  const i = save.cur ? save.cur.i : farmNow(); if (H.on) H.leave(); for (let j = 0; j < 6; j++) { v.sign(j, false); v.smoke(j, false); v.pen(j, 0); v.hook(j, 1, true); } v.snow([0.3, 0.55, 0.45, 0.8, 0.65, 0.9][save.n % 6]); v.snowfall([0, 0, 0, 1, 0, 1][save.n % 6] > 0 && !save.eve, true); front.visible = !!save.own.mesnica; front.userData.on = front.visible; for (const k in rides) rides[k].m.visible = !!save.own[k]; me.ride = "";
  if (save.eve) { H.enter(i, 0); v.sign(i, false); H.crowd(); H.mode = "off"; G.time = 0.88; v.setTime(0.88, true); music.mood = 4; place(v.spawn); return; }
  G.time = -1; H.enter(i, 0); music.mood = 0; place(v.spawn); const g = v.farms[i].gate; me.cy = me.yaw = yawOf(g.x - me.pos.x, g.z - me.pos.z);
}
/* nadaljuj natanko pri shranjenem koraku */
function restore() { if (save.cur && !save.eve) H.enter(save.cur.i, save.cur.k, save.cur.st); }
function finish(i, st) { save.eve = true; save.cur = null; save.st += st; save.n0 = i; store(); G.time = 0.88; after(0.3, () => HA.fade(1)); after(0.75, () => { v.setTime(0.88, true); H.stage(H.steps.length - 1); H.mode = "off"; H.crowd(); H.prompt = null; free({ ...v.farms[i].gate, z: v.farms[i].gate.z, yaw: v.farms[i].gate.yaw + PI }); music.mood = 4; HA.fade(0); say(save.money >= GOAL && !save.own.mesnica ? LINES.rich : LINES.evening, 2); }); }
function sleep() { if (G.cut) return; G.busy = true; say(LINES.sleep, 2); HA.fade(1); after(1.4, () => { save.n++; save.eve = false; save.cur = null; store(); newDay(); HA.fade(0); G.busy = false; sfx("k_rooster", a1.copy(me.pos).add(V(8, 0, 4))); say([LINES.morning, ...(save.n % 6 === 3 || save.n % 6 === 5 ? [LINES.snow] : [])], 2); }); }

/* ---------- mesar ---------- */
function setHero(k) { save.who = k; store(); const w = me.m; if (w) w.visible = false; me.m = butchers[k].m; PP.outfit(me.m, { apron: false, gloves: null }); }
function place(p) { CAM.free = true; me.s = {}; me.pos.set(p.x, p.y, p.z); me.yaw = me.cy = p.yaw || 0; me.vx = me.vz = me.vy = 0; me.cn = undefined; me.cp = -0.16; me.vis = true; me.fy = undefined; }
function free(p) { if (p) place(p); CAM.free = true; me.cn = undefined; me.fy = undefined; me.vis = true; me.vx = me.vz = 0; if (H && H.on && inYard(me.pos)) unstick(); if (H.mode === "walk" || H.mode === "off") me.s = {}; }
/* po delu mesar stoji tik ob mizi ali trupu: prestavi ga na najbližje prosto mesto, od koder se da hoditi */
function unstick() { const p = me.pos, y0 = v.farms[H.i].y, free_ = (x, z) => { const y = W.floor(x, y0 + 0.4, z, 0.2); if (abs(y - y0) > 0.35 || !W.ok(x, y + 0.02, z, 0.36, 1.2)) return false; let n = 0; for (let k = 0; k < 8; k++) if (W.ok(x + sin(k * PI / 4) * 0.5, y + 0.02, z + cos(k * PI / 4) * 0.5, 0.32, 1.2)) n++; return n >= 5; }; for (let r = 0; r < 4; r += 0.2) for (let k = 0; k < 16; k++) { const x = p.x + sin(k * TAU / 16) * r, z = p.z + cos(k * TAU / 16) * r; if (free_(x, z)) { p.set(x, W.floor(x, y0 + 0.4, z, 0.2), z); return; } if (!r) break; } }
/* kamera za hrbet, obrnjena proti naslednji postaji */
function behind() { const s = H.station; unstick(); me.yaw = me.cy; if (s && d2(s, me.pos) > 1.4) me.cy = me.yaw = yawOf(s.x - me.pos.x, s.z - me.pos.z); else me.cy = me.yaw; }
function* trans(fn, mid) { G2.hide = 1; HA.fade(1); let k = 0; while (k < 0.32) k += yield; fn(); HA.reset(); HA.fade(1); CAM.snap = 1; yield; if (mid) mid(); yield; CAM.snap = 0; HA.fade(0); k = 0; while (k < 0.18) k += yield; G2.hide = 0; }
const inYard = (p) => { for (const f of v.farms) { const c = cos(f.yaw), s = sin(f.yaw), dx = p.x - f.x, dz = p.z - f.z, x = dx * c - dz * s, z = dx * s + dz * c; if (abs(x) < 12 && z > -15 && z < 15) return true; } return false; };
function toggleRide() { if (me.ride) { rides[me.ride].yaw = me.yaw; const o = me.ride; me.ride = ""; me.m.visible = true; a1.set(-cos(me.yaw), 0, sin(me.yaw)); W.move(me.pos, a1.x * (o === "kombi" ? 1.5 : 0.7), a1.z * (o === "kombi" ? 1.5 : 0.7), 0.3, 1.2); sfx("k_door", me.pos, 0.5); return; } const k = save.own.kombi ? "kombi" : save.own.kolo ? "kolo" : ""; if (!k || inYard(me.pos)) return; me.ride = k; me.cn = undefined; sfx(k === "kolo" ? "k_ring" : "k_motor", me.pos); }
function walk(dt) {
  const I = inp, mv = min(1, hypot(I.mx, I.my)), R = me.ride ? rides[me.ride] : null; me.lookT = abs(I.lx) + abs(I.ly) > 1e-4 ? 0 : me.lookT + dt; me.cy -= I.lx; me.cp = clamp(me.cp - I.ly, -1.1, 0.5);
  if (G.busy) { me.vx = me.vz = 0; return; } if (hit("next")) toggleRide(); if (me.ride && inYard(me.pos)) toggleRide();
  const run = (held("sprint") || held("nade")) && mv > 0.3, top = me.ride === "kombi" ? (run ? 15 : 11) : me.ride ? (run ? 10.5 : 8) : run ? 7 : 4; me.turn = 0;
  if (mv > 0.05) {
    const a = me.cy + atan2(-I.mx, I.my), d = angDiff(me.yaw, a); if (me.ride) { const sp = hypot(me.vx, me.vz), g = max(0, cos(d)), tr_ = clamp(d * 3, -2.4, 2.4) * clamp(0.35 + sp / 4, 0, 1); me.yaw += tr_ * dt; me.turn = tr_; const sn = damp(sp, top * mv * (0.25 + 0.75 * g), 1.8, dt); me.vx = -sin(me.yaw) * sn; me.vz = -cos(me.yaw) * sn; } else { me.turn = clamp(d * 9, -8, 8); me.yaw += clamp(me.turn * dt, -abs(d), abs(d)); me.vx = damp(me.vx, -sin(a) * top * mv, 10, dt); me.vz = damp(me.vz, -cos(a) * top * mv, 10, dt); }
    if (me.lookT > 1 && (I.dev !== "kb" || me.ride)) me.cy += angDiff(me.cy, me.yaw) * max(0, cos(angDiff(me.cy, me.yaw) / 2)) * dt * (me.ride ? 1.6 : 0.9);
  } else { const k = me.ride ? 2.4 : 12; me.vx = damp(me.vx, 0, k, dt); me.vz = damp(me.vz, 0, k, dt); }
  const r = me.ride === "kombi" ? 0.95 : me.ride ? 0.42 : 0.3, ox = me.pos.x, oz = me.pos.z; W.move(me.pos, me.vx * dt, me.vz * dt, r, 1.2); const B = v.bounds; me.pos.x = clamp(me.pos.x, B.x0 + 2, B.x1 - 2); me.pos.z = clamp(me.pos.z, B.z0 + 2, B.z1 - 2); if (W.waterY !== undefined && W.floor(me.pos.x, me.pos.y + 0.3, me.pos.z, 0.2) < W.waterY - 0.35) { me.pos.x = ox; me.pos.z = oz; me.vx = me.vz = 0; } if (me.ride) { const q = hypot(me.pos.x - ox, me.pos.z - oz) / max(dt, 0.001), s = hypot(me.vx, me.vz); if (q < s * 0.6) { me.vx *= 0.8; me.vz *= 0.8; } }
  const f = W.floor(me.pos.x, me.pos.y, me.pos.z, 0.2); if (me.pos.y - f < 0.45 && me.vy <= 0) { me.pos.y = f > me.pos.y ? damp(me.pos.y, f, 20, dt) : damp(me.pos.y, f, 26, dt); me.vy = 0; } else { me.vy -= 18 * dt; me.pos.y = max(f, me.pos.y + me.vy * dt); if (me.pos.y === f) me.vy = 0; }
  const sp = hypot(me.vx, me.vz); if (me.ride) { R.m.position.copy(me.pos); R.m.rotation.set(0, me.yaw, me.ride === "kolo" ? clamp(me.turn * sp * 0.012, -0.2, 0.2) : 0, "YXZ"); R.m.userData.tick(sp, dt); if ((me.sf = (me.sf || 0) - dt) < 0) { me.sf = me.ride === "kombi" ? 0.2 : 0.35; sfx(me.ride === "kombi" ? "k_motor" : "k_bike", me.pos, me.ride === "kombi" ? 0.4 + sp * 0.03 : min(1, sp / 5)); } } else if (sp > 0.8 && (me.sf = (me.sf || 0) - dt * sp) < 0) { me.sf = 1.35; sfx(save.n % 6 > 2 ? "k_snow" : "k_boot", me.pos, 0.6); }
  me.s.v = me.ride ? 0 : sp; me.s.turn = me.turn;
}

/* ---------- kaj je v bližini ---------- */
function world(dt) {
  G.use = null; if (G.busy) return; const h = hit("use") || hit("jump") || hit("ok") || (hit("fire") && ptr.locked), i = H.i, F = v.farms[i];
  if (H.mode === "wait" && d2(me.pos, F.gate) < 3.2) { G.use = `${key("use")} 🚪 ${L(STEP.knock.n)}`; if (!G.sg) { G.sg = 1; say(LINES.gate, 1); } if (h) { if (me.ride) toggleRide(); G.sg = 0; v.sign(i, false); H.begin(); return; } }
  if (H.mode === "walk" && H.station && d2(me.pos, H.station) < 1.15 && !G.cut) { H.begin(); return; }
  if (save.eve && d2(me.pos, v.home) < 2.8) { G.use = `${key("use")} 🛏️ ${tr("SPAT", "GO TO BED")}`; if (h) return sleep(); }
  for (const [k, p, ic, n] of [["t", v.shop, "🛒", tr("TRGOVINA", "SHOP")], ["k", v.smith, "⚒️", tr("KOVAČ", "BLACKSMITH")]]) if (d2(me.pos, p) < 2.6) { G.use = `${key("use")} ${ic} ${n}`; if (h) return shop(k); }
  if (!G.use) for (const A of beasts) if (A.an === PP.animateDog && d2(A.pos, me.pos) < 1.7) { G.use = `${key("use")} 🐶 ${tr("POBOŽAJ", "STROKE IT")}`; if (h) { me.yaw = yawOf(A.pos.x - me.pos.x, A.pos.z - me.pos.z); me.pet = 1.6; A.act = "wag"; A.t = 5; A.go = null; A.yaw = yawOf(me.pos.x - A.pos.x, me.pos.z - A.pos.z); sfx("k_bark", A.pos, 0.6); say(LINES.tapdog, 0); } }
  if (!G.use && H.mode === "walk") for (const k in fam) { const A = fam[k]; if (A.vis && A.free && d2(A.pos, me.pos) < 1.9) { G.use = `${key("use")} 💬`; if (h) { A.s.act = "talk"; A.tk = 4; say(FARMS[H.i].talk, 2); } break; } }
  if (me.pet > 0) { me.pet -= dt; me.s.act = "reach"; me.s.hy = 0.55; me.vx = me.vz = 0; } else if (me.s.act === "reach") me.s = { v: me.s.v };
}
/* ---------- ljudje in živali ---------- */
function stepFolk(A, dt) { if (!A.path) return; const p = A.path; if (d2(A.pos, me.pos) < 2.2) { A.s = { act: "wave", smile: 1 }; const y = yawOf(me.pos.x - A.pos.x, me.pos.z - A.pos.z); A.yaw += angDiff(A.yaw, y) * min(1, dt * 5); return; } const i = A.u % p.length, q = p[i], dx = q[0] - A.pos.x, dz = q[1] - A.pos.z, l = hypot(dx, dz); if (l < 0.5) { A.u++; if (A.u % p.length === 0) p.reverse(); return; } A.yaw += angDiff(A.yaw, yawOf(dx, dz)) * min(1, dt * 4); A.pos.x += dx / l * 1.15 * dt; A.pos.z += dz / l * 1.15 * dt; A.pos.y = damp(A.pos.y, W.floor(A.pos.x, A.pos.y + 0.4, A.pos.z, 0.2), 12, dt); A.s = { v: 1.15, act: "carry" }; }
function drawA(A, dt, near) { const c = views[0].cam, d = hypot(A.pos.x - c.position.x, A.pos.z - c.position.z); A.m.visible = A.vis && d < 75; if (!A.m.visible) return; A.m.position.copy(A.pos); A.m.rotation.set(0, A.yaw, 0, "YXZ"); if (d > 32 && !near) { A.sk = ((A.sk || 0) + 1) % 3; if (A.sk) return; dt *= 3; } const s = A.s; if (A.tk > 0) { A.tk -= dt; if (A.tk <= 0) s.act = ""; } if (A !== me && (A.free || !near) && !A.path && d2(A.pos, me.pos) < 6 && !s.v) s.look = clamp(angDiff(A.yaw, yawOf(me.pos.x - A.pos.x, me.pos.z - A.pos.z)), -1.1, 1.1); PP.animatePerson(A.m, s, dt); }
function stepBeast(A, dt) {
  const c = views[0].cam, d = hypot(A.pos.x - c.position.x, A.pos.z - c.position.z), hen = A.an === PP.animateHen; A.m.visible = d < (hen ? 38 : 60) && !G.noB; if (!A.m.visible) return; const dm = d2(A.pos, me.pos); A.t -= dt;
  if (A.go) { const dx = A.go.x - A.pos.x, dz = A.go.z - A.pos.z, l = hypot(dx, dz), sp = A.go.f ? 2.4 : hen ? 0.45 : 0.9; if (l < 0.08 || A.t < -6) { A.go = null; A.act = pick(A.acts); A.t = rnd(3, 9); } else { const x = A.pos.x, z = A.pos.z; A.yaw += angDiff(A.yaw, yawOf(dx, dz)) * min(1, dt * 6); W.move(A.pos, -sin(A.yaw) * sp * dt, -cos(A.yaw) * sp * dt, 0.12, 0.3); if (hypot(A.pos.x - x, A.pos.z - z) < sp * dt * 0.3) A.go = null, A.act = pick(A.acts), A.t = rnd(2, 5); A.pos.y = damp(A.pos.y, W.floor(A.pos.x, A.pos.y + 0.25, A.pos.z, 0.1), 14, dt); A.s = { v: sp }; } }
  if (!A.go) { A.s = { v: 0, act: A.act, look: dm < 6 ? clamp(angDiff(A.yaw, yawOf(me.pos.x - A.pos.x, me.pos.z - A.pos.z)), -1, 1) : 0 }; if (hen && dm < 1.1 && H.mode !== "step") { const a = atan2(A.pos.x - me.pos.x, A.pos.z - me.pos.z); A.go = { x: A.pos.x + sin(a) * 1.6, z: A.pos.z + cos(a) * 1.6, f: 1 }; A.t = 0; sfx("k_cluck", A.pos); } else if (A.t < 0) { if (Math.random() < 0.5 && A.act !== "sleep" && A.act !== "lie") { const a = rnd(0, TAU), r = rnd(0.2, A.r); A.go = { x: A.h.x + cos(a) * r, z: A.h.z + sin(a) * r }; A.t = 0; } else { A.act = pick(A.acts); A.t = rnd(4, 11); if (A.act === "crow" && d < 30) sfx("k_rooster", A.pos, 0.5); } } }
  A.m.position.copy(A.pos); A.m.rotation.set(0, A.yaw, 0, "YXZ"); if (d > 20 && (A.sk = !A.sk)) return; A.an(A.m, A.s, d > 20 ? dt * 2 : dt);
}

/* ---------- meniji ---------- */
const stop = () => { G.mode = "pause"; ptr.wantLock = false; unlock(); HA.play(false); };
function resume() { Menu.hide(); HA.play(true); G.mode = "play"; ptr.wantLock = true; ptr.lost = false; lock(); }
function pause() {
  if (G.mode !== "play") return; stop(); const row = () => { Menu.show(`<h2>⏸️ ${tr("PREMOR", "PAUSED")}</h2><div class="row">${btn("r", "cont", "▶️", "pri")}${btn("m", save.all ? "all" : "fast", save.all ? "🐢" : "🐇")}${btn("s", "set", "⚙️")}${btn("q", "home", "🏠")}</div>${controlsHTML()}`, (a) => { if (a === "r") resume(); else if (a === "m") { save.all = !save.all; store(); row(); Menu.pick('[data-a="m"]'); } else if (a === "s") settings(row); else home(); }, resume, "mid"); }; row();
}
function settings(back, f) {
  const yn = (x) => (x ? tr("DA", "YES") : tr("NE", "NO")), row = (a, ic, t, x) => `<button data-a="${a}">${ic}&ensp;${t}: <b>${x}</b></button>`;
  Menu.show(`<h2>⚙️ ${tr("NASTAVITVE", "SETTINGS")}</h2><div class="col">${row("d", save.all ? "🐢" : "🐇", tr("DELO", "WORK"), save.all ? tr("VSE KORAKE", "EVERY STEP") : tr("HITRO", "QUICK"))}${row("g", "🗣️", tr("GOVOR", "VOICE"), save.voice + " / 9")}${row("v", "🔔", tr("ZVOKI", "SOUNDS"), save.vol + " / 10")}${row("m", "🎵", tr("GLASBA", "MUSIC"), yn(save.music))}${row("s", "👀", tr("HITROST POGLEDA", "LOOK SPEED"), save.sens + " / 10")}${row("i", "↕️", tr("OBRNI GOR–DOL", "INVERT UP–DOWN"), yn(save.inv))}${btn("b", "back", "◀", "pri")}</div>`, (a) => { if (a === "b") return back(); if (a === "d") save.all = !save.all; if (a === "s") save.sens = save.sens % 10 + 1; if (a === "i") save.inv = !save.inv; if (a === "g") { save.voice = save.voice >= 9 ? 0 : save.voice + 3; hush(); say(LINES.title, 2); } if (a === "v") { save.vol = (save.vol + 1) % 11; setVol(); } if (a === "m") save.music = !save.music; store(); settings(back, a); }, back, "mid"); Menu.pick(`[data-a="${f || "d"}"]`);
}
const started = () => save.tale || save.n > 0 || !!save.cur;
function home() {
  G.mode = "menu"; G.pickH = false; ptr.wantLock = false; unlock(); HA.play(false); HA.reset(); hush(); later.length = 0; G.cut = null; G.busy = false; G2.hide = 0; if (!v) return; if (H.prompt !== undefined) newDay(true); G.time = 0.2; v.setTime(0.2, true); music.mood = 0;
  if (!save.seen) { Menu.show(`<h2>🏡 ${tr("ZA STARŠE", "FOR PARENTS")}</h2><p>${L(LINES.parents)}</p>${btn("ok", "parents", "👍", "pri")}`, () => { save.seen = true; store(); home(); }, null, "mid"); say(LINES.parents, 2); return; }
  const cont = started(); Menu.show(`<h2>${tr("MESAR<br>NA KOLINAH", "THE VILLAGE<br>BUTCHER")}</h2>${!cont ? "" : `<p style="font-weight:850;font-size:1.6em">💶 ${save.money} &nbsp; 🏠 ${save.n + (save.eve ? 1 : 0)} &nbsp; ⭐ ${save.st}${save.won ? " &nbsp; 🏪" : ""}</p>`}<div class="col">${cont ? btn("go", "cont", "▶️", "pri", 'style="font-size:2em"') + btn("new", "fresh", "🌱") : btn("new", "play", "▶️", "pri", 'style="font-size:2.2em"')}${btn("s", "set", "⚙️")}${btn("c", "ctl", "🎮")}</div><p class="w" id="padl">${padLine()}</p>`, (a) => { if (a === "go") go(); else if (a === "new") { if (cont) ask(); else heroes(); } else if (a === "s") settings(home); else if (a === "c") Menu.show(`<h2>🎮 ${tr("TIPKE", "CONTROLS")}</h2>${controlsHTML()}${btn("b", "back", "◀", "pri")}`, home, home, "mid"); });
}
function ask() { say(LINES.reset, 2); Menu.show(`<h2>🌱</h2><p>${L(LINES.reset)}</p><div class="row">${btn("n", "no", "", "pri")}${btn("y", "yes")}</div>`, (a) => { if (a === "n") return home(); Object.assign(save, { money: 0, n: 0, own: {}, cur: null, eve: false, tale: false, won: false, tot: 0, st: 0 }); store(); newDay(true); heroes(); }, home, "mid"); }
function heroes() { G.pickH = true; butchers.forEach((b) => (b.gl = 1)); say(LINES.who, 2); Menu.show(`<div><h2>${tr("KDO BO MESAR?", "WHO WILL BE THE BUTCHER?")}</h2></div><div class="skins">${PP.LOOKS.map((h, k) => `<button data-a="${k}" data-k="${k}" class="${k === save.who ? "pri0" : ""}" style="--pc:${COL[k]}" ${sayAttr(pair(LOOKN[k]))}>${L(h.n)}</button>`).join("")}</div>`, (a) => { setHero(+a); G.pickH = false; pace(); }, home, "lob", (b) => { G.hk = +b.dataset.k; }); Menu.pick(`[data-a="${save.who}"]`); }
function pace() { say(LINES.mode, 2); Menu.show(`<h2>🔪</h2><p>${L(LINES.mode)}</p><div class="row">${btn("1", "all", "🐢", "pri", 'style="font-size:2em"')}${btn("0", "fast", "🐇", "", 'style="font-size:2em"')}</div>`, (a) => { save.all = a === "1"; store(); go(); }, heroes, "mid"); }
function go() { G.pickH = false; HA.fade(0); setHero(save.who); newDay(true); restore(); resume(); if (H.mode === "step" || H.mode === "walk") return; if (!save.tale) { save.tale = true; store(); say([LINES.story, LINES.goal, LINES.walk], 2); } else say(save.eve ? LINES.evening : LINES.walk, 2); }

/* trgovina in kovač */
function shop(s, f) {
  if (G.mode === "play") { stop(); say(s === "t" ? LINES.shop : LINES.smith, 2); const p = s === "t" ? v.shop : v.smith, A = folk[s === "t" ? 0 : 1]; A.s = { act: "talk", smile: 1 }; A.tk = 5; G.shopA = A; me.yaw = yawOf(A.pos.x - me.pos.x, A.pos.z - me.pos.z); me.vx = me.vz = 0; me.s = {}; shot(V(A.pos.x - 1.5, A.pos.y + 1.55, A.pos.z + 2.9), V(A.pos.x - 0.75, A.pos.y + 1.05, A.pos.z), 42, true); } G.shop = s;
  const l = SHOP.filter((x) => x.s === s), close = () => { G.shop = null; free(); me.cy = me.yaw; resume(); }; Menu.show(`<h2>${s === "t" ? "🛒 " + tr("TRGOVINA", "SHOP") : "⚒️ " + tr("KOVAČ", "BLACKSMITH")}</h2><p style="font-size:1.9em;font-weight:900;color:#ffe07a">💶 ${save.money}</p><div class="shop">${l.map((x) => { const own = !!save.own[x.id]; return `<button data-a="${x.id}" class="${x.id === "mesnica" ? "big " : ""}${own ? "own" : save.money < x.c ? "no" : ""}" ${sayAttr(x.t)}><i>${x.ic}</i><b>${L(x.n)}</b><em>${own ? "✅" : x.c + " €"}</em></button>`; }).join("")}</div><p class="desc" id="desc"></p>${btn("x", "back", "◀", f ? "" : "pri")}`, (a) => { if (a === "x") return close(); const x = SHOP.find((q) => q.id === a); if (save.own[a]) return say(x.t, 2); if (save.money < x.c) { sfx("k_no"); return say(LINES.poor, 2); } save.money -= x.c; save.own[a] = 1; store(); sfx("k_coin"); sfx("k_done"); if (rides[a]) { rides[a].m.visible = true; rides[a].pos.set(me.pos.x + 2.5, W.H(me.pos.x + 2.5, me.pos.z + 2.4), me.pos.z + 2.4); rides[a].m.rotation.set(0, PI / 2, 0); } if (a === "mesnica") { G.shop = null; Menu.hide(); return ending(); } say(rides[a] ? [LINES.bought, LINES.ride] : LINES.bought, 2); shop(s, a); }, close, "shp", (b) => { const x = SHOP.find((q) => q.id === b.dataset.a), e = document.getElementById("desc"); if (e) e.textContent = x ? L(x.t) : ""; });
  if (f) Menu.pick(`[data-a="${f}"]`);
}
/* papirčki ob odprtju: ena instancirana mreža, pripeta na pročelje */
const CF = Array.from({ length: 170 }, () => ({ p: V(0, 0, 0), v: V(0, 0, 0), r: rnd(0, TAU), w: rnd(2, 7) })), cfO = new THREE.Object3D(); let cfM;
function makeConf() { cfM = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.075, 0.05), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), CF.length); const c = new THREE.Color(), l = ["#ffce3a", "#ff5a4a", "#6cdc5c", "#5aa8ff", "#ff8ad0", "#ffffff"]; CF.forEach((_, i) => cfM.setColorAt(i, c.set(l[i % 6]))); cfM.frustumCulled = false; cfM.visible = false; front.add(cfM); }
function confetti(dt) { if (!dt) { cfM.visible = true; CF.forEach((q) => { q.p.set(rnd(-4.5, 4.5), rnd(3, 11), rnd(-5.5, -1.7)); q.v.set(rnd(-0.3, 0.3), rnd(-1.3, -0.8), rnd(-0.2, 0.2)); }); } CF.forEach((q, i) => { q.p.addScaledVector(q.v, dt); q.p.x += sin(q.r) * 0.4 * dt; q.r += q.w * dt; if (q.p.y < 0.02) q.p.y = rnd(5, 7); cfO.position.copy(q.p); cfO.rotation.set(q.r, q.r * 0.7, 0); cfO.updateMatrix(); cfM.setMatrixAt(i, cfO.matrix); }); cfM.instanceMatrix.needsUpdate = true; }
/* odprtje mesnice: vsa vas pride pred hišo */
function* finale() {
  const p = home0, base = V(p.x, p.y, p.z + 2.55), put = (A, x, z, act) => { A.pos.set(base.x + x, 0, base.z + z); A.pos.y = W.floor(A.pos.x, W.H(A.pos.x, A.pos.z) + 0.5, A.pos.z, 0.2); A.yaw = yawOf(base.x - A.pos.x, base.z - 0.6 - A.pos.z); A.s = { act, smile: 1 }; A.vis = true; A.free = false; };
  yield* trans(() => { if (H.on) H.leave(); G.time = 0.45; v.setTime(0.45, true); v.snowfall(false, true); front.visible = true; me.ride = ""; for (const k in rides) rides[k].m.visible = false; me.m.visible = true; const c = ["ded", "babica", "oce", "mama", "sosed", "fant", "dekle", "veterinar"]; c.forEach((k, i) => { PP.hold(fam[k].m, "R", null); PP.hold(fam[k].m, "L", null); const a = (i % 2 ? 1 : -1) * lerp(0.5, 1.25, (i >> 1) / 3); put(fam[k], sin(a) * 4.6, -2.3 - cos(a) * 2.2, i % 2 ? "clap" : "cheer"); }); fam.fant.pos.x += 0.3; PP.hold(me.m, "R", null); PP.outfit(me.m, { apron: true, gloves: null }); put(me, 0, -1.9, "wave"); me.yaw = 0; music.mood = 3; shot(V(base.x + 4.6, base.y + 2.5, base.z - 11.5), V(base.x, base.y + 1.5, base.z), 46, true); }); confetti(0); yield* (function* () { let k = 0; while (k < 3) { const d = yield; k += d; confetti(d); } })();
  sfx("win"); say([LINES.end1, LINES.end2, LINES.end3], 2); shot(V(base.x - 3.4, base.y + 2.1, base.z - 8.8), V(base.x, base.y + 1.45, base.z), 44); let t = 0, n = 0; while (t < 11 || (talking() && t < 26)) { const dt = yield; t += dt; confetti(dt); if (t > n * 0.7 && n < 20) { n++; sfx("k_star"); } me.s = { act: n % 6 < 3 ? "wave" : "cheer", smile: 1 }; }
}
function ending() { G.cut = finale(); HA.play(true); G.mode = "play"; ptr.wantLock = true; lock(); G.after = () => { save.won = true; store(); stop(); say(LINES.more, 1); Menu.show(`<h2>🏪 ${tr("MOJA MESNICA", "MY BUTCHER'S SHOP")}</h2><p style="font-size:2em;font-weight:900">🎉 ${tr("BRAVO", "WELL DONE")}, ${L(PP.LOOKS[save.who].n)}! 🎉</p><p style="font-size:1.6em;font-weight:850">🏠 ${save.n + (save.eve ? 1 : 0)} &nbsp; ⭐ ${save.st} &nbsp; 💶 ${save.tot}</p><p>${L(LINES.end2)}</p><p>${tr("Zamisel za igro: Andrej", "Game idea: Andrej")}</p>${btn("r", "leave", "▶️", "pri")}`, () => { const e = save.eve; cfM.visible = false; newDay(true); if (!e) restore(); resume(); }, null, "mid"); }; }

/* ---------- glavna zanka ---------- */
function hud(dt) {
  const marks = []; let use = null, pr = null; const walking = CAM.free && !G.busy;
  if (walking) { const mk = (p, i, o = {}) => marks.push({ p: V(p.x, p.y + (o.h || 2.4), p.z), i, c: "q", ...o }); if (H.mode === "walk" && H.station) mk(H.station, H.sic, { edge: true, h: 2.2 }); else if (H.mode === "wait") mk(v.farms[H.i].gate, FARMS[H.i].ic, { edge: true, h: 2.9 }); else if (save.eve) { mk(v.home, "🛏️", { edge: true, h: 2.7 }); if (save.money >= GOAL && !save.own.mesnica) mk(v.shop, "🏪", { edge: true, h: 2.8 }); } if (H.mode !== "walk") { if (d2(v.shop, me.pos) < 45 && !(save.eve && save.money >= GOAL && !save.own.mesnica)) mk(v.shop, "🛒", { h: 2.8 }); if (d2(v.smith, me.pos) < 45) mk(v.smith, "⚒️", { h: 2.8 }); } use = G.use; if (!use && (save.own.kolo || save.own.kombi) && !me.ride && !inYard(me.pos) && H.mode !== "walk" && (G.rt = (G.rt || 0) + dt) < 9) use = `${key("ride")} ${save.own.kombi ? "🚐" : "🚲"}`; }
  else if (!G.cut && !G2.hide) pr = H.prompt; const tl = !walking && H.mode !== "step";
  HA.update(dt, { money: save.money, goal: save.own.mesnica ? -1 : min(1, save.money / GOAL), ph: H.on && (H.mode === "walk" || H.mode === "step") && !G.cut && H.id !== "knock" ? H.phase() : -1, marks: tl ? [] : marks, use, prompt: pr, click: ptr.wantLock && !ptr.locked && inp.dev === "kb" && !G.cut ? tr("KLIKNI ZA MIŠKO", "CLICK TO USE THE MOUSE") : "" }, views[0].cam);
}
function prep() { FX.px(viewPx()); W.view(0, views[0].cam, G.mode === "menu" ? a3.copy(v.spawn) : CAM.free ? me.pos : CAM.a, null); }
let lastT = 0, menuT = 0, amb = 3; function frame(now) { requestAnimationFrame(frame); let dt = (now - lastT) / 1000; lastT = now; if (G.mode === "load" || G.bot) return; if (dt > 0.001 && dt < 0.5) autoQuality(dt * 1000); tick(clamp(dt, 0.001, 0.05)); }
function play(dt) {
  G.t += dt; for (let i = later.length - 1; i >= 0; i--) { const a = later[i]; a.t -= dt; if (a.t <= 0) { later.splice(i, 1); a.fn(); } } G2.begin(views[0].cam, dt); if ((amb -= dt) < 0) { amb = rnd(4, 9); sfx(ambient(save.eve ? "vecer" : "dan"), null, 0.6); }
  if (G.cut) { if (G.cut.next(dt).done) { G.cut = null; const f = G.after; G.after = null; if (f) f(); return; } }
  else { H.step(dt); if (G.mode === "play" && H.mode !== "step" && CAM.free) { walk(dt); world(dt); } } if (G2.hide) G2.begin(views[0].cam, 0);
}
function tick(dt) {
  pollInput(dt, Menu.open || G.mode !== "play"); stepMusic(); stepVoice(); useMenu();
  if (Menu.open) { if (G.mode === "pause" && !G.shop && hit("pause") && !hit("back") && H && !G.after && !save.wonAsk) { if (Menu.cur && Menu.cur.dataset.a === "r") resume(); else Menu.step(); } else Menu.step(); } else if (G.mode === "play") { if (hit("pause") || ptr.lost) { ptr.lost = false; pause(); } else play(dt); }
  if (G.mode === "load") return; useView(0); const c = views[0].cam, live = G.mode === "play" || G.mode === "menu" || G.shop;
  if (G.mode === "menu") { G.t += dt; menuT += dt; menuCam(dt); } else if (live) camera(dt);
  if (live) {
    for (const b of butchers) if (G.mode !== "menu" && b.m !== me.m) b.m.visible = false; if (G.mode !== "menu") { drawMe(dt); } const nr = H.mode === "step"; for (const k in fam) drawA(fam[k], dt, nr); for (const A of folk) { stepFolk(A, dt); drawA(A, dt); } if (G.mode === "menu" || G.shop) H.anim(dt); for (const A of beasts) stepBeast(A, dt); FX.step(dt, W); W.tick(dt); FX.flush();
  }
  if (G.mode === "play") hud(dt); if (!G.noDraw) render(prep);
}
function drawMe(dt) {
  if (me.ride) { const m = me.m; if (me.ride === "kombi") { m.visible = false; return; } m.visible = true; const k = rides.kolo.m; m.position.copy(me.pos).add(a1.set(sin(me.yaw) * 0.22, 0.0, cos(me.yaw) * 0.22)); m.rotation.set(0, me.yaw, k.rotation.z, "YXZ"); k.updateMatrixWorld(true); const s = { act: "sit", seat: 0.86, bend: 0.25, hr: { p: k.localToWorld(V(0.27, 1.03, -0.12)) }, hl: { p: k.localToWorld(V(-0.27, 1.03, -0.12)) } }; PP.animatePerson(m, s, dt); return; }
  me.m.visible = me.vis && !(CAM.free && (me.cn ?? 4) < 0.8); me.m.position.copy(me.pos); me.m.rotation.set(0, me.yaw, 0, "YXZ"); PP.animatePerson(me.m, me.s, dt);
}
function menuCam(dt) {
  const c = views[0].cam, p = v.spawn; c.up.set(0, 1, 0); fam && 0; if (G.pickH) { butchers.forEach((b, k) => { const x = (k - 1.5) * 1.15; b.m.visible = true; b.m.position.set(p.x - x * 1, 0, p.z - 1.2); b.m.position.y = W.floor(b.m.position.x, p.y + 0.5, b.m.position.z, 0.2); b.m.rotation.set(0, PI, 0); b.m.rotation.y = 0; if (b.gl !== 0) { b.gl = 0; PP.outfit(b.m, { apron: true, gloves: null }); } const f = k === G.hk; PP.animatePerson(b.m, { act: f ? "wave" : "", smile: f ? 1 : 0.4 }, dt); }); c.position.set(p.x, p.y + 1.35, p.z - 6.6); c.lookAt(p.x, p.y + 0.72, p.z - 1.2); c.fov = 40; } else { butchers.forEach((b) => { b.m.visible = b.m === me.m; }); const m = me.m, a = 0.42 + sin(menuT * 0.12) * 0.1; m.position.set(p.x, p.y, p.z); m.rotation.set(0, a, 0); PP.outfit(m, { apron: true, gloves: null }); PP.animatePerson(m, { act: (menuT % 9) < 2.4 ? "wave" : "", smile: 0.8 }, dt); c.position.set(p.x + 1.4 - sin(a) * 3.6, p.y + 1.5, p.z - 3.7); c.lookAt(p.x + 1.05, p.y + 1.12, p.z); c.fov = 44; } c.updateProjectionMatrix();
}
document.addEventListener("visibilitychange", () => { if (document.hidden) { hush(); pause(); } }); window.addEventListener("blur", () => { if (usesKb()) pause(); });
const padl = () => { const p = document.getElementById("padl"); if (p) p.innerHTML = padLine(); }; window.addEventListener("gamepadconnected", padl); window.addEventListener("gamepaddisconnected", () => { if (minp.dev === "pad") pause(); padl(); });
if (/[?&]test\b/.test(location.search) && location.hostname === "localhost") window.__g = { G, me, fam, folk, beasts, CAM, save, store, tick, home, go, resume, pause, shop, sleep, place, setHero, ending, newDay, restore, Menu, HA, G2, minp, views, scene, THREE, renderer, PP, rides, talking, inYard, toggleRide, music, get H() { return H; }, get v() { return v; }, get front() { return front; } };
(async () => { try { await load(); G.mode = "menu"; home(); } finally { window.ready = true; if (window.__g) window.__rdy = performance.now() | 0; } })(); requestAnimationFrame(frame);
