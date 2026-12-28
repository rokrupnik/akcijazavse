/* ===========================================================
   MESAR NA KOLINAH — gradiva za vas: teksture (omet, strešniki, kamen,
   deske, slama, tlak), sneg v senčilniku in drobni gradniki.
   Sneg: snowy(m) doda materialu belino na ploskvah, ki gledajo navzgor;
   moč je skupna (SN), zato se v igri nič ne prevaja znova.
   =========================================================== */
import { THREE, TAU, LITE, lerp, clamp, V, T, M, tex, TM, Batch as Batch0 } from "../sokol/core.js";
import { mulb, landM, farM, rockM, barkM, beechM, birchM, needL, oakL, beechL, smallL, birchL, petM, glossM } from "../dnevnik/w-narava.js";

export const SN = { value: 0 }, NIGHT = { value: 0 };
/* k = delež snega (niz GLSL), lo/hi = naklon, pri katerem se sneg prime */
export function snowy(m, key, k = "1.", lo = 0.42, hi = 0.72) {
  const f = m.onBeforeCompile; m.customProgramCacheKey = () => "kolsneg" + key;
  m.onBeforeCompile = (s, r) => {
    f.call(m, s, r); s.uniforms.snK = SN; s.uniforms.snT = { value: T.ground };
    s.fragmentShader = "uniform float snK; uniform sampler2D snT;\n" + s.fragmentShader.replace("#include <emissivemap_fragment>", `if(snK > .001){ mat3 vm = mat3(viewMatrix); float up = (normal*vm).y; vec3 wq = cameraPosition-vViewPosition*vm; float n1 = texture2D(snT, wq.xz*.09+wq.y*.05).g, n2 = texture2D(snT, wq.xz*.6+wq.y*.3).g, sk = snK*(${k});
      float a = smoothstep(${lo.toFixed(2)}, ${hi.toFixed(2)}, up+(n1-.75)*.5+(n2-.75)*.25)*smoothstep(0.,.35, sk*1.35-(1.-n1)*.9); a = clamp(a*(.35+sk*.75), 0., 1.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86,.90,.96)*(.86+n2*.18), a); roughnessFactor = mix(roughnessFactor, .82, a); metalnessFactor *= 1.-a; }\n#include <emissivemap_fragment>`);
  }; return m;
}
const R0 = mulb(20261);
const rr = (a, b) => a + R0() * (b - a), pk = (a) => a[(R0() * a.length) | 0];
/* risanje čez rob, da se tekstura ponavlja brez šiva */
const wrap = (s, a, b, m, f) => { for (const dx of a < m ? [0, s] : a > s - m ? [0, -s] : [0]) for (const dy of b < m ? [0, s] : b > s - m ? [0, -s] : [0]) f(a + dx, b + dy); };
const blot = (x, s, n, r0, r1, cols, al) => { for (let i = 0; i < n; i++) { const r = rr(r0, r1), c = pk(cols); wrap(s, rr(0, s), rr(0, s), r1, (a, b) => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(${c},${al})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); }); } };
const grain = (x, s, n, al) => { for (let i = 0; i < n; i++) { const v = R0() < 0.5 ? 255 : 0; x.fillStyle = `rgba(${v},${v},${v},${al * R0()})`; x.fillRect(rr(0, s), rr(0, s), 1.2, 1.2); } };
/* normalna mapa iz svetlosti */
export function norm(t, k) {
  if (LITE) return null; const s = Math.min(512, t.image.width), mk = () => { const c = document.createElement("canvas"); c.width = c.height = s; return c; }, c0 = mk(), x0 = c0.getContext("2d"); x0.drawImage(t.image, 0, 0, s, s);
  const p = x0.getImageData(0, 0, s, s).data, h = new Float32Array(s * s); for (let i = 0; i < s * s; i++) h[i] = (p[i * 4] * 0.3 + p[i * 4 + 1] * 0.59 + p[i * 4 + 2] * 0.11) / 255;
  const c = mk(), x = c.getContext("2d"), id = x.createImageData(s, s), d = id.data; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const a = (h[j * s + (i + 1) % s] - h[j * s + (i + s - 1) % s]) * k, b = (h[((j + 1) % s) * s + i] - h[((j + s - 1) % s) * s + i]) * k, l = 1 / Math.hypot(a, b, 1), q = (j * s + i) * 4; d[q] = 128 - a * l * 127; d[q + 1] = 128 + b * l * 127; d[q + 2] = 128 + l * 127; d[q + 3] = 255; }
  x.putImageData(id, 0, 0); const q = new THREE.CanvasTexture(c); q.wrapS = q.wrapT = THREE.RepeatWrapping; q.anisotropy = 8; return q;
}

