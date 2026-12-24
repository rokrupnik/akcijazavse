/* ===========================================================
   LAČNI LEVČEK  (avtor: Jakob)
   Levček že pet dni ni jedel. Lovi gazele, nosi meso domov,
   tekmuje s tigrom Rajo, beži pred krokodili in postane kralj savane.
   Pogon (izris, svet, vnos, zvok) je skupen z igro Jekleni sokol (sokol/core.js, world.js, fx.js);
   živali: levcek/animals.js, zemljevidi: levcek/savanna.js, zgodba: levcek/story.js.
   =========================================================== */
import { THREE, TAU, V, rnd, lerp, clamp, pick, damp, angDiff, tr, save, store, scene, camera, render, autoQuality, M, Batch, inp, pollInput, hit, lock, unlock, views, useView, layout, setLayout, viewPx, ptr, seats, setSeats, useMenu, presses, joiner, pads, usesKb, minp, rumble, sfx, setVol, music, stepMusic } from "./sokol/core.js";
import { hemi } from "./sokol/world.js";
import * as FX from "./sokol/fx.js";
import * as AN from "./levcek/animals.js";
import { buildMap } from "./levcek/savanna.js";
import { huds, HA, Menu, key, controlsHTML, padLine } from "./levcek/ui.js";
import { CHAPTERS } from "./levcek/story.js";
import { ambient } from "./levcek/sound.js";

const HEROES = AN.HEROES, NS = HEROES.length, stage = document.getElementById("stage");
const DIFF = [{ n: tr("Lahko", "Easy"), see: 0.72, run: 0.9, dmg: 0.5, raja: 1.5, hp: 0.7 }, { n: tr("Normalno", "Normal"), see: 1, run: 1, dmg: 1, raja: 1, hp: 1 }, { n: tr("Težko", "Hard"), see: 1.3, run: 1.07, dmg: 1.5, raja: 0.7, hp: 1.3 }], D = () => DIFF[save.diff];
const v1 = V(0, 0, 0), v2 = V(0, 0, 0), UP = V(0, 1, 0), yawOf = (dx, dz) => Math.atan2(-dx, -dz), d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const skin = (i) => HEROES[save.skin[i]], GR = 18;
{ const s = save.skin, ok = (k) => Number.isInteger(k) && k >= 0 && k < NS; if (!Array.isArray(s) || !ok(s[0]) || !ok(s[1]) || s[0] === s[1]) save.skin = [0, 2]; }

/* ===========================================================
   STANJE
   =========================================================== */
const mkP = (i) => ({ i, v: views[i], m: null, pos: V(0, 0, 0), vx: 0, vz: 0, vy: 0, yaw: 0, cy: 0, cp: -0.2, cd: 4.3, hp: 100, food: 50, sta: 100, dead: 0, inv: 0, act: "", at: 0, ad: 1, gnd: true, s: {} });
const PL = [mkP(0), mkP(1)];
export const G = { mode: "menu", n: 1, ents: [], items: [], medals: [], afters: [], W: null, map: null, L: null, sfx };
const two = () => G.n > 1, team = () => (two() ? PL : [PL[0]]), alive = () => team().filter((p) => !(p.dead > 0));
const pHit = (p, a) => { const I = p.v.inp; return !!I.now[a] && !I.was[a]; }, pHeld = (p, a) => !!p.v.inp.now[a];
const dyn = new THREE.Group(); scene.add(dyn);
/* igralne živali so skupne (vsako ima lahko le en igralec) */
const dolls = [], doll = (k) => { if (!dolls[k]) { scene.add(dolls[k] = AN.hero(k)); dolls[k].visible = false; } return dolls[k]; };
function setSkin(i, k) { const o = save.skin[i]; if (k === o) return; if (save.skin[1 - i] === k) dress(1 - i, o); dress(i, k); store(); }
function dress(i, k) { const p = PL[i]; save.skin[i] = k; if (p.m) p.m.visible = false; p.m = null; huds[i].hero(); if (p.carry) { p.m = doll(k); hang(p.carry, p); } }
const setAct = (o, a, d) => { o.act = a; o.at = 0; o.ad = d; };
const stepAct = (o, dt) => { if (!o.act) return; o.at += dt / o.ad; if (o.at >= 1) { o.act = ""; o.at = 0; } };
G.say = (who, t) => HA.say(who, name(t)); G.later = (t, fn) => G.afters.push({ t, fn });
const name = (t) => t.replace(/\{ime\}/g, skin(0).n);

/* ===========================================================
   MESO IN ŠAPE
   =========================================================== */
const goldMat = new THREE.MeshStandardMaterial({ color: "#ffc93a", emissive: "#a86400", emissiveIntensity: 0.7, roughness: 0.3, metalness: 0.7 }), padG = new THREE.SphereGeometry(1, 18, 12), glowG = new THREE.PlaneGeometry(1, 1);
function pawModel() { const g = new THREE.Group(), add = (x, y, sx, sy) => { const m = new THREE.Mesh(padG, goldMat); m.position.set(x, y, 0); m.scale.set(sx, sy, 0.05); m.castShadow = true; m.userData.shared = true; g.add(m); }; add(0, -0.07, 0.17, 0.13); [[-0.2, 0.1], [-0.075, 0.2], [0.075, 0.2], [0.2, 0.1]].forEach(([x, y]) => add(x, y, 0.062, 0.08)); return g; }
function addMeat(x, z, o = {}) { const m = AN.meat(!!o.gold), it = { m, pos: V(x, G.W.floor(x, o.y ?? 99, z), z), t: rnd(0, 9), by: null, vy: o.vy || 0, h: o.vy ? 0.5 : 0, yaw: rnd(0, TAU), ...o }; if (o.gold) m.traverse((q) => { if (q.isMesh) q.material = goldMat; }); dyn.add(m); m.position.copy(it.pos); G.items.push(it); return it; }
function hang(it, who) { it.by = who; it.pile = false; const mo = who.m.userData.mouth; mo.add(it.m); it.m.position.set(0, -0.03, -0.05); it.m.rotation.set(0, 0, Math.PI / 2); it.m.scale.setScalar(0.8); who.carry = it; }
function dropMeat(who, up = 2.5) { const it = who.carry; if (!it) return null; who.carry = null; it.by = null; dyn.add(it.m); it.m.scale.setScalar(1); it.pos.set(who.pos.x - Math.sin(who.yaw) * 0.7, G.W.floor(who.pos.x, who.pos.y + 0.6, who.pos.z), who.pos.z - Math.cos(who.yaw) * 0.7); it.h = 0.5; it.vy = up; return it; }
function killMeat(it) { const i = G.items.indexOf(it); if (i >= 0) G.items.splice(i, 1); it.m.removeFromParent(); if (it.by) it.by.carry = null; it.gone = true; }
function stepItems(dt) {
  for (const it of G.items) { if (it.by) continue; it.t += dt; if (it.h > 0 || it.vy > 0) { it.vy -= 14 * dt; it.h += it.vy * dt; if (it.h <= 0) { it.h = 0; it.vy = it.vy < -3 ? -it.vy * 0.35 : 0; } } const w = G.W.waterY; if (!it.pile && w !== undefined && it.pos.y < w - 0.05) { it.pos.y = w - 0.1; const s = G.map.den; const k = dt * 1.5 / Math.max(1, d2(it.pos, s)); it.pos.x += (s.x - it.pos.x) * k; it.pos.z += (s.z - it.pos.z) * k; const gy = G.W.H(it.pos.x, it.pos.z); if (gy > it.pos.y) it.pos.y = gy; }
    it.m.position.set(it.pos.x, it.pos.y + it.h + 0.2 + (it.pile ? 0 : Math.sin(it.t * 2.6) * 0.05), it.pos.z); it.m.rotation.set(0, it.pile ? it.yaw : it.t * 0.9, it.pile ? 0.15 : 0.35); if (it.gold && Math.random() < dt * 9) FX.ember(v1.copy(it.m.position), "#ffd34a", 0.16, 0.6); }
  for (const q of G.medals) { if (q.got) continue; q.m.rotation.y += dt * 1.6; q.m.position.y = q.y + 0.55 + Math.sin(G.t * 2 + q.x) * 0.07; for (const p of alive()) if (d2(p.pos, q) < 1.15 && Math.abs(p.pos.y - q.y) < 1.5) { q.got = true; q.m.visible = false; G.paws++; sfx("paw"); FX.sparks(q.m.position, 24, null, "#ffd34a", 4); HA.msg("🐾 " + tr("Zlata šapa!", "Golden paw!"), `${G.paws} / 3`, 1.8); break; } }
}

/* ===========================================================
   ŽIVALI
   =========================================================== */
function ent(kind, m, x, z, o = {}) { const u = m.userData, e = { kind, m, pos: V(x, G.W.floor(x, 99, z), z), home: V(x, 0, z), yaw: rnd(0, TAU), v: 0, turn: 0, r: Math.min(0.6, u.r || 0.4), h: Math.min(1, u.h || 1), alive: true, state: "", t: rnd(0, 5), det: 0, act: "", at: 0, ad: 1, s: {}, wx: x, wz: z, ...o }; m.position.copy(e.pos); m.rotation.y = e.yaw; dyn.add(m); G.ents.push(e); return e; }
function removeEnt(e) { e.alive = false; e.gone = true; if (e.carry) dropMeat(e); dyn.remove(e.m); }
/* prosta smer, najbližja želeni */
const OFF = [0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4, 2, -2, 2.7, -2.7];
function free(e, yaw, look = 3.2) { const W = G.W; for (const o of OFF) { const a = yaw + o * (e.side || 1), x = e.pos.x - Math.sin(a) * look, z = e.pos.z - Math.cos(a) * look, y = W.H(x, z); if (Math.abs(y - W.H(e.pos.x, e.pos.z)) > look * 0.7) continue; if (!e.wet && W.waterY !== undefined && y < W.waterY - 0.12) continue; const mx = (x + e.pos.x) / 2, mz = (z + e.pos.z) / 2; if (W.ok(x, y, z, e.r, e.h) && W.ok(mx, W.H(mx, mz), mz, e.r, e.h)) return a; } return yaw + Math.PI; }
/* premik: hitrost in smer se spreminjata gladko; vrne, ali je kaj v poti */
function drive(e, yaw, sp, dt, rate = 4) {
  /* če se dve sekundi ne premakne z mesta, gre naokoli */
  if (sp > 2) { e.pt0 = (e.pt0 || 0) + dt; if (e.pt0 > 1.6) { if (e.px !== undefined && Math.hypot(e.pos.x - e.px, e.pos.z - e.pz) < 2.2) { e.lost = 1; e.dt1 = rnd(1.4, 3); e.dy1 = e.yaw + pick([-1, 1]) * rnd(1.2, 2.6); e.ft = 0; } e.pt0 = 0; e.px = e.pos.x; e.pz = e.pos.z; } } else e.pt0 = 0, e.px = undefined; if (e.dt1 > 0) { e.dt1 -= dt; if (sp > 2 && !e.rt) yaw = e.dy1; }
  if (sp > 0.05) { e.ft = (e.ft || 0) - dt; if (e.ft <= 0 || e.fy === undefined) { e.ft = 0.12; e.fy = free(e, yaw, 1.6 + sp * 0.28); } yaw = e.fy; }
  const d = angDiff(e.yaw, yaw), t = clamp(d * 7, -rate, rate); e.turn = damp(e.turn, t, 10, dt); if (sp > 0.05 || Math.abs(d) > 0.3) e.yaw += clamp(t * dt, -Math.abs(d), Math.abs(d)); e.v = damp(e.v, sp * (Math.abs(d) > 1.6 ? 0.45 : 1), 5, dt);
  let bl = false; if (e.v > 0.05) { bl = G.W.move(e.pos, -Math.sin(e.yaw) * e.v * dt, -Math.cos(e.yaw) * e.v * dt, e.r, e.h); if (bl) { e.stuck = (e.stuck || 0) + dt; if (e.stuck > 0.5) { e.side = -(e.side || 1); e.stuck = 0; e.ft = 0; e.fy = e.yaw + rnd(1.5, 4.5); e.ft = 0.5; } } else e.stuck = 0; }
  let f = G.W.floor(e.pos.x, e.pos.y + 0.3, e.pos.z); if (e.wet && G.W.waterY !== undefined) f = Math.max(f, G.W.waterY - 0.5); e.pos.y = f > e.pos.y ? damp(e.pos.y, f, 16, dt) : Math.max(f, e.pos.y - 9 * dt); return bl;
}
/* pot okoli ovir: iskanje v širino po mreži 1,6 m; uporabi se samo, ko žival obtiči */
const CE = 1.6; function route(e, x, z, all) {
  const W = G.W, N = W.nav ? W.nav.N : Math.ceil(300 / CE), h0 = N * CE / 2, c = (q) => clamp((q + h0) / CE | 0, 1, N - 2); if (!W.nav) { const H = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const X = (i + 0.5) * CE - h0, Z = (j + 0.5) * CE - h0, y = W.H(X, Z); H[j * N + i] = Math.hypot(X, Z) < 150 && W.ok(X, y, Z, 0.55, 1) && !(W.waterY !== undefined && y < W.waterY - 0.12) ? y : NaN; } W.nav = { N, H, near: (k, m) => { const x0 = (k % N + 0.5) * CE - h0, z0 = ((k / N | 0) + 0.5) * CE - h0, x1 = (m % N + 0.5) * CE - h0, z1 = ((m / N | 0) + 0.5) * CE - h0; let y = W.H(x0, z0); const g = Math.hypot(x1 - x0, z1 - z0) / 4 * 1.15; for (const t of [0.25, 0.5, 0.75, 1]) { const X = lerp(x0, x1, t), Z = lerp(z0, z1, t), Y = W.H(X, Z); if (Math.abs(Y - y) > g || !W.ok(X, Y, Z, 0.6, 1)) return false; y = Y; } return true; } }; }
  const H = W.nav.H, near = (i, j) => { for (let q = 0; q < 6; q++) for (let b = -q; b <= q; b++) for (let a = -q; a <= q; a++) { const k = clamp(j + b, 1, N - 2) * N + clamp(i + a, 1, N - 2); if (H[k] === H[k]) return k; } return -1; }, S = near(c(e.pos.x), c(e.pos.z)), T = near(c(x), c(z)); if (T < 0 || (S < 0 && !all)) return null;
  const from = new Int32Array(N * N).fill(-1), Q = [T], nb = [1, -1, N, -N, N + 1, N - 1, 1 - N, -N - 1]; from[T] = T; for (let q = 0; q < Q.length && (all || from[S] < 0); q++) { const k = Q[q]; for (let n = 0; n < 8; n++) { const m = k + nb[n]; if (from[m] >= 0 || !(Math.abs(H[m] - H[k]) < CE * (n > 3 ? 1.3 : 0.95))) continue; if (n > 3) { const dx = nb[n] === N + 1 || nb[n] === 1 - N ? 1 : -1; if (H[k + dx] !== H[k + dx] || H[m - dx] !== H[m - dx]) continue; } if (!W.nav.near(k, m)) continue; from[m] = k; Q.push(m); } } if (all) return (X, Z) => { const k = near(c(X), c(Z)); return k >= 0 && from[k] >= 0; }; if (from[S] < 0) return null;
  const P = []; for (let k = S; k !== T && P.length < 400; k = from[k]) P.push([(k % N + 0.5) * CE - h0, ((k / N | 0) + 0.5) * CE - h0]); return P;
}
/* iz pasti (ali s skale) žival skoči na najbližje odprto mesto */
function leapOut(e) { const W = G.W, d = G.map.den, home = (W.home ??= route(e, d.x - Math.sin(d.yaw) * 6, d.z - Math.cos(d.yaw) * 6, true)); if (!home) return false; for (let r = 5; r < 45; r += 1.5) for (let i = 0; i < 20; i++) { const a = i / 20 * TAU + r, x = e.pos.x + Math.cos(a) * r, z = e.pos.z + Math.sin(a) * r, y = W.H(x, z); if (y > e.pos.y + 1 || (G.map.rock && y > G.map.rock.y - 6.5) || (W.waterY !== undefined && y < W.waterY + 0.1) || !W.ok(x, y, z, 0.8, 1) || !home(x, z)) continue; e.lp = { a: e.pos.clone(), b: V(x, y, z), t: 0, T: 0.5 + r * 0.035 }; e.yaw = yawOf(x - e.pos.x, z - e.pos.z); sfx("leap", e.pos); return true; } return false; }
function stepLeap(e, dt) { const l = e.lp; if (!l) return false; l.t = Math.min(1, l.t + dt / l.T); e.pos.lerpVectors(l.a, l.b, l.t); e.pos.y += Math.sin(l.t * Math.PI) * 2.5; e.act = "pounce"; e.at = l.t; e.v = 6; if (l.t >= 1) { e.lp = null; e.act = ""; e.dt1 = 0; e.px = undefined; sfx("land", e.pos); FX.dust(v1.copy(l.b), 10, null, "#cdb283", 0.9); } return true; }
const goTo = (e, x, z, sp, dt, rate) => { const d = Math.hypot(x - e.pos.x, z - e.pos.z);
  if (e.lost) { e.lost = 0; e.rt = d > 3 && route(e, x, z); if (d > 3 && !e.rt && (e.kind === "raja" || e.kind === "hyena")) { const q = G.map.den; if (route(e, q.x - Math.sin(q.yaw) * 6, q.z - Math.cos(q.yaw) * 6)) e.prey = null; else if (leapOut(e)) return d; } e.ri = 0; e.rx = x; e.rz = z; e.rs = 0; }
  if (e.rt) { e.rs += dt; while (e.ri < e.rt.length && Math.hypot(e.rt[e.ri][0] - e.pos.x, e.rt[e.ri][1] - e.pos.z) < 1) e.ri++; if (e.ri >= e.rt.length || e.rs > 14 || d < 3 || (e.rs > 5 && Math.hypot(x - e.rx, z - e.rz) > 14)) e.rt = null; else { const q = e.rt[e.ri]; e.fy = yawOf(q[0] - e.pos.x, q[1] - e.pos.z); e.ft = 1; e.dt1 = 0; drive(e, e.fy, Math.min(sp, 6.5), dt, 7); if (!e.rt) e.ft = 0; return d; } }
  drive(e, yawOf(x - e.pos.x, z - e.pos.z), d < 0.4 ? 0 : Math.min(sp, 0.6 + d * 2), dt, rate); return d; };
