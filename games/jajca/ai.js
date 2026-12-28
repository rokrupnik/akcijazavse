/* ===========================================================
   ZMAJEVA JAJCA — pošasti, vaščani, sova in zmajeva mama
   Vsaka pošast ima eno jasno pravilo (glej story.js, BOOK).
   det 0..1 = kako blizu je temu, da te opazi; eye 0 ne ve, 1 išče, 2 lovi
   =========================================================== */
import { THREE, TAU, V, rnd, lerp, clamp, pick, damp, smooth, angDiff, sfx, scene } from "../sokol/core.js";
import * as FX from "../sokol/fx.js";
import * as MO from "./monsters.js";

let G = null; export const setup = (g) => { G = g; };
export const yawOf = (dx, dz) => Math.atan2(-dx, -dz), d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const v1 = V(0, 0, 0), v2 = V(0, 0, 0), UP = V(0, 1, 0), WET = -0.25;
export const setAct = (o, a, d) => { o.act = a; o.at = 0; o.ad = d; };
export const stepAct = (o, dt) => { if (!o.act) return; o.at += dt / o.ad; if (o.at >= 1) { o.act = ""; o.at = 0; } };
/* razdalja, do katere se pošast riše (trikotniki so dragi) */
const FAR = { giant: 200, centaur: 105, werewolf: 90, woodcutter: 85, zombie: 78, skeleton: 78, troll: 90, spider: 70, villager: 80, owl: 90, dragon: 900, baby: 300 };

export function ent(kind, m, x, z, o = {}) { const u = m.userData, e = { kind, m, pos: V(x, o.y ?? G.W.floor(x, G.W.H(x, z) + 0.55, z), z), home: V(x, 0, z), hr: 10, yaw: rnd(0, TAU), v: 0, turn: 0, r: u.r || 0.4, h: u.h || 1.6, state: "idle", t: rnd(0, 9), det: 0, eye: 0, act: "", at: 0, ad: 1, idle: "", s: {}, lost: 9, wt: 0, id: rnd(0, 9) | 0, ...o }; m.position.copy(e.pos); m.rotation.y = e.yaw; m.visible = false; scene.add(m); G.ents.push(e); return e; }

/* ---------- gibanje ---------- */
const OFF = [0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4, 2, -2, 2.7, -2.7];
/* ali sme pošast na to mesto: voda, varni ognji in vas, pri kentavrih tudi gosto drevje */
const may = (e, x, z) => G.W.H(x, z) > (e.wade ?? WET) && !G.safeAt(x, z, 1.5) && !(e.noWood && (G.W.cover(x, z) > 0.72 || G.R.refuge.some((q) => q.k === "gaj" && Math.hypot(q.x - x, q.z - z) < q.r)));
function free(e, yaw, look) { const W = G.W, y0 = e.pos.y; for (const o of OFF) { const a = yaw + o * (e.side || 1), x = e.pos.x - Math.sin(a) * look, z = e.pos.z - Math.cos(a) * look, y = W.H(x, z); if (Math.abs(y - W.H(e.pos.x, e.pos.z)) > look * 0.75 || !may(e, x, z)) continue; const mx = (x + e.pos.x) / 2, mz = (z + e.pos.z) / 2; if (W.ok(x, Math.max(y, y0 - 0.5), z, e.r, e.h) && W.ok(mx, Math.max(W.H(mx, mz), y0 - 0.5), mz, e.r, e.h)) return a; } return null; }
export function drive(e, yaw, sp, dt, rate = 4) {
  if (sp > 1) { e.pt0 = (e.pt0 || 0) + dt; if (e.pt0 > 1.6) { if (e.px !== undefined && Math.hypot(e.pos.x - e.px, e.pos.z - e.pz) < Math.min(2, sp * 0.5)) { e.stuckN = 1; e.dt1 = rnd(1, 2.4); e.dy1 = e.yaw + pick([-1, 1]) * rnd(1.2, 2.6); e.ft = 0; } e.pt0 = 0; e.px = e.pos.x; e.pz = e.pos.z; } } else { e.pt0 = 0; e.px = undefined; } if (e.dt1 > 0) { e.dt1 -= dt; if (sp > 1 && !e.rt) yaw = e.dy1; }
  if (sp > 0.05 && !e.rt) { e.ft = (e.ft || 0) - dt; if (e.ft <= 0 || e.fy === undefined) { e.ft = 0.14; const f = free(e, yaw, e.r + 1.1 + sp * 0.25); e.no = f === null; e.fy = f ?? yaw; } yaw = e.fy; if (e.no) sp = 0; }
  const d = angDiff(e.yaw, yaw), t = clamp(d * 6, -rate, rate); e.turn = damp(e.turn, t, 9, dt); if (sp > 0.05 || Math.abs(d) > 0.25) e.yaw += clamp(t * dt, -Math.abs(d), Math.abs(d)); e.v = damp(e.v, sp * (Math.abs(d) > 1.5 ? 0.35 : 1), e.kind === "giant" ? 2.5 : 5, dt);
  let bl = false; if (e.v > 0.04) { const x = e.pos.x, z = e.pos.z; bl = G.W.move(e.pos, -Math.sin(e.yaw) * e.v * dt, -Math.cos(e.yaw) * e.v * dt, e.r, e.h); if (!may(e, e.pos.x, e.pos.z) && may(e, x, z)) { e.pos.x = x; e.pos.z = z; e.ft = 0; bl = true; } if (bl) { e.sk = (e.sk || 0) + dt; if (e.sk > 0.5) { e.side = -(e.side || 1); e.sk = 0; e.ft = 0; } } else e.sk = 0; }
  const f = G.W.floor(e.pos.x, e.pos.y + 0.3, e.pos.z, Math.min(e.r, 0.5)); e.pos.y = f > e.pos.y ? damp(e.pos.y, f, 14, dt) : Math.max(f, e.pos.y - 9 * dt); return bl;
}
/* pot okoli ovir (iskanje v širino po sproti ocenjeni mreži); samo, ko obtiči */
const CE = 1.5, NAV = [new Map(), new Map()];
function route(e, x, z) {
  const W = G.W, big = e.r > 0.9 ? 1 : 0, M = NAV[big], id = (i, j) => (i + 200) * 401 + j + 200, hh = (i, j) => { const k = id(i, j); let y = M.get(k); if (y === undefined) { const X = i * CE, Z = j * CE, g = W.H(X, Z); y = g > (e.wade ?? WET) && W.ok(X, g, Z, big ? 1.3 : 0.55, big ? 5 : 1.9) ? g : NaN; M.set(k, y); } return y; }, near = (X, Z) => { const a = Math.round(X / CE), b = Math.round(Z / CE); for (let q = 0; q < 4; q++) for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) if (hh(a + i, b + j) === hh(a + i, b + j)) return [a + i, b + j]; return null; };
  const S = near(e.pos.x, e.pos.z), T = near(x, z); if (!S || !T) return null; const from = new Map([[id(...T), null]]), Q = [T], ks = id(...S); let n = 0; for (; n < Q.length && n < 2600 && !from.has(ks); n++) { const c = Q[n], y = hh(...c); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const q = [c[0] + a, c[1] + b], k = id(...q); if (from.has(k)) continue; const y1 = hh(...q); if (!(Math.abs(y1 - y) < CE * (a && b ? 1.3 : 0.95)) || (a && b && (!(hh(c[0] + a, c[1]) > -99) || !(hh(c[0], c[1] + b) > -99))) || !may(e, q[0] * CE, q[1] * CE)) continue; from.set(k, c); Q.push(q); } }
  if (!from.has(ks)) return null; const P = []; let c = S; while (c && P.length < 200) { P.push([c[0] * CE, c[1] * CE]); c = from.get(id(...c)); } return P;
}
export function goTo(e, x, z, sp, dt, rate) {
  const d = Math.hypot(x - e.pos.x, z - e.pos.z); if (e.stuckN) { e.stuckN = 0; if (d > 3) { e.rt = route(e, x, z); e.ri = 0; e.rs = 0; e.rx = x; e.rz = z; } }
  if (e.rt) { e.rs += dt; while (e.ri < e.rt.length && Math.hypot(e.rt[e.ri][0] - e.pos.x, e.rt[e.ri][1] - e.pos.z) < 0.9 + e.r * 0.5) e.ri++; if (e.ri >= e.rt.length || e.rs > 10 || Math.hypot(x - e.rx, z - e.rz) > 9) { e.rt = null; e.ft = 0; } else { const q = e.rt[e.ri]; e.dt1 = 0; drive(e, yawOf(q[0] - e.pos.x, q[1] - e.pos.z), Math.min(sp, 6), dt, Math.max(rate || 4, 4)); return d; } }
  drive(e, yawOf(x - e.pos.x, z - e.pos.z), d < 0.4 ? 0 : Math.min(sp, 0.5 + d * 1.6), dt, rate); return d;
}
/* naključna točka v domačem krogu */
function roam(e, sp, dt, rate) { e.wt -= dt; if (e.state !== "walk") { drive(e, e.yaw, 0, dt); if (e.wt < 0) { for (let i = 0; i < 12; i++) { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * e.hr, x = e.home.x + Math.cos(a) * r, z = e.home.z + Math.sin(a) * r; if (may(e, x, z) && G.W.ok(x, G.W.H(x, z), z, e.r, e.h)) { e.wx = x; e.wz = z; e.state = "walk"; e.wt = rnd(8, 16); break; } } } return; } if (goTo(e, e.wx, e.wz, sp, dt, rate) < e.r + 0.7 || e.wt < 0) { e.state = "idle"; e.wt = rnd(1.5, 5); } }
const back = (e) => { e.state = "walk"; e.wx = e.home.x; e.wz = e.home.z; e.wt = 25; e.det = 0; e.eye = 0; e.rt = null; };
export const face = (e, p, dt, rate = 4) => drive(e, yawOf(p.pos.x - e.pos.x, p.pos.z - e.pos.z), 0, dt, rate);

