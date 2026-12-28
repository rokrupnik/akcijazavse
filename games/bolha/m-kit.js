/* ===========================================================
   BOLHA — orodje za modele. Kipar (koža iz polja razdalj) je iz
   games/levcek/animals.js. Tu so dodani:
   · snov(): ena snov za vse (blago, usnje, guma, les, hitin …),
     podrobnosti so v polju tekstur, da je ostra tudi z bolšjih oči
   · kožuh iz plasti (prava dlaka, v katero se bolha pogrezne)
   · noge žuželk z obratno kinematiko
   =========================================================== */
import { THREE, TAU, lerp, clamp, smooth, damp, rnd, Skin, V3, C, mix, n3, rng, eye, eyes, template, make, face } from "../dnevnik/kit.js";
import * as AN from "../levcek/animals.js";
import { LITE } from "../sokol/core.js";
export { THREE, TAU, lerp, clamp, smooth, damp, rnd, Skin, V3, C, mix, n3, rng, eye, eyes, template, make, face, AN, LITE };
const { sin, cos, abs, min, max, hypot, sqrt, PI, atan2, floor } = Math;
/* cevi skupnega kiparja imajo trikotnike obrnjene navznoter; pri bolhi so blizu kamere, zato jih tu obrnemo (velja samo na strani te igre) */
if (!Skin.prototype.bolha) { const t0 = Skin.prototype.tube; Skin.prototype.bolha = true; Skin.prototype.tube = function (...a) {
  const o = this.o, I = o.i, i0 = I.length, b0 = o.p.length / 3; t0.apply(this, a); const q = a[4] || {}, s = AN.LOW ? max(3, (q.seg || 6) - 2) : q.seg || 6, n = (o.p.length / 3 - b0) / s - 1; I.length -= (s - 2) * 6; for (let i = i0; i < I.length; i += 3) { const k = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = k; }
  /* zaobljen konec: nov vrh z normalo v smeri cevi */ for (const [e, f] of [[b0, b0 + s], [b0 + n * s, b0 + (n - 1) * s]]) { const c = [0, 0, 0], d = [0, 0, 0]; for (let k = 0; k < s; k++) for (let j = 0; j < 3; j++) { c[j] += o.p[(e + k) * 3 + j] / s; d[j] += o.p[(f + k) * 3 + j] / s; } const r = hypot(o.p[e * 3] - c[0], o.p[e * 3 + 1] - c[1], o.p[e * 3 + 2] - c[2]), v = c.map((x, j) => x - d[j]), l = hypot(...v) || 1, g = (A, w) => A.slice(e * w, e * w + w), M = g(o.m, 4), si = g(o.si, 4), sw = g(o.sw, 4); const t = this._v(c[0] + v[0] / l * r * 0.55, c[1] + v[1] / l * r * 0.55, c[2] + v[2] / l * r * 0.55, v[0] / l, v[1] / l, v[2] / l, g(o.a, 3), g(o.b, 3), ...M, si.map((x, k) => [x, sw[k]])); for (let k = 0; k < s; k++) { const x = e + k, y = e + (k + 1) % s; if (e === b0) I.push(t, x, y); else I.push(t, y, x); } } return this; }; }
export const smax = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * k * 0.25; };
export const NO = [0, 0], one = (S, b) => [[S.bi[b], 1], NO, NO, NO], two = (S, a, b, k) => [[S.bi[a], 1 - k], [S.bi[b], k], NO, NO];
export const shade = (c, k, to = "#1a0c06") => { const q = [...(typeof c === "string" ? C(c) : c)]; mix(q, to, k); return q; }, tint = (c, k) => shade(c, k, "#ffffff");
export const put = (a, c) => { const q = typeof c === "string" ? C(c) : c; a[0] = q[0]; a[1] = q[1]; a[2] = q[2]; };

/* ===========================================================
   PLASTI TEKSTUR: r, g = naklon, b = višina. u = vodoravno, v = navzgor
   =========================================================== */
