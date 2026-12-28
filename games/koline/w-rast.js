/* ===========================================================
   MESAR NA KOLINAH — pozno jesensko rastje. Uporabi isti sejalnik kot
   gozd (Narava.put / sow), le da vrste tu dobijo zimsko podobo:
   buk* golo gozdno drevo · hra hrast z rjavim listjem · bre gola breza ·
   mac/mac1 jablana in hruška · hraS vaška lipa · les golo grmovje ·
   grm živa meja · rus trta ob kolu · bor zeljna glava · sle koruzna kopa ·
   rog suho ločje
   =========================================================== */
import { KIND, limb, card, ball, barkM, beechM, birchM, oakL, petM } from "../dnevnik/w-narava.js";
import { THREE, TAU, S, P, twigL, twigB, lathe, TM, V, lerp, mulb } from "./w-mat.js";

const C = new THREE.Color();
/* šop vejic, obrnjen navzven in navzgor */
const twig = (b, R, mat, x, y, z, dx, dy, dz, s, c) => { C.set(c).multiplyScalar(0.8 + R() * 0.4); const a = Math.atan2(dx, dz), t = Math.atan2(Math.hypot(dx, dz), Math.max(0.05, dy)); for (const e of [0, 1]) { const g = new THREE.PlaneGeometry(s, s); g.translate(0, s * 0.46, 0); b.geo(mat, g, TM(x, y, z, t * 0.8, a, 0).multiply(TM(0, 0, 0, 0, e * 1.57 + R() * 0.7, 0)), C); const q = b._g(mat).n, n = V(dx, dy + 0.8, dz).normalize(); for (let i = q.length - 12; i < q.length; i += 3) { q[i] = n.x; q[i + 1] = n.y; q[i + 2] = n.z; } } };
/* golo drevo: deblo, glavne veje, stranske veje, vejice */
function bare(b, R, q, o) {
  const { H, h0, r, W, n, bark, col, tw = twigL, tc = "#b9a58e", up = 0.55, ts = 1.5, lean = 0.3 } = o, lx = (R() - 0.5) * lean;
  limb(b, bark, [[0, -0.5, 0], [0.01, 0.3, 0], [lx * 0.4, h0, 0.06], [lx, lerp(h0, H, 0.55), -0.05], [lx * 1.3, H * 0.96, 0.04]], [r * 1.7, r * 1.05, r * 0.82, r * 0.42, r * 0.06], col, q ? 5 : 11, q ? 1 : 3, q ? null : (a, t) => 1 + Math.max(0, 1 - t * 8) * 0.25 * Math.sin(a * 5));
  for (let i = 0; i < n; i++) {
    const t = i / Math.max(1, n - 1), a = i * 2.39996 + R() * 0.4, y0 = lerp(h0 * 0.86, H * 0.86, t), k = (1 - t * 0.72) * (0.8 + R() * 0.35), d = W * k, rise = d * up + (1 - t) * 0.5, sx = lx * t, p = (u, da = 0, dy = 0) => [sx + Math.cos(a + da) * d * u, y0 + rise * Math.pow(u, 0.8) + dy, Math.sin(a + da) * d * u], rb = r * 0.42 * (1 - t * 0.62);
    limb(b, bark, [[sx * 0.8, y0 - 0.12, 0], p(0.35, 0.08), p(0.7, -0.08, 0.1), p(1, 0.03, 0.25)], [rb, rb * 0.72, rb * 0.42, rb * 0.12], col, q ? 3 : 6, q ? 1 : 2);
    const e = p(1, 0.03, 0.2), dx = Math.cos(a), dz = Math.sin(a), s = ts * (q ? 1.75 : 1) * (0.8 + k * 0.35); twig(b, R, tw, e[0] - dx * 0.25, e[1] - 0.15, e[2] - dz * 0.25, dx, 0.7, dz, s, tc);
    for (const [u, da] of q ? [[0.55, 0.6]] : [[0.45, 0.55], [0.6, -0.6], [0.8, 0.42]]) { const m = p(u), a2 = a + da * 1.5, l = d * 0.38, f = [m[0] + Math.cos(a2) * l, m[1] + l * 0.75, m[2] + Math.sin(a2) * l]; if (!q) limb(b, bark, [m, [(m[0] + f[0]) / 2, (m[1] + f[1]) / 2 - 0.03, (m[2] + f[2]) / 2], f], [rb * 0.42, rb * 0.28, rb * 0.08], col, 4, 1); twig(b, R, tw, m[0] + (f[0] - m[0]) * 0.6, m[1] + (f[1] - m[1]) * 0.6, m[2] + (f[2] - m[2]) * 0.6, Math.cos(a2), 0.9, Math.sin(a2), s * 0.9, tc); }
  }
  twig(b, R, tw, lx * 1.2, H * 0.9, 0, 0.1, 1, 0.1, ts * (q ? 1.6 : 1.1), tc);
}
const forest = (v) => (b, R, q) => bare(b, R, q, { H: [15, 13, 16.5][v], h0: [5, 4, 6][v], r: 0.32, W: [4.2, 4.4, 3.8][v], n: q ? 8 : 13, bark: beechM, col: ["#a7a094", "#9a9084", "#a39c92"][v], tc: ["#b59f88", "#a89078", "#bca894"][v], up: 0.85, ts: 2.5 });
KIND.buk = forest(0); KIND.buk1 = forest(1); KIND.buk2 = forest(2);
KIND.hra = (b, R, q) => { bare(b, R, q, { H: 9.4, h0: 2.9, r: 0.5, W: 4.6, n: q ? 7 : 10, bark: barkM, col: "#8d7a64", tc: "#a08a70", up: 0.5, ts: 2 }); for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 1.6 + (i % 3) * 1.1, y = 4.6 + (i % 4) * 1.2; ball(b, R, oakL, Math.cos(a) * d, y, Math.sin(a) * d, 1.25, q ? 4 : 9, ["#a8743c", "#8f5f30", "#b98548"][i % 3], q ? 2.1 : 1.25, 1.8); } };
KIND.hraS = (b, R, q) => bare(b, R, q, { H: 12.5, h0: 3.1, r: 0.72, W: 6.4, n: q ? 12 : 20, bark: barkM, col: "#8f8070", tc: "#b39c84", up: 0.62, ts: 2.5 });
KIND.bre = (b, R, q) => { bare(b, R, q, { H: 11, h0: 3.4, r: 0.15, W: 2, n: q ? 7 : 13, bark: birchM, col: "#ffffff", tw: twigB, tc: "#b9a090", up: 1, ts: 1.7 }); };
KIND.mac = (b, R, q) => { bare(b, R, q, { H: 4.4, h0: 1.6, r: 0.17, W: 2.3, n: q ? 6 : 9, bark: barkM, col: "#8b7b69", tc: "#a8907a", up: 0.6, ts: 1.15 }); if (!q) for (let i = 0; i < 7; i++) { const a = i * 2.4, d = 1.1 + (i % 3) * 0.4; b.sph(P.paint, Math.cos(a) * d, 2.6 + (i % 4) * 0.33, Math.sin(a) * d, 0.045, i % 2 ? "#c8402c" : "#d08a2c", 1, 1, 7); } };
KIND.mac1 = (b, R, q) => bare(b, R, q, { H: 7.2, h0: 2.1, r: 0.21, W: 2.1, n: q ? 7 : 11, bark: barkM, col: "#7f7264", tc: "#a08a78", up: 1.15, ts: 1.4 });
KIND.les = (b, R, q) => { for (let i = 0; i < (q ? 5 : 11); i++) { const a = i * 2.4 + R(), d = 0.5 + R() * 0.8, y = 1.2 + R() * 0.9; limb(b, beechM, [[0, -0.1, 0], [Math.cos(a) * d * 0.4, y * 0.5, Math.sin(a) * d * 0.4], [Math.cos(a) * d, y, Math.sin(a) * d]], [0.035, 0.022, 0.007], "#8f7c68", q ? 3 : 4, q ? 1 : 2); twig(b, R, i % 3 ? twigL : twigB, Math.cos(a) * d * 0.7, y * 0.6, Math.sin(a) * d * 0.7, Math.cos(a), 1.6, Math.sin(a), q ? 1.7 : 1.15, i % 2 ? "#b09a80" : "#a88874"); } };
/* suho ločje */
KIND.rog = (b, R) => { for (let i = 0; i < 15; i++) { const a = i * 2.4 + R(), d = 0.05 + R() * 0.32, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.9 + R() * 0.7, g = new THREE.PlaneGeometry(0.028, h, 1, 4), Q = g.attributes.position; g.translate(0, h / 2, 0); for (let k = 0; k < Q.count; k++) { const t = Q.getY(k) / h; Q.setX(k, Q.getX(k) * (1 - t * t)); Q.setZ(k, t * t * 0.2 * h); } g.computeVertexNormals(); b.geo(petM, g, TM(x, 0, z, 0, a, 0), ["#bfa870", "#a8925e", "#cdb882"][i % 3]); if (i % 3 === 0) { limb(b, petM, [[x, 0, z], [x, h * 0.6, z], [x + 0.02, h * 1.12, z]], [0.008, 0.007, 0.004], "#b09a68", 5, 1); b.cap(S.matte, x + 0.018, h * 1.02, z, 0.026, 0.15, "#5b3820"); } } };
/* zelje na vrtu */
KIND.bor = (b, R) => { for (let i = 0; i < 11; i++) { const o = i / 11, a = i * 2.39996, L = lerp(0.3, 0.15, o), w = lerp(0.17, 0.12, o), tl = lerp(1.25, 0.35, o), g = new THREE.PlaneGeometry(2 * w, L, 6, 5), Q = g.attributes.position; g.translate(0, L / 2, 0); for (let k = 0; k < Q.count; k++) { const u = Q.getX(k) / w, v = Q.getY(k) / L, e = Math.sin(Math.min(1, v * 1.25 + 0.12) * Math.PI * 0.62) * (v > 0.8 ? 1 - (v - 0.8) * 1.6 : 1); Q.setX(k, u * w * e); Q.setZ(k, -0.05 * (1 - u * u) + v * v * lerp(0.03, -0.1, o) + Math.sin(u * 9 + i) * 0.012 * v); } g.computeVertexNormals(); C.set(["#5f8464", "#6c9470", "#7ba67a", "#93b987"][Math.min(3, (o * 4) | 0)]).multiplyScalar(0.88 + R() * 0.2); b.geo(petM, g, TM(Math.sin(a) * 0.03, 0.03 + o * 0.03, Math.cos(a) * 0.03, 0, a, 0).multiply(TM(0, 0, 0, tl, 0, 0)), C); } b.sph(petM, 0, 0.13, 0, 0.105, "#b2cf98", 0.95, 1, 12); };
/* koruznica, povezana v kopo */
KIND.sle = (b, R) => { for (let i = 0; i < 46; i++) { const a = i * 2.39996, r = 0.62 * (0.75 + R() * 0.3), h = 1.75 + R() * 0.4, tx = Math.cos(a) * 0.1, tz = Math.sin(a) * 0.1; limb(b, petM, [[Math.cos(a) * r, 0, Math.sin(a) * r], [tx, h * 0.72, tz], [-tx * 2.6, h, -tz * 2.6]], [0.016, 0.013, 0.004], ["#c2a45e", "#ae8f4c", "#d2b672"][i % 3], 4, 1); if (i % 2) { const g = new THREE.PlaneGeometry(0.075, 0.75, 1, 3), Q = g.attributes.position; for (let k = 0; k < Q.count; k++) { const t = (Q.getY(k) + 0.375) / 0.75; Q.setZ(k, t * t * 0.3); Q.setX(k, Q.getX(k) * (1 - t * 0.7)); } g.computeVertexNormals(); const u = 0.35 + R() * 0.4; b.geo(petM, g, TM(Math.cos(a) * r * (1 - u * 0.8), u * 1.5, Math.sin(a) * r * (1 - u * 0.8), -0.5, a + R(), 2.4), "#cbb074"); } } const g = new THREE.TorusGeometry(0.19, 0.022, 5, 16); b.geo(petM, g, TM(0, 1.32, 0, 1.57), "#8f7440"); };
/* trta ob kolu */
KIND.rus = (b, R, q) => { limb(b, S.wood, [[0.07, -0.2, 0], [0.07, 1.9, 0]], [0.035, 0.03], "#9a8a74", 5, 1); limb(b, barkM, [[0, -0.1, 0], [0.05, 0.4, 0.04], [-0.02, 0.85, 0], [0.04, 1.15, 0]], [0.045, 0.035, 0.032, 0.03], "#6f5a48", q ? 4 : 6, 2); for (const e of [-1, 1]) limb(b, barkM, [[0.03, 1.1, 0], [0.35 * e, 1.35, 0.05], [0.8 * e, 1.18, 0], [1.05 * e, 1.12, 0.04]], [0.022, 0.016, 0.012, 0.005], "#8c6a50", 4, 2); if (!q) for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.45; C.set(["#a85a2a", "#c08a3a", "#8f4426", "#b8742e"][i]); const g = new THREE.CircleGeometry(0.05, 5); b.geo(petM, g, TM(x, 1.2 - (i % 2) * 0.1, 0.05, R(), R() * 6, 0.4), C); } };
/* živa meja: gaber z rjavimi listi */
KIND.grm = (b, R, q) => { for (const [x, y, z, r, c] of [[0, 0.6, 0, 0.72, "#7f7a44"], [0.6, 0.42, 0.22, 0.52, "#8f7a42"], [-0.55, 0.46, -0.26, 0.52, "#6f7440"], [0.05, 0.36, 0.6, 0.45, "#93824c"]]) ball(b, R, oakL, x, y, z, r, q ? 5 : 13, c, q ? 1.1 : 0.66); };
export { limb, card, ball };