/* ---------- čutila ---------- */
const eyeP = (p) => v2.set(p.pos.x, p.pos.y + (p.cr > 0.5 ? 0.6 : 1), p.pos.z);
function sees(e, p, R, cone) {
  const d = d2(e.pos, p.pos); if (d > R) return 0; const a = Math.abs(angDiff(e.yaw, yawOf(p.pos.x - e.pos.x, p.pos.z - e.pos.z))); if (a > cone && d > 2.2) return 0;
  const lk = (e.lk ||= [{ t: 0 }, { t: 0 }])[p.i]; if (G.t > lk.t) { lk.t = G.t + 0.22 + Math.random() * 0.1; lk.on = G.W.los(v1.set(e.pos.x, e.pos.y + e.h * 0.85, e.pos.z), eyeP(p)); } if (!lk.on) return 0; return (0.45 + 2.4 * (1 - d / R)) * (a > cone * 0.6 ? 0.7 : 1);
}
/* o: { see, cone, hear, smell }; posodobi det in tarčo */
function sense(e, dt, o) {
  const D = G.D(), nt = G.night; let b = 0, who = null; for (const p of G.alive()) {
    if (p.safe || p.busy) continue; const d = d2(e.pos, p.pos); if (d > 60) continue; let k = 0; const hid = p.hide, cl = G.items.cloak ? 0.65 : 1;
    if (o.see && !(o.high && p.under && d > 3.5)) k = sees(e, p, o.see * D.see * (1 - hid * 0.8) * (p.cr > 0.5 ? 0.62 : 1) * (p.torch ? 1.3 : lerp(1, 0.72, nt)) * cl, o.cone ?? 1.1);
    if (o.hear) { const R = p.noise * o.hear * cl * D.see; if (d < R) k = Math.max(k, 0.5 + 2 * (1 - d / R)); }
    if (o.smell && !(p.wet > 0) && d < o.smell * D.see) k = Math.max(k, 0.4 + 1.6 * (1 - d / o.smell)); if (e.state === "chase" && k > 0) k += 1; if (k > b) { b = k; who = p; }
  }
  if (who) { e.det = Math.min(1.25, e.det + b * dt); e.tg = who; e.lx = who.pos.x; e.lz = who.pos.z; e.lost = 0; } else { e.lost += dt; e.det = Math.max(0, e.det - dt * (e.state === "chase" ? 0.16 : 0.25)); } if (e.tg && (e.tg.dead > 0 || e.tg.safe || e.tg.busy)) { e.tg = null; e.det = Math.min(e.det, 0.2); e.lost = 9; }
  if (e.det >= 1 && who && e.state !== "chase") { G.book(e.kind); G.spot(e); return 2; } return e.det > 0.35 ? 1 : 0;
}
/* hrup v svetu (kamen, padec …) */
export function noise(x, z, r) { for (const e of G.ents) { const k = { zombie: 1.2, skeleton: 0.8, troll: 0.8, giant: 0.55, werewolf: 0.8, centaur: 0.7 }[e.kind]; if (!k || e.eye === 2 || e.state === "scared" || e.gone || e.stun > 0 || Math.hypot(e.pos.x - x, e.pos.z - z) > r * k) continue; if (e.sleep) { e.wk = (e.wk || 0) + 0.45; continue; } if (e.kind === "troll") { e.heard = { x, z, t: 5 }; continue; } e.state = "check"; e.cx = x + rnd(-1, 1); e.cz = z + rnd(-1, 1); e.ct = 7; e.rt = null; } }
/* pogleda, od kod je prišel hrup; vrne true, dokler to počne */
function checkNoise(e, sp, dt, rate, act) { if (e.state !== "check") return false; e.eye = 1; e.ct -= dt; const d = Math.hypot(e.cx - e.pos.x, e.cz - e.pos.z); if (d > 1.4 + e.r && e.ct > 2.4) goTo(e, e.cx, e.cz, sp, dt, rate); else { e.ct = Math.min(e.ct, 2.4); drive(e, e.yaw + Math.sin(e.t * 2) * 0.5, 0, dt); if (act && !e.act) setAct(e, act, 1.4); } if (e.ct <= 0) back(e); return true; }
const near = (e) => { let b = null, bd = 1e9; for (const p of G.alive()) { const d = d2(e.pos, p.pos); if (d < bd) { bd = d; b = p; } } return [b, bd]; };
const reach = (e, p, d, dy = 1.6) => d2(e.pos, p.pos) < d + 0.3 && Math.abs(p.pos.y - e.pos.y) < dy, front = (e, p, a) => Math.abs(angDiff(e.yaw, yawOf(p.pos.x - e.pos.x, p.pos.z - e.pos.z))) < a;
/* na istega junaka naenkrat zamahne samo ena pošast; po zadetku vse za hip odstopijo, da lahko pobegne ali se obrne */
const turn = (e, p) => { if (p.atkT > G.t && p.atk !== e) return false; p.atk = e; p.atkT = G.t + 1.5; return true; }, wait = (e, p) => p.atkT > G.t && p.atk !== e;
const every = (e, k, a, b, dt) => { e["_" + k] = (e["_" + k] ?? rnd(0, b)) - dt; if (e["_" + k] > 0) return false; e["_" + k] = rnd(a, b); return true; };
const say = (e, n, v = 1) => sfx(n, v1.set(e.pos.x, e.pos.y + e.h * 0.8, e.pos.z).clone(), v);

