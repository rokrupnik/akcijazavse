/* ===========================================================
   ANDREJEV DNEVNIK ŽIVALI — jelen in telička, divji prašič in
   progasti mladič, gams in kozliček, kozorog, luskavec.
   =========================================================== */
import { THREE, TAU, lerp, clamp, smooth, damp, rnd, Skin, V3, C, mix, n3, rng, eyes, frame, isLeg, set, template, make, face, ACTS, POSE, poseAdd as add, poseFoot as foot, pulse, W1 } from "./kit.js";
import { animate } from "../levcek/animals.js";
import { ik, modelOf } from "./z-opice.js";
const { sin, cos, abs, min, max, hypot, PI, atan2, sqrt } = Math;
const rot = (y, z, a) => [y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)];

/* lastna gibanja teh vrst: isto dejanje iz data.js, druga drža */
Object.assign(POSE, {
  /* jelen ruka: vrat naprej in gor, gobec na široko, iz globokega izdiha */
  kRuka(q, t) { const c = (t * 0.23) % 1, i = pulse(c, 0, 0.1, 0.12, 0.2), o = pulse(c, 0.12, 0.22, 0.62, 0.74), v = sin(t * 34) * 0.016 * o; add({ nk: 0.06 * i - 0.24 * o, hd: -0.1 * i + 0.72 * o + v, jaw: 0.1 * i + 1.05 * o, y: -0.03 * o, pit: -0.05 * o, ch: 0.03 * i, ear: 0.75 * o, lid: 0.45 * o, tp: -0.2 * o, hyaw: 0.12 * sin(t * 0.6) }); foot(0, 0, -0.14); foot(1, 0, 0.06); },
  /* prašič rije: rilec v zemlji, z glavo dviga in odriva */
  kRije(q, t) { const c = (t * 0.62) % 1, p = pulse(c, 0.1, 0.45, 0.5, 0.72), w = sin(t * 13) * 0.05; add({ y: -0.05, pit: -0.1, z: -0.1 * p, gnd: 1, ghd: -0.14 + 0.42 * p + w * 0.5, hyaw: 0.3 * sin(t * 0.75) + w, hroll: 0.12 * sin(t * 1.9), jaw: 0.14 + 0.12 * sin(t * 10), ear: 0.25 * sin(t * 3.1), lid: 0.2, tp: -0.35 + 0.3 * sin(t * 6) }); foot(0, 0, -0.16, 0, 0, 0.05); foot(1, 0, 0.08, 0, 0, -0.05); foot(2, 0, 0.06); foot(3, 0, -0.1); },
  /* kozorog na skali: visoko dvignjena glava, počasi pogleda na vse strani */
  kGleda(q, t) { const l = sin(t * 0.42) + 0.3 * sin(t * 1.13); add({ nk: 0.2, hd: -0.12 + 0.03 * sin(t * 0.9), ch: 0.03, hyaw: 0.7 * clamp(l * 1.35, -1, 1), ear: -0.3 + 0.35 * max(0, sin(t * 1.7)), y: 0.02 }); foot(0, 0, -0.1); foot(1, 0, -0.02); },
});
/* leži: noge pod telesom, komolci ob boku; spi: brada na tleh, oči zaprte */
const lezi = (I) => { add({ y: (I.ly ?? -0.62) + 0.035, pit: 0.02, tp: 0.4, spl: 0.3 }); for (const i of [0, 1]) foot(i, 0.03, 0.04, 1.5, 1.4, 0); for (const i of [2, 3]) foot(i, 0.02, -0.36, 1.38, 1.25, (i === 2 ? 1 : -1) * 0.05); };
Object.assign(POSE, {
  kLezi(q, t, I) { lezi(I); add({ nk: -0.05 + 0.03 * sin(t * 0.7), hd: 0.06, hyaw: 0.35 * sin(t * 0.3), lid: 0.75 + 0.3 * sin(t * 0.45), ear: 0.1 + 0.2 * sin(t * 1.1), y: 0.012 * sin(t * 1.4) }); },
  kSpi(q, t, I) { lezi(I); add({ gnd: 1, ghd: I.spi ?? 0.9, hroll: 0.1, hyaw: 0.45, lid: 1.4, ear: 0.35, y: 0.016 * sin(t * 1.3) }); },
});
for (const k of ["kRuka", "kRije", "kGleda", "kLezi", "kSpi"]) if (!ACTS.includes(k)) ACTS.push(k);
/* pogon meša dejanja s hitrostjo 13–16/s, kar dolg vrat vrže v eni sličici; tu si vodimo počasnejše uteži (wm) in pogonu podtaknemo take, da po svojem koraku pride natanko do njih */
const alias = (map) => { const f = (m, s, dt) => {
  const I = m.userData.T.info, A = m.userData.A, a = map[s.act] || s.act || ""; dt = min(dt, 0.1);
  if (A) { const wm = A.wm || (A.wm = {}); for (const k of ACTS) { const T = k === a ? 1 : 0; if (!T && !wm[k]) { if (A.w[k]) A.w[k] = 0; continue; } let w = damp(wm[k] || 0, T, T ? 4.5 : 5, dt); if (!T && w < 0.006) w = 0; wm[k] = w; A.w[k] = w || T ? T + (w - T) * Math.exp((T ? (k === "sit" || k === "lie" || k === "sleep" ? 6 : 16) : 13) * dt) : 0; } }
  I.anim = null; try { animate(m, a === s.act ? s : { ...s, act: a }, dt); } finally { I.anim = f; } }; return f; };

/* ===========================================================
   PARKLJARJI: skupen trup v enotah višine pleč (pleča = 1)
   o: bw širina, bd globina, lt noge, hc sredina glave [y, z], hs velikost glave, tilt nagib, ml dolžina gobca, …
   =========================================================== */
