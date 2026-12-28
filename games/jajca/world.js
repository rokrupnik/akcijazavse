/* ===========================================================
   ZMAJEVA JAJCA — svet: ena sama odprta pokrajina s sedmimi območji.
   Sestavljen je iz delov:
     w-teren.js   oblika tal, reka, poti, barve
     w-deli.js    snovi, prastara drevesa, gobe, kristali, plameni
     w-stavbe.js  hiše, mlin, kripta, šotori, velikanova hiša, most, gnezdo
     w-kraji.js   sedem območij: kaj stoji kje, jajca, skrinje, domovi
     w-cas.js     dan in noč, vzdušje območij, luči
     w-preveri.js check(): dosegljivost vseh točk
   Temelj je razred Narava iz games/dnevnik/w-narava.js.
   =========================================================== */
import { THREE, TAU, LITE, lerp, clamp, smooth, V, M, Batch, TM, Narava, noise, mulb, motes, mist, butterflies, fallingLeaves, sunbeams, face } from "../dnevnik/w-narava.js";
import * as G from "./w-teren.js";
import { MK, MD, mGeo, webMesh, flames } from "./w-deli.js";
import { PAL, Cas } from "./w-cas.js";
import * as S from "./w-stavbe.js";
import * as K from "./w-kraji.js";
import { check } from "./w-preveri.js";