const hop = (e, vy) => { if (!(e.air > 0)) { e.air = 1e-3; e.vy = vy; e.ay = 0; } };
function draw(e, dt) {
  const m = e.m, c = Math.min(...team().map((p) => p.pos.distanceToSquared(e.pos))); m.visible = c < 170 * 170; if (e.air > 0) { e.vy -= GR * dt; e.ay += e.vy * dt; if (e.ay <= 0 && e.vy < 0) { e.ay = 0; e.air = 0; } }
  m.position.set(e.pos.x, e.pos.y + (e.ay || 0) + (e.dy || 0), e.pos.z); m.rotation.y = e.yaw; if (!m.visible) return; e.adt = (e.adt || 0) + dt; if (c > 70 * 70 && (G.fr + (e.id ??= rnd(0, 9) | 0)) % 3) return; const s = e.s; s.v = e.v; s.turn = e.turn; s.act = e.act || e.idle || ""; s.at = e.at; s.air = e.air > 0; s.vy = e.vy || 0; s.alert = e.al || 0; s.crouch = e.cr || 0; s.look = e.look || 0; AN.animate(m, s, e.adt); e.adt = 0;
}

/* ---------- gazele ---------- */
function addGaz(q, o = {}) { for (let i = 0; i < 20; i++) { const a = rnd(0, TAU), r = rnd(1, q.r || 9), x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r; if (G.W.ok(x, G.W.H(x, z), z, 0.45, 1)) return ent("gaz", AN.gazelle(o), x, z, { herd: q, state: "graze", idle: "graze", gt: rnd(2, 8), str: 1, zz0: rnd(0, 9), young: o.young, ...o }); } }
/* kako močno žival (gazela) zazna igralca: 0 nič … več = hitreje */
function sense(e, p) {
  const d = d2(e.pos, p.pos); if (d > 42) return 0; const sp = Math.hypot(p.vx, p.vz), c = G.W.cover(p.pos.x, p.pos.z) * (p.cr > 0.5 ? 1 : 0.35), noise = sp < 0.4 ? 0.35 : p.cr > 0.5 ? 0.45 : sp < 5.4 ? 0.85 : 1.35;
  const back = Math.abs(angDiff(e.yaw, yawOf(p.pos.x - e.pos.x, p.pos.z - e.pos.z))) > 1.7 ? 0.7 : 1, R = 25 * noise * back * (1 - c * 0.72) * D().see * (G.L.night ? 0.72 : 1) * (G.L.ears || 1); return d < R ? 0.35 + 2.6 * (1 - d / R) : 0;
}
function alarm(e, from, strong) { if (e.state === "flee") { e.ft2 = Math.max(e.ft2, 2.5); return; } e.state = "flee"; e.idle = ""; e.act = ""; e.ft2 = rnd(5, 7.5); e.fa = 0; e.det = 1; e.from = from; e.zz = rnd(0, 9); sfx("snort", e.pos, 0.8); hop(e, 3.4); if (strong) for (const q of G.ents) if (q !== e && q.kind === "gaz" && q.alive && q.state !== "flee" && d2(q.pos, e.pos) < 20) G.later(rnd(0.1, 0.5), () => { if (q.alive) alarm(q, from, false); }); }
function stepGaz(e, dt) {
  e.t += dt; stepAct(e, dt); const hunters = G.raja && G.raja.alive && G.raja.state === "hunt" ? [...alive(), G.raja] : alive(); let mx = 0, who = null, nd = 1e9, nw = null;
  for (const p of hunters) { const d = d2(e.pos, p.pos); if (d < nd) { nd = d; nw = p; } const k = p.kind ? (d < (p.v > 5 ? 19 : 8) ? 2 : 0) : sense(e, p); if (k > mx) { mx = k; who = p; } }
  e.det = clamp(e.det + (mx > 0 ? mx * dt : -0.22 * dt), 0, 1.05); if (who) e.from = who;
  if (e.gold && Math.random() < dt * 12) FX.ember(v1.set(e.pos.x + rnd(-0.4, 0.4), e.pos.y + rnd(0.3, 1.1), e.pos.z + rnd(-0.4, 0.4)), "#ffd34a", 0.14, 0.8);
  if (e.state === "flee") {
    e.fa += dt; e.ft2 -= dt; const th = e.from && !e.from.gone ? e.from : nw, dx = e.pos.x - th.pos.x, dz = e.pos.z - th.pos.z, td = Math.hypot(dx, dz); let yaw = yawOf(dx, dz) + Math.sin(e.t * 1.9 + e.zz) * (td < 9 ? 0.75 : 0.3);
    const far = d2(e.pos, e.herd); if (far > (e.gold ? 26 : 48)) { const hy = yawOf(e.herd.x - e.pos.x, e.herd.z - e.pos.z); yaw += angDiff(yaw, hy) * (td < 7 ? 0.25 : 0.55); }
    const tired = e.fa > (e.gold ? 8 : 6.5) ? (e.gold ? 0.7 : 0.8) : 1, sp = (e.gold ? 10.6 : e.young ? 7.8 : 8.9) * tired * D().run * e.str; if (e.gold && e.fa > 13) e.fa = 0;
    const b = drive(e, yaw, sp, dt, td < 6 ? 5.5 : 3.6); e.al = 0; if (e.v > 6 && !(e.air > 0) && Math.random() < dt * (e.gold ? 0.8 : 0.45)) hop(e, rnd(3, 4.4)); if (b) e.zz += 1;
    if (Math.random() < dt * 5 && e.v > 5) FX.dust(v1.set(e.pos.x, e.pos.y + 0.1, e.pos.z), 1, null, "#cdb283", 0.45); if ((e.ht = (e.ht || 0) - dt) <= 0 && td < 30) { e.ht = 0.23; sfx("hoof", e.pos, 0.6); }
    if (e.ft2 <= 0 && td > 24) { e.state = "graze"; e.gt = rnd(1.5, 4); e.det = 0.45; } return;
  }
  if (e.det >= 1 || (nd < 2.2 && nw && !(nw.pn) && !(G.W.cover(nw.pos.x, nw.pos.z) > 0.5 && nw.cr > 0.5))) return alarm(e, who || nw, true);
  if (e.det > 0.38 && e.from) { e.idle = ""; e.al = damp(e.al || 0, 1, 7, dt); const y = yawOf(e.from.pos.x - e.pos.x, e.from.pos.z - e.pos.z), d = angDiff(e.yaw, y); e.look = clamp(d, -1.2, 1.2); drive(e, Math.abs(d) > 1.2 ? y : e.yaw, 0, dt, 1.6); return; }
  e.al = damp(e.al || 0, 0, 3, dt); e.look = 0; e.gt -= dt;
  if (e.state === "walk") { const d = goTo(e, e.wx, e.wz, 1.3, dt, 1.8); e.idle = ""; if (d < 0.8 || e.gt <= 0) { e.state = "graze"; e.gt = rnd(3, 9); } }
  else { e.idle = (e.t * 0.13 + e.zz0 | 0) % 4 ? "graze" : ""; drive(e, e.yaw, 0, dt); if (e.gt <= 0) { const a = rnd(0, TAU), r = rnd(1, e.herd.r || 9); e.wx = e.herd.x + Math.cos(a) * r; e.wz = e.herd.z + Math.sin(a) * r; e.state = "walk"; e.gt = 9; } }
}
/* ulov: gazela se zvrne, čez hip ostane meso */
function catchGaz(e, by) {
  if (!e.alive) return; const pl = by.kind ? null : by;
  if (e.gold && !e.hit1) { e.hit1 = 1; e.fa = 0; hop(e, 5); FX.sparks(e.pos, 30, null, "#ffd34a", 6); HA.msg(tr("Skoraj!", "So close!"), tr("Zlata gazela se je izmuznila. Še enkrat!", "The golden gazelle slipped away. Once more!")); sfx("snort", e.pos); alarm(e, by, false); e.inv = 1; return; }
  e.alive = false; e.idle = ""; setAct(e, "down", 0.55); e.v = 0; e.gone = false; sfx("catch", e.pos); FX.dust(v1.set(e.pos.x, e.pos.y + 0.3, e.pos.z), 12, null, "#d6bd8c", 1); FX.ring(e.pos, 2.4, "#ffe0a0", 0.4); G.downs.push(e);
  if (pl) { G.caught++; pl.caught++; rumble(0.6, 0.6, 180, pl.v.inp); if (e.gold) G.goldN++; if (G.L.survive) { pl.sta = 100; huds[pl.i].msg("🍖 " + G.caught, "", 1.2); } else if (!e.gold && G.caught <= 3) huds[pl.i].msg(tr("Ulov!", "Gotcha!"), "", 1.4); }
  for (const q of G.ents) if (q !== e && q.kind === "gaz" && q.alive && d2(q.pos, e.pos) < 26) G.later(rnd(0, 0.5), () => { if (q.alive) alarm(q, by, false); });
}
function stepDowns(dt) {
  for (let i = G.downs.length - 1; i >= 0; i--) { const e = G.downs[i]; e.dt2 = (e.dt2 || 0) + dt; e.at = Math.min(1, e.at + dt / e.ad); const f = G.W.floor(e.pos.x, e.pos.y + 0.3, e.pos.z); e.pos.y = damp(e.pos.y, f, 10, dt); draw(e, dt); if (e.dt2 < 1.15) continue;
    G.downs.splice(i, 1); dyn.remove(e.m); for (let k = 0; k < 9; k++) FX.puff(v1.set(e.pos.x + rnd(-0.5, 0.5), e.pos.y + rnd(0.1, 0.7), e.pos.z + rnd(-0.5, 0.5)), "#e9dcc0", 0.7, 0.7, 0.6, 0.6); const n = e.gold ? 1 : e.young ? 1 : 2; for (let k = 0; k < n; k++) addMeat(e.pos.x + rnd(-0.6, 0.6), e.pos.z + rnd(-0.6, 0.6), { vy: rnd(3, 4.5), gold: e.gold, y: e.pos.y + 0.6 }); sfx("yum", e.pos, 0.7); }
}
function refill(dt) { G.rt -= dt; if (G.rt > 0) return; G.rt = 3; const L = G.L, n = G.ents.filter((e) => e.kind === "gaz" && e.alive && !e.gold).length; if (n >= L.pop) return; const hs = G.map.herds.filter((h) => alive().every((p) => d2(p.pos, h) > 48)); if (hs.length) { const h = pick(hs); for (let i = 0; i < Math.min(3, L.pop - n); i++) addGaz(h, { young: Math.random() < 0.2 }); } }

