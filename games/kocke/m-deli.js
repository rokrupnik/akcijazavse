/* ===========================================================
   KOCKOGRAD — skupni deli vozil: kolesa, sedeži, volan, luči …
   Kolesa: 0 levo spredaj, 1 desno spredaj, 2 levo zadaj, 3 desno zadaj.
   =========================================================== */
import { TAU, lerp, V3, S, TR, CH, roundPoly, arch } from "./m-kit.js";
const { sin, cos, PI, abs } = Math;
export const K = {
  p: S("paint"), p2: S("paint2"), pd: S("paint", "#9a9a9a"), blk: S("plast", "#23262b"), blk2: S("plast", "#3a3f47"), gum: S("gum", "#1d1e21"), gum2: S("gum", "#2b2c30"), chr: S("chrome", "#dfe6ee"), stl: S("metal", "#9aa4ae"), dst: S("metal", "#4b525a"),
  wht: S("lak", "#f4f1e8"), red: S("lak", "#d8352a"), yel: S("lak", "#ffc62e"), gold: S("metal", "#f2b63c", { r: 0.28 }), wood: S("wood", "#b27a43"), wood2: S("wood", "#8a5a30"), dark: S("plast", "#111317"), seat: S("leather", "#6b3f28"), glass: S("glass", "#9fd4e8"), dglass: S("gloss", "#1a2630"),
};
export const lamp = (c, ch, k = 3) => S("lamp", c, { e: CH[ch], k });

/* okostje vozila: W = [{x, y, z, r, w}] za štiri kolesa */
export function carBones(W, extra = {}, py = 0.45) {
  const o = { root: [null, 0, 0, 0], body: ["root", 0, py, 0] }; W.forEach((q, i) => { o["h" + i] = ["root", q.x, q.y ?? q.r, q.z]; o["w" + i] = ["h" + i, q.x, q.y ?? q.r, q.z]; });
  for (const k in extra) o[k] = extra[k]; return o;
}
export const four = (x, zf, zr, r, w, r2 = r, w2 = w, x2 = x) => [{ x: -x, z: zf, r, w }, { x, z: zf, r, w }, { x: -x2, z: zr, r: r2, w: w2 }, { x: x2, z: zr, r: r2, w: w2 }];

