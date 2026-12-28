/* ===========================================================
   BOLHA — hiša: tla z razpokami, stene, okna, vrata, stopnice, streha
   (x = vzhod, z = jug; severni prostori so kuhinja, veža in otroška soba)
   =========================================================== */
import { THREE, TAU, lerp, clamp, smooth, V, M, Bld, hex, mix3, print } from "./w-kit.js";

export const HC = 400, YT = -12;   // višina stropa, višina terase
export const RM = { kitchen: [-640, -560, -130, -12], hall: [-118, -560, 190, -12], kids: [202, -560, 640, -12], living: [-640, 0, 640, 560], terrace: [-664, 584, 664, 830], yard: [-780, 830, 780, 1480] };
const CW = { kitchen: "#c4d8cd", hall: "#e8d2ae", kids: "#a9cfe4", living: "#ecdfc2", out: "#e6d8bd" };

/* pravokotnik brez lukenj → kvadri */
export function carve(x0, x1, z0, z1, holes, f) {
  const zs = [...new Set([z0, z1, ...holes.flatMap((h) => [clamp(h[2], z0, z1), clamp(h[3], z0, z1)])])].sort((a, b) => a - b);
  for (let i = 0; i < zs.length - 1; i++) { const a = zs[i], b = zs[i + 1], m = (a + b) / 2; if (b - a < 1e-3) continue; let x = x0; const hh = holes.filter((h) => m > h[2] && m < h[3]).sort((p, q) => p[0] - q[0]); for (const h of hh) { if (h[0] > x) f(x, h[0], a, b); x = Math.max(x, h[1]); } if (x < x1) f(x, x1, a, b); }
}