/* ---------- hijene ---------- */
function wave(n, boss) { const cs = G.map.camps; G.giggle(); for (let i = 0; i < n; i++) { const c = cs[(G.waveN + (i % 2)) % cs.length], a = rnd(0, TAU), o = { boss }, e = ent("hyena", AN.hyena(o), c.x + Math.cos(a) * rnd(1, 4), c.z + Math.sin(a) * rnd(1, 4), { ...o, state: "come", hp: (boss ? 15 : 3) * D().hp, cd: rnd(1, 2), camp: c, side: pick([-1, 1]), wet: true }); e.max = e.hp; e.r = boss ? 0.6 : 0.42; if (boss) G.boss = e; } G.waveN += 1; }
G.giggle = () => { sfx("giggle"); G.later(0.7, () => sfx("giggle")); }; G.wave = (n, b) => wave(b ? n : Math.max(1, n + (two() ? 1 : 0) + (save.diff - 1)), b); G.foes = () => G.ents.some((e) => e.kind === "hyena" && e.alive && e.state !== "gone");
function scare(e, from, t) { e.state = "scared"; e.st = t; e.from = from; e.act = ""; if (e.carry) dropMeat(e); }
function hitHyena(e, dmg, p) {
  if (!e.alive || e.state === "gone") return; const k = e.dizzy > 0 ? 2 : 1; e.hp -= dmg * k; setAct(e, "hurt", 0.35); if (e.carry) dropMeat(e); sfx("yelp", e.pos, e.boss ? 1 : 0.8); FX.dust(v1.set(e.pos.x, e.pos.y + 0.6, e.pos.z), 6, null, "#d8c49a", 0.7); const d = Math.max(0.1, d2(e.pos, p.pos)); if (!e.boss) { e.kx = (e.pos.x - p.pos.x) / d * 7; e.kz = (e.pos.z - p.pos.z) / d * 7; } e.mad = p; if (e.state !== "charge" && !e.boss) e.state = "fight";
  if (e.boss) { const q = e.hp / e.max; if ((q < 0.65 && !e.c1) || (q < 0.32 && !e.c2)) { if (q < 0.32) e.c2 = 1; e.c1 = 1; wave(2); HA.msg(tr("Kraljica kliče pomoč!", "The Queen calls for help!")); } }
  if (e.hp <= 0) { e.cr = 0; e.state = "gone"; e.st = 0; G.chased++; if (p.hp !== undefined && !p.kind) p.beat++; e.dizzy = 0; if (e.boss) { G.boss = null; HA.msg(tr("Kraljica hijen beži!", "The Hyena Queen runs away!"), "🎉", 3); sfx("win"); for (const q of G.ents) if (q.kind === "hyena" && q !== e) { q.state = "gone"; q.st = 0; } } }
}
function stepHyena(e, dt) {
  e.t += dt; stepAct(e, dt); if (stepLeap(e, dt)) return; e.cd -= dt; if (e.kx) { G.W.move(e.pos, e.kx * dt, e.kz * dt, e.r, 0.8); e.kx = damp(e.kx, 0, 7, dt); e.kz = damp(e.kz, 0, 7, dt); if (Math.abs(e.kx) + Math.abs(e.kz) < 0.2) e.kx = 0; } if ((e.gl = (e.gl ?? rnd(3, 12)) - dt) < 0) { e.gl = rnd(7, 18); sfx("giggle", e.pos, 0.6); }
  const ps = alive(), P0 = ps.sort((a, b) => d2(a.pos, e.pos) - d2(b.pos, e.pos))[0], sp = e.boss ? 6 : 6.6;
  if (e.state === "gone" || e.state === "scared") { e.st = e.state === "gone" ? e.st + dt : e.st - dt; const th = e.state === "gone" ? e.camp : null; if (th) { const d = goTo(e, th.x, th.z, 9, dt); if (d < 5 || e.st > 12) removeEnt(e); } else { const f = e.from; drive(e, yawOf(e.pos.x - f.pos.x, e.pos.z - f.pos.z), 8.6, dt); if (e.st <= 0) e.state = "come"; } return; }
  if (e.carry) { const d = goTo(e, e.camp.x, e.camp.z, 6.1, dt); if (d < 4) { const it = e.carry; e.carry = null; killMeat(it); if (it.gold) { addMeat(G.map.far.x, G.map.far.z, { gold: true }); } HA.msg(tr("Hijena je odnesla meso!", "A hyena stole the meat!"), "", 1.6); removeEnt(e); G.chased++; } return; }
  if (e.dizzy > 0) { e.dizzy -= dt; drive(e, e.yaw + Math.sin(e.t * 6) * 0.4, 0.4, dt); if (Math.random() < dt * 8) FX.ember(v1.set(e.pos.x + Math.cos(e.t * 5) * 0.6, e.pos.y + 1.9, e.pos.z + Math.sin(e.t * 5) * 0.6), "#ffe36a", 0.25, 0.5); return; }
  if (e.state === "charge") { e.st -= dt; if (e.st > 1.15) { drive(e, P0 ? yawOf(P0.pos.x - e.pos.x, P0.pos.z - e.pos.z) : e.yaw, 0, dt, 7); e.cr = 1; e.cy = e.yaw; if (Math.random() < dt * 12) FX.dust(v1.set(e.pos.x, e.pos.y + 0.1, e.pos.z), 2, null, "#c9ae7e", 0.7); return; } e.cr = 0; e.yaw = e.cy; e.v = 12.5; const b = G.W.move(e.pos, -Math.sin(e.yaw) * 12.5 * dt, -Math.cos(e.yaw) * 12.5 * dt, e.r, 0.9); e.pos.y = damp(e.pos.y, G.W.floor(e.pos.x, e.pos.y + 0.4, e.pos.z), 14, dt); FX.dust(v1.set(e.pos.x, e.pos.y + 0.1, e.pos.z), 1, null, "#c9ae7e", 0.8); for (const p of ps) if (d2(p.pos, e.pos) < 1.35 && p.pos.y < e.pos.y + 1 && !(p.inv > 0)) { hurtP(p, 24, e, 11); e.state = "fight"; e.cd = 2.2; return; } if (e.st <= 0 || b) { e.state = "fight"; e.dizzy = 2.4; e.v = 0; sfx("yelp", e.pos); FX.shakeAt(e.pos, 0.3); } return; }
  /* cilj: meso (na tleh ali v brlogu) ali igralec, ki jo je razjezil */
  const wantP = e.boss || (P0 && (e.mad || d2(P0.pos, e.pos) < (P0.carry ? 14 : 5) || !G.items.some((m) => !m.by))); let it = null;
  if (!wantP) { let b = 1e9; for (const m of G.items) { if (m.by || m.gold && !G.L.deliver) continue; const d = d2(m.pos, e.pos) + (m.pile ? 6 : 0); if (d < b) { b = d; it = m; } } }
  if (it) { const d = goTo(e, it.pos.x, it.pos.z, sp, dt); if (d < 1.1) { if (it.pile) { G.stock = Math.max(0, G.stock - 1); HA.msg(tr("Hijena ti krade meso!", "A hyena is stealing your meat!"), tr("Udari jo, da ga izpusti", "Hit her and she will drop it"), 2); } hang(it, e); sfx("munch", e.pos); } return; }
  if (!P0) { goTo(e, G.map.den.x, G.map.den.z, 3, dt); return; }
  const d = d2(P0.pos, e.pos), y = yawOf(P0.pos.x - e.pos.x, P0.pos.z - e.pos.z); e.al = 1;
  if (e.act === "bite") { drive(e, y, e.at < 0.45 ? 5.5 : 0, dt, 6); if (e.at > 0.4 && !e.bit) { e.bit = 1; if (d < (e.boss ? 2.3 : 1.75) && Math.abs(P0.pos.y - e.pos.y) < 1.1) hurtP(P0, e.boss ? 16 : 9, e, 5); } return; }
  if (d > 6) { goTo(e, P0.pos.x, P0.pos.z, sp + 1, dt); if (d > 34) e.mad = null; return; }
  if (e.cd <= 0) { if (e.boss && Math.random() < 0.6) { e.state = "charge"; e.st = 2.1; e.cd = 3; sfx("giggle", e.pos, 1.3); return; } if (d < 3) { e.cd = rnd(1.5, 2.7) / (e.boss ? 1.3 : 1); setAct(e, "bite", 0.6); e.bit = 0; sfx("grr", e.pos); return; } }
  drive(e, d > 2.7 ? y + 0.5 * e.side : d < 2 ? y + 2.4 * e.side : y + 1.45 * e.side, d > 2.7 ? 4.6 : 3.2, dt, 6); if (Math.random() < dt * 0.3) e.side = -e.side;
}

/* ---------- tiger Raja: tekmec, nato prijatelj ---------- */
G.addRaja = (ally) => { const m = G.map, q = ally ? m.camps[0] : m.rock || m.herds[1], e = G.raja = ent("raja", AN.rival(), q.x, q.z, { state: ally ? "ally" : "idle", idle: ally ? "" : "sit", hp: 1, cd: 0, camp: q, rest: 0 }); if (!ally && m.rock) e.pos.y = m.rock.y; e.yaw = yawOf(m.den.x - q.x, m.den.z - q.z); const f = m.ramp || q; e.base = V(f.x, 0, f.z); };
function stepRaja(e, dt) {
  e.t += dt; stepAct(e, dt); if (e.kx) { G.W.move(e.pos, e.kx * dt, e.kz * dt, e.r, 0.8); e.kx = damp(e.kx, 0, 7, dt); e.kz = damp(e.kz, 0, 7, dt); if (Math.abs(e.kx) + Math.abs(e.kz) < 0.2) e.kx = 0; }
  const near = alive()[0] && alive().reduce((a, b) => (d2(a.pos, e.pos) < d2(b.pos, e.pos) ? a : b));
  if (e.state === "idle") { e.v = damp(e.v, 0, 6, dt); if (near) e.look = clamp(angDiff(e.yaw, yawOf(near.pos.x - e.pos.x, near.pos.z - e.pos.z)), -1.1, 1.1); return; }
  if (stepLeap(e, dt)) return; if (e.state === "hunt" && !e.off) { e.off = 1; e.idle = ""; if (leapOut(e)) return; }
  if (e.state === "sad") { if (e.carry) killMeat(e.carry); const d = goTo(e, e.base.x, e.base.z, 3, dt); e.idle = d < 1.5 ? (G.rajaFed ? "eat" : "lie") : ""; if (!G.rajaFed) for (const p of alive()) if (p.carry && d2(p.pos, e.pos) < 2.6) { const it = p.carry; dropMeat(p); it.pos.set(e.pos.x - Math.sin(e.yaw) * 1.1, G.W.H(e.pos.x, e.pos.z), e.pos.z - Math.cos(e.yaw) * 1.1); it.locked = true; G.rajaFed = true; sfx("yum"); sfx("grr", e.pos); FX.sparks(e.pos, 20, null, "#ff9ad0", 3); } return; }
  if (e.state === "ally") { const h = G.ents.filter((q) => q.kind === "hyena" && q.alive && q.state !== "gone").sort((a, b) => d2(a.pos, e.pos) - d2(b.pos, e.pos))[0]; e.cd -= dt; e.idle = ""; if (h) { const d = goTo(e, h.pos.x, h.pos.z, 8, dt, 6); if (d < 2.1 && e.cd <= 0) { e.cd = 1.7; setAct(e, "swipe", 0.45); sfx("claw", e.pos); hitHyena(h, 1, e); } } else if (near) { const d = d2(near.pos, e.pos); if (d > 5) goTo(e, near.pos.x, near.pos.z, 7, dt); else { drive(e, e.yaw, 0, dt); e.idle = "sit"; } } return; }
  /* lov */
  e.idle = ""; if (e.rest > 0) { e.rest -= dt; drive(e, e.yaw, 0, dt); e.idle = "sit"; return; }
  if (e.carry) { if (goTo(e, e.base.x, e.base.z, 5.2 / D().raja ** 0.4, dt) < 1.6) { const it = e.carry; e.carry = null; killMeat(it); G.rajaN++; e.rest = 7 * D().raja; const q = addMeat(e.base.x + rnd(-1, 1), e.base.z + rnd(-1, 1)); q.pile = q.locked = true; G.rajaPile.push(q); HA.msg("🐯 " + tr("Raja ima ", "Raja has ") + G.rajaN + " / 5", "", 1.6); if (G.rajaN >= 5 && G.race) { G.deaths++; G.rajaN = 0; G.rajaPile.forEach(killMeat); G.rajaPile = []; G.stock0(); HA.msg(tr("Raja je bil hitrejši!", "Raja was faster!"), tr("Revanša! Začneta znova.", "Rematch! You both start again."), 3.5); sfx("lose"); } } return; }
  const it = G.items.filter((m) => !m.by && !m.pile && !m.locked && m.raja).sort((a, b) => d2(a.pos, e.pos) - d2(b.pos, e.pos))[0]; if (it) { if (goTo(e, it.pos.x, it.pos.z, 5, dt) < 1.1) hang(it, e); return; }
  if (!e.prey || !e.prey.alive || e.pt <= 0) { const c = G.ents.filter((q) => q.kind === "gaz" && q.alive && !q.gold).sort((a, b) => d2(a.pos, e.pos) - d2(b.pos, e.pos)); e.prey = c[Math.min(c.length - 1, rnd(0, 3) | 0)]; e.pt = 26; e.sp = 0; if (!e.prey) return; }
  e.pt -= dt; const q = e.prey, d = d2(q.pos, e.pos); if (d < 11.5 || e.sp > 0) { e.sp += dt; goTo(e, q.pos.x, q.pos.z, e.sp < 6 ? 12.2 : 6, dt, 5); e.cr = 0; if (e.sp > 7) { e.rest = 3.5 * D().raja; e.prey = null; e.sp = 0; } if (d < 2.3) { setAct(e, "pounce", 0.4); const n0 = G.items.length; catchGaz(q, e); e.prey = null; e.rest = 1.3; G.later(1.3, () => G.items.slice(n0).forEach((m) => { if (d2(m.pos, q.pos) < 2) m.raja = 1; })); } }
  else { goTo(e, q.pos.x, q.pos.z, 4.2, dt); e.cr = d < 26 ? 1 : 0; }
}

