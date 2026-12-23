/* ===========================================================
   ANDREJEV DNEVNIK ŽIVALI — skupni gradniki za morje in džunglo:
   teren, skale s trki, rastje v gručah, talno rastje na grafični
   kartici, svetlobni snopi, meglice, drobci v zraku in kavstike.
   (razred je narejen po vzorcu Savanna iz games/levcek/savanna.js)
   =========================================================== */
import { THREE, TAU, LITE, lerp, clamp, smooth, V, T, M, tex, Batch, TM, wind, THRU, scene } from "../sokol/core.js";
import { World, noise, fbm, sun, sunFar } from "../sokol/world.js";
export { THREE, TAU, LITE, lerp, clamp, smooth, V, T, M, tex, Batch, TM, wind, THRU, scene, World, noise, fbm, sun };

/* ---------- kavstike: svetlobna mreža na vsem, kar osvetli sonce (tudi na živalih) ----------
   čas pride v senčilnik prek sun.shadow.radius (PCFSoft ga ne uporablja): < 10 = izklopljeno */
{
  const K = THREE.ShaderChunk; if (!K.shadowmap_pars_fragment.includes("azvKav")) {
    K.shadowmap_pars_fragment += `\n#if NUM_DIR_LIGHTS > 0
    float azvKn(vec2 q, float t){ vec2 p = mod(q, 6.28318)-250., i = p; float c = 1.; for(int n=0;n<4;n++){ float k = t*(1.-3.5/float(n+1)); i = p+vec2(cos(k-i.x)+sin(k+i.y), sin(k-i.y)+cos(k+i.x)); c += 1./length(vec2(p.x/(sin(i.x+k)/.0052), p.y/(cos(i.y+k)/.0052))); } c = 1.17-pow(c*.25,1.4); return pow(abs(c),7.); }
    float azvKav(vec3 vp){
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
     float r = directionalLightShadows[0].shadowRadius; if(r < 10.) return 1.; mat3 m = mat3(viewMatrix); vec3 w = cameraPosition-vp*m, d = directionalLights[0].direction*m; vec2 q = w.xz-d.xz/max(d.y,.3)*w.y; float t = (r-10.)*.62;
     q += vec2(sin(q.y*.31+t*.3), cos(q.x*.27-t*.24))*.55; float a = azvKn(q*2.5, t), b = azvKn(vec2(q.y,-q.x)*1.45+2.7, t*.83); return mix(1., .5+min(a*2.4+b*1.9, 3.6), exp(-length(vp)*.024));
    #else
     return 1.;
    #endif
    }\n#endif\n`;
    let s = K.lights_fragment_begin; const n = s.length; s = s.replace(/azvSh = receiveShadow \? ([^;]+);/g, "azvSh = receiveShadow ? $1; azvSh *= azvKav(vViewPosition);"); if (s.length === n) console.warn("dnevnik: kavstike"); K.lights_fragment_begin = s;
  }
}
export const caustics = (t) => (sun.shadow.radius = t < 0 ? 1 : 10 + (t % 900));

/* ---------- naključje in šum ---------- */
export function mulb(a) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
export function n3(x, y, z) {
  const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), u = x - a, v = y - b, w = z - c, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v), r = w * w * (3 - 2 * w);
  const l = (k) => lerp(lerp(h3(a, b, c + k), h3(a + 1, b, c + k), p), lerp(h3(a, b + 1, c + k), h3(a + 1, b + 1, c + k), p), q); return lerp(l(0), l(1), r) * 2 - 1;
}
export const ID = new THREE.Matrix4(); const _v = V(0, 0, 0), _c = new THREE.Color(), _d = new THREE.Object3D(), NONE = [];
const colOf = (c, t) => (typeof c === "function" ? c(t) : _c.set(c));

