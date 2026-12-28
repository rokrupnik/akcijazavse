/* ===========================================================
   BOLHA — luč: sonce in luna, nebo, ura dneva, svetilke, svetlobni snopi,
   prah v zraku ter izračun prostorske svetlobe (razširjanje po mreži)
   =========================================================== */
import { THREE, TAU, LITE, lerp, clamp, smooth, V, scene, renderer, wind, VOL, volT, LV, volAt, M } from "./w-kit.js";
import { shaft, T, views, layout } from "../sokol/core.js";

const C = (c) => new THREE.Color(c);
/* barve po urah: nebo zgoraj, obzorje, sonce, moč sonca, svetloba neba, zvezde, oblaki, megla */
const KEY = [
  [0, "#060b1c", "#16223c", "#a9c3ff", 0.62, "#3a5a94", 0.2, 1, 0.35],
  [4.6, "#0a1228", "#27324c", "#a9c3ff", 0.5, "#3c5a90", 0.2, 0.9, 0.4],
  [5.6, "#30497e", "#d59a86", "#ffb487", 0, "#7f7fa6", 0.28, 0.15, 0.5],
  [6.6, "#4f83c0", "#f6cfa2", "#ffb878", 2.6, "#b9b4c8", 0.62, 0, 0.5],
  [8.5, "#3f83cc", "#d6e6ef", "#ffe2b4", 4.6, "#cfdcec", 0.95, 0, 0.45],
  [12, "#2f78c8", "#cfe3f0", "#fff3da", 5.4, "#d6e4f2", 1.08, 0, 0.42],
  [16, "#3a7cc6", "#d9e4e8", "#ffe6b8", 4.9, "#d8dfe8", 1, 0, 0.42],
  [18.2, "#4d78b4", "#f7c58c", "#ffae62", 3.4, "#d3b6a8", 0.72, 0, 0.5],
  [19.3, "#39508a", "#ee9468", "#ff7a42", 0.9, "#9a83a0", 0.36, 0.1, 0.55],
  [20, "#1d2c58", "#8a6a86", "#ff9a78", 0, "#5a5f8c", 0.24, 0.5, 0.5],
  [21.2, "#0a1330", "#232f50", "#a9c3ff", 0.45, "#3c5e9c", 0.2, 0.95, 0.4],
  [24, "#060b1c", "#16223c", "#a9c3ff", 0.62, "#3a5a94", 0.2, 1, 0.35],
].map((k) => k.map((v) => (typeof v === "string" ? C(v) : v)));

