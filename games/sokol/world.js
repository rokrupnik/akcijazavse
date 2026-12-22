/* ===========================================================
   JEKLENI SOKOL — svet: teren, nebo, voda, rastje, stavbe,
   trki in žarki (za strele in pogled sovražnikov)
   =========================================================== */
import { THREE, TAU, LITE, lerp, clamp, smooth, V, T, M, tex, TM, Batch, scene, renderer, freeTree, wind, shaft, THRU, layout } from "./core.js";

/* ---------- šum ---------- */
const hash = (x, y, s) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 144665); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
export function noise(x, y, s = 1) { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v); return lerp(lerp(hash(a, b, s), hash(a + 1, b, s), p), lerp(hash(a, b + 1, s), hash(a + 1, b + 1, s), p), q) * 2 - 1; }
export const fbm = (x, y, s = 1, o = 4) => { let v = 0, a = 0.5; for (let i = 0; i < o; i++) { v += noise(x, y, s + i) * a; x *= 2.03; y *= 2.03; a *= 0.5; } return v; };
function rng(seed) { let a = seed; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------- luči (stalno število, da se senčilniki ne prevajajo znova) ---------- */
export const sun = new THREE.DirectionalLight("#fff", 3); sun.castShadow = true;
sun.shadow.mapSize.set(LITE ? 1024 : 4096, LITE ? 1024 : 4096); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.09;
export const hemi = new THREE.HemisphereLight("#fff", "#444", 0.5);
/* druga senčna mapa za daljavo: sveti z močjo 0, uporabi se samo njena senca (glej core.js) */
export const sunFar = LITE ? null : new THREE.DirectionalLight("#fff", 0);
scene.add(sun, sun.target, hemi);
if (sunFar) { sunFar.castShadow = true; sunFar.shadow.mapSize.set(2048, 2048); sunFar.shadow.bias = -0.0006; sunFar.shadow.normalBias = 0.35; sunFar.shadow.autoUpdate = false; scene.add(sunFar, sunFar.target); }
export const lampLights = [0, 1, 2].slice(0, LITE ? 1 : 3).map(() => { const l = new THREE.PointLight("#ffd9a0", 0, 26, 1.6); scene.add(l); return l; });

const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sunD: { value: V(0, 1, 0) }, time: { value: 0 }, cloud: { value: 0.5 }, stars: { value: 0 } },
  vertexShader: "varying vec3 vP; void main(){ vP = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }",
  fragmentShader: `varying vec3 vP; uniform vec3 top, hor, sunC, sunD; uniform float time, cloud, stars;
    float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
    float fb(vec2 p){ float v=0.,a=.5; for(int i=0;i<5;i++){ v+=ns(p)*a; p=p*2.1+vec2(3.1,1.7); a*=.5; } return v; }
    void main(){ vec3 d = normalize(vP); float h = max(d.y, 0.0); vec3 c = mix(hor, top, pow(clamp(h*1.4,0.,1.), .55)); float s = max(dot(d, sunD), 0.0);
      c += sunC * (pow(s, 1400.0)*16.0 + pow(s, 130.0)*.4 + pow(s, 9.0)*.1);
      if(stars > 0.0 && d.y > 0.0){ vec2 g = d.xz/(d.y+.35)*90.; vec2 id = floor(g); float r = h2(id); vec2 o = fract(g)-.5; c += stars*step(.965, r)*smoothstep(.22,.0,length(o))*(.5+.5*sin(time*2.+r*90.))*2.2; }
      if(d.y > 0.015){ vec2 p = d.xz/(d.y+.12)*1.3 + time*.006; float k = smoothstep(1.0-cloud, 1.35-cloud*.8, fb(p)+.12) * smoothstep(.015,.2,d.y); float li = clamp(fb(p+sunD.xz*.25)-fb(p)+.6,0.,1.); vec3 cc = mix(hor*1.15+sunC*.22, top*.6+hor*.35, li); c = mix(c, cc, k*.85); }
      gl_FragColor = vec4(c,1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 20), skyMat); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
const pmrem = new THREE.PMREMGenerator(renderer); let envRT = null;

const waterN = tex(256, (x, s) => {
  const h = new Float32Array(s * s), id = x.createImageData(s, s);
  const W = [], R = rng(5); for (let i = 0; i < 34; i++) { const f = 2 + i * 0.55, q = 0.5 + (R() - 0.5) * 2.4; W.push([Math.round(Math.cos(q) * f), Math.round(Math.sin(q) * f), 0.9 / f, R() * TAU]); }
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { let v = 0; for (const [a, b, k, f] of W) v += Math.sin((a * i + b * j) / s * TAU + f) * k; h[j * s + i] = v; }
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const q = (j * s + i) * 4, dx = h[j * s + (i + 1) % s] - h[j * s + (i + s - 1) % s], dy = h[((j + 1) % s) * s + i] - h[((j + s - 1) % s) * s + i]; id.data[q] = clamp(128 - dx * 150, 0, 255); id.data[q + 1] = clamp(128 - dy * 150, 0, 255); id.data[q + 2] = 255; id.data[q + 3] = 255; }
  x.putImageData(id, 0, 0);
}, 1, 1, false);

/* tla: ista tekstura v treh merilih, da se vzorec ne ponavlja */
let tMat = null;
function terrainMat() {
  if (tMat) return tMat; tMat = new THREE.MeshStandardMaterial({ map: T.ground, bumpMap: T.ground, bumpScale: 2.2, vertexColors: true, roughness: 0.97 });
  tMat.onBeforeCompile = (s) => { s.uniforms.turf = { value: T.turf }; s.fragmentShader = "uniform sampler2D turf;\n" + s.fragmentShader.replace("#include <map_fragment>", `{ vec3 a = texture2D(map, vMapUv).rgb, b = texture2D(map, vMapUv.yx*.19+.37).rgb, c = texture2D(map, vMapUv*4.3).rgb, e = texture2D(map, vMapUv*.031).rgb; vec3 q = clamp((a*.5+b*.5)*(.42+c)*(.38+e*1.1)*1.12, 0., 1.6);
   float gk = smoothstep(.0,.05,vColor.g-vColor.r)*step(vColor.b,vColor.r); if(gk > 0.){ float t1 = texture2D(turf, vMapUv*3.1).g, t2 = texture2D(turf, vMapUv.yx*1.27+.21).g, big = texture2D(map, vMapUv*.013+.4).g*.6+e.g*.4; vec3 gq = vec3(.42+1.05*mix(t1,t2,.45))*(.55+b*.75); gq *= mix(vec3(1.32,1.02,.72), vec3(.82,1.,.9), smoothstep(.36,.62,big)); q = mix(q, gq, gk); }
   diffuseColor.rgb *= q; }`); };
  return tMat;
}
/* ===========================================================
   SVET
   =========================================================== */
export class World {
  constructor(o) {
    Object.assign(this, { size: 360, seg: 180, seed: 7, pads: [], minH: -0.9, low: ["#d8c690", "#c9b67e"], mid: ["#5f7f38", "#7a9446"], rock: "#7d776c", high: null, snowH: 1e9, shadowR: 42 }, o);
    this.root = new THREE.Group(); scene.add(this.root);
    this.boxes = []; this.grid = new Map(); this.lamps = []; this.rand = rng(this.seed); this.b = new Batch(); this.time = 0; this.noTree = [];
    this.makeHeights(); this.setSky(); this.makeTerrain(); if (o.water !== undefined) this.makeWater(o.water);
  }
  r(a, b) { return a + this.rand() * (b - a); }

  /* ---- teren ---- */
  makeHeights() {
    const n = this.seg + 1, h = this.hs = new Float32Array(n * n); this.cell = this.size / this.seg;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = i * this.cell - this.size / 2, z = j * this.cell - this.size / 2; let v = this.base(x, z);
      for (const p of this.pads) { const d = p.w ? Math.max(Math.abs(x - p.x) - p.w, Math.abs(z - p.z) - p.d, 0) : Math.max(0, Math.hypot(x - p.x, z - p.z) - p.r); v = lerp(p.h, v, smooth(0, p.f || 14, d)); }
      h[j * n + i] = v;
    }
  }
  H(x, z) {
    const n = this.seg + 1, u = clamp((x + this.size / 2) / this.cell, 0, this.seg - 0.001), v = clamp((z + this.size / 2) / this.cell, 0, this.seg - 0.001), i = u | 0, j = v | 0, a = u - i, b = v - j, h = this.hs;
    const h00 = h[j * n + i], h10 = h[j * n + i + 1], h01 = h[(j + 1) * n + i], h11 = h[(j + 1) * n + i + 1];
    return a + b < 1 ? h00 + (h10 - h00) * a + (h01 - h00) * b : h11 + (h01 - h11) * (1 - a) + (h10 - h11) * (1 - b);
  }
  makeTerrain() {
    const n = this.seg + 1, g = new THREE.PlaneGeometry(this.size, this.size, this.seg, this.seg); g.rotateX(-Math.PI / 2);
    const P = g.attributes.position, U = g.attributes.uv, col = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) P.setY(i, this.hs[i]);
    g.computeVertexNormals(); const N = g.attributes.normal, c = new THREE.Color(), k = new THREE.Color(), A = this.low.map((q) => new THREE.Color(q)), B = this.mid.map((q) => new THREE.Color(q)), R = new THREE.Color(this.rock), S = new THREE.Color(this.high || "#f2f6fa"), D = new THREE.Color(this.dirt || "#8d7a55");
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), w = noise(x * 0.06, z * 0.06, 9) * 0.5 + 0.5;
      c.copy(A[0]).lerp(A[1], w); k.copy(B[0]).lerp(B[1], w); c.lerp(k, smooth(1.1, 2.6, y + noise(x * 0.1, z * 0.1, 3) * 0.7));
      for (const p of this.pads) if (!p.green) { const d = p.w ? Math.max(Math.abs(x - p.x) - p.w, Math.abs(z - p.z) - p.d) : Math.hypot(x - p.x, z - p.z) - p.r; c.lerp(D, 0.75 * (1 - smooth(-3, 4, d + w * 4))); }
      c.lerp(R, smooth(0.86, 0.68, N.getY(i))); if (y > this.snowH) c.lerp(S, smooth(this.snowH, this.snowH + 14, y) * smooth(0.55, 0.75, N.getY(i)));
      col.set([c.r, c.g, c.b], i * 3); const s = this.size > 1000 ? 60 : 6; U.setXY(i, x / s, z / s);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, terrainMat()); m.receiveShadow = true; this.root.add(m); this.terrain = m;
  }
  makeWater(y) {
    this.waterY = y; const big = this.size > 1000; waterN.repeat.set(big ? 46 : 150, big ? 46 : 150);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(7000, 7000), new THREE.MeshStandardMaterial({ color: this.waterC || "#12616e", roughness: 0.12, metalness: 0.1, normalMap: waterN, normalScale: new THREE.Vector2(big ? 0.3 : 0.5, big ? 0.3 : 0.5), transparent: true, opacity: 0.9 }));
    /* dva sloja valov v različnih smereh; v daljavi se umirita */
    const waves = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_maps>", "vec3 mapN = texture2D(normalMap, vNormalMapUv).xyz*2.-1.; mapN.xy += (texture2D(normalMap, vNormalMapUv.yx*vec2(.31,-.31)+wt*vec2(.004,.007)).xy*2.-1.)*1.3; mapN.xy *= normalScale/(1.+length(vViewPosition)*.006); normal = normalize(tbn*mapN);"); };
    m.material.onBeforeCompile = (s) => { s.uniforms.wt = wind; s.fragmentShader = "uniform float wt;\n" + s.fragmentShader; waves(s); }; m.material.customProgramCacheKey = () => "voda" + big + this.size;
    if (!big) {   /* obala: prozorna plitvina in valujoča pena, globina iz višin terena */
      const n = this.seg + 1, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { d[i * 4] = clamp((y - this.hs[i]) / 5 * 255, 0, 255); d[i * 4 + 3] = 255; }
      const dt = new THREE.DataTexture(d, n, n); dt.minFilter = dt.magFilter = THREE.LinearFilter; dt.needsUpdate = true; this.shoreT = dt; const sz = this.size;
      m.material.onBeforeCompile = (s) => { s.uniforms.sh = { value: dt }; s.uniforms.wt = wind; s.vertexShader = "varying vec3 vW;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vW = (modelMatrix*vec4(position,1.)).xyz;");
        s.fragmentShader = "varying vec3 vW; uniform sampler2D sh; uniform float wt;\n" + s.fragmentShader.replace("#include <map_fragment>", `vec2 su = vW.xz/${sz.toFixed(1)}+.5; float dp = (su.x<0.||su.x>1.||su.y<0.||su.y>1.) ? 5. : texture2D(sh, su).r*5.; float sf = 1.-exp(-dp*1.5); float wv = sin(dp*7.-wt*1.4+sin(vW.x*.35)*1.3+sin(vW.z*.41)*1.3); float nz = sin(vW.x*2.3+sin(vW.z*1.7)*2.)*sin(vW.z*2.9+sin(vW.x*1.3)*2.)*.5+.5; float fo = (1.-smoothstep(.0,1.1,dp))*smoothstep(.1,.8,wv*.6+nz*.7)+(1.-smoothstep(.0,.22,dp))*.7; diffuseColor.rgb = mix(mix(vec3(.10,.42,.40), diffuseColor.rgb, sf), vec3(.95), clamp(fo,0.,.9)); diffuseColor.a = mix(clamp(sf*1.05,.12,.94), .95, clamp(fo,0.,1.));`); waves(s); };
    }
    m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = false; this.root.add(m);
  }
  setSky() {
    const s = this.sky, u = skyMat.uniforms, d = V(...s.dir).normalize(); this.sunDir = d;
    u.top.value.set(s.top); u.hor.value.set(s.hor); u.sunC.value.set(s.sunC).multiplyScalar(s.sunGlow ?? 1); u.sunD.value.copy(d); u.cloud.value = s.cloud ?? 0.5; u.stars.value = s.stars || 0;
    sun.color.set(s.sunC); sun.intensity = s.sun; shaft.dir.copy(d); shaft.col.set(s.sunC).multiplyScalar(s.stars ? 0.1 : 0.22); hemi.color.set(s.hemiS || s.hor); hemi.groundColor.set(s.hemiG || "#5a5040"); hemi.intensity = this.hemiI = s.hemi ?? 0.6;
    scene.fog = new THREE.Fog(s.fog || s.hor, s.near, s.far); renderer.toneMappingExposure = s.exp || 1;
    scene.environment = null; if (envRT) envRT.dispose();
    const es = new THREE.Scene(), e = new THREE.Mesh(sky.geometry, skyMat); es.add(e); const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; skyMat.toneMapped = false; envRT = pmrem.fromScene(es, 0.02, 1, 2000); renderer.toneMapping = tm; skyMat.toneMapped = true;
    scene.environment = envRT.texture;
    this.lampOn = !!s.lamps;
  }

  /* ---- trki ---- */
  solid(x0, y0, z0, x1, y1, z1, o) {
    const b = Object.assign({ x0, y0, z0, x1, y1, z1 }, o); this.boxes.push(b);
    for (let i = Math.floor((x0 - 1.5) / 8); i <= Math.floor((x1 + 1.5) / 8); i++) for (let j = Math.floor((z0 - 1.5) / 8); j <= Math.floor((z1 + 1.5) / 8); j++) { const k = i * 4096 + j; let l = this.grid.get(k); if (!l) this.grid.set(k, l = []); l.push(b); }
    return b;
  }
  near(x, z) { return this.grid.get(Math.floor(x / 8) * 4096 + Math.floor(z / 8)) || []; }
  removeSolid(b) { b.off = true; const i = this.boxes.indexOf(b); if (i >= 0) this.boxes.splice(i, 1); }
  hits(x, y, z, r, h) { for (const b of this.near(x, z)) if (!b.off && x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1 && y + 0.55 < b.y1 && y + h > b.y0) return b; return null; }
  floor(x, y, z, r = 0.3) { let g = this.H(x, z); for (const b of this.near(x, z)) if (!b.off && b.y1 <= y + 0.56 && b.y1 > g && x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1) g = b.y1; return g; }
  ok(x, y, z, r, h) { if (this.H(x, z) < this.minH || Math.abs(x) > this.size / 2 - 6 || Math.abs(z) > this.size / 2 - 6) return false; if (this.lim && !this.lim(x, z)) return false; return !this.hits(x, y, z, r, h); }
  /* premik z drsenjem ob stenah; vrne, ali je kaj ustavilo */
  move(p, dx, dz, r, h) {
    /* če je telo v oviri (vstal pod oknom, pristal med zaboji), ga izrini na najbližje prosto mesto */
    if (this.hits(p.x, p.y, p.z, r, h)) out: for (let q = 0.08; q < 2.4; q += 0.08) for (let a = 0; a < 16; a++) { const x = p.x + Math.cos(a * TAU / 16) * q, z = p.z + Math.sin(a * TAU / 16) * q; if (this.ok(x, p.y, z, r, h)) { p.x = x; p.z = z; break out; } }
    let bl = false; const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.3)); dx /= n; dz /= n;
    for (let i = 0; i < n; i++) {
      const g0 = this.H(p.x, p.z);
      if (dx) { const x = p.x + dx, st = this.H(x, p.z) - g0; if (this.ok(x, p.y, p.z, r, h) && (st < Math.abs(dx) * 1.5 || p.y > g0 + 0.5)) p.x = x; else bl = true; }
      if (dz) { const z = p.z + dz, st = this.H(p.x, z) - this.H(p.x, p.z); if (this.ok(p.x, p.y, z, r, h) && (st < Math.abs(dz) * 1.5 || p.y > g0 + 0.5)) p.z = z; else bl = true; }
    }
    return bl;
  }
  /* žarek: teren + kvadri */
  ray(o, d, max, glass) {
    let best = max, hit = null; const ix = 1 / (d.x || 1e-9), iy = 1 / (d.y || 1e-9), iz = 1 / (d.z || 1e-9);
    for (const b of this.boxes) {
      if (glass && b.see) continue;
      const a = (b.x0 - o.x) * ix, a2 = (b.x1 - o.x) * ix, c = (b.y0 - o.y) * iy, c2 = (b.y1 - o.y) * iy, e = (b.z0 - o.z) * iz, e2 = (b.z1 - o.z) * iz;
      const nx = Math.min(a, a2), ny = Math.min(c, c2), nz = Math.min(e, e2), t0 = Math.max(nx, ny, nz), t1 = Math.min(Math.max(a, a2), Math.max(c, c2), Math.max(e, e2));
      if (t0 > t1 || t1 < 0 || t0 < 0 || t0 >= best) continue; best = t0; hit = { t: t0, box: b, n: t0 === nx ? V(-Math.sign(d.x), 0, 0) : t0 === ny ? V(0, -Math.sign(d.y), 0) : V(0, 0, -Math.sign(d.z)) };
    }
    let t = 0, pt = 0; const st = Math.max(0.6, this.cell * 0.5);
    while (t < best) { t = Math.min(best, t + st + t * 0.02); const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y > 90 && d.y >= 0 && this.size < 1000) break;
      if (y < this.H(x, z)) { let a = pt, b = t; for (let i = 0; i < 8; i++) { const m = (a + b) / 2; if (o.y + d.y * m < this.H(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m; } const px = o.x + d.x * b, pz = o.z + d.z * b, e = this.cell; hit = { t: b, ground: true, n: V(this.H(px - e, pz) - this.H(px + e, pz), 2 * e, this.H(px, pz - e) - this.H(px, pz + e)).normalize() }; break; } pt = t; }
    if (hit) hit.p = V(o.x + d.x * hit.t, o.y + d.y * hit.t, o.z + d.z * hit.t); return hit;
  }
  los(a, b) { const d = V(b.x - a.x, b.y - a.y, b.z - a.z), l = d.length(); if (l < 0.5) return true; d.divideScalar(l); return !this.ray(a, d, l - 0.3, true); }

  /* ---- gradniki (y = tla) ---- */
  box(mat, x, y, z, w, h, d, color, solid = true, o) { this.b.box(mat, x, y + h / 2, z, w, h, d, color); if (solid) return this.solid(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, o); }
  clear(x, z, r) { this.noTree.push([x, z, r]); }
  /* hiša: stene z vrati in okni; doors/wins: "nsew" */
  house(x, z, w, d, o = {}) {
    const y = o.y ?? this.H(x, z), h = o.h || 3.4, t = 0.3, mat = o.mat || M.concrete, c = o.c || "#b9b39f", doors = o.doors || "s", wins = o.wins ?? "ew", dw = o.dw || 2;
    this.clear(x, z, Math.max(w, d) * 0.75 + 2); this.box(M.concrete, x, y - 0.6, z, w + 0.6, 0.72, d + 0.6, "#8d8d88"); const f = y + 0.12;
    const wall = (side) => {
      const ns = side === "n" || side === "s", L = ns ? w : d, sx = side === "e" ? w / 2 - t / 2 : side === "w" ? -w / 2 + t / 2 : 0, sz = side === "s" ? d / 2 - t / 2 : side === "n" ? -d / 2 + t / 2 : 0;
      const seg = (a, b, y0, y1) => { if (b - a < 0.05 || y1 - y0 < 0.05) return; const m = (a + b) / 2; ns ? this.box(mat, x + m, f + y0, z + sz, b - a, y1 - y0, t, c) : this.box(mat, x + sx, f + y0, z + m, t, y1 - y0, b - a, c); };
      const trim = (a, b, y0, y1) => { const m = (a + b) / 2; ns ? this.box(M.vc, x + m, f + y0, z + sz, b - a, y1 - y0, t + 0.12, "#3c4246", false) : this.box(M.vc, x + sx, f + y0, z + m, t + 0.12, y1 - y0, b - a, "#3c4246", false); };
      const holes = []; if (doors.includes(side)) holes.push([-dw / 2, dw / 2, 0, Math.min(h - 0.4, o.dh || 2.5)]); if (wins.includes(side)) { const k = Math.max(1, Math.floor(L / 5)); for (let i = 0; i < k; i++) { const m = -L / 2 + (i + 0.5) * L / k + (doors.includes(side) ? (k === 1 ? L * 0.32 : 0) : 0); if (doors.includes(side) && Math.abs(m) < dw / 2 + 0.9) continue; holes.push([m - 0.7, m + 0.7, 1.15, 2.25]); } }
      holes.sort((a, b) => a[0] - b[0]); let p = -L / 2 + (ns ? 0 : t);
      for (const q of holes) { seg(p, q[0], 0, h); seg(q[0], q[1], 0, q[2]); seg(q[0], q[1], q[3], h); trim(q[0] - 0.1, q[1] + 0.1, q[3], q[3] + 0.12); if (q[2]) trim(q[0] - 0.1, q[1] + 0.1, q[2] - 0.08, q[2] + 0.02); p = q[1]; }
      seg(p, L / 2 - (ns ? 0 : t), 0, h);
    };
    "nsew".split("").forEach((s) => { if (!(o.open || "").includes(s)) wall(s); });
    this.box(mat, x, f + h, z, w + 0.7, 0.35, d + 0.7, o.roof || "#6d6a60"); this.box(M.vc, x + w * 0.2, f + h + 0.35, z - d * 0.2, 1.4, 0.8, 1.1, "#8b9094");
    if (o.lamp !== false) this.lamp(x, f + h - 0.25, z, o.lampC || "#ffe2b0", 0.7);
    return f;
  }
  lamp(x, y, z, c = "#ffd9a0", p = 1) { this.b.box(M.glow, x, y, z, 0.7, 0.1, 0.25, c); this.lamps.push({ p: V(x, y - 0.3, z), c, i: p }); }
  pole(x, z, c) { const y = this.H(x, z); this.b.cyl(M.vc, x, y + 2.6, z, 0.07, 0.1, 5.2, "#4a4f52", 8); this.b.box(M.vc, x + 0.45, y + 5.15, z, 1.2, 0.09, 0.12, "#4a4f52"); this.lamp(x + 0.9, y + 5.06, z, c, 1.3); this.solid(x - 0.12, y, z - 0.12, x + 0.12, y + 5, z + 0.12, { see: true }); }
  crate(x, z, s = 1.2, y = this.floor(x, 99, z), c = "#ffffff") { this.box(M.wood, x, y, z, s, s, s, c); for (const a of [-1, 1]) this.b.box(M.vc, x + a * s * 0.36, y + s / 2, z, 0.09, s + 0.04, s + 0.04, "#4a4d44"); }
  container(x, z, c = "#a34a32", ns = false, y = this.H(x, z)) { const w = ns ? 2.6 : 6.2, d = ns ? 6.2 : 2.6; this.clear(x, z, 5); this.box(M.corr, x, y, z, w, 2.7, d, c); for (const a of [-1, 1]) for (const b of [-1, 1]) this.b.box(M.vc, x + a * (w / 2), y + 1.35, z + b * (d / 2), 0.18, 2.75, 0.18, "#33383b"); }
  bags(x, z, len = 4, ns = false) { const y = Math.min(this.H(x, z), this.H(x + (ns ? 0 : len / 2), z + (ns ? len / 2 : 0)), this.H(x - (ns ? 0 : len / 2), z - (ns ? len / 2 : 0))) - 0.1, h = 1.2; this.box(M.bags, x, y, z, ns ? 0.75 : len, h, ns ? len : 0.75, "#ffffff", true, { see: true }); this.box(M.bags, x, y + h - 0.3, z, ns ? 0.5 : len * 0.8, 0.45, ns ? len * 0.8 : 0.5, "#efe5cc", false); }
  fence(x0, z0, x1, z1) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 3)), ns = Math.abs(x1 - x0) < Math.abs(z1 - z0);
    for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, i / n), y = this.H(x, z); this.b.cyl(M.vc, x, y + 1.4, z, 0.05, 0.05, 2.9, "#60676b", 6); this.clear(x, z, 2.5); }
    for (let i = 0; i < n; i++) { const x = lerp(x0, x1, (i + 0.5) / n), z = lerp(z0, z1, (i + 0.5) / n), y = this.H(x, z), l = L / n; for (const k of [0.25, 0.9, 1.55, 2.2, 2.75]) this.b.box(M.vc, x, y + k, z, ns ? 0.03 : l, 0.035, ns ? l : 0.03, "#7b8387"); for (let q = 0; q < 6; q++) { const o = (q + 0.5) / 6 * l - l / 2; this.b.box(M.vc, x + (ns ? 0 : o), y + 1.45, z + (ns ? o : 0), 0.022, 2.6, 0.022, "#7b8387"); } this.solid(x - (ns ? 0.1 : l / 2), y - 1, z - (ns ? l / 2 : 0.1), x + (ns ? 0.1 : l / 2), y + 2.9, z + (ns ? l / 2 : 0.1), { see: true, thin: true }); }
  }
  /* stražni stolp s stopnicami */
  tower(x, z, h = 6, side = 1) {
    const y = this.H(x, z), n = Math.ceil(h / 0.45); this.clear(x, z, 7);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { this.b.cyl(M.vc, x + a * 1.7, y + h / 2, z + b * 1.7, 0.13, 0.16, h, "#4c4636", 6); this.solid(x + a * 1.7 - 0.15, y, z + b * 1.7 - 0.15, x + a * 1.7 + 0.15, y + h, z + b * 1.7 + 0.15); this.b.cyl(M.vc, x + a * 1.7, y + h + 1.4, z + b * 1.7, 0.07, 0.07, 2.8, "#4c4636", 6); }
    this.box(M.wood, x, y + h - 0.25, z, 4.2, 0.25, 4.2, "#b9a88a"); this.box(M.corr, x, y + h + 2.7, z, 4.8, 0.2, 4.8, "#5c6448");
    for (const [a, b, w, d] of [[0, -2, 4.2, 0.15], [0, 2, 4.2, 0.15], [side * 2, 0, 0.15, 4.2]]) this.box(M.wood, x + a, y + h, z + b, w, 1, d, "#a08c68", true, { see: true });
    for (let i = 0; i < n; i++) { const sx = x - side * (2.35 + (n - i) * 0.5), top = y + (i + 1) * h / n; this.box(M.wood, sx, top - 0.2, z, 0.62, 0.2, 1.3, "#a8926c"); if (i % 3 === 0) this.b.cyl(M.vc, sx, (top + y) / 2 - 0.2, z, 0.05, 0.05, top - y, "#4c4636", 5); }
    this.lamp(x, y + h + 2.6, z, "#ffd9a0", 1); return y + h;
  }
  boulder(x, z, s) { const y = this.H(x, z), g = new THREE.SphereGeometry(1, LITE ? 12 : 26, LITE ? 8 : 18), P = g.attributes.position, q = this.rand() * 99; { const U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * Math.max(2, Math.round(s * 2.2)), U.getY(i) * Math.max(1, s * 1.1)); }
    for (let i = 0; i < P.count; i++) { const X = P.getX(i), Y = P.getY(i), Z = P.getZ(i), rg = 1 - Math.abs(noise(X * 1.9 + Y * 1.1 + q, Z * 1.9 - Y * 1.4, 8)), st = Math.max(Math.abs(X * 0.8 + Z * 0.6), Math.abs(Y), Math.abs(Z * 0.8 - X * 0.6)), k = (0.78 / Math.max(0.62, st)) * 0.55 + 0.45 + noise(X * 1.7 + q, Z * 1.7 + Y * 1.3, 5) * 0.3 + (rg - 0.6) * 0.22 + noise(X * 5 + q, Z * 5 + Y * 4, 9) * 0.05; P.setXYZ(i, P.getX(i) * k, P.getY(i) * k, P.getZ(i) * k); } g.computeVertexNormals(); this.b.geo(M.rock, g, TM(x, y + s * 0.25, z, 0, q, 0, s, s * 0.85, s), this.rockC || this.rock); this.solid(x - s * 0.78, y - s, z - s * 0.78, x + s * 0.78, y + s * 0.85, z + s * 0.78); }

  /* ---- rastje ---- */
  scatter(n, tryFn) { const out = []; for (let i = 0; i < n * 6 && out.length < n; i++) { const x = this.r(-0.5, 0.5) * this.size * 0.96, z = this.r(-0.5, 0.5) * this.size * 0.96, y = this.H(x, z); if (Math.abs(this.H(x + 1.5, z) - y) > 1.6 || this.noTree.some((q) => Math.hypot(x - q[0], z - q[1]) < q[2]) || this.pads.some((p) => !p.trees && (p.w ? Math.abs(x - p.x) < p.w + 2 && Math.abs(z - p.z) < p.d + 2 : Math.hypot(x - p.x, z - p.z) < p.r + 1))) continue; if (tryFn(x, y, z)) out.push([x, y, z]); } return out; }
  trees(kind, n, tryFn) {
    if (LITE) n = n * 0.55 | 0;
    const b = new Batch(), R0 = rng(kind.length * 31 + 5), C = new THREE.Color(), NM = V(0, 0, 0);
    /* ploskev z listjem: normala kaže stran od središča krošnje */
    const card = (mat, x, y, z, w, h, rx, ry, rz, c, nx, ny, nz) => { const g = new THREE.PlaneGeometry(w, h); const m = TM(x, y, z, rx, ry, rz); b.geo(mat, g, m, c); const q = b._g(mat).n; NM.set(nx, ny, nz).normalize(); for (let i = q.length - 12; i < q.length; i += 3) { q[i] = NM.x; q[i + 1] = NM.y; q[i + 2] = NM.z; } };
    const sph = (x, y, z, r, c) => { const n = Math.round((LITE ? 7 : 13) + r * r * (LITE ? 5 : 11)); for (let i = 0; i < n; i++) { const u = 1 - 2 * (i + 0.5) / n, a = i * 2.39996 + r, q = Math.sqrt(1 - u * u), dx = q * Math.cos(a), dz = q * Math.sin(a), k = r * (0.55 + R0() * 0.32); C.set(c).multiplyScalar(0.72 + (u * 0.5 + 0.5) * 0.55 + R0() * 0.18); const s = r * (0.85 + R0() * 0.4) + 0.25; card(M.leaf, x + dx * k, y + u * k * 0.8, z + dz * k, s, s, (R0() - 0.5) * 1.5 - u, Math.atan2(dx, dz) + (R0() - 0.5) * 1.4, R0() * TAU, C, dx, u + 0.35, dz); } };
    if (kind === "palm") { for (let i = 0; i < 6; i++) b.cyl(M.bark, Math.sin(i * 0.25) * 0.5 * i * 0.3, 0.6 + i * 1.15, 0, 0.17 - i * 0.012, 0.21 - i * 0.012, 1.25, i % 2 ? "#8a6f4c" : "#7a6040", 7, 0, 0, -0.06 * i); const tx = 1.45; for (let i = 0; i < 15; i++) { const a = i / 15 * TAU * 2 + (i % 2) * 0.2, up = i < 7 ? 0.95 : i < 12 ? 0.5 : 0.1, L = 3.5 + R0() * 0.7, g = new THREE.PlaneGeometry(1.5, L, 2, 7), P = g.attributes.position; g.translate(0, L / 2, 0); for (let k = 0; k < P.count; k++) { const t = P.getY(k) / L, w = P.getX(k), an = up - t * 1.75, d = t * L * 0.9 * Math.cos(up * 0.35 - t * 0.35); P.setXYZ(k, w * (1 - t * 0.2), Math.sin(up) * t * L * 0.75 - t * t * L * 0.72 - Math.abs(w) * (0.25 + t * 0.4), -d); } g.computeVertexNormals(); const N = g.attributes.normal; for (let k = 0; k < N.count; k++) { NM.set(N.getX(k), Math.abs(N.getY(k)) + 0.4, N.getZ(k)).normalize(); N.setXYZ(k, NM.x, NM.y, NM.z); } C.set(i % 3 ? "#5f9a3a" : "#7aa845").multiplyScalar(0.8 + R0() * 0.4); b.geo(M.frond, g, TM(tx, 7.15, 0, 0, a, 0), C); } for (let i = 0; i < 3; i++) b.sph(M.matte, tx + Math.cos(i * 2) * 0.25, 7, Math.sin(i * 2) * 0.25, 0.17, "#6a4a28", 1, 1, 7); }
    else if (kind === "pine") { b.cyl(M.bark, 0, 4, 0, 0.05, 0.27, 8, "#5d4836", 8); const T0 = LITE ? 7 : 11; for (let i = 0; i < T0; i++) { const t = i / (T0 - 1), y = 1.5 + t * 6.3, L = 2.5 * (1 - t * 0.82), n = LITE ? 6 : 9 - (t * 3 | 0); for (let k = 0; k < n; k++) { const a = k / n * TAU + i * 0.7 + R0() * 0.3, dr = 0.32 + (1 - t) * 0.22; for (const sn of [0, 1]) { const l = L * (sn ? 0.86 : 1), g = new THREE.PlaneGeometry(l * 1.05, l); g.translate(0, l / 2, 0); C.set(sn ? "#e8f0f8" : i % 2 ? "#2f5a3d" : "#38684a").multiplyScalar(sn ? 1 : 0.75 + t * 0.4 + R0() * 0.2); b.geo(M.needle, g, TM(0, y + sn * 0.07, 0, -Math.PI / 2 - dr, a, 0), C); const q = b._g(M.needle).n; for (let z = q.length - 12; z < q.length; z += 3) { NM.set(-Math.sin(a), 1.1, -Math.cos(a)).normalize(); q[z] = NM.x; q[z + 1] = NM.y; q[z + 2] = NM.z; } } } } }
    else if (kind === "bush") { sph(0, 0.4, 0, 0.75, "#4b7434"); sph(0.55, 0.3, 0.2, 0.5, "#5a8640"); sph(-0.45, 0.3, -0.3, 0.55, "#42692e"); }
    else if (kind === "tree" || kind === "oak") {   /* deblo z vejami in razgibana krošnja iz manjših šopov */
      const oak = kind === "oak", H0 = oak ? 2.3 : 3.1, W0 = oak ? 2.5 : 1.55, T0 = oak ? 3.7 : 4.9, n = LITE ? 5 : oak ? 12 : 11, G4 = oak ? ["#4a6a30", "#5a7a38", "#3f5c2a", "#6b8440"] : ["#4d7434", "#5d843e", "#42662d", "#6f9148"];
      b.cyl(M.bark, 0, H0 / 2, 0, 0.19, 0.33, H0, "#6b5642", 10); b.cyl(M.bark, 0.08, H0 + T0 * 0.18, 0, 0.09, 0.19, T0 * 0.4, "#6b5642", 8, 0, 0, -0.1); b.cyl(M.bark, 0, 0.12, 0, 0.32, 0.5, 0.35, "#5d4a38", 10);
      for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, a = i * 2.39996 + 0.4, w = Math.sin(Math.min(1, 0.22 + t * 0.95) * Math.PI) ** 0.7 * W0, x = Math.cos(a) * w * (0.6 + R0() * 0.4), z = Math.sin(a) * w * (0.6 + R0() * 0.4), y = H0 + 0.1 + t * (T0 - 1.1) + R0() * 0.3, r = (oak ? 1.05 : 0.95) * (0.8 + R0() * 0.45); sph(x, y, z, r, G4[i % 4]);
        if (i < 5) { const L = Math.hypot(x, z) * 0.95, dy = y - H0 + 0.5, l = Math.hypot(L, dy); const g = new THREE.CylinderGeometry(0.035, 0.09, l, 6); g.translate(0, l / 2, 0); b.geo(M.bark, g, TM(0, H0 - 0.5, 0, Math.atan2(L, dy), Math.atan2(x, z), 0), "#665240"); } }
      if (!LITE) sph(0, H0 + T0 * 0.42, 0, W0 * 0.62, "#34521f");
    }
    else if (kind === "grove") { b.cyl(M.matte, 0, 1.3, 0, 0.2, 0.3, 2.6, "#4d3d2c", 5); sph(0, 3.4, 0, 1.45, "#41662c"); sph(1.1, 2.9, 0.5, 1.1, "#527a36"); sph(-1, 3, -0.6, 1.15, "#3a5c28"); sph(0.2, 4.4, -0.1, 1, "#5e8740"); }
    else if (kind === "fern") { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + R0() * 0.4, L = 0.75 + R0() * 0.4, up = 0.7 + R0() * 0.35, g = new THREE.PlaneGeometry(0.42, L, 2, 5), P = g.attributes.position; g.translate(0, L / 2, 0); for (let k = 0; k < P.count; k++) { const t = P.getY(k) / L, w = P.getX(k); P.setXYZ(k, w, 0.1 + Math.sin(up) * t * L - t * t * L * 0.62 - Math.abs(w) * 0.25, -t * L * 0.85); } g.computeVertexNormals(); const N = g.attributes.normal; for (let k = 0; k < N.count; k++) N.setXYZ(k, N.getX(k) * 0.4, 1, N.getZ(k) * 0.4); C.set(i % 2 ? "#4f7a34" : "#648f40").multiplyScalar(0.8 + R0() * 0.35); b.geo(M.frond, g, TM(0, 0, 0, 0, a, 0), C); } }
    else { b.cyl(M.matte, 0, 1.4, 0, 0.28, 0.32, 2.8, "#4c7445", 9); b.sph(M.matte, 0, 2.8, 0, 0.28, "#4c7445"); b.cyl(M.matte, 0.55, 1.35, 0, 0.16, 0.16, 0.9, "#54804c", 8, 0, 0, Math.PI / 2); b.cyl(M.matte, 0.95, 1.85, 0, 0.16, 0.16, 1.1, "#54804c", 8); b.cyl(M.matte, -0.5, 1.75, 0, 0.14, 0.14, 0.8, "#54804c", 8, 0, 0, Math.PI / 2); b.cyl(M.matte, -0.85, 2.2, 0, 0.14, 0.14, 1, "#54804c", 8); }
    const pts = this.scatter(n, tryFn), d = new THREE.Object3D(), col = new THREE.Color();
    const sets = b.geoms().map(([mat, g]) => { const im = new THREE.InstancedMesh(g, mat, pts.length); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; this.root.add(im); return im; });
    pts.forEach(([x, y, z], i) => { const s = this.r(0.75, 1.3) * (kind === "grove" ? 1.9 : 1); d.position.set(x, y - 0.1, z); d.rotation.set(0, this.r(0, TAU), 0); d.scale.setScalar(s); d.updateMatrix(); const v = this.r(0.8, 1.15); col.setRGB(v, v, v * this.r(0.85, 1)); for (const im of sets) { im.setMatrixAt(i, d.matrix); im.setColorAt(i, col); } if (kind !== "bush" && kind !== "fern") this.solid(x - 0.28, y - 1, z - 0.28, x + 0.28, y + 5 * s, z + 0.28); });
  }
  /* trava, ki se premika z igralcem in valovi v vetru: visoki šopi, gosta kratka trava pod nogami in cvetlice */
  grass(n, cols, minY = 1.8, R = 34, v = 0) {
    if (!v) { this.windU = { value: 0 }; this.grs = []; this.grA = [n, cols, minY, R]; } this._v = v;
    this.grassLayer("t", LITE ? n * 0.3 | 0 : n * 1.7 | 0, cols, minY, R);
    if (!LITE) { this.grassLayer("s", n * 2.6 | 0, cols, minY, 17); this.grassLayer("f", n * 0.09 | 0, cols, minY, 30); }
  }
  grassLayer(kind, n, cols, minY, R) {
    const g = new THREE.BufferGeometry(), P = [], C = [], I = [], cm = new THREE.Color(), c0 = new THREE.Color(cols[0]), c1 = new THREE.Color(cols[1]); c0.lerp(c1, 0.3); cm.copy(c0).lerp(c1, 0.55);
    /* bilka: upognjena, zožena proti vrhu */
    const blade = (ox, oz, a, h, w, bend, seg = 3) => { const o = P.length / 3, dx = Math.cos(a) * w, dz = Math.sin(a) * w; for (let k = 0; k <= seg; k++) { const t = k / seg, q = 1 - t * t * 0.75, bx = ox - Math.sin(a) * bend * t * t, bz = oz + Math.cos(a) * bend * t * t, y = h * (t - t * t * 0.18 * bend / Math.max(h, 0.1)), c = t < 0.5 ? c0.clone().lerp(cm, t * 2) : cm.clone().lerp(c1, t * 2 - 1); if (k === seg) { P.push(bx, y, bz); C.push(c.r, c.g, c.b); } else { P.push(bx - dx * q, y, bz - dz * q, bx + dx * q, y, bz + dz * q); C.push(c.r, c.g, c.b, c.r, c.g, c.b); } } for (let k = 0; k < seg; k++) { const p = o + k * 2; if (k === seg - 1) I.push(p, p + 1, p + 2); else I.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); } };
    if (kind === "t") for (let k = 0; k < (LITE ? 6 : 9); k++) { const a = k * 2.4, r = 0.05 + (k % 3) * 0.07; blade(Math.cos(a) * r, Math.sin(a) * r, a * 1.7, 0.3 + (k % 4) * 0.09, 0.011 + (k % 2) * 0.004, 0.1 + (k % 3) * 0.09); }
    else if (kind === "s") for (let k = 0; k < 8; k++) { const a = k * 2.4, r = 0.04 + k * 0.018; blade(Math.cos(a) * r, Math.sin(a) * r, a * 1.3, 0.1 + (k % 4) * 0.035, 0.008, 0.05 + (k % 3) * 0.03, 2); }
    else for (let f = 0; f < 3; f++) { const ox = [0, 0.14, -0.1][f], oz = [0, 0.08, 0.13][f], h = 0.3 + f * 0.07; blade(ox, oz, f, h, 0.006, 0, 2); const o = P.length / 3; P.push(ox, h + 0.012, oz); C.push(1.4, 0.75, 0.05); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, r = k % 2 ? 0.022 : 0.052; P.push(ox + Math.cos(a) * r, h + (k % 2 ? 0 : 0.018), oz + Math.sin(a) * r); C.push(2, 2, 2); } for (let k = 0; k < 10; k++) I.push(o, o + 1 + (k + 1) % 10, o + 1 + k); }
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(I);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }), u = this.windU;
    mat.onBeforeCompile = (s) => {
      s.uniforms.wt = u; s.vertexShader = "uniform float wt;\n" + s.vertexShader.replace("#include <color_vertex>", `#include <color_vertex>
        { vec4 wp = instanceMatrix * vec4(0.,0.,0.,1.); float a = sin(wp.x*.11+sin(wp.z*.07)*2.)*sin(wp.z*.13+1.7), b = fract(sin(dot(wp.xz, vec2(12.9898,78.233)))*43758.5); ${kind === "f" ? "if(vColor.r > 1.7) vColor = b < .3 ? vec3(.95,.12,.08) : b < .55 ? vec3(1.1,.75,.06) : b < .75 ? vec3(.42,.3,.95) : vec3(1.05); " : "vColor *= mix(vec3(.86,.97,.86), vec3(1.14,1.02,.74), clamp(a*.6+.3+(b-.5)*.5,0.,1.))*(.85+b*.3);"} }`).replace("#include <begin_vertex>", `vec3 transformed = position; { vec4 wp = instanceMatrix * vec4(0.,0.,0.,1.); float gu = sin(wt*.7+wp.x*.09+wp.z*.06)*.5+.6, w = (sin(wt*1.8+wp.x*.35+wp.z*.22)*.5+sin(wt*3.1+wp.x*.9)*.2)*gu; transformed *= smoothstep(${R.toFixed(1)}, ${(R * 0.7).toFixed(1)}, distance(wp.xz, cameraPosition.xz)); transformed.x += w*position.y*.5; transformed.z += w*position.y*.28; }`);
      s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace("gl_FrontFacing ? 1.0 : - 1.0", "1.0")).replace("#include <lights_fragment_end>", THRU(".2"));
    }; mat.customProgramCacheKey = () => "grass" + kind + R;
    const im = new THREE.InstancedMesh(g, mat, n); im.receiveShadow = true; im.frustumCulled = false; this.root.add(im);
    this.grs.push({ v: this._v, n, im, R, minY, kind, p: new Float32Array(n * 2).map(() => this.r(-R, R)), a: new Float32Array(n).map(() => this.r(0, TAU)), init: false, cx: 1e9, cz: 1e9 });
  }
  stepGrass(cx, cz, v = 0) {
    if (this.grs) for (const G of this.grs) {
      G.im.visible = G.v === v; if (G.v !== v) continue; G.im.count = layout.n > 1 ? G.n * 0.62 | 0 : G.n;
      if (Math.hypot(cx - G.cx, cz - G.cz) < 2) continue; G.cx = cx; G.cz = cz; const R = G.R, D = 2 * R, d = this._d || (this._d = new THREE.Object3D());
      for (let i = 0; i < G.a.length; i++) {
        let x = G.p[i * 2], z = G.p[i * 2 + 1], ch = !G.init; const nx = x + Math.round((cx - x) / D) * D, nz = z + Math.round((cz - z) / D) * D; if (nx !== x || nz !== z) ch = true; if (!ch) continue; G.p[i * 2] = x = nx; G.p[i * 2 + 1] = z = nz;
        const y = this.H(x, z); let ok = y > G.minY && Math.abs(this.H(x + 1, z) - y) < 0.7 && (G.kind === "s" || (G.kind === "f" ? noise(x * 0.07, z * 0.07, 33) > 0.1 : noise(x * 0.09, z * 0.09, 21) > -0.35)); if (ok) for (const p of this.pads) if (!p.green && (p.w ? Math.abs(x - p.x) < p.w && Math.abs(z - p.z) < p.d : Math.hypot(x - p.x, z - p.z) < p.r)) { ok = false; break; }
        d.position.set(x, y - 0.03, z); d.rotation.set(0, G.a[i], 0); d.scale.setScalar(ok ? 0.75 + (G.a[i] % 1) * 0.7 : 0); d.updateMatrix(); G.im.setMatrixAt(i, d.matrix);
      }
      G.init = true; G.im.instanceMatrix.needsUpdate = true;
    }
  }
  /* sneg / pepel v zraku */
  flakes(n, color, size, vy, v = 0) { const n0 = n; if (LITE) n = n / 2 | 0; const p = new Float32Array(n * 3).map((_, i) => (i % 3 === 1 ? this.r(0, 16) : this.r(-22, 22))), g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color, size, map: T.dot, transparent: true, depthWrite: false, opacity: 0.85 })); m.frustumCulled = false; this.root.add(m); if (!v) { this.fls = []; this.flA = [n0, color, size, vy]; } this.fls.push({ m, p, vy, v }); }
  /* drugi igralec ima svojo travo in snežinke okoli sebe */
  addView() { if (this.two) return; this.two = true; if (this.grs) this.grass(...this.grA, 1); if (this.fls) this.flakes(...this.flA, 1); }

  finish() { this.stat = this.b.build(); this.stat.traverse((o) => { if (o.isMesh) o.frustumCulled = false; }); this.root.add(this.stat); this.b = new Batch(); }
  addLate(batch) { const g = batch.build(); this.root.add(g); return g; }
  tick(dt) { this.time += dt; this.dt = dt; wind.value = this.time; skyMat.uniforms.time.value = this.time; waterN.offset.set(this.time * 0.012, this.time * 0.008); if (this.windU) this.windU.value = this.time; this.farT = (this.farT ?? 0) - dt; }
  /* priprava za pogled i: nebo, sence, trava in luči okoli igralca. other = položaj soigralca: če sta blizu, si delita senčno mapo. */
  view(i, cam, focus, other) {
    const dt = this.dt || 0; sky.position.copy(cam.position);
    const R = this.shadowR, c = sun.shadow.camera; if (c.right !== R) { c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = R * 7; c.updateProjectionMatrix(); }
    const near = other && focus.distanceTo(other) < R * 0.5, F = this.size > 1000 ? 480 : R * 4, nearF = !other || focus.distanceTo(other) < F * 0.7; const m0 = other ? focus.clone().add(other).multiplyScalar(0.5) : focus, f0 = near ? m0 : focus;
    sun.shadow.autoUpdate = false; if (!(near && i > 0)) {
      const tx = 2 * R / sun.shadow.mapSize.x * 4, fx = Math.round(f0.x / tx) * tx, fy = Math.round(f0.y / tx) * tx, fz = Math.round(f0.z / tx) * tx; sun.target.position.set(fx, fy, fz); sun.position.copy(this.sunDir).multiplyScalar(R * 3).add(sun.target.position); sun.shadow.needsUpdate = true; }
    if (sunFar) {   /* daljne sence: osvežijo se petkrat na sekundo (če sta igralca daleč narazen, za vsakega posebej) */
      const e = sunFar.shadow, k = e.camera, f = nearF ? m0 : focus;
      if (nearF ? this.farT <= 0 && i === 0 : true) { if (nearF) this.farT = 0.2; if (k.right !== F) { k.left = k.bottom = -F; k.right = k.top = F; k.near = 1; k.far = F * 5; k.updateProjectionMatrix(); } const q = 2 * F / 2048 * 8; sunFar.target.position.set(Math.round(f.x / q) * q, Math.round(f.y / q) * q, Math.round(f.z / q) * q); sunFar.position.copy(this.sunDir).multiplyScalar(F * 2).add(sunFar.target.position); e.needsUpdate = true; }
    }
    this.stepGrass(focus.x, focus.z, i);
    if (this.lampOn) { const ls = this.lamps.map((l) => [l, l.p.distanceToSquared(focus)]).sort((a, b) => a[1] - b[1]); lampLights.forEach((L, i) => { const l = ls[i]; if (l && l[1] < 2500) { L.position.copy(l[0].p); L.color.set(l[0].c); L.intensity = 38 * l[0].i * clamp(2 - l[1] / 1250, 0, 1); } else L.intensity = 0; }); }
    if (this.fls) for (const fl of this.fls) { const { m, p, vy } = fl; m.visible = fl.v === i; if (fl.v !== i) continue; m.position.set(cam.position.x, cam.position.y - 6, cam.position.z); const ddx = (fl.x ?? cam.position.x) - cam.position.x, ddz = (fl.z ?? cam.position.z) - cam.position.z; fl.x = cam.position.x; fl.z = cam.position.z; for (let j = 0; j < p.length; j += 3) { p[j] += Math.sin(this.time + j) * 0.4 * dt + ddx + 0.6 * dt; p[j + 1] += vy * dt; p[j + 2] += Math.cos(this.time * 0.8 + j) * 0.4 * dt + ddz; if (p[j + 1] < 0) p[j + 1] += 16; if (p[j + 1] > 16) p[j + 1] -= 16; if (p[j] > 22) p[j] -= 44; if (p[j] < -22) p[j] += 44; if (p[j + 2] > 22) p[j + 2] -= 44; if (p[j + 2] < -22) p[j + 2] += 44; } m.geometry.attributes.position.needsUpdate = true; }
  }
  dispose() { if (this.shoreT) this.shoreT.dispose(); scene.remove(this.root); freeTree(this.root); lampLights.forEach((l) => (l.intensity = 0)); }
}