/* ---------- ZOMBI: posluša, boji se bakle ---------- */
function zombie(e, dt) {
  const D = G.D(), sp = lerp(2.5, 3.1, G.night) * D.run; let lit = null; for (const p of G.alive()) if (p.torch && d2(p.pos, e.pos) < (p.k === 2 ? 7.5 : 5)) lit = p;
  if (every(e, "g", 5, 13, dt)) { const [, d] = near(e); if (d < 40) { say(e, "zgroan", 0.8); if (!e.act && e.state !== "chase") setAct(e, "groan", 1.6); } }
  if (lit) { G.book("zombie"); e.idle = "shy"; e.eye = 1; e.det = Math.min(e.det, 0.6); if (e.act) e.act = ""; e.state = "idle"; const y = yawOf(lit.pos.x - e.pos.x, lit.pos.z - e.pos.z), W = G.W, x = e.pos.x + Math.sin(y) * 1.8 * dt, z = e.pos.z + Math.cos(y) * 1.8 * dt; drive(e, y, 0, dt); if (may(e, x, z)) W.move(e.pos, x - e.pos.x, z - e.pos.z, e.r, e.h); return; } e.idle = "";
  const k = sense(e, dt, { see: 7, cone: 1.2, hear: 1 }); if (k === 2) { e.state = "chase"; say(e, "zgroan"); }
  if (e.state === "chase") { e.eye = 2; const p = e.tg; if (!p || e.lost > 5 || d2(e.pos, e.home) > e.hr + 26) { e.state = "check"; e.cx = e.lx; e.cz = e.lz; e.ct = 5; return; }
    if (e.act === "reach") { drive(e, yawOf(p.pos.x - e.pos.x, p.pos.z - e.pos.z), e.at < 0.5 ? 1.6 : 0, dt); if (e.at > 0.5 && !e.bit) { e.bit = 1; if (reach(e, p, 1.25)) G.hurt(p, 1, e); } return; }
    e.cd -= dt; if (wait(e, p) && d2(e.pos, p.pos) < 1.9) return void face(e, p, dt, 3); const d = goTo(e, e.lost > 0.5 ? e.lx : p.pos.x, e.lost > 0.5 ? e.lz : p.pos.z, sp, dt, 3); if (d < 1.35 && e.cd < 0 && reach(e, p, 1.4) && turn(e, p)) { setAct(e, "reach", 0.9); e.bit = 0; e.cd = 1.8; say(e, "zgroan"); } return; }
  if (checkNoise(e, sp * 0.8, dt, 2.5, "")) return; e.eye = k; if (k === 1 && e.tg) return void face(e, e.tg, dt, 1.6); roam(e, 0.7, dt, 1.6);
}
/* ---------- OKOSTNJAK: razpade in se sestavi ---------- */
export function crumble(e) { if (e.state === "pile") return; e.state = "pile"; e.pt = 0; e.act = ""; e.eye = 0; e.det = 0; say(e, "bones"); FX.dust(v1.set(e.pos.x, e.pos.y + 0.6, e.pos.z), 8, null, "#cfc6b0", 0.7); G.book("skeleton"); }
function skeleton(e, dt) {
  const D = G.D(); if (e.state === "pile") { e.pt += dt; e.v = 0; if (e.pt < 6) { e.act = "collapse"; e.at = Math.min(1, e.pt / 0.8); } else { if (e.act !== "rise") { e.act = "rise"; say(e, "rattle"); } e.at = (e.pt - 6) / 1.3; if (e.at >= 1) { e.act = ""; e.state = "idle"; e.wt = 1; } } return; }
  const k = sense(e, dt, { see: 17, cone: 1, hear: 0.7 }); if (k === 2) { e.state = "chase"; say(e, "rattle"); setAct(e, "rattle", 0.6); }
  if (e.state === "chase") { e.eye = 2; const p = e.tg; if (!p || e.lost > 4 || d2(e.pos, e.home) > e.hr + 24) { e.state = "check"; e.cx = e.lx; e.cz = e.lz; e.ct = 5; return; }
    if (e.act === "swing") { drive(e, yawOf(p.pos.x - e.pos.x, p.pos.z - e.pos.z), 0, dt, 3); if (e.at > 0.45 && !e.bit) { e.bit = 1; sfx("whoosh", e.pos, 0.5); if (reach(e, p, 1.6) && front(e, p, 1.1)) G.hurt(p, 1, e); } return; }
    e.cd -= dt; if (wait(e, p) && d2(e.pos, p.pos) < 2.6 + (e.id % 3) * 0.4) { e.idle = "rattle"; return void face(e, p, dt, 5); } e.idle = ""; const d = goTo(e, p.pos.x, p.pos.z, 4.6 * D.run, dt, 5); if (d < 1.7 && e.cd < 0 && reach(e, p, 1.7) && turn(e, p)) { setAct(e, "swing", 0.8); e.bit = 0; e.cd = 1.6; } return; }
  if (checkNoise(e, 2.4, dt, 4, "rattle")) return; e.eye = k; if (k === 1 && e.tg) return void face(e, e.tg, dt, 3); roam(e, 1.3, dt, 3);
}
/* ---------- VOLKODLAK: podnevi drvar; voha, boji se vode in zvončka ---------- */
function morph(e, wolf) { const o = e.m, n = wolf ? e.mw : e.md; e.kind = wolf ? "werewolf" : "woodcutter"; e.m = n; e.shd = undefined; o.visible = false; Object.assign(e, { r: wolf ? 0.42 : 0.35, h: wolf ? 2.15 : 1.92, s: {}, act: "", eye: 0, det: 0, rt: null, state: "idle", wt: 2, idle: "" }); for (let i = 0; i < 14; i++) FX.puff(v1.set(e.pos.x + rnd(-0.5, 0.5), e.pos.y + rnd(0.2, 2), e.pos.z + rnd(-0.5, 0.5)), wolf ? "#4a4468" : "#cfc6d8", 0.8, 1, 0.8, 0.6); if (wolf) { setAct(e, "howl", 2.2); say(e, "howl", 1.4); } }
export function scareWolf(e, p) { e.state = "scared"; e.st = 5.5; e.from = p; e.det = 0; e.act = ""; e.eye = 1; e.rt = null; say(e, "whine"); }
function werewolf(e, dt) {
  const D = G.D(), W = G.W, want = G.night > 0.55, [np, nd] = near(e); if (want !== (e.kind === "werewolf") && !e.act) morph(e, want);
  if (e.kind === "woodcutter") { e.eye = 0; if (np && nd < 7) { e.idle = np.busy === e ? "talk" : ""; drive(e, nd < 4.5 ? yawOf(np.pos.x - e.pos.x, np.pos.z - e.pos.z) : e.yaw, 0, dt, 3); return; } const h = d2(e.pos, e.home); if (h > 2) { e.idle = ""; goTo(e, e.home.x, e.home.z, 1.4, dt); } else { drive(e, e.hy, 0, dt); e.idle = Math.abs(angDiff(e.yaw, e.hy)) < 0.3 ? "chop" : ""; if (e.idle && nd < 35 && every(e, "chop", 1.1, 1.2, dt)) sfx("tock", e.pos, 0.35); } return; }
  if (e.act === "howl") return void drive(e, e.yaw, 0, dt);
  if (e.state === "scared") { e.st -= dt; e.idle = e.st > 2.6 ? "cower" : ""; if (e.st > 2.6) drive(e, e.yaw, 0, dt); else drive(e, yawOf(e.pos.x - e.from.pos.x, e.pos.z - e.from.pos.z), 6, dt); if (e.st <= 0) back(e); return; } e.idle = "";
  const k = sense(e, dt, { see: 15, cone: 1, smell: 23 }); if (k === 2) { e.state = "chase"; say(e, "snarl"); setAct(e, "howl", 1.1); say(e, "howl"); return; }
  if (e.state === "chase") { e.eye = 2; const p = e.tg; if (!p || p.wet > 0 || e.lost > 3 || d2(e.pos, e.home) > e.hr + 34) { if (p && p.wet > 0) { G.book("werewolf"); G.tipOnce("wet", p); } e.state = "check"; e.cx = e.lx; e.cz = e.lz; e.ct = 6; e.det = 0.2; return; }
    if (every(e, "snarl", 3, 6, dt)) say(e, "snarl", 0.7);
    if (e.act === "swipe") { drive(e, yawOf(p.pos.x - e.pos.x, p.pos.z - e.pos.z), e.at < 0.45 ? 4.5 : 0, dt, 5); if (e.at > 0.42 && !e.bit) { e.bit = 1; sfx("whoosh", e.pos, 0.6); if (reach(e, p, 1.7) && front(e, p, 1.2)) G.hurt(p, 1, e); } return; }
    e.cd -= dt; if (wait(e, p) && d2(e.pos, p.pos) < 3.2) return void face(e, p, dt, 5); const d = goTo(e, p.pos.x, p.pos.z, e.cd > 0.6 ? 2 : 6.5 * D.run, dt, 6); if (d < 2.2 && e.cd < 0 && reach(e, p, 2.2) && turn(e, p)) { setAct(e, "swipe", 0.75); e.bit = 0; e.cd = 2.1; } return; }
  if (checkNoise(e, 3.4, dt, 5, "sniff")) return; e.eye = k; if (k === 1) { if (!e.act) { setAct(e, "sniff", 1.3); say(e, "sniff"); } if (e.tg) face(e, e.tg, dt, 2.5); return; } if (e.state === "idle" && !e.act && every(e, "sn", 4, 9, dt)) setAct(e, "sniff", 1.4); if (nd < 90 && every(e, "how", 22, 45, dt) && !e.act) { setAct(e, "howl", 2.2); say(e, "howl"); } roam(e, 1.9, dt, 4);
}
/* ---------- VELIKAN: vidi daleč, ne vidi pod drevesa in skale ---------- */
function giant(e, dt) {
  const D = G.D(), [np, nd] = near(e), st = e.m.userData.steps; if (st !== e.st0) { e.st0 = st; if (e.v > 0.3 && !(e.act === "sleep") && nd < 75) { sfx("giantstep", e.pos.clone(), 1.5); const f = v1.set(e.pos.x + rnd(-0.6, 0.6), e.pos.y + 0.1, e.pos.z + rnd(-0.6, 0.6)); FX.shakeAt(f, 0.34); FX.dust(f, 7, null, "#b9a67e", 1.2); } }
  if (e.held) { const p = e.held; drive(e, e.yaw, 0, dt, 1); e.idle = "roar"; if (!(p.grab === e)) { e.held = null; back(e); e.rest = 6; } return; }
  if (e.sleeper && e.state !== "chase" && !(e.awake > 0)) {
    e.sleep = d2(e.pos, e.home) < 2.2; if (!e.sleep) { e.idle = ""; goTo(e, e.home.x, e.home.z, 2.2, dt, 1.4); return; } e.idle = "sleep"; e.eye = 0; e.v = damp(e.v, 0, 3, dt); if (nd < 32 && every(e, "z", 3.6, 3.7, dt)) say(e, "snore"); if (nd < 11 && np && !np.safe) { G.book("giant"); G.tipOnce("sleep", np); }
    for (const p of G.alive()) { const d = d2(e.pos, p.pos); if (!p.safe && !p.busy && (d < p.noise * 0.62 * (G.items.cloak ? 0.65 : 1) || d < 1.7)) { e.wk = (e.wk || 0) + dt * (d < 4 ? 1.6 : 1); e.eye = 1; } } e.wk = Math.max(0, (e.wk || 0) - dt * 0.3); e.det = clamp(e.wk, 0, 1); if (e.wk > 1) { e.wk = 0; e.sleep = false; e.awake = 22; e.idle = ""; setAct(e, "roar", 1.8); say(e, "giantroar"); e.det = 0.5; e.state = "idle"; e.wt = 1; } return; }
  if (e.awake > 0) e.awake -= dt; e.idle = ""; e.rest = (e.rest || 0) - dt; if (e.act === "roar") return void drive(e, e.tg ? yawOf(e.tg.pos.x - e.pos.x, e.tg.pos.z - e.pos.z) : e.yaw, 0, dt, 1.2);
  const k = e.rest > 0 ? 0 : sense(e, dt, { see: 42, cone: 0.95, high: 1, hear: 0.35 }); if (k === 2) { e.state = "chase"; setAct(e, "roar", 1.5); say(e, "giantroar", 1.2); return; }
  if (e.state === "chase") { e.eye = 2; const p = e.tg; if (!p || e.lost > 3.2 || d2(e.pos, e.home) > e.hr + 34) { e.state = "check"; e.cx = e.lx; e.cz = e.lz; e.ct = 7; e.det = 0.2; if (p && p.under) G.tipOnce("under", p); return; }
    if (e.act === "grab" || e.act === "stomp") { const gr = e.act === "grab"; drive(e, yawOf(p.pos.x - e.pos.x, p.pos.z - e.pos.z), 0, dt, e.at < 0.35 ? 1.5 : 0.2); if (e.at > (gr ? 0.44 : 0.5) && !e.bit) { e.bit = 1; if (!gr) { sfx("giantstep", e.pos, 2); FX.shakeAt(e.pos, 0.8); FX.ring(e.pos, 4.2, "#e8d6a8", 0.5); } const c = v1.set(e.pos.x - Math.sin(e.yaw) * 2, e.pos.y, e.pos.z - Math.cos(e.yaw) * 2); for (const q of G.alive()) if (!q.safe && Math.abs(q.pos.y - e.pos.y) < 2.6 && Math.hypot(q.pos.x - c.x, q.pos.z - c.z) < (gr ? 1.9 : 2.8)) { if (gr) { if (G.grab(q, e)) { e.held = q; break; } } else G.hurt(q, 1, e, { kn: 9 }); } } return; }
    e.cd -= dt; const d = goTo(e, p.pos.x, p.pos.z, 4.8 * D.run, dt, 1.6); if (d < 3.1 && e.cd < 0) { setAct(e, Math.random() < 0.6 ? "grab" : "stomp", 1.45); e.bit = 0; e.cd = 1.6; say(e, "gianthm"); } return; }
  if (checkNoise(e, 3, dt, 1.2, "look")) return; e.eye = k; if (k === 1 && e.tg) { if (!e.hm) { e.hm = 1; say(e, "gianthm"); } return void face(e, e.tg, dt, 0.8); } e.hm = 0; if (e.state === "idle" && !e.act && every(e, "lk", 5, 10, dt)) setAct(e, "look", 2.4); roam(e, 2.4, dt, 1);
}
/* ---------- KENTAVER: straža v parih, hiter na odprtem ---------- */
const blocked = (p) => p.pos.y > G.W.H(p.pos.x, p.pos.z) + 1.15 || G.W.cover(p.pos.x, p.pos.z) > 0.72 || G.R.refuge.some((q) => q.k === "gaj" && Math.hypot(q.x - p.pos.x, q.z - p.pos.z) < q.r - 0.5);
function centaur(e, dt) {
  const D = G.D(), sp = Math.hypot(e.v); if (e.v > 5 && every(e, "gal", 0.3, 0.32, dt)) { sfx("gallop", e.pos, 0.8); FX.dust(v1.set(e.pos.x, e.pos.y + 0.1, e.pos.z), 2, null, "#cdb783", 0.7); }
  if (e.stun > 0) { e.stun -= dt; drive(e, e.yaw, 0, dt); return; } if (e.act === "horn") return void drive(e, e.tg ? yawOf(e.tg.pos.x - e.pos.x, e.tg.pos.z - e.pos.z) : e.yaw, 0, dt, 4);
  const k = sense(e, dt, { see: 33, cone: 0.95, hear: 0.45 }); if (k === 2) { e.state = "chase"; if (e.horn) { setAct(e, "horn", 1.5); say(e, "horn", 1.4); } else { setAct(e, "rear", 1.1); say(e, "neigh"); } for (const q of G.ents) if (q !== e && q.kind === "centaur" && q.gr === e.gr && q.state !== "chase") { q.det = 1.1; q.state = "chase"; q.tg = e.tg; q.lost = 0; q.lx = e.lx; q.lz = e.lz; } return; }
  if (e.state === "chase") {
    const p = e.tg; e.eye = 2; if (!p || e.lost > 4 || d2(e.pos, e.home) > 62) { e.state = "path"; e.det = 0; e.eye = 0; e.rt = null; return; } const d = d2(p.pos, e.pos), y = yawOf(p.pos.x - e.pos.x, p.pos.z - e.pos.z);
    if (blocked(p)) { e.gv = (e.gv || 0) + dt; G.tipOnce("grove", p); e.idle = d < 7 ? "guard" : ""; if (d < 6) { const a = Math.atan2(e.pos.z - p.pos.z, e.pos.x - p.pos.x) + 0.7 * (e.side || 1); goTo(e, p.pos.x + Math.cos(a) * 7, p.pos.z + Math.sin(a) * 7, 2.4, dt, 4); } else goTo(e, p.pos.x, p.pos.z, 4, dt, 4); if (every(e, "sn", 3, 5, dt)) say(e, "neigh", 0.6); if (e.gv > 8) { e.gv = 0; e.state = "path"; e.det = 0; e.rest = 6; } return; } e.gv = 0; e.idle = "";
    if (e.act === "slash") { drive(e, e.at < 0.4 ? y : e.yaw, e.at < 0.6 ? 7 : 5, dt, 3); if (e.at > 0.42 && !e.bit) { e.bit = 1; sfx("whoosh", e.pos); if (reach(e, p, 2.7, 2) && front(e, p, 1.25)) G.hurt(p, 1, e, { sword: 1, kn: 7 }); } return; }
    e.cd -= dt; if (e.cd > 1.1) { drive(e, e.yaw, 7, dt, 2); return; } const run = d > 5 ? 10.2 : 7; drive(e, y, run * D.run, dt, 2.7); if (d < 3.4 && e.cd < 0 && front(e, p, 1) && turn(e, p)) { setAct(e, "slash", 0.85); e.bit = 0; e.cd = 2.4; } return; }
  e.idle = ""; if (checkNoise(e, 3, dt, 3, "")) return; e.eye = k; if (k === 1 && e.tg) { e.idle = "guard"; return void face(e, e.tg, dt, 2.2); } e.state = "path"; const P = e.path, q = P[e.pi]; if (e.wt > 0) { e.wt -= dt; drive(e, e.yaw, 0, dt); return; } if (goTo(e, q[0] + e.ox, q[1] + e.oz, 1.75, dt, 2) < 2.4) { e.pi = (e.pi + 1) % P.length; if (Math.random() < 0.35) e.wt = rnd(2, 5); }
}
/* ---------- TROL: pod mostom, uganke, na soncu okamni ---------- */
const shade = (x, z) => { const b = G.R.bridges[0]; return Math.abs(x - b.x) < b.w / 2 + 0.7 && Math.abs(z - b.z) < b.L / 2; };
function troll(e, dt) {
  const D = G.D(), sun = G.night < 0.5, out = !shade(e.pos.x, e.pos.z), [np, nd] = near(e); e.s.stone = e.stone ? 1 : 0;
  if (e.stone) { e.v = 0; e.eye = 0; e.act = ""; e.idle = "smash"; e.at = 0.3; e.stt -= dt; if (!sun || (e.stt < 0 && nd > 13)) { e.stone = 0; e.idle = ""; say(e, "stoneup"); back(e); e.rest = 3; } return; }
  if (sun && out) { e.sunT = (e.sunT || 0) + dt; if (e.sunT > 0.35) { e.stone = 1; e.stt = 12; e.sunT = 0; say(e, "stoneup"); G.book("troll"); G.msgNear(e.pos, 30, "stone"); FX.dust(v1.set(e.pos.x, e.pos.y + 1, e.pos.z), 14, null, "#9a9890", 1); return; } } else e.sunT = 0;
  if (e.friend > 0) { e.friend -= dt; e.eye = 0; e.det = 0; if (d2(e.pos, e.home) > 1.5) { e.idle = ""; goTo(e, e.home.x, e.home.z, 1.8, dt, 3); } else { e.idle = "sit"; drive(e, e.yaw, 0, dt); } return; }
  if (e.state === "chase") { e.idle = ""; e.eye = 2; e.ch -= dt; const p = e.tg; if (!p || p.dead > 0 || p.safe || e.ch < 0 || d2(e.pos, e.home) > 30) { back(e); return; }
    if (e.act === "smash") { drive(e, yawOf(p.pos.x - e.pos.x, p.pos.z - e.pos.z), 0, dt, e.at < 0.4 ? 2 : 0.2); if (e.at > 0.48 && !e.bit) { e.bit = 1; sfx("thud", e.pos, 1.4); FX.shakeAt(e.pos, 0.5); const x = e.pos.x - Math.sin(e.yaw) * 1.5, z = e.pos.z - Math.cos(e.yaw) * 1.5; FX.ring(v1.set(x, e.pos.y, z), 2.6, "#cfd8c0", 0.4); for (const q of G.alive()) if (Math.hypot(q.pos.x - x, q.pos.z - z) < 1.8 && Math.abs(q.pos.y - e.pos.y) < 1.8) G.hurt(q, 1, e, { kn: 9 }); } return; }
    e.cd -= dt; if (goTo(e, p.pos.x, p.pos.z, 3.5 * D.run, dt, 3) < 2.3 && e.cd < 0) { setAct(e, "smash", 1.1); e.bit = 0; e.cd = 1.7; } return; }
  if (e.state === "ask") { e.idle = "think"; e.eye = 1; const p = e.tg; if (!p || p.busy !== e) { if (e.state === "ask") back(e); return; } face(e, p, dt, 4); return; }
  if (e.act === "roar") { if (np) face(e, np, dt, 4); return; }
  if (e.state === "hey") { const p = e.tg; e.idle = ""; e.eye = 1; if (!p || p.dead > 0 || d2(p.pos, e.pos) > 9) return back(e); face(e, p, dt, 4); e.hy -= dt; if (e.hy < 0) { if (p.gnd && !p.busy) { e.state = "ask"; G.riddle(e, p); } else if (e.hy < -3) back(e); } return; }
  if (nd < 16 && every(e, "z", 3.8, 4, dt) && e.idle === "sit") say(e, "snore", 0.7); let hr = 0; for (const p of G.alive()) if (!p.safe && !p.busy) { const d = d2(p.pos, e.pos); if (d < 7 && Math.abs(p.pos.y - e.pos.y) < 2.5 && (d < p.noise * 0.95 * (G.items.cloak ? 0.65 : 1) || d < 1.3)) { hr = 1; e.tg = p; } }
  e.det = clamp(e.det + (hr ? 3 : -0.3) * dt, 0, 1); e.eye = e.det > 0.3 ? 1 : 0; if (e.det >= 1) { G.book("troll"); e.det = 0; e.state = "hey"; e.hy = 1; setAct(e, "roar", 1); say(e, "trollhey"); return; }
  if (d2(e.pos, e.home) > 1.6) { e.idle = ""; goTo(e, e.home.x, e.home.z, 1.9, dt, 3); } else { e.idle = "sit"; drive(e, e.yaw, 0, dt); }
}
/* ---------- PAJEK: visi nad potjo, senca opozori ---------- */
const shT = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.55, "rgba(255,255,255,.75)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
export const decal = (col, add) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 12, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shT, color: col, transparent: true, depthWrite: false, opacity: 0, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: !add })); m.renderOrder = 3; m.visible = false; m.userData.shared = true; scene.add(m); return m; };
/* madež se prilega tlom (pobočja, stopnice) */
export function drape(m, x, y, z, s) { const P = m.geometry.attributes.position, W = G.W; m.position.set(x, y, z); m.scale.set(s, 1, s); for (let i = 0; i < P.count; i++) P.setY(i, clamp(W.floor(x + P.getX(i) * s, y + 1.2, z + P.getZ(i) * s) - y, -2.5, 2.5) + 0.09); P.needsUpdate = true; m.geometry.boundingSphere = null; m.frustumCulled = false; }
export function spook(e) { if (e.state === "up" || e.state === "hang") return; e.state = "up"; e.act = ""; say(e, "hiss"); G.book("spider"); }
function spider(e, dt) {
  const D = G.D(), W = G.W, [np, nd] = near(e), sh = e.sh, top = e.top - 1.6 * (e.sc || 1); let a = 0; e.s.thread = 0; e.s.air = false; const fire = np && np.torch && nd < (np.k === 2 ? 6 : 4.2);
  if (e.state === "idle" || e.state === "hang" || e.state === "warn") {
    e.idle = "hang"; e.eye = 0; e.pos.y = damp(e.pos.y, top, 3, dt); const p = np && !np.safe && !np.busy && d2(np.pos, e.home) < e.hr + 1.5 && np.pos.y < e.top - 5 ? np : null, gy = W.H(e.pos.x, e.pos.z);
    if (p && e.state !== "warn") { const s = 3.7 * D.run * (p.cr > 0.5 ? 0.5 : 1), d = Math.max(nd, 0.01); if (nd > 0.6) { e.pos.x += (p.pos.x - e.pos.x) / d * Math.min(nd, s * dt); e.pos.z += (p.pos.z - e.pos.z) / d * Math.min(nd, s * dt); } a = smooth(8, 1.5, nd) * 0.55; e.eye = nd < 5 ? 1 : 0; e.cd -= dt; if (nd < 2.3 && e.cd < 0 && !fire) { e.state = "warn"; e.wt = 1 / D.run; say(e, "skitter", 1.4); G.book("spider"); } } else if (!p) { const d = d2(e.pos, e.home); if (d > 0.4) { e.pos.x += (e.home.x - e.pos.x) / d * dt; e.pos.z += (e.home.z - e.pos.z) / d * dt; } }
    if (e.state === "warn") { e.eye = 2; a = 0.85; e.wt -= dt; if (e.wt < 0) { e.state = "drop"; e.vy = 0; e.act = ""; say(e, "drop"); } }
    if (np) e.yaw += clamp(angDiff(e.yaw, yawOf(np.pos.x - e.pos.x, np.pos.z - e.pos.z)), -1, 1) * dt * 1.5; if (a > 0.01 && ((G.fr + e.id) & 1)) drape(sh, e.pos.x, gy, e.pos.z, 3.4 * (e.sc || 1)); e.v = 0;
  } else if (e.state === "drop") { const g = W.floor(e.pos.x, W.H(e.pos.x, e.pos.z) + 0.5, e.pos.z); e.vy -= 26 * dt; e.pos.y += e.vy * dt; e.idle = "drop"; e.at = clamp(1 - (e.pos.y - g) / (top - g), 0, 0.8); a = 0.85; if (e.pos.y <= g) { e.pos.y = g; e.state = "chase"; e.wt = 9; e.cd = 0.7; e.idle = ""; setAct(e, "threat", 0.6); say(e, "hiss"); FX.dust(v1.copy(e.pos), 10, null, "#9a90b0", 0.9); FX.shakeAt(e.pos, 0.25); for (const p of G.alive()) if (reach(e, p, 1.5)) G.hurt(p, 1, e); } }
  else if (e.state === "chase") { e.eye = 2; e.wt -= dt; e.idle = ""; const p = np; if (!p || p.safe || p.busy || e.wt < 0 || d2(e.pos, e.home) > e.hr + 9 || fire) { if (fire) G.tipOnce("fire", p); e.state = "up"; say(e, "skitter"); return; }
    if (e.act === "bite") { drive(e, yawOf(p.pos.x - e.pos.x, p.pos.z - e.pos.z), e.at < 0.5 ? 2.4 : 0, dt); if (e.at > 0.5 && !e.bit) { e.bit = 1; if (reach(e, p, 1.5 * (e.sc || 1)) && front(e, p, 1.2)) { G.hurt(p, 1, e); p.slow = 1.6; } } return; } if (e.act === "threat") return void face(e, p, dt);
    e.cd -= dt; if (every(e, "sk", 0.5, 1, dt)) sfx("skitter", e.pos, 0.6); if (goTo(e, p.pos.x, p.pos.z, 4.4 * D.run, dt, 5) < 1.9 * (e.sc || 1) && e.cd < 0) { setAct(e, "bite", 0.8); e.bit = 0; e.cd = 1.7; } return; }
  else if (e.state === "up") { e.eye = 0; e.idle = "hang"; e.v = 0; e.pos.y += 5 * dt; if (e.pos.y >= top) { e.pos.y = top; e.state = "hang"; e.cd = 5; } }
  e.s.thread = Math.max(0, e.top - e.pos.y); e.sa = damp(e.sa || 0, a, 9, dt); sh.visible = e.sa > 0.02; sh.material.opacity = e.sa;
}