function parkljar(o) {
  const H = o.hs, a = -(o.tilt ?? 0.45), hc = o.hc, h = (x, y, z) => { const q = rot(y, z, a); return [x * H, hc[0] + q[0] * H, hc[1] + q[1] * H]; }, h2 = (y, z) => h(0, y, z).slice(1), U = (x, y, z) => { const q = rot((y - hc[0]) / H, (z - hc[1]) / H, -a); return [x / H, q[0], q[1]]; }, R3 = (r) => r.map((v) => v * H);
  const bw = o.bw || 1, bd = o.bd || 1, lt = o.lt || 1, ml = o.ml || 1, by = o.by || 0, Z = (z) => -0.17 + (z + 0.17) * ml, sl = o.sl || 1, E = o.ear, n2 = o.nk2, el = E.l * H, ea = E.a, eb = h(0.085, 0.12, 0.07);
  const T = o.tail, D = { pel: [0.87, 0.38], sp1: [0.88, 0.08], chest: [0.85, -0.24], nk: [[0.92 + (o.nkY || 0), -0.4], n2], head: h2(-0.0, 0.11), hc, jaw: h2(-0.09, -0.06), jawE: h2(-0.14, Z(-0.66)), ear: eb, earE: [eb[0] + sin(ea) * el, eb[1] + cos(ea) * el, eb[2]], tail: T,
    sh: [0.092, 0.8, -0.33], elb: [0.1, 0.59, -0.245], wr: [0.09, 0.325, -0.275], fp: [0.088, 0.07, -0.288], hip: [0.088, 0.83, 0.4], kn: [0.118, 0.61, 0.255], hk: [0.094, 0.37, 0.505], hp: [0.094, 0.07, 0.445], rf: [0.078, 0.047, 0.0265, 0.024].map((v) => v * lt), rh: [0.105, 0.066, 0.0295, 0.024].map((v) => v * lt), cf: 0.0195 * lt, ch: 0.021 * lt, hoof: [0.0225 * lt, 0.04 * lt], split: 1, nw: 0.08, hw: 0.035 };
  const S = frame(D); S.later = [];
  /* trup */
  S.el("body", [0, 0.79 + by, -0.25], [0.125 * bw, 0.185 * bd, 0.2], 0.06).rc("body", [0, 0.795 + by, -0.17], [0, 0.805 + by * 0.5, 0.2], 0.18 * bd, 0.168 * bd * (o.bel || 1), 0.1, { sx: 0.84 * bw / bd }).el("body", [0, 0.855, 0.375], [0.122 * bw, 0.14, 0.165], 0.1);
  S.rc("body", [0, 0.86 + by, -0.34], [0, n2[0], n2[1] + 0.015], o.n1, o.n2, 0.09, { sx: 0.84 }).rc("body", [0, n2[0], n2[1] + 0.015], h(0, -0.02, 0.06), o.n2, o.n3 || o.n2 * 0.86, 0.035, { sx: 0.9 });
  if (o.hump) S.el("body", [0, 0.965, -0.22], [0.075, 0.075, 0.2], 0.09);
  S.el("fl", [0.09, 0.775, -0.28], [0.052 * lt, 0.135, 0.092], 0.07).el("hl", [0.085, 0.755, 0.355], [0.062 * lt, 0.18, 0.135], 0.11, { rot: [0.3, 0, 0] });
  /* glava v svojih merah: dolžina ≈ 1 */
  S.el("head", h(0, 0, 0), R3([0.17, 0.165, 0.205]), 0.06 * H, { rot: [a, 0, 0] }).rc("head", h(0, -0.025, -0.12), h(0, -0.062, Z(-0.6)), 0.145 * H, 0.094 * H * (o.mw || 1), 0.07 * H).el("head", h(0.068, -0.075, -0.06), R3([0.075, 0.115, 0.17]), 0.06 * H, { rot: [a, 0, 0] }).el("head", h(0, -0.062, Z(-0.655)), R3([0.099 * (o.mw || 1), 0.084, 0.075]), 0.035 * H, { rot: [a, 0, 0] });
  if (o.brow) S.el("head", h(0, 0.1, -0.06), R3([0.12, 0.09, 0.11]), 0.07 * H);
  S.rc("head", h(0, -0.128, Z(-0.36)), h(0, -0.14, Z(-0.72)), 0.045 * H, 0.04 * H, 0.016 * H, { sub: 1 }); const cav = S.P[S.P.length - 1].f;
  S.rc("jaw", h(0, -0.085, -0.17), h(0, -0.147, Z(-0.625)), 0.075 * H, 0.05 * H, 0.03 * H, { g: 1 });
  /* uhlji */
  const ew = E.w * H, ec0 = [eb[0] + sin(ea) * el * 0.5, eb[1] + cos(ea) * el * 0.5, eb[2]]; S.el("ear", ec0, [ew, el * 0.56, ew * 0.8], 0.035 * H, { rot: [0.05, -0.45, -ea], sig: 0.012 }).el("ear", [ec0[0] + 0.006, ec0[1] + el * 0.05, ec0[2] - ew * 0.52], [ew * 0.66, el * 0.45, ew * 0.55], 0.014 * H, { rot: [0.05, -0.45, -ea], sub: 1 });
  S.rc("tail", [0, ...T[0]], [0, ...T[1]], o.tr, o.tr * 0.72, 0.03).rc("tail", [0, ...T[1]], [0, ...T[2]], o.tr * 0.7, o.tr * 0.5, 0.012);
  const er = o.er * H, ep = eyes(S, h(0.125, 0.045, -0.175), o.ed || [0.86, 0.08, -0.5], er, 0.56, { c: o.eye, c2: o.eye2, pu: 0.62, w: "#2e1d12", lid: o.lid, rim: "#1a0f08", ir: 1.0 }), eU = U(ep.x, ep.y, ep.z);
  S.h = h; S.U = U; S.H = H; S.lb = 0.7;
  S.paint = (p, x, y, z, nx, ny, nz, c, cw) => {
    const ear = c.startsWith("ear"), hd = c === "head" || ear, leg = isLeg(cw), cv = hd ? cav(x, y, z) : 1, [X, Y, ZZ] = U(x, y, z), Q = { H, hd, ear, leg, X: abs(X), Y, Z: ZZ, de: hypot(abs(X) - eU[0], Y - eU[1], ZZ - eU[2]) / o.er, w1: n3(x * 14, y * 14, z * 14), w2: n3(x * 40, y * 40, z * 40), inn: -nx * Math.sign(x), t: clamp((-ZZ - 0.17) / (0.5 * ml), 0, 1), end: Z(-0.7) };
    p.lg = leg; if (p.g === 1) { set(p, o.jaw || o.side); const k = smooth(0.3, 0.8, ny); mix(p.a, "#8a4248", k); p.fu = 1 - k; return; }
    p.f = -1; o.paint(p, x, y, z, nx, ny, nz, c, cw, Q);
    if (hd && !ear) { mix(p.a, "#140b07", smooth(1.22, 1.08, Q.de)); if (Q.de < 1.25) p.f = -1; if (ZZ < Z(-0.3)) { const k = smooth(0.016, 0.005, abs(cv) / H); mix(p.a, "#4a2428", k); p.fu *= 1 - k; if (k > 0.3) p.f = -1; }
      const k = smooth(Z(-0.672), Z(-0.69), ZZ) * smooth(-0.105, -0.085, Y); if (o.nose) { mix(p.a, o.nose, k); p.gl = k * 0.55; p.fu *= 1 - k; const nd = hypot((abs(X) - 0.045) * 1.0, (Y + 0.045) * 1.5); mix(p.a, "#050303", smooth(0.026, 0.017, nd) * k); if (k > 0.3) p.f = -1; } }
    if (y < 0.052) { set(p, o.hoof); p.gl = 0.4; p.fu = 0.1; p.f = -1; }
    mix(p.a, Q.w1 > 0 ? "#fff" : "#3a2210", abs(Q.w1) * 0.05); p.f = clamp(p.f, -0.05, 0.05);
  };
  const yn = o.yn, zb = o.zb ?? -0.3, top = hc[0] + H * 0.33 + el * cos(ea) * 0.9; S.mesh([-(0.1 * H + el * sin(ea) + 0.03), yn, h(0, -0.1, Z(-0.8))[2], 0.1 * H + el * sin(ea) + 0.03, top, zb], o.hcell || 0.0125); S.mesh([-0.27, 0.555, o.zf, 0.27, yn + 0.04, zb], [0.025, 0.027, 0.028]); S.mesh([-0.27, 0.555, zb - 0.034, 0.27, yn + 0.25, 0.6], [0.025, 0.027, 0.031]); S.mesh([-0.2, -0.012, -0.42, 0.2, 0.595, -0.1], [0.0125, 0.029, 0.0135]); S.mesh([-0.22, -0.012, 0.1, 0.22, 0.595, 0.62], [0.0125, 0.029, 0.0165]);
  { const p = h(0, -0.22, Z(-0.74)), q = h(0, 0.02, -0.12); S.mesh([-0.1 * H, min(p[1], q[1]) - 0.02, p[2] - 0.02, 0.1 * H, max(q[1], p[1]), q[2]], 0.0125, 1); }
  S.later.forEach((f) => f()); S.R = rng(5);
  /* nosnici, trepalnice */
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const u = V3(s * (0.75 - i * 0.05), 0.62, -0.55 + i * 0.34).normalize(), e = V3(ep.x * s, ep.y, ep.z).addScaledVector(u, er * 1.02); S.tube([e, e.clone().add(V3(s * er * 0.34, er * 0.1, (i - 1.5) * er * 0.1)), e.clone().add(V3(s * er * 0.6, er * 0.34, (i - 1.5) * er * 0.24))], (t) => er * 0.055 * (1 - t * 0.8), "#160c06", "head", { n: 3, seg: 3 }); }
  Object.assign(S.info, { mouth: h(0, -0.13, Z(-0.68)), k: "ung", gait: { b: 1, trot: 2.8, gallop: 8, spine: 0.7, S: 1.06, lift: 1.1, fl: 1.12, nk: 0.7 }, ghd: -0.95 + (0.45 + a), gy: 0.045, gp: 0.2, jw: 0.42, lw: 0.13, ear: 0.9, tw: 1.4, ts: 0.9, tf: -9, ly: -0.71, nc: 0.12 });
  return S;
}
/* daljša dlaka po koži: žarek iz O v smeri D, dlaka v smeri d */
const tuft = (S, O, D, d, len, wd, lift, tint = 0, col = null, k = 0.5) => { const q = S.hit(O, D); if (S.earAt(q)) return; const c = S.sample(q), e = [...c]; for (let i = 0; i < 3; i++) e[i] *= 1 + tint * 0.8; if (col) { mix(c, col, k * 0.6); mix(e, col, k); } S.lay(q, d.normalize ? d.normalize() : V3(...d).normalize(), len, wd, c, e, { lift, flat: 0.42 }); };