export const L = { skin: 0, denim: 1, leather: 2, knit: 3, weave: 4, rubber: 5, felt: 6, hair: 7, wood: 8, metal: 9, crumb: 10, chitin: 11, paper: 12, plain: 13 };
/* vzorec tkanine iz senčilnika: plast + PAT.x (1 karo srajce, 2 rombi, 3 karo copat) */
export const PAT = { karo: 0.06, romb: 0.12, copat: 0.18 };
/* koliko enot bolhe meri ena ponovitev plasti */
const SIZE = [9, 6.5, 14, 11, 8, 12, 12, 16, 26, 14, 7, 0.9, 10, 10];
const N = LITE ? 256 : 512;
const wr = (s, a, b, r, f) => { for (const dx of a < r ? [0, s] : a > s - r ? [0, -s] : [0]) for (const dy of b < r ? [0, s] : b > s - r ? [0, -s] : [0]) f(a + dx, b + dy); };
const gr = (v, a = 1) => `rgba(${v | 0},${v | 0},${v | 0},${a})`, bg = (x, s, v) => { x.fillStyle = gr(v); x.fillRect(0, 0, s, s); };
const dots = (x, s, R, n, r0, r1, v0, v1, a = 0.5) => { for (let i = 0; i < n; i++) { const p = R() * s, q = R() * s, r = lerp(r0, r1, R()); x.fillStyle = gr(lerp(v0, v1, R()), a); wr(s, p, q, r + 1, (p, q) => { x.beginPath(); x.arc(p, q, r, 0, TAU); x.fill(); }); } };
const hairs = (x, s, R, n, ang, spr, l0, l1, w0, w1, v0, v1) => { x.lineCap = "round"; for (let i = 0; i < n; i++) { const a = R() * s, b = R() * s, q = ang + (R() - 0.5) * spr, l = lerp(l0, l1, R()), v = lerp(v0, v1, R()); x.strokeStyle = gr(v, 0.85); x.lineWidth = lerp(w0, w1, R()); const k = (R() - 0.5) * l * 0.35; wr(s, a, b, l + 2, (a, b) => { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + cos(q) * l * 0.5 - sin(q) * k, b + sin(q) * l * 0.5 + cos(q) * k, a + cos(q) * l, b + sin(q) * l); x.stroke(); }); } };
const PAINT = [
  /* koža */ (x, s, R) => { bg(x, s, 150); dots(x, s, R, 1500, 2, 6, 120, 190, 0.25); for (let i = 0; i < 900; i++) { const a = R() * s, b = R() * s, q = R() * TAU, l = 5 + R() * 14; x.strokeStyle = gr(70, 0.28); x.lineWidth = 1; wr(s, a, b, 20, (a, b) => { x.beginPath(); x.moveTo(a, b); x.lineTo(a + cos(q) * l, b + sin(q) * l); x.stroke(); }); } dots(x, s, R, 700, 1, 1.8, 30, 70, 0.5); },
  /* džins: poševna vez, debele osnovne niti */ (x, s, R) => { bg(x, s, 40); const n = 26, w = s / n, m = 26, h = s / m; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const k = ((i + j) % 3 + 3) % 3; const v = k === 0 ? 80 : 190 + R() * 45, cx = (i + 0.5) * w + (R() - 0.5) * 1.5, cy = (j + 0.5) * h; x.fillStyle = gr(v); wr(s, cx, cy, h * 1.5, (cx, cy) => { x.beginPath(); if (k === 0) x.ellipse(cx, cy, w * 0.62, h * 0.36, 0, 0, TAU); else x.ellipse(cx, cy + (k === 1 ? h * 0.5 : -h * 0.5), w * 0.43, h * 0.98, 0, 0, TAU); x.fill(); x.fillStyle = gr(255, 0.18); x.beginPath(); x.ellipse(cx - w * 0.08, cy, w * 0.14, h * 0.7, 0, 0, TAU); x.fill(); x.fillStyle = gr(v); }); } hairs(x, s, R, 700, PI / 2, 1.2, 5, 14, 0.6, 1.1, 90, 250); },
  /* usnje: celice z razpokami */ (x, s, R) => { bg(x, s, 60); const n = 26, w = s / n, P = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) P.push([(i + 0.5 + (R() - 0.5) * 0.85) * w, (j + 0.5 + (R() - 0.5) * 0.85) * w, 150 + R() * 70]); for (const [a, b, v] of P) { const rx = w * (0.4 + R() * 0.17), ry = w * (0.36 + R() * 0.15), q = R() * 3; wr(s, a, b, w, (a, b) => { const g = x.createRadialGradient(a, b, 0, a, b, w * 0.62); g.addColorStop(0, gr(v + 25)); g.addColorStop(0.6, gr(v)); g.addColorStop(1, gr(75)); x.fillStyle = g; x.beginPath(); x.ellipse(a, b, rx * 1.2, ry * 1.2, q, 0, TAU); x.fill(); }); } dots(x, s, R, 1500, 1, 2, 60, 110, 0.4); },
  /* pletenina: stolpci zank V */ (x, s, R) => { bg(x, s, 25); const n = 10, w = s / n, m = 14, h = s / m; for (let j = -1; j <= m; j++) for (let i = 0; i < n; i++) for (const k of [-1, 1]) { const cx = (i + 0.5) * w + k * w * 0.24, cy = (j + 0.5) * h; x.save(); x.translate(cx, cy); x.rotate(k * -0.42); const g = x.createLinearGradient(-w * 0.2, 0, w * 0.2, 0); g.addColorStop(0, gr(70)); g.addColorStop(0.5, gr(225)); g.addColorStop(1, gr(70)); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, w * 0.225, h * 0.72, 0, 0, TAU); x.fill(); x.strokeStyle = gr(110, 0.6); x.lineWidth = 1; for (const o of [-0.09, 0.02, 0.12]) { x.beginPath(); x.moveTo(w * o - 2, -h * 0.55); x.lineTo(w * o + 3, h * 0.55); x.stroke(); } x.restore(); } hairs(x, s, R, 900, 0, 7, 8, 26, 0.6, 1.1, 120, 255); },
  /* platno: navadna vez */ (x, s, R) => { bg(x, s, 30); const n = 24, w = s / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = (i + j) % 2, cx = (i + 0.5) * w, cy = (j + 0.5) * w, v = 165 + R() * 60, g = o ? x.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0) : x.createLinearGradient(0, cy - w / 2, 0, cy + w / 2); g.addColorStop(0, gr(v * 0.4)); g.addColorStop(0.5, gr(v)); g.addColorStop(1, gr(v * 0.4)); x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, w * (o ? 0.44 : 0.62), w * (o ? 0.62 : 0.44), 0, 0, TAU); x.fill(); } hairs(x, s, R, 500, 0, 7, 5, 14, 0.6, 1, 90, 250); },
  /* guma in plastika: drobna zrnatost in praske */ (x, s, R) => { bg(x, s, 140); dots(x, s, R, 6500, 0.8, 1.9, 105, 180, 0.4); for (let i = 0; i < 60; i++) { const a = R() * s, b = R() * s, q = R() * TAU, l = 20 + R() * 80; x.strokeStyle = gr(R() < 0.5 ? 90 : 185, 0.35); x.lineWidth = 0.8 + R(); wr(s, a, b, 100, (a, b) => { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + cos(q) * l * 0.5 + 6, b + sin(q) * l * 0.5, a + cos(q) * l, b + sin(q) * l); x.stroke(); }); } },
  /* klobučevina */ (x, s, R) => { bg(x, s, 90); hairs(x, s, R, 5200, 0, 7, 14, 46, 1, 2.6, 40, 235); },
  /* lasje: vzporedni prameni navzdol */ (x, s, R) => { bg(x, s, 70); for (let i = 0; i < 90; i++) { const a = R() * s, v = 60 + R() * 130, w = 4 + R() * 12; x.strokeStyle = gr(v, 0.4); x.lineWidth = w; wr(s, a, s / 2, 30, (a) => { x.beginPath(); for (let j = -4; j <= 36; j++) { const y = j * s / 32; x.lineTo(a + 7 * sin(j / 32 * TAU + i), y); } x.stroke(); }); } hairs(x, s, R, 5200, PI / 2, 0.22, 60, 130, 1, 2.2, 30, 245); },
  /* les: letnice po v */ (x, s, R) => { bg(x, s, 150); for (let i = 0; i < 46; i++) { const a = i / 46 * s + R() * 6, v = 90 + R() * 110, k = 4 + R() * 7; x.strokeStyle = gr(v, 0.5); x.lineWidth = 2 + R() * 7; wr(s, a, s / 2, 26, (a) => { x.beginPath(); for (let j = -2; j <= 34; j++) x.lineTo(a + k * sin(j / 32 * TAU + i * 0.35), j * s / 32); x.stroke(); }); } hairs(x, s, R, 1500, PI / 2, 0.1, 12, 50, 0.8, 1.6, 40, 110); },
  /* brušena kovina */ (x, s, R) => { bg(x, s, 150); hairs(x, s, R, 2600, 0, 0.06, 40, 160, 0.6, 1.4, 100, 200); },
  /* drobtina: mehurčkasta sredica */ (x, s, R) => { bg(x, s, 185); dots(x, s, R, 1200, 3, 9, 170, 235, 0.45); for (let i = 0; i < 520; i++) { const a = R() * s, b = R() * s, r = 3 + R() ** 2.5 * 20; wr(s, a, b, r + 2, (a, b) => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, gr(20, 0.95)); g.addColorStop(0.75, gr(70, 0.8)); g.addColorStop(1, gr(215, 0)); x.fillStyle = g; x.beginPath(); x.ellipse(a, b, r, r * (0.6 + R() * 0.4), R() * 3, 0, TAU); x.fill(); }); } },
  /* hitin: drobne prečne brazde in jamice */ (x, s, R) => { bg(x, s, 160); for (let j = 0; j < 40; j++) { const b = (j + 0.5) / 40 * s; x.strokeStyle = gr(110 + R() * 40, 0.55); x.lineWidth = 2 + R() * 2; x.beginPath(); for (let i = 0; i <= 32; i++) x.lineTo(i * s / 32, b + 3 * sin(i / 32 * TAU * 2 + j * 0.7)); x.stroke(); } dots(x, s, R, 420, 2, 4.5, 70, 120, 0.6); dots(x, s, R, 1200, 1, 3, 150, 210, 0.3); },
  /* papir in karton */ (x, s, R) => { bg(x, s, 150); hairs(x, s, R, 3200, 0, 7, 8, 34, 0.7, 1.8, 110, 200); dots(x, s, R, 700, 1, 3, 100, 190, 0.35); },
  /* gladko */ (x, s, R) => { bg(x, s, 150); dots(x, s, R, 260, 8, 30, 145, 156, 0.3); },
];
let arr = null;
function layers() {
  if (arr) return arr; const D = new Uint8Array(N * N * 4 * PAINT.length), c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true }); c.width = c.height = N; const h = new Float32Array(N * N), REL = [2.2, 2.4, 2, 1.7, 2, 2.6, 2, 2, 2, 2.4, 2.2, 2.2, 1.8, 2];
  PAINT.forEach((p, l) => { x.setTransform(N / 512, 0, 0, N / 512, 0, 0); x.globalAlpha = 1; p(x, 512, rng(31 + l * 7)); x.setTransform(1, 0, 0, 1, 0, 0); const d = x.getImageData(0, 0, N, N).data, o = l * N * N * 4, k = REL[l] * 127 * N / 512; let m = 0; for (let i = 0; i < N * N; i++) m += h[i] = d[i * 4] / 255; m = 0.5 - m / (N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = o + (j * N + i) * 4; D[q] = clamp(128 + (h[j * N + (i + 1) % N] - h[j * N + (i + N - 1) % N]) * k, 0, 255); D[q + 1] = clamp(128 + (h[((j + 1) % N) * N + i] - h[((j + N - 1) % N) * N + i]) * k, 0, 255); D[q + 2] = clamp((h[j * N + i] + m) * 255, 0, 255); D[q + 3] = 255; } });
  arr = new THREE.DataArrayTexture(D, N, N, PAINT.length); arr.wrapS = arr.wrapT = THREE.RepeatWrapping; arr.generateMipmaps = true; arr.minFilter = THREE.LinearMipmapLinearFilter; arr.magFilter = THREE.LinearFilter; arr.anisotropy = 8; arr.needsUpdate = true; return arr;
}
/* SNOV. mt = (rob vzorca, sijaj, moč podrobnosti, plast). scale = merilo modela (enot na meter kiparja).
   o: rel relief, d globina barve, rim mehak obris, sss presevanje (hitin), rough, env, hue: skupna barva (uniform) */
