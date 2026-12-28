/* ===========================================================
   ZMAJEVA JAJCA — sestavni deli: snovi, prastara drevesa, gobe,
   kristali, plameni, pajčevine, lava, slap, luna
   =========================================================== */
import { THREE, TAU, LITE, lerp, clamp, smooth, V, T, M, tex, Batch, TM, wind, mulb, limb, card, ball, pad, barkM, birchL, oakL, smallL, beechL, petM, glossM, rockM, ID, n3 } from "../dnevnik/w-narava.js";

/* moč sija (spreminja jo čas dneva; svetila so ves čas ista) */
export const GL = { night: { value: 0 }, win: { value: 0 }, crys: { value: 1 }, rune: { value: 1 }, lava: { value: 1 } };
const wrapDraw = (s, a, b, m, f) => { for (const dx of a < m ? [0, s] : a > s - m ? [0, -s] : [0]) for (const dy of b < m ? [0, s] : b > s - m ? [0, -s] : [0]) f(a + dx, b + dy); };

/* ---------- teksture sten ---------- */
const plasterT = tex(256, (x, s) => { const R = mulb(3); x.fillStyle = "#e4e0d6"; x.fillRect(0, 0, s, s); for (let i = 0; i < 260; i++) { const r = 6 + R() * 26, v = R() < 0.5 ? "255,253,246" : "150,138,118"; wrapDraw(s, R() * s, R() * s, 34, (a, b) => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(${v},.22)`); g.addColorStop(1, `rgba(${v},0)`); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); }); } for (let i = 0; i < 700; i++) { x.strokeStyle = `rgba(90,80,64,${0.05 + R() * 0.16})`; x.lineWidth = 0.6 + R(); const l = 4 + R() * 12, q = R() * TAU; wrapDraw(s, R() * s, R() * s, 18, (a, b) => { x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(q) * l, b + Math.sin(q) * l * 0.4); x.stroke(); }); } });
/* zid iz lomljenega kamna */
const masonT = tex(512, (x, s) => { const R = mulb(9); x.fillStyle = "#6f6a62"; x.fillRect(0, 0, s, s); const rows = 8, rh = s / rows; for (let j = 0; j < rows; j++) { let a = -(j % 2) * 34; const st = a; while (a < s + st) { const w = 48 + R() * 52, e = Math.min(a + w, s + st), W = e - a < 26 ? e - a : e - a, v = 150 + R() * 80 | 0, g = x.createLinearGradient(0, j * rh, 0, (j + 1) * rh); g.addColorStop(0, `rgb(${v + 16},${v + 13},${v + 6})`); g.addColorStop(1, `rgb(${v * 0.76 | 0},${v * 0.75 | 0},${v * 0.72 | 0})`); for (const o of [0, s]) { x.fillStyle = g; x.beginPath(); x.roundRect(a + o + 2.5, j * rh + 2.5, W - 5, rh - 5, 9); x.fill(); for (let k = 0; k < 14; k++) { x.fillStyle = `rgba(${k % 2 ? "255,250,240" : "50,46,40"},${0.05 + R() * 0.12})`; x.beginPath(); x.arc(a + o + 6 + R() * (W - 12), j * rh + 6 + R() * (rh - 12), 1 + R() * 5, 0, TAU); x.fill(); } } a = e; } } });
/* slama */
const thatchT = tex(256, (x, s) => { const R = mulb(5); x.fillStyle = "#8d7a4c"; x.fillRect(0, 0, s, s); for (let i = 0; i < 3400; i++) { const v = 100 + R() * 140 | 0, l = 18 + R() * 44; x.strokeStyle = `rgba(${v},${v * 0.86 | 0},${v * 0.56 | 0},.75)`; x.lineWidth = 0.7 + R() * 1.4; const q = (R() - 0.5) * 7; wrapDraw(s, R() * s, R() * s, 64, (a, b) => { x.beginPath(); x.moveTo(a, b); x.lineTo(a + q, b + l); x.stroke(); }); } });
const std = (t, s, o = {}) => { const m = new THREE.MeshStandardMaterial(Object.assign({ map: t, bumpMap: t, bumpScale: 2.5, vertexColors: true, roughness: 0.95 }, o)); m.userData.s = s; return m; };
export const plasterM = std(plasterT, 3, { bumpScale: 0.8 }), masonM = std(masonT, 3.2, { bumpScale: 4 }), thatchM = std(thatchT, 1.6, { bumpScale: 3 }), shingleM = std(T.wood, 1.1, { bumpScale: 1.5 }); shingleM.userData.bev = plasterM.userData.bev = thatchM.userData.bev = 0;
export const clothM = new THREE.MeshStandardMaterial({ map: T.cloth, vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }); clothM.userData.s = 1;
/* zastave: valovijo v vetru; uv.x = razdalja od droga */
export const flagM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }); flagM.defines = { USE_UV: "" };
flagM.onBeforeCompile = (s) => { s.uniforms.wt = wind; s.vertexShader = "uniform float wt;\n" + s.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position; { float k = uv.x; transformed += normal*sin(wt*4.-uv.x*7.+position.x+position.z)*.16*k; transformed.y -= k*k*.12; }"); }; flagM.customProgramCacheKey = () => "jzastava";

/* sijoča snov: barva oglišča se prišteje kot lastna svetloba */
export function glowMat(key, u, k = 1, o = {}, rim = 0) {
  const m = new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.5 }, o)); m.userData.bev = 0; m.customProgramCacheKey = () => "jsij" + key;
  m.onBeforeCompile = (s) => { s.uniforms.gl = u; s.uniforms.wt = wind; s.fragmentShader = "uniform float gl, wt;\n" + s.fragmentShader.replace("#include <emissivemap_fragment>", rim ? `{ float fr = 1.-abs(dot(normalize(normal), normalize(vViewPosition))); totalEmissiveRadiance += vColor.rgb*gl*(${(k * 0.35).toFixed(2)}+${k.toFixed(2)}*fr*fr*fr*1.6)*(.88+.12*sin(wt*1.3+vViewPosition.x*.2)); }` : `totalEmissiveRadiance += vColor.rgb*gl*${k.toFixed(2)};`); }; return m;
}
export const lumM = glowMat("lum", GL.night, 1.5), winM = glowMat("okno", GL.win, 2.4, { roughness: 0.18 }), crysM = glowMat("kris", GL.crys, 1.5, { roughness: 0.12, flatShading: true }, 1), runeM = glowMat("runa", GL.rune, 2.4), capM = glowMat("klobuk", GL.night, 0.24, { roughness: 0.42 });

/* ===========================================================
   DREVESA IN GOBE
   =========================================================== */
const C = new THREE.Color();
const vineLeaf = (b, R, x, y, z, L) => { limb(b, barkM, [[x, y, z], [x + 0.1, y - L * 0.5, z], [x, y - L, z + 0.06]], [0.022, 0.018, 0.008], "#5d6a3c", 4, 2); for (let i = 0; i < L * 3; i++) { const t = i / (L * 3); C.set("#5c8436").multiplyScalar(0.7 + R() * 0.4); card(b, smallL, x, y - t * L - 0.1, z, 0.42, 0.42, R() - 0.5, R() * TAU, R() * TAU, C, R() - 0.5, 0.6, R() - 0.5); } };
export const MK = {
  /* prastari velikan: ogromno razbrazdano deblo s koreninami, visoka krošnja, obraz iz grč, viseče ovijalke */
  vel(b, R, q, v = 0) {
    const H = v ? 25 : 28, bc = v ? "#7d6a56" : "#87745e", tr = [[0, -1.2, 0], [0.05, 0.9, 0], [v ? 0.7 : -0.5, 6.5, 0.3], [v ? -0.2 : 0.5, 13, -0.3], [0, H * 0.72, 0]];
    limb(b, barkM, tr, [3.1, 1.95, 1.42, 1.1, 0.5], bc, q ? 9 : 34, q ? 2 : 6, q ? null : (a, t) => 1 + Math.sin(a * 11 + t * 9) * 0.03 + Math.sin(a * 5 + t * 6 + v) * 0.05 + Math.max(0, 1 - t * 4.6) * Math.max(0, Math.sin(a * 3 + 0.8 + v)) * 0.55);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + R() * 0.5, L = 3.3 + R() * 1.6; limb(b, barkM, [[Math.cos(a) * 1.1, 1.5, Math.sin(a) * 1.1], [Math.cos(a) * 2.0, 0.55, Math.sin(a) * 2.0], [Math.cos(a + 0.2) * L * 0.75, 0.16, Math.sin(a + 0.2) * L * 0.75], [Math.cos(a + 0.1) * L, -0.5, Math.sin(a + 0.1) * L]], [0.62, 0.46, 0.27, 0.12], bc, q ? 4 : 9, q ? 1 : 3); }
    const n = q ? 8 : 11; for (let i = 0; i < n; i++) {
      const t = i / (n - 1), a = i * 2.39996 + v, y0 = lerp(7.5, H * 0.68, t), d = lerp(7.6, 3.4, t) * (0.85 + R() * 0.3), y = y0 + 2.4 + R() * 1.8 + t * 2, x = Math.cos(a) * d, z = Math.sin(a) * d;
      limb(b, barkM, [[0, y0 - 0.6, 0], [x * 0.36, y0 + 0.9, z * 0.36], [x * 0.7, y - 0.9, z * 0.7], [x, y, z]], [0.62 * (1.2 - t * 0.6), 0.4 * (1.2 - t * 0.6), 0.24, 0.07], bc, q ? 4 : 8, q ? 1 : 3);
      const g = ["#4f7a30", "#5d8a38", "#456e2a", "#6d9640"][i % 4]; ball(b, R, oakL, x * 0.98, y + 0.4, z * 0.98, 2.7, q ? 10 : 30, g, q ? 3.7 : 2.3, 1.55); ball(b, R, oakL, x * 0.52, y + 1.6, z * 0.52, 2.4, q ? 7 : 20, "#5a8436", q ? 3.6 : 2.3, 1.5);
      if (!q && i < 8) for (let k = 0; k < 2; k++) { const u = 0.55 + k * 0.3; vineLeaf(b, R, x * u + R() - 0.5, y - 0.3, z * u + R() - 0.5, 2.2 + R() * 3); }
    }
    ball(b, R, oakL, 0, H * 0.84, 0, 3.4, q ? 12 : 40, "#749e44", q ? 4 : 2.4, 1.4);
    if (!q) {   /* obraz: globoke očesne dupline, nos iz grče, usta; oči se ponoči zasvetijo */
      const at = (a, y) => { const k = 1.72 - (y - 2.4) * 0.045; return [Math.cos(a) * k + 0.05 + (v ? 0.12 : -0.08), y, Math.sin(a) * k + 0.05]; };
      for (const e of [-1, 1]) { const [x, y, z] = at(Math.PI / 2 + e * 0.27, 3.5); b.sph(M.matte, x, y, z, 0.27, "#140d08", 1.15, 0.7, 14); limb(b, barkM, [[x - 0.42, y + 0.2 + e * 0.1, z + 0.04], [x, y + 0.42, z + 0.2], [x + 0.42, y + 0.2 - e * 0.1, z + 0.04]], [0.07, 0.15, 0.07], bc, 7, 3); b.sph(lumM, x, y - 0.03, z + 0.15, 0.072, "#ffd23c", 1, 0.8, 10); }
      { const [x, y, z] = at(Math.PI / 2, 2.85); limb(b, barkM, [[x, y + 0.55, z - 0.05], [x + 0.03, y + 0.1, z + 0.3], [x, y - 0.25, z + 0.05]], [0.12, 0.23, 0.1], bc, 8, 3); limb(b, M.matte, [[x - 0.62, y - 0.55, z - 0.12], [x - 0.2, y - 0.75, z + 0.03], [x + 0.25, y - 0.7, z + 0.03], [x + 0.6, y - 0.45, z - 0.12]], [0.05, 0.11, 0.11, 0.04], "#1a110a", 7, 3); }
    }
  },
  vel1(b, R, q) { MK.vel(b, R, q, 1); },
  /* suho skrivenčeno drevo */
  mrt(b, R, q, v = 0) {
    const bc = v ? "#6a6058" : "#5c534b", H = v ? 7.4 : 5.8, k = v ? 1 : -1, tr = [[0, -0.6, 0], [0.1 * k, 0.5, 0], [0.75 * k, H * 0.38, 0.2], [0.2 * k, H * 0.68, -0.1], [0.9 * k, H, 0.2]]; limb(b, barkM, tr, [0.72, 0.4, 0.3, 0.2, 0.03], bc, q ? 6 : 14, q ? 1 : 4, q ? null : (a, t) => 1 + Math.sin(a * 5 + t * 12) * 0.09 + Math.max(0, 1 - t * 5) * Math.max(0, Math.sin(a * 4)) * 0.6);
    const n = v ? 8 : 7; for (let i = 0; i < n; i++) { const t = 0.36 + i / n * 0.56, a = i * 2.4 + v, L = (1 - t * 0.55) * 3.4, y = H * t, sx = k * (t < 0.55 ? 0.62 : 0.35), p = (u, dy, da = 0) => [sx + Math.cos(a + da) * L * u, y + dy, Math.sin(a + da) * L * u]; limb(b, barkM, [[sx * 0.9, y - 0.2, 0], p(0.35, 0.55), p(0.65, 0.35, 0.25), p(1, 1.15, 0.1)], [0.17, 0.115, 0.07, 0.012], bc, q ? 4 : 7, q ? 1 : 3); if (!q) for (const [u, da, l] of [[0.5, 0.8, 0.5], [0.72, -0.7, 0.42], [0.82, 0.6, 0.35]]) { const s = p(u, 0.42, 0.18); limb(b, barkM, [s, [s[0] + Math.cos(a + da) * L * l * 0.5, s[1] + 0.12, s[2] + Math.sin(a + da) * L * l * 0.5], [s[0] + Math.cos(a + da * 1.3) * L * l, s[1] + 0.62, s[2] + Math.sin(a + da * 1.3) * L * l]], [0.05, 0.032, 0.006], bc, 4, 2); } }
  },
  mrt1(b, R, q) { MK.mrt(b, R, q, 1); },
  /* vrba žalujka */
  vrb(b, R, q) {
    const bc = "#7b6d58"; limb(b, barkM, [[0, -0.6, 0], [0.05, 0.6, 0], [0.3, 2.4, 0.1], [0, 4.2, 0]], [0.85, 0.48, 0.4, 0.3], bc, q ? 6 : 14, q ? 1 : 3, q ? null : (a, t) => 1 + Math.sin(a * 7 + t * 5) * 0.06 + Math.max(0, 1 - t * 4) * Math.max(0, Math.sin(a * 5)) * 0.4);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + R() * 0.3, d = 2.6 + (i % 3) * 0.7, y = 6 + (i % 2) * 0.8; limb(b, barkM, [[0, 3.7, 0], [Math.cos(a) * d * 0.5, y - 0.2, Math.sin(a) * d * 0.5], [Math.cos(a) * d, y - 0.4, Math.sin(a) * d]], [0.2, 0.12, 0.03], bc, q ? 4 : 6, 2); }
    ball(b, R, birchL, 0, 6.2, 0, 2.8, q ? 12 : 36, "#88a948", q ? 2.8 : 1.7, 1.1); const n = q ? 22 : 62; for (let i = 0; i < n; i++) { const a = i * 2.39996, d = 2.5 + (i % 4) * 0.42 + R() * 0.3, L = 3.4 + R() * 1.7, y = 6.4 - (d - 2.5) * 0.5; C.set(["#8fae48", "#7f9f3e", "#9cba54"][i % 3]).multiplyScalar(0.75 + R() * 0.35); const g = new THREE.PlaneGeometry(q ? 1.9 : 1.05, L, 1, 3), P = g.attributes.position; for (let k = 0; k < P.count; k++) { const t = 0.5 - P.getY(k) / L; P.setZ(k, Math.sin(t * 1.5) * 0.55); P.setX(k, P.getX(k) * (1 - t * 0.45)); } b.geo(birchL, g, TM(Math.cos(a) * d, y - L / 2, Math.sin(a) * d, 0, Math.PI / 2 - a, 0), C); const N = b._g(birchL).n; for (let z = N.length - P.count * 3; z < N.length; z += 3) { N[z] = Math.cos(a) * 0.8; N[z + 1] = 0.6; N[z + 2] = Math.sin(a) * 0.8; } }
  },
  /* stepsko drevo z ravno zlato krošnjo */
  aka(b, R, q) {
    const bc = "#94785a"; limb(b, barkM, [[0, -0.5, 0], [0.1, 0.6, 0], [0.5, 2.2, 0.1], [0.3, 3.6, 0]], [0.5, 0.3, 0.24, 0.2], bc, q ? 5 : 11, q ? 1 : 3); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3, d = 2.7 + (i % 2) * 0.9, y = 5.6 + (i % 3) * 0.45; limb(b, barkM, [[0.3, 3.3, 0], [Math.cos(a) * d * 0.45, 4.6, Math.sin(a) * d * 0.45], [Math.cos(a) * d, y, Math.sin(a) * d]], [0.17, 0.1, 0.03], bc, q ? 4 : 6, q ? 1 : 3); pad(b, R, smallL, Math.cos(a) * d, y + 0.1, Math.sin(a) * d, 2.1, 0.6, q ? 7 : 20, ["#b7a542", "#c4b04c", "#a2983c"][i % 3], q ? 2.4 : 1.25, 0, 0); } pad(b, R, smallL, 0.2, 6.6, 0, 2.3, 0.7, q ? 8 : 22, "#cbb752", q ? 2.4 : 1.3, 0, 0);
  },
  /* košat strašljiv trs z bodicami za barje in sotesko */
  trn(b, R) { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + R(), L = 0.9 + R() * 0.9; const p = [[0, -0.1, 0], [Math.cos(a) * L * 0.5, 0.75 + R() * 0.4, Math.sin(a) * L * 0.5], [Math.cos(a) * L, 0.5 + R() * 0.4, Math.sin(a) * L], [Math.cos(a) * L * 1.35, 0.02, Math.sin(a) * L * 1.35]]; limb(b, barkM, p, [0.045, 0.036, 0.026, 0.01], "#54453e", 5, 3); for (let k = 0; k < 6; k++) { const u = k / 6, j = Math.min(2, u * 3 | 0), f = u * 3 - j, x = lerp(p[j][0], p[j + 1][0], f), y = lerp(p[j][1], p[j + 1][1], f), z = lerp(p[j][2], p[j + 1][2], f); b.geo(M.matte, new THREE.ConeGeometry(0.014, 0.13, 4), TM(x, y + 0.05, z, R() * 1.4 - 0.7, R() * 6, R() * 1.4 - 0.7), "#8a7466"); } } },
  /* pšenica / ščetinasta visoka trava stepe */
  klas(b, R) { for (let i = 0; i < 16; i++) { const a = i * 2.4, d = Math.sqrt(i / 16) * 0.42, h = 0.75 + R() * 0.45, x = Math.cos(a) * d, z = Math.sin(a) * d, lx = (R() - 0.5) * 0.3, lz = (R() - 0.5) * 0.3; limb(b, petM, [[x, 0, z], [x + lx * 0.3, h * 0.6, z + lz * 0.3], [x + lx, h, z + lz]], [0.007, 0.004], "#b89a4a", 3, 2); b.geo(petM, new THREE.SphereGeometry(0.017, 6, 5), TM(x + lx * 1.1, h + 0.05, z + lz * 1.1, lz, 0, -lx, 0.9, 4.2, 0.9), i % 2 ? "#dcbc5e" : "#c8a548"); for (let k = 0; k < 4; k++) { const q = k * 1.57 + i; b.geo(petM, new THREE.PlaneGeometry(0.004, 0.15), TM(x + lx * 1.15 + Math.cos(q) * 0.02, h + 0.16, z + lz * 1.15 + Math.sin(q) * 0.02, Math.sin(q) * 0.3, q, -Math.cos(q) * 0.3), "#e6cf86"); } } },
};
export const MD = { vel: { h: 62, f: 300, tr: 1.62, s: 1, z: 15, cov: 9 }, mrt: { h: 44, f: 220, tr: 0.36, s: 1, z: 6, cov: 0 }, vrb: { h: 44, f: 260, tr: 0.46, s: 1, z: 7, cov: 4 }, aka: { h: 44, f: 260, tr: 0.28, s: 1, z: 6, cov: 3 }, trn: { h: 55, s: 1, z: 2 }, klas: { h: 40, z: 1.2 } }; MD.vel1 = MD.vel; MD.mrt1 = MD.mrt;
const mg = {}; export const mGeo = (k, q) => mg[k + q] || (mg[k + q] = (() => { const b = new Batch(); MK[k](b, mulb(k.length * 77 + k.charCodeAt(0) * 5 + k.charCodeAt(k.length - 1)), q); return b.geoms(); })());

/* orjaška goba: klobuk je ploščad. s = višina klobuka */
const lathe = (p, seg) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(Math.max(0.0001, x), y)), seg);
export function bigShroom(b, x, y, z, h, r, kind, R) {
  const [cap, spot, gill] = [["#c22a20", "#fff2d6", "#f3dcb4"], ["#4b4fc0", "#8df0ff", "#7fe0ff"], ["#b8772e", "#ffe2a0", "#f0c98a"], ["#8a3aa0", "#ffb0f4", "#f29cf0"]][kind], st = r * 0.2 + 0.08, tx = (R() - 0.5) * 0.12, tz = (R() - 0.5) * 0.12, m = TM(x, y, z, tx, R() * TAU, tz), ch = r * 0.5;
  b.geo(M.matte, lathe([[st * 1.7, -0.5], [st * 1.55, 0.05], [st * 1.05, h * 0.35], [st * 0.9, h * 0.75], [st * 1.1, h + ch * 0.1]], 18), m, "#cfbf98"); b.geo(petM, lathe([[st * 0.95, h * 0.72], [st * 1.9, h * 0.6], [st * 2.0, h * 0.57]], 18), m, "#d9caa2");
  b.geo(capM, lathe([[r * 0.93, h - ch * 0.06], [r * 1.0, h + ch * 0.03], [r * 0.985, h + ch * 0.18], [r * 0.86, h + ch * 0.48], [r * 0.6, h + ch * 0.74], [r * 0.3, h + ch * 0.86], [0, h + ch * 0.9]], 30), m, cap); b.geo(lumM, lathe([[st, h + ch * 0.12], [r * 0.5, h + ch * 0.1], [r * 0.94, h - ch * 0.05]], 30), m, gill);
  for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; b.geo(petM, new THREE.PlaneGeometry(r * 0.8, ch * 0.16), m.clone().multiply(TM(Math.cos(a) * r * 0.52, h + ch * 0.02, Math.sin(a) * r * 0.52, 0, -a, 0)), "#cdb48a"); }
  for (let i = 0; i < 15; i++) { const e = 0.16 + (i + 0.4) / 15 * 0.78, a = i * 2.4 + R() * 0.4, rr = r * e, k = Math.sqrt(1 - e * e * 0.96), yy = h + ch * (0.04 + 0.87 * Math.pow(k, 0.9)), q = r * (0.05 + R() * 0.06); b.geo(kind === 0 || kind === 2 ? M.matte : lumM, new THREE.SphereGeometry(q, 9, 6), m.clone().multiply(TM(Math.cos(a) * rr, yy, Math.sin(a) * rr, -e * 0.9 * Math.sin(-a) * -1, 0, -e * 0.9 * Math.cos(a), 1, 0.42, 1)), spot); }
  return h + ch * 0.8;
}
/* šop kristalov */
const cg = (() => { const g = new THREE.CylinderGeometry(0.72, 1, 1, 6), t = new THREE.ConeGeometry(0.72, 0.42, 6); g.translate(0, 0.5, 0); t.translate(0, 1.21, 0); const b = new Batch(); b.geo(crysM, g, ID, "#fff"); b.geo(crysM, t, ID, "#fff"); const q = b.geoms()[0][1].toNonIndexed(); q.computeVertexNormals(); return q; })();
export function crystals(b, x, y, z, s, cols, R, n = 7, tilt = 0.6) { for (let i = 0; i < n; i++) { const a = i * 2.4 + R(), d = i ? s * (0.16 + R() * 0.3) : 0, h = s * (i ? 0.4 + R() * 0.55 : 1.15), w = h * (0.11 + R() * 0.06), l = i ? tilt * (0.5 + R() * 0.8) : R() * 0.15; b.geo(crysM, cg, TM(x + Math.cos(a) * d, y - h * 0.12, z + Math.sin(a) * d, Math.sin(a) * l, 0, -Math.cos(a) * l, w, h, w).multiply(TM(0, 0, 0, 0, R() * 6, 0)), cols[i % cols.length]); } }

/* ===========================================================
   UČINKI
   =========================================================== */
/* plameni: ploskve proti kameri, ena sama risba za vse ognje. l = [x, y, z, velikost] */
export function flames(W, l) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.5, 1, 0, 0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); const at = new THREE.InstancedBufferAttribute(new Float32Array(l.flat()), 4); g.setAttribute("a", at); g.instanceCount = l.length;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { wt: wind, n: { value: T.smoke } }, vertexShader: "attribute vec4 a; varying vec2 vU; varying float vS; void main(){ vU = vec2(position.x*2., position.y); vS = fract(a.x*3.7+a.z*1.9)*20.; vec3 f = normalize(vec3(cameraPosition.x-a.x, 0., cameraPosition.z-a.z)+vec3(1e-4,0.,0.)), r = vec3(f.z, 0., -f.x); vec3 p = a.xyz+r*position.x*a.w*1.05+vec3(0.,1.,0.)*position.y*a.w*1.5+f*.12*a.w; gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }",
    fragmentShader: `varying vec2 vU; varying float vS; uniform float wt; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); } float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec2 u = vU; float t = wt*1.9+vS; float n = ns(vec2(u.x*2.4+vS, u.y*2.6-t*1.7))*.65+ns(vec2(u.x*5.-vS, u.y*5.2-t*2.7))*.35; u.x += (n-.5)*.75*u.y; float w = mix(.72,.04,pow(u.y,.8))*(.55+.65*n)*smoothstep(-.02,.12,u.y+.03); float d = abs(u.x)/max(w,.01); float a = smoothstep(1.,.25,d)*smoothstep(1.,.55,u.y+n*.25); float core = smoothstep(.75,.0,d)*smoothstep(.72,.05,u.y); vec3 c = mix(vec3(1.7,.34,.04), vec3(2.6,1.35,.30), core); c += vec3(.8,.75,.4)*core*core; gl_FragColor = vec4(c*a, a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); m.frustumCulled = false; m.renderOrder = 6; W.root.add(m); return m;
}
/* pajčevine */
const webT = tex(512, (x, s) => { const R = mulb(19), c = s / 2; x.clearRect(0, 0, s, s); x.lineCap = "round"; const n = 15, an = Array.from({ length: n }, (_, i) => (i + (R() - 0.5) * 0.5) / n * TAU), rr = an.map(() => c * (0.86 + R() * 0.13)); x.strokeStyle = "rgba(255,255,255,.95)"; x.lineWidth = 2.6; for (let i = 0; i < n; i++) { x.beginPath(); x.moveTo(c, c); x.lineTo(c + Math.cos(an[i]) * rr[i], c + Math.sin(an[i]) * rr[i]); x.stroke(); } for (let k = 0; k < 17; k++) { const q = 0.06 + Math.pow(k / 17, 1.15) * 0.9; x.lineWidth = 1.2 + R() * 1.2; x.strokeStyle = `rgba(255,255,255,${0.55 + R() * 0.4})`; for (let i = 0; i < n; i++) { if (R() < 0.05 && k > 5) continue; const j = (i + 1) % n, a = an[i], b = an[j], ra = rr[i] * q * (1 + (R() - 0.5) * 0.03), rb = rr[j] * q, m = (a + b + (j ? 0 : TAU)) / 2, rm = (ra + rb) / 2 * 0.86; x.beginPath(); x.moveTo(c + Math.cos(a) * ra, c + Math.sin(a) * ra); x.quadraticCurveTo(c + Math.cos(m) * rm, c + Math.sin(m) * rm, c + Math.cos(b) * rb, c + Math.sin(b) * rb); x.stroke(); } } });
export function webMesh(W, l) {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2, 6, 6), new THREE.MeshStandardMaterial({ map: webT, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.6, color: "#eef2ff", emissive: "#8894c0", emissiveMap: webT, emissiveIntensity: 0.28, alphaTest: 0.02 }), l.length), D = new THREE.Object3D(); { const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, (1 - Math.min(1, Math.hypot(P.getX(i), P.getY(i)))) * 0.16); m.geometry.computeVertexNormals(); }
  const set = (i, k) => { const w = l[i]; D.position.set(w.x, w.y - (1 - k) * w.r * 0.8, w.z); D.rotation.set(w.tilt || 0, w.yaw || 0, w.roll || 0, "YXZ"); D.scale.set(w.r * Math.max(k, 0.0001), w.r * Math.max(k * k, 0.0001), w.r); D.updateMatrix(); m.setMatrixAt(i, D.matrix); m.instanceMatrix.needsUpdate = true; }; l.forEach((_, i) => set(i, 1)); m.frustumCulled = false; m.renderOrder = 3; W.root.add(m); return { m, set };
}
/* lava: temna skorja z žarečimi razpokami, teče vzdolž uv.y */
export const lavaM = new THREE.MeshBasicMaterial({ map: T.rock, vertexColors: true, side: THREE.DoubleSide }); lavaM.customProgramCacheKey = () => "jlava";
lavaM.onBeforeCompile = (s) => { s.uniforms.wt = wind; s.uniforms.gl = GL.lava; s.uniforms.gt = { value: T.ground }; s.fragmentShader = "uniform float wt, gl; uniform sampler2D gt;\n" + s.fragmentShader.replace("#include <map_fragment>", `{ vec2 u = vMapUv; float a = texture2D(gt, u*vec2(.23,.11)+vec2(0.,-wt*.018)).g, b = texture2D(map, u*vec2(.35,.17)+vec2(a*.12,-wt*.031)).g, c = texture2D(map, u*vec2(.9,.45)+vec2(.3,-wt*.05)).g; float h = smoothstep(.62,1.12, vColor.r*.42+(1.-b)*1.25+(1.-c)*.55+sin(wt*.8+u.y*.7)*.03); vec3 k = vec3(.035,.022,.02)*(.6+c); vec3 hot = mix(vec3(.85,.07,.005), vec3(2.0,.62,.07), h*h); diffuseColor.rgb = mix(k, hot, smoothstep(.12,.7,h))*mix(.8,1.,gl); }`).replace("#include <color_fragment>", ""); };
/* slap: uv.y = razdalja v metrih od vrha */
export const fallM = new THREE.MeshStandardMaterial({ map: T.smoke, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.35, vertexColors: true }); fallM.customProgramCacheKey = () => "jslap";
fallM.onBeforeCompile = (s) => { s.uniforms.wt = wind; s.uniforms.gt = { value: T.bark }; s.fragmentShader = "uniform float wt; uniform sampler2D gt;\n" + s.fragmentShader.replace("#include <map_fragment>", "{ vec2 u = vMapUv; float a = texture2D(gt, vec2(u.x*.35, u.y*.035-wt*.42)).g, b = texture2D(gt, vec2(u.x*.8+.3, u.y*.08-wt*.75)).g; float k = smoothstep(.35,.95,a*.65+b*.55); diffuseColor.rgb = mix(vec3(.45,.62,.70), vec3(.97), k); diffuseColor.a = clamp((.35+k*.75)*vColor.r, 0., .95); }").replace("#include <color_fragment>", ""); };

