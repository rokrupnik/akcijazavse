/* ===========================================================
   BOLHA — junakinja: s strani stisnjeno telo iz prekrivajočih se
   hitinastih ploščic, močne skakalne noge, ščetine in velike oči.
   Merilo: odrasla bolha je dolga približno 1 enoto.
   =========================================================== */
import { THREE, TAU, lerp, clamp, smooth, damp, rnd, Skin, V3, C, mix, n3, rng, eyes, face, AN, one, two, shade, tint, put, L, snov, at, on, sheet, band, ball, tpl, make, bugLeg, solveLeg, clay, prop } from "./m-kit.js";
const { sin, cos, abs, min, max, hypot, sqrt, PI, floor } = Math;

export const FLEA_SKINS = [
  { n: ["Jantarna", "Amber"], c: "#d97a1e", top: "#a94e10", side: "#d1761f", edge: "#5a2208", low: "#efb36a", leg: "#bd651c", eye: ["#4a9a3c", "#173f14"], scarf: "#2f8fe6" },
  { n: ["Rubinasta", "Ruby"], c: "#b2442a", top: "#6f2412", side: "#9c3f22", edge: "#36100a", low: "#e39a70", leg: "#86331b", eye: ["#e0a02a", "#6b3b06"], scarf: "#ffcc33" },
  { n: ["Medena", "Honey"], c: "#f0b93a", top: "#cf942a", side: "#eab84c", edge: "#7d4a0e", low: "#fbe5a9", leg: "#d9a03a", eye: ["#3f8fd6", "#123a6b"], scarf: "#e8433f" },
  { n: ["Slivova", "Plum"], c: "#8d5aa8", top: "#5d3a63", side: "#8a5a80", edge: "#2c152f", low: "#dfb3bd", leg: "#784a6c", eye: ["#8a5ad0", "#2f1560"], scarf: "#3fcf9a" },
];
/* obris telesa: u 0 (vrat) … 1 (zadek) → z, sredina y, polmer po višini, polmer po širini */
const PZ = [[0, -0.27, 0.465, 0.135, 0.1], [0.1, -0.2, 0.485, 0.19, 0.122], [0.22, -0.115, 0.505, 0.237, 0.143], [0.36, -0.01, 0.527, 0.282, 0.163], [0.5, 0.1, 0.537, 0.308, 0.174], [0.64, 0.21, 0.53, 0.302, 0.172], [0.78, 0.325, 0.508, 0.26, 0.153], [0.9, 0.425, 0.478, 0.185, 0.115], [1, 0.505, 0.45, 0.075, 0.055]];
const prof = (u) => { u = clamp(u, 0, 1); let i = 0; while (i < PZ.length - 2 && u > PZ[i + 1][0]) i++; const a = PZ[max(i - 1, 0)], b = PZ[i], c = PZ[i + 1], d = PZ[min(i + 2, PZ.length - 1)], t = (u - b[0]) / (c[0] - b[0]); return [1, 2, 3, 4].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)); };
/* točka na obodu: a = 0 zgoraj, ±π spodaj; k = napihnjenost */
const ringP = (u, a, k) => { const [z, y, ry, rx] = prof(u), c = cos(a), s = sin(a), e = c > 0 ? 1 + 0.05 * c ** 6 : 1; return V3(s * rx * k, y + c * ry * k * e, z); };