/* ---- JELEN (košuta brez rogovja, telička s pikami) ---- */
function jelenSkin(v) {
  const y0 = v === "y", mum = v === "m", stag = !y0 && !mum, G = y0 ? { top: "#96602f", side: "#ab7340", low: "#f0dcb8", neck: "#a26a38", leg: "#ad8256", face: "#ab784a", rump: "#f3e2c0", dark: "#4a2a16" } : { top: "#6f4526", side: "#8a5a34", low: "#c2a077", neck: stag ? "#553822" : "#7d5434", leg: "#735138", face: "#83603f", rump: "#e2c795", dark: "#3a2416" };
  const S = parkljar({ hs: y0 ? 0.375 : 0.355, hc: y0 ? [1.2, -0.62] : [1.36, -0.7], tilt: y0 ? 0.42 : 0.42, ml: y0 ? 0.78 : 1, nk2: y0 ? [1.03, -0.51] : [1.14, -0.545], nkY: 0.0, n1: stag ? 0.135 : 0.115, n2: stag ? 0.098 : y0 ? 0.064 : 0.07, n3: stag ? 0.078 : 0.058, lt: y0 ? 1.0 : 1.02, bw: 1.02, bd: y0 ? 0.88 : stag ? 1.04 : 0.98, hump: stag, ear: { l: y0 ? 0.56 : 0.47, w: y0 ? 0.125 : 0.105, a: y0 ? 0.95 : 1.08 }, tail: [[0.93, 0.53], [0.87, 0.585], [0.8, 0.6]], tr: 0.026, er: y0 ? 0.095 : 0.079, eye: "#6a3a18", eye2: "#1e0f06", lid: G.face, nose: "#17100e", hoof: "#1f1713", jaw: "#d8bf98", side: G.side, yn: y0 ? 0.985 : 1.1, zf: y0 ? -0.6 : -0.62,
    paint(p, x, y, z, nx, ny, nz, c, cw, Q) {
      const ax = abs(x), { X, Y, Z, w1, w2, leg, hd } = Q; set(p, G.side); mix(p.a, G.top, smooth(0.8, 0.98, y + w1 * 0.03) * (z > -0.42 ? 1 : 0.4)); mix(p.a, G.low, smooth(-0.35, -0.85, ny) * 0.75 * (1 - leg)); p.b = C(G.rump);
      if (!hd && z < -0.3) { const k = smooth(-0.3, -0.42, z); mix(p.a, G.neck, k * (stag ? 0.92 : 0.5) * (0.8 + 0.35 * w2)); if (stag) mix(p.a, "#38210f", k * smooth(-0.1, -0.8, nz * 0.8 + ny * 0.6) * 0.6); }
      if (leg > 0.35) { mix(p.a, G.leg, smooth(0.66, 0.5, y) * 0.9); mix(p.a, G.low, smooth(0.1, 0.8, Q.inn) * 0.6); mix(p.a, G.dark, smooth(0.3, 0.9, -nz) * smooth(0.6, 0.35, y) * 0.35); if (y < 0.09) mix(p.a, G.dark, 0.4); }
      if (z > 0.4 && c !== "tail" && !hd) { const d = hypot(ax * 1.05, (y - 0.83) * 0.72); p.f = 0.098 - d + w2 * 0.006; if (p.f < -0.004 && p.f > -0.026 && y > 0.7) mix(p.a, G.dark, 0.55); }
      if (c === "tail") { set(p, nz > 0.1 ? G.side : G.rump); mix(p.a, "#c08a50", 0.4); }
      if (y0 && c === "body" | (y0 && leg < 0.75 && y > 0.6) && !hd && p.f < 0 && c !== "tail") {   /* bele pike v vrstah */
        const g = 0.088, v0 = (y - 0.985) / 0.072, r = Math.round(v0), u = z / g + (r & 1) * 0.5, i = Math.round(u), jt = n3(i * 5.1, r * 7.3, x > 0 ? 2 : 9); if (r <= 0 && r > -4 && z > -0.32) p.f = 0.0165 + jt * 0.004 - hypot((u - i) * g + jt * 0.012, (v0 - r) * 0.072); p.b = C("#fbf0d8"); if (ny > 0.93) p.f = max(p.f, 0.013 - hypot((u - i) * g, ax - 0.03)); }
      if (hd) { set(p, G.face); mix(p.a, G.top, smooth(0.05, 0.14, Y) * 0.6); mix(p.a, "#a89078", smooth(0.02, -0.1, Y) * smooth(-0.1, 0.1, Z + 0.3) * 0.35); mix(p.a, G.dark, smooth(0.1, 0.03, X) * smooth(-0.02, 0.05, Y + 0.02 * Q.t) * smooth(-0.15, -0.35, Z) * 0.4); mix(p.a, "#e3cfaa", smooth(2.1, 1.5, Q.de) * 0.65); mix(p.a, G.dark, smooth(-0.54, -0.62, Z) * 0.55); mix(p.a, "#efe2c8", smooth(-0.085, -0.12, Y) * smooth(-0.3, -0.45, Z) * 0.85); mix(p.a, "#e3cfaa", smooth(-0.1, -0.17, Y) * smooth(0.1, -0.05, Z) * 0.5);
        if (Q.ear) { const k = smooth(0.05, 0.5, -nz); set(p, G.face); mix(p.a, "#ecdcc0", k * 0.9); mix(p.a, "#6a4a34", k * smooth(0.2, 0.5, n3(x * 70, y * 20, z * 70)) * 0.5); } }
    } });
  const { h, R } = S, bi = S.bi;
  /* griva po vratu */
  if (!y0) for (let i = 0; i < (stag ? 230 : 40); i++) { const t = 1 - i / (stag ? 230 : 40), s = R() < 0.5 ? 1 : -1, an = (stag ? lerp(0.6, 3.0, R()) : lerp(1.6, 3, R())), yy = lerp(0.86, 1.27, t), zz = lerp(-0.36, -0.6, t); tuft(S, [s * sin(an) * 0.4, yy + cos(an) * 0.2 * 0.5, zz + cos(an) * 0.4 * 0.9], [-s * sin(an), -cos(an) * 0.5, -cos(an) * 0.9], V3(s * 0.12, -1, 0.35), (stag ? 0.1 + 0.06 * smooth(1.8, 3, an) : 0.05) * (0.75 + R() * 0.5), 0.0125, (stag ? 0.012 + 0.03 * smooth(2, 3, an) : 0.008) * R() * 1.6, R() < 0.5 ? 0.08 : -0.12); }
  if (stag) {   /* rogovje: veja, očnik, nadočnik, srednjik, krona */
    const cr = (t) => { const c = [...C("#4a3120")]; mix(c, "#94704a", smooth(0.1, 0.5, t) * 0.75); mix(c, "#efe0c0", smooth(0.72, 1, t)); return c; }, b0 = h(0.075, 0.13, 0.02), B = (x, y, z) => [b0[0] + x, b0[1] + y, b0[2] + z], tb = (P, r0, r1, n, tip = 1) => { for (const s of [1, -1]) S.tube(P.map((p) => V3(p[0] * s, p[1], p[2])), (t) => lerp(r0, r1, t) * (1 + 0.07 * sin(t * 47) * (1 - t)) * (t > 0.85 && tip ? sqrt(max(0.02, 1 - ((t - 0.85) / 0.155) ** 2)) : 1), (t) => cr(tip ? t : t * 0.68), "head", { n, seg: 7, gl: 0.18, up: V3(1, 0, 0) }); };
    tb([B(0, -0.03, 0), B(0.03, 0.09, 0.05), B(0.12, 0.24, 0.12), B(0.215, 0.4, 0.14), B(0.255, 0.55, 0.08), B(0.225, 0.7, 0.0)], 0.0235, 0.0115, 20); tb([B(0.0, -0.012, 0), B(0.008, 0.004, 0.004), B(0.013, 0.012, 0.008)], 0.034, 0.03, 3, 0);
    tb([B(0.012, 0.03, 0.02), B(0.035, 0.055, -0.08), B(0.055, 0.13, -0.155), B(0.05, 0.2, -0.17)], 0.016, 0.006, 9); tb([B(0.045, 0.12, 0.065), B(0.095, 0.145, -0.02), B(0.125, 0.22, -0.07)], 0.013, 0.005, 7); tb([B(0.165, 0.31, 0.14), B(0.225, 0.345, 0.06), B(0.25, 0.43, 0.0)], 0.0145, 0.005, 8);
    tb([B(0.25, 0.52, 0.1), B(0.32, 0.6, 0.12), B(0.345, 0.69, 0.09)], 0.0135, 0.005, 7); tb([B(0.25, 0.57, 0.07), B(0.265, 0.68, 0.12), B(0.25, 0.78, 0.13)], 0.0135, 0.005, 7);
  }
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, u = V3(cos(a), 0, sin(a)); S.lock(V3(0, 0.86 - (i % 3) * 0.02, 0.59).addScaledVector(u, 0.012), V3(u.x * 0.25, -1, 0.2 + u.z * 0.2).normalize(), 0.09, 0.014, i % 2 ? G.side : "#c08a50", G.rump, { nr: u, dr: 0, W: W1(S, ["t2", 1]) }); }
  S.info.ghd = -0.92; S.info.anim = alias({ call: "kRuka", sleep: "kSpi", lie: "kLezi", sit: "kLezi", bask: "kLezi" }); return S;
}

