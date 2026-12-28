/* ===========================================================
   MESAR NA KOLINAH — stavbe: kmečka hiša (tudi s čopom), hlev s
   skednjem, lopa, cerkev, trgovina, kovačija, kapelica, kozolec,
   ograje. Vsaka stavba se riše v svojem krajevnem prostoru.
   =========================================================== */
import { THREE, TAU, LITE, S, P, V, TM, Batch, tex, lerp, clamp, mulb, rows, slab, lathe, tube, rod, beam, uvScale } from "./w-mat.js";
import { limb, barkM } from "../dnevnik/w-narava.js";

/* ===========================================================
   PROSTOR: krajevni sistem (lx desno, lz k cesti), zasuk, zrcaljenje mx.
   Zrcali se samo postavitev, predmeti ostanejo celi. B = veliko, D = drobnarije.
   =========================================================== */
export class Site {
  constructor(W, x, z, yaw = 0, mx = 1, y) { Object.assign(this, { W, x, z, yaw, mx, y: y ?? W.H(x, z), B: new Batch(), D: new Batch(), c: Math.cos(yaw), s: Math.sin(yaw) }); }
  p(lx, lz) { lx *= this.mx; return [this.x + lx * this.c + lz * this.s, this.z - lx * this.s + lz * this.c]; }
  a(a) { return this.yaw + a * this.mx; }
  m(lx, lz, a = 0, dy = 0) { const [x, z] = this.p(lx, lz); return TM(x, this.y + dy, z, 0, this.a(a), 0); }
  /* riši v krajevnem prostoru predmeta */
  on(lx, lz, a, f, det, dy = 0) { const b = det ? this.D : this.B, k = b.base; b.base = this.m(lx, lz, a, dy); const r = f(b); b.base = k; return r; }
  pt(lx, lz, a, o) { const [x, z] = this.p(lx, lz); return { x, y: this.y, z, yaw: Math.atan2(Math.sin(this.a(a)), Math.cos(this.a(a))), ...o }; }
  /* trk: kvader w × d, zasukan za a (zunaj pravih kotov očrtan) */
  solid(lx, lz, w, d, h, a = 0, o = {}) { const [x, z] = this.p(lx, lz), q = this.a(a), c = Math.abs(Math.cos(q)), s = Math.abs(Math.sin(q)), X = (w * c + d * s) / 2, Z = (w * s + d * c) / 2, y0 = this.y + (o.y0 ?? -1); return this.W.solid(x - X, y0, z - Z, x + X, this.y + h, z + Z, o); }
  round(lx, lz, r, h, o = {}) { const [x, z] = this.p(lx, lz); return this.W.solid(x - r, this.y - 1, z - r, x + r, this.y + h, z + r, { cx: x, cz: z, cr: r, ...o }); }
  lamp(lx, h, lz, c, i) { const [x, z] = this.p(lx, lz), l = { p: V(x, this.y + h, z), c: c || "#ffc27a", i: i ?? 0.6 }; this.W.lamps.push(l); return l; }
  build() {
    const g = new THREE.Group(), out = [[this.B, 0], [this.D, 1]].map(([b, d]) => { const q = b.build(); q.traverse((o) => { if (o.isMesh) { o.geometry.computeBoundingSphere(); if (o.material === P.win || o.material === P.glow || o.material === P.water) o.castShadow = false; } }); g.add(q); return q; });
    this.W.root.add(g); this.W.chunks.push({ x: this.x, z: this.z, d: out[1] }); this.B = this.D = null; return g;
  }
}