function fleaSkin(k, old, pest) {
  const Q = FLEA_SKINS[k], gy = old ? 0.42 : 0, G = (c) => (gy ? shade(c, gy, "#a39c94") : c), top = G(Q.top), side = G(Q.side), edge = G(Q.edge), low = G(Q.low), leg = G(Q.leg), HC = [0, 0.475, -0.39], h = (x, y, z) => [x, HC[1] + y, HC[2] + z];
  const tips = { fR: [0.215, 0.012, -0.475], mR: [0.31, 0.012, -0.1], hR: [0.285, 0.012, 0.56] };
  const S = new Skin({ root: [null, 0, 0, 0], th: ["root", 0, 0.42, -0.05], ab1: ["th", 0, 0.5, 0.05], ab2: ["ab1", 0, 0.5, 0.19], ab3: ["ab2", 0, 0.49, 0.34], head: ["th", 0, 0.465, -0.26], mou: ["head", ...h(0, -0.075, -0.17)], pro: ["head", ...h(0, -0.125, -0.115)], lidR: ["head", ...h(0.08, 0.03, -0.13)], browR: ["head", ...h(0.08, 0.13, -0.12)],
    anAR: ["head", ...h(0.06, 0.155, -0.05)], anBR: ["anAR", ...h(0.1, 0.27, -0.1)], sc1: ["th", 0.09, 0.5, -0.2], sc2: ["sc1", 0.12, 0.47, -0.08], sc3: ["sc2", 0.13, 0.44, 0.03],
    fAR: ["th", 0.075, 0.345, -0.2], fBR: ["fAR", 0.2, 0.3, -0.31], fCR: ["fBR", 0.195, 0.085, -0.375], mAR: ["th", 0.09, 0.325, -0.06], mBR: ["mAR", 0.265, 0.33, -0.09], mCR: ["mBR", 0.265, 0.08, -0.06], hAR: ["th", 0.168, 0.34, 0.05], hBR: ["hAR", 0.292, 0.655, 0.29], hCR: ["hBR", 0.27, 0.12, 0.4] });
  S.later = []; S.sig = 0.03; S.scale = 0.7; S.chain("head", [["head"]], HC);
  /* ---- glava ---- */
  S.el("head", h(0, 0.02, 0.0), [0.15, 0.17, 0.168], 0.05).el("head", h(0, -0.045, -0.05), [0.118, 0.105, 0.125], 0.06).el("head", h(0.055, -0.06, -0.075), [0.062, 0.055, 0.06], 0.05).el("head", h(0, 0.085, -0.03), [0.115, 0.1, 0.12], 0.05).rc("head", h(0, -0.01, 0.08), h(0, -0.01, 0.16), 0.13, 0.1, 0.06);
  S.el("head", h(0.082, 0.032, -0.145), [0.07, 0.074, 0.05], 0.03, { sub: 1 });
  const er = pest ? 0.074 : 0.08, eC = eyes(S, h(0.074, 0.032, -0.115), [0.42, 0.1, -1], er, 0.42, { c: Q.eye[0], c2: Q.eye[1], pu: 0.5, ir: 0.92, w: "#fffdf6", lid: shade(side, 0.12, edge), rim: "#2a1208" });
  S.paint = (o, x, y, z, nx, ny, nz) => { const X = abs(x), Y = y - HC[1], Z = z - HC[2], w = n3(x * 16, y * 16, z * 16); put(o.a, side); mix(o.a, top, smooth(0.0, 0.16, Y + w * 0.02 + max(0, Z) * 0.4)); mix(o.a, low, smooth(0.02, -0.09, Y + X * 0.25) * smooth(0.06, -0.06, Z) * 0.92); mix(o.a, "#ff8f6a", smooth(0.05, 0.012, hypot(X - 0.098, Y + 0.052, Z + 0.11)) * 0.5);
    mix(o.a, edge, smooth(er * 1.28, er * 1.06, hypot(X - eC.x, y - eC.y, z - eC.z)) * smooth(-0.02, -0.06, Z) * 0.7); mix(o.a, "#ffffff", smooth(0.1, 0.18, Y) * smooth(0.02, -0.06, Z) * smooth(0.05, 0.0, X) * 0.12); o.gl = 0.62; o.fu = 0.45; o.lg = L.chitin; o.f = -1; o.b = shade(edge, 0); };
  S.mesh([-0.21, 0.25, -0.62, 0.21, 0.72, -0.12], 0.0115); S.later.forEach((f) => f());
  /* nasmeh: usta na svoji kosti */
  { const hit = (x, y, off) => { const p = S.hit([x, HC[1] + y, -0.9], [0, 0, 1]); return p.addScaledVector(S.nrm(p), off); }, W = one(S, "mou"), w = 0.058, tp = (x) => -0.072 + 7.2 * x * x, bt = (x) => -0.128 + 23.8 * x * x, nu = AN.LOW ? 8 : 20, nv = AN.LOW ? 3 : 8, b0 = S.o.p.length / 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const x = lerp(-w, w, i / nu), v = j / nv, y = lerp(tp(x), bt(x), v), p = hit(x, y, 0.0022), n = S.nrm(p), c = [...C("#5e1420")]; mix(c, "#2c070d", smooth(0.35, 0.8, 1 - abs(v - 0.4) * 2)); mix(c, "#f0747c", smooth(0.032, 0.012, hypot(x * 0.8, (y + 0.122) * 1.3))); S._v(p.x, p.y, p.z, n.x, n.y, n.z, c, c, -1, 0.35, 0, L.plain, W); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b0 + j * (nu + 1) + i; S.o.i.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1); }
    for (const [f, r] of [[tp, 0.0052], [bt, 0.0036]]) { const l = []; for (let i = 0; i <= 10; i++) { const x = lerp(-w * 1.04, w * 1.04, i / 10); l.push(hit(x, f(x), 0.002)); } S.tube(l, (t) => r * (0.55 + 0.7 * sin(t * PI)), shade(edge, 0.2), W, { n: 20, seg: 6, gl: 0.4, lg: L.plain }); }
    for (const s of [1, -1]) { const q = hit(s * w * 1.05, tp(w * 1.05) + 0.002, 0.001); ball(S, W, [q.x, q.y, q.z], 0.0068, shade(edge, 0.1), { gl: 0.4, seg: 8 }); } }
  /* sesalo: slamica, ki se ob ugrizu iztegne */
  S.tube([V3(...h(0, -0.1, -0.1)), V3(...h(0, -0.15, -0.125)), V3(...h(0, -0.215, -0.135))], (t) => lerp(0.02, 0.0075, t), (t) => shade(leg, t * 0.6, edge), "pro", { n: 6, seg: 9, gl: 0.6, lg: L.chitin, fu: 0.4 });
  for (const s of [1, -1]) S.tube([V3(...h(s * 0.03, -0.1, -0.11)), V3(...h(s * 0.042, -0.135, -0.15)), V3(...h(s * 0.03, -0.17, -0.165))], (t) => 0.013 * (1 - t * 0.6), leg, "head", { n: 5, seg: 7, gl: 0.6, lg: L.chitin, fu: 0.4 });
  /* tipalke s kijcem */
  for (const s of [1, -1]) { const n = s > 0 ? "R" : "L", a = V3(...h(s * 0.055, 0.14, -0.05)), b = V3(...h(s * 0.1, 0.27, -0.1)), c = V3(...h(s * 0.15, 0.36, -0.19)); S.tube([a, V3(...h(s * 0.07, 0.21, -0.06)), b], (t) => 0.0135 - 0.003 * t, (t) => shade(leg, 0.15 * t, edge), "anA" + n, { n: 6, seg: 8, gl: 0.6, lg: L.chitin, fu: 0.4 }); ball(S, "anB" + n, b.toArray(), 0.0125, edge, { gl: 0.6, seg: 8 }); S.tube([b, V3(...h(s * 0.125, 0.32, -0.14)), c], (t) => 0.0095 + 0.017 * smooth(0.45, 0.8, t) * sqrt(max(0, 1 - max(0, (t - 0.82) / 0.185) ** 2)), (t) => (floor(t * 9) % 2 && t > 0.45 ? shade(side, 0.1) : shade(leg, 0.35, edge)), "anB" + n, { n: 18, seg: 9, gl: 0.55, lg: L.chitin, fu: 0.3 }); }
  /* ---- jedro telesa pod ploščicami ---- */
  const Wb = (u) => { const z = prof(u)[0], a = smooth(0.0, 0.1, z), b = smooth(0.12, 0.26, z), c = smooth(0.28, 0.4, z); return [[S.bi.th, 1 - a], [S.bi.ab1, a * (1 - b)], [S.bi.ab2, b * (1 - c)], [S.bi.ab3, c]]; };
  { const nu = AN.LOW ? 12 : 22, na = AN.LOW ? 10 : 18, b0 = S.o.p.length / 3; for (let i = 0; i <= nu; i++) for (let j = 0; j < na; j++) { const u = i / nu, a = j / na * TAU, k = 0.915, p = ringP(u, a, u > 0.995 ? 0.3 : k), q = ringP(min(u + 0.02, 1), a, k).sub(ringP(max(u - 0.02, 0), a, k)), t = ringP(u, a + 0.05, k).sub(ringP(u, a - 0.05, k)), n = q.cross(t).normalize(); const c = shade(low, 0.45, edge); S._v(p.x, p.y, p.z, n.x, n.y, n.z, c, c, -1, 0.3, 0.6, L.chitin, Wb(u)); } for (let i = 0; i < nu; i++) for (let j = 0; j < na; j++) { const a = b0 + i * na + j, b = b0 + i * na + (j + 1) % na; S.o.i.push(a, a + na, b, b, a + na, b + na); } }
  /* ---- ploščice: hrbtne in trebušne, zadnji rob pokrije naslednjo ---- */
  const R = rng(9 + k), segs = [[-0.02, 0.15, 1.0], [0.1, 0.27, 1.0], [0.21, 0.4, 1.0], [0.33, 0.53, 1], [0.46, 0.66, 1], [0.59, 0.785, 1], [0.72, 0.89, 1], [0.835, 0.97, 1], [0.925, 1.0, 1]];
  const plate = (i, belly) => {
    const [u0, u1] = segs[i], nu = AN.LOW ? 6 : 13, na = AN.LOW ? 14 : belly ? 16 : 34, A = belly ? PI - 0.3 : 0, wd = belly ? 0.92 : [2.35, 2.3, 2.28, 2.24, 2.2, 2.2, 2.24, 2.35, 2.7][i], b0 = S.o.p.length / 3, bone = Wb((u0 + u1) / 2 + 0.02), th = i < 3;
    const P = (s, t) => { const a = belly ? PI + s * wd : s * wd, scal = belly ? 0 : -0.045 * smooth(0.55, 1, abs(s)) * (1 - u0 * 0.6) + 0.008 * cos(s * wd * 7), u = lerp(u0, u1, t) + t * scal, cu = t > 0.9 ? (t - 0.9) / 0.1 : 0, cs = max(0, abs(s) - 0.93) / 0.07, k = lerp(belly ? 0.9 : 0.925, belly ? 1.0 : 1.05, t ** 0.8) + 0.018 * sin(t * PI) - 0.05 * cu * cu - 0.05 * cs * cs; return ringP(u, a, k); };
    for (let r = 0; r <= nu; r++) for (let c = 0; c <= na; c++) { const t = (r / nu) ** 0.8, s = c / na * 2 - 1, p = P(s, t), dt = P(s, min(t + 0.02, 1)).sub(P(s, max(t - 0.02, 0))), ds = P(min(s + 0.02, 1), t).sub(P(max(s - 0.02, -1), t)), n = dt.cross(ds).normalize(); if (n.lengthSq() < 0.5) n.set(0, 0, 1); const a = abs(s) * wd, q = shade(belly ? low : side, 0), w = n3(p.x * 14 + i, p.y * 14, p.z * 14);
      if (!belly) { mix(q, top, smooth(1.5, 0.35, a + w * 0.25)); mix(q, low, smooth(1.75, 2.3, a) * 0.55); mix(q, "#ffd9a0", smooth(0.3, 0.6, t) * smooth(0.85, 0.7, t) * 0.13); } mix(q, edge, smooth(0.72, 0.97, t + w * 0.03) * (belly ? 0.35 : 0.72)); mix(q, edge, smooth(0.18, 0, t) * 0.45);
      const f = belly ? -1 : 0.055 - abs(hypot((t - 0.52) * 0.62, 0) + 0.0) - 1 + 0.94 * 0; S._v(p.x, p.y, p.z, n.x, n.y, n.z, q, q, f, 0.78, 0.5, L.chitin, bone); }
    for (let r = 0; r < nu; r++) for (let c = 0; c < na; c++) { const a = b0 + r * (na + 1) + c, b = a + na + 1; S.o.i.push(a, b, a + 1, a + 1, b, b + 1); }
    if (belly) return; /* ščetine po zadnjem robu */
    const nb = AN.LOW ? 6 : th ? 9 : 11; for (let j = 0; j < nb; j++) { const s = (j + 0.5) / nb * 2 - 1, p = P(s, 0.9), n = p.clone().sub(ringP(lerp(u0, u1, 0.9), 0, 0)).setZ(0).normalize(), l = (0.075 + 0.03 * R()) * (i > 6 ? 1.25 : 1), d = V3(0, -0.12, 1).addScaledVector(n, 0.42); S.tube([p.clone().addScaledVector(n, -0.006), p.clone().addScaledVector(d, l * 0.5).addScaledVector(n, l * 0.08), p.clone().addScaledVector(d, l)], (t) => 0.0052 * (1 - t * 0.86), (t) => shade(edge, 0.25 * (1 - t), "#000000"), bone, { n: 4, seg: 5, gl: 0.5, lg: L.plain, fu: 0 }); }
  };
  for (let i = segs.length - 1; i >= 0; i--) { plate(i, true); plate(i, false); }
  /* šop na zadku */
  for (let j = 0; j < 7; j++) { const a = (j / 6 - 0.5) * 2.4, p = V3(sin(a) * 0.035, 0.475 + cos(a) * 0.03, 0.49); S.tube([p, p.clone().add(V3(sin(a) * 0.03, 0.02 * cos(a), 0.05)), p.clone().add(V3(sin(a) * 0.055, 0.01, 0.11))], (t) => 0.0055 * (1 - t * 0.85), edge, "ab3", { n: 4, seg: 5, gl: 0.5, lg: L.plain, fu: 0 }); }
  /* ---- noge ---- */
  const seg3 = (a, b, r, c, bone, o = {}) => S.tube([a, a.clone().lerp(b, 0.5).add(V3(...(o.bow || [0, 0, 0]))), b], r, c, bone, { n: bone.startsWith("hA") ? 34 : 16, seg: AN.LOW ? 7 : 14, gl: 0.72, fu: 0.4, lg: L.chitin, flat: o.flat || 1, up: o.up });
  const spike = (p, d, l, bone, r = 0.0062) => S.tube([p, p.clone().addScaledVector(d, l * 0.55).add(V3(0, -l * 0.04, 0)), p.clone().addScaledVector(d, l).add(V3(0, -l * 0.16, 0))], (t) => r * (1 - t * 0.88), shade(edge, 0.2, "#000000"), bone, { n: 4, seg: 5, gl: 0.55, lg: L.plain, fu: 0 });
  for (const s of [1, -1]) for (const [n, fr, tr, big] of [["f", 0.046, 0.026, 0], ["m", 0.05, 0.027, 0], ["h", 0.118, 0.043, 1]]) {
    const N = s > 0 ? "R" : "L", b3 = (k) => { const b = S.bones[S.bi[n + k + N]]; return V3(b.x, b.y, b.z); }, A = b3("A"), B = b3("B"), Cc = b3("C"), E = V3(tips[n + "R"][0] * s, tips[n + "R"][1], tips[n + "R"][2]), ab = B.clone().sub(A).normalize(), bc = Cc.clone().sub(B).normalize(), lc = (t) => { const c = shade(leg, 0); mix(c, edge, smooth(0.86, 1, t) * 0.75 + smooth(0.12, 0, t) * 0.5); mix(c, low, 0.2 * sin(t * PI)); return c; }, fc = (t) => { const c = lc(t); if (big) mix(c, edge, 0.5 * smooth(0.55, 0.9, sin(t * 34)) * smooth(0.1, 0.25, t) * smooth(0.85, 0.7, t)); return c; };
    ball(S, n + "A" + N, A.toArray(), big ? [0.045, 0.066, 0.066] : [fr * 0.95, fr * 1.3, fr * 1.1], shade(side, 0.4, edge), { gl: 0.7, lg: L.chitin, fu: 0.4, seg: 14 });   // kolček
    seg3(A.clone().addScaledVector(ab, -0.01), B.clone().addScaledVector(ab, 0.012), (t) => fr * (0.62 + 0.62 * sin(clamp(t * 1.12 + 0.06, 0, 1) * PI) ** 0.75 * (1 - t * 0.38)) * (t > 0.94 ? sqrt(max(0, 1 - ((t - 0.94) / 0.062) ** 2)) : 1), fc, n + "A" + N, { bow: big ? [0, 0.012, -0.02] : [0, 0.008, 0], flat: big ? 0.62 : 0.85, up: V3(s, 0, 0) });
    ball(S, n + "B" + N, B.toArray(), tr * 0.98, shade(leg, 0.25, edge), { gl: 0.75, lg: L.chitin, fu: 0.3, seg: 12 });
    seg3(B, Cc, (t) => tr * (0.8 + 0.3 * sin(min(1, t * 1.4) * PI) + 0.26 * smooth(0.72, 1, t)), lc, n + "B" + N, { bow: big ? [0, 0, 0.018] : [s * 0.006, 0, 0] });
    /* trni na golenih */
    const back = big ? V3(0, 0.05, 1) : V3(s * 0.4, 0, 0.7), nt = big ? 5 : 3; for (let i = 0; i < nt; i++) for (const w of [-1, 1]) { const t = (i + 1) / nt, p = B.clone().lerp(Cc, t * 0.97), d = back.clone().addScaledVector(bc, 0.95).add(V3(w * 0.45, 0, 0)).normalize(); spike(p.addScaledVector(d, tr * 0.6), d, (big ? 0.085 : 0.052) * (0.8 + t * 0.4), n + "B" + N); }
    for (let i = 0; i < (big ? 4 : 2); i++) { const t = 0.35 + i * 0.17, p = A.clone().lerp(B, t), d = V3(s * 0.5, 0.2, big ? 0.8 : -0.4).addScaledVector(ab, 0.6).normalize(); spike(p.addScaledVector(d, fr * 0.7), d, 0.05, n + "A" + N, 0.005); }
    /* stopalce iz členkov, na koncu krempeljca */
    const m = big ? 5 : 4, cd = E.clone().sub(Cc); ball(S, n + "C" + N, Cc.toArray(), tr * 0.86, shade(leg, 0.3, edge), { gl: 0.7, seg: 10 }); for (let i = 0; i < m; i++) { const a = Cc.clone().addScaledVector(cd, i / m), b = Cc.clone().addScaledVector(cd, (i + 1.12) / m), r0 = tr * lerp(0.86, 0.5, i / m); a.y += 0.01 * sin(i / m * PI); b.y += 0.01 * sin((i + 1) / m * PI); if (i === m - 1) b.copy(E); S.tube([a, a.clone().lerp(b, 0.5), b], (t) => r0 * (0.72 + 0.42 * t) * (t > 0.96 ? 0.6 : 1), (t) => shade(leg, 0.15 + 0.5 * smooth(0.6, 1, t), edge), n + "C" + N, { n: 5, seg: 8, gl: 0.7, lg: L.plain, fu: 0 }); }
    for (const w of [-1, 1]) { const d = V3(cd.x, 0, cd.z).normalize(), sd = V3(-d.z, 0, d.x); S.tube([E.clone(), E.clone().addScaledVector(d, 0.022).addScaledVector(sd, w * 0.013).add(V3(0, 0.008, 0)), E.clone().addScaledVector(d, 0.036).addScaledVector(sd, w * 0.02).add(V3(0, -0.009, 0))], (t) => 0.0068 * (1 - t * 0.8), "#2a1006", n + "C" + N, { n: 4, seg: 5, gl: 0.6 }); }
  }
  /* starost: obrvi, brki in očala iz žice */
  if (old) for (const s of [1, -1]) { const n = s > 0 ? "R" : "L"; for (let i = 0; i < 9; i++) { const x = 0.03 + i * 0.0125, p = S.hit([s * x, HC[1] + 0.118 + 0.016 * sin(i / 8 * PI), -0.9], [0, 0, 1]); S.lock(p, V3(s * (0.4 + i * 0.09), 0.35 - i * 0.06, -0.55).normalize(), 0.055 + R() * 0.02, 0.0095, "#d9d4cc", "#ffffff", { nr: S.nrm(p), dr: 0.35, W: one(S, "brow" + n) }); }
    for (let i = 0; i < 9; i++) { const x = 0.012 + i * 0.007, p = S.hit([s * x, HC[1] - 0.052 - i * 0.0012, -0.9], [0, 0, 1]); S.lock(p, V3(s * (0.75 + i * 0.05), -0.5 + i * 0.05, -0.32).normalize(), 0.08 + R() * 0.03, 0.0098, "#dcd7cf", "#ffffff", { nr: S.nrm(p), dr: 0.3, W: one(S, "head") }); } }
  /* šal iz pletene niti */
  if (!pest) { const c = Q.scarf, c2 = tint(c, 0.75), y = 0.452, z = -0.245; S.add(new THREE.TorusGeometry(1, 0.3, AN.LOW ? 8 : 14, AN.LOW ? 20 : 44), at(0, y, z, 0.2, 0, 0, 0.139, 0.166, 0.13), "th", (p) => { const a = Math.atan2(p.y, p.x); return sin(a * 7) > 0.62 ? c2 : c; }, { fu: 1.1, lg: L.felt });
    ball(S, "th", [0.112, y + 0.045, z + 0.012], [0.036, 0.034, 0.036], c, { fu: 1.1, lg: L.felt });
    const p0 = V3(0.115, 0.5, -0.232), p3 = V3(0.15, 0.42, 0.11), cv = new THREE.CatmullRomCurve3([p0, V3(0.15, 0.515, -0.16), V3(0.165, 0.48, -0.05), p3]), wt = (v) => { const a = smooth(0.18, 0.42, v), b = smooth(0.5, 0.78, v); return [[S.bi.sc1, 1 - a], [S.bi.sc2, a * (1 - b)], [S.bi.sc3, b], [0, 0]]; };
    for (const [oy, len] of [[0, 1], [-0.045, 0.74]]) { sheet(S, (u, v) => wt(v * len), (u, v) => { const p = cv.getPoint(v * len); return V3(p.x + 0.006 * sin(v * 7) + (oy ? 0.012 : 0), p.y + oy * smooth(0, 0.3, v) + u * lerp(0.02, 0.036, sqrt(v)), p.z); }, 6, 18, 0.0085, (u, v) => ((v > 0.66 && v < 0.74) || (v > 0.82 && v < 0.9) ? c2 : c), { fu: 1.1, lg: L.felt }); const e = cv.getPoint(len); for (let i = 0; i < 6; i++) { const q = V3(e.x + (oy ? 0.012 : 0), e.y + oy + (i / 5 * 2 - 1) * 0.031, e.z); S.tube([q, q.clone().add(V3(0.002, -0.004, 0.018)), q.clone().add(V3(0, -0.012, 0.036))], () => 0.0042, i % 2 ? c2 : c, wt(len), { n: 3, seg: 5, fu: 0.8, lg: L.felt }); } } }
  S.info = { mouth: h(0, -0.21, -0.135), tips: Object.fromEntries(Object.entries(tips).flatMap(([n, p]) => [[n, p], [n[0] + "L", [-p[0], p[1], p[2]]]])), lo: 1.05, lc: -0.75, old, pest }; return S;
}
const fleaMat = () => snov("bolha", { rel: 0.8, d: 0.45, rim: 0.9, rough: 0.8, sss: 0.5, env: 1 });
const fleaT = (k, old, pest) => { const t = tpl("bolha" + k + (old ? "s" : "") + (pest ? "m" : ""), () => fleaSkin(k, old, pest), fleaMat()); if (!t.legs) t.legs = ["fR", "mL", "hR", "fL", "mR", "hL"].map((n) => { const l = bugLeg(t, n), b = t.bs[t.bi.th]; l.A0 = l.A.clone().sub(V3(b.x, b.y, b.z)); return l; }); return t; };