/* ---------- ZMAJEVA MAMA ---------- */
const MTX = 28, MTZ = -146, dp = V(0, 0, 0), dq = V(0, 0, 0);
const path = (k, out) => { const P = G.R.dragonPath, n = P.length, i = Math.floor(k) % n, f = k - Math.floor(k), g = (j) => P[(i + j + n) % n], c = (a, b, d, e) => 0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f * f * f); return out.set(...[0, 1, 2].map((q) => c(g(-1)[q], g(0)[q], g(1)[q], g(2)[q]))); };
export const onMt = (p) => Math.hypot(p.pos.x - MTX, p.pos.z - MTZ) < 60 && p.pos.y > 10;
export function dragonStep(e, dt) {
  if (e.free) return; e.t += dt; stepAct(e, dt); const D = G.D(), W = G.W, foes = G.friend() ? [] : G.alive().filter((p) => onMt(p) && !p.safe && !p.busy && p.egg < 0 && !p.under), p = foes.length ? foes[0] : null;
  e.k = (e.k + dt * 0.36) % G.R.dragonPath.length; path(e.k, dp); e.hot = damp(e.hot || 0, p ? 1 : 0, 0.5, dt); if (p) e.hp = e.hp ? e.hp.lerp(p.pos, 1 - Math.exp(-dt)) : p.pos.clone();
  if (e.visit) { const q = e.visit.pos, a = e.t * 0.55; dp.set(q.x + Math.cos(a) * 17, Math.max(q.y, W.H(q.x, q.z)) + 12, q.z + Math.sin(a) * 17); }
  /* med lovom kroži tesneje in niže okoli junaka */
  if (e.hot > 0.01 && e.hp) { const a = Math.atan2(dp.z - MTZ, dp.x - MTX); dq.set(lerp(MTX, e.hp.x, 0.55) + Math.cos(a) * 34, Math.max(e.hp.y + 13, 30), lerp(MTZ, e.hp.z, 0.55) + Math.sin(a) * 34); dq.y = Math.max(dq.y, W.H(dq.x, dq.z) + 13); dp.lerp(dq, smooth(0, 1, e.hot)); }
  const ox = e.pos.x, oy = e.pos.y, oz = e.pos.z; e.pos.x = damp(ox, dp.x, 2, dt); e.pos.y = damp(oy, dp.y, 1.5, dt); e.pos.z = damp(oz, dp.z, 2, dt); const vx = (e.pos.x - ox) / dt, vz = (e.pos.z - oz) / dt, y = yawOf(vx, vz), d = angDiff(e.yaw, y); e.turn = damp(e.turn, clamp(d * 3, -1.2, 1.2), 4, dt); e.yaw += clamp(d, -1.6 * dt, 1.6 * dt); e.v = Math.hypot(vx, vz); e.vy = damp(e.vy || 0, (e.pos.y - oy) / dt, 4, dt);
  e.idle = Math.sin(e.t * 0.5) > -0.2 || e.hot > 0.3 ? "fly" : "glide"; e.air = 1; const b = e.m.userData.beat; if (b !== e.b0) { e.b0 = b; sfx("wing", e.pos, 1.2); }
  e.eye = 0; for (const q of e.fire) if (q.t > 0) flameStep(e, q, dt); if (!p) { e.cd = Math.max(e.cd, 2.5); return; } e.eye = 2; if (!e.mad) { e.mad = 1; sfx("dragonroar", e.pos.clone(), 3); G.book("dragon"); } e.cd -= dt;
  if (e.cd < 0) { e.cd = rnd(4.6, 6.4) / D.run; const q = e.fire.find((f) => !(f.t > 0)); if (q) { q.t = q.T = 1.9 / D.run; q.x = p.pos.x + p.vx * 0.55; q.z = p.pos.z + p.vz * 0.55; q.y = W.floor(q.x, p.pos.y + 1, q.z); q.hit = 0; sfx("dragonroar", e.pos.clone(), 1.6); } }
}
function flameStep(e, q, dt) {
  q.t -= dt; const k = 1 - q.t / q.T, m = q.m; m.visible = true; if (!q.dr) { q.dr = 1; drape(m, q.x, q.y, q.z, 6.6); } m.material.opacity = 0.35 + 0.35 * k + 0.2 * Math.sin(q.t * 22); if (Math.random() < dt * 40) { const a = rnd(0, TAU); FX.ember(v1.set(q.x + Math.cos(a) * 2.8, q.y + 0.15, q.z + Math.sin(a) * 2.8), "#ffb03a", 0.22, 0.5); }
  if (q.t < 0.55 && !q.go) { q.go = 1; setAct(e, "breathe", 1.3); sfx("fire", v1.set(q.x, q.y, q.z).clone(), 1.6); }
  if (q.t < 0.5) { const mo = e.m.userData.mouth.getWorldPosition(v2); for (let i = 0; i < 9; i++) { const f = Math.random(); FX.ember(v1.set(lerp(mo.x, q.x, f) + rnd(-0.5, 0.5) * (1 + f), lerp(mo.y, q.y, f) + rnd(-0.5, 0.5), lerp(mo.z, q.z, f) + rnd(-0.5, 0.5) * (1 + f)), pick(["#ff7a20", "#ffb84a", "#ff5010"]), 0.45 + f * 0.6, 0.3); } for (let i = 0; i < 14; i++) { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * 2.9; v1.set(q.x + Math.cos(a) * r, 0, q.z + Math.sin(a) * r); v1.y = Math.max(q.y - 1, G.W.H(v1.x, v1.z)) + rnd(0, 0.3) + Math.random() ** 2 * 2.2 * (1.2 - r / 3); FX.ember(v1, pick(["#ff7a18", "#ffb03a", "#ff5210"]), rnd(0.25, 0.7), 0.32); } }
  if (q.t < 0.25 && !q.hit) { q.hit = 1; FX.flash(v1.set(q.x, q.y + 1.5, q.z), "#ff8a30", 160, 0.6, 22); FX.shakeAt(v1, 0.4); for (let i = 0; i < 10; i++) FX.puff(v1.set(q.x + rnd(-2, 2), q.y + 0.4, q.z + rnd(-2, 2)), "#5a4a46", 1.4, 1.5, 1.4, 0.4); for (const p of G.alive()) if (Math.hypot(p.pos.x - q.x, p.pos.z - q.z) < 3 && Math.abs(p.pos.y - q.y) < 3) G.hurt(p, 1, { pos: V(q.x, q.y, q.z), kind: "dragon" }, { kn: 7, fire: 1 }); }
  if (q.t <= 0) { q.go = q.dr = 0; m.visible = false; }
}