/* ---------- okna, vrata ---------- */
const WHITE = "#f4efe4";
/* okno v ravnini z = 0, gleda proti +z; o: w, h, sh = barva polken, fl = rože/smrečje na polici, tr = obroba */
export function windo(b, m, o = {}) {
  const w = o.w ?? 0.95, h = o.h ?? 1.25, k = b.base; b.base = k ? k.clone().multiply(m) : m; const f = o.f || WHITE;
  if (o.tr) { const t = 0.16; for (const e of [-1, 1]) b.box(S.plaster, e * (w / 2 + t / 2 + 0.03), 0, 0.012, t, h + 0.42, 0.05, o.tr); b.box(S.plaster, 0, h / 2 + 0.14, 0.012, w + 0.06, 0.17, 0.05, o.tr); }
  for (const e of [-1, 1]) { b.box(S.paint, e * (w / 2 - 0.035), 0, 0.03, 0.09, h, 0.11, f); b.box(S.paint, 0, e * (h / 2 - 0.035), 0.03, w, 0.09, 0.11, f); }
  { const g = new THREE.PlaneGeometry(w - 0.1, h - 0.1); b.geo(P.win, g, TM(0, 0, 0.018), "#ffffff"); }
  b.box(S.paint, 0, 0, 0.035, 0.06, h - 0.1, 0.05, f); b.box(S.paint, 0, h * 0.13, 0.034, w - 0.1, 0.045, 0.045, f);
  b.box(S.stone, 0, -h / 2 - 0.05, 0.1, w + 0.22, 0.09, 0.24, "#cfc8ba");
  if (o.sh) for (const e of [-1, 1]) { const X = e * (w * 0.75 + 0.05), W = w / 2 - 0.02; b.box(S.paint, X, 0, 0.055, W, h, 0.035, o.sh); for (const y of [-1, 1]) for (let i = 0; i < 6; i++) b.box(S.paint, X, y * h * 0.24 + (i - 2.5) * h * 0.068, 0.078, W - 0.13, 0.045, 0.02, o.sh, 0, -0.5); for (const y of [-1, 0, 1]) b.box(S.paint, X, y * (h / 2 - 0.045), 0.078, W, 0.075, 0.022, o.sh); for (const q of [-1, 1]) b.box(S.paint, X + q * (W / 2 - 0.035), 0, 0.078, 0.06, h, 0.022, o.sh); }
  if (o.fl) { b.box(S.wood, 0, -h / 2 + 0.05, 0.2, w * 0.95, 0.16, 0.18, "#7d5636"); const R = mulb((w * 100 + (o.sd || 1) * 37) | 0); for (let i = 0; i < 20; i++) { const x = (R() - 0.5) * w * 0.9, z = 0.2 + (R() - 0.5) * 0.12, y = -h / 2 + 0.15 + R() * 0.12; rod(b, P.matte, [x, -h / 2 + 0.1, z], [x + (R() - 0.5) * 0.12, y + 0.07, z + (R() - 0.3) * 0.1], 0.014, 0.004, ["#3f6b3a", "#4f7d42", "#2f5a34"][i % 3], 5); if (i % 2) b.sph(P.paint, x, y + 0.04, z + 0.05, 0.028, i % 4 === 1 ? "#d8362f" : "#e86a86", 1, 1, 7); } }
  b.base = k;
}
/* vrata; o: w, h, c = barva, stone = kamnit okvir, two = dvokrilna, half = hlevska */
export function door(b, m, o = {}) {
  const w = o.w ?? 1.05, h = o.h ?? 2.1, k = b.base, c = o.c || "#6d4526"; b.base = k ? k.clone().multiply(m) : m;
  if (o.stone !== false) { for (const e of [-1, 1]) b.box(S.stone, e * (w / 2 + 0.1), h / 2, 0.03, 0.22, h, 0.16, o.fr || "#d2cbbb"); b.box(S.stone, 0, h + 0.11, 0.03, w + 0.44, 0.24, 0.17, o.fr || "#d2cbbb"); b.box(S.stone, 0, h + 0.13, 0.05, 0.2, 0.3, 0.19, "#e0d9ca"); }
  b.box(P.matte, 0, h / 2, 0.005, w, h, 0.03, "#1c140d"); const n = o.two ? 2 : 1;
  for (let q = 0; q < n; q++) { const W = w / n, X = (q - (n - 1) / 2) * W, bs = Math.max(3, Math.round(W / 0.19)); for (let i = 0; i < bs; i++) b.box(S.wood, X - W / 2 + (i + 0.5) * W / bs, h / 2, 0.04 + (i % 2) * 0.006, W / bs - 0.012, h - 0.03, 0.05, c); for (const y of o.half ? [0.3, 0.95, 1.25, h - 0.22] : [0.3, h - 0.3]) { b.box(S.wood, X, y, 0.08, W - 0.08, 0.13, 0.035, c); b.box(P.iron, X - W * 0.12, y, 0.103, W * 0.6, 0.045, 0.012, "#26231f"); } if (o.half) b.box(P.matte, X, 1.1, 0.06, W, 0.022, 0.06, "#120c08"); else beam(b, S.wood, [X - W / 2 + 0.1, 0.36, 0.085], [X + W / 2 - 0.1, h - 0.36, 0.085], 0.03, 0.12, c); }
  if (o.win) { b.box(S.paint, 0, h * 0.74, 0.085, 0.42, 0.42, 0.04, WHITE); b.geo(P.win, new THREE.PlaneGeometry(0.32, 0.32), TM(0, h * 0.74, 0.108), "#ffffff"); }
  b.sph(P.iron, w / n * 0.36 - (n > 1 ? w / 4 : 0), h * 0.47, 0.12, 0.034, "#c9a24a", 1, 1, 10); b.base = k;
}
/* svetilka na steni */
export function wallLamp(b, m) { const k = b.base, x = 0, y = 0, z = 0; b.base = k ? k.clone().multiply(m) : m; beam(b, P.iron, [x, y, z], [x, y + 0.06, z + 0.3], 0.03, 0.03, "#2a2622"); lathe(b, P.iron, [[0.02, 0.1], [0.05, 0.08], [0.16, -0.02], [0.165, -0.035]], TM(x, y - 0.02, z + 0.3), "#33302b", 14); b.sph(P.glow, x, y - 0.06, z + 0.3, 0.05, "#c98a3c", 1, 1, 10); b.base = k; }