/* mehak šum brez šivov: R, G, B so trije različni vzorci */
export const noiT = (() => { const S = LITE ? 128 : 256, d = new Uint16Array(S * S * 4), h16 = THREE.DataUtils.toHalfFloat, per = (x, y, p, s) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, f = u * u * (3 - 2 * u), g = v * v * (3 - 2 * v), h = (i, j) => h3(((i % p) + p) % p, ((j % p) + p) % p, s); return lerp(lerp(h(a, b), h(a + 1, b), f), lerp(h(a, b + 1), h(a + 1, b + 1), f), g); }; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) for (let c = 0; c < 4; c++) { let v = 0, a = 0.5, p = 6; for (let o = 0; o < 5; o++) { v += per(i / S * p, j / S * p, p, c * 9 + o) * a; a *= 0.52; p *= 2; } d[(j * S + i) * 4 + c] = h16(clamp((v - 0.5) * 1.9 + 0.5, 0, 1)); } const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat, THREE.HalfFloatType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; })();
/* ---------- geometrija ---------- */
/* gladka cev skozi točke; col = barva ali funkcija (t) → THREE.Color; o.cap = zaobljen konec, o.ribs(kot, t) */
export function limb(b, mat, pts, rad, col, seg = 8, k = 3, o = {}) {
  const cv = new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : V(...p)))), n = (pts.length - 1) * k, g = b ? b._g(mat) : { p: [], n: [], u: [], c: [], i: [] }, L = cv.getLength(), o0 = g.p.length / 3, u = V(1, 0, 0), uv = Math.max(1, Math.round(rad[0] * 3)); let row = 0;
  { const d = cv.getTangent(0); if (Math.abs(d.x) > 0.85) u.set(0, 0, 1); }
  const ring = (c, d, r, t, nf) => { u.addScaledVector(d, -u.dot(d)).normalize(); const w = d.clone().cross(u), q = colOf(col, t), cr = q.r, cg = q.g, cb = q.b; for (let j = 0; j <= seg; j++) { const an = j / seg * TAU, rr = r * (o.ribs ? o.ribs(an, t) : 1), x = Math.cos(an), y = Math.sin(an), nx = u.x * x + w.x * y, ny = u.y * x + w.y * y, nz = u.z * x + w.z * y; g.p.push(c.x + nx * rr, c.y + ny * rr, c.z + nz * rr); const s = Math.sqrt(1 - nf * nf); g.n.push(nx * s + d.x * nf, ny * s + d.y * nf, nz * s + d.z * nf); g.u.push(j / seg * uv, t * L * 0.4); g.c.push(cr, cg, cb); } if (row) for (let j = 0; j < seg; j++) { const a = o0 + (row - 1) * (seg + 1) + j, e = a + seg + 1; g.i.push(a, a + 1, e, a + 1, e + 1, e); } row++; };
  let c, d, r; for (let i = 0; i <= n; i++) { const t = i / n, q = t * (rad.length - 1), a = Math.min(rad.length - 2, q | 0); r = lerp(rad[a], rad[a + 1], q - a); c = cv.getPoint(t); d = cv.getTangent(t); ring(c, d, r, t, 0); }
  if (o.cap) { ring(c.clone().addScaledVector(d, r * 0.62), d, r * 0.78, 1, 0.62); ring(c.clone().addScaledVector(d, r), d, r * 0.02, 1, 1); }
  if (o.ribs) smoothN(g, o0, seg, row);
  if (!b) { const q = new THREE.BufferGeometry(); for (const [k2, a, s] of [["position", g.p, 3], ["normal", g.n, 3], ["uv", g.u, 2], ["color", g.c, 3]]) q.setAttribute(k2, new THREE.Float32BufferAttribute(a, s)); q.setIndex(g.i); return q; }
}
/* normale rebraste cevi iz sosednjih točk */
function smoothN(g, o0, seg, rows) { const P = (i, j) => { const q = (o0 + clamp(i, 0, rows - 1) * (seg + 1) + ((j + seg) % seg)) * 3; return [g.p[q], g.p[q + 1], g.p[q + 2]]; }; for (let i = 0; i < rows; i++) for (let j = 0; j <= seg; j++) { const a = P(i, j + 1), b = P(i, j - 1), c = P(i + 1, j), e = P(i - 1, j), x = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], y = [c[0] - e[0], c[1] - e[1], c[2] - e[2]], q = (o0 + i * (seg + 1) + j) * 3; _v.set(x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]).normalize(); if (_v.x * g.n[q] + _v.y * g.n[q + 1] + _v.z * g.n[q + 2] < 0) _v.negate(); g.n[q] = _v.x; g.n[q + 1] = _v.y; g.n[q + 2] = _v.z; } }
/* ploskev iz mreže točk f(u, v) → [x, y, z]; color(u, v) → THREE.Color */
export function sheet(b, mat, nu, nv, f, col, uvf) {
  const g = b._g(mat), o = g.p.length / 3, P = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = f(u, v); P.push(p); g.p.push(...p); const c = typeof col === "function" ? col(u, v) : _c.set(col); g.c.push(c.r, c.g, c.b); if (uvf) g.u.push(...uvf(u, v)); else g.u.push(u, v); }
  const at = (i, j) => P[clamp(j, 0, nv) * (nu + 1) + clamp(i, 0, nu)], A = V(0, 0, 0), B = V(0, 0, 0);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = at(i + 1, j), c = at(i - 1, j), d = at(i, j + 1), e = at(i, j - 1); A.set(a[0] - c[0], a[1] - c[1], a[2] - c[2]); B.set(d[0] - e[0], d[1] - e[1], d[2] - e[2]); A.cross(B).normalize(); g.n.push(A.x || 0, A.y || (A.x || A.z ? 0 : 1), A.z || 0); if (i && j) { const q = o + j * (nu + 1) + i; g.i.push(q - nu - 2, q - nu - 1, q, q - nu - 2, q, q - 1); } }
}
/* list: žila po sredini, rob w(t), upogib; stoji v točki (x, y, z), gleda v smer ya, dvignjen za kot up */
export function leaf(b, mat, x, y, z, ya, up, L, W, o = {}) {
  const sh = o.shape || ((t) => Math.sin(Math.PI * Math.pow(t, 0.75))), n = o.n || 6, dr = o.droop ?? 1.2, fold = o.fold ?? 0.25, c0 = new THREE.Color(o.c0 || "#3f7a2c"), c1 = new THREE.Color(o.c1 || o.c0 || "#5a9a3a"), rib = new THREE.Color(o.rib || "#b7cf7a"), pt = [[0, 0]], cs = Math.sin(ya), cc = Math.cos(ya); let a = up; for (let i = 1; i <= n; i++) { pt.push([pt[i - 1][0] + Math.cos(a) * L / n, pt[i - 1][1] + Math.sin(a) * L / n]); a -= dr / n * (0.5 + i / n); }
  const m = o.m || 4, tw = o.twist || 0; sheet(b, mat, m, n, (u, v) => { const i = Math.round(v * n), p = pt[i], e = (u - 0.5) * 2, w = sh(v) * W * 0.5 * e, a2 = tw * v, wy = Math.abs(e) * Math.abs(w) * fold * 1.6 + (o.wave ? Math.sin(v * 14 + e * 2) * o.wave * Math.abs(e) * W : 0) + Math.sin(a2) * w, wx = Math.cos(a2) * w; return [x + cs * p[0] + cc * wx, y + p[1] + wy, z + cc * p[0] - cs * wx]; }, (u, v) => { const e = Math.abs(u - 0.5) * 2; _c.copy(c0).lerp(c1, v * 0.7 + e * 0.3); if (e < 0.1) _c.lerp(rib, 0.6); return _c; });
  return [x + cs * pt[n][0], y + pt[n][1], z + cc * pt[n][0]];
}
const _nm = V(0, 0, 0);
/* prosojna ploskev z normalo, ki kaže stran od krošnje */
export const card = (b, mat, x, y, z, w, h, rx, ry, rz, c, nx, ny, nz) => { const g = new THREE.PlaneGeometry(w, h); b.geo(mat, g, TM(x, y, z, rx, ry, rz), c); const q = b._g(mat).n; _nm.set(nx, ny, nz).normalize(); for (let i = q.length - 12; i < q.length; i += 3) { q[i] = _nm.x; q[i + 1] = _nm.y; q[i + 2] = _nm.z; } };
const ico = {};
export function icoS(det) {
  if (ico[det]) return ico[det]; const t = (1 + Math.sqrt(5)) / 2, v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((p) => V(...p).normalize());
  let f = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  for (let d = 0; d < det; d++) { const m = new Map(), o = [], mid = (a, b) => { const k = a < b ? a * 65536 + b : b * 65536 + a; let i = m.get(k); if (i === undefined) { i = v.length; v.push(v[a].clone().add(v[b]).normalize()); m.set(k, i); } return i; }; for (let i = 0; i < f.length; i += 3) { const [a, b, c] = [f[i], f[i + 1], f[i + 2]], x = mid(a, b), y = mid(b, c), z = mid(c, a); o.push(a, x, z, b, y, x, c, z, y, x, y, z); } f = o; }
  return ico[det] = { v, f };
}
/* kepa: krogla z obliko f(smer) → polmer ali [x, y, z]; col(smer, r) */
export function lump(b, mat, x, y, z, det, f, col, s = 1) { const { v, f: F } = icoS(det), P = new Float32Array(v.length * 3), C = []; v.forEach((d, i) => { const r = f(d); if (typeof r === "number") P.set([d.x * r * s, d.y * r * s, d.z * r * s], i * 3); else P.set([r[0] * s, r[1] * s, r[2] * s], i * 3); const c = typeof col === "function" ? col(d, r) : _c.set(col); C.push(c.r, c.g, c.b); }); const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.BufferAttribute(P, 3)); q.setIndex(F); q.computeVertexNormals(); const g = b._g(mat), o = g.p.length / 3, N = q.attributes.normal.array; for (let i = 0; i < P.length; i += 3) { g.p.push(P[i] + x, P[i + 1] + y, P[i + 2] + z); g.n.push(N[i], N[i + 1], N[i + 2]); g.u.push(v[i / 3].x, v[i / 3].z); } for (const c of C) g.c.push(c); for (const i of F) g.i.push(o + i); }

