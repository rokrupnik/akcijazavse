/* ===========================================================
   ANDREJEV DNEVNIK ŽIVALI — nebo: deli dneva in dež.

   const day = new Day(R);          R iz build(id): R.W, R.pal { jutro, dan, vecer, noc }
   day.set("vecer");                gladek prehod (4 s); day.set("noc", true) takoj
   day.rain(true);                  dež; R.snow → sneg; R.under → brez dežja, svetlobni snopi
   day.tick(dt, views);             vsako sličico, po W.tick in pred render()
   day.dispose();                   pred W.dispose()

   Branje (tudi za R.tick(dt, t, day)):  day.phase, day.k = nočnost 0..1, day.dusk = zlata svetloba 0..1,
   day.rk = moč dežja 0..1, day.wet = mokrota tal 0..1 (izgine počasi), day.busy = prehod traja,
   day.F = trenutna paleta (barve so THREE.Color). V paleti so lahko tudi lastni ključi: barve, števila in
   smeri se vse zlivajo enako. Posebni ključi, ki jih razume Day:
     waterC barva vode · mount, snow barvi daljnih gora · cuL, cuD, cuO osvetljena/senčna barva in prosojnost oblakov (W.clouds)
     lamps 0..1 svetilke (W.lamp) · moon velikost lune (1; 0 = brez)
   Dodatno na R: wetMats [materiali, ki se v dežju zmočijo] (privzeto tla), shafts:false (brez snopov), rainbow:false.
   Ob gradnji sveta naj velja sky: pal.dan.
   =========================================================== */
import { THREE, TAU, LITE, V, tex, lerp, clamp, smooth, damp, scene, renderer, shaft, wind, layout } from "../sokol/core.js";
import { sun, hemi, lampLights } from "../sokol/world.js";

const C = (c) => new THREE.Color(c), DEF = { top: "#2f78c4", hor: "#cfe2ee", sunC: "#fff2d8", dir: [0.4, 0.7, 0.4], sun: 3.6, hemi: 0.8, exp: 1, hemiG: "#5a5040", near: 40, far: 500, cloud: 0.4, sunGlow: 1, stars: 0, lamps: 0, moon: 1 };
const isC = (v) => v && v.isColor, isV = (v) => v && v.isVector3, lum = (c) => c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
const cp = (p) => { const o = {}; for (const k in p) o[k] = isC(p[k]) || isV(p[k]) ? p[k].clone() : p[k]; return o; };
const conv = (v) => (typeof v === "string" ? C(v) : Array.isArray(v) ? V(...v) : isC(v) || isV(v) ? v.clone() : +v || 0);
/* vse faze dobijo iste ključe */
function palettes(pal) {
  const base = { ...DEF, ...(pal.dan || Object.values(pal)[0]) }, keys = new Set(Object.keys(base)); for (const n in pal) for (const k in pal[n]) keys.add(k);
  const out = {}; for (const n in pal) { const s = pal[n], o = out[n] = {}; for (const k of keys) { if (["fog", "hemiS"].includes(k)) continue; o[k] = conv(s[k] ?? (k in DEF && k !== "hemiG" ? DEF[k] : undefined) ?? base[k] ?? Object.values(pal).find((q) => q[k] !== undefined)[k]); } o.fog = conv(s.fog || s.hor); o.hemiS = conv(s.hemiS || s.hor); o.dir.normalize(); }
  return out;
}
const slerp = (o, a, b, t) => { const w = Math.acos(clamp(a.dot(b), -1, 1)); if (w < 1e-3 || w > 3.1) return o.copy(a).lerp(b, t).normalize(); const s = Math.sin(w), u = Math.sin((1 - t) * w) / s, v = Math.sin(t * w) / s; return o.set(a.x * u + b.x * v, a.y * u + b.y * v, a.z * u + b.z * v).normalize(); };
const SAME = "#include <tonemapping_fragment>\n#include <colorspace_fragment>\n";

