/* ===========================================================
   MAJHNA BOLHA — svet: hiša in vrt velikanov (en zemljevid brez nalaganja)
   buildHouse() vrne svet W; glej opis polj na koncu datoteke.
   (x = vzhod, z = jug, y = gor; 1 enota ≈ 0,65 cm; ura 0..1, 0 = polnoč)
   =========================================================== */
import { THREE, TAU, LITE, lerp, clamp, smooth, V, M, makeMats, Solids, Bld, TM, hex, mix3, noise, rng, many, scene, renderer, wind, volAt, LV, VOL } from "./w-kit.js";
import { useView, views, layout, T, render } from "../sokol/core.js";
import { Light } from "./w-luc.js";
import { shell, RM, HC, YT } from "./w-hisa.js";
import { kitchen, hall } from "./w-kuhinja.js";
import { living, kids } from "./w-sobe.js";
import { yard, Hy, YARD } from "./w-vrt.js";
import { Pile } from "./w-kosmi.js";
import { crumbGeo } from "./w-pohistvo.js";
import { Nav, NODES, makeWalks, EVENTS } from "./w-poti.js";

const DOWN = V(0, -1, 0);
export class House {
  constructor() {
    this.root = new THREE.Group(); scene.add(this.root); this.S = new Solids(); this.B = new Bld(this.S, 1234); this.time = 0; this.dt = 0;
    this.shelters = []; this.foods = []; this.things = []; this.seats = []; this.beds = { dog: [], cat: [], child: null }; this.lampsAt = []; this.nightAt = []; this.heat = []; this.windows = []; this.tvK = 0; this.fireK = 1; this.moonK = 0; this.pend = []; this.pile = new Pile(this);
    this.rooms = [["kitchen", "Kuhinja", "Kitchen"], ["hall", "Veža", "Hall"], ["kids", "Otroška soba", "Kids' room"], ["living", "Dnevna soba", "Living room"], ["terrace", "Terasa", "Terrace"], ["yard", "Vrt", "Garden"]].map(([id, sl, en]) => ({ id, n: [sl, en], box: { x0: RM[id][0], z0: RM[id][1], x1: RM[id][2], z1: RM[id][3] }, out: id === "terrace" || id === "yard" }));
  }
  /* ---- pomočniki za prostore ---- */
  shelter(id, sl, en, x, y, z, yaw, o) { this.shelters.push({ id, n: [sl, en], x, y, z, yaw, r: o.r, safe: o.safe, warm: o.warm, door: V(...o.door), open: !!o.open, furn: [] }); }
  food(id, x, y, z, re = 1, ground) { this.pend.push(["foods", id, x, y, z, re, ground]); }
  thing(id, x, y, z, ground) { this.pend.push(["things", id, x, y, z, 0, ground]); }
  shade(B, x, y, z, r0, r1, h, c) { B.lathe(M.linen, x, y, z, [[r0, 0], [r1, h]], c, { seg: 34, col: "cone", tag: "cloth" }); B.lathe(M.lamp, x, y + 0.5, z, [[r1 - 0.6, h - 1], [r0 - 0.6, 0]], "#ffe9c4", { seg: 34, col: false }); B.puff(M.lamp, x, y + h * 0.4, z, 10, 12, 10, "#ffffff", { e1: 1, e2: 1, col: false }); for (const q of [0, h]) B.lathe(M.metal, x, y + q, z, [[(q ? r1 : r0) - 0.5, -0.7], [(q ? r1 : r0) + 0.5, -0.4], [(q ? r1 : r0) + 0.5, 0.4], [(q ? r1 : r0) - 0.5, 0.7]], "#c9a04e", { seg: 34, col: false }); }
  pendant(B, room, x, y, z, c, s = 1) { const r = 46 * s, h = 34 * s; B.tube(M.dark, [[x, y + h + 4, z], [x, HC, z]], 0.8, "#2b2620", { n: 3, seg: 7 }); B.lathe(M.metal, x, HC - 5, z, [[9, 0], [8, 4], [3, 5]], "#c9a04e", { seg: 22, col: false }); B.lathe(M.metal, x, y, z, [[r, 0], [r * 1.02, 1], [r * 0.93, h * 0.34], [r * 0.62, h * 0.72], [r * 0.24, h * 0.94], [5, h], [4, h + 5], [0.01, h + 6]], c, { seg: 44, col: "cone" }); B.lathe(M.lamp, x, y, z, [[0.01, h - 2], [r * 0.24, h * 0.88], [r * 0.6, h * 0.67], [r * 0.9, h * 0.32], [r * 0.985, 0.6]].reverse(), new THREE.Color(0.5, 0.42, 0.3), { seg: 44, col: false }); B.puff(M.lamp, x, y + h * 0.12, z, 15, 17, 15, "#ffffff", { e1: 1, e2: 1, col: false }); this.lampsAt.push({ x, y: y + 13, z, room, main: true, p: 1, v: 1, n: 1 }); }
  radiator(B, x, z, ry, w, h) { B.at(x, 0, z, ry, () => { const n = Math.round(w / 9.6), c = "#f3efe2"; for (let i = 0; i < n; i++) { const X = -w / 2 + (i + 0.5) * w / n; for (const e of [-1, 1]) B.lathe(M.paint, X, 14, e * 4.2, [[1.6, 0], [2.4, 1.4], [2.4, h - 16], [1.6, h - 14]], c, { seg: 12, col: false }); for (const y of [13, h - 4]) B.puff(M.paint, X, y, 0, w / n + 0.4, 7, 15, c, { e1: 0.6, e2: 0.5, nu: 16, nv: 8, col: false }); B.sbox(X, 13 + (h - 10) / 2, 0, 5.4, h - 10, 13.4, 0, 0, 0, "metal"); } for (const y of [16.5, h - 0.5]) B.sbox(0, y, 0, w, 6.4, 14, 0, 0, 0, "metal"); for (const s of [-1, 1]) B.rb(M.paint, s * w * 0.38, 0, 0, 4, 15, 12, c, { r: 0.8 }); B.tube(M.metal, [[w / 2, 16, 0], [w / 2 + 7, 16, 0], [w / 2 + 8, 0, 0]], 1.4, "#d8d4c8", { col: true, n: 12 }); B.lathe(M.plastic, w / 2 + 2, 16, 0, [[3, 0], [3.4, 2], [3.4, 8], [2.6, 9], [0.01, 9]], "#ffffff", { rz: -Math.PI / 2, seg: 18, col: false }); }); this.heat.push({ x, y: h * 0.5, z, r: 130, k: 0.85, level: () => (this.outside ?? 1) }); }
  /* nogavica: mehka cev, odprta na eni strani */
  sock(B, x, y, z, ry, c, c2, home) { const C = new THREE.CatmullRomCurve3([[0, 0], [0, -12], [1, -24], [7, -33], [18, -38], [30, -39]].map(([a, b]) => V(a, 0, b)), false, "centripetal"); const f = (k, end) => (u, v, q) => { const t = v * 0.995, p = C.getPointAt(t), d = C.getTangentAt(t), a = u * TAU, tip = v > 0.8 ? Math.sqrt(Math.max(0, 1 - ((v - 0.8) / 0.2) ** 2.4)) : 1, w = (7.6 + 0.9 * Math.sin(t * 5)) * k * tip * (v < 0.03 ? 1.05 : 1), h = (4.9 + (t < 0.2 ? 1.2 * (1 - t / 0.2) : 0) + noise(t * 9 + ry, Math.cos(a), 3) * 0.6) * k * tip, s = Math.sin(a), e = Math.cos(a); q[0] = p.x - d.z * s * w; q[2] = p.z + d.x * s * w; q[1] = Math.max(0.25 * (k < 1 ? 1.6 : 1), 5.4 + e * h * (e < 0 ? 1.05 : 1.12) - (1 - tip) * 2); void end; }; const cf = (u, v) => hex(v < 0.14 || v > 0.86 || (v > 0.46 && v < 0.56) ? c2 : Math.floor(v * 34) % 4 === 0 ? c2 : c); B.at(x, y, z, ry, () => { B.grid(M.knit, 26, 40, f(1), cf, { cu: true, col: "mesh", lod: 1.8, flip: true }); B.grid(M.knit, 26, 40, f(0.87), hex(c, 0.75) && "#cbb894", { cu: true, col: "mesh", lod: 1.8 }); B.grid(M.knit, 26, 1, (u, v, q) => { f(lerp(1, 0.87, v))(u, 0, q); }, c2, { cu: true, flip: true }); }); if (home) { const s = Math.sin(ry), e = Math.cos(ry), at = (a, b) => [x + a * e + b * s, z - a * s + b * e], p = at(0.4, -13), d = at(0, 12); this.shelter("nogavica", "Topla nogavica", "Warm sock", p[0], 1.4, p[1], ry, { r: 6, safe: 0.55, warm: 0.95, door: [d[0], 5, d[1]] }); } }

