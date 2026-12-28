/* ===========================================================
   KOCKOGRAD — vozila. Oglata, a zaobljena: obris z izrezi za kolesa,
   prava notranjost, vrata, ki se odprejo, luči, ki svetijo.
   car(id, { color, color2 }) → skupina; gibanje: animateCar(m, s, dt)
   =========================================================== */
import { THREE, TAU, lerp, clamp, smooth, damp, Build, make, S, TR, V3, CH, roundPoly, arch, ease, wrap, mixc } from "./m-kit.js";
import { K, lamp, carBones, four, wheel, wheels, side, flare, seat, steer, dash, light, plate, mirror, handle, beam, flame, tail, shock, crate, can } from "./m-deli.js";
const { sin, cos, PI, abs, max, min, sign } = Math;

/* kabina: spodaj širina wb, zgoraj wt; z točke stebričkov spodaj/zgoraj; vrata od zd0 do zd1 */
function cabin(b, o) {
  const { wb, wt, y0, y1, a0, a1, c0, c1, zb, rm = K.p, pm = K.p, pw = 0.075, rh = 0.09, ov = 0.05 } = o, X = (y, s) => s * lerp(wb, wt, (y - y0) / (y1 - y0));
  b.box(rm, 0, y1 + rh / 2, (a1 + c1) / 2, wt * 2 + 0.12, rh, c1 - a1 + ov * 2 + 0.06, { r: 0.04, seg: 3, tx: 0.95, tz: 0.96 });
  b.box(K.blk2, 0, y1 - 0.004, (a1 + c1) / 2, wt * 1.9, 0.02, c1 - a1, { r: 0.006 });
  b.sym((s) => { b.beam(pm, [s * wb, y0 - 0.03, a0], [s * wt, y1 + 0.02, a1], pw, pw * 1.1, { r: 0.02 }); if (zb !== undefined) b.beam(pm, [s * wb, y0 - 0.03, zb], [s * wt, y1 + 0.02, zb], pw * 0.8, pw * 1.3, { r: 0.018 }); b.beam(pm, [s * wb, y0 - 0.03, c0], [s * wt, y1 + 0.02, c1], pw, pw * 1.5, { r: 0.022 }); b.box(pm, s * wt, y1 - 0.01, (a1 + c1) / 2, pw * 0.9, 0.06, c1 - a1, { r: 0.015 }); });
  b.layer("glass", () => {
    const g = K.glass, e = 0.02; b.pane(g, [[-wb + e, y0, a0], [wb - e, y0, a0], [wt - e, y1, a1], [-wt + e, y1, a1]]); if (!o.openBack) b.pane(g, [[-wb + e, y0, c0], [wb - e, y0, c0], [wt - e, y1, c1], [-wt + e, y1, c1]]);
    b.sym((s, k) => { const z1 = zb ?? c0; if (o.doorBone !== false) b.on("door" + k, () => b.pane(g, [[s * wb, y0, a0 + 0.02], [s * wb, y0, z1], [s * wt, y1, zb ?? c1], [s * wt, y1, a1 + 0.02]])); if (zb !== undefined && !o.noQuarter) b.pane(g, [[s * wb, y0, zb], [s * wb, y0, c0], [s * wt, y1, c1], [s * wt, y1, zb]]); });
  });
  /* tesnila in brisalca */
  b.beam(K.blk, [-wb, y0 + 0.005, a0 - 0.012], [wb, y0 + 0.005, a0 - 0.012], 0.03, 0.04, {}); for (const x of [-0.1, 0.5]) { const t = 0.42, p = (u, v) => [u, lerp(y0, y1, v), lerp(a0, a1, v) - 0.022]; b.beam(K.blk, p(x * wb * 1.2, 0.02), p(x * wb * 1.2 - 0.36, t * 0.42), 0.014, 0.014, {}); }
}
/* vrata: obris [z, y], zunanja stran na x */
function door(b, k, s, P, x, th, m, o = {}) { b.on("door" + k, () => { b.ext(m, roundPoly(P, 4), s * (x - th), s * x, 0.02, { seg: 3 }); const z0 = min(...P.map((p) => p[0])), z1 = max(...P.map((p) => p[0])), y0 = min(...P.map((p) => p[1])), y1 = max(...P.map((p) => p[1])); b.box(o.in || K.seat, s * (x - th - 0.01), (y0 + y1) / 2 - 0.02, (z0 + z1) / 2, 0.03, (y1 - y0) * 0.62, (z1 - z0) * 0.8, { r: 0.012 }); b.box(K.chr, s * (x - th - 0.04), y1 - 0.18, (z0 + z1) / 2 + 0.1, 0.025, 0.025, 0.12, { r: 0.008 }); if (!o.noH) handle(b, s * x, y1 - (o.hy ?? 0.14), z1 - 0.17, o.hc); }); }
/* spodnji del: pod, podvozje, motor med kolesi */
function floor(b, W, y, z0, z1, w, o = {}) { b.box(K.blk, 0, y, (z0 + z1) / 2, w * 2, 0.07, z1 - z0, { r: 0.02 }); b.box(K.dark, 0, y - 0.03, (W[0].z + W[2].z) / 2, w * 1.15, 0.2, W[2].z - W[0].z + 0.5, { r: 0.04 }); for (const i of o.nowell ? [] : [0, 2]) b.box(K.dark, 0, (W[i].y ?? W[i].r) * 1.38, W[i].z, (abs(W[i].x) - W[i].w / 2 - 0.03) * 2, W[i].r * 1.15, W[i].r * 2.1, { r: 0.05 }); for (const i of [0, 2]) b.beam(K.dst, [W[i].x, W[i].y ?? W[i].r, W[i].z], [W[i + 1].x, W[i + 1].y ?? W[i + 1].r, W[i].z], o.ax || 0.07, o.ax || 0.07, { r: 0.02 }); }
const pedals = (b, x, y, z) => { for (const e of [-0.08, 0.08]) b.box(K.stl, x + e, y, z, 0.07, 0.1, 0.02, { rx: -0.6, r: 0.006 }); };
const num = (b, s, x, y, z, txt, R = 0.19, bg = K.wht, fg = S("lak", "#1b1d22")) => b.at(TR(x, y, z, 0, s > 0 ? PI / 2 : -PI / 2), () => { b.rev(bg, [[0, R], [0.008, R - 0.006], [0.008, 0]], 28, { ax: "z" }); b.text(fg, txt, TR(0, 0, 0.007), R * 1.15); });