/* ---------- streha ---------- */
/* dvokapnica s slemenom vzdolž z; hw = pol širine do kapi, hl = pol dolžine, rise, tc = delež čopa */
export function roof(b, o) {
  const { y, hw, hl, rise, col } = o, tc = o.tc || 0, mat = o.mat || S.tile, n = o.n || Math.max(8, Math.round(Math.hypot(hw, rise) / 0.36)), hd = tc * hw * 0.8, top = y + rise, sg = LITE ? 6 : 12;
  for (const e of [-1, 1]) rows(b, mat, (t) => { const z = hl - Math.max(0, tc - t) / (tc || 1) * hd; return [V(e * hw * t, top - rise * t, -z), V(e * hw * t, top - rise * t, z)]; }, n, sg, col, { sag: o.sag || 0, seed: o.seed });
  if (tc) for (const e of [-1, 1]) rows(b, mat, (t) => { const u = t * tc * 1.04; return [V(-hw * u, top - rise * u, e * (hl - hd + hd * t * 1.05)), V(hw * u, top - rise * u, e * (hl - hd + hd * t * 1.05))]; }, Math.max(3, Math.round(n * tc)), 4, col, { seed: 9 });
  /* sleme iz žlebakov */
  const rl = hl - hd, m = Math.round(rl * 2 / 0.38); for (let i = 0; i < m; i++) { const z = -rl + (i + 0.5) * rl * 2 / m, g = new THREE.CylinderGeometry(0.115, 0.128, rl * 2 / m + 0.05, 9, 1, true, -1.75, 3.5); b.geo(P2(mat), g, TM(0, top - 0.035 - (o.sag || 0) * Math.sin((i + 0.5) / m * Math.PI), z, Math.PI / 2, 0, 0).multiply(TM(0, 0, 0, 0, Math.PI, 0)), o.ridge || col); }
  if (tc) for (const e of [-1, 1]) for (const f of [-1, 1]) rod(b, P2(mat), [0, top, e * rl], [f * hw * tc, top - rise * tc + 0.02, e * hl], 0.13, 0.13, o.ridge || col, 8);
  /* spodnja stran in čelne deske */
  const th = 0.09, sl = Math.atan2(rise, hw), L = Math.hypot(hw, rise), sagd = (g) => { if (!o.sag) return g; const Q = g.attributes.position; for (let i = 0; i < Q.count; i++) Q.setY(i, Q.getY(i) - o.sag * Math.cos(Q.getZ(i) / hl * Math.PI / 2) * 1.02); return g; }; for (const e of [-1, 1]) { const g = sagd(new THREE.BoxGeometry(L, th, hl * 2 - (tc ? hd * 2 : 0.06), 1, 1, o.sag ? 10 : 1)); uvScale(g, 1.6, 6); b.geo(o.under || P.wood, g, TM(e * hw / 2, top - rise / 2 - th * 0.95, 0, 0, 0, -e * sl), o.uc || "#8c7355"); if (tc) { const t1 = 1 - tc, g2 = sagd(new THREE.BoxGeometry(L * t1, th, hl * 2 - 0.06, 1, 1, o.sag ? 10 : 1)); uvScale(g2, 1.6, 6); b.geo(o.under || P.wood, g2, TM(e * hw * (tc + t1 / 2), top - rise * (tc + t1 / 2) - th * 0.95, 0, 0, 0, -e * sl), o.uc || "#8c7355"); }
    for (const f of [-1, 1]) beam(b, S.wood, [e * hw * tc, top - rise * tc - 0.05, f * (hl - 0.02)], [e * hw, y - 0.05, f * (hl - 0.02)], 0.05, 0.2, o.trim || "#5d4128"); }
  /* žleb in odtočna cev */
  if (o.gutter !== false) for (const e of [-1, 1]) { const g = new THREE.CylinderGeometry(0.075, 0.075, hl * 2, 10, 1, true, 0, Math.PI); b.geo(P.leaf2, g, TM(e * (hw + 0.05), y - 0.01, 0, Math.PI / 2, 0, 0).multiply(TM(0, 0, 0, 0, Math.PI / 2, 0)), "#7c5a44"); }
}
const P2 = (m) => (m === S.tile ? S.matte : m);
/* čelo pod slemenom (z = e·pol dolžine) */
function gable(b, mat, hw, y0, rise, z, th, col, tc = 0) { const p = [[-hw, 0], [hw, 0]]; if (tc) p.push([hw * tc, rise * (1 - tc)], [-hw * tc, rise * (1 - tc)]); else p.push([0, rise]); slab(b, mat, p, th, TM(0, y0, z - th / 2), col); }
export function chimney(b, x, y, z, h, col = "#d8d0c0") { b.box(S.plaster, x, y + h / 2, z, 0.62, h, 0.62, col); b.box(S.brick, x, y + h + 0.05, z, 0.76, 0.12, 0.76, "#ffffff"); for (const e of [-1, 1]) for (const f of [-1, 1]) b.box(S.brick, x + e * 0.25, y + h + 0.24, z + f * 0.25, 0.14, 0.28, 0.14, "#ffffff"); b.box(S.tile, x, y + h + 0.42, z, 0.86, 0.08, 0.86, "#b06a4c"); return [x, y + h + 0.5, z]; }

