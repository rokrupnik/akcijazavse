/* ===========================================================
   JEKLENI SOKOL — modeli (sestavljeni iz gradnikov, gledajo proti -Z)
   =========================================================== */
import { THREE, TAU, V, M, TM, Batch, tr, clamp, damp, lerp, save } from "./core.js";

const cache = new Map();
/* predloga: geometrija se naredi enkrat, nato se deli med vsemi kopijami */
function part(key, fn) {
  let g = cache.get(key); if (!g) { const b = new Batch(); fn(b); cache.set(key, g = b.geoms()); }
  const grp = new THREE.Group();
  for (const [mat, geo] of g) { const m = new THREE.Mesh(geo, mat); m.userData.shared = true; m.castShadow = mat !== M.glow; m.receiveShadow = mat !== M.glow; grp.add(m); }
  return grp;
}
const put = (parent, child, x, y, z) => { child.position.set(x, y, z); parent.add(child); return child; };

/* ===========================================================
   OROŽJA
   =========================================================== */
const DK = "#23272a", GM = "#3a4045", LT = "#6d757a", TAN = "#a08a5c", OL = "#59633f";
const tubeZ = (b, m, x, y, z, r, len, c, seg = 12, r2 = r) => b.cyl(m, x, y, z, r, r2, len, c, seg, Math.PI / 2);
const frame = (b, y, z, w, h, d) => { for (const s of [-1, 1]) { b.box(M.vc, s * w / 2, y, z, 0.006, h, d, DK); b.box(M.vc, 0, y + s * h / 2, z, w + 0.006, 0.006, d, DK); } b.box(M.vc, 0, y - h / 2 - 0.008, z, 0.03, 0.014, d, DK); };
const GUN = {
  pistol(b) { b.box(M.vc, 0, 0.02, -0.1, 0.05, 0.06, 0.3, DK); b.box(M.vc, 0, -0.02, -0.08, 0.045, 0.03, 0.26, GM); b.box(M.vc, 0, -0.1, 0.02, 0.044, 0.15, 0.075, "#1b1e20", 0, 0.22); tubeZ(b, M.vc, 0, 0.02, -0.36, 0.028, 0.24, "#15181a"); for (let i = 0; i < 4; i++) b.box(M.vc, 0, 0.03, 0.03 - i * 0.012, 0.053, 0.045, 0.004, LT); b.box(M.vc, 0, 0.056, 0.03, 0.02, 0.012, 0.015, LT); b.box(M.glow, 0, 0.058, -0.24, 0.006, 0.01, 0.006, "#4dff88"); b.box(M.vc, 0, -0.06, -0.05, 0.01, 0.05, 0.05, GM); },
  smg(b) { b.box(M.vc, 0, 0.01, -0.12, 0.06, 0.09, 0.42, GM); b.box(M.vc, 0, 0.065, -0.12, 0.03, 0.02, 0.36, DK); tubeZ(b, M.vc, 0, 0.015, -0.42, 0.016, 0.2, DK); tubeZ(b, M.vc, 0, 0.015, -0.5, 0.024, 0.08, "#111"); b.box(M.vc, 0, -0.11, 0.02, 0.045, 0.15, 0.06, DK, 0, 0.25); b.box(M.vc, 0, -0.15, -0.16, 0.038, 0.24, 0.055, "#30363a", 0, -0.08); b.box(M.vc, 0, 0, 0.16, 0.03, 0.06, 0.16, DK); b.box(M.vc, 0, -0.03, 0.25, 0.04, 0.13, 0.03, DK); frame(b, 0.112, -0.1, 0.05, 0.05, 0.07); b.box(M.glow, 0, 0.112, -0.13, 0.004, 0.004, 0.002, "#ff3b30"); b.box(M.vc, 0, -0.03, -0.3, 0.05, 0.05, 0.12, TAN); },
  rifle(b) { b.box(M.vc, 0, 0.0, -0.05, 0.06, 0.1, 0.36, GM); b.box(M.vc, 0, 0.062, -0.18, 0.035, 0.025, 0.6, DK); b.box(M.vc, 0, 0.0, -0.38, 0.065, 0.075, 0.32, OL); for (let i = 0; i < 4; i++) b.box(M.vc, 0, 0.0, -0.27 - i * 0.07, 0.07, 0.03, 0.03, DK); tubeZ(b, M.vc, 0, 0.01, -0.64, 0.015, 0.26, DK); tubeZ(b, M.vc, 0, 0.01, -0.77, 0.024, 0.08, "#111"); b.box(M.vc, 0, -0.12, 0.06, 0.045, 0.15, 0.06, DK, 0, 0.28); b.box(M.vc, 0, -0.14, -0.13, 0.036, 0.2, 0.075, "#2c3134", 0, -0.2); b.box(M.vc, 0, -0.01, 0.24, 0.05, 0.085, 0.24, OL); b.box(M.vc, 0, -0.04, 0.35, 0.052, 0.15, 0.035, DK); frame(b, 0.125, -0.08, 0.058, 0.062, 0.1); b.box(M.glow, 0, 0.125, -0.12, 0.0045, 0.0045, 0.002, "#ff3b30"); b.box(M.vc, 0.035, 0.02, 0.0, 0.01, 0.03, 0.07, LT); tubeZ(b, M.vc, 0, -0.05, -0.46, 0.017, 0.12, DK); },
  shotgun(b) { b.box(M.vc, 0, 0.0, -0.02, 0.065, 0.1, 0.34, GM); tubeZ(b, M.vc, 0, 0.025, -0.48, 0.022, 0.62, DK); tubeZ(b, M.vc, 0, -0.025, -0.42, 0.02, 0.5, LT); b.box(M.vc, 0, -0.028, -0.38, 0.065, 0.06, 0.2, "#7a4e2a"); for (let i = 0; i < 5; i++) b.box(M.vc, 0, -0.028, -0.31 - i * 0.035, 0.069, 0.064, 0.008, "#54331a"); b.box(M.vc, 0, -0.04, 0.26, 0.05, 0.1, 0.32, "#7a4e2a", 0, 0.12); b.box(M.vc, 0, -0.1, 0.1, 0.042, 0.1, 0.06, "#6a4222", 0, 0.5); b.box(M.vc, 0, 0.056, -0.76, 0.01, 0.015, 0.02, "#ffcc55"); for (let i = 0; i < 4; i++) tubeZ(b, M.vc, 0.042, 0.02, 0.06 - i * 0.05, 0.012, 0.035, "#c43a2a"); },
  sniper(b) { b.box(M.vc, 0, 0.0, -0.02, 0.06, 0.09, 0.42, TAN); tubeZ(b, M.vc, 0, 0.02, -0.68, 0.018, 0.95, DK, 12, 0.024); b.box(M.vc, 0, 0.02, -1.17, 0.05, 0.05, 0.12, "#111"); b.box(M.vc, 0, -0.01, -0.36, 0.06, 0.07, 0.3, TAN); b.box(M.vc, 0, -0.02, 0.3, 0.05, 0.11, 0.28, TAN); b.box(M.vc, 0, 0.045, 0.28, 0.045, 0.03, 0.16, DK); b.box(M.vc, 0, -0.11, 0.08, 0.044, 0.15, 0.06, DK, 0, 0.3); b.box(M.vc, 0, -0.09, -0.1, 0.04, 0.09, 0.1, DK); tubeZ(b, M.vc, 0, 0.115, -0.06, 0.026, 0.3, "#15181a"); tubeZ(b, M.vc, 0, 0.115, -0.24, 0.038, 0.1, "#15181a"); tubeZ(b, M.vc, 0, 0.115, 0.11, 0.032, 0.07, "#15181a"); b.sph(M.glow, 0, 0.115, -0.28, 0.026, "#2b5f9a", 1, 0.2); b.box(M.vc, 0, 0.07, -0.06, 0.025, 0.05, 0.18, DK); for (const a of [-1, 1]) b.cyl(M.vc, a * 0.05, -0.1, -0.5, 0.008, 0.008, 0.2, DK, 6, 0.3, 0, a * 0.35); },
  rocket(b) { tubeZ(b, M.vc, 0, 0.05, -0.2, 0.068, 1.15, OL, 16); tubeZ(b, M.vc, 0, 0.05, -0.79, 0.084, 0.09, DK, 16); tubeZ(b, M.vc, 0, 0.05, 0.4, 0.082, 0.1, DK, 16, 0.07); tubeZ(b, M.vc, 0, 0.05, -0.84, 0.035, 0.12, "#c7352a", 10, 0.06); b.box(M.vc, 0, -0.09, 0.0, 0.045, 0.16, 0.06, DK, 0, 0.2); b.box(M.vc, 0, -0.07, -0.32, 0.045, 0.14, 0.06, DK); b.box(M.vc, -0.1, 0.1, -0.2, 0.06, 0.09, 0.16, DK); b.box(M.glow, -0.1, 0.1, -0.118, 0.035, 0.05, 0.002, "#42d17b"); for (const z of [-0.5, 0.2]) tubeZ(b, M.vc, 0, 0.05, z, 0.072, 0.03, "#d8b13a", 16); },
  laser(b) { b.box(M.vc, 0, 0.0, -0.05, 0.07, 0.11, 0.42, "#d9dfe4"); b.box(M.vc, 0, 0.06, -0.12, 0.04, 0.03, 0.5, "#2a3b55"); for (const a of [-1, 1]) b.box(M.vc, a * 0.028, 0.01, -0.5, 0.014, 0.07, 0.5, "#c5ccd2"); tubeZ(b, M.glow, 0, 0.01, -0.48, 0.012, 0.5, "#28e0ff"); for (let i = 0; i < 4; i++) tubeZ(b, M.vc, 0, 0.01, -0.33 - i * 0.12, 0.036, 0.022, "#2a3b55", 14); b.box(M.glow, 0.037, 0.0, -0.05, 0.003, 0.025, 0.24, "#28e0ff"); b.box(M.glow, -0.037, 0.0, -0.05, 0.003, 0.025, 0.24, "#28e0ff"); b.box(M.vc, 0, -0.12, 0.06, 0.045, 0.16, 0.06, "#2a3b55", 0, 0.28); b.box(M.vc, 0, -0.1, -0.16, 0.05, 0.12, 0.09, "#2a3b55"); b.box(M.vc, 0, -0.01, 0.23, 0.05, 0.12, 0.18, "#d9dfe4"); },
  arc(b) { b.box(M.vc, 0, 0.0, 0.02, 0.09, 0.12, 0.34, "#5b3f8c"); b.sph(M.glow, 0, 0.09, 0.02, 0.055, "#b06bff"); tubeZ(b, M.vc, 0, 0.0, -0.3, 0.035, 0.34, "#c98d3a"); for (let i = 0; i < 5; i++) tubeZ(b, M.vc, 0, 0, -0.2 - i * 0.06, 0.058 - i * 0.004, 0.018, "#e0a94a", 16); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; b.cyl(M.vc, Math.cos(a) * 0.05, Math.sin(a) * 0.05, -0.55, 0.007, 0.012, 0.2, LT, 6, Math.PI / 2); b.sph(M.glow, Math.cos(a) * 0.05, Math.sin(a) * 0.05, -0.65, 0.014, "#c79bff", 1, 1, 8); } b.box(M.vc, 0, -0.12, 0.08, 0.05, 0.16, 0.065, DK, 0, 0.28); b.box(M.vc, 0, -0.09, -0.24, 0.045, 0.12, 0.06, DK); },
};
/* dmg, strelov/s, nabojnik, polnjenje, raztros (rad), sunek, zoom, doseg hrupa */
export const WEAPONS = {
  pistol:  { n: tr("Tiha pištola", "Silent pistol"), ic: "🔫", dmg: 34, rate: 5, mag: 12, res: Infinity, rel: 1.1, spr: 0.006, kick: 0.012, zoom: 58, noise: 7, snd: "pistol", muz: -0.5, head: 2.6 },
  smg:     { n: tr("Brzostrelka", "Submachine gun"), ic: "💨", dmg: 14, rate: 14, mag: 35, res: 210, rel: 1.5, spr: 0.022, kick: 0.007, zoom: 56, auto: 1, noise: 45, snd: "smg", muz: -0.56, head: 1.8 },
  rifle:   { n: tr("Jurišna puška", "Assault rifle"), ic: "🎖️", dmg: 24, rate: 9, mag: 30, res: 180, rel: 1.8, spr: 0.012, kick: 0.011, zoom: 48, auto: 1, noise: 60, snd: "rifle", muz: -0.82, head: 2 },
  shotgun: { n: tr("Šibrovka", "Shotgun"), ic: "💥", dmg: 13, pel: 10, rate: 1.35, mag: 7, res: 42, rel: 2.2, spr: 0.05, kick: 0.05, zoom: 58, noise: 60, snd: "shotgun", muz: -0.8, head: 1.5, fall: 16 },
  sniper:  { n: tr("Ostrostrelka", "Sniper rifle"), ic: "🎯", dmg: 135, rate: 0.95, mag: 5, res: 30, rel: 2.4, spr: 0.03, kick: 0.06, zoom: 15, scope: 1, noise: 80, snd: "sniper", muz: -1.24, head: 3 },
  rocket:  { n: tr("Raketomet", "Rocket launcher"), ic: "🚀", dmg: 190, rate: 1, mag: 1, res: 9, rel: 2, spr: 0.004, kick: 0.07, zoom: 52, proj: 1, noise: 80, snd: "rocket", muz: -0.95 },
  laser:   { n: tr("Laserska puška", "Laser rifle"), ic: "🔷", dmg: 42, rate: 5.5, mag: 24, res: 120, rel: 1.7, spr: 0.002, kick: 0.007, zoom: 40, auto: 1, pierce: 1, noise: 40, snd: "laser", muz: -0.78, head: 2, beam: "#2fe6ff" },
  arc:     { n: tr("Strelomet", "Lightning gun"), ic: "⚡", dmg: 30, rate: 7, mag: 45, res: 180, rel: 2, spr: 0.01, kick: 0.004, zoom: 56, auto: 1, chain: 1, noise: 50, snd: "arc", muz: -0.7, range: 38, beam: "#c08bff" },
};
export const WORDER = ["pistol", "smg", "rifle", "shotgun", "sniper", "rocket", "laser", "arc"];
export const gunModel = (id) => part("g:" + id, GUN[id]);