/* ---------- krokodili ---------- */
G.addCrocs = () => { for (const c of G.map.crocs) { const e = ent("croc", AN.croc(), c.x, c.z, { seg: c, wet: true, state: "swim", cd: rnd(0, 2), k: rnd(0, 1), kd: 1, warn: 0 }); e.yaw = c.yaw; } };
function stepCroc(e, dt) {
  const W = G.W, w = W.waterY, c = e.seg; e.t += dt; stepAct(e, dt); e.cd -= dt; let t = null, td = 1e9;
  for (const p of alive()) { if (W.H(p.pos.x, p.pos.z) > w - 0.25 || p.pos.y > w + 1.5) continue; const d = d2(p.pos, e.pos); if (d < 15 && d < td && Math.hypot(p.pos.x - (c.x + c.x2) / 2, p.pos.z - (c.z + c.z2) / 2) < 26) { t = p; td = d; } }
  let sp, yaw; if (e.state === "away") { e.st -= dt; const q = e.from; yaw = yawOf(e.pos.x - q.pos.x, e.pos.z - q.pos.z); sp = 3.5; if (e.st <= 0) e.state = "swim"; }
  else if (t) { yaw = yawOf(t.pos.x - e.pos.x, t.pos.z - e.pos.z); const inW = t.pos.y < w - 0.02; sp = td < 2.1 ? 0 : inW ? 3.7 : 2.6;
    if (td < 3.1 && e.cd <= 0 && !e.act) { e.warn += dt; if (Math.random() < dt * 14) FX.dust(v1.set(e.pos.x - Math.sin(e.yaw) * 1.7, w + 0.1, e.pos.z - Math.cos(e.yaw) * 1.7), 2, UP, "#dff6ff", 0.5); if (e.warn > (inW ? 0.55 : 1.1)) { e.warn = 0; e.cd = 2.6; setAct(e, "bite", 0.55); e.bit = 0; sfx("snap", e.pos); FX.dust(v1.set(e.pos.x, w + 0.2, e.pos.z), 12, UP, "#e8f8ff", 1.1); } } else if (td > 3.4) e.warn = 0;
    if (e.act === "bite") { sp = 6; if (e.at > 0.35 && !e.bit) { e.bit = 1; const hx = e.pos.x - Math.sin(e.yaw) * 1.7, hz = e.pos.z - Math.cos(e.yaw) * 1.7; if (Math.hypot(t.pos.x - hx, t.pos.z - hz) < 1.5 && t.pos.y < w + 1) hurtP(t, 27, e, 8); } } }
  else { e.k += dt * 0.055 * e.kd; if (e.k > 1 || e.k < 0) { e.k = clamp(e.k, 0, 1); e.kd = -e.kd; } const x = lerp(c.x, c.x2, e.k), z = lerp(c.z, c.z2, e.k); yaw = yawOf(x - e.pos.x, z - e.pos.z); sp = Math.min(2, Math.hypot(x - e.pos.x, z - e.pos.z)); }
  const d = angDiff(e.yaw, yaw), tr2 = clamp(d * 3, -1.7, 1.7); e.turn = damp(e.turn, tr2, 6, dt); e.yaw += e.turn * dt; e.v = damp(e.v, sp * (Math.abs(d) > 1.2 ? 0.3 : 1), 3, dt); const nx = e.pos.x - Math.sin(e.yaw) * e.v * dt, nz = e.pos.z - Math.cos(e.yaw) * e.v * dt;
  if (W.H(nx, nz) < w - 0.42 || W.H(nx, nz) < W.H(e.pos.x, e.pos.z)) { e.pos.x = nx; e.pos.z = nz; } else e.v = 0; e.pos.y = Math.max(W.H(e.pos.x, e.pos.z), w - 0.42 + Math.sin(e.t * 1.3) * 0.04 + (e.act === "bite" ? Math.sin(e.at * Math.PI) * 0.55 : 0));
}

/* ---------- družina in okras ---------- */
G.family = (n) => { const d = G.map.den, f = V(-Math.sin(d.yaw), 0, -Math.cos(d.yaw)), r = V(-f.z, 0, f.x), put = (m, a, b, y, act, o) => { const e = ent("fam", m, d.x + f.x * a + r.x * b, d.z + f.z * a + r.z * b, { idle: act, ...o }); e.yaw = y; return e; }; put(AN.lioness(), -2.6, -1.4, d.yaw + 0.35, "lie", { mama: 1 }); for (let i = 0; i < n; i++) { const m = AN.hero(i); m.scale.setScalar(0.68); put(m, -1.7 + i * 0.5, 0.9 + i * 1.1, d.yaw - 0.5 - i * 0.5, i ? "sleep" : "lie"); } };
function decor() { for (const q of G.map.decor || []) for (let i = 0; i < q.n; i++) { const a = rnd(0, TAU), r = rnd(0, 7), x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r; if (!G.W.ok(x, G.W.H(x, z), z, 1, 1)) continue; ent("decor", AN[q.k](), x, z, { idle: "graze", gt: rnd(4, 16), big: q.k !== "zebra" }); } G.birds = [0, 1, 2].map((i) => { const m = AN.vulture(); dyn.add(m); return { m, a: i * 2.1, r: 26 + i * 8, h: 26 + i * 5, s: {} }; }); }
function stepDecor(e, dt) { stepAct(e, dt); e.gt -= dt; if (e.kind === "fam") { e.v = 0; const p = alive()[0]; if (p) { const a = angDiff(e.yaw, yawOf(p.pos.x - e.pos.x, p.pos.z - e.pos.z)); e.look = e.idle !== "sleep" && Math.abs(a) < 1.5 && d2(p.pos, e.pos) < 16 ? clamp(a, -1, 1) : 0; } return; } if (e.wk) { const d = goTo(e, e.wx, e.wz, 1.1, dt, 0.7); if (d < 1.5 || e.gt < 0) { e.wk = 0; e.idle = "graze"; e.gt = rnd(8, 20); } } else { drive(e, e.yaw, 0, dt); if (e.gt < 0) { e.wk = 1; e.idle = ""; e.gt = 14; e.wx = e.home.x + rnd(-14, 14); e.wz = e.home.z + rnd(-14, 14); } } }

/* ===========================================================
   IGRALEC
   =========================================================== */
function fresh(p) { p.m = p.m || doll(save.skin[p.i]); if (p.carry) dropMeat(p); Object.assign(p, { hp: 100, food: G.L.food, sta: 100, vx: 0, vz: 0, vy: 0, gnd: true, dead: 0, inv: 1, act: "", at: 0, pn: false, cr: 0, sneak: false, eyes: false, pc: 0, roarT: 0, eatT: 0, lookT: 9, cp: -0.2, cd: 4.3, run: false, use: null, tg: null, bodyY: null }); }
const place = (p, q) => { p.pos.set(q.x, G.W.floor(q.x, q.y ?? 99, q.z), q.z); p.yaw = p.cy = q.yaw ?? p.yaw; };
const cpAll = () => team().forEach((p) => (p.save = { x: p.pos.x, y: p.pos.y + 0.3, z: p.pos.z, yaw: p.yaw }));
G.cp = () => { for (const p of team()) if (G.W.H(p.pos.x, p.pos.z) > (G.W.waterY ?? -99) + 0.05) p.save = { x: p.pos.x, y: p.pos.y + 0.3, z: p.pos.z, yaw: p.yaw }; else if (!p.save) cpAll(); }; G.heal = () => team().forEach((p) => { p.hp = 100; p.food = Math.max(p.food, 60); });
function hurtP(p, dmg, from, kn = 5) { if (p.inv > 0 || p.dead > 0 || G.mode !== "play") return; p.hp -= dmg * D().dmg; p.inv = 0.7; setAct(p, "hurt", 0.35); p.eatT = 0; const d = Math.max(0.1, d2(p.pos, from.pos)); p.vx = (p.pos.x - from.pos.x) / d * kn; p.vz = (p.pos.z - from.pos.z) / d * kn; p.kn = 0.25; if (p.gnd) { p.vy = 3; p.gnd = false; } p.pn = false; huds[p.i].hurt(0.7); sfx("mew", p.pos); sfx("hurt", null, 0.4); p.v.shake = Math.min(1, p.v.shake + 0.4); rumble(0.7, 0.5, 220, p.v.inp); if (p.carry && dmg > 12) dropMeat(p); if (p.hp <= 0) faint(p); }
function faint(p, hunger) {
  p.hp = 0; p.act = "down"; p.at = 0; p.ad = 0.6; if (p.carry) dropMeat(p); p.pn = false; if (two() && alive().filter((q) => q !== p).length) { p.dead = 16; p.downs++; HA.msg(skin(p.i).n + tr(" je na tleh!", " fainted!"), tr("Pojdi tja in drži ", "Go there and hold ") + key("use", PL[1 - p.i].v.inp), 2.6); sfx("warn"); return; }
  p.dead = 99; if (G.wipe > 0) return; G.wipe = 2.6; G.deaths++; sfx("lose"); HA.msg(hunger ? tr("Od lakote si omedlel", "You fainted from hunger") : tr("Omedlel si", "You fainted"), G.L.survive ? "" : tr("Mama te odnese na varno …", "Mum carries you to safety …"), 2.6);
}
function revive(p, hp) { p.dead = 0; p.hp = hp; p.food = Math.max(p.food, 35); p.inv = 2.5; p.act = ""; p.at = 0; p.sta = 100; }
function respawn() { G.wipe = 0; HA.fade(0); if (G.L.survive) return finish(false); for (const p of team()) { revive(p, 100); p.food = Math.max(50, p.food); place(p, p.save); p.vx = p.vz = p.vy = 0; } for (const e of G.ents) if (e.kind === "hyena" && e.alive) { if (e.carry) dropMeat(e); e.lp = e.rt = null; e.kx = 0; e.cr = 0; e.act = ""; if (e.state === "charge") e.state = "come"; e.pos.set(e.camp.x + rnd(-3, 3), 0, e.camp.z + rnd(-3, 3)); e.pos.y = G.W.H(e.pos.x, e.pos.z); e.mad = null; e.dizzy = 0; if (e.state !== "gone") e.state = "come"; } }
/* najbližja žrtev pred igralcem */
function target(p, R, cone, yaw = p.yaw) { let b = null, bs = 1e9; for (const e of G.ents) { if (!e.alive || (e.kind !== "gaz" && e.kind !== "hyena") || e.state === "gone") continue; const d = d2(e.pos, p.pos); if (d > R || Math.abs(e.pos.y - p.pos.y) > 4) continue; const a = Math.abs(angDiff(yaw, yawOf(e.pos.x - p.pos.x, e.pos.z - p.pos.z))); if (a > cone && d > 1.6) continue; const s = d + a * 5; if (s < bs) { bs = s; b = e; } } return b; }
function pounce(p) {
  if (!p.gnd || p.pc > 0 || p.act === "roar") return; if (p.sta < 14) { huds[p.i].msg("", tr("Utrujen si. Malo počakaj.", "You are tired. Wait a moment."), 1); return; } if (p.carry) dropMeat(p);
  const t = target(p, 9, 0.95) || target(p, 9, 0.7, p.cy); let yaw = p.yaw, sp = 12, T = 0.44; if (t) { let x = t.pos.x, z = t.pos.z; for (let i = 0; i < 3; i++) { const d = Math.hypot(x - p.pos.x, z - p.pos.z); T = clamp(d / 13.5, 0.26, 0.62); const k = +p.v.inp.cfg.assist ? 0.95 : 0.6; x = t.pos.x - Math.sin(t.yaw) * t.v * T * k; z = t.pos.z - Math.cos(t.yaw) * t.v * T * k; } yaw = yawOf(x - p.pos.x, z - p.pos.z); sp = Math.min(14.5, Math.hypot(x - p.pos.x, z - p.pos.z) / T + 0.4); }
  p.yaw = yaw; p.vx = -Math.sin(yaw) * sp; p.vz = -Math.cos(yaw) * sp; p.vy = GR * T / 2; p.gnd = false; p.pn = true; p.hitT = null; p.sta -= 14; p.pc = 0.28; setAct(p, "pounce", T + 0.12); sfx("leap", p.pos); FX.dust(v1.set(p.pos.x, p.pos.y + 0.1, p.pos.z), 5, null, "#cdb283", 0.6);
}
function swipe(p) { if (p.act === "swipe" || p.act === "roar" || p.dead > 0) return; setAct(p, "swipe", 0.38); sfx("claw", p.pos); const t = target(p, 2.8, 1.3); if (t) p.yaw = yawOf(t.pos.x - p.pos.x, t.pos.z - p.pos.z);
  for (const e of G.ents) { if (!e.alive || !["gaz", "hyena", "raja", "croc"].includes(e.kind)) continue; const d = d2(e.pos, p.pos); if (d > (e.boss ? 2.7 : 2.15) || Math.abs(e.pos.y - p.pos.y) > 1.4 || (Math.abs(angDiff(p.yaw, yawOf(e.pos.x - p.pos.x, e.pos.z - p.pos.z))) > 1.25 && d > 1)) continue; if (e.kind === "hyena") { hitHyena(e, 1, p); rumble(0.3, 0.4, 90, p.v.inp); } else if (e.kind === "gaz") { if (!(e.inv > 0)) catchGaz(e, p); } else if (e.kind === "croc") { e.state = "away"; e.from = p; e.st = 2; sfx("snap", e.pos, 0.6); } else if (e.state === "hunt") { const k = Math.max(0.1, d); e.kx = (e.pos.x - p.pos.x) / k * 6; e.kz = (e.pos.z - p.pos.z) / k * 6; setAct(e, "hurt", 0.35); sfx("grr", e.pos); if (e.carry) { const it = dropMeat(e, 4); it.raja = 0; e.rest = 1.6; huds[p.i].msg(tr("Raja je izpustil meso!", "Raja dropped the meat!"), "", 1.4); } } } }