/* ===========================================================
   VOZILA
   =========================================================== */
const DEF = {
  /* 1. KOCKAR: okrogel mestni avtek z leseno prtljago na strehi */
  avto: {
    n: ["KOCKAR", "BLOCKY"], ic: "🚗", c: "#ff5a36", c2: "#fff3df", W: four(0.79, -1.2, 1.2, 0.36, 0.25), len: 3.9, w: 1.95, h: 1.8, seat: [-0.38, 0.53, 0.2], seat2: [0.38, 0.53, 0.2], ex: [[0.5, 0.3, 1.96]], head: [0.62, 0.72, -1.93],
    bones: { steer: ["body", -0.38, 0.98, -0.28], doorR: ["body", 0.84, 0.7, -0.58], doorL: ["body", -0.84, 0.7, -0.58] },
    build(b, W) {
      const X = 0.85, F = side([[-0.6, 0.3], ...arch(-1.2, 0.36, 0.44, 0.3), [-1.76, 0.3, 0.05], [-1.9, 0.4, 0.08], [-1.9, 0.84, 0.13], [-1.74, 0.99, 0.2], [-0.74, 1.06, 0.06], [-0.6, 1.06]]), R = side([[0.6, 0.3], [0.6, 1.06], [1.72, 1.08, 0.14], [1.86, 0.92, 0.16], [1.86, 0.4, 0.1], [1.74, 0.3, 0.06], ...arch(1.2, 0.36, 0.44, 0.3).reverse()]);
      b.ext(K.p, F, -X, X, 0.075, { seg: 4 }); b.ext(K.p, R, -X, X, 0.075, { seg: 4 }); floor(b, W, 0.34, -0.7, 0.7, 0.8);
      b.sym((s, k) => {
        flare(b, K.p, -1.2, 0.36, 0.44, 0.075, s * 0.8, s * 0.93, 0.3, 0.03); flare(b, K.p, 1.2, 0.36, 0.44, 0.075, s * 0.8, s * 0.93, 0.3, 0.03);
        b.box(K.p2, s * 0.83, 0.33, 0, 0.12, 0.12, 1.4, { r: 0.03, seg: 2 }); 
        door(b, k, s, [[-0.585, 0.4, 0.04], [-0.585, 1.05, 0.02], [0.585, 1.05, 0.02], [0.585, 0.4, 0.04]], X + 0.006, 0.09, K.p, { hy: 0.17 });
        b.on("door" + k, () => { b.box(K.p2, s * (X + 0.008), 0.62, 0, 0.014, 0.1, 1.13, { r: 0.005 }); mirror(b, s, s * 0.86, 1.12, -0.5, K.p2); });
        
        light(b, s * 0.6, 0.73, -1.9, 0.27, 0.25, -1, "#fff6dc", "head", { pat: 1 }); light(b, s * 0.6, 0.535, -1.905, 0.2, 0.05, -1, "#ffa32e", s > 0 ? "right" : "left", { fr: 0 });
        light(b, s * 0.68, 0.78, 1.862, 0.17, 0.2, 1, "#ff2e22", "tail", { k: 1.1 }); light(b, s * 0.68, 0.79, 1.875, 0.09, 0.09, 1, "#ff4a36", "brake", { fr: 0, k: 4 }); light(b, s * 0.68, 0.61, 1.862, 0.17, 0.06, 1, "#ffa32e", s > 0 ? "right" : "left", { fr: K.chr });
        beam(b, s * 0.6, 0.73, -1.95);
        /* strešni nosilec */
        b.beam(K.chr, [s * 0.58, 1.9, -0.12], [s * 0.58, 1.9, 1.34], 0.035, 0.035); for (const z of [0, 0.6, 1.2]) b.box(K.chr, s * 0.58, 1.85, z, 0.035, 0.1, 0.05, { r: 0.01 });
      });
      /* maska: temno okno s kromiranimi kockicami */
      b.box(K.chr, 0, 0.66, -1.895, 0.82, 0.36, 0.05, { r: 0.05, seg: 2 }); b.box(K.dark, 0, 0.66, -1.91, 0.75, 0.29, 0.04, { r: 0.03 }); for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) b.box(K.chr, (i - 2.5) * 0.118, 0.72 - j * 0.12, -1.93, 0.08, 0.08, 0.03, { r: 0.012 }); b.box(K.p2, 0, 0.66, -1.952, 0.13, 0.13, 0.03, { r: 0.02, rz: PI / 4 }); b.box(K.red, 0, 0.66, -1.966, 0.07, 0.07, 0.02, { r: 0.01, rz: PI / 4 });
      for (const d of [-1, 1]) { const z = d * (d < 0 ? 1.95 : 1.92); b.box(K.chr, 0, 0.4, z, 1.78, 0.13, 0.11, { r: 0.045, seg: 3 }); for (const e of [-1, 1]) { b.box(K.chr, e * 0.86, 0.4, z - d * 0.15, 0.1, 0.13, 0.36, { r: 0.04, seg: 2 }); b.box(K.blk, e * 0.36, 0.41, z + d * 0.05, 0.09, 0.17, 0.06, { r: 0.02 }); } }
      plate(b, -2.02, 0.4, -1); plate(b, 1.873, 0.6, 1); b.box(K.chr, 0, 0.73, 1.87, 0.5, 0.03, 0.03, { r: 0.01 }); b.box(K.p2, 0, 1.026, -1.2, 0.4, 0.03, 0.88, { r: 0.008, rx: -0.07 }); 
      b.box(K.chr, 0, 0.93, 1.85, 0.16, 0.035, 0.05, { r: 0.012 }); tail(b, 0.5, 0.29, 1.95);
      cabin(b, { wb: 0.79, wt: 0.69, y0: 1.07, y1: 1.7, a0: -0.62, a1: -0.3, zb: 0.6, c0: 1.66, c1: 1.42, rm: K.p2, pm: K.p2 });
      /* strešna prtljaga */
      for (const z of [0, 0.3, 0.6, 0.9, 1.2]) b.box(K.wood, 0, 1.885, z, 1.14, 0.03, 0.11, { r: 0.008 }); crate(b, -0.2, 2.06, 0.9, 0.5, 0.32, 0.46, 0.08); b.box(S("leather", "#8d4a2c"), 0.2, 2.01, 0.35, 0.62, 0.22, 0.4, { r: 0.04, seg: 2, ry: -0.06 }); for (const e of [-0.16, 0.16]) b.box(S("leather", "#e0b060"), 0.2 + e, 2.01, 0.35, 0.05, 0.232, 0.412, { r: 0.03, ry: -0.06 }); b.at(TR(0.36, 1.99, 0.92, 0, PI / 2), () => b.rev(S("cloth", "#3f8fd0"), [[-0.22, 0], [-0.22, 0.08], [-0.2, 0.095], [0.2, 0.095], [0.22, 0.08], [0.22, 0]], 16)); for (const e of [-0.12, 0.12]) b.at(TR(0.36, 1.99, 0.92 + e, 0, PI / 2), () => b.rev(K.yel, [[-0.02, 0.09], [-0.02, 0.1], [0.02, 0.1], [0.02, 0.09]], 16));
      seat(b, -0.38, 0.5, 0.2); seat(b, 0.38, 0.5, 0.2); dash(b, 0.88, -0.6, 1.56, -0.38, K.blk2, K.p2); pedals(b, -0.38, 0.45, -0.62); this.ax = steer(b, -0.38, 0.98, -0.28, 0.95, 0.16, K.blk, K.p);
      b.box(K.blk2, 0, 0.5, 0.1, 0.16, 0.2, 0.7, { r: 0.03 }); b.beam(K.chr, [0, 0.58, -0.05], [0, 0.72, -0.09], 0.02, 0.02); b.ball(K.p, 0, 0.74, -0.095, 0.035); b.box(K.p2, 0, 1.46, -0.42, 0.2, 0.06, 0.03, { r: 0.015 }); b.box(K.blk, 0, 1.09, 1.1, 1.36, 0.04, 0.9, { r: 0.015 });
      wheels(b, W, "road", "cap", { band: K.wht, c2: K.p2 });
    },
  },
  /* 2. TERENEC: visok, oglat, z rezervnim kolesom, dihalko in lučmi na strehi */
  terenec: {
    n: ["TERENEC", "TRAILBLOCK"], ic: "🚙", c: "#3f9a4c", c2: "#f3ead6", W: four(0.8, -1.22, 1.22, 0.47, 0.34), len: 4.1, w: 2.1, h: 2.2, seat: [-0.4, 0.86, 0.2], seat2: [0.4, 0.86, 0.2], ex: [[-0.92, 0.52, 1.2]], head: [0.62, 1.05, -1.9],
    bones: { steer: ["body", -0.4, 1.3, -0.3], doorR: ["body", 0.84, 1, -0.58], doorL: ["body", -0.84, 1, -0.58], w4: ["body", 0.1, 1.12, 2.02] },
    build(b, W) {
      const X = 0.84, F = side([[-0.6, 0.58], [-0.68, 0.58], ...arch(-1.22, 0.52, 0.58, 0.62), [-1.78, 0.66, 0.04], [-1.86, 0.76, 0.06], [-1.86, 1.24, 0.07], [-0.62, 1.32, 0.03], [-0.6, 1.32]]), R = side([[0.6, 0.58], [0.6, 1.32], [1.86, 1.32, 0.04], [1.86, 0.66, 0.06], [1.8, 0.62], ...arch(1.22, 0.52, 0.58, 0.62).reverse(), [0.68, 0.58]]);
      b.ext(K.p, F, -X, X, 0.05, { seg: 3 }); b.ext(K.p, R, -X, X, 0.05, { seg: 3 }); floor(b, W, 0.6, -0.7, 0.7, 0.8, { ax: 0.1 });
      b.box(K.p, 0, 1.33, -1.28, 1.16, 0.07, 1.0, { r: 0.03, seg: 2, rx: -0.064, bx: 0.9 }); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) b.box(K.dark, e * 0.32, 1.366 - i * 0.0055 + 0.0085, -1.0 - i * 0.085, 0.3, 0.02, 0.04, { r: 0.005 });
      for (const e of [-1, 1]) for (const z of [0, 2]) b.box(K.stl, e * W[z].x * 0.66, 0.47, W[z].z, 0.2, 0.2, 0.22, { r: 0.05 }); b.box(K.dst, 0, 0.47, -1.22, 0.24, 0.24, 0.24, { r: 0.06 }); b.box(K.dst, 0, 0.47, 1.22, 0.24, 0.24, 0.24, { r: 0.06 });
      b.sym((s, k) => {
        for (const z of [-1.22, 1.22]) { flare(b, K.blk, z, 0.52, 0.56, 0.1, s * 0.78, s * 1.03, 0.6, 0.03); for (const a of [0.6, 1.2, PI / 2, 1.95, 2.55]) b.box(K.stl, s * 1.035, 0.52 + sin(a) * 0.61, z + cos(a) * 0.61, 0.012, 0.03, 0.03, { r: 0.004 }); }
        door(b, k, s, [[-0.585, 0.68, 0.05], [-0.585, 1.31, 0.02], [0.585, 1.31, 0.02], [0.585, 0.68, 0.05]], X + 0.012, 0.1, K.p, { hy: 0.15, hc: K.blk }); b.on("door" + k, () => { b.box(K.blk, s * (X + 0.016), 0.84, 0, 0.02, 0.08, 1.12, { r: 0.008 }); mirror(b, s, s * 0.86, 1.42, -0.5, K.blk); for (const y of [0.8, 1.2]) b.box(K.blk, s * (X + 0.015), y, -0.56, 0.04, 0.07, 0.06, { r: 0.01 }); });
        b.beam(K.blk, [s * 0.94, 0.5, -0.62], [s * 0.94, 0.5, 0.62], 0.12, 0.09, { r: 0.03 }); for (const z of [-0.45, 0.45]) b.beam(K.blk, [s * 0.7, 0.58, z], [s * 0.94, 0.5, z], 0.05, 0.05); for (let i = 0; i < 5; i++) b.box(K.stl, s * 0.94, 0.55, -0.4 + i * 0.2, 0.09, 0.012, 0.09, { r: 0.004 });
        light(b, s * 0.62, 1.05, -1.862, 0.25, 0.25, -1, "#fff6dc", "head", { fr: K.blk, pat: 1 }); light(b, s * 0.62, 0.86, -1.868, 0.22, 0.05, -1, "#ffa32e", s > 0 ? "right" : "left", { fr: 0 }); beam(b, s * 0.62, 1.05, -1.92);
        light(b, s * 0.72, 1.12, 1.866, 0.13, 0.16, 1, "#ff2e22", "tail", { fr: K.blk, k: 1.1 }); light(b, s * 0.72, 0.95, 1.866, 0.13, 0.1, 1, "#ff4a36", "brake", { fr: K.blk, k: 3.5 }); light(b, s * 0.72, 0.81, 1.866, 0.13, 0.08, 1, "#ffa32e", s > 0 ? "right" : "left", { fr: K.blk });
        b.tube(K.red, [[s * 0.5, 0.62, -1.96], [s * 0.5, 0.6, -2.08], [s * 0.5, 0.7, -2.1], [s * 0.5, 0.72, -1.98]], 0.022, { n: 12, seg: 6 });
        b.beam(K.blk, [s * 0.7, 2.13, -0.36], [s * 0.7, 2.13, 1.68], 0.045, 0.045); b.beam(K.blk, [s * 0.7, 2.24, -0.36], [s * 0.7, 2.24, 1.68], 0.035, 0.035); for (const z of [-0.36, 0.32, 1, 1.68]) b.box(K.blk, s * 0.7, 2.15, z, 0.035, 0.18, 0.035, { r: 0.008 });
        b.box(K.p2, s * (X + 0.002), 1.16, 1.24, 0.014, 0.09, 1.16, { r: 0.004 });
      });
      /* maska: 2 × 5 oken, napis, odbijač z vitlom */
      b.box(K.blk, 0, 1.03, -1.866, 0.86, 0.34, 0.05, { r: 0.03 }); for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { b.box(K.p2, (i - 2) * 0.158, 1.1 - j * 0.14, -1.885, 0.135, 0.115, 0.04, { r: 0.014 }); b.box(K.dark, (i - 2) * 0.158, 1.1 - j * 0.14, -1.898, 0.1, 0.08, 0.024, { r: 0.006 }); }
      b.box(K.blk, 0, 0.72, -1.97, 1.86, 0.18, 0.2, { r: 0.04, seg: 2, bx: 0.88 }); b.at(TR(0, 0.86, -1.98), () => { b.rev(K.stl, [[-0.18, 0], [-0.18, 0.075], [-0.15, 0.075], [-0.15, 0.05], [0.15, 0.05], [0.15, 0.075], [0.18, 0.075], [0.18, 0]], 16); for (let i = 0; i < 9; i++) b.rev(K.dst, [[-0.145 + i * 0.032, 0.05], [-0.13 + i * 0.032, 0.064], [-0.115 + i * 0.032, 0.05]], 14); }); plate(b, -2.075, 0.72, -1);
      b.tube(K.blk, [[-0.5, 0.78, -2.02], [-0.46, 1.16, -2.03], [-0.36, 1.24, -2.03], [0.36, 1.24, -2.03], [0.46, 1.16, -2.03], [0.5, 0.78, -2.02]], 0.028, { n: 30, seg: 8, ten: 0.3 });
      b.box(K.blk, 0, 0.7, 1.95, 1.86, 0.16, 0.18, { r: 0.04, seg: 2 }); plate(b, 2.045, 0.7, 1);
      /* dihalka */
      b.tube(K.blk, [[0.9, 1.2, -0.95], [0.93, 1.34, -0.8], [0.88, 1.5, -0.62], [0.8, 2.0, -0.38], [0.8, 2.16, -0.38]], 0.045, { n: 20, seg: 8 }); b.box(K.blk, 0.8, 2.2, -0.4, 0.13, 0.13, 0.14, { r: 0.03, seg: 2 }); b.box(K.dark, 0.8, 2.2, -0.475, 0.09, 0.09, 0.01, { r: 0.002 });
      cabin(b, { wb: 0.79, wt: 0.74, y0: 1.33, y1: 2.0, a0: -0.62, a1: -0.44, zb: 0.6, c0: 1.8, c1: 1.74, rm: K.p2, pm: K.p, pw: 0.085 });
      /* prtljažnik */
      for (let i = 0; i < 7; i++) b.beam(K.blk, [-0.7, 2.13, -0.36 + i * 0.34], [0.7, 2.13, -0.36 + i * 0.34], 0.03, 0.03); b.beam(K.blk, [-0.7, 2.24, -0.36], [0.7, 2.24, -0.36], 0.035, 0.035); b.beam(K.blk, [-0.7, 2.24, 1.68], [0.7, 2.24, 1.68], 0.035, 0.035); for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.36; light(b, x, 2.27, -0.42, 0.2, 0.17, -1, "#fff2c8", "head", { fr: K.blk, pat: 1, k: 2.6 }); }
      crate(b, -0.3, 2.32, 1.2, 0.56, 0.34, 0.6); can(b, 0.55, 2.33, 1.3); can(b, 0.4, 2.33, 1.3, K.yel); b.at(TR(0.2, 2.25, 0.45), () => b.rev(S("cloth", "#d9753a"), [[-0.44, 0], [-0.44, 0.1], [-0.42, 0.115], [0.42, 0.115], [0.44, 0.1], [0.44, 0]], 18)); for (const e of [-0.24, 0.24]) b.at(TR(0.2 + e, 2.25, 0.45), () => b.rev(K.blk, [[-0.02, 0.1], [-0.02, 0.122], [0.02, 0.122], [0.02, 0.1]], 18));
      b.at(TR(-0.42, 2.17, 0.45, 0, 0.0), () => { b.beam(K.wood, [-0.22, 0, -0.62], [-0.22, 0, 0.5], 0.035, 0.035); b.box(K.stl, -0.22, 0, 0.62, 0.2, 0.03, 0.26, { r: 0.01, tz: 0.9 }); });
      seat(b, -0.4, 0.83, 0.2, 0.52, S("leather", "#4a4f55"), K.yel); seat(b, 0.4, 0.83, 0.2, 0.52, S("leather", "#4a4f55"), K.yel); dash(b, 1.18, -0.58, 1.54, -0.4, K.blk2, K.p); pedals(b, -0.4, 0.75, -0.62); this.ax = steer(b, -0.4, 1.3, -0.3, 0.85, 0.17); b.box(K.blk2, 0, 0.76, 0.1, 0.18, 0.22, 0.7, { r: 0.03 }); b.box(K.blk, 0, 1.33, 1.2, 1.44, 0.04, 1.1, { r: 0.015 });
      wheels(b, W, "off", "bead", { c: K.wht, lip: K.blk2 });
      b.at(TR(0.1, 1.12, 2.02, 0, -PI / 2), () => { const o = b.M; b.M = o.clone().multiply(TR(0, 0, 0)); wheel(b, 4, { x: 1e-6, y: 0, z: 0, r: 0.42, w: 0.27 }, "off", "bead", { c: K.wht, lip: K.blk2 }); b.M = o; }); b.box(K.blk, 0.1, 1.1, 1.89, 0.3, 0.3, 0.08, { r: 0.02 });
      b.tube(K.stl, [[-0.6, 0.56, 0.6], [-0.86, 0.52, 0.66], [-0.92, 0.52, 0.72]], 0.04, { n: 8 });
    },
  },
  /* 3. VELIKAN: pošastni poltovornjak na ogromnih kolesih, plameni po bokih */
  velikan: {
    n: ["VELIKAN", "BIG STOMPER"], ic: "🛻", c: "#6a3fd0", c2: "#ff9a1e", W: four(1.0, -1.32, 1.32, 0.78, 0.56), len: 4.6, w: 2.6, h: 2.95, seat: [-0.38, 1.6, 0.1], seat2: [0.38, 1.6, 0.1], ex: [[-0.72, 2.75, 0.75], [0.72, 2.75, 0.75]], exUp: 1, head: [0.6, 1.72, -1.95],
    bones: { steer: ["body", -0.38, 2.04, -0.4], doorR: ["body", 0.82, 1.7, -0.66], doorL: ["body", -0.82, 1.7, -0.66] }, py: 1.2,
    build(b, W) {
      const X = 0.84, F = side([[-0.68, 1.34], [-0.72, 1.34], ...arch(-1.34, 1.1, 0.62, 1.36), [-1.94, 1.4, 0.05], [-2.0, 1.5, 0.07], [-2.0, 1.86, 0.1], [-1.86, 1.97, 0.12], [-0.72, 2.06, 0.04], [-0.68, 2.06]]), R = side([[0.5, 1.34], [0.5, 2.04], [2.02, 2.04, 0.05], [2.02, 1.4, 0.08], [1.96, 1.36], ...arch(1.34, 1.1, 0.62, 1.36).reverse()]);
      b.ext(K.p, F, -X, X, 0.06, { seg: 4 }); floor(b, W, 1.38, -0.75, 0.6, 0.78, { ax: 0.15, nowell: 1 }); for (const z of [-1.34, 1.34]) b.box(K.dark, 0, 1.52, z, 1.36, 0.42, 1.2, { r: 0.03 });
      /* keson: bočni steni, pod, zadnja stranica */
      b.sym((s) => b.ext(K.p, R, s * 0.7, s * X, 0.045, { seg: 3 })); b.box(K.p, 0, 1.7, 0.56, 1.5, 0.68, 0.1, { r: 0.03 }); b.box(K.blk, 0, 1.72, 1.28, 1.42, 0.06, 1.46, { r: 0.01 }); b.box(K.p, 0, 1.73, 1.99, 1.44, 0.6, 0.1, { r: 0.03 }); b.box(K.dark, 0, 1.52, 1.28, 1.42, 0.36, 1.3, { r: 0.02 }); b.text(K.wht, "BUM", TR(0, 1.78, 2.042), 0.28);
      b.box(K.p, 0, 2.06, -1.36, 0.9, 0.1, 0.9, { r: 0.035, seg: 2, rx: -0.07, bx: 0.86 }); b.box(K.chr, 0, 2.17, -1.32, 0.42, 0.2, 0.46, { r: 0.03, tx: 0.86, tz: 0.8 }); b.box(K.dark, 0, 2.2, -1.53, 0.34, 0.1, 0.04, { r: 0.01, rx: 0.2 }); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) b.at(TR(e * 0.26, 2.1, -1.5 + i * 0.12, 0, 0, e * -0.7), () => tail(b, 0, 0.0, 0.0, 0.03, 0.01));
      /* plameni iz pik na bokih */
      const f = ["............yy..............", "...y.......yooy......y......", "..yoy..y..yoorooy...yoy...y.", "yyoroyyoyyoorrrooyyyoroyyyoy", "oorrrooroorrrrrrroooorrooorr", "rrrrrrrrrrrrrrrrrrrrrrrrrrrr"], d = { y: K.yel, o: K.p2, r: S("lak", "#ff5a1e") };
      b.sym((s, k) => {
        b.pix(["....y.......", "...yoy..y...", ".y.yoroyoy.y", "yoyoorrorooy", "oorrrrrrrroo"].map((r) => (s > 0 ? r : r)), d, TR(s * (X + 0.001), 1.83, -1.72 + 0.4, 0, s * PI / 2), 0.058);
        door(b, k, s, [[-0.665, 1.42, 0.05], [-0.665, 2.05, 0.02], [0.485, 2.05, 0.02], [0.485, 1.42, 0.05]], X + 0.01, 0.1, K.p, { hy: 0.13 }); b.on("door" + k, () => { b.pix(f.slice(0, 6).map((r) => r.slice(0, 19)), d, TR(s * (X + 0.011), 1.62, -0.09, 0, s * PI / 2), 0.058); mirror(b, s, s * 0.85, 2.16, -0.56, K.chr); });
        b.pix(f.map((r) => r.slice(4, 27)), d, TR(s * (X + 0.001), 1.86, 1.27, 0, s * PI / 2), 0.055, 0.004);
        for (const z of [-1.34, 1.34]) flare(b, K.blk, z, 1.1, 0.62, 0.075, s * 0.8, s * 1.0, 1.36, 0.025);
        light(b, s * 0.6, 1.72, -2.0, 0.28, 0.2, -1, "#fff6dc", "head", { pat: 1 }); light(b, s * 0.6, 1.55, -2.0, 0.24, 0.05, -1, "#ffa32e", s > 0 ? "right" : "left", { fr: 0 }); beam(b, s * 0.6, 1.72, -2.06, 0.18, 9); light(b, s * 0.76, 1.83, 2.028, 0.1, 0.26, 1, "#ff2e22", "tail", { k: 1.1 }); light(b, s * 0.76, 1.6, 2.028, 0.1, 0.12, 1, "#ff4a36", "brake", { k: 3.5 }); light(b, s * 0.55, 1.5, 2.045, 0.2, 0.06, 1, "#ffa32e", s > 0 ? "right" : "left", { fr: 0 });
        /* okvir, amortizerji, izpuha */
        b.beam(K.p2, [s * 0.42, 1.2, -1.85], [s * 0.42, 1.2, 1.85], 0.1, 0.14, { r: 0.02 }); for (const z of [-1.32, 1.32]) { for (const e of [-0.16, 0.16]) shock(b, [s * 0.62, 0.84, z + e], [s * 0.5, 1.4, z + e * 1.6], 0.06, K.yel); b.beam(K.stl, [s * 0.5, 0.78, z], [s * 0.42, 1.14, z - Math.sign(z) * 0.95], 0.06, 0.06); }
        b.tube(K.chr, [[s * 0.72, 1.98, 0.75], [s * 0.72, 2.3, 0.75], [s * 0.72, 2.72, 0.76]], 0.055, { n: 8, seg: 12 }); b.tube(K.dark, [[s * 0.72, 2.715, 0.76], [s * 0.72, 2.728, 0.76]], 0.045, { n: 2, seg: 12 }); b.rev(K.stl, [[2.15, 0.055], [2.15, 0.075], [2.5, 0.075], [2.5, 0.055]].map((p) => p), 12, { ax: "y" , a0: 0 }); b.at(TR(s * 0.72, 0, 0.75), () => { b.rev(K.stl, [[2.15, 0.06], [2.17, 0.08], [2.5, 0.08], [2.52, 0.06]], 14, { ax: "y" }); }); flame(b, s * 0.72, 2.74, 0.76, 0.06, 0.7, -PI / 2);
        b.tube(K.blk, [[s * 0.6, 2.0, 0.95], [s * 0.6, 2.78, 0.95], [s * 0.55, 2.86, 0.95], [0, 2.87, 0.95]], 0.04, { n: 20, seg: 8, ten: 0.25 }); b.beam(K.blk, [s * 0.6, 2.74, 0.95], [s * 0.6, 2.04, 1.8], 0.06, 0.06);
        light(b, s * 0.17, 2.97, 0.93, 0.2, 0.17, -1, "#fff2c8", "head", { fr: K.blk, pat: 1, k: 2.6 }); light(b, s * 0.45, 2.97, 0.93, 0.2, 0.17, -1, "#fff2c8", "head", { fr: K.blk, pat: 1, k: 2.6 });
      });
      for (const z of [-1.32, 1.32]) b.box(K.stl, 0, 0.78, z, 0.34, 0.34, 0.34, { r: 0.08, seg: 2 });
      b.box(K.chr, 0, 1.72, -1.995, 0.84, 0.3, 0.05, { r: 0.04 }); b.box(K.dark, 0, 1.72, -2.01, 0.77, 0.23, 0.04, { r: 0.02 }); for (let i = 0; i < 7; i++) b.box(K.chr, (i - 3) * 0.105, 1.76, -2.03, 0.075, 0.13, 0.03, { r: 0.008, tx: 1, tz: 1 }); for (let i = 0; i < 6; i++) b.box(K.chr, (i - 2.5) * 0.105, 1.64, -2.03, 0.075, 0.07, 0.03, { r: 0.008 });
      b.box(K.chr, 0, 1.38, -2.08, 1.7, 0.17, 0.16, { r: 0.05, seg: 2, bx: 0.9 }); b.box(K.chr, 0, 1.38, 2.1, 1.7, 0.15, 0.14, { r: 0.05, seg: 2 }); plate(b, -2.17, 1.38, -1, "BUM 1"); plate(b, 2.18, 1.38, 1, "BUM 1");
      cabin(b, { wb: 0.78, wt: 0.68, y0: 2.06, y1: 2.7, a0: -0.7, a1: -0.36, c0: 0.52, c1: 0.42, rm: K.p, pm: K.p }); 
      seat(b, -0.38, 1.57, 0.1, 0.52, S("leather", "#2f3138"), K.p2); seat(b, 0.38, 1.57, 0.1, 0.52, S("leather", "#2f3138"), K.p2); dash(b, 1.92, -0.66, 1.5, -0.38, K.blk2, K.p2); pedals(b, -0.38, 1.5, -0.68); this.ax = steer(b, -0.38, 2.04, -0.4, 0.95, 0.17, K.blk, K.p2);
      wheels(b, W, "big", "bead", { c: K.p2, lip: K.chr, hub: K.chr });
    },
  },
};