/* zvezdice, ki krožijo nad omotično glavo */
function starGeo() { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + PI / 2, r = i % 2 ? 0.032 : 0.07; s[i ? "lineTo" : "moveTo"](cos(a) * r, sin(a) * r); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 2, steps: 1 }).translate(0, 0, -0.007); }
let sg = null, smat = null;
function stars() { sg = sg || starGeo(); smat = smat || new THREE.MeshStandardMaterial({ color: "#ffd23a", emissive: "#ffb400", emissiveIntensity: 0.75, roughness: 0.35 }); const g = new THREE.Group(); for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(sg, smat); m.userData.shared = true; g.add(m); } g.visible = false; return g; }
/* odrasla bolha; o: skin 0..3, young, old, scarf: false (brez šala samo pri mladičih) */
export function flea(o = {}) {
  const k = ((o.skin || 0) % 4 + 4) % 4, s = o.size || (o.young ? 0.74 : o.old ? 0.97 : 1), m = make("flea", fleaT(k, !!o.old, !!o.baby), s, { r: 0.3 * s, h: 0.8 * s, len: s, skin: k, young: !!o.young, old: !!o.old, baby: !!o.baby }), u = m.userData;
  u.headS = o.baby ? 1.34 : o.young ? 1.17 : 1; u.stars = stars(); u.stars.scale.setScalar(s); m.add(u.stars); u.hold = new THREE.Object3D(); u.hold.position.set(0, 0.9 * s, -0.06 * s); m.add(u.hold); return m;
}
export const babyFlea = (o = {}) => flea({ size: 0.42, ...o, baby: true, young: true });

