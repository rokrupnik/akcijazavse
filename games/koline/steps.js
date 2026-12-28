/* ===========================================================
   MESAR NA KOLINAH — delo pri hiši. Vsak korak je generator: vsako
   sličico dobi dt, nariše vodila (G2) in pove, kaj dela mesar.
   Prizor pred vsakim korakom postavi stage(k), zato se igra lahko
   nadaljuje pri kateremkoli koraku.
   x, z v krajevnih merah dvorišča (neprezrcaljeno): z proti cesti.
   =========================================================== */
import { THREE, TAU, V, clamp, damp, lerp, smooth, rnd, angDiff, inp, save, scene, sfx, hit, held, rumble, music } from "../sokol/core.js";
import * as FX from "../sokol/fx.js";
import * as PP from "./people.js";
import { crates, feast, fatPot, stool, podium } from "./extras.js";
import { G2, HA, L } from "./ui.js";
import { say, talking } from "./voice.js";
import { STEP, ORG, BOWLS, CUT, PLACES, FARMS, PAY, TIP, LINES } from "./data.js";
const { sin, cos, PI, abs, min, max, hypot, atan2 } = Math, UP = V(0, 1, 0), DN = V(0, -1, 0), a1 = V(0, 0, 0), a2 = V(0, 0, 0), a3 = V(0, 0, 0), q1 = {}, q2 = {}, q3 = {};
const BLOOD = "#6e1016", WATER = "#8fb3c0", TEA = "#b5651d";

/* vrstni red; hiši z garanjem imata polivanje, smolo in strganje namesto odiranja */
const ORDER = ["knock", "tea", "wash", "dress", "sharp", "fire", "lead", "stun", "bleed", "stirb", "lines", "peel", "resin", "pour", "scrape", "hoist", "open", "organs", "rinse", "vet", "head", "saw", "cuts", "sort", "grind", "mix", "krv", "pec", "ocv", "clean", "lunch", "pay"];
const PH = { knock: 0, tea: 0, wash: 0, dress: 0, sharp: 0, fire: 0, lead: 1, stun: 1, bleed: 1, stirb: 1, lines: 2, peel: 2, pour: 2, resin: 2, scrape: 2, hoist: 3, open: 3, organs: 3, rinse: 3, vet: 3, head: 3, saw: 4, cuts: 4, sort: 4, grind: 5, mix: 5, krv: 5, pec: 5, ocv: 5, clean: 6, lunch: 6, pay: 6 };
/* koraki, ki jih pri hitri igri naredijo domači */
const HELPED = { wash: 1, sharp: 1, fire: 1, stirb: 1, rinse: 1, vet: 1, head: 1, grind: 1, mix: 1, pec: 1, ocv: 1, clean: 1 };
/* postaje, do katerih mesar hodi */
const WALK = { tea: [-3.2, 6.0], wash: "wash", sharp: "sharpen", fire: "stir", lead: [4.2, 2.6], lines: "skin", resin: "scald", hoist: "hoist", saw: "open", cuts: [-3.9, -9.4], grind: [1.0, -11.0], ocv: "stir", clean: "broom", lunch: "eat" };
const DAY = { knock: 0.02, tea: 0.05, lead: 0.12, stun: 0.16, lines: 0.24, resin: 0.24, hoist: 0.34, cuts: 0.5, grind: 0.58, ocv: 0.62, lunch: 0.68 };
export const stepsOf = (scald) => ORDER.filter((s) => (scald ? s !== "lines" && s !== "peel" : s !== "pour" && s !== "resin" && s !== "scrape"));

/* ---- vnos: smer na zaslonu (x desno, y dol), palčka, tipke ali miška ---- */
const vm = { x: 0, y: 0, mx: 0, my: 0, r: 0 };
export function readV(dt) {
  const k = 0.5 / max(dt, 0.004); vm.mx = lerp(vm.mx, inp.dx * k, 0.4); vm.my = lerp(vm.my, inp.dy * k, 0.4); if (hypot(vm.mx, vm.my) < 0.05) vm.mx = vm.my = 0;
  vm.x = inp.mx + inp.sx + vm.mx; vm.y = -inp.my + inp.sy + vm.my; const l = hypot(vm.x, vm.y); if (l > 1.6) { vm.x *= 1.6 / l; vm.y *= 1.6 / l; } vm.r = min(l, 1.6);
}
const press = () => hit("ok") || hit("jump") || hit("fire") || hit("use"), hold_ = () => held("jump") || held("ok") || held("fire") || held("use");