/* ===========================================================
   TOVARNA IN GIBANJE
   =========================================================== */
export { DEF, cabin, door, floor, pedals, num };
export function car(id = "avto", o = {}) {
  const D = DEF[id] || DEF.avto, W = D.W, m = make("car:" + id, () => { const b = new Build(carBones(W, D.bones || {}, D.py ?? 0.45)); b.bone = "body"; D.build(b, W); D.axis = D.ax; return b; }, { kind: "car", id, r: D.len / 2, h: D.h, len: D.len, w: D.w, slack: D.slack ?? 0.6 }), u = m.userData, B = u.bones;
  u.setColor(o.color || D.c, o.color2 || D.c2); u.def = D; u.axis = (D.axis || V3(0, 0.6, 0.8)).clone();
  u.wheels = W.map((q, i) => ({ hub: B["h" + i], spin: B["w" + i], x: q.x, y: q.y ?? q.r, z: q.z, r: q.r, w: q.w, front: i < 2, steer: D.rearSteer ? i > 1 : i < 2 }));
  const spot = (p, n, par = B.body) => { const g = new THREE.Object3D(); g.name = n; g.position.set(p[0] - B.body.userData.ax, p[1] - B.body.userData.ay, p[2] - B.body.userData.az); par.add(g); return g; };
  { const T = D.bones || {}; B.body.userData.ax = 0; B.body.userData.ay = D.py ?? 0.45; B.body.userData.az = 0; }
  u.body = B.body; u.steer = B.steer || null; u.seat = spot(D.seat, "seat"); u.seat2 = D.seat2 ? spot(D.seat2, "seat2") : null; u.exhaust = (D.ex || []).map((p) => spot(p, "exhaust")); u.eye = spot(D.eye || [D.seat[0], D.seat[1] + 0.78, D.seat[2] - 0.12], "eye");
  if (B.steer && D.sit !== "stand") { const q = D.bones.steer; u.grip = { p: V3(q[1] - D.seat[0], q[2] - D.seat[1], q[3] - D.seat[2]), R: D.gripR ?? 0.165, ax: u.axis }; }
  u.lights = { head: [-1, 1].map((s) => spot([s * D.head[0], D.head[1], D.head[2]], "head")), beams: u.meshes.beam || null }; u.exitR = [D.w / 2 + 0.7, 0, D.seat[2]]; u.exitL = [-D.w / 2 - 0.7, 0, D.seat[2]]; u.sitStyle = D.sit || "drive";
  return m;
}
export const CARS = () => Object.entries(DEF).map(([id, d]) => ({ id, n: d.n, ic: d.ic, c: d.c, c2: d.c2, len: d.len, w: d.w, h: d.h, air: !!d.air, boat: !!d.boat }));