/* ---------- gibanje ---------- */
const P4 = new THREE.Matrix4(), tip = V3(), up = V3(), toe = V3(), ONE1 = V3(1, 1, 1), eu = new THREE.Euler(0, 0, 0, "YXZ"), qq = new THREE.Quaternion(), tmp = V3();
const ACT = ["bite", "sleep", "squash", "dizzy", "dance", "carry", "hurt", "wave", "eat", "talk", "clean", "sit", "cling"], pul = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t));
const REST = { f: [0.215, -0.475], m: [0.31, -0.1], h: [0.285, 0.56] }, PH = { fR: 0, mL: 0.04, hR: -0.05, fL: 0.5, mR: 0.54, hL: 0.45 };
export function animateFlea(m, s = {}, dt = 0.016) {
  const u = m.userData, T = u.T, B = u.B, sc = u.sc; dt = min(dt, 0.05); let A = u.A; if (!A) A = u.A = { t: rnd(0, 50), ph: Math.random(), v: 0, tu: 0, ch: 0, air: 0, vy: 0, look: 0, lp: 0, al: 0, sq: 0, sv: 0, w: {}, at: {}, fill: 0, bl: rnd(0.5, 4), bk: 0, ef: 1, es: 1, et: 0, wasAir: 0, lastVy: 0, idle: rnd(3, 8), idk: "", idt: 0, gx: 0, gy: 0, gt: 1, s1: [0, 0, 0], s2: [0, 0, 0], tm: 0, an: [0, 0, 0, 0] };
  A.t += dt; const t = A.t, act = s.act || "", v = (s.v || 0) / sc; A.v = damp(A.v, v, 14, dt); A.tu = damp(A.tu, s.turn || 0, 10, dt); A.ch = damp(A.ch, s.charge || 0, s.charge ? 16 : 26, dt); A.look = damp(A.look, clamp(s.look || 0, -1.1, 1.1), 8, dt); A.lp = damp(A.lp, clamp(s.lookP || 0, -0.8, 0.8), 8, dt); A.al = damp(A.al, s.alert || 0, 8, dt); A.fill = damp(A.fill, s.fill || 0, 3, dt);
  /* pristanek: telo se vda in odskoči */
  if (s.air) { A.lastVy = s.vy || 0; } if (A.wasAir && !s.air) A.sv -= clamp(abs(A.lastVy) * 0.055, 0.6, 3.2); if (!A.wasAir && s.air && (s.vy || 0) > 0) A.sv += 1.6; A.wasAir = !!s.air; A.air = damp(A.air, s.air ? 1 : 0, s.air ? 20 : 24, dt); A.vy = damp(A.vy, clamp((s.vy || 0) / 16, -1, 1), 10, dt);
  for (let i = 0, n = 3, h = dt / n; i < n; i++) { A.sv += (-A.sq * 420 - A.sv * 17) * h; A.sq += A.sv * h; } A.sq = clamp(A.sq, -0.42, 0.3);
  if (act !== A.act) { A.act = act; A.tm = 0; } A.tm += dt;
  /* mirovanje: čiščenje tipalk, pogled naokoli */
  const calm = !act && abs(v) < 0.05 && !s.air && !(s.charge > 0.02) && !(s.alert > 0.3); if (calm) { A.idle -= dt; if (A.idle < 0) { A.idk = A.idk ? "" : Math.random() < 0.6 ? "clean" : "sit"; A.idle = A.idk ? rnd(1.8, 3) : rnd(4, 11); } } else { A.idk = ""; A.idle = max(A.idle, 2.5); }
  A.gt -= dt; if (A.gt < 0) { A.gt = rnd(0.7, 2.6); A.gx = calm ? rnd(-0.55, 0.55) : rnd(-0.12, 0.12); A.gy = rnd(-0.14, 0.12); } A.g1 = damp(A.g1 || 0, A.gx, 7, dt); A.g2 = damp(A.g2 || 0, A.gy, 7, dt);
  const cur = act || A.idk; for (const k of ACT) { const on = k === cur; if (on || A.w[k]) { A.w[k] = damp(A.w[k] || 0, on ? 1 : 0, k === "sleep" ? 5 : k === "squash" ? 40 : 14, dt); if (!on && A.w[k] < 0.004) A.w[k] = 0; } } const W = (k) => A.w[k] || 0;
  const q = s.at !== undefined && s.at !== null && act ? s.at : min(1, A.tm / ({ squash: 1.5, hurt: 0.5 }[act] || 1)), ch = A.ch, air = A.air, r = A.vy * 0.5 + 0.5, w = { ...A.w };
  /* ---- telo ---- */
  let y = 0, z = 0, x = 0, pit = 0, rol = 0, yaw = 0, hp = 0, hy = A.look + A.g1 * (1 - air), hr = 0, lid = 0, mo = 0.42, pr = 0.35, ap = 0, ab = 0, sy = 1 + A.sq, sx = 1 - A.sq * 0.55; const br = sin(t * 2.6), walk = smooth(0.05, 0.8, abs(A.v) + abs(A.tu) * 0.25) * (1 - air), rest = max(W("sleep"), W("squash"));
  const be = 0.56, Sr = lerp(0.3, 0.62, smooth(0, 5, abs(A.v))), fr = max(abs(A.v), min(abs(A.tu) * 0.3, 1.6)) * be / Sr; A.ph = (A.ph + fr * dt * (A.v < -0.03 ? -1 : 1) + 1) % 1; const Sl = fr > 1e-3 ? A.v * be / fr : 0, Tl = fr > 1e-3 ? clamp(A.tu * be / fr, -0.7, 0.7) : 0;
  y += 0.006 * br + 0.014 * cos(A.ph * 2 * TAU) * walk; rol += 0.035 * sin(A.ph * TAU) * walk - clamp(A.tu * A.v * 0.012, -0.14, 0.14); yaw += 0.04 * cos(A.ph * TAU) * walk; hp += A.lp + A.g2 * 0.6 + 0.03 * sin(A.ph * 2 * TAU + 1) * walk; ab += 0.03 * sin(t * 1.7); pit -= 0.03 * walk * smooth(1, 6, abs(A.v));
  y -= 0.17 * ch; z += 0.09 * ch; pit += 0.24 * ch + 0.008 * sin(t * 71) * ch * ch; x += 0.006 * sin(t * 83) * ch * ch; hp += 0.1 * ch; lid = max(lid, 0.22 * ch); ab -= 0.2 * ch; mo = lerp(mo, 0.12, ch);
  pit += air * (0.42 * A.vy - 0.05); hp += air * (-0.2 * A.vy); ab += air * 0.14 * A.vy; mo = lerp(mo, 0.95, air * 0.85); y += 0.05 * air;
  if (W("bite")) { const k = w.bite, p = sin(t * 9); pit -= 0.34 * k; y -= 0.05 * k; z -= 0.05 * k; hp -= 0.5 * k + 0.02 * p * k; lid = max(lid, 0.62 * k); pr = lerp(pr, 1.45 + 0.05 * p, k); mo = lerp(mo, 0.1, k); hy *= 1 - k; ab += 0.12 * k; }
  if (W("eat")) { const k = w.eat, c = sin(t * 13); hp -= (0.28 + 0.05 * c) * k; mo = lerp(mo, 0.35 + 0.5 * max(0, c), k); lid = max(lid, 0.3 * k); }
  if (W("talk")) mo = lerp(mo, 0.35 + 0.55 * abs(sin(t * 8.3) * sin(t * 3.1 + 1)), w.talk), hp += 0.05 * sin(t * 4) * w.talk, hr += 0.08 * sin(t * 2.3) * w.talk;
  if (W("sleep")) { const k = w.sleep, b = sin(t * 1.25); y -= 0.215 * k; pit -= 0.04 * k; hp -= (0.3 + 0.03 * b) * k; hr += 0.2 * k; hy = lerp(hy, 0.35, k); lid = max(lid, 1.3 * k); mo = lerp(mo, 0.12 + 0.12 * max(0, b), k); ab -= 0.1 * k; sy *= 1 + 0.03 * b * k; sx *= 1 - 0.015 * b * k; rol += 0.06 * k; }
  if (W("clean")) { const k = w.clean; hp -= 0.12 * k; hr += 0.22 * k * sin(t * 1.4); lid = max(lid, 0.5 * k); pit += 0.06 * k; }
  if (W("sit")) { const k = w.sit; pit += 0.26 * k; y -= 0.055 * k; hp -= 0.12 * k; hy += 0.5 * k * sin(t * 0.9); mo = lerp(mo, 0.6, k); }
  if (W("wave")) { const k = w.wave; pit += 0.34 * k; y += 0.02 * k; hp -= 0.16 * k; hr += 0.14 * k * sin(t * 5); mo = lerp(mo, 1, k); rol += 0.04 * k * sin(t * 5); }
  if (W("carry")) { const k = w.carry; y -= 0.035 * k; pit += 0.06 * k; hp -= 0.05 * k; mo = lerp(mo, 0.2, k); }
  if (W("cling")) { const k = w.cling; y -= 0.09 * k; }
  if (W("dance")) { const k = w.dance, b = t * TAU * 1.05, h = abs(sin(b)); y += (0.17 * h - 0.05) * k; pit += (0.5 + 0.08 * sin(b * 2)) * k; hp -= 0.18 * k; rol += 0.22 * sin(b) * k; yaw += 0.4 * sin(b * 0.5) * k; hr -= 0.28 * sin(b) * k; hp -= 0.1 * k; mo = lerp(mo, 1, k); lid = max(lid, 0.25 * k); sy *= 1 + 0.07 * (h - 0.5) * k; ab += 0.18 * sin(b * 2) * k; }
  if (W("dizzy")) { const k = w.dizzy; rol += 0.17 * sin(t * 3.3) * k; pit += 0.11 * cos(t * 3.3) * k; hr += 0.4 * sin(t * 3.3 - 0.8) * k; hy = lerp(hy, 0.4 * cos(t * 3.3 - 0.8), k); lid = max(lid, (0.42 + 0.2 * sin(t * 2.1)) * k); mo = lerp(mo, 0.3, k); y -= 0.05 * k; x += 0.04 * sin(t * 3.3) * k; }
  if (W("hurt")) { const k = w.hurt * pul(q, 0, 0.12, 0.45, 1); z += 0.16 * k; pit += 0.25 * k; hp -= 0.3 * k; lid = max(lid, 1.1 * k); mo = lerp(mo, 0.9, k); }
  let flat = 0; if (W("squash")) { const k = w.squash, d = smooth(0, 0.05, q) * (1 - smooth(0.42, 0.56, q)), wob = smooth(0.5, 0.56, q) * Math.exp(-(q - 0.5) * 7) * sin((q - 0.5) * 46) * 0.42; flat = d * k; sy *= lerp(1, lerp(1, 0.13, d) + wob, k); sx *= lerp(1, lerp(1, 1.62, d) - wob * 0.5, k); lid *= 1 - d; mo = lerp(mo, 1.1, d * k); hy *= 1 - d; hp *= 1 - d; }
  const rt = B.root; rt.scale.set(sx, max(sy, 0.05), sx); const th = B.th; th.position.set(x, 0.42 + y, -0.05 + z); th.rotation.set(pit, yaw, rol);
  /* zadek: trebuh se polni, ob sesanju po njem teče val */
  const F = A.fill, bw = W("bite"), wv = (k) => 1 + 0.035 * br * 0.4 + bw * 0.055 * sin(t * 9 - k * 1.3); B.ab1.rotation.set(ab * 0.5, 0, 0); B.ab2.rotation.set(ab * 0.6, 0, 0); B.ab3.rotation.set(ab * 0.7, 0, 0); { const a = (1 + 0.1 * F) * wv(0), b = (1 + 0.13 * F) * wv(1) / wv(0), c = (1 - 0.05 * F) * wv(2) / wv(1); B.ab1.scale.set(a * (1 + 0.12 * F), a, 1 + 0.03 * F); B.ab2.scale.set(b, b, 1 + 0.04 * F); B.ab3.scale.set(c, c, 1); }
  B.head.rotation.set(hp, hy, hr); B.head.scale.setScalar(u.headS); B.mou.scale.set(lerp(0.9, 1.05, mo) * (1 - 0.25 * smooth(0.6, 1, mo) * W("squash")), max(0.1, mo), 1); B.pro.scale.set(1, pr, 1); for (const n of ["R", "L"]) B["brow" + n].rotation.set(0, 0, (n === "R" ? 1 : -1) * (0.15 * W("dizzy") - 0.25 * ch)), B["brow" + n].position.y = B["brow" + n].userData.y0 ??= B["brow" + n].position.y;
  /* tipalke na vzmeti */
  const acc = clamp((A.v - (A.pv ?? A.v)) / dt, -60, 60); A.pv = A.v; for (let i = 0; i < 2; i++) { const g = -0.012 * acc + 0.5 * A.vy * air - 0.35 * ch * (i ? 0.6 : 1) + 0.9 * W("sleep") * (i ? 0.3 : 0.6) - 0.3 * A.al; A.an[i * 2 + 1] += ((g - A.an[i * 2]) * (i ? 150 : 210) - A.an[i * 2 + 1] * (i ? 9 : 12)) * dt; A.an[i * 2] = clamp(A.an[i * 2] + A.an[i * 2 + 1] * dt, -1.1, 1.1); }
  for (const sd of [1, -1]) { const n = sd > 0 ? "R" : "L", tw = 0.13 * sin(t * 2.1 + sd) + 0.07 * sin(t * 5.3 + sd * 2), cl = W("clean") * (sin(t * 1.4) * sd > 0 ? 1 : 0.2); B["anA" + n].rotation.set(A.an[0] * 0.7 + tw * 0.6 - 0.75 * cl, 0, -sd * (0.12 * sin(t * 1.3 + sd) + 0.25 * W("sleep"))); B["anB" + n].rotation.set(A.an[2] * 0.9 + tw - 0.7 * cl + 0.25 * sin(t * 26) * A.al * 0.2, 0, -sd * 0.15 * sin(t * 1.9)); }
  /* šal vihra za bolho */
  { const f = clamp(abs(A.v) * 0.12 + air * 0.8, 0, 1), sw = (i) => (0.1 + 0.3 * f) * sin(t * (3 + 9 * f) - i * 1.1); A.s1[0] = damp(A.s1[0], lerp(-0.5, 0.12, f) + air * 0.55 * A.vy - pit, 9, dt); B.sc1.rotation.set(A.s1[0] + sw(0) * 0.3, 0.12 + sw(0) * 0.5 + A.tu * 0.05, 0); B.sc2.rotation.set(lerp(-0.45, 0, f) + sw(1) * 0.4, sw(1) * 0.8 - 0.08, 0); B.sc3.rotation.set(lerp(-0.2, 0, f) + sw(2) * 0.6, sw(2) * 1.1, 0); if (W("sleep")) B.sc1.rotation.x += 0.35 * W("sleep"); }
  /* ---- noge ---- */
  P4.compose(th.position, qq.setFromEuler(eu.set(pit, yaw, rol)), ONE1); const cos1 = clamp(1 - rest, 0, 1), cr = W("cling") * 0.14, da = W("dance"), hld = W("carry"), up2 = max(W("wave"), W("sit"), da);
  for (const l of T.legs) {
    const n = l.n[0][0], sd = l.sd, R0 = REST[n], nm = n + (sd > 0 ? "R" : "L"); let px = R0[0] * sd * (1 + cr), pz = R0[1] * (1 + cr * 0.4), py = 0.012; const p = (A.ph + PH[nm] + 2) % 1, sw = p > be, a = sw ? (p - be) / (1 - be) : p / be, k = sw ? 0.5 - a * a * (3 - 2 * a) : a - 0.5; const an = -Tl * k * -1 * -1, c = cos(an), sn = sin(an), rx = px * c + pz * sn, rz = -px * sn + pz * c; px = lerp(px, rx, walk); pz = lerp(pz, rz + Sl * k, walk); if (sw) py += (n === "h" ? 0.075 : 0.1) * sin(a * PI) * walk * (0.6 + 0.4 * smooth(0, 3, abs(A.v)));
    up.set(sd * (n === "h" ? 0.35 : 0.75), 1, n === "f" ? -0.25 : n === "h" ? 0.25 : 0); toe.set(sd * 0.25, -0.35, n === "h" ? 0.9 : n === "f" ? -0.9 : -0.1);
    if (n === "h") { px += sd * 0.03 * ch; pz -= 0.05 * ch; }
    /* v zraku: odriv z iztegnjenimi zadnjimi nogami, nato noge naprej za pristanek */
    if (air > 0.003) { const U = n === "h" ? [0.17, -0.42, 0.86] : n === "m" ? [0.3, 0.12, 0.2] : [0.17, 0.3, -0.5], D = n === "h" ? [0.36, -0.02, 0.5] : n === "m" ? [0.44, 0.02, -0.16] : [0.28, 0.04, -0.62], fl = 0.03 * sin(t * 17 + sd + (n === "m" ? 2 : 0)); px = lerp(px, sd * lerp(D[0], U[0], r), air); py = lerp(py, lerp(D[1], U[1], r) + fl, air); pz = lerp(pz, lerp(D[2], U[2], r), air); toe.lerp(tmp.set(sd * 0.1, -0.6, n === "h" ? 1 : -0.4), air); }
    let e = 0; if (n === "f") {
      if (W("clean")) { const g = w.clean, o = sin(t * 11 + sd); e = g; px = lerp(px, sd * (0.075 + 0.02 * o), g); py = lerp(py, 0.62 + 0.1 * o, g); pz = lerp(pz, -0.6, g); }
      if (W("eat")) { const g = w.eat, o = sin(t * 13); e = g; px = lerp(px, sd * 0.05, g); py = lerp(py, 0.3 + 0.03 * o, g); pz = lerp(pz, -0.62, g); }
      if (W("wave")) { const g = w.wave; if (sd > 0) { e = g; px = lerp(px, 0.34 + 0.1 * sin(t * 11), g); py = lerp(py, 0.83, g); pz = lerp(pz, -0.36, g); } else { px = lerp(px, sd * 0.16, g); py = lerp(py, 0.24, g); pz = lerp(pz, -0.45, g); } }
      if (W("sit")) { const g = w.sit; px = lerp(px, sd * 0.13, g); py = lerp(py, 0.2, g); pz = lerp(pz, -0.44, g); }
      if (da) { const b = t * TAU * 1.05; e = da; px = lerp(px, sd * 0.33 + 0.08 * sin(b), da); py = lerp(py, 0.72 + 0.14 * sin(b * 2 + sd), da); pz = lerp(pz, -0.42, da); }
      if (hld) { e = hld; px = lerp(px, sd * 0.2, hld); py = lerp(py, 0.89, hld); pz = lerp(pz, -0.2, hld); }
      if (e) toe.lerp(tmp.set(sd * 0.1, 0.8, -0.5), e), up.lerp(tmp.set(sd, 0.1, -0.5), e);
    } else if (n === "m" && hld > 0.01 && walk < 0.99) { const g = hld * (1 - walk) * 0; px = lerp(px, sd * 0.2, g); }
    if (n === "m" && da) { const b = t * TAU * 1.05; py += da * 0.1 * max(0, sin(b + (sd > 0 ? 0 : PI))); }
    if (W("sleep")) { const g = w.sleep, f = n === "h" ? [0.25, 0.012, 0.2] : n === "m" ? [0.24, 0.012, -0.12] : [0.15, 0.012, -0.36]; px = lerp(px, sd * f[0], g); py = lerp(py, f[1], g); pz = lerp(pz, f[2], g); }
    if (flat > 0.01) { px = lerp(px, sd * (n === "m" ? 0.55 : 0.42), flat); pz = lerp(pz, n === "h" ? 0.62 : n === "f" ? -0.5 : 0, flat); }
    solveLeg(B, l, P4, tip.set(px, py, pz), up, toe.normalize());
  }
  /* zvezdice */
  const st = max(W("dizzy"), W("squash") * smooth(0.45, 0.6, q)); u.stars.visible = st > 0.03; if (u.stars.visible) { u.stars.position.set(x * sc, (0.88 + y) * sc, -0.34 * sc); u.stars.children.forEach((e, i) => { const a = t * 4.2 + i * TAU / 4; e.position.set(cos(a) * 0.27, 0.05 * sin(a * 2 + i), sin(a) * 0.27); e.rotation.set(0.2, t * 5 + i, 0); e.scale.setScalar(st * 0.9); }); }
  u.hold.position.y = (0.905 + 0.02 * cos(A.ph * 2 * TAU) * walk) * sc * sy;
  face(u, A, { lid: lid + (A.al > 0.4 ? -0.1 : 0), ear: 0 }, dt); u.stamp = (u.stamp || 0) + 1;
}
/* jajčece: biserna lupina, ki se tik pred izvalitvijo ziba */
export function egg(o = {}) { const m = prop("jajce", () => { const S = clay(), g = new THREE.SphereGeometry(1, 28, 20); S.add(g, at(0, 0.2, 0, 0, 0, 0, 0.165, 0.2, 0.165), "root", (p) => { const c = [...C("#fff6e6")]; mix(c, "#ffd9b8", smooth(0.3, -1, p.y) * 0.7); mix(c, "#e9b7c0", smooth(0.3, 0.8, n3(p.x * 3, p.y * 3, p.z * 3)) * 0.4); return c; }, { gl: 0.7, fu: 0.3, lg: L.chitin }); return S; }, fleaMat()), g = new THREE.Group(); g.add(m); Object.assign(g.userData, { kind: "egg", r: 0.17, h: 0.4, len: 0.34, m, t: Math.random() * 9 }); return g; }