/* ---------- teksture ---------- */
const plasterT = tex(256, (x, s) => { x.fillStyle = "#ecebe6"; x.fillRect(0, 0, s, s); blot(x, s, 40, 20, 60, ["255,255,255", "190,184,170", "205,200,190"], 0.3); blot(x, s, 14, 8, 26, ["150,140,120"], 0.14); grain(x, s, 9000, 0.12); x.strokeStyle = "rgba(90,84,74,.28)"; x.lineWidth = 0.6; for (let i = 0; i < 5; i++) { let a = rr(20, s - 20), b = rr(20, s - 20), q = rr(0, TAU); x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 9; k++) { q += rr(-0.6, 0.6); a += Math.cos(q) * 6; b += Math.sin(q) * 6; x.lineTo(a, b); } x.stroke(); } });
const stoneT = tex(256, (x, s) => {   /* zid iz lomljenca */
  x.fillStyle = "#a39c8e"; x.fillRect(0, 0, s, s); grain(x, s, 5000, 0.2); const rows = 7, H = s / rows;
  for (let j = 0; j < rows; j++) { const ws = []; let w = 0; while (w < s - 22) { const q = rr(24, 58); ws.push(q); w += q; } const k = s / w; let a = rr(0, 40); for (const q0 of ws) { const q = q0 * k, v = rr(148, 226), warm = rr(-10, 12), pt = []; const cx = a + q / 2, cy = (j + 0.5) * H; for (let i = 0; i < 12; i++) { const an = i / 12 * TAU, c = Math.cos(an), d = Math.sin(an), sq = Math.pow(Math.abs(c) ** 4 + Math.abs(d) ** 4, -0.25); pt.push([c * sq * (q / 2 - 1.7) * rr(0.9, 1), d * sq * (H / 2 - 1.7) * rr(0.88, 1)]); }
      for (const dx of [-s, 0, s]) for (const [o, f] of [[1.6, "rgba(40,34,28,.5)"], [0, `rgb(${v + warm | 0},${v | 0},${v - warm - 8 | 0})`]]) { x.fillStyle = f; x.beginPath(); pt.forEach((p, i) => { const n = pt[(i + 1) % 12], mx = (p[0] + n[0]) / 2, my = (p[1] + n[1]) / 2; if (!i) x.moveTo(cx + dx + (pt[11][0] + p[0]) / 2, cy + o + (pt[11][1] + p[1]) / 2); x.quadraticCurveTo(cx + dx + p[0], cy + o + p[1], cx + dx + mx, cy + o + my); }); x.fill(); } a += q; } }
  blot(x, s, 30, 5, 20, ["90,84,70", "255,250,240"], 0.2); grain(x, s, 5000, 0.16); });
