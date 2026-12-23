/* ===========================================================
   LAČNI LEVČEK — živali: gladka koža iz polja razdalj (vse telo je
   ena mreža s kostmi), naslikan kožuh, hoja z nogami na tleh.
   Vse se naredi sproti; geometrija je skupna vsem kopijam iste vrste.
   =========================================================== */
import { THREE, TAU, LITE, rnd, lerp, clamp, smooth, damp, tex, tr } from "../sokol/core.js";

const { sin, cos, abs, min, max, hypot, sqrt, exp, PI, atan2, floor, round } = Math;
const hash = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
/* gladek šum −1..1 */
function n3(x, y, z) {
  const a = floor(x), b = floor(y), c = floor(z), u = x - a, v = y - b, w = z - c, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v), r = w * w * (3 - 2 * w), L = (i, j) => lerp(hash(a, b + i, c + j), hash(a + 1, b + i, c + j), p);
  return lerp(lerp(L(0, 0), L(1, 0), q), lerp(L(0, 1), L(1, 1), q), r) * 2 - 1;
}
/* ponovljiva naključja, da so vse kopije in vsi zagoni enaki */
const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const cols = new Map(), C = (h) => { let c = cols.get(h); if (!c) { const q = new THREE.Color(h); cols.set(h, c = [q.r, q.g, q.b]); } return c; };
const mix = (o, c, k) => { if (k <= 0) return; if (k > 1) k = 1; const q = typeof c === "string" ? C(c) : c; o[0] += (q[0] - o[0]) * k; o[1] += (q[1] - o[1]) * k; o[2] += (q[2] - o[2]) * k; };

/* ===========================================================
   KOŽUH: senčilnik (dlaka v mirujočih koordinatah, vzorec z ostrim
   dlakastim robom, mehak obris) — ena snov na vrsto
   =========================================================== */
/* tekstura: r, g = naklon, b = višina dlake */
function detail(paint, k = 1.6) {
  const s = LITE ? 256 : 512, c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true }); c.width = c.height = s; paint(x, s);
  const id = x.getImageData(0, 0, s, s), d = id.data, h = new Float32Array(s * s); let m = 0; for (let i = 0; i < s * s; i++) m += h[i] = d[i * 4] / 255; m = 0.5 - m / (s * s);
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const q = (j * s + i) * 4; d[q] = clamp(128 + (h[j * s + (i + 1) % s] - h[j * s + (i + s - 1) % s]) * 127 * k, 0, 255); d[q + 1] = clamp(128 + (h[((j + 1) % s) * s + i] - h[((j + s - 1) % s) * s + i]) * 127 * k, 0, 255); d[q + 2] = clamp((h[j * s + i] + m) * 255, 0, 255); d[q + 3] = 255; }
  const t = new THREE.DataTexture(new Uint8Array(d.buffer.slice(0)), s, s); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const wrapd = (s, a, b, r, f) => { for (const dx of a < r ? [0, s] : a > s - r ? [0, -s] : [0]) for (const dy of b < r ? [0, s] : b > s - r ? [0, -s] : [0]) f(a + dx, b + dy); };