  *make() {
    makeMats(); yield 0.15; const B = this.B; shell(this, B); yield 0.25; kitchen(this, B); yield 0.35; hall(this, B); yield 0.4; living(this, B); yield 0.52; kids(this, B); yield 0.6; yard(this, B); yield 0.7;
    this.clutter(); this.stats = { tris: Math.round(B.tris), solids: this.S.all.length }; B.build(this.root); yield 0.76; this.pile.build(); yield 0.8;
    this.light = new Light(this); this.light.bake(); yield 0.9; this.nav = new Nav(this); this.finish(); yield 0.95;
    this.walks = makeWalks(this); this.events = EVENTS(this); this.setTime(0.4); this.lamps(false, true); yield 1;
  }
  /* drobtine, prah in dlake po tleh: merilo za oko, brez trkov */
  clutter() {
    const R = rng(88), S = this.S, put = (x, z, y0 = 40) => { const h = S.ray({ x, y: y0, z }, DOWN, 80); return h && h.n.y > 0.9 ? h.p.y : null; }, L = [[], [], []], dust = [], cr = ["#d9b27a", "#c89a5c", "#e9d3a6", "#a8743c"];
    const areas = [["kitchen", -600, -440, -140, -30, 300], ["living", -620, 14, 630, 548, 330], ["hall", -110, -540, 70, -20, 110], ["kids", 212, -540, 630, -20, 180], ["terrace", -640, 594, 640, 826, 170]]; for (const [rm, x0, z0, x1, z1, n] of areas) for (let i = 0; i < n; i++) { const x = lerp(x0, x1, R()), z = lerp(z0, z1, R()), y = put(x, z, rm === "terrace" ? 20 : 12); if (y === null || y > 3) continue; const s = 0.16 + R() ** 3 * 0.75, c = rm === "terrace" ? ["#8f8573", "#b5a88f", "#6d5a42"][i % 3] : rm === "kitchen" || R() < 0.5 ? cr[i % 4] : ["#9a948a", "#b9b2a4", "#6f6a62"][i % 3]; L[i % 3].push([x, y + s * 0.4, z, R() * 6, s, c, R() * 0.5, R() * 0.5]); }
    for (const x0 of [-385]) for (let i = 0; i < 90; i++) { const x = x0 + (R() - 0.5) * 230, z = -205 + (R() - 0.5) * 170, y = put(x, z, 12); if (y !== null && y < 3) L[i % 3].push([x, y + 0.25, z, R() * 6, 0.25 + R() ** 2 * 0.9, cr[i % 4], R(), R()]); }
    L.forEach((l, i) => { const g = crumbGeo(1, i * 3.3); many(this.root, g, M.bread, l, { shadow: true }).name = "drobtine"; });
    /* kosmi prahu iz zvitih vlaken in posamezne dlake */
    const hair = [], add = (g, x, y, z, s, c) => { hair.push([g, x, y, z, s, c]); void hair; }; void add; const mk = (n, r, w, seed, one) => { const q = rng(seed), P = [], N = [], I = [], U = []; for (let k = 0; k < n; k++) { let p = V((q() - 0.5) * r, r * 0.3 + (q() - 0.5) * r * 0.5, (q() - 0.5) * r), d = V(q() - 0.5, (q() - 0.5) * 0.6, q() - 0.5).normalize(); if (one) { p = V(-r, 0.1, 0); d = V(1, 0.05, 0); } const ax = V(q() - 0.5, q() - 0.5, q() - 0.5).normalize(), m = one ? 16 : 11, st = one ? r * 2 / m : r * 0.2; for (let i = 0; i <= m; i++) { const o = P.length / 3; for (const s of [0, 1, 2]) { const a = s / 3 * TAU; P.push(p.x, p.y + Math.cos(a) * w, p.z + Math.sin(a) * w); N.push(0, 0.7 + Math.cos(a) * 0.3, Math.sin(a)); U.push(0, 0); if (i < m) I.push(o + s, o + 3 + s, o + (s + 1) % 3, o + (s + 1) % 3, o + 3 + s, o + 3 + (s + 1) % 3); } p = p.clone().addScaledVector(d, st); d.applyAxisAngle(one ? V(0, 1, 0) : ax, one ? (Math.sin(i * 0.5) * 0.16) : 0.42); if (p.y < 0.08) { p.y = 0.08; d.y = Math.abs(d.y); } } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(1), 3)); g.setIndex(I); return g; };
    const hm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), balls = [], hs = []; const spots = [[-188, -500, 30], [350, 480, 90], [340, 500, 80], [560, -380, 50], [570, -300, 50], [590, 230, 30], [-560, 40, 60], [-380, 512, 60], [620, 420, 20], [-620, -20, 20], [345, 25, 80], [-625, 545, 12], [-40, -30, 40], [230, -530, 20], [-630, 420, 10], [625, 545, 10], [90, 548, 40]]; for (const [x, z, r] of spots) for (let i = 0; i < 4; i++) { const X = x + (R() - 0.5) * 2 * r, Z = z + (R() - 0.5) * r * 0.7, h = S.ray({ x: X, y: 4, z: Z }, DOWN, 8); if (h && h.p.y < 3 && S.dist(X, h.p.y + 2.2, Z, 2) > 0.9) balls.push([X, h.p.y, Z, R() * 6, 0.7 + R() * 0.8, i % 2 ? "#a7a29a" : "#8f8b88"]); }
    for (let i = 0; i < 230; i++) { const a = areas[i % 4], x = lerp(a[1], a[3], R()), z = lerp(a[2], a[4], R()), y = put(x, z, 12); if (y === null || y > 3) continue; hs.push([x, y, z, R() * 6, 0.7 + R() * 0.8, ["#c98f4a", "#3a2a20", "#e8d9bd", "#7a7a7a"][i % 4]]); } many(this.root, mk(34, 4.4, 0.035, 5), hm, balls, { shadow: false }); many(this.root, mk(1, 4, 0.05, 9, true), hm, hs, { shadow: false });
  }
  /* tla pod točkami, prostor za opremo zavetij */
  finish() {
    const S = this.S; for (const [k, id, x, y, z, re, gr] of this.pend) { const y0 = gr ? (this.roomAt(x, z).id === "yard" ? Hy(x, z) + 12 : 2) : y, h = S.ray({ x, y: y0, z }, DOWN, 60); const o = { id, x, y: h ? h.p.y : 0, z, room: this.roomAt(x, z)?.id }; if (k === "foods") o.re = re; else o.k = this.things.length; this[k].push(o); }
    for (const s of this.shelters) {
      const h = S.ray({ x: s.x, y: s.y + 2.4, z: s.z }, DOWN, 12); if (h) s.y = h.p.y; const c = [], R = rng(s.x * 7 + s.z | 0); for (let i = 0; i < 700; i++) { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / 700) * s.r * 1.25, x = s.x + Math.sin(a) * r, z = s.z + Math.cos(a) * r, g = S.ray({ x, y: s.y + 2.6, z }, DOWN, 6); if (!g || g.n.y < 0.72 || Math.abs(g.p.y - s.y) > 2.2) continue; const fr = S.dist(x, g.p.y + 1.7, z, 1.7); if (fr < 0.75 || S.dist(x, g.p.y + 1, z, 1) < 0.62) continue; const d = V(x - s.x, g.p.y + 1.6 - s.y - 1.6, z - s.z), l = d.length(); if (l > 0.4 && S.ray({ x: s.x, y: s.y + 1.6, z: s.z }, d.divideScalar(l), l)) continue; c.push({ x, y: g.p.y, z, fr, l }); }
      const pick = []; const need = 10; for (let sp = 3.6; sp > 1.1 && pick.length < need; sp *= 0.85) { pick.length = 0; const cand = c.filter((q) => q.l > sp * 0.62).sort((p, q) => q.l - p.l); for (const q of cand) if (pick.every((p) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) > sp) && pick.length < need) pick.push(q); s.sp = sp; } s.furn = pick.map((q) => ({ x: q.x, y: q.y, z: q.z, yaw: Math.atan2(-(s.x - q.x), -(s.z - q.z)) + (R() - 0.5) * 0.5, s: clamp(s.sp / 3.4, 0.45, 1) }));
      s.room = this.roomAt(s.x, s.z)?.id; delete s.sp; let best = 1e9; for (const f of this.foods) best = Math.min(best, Math.hypot(f.x - s.x, f.y - s.y, f.z - s.z)); s.food = Math.round(best);
    }
    this.spawn = this.stand(-60, 40, 0.6); this.spawn2 = this.stand(-54, 44, 0.6);
  }
  stand(x, z, yaw, y = 30) { const h = this.S.ray({ x, y, z }, DOWN, 90); return { x, y: h ? h.p.y : 0, z, yaw }; }

  /* ===== vmesnik za igro ===== */
  ray(o, d, max = 1000, skip) { return this.S.ray(o, d, max, typeof skip === "function" ? skip : skip ? (s) => s.see || s.wall : null); }
  floor(x, y, z) { const h = this.S.ray({ x, y: y + 0.02, z }, DOWN, 1000, (s) => s.wall); if (!h) return -60; if (h.n.y > 0.35) return h.p.y; let q = h; for (let i = 0; i < 6; i++) { q = this.S.ray({ x, y: q.p.y - 0.05, z }, DOWN, 1000, (s) => s.wall); if (!q) return -60; if (q.n.y > 0.35) return q.p.y; } return h.p.y; }
  push(p, r, skip) { return this.S.push(p, r, skip); }
  dist(x, y, z, r) { return this.S.dist(x, y, z, r); }
  roomAt(x, z) { const R = this.rooms; if (z > 830 || (Math.abs(x) > 664 && z > 584)) return R[5]; if (z > 572) return R[4]; if (z > -6) return R[3]; return x < -124 ? R[0] : x < 196 ? R[1] : R[2]; }
  matHit(x, z, y = 6) { return this.S.ray({ x, y: z > 572 ? Hy(x, z) + 8 : y, z }, DOWN, 60); }
  mat(x, z) { const h = this.matHit(x, z); if (!h) return "wood"; const m = h.mat; return m === "cloth" ? "carpet" : m; }
  soft(x, z) { const h = this.matHit(x, z); return !!h && (!!h.s.soft || h.mat === "carpet" || h.mat === "cloth" || h.mat === "grass"); }
  /* sonce sije na točko */
  sunny(x, y, z) { const L = this.light; if (!L.day || L.sun.intensity < 0.8) return false; return !this.S.ray({ x: x + L.dir.x * 0.3, y: y + 0.5, z: z + L.dir.z * 0.3 }, L.dir, 1700, (s) => s.mat === "glass" || s.see || s.mat === "leaf"); }
  /* toplota kraja: -1 (mraz) … 1 (vroče) */
  warm(x, y, z) {
    const rm = this.roomAt(x, z), n = this.light.night; let w = rm.out ? lerp(0.02, -0.75, n) - this.light.rain * 0.35 : lerp(0.05, -0.28, n) - (this.S.ray({ x, y: y + 1, z }, DOWN, 3, (s) => s.soft)?.mat === "tile" ? 0.12 : 0) + (y > 40 ? 0.08 : 0);
    if (this.sunny(x, y, z)) w += 0.6 * clamp(this.light.sun.intensity / 4, 0, 1); for (const h of this.heat) { const d = Math.hypot(x - h.x, (y - h.y) * 0.7, z - h.z); if (d < h.r) w += h.k * (h.level ? h.level() : 1) * (1 - d / h.r) ** 1.2; } if (this.soft(x, z) && y < 8) w += 0.12; for (const s of this.shelters) { const d = Math.hypot(x - s.x, y - s.y, z - s.z); if (d < s.r * 1.2) w = Math.max(w, lerp(w, s.warm, 0.7)); } return clamp(w, -1, 1);
  }
  light01(x, y, z) { const v = volAt(x, y, z); return clamp(v[0] * this.light.skyL + v[1] * 0.75 * this.light.lampK + v[2] * 0.4 + (this.sunny(x, y, z) ? 0.6 : 0), 0, 1); }
  setTime(t) { this.t = t; this.light.setTime(t); if (this.clock) { const h = t * 24; this.clock[0].rotation.z = -(h % 12) / 12 * TAU; this.clock[1].rotation.z = -(h % 1) * TAU; } if (this.pile.meshes.length && !this.autoOff) { const h = t * 24; this.moonGoal = h > 19.5 || h < 6.3 ? 1 : 0; } }
  /* lamps(true|false): velike svetilke; lamps({ main, tv, fire, night }) za posamezne (0..1) */
  lamps(on, now) { const L = this.light; if (typeof on === "object") { if (on.main !== undefined) L.lampT = +on.main; if (on.tv !== undefined) this.tvGoal = +on.tv; if (on.fire !== undefined) this.fireGoal = +on.fire; if (on.night !== undefined) { this.moonGoal = +on.night; this.autoOff = true; } } else L.lampT = on ? 1 : 0; if (now) { L.lampK = L.lampT; this.tvK = this.tvGoal ?? 0; this.fireK = this.fireGoal ?? 1; this.moonK = this.moonGoal ?? 0; L.snap = true; L.lampsApply(); } }
  setRain(k) { this.light.rain = clamp(k, 0, 1); this.light.setTime(this.light.t); }
  press(i, x, z, r, k = 1) { this.pile.press(i, x, z, r, k); }
  door(id) { return this.doors.find((d) => d.id === id); }
  tick(dt) {
    this.time += dt; this.dt = dt; wind.value = this.time; const g = (a, b) => a + (b - a) * Math.min(1, dt * 3); this.tvK = g(this.tvK, this.tvGoal ?? 0); this.fireK = g(this.fireK, this.fireGoal ?? 1); this.moonK = g(this.moonK, this.moonGoal ?? 0); if (this.tv) { this.tv.uniforms.k.value = this.tvK; this.tv.uniforms.t.value = this.time; } this.moonLamp.material.color.setRGB(0.5 + 1.7 * this.moonK, 0.42 + 1.1 * this.moonK, 0.3 + 0.55 * this.moonK); this.light.tick(dt); if (this.flames) this.flames.material.uniforms.k.value = this.fireK;
  }
  addView() { }
  /* med nalaganjem: izriši značilne kraje, da so vsi senčilniki in sence pripravljeni */
  prime() { const c = views[0].cam, p = c.position.clone(), q = c.quaternion.clone(), f = V(0, 0, 0), t = this.t, k = this.light.lampT; for (const [x, z, lamp] of [[330, 200, 0], [-250, 900, 0], [60, 1230, 1], [-385, -205, 1], [400, -200, 0], [-60, 40, 0]]) { this.lamps(!!lamp, true); f.set(x, this.floor(x, 30, z) + 0.6, z); c.position.set(x + 5, f.y + 3, z + 5); c.lookAt(f); c.updateMatrixWorld(); this.tick(0.016); render((i) => this.view(i, views[i].cam, f)); } this.lamps(k > 0, true); this.setTime(t); c.position.copy(p); c.quaternion.copy(q); this.light.snap = true; }
  /* pred izrisom pogleda i: cam = kamera, focus = bolha, other = druga bolha */
  view(i, cam, focus = cam.position, other) { if (cam.near !== 0.12 || cam.far !== 7000) { cam.near = 0.12; cam.far = 7000; cam.updateProjectionMatrix(); } this.pile.view(cam, focus); this.light.sky.position.copy(cam.position); this.light.view(i, cam, focus, other); }
  dispose() { this.light.dispose(); scene.remove(this.root); this.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); }
}
/* ognjeni zublji v kaminu */
function flames(W) {
  const f = W.fire, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute("position", q.attributes.position); g.setAttribute("uv", q.attributes.uv); const n = 9, a = new Float32Array(n * 4), R = rng(3); for (let i = 0; i < n; i++) a.set([f.x + (R() - 0.5) * 44, f.y - 10 + R() * 4, f.z + (R() - 0.5) * 14, R() * 9], i * 4); g.setAttribute("a", new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { wt: wind, k: { value: 1 } }, vertexShader: "attribute vec4 a; varying vec2 u; varying float s; void main(){ u = uv; s = a.w; vec4 p = viewMatrix*vec4(a.xyz+vec3(0.,22.,0.),1.); p.xy += position.xy*vec2(30.,46.); gl_Position = projectionMatrix*p; }", fragmentShader: `varying vec2 u; varying float s; uniform float wt, k; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } void main(){ float y = u.y, x = (u.x-.5)*2.; x += (n(vec2(s*3.+x, y*3.-wt*2.6))-.5)*y*1.5; float b = n(vec2(u.x*4.+s, y*3.4-wt*3.4)), w = (1.-y)*.75+.05; float f = smoothstep(w, w*.15, abs(x))*smoothstep(0.,.08,y)*smoothstep(1.,.25,y+b*.42); gl_FragColor = vec4(mix(vec3(1.5,.32,.04), vec3(2.4,1.5,.5), f*f)*f*k*.75, 1.); }` }); W.flames = new THREE.Mesh(g, m); W.flames.frustumCulled = false; W.flames.renderOrder = 5; W.root.add(W.flames);
}

export function buildHouse() { const W = new House(), it = W.make(); for (const _ of it) void _; flames(W); return W; }
/* enako, a med koraki pusti brskalniku dihati (nalagalni zaslon se premika): await buildHouseAsync((k) => …) */
export async function buildHouseAsync(step) { const W = new House(); for (const k of W.make()) { step && step(k); await new Promise((r) => setTimeout(r, 0)); } flames(W); return W; }
export { check } from "./w-poti.js";