/* ---- GAMS: kljukasti rožički, temna proga čez oko; mladič je puhast ---- */
function gamsSkin(y0) {
  const G = y0 ? { top: "#86603c", side: "#a07a50", low: "#d9c39c", leg: "#6b4a30", face: "#f0e2c6", dark: "#3a2517" } : { top: "#6a4526", side: "#8a6038", low: "#d8c096", leg: "#2e1e14", face: "#f5e9d0", dark: "#20140d" };
  const S = parkljar({ hs: y0 ? 0.375 : 0.335, hc: y0 ? [1.17, -0.56] : [1.27, -0.6], tilt: 0.5, ml: y0 ? 0.68 : 0.82, nk2: y0 ? [1.02, -0.49] : [1.09, -0.5], n1: 0.135, n2: y0 ? 0.078 : 0.09, n3: 0.07, lt: y0 ? 1.18 : 1.24, bw: 1.14, bd: 1.04, hump: !y0, ear: { l: 0.45, w: 0.088, a: 0.62 }, tail: [[0.93, 0.53], [0.88, 0.57], [0.82, 0.585]], tr: 0.026, er: y0 ? 0.1 : 0.083, eye: "#7a4a1c", eye2: "#231207", lid: G.dark, nose: "#1c1311", hoof: "#17110e", jaw: G.face, side: G.side, brow: 1, yn: y0 ? 0.96 : 1.045, zf: -0.6,
    paint(p, x, y, z, nx, ny, nz, c, cw, Q) {
      const ax = abs(x), { X, Y, Z, w1, w2, leg, hd } = Q; set(p, G.side); mix(p.a, G.top, smooth(0.78, 0.96, y + w1 * 0.03)); mix(p.a, G.low, smooth(-0.3, -0.8, ny) * 0.85 * (1 - leg)); p.b = C(G.dark);
      if (!hd && c !== "tail" && ny > 0.3) p.f = 0.017 + w2 * 0.004 - ax + (z < -0.55 ? -1 : 0);
      if (!hd && z < -0.36) { mix(p.a, G.face, smooth(0.3, 0.9, -nz) * smooth(1.02, 1.12, y) * 0.55); mix(p.a, G.dark, smooth(0.2, 0.8, -nz) * smooth(0.95, 0.75, y) * 0.35); }
      if (leg > 0.35) { mix(p.a, G.leg, smooth(0.64, 0.46, y + w1 * 0.03)); }
      if (z > 0.42 && c !== "tail" && !hd) { const d = hypot(ax * 1.1, (y - 0.835) * 0.8); if (d < 0.082 + w2 * 0.006) { p.b = C(G.face); p.f = 0.07 - d + w2 * 0.006; } }
      if (c === "tail") set(p, G.dark);
      if (hd) { set(p, G.face); mix(p.a, G.side, smooth(0.1, 0.02, Z + 0.12 - Y) * 0); mix(p.a, G.side, smooth(-0.02, 0.08, Z + Y * 0.3) * 0.85); mix(p.a, G.top, smooth(0.09, 0.15, Y) * smooth(-0.22, -0.1, Z) * 0.8); mix(p.a, "#c79a62", smooth(0.075, 0.03, X) * smooth(-0.05, 0.02, Y) * smooth(-0.2, -0.4, Z) * 0.4);
        const yb = lerp(0.075, -0.045, clamp((-Z + 0.05) / (0.55 * (y0 ? 0.75 : 0.9)), 0, 1)); const bn = X > 0.045 && Z < 0.13 ? (y0 ? 0.042 : 0.05) * smooth(0.14, 0.02, Z) * smooth(-0.66, -0.42, Z) - abs(Y - yb) + w2 * 0.004 : -1; if (Q.de < 1.9) mix(p.a, G.dark, smooth(-0.004, 0.006, bn)); p.f = bn > -0.9 ? bn * Q.H : -1; if (Z > 0.13) p.f = -1;
        if (Q.ear) { const k = smooth(0.05, 0.5, -nz); set(p, G.side); mix(p.a, "#f3e6cc", k * 0.9); mix(p.a, G.dark, smooth(0.2, 0.7, nz) * 0.5); p.f = -1; } }
    } });
  const { h, R } = S;
  if (!y0) for (const s of [1, -1]) { const b = h(0.05, 0.15, -0.085), P = [[0, -0.03, 0.012], [0.006, 0.06, -0.012], [0.014, 0.145, -0.014], [0.021, 0.215, 0.002], [0.026, 0.25, 0.035], [0.029, 0.243, 0.078], [0.031, 0.2, 0.1]].map((p) => V3(s * (b[0] + p[0]), b[1] + p[1], b[2] + p[2])); S.tube(P, (t) => lerp(0.0185, 0.005, t ** 1.3) * (1 + 0.07 * sin(t * 90) * smooth(0.55, 0.35, t)), (t) => { const c = [...C("#1a1512")]; mix(c, "#4a3a2e", 0.35 * (0.5 + 0.5 * sin(t * 90)) * (1 - t)); return c; }, "head", { n: 26, seg: 8, gl: 0.5, up: V3(1, 0, 0) }); }
  else for (const s of [1, -1]) { const b = h(0.05, 0.15, -0.07); S.tube([V3(s * b[0], b[1] - 0.02, b[2]), V3(s * b[0] * 1.05, b[1] + 0.008, b[2]), V3(s * b[0] * 1.1, b[1] + 0.026, b[2] + 0.004)], (t) => 0.014 * (1 - t * 0.6), "#3a2a20", "head", { n: 4, seg: 7, gl: 0.3 }); }
  /* kožuh: greben po hrbtu, prsi, boki; mladič bolj puhast */
  if (y0) for (let i = 0; i < 60; i++) { const t = 1 - i / 60; tuft(S, [(R() - 0.5) * 0.1, 1.7, lerp(-0.4, 0.45, t)], [0, -1, 0], V3((R() - 0.5) * 0.8, 0.2, 1), 0.07, 0.013, 0.012 * R() + 0.004, 0.05); } for (let i = 0; i < 44; i++) { const s = R() < 0.5 ? 1 : -1; tuft(S, [s * R() * 0.12, 0.2, lerp(-0.2, 0.3, R())], [0, 1, 0], V3(s * 0.2, -0.45, 1), 0.075, 0.013, 0.016 * R() + 0.004, 0.05); }
  if (!y0) for (let i = 0; i < 46; i++) { const t = 1 - i / 46; tuft(S, [(R() - 0.5) * 0.04, 1.7, lerp(-0.42, 0.42, t)], [0, -1, 0], V3((R() - 0.5) * 0.6, 0.25, 1), 0.075, 0.013, 0.024 * R() + 0.006, 0, G.dark, 0.9); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, u = V3(cos(a), 0, sin(a)); S.lock(V3(0, 0.875 - (i % 3) * 0.015, 0.577).addScaledVector(u, 0.01), V3(u.x * 0.25, -1, 0.35 + u.z * 0.2).normalize(), 0.08, 0.014, G.dark, G.dark, { nr: u, dr: 0, W: W1(S, ["t2", 1]) }); }
  S.info.ghd = -0.98; S.info.gait.S = 0.98; S.info.anim = alias({ sleep: "kSpi", lie: "kLezi", sit: "kLezi", bask: "kLezi" }); return S;
}

/* ---- KOZOROG: mogočni rogovi z grčami, bradica ---- */
function kozorogSkin() {
  const G = { top: "#7a6248", side: "#94795a", low: "#e6d8bd", leg: "#46321f", face: "#a08664", dark: "#3a2a1c" };
  const S = parkljar({ hs: 0.335, hc: [1.23, -0.62], tilt: 0.5, ml: 0.86, mw: 1.24, nk2: [1.05, -0.5], n1: 0.16, n2: 0.112, n3: 0.085, lt: 1.42, bw: 1.26, bd: 1.13, hump: 1, bel: 1.06, ear: { l: 0.37, w: 0.085, a: 1.25 }, tail: [[0.93, 0.53], [0.9, 0.585], [0.85, 0.61]], tr: 0.026, er: 0.079, eye: "#c08a34", eye2: "#4a2a0c", lid: G.face, nose: "#4a3a30", hoof: "#1c1511", jaw: "#8a7052", side: G.side, brow: 1, yn: 1.0, zf: -0.64,
    paint(p, x, y, z, nx, ny, nz, c, cw, Q) {
      const ax = abs(x), { X, Y, Z, w1, w2, leg, hd } = Q; set(p, G.side); mix(p.a, G.top, smooth(0.8, 0.98, y + w1 * 0.04) * 0.9); p.b = C(G.dark);
      if (!hd && leg < 0.6) { mix(p.a, G.dark, smooth(0.045, 0.01, abs(y - 0.7 - ax * 0.1 + w1 * 0.012)) * smooth(-0.2, 0.0, z) * 0.55); mix(p.a, G.low, smooth(-0.45, -0.8, ny)); if (ny > 0.3) p.f = 0.012 + w2 * 0.004 - ax + (z < -0.3 ? -1 : 0); if (z < -0.33) mix(p.a, G.dark, smooth(0.1, 0.8, -nz) * smooth(1.05, 0.8, y) * 0.55); }
      if (leg > 0.35) { mix(p.a, G.leg, smooth(0.62, 0.44, y + w1 * 0.03) * 0.95); mix(p.a, G.low, smooth(0.35, 0.9, nz) * smooth(0.4, 0.3, y) * 0.55); }
      if (z > 0.44 && c !== "tail" && !hd) { const d = hypot(ax * 1.25, (y - 0.8) * 0.75); p.b = C(G.low); p.f = 0.075 - d + w2 * 0.006; }
      if (c === "tail") set(p, G.dark);
      if (hd) { set(p, G.face); mix(p.a, G.top, smooth(0.02, 0.12, Y) * 0.7); mix(p.a, "#c9b08a", smooth(2.2, 1.5, Q.de) * 0.55); mix(p.a, G.dark, smooth(0.09, 0.03, X) * smooth(-0.03, 0.03, Y + 0.05 * Q.t) * 0.35); mix(p.a, "#d2bd98", smooth(-0.4, -0.55, Z) * 0.6); if (Q.ear) { const k = smooth(0.05, 0.5, -nz); set(p, G.face); mix(p.a, "#e6d6b8", k * 0.85); } }
    } });
  const { h, R } = S, b = h(0.1, 0.15, -0.03);
  /* rogova: krožni lok nazaj, spredaj grče */
  for (const s of [1, -1]) { const P = [V3(s * b[0], b[1] - 0.06, b[2] - 0.012)]; for (let i = 0; i <= 9; i++) { const t = i / 9, an = 0.28 + t * 2.25, Rr = 0.47; P.push(V3(s * (b[0] + 0.2 * t ** 1.2), b[1] - 0.01 + Rr * (sin(an) - sin(0.28)) * 1.08, b[2] - Rr * (cos(an) - cos(0.28)) - 0.0)); }
    const kn = 15; S.tube(P, (t) => { const u = t * kn, q = Math.pow(0.5 + 0.5 * cos((u - Math.round(u)) * TAU), 2.2); return lerp(0.066, 0.015, t ** 1.1) * (t < 0.88 ? 0.86 + 0.3 * q * (1 - t * 0.55) : 0.86) * (0.55 + 0.45 * smooth(0, 0.05, t)) * (t > 0.96 ? sqrt(max(0.02, 1 - ((t - 0.96) / 0.042) ** 2)) : 1); }, (t) => { const u = t * kn, q = Math.pow(0.5 + 0.5 * cos((u - Math.round(u)) * TAU), 2), c = [...C("#4a3826")]; mix(c, "#9a8059", q * 0.75 * (t < 0.88 ? 1 : 0)); mix(c, "#33271c", t * 0.5); return c; }, "head", { n: 96, seg: 8, gl: 0.22, up: V3(1, 0, 0) }); }
  /* brada */
  for (let i = 0; i < 20; i++) { const s = i % 2 ? 1 : -1, q = V3(...h(s * 0.03 * R(), -0.2, -0.3 - 0.16 * R())); S.lock(q, V3(s * 0.12 * R(), -1, 0.3 * R()).normalize(), 0.085 * (0.7 + R() * 0.5), 0.0125, G.dark, "#5a4430", { nr: V3(s, 0, -0.2).normalize(), dr: 0, W: W1(S, ["jaw", 1]) }); }
  for (let i = 0; i < 60; i++) { const s = R() < 0.5 ? 1 : -1; tuft(S, [s * R() * 0.14, 0.2, lerp(-0.25, 0.3, R())], [0, 1, 0], V3(s * 0.2, -0.45, 1), 0.085, 0.0135, 0.018 * R() + 0.004, 0.05); } for (let i = 0; i < 40; i++) { const t = 1 - i / 40; tuft(S, [(R() - 0.5) * 0.04, 1.8, lerp(-0.4, 0.42, t)], [0, -1, 0], V3((R() - 0.5) * 0.6, 0.25, 1), 0.075, 0.013, 0.02 * R() + 0.004, 0, G.dark, 0.7); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, u = V3(cos(a), 0, sin(a)); S.lock(V3(0, 0.895 - (i % 3) * 0.015, 0.59).addScaledVector(u, 0.01), V3(u.x * 0.25, -1, 0.4 + u.z * 0.2).normalize(), 0.09, 0.015, G.dark, G.dark, { nr: u, dr: 0, W: W1(S, ["t2", 1]) }); }
  S.info.ghd = -0.98; S.info.gait.S = 0.95; S.info.lw = 0.15; S.info.anim = alias({ watch: "kGleda", sleep: "kSpi", lie: "kLezi", sit: "kLezi", bask: "kLezi" }); return S;
}