const _q = new THREE.Quaternion();
/* s: v hitrost (m/s, naprej +), steer −1..1 (+ = desno), throttle, brake 0/1, boost 0/1, reverse, lights 0/1, blink −1/0/1/2 (2 = vsi štirje),
   susp [4] premik koles gor/dol v m, roll, pitch (rad), air 0/1, door 0..1 (R) in doorL, tip 0..1, boat 0..1, siren 0/1, mud 0..1, spin [4] kotna hitrost po meri, on = motor teče */
export function animateCar(m, s = {}, dt = 0.016) {
  const u = m.userData, B = u.bones, A = u.S, D = u.def, v = s.v || 0; u.t += dt; const t = u.t, on = s.on !== false && (s.on || abs(v) > 0.05 || s.throttle) ? 1 : 0;
  A.st = ease(A.st || 0, clamp(s.steer || 0, -1, 1), dt, 0.07); A.on = ease(A.on || 0, on, dt, 0.2); const mx = D.maxSteer ?? 0.52;
  u.wheels.forEach((w, i) => { const sus = s.susp ? s.susp[i] || 0 : 0; A["s" + i] = ease(A["s" + i] || 0, sus, dt, 0.035); w.hub.position.y = w.hub.userData.o.y + A["s" + i]; if (w.steer) w.hub.rotation.y = -A.st * mx * (D.rearSteer ? -1 : 1); w.spin.rotation.x = (w.spin.rotation.x - (s.spin && s.spin[i] !== undefined ? s.spin[i] : v / w.r) * dt) % TAU; });
  if (B.steer) B.steer.quaternion.setFromAxisAngle(u.axis, -A.st * 1.7);
  /* karoserija: nagib v ovinkih, ob plinu in zavori, tresenje motorja */
  const lat = clamp(-A.st * v * 0.0042, -0.075, 0.075), ac = clamp((s.throttle || 0) * 0.028 - (s.brake || 0) * 0.04 * Math.sign(v || 1), -0.05, 0.05), k = D.soft ?? 1;
  A.r = ease(A.r || 0, (s.roll ?? 0) + lat * k, dt, 0.11); A.p = ease(A.p || 0, (s.pitch ?? 0) + ac * k, dt, 0.13); const b = B.body, o = b.userData.o; b.rotation.set(A.p, 0, A.r); A.y = ease(A.y || 0, s.susp ? (s.susp[0] + s.susp[1] + s.susp[2] + s.susp[3]) / 4 * 0.55 : 0, dt, 0.09); b.position.y = o.y + A.y + A.on * 0.0022 * sin(t * 71) * (1 + (s.throttle || 0));
  for (const [n, sg, q] of [["doorR", 1, s.door], ["doorL", -1, s.doorL]]) if (B[n]) { A[n] = ease(A[n] || 0, q || 0, dt, 0.12); B[n].rotation.y = sg * A[n] * 1.15; }
  /* luči */
  A.hl = ease(A.hl || 0, s.lights ? 1 : 0, dt, 0.06); const bl = (t * 1.6) % 1 < 0.55 ? 1 : 0, br = s.brake ? 1 : 0; u.ch(1, A.hl * (0.98 + 0.02 * sin(t * 40))); u.ch(2, A.hl * 1.2); u.ch(3, br); u.ch(4, s.blink === -1 || s.blink === 2 ? bl : 0); u.ch(5, s.blink === 1 || s.blink === 2 ? bl : 0);
  if (D.siren) { const f = (t * 2.4) % 1; u.ch(6, s.siren ? (f < 0.5 ? 1.5 : 0.1) : 0.12); u.ch(7, s.siren ? (f >= 0.5 ? 1.5 : 0.1) : 0.12); } else { A.fx = ease(A.fx || 0, s.boost ? 1 : 0, dt, 0.05); u.ch(7, A.fx > 0.03 ? A.fx * (0.75 + 0.25 * sin(t * 63) + 0.2 * sin(t * 97)) : 0); }
  if (s.mud !== undefined) u.setMud(s.mud);
  if (D.tick) D.tick(u, s, dt, B, A, t);
}