/* pogled iz prve osebe: orožje se izriše pred svetom (stisnjena globina) */
const vmMats = new Map();
function vmMat(m) {
  let v = vmMats.get(m); if (v) return v; v = m.clone(); v.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n gl_Position.z = gl_Position.z * 0.04 - gl_Position.w * 0.955;"); };
  v.customProgramCacheKey = () => "vm"; vmMats.set(m, v); return v;
}
function vmFix(g) { g.traverse((o) => { if (o.isMesh) { o.material = vmMat(o.material); o.castShadow = o.receiveShadow = false; o.frustumCulled = false; } }); return g; }
/* zaobljeni gradniki za roke in vojaka */
const limb = (b, m, A, B, r1, r2, c) => { const d = V(B[0] - A[0], B[1] - A[1], B[2] - A[2]), l = d.length(), g2 = new THREE.CylinderGeometry(r2, r1, l, 16, 1), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()); b.geo(m, g2, new THREE.Matrix4().compose(V((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2), q, V(1, 1, 1)), c); };
/* zaobljen kvader (superelipsoid): dlan, členki, blazinice */
const pad = (b, m, x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0) => { const q = new THREE.SphereGeometry(1, 18, 12), Q = q.attributes.position, N = q.attributes.normal, f = (v, k) => Math.sign(v) * Math.abs(v) ** k; for (let i = 0; i < Q.count; i++) { const X = Q.getX(i), Y = Q.getY(i), Z = Q.getZ(i); Q.setXYZ(i, f(X, 0.5) * w / 2, f(Y, 0.5) * h / 2, f(Z, 0.5) * d / 2); const n = V(f(X, 1.5) / w, f(Y, 1.5) / h, f(Z, 1.5) / d).normalize(); N.setXYZ(i, n.x, n.y, n.z); } b.geo(m, q, TM(x, y, z, rx, ry, rz), c); };
/* VOJAKI, med katerimi izbira vsak igralec: Sokol (zelen), Tiger (peščen), Volk (snežen), Kobra (nočna) */
export const SKINS = [
  { n: tr("Sokol", "Falcon"), ic: "🦅", c: "#3fa9ff", camo: "camo", tint: "#d8dcc4", tint2: "#a8ac90", gl: ["#4a5238", "#49513a", "#525a40", "#4d553c", "#565f43", "#3c432f"], vest: "#3d4632", vest2: "#2b3224", hat: "#4d5840", boot: "#23231f", strap: "#2b3026", skin: "#d9a07c", team: "#2f86e0", lens: "#38b6ff" },
  { n: tr("Tiger", "Tiger"), ic: "🐯", c: "#ff9a2e", camo: "camo2", tint: "#f2e6cf", tint2: "#c8b48c", gl: ["#7a6242", "#765e3f", "#866c49", "#7c6444", "#8c724e", "#5f4b32"], vest: "#7d6844", vest2: "#54452d", hat: "#a58a5c", boot: "#5a4129", strap: "#4a3a24", skin: "#c98d66", team: "#f07a1a", lens: "#ffae30" },
  { n: tr("Volk", "Wolf"), ic: "🐺", c: "#c9a2ff", camo: "camo3", tint: "#ffffff", tint2: "#c3ccd6", gl: ["#8d98a5", "#87929f", "#99a4b0", "#8f9aa6", "#a3adb8", "#6d7782"], vest: "#77828f", vest2: "#535d69", hat: "#c5ced7", boot: "#4a525c", strap: "#3f4751", skin: "#e2b08e", team: "#8a4fe0", lens: "#c08bff" },
  { n: tr("Kobra", "Cobra"), ic: "🐍", c: "#5fe07a", camo: "camo4", tint: "#d5dae2", tint2: "#a0a7b2", gl: ["#2f343c", "#2b3038", "#363c45", "#323740", "#3c424c", "#22262c"], vest: "#262b32", vest2: "#1a1e24", hat: "#2a2f37", boot: "#15171a", strap: "#14171b", skin: "#2a2f37", team: "#1fae4b", lens: "#4dff7c" },
];
/* izbrana vojaka: HERO[i] je videz igralca i; igralca nimata nikoli istega */
{ const s = save.skin, ok = (k) => Number.isInteger(k) && k >= 0 && k < SKINS.length; if (!Array.isArray(s) || !ok(s[0]) || !ok(s[1]) || s[0] === s[1]) save.skin = [0, 1]; }
export const HERO = save.skin.map((k) => SKINS[k]);
const GRIP = { pistol: [0, -0.1, 0.02], smg: [0, -0.06, -0.3], rifle: [0, -0.07, -0.36], shotgun: [0, -0.08, -0.38], sniper: [0, -0.07, -0.34], rocket: [0, -0.1, -0.32], laser: [0, -0.12, -0.16], arc: [0, -0.13, -0.24] };
export function viewGun(id, who = 0) {
  const L = SKINS[who], G6 = L.gl, CM = M[L.camo];
  const g = new THREE.Group(); g.add(gunModel(id));
  /* rokavica s prsti, zapestje in rokav do komolca zunaj slike */
  const hand = (b, x, y, z, side) => {
    /* dlan ob ročaju, hrbet z usnjeno zaščito in členki */
    pad(b, M.cloth, x + side * 0.02, y - 0.004, z + 0.004, 0.044, 0.088, 0.082, G6[0], 0.12); pad(b, M.matte, x + side * 0.041, y + 0.006, z + 0.004, 0.014, 0.06, 0.05, "#23271f", 0.12); for (let i = 0; i < 4; i++) pad(b, M.matte, x + side * 0.037, y + 0.031 - i * 0.02, z - 0.034, 0.02, 0.017, 0.022, "#1c1f19");
    /* štirje prsti: prvi členek ob strani, drugi objame ročaj spredaj, konica na drugi strani */
    for (let i = 0; i < 4; i++) { const fy = y + 0.031 - i * 0.02, r = i === 3 ? 0.0185 : 0.0205; pad(b, M.cloth, x + side * 0.024, fy, z - 0.042, 0.021, r, 0.036, i % 2 ? G6[1] : G6[2], 0, side * 0.45); pad(b, M.cloth, x + side * 0.001, fy - 0.001, z - 0.055, 0.04, r, 0.021, i % 2 ? G6[3] : G6[4]); pad(b, M.cloth, x - side * 0.024, fy - 0.002, z - 0.04, 0.019, r * 0.95, 0.032, G6[5], 0, -side * 0.4); }
    pad(b, M.cloth, x - side * 0.006, y + 0.047, z + 0.018, 0.034, 0.021, 0.036, G6[0], 0, side * 0.5); pad(b, M.cloth, x - side * 0.024, y + 0.044, z - 0.012, 0.02, 0.02, 0.044, G6[2], 0.1, side * 0.12);
    const w = [x + side * 0.03, y - 0.03, z + 0.045], e = [x + side * (side > 0 ? 0.13 : 0.3), y - 0.36, z + 0.42], mid = (t) => w.map((v, i) => v + (e[i] - v) * t); limb(b, M.cloth, w, mid(0.1), 0.03, 0.034, "#2c3126"); limb(b, CM, mid(0.08), e, 0.041, 0.066, L.tint); limb(b, CM, mid(0.07), mid(0.11), 0.046, 0.045, L.tint2); limb(b, M.cloth, mid(0.17), mid(0.23), 0.0525, 0.055, L.team);
  };
  g.add(part("hand:" + who + id, (b) => { const k = GRIP[id]; hand(b, 0.008, -0.09, 0.05, 1); hand(b, id === "pistol" ? -0.04 : k[0] - 0.01, k[1], k[2], -1); }));
  return vmFix(g);
}
export const muzzleTex = null;