/* kmečka hiša: sleme vzdolž z; vrata na strani +x pri dz. Vrne { chim, door } v krajevnih koordinatah */
export function house(b, o) {
  const { w, d, h, rise } = o, X = w / 2, Z = d / 2, ov = o.ov ?? 0.75, k = rise / (X + ov) * (X + 0.02), wall = o.wall || "#f3ead6", tr = o.tr || "#ffffff", sh = o.sh, tc = o.tc || 0, two = h > 4;
  b.box(S.stone, 0, 0.1, 0, w + 0.16, 1.2, d + 0.16, "#bdb5a6"); b.box(o.wood ? S.plank : S.plaster, 0, 0.6 + h / 2, 0, w, h, d, o.wood ? "#8a6848" : wall);
  const yT = 0.6 + h, yE = yT - (rise * ov) / (X + ov); for (const e of [-1, 1]) gable(b, o.gab ? S.plank : S.plaster, X, yT - 0.03 - (o.sag ?? 0.05) * 0.8, rise - rise * ov / (X + ov), e * (Z - 0.135), 0.24, o.gab || wall, tc);
  if (o.wood) for (const e of [-1, 1]) for (const f of [-1, 1]) b.box(S.wood, e * X, 0.6 + h / 2, f * Z, 0.26, h, 0.26, "#5f4128");
  else if (o.quoin !== false) for (const e of [-1, 1]) for (const f of [-1, 1]) for (let i = 0; i < Math.floor(h / 0.42); i++) { const l = i % 2; b.box(S.plaster, e * (X - (l ? 0.2 : 0.12) + 0.02), 0.84 + i * 0.42, f * (Z - (l ? 0.12 : 0.2) + 0.02), l ? 0.4 : 0.24, 0.37, l ? 0.24 : 0.4, tr); }
  if (o.gab) for (const e of [-1, 1]) b.box(S.wood, 0, yT, e * (Z + 0.03), w + 0.1, 0.2, 0.2, "#5d4128");
  roof(b, { y: yE, hw: X + ov, hl: Z + (o.oz ?? 0.8), rise, col: o.roof || "#a5563a", tc, seed: o.seed, sag: o.sag ?? 0.05, trim: o.trim });
  const W1 = { w: 0.95, h: 1.25, sh, tr: o.wood ? null : tr, fl: o.fl }, fl = two ? [1.95, 0.6 + h - 1.15] : [0.6 + h * 0.52 + 0.1], dz = o.dz ?? 0;
  /* okna: dolgi steni, čeli, podstrešje */
  for (const y of fl) { const n = Math.max(2, Math.round(d / 3.1)); for (let i = 0; i < n; i++) { const z = -Z + (i + 0.5) * d / n; if (!(y === fl[0] && Math.abs(z - dz) < 1.35)) windo(b, TM(X, y, z, 0, Math.PI / 2, 0), { ...W1, sd: i + y }); windo(b, TM(-X, y, z, 0, -Math.PI / 2, 0), { ...W1, sh: null, fl: 0, sd: i }); } for (const e of o.front === 0 ? [-1] : [-1, 1]) for (const x of w > 7 ? [-w * 0.25, w * 0.25] : [-w * 0.22, w * 0.22]) windo(b, TM(x, y, e * Z, 0, e > 0 ? 0 : Math.PI, 0), { ...W1, sd: x }); }
  for (const e of [-1, 1]) { const y = yT + rise * 0.2 + (o.ay || 0); for (const x of [-0.85, 0.85]) windo(b, TM(x, y, e * (Z + 0.005), 0, e > 0 ? 0 : Math.PI, 0), { w: 0.62, h: 0.8, tr: o.gab ? null : tr, sh: null }); }
  /* vrata s kamnito stopnico, nadstreškom in svetilko */
  door(b, TM(X, 0.42, dz, 0, Math.PI / 2, 0), { w: 1.12, h: 2.12, c: o.dc || "#7a4a26", win: 1 }); b.box(S.stone, X + 0.5, 0.18, dz, 1.0, 0.42, 1.9, "#c4bdaf"); b.box(S.stone, X + 1.12, 0.06, dz, 0.42, 0.24, 2.1, "#b9b2a4"); wallLamp(b, TM(X + 0.02, 2.75, dz, 0, Math.PI / 2, 0));
  /* domača številka */ b.box(P.enamel, X + 0.03, 2.1, dz - 0.95, 0.02, 0.24, 0.32, "#c23a2a");
  const chim = chimney(b, -w * 0.12, yE + rise * 0.55, -d * 0.18, rise * 0.45 + 0.75); return { chim, door: [X + 1.7, dz], yE, h: yE + rise };
}

/* hlev s skednjem: zidan spodaj, lesen zgoraj; vrata na −x … riše se tako, da yaw 0 kaže vrata proti +x */
export function barn(b, o) {
  const { w, d } = o, X = w / 2, Z = d / 2, h = 2.7, hu = 2.0, rise = o.rise || 4.2, ov = 0.9, wall = o.wall || "#e4dac4", wood = o.wood || "#9a7650";
  b.box(S.stone, 0, 0.0, 0, w + 0.14, 1.0, d + 0.14, "#b3ab9c"); b.box(o.st ? S.stone : S.plaster, 0, h / 2, 0, w, h, d, wall); b.box(S.wood, 0, h, 0, w + 0.24, 0.24, d + 0.24, "#5f452c");
  b.box(S.plank, 0, h + hu / 2, 0, w - 0.06, hu, d - 0.06, wood); const yT = h + hu, r2 = rise - rise * ov / (X + ov); for (const e of [-1, 1]) gable(b, S.plank, X - 0.03, yT - 0.16, r2, e * (Z - 0.14), 0.18, wood);
  for (const e of [-1, 1]) for (let i = 0; i <= 3; i++) b.box(S.wood, e * (X + 0.01), h + hu / 2, -Z + i * d / 3, 0.18, hu, 0.2, "#6b4d31"); for (const e of [-1, 1]) for (const x of [-X, 0, X]) b.box(S.wood, x * 0.985, h + hu / 2, e * (Z + 0.01), 0.2, hu, 0.16, "#6b4d31");
  roof(b, { y: yT - rise * ov / (X + ov), hw: X + ov, hl: Z + 0.9, rise, col: o.roof || "#8f4d38", sag: 0.2, seed: o.seed || 3, trim: "#5d4128" });
  /* stran k dvorišču (+x): hlevska vrata, okenca, vrata skednja */
  for (const z of o.doors || [-2.2, 3.4]) door(b, TM(X, 0.04, z, 0, Math.PI / 2, 0), { w: 1.25, h: 2.0, c: o.dc || "#7c5230", half: 1 });
  for (const z of o.wins || [-5.2, 0.6, 5.6]) { windo(b, TM(X, 1.75, z, 0, Math.PI / 2, 0), { w: 0.8, h: 0.6, f: "#8a6a48" }); windo(b, TM(-X, 1.75, z, 0, -Math.PI / 2, 0), { w: 0.8, h: 0.6, f: "#8a6a48" }); }
  door(b, TM(X, h + 0.18, o.hz ?? 0.6, 0, Math.PI / 2, 0), { w: 1.9, h: 1.65, two: 1, c: wood, stone: false });
  for (const e of [-1, 1]) { door(b, TM(0, 0.04, e * Z, 0, e > 0 ? 0 : Math.PI, 0), { w: 2.9, h: 2.45, two: 1, c: "#75502f" }); for (const x of [-X * 0.5, X * 0.5]) for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) slab(b, P.matte, [[0, -0.09], [0.07, 0], [0, 0.09], [-0.07, 0]], 0.012, TM(x + (i - 1) * 0.17, h + 0.75 + j * 0.19, e * (Z + 0.005) - 0.006), "#22170e"); }
  /* koruza in čebula pod kapom */
  const R = mulb(77); for (let i = 0; i < 24; i++) { const z = -Z + 0.8 + i * (d - 1.6) / 24; if (Math.abs(z - (o.hz ?? 0.6)) < 1.3) continue; for (let q = 0; q < 4; q++) { const g = new THREE.SphereGeometry(1, 6, 5); b.geo(P.paint, g, TM(X + 0.13 + (q % 2) * 0.05, yT - 0.42 - (q >> 1) * 0.14, z + (q % 2 - 0.5) * 0.09, 0.15, 0, (R() - 0.5) * 0.4, 0.03, 0.1, 0.03), ["#e0a32e", "#d89020", "#ecb848", "#b8602a"][(R() * 4) | 0]); }; } rod(b, P.wood, [X + 0.15, yT - 0.32, -Z + 0.5], [X + 0.15, yT - 0.32, Z - 0.5], 0.022, 0.022, "#7c5e3e", 6);
  return { h: yT + r2 };
}