export function shell(W, B) {
  const S = B.S;
  /* ---------- lesena tla: deske s špranjami; širše špranje so pravi kanjoni ---------- */
  const planks = (rm, along, w, cols, canyons, pockets = []) => {
    const [x0, z0, x1, z1] = RM[rm], X = along === "x", a0 = X ? x0 : z0, a1 = X ? x1 : z1, b0 = X ? z0 : x0, b1 = X ? z1 : x1, n = Math.round((b1 - b0) / w), ww = (b1 - b0) / n; B.room = rm;
    const cn = canyons.map(([row, a, b, g]) => ({ row, a, b, g, c: b0 + row * ww }));
    for (let i = 0; i < n; i++) {
      const forced = cn.filter((c) => c.row === i || c.row === i + 1).flatMap((c) => [c.a, c.b]), cuts = [a0]; let a = a0 + B.r(60, 260); while (a < a1 - 60) { if (!forced.some((f) => Math.abs(f - a) < 40)) cuts.push(a); a += B.r(180, 330); } cuts.push(...forced.filter((f) => f > a0 + 1 && f < a1 - 1), a1); cuts.sort((p, q) => p - q);
      for (let k = 0; k < cuts.length - 1; k++) { const p = cuts[k], q = cuts[k + 1], m = (p + q) / 2; let lo = b0 + i * ww + 0.22, hi = b0 + (i + 1) * ww - 0.22; for (const c of cn) if (m > c.a && m < c.b) { if (c.row === i) lo = c.c + c.g / 2; if (c.row === i + 1) hi = c.c - c.g / 2; }
        const L = q - p - 0.44, wd = hi - lo, cc = (lo + hi) / 2, col = hex(cols[Math.floor(B.R() * cols.length)], B.r(0.86, 1.1)), cf = () => col, y = -3 + B.r(-0.05, 0.05); if (X) B.rb(M.oak, m, y, cc, L, 3, wd, 0, { r: 0.35, k: 1, col: false, cf, grain: 0 }); else B.rb(M.oak, cc, y, m, wd, 3, L, 0, { r: 0.35, k: 1, col: false, cf, grain: 2 }); }
    }
    const H = cn.map((c) => (X ? [c.a, c.b, c.c - c.g / 2, c.c + c.g / 2] : [c.c - c.g / 2, c.c + c.g / 2, c.a, c.b])), dk = "#5b4630";
    carve(x0 - 6, x1 + 6, z0 - 6, z1 + 6, H, (a, b, c, d) => S.box((a + b) / 2, -1.5, (c + d) / 2, (b - a) / 2, 1.5, (d - c) / 2, 0, 0, 0, "wood", { floor: true }));
    carve(x0 - 6, x1 + 6, z0 - 6, z1 + 6, [...H, ...pockets], (a, b, c, d) => B.rb(M.raw, (a + b) / 2, -14, (c + d) / 2, b - a, 10.9, d - c, dk, { r: 0, so: { floor: true } }));
    for (const h of [...H, ...pockets]) B.rb(M.raw, (h[0] + h[1]) / 2, -14, (h[2] + h[3]) / 2, h[1] - h[0] + 1, pockets.includes(h) ? 4.6 : 6, h[3] - h[2] + 1, "#6b5238", { r: 0, so: { floor: true } });
    return cn;
  };
  /* ploščice */
  const tiles = (x0, z0, x1, z1, s, y, cf, th, m, gap, holes = []) => { const nx = Math.round((x1 - x0) / s), nz = Math.round((z1 - z0) / s), sx = (x1 - x0) / nx, sz = (z1 - z0) / nz; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + (i + 0.5) * sx, z = z0 + (j + 0.5) * sz; if (holes.some((h) => x > h[0] && x < h[1] && z > h[2] && z < h[3])) continue; const c = cf(i, j); B.rb(m, x, y - th + B.r(-0.06, 0.06), z, sx - gap, th, sz - gap, 0, { r: 0.45, k: 1, col: false, cf: () => c }); } };

  W.canyons = planks("living", "x", 28, ["#b98a56", "#c4965f", "#ad7d4a", "#bf9058", "#b58752"], [[3, -300, -60, 4.6], [5, -625, -400, 4], [4, 70, 270, 4.4], [17, -260, 60, 5]], [[-192, -164, 463, 491]]);
  planks("hall", "z", 25.7, ["#8f6238", "#9a6c40", "#87592f", "#a07246"], [[4, -420, -190, 4.2]]);
  planks("kids", "z", 24.3, ["#d3ab73", "#dcb680", "#caa068", "#d7b078"], [[5, -330, -90, 4], [13, -470, -250, 4.4]]);
  /* kuhinja: ploščice, ena je počena in pod njo je votlina */
  B.room = "kitchen"; const KH = [[-272, -254, -72, -54]]; tiles(-640, -560, -130, -12, 45.6, 0, (i, j) => hex((i + j) % 2 ? "#e9e2d2" : "#7f9c92", B.r(0.92, 1.06)), 2, M.tile, 1.1, [[-275.3, -229.7, -103.4, -57.7]]);
  carve(-646, -124, -566, -6, KH, (a, b, c, d) => S.box((a + b) / 2, -7, (c + d) / 2, (b - a) / 2, 7, (d - c) / 2, 0, 0, 0, "tile", { floor: true })); B.rb(M.stone, -385, -3, -286, 522, 2.55, 560, "#a9a294", { r: 0, col: false }); 
  { /* počena ploščica: kosi z luknjo v kotu */ const bx = -252.6, bz = -80.5, c0 = "#7f9c92"; B.ext(M.tile, [[-22.2, -22.2], [22.2, -22.2], [22.2, 22.2], [3, 22.2], [0.6, 13], [-6, 9.5], [-12, 11], [-22.2, 5]], 2, c0, { m: new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(bx, 0, bz), b: 0.3, col: false }); B.ext(M.tile, [[-3, -3], [6, -2], [4, 5], [-2, 6]], 1.8, c0, { m: new THREE.Matrix4().makeRotationX(Math.PI / 2 + 0.24).setPosition(-245, 2.1, -50), b: 0.3 }); }
  { const [a, b, c, d] = KH[0], k = "#6d655a"; B.rb(M.stone, (a + b) / 2, -13, (c + d) / 2, b - a + 8, 4, d - c + 8, k, { r: 0 }); for (const e of [[a - 2, (c + d) / 2, 4, d - c + 8], [b + 2, (c + d) / 2, 4, d - c + 8], [(a + b) / 2, c - 2, b - a, 4], [(a + b) / 2, d + 2, b - a, 4]]) B.rb(M.stone, e[0], -10, e[1], e[2], 9.2, e[3], k, { r: 0, col: false }); }
  /* spodnja plošča, da se nikoli ne pade skozi */
  S.box(0, -40, 460, 900, 12, 1100, 0, 0, 0, "dirt", { floor: true, deep: true });

  /* ---------- stene ---------- */
  /* os "x": stena teče po x, debelina po z (z0..z1); holes: [a, b, y0, y1, zapri(-1|1|0)] */
  const wall = (rm, ax, t0, t1, a0, a1, holes, cn, cp, ext) => {
    B.room = rm; const X = ax === "x", tm = (t0 + t1) / 2, tw = t1 - t0, C0 = hex(cn), C1 = hex(cp), D0 = hex(cn, 0.93), D1 = hex(cp, 0.93), mt = M.wall; const piece = (a, b, y0, y1, tt = tm, tk = tw, q) => { if (b - a < 0.01 || y1 - y0 < 0.01) return; const cf = (u, v, w) => { const e = X ? w : u, yy = y0 + (v * 0.5 + 0.5) * (y1 - y0), k = 1 - 0.1 * (1 - smooth(0, 60, yy)) - 0.08 * smooth(330, 400, yy); return (e > 0 ? C1 : C0).map((c) => c * k); }; const na = Math.max(1, Math.round((b - a) / 160)); if (q) B.rb(mt, X ? (a + b) / 2 : tt, y0, X ? tt : (a + b) / 2, X ? b - a : tk, y1 - y0, X ? tk : b - a, 0, { r: 0, cf, tag: "plaster", col: false }); else for (let i = 0; i < na; i++) { const p = lerp(a, b, i / na), r = lerp(a, b, (i + 1) / na), ys = [y0, ...[60, 330].filter((y) => y > y0 + 1 && y < y1 - 1), y1]; for (let k = 0; k < ys.length - 1; k++) { const Y0 = ys[k], Y1 = ys[k + 1], cg = (u, v, w) => { const e = X ? w : u, yy = Y0 + (v * 0.5 + 0.5) * (Y1 - Y0), kk = 1 - 0.1 * (1 - smooth(0, 60, yy)) - 0.08 * smooth(330, 400, yy); return (e > 0 ? C1 : C0).map((c) => c * kk); }; B.rb(mt, X ? (p + r) / 2 : tt, Y0, X ? tt : (p + r) / 2, X ? r - p : tk, Y1 - Y0, X ? tk : r - p, 0, { r: 0, cf: cg, col: false }); } } S.box(X ? (a + b) / 2 : tt, (y0 + y1) / 2, X ? tt : (a + b) / 2, X ? (b - a) / 2 : tk / 2, (y1 - y0) / 2, X ? tk / 2 : (b - a) / 2, 0, 0, 0, ext && false ? "stone" : "plaster"); };
    const hs = holes.slice().sort((p, q) => p[0] - q[0]); let p = a0; for (const h of hs) { piece(p === a0 ? p - 0.6 : p, h[0], -14, HC); piece(h[0], h[1], -14, h[2]); piece(h[0], h[1], h[3], HC); if (h[4]) piece(h[0], h[1], h[2], h[3], h[4] > 0 ? t1 - 0.8 : t0 + 0.8, 1.6); p = h[1]; } piece(p === a0 ? p - 0.6 : p, a1 + 0.6, -14, HC);
  };
  const mh = 13;   // višina mišje luknje
  wall("kitchen", "x", -584, -560, -664, -124, [[-520, -300, 185, 330]], CW.out, CW.kitchen, true);
  wall("hall", "x", -584, -560, -124, 196, [[-95, 35, 0, 320]], CW.out, CW.hall, true); wall("kids", "x", -584, -560, 196, 664, [], CW.out, CW.kids, true);
  wall("kitchen", "z", -664, -640, -560, -6, [[-190, -60, 130, 330]], CW.out, CW.kitchen, true); wall("living", "z", -664, -640, -6, 584, [[170, 400, 130, 330]], CW.out, CW.living, true);
  wall("kids", "z", 640, 664, -560, -6, [[-400, -200, 130, 330]], CW.kids, CW.out, true); wall("living", "z", 640, 664, -6, 584, [], CW.living, CW.out, true);
  wall("living", "x", 560, 584, -640, 640, [[-190, 10, 0, 320], [190, 500, 130, 330]], CW.living, CW.out, true);
  wall("hall", "z", -130, -118, -560, -12, [[-262, -138, 0, 315]], CW.kitchen, CW.hall); wall("kids", "z", 190, 202, -560, -12, [[-140, -18, 0, 315], [-330, -306, 0, mh, 1]], CW.hall, CW.kids);
  wall("living", "x", -12, 0, -640, 640, [[-330, -190, 0, 330], [-70, 60, 0, 330], [-452, -428, 0, mh, -1], [566, 590, 0, mh, -1]], CW.kitchen, CW.living);
  /* strop: tramovi v dnevni, gladek drugje */
  for (const k of ["kitchen", "hall", "kids", "living"]) { B.room = k; const [x0, z0, x1, z1] = RM[k], st = k === "hall"; if (st) { B.rb(M.wall, -20, HC, -286, 196, 12, 548, "#f3ede0", { r: 0 }); B.rb(M.wall, 134, HC, -90, 112, 12, 156, "#f3ede0", { r: 0 }); } else B.rb(M.wall, (x0 + x1) / 2, HC, (z0 + z1) / 2, x1 - x0, 12, z1 - z0, "#f3ede0", { r: 0 }); if (k === "living") for (let i = 0; i < 6; i++) B.rb(M.raw, -533 + i * 213, HC - 18, 280, 16, 18, 560, "#a87c50", { r: 1.6, grain: 2 }); }
  B.room = "hall"; for (const [x, z, w, d] of [[134, -562, 112, 4], [76, -364, 4, 392], [192, -364, 4, 392]]) B.rb(M.wall, x, HC, z, w, 210, d, "#d8c39c", { r: 0 }); B.rb(M.wall, 134, HC + 208, -366, 116, 6, 400, "#e8dcc2", { r: 0 }); B.rb(M.wall, 134, HC, -166, 116, 210, 4, "#d8c39c", { r: 0 });

  /* robne letvice; luknje so vrata, mišje luknje dobijo lok */
  const skirt = (rm, ax, t, dir, a0, a1, gaps, c, mice = []) => { B.room = rm; const X = ax === "x"; const seg = (a, b) => { if (b - a < 1) return; const n = Math.max(1, Math.round((b - a) / 240)); for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n), m = (p + q) / 2, L = q - p - 0.15, tt = t + dir * 1.2; B.rb(M.paint, X ? m : tt, 0, X ? tt : m, X ? L : 2.4, 16, X ? 2.4 : L, c, { r: 0.9, k: 2 }); B.rb(M.paint, X ? m : t + dir * 1.9, 0, X ? t + dir * 1.9 : m, X ? L : 3.8, 3.2, X ? 3.8 : L, c, { r: 1, k: 2 }); } };
    let p = a0; for (const g of [...gaps, ...mice.map((m) => [m - 14, m + 14, 1])].sort((u, v) => u[0] - v[0])) { seg(p, g[0]); if (g[2]) { const m = (g[0] + g[1]) / 2, R = 7.2, H = 6.5, arc = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; arc.push([Math.cos(a) * R * (1 + 0.05 * Math.sin(i * 3)), H + Math.sin(a) * 6.2 * (1 + 0.06 * Math.sin(i * 5))]); } const pts = [[-14, 0], [-R - 0.4, 0], ...arc.reverse(), [R + 0.3, 0], [14, 0], [14, 16], [-14, 16]]; const M4 = X ? new THREE.Matrix4().makeTranslation(m, 0, dir > 0 ? t : t - 2.4) : new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(dir > 0 ? t : t - 2.4, 0, m); B.ext(M.paint, pts, 2.4, c, { m: M4, b: 0.3 }); } p = g[1]; } seg(p, a1); };
  const sk = "#f4eddc";
  skirt("kitchen", "x", -560, 1, -240, -130, [], sk); skirt("kitchen", "z", -640, 1, -200, -12, [], sk); skirt("kitchen", "z", -130, -1, -560, -12, [[-272, -128]], sk); skirt("kitchen", "x", -12, -1, -640, -130, [[-340, -180]], sk);
  skirt("hall", "x", -560, 1, -118, 78, [[-105, 45]], sk); skirt("hall", "z", -118, 1, -560, -12, [[-272, -128]], sk); skirt("hall", "x", -12, -1, -118, 190, [[-80, 70]], sk); skirt("hall", "z", 190, -1, -14, -12, [], sk);
  skirt("kids", "x", -560, 1, 202, 640, [], sk); skirt("kids", "z", 640, -1, -560, -12, [], sk); skirt("kids", "z", 202, 1, -560, -12, [[-150, -8]], sk, [-318]); skirt("kids", "x", -12, -1, 202, 640, [], sk);
  skirt("living", "x", 0, 1, -640, 640, [[-340, -180], [-80, 70]], sk, [-440, 578]); skirt("living", "x", 560, -1, -640, 640, [[-200, 20]], sk); skirt("living", "z", -640, 1, 0, 560, [], sk); skirt("living", "z", 640, -1, 0, 560, [], sk);

  /* ---------- podboji ---------- */
  const frame = (rm, ax, t0, t1, a, b, h, c) => { B.room = rm; const X = ax === "x", tm = (t0 + t1) / 2, tw = t1 - t0 + 5; const P = (m, y, w, hh) => B.rb(M.paint, X ? m : tm, y, X ? tm : m, X ? w : tw, hh, X ? tw : w, c, { r: 1, k: 2 }); P(a - 4, 0, 11, h + 6); P(b + 4, 0, 11, h + 6); P((a + b) / 2, h - 1.5, b - a + 19, 10); };
  frame("kitchen", "z", -130, -118, -262, -138, 315, "#f1ead8"); frame("kids", "z", 190, 202, -140, -18, 315, "#f1ead8"); frame("living", "x", -12, 0, -330, -190, 330, "#c79a63"); frame("living", "x", -12, 0, -70, 60, 330, "#c79a63"); frame("hall", "x", -584, -560, -95, 35, 320, "#7d5b3a");
  /* pragovi */
  for (const [rm, x, z, w, d] of [["living", -260, -6, 140, 16], ["living", -5, -6, 130, 16], ["hall", -124, -200, 16, 124], ["kids", 196, -79, 16, 122]]) { B.room = rm; B.rb(M.oak, x, -1, z, w, 1.9, d, "#8a6238", { r: 0.8, k: 2 }); }

  /* ---------- okna ---------- */
  W.windows = []; W.dayAt = [{ x: -30, y: 210, z: -545, v: 0.3, n: 2 }, { x: 134, y: 390, z: -440, v: 0.4, n: 2 }];   // steklo vhodnih vrat in okno na podestu
  const win = (rm, ax, t0, t1, a, b, y0, y1, dir, bars = 1, sill = true) => { B.room = rm; const X = ax === "x", tm = (t0 + t1) / 2 + -dir * 3, c = "#f6f1e4", P = (m, y, w, h, tw = 7, off = 0, r = 1) => B.rb(M.paint, X ? m : tm + off, y, X ? tm + off : m, X ? w : tw, h, X ? tw : w, c, { r, k: 2 }); P(a + 3.5, y0, 7, y1 - y0); P(b - 3.5, y0, 7, y1 - y0); P((a + b) / 2, y0, b - a, 7); P((a + b) / 2, y1 - 7, b - a, 7); for (let i = 1; i <= bars; i++) P(lerp(a, b, i / (bars + 1)), y0 + 5, 8, y1 - y0 - 10, 5); P((a + b) / 2, lerp(y0, y1, 0.68), b - a - 10, 4, 4);
    B.rb(M.glass, X ? (a + b) / 2 : tm, y0 + 4, X ? tm : (a + b) / 2, X ? b - a - 8 : 0.5, y1 - y0 - 8, X ? 0.5 : b - a - 8, "#ffffff", { r: 0, tag: "glass" });
    const in0 = dir > 0 ? t1 : t0; if (sill) { const tt = in0 + dir * 5; B.rb(M.paint, X ? (a + b) / 2 : tt - dir * 4, y0 - 3.4, X ? tt - dir * 4 : (a + b) / 2, X ? b - a + 16 : 26, 3.4, X ? 26 : b - a + 16, c, { r: 1.2, k: 2 }); }
    const cs = (m, y, w, h) => B.rb(M.paint, X ? m : in0 + dir * 0.9, y, X ? in0 + dir * 0.9 : m, X ? w : 1.8, h, X ? 1.8 : w, c, { r: 0.7 }); cs(a - 5, y0 - 3, 10, y1 - y0 + 13); cs(b + 5, y0 - 3, 10, y1 - y0 + 13); cs((a + b) / 2, y1, b - a, 10); const ou = dir > 0 ? t0 : t1, co = (m, y, w, h) => B.rb(M.paint, X ? m : ou - dir * 1, y, X ? ou - dir * 1 : m, X ? w : 2.4, h, X ? 2.4 : w, "#8a5c3a", { r: 0.7 }); co(a - 5, y0 - 8, 10, y1 - y0 + 18); co(b + 5, y0 - 8, 10, y1 - y0 + 18); co((a + b) / 2, y1, b - a, 10); co((a + b) / 2, y0 - 8, b - a, 8);
    W.windows.push({ ax, t: tm, a, b, y0, y1, dir }); };
  win("kitchen", "x", -584, -560, -520, -300, 185, 330, 1, 1); win("kitchen", "z", -664, -640, -190, -60, 130, 330, 1, 0); win("living", "z", -664, -640, 170, 400, 130, 330, 1, 1); win("kids", "z", 640, 664, -400, -200, 130, 330, -1, 1); win("living", "x", 560, 584, 190, 500, 130, 330, -1, 2);

  /* ---------- vrata ---------- */
  W.doors = [];
  /* krilo vrat v lastni skupini; tečaj v (hx, hz), širina w, odprtost 0..1 → kot */
  const door = (id, rm, hx, hz, w, h, y, a0, a1, paint, open = 1) => {
    const b = new Bld(S, 90 + W.doors.length); b.room = rm; const g = new THREE.Group(); g.position.set(hx, y, hz); W.root.add(g); const so = { t: 0 }; void so; paint(b, w, h); b.build(g); for (const m of g.children) { m.matrixAutoUpdate = false; }
    const s = S.box(hx, y + h / 2, hz, w / 2, h / 2, 2, 0, 0, 0, "wood"), D = { id, x: hx, z: hz, w, open: -1, a0, a1, group: g, solid: s, set(k) { k = clamp(k, 0, 1); if (Math.abs(k - D.open) < 1e-3) return; D.open = k; const a = lerp(a0, a1, k), c = Math.cos(a), n = Math.sin(a); g.rotation.y = a; g.updateMatrixWorld(true); S.move(s, hx + c * w / 2, y + h / 2, hz - n * w / 2, a); W.shadowDirty = true; } }; W.doors.push(D); D.set(open); return D;
  };
  const leaf = (c, c2, glass) => (b, w, h) => { const t = 4; b.rb(M.paint, w / 2, 0, 0, w, h, t, c, { r: 0.8, col: false }); for (const [y0, y1] of glass ? [[14, 110], [122, h - 14]] : [[14, 104], [116, h - 86], [h - 74, h - 14]]) { const gl = glass && y0 > 100; for (const sgn of [-1, 1]) { b.rb(M.paint, w / 2, y0, sgn * 2, w - 30, y1 - y0, 1.6, c2, { r: 0.8, col: false }); if (gl) b.rb(M.dark, w / 2, y0 + 4, sgn * 2.7, w - 38, y1 - y0 - 8, 0.6, "#8fb2b8", { r: 0.2, col: false }); else b.rb(M.paint, w / 2, y0 + 5, sgn * 2.6, w - 40, y1 - y0 - 10, 1.4, c, { r: 0.7, col: false }); } } for (const sgn of [-1, 1]) { b.lathe(M.metal, w - 9, 152, sgn * 2, [[4.2, 0], [4.2, 0.8], [2, 1.2], [1.3, 1.6], [1.3, 6]], "#cfa552", { rx: sgn * Math.PI / 2, col: false, seg: 18 }); b.tube(M.metal, [[w - 9, 152, sgn * 7.5], [w - 16, 152, sgn * 8.4], [w - 24, 151, sgn * 8]], 1.3, "#cfa552", {}); } };
  door("kuhinja", "kitchen", -129, -264, 122, 308, 3.4, -Math.PI / 2, -Math.PI / 2 + 1.72 + Math.PI * 0, leaf("#f1ead8", "#e6dcc4"), 0.92);
  door("otroska", "kids", 203, -16, 120, 308, 3.4, Math.PI / 2, Math.PI / 2 - 1.75, leaf("#f1ead8", "#e6dcc4"), 0.85);
  door("vhod", "hall", -94, -563, 128, 312, 3.2, 0, -1.45, leaf("#8c3f2e", "#7a3324", true), 0);
  /* za vhodnimi vrati sveta ni */
  S.box(-30, 160, -590, 80, 180, 4, 0, 0, 0, "wood", { wall: true });
  /* drsna steklena vrata na teraso: levo krilo stoji, desno drsi čez levo; spodaj loputa za psa in mačko */
  { const fr = (b, w, h, flap) => { const c = "#f6f1e4"; b.rb(M.paint, 4, 0, 0, 8, h, 5, c, { r: 0.9, col: false }); b.rb(M.paint, w - 4, 0, 0, 8, h, 5, c, { r: 0.9, col: false }); b.rb(M.paint, w / 2, h - 8, 0, w - 14, 8, 5, c, { r: 0.9, col: false }); if (flap) { b.rb(M.paint, 15, 0, 0, 16, 66, 5, c, { r: 0.8, col: false }); b.rb(M.paint, w - 15, 0, 0, 16, 66, 5, c, { r: 0.8, col: false }); b.rb(M.paint, w / 2, 60, 0, w - 14, 8, 5, c, { r: 0.8, col: false }); b.rb(M.plastic, w / 2, 3, 0, w - 48, 56, 0.7, "#6f8f95", { r: 0.3, col: false }); } else b.rb(M.paint, w / 2, 0, 0, w - 14, 12, 5, c, { r: 0.9, col: false }); b.rb(M.glass, w / 2, flap ? 67 : 11, 0, w - 14, h - (flap ? 74 : 18), 0.5, "#ffffff", { r: 0, col: false }); };
    B.room = "living"; frame("living", "x", 560, 584, -190, 10, 320, "#f6f1e4"); B.at(-190, 1, 568, 0, () => fr(B, 100, 318, false)); S.box(-140, 160, 568, 50, 159, 2.5, 0, 0, 0, "glass"); B.rb(M.metal, -90, -1, 572, 200, 2, 22, "#c9ced0", { r: 0.5 });
    const b = new Bld(S, 77); b.room = "living"; const g = new THREE.Group(); g.position.set(-90, 3.6, 576); W.root.add(g); fr(b, 100, 315, true); b.build(g); const mk = (x, y, w, h) => S.box(x, y, 576, w / 2, h / 2, 2.5, 0, 0, 0, "glass"), parts = [[50, 191, 100, 256], [11.5, 32, 23, 64], [88.5, 32, 23, 64]].map((p) => [p, mk(-90 + p[0], 3.6 + p[1], p[2], p[3])]);
    const D = { id: "terasa", x: -40, z: 572, w: 100, open: -1, group: g, solid: parts[0][1], set(k) { k = clamp(k, 0, 1); if (Math.abs(k - D.open) < 1e-3) return; D.open = k; g.position.x = -90 - k * 94; g.updateMatrixWorld(true); for (const [p, s] of parts) S.move(s, g.position.x + p[0], 3.6 + p[1], 576, 0); W.shadowDirty = true; } }; W.doors.push(D); D.set(1); W.windows.push({ ax: "x", t: 572, a: -186, b: 6, y0: 4, y1: 312, dir: -1 }); }

  /* ---------- stopnice (samo za okras; vrh je tema z vrati) ---------- */
  B.room = "hall"; const NS = 13, sh = HC / NS, sd = 392 / NS; for (let i = 0; i < NS; i++) { const z = -168 - (i + 0.5) * sd, y = i * sh; B.rb(M.oak, 134, y + sh - 3.2, z + 1.5, 112, 3.2, sd + 5, "#a87546", { r: 1, k: 2, grain: 0 }); B.rb(M.paint, 134, y, z + sd / 2 - 1.4, 112, sh - 3, 2.4, "#efe7d4", { r: 0.2 }); B.rb(M.plush, 134, y + sh - 0.1, z + 2.4, 66, 1.4, sd + 5.4, "#8a3436", { r: 0.7, k: 2 }); }
  { /* bočna stena stopnic in ograja */ const pts = [[0, 0], [0, 18]]; for (let i = 0; i < NS; i++) { pts.push([-i * sd, (i + 1) * sh - 3], [-(i + 1) * sd, (i + 1) * sh - 3]); } pts.push([-392, 0]); pts.reverse(); const M4 = new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(80, 0, -168); B.ext(M.paint, pts.map(([a, b]) => [a, b]), 3, "#ece1c6", { m: M4, b: 0, col: false }); for (let i = 0; i < NS; i++) S.box(78.5, (i + 1) * sh / 2, -168 - (i + 0.5) * sd, 1.5, (i + 1) * sh / 2, sd / 2, 0, 0, 0, "plaster");
    for (let i = 0; i < NS; i++) if (i % 1 === 0) { const z = -168 - (i + 0.5) * sd, y = (i + 1) * sh; if (y + 130 < HC + 160) B.lathe(M.paint, 83, y, z, [[1.6, 0], [1.6, 12], [2.6, 15], [1.5, 19], [1.2, 50], [1.9, 62], [1.4, 66], [1.4, 104]], "#f4eddc", { seg: 10, col: "cyl" }); } B.tube(M.oak, [[83, 134, -170], [83, 134 + HC * 0.5, -168 - 392 * 0.5], [83, 130 + HC, -560]], 3.6, "#8d5f36", { n: 24, col: true, cn: 1 });
    B.lathe(M.oak, 83, 0, -164, [[5, 0], [5, 30], [4, 34], [3.4, 70], [4.6, 118], [5, 122], [5, 134], [3, 137], [5.6, 142], [6, 147], [4, 152], [0.01, 154]], "#8d5f36", { col: "cone" }); B.rb(M.paint, 134, HC, -558, 90, 190, 3, "#5a5148", { r: 0.5 }); }

  /* ---------- streha in pročelje ---------- */
  B.room = "yard"; const rx = 700; for (const s of [-1, 1]) { const L = 700, a = 0.5; B.rb(M.clay, 0, 0, 0, 1, 1, 1, "#fff", { r: 0, col: false }); B.at(0, HC + 14, s * 632, 0, () => { for (let i = 0; i < 4; i++) B.rb(M.clay, 0, i * L / 4 * Math.sin(a) - 2, -s * (i + 0.5) * L / 4 * Math.cos(a) + s * 8, rx * 2, 12, L / 4 + 12, ["#a4553c", "#9c5038", "#aa5a40", "#a05239"][i], { r: 3, rx: s * a, col: false }); }); } S.box(0, HC + 10, 0, 720, 4, 660, 0, 0, 0, "stone");
  B.rb(M.wall, 0, HC + 10, 0, 1328, 5, 1262, "#efe4cc", { r: 0, col: false }); B.rb(M.metal, 0, HC + 4, 648, 1412, 12, 13, "#8d5a3c", { r: 5, k: 3, col: false }); for (const [a, b, h] of [[-665, -196, 46], [-196, 16, 33], [16, 665, 46]]) B.rb(M.stone, (a + b) / 2, -34, 586.5, b - a, h, 5, "#9b9385", { r: 0.8 });
  for (const x of [-655, 655]) B.tube(M.metal, [[x, HC, 645], [x, HC - 30, 640], [x, HC - 52, 596], [x, 200, 594], [x, 0, 594], [x, -6, 602]], 5, "#8d5a3c", { col: true, n: 20 });
}