/* ===========================================================
   ROBOTI
   =========================================================== */
const ROBO = {
  trooper: { a: "#59654a", b: "#30352c", c: "#9aa08b", eye: "#ff3a22", s: 1 },
  scout:   { a: "#9c5a2c", b: "#2f2a26", c: "#d9a56a", eye: "#ffb020", s: 0.92 },
  sniper:  { a: "#8a8468", b: "#38352a", c: "#c2bb96", eye: "#ff2a6a", s: 1 },
  elite:   { a: "#2a2e38", b: "#15171c", c: "#c23a2a", eye: "#ff2a2a", s: 1.06 },
  heavy:   { a: "#6d7277", b: "#33373b", c: "#d8a52e", eye: "#ff5a1a", s: 1.42 },
};
export function robot(kind) {
  const c = ROBO[kind], hv = kind === "heavy", k = (n, f) => part("r:" + kind + n, f), root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.position.y = 0.98;
  const torso = put(body, k("t", (b) => {
    b.box(M.vc, 0, 0.0, 0, 0.34, 0.16, 0.24, c.b); b.cyl(M.vc, 0, 0.12, 0, 0.12, 0.13, 0.14, "#1a1d1f", 10); b.box(M.vc, 0, 0.38, 0, hv ? 0.66 : 0.5, 0.4, 0.3, c.a); b.box(M.vc, 0, 0.4, -0.16, hv ? 0.5 : 0.36, 0.26, 0.06, c.c); b.box(M.glow, 0, 0.4, -0.195, 0.07, 0.07, 0.01, c.eye); b.box(M.vc, 0, 0.36, 0.22, 0.34, 0.4, 0.16, c.b); b.cyl(M.vc, 0.13, 0.66, 0.24, 0.012, 0.012, 0.4, "#111", 5);
    for (const s of [-1, 1]) { b.box(M.vc, s * 0.13, 0.12, -0.14, 0.09, 0.1, 0.05, c.b); b.sph(M.vc, s * (hv ? 0.42 : 0.32), 0.5, 0, hv ? 0.19 : 0.13, c.c, 0.9); } if (hv) for (const s of [-1, 1]) { b.box(M.vc, s * 0.4, 0.68, 0.05, 0.2, 0.14, 0.34, c.b); for (let i = 0; i < 2; i++) b.cyl(M.vc, s * 0.4 + (i - 0.5) * 0.09, 0.68, -0.13, 0.034, 0.034, 0.04, "#c23a2a", 8, Math.PI / 2); }
  }), 0, 0, 0);
  const head = put(torso, k("h", (b) => { b.cyl(M.vc, 0, -0.02, 0, 0.06, 0.07, 0.12, "#1a1d1f", 8); b.box(M.vc, 0, 0.13, 0, 0.23, 0.22, 0.25, c.b); b.sph(M.vc, 0, 0.19, 0.01, 0.165, c.a, 0.85, 1.1); b.box(M.vc, 0, 0.17, -0.12, 0.26, 0.04, 0.1, c.a); b.box(M.glow, 0, 0.115, -0.128, 0.17, 0.045, 0.02, c.eye); b.box(M.vc, 0, 0.045, -0.12, 0.12, 0.05, 0.04, c.c); }), 0, 0.64, 0);
  const leg = (s) => { const th = put(root, k("th", (b) => { b.sph(M.vc, 0, 0, 0, 0.1, "#1a1d1f"); b.box(M.vc, 0, -0.22, 0, 0.15, 0.36, 0.18, c.a); }), s * 0.13, 0.95, 0); const sh = put(th, k("sh", (b) => { b.sph(M.vc, 0, 0, 0, 0.075, "#1a1d1f"); b.box(M.vc, 0, -0.2, 0, 0.13, 0.34, 0.15, c.b); b.box(M.vc, 0, -0.14, -0.09, 0.11, 0.2, 0.04, c.c); b.box(M.vc, 0, -0.44, -0.05, 0.15, 0.1, 0.31, "#1f2224"); }), 0, -0.44, 0); return { th, sh }; };
  const L = leg(-1), R = leg(1);
  const arms = put(torso, k("a", (b) => {
    const w = hv ? 0.42 : 0.32; b.cap(M.vc, w, 0.35, -0.02, 0.06, 0.18, c.a, 0.25); b.cap(M.vc, w - 0.06, 0.2, -0.16, 0.05, 0.2, c.b, 1.35, 0.3); b.cap(M.vc, -w, 0.35, -0.05, 0.06, 0.18, c.a, 0.5); b.cap(M.vc, -w + 0.13, 0.22, -0.28, 0.05, 0.28, c.b, 1.3, -0.65);
    const gx = w - 0.13; if (hv) { b.box(M.vc, gx, 0.16, -0.3, 0.17, 0.2, 0.4, c.b); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.cyl(M.vc, gx + Math.cos(a) * 0.05, 0.16 + Math.sin(a) * 0.05, -0.7, 0.018, 0.018, 0.5, "#1c1f21", 7, Math.PI / 2); } b.cyl(M.vc, gx, 0.16, -0.62, 0.085, 0.085, 0.05, c.c, 14, Math.PI / 2); }
    else { const l = kind === "sniper" ? 0.9 : 0.5; b.box(M.vc, gx, 0.22, -0.3, 0.07, 0.11, 0.42, "#202427"); b.cyl(M.vc, gx, 0.23, -0.5 - l / 2 + 0.1, 0.018, 0.018, l, "#111", 8, Math.PI / 2); b.box(M.vc, gx, 0.12, -0.3, 0.05, 0.14, 0.07, "#111"); b.box(M.glow, gx + 0.037, 0.23, -0.3, 0.004, 0.02, 0.16, c.eye); if (kind === "sniper") b.cyl(M.vc, gx, 0.31, -0.3, 0.025, 0.025, 0.2, "#111", 8, Math.PI / 2); }
  }), 0, 0.0, 0);
  root.scale.setScalar(c.s); root.userData = { body, torso, head, L, R, arms, s: c.s, muz: V((hv ? 0.29 : 0.19) * c.s, (0.98 + (hv ? 0.16 : 0.22)) * c.s, -0.95 * c.s) };
  return root;
}
/* korak: hoja, čepenje, merjenje */
export function animRobot(m, t, sp, aim) {
  const u = m.userData, a = Math.sin(t) * Math.min(0.75, sp * 0.16), k = Math.min(1, sp * 0.4);
  u.L.th.rotation.x = a; u.R.th.rotation.x = -a; u.L.sh.rotation.x = -Math.max(0, Math.cos(t)) * 0.9 * k - 0.06; u.R.sh.rotation.x = -Math.max(0, -Math.cos(t)) * 0.9 * k - 0.06;
  u.body.position.y = 0.98 + Math.abs(Math.sin(t)) * 0.045 * k; u.torso.rotation.x = -0.05 * k; u.torso.rotation.y = -a * 0.18 * (1 - aim); u.arms.rotation.x = -0.45 * (1 - aim) + (u.kick || 0); u.arms.position.y = 0; if (u.kick) u.kick *= 0.8;
}
export function drone() {
  const g = part("drone", (b) => { b.sph(M.vc, 0, 0, 0, 0.34, "#3b4148", 0.62, 1.15); b.box(M.vc, 0, 0.12, 0.05, 0.3, 0.12, 0.5, "#c23a2a"); b.sph(M.glow, 0, -0.02, -0.34, 0.1, "#ff3a22", 1, 0.6); for (const s of [-1, 1]) { b.cyl(M.vc, s * 0.13, -0.2, -0.22, 0.025, 0.025, 0.4, "#111", 7, Math.PI / 2); for (const q of [-1, 1]) { b.box(M.vc, s * 0.45, 0.04, q * 0.32, 0.6, 0.05, 0.08, "#23272b", s * q * 0.6); b.cyl(M.vc, s * 0.7, 0.06, q * 0.5, 0.05, 0.06, 0.12, "#23272b", 8); } } });
  const u = g.userData; u.rot = []; for (const s of [-1, 1]) for (const q of [-1, 1]) u.rot.push(put(g, part("rotor", (b) => { b.box(M.vc, 0, 0, 0, 0.62, 0.012, 0.05, "#777f86"); b.box(M.vc, 0, 0, 0, 0.05, 0.012, 0.62, "#777f86"); }), s * 0.7, 0.14, q * 0.5));
  u.muz = V(0, -0.2, -0.45); return g;
}
export function turret(big) {
  const g = new THREE.Group(); g.add(part("tub", (b) => { b.cyl(M.metal, 0, 0.4, 0, 0.8, 1.0, 0.8, "#7c8388", 10); b.cyl(M.vc, 0, 0.95, 0, 0.32, 0.4, 0.4, "#2c3135", 12); }));
  const h = put(g, part("tuh", (b) => { b.box(M.vc, 0, 0.1, 0.05, 0.9, 0.6, 0.95, "#5c6469"); b.box(M.vc, 0, 0.34, -0.1, 0.7, 0.2, 0.7, "#c23a2a"); b.sph(M.glow, 0, 0.12, -0.44, 0.13, "#ff3a22"); for (const s of [-1, 1]) { b.cyl(M.vc, s * 0.34, 0.02, -0.95, 0.07, 0.08, 1.2, "#1d2124", 10, Math.PI / 2); b.cyl(M.vc, s * 0.34, 0.02, -1.5, 0.1, 0.1, 0.16, "#111", 10, Math.PI / 2); b.box(M.vc, s * 0.52, 0.06, 0.1, 0.16, 0.4, 0.6, "#33393d"); } }), 0, 1.35, 0);
  g.userData = { head: h, muz: V(0, 1.38, -1.6) }; if (big) g.scale.setScalar(big); return g;
}
export function tank() {
  const g = new THREE.Group(); g.add(part("tkb", (b) => {
    b.box(M.vc, 0, 0.95, 0.1, 2.3, 0.75, 4.6, "#566044"); b.box(M.vc, 0, 1.05, -2.35, 2.3, 0.5, 0.9, "#566044", 0, 0.5); b.box(M.vc, 0, 1.36, 0.2, 2.9, 0.12, 4.9, "#48513a");
    for (const s of [-1, 1]) { b.box(M.vc, s * 1.45, 0.62, 0, 0.62, 0.95, 5, "#25292a"); for (let i = 0; i < 6; i++) b.cyl(M.vc, s * 1.77, 0.45, -2 + i * 0.8, 0.34, 0.34, 0.08, "#5d6557", 14, 0, 0, Math.PI / 2); for (let i = 0; i < 16; i++) b.box(M.vc, s * 1.45, 1.1, -2.4 + i * 0.32, 0.66, 0.05, 0.16, "#14171a"); b.box(M.glow, s * 0.9, 1.2, -2.62, 0.22, 0.12, 0.05, "#ffe9b0"); }
    b.box(M.vc, 0, 1.1, 2.55, 1.6, 0.5, 0.4, "#30362b"); b.box(M.glow, 0, 1.1, 2.76, 1.1, 0.16, 0.02, "#ff5a1a");
  }));
  const h = put(g, part("tkh", (b) => { b.cyl(M.vc, 0, 0.3, 0.2, 0.95, 1.2, 0.65, "#5f6a4b", 10); b.box(M.vc, 0, 0.32, 1.1, 1.3, 0.5, 0.7, "#48513a"); b.cyl(M.vc, 0.4, 0.72, 0.35, 0.33, 0.36, 0.2, "#3c4430", 12); b.box(M.vc, 0, 0.32, -0.85, 0.7, 0.45, 0.5, "#48513a"); b.cyl(M.vc, 0, 0.34, -2.4, 0.1, 0.13, 2.9, "#3a4130", 12, Math.PI / 2); b.cyl(M.vc, 0, 0.34, -3.85, 0.17, 0.17, 0.36, "#23271d", 12, Math.PI / 2); b.box(M.glow, -0.35, 0.5, -0.96, 0.2, 0.1, 0.04, "#ff3a22"); b.box(M.vc, -0.75, 0.5, 0.2, 0.06, 0.25, 0.5, "#c23a2a"); }), 0, 1.42, 0.1);
  g.userData = { head: h, muz: V(0, 1.76, -4.0) }; return g;
}
/* JEKLENI VELIKAN — hodeči robot, visok kot hiša */
export function giant() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); body.position.y = 6; const u = g.userData;
  body.add(part("gb", (b) => { b.box(M.metal, 0, 0, 0, 3.4, 1.4, 2.6, "#4d545b"); b.box(M.metal, 0, 1.9, 0.1, 5, 2.6, 3.4, "#7d868d"); b.box(M.vc, 0, 2.2, -1.72, 3.1, 1.5, 0.3, "#b23527"); b.box(M.vc, 0, 3.35, 0.4, 3.6, 0.4, 2.6, "#3b4147"); for (const s of [-1, 1]) { b.cyl(M.vc, s * 1.4, 3.9, 1.3, 0.28, 0.36, 1.5, "#2a2e32", 10); b.cyl(M.vc, s * 2.8, 2.2, 0, 0.6, 0.6, 1, "#2a2e32", 14, 0, 0, Math.PI / 2); } }));
  u.head = put(body, part("gh", (b) => { b.box(M.metal, 0, 0.5, -0.2, 1.7, 1.1, 1.7, "#5c646b"); b.box(M.vc, 0, 1.1, -0.1, 1.3, 0.25, 1.4, "#b23527"); b.box(M.glow, 0, 0.55, -1.06, 1.25, 0.24, 0.06, "#ff3a1a"); b.box(M.vc, 0, 0.12, -1.02, 0.9, 0.3, 0.2, "#22262a"); for (const s of [-1, 1]) b.cyl(M.vc, s * 0.7, 1.6, 0.4, 0.04, 0.05, 1.2, "#22262a", 6); }), 0, 3.5, -0.5);
  u.core = put(body, part("gc", (b) => { b.sph(M.glow, 0, 0, 0, 0.72, "#38d9ff", 1, 0.7, 18); b.cyl(M.vc, 0, 0, 0.2, 0.95, 0.95, 0.3, "#22262a", 18, Math.PI / 2); }), 0, 2.1, -1.8);
  u.shield = put(body, part("gs", (b) => { b.box(M.metal, 0, 0, 0, 2.3, 2, 0.25, "#8e979e"); b.box(M.vc, 0, 0, -0.14, 0.3, 1.8, 0.06, "#d8a52e"); }), 0, 2.1, -2.15);
  u.guns = [-1, 1].map((s) => { const a = put(body, part("ga", (b) => { b.box(M.metal, 0, 0, 0, 1.5, 1.7, 2.1, "#6a737a"); b.cyl(M.vc, 0, -0.1, -1.9, 0.4, 0.5, 2.2, "#23282c", 14, Math.PI / 2); b.cyl(M.vc, 0, -0.1, -3, 0.52, 0.52, 0.4, "#b23527", 14, Math.PI / 2); b.sph(M.glow, 0, 0.35, -1.05, 0.36, "#ffb020", 1, 0.6); b.box(M.vc, 0, 1, 0.2, 1.1, 0.4, 1.3, "#2f353a"); }), s * 3.9, 2.2, 0); a.userData.s = s; return a; });
  u.legs = [-1, 1].map((s) => { const th = put(g, part("gt", (b) => { b.sph(M.vc, 0, 0, 0, 0.8, "#2a2e32"); b.box(M.metal, 0, -1.4, 0.2, 1.2, 2.6, 1.4, "#6a737a", 0, 0.15); }), s * 1.7, 5.6, 0), sh = put(th, part("gsn", (b) => { b.sph(M.vc, 0, 0, 0, 0.65, "#2a2e32"); b.box(M.metal, 0, -1.3, 0, 1.1, 2.4, 1.2, "#535b62", 0, -0.1); b.box(M.vc, 0, -1.1, -0.7, 0.8, 1.5, 0.2, "#b23527"); b.box(M.metal, 0, -2.6, -0.3, 1.7, 0.6, 2.7, "#3b4147"); }), 0, -2.7, 0.35); return { th, sh, s }; });
  u.body = body; return g;
}
/* ===========================================================
   VOJAK (igralec, kot ga vidi soigralec) — okončine se sproti upognejo do ročaja orožja in do tal
   =========================================================== */