/* kolo: vrsta plašča (road, off, big, slick, farm, wood) in platišča */
export function wheel(b, i, q, tyre = "road", rim = "block", o = {}) {
  const s = Math.sign(q.x) || 1, r = q.r, w = q.w, y = q.y ?? r, rr = r * (o.rim ?? (tyre === "road" ? 0.66 : tyre === "slick" ? 0.64 : tyre === "wood" ? 0.86 : 0.56)), rc = o.c || K.chr, T = tyre === "wood" ? K.wood2 : K.gum;
  b.on("w" + i, () => b.at(TR(q.x, y, q.z, 0, 0, 0, s, 1, 1), () => {
    const h = w / 2;
    if (tyre === "road" || tyre === "slick") {
      const g = [-0.62, -0.2, 0.2, 0.62], P = [[-h, rr], [-h * 1.02, r * 0.86], [-h * 0.86, r * 0.965], [-h * 0.72, r]]; if (tyre === "road") for (const k of g) P.push([h * (k - 0.05), r], [h * (k - 0.05), r * 0.955], [h * (k + 0.05), r * 0.955], [h * (k + 0.05), r]); P.push([h * 0.72, r], [h * 0.86, r * 0.965], [h * 1.02, r * 0.86], [h, rr]); b.rev(T, P, 36);
      if (tyre === "road") for (let k = 0; k < 28; k++) { const a = k / 28 * TAU; for (const e of [-1, 1]) b.at(TR(0, 0, 0, a), () => b.box(K.gum2, e * h * 0.83, r * 0.965, 0, h * 0.24, 0.02, r * 0.1, { r: 0.004 })); }
      if (o.band) b.rev(o.band, [[h * 1.0, rr * 1.02], [h * 1.045, rr * 1.03], [h * 1.045, rr * 1.03 + (r - rr) * 0.45], [h * 1.0, rr * 1.03 + (r - rr) * 0.47]], 36);
    } else if (tyre === "wood") { b.rev(K.wood2, [[-h, rr], [-h, r * 0.965], [h, r * 0.965], [h, rr], [-h, rr]], 28); b.rev(K.dst, [[-h * 1.08, r * 0.95], [-h * 1.08, r], [h * 1.08, r], [h * 1.08, r * 0.95]], 28); for (let k = 0; k < 14; k++) b.at(TR(0, 0, 0, k / 14 * TAU), () => b.box(K.dst, 0, r, 0, w * 0.45, 0.02, 0.03, { r: 0.005 })); }
    else {
      const r0 = r * (tyre === "farm" ? 0.9 : 0.93), n = tyre === "farm" ? 16 : tyre === "big" ? 20 : 18, th = r - r0 + 0.02; b.rev(T, [[-h * 0.9, rr], [-h * 1.0, lerp(rr, r0, 0.4)], [-h * 0.98, lerp(rr, r0, 0.8)], [-h * 0.8, r0], [h * 0.8, r0], [h * 0.98, lerp(rr, r0, 0.8)], [h * 1.0, lerp(rr, r0, 0.4)], [h * 0.9, rr]], 36);
      for (let k = 0; k < n; k++) for (const e of [-1, 1]) { const a = (k + (e > 0 ? 0.5 : 0)) / n * TAU; b.at(TR(0, 0, 0, a), () => { if (tyre === "farm") b.box(K.gum2, e * h * 0.48, r0 + th / 2 - 0.01, e * 0, h * 1.02, th, r * 0.1, { ry: e * 0.6, tz: 0.7, r: 0.012 }); else { b.box(K.gum2, e * h * 0.74, r0 + th / 2 - 0.01, 0, h * 0.46, th, r * 0.19, { r: 0.014, tx: 0.9, tz: 0.85 }); b.box(K.gum2, e * h * 0.95, r0 - r * 0.07, 0, h * 0.12, r * 0.14, r * 0.15, { r: 0.01 }); b.box(K.gum2, e * h * 0.24, r0 + th / 2 - 0.012, r * 0.09, h * 0.4, th, r * 0.17, { r: 0.012, tx: 0.9, tz: 0.85 }); } }); }
    }
    /* platišče: obroč, globina, kraki, pesto */
    const rot = (n, f) => { for (let k = 0; k < n; k++) b.at(TR(0, 0, 0, k / n * TAU), () => f(k)); };
    if (rim === "wood") { rot(8, () => b.box(K.wood, 0, r * 0.5, 0, w * 0.5, r * 0.78, r * 0.1, { r: 0.012 })); b.rev(K.dst, [[-h * 1.15, 0], [-h * 1.15, r * 0.2], [h * 1.15, r * 0.2], [h * 1.3, r * 0.13], [h * 1.3, 0]], 20); b.box(K.gold, h * 1.33, 0, 0, 0.05, r * 0.15, r * 0.15, { rx: PI / 4 }); return; }
    const lip = [[h * 0.96, rr * 1.01], [h * 1.03, rr * 0.99], [h * 1.02, rr * 0.92], [h * 0.9, rr * 0.88], [h * 0.35, rr * 0.86]]; b.rev(o.lip || rc, lip, 32); b.rev(K.dark, [[-h * 0.9, rr], [-h * 0.3, rr * 0.87], [h * 0.36, rr * 0.87]], 24); b.rev(K.dark, [[h * 0.1, 0.0], [h * 0.1, rr * 0.88]], 24);
    if (rim === "block") { rot(4, () => b.box(rc, h * 0.62, rr * 0.5, 0, h * 0.34, rr * 0.86, rr * 0.36, { r: 0.012, tz: 1.35 })); b.box(rc, h * 0.74, 0, 0, h * 0.4, rr * 0.62, rr * 0.62, { r: 0.02 }); b.box(o.hub || K.p, h * 0.98, 0, 0, h * 0.16, rr * 0.36, rr * 0.36, { r: 0.014 }); }
    else if (rim === "five" || rim === "gold") { const c = rim === "gold" ? K.gold : rc; rot(5, () => { for (const e of [-1, 1]) b.beam(c, [h * 0.72, rr * 0.1, e * rr * 0.1], [h * 0.8, rr * 0.93, e * rr * 0.2], h * 0.26, rr * 0.13, { r: 0.008 }); }); b.rev(c, [[h * 0.5, rr * 0.27], [h * 0.92, rr * 0.25], [h * 0.98, rr * 0.18], [h * 0.98, 0]], 20); b.box(o.hub || K.red, h * 1.02, 0, 0, h * 0.12, rr * 0.16, rr * 0.16, { r: 0.008, rx: PI / 4 }); }
    else if (rim === "bead") { b.rev(rc, [[h * 0.45, rr * 0.88], [h * 0.42, rr * 0.7], [h * 0.62, rr * 0.36], [h * 0.8, rr * 0.33], [h * 0.8, 0]], 24); rot(8, () => { b.box(K.dark, h * 0.52, rr * 0.63, 0, h * 0.1, rr * 0.2, rr * 0.2, { rz: 0.55, r: 0.006 }); }); rot(16, () => b.box(K.chr, h * 1.03, rr * 0.955, 0, 0.018, rr * 0.07, rr * 0.07, { r: 0.004 })); rot(6, () => b.box(K.stl, h * 0.83, rr * 0.22, 0, 0.03, rr * 0.08, rr * 0.08, { r: 0.004 })); b.box(o.hub || K.p, h * 0.9, 0, 0, h * 0.26, rr * 0.26, rr * 0.26, { r: 0.012 }); }
    else if (rim === "cap") { b.rev(o.c2 || K.p, [[h * 0.8, rr * 0.88], [h * 0.86, rr * 0.7], [h * 0.8, rr * 0.55]], 28); b.rev(K.chr, [[h * 0.8, rr * 0.56], [h * 0.98, rr * 0.5], [h * 1.14, rr * 0.3], [h * 1.18, 0]], 24); b.box(K.p, h * 1.18, 0, 0, 0.012, rr * 0.2, rr * 0.2, { r: 0.004, rx: PI / 4 }); }
    else if (rim === "disc") { b.rev(rc, [[h * 0.7, rr * 0.88], [h * 0.42, rr * 0.55], [h * 0.42, rr * 0.3], [h * 0.75, rr * 0.27], [h * 0.75, 0]], 24); rot(6, () => b.box(K.stl, h * 0.46, rr * 0.42, 0, 0.03, rr * 0.09, rr * 0.09, { r: 0.004 })); if (tyre !== "farm") rot(8, () => b.box(K.dark, h * 0.56, rr * 0.71, 0, h * 0.12, rr * 0.13, rr * 0.18, { rz: 0.5, r: 0.005 })); }
  }));
}
export const wheels = (b, W, t, rim, o = {}) => W.forEach((q, i) => wheel(b, i, q, i > 1 && o.t2 ? o.t2 : t, rim, o));

