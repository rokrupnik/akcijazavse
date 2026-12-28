/* ===========================================================
   BOLHA — orodje za svet velikanov: prostorska svetloba (3D mapa),
   teksture in materiali, gradnik geometrije, trki.
   Merilo: bolha je dolga ~1 enoto (0,65 cm), človek je visok ~260.
   =========================================================== */
import { THREE, TAU, LITE, lerp, clamp, smooth, V, scene, renderer, wind } from "../sokol/core.js";

/* ---------- naključje z semenom: svet je vedno enak (shranjena igra se nanj zanaša) ---------- */
export function rng(seed) { let a = seed | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hs = (x, y, s) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 144665); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
export function noise(x, y, s = 1) { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v); return lerp(lerp(hs(a, b, s), hs(a + 1, b, s), p), lerp(hs(a, b + 1, s), hs(a + 1, b + 1, s), p), q) * 2 - 1; }
export const fbm = (x, y, s = 1, o = 4) => { let v = 0, a = 0.5; for (let i = 0; i < o; i++) { v += noise(x, y, s + i) * a; x *= 2.03; y *= 2.03; a *= 0.5; } return v; };

/* ===========================================================
   PROSTORSKA SVETLOBA: 3D mapa pove vsaki piki, koliko dnevne svetlobe
   (r), svetlobe svetilk (g) in nočnih lučk (b) pride do nje. Popravek je v
   skupnih senčilnikih, zato velja tudi za bolhe, ljudi in živali.
   =========================================================== */
export const VOL = { x0: -820, y0: -28, z0: -590, c: 14, cy: 14, nx: 118, ny: 32, nz: 152 };
VOL.data = new Uint8Array(VOL.nx * VOL.ny * VOL.nz * 4).fill(255);
export const volT = new THREE.Data3DTexture(VOL.data, VOL.nx, VOL.ny, VOL.nz); volT.format = THREE.RGBAFormat; volT.type = THREE.UnsignedByteType; volT.minFilter = volT.magFilter = THREE.LinearFilter; volT.wrapS = volT.wrapT = volT.wrapR = THREE.ClampToEdgeWrapping; volT.unpackAlignment = 1; volT.needsUpdate = true; volT.clone = function () { return this; };
/* [0] kot mape, [1] 1/velikost, [2] nebo, [3] svetilke, [4] nočne lučke, [5] najmanjša svetloba + moč odseva */
export const LV = new Float32Array(24); LV.set([VOL.x0, VOL.y0, VOL.z0, 0, 1 / (VOL.nx * VOL.c), 1 / (VOL.ny * VOL.cy), 1 / (VOL.nz * VOL.c), 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.01, 0.01, 0.012, 1]);
{
  const K = THREE.ShaderChunk, sub = (k, a, b) => { if (!K[k].includes(a)) console.warn("bolha: senčilnik", k, a); K[k] = K[k].split(a).join(b); };
  if (!K.lights_pars_begin.includes("azVol")) {
    K.lights_pars_begin = `precision highp sampler3D; uniform sampler3D azVol; uniform vec4 azV[6]; vec3 azL = vec3(0.); vec4 azS = vec4(0.); float azLk = 1., azPt = 1.;
      void azLight(vec3 p, vec3 n){ vec3 u = (p+n*8.-azV[0].xyz)*azV[1].xyz; vec4 a = textureLod(azVol, u, 0.), b = textureLod(azVol, u+n*24.*azV[1].xyz, 0.); azS = a*.55+b*.45; azS *= azS;
        azLk = smoothstep(.0002,.004,a.r*a.r); azPt = smoothstep(.0,.06,azS.b); azL = azS.r*azV[2].rgb+azS.g*azV[3].rgb+azS.b*azV[4].rgb+azV[5].rgb; }\n` + K.lights_pars_begin;
    K.lights_fragment_begin = "{ mat3 azR = mat3(viewMatrix); azLight(cameraPosition-vViewPosition*azR, normalize(normal*azR)); }\n" + K.lights_fragment_begin;
    sub("lights_fragment_begin", "directLight.color *= azvSh;", "azvSh *= azLk; directLight.color *= azvSh;");
    sub("lights_fragment_begin", "getPointLightInfo( pointLight, geometryPosition, directLight );", "getPointLightInfo( pointLight, geometryPosition, directLight ); directLight.color *= azPt;");
    K.lights_fragment_end = `
      #if defined( RE_IndirectDiffuse )
       #if defined( USE_ENVMAP ) && defined( STANDARD )
        iblIrradiance *= azL;
       #else
        irradiance += azL*3.14159;
       #endif
      #endif
      #if defined( RE_IndirectSpecular )
       radiance *= azL*azV[5].w;
      #endif\n` + K.lights_fragment_end;
    for (const n of ["physical", "standard", "lambert", "phong", "toon", "shadow"]) if (THREE.ShaderLib[n]) { THREE.ShaderLib[n].uniforms.azVol = { value: volT }; THREE.ShaderLib[n].uniforms.azV = { value: LV }; }
  }
}
/* ista svetloba na procesorju (megla, prilagajanje oči, toplota): vrne [r, g, b] 0..1 */
export function volAt(x, y, z, out = [0, 0, 0]) {
  const u = clamp((x - VOL.x0) / VOL.c - 0.5, 0, VOL.nx - 1.001), v = clamp((y - VOL.y0) / VOL.cy - 0.5, 0, VOL.ny - 1.001), w = clamp((z - VOL.z0) / VOL.c - 0.5, 0, VOL.nz - 1.001), i = u | 0, j = v | 0, k = w | 0, a = u - i, b = v - j, c = w - k, D = VOL.data, sx = 4, sy = VOL.nx * 4, sz = sy * VOL.ny, o = k * sz + j * sy + i * 4;
  for (let q = 0; q < 3; q++) { const f = (e) => lerp(lerp(D[o + e + q], D[o + e + sx + q], a), lerp(D[o + e + sy + q], D[o + e + sy + sx + q], a), b), s = lerp(f(0), f(sz), c) / 255; out[q] = s * s; } return out;
}

/* ===========================================================
   TEKSTURE: vsaka je višinska slika (0..1), iz nje barva in relief
   =========================================================== */