/* ---------- vaščani in sova ---------- */
function villager(e, dt) { const [p, d] = near(e); e.eye = 0; let y = e.hy; e.s.look = 0; if (p && d < 6.5) { y = yawOf(p.pos.x - e.pos.x, p.pos.z - e.pos.z); if (p.busy === e) e.idle = "talk"; else { if (!e.met && !e.act) { e.met = 1; setAct(e, "wave", 1.8); } e.idle = ""; } } else { if (d > 14) e.met = 0; e.idle = e.v0 === 1 || e.v0 === 3 ? "" : "work"; if (e.idle === "work" && e.v0 === 2 && d < 30 && every(e, "ham", 1.1, 1.12, dt)) sfx("clang", e.pos, 0.12); } drive(e, y, 0, dt, 3); }
function owl(e, dt) { const [p, d] = near(e); e.eye = 0; e.idle = p && p.busy === e ? "call" : G.night < 0.3 && d > 7 ? "sleep" : ""; if (p && d < 10) { const a = angDiff(e.yaw, yawOf(p.pos.x - e.pos.x, p.pos.z - e.pos.z)); if (Math.abs(a) > 1) e.yaw += clamp(a, -2 * dt, 2 * dt); e.s.look = clamp(a, -1.4, 1.4); } if (d < 45 && every(e, "ho", 9, 18, dt)) say(e, "hoot", 0.8); }