/* cerkev s čebulasto streho zvonika; pročelje proti +z */
export function church(b) {
  const wall = "#f8f2e2", tr = "#e7c98a"; b.box(S.stone, 0, 0.1, -7, 9.4, 1.4, 16.4, "#bbb3a4"); b.box(S.plaster, 0, 3.9, -7, 9, 6.4, 16, wall); gable(b, S.plaster, 4.5, 7.1, 3.9, 0.85, 0.3, wall); gable(b, S.plaster, 4.5, 7.1, 3.9, -14.85, 0.3, wall);
  { const k = b.base; b.base = (k || TM()).clone().multiply(TM(0, 0, -7)); roof(b, { y: 6.65, hw: 5.05, hl: 8.35, rise: 4.45, col: "#9c4f36", sag: 0.05, seed: 8 }); b.base = k; }
  lathe(b, S.plaster, [[3.4, 0], [3.4, 6.2]], TM(0, 0.6, -15), wall, 24, 7, 2); lathe(b, S.stone, [[3.5, -0.6], [3.5, 1.4]], TM(0, 0, -15), "#bbb3a4", 24, 13, 1); lathe(b, S.tile, [[3.75, 0], [2.6, 1.1], [1.3, 2.4], [0.01, 3.5]], TM(0, 6.75, -15), "#9c4f36", 24, 15, 2.6);
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { const z = -2 - i * 3.6; churchWin(b, TM(e * 4.5, 4.3, z, 0, e * Math.PI / 2, 0), tr); b.box(S.plaster, e * 4.62, 3.2, z - 1.8, 0.5, 5.2, 0.7, wall); }
  /* zvonik */
  const T = 2.05; b.box(S.stone, 0, 0.3, 2.6, 4.5, 1.8, 4.5, "#bbb3a4"); b.box(S.plaster, 0, 8.2, 2.6, T * 2, 15.2, T * 2, wall); for (const y of [6.2, 11, 15.6]) { b.box(S.plaster, 0, y, 2.6, T * 2 + 0.36, 0.24, T * 2 + 0.36, tr); } for (const e of [-1, 1]) for (const f of [-1, 1]) b.box(S.plaster, e * (T - 0.14), 8.3, 2.6 + f * (T - 0.14), 0.4, 14.9, 0.4, tr);
  door(b, TM(0, 0.36, 2.6 + T + 0.23, 0, 0, 0), { w: 1.7, h: 2.9, two: 1, c: "#5d3a20" }); slab(b, S.stone, [[-1.25, 0], [1.25, 0], [0.9, 0.6], [0, 0.95], [-0.9, 0.6]], 0.3, TM(0, 3.45, 2.6 + T), "#d8d0c0"); for (let i = 0; i < 3; i++) b.box(S.stone, 0, 0.26 - i * 0.12, 2.6 + T + 0.6 + i * 0.4, 3.4 + i * 0.5, 0.16, 0.9, "#c4bdaf");
  for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2, m = TM(0, 0, 2.6).multiply(TM(0, 0, 0, 0, a, 0)); churchWin(b, m.clone().multiply(TM(0, 13.2, T)), tr, 1); const c = m.clone().multiply(TM(0, 9.1, T + 0.03)); b.geo(P.enamel, new THREE.CylinderGeometry(0.95, 0.95, 0.08, 36), c.clone().multiply(TM(0, 0, 0, Math.PI / 2, 0, 0)), "#f6f1e2"); b.geo(P.iron, new THREE.TorusGeometry(0.95, 0.06, 8, 40), c.clone().multiply(TM(0, 0, 0.04)), "#b98f3a"); for (let i = 0; i < 12; i++) b.geo(P.matte, new THREE.BoxGeometry(0.06, i % 3 ? 0.13 : 0.24, 0.02), c.clone().multiply(TM(0, 0, 0.05, 0, 0, i * TAU / 12)).multiply(TM(0, 0.76, 0)), "#1f1a16"); }
  lathe(b, S.matte, [[2.95, 0], [2.6, 0.35], [2.15, 0.8], [2.2, 1.3], [2.45, 1.9], [2.35, 2.6], [1.7, 3.3], [0.95, 3.8], [0.62, 4.3], [0.72, 4.8], [0.6, 5.3], [0.25, 5.8], [0.06, 6.6], [0.05, 7]], TM(0, 15.75, 2.6), "#55796a", 28); b.sph(P.iron, 0, 22.9, 2.6, 0.24, "#d8ab42"); b.box(P.iron, 0, 23.7, 2.6, 0.08, 1.4, 0.08, "#d8ab42"); b.box(P.iron, 0, 23.95, 2.6, 0.66, 0.08, 0.08, "#d8ab42");
}
function churchWin(b, m, tr, lou) { const k = b.base; b.base = k ? k.clone().multiply(m) : m; const a = [[-0.42, -1.1], [0.42, -1.1], [0.42, 0.5]]; for (let i = 1; i < 8; i++) a.push([Math.cos(i / 8 * Math.PI) * 0.42, 0.5 + Math.sin(i / 8 * Math.PI) * 0.42]); a.push([-0.42, 0.5]); slab(b, S.plaster, a.map(([x, y]) => [x * 1.45, y * 1.16 + 0.04]), 0.08, TM(0, 0, -0.03), tr); slab(b, lou ? P.matte : P.win, a, 0.03, TM(0, 0, 0.045), lou ? "#2c211a" : "#b8c8d8"); if (lou) for (let i = 0; i < 6; i++) b.box(P.wood, 0, -0.85 + i * 0.25, 0.09, 0.78, 0.03, 0.13, "#6d5238", 0, 0.6); else { b.box(P.iron, 0, -0.1, 0.085, 0.035, 1.9, 0.02, "#3a342e"); for (const y of [-0.6, 0, 0.5]) b.box(P.iron, 0, y, 0.085, 0.84, 0.03, 0.02, "#3a342e"); } b.base = k; }