const P2 = (per, seed) => { const R = rng(seed), L = new Float32Array(per * per).map(() => R()); return (x, y) => { const a = Math.floor(x), b = Math.floor(y); let u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const i = ((a % per) + per) % per, j = (((b % per) + per) % per) * per, i2 = (i + 1) % per, j2 = (j + per) % (per * per); const p = L[j + i], q = L[j2 + i]; return p + (L[j + i2] - p) * u + (q + (L[j2 + i2] - q) * u - p - (L[j + i2] - p) * u) * v; }; };
const FB = (base, oct, seed) => { const N = []; for (let i = 0; i < oct; i++) N.push([P2(base << i, seed + i * 7), base << i, 0.5 ** (i + 1)]); const s = N.reduce((a, n) => a + n[2], 0); return (u, v) => { let r = 0; for (const [f, k, a] of N) r += f(u * k, v * k) * a; return r / s; }; };
const WO = (per, seed) => { const R = rng(seed), px = new Float32Array(per * per).map(() => R()), py = new Float32Array(per * per).map(() => R()), o = [0, 0, 0]; return (u, v) => { const x = u * per, y = v * per, a = Math.floor(x), b = Math.floor(y); let d1 = 9, d2 = 9, id = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = ((b + j + per) % per) * per + (a + i + per) % per, dx = a + i + px[k] - x, dy = b + j + py[k] - y, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; id = k; } else if (d < d2) d2 = d; } o[0] = Math.sqrt(d1); o[1] = Math.sqrt(d2); o[2] = px[id]; return o; }; };
/* f(u, v) → višina; c(h, u, v) → [r, g, b] (0..1, linearno okoli 0.8); k = moč reliefa */
function surf(size, k, f, c) {
  const n = LITE ? size / 2 : size, H = new Float32Array(n * n), D = new Uint8Array(n * n * 4), N = new Uint8Array(n * n * 4); let mean = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = f((i + 0.5) / n, (j + 0.5) / n);
  const F = new Float32Array(n * n * 3); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * n + i, h = H[o], q = c ? c(h, (i + 0.5) / n, (j + 0.5) / n) : null; for (let e = 0; e < 3; e++) { const v = q ? q[e] : 0.55 + h * 0.45; F[o * 3 + e] = v; mean += v; } }
  mean /= n * n * 3; const g = 0.62 / mean; for (let i = 0; i < n * n; i++) { for (let e = 0; e < 3; e++) D[i * 4 + e] = clamp(F[i * 3 + e] * g, 0, 1) * 255; D[i * 4 + 3] = clamp(H[i], 0, 1) * 255; }
  const s = k * n / 512; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = (H[j * n + (i + 1) % n] - H[j * n + (i + n - 1) % n]) * s, b = (H[((j + 1) % n) * n + i] - H[((j + n - 1) % n) * n + i]) * s, l = 127 / Math.hypot(a, b, 1), q = (j * n + i) * 4; N[q] = 128 - a * l; N[q + 1] = 128 - b * l; N[q + 2] = 128 + l; N[q + 3] = 255; }
  const mk = (d) => { const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  return { map: mk(D), nor: mk(N) };
}
const g3 = (v) => [v, v, v], ss = smooth;
const TEX = {
  wood() { const n1 = FB(4, 3, 11), n2 = P2(512, 5), pr = P2(256, 9), wv = FB(2, 3, 3), big = P2(8, 31); return surf(512, 5, (u, v) => { const w = v + (wv(u, v) - 0.5) * 0.05, r = Math.sin((w * 26 + n1(u, v) * 3.2) * TAU * 0.5) * 0.5 + 0.5, f = n2(u * 12, w * 190), po = ss(0.74, 0.95, pr(u * 9, w * 256)); return clamp(0.35 + r * 0.26 + f * 0.36 - po * 0.24, 0, 1); }, (h, u, v) => { const b = 0.9 + big(u * 2, v * 8) * 0.2, k = (0.4 + h * 0.6) * b; return [k, k * (0.93 + h * 0.05), k * (0.84 + h * 0.13)]; }); },
  plaster() { const a = FB(16, 4, 21), b = FB(4, 3, 41); return surf(512, 7, (u, v) => ss(0.25, 0.75, a(u, v)) * 0.75 + b(u, v) * 0.25, (h) => g3(0.88 + h * 0.12)); },
  weave() { const a = P2(64, 7), b = FB(8, 3, 8), fi = P2(512, 12); const T = 24; return surf(512, 9, (u, v) => { const x = u * T, y = v * T, i = Math.floor(x), j = Math.floor(y), fx = x - i - 0.5, fy = y - j - 0.5, o = (i + j) % 2, along = o ? fx : fy, ac = o ? fy : fx, th = Math.sqrt(Math.max(0, 1 - ac * ac * 4.4)) * (0.62 + 0.38 * Math.cos(along * Math.PI)); return clamp(th * 0.78 + (o ? fi(u * 60, v * 512) : fi(u * 512, v * 60)) * 0.2 * th + a(i, j) * 0.08, 0, 1); }, (h, u, v) => g3((0.35 + h * 0.65) * (0.9 + b(u, v) * 0.2))); },
  knit() { const T = 12, fi = P2(256, 14), b = FB(4, 3, 9); return surf(512, 9, (u, v) => { const x = u * T, y = v * T * 1.35, i = Math.floor(x), fx = x - i, s = fx < 0.5 ? 1 : -1, lx = fx < 0.5 ? fx - 0.25 : fx - 0.75, yy = y * 1 + s * lx * 1.6, fy = yy - Math.floor(yy) - 0.5, d = Math.hypot(lx * 3.6, fy * 1.7), th = Math.sqrt(Math.max(0, 1 - d * d)); const tw = Math.sin((lx * 6 * s + fy * 5) * TAU * 0.7) * 0.08; return clamp(th * 0.8 + tw * th + fi(u * 200, v * 200) * 0.16 * th, 0, 1); }, (h, u, v) => g3((0.28 + h * 0.72) * (0.92 + b(u, v) * 0.16))); },
  leather() { const w = WO(26, 5), b = FB(6, 4, 17); return surf(512, 6, (u, v) => { const d = w(u, v); return clamp(ss(0, 0.28, d[1] - d[0]) * 0.72 + b(u, v) * 0.28, 0, 1); }, (h, u, v) => g3((0.6 + h * 0.4) * (0.85 + b(v, u) * 0.3))); },
  metal() { const n = P2(512, 3), b = FB(6, 3, 27), s = P2(128, 6); return surf(512, 1.3, (u, v) => clamp(n(u * 9, v * 400) * 0.4 + b(u, v) * 0.35 + ss(0.86, 0.95, s(u * 14 + v * 5, v * 120)) * 0.25, 0, 1), (h) => g3(0.8 + h * 0.2)); },
  gloss() { const b = FB(10, 4, 33), s = P2(256, 61); return surf(256, 0.8, (u, v) => clamp(b(u, v) * 0.8 + ss(0.93, 0.99, s(u * 128, v * 128)) * 0.2, 0, 1), (h) => g3(0.92 + h * 0.08)); },
  stone() { const a = FB(6, 6, 51), w = WO(9, 13), sp = P2(256, 15); return surf(512, 8, (u, v) => { const d = w(u, v); return clamp(a(u, v) * 0.75 + ss(0, 0.05, d[1] - d[0]) * 0.12 + sp(u * 220, v * 220) * 0.18, 0, 1); }, (h, u, v) => { const k = 0.45 + h * 0.6, q = a(v, u) - 0.5; return [k * (1 + q * 0.12), k, k * (1 - q * 0.14)]; }); },
  soil() { const w = WO(18, 23), w2 = WO(52, 29), b = FB(5, 5, 71); return surf(512, 11, (u, v) => { const d = w(u, v)[0], e = w2(u, v)[0]; return clamp((1 - d) * 0.42 + (1 - e) * 0.3 + b(u, v) * 0.36, 0, 1); }, (h, u, v) => { const k = 0.25 + h * 0.8, q = b(v, u); return [k * (0.95 + q * 0.1), k * 0.93, k * (0.92 - q * 0.12)]; }); },
  bark() { const w = WO(14, 43), b = FB(5, 5, 81); return surf(512, 12, (u, v) => { const q = b(u, v), d = w(u + (q - 0.5) * 0.1, v * 0.36 - Math.floor(v * 0.36)); const e = P2S(u, v); return clamp(ss(0.02, 0.4, d[1] - d[0]) * 0.55 + q * 0.3 + e * 0.2, 0, 1); }, (h) => { const k = 0.2 + h * 0.85; return [k, k * 0.92, k * 0.82]; }); },
  paper() { const n = FB(32, 4, 91), f = P2(128, 95); return surf(256, 2.4, (u, v) => clamp(n(u, v) * 0.7 + f(u * 30, v * 128) * 0.3, 0, 1), (h) => g3(0.9 + h * 0.1)); },
  bread() { const w = WO(16, 67), w2 = WO(40, 69), b = FB(6, 4, 73); return surf(256, 12, (u, v) => clamp(ss(0.05, 0.5, w(u, v)[0]) * 0.45 + ss(0.1, 0.5, w2(u, v)[0]) * 0.3 + b(u, v) * 0.3, 0, 1), (h) => { const k = 0.4 + h * 0.62; return [k, k * (0.86 + h * 0.12), k * (0.66 + h * 0.3)]; }); },
  plush() { const R = rng(77), n = 512, H = new Float32Array(n * n).fill(0.12); for (let i = 0; i < 9000; i++) { let x = R() * n, y = R() * n, a = R() * TAU; const l = 14 + R() * 20, h = 0.15 + i / 9000 * 0.75 + R() * 0.12; a = a * 0.35 + 1.1; for (let k = 0; k < l; k++) { a += (R() - 0.5) * 0.25; x += Math.cos(a); y += Math.sin(a); for (let e = -1; e <= 1; e++) { const o = ((Math.floor(y) % n + n) % n) * n + ((Math.floor(x) + e) % n + n) % n, q = h * (1 - Math.abs(e) * 0.35) * (0.6 + 0.4 * Math.sin(k / l * Math.PI)); H[o] = Math.max(H[o] * 0.86, q); } } } return surf(n, 5, (u, v) => H[Math.floor(v * n) * n + Math.floor(u * n)], (h) => g3(0.36 + h * 0.66)); },
  leafy() { const b = FB(8, 4, 87), c = WO(30, 88); return surf(256, 4, (u, v) => { const x = Math.abs(u - 0.5) * 2, vein = Math.abs(((v * 7 + x * 2.2) % 1) - 0.5) * 2, m = ss(0, 0.05, x); return clamp(0.5 * m + ss(0.02, 0.22, vein) * 0.2 + b(u, v) * 0.2 + ss(0, 0.2, c(u, v)[1] - c(u, v)[0]) * 0.12, 0, 1); }, (h, u) => { const k = 0.62 + h * 0.4, x = Math.abs(u - 0.5) * 2, e = 1 - ss(0, 0.05, x); return [k + e * 0.12, k + e * 0.1, k * 0.9]; }); },
};
const P2Sn = P2(256, 83), P2S = (u, v) => P2Sn(u * 90, v * 14);