const skyM = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: C("#fff") }, hor: { value: C("#fff") }, sunC: { value: C("#fff") }, sunD: { value: V(0, 1, 0) }, moon: { value: 0 }, wt: wind, cloud: { value: 0.4 }, stars: { value: 0 }, rain: { value: 0 } },
  vertexShader: "varying vec3 vP; void main(){ vP = position; vec4 p = projectionMatrix*vec4(mat3(modelViewMatrix)*position, 1.); gl_Position = p.xyww; }",
  fragmentShader: `varying vec3 vP; uniform vec3 top, hor, sunC, sunD; uniform float wt, cloud, stars, moon, rain;
    float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
    float fb(vec2 p){ float v=0.,a=.5; for(int i=0;i<5;i++){ v+=ns(p)*a; p=p*2.1+vec2(3.1,1.7); a*=.5; } return v; }
    void main(){ vec3 d = normalize(vP); float h = max(d.y, 0.), s = max(dot(d, sunD), 0.); vec3 c = mix(hor, top, pow(clamp(h*1.35,0.,1.), .6));
      c += sunC*(1.-moon)*(pow(s, 1400.)*14. + pow(s, 130.)*.4 + pow(s, 9.)*.12);
      if(moon > 0.){ float a = acos(clamp(dot(d,sunD),-1.,1.)); vec3 r = normalize(cross(sunD, vec3(0.,1.,.1))), u = cross(r, sunD); vec2 q = vec2(dot(d,r),dot(d,u))*26.; float m = smoothstep(.045,.042,a), cr = .72+.28*smoothstep(.3,.62,fb(q+4.)); c = mix(c, vec3(.95,.97,1.)*cr*2.2, m*moon); c += vec3(.5,.6,.9)*moon*(exp(-a*9.)*.35+exp(-a*40.)*.5); }
      if(stars > 0. && d.y > 0.){ vec2 g = d.xz/(d.y+.35)*80., id = floor(g); float r = h2(id); vec2 o = fract(g)-.5-(vec2(h2(id+7.),h2(id+3.))-.5)*.5; c += stars*step(.955, r)*smoothstep(.2,.0,length(o))*(.55+.45*sin(wt*2.+r*90.))*2.; }
      if(d.y > .01){ vec2 p = d.xz/(d.y+.14)*1.15+wt*.004; float cl = cloud+rain*.75, k = smoothstep(1.-cl, 1.38-cl*.8, fb(p)+.13)*smoothstep(.01,.18,d.y); float li = clamp(fb(p+sunD.xz*.25)-fb(p)+.6, 0., 1.); vec3 cc = mix(hor*1.12+sunC*.2*(1.-moon), top*.6+hor*.35, li); c = mix(c, mix(cc, vec3(dot(cc,vec3(.3)))*.7, rain), k*.85); }
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});

export class Light {
  constructor(W) {
    this.W = W; const s = scene; this.t = 0.5; this.lampK = 0; this.lampT = 0; this.rain = 0; this.fogC = C("#fff");
    /* luči drugih iger, ki bi jih kdo uvozil, ne smejo ostati v prizoru */
    for (const o of [...s.children]) if (o.isLight || (o.isObject3D && o.isMesh && o.renderOrder === -10)) s.remove(o);
    const sun = this.sun = new THREE.DirectionalLight("#fff", 3); sun.castShadow = true; sun.shadow.mapSize.set(LITE ? 1024 : 4096, LITE ? 1024 : 4096); sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.12; sun.shadow.radius = 1.6; s.add(sun, sun.target);
    if (!LITE) { const f = this.far = new THREE.DirectionalLight("#fff", 0); f.castShadow = true; f.shadow.mapSize.set(4096, 4096); f.shadow.bias = -0.0006; f.shadow.normalBias = 2.4; f.shadow.autoUpdate = false; f.shadow.radius = 2; s.add(f, f.target); }
    /* sobna svetilka s senco velikanov: ena na pogled, seli se med sobami */
    const l = this.lamp = new THREE.SpotLight("#ffd9a4", 0, 1100, 1.22, 0.55, 1.1); l.castShadow = true; l.shadow.mapSize.set(LITE ? 512 : 2048, LITE ? 512 : 2048); l.shadow.bias = -0.0008; l.shadow.normalBias = 0.8; l.shadow.radius = 2.4; l.shadow.camera.near = 8; l.shadow.autoUpdate = false; s.add(l, l.target); l.position.set(0, 300, 280); l.target.position.set(0, 0, 281);
    this.pts = [0, 1, 2].map(() => { const p = new THREE.PointLight("#ffb066", 0, 420, 1.25); s.add(p); return p; });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 20), skyM); this.sky.frustumCulled = false; this.sky.renderOrder = -10; s.add(this.sky);
    /* odsevi: enkratno okolje z normalizirano svetlostjo (barvo in moč da prostorska svetloba) */
    const es = new THREE.Scene(), em = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: `varying vec3 vP; float bx(vec2 p, vec2 c, vec2 s){ vec2 q = smoothstep(s+.05, s-.05, abs(p-c)); return q.x*q.y; } void main(){ vec3 d = normalize(vP); vec3 c = mix(vec3(.62,.58,.52), vec3(1.12,1.12,1.14), smoothstep(-.7,.7,d.y)); vec2 u = vec2(atan(d.x,d.z), asin(clamp(d.y,-1.,1.))); for(int i=0;i<4;i++){ float a = float(i)*1.5708-2.6; float du = mod(u.x-a+3.14159,6.28318)-3.14159; c += vec3(1.,1.02,1.08)*(bx(vec2(du,u.y),vec2(-.17,.42),vec2(.14,.2))+bx(vec2(du,u.y),vec2(.17,.42),vec2(.14,.2)))*(i==0?5.:i==2?3.:1.2); } gl_FragColor = vec4(c,1.); }` }); em.toneMapped = false; es.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), em)); const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; this.env = new THREE.PMREMGenerator(renderer).fromScene(es, 0.03, 0.1, 50); renderer.toneMapping = tm; s.environment = this.env.texture;
    s.fog = new THREE.Fog("#cdd", 60, 3200); this.ex = [1.2, 1.2]; this.lp = [{ i: -1, k: 0 }, { i: -1, k: 0 }]; this.farT = 0;
    this.shafts(); this.dust();
  }
  /* ---------- izračun prostorske svetlobe ---------- */
  bake() {
    const W = this.W, S = W.S, { nx, ny, nz, c, cy, x0, y0, z0 } = VOL, N = nx * ny * nz, op = new Uint8Array(N), at = (i, j, k) => (k * ny + j) * nx + i;   // op: 0 odprto, 1 ovira
    const O = { d: 0, x: 0, y: 0, z: 0 };
    for (const s of S.all) {
      if (s.off || s.see || s.mat === "glass" || s.nolight) continue; const [bx0, bz0, bx1, bz1] = s.b, i0 = clamp(Math.floor((bx0 - x0) / c - 0.8), 0, nx - 1), i1 = clamp(Math.ceil((bx1 - x0) / c), 0, nx - 1), k0 = clamp(Math.floor((bz0 - z0) / c - 0.8), 0, nz - 1), k1 = clamp(Math.ceil((bz1 - z0) / c), 0, nz - 1), j0 = clamp(Math.floor((s.y0 - y0) / cy - 0.8), 0, ny - 1), j1 = clamp(Math.ceil((s.y1 - y0) / cy), 0, ny - 1);
      const thin = s.t === 0 ? Math.min(s.hx, s.hy, s.hz) : 9, pad = s.t === 2 ? 5 : thin < 7 ? 7.01 - thin : 0; if (s.t === 0 && Math.max(s.hx, s.hy, s.hz) < 5) continue; if (s.t === 1 && s.r0 < 5) continue;
      for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = at(i, j, k); if (op[q]) continue; S._near(s, x0 + (i + 0.5) * c, y0 + (j + 0.5) * cy, z0 + (k + 0.5) * c, O); if (O.d < pad * (s.t === 0 && s.hx > 5 && s.hz > 5 && s.hy > 5 ? 0 : 1) + 0.01) op[q] = 1; }
    }
    /* viri dneva: stolpec do neba je odprt */
    const src = [new Float32Array(N).fill(-1), new Float32Array(N).fill(-1), new Float32Array(N).fill(-1)];
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { const X = x0 + (i + 0.5) * c, Z = z0 + (k + 0.5) * c, inH = X > -664 && X < 664 && Z < 584; if (inH) { continue; } for (let j = ny - 1; j >= 0; j--) { const q = at(i, j, k); if (op[q]) break; src[0][q] = 1; } }
    if (true) for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const X = x0 + (i + 0.5) * c, Z = z0 + (k + 0.5) * c; if (Z < -584 || Math.abs(X) > 664) src[0][at(i, j, k)] = op[at(i, j, k)] ? -1 : 1; }
    const put = (ch, l) => { const i = clamp(Math.floor((l.x - x0) / c), 0, nx - 1), j = clamp(Math.floor((l.y - y0) / cy), 0, ny - 1), k = clamp(Math.floor((l.z - z0) / c), 0, nz - 1), n = l.n || 1; for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) { const q = at(clamp(i + a, 0, nx - 1), j, clamp(k + b, 0, nz - 1)); if (q >= 0 && q < N && !op[q]) src[ch][q] = Math.max(src[ch][q], l.v || 1); } };
    for (const l of W.dayAt || []) put(0, l); for (const l of W.lampsAt) put(1, l); for (const l of W.nightAt) put(2, l);
    /* grobo → fino */
    const solve = (nx, ny, nz, op, sr, L, it, alb) => { const sx = 1, sy = nx, sz = nx * ny; for (let n = 0; n < it; n++) { const fw = n % 2 === 0; for (let kk = 0; kk < nz; kk++) { const k = fw ? kk : nz - 1 - kk; for (let jj = 0; jj < ny; jj++) { const j = fw ? jj : ny - 1 - jj; let q = (k * ny + j) * nx + (fw ? 0 : nx - 1); for (let ii = 0; ii < nx; ii++, q += fw ? 1 : -1) { if (op[q]) continue; const s = sr[q]; if (s >= 0) { L[q] = s; continue; } const i = fw ? ii : nx - 1 - ii, me = L[q] * alb; let v = 0; v += i > 0 ? (op[q - sx] ? me : L[q - sx]) : me; v += i < nx - 1 ? (op[q + sx] ? me : L[q + sx]) : me; v += j > 0 ? (op[q - sy] ? me : L[q - sy]) : me; v += j < ny - 1 ? (op[q + sy] ? me : L[q + sy]) : me; v += k > 0 ? (op[q - sz] ? me : L[q - sz]) : me; v += k < nz - 1 ? (op[q + sz] ? me : L[q + sz]) : me; L[q] = v / 6; } } } } };
    const hx = nx >> 1, hy = ny >> 1, hz = nz >> 1, oh = new Uint8Array(hx * hy * hz), out = []; for (let k = 0; k < hz; k++) for (let j = 0; j < hy; j++) for (let i = 0; i < hx; i++) { let n = 0; for (let e = 0; e < 8; e++) n += op[at(i * 2 + (e & 1), j * 2 + ((e >> 1) & 1), k * 2 + (e >> 2))]; oh[(k * hy + j) * hx + i] = n >= 4 ? 1 : 0; }
    for (let ch = 0; ch < 3; ch++) {
      const sh = new Float32Array(hx * hy * hz).fill(-1), Lh = new Float32Array(hx * hy * hz); for (let k = 0; k < hz; k++) for (let j = 0; j < hy; j++) for (let i = 0; i < hx; i++) { let m = -1; for (let e = 0; e < 8; e++) m = Math.max(m, src[ch][at(i * 2 + (e & 1), j * 2 + ((e >> 1) & 1), k * 2 + (e >> 2))]); const q = (k * hy + j) * hx + i; if (m >= 0) { sh[q] = m; oh[q] = 0; } }
      const alb = [0.97, 0.94, 0.88][ch]; solve(hx, hy, hz, oh, sh, Lh, 110, alb); const L = new Float32Array(N); for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) L[at(i, j, k)] = Lh[(Math.min(k >> 1, hz - 1) * hy + Math.min(j >> 1, hy - 1)) * hx + Math.min(i >> 1, hx - 1)]; solve(nx, ny, nz, op, src[ch], L, 16, alb); out.push(L);
    }
    /* v ovire razširimo svetlobo sosedov, da ploskve ne potemnijo */
    const D = VOL.data; for (let pass = 0; pass < 2; pass++) { const nw = []; for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = at(i, j, k); if (op[q] !== 1) continue; let n = 0, a = 0, b = 0, d = 0; const T = (g) => { if (op[g] !== 1) { n++; a += out[0][g]; b += out[1][g]; d += out[2][g]; } }; if (i) T(q - 1); if (i < nx - 1) T(q + 1); if (j) T(q - nx); if (j < ny - 1) T(q + nx); if (k) T(q - nx * ny); if (k < nz - 1) T(q + nx * ny); if (n) nw.push([q, a / n, b / n, d / n]); } for (const [q, a, b, d] of nw) { const e = Math.floor(q / (nx * ny)) * c + z0 > 584 ? 0.98 : 0.8; out[0][q] = a * e; out[1][q] = b * 0.8; out[2][q] = d * 0.8; op[q] = 2; } }
    const G = [1, 5, 5], Q = [16, 5, 0.6]; for (let q = 0; q < N; q++) { for (let e = 0; e < 3; e++) { const l = clamp(out[e][q] * G[e], 0, 1); D[q * 4 + e] = Math.sqrt(l * (1 + Q[e]) / (1 + Q[e] * l)) * 255; } D[q * 4 + 3] = op[q] ? 0 : 255; } volT.needsUpdate = true; this.op = op;
  }
  /* ---------- svetlobni snopi skozi okna: prosojne plasti vzdolž smeri sonca ---------- */
  shafts() {
    this.sh = []; const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: { col: { value: C("#000") }, wt: wind }, vertexShader: "attribute vec2 a; varying vec2 vA; varying vec3 vW; void main(){ vA = a; vW = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: `varying vec2 vA; varying vec3 vW; uniform vec3 col; uniform float wt; float h3(vec3 p){ return fract(sin(dot(p, vec3(12.99,78.23,37.7)))*43758.5); } float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){ vec3 n = normalize(cross(dFdx(vW), dFdy(vW))), e = normalize(cameraPosition-vW); float d = distance(cameraPosition, vW), k = smoothstep(0.,.12,vA.y)*smoothstep(1.,.88,vA.y)*exp(-vA.x*1.7)*smoothstep(0.,.03,vA.x)*smoothstep(1.,.8,vA.x); k *= pow(abs(dot(n,e)), 2.2)*smoothstep(6.,90.,d)*(.55+.6*n3(vW*.02+vec3(wt*.05,wt*.02,0.))); gl_FragColor = vec4(col*k, 1.); }` }); this.shM = m;
  }
  buildShafts() {
    const d = this.dir, P = [], A = [], I = [], NL = 7; for (const w of this.W.windows) { const X = w.ax === "x", face = X ? -d.z * w.dir : -d.x * w.dir; if (face < 0.12 || d.y < 0.04) continue; const L = Math.min(950, (w.y1 + 60) / Math.max(0.08, d.y)); for (let i = 0; i < NL; i++) { const f = (i + 0.5) / NL, a = lerp(w.a, w.b, f), o = P.length / 3; for (const [y, v] of [[w.y0, 0], [w.y1, 1]]) for (const s of [0, 1]) { const x = X ? a : w.t, z = X ? w.t : a; P.push(x - d.x * L * s, y - d.y * L * s, z - d.z * L * s); A.push(s, v); } I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
    if (!this.shMesh) { const g = new THREE.BufferGeometry(), n = this.W.windows.length * NL; g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 12), 3)); g.setAttribute("a", new THREE.BufferAttribute(new Float32Array(n * 8), 2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(n * 6), 1)); this.shMesh = new THREE.Mesh(g, this.shM); this.shMesh.frustumCulled = false; this.shMesh.renderOrder = 4; this.W.root.add(this.shMesh); }
    const g = this.shMesh.geometry; g.attributes.position.array.set(P); g.attributes.a.array.set(A); g.index.array.set(I); g.attributes.position.needsUpdate = g.attributes.a.needsUpdate = g.index.needsUpdate = true; g.setDrawRange(0, I.length); this.shMesh.visible = I.length > 0;
  }
  /* drobci prahu, za bolho veliki kot žoge; lebdijo okoli kamere */
  dust() {
    const n = LITE ? 150 : 420, p = new Float32Array(n * 3).map(() => Math.random()), g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); const m = this.duM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { wt: wind, k: { value: 0 }, c: { value: C("#fff") }, h: { value: 900 }, t: { value: T.dot } },
      vertexShader: "uniform float wt, h; varying float vA; void main(){ const float R = 90.; vec3 q = position*2.*R; q += vec3(sin(wt*.13+position.y*40.)*9.+wt*1.1, sin(wt*.1+position.x*50.)*7., cos(wt*.11+position.z*60.)*9.); vec3 p = mod(q-cameraPosition+R, 2.*R)-R+cameraPosition; vec4 v = viewMatrix*vec4(p,1.); gl_Position = projectionMatrix*v; float s = .12+fract(position.x*91.7)*.3; gl_PointSize = clamp(s*h*projectionMatrix[1][1]*.5/max(.5,-v.z), 0., 26.); vA = smoothstep(R,R*.6,distance(p,cameraPosition))*smoothstep(2.,9.,-v.z)*(.4+.6*fract(position.z*37.1))*(.6+.4*sin(wt*.8+position.y*90.)); }",
      fragmentShader: "uniform sampler2D t; uniform vec3 c; uniform float k; varying float vA; void main(){ float a = texture2D(t, gl_PointCoord).a; gl_FragColor = vec4(c*a*a*vA*k, 1.); }" }); this.du = new THREE.Points(g, m); this.du.frustumCulled = false; this.du.renderOrder = 6; this.W.root.add(this.du);
  }
  /* ---------- ura dneva t 0..1 (0 = polnoč) ---------- */
  setTime(t) {
    t = ((t % 1) + 1) % 1; const h = t * 24; this.t = t; let i = 0; while (i < KEY.length - 2 && h > KEY[i + 1][0]) i++; const a = KEY[i], b = KEY[i + 1], k = clamp((h - a[0]) / (b[0] - a[0]), 0, 1), q = this.K || (this.K = KEY[0].map((v) => (v.isColor ? v.clone() : v))); for (let e = 1; e < a.length; e++) q[e] = a[e].isColor ? q[e].copy(a[e]).lerp(b[e], k) : lerp(a[e], b[e], k);
    const day = h > 5.6 && h < 20, d = this.dir || (this.dir = V(0, 1, 0)); if (day) { const f = clamp((h - 5.8) / 14, 0.012, 0.988) * Math.PI, el = Math.sin(f) * 0.86; d.set(Math.cos(f), 0, Math.sin(f) * 0.82 + 0.2).normalize().multiplyScalar(Math.cos(el)); d.y = Math.sin(el); } else { const f = ((h < 12 ? h + 24 : h) - 20) / 9.6; d.set(lerp(0.62, -0.55, f), 0.62 + Math.sin(f * Math.PI) * 0.2, 0.62); } d.normalize();
    const r = this.rain, u = skyM.uniforms; u.top.value.copy(q[1]); u.hor.value.copy(q[2]); if (r) { const g = q[2].r * 0.3 + q[2].g * 0.59 + q[2].b * 0.11; u.top.value.lerp(this.gr || (this.gr = C()), 0).lerp(this.gr.setRGB(g * 0.55, g * 0.6, g * 0.68), r * 0.85); u.hor.value.lerp(this.gr.setRGB(g * 0.72, g * 0.77, g * 0.82), r * 0.85); }
    u.sunC.value.copy(q[3]).multiplyScalar((day ? clamp(q[4] / 3, 0, 1) : 0.4) * (1 - r)); u.sunD.value.copy(d); u.moon.value = day ? 0 : clamp(q[4] * 2.6, 0, 1); u.cloud.value = q[8]; u.stars.value = q[7] * (1 - r); u.rain.value = r;
    this.sun.color.copy(q[3]); this.sun.intensity = q[4] * (1 - r * 0.9); this.day = day; this.night = 1 - smooth(0.06, 0.5, q[6]);
    const am = q[6] * (1 - r * 0.35); LV[8] = q[5].r * am; LV[9] = q[5].g * am; LV[10] = q[5].b * am; this.skyL = am; this.lampsApply(); shaft.dir.copy(d); shaft.col.copy(q[3]).multiplyScalar(day ? 0.2 * clamp(q[4] / 3, 0, 1) * (1 - r) : 0.05); (this.shC || (this.shC = C())).copy(shaft.col);
    this.shM.uniforms.col.value.copy(q[3]).multiplyScalar(day ? 0.052 * clamp(q[4] / 4, 0, 1) * (1 - r) : 0.012 * (1 - r)); this.duM.uniforms.c.value.copy(q[3]);
    if (!this.lastD || this.lastD.distanceTo(d) > 0.004) { (this.lastD || (this.lastD = V(0, 0, 0))).copy(d); this.buildShafts(); this.farT = 0; }
  }
  lampsApply() { const k = this.lampK, f = this.flick || 1; LV[12] = 1.3 * k; LV[13] = 0.95 * k; LV[14] = 0.58 * k; const n = this.nightK ?? 1; LV[16] = 0.95 * n * f; LV[17] = 0.56 * n * f; LV[18] = 0.27 * n * f; const b = 0.009 + this.skyL * 0.03 + this.lampK * 0.012; LV[20] = b * 0.9; LV[21] = b; LV[22] = b * 1.25; M.lamp.color.setRGB(3.4 * k + 0.32 * (0.2 + this.skyL), 2.7 * k + 0.31 * (0.2 + this.skyL), 1.8 * k + 0.3 * (0.2 + this.skyL)); }
  tick(dt) { this.lampK += (this.lampT - this.lampK) * Math.min(1, dt * 5); if (Math.abs(this.lampT - this.lampK) < 0.002) this.lampK = this.lampT; const t = this.W.time; this.flick = 0.93 + Math.sin(t * 9.3) * 0.03 + Math.sin(t * 23.1 + 1) * 0.03; this.lampsApply(); this.farT -= dt; for (const l of this.lp) l.k += ((l.go ? 1 : 0) - l.k) * Math.min(1, dt * 7); this.dtv = dt; }
  /* priprava za pogled i; focus = bolha */
  view(i, cam, focus, other) {
    const W = this.W, R = 78, sun = this.sun, c = sun.shadow.camera, D = 1500; if (c.right !== R) { c.left = c.bottom = -R; c.right = c.top = R; c.near = 10; c.far = 2600; c.updateProjectionMatrix(); }
    const tx = 2 * R / sun.shadow.mapSize.x * 8, rn = (v) => Math.round(v / tx) * tx; /* bolhi blizu skupaj si delita isto senčno sliko (v dvoje prihrani cel izris) */ const sh = other && Math.hypot(focus.x - other.x, focus.y - other.y, focus.z - other.z) < 54, mid = (a) => (sh ? (focus[a] + other[a]) / 2 : focus[a]); sun.target.position.set(rn(mid("x")), rn(mid("y")), rn(mid("z"))); sun.position.copy(this.dir).multiplyScalar(D).add(sun.target.position); sun.target.updateMatrixWorld(); sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = this.sun.intensity > 0.01 && !(sh && i > 0);
    if (this.far && i === 0 && (this.farT <= 0 || W.shadowDirty)) { this.farT = 0.25; W.shadowDirty = false; const f = this.far, k = f.shadow.camera, F = 1130; if (k.right !== F) { k.left = k.bottom = -F; k.right = k.top = F; k.near = 10; k.far = 4200; k.updateProjectionMatrix(); } f.target.position.set(0, 0, 440); f.position.copy(this.dir).multiplyScalar(2100).add(f.target.position); f.target.updateMatrixWorld(); f.shadow.needsUpdate = this.sun.intensity > 0.01; }
    /* sobna svetilka: najbližja v isti sobi; ob menjavi se za hip zatemni */
    const lp = this.lp[i], L = this.lamp, rm = W.roomAt(focus.x, focus.z); let best = -1, bd = 1e9; W.lampsAt.forEach((l, k) => { if (!l.main) return; const d = Math.hypot(l.x - focus.x, l.z - focus.z) + (rm && l.room === rm.id ? 0 : 900); if (d < bd) { bd = d; best = k; } }); if (lp.i < 0) lp.i = best; lp.go = lp.i === best; if (!lp.go && lp.k < 0.05) lp.i = best; const l = W.lampsAt[lp.i];
    if (l) { L.position.set(l.x, l.y - 14, l.z); L.target.position.set(l.x + 0.01, 0, l.z + 0.5); L.target.updateMatrixWorld(); L.intensity = 520 * this.lampK * lp.k * (l.p || 1); if (i === 0) this.fr = (this.fr || 0) + 1; L.shadow.needsUpdate = L.intensity > 1 && (this.lampOn !== lp.i || (i === 0 && this.fr % 2 === 0) || !!this.snap); this.lampOn = lp.i; }
    /* nočne lučke, ogenj, zaslon: tri najbližje */
    const ls = W.nightAt.map((n) => [n, Math.hypot(n.x - focus.x, n.z - focus.z)]).sort((a, b) => a[1] - b[1]); this.pts.forEach((p, k) => { const e = ls[k]; if (!e) { p.intensity = 0; return; } const n = e[0]; p.position.set(n.x + (n.ox || 0), n.y + (n.oy || 0), n.z + (n.oz || 0)); p.color.set(n.c || "#ffb066"); const on = n.level ? n.level() : 1; p.intensity = 95 * (n.p || 1) * on * (n.flick ? this.flick * 1.05 : 1) * smooth(900, 500, e[1]); });
    /* oči se privadijo: noter je slika svetlejša; megla ima barvo svetlobe ob kameri */
    const v = volAt(cam.position.x, cam.position.y, cam.position.z, this.va || (this.va = [0, 0, 0])), out = !rm || rm.out, lum = v[0] * this.skyL + v[1] * 0.75 * this.lampK + v[2] * 0.5 + 0.02 + (out ? this.sun.intensity * 0.08 : this.sun.intensity * 0.025), ex = clamp(0.62 / (lum + 0.16), 0.62, 3) * (1 + (out ? 0.9 * this.night : 0)); this.ex[i] += (ex - this.ex[i]) * (this.snap ? 1 : Math.min(1, (this.dtv || 0.016) * 1.6)); renderer.toneMappingExposure = this.ex[i];
    const q = this.K, f = scene.fog, o = out ? 1 : 0; this.fo = this.fo || [o, o]; this.fo[i] += (o - this.fo[i]) * (this.snap ? 1 : Math.min(1, (this.dtv || 0.016) * 2)); const w = this.fo[i]; shaft.col.copy(this.shC).multiplyScalar(0.12 + 0.88 * w); const a = 0.5 * v[0] + 0.02; f.color.setRGB(lerp(LV[8] * a + LV[12] * v[1] * 0.4 + 0.004, skyM.uniforms.hor.value.r, w), lerp(LV[9] * a + LV[13] * v[1] * 0.4 + 0.004, skyM.uniforms.hor.value.g, w), lerp(LV[10] * a + LV[14] * v[1] * 0.4 + 0.005, skyM.uniforms.hor.value.b, w)); f.near = lerp(120, 500, w); f.far = lerp(2600, 5600, w) * (1 - this.rain * 0.35 * w); void q;
    this.duM.uniforms.k.value = (this.day ? 0.55 * clamp(this.sun.intensity / 4, 0, 1) * (0.25 + v[0]) : 0.05) + this.lampK * v[1] * 0.12; this.duM.uniforms.h.value = renderer.domElement.height * (layout.n > 1 && layout.o === "tb" ? 0.5 : 1); if (i === layout.n - 1) this.snap = false;
  }
  dispose() { scene.remove(this.sun, this.sun.target, this.lamp, this.lamp.target, this.sky, ...this.pts); if (this.far) scene.remove(this.far, this.far.target); this.env.dispose(); scene.environment = null; }
}
export { skyM };