/* bočni obris s kolesnima izrezoma */
export const side = (P, seg = 5) => roundPoly(P, seg);
/* blatnik: zaobljen pas nad kolesom */
export function flare(b, s, z, y, R, th, x0, x1, y0, r = 0.02) { const o = arch(z, y, R + th, y0, 14), i = arch(z, y, R, y0, 14).reverse(); b.ext(s, [...o, ...i], x0, x1, r, { seg: 2 }); }

/* sedež: sredina sedalne ploskve (x, y, z), širina w */
export function seat(b, x, y, z, w = 0.52, c = K.seat, c2 = K.wht) {
  b.box(c, x, y - 0.06, z, w, 0.14, 0.5, { r: 0.045, seg: 2 }); b.box(c2, x, y + 0.008, z + 0.01, w * 0.5, 0.02, 0.36, { r: 0.008 });
  b.at(TR(x, y - 0.02, z + 0.25, 0.14), () => { b.box(c, 0, 0.3, 0.03, w * 0.96, 0.62, 0.13, { r: 0.045, seg: 2, tx: 0.88 }); b.box(c2, 0, 0.3, -0.036, w * 0.46, 0.44, 0.02, { r: 0.008 }); b.box(c, 0, 0.7, 0.04, w * 0.5, 0.17, 0.1, { r: 0.035, seg: 2 }); for (const e of [-1, 1]) b.box(K.chr, e * 0.07, 0.6, 0.04, 0.018, 0.06, 0.018, {}); });
}
/* volan na kosti "steer"; vrne os vrtenja */
export function steer(b, x, y, z, tilt = 0.95, R = 0.17, c = K.blk, c2 = K.p) {
  const ax = V3(0, sin(tilt), cos(tilt)).normalize();   // proti vozniku
  b.on("steer", () => b.at(TR(x, y, z, -tilt), () => { b.tube(c, Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU; return [sin(a) * R, cos(a) * R * 0.94, 0]; }), 0.02, { closed: true, n: 32, seg: 8 }); for (const a of [PI / 2, -PI / 2, PI]) b.at(TR(0, 0, 0, 0, 0, a), () => b.box(K.stl, 0, R * 0.52, -0.012, 0.035, R * 0.85, 0.014, { r: 0.004 })); b.box(c, 0, 0, -0.005, 0.1, 0.09, 0.04, { r: 0.012 }); b.box(c2, 0, 0, 0.018, 0.045, 0.045, 0.012, { r: 0.004 }); }));
  b.at(TR(x, y, z, -tilt), () => b.box(K.blk, 0, 0, -0.16, 0.05, 0.05, 0.28, { r: 0.01 })); return ax;
}
/* armaturna plošča: širina w, sredina (y, z), voznik na xd */
export function dash(b, y, z, w, xd = -0.4, c = K.blk, c2 = K.p) {
  b.box(c, 0, y, z, w, 0.26, 0.3, { r: 0.05, seg: 2, by: 0.9 }); b.box(c2, 0, y + 0.02, z + 0.148, w * 0.96, 0.07, 0.02, { r: 0.008 }); b.box(c, xd, y + 0.15, z + 0.04, 0.42, 0.1, 0.2, { r: 0.04, seg: 2 });
  gauges(b, xd, y + 0.155, z + 0.142); screen(b, 0, y + 0.13, z + 0.12); for (const e of [-0.06, 0, 0.06]) b.box(K.chr, e, y - 0.03, z + 0.15, 0.03, 0.03, 0.03, { r: 0.008 });
}
/* merilnika in zaslon: vedno svetijo */
export function gauges(b, xd, y, z) {
  for (const e of [-1, 1]) b.at(TR(xd + e * 0.085, y, z, -0.25), () => { b.rev(K.chr, [[0, 0.072], [0.016, 0.07], [0.016, 0.06], [0.006, 0.058]], 20, { ax: "z" }); b.rev(K.dark, [[0.007, 0.06], [0.007, 0]], 20, { ax: "z" }); for (let i = 0; i < 9; i++) b.at(TR(0, 0, 0.01, 0, 0, lerp(2.2, -2.2, i / 8)), () => b.face(i > 6 ? lamp("#ff5a3a", "on", 1.2) : lamp("#eafcff", "on", 1.1), -0.003, 0.04, 0.006, 0.013)); b.at(TR(0, 0, 0.012, 0, 0, e > 0 ? 1.1 : 0.4), () => b.face(lamp("#ff7a2a", "on", 1.6), -0.004, -0.008, 0.008, 0.05)); });
}
export function screen(b, x, y, z, w = 0.24, h = 0.16) { b.at(TR(x, y, z, -0.2), () => { b.box(K.dark, 0, 0, 0, w, h, 0.03, { r: 0.012 }); const g = lamp("#3f9a4c", "on", 0.8), t = lamp("#ffd34a", "on", 1), s = lamp("#3a9bd6", "on", 0.8); b.pix(["gggggttg", "ggstttgg", "gssttggg", "sssttggg", "ggstttgg"], { g, t, s }, TR(0, 0, 0.016), w * 0.115, 0.002); }); }