function roar(p) {
  if (p.roarT > 0 || p.dead > 0 || !p.gnd) return; p.roarT = 9; if (p.carry) dropMeat(p); setAct(p, "roar", 1); sfx("rawr", p.pos, 1.3); FX.ring(p.pos, 14, "#ffd68a", 0.8); FX.shakeAt(p.pos, 0.3); rumble(0.8, 0.8, 420, p.v.inp);
  for (const e of G.ents) { if (!e.alive) continue; const d = d2(e.pos, p.pos); if (e.kind === "hyena" && e.state !== "gone" && d < 14) { if (e.boss) { if (e.state === "charge") { e.state = "fight"; e.cd = 1; e.cr = 0; } } else scare(e, p, rnd(3, 4.5)); } else if (e.kind === "gaz" && d < 34) alarm(e, p, false); else if (e.kind === "croc" && d < 11) { e.state = "away"; e.from = p; e.st = 4; } else if (e.kind === "raja" && e.state === "hunt" && d < 9) { e.rest = 1.2; if (e.carry) dropMeat(e).raja = 0; } }
  const r = G.map.rock; if (r && G.kingRoar === 0 && Math.hypot(p.pos.x - r.x, p.pos.z - r.z) < 4.5 && p.pos.y > r.y - 1.2) { G.kingRoar = 1; G.later(4, () => (G.kingRoar = 2)); sfx("bigroar"); G.rain = 1; FX.ring(p.pos, 34, "#ffe08a", 1.4); }
}
/* kaj se zgodi ob gumbu "uporabi" */
function useStep(p, dt) {
  p.use = null; const I = p.v.inp, W = G.W, h = pHeld(p, "use"), mate = PL[1 - p.i];
  if (two() && mate.dead > 0 && mate.dead < 90 && d2(mate.pos, p.pos) < 2.4) { if (p.act === "eat" || p.act === "drink") p.act = ""; p.eatT = h ? p.eatT + dt : 0; p.use = { t: `${key("use", I)} ${tr("drži: pomagaj soigralcu", "hold: help your partner")}`, v: p.eatT / 1.3 }; if (p.eatT > 1.3) { p.eatT = 0; p.lockUse = true; p.saves++; revive(mate, 60); mate.sta = 100; HA.msg(tr("Spet na nogah!", "Back on your paws!"), "💪", 1.5); sfx("yum"); } return; }
  if (p.carry) {
    const it = p.carry; if (h && !p.lockUse && p.gnd && !(it.gold && !G.L.survive)) { p.eatT += dt; if (p.act !== "eat") setAct(p, "eat", 9); if ((p.mt = (p.mt || 0) - dt) <= 0) { p.mt = 0.38; sfx("munch", p.pos); FX.dust(v1.set(p.pos.x - Math.sin(p.yaw) * 0.75, p.pos.y + 0.35, p.pos.z - Math.cos(p.yaw) * 0.75), 2, null, "#c8743c", 0.2); } if (p.eatT > 1.05) { p.eatT = 0; p.act = ""; killMeat(it); p.carry = null; p.food = Math.min(100, p.food + 30); p.hp = Math.min(100, p.hp + 18); G.eaten++; p.lockUse = true; sfx("yum"); sfx("gulp"); huds[p.i].msg("", pick([tr("Mmm, njam!", "Yum yum!"), tr("Kako je dobro!", "So tasty!"), tr("Trebuh je vesel!", "Happy tummy!")]), 1.3); } }
    else { p.eatT = 0; if (p.act === "eat") p.act = ""; } if (!h) p.lockUse = false;
    p.use = it.gold ? { t: tr("🌟 Nesi zlato meso domov", "🌟 Carry the golden meat home") } : { t: `${key("use", I)} ${tr("drži: pojej 🍖", "hold: eat 🍖")}`, v: p.eatT / 1.05 }; const dn = G.map.den; if (G.L.deliver && !G.friend && d2(p.pos, dn) < (dn.r || 7) && p.eatT === 0) deliver(p); return;
  }
  if (p.act === "eat") p.act = ""; let it = null, b = 1.7; for (const m of G.items) if (!m.by && !m.locked && !(m.pile && G.L.deliver) && m.h < 0.6) { const d = d2(m.pos, p.pos); if (d < b && Math.abs(m.pos.y - p.pos.y) < 1.2) { b = d; it = m; } }
  if (it) { if (p.act === "drink") p.act = ""; p.eatT = 0; p.use = { t: `${key("use", I)} ${tr("poberi meso", "pick up the meat")}` }; if (pHit(p, "use")) { hang(it, p); it.raja = 0; p.lockUse = !!G.L.deliver; sfx("munch", p.pos, 0.6); } return; }
  const wy = W.waterY, ax = p.pos.x - Math.sin(p.yaw) * 1.1, az = p.pos.z - Math.cos(p.yaw) * 1.1, wet = wy !== undefined && (W.H(ax, az) < wy - 0.02 || W.H(p.pos.x, p.pos.z) < wy) && p.pos.y < wy + 0.75 && !p.swim, spot = G.map.water.some((q) => d2(q, p.pos) < (q.r || 3));
  if ((wet || spot) && p.gnd) { p.eatT = h ? p.eatT + dt : 0; if (h) { if (p.act !== "drink") setAct(p, "drink", 9); if ((p.mt = (p.mt || 0) - dt) <= 0) { p.mt = 0.3; sfx("lap", p.pos); } } else if (p.act === "drink") p.act = ""; p.use = { t: `${key("use", I)} ${tr("drži: pij 💧", "hold: drink 💧")}`, v: p.eatT / 1.4 }; if (p.eatT > 1.4) { p.eatT = 0; p.act = ""; G.drunk++; p.sta = 100; p.hp = Math.min(100, p.hp + 12); sfx("gulp"); huds[p.i].msg("", tr("Aaah, osvežilno!", "Aaah, refreshing!"), 1.2); } return; }
  if (p.act === "drink") p.act = ""; p.eatT = 0;
}
function deliver(p) { const it = p.carry, d = G.map.den, n = G.stock++; dropMeat(p, 0); it.pile = true; it.h = 0; const a = n * 2.4, r = 0.5 + n * 0.13, f = d.yaw; it.pos.set(d.x - Math.sin(f) * 0.8 + Math.cos(a) * r, 0, d.z - Math.cos(f) * 0.8 + Math.sin(a) * r); it.pos.y = G.W.H(it.pos.x, it.pos.z) - 0.04; if (it.gold) G.goldHome = true; sfx("deliver"); FX.sparks(it.pos, 14, null, "#ffd98a", 3); p.hp = Math.min(100, p.hp + 10); HA.msg("🍖 " + tr("Doma!", "Home!"), "", 1.2); }
G.stock0 = () => { for (const it of G.items.slice()) if (it.pile && !it.locked) killMeat(it); G.stock = 0; };

function stepP(p, dt) {
  const I = p.v.inp, W = G.W, L = G.L; if (!(p.dead > 0)) stepAct(p, dt); p.inv -= dt;   /* omedleli obleži: stepAct bi padec po koncu začel znova */
  p.pc -= dt; p.roarT -= dt; p.t = (p.t || 0) + dt;
  /* pogled */
  p.lookT = Math.abs(I.lx) + Math.abs(I.ly) > 1e-4 ? 0 : p.lookT + dt; p.cy -= I.lx; p.cp = clamp(p.cp - I.ly, -1.15, 0.6);
  if (p.dead > 0) { p.act = "down"; p.at = Math.min(1, p.at + dt / 0.6); p.vx = p.vz = 0; fall(p, dt); return; }
  p.tg = target(p, 9, 0.95) || null; if (pHeld(p, "aim")) { const t = target(p, 45, 1.1, p.cy) || target(p, 30, 3.2, p.cy); if (t) { p.cy += angDiff(p.cy, yawOf(t.pos.x - p.pos.x, t.pos.z - p.pos.z)) * (1 - Math.exp(-dt * 6)); p.cp = damp(p.cp, -0.16, 3, dt); } }
  /* gibanje glede na kamero */
  const mv = Math.min(1, Math.hypot(I.mx, I.my)), wy = W.waterY ?? -99, gh = W.H(p.pos.x, p.pos.z), dp = wy - Math.max(gh, p.gnd ? p.pos.y : gh); p.swim = wy > -90 && W.deep && W.deep(p.pos.x, p.pos.z) && p.pos.y < wy - 0.3;
  if (pHit(p, "crouch")) { p.sneak = !p.sneak; if (p.sneak) p.run = false; } if (I.dev === "kb") p.run = pHeld(p, "sprint"); else { if (pHit(p, "sprint")) p.run = !p.run; if (mv < 0.3) p.run = false; }
  const run = (p.run || pHeld(p, "nade")) && mv > 0.3 && p.sta > 1 && !p.tired; if (run) p.sneak = false; if (p.sta <= 1) p.tired = true; if (p.sta > 25) p.tired = false; p.sta = clamp(p.sta + (run ? -17 : p.cr > 0.5 || mv < 0.1 ? 20 : 12) * dt, 0, 100);
  const busyA = ["eat", "drink", "roar"].includes(p.act), top = (busyA ? 0.4 : p.sneak ? 2.3 : run ? 9.9 : 4.9) * (p.carry ? 0.92 : 1) * (p.swim ? 0.5 : dp > 0.12 ? 0.7 : 1) * (p.food <= 0 ? 0.8 : 1); p.cr = damp(p.cr || 0, p.sneak && p.gnd ? 1 : 0, 9, dt);
  if (p.kn > 0) p.kn -= dt; else if (!p.pn) { if (mv > 0.05) { const a = p.cy + Math.atan2(-I.mx, I.my), k = p.gnd ? 11 : 3, d = angDiff(p.yaw, a); p.turn = clamp(d * 10, -8, 8); p.yaw += clamp(p.turn * dt, -Math.abs(d), Math.abs(d)); p.vx = damp(p.vx, -Math.sin(a) * top * mv, k, dt); p.vz = damp(p.vz, -Math.cos(a) * top * mv, k, dt); if (p.lookT > 1 && I.dev !== "kb" && +I.cfg.assist) p.cy += angDiff(p.cy, p.yaw) * Math.max(0, Math.cos(angDiff(p.cy, p.yaw) / 2)) * dt * 0.9; } else { p.turn = 0; const k = p.gnd ? 13 : 1; p.vx = damp(p.vx, 0, k, dt); p.vz = damp(p.vz, 0, k, dt); } }
  if (pHit(p, "jump") && (p.gnd || p.swim) && !busyA) { p.vy = p.swim ? 7 : 8.1; p.gnd = false; sfx("jump", p.pos, 0.6); if (p.swim) splash(p); }
  if (pHit(p, "fire")) pounce(p); if (pHit(p, "melee")) swipe(p); if (I.dev === "kb" ? pHit(p, "reload") : pHit(p, "next")) roar(p); if (pHit(p, "nv")) { p.eyes = !p.eyes; sfx("ui"); }
  W.move(p.pos, p.vx * dt, p.vz * dt, 0.36, 0.8); fall(p, dt); useStep(p, dt);
  for (const e of G.ents) if (e.big && e.alive) { const d = d2(e.pos, p.pos), r = (e.m.userData.r || 1.3) + 0.3; if (d < r) { p.pos.x += (p.pos.x - e.pos.x) / Math.max(d, 0.1) * (r - d); p.pos.z += (p.pos.z - e.pos.z) / Math.max(d, 0.1) * (r - d); } }
  /* skok zadene plen */
  if (p.pn && !p.hitT) for (const e of G.ents) { if (!e.alive || (e.kind !== "gaz" && e.kind !== "hyena") || e.state === "gone" || e.inv > 0) continue; if (d2(e.pos, p.pos) < 0.95 + e.r && Math.abs(e.pos.y + (e.ay || 0) - p.pos.y) < 1.5) { p.hitT = e; if (e.kind === "gaz") catchGaz(e, p); else { hitHyena(e, 2, p); p.vy = 4; } p.vx *= 0.35; p.vz *= 0.35; break; } }
  /* lakota */
  p.food = Math.max(L.floor || 0, p.food - L.drain * (L.survive ? 0.75 + G.t / 240 : 1) * (run ? 1.6 : 1) * dt); if (p.food <= 0) { p.hp -= 2.4 * dt; if (p.hp <= 0) faint(p, true); } else if (p.food > 45) p.hp = Math.min(100, p.hp + 1.6 * dt); if (p.food < 22 && (p.tm = (p.tm ?? 4) - dt) < 0) { p.tm = rnd(9, 16); sfx("tummy", null, 0.8); }
  const sp = Math.hypot(p.vx, p.vz); if (p.gnd && sp > 1 && (p.sf = (p.sf || 0) - dt * sp) < 0) { p.sf = 1.6; const c = W.cover(p.pos.x, p.pos.z); if (dp > 0.05) { splash(p, 0.4); } else if (c > 0.4) sfx("rustle", p.pos, 0.5); else sfx("step", p.pos, p.sneak ? 0.2 : 0.7); if (run && dp < 0.05) FX.dust(v1.set(p.pos.x, p.pos.y + 0.08, p.pos.z), 2, null, "#cdb283", 0.5); }
}
const splash = (p, k = 1) => { sfx("splash", p.pos, 0.5 * k); FX.dust(v1.set(p.pos.x, Math.max(p.pos.y, G.W.waterY) + 0.1, p.pos.z), 7 * k | 0, UP, "#e6f7ff", 0.7); };
function fall(p, dt) {
  const W = G.W, wy = W.waterY ?? -99; let f = W.floor(p.pos.x, p.pos.y, p.pos.z, 0.24); const deep = wy > -90 && W.deep && W.deep(p.pos.x, p.pos.z) && f < wy - 0.5; if (deep) f = wy - 0.5;
  if (p.gnd && p.pos.y - f < 0.45 && p.vy <= 0) { p.pos.y = f > p.pos.y ? damp(p.pos.y, f, 22, dt) : f; p.vy = 0; } else { if (p.gnd) { p.gnd = false; p.vy = 0; } p.vy -= GR * dt; p.pos.y += p.vy * dt; if (p.pos.y <= f && p.vy <= 0) { if (p.vy < -5) { if (deep) splash(p); else { sfx("land", p.pos, 0.5); FX.dust(v1.set(p.pos.x, f + 0.08, p.pos.z), 4, null, "#cdb283", 0.5); } } p.pos.y = f; p.vy = 0; p.gnd = true; if (p.pn) { p.pn = false; p.vx *= 0.4; p.vz *= 0.4; if (p.act === "pounce") p.act = ""; } } }
}
function drawP(p, dt) {
  const k = save.skin[p.i], m = p.m || (p.m = doll(k)), sp = Math.hypot(p.vx, p.vz), s = p.s; m.visible = true; m.position.copy(p.pos); const e = 0.35, W = G.W; m.rotation.set(0, p.yaw, 0, "YXZ");
  if (p.gnd && !p.swim) { const a = W.floor(p.pos.x - Math.sin(p.yaw) * e, p.pos.y, p.pos.z - Math.cos(p.yaw) * e), b = W.floor(p.pos.x + Math.sin(p.yaw) * e, p.pos.y, p.pos.z + Math.cos(p.yaw) * e); p.tilt = damp(p.tilt || 0, clamp(Math.atan2(a - b, e * 2), -0.55, 0.55), 10, dt); } else p.tilt = damp(p.tilt || 0, 0, 6, dt); m.rotation.x = p.tilt;
  s.v = sp; s.turn = p.turn || 0; s.crouch = p.cr; s.air = !p.gnd && !p.swim; s.vy = p.vy; s.act = p.act || (p.carry ? "carry" : ""); s.at = p.at; const t = p.tg; s.look = t ? clamp(angDiff(p.yaw, yawOf(t.pos.x - p.pos.x, t.pos.z - p.pos.z)), -1, 1) : clamp(angDiff(p.yaw, p.cy), -0.8, 0.8) * (sp < 0.5 ? 1 : 0.4); s.lookP = 0; AN.animate(m, s, dt);
}
function camP(p, dt) {
  const c = p.v.cam, W = G.W, sh = p.v.shake, run = Math.hypot(p.vx, p.vz) > 7.5; p.cd = damp(p.cd, p.cr > 0.5 ? 3.5 : run ? 5 : 4.5, 4, dt); p.fy = p.fy === undefined || Math.abs(p.fy - p.pos.y) > 4 ? p.pos.y : damp(p.fy, p.pos.y, p.gnd ? 12 : 7, dt);
  const cp = Math.cos(p.cp), f = v1.set(p.pos.x, p.fy + (p.cr > 0.5 ? 0.95 : 1.12), p.pos.z), d = v2.set(Math.sin(p.cy) * cp, -Math.sin(p.cp), Math.cos(p.cy) * cp), h = W.ray(f, d, p.cd + 0.3), D0 = h ? Math.max(0.7, h.t - 0.3) : p.cd; p.cn = p.cn === undefined || D0 < p.cn ? D0 : damp(p.cn, D0, 5, dt);
  c.position.copy(f).addScaledVector(d, p.cn); const g = Math.max(W.H(c.position.x, c.position.z) + 0.3, (W.waterY ?? -99) + 0.25); if (c.position.y < g) c.position.y = g; if (sh) c.position.add(V(rnd(-sh, sh), rnd(-sh, sh), rnd(-sh, sh)).multiplyScalar(0.12)); c.up.set(0, 1, 0); f.y += 0.3; c.lookAt(f); const fv = (layout.n > 1 && layout.o === "lr" ? 68 : 58) + (run ? 7 : 0) + (p.pn ? 4 : 0); c.fov = damp(c.fov, fv, 5, dt); c.updateProjectionMatrix();
}