/* ---- DIVJI PRAŠIČ: klinasto telo, ščetinast greben, rilec in čekani; mladič je progast ---- */
function prasicSkin(y0) {
  const k = y0 ? 1 : 0, L = (a, b) => (k ? b : a), G = y0 ? { top: "#6e4626", side: "#8f6238", low: "#ecd2a2", dark: "#3e2412", face: "#99683c", snout: "#6a4a3a", leg: "#7c5432" } : { top: "#33281f", side: "#54432f", low: "#6b563f", dark: "#1b1410", face: "#5d4a36", snout: "#4a3a36", leg: "#1e1712" };
  const Hs = L(1.06, 1.24), hc = L([0.665, -0.61], [0.63, -0.5]), h = (x, y, z) => { const q = rot(y, z < -0.1 ? -0.1 + (z + 0.1) * L(0.86, 0.4) : z, -0.22); return [x * Hs, hc[0] + q[0] * Hs, hc[1] + q[1] * Hs]; }, h2 = (y, z) => h(0, y, z).slice(1), U = (x, y, z) => { const q = rot((y - hc[0]) / Hs, (z - hc[1]) / Hs, 0.22); return [x / Hs, q[0], q[1] < -0.1 ? -0.1 + (q[1] + 0.1) / L(0.86, 0.4) : q[1]]; };
  const D = { pel: [0.6, 0.33], sp1: [0.64, 0.04], chest: [0.63, -0.22], nk: [[0.66, -0.4]], head: h2(0.02, 0.1), hc, jaw: h2(-0.06, -0.05), jawE: h2(-0.1, -0.37), ear: h(0.075, 0.09, 0.03), earE: h(0.13, 0.24, 0.05), tail: [[0.66, 0.5], [0.58, 0.56], [0.49, 0.575], [0.41, 0.575]],
    sh: [0.105, 0.55, -0.29], elb: [0.112, 0.39, -0.215], wr: [0.1, 0.205, -0.245], fp: [0.098, 0.052, -0.258], hip: [0.095, 0.56, 0.35], kn: [0.12, 0.385, 0.25], hk: [0.1, 0.225, 0.41], hp: [0.1, 0.052, 0.365], rf: [0.085, 0.052, 0.032, 0.028], rh: [0.105, 0.066, 0.034, 0.028], cf: 0.024, ch: 0.026, hoof: [0.025, 0.04], split: 1, nw: 0.08, hw: 0.05 };
  const S = frame(D); S.later = []; S.lb = 0.6;
  S.el("body", [0, L(0.625, 0.59), -0.2], [L(0.165, 0.15), L(0.245, 0.185), 0.21], 0.08).rc("body", [0, L(0.6, 0.58), -0.12], [0, L(0.57, 0.575), 0.22], L(0.205, 0.178), L(0.168, 0.168), 0.1, { sx: 0.88 }).el("body", [0, L(0.585, 0.585), 0.34], [0.138, L(0.155, 0.15), 0.17], 0.09).rc("body", [0, 0.66, -0.32], h(0, 0.02, 0.06), L(0.19, 0.14), L(0.135, 0.115), 0.08, { sx: 0.84 }); if (!y0) S.el("body", [0, 0.8, -0.2], [0.07, 0.08, 0.2], 0.1);
  S.el("fl", [0.1, 0.53, -0.25], [0.056, 0.125, 0.095], 0.07).el("hl", [0.098, 0.5, 0.33], [0.066, 0.14, 0.125], 0.08, { rot: [0.3, 0, 0] });
  S.el("head", h(0, 0, 0), [0.105 * Hs, 0.115 * Hs, 0.12 * Hs], 0.05).el("head", h(0.05, -0.045, -0.03), [0.056 * Hs, 0.075 * Hs, 0.1 * Hs], 0.05).rc("head", h(0, -0.01, -0.09), h(0, -0.042, -0.36), 0.084 * Hs, 0.049 * Hs, 0.05).el("head", h(0.036, 0.055, -0.085), [0.034 * Hs, 0.022 * Hs, 0.04 * Hs], 0.03).rc("head", h(0, -0.045, -0.37), h(0, -0.046, -0.402), 0.05 * Hs, 0.054 * Hs, 0.008, { sx: 1.05 });
  S.rc("head", h(0, -0.088, -0.16), h(0, -0.098, -0.36), 0.022, 0.018, 0.01, { sub: 1 }); const cav = S.P[S.P.length - 1].f; { const [qy, qz] = h2(-0.046, -0.402); S.P.push({ c: S.ci.head, k: 0.006, g: 0, sg: 0.03, sub: true, f: (x, y, z) => 0.028 + (y - qy) * sin(0.22) + (z - qz) * cos(0.22) }); }   // rilec je spredaj odrezan
  S.rc("jaw", h(0, -0.07, -0.05), h(0, -0.092, -0.34), 0.05 * Hs, 0.03 * Hs, 0.02, { g: 1 });
  const ea = L(0.42, 0.5), el = L(0.15, 0.13), eb = D.ear, e0 = [eb[0] + sin(ea) * el * 0.45, eb[1] + cos(ea) * el * 0.45, eb[2] + 0.008]; S.el("ear", e0, [0.047, el * 0.58, 0.028], 0.03, { rot: [0.1, -0.55, -ea], sig: 0.015 }).el("ear", [e0[0] - 0.004, e0[1] + 0.012, e0[2] - 0.023], [0.031, el * 0.47, 0.023], 0.01, { rot: [0.1, -0.55, -ea], sub: 1 });
  S.rc("tail", [0, 0.66, 0.48], [0, 0.58, 0.56], 0.026, 0.015, 0.03).rc("tail", [0, 0.58, 0.56], [0, 0.49, 0.575], 0.0145, 0.0115, 0.01).rc("tail", [0, 0.49, 0.575], [0, 0.42, 0.575], 0.011, 0.009, 0.01);
  const er = L(0.0185, 0.0285), ep = eyes(S, h(0.07, 0.035, -0.1), L([0.8, 0.12, -0.6], [0.8, 0.08, -0.6]), er, 0.36, { c: L("#6a3c1c", "#5a3216"), c2: "#1c0e06", pu: 0.6, ir: 1.15, w: "#2a1c14", lid: G.face, rim: "#120b07" });
  S.paint = (p, x, y, z, nx, ny, nz, c, cw) => {
    const ax = abs(x), leg = isLeg(cw), ear = c.startsWith("ear"), hd = c === "head" || ear, w1 = n3(x * 12, y * 12, z * 12), w2 = n3(x * 36, y * 36, z * 36); p.lg = leg; p.f = -1; p.b = C(G.low);
    if (p.g === 1) { set(p, G.face); mix(p.a, G.low, 0.4); const q = smooth(0.3, 0.8, ny); mix(p.a, "#8a4248", q); p.fu = 1 - q; return; }
    set(p, G.side); mix(p.a, G.top, smooth(0.58, 0.78, y + w1 * 0.05)); mix(p.a, G.low, smooth(-0.2, -0.8, ny) * L(0.5, 0.95) * (1 - leg)); if (!y0) mix(p.a, w2 > 0 ? "#8f7a5c" : "#17100b", abs(w2) * 0.35);
    if (leg > 0.35) mix(p.a, G.leg, smooth(0.42, 0.22, y + w1 * 0.03) * 0.95); if (c === "tail") mix(p.a, G.dark, smooth(0.55, 0.45, y));
    if (y0 && !hd && c !== "tail" && leg < 0.6 | (y > 0.44 && leg < 0.9)) {   /* svetle proge po dolgem */
      const an = atan2(ax, y - 0.55 - 0.03 * cos(z * 6)), u = an / 0.47 - 0.5, i = Math.round(u); set(p, "#583820"); mix(p.a, "#4a2914", smooth(0.35, 0.0, abs(u - i)) * 0); p.b = C("#f0d5a0"); if (i >= 0 && i < 4) p.f = 0.021 * smooth(-0.44, -0.3, z) * smooth(0.52, 0.4, z) - abs(u - i) * 0.47 * hypot(ax, y - 0.55) + w2 * 0.003 + 0.0; if (ny < -0.6) { mix(p.a, G.low, 1); p.f = -1; } }
    if (hd) { const [X0, Y, Z] = U(x, y, z), X = abs(X0), de = hypot(ax - ep.x, y - ep.y, z - ep.z) / er; set(p, G.face); mix(p.a, G.top, smooth(0.02, 0.09, Y) * 0.8); if (!y0) { mix(p.a, w2 > 0 ? "#9a8668" : "#17100b", abs(w2) * 0.4); mix(p.a, "#9a8464", smooth(0.03, 0.0, abs(Y + 0.05 + Z * 0.05)) * smooth(-0.05, -0.12, Z) * smooth(-0.34, -0.25, Z) * 0.5); } else { mix(p.a, "#e2bd86", smooth(0.03, -0.05, Y) * 0.7); mix(p.a, "#5a3418", smooth(0.03, 0.01, X) * smooth(-0.02, 0.03, Y) * 0.7); }
      mix(p.a, G.dark, smooth(-0.22, -0.34, Z) * L(0.6, 0.3)); mix(p.a, "#0e0805", smooth(1.35, 1.1, de));
      if (Z < -0.12) { const q = smooth(0.005, 0.0015, abs(cav(x, y, z))); mix(p.a, "#3a1c1e", q); p.fu = 1 - q; } { const q = smooth(-0.355, -0.37, Z) * smooth(-0.103, -0.092, Y); mix(p.a, G.snout, q); p.gl = q * 0.4; p.fu *= 1 - q; if (nz < -0.7 && Z < -0.36) { mix(p.a, L("#6e5650", "#a07c6c"), q);  } }
      if (ear) { const q = smooth(0.05, 0.5, -nz); set(p, G.side); mix(p.a, G.dark, L(0.45, 0.1)); mix(p.a, L("#7c6452", "#d9b088"), q * 0.6); } }
    if (y < 0.046) { set(p, "#17100d"); p.gl = 0.35; p.fu = 0.1; p.f = -1; } mix(p.a, w1 > 0 ? "#fff" : "#1a0f08", abs(w1) * 0.05); p.f = clamp(p.f, -0.05, 0.05);
  };
  const zs = -0.44; S.mesh([-0.22 * Hs, 0.4, h(0, 0, -0.46)[2], 0.22 * Hs, 1.03, zs], 0.0118); S.mesh([-0.24, 0.355, zs - 0.018, 0.24, 1.0, 0.57], [0.0235, 0.0235, 0.026]); S.mesh([-0.17, -0.01, -0.37, 0.17, 0.375, -0.14], [0.0125, 0.02, 0.0135]); S.mesh([-0.19, -0.01, 0.16, 0.19, 0.375, 0.5], [0.0125, 0.02, 0.0155]); S.mesh([-0.035, 0.4, 0.545, 0.035, 0.62, 0.61], 0.011); S.mesh([-0.075 * Hs, h(0, -0.15, -0.36)[1] - 0.03, h(0, 0, -0.4)[2], 0.075 * Hs, hc[0], hc[1] + 0.03], 0.0118, 1);
  S.later.forEach((f) => f()); const R = rng(7);
  for (const s of [1, -1]) S.add(new THREE.SphereGeometry(1, 12, 8), new THREE.Matrix4().compose(V3(...h(s * 0.0205, -0.045, L(-0.4365, -0.466))), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.22, 0, s * 0.12)), V3(0.0115 * Hs, 0.0155 * Hs, 0.0035)), "head", "#120907", { gl: 0.25 });
  if (!y0) {
    /* čekani */
    for (const s of [1, -1]) { S.tube([h(s * 0.034, -0.085, -0.265), h(s * 0.06, -0.075, -0.285), h(s * 0.074, -0.035, -0.288), h(s * 0.071, 0.005, -0.268)].map((q) => V3(...q)), (t) => 0.0105 * (1 - t ** 1.5 * 0.9), (t) => (t < 0.15 ? "#cdb890" : "#fbf3df"), "jaw", { n: 9, seg: 7, gl: 0.6, up: V3(0, 0, 1) }); S.tube([h(s * 0.038, -0.058, -0.245), h(s * 0.057, -0.058, -0.25), h(s * 0.062, -0.035, -0.243)].map((q) => V3(...q)), (t) => 0.0095 * (1 - t * 0.7), "#e9dcbc", "head", { n: 5, seg: 6, gl: 0.6 }); }
    /* ščetine: greben in bok */
    for (let i = 0; i < 190; i++) { const s = R() < 0.5 ? 1 : -1, an = 0.25 + R() * 2.1, z = lerp(-0.42, 0.44, 1 - i / 190 * 0.999); tuft(S, [s * sin(an) * 0.6, 0.6 + cos(an) * 0.6, z], [-s * sin(an), -cos(an), 0], V3(s * 0.08, -0.15 - 0.55 * sin(an), 1), 0.095 * (0.7 + R() * 0.6), 0.0095, 0.016 * (0.4 + R()), R() < 0.5 ? 0.16 : -0.1); }
    for (let i = 0; i < 120; i++) { const t = 1 - i / 120, w = (R() - 0.5) * 0.09, z = lerp(-0.62, 0.36, t), l = lerp(0.115, 0.06, smooth(0.35, 1, t)); tuft(S, [w, 1.6, z], [0, -1, 0], V3(w * 4, 0.55, 1), l * (0.75 + R() * 0.5), 0.0105, l * 0.62, 0, R() < 0.25 ? "#7a6248" : "#120c09", 0.95); }
    for (let i = 0; i < 36; i++) { const s = i % 2 ? 1 : -1; tuft(S, [s * 0.6, lerp(0.52, 0.78, R()), lerp(-0.6, -0.48, R())], [-s, 0, 0], V3(s * 0.15, -0.45, 1), 0.08, 0.0095, 0.018 * R(), R() < 0.5 ? 0.25 : -0.2); }
  } else for (let i = 0; i < 90; i++) { const t = 1 - i / 90, w = (R() - 0.5) * 0.16, z = lerp(-0.5, 0.42, t); tuft(S, [w, 1.6, z], [0, -1, 0], V3(w * 2, 0.2, 1), 0.06 * (0.7 + R() * 0.6), 0.01, 0.014 * R() + 0.003, -0.1); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, u = V3(cos(a), 0, sin(a)); S.lock(V3(0, 0.45 - (i % 3) * 0.015, 0.575).addScaledVector(u, 0.006), V3(u.x * 0.3, -1, u.z * 0.3).normalize(), L(0.11, 0.06), 0.011, G.dark, G.dark, { nr: u, dr: 0, W: W1(S, ["t3", 1]) }); }
  Object.assign(S.info, { mouth: h(0, -0.09, -0.38), k: "ung", gait: { b: 1, trot: 2.8, gallop: 8, spine: 0.55, S: 0.95, lift: 0.95, fl: 1, nk: 0.5 }, ghd: -0.62, gy: 0.05, gp: 0.1, jw: 0.5, lw: 0.16, ear: 0.7, tw: 2.2, ts: 0.7, tf: -9, ly: -0.6, nc: 0, anim: alias({ dig: "kRije" }) }); return S;
}