/* napis na tablo: velike tiskane črke; pic(g, S) nariše sličico levo */
const labels = []; export const disposeLabels = () => { for (const t of labels.splice(0)) t.dispose(); };
export function label(W, m, w, h, text, o = {}) {
  const t = tex(512, (g, z) => { g.clearRect(0, 0, z, z); g.save(); g.scale(1, w / h); const H = z * h / w, L0 = o.pic ? H * 1.02 : 0; if (o.pic) { g.save(); g.translate(H * 0.55, H / 2); g.scale(H / 100, H / 100); o.pic(g); g.restore(); } g.textAlign = "center"; g.textBaseline = "middle"; const F = (f) => (g.font = `900 ${f}px "Arial Rounded MT Bold", "Trebuchet MS", Arial, sans-serif`), ls = text.split("\n"); let f = H * (ls.length > 1 ? 0.4 : 0.62); F(f); const mw = Math.max(...ls.map((l) => g.measureText(l).width)), av = z * 0.94 - L0; if (mw > av) { f *= av / mw; F(f); } g.lineJoin = "round"; g.lineWidth = f * 0.17; g.strokeStyle = o.edge || "#3f2410"; g.fillStyle = o.ink || "#fff6de"; ls.forEach((l, i) => { const x = L0 + (z - L0) / 2 - (o.pic ? z * 0.012 : 0), y = H * 0.53 + (i - (ls.length - 1) / 2) * f * 1.05; if (o.edge !== "") g.strokeText(l, x, y); g.fillText(l, x, y); }); g.restore(); });
  labels.push(t); const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2 })); q.matrixAutoUpdate = false; q.matrix.copy(m); q.matrixWorldNeedsUpdate = true; q.receiveShadow = true; W.root.add(q); return q;
}