/* ---------- materiali ---------- */
export const WPOS = (s, extra = "", body = "") => { s.vertexShader = `varying vec3 vWp, vWn;\n${extra}\n` + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n 
#ifdef USE_INSTANCING
 vWp = (modelMatrix*instanceMatrix*vec4(position,1.)).xyz; vWn = mat3(instanceMatrix)*objectNormal;
#else
 vWp = (modelMatrix*vec4(position,1.)).xyz; vWn = objectNormal;
#endif
 ${body}`); };
export const VCOL = (f) => f.replace("#include <color_fragment>", "diffuseColor.rgb *= clamp(vColor, 0., 2.);");
export const BUMP = (h, k) => `#include <normal_fragment_maps>\n { vec3 px = dFdx(vWp), py = dFdy(vWp), sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), R1 = cross(sy, normal), R2 = cross(normal, sx); float dt = dot(sx, R1)*faceDirection, kk = ${k}/(1.+length(vViewPosition)*.05), h0 = ${h}(vWp), dx = ${h}(vWp+px)-h0, dy = ${h}(vWp+py)-h0; normal = normalize(abs(dt)*normal - sign(dt)*(dx*kk*R1 + dy*kk*R2) + normal*1e-9); }`;
/* skala: tekstura iz treh smeri, razpoke, sledi vode; aM = kako porasla je (mah / rdeče alge) */
export function rockMat(moss, moss2, key, crack = 0.6) {
  const m = new THREE.MeshStandardMaterial({ map: T.rock, vertexColors: true, roughness: 0.94 }), a = new THREE.Color(moss), b = new THREE.Color(moss2); m.customProgramCacheKey = () => "dnskala" + key;
  m.onBeforeCompile = (s) => {
    s.uniforms.turf = { value: T.turf }; s.uniforms.ms = { value: a }; s.uniforms.mt = { value: b }; WPOS(s, "attribute float aM; varying float vM;", "vM = aM;");
    s.fragmentShader = s.fragmentShader.replace("#include <map_pars_fragment>", "#include <map_pars_fragment>\nvarying vec3 vWp, vWn; varying float vM; uniform sampler2D turf; uniform vec3 ms, mt; float rkM = 0.; vec2 rkU(vec3 p){ vec3 a = abs(vWn); return a.y > max(a.x,a.z) ? p.xz : a.x > a.z ? p.zy : p.xy; }\n float rkH(vec3 p){ vec2 u = rkU(p); return mix(texture2D(map, u*.19).g*1.5+texture2D(map, u*.83).g*.38+smoothstep(.0,.09,abs(texture2D(map, u*.071).g-.70))*" + (crack * 0.55).toFixed(2) + ", 1.6+texture2D(turf, u*.55).g*.5, rkM); }\n#define TR(t,k) (texture2D(t, vWp.zy*k).rgb*bw.x+texture2D(t, vWp.xz*k).rgb*bw.y+texture2D(t, vWp.xy*k).rgb*bw.z)\n").replace("#include <map_fragment>", `
    vec3 wn = normalize(vWn), bw = pow(abs(wn), vec3(5.)); bw /= bw.x+bw.y+bw.z;
    vec3 r1 = TR(map,.19), r2 = TR(map,.83), r3 = TR(map,.037), r4 = TR(map,.09).yzx; float l1 = dot(r1, vec3(.34)), l2 = dot(r2, vec3(.34)), l3 = dot(r3, vec3(.34)), l4 = dot(r4, vec3(.34));
    vec3 q = vec3((.2+l1*.72)*(.4+l2*.86)*(.55+l3*.75))*1.42; float ck = smoothstep(.0,.05,abs(texture2D(map, rkU(vWp)*.071).g-.70)); q *= mix(${(1 - crack * 0.5).toFixed(2)},1.,ck); q *= mix(vec3(1.08,.97,.88), vec3(.94,1.,1.04), smoothstep(.55,.8,l3));
    float st = smoothstep(.62,.8, texture2D(map, vec2((vWp.x+vWp.z)*.16, vWp.y*.012)).r); q *= 1.-st*.35*(1.-abs(wn.y)); vec3 cc = diffuseColor.rgb*clamp(vColor,0.,2.)*q;
    rkM = smoothstep(.42,.62, vM*(.72+wn.y*.25)+(l4-.66)*1.1+(l2-.66)*.5); float tf = TR(turf,.55).g; float vl = dot(clamp(vColor,0.,2.), vec3(.4)); vec3 mc = mix(ms, mt, smoothstep(.55,.8,l3*.6+l1*.4))*(.45+tf*1.0)*mix(.45,1.15,clamp(vl,0.,1.)); diffuseColor.rgb = mix(cc, mc, rkM);`).replace("#include <color_fragment>", "").replace("#include <normal_fragment_maps>", BUMP("rkH", (0.03 + crack * 0.07).toFixed(3)));
  }; return m;
}
export const petM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide });
/* lubje brez šivov, z mahom pri tleh */
export const barkT = tex(256, (x, s) => { const R = mulb(12); x.fillStyle = "#a39d94"; x.fillRect(0, 0, s, s); for (let i = 0; i < 520; i++) { const v = 95 + R() * 140 | 0, a = R() * s, b = R() * s, w = 2 + R() * 6, h = 12 + R() * 46, r = (R() - 0.5) * 0.3; x.globalAlpha = 0.18 + R() * 0.4; x.fillStyle = `rgb(${v},${v * 0.96 | 0},${v * 0.9 | 0})`; for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { if (a + dx < -30 || a + dx > s + 30 || b + dy < -40 || b + dy > s + 40) continue; x.beginPath(); x.ellipse(a + dx, b + dy, w / 2, h / 2, r, 0, TAU); x.fill(); } } x.globalAlpha = 1; });
export const barkMat = (moss, h, key) => { const m = new THREE.MeshStandardMaterial({ map: barkT, vertexColors: true, roughness: 0.93 }), a = new THREE.Color(moss); m.customProgramCacheKey = () => "dnlubje" + key; m.onBeforeCompile = (s) => { s.uniforms.turf = { value: T.turf }; s.uniforms.ms = { value: a }; WPOS(s); s.fragmentShader = s.fragmentShader.replace("#include <map_pars_fragment>", "#include <map_pars_fragment>\nvarying vec3 vWp, vWn; uniform sampler2D turf; uniform vec3 ms; float bkM = 0.; float bkH(vec3 p){ vec3 a = abs(vWn); vec2 u = a.x > a.z ? p.zy : p.xy; return texture2D(map, u*vec2(.9,.42)).g*1.3; }\n").replace("#include <map_fragment>", `#include <map_fragment>\n { vec3 wn = normalize(vWn); vec2 u = abs(wn.x) > abs(wn.z) ? vWp.zy : vWp.xy; if(abs(wn.y) > .7) u = vWp.xz; float a = texture2D(turf, u*.6).g, b = texture2D(map, u*.13).g, c = texture2D(map, u*.37+.3).g; bkM = smoothstep(.45,.62, (b-.55)*1.6+(c-.6)*.8+wn.y*.28+.52*exp(-max(vWp.y-1.2,0.)/${h.toFixed(1)})); diffuseColor.rgb *= .7+b*.5; diffuseColor.rgb = mix(diffuseColor.rgb, ms*(.4+a*1.1)/max(vColor,.2), bkM*.88); }`).replace("#include <normal_fragment_maps>", BUMP("bkH", ".05")); }; return m; };
/* prosojno listje z lastno teksturo (senčilnik je od M.leaf iz pogona) */
export const cutM = (t, at = 0.4) => { const m = M.leaf.clone(); t.premultiplyAlpha = true; t.needsUpdate = true; m.map = t; m.alphaTest = at; m.onBeforeCompile = (s) => { M.leaf.onBeforeCompile(s); s.vertexShader = s.vertexShader.replace("vec4 wp = instanceMatrix * vec4(position,1.);", "\n#ifdef USE_INSTANCING\n vec4 wp = instanceMatrix*vec4(position,1.);\n#else\n vec4 wp = vec4(position,1.);\n#endif\n"); }; m.customProgramCacheKey = () => "dnlistje"; return m; };

/* ===========================================================
   POKRAJINA
   =========================================================== */