/* bobrovec: zaobljeni strešniki v zamaknjenih vrstah (8 × 8 na 1,44 m) */
const tileT = tex(256, (x, s) => { const n = 8, w = s / n; x.fillStyle = "#6d6d6d"; x.fillRect(0, 0, s, s); for (let j = n; j >= -1; j--) { const y = j * w; for (let i = -1; i <= n; i++) { const X = i * w + (((j + n) % 2) ? w / 2 : 0), q = mulb(((i + n) % n) * 31 + ((j + n) % n) * 7 + 3), v = 176 + q() * 62, h = (q() - 0.5) * 18; const path = (o) => { x.beginPath(); x.moveTo(X + 0.8, y - w); x.lineTo(X + 0.8, y + w * 0.62 + o); x.quadraticCurveTo(X + 1.5, y + w * 1.02 + o, X + w / 2, y + w * 1.08 + o); x.quadraticCurveTo(X + w - 1.5, y + w * 1.02 + o, X + w - 0.8, y + w * 0.62 + o); x.lineTo(X + w - 0.8, y - w); x.closePath(); }; path(3); x.fillStyle = "rgba(20,14,10,.55)"; x.fill(); path(0); const g = x.createLinearGradient(0, y, 0, y + w * 1.1); g.addColorStop(0, `rgb(${v * 0.72 | 0},${v * 0.7 | 0},${v * 0.68 | 0})`); g.addColorStop(0.75, `rgb(${v + h | 0},${v | 0},${v - h | 0})`); g.addColorStop(1, `rgb(${Math.min(255, v + 22) | 0},${v + 16 | 0},${v + 10 | 0})`); x.fillStyle = g; x.fill(); } } blot(x, s, 26, 5, 22, ["60,62,44", "40,40,40"], 0.2); grain(x, s, 6000, 0.13); });
/* pokončne deske */
const plankT = tex(256, (x, s) => { const n = 6, w = s / n; for (let i = 0; i < n; i++) { const v = rr(165, 226); x.fillStyle = `rgb(${v | 0},${v * 0.96 | 0},${v * 0.9 | 0})`; x.fillRect(i * w, 0, w, s); x.lineWidth = 0.9; for (let k = 0; k < 12; k++) { const a = i * w + rr(3, w - 3), d = rr(-2.5, 2.5); x.strokeStyle = `rgba(50,38,26,${rr(0.08, 0.32)})`; x.beginPath(); x.moveTo(a, 0); x.bezierCurveTo(a + d, s * 0.3, a - d, s * 0.7, a, s); x.stroke(); } if (R0() < 0.7) { const a = i * w + w / 2 + rr(-6, 6), b = rr(20, s - 20); x.fillStyle = "rgba(60,40,24,.6)"; x.beginPath(); x.ellipse(a, b, 2.4, 4, 0, 0, TAU); x.fill(); x.strokeStyle = "rgba(60,40,24,.35)"; x.beginPath(); x.ellipse(a, b, 5, 9, 0, 0, TAU); x.stroke(); } x.fillStyle = "rgba(16,10,6,.85)"; x.fillRect(i * w, 0, 2, s); x.fillStyle = "rgba(255,250,240,.2)"; x.fillRect(i * w + 2, 0, 1, s); } blot(x, s, 14, 10, 40, ["70,66,60", "255,255,250"], 0.14); });
const strawT = tex(256, (x, s) => { x.fillStyle = "#b09a64"; x.fillRect(0, 0, s, s); x.lineCap = "round"; for (let i = 0; i < 2600; i++) { const v = lerp(0.78, 1.08, i / 2600) * rr(0.8, 1.1), q = rr(0, TAU), l = rr(10, 34); x.strokeStyle = `rgb(${Math.min(255, 235 * v) | 0},${Math.min(255, 205 * v) | 0},${Math.min(255, 128 * v) | 0})`; x.lineWidth = rr(0.8, 2); wrap(s, rr(0, s), rr(0, s), 36, (a, b) => { x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(q) * l, b + Math.sin(q) * l); x.stroke(); }); } });
/* tlak iz rečnih kamnov */
const cobbleT = tex(256, (x, s) => { x.fillStyle = "#6f695e"; x.fillRect(0, 0, s, s); grain(x, s, 6000, 0.3); const P = [], n = 11; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) P.push([(i + 0.5 + (j % 2) * 0.5 + rr(-0.12, 0.12)) * s / n, (j + 0.5 + rr(-0.12, 0.12)) * s / n]); for (const [a0, b0] of P) { const v = rr(130, 214), r = s / n * rr(0.43, 0.52), e = rr(0.8, 1), q = rr(0, 3), h = rr(-9, 9); wrap(s, a0 % s, b0, 20, (a, b) => { const g = x.createRadialGradient(a - r * 0.25, b - r * 0.3, r * 0.1, a, b, r); g.addColorStop(0, `rgb(${v + 22 + h | 0},${v + 20 | 0},${v + 16 - h | 0})`); g.addColorStop(0.7, `rgb(${v + h | 0},${v | 0},${v - h - 4 | 0})`); g.addColorStop(1, `rgb(${v * 0.55 | 0},${v * 0.54 | 0},${v * 0.52 | 0})`); x.fillStyle = g; x.beginPath(); x.ellipse(a, b, r, r * e, q, 0, TAU); x.fill(); }); } });
const brickT = tex(256, (x, s) => { x.fillStyle = "#b9b0a2"; x.fillRect(0, 0, s, s); const H = s / 12, W = s / 5; for (let j = 0; j < 12; j++) for (let i = -1; i < 5; i++) { const v = mulb(((i + 5) % 5) * 17 + j * 5 + 1)(), c = [170 + v * 60, 88 + v * 40, 62 + v * 26]; x.fillStyle = `rgb(${c.map((q) => q | 0).join()})`; x.beginPath(); x.roundRect(i * W + (j % 2) * W / 2 + 1.3, j * H + 1.3, W - 2.6, H - 2.6, 1.5); x.fill(); } blot(x, s, 20, 6, 24, ["40,30,24", "255,240,220"], 0.16); grain(x, s, 5000, 0.16); });
const checkT = tex(128, (x, s) => { x.fillStyle = "#fbf7ef"; x.fillRect(0, 0, s, s); x.fillStyle = "rgba(200,34,40,.55)"; for (let i = 0; i < 4; i++) { x.fillRect(i * 32, 0, 16, s); x.fillRect(0, i * 32, s, 16); } grain(x, s, 1200, 0.1); });
const asphT = tex(256, (x, s) => { x.fillStyle = "#b4b0a8"; x.fillRect(0, 0, s, s); blot(x, s, 24, 14, 50, ["120,114,104", "220,216,206"], 0.24); for (let i = 0; i < 5200; i++) { const v = rr(90, 235) | 0; x.fillStyle = `rgba(${v},${v},${v * 0.96 | 0},.55)`; x.beginPath(); x.arc(rr(0, s), rr(0, s), rr(0.4, 1.5), 0, TAU); x.fill(); } });
/* okno: šipa z zavesama; ponoči zažari */
const paneT = tex(128, (x, s) => { const g = x.createLinearGradient(0, 0, 0, s); g.addColorStop(0, "#5d7486"); g.addColorStop(1, "#33424e"); x.fillStyle = g; x.fillRect(0, 0, s, s); for (const e of [0, 1]) { x.fillStyle = "#e9e4d8"; x.beginPath(); const X = (v) => (e ? s - v : v); x.moveTo(X(0), 0); x.lineTo(X(s * 0.5), 0); x.quadraticCurveTo(X(s * 0.42), s * 0.5, X(s * 0.2), s * 0.74); x.lineTo(X(s * 0.22), s); x.lineTo(X(0), s); x.fill(); x.strokeStyle = "rgba(120,110,96,.4)"; x.lineWidth = 1.4; for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(X(i * s * 0.08), 0); x.quadraticCurveTo(X(i * s * 0.07), s * 0.5, X(i * s * 0.035), s); x.stroke(); } } });
/* gole vejice */
const twigT = (sd, col, n) => { const t = tex(256, (x, s) => { const R = mulb(sd); x.lineCap = "round"; const br = (a, b, q, l, w, d) => { const e = q + (R() - 0.5) * 0.35, c = a + Math.cos(e) * l, f = b + Math.sin(e) * l, v = 0.75 + R() * 0.5; x.strokeStyle = `rgb(${col.map((k) => Math.min(255, k * v) | 0).join()})`; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + Math.cos(q) * l * 0.5, b + Math.sin(q) * l * 0.5, c, f); x.stroke(); if (d > 0) { br(c, f, e + 0.1, l * 0.8, w * 0.72, d - 1); br(c, f, e + 0.45 + R() * 0.35, l * 0.68, w * 0.6, d - 1); br(a + (c - a) * 0.55, b + (f - b) * 0.55, e - 0.5 - R() * 0.35, l * 0.7, w * 0.6, d - 1); } }; for (let i = 0; i < n; i++) br(s / 2 + (i - (n - 1) / 2) * 10, s - 2, -Math.PI / 2 + (i - (n - 1) / 2) * 0.5, s * 0.22, 5.2, 4); }); return t; };
const twigMat = (t, key) => { const m = M.leaf.clone(); t.premultiplyAlpha = true; t.needsUpdate = true; m.map = t; m.onBeforeCompile = M.leaf.onBeforeCompile; m.alphaTest = 0.3; return snowy(m, key, ".38"); };
export const twigL = twigMat(twigT(7, [150, 124, 100], 3), "vejA"), twigB = twigMat(twigT(19, [158, 128, 112], 4), "vejB");