/* trgovina: pročelje proti +z */
export function shop(b) {
  house(b, { w: 9.4, d: 8, h: 3.1, rise: 3.7, wall: "#f2d9a6", tr: "#fff8ea", sh: "#2f6d5a", roof: "#a4553c", dz: -20, seed: 4, oz: 0.5, front: 0, ay: 0.62 });
  /* izložba, vrata, markiza */
  b.box(S.paint, -2.15, 1.85, 4.06, 3.3, 2.1, 0.22, "#2f6d5a"); b.geo(P.win, new THREE.PlaneGeometry(1.45, 1.75), TM(-2.95, 1.85, 4.18), "#ffffff"); b.geo(P.win, new THREE.PlaneGeometry(1.45, 1.75), TM(-1.35, 1.85, 4.18), "#ffffff"); door(b, TM(1.6, 0.4, 4.02), { w: 1.3, h: 2.2, c: "#2f6d5a", win: 1, fr: "#fff8ea" }); b.box(S.stone, 1.6, 0.18, 4.6, 2.2, 0.42, 1.1, "#c4bdaf"); b.box(S.stone, 1.6, 0.06, 5.3, 2.5, 0.22, 0.5, "#b9b2a4");
  const n = 14; for (let i = 0; i < n; i++) { const x = -4.4 + (i + 0.5) * 8.8 / n, g = new THREE.BoxGeometry(8.8 / n, 0.03, 1.7); b.geo(S.paint, g, TM(x, 3.42, 4.85, 0.36, 0, 0), i % 2 ? "#c9382e" : "#fbf5e8"); const c = new THREE.CircleGeometry(8.8 / n / 2, 10, Math.PI, Math.PI); b.geo(P.leaf2, c, TM(x, 3.13, 5.66), i % 2 ? "#c9382e" : "#fbf5e8"); } for (const e of [-4.3, 4.3]) rod(b, P.iron, [e, 2.7, 4.1], [e, 3.16, 5.6], 0.02, 0.02, "#3a352e", 6);
}
/* kovačija: odprto pročelje, ognjišče, nakovalo */
export function smithy(b) {
  const w = 7, d = 6, X = 3.5, Z = 3; b.box(S.stone, 0, 1.5, -Z + 0.2, w, 3.2, 0.4, "#b9b0a0"); for (const e of [-1, 1]) b.box(S.stone, e * (X - 0.2), 1.5, 0, 0.4, 3.2, d, "#b9b0a0"); b.box(P.matte, 0, 0.03, 0, w, 0.1, d, "#5d5348"); for (const e of [-1, 0.25]) b.box(S.wood, e * (X - 0.35) + (e > 0 ? 0 : 0.3), 1.55, Z - 0.15, 0.26, 3.1, 0.26, "#5f452c"); b.box(S.wood, 0, 3.1, Z - 0.15, w, 0.3, 0.3, "#5f452c");
  for (const e of [-1, 1]) gable(b, S.plank, X, 3.15, 2.9, e * (Z - 0.15), 0.18, "#80603f"); roof(b, { y: 2.6, hw: X + 0.75, hl: Z + 0.75, rise: 3.45, col: "#7d4a38", sag: 0.12, seed: 12 });
  /* ognjišče z napo */ b.box(P.brick, -1.7, 0.5, -1.9, 1.9, 0.95, 1.4, "#ffffff"); b.box(P.fire, -1.7, 0.99, -1.9, 1.2, 0.08, 0.8, "#6a2410"); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26) * 0.6; b.sph(i % 3 ? P.matte : P.fire, -1.7 + Math.cos(a) * r, 1.05 + (1 - r) * 0.1, -1.9 + Math.sin(a) * r * 0.65, 0.09, i % 3 ? "#241c18" : "#c0441a", 0.8, 1, 7); } lathe(b, P.brick, [[1.05, 0], [0.95, 0.3], [0.4, 1.5], [0.36, 3]], TM(-1.7, 1.95, -2, 0, Math.PI / 4, 0), "#e8e0d4", 4, 4, 2);
  lathe(b, P.wood, [[0.34, 0], [0.31, 0.3], [0.33, 0.62]], TM(0.7, 0.05, -0.2), "#7a5a3a", 14); slab(b, P.iron, [[-0.2, 0], [0.2, 0], [0.1, 0.1], [0.12, 0.17], [0.34, 0.2], [0.34, 0.31], [-0.22, 0.31], [-0.6, 0.27], [-0.25, 0.18], [-0.12, 0.1]], 0.17, TM(0.7, 0.67, -0.28), "#4a4a4e", 0.012);
  for (let i = 0; i < 7; i++) { const x = -0.2 + i * 0.42; rod(b, P.wood, [x, 1.5, -2.76], [x, 2.35, -2.72], 0.018, 0.016, "#8a6a48", 6); if (i % 2) b.box(P.iron, x, 2.4, -2.7, 0.24, 0.09, 0.09, "#4c4c50"); else b.geo(P.iron, new THREE.TorusGeometry(0.09, 0.02, 6, 14, 4.2), TM(x, 2.44, -2.7), "#55555a"); } b.box(P.wood, 1, 2.46, -2.78, 3.2, 0.08, 0.06, "#6d4f33"); for (let i = 0; i < 6; i++) b.geo(P.iron, new THREE.TorusGeometry(0.1, 0.026, 6, 16, 4.6), TM(3.28, 1.4 + (i % 3) * 0.3, -1.4 + (i / 3 | 0) * 0.4, 0, -Math.PI / 2, 0).multiply(TM(0, 0, 0, 0, 0, -0.75)), "#5a5a60");
  return chimney(b, -1.7, 4.2, -2, 2.1);
}
/* kapelica ob poti */
export function chapel(b) {
  b.box(S.stone, 0, 0.12, 0, 2, 0.5, 2, "#bdb5a6"); b.box(S.plaster, 0, 1.6, 0, 1.6, 2.6, 1.6, "#fbf6ea"); for (const e of [-1, 1]) for (const f of [-1, 1]) b.box(S.plaster, e * 0.74, 1.6, f * 0.74, 0.2, 2.6, 0.2, "#e3bf78"); b.box(S.plaster, 0, 2.95, 0, 1.94, 0.16, 1.94, "#e3bf78"); lathe(b, S.tile, [[1.48, 0], [0.9, 0.62], [0.35, 1.3], [0.02, 1.75]], TM(0, 3.02, 0, 0, Math.PI / 4, 0), "#8f4a34", 4, 5, 1.3); b.box(P.iron, 0, 5.05, 0, 0.05, 0.62, 0.05, "#c99b38"); b.box(P.iron, 0, 5.16, 0, 0.32, 0.05, 0.05, "#c99b38");
  const a = [[-0.45, 0], [0.45, 0], [0.45, 0.95]]; for (let i = 1; i < 8; i++) a.push([Math.cos(i / 8 * Math.PI) * 0.45, 0.95 + Math.sin(i / 8 * Math.PI) * 0.45]); a.push([-0.45, 0.95]); slab(b, P.matte, a, 0.02, TM(0, 1.15, 0.8), "#2d4a7a"); for (let i = 0; i < 9; i++) b.sph(P.iron, Math.cos(i * 2.4) * 0.3, 2 + Math.sin(i * 2.4) * 0.3, 0.83, 0.016, "#f0cf70", 1, 1, 6); lathe(b, P.paint, [[0.17, 0], [0.13, 0.2], [0.1, 0.5], [0.12, 0.62], [0.06, 0.72], [0.01, 0.74]], TM(0, 1.17, 0.88), "#5f8fc8", 12); b.sph(P.paint, 0, 1.98, 0.88, 0.075, "#f2c9a6"); for (const x of [-0.3, 0.3]) { lathe(b, P.paint, [[0.05, 0], [0.06, 0.12], [0.05, 0.13]], TM(x, 1.17, 0.9), "#c2322a", 10); b.sph(P.glow, x, 1.33, 0.9, 0.03, "#c9782c", 1.4, 1, 7); }
}
const HAY = S.straw.clone(); HAY.side = THREE.DoubleSide; HAY.onBeforeCompile = S.straw.onBeforeCompile; HAY.customProgramCacheKey = S.straw.customProgramCacheKey; HAY.userData = S.straw.userData;
/* kozolec (stegnjeni): n polj; seno na latah */
export function hayrack(b, n, hay = 1) {
  const D = 2.6, R = mulb(33 + n); for (let i = 0; i <= n; i++) { const x = (i - n / 2) * D; b.box(S.wood, x, 2.3, 0, 0.25, 5, 0.25, "#8d7354"); b.box(S.stone, x, 0.12, 0, 0.5, 0.4, 0.5, "#b0a898"); for (const e of [-1, 1]) beam(b, S.wood, [x, 3.9, e * 0.08], [x, 4.75, e * 0.95], 0.1, 0.12, "#7a6248"); }
  for (let k = 0; k < 8; k++) { const y = 0.7 + k * 0.5; rod(b, S.wood, [-n * D / 2 - 0.3, y, 0.17], [n * D / 2 + 0.3, y, 0.17], 0.045, 0.045, "#a58a66", 7); if (!hay || k < 1 || k > 6) continue; for (let i = 0; i < n; i++) { if ((i + k * 2) % 5 === 4 && k > 4) continue; const x0 = (i - (n - 1) / 2) * D, w = D - 0.32, g = new THREE.PlaneGeometry(w, 0.98, LITE ? 10 : 26, 7), Q = g.attributes.position, cs = ["#cfc096", "#bdae84", "#d8caa2"]; for (let v = 0; v < Q.count; v++) { const X = Q.getX(v), t = 0.5 - Q.getY(v) / 0.98, s = Math.sin(X * 13 + k * 5 + i) * 0.5 + Math.sin(X * 29 + k * 2) * 0.5; Q.setXYZ(v, X, y + 0.05 + 0.05 * Math.cos((t - 0.5) * 5) - Math.abs(t - 0.5) * (0.98 + s * 0.09), 0.17 + (t < 0.5 ? -1 : 1) * (0.075 + 0.05 * Math.sin(Math.abs(t - 0.5) * 6) + s * 0.012) * Math.min(1, Math.abs(t - 0.5) * 7)); } g.computeVertexNormals(); uvScale(g, 2.1, 0.8); b.geo(HAY, g, TM(x0, 0, 0), cs[(R() * 3) | 0]); for (let q = 0; q < (LITE ? 0 : 26); q++) { const X = x0 + (R() - 0.5) * w, e = R() < 0.5 ? -1 : 1; b.geo(P.leaf2, new THREE.PlaneGeometry(0.012, 0.22 + R() * 0.16), TM(X, y - 0.42 - R() * 0.06, 0.17 + e * (0.12 + R() * 0.03), e * 0.12, 0, (R() - 0.5) * 0.5), ["#c9b27a", "#a8925e", "#e0cd98"][q % 3]); } } }
  { const k0 = b.base; b.base = (k0 || TM()).clone().multiply(TM(0, 0, 0, 0, Math.PI / 2, 0)); roof(b, { y: 4.55, hw: 1.35, hl: n * D / 2 + 0.7, rise: 1.05, col: "#8a5a44", seed: 6, gutter: false, sag: 0.06 }); b.base = k0; } b.box(S.wood, 0, 4.72, 0, n * D + 0.8, 0.18, 0.2, "#7a6248"); }

