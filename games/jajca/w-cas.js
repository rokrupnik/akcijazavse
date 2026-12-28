/* ===========================================================
   ZMAJEVA JAJCA — čas: sonce, luna, nebo, megla, zvezde, okna in
   svetilke. t = 0..1: 0 polnoč, 1/6 vzhod, 0,5 poldne, 5/6 zahod
   (pri enakomernem teku 12 minut je 8 minut dneva in 4 minute noči).
   Število luči je ves čas enako, spreminjata se le moč in barva.
   =========================================================== */
import { THREE, TAU, LITE, lerp, clamp, smooth, V, LIGHT, sun, hemi } from "../dnevnik/w-narava.js";
import { scene, renderer, shaft, layout } from "../sokol/core.js";
import { lampLights } from "../sokol/world.js";
import { GL, moonMesh } from "./w-deli.js";
import { weights } from "./w-teren.js";

const RISE = 1 / 6, SET = 5 / 6;
export const PAL = {
  noc: { top: "#0e1f50", hor: "#41659e", sunC: "#a9c4ff", sun: 2.7, hemi: 1.75, exp: 1.38, hemiS: "#7f9fe6", hemiG: "#46527a", fog: "#34527f", near: 14, far: 400, cloud: 0.26, sunGlow: 0.15, stars: 1, waterC: "#173046", cuL: "#5f7fb8", cuD: "#1f3566", cuO: 0.5 },
  zora: { top: "#4a68a8", hor: "#f2ab8c", sunC: "#ffa678", sun: 4.6, hemi: 2.1, exp: 1.34, hemiS: "#c3b4d6", hemiG: "#6c5e58", fog: "#cf9f98", near: 8, far: 380, cloud: 0.36, sunGlow: 1.1, stars: 0.2, waterC: "#3a4650", cuL: "#ffc4a8", cuD: "#8a7aa8", cuO: 0.85 },
  jutro: { top: "#7fa6d8", hor: "#ffd8b4", sunC: "#ffc48c", sun: 5.0, hemi: 1.45, exp: 1.2, hemiS: "#d8d6e4", hemiG: "#77683f", fog: "#e6d2c0", near: 20, far: 640, cloud: 0.34, sunGlow: 1.2, stars: 0, waterC: "#38493c", cuL: "#ffe6cc", cuD: "#c3b3c8", cuO: 0.88 },
  dan: { top: "#2f78cc", hor: "#cfe6f2", sunC: "#fff0cf", dir: [0.42, 0.78, 0.46], sun: 4.8, hemi: 1.2, exp: 1.1, hemiS: "#cfe2e8", hemiG: "#76703e", fog: "#c2d8e2", near: 45, far: 980, cloud: 0.28, sunGlow: 1.3, stars: 0, waterC: "#2c4a44", cuL: "#ffffff", cuD: "#a9bcd6", cuO: 0.95 },
  vecer: { top: "#5a7cbc", hor: "#ffc98a", sunC: "#ffbd7c", sun: 5.2, hemi: 1.45, exp: 1.2, hemiS: "#d3bfc8", hemiG: "#80663c", fog: "#ecc49a", near: 22, far: 680, cloud: 0.46, sunGlow: 1.25, stars: 0, waterC: "#3e4436", cuL: "#ffd6a0", cuD: "#b090b0", cuO: 0.9 },
  zaton: { top: "#46508e", hor: "#ff9a64", sunC: "#ff9458", sun: 4.6, hemi: 2.1, exp: 1.34, hemiS: "#bda6cc", hemiG: "#6e5a54", fog: "#c98c84", near: 10, far: 400, cloud: 0.44, sunGlow: 1.2, stars: 0.12, waterC: "#3a3d4c", cuL: "#ff9c74", cuD: "#6a5688", cuO: 0.85 },
  mrak: { top: "#1c2c66", hor: "#7a6aa4", sunC: "#b8c8ff", sun: 2.6, hemi: 2.5, exp: 1.5, hemiS: "#94a0dc", hemiG: "#525674", fog: "#58588a", near: 12, far: 400, cloud: 0.34, sunGlow: 0.15, stars: 0.7, waterC: "#26344e", cuL: "#8a80b8", cuD: "#2f3668", cuO: 0.6 },
};
const KEYS = [[0, "noc"], [0.128, "noc"], [RISE, "zora"], [0.215, "jutro"], [0.33, "dan"], [0.66, "dan"], [0.775, "vecer"], [SET, "zaton"], [0.868, "mrak"], [0.905, "noc"], [1, "noc"]];
/* vzdušje območij: [barva megle podnevi, ponoči, delež, največja vidljivost dan, noč, bližnji rob] */
const MOOD = [null, ["#a9c2a4", "#2d5a5c", 0.45, 330, 250, 10], ["#aeb7a2", "#3d6464", 0.9, 118, 104, 2], ["#e2d3a2", "#4a5e8c", 0.35, 560, 420, 26], null, ["#7f7f9c", "#34406e", 0.8, 170, 150, 6], ["#b59a8c", "#5a3c48", 0.55, 420, 320, 12]].map((m) => m && [new THREE.Color(m[0]), new THREE.Color(m[1]), ...m.slice(2)]);
const isS = (v) => typeof v === "string", P = {}; for (const k in PAL) { P[k] = {}; for (const q in PAL[k]) if (q !== "dir") P[k][q] = isS(PAL[k][q]) ? new THREE.Color(PAL[k][q]) : PAL[k][q]; }
const F = {}; for (const q in P.dan) F[q] = P.dan[q].isColor ? P.dan[q].clone() : P.dan[q];
const _a = new THREE.Color(), _w = new THREE.Color("#fff"), _d = V(0, 1, 0);