/* ---------- materiali: S = zunaj (sneg), P = pod streho ---------- */
const mk = (t, s, k, o = {}) => { const m = new THREE.MeshStandardMaterial(Object.assign({ map: t, normalMap: norm(t, k), vertexColors: true, roughness: 0.92 }, o)); m.userData.s = s; m.userData.bev = o.bev; delete m.bev; return m; };
const two = (n, t, s, k, o) => { const a = mk(t, s, k, o), b = a.clone(); b.userData = { ...a.userData }; snowy(a, n === "asph" ? "cesta" : "std", n === "asph" ? "mix(.3, .95, smoothstep(.1, .42, abs(abs(vMapUv.x)-.7)+(n1-.75)*.5))" : "1."); return [n, a, b]; };
const wd = (t) => { const a = M.wood.clone(), b = M.wood.clone(); a.userData = { s: 1.4 }; b.userData = { s: 1.4 }; snowy(a, "std"); return ["wood", a, b]; };
const list = [two("plaster", plasterT, 3, 1.2, {}), two("stone", stoneT, 1.7, 3.2, {}), two("tile", tileT, 1.44, 2.6, { roughness: 0.86 }), two("plank", plankT, 1.2, 2.2, {}), two("straw", strawT, 1.1, 2.4, { roughness: 1 }), two("cobble", cobbleT, 1.9, 2.6, {}), two("brick", brickT, 1.2, 2, {}), two("check", checkT, 0.7, 0.3, {}), two("asph", asphT, 3.2, 0.7, {}), wd()];
export const S = {}, P = {}; for (const [n, a, b] of list) { S[n] = a; P[n] = b; }
S.plaster.userData.bev = P.plaster.userData.bev = S.stone.userData.bev = 0;
const plain = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
S.matte = snowy(plain({ roughness: 0.94 }), "gol"); P.matte = plain({ roughness: 0.94 }); S.iron = snowy(plain({ roughness: 0.52, metalness: 0.7 }), "gol"); P.iron = plain({ roughness: 0.46, metalness: 0.75 }); P.enamel = plain({ roughness: 0.22, metalness: 0.05 }); S.paint = snowy(plain({ roughness: 0.5 }), "gol"); P.paint = plain({ roughness: 0.5 }); S.paint.userData.bev = P.paint.userData.bev = 0;
S.cloth = snowy(M.cloth.clone(), "std"); S.cloth.userData = { s: 1 };
P.water = plain({ roughness: 0.06, metalness: 0.1 }); P.glow = M.glow; P.leaf2 = snowy(plain({ roughness: 0.8, side: THREE.DoubleSide }), "list", ".7");
P.bilka = plain({ roughness: 0.85, side: THREE.DoubleSide }); P.win = plain({ map: paneT, roughness: 0.16, metalness: 0.1, emissiveMap: paneT, emissive: new THREE.Color("#ffab4a"), emissiveIntensity: 0 });
P.fire = plain({ roughness: 1, emissive: new THREE.Color("#ff6a18"), emissiveIntensity: 1.4 });