/* ograja iz letvic ali prečk od A do B (svetovne koordinate); trki so tanki odseki */
export function fence(W, b, ax, az, bx, bz, o = {}) {
  const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 2.1)), a = Math.atan2(-(bz - az), bx - ax), R = mulb((ax * 13 + az * 7) | 0), h = o.h || 1.0, c = o.c || ["#a3927a", "#958469", "#b0a088"], Y = (x, z) => W.H(x, z), k = b.base; b.base = null;
  for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(ax, bx, t), z = lerp(az, bz, t); b.box(S.wood, x, Y(x, z) + h * 0.5, z, 0.11, h * 1.16, 0.11, c[1], a); }
  for (let i = 0; i < n; i++) { const p = [lerp(ax, bx, i / n), lerp(az, bz, i / n)], q = [lerp(ax, bx, (i + 1) / n), lerp(az, bz, (i + 1) / n)], y0 = Y(...p), y1 = Y(...q); for (const f of o.rail ? [0.35, 0.68, 0.98] : [0.28, 0.76]) beam(b, S.wood, [p[0], y0 + h * f, p[1]], [q[0], y1 + h * f + (o.rail ? (R() - 0.5) * 0.06 : 0), q[1]], 0.045, 0.09, c[i % 3]); if (!o.rail) { const m = Math.round(L / n / 0.165); for (let j = 0; j < m; j++) { const t = (j + 0.5) / m, x = lerp(p[0], q[0], t), z = lerp(p[1], q[1], t), hh = h * (0.93 + R() * 0.07); slab(b, S.wood, [[-0.045, 0], [0.045, 0], [0.045, hh - 0.07], [0, hh], [-0.045, hh - 0.07]], 0.022, TM(x, lerp(y0, y1, t) + 0.06, z, 0, a, (R() - 0.5) * 0.03).multiply(TM(0, 0, 0.03)), c[(R() * 3) | 0]); } }
    const st = Math.max(1, Math.ceil(Math.min(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])) / 0.5)); for (let j = 0; j < st; j++) { const u = [lerp(p[0], q[0], j / st), lerp(p[1], q[1], j / st)], v = [lerp(p[0], q[0], (j + 1) / st), lerp(p[1], q[1], (j + 1) / st)]; W.solid(Math.min(u[0], v[0]) - 0.07, y0 - 1, Math.min(u[1], v[1]) - 0.07, Math.max(u[0], v[0]) + 0.07, Math.max(y0, y1) + h, Math.max(u[1], v[1]) + 0.07, { see: true, thin: true }); } }
  b.base = k;
}
export { limb, barkM };