export function soldier(who) {
  const L = SKINS[who], CM = M[L.camo], k = (n, f) => part("sol" + who + n, f), root = new THREE.Group(), u = root.userData;
  const torso = put(root, k("t", (b) => {
    /* boki, pas, trup v maskirni bluzi, jopič z žepi */
    pad(b, CM, 0, 0.02, 0, 0.33, 0.24, 0.24, L.tint); pad(b, M.cloth, 0, 0.11, 0, 0.345, 0.06, 0.25, L.strap); b.box(M.vc, 0, 0.11, -0.125, 0.06, 0.045, 0.012, "#8d9094");
    pad(b, CM, 0, 0.26, 0, 0.33, 0.36, 0.23, L.tint); pad(b, CM, 0, 0.42, 0.005, 0.4, 0.26, 0.24, L.tint);
    pad(b, M.cloth, 0, 0.33, -0.02, 0.365, 0.36, 0.265, L.vest); pad(b, M.cloth, 0, 0.42, -0.125, 0.27, 0.16, 0.05, L.vest2);
    for (let i = -1; i <= 1; i++) { pad(b, M.cloth, i * 0.095, 0.235, -0.155, 0.082, 0.13, 0.06, L.vest2); pad(b, M.cloth, i * 0.095, 0.285, -0.163, 0.086, 0.035, 0.064, L.vest); b.box(M.vc, i * 0.095, 0.268, -0.196, 0.02, 0.012, 0.004, "#111"); }
    for (const s of [-1, 1]) { limb(b, M.cloth, [s * 0.125, 0.5, -0.115], [s * 0.115, 0.555, 0.03], 0.026, 0.026, L.strap); pad(b, M.cloth, s * 0.17, 0.09, 0.03, 0.07, 0.13, 0.12, L.vest2); pad(b, CM, s * 0.185, 0.475, 0, 0.13, 0.13, 0.15, L.tint2); b.box(M.vc, s * 0.1, 0.45, -0.152, 0.05, 0.016, 0.01, "#15181a"); }
    /* oznaka ekipe na prsih in hrbtu */
    b.box(M.vc, 0.085, 0.435, -0.155, 0.075, 0.05, 0.008, L.team); b.box(M.glow, -0.09, 0.47, -0.15, 0.018, 0.018, 0.01, L.lens);
    limb(b, M.cloth, [0, 0.5, 0], [0, 0.6, -0.005], 0.075, 0.062, L.skin);
    /* šal v barvi ekipe */
    { const g = new THREE.TorusGeometry(0.083, 0.034, 9, 22); b.geo(M.cloth, g, TM(0, 0.575, -0.006, Math.PI / 2 + 0.16, 0, 0, 1, 1, 1.25), L.team); } pad(b, M.cloth, 0.03, 0.525, -0.125, 0.11, 0.1, 0.05, L.team, 0.15, 0, 0.2);
    if (who === 2) {   /* Volk: velik nahrbtnik s snežno lopato in spalko */
      pad(b, M.cloth, 0, 0.36, 0.2, 0.32, 0.46, 0.21, L.vest); pad(b, M.cloth, 0, 0.56, 0.2, 0.29, 0.09, 0.22, L.vest2); for (const s of [-1, 1]) { pad(b, M.cloth, s * 0.17, 0.28, 0.19, 0.07, 0.2, 0.13, L.vest2); pad(b, M.cloth, s * 0.08, 0.37, 0.305, 0.024, 0.4, 0.012, L.team); } b.cyl(M.cloth, 0, 0.105, 0.2, 0.066, 0.066, 0.34, L.team, 16, 0, 0, Math.PI / 2);
      b.cyl(M.vc, 0, 0.45, 0.325, 0.011, 0.011, 0.44, "#c79a5a", 8); b.box(M.metal, 0, 0.225, 0.328, 0.12, 0.15, 0.014, "#aeb6bd"); b.box(M.vc, 0, 0.675, 0.325, 0.085, 0.02, 0.022, "#23282a");
    } else if (who === 3) {   /* Kobra: tanek nahrbtnik, zvita vrv in prekrižani palici */
      pad(b, M.cloth, 0, 0.34, 0.16, 0.25, 0.32, 0.11, L.vest); { const g = new THREE.TorusGeometry(0.082, 0.021, 8, 26); b.geo(M.cloth, g, TM(0, 0.33, 0.225, 0, 0, 0), L.team); }
      for (const s of [-1, 1]) { limb(b, M.matte, [s * 0.17, 0.12, 0.25], [-s * 0.15, 0.6, 0.25], 0.013, 0.013, "#0f1113"); limb(b, M.matte, [-s * 0.15, 0.6, 0.25], [-s * 0.2, 0.675, 0.25], 0.017, 0.017, L.team); }
    } else if (who === 1) {   /* Tiger: okrogel nahrbtnik z zvito odejo */
      pad(b, M.cloth, 0, 0.34, 0.19, 0.3, 0.36, 0.19, L.vest); pad(b, M.cloth, 0, 0.3, 0.285, 0.2, 0.18, 0.06, L.vest2); b.cyl(M.cloth, 0, 0.555, 0.18, 0.062, 0.062, 0.36, L.team, 16, 0, 0, Math.PI / 2); for (const s of [-1, 1]) b.cyl(M.vc, s * 0.1, 0.555, 0.18, 0.066, 0.066, 0.02, L.strap, 14, 0, 0, Math.PI / 2);
    } else {     /* Sokol: radijska postaja z anteno */
      pad(b, M.cloth, 0, 0.35, 0.175, 0.28, 0.34, 0.15, L.vest); b.box(M.vc, 0.05, 0.4, 0.262, 0.13, 0.2, 0.04, "#23282a"); b.box(M.glow, 0.075, 0.46, 0.284, 0.03, 0.012, 0.004, "#5dff9a"); b.box(M.vc, -0.075, 0.33, 0.255, 0.06, 0.14, 0.05, L.team); b.cyl(M.vc, 0.11, 0.7, 0.2, 0.004, 0.007, 0.5, "#111", 6, 0.12); b.sph(M.vc, 0.11, 0.95, 0.23, 0.011, L.team, 1, 1, 8);
    }
  }), 0, 0, 0);
  const head = put(torso, k("h", (b) => {
    pad(b, M.matte, 0, 0.1, 0, 0.158, 0.225, 0.19, L.skin); pad(b, M.matte, 0, 0.035, -0.045, 0.115, 0.075, 0.1, L.skin); pad(b, M.matte, 0, 0.083, -0.1, 0.026, 0.045, 0.035, L.skin, 0.25); pad(b, M.matte, 0, 0.04, -0.094, 0.05, 0.012, 0.012, who === 3 ? L.skin : "#a5604f");
    for (const s of [-1, 1]) pad(b, M.matte, s * 0.08, 0.09, 0.005, 0.02, 0.055, 0.035, L.skin); pad(b, M.matte, 0, 0.13, 0.045, 0.164, 0.15, 0.13, ["#5a3c22", "#3a2416", "#8a8f96", "#1c2026"][who]);
    /* očala: okvir, trak in svetleče steklo v barvi igralca */
    pad(b, M.matte, 0, 0.125, -0.085, 0.165, 0.072, 0.05, "#1b1d1f"); pad(b, M.glow, 0, 0.125, -0.103, 0.142, 0.046, 0.028, L.lens); { const g = new THREE.TorusGeometry(0.088, 0.011, 7, 24); b.geo(M.cloth, g, TM(0, 0.127, 0.004, Math.PI / 2, 0, 0, 0.95, 1.13, 1.7), "#1b1d1f"); }
    if (who === 2) {   /* kapuca s krznenim robom in volčjimi ušesi */
      { const g = new THREE.SphereGeometry(0.138, 26, 16, 0, TAU, 0, 1.6); b.geo(M.cloth, g, TM(0, 0.12, 0.022, 0.12, 0, 0, 0.93, 1.02, 1), L.hat); } pad(b, M.cloth, 0, 0.05, 0.06, 0.225, 0.24, 0.15, L.hat); { const g = new THREE.TorusGeometry(0.108, 0.026, 10, 28); b.geo(M.cloth, g, TM(0, 0.112, -0.052, -0.06, 0, 0, 1, 1.2, 1), "#f4f1ea"); }
      for (const s of [-1, 1]) { b.geo(M.cloth, new THREE.ConeGeometry(0.043, 0.115, 14), TM(s * 0.078, 0.282, 0.02, 0, 0, -s * 0.24, 1, 1, 0.55), L.hat); b.geo(M.cloth, new THREE.ConeGeometry(0.026, 0.08, 12), TM(s * 0.077, 0.274, 0.006, 0, 0, -s * 0.24, 1, 1, 0.55), L.team); }
    } else if (who === 3) {   /* maska, trak z repoma in razprta kobrina kapuca z znakom na hrbtni strani */
      pad(b, M.cloth, 0, 0.1, 0.004, 0.172, 0.245, 0.198, L.hat); pad(b, M.cloth, 0, 0.19, 0.008, 0.18, 0.09, 0.206, L.hat); pad(b, M.cloth, 0, 0.187, 0.006, 0.187, 0.028, 0.213, L.team);
      pad(b, M.cloth, 0, 0.085, 0.085, 0.31, 0.27, 0.05, L.hat); pad(b, M.cloth, 0, 0.2, 0.06, 0.22, 0.12, 0.1, L.hat); for (const s of [-1, 1]) { pad(b, M.cloth, s * 0.085, 0.1, 0.108, 0.06, 0.075, 0.012, L.team); pad(b, M.matte, s * 0.085, 0.1, 0.114, 0.026, 0.036, 0.008, "#0e1012"); limb(b, M.cloth, [0, 0.185, 0.11], [s * 0.05, 0.02, 0.17], 0.014, 0.008, L.team); }
    } else if (who === 1) {   /* kapa s šiltom, slušalke in mikrofon */
      pad(b, M.cloth, 0, 0.195, 0.006, 0.192, 0.125, 0.222, L.hat); pad(b, M.cloth, 0, 0.172, -0.14, 0.158, 0.02, 0.13, L.hat, -0.14); pad(b, M.cloth, 0, 0.16, 0.005, 0.196, 0.024, 0.226, L.team); b.sph(M.vc, 0, 0.258, 0.006, 0.012, L.hat, 0.6, 1, 8);
      for (const s of [-1, 1]) { pad(b, M.matte, s * 0.096, 0.09, 0.008, 0.036, 0.082, 0.072, "#24272a"); pad(b, M.matte, s * 0.114, 0.09, 0.008, 0.012, 0.045, 0.04, L.team); } limb(b, M.matte, [0.1, 0.06, -0.01], [0.052, 0.022, -0.115], 0.005, 0.005, "#17191b"); pad(b, M.matte, 0.045, 0.02, -0.118, 0.024, 0.018, 0.018, "#17191b"); { const g = new THREE.TorusGeometry(0.108, 0.01, 7, 20, Math.PI); b.geo(M.matte, g, TM(0, 0.15, 0.014, 0, 0, 0), "#24272a"); }
    } else {     /* čelada z nosilcem, vezmi in barvno črto */
      { const g = new THREE.SphereGeometry(0.128, 26, 14, 0, TAU, 0, 1.72); b.geo(M.cloth, g, TM(0, 0.142, 0.012, -0.08, 0, 0, 0.93, 1.02, 1.1), L.hat); } pad(b, M.cloth, 0, 0.158, -0.118, 0.19, 0.018, 0.055, L.hat, -0.12); for (const s of [-1, 1]) { pad(b, M.matte, s * 0.112, 0.105, 0.025, 0.03, 0.105, 0.1, L.hat); limb(b, M.cloth, [s * 0.095, 0.1, -0.005], [s * 0.035, -0.012, -0.05], 0.007, 0.007, L.strap); b.box(M.vc, s * 0.119, 0.165, 0.01, 0.012, 0.022, 0.11, "#1f2326"); }
      b.box(M.vc, 0, 0.222, -0.118, 0.042, 0.046, 0.026, "#1f2326", 0, -0.35); b.box(M.vc, 0, 0.276, 0.0, 0.03, 0.01, 0.13, L.team); b.box(M.vc, 0, 0.215, 0.143, 0.05, 0.028, 0.01, L.team, 0, 0.4); pad(b, M.matte, 0, -0.014, -0.05, 0.075, 0.03, 0.04, L.strap);
    }
  }), 0, 0.6, 0);
  /* okončine: vsak del visi navzdol po -Y, sprednja stran je -Z */
  const mk = (n, f) => put(root, k(n, f), 0, 0, 0);
  const legs = [-1, 1].map((s) => ({ s, a: mk("l1", (b) => { limb(b, CM, [0, 0.03, 0], [0, -0.44, 0], 0.095, 0.066, L.tint); b.sph(CM, 0, 0, 0, 0.094, L.tint); pad(b, M.cloth, 0, -0.2, 0, 0.18, 0.15, 0.17, L.vest2); }), b: mk("l2", (b) => { b.sph(CM, 0, 0, 0, 0.068, L.tint); limb(b, CM, [0, 0, 0], [0, -0.33, 0.012], 0.068, 0.055, L.tint); pad(b, CM, 0, -0.17, 0.035, 0.12, 0.2, 0.11, L.tint); pad(b, M.matte, 0, -0.012, -0.056, 0.105, 0.135, 0.045, "#1f2223"); pad(b, M.matte, 0, -0.012, -0.076, 0.06, 0.07, 0.02, L.team); limb(b, M.cloth, [0, -0.27, 0.01], [0, -0.42, 0.005], 0.064, 0.056, L.boot); for (let i = 0; i < 3; i++) b.box(M.matte, 0, -0.3 - i * 0.035, -0.056, 0.05, 0.006, 0.01, "#cbbf9d"); }), f: mk("l3", (b) => { pad(b, M.cloth, 0, 0.005, -0.045, 0.104, 0.1, 0.27, L.boot); pad(b, M.matte, 0, -0.045, -0.045, 0.114, 0.032, 0.29, "#121212"); pad(b, M.cloth, 0, 0.045, 0.02, 0.1, 0.09, 0.13, L.boot); for (let i = 0; i < 3; i++) b.box(M.matte, 0, 0.056 - i * 0.004, -0.05 - i * 0.03, 0.06, 0.006, 0.01, "#cbbf9d"); }) }));
  const arms = [1, -1].map((s) => ({ s, a: mk("a1" + s, (b) => { b.sph(CM, 0, 0, 0, 0.076, L.tint); limb(b, CM, [0, 0.01, 0], [0, -0.29, 0], 0.072, 0.054, L.tint); limb(b, M.cloth, [0, -0.09, 0], [0, -0.135, 0], 0.071, 0.069, L.team); }), b: mk("a2", (b) => { b.sph(CM, 0, 0, 0, 0.055, L.tint); pad(b, M.matte, 0, 0, -0.035, 0.08, 0.1, 0.05, "#1f2223"); limb(b, CM, [0, 0, 0], [0, -0.2, 0], 0.055, 0.044, L.tint); limb(b, M.cloth, [0, -0.19, 0], [0, -0.27, 0], 0.045, 0.036, L.gl[0]); }) }));
  const gun = new THREE.Group(); root.add(gun); const fist = (s) => k("fist" + s, (b) => { pad(b, M.cloth, s * 0.02, 0, 0.004, 0.05, 0.092, 0.086, L.gl[0], 0.12); for (let i = 0; i < 4; i++) { const y = 0.033 - i * 0.021; pad(b, M.cloth, s * 0.004, y, -0.046, 0.06, 0.022, 0.03, L.gl[1 + i % 3]); pad(b, M.matte, s * 0.04, y, -0.03, 0.016, 0.018, 0.024, "#1c1f19"); } pad(b, M.cloth, -s * 0.02, 0.046, 0, 0.024, 0.022, 0.056, L.gl[2]); });
  const hands = [1, -1].map((s) => { const h = fist(s); gun.add(h); return h; });
  /* lastne snovi: v pogledu tega igralca se telo ne nariše, senca pa ostane */
  const own = new Map(), fix = (o) => o.traverse((q) => { if (q.isMesh) { let m = own.get(q.material); if (!m) own.set(q.material, m = q.material.clone()); q.material = m; } }); fix(root);
  Object.assign(u, { torso, head, legs, arms, gun, hands, guns: {}, w: "", ph: 0, sp: 0, ads: 0, cr: 0, dn: 0, air: 0, hp: 0.93, ph2: 0, wave: 0, fix, hide(v) { for (const m of own.values()) { m.colorWrite = !v; m.depthWrite = !v; } } });
  return root;
}
const _S = V(0, 0, 0), _T = V(0, 0, 0), _K = V(0, 0, 0), _y = V(0, 0, 0), _z = V(0, 0, 0), _x = V(0, 0, 0), _pl = V(0, 0, 0), _mt = new THREE.Matrix4();
function aimLimb(m, from, to, pole) { m.position.copy(from); _y.copy(from).sub(to).normalize(); _z.copy(pole).negate().addScaledVector(_y, pole.dot(_y)).normalize(); _x.crossVectors(_y, _z); m.quaternion.setFromRotationMatrix(_mt.makeBasis(_x, _y, _z)); }
/* koleno / komolec: S = rama ali kolk, T = cilj, pole = kam se upogne; vrne doseženo točko v T */
function bend(l, S, T, a, b, pole) {
  _y.copy(T).sub(S); let d = _y.length(); _y.divideScalar(d || 1); d = clamp(d, Math.abs(a - b) + 0.02, a + b - 0.002); T.copy(S).addScaledVector(_y, d);
  _pl.copy(pole).addScaledVector(_y, -pole.dot(_y)).normalize(); const c = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1); _K.copy(S).addScaledVector(_y, a * c).addScaledVector(_pl, a * Math.sqrt(1 - c * c)); const p = pole.clone(); aimLimb(l.a, S, _K, p); aimLimb(l.b, _K, T, p);
}
/* s: { w, vx, vz (hitrost v smeri pogleda), pitch, crouch, ads, gnd, rel (0–1), binoc, dead, kick, mel, wave } */
export function animSoldier(m, s, dt) {
  const u = m.userData, v = Math.hypot(s.vx, s.vz), run = clamp((v - 5) / 3, 0, 1), dead = s.dead ? 1 : 0;
  if (u.w !== s.w) { if (u.guns[u.w]) u.guns[u.w].visible = false; if (!u.guns[s.w]) { const g = gunModel(s.w); u.fix(g); u.gun.add(u.guns[s.w] = g); } u.guns[s.w].visible = true; u.w = s.w; }
  u.sp = damp(u.sp, s.gnd ? v : 0, 10, dt); u.cr = damp(u.cr, s.crouch ? 1 : 0, 10, dt); u.dn = damp(u.dn, dead, 7, dt); u.ads = damp(u.ads, s.ads && !dead ? 1 : 0, 12, dt); u.air = damp(u.air, s.gnd || dead ? 0 : 1, 9, dt); u.bn = damp(u.bn || 0, s.binoc && !dead ? 1 : 0, 12, dt); u.t = (u.t || 0) + dt;
  const k = Math.min(1, u.sp / 2.5), len = lerp(0.3, 0.62, Math.min(1, u.sp / 8)) * (1 - u.cr * 0.35); u.ph += u.sp * dt / Math.max(0.3, len) * 0.82; const br = Math.sin(u.t * 1.9) * 0.006 * (1 - k), dx = v > 0.2 ? s.vx / v : 0, dz = v > 0.2 ? s.vz / v : 0; u.dx = damp(u.dx || 0, dx, 10, dt); u.dz = damp(u.dz || 0, dz, 10, dt);
  const hy = lerp(lerp(0.945, 0.56, u.cr), 0.4, u.dn) - Math.abs(Math.sin(u.ph)) * 0.035 * k * (1 + run) - 0.02 * k + br, lean = lerp((0.06 + run * 0.24) * k * Math.max(0, -u.dz) + u.cr * 0.22 + 0.03, 0.62, u.dn) - Math.max(0, u.dz) * 0.06 * k;
  const T = u.torso; T.position.set(0, hy, u.cr * 0.08); T.rotation.set(-lean, Math.sin(u.ph) * -0.07 * k + 0.12 * (1 - u.ads) * (1 - u.dn), -u.dx * 0.05 * k, "YXZ"); T.updateMatrix();
  u.head.rotation.set(clamp(s.pitch * 0.75, -0.7, 0.7) * (1 - u.dn) + lean * 0.85 * (1 - u.dn) - u.dn * 0.25, -T.rotation.y, -u.ads * 0.12);
  /* noge: stopala stopajo po krogu v smeri gibanja */
  for (const l of u.legs) {
    const ph = u.ph + (l.s > 0 ? Math.PI : 0), sw = Math.cos(ph) * len * 0.62 * k, up = Math.max(0, Math.sin(ph)) * (0.1 + run * 0.16) * k, st = (1 - k) * (l.s > 0 ? 0.1 : -0.1) + u.cr * (l.s > 0 ? 0.2 : -0.16) * (1 - k * 0.6);
    _S.set(l.s * 0.095, hy - 0.01, u.cr * 0.08); _T.set(l.s * (0.125 + u.cr * 0.05) - u.dx * sw, 0.085 + up, -u.dz * sw + st); _T.y = lerp(_T.y, hy - (l.s > 0 ? 0.62 : 0.78), u.air); _T.z += u.air * (l.s > 0 ? -0.12 : 0.18);
    if (u.dn > 0.01) { _T.y = lerp(_T.y, l.s > 0 ? 0.085 : 0.1, u.dn); _T.z = lerp(_T.z, l.s > 0 ? -0.3 : 0.42, u.dn); } bend(l, _S, _T, 0.44, 0.42, V(l.s * 0.18, 0.05, -1)); l.f.position.copy(_T); l.f.rotation.x = -up * 1.6 * (-u.dz || 0.2) - u.air * 0.5 - (l.s < 0 ? u.dn * 1.1 : 0) + (u.cr * (l.s > 0 ? -0.55 : 0)) * (1 - k); l.f.rotation.y = -l.s * 0.12;
  }
  /* orožje in roke */
  const q = Math.sin((s.mel || 0) * Math.PI), R = Math.sin((s.rel || 0) * Math.PI), low = run * (1 - u.ads), sh = _S.set(0, 0.47, 0).applyMatrix4(T.matrix).clone(), big = s.w === "rocket" ? 1 : 0, pist = s.w === "pistol" ? 1 : 0, G = u.gun;
  G.rotation.set(lerp(clamp(s.pitch, -1.2, 1.2) - (1 - u.ads) * 0.05, -0.55, low) - R * 0.5 - u.dn * 0.9, lerp(0.06 * (1 - u.ads), 0.75, low) + q * 0.7, R * 0.3 + low * 0.2, "YXZ"); const c = Math.cos(s.pitch), sn = Math.sin(s.pitch);
  const gx = lerp(lerp(0.13, 0.07, u.ads), 0.05, low) + big * 0.09, gy = lerp(lerp(-0.13, 0.085, u.ads), -0.17, low) + big * 0.1, gz = lerp(-0.34, -0.36, u.ads) - pist * 0.1 + (s.kick || 0) * 0.05 - q * 0.22; G.position.set(sh.x + gx, sh.y + gy * c - gz * sn, sh.z + gz * c + gy * sn * 0.4); if (u.dn > 0.01) G.position.lerp(_T.set(0.16, 0.42, -0.42), u.dn); if (u.bn > 0.01) { G.position.lerp(_T.set(0.12, 0.92, -0.2), u.bn); G.rotation.x = lerp(G.rotation.x, -0.9, u.bn); } G.updateMatrix();
  const g2 = GRIP[s.w] || GRIP.rifle, gp = [[0.008, -0.09, 0.05], s.w === "pistol" ? [-0.04, -0.1, 0.02] : [g2[0] - 0.01, g2[1], g2[2]]];
  u.arms.forEach((a, i) => {
    const h = u.hands[i]; h.position.set(...gp[i]); if (i) { if (R > 0.02) h.position.y -= R * 0.14; }
    _S.set(a.s * 0.2, 0.465, 0).applyMatrix4(T.matrix); _T.copy(h.position); _T.x += a.s * 0.025; _T.y -= 0.02; _T.z += 0.04; _T.applyMatrix4(G.matrix);
    /* daljnogled ali mahanje: roka gre k očem oziroma v zrak */
    if (i && (u.bn > 0.01 || s.wave)) { const e = s.wave ? V(-0.36, 1.86 + Math.sin(u.t * 9) * 0.03, -0.12).add(V(Math.sin(u.t * 9) * 0.09, 0, 0)) : V(-0.05, hy + 0.71, -0.17), w = s.wave ? 1 : u.bn; _T.lerp(e, w); }
    bend(a, _S, _T, 0.29, 0.27, V(a.s * (a.s > 0 ? 0.75 : 0.35), -1, 0.25)); if (i && (u.bn > 0.01 || s.wave)) { h.position.copy(_T).sub(G.position).applyQuaternion(_qi.copy(G.quaternion).invert()); }
  });
}
const _qi = new THREE.Quaternion();
/* ===========================================================
   LETALA, LADJE, NAPRAVE
   =========================================================== */