/* ===========================================================
   MATERIALI. uv so v enotah sveta; S = koliko enot pokrije tekstura, det = kolikokrat drobnejši je drugi sloj
   =========================================================== */
const TX = {}; const txOf = (n) => TX[n] || (TX[n] = TEX[n]());
const PATCH = (s, m) => {
  s.uniforms.uS = { value: m.userData.uS };
  s.fragmentShader = "uniform vec4 uS;\n" + s.fragmentShader.replace("#include <map_fragment>", `vec2 azq = vMapUv*uS.x; float azd = length(vViewPosition), azf = uS.z/(1.+azd*azd*uS.x*uS.x*.35);
    vec3 a1 = texture2D(map, azq).rgb/.62, a2 = texture2D(map, azq*uS.y+.37).rgb/.62, a3 = texture2D(map, azq*.137+.11).rgb/.62; float azh = a1.g*.6+a2.g*.4;
    diffuseColor.rgb *= clamp(mix(vec3(1.), a1, uS.w)*mix(vec3(1.), a2, azf*uS.w)*(.72+.28*a3), 0., 2.2);`)
    .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(roughness+(1.-azh)*.35*uS.w, .05, 1.);")
    .replace("#include <normal_fragment_maps>", "vec3 mapN = texture2D(normalMap, azq).xyz*2.-1.; mapN.xy += (texture2D(normalMap, azq*uS.y+.37).xy*2.-1.)*azf*1.2; mapN.xy *= normalScale/(1.+azd*azd*uS.x*uS.x*.007); normal = normalize(tbn*mapN);");
};
/* t = tekstura, S = merilo, o: { rough, metal, n (relief), det [kolikokrat, moč], alb (vpliv teksture na barvo) } + lastnosti materiala */
export function mat(t, S, o = {}) {
  const { rough = 0.8, metal = 0, n = 1, det = [7.3, 0.8], alb = 1, tag = "wood", soft = false, ...r } = o, T = txOf(t);
  const m = new THREE.MeshStandardMaterial(Object.assign({ map: T.map, normalMap: T.nor, vertexColors: true, roughness: rough, metalness: metal }, r)); m.normalScale.set(n, n);
  m.userData = { uS: new THREE.Vector4(1 / S, det[0], det[1], alb), tag, soft }; m.onBeforeCompile = function (s) { PATCH(s, this); }; m.customProgramCacheKey = () => "bolha1"; return m;
}
export const M = {};
export function makeMats() {
  if (M.wood) return M; Object.assign(M, {
    oak: mat("wood", 46, { rough: 0.5, n: 0.9, tag: "wood" }), wood: mat("wood", 38, { rough: 0.62, n: 0.8, tag: "wood" }), raw: mat("wood", 30, { rough: 0.85, n: 1.3, tag: "wood" }),
    paint: mat("plaster", 22, { rough: 0.42, n: 0.18, det: [5.1, 0.5], tag: "wood" }), wall: mat("plaster", 26, { rough: 0.94, n: 0.55, tag: "plaster" }), facade: mat("plaster", 14, { rough: 0.97, n: 1.2, tag: "stone" }),
    fabric: mat("weave", 13, { rough: 0.95, n: 1, det: [0.31, 0.5], tag: "cloth", soft: true }), linen: mat("weave", 7, { rough: 0.95, n: 0.8, det: [0.23, 0.4], tag: "cloth", soft: true }), canvas: mat("weave", 9, { rough: 0.9, n: 1, det: [0.31, 0.4], tag: "cloth" }),
    knit: mat("knit", 16, { rough: 0.96, n: 1.2, det: [3.7, 0.4], tag: "cloth", soft: true }), plush: mat("plush", 15, { rough: 0.98, n: 0.9, det: [2.3, 0.6], tag: "cloth", soft: true }),
    leather: mat("leather", 14, { rough: 0.5, n: 0.7, det: [3.1, 0.5], tag: "leather" }), rubber: mat("leather", 6, { rough: 0.85, n: 0.5, tag: "rubber" }),
    metal: mat("metal", 30, { rough: 0.24, metal: 0.95, n: 0.35, tag: "metal" }), dark: mat("metal", 24, { rough: 0.55, metal: 0.35, n: 0.5, tag: "metal" }),
    ceramic: mat("gloss", 30, { rough: 0.1, n: 0.25, tag: "tile" }), plastic: mat("gloss", 18, { rough: 0.33, n: 0.5, tag: "plastic" }), tile: mat("stone", 60, { rough: 0.2, n: 0.12, alb: 0.35, tag: "tile" }),
    stone: mat("stone", 46, { rough: 0.92, n: 1, tag: "stone" }), clay: mat("stone", 26, { rough: 0.95, n: 0.6, alb: 0.6, tag: "stone" }), soil: mat("soil", 42, { rough: 1, n: 1.2, tag: "dirt" }), bark: mat("bark", 60, { rough: 0.96, n: 1.4, det: [4.3, 0.8], tag: "wood" }),
    paper: mat("paper", 12, { rough: 0.9, n: 0.4, alb: 0.7, tag: "paper" }), bread: mat("bread", 9, { rough: 0.95, n: 1.2, det: [3.3, 0.5], tag: "food" }), leaf: mat("leafy", 1, { rough: 0.6, n: 0.8, det: [6, 0.3], tag: "leaf", side: THREE.DoubleSide }),
  });
  for (const k of ["wall", "paint", "facade"]) M[k].shadowSide = THREE.FrontSide;
  M.glow = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }); M.glow.userData = { tag: "plastic" };           // vedno sveti (barva oglišča = moč)
  M.lamp = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }); M.lamp.userData = { tag: "plastic" };           // sveti, ko gorijo svetilke
  M.glass = new THREE.MeshStandardMaterial({ color: "#cfe4e6", vertexColors: true, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false, envMapIntensity: 1.8, side: THREE.DoubleSide }); M.glass.userData = { tag: "glass", noShadow: true };
  M.liquid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.86, envMapIntensity: 1.4 }); M.liquid.userData = { tag: "water", noShadow: true };
  return M;
}
/* tisk: slike, knjige, risbe (platno) */
export function print(w, h, paint, o = {}) { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); paint(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshStandardMaterial(Object.assign({ map: t, vertexColors: true, roughness: 0.8, metalness: 0 }, o)); m.userData = { tag: o.tag || "paper", uv1: true }; delete m.tag; return m; }

/* ===========================================================
   TRKI: poševni kvadri, valji in trikotniki v mreži 32 × 32
   =========================================================== */