/* polna luna: risba na nebu, sij in kraterji */
export function moonMesh(root) {
  const t = tex(256, (x, s) => { const R = mulb(41), c = s / 2, r = s * 0.46; x.beginPath(); x.arc(c, c, r, 0, TAU); x.fillStyle = "#f5f2e4"; x.fill(); x.save(); x.clip(); for (let i = 0; i < 70; i++) { const a = R() * TAU, d = Math.sqrt(R()) * r * 0.75, px = c + Math.cos(a) * d - 14, py = c + Math.sin(a) * d - 8, q = 8 + R() * 26, g = x.createRadialGradient(px, py, 0, px, py, q); g.addColorStop(0, "rgba(126,140,172,.17)"); g.addColorStop(1, "rgba(126,140,172,0)"); x.fillStyle = g; x.fillRect(0, 0, s, s); } for (let i = 0; i < 40; i++) { const a = R() * TAU, d = Math.sqrt(R()) * r * 0.9, q = 1.5 + R() * R() * 9, px = c + Math.cos(a) * d, py = c + Math.sin(a) * d; x.fillStyle = "rgba(110,122,154,.22)"; x.beginPath(); x.arc(px, py, q, 0, TAU); x.fill(); x.fillStyle = "rgba(255,255,250,.35)"; x.beginPath(); x.arc(px + q * 0.2, py + q * 0.2, q * 0.78, 0, TAU); x.fill(); } x.restore(); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { t: { value: t }, d: { value: V(0, 1, 0) }, k: { value: 0 } }, vertexShader: "varying vec2 vU; uniform vec3 d; void main(){ vU = uv*2.-1.; vec4 p = viewMatrix*vec4(cameraPosition+d*1000.,1.); p.xy += position.xy*620.; gl_Position = projectionMatrix*p; gl_Position.z = gl_Position.w*.99999; }",
    fragmentShader: `varying vec2 vU; uniform sampler2D t; uniform float k; void main(){ float r = length(vU), q = .24, e = max(0.,1.-r); vec4 c = texture2D(t, vU/q*.49+.5); float i = step(r, q*1.02)*c.a; vec3 col = mix(vec3(.55,.72,1.)*(pow(e,3.5)*.4), c.rgb*vec3(1.2,1.2,1.24), i); gl_FragColor = vec4(col, max(i, clamp(pow(e,3.5)*.5,0.,1.))*k);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); m.frustumCulled = false; m.renderOrder = -9.5; root.add(m); return m;
}