/* skupna gradiva narave prav tako dobijo sneg (velja samo na tej strani) */
snowy(landM, "tla", "mix(.62, 1.12, clamp(vK.x*1.2,0.,1.))*(1.-vK.z*.85)", 0.3, 0.6); snowy(farM, "dalj", "1.", 0.2, 0.62); snowy(rockM, "skala"); for (const [m, k] of [[barkM, "lub"], [beechM, "lub"], [birchM, "lub"]]) snowy(m, k, ".7");
for (const m of [needL, oakL, beechL, smallL, birchL]) snowy(m, "krosnja", ".8", 0.3, 0.75); snowy(petM, "pet"); snowy(glossM, "sij");

/* gore v daljavi ne izginejo povsem v megli */
{ const f = farM.onBeforeCompile; farM.onBeforeCompile = (s, r) => { f.call(farM, s, r); s.fragmentShader = s.fragmentShader.replace("#include <fog_fragment>", THREE.ShaderChunk.fog_fragment.replace("gl_FragColor.rgb = mix(", "fogFactor *= mix(1., .74, smoothstep(500., 1100., vFogDepth)); gl_FragColor.rgb = mix(")); }; }

/* ---------- gradniki ---------- */
/* letnice lesa naj tečejo vzdolž najdaljše stranice */
const isWood = (m) => m === S.wood || m === P.wood;
export class Batch extends Batch0 { box(mat, x, y, z, w, h, d, c, ry = 0, rx = 0, rz = 0) { if (isWood(mat)) { if (h > w && h >= d) return super.box(mat, x, y, z, h, w, d, c, ry, rx, rz + Math.PI / 2); if (d > w && d > h && !rx && !rz) return super.box(mat, x, y, z, d, h, w, c, ry + Math.PI / 2); } return super.box(mat, x, y, z, w, h, d, c, ry, rx, rz); } }
export const uvScale = (g, k, kv = k) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * k, u.getY(i) * kv); return g; };
/* ploskev iz vrst: row(t) → [A, B] (levi in desni rob pri deležu t od vrha do kapi); vrste so stopničaste kot pravi strešniki */
export function rows(b, mat, row, n, seg, col, o = {}) {
  const Ps = [], N = [], Uv = [], I = [], s = mat.userData.s || 1, c = new THREE.Color(), C = [], th = o.th ?? 0.032, R = mulb(o.seed ?? 5);
  const [a0, b0] = row(0), [a1, b1] = row(1), mid0 = a0.clone().add(b0).multiplyScalar(0.5), mid1 = a1.clone().add(b1).multiplyScalar(0.5), dn = mid1.clone().sub(mid0), L = dn.length(), ax = b1.clone().sub(a1).normalize(), nr = dn.clone().normalize().cross(ax).normalize(); if (nr.y < 0) nr.negate();
  const put = (p, h, d, nx) => { const q = p.clone().addScaledVector(nr, h); Ps.push(q.x, q.y, q.z); N.push(nx.x, nx.y, nx.z); Uv.push(p.clone().sub(mid0).dot(ax) / s, -d / s); };
  const tilt = nr.clone().addScaledVector(dn.clone().normalize(), -0.06).normalize(), lip = dn.clone().normalize().addScaledVector(nr, 0.35).normalize(), flip = nr.dot(ax.clone().cross(dn)) > 0;
  for (let j = 0; j < n; j++) { const t0 = j / n, t1 = (j + 1) / n, [A, B] = row(t0), [E, F] = row(Math.min(1, t1 + (j < n - 1 ? 0.012 : 0))), k = 0.93 + R() * 0.14; c.set(col).multiplyScalar(k); const o0 = Ps.length / 3;
    for (let i = 0; i <= seg; i++) { const u = i / seg, sg = o.sag ? -o.sag * Math.sin(u * Math.PI) * (1 - t0 * 0.6) : 0, p = A.clone().lerp(B, u), q = E.clone().lerp(F, u); p.y += sg; q.y += sg; put(p, 0, t0 * L, tilt); put(q, th, t1 * L, tilt); put(q, th, t1 * L, lip); put(q, -0.012, t1 * L + 0.05, lip); for (let e = 0; e < 4; e++) C.push(c.r, c.g, c.b); }
    for (let i = 0; i < seg; i++) for (const e of [0, 2]) { const p = o0 + i * 4 + e, q = p + 4; flip ? I.push(p, q, p + 1, q, q + 1, p + 1) : I.push(p, p + 1, q, q, p + 1, q + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(Ps, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(Uv, 2)); g.setIndex(I);
  const G = b._g(mat), i0 = G.c.length; b.geo(mat, g, TM(), "#ffffff"); for (let i = 0; i < C.length; i++) G.c[i0 + i] = C[i];
}
/* plošča poljubnega obrisa v ravnini xy, debelina t, tekstura v pravem merilu */
export function slab(b, mat, pts, t, m, col, bev = 0) { const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p))); s.closePath(); const g = new THREE.ExtrudeGeometry(s, bev ? { depth: t, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, steps: 1 } : { depth: t, bevelEnabled: false }); uvScale(g, 1 / (mat.userData.s || 1)); b.geo(mat, g, m, col); }
export const lathe = (b, mat, prof, m, col, seg = 20, us = 1, vs = 1) => { const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), seg); if (us !== 1 || vs !== 1) uvScale(g, us, vs); b.geo(mat, g, m, col); };
export const tube = (b, mat, pts, r, col, seg = 8, n) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), g = new THREE.TubeGeometry(c, n || (pts.length - 1) * 4, r, seg); b.geo(mat, g, TM(), col); };
/* poševna okrogla prečka med dvema točkama */
export const rod = (b, mat, a, e, r0, r1, col, seg = 9) => { const A = V(...a), D = V(...e).sub(A), l = D.length(), g = new THREE.CylinderGeometry(r1, r0, l, seg); g.translate(0, l / 2, 0); uvScale(g, Math.max(1, Math.round(r0 * 8)), l * 0.7); if (isWood(mat)) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i), u.getX(i) * 0.4); } b.geo(mat, g, new THREE.Matrix4().compose(A, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), D.normalize()), V(1, 1, 1)), col); };
/* poševen tram s kvadratnim prerezom */
export const beam = (b, mat, a, e, w, h, col) => { const A = V(...a), E = V(...e), D = E.clone().sub(A), l = D.length(), g = new THREE.BoxGeometry(l, h, w); uvScale(g, l / 1.4, 0.15); const x = D.normalize(), z = V(0, 1, 0); if (Math.abs(x.y) > 0.95) z.set(0, 0, 1); const zz = x.clone().cross(z).normalize(), y = zz.clone().cross(x).normalize(), m = new THREE.Matrix4().makeBasis(x, y, zz); m.setPosition(A.add(E).multiplyScalar(0.5)); b.geo(mat, g, m, col); };
export { mulb, TM, V, THREE, TAU, LITE, lerp, clamp, tex };