const snovi = new Map();
export function snov(key, o = {}) {
  let m = snovi.get(key); if (m) return m; const sc = o.scale || 1;
  const U = { uP: { value: o.pat || 1 }, uF: { value: layers() }, uS: { value: SIZE.map((v) => sc / v * (o.fine || 1)) }, uK: { value: new THREE.Vector4(o.d ?? 0.75, o.rel ?? 1.1, o.rim ?? 0.35, o.sss || 0) }, uR: { value: new THREE.Vector2(o.rough ?? 0.88, o.em || 0) } };
  m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, envMapIntensity: o.env ?? 0.8, side: o.side || THREE.FrontSide }); if (o.mat) Object.assign(m, o.mat);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = "attribute vec3 cb; attribute vec4 mt; varying vec3 vCb, vRp, vRn; varying vec4 vMt;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vCb = cb; vMt = mt; vRp = position; vRn = normal;");
    s.fragmentShader = `uniform highp sampler2DArray uF; uniform float uS[${PAINT.length}]; uniform vec4 uK; uniform vec2 uR; uniform float uP; varying vec3 vCb, vRp, vRn; varying vec4 vMt;
` + s.fragmentShader.replace("#include <color_fragment>", `
      vec3 fw = pow(abs(vRn)+1e-4, vec3(5.)); fw /= fw.x+fw.y+fw.z; int fl = int(clamp(vMt.w+.5, 0., ${PAINT.length - 1}.)); float fz = float(fl); vec3 fp = vRp*uS[fl]; float pid = floor((vMt.w-fz)/.06+.5);
      vec4 fA = texture(uF, vec3(fp.zy, fz)), fT = texture(uF, vec3(fp.xz, fz)), fF = texture(uF, vec3(fp.xy, fz)); float fS = clamp(vMt.z, 0., 2.);
      vec2 gA = fA.rg-.5, gT = fT.rg-.5, gF = fF.rg-.5; float fh = (fw.x*fA.b+fw.y*fT.b+fw.z*fF.b-.5)*fS; vec3 fg = (fw.x*vec3(0.,gA.y,gA.x)+fw.y*vec3(gT.x,0.,gT.y)+fw.z*vec3(gF.x,gF.y,0.))*fS;
      float pe = max(fwidth(vMt.x)*.7, 1e-5), pm = smoothstep(-pe, pe, vMt.x); vec3 bc = mix(vColor, vCb, pm);
      if(pid > .5) { float ph = pid < 1.5 ? 11.5 : pid < 2.5 ? 5.4 : pid < 3.5 ? 5. : 7.5; vec3 pp = vRp*uP*ph; vec2 a = vec2(abs(vRn.x) > abs(vRn.z) ? pp.z : pp.x, pp.y); if(pid > 2.5 && pid < 3.5) { a = abs(vRn.y) > .62 ? pp.xz*4.6 : vec2(a.x, a.y)*4.6; }
        vec2 aw = max(fwidth(a), vec2(1e-4)); vec2 q = fract(a);
        if(pid > 1.5 && pid < 2.5) { vec2 r = abs(fract(a*vec2(2., 1.55))-.5); float d = r.x+r.y-.5, w = max(aw.x, aw.y)*1.6; float cell = smoothstep(-w, w, d); vec2 l = abs(fract(vec2(a.x*2.+a.y*1.55, a.x*2.-a.y*1.55)+.0)-.5); bc = mix(bc, vCb, cell*.55); float ln = 1.-smoothstep(.02, .02+w, min(l.x, l.y)); bc = mix(bc, vec3(.9, .62, .3), ln*.8); }
        else { vec2 bd = smoothstep(vec2(0.), aw, q)*(1.-smoothstep(vec2(.5)-aw, vec2(.5), q)); vec2 l = 1.-smoothstep(vec2(.016), vec2(.016)+aw, abs(q-.75)); bc = mix(bc, vCb, (bd.x+bd.y)*.46); bc = mix(bc, vec3(.92, .74, .42), max(l.x, l.y)*.8); } }
      diffuseColor.rgb *= bc*max(1.+fh*uK.x*2., .08); float gls = clamp(vMt.y, 0., 1.);`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(uR.x, .1, gls)*clamp(1.-fh*.25*gls, .5, 1.5);")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = fl == 9 ? .55 : 0.;")
      .replace("#include <normal_fragment_maps>", `{ vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition), px = dFdx(vRp), py = dFdy(vRp); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1)*faceDirection, sc = length(vec2(length(sx),length(sy)))/max(length(vec2(length(px),length(py))), 1e-9); vec2 dh = vec2(dot(fg,px), dot(fg,py))*uK.y*sc;
        vec3 q = abs(dt)*normal+sign(dt)*(dh.x*r1+dh.y*r2); float ql = length(q); if(ql > 1e-12) normal = q/ql; }`)
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
      { float rm = 1.-clamp(dot(normalize(vNormal)*faceDirection, normalize(vViewPosition)),0.,1.); float r3 = rm*rm*rm; reflectedLight.directDiffuse *= 1.+r3*uK.z; reflectedLight.indirectDiffuse *= 1.+r3*uK.z*1.3;
        totalEmissiveRadiance += diffuseColor.rgb*(max(vMt.y-1.,0.)*1.6+uR.y+(fl == 11 ? uK.w : 0.)*(.2+rm*rm)*min(length(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)*.5, .6)); }`);
  };
  m.customProgramCacheKey = () => "bolhasnov"; snovi.set(key, m); return m;
}

/* ===========================================================
   KIPARSKI DODATKI
   =========================================================== */
export const at = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), V3(sx, sy, sz));
export const on = (p, n, up = V3(0, 1, 0), s = 1) => { const z = n.clone().normalize(), x = V3().crossVectors(up, z); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize(); const y = V3().crossVectors(z, x), m = new THREE.Matrix4().makeBasis(x, y, z); if (s !== 1) m.scale(V3(s, s, s)); return m.setPosition(p); };   // z kaže iz ploskve
/* zaobljen kvader v polju razdalj */
export function rbx(S, ch, P, R, r, k = 0.01, o = {}) {
  const [px, py, pz] = P, rt = o.rot || [0, 0, 0], [rx, ry, rz] = R.map((v) => max(v - r, 1e-4));
  S._pr(ch, o, px, k, (s) => { const e = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rt[0], rt[1] * s, rt[2] * s, "YXZ")).elements, X = px * s; return (x, y, z) => { x -= X; y -= py; z -= pz; const a = abs(x * e[0] + y * e[1] + z * e[2]) - rx, b = abs(x * e[4] + y * e[5] + z * e[6]) - ry, c = abs(x * e[8] + y * e[9] + z * e[10]) - rz; return hypot(max(a, 0), max(b, 0), max(c, 0)) + min(max(a, b, c), 0) - r; }; }); return S;
}
/* poljubna funkcija razdalje; sub = odvzem */
export const cut = (S, ch, g, k, f, sub = true) => { S.P.push({ c: S.ci[ch], k, g, sg: S.sig, sub, f }); return S; };
/* zaobljen kvader kot mreža (ostra geometrija, za predmete) */
export function rbox(w, h, d, r, n = 3) {
  const g = new THREE.BoxGeometry(1, 1, 1, n * 2 + 1, n * 2 + 1, n * 2 + 1), P = g.attributes.position, N = g.attributes.normal, hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r, m = n * 2 + 1, q = V3(), f = (v) => { const i = Math.round((v + 0.5) * m); return i <= n ? [-1, i / n] : [1, (m - i) / n]; };
  for (let i = 0; i < P.count; i++) { const a = [f(P.getX(i)), f(P.getY(i)), f(P.getZ(i))], nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), t = (k, on) => (on ? 1 : Math.tan((1 - a[k][1]) * PI / 4)); q.set(a[0][0] * t(0, abs(nx) > 0.5), a[1][0] * t(1, abs(ny) > 0.5), a[2][0] * t(2, abs(nz) > 0.5)); q.normalize(); P.setXYZ(i, a[0][0] * hx + q.x * r, a[1][0] * hy + q.y * r, a[2][0] * hz + q.z * r); N.setXYZ(i, q.x, q.y, q.z); }
  return g;
}
/* list z debelino: fn(u, v) → točka, u −1..1, v 0..1 */
export function sheet(S, bone, fn, nu, nv, th, col, o = {}) {
  if (AN.LOW) { nu = Math.ceil(nu / 2); nv = Math.ceil(nv / 2); } const W = typeof bone === "function" ? bone : Array.isArray(bone) ? () => bone : ((w) => () => w)(one(S, bone)), P = [], b0 = S.o.p.length / 3, w = nu + 1, e = 1e-3, I = S.o.i;
  for (const s of [1, -1]) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, v = j / nv, p = fn(u, v), du = fn(min(u + e, 1), v).sub(fn(max(u - e, -1), v)), dv = fn(u, min(v + e, 1)).sub(fn(u, max(v - e, 0))), n = du.cross(dv); if (n.lengthSq() < 1e-18) n.copy(P.length ? P[P.length - 1] : V3(0, 1, 0)); n.normalize(); P.push(n.clone()); const ed = o.round === 0 ? 1 : sqrt(max(0, 1 - max(abs(u) ** 8, abs(v * 2 - 1) ** 10))), q = p.addScaledVector(n, s * th * max(ed, 0.02)), c0 = typeof col === "function" ? col(u, v, s) : col, c = typeof c0 === "string" ? C(c0) : c0; S._v(q.x, q.y, q.z, n.x * s, n.y * s, n.z * s, c, c, -1, o.gl || 0, o.fu ?? 0.6, o.lg || 0, W(u, v)); }
  const m = w * (nv + 1), quad = (a, b, c, d) => I.push(a, b, c, a, c, d); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b0 + j * w + i; quad(a, a + 1, a + w + 1, a + w); quad(a + m, a + m + w, a + m + w + 1, a + m + 1); }
  const rim = []; for (let i = 0; i < nu; i++) rim.push(i); for (let j = 0; j < nv; j++) rim.push(j * w + nu); for (let i = nu; i > 0; i--) rim.push(nv * w + i); for (let j = nv; j > 0; j--) rim.push(j * w); rim.forEach((a, i) => { const b = rim[(i + 1) % rim.length]; quad(b0 + a, b0 + a + m, b0 + b + m, b0 + b); }); return S;
}
/* vrtenina iz profila [[r, y] …]; ostri = true podvoji točke, da ostanejo robovi ostri */
export function lathe(S, bone, M4, prof, col, o = {}) {
  const seg = AN.LOW ? max(10, (o.seg || 32) >> 1) : LITE ? 20 : o.seg || 32, g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(max(r, 1e-5), y)), seg), ph = prof.length;
  if (o.wob) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), q = o.wob(atan2(x, -z), hypot(x, z), y, i % ph); P.setXYZ(i, x * (q[0] ?? 1), y + (q[1] || 0), z * (q[0] ?? 1)); } g.computeVertexNormals(); const N = g.attributes.normal; for (let j = 0; j < ph; j++) { const b = seg * ph + j, n = V3(N.getX(j) + N.getX(b), N.getY(j) + N.getY(b), N.getZ(j) + N.getZ(b)).normalize(); N.setXYZ(j, n.x, n.y, n.z); N.setXYZ(b, n.x, n.y, n.z); } }
  S.add(g, M4, bone, typeof col === "function" ? (p, i) => col(p, (i % ph) / (ph - 1), i % ph) : col, { gl: o.gl, fu: o.fu ?? 0.5, lg: o.lg }); return S;
}
/* ploščat trak: pts točke, nr normale (seznam ali funkcija), w širina, th debelina */
export function band(S, pts, nr, w, th, col, bone, o = {}) {
  const cv = new THREE.CatmullRomCurve3(pts, !!o.closed), n = AN.LOW ? Math.ceil((o.n || pts.length * 3) * 0.6) : o.n || pts.length * 3, b0 = S.o.p.length / 3, T1 = V3(), N = V3(), B = V3(), q = V3(), m = V3(), K = [[-1, 0.2], [-0.86, 1], [0.86, 1], [1, 0.2], [1, -1], [-1, -1]], KN = [[-1, 0.3], [-0.25, 1], [0.25, 1], [1, 0.3], [0.6, -0.8], [-0.6, -0.8]], W = typeof bone === "function" ? bone : Array.isArray(bone) ? () => bone : ((w) => () => w)(one(S, bone));
  for (let i = 0; i <= n; i++) { const t = i / n, p = cv.getPoint(t); cv.getTangent(t, T1); if (typeof nr === "function") N.copy(nr(p, t)); else { const f = t * (nr.length - (o.closed ? 0 : 1)), j = floor(f); N.copy(nr[j % nr.length]).lerp(nr[min(j + 1, o.closed ? 1e9 : nr.length - 1) % nr.length], f - j); } N.addScaledVector(T1, -N.dot(T1)).normalize(); B.crossVectors(T1, N).normalize(); const ww = typeof w === "function" ? w(t) : w, c0 = typeof col === "function" ? col(t) : col, c = typeof c0 === "string" ? C(c0) : c0, wt = W(p);
    for (let k = 0; k < 6; k++) { q.copy(p).addScaledVector(B, K[k][0] * ww).addScaledVector(N, K[k][1] * th); m.copy(B).multiplyScalar(KN[k][0]).addScaledVector(N, KN[k][1]).normalize(); S._v(q.x, q.y, q.z, m.x, m.y, m.z, c, c, -1, o.gl || 0, o.fu ?? 0.6, o.lg || 0, wt); } }
  const I = S.o.i; for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) { const a = b0 + i * 6 + k, b = b0 + i * 6 + (k + 1) % 6; I.push(a, b, a + 6, b, b + 6, a + 6); } if (!o.closed) for (let k = 1; k < 5; k++) { I.push(b0, b0 + k + 1, b0 + k); const e = b0 + n * 6; I.push(e, e + k, e + k + 1); } return S;
}
/* šivi: kratke niti po krivulji pts (seznam točk na ploskvi), nr(p) = normala, l dolžina, r debelina */
export function stitch(S, pts, nr, l, r, col, bone, o = {}) {
  if (AN.LOW) return S; const cv = new THREE.CatmullRomCurve3(pts, !!o.closed), len = cv.getLength(), n = max(1, Math.round(len / (l * 1.5))), W = typeof bone === "function" ? bone : null; for (let i = 0; i < n; i++) { const a = cv.getPointAt((i + 0.15) / n), b = cv.getPointAt((i + 0.8) / n), na = nr(a), m = a.clone().lerp(b, 0.5).addScaledVector(na, r * 0.7); a.addScaledVector(na, -r * 0.3); b.addScaledVector(na, -r * 0.3); S.tube([a, m, b], (t) => r * (0.75 + 0.35 * sin(t * PI)), col, W ? W(m) : bone, { n: 3, seg: 5, gl: 0.15, fu: 0.3, lg: L.plain, up: na }); } return S;
}
export const ball = (S, bone, p, r, col, o = {}) => S.add(new THREE.SphereGeometry(1, AN.LOW ? 8 : o.seg || 14, AN.LOW ? 6 : (o.seg || 14) * 0.7 | 0), at(p[0], p[1], p[2], ...(o.rot || [0, 0, 0]), ...(Array.isArray(r) ? r : [r, r, r])), bone, col, o);
/* negibna mreža iz kiparja (brez kosti) */
export function solid(S, mat, o = {}) { const g = S.geometry(); g.deleteAttribute("skinWeight"); g.deleteAttribute("skinIndex"); const m = new THREE.Mesh(g, mat); m.castShadow = o.cast !== false; m.receiveShadow = true; return m; }
export const clay = (bones = { root: [null, 0, 0, 0] }) => { const S = new Skin(bones); S.chain("root", [["root"]], [0, 1, 0]); S.paint = (o) => { put(o.a, "#ffffff"); }; return S; };
/* predloga z našo snovjo */
export function tpl(key, mk, mat, q) { const t = template(key, () => { const lo = AN.LOW; if (lo && q) Skin.prototype.q = q; try { return mk(lo); } finally { delete Skin.prototype.q; } }, {}); t.mat = mat; return t; }
const statics = new Map();
/* negibni predmeti: geometrija se naredi enkrat, kopije si jo delijo */
export function prop(key, mk, mat) { let e = statics.get(key); if (!e) { const S = mk(); e = solid(S, mat); e.userData.shared = true; statics.set(key, e); } const m = new THREE.Mesh(e.geometry, e.material); m.castShadow = m.receiveShadow = true; m.userData.shared = true; return m; }

/* ===========================================================
   KOŽUH IZ PLASTI: ista mreža v n plasteh, konice dlak se tanjšajo
   =========================================================== */
let strandTex = null;
function strands() {
  if (strandTex) return strandTex; const s = 512, R = rng(77), A = new Float32Array(s * s), B = new Float32Array(s * s).fill(0.5), n = 46, w = s / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (let e = 0; e < 2; e++) { const cx = (i + R()) * w, cy = (j + R()) * w, r = w * (0.62 + R() * 0.3), h = 0.45 + 0.55 * sqrt(R()), id = R(); for (let y = floor(cy - r); y <= cy + r; y++) for (let x = floor(cx - r); x <= cx + r; x++) { const d = hypot(x - cx, y - cy) / r; if (d >= 1) continue; const v = h * (1 - d ** 1.6), q = ((y + s) % s) * s + (x + s) % s; if (v > A[q]) { A[q] = v; B[q] = id; } } }
  const D = new Uint8Array(s * s * 4); for (let i = 0; i < s * s; i++) { D[i * 4] = A[i] * 255; D[i * 4 + 1] = B[i] * 255; D[i * 4 + 2] = 0; D[i * 4 + 3] = 255; }
  const t = strandTex = new THREE.DataTexture(D, s, s); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
/* fur(t, fl, o): predlogi živali doda plasti. fl(p, n, mt, barva) → dolžina dlake v metrih kiparja (0 = brez) in smer česanja d */
export function furLayers(t, fl, o = {}) {
  const src = o.src || t.geoL, g = new THREE.InstancedBufferGeometry(), P = src.attributes.position, Nr = src.attributes.normal, M = src.attributes.mt, Cc = src.attributes.color, F = new Float32Array(P.count * 4), p = V3(), n = V3(), d = V3();
  for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); n.fromBufferAttribute(Nr, i); d.set(0, -0.35, 1); const l = M.getY(i) > 0.3 || M.getZ(i) < 0.2 ? 0 : fl(p, n, d, M.getW(i), [Cc.getX(i), Cc.getY(i), Cc.getZ(i)]); d.addScaledVector(n, -d.dot(n)); if (d.lengthSq() > 1e-6) d.normalize(); F.set([d.x, d.y, d.z, l], i * 4); }
  const I = src.index.array, J = []; for (let i = 0; i < I.length; i += 3) if (F[I[i] * 4 + 3] + F[I[i + 1] * 4 + 3] + F[I[i + 2] * 4 + 3] > 1e-5) J.push(I[i], I[i + 1], I[i + 2]);
  const map = new Int32Array(P.count).fill(-1), keep = []; for (let i = 0; i < J.length; i++) { const v = J[i]; if (map[v] < 0) { map[v] = keep.length; keep.push(v); } J[i] = map[v]; }
  for (const k of ["position", "normal", "color", "cb", "mt", "skinIndex", "skinWeight"]) { const a = src.attributes[k], z = a.itemSize, A = new a.array.constructor(keep.length * z); keep.forEach((v, i) => { for (let c = 0; c < z; c++) A[i * z + c] = a.array[v * z + c]; }); g.setAttribute(k, new THREE.BufferAttribute(A, z)); }
  { const A = new Float32Array(keep.length * 4); keep.forEach((v, i) => A.set(F.subarray(v * 4, v * 4 + 4), i * 4)); g.setAttribute("fr", new THREE.BufferAttribute(A, 4)); } g.setIndex(J);
  const NL = LITE ? 8 : o.n || 18; g.setAttribute("sh", new THREE.InstancedBufferAttribute(new Float32Array(NL).map((_, i) => i), 1)); g.instanceCount = NL;
  const U = { uH: { value: strands() }, uN: { value: NL }, uD: { value: o.dens || 6 }, uL: { value: o.lay ?? 0.9 }, uW: furWind, uT: { value: new THREE.Color(o.tip || "#ffffff").convertSRGBToLinear() }, uQ: { value: o.tipk ?? 0.18 }, uHr: { value: o.hair && !LITE ? 1 : 0 } };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.55, color: "#d6d6d6" });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
    s.vertexShader = "attribute vec4 fr, mt; attribute vec3 cb; attribute float sh; uniform float uN, uL, uW; varying vec3 vCb, vRp, vRn; varying vec4 vF;\n" + s.vertexShader.replace("#include <begin_vertex>", `float sk = 1.-sh/uN; vec3 transformed = position + (normal*(sk*(1.-.42*uL*sk)) + fr.xyz*sk*sk*uL + vec3(sin(uW*1.7+position.z*9.+position.y*7.), 0., cos(uW*1.3+position.x*8.))*.07*sk*sk)*fr.w;
      vCb = cb; vRp = position; vRn = normal; vF = vec4(sk, fr.w, mt.x, mt.z);`);
    s.fragmentShader = "uniform sampler2D uH; uniform float uD, uQ, uHr; uniform vec3 uT; varying vec3 vCb, vRp, vRn; varying vec4 vF;\n" + s.fragmentShader.replace("#include <color_fragment>", `if(vF.y < 1e-5) discard; vec3 fw = pow(abs(vRn)+1e-4, vec3(9.)); fw /= fw.x+fw.y+fw.z; vec3 fp = vRp*uD; vec2 st = fw.x*texture2D(uH, fp.zy).rg+fw.y*texture2D(uH, fp.xz+.37).rg+fw.z*texture2D(uH, fp.xy+.71).rg;
      float k = vF.x; if(uHr > .5 && k > mix(.2, 1.05, smoothstep(22., 50., length(vViewPosition)))) discard; if(st.x < k*.93) discard; float pe = max(fwidth(vF.z)*.7, .002), pm = smoothstep(-pe, pe, vF.z+(st.y-.5)*.012); vec3 fc = mix(vColor, vCb, pm); fc = mix(fc, uT, uQ*k*k*st.y);
      diffuseColor.rgb *= fc*(.46+.86*k)*(.86+.34*st.y);`); };
  m.customProgramCacheKey = () => "bolhakozuh"; t.fur = { geo: g, mat: m, U, NL, far: o.far || 260, hair: o.hair && !LITE ? trueHair(g, o) : null }; return t;
}
/* PRAVE DLAKE za pogled od blizu: vsaka dlaka je upognjen trak, vpet v isto okostje. Vidne so le do ~50 enot od kamere, dlje so plasti.
   o.hair = dlak na kvadratno enoto sveta, o.sc = merilo živali, o.hw = debelina dlake v enotah */
export const furPress = [new THREE.Vector4(0, -1e5, 0, 1), new THREE.Vector4(0, -1e5, 0, 1)];   // xyz = kje v kožuhu sedi bolha (svet), w = polmer: dlake se tam razmaknejo
function trueHair(g, o) {
  const A = g.attributes, I = g.index.array, P = A.position, N = A.normal, F = A.fr, col = A.color, cb = A.cb, mt = A.mt, si = A.skinIndex, sw = A.skinWeight, R = rng(41), a = V3(), b = V3(), c = V3(), n = V3(), O = { p: [], n: [], f: [], c: [], i: [], w: [], r: [] }, k2 = o.sc * o.sc * o.hair; let acc = 0;
  for (let t = 0; t < I.length; t += 3) { const v = [I[t], I[t + 1], I[t + 2]]; a.fromBufferAttribute(P, v[0]); b.fromBufferAttribute(P, v[1]); c.fromBufferAttribute(P, v[2]); acc += n.crossVectors(b.clone().sub(a), c.clone().sub(a)).length() * 0.5 * k2 * (0.3 + 0.7 * smooth(-0.35, 0.25, N.getY(v[0]))) * (0.35 + 0.65 * smooth(0.3, 0.45, a.y)); while (acc >= 1) { acc--; let x = R(), y = R(); if (x + y > 1) { x = 1 - x; y = 1 - y; } const w = [1 - x - y, x, y], g3 = (T, j) => w[0] * T.getComponent(v[0], j) + w[1] * T.getComponent(v[1], j) + w[2] * T.getComponent(v[2], j), L = g3(F, 3); if (L * o.sc < 0.35) continue;
    for (let j = 0; j < 3; j++) { O.p.push(g3(P, j)); O.n.push(g3(N, j)); O.f.push(g3(F, j)); } O.f.push(L * (0.7 + 0.5 * R())); const C0 = g3(mt, 0) > 0 ? cb : col; for (let j = 0; j < 3; j++) O.c.push(g3(C0, j)); const m = w.indexOf(max(...w)); for (let j = 0; j < 4; j++) { O.i.push(si.getComponent(v[m], j)); O.w.push(sw.getComponent(v[m], j)); } O.r.push(R() * TAU, R(), R(), R()); } }
  const G = new THREE.InstancedBufferGeometry(), SG = 3, B = [], J = []; for (let i = 0; i < SG; i++) B.push(-1, i / SG, 0, 1, i / SG, 0); B.push(0, 1, 0); for (let i = 0; i < SG - 1; i++) { const q = i * 2; J.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } J.push(SG * 2 - 2, SG * 2 - 1, SG * 2); const cnt = O.p.length / 3;
  /* premešan vrstni red, da se jih lahko od daleč nariše manj */ const ord = [...Array(cnt).keys()]; for (let i = cnt - 1; i > 0; i--) { const j = floor(R() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; } const put4 = (nm, src, z, T = Float32Array) => { const D = new T(cnt * z); ord.forEach((q, i) => { for (let j = 0; j < z; j++) D[i * z + j] = src[q * z + j]; }); G.setAttribute(nm, new THREE.InstancedBufferAttribute(D, z)); };
  G.setAttribute("position", new THREE.Float32BufferAttribute(B, 3)); G.setIndex(J); put4("iP", O.p, 3); put4("normal", O.n, 3); put4("fr", O.f, 4); put4("color", O.c, 3); put4("skinIndex", O.i, 4, Uint16Array); put4("skinWeight", O.w, 4); put4("iR", O.r, 4); G.instanceCount = cnt;
  const U = { uHw: { value: (o.hw || 0.17) / o.sc }, uL: { value: o.lay ?? 0.9 }, uW: furWind, uPr: { value: furPress } }, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.55, color: "#d6d6d6", side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
    s.vertexShader = "attribute vec3 iP; attribute vec4 fr, iR; uniform float uHw, uL, uW; uniform vec4 uPr[2]; varying vec3 vH;\n" + s.vertexShader.replace("#include <beginnormal_vertex>", "vec3 hd = normalize(fr.xyz+vec3(1e-4)), hs = normalize(cross(normal, hd)); hd = normalize(hd+hs*(iR.y-.5)*.9); hs = normalize(cross(normal, hd)); vec3 hw = hs*cos(iR.x)+hd*sin(iR.x)*.45; vec3 objectNormal = normalize(normal*.8+hw*position.x*.55+hd*.25);")
      .replace("#include <begin_vertex>", `float ht = position.y; vec4 r0 = bindMatrixInverse*((boneMatX*skinWeight.x+boneMatY*skinWeight.y+boneMatZ*skinWeight.z+boneMatW*skinWeight.w)*(bindMatrix*vec4(iP, 1.)));
      float hv = 1.-smoothstep(26., 50., length((modelViewMatrix*r0).xyz)+iR.z*8.); vec3 hwp = (modelMatrix*r0).xyz; float pr = 0.; vec3 pd = vec3(0.); for(int i=0;i<2;i++){ vec3 e = hwp-uPr[i].xyz; float q = 1.-smoothstep(uPr[i].w*.5, uPr[i].w*1.5, length(e)); pr = max(pr, q); }
      float hl = fr.w*hv*(1.-.72*pr), lay = uL*(.8+.5*iR.w)+pr*.8; vec3 transformed = iP - normal*fr.w*.05 + normal*hl*ht*(1.-.42*lay*ht) + hd*hl*ht*ht*lay + hw*position.x*uHw*(.75+.5*iR.y)*hv*(1.-ht*ht*.85) + vec3(sin(uW*1.7+iP.z*9.+iP.y*7.), 0., cos(uW*1.3+iP.x*8.))*.07*ht*ht*hl; vH = vec3(position.x, ht, iR.w);`);
    s.fragmentShader = "varying vec3 vH;\n" + s.fragmentShader.replace("#include <color_fragment>", "diffuseColor.rgb *= vColor*(.34+.95*pow(vH.y, .6))*(.78+.4*vH.z)*(1.-.35*vH.x*vH.x); diffuseColor.rgb += .03*vH.y;").replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;"); };
  m.customProgramCacheKey = () => "bolhadlake"; return { geo: G, mat: m, n: cnt };
}
export const furWind = { value: 0 };
const _fv = V3(), _fw = V3();
/* plasti na žival; daleč jih je manj */
export function addFur(g) {
  const u = g.userData, f = u.T.fur; if (!f) return g; const m = new THREE.SkinnedMesh(f.geo, f.mat); m.userData.shared = true; m.receiveShadow = true; m.castShadow = false; m.scale.setScalar(u.sc); m.boundingSphere = u.T.sph; m.bind(u.mesh.skeleton, new THREE.Matrix4()); m.renderOrder = 1; m.frustumCulled = true;
  m.onBeforeRender = (r, s, cam) => { const d = _fv.setFromMatrixPosition(cam.matrixWorld).distanceTo(_fw.setFromMatrixPosition(g.matrixWorld)) - u.len * 0.5, n = Math.round(lerp(f.NL, 5, smooth(30, f.far, d))); f.geo.instanceCount = n; f.U.uN.value = n; m.material.uniformsNeedUpdate = true; };
  if (f.hair) { const h = new THREE.SkinnedMesh(f.hair.geo, f.hair.mat); h.userData.shared = true; h.receiveShadow = true; h.castShadow = false; h.scale.setScalar(u.sc); h.boundingSphere = u.T.sph; h.bind(u.mesh.skeleton, new THREE.Matrix4()); h.renderOrder = 1; h.onBeforeRender = (r, s, cam) => { const d = _fv.setFromMatrixPosition(cam.matrixWorld).distanceTo(_fw.setFromMatrixPosition(g.matrixWorld)) - u.len * 0.9; f.hair.geo.instanceCount = d > 52 ? 0 : f.hair.n; }; g.add(h); u.hair = h; }
  g.add(m); u.fur = m; return g;
}

/* ===========================================================
   POVRŠINA, PO KATERI SE LAHKO LEZE IN JEZDI: verige krogel na kosteh
   =========================================================== */
/* t.caps = [[kostA, x, y, z, r, kostB, x, y, z, r] …] v mirujočih merah kiparja */
export function rideable(g, caps, o = {}) {
  const u = g.userData, bs = u.T.bs, I = u.T.bi, list = []; for (const [a, pa, ra, b, pb, rb, n = 4] of caps) { for (let i = 0; i <= n; i++) { const t = i / n; list.push({ a: u.B[a], pa: V3(pa[0] - bs[I[a]].x, pa[1] - bs[I[a]].y, pa[2] - bs[I[a]].z), b: u.B[b], pb: V3(pb[0] - bs[I[b]].x, pb[1] - bs[I[b]].y, pb[2] - bs[I[b]].z), t, r: lerp(ra, rb, t) * u.sc, c: V3() }); } }
  const inv = new THREE.Matrix4(), M = new THREE.Matrix4(), q = V3(), n = V3(); let stamp = -1; u.stamp = 0;
  const upd = () => { if (stamp === u.stamp) return; stamp = u.stamp; g.updateWorldMatrix(true, true); inv.copy(g.matrixWorld).invert(); for (const e of list) { e.c.copy(e.pa).applyMatrix4(M.multiplyMatrices(inv, e.a.matrixWorld)); if (e.t > 0) e.c.lerp(q.copy(e.pb).applyMatrix4(M.multiplyMatrices(inv, e.b.matrixWorld)), e.t); } };
  /* najvišja točka nad (x, z); null, če tam ni telesa */
  u.surf = (p) => { upd(); let y = -1e9, w = 0; n.set(0, 0, 0); for (const e of list) { const dx = p.x - e.c.x, dz = p.z - e.c.z, d2 = dx * dx + dz * dz; if (d2 > e.r * e.r) continue; y = max(y, e.c.y + sqrt(e.r * e.r - d2)); } if (y < -1e8) return null; for (const e of list) { const dx = p.x - e.c.x, dz = p.z - e.c.z, d2 = dx * dx + dz * dz; if (d2 > e.r * e.r) continue; const h = sqrt(e.r * e.r - d2), k = Math.exp((e.c.y + h - y) / (e.r * 0.12)); n.addScaledVector(q.set(dx, h, dz).divideScalar(e.r), k); w += k; } return { y, n: n.clone().normalize() }; };
  /* najbližja točka na koži: { p, n, d (− = znotraj), e } v prostoru modela */
  u.near = (p) => { upd(); let d = 1e9, b = null; for (const e of list) { const k = q.copy(p).sub(e.c).length() - e.r; if (k < d) { d = k; b = e; } } n.set(0, 0, 0); for (const e of list) { q.copy(p).sub(e.c); const l = q.length(), k = l - e.r; if (k < d + b.r * 0.4) n.addScaledVector(q.divideScalar(l || 1), Math.exp(-(k - d) / (b.r * 0.12))); } n.normalize(); if (!n.lengthSq()) n.set(0, 1, 0); const o = p.clone(); for (let i = 0; i < 3; i++) { let k = 1e9; for (const e of list) k = min(k, q.copy(o).sub(e.c).length() - e.r); o.addScaledVector(n, -k); } return { p: o, n: n.clone(), d, e: b }; };
  /* pripni točko na kost, da potuje z živaljo: h = pin(p, n); at(h, p, n) → trenutna točka in normala v prostoru modela */
  u.pin = (p, nn) => { upd(); const e = u.near(p).e, b = e.t < 0.5 ? e.a : e.b; M.multiplyMatrices(inv, b.matrixWorld).invert(); return { b, p: p.clone().applyMatrix4(M), n: (nn || V3(0, 1, 0)).clone().transformDirection(M) }; };
  u.at = (h, p, nn) => { upd(); M.multiplyMatrices(inv, h.b.matrixWorld); p.copy(h.p).applyMatrix4(M); if (nn) nn.copy(h.n).transformDirection(M); return p; };
  u.spheres = () => { upd(); return list; }; return g;
}

/* ===========================================================
   NOGE ŽUŽELK: stegno, golen, stopalce; kosti <ime>A, B, C (+R/L)
   =========================================================== */
const _x = V3(), _y = V3(), _z = V3(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _h = V3(), _t = V3(), _k = V3(), _d = V3(), _u = V3();
const basis = (d, n, q) => { _y.copy(d).normalize(); _z.copy(n).addScaledVector(_y, -n.dot(_y)); if (_z.lengthSq() < 1e-10) _z.set(0, 0, 1).addScaledVector(_y, -_y.z); _z.normalize(); _x.crossVectors(_y, _z); return q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); };
export function bugLeg(T, n) {   // mere noge iz mirovanja
  const p = (k) => { const b = T.bs[T.bi[k]]; return V3(b.x, b.y, b.z); }, s = n.slice(-1), k = n.slice(0, -1), A = p(k + "A" + s), B = p(k + "B" + s), Cc = p(k + "C" + s), E = V3(...T.info.tips[n]), ab = B.clone().sub(A), bc = Cc.clone().sub(B), ce = E.clone().sub(Cc), nr = V3().crossVectors(ab, bc).normalize();
  return { n: [k + "A" + s, k + "B" + s, k + "C" + s], A, a: ab.length(), b: bc.length(), c: ce.length(), foot: E, nr, qa: basis(ab, nr, new THREE.Quaternion()).invert(), qb: basis(bc, nr, new THREE.Quaternion()).invert(), qc: basis(ce, nr, new THREE.Quaternion()).invert(), ce, sd: s === "R" ? 1 : -1 };
}
/* B kosti, l noga, P starševska matrika telesa (prostor modela), tip = konica stopalca, up = kam gre koleno, toe = smer stopalca (enotska, od gležnja h konici) */
export function solveLeg(B, l, P, tip, up, toe) {
  _h.copy(l.A0).applyMatrix4(P); _t.copy(tip).addScaledVector(toe, -l.c); _d.copy(_t).sub(_h); let D = _d.length(); const mx = (l.a + l.b) * 0.998, mn = abs(l.a - l.b) * 1.02 + 1e-4; if (D > mx) { _t.copy(_h).addScaledVector(_d, mx / D); D = mx; } if (D < mn) D = mn; _d.normalize();
  const ca = clamp((l.a * l.a + D * D - l.b * l.b) / (2 * l.a * D), -1, 1), sa = sqrt(1 - ca * ca); _u.copy(up).addScaledVector(_d, -up.dot(_d)); if (_u.lengthSq() < 1e-8) _u.set(0, 1, 0).addScaledVector(_d, -_d.y); _u.normalize(); _k.copy(_h).addScaledVector(_d, ca * l.a).addScaledVector(_u, sa * l.a);
  const nr = _u.clone().cross(_d); _pq.setFromRotationMatrix(_m2.extractRotation(P)); const d1 = _k.clone().sub(_h), d2 = _t.clone().sub(_k), d3 = _u.copy(tip).sub(_t); if (d3.lengthSq() < 1e-10) d3.copy(toe);
  basis(d1, nr, _q1).multiply(l.qa); B[l.n[0]].quaternion.copy(_pq.invert()).multiply(_q1); basis(d2, nr, _q2).multiply(l.qb); B[l.n[1]].quaternion.copy(_q1.invert()).multiply(_q2); basis(d3, nr, _q1).multiply(l.qc); B[l.n[2]].quaternion.copy(_q2.invert()).multiply(_q1);
}

/* nasmejana usta na svoji kosti (prostor kiparja): y = višina, w = polovica širine, z0 = od kod sveti žarek */
export function smile(S, bone, y0, w, z0, lip, o = {}) {
  const k = w / 0.058, hit = (x, y, off) => { const p = S.hit([x, y, z0], [0, 0, 1]); return p.addScaledVector(S.nrm(p), off * k); }, W = one(S, bone), tp = (x) => y0 + k * 7.2 * (x / k) ** 2, bt = (x) => y0 + k * (-0.056 + 23.8 * (x / k) ** 2), nu = AN.LOW ? 8 : 18, nv = AN.LOW ? 3 : 7, b0 = S.o.p.length / 3;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const x = lerp(-w, w, i / nu), v = j / nv, y = lerp(tp(x), bt(x), v), p = hit(x, y, 0.0022), n = S.nrm(p), c = [...C("#5e1420")]; mix(c, "#2c070d", smooth(0.35, 0.8, 1 - abs(v - 0.4) * 2)); mix(c, "#f0747c", smooth(0.032, 0.012, hypot(x / k * 0.8, ((y - y0) / k + 0.05) * 1.3))); S._v(p.x, p.y, p.z, n.x, n.y, n.z, c, c, -1, 0.35, 0, L.plain, W); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b0 + j * (nu + 1) + i; S.o.i.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1); }
  for (const [f, r] of [[tp, 0.0052], [bt, 0.0036]]) { const l = []; for (let i = 0; i <= 10; i++) { const x = lerp(-w * 1.04, w * 1.04, i / 10); l.push(hit(x, f(x), 0.002)); } S.tube(l, (t) => r * k * (o.r || 1) * (0.55 + 0.7 * sin(t * PI)), lip, W, { n: 18, seg: 6, gl: 0.4, lg: L.plain }); }
}