export class Cas {
  constructor(W) { this.W = W; this.t = 0.4; this.te = -9; this.dir = V(0, 1, 0); this.sky = scene.children.find((o) => o.renderOrder === -10 && o.material.uniforms && o.material.uniforms.hor); this.moon = moonMesh(W.root); this.night = 0; this.mood = [new Float32Array(7), new Float32Array(7)]; this.first = [1, 1]; W.lampOn = false; this.near = []; }
  set(t, hard) {
    t = ((t % 1) + 1) % 1; this.t = t; let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++; const k = smooth(0, 1, (t - KEYS[i][0]) / (KEYS[i + 1][0] - KEYS[i][0])), A = P[KEYS[i][1]], B = P[KEYS[i + 1][1]]; for (const q in F) if (F[q].isColor) F[q].copy(A[q]).lerp(B[q], k); else F[q] = lerp(A[q], B[q], k);
    /* sonce potuje od vzhoda (+x) čez jug (+z) na zahod; ponoči isto pot opravi luna */
    const day = t >= RISE && t < SET, u = day ? (t - RISE) / (SET - RISE) : ((t < RISE ? t + 1 : t) - SET) / (1 - SET + RISE), el = (day ? 0.13 : 0.2) + Math.sin(u * Math.PI) * (day ? 0.86 : 0.68), az = lerp(-0.16, Math.PI + 0.16, u) + (day ? 0 : 0); this.dir.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el) * 0.9 + 0.1).normalize();
    this.lk = day ? smooth(0, 0.05, u) * smooth(1, 0.95, u) : smooth(0.05, 0.2, u) * smooth(1, 0.86, u); this.mk = day ? 0 : smooth(0.02, 0.12, u) * smooth(1, 0.92, u); this.night = smooth(SET - 0.012, SET + 0.05, t) + 1 - smooth(RISE - 0.05, RISE + 0.012, t); if (t > 0.5) this.night = smooth(SET - 0.012, SET + 0.05, t); else this.night = 1 - smooth(RISE - 0.05, RISE + 0.012, t);
    const n = this.night, W = this.W, uS = this.sky.material.uniforms; uS.sunC.value.copy(F.sunC).multiplyScalar(F.sunGlow * (day ? lerp(0.55, 1, this.lk) : this.mk)); uS.sunD.value.copy(this.dir); uS.cloud.value = F.cloud; uS.stars.value = F.stars; W.sunDir.copy(this.dir);
    sun.color.copy(F.sunC); sun.intensity = F.sun * this.lk; shaft.dir.copy(this.dir); shaft.col.copy(F.sunC).multiplyScalar(lerp(0.13, 0.06, n) * this.lk); hemi.color.copy(F.hemiS); hemi.groundColor.copy(F.hemiG); hemi.intensity = W.hemiI = F.hemi * lerp(1.12, 1, this.lk); renderer.toneMappingExposure = F.exp;
    const q = this.moon.material.uniforms; q.d.value.copy(this.dir); q.k.value = this.mk; this.moon.visible = this.mk > 0.01; if (W.water) W.water.material.color.copy(F.waterC); const c = W.clouds.material.uniforms; c.lit.value.copy(F.cuL); c.shd.value.copy(F.cuD); c.op.value = F.cuO;
    GL.night.value = n; GL.win.value = n; GL.crys.value = lerp(0.42, 1.05, n); GL.rune.value = lerp(0.45, 1, n);
    /* odsevi in razpršena svetloba neba: na vsakih nekaj sekund, razlika je neopazna */
    const e = Math.abs(t - this.te), dt = Math.min(e, 1 - e); if (hard || dt > 0.0055) { this.te = t; this.env(); }
    this.view(0, null, null); this.on = true;
  }
  env() { const W = this.W, s = F; W.sky = { top: s.top, hor: s.hor, sunC: s.sunC, sunGlow: 0.6, dir: [this.dir.x, this.dir.y, this.dir.z], cloud: s.cloud, stars: 0, sun: s.sun * this.lk, hemi: s.hemi, hemiS: s.hemiS, hemiG: s.hemiG, fog: s.fog, near: s.near, far: s.far, exp: s.exp }; const f = scene.fog, d = W.sunDir; W.setSky(); W.sunDir = d; if (f) scene.fog = f; W.lampOn = false; const u = this.sky.material.uniforms; u.stars.value = s.stars; u.sunC.value.copy(s.sunC).multiplyScalar(s.sunGlow * (this.night > 0.5 ? this.mk : lerp(0.55, 1, this.lk))); shaft.dir.copy(this.dir); shaft.col.copy(s.sunC).multiplyScalar(lerp(0.13, 0.06, this.night) * this.lk); hemi.intensity = W.hemiI = s.hemi * lerp(1.12, 1, this.lk); }
  /* pred izrisom pogleda i: megla in nebo po območju, najbližje svetilke */
  view(i, cam, focus) {
    const fg = scene.fog, u = this.sky.material.uniforms, n = this.night; fg.color.copy(F.fog); fg.near = F.near; fg.far = F.far; u.hor.value.copy(F.hor); u.top.value.copy(F.top); if (!cam) return;
    const w = weights(cam.position.x, cam.position.z), m = this.mood[i], k = this.first[i] ? 1 : 1 - Math.exp(-(this.W.dt || 0) * 1.4); if (Math.hypot((this.px || [])[i] - cam.position.x || 0, (this.pz || [])[i] - cam.position.z || 0) > 30) this.first[i] = 1; (this.px ||= [])[i] = cam.position.x; (this.pz ||= [])[i] = cam.position.z; const kk = this.first[i] ? 1 : k; this.first[i] = 0; const hi = smooth(16, 60, cam.position.y);
    for (let j = 0; j < 7; j++) { m[j] += (w[j] - m[j]) * kk; const q = MOOD[j], a = m[j] * (j === 6 ? 1 - hi * 0.4 : 1 - hi); if (!q || a < 0.004) continue; _a.copy(q[0]).lerp(_w, 0).multiply(DAYL(n)).lerp(q[1], n); const s = a * q[2]; fg.color.lerp(_a, s); u.hor.value.lerp(_a, s * 0.85); u.top.value.lerp(_a, s * (j === 2 ? 0.6 : 0.25)); fg.far = lerp(fg.far, Math.min(fg.far, lerp(q[3], q[4], n)), a); fg.near = lerp(fg.near, Math.min(fg.near, q[5]), a); }
    /* temna skala na gori, gozd in soteska ponoči dobijo več svetlobe neba, da nikjer ni črno */
    hemi.intensity = this.W.hemiI * (1 + m[6] * (0.15 + 1.6 * n) + (m[1] * 0.45 + m[5] * 0.5 + m[2] * 0.2) * n);
    LIGHT.value.copy(sun.color).multiplyScalar(sun.intensity * 0.11).add(_a.copy(hemi.color).multiplyScalar(hemi.intensity * 0.34)); this.lamps(focus || cam.position); if (this.W.onView) this.W.onView(i, m, n);
  }
  lamps(p) {
    const L = this.W.lamps, N = lampLights.length, B = this.near, T = this.W.time; B.length = 0; for (const l of L) { const d = l.p.distanceToSquared(p); if (d < 3600) { let j = B.length; while (j && B[j - 1][1] > d) j--; B.splice(j, 0, [l, d]); if (B.length > N + 1) B.pop(); } }
    const dn = B.length > N ? Math.sqrt(B[N][1]) : 60; for (let i = 0; i < N; i++) { const o = lampLights[i], b = B[i]; if (!b) { o.intensity = 0; continue; } const l = b[0], d = Math.sqrt(b[1]); o.position.copy(l.p); o.color.copy(l.c); o.intensity = 38 * l.i * lerp(l.k0, l.k1, this.night) * smooth(0, 1, (dn - d) / Math.max(3, dn * 0.3)) * smooth(60, 42, d) * (l.off ? 0 : 1) * (l.fl ? 0.88 + 0.12 * Math.sin(T * 9.1 + l.f) * Math.sin(T * 5.3 + l.f * 2) + 0.05 * Math.sin(T * 23 + l.f) : 1); }
  }
}
/* dnevna barva megle območja sledi svetlobi neba (jutro in večer jo obarvata) */
const _l = new THREE.Color(); const DAYL = () => _l.setRGB(clamp(F.fog.r / 0.565, 0.1, 1.35), clamp(F.fog.g / 0.708, 0.1, 1.2), clamp(F.fog.b / 0.745, 0.1, 1.2));