/* ===========================================================
   POTEK POGLAVJA
   =========================================================== */
G.nearPrey = (n) => { const a = []; for (const p of alive()) G.ents.filter((e) => e.kind === "gaz" && e.alive && !e.gold).sort((x, y) => d2(x.pos, p.pos) - d2(y.pos, p.pos)).slice(0, n).forEach((e) => { if (!a.includes(e)) a.push(e); }); return a.map((e) => ({ p: V(e.pos.x, e.pos.y + 1.55, e.pos.z), i: "▼" })); };
G.anyCarry = (gold) => team().some((p) => p.carry && (!gold || p.carry.gold)); G.addGold = () => { const f = G.map.far; if (!G.ents.some((e) => e.gold && e.alive)) addGaz({ x: f.x, z: f.z, r: 8 }, { gold: true }); };
G.coverSpot = (h) => { const W = G.W, s = PL[0].pos; let b = null, bd = 1e9; for (let r = 7; r < 34; r += 2) for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r; if (W.cover(x, z) < 0.7 || W.cover(x + 1, z) < 0.5) continue; const d = Math.hypot(x - s.x, z - s.z) + Math.abs(r - 17) * 2; if (d < bd) { bd = d; b = V(x, 0, z); } } return b || V(h.x, 0, h.z); };
function clearLevel() { for (const p of PL) { if (p.carry) { p.carry.m.removeFromParent(); p.carry = null; } } for (const o of dyn.children.slice()) dyn.remove(o); Object.assign(G, { ents: [], items: [], medals: [], afters: [], downs: [], birds: [], raja: null, boss: null, auto: null, rajaPile: [] }); FX.clearFx(); if (G.W) G.W.dispose(); G.W = null; }
function load(ci) {
  clearLevel(); const L = G.L = CHAPTERS[ci]; G.ci = ci; G.map = buildMap(L.map); G.W = G.map.W; Object.assign(G, { t: 0, si: -1, caught: 0, eaten: 0, drunk: 0, stock: 0, rajaN: 0, race: 0, friend: 0, rajaFed: false, goldN: 0, goldHome: false, kingRoar: 1, rain: 0, paws: 0, deaths: 0, chased: 0, waveN: 0, wipe: 0, rt: 2, fr: 0, coop: two(), amb: 3 });
  for (const p of PL) { fresh(p); Object.assign(p, { caught: 0, saves: 0, downs: 0, beat: 0 }); place(p, p.i ? G.map.spawn2 : G.map.spawn); p.save = { x: p.pos.x, y: p.pos.y + 0.3, z: p.pos.z, yaw: p.yaw }; p.fy = p.cn = undefined; }
  for (const q of G.map.medals) { const m = pawModel(); m.position.set(q.x, q.y + 0.55, q.z); dyn.add(m); G.medals.push({ ...q, m }); }
  /* živali, ki pridejo pozneje, zgradimo že med nalaganjem (sicer bi se igra zataknila) */
  AN.hyena(); if (L.id === "kralj") { AN.hyena({ boss: true }); AN.rival(); } if (L.map === "reka") AN.gazelle({ gold: true }); AN.gazelle({ young: true }); AN.meat(); for (const p of PL) doll(save.skin[p.i]);
  const hs = G.map.herds; for (let i = 0; i < L.pop; i++) addGaz(hs[i % Math.min(hs.length, 3)], { young: i % 6 === 5 }); if (L.deck) for (let i = 0; i < L.deck; i++) { G.stock = i; const it = addMeat(0, 0); it.pile = true; const d = G.map.den, a = i * 2.4, r = 0.5 + i * 0.13; it.pos.set(d.x - Math.sin(d.yaw) * 0.8 + Math.cos(a) * r, 0, d.z - Math.cos(d.yaw) * 0.8 + Math.sin(a) * r); it.pos.y = G.W.H(it.pos.x, it.pos.z) - 0.04; G.stock = i + 1; } decor(); if (two()) G.W.addView();
}
function begin(ci) {
  const L = CHAPTERS[ci], h = `<h2>${L.ic} ${L.n}</h2><p>${name(L.brief)}</p>`; G.mode = "load"; HA.play(false); Menu.show(h + `<p>${tr("Nalagam …", "Loading …")}</p><div class="azv-bar"><i></i></div>`, () => {}, null, true); unlock(); HA.reset(); setTimeout(() => { load(ci); Menu.show(h + `<button class="pri" data-a="go">${tr("Na lov!", "Let's hunt!")} 🐾</button><p style="opacity:.85">${padLine()}</p>`, () => { resume(); HA.fade(0); if (L.start) L.start(G); nextStep(); }, null, true); }, 60);
}
const txt = (s, I) => (s ? (typeof s.t === "function" ? s.t(G, I) : s.t) : "");
function nextStep() { G.si++; const s = G.L.steps[G.si]; if (!s) return finish(true); if (s.init) s.init(G); if (G.si) { sfx("obj"); G.cp(); team().forEach((p) => huds[p.i].msg(tr("Nova naloga", "New goal"), txt(s, p.v.inp), 3)); } }
function step(dt) {
  G.t += dt; G.fr++; if (G.wipe > 0) { G.wipe -= dt; if (G.wipe < 0.5) HA.fade(1); if (G.wipe <= 0) { respawn(); if (G.mode !== "play") return; } } else if (two()) for (const p of PL) if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) { if (G.L.survive) p.dead = 16; else revive(p, 50); } }
  if (G.L.survive && !(G.wipe > 0) && !alive().length) { G.wipe = 2; }
  for (const p of team()) { useView(p.i); stepP(p, dt); } useView(0); if (G.mode !== "play") return;
  for (let i = 0; i < G.ents.length; i++) { const e = G.ents[i]; if (!e.alive || e.gone) continue; if (e.inv > 0) e.inv -= dt; if (e.kind === "gaz") stepGaz(e, dt); else if (e.kind === "hyena") stepHyena(e, dt); else if (e.kind === "raja") stepRaja(e, dt); else if (e.kind === "croc") stepCroc(e, dt); else stepDecor(e, dt); }
  G.ents = G.ents.filter((e) => e.alive); stepItems(dt); refill(dt); for (let i = G.afters.length - 1; i >= 0; i--) { const a = G.afters[i]; a.t -= dt; if (a.t <= 0) { G.afters.splice(i, 1); a.fn(); } }
  if (G.auto && (G.auto.at = (G.auto.at ?? G.auto.every) - dt) < 0) { G.auto.at = G.auto.every; if (G.ents.filter((e) => e.kind === "hyena" && e.alive).length < 5) G.wave(G.auto.n + (G.auto.grow ? Math.min(4, G.t / 90 | 0) : 0)); }
  if ((G.amb -= dt) < 0) { G.amb = rnd(3, 8); sfx(ambient(G.L.night), null, 0.6); } const s = G.L.steps[G.si]; if (s && !(G.wipe > 0) && team().some((p) => s.done(p, G))) nextStep(); if (G.mode !== "play") return;
  const fight = G.ents.some((e) => e.kind === "hyena" && e.state !== "gone" && team().some((p) => d2(p.pos, e.pos) < 40)) || G.race, sneaky = team().some((p) => p.cr > 0.5); music.mood = fight ? 2 : G.L.night ? 3 : sneaky ? 1 : 0;
}
/* konec poglavja */
function record() { const bk = G.coop ? "best2" : "best"; if (!G.L.survive || !(G.caught > save[bk])) return false; save[bk] = G.caught; store(); return true; }
function finish(win) {
  if (G.mode === "end") return; G.mode = "end"; ptr.wantLock = false; unlock(); HA.play(false); HA.reset(); HA.fade(0); const L = G.L, T = two(), tm = `${Math.floor(G.t / 60)}:${String(Math.floor(G.t % 60)).padStart(2, "0")}`, bk = G.coop ? "best2" : "best"; let html;
  if (L.survive) { const rec = record(); sfx(rec ? "win" : "lose"); html = `<h2>${tr("Ulovljene gazele", "Gazelles caught")}: ${G.caught}</h2><p>${rec ? tr("Nov rekord!", "New record!") : tr("Rekord: ", "Record: ") + save[bk]}</p>`; }
  else { const a = [1, G.deaths ? 0 : 1, G.paws >= 3 ? 1 : 0], st = a[0] + a[1] + a[2], old = save.done[L.id] || [0, 0, 0]; save.done[L.id] = old.map((v, i) => v | a[i]); store(); sfx("win"); const last = L.id === "kralj"; html = `<h2>${last ? "👑 " + tr("Kralj savane!", "King of the Savanna!") : tr("Sit in zadovoljen!", "Full and happy!")}</h2><div style="font-size:3em;line-height:1">${"⭐".repeat(st)}${"☆".repeat(3 - st)}</div><p>${a[0] ? "✅" : "⬜"} ${tr("poglavje končano", "chapter complete")} &nbsp; ${a[1] ? "✅" : "⬜"} ${tr("brez omedlevice", "never fainted")} &nbsp; ${a[2] ? "✅" : "⬜"} ${tr("vse 3 zlate šape", "all 3 golden paws")}</p><p>${L.outro || ""}</p>`; }
  if (T) html += `<div class="tm">${PL.map((p) => `<b style="--pc:${skin(p.i).c}">${skin(p.i).ic} ${skin(p.i).n}</b><span>🍖 ${tr("ulov", "caught")} ${p.caught}</span><span>💪 ${tr("pomoč", "helped")} ${p.saves}</span>`).join("")}</div>`;
  const nx = win && CHAPTERS[G.ci + 1] ? `<button class="pri" data-a="n">${tr("Naslednje poglavje", "Next chapter")}</button>` : ""; html += `<p>${tr("Čas", "Time")} ${tm} · 🍖 ${tr("ulov", "caught")} ${G.caught} · ${tr("pregnane hijene", "hyenas chased off")} ${G.chased}</p><div class="row" style="justify-content:center">${nx}<button data-a="a" class="${nx ? "" : "pri"}">${tr("Še enkrat", "Play again")}</button><button data-a="m">${tr("Meni", "Menu")}</button></div>`; Menu.show(html, (a) => (a === "n" ? begin(G.ci + 1) : a === "a" ? begin(G.ci) : home()), null, true);
}

/* ===========================================================
   MENIJI, DVA IGRALCA
   =========================================================== */