export function createHouse(X) {
  const { v, me, fam, shot, pigs, cars, dyn } = X, W = v.W, H = { on: false, id: "", k: 0, prompt: null, busy: false, stars: [], steps: [] };
  /* ---------- predmeti (en komplet, seli se s hiše na hišo) ---------- */
  const T = {}, add = (n, o) => { T[n] = o; o.visible = false; dyn.add(o); return o; };
  for (const n of ["blood", "bw0", "bw1", "mince"]) add(n, PP.tool("bowl")); add("tray", PP.tool("tray")); add("grinder", PP.tool("grinder")); add("stuffer", PP.tool("stuffer")); add("log", new THREE.Group()); add("tin", PP.tool("tin"));
  const tools = {}; for (const n of ["knife", "skinner", "steel", "pistol", "saw", "bellscraper", "bucket", "ladle", "spoon", "mug", "broom", "tin", "bag"]) tools[n] = PP.tool(n); const mug2 = PP.tool("mug"), spoon2 = PP.tool("spoon"); PP.fill(mug2, 0.8, TEA); PP.fill(tools.mug, 0.85, TEA); PP.fill(tools.bucket, 0.8, WATER);
  const cr = crates(); for (const k in cr) add("c_" + k, cr[k]); add("feast", feast()); add("fat", fatPot()); add("stool", stool()); add("podium", podium()); add("koza", PP.piece("koza")); add("glava", PP.piece("glava")); add("mleto", PP.piece("mleto")); add("kocke", PP.piece("kocke")); add("kasa", PP.piece("kasa")); add("strewn", new THREE.Group());
  const orgs = {}; for (const o of PP.ORGANS) orgs[o.id] = add("o_" + o.id, PP.organ(o.id)); const rope = PP.ropeLine(0.0095); rope.visible = false; dyn.add(rope); const rope2 = PP.ropeLine(0.0095); rope2.visible = false; dyn.add(rope2); const stB = PP.stream("#8c1c20"), stW = PP.stream(WATER); dyn.add(stB, stW);
  const grow = { krv: PP.growSausage("krvavica"), pec: PP.growSausage("pecenica") }; for (const k in grow) { grow[k].set(0); T.stuffer.add(grow[k]); const nz = T.stuffer.userData.nozzle; if (nz) grow[k].position.copy(nz.isObject3D ? nz.position : V(...(nz.toArray ? nz.toArray() : nz))); }
  /* klobase na palici */
  const rackG = add("rack", new THREE.Group()), rackL = []; for (let i = 0; i < 14; i++) { const s = PP.sausage(i < 7 ? "krvavica" : "klobasa"); if (i >= 7) { s.traverse((o) => { if (o.isMesh) o.material = o.material; }); } s.rotation.set(PI / 2, 0, 0); s.position.set(-1.25 + i * 0.19, -0.075, 0); rackG.add(s); rackL.push(s); }
  /* polovica na mizi: kosi ležijo tesno skupaj; črte so rezi med njimi [x0, z0, x1, z1, katere kose loči] */
  const LAY = [["glava", -1.08, 0.02, 1.2], ["vrat", -0.74, -0.1, 0], ["plecka", -0.42, 0.02, 0.06], ["kare", 0.0, -0.19, 0], ["file", 0.02, -0.055, 0], ["rebra", 0.0, 0.085, 0], ["slanina", 0.0, 0.33, 0], ["stegno", 0.42, 0.0, 0], ["kraca", 0.74, 0.04, 0], ["noga", 0.95, 0.05, 0]];
  const pcs = {}, meat = add("meat", new THREE.Group()); for (const [id, x, z, r] of LAY) { const p = PP.piece(id); p.position.set(x, 0.002, z); p.rotation.y = r; p.userData.h0 = [x, z, r]; pcs[id] = p; meat.add(p); }
  /* cela polovica: osem odsekov, ki se razmaknejo po rezih; za razvrščanje jih zamenjajo obrezani kosi */
  const secs = {}; for (const id of PP.HALF) { const p = PP.half(id), l = LAY.find((q) => q[0] === id); p.userData.h0 = [l[1], l[2], 0]; secs[id] = p; meat.add(p); }
  const LINE = [[-0.62, -0.3, -0.6, 0.12], [-0.21, -0.32, -0.21, 0.46], [0.215, -0.32, 0.2, 0.46], [-0.2, -0.1, 0.2, -0.1], [-0.2, 0.2, 0.2, 0.2], [0.635, -0.14, 0.64, 0.2], [0.845, -0.08, 0.85, 0.16]];
  const NEAR = { glava: [0], vrat: [0], plecka: [0, 1], kare: [1, 2, 3], file: [1, 2, 3], rebra: [1, 2, 4, 3], slanina: [4, 1, 2], stegno: [2, 5], kraca: [5, 6], noga: [6] };

  /* ---------- kraji ---------- */
  const R = (x, y, z, o = V(0, 0, 0)) => { const f = H.f, c = cos(f.yaw), s = sin(f.yaw), X0 = x * f.mx; return o.set(f.x + X0 * c + z * s, f.y + y, f.z - X0 * s + z * c); }, Y = (a) => H.f.yaw + H.f.mx * a, cam = (ex, ey, ez, ax, ay, az, fov = 42, now) => shot(R(ex, ey, ez), R(ax, ay, az), fov, now);
  const gy = (p) => W.floor(p.x, p.y + 0.35, p.z, 0.15), at = (q) => (typeof q === "string" ? H.f.stand[q] || H.f[q] : (() => { const p = R(q[0], 0, q[1]); p.y = gy(p); return { x: p.x, y: p.y, z: p.z, yaw: q[2] === undefined ? H.f.yaw : Y(q[2]) }; })());
  const put = (A, q, act = "", yaw, o = {}) => { const p = at(q); A.pos.set(p.x, p.y, p.z); A.yaw = yaw === undefined ? p.yaw : yaw; A.vis = true; A.s = { act, ...o }; A.go = null; return A; }, kit = (A, r, l) => { PP.hold(A.m, "R", r || null); PP.hold(A.m, "L", l || null); }, turn = (A, p) => { A.yaw = atan2(-(p.x - A.pos.x), -(p.z - A.pos.z)); };
  const setT = (n, p, yaw = 0, y = 0) => { const o = T[n]; o.position.set(p.x, p.y + y, p.z); o.rotation.set(0, yaw, 0); o.visible = true; return o; }, hideT = (...l) => l.forEach((n) => (T[n].visible = false));
  const has = (id) => { const i = H.steps.indexOf(id); return i >= 0 ? i < H.k : ORDER.indexOf(id) < ORDER.indexOf(H.steps[H.k] || "pay"); };
  const pig = () => pigs[H.pig], car = () => cars[H.pig], hold = (n) => (orgs[n]);
  const REST = { ded: [0, "warm"], babica: [1, "talk"], mama: [4, "warm"], oce: [3, ""], sosed: [2, "talk"], fant: [7, ""], dekle: [7, ""] };
  /* domači: kdor nima dela, stoji na dvorišču */
  function crowd(kids = true) { const f = H.f; for (const k in fam) { const A = fam[k]; kit(A); A.vis = false; } H.who.forEach((k) => { const r = REST[k]; if (!r) return; const p = f.people[r[0]], A = fam[k], d = k === "dekle" ? 0.7 : 0; A.pos.set(p.x + d * f.mx, p.y, p.z); A.pos.y = gy(A.pos); A.yaw = p.yaw; A.s = { act: r[1] }; A.vis = kids || (k !== "fant" && k !== "dekle"); A.free = true; }); }
  const use = (k, q, act, yaw, o) => { const A = fam[k]; A.free = false; return put(A, q, act, yaw, o); };

  /* ---------- prizor pred korakom k ---------- */
  function stage(k) {
    H.k = k; H.id = H.steps[k]; const f = H.f, id = H.id, P = pig(), C = car(), i = H.i; crowd(!(id === "stun" || id === "bleed" || id === "stirb")); for (const n in T) T[n].visible = false; rope.visible = rope2.visible = false; stB.visible = stW.visible = false; pigs.forEach((p) => (p.visible = false)); cars.forEach((c) => (c.visible = false)); kit(me); me.s = {}; me.vis = true; PP.outfit(me.m, { apron: has("dress"), gloves: has("dress") ? X.gloves() : null });
    v.pen(i, has("lead") ? 1 : 0); v.smoke(i, has("fire")); v.sign(i, false); let t = 0; for (const s of H.steps.slice(0, k + 1)) if (DAY[s] !== undefined) t = DAY[s]; X.time(t);
    if (!has("stirb")) { P.visible = true; if (!has("lead")) { const p = f.pen; P.position.set(p.x, p.y, p.z); P.rotation.y = p.yaw + 0.5; H.pg = { act: "root", v: 0 }; PP.pigRope(P, false); } else { P.position.set(f.straw.x, f.straw.y - (has("stun") ? 0 : 0.03), f.straw.z); P.rotation.y = f.straw.yaw; PP.pigRope(P, true); H.pg = has("stun") ? { act: "still", at: 1 } : { act: "held" }; } }
    else if (!has("sort")) {
      C.visible = true; const hung = has("hoist"), sc = f.scald; const o = { peel: has("peel") || (sc && has("scrape")) ? (sc ? 0 : 1) : 0, skinOff: has("peel"), scald: sc && has("scrape") ? 1 : 0, open: has("open") ? 1 : 0, clean: has("rinse") ? 1 : 0, head: !has("head"), split: has("saw") ? 1 : 0, gap: 0.3 };
      if (hung) { C.position.set(f.frame.x, f.frame.y, f.frame.z); C.rotation.y = f.frame.yaw + PI; C.setState({ ...o, pose: "hang", now: true, hookY: f.frame.h, ground: 0 }); }
      else { const q = id === "hoist" ? { x: f.frame.x, y: f.frame.y, z: f.frame.z, yaw: f.frame.yaw + PI } : sc ? f.tub : f.cradle; C.position.set(q.x, q.y, q.z); C.rotation.y = q.yaw; C.setState({ ...o, pose: "back", now: true, ground: f.y - q.y }); }
      C.putOrgans(); C.step(0.001); if (has("organs")) for (const n in C.organs) { C.organs[n].userData.out = true; C.organs[n].visible = false; }
    }
    v.hook(i, id === "hoist" ? 0.12 : 1, true); const bw = f.bowls, bl = (x, z = 0) => { const p = R(3.25 + x, 0, -10.9 + z); p.y = bw.y; return p; };
    if (has("stun") && !has("mix")) { const p = has("stirb") ? bl(0.0, 0.16) : H.bowlAt; if (p) { setT("blood", p, f.yaw); PP.fill(T.blood, has("bleed") ? 0.75 : 0.02, BLOOD); if (has("stirb")) T.blood.scale.setScalar(0.8); else T.blood.scale.setScalar(1); if (has("stirb") && !has("sort") && (id === "organs")) T.blood.visible = false; } }
    if (has("open") && !has("grind")) { setT("bw0", bl(-0.13), f.yaw); setT("bw1", bl(0.55), f.yaw); if (has("stirb") && T.blood.visible) T.blood.visible = false; if (has("organs")) placeOrgans(bl); }
    if (has("head") && !has("sort") && !has("cuts") && id !== "cuts") setT("glava", bl(-0.7).setY(bw.y + 0.002), f.yaw + PI);
    if (has("peel") && !has("lunch")) { const p = R(-2.3, 0, -5.4); p.y = gy(p); setT("koza", p, Y(0.4)); }
    if (has("saw") && !has("sort")) { const m = setT("meat", R(-5.6, f.table.y - f.y, -11.2), f.table.yaw); for (const n in pcs) { const q = pcs[n]; q.visible = true; q.scale.setScalar(1); m.add(q); const [x, z, r] = q.userData.h0; q.position.set(x, 0.002, z); q.rotation.y = r; } for (const n in secs) secs[n].visible = !has("cuts"); if (!has("cuts")) for (const n in pcs) pcs[n].visible = n === "glava"; H.cut = new Set(); if (has("cuts")) LINE.forEach((_, j) => H.cut.add(j)); spread(1, true); C.visible = false; if (id === "cuts" || id === "sort") { H.cr = {}; ["kad", "hlad", "lonec"].forEach((n, j) => { const p = R(-5.6 + (j - 1) * 0.95 * f.mx, 0, -9.95); p.y = gy(p) + 0.12; setT("c_" + n, p, f.yaw); H.cr[n] = p; }); } }
    if (has("sort") && !has("ocv")) { const g = f.grinder; const st = has("mix"); setT(st ? "stuffer" : "grinder", { x: g.x, y: g.y, z: g.z }, g.yaw); const lx = (x, z, y = 0) => { const p = V(g.x + x * cos(g.yaw) + z * sin(g.yaw), g.y + y, g.z - x * sin(g.yaw) + z * cos(g.yaw)); return p; }; H.lx = lx; }
    rackL.forEach((s, j) => (s.visible = j < 7 ? has("krv") : has("pec"))); if (has("krv")) setT("rack", f.rack, f.rack.yaw);
    if (id === "clean" || (has("stirb") && !has("clean"))) { T.strewn.visible = true; H.strew(); }
    if (id === "lunch" || id === "pay") { const b = f.bench; setT("feast", b, b.yaw); let j = 0; H.who.concat(fam.veterinar ? ["veterinar"] : []).slice(0, 7).forEach((n) => { const s = f.bench.seats[[4, 0, 5, 1, 6, 2, 7][j++]]; if (!s) return; const A = fam[n]; A.free = false; A.vis = true; A.pos.set(s.x, f.y, s.z); A.yaw = s.yaw; A.s = { act: "sit", seat: 0.47 }; }); }
  }
  const placeOrgans = (bl) => { let a = 0, b = 0; for (const n in orgs) { const k = ORG[n].to === "k", p = bl(k ? 0.55 : -0.13), j = k ? a++ : b++; const o = setT("o_" + n, p, H.f.yaw + j * 1.3, 0.035 + j * 0.018); o.position.x += sin(j * 2.1) * 0.05; o.position.z += cos(j * 2.1) * 0.05; o.scale.setScalar(0.8); } };
  const spread = (e, now) => { for (const n in pcs) { const p = pcs[n], [x, z] = p.userData.h0; let dx = 0, dz = 0; for (const j of H.cut) { if (j === 0) dx -= x < -0.6 ? 0.07 : 0; if (j === 1) dx -= x < -0.2 ? 0.07 : 0; if (j === 2) dx += x > 0.3 ? 0.07 : 0; if (j === 3) dz -= n === "kare" || n === "file" ? 0.05 : 0; if (j === 4) dz += n === "slanina" ? 0.07 : 0; if (j === 5) dx += x > 0.6 ? 0.06 : 0; if (j === 6) dx += x > 0.9 ? 0.06 : 0; } if (H.cut.has(3) && n === "file") dz += 0.02; p.position.x = now ? x + dx : damp(p.position.x, x + dx, 9, e); p.position.z = now ? z + dz : damp(p.position.z, z + dz, 9, e); const c = secs[n]; if (c) { c.position.x = now ? dx : damp(c.position.x, dx, 9, e); c.position.z = now ? dz : damp(c.position.z, dz, 9, e); } } };
  /* slama na dvorišču, ki jo na koncu pometemo */
  { const g = T.strewn, geo = new THREE.BoxGeometry(0.16, 0.005, 0.007), mt = new THREE.MeshStandardMaterial({ color: "#d8b765", roughness: 0.9 }), m = new THREE.InstancedMesh(geo, mt, 130); m.receiveShadow = true; m.frustumCulled = false; g.add(m); const o = new THREE.Object3D(), D = Array.from({ length: 130 }, () => ({ x: rnd(-2.2, 2.4), z: rnd(-1.6, 1.6), a: rnd(0, TAU) })); H.strew = (k = 0) => { D.forEach((d, i) => { R(lerp(d.x, -2.6 + (i % 9) * 0.05, smooth(0, 1, k * 1.4 - (d.x + 2.2) * 0.08)) + 0.5, 0, -7.0 + d.z * (1 - 0.7 * k), o.position); o.position.y = H.f.y + 0.012 + (i % 5) * 0.003; o.rotation.set(0, d.a + k, 0.06); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; }; }

  /* ===========================================================
     OSNOVNE VAJE (generatorji)
     =========================================================== */
  const P = (id, g, k, s) => { const d = STEP[id]; H.prompt = { ic: d.ic, n: L(d.n), s: s === undefined ? L(d.t) : s, g, k }; };
  function* wait(t, fn) { let k = 0; while (k < t) { const dt = yield; k += dt; if (fn) fn(min(1, k / t), dt); } }
  function* hush(mx = 3) { let k = 0; while (k < mx && talking()) k += yield; }
  /* pritiskaj gumb */
  function* taps(id, n, on, each, t0 = "press") { let k = 0, cd = 0; while (k < n) { P(id, t0, n > 1 ? k / n : undefined); const dt = yield; cd -= dt; if (each) each(dt, k); if (cd <= 0 && press()) { k++; cd = n > 1 ? 0.45 : 0; rumble(0.2, 0.3, 60); on && on(k); } } P(id, null, n > 1 ? 1 : undefined, ""); }
  /* sledi črti: pts = seznam točk v prostoru; on(točka, u, dt, hitrost) */
  function* trace(id, pts, o = {}) {
    let u = 0, off = 0, q = 1, sn = 0, len = 0; const n = pts.length - 1; for (let i = 0; i < n; i++) len += pts[i].distanceTo(pts[i + 1]); const sp = (o.sp || 0.3) * (save.own.noz ? 1.35 : 1), at_ = (t, out) => { const f = clamp(t, 0, 1) * n, i = min(n - 1, f | 0); return out.lerpVectors(pts[i], pts[i + 1], f - i); }, pt = V(0, 0, 0), A = {}, B = {}, C = {};
    while (u < 1) {
      P(id, "trace", (o.k0 || 0) + u * (o.k1 || 1)); const dt = yield; at_(u, a1); G2.px(a1, A); for (let e = 0.06; e < 1; e += 0.08) { if (u + e <= 1.05) { G2.px(at_(u + e, a2), B); } else { G2.px(at_(u - e, a3), C); B.x = 2 * A.x - C.x; B.y = 2 * A.y - C.y; } if (hypot(B.x - A.x, B.y - A.y) > G2.u * 0.5) break; } const tl = max(0.01, hypot(B.x - A.x, B.y - A.y)), tx = (B.x - A.x) / tl, ty = (B.y - A.y) / tl; let pu = clamp(vm.x * tx + vm.y * ty, 0, 1.4); const sd = -vm.x * ty + vm.y * tx; pu = max(pu, min(1, vm.r) * 0.3); if (hold_()) pu = max(pu, 0.6);
      u = min(1, u + pu * sp * dt / len); off = damp(off + sd * dt * 3.2, 0, save.own.noz ? 5 : 3.4, dt); off = clamp(off, -1, 1); if (abs(off) > 0.5 && pu > 0.1) q -= dt * 0.28; pt.copy(a1); if (o.on) o.on(pt, u, dt, pu, off); if (pu > 0.1 && (sn -= dt) <= 0) { sfx(o.snd || "k_cut", pt); sn = 0.16; rumble(0.06, 0.12, 60); }
      if (u < 1) { G2.line(pts, u, o.col); const cx = A.x - ty * off * G2.u * 1.5, cy = A.y + tx * off * G2.u * 1.5; G2.dot(cx, cy, 0.5, "#fff"); G2.arrow(A.x + tx * G2.u * 4.6, A.y + ty * G2.u * 4.6, atan2(ty, tx), 1.05); }
    } sfx("k_cutdone", pt); return clamp(q, 0, 1);
  }
  /* vrti v krogu: palčka, miška v krogu ali drži gumb; on(kot, dt, hitrost) */
  function* circle(id, turns, o = {}) {
    let s = 0, la = null, a = 0, sp = 0, ck = 0, lt = 0; const c = {}; while (s < turns * TAU) {
      P(id, "circle", s / turns / TAU); const dt = yield; let d = 0; if (vm.r > 0.35) { const n = atan2(vm.y, vm.x); if (la !== null) { const e = angDiff(la, n); if (abs(e) < 2.4) d = abs(e); } la = n; lt = 0; } else if ((lt += dt) > 0.25) la = null; if (hold_()) d = max(d, 4.6 * dt); d = min(d, 13 * dt * 1.6 + (inp.dev === "pad" ? 0 : 0.5)); sp = damp(sp, d / max(dt, 0.004), 6, dt); const go = min(sp, 11) * dt * (o.fast || 1); s += go; a += go; ck -= go; if (ck <= 0 && go > 0.002) { sfx(o.snd || "k_crank", o.p && o.p()); ck = o.every || 0.8; rumble(0.05, 0.1, 40); } if (o.on) o.on(a, dt, sp, min(1, s / turns / TAU)); const p = o.p && G2.px(o.p(), c); G2.spin(p ? p.x : G2.w * 0.5, p ? p.y : G2.h * 0.5, o.r || 5, a + G2.t * (sp < 1 ? 1.4 : 0));
    } return 1;
  }
  /* izmenično levo–desno (ali gor–dol); beat: krog, ki se zapira (ritem) */
  function* sides(id, n, o = {}) {
    let k = 0, d = 1, t = 0, q = 0, w = 0, rest = 1; const vert = o.axis === "y"; while (k < n) {
      P(id, vert ? "updown" : "sides", k / n); const dt = yield; t += dt; const x = vert ? vm.y : vm.x; if (abs(x) < 0.3) rest = 1; const go = x * d > 0.5 || (press() && t > 0.15); if (o.on) o.on(w = damp(w, -d, 9, dt), k / n, dt);
      const p = o.p ? G2.px(o.p(), {}) : { x: G2.w * 0.5, y: G2.h * 0.52 }, B = o.beat || 0, bt = B ? (t % B) / B : 0; if (B) { G2.ring(p.x, p.y, 2.7, "#fff", 0.3); G2.ring(p.x, p.y, 2.7 + (1 - bt) * 4, bt > 0.72 ? "#7ddc6c" : "#ffce3a", 0.34); } const ar = B ? 8 : 4.5; G2.arrow(p.x + (vert ? 0 : d * G2.u * ar), p.y + (vert ? d * G2.u * ar : 0), vert ? (d > 0 ? PI / 2 : -PI / 2) : d > 0 ? 0 : PI, 1.15);
      if (go && t > 0.12) { q += B ? (bt > 0.62 || bt < 0.14 && t > B ? 1 : 0.45) : 1; k += o.step || 1; d = -d; t = 0; rest = 0; sfx(o.snd || "k_rub", o.p && o.p()); rumble(0.1, 0.2, 60); if (o.hit) o.hit(k, d); }
    } return clamp(q / (n / (o.step || 1)), 0, 1);
  }
  /* očisti vse pike s premikanjem; pts točke v prostoru */
  function* spots(id, pts, o = {}) {
    const S = pts.map((p) => ({ p, l: 1, s: {} })), n = S.length; let x = G2.w * 0.5, y = G2.h * 0.5, sn = 0, left = n; const c = V(0, 0, 0), g = {}; let first = 1;
    while (left) {
      P(id, "trace", 1 - left / n); const dt = yield; for (const s of S) G2.px(s.p, s.s); if (first) { first = 0; x = S[0].s.x; y = S[0].s.y - G2.u * 5; } const sp = G2.u * 30 * dt; x = clamp(x + vm.x * sp, G2.u * 3, G2.w - G2.u * 3); y = clamp(y + vm.y * sp, G2.u * 3, G2.h - G2.u * 3); const live = S.filter((s) => s.l > 0); live.sort((a, b) => hypot(a.s.x - x, a.s.y - y) - hypot(b.s.x - x, b.s.y - y)); const nr = live[0]; if (hold_()) { const l = max(1, hypot(nr.s.x - x, nr.s.y - y)); x += (nr.s.x - x) / l * min(l, sp * 0.8); y += (nr.s.y - y) / l * min(l, sp * 0.8); }
      let sw = 0, w = 0; c.set(0, 0, 0); for (const s of S) { const dd = hypot(s.s.x - x, s.s.y - y) / G2.u, k = 1 / (0.4 + dd * dd); c.addScaledVector(s.p, k); w += k; if (s.l > 0 && dd < 3.4) { s.l -= dt * 3.6; sw = 1; if (s.l <= 0) { left--; sfx("k_plop", s.p); if (o.done) o.done(s.p, 1 - left / n); } } } c.multiplyScalar(1 / w); if (o.on) o.on(c, 1 - left / n, dt, sw); if (sw && (sn -= dt) <= 0) { sfx(o.snd || "k_rub", c); sn = 0.13; }
      for (const s of S) if (s.l > 0) { const b = 1 + 0.12 * sin(G2.t * 5 + s.s.x); G2.dot(s.s.x, s.s.y, 1.15 * b * (0.5 + 0.5 * s.l), o.col || "rgba(255,206,58,.92)"); } G2.ring(x, y, 1.9, "#fff", 0.3); if (nr && hypot(nr.s.x - x, nr.s.y - y) > G2.u * 4) { const a = atan2(nr.s.y - y, nr.s.x - x); G2.arrow(x + cos(a) * G2.u * 4, y + sin(a) * G2.u * 4, a, 0.8); }
    } return 1;
  }
  /* izberi eno od mest: opts [{ p, ic, n, ok }] */
  function* choose(id, opts, o = {}) {
    let k = opts.length >> 1, wr = 0, lock = 0, rest = 1, sh = 0; for (;;) { P(id, "pick", o.k, ""); const dt = yield; sh = max(0, sh - dt); if (o.on) o.on(dt); lock -= dt; const m = vm.x; if (abs(m) < 0.3) rest = 1; if (abs(m) > 0.55 && (rest || lock <= 0)) { const n = clamp(k + Math.sign(m), 0, opts.length - 1); if (n !== k) { k = n; sfx("ui"); } rest = 0; lock = 0.42; }
      opts.forEach((q, i) => { const s = G2.px(q.p, {}), f = i === k, y = s.y + G2.u * (q.dy || -3.4); G2.label(s.x + G2.u * (q.dx || 0) + (f && sh ? sin(sh * 40) * G2.u : 0), y, q.ic + " " + L(q.n), f ? 2.3 : 1.7, f ? "#2a1a00" : "#fff", f ? "#ffce3a" : "rgba(40,24,18,.78)"); if (f) G2.arrow(s.x, s.y - G2.u * (q.dy > 0 ? 3.4 : 7.4), PI / 2, 0.8); if (wr > 1 && q.ok) G2.ring(s.x, s.y, 5, "#7ddc6c", 0.4); });
      if (press()) { if (opts[k].ok) { sfx("k_plop", opts[k].p); return { k, q: wr ? max(0.3, 1 - wr * 0.35) : 1 }; } wr++; sh = 0.4; sfx("k_no"); say(LINES.oops, 2); } }
  }

  /* ===========================================================
     KORAKI
     =========================================================== */
  const kn = (p, dir, act = "cut", o = {}) => { me.s = { act, hy: p.y - me.pos.y, ...o, hr: PP.aim(me.m, "R", p, dir, q1) }; }, dirTo = (x, y, z) => V(x, y, z).normalize(), wd = (x, y, z) => { const a = R(0, 0, 0), b = R(x, y, z); return b.sub(a).normalize(); };
  const lineOn = (C, len, a0, a1_, n = 22, side = 1) => Array.from({ length: n + 1 }, (_, i) => C.point(typeof len === "function" ? len(i / n) : len, typeof a0 === "function" ? a0(i / n) : a0, side, V(0, 0, 0)));
  const S = {
    *knock() {
      const g = H.f.gate; put(me, "gate", ""); cam(1.9, 1.75, 18.0, -0.5, 1.15, 14.2, 44); me.s = { act: "knock" }; yield* wait(0.25); sfx("k_knock", V(g.x, g.y + 1.2, g.z)); yield* wait(1.1); yield* X.trans(() => { stage(1); put(me, [-0.1, 14.2, 0]); use("oce", [-0.75, 12.3, PI], "give", undefined, { smile: 1 }); use("babica", [0.6, 12.0, PI], "wave", undefined, { smile: 1 }); use("fant", [1.45, 12.4, PI], "wave"); cam(1.15, 1.8, 16.6, 0.0, 1.0, 12.3, 40, 1); sfx("k_bark", H.f.dog); });
      fam.oce.s.talk = 1; say(FARMS[H.i].hi, 2); yield* wait(0.7); me.s = { act: "wave", smile: 1 }; yield* hush(4.5); fam.oce.s.talk = 0; yield* wait(0.5); return 1;
    },
    *tea() {
      put(me, [-3.2, 6.0, -0.4], "", undefined, { smile: 0.6 }); kit(me, tools.mug); const b = use("babica", [-3.9, 4.8, PI - 0.5], "give", undefined, { smile: 1 }); kit(b, mug2); const d = use("ded", [-2.4, 4.7, PI + 0.6], "drink"); cam(-1.4, 1.5, 7.3, -3.2, 1.0, 5.3, 40); yield* hush(3); let t = 9; yield* taps("tea", 3, (k) => { t = 0; sfx("k_sip", me.pos); PP.fill(tools.mug, 0.85 - k * 0.27, TEA); }, (dt) => { t += dt; me.s = { act: "drink", w: 1, smile: 0.7, ...(t < 1.1 ? {} : { act: "warm" }) }; b.s.talk = t > 1 ? 0.6 : 0; if (Math.random() < dt * 6) FX.puff(a1.copy(me.pos).setY(me.pos.y + 1.05), "#ffffff", 0.05, 1, 0.3, 0.25); }); PP.fill(tools.mug, 0.85, TEA); yield* wait(0.8); return 1;
    },
    *wash() {
      put(me, "wash", "wash"); const wp = H.f.water; cam(-7.15, 1.7, -3.75, -8.6, 0.68, -5.1, 38); let k = 0; const c = V(wp.x, wp.y + 0.12, wp.z); const q = yield* sides("wash", 8, { p: () => c, snd: "k_slosh", on: (w, kk, dt) => { me.s = { act: "wash", hy: 0.62 }; k += dt; if (Math.random() < dt * 14) FX.puff(a1.set(c.x + rnd(-0.12, 0.12), c.y + 0.05, c.z + rnd(-0.1, 0.1)), "#ffffff", 0.03, 0.5, 0.25, 0.7); } }); return q;
    },
    *dress() {
      put(me, [-6.4, -2.6, PI], ""); me.pos.y = gy(me.pos); cam(-6.0, 1.25, 0.1, -6.4, 0.78, -2.6, 36); const set = (k) => { PP.outfit(me.m, { apron: k > 0, gloves: k > 1 ? X.gloves() : null }); sfx("deliver", me.pos); FX.sparks(a1.copy(me.pos).setY(me.pos.y + 0.9), 14, UP, "#ffe27a", 1.6); }; PP.outfit(me.m, { apron: false, gloves: null }); yield* taps("dress", 2, set, () => { me.s = { act: "", look: 0, smile: 0.7 }; }); me.s = { act: "cheer", smile: 1 }; yield* wait(1.1); return 1;
    },
    *sharp() {
      put(me, "sharpen", "sharpen", H.f.yaw + PI); kit(me, tools.knife, tools.steel); cam(-2.15, 1.35, -6.35, -2.6, 0.98, -8.3, 34); const c = V(me.pos.x, me.pos.y + 1.0, me.pos.z), n = save.own.brus ? 5 : 9; const q = yield* sides("sharp", n, { beat: 0.95, snd: "k_steel", p: () => c, on: () => { me.s = { act: "sharpen", lookP: 0.3 }; }, hit: () => { a1.copy(c); FX.sparks(a1, 5, UP, "#ffe9a0", 1.5); } }); return q;
    },
    *fire() {
      put(me, [7.75, -5.75, -0.5], ""); cam(5.7, 1.75, -4.2, 8.35, 0.72, -6.4, 40); const kt = H.f.kettle, d = R(8.7, 0.36, -6.2); let f = 0, t = 9; me.s = { act: "" }; v.smoke(H.i, false); yield* taps("fire", 4, (k) => { t = 0; f = k / 4; sfx("k_log", d); if (k > 1) v.smoke(H.i, true); for (let i = 0; i < 8; i++) FX.ember && FX.ember(a1.copy(d).add(a2.set(rnd(-0.1, 0.1), rnd(0, 0.15), rnd(-0.1, 0.1)))); }, (dt) => { t += dt; me.s = { act: t < 0.8 ? "give" : "", bend: 0.5, hy: 0.45 }; if (Math.random() < dt * 5) sfx("k_fire", d); for (let j = 0; j < 2; j++) if (Math.random() < dt * 26 * f) FX.puff(a1.set(kt.x + rnd(-0.35, 0.35), kt.y + 0.05, kt.z + rnd(-0.35, 0.35)), "#ffffff", 0.16, 1.7, 0.6, 0.16); }); yield* wait(1.4, (k, dt) => { for (let j = 0; j < 3; j++) if (Math.random() < dt * 30) FX.puff(a1.set(kt.x + rnd(-0.35, 0.35), kt.y + 0.05, kt.z + rnd(-0.35, 0.35)), "#ffffff", 0.18, 1.8, 0.7, 0.16); }); return 1;
    },
    /* prašiča mirno pripeljemo: hodiš počasi, dvakrat postane in ga pobožaš */
    *lead() {
      music.mood = 1; const p = pig(), pth = [R(8.2, 0, 1.7), R(5.1, 0, 1.7), R(3.0, 0, 1.45), R(0.7, 0, 1.1)], cu = new THREE.CatmullRomCurve3(pth), len = cu.getLength(); let u = 0, sp = 0, st = [0.36, 0.7], ph = 0, sn = 0; v.pen(H.i, 1); sfx("k_door", H.f.penGate); PP.pigRope(p, true); const o = use("oce", [6, 2.5], ""), so = use("sosed", [6.6, 0.9], ""); rope.visible = true; const C0 = V(0, 0, 0), f = H.f;
      const place = (dt, act) => { cu.getPointAt(min(1, u), a1); cu.getTangentAt(min(1, u), a2); p.position.set(a1.x, W.floor(a1.x, f.y + 0.3, a1.z, 0.1) + (u > 0.93 ? 0.045 * smooth(0.93, 1, u) : 0), a1.z); const yw = atan2(-a2.x, -a2.z); p.rotation.y += angDiff(p.rotation.y, yw) * min(1, dt * 5); H.pg = { act, v: sp }; const fx = a2.x, fz = a2.z, w = (A, ah, sd, act2) => { const X1 = a1.x + fx * ah - fz * sd, Z1 = a1.z + fz * ah + fx * sd; A.pos.set(X1, 0, Z1); A.pos.y = W.floor(X1, f.y + 0.4, Z1, 0.1); A.yaw = yw; A.s = { ...A.s, v: sp, act: act2 }; }; w(me, 1.75, 0.25, ""); w(o, 0.0, 0.72, sp > 0.05 ? "" : "hold"); w(so, -0.55, -0.72, sp > 0.05 ? "" : "hold"); C0.set(a1.x, f.y + 0.6, a1.z); };
      const ropes = () => { me.m.updateWorldMatrix(true, true); (me.m.userData.handR).getWorldPosition(a1); (p.userData.collar || p.userData.neck).getWorldPosition(a2); rope.set(a1, a2, 0.09); }; place(1, "stand"); let first = 1;
      while (u < 1) {
        P("lead", "walk", u); const dt = yield; const stop = st.length && u >= st[0]; if (stop) { sp = damp(sp, 0, 7, dt); place(dt, sp > 0.06 ? "" : "sniff"); ropes(); if (sp < 0.05) { sfx("k_grunt1", C0); yield* taps("lead", 1, () => {}, (d) => { place(d, "sniff"); ropes(); me.s = { ...me.s, act: "" }; }); let t = 0; while (t < 1.5) { const d = yield; t += d; place(d, "stand"); me.pos.lerp(a3.copy(C0).add(wd(-0.5, 0, 0.75).multiplyScalar(0.95)).setY(me.pos.y), 1); turn(me, C0); me.s = { act: "reach", hy: 0.75, smile: 0.8, v: 0, hr: { p: a3.copy(C0).setY(f.y + 0.83).addScaledVector(wd(0, 0, 1), 0.06 + 0.05 * sin(t * 6)) } }; ropes(); if (Math.random() < d * 4) FX.puff(a1.copy(C0).setY(f.y + 1.1), "#ff9ab0", 0.05, 0.9, 0.5, 0.7); } sfx("k_grunt", C0); st.shift(); } continue; }
        const go = max(vm.r > 0.3 ? min(1, vm.r) : 0, hold_() ? 0.8 : 0), fast = go > 0.98 && inp.now.sprint ? 1.4 : 1; sp = damp(sp, go * 1.0 * fast, 4, dt); u = min(1, u + sp * dt / len); place(dt, sp > 0.05 ? "" : "stand"); ropes(); const e = a3.copy(C0).add(wd(-0.3, 0, 1).multiplyScalar(5.4)).setY(f.y + 2.75); shot(e.clone(), C0.clone().add(wd(-0.7, 0, 0).multiplyScalar(0.6)), 38, first); first = 0; if (sp > 0.2 && (sn -= dt) <= 0) { sfx("k_straw", C0, 0.5); sn = 0.5; } const s = G2.px(a1.copy(me.pos).setY(me.pos.y + 0.2), {}), s2 = G2.px(a2.copy(me.pos).add(wd(-1, 0, 0)).setY(me.pos.y + 0.2), {}); const an = atan2(s2.y - s.y, s2.x - s.x); G2.arrow(s.x + cos(an) * G2.u * 5, s.y + sin(an) * G2.u * 5, an, 1);
      } rope.visible = false; return 1;
    },
    /* omamljanje: pištola se sproži samo na pravem mestu, ko je pri miru */
    *stun() {
      music.mood = 2; const p = pig(), f = H.f, u = p.userData; H.pg = { act: "held" }; put(me, [-0.42, 0.62, PI]); turn(me, R(-0.05, 0, 1.12)); kit(me, tools.pistol); holders(); cam(-1.85, 1.5, 2.35, 0.1, 0.66, 1.02, 34); yield* wait(0.6); const F = V(0, 0, 0), into = V(0, 0, 0), qq = new THREE.Quaternion(), Rx = V(0, 0, 0), Uy = V(0, 0, 0), E = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)], pt = V(0, 0, 0); let x = 0.13, y = 0.09, st = 0, said = 0, q = 0, tm = 0, sT = 0;
      const pose = () => { p.updateWorldMatrix(true, true); u.fore.getWorldPosition(F); u.fore.getWorldQuaternion(qq); into.set(0, 0, 1).applyQuaternion(qq); Rx.set(1, 0, 0).applyQuaternion(qq); Uy.set(0, 1, 0).applyQuaternion(qq); u.eyeR.getWorldPosition(E[0]); u.earL.getWorldPosition(E[1]); u.eyeL.getWorldPosition(E[2]); u.earR.getWorldPosition(E[3]); };
      const right = V(0, 0, 0), up = V(0, 0, 0); let ready = false;
      for (;;) {
        P("stun", ready ? "press" : "trace", ready ? 1 : st, L(ready ? STEP.stun.fire : st > 0.02 ? STEP.stun.still : STEP.stun.t)); const dt = yield; tm += dt; pose(); const cm = X.cam(); right.set(1, 0, 0).applyQuaternion(cm.quaternion); up.set(0, 1, 0).applyQuaternion(cm.quaternion); const mv = a1.set(0, 0, 0).addScaledVector(right, vm.x).addScaledVector(up, -vm.y); let ix = mv.dot(Rx), iy = mv.dot(Uy); const d = hypot(x, y), sl = 0.16 * (1 - 0.92 * smooth(0.085, 0.03, d)); x += ix * dt * sl; y += iy * dt * sl; x = clamp(x, -0.2, 0.2); y = clamp(y, -0.14, 0.2);
        /* igra vodi roko: blizu pravega mesta jo rahlo pritegne */ if (hold_() && d > 0.012) { x -= x / d * dt * 0.09; y -= y / d * dt * 0.09; } const near = smooth(0.09, 0.02, d); x = damp(x, 0, near * 5 * (vm.r < 1.2 ? 1 : 0.3) + (tm > 10 ? 2.5 : 0), dt); y = damp(y, 0, near * 5 * (vm.r < 1.2 ? 1 : 0.3) + (tm > 10 ? 2.5 : 0), dt); const ok = d < 0.02; if (ok && !said) { said = 1; say(STEP.stun.still, 2); q = tm < 12 ? 1 : 0.7; } st = clamp(st + (ok ? dt / 1.1 : -dt * 2), 0, 1); if (ok && st >= 1 && !ready) { ready = true; say(STEP.stun.fire, 2); sfx("k_star"); } if (!ok) ready = false;
        pt.copy(F).addScaledVector(Rx, x).addScaledVector(Uy, y).addScaledVector(into, -0.012 - 0.05 * (1 - near)); me.s = { act: "shoot", hy: 0.7, look: 0, hr: PP.aim(me.m, "R", pt, into, q1) }; const e = E.map((z) => G2.px(z, {})); G2.seg(e[0], e[1], "rgba(255,255,255,.9)", 0.2); G2.seg(e[2], e[3], "rgba(255,255,255,.9)", 0.2); const c = G2.px(F, {}), k = G2.px(pt, {}); G2.ring(c.x, c.y, 1.5 + 0.2 * sin(G2.t * 5), ok ? "#7ddc6c" : "#ffce3a", 0.34); if (st > 0) G2.ring(c.x, c.y, 2.6, "#7ddc6c", 0.42, st); if (!ok) { G2.dot(k.x, k.y, 0.42, "#fff"); const an = atan2(c.y - k.y, c.x - k.x), dd = hypot(c.x - k.x, c.y - k.y); if (dd > G2.u * 2.6) G2.arrow(k.x + cos(an) * G2.u * 0.4, k.y - G2.u * 4.2, an, 0.85); }
        if (press()) { if (ready) break; if (!ok) { sT++; say(sT % 2 ? STEP.stun.t : LINES.slow, 0); } }
      }
      sfx("k_pop", F); rumble(0.8, 0.4, 120); FX.puff(a1.copy(F).addScaledVector(into, -0.05), "#ffffff", 0.07, 0.6, 0.35, 0.5); let at_ = 0; fam.oce.s.act = fam.sosed.s.act = ""; fam.oce.s.hr = fam.oce.s.hl = fam.sosed.s.hr = fam.sosed.s.hl = null; yield* wait(0.8, (k, dt) => { at_ = k; H.pg = { act: "drop", at: k }; me.s = { act: "", lookP: 0.4 }; for (const n of ["oce", "sosed"]) { const A = fam[n], b = wd(0, 0, n === "oce" ? 1 : -1); A.pos.addScaledVector(b, dt * 0.45); A.s.v = 0.2; } }); fam.oce.s.v = fam.sosed.s.v = 0; sfx("k_thud", F, 0.6); sfx("k_straw", F); H.pg = { act: "still", at: 1 }; cam(-1.9, 1.7, 3.4, 0.3, 0.35, 1.1, 40); for (const n of ["oce", "sosed"]) fam[n].s = { act: "bow" }; me.s = { act: "bow" }; yield* wait(1.6); return q || 0.7;
    },
    /* kamera je za mesarjem: roka in nož zakrijeta mesto */
    *bleed() {
      music.mood = 2; const p = pig(), f = H.f; H.pg = { act: "still", at: 1 }; yield; p.updateWorldMatrix(true, true); const N = p.userData.neck.getWorldPosition(V(0, 0, 0)); H.neck = N; put(me, [-0.62, 1.95, -0.7]); me.pos.copy(N).add(wd(0.06, 0, 1).multiplyScalar(0.5)); me.pos.y = gy(me.pos); turn(me, N); me.s = { act: "bleed", knee: 1 }; kit(me, tools.knife); const bp = N.clone().add(wd(-0.42, 0, 0.12).multiplyScalar(0.42)); bp.y = f.y + 0.062; H.bowlAt = bp; setT("blood", bp, f.yaw); T.blood.scale.setScalar(1); PP.fill(T.blood, 0.02, BLOOD); use("babica", "bowl", "", undefined, {}); fam.babica.pos.copy(bp).add(wd(-0.45, 0, -0.89).multiplyScalar(0.72)); fam.babica.pos.y = gy(fam.babica.pos); turn(fam.babica, bp); kit(fam.babica, spoon2); fam.babica.s = { act: "stir", hy: 0.3, knee: 0.7 }; use("oce", "hold", "", 0); fam.oce.pos.copy(R(1.5, 0, 0.1)); fam.oce.pos.y = gy(fam.oce.pos); turn(fam.oce, p.position); fam.oce.s = { act: "hold" };
      cam(-2.45, 1.6, 1.7, -0.1, 0.47, 1.4, 39); const a = wd(0.35, 0, 1), pts = Array.from({ length: 11 }, (_, i) => N.clone().addScaledVector(a, (i / 10 - 0.5) * 0.17).setY(N.y + 0.03 + 0.03 * sin(i / 10 * PI))); const dir = dirTo(0, -0.8, 0).add(wd(0.4, 0, -0.5).multiplyScalar(0.6)).normalize(); const q = yield* trace("bleed", pts, { sp: 0.075, on: (c) => { kn(c, dir, "bleed", { knee: 1 }); } });
      say(STEP.bleed.ok, 2); kit(me, null); let sn = 0; const A = N.clone(), B = bp.clone(); yield* wait(4.2, (k, dt) => { P("bleed", null, k, L(STEP.bleed.ok)); B.y = bp.y + 0.04 + k * 0.05; stB.set(A, B, smooth(0, 0.08, k) * smooth(1, 0.93, k), G2.t, 0.0075); PP.fill(T.blood, 0.03 + k * 0.72, BLOOD); me.s = { act: "hold", hy: 0.4, knee: 1 }; if ((sn -= dt) <= 0) { sfx("k_run", B); sn = 0.36; } fam.babica.s = { act: "stir", hy: 0.28, knee: 0.7, hr: ringHand(bp, G2.t * 3.2, 0.08, 0.1, fam.babica.m, q3) }; }); stB.set(A, B, 0); return q;
    },
    *stirb() {
      music.mood = 2; const f = H.f, bp = H.bowlAt || R(-0.4, 0.062, 1.4); H.bowlAt = bp; setT("blood", bp, f.yaw); PP.fill(T.blood, 0.75, BLOOD); H.pg = { act: "still", at: 1 }; put(me, [-0.62, 1.95, -0.7]); me.pos.copy(bp).add(wd(0.1, 0, 1).multiplyScalar(0.5)); me.pos.y = gy(me.pos); turn(me, bp); kit(me, tools.spoon); use("babica", "bowl", "", undefined, { smile: 0.5 }); fam.babica.pos.copy(bp).add(wd(-0.5, 0, -1).multiplyScalar(0.95)); fam.babica.pos.y = gy(fam.babica.pos); turn(fam.babica, bp); fam.babica.s = { act: "talk" }; cam(-2.75, 1.75, 2.75, -0.45, 0.42, 1.5, 38); const c = bp.clone().setY(bp.y + 0.1); yield* circle("stirb", 7, { snd: "k_slosh", every: 2.6, p: () => c, r: 4.6, on: (a) => { me.s = { act: "stir", hy: 0.3, knee: 1, hr: ringHand(bp, a, 0.09, 0.09) }; } });
      say(STEP.stirb.ok, 2); H.said = 1; kit(me, null); cam(-3.2, 1.8, 4.2, 0.1, 0.5, 1.0, 40); for (const n of ["babica", "oce", "ded"]) fam[n].s = { act: "bow" }; me.s = { act: "bow" }; yield* wait(2.8); return 1;
    },
    *lines() {
      const C = car(), f = H.f; put(me, "skin"); kit(me, tools.skinner); helperAt("oce", "skin2", "hold"); cam(0.55, 2.15, -3.35, -1.0, 0.72, -5.2, 40); const D = DN.clone().add(wd(0, 0, -0.35)).normalize(); let q = 0; const LN = [lineOn(C, (t) => lerp(0.93, 0.05, t), 0), lineOn(C, 0.2, (t) => t * 0.34, 0, 12, H.f.mx > 0 ? -1 : 1), lineOn(C, 0.86, (t) => t * 0.3, 0, 12, H.f.mx > 0 ? -1 : 1)]; for (let i = 0; i < 3; i++) { for (const p of LN[i]) p.y += 0.012; q += yield* trace("lines", LN[i], { sp: i ? 0.3 : 0.46, k0: [0, 0.6, 0.8][i], k1: [0.6, 0.2, 0.2][i], on: (c, u) => { slide(me, [-0.9, -4.36], c, 0.9); kn(c, D); if (!i) C.setState({ peel: 0.05 * u }); } }); yield* wait(0.15); } return q / 3;
    },
    *peel() {
      const C = car(), f = H.f, w = f.mx > 0 ? -1 : 1; put(me, "skin"); const h = helperAt("oce", "skin2", "peel"); cam(1.0, 2.0, -2.7, -0.95, 0.62, -5.1, 40); let k0 = 0.05, k1 = 0.05; const c = V(0, 0, 0), c2 = V(0, 0, 0); yield* sides("peel", 12, { snd: "k_peel", p: () => C.point(0.5, 0.12, w, a3), on: (w_, k, dt) => { k0 = damp(k0, 0.05 + k * 0.95, 4, dt); C.setState({ peel: k0 }); C.point(0.35 + 0.12 * w_, min(0.62, k0 * 0.8), w, c); c.y += 0.03; C.point(0.55 + 0.12 * w_, min(0.62, k0 * 0.8), -w, c2); c2.y += 0.03; me.s = { act: "peel", hy: 0.7, hr: { p: c }, hl: { p: a1.copy(c).add(wd(0.24, -0.02, 0).multiplyScalar(0.24)) } }; h.s = { act: "peel", hy: 0.7, hr: { p: c2 } }; } }); C.setState({ peel: 1 }); yield* wait(0.4); return 1;
    },
    *pour() {
      const C = car(), f = H.f, w = f.mx > 0 ? -1 : 1; put(me, "scald"); kit(me, tools.bucket); helperAt("sosed", "scald2", "pour"); cam(1.35, 2.2, -7.1, 3.45, 0.42, -5.25, 43); const pts = [[0.1, 0.1], [0.3, 0.25], [0.5, 0.1], [0.7, 0.25], [0.9, 0.1], [0.2, -0.25], [0.6, -0.25], [0.85, -0.22]].map(([l, a]) => C.point(l, abs(a), a < 0 ? -w : w)); yield* spots("pour", pts, { snd: "k_pour", col: "rgba(120,200,240,.9)", on: (c, k, dt, sw) => { slide(me, "scald", c, 0.6); me.s = { act: "pour", hy: 1.0, hr: { p: a1.copy(me.pos).setY(me.pos.y + 0.98).addScaledVector(fwd(me), 0.42) } }; const tp = tools.bucket.userData.tip; me.m.updateWorldMatrix(true, true); if (tp && tp.isObject3D) tp.getWorldPosition(a2); else a2.copy(a1); stW.set(a2, c, sw ? 1 : 0.35, G2.t, 0.014); for (let i = 0; i < 2; i++) if (Math.random() < dt * 18) FX.puff(a1.copy(c).add(a3.set(rnd(-0.2, 0.2), 0.05, rnd(-0.2, 0.2))), "#ffffff", 0.16, 1.6, 0.6, 0.2); C.setState({ scald: k * 0.25 }); } }); stW.set(a1, a2, 0); return 1;
    },
    *resin() {
      const C = car(), f = H.f; put(me, "scald"); kit(me, tools.tin); cam(1.35, 2.2, -7.1, 3.45, 0.42, -5.25, 43); const c = V(0, 0, 0); yield* sides("resin", 10, { snd: "k_rub", p: () => C.point(0.5, 0.05, 1, a3), on: (w_, k, dt) => { C.point(clamp(0.1 + k * 0.8, 0, 1), 0.1, 1, c); slide(me, "scald", c, 0.6); me.s = { act: "pour", hy: 0.95, hr: { p: a1.copy(c).setY(c.y + 0.3).addScaledVector(wd(1, 0, 0), 0.07 * w_) } }; for (let i = 0; i < 2; i++) if (Math.random() < dt * 40) FX.puff(a2.copy(c).add(a3.set(rnd(-0.08, 0.08), rnd(0.1, 0.25), rnd(-0.08, 0.08))), "#e0a640", 0.022, 0.5, -0.5, 0.8); } }); return 1;
    },
    *scrape() {
      const C = car(), f = H.f, w = f.mx > 0 ? -1 : 1; put(me, "scald"); kit(me, tools.bellscraper); helperAt("sosed", "scald2", "scrape"); cam(1.35, 2.2, -7.1, 3.45, 0.42, -5.25, 43); const pts = []; for (const [i, a] of [0.05, 0.22, -0.18].entries()) for (let j = 0; j < 5; j++) pts.push(C.point(0.08 + j * 0.2 + (i % 2) * 0.05, abs(a), a < 0 ? -w : w)); const D = DN.clone().add(wd(0.3, 0, -0.4)).normalize(); yield* spots("scrape", pts, { snd: "k_scrape", col: "rgba(90,62,44,.85)", on: (c, k, dt) => { slide(me, "scald", c, 0.6); kn(c, D, "scrape"); C.setState({ scald: 0.25 + k * 0.75 }); } }); C.setState({ scald: 1 }); return 1;
    },
    /* vitel: trup se iz ležečega dvigne na kljuki */
    *hoist() {
      const C = car(), f = H.f; put(me, "hoist"); helperAt("oce", "help", "hold"); cam(2.3, 1.9, -5.6, 5.15, 1.15, -10.5, 44); const n = save.own.vitel ? 4 : 7, wn = R(4.25, 1.25, -10.2); turn(me, wn); C.setState({ pose: "hang" }); let last = 0; yield* circle("hoist", n, { snd: "k_crank", p: () => wn, r: 5, on: (a, dt, sp, k) => { const e = k * 0.899; if (e > last) { C.step(e - last); last = e; } v.hook(H.i, 0.12 + 0.88 * smooth(0, 1, k), true); me.s = { act: "grind", hy: 1.15, hr: { p: a1.copy(wn).addScaledVector(UP, sin(a) * 0.2).addScaledVector(fwd(me), cos(a) * 0.2) } }; } }); C.setState({ pose: "hang", now: true }); C.step(0.01); v.hook(H.i, 1, true); sfx("k_thud", wn); return 1;
    },
    *open() {
      const C = car(), f = H.f; put(me, "open"); step_(5.4, -10.02); kit(me, tools.knife); cam(7.5, 1.95, -8.0, 5.6, 1.45, -10.4, 40); const pts = lineOn(C, (t) => lerp(0.82, 0.12, t), 0); const D = wd(0.15, -0.35, -1); const q = yield* trace("open", pts, { sp: 0.3, on: (c, u) => { kn(c, D, "cut", { look: 0 }); C.setState({ open: 0.05 + 0.25 * u }); } }); kit(me, null); yield* wait(1.1, (k) => { C.setState({ open: 0.3 + 0.7 * smooth(0, 1, k) }); me.s = { act: "reach", hy: 1.2 }; }); return q;
    },
    *organs() {
      const C = car(), f = H.f, bw = f.bowls; pod([3.46, -11.62], f.yaw + PI, 0.42); kit(me, null); const bl = (x) => { const p = R(3.25 + x, 0, -10.9); p.y = bw.y; return p; }, B = [bl(-0.13), bl(0.55)]; if (f.mx < 0) B.reverse(); H.vetIn(); cam(3.55, 2.05, -7.9, 4.15, 1.12, -10.95, 42); let q = 0, i = 0; const list = ["creva", "zelodec", "jetra", "ledvice", "srce", "pljuca"], cnt = { j: 0, k: 0 };
      for (const n of list) {
        const o = orgs[n], src = C.organs[n]; src.getWorldPosition(a1); src.userData.out = true; src.visible = false; const from = a1.clone(), top = R(3.46, 0, -11.12); top.y = bw.y + 0.36; o.visible = true; o.scale.setScalar(1); sfx("k_slosh", from); say(ORG[n].t, 2); yield* wait(0.6, (k) => { o.position.lerpVectors(from, top, smooth(0, 1, k)); o.position.y += sin(k * PI) * 0.2; o.rotation.set(0.35, 0.35 * sin(G2.t * 1.4), 0); carry(o.position); }); const lab = PP.ORGANS.find((x) => x.id === n).n; const kk = BOWLS.map((b, j) => ({ p: a1.copy(B[j]).clone().setY(bw.y + 0.1), ic: b.ic, n: b.n, ok: ORG[n].to === b.id, dy: 4.6, dx: j ? 5.5 : -5.5 }));
        const r = yield* choose("organs", kk, { k: i / 6, s: L(lab), on: () => { o.rotation.set(0.35, 0.35 * sin(G2.t * 1.4), 0); carry(top); const s = G2.px(a2.copy(me.pos).setY(me.pos.y + 1.42), {}); G2.label(s.x, max(G2.u * 7, s.y - G2.u * 2), L(lab), 2.6, "#fff", "rgba(150,46,32,.88)"); } }); q += r.q; const to = B[r.k].clone().setY(bw.y + 0.04 + cnt[ORG[n].to]++ * 0.018); to.x += rnd(-0.05, 0.05); to.z += rnd(-0.05, 0.05); yield* wait(0.35, (k) => { o.position.lerpVectors(top, to, k); o.position.y += sin(k * PI) * 0.12; o.rotation.x = 0.35 * (1 - k); o.scale.setScalar(1 - 0.2 * k); carry(o.position); }); me.s = { act: "" }; i++;
      } return q / 6;
    },
    *rinse() {
      const C = car(), f = H.f, w = 1; put(me, "open"); step_(5.2, -9.55); kit(me, tools.bucket); H.vetIn(); fam.veterinar.pos.copy(R(8.0, 0, -11.0)); fam.veterinar.pos.y = gy(fam.veterinar.pos); turn(fam.veterinar, H.f.frame); cam(7.3, 1.95, -7.4, 5.65, 1.45, -10.4, 42); const pts = [[0.9, 0.18, 1], [0.75, 0.3, -1], [0.6, 0.25, 1], [0.45, 0.3, -1], [0.3, 0.25, 1], [0.15, 0.2, -1], [0.55, 0.02, 1], [0.08, 0.3, 1]].map(([l, a, s]) => C.point(l, a, s)); let e = 0; yield* spots("rinse", pts, { snd: "k_pour", col: "rgba(190,90,84,.85)", on: (c, k, dt, sw) => { me.s = { act: "pour", hy: 1.1, hr: { p: a1.copy(me.pos).setY(me.pos.y + 1.12).addScaledVector(fwd(me), 0.4) } }; me.m.updateWorldMatrix(true, true); const tp = tools.bucket.userData.tip; if (tp && tp.isObject3D) tp.getWorldPosition(a2); else a2.copy(a1); stW.set(a2, c, sw ? 1 : 0.3, G2.t, 0.012); C.setState({ clean: k }); if (sw && Math.random() < dt * 20) FX.puff(a3.copy(c), "#dff0f6", 0.05, 0.5, -0.4, 0.4); } }); stW.set(a1, a2, 0); C.setState({ clean: 1 }); return 1;
    },
    *vet() {
      H.vetIn(); const A = fam.veterinar; put(me, [5.0, -8.5, -PI / 2]); A.pos.copy(R(6.35, 0, -8.5)); A.pos.y = gy(A.pos); turn(A, me.pos); turn(me, A.pos); kit(me, tools.tin); A.s = { act: "", smile: 0.5 }; cam(5.7, 1.5, -5.6, 5.7, 1.05, -8.5, 38); yield* taps("vet", 1, () => {}, () => { me.s = { act: "give", smile: 0.6 }; A.s = { act: "reach", smile: 0.6 }; }); yield* wait(0.5); kit(me, null); kit(A, tools.tin); sfx("k_plop", A.pos); yield* wait(2, (k) => { A.s = { act: k > 0.45 ? "point" : "warm", hy: 1.2, talk: k > 0.5 ? 1 : 0, smile: 1 }; me.s = { act: "" }; if (k > 0.5 && !H.vs) { H.vs = 1; say(STEP.vet.ok, 2); H.said = 1; sfx("k_star"); } }); H.vs = 0; return 1;
    },
    *head() {
      const C = car(), f = H.f; put(me, "open"); me.pos.copy(R(5.2, 0, -10.2)); me.pos.y = gy(me.pos); turn(me, f.frame); kit(me, tools.knife); cam(7.35, 1.5, -8.5, 5.6, 1.05, -10.4, 38); const s0 = f.mx > 0 ? 1 : -1, pts = Array.from({ length: 19 }, (_, i) => { const t = i / 18 * 2 - 1; return C.point(0.015, abs(t) * 0.27, t < 0 ? s0 : -s0, V(0, 0, 0)); }); if (G2.px(pts[0], {}).x > G2.px(pts[18], {}).x) pts.reverse(); const D = wd(0.1, -0.1, -1); const q = yield* trace("head", pts, { sp: 0.24, on: (c) => { kn(c, D, "cut"); } }); C.setState({ head: false }); const g = T.glava, a = pts[9].clone().add(V(0, -0.35, 0)), b = R(2.55, 0, -10.9); b.y = f.bowls.y + 0.002; g.visible = true; kit(me, null); yield* wait(0.9, (k) => { g.position.lerpVectors(a, b, smooth(0, 1, k)); g.position.y += sin(k * PI) * 0.06; g.rotation.set(0, f.yaw + PI, 0); me.s = { act: "carry" }; }); sfx("k_thud", b, 0.5); return q;
    },
    *saw() {
      const C = car(), f = H.f; put(me, "open"); step_(5.45, -9.95); kit(me, tools.saw); const hp = helperAt("oce", "help", "hold"); hp.pos.copy(R(6.5, 0, -10.75)); hp.pos.y = gy(hp.pos); turn(hp, f.frame); hp.s.hy = 1.4; cam(7.6, 1.95, -7.7, 5.75, 1.45, -10.4, 42); const top = C.point(0.96, 0, 1), bot = C.point(0.02, 0, 1), c = V(0, 0, 0), D = wd(0, -0.15, -1); let kk = 0; yield* sides("saw", 12, { axis: "y", snd: "k_saw", step: save.own.zaga ? 2 : 1, p: () => c, on: (w_, k, dt) => { kk = damp(kk, k, 6, dt); c.lerpVectors(top, bot, kk).addScaledVector(UP, 0.07 * w_); kn(c, D, "saw"); C.setState({ split: kk * 0.25, gap: 0.3 }); } }); yield* wait(0.8, (k) => { C.setState({ split: 0.25 + 0.75 * smooth(0, 1, k) }); me.s = { act: "" }; }); sfx("k_thud", c); return 1;
    },
    /* mesar stoji za mizo, kamera ga gleda od spredaj */
    *cuts() {
      const f = H.f, m = T.meat; put(me, "cut2"); pod(); kit(me, tools.knife); camTable(); let q = 0; const fast = !save.all, use_ = fast ? [1, 2, 4] : [0, 1, 2, 3, 4, 5, 6], D = DN.clone().add(wd(0, 0, 0.45)).normalize(); let i = 0; 
      for (const j of use_) { const [x0, z0, x1, z1] = LINE[j], sh = H.shift(j); const pts = TOP[j].map((h, k) => m.localToWorld(V(lerp(x0, x1, k / 12) + sh[0], h + 0.012, lerp(z0, z1, k / 12) + sh[1]))); q += yield* trace("cuts", pts, { sp: 0.3, k0: i / use_.length, k1: 1 / use_.length, col: "#fff", on: (c, u, dt) => { slide(me, "cut2", c, 0.9); kn(c, D); spread(dt); } }); H.cut.add(j); i++; yield* wait(0.3, (k, dt) => spread(dt)); }
      if (fast) LINE.forEach((_, j) => H.cut.add(j)); yield* wait(0.6, (k, dt) => spread(dt)); return q / use_.length;
    },
    *sort() {
      const f = H.f, m = T.meat; put(me, "cut2"); pod(); camTable(1); let q = 0, i = 0; const cnt = {}, all = ["stegno", "slanina", "kare", "glava", "plecka", "rebra", "kraca", "vrat", "noga", "file"], list = save.all ? all : all.slice(0, 5), od = PLACES.map((p) => ({ p: a1.copy(H.cr[p.id]).clone().setY(H.cr[p.id].y + 0.62), ic: p.ic, n: p.n, id: p.id })); od.sort((a, b) => G2.px(a.p, {}).x - G2.px(b.p, {}).x);
      const drop = function* (n, to) { const p = pcs[n], fr = p.position.clone(), e = m.worldToLocal(a1.copy(H.cr[to]).clone().setY(H.cr[to].y + 0.44 + (cnt[to] = (cnt[to] || 0) + 1) * 0.025)); e.x += rnd(-0.08, 0.08); yield* wait(0.45, (k) => { p.position.lerpVectors(fr, e, k); p.position.y = lerp(fr.y, e.y, k) + sin(k * PI) * 0.35; p.scale.setScalar(1 - 0.35 * k); p.rotation.y += 0.05; }); if (cnt[to] > 2) p.scale.setScalar(0.5); };
      for (const n of list) { const p = pcs[n], C0 = PP.CUTS.find((c) => c.id === n), [hx, hz] = [p.position.x, p.position.z]; say(CUT[n], 2); const r = yield* choose("sort", od.map((o) => ({ ...o, ok: o.id === C0.to })), { k: i / list.length, s: L(C0.n), on: () => { p.position.y = damp(p.position.y, 0.3 + 0.02 * sin(G2.t * 3), 8, 0.016); p.position.x = damp(p.position.x, hx * 0.3, 6, 0.016); p.position.z = damp(p.position.z, -0.08, 6, 0.016); p.getWorldPosition(a2); a2.y += 0.06; me.s = { act: "carry", hr: { p: a3.copy(a2).add(wd(0.14, 0, -0.14).multiplyScalar(0.2)) }, hl: { p: V(0, 0, 0).copy(a2).add(wd(-0.14, 0, -0.14).multiplyScalar(0.2)) } }; slide(me, "cut2", a2, 0.8); const s = G2.px(a2.copy(me.pos).setY(me.pos.y + 0.95), {}); G2.label(s.x + G2.u * 17, s.y, L(C0.n), 2.6, "#fff", "rgba(150,46,32,.88)"); } }); q += r.q; me.s = { act: "" }; yield* drop(n, od[r.k].id); i++; }
      if (list.length < all.length) for (const n of all.slice(5)) yield* drop(n, PP.CUTS.find((c) => c.id === n).to); yield* wait(0.5); return q / list.length;
    },
    *grind() {
      const f = H.f, g = T.grinder, u = g.userData; put(me, "grind"); me.pos.copy(H.lx(0.22, 0.85)); me.pos.y = gy(me.pos); turn(me, g.position); me.m.updateMatrixWorld(true); const ot = u.out && u.out.isObject3D ? u.out.getWorldPosition(V(0, 0, 0)) : H.lx(0, 0.2, 0.2); const b = setT("mince", { x: ot.x, y: f.grinder.y, z: ot.z }, f.yaw); b.scale.setScalar(0.62); const mm = setT("mleto", { x: ot.x, y: f.grinder.y + 0.02, z: ot.z }, 0), kk = setT("kocke", H.lx(-0.42, 0.05), 0); setT("tray", H.lx(-0.42, 0.05), f.yaw); kk.position.y += 0.02; mm.scale.setScalar(0.01); cam(1.75, 1.7, -11.55, -0.2, 1.08, -12.45, 36); const gp = V(0, 0, 0); let en = 0; yield* circle("grind", 7, { fast: 1, p: () => u.grab.getWorldPosition(gp), r: 5, on: (a, dt, sp, k) => { u.crank.rotation.x = -a; u.grab.getWorldPosition(gp); me.s = { act: "grind", hy: 1.1, hr: { p: gp } }; mm.scale.setScalar(0.1 + 0.62 * Math.cbrt(k)); kk.scale.setScalar(max(0.05, Math.cbrt(1 - k))); } }); return 1;
    },
    *mix() {
      const f = H.f; put(me, "grind"); hideT("grinder", "stuffer"); const bp = H.lx(0, 0.12), b = setT("mince", { x: bp.x, y: bp.y, z: bp.z }, 0); b.scale.setScalar(1); PP.fill(b, 0.55, BLOOD); const kk = setT("kasa", H.lx(0, 0.12, 0.075), 0); kk.scale.setScalar(0.9); podAt(H.lx(0.08, 0.72), bp, 0.42, 0.24); kit(me, tools.spoon); cam(1.0, 1.75, -11.3, -0.2, 1.0, -12.6, 36); const c = bp.clone().setY(bp.y + 0.1); yield* circle("mix", 7, { snd: "k_slosh", every: 2.4, p: () => c, r: 5, on: (a, dt, sp, k) => { me.s = { act: "stir", hy: 1.0, hr: ringHand(bp, a, 0.05, 0.14) }; kk.rotation.y = -a * 0.6; kk.position.y = f.grinder.y + 0.075 - 0.02 * k; if (Math.random() < dt * 5) FX.puff(a1.copy(c), "#fff", 0.06, 1, 0.3, 0.2); } }); PP.fill(b, 0, BLOOD); return 1;
    },
    *krv() { return yield* stuff_("krv", 0); },
    *pec() { return yield* stuff_("pec", 7); },
    *ocv() {
      const f = H.f, kt = f.kettle; podAt(R(8.35, 0, -5.98), kt, 0.42, 0.24); kit(me, tools.spoon); T.fat.visible = true; T.fat.position.set(kt.x, kt.y + 0.012, kt.z); cam(6.55, 2.2, -6.0, 8.5, 0.98, -6.7, 40); v.smoke(H.i, true); const c = V(kt.x, kt.y + 0.05, kt.z); let sz = 0; yield* circle("ocv", 8, { snd: "k_slosh", every: 3, p: () => c, r: 5.4, on: (a, dt, sp, k) => { me.s = { act: "stir", hy: 1.05, hr: ringHand(c, a, 0.2, 0.06) }; T.fat.userData.tick(dt, 0.4 + sp * 0.4); if ((sz -= dt) <= 0) { sfx("k_sizzle", c); sz = 0.5; } if (Math.random() < dt * 9) FX.puff(a1.copy(c).add(a2.set(rnd(-0.3, 0.3), 0, rnd(-0.3, 0.3))), "#fff4dc", 0.09, 1.1, 0.5, 0.06); } }); return 1;
    },
    *clean() {
      const f = H.f; me.pos.copy(R(2.4, 0, -6.4)); kit(me, tools.broom); cam(0.6, 2.5, -2.4, 0.3, 0.3, -7.0, 42); T.strewn.visible = true; const c = V(0, 0, 0); let kk = 0; yield* sides("clean", 12, { snd: "k_sweep", p: () => c, on: (w_, k, dt) => { kk = damp(kk, k, 4, dt); H.strew(kk); R(lerp(2.6, -1.9, kk), 0, -6.4, me.pos); me.pos.y = gy(me.pos); me.yaw = Y(-0.5); R(lerp(2.0, -2.4, kk), 0.1, -7.0, c); c.y = f.y + 0.03; me.s = { act: "sweep", v: 0 }; if (Math.random() < dt * 10) FX.dust(a1.copy(c), 1, UP, "#d8c9a4", 0.4); } }); return 1;
    },
    *lunch() {
      music.mood = 3; const f = H.f, s = f.bench.seats[3]; me.pos.set(s.x, f.y, s.z); me.yaw = s.yaw; me.s = { act: "sit", seat: 0.47 }; cam(-3.7, 2.1, 10.9, -7.3, 0.85, 7.3, 38); let t = 9; yield* taps("lunch", 4, () => { t = 0; sfx("k_munch", me.pos); }, (dt) => { t += dt; me.s = { act: t < 1 ? "eat" : "sit", seat: 0.47, smile: 1 }; const l = Object.values(fam).filter((A) => A.vis && A.s.seat); l.forEach((A, i) => { const q = (G2.t * 0.35 + i * 0.37) % 1; A.s = { act: q < 0.45 ? "eat" : "sit", seat: 0.47, talk: q > 0.75 ? 1 : 0, smile: 0.8 }; }); }); return 1;
    },
    *pay() {
      music.mood = 3; const f = H.f, F = FARMS[H.i]; const A = use("oce", [-4.3, 7.0, 0], "give", undefined, { smile: 1 }), B = use("babica", [-4.9, 6.2, 0], "clap", undefined, { smile: 1 }); put(me, [-3.0, 7.5, 0]); turn(me, A.pos); turn(A, me.pos); turn(B, me.pos); kit(me, tools.bag); cam(-2.4, 1.6, 10.2, -3.8, 1.0, 6.9, 38); const st = H.star(), tip = st * 10; H.prompt = null; say(STEP.pay.t, 2); yield* hush(3); say(PAY[F.pay], 2); HA.card({ ic: "💶", n: `+ ${F.pay} €`, a: "" }, 3.4); X.pay(F.pay); sfx("k_coin"); yield* wait(0.3); sfx("k_coin"); A.s.talk = 0.8; me.s = { act: "", smile: 1 }; yield* wait(2.6); say(TIP[st], 2); HA.card({ ic: "⭐".repeat(st), n: `+ ${tip} €`, a: "" }, 3.4); X.pay(tip); for (let i = 0; i < st; i++) { sfx("k_star"); yield* wait(0.28); } me.s = { act: "cheer", smile: 1 }; yield* wait(2.4); A.s = { act: "wave", smile: 1, talk: 1 }; say(F.bye, 2); HA.card({ ic: F.ic + " 🎁", n: L(F.n), a: "" }, 3.2); me.s = { act: "wave", smile: 1 }; yield* wait(1); yield* hush(4); return 1;
    },
  };
  function* stuff_(id, off) {
    const f = H.f, g = T.stuffer, u = g.userData, gr = grow[id]; put(me, "grind"); setT("stuffer", f.grinder, f.grinder.yaw); grow.krv.visible = grow.pec.visible = false; u.grab.getWorldPosition(a1); me.pos.copy(H.lx(0.3, 0.85)); me.pos.y = gy(me.pos); turn(me, a1); setT("tray", H.lx(-0.52, 0.02), f.yaw); cam(-1.75, 1.75, -11.05, -0.3, 1.05, -12.65, 40); const gp = V(0, 0, 0); gr.set(0.01); yield* circle(id, save.own.poln ? 4 : 7, { p: () => u.grab.getWorldPosition(gp), r: 5, on: (a, dt, sp, k) => { u.crank.rotation.x = -a; u.grab.getWorldPosition(gp); me.s = { act: "grind", hy: 1.05, hr: { p: gp } }; gr.set(0.02 + 0.98 * k); } }); yield* wait(0.5); return 1;
  }
  /* podij: za mizo (privzeto) ali kjerkoli; h = za koliko se pogrezne */
  const podAt = (p, to, w = 0.42, h = 0) => { p.y = gy(p); me.pos.copy(p); turn(me, to); const o = setT("podium", p, me.yaw, -h); o.scale.set(w, 1, 1); me.pos.y = p.y + 0.34 - h; }, pod = (q, yaw, w = 0.86) => { const p = q ? R(q[0], 0, q[1]) : me.pos.clone(); p.y = gy(p); me.pos.copy(p); if (yaw !== undefined) me.yaw = yaw; setT("podium", p, me.yaw).scale.set(w, 1, 0.9); me.pos.y = p.y + 0.34; };
  const carry = (p) => { me.s = { act: "carry", hr: { p: a3.copy(p).add(wd(0.12, 0, -0.03).multiplyScalar(0.12)) }, hl: { p: V(0, 0, 0).copy(p).add(wd(-0.12, 0, -0.03).multiplyScalar(0.12)) } }; };
  /* višina mesa nad ploščo mize v točki (x, z) */
  const ray = new THREE.Raycaster(), topOf = (x, z) => { let h = 0.02; T.meat.updateMatrixWorld(true); const o = T.meat.localToWorld(V(x, 0.6, z)); ray.set(o, DN); for (const n in secs) { const l = ray.intersectObject(secs[n], false); if (l.length) h = max(h, 0.6 - l[0].distance); } return h; };
  /* enkrat ob nalaganju: žarki čez goste mreže so predragi za sredo igre */ const TOP = LINE.map(([x0, z0, x1, z1]) => Array.from({ length: 13 }, (_, k) => topOf(lerp(x0, x1, k / 12), lerp(z0, z1, k / 12))));
  const camTable = (z) => { cam(z ? -6.1 : -6.45, z ? 2.7 : 2.25, z ? -8.45 : -8.8, -5.6, z ? 0.86 : 1.2, -11.0, z ? 58 : 46); }, fwd = (A) => a2.set(-sin(A.yaw), 0, -cos(A.yaw)).clone(), ringHand = (c, a, r, h, m = me.m, q = q2) => { q.p = (q.p || V(0, 0, 0)).set(c.x + cos(a) * r, c.y + h + 0.13, c.z + sin(a) * r); PP.aim(m, "R", a3.set(c.x + cos(a) * r, c.y + h - 0.03, c.z + sin(a) * r).clone(), a1.set(cos(a) * 0.15, -1, sin(a) * 0.15).clone(), q); return q; };
  /* mesar se ob dolgi mizi ali trupu premika za nožem */
  const slide = (A, key_, c, k) => { const s = at(key_), d = wd(1, 0, 0), t = clamp((c.x - s.x) * d.x + (c.z - s.z) * d.z, -0.75, 0.75) * k; A.pos.x = lerp(A.pos.x, s.x + d.x * t, 0.12); A.pos.z = lerp(A.pos.z, s.z + d.z * t, 0.12); };
  const helperAt = (k, q, act) => use(k, q, act);
  /* mesar na pručki pred visečim trupom */
  const step_ = (x, z) => { const p = R(x, 0, z); p.y = gy(p); me.pos.copy(p); turn(me, H.f.frame); const d = fwd(me); p.addScaledVector(d, 0.08); setT("stool", p, me.yaw); me.pos.y = p.y + 0.55; };
  function holders() { const f = H.f, p = pig(); [["oce", 1], ["sosed", -1]].forEach(([k, s], i) => { const A = use(k, [0.62, 1.1 + s * 0.68, s > 0 ? 0 : PI], "hold"); turn(A, a1.copy(p.position).add(wd(0, 0, 0.0001))); A.yaw = Y(s > 0 ? 0 : PI); A.s = { act: "hold", hy: 0.6, hr: { p: R(0.62 - s * 0.18, 0.7, 1.1 + s * 0.17) }, hl: { p: R(0.62 + s * 0.18, 0.7, 1.1 + s * 0.17) } }; }); }
  H.holders = holders; H.shift = (j) => { let x = 0, z = 0; for (const i of H.cut) { if (i === 1 && j === 0) x -= 0.07; if (i === 2 && j === 5) x += 0.07; if (i === 2 && j === 6) x += 0.07; if (i === 5 && j === 6) x += 0.06; } return [x, z]; };
  H.vetIn = () => { use("veterinar", "help", "warm"); fam.veterinar.pos.copy(R(7.3, 0, -8.7)); fam.veterinar.pos.y = gy(fam.veterinar.pos); turn(fam.veterinar, H.f.frame); };
  H.star = () => { const l = H.stars; if (!l.length) return 3; const a = l.reduce((s, x) => s + x, 0) / l.length; return a > 0.8 ? 3 : a > 0.55 ? 2 : 1; };

  /* ===========================================================
     POTEK
     =========================================================== */
  const starOf = (q) => (q > 0.8 ? 3 : q > 0.5 ? 2 : 1);
  let gen = null, tr_ = null;
  const WHO = [["ded", "babica", "oce", "mama", "sosed", "fant"], ["ded", "babica", "oce", "mama", "sosed", "dekle"], ["babica", "oce", "sosed", "ded", "fant", "dekle"], ["ded", "babica", "oce", "sosed", "mama", "fant", "dekle"], ["babica", "oce", "mama", "sosed", "dekle", "ded"], ["ded", "babica", "oce", "sosed", "mama", "fant"]];
  /* postavi hišo i pri koraku k; k = 0: hiša čaka, da mesar potrka */
  H.enter = (i, k = 0, stars = []) => { H.i = i; H.f = v.farms[i]; H.pig = FARMS[i].pig; H.steps = stepsOf(H.f.scald); H.stars = stars.slice(); H.on = true; H.who = WHO[i]; H.bowlAt = R(-0.4, 0.062, 1.4); H.station = H.prompt = gen = null; k = clamp(k, 0, H.steps.length - 1); stage(k); H.mode = "wait"; if (k > 0) H.next(true); else { v.sign(i, true); v.smoke(i, true); } };
  /* naslednji korak: pojdi do postaje ali začni takoj; first = nadaljevanje shranjene igre */
  H.next = (first) => {
    let help = 0; while (!save.all && HELPED[H.steps[H.k]] && H.k < H.steps.length - 1) { H.k++; H.stars.push(1); help = 1; } if (help) { stage(H.k); X.saved(H.k); }
    const id = (H.id = H.steps[H.k]), w = WALK[id]; H.prompt = null; if (w && (save.all || first)) { H.station = at(w); H.sic = STEP[id].ic; H.mode = "walk"; X.free(first ? at(w === "eat" || H.k < 2 ? [0, 9] : [-2.6, -1.6]) : null); say(LINES.station, 1); } else { if (first) X.free(at([-2.6, -1.6])); H.begin(); }
  };
  H.begin = () => { H.station = null; H.mode = "step"; const id = H.id, d = STEP[id]; H.said = 0; H.k0 = H.k; gen = (function* () { let sg, r0; if (id !== "knock") { yield* X.trans(() => { stage(H.k0); }, () => { lines(d); sg = S[id](); r0 = sg.next(0); }); } else { sg = S[id](); r0 = sg.next(0); } while (!r0.done) r0 = sg.next(yield); const q = r0.value; H.prompt = null; if (d.ok && !H.said && id !== "pay") say(d.ok, 2); done(id, q); if (id !== "pay" && id !== "knock") yield* wait(1.1); })(); };
  const lines = (d) => { const l = []; if (d.w) l.push(d.w); if (d.t && d !== STEP.pay) l.push(d.t); if (l.length) say(l, 2); };
  function done(id, q = 1) { if (id === "pay" || id === "knock") return; const n = starOf(q); H.stars.push(q); sfx("k_done"); if (["sharp", "stun", "bleed", "lines", "open", "organs", "cuts", "sort", "head"].includes(id)) HA.card({ ic: "⭐".repeat(n), n: L(LINES["star" + n]).toUpperCase() }, 1.7); else HA.card({ ic: STEP[id].ic + " ✅", n: L(LINES.star3).toUpperCase() }, 1.3); }
  H.step = (dt) => {
    readV(dt); H.anim(dt); if (H.mode !== "step" || !gen) return; if (!gen.next(dt).done) return; gen = null; const nk = H.k0 + 1, was = H.steps[H.k0]; if (nk >= H.steps.length) { H.mode = "end"; X.finish(H.i, H.star()); return; } X.saved(nk); const nid = H.steps[nk];
    if (WALK[nid] && save.all) gen = (function* () { yield* X.trans(() => { stage(nk); H.next(was === "knock"); X.behind(); }); })(); else { H.k = nk; if (WALK[nid] && save.all) stage(nk); H.next(false); }
  };
  /* živali in trup se premikajo tudi med hojo */
  H.anim = (dt) => { if (!H.on) return; const P0 = pig(); if (P0.visible) PP.animatePig(P0, H.pg || {}, dt); const C = car(); if (C.visible && H.id !== "hoist") C.step(dt); };
  H.leave = () => { H.on = false; H.station = null; H.prompt = null; for (const n in T) T[n].visible = false; rope.visible = rope2.visible = false; stB.visible = stW.visible = false; pigs.forEach((p) => (p.visible = false)); cars.forEach((c) => (c.visible = false)); v.smoke(H.i, false); crowd(); };
  H.stage = stage; H.jump = (id) => { gen = null; const k = H.steps.indexOf(id); if (k < 0) return false; H.k = k; H.id = id; H.begin(); return true; }; H.R = R; H.tools = tools; H.T = T; H.crowd = crowd; H.gen = () => gen;
  H.phase = () => PH[H.id] ?? 0; H.R0 = (i, x, y, z) => { const o = H.f; H.f = v.farms[i]; const p = R(x, y, z); H.f = o; return p; };
  H.props = () => { const l = []; for (const n in T) l.push(T[n]); return [...l, rope, stB, stW, ...Object.values(grow), ...Object.values(tools)]; };
  return H;
}
export { ORDER, PH, HELPED };