/* ===========================================================
   LUSKAVEC: hrbtenica iz kosti, luske so svoje ploščice; hodi po
   zadnjih nogah in se zvije v kroglo
   =========================================================== */
const LT = [[0.2, 0.13], [0.195, 0.21], [0.188, 0.29], [0.18, 0.37], [0.172, 0.45], [0.166, 0.53], [0.16, 0.62]];
function luskavecSkin() {
  const B = { root: [null, 0, 0, 0], pel: ["root", 0, 0.205, 0.05], sp1: ["pel", 0, 0.215, -0.035], chest: ["sp1", 0, 0.21, -0.12], nk1: ["chest", 0, 0.2, -0.2], head: ["nk1", 0, 0.192, -0.265], jaw: ["head", 0, 0.175, -0.3], lidR: ["head", 0.03, 0.2, -0.31], earR: ["head", 0.04, 0.2, -0.275], ...Object.fromEntries(LT.slice(0, 6).map((p, i) => ["t" + (i + 1), [i ? "t" + i : "pel", 0, ...p]])),
    fAR: ["chest", 0.06, 0.185, -0.15], fBR: ["fAR", 0.078, 0.115, -0.125], fCR: ["fBR", 0.072, 0.04, -0.15], hAR: ["pel", 0.055, 0.17, 0.06], hBR: ["hAR", 0.082, 0.105, 0.02], hCR: ["hBR", 0.078, 0.04, 0.07] };
  const S = new Skin(B); S.sig = 0.018; S.scale = 0.5; S.later = []; S.chain("body", [["pel"], ["sp1", 0.05], ["chest", 0.05], ["nk1", 0.045], ["head", 0.035]], [0, 0.17, -0.42]); S.chain("head", [["head"]], [0, 0.17, -0.42]); S.chain("ear", [["earR"]], [0.06, 0.2, -0.26], 1); S.chain("jaw", [["jaw"]], [0, 0.16, -0.42]); S.chain("tail", LT.slice(0, 6).map((p, i) => ["t" + (i + 1), 0.045]), [0, ...LT[6]]); S.chain("fl", [["fAR"], ["fBR", 0.025], ["fCR", 0.018]], [0.07, 0.0, -0.2], 1); S.chain("hl", [["hAR"], ["hBR", 0.03], ["hCR", 0.02]], [0.078, 0.0, 0.03], 1);
  S.el("body", [0, 0.2, 0.03], [0.094, 0.092, 0.14], 0.04).rc("body", [0, 0.205, -0.02], [0, 0.198, -0.18], 0.092, 0.062, 0.05).rc("body", [0, 0.198, -0.18], [0, 0.19, -0.27], 0.058, 0.04, 0.03); S.rc("tail", [0, 0.2, 0.1], [0, ...LT[2]], 0.078, 0.058, 0.05, { sx: 1.12 }).rc("tail", [0, ...LT[2]], [0, ...LT[4]], 0.058, 0.041, 0.02, { sx: 1.2 }).rc("tail", [0, ...LT[4]], [0, ...LT[6]], 0.041, 0.016, 0.02, { sx: 1.25 });
  S.el("head", [0, 0.193, -0.29], [0.04, 0.037, 0.05], 0.02).rc("head", [0, 0.188, -0.31], [0, 0.166, -0.405], 0.031, 0.0145, 0.02).el("head", [0, 0.166, -0.409], [0.015, 0.013, 0.012], 0.008).rc("head", [0, 0.155, -0.385], [0, 0.152, -0.43], 0.004, 0.004, 0.003, { sub: 1 }); S.rc("jaw", [0, 0.168, -0.31], [0, 0.153, -0.398], 0.02, 0.008, 0.01, { g: 1 }); S.el("ear", [0.042, 0.196, -0.268], [0.011, 0.018, 0.013], 0.008, { sig: 0.008 });
  S.rc("fl", [0.055, 0.185, -0.15], [0.078, 0.115, -0.125], 0.036, 0.024, 0.04).rc("fl", [0.078, 0.115, -0.125], [0.072, 0.04, -0.15], 0.023, 0.018, 0.012).el("fl", [0.071, 0.028, -0.16], [0.021, 0.018, 0.026], 0.012); S.rc("hl", [0.05, 0.165, 0.06], [0.082, 0.105, 0.02], 0.05, 0.036, 0.05).rc("hl", [0.082, 0.105, 0.02], [0.078, 0.04, 0.07], 0.034, 0.027, 0.015).el("hl", [0.078, 0.022, 0.045], [0.029, 0.022, 0.044], 0.015);
  eyes(S, [0.03, 0.202, -0.322], [0.84, 0.16, -0.5], 0.0098, 0.35, { c: "#3a2212", c2: "#120804", pu: 0.7, w: "#2a1a10", lid: "#b09070", rim: "#1a0f08", ir: 1.05 });
  S.paint = (p, x, y, z, nx, ny, nz, c, cw) => { const w = n3(x * 40, y * 40, z * 40), leg = isLeg(cw); p.lg = leg; p.f = -1; if (p.g === 1) { set(p, "#c9a488"); p.fu = 0.4; return; } set(p, "#6a4c2c"); mix(p.a, "#d8b898", smooth(0.1, -0.5, ny) * (c === "tail" ? 0 : 1)); if (c === "head" || c.startsWith("ear")) { set(p, "#cfae90"); mix(p.a, "#8a6a4c", smooth(0.1, 0.8, ny) * smooth(-0.36, -0.3, z)); mix(p.a, "#7a5648", smooth(-0.404, -0.414, z)); mix(p.a, "#1a100a", smooth(0.0052, 0.003, hypot(abs(x) - 0.0065, (y - 0.169))) * (z < -0.412 ? 1 : 0)); if (z < -0.414) p.gl = 0.4; } if (leg > 0.5) mix(p.a, "#b8957a", smooth(0.075, 0.04, y) * 0.8); mix(p.a, w > 0 ? "#fff" : "#2a1a0c", abs(w) * 0.1); p.fu = 0.7; };
  S.mesh([-0.065, 0.13, -0.43, 0.065, 0.245, -0.222], 0.0062); S.mesh([-0.13, 0.082, -0.24, 0.13, 0.31, 0.2], [0.013, 0.013, 0.0145]); S.mesh([-0.09, 0.1, 0.18, 0.09, 0.27, 0.65], [0.0105, 0.0105, 0.0155]); for (const s of [1, -1]) { S.mesh(s > 0 ? [0.03, -0.004, -0.2, 0.12, 0.102, -0.09] : [-0.12, -0.004, -0.2, -0.03, 0.102, -0.09], 0.0068); S.mesh(s > 0 ? [0.03, -0.004, -0.02, 0.13, 0.102, 0.12] : [-0.13, -0.004, -0.02, -0.03, 0.102, 0.12], 0.0075); } S.mesh([-0.025, 0.14, -0.41, 0.025, 0.19, -0.3], 0.0062, 1);
  S.later.forEach((f) => f()); const R = rng(4);
  /* ena luska: zaobljena konica, izbočena z grebenom, z robom navzdol */
  const plate = () => { const o = [[0, 0], [-0.5, 0.12], [-0.56, 0.5], [-0.36, 0.82], [0, 1.0], [0.36, 0.82], [0.56, 0.5], [0.5, 0.12]], P = [0, 0.16, 0.45], I = []; for (const [x, z] of o) P.push(x, 0.05 * (1 - x * x * 3), z); for (const [x, z] of o) P.push(x * 1.0, -0.05, z * 0.985); for (let i = 0; i < 8; i++) { const a = 1 + i, b = 1 + (i + 1) % 8; I.push(0, a, b, a, a + 8, b, b, a + 8, b + 8); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
  const put = (q, dir, len, wd, tilt) => { const n = S.nrm(q), d = V3(...dir); d.addScaledVector(n, -d.dot(n)).normalize(); const W = S.weights(q.x, q.y, q.z)[0]; d.addScaledVector(n, tilt).normalize(); const X = V3().crossVectors(n, d).normalize(), Y = V3().crossVectors(d, X), M = new THREE.Matrix4().makeBasis(X.multiplyScalar(wd), Y.multiplyScalar(wd * 0.75), d.multiplyScalar(len)).setPosition(q.addScaledVector(n, 0.001)), v = R(), b = [...C("#5a3e20")], e = [...C("#a88350")]; mix(b, "#3c2712", v * 0.6); mix(e, "#c9a467", v * 0.7); S.add(plate(), M, W, (p) => { const c = [...b], t = clamp(p.z, 0, 1); mix(c, e, smooth(0.35, 0.95, t) * 0.85); mix(c, "#2a1a0c", p.y < 0 ? 0.6 : 0); mix(c, "#8f6e42", smooth(0.1, 0, abs(p.x)) * 0.35); return c; }, { gl: 0.28, fu: 0.25 }); };
  const rows = []; for (let z = -0.262, i = 0; z < 0.63; i++) { rows.push([z, i]); z += z < -0.2 ? 0.024 : z < 0.2 ? 0.031 : 0.029; }
  for (const [z, i] of rows) { const tail = z > 0.17, cy = z < 0.13 ? 0.2 : lerp(0.2, 0.162, (z - 0.13) / 0.49), am = tail ? PI : lerp(1.15, 1.95, smooth(-0.26, -0.05, z)), rr = z < -0.17 ? lerp(0.042, 0.064, (z + 0.26) / 0.09) : z < 0.13 ? 0.094 : lerp(0.08, 0.02, (z - 0.13) / 0.49), wd = lerp(0.052, 0.022, tail ? smooth(0.2, 0.6, z) : smooth(-0.1, -0.26, z)), n = max(3, Math.round(2 * am * rr / (wd * 0.86)));
    for (let j = 0; j < n + (tail ? 0 : 1); j++) { const an = tail ? (j + (i & 1) * 0.5) / n * TAU : lerp(-am, am, clamp((j + (i & 1) * 0.5) / n, 0, 1)); if (!tail && j === n && i & 1) continue; const q = S.hit([sin(an) * 0.3, cy + cos(an) * 0.3, z], [-sin(an), -cos(an), 0]); if (S.earAt(q) || q.y > 1) continue; put(q, [sin(an) * 0.05, 0, 1], wd * 1.18, wd, 0.16); } }
  for (const s of [1, -1]) { for (const [c, L, wd] of [["h", [[0.17, 0.055], [0.14, 0.035], [0.11, 0.02], [0.085, 0.035], [0.062, 0.055]], 0.034], ["f", [[0.16, -0.14], [0.13, -0.13], [0.1, -0.13], [0.072, -0.14]], 0.028]]) L.forEach(([y, z], i) => { for (const k of i & 1 ? [-0.6, 0.6] : [-1, 0, 1]) { const q = S.hit([s * 0.3, y, z + k * wd * 0.8], [-s, 0, 0]); if (q.x * s > 0.03 && q.x * s < 0.16) put(q, [0, -1, 0.15], wd * 1.15, wd, 0.14); } });
    /* kremplji */
    for (let i = -1; i <= 1; i++) { S.tube([[0.071 + i * 0.013, 0.03, -0.178], [0.071 + i * 0.015, 0.03, -0.198 - (i ? 0 : 0.008)], [0.071 + i * 0.016, 0.012, -0.214 - (i ? 0 : 0.012)]].map((p) => V3(p[0] * s, p[1], p[2])), (t) => 0.0068 * (1 - t * 0.8), (t) => (t < 0.3 ? "#8a7050" : "#e6d6b4"), "fC" + (s > 0 ? "R" : "L"), { n: 5, seg: 6, gl: 0.4 }); S.tube([[0.078 + i * 0.016, 0.018, 0.004], [0.078 + i * 0.017, 0.014, -0.01], [0.078 + i * 0.018, 0.004, -0.018]].map((p) => V3(p[0] * s, p[1], p[2])), (t) => 0.0065 * (1 - t * 0.7), "#d8c4a0", "hC" + (s > 0 ? "R" : "L"), { n: 3, seg: 5, gl: 0.4 }); } }
  /* jezik: dolga tanka cev na čeljusti, v mirovanju skrita v gobcu (raztegne se v gibanju) */
  S.info = { mouth: [0, 0.155, -0.41], anim: animLuskavec, lo: 0.9, lc: -0.85 }; return S;
}
const _t = V3(), LP = ["y", "z", "rx", "sp", "ch", "nk", "hd", "t1", "tn", "hz", "hy", "hs", "fy", "fz", "fx", "hyw", "lid"];
/* drže: y,z medenica; rx nagib; upogibi hrbtenice; rep t1 + tn·5; roke in noge v prostoru modela */
const LPOS = {
  stand: (t) => ({ y: 0.205, z: 0.05, rx: 0, sp: -0.1, ch: -0.05, nk: 0.05, hd: 0.05 + 0.05 * sin(t * 0.9), t1: 0.1, tn: 0.015, hz: 0.07, hy: 0, hs: 0, fx: 0.07, fy: 0.035, fz: -0.17, hyw: 0.3 * sin(t * 0.6), lid: 0 }),
  /* po zadnjih nogah: telo vodoravno nad nogami, prednji tački sklenjeni, rep je protiutež */
  walk: (t, p) => ({ y: 0.225 + 0.008 * cos(p * 2 * TAU), z: 0.0, rx: 0.3 + 0.03 * sin(p * 2 * TAU), sp: -0.12, ch: -0.16, nk: -0.12, hd: 0.0 + 0.05 * sin(t * 1.3), t1: -0.04, tn: -0.03, hz: 0.045, hy: 0, hs: 1, fx: 0.03, fy: 0.13 + 0.006 * sin(p * TAU), fz: -0.235, hyw: 0.22 * sin(t * 0.7), lid: 0 }),
  eat: (t) => ({ y: 0.2, z: 0.05, rx: -0.06, sp: -0.12, ch: -0.14, nk: -0.18 + 0.04 * sin(t * 2.1), hd: 0.02 + 0.05 * sin(t * 2.7), t1: 0.16, tn: 0.02, hz: 0.07, hy: 0, hs: 0, fx: 0.075, fy: 0.035, fz: -0.2, hyw: 0.28 * sin(t * 0.8), lid: 0.08 }),
  curl: (t) => ({ y: 0.215, z: 0.02, rx: -0.4, sp: -0.85, ch: -1.05, nk: -0.95, hd: -0.6, t1: 1.0, tn: 0.95, hz: -0.02, hy: 0.14, hs: 0, fx: 0.012, fy: 0.13, fz: -0.04, hyw: 0, lid: 1.3 }),
  sleep: (t) => ({ ...LPOS.curl(t) }),
};
function animLuskavec(m, s, dt) {
  const u = m.userData, B = u.B; dt = min(dt, 0.1); let A = u.A; if (!A) A = u.A = { t: rnd(0, 40), ph: Math.random(), v: 0, tu: 0, look: 0, w: { stand: 1 }, bl: 2, bk: 0, ef: 9, es: 1, et: 0, tg: 0 };
  const t = A.t += dt, act = s.act || "", v = abs(s.v || 0) / u.sc; A.v = damp(A.v, v, 6, dt); A.tu = damp(A.tu, s.turn || 0, 6, dt); A.look = damp(A.look, clamp(s.look || 0, -1, 1), 5, dt);
  const cur = act === "curl" || act === "sleep" || act === "bask" ? "curl" : act === "eat" || act === "graze" || act === "drink" || act === "dig" ? "eat" : act === "walk" || v > 0.05 || abs(s.turn || 0) > 0.3 ? "walk" : "stand", O = {}; for (const k of LP) O[k] = 0; let sm = 0;
  for (const k of ["stand", "walk", "eat", "curl"]) { A.w[k] = damp(A.w[k] || 0, k === cur ? 1 : 0, 4.5, dt); if (A.w[k] < 0.002) A.w[k] = 0; sm += A.w[k]; }
  const vv = max(A.v, act === "walk" ? 0.25 : 0, abs(A.tu) * 0.1), St = 0.24; A.ph = (A.ph + dt * vv / St) % 1; for (const k in A.w) if (A.w[k]) { const p = LPOS[k](t, A.ph), w = A.w[k] / sm; for (const q in p) O[q] += p[q] * w; }
  const cw = (A.w.curl || 0) / sm, br = sin(t * 1.7) * 0.012; B.root.rotation.set(0, 0, 0.05 * O.hs * sin(A.ph * TAU) + cw * 0.07 * sin(t * 1.1) - A.tu * 0.05); B.pel.position.set(0, O.y + br * 0.15, O.z); B.pel.rotation.set(O.rx, A.tu * -0.05 * (1 - cw), 0); const bd = A.tu * 0.1 * (1 - cw), hy = (O.hyw + A.look) * (1 - cw);
  B.sp1.rotation.set(O.sp + br, bd, 0); B.chest.rotation.set(O.ch, bd, 0); B.nk1.rotation.set(O.nk, bd + hy * 0.45, 0); B.head.rotation.set(O.hd, hy * 0.55, 0); for (let i = 1; i <= 6; i++) B["t" + i].rotation.set(i === 1 ? O.t1 : O.tn * (1 + cw * (i - 3.5) * 0.09), (1 - cw) * (0.05 * sin(t * 1.1 - i * 0.7) - A.tu * 0.05 + 0.05 * O.hs * sin(A.ph * TAU - i * 0.5)), 0);
  for (const S of [1, -1]) { const n = S > 0 ? "R" : "L", q = (A.ph + (S > 0 ? 0 : 0.5)) % 1, st = q < 0.6, a = st ? q / 0.6 : (q - 0.6) / 0.4, sz = (st ? lerp(-0.5, 0.5, a) : lerp(0.5, -0.5, smooth(0, 1, a))) * St * 0.6 * O.hs * min(1, vv * 8), up = (st ? 0 : sin(a * PI)) * 0.05 * O.hs * min(1, vv * 8), hb = 0.04 + O.hy + up;
    ik(u, ["hA" + n, "hB" + n, "hC" + n], S * lerp(0.078, 0.025, cw), hb, O.hz + sz, S * 0.3, 0.1, -1, -up * 7 + cw * 0.6, 0, 0, S);
    ik(u, ["fA" + n, "fB" + n, "fC" + n], S * O.fx, O.fy, O.fz + 0.0, S * 0.5, -0.1, 1, O.hs * -0.9 - cw, S * O.hs * 0.5, 0, S); }
  B.jaw.rotation.x = -0.18 * (A.w.eat || 0);
  /* jezik */
  let g = u.tng; const e = (A.w.eat || 0) / sm; if (!g && e > 0.05) { const G = new THREE.CapsuleGeometry(0.0042, 1, 4, 8).rotateX(PI / 2).translate(0, 0, -0.5); g = u.tng = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ color: "#e2707c", roughness: 0.35 })); m.add(g); }
  if (g) { const k = e * (0.35 + 0.65 * max(0, sin(t * 5.5))); g.visible = k > 0.05; if (g.visible) { const [Q, P] = modelOf(B.head); _t.set(0, -0.0365, -0.138).applyQuaternion(Q).add(P).multiplyScalar(u.sc); g.position.copy(_t); g.quaternion.copy(Q); g.rotateX(-0.25 + 0.12 * sin(t * 9)); g.rotateY(0.25 * sin(t * 3.3)); g.scale.set(u.sc, u.sc, 0.16 * k * u.sc); } }
  face(u, A, { ear: 0, lid: O.lid }, dt);
}