const splitName = () => (save.split === "lr" ? tr("levo | desno", "left | right") : tr("zgoraj / spodaj", "top / bottom"));
function resume() { Menu.hide(); setLayout(G.n, save.split); HA.place(); HA.play(true); G.mode = "play"; ptr.wantLock = usesKb() || !two(); ptr.lost = false; music.mood = 0; lock(); }
function pause(why, who = 0) {
  if (G.mode !== "play") return; G.mode = "pause"; ptr.wantLock = false; unlock(); HA.play(false); const T = two();
  Menu.show(`<h2>${tr("Premor", "Paused")}</h2>${why ? `<p style="color:#ffd97a;font-weight:700">${why}</p>` : ""}<p>${txt(G.L.steps[G.si], PL[who].v.inp)}</p><div class="row"><button class="pri" data-a="r">${tr("Nadaljuj", "Resume")}</button><button data-a="s">${tr("Nastavitve", "Settings")}</button><button data-a="a">${tr("Znova", "Restart")}</button><button data-a="q">${tr("Izhod v meni", "Quit to menu")}</button></div><div class="row">${T ? `<button data-a="t">🤝 ${tr("Skoči k soigralcu", "Jump to your partner")} <span class="chip" style="--pc:${skin(who).c}">${skin(who).n}</span></button><button data-a="o">🖥️ ${tr("Zaslon", "Screen")}: <b>${splitName()}</b></button><button data-a="1">👤 ${tr("Nadaljuj sam", "Continue alone")}</button>` : `<button data-a="2">👥 ${tr("Dodaj 2. igralca", "Add player 2")}</button>`}</div>${controlsHTML()}`, (a) => {
    if (a === "r") resume(); else if (a === "a") { record(); begin(G.ci); } else if (a === "s") settings(() => { G.mode = "play"; pause("", who); }); else if (a === "t") { const p = PL[who], q = PL[1 - who]; if (!(p.dead > 0) && !(q.dead > 0)) { toMate(p, q); p.inv = 1.5; } resume(); } else if (a === "o") { save.split = save.split === "lr" ? "tb" : "lr"; store(); setLayout(2, save.split); HA.place(); G.mode = "play"; pause("", who); } else if (a === "1") { leave(); resume(); } else if (a === "2") lobby(true); else { record(); home(); }
  }, resume);
}
const toMate = (p, q) => { for (let i = 0; i < 12; i++) { const a = q.yaw + i * 0.6 + 1.4, x = q.pos.x + Math.cos(a) * 1.3, z = q.pos.z + Math.sin(a) * 1.3, y = G.W.floor(x, q.pos.y + 0.3, z); if (G.W.ok(x, y, z, 0.36, 0.8) && Math.abs(y - q.pos.y) < 1) { p.pos.set(x, y, z); break; } if (i === 11) p.pos.copy(q.pos); } p.yaw = p.cy = q.yaw; p.vx = p.vz = p.vy = 0; p.gnd = true; p.fy = p.cn = undefined; };
const join = (l) => { G.n = 2; setSeats(l); };
function leave() { if (G.n < 2) return; const q = PL[1]; if (PL[0].dead > 0 && G.mode !== "menu") revive(PL[0], 60); if (q.carry) dropMeat(q); if (q.m) q.m.visible = false; q.dead = 0; for (const e of G.ents) { if (e.from === q) e.from = PL[0]; if (e.mad === q) e.mad = null; } G.n = 1; setSeats(null); useView(0); setLayout(1); HA.place(); }
function dropIn(l) { join(l); G.coop = true; const p = PL[1], c = p.save; fresh(p); Object.assign(p, { caught: 0, saves: 0, downs: 0, beat: 0, save: { ...PL[0].save } }); p.food = Math.max(50, PL[0].food); toMate(p, PL[0]); p.inv = 3; G.W.addView(); resume(); PL.forEach((q) => huds[q.i].msg(skin(q.i).ic + " " + skin(q.i).n, q.i ? tr("Dobrodošel na lovu!", "Welcome to the hunt!") : tr("Soigralec se je pridružil!", "Your partner has joined!"), 3)); sfx("yum"); }
const devName = (d) => (d === "kb" ? tr("⌨️ Tipkovnica in miška", "⌨️ Keyboard and mouse") : `🎮 ${tr("Kontroler", "Controller")} ${pads().findIndex((g) => g.index === d) + 1 || ""}`); let lob = null;
function lobby(inGame, keep) { const S = lob ? lob.s : [seats ? seats[0] : null, seats ? seats[1] : null]; lob = { s: S, rd: lob && lob.rd ? lob.rd : [!!inGame && S[0] !== null, false], inGame, busy: 0.25 }; if (!keep && seats && !inGame) setSeats(null); G.mode = inGame ? "pause" : "menu"; drawLobby(); }
function drawLobby(f) {
  const S = lob.s, full = S[0] !== null && S[1] !== null && lob.rd[0] && lob.rd[1], np = pads().length, seat = (i) => { const h = skin(i), d = S[i]; return `<div class="seat ${d !== null ? "on" : ""}" data-seat="${i}" style="--pc:${h.c}"><b class="t">${tr("Igralec", "Player")} ${i + 1}</b>${d !== null ? `<span class="sk"><i data-ar="${i}-">◀</i>${h.ic} ${h.n}<i data-ar="${i}+">▶</i></span><span>${devName(d)}</span>${lob.rd[i] ? `<span class="ok">✓ ${tr("Pripravljen", "Ready")}</span>` : `<span>${tr("◀ ▶ izberi žival, nato", "◀ ▶ choose an animal, then")} <kbd>${d === "kb" ? "Enter" : "A"}</kbd></span>`}` : `<span>${S[1 - i] === null && i ? tr("čaka na prvega igralca", "waiting for player 1") : `${tr("Pritisni", "Press")} <kbd>A</kbd> ${tr("na kontrolerju", "on a controller")}${S.includes("kb") ? "" : ` ${tr("ali", "or")} <kbd>Enter</kbd> ${tr("na tipkovnici", "on the keyboard")}`}`}</span>`}</div>`; };
  Menu.show(`<div><h2>${tr("Dva igralca", "Two players")}</h2><p style="margin:.4em auto 0">${tr("Lovita skupaj, vsak na svoji polovici zaslona.", "Hunt together, each on their own half of the screen.")} ${np > 1 ? `🎮🎮 ${tr("Zaznana sta dva kontrolerja.", "Two controllers found.")}` : np ? `🎮 ${tr("Zaznan je en kontroler. Drugi lahko igra s tipkovnico in miško.", "One controller found. The other player can use keyboard and mouse.")}` : tr("Poveži kontroler (USB ali Bluetooth) in pritisni A.", "Connect a controller (USB or Bluetooth) and press A.")}</p></div><div class="seats">${seat(0)}${seat(1)}</div><div class="row" style="justify-content:center"><button data-a="go" class="${full ? "pri" : ""}" ${full ? "" : "disabled"}>${lob.inGame ? tr("V igro!", "Into the game!") : tr("Izberi poglavje", "Choose a chapter")} ▶</button><button data-a="o">🖥️ ${tr("Zaslon", "Screen")}: <b>${splitName()}</b></button><button data-a="x" ${full ? "" : "disabled"}>🔄 ${tr("Zamenjaj strani", "Swap sides")}</button><button data-a="b">${tr("Nazaj", "Back")}</button></div>`, (a) => {
    if (a === "go") { const s = lob.s.slice(), g = lob.inGame; lob = null; if (g) dropIn(s); else { join(s); home(); } } else if (a === "o") { save.split = save.split === "lr" ? "tb" : "lr"; store(); drawLobby("o"); } else if (a === "x") { lob.s.reverse(); setSkin(0, save.skin[1]); drawLobby("x"); } else lobbyBack();
  }, null, "lob"); if (f) Menu.focus(document.querySelector(`#ui-overlay [data-a="${f}"]`));
  document.querySelectorAll("#ui-overlay [data-seat]").forEach((n) => n.addEventListener("click", (e) => { const r = e.target.closest("[data-ar]"); if (r) nextSkin(+r.dataset.ar[0], r.dataset.ar[1] === "+" ? 1 : -1); else seatPress("kb", "ok", true); }));
}
function lobbyBack() { const g = lob.inGame; lob = null; if (g) { G.mode = "play"; pause(); } else { leave(); home(); } }
function nextSkin(i, d) { let k = save.skin[i]; do k = (k + d + NS) % NS; while (k === save.skin[1 - i]); setSkin(i, k); show(k); sfx("ui"); drawLobby(); }
const show = (k) => { const u = doll(k); u.userData.show = 1; sfx("mew", null, 0.5); };
/* vrne true, če je pritisk porabljen za sedež */
function seatPress(id, a, click) {
  const S = lob.s, rd = lob.rd, i = S.indexOf(id); if (a === "left" || a === "right") { if (i < 0 || rd[i]) return false; nextSkin(i, a === "left" ? -1 : 1); return true; }
  if (a === "ok") { if (i >= 0) { if (rd[i]) return !!click; rd[i] = true; sfx("yum"); show(save.skin[i]); drawLobby(); return true; } const j = S.indexOf(null); if (j < 0 || (j === 1 && S[0] === null)) return true; S[j] = id; rd[j] = false; sfx("ok"); show(save.skin[j]); drawLobby(); return true; }
  if (a === "back") { if (i >= 0 && rd[i]) { rd[i] = false; sfx("ui"); drawLobby(); } else if (i >= 0) { S[i] = null; if (i === 0 && S[1] !== null) { S[0] = S[1]; S[1] = null; rd[0] = rd[1]; rd[1] = false; setSkin(0, save.skin[1]); } sfx("ui"); drawLobby(); } else lobbyBack(); return true; } return false;
}
let padN = -1; function stepLobby(dt) {
  if (lob.busy > 0) { lob.busy -= dt; return; } const n = pads().length; if (n !== padN) { padN = n; drawLobby(); } let ate = false; const seen = [];
  for (const p of presses) { if (p.a === "menu") p.a = "ok"; if (seen.includes(p.a) && !lob.s.includes(p.id)) continue; seen.push(p.a); if (seatPress(p.id, p.a)) ate = true; if (!lob) return; }
  if (["up", "down", "left", "right", "navU", "navD", "navL", "navR"].some(hit)) lob.nav = true; if (lob.s.some((d, i) => d !== null && !lob.rd[i])) return; if (!ate && !(hit("ok") && lob.s.includes(null) && !lob.nav)) Menu.step();
}
let pk = null, picked = false;
function pickOne(then) {
  G.mode = "menu"; pk = { f: -1 }; Menu.show(`<div><h2>${tr("Kdo gre na lov?", "Who is going hunting?")}</h2></div><div class="skins">${HEROES.map((h, k) => `<button data-a="k${k}" data-k="${k}" class="${k === save.skin[0] ? "pri" : ""}" style="--pc:${h.c}">${h.ic} ${h.n}</button>`).join("")}</div><div class="row" style="justify-content:center"><button data-a="b">${tr("Nazaj", "Back")}</button></div>`, (a) => { if (a === "b") return home(); pk = null; picked = true; setSkin(0, +a[1]); then(); }, home, "lob");
}
/* živali za izbiro stojijo pred brlogom; vrne true, če so na odru */
const S0 = {}; function podium(dt) {
  const L = lob && !lob.inGame; if (!L && !pk) return false; const d = G.map.den, f = V(-Math.sin(d.yaw), 0, -Math.cos(d.yaw)), r = V(-f.z, 0, f.x), f0 = pk && document.querySelector("#ui-overlay button.f[data-k]"), n = f0 ? +f0.dataset.k : -1; if (pk && n !== pk.f) { pk.f = n; if (n >= 0) show(n); }
  HEROES.forEach((_, k) => { const m = doll(k), u = m.userData, i = pk ? k : save.skin.indexOf(k); m.visible = pk ? true : i >= 0 && lob.s[i] !== null; if (!m.visible) return; u.fz = damp(u.fz || 0, pk && k === n ? 1 : 0, 8, dt); const x = pk ? (k - 1.5) * 1.5 : i ? 1.1 : -1.1, q = 1.2 + u.fz * 0.75; m.position.set(d.x + f.x * q - r.x * x, 0, d.z + f.z * q - r.z * x); m.position.y = G.W.floor(m.position.x, 99, m.position.z); m.rotation.set(0, d.yaw + (pk ? -x * 0.12 : -x * 0.3), 0); if (u.show) { u.show -= dt * 1.1; if (u.show < 0) u.show = 0; } const s = u.ps || (u.ps = {}); s.act = u.show ? "roar" : ""; s.at = 1 - (u.show || 0); s.v = 0; AN.animate(m, s, dt); }); return true;
}
const open = (i) => i === 0 || !!save.done[CHAPTERS[CHAPTERS[i].survive ? 0 : i - 1].id], sumS = (d) => d.reduce((a, b) => a + b, 0);
function home() {
  lob = pk = null; ptr.wantLock = false; unlock(); useView(0); setLayout(1); HA.place(); HA.play(false); HA.fade(0); if (G.mode !== "menu" || !G.W) { load(3); G.family(2); } G.mode = "menu"; G.wipe = 0; music.mood = 0; const nxt = Math.max(0, CHAPTERS.findIndex((m, i) => open(i) && !save.done[m.id] && !m.survive)), bk = two() ? "best2" : "best";
  Menu.show(`<h2>🦁 ${tr("Lačni levček", "The Hungry Lion Cub")}</h2><p>${tr("Levček že pet dni ni jedel. Priplazi se do gazel, skoči in si prisluži kosilo!", "The lion cub has not eaten for five days. Sneak up on the gazelles, pounce and earn your lunch!")}</p>
  <div class="who"><button data-a="p1" class="${two() ? "" : "sel"}">👤 ${tr("En igralec", "One player")}</button><button data-a="p2" class="${two() ? "sel" : ""}">👥 ${tr("Dva igralca", "Two players")}</button>${two() ? PL.map((p) => `<span class="chip" style="--pc:${skin(p.i).c}">${skin(p.i).ic} ${skin(p.i).n}: ${devName(seats[p.i])}</span>`).join("") : `<button data-a="p1">${skin(0).ic} ${skin(0).n} · ${tr("zamenjaj", "change")}</button>`}</div>
  <div class="mis">${CHAPTERS.map((m, i) => { const o = open(i), d = save.done[m.id]; return `<button data-a="m${i}" ${o ? "" : "disabled"} class="${i === nxt ? "pri" : ""}"><b>${o ? m.ic : "🔒"} ${m.n}</b><span>${o ? m.d : tr("Najprej končaj prejšnje poglavje", "Finish the previous chapter first")}</span><em>${m.survive ? (save[bk] ? tr("Rekord: ", "Record: ") + save[bk] : "") : d ? "★".repeat(sumS(d)) + "☆".repeat(3 - sumS(d)) : ""}</em></button>`; }).join("")}</div>
  <div class="row"><button data-a="set">⚙️ ${tr("Nastavitve", "Settings")}</button><button data-a="ctl">🎮 ${tr("Upravljanje", "Controls")}</button></div><p id="padl">${padLine()}</p>`, (a) => {
    if (a[0] === "m") { const go = () => begin(+a.slice(1)); if (two() || picked) go(); else pickOne(go); } else if (a === "p1") { leave(); pickOne(home); } else if (a === "p2") { lob = { s: seats ? seats.slice() : [null, null] }; lobby(false); } else if (a === "set") settings(home); else Menu.show(controlsHTML() + `<div class="row"><button class="pri" data-a="b">${tr("Nazaj", "Back")}</button></div>`, home, home);
  });
}
let setWho = 0; function settings(back, f) {
  if (!two()) setWho = 0; const C = setWho ? save.p2 : save, yn = (v) => (v ? tr("DA", "YES") : tr("NE", "NO")), h = skin(setWho);
  Menu.show(`<h2>${tr("Nastavitve", "Settings")}</h2>${two() ? `<button data-a="w">👥 ${tr("Pogled za", "Look for")}: <span class="chip" style="--pc:${h.c}">${h.ic} ${tr("Igralec", "Player")} ${setWho + 1}: ${h.n}</span></button>` : ""}<button data-a="s">${tr("Občutljivost pogleda", "Look sensitivity")}: <b>${C.sens}</b> / 10</button><button data-a="i">${tr("Obrni gor–dol", "Invert up–down")}: <b>${yn(C.inv)}</b></button><button data-a="h">${tr("Pomoč pri lovu", "Hunting help")}: <b>${yn(+C.assist)}</b><br><small style="font-weight:500;opacity:.85">${tr("Skok sam cilja pred bežečo gazelo, kamera pa se počasi obrača za tabo.", "Your pounce aims ahead of a running gazelle and the camera slowly follows you.")}</small></button><button data-a="d">${tr("Težavnost", "Difficulty")}: <b>${DIFF[save.diff].n}</b></button><button data-a="v">${tr("Glasnost", "Volume")}: <b>${save.vol}</b> / 10</button><button data-a="m">${tr("Glasba", "Music")}: <b>${yn(save.music)}</b></button><button class="pri" data-a="b">${tr("Nazaj", "Back")}</button>`, (a) => { if (a === "b") return back(); if (a === "w") setWho = 1 - setWho; if (a === "d") save.diff = (save.diff + 1) % 3; if (a === "s") C.sens = C.sens % 10 + 1; if (a === "i") C.inv = !C.inv; if (a === "h") C.assist = +C.assist ? 0 : 2; if (a === "v") { save.vol = (save.vol + 1) % 11; setVol(); } if (a === "m") save.music = !save.music; store(); settings(back, a); }, back);
  Menu.focus(document.querySelector(`#ui-overlay [data-a="${f || (two() ? "w" : "s")}"]`));
}