const _d = new THREE.Object3D(), _c = new THREE.Color();
export class Svet extends Narava {
  constructor() {
    super({ size: G.SIZE, seg: G.SEG, seed: 23, shadowR: 34, sky: PAL.dan, base: G.base, lim: (x, z) => G.edgeD(x, z) < G.LIM + noise(x * 0.05, z * 0.05, 2) * 2, minH: -99, water: G.WY, waterC: "#2c4a3c",
      sp: { shade: G.shade, farShade: G.farShade, paths: G.PATHS, tip: "#b4b866", rock: "#a5a099", moss: [0.12, 0.17, 0.045, 0.75], strata: 0.3, cu: 13, cuY: 40, water: { sh: [0.25, 0.24, 0.13], flow: 1, calm: [G.LAKE.x, G.LAKE.z, 34], rip: 0.15, murk: 1.0, env: 0.7 } } });
    this.smoke = []; this.fire = []; this.cov = null;
  }
  /* tla v 6 x 6 ploščah (skupna oglišča), da se zunaj pogleda in sence ne rišejo */
  makeTerrain() {
    super.makeTerrain(); const T = this.terrain, g = T.geometry, I = g.index.array, n = this.seg, K = 6, t = Math.ceil(n / K); this.root.remove(T); this.tiles = [];
    for (let b = 0; b < K; b++) for (let a = 0; a < K; a++) { const L = []; for (let j = b * t; j < Math.min(n, (b + 1) * t); j++) for (let i = a * t; i < Math.min(n, (a + 1) * t); i++) { const o = (j * n + i) * 6; for (let k = 0; k < 6; k++) L.push(I[o + k]); } if (!L.length) continue; const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(L); let lo = 1e9, hi = -1e9; for (const v of L) { const y = this.hs[v]; if (y < lo) lo = y; if (y > hi) hi = y; } const x0 = a * t * this.cell - this.size / 2, z0 = b * t * this.cell - this.size / 2, w = t * this.cell; q.boundingSphere = new THREE.Sphere(V(x0 + w / 2, (lo + hi) / 2, z0 + w / 2), Math.hypot(w / 2, w / 2, (hi - lo) / 2) + 0.5); const m = new THREE.Mesh(q, T.material); m.receiveShadow = m.castShadow = true; m.renderOrder = T.renderOrder; this.root.add(m); this.tiles.push(m); }
  }
  /* barje: luže so plitve, zato bi bila vsa gladina pena – tam je ni, voda je motna in temna */
  makeWater(y) {
    super.makeWater(y); const mt = this.water.material, f = mt.onBeforeCompile, B = G.REG.find((r) => r.id === "barje");
    mt.onBeforeCompile = (s) => { f(s); const k = /(float ln = [^;]*)\*\.35;/; if (!k.test(s.fragmentShader)) { console.warn("jajca: voda"); return; } s.fragmentShader = s.fragmentShader.replace(k, `float bj = 1.-smoothstep(${B.r.toFixed(1)}, ${(B.r * 1.25).toFixed(1)}, distance(vW.xz, vec2(${B.x.toFixed(1)}, ${B.z.toFixed(1)}))); sf = mix(sf, max(sf, .72), bj); $1*.35*(1.-bj);`); };
    mt.customProgramCacheKey = () => "jajvoda";
  }
  addRock(P, f, o, big, x, z) { return super.addRock(P, f, o, big, Math.round(x / 46) * 90, Math.round(z / 46) * 90); }
  /* pas takoj za robom terena: osnovni razred pusti tam jarek */
  farLand() {
    super.farLand(); const H = this.size / 2, n = 120, off = [0, 3, 7, 12, 18, 26], P = [], C = [], F = [], I = [], o = { c: new THREE.Color(), f: 1, sn: 0 }; for (let s = 0; s < 4; s++) for (let j = 0; j < off.length; j++) for (let i = 0; i <= n; i++) { const e = H + off[j], t = (i / n * 2 - 1) * e, [x, z] = [[t, -e], [e, t], [-t, e], [-e, -t]][s], y = this.base(x, z); P.push(x, y + (j ? 0.35 : 0) + (j === off.length - 1 ? -1.5 : 0), z); G.farShade(o, x, y, z, 0.95); C.push(o.c.r, o.c.g, o.c.b); F.push(1, 0); if (i && j) { const b = (s * off.length + j) * (n + 1) + i, d = b - n - 1; I.push(d - 1, b, d, d - 1, b - 1, b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setAttribute("aF", new THREE.Float32BufferAttribute(F, 2)); g.setIndex(I); g.computeVertexNormals(); if (g.attributes.normal.getY(n * 2) < 0) { I.reverse(); g.setIndex(I); g.computeVertexNormals(); } const m = new THREE.Mesh(g, this.far.material); m.frustumCulled = false; m.renderOrder = 2; m.receiveShadow = true; this.root.add(m);
  }
  /* vsaka skupina stavb je svoj kos geometrije, da se zunaj pogleda ne riše */
  area(fn) { const B = this.b; this.b = new Batch(); fn(this.b); const g = this.b.build(); g.traverse((o) => { if (o.isMesh && o.material.transparent) o.castShadow = false; }); this.root.add(g); this.b = B; return g; }
  /* krajevni sistem (x, y, z, yaw) za risanje v this.b */
  at(x, y, z, yaw, fn) { const k = this.b.base, m = TM(x, y, z, 0, yaw, 0); this.b.base = k ? k.clone().multiply(m) : m; fn(this.b); this.b.base = k; }
  /* trdna škatla v krajevnem sistemu: poravnana je navaden kvader, zasukana pa mreža višin */
  osolid(lx, ly, lz, w, h, d, o) {
    const m = this.b.base || new THREE.Matrix4(), c = m.elements[0], s = m.elements[8]; if (Math.abs(c) < 0.01 || Math.abs(s) < 0.01) { const p = V(lx, ly, lz).applyMatrix4(m), sw = Math.abs(s) > 0.5, a = (sw ? d : w) / 2, b = (sw ? w : d) / 2; return this.solid(p.x - a, p.y, p.z - b, p.x + a, p.y + h, p.z + b, o); }
    const L = Math.max(w, d), T = Math.min(w, d), n = Math.max(1, Math.ceil(L / Math.max(3, T * 9))), I = [0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6]; for (let i = 0; i < n; i++) { const P = [], ww = w > d ? w / n : w, dd = w > d ? d : d / n, ox = w > d ? lx - w / 2 + (i + 0.5) * ww : lx, oz = w > d ? lz : lz - d / 2 + (i + 0.5) * dd; for (const y of [ly, ly + h]) for (const b of [-0.5, 0.5]) for (const a of [-0.5, 0.5]) { const p = V(ox + a * ww * 1.02, y, oz + b * dd * 1.02).applyMatrix4(m); P.push(p.x, p.y, p.z); } this.meshSolid(P, I, o); }
  }
  ocyl(lx, ly, lz, r, h, o) { const p = V(lx, ly, lz); if (this.b.base) p.applyMatrix4(this.b.base); return this.solid(p.x - r, p.y, p.z - r, p.x + r, p.y + h, p.z + r, Object.assign({ cx: p.x, cz: p.z, cr: r }, o)); }
  wp(lx, ly, lz) { const p = V(lx, ly, lz); return this.b.base ? p.applyMatrix4(this.b.base) : p; }
  /* svetilka: k0 = moč podnevi, k1 = ponoči */
  light(lx, ly, lz, c, i = 1, k0 = 0, k1 = 1, fl = 0) { this.lamps.push({ p: this.wp(lx, ly, lz), c: new THREE.Color(c), i, k0, k1, fl, f: this.lamps.length * 1.7 }); }
  flame(lx, ly, lz, s) { const p = this.wp(lx, ly, lz); this.fire.push([p.x, p.y, p.z, s]); }
  raise() {
    const mine = this.plant.filter((p) => MK[p[0]]); this.plant = this.plant.filter((p) => !MK[p[0]]); super.raise(); const by = new Map(), col = new THREE.Color(); for (const p of mine) { let l = by.get(p[0]); if (!l) by.set(p[0], l = []); l.push(p); }
    for (const [k, l] of by) {
      const D = MD[k], n = l.length, S = { k, D, n, x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), m: new Float32Array(n * 16), c: new Float32Array(n * 3), v: [] };
      l.forEach(([, x, z, s, yy, ry], i) => { const y = yy ?? (Math.max(Math.abs(x), Math.abs(z)) > this.size / 2 - 1 ? this.base(x, z) : this.H(x, z)), v = this.r(0.86, 1.12); _d.position.set(x, y - 0.05 * s, z); _d.rotation.set(0, ry ?? this.r(0, TAU), 0); _d.scale.setScalar(s); _d.updateMatrix(); S.m.set(_d.matrix.elements, i * 16); S.x[i] = x; S.y[i] = y; S.z[i] = z; col.setRGB(v * this.r(0.94, 1.1), v, v * this.r(0.88, 1)); S.c.set([col.r, col.g, col.b], i * 3); if (D.tr && Math.hypot(x, z) < this.size * 0.45) this.trunk(x, y, z, D.tr * s, s); });
      for (const q of D.f ? [0, 1] : [0]) S.v.push(mGeo(k, q).map(([mt, g]) => { const im = new THREE.InstancedMesh(g, mt, n); im.userData.shared = true; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); im.instanceColor.setUsage(THREE.DynamicDrawUsage); im.castShadow = !!D.s; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; this.root.add(im); return im; }));
      this.sets.push(S);
    }
    /* debla v kotih zemljevida (osnovni razred jih doda samo do kroga) */
    for (const S of this.sets) if (S.D.tr) for (let i = 0; i < S.n; i++) if (Math.hypot(S.x[i], S.z[i]) >= this.size * 0.45 && G.edgeD(S.x[i], S.z[i]) < G.LIM + 6) { const s = Math.cbrt(Math.abs(new THREE.Matrix4().fromArray(S.m, i * 16).determinant())); this.trunk(S.x[i], S.y[i], S.z[i], S.D.tr * s, s); }
    this.makeCover();
  }
  trunk(x, y, z, r, s) { this.solid(x - r, y - 1, z - r, x + r, y + 6 * s, z + r, { cx: x, cz: z, cr: r, see: true }); }
  /* skritost 0..1: krošnje nad glavo in visoka trava, mreža 1,5 m */
  makeCover() {
    const c = 1.5, n = Math.ceil(this.size / c), A = this.cov = new Float32Array(n * n), H = this.size / 2, CR = { buk: 3.8, buk1: 4, buk2: 3.8, sme: 3.2, sme1: 2.8, sme2: 1.2, hra: 4.6, hraS: 5.6, bre: 2.2, les: 1.5, grm: 1.2, vel: 9.5, vel1: 9.5, vrb: 4, aka: 3.4, mac: 2.4 };
    const splat = (x, z, r, k) => { for (let j = Math.max(0, Math.floor((z - r + H) / c)); j <= Math.min(n - 1, (z + r + H) / c); j++) for (let i = Math.max(0, Math.floor((x - r + H) / c)); i <= Math.min(n - 1, (x + r + H) / c); i++) { const d = Math.hypot((i + 0.5) * c - H - x, (j + 0.5) * c - H - z); if (d < r) { const v = k * smooth(r, r * 0.6, d); A[j * n + i] = Math.min(1, Math.max(A[j * n + i], v) + v * 0.25); } } };
    for (const S of this.sets) { const r = CR[S.k]; if (r) for (let i = 0; i < S.n; i++) { const s = Math.hypot(S.m[i * 16], S.m[i * 16 + 2]); splat(S.x[i], S.z[i], r * s, S.k === "grm" || S.k === "les" ? 0.75 : 0.85); } } for (const p of this.patches) splat(p.x, p.z, p.r + 0.3, 0.95); for (const q of this.hide || []) splat(q[0], q[1], q[2], q[3] ?? 1); this.cn = n; this.cc = c;
  }
  /* osnovni žarek okroglih teles ne zadene skozi zgornjo ali spodnjo ploskev (klobuki gob, police, sodi): kamera bi ostala v njih */
  ray(o, d, max, glass) {
    let q = super.ray(o, d, max, glass); if (Math.abs(d.y) < 1e-5) return q; if (this.capN !== this.boxes.length) { this.capN = this.boxes.length; this.caps = this.boxes.filter((b) => b.cr > 0.3 && b.y1 - b.y0 < 5); }
    let best = q ? q.t : max; for (const b of this.caps) { if (b.off || (glass && b.see)) continue; const y = d.y < 0 ? b.y1 : b.y0, t = (y - o.y) / d.y; if (t < 0 || t >= best) continue; const x = o.x + d.x * t, z = o.z + d.z * t; if ((x - b.cx) ** 2 + (z - b.cz) ** 2 > b.cr * b.cr) continue; best = t; q = { t, box: b, n: V(0, -Math.sign(d.y), 0), p: V(x, y, z) }; } return q;
  }
  cover(x, z) { const i = Math.floor((x + this.size / 2) / this.cc), j = Math.floor((z + this.size / 2) / this.cc); return i < 0 || j < 0 || i >= this.cn || j >= this.cn ? 0 : this.cov[j * this.cn + i]; }
  tick(dt) { super.tick(dt); if (this.onTick) this.onTick(dt, this.time); }
  view(i, cam, focus, other) { super.view(i, cam, focus, other); if (this.cas) this.cas.view(i, cam, focus); }
}

/* ===========================================================
   SESTAVLJANJE
   =========================================================== */
export function buildWorld() {
  const W = new Svet(), D = { eggs: [], chests: [], npcs: [], owls: [], webs: [], rooms: [], wild: [], fog: [], spray: [], refuge: [], lava: [], fires: [], homes: { giant: [], werewolf: [], zombie: [], skeleton: [], centaur: [], troll: [], spider: [] }, fire: (id, x, z, yaw) => W.area(() => D.fires.push(Object.assign(S.altar(W, x, z, yaw, D.fires.length), { id }))) };
  /* oltarji najprej, da jim nič ne zraste na mestu */
  K.vas(W, D); K.ravnina(W, D); K.hribi(W, D); K.soteska(W, D); K.gora(W, D); K.barje(W, D); K.gozd(W, D); K.medkraj(W, D);
  const chests = D.chests.map(([x, z, yaw, item], i) => { W.take(x, z, 1.2); return Object.assign(S.chest(W, x, W.floor(x, W.H(x, z) + 0.9, z, 0.2), z, yaw, i), { item }); });
  W.finish();
  /* domovi, ki jih je kaj zasedlo, se premaknejo na najbližje prosto mesto */
  const SZ = { giant: [1.5, 6], werewolf: [0.6, 2.2], zombie: [0.5, 1.8], skeleton: [0.5, 1.8], troll: [0.95, 2.85], spider: [1, 1.5] }; for (const k in SZ) for (const h of D.homes[k]) { const [r, H] = SZ[k]; for (let i = 0; i < 260; i++) { const a = i * 2.4, d = Math.sqrt(i) * 0.3, x = h.x + Math.cos(a) * d, z = h.z + Math.sin(a) * d, y = W.floor(x, W.H(x, z) + 0.55, z, 0.4); if (W.H(x, z) < 0.05 || W.hits(x, y, z, r, H)) continue; h.x = x; h.z = z; h.y = y; break; } }
  const web = webMesh(W, D.webs), fl = flames(W, W.fire), sm = mist(W, W.smoke, { grow: 1, c: "#dcdae0" }), fog = mist(W, D.fog, { flat: 1 }), spr = mist(W, D.spray, { grow: 1, c: "#f2fbff" });
  D.webs.forEach((w, i) => { w.k = 1; w.off = false; w.set = (k) => { w.k = clamp(k, 0, 1); w.off = w.k < 0.05; web.set(i, w.k); }; });
  const g = (x, z) => W.H(x, z); for (const l of [D.eggs, D.npcs]) for (const e of l) e.y ??= W.floor(e.x, g(e.x, e.z) + 0.55, e.z, 0.2); D.eggs.forEach((e, i) => (e.i = i)); const DH = D.dragonHome; DH.y = W.floor(DH.x, 99, DH.z); D.owls.forEach(([x, z]) => D.npcs.push({ k: "owl", x, z, y: g(x, z), yaw: 0, reg: G.regionAt(x, z) })); for (const k in D.homes) for (const h of D.homes[k]) if (h.x !== undefined) h.y ??= W.floor(h.x, g(h.x, h.z) + 0.55, h.z, 0.4);
  /* ozračje */
  const ff = motes(W, LITE ? 90 : 420, { col: [2.6, 3.2, 0.7], size: 0.11, blink: 1, y0: 0.25, y1: 2.4, R: 32, mv: 1.8 }), wisp = motes(W, LITE ? 30 : 90, { col: [0.5, 2.6, 1.3], size: 0.24, blink: 1, y0: 0.4, y1: 1.8, R: 34, mv: 2.6 }), pol = motes(W, LITE ? 60 : 240, { col: [1.1, 0.95, 0.6], size: 0.012, lit: 1, y0: 0.3, y1: 5, R: 15, mv: 1.2, dr: 0.12 }), emb = motes(W, LITE ? 80 : 300, { col: [3.4, 1.0, 0.2], size: 0.04, y0: 0.2, y1: 9, R: 30, mv: 2.8, dr: 0.4 }), dus = motes(W, LITE ? 60 : 260, { col: [0.9, 0.8, 2.6], size: 0.045, blink: 1, y0: 0.2, y1: 6, R: 24, mv: 1.0 });
  const bf = butterflies(W, [[10, 118, 10], [40, 100, 9], [-20, 94, 9], [130, 80, 12], [150, 100, 10], [-146, 90, 6], [150, -84, 10]], LITE ? 10 : 30, ["#f2c22e", "#ffffff", "#e8772e", "#6f9be8", "#d85c9a"]), lv = fallingLeaves(W, LITE ? 14 : 44, ["#c79a3e", "#a8703a", "#8fae48", "#d8b04e"]);
  const bp = []; for (let i = 0; i < 3000 && bp.length < (LITE ? 30 : 100); i++) { const x = -132 + W.r(-76, 76), z = 72 + W.r(-76, 76); if (G.weights(x, z)[1] > 0.6 && W.cover(x, z) < 0.7) bp.push([x, g(x, z), z, W.r(0.4, 1.3)]); } const sb = bp.length ? sunbeams(W, bp, 17) : null;
  const cas = (W.cas = new Cas(W));
  /* m = uteži območij kamere, n = noč; kliče se pred vsakim pogledom */
  W.onView = (i, m, n) => { const d = 1 - n, on = (q, k) => { q.op.value = k; q.m.visible = k > 0.02; }; on(ff, n * clamp(1 - m[2] - m[5] - m[6], 0, 1)); on(wisp, m[2] * lerp(0.35, 1, n)); on(pol, d * (1 - m[6]) * (1 - m[2] * 0.7)); on(emb, m[6] * lerp(0.6, 1, n)); on(dus, m[5] * lerp(0.55, 1, n)); fog.op.value = lerp(0.5, 0.42, n); lv.m.visible = m[1] + m[0] * 0.5 > 0.2; };
  W.onTick = (dt, t) => { const n = cas.night, tm = cas.t; D.sails.rotation.z -= dt * 0.55; bf.tick(t, n < 0.4); lv.tick(dt, t, W.focus); sm.op.value = lerp(0.6, 0.34, n); spr.op.value = 0.7; if (sb) { const k = (1 - n) * (tm < 0.36 || tm > 0.64 ? 1 : 0.55); sb.op.value = k; sb.m.visible = k > 0.02; } };
  cas.set(0.4, true);
  const Q = G.MT, dragonPath = Array.from({ length: 20 }, (_, i) => { const a = i / 20 * TAU, r = 62 + Math.sin(a * 2 + 0.6) * 13, x = Q.x + Math.cos(a) * r, z = Q.z + Math.sin(a) * r; return [x, 58 + Math.sin(a * 3) * 9 + Math.sin(a) * 5, z]; });
  const R = { W, spawn: { x: 11, z: 130.5, yaw: face(11, 130.5, 17.5, 145.5) }, spawn2: { x: 13, z: 129.6, yaw: face(13, 129.6, 17.5, 145.5) }, regions: G.REG, regionAt: G.regionAt, fires: D.fires, eggs: D.eggs, homes: D.homes, chests, npcs: D.npcs, nest: D.nest, dragonHome: DH, dragonPath, webs: D.webs, refuge: D.refuge, lava: D.lava, bridges: [{ ...G.TBR, w: 5.2 }, { ...G.WBR, w: 2.9 }], rooms: D.rooms, limit: G.LIM, edgeD: G.edgeD,
    setTime: (t) => cas.set(t), get time() { return cas.t; }, get night() { return cas.night; }, cover: (x, z) => W.cover(x, z), water: (x, z) => Math.max(0, G.WY - W.H(x, z)), check: () => check(R) };
  return R;
}