/* oglata luč: okvir + leča s pikami; d = smer (−1 spredaj, 1 zadaj) */
export function light(b, x, y, z, w, h, d, c, ch, o = {}) {
  const m = TR(x, y, z, 0, d < 0 ? PI + (o.ry || 0) : o.ry || 0, 0); b.at(m, () => { if (o.fr !== 0) b.box(o.fr || K.chr, 0, 0, 0, w + 0.05, h + 0.05, 0.05, { r: 0.016, seg: 2 }); b.box(lamp(c, ch, o.k ?? 3), 0, 0, 0.022, w, h, 0.03, { r: 0.014, seg: 2 }); if (o.pat) { const u = min2(w, h) / 6; b.face(lamp("#ffffff", ch, (o.k ?? 3) * 1.4), -u * 1.4, -u * 1.4, u * 2.8, u * 2.8, 0.0385); b.face(lamp("#ffffff", ch, 1), u * 1.2, u * 1.4, u, u, 0.0385); } });
}
const min2 = Math.min;
export function plate(b, z, y, d, txt = "IZAK 1", w = 0.46) { b.at(TR(0, y, z, 0, d < 0 ? PI : 0), () => { b.box(K.blk, 0, 0, 0, w + 0.03, 0.14, 0.02, { r: 0.008 }); b.box(S("lak", "#fbfbf6"), 0, 0, 0.008, w, 0.115, 0.018, { r: 0.006 }); b.face(S("lak", "#2f6fd8"), -w / 2 + 0.008, -0.046, 0.045, 0.092, 0.0185); b.text(S("lak", "#1b1d22"), txt, TR(0.022, 0, 0.015), 0.07); }); }
/* ogledalo na strani s */
export function mirror(b, s, x, y, z, c = K.p) { b.beam(K.blk, [x, y - 0.05, z], [x + s * 0.12, y, z - 0.01], 0.03, 0.03); b.box(c, x + s * 0.17, y + 0.03, z - 0.01, 0.17, 0.13, 0.09, { r: 0.028, seg: 2, by: 0.8 }); b.box(S("chrome", "#cfe6f2", { r: 0.05 }), x + s * 0.17, y + 0.03, z + 0.036, 0.13, 0.09, 0.008, { r: 0.003 }); }
export const handle = (b, x, y, z, c = K.chr) => { b.box(K.dark, x - Math.sign(x) * 0.004, y, z, 0.012, 0.055, 0.17, { r: 0.004 }); b.box(c, x + Math.sign(x) * 0.018, y + 0.008, z, 0.022, 0.028, 0.15, { r: 0.008 }); };
/* svetlobni snop pred žarometom */
export function beam(b, x, y, z, w = 0.16, L = 7) {
  b.layer("beam", () => { const s = S("flat", "#ffe9b8", { e: 1, k: 0.085 }), N = V3(0, 1, 0), n = 5; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, f = (t) => { const e = w * (0.5 + t * 5.5); return [[-e, -e * 0.62 - t * 0.25], [e, -e * 0.62 - t * 0.25], [e, e * 0.42], [-e, e * 0.42]].map((p) => b.v(V3(x + p[0] + Math.sign(x) * t * 0.2, Math.max(0.03, y + p[1]), z - t * L), N, s, (1 - t) ** 2.2)); }, A = f(t0), B = f(t1); for (let k = 0; k < 4; k++) b.quad(A[k], A[(k + 1) % 4], B[(k + 1) % 4], B[k]); } });
}
/* plamen iz izpuha (kanal fx) */
export function flame(b, x, y, z, r = 0.05, L = 0.6, rx = 0) { b.layer("beam", () => b.at(TR(x, y, z, rx), () => { for (const [k, l, c] of [[1.25, 1, "#ff7a1e"], [0.75, 0.62, "#ffd24a"], [0.45, 0.35, "#bfe6ff"]]) { const s = S("flat", c, { e: 7, k: 1.3 }), N = V3(0, 1, 0), m = 8, t = b.v(V3(0, 0, L * l), N, s, 0), R = [], Q = []; for (let i = 0; i <= m; i++) { const a = i / m * TAU; R.push(b.v(V3(cos(a) * r * k * 0.8, sin(a) * r * k * 0.8, 0), N, s, 0.8)); Q.push(b.v(V3(cos(a) * r * k * 1.2, sin(a) * r * k * 1.2, L * l * 0.3), N, s, 0.7)); } for (let i = 0; i < m; i++) { b.quad(R[i], R[i + 1], Q[i + 1], Q[i]); b.t(Q[i], Q[i + 1], t); } } })); }
/* izpuh v smeri +z */
export function tail(b, x, y, z, r = 0.045, len = 0.3, c = K.chr) { b.at(TR(x, y, z), () => { b.rev(c, [[-len, 0], [-len, r * 0.92], [-0.03, r], [0, r * 1.15], [0.004, r * 0.95], [-0.02, r * 0.82], [-0.1, r * 0.8]], 16, { ax: "z" }); b.rev(K.dark, [[-0.06, r * 0.82], [-0.06, 0]], 12, { ax: "z" }); }); }
/* vzmet z blažilcem */
export function shock(b, A, B, r = 0.05, c = K.red) { const a = V3(...A), d = V3(...B).sub(a), L = d.length(); b.beam(K.stl, A, B, r * 0.6, r * 0.6); const u = d.clone().normalize(), p = Math.abs(u.y) > 0.9 ? V3(1, 0, 0) : V3(0, 1, 0), e = V3().crossVectors(u, p).normalize(), f = V3().crossVectors(u, e), P = [], n = 6; for (let i = 0; i <= n * 8; i++) { const t = i / (n * 8), g = t * n * TAU; P.push(a.clone().addScaledVector(d, 0.12 + t * 0.76).addScaledVector(e, cos(g) * r).addScaledVector(f, sin(g) * r).toArray()); } b.tube(c, P, r * 0.26, { n: n * 12, seg: 5 }); }
/* zaboj, kanister, zastava */
export function crate(b, x, y, z, w, h, d, ry = 0) { b.at(TR(x, y, z, 0, ry), () => { b.box(K.wood, 0, 0, 0, w * 0.94, h * 0.94, d * 0.94, { r: 0.008 }); for (const e of [-1, 1]) for (const f of [-1, 1]) { b.box(K.wood2, e * w * 0.46, 0, f * d * 0.46, 0.05, h, 0.05, { r: 0.008 }); b.box(K.wood2, 0, e * h * 0.46, f * d * 0.47, w * 0.95, 0.045, 0.03, { r: 0.006 }); b.box(K.wood2, f * w * 0.47, e * h * 0.46, 0, 0.03, 0.045, d * 0.95, { r: 0.006 }); } }); }
export function can(b, x, y, z, c = K.red, ry = 0) { b.at(TR(x, y, z, 0, ry), () => { b.box(c, 0, 0, 0, 0.13, 0.36, 0.28, { r: 0.03, seg: 2 }); b.box(c, 0, 0.2, 0.05, 0.04, 0.05, 0.12, { r: 0.012 }); b.box(K.yel, 0, 0.19, -0.09, 0.05, 0.05, 0.05, { r: 0.012 }); for (const e of [-1, 1]) for (const k of [-1, 1]) b.box(c, e * 0.064, 0, 0, 0.012, 0.3, 0.03, { rx: k * 0.75, r: 0.004 }); }); }