/* ===========================================================
   GLAVNA ZANKA
   =========================================================== */
function hudP(p, dt) {
  const L = G.L, s = L.steps[G.si], I = p.v.inp, marks = [], blips = []; if (s && s.marks) for (const q of s.marks(G)) { const d = q.p.distanceTo(p.pos); marks.push({ p: q.p, i: q.i, c: q.c || "o", t: d > 7 ? Math.round(d) + " m" : "", edge: true }); }
  let det = 0; for (const e of G.ents) { if (!e.alive) continue; if (e.kind === "gaz") { const d = d2(e.pos, p.pos); if (d < 40) det = Math.max(det, e.det * (e.from === p || !e.from ? 1 : 0.5)); if (e.state !== "flee" && e.det > 0.38 && d < 40) marks.push({ p: V(e.pos.x, e.pos.y + 1.5, e.pos.z), i: "❗", c: "a" }); blips.push({ p: e.pos, c: e.gold ? "#ffd93a" : "#ffe2b0", r: 4.5 }); } else if (e.kind === "hyena" && e.state !== "gone") blips.push({ p: e.pos, c: "#ff4a30", r: e.boss ? 9 : 6, edge: false }); else if (e.kind === "raja") blips.push({ p: e.pos, i: "🐯" }); else if (e.kind === "croc") blips.push({ p: e.pos, c: "#5fbf5a", r: 6 }); }
  if (p.tg && p.gnd && !p.carry && p.dead <= 0) marks.push({ p: V(p.tg.pos.x, p.tg.pos.y + 1.2 * (p.tg.boss ? 1.6 : 1), p.tg.pos.z), i: "🐾", c: "a", t: key("pounce", I).replace(/<[^>]+>/g, "") });
  if (p.eyes) for (const e of G.ents) if (e.alive && (e.kind === "gaz" || e.kind === "hyena") && d2(e.pos, p.pos) < 65 && !marks.some((q) => Math.abs(q.p.x - e.pos.x) < 0.1)) marks.push({ p: V(e.pos.x, e.pos.y + 0.7, e.pos.z), i: "●", c: e.kind === "gaz" ? "o" : "t", a: 0.4 });
  for (const it of G.items) if (!it.by && !it.pile) blips.push({ p: it.pos, i: "🍖" }); for (const q of G.medals) if (!q.got && d2(q, p.pos) < 26) marks.push({ p: V(q.x, q.y + 1.3, q.z), i: "🐾", c: "o", a: 0.8 }); blips.push({ p: V(G.map.den.x, 0, G.map.den.z), i: "🏠", edge: true });
  if (two()) { const q = PL[1 - p.i], d = q.pos.distanceTo(p.pos), dn = q.dead > 0; marks.push({ p: V(q.pos.x, q.pos.y + (dn ? 1 : 1.5), q.pos.z), i: dn ? "🆘" : skin(q.i).n, c: dn ? "h" : "p", col: skin(q.i).c, t: dn ? Math.ceil(Math.min(q.dead, 99)) + " s" : d > 12 ? Math.round(d) + " m" : "", edge: true, a: d < 4 && !dn ? 0.5 : 0.95 }); blips.push({ p: q.pos, c: skin(q.i).c, edge: true, r: 7 }); }
  const cov = G.W.cover(p.pos.x, p.pos.z) > 0.5 && p.cr > 0.5, flee = G.ents.some((e) => e.kind === "gaz" && e.state === "flee" && d2(e.pos, p.pos) < 30), see = flee ? { t: "💨 " + tr("Gazele bežijo!", "Gazelles are fleeing!"), v: 1, c: "#ff7a4a" } : det > 0.05 ? { t: det > 0.38 ? "👂 " + tr("Slišale so te …", "They heard you …") : "🌾 " + (cov ? tr("Skrit", "Hidden") : tr("Pozor, tiho", "Careful, quiet")), v: det, c: det > 0.38 ? "#ffc62e" : "#b7f08a" } : cov ? { t: "🌾 " + tr("Skrit v travi", "Hidden in the grass"), v: 0, c: "#b7f08a" } : null;
  const mate = PL[1 - p.i], nb = G.boss; huds[p.i].update(dt, { food: p.food, hp: p.hp, sta: p.sta, obH: L.n, ob: txt(s, I), eyes: p.eyes, see: nb ? null : see, boss: nb ? { n: tr("Kraljica hijen", "Hyena Queen"), v: nb.hp / nb.max } : null, use: p.dead > 0 ? null : p.use, marks, blips, yaw: p.cy, pos: p.pos, range: 62, cn: `${L.deliver ? `🏠 ${G.stock} ` : ""}🍖 ${G.caught}<small>🐾 ${G.paws} / 3 ${p.roarT > 0 ? "&nbsp; 🦁 " + Math.ceil(p.roarT) : "&nbsp; 🦁 ✓"}</small>`, down: p.dead > 0 && p.dead < 90 ? { t: tr("Omedlel si", "You fainted"), s: tr("Soigralec te lahko dvigne", "Your partner can help you up"), v: p.dead / 16 } : null, click: ptr.wantLock && !ptr.locked && I.dev === "kb" && (!two() || I.src === "kb") ? tr("Klikni za pogled z miško", "Click to look with the mouse") : "" }, p.v.cam);
}
function prep(i) {
  const menu = G.mode === "menu", p = PL[i], one = layout.n < 2; hemi.intensity = G.W.hemiI * (p.eyes && !menu ? (G.L.night ? 3.4 : 1.3) : 1); FX.px(viewPx()); if (!menu && p.m) for (const q of team()) if (q.m) q.m.visible = !(q === p && (p.cn ?? 4) < 1.05);
  G.W.view(i, views[i].cam, menu ? v1.set(G.map.den.x, G.map.den.y ?? G.W.H(G.map.den.x, G.map.den.z), G.map.den.z) : p.pos, one || menu ? null : PL[1 - i].pos);
}
let lastT = 0, menuT = 0; function frame(now) { requestAnimationFrame(frame); let dt = (now - lastT) / 1000; lastT = now; if (dt > 0.001 && dt < 0.5) autoQuality(dt * 1000); tick(clamp(dt, 0.001, 0.05)); }
function tick(dt) {
  pollInput(dt, Menu.open || G.mode !== "play"); stepMusic(); useMenu();
  if (Menu.open) { if (lob) stepLobby(dt); else if (G.mode === "pause" && hit("pause")) resume(); else Menu.step(); }
  else if (G.mode === "play") { let pz = -1; for (const p of team()) if (pz < 0 && (pHit(p, "pause") || (ptr.lost && (!two() || p.v.inp.src === "kb")))) pz = p.i; const jn = joiner(); if (jn) { pause(); lob = { s: [jn.p1, jn.p2], rd: [true, false] }; lobby(true); } else if (pz >= 0) { ptr.lost = false; pause("", pz); } else { step(dt); if (G.mode === "play" && two()) padGone(dt); } }
  if (!G.W) return; useView(0); const live = G.mode === "play" || G.mode === "menu" || G.mode === "end", c = views[0].cam;
  if (G.mode === "menu") {
    menuT += dt; G.fr++; const d = G.map.den, on = podium(dt), y = G.W.H(d.x, d.z); if (!on) for (const m of dolls) if (m) m.visible = false; c.up.set(0, 1, 0); const a = d.yaw + (on ? Math.sin(menuT * 0.3) * 0.05 : Math.sin(menuT * 0.07) * 0.5), R = on ? 6.2 : 10.5, x = d.x - Math.sin(a) * R, z = d.z - Math.cos(a) * R; c.position.set(x, Math.max(y, G.W.H(x, z)) + (on ? 1.15 : 2.1), z); c.lookAt(d.x, y + (on ? 0.42 : 1.5), d.z); c.fov = on ? 42 : 52; c.updateProjectionMatrix();
    for (const e of G.ents) if (e.alive) { stepDecorMenu(e, dt); }
  } else if (live) { for (const p of team()) { drawP(p, dt); useView(p.i); camP(p, dt); } useView(0); if (!two() && PL[1].m) PL[1].m.visible = false; for (const m of dolls) if (m && !team().some((p) => p.m === m)) m.visible = false; }
  if (live) { for (const e of G.ents) if (e.alive) draw(e, dt); stepDowns(dt); if (G.mode === "menu") for (const it of G.items) it.m.visible = false; for (const b of G.birds) { b.a += dt * 0.13; const o = G.map.den, x = o.x + Math.cos(b.a) * b.r, z = o.z + Math.sin(b.a) * b.r; b.m.position.set(x, G.W.H(o.x, o.z) + b.h, z); b.m.rotation.set(0, yawOf(-Math.sin(b.a), Math.cos(b.a)), 0.25); b.s.v = 8; AN.animate(b.m, b.s, dt); } if (G.rain) rain(dt); }
  G.W.dt = 0; if (live) { FX.step(dt, G.W); G.W.tick(dt); FX.flush(); }
  if (G.mode === "play") { for (const p of team()) { useView(p.i); hudP(p, dt); } useView(0); HA.step(dt); } if (G.mode !== "load" && !G.noDraw) render(prep); useView(0);
}
function stepDecorMenu(e, dt) { if (e.kind === "gaz") { const p = PL[0].pos.clone(); PL[0].pos.set(999, 0, 999); stepGaz(e, dt); PL[0].pos.copy(p); } else if (e.kind !== "raja" && e.kind !== "croc") stepDecor(e, dt); }
/* konec zgodbe: dež */
function rain(dt) { const p = views[0].cam.position; for (let i = 0; i < 60; i++) FX.line(v1.set(p.x + rnd(-14, 14), p.y + rnd(-3, 7), p.z + rnd(-14, 14)).clone(), V(0.05, -1, 0).normalize(), 0.5, 0.008, "#bcd8ea", 0.6); }
let goneT = 0; function padGone(dt) { const i = views.findIndex((v) => v.inp.src !== "kb" && !v.inp.pad); goneT = i < 0 ? 0 : goneT + dt; if (goneT > 0.6) { goneT = 0; pause(`${skin(i).ic} ${skin(i).n}: ${tr("kontroler se je izključil. Prižgi ga in pritisni A (lahko tudi na drugem kontrolerju).", "the controller was disconnected. Turn it on and press A (another controller works too).")}`, i); } }
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); }); window.addEventListener("blur", () => { if (usesKb()) pause(); });
window.addEventListener("gamepadconnected", () => { const p = document.getElementById("padl"); if (p) p.innerHTML = padLine(); }); window.addEventListener("gamepaddisconnected", () => { if (!two() && minp.dev === "pad") pause(); const p = document.getElementById("padl"); if (p) p.innerHTML = padLine(); });
if (/[?&]test\b/.test(location.search) && location.hostname === "localhost") window.__g = { stepDowns, G, PL, CHAPTERS, AN, begin, load, home, pause, resume, tick, step, save, views, setLayout, finish, catchGaz, wave, setSkin, dolls, pickOne, target, hurtP, faint, roar, swipe, pounce, minp, key, place, nextStep, scene, addMeat, hang, get lob() { return lob; } };
home(); requestAnimationFrame(frame);