const RUN = { zombie, skeleton, werewolf, woodcutter: werewolf, giant, centaur, troll, spider, villager, owl };
export function stepEnts(dt) {
  for (const e of G.ents) { const f = RUN[e.kind]; if (!f) continue; let d = 1e9; for (const p of G.team()) d = Math.min(d, d2(p.pos, e.pos)); e.dist = d; if (d > 130 && e.state !== "chase" && !(e.stone || e.mw)) { e.sl = (e.sl || 0) + dt; if (e.sl < 0.5) continue; } else e.sl = dt; e.t += dt;
    if (e.stun > 0 && e.kind !== "centaur") { e.stun -= dt; stepAct(e, dt); drive(e, e.yaw, 0, dt); continue; } if (e.kind !== "skeleton" || e.state !== "pile") stepAct(e, dt); f(e, Math.min(0.1, e.sl)); e.sl = 0; }
  /* pošasti iste vrste ne stojijo druga v drugi */
  const E = G.ents; for (let i = 0; i < E.length; i++) { const a = E[i]; if (a.dist > 60 || (a.kind !== "zombie" && a.kind !== "centaur" && a.kind !== "skeleton")) continue; for (let j = i + 1; j < E.length; j++) { const b = E[j]; if (b.kind !== a.kind) continue; const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, l = Math.hypot(dx, dz), R = a.r + b.r + 0.35; if (l < R && l > 0.01) { const k = (R - l) / l * 0.5; G.W.move(a.pos, -dx * k, -dz * k, a.r, a.h); G.W.move(b.pos, dx * k, dz * k, b.r, b.h); } } }
}
/* premik v prizor in animacija; daleč stran manj pogosto ali nič */
export function drawEnt(e, dt, cams) {
  const m = e.m; let c = 1e9; for (const q of cams) c = Math.min(c, q.distanceToSquared(e.pos)); const R = FAR[e.kind] * (G.lod || 1); m.visible = c < R * R && !e.hidden; if (!m.visible) return; const sh = c < (e.kind === "giant" || e.kind === "dragon" ? 1e4 : 1400) * (G.lod || 1); if (sh !== e.shd) { e.shd = sh; m.traverse((o) => { if (o.isMesh) { o.userData.cs ??= o.castShadow; o.castShadow = sh && o.userData.cs; } }); } m.position.copy(e.pos); if (e.dy) m.position.y += e.dy; m.rotation.y = e.yaw; if (e.scl) m.scale.setScalar(e.scl); e.adt = (e.adt || 0) + dt; if (c > 45 * 45 && e.kind !== "giant" && e.kind !== "dragon" && (G.fr + e.id) % (c > 80 * 80 ? 4 : 2)) return;
  const s = e.s; s.v = e.v; s.turn = e.turn; s.act = e.act || e.idle || ""; s.at = e.at; s.alert = e.eye === 2 ? 1 : e.eye ? 0.5 : 0; if (e.kind === "dragon") { s.air = e.air; s.vy = e.vy || 0; } if (e.tg && e.eye) s.look = clamp(angDiff(e.yaw, yawOf(e.tg.pos.x - e.pos.x, e.tg.pos.z - e.pos.z)), -1, 1); else if (e.kind !== "owl") s.look = 0; MO.animate(m, s, Math.min(0.1, e.adt)); e.adt = 0;
}