/* daljne gore: v barvah oglišč so zapisani deleži (r = meglica, g = gora, b = sneg), barve pa se spreminjajo s časom dneva */
export function ridgeMat(o = {}) {
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexColors: true, fog: false, ...o, uniforms: { hz: { value: C("#cde") }, hi: { value: C("#68b") }, sn: { value: C("#fff") } }, vertexShader: "varying vec3 vC; void main(){ vC = color; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: `varying vec3 vC; uniform vec3 hz, hi, sn; void main(){ gl_FragColor = vec4(hz*vC.r+hi*vC.g+sn*vC.b, 1.);\n${SAME}}` });
}
/* polna luna */
let moonT = null;
const moonTex = () => moonT || (moonT = tex(256, (x, s) => {
  let a = 9; const R = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }, c = s / 2, r = s * 0.46; for (let i = 0; i < 9; i++) R(); x.beginPath(); x.arc(c, c, r, 0, TAU); x.fillStyle = "#f6f3e6"; x.fill(); x.save(); x.clip();
  for (const [u, v, q, k] of [[0.36, 0.34, 0.17, 0.3], [0.55, 0.3, 0.12, 0.28], [0.62, 0.46, 0.15, 0.26], [0.33, 0.56, 0.13, 0.24], [0.48, 0.62, 0.1, 0.18], [0.7, 0.62, 0.07, 0.2]]) for (let i = 0; i < 16; i++) { const px = (u + (R() - 0.5) * q * 1.3) * s, py = (v + (R() - 0.5) * q * 1.3) * s, z = q * s * (0.25 + R() * 0.35), g = x.createRadialGradient(px, py, 0, px, py, z); g.addColorStop(0, `rgba(132,146,176,${k * 0.5})`); g.addColorStop(1, "rgba(132,146,176,0)"); x.fillStyle = g; x.fillRect(0, 0, s, s); }
  for (let i = 0; i < 44; i++) { const q = R() * TAU, d = Math.sqrt(R()) * r * 0.92, z = 1.5 + R() * R() * 8, px = c + Math.cos(q) * d, py = c + Math.sin(q) * d; x.fillStyle = "rgba(120,132,160,.2)"; x.beginPath(); x.arc(px, py, z, 0, TAU); x.fill(); x.fillStyle = "rgba(255,255,250,.32)"; x.beginPath(); x.arc(px + z * 0.18, py + z * 0.18, z * 0.8, 0, TAU); x.fill(); } x.restore();
}));
function moonMesh() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { t: { value: moonTex() }, d: { value: V(0, 1, 0) }, k: { value: 0 }, s: { value: 1 } },
    vertexShader: "varying vec2 vU; uniform vec3 d; uniform float s; void main(){ vU = uv*2.-1.; vec4 p = viewMatrix*vec4(cameraPosition+d*1000.,1.); p.xy += position.xy*s*520.; gl_Position = projectionMatrix*p; gl_Position.z = gl_Position.w*.99999; }",
    fragmentShader: `varying vec2 vU; uniform sampler2D t; uniform float k; void main(){ float r = length(vU), q = .24; vec4 c = texture2D(t, vU/q*.5*.98+.5); float in1 = step(r, q*1.02)*c.a; vec3 g = vec3(.55,.72,1.)*(pow(max(0.,1.-r), 3.5)*.38); vec3 col = mix(g, c.rgb*vec3(1.12,1.14,1.2), in1); gl_FragColor = vec4(col, max(in1, clamp(pow(max(0.,1.-r),3.5)*.5,0.,1.))*k);\n${SAME}}` }));
  m.frustumCulled = false; m.renderOrder = -9.5; return m;
}
/* kaplje ali snežinke: v senčilniku se ovijejo okrog kamere, zato isti model velja za oba igralca */
function fallMesh(snow) {
  const n = LITE ? 900 : snow ? 5200 : 4200, g = new THREE.InstancedBufferGeometry(), o = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) o[i] = i % 4 === 3 ? (i / 4 | 0) / n : Math.random();
  g.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.5, 1, 0, 0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); g.setAttribute("o", new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = 0;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: { wt: wind, k: { value: 0 }, c: { value: C("#fff") } },
    vertexShader: snow ? `attribute vec4 o; uniform float wt; varying vec2 vU; varying float vA; void main(){ vec3 B = vec3(30.,18.,30.); float r = fract(o.w*37.7); vec3 p = o.xyz*B; p.y -= wt*(1.3+r*1.1); p.x += wt*1.5+sin(wt*1.1+o.z*40.)*.45; p.z += wt*.5+cos(wt*.9+o.x*40.)*.45;
        p = mod(p-cameraPosition+B*.5, B)-B*.5+cameraPosition; vec4 q = viewMatrix*vec4(p,1.); float d = -q.z, s = max(.034+r*.05, d*.0032); vU = vec2(position.x*2., position.y*2.-1.); q.xy += vU*s*.5; vA = smoothstep(.35,1.4,d)*smoothstep(15.,9.,length(p-cameraPosition)); gl_Position = projectionMatrix*q; }`
      : `attribute vec4 o; uniform float wt; varying vec2 vU; varying float vA; void main(){ vec3 B = vec3(26.,16.,26.); float r = fract(o.w*37.7); vec3 ax = normalize(vec3(.09,-1.,.04)), p = o.xyz*B+ax*wt*(12.+r*4.); p = mod(p-cameraPosition+B*.5, B)-B*.5+cameraPosition;
        vec3 v = p-cameraPosition, sd = normalize(cross(ax, v)); float d = length(v); p += sd*position.x*(.005+d*.0013)-ax*position.y*(.34+r*.3); vU = vec2(position.x*2., position.y); vA = smoothstep(.6,2.2,d)*smoothstep(13.,8.,d)*(.6+r*.4); gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: snow ? `varying vec2 vU; varying float vA; uniform float k; uniform vec3 c; void main(){ float r = length(vU); gl_FragColor = vec4(c, smoothstep(1.,.25,r)*vA*.9*min(1.,k*3.));\n${SAME}}` : `varying vec2 vU; varying float vA; uniform float k; uniform vec3 c; void main(){ gl_FragColor = vec4(c, (1.-vU.x*vU.x)*smoothstep(0.,.25,vU.y)*smoothstep(1.,.5,vU.y)*vA*.62*min(1.,k*3.));\n${SAME}}` }));
  m.frustumCulled = false; m.renderOrder = 8; m.visible = false; m.userData.n = n; return m;
}
/* kolobarji na vodi in drobni pljuski na tleh */
class Rings {
  constructor() {
    const n = this.n = LITE ? 90 : 300, g = new THREE.InstancedBufferGeometry(); this.i = 0; g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, -1, 0, 1, 1, 0, 1], 3)); g.setIndex([0, 2, 1, 1, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4).fill(-99), 4); this.a.setUsage(THREE.DynamicDrawUsage); this.b.setUsage(THREE.DynamicDrawUsage); g.setAttribute("a", this.a); g.setAttribute("b", this.b); g.instanceCount = n;
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: { wt: wind, c: { value: C("#fff") } },
      vertexShader: "attribute vec4 a, b; uniform float wt; varying vec2 vU; varying float vT, vK; void main(){ vT = (wt-b.x)/b.y; vK = b.y; vU = position.xz; float s = vT < 0. || vT > 1. ? 0. : a.w*(.15+.85*sqrt(vT)); vec3 p = a.xyz+vec3(position.x*s, 0., position.z*s); p.y -= (b.z*position.x+b.w*position.z)*s; gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }",
      fragmentShader: `varying vec2 vU; varying float vT, vK; uniform vec3 c; void main(){ float r = length(vU), q = smoothstep(.62,.82,r)*smoothstep(1.,.88,r)+(vK > .6 ? smoothstep(.2,.38,r)*smoothstep(.56,.44,r)*.5 : smoothstep(.5,0.,r)*(1.-vT)*.8); gl_FragColor = vec4(c, q*(1.-vT)*(vK > .6 ? .5 : .42));\n${SAME}}` })); this.m.frustumCulled = false; this.m.renderOrder = 7;
  }
  add(x, y, z, r, life, sx, sz) { const i = this.i = (this.i + 1) % this.n; this.a.array.set([x, y, z, r], i * 4); this.b.array.set([wind.value, life, sx, sz], i * 4); this.a.needsUpdate = this.b.needsUpdate = true; }
}
/* mavrica po dežju, nasproti sonca */
function bow() {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.78, 0.95, LITE ? 48 : 110, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, X: { value: V(1, 0, 0) }, D: { value: V(0, 0, -1) } },
    vertexShader: "varying float vR; varying float vY; uniform vec3 X, D; void main(){ vR = (length(position.xy)-.78)/.17; vec3 p = D+X*position.x+vec3(0.,1.,0.)*position.y; vY = p.y; gl_Position = projectionMatrix*viewMatrix*vec4(cameraPosition+p*900.,1.); gl_Position.z = gl_Position.w*.99998; }",
    fragmentShader: `varying float vR, vY; uniform float k; void main(){ float h = clamp((1.-vR)*1.12-.1, 0., 1.); vec3 c = clamp(vec3(abs(h*6.-3.6)-1.35, 1.9-abs(h*6.-2.1), 1.9-abs(h*6.-4.3)), 0., 1.); c.r = max(c.r, smoothstep(.45,.3,h)); gl_FragColor = vec4(c*1.05+.04, smoothstep(0.,.2,vR)*smoothstep(1.,.9,vR)*k*.52*smoothstep(-.02,.22,vY)); }` })); m.frustumCulled = false; m.renderOrder = -7; m.visible = false; return m;
}
/* svetlobni snopi pod vodo: mehki trakovi, ki se zibljejo in ostajajo na svojem mestu, ko plavaš mimo */
function beams(top) {
  const n = LITE ? 14 : 34, g = new THREE.InstancedBufferGeometry(), o = new Float32Array(n * 4).map(() => Math.random()); g.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.5, 1, 0, 0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); g.setAttribute("o", new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { wt: wind, k: { value: 1 }, c: { value: C("#fff") }, d: { value: V(0, 1, 0) }, top: { value: top } },
    vertexShader: `attribute vec4 o; uniform float wt, top; uniform vec3 d; varying vec2 vU; varying float vA; void main(){ vec2 B = vec2(56.), q = mod(o.xy*B-cameraPosition.xz+B*.5, B)-B*.5+cameraPosition.xz; vec3 ax = normalize(vec3(-d.x*.45+sin(wt*.17+o.z*30.)*.05, -1., -d.z*.45+cos(wt*.13+o.w*30.)*.05)), p0 = vec3(q.x, top, q.y), p = p0+ax*position.y*(12.+o.z*12.);
      vec3 sd = normalize(cross(ax, p-cameraPosition)); float w = (.7+o.w*2.6)*(1.+position.y*.7); vU = vec2(position.x*2., position.y); float l = length(cross(p0-cameraPosition, ax)); vA = smoothstep(1.2,6.,l)*smoothstep(28.,16.,distance(q,cameraPosition.xz))*(.45+.55*sin(wt*(.35+o.z*.5)+o.w*40.)); gl_Position = projectionMatrix*viewMatrix*vec4(p+sd*position.x*w,1.); }`,
    fragmentShader: "varying vec2 vU; varying float vA; uniform float k; uniform vec3 c; void main(){ float e = 1.-vU.x*vU.x; gl_FragColor = vec4(c*e*e*max(vA,0.)*k*smoothstep(1.,.1,vU.y)*(.8+.2*sin(vU.x*9.)), 1.); }" })); m.frustumCulled = false; m.renderOrder = 6; return m;
}

const _v = V(0, 0, 0), _c = C("#fff"), _g = C("#fff"), WHITE = C("#fff"), LOW = 0.06;
export class Day {
  constructor(R) {
    this.R = R; const W = this.W = R.W; R.day = this; this.P = palettes(R.pal); this.phase = this.P.dan ? "dan" : Object.keys(this.P)[0]; this.cur = cp(this.P[this.phase]); this.cur.mk = this.cur.stars > 0.5 ? 1 : 0; this.F = cp(this.cur); this.t = 1; this.dur = 4; this.k = this.cur.mk; this.dusk = 0; this.rk = 0; this.wet = 0; this.rOn = false; this.envT = 0; this.dirty = false; this.bowT = 0; this.cs = [];
    this.sky = scene.children.find((o) => o.renderOrder === -10 && o.material.uniforms && o.material.uniforms.hor); this.root = new THREE.Group(); scene.add(this.root);
    if (!R.under) { this.moon = moonMesh(); this.fall = fallMesh(!!R.snow); this.bow = bow(); this.root.add(this.moon, this.fall, this.bow); if (!R.snow) { this.rings = new Rings(); this.root.add(this.rings.m); this.rings.m.visible = false; } } else if (R.shafts !== false) { this.beams = beams(W.top ?? W.waterY ?? 0); this.root.add(this.beams); }
    this.mats = (R.wetMats || (W.terrain ? [W.terrain.material] : [])).map((m) => ({ m, c: m.color.clone(), r: m.roughness })); if (R.snow || R.under) this.mats = [];
    for (const l of W.lamps) l.i0 = l.i; this.water = W.water || W.root.children.find((o) => o.isMesh && o.geometry.parameters && o.geometry.parameters.width === 7000); this.d0 = this.P.dan || this.cur;
    this.full();
  }
  get busy() { return this.t < 1; }
  set(phase, instant) {
    if (!this.P[phase]) return; if (phase === this.phase && !instant && this.t >= 1) return; this.phase = phase; this.from = cp(this.cur); this.t = instant ? 1 : 0; this.envT = 0.35;
    if (instant) { this.cur = cp(this.P[phase]); this.cur.mk = this.cur.stars > 0.5 ? 1 : 0; this.W.farT = 0; this.full(); }
  }
  rain(on, instant) { on = !!on && !this.R.under; if (this.rOn && !on && this.rk > 0.5) this.bowT = 45; this.rOn = on; if (instant) { this.rk = this.wet = on ? 1 : 0; this.bowT = 0; this.full(); } }
  /* zmes faz pri napredku t */
  blend() {
    const A = this.from, B = this.P[this.phase], o = this.cur, t = this.t, e = t * t * (3 - 2 * t), sw = (A.mk > 0.5) !== (B.stars > 0.5);
    for (const k in B) { if (k === "dir") continue; const a = A[k], b = B[k]; if (isC(b)) o[k].copy(a).lerp(b, e); else if (isV(b)) o[k].copy(a).lerp(b, e); else o[k] = lerp(a, b, e); }
    if (sw) {   /* sonce zaide, vzide luna (ali obratno): luč medtem ugasne, zato senca ne preskoči */
      const f = t < 0.5, s = f ? A : B, q = f ? smooth(0, 0.5, t) : 1 - smooth(0.5, 1, t), l = f ? 1 - smooth(0.12, 0.47, t) : smooth(0.53, 0.95, t);
      _v.set(s.dir.x, 0, s.dir.z).normalize().multiplyScalar(Math.sqrt(1 - LOW * LOW)); _v.y = LOW; slerp(o.dir, s.dir, _v, q * 0.8); o.sun = s.sun * l; o.sunGlow = s.sunGlow * l; o.sunC.copy(s.sunC); o.mk = (B.stars > 0.5) === f ? 0 : l;
    } else { slerp(o.dir, A.dir, B.dir, e); o.mk = lerp(A.mk, B.stars > 0.5 ? 1 : 0, e); }
  }
  /* dež: sivo nebo, bližja megla, mehka luč */
  mixRain() {
    const F = this.F, c = this.cur, k = this.rk; for (const q in c) { if (isC(c[q]) || isV(c[q])) F[q].copy(c[q]); else F[q] = c[q]; } if (k < 0.002) return;
    const sn = this.R.snow, L = lum(c.hor), night = c.stars; _g.setRGB(0.9, 0.98, 1.08).multiplyScalar(clamp(L * (sn ? 0.7 : 0.66), 0.02, 0.6)); F.hor.lerp(_g, k * 0.86); F.fog.lerp(_g, k * 0.86); _c.copy(_g).multiplyScalar(0.62); F.top.lerp(_c, k * 0.86); F.sunC.lerp(_c.setRGB(0.86, 0.94, 1), k * 0.7);
    F.sun = c.sun * lerp(1, sn ? 0.4 : 0.3, k); F.sunGlow = c.sunGlow * (1 - k * 0.92); F.cloud = lerp(c.cloud, 0.95, k); F.stars = c.stars * (1 - k); F.hemi = c.hemi * lerp(1, 1.45, k); F.hemiS.lerp(_c.setRGB(0.8, 0.9, 1).multiplyScalar(night ? 0.55 : 0.9), k * 0.6); F.near = lerp(c.near, Math.min(c.near, sn ? 12 : 12), k); F.far = lerp(c.far, Math.min(c.far, sn ? 340 : 260), k); F.mk = c.mk * (1 - k * 0.75);
    for (const q of ["mount", "cuL", "cuD", "snow"]) if (F[q]) F[q].lerp(_g, k * 0.88); if (F.waterC) F.waterC.lerp(_c.copy(_g).multiplyScalar(0.4), k * 0.45);
  }
  /* takoj vse, z okoljem vred (odsevi in razpršena svetloba) */
  full() { this.mixRain(); const W = this.W, F = this.F; W.sky = { ...F, dir: [F.dir.x, F.dir.y, F.dir.z], stars: F.stars > 0.02 ? F.stars : 0, lamps: F.lamps > 0.02 }; W.setSky(); this.dirty = false; this.apply(); }
  apply() {
    const F = this.F, W = this.W, u = this.sky.material.uniforms; u.top.value.copy(F.top); u.hor.value.copy(F.hor); u.sunC.value.copy(F.sunC).multiplyScalar(F.sunGlow); u.sunD.value.copy(F.dir); u.cloud.value = F.cloud; u.stars.value = F.stars; W.sunDir.copy(F.dir);
    sun.color.copy(F.sunC); sun.intensity = F.sun; shaft.dir.copy(F.dir); shaft.col.copy(F.sunC).multiplyScalar(lerp(0.22, 0.1, clamp(F.stars, 0, 1)) * clamp(F.sun / 2, 0, 1) * (1 - this.rk * 0.8)); hemi.color.copy(F.hemiS); hemi.groundColor.copy(F.hemiG); hemi.intensity = W.hemiI = F.hemi;
    scene.fog.color.copy(F.fog); scene.fog.near = F.near; scene.fog.far = F.far; renderer.toneMappingExposure = F.exp;
    this.k = clamp(F.stars, 0, 1); this.dusk = (1 - this.k) * smooth(0.62, 0.25, F.dir.y);
    W.lampOn = F.lamps > 0.02; if (W.lampOn) for (const l of W.lamps) l.i = l.i0 * F.lamps; else if (W.lamps.length) for (const l of lampLights) l.intensity = 0;
    if (this.moon) { const q = this.moon.material.uniforms; q.d.value.copy(F.dir); q.k.value = F.mk; q.s.value = F.moon; this.moon.visible = F.mk > 0.01 && F.moon > 0; }
    if (this.water && F.waterC) this.water.material.color.copy(F.waterC);
    const m = W.mount; if (m) { const q = m.material.uniforms; if (q && q.hz) { q.hz.value.copy(F.fog); if (F.mount) q.hi.value.copy(F.mount); else q.hi.value.copy(F.top).lerp(F.fog, 0.4); if (F.snow) q.sn.value.copy(F.snow); } else if (m.material.color) { const a = F.fog, b = this.d0.fog; m.material.color.setRGB(a.r / Math.max(0.05, b.r), a.g / Math.max(0.05, b.g), a.b / Math.max(0.05, b.b)); } }
    const cl = W.clouds && W.clouds.material.uniforms; if (cl && cl.lit) { const n = this.k; if (F.cuL) cl.lit.value.copy(F.cuL); else cl.lit.value.copy(F.sunC).lerp(WHITE, 0.45).lerp(_c.copy(F.hor).multiplyScalar(1.5), n); if (F.cuD) cl.shd.value.copy(F.cuD); else cl.shd.value.copy(F.hor).lerp(F.top, 0.38).multiplyScalar(0.9); cl.op.value = (F.cuO ?? lerp(0.95, 0.55, n)) * (1 - this.rk * 0.8); }
    for (const q of this.mats) { const w = this.wet; q.m.color.copy(q.c).multiplyScalar(lerp(1, 0.66, w)); q.m.roughness = lerp(q.r, 0.62, w); }
  }
  tick(dt, views) {
    this.cs.length = 0; const n = Math.min(layout.n, views ? views.length : 1); for (let i = 0; i < n; i++) { const v = views && views[i]; if (v) this.cs.push(v.cam || v); }
    let ch = false; if (this.t < 1) { this.t = Math.min(1, this.t + dt / this.dur); this.blend(); ch = true; if (this.t >= 1) { this.cur = cp(this.P[this.phase]); this.cur.mk = this.cur.stars > 0.5 ? 1 : 0; } }
    const r0 = this.rk, w0 = this.wet; this.rk = clamp(this.rk + (this.rOn ? dt / 3.5 : -dt / 5), 0, 1); this.wet = clamp(this.wet + (this.rk > 0.3 ? dt / 6 : -dt / 40), 0, 1); if (r0 !== this.rk) ch = true;
    if (ch) { this.dirty = true; this.envT -= dt; const end = this.t >= 1 && (this.rk === 0 || this.rk === 1); if (end || this.envT <= 0) { this.envT = 0.45; this.full(); } else { this.mixRain(); this.apply(); } } else if (this.dirty) this.full(); else if (w0 !== this.wet) this.apply();
    const F = this.F;
    if (this.fall) { const m = this.fall, k = this.rk; m.visible = k > 0.01; if (m.visible) { m.geometry.instanceCount = Math.ceil(m.userData.n * k); m.material.uniforms.k.value = k; const q = m.material.uniforms.c.value; if (this.R.snow) q.setRGB(0.95, 0.98, 1).multiplyScalar(lerp(0.95, 0.5, this.k)); else q.copy(F.hor).lerp(WHITE, 0.25).multiplyScalar(lerp(1.25, 1, this.k)); } }
    if (this.rings) { const on = this.rk > 0.15, R = this.rings; R.m.visible = this.rk > 0.01; if (on && this.cs.length) { R.m.material.uniforms.c.value.copy(F.hor).lerp(WHITE, 0.3); this.rA = (this.rA || 0) + dt * (LITE ? 110 : 420) * this.rk; for (; this.rA > 1; this.rA--) this.drop(this.cs[Math.random() * this.cs.length | 0]); } }
    if (this.bow) { this.bowT = Math.max(0, this.bowT - dt); const k = this.R.rainbow === false || this.R.snow ? 0 : smooth(0, 8, this.bowT) * smooth(45, 39, this.bowT) * (1 - this.k) * (1 - this.rk), m = this.bow; m.visible = k > 0.01; if (m.visible) { const u = m.material.uniforms; u.k.value = k; _v.set(-F.dir.x, 0, -F.dir.z).normalize(); u.X.value.set(-_v.z, 0, _v.x); u.D.value.copy(_v); u.D.value.y = -0.36; } }
    if (this.beams) { const u = this.beams.material.uniforms; u.k.value = lerp(0.13, 0.05, this.k) * clamp(F.sun / 3, 0.3, 1.3); u.c.value.copy(F.sunC).lerp(F.hor, 0.55); u.d.value.copy(F.dir); }
  }
  drop(cam) {
    const W = this.W, a = Math.random() * TAU, d = 1 + Math.sqrt(Math.random()) * 15, x = cam.position.x + Math.cos(a) * d, z = cam.position.z + Math.sin(a) * d, y = W.H(x, z), w = W.waterY;
    if (w !== undefined && y < w) { if (y < w - 0.04) this.rings.add(x, w + 0.02, z, 0.14 + Math.random() * 0.2, 0.75 + Math.random() * 0.3, 0, 0); return; }
    this.rings.add(x, y + 0.035, z, 0.035 + Math.random() * 0.045, 0.26, W.H(x - 0.3, z) / 0.6 - W.H(x + 0.3, z) / 0.6, W.H(x, z - 0.3) / 0.6 - W.H(x, z + 0.3) / 0.6);
  }
  dispose() { for (const q of this.mats) { q.m.color.copy(q.c); q.m.roughness = q.r; } if (this.W.mount && this.W.mount.material.color) this.W.mount.material.color.set("#fff"); for (const l of this.W.lamps) if (l.i0 !== undefined) l.i = l.i0; scene.remove(this.root); this.root.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); if (this.R.day === this) this.R.day = null; }
}