export class Land extends World {
  /* o.shade(o, x, y, z, ny): o.c barva tal, o.k [pokritost 1, skala, vlaga], o.b pokritost 2, o.h višina rastja; o.land = material tal; o.KIND = rastline */
  makeTerrain() {
    this.plant = []; this.taken = []; this.rk = new Map(); this.ims = []; this.fx = []; this.gcU = { hT: { value: null }, cT: { value: null }, gS: { value: this.size }, gN: { value: this.seg + 1 }, gC: { value: new THREE.Vector3() }, f1: { value: V(0, -99, 0) }, wt: wind };
    const n = this.seg + 1, g = new THREE.PlaneGeometry(this.size, this.size, this.seg, this.seg); g.rotateX(-Math.PI / 2);
    const P = g.attributes.position, K = new Float32Array(P.count * 3), col = new Float32Array(P.count * 3), hf = new Uint16Array(n * n * 4), cf = new Uint16Array(n * n * 4), h16 = THREE.DataUtils.toHalfFloat; for (let i = 0; i < P.count; i++) P.setY(i, this.hs[i]);
    g.computeVertexNormals(); const N = g.attributes.normal, o = this.so = { c: new THREE.Color(), k: [0, 0, 0], b: 0, h: 1 };
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); o.k[0] = o.k[1] = o.k[2] = o.b = 0; o.h = 1; this.shade(o, x, y, z, N.getY(i)); col.set([o.c.r, o.c.g, o.c.b], i * 3); K.set(o.k, i * 3); const st = smooth(0.6, 0.8, N.getY(i)); hf.set([h16(y), h16(o.k[0] * st), h16(o.b * st), h16(o.h)], i * 4); cf.set([h16(o.c.r), h16(o.c.g), h16(o.c.b), h16(1)], i * 4); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("aK", new THREE.BufferAttribute(K, 3)); const m = new THREE.Mesh(g, this.land); m.receiveShadow = true; m.renderOrder = 1; this.root.add(m); this.terrain = m;
    const T2 = (d) => { const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }; this.gcU.hT.value = T2(hf); this.gcU.cT.value = T2(cf);
  }
  at(x, z) { const o = this.so; o.k[0] = o.k[1] = o.k[2] = o.b = 0; o.h = 1; this.shade(o, x, this.H(x, z), z, 1); return o; }

  /* ---- talno rastje, ki sledi kameri: g = geometrija šopa (barva r = višina 0..1), ch = kanal pokritosti (g/b) ---- */
  ground(g, n, D, o) {
    if (LITE) n = n * 0.3 | 0; const R = mulb(n + 3), a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([R() * D, R() * D, R() * TAU, R()], i * 4);
    const q = new THREE.InstancedBufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(g.index); q.setAttribute("aI", new THREE.InstancedBufferAttribute(a, 4)); q.instanceCount = n;
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.rough ?? 0.85, side: THREE.DoubleSide }), U = this.gcU, tip = new THREE.Color(o.tip), low = new THREE.Color(o.low); m.customProgramCacheKey = () => "dntla" + o.key;
    m.onBeforeCompile = (s) => {
      for (const k in U) s.uniforms[k] = U[k]; s.uniforms.tip = { value: tip }; s.uniforms.low = { value: low };
      s.vertexShader = "attribute vec4 aI; uniform sampler2D hT, cT; uniform float gS, gN, wt; uniform vec3 gC, f1, tip, low; vec3 gP, gNn;\n" + s.vertexShader.replace("#include <color_vertex>", `#include <color_vertex>
       { vec2 w0 = aI.xy + ${D.toFixed(1)}*floor((gC.xz-aI.xy)/${D.toFixed(1)}+.5); vec2 tu = ((w0/gS+.5)*(gN-1.)+.5)/gN; vec4 hh = textureLod(hT, tu, 0.); vec3 cc = textureLod(cT, tu, 0.).rgb; float ds = distance(w0, cameraPosition.xz), r1 = fract(aI.z*7.13), r2 = fract(aI.z*3.77);
        float dn = hh.${o.ch}*${(o.den ?? 1).toFixed(2)}*mix(1.,${(o.far ?? 0.35).toFixed(2)},smoothstep(${(D * 0.12).toFixed(1)},${(D * 0.5).toFixed(1)},ds)), sc = clamp((dn-aI.w)*6.,0.,1.)*smoothstep(${(D * 0.56).toFixed(1)},${(D * 0.44).toFixed(1)},distance(w0,gC.xz)); float sz = (.6+r1*.75)*hh.a*sc; if(sc <= 0.) sz = 0.;
        float ca = cos(aI.z), sa = sin(aI.z); mat2 ro = mat2(ca,sa,-sa,ca); vec3 p = position; p.xz = ro*p.xz*(1.+ds*${(o.widen ?? 0.03).toFixed(3)}); p *= sz; float tt = color.r, bk = p.y*p.y*${(o.bend ?? 1).toFixed(2)};
        ${o.sea ? "float ph = wt*1.05+w0.x*.16+w0.y*.11; p.x += (sin(ph)*.55+sin(ph*2.3+w0.y*.7+p.y*2.)*.16)*bk; p.z += (cos(ph*.8+1.)*.32+sin(ph*1.9+r1*5.+p.y*2.4)*.13)*bk;" : "float gu = sin(wt*.7+w0.x*.09+w0.y*.06)*.5+.6, wv = (sin(wt*1.7+w0.x*.35+w0.y*.22+r2)*.5+sin(wt*3.+w0.x*.9+r1*3.)*.2)*gu; p.x += wv*bk*.5; p.z += wv*bk*.3;"}
        vec2 e = w0-f1.xz; float l = length(e), hy = abs(f1.y-hh.r); if(l < 1.1 && hy < 1.4){ float k = 1.-l/1.1; p.xz += e/max(l,.05)*k*tt*.45*sz; p.y *= 1.-k*.4; }
        gP = vec3(w0.x+p.x, hh.r-.03+p.y, w0.y+p.z); gNn = normalize(vec3(ro*normal.xz, normal.y).xzy); 
        vColor = mix(mix(low, cc, .45), mix(tip, cc*1.3, .25), smoothstep(0.,1.,tt))*color.g*(.72+r2*.5)*mix(vec3(1.), vec3(1.25,1.08,.7), step(.8,r1)*.6); }`).replace("#include <beginnormal_vertex>", "vec3 objectNormal = gNn;").replace("#include <begin_vertex>", "vec3 transformed = gP;");
      s.fragmentShader = VCOL(s.fragmentShader.replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace("gl_FrontFacing ? 1.0 : - 1.0", "1.0")).replace("#include <lights_fragment_end>", THRU(o.sea ? ".35" : ".25")));
    };
    const me = new THREE.Mesh(q, m); me.frustumCulled = false; me.receiveShadow = true; me.renderOrder = 0; this.root.add(me); this.own = (this.own || []).concat(m); return me;
  }

  /* ---- trki: krogla skale = mreža višin zgornje in spodnje površine, debla = valji ---- */
  meshSolid(P, I, o) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < P.length; i += 3) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); y0 = Math.min(y0, P[i + 1]); y1 = Math.max(y1, P[i + 1]); z0 = Math.min(z0, P[i + 2]); z1 = Math.max(z1, P[i + 2]); }
    const c = clamp(Math.max(x1 - x0, z1 - z0) / 26, 0.12, 0.42), nx = Math.ceil((x1 - x0) / c) + 1, nz = Math.ceil((z1 - z0) / c) + 1, tp = new Float32Array(nx * nz).fill(-1e9), bt = new Float32Array(nx * nz).fill(1e9);
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, d = I[t + 2] * 3, ax = (P[a] - x0) / c, az = (P[a + 2] - z0) / c, bx = (P[b] - x0) / c, bz = (P[b + 2] - z0) / c, dx = (P[d] - x0) / c, dz = (P[d + 2] - z0) / c, D = (bx - ax) * (dz - az) - (dx - ax) * (bz - az); if (Math.abs(D) < 1e-7) continue;
      for (let j = Math.max(0, Math.ceil(Math.min(az, bz, dz) - 1e-4)); j <= Math.min(nz - 1, Math.max(az, bz, dz) + 1e-4); j++) for (let i = Math.max(0, Math.ceil(Math.min(ax, bx, dx) - 1e-4)); i <= Math.min(nx - 1, Math.max(ax, bx, dx) + 1e-4); i++) { const u = ((i - ax) * (dz - az) - (dx - ax) * (j - az)) / D, v = ((bx - ax) * (j - az) - (i - ax) * (bz - az)) / D; if (u < -1e-3 || v < -1e-3 || u + v > 1.001) continue; const y = P[a + 1] + (P[b + 1] - P[a + 1]) * u + (P[d + 1] - P[a + 1]) * v, k = j * nx + i; if (y > tp[k]) tp[k] = y; if (y < bt[k]) bt[k] = y; }
    }
    return this.solid(x0, y0, z0, x1, y1, z1, Object.assign({ tp, bt, nx, nz, c }, o));
  }
  hf(b, A, x, z) { const u = (x - b.x0) / b.c, v = (z - b.z0) / b.c, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= b.nx - 1 || j >= b.nz - 1) return null; let s = 0, w = 0; for (let e = 0; e < 4; e++) { const h = A[(j + (e >> 1)) * b.nx + i + (e & 1)]; if (Math.abs(h) > 1e8) continue; const k = (e & 1 ? u - i : 1 - u + i) * (e >> 1 ? v - j : 1 - v + j); s += h * k; w += k; } return w > 0.3 ? s / w : null; }
  /* plitvina je meja, razen če je pod nogami most ali kamen */
  ok(x, y, z, r, h) { if (Math.abs(x) > this.size / 2 - 6 || Math.abs(z) > this.size / 2 - 6 || (this.lim && !this.lim(x, z))) return false; if (this.H(x, z) < this.minH && this.floor(x, y + 0.35, z, Math.min(r, 0.3)) < this.minH + 0.3) return false; return !this.hits(x, y, z, r, h); }
  hits(x, y, z, r, h) {
    for (const b of this.near(x, z)) {
      if (b.off || x + r <= b.x0 || x - r >= b.x1 || z + r <= b.z0 || z - r >= b.z1 || y + 0.55 >= b.y1 || y + h <= b.y0) continue;
      if (b.cr) { if (Math.hypot(x - b.cx, z - b.cz) < r + b.cr) return b; continue; } if (!b.tp) return b;
      for (let k = 0; k < 9; k++) { const q = k ? r * 0.92 : 0, X = x + Math.cos(k * TAU / 8) * q, Z = z + Math.sin(k * TAU / 8) * q, t = this.hf(b, b.tp, X, Z); if (t !== null && t > y + 0.55 && this.hf(b, b.bt, X, Z) < y + h) return b; }
    } return null;
  }
  floor(x, y, z, r = 0.3) {
    let g = this.H(x, z); for (const b of this.near(x, z)) {
      if (b.off || x + r <= b.x0 || x - r >= b.x1 || z + r <= b.z0 || z - r >= b.z1) continue;
      if (b.tp) { let t = this.hf(b, b.tp, x, z); if (t === null) for (let k = 0; k < 4; k++) { const q = this.hf(b, b.tp, x + Math.cos(k * TAU / 4) * r * 0.6, z + Math.sin(k * TAU / 4) * r * 0.6); if (q !== null && (t === null || q > t)) t = q; } if (t !== null && t <= y + 0.56 && t > g) g = t; continue; }
      if (b.y1 <= y + 0.56 && b.y1 > g && (!b.cr || Math.hypot(x - b.cx, z - b.cz) < r + b.cr)) g = b.y1;
    } return g;
  }
  ray(o, d, max, glass) {
    let best = max, hit = null; const ix = 1 / (d.x || 1e-9), iy = 1 / (d.y || 1e-9), iz = 1 / (d.z || 1e-9);
    for (const b of this.boxes) {
      if (glass && b.see) continue; const a = (b.x0 - o.x) * ix, a2 = (b.x1 - o.x) * ix, e = (b.z0 - o.z) * iz, e2 = (b.z1 - o.z) * iz, h0 = Math.max(Math.min(a, a2), Math.min(e, e2)), h1 = Math.min(Math.max(a, a2), Math.max(e, e2)); if (h0 > h1 || h1 < 0 || h0 >= best) continue;
      const c = (b.y0 - o.y) * iy, c2 = (b.y1 - o.y) * iy; let t0 = Math.max(h0, Math.min(c, c2)), t1 = Math.min(h1, Math.max(c, c2)); if (t0 > t1 || t1 < 0 || t0 >= best) continue;
      if (b.cr) { const X = o.x - b.cx, Z = o.z - b.cz, A = d.x * d.x + d.z * d.z, B = X * d.x + Z * d.z, C = X * X + Z * Z - b.cr * b.cr, D = B * B - A * C; if (D < 0 || A < 1e-9) continue; const t = (-B - Math.sqrt(D)) / A; if (t < 0 || t >= best || t < t0 - 0.01 || t > t1) continue; best = t; hit = { t, box: b, n: V(X + d.x * t, 0, Z + d.z * t).normalize() }; continue; }
      if (!b.tp) { if (t0 < 0) continue; best = t0; hit = { t: t0, box: b, n: t0 === Math.min(a, a2) ? V(-Math.sign(d.x), 0, 0) : t0 === Math.min(c, c2) ? V(0, -Math.sign(d.y), 0) : V(0, 0, -Math.sign(d.z)) }; continue; }
      t0 = Math.max(0, t0); t1 = Math.min(best, t1); const st = b.c * 0.9, ins = (t) => { const x = o.x + d.x * t, z = o.z + d.z * t, y = o.y + d.y * t, q = this.hf(b, b.tp, x, z); return q !== null && y < q && y > this.hf(b, b.bt, x, z); };
      for (let t = t0; t <= t1; t += st) if (ins(t)) { let u = Math.max(0, t - st), v = t; for (let k = 0; k < 5; k++) { const m = (u + v) / 2; if (ins(m)) v = m; else u = m; } best = v; const x = o.x + d.x * v, z = o.z + d.z * v, q = this.hf(b, b.tp, x, z), G = (X, Z) => this.hf(b, b.tp, X, Z) ?? q - 1; hit = { t: v, box: b, n: V(G(x - 0.2, z) - G(x + 0.2, z), 0.4, G(x, z - 0.2) - G(x, z + 0.2)).normalize() }; break; }
    }
    const B = this.boxes; this.boxes = NONE; const q = super.ray(o, d, best, glass); this.boxes = B; if (q) return q; if (hit) hit.p = V(o.x + d.x * hit.t, o.y + d.y * hit.t, o.z + d.z * hit.t); return hit;
  }

  /* ---- skale ---- */
  stone(x, y, z, sx, sy, sz, o = {}) {
    const sd = o.seed ?? this.rand() * 400, R = mulb(sd * 97 | 0), big = Math.max(sx, sy, sz), { v, f } = icoS(o.det ?? (LITE ? 2 : big > 1.5 ? 4 : big > 0.6 ? 3 : 2)), P = new Float32Array(v.length * 3), e = o.e ?? 2.7, nz = o.nz ?? 1, pl = [];
    for (let k = 0; k < (o.np ?? 6); k++) { const a = R() * TAU, u = R() * 1.7 - 0.75, q = Math.sqrt(Math.max(0, 1 - u * u)); pl.push([Math.cos(a) * q, u, Math.sin(a) * q, 0.68 + R() * 0.26]); } if (o.flat) pl.push([0, 1, 0, o.flat]);
    const m = TM(x, y, z, o.rx || 0, o.ry ?? R() * TAU, o.rz || 0, sx, sy, sz);
    v.forEach((d, i) => { const k = Math.pow(Math.abs(d.x) ** e + Math.abs(d.y) ** e + Math.abs(d.z) ** e, -1 / e); let X = d.x * k, Y = d.y * k, Z = d.z * k; const n = 1 + n3(X * 1.25 + sd, Y * 1.25, Z * 1.25 - sd) * 0.17 * nz + n3(X * 2.9 - sd, Y * 2.9, Z * 2.9) * 0.06 * nz + n3(X * 7 + sd, Y * 9, Z * 7) * 0.018; X *= n; Y *= n; Z *= n; for (const p of pl) { const s = X * p[0] + Y * p[1] + Z * p[2] - p[3]; if (s > 0) { const q = s * (p[1] === 1 ? 0.96 : 0.78); X -= p[0] * q; Y -= p[1] * q; Z -= p[2] * q; } } _v.set(X, Y, Z).applyMatrix4(m); P[i * 3] = _v.x; P[i * 3 + 1] = _v.y; P[i * 3 + 2] = _v.z; });
    return this.addRock(P, f, o, big, x, z);
  }
  /* klesan kamen: kvader z zaobljenimi, okrušenimi robovi; y = spodnja ploskev */
  block(x, y, z, w, h, d, ry = 0, o = {}) {
    const S = [-1, -0.9, 0, 0.9, 1], id = new Map(), P = [], I = [], sd = o.seed ?? this.rand() * 300, m = TM(x, y + h / 2, z, o.rx || 0, ry, o.rz || 0), wr = o.wear ?? 0.05, bv = Math.min(w, h, d) * 0.045 + 0.012;
    const vert = (a, b, c) => { const k = a + "," + b + "," + c; let i = id.get(k); if (i !== undefined) return i; const e = (Math.abs(a) === 1) + (Math.abs(b) === 1) + (Math.abs(c) === 1), q = e > 1 ? bv * (0.6 + 1.6 * Math.max(0, n3(a * w + sd, b * h, c * d) + 0.2)) : 0, X = a * w / 2 - Math.sign(a) * q * (Math.abs(a) === 1), Y = b * h / 2 - Math.sign(b) * q * (Math.abs(b) === 1), Z = c * d / 2 - Math.sign(c) * q * (Math.abs(c) === 1), n = wr * Math.min(1, Math.min(w, h, d)); _v.set(X + n3(X * 1.7 + sd, Y * 1.7, Z * 1.7) * n, Y + n3(X * 1.7, Y * 1.7 + sd, Z * 1.7) * n * 0.6, Z + n3(X * 1.7, Y * 1.7, Z * 1.7 + sd) * n).applyMatrix4(m); i = P.length / 3; P.push(_v.x, _v.y, _v.z); id.set(k, i); return i; };
    const face = (f, flip) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const a = vert(...f(S[i], S[j])), b = vert(...f(S[i + 1], S[j])), c = vert(...f(S[i + 1], S[j + 1])), e = vert(...f(S[i], S[j + 1])); if (flip) I.push(a, c, b, a, e, c); else I.push(a, b, c, a, c, e); } };
    face((u, v) => [1, v, u], true); face((u, v) => [-1, v, u], false); face((u, v) => [u, 1, v], true); face((u, v) => [u, -1, v], false); face((u, v) => [u, v, 1], false); face((u, v) => [u, v, -1], true);
    this.addRock(new Float32Array(P), I, Object.assign({}, o, { solid: false }), Math.max(w, h, d), x, z); if (o.solid === false) return null; const box = Math.abs(Math.sin(ry * 2)) < 0.02 && !o.rx && !o.rz; if (!box) return this.meshSolid(P, I, null); const sw = Math.abs(Math.sin(ry)) > 0.5; const W = sw ? d : w, D = sw ? w : d; return this.solid(x - W / 2, y, z - D / 2, x + W / 2, y + h, z + D / 2);
  }
  /* poljubna trdna geometrija (lok, ladijski trup …) iz materiala skal */
  addRock(P, f, o, big, x, z) {
    const key = Math.round(x / 70) * 100 + Math.round(z / 70); let G = this.rk.get(key); if (!G) this.rk.set(key, G = { p: [], n: [], c: [], m: [], i: [] }); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setIndex(f); g.computeVertexNormals(); const N = g.attributes.normal.array, b0 = G.p.length / 3, t = 0.88 + this.rand() * 0.24, C = new THREE.Color(o.c || this.rockC), mk = o.moss ?? this.mossK ?? 0.5;
    for (let i = 0; i < P.length; i += 3) { const gy = this.H(P[i], P[i + 2]), u = P[i + 1] - gy; let k = t * lerp(0.5, 1, smooth(-0.1, Math.min(1.3, big * 0.7), u)) * lerp(0.62, 1, smooth(-0.9, 0.1, N[i + 1])); if (o.dark) k *= o.dark(P[i], P[i + 1], P[i + 2]); G.p.push(P[i], P[i + 1], P[i + 2]); G.n.push(N[i], N[i + 1], N[i + 2]); G.c.push(C.r * k, C.g * k, C.b * k); G.m.push(clamp(mk + N[i + 1] * 0.45 + n3(P[i] * 0.5, P[i + 1] * 0.5, P[i + 2] * 0.5) * 0.45, 0, 1.3)); }
    for (const i of f) G.i.push(b0 + i); if (o.solid !== false) return this.meshSolid(P, f, o.see ? { see: true } : null);
  }

  /* ---- rastje: [vrsta, x, z, velikost, y?, barva?, zasuk?, nagib?] ---- */
  free(x, z, r) { for (const q of this.taken) if (Math.hypot(x - q[0], z - q[1]) < q[2] + r) return false; for (const q of this.noTree) if (Math.hypot(x - q[0], z - q[1]) < q[2] + r * 0.6) return false; return true; }
  /* prosta pot med točkama */
  lane(a, b, r) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / Math.max(1, r))); for (let i = 0; i <= n; i++) this.clear(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), r); }
  sow(kinds, n, o) { const out = []; if (LITE) n = n * 0.6 | 0; for (let i = 0; i < n * 14 && out.length < n; i++) { const a = this.r(0, TAU), d = Math.sqrt(this.r((o.r0 || 0) ** 2, o.r1 ** 2)), x = (o.x || 0) + Math.cos(a) * d, z = (o.z || 0) + Math.sin(a) * d; if (o.test && !o.test(x, z)) continue; if (!this.free(x, z, o.gap)) continue; if (o.keep !== false) this.taken.push([x, z, o.gap]); const k = kinds[Math.floor(this.rand() * kinds.length)], cs = o.cols && (o.cols[k] || o.cols._); out.push([k, x, z, this.r(...(o.s || [0.85, 1.25])), o.top ? this.floor(x, 99, z, 0.05) : undefined, cs && cs[Math.floor(this.rand() * cs.length)]]); } this.plant.push(...out); return out; }
  raise() {
    const by = new Map(), col = new THREE.Color(), CL = this.cl || 70, info = this.kinds;
    for (const p of this.plant) { const k = p[0], q = info[k] && info[k].cell || CL, id = k + "|" + Math.floor((p[1] + 400) / q) + "|" + Math.floor((p[2] + 400) / q); let l = by.get(id); if (!l) by.set(id, l = []); l.push(p); }
    for (const [id, l] of by) {
      const k = id.split("|")[0], I = info[k] || {}, sets = this.kindGeo(k).map(([m, g]) => { const im = new THREE.InstancedMesh(g, m, l.length); im.userData.shared = true; im.castShadow = !I.noSh; im.receiveShadow = true; im.userData.far = I.far; this.root.add(im); this.ims.push(im); return im; });
      l.forEach(([, x, z, s, yy, c, ry, rx], i) => { const y = yy ?? this.H(x, z), v = this.r(0.84, 1.14); _d.position.set(x, y - (I.sink ?? 0.05) * s, z); _d.rotation.set(rx || 0, ry ?? this.r(0, TAU), 0, "YXZ"); if (yy === undefined && I.tilt) { const e = 0.6; _d.rotation.set((this.H(x, z + e) - this.H(x, z - e)) / (2 * e) * I.tilt, _d.rotation.y, -(this.H(x + e, z) - this.H(x - e, z)) / (2 * e) * I.tilt, "XZY"); } _d.scale.set(s, s * (I.tall ? 1 : this.r(0.9, 1.12)), s); _d.updateMatrix(); if (c) { col.set(c); col.r *= v; col.g *= v; col.b *= v; } else col.setRGB(v * this.r(0.94, 1.08), v, v * this.r(0.88, 1)); for (const im of sets) { im.setMatrixAt(i, _d.matrix); im.setColorAt(i, col); } if (I.r) this.solid(x - I.r * s, y - 1, z - I.r * s, x + I.r * s, y + (I.h || 5) * s, z + I.r * s, { cx: x, cz: z, cr: I.r * s, see: I.r < 1 }); });
      for (const im of sets) im.computeBoundingSphere();
    }
  }
  stepGrass() {}
  /* daljna senčna mapa pokrije ves kraj, zato se osveži le ob večjem premiku ali drugem soncu */
  farShadow(f) { if (!sunFar || !sunFar.shadow.needsUpdate) return; const o = this.fs || (this.fs = { p: V(1e9, 0, 0), d: V(0, 0, 0), t: -9 }); if (Math.hypot(f.x - o.p.x, f.z - o.p.z) < 24 && o.d.distanceToSquared(this.sunDir) < 1e-6 && this.time - o.t < 20) { sunFar.shadow.needsUpdate = false; return; } if (this.time - o.t < 0.2) { sunFar.shadow.needsUpdate = false; return; } o.p.copy(f); o.d.copy(this.sunDir); o.t = this.time; }
  view(i, cam, focus, other) {
    super.view(i, cam, focus, other); this.farShadow(focus); const p = cam.position; cam.getWorldDirection(_v); _v.y = 0; if (_v.lengthSq() > 1e-6) _v.normalize(); this.gcU.gC.value.set(p.x + _v.x * 14, p.y, p.z + _v.z * 14); this.gcU.f1.value.copy(focus);
    for (const o of this.ims) { const f = o.userData.far; if (f) { const s = o.boundingSphere; o.visible = Math.hypot(s.center.x - p.x, s.center.z - p.z) < s.radius + f; } }
    for (const f of this.fx) if (f.view) f.view(cam, focus);
  }
  finish() {
    for (const G of this.rk.values()) { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [["position", G.p, 3], ["normal", G.n, 3], ["color", G.c, 3], ["aM", G.m, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(G.i); const m = new THREE.Mesh(g, this.rockM); m.castShadow = m.receiveShadow = true; this.root.add(m); } this.rk.clear(); this.raise(); super.finish();
  }
  tick(dt) { super.tick(dt); const f = scene.fog && scene.fog.color; for (const x of this.fx) if (x.tick) x.tick(dt, this.time, this); return f; }
  dispose() { super.dispose(); this.gcU.hT.value.dispose(); this.gcU.cT.value.dispose(); (this.own || []).forEach((m) => m.dispose()); }
}
/* vrste rastlin: geometrija se naredi enkrat na nalaganje strani */
export const kindCache = (KIND) => { const G = {}; return (k) => G[k] || (G[k] = (() => { const b = new Batch(); if (!KIND[k]) throw new Error("rastlina " + k); let h = 7; for (const c of k) h = h * 31 + c.charCodeAt(0) | 0; KIND[k](b, mulb(Math.abs(h) % 99991)); return b.geoms(); })()); };

/* ---------- učinki ---------- */
const FOGU = () => ({ fogC: { value: new THREE.Color() }, fogR: { value: new THREE.Vector2(10, 100) }, wt: wind });
const fogTick = (u) => { if (scene.fog) { u.fogC.value.copy(scene.fog.color); u.fogR.value.set(scene.fog.near, scene.fog.far); } };
const OUT = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n";
/* svetlobni snopi: o.list [[x, y, z, širina, dolžina]…] ali o.wrap (polje okoli kamere); y = zgornji konec */
export function shafts(W, o) {
  const n = o.list ? o.list.length : o.n, D = o.wrap || 0, R = mulb(31), a = [], b = []; for (let i = 0; i < n; i++) { const l = o.list ? o.list[i] : [R() * D, o.top, R() * D, 0.7 + R() * R() * 3.6, o.len]; a.push(l[0], l[1], l[2], R()); b.push(l[3], l[4]); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); g.setAttribute("aP", new THREE.InstancedBufferAttribute(new Float32Array(a), 4)); g.setAttribute("aS", new THREE.InstancedBufferAttribute(new Float32Array(b), 2)); g.instanceCount = n;
  const u = Object.assign(FOGU(), { dir: { value: V(0, 1, 0) }, col: { value: new THREE.Color() }, gC: { value: V(0, 0, 0) } });
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: `attribute vec4 aP; attribute vec2 aS; uniform vec3 dir, gC; uniform float wt; varying vec3 vK; varying float vD;
    void main(){ vec3 c = aP.xyz; ${D ? `c.xz += ${D.toFixed(1)}*floor((gC.xz-c.xz)/${D.toFixed(1)}+.5);` : ""} float v = position.y; vec3 p = c-dir*v*aS.y; vec3 s = normalize(cross(dir, cameraPosition-(c-dir*aS.y*.5))); p += s*position.x*aS.x*(.55+v*.6); vD = distance(p, cameraPosition); float e = ${D ? `smoothstep(${(D * 0.5).toFixed(1)}, ${(D * 0.33).toFixed(1)}, distance(c.xz, gC.xz))` : "1."}; vK = vec3(position.x, v, e*(.35+.65*sin(wt*(.25+aP.w*.35)+aP.w*40.)*sin(wt*(.11+aP.w*.2)+aP.w*17.)+.35)); gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec3 vK; varying float vD; uniform vec3 col; uniform vec2 fogR; uniform float wt; void main(){ float x = vK.x, a = 1.-x*x; a *= a*(.72+.28*sin(x*9.+wt*.5+vK.z*8.)*sin(x*4.-wt*.3)); a *= smoothstep(0.,${o.soft ?? ".12"},vK.y)*pow(max(1.-vK.y,0.),${o.fade ?? "1.25"})*max(vK.z,0.)*smoothstep(1.5,9.,vD)*(1.-smoothstep(fogR.y*.45,fogR.y,vD)); gl_FragColor = vec4(col*a, 1.); ${OUT} }` });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 6; W.root.add(me); (W.own = W.own || []).push(m); const k0 = o.k ?? 0.12;
  W.fx.push({ me, u, tick(dt, t, w) { fogTick(u); u.dir.value.copy(w.sunDir); u.col.value.copy(sun.color).multiplyScalar(k0 * Math.min(1, sun.intensity / 3) * (w.shaftK ?? 1)); }, view(c) { u.gC.value.copy(c.position); } }); return me;
}
/* mehke meglice: [[x, y, z, velikost, prosojnost]…], obrnjene proti kameri */
export function puffs(W, list, o = {}) {
  const g = new THREE.InstancedBufferGeometry(), n = list.length; g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); g.setAttribute("aP", new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((l) => l.slice(0, 4))), 4)); g.setAttribute("aQ", new THREE.InstancedBufferAttribute(new Float32Array(list.map((l) => l[4] ?? 0.3)), 1)); g.instanceCount = n;
  const u = Object.assign(FOGU(), { t: { value: T.smoke }, lt: { value: new THREE.Color() } }), rise = o.rise || 0;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: `attribute vec4 aP; attribute float aQ; uniform float wt; varying vec2 vU; varying float vA, vD; void main(){ float q = fract(sin(dot(aP.xz,vec2(12.9,78.2)))*437.5), f = ${rise ? "fract(q*7.+wt*(.16+q*.1))" : "0."}; vec3 c = aP.xyz; c += ${rise ? `vec3(sin(q*40.)*f*1.6, f*${rise.toFixed(1)}, cos(q*51.)*f*1.6+f*1.2)` : "vec3(sin(wt*.06+q*20.)*3., sin(wt*.09+q*9.)*.3, cos(wt*.05+q*33.)*3.)"}; float an = q*6.28+wt*(q-.5)*${rise ? ".5" : ".04"}, s = aP.w*${rise ? "(.45+f*1.1)" : "1."}; vec4 v = viewMatrix*vec4(c,1.); vec2 p = mat2(cos(an),sin(an),-sin(an),cos(an))*position.xy; v.xy += p*s*vec2(1.,${(o.flat ?? 1).toFixed(2)}); vU = position.xy*.5+.5; vD = -v.z; vA = aQ*${rise ? "smoothstep(0.,.15,f)*(1.-f)" : "1."}*smoothstep(${o.nearA ?? "2."},${o.nearB ?? "11."},vD); gl_Position = projectionMatrix*v; }`,
    fragmentShader: `varying vec2 vU; varying float vA, vD; uniform sampler2D t; uniform vec3 lt, fogC; uniform vec2 fogR; void main(){ float a = texture2D(t,vU).a; a *= vA*(1.-smoothstep(fogR.y*.5,fogR.y,vD)); if(a < .004) discard; gl_FragColor = vec4(mix(lt, fogC, smoothstep(fogR.x,fogR.y,vD)), a); ${OUT} }` });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 5; W.root.add(me); (W.own = W.own || []).push(m); W.fx.push({ me, u, tick() { fogTick(u); u.lt.value.copy(scene.fog.color).lerp(_c.copy(sun.color).multiplyScalar(Math.min(1.1, 0.25 * sun.intensity)), o.lit ?? 0.35); } }); return me;
}
/* drobci okoli kamere (plankton, cvetni prah, kresnice): o.D polje, o.H višina, o.size, o.color, o.night (samo ponoči), o.tw utripanje, o.vy */
export function motes(W, n, o) {
  if (LITE) n = n * 0.4 | 0; const R = mulb(n), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([R() * o.D, R() * o.H, R() * o.D], i * 3); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(a, 3));
  const u = Object.assign(FOGU(), { t: { value: o.map || T.dot }, col: { value: new THREE.Color(o.color) }, k: { value: 1 }, h: { value: 900 }, gC: { value: V(0, 0, 0) } }), D = o.D.toFixed(1), H = o.H.toFixed(1);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: o.add === false ? THREE.NormalBlending : THREE.AdditiveBlending, uniforms: u, vertexShader: `uniform float wt, h, k; uniform vec3 gC; uniform vec2 fogR; varying float vA; void main(){ float q = fract(sin(dot(position.xz,vec2(12.9,78.2)))*437.5), q2 = fract(q*91.7); vec3 p = position; p.y += wt*${(o.vy ?? 0.05).toFixed(3)}*(.5+q); p += vec3(sin(wt*(.3+q*.4)+q*30.), sin(wt*(.4+q2*.4)+q2*30.)*.5, cos(wt*(.27+q2*.4)+q*50.))*${(o.dr ?? 0.5).toFixed(2)}; p.xz += ${D}*floor((gC.xz-p.xz)/${D}+.5); ${o.floor !== undefined ? `p.y = ${o.floor.toFixed(1)}+mod(p.y, ${H});` : `p.y += ${H}*floor((gC.y-p.y)/${H}+.5);`} vec4 v = viewMatrix*vec4(p,1.); float d = -v.z; vA = k*(.4+q2*.6)*smoothstep(${(o.D * 0.5).toFixed(1)},${(o.D * 0.3).toFixed(1)},distance(p.xz,gC.xz))*smoothstep(.4,1.6,d)*${o.tw ? `pow(max(0.,sin(wt*(.6+q)+q2*40.)),${o.tw.toFixed(1)})` : "1."}; gl_PointSize = clamp(h*${o.size.toFixed(4)}*(.5+q*.9)/d, 1., 60.); gl_Position = projectionMatrix*v; }`,
    fragmentShader: `uniform sampler2D t; uniform vec3 col; varying float vA; void main(){ vec4 c = texture2D(t, gl_PointCoord); gl_FragColor = vec4(col*c.rgb, c.a*vA); ${OUT} }` });
  const me = new THREE.Points(g, m); me.frustumCulled = false; me.renderOrder = 7; W.root.add(me); (W.own = W.own || []).push(m); W.fx.push({ me, u, tick() { u.k.value = (o.a ?? 1) * (o.night ? W.night : 1); me.visible = u.k.value > 0.01; }, view(c) { u.gC.value.copy(c.position); u.h.value = (window.innerHeight || 900) * 1.1; } }); return me;
}
/* 0 podnevi … 1 ponoči, po svetlosti megle (deluje med prehodi) */
const lum = (c) => c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
export function nightOf(pal) { const a = lum(new THREE.Color(pal.vecer.fog)), b = lum(new THREE.Color(pal.noc.fog)), m = Math.min(a, lum(new THREE.Color(pal.dan.fog))); return () => (scene.fog ? clamp(1 - (lum(scene.fog.color) - b) / Math.max(0.001, (m - b) * 0.8), 0, 1) : 0); }
/* pomožno: dejanje v točki; y = tla (ali podana višina) */
export const actAt = (W, x, z, yaw = 0, y) => ({ x, y: y ?? W.floor(x, 99, z, 0.05), z, yaw });
export const yawTo = (ax, az, bx, bz) => Math.atan2(-(bx - ax), -(bz - az));