const TEX = {
  /* kratka dlaka, poležana v smeri u */
  fur: () => detail((x, s) => { const R = rng(3); x.fillStyle = "#777"; x.fillRect(0, 0, s, s); x.lineCap = "round"; const n = s * 34; for (let i = 0; i < n; i++) { const a = R() * s, b = R() * s, q = (R() - 0.5) * 0.9 + sin(a / s * TAU) * 0.25, l = (0.5 + R()) * s / 24, v = lerp(50, 225, i / n) + (R() - 0.5) * 90 | 0; x.strokeStyle = `rgb(${v},${v},${v})`; x.lineWidth = 0.8 + R() * 1.3; wrapd(s, a, b, 34, (a, b) => { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + cos(q) * l * 0.5, b + sin(q) * l * 0.5 - 1, a + cos(q) * l, b + sin(q) * l + 1); x.stroke(); }); } }),
  /* gube debele kože */
  hide: () => detail((x, s) => { const R = rng(8); x.fillStyle = "#999"; x.fillRect(0, 0, s, s); for (let i = 0; i < 2600; i++) { const v = 110 + R() * 110 | 0; x.fillStyle = `rgba(${v},${v},${v},.5)`; const a = R() * s, b = R() * s, r = 2 + R() * 7; wrapd(s, a, b, 12, (a, b) => { x.beginPath(); x.ellipse(a, b, r * 1.4, r, R() * 3, 0, TAU); x.fill(); }); } for (let i = 0; i < 620; i++) { let a = R() * s, b = R() * s; const q = (i % 3 ? PI / 2 : 0) + (R() - 0.5) * 0.9, l = 14 + R() * 46; x.strokeStyle = `rgba(30,30,30,${0.15 + R() * 0.45})`; x.lineWidth = 0.8 + R() * 1.6; wrapd(s, a, b, 60, (a, b) => { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + cos(q) * l * 0.5 + 5, b + sin(q) * l * 0.5 - 4, a + cos(q) * l, b + sin(q) * l); x.stroke(); }); } }, 1.3),
  /* luske */
  scale: () => detail((x, s) => { const R = rng(5), n = 16, w = s / n; x.fillStyle = "#222"; x.fillRect(0, 0, s, s); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = (i + 0.5 + (j % 2) * 0.5) * w, b = (j + 0.5) * w, v = 150 + R() * 70 | 0, rx = w * (0.42 + R() * 0.07), ry = w * (0.42 + R() * 0.07); wrapd(s, a, b, w, (a, b) => { const g = x.createRadialGradient(a, b, 0, a, b, w * 0.55); g.addColorStop(0, `rgb(${v + 25},${v + 25},${v + 25})`); g.addColorStop(0.7, `rgb(${v},${v},${v})`); g.addColorStop(1, "#444"); x.fillStyle = g; x.beginPath(); x.roundRect(a - rx, b - ry, rx * 2, ry * 2, w * 0.26); x.fill(); }); } }, 1.2),
};
const texs = {};
/* o: t tekstura, s ponovitev na meter, d globina barve, n relief, r hrapavost roba vzorca (m), rim obris, em sijaj */
function furMat(o) {
  const t = o.t || "fur", U = { uF: { value: texs[t] || (texs[t] = TEX[t]()) }, uK: { value: new THREE.Vector4(o.s || 3, o.d ?? 0.55, o.n ?? 0.012, o.r ?? 0.0085) }, uR: { value: new THREE.Vector3(o.rim ?? 0.8, o.em || 0, o.rough ?? 0.86) } };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: o.metal || 0, envMapIntensity: o.env ?? 0.75 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = "attribute vec3 cb; attribute vec4 mt; varying vec3 vCb, vRp, vRn; varying vec4 vMt;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vCb = cb; vMt = mt; vRp = position; vRn = normal;");
    s.fragmentShader = `uniform sampler2D uF; uniform vec4 uK; uniform vec3 uR; varying vec3 vCb, vRp, vRn; varying vec4 vMt;
` + s.fragmentShader.replace("#include <color_fragment>", `
      vec3 fw = pow(abs(normalize(vRn)), vec3(4.)); fw /= fw.x+fw.y+fw.z; vec3 fp = vRp*uK.x; float fl = smoothstep(.3,.7,vMt.w);
      vec4 fA = texture2D(uF, fp.zy), fB = texture2D(uF, vec2(-fp.y, fp.z)), fT = texture2D(uF, fp.zx), fF = texture2D(uF, vec2(-fp.y, fp.x));
      vec2 gA = fA.rg-.5, gB = fB.rg-.5, gT = fT.rg-.5, gF = fF.rg-.5;
      float fh = (fw.x*mix(fA.b,fB.b,fl)+fw.y*fT.b+fw.z*fF.b-.5)*vMt.z;
      vec3 fg = (fw.x*mix(vec3(0.,gA.y,gA.x), vec3(0.,-gB.x,gB.y), fl)+fw.y*vec3(gT.y,0.,gT.x)+fw.z*vec3(gF.y,-gF.x,0.))*vMt.z;
      float pe = max(fwidth(vMt.x)*.7, .0022), pm = smoothstep(-pe, pe, vMt.x+fh*uK.w*2.);
      diffuseColor.rgb *= mix(vColor, vCb, pm)*max(1.+fh*uK.y*2., .05);`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(uR.z, .1, clamp(vMt.y,0.,1.));")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = metalness*(1.-clamp(vMt.y,0.,1.));")
      .replace("#include <normal_fragment_maps>", `{ vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition), px = dFdx(vRp), py = dFdy(vRp); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1)*faceDirection; vec2 dh = vec2(dot(fg,px), dot(fg,py))*uK.z*uK.x*30.;
        vec3 gr = sign(dt)*(dh.x*r1+dh.y*r2); normal = normalize(abs(dt)*normal+gr); }`)
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
      { float rm = 1.-clamp(dot(normalize(vNormal)*faceDirection, normalize(vViewPosition)),0.,1.); rm = rm*rm*rm*uR.x*clamp(vMt.z,0.,1.); reflectedLight.directDiffuse *= 1.+rm; reflectedLight.indirectDiffuse *= 1.+rm*1.3;
        totalEmissiveRadiance += diffuseColor.rgb*(max(vMt.y-1.,0.)+uR.y*(.35+rm*2.)); }`);
  };
  m.customProgramCacheKey = () => "azvkozuh"; return m;
}

/* ===========================================================
   KIPAR: gradniki (zaobljeni stožci, elipsoidi) → zlita gladka koža
   =========================================================== */
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
let LOW = 0;   // 1 = redkejša mreža za daljavo (glej template)
class Skin {
  /* bones: ime: [starš, x, y, z]; ime na R dobi zrcalno kost na L */
  constructor(bones) {
    this.bones = []; this.bi = {}; const add = (n, p, x, y, z) => { this.bi[n] = this.bones.length; this.bones.push({ n, p: p === null ? -1 : this.bi[p], x, y, z }); };
    for (const [n, [p, x, y, z]] of Object.entries(bones)) { add(n, p, x, y, z); if (n.endsWith("R")) add(n.slice(0, -1) + "L", p && p.endsWith("R") ? p.slice(0, -1) + "L" : p, -x, y, z); }
    this.P = []; this.chains = []; this.ci = {}; this.o = { p: [], n: [], a: [], b: [], m: [], si: [], sw: [], i: [] }; this.sig = 0.035; this.paint = null; this.scale = 1;
  }
  bone(n) { const b = this.bones[this.bi[n]]; return V3(b.x, b.y, b.z); }
  /* veriga kosti: [ime, širina prehoda] …; end = konec zadnje kosti */
  chain(name, list, end, mirror) {
    const mk = (nm, side) => { const L = list.map(([n, w]) => ({ b: this.bi[n.endsWith("R") && side < 0 ? n.slice(0, -1) + "L" : n], w: w || 0.05 })), at = (i) => { if (i >= L.length) return V3(end[0] * side, end[1], end[2]); const b = this.bones[L[i].b]; return V3(b.x, b.y, b.z); };
      L.forEach((l, i) => { l.p = at(i); const nx = at(i + 1).sub(l.p).normalize(); l.d = i ? l.p.clone().sub(at(i - 1)).normalize().add(nx).normalize() : nx; }); this.ci[nm] = this.chains.length; this.chains.push({ n: nm, L }); };
    if (mirror) { mk(name + "R", 1); mk(name + "L", -1); } else mk(name, 1);
  }
  _pr(ch, o, x, k, fn) {   /* zrcaljenje: kar ni na sredini, nastane na obeh straneh */
    if (this.ci[ch] === undefined) ch += "R"; const both = ch.endsWith("R") || x; const g = o.g || 0, sg = o.sig || this.sig, sub = !!o.sub, one = (s) => { const c = this.ci[ch.endsWith("R") && s < 0 ? ch.slice(0, -1) + "L" : ch]; if (c === undefined) throw Error("veriga " + ch); this.P.push({ c, k, g, sg, sub, f: fn(s) }); };
    one(o.one || 1); if (both && !o.one) one(-1);
  }
  /* zaobljen stožec A–B; sx = sploščenost po x */
  rc(ch, A, B, r1, r2, k = 0.04, o = {}) {
    const sx = o.sx || 1, [ax, ay, az] = A, [bx, by, bz] = B;
    this._pr(ch, o, ax || bx, k, (s) => {
      const X = ax * s / sx, dx = bx * s / sx - X, dy = by - ay, dz = bz - az, l2 = dx * dx + dy * dy + dz * dz || 1e-9, rr = r1 - r2, a2 = max(l2 - rr * rr, 1e-9), il = 1 / l2, m = min(1, sx);
      return (x, y, z) => { x = x / sx - X; y -= ay; z -= az; const t = x * dx + y * dy + z * dz, w = t - l2, qx = x * l2 - dx * t, qy = y * l2 - dy * t, qz = z * l2 - dz * t, x2 = qx * qx + qy * qy + qz * qz, y2 = t * t * l2, z2 = w * w * l2, kk = Math.sign(rr) * rr * rr * x2;
        if (Math.sign(w) * a2 * z2 > kk) return (sqrt(x2 + z2) * il - r2) * m; if (Math.sign(t) * a2 * y2 < kk) return (sqrt(x2 + y2) * il - r1) * m; return ((sqrt(x2 * a2 * il) + t * rr) * il - r1) * m; };
    }); return this;
  }
  /* elipsoid, rot = [okoli x, okoli y, okoli z] */
  el(ch, P, R, k = 0.04, o = {}) {
    const [px, py, pz] = P, [rx, ry, rz] = R, rt = o.rot || [0, 0, 0];
    this._pr(ch, o, px, k, (s) => { const e = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rt[0], rt[1] * s, rt[2] * s, "YXZ")).elements, X = px * s;
      return (x, y, z) => { x -= X; y -= py; z -= pz; const a = (x * e[0] + y * e[1] + z * e[2]) / rx, b = (x * e[4] + y * e[5] + z * e[6]) / ry, c = (x * e[8] + y * e[9] + z * e[10]) / rz, k0 = sqrt(a * a + b * b + c * c), k1 = sqrt(a * a / (rx * rx) + b * b / (ry * ry) + c * c / (rz * rz)); return k1 < 1e-6 ? -min(rx, ry, rz) : k0 * (k0 - 1) / k1; }; }); return this;
  }
  field(L, x, y, z) {
    let d = 1e9; for (let i = 0; i < L.length; i++) { const q = L[i], e = q.f(x, y, z), k = q.k; if (q.sub) { const h = max(k - abs(d + e), 0) / k; d = max(d, -e) + h * h * k * 0.25; } else { const h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k * 0.25; } } return d;
  }
  /* uteži kosti v točki; vrne [[kost, utež] ×4] in prevladujočo verigo */
  weights(x, y, z, g = 0, L = this.P) {
    const cw = new Map(); let dm = 1e9; const ds = []; for (const q of L) { if (q.sub || q.g !== g) continue; const d = q.f(x, y, z); ds.push([q, d]); if (d < dm) dm = d; }
    let bc = 0, bw = -1; for (const [q, d] of ds) { const w = exp(-(d - dm) / q.sg); if (w > (cw.get(q.c) || 0.03)) cw.set(q.c, w); } let s = 0; for (const [c, w] of cw) { s += w; if (w > bw) { bw = w; bc = c; } }
    const w = new Map(); for (const [c, k0] of cw) { const l = this.chains[c].L; let k = k0 / s; for (let i = l.length - 1; i > 0; i--) { const J = l[i], t = smooth(-1, 1, ((x - J.p.x) * J.d.x + (y - J.p.y) * J.d.y + (z - J.p.z) * J.d.z) / J.w); if (t > 0) { w.set(J.b, (w.get(J.b) || 0) + k * t); k *= 1 - t; } } w.set(l[0].b, (w.get(l[0].b) || 0) + k); }
    const r = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), q = r.reduce((a, b) => a + b[1], 0); for (const e of r) e[1] /= q; while (r.length < 4) r.push([0, 0]); this.cw = {}; for (const [c, k] of cw) this.cw[this.chains[c].n] = k / s; return [r, this.chains[bc].n];
  }
  _v(x, y, z, nx, ny, nz, a, b, f, gl, fu, lg, W) { const o = this.o; o.p.push(x, y, z); o.n.push(nx, ny, nz); o.a.push(a[0], a[1], a[2]); o.b.push(b[0], b[1], b[2]); o.m.push(f, gl, fu, lg); for (const [i, w] of W) { o.si.push(i); o.sw.push(w); } return o.p.length / 3 - 1; }
  /* mreža v kvadru [x0,y0,z0,x1,y1,z1] s celico c (število ali [x,y,z]); sosednji kvadri se malo prekrivajo na isti ploskvi */
  mesh(B, c, g = 0) {
    const ce = (Array.isArray(c) ? c : [c, c, c]).map((v) => v * (LITE ? 1.4 : 1) * (LOW ? (LITE ? 1.25 : 1.6) : 1) * (this.q || 1)), e0 = LOW || LITE ? 0.7 : 0.15; B = B.map((v, i) => v + (i < 3 ? -e0 : e0) * ce[i % 3]);   // večje celice rabijo več prekrivanja, da ni rež
    const ax = [0, 1, 2].map((i) => { const n = Math.ceil((B[i + 3] - B[i]) / ce[i]) + 1, q = (B[i + 3] - B[i]) / (n - 1); return Array.from({ length: n }, (_, j) => B[i] + j * q); }), [X, Y, Z] = ax, nx = X.length, ny = Y.length, nz = Z.length, F = new Float32Array(nx * ny * nz), G = this.P.filter((q) => q.g === g), S = 4, km = max(...G.map((q) => q.k));
    for (let k = 0; k < nz; k += S) for (let j = 0; j < ny; j += S) for (let i = 0; i < nx; i += S) {
      const i1 = min(i + S, nx) - 1, j1 = min(j + S, ny) - 1, k1 = min(k + S, nz) - 1, cx = (X[i] + X[i1]) / 2, cy = (Y[j] + Y[j1]) / 2, cz = (Z[k] + Z[k1]) / 2, r = hypot(X[i1] - cx, Y[j1] - cy, Z[k1] - cz) + ce[0], ds = G.map((q) => q.f(cx, cy, cz)), d = this.field(G, cx, cy, cz);
      const far = abs(d) > r * 1.7, L = far ? null : G.filter((q, n) => (q.sub ? ds[n] < r * 1.7 + q.k : ds[n] < d + r * 3.4 + km)); for (let c3 = k; c3 <= k1; c3++) for (let c2 = j; c2 <= j1; c2++) for (let c1 = i; c1 <= i1; c1++) F[(c3 * ny + c2) * nx + c1] = far ? d : this.field(L, X[c1], Y[c2], Z[c3]);
    }
    const id = new Int32Array(nx * ny * nz).fill(-1), at = (i, j, k) => (k * ny + j) * nx + i, E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], f = new Float32Array(8), oi = this.o.i, h = 0.0012 * this.scale, w = { a: [0, 0, 0], b: [0, 0, 0], f: -1, gl: 0, fu: 1, lg: 0 };
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let m = 0; for (let q = 0; q < 8; q++) { f[q] = F[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (f[q] < 0) m |= 1 << q; } if (!m || m === 255) continue;
      let sx = 0, sy = 0, sz = 0, n = 0; for (const [a, b] of E) if ((f[a] < 0) !== (f[b] < 0)) { const t = f[a] / (f[a] - f[b]); sx += lerp(X[i + (a & 1)], X[i + (b & 1)], t); sy += lerp(Y[j + (a >> 1 & 1)], Y[j + (b >> 1 & 1)], t); sz += lerp(Z[k + (a >> 2)], Z[k + (b >> 2)], t); n++; }
      let x = sx / n, y = sy / n, z = sz / n; const all = G.map((q) => q.f(x, y, z)), dm = min(...all.filter((_, q) => !G[q].sub)), L = G.filter((q, e) => all[e] < (q.sub ? q.k + ce[0] * 3 : dm + km + ce[0] * 3)); let gx, gy, gz, gl;
      for (let t = 0; t < 3; t++) { gx = this.field(L, x + h, y, z) - this.field(L, x - h, y, z); gy = this.field(L, x, y + h, z) - this.field(L, x, y - h, z); gz = this.field(L, x, y, z + h) - this.field(L, x, y, z - h); gl = hypot(gx, gy, gz) || 1; if (t < 2) { const d = clamp(this.field(L, x, y, z) * 2 * h / gl, -ce[0], ce[0]); x -= gx / gl * d; y -= gy / gl * d; z -= gz / gl * d; } }
      gx /= gl; gy /= gl; gz /= gl; const [W, ch] = this.weights(x, y, z, g, L); w.f = -1; w.gl = 0; w.fu = 1; w.lg = 0; w.g = g; this.paint(w, x, y, z, gx, gy, gz, ch, this.cw); id[at(i, j, k)] = this._v(x, y, z, gx, gy, gz, w.a, w.b, w.f, w.gl, w.fu, w.lg, W);
    }
    const P = this.o.p, dd = (a, b) => (P[a * 3] - P[b * 3]) ** 2 + (P[a * 3 + 1] - P[b * 3 + 1]) ** 2 + (P[a * 3 + 2] - P[b * 3 + 2]) ** 2, quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (fl) { const t = b; b = d; d = t; } if (dd(a, c) < dd(b, d)) oi.push(a, b, c, a, c, d); else oi.push(a, b, d, b, c, d); };
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const s = F[at(i, j, k)] < 0;
      if (i < nx - 1 && j && k && s !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
      if (j < ny - 1 && i && k && s !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
      if (k < nz - 1 && i && j && s !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s); }
    return this;
  }
  /* točka na koži od O v smeri D (od zunaj proti notranjosti) */
  hit(O, D, g = 0) { const L = this.P.filter((q) => q.g === g), p = V3(...O), d = V3(...D).normalize(); for (let i = 0; i < 80; i++) { const f = this.field(L, p.x, p.y, p.z); if (f < 0.0004) break; p.addScaledVector(d, f * 0.7); } return p; }
  nrm(p, g = 0) { const L = this.P.filter((q) => q.g === g), h = 0.002 * this.scale, f = (x, y, z) => this.field(L, x, y, z); return V3(f(p.x + h, p.y, p.z) - f(p.x - h, p.y, p.z), f(p.x, p.y + h, p.z) - f(p.x, p.y - h, p.z), f(p.x, p.y, p.z + h) - f(p.x, p.y, p.z - h)).normalize(); }
  /* tog dodatek na kosti; col = barva ali f(p) → barva */
  add(geo, M4, bone, col, o = {}) {
    const P = geo.attributes.position, N = geo.attributes.normal, W = Array.isArray(bone) ? bone : [[this.bi[bone], 1], [0, 0], [0, 0], [0, 0]], q = V3(), n = V3(), nm = new THREE.Matrix3().getNormalMatrix(M4), b0 = this.o.p.length / 3, fl = M4.determinant() < 0;
    for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i); const c = typeof col === "function" ? col(q, i) : col, a = typeof c === "string" ? C(c) : c; q.applyMatrix4(M4); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this._v(q.x, q.y, q.z, n.x, n.y, n.z, a, a, -1, o.gl || 0, o.fu || 0, o.lg || 0, W); }
    const I = geo.index ? geo.index.array : Array.from({ length: P.count }, (_, i) => i); for (let i = 0; i < I.length; i += 3) this.o.i.push(b0 + I[i], b0 + I[fl ? i + 2 : i + 1], b0 + I[fl ? i + 1 : i + 2]); geo.dispose(); return this;
  }
  /* cev / dlaka / rog po krivulji: pts [V3…], rad(t), cn(t) barva, flat = sploščenost, up = smer debeline */
  tube(pts, rad, col, bone, o = {}) {
    const n = LOW ? Math.ceil((o.n || pts.length - 1) * 0.6) : o.n || pts.length - 1, s = LOW ? max(3, (o.seg || 6) - 2) : o.seg || 6, cv = pts.length > 2 ? new THREE.CatmullRomCurve3(pts) : new THREE.LineCurve3(...pts), W = Array.isArray(bone) ? bone : [[this.bi[bone], 1], [0, 0], [0, 0], [0, 0]], up = o.up || V3(0, 1, 0), T = V3(), A = V3(), B = V3(), q = V3(), m = V3(), b0 = this.o.p.length / 3, fl = o.flat || 1;
    for (let i = 0; i <= n; i++) { const t = i / n, p = cv.getPoint(t); cv.getTangent(t, T); A.crossVectors(T, up); if (A.lengthSq() < 0.02) A.crossVectors(T, abs(T.z) < 0.9 ? V3(0, 0, 1) : V3(1, 0, 0)); A.normalize(); B.crossVectors(A, T).normalize(); const r = max(rad(t), 1e-5), c0 = typeof col === "function" ? col(t) : col, c = typeof c0 === "string" ? C(c0) : c0, w = o.w ? o.w(t, p) : W;
      for (let k = 0; k < s; k++) { const a = k / s * TAU; m.copy(A).multiplyScalar(cos(a)).addScaledVector(B, sin(a) * fl); q.copy(p).addScaledVector(m, r); m.copy(A).multiplyScalar(cos(a) * fl).addScaledVector(B, sin(a)).normalize(); if (o.sn) m.lerp(o.sn, o.sk ?? 0.7).normalize(); this._v(q.x, q.y, q.z, m.x, m.y, m.z, c, c, -1, o.gl || 0, o.fu ?? 0, o.lg || 0, w); } }
    const I = this.o.i; for (let i = 0; i < n; i++) for (let k = 0; k < s; k++) { const a = b0 + i * s + k, b = b0 + i * s + (k + 1) % s; I.push(a, b, a + s, b, b + s, a + s); } for (let k = 1; k < s - 1; k++) { I.push(b0, b0 + k + 1, b0 + k); const e = b0 + n * s; I.push(e, e + k, e + k + 1); } return this;
  }
  /* pramen dlake: iz kože v točki p, smer d, dolžina, širina, barvi korena in konice */
  thin() { return LOW && (this.lk = (this.lk || 0) + 1) % 2; }   // v daljavi pol manj pramenov, zato pa širših
  lock(p, d, len, wd, c0, c1, o = {}) {
    if (this.thin()) return this; if (LOW) wd *= 1.5;
    const nr = o.nr || this.nrm(p), W = o.W || this.weights(p.x, p.y, p.z)[0], dr = o.dr ?? 0.25, a = p.clone().addScaledVector(nr, -wd * 0.4), b = a.clone().addScaledVector(d, len * 0.55).addScaledVector(nr, len * (o.puff ?? 0.1)), e = a.clone().addScaledVector(d, len); e.y -= len * dr; const A = typeof c0 === "string" ? C(c0) : c0, B = typeof c1 === "string" ? C(c1) : c1;
    return this.tube([a, b, e], (t) => wd * (t < 0.25 ? 0.75 + t : 1) * (1 - t ** 1.35 * 0.985), (t) => { const q = [A[0], A[1], A[2]]; mix(q, B, t * 1.1 - 0.1); return q; }, W, { n: 4, seg: 5, flat: o.flat ?? 0.45, up: nr, fu: 1, sn: nr, sk: 0.6, lg: o.lg || 0 });
  }
  earAt(p) { return this.weights(p.x, p.y, p.z)[1].startsWith("ear"); }
  /* pramen, ki leži na koži: sledi ploskvi, konica se dvigne za lift */
  lay(p, d, len, wd, c0, c1, o = {}) {
    if (this.thin()) return this; if (LOW) wd *= 1.5;
    const L = this.G0 || (this.G0 = this.P.filter((q) => q.g === 0)), W = o.W || this.weights(p.x, p.y, p.z)[0], lf = o.lift ?? wd, off = this.field(L, p.x, p.y, p.z), A = typeof c0 === "string" ? C(c0) : c0, B = typeof c1 === "string" ? C(c1) : c1, n0 = this.nrm(p), go = (q, n) => { const t = d.clone().addScaledVector(n, -d.dot(n)).normalize(), e = q.clone().addScaledVector(t, len * 0.5); for (let i = 0; i < 3; i++) { const f = this.field(L, e.x, e.y, e.z), v = this.nrm(e); if (v.lengthSq() > 0.5) e.addScaledVector(v, -clamp(f, -len * 0.3, len * 0.3)); } return e; };
    if (!(off < 0.03)) return this;   // žarek je zgrešil telo
    const m = go(p, n0), n1 = this.nrm(m), e = go(m, n1), n2 = this.nrm(e); return this.tube([p.clone().addScaledVector(n0, -wd * 0.45), m.addScaledVector(n1, wd * 0.12 + lf * 0.3), e.addScaledVector(n2, lf)], (t) => wd * (0.7 + min(t, 0.3)) * (1 - t ** 1.7 * 0.97), (t) => { const q = [A[0], A[1], A[2]]; mix(q, B, t * 1.15 - 0.1); return q; }, W, { n: LITE ? 3 : o.n || 4, seg: LITE ? 4 : 5, flat: o.flat ?? 0.4, up: n1, fu: 1, sn: n1, sk: 0.55, lg: o.lg || 0 });
  }
  /* barva kože v točki, za dlake iste barve */
  sample(p) { const [, ch] = this.weights(p.x, p.y, p.z), n = this.nrm(p), w = { a: [0, 0, 0], b: [0, 0, 0], f: -1, gl: 0, fu: 1, lg: 0, g: 0 }; this.paint(w, p.x, p.y, p.z, n.x, n.y, n.z, ch, this.cw); return [...(w.f > 0 ? w.b : w.a)]; }
  geometry() {
    const o = this.o, g = new THREE.BufferGeometry(), F = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); F("position", o.p, 3); F("normal", o.n, 3); F("color", o.a, 3); F("cb", o.b, 3); F("mt", o.m, 4); F("skinWeight", o.sw, 4); g.setAttribute("skinIndex", new THREE.Uint8BufferAttribute(o.si, 4)); g.setIndex(o.i);
    g.computeBoundingSphere(); return g;
  }
}
/* oko z očesno odprtino, šarenico, zenico in odsevom; gleda v smer dir */
function eye(S, bone, p, dir, r, o) {
  const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dir), M4 = (s, off = 0) => new THREE.Matrix4().compose(p.clone().addScaledVector(dir, off), q, V3(s, s, s)), up = V3(0, 1, 0).addScaledVector(dir, -dir.y).normalize(), sd = V3().crossVectors(dir, up);
  const ring = (a0, a1, n) => new THREE.SphereGeometry(1, LOW ? 9 : LITE ? 14 : 22, LOW ? min(n, 2) : n, 0, TAU, a0, a1 - a0), pu = o.pu ?? 0.42, ir = o.ir ?? 0.92, A = C(o.c), D = C(o.c2);
  S.add(ring(0, pu, 2), M4(r), bone, "#0b0705", { gl: 1 });
  S.add(ring(pu, ir, 5), M4(r), bone, (v) => { const t = clamp((Math.acos(clamp(v.y, -1, 1)) - pu) / (ir - pu), 0, 1), c = [A[0], A[1], A[2]]; mix(c, D, smooth(0.45, 1, t) * 0.9 + (t < 0.05 ? 0.4 : 0)); return c; }, { gl: 1 });
  S.add(ring(ir, 1.75, 4), M4(r), bone, (v) => (Math.acos(clamp(v.y, -1, 1)) < ir + 0.12 ? "#2a1608" : o.w || "#f4ecdf"), { gl: 1 });
  const hl = (a, b, s) => { const n = dir.clone().addScaledVector(up, a).addScaledVector(sd, b).normalize(); S.add(new THREE.SphereGeometry(1, 10, 6), new THREE.Matrix4().compose(p.clone().addScaledVector(n, r * 0.975), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), n), V3(s, s * 0.3, s).multiplyScalar(r)), bone, "#ffffff", { gl: 1.7 }); };
  hl(0.42, -0.3, 0.21); hl(-0.32, 0.3, 0.1);
}
/* veka: kapica na svoji kosti, ki se zavrti čez oko */
function lid(S, bone, p, dir, r, c, rim) {
  const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, -1), V3(dir.x, 0, dir.z).normalize()), g = new THREE.SphereGeometry(r, LOW ? 9 : 20, LOW ? 6 : 14, 0, TAU, 0, PI * 0.5), A = typeof c === "string" ? C(c) : c, B = C(rim || "#24130a");
  S.add(g, new THREE.Matrix4().compose(p, q, V3(1, 1, 1)), bone, (v) => (v.y < r * 0.1 || (v.y > r * 0.36 && v.y < r * 0.6) ? B : A), { fu: 0.5 });   // drugi temni pas je črta trepalnic: vidi se le, ko oko spi
}

/* ===========================================================
   MAČKE: levček, levinja, tigrček, beli tiger, mama levinja, Radža
   =========================================================== */
/* mere v metrih pri višini pleč 0.72; [mladič, odrasel] */
const CATP = {
  pel: [[0.585, 0.29], [0.595, 0.39]], sp1: [[0.6, 0.07], [0.62, 0.12]], chest: [[0.585, -0.16], [0.61, -0.17]], nk1: [[0.64, -0.33], [0.65, -0.39]], head: [[0.785, -0.44], [0.765, -0.555]], hc: [[0.872, -0.535], [0.822, -0.66]],
  sh: [[0.10, 0.535, -0.25], [0.10, 0.54, -0.31]], elb: [[0.118, 0.345, -0.165], [0.112, 0.365, -0.215]], wr: [[0.112, 0.112, -0.215], [0.105, 0.105, -0.262]], fp: [[0.112, 0.042, -0.25], [0.105, 0.034, -0.295]],
  hip: [[0.088, 0.55, 0.30], [0.09, 0.57, 0.42]], kn: [[0.118, 0.36, 0.17], [0.118, 0.375, 0.29]], hk: [[0.105, 0.17, 0.375], [0.1, 0.185, 0.52]], hp: [[0.108, 0.042, 0.325], [0.103, 0.034, 0.468]],
  t: [[0.615, 0.45], [0.63, 0.575]], tl: [0.134, 0.165], hs: [1.26, 0.93], ml: [0, 0.9], es: [0.0625, 0.039], ear: [0.079, 0.06], paw: [1.14, 0.88], leg: [1.12, 0.92],
};
const COAT = {
  lev: { top: "#b97024", side: "#d68d38", low: "#f0cf98", face: "#fbe2b6", dark: "#6a3c18", tip: "#4a2812", ear: "#5a3418", eye: "#f0a51c", eye2: "#7a3c08", nose: "#8f4a3c", spot: "#b06f2a", mane: ["#a85e1e", "#e39b3c"] },
  levinja: { top: "#d6934f", side: "#eab170", low: "#fde5c0", face: "#ffecd0", dark: "#8a5a34", tip: "#5a331c", ear: "#6b4429", eye: "#8fc23c", eye2: "#2f5a14", nose: "#d97c80", spot: "#cc9257", lash: 1 },
  tiger: { top: "#d9661a", side: "#ee8426", low: "#ffe9cc", face: "#fff1dc", dark: "#1b110d", tip: "#1b110d", ear: "#1b110d", eye: "#f2b21e", eye2: "#7d5a06", nose: "#e08478", stripe: 1 },
  beli: { top: "#cfd3d8", side: "#dedfde", low: "#ece4d8", face: "#efe8dc", dark: "#2b2b33", tip: "#2b2b33", ear: "#2b2b33", eye: "#4fc3f5", eye2: "#0f4f9a", nose: "#eb9a9c", stripe: 0.86 },
  mama: { top: "#bb7f3c", side: "#d29d5a", low: "#f3dfb8", face: "#f7e6c6", dark: "#6a4322", tip: "#3b2212", ear: "#3b2415", eye: "#dba028", eye2: "#6b3d08", nose: "#8a4a40" },
  raja: { top: "#c9540f", side: "#e2701a", low: "#fff0da", face: "#fff6e8", dark: "#140c0a", tip: "#140c0a", ear: "#140c0a", eye: "#c9e03a", eye2: "#4d6a08", nose: "#c96a62", stripe: 1.12, torn: 1, ruff: 1 },
};
function catSkin(coat, age, o = {}) {
  const Q = COAT[coat], L = (k) => { const [a, b] = CATP[k]; return Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], age)) : lerp(a, b, age); }, P2 = (k) => [0, ...L(k)];
  const pel = P2("pel"), sp1 = P2("sp1"), ch = P2("chest"), nk = P2("nk1"), hd = P2("head"), hc = P2("hc"), sh = L("sh"), elb = L("elb"), wr = L("wr"), fp = L("fp"), hip = L("hip"), kn = L("kn"), hk = L("hk"), hp = L("hp"), t0 = P2("t"), tl = L("tl"), H = L("hs"), ml = L("ml"), ER = L("ear"), er = L("es"), pw = L("paw"), lg = L("leg");
  const h = (x, y, z) => [x * H, hc[1] + y * H, hc[2] + z * H];   // glava v svojih merah
  const tp = [t0]; { let a = -0.55, p = t0; for (let i = 0; i < 6; i++) { p = [0, p[1] + sin(a) * tl, p[2] + cos(a) * tl]; tp.push(p); a += [-0.35, 0.0, 0.25, 0.4, 0.4, 0.3][i]; } }
  let cav = null; const eR = h(0.071, 0.012, -0.115), jw = h(0, -0.062, -0.02), eaR = h(0.098, 0.1, 0.01);
  const S = new Skin({ root: [null, 0, 0, 0], pel: ["root", ...pel], sp1: ["pel", ...sp1], chest: ["sp1", ...ch], nk1: ["chest", ...nk], head: ["nk1", ...hd], jaw: ["head", ...jw], tng: ["jaw", ...h(0, -0.08, -0.08)], earR: ["head", ...eaR], lidR: ["head", ...eR],
    t1: ["pel", ...tp[0]], t2: ["t1", ...tp[1]], t3: ["t2", ...tp[2]], t4: ["t3", ...tp[3]], t5: ["t4", ...tp[4]], t6: ["t5", ...tp[5]],
    fAR: ["chest", ...sh], fBR: ["fAR", ...elb], fCR: ["fBR", ...wr], fDR: ["fCR", ...fp], hAR: ["pel", ...hip], hBR: ["hAR", ...kn], hCR: ["hBR", ...hk], hDR: ["hCR", ...hp] });
  S.chain("body", [["pel"], ["sp1", 0.14], ["chest", 0.13], ["nk1", 0.09], ["head", 0.06]], hc); S.chain("head", [["head"]], hc); S.chain("ear", [["earR"]], h(0.12, 0.2, 0), 1); S.chain("jaw", [["jaw"]], h(0, -0.1, -0.2)); S.chain("tng", [["jaw"], ["tng", 0.02 * H]], h(0, -0.09, -0.2));
  S.chain("tail", [["t1"], ...[2, 3, 4, 5, 6].map((i) => ["t" + i, tl * 0.48])], tp[6]); S.chain("fl", [["fAR"], ["fBR", 0.06], ["fCR", 0.03], ["fDR", 0.022]], [fp[0], 0.03, fp[2] - 0.08], 1); S.chain("hl", [["hAR"], ["hBR", 0.075], ["hCR", 0.03], ["hDR", 0.022]], [hp[0], 0.03, hp[2] - 0.08], 1);
  /* trup */
  const fat = lerp(1.13, 1.08, age);
  S.el("body", [0, ch[1] - 0.045, ch[2] - 0.035], [0.148 * fat, lerp(0.195, 0.222, age), 0.2], 0.05).rc("body", [0, ch[1] - 0.045, ch[2] + 0.02], [0, pel[1] - 0.03, pel[2] - 0.06], lerp(0.182, 0.186, age), lerp(0.166, 0.15, age), 0.08, { sx: 0.94 }).el("body", [0, pel[1] - 0.025, pel[2] + 0.01], [0.146, 0.16, 0.17], 0.08);
  S.rc("body", [0, nk[1] - 0.06, nk[2] + 0.03], [0, hd[1] - 0.005, hd[2] + 0.0], lerp(0.142, 0.168, age), lerp(0.125, 0.13, age), 0.1);
  S.el("body", [0.06, ch[1] + 0.085, ch[2] - 0.05], [0.055, 0.05, 0.12], 0.07, { rot: [0.25, 0, 0] });   // lopatici
  /* glava */
  S.el("head", h(0, 0, 0), [0.15 * H, 0.135 * H, 0.142 * H], 0.05).el("head", h(0, 0.042, -0.055), [0.115 * H, 0.088 * H, 0.09 * H], 0.05 * H).el("head", h(0.082, -0.048, -0.045), [0.078 * H, 0.074 * H, 0.085 * H], 0.05 * H);
  S.el("head", h(0, -0.04, -0.125 - 0.02 * ml), [0.078 * H, 0.058 * H, (0.08 + 0.03 * ml) * H], 0.04 * H).el("head", h(0.034, -0.056, -0.176 - 0.045 * ml), [0.046 * H, 0.037 * H, 0.043 * H], 0.022 * H).rc("head", h(0, 0.03, -0.115), h(0, -0.012, -0.19 - 0.045 * ml), 0.042 * H, 0.027 * H, 0.03 * H);
  S.el("head", h(0.066, 0.058, -0.105), [0.034 * H, 0.018 * H, 0.03 * H], 0.03 * H, { rot: [0.2, 0, 0.15] });   // obrvi
  if (Q.ruff) S.el("head", h(0.115, -0.07, -0.0), [0.06 * H, 0.1 * H, 0.06 * H], 0.05 * H);
  S.el("head", h(0.078, 0.012, -0.14), [0.026 * H, 0.024 * H, 0.03 * H], 0.02 * H, { sub: 1 });   // očesni jamici
  S.rc("head", h(0, -0.112, -0.078), h(0, -0.113, -0.165 - 0.045 * ml), 0.026 * H, 0.03 * H, 0.012 * H, { sub: 1 }); cav = S.P[S.P.length - 1].f;   // ustna votlina
  /* ušesa: skodelici */
  S.el("ear", h(0.112, 0.128, 0.012), [ER, ER * 1.05, 0.04], 0.022, { rot: [0, -0.35, -0.42], sig: 0.012 }).el("ear", h(0.114, 0.138, -0.0225 - 0.012 / H), [ER * 0.7, ER * 0.74, 0.034], 0.01, { rot: [0, -0.35, -0.42], sub: 1 });
  if (Q.torn) S.el("earR", h(0.182, 0.17, 0.0), [0.022, 0.03, 0.06], 0.004, { sub: 1, one: 1, rot: [0, 0, 0.9] });   // raztrgan uhelj
  /* spodnja čeljust in jezik */
  S.rc("jaw", h(0, -0.09, -0.05), h(0, -0.097, -0.15 - 0.042 * ml), 0.047 * H, 0.0345 * H, 0.02 * H, { g: 1 }).rc("jaw", h(0, -0.045, -0.05), h(0, -0.05, -0.26), 0.026 * H, 0.03 * H, 0.012 * H, { g: 1, sub: 1 });
  S.rc("tng", h(0, -0.079, -0.03), h(0, -0.081, -0.155 - 0.04 * ml), 0.022 * H, 0.018 * H, 0.01, { g: 2, sx: 1.2 });
  /* noge */
  S.el("fl", [sh[0] - 0.008, sh[1] - 0.01, sh[2] + 0.03], [0.062 * lg, 0.125, 0.09], 0.07, { rot: [-0.3, 0, 0], sig: 0.05 }).rc("fl", sh, elb, 0.075 * lg, 0.055 * lg, 0.05).rc("fl", elb, wr, 0.054 * lg, 0.043 * lg, 0.03).rc("fl", wr, fp, 0.043 * lg, 0.04 * pw, 0.03);
  S.el("hl", [hip[0] + 0.004, hip[1] - 0.05, hip[2] - 0.01], [0.075 * lg, 0.155, 0.125], 0.07, { rot: [0.35, 0, 0], sig: 0.055 }).rc("hl", [hip[0], hip[1] - 0.06, hip[2]], kn, 0.09 * lg, 0.06 * lg, 0.05).rc("hl", kn, hk, 0.058 * lg, 0.036 * lg, 0.035).rc("hl", hk, hp, 0.036 * lg, 0.036 * pw, 0.025);
  /* tace s prsti */
  for (const [c, p] of [["fl", fp], ["hl", hp]]) { const z = p[2], q = pw * (c === "fl" ? 1.06 : 0.98); S.el(c, [p[0], 0.036 * q, z - 0.012], [0.055 * q, 0.036 * q, 0.062 * q], 0.03); [-1.5, -0.5, 0.5, 1.5].forEach((i) => S.el(c, [p[0] + i * 0.026 * q, 0.027 * q, z - (abs(i) > 1 ? 0.056 : 0.073) * q], [0.0155 * q, 0.0265 * q, 0.027 * q], 0.007)); }
  /* blazina grive */
  let mf = null; if (Q.mane) { const i0 = S.P.length; S.el("body", h(0, 0.0, 0.085), [0.158 * H, 0.15 * H, 0.075 * H], 0.05).rc("body", [0, hd[1] - 0.02, hd[2] + 0.06], [0, ch[1] + 0.045, ch[2] - 0.03], 0.158, 0.11, 0.07); const G = S.P.slice(i0); mf = (x, y, z) => min(...G.map((q) => q.f(x, y, z))); }
  /* rep */
  const tcv = new THREE.CatmullRomCurve3(tp.map((p) => V3(...p))); for (let i = 0; i < 6; i++) { const r = (j) => [0.036, 0.029, 0.0265, 0.025, 0.025, 0.027, 0.02][j] * lerp(1, 0.9, age); for (const u of [0, 0.5]) { const a = tcv.getPoint((i + u) / 6), b = tcv.getPoint((i + u + 0.5) / 6); S.rc("tail", [0, a.y, a.z], [0, b.y, b.z], lerp(r(i), r(i + 1), u), lerp(r(i), r(i + 1), u + 0.5), i || u ? 0.006 : 0.05, { sig: 0.02 }); } }
  if (!Q.stripe) S.el("tail", tp[6], [0.04, 0.04, 0.055], 0.03);

  const eD = V3(0.36, 0.04, -1).normalize(), eC = S.hit([eR[0] + eD.x * 0.3, eR[1] + eD.y * 0.3, eR[2] + eD.z * 0.3], [-eD.x, -eD.y, -eD.z]).addScaledVector(eD, -er * 0.44);   // sredina očesa
  /* ---- barve ---- */
  const legN = { flR: 1, flL: 1, hlR: 1, hlL: 1 };
  S.paint = (o, x, y, z, nx, ny, nz, c, cw) => {
    const ax = abs(x), a = o.a, X = ax / H, Y = (y - hc[1]) / H, Z = (z - hc[2]) / H, leg = (cw.flR || 0) + (cw.flL || 0) + (cw.hlR || 0) + (cw.hlL || 0), hw = c === "head" || c.startsWith("ear") || (c === "body" && z < hd[2] - 0.02) ? 1 : 0, w1 = n3(x * 9, y * 9, z * 9), w2 = n3(x * 26 + 7, y * 26, z * 26); o.lg = leg;
    if (o.g === 2) { a.splice(0, 3, ...C("#e8737c")); mix(a, "#c94f5e", smooth(0.006, 0, ax)); o.fu = 0; o.gl = 0.45; o.b = a; return; }
    a.splice(0, 3, ...C(Q.side)); const bt = pel[1] - 0.02;
    if (o.g === 1) { a.splice(0, 3, ...C(Q.face)); const in0 = smooth(0.2, 0.7, ny); mix(a, "#5e1f24", in0); mix(a, "#2a1210", smooth(0.02, 0.4, ny) * (1 - in0) * 0.8); o.fu = 1 - in0; o.gl = in0 * 0.4; o.b = a; return; }
    mix(a, Q.top, smooth(0.0, 0.17, y - bt + w1 * 0.03) * 0.95); if (c === "tail") mix(a, Q.top, 0.6);
    if (!hw && c !== "tail") { mix(a, Q.low, smooth(0.35, -0.55, ny + w1 * 0.25) * smooth(0.02, -0.12, y - bt) * (1 - leg)); }
    if (c === "body") mix(a, Q.low, smooth(0, -0.55, nz * 0.75 + ny * 0.65 + w1 * 0.12) * smooth(ch[2] - 0.02, ch[2] - 0.14, z) * (Q.stripe ? 0.95 : 0.62));
    if (leg > 0.3) { const inn = smooth(0.15, 0.75, -nx * Math.sign(x)); mix(a, Q.low, inn * (Q.stripe ? 0.85 : 0.5) * leg * smooth(0.58, 0.45, y)); mix(a, Q.low, smooth(0.13, 0.03, y + w2 * 0.02) * 0.55); }
    if (hw) {   /* obraz */
      mix(a, Q.top, smooth(-0.02, 0.1, Y) * 0.5); mix(a, Q.face, smooth(0.078, 0.055, hypot(X * 0.9, (Y + 0.055) * 1.25)) * smooth(-0.1, -0.14, Z)); if (c === "head") mix(a, Q.face, smooth(-0.065, -0.1, Y + w1 * 0.015) * smooth(0.06, -0.02, Z) * smooth(0.35, 0, ny)); mix(a, Q.face, smooth(0.04, 0.024, hypot(X - 0.066, (Y - 0.062) * 1.5)) * smooth(-0.06, -0.09, Z) * (Q.stripe ? 0.9 : 0.5)); mix(a, Q.face, smooth(0.05, 0.02, hypot(X - 0.075, (Y + 0.03) * 1.2)) * 0.75 * smooth(-0.06, -0.09, Z)); if (Q.stripe) { mix(a, Q.face, smooth(0.1, 0.135, X) * smooth(0.05, 0.0, Y) * 0.85); mix(a, Q.face, smooth(-0.015, -0.04, Y) * smooth(0.03, -0.02, Z)); }
      const li = smooth(0.0045, 0.0015, abs(X)) * smooth(-0.03, -0.045, Y) * smooth(-0.14, -0.17, Z); mix(a, "#5a3024", li * 0.8); if (Z < 0.02 && X < 0.05 && Y < -0.04) { const k = smooth(0.0045 * H, 0.0015 * H, abs(cav(x, y, z))); mix(a, "#4a1a1e", k); o.fu = 1 - k; o.gl = k * 0.3; }
      const ys = -0.0865 + 8 * max(0, X - 0.012) ** 2, sm = Z < -0.05 && X < 0.088 ? 0.0036 * smooth(0.09, 0.055, X) - abs(Y - ys) / max(0.35, sqrt(1 - ny * ny)) - smooth(-0.86, -0.97, ny) * 0.03 : -1; o.sm = sm;
      mix(a, "#24130a", smooth(er * 1.17, er * 1.08, hypot(ax - eC.x, y - eC.y, z - eC.z)) * 0.85 * smooth(-0.05, -0.08, Z));
      if (c.startsWith("ear")) { const bk = smooth(0.1, 0.5, nz), fr = smooth(-0.1, -0.5, nz) * smooth(0.1, 0.13, Y); mix(a, Q.ear, bk * (Q.stripe ? 1 : 0.85)); if (Q.stripe) mix(a, "#ffffff", bk * smooth(0.028, 0.02, hypot(X - 0.125, Y - 0.145))); mix(a, "#e9b7a0", fr * 0.6); mix(a, Q.face, fr * 0.3); }
    }
    let mk = 0; if (mf && !c.startsWith("ear")) { mk = smooth(0.012, 0.004, mf(x, y, z) + w2 * 0.004) * smooth(0.02, 0.05, Z); const st = n3(x * 44, y * 44, z * 9), g = [...C(Q.mane[0])]; mix(g, "#7a3e12", smooth(0, -0.6, st) * 0.8); mix(g, Q.mane[1], smooth(0, 0.6, st) * 0.7); mix(a, g, mk); }
    mix(a, w1 > 0 ? "#ffffff" : "#5a3010", abs(w1) * 0.05); o.b = C(Q.dark); let f = -1; if (!hw) o.sm = -1;
    if (Q.stripe) {   /* tigrove proge: polje v metrih do roba, ostri rob naredi senčilnik */
      const sk = Q.stripe, bar = (s, per, w) => { const q = s / per, d = abs(q - floor(q) - 0.5); return [(w - d) * per, floor(q)]; }; const wb = n3(x * 5 + 3, y * 7, z * 5) * 0.03 + w2 * 0.006;
      if (c === "tail") { const s = z * 0.75 - y * 0.9; f = bar(s + wb * 0.4, 0.085, 0.27 * sk)[0]; if (tp[5][2] < z) f = max(f, z - tp[5][2]); }
      else if (hw && !c.startsWith("ear")) {
        const Yt = Y - 0.055, top = smooth(-0.02, 0.03, Yt), [g1] = bar(hypot(X * 0.75, 1) * 0 + Y + X * 0.55 - Z * 0.75 + wb * 0.2, 0.05, 0.17 * sk * smooth(0.0, 0.05, X + Z * 0.3 + 0.09));
        const [g2] = bar(Z - 5 * (Y + 0.03) ** 2 + wb * 0.25 + 0.006, 0.043, 0.23 * sk * smooth(0.085, 0.11, X) * smooth(0.085, 0.02, abs(Y + 0.03)) * smooth(-0.07, -0.03, Z)); f = max(top > 0.5 ? g1 : -1, X > 0.08 && Y < 0.05 && Z > -0.13 ? g2 : -1);
        f = max(f, 0.007 - abs(X - 0.018 - (Y - 0.09) * 0.25) - max(0, 0.05 - Y) * 0.5 - max(0, Y - 0.12) * 0.4); if (Z > 0.03) f = max(f, bar(Z * 0.9 + Y * 0.3 + wb * 0.3, 0.075, 0.24 * sk)[0]); if (hypot(X, (Y + 0.06) * 1.1) < 0.07 || (Z > 0 && Y < -0.06 && ny * 0.65 + nz * 0.75 < -0.15)) f = -1;
      } else {   /* trup in noge: isti tok prog, ki se na nogah položi vodoravno */
        const up = clamp((y - (bt - 0.17)) / 0.33, 0, 1), hd2 = z > 0, piv = hd2 ? hip : sh, q = smooth(piv[1] - 0.02, piv[1] - 0.2, y) * smooth(0.15, 0.6, leg), dz = z - piv[2], s = lerp(z, piv[2] + (hd2 ? -1 : 1) * (y - piv[1] + 0.1) * 1.15 + dz * 0.45, q) + wb + (1 - up) * 0.03 * sin(z * 21) * (1 - q), k = bar(s, 0.08, 1), odd = ((k[1] % 2) + 2) % 2;
        const out = smooth(-0.75, 0.15, nx * Math.sign(x)), wt = 0.27 * sk * (odd ? smooth(0.38, 0.8, up) : smooth(0.02, 0.45, up)) * (0.85 + w1 * 0.5), wl = 0.22 * sk * out * smooth(0.05, 0.16, y) * (0.85 + w1 * 0.4); f = bar(s, 0.08, lerp(wt, wl, max(q, smooth(0.3, 0.7, leg) * smooth(0.6, 0.3, up))))[0]; if (y < 0.065) f = -1;
        if (nz < -0.5 && z < ch[2] - 0.1) f = -1; if (z < ch[2] - 0.1 && nz * 0.75 + ny * 0.65 < -0.4) f = -1; }
    } else {
      if (Q.spot && !hw && c !== "tail") {   /* mladiči imajo še bled vzorec pik */
        o.b = [a[0], a[1], a[2]]; mix(o.b, Q.spot, 0.62); const G = 0.074, iy = y * 1.05 + (leg > 0.5 ? 0.3 : 0), gz = floor(z / G), gy = floor(iy / G); let d = 9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const A = gz + i, B = gy + j, u = (A + 0.5 + (hash(A, B, 1) - 0.5) * 0.7) * G, v = (B + 0.5 + (hash(A, B, 2) - 0.5) * 0.7) * G; d = min(d, hypot((z - u) * 0.85, iy - v) - 0.012 - hash(A, B, 3) * 0.011); }
        f = -d + w2 * 0.004; if (y > bt + 0.12 || ny < -0.5 || y < 0.1 || nz < -0.45) f = -1; }
      if (c === "tail") { const e = hypot(y - tp[6][1], z - tp[6][2]); f = 0.1 - e; o.b = C(Q.tip); }
      if (hw && age < 0.6 && !c.startsWith("ear")) { o.b = [a[0], a[1], a[2]]; mix(o.b, Q.dark, 0.5); f = max(0.006 - abs(X - 0.026 - (Y - 0.09) * 0.3) - max(0, 0.062 - Y) * 0.6 - max(0, Y - 0.12) * 0.5, -1); }
    }
    if (mk > 0.4) f = -1; if (o.sm > -0.004 && o.sm > f) { f = o.sm; o.b = C("#4a241c"); } if (o.sm > -0.012) o.fu *= 0.25; o.f = clamp(f, -0.05, 0.05);
  };
  /* ---- mreže: glava in tace gosteje ---- */
  const W = 0.26, zH = hd[2] - 0.02, c1 = lerp(0.0185, 0.0195, age), c2 = 0.0112 * lerp(1, 0.85, age);
  S.mesh([-0.27 * H, nk[1] - 0.22, hc[2] - 0.3 * H, 0.27 * H, hc[1] + 0.29 * H, zH + 0.022], c2);
  S.mesh([-W, 0.098, zH, W, hc[1] + 0.17 * H, tp[1][2] + 0.02], c1); S.mesh([-0.2, -0.01, fp[2] - 0.13, 0.2, 0.124, fp[2] + 0.11], 0.0115); S.mesh([-0.2, -0.01, hp[2] - 0.13, 0.2, 0.124, hp[2] + 0.14], 0.0115);
  { const ys = tp.map((p) => p[1]), a = min(...ys) - 0.06; S.mesh([-0.05, a, tp[1][2] - 0.002, 0.05, tp[0][1], tp[6][2] + 0.075], [0.0125, 0.0125, 0.015]); }
  S.mesh([-0.08 * H, hc[1] - 0.16 * H, hc[2] - 0.26 * H, 0.08 * H, hc[1] - 0.02 * H, hc[2] + 0.05 * H], 0.0095 * H, 1); S.mesh([-0.04 * H, hc[1] - 0.12 * H, hc[2] - 0.23 * H, 0.04 * H, hc[1] - 0.04 * H, hc[2] + 0.01 * H], 0.009 * H, 2);

  /* ---- oči, nos, zobje, brki ---- */
  const R = rng(17); S.eyes = {};
  for (const s of [1, -1]) {
    const dir = V3(eD.x * s, eD.y, eD.z), e = V3(eC.x * s, eC.y, eC.z), r = er, n = s > 0 ? "R" : "L", b = S.bones[S.bi["lid" + n]]; b.x = e.x; b.y = e.y; b.z = e.z; S.eyes[n] = [dir.x, dir.z];
    eye(S, "head", e, dir, r, { c: Q.eye, c2: Q.eye2 }); { const lc = [...C(Q.side)]; mix(lc, Q.top, 0.55); lid(S, "lid" + n, e, dir, r * 1.07, lc); }
    if (Q.lash) for (let i = 0; i < 4; i++) { const a = 0.35 + i * 0.32, u = V3(s * cos(a) * 0.8, sin(a) * 0.9, -0.45).normalize(), q = e.clone().addScaledVector(u, r * 1.03); S.tube([q, q.clone().add(V3(s * 0.008, 0.008, -0.007)), q.clone().add(V3(s * (0.017 - i * 0.002), 0.02, -0.007))], (t) => 0.0022 * (1 - t * 0.8), "#1c0f08", "head", { n: 3, seg: 4 }); }
    /* brki */
    for (let i = 0; i < 6; i++) { const y = -0.045 - (i % 3) * 0.0125, z = -0.185 - 0.045 * ml + floor(i / 3) * 0.022, q = S.hit(h(s * 0.2, y, z), [-s, 0, 0]), l = (0.12 + R() * 0.05) * lerp(1, 0.9, age), dy = (0.3 - (i % 3) * 0.32) * l; S.tube([q, q.clone().add(V3(s * l * 0.5, dy * 0.6 + 0.008, l * 0.06)), q.clone().add(V3(s * l, dy - 0.012, l * 0.32))], (t) => 0.0014 * (1 - t * 0.75), "#fffaf0", "head", { n: 5, seg: 3, gl: 0.3 }); }
    /* podočnika zgoraj in spodaj */
    const cone = (x, y, z, l, r, bone, up) => S.tube([V3(...h(x, y, z)), V3(...h(x, y - up * l * 0.5, z - 0.003)), V3(...h(x, y - up * l, z + 0.004 * up))], (t) => r * H * (1 - t * 0.93), "#fffbee", bone, { n: 4, seg: 7, gl: 0.75 });
    cone(s * 0.03, -0.075, -0.178 - 0.045 * ml, 0.03 + 0.012 * ml, 0.0068 + 0.002 * ml, "head", 1); cone(s * 0.023, -0.083, -0.168 - 0.042 * ml, 0.022 + 0.01 * ml, 0.006 + 0.0015 * ml, "jaw", -1);
    /* dlačice v ušesih in na licih */
    for (let i = 0; i < 11; i++) { const u = i / 10, q = V3(...h(s * (0.073 + u * 0.036), 0.09 + (1 - u) * 0.04, -0.026 - u * 0.004)); S.lock(q, V3(s * (0.3 + R() * 0.45), 0.75, -0.2).normalize(), ER * (0.6 + R() * 0.5), 0.0052, Q.side, Q.face, { nr: V3(0, 0.1, -1).normalize(), dr: 0, W: [[S.bi["ear" + n], 0.7], [S.bi.head, 0.3], [0, 0], [0, 0]] }); }
    for (let i = 0; i < (Q.ruff ? 46 : 34); i++) { const u = R(), q = S.hit(h(s * 0.4, 0.035 - u * 0.145, -0.035 + R() * 0.075), [-s, 0, 0]), c0 = S.sample(q), c = [...c0]; mix(c, Q.face, Q.ruff ? 0.8 : 0.3); if (!Q.mane) S.lay(q, V3(s * 0.1, -0.45 - u * 0.4, 0.8).normalize(), (Q.ruff ? 0.095 : 0.05) * H * (0.7 + R() * 0.6), (Q.ruff ? 0.0115 : 0.0085) * H, c0, c, { lift: (Q.ruff ? 0.02 : 0.009) * (0.5 + R()) }); }
  }
  { const z = -0.209 - 0.047 * ml, g = new THREE.SphereGeometry(1, 20, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (y < 0 ? 1 + y * 0.72 : 1)); } g.computeVertexNormals(); S.add(g, new THREE.Matrix4().compose(V3(...h(0, -0.017, z)), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.32, 0, 0)), V3(0.0255 * H, 0.0165 * H, 0.0125 * H)), "head", Q.nose, { gl: 0.62 });
    for (const s of [1, -1]) S.add(new THREE.SphereGeometry(1, 8, 6), new THREE.Matrix4().compose(V3(...h(s * 0.0125, -0.0215, z - 0.0105)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, s * 0.5)), V3(0.0052 * H, 0.0032 * H, 0.002 * H)), "head", "#2a1210", { gl: 0.2 }); }
  /* griva: prameni ležijo na mehki blazini za ušesi */
  if (Q.mane) {
    const [m0, m1] = Q.mane, tn = ["#8a4a16", m0, m0, "#bd7224"], tc = [m1, m1, "#f2b85a", "#cf8a34"], put = (q, d, l, w, lift) => { if (!S.earAt(q)) S.lay(q, d.normalize(), l * (0.75 + R() * 0.5), w * (0.8 + R() * 0.45), tn[R() * 4 | 0], tc[R() * 4 | 0], { lift: lift * (0.5 + R()), flat: 0.42 }); };
    for (let ring = 5; ring >= 0; ring--) for (let i = 0; i < 40; i++) { const a = (i + ring * 0.37 + R() * 0.6) / 40 * TAU, cx = sin(a), cy = cos(a); if (cy < -0.72) continue; const z = 0.052 + ring * 0.027 + R() * 0.012, q = S.hit(h(cx * 0.42, cy * 0.42 - 0.02, z), [-cx, -cy, 0]); put(q, V3(cx * 0.35, cy * 0.25 - 0.42 * abs(cx), 0.85), 0.1, 0.0135, ring ? 0.012 : 0.022); }
    for (let i = 0; i < 90; i++) { const t = 1 - i / 90, x = (R() - 0.5) * lerp(0.22, 0.1, t), q = S.hit([x, 1.4, lerp(hd[2] + 0.05, ch[2] - 0.0, t)], [0, -1, 0]); put(q, V3(x * 3.5, -0.1, 1), 0.105 * (1 - t * 0.3), 0.0135, 0.014); }
    for (let i = 0; i < 90; i++) { const s = i % 2 ? 1 : -1, t = 1 - i / 90, q = S.hit([s * 0.5, lerp(nk[1] + 0.1, nk[1] - 0.06, R()), lerp(hd[2] + 0.02, ch[2] - 0.06, t)], [-s, 0, 0]); put(q, V3(s * 0.1, -0.75, 0.75), 0.1, 0.0135, 0.012); }
    for (let i = 0; i < 26; i++) { const j = (i - 12.5) / 25, q = S.hit(h(j * 0.12, 0.5, 0.015 + R() * 0.05 + abs(j) * 0.04), [0, -1, 0]); put(q, V3(j * 1.2, 0.2, i % 3 ? 0.9 : -0.5), 0.085, 0.0115, 0.035); }
  }
  if (!Q.stripe) for (let i = 0; i < 26; i++) { const a = R() * TAU, e = V3(...tp[6]), ax = V3(0, tp[6][1] - tp[5][1], tp[6][2] - tp[5][2]).normalize(), u = V3(cos(a), sin(a) * ax.z, -sin(a) * ax.y); S.lock(e.clone().addScaledVector(ax, -0.05 + R() * 0.07).addScaledVector(u, 0.024), ax.clone().addScaledVector(u, 0.35).normalize(), 0.075 + R() * 0.035, 0.018, Q.tip, Q.dark, { nr: u, dr: 0.1, W: [[S.bi.t6, 1], [0, 0], [0, 0], [0, 0]] }); }
  S.info = { mouth: h(0, -0.108, -0.2 - 0.045 * ml), tail: 6, k: "cat" };
  return S;
}

/* ===========================================================
   OSTALE ŠTIRINOŽNE ŽIVALI: skupno ogrodje iz tabele mer
   =========================================================== */
/* D: pel sp1 chest nk[] head hc (sredina glave) jaw jawE ear earE tail[] ; noge sh elb wr fp / hip kn hk hp ; polmeri rf, rh */
function frame(D) {
  const z0 = (p) => [0, p[0], p[1]], B = { root: [null, 0, 0, 0], pel: ["root", ...z0(D.pel)], sp1: ["pel", ...z0(D.sp1)], chest: ["sp1", ...z0(D.chest)] }; let prev = "chest"; const nk = D.nk.map((p, i) => { const n = "nk" + (i + 1); B[n] = [prev, ...z0(p)]; prev = n; return n; });
  Object.assign(B, { head: [prev, ...z0(D.head)], jaw: ["head", ...z0(D.jaw)], earR: ["head", ...D.ear], lidR: ["head", 0.01, D.hc[0], D.hc[1]] }); if (D.tng) B.tng = ["jaw", ...z0(D.tng)];
  const tn = D.tail.slice(0, -1).map((p, i) => { B["t" + (i + 1)] = [i ? "t" + i : "pel", ...z0(p)]; return ["t" + (i + 1), D.tw || 0.03]; }); (D.trunk || []).slice(0, -1).forEach((p, i) => { B["k" + (i + 1)] = [i ? "k" + i : "head", ...z0(p)]; });
  Object.assign(B, { fAR: ["chest", ...D.sh], fBR: ["fAR", ...D.elb], fCR: ["fBR", ...D.wr], fDR: ["fCR", ...D.fp], hAR: ["pel", ...D.hip], hBR: ["hAR", ...D.kn], hCR: ["hBR", ...D.hk], hDR: ["hCR", ...D.hp] });
  const S = new Skin(B), k = D.k || 1; S.scale = k; S.sig = 0.035 * k; S.chain("body", [["pel"], ["sp1", 0.14 * k], ["chest", 0.13 * k], ...nk.map((n) => [n, (D.nw || 0.08) * k]), ["head", (D.hw || 0.04) * k]], z0(D.hc)); S.chain("head", [["head"]], z0(D.hc)); S.chain("ear", [["earR"]], D.earE, 1); S.chain("jaw", [["jaw"]], z0(D.jawE)); if (D.tng) S.chain("tng", [["jaw"], ["tng", 0.02 * k]], z0(D.jawE));
  S.chain("tail", tn, z0(D.tail[D.tail.length - 1])); if (D.trunk) S.chain("trunk", [["head"], ...D.trunk.slice(0, -1).map((p, i) => ["k" + (i + 1), 0.1 * k])], z0(D.trunk[D.trunk.length - 1]));
  S.chain("fl", [["fAR"], ["fBR", 0.05 * k], ["fCR", 0.035 * k], ["fDR", 0.022 * k]], [D.fp[0], 0.0, D.fp[2] - 0.03 * k], 1); S.chain("hl", [["hAR"], ["hBR", 0.06 * k], ["hCR", 0.035 * k], ["hDR", 0.022 * k]], [D.hp[0], 0.0, D.hp[2] - 0.03 * k], 1);
  /* noge */
  const [a, b, c, d] = D.rf, [e, f, g, h2] = D.rh; S.rc("fl", D.sh, D.elb, a, b, 0.07 * k).rc("fl", D.elb, D.wr, b, c, 0.02 * k).rc("fl", D.wr, D.fp, D.cf || c * 0.8, d, 0.015 * k); S.rc("hl", D.hip, D.kn, e, f, 0.08 * k).rc("hl", D.kn, D.hk, f * 0.95, g, 0.03 * k).rc("hl", D.hk, D.hp, D.ch || g * 0.85, h2, 0.015 * k);
  if (D.hoof) for (const [c, p] of [["fl", D.fp], ["hl", D.hp]]) { const [w, l] = D.hoof; if (D.split) for (const s of [-1, 1]) S.rc(c, [p[0] + s * w * 0.42, p[1] * 0.75, p[2] - l * 0.35], [p[0] + s * w * 0.5, w * 0.62, p[2] - l], w * 0.62, w * 0.6, 0.006 * k); else S.rc(c, [p[0], p[1] * 0.7, p[2] - l * 0.3], [p[0], w * 0.55, p[2] - l * 0.75], w * 0.8, w, 0.008 * k); }
  S.info = { tail: tn.length, neck: nk }; return S;
}
/* par oči z vekami; vstavi jih v kožo od zunaj */
function eyes(S, p, dir, r, sink, o) {
  const d = V3(...dir).normalize(), c = S.hit([p[0] + d.x * r * 9, p[1] + d.y * r * 9, p[2] + d.z * r * 9], [-d.x, -d.y, -d.z]).addScaledVector(d, -r * sink); S.eyes = {};
  for (const s of [1, -1]) { const n = s > 0 ? "R" : "L", e = V3(c.x * s, c.y, c.z), dr = V3(d.x * s, d.y, d.z), b = S.bones[S.bi["lid" + n]]; b.x = e.x; b.y = e.y; b.z = e.z; S.eyes[n] = [dr.x, dr.z]; S.later.push(() => { eye(S, "head", e, dr, r, o); lid(S, "lid" + n, e, dr, r * 1.07, o.lid, o.rim); }); }
  S.later = S.later || []; return c;
}
const isLeg = (cw) => (cw.flR || 0) + (cw.flL || 0) + (cw.hlR || 0) + (cw.hlL || 0);
const set = (o, c) => { const q = C(c); o.a[0] = q[0]; o.a[1] = q[1]; o.a[2] = q[2]; };

/* ---- Thomsonova gazela ---- */
function gazelleSkin(o) {
  const y0 = !!o.young, gold = !!o.gold, G = gold ? { top: "#cf6f06", side: "#f0991a", low: "#ffdf8e", band: "#8a3c04", face: "#ffe3a0", dark: "#8a4a0a", nose: "#5a2c08", hoof: "#8a4a0a" } : { top: "#bd7a3c", side: "#d59a5a", low: "#fdf3e2", band: "#1d130e", face: "#fdf3e2", dark: "#2a1a12", nose: "#1c1210", hoof: "#231a16" };
  /* mladič: večja glava na krajšem vratu; T3 prestavi mere glave, U3 nazaj */
  const hk = y0 ? 1.34 : 1.06, oy = y0 ? -0.085 : 0, oz = y0 ? 0.02 : 0, T3 = ([x, y, z]) => [x * hk, 1.145 + (y - 1.145) * hk + oy, -0.475 + (z + 0.475) * hk + oz], T2 = (y, z) => T3([0, y, z]).slice(1), R3 = (r) => r.map((v) => v * hk);
  const D = { pel: [0.795, 0.28], sp1: [0.8, 0.06], chest: [0.775, -0.16], nk: [[0.835, -0.31], [0.985 + oy * 0.55, -0.395]], head: T2(1.145, -0.475), hc: T2(1.16, -0.52), jaw: T2(1.118, -0.535), jawE: T2(1.07, -0.67), ear: T3([0.04, 1.2, -0.498]), earE: T3([0.12, 1.3, -0.49]), tail: [[0.835, 0.405], [0.765, 0.45], [0.695, 0.465], [0.625, 0.47]],
    sh: [0.062, 0.72, -0.25], elb: [0.07, 0.53, -0.18], wr: [0.064, 0.295, -0.205], fp: [0.064, 0.062, -0.215], hip: [0.062, 0.745, 0.28], kn: [0.084, 0.545, 0.16], hk: [0.07, 0.335, 0.37], hp: [0.07, 0.062, 0.325], rf: [0.055, 0.036, 0.0215, 0.0195], rh: [0.075, 0.05, 0.0235, 0.0195], cf: 0.0155, ch: 0.0165, hoof: [0.017, 0.032], split: 1, nw: 0.07, hw: 0.03 };
  const S = frame(D); S.later = []; let cav = null;
  S.el("body", [0, 0.725, -0.17], [0.098, 0.145, 0.165], 0.05).rc("body", [0, 0.73, -0.12], [0, 0.765, 0.16], 0.13, 0.112, 0.07, { sx: 0.88 }).el("body", [0, 0.775, 0.28], [0.098, 0.115, 0.135], 0.07).rc("body", [0, 0.785, -0.28], [0, 0.93 + oy * 0.4, -0.365], 0.088, 0.06, 0.08, { sx: 0.85 }).rc("body", [0, 0.93 + oy * 0.4, -0.365], T3([0, 1.14, -0.49]), 0.06, 0.046, 0.03);
  S.el("fl", [0.066, 0.7, -0.2], [0.04, 0.1, 0.07], 0.06).el("hl", [0.066, 0.7, 0.26], [0.05, 0.135, 0.105], 0.07, { rot: [0.35, 0, 0] });
  S.el("head", T3([0, 1.17, -0.52]), R3([0.053, 0.055, 0.068]), 0.03).rc("head", T3([0, 1.158, -0.55]), T3([0, 1.106, -0.658]), 0.045 * hk, 0.029 * hk, 0.025).el("head", T3([0.024, 1.13, -0.545]), R3([0.028, 0.037, 0.052]), 0.025).el("head", T3([0, 1.097, -0.672]), R3([0.0295, 0.0255, 0.0235]), 0.012).rc("head", T3([0, 1.08, -0.59]), T3([0, 1.066, -0.68]), 0.016 * hk, 0.0145 * hk, 0.006, { sub: 1 }); cav = S.P[S.P.length - 1].f;
  S.rc("jaw", T3([0, 1.107, -0.55]), T3([0, 1.076, -0.662]), 0.027 * hk, 0.018 * hk, 0.01, { g: 1 }); S.el("ear", T3([0.08, 1.255, -0.492]), R3([0.028, 0.08, 0.0235]), 0.014, { rot: [0.05, -0.5, -0.72], sig: 0.01 }).el("ear", T3([0.084, 1.262, -0.507]), R3([0.0185, 0.064, 0.016]), 0.006, { rot: [0.05, -0.5, -0.72], sub: 1 });
  S.rc("tail", [0, 0.835, 0.4], [0, 0.765, 0.45], 0.022, 0.014, 0.02).rc("tail", [0, 0.765, 0.45], [0, 0.7, 0.465], 0.013, 0.011, 0.01);
  const ec = eyes(S, T3([0.03, 1.172, -0.555]), [0.86, 0.1, -0.5], (y0 ? 0.0275 : 0.0245) * hk, 0.42, { c: gold ? "#ffd24a" : "#6b3a16", c2: gold ? "#a8600a" : "#2a1408", pu: 0.66, w: "#3a2418", lid: G.side, rim: G.dark });
  const U3 = (x, y, z) => [x / hk, (y - oy - 1.145) / hk + 1.145, (z - oz + 0.475) / hk - 0.475], eL = U3(ec.x, ec.y, ec.z), eR = y0 ? 0.0275 : 0.0245;
  S.paint = (p, x, y, z, nx, ny, nz, c, cw) => {
    const hd = c === "head" || c.startsWith("ear"), cv = hd ? cav(x, y, z) : 1; if (hd) [x, y, z] = U3(x, y, z); const ax = abs(x), leg = isLeg(cw), w1 = n3(x * 16, y * 16, z * 16); p.lg = leg; set(p, G.side); p.b = C(G.band); let f = -1;
    if (p.g === 1) { set(p, G.face); const k = smooth(0.3, 0.8, ny); mix(p.a, "#7a3438", k); p.fu = 1 - k; return; }
    mix(p.a, G.top, smooth(0.76, 0.86, y + w1 * 0.015)); const bl = 0.7 + (z - 0.02) * 0.09;
    if (c === "body" || leg < 0.6) { if (y < 0.86 && z > -0.3 && !hd) { if (y < bl - 0.0) mix(p.a, G.low, smooth(bl - 0.018, bl - 0.028, y + w1 * 0.004)); f = 0.03 * smooth(-0.25, -0.12, z) * smooth(0.28, 0.1, z) + 0.0025 * w1 - abs(y - bl) - (z < -0.24 || z > 0.27 ? 1 : 0); } }
    if (z > 0.33 && c !== "tail") { const d = hypot(ax * 1.15, (y - 0.74) * 0.62); mix(p.a, G.low, smooth(0.075, 0.068, d)); f = max(f, 0.0065 - abs(d - 0.078) - (y > 0.83 ? 1 : 0)); }
    if (leg > 0.4) { const inn = smooth(0.0, 0.7, -nx * Math.sign(x)); mix(p.a, G.low, inn * 0.9 * smooth(0.74, 0.62, y)); mix(p.a, G.top, smooth(0.2, 0.8, -nz) * 0.4); if (y < 0.046) { set(p, G.hoof); p.gl = 0.45; p.fu = 0.1; } }
    if (c === "body" && z < -0.27) mix(p.a, G.low, smooth(0.1, -0.5, nz * 0.8 + ny * 0.7) * smooth(1.0, 0.86, y));
    if (c === "tail") { set(p, G.top); if (y < 0.76) set(p, G.dark); }
    if (hd) { const t = clamp((-z - 0.55) / 0.12, 0, 1), up = y - lerp(1.158, 1.104, t), de = hypot(ax - eL[0], y - eL[1], z - eL[2]) / eR;
      mix(p.a, G.face, smooth(0.002, -0.012, up) * 0.95); mix(p.a, G.face, smooth(0.0085, 0.004, abs(up - 0.013 + t * 0.005)) * smooth(0.012, 0.02, ax) * smooth(0.95, 0.7, t)); mix(p.a, G.face, smooth(1.75, 1.45, de) * 0.95); mix(p.a, G.dark, smooth(0.018, 0.008, hypot(x, y - 1.145, (z + 0.605) * 0.55)) * 0.6);
      f = ax > 0.01 ? 0.0052 * smooth(-0.05, 0.12, t) * smooth(1, 0.75, t) - abs(up + 0.0045 + t * 0.002) : -1; p.b = C(G.dark); mix(p.a, "#120a06", smooth(1.24, 1.1, de)); if (de < 1.2) f = -1;
      if (z < -0.55) { const k = smooth(0.0035, 0.001, abs(cv)); mix(p.a, "#5a3034", k); p.fu = 1 - k; if (k > 0.3) f = -1; } { const k = smooth(-0.683, -0.688, z) * smooth(1.086, 1.092, y); mix(p.a, G.nose, k); p.gl = k * 0.5; p.fu *= 1 - k; }
      if (c.startsWith("ear")) { const k = smooth(0.1, 0.5, -nz); set(p, G.side); mix(p.a, gold ? G.face : "#ead9c4", k * 0.95); mix(p.a, G.dark, k * 0.45 * smooth(0.25, 0.5, n3(x * 60, y * 16, z * 60))); mix(p.a, G.dark, smooth(1.3, 1.32, y) * 0.8); f = -1; } }
    mix(p.a, w1 > 0 ? "#fff" : "#4a2a10", abs(w1) * 0.05); p.f = clamp(f, -0.05, 0.05); if (gold) { const k = 0.12 * (1 - p.gl); p.gl = max(p.gl, k); }
  };
  const yn = 1.025 + oy; S.mesh([-0.15 * hk, yn, -0.475 - 0.25 * hk, 0.15 * hk, 1.145 + 0.21 * hk + oy, -0.3], [0.0112, 0.0112, 0.0125]); S.mesh([-0.17, 0.5, -0.53, 0.17, yn + 0.04, 0.46], [0.023, 0.025, 0.03]); S.mesh([-0.12, -0.013, -0.32, 0.12, 0.53, -0.1], [0.0115, 0.028, 0.0125]); S.mesh([-0.13, -0.013, 0.05, 0.13, 0.53, 0.44], [0.0115, 0.028, 0.0155]); S.mesh([-0.03, 0.68, 0.43, 0.03, 0.8, 0.49], 0.01); { const a = T3([0, 1.04, -0.71]), b = T3([0.04, 1.145, -0.51]); S.mesh([-b[0], a[1], a[2], ...b], [0.0115, 0.0115, 0.014], 1); }
  S.later.forEach((f) => f()); const R = rng(5);
  if (!y0) for (const s of [1, -1]) { const pts = [[0.02, 1.205, -0.532], [0.029, 1.275, -0.532], [0.043, 1.36, -0.5], [0.051, 1.44, -0.455], [0.045, 1.5, -0.43], [0.036, 1.545, -0.432]].map((p) => V3(p[0] * s, p[1], p[2])); S.tube(pts, (t) => (0.0155 - 0.0125 * t) * (t < 0.74 ? 1 + 0.17 * sin(t * 15 * TAU) : 1), (t) => { const c = [...C(gold ? "#ffc43c" : "#4a3a2e")]; mix(c, gold ? "#ff9a0c" : "#181210", smooth(0.1, 0.8, t)); if (t < 0.74) mix(c, "#0c0806", (0.5 - 0.5 * sin(t * 15 * TAU)) * (gold ? 0.4 : 0.6)); return c; }, "head", { n: LITE ? 30 : 48, seg: 6, gl: gold ? 0.15 : 0.35 }); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, u = V3(cos(a), 0, sin(a)); S.lock(V3(0, 0.735 - (i % 3) * 0.02, 0.458).addScaledVector(u, 0.008), V3(u.x * 0.2, -1, 0.1 + u.z * 0.2).normalize(), 0.12, 0.011, G.dark, G.dark, { nr: u, dr: 0, W: [[S.bi.t3, 0.8], [S.bi.t2, 0.2], [0, 0], [0, 0]] }); }
  Object.assign(S.info, { mouth: T3([0, 1.068, -0.69]), k: "ung", gait: { b: 1, trot: 2.8, gallop: 8, spine: 0.7, S: 1.08, lift: 1.15, fl: 1.15, nk: 0.7 }, ghd: -0.95, gy: 0.08, gp: 0.2, jw: 0.45, lw: 0.1, ear: 0.9, tw: 2, ts: 0.9, tf: -9, ly: -0.74, nc: 0.12 }); return S;
}
export function gazelle(o = {}) { const s = o.young ? 0.66 : o.gold ? 1.08 : 1; return make("gazelle", template("gaz" + (o.gold ? "g" : "") + (o.young ? "y" : ""), () => gazelleSkin(o), o.gold ? { s: 4.2, em: 0.2, metal: 0.12, rough: 0.5, rim: 1.1, env: 0.8 } : { s: 4.2, rim: 0.6 }), s, { r: 0.3 * s, h: 1.2 * s, len: 1.15 * s, gold: !!o.gold, young: !!o.young }); }

/* ---- pegasta hijena ---- */
function hyenaSkin(boss) {
  const G = boss ? { top: "#5c4229", side: "#80603f", low: "#9c7c57", dark: "#17100d", spot: "#241712", mane: "#120c0a", mane2: "#3a281e", eye: "#ffb020", eye2: "#7a2a04" } : { top: "#a87a45", side: "#cda063", low: "#e0c391", dark: "#2a1d17", spot: "#3e2a1e", mane: "#5e3f26", mane2: "#a87c4a", eye: "#c98a2a", eye2: "#4a2408" };
  const D = { pel: [0.59, 0.3], sp1: [0.655, 0.07], chest: [0.69, -0.18], nk: [[0.755, -0.36]], head: [0.865, -0.56], hc: [0.885, -0.625], jaw: [0.84, -0.62], jawE: [0.8, -0.82], ear: [0.072, 0.965, -0.6], earE: [0.12, 1.07, -0.58], tail: [[0.61, 0.42], [0.55, 0.49], [0.47, 0.525], [0.38, 0.535]], tng: [0.83, -0.68],
    sh: [0.092, 0.63, -0.27], elb: [0.1, 0.43, -0.18], wr: [0.09, 0.145, -0.215], fp: [0.09, 0.038, -0.245], hip: [0.08, 0.545, 0.3], kn: [0.11, 0.37, 0.2], hk: [0.092, 0.185, 0.365], hp: [0.092, 0.038, 0.315], rf: [0.072, 0.05, 0.034, 0.033], rh: [0.082, 0.056, 0.031, 0.031], cf: 0.033, ch: 0.029, hw: 0.05 };
  const S = frame(D); S.later = []; S.q = 1.22;
  S.el("body", [0, 0.625, -0.2], [0.135, 0.195, 0.19], 0.05).rc("body", [0, 0.63, -0.14], [0, 0.575, 0.18], 0.172, 0.14, 0.08, { sx: 0.88 }).el("body", [0, 0.57, 0.29], [0.122, 0.135, 0.15], 0.08).rc("body", [0, 0.71, -0.32], [0, 0.865, -0.56], 0.14, 0.098, 0.08, { sx: 0.88 }).el("body", [0.05, 0.75, -0.21], [0.05, 0.06, 0.12], 0.06);
  S.el("fl", [0.088, 0.6, -0.22], [0.056, 0.13, 0.09], 0.07).el("hl", [0.084, 0.5, 0.29], [0.068, 0.14, 0.115], 0.07, { rot: [0.35, 0, 0] });
  const h = (x, y, z) => [x, D.hc[0] + y, D.hc[1] + z];
  S.el("head", h(0, 0.005, 0), [0.096, 0.088, 0.11], 0.04).el("head", h(0.055, -0.03, -0.03), [0.048, 0.055, 0.075], 0.04).rc("head", h(0, -0.005, -0.07), h(0, -0.026, -0.168), 0.076, 0.056, 0.04).el("head", h(0.024, -0.036, -0.172), [0.038, 0.034, 0.036], 0.025).el("head", h(0.045, 0.045, -0.075), [0.034, 0.02, 0.034], 0.022, { rot: [0.35, 0, 0.35] }); S.rc("head", h(0, -0.075, -0.04), h(0, -0.088, -0.172), 0.036, 0.031, 0.01, { sub: 1 }); const cav = S.P[S.P.length - 1].f;
  S.rc("jaw", h(0, -0.058, -0.03), h(0, -0.07, -0.152), 0.05, 0.034, 0.015, { g: 1 }).rc("jaw", h(0, -0.02, -0.05), h(0, -0.03, -0.27), 0.026, 0.028, 0.01, { g: 1, sub: 1 }).rc("tng", h(0, -0.054, -0.04), h(0, -0.056, -0.13), 0.02, 0.018, 0.01, { g: 2, sx: 1.2 });
  S.el("ear", h(0.085, 0.115, 0.03), [0.043, 0.06, 0.028], 0.028, { rot: [0.05, -0.4, -0.5], sig: 0.012 }).el("ear", h(0.087, 0.123, 0.004), [0.029, 0.05, 0.024], 0.008, { rot: [0.05, -0.4, -0.45], sub: 1 }); if (boss) S.el("earR", h(0.16, 0.16, 0.03), [0.024, 0.026, 0.06], 0.004, { sub: 1, one: 1, rot: [0, 0, 0.9] }).el("earR", h(0.115, 0.205, 0.03), [0.011, 0.02, 0.06], 0.003, { sub: 1, one: 1 });
  S.rc("tail", [0, 0.61, 0.42], [0, 0.55, 0.49], 0.032, 0.022, 0.03).rc("tail", [0, 0.55, 0.49], [0, 0.47, 0.525], 0.021, 0.017, 0.01);
  for (const [c, p] of [["fl", D.fp], ["hl", D.hp]]) { S.el(c, [p[0], 0.033, p[2] - 0.012], [0.044, 0.033, 0.055], 0.025); for (const i of [-1.5, -0.5, 0.5, 1.5]) S.el(c, [p[0] + i * 0.0205, 0.023, p[2] - (abs(i) > 1 ? 0.052 : 0.066)], [0.0125, 0.0225, 0.023], 0.006); }
  const ec = eyes(S, h(0.045, 0.02, -0.085), [0.5, 0.08, -0.86], 0.0225, 0.42, { c: G.eye, c2: G.eye2, pu: 0.36, w: "#a8854a", lid: G.top, rim: "#0e0907" });
  S.paint = (p, x, y, z, nx, ny, nz, c, cw) => {
    const ax = abs(x), leg = isLeg(cw), w1 = n3(x * 9, y * 9, z * 9), w2 = n3(x * 24, y * 24, z * 24), Y = y - D.hc[0], Z = z - D.hc[1], hd = c === "head" || c.startsWith("ear"); p.lg = leg; set(p, G.side); p.b = C(G.spot); let f = -1;
    if (p.g === 2) { set(p, "#cf6470"); p.fu = 0; p.gl = 0.4; return; } if (p.g === 1) { set(p, G.dark); mix(p.a, G.side, 0.35 * smooth(-0.1, -0.02, Z + 0.05)); const k = smooth(0.25, 0.7, ny); mix(p.a, "#54202a", k); p.fu = 1 - k; return; }
    const mid = lerp(0.64, 0.56, clamp((z + 0.2) / 0.5, 0, 1)); mix(p.a, G.top, smooth(mid, mid + 0.17, y + w1 * 0.03) * 0.85); mix(p.a, G.low, smooth(0.1, -0.6, ny) * 0.7 * (1 - leg)); if (leg > 0.4) mix(p.a, G.dark, smooth(0.3, 0.08, y + w1 * 0.03) * 0.7);
    if (!hd && c !== "tail") { const g = 0.078, iy = y * 0.95 + z * 0.12, gz = floor(z / g), gy = floor(iy / g); let d = 9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const A = gz + i, Bb = gy + j, u = (A + 0.5 + (hash(A, Bb, 1) - 0.5) * 0.6) * g, v = (Bb + 0.5 + (hash(A, Bb, 2) - 0.5) * 0.6) * g; d = min(d, hypot((z - u) * 0.9, iy - v) - (0.013 + hash(A, Bb, 3) * 0.013) * (leg > 0.5 ? 0.85 : 1)); } f = -d + w2 * 0.004; if (y < 0.13 || ny < -0.55 || (z < -0.25 && nz < -0.35)) f = -1; }
    if (c === "tail") mix(p.a, G.mane, smooth(0.56, 0.48, y));
    if (hd) { mix(p.a, G.dark, smooth(-0.07, -0.17, Z) * 0.85); mix(p.a, G.dark, smooth(0.052, 0.036, hypot(x - Math.sign(x) * ec.x, (y - ec.y) * 1.1, z - ec.z)) * 0.8); mix(p.a, G.low, smooth(0.02, 0.05, ax) * smooth(-0.02, -0.06, Y) * smooth(-0.14, -0.06, Z) * 0.5); const k = Z < 0 ? smooth(0.006, 0.003, abs(cav(x, y, z))) * smooth(-0.03, -0.045, Y) : 0; mix(p.a, "#3a1418", k); p.fu = 1 - k; const ys = -0.072 + 5 * max(0, ax - 0.03) ** 2; if (Z < -0.03 && Z > -0.17 && ax > 0.035 && ax < 0.09) { f = 0.0035 - abs(Y - ys + (Z + 0.17) * -0.12); p.b = C("#120a08"); }
      if (c.startsWith("ear")) { f = -1; mix(p.a, G.dark, smooth(0.0, 0.5, nz) * 0.75); mix(p.a, "#8a6a58", smooth(0.1, 0.5, -nz) * 0.7); }
      if (boss && x > 0.01 && Z < -0.03) { const q = abs((x - 0.052) - (Y - 0.02) * 0.25); f = max(f, 0.0042 - q - max(0, abs(Y - 0.015) - 0.055)); if (0.0042 - q - max(0, abs(Y - 0.015) - 0.055) > -0.01) p.b = C("#c99a86"); } }
    mix(p.a, w1 > 0 ? "#fff" : "#1a1008", abs(w1) * 0.08); p.f = clamp(f, -0.05, 0.05);
  };
  S.mesh([-0.19, 0.64, -0.88, 0.19, 1.12, -0.485], [0.0118, 0.0118, 0.0125]); S.mesh([-0.22, 0.105, -0.535, 0.22, 0.99, 0.49], [0.021, 0.021, 0.022]); S.mesh([-0.16, -0.004, -0.36, 0.16, 0.13, -0.15], 0.0118); S.mesh([-0.16, -0.004, 0.2, 0.16, 0.13, 0.42], 0.0118); S.mesh([-0.03, 0.44, 0.47, 0.03, 0.6, 0.555], 0.012); S.mesh([-0.07, 0.77, -0.87, 0.07, 0.88, -0.58], 0.0115, 1); S.mesh([-0.04, 0.79, -0.85, 0.04, 0.86, -0.6], 0.0115, 2);
  S.later.forEach((f) => f()); const R = rng(9), lk = (q, d, l, w, lift) => S.lay(q, d.normalize(), l * (0.75 + R() * 0.5), w * (0.8 + R() * 0.4), G.mane, R() < 0.4 ? G.mane2 : G.mane, { lift: lift * (0.7 + R() * 0.6), flat: 0.5 });
  { const n = boss ? 170 : 130, w = boss ? 0.075 : 0.05; for (let i = 0; i < n; i++) { const t = 1 - i / n, x = (R() - 0.5) * 2 * w * (1 - t * 0.4), q = S.hit([x, 1.4, lerp(-0.6, boss ? 0.24 : 0.14, t)], [0, -1, 0]); if (S.earAt(q)) continue; lk(q, V3(x * 2, 0.1, 1), (boss ? 0.15 : 0.115) * (1 - t * 0.4), 0.0125, (boss ? 0.06 : 0.042) * (1 - t * 0.55) * (1 - abs(x) / w * 0.5)); } }
  for (let i = 0; i < (boss ? 90 : 0); i++) { const s = i % 2 ? 1 : -1, t = 1 - i / 90, q = S.hit([s * 0.5, lerp(0.94, 0.72, R()), lerp(-0.58, -0.28, t)], [-s, 0, 0]); if (!S.earAt(q)) lk(q, V3(s * 0.1, -0.35, 1), 0.12, 0.0125, 0.016); }
  for (let i = 0; i < 20; i++) { const a = R() * TAU, u = V3(cos(a), 0, sin(a)); S.lock(V3(0, 0.5 - R() * 0.06, 0.515).addScaledVector(u, 0.015), V3(u.x * 0.3, -1, 0.15 + u.z * 0.3).normalize(), 0.15, 0.015, G.dark, G.dark, { nr: u, dr: 0, W: [[S.bi.t3, 0.8], [S.bi.t2, 0.2], [0, 0], [0, 0]] }); }
  S.add(new THREE.SphereGeometry(1, 16, 10), new THREE.Matrix4().compose(V3(...h(0, -0.014, -0.212)), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.2, 0, 0)), V3(0.03, 0.021, 0.016)), "head", "#0c0808", { gl: 0.6 });
  for (const s of [1, -1]) { for (const [x, y, z, l, r, b, u] of [[0.032, -0.055, -0.188, 0.036, 0.0075, "head", 1], [0.027, -0.05, -0.168, 0.03, 0.0065, "jaw", -1], [0.045, -0.055, -0.145, 0.018, 0.007, "head", 1], [0.05, -0.052, -0.115, 0.018, 0.007, "head", 1]]) S.tube([V3(...h(s * x, y, z)), V3(...h(s * x, y - u * l * 0.5, z - 0.003)), V3(...h(s * x, y - u * l, z + 0.003))], (t) => r * (1 - t * 0.92), "#f6ead0", b, { n: 4, seg: 7, gl: 0.7 });
    for (let i = 0; i < 4; i++) { const q = S.hit(h(s * 0.2, -0.045 - (i % 2) * 0.014, -0.17 + (i >> 1) * 0.02), [-s, 0, 0]); S.tube([q, q.clone().add(V3(s * 0.04, 0.004, 0.005)), q.clone().add(V3(s * 0.075, -0.012, 0.025))], (t) => 0.0012 * (1 - t * 0.7), "#1a1210", "head", { n: 4, seg: 3 }); } }
  Object.assign(S.info, { mouth: h(0, -0.065, -0.195), k: "hyena", gait: { trot: 2.9, gallop: 8.5, S: 1.05, spine: 0.65, nk: 0.8 }, ghd: -0.8, jw: 0.6, ear: 0.9, ts: 1.6, tf: -9, ly: -0.68, lp: -0.17, lw: 0.13, lo: boss ? 0.5 : 0.62 }); return S;
}
export function hyena(o = {}) { const s = o.boss ? 1.7 : 1.05; return make("hyena", template("hyena" + !!o.boss, () => hyenaSkin(!!o.boss), { s: 2.4, n: 0.018, d: 0.8, r: 0.012, rim: 0.5 }), s, { r: 0.33 * s, h: 0.95 * s, len: 1.15 * s, boss: !!o.boss }); }

/* ---- zebra ---- */
function zebraSkin() {
  const D = { k: 1.6, pel: [1.2, 0.5], sp1: [1.19, 0.12], chest: [1.15, -0.28], nk: [[1.26, -0.54], [1.45, -0.7]], head: [1.66, -0.84], hc: [1.68, -0.92], jaw: [1.62, -0.93], jawE: [1.36, -1.22], ear: [0.055, 1.79, -0.86], earE: [0.1, 1.96, -0.84], tail: [[1.28, 0.74], [1.15, 0.82], [0.97, 0.84], [0.78, 0.84]],
    sh: [0.13, 1.03, -0.44], elb: [0.14, 0.78, -0.32], wr: [0.125, 0.45, -0.35], fp: [0.12, 0.115, -0.365], hip: [0.13, 1.1, 0.5], kn: [0.165, 0.82, 0.32], hk: [0.13, 0.52, 0.64], hp: [0.13, 0.115, 0.56], rf: [0.105, 0.075, 0.046, 0.037], rh: [0.15, 0.1, 0.05, 0.038], cf: 0.033, ch: 0.036, hoof: [0.047, 0.05], nw: 0.09, hw: 0.04 };
  const S = frame(D); S.later = [];
  S.el("body", [0, 1.04, -0.3], [0.2, 0.28, 0.3], 0.08).rc("body", [0, 1.04, -0.2], [0, 1.07, 0.32], 0.275, 0.255, 0.12, { sx: 0.86 }).el("body", [0, 1.12, 0.47], [0.205, 0.235, 0.27], 0.12).rc("body", [0, 1.16, -0.46], [0, 1.42, -0.67], 0.2, 0.135, 0.15, { sx: 0.72 }).rc("body", [0, 1.42, -0.67], [0, 1.66, -0.85], 0.135, 0.1, 0.05, { sx: 0.75 });
  S.el("fl", [0.125, 1.0, -0.36], [0.08, 0.19, 0.14], 0.1).el("hl", [0.125, 1.02, 0.46], [0.1, 0.24, 0.2], 0.12, { rot: [0.3, 0, 0] });
  S.el("head", [0, 1.68, -0.92], [0.088, 0.1, 0.12], 0.05).rc("head", [0, 1.655, -0.96], [0, 1.45, -1.2], 0.085, 0.056, 0.05).el("head", [0.042, 1.59, -0.93], [0.04, 0.085, 0.09], 0.05).el("head", [0, 1.425, -1.225], [0.058, 0.055, 0.052], 0.03).rc("head", [0, 1.46, -1.05], [0, 1.37, -1.21], 0.036, 0.032, 0.012, { sub: 1 });
  S.rc("jaw", [0, 1.545, -0.98], [0, 1.385, -1.185], 0.055, 0.038, 0.02, { g: 1 }); S.rc("body", [0, 1.37, -0.5], [0, 1.735, -0.8], 0.06, 0.075, 0.03, { sx: 0.24 }).rc("body", [0, 1.735, -0.8], [0, 1.79, -0.9], 0.075, 0.045, 0.03, { sx: 0.3 });   // griva
  S.el("ear", [0.08, 1.875, -0.85], [0.036, 0.1, 0.03], 0.02, { rot: [0.05, -0.4, -0.25], sig: 0.015 }).el("ear", [0.083, 1.882, -0.873], [0.024, 0.08, 0.025], 0.008, { rot: [0.05, -0.4, -0.25], sub: 1 }); S.rc("tail", [0, 1.28, 0.72], [0, 1.15, 0.82], 0.045, 0.028, 0.05).rc("tail", [0, 1.15, 0.82], [0, 0.95, 0.84], 0.026, 0.019, 0.02);
  const ec = eyes(S, [0.06, 1.685, -0.97], [0.88, 0.1, -0.45], 0.031, 0.42, { c: "#4a2a12", c2: "#1c0e06", pu: 0.66, w: "#2a1a10", lid: "#1a1414", rim: "#0a0707" });
  S.paint = (p, x, y, z, nx, ny, nz, c, cw) => {
    const ax = abs(x), leg = isLeg(cw), hd = c === "head" || c.startsWith("ear"), w = n3(x * 4, y * 5, z * 5) * 0.035 + n3(x * 13, y * 13, z * 13) * 0.007; p.lg = leg; set(p, "#f6efe2"); p.b = C("#15100f"); let f, bar = (s, per, d) => (d - abs(s / per - floor(s / per) - 0.5)) * per;
    if (p.g === 1) { set(p, "#f1e9dc"); mix(p.a, "#1c1513", smooth(-1.06, -1.13, z)); return; } if (ny < -0.5 && !hd && leg < 0.5) mix(p.a, "#d9ccb8", 0.6);
    if (hd) { const t = clamp((1.68 - y) / 0.25, 0, 1); f = bar(y * 0.55 + z * 0.15 + ax * lerp(1.5, 0.5, t) + w * 0.4, 0.034, 0.25); if (y < 1.47) f = -1; mix(p.a, "#1c1513", smooth(1.5, 1.45, y - z * 0.0)); if (hypot(x - Math.sign(x) * ec.x, y - ec.y, z - ec.z) < 0.043) { mix(p.a, "#120c0b", 1); f = -1; } if (c.startsWith("ear")) { f = nz > 0 ? bar(y, 0.07, 0.25) : -1; if (y > 1.94) mix(p.a, "#15100f", 1); } }
    else if (c === "tail") { f = bar(y, 0.05, 0.2); } else {
      const nkS = (y - 1.2) * 0.62 - z * 0.78, q = smooth(D.hip[1] + 0.05, 0.8, y) * smooth(0.2, 0.7, leg), hind = z > 0, piv = hind ? 0.5 : -0.4, rump = smooth(0.12, 0.6, z) * (1 - q), kn = smooth(-0.36, -0.56, z) * smooth(1.05, 1.25, y); let s0 = lerp(z, 0.5 * 0.4 - (y - 1.2) * 0.85 + z * 0.35 + 0.1, rump); s0 = lerp(s0, -nkS - 0.02, kn); s0 = lerp(s0, piv + (hind ? -1 : 1) * (y - 0.95) * 1.0, q); f = bar(s0 + w, lerp(0.105, 0.075, max(q, kn * 0.6)), 0.27 - 0.03 * q); if (y < 0.1) { set(p, "#231c1a"); p.gl = 0.35; p.fu = 0.1; f = -1; } if (ny < -0.6 && leg < 0.4) f = -1; if (ax < 0.022 && ny > 0.7 && z > -0.3 && z < 0.65) f = max(f, 0.012 - ax); if (ax < 0.02 && y > 1.4 && z < -0.45) p.b = C("#15100f"); }
    p.f = clamp(f, -0.05, 0.05);
  };
  S.mesh([-0.19, 1.33, -1.3, 0.19, 2.02, -0.74], [0.018, 0.019, 0.02]); S.mesh([-0.36, 0.74, -0.8, 0.36, 1.85, 0.83], [0.032, 0.034, 0.034]); S.mesh([-0.24, -0.004, -0.52, 0.24, 0.79, -0.18], [0.0215, 0.036, 0.0225]); S.mesh([-0.26, -0.004, 0.16, 0.26, 0.79, 0.74], [0.0225, 0.034, 0.025]); S.mesh([-0.05, 0.92, 0.79, 0.05, 1.25, 0.88], 0.02); S.mesh([-0.07, 1.3, -1.25, 0.07, 1.64, -0.9], 0.022, 1);
  S.later.forEach((f) => f()); const R = rng(4); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, u = V3(cos(a), 0, sin(a)); S.lock(V3(0, 0.99 - (i % 4) * 0.03, 0.84).addScaledVector(u, 0.014), V3(u.x * 0.15, -1, 0.05 + u.z * 0.15).normalize(), 0.32 + R() * 0.06, 0.022, "#1a1412", "#1a1412", { nr: u, dr: 0, W: [[S.bi.t3, 0.8], [S.bi.t2, 0.2], [0, 0], [0, 0]] }); }
  for (let i = 0; i < 34; i++) { const t = i / 33, p = [lerp(1.38, 1.8, t), lerp(-0.47, -0.86, t)], q = S.hit([(i % 2 - 0.5) * 0.02, p[0] + 0.3, p[1] + 0.25], [0, -0.75, -0.66]); S.lock(q, V3((R() - 0.5) * 0.2, 0.75, 0.62).normalize(), 0.07, 0.022, i % 4 < 2 ? "#15100f" : "#f0e6d6", "#15100f", { dr: 0 }); }
  Object.assign(S.info, { mouth: [0, 1.38, -1.26], k: "ung", gait: { trot: 2.4, gallop: 6.5, spine: 0.35, S: 1.0, fl: 1.1, nk: 0.6 }, ghd: -0.65, gy: 0.025, gp: 0.14, jw: 0.3, lw: 0.2, ear: 0.8, tw: 2, ts: 0.6, tf: -9, ly: -0.68, nc: 0.1 }); return S;
}
export function zebra() { return make("zebra", template("zebra", zebraSkin, { s: 3, rim: 0.4 }), 1, { r: 0.5, h: 1.95, len: 2.1 }); }

/* ---- žirafa ---- */
function giraffeSkin() {
  const D = { k: 3, pel: [2.4, 0.62], sp1: [2.52, 0.18], chest: [2.58, -0.32], nk: [[2.86, -0.62], [3.32, -0.84], [3.76, -1.02]], head: [4.13, -1.16], hc: [4.17, -1.26], jaw: [4.1, -1.27], jawE: [3.92, -1.66], ear: [0.1, 4.26, -1.16], earE: [0.32, 4.33, -1.14], tail: [[2.5, 0.96], [2.2, 1.08], [1.8, 1.1], [1.4, 1.1]],
    sh: [0.2, 2.3, -0.5], elb: [0.2, 1.72, -0.34], wr: [0.17, 0.96, -0.4], fp: [0.165, 0.2, -0.43], hip: [0.2, 2.2, 0.6], kn: [0.23, 1.66, 0.4], hk: [0.18, 1.02, 0.76], hp: [0.175, 0.2, 0.67], rf: [0.17, 0.115, 0.078, 0.062], rh: [0.21, 0.14, 0.078, 0.062], cf: 0.053, ch: 0.056, hoof: [0.07, 0.08], split: 1, nw: 0.09, hw: 0.04 };
  const S = frame(D); S.later = [];
  S.el("body", [0, 2.36, -0.32], [0.29, 0.43, 0.42], 0.15).rc("body", [0, 2.34, -0.2], [0, 2.22, 0.35], 0.4, 0.33, 0.2, { sx: 0.85 }).el("body", [0, 2.26, 0.58], [0.27, 0.3, 0.34], 0.2).rc("body", [0, 2.62, -0.52], [0, 3.32, -0.86], 0.3, 0.165, 0.25, { sx: 0.78 }).rc("body", [0, 3.32, -0.86], [0, 4.12, -1.18], 0.165, 0.115, 0.1, { sx: 0.82 });
  S.el("fl", [0.18, 2.2, -0.4], [0.12, 0.32, 0.2], 0.16).el("hl", [0.19, 2.08, 0.55], [0.14, 0.33, 0.25], 0.18, { rot: [0.3, 0, 0] });
  S.el("head", [0, 4.18, -1.26], [0.12, 0.12, 0.16], 0.06).rc("head", [0, 4.15, -1.32], [0, 3.99, -1.66], 0.1, 0.062, 0.06).el("head", [0, 3.965, -1.7], [0.068, 0.058, 0.066], 0.03).el("head", [0.05, 4.08, -1.3], [0.05, 0.08, 0.12], 0.05).rc("head", [0.05, 4.27, -1.24], [0.064, 4.43, -1.2], 0.036, 0.026, 0.03).el("head", [0.066, 4.45, -1.195], [0.036, 0.038, 0.036], 0.02).el("head", [0, 4.27, -1.32], [0.05, 0.05, 0.06], 0.04).rc("head", [0, 4.0, -1.42], [0, 3.905, -1.68], 0.04, 0.036, 0.01, { sub: 1 }); const cav = S.P[S.P.length - 1].f; S.rc("jaw", [0, 4.06, -1.36], [0, 3.92, -1.64], 0.06, 0.04, 0.02, { g: 1 });
  S.el("ear", [0.215, 4.3, -1.15], [0.05, 0.135, 0.035], 0.03, { rot: [0.0, -0.4, -1.3], sig: 0.02 }).el("ear", [0.215, 4.3, -1.18], [0.034, 0.11, 0.028], 0.01, { rot: [0, -0.4, -1.3], sub: 1 }); S.rc("tail", [0, 2.5, 0.92], [0, 2.2, 1.08], 0.06, 0.035, 0.08).rc("tail", [0, 2.2, 1.08], [0, 1.76, 1.1], 0.034, 0.022, 0.02);
  const ec = eyes(S, [0.08, 4.18, -1.33], [0.88, 0.05, -0.45], 0.046, 0.42, { c: "#5a3012", c2: "#1c0e06", pu: 0.66, w: "#2a1a10", lid: "#c99a5e", rim: "#1a0f0a" });
  S.paint = (p, x, y, z, nx, ny, nz, c, cw) => {
    const leg = isLeg(cw), hd = c === "head" || c.startsWith("ear"), wx = n3(x * 5, y * 5, z * 5) * 0.03; p.lg = leg; set(p, "#f0d8a8"); p.b = C("#7c4720"); if (n3(x * 2, y * 2, z * 2) > 0) p.b = C("#8a5228"); let f = -1;
    if (p.g === 1) { set(p, "#d9bd90"); return; } mix(p.a, "#faeed2", smooth(1.6, 0.6, y) * 0.8);
    if (!hd && c !== "tail" && y > 0.75) { const g = lerp(0.3, 0.21, smooth(2.7, 3.6, y)) * lerp(1, 0.72, smooth(1.9, 1.2, y)), X = (x + wx) / g, Yy = (y + wx) / g, Zz = (z - wx) / g, a = floor(X), b = floor(Yy), e = floor(Zz); let d1 = 9, d2 = 9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const q = a + i, r = b + j, t = e + k, d = hypot(q + 0.5 + (hash(q, r, t) - 0.5) * 0.75 - X, r + 0.5 + (hash(q, r, t + 99) - 0.5) * 0.75 - Yy, t + 0.5 + (hash(q, r, t + 199) - 0.5) * 0.75 - Zz); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } f = ((d2 - d1) * 0.5 - 0.075) * g; if (ny < -0.6) f = min(f, 0) - 0.02; f = min(f, (y - 0.95) * 0.5); }
    if (hd) { mix(p.a, "#c08a4e", smooth(-0.02, 0.06, y - lerp(4.17, 4.0, clamp((-z - 1.3) / 0.35, 0, 1))) * 0.7); mix(p.a, "#7a5a44", smooth(-1.56, -1.72, z) * 0.75); { const k = z < -1.4 ? smooth(0.014, 0.005, abs(cav(x, y, z))) : 0; mix(p.a, "#3a2219", k); } mix(p.a, "#b9824a", smooth(0.1, 0.045, hypot(x, (y - 4.2) * 0.6, z + 1.36)) * 0.6); if (y > 4.42 && !c.startsWith("ear")) set(p, "#231712"); mix(p.a, "#1a0f0a", smooth(1.35, 1.12, hypot(x - Math.sign(x) * ec.x, y - ec.y, z - ec.z) / 0.047)); if (c.startsWith("ear")) mix(p.a, "#f7e8cc", smooth(0, 0.5, -nz)); }
    if (!hd && abs(x) < 0.03 && nz > 0.2 && y > 2.95) { set(p, "#8a4a20"); f = -1; } if (y < 0.13) { set(p, "#2e221c"); p.gl = 0.35; p.fu = 0.1; f = -1; } p.f = clamp(f, -0.06, 0.06);
  };
  S.mesh([-0.38, 3.85, -1.8, 0.38, 4.52, -0.98], 0.032); S.mesh([-0.5, 1.62, -1.3, 0.5, 3.92, 0.99], [0.058, 0.066, 0.062]); S.mesh([-0.1, 1.72, 0.92, 0.1, 2.62, 1.16], [0.026, 0.05, 0.028]); S.mesh([-0.33, -0.005, -0.62, 0.33, 1.72, -0.14], [0.037, 0.075, 0.037]); S.mesh([-0.38, -0.005, 0.2, 0.38, 1.72, 0.9], [0.037, 0.07, 0.042]); S.mesh([-0.07, 3.85, -1.72, 0.07, 4.14, -1.25], 0.03, 1);
  S.later.forEach((f) => f()); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, u = V3(cos(a), 0, sin(a)); S.lock(V3(0, 1.84 - (i % 3) * 0.04, 1.1).addScaledVector(u, 0.015), V3(u.x * 0.15, -1, 0.05 + u.z * 0.15).normalize(), 0.5, 0.032, "#1c1210", "#1c1210", { nr: u, dr: 0, W: [[S.bi.t3, 0.8], [S.bi.t2, 0.2], [0, 0], [0, 0]] }); }
  for (const s of [1, -1]) S.add(new THREE.SphereGeometry(1, 10, 7), new THREE.Matrix4().compose(V3(s * 0.036, 3.988, -1.752), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, s * 0.4, s * 0.6)), V3(0.02, 0.01, 0.008)), "head", "#1c100c", {});
  { const R = rng(6); for (let i = 0; i < 150; i++) { const t = i / 149, q = S.hit([(R() - 0.5) * 0.05, lerp(2.95, 4.22, t) + 0.45, lerp(-0.52, -1.08, t) + 0.9], [0, -0.42, -0.9]); if (!S.earAt(q)) S.lay(q, V3((R() - 0.5) * 0.3, 0.9, 0.4).normalize(), 0.11, 0.022, "#6a3718", R() < 0.4 ? "#a8662e" : "#7e451f", { lift: 0.07 + R() * 0.03, flat: 0.5 }); } }
  Object.assign(S.info, { mouth: [0, 3.92, -1.74], k: "ung", gait: { trot: 1.7, gallop: 2.9, spine: 0.2, S: 0.85, fl: 0.9, nk: 0.35, rock: 1.2 }, ghd: -0.1, gy: 1.36, jw: 0.35, lw: 0.35, ear: 0.7, tw: 2, ts: 0.3, tf: -9, ly: -0.7, nc: 0.05 }); return S;
}
export function giraffe() { return make("giraffe", template("giraffe", giraffeSkin, { s: 1.6, rim: 0.4, r: 0.012 }), 1, { r: 0.8, h: 4.5, len: 3 }); }

/* ---- slon ---- */
function elephantSkin() {
  const D = { k: 3.2, pel: [2.05, 0.85], sp1: [2.15, 0.25], chest: [2.1, -0.45], nk: [[2.2, -0.9]], head: [2.4, -1.25], hc: [2.45, -1.5], jaw: [2.08, -1.42], jawE: [1.92, -1.75], ear: [0.36, 2.55, -1.3], earE: [0.95, 1.9, -1.05], tail: [[2.2, 1.45], [1.8, 1.62], [1.35, 1.65], [0.95, 1.65]], trunk: [[2.2, -1.85], [1.75, -2.03], [1.3, -2.08], [0.88, -2.08], [0.5, -2.1], [0.24, -2.2]],
    sh: [0.42, 1.8, -0.68], elb: [0.42, 1.12, -0.55], wr: [0.4, 0.48, -0.62], fp: [0.4, 0.17, -0.66], hip: [0.38, 1.8, 0.85], kn: [0.42, 1.05, 0.68], hk: [0.38, 0.5, 0.92], hp: [0.38, 0.17, 0.86], rf: [0.36, 0.26, 0.2, 0.22], rh: [0.4, 0.27, 0.2, 0.21], cf: 0.2, ch: 0.19, nw: 0.12, hw: 0.08, tw: 0.08 };
  const S = frame(D); S.later = [];
  S.el("body", [0, 1.95, -0.45], [0.66, 0.78, 0.75], 0.3).rc("body", [0, 1.95, -0.3], [0, 1.95, 0.6], 0.84, 0.78, 0.3, { sx: 0.88 }).el("body", [0, 2.0, 0.9], [0.62, 0.7, 0.58], 0.3).rc("body", [0, 2.12, -0.8], [0, 2.42, -1.3], 0.6, 0.46, 0.25, { sx: 0.85 }).el("fl", [0.42, 1.75, -0.65], [0.28, 0.6, 0.4], 0.25).el("hl", [0.36, 1.6, 0.85], [0.32, 0.62, 0.45], 0.25);
  S.el("head", [0, 2.52, -1.5], [0.42, 0.5, 0.42], 0.15).el("head", [0.15, 2.82, -1.42], [0.22, 0.2, 0.25], 0.15).el("head", [0.2, 2.2, -1.55], [0.2, 0.28, 0.28], 0.15).rc("head", [0, 2.45, -1.75], [0, 2.12, -1.9], 0.28, 0.23, 0.12);
  const Tk = D.trunk, tr0 = [0.235, 0.19, 0.155, 0.125, 0.1, 0.08]; for (let i = 0; i < 5; i++) S.rc("trunk", z3(Tk[i]), z3(Tk[i + 1]), tr0[i], tr0[i + 1], i ? 0.03 : 0.12, { sig: 0.06 }); S.el("trunk", [0, 0.235, -2.27], [0.04, 0.03, 0.055], 0.04);
  S.rc("jaw", [0, 2.12, -1.4], [0, 1.93, -1.75], 0.2, 0.09, 0.05, { g: 1 }); S.rc("tail", [0, 2.2, 1.4], [0, 1.8, 1.62], 0.12, 0.055, 0.1).rc("tail", [0, 1.8, 1.62], [0, 1.0, 1.65], 0.052, 0.03, 0.02);
  for (const [c, p] of [["fl", D.fp], ["hl", D.hp]]) S.rc(c, [p[0], 0.13, p[2] - 0.03], [p[0], 0.1, p[2] - 0.05], 0.22, 0.225, 0.05); const flat = 0.0; S.P.push({ c: S.ci.flR, k: 0.03, g: 0, sg: 0.05, sub: true, f: (x, y) => y - flat });
  eyes(S, [0.3, 2.42, -1.75], [0.82, 0.05, -0.55], 0.052, 0.35, { c: "#7a4a1c", c2: "#2a1408", pu: 0.5, w: "#5a4a40", lid: "#6c6560", rim: "#2a2522" });
  S.paint = (p, x, y, z, nx, ny, nz, c, cw) => { const w = n3(x * 2.2, y * 2.2, z * 2.2), w2 = n3(x * 8, y * 8, z * 8), leg = isLeg(cw); p.lg = leg; set(p, "#897b6d"); mix(p.a, "#a3937f", smooth(1.9, 2.8, y + w * 0.2) * 0.8); mix(p.a, "#a08468", smooth(0.9, 0.1, y + w * 0.25) * 0.6); mix(p.a, "#564f4a", smooth(-0.1, 0.8, -ny) * 0.5); mix(p.a, w2 > 0 ? "#a39a92" : "#4c4642", abs(w2) * 0.3); if (c.startsWith("ear") && nz < 0) mix(p.a, "#b08a80", 0.35); if (c === "trunk") { mix(p.a, "#5a524c", 0.5 + 0.5 * sin(y * 62) * 0.5); mix(p.a, "#b08a80", smooth(0.45, 0.2, y) * 0.4); } if (y < 0.14 && nz < -0.3 && leg > 0.5) { const q = abs(((atan2(x - Math.sign(x) * 0.39, -(z - (z > 0 ? 0.81 : -0.71))) / 0.5) % 1 + 1) % 1 - 0.5); mix(p.a, "#cfc2b0", smooth(0.36, 0.26, q) * smooth(0.13, 0.1, y)); } p.fu = 1; };
  S.mesh([-0.72, 1.05, -2.45, 0.72, 3.15, -0.93], [0.062, 0.066, 0.062]); S.mesh([-0.92, 0.72, -1.05, 0.92, 2.95, 1.65], [0.098, 0.098, 0.098]); S.mesh([-0.75, -0.02, -1.0, 0.75, 0.86, 1.25], [0.062, 0.075, 0.062]); S.mesh([-0.22, 0.12, -2.4, 0.22, 1.33, -1.8], [0.042, 0.06, 0.042]); S.mesh([-0.06, 0.94, 1.56, 0.06, 1.9, 1.76], [0.03, 0.06, 0.03]); S.mesh([-0.24, 1.8, -1.9, 0.24, 2.35, -1.2], 0.055, 1);
  S.later.forEach((f) => f()); for (const s of [1, -1]) S.tube([[0.2, 2.1, -1.7], [0.24, 1.8, -1.95], [0.27, 1.62, -2.2], [0.25, 1.62, -2.5], [0.2, 1.74, -2.72]].map((p) => V3(p[0] * s, p[1], p[2])), (t) => 0.078 * (1 - t ** 2 * 0.86), (t) => (t < 0.1 ? "#d8c8a8" : "#fbf3df"), "head", { n: 16, seg: 12, gl: 0.3 });
  /* uhlji: velika tanka lista z valovitim robom */
  for (const s of [1, -1]) { const g = new THREE.SphereGeometry(1, 44, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = atan2(p.getZ(i), p.getX(i)), q = hypot(p.getX(i), p.getZ(i)), R0 = 0.6 + 0.17 * cos(a - 0.75) + 0.12 * cos(2 * a + 0.9) + 0.035 * sin(a * 7) * smooth(0.6, 1, q), X = cos(a) * q * R0, Y = sin(a) * q * R0 * 1.12; p.setXYZ(i, X + 0.38, Y, p.getY(i) * 0.035 * (1.2 - q * 0.6) + 0.2 * X * X - 0.035 * sin(a * 7) * q * q); } g.computeVertexNormals();
    S.add(g, new THREE.Matrix4().compose(V3(s * 0.36, 2.42, -1.27), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -s * 0.62, 0)), V3(s, 1, 1)), "ear" + (s > 0 ? "R" : "L"), (v) => { const c = [...C("#918272")]; mix(c, "#b59084", smooth(0.02, -0.02, v.z - 0.2 * (v.x - 0.38) ** 2) * 0.35); mix(c, "#5d5550", smooth(0.35, 0.75, hypot(v.x - 0.3, v.y)) * 0.35 + 0.2 * n3(v.x * 7, v.y * 7, 1)); return c; }, { fu: 1 }); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, u = V3(cos(a), 0, sin(a)); S.lock(V3(0, 1.02, 1.65).addScaledVector(u, 0.012), V3(u.x * 0.2, -1, u.z * 0.2).normalize(), 0.3, 0.02, "#241e1c", "#241e1c", { nr: u, dr: 0, W: [[S.bi.t3, 1], [0, 0], [0, 0], [0, 0]] }); }
  Object.assign(S.info, { mouth: [0, 0.22, -2.2], trunk: 5, k: "ele", gait: { trot: 3, gallop: 99, S: 1.0, lift: 0.6, fl: 0.35, spine: 0 }, ghd: 0, gy: 0, jw: 0.25, lw: 0.6, ear: 0.5, tw: 1.6, ts: 0.2, tf: -9, ly: -0.55 }); return S;
}
const z3 = (p) => [0, p[0], p[1]];
export function elephant() { return make("elephant", template("elephant", elephantSkin, { t: "hide", s: 0.75, n: 0.03, d: 0.8, rim: 0.25 }), 1, { r: 1.2, h: 3.1, len: 4 }); }

/* ---- nilski krokodil ---- */
function crocSkin() {
  const T0 = [[0.3, 0.72], [0.275, 1.08], [0.225, 1.42], [0.175, 1.75], [0.13, 2.06], [0.09, 2.34]], S = new Skin({ root: [null, 0, 0, 0], pel: ["root", 0, 0.3, 0.5], sp1: ["pel", 0, 0.32, 0], chest: ["sp1", 0, 0.3, -0.48], nk1: ["chest", 0, 0.29, -0.8], head: ["nk1", 0, 0.27, -1.02], jaw: ["head", 0, 0.225, -1.0], lidR: ["head", 0.1, 0.43, -1.1],
    ...Object.fromEntries(T0.slice(0, 5).map((p, i) => ["t" + (i + 1), [i ? "t" + i : "pel", 0, ...p]])), fAR: ["chest", 0.27, 0.22, -0.46], fBR: ["fAR", 0.5, 0.25, -0.36], fCR: ["fBR", 0.56, 0.07, -0.5], hAR: ["pel", 0.26, 0.23, 0.48], hBR: ["hAR", 0.53, 0.29, 0.34], hCR: ["hBR", 0.6, 0.08, 0.56] });
  S.scale = 2; S.sig = 0.05; S.later = []; S.chain("body", [["pel"], ["sp1", 0.25], ["chest", 0.22], ["nk1", 0.14], ["head", 0.09]], [0, 0.27, -1.8]); S.chain("head", [["head"]], [0, 0.27, -1.8]); S.chain("jaw", [["jaw"]], [0, 0.2, -1.8]); S.chain("tail", T0.slice(0, 5).map((p, i) => ["t" + (i + 1), 0.16]), z3(T0[5])); S.chain("fl", [["fAR"], ["fBR", 0.07], ["fCR", 0.05]], [0.62, 0.02, -0.7], 1); S.chain("hl", [["hAR"], ["hBR", 0.08], ["hCR", 0.05]], [0.68, 0.02, 0.36], 1);
  S.el("body", [0, 0.255, 0.02], [0.4, 0.245, 0.72], 0.1).rc("body", [0, 0.27, -0.5], [0, 0.28, -1.0], 0.22, 0.175, 0.12, { sx: 1.25 }).rc("body", [0, 0.27, 0.45], [0, 0.29, 0.75], 0.24, 0.205, 0.1, { sx: 1.1 }); for (let i = 0; i < 5; i++) { const r = [0.205, 0.165, 0.13, 0.098, 0.066, 0.03]; S.rc("tail", z3(T0[i]), z3(T0[i + 1]), r[i], r[i + 1], 0.05, { sx: 0.82, sig: 0.07 }); }
  S.el("head", [0, 0.33, -1.12], [0.215, 0.12, 0.2], 0.06).rc("head", [0, 0.3, -1.22], [0, 0.255, -1.8], 0.105, 0.062, 0.06, { sx: 1.5 }).el("head", [0, 0.275, -1.8], [0.105, 0.055, 0.075], 0.04).el("head", [0, 0.325, -1.83], [0.05, 0.03, 0.045], 0.03).el("head", [0.098, 0.425, -1.1], [0.055, 0.055, 0.085], 0.04).el("head", [0, 0.115, -1.45], [0.4, 0.092, 0.6], 0.02, { sub: 1 });
  S.rc("jaw", [0, 0.175, -0.98], [0, 0.17, -1.76], 0.105, 0.055, 0.03, { g: 1, sx: 1.6 }).el("jaw", [0, 0.3, -1.4], [0.5, 0.092, 0.9], 0.02, { g: 1, sub: 1 });
  S.rc("fl", [0.24, 0.24, -0.46], [0.5, 0.25, -0.36], 0.12, 0.085, 0.09).rc("fl", [0.5, 0.25, -0.36], [0.56, 0.08, -0.5], 0.08, 0.055, 0.03).rc("hl", [0.22, 0.25, 0.48], [0.53, 0.28, 0.34], 0.15, 0.1, 0.1).rc("hl", [0.53, 0.28, 0.34], [0.6, 0.09, 0.56], 0.092, 0.06, 0.03);
  for (const [c, x, z, n] of [["fl", 0.57, -0.52, 5], ["hl", 0.61, 0.53, 4]]) { S.el(c, [x, 0.045, z - 0.03], [0.07, 0.04, 0.09], 0.03); for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.32 + 0.12; S.rc(c, [x + sin(a) * 0.05, 0.035, z - 0.06], [x + sin(a) * 0.19, 0.02, z - 0.06 - cos(a) * 0.14], 0.026, 0.015, 0.02); } }
  eyes(S, [0.115, 0.445, -1.13], [0.72, 0.42, -0.55], 0.036, 0.3, { c: "#d8b52a", c2: "#6a6a10", pu: 0.3, w: "#8a8450", lid: "#565b36", rim: "#23240f" });
  S.paint = (p, x, y, z, nx, ny, nz, c, cw) => { const w = n3(x * 5, y * 5, z * 5), w2 = n3(x * 14, y * 14, z * 14), leg = isLeg(cw); p.lg = 0; set(p, "#7d7a4e"); mix(p.a, "#4d5231", smooth(0.22, 0.42, y + w * 0.05) * 0.9); mix(p.a, "#d6cb9a", smooth(0.15, -0.5, ny + w * 0.2) * (1 - leg * 0.5)); mix(p.a, w2 > 0 ? "#8f8a58" : "#2e3320", abs(w2) * 0.35); p.b = C("#333a22"); p.f = c === "body" || c === "tail" ? clamp(0.045 * smooth(0.15, 0.4, y) - abs(((z + w * 0.05) / 0.27 % 1 + 1) % 1 - 0.5) * 0.27 + w2 * 0.025, -0.05, 0.05) : -1; if (ny < -0.2 && c === "body") p.f = -1;
    if (p.g === 1 ? ny > 0.5 : ny < -0.55 && (c === "head") && z < -1.05) { mix(p.a, "#e0a08a", 0.85); p.f = -1; p.fu = 0.4; p.gl = 0.3; } };
  S.mesh([-0.48, -0.04, -0.98, 0.48, 0.56, 0.8], [0.046, 0.042, 0.052]); S.mesh([-0.26, 0.15, -1.95, 0.26, 0.56, -0.93], [0.026, 0.024, 0.032]); S.mesh([-0.24, 0.02, 0.75, 0.24, 0.52, 2.4], [0.038, 0.036, 0.055]); S.mesh([0.4, -0.01, -0.78, 0.82, 0.42, -0.22], [0.024, 0.022, 0.024]); S.mesh([-0.82, -0.01, -0.78, -0.4, 0.42, -0.22], [0.024, 0.022, 0.024]); S.mesh([0.4, -0.01, 0.2, 0.86, 0.44, 0.7], [0.026, 0.024, 0.026]); S.mesh([-0.86, -0.01, 0.2, -0.4, 0.44, 0.7], [0.026, 0.024, 0.026]); S.mesh([-0.26, 0.04, -1.88, 0.26, 0.28, -0.85], [0.027, 0.022, 0.034], 1);
  S.later.forEach((f) => f()); const R = rng(2);
  /* zobje */
  for (const s of [1, -1]) for (let i = 0; i < 15; i++) { const t = i / 14, z = lerp(-1.18, -1.84, t), xw = lerp(0.158, 0.088, t ** 0.8) * (t > 0.93 ? 0.55 : 1), l = 0.036 + 0.02 * abs(sin(i * 1.9)); const c = (x, y, u, b) => S.tube([V3(s * x, y, z), V3(s * (x + 0.004), y - u * l * 0.5, z), V3(s * x, y - u * l, z)], (q) => 0.0125 * (1 - q * 0.9), "#f3ecd0", b, { n: 2, seg: 5, gl: 0.5 }); c(xw, 0.222, 1, "head"); if (i < 13) c(xw * 0.93, 0.2, -1, "jaw"); }
  /* hrbtne plošče */
  const spike = (x, z, hh, w) => { const q = S.hit([x, 1, z], [0, -1, 0]), W = S.weights(q.x, q.y, q.z)[0], n = S.nrm(q); q.addScaledVector(n, -0.02); S.tube([q, q.clone().addScaledVector(n, hh * 0.6 + 0.02).add(V3(0, 0, 0.012)), q.clone().addScaledVector(n, hh + 0.02).add(V3(0, 0, 0.045))], (t) => w * (1 - t ** 1.4 * 0.95), (t) => { const c = [...C("#454a2b")]; mix(c, "#7c7a4c", t * 0.7); return c; }, W, { n: 2, seg: 5, flat: 0.42, up: V3(0, 0, 1), fu: 0.6 }); };
  for (let i = 0; i < 15; i++) { const z = -0.62 + i * 0.094, t = clamp(1 - abs(i - 6) / 9, 0.35, 1); for (const x of [0.055, 0.16, 0.255]) for (const s of [1, -1]) spike(s * x * (0.6 + 0.4 * t) + (R() - 0.5) * 0.01, z + (x > 0.1 ? 0.045 : 0), 0.05 * t, 0.044); }
  for (let i = 0; i < 9; i++) for (const s of [1, -1]) spike(s * lerp(0.1, 0.03, i / 8), 0.8 + i * 0.085, 0.08, 0.042); for (let i = 0; i < 9; i++) spike(0, 1.58 + i * 0.078, 0.1 * (1 - i * 0.06), 0.04 - i * 0.0018); for (const x of [0.05, 0.13]) for (const s of [1, -1]) spike(s * x, -0.86, 0.055, 0.042);
  for (const s of [1, -1]) S.add(new THREE.SphereGeometry(1, 8, 6), new THREE.Matrix4().compose(V3(s * 0.028, 0.35, -1.845), new THREE.Quaternion(), V3(0.012, 0.008, 0.016)), "head", "#17180e", {});
  S.info = { mouth: [0, 0.2, -1.72], anim: animCroc, lo: 0.55, lc: -0.9 }; return S;
}
export function croc() { return make("croc", template("croc", crocSkin, { t: "scale", s: 1.5, n: 0.03, d: 0.62, rough: 0.5, rim: 0.15, r: 0.02 }), 1, { r: 0.7, h: 0.6, len: 4.2 }); }
function animCroc(m, s, dt) {
  const u = m.userData, B = u.B, A = u.A || (u.A = { t: Math.random() * 40, ph: 0, v: 0, tu: 0, w: {}, at: {}, bl: rnd(1, 5), bk: 0, ef: 9, es: 1, et: 0, look: 0, cr: 0 }), t = A.t += dt, act = s.act || ""; A.v = damp(A.v, s.v || 0, 6, dt); A.tu = damp(A.tu, s.turn || 0, 5, dt); A.look = damp(A.look, clamp(s.look || 0, -0.8, 0.8), 5, dt);
  for (const k of ACTS) { if (k === act) { A.w[k] = damp(A.w[k] || 0, 1, 14, dt); A.at[k] = s.at || 0; } else if (A.w[k]) A.w[k] = damp(A.w[k], 0, 10, dt); } const w = (k) => A.w[k] || 0, q = (k) => A.at[k] || 0;
  A.ph += dt * (0.9 + abs(A.v) * 2.3); const p = A.ph, mv = smooth(0.05, 0.9, abs(A.v)), b = pulse(q("bite"), 0, 0.3, 0.34, 0.5) * w("bite"), lg = pulse(q("bite"), 0.25, 0.45, 0.55, 1) * w("bite"), ro = pulse(q("roar"), 0, 0.2, 0.75, 1) * w("roar"), hu = pulse(q("hurt"), 0, 0.12, 0.4, 1) * w("hurt"), dn = smooth(0, 0.8, q("down")) * w("down"), ea = w("eat"), am = (0.05 + 0.13 * mv) * (1 - dn);
  const br = sin(t * 1.3) * (1 - dn * 0.5), yw = (i) => am * sin(p * 2 - i * 0.75); B.root.position.set(0, 0.012 * br + 0.03 * mv - 0.02 * dn, -0.32 * lg + 0.14 * b); B.root.rotation.set(0.04 * (b + ro), 0, 0.3 * dn + 0.06 * sin(p * 2) * mv - A.tu * 0.03);
  B.pel.rotation.set(0, yw(1) * 0.7, 0); B.sp1.rotation.set(0.04 * (b + ro), -yw(1) * 0.9 + A.tu * 0.1, 0); B.chest.rotation.set(0.05 * (b + ro), -yw(0) * 0.8 + A.tu * 0.12, 0); B.nk1.rotation.set(0.1 * (b + ro) - 0.08 * lg, yw(0) * 0.6 + A.tu * 0.12 + A.look * 0.4 + hu * 0.4, 0);
  const jw = b + ro * 0.95 + 0.07 + 0.03 * sin(t * 0.7) + hu * 0.4 + ea * (0.22 + 0.2 * sin(t * 7)); B.head.rotation.set(jw * 0.42 + 0.05 * lg - 0.05 * dn, yw(0) * 0.4 + A.look * 0.5 + lg * 0.25 * sin(q("bite") * 30), 0.3 * lg * sin(q("bite") * 22)); B.jaw.rotation.x = -jw * 0.42 * (1 - dn);
  for (let i = 1; i <= 5; i++) B["t" + i].rotation.set(0.0, yw(i + 1) * (0.9 + i * 0.32) - A.tu * 0.12 + 0.12 * (b + lg) * sin(t * 14 - i), 0);
  for (const f of ["f", "h"]) for (const S of [1, -1]) { const n = S > 0 ? "R" : "L", o = p * 2 + (f === "f" ? 0 : PI) + (S > 0 ? 0 : PI), sw = sin(o) * 0.5 * mv, up = max(0, cos(o)) * 0.3 * mv; B[f + "A" + n].rotation.set(0, S * sw, S * (up - 0.0) + S * dn * 0.1); B[f + "B" + n].rotation.set(0, -S * sw * 0.3, -S * up * 0.4); B[f + "C" + n].rotation.set(up * -0.6, -S * sw * 0.6, 0); }
  face(u, A, { ear: 0, lid: hu + 1.2 * dn + w("sleep") + 0.2 * w("lie") }, dt);
}

/* ---- jastreb v letu ---- */
function vultureSkin() {
  const S = new Skin({ root: [null, 0, 0, 0], pel: ["root", 0, 0.25, 0], nk1: ["pel", 0, 0.29, -0.24], head: ["nk1", 0, 0.32, -0.42], jaw: ["head", 0, 0.3, -0.46], t1: ["pel", 0, 0.25, 0.24], wAR: ["pel", 0.09, 0.3, -0.1], wBR: ["wAR", 0.48, 0.33, -0.17], wCR: ["wBR", 0.84, 0.33, -0.12], lidR: ["head", 0.03, 0.33, -0.45] }); S.later = []; S.sig = 0.02; S.scale = 0.7;
  S.chain("body", [["pel"], ["nk1", 0.05], ["head", 0.035]], [0, 0.31, -0.6]); S.chain("head", [["head"]], [0, 0.31, -0.6]); S.chain("jaw", [["jaw"]], [0, 0.29, -0.6]); S.chain("tail", [["t1"]], [0, 0.25, 0.6]); S.chain("wg", [["wAR"], ["wBR", 0.06], ["wCR", 0.05]], [1.2, 0.33, 0], 1);
  S.el("body", [0, 0.245, 0.0], [0.115, 0.105, 0.25], 0.05).rc("body", [0, 0.25, 0.1], [0, 0.25, 0.28], 0.08, 0.04, 0.05).rc("body", [0, 0.28, -0.2], [0, 0.32, -0.42], 0.046, 0.028, 0.05); S.el("head", [0, 0.325, -0.445], [0.036, 0.036, 0.05], 0.02).rc("head", [0, 0.32, -0.48], [0, 0.305, -0.55], 0.019, 0.012, 0.012).rc("head", [0, 0.305, -0.55], [0, 0.283, -0.56], 0.011, 0.005, 0.008);
  S.rc("jaw", [0, 0.302, -0.465], [0, 0.293, -0.535], 0.013, 0.007, 0.01, { g: 1 }); S.rc("wg", [0.07, 0.29, -0.09], [0.48, 0.33, -0.17], 0.04, 0.022, 0.05).rc("wg", [0.48, 0.33, -0.17], [0.84, 0.33, -0.12], 0.022, 0.015, 0.02).rc("wg", [0.84, 0.33, -0.12], [0.98, 0.33, -0.05], 0.015, 0.009, 0.02);
  eyes(S, [0.03, 0.333, -0.462], [0.9, 0.1, -0.42], 0.0105, 0.4, { c: "#c98a1c", c2: "#4a2408", pu: 0.5, w: "#3a2418", lid: "#a86a5c", rim: "#1a0f0a" });
  S.paint = (p, x, y, z, nx, ny, nz, c) => { const w = n3(x * 20, y * 20, z * 20); set(p, "#4a3727"); mix(p.a, "#6b523a", 0.5 + w * 0.5); if (c === "wg") mix(p.a, "#33261c", 0.4); if (c === "body" && z < -0.24 || c === "head") { set(p, "#d99a86"); mix(p.a, "#b8695a", 0.4 + 0.4 * w); p.fu = 0.4; if (z < -0.485) { set(p, "#6a6258"); mix(p.a, "#1c1a18", smooth(-0.53, -0.555, z)); p.fu = 0; p.gl = 0.5; } } if (p.g === 1) { set(p, "#5a5148"); p.gl = 0.4; p.fu = 0; } };
  S.mesh([-0.15, 0.12, -0.27, 0.15, 0.38, 0.35], [0.02, 0.02, 0.028]); S.mesh([-0.075, 0.24, -0.6, 0.075, 0.38, -0.24], [0.0115, 0.0115, 0.0125]); for (const s of [1, -1]) S.mesh(s > 0 ? [0.1, 0.22, -0.24, 1.0, 0.39, 0.0] : [-1.0, 0.22, -0.24, -0.1, 0.39, 0.0], [0.034, 0.017, 0.017]); S.mesh([-0.03, 0.27, -0.56, 0.03, 0.32, -0.44], 0.009, 1);
  S.later.forEach((f) => f()); const R = rng(12), up = V3(0, 1, 0), fe = (a, b, w, c0, c1, W, y = 0) => { const m = a.clone().lerp(b, 0.5); m.y += 0.012; b.y -= 0.008; S.tube([a, m, b], (t) => w * (0.45 + 0.55 * sin(min(1, t * 1.6 + 0.15) * PI * 0.5)) * (t > 0.82 ? sqrt(max(0, 1 - ((t - 0.82) / 0.185) ** 2)) : 1), (t) => { const c = [...C(c0)]; mix(c, c1, t); return c; }, W, { n: 5, seg: 4, flat: 0.07, up, fu: 0.7 }); };
  for (const s of [1, -1]) { const n = s > 0 ? "R" : "L", wt = (x) => { const k = smooth(0.42, 0.54, x), q = smooth(0.79, 0.89, x); return [[S.bi["wA" + n], 1 - k], [S.bi["wB" + n], k * (1 - q)], [S.bi["wC" + n], k * q], [0, 0]]; }, ld = (x) => V3(s * x, 0.3 + 0.03 * smooth(0.1, 0.5, x), x < 0.48 ? lerp(-0.09, -0.16, (x - 0.07) / 0.41) : lerp(-0.16, -0.1, (x - 0.48) / 0.4));
    for (let i = 0; i < 15; i++) { const x = 0.1 + i * 0.053, a = ld(x); fe(a, V3(s * (x + 0.02 + i * 0.004), a.y - 0.012, a.z + 0.4 + 0.03 * sin(i * 0.5)), 0.042, "#2c211a", "#17110e", wt(x)); }   // letalna peresa
    for (let i = 0; i < 9; i++) { const t = i / 8, x = 0.86 + t * 0.12, a = ld(min(x, 0.88)); a.x = s * x; a.z += t * 0.03; const q = lerp(0.95, -0.12, t), l = 0.42 - 0.05 * abs(t - 0.6); fe(a, V3(s * (x + cos(q) * l), a.y + 0.01 - t * 0.002, a.z + sin(q) * l), 0.031, "#241b16", "#0f0b0a", wt(x)); }
    for (let r = 2; r >= 0; r--) for (let i = 0; i < 23; i++) { const x = 0.085 + i * 0.0385 + (r % 2) * 0.018, a = ld(x), th = lerp(0.036, 0.013, smooth(0.08, 0.6, x)); a.y += [th, th * 0.75, 0.012][r]; a.z += [-0.024, 0.026, 0.08][r]; const c = ["#7d6144", "#6a5038", "#4a3727"][r]; fe(a, V3(a.x + s * 0.01, a.y - [0.0, 0.006, 0.008][r], a.z + 0.13), 0.029, c, ["#8d7050", "#7a5f43", "#5d4732"][r], wt(x)); }
    for (let i = 0; i < 20; i++) { const x = 0.1 + i * 0.043, a = ld(x), th = lerp(0.036, 0.013, smooth(0.08, 0.6, x)); a.y -= th * 0.8; a.z -= 0.012; fe(a, V3(a.x + s * 0.01, a.y - 0.004, a.z + 0.13), 0.031, "#6a543f", "#80684e", wt(x)); } }
  for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.13; fe(V3(sin(a) * 0.03, 0.255 - abs(i - 4) * 0.002, 0.2), V3(sin(a) * 0.36, 0.25, 0.2 + cos(a) * 0.32), 0.034, "#2c211a", "#17110e", [[S.bi.t1, 1], [0, 0], [0, 0], [0, 0]]); }
  for (let i = 0; i < 96; i++) { const a = i / 48 * TAU + R() * 0.1, u = V3(cos(a), sin(a), 0), q = S.hit([u.x * 0.3, 0.28 + u.y * 0.3, -0.232 + (i > 47 ? 0.014 : 0) + R() * 0.012], [-u.x, -u.y, 0]); S.lock(q, u.clone().multiplyScalar(0.55).add(V3(0, 0, 0.7 + R() * 0.3)).normalize(), 0.042 + R() * 0.018, 0.0075, "#d8c8ac", "#efe2c8", { nr: u, dr: 0, W: [[S.bi.nk1, 0.5], [S.bi.pel, 0.5], [0, 0], [0, 0]] }); }
  S.info = { mouth: [0, 0.28, -0.56], anim: animVulture }; return S;
}
export function vulture() { return make("vulture", template("vulture", vultureSkin, { s: 4, n: 0.008, rim: 0.4 }), 1.15, { r: 0.4, h: 0.5, len: 1.1 }); }
function animVulture(m, s, dt) {
  const u = m.userData, B = u.B, A = u.A || (u.A = { t: Math.random() * 40, ph: Math.random() * 6, fl: 0, tu: 0, bl: 2, bk: 0, ef: 9, es: 1, et: 0, look: 0 }), t = A.t += dt; A.tu = damp(A.tu, s.turn || 0, 3, dt); A.look = damp(A.look, s.look || 0, 4, dt);
  A.fl = damp(A.fl, max(smooth(0.35, 0.75, sin(t * 0.55 + u.mesh.id)), s.act === "flap" || (s.vy || 0) > 0.6 ? 1 : 0), 2.5, dt); A.ph += dt * (5 + 3.5 * A.fl); const f = A.fl, p = A.ph, a = 0.2 + 0.03 * sin(t * 1.1) + f * (0.62 * sin(p) - 0.05), b = -0.06 + f * (0.5 * sin(p - 0.9) - 0.12), c = 0.14 + f * 0.45 * sin(p - 1.6);
  B.root.position.y = -0.05 * f * sin(p - 0.3); B.root.rotation.set(0.04 * sin(t * 0.7), 0, clamp(-A.tu * 0.5, -0.7, 0.7)); for (const S of [1, -1]) { const n = S > 0 ? "R" : "L"; B["wA" + n].rotation.set(f * 0.12 * cos(p), 0, S * a); B["wB" + n].rotation.set(0, S * f * 0.22 * max(0, sin(p - 1.2)), S * b); B["wC" + n].rotation.set(0, S * f * 0.25 * max(0, sin(p - 1.4)), S * c); }
  B.nk1.rotation.set(-0.12 + 0.04 * sin(t * 0.9), A.look * 0.5 + 0.25 * sin(t * 0.43), 0); B.head.rotation.set(-0.1, A.look * 0.5 + 0.25 * sin(t * 0.43 - 0.4), 0); B.t1.rotation.set(-0.06 * sin(p) * f, 0, 0.2 * sin(t * 0.8) - A.tu * 0.2); face(u, A, { ear: 0, lid: 0 }, dt);
}

/* ---- meso na kosti ---- */
const mc = {};
export function meat(big = false) {
  if (!mc[big]) { const S = new Skin({ root: [null, 0, 0, 0] }), q = big ? 1.55 : 1; S.scale = 0.4; S.chain("m", [["root"]], [0, 1, 0]); const h = big ? 1.12 : 1;
    /* krača: kost z glavicama levo, desno raven rez z maščobnim robom */
    S.rc("m", [-0.045, 0, 0], [0.06, 0.004, 0], 0.052 * h, 0.1 * h, 0.03, { one: 1 }).el("m", [0.03, 0.022, 0.018], [0.075 * h, 0.09 * h, 0.088 * h], 0.04, { one: 1 }).rc("m", [-0.075, 0, 0], [-0.098, 0, 0], 0.04 * h, 0.026, 0.03, { one: 1 }); S.P.push({ c: 0, k: 0.022, g: 0, sg: 0.03, sub: true, f: (x) => 0.1 - x }); S.rc("m", [-0.15, 0, 0], [0.04, 0, 0], 0.018, 0.018, 0.006, { one: 1 }); for (const e of [1, -1]) S.el("m", [-0.158, e * 0.0185, 0], [0.026, 0.024, 0.0255], 0.01, { one: 1 });
    S.paint = (p, x, y, z, nx) => { const w = n3(x * 24, y * 24, z * 24), w2 = n3(x * 60, y * 60, z * 60), bo = smooth(-0.116, -0.124, x), rr = hypot(y - 0.008, z - 0.005) / h, cut = smooth(0.55, 0.8, nx) * smooth(0.08, 0.095, x); set(p, "#a34a20"); mix(p.a, "#c8692c", 0.5 + 0.55 * w); mix(p.a, "#6b2a12", abs(w2) * 0.35 + smooth(-0.07, -0.115, x) * 0.5); mix(p.a, "#f3e4c6", bo); mix(p.a, "#d9bd90", bo * (0.5 + 0.5 * w2) * 0.4);
      if (cut > 0) { mix(p.a, "#e58a72", cut); mix(p.a, "#f6c9b0", cut * smooth(0.2, 0.75, w2) * 0.8); mix(p.a, "#fbeed2", cut * smooth(0.076, 0.083, rr)); mix(p.a, "#fbf0d8", cut * smooth(0.027, 0.023, rr)); mix(p.a, "#d8a882", cut * smooth(0.013, 0.009, rr)); } p.b = C("#7a3114"); p.f = bo > 0.1 || cut > 0.2 ? -1 : clamp(0.0025 + 0.003 * w - abs(((x * 0.7 + y * 0.7) / 0.05 % 1 + 1) % 1 - 0.5) * 0.05, -0.05, 0.05) - smooth(0.0, -0.3, y / 0.1) * 0.01; p.gl = bo > 0.5 ? 0.3 : lerp(0.45, 0.3, cut); p.fu = 0.35; };
    S.mesh([-0.2, -0.13, -0.13, 0.2, 0.13, 0.13], [0.0085, 0.0075, 0.0075]); const g = S.geometry(); g.translate(0.04, 0, 0); g.deleteAttribute("skinIndex"); g.deleteAttribute("skinWeight"); g.scale(q, q, q); mc[big] = g; mc.m = mc.m || furMat({ s: 5, d: 0.5, n: 0.004, r: 0.002, rim: 0.4, rough: 0.5 }); }
  const g = new THREE.Group(), m = new THREE.Mesh(mc[big], mc.m); m.userData.shared = true; m.castShadow = m.receiveShadow = true; g.add(m); Object.assign(g.userData, { kind: "meat", big, r: big ? 0.28 : 0.18, h: big ? 0.3 : 0.2 }); return g;
}

/* ===========================================================
   PREDLOGE in kopije
   =========================================================== */
const tpl = new Map();
function template(key, mk, mo) {
  let t = tpl.get(key); if (t) return t; LOW = 1; let geoL; try { geoL = mk().geometry(); } finally { LOW = 0; } const S = mk(), geo = S.geometry(), mat = furMat(mo || {}), bs = S.bones;
  const inv = bs.map((b) => new THREE.Matrix4().makeTranslation(-b.x, -b.y, -b.z)), sph = geo.boundingSphere.clone(); sph.radius *= 1.35;
  tpl.set(key, t = { geo, geoL, mat, bs, inv, sph, bi: S.bi, info: S.info, eyes: S.eyes }); return t;
}
function make(kind, t, scale, u) {
  const g = new THREE.Group(), B = t.bs.map((b) => { const o = new THREE.Bone(); o.name = b.n; return o; }), rig = {}; t.bs.forEach((b, i) => { const p = t.bs[b.p]; B[i].rotation.order = "YXZ"; B[i].position.set(b.x - (p ? p.x : 0), b.y - (p ? p.y : 0), b.z - (p ? p.z : 0)); if (p) B[b.p].add(B[i]); rig[b.n] = B[i]; });
  /* dve mreži na istem okostju: podrobna od blizu, redkejša v daljavi (three.js izbere za vsako kamero posebej) */
  const lod = new THREE.LOD(), sk = (geo) => { const m = new THREE.SkinnedMesh(geo, t.mat); m.userData.shared = true; m.castShadow = m.receiveShadow = true; m.boundingSphere = t.sph; m.scale.setScalar(scale); return m; }, m = sk(t.geo), mL = sk(t.geoL), I4 = new THREE.Matrix4(); m.add(B[0]); m.bind(new THREE.Skeleton(B, t.inv), I4); mL.bind(m.skeleton, I4); mL.visible = false; lod.addLevel(m, 0); lod.addLevel(mL, 8 + 4 * u.h, 0.08); g.add(lod);
  const hb = t.bs[t.bi.head], mouth = new THREE.Object3D(); mouth.position.set(t.info.mouth[0] - hb.x, t.info.mouth[1] - hb.y, t.info.mouth[2] - hb.z); mouth.scale.setScalar(1 / scale); rig.head.add(mouth);
  g.addEventListener("removed", () => m.skeleton.dispose());   // tekstura kosti; ob vrnitvi v prizor nastane znova
  Object.assign(g.userData, { kind, mouth, head: rig.head, mesh: m, B: rig, T: t, sc: scale }, u); return g;
}
export const HEROES = [
  { id: "lev", n: tr("Levček", "Lion Cub"), ic: "🦁", c: "#ffb52e" }, { id: "levinja", n: tr("Levinja", "Lioness"), ic: "🐾", c: "#ff7fa8" },
  { id: "tiger", n: tr("Tigrček", "Tiger Cub"), ic: "🐯", c: "#ff8a2e" }, { id: "beli", n: tr("Beli tiger", "White Tiger"), ic: "❄️", c: "#7fd0ff" },
];
export function hero(k) { const id = HEROES[k].id; return make("hero", template("hero" + id, () => catSkin(id, 0)), 1, { r: 0.32, h: 0.95, len: 1.25, hero: id }); }
export function lioness() { return make("lioness", template("mama", () => catSkin("mama", 1)), 1.46, { r: 0.5, h: 1.3, len: 2.1 }); }
export function rival() { return make("rival", template("raja", () => catSkin("raja", 0.55)), 1.28, { r: 0.45, h: 1.15, len: 1.8 }); }

/* ===========================================================
   GIBANJE: skupna drža (telo, vrat, glava, rep) + noge z obratno
   kinematiko, da tace med korakom mirujejo na tleh
   =========================================================== */
const angY = (y, z) => atan2(z, y);   // kot v ravnini y–z; vrtenje okoli x ga poveča za isti kot
function rigOf(t) {
  if (t.rig) return t.rig; const p = (n) => { const b = t.bs[t.bi[n]]; return [b.y, b.z, b.x]; }, I = t.info, R = t.rig = { pel: p("pel"), sp1: p("sp1"), ch: p("chest"), nk: p("nk1"), hd: p("head"), mo: [I.mouth[1], I.mouth[2]], legs: [] };
  for (const [s, f] of [["R", "f"], ["L", "f"], ["R", "h"], ["L", "h"]]) { const A = p(f + "A" + s), B = p(f + "B" + s), C1 = p(f + "C" + s), D = p(f + "D" + s), o = f === "f" ? R.ch : R.pel, ra = angY(B[0] - A[0], B[1] - A[1]);
    R.legs.push({ n: [f + "A" + s, f + "B" + s, f + "C" + s, f + "D" + s], front: f === "f", sd: s === "R" ? 1 : -1, oy: A[0] - o[0], oz: A[1] - o[1], a: hypot(B[0] - A[0], B[1] - A[1]), b: hypot(C1[0] - B[0], C1[1] - B[1]), ra, rb: angY(C1[0] - B[0], C1[1] - B[1]), cy: C1[0] - D[0], cz: C1[1] - D[1], dy: D[0], dz: D[1], bend: angDf(angY(C1[0] - A[0], C1[1] - A[1]), ra) > 0 ? 1 : -1 }); }
  R.L = R.legs[2].oy + R.pel[0]; R.nl = hypot(R.hd[0] - R.nk[0], R.hd[1] - R.nk[1]); R.na = angY(R.hd[0] - R.nk[0], R.hd[1] - R.nk[1]); return R;
}
const angDf = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const ACTS = ["pounce", "swipe", "roar", "eat", "drink", "sit", "lie", "sleep", "down", "hurt", "graze", "bite", "carry"], ONE = { pounce: 1, swipe: 1, roar: 1, hurt: 1, bite: 1, down: 1 };
const KEYS = ["y", "z", "pit", "pel", "sp", "ch", "nk", "hd", "jaw", "roll", "cyaw", "hyaw", "hroll", "ear", "lid", "tp", "tc", "tng", "gnd", "ghd", "rx", "spl"], P = {}, F = [0, 1, 2, 3].map(() => ({ y: 0, z: 0, x: 0, m: 0, p: 0 }));
let W1 = 1; const add = (o) => { for (const k in o) P[k] += o[k] * W1; }, foot = (i, y, z, m = 0, p = 0, x = 0, w = W1) => { const f = F[i]; f.y += (y - f.y) * w; f.z += (z - f.z) * w; f.m += (m - f.m) * w; f.p += (p - f.p) * w; f.x += (x - f.x) * w; };
const pulse = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t));
/* vsaka drža: q = napredek, t = čas, I = podatki vrste; dolžine v enotah višine kolka */
const POSE = {
  pounce(q) { const g = pulse(q, 0, 0.1, 0.14, 0.26), up = pulse(q, 0.14, 0.32, 0.6, 0.86), dn = pulse(q, 0.6, 0.8, 0.92, 1); add({ y: -0.24 * g - 0.12 * dn, z: 0.08 * g, pit: 0.34 * pulse(q, 0.14, 0.26, 0.36, 0.62) - 0.26 * pulse(q, 0.5, 0.74, 0.86, 1), pel: -0.18 * up + 0.2 * g, ch: 0.16 * up, nk: -0.12 * up, hd: 0.08 * up - 0.1 * dn, jaw: 0.55 * pulse(q, 0.2, 0.45, 0.8, 0.95), ear: 0.7 * up, tp: -0.5 * up });
    const w = up * W1; for (const i of [0, 1]) foot(i, 0.32 + 0.12 * i, -0.72 - 0.06 * i, -0.5, -0.35, (i ? -1 : 1) * 0.1, w); for (const i of [2, 3]) foot(i, 0.22 - 0.05 * (i - 2), lerp(0.75, -0.35, smooth(0.45, 0.8, q)), -0.75, -0.9, 0, w); },
  swipe(q, t, I) { const a = pulse(q, 0, 0.22, 0.34, 0.5), b = pulse(q, 0.3, 0.45, 0.62, 0.9); add({ cyaw: 0.22 * a - 0.38 * b, pit: 0.1 * (a + b), y: -0.05, hd: -0.05, hyaw: -0.05 * a + 0.2 * b, jaw: 0.4 * (a + b), ear: 0.7, z: -0.08 * b, roll: 0.05 * a - 0.05 * b }); const w = max(a, b) * W1; foot(0, lerp(0.6, 0.38, smooth(0.3, 0.5, q)), lerp(-0.28, -0.78, smooth(0.28, 0.45, q)), lerp(-1.1, 0.2, smooth(0.28, 0.42, q)), lerp(-0.6, 0.5, smooth(0.3, 0.42, q)), lerp(0.34, -0.42, smooth(0.3, 0.56, q)), w); },
  roar(q, t) { const a = pulse(q, 0, 0.18, 0.2, 0.36), b = pulse(q, 0.16, 0.3, 0.8, 1), k = sin(t * 46) * 0.018 * b; add({ y: -0.03 * a - 0.05 * b, pit: 0.05 * a + 0.03 * b, ch: 0.06 * a, nk: 0.3 * a - 0.05 * b, hd: 0.12 * a + 0.3 * b + k, z: 0.05 * a - 0.07 * b, jaw: 0.25 * a + 1.3 * b, ear: 0.95 * b, lid: 0.35 * b, hroll: k, tp: -0.35 * b }); foot(0, 0, -0.1, 0, 0, 0.1, b * W1); foot(1, 0, -0.02, 0, 0, -0.1, b * W1); },
  eat(q, t) { const c = sin(t * 8.5), tug = smooth(0.75, 1, sin(t * 1.1)); add({ y: -0.1, pit: -0.12, gnd: 1, ghd: 0.09 * c + 0.12 + 0.2 * tug, jaw: 0.2 + 0.16 * c, hroll: 0.12 * sin(t * 1.7), hyaw: 0.1 * sin(t * 0.9) + tug * 0.12 * sin(t * 16), ear: -0.1, lid: 0.18 }); foot(0, 0, -0.16, 0, 0, 0.1); foot(1, 0, 0.06, 0, 0, -0.1); },
  drink(q, t) { const c = sin(t * 15); add({ y: -0.16, pit: -0.16, gnd: 1, ghd: 0.32 + 0.03 * c, jaw: 0.22 + 0.06 * c, tng: 0.75 + 0.6 * c, ear: 0.1 * sin(t * 0.7), lid: 0.3 }); foot(0, 0, -0.08, 0, 0, 0.12); foot(1, 0, -0.02, 0, 0, -0.12); },
  sit(q, t, I) { if (I.k !== "cat" && I.k !== "hyena") { POSE.lie(q, t, I); return; } const R = RG, y0 = R.pel[0] - 0.6 * R.L, ln = hypot(R.ch[0] - R.pel[0], R.ch[1] - R.pel[1]), sl = atan2(R.ch[0] - R.pel[0], R.pel[1] - R.ch[1]), pt = Math.asin(clamp((R.ch[0] * 0.95 - y0) / ln, 0, 0.8)); add({ y: -0.6, z: (R.ch[1] + ln * cos(pt) - R.pel[1]) / R.L, pit: pt - 0.05 - sl, pel: 0.06, sp: 0.0, ch: -0.06, nk: 0.24 - pt + sl, hd: -0.2, tp: 0.48, tc: 0.1, spl: 0.3 }); for (const i of [2, 3]) foot(i, 0, -0.5, 0.95, 0, (i === 2 ? 1 : -1) * 0.1); for (const i of [0, 1]) foot(i, 0, 0.06, 0, 0, (i ? 1 : -1) * 0.02); },
  lie(q, t, I) { const u = I.k !== "cat" && I.k !== "hyena"; add({ y: I.ly ?? -0.62, z: 0, pit: 0.03 + (I.lp || 0), nk: 0.0, hd: 0.0, tp: 0.42, spl: 0.55 }); if (u) { for (const i of [0, 1]) foot(i, 0.03, 0.1, 1.5, 1.4, (i ? -1 : 1) * 0.06); for (const i of [2, 3]) foot(i, 0.01, -0.3, 1.38, 1.25, (i === 2 ? 1 : -1) * 0.08); } else { foot(0, 0, -0.4, 0.95, 0, 0.04); foot(1, 0, -0.34, 0.95, 0, -0.04); for (const i of [2, 3]) foot(i, 0, -0.2, 0.95, 0, (i === 2 ? 1 : -1) * 0.1); } },
  sleep(q, t, I) { POSE.lie(q, t, I); add({ roll: 0.16, gnd: 0.93, ghd: 0.62, hroll: -0.16, lid: 1.4, ear: 0.25, nk: -0.1, hyaw: 0.1, y: 0.015 * sin(t * 1.5) }); },
  down(q, t, I) { const a = smooth(0, 0.45, q), b = smooth(0.22, 0.85, q); add({ y: (I.k === "cat" || I.k === "hyena" ? -0.5 : -0.36) * a * (1 - b * b * b), nk: -0.25 * b, hd: -0.12 * b, lid: 1.4 * smooth(0.45, 0.8, q), rx: 1.5 * b, ear: 0.3 * b, tp: 0.25 * b, jaw: 0.04 * b, pel: 0.06 * b, ch: -0.06 * b }); W1 *= max(a * 0.4, b); foot(0, 0.12, -0.12, -0.5, -0.5); foot(1, 0.2, 0.06, -0.8, -0.5); foot(2, 0.1, -0.02, -0.25, -0.4); foot(3, 0.16, -0.2, -0.2, -0.4); },
  hurt(q, t) { const a = pulse(q, 0, 0.12, 0.35, 1); add({ y: -0.14 * a, z: 0.14 * a, pit: 0.08 * a, nk: -0.18 * a, hd: -0.22 * a, hyaw: 0.45 * a, hroll: 0.25 * a, ear: 1.1 * a, lid: 0.9 * a, jaw: 0.3 * a, roll: 0.07 * a, tp: 0.4 * a, cyaw: 0.12 * a }); },
  graze(q, t) { const c = sin(t * 7); add({ y: -0.02, gnd: 1, ghd: 0.05 * sin(t * 1.3), jaw: 0.1 + 0.09 * c, hyaw: 0.16 * sin(t * 0.8), hroll: 0.05 * c, ear: 0.1, lid: 0.25 }); foot(0, 0, -0.14); foot(1, 0, 0.1); },
  bite(q, t) { const a = pulse(q, 0, 0.16, 0.2, 0.36), b = pulse(q, 0.2, 0.42, 0.55, 1); add({ z: 0.1 * a - 0.24 * b, y: -0.08 * a - 0.06 * b, nk: 0.12 * a - 0.26 * b, hd: 0.18 * a + 0.12 * b, jaw: 0.95 * pulse(q, 0.02, 0.24, 0.4, 0.48) + 0.1 * b, ear: 0.9 * (a + b), hyaw: 0.2 * sin(q * 34) * pulse(q, 0.45, 0.55, 0.75, 0.95), tp: -0.3 * b, lid: 0.25 * b }); foot(0, 0, -0.16, 0, 0, 0.06, b * W1); },
  carry() { add({ nk: 0.16, hd: 0.03, jaw: 0.24, tp: -0.25 }); },
};
const TPW = [0.75, 0.35, 0.15, 0.02, -0.05, -0.1], _ax = new THREE.Vector3(); let RG = null;
export function animate(m, s = {}, dt = 0.016) {
  const u = m.userData, T = u.T, I = T.info; if (I.anim) return I.anim(m, s, dt);
  const R = RG = rigOf(T), B = u.B, sc = u.sc, L = R.L; let A = u.A; if (!A) A = u.A = { ph: Math.random(), g: 0, rs: 0, tu: 0, cr: 0, look: 0, lp: 0, al: 0, air: 0, vy: 0, t: Math.random() * 50, w: {}, at: {}, bl: rnd(0.5, 4), bk: 0, ef: rnd(0.5, 3), es: 1, et: 0, sw: Math.random() * 9, tt: 0, act: "" };
  dt = min(dt, 0.1); A.t += dt; const t = A.t, act = s.act || "";
  A.rs = damp(A.rs, (s.v || 0) / sc / L, 12, dt); A.tu = damp(A.tu, s.turn || 0, 9, dt); A.cr = damp(A.cr, s.crouch || 0, 9, dt); A.look = damp(A.look, clamp(s.look || 0, -1.3, 1.3), 8, dt); A.lp = damp(A.lp, s.lookP || 0, 8, dt); A.al = damp(A.al, s.alert || 0, 7, dt); A.air = damp(A.air, s.air ? 1 : 0, 14, dt); A.vy = damp(A.vy, s.vy || 0, 12, dt);
  for (const k of ACTS) { if (k === act) { A.w[k] = damp(A.w[k] || 0, 1, k === "sit" || k === "lie" || k === "sleep" ? 6 : 16, dt); A.at[k] = s.at || 0; } else if (A.w[k]) { A.w[k] = damp(A.w[k], 0, 13, dt); if (A.w[k] < 0.004) A.w[k] = 0; } }
  const u4 = I.k !== "cat" && I.k !== "hyena", rest = max(A.w.sit || 0, A.w.lie || 0, A.w.sleep || 0, A.w.down || 0), rs = abs(A.rs), cr = A.cr, K = I.gait || {};
  /* ---- korak: hoja 0, kas 1, galop 2 ---- */
  const k1 = K.trot || 2.7, k2 = K.gallop || 9, gt = smooth(k1, k1 * 1.5, rs) + smooth(k2, k2 * 1.25, rs); A.g = damp(A.g, gt, 9, dt); const g = A.g, g1 = min(g, 1), g2 = max(g - 1, 0), G = (a, b, c) => (g < 1 ? lerp(a, b, g1) : lerp(b, c, g2));
  const eff = max(rs, min(abs(A.tu) * 0.55, 2.2) * (1 - rest)), be = G(0.64, 0.46, K.be || 0.27), Sr = G(lerp(0.42, 0.95, smooth(0, k1, eff)), lerp(0.95, 1.25, smooth(k1, k2, rs)), lerp(1.2, 1.42, smooth(k2, k2 * 1.9, rs))) * (K.S || 1) * (1 - cr * 0.12), fr = eff * be / Sr;
  A.ph = (A.ph + fr * dt * (A.rs < -0.05 ? -1 : 1) + 1) % 1; const ph = A.ph, S = fr > 1e-4 ? A.rs * be / fr : 0, mv = smooth(0.05, 0.7, eff) * (1 - rest), OF = [G(0.75, 1, K.b ? 0.55 : 0.62), G(0.25, 0.5, 0.48), G(0.5, 0.5, K.b ? 0.05 : 0.12), 0];
  for (const k of KEYS) P[k] = 0;
  const run = smooth(0, 1.2, rs), c1 = cos(TAU * ph), s1 = sin(TAU * ph), c2 = cos(2 * TAU * (ph - 0.23));
  for (let i = 0; i < 4; i++) {
    const f = F[i], fr2 = i < 2, q = (ph - OF[i] + 2) % 1, li = (K.lift || 1) * G(0.1, 0.2, fr2 ? 0.36 : 0.26) * mv * (1 - cr * 0.45); f.x = 0;
    if (q < be) { const a = q / be, e = smooth(0.55, 1, a) * mv * G(0.35, 0.55, 0.8); f.y = 0; f.z = lerp(-0.5, 0.5, a) * S; f.m = -e * (fr2 ? 0.75 : 0.6) * (K.fl || 1); f.p = 0; }
    else { const a = (q - be) / (1 - be), e = a * a * (3 - 2 * a), up = sin(PI * min(1, a ** 0.85)); f.y = li * up * (fr2 ? 1 : 0.9); f.z = lerp(0.5, -0.5, e) * S - sin(PI * a) * 0.05 * S * (a > 0.5 ? 1 : 0); f.m = -(fr2 ? G(0.6, 0.95, 1.35) : G(0.4, 0.6, 0.8)) * mv * sin(PI * min(1, a * 0.85 + 0.12)) * (1 - smooth(0.8, 1, a)) * (K.fl || 1); f.p = f.m * (fr2 ? 1.5 : 1.45); }
  }
  /* zibanje telesa */
  P.y += (-0.012 * (1 - g1) - 0.03 * g1 * (1 - g2)) * c2 * mv + 0.045 * g2 * cos(2 * TAU * (ph - 0.43)) - 0.02 * g1 - 0.05 * g2; P.pit += 0.085 * g2 * cos(TAU * (ph - 0.25)) * (K.rock || 1); const fx = c1 * 0.24 * g2 * (K.spine ?? 1); P.pel += fx; P.sp += -fx * 0.95; P.ch += -fx * 0.75; P.nk += fx * 0.55 - P.pit * 0.5; P.hd += fx * 0.12 - P.pit * 0.4;
  P.nk += -0.16 * g2 * (K.nk ?? 1) - 0.05 * g1 + 0.03 * c2 * mv * (1 - g2); P.hd += 0.12 * g2 * (K.nk ?? 1) - 0.02 * c2 * mv; P.cyaw += 0.05 * s1 * mv * (1 - g2); const hipYaw = -0.05 * s1 * mv * (1 - g2), hipRoll = 0.045 * cos(TAU * (ph - 0.25)) * mv * (1 - g2 * 0.6); P.ear += 0.55 * g2; P.tp += -0.32 * g1 - 0.3 * g2; P.jaw += 0.13 * g2;
  /* dihanje */
  const br = sin(t * (1.9 + rs * 0.25)) * (1 - run * 0.6); P.sp += 0.007 * br; P.nk += -0.014 * br; P.y += 0.004 * br;
  if (cr > 0.002) { W1 = cr * (u4 ? 0.4 : 1); add({ y: -0.4, pit: -0.06, nk: -0.86, hd: 0.78, ear: -0.15, tp: 0.12, ch: 0.02 }); }
  if (A.al > 0.002) { W1 = A.al; add({ nk: I.k === "cat" ? 0.08 : 0.2, hd: I.k === "cat" ? 0 : -0.16, ear: -0.7 }); }
  /* v zraku */
  if (A.air > 0.003 && !(A.w.pounce > 0.5)) { const v = clamp(A.vy / 5, -1, 1), r = v * 0.5 + 0.5; W1 = A.air; add({ pit: 0.26 * v, pel: -0.12 * r + 0.1 * (1 - r), ch: 0.12 * r - 0.08 * (1 - r), nk: -0.12 * v, hd: -0.12 * v, tp: -0.35, ear: 0.4 }); foot(0, lerp(0.02, 0.4, r), lerp(-0.42, -0.62, r), lerp(0.05, -0.7, r), lerp(0.25, -0.5, r)); foot(1, lerp(0.1, 0.34, r), lerp(-0.36, -0.5, r), lerp(0, -0.8, r), lerp(0.25, -0.6, r)); foot(2, lerp(0.34, 0.1, r), lerp(-0.12, 0.68, r), lerp(-0.4, -0.7, r), -0.7); foot(3, lerp(0.28, 0.16, r), lerp(-0.02, 0.6, r), lerp(-0.4, -0.75, r), -0.7); }
  for (const k of ACTS) if (A.w[k]) { W1 = A.w[k] * (k === "eat" || k === "drink" || k === "graze" ? 1 - run * 0.8 : 1); POSE[k](A.at[k], t, I); }
  /* ---- trup ---- */
  const lean = clamp(-A.tu * min(rs, 12) * 0.011, -0.3, 0.3), bend = clamp(A.tu * 0.11, -0.4, 0.4), by = P.y * L, bz = P.z * L;
  if (I.gp) P.pit -= I.gp * min(1, P.gnd);
  const a0 = P.pit + P.pel, a1 = a0 + P.sp, a2 = a1 + P.ch, rot = (a, y, z) => [y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)];
  const py = R.pel[0] + by, pz = R.pel[1] + bz; let q1 = rot(a0, R.sp1[0] - R.pel[0], R.sp1[1] - R.pel[1]); const y1 = py + q1[0], z1 = pz + q1[1]; q1 = rot(a1, R.ch[0] - R.sp1[0], R.ch[1] - R.sp1[1]); const y2 = y1 + q1[0], z2 = z1 + q1[1];
  let nk = P.nk, hd = P.hd;
  if (P.gnd > 0.002) {   /* gobec do tal: kot vratu iz višine */
    const w = min(P.gnd, 1), hp = (I.ghd ?? -0.75) + P.ghd, n = rot(a2, R.nk[0] - R.ch[0], R.nk[1] - R.ch[1]), mm = rot(hp, R.mo[0] - R.hd[0], R.mo[1] - R.hd[1]), need = ((I.gy ?? 0.03) * L - mm[0] - y2 - n[0]) / R.nl, N = Math.acos(clamp(need, -0.99, 1)) * -1 - R.na;
    nk = lerp(nk, angDf(0, N) - a2, w); hd = lerp(hd, hp - angDf(0, N), w); }
  const rt = B.root; rt.rotation.z = lean + P.roll; if (P.rx) { const f = P.rx * (u.side || 1); rt.rotation.z += f; rt.position.x = sin(f) * R.pel[0] * 0.95; rt.position.y = abs(sin(f)) * (I.lw ?? 0.15); } else rt.position.set(0, 0, 0);
  B.pel.position.y = R.pel[0] + by; B.pel.position.z = R.pel[1] + bz; B.pel.rotation.set(a0, hipYaw - bend * 0.35, hipRoll); B.sp1.rotation.set(P.sp, bend * 0.6 + (P.cyaw - hipYaw) * 0.45, -hipRoll * 0.6); B.chest.rotation.set(P.ch, bend * 0.6 + (P.cyaw - hipYaw) * 0.55, -hipRoll * 0.6);
  const e1 = 1 + 0.014 * br; B.sp1.scale.set(e1, 1, 1); B.chest.scale.set(1 / e1, 1, 1);
  const ly = A.look + P.hyaw + bend * 0.5 - P.cyaw * 0.6, nn = I.neck || ["nk1"]; for (let i = 0; i < nn.length; i++) B[nn[i]].rotation.set((nk + A.lp * 0.35) / nn.length + (I.nc ? (i ? 1 : -1) * I.nc * clamp(-nk, -0.3, 1) : 0), ly * 0.42 / nn.length, 0); B.head.rotation.set(hd + A.lp * 0.65, ly * 0.58, P.hroll - (lean + P.roll) * 0.6); B.jaw.rotation.x = -max(0, P.jaw) * (I.jw ?? 0.62);
  if (B.tng) { B.tng.position.z = B.tng.userData.z0 ?? (B.tng.userData.z0 = B.tng.position.z); B.tng.position.z -= max(0, P.tng) * 0.05; B.tng.rotation.x = -max(0, P.tng) * 0.5; }
  /* ---- noge: koleno se v zamahu ne dvigne čez hrbet ---- */
  const low = min(1, max(rest, cr, -3.5 * P.y - 0.4, 0)), cm = lerp(u4 ? 0.32 : 0.14, u4 ? 0.12 : -0.1, low);
  for (let i = 0; i < 4; i++) {
    const l = R.legs[i], f = F[i], a = l.front ? a2 : a0, o = rot(a, l.oy, l.oz), sy = (l.front ? y2 : py) + o[0], sz = (l.front ? z2 : pz) + o[1], c = rot(f.m, l.cy, l.cz), ty = l.dy + f.y * L + c[0] - sy, tz = l.dz + f.z * L + c[1] - sz, d = clamp(hypot(ty, tz), max(abs(l.a - l.b) * 1.02 + 0.002, l.front || l.b <= l.a ? 0 : cm * l.a + sqrt(l.b * l.b - (1 - cm * cm) * l.a * l.a) - 0.6 * l.a * rest), (l.a + l.b) * 0.999), ba = angY(ty, tz), al = Math.acos(clamp((l.a * l.a + d * d - l.b * l.b) / (2 * l.a * d), -1, 1)), tA = ba + l.bend * al, tB = angY(cos(ba) * d - cos(tA) * l.a, sin(ba) * d - sin(tA) * l.a), rA = angDf(l.ra, tA), rB = angDf(l.rb, tB), H = B[l.n[0]];
    H.rotation.set(rA - a, f.x * sin(ba) - (l.front ? 0 : l.sd * P.spl), -f.x * cos(ba)); B[l.n[1]].rotation.x = rB - rA; B[l.n[2]].rotation.x = f.m - rB; B[l.n[3]].rotation.x = f.p - f.m;
  }
  /* ---- rep: val, ki teče proti konici, in protiutež v zavoju ---- */
  const n = I.tail || 0; if (n) { A.sw += dt * (1.1 + g1 * 2 + cr * 1.2 + (A.w.swipe || 0) * 5); A.tt = damp(A.tt, -A.tu * 0.16, 5, dt); const am = (I.tw ?? 1) * (0.1 + 0.05 * g1 + (A.w.roar || 0) * 0.12) * (1 - (A.w.sleep || 0) * 0.8) * (1 - (A.w.down || 0)); const Tq = R.tl || (R.tl = Array.from({ length: n }, (_, i) => { const b = T.bs[T.bi["t" + (i + 1)]], e = i < n - 1 ? T.bs[T.bi["t" + (i + 2)]] : null; return e ? [e.y - b.y, e.z - b.z] : null; }));
    const t1r = T.bs[T.bi.t1], tq = rot(a0, t1r.y - R.pel[0], t1r.z - R.pel[1]); let yy = py + tq[0], ab = a0; const fl = (I.tf ?? 0.032), fw = 1 - min(1, abs(P.rx)) - A.air;
    for (let i = 0; i < n; i++) { const b = B["t" + (i + 1)], k = i / n, tip = cr * k * k * 0.5 * sin(t * 5); let x = (P.tp - a0 * 0.85) * TPW[i] * (I.ts ?? 1) + 0.03 * sin(A.sw * 1.3 - i * 0.8) + P.tc * 0.3 + (g1 * 0.05 - rest * 0.02) * (i > 1 ? 1 : 0) + 0.05 * g2 * cos(TAU * ph - i * 0.9);
      /* rep se uleže na tla in ne gre skoznje */
      const v = Tq[i] || Tq[i - 1], ln = hypot(v[0], v[1]), va = angY(v[0], v[1]); let ny = yy + cos(va + ab + x) * ln; if (fw > 0 && ny < fl) { const w = va + ab + x, q = Math.acos(clamp((fl - yy) / ln, -1, 1)); x += (angDf(0, q) - angDf(0, w)) * fw; ny = lerp(ny, fl, fw); } yy = ny; ab += x;
      b.rotation.set(x, am * sin(A.sw * 1.5 - i * 0.75) * (0.5 + k * 1.4) + clamp(A.tt, -0.4, 0.4) * (1 - k * 0.4) + tip + (A.w.sit || A.w.lie || A.w.sleep || 0) * 0.3 * (i > 0 ? 1 : 0.3), 0); } }
  if (I.trunk) { const e = max(A.w.graze || 0, A.w.eat || 0, A.w.drink || 0), cy = 0.5 - 0.5 * cos(t * 0.9), ro = A.w.roar || 0; for (let i = 0; i < I.trunk; i++) B["k" + (i + 1)].rotation.set(0.05 * sin(t * 0.9 - i * 0.7) - 0.04 * i * (1 - e) + ro * 0.42 + e * ([0.1, -0.1, -0.35, -0.6, -0.7][i] * cy + 0.05) - run * 0.03 * i, 0.07 * sin(t * 0.63 - i * 0.6) + A.look * 0.1, 0); P.ear += 0.6 * sin(t * 1.5) * max(0, sin(t * 0.37)); }
  face(u, A, P, dt);
}
/* uhlji in veke */
function face(u, A, P, dt) {
  const B = u.B, T = u.T, ec = T.info.ear || 1; A.ef -= dt; if (A.ef < 0) { A.ef = rnd(1.2, 5); A.es = Math.random() < 0.5 ? 1 : -1; A.et = 0.36; } A.et = max(0, A.et - dt); const fl = A.et > 0 ? sin((0.36 - A.et) / 0.36 * TAU * 1.5) * A.et / 0.36 : 0;
  if (B.earR) for (const s of [1, -1]) { const e = B[s > 0 ? "earR" : "earL"], k = s === A.es ? fl : 0; e.rotation.set(P.ear * 0.55 * ec + k * 0.2, -s * (P.ear * 0.5 * ec + k * 0.5), -s * (max(0, P.ear) * 0.35 * ec + abs(k) * 0.1)); }
  A.bl -= dt; if (A.bl < 0) { A.bl = rnd(1.8, 5.5); A.bk = 0.17; } A.bk = max(0, A.bk - dt); const cl = clamp(max(P.lid, A.bk > 0 ? 1.2 * sin((0.17 - A.bk) / 0.17 * PI) : 0), 0, 1), an = lerp(T.info.lo ?? 1.2, T.info.lc ?? -0.85, cl);
  if (T.eyes) for (const n of ["R", "L"]) { const e = T.eyes[n]; B["lid" + n].quaternion.setFromAxisAngle(_ax.set(-e[1], 0, e[0]).normalize(), an); }
}
/* kiparsko orodje za druge igre (glej dnevnik/kit.js) */
export { Skin, V3, C, mix, n3, rng, furMat, eye, lid, eyes, frame, isLeg, set, template, make, rigOf, catSkin, COAT, TEX, detail, face, ACTS, KEYS, POSE, add as poseAdd, foot as poseFoot, pulse, LOW };