const CS = 32, OX = -1600, OZ = -1600, NG = 104;
const _a = V(0, 0, 0), _b = V(0, 0, 0), _c = V(0, 0, 0), _q = new THREE.Quaternion(), _e = new THREE.Euler();
export class Solids {
  constructor() { this.g = Array.from({ length: NG * NG }, () => null); this.n = 0; this.st = 0; this.all = []; }
  _in(s, x0, z0, x1, z1) { s.i = this.n++; s.k = 0; this.all.push(s); s.b = [x0, z0, x1, z1]; for (let j = clamp(Math.floor((z0 - OZ) / CS), 0, NG - 1); j <= clamp(Math.floor((z1 - OZ) / CS), 0, NG - 1); j++) for (let i = clamp(Math.floor((x0 - OX) / CS), 0, NG - 1); i <= clamp(Math.floor((x1 - OX) / CS), 0, NG - 1); i++) { const c = j * NG + i; (this.g[c] || (this.g[c] = [])).push(s); } return s; }
  /* kvader: središče, polovične mere, zasuk */
  box(x, y, z, hx, hy, hz, ry = 0, rx = 0, rz = 0, mat = "wood", o) {
    _q.setFromEuler(_e.set(rx, ry, rz, "YXZ")); const X = V(1, 0, 0).applyQuaternion(_q), Y = V(0, 1, 0).applyQuaternion(_q), Z = V(0, 0, 1).applyQuaternion(_q), s = Object.assign({ t: 0, x, y, z, hx, hy, hz, X, Y, Z, mat, off: false }, o);
    const ex = Math.abs(X.x) * hx + Math.abs(Y.x) * hy + Math.abs(Z.x) * hz, ey = Math.abs(X.y) * hx + Math.abs(Y.y) * hy + Math.abs(Z.y) * hz, ez = Math.abs(X.z) * hx + Math.abs(Y.z) * hy + Math.abs(Z.z) * hz; s.y0 = y - ey; s.y1 = y + ey; return this._in(s, x - ex, z - ez, x + ex, z + ez);
  }
  /* premakni kvader (vrata, škatlica) */
  move(s, x, y, z, ry) { for (const L of this.g) if (L) { const i = L.indexOf(s); if (i >= 0) L.splice(i, 1); } const k = this.all.indexOf(s); this.all.splice(k, 1); const n = this.box(x, y, z, s.hx, s.hy, s.hz, ry, 0, 0, s.mat); Object.assign(s, n); s.k = 0; const re = (L) => { const i = L.indexOf(n); if (i >= 0) L[i] = s; }; for (const L of this.g) if (L) re(L); re(this.all); }
  /* pokončni valj ali stožec (r0 spodaj, r1 zgoraj) */
  cyl(x, y0, z, r0, r1, h, mat = "wood", o) { const r = Math.max(r0, r1), s = Object.assign({ t: 1, x, z, y0, y1: y0 + h, r0, r1, h, mat, off: false }, o); return this._in(s, x - r, z - r, x + r, z + r); }
  tri(ax, ay, az, bx, by, bz, cx, cy, cz, mat = "wood", o) {
    let nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay), ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az), nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return null; nx /= l; ny /= l; nz /= l;
    return this._in({ t: 2, ax, ay, az, e1x: bx - ax, e1y: by - ay, e1z: bz - az, e2x: cx - ax, e2y: cy - ay, e2z: cz - az, nx, ny, nz, mat, off: false, y0: Math.min(ay, by, cy), y1: Math.max(ay, by, cy), ...o }, Math.min(ax, bx, cx), Math.min(az, bz, cz), Math.max(ax, bx, cx), Math.max(az, bz, cz));
  }
  _hit(s, o, d, max, H) {
    if (s.t === 0) {
      const px = o.x - s.x, py = o.y - s.y, pz = o.z - s.z; let t0 = -1e9, t1 = max, ax = -1, sg = 1;
      for (let k = 0; k < 3; k++) { const A = k === 0 ? s.X : k === 1 ? s.Y : s.Z, h = k === 0 ? s.hx : k === 1 ? s.hy : s.hz, e = A.x * px + A.y * py + A.z * pz, f = A.x * d.x + A.y * d.y + A.z * d.z; if (Math.abs(f) < 1e-9) { if (Math.abs(e) > h) return; continue; } let a = (-h - e) / f, b = (h - e) / f, q = -1; if (a > b) { const w = a; a = b; b = w; q = 1; } if (a > t0) { t0 = a; ax = k; sg = q; } if (b < t1) t1 = b; if (t0 > t1) return; }
      if (t0 < 0 || t0 >= H.d) return; const A = ax === 0 ? s.X : ax === 1 ? s.Y : s.Z; H.d = t0; H.s = s; H.x = A.x * sg; H.y = A.y * sg; H.z = A.z * sg; return;
    }
    if (s.t === 1) {
      const px = o.x - s.x, pz = o.z - s.z, k = (s.r1 - s.r0) / s.h, py = o.y - s.y0, r = s.r0 + k * py; let bt = H.d, n = 0;
      if (Math.abs(d.y) > 1e-9) for (const [yy, rr, q] of [[0, s.r0, -1], [s.h, s.r1, 1]]) { const t = (yy - py) / d.y; if (t >= 0 && t < bt && d.y * q < 0) { const x = px + d.x * t, z = pz + d.z * t; if (x * x + z * z <= rr * rr) { bt = t; n = q; } } }
      const A = d.x * d.x + d.z * d.z - k * k * d.y * d.y, B = px * d.x + pz * d.z - r * k * d.y, C = px * px + pz * pz - r * r, D = B * B - A * C; if (D > 0 && Math.abs(A) > 1e-9) { const t = (-B - Math.sqrt(D)) / A, y = py + d.y * t; if (t >= 0 && t < bt && y >= 0 && y <= s.h && C > 0) { bt = t; n = 2; } }
      if (!n) return; H.d = bt; H.s = s; if (n !== 2) { H.x = H.z = 0; H.y = n; } else { const x = px + d.x * bt, z = pz + d.z * bt, l = Math.hypot(x, z) || 1, q = 1 / Math.hypot(1, k); H.x = x / l * q; H.z = z / l * q; H.y = -k * q; } return;
    }
    const hx = d.y * s.e2z - d.z * s.e2y, hy = d.z * s.e2x - d.x * s.e2z, hz = d.x * s.e2y - d.y * s.e2x, a = s.e1x * hx + s.e1y * hy + s.e1z * hz; if (Math.abs(a) < 1e-9) return; const f = 1 / a, sx = o.x - s.ax, sy = o.y - s.ay, sz = o.z - s.az, u = f * (sx * hx + sy * hy + sz * hz); if (u < -1e-4 || u > 1.0001) return;
    const qx = sy * s.e1z - sz * s.e1y, qy = sz * s.e1x - sx * s.e1z, qz = sx * s.e1y - sy * s.e1x, v = f * (d.x * qx + d.y * qy + d.z * qz); if (v < -1e-4 || u + v > 1.0002) return; const t = f * (s.e2x * qx + s.e2y * qy + s.e2z * qz); if (t < 0 || t >= H.d) return; const g = s.nx * d.x + s.ny * d.y + s.nz * d.z > 0 ? -1 : 1; H.d = t; H.s = s; H.x = s.nx * g; H.y = s.ny * g; H.z = s.nz * g;
  }
  /* skip(s) → true izpusti oviro */
  ray(o, d, max, skip) {
    const H = { d: max, s: null, x: 0, y: 1, z: 0 }, st = ++this.st; let i = Math.floor((o.x - OX) / CS), j = Math.floor((o.z - OZ) / CS); const si = d.x > 0 ? 1 : -1, sj = d.z > 0 ? 1 : -1, ix = Math.abs(d.x) > 1e-9 ? 1 / d.x : 1e12, iz = Math.abs(d.z) > 1e-9 ? 1 / d.z : 1e12; let tx = (OX + (i + (si > 0 ? 1 : 0)) * CS - o.x) * ix, tz = (OZ + (j + (sj > 0 ? 1 : 0)) * CS - o.z) * iz; if (tx < 0) tx = 1e12; if (tz < 0) tz = 1e12; const dx = Math.abs(CS * ix), dz = Math.abs(CS * iz); let t = 0;
    for (let n = 0; n < 300; n++) {
      if (i < 0 || j < 0 || i >= NG || j >= NG) break; const L = this.g[j * NG + i];
      if (L) for (let q = 0; q < L.length; q++) { const s = L[q]; if (s.k === st || s.off) continue; s.k = st; if (skip && skip(s)) continue; this._hit(s, o, d, max, H); }
      t = Math.min(tx, tz); if (t > H.d) break; if (tx < tz) { i += si; tx += dx; } else { j += sj; tz += dz; }
    }
    if (!H.s) return null; return { d: H.d, p: V(o.x + d.x * H.d, o.y + d.y * H.d, o.z + d.z * H.d), n: V(H.x, H.y, H.z), mat: H.s.mat, s: H.s };
  }
  /* najbližja točka ovire (razdalja, smer) */
  _near(s, x, y, z, O) {
    if (s.t === 0) {
      const px = x - s.x, py = y - s.y, pz = z - s.z, a = s.X.x * px + s.X.y * py + s.X.z * pz, b = s.Y.x * px + s.Y.y * py + s.Y.z * pz, c = s.Z.x * px + s.Z.y * py + s.Z.z * pz, qa = clamp(a, -s.hx, s.hx), qb = clamp(b, -s.hy, s.hy), qc = clamp(c, -s.hz, s.hz); let da = a - qa, db = b - qb, dc = c - qc, l = Math.hypot(da, db, dc);
      if (l < 1e-6) { const ea = s.hx - Math.abs(a), eb = s.hy - Math.abs(b), ec = s.hz - Math.abs(c), m = Math.min(ea, eb, ec); da = db = dc = 0; if (m === eb) db = b < 0 ? -1 : 1; else if (m === ea) da = a < 0 ? -1 : 1; else dc = c < 0 ? -1 : 1; O.d = -m; l = 1; } else O.d = l;
      O.x = (s.X.x * da + s.Y.x * db + s.Z.x * dc) / l; O.y = (s.X.y * da + s.Y.y * db + s.Z.y * dc) / l; O.z = (s.X.z * da + s.Y.z * db + s.Z.z * dc) / l; return;
    }
    if (s.t === 1) { const px = x - s.x, pz = z - s.z, l = Math.hypot(px, pz) || 1e-6, py = y - s.y0, r = s.r0 + (s.r1 - s.r0) * clamp(py / s.h, 0, 1), er = l - r, ey = Math.max(-py, py - s.h); if (er <= 0 && ey <= 0) { if (er > ey) { O.d = er; O.x = px / l; O.z = pz / l; O.y = 0; } else { O.d = ey; O.x = O.z = 0; O.y = py > s.h / 2 ? 1 : -1; } } else { const a = Math.max(er, 0), b = Math.max(ey, 0), q = Math.hypot(a, b); O.d = q; O.x = px / l * a / q; O.z = pz / l * a / q; O.y = (py < 0 ? -1 : 1) * b / q; } return; }
    const px = x - s.ax, py = y - s.ay, pz = z - s.az, d1 = s.e1x * px + s.e1y * py + s.e1z * pz, d2 = s.e2x * px + s.e2y * py + s.e2z * pz, a = s.e1x * s.e1x + s.e1y * s.e1y + s.e1z * s.e1z, b = s.e1x * s.e2x + s.e1y * s.e2y + s.e1z * s.e2z, c = s.e2x * s.e2x + s.e2y * s.e2y + s.e2z * s.e2z, D = a * c - b * b; let u = (c * d1 - b * d2) / D, v = (a * d2 - b * d1) / D;
    if (u < 0 || v < 0 || u + v > 1) { let best = 1e9, bu = 0, bv = 0; const T = (uu, vv) => { const qx = px - s.e1x * uu - s.e2x * vv, qy = py - s.e1y * uu - s.e2y * vv, qz = pz - s.e1z * uu - s.e2z * vv, m = qx * qx + qy * qy + qz * qz; if (m < best) { best = m; bu = uu; bv = vv; } }; T(clamp(d1 / a, 0, 1), 0); T(0, clamp(d2 / c, 0, 1)); const w2 = clamp((d1 - d2 - (b - c)) / (a - 2 * b + c), 0, 1); T(w2, 1 - w2); u = bu; v = bv; }
    const qx = px - s.e1x * u - s.e2x * v, qy = py - s.e1y * u - s.e2y * v, qz = pz - s.e1z * u - s.e2z * v, l = Math.hypot(qx, qy, qz); O.d = l; if (l < 1e-6) { O.x = s.nx; O.y = s.ny; O.z = s.nz; } else { O.x = qx / l; O.y = qy / l; O.z = qz / l; }
  }
  /* vse ovire v krogu */
  each(x, z, r, f) { const st = ++this.st; for (let j = clamp(Math.floor((z - r - OZ) / CS), 0, NG - 1); j <= clamp(Math.floor((z + r - OZ) / CS), 0, NG - 1); j++) for (let i = clamp(Math.floor((x - r - OX) / CS), 0, NG - 1); i <= clamp(Math.floor((x + r - OX) / CS), 0, NG - 1); i++) { const L = this.g[j * NG + i]; if (L) for (const s of L) if (s.k !== st && !s.off) { s.k = st; f(s); } } }
  /* kroglo s polmerom r izrini iz ovir; vrne { n, mat } zadnjega dotika ali null */
  push(p, r, skip) { let hit = null; const O = { d: 0, x: 0, y: 0, z: 0 }; for (let it = 0; it < 4; it++) { let any = false; this.each(p.x, p.z, r, (s) => { if (s.y0 > p.y + r || s.y1 < p.y - r || (skip && skip(s))) return; this._near(s, p.x, p.y, p.z, O); if (O.d < r - 1e-4) { const k = r - O.d; p.x += O.x * k; p.y += O.y * k; p.z += O.z * k; hit = { n: V(O.x, O.y, O.z), mat: s.mat, s }; any = true; } }); if (!any) break; } return hit; }
  /* razdalja do najbližje ovire (za preverjanje) */
  dist(x, y, z, r = 20) { let m = r; const O = { d: 0, x: 0, y: 0, z: 0 }; this.each(x, z, r, (s) => { if (s.y0 > y + m || s.y1 < y - m) return; this._near(s, x, y, z, O); if (O.d < m) m = O.d; }); return m; }
}