/* ---------- naselitev sveta ---------- */
export function populate() {
  const H = G.R.homes, W = G.W; G.ents = []; H.giant.forEach((h, i) => ent("giant", MO.giant({ v: i % 3 }), h.x, h.z, { hr: h.r, sleeper: h.sleep, wade: -1.4, cd: 0, r: 1.3, h: 6, yaw: i * 1.7 }));
  H.werewolf.forEach((h, i) => { const md = MO.woodcutter(), mw = MO.werewolf(); scene.add(md, mw); md.visible = mw.visible = false; ent("woodcutter", md, h.x, h.z, { hr: h.r, md, mw, cd: 0, hy: i * 2 + 0.6, wade: -0.12 }); });
  [3, 2, 2, 2, 1].forEach((n, i) => { const h = H.zombie[i]; for (let k = 0; k < n; k++) { const a = k * 2.2 + i, x = h.x + Math.cos(a) * k * 2.4, z = h.z + Math.sin(a) * k * 2.4; ent("zombie", MO.zombie({ v: (i + k) % 4 }), x, z, { hr: h.r, cd: 0, wade: -0.7 }); } });
  H.skeleton.forEach((h, i) => ent("skeleton", MO.skeleton({ v: i % 3 }), h.x, h.z, { hr: h.r, cd: 0 }));
  H.centaur.forEach((h, g) => { for (let k = 0; k < h.n; k++) { const q = h.path[k ? 0 : 0]; ent("centaur", MO.centaur({ v: h.n > 1 ? k + (g % 2) : 1 }), q[0] + k * 2.4, q[1] + k * 1.2, { path: h.path, pi: 1, gr: g, ox: k * 2.2, oz: k * 1.3, horn: (h.n > 1 ? k + (g % 2) : 1) === 1, cd: 0, noWood: 1, state: "path", side: k ? -1 : 1, home: V(h.path.reduce((a, b) => a + b[0], 0) / h.path.length, 0, h.path.reduce((a, b) => a + b[1], 0) / h.path.length) }); } });
  H.troll.forEach((h) => ent("troll", MO.troll({}), h.x, h.z, { hr: h.r, cd: 0, wade: -1.1, yaw: 0.2, y: h.y })); H.spider.forEach((h, i) => ent("spider", MO.spider({ s: h.s, v: i % 3 }), h.x, h.z, { hr: h.r, top: h.top, sc: h.s, y: h.top - 1.6 * h.s, cd: 1, sh: decal("#05030a"), state: "hang" }));
  G.R.npcs.forEach((n) => { if (n.k === "woodcutter") return; ent(n.k, n.k === "owl" ? MO.owl() : MO.villager({ v: n.v }), n.x, n.z, { y: n.y, yaw: n.yaw, hy: n.yaw, v0: n.v, tip: 0 }); });
  const d = G.dragon = ent("dragon", MO.dragon(), 90, -146, { y: 58, k: 0, air: 1, cd: 4, fire: [0, 1].map(() => ({ t: 0, m: decal("#ff5a14", true) })) }); return d;
}