const wing = (b, m, x0, x1, z0, z1, z2, z3, y, th, c) => { const g = new THREE.BufferGeometry(), P = [], a = [[x0, z0], [x0, z1], [x1, z3], [x1, z2]]; const top = a.map(([x, z]) => [x, y + th / 2, z]), bot = a.map(([x, z]) => [x, y - th / 2, z]), tri = (p, q, r) => P.push(...p, ...q, ...r), up = (x1 > x0); const q4 = (p, q, r, s) => { if (up) { tri(p, q, r); tri(p, r, s); } else { tri(p, r, q); tri(p, s, r); } }; q4(top[0], top[1], top[2], top[3]); q4(bot[3], bot[2], bot[1], bot[0]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; q4(top[j], top[i], bot[i], bot[j]); } g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); b.geo(m, g, TM(), c); };
export function jet(enemy, who = 0) {
  const A = enemy ? "#3a3f47" : "#8f9aa3", B = enemy ? "#a82a1e" : ["#2f6fb5", "#ee7a16", "#8a4fe0", "#1fae4b"][who], D = enemy ? "#22262b" : "#6c7780";
  const g = part("jet" + !!enemy + who, (b) => {
    b.cap(M.vc, 0, 0, 0.4, 0.62, 6, A, Math.PI / 2); b.cyl(M.vc, 0, -0.02, -4.4, 0.02, 0.56, 3, A, 14, -Math.PI / 2); b.cyl(M.vc, 0, -0.02, -6.1, 0.015, 0.03, 0.9, "#222", 6, -Math.PI / 2); b.sph(M.vc, 0, 0.5, -1.9, 0.44, enemy ? "#5a1410" : "#12324a", 0.9, 2.6, 16);
    for (const s of [-1, 1]) { b.box(M.vc, s * 0.72, -0.1, 0.2, 0.55, 0.75, 3.4, D); b.box(M.vc, s * 0.72, -0.1, -1.52, 0.42, 0.55, 0.05, "#0c0e10"); b.cyl(M.vc, s * 0.48, 0, 4, 0.42, 0.5, 1.4, "#2a2e32", 14, Math.PI / 2); b.cyl(M.glow, s * 0.48, 0, 4.72, 0.3, 0.3, 0.05, enemy ? "#ff4a1a" : "#59b6ff", 14, Math.PI / 2);
      wing(b, M.vc, s * 0.6, s * 4.9, -1.5, 2.6, 1.7, 2.9, 0, 0.12, A); wing(b, M.vc, s * 3.9, s * 4.9, 0.98, 2.84, 1.7, 2.9, 0.012, 0.13, B); wing(b, M.vc, s * 0.6, s * 2.5, 3, 4.6, 4.3, 5.1, 0, 0.09, A); b.cyl(M.vc, s * 4.95, 0, 1.9, 0.07, 0.07, 2.4, "#e8e8e8", 8, Math.PI / 2);
      b.cyl(M.vc, s * 2.6, -0.28, 0.9, 0.1, 0.1, 2.2, "#e8e8e8", 10, Math.PI / 2); b.cyl(M.vc, s * 2.6, -0.28, -0.35, 0.01, 0.1, 0.35, "#c23a2a", 10, -Math.PI / 2);
      b.box(M.vc, s * 1.0, 1.0, 3.6, 0.1, 1.9, 1.3, B, 0, 0.45, -s * 0.28); b.box(M.vc, s * 0.95, 0.75, 3.4, 0.09, 1.3, 1.6, A, 0, 0.45, -s * 0.28); }
  });
  g.userData.ex = [V(-0.48, 0, 4.9), V(0.48, 0, 4.9)]; return g;
}
export const bomber = () => part("bomber", (b) => { b.cap(M.vc, 0, 0, 0, 1.5, 15, "#4a5058", Math.PI / 2); b.sph(M.vc, 0, 0.7, -7.2, 1.1, "#5a1410", 0.8, 1.6); for (const s of [-1, 1]) { wing(b, M.vc, s * 1.2, s * 15, -3, 3, 2.5, 5, 0.3, 0.35, "#3a3f47"); for (const x of [5, 9]) { b.cyl(M.vc, s * x, -0.5, 0.6 + x * 0.12, 0.7, 0.6, 3.4, "#2a2e32", 14, Math.PI / 2); b.cyl(M.glow, s * x, -0.5, 2.4 + x * 0.12, 0.45, 0.45, 0.1, "#ff5a1a", 14, Math.PI / 2); } wing(b, M.vc, s * 0.5, s * 5, 7, 9.5, 8.6, 10.2, 0.5, 0.2, "#3a3f47"); } b.box(M.vc, 0, 2.6, 8.3, 0.25, 4, 2.6, "#a82a1e", 0, 0.35); });
export const ship = () => part("ship", (b) => { b.box(M.metal, 0, 1.2, 2, 9, 4.4, 40, "#5b646c"); b.box(M.metal, 0, 1.2, -21, 6.4, 4.4, 6.4, "#5b646c", Math.PI / 4); b.box(M.vc, 0, -0.5, 2, 9.1, 1.2, 40.1, "#7a231a"); b.box(M.metal, 0, 5.6, 5, 6.5, 4.6, 10, "#8b949b"); b.box(M.metal, 0, 9, 3.6, 5, 2.4, 5, "#a2abb2"); b.box(M.glow, 0, 9.3, 1.05, 4.2, 0.6, 0.1, "#ffd98a"); b.cyl(M.vc, 0, 12.6, 5, 0.18, 0.3, 5, "#3a4046", 8); b.cyl(M.vc, 0, 7.8, 11.5, 1.1, 1.4, 4, "#a82a1e", 14); for (const z of [-12, -5, 18]) { b.cyl(M.vc, 0, 4, z, 1.8, 2, 1.4, "#3a4046", 12); for (const s of [-1, 1]) b.cyl(M.vc, s * 0.5, 4.6, z - 3 * (z > 10 ? -1 : 1), 0.18, 0.22, 4.6, "#22262a", 8, Math.PI / 2); } });
export function radar(big = 1) { const g = new THREE.Group(); g.add(part("rdb", (b) => { b.box(M.concrete, 0, 0.3, 0, 3, 0.6, 3, "#a9a99f"); b.cyl(M.metal, 0, 2, 0, 0.3, 0.55, 3.4, "#7c8388", 10); b.box(M.vc, 1, 1, 0.9, 0.7, 0.9, 0.5, "#c23a2a"); })); const h = put(g, part("rdh", (b) => { const q = new THREE.SphereGeometry(2.1, 20, 8, 0, TAU, 0, 0.95); M.matte.side = THREE.DoubleSide; b.geo(M.matte, q, TM(0, 0, -2.35, Math.PI / 2), "#d5dbdf"); /* teme krožnika je zadaj ob nosilcu, odprtina gleda naprej proti oddajniku v gorišču */ b.cyl(M.vc, 0, 0, -0.8, 0.05, 0.05, 1.2, "#3a4046", 6, Math.PI / 2); b.sph(M.glow, 0, 0, -1.4, 0.15, "#ff3a22"); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + Math.PI / 2, A = V(Math.cos(a) * 1.62, Math.sin(a) * 1.62, -1.15), B = V(0, 0, -1.4), d = B.clone().sub(A), l = d.length(); b.geo(M.vc, new THREE.CylinderGeometry(0.03, 0.03, l, 6), new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1)), "#7c8388"); } b.box(M.vc, 0, -0.15, 0.3, 0.7, 0.75, 0.9, "#4c5358"); }), 0, 4.2, 0); g.userData.head = h; g.scale.setScalar(big); return g; }
export function generator() { const g = new THREE.Group(); g.add(part("gen", (b) => { b.cyl(M.concrete, 0, 3, 0, 9, 11, 6, "#8f8c82", 12); b.cyl(M.metal, 0, 12, 0, 3.2, 4.6, 14, "#6a737a", 10); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; b.box(M.vc, Math.cos(a) * 5.4, 10, Math.sin(a) * 5.4, 1, 13, 1, "#a82a1e", -a, 0, 0.18); } })); g.userData.head = put(g, part("geh", (b) => { b.sph(M.glow, 0, 0, 0, 3.6, "#38b6ff"); for (let i = 0; i < 2; i++) { const t = new THREE.TorusGeometry(5.2, 0.3, 8, 30); b.geo(M.vc, t, TM(0, 0, 0, Math.PI / 2 + i, i), "#d8a52e"); } }), 0, 23, 0); return g; }
export function missileProp() { return part("bigm", (b) => { b.cyl(M.vc, 0, 7, 0, 0.95, 0.95, 10, "#e6e6e2", 18); b.cyl(M.vc, 0, 13.2, 0, 0.05, 0.95, 2.6, "#c23a2a", 18); b.cyl(M.vc, 0, 4.6, 0, 0.97, 0.97, 0.6, "#c23a2a", 18); b.cyl(M.vc, 0, 10, 0, 0.97, 0.97, 0.3, "#23272b", 18); b.cyl(M.vc, 0, 1.6, 0, 0.6, 0.9, 0.9, "#23272b", 14); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; b.box(M.vc, Math.cos(a) * 1.3, 2.9, Math.sin(a) * 1.3, 1.1, 1.9, 0.12, "#c23a2a", -a); } b.box(M.metal, 0, 0.6, 0, 4, 1.2, 4, "#6a737a"); b.box(M.vc, 2.2, 6, 0, 0.5, 11, 0.8, "#a82a1e"); for (let i = 0; i < 5; i++) b.box(M.vc, 1.5, 2.5 + i * 2.1, 0, 1.3, 0.12, 0.3, "#a82a1e"); }); }
export function heli() { const g = part("heli", (b) => { b.sph(M.vc, 0, 1.6, -0.4, 1.25, "#5a6b48", 0.95, 1.7, 18); b.sph(M.vc, 0, 1.75, -1.5, 0.98, "#12324a", 0.85, 1.1, 16); b.cyl(M.vc, 0, 1.9, 3.8, 0.2, 0.5, 4.8, "#5a6b48", 10, Math.PI / 2); b.box(M.vc, 0, 2.6, 6, 0.12, 1.5, 0.9, "#2f6fb5", 0, 0.3); b.cyl(M.vc, 0, 3, -0.2, 0.12, 0.2, 0.6, "#23272b", 8); b.box(M.vc, 0, 1.4, 0.5, 2.5, 0.9, 1.5, "#4a583b"); for (const s of [-1, 1]) { b.cyl(M.vc, s * 1.1, 0.12, -0.2, 0.06, 0.06, 4, "#23272b", 8, Math.PI / 2); for (const z of [-1, 0.8]) b.cyl(M.vc, s * 0.95, 0.5, z, 0.045, 0.045, 0.85, "#23272b", 6, 0, 0, s * 0.35); } }); g.userData.rot = put(g, part("hrot", (b) => { b.box(M.vc, 0, 0, 0, 9.6, 0.04, 0.3, "#2a2e32"); b.box(M.vc, 0, 0, 0, 0.3, 0.04, 9.6, "#2a2e32"); }), 0, 3.3, -0.2); return g; }
export const barrel = () => part("barrel", (b) => { b.cyl(M.vc, 0, 0.5, 0, 0.32, 0.32, 1, "#c4301f", 14); for (const y of [0.05, 0.36, 0.66, 0.97]) b.cyl(M.vc, 0, y, 0, 0.34, 0.34, 0.05, "#8d2116", 14); b.box(M.vc, 0, 0.52, -0.31, 0.3, 0.24, 0.05, "#ffd23a"); });
export const medal = () => part("medal", (b) => { b.cyl(M.vc, 0, 0, 0, 0.26, 0.26, 0.06, "#ffc62e", 20, Math.PI / 2); b.cyl(M.glow, 0, 0, 0, 0.17, 0.17, 0.075, "#ffb300", 5, Math.PI / 2); b.box(M.vc, -0.08, 0.34, 0, 0.12, 0.26, 0.03, "#2f6fb5", 0, 0, 0.25); b.box(M.vc, 0.08, 0.34, 0, 0.12, 0.26, 0.03, "#c23a2a", 0, 0, -0.25); });
export const ammoBox = () => part("ammo", (b) => { b.box(M.vc, 0, 0.18, 0, 0.6, 0.34, 0.36, "#5b6640"); b.box(M.vc, 0, 0.37, 0, 0.63, 0.06, 0.39, "#454e30"); b.box(M.glow, 0, 0.2, -0.185, 0.3, 0.08, 0.01, "#ffd23a"); b.box(M.vc, 0, 0.44, 0, 0.22, 0.05, 0.05, "#222"); });
export const medBox = () => part("med", (b) => { b.box(M.vc, 0, 0.2, 0, 0.5, 0.36, 0.32, "#eef0ee"); b.box(M.glow, 0, 0.21, -0.165, 0.2, 0.06, 0.01, "#ff3040"); b.box(M.glow, 0, 0.21, -0.165, 0.06, 0.2, 0.012, "#ff3040"); b.box(M.vc, 0, 0.42, 0, 0.2, 0.05, 0.05, "#888"); });
export const laptop = () => part("lap", (b) => { b.box(M.vc, 0, 0.02, 0, 0.5, 0.04, 0.34, "#2a2e32"); b.box(M.vc, 0, 0.2, 0.17, 0.5, 0.34, 0.03, "#2a2e32", 0, 0.2); b.box(M.glow, 0, 0.2, 0.15, 0.44, 0.27, 0.01, "#39d98a", 0, 0.2); });
export const airring = () => part("aring", (b) => { b.geo(M.glow, new THREE.TorusGeometry(13, 0.8, 10, 40), TM(), "#ffc62e"); });