/* ===========================================================
   GRADNIK: vse gre v združene mreže po (prostor, material)
   =========================================================== */
const _m = new THREE.Matrix4(), _n3 = new THREE.Matrix3(), _p = V(0, 0, 0), _s = V(0, 0, 0), _col = new THREE.Color();
class Buf { constructor() { this.v = 0; this.t = 0; this.P = new Float32Array(3000); this.N = new Float32Array(3000); this.U = new Float32Array(2000); this.C = new Float32Array(3000); this.I = new Uint32Array(6000); }
  need(v, i) { const g = (A, n) => { if (n <= A.length) return A; const B = new A.constructor(Math.max(n, A.length * 2)); B.set(A); return B; }; const a = (this.v + v); this.P = g(this.P, a * 3); this.N = g(this.N, a * 3); this.C = g(this.C, a * 3); this.U = g(this.U, a * 2); this.I = g(this.I, this.t + i); } }
export const TM = (x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), V(s, s, s));
export class Bld {
  constructor(sol, seed = 5) { this.S = sol; this.m = new Map(); this.room = "a"; this.R = rng(seed); this.base = null; this.tris = 0; }
  r(a, b) { return a + this.R() * (b - a); }
  /* vse, kar f nariše, je zasukano in premaknjeno */
  at(x, y, z, ry, f, rx = 0, rz = 0, s = 1) { const o = this.base, m = TM(x, y, z, ry, rx, rz, s); this.base = o ? o.clone().multiply(m) : m; f(this); this.base = o; return this; }
  buf(mat, v, i) { const k = this.room, L = this.m.get(k) || this.m.set(k, new Map()).get(k); let b = L.get(mat); if (!b) L.set(mat, b = new Buf()); b.need(v, i); return b; }
  /* P, N, U, I = polja; mtx lokalna; c barva ali funkcija(i) → [r,g,b] */
  add(mat, P, N, U, I, mtx, c = "#ffffff", col) {
    const n = P.length / 3, b = this.buf(mat, n, I.length); let M4 = mtx || _m.identity(); if (this.base) M4 = _m.multiplyMatrices(this.base, M4).clone(); _n3.getNormalMatrix(M4); const e = M4.elements, f = _n3.elements, o = b.v, flip = M4.determinant() < 0; const fn = typeof c === "function"; if (!fn) { if (Array.isArray(c)) _col.setRGB(c[0], c[1], c[2]); else _col.set(c); }
    const W = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], q = (o + i) * 3; W[i * 3] = b.P[q] = e[0] * x + e[4] * y + e[8] * z + e[12]; W[i * 3 + 1] = b.P[q + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; W[i * 3 + 2] = b.P[q + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      const a = N[i * 3], g = N[i * 3 + 1], h = N[i * 3 + 2]; let u = f[0] * a + f[3] * g + f[6] * h, v = f[1] * a + f[4] * g + f[7] * h, w = f[2] * a + f[5] * g + f[8] * h; const l = Math.hypot(u, v, w) || 1; b.N[q] = u / l; b.N[q + 1] = v / l; b.N[q + 2] = w / l;
      b.U[(o + i) * 2] = U[i * 2]; b.U[(o + i) * 2 + 1] = U[i * 2 + 1]; if (fn) { const k = c(i, x, y, z); b.C[q] = k[0]; b.C[q + 1] = k[1]; b.C[q + 2] = k[2]; } else { b.C[q] = _col.r; b.C[q + 1] = _col.g; b.C[q + 2] = _col.b; }
    }
    if (flip) for (let i = 0; i < I.length; i += 3) { b.I[b.t + i] = o + I[i]; b.I[b.t + i + 1] = o + I[i + 2]; b.I[b.t + i + 2] = o + I[i + 1]; } else for (let i = 0; i < I.length; i++) b.I[b.t + i] = o + I[i]; b.v += n; b.t += I.length; this.tris += I.length / 3;
    if (col === "mesh") { const tg = mat.userData.tag; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, g = I[i + 1] * 3, h = I[i + 2] * 3; this.S.tri(W[a], W[a + 1], W[a + 2], W[g], W[g + 1], W[g + 2], W[h], W[h + 1], W[h + 2], tg, this.so); } }
    return W;
  }
  /* trk: kvader v trenutnem okvirju (središče) */
  sbox(x, y, z, w, h, d, ry = 0, rx = 0, rz = 0, tag = "wood", o) { let M4 = TM(x, y, z, ry, rx, rz); if (this.base) M4 = this.base.clone().multiply(M4); const p = V(0, 0, 0), q = new THREE.Quaternion(), s = V(1, 1, 1); M4.decompose(p, q, s); const e = new THREE.Euler().setFromQuaternion(q, "YXZ"); return this.S.box(p.x, p.y, p.z, w / 2 * s.x, h / 2 * s.y, d / 2 * s.z, e.y, e.x, e.z, tag, Object.assign({}, this.so, o)); }
  scyl(x, y, z, r0, r1, h, tag, o) { const p = V(x, y, z); let k = 1; if (this.base) { p.applyMatrix4(this.base); k = this.base.getMaxScaleOnAxis(); } return this.S.cyl(p.x, p.y, p.z, r0 * k, r1 * k, h * k, tag, Object.assign({}, this.so, o)); }

  /* zaobljen kvader: x, z = središče, y = dno. o: r (zaobljenost), ry, rx, rz, col: false | true, k: odseki */
  rb(mat, x, y, z, w, h, d, c = "#ffffff", o = {}) {
    const r = Math.min(o.r ?? 0.6, w * 0.49, h * 0.49, d * 0.49), k = r <= 0 ? 0 : o.k ?? (r > 2.5 ? 3 : r > 0.8 ? 2 : 1), hx = w / 2, hy = h / 2, hz = d / 2; const T = k ? [] : null; if (k) for (let i = 0; i <= k; i++) T.push([-1, -Math.tan((1 - i / k) * Math.PI / 4)]); const L = k ? [...T, ...T.map(([, t]) => [1, -t]).reverse()] : [[-1, 0], [1, 0]], m = L.length;
    const P = [], N = [], U = [], I = [], A = [[0, 1, 2, 1], [0, 1, 2, -1], [2, 0, 1, 1], [2, 0, 1, -1], [1, 2, 0, 1], [1, 2, 0, -1]], H = [hx, hy, hz], uo = o.uv0 ?? this.R() * 200, vo = o.uv0 ?? this.R() * 200, lng = o.grain ?? (w >= h && w >= d ? 0 : h >= d ? 1 : 2);
    for (const [ax, bx, cx, sg] of A) {   // ax, bx = osi ploskve, cx = normala
      const o0 = P.length / 3; for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const [sa, ta] = L[i], [sb, tb] = L[j], n = [0, 0, 0], p = [0, 0, 0]; n[ax] = ta; n[bx] = tb; n[cx] = sg; const l = Math.hypot(ta, tb, 1); for (let q = 0; q < 3; q++) n[q] /= l; p[ax] = sa * (H[ax] - r) + n[ax] * r; p[bx] = sb * (H[bx] - r) + n[bx] * r; p[cx] = sg * (H[cx] - r) + n[cx] * r; P.push(...p); N.push(...n); const e = lng === bx ? [p[bx] + uo, p[ax] + vo] : lng === ax ? [p[ax] + uo, p[bx] + vo] : [p[ax] * 0.35 + uo, p[bx] + vo + cx * 9]; U.push(e[0], e[1] + cx * 13 * sg); }
      const f = (ax === 0 && bx === 1) || (ax === 2 && bx === 0) || (ax === 1 && bx === 2) ? sg > 0 : sg < 0; for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++) { const a = o0 + j * m + i, b = a + 1, e = a + m, g = e + 1; if (f) I.push(a, b, g, a, g, e); else I.push(a, g, b, a, e, g); }
    }
    if (mat.userData.uv1) for (let i = 0; i < U.length / 2; i++) { const f = Math.floor(i / (m * m)), px = P[i * 3], py = P[i * 3 + 1], pz = P[i * 3 + 2], q = o.face ?? 4, hit = f === (q === "z" ? 0 : q === "-z" ? 1 : q === "y" ? 2 : q === "x" ? 4 : 5), R = o.rect || [0, 0, 1, 1]; let u = 0.002, v = 0.002; if (hit) { if (f < 2) { u = (px / w + 0.5) * (f ? -1 : 1) + (f ? 1 : 0); v = py / h + 0.5; } else if (f === 2) { u = px / w + 0.5; v = 0.5 - pz / d; } else { u = f === 4 ? 0.5 - pz / d : pz / d + 0.5; v = py / h + 0.5; } } else if (o.edge) { u = o.edge[0]; v = o.edge[1]; U[i * 2] = u; U[i * 2 + 1] = v; continue; } U[i * 2] = lerp(R[0], R[2], u); U[i * 2 + 1] = lerp(R[1], R[3], v); }
    const M4 = TM(x, y + hy, z, o.ry || 0, o.rx || 0, o.rz || 0); this.add(mat, P, N, U, I, M4, o.cf ? (i, a, b, e) => o.cf(a / hx, b / hy, e / hz) : c); if (o.col !== false) this.sbox(x, y + hy, z, w, h, d, o.ry || 0, o.rx || 0, o.rz || 0, o.tag || mat.userData.tag, o.so); return this;
  }
  /* ploskev f(u, v, out) → točka; nu × nv odsekov; o: cu/cv zaprta smer, uv: [su, sv] merilo ali funkcija, c barva ali fn(u,v), col, flip, two (debelina = druga stran) */
  grid(mat, nu, nv, f, c = "#ffffff", o = {}) {
    const P = new Float32Array((nu + 1) * (nv + 1) * 3), N = new Float32Array(P.length), U = new Float32Array((nu + 1) * (nv + 1) * 2), I = [], w = nu + 1, q = [0, 0, 0];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = j * w + i; f(i / nu, j / nv, q); P[k * 3] = q[0]; P[k * 3 + 1] = q[1]; P[k * 3 + 2] = q[2]; }
    const L = (a, b) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
    if (typeof o.uv === "function") for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = j * w + i, e = o.uv(i / nu, j / nv); U[k * 2] = e[0]; U[k * 2 + 1] = e[1]; }
    else { let mu = 0, mv = 0; for (let j = 0; j <= nv; j++) { let s = 0; for (let i = 1; i <= nu; i++) s += L(j * w + i, j * w + i - 1); mu = Math.max(mu, s); } for (let i = 0; i <= nu; i += Math.max(1, nu >> 2)) { let s = 0; for (let j = 1; j <= nv; j++) s += L(j * w + i, (j - 1) * w + i); mv = Math.max(mv, s); } const Sx = mat.userData.uS ? 1 / mat.userData.uS.x : 1; if (o.cu) mu = Math.max(1, Math.round(mu / Sx)) * Sx; if (o.cv) mv = Math.max(1, Math.round(mv / Sx)) * Sx; const a0 = this.R() * 50; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = j * w + i, a = i / nu * mu + a0, b = j / nv * mv + a0; U[k * 2] = o.sw ? b : a; U[k * 2 + 1] = o.sw ? a : b; } }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i, b = a + 1, d = a + w, e = d + 1; if (o.flip) I.push(a, d, b, b, d, e); else I.push(a, b, d, b, e, d); }
    for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, d = I[i + 2] * 3, x1 = P[b] - P[a], y1 = P[b + 1] - P[a + 1], z1 = P[b + 2] - P[a + 2], x2 = P[d] - P[a], y2 = P[d + 1] - P[a + 1], z2 = P[d + 2] - P[a + 2], nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; for (const k of [a, b, d]) { N[k] += nx; N[k + 1] += ny; N[k + 2] += nz; } }
    const J = (a, b) => { for (let e = 0; e < 3; e++) { const s = N[a * 3 + e] + N[b * 3 + e]; N[a * 3 + e] = N[b * 3 + e] = s; } }; if (o.cu) for (let j = 0; j <= nv; j++) J(j * w, j * w + nu); if (o.cv) for (let i = 0; i <= nu; i++) J(i, nv * w + i);
    for (const [e, j] of [[o.pole0, 0], [o.pole1, nv]]) if (e) { const s = [0, 0, 0]; for (let i = 0; i <= nu; i++) for (let k = 0; k < 3; k++) s[k] += N[(j * w + i) * 3 + k]; for (let i = 0; i <= nu; i++) for (let k = 0; k < 3; k++) N[(j * w + i) * 3 + k] = s[k]; }
    for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
    const cf = typeof c === "function" ? (i) => c((i % w) / nu, Math.floor(i / w) / nv, P[i * 3], P[i * 3 + 1], P[i * 3 + 2]) : c; this.add(mat, P, N, U, I, o.m, cf, o.col === "mesh" && !o.lod ? "mesh" : null);
    if (o.col === "mesh" && o.lod) { const t = this.tris; this.proxy(Math.max(3, nu / o.lod | 0), Math.max(2, nv / o.lod | 0), f, mat.userData.tag, o.m); this.tris = t; } return this;
  }
  /* samo trk iz ploskve, z manj trikotniki */
  proxy(nu, nv, f, tag, m) { const q = [0, 0, 0], W = [], M4 = m ? (this.base ? this.base.clone().multiply(m) : m) : this.base; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { f(i / nu, j / nv, q); _p.set(q[0], q[1], q[2]); if (M4) _p.applyMatrix4(M4); W.push([_p.x, _p.y, _p.z]); } const w = nu + 1, T = (a, b, c) => this.S.tri(...W[a], ...W[b], ...W[c], tag, this.so); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i; T(a, a + 1, a + w); T(a + 1, a + w + 1, a + w); } return this; }
  /* vrtenina: prof = [[r, y], …] od spodaj navzgor (za zunanjo stran); ostri robovi pri kotih > 40° */
  lathe(mat, x, y, z, prof, c = "#ffffff", o = {}) {
    const seg = o.seg || Math.round(clamp(8 + Math.max(...prof.map((p) => p[0])) * 1.1, 8, 40)), n = prof.length, P = [], N = [], U = [], I = [], d = []; for (let i = 0; i < n - 1; i++) { const a = prof[i + 1][0] - prof[i][0], b = prof[i + 1][1] - prof[i][1], l = Math.hypot(a, b) || 1; d.push([b / l, -a / l, l]); }
    const rows = []; let v = 0; for (let i = 0; i < n; i++) { const A = d[i - 1], B = d[i]; if (A && B && A[0] * B[0] + A[1] * B[1] < 0.76) { rows.push([prof[i], A, v, false], [prof[i], B, v, true]); } else { const s = A && B ? [A[0] + B[0], A[1] + B[1]] : A || B, l = Math.hypot(s[0], s[1]) || 1; rows.push([prof[i], [s[0] / l, s[1] / l], v, true]); } if (B) v += B[2]; }
    const rm = Math.max(...prof.map((p) => p[0])), Sx = mat.userData.uS ? 1 / mat.userData.uS.x : 1, cu = Math.max(1, Math.round(TAU * rm / Sx)) * Sx, u0 = this.R() * 40; rows.forEach(([p, nn, vv]) => { for (let i = 0; i <= seg; i++) { const a = i / seg * TAU, s = Math.sin(a), q = Math.cos(a); P.push(p[0] * s, p[1], p[0] * q); N.push(nn[0] * s, nn[1], nn[0] * q); const uu = i / seg * cu + u0; if (o.sw === false) U.push(uu, vv + u0); else U.push(vv + u0, uu); } });
    const w = seg + 1; for (let j = 0; j < rows.length - 1; j++) { if (rows[j + 1][0] === rows[j][0]) continue; for (let i = 0; i < seg; i++) { const a = j * w + i, b = a + 1, e = a + w, g = e + 1; I.push(a, b, g, a, g, e); } }
    const cf = o.cf ? (i, X, Y, Z) => o.cf(Y, i % w / seg, X, Z) : c, M4 = TM(x, y, z, o.ry || 0, o.rx || 0, o.rz || 0); this.add(mat, P, N, U, I, M4, cf, o.col === "mesh" ? "mesh" : null);
    if (o.col === undefined || o.col === "cyl") { if (!o.rx && !o.rz) this.scyl(x, y + prof[0][1], z, rm, rm, Math.max(...prof.map((p) => p[1])) - Math.min(...prof.map((p) => p[1])), o.tag || mat.userData.tag); } else if (o.col === "cone") { for (let i = 0; i < n - 1; i++) { const h = prof[i + 1][1] - prof[i][1]; if (h > 0.02) this.scyl(x, y + prof[i][1], z, prof[i][0], prof[i + 1][0], h, o.tag || mat.userData.tag); } } return this;
  }
  /* cev skozi točke (Catmull); r število ali fn(t); trk iz kvadrov */
  tube(mat, pts, r, c = "#ffffff", o = {}) {
    const C = new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), !!o.closed, "centripetal"), L = C.getLength(), rf = typeof r === "function" ? r : () => r, r0 = rf(0.5), n = o.n || clamp(Math.round(L / (r0 * 2.2)), 4, 60), k = o.seg || (r0 < 0.4 ? 5 : r0 < 1.2 ? 7 : 10), F = C.computeFrenetFrames(n, !!o.closed), W = C.getSpacedPoints(n);
    this.grid(mat, k, n, (u, v, q) => { const i = Math.round(v * n), a = -u * TAU, s = Math.sin(a), e = Math.cos(a), R = rf(v), p = W[i], A = F.normals[i], B = F.binormals[i]; q[0] = p.x + (A.x * e + B.x * s) * R; q[1] = p.y + (A.y * e + B.y * s) * R; q[2] = p.z + (A.z * e + B.z * s) * R; }, o.cf ? (u, v) => o.cf(v, u) : c, { cu: true, cv: !!o.closed, sw: true, flip: true });
    if (!o.closed && o.caps !== false) for (const e of [0, 1]) { const p = W[e ? n : 0], t = F.tangents[e ? n : 0].clone().multiplyScalar(e ? 1 : -1), R = rf(e), A = F.normals[e ? n : 0], B = F.binormals[e ? n : 0]; this.grid(mat, k, 2, (u, v, q) => { const a = u * TAU * (e ? 1 : -1), w = R * Math.cos(v * Math.PI / 2), s = Math.sin(a) * w, g = Math.cos(a) * w, h = R * Math.sin(v * Math.PI / 2) * (o.capk ?? 0.7); q[0] = p.x + A.x * g + B.x * s + t.x * h; q[1] = p.y + A.y * g + B.y * s + t.y * h; q[2] = p.z + A.z * g + B.z * s + t.z * h; }, o.cf ? () => o.cf(e, 0) : c, { cu: true, pole1: true }); }
    if (o.col) { const m = Math.max(1, Math.round(n / (o.cn || 2))); for (let i = 0; i < m; i++) { const a = C.getPointAt(i / m), b = C.getPointAt((i + 1) / m), d = b.clone().sub(a), l = d.length(), R = rf((i + 0.5) / m) * 0.92; d.divideScalar(l || 1); this.sbox((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, R * 2, R * 2, l + R * 0.6, Math.atan2(d.x, d.z), -Math.asin(clamp(d.y, -1, 1)), 0, o.tag || mat.userData.tag); } } return this;
  }
  /* blazina: nadelipsoid; e = zaobljenost (0.2 oglata … 1 krogla); y = dno */
  puff(mat, x, y, z, w, h, d, c = "#ffffff", o = {}) {
    const e1 = o.e1 ?? 0.55, e2 = o.e2 ?? 0.35, nu = o.nu || 28, nv = o.nv || 14, pw = (a, e) => Math.sign(a) * Math.abs(a) ** e, wr = o.wr || 0, sd = this.R() * 90; const f = (u, v, q) => { const a = u * TAU, b = (v - 0.5) * Math.PI, cb = pw(Math.cos(b), e1); let X = pw(Math.sin(a), e2) * cb, Y = pw(Math.sin(b), e1), Z = pw(Math.cos(a), e2) * cb; if (o.warp) { q[0] = X; q[1] = Y; q[2] = Z; o.warp(q); X = q[0]; Y = q[1]; Z = q[2]; } const k = wr ? 1 + noise(X * 2.2 + sd, Z * 2.2 + Y, 5) * wr : 1; q[0] = X * w / 2 * k; q[1] = Y * h / 2 * (wr ? 1 + noise(X * 3 + sd, Z * 3, 7) * wr : 1); q[2] = Z * d / 2 * k; };
    return this.grid(mat, nu, nv, f, c, { cu: true, pole0: true, pole1: true, m: TM(x, y + h / 2, z, o.ry || 0, o.rx || 0, o.rz || 0), col: o.col === false ? null : "mesh", lod: o.lod || 2, uv: o.uv });
  }
  /* izrez iz obrisa (x, y točke v nasprotni smeri urinega kazalca), debelina d po z */
  ext(mat, pts, d, c = "#ffffff", o = {}) {
    const sh = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1]))); for (const h of o.holes || []) sh.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], p[1])))); const b = o.b ?? Math.min(0.4, d * 0.2), g = new THREE.ExtrudeGeometry(sh, { depth: d - b * 2, bevelEnabled: b > 0, bevelSize: b * (o.bs ?? 1), bevelOffset: -b * (o.bs ?? 1), bevelThickness: b, bevelSegments: o.bk || 1, curveSegments: 6 }); g.translate(0, 0, b);
    const P = g.attributes.position.array, U = new Float32Array(P.length / 3 * 2), N = g.attributes.normal.array, u0 = this.R() * 60; if (o.uvb) for (let i = 0; i < U.length / 2; i++) { const nz = N[i * 3 + 2], q = o.uvb; if (nz * (q[4] || 1) > 0.6) { U[i * 2] = (P[i * 3] - q[0]) / q[2]; U[i * 2 + 1] = (P[i * 3 + 1] - q[1]) / q[3]; } else { U[i * 2] = U[i * 2 + 1] = 0.004; } } else for (let i = 0; i < U.length / 2; i++) { const a = Math.abs(N[i * 3]), e = Math.abs(N[i * 3 + 1]), z = Math.abs(N[i * 3 + 2]); if (z > a && z > e) { U[i * 2] = P[i * 3]; U[i * 2 + 1] = P[i * 3 + 1]; } else if (a > e) { U[i * 2] = P[i * 3 + 1]; U[i * 2 + 1] = P[i * 3 + 2]; } else { U[i * 2] = P[i * 3]; U[i * 2 + 1] = P[i * 3 + 2]; } if (o.sw) { const t = U[i * 2]; U[i * 2] = U[i * 2 + 1]; U[i * 2 + 1] = t; } U[i * 2] += u0; U[i * 2 + 1] += u0; }
    const n = P.length / 3, I = new Uint32Array(n).map((_, i) => i); this.add(mat, P, N, U, I, o.m, o.cf ? (i, x, y, z) => o.cf(x, y, z) : c, o.col === false ? null : "mesh"); g.dispose(); return this;
  }
  /* zgradi mreže; vsak prostor posebej, da se izven pogleda ne riše */
  build(root) {
    for (const [room, L] of this.m) for (const [mat, b] of L) {
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(b.P.slice(0, b.v * 3), 3)); g.setAttribute("normal", new THREE.BufferAttribute(b.N.slice(0, b.v * 3), 3)); g.setAttribute("uv", new THREE.BufferAttribute(b.U.slice(0, b.v * 2), 2)); g.setAttribute("color", new THREE.BufferAttribute(b.C.slice(0, b.v * 3), 3)); g.setIndex(new THREE.BufferAttribute(b.I.slice(0, b.t), 1)); g.computeBoundingSphere(); g.computeBoundingBox();
      const m = new THREE.Mesh(g, mat); m.name = room; const basic = mat.isMeshBasicMaterial; m.castShadow = !basic && !mat.userData.noShadow && !room.endsWith("~"); m.receiveShadow = !basic; if (mat.transparent) m.renderOrder = 3; m.matrixAutoUpdate = false; root.add(m);
    } this.m.clear();
  }
}
/* ---------- veliko drobnih enakih reči ---------- */
export function many(root, geo, mat, list, o = {}) {   // list: [[x, y, z, ry, s, barva, rx, rz, sy]]
  const im = new THREE.InstancedMesh(geo, mat, list.length), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(); list.forEach((l, i) => { const s = l[4] ?? 1; M4.compose(V(l[0], l[1], l[2]), q.setFromEuler(e.set(l[6] || 0, l[3] || 0, l[7] || 0, "YXZ")), V(s, l[8] ?? s, s)); im.setMatrixAt(i, M4); im.setColorAt(i, c.set(l[5] || "#ffffff")); }); im.castShadow = o.shadow !== false; im.receiveShadow = true; im.computeBoundingSphere(); root.add(im); return im;
}
/* geometrija ene stvari iz gradnika (za many) */
export function geoOf(f, seed = 3) { const b = new Bld(new Solids(), seed); f(b); const out = []; for (const L of b.m.values()) for (const [mat, k] of L) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(k.P.slice(0, k.v * 3), 3)); g.setAttribute("normal", new THREE.BufferAttribute(k.N.slice(0, k.v * 3), 3)); g.setAttribute("uv", new THREE.BufferAttribute(k.U.slice(0, k.v * 2), 2)); g.setAttribute("color", new THREE.BufferAttribute(k.C.slice(0, k.v * 3), 3)); g.setIndex(new THREE.BufferAttribute(k.I.slice(0, k.t), 1)); out.push([mat, g]); } return out; }
export const hex = (c, k = 1) => { _col.set(c); return [_col.r * k, _col.g * k, _col.b * k]; };
export const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export { THREE, TAU, LITE, lerp, clamp, smooth, V, scene, renderer, wind };