const F = (o) => ({ s: 4.2, rim: 0.6, ...o });
export const ANIMALS = {
  /* mum:true = košuta brez rogovja */
  jelen: { make: (o = {}) => { const v = o.young ? "y" : o.mum ? "m" : "s", s = o.young ? 0.66 : o.mum ? 1.12 : 1.28; return make("jelen", template("dJel" + v, () => jelenSkin(v), F({ s: 3.6, r: 0.0045 })), s, { r: 0.33 * s, h: (v === "s" ? 1.95 : 1.5) * s, len: 1.45 * s, young: !!o.young }); }, move: "walk", speed: 1.15, acts: ["graze", "drink", "call", "sleep"] },
  prasic: { make: (o = {}) => { const s = o.young ? 0.44 : 1.08; return make("prasic", template("dPra" + !!o.young, () => prasicSkin(!!o.young), o.young ? F({ s: 3.4 }) : { s: 2.3, n: 0.02, d: 0.9, rim: 0.45 }), s, { r: 0.33 * s, h: 0.95 * s, len: 1.6 * s, young: !!o.young }); }, move: "walk", speed: 0.95, acts: ["dig", "care", "sleep"] },
  gams: { make: (o = {}) => { const s = o.young ? 0.46 : 0.84; return make("gams", template("dGam" + !!o.young, () => gamsSkin(!!o.young), F({ s: 3.2, n: 0.015, d: 0.65 })), s, { r: 0.33 * s, h: (o.young ? 1.4 : 1.6) * s, len: 1.35 * s, young: !!o.young }); }, move: "walk", speed: 1.0, acts: ["graze", "jump", "care", "sleep"] },
  kozorog: { make: () => make("kozorog", template("dKoz", kozorogSkin, F({ s: 3, n: 0.015, d: 0.65 })), 0.96, { r: 0.36, h: 1.65, len: 1.4 }), move: "walk", speed: 0.9, acts: ["watch", "graze", "bask", "sleep"] },
  luskavec: { make: () => make("luskavec", template("dLus", luskavecSkin, { t: "hide", s: 5, n: 0.004, d: 0.4, rough: 0.6, rim: 0.2 }), 1.25, { r: 0.22, h: 0.42, len: 1.3 }), move: "walk", speed: 0.4, acts: ["eat", "curl", "walk"] },
};
