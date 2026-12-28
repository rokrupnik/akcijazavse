/* ===========================================================
   JEKLENI SOKOL — jedro: izris (HDR + žarenje), teksture, vnos
   (Xbox plošček, miška + tipkovnica, dotik), zvok in glasba.
   Vse se ustvari sproti, brez zunanjih datotek.
   =========================================================== */
import * as THREE from "three";
export { THREE };

export const TAU = Math.PI * 2;
export const rnd = (a, b) => a + Math.random() * (b - a);
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const LANG = (() => { try { return localStorage.getItem("azv-lang") === "en" ? "en" : "sl"; } catch (e) { return "sl"; } })();
export const tr = (sl, en) => (LANG === "en" ? en : sl);
export const TOUCH = window.matchMedia("(pointer: coarse)").matches;
export const LITE = TOUCH;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- nastavitve + napredek (assist: 0 brez, 1 običajna, 2 močna) ---------- */
/* isti pogon poganja več iger: stran lahko pred uvozom nastavi window.azvGame = { key, save } */
const GAME = window.azvGame || {}, KEY = GAME.key || "azv-sokol";
export const save = Object.assign({ diff: 1, sens: 5, inv: false, vol: 7, music: true, assist: 2, owned: ["pistol"], done: {}, best: 0, best2: 0, split: "lr", skin: [0, 1], p2: { sens: 5, inv: false, assist: 2 } }, GAME.save, (() => {
  try { const s = JSON.parse(localStorage.getItem(KEY)) || {}; if (s.assist === true) s.assist = 2; else if (s.assist === false) s.assist = 0; return s; } catch (e) { return {}; }
})());
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }

/* ===========================================================
   IZRIS
   =========================================================== */
/* dopolnitve skupnih senčilnikov: daljne sence (druga senčna mapa) in meglica, ki žari proti soncu */
const BAD = "bool azvBad(highp vec3 v){ return any(equal(floatBitsToUint(v) & uvec3(0x7f800000u), uvec3(0x7f800000u))); }";
{
  const K = THREE.ShaderChunk, sub = (k, a, b) => { if (!K[k].includes(a)) console.warn("sokol: senčilnik", k); K[k] = K[k].replace(a, b); };
  /* neveljavna pika (NaN, neskončno): preverimo bite, ker primerjave prevajalniki na Windowsih radi izpustijo */
  K.common += `\n${BAD}\n`;
  K.dithering_fragment += "\n if(azvBad(gl_FragColor.rgb)) gl_FragColor.rgb = vec3(.2); gl_FragColor.rgb = clamp(gl_FragColor.rgb, 0., 3e4);\n";
  const call = "getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] )", S = (i) => `getShadow( directionalShadowMap[${i}], directionalLightShadows[${i}].shadowMapSize, directionalLightShadows[${i}].shadowBias, directionalLightShadows[${i}].shadowRadius, vDirectionalShadowCoord[${i}] )`;
  K.shadowmap_pars_fragment += `\n#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1\n float azvSun(){ vec2 e = abs(vDirectionalShadowCoord[0].xy-.5); float k = smoothstep(.41,.485,max(e.x,e.y)); return mix(k < 1. ? ${S(0)} : 1., k > 0. ? ${S(1)} : 1., k); }\n#endif\n`;
  K.lights_fragment_begin = "float azvSh = 1.0;\n" + K.lights_fragment_begin;
  sub("lights_fragment_begin", `directLight.color *= ( directLight.visible && receiveShadow ) ? ${call} : 1.0;`, `\n#if NUM_DIR_LIGHT_SHADOWS > 1\n#if UNROLLED_LOOP_INDEX == 0\n azvSh = receiveShadow ? azvSun() : 1.0; directLight.color *= azvSh;\n#endif\n#else\n azvSh = receiveShadow ? ${call} : 1.0; directLight.color *= azvSh;\n#endif\n`);
  sub("fog_fragment", "gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );", `vec3 fgC = fogColor; fogFactor += (1.-fogFactor)*.12*(1.-exp(-vFogDepth*2.2/fogFar));
  #if defined( STANDARD ) && NUM_DIR_LIGHTS > 0 && ! defined( TONE_MAPPING )
   fgC += directionalLights[0].color*.03*pow(max(dot(-normalize(vViewPosition), directionalLights[0].direction), 0.), 5.);
  #endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fgC, fogFactor );`);
}
/* sončna svetloba skozi liste in travo */
const THRU = (k) => `#include <lights_fragment_end>
  #if NUM_DIR_LIGHTS > 0
  reflectedLight.directDiffuse += diffuseColor.rgb*vec3(1.2,1.1,.5)*directionalLights[0].color*azvSh*(.03+${k}*pow(max(dot(-geometryViewDir, directionalLights[0].direction),0.),3.));
  #endif`;
export { THRU };
export const canvas = document.getElementById("game");
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: LITE, powerPreference: "high-performance" });
/* šibka (vgrajena) grafika začne z lažjo sliko; enako računalnik, ki mu je grafika v tej igri že odpovedala */
const GPU = (() => { try { const g = renderer.getContext(), e = g.getExtension("WEBGL_debug_renderer_info"); return String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); } catch (e) { return ""; } })();
const WEAK = (/Intel|SwiftShader|Basic Render|llvmpipe|Radeon(\(TM\))? (Vega \d+ )?Graphics|Adreno/i.test(GPU) && !/Arc/i.test(GPU)) || (() => { try { return Date.now() - +localStorage.getItem("azv-gfx-lost") < 30 * 864e5; } catch (e) { return false; } })();
/* grafika se je ustavila (gonilnik, premalo pomnilnika): povej, namesto da ostane črn zaslon */
canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); try { localStorage.setItem("azv-gfx-lost", Date.now()); } catch (x) {} if (window.azvFail) window.azvFail(new Error("WebGL context lost · " + GPU), true); });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
export const scene = new THREE.Scene();
/* POGLEDI: en igralec = en pogled, dva igralca = razdeljen zaslon. "camera" in "inp" sta vedno od trenutnega igralca (useView). */
const mkCam = () => { const c = new THREE.PerspectiveCamera(72, 16 / 9, 0.06, 4000); scene.add(c); return c; };
export const views = [0, 1].map((i) => ({ i, cam: mkCam(), inp: null, shake: 0 }));
export let camera = views[0].cam, cur = 0;
export const layout = { n: 1, o: "lr" };   // n = število pogledov na zaslonu, o = lr (levo–desno) ali tb (zgoraj–spodaj)
export function useView(i) { cur = i; camera = views[i].cam; if (views[i].inp) inp = views[i].inp; }
/* samodejno znižana kakovost pri dveh igralcih ne sme ostati, ko spet igra eden */
const qual = {}, suns = (f) => scene.traverse((l) => { if (l.isDirectionalLight && l.castShadow) f(l); });
export function setLayout(n, o = layout.o) {
  if (n === layout.n && o === layout.o) return;
  if (n !== layout.n) {
    const k = qual[layout.n] = { q: post.q, low: post.low, m: new Map() }; suns((l) => k.m.set(l, l.shadow.mapSize.x)); const b = qual[n]; slowT = okT = 0;
    if (b) { post.q = b.q; post.low = b.low; suns((l) => { const s = b.m.get(l); if (s && s !== l.shadow.mapSize.x) { l.shadow.mapSize.set(s, s); if (l.shadow.map) { l.shadow.map.dispose(); l.shadow.map = null; } l.shadow.needsUpdate = true; } }); }
  }
  layout.n = n; layout.o = o; resize();
}
/* del platna za pogled i v deležih: x, y (od zgoraj), širina, višina */
export const paneRect = (i) => (layout.n < 2 ? [0, 0, 1, 1] : layout.o === "lr" ? [i / 2, 0, 0.5, 1] : [0, i / 2, 1, 0.5]);
export const viewPx = () => renderer.domElement.height * paneRect(0)[3];

const FSV = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const fsMat = (u, f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: FSV, fragmentShader: f, depthTest: false, depthWrite: false });
/* varno branje slike: ena sama neveljavna pika bi se v sijaju razlezla v črn kvadrat */
const SAFE = BAD + "\nvec3 rd(sampler2D s, vec2 u){ vec3 c = textureLod(s,u,0.).rgb; return azvBad(c) ? vec3(0.) : clamp(c, 0., 3e4); }\n";
const post = {
  on: !LITE, low: WEAK, q: Math.min(window.devicePixelRatio || 1, LITE ? 1.25 : WEAK ? 1 : 1.5),
  bright: fsMat({ t: { value: null }, px: { value: new THREE.Vector2() } }, SAFE + `varying vec2 vUv; uniform sampler2D t; uniform vec2 px;
    void main(){ vec3 c = vec3(0.0); for(int i=0;i<4;i++){ vec2 o = vec2(i==0||i==2?-1.:1., i<2?-1.:1.); c += min(rd(t, vUv+o*px), vec3(12.0)); } c *= .25;
    float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(1.0, 2.2, l), 1.0); }`),
  blur: fsMat({ t: { value: null }, d: { value: new THREE.Vector2() } }, SAFE + `varying vec2 vUv; uniform sampler2D t; uniform vec2 d;
    void main(){ vec3 c = rd(t,vUv)*.227; c += (rd(t,vUv+d*1.385)+rd(t,vUv-d*1.385))*.316; c += (rd(t,vUv+d*3.231)+rd(t,vUv-d*3.231))*.0703; gl_FragColor = vec4(c,1.0); }`),
  /* senčenje v kotih in stikih (SSAO) iz globine; orožje v roki (d < 0.05) in nebo izpustimo */
  /* textureLod: Direct3D (Windows) v zankah ne mara samodejne izbire nivoja teksture */
  ao: fsMat({ d: { value: null }, px: { value: new THREE.Vector2() }, tn: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2() } }, `varying vec2 vUv; uniform sampler2D d; uniform vec2 px, tn, nf;
    float lz(vec2 u){ float k = textureLod(d,u,0.).r; return nf.x*nf.y/(nf.y-(nf.y-nf.x)*k); }
    vec2 sn(vec2 u){ return (floor(u/px)+.5)*px; }   /* vedno sredina pike: na meji dveh pik so na 4K zaslonu nastale črne vodoravne črte */
    vec3 at(vec2 u){ float z = lz(u); return vec3((u*2.-1.)*tn*z, -z); }
    void main(){ vec2 c = sn(vUv+px*.25); float k = textureLod(d,c,0.).r; if(k < .05 || k > .99999){ gl_FragColor = vec4(1.); return; }
      vec3 p = at(c); float z = -p.z; if(z > 130.){ gl_FragColor = vec4(1.); return; }
      vec3 l = p-at(c-vec2(px.x,0.)), r = at(c+vec2(px.x,0.))-p, b = p-at(c-vec2(0.,px.y)), t = at(c+vec2(0.,px.y))-p;
      vec3 n = cross(abs(l.z)<abs(r.z)?l:r, abs(b.z)<abs(t.z)?b:t); float nl = length(n); if(!(nl > 1e-12)){ gl_FragColor = vec4(1.); return; } n /= nl;
      float a0 = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))))*6.2832, R = 1.1, s = 0.; vec2 sr = min(vec2(R/z)*.5/tn, vec2(.16));
      for(int i=0;i<16;i++){ float f = (float(i)+.5)/16., a = a0+float(i)*2.39996; vec2 u = sn(c+vec2(cos(a),sin(a))*sr*f); float ku = textureLod(d,u,0.).r; if(ku < .05) continue; vec3 v = at(u)-p; float vv = dot(v,v); s += max(0., dot(n,v)-.012*z*.25-.015)/(vv+.06)*max(0., 1.-vv/(R*R)); }
      float ao = max(1.-s*.3, .3); gl_FragColor = vec4(mix(ao, 1., smoothstep(60.,130.,z)),0.,0.,1.); }`),
  aob: fsMat({ t: { value: null }, d: { value: null }, px: { value: new THREE.Vector2() }, fp: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2() } }, `varying vec2 vUv; uniform sampler2D t, d; uniform vec2 px, fp, nf;
    float lz(vec2 u){ float k = textureLod(d,(floor(u/fp+.25)+.5)*fp,0.).r; return nf.x*nf.y/(nf.y-(nf.y-nf.x)*k); }
    void main(){ float z = lz(vUv), s = 0., w = 0.; for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++){ vec2 u = vUv+vec2(float(i),float(j))*px; float k = 1./(1.+abs(lz(u)-z)*14./(1.+z*.08)); s += textureLod(t,u,0.).r*k; w += k; } gl_FragColor = vec4(s/w,0.,0.,1.); }`),
  /* sončni žarki med drevesi in stavbami */
  ray: fsMat({ d: { value: null }, s: { value: new THREE.Vector3() }, asp: { value: 1.7 } }, `varying vec2 vUv; uniform sampler2D d; uniform vec3 s; uniform float asp;
    void main(){ vec2 u = vUv, st = (s.xy-vUv)/36.; float j = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))), v = 0., w = 1.; u += st*j;
      for(int i=0;i<36;i++){ vec2 q = (u-s.xy)*vec2(asp,1.); v += step(.99999, textureLod(d,clamp(u,0.,1.),0.).r)*exp(-dot(q,q)*7.)*w; w *= .972; u += st; } gl_FragColor = vec4(vec3(v/24.*s.z),1.); }`),
  comp: fsMat({ t: { value: null }, b1: { value: null }, b2: { value: null }, ao: { value: null }, ry: { value: null }, rc: { value: new THREE.Color() }, sp: { value: new THREE.Vector4() }, dp: { value: null }, px: { value: new THREE.Vector2() }, tm: { value: 0 }, vig: { value: 0.75 } }, SAFE + `varying vec2 vUv; uniform sampler2D t, b1, b2, ao, ry, dp; uniform float vig, tm; uniform vec3 rc; uniform vec2 px; uniform vec4 sp;
    float blob(vec2 p, float r, float s){ return smoothstep(r, r*s, length(p*vec2(sp.w,1.))); }
    void main(){ vec3 c = rd(t,vUv), m = (rd(t,vUv+vec2(px.x,0.))+rd(t,vUv-vec2(px.x,0.))+rd(t,vUv+vec2(0.,px.y))+rd(t,vUv-vec2(0.,px.y)))*.25; if(azvBad(textureLod(t,vUv,0.).rgb)) c = m; c = max(c+clamp(c-m,-.12,.12)*.45, 0.);
    float a = texture2D(ao,vUv).r, lm = dot(c, vec3(.3,.59,.11)); c *= mix(vec3(a*.96,a*.98,a), vec3(1.), smoothstep(.5,2.4,lm)*.55);
    c += rd(b1,vUv)*.4 + rd(b2,vUv)*.5 + rc*texture2D(ry,vUv).r; vec2 q = vUv-.5;
    if(sp.z > .3 && sp.x > -.05 && sp.x < 1.05 && sp.y > -.05 && sp.y < 1.05){ float v = 0.; for(int i=0;i<8;i++){ float a = float(i)*.785; v += step(.99999, textureLod(dp, clamp(sp.xy+vec2(cos(a)/sp.w,sin(a))*.012,0.,1.), 0.).r); } v *= .125*smoothstep(.3,1.,sp.z);
      if(v > 0.){ vec2 k = .5-sp.xy; vec3 f = vec3(.30,.20,.09)*blob(vUv-sp.xy-k*.55,.035,.6)+vec3(.07,.16,.12)*blob(vUv-sp.xy-k*1.35,.07,.75)+vec3(.10,.09,.20)*blob(vUv-sp.xy-k*1.75,.12,.88)+vec3(.20,.10,.05)*blob(vUv-sp.xy-k*2.15,.05,.5); c += (f*.55 + vec3(.5,.42,.3)*exp(-length((vUv-sp.xy)*vec2(sp.w*.35,6.))*7.)*.5)*v*rc*1.6; } }
    c *= 1.0 - dot(q,q)*vig;
    float gx = max(c.g-max(c.r,c.b), 0.); c.r += gx*.2; c.g -= gx*.13; float g = dot(c, vec3(.3,.59,.11)); c = mix(vec3(g), c, 1.08); c = mix(c*vec3(.95,.99,1.07), c*vec3(1.05,1.,.95), smoothstep(.03,.7,g));
    c *= 1. + (fract(sin(dot(vUv+tm, vec2(12.9898,78.233)))*43758.5453)-.5)*.035; gl_FragColor = vec4(c,1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`),
};

const fsScene = new THREE.Scene(), fsCam = new THREE.Camera(), fsQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post.comp);
fsQuad.frustumCulled = false; fsScene.add(fsQuad);
let rt = [];
function makeTargets(w, h) {
  rt.forEach((r) => r.dispose()); rt = [];
  if (!post.on) return;
  const o = { type: THREE.HalfFloatType, depthBuffer: false };
  const dt = new THREE.DepthTexture(w, h); dt.type = THREE.UnsignedIntType; rt = [new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: post.low ? 0 : 4, depthTexture: dt })]; if (post.low) return;
  for (const k of [4, 4, 12, 12]) rt.push(new THREE.WebGLRenderTarget(Math.max(2, w / k | 0), Math.max(2, h / k | 0), o));
  for (const k of [2, 2, 4]) rt.push(new THREE.WebGLRenderTarget(Math.max(2, w / k | 0), Math.max(2, h / k | 0), { depthBuffer: false }));
}
/* sonce za žarke: smer in barva (nastavi svet) */
export const shaft = { dir: new THREE.Vector3(0, 1, 0), col: new THREE.Color(0, 0, 0) }; const _sv = new THREE.Vector3(), _cf = new THREE.Vector3();
export function resize() {
  const w = canvas.clientWidth || 900, h = canvas.clientHeight || 506;
  const [, , pw, ph] = paneRect(0); for (const v of views) { v.cam.aspect = w * pw / (h * ph); v.cam.updateProjectionMatrix(); }
  const q = Math.min(post.q, Math.sqrt((layout.n > 1 ? 3.8e6 : 4.6e6) / (w * h)));   // na 4K zaslonu malo manj pik, zato pa več podrobnosti in tekoča slika
  renderer.setPixelRatio(q); renderer.setSize(w, h, false);
  makeTargets(Math.floor(w * q * pw), Math.floor(h * q * ph));
}
function pass(m, target) { fsQuad.material = m; renderer.setRenderTarget(target); renderer.render(fsScene, fsCam); }
/* prep(i): priprava prizora za pogled i (sence, trava, orožje v roki …) */
export function render(prep) {
  const n = layout.n, w = canvas.clientWidth || 900, h = canvas.clientHeight || 506;
  renderer.setScissorTest(n > 1);
  for (let i = 0; i < n; i++) { const [x, y, pw, ph] = paneRect(i); useView(i); renderer.setViewport(x * w, (1 - y - ph) * h, pw * w, ph * h); renderer.setScissor(x * w, (1 - y - ph) * h, pw * w, ph * h); if (prep) prep(i); drawView(); }
  if (n > 1) useView(0);
}
/* lažja slika: brez žarenja, senčenja kotov in žarkov. Prizor gre še vedno v isto vmesno sliko, zato se senčilniki ob preklopu NE prevajajo znova (na Windowsih to traja dolgo, zaslon je medtem črn). */
const px1 = (v) => { const t = new THREE.DataTexture(new Uint8Array([v, v, v, 255]), 1, 1); t.needsUpdate = true; return t; }, WHITE = px1(255), BLACK = px1(0);
/* prevod senčilnikov vnaprej, za pravo vmesno sliko (sicer three pripravi še drug, neuporabljen komplet) */
export async function precompile(s, c) { renderer.setRenderTarget(post.on ? rt[0] : null); let p; try { p = renderer.compileAsync(s, c); } finally { renderer.setRenderTarget(null); } await Promise.race([p, new Promise((r) => setTimeout(r, 60000))]); }
function drawView() {
  if (!post.on) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
  renderer.setRenderTarget(rt[0]); renderer.render(scene, camera);
  if (post.low) { const u = post.comp.uniforms; u.t.value = rt[0].texture; u.dp.value = rt[0].depthTexture; u.ao.value = WHITE; u.ry.value = u.b1.value = u.b2.value = BLACK; u.sp.value.set(0, 0, 0, camera.aspect); u.px.value.set(1 / rt[0].width, 1 / rt[0].height); u.tm.value = (u.tm.value + 0.137) % 1; pass(post.comp, null); return; }
  post.bright.uniforms.t.value = rt[0].texture; post.bright.uniforms.px.value.set(1 / rt[0].width, 1 / rt[0].height); pass(post.bright, rt[1]);
  const blur = (a, b, dx, dy) => { post.blur.uniforms.t.value = a.texture; post.blur.uniforms.d.value.set(dx / a.width, dy / a.height); pass(post.blur, b); };
  blur(rt[1], rt[2], 1, 0); blur(rt[2], rt[1], 0, 1);
  blur(rt[1], rt[3], 1, 0); blur(rt[3], rt[4], 0, 1); blur(rt[4], rt[3], 1.6, 0); blur(rt[3], rt[4], 0, 1.6);
  const D = rt[0].depthTexture, A = post.ao.uniforms, B = post.aob.uniforms, tn = Math.tan(camera.fov * Math.PI / 360);
  A.d.value = B.d.value = post.ray.uniforms.d.value = D; A.px.value.set(1 / rt[0].width, 1 / rt[0].height); B.px.value.set(1 / rt[5].width, 1 / rt[5].height); B.fp.value.copy(A.px.value); A.tn.value.set(tn * camera.aspect, tn); A.nf.value.set(camera.near, camera.far); B.nf.value.copy(A.nf.value);
  pass(post.ao, rt[5]); B.t.value = rt[5].texture; pass(post.aob, rt[6]);
  camera.getWorldDirection(_cf); const f = _cf.dot(shaft.dir), S = post.ray.uniforms.s.value; if (f > 0.05) { _sv.copy(camera.position).addScaledVector(shaft.dir, 900).project(camera); S.set(_sv.x * 0.5 + 0.5, _sv.y * 0.5 + 0.5, Math.min(1, (f - 0.05) * 2.5)); } else S.z = 0;
  post.ray.uniforms.asp.value = camera.aspect; pass(post.ray, rt[7]);
  const u = post.comp.uniforms; u.ao.value = rt[6].texture; u.ry.value = rt[7].texture; u.rc.value.copy(shaft.col); u.dp.value = D; u.sp.value.set(S.x, S.y, S.z, camera.aspect); u.px.value.copy(A.px.value); u.tm.value = (u.tm.value + 0.137) % 1; u.t.value = rt[0].texture; u.b1.value = rt[1].texture; u.b2.value = rt[4].texture;
  pass(post.comp, null);
}
/* samodejno znižanje kakovosti na počasnejših napravah */
let slowT = 0, okT = 0;
export function autoQuality(ms) {
  if (ms > 200 || document.hidden) return;
  slowT = Math.max(0, slowT + (ms > (post.q > 1 ? 25 : 37) ? ms : -ms * 1.5)); okT += ms;
  if (slowT < 2500 || okT < 4000) return;
  slowT = 0; okT = 0;
  if (post.q > 1) post.q = 1; else if (post.on && !post.low) { post.low = true; scene.traverse((o) => { if (o.isDirectionalLight && o.shadow.map) { o.shadow.mapSize.set(2048, 2048); o.shadow.map.dispose(); o.shadow.map = null; o.shadow.needsUpdate = true; } }); }
  else if (post.q > 0.65) post.q = Math.max(0.65, post.q - 0.2); else return;
  resize();
}
new ResizeObserver(resize).observe(canvas); resize();

/* ===========================================================
   TEKSTURE + MATERIALI
   =========================================================== */
export function tex(size, paint, rx = 1, ry = 1, srgb = true) {
  const c = document.createElement("canvas"), K = srgb && size >= 256 && !LITE ? 2 : 1, x = c.getContext("2d"); c.width = c.height = size * K; x.scale(K, K); paint(x, size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
/* relief (normalna mapa) in hrapavost iz svetlosti teksture */
function relief(t, k, rg = 0) {
  const s = t.image.width, src = t.image.getContext("2d").getImageData(0, 0, s, s).data, mk = () => { const c = document.createElement("canvas"); c.width = c.height = s; return c; }, h = new Float32Array(s * s);
  for (let i = 0; i < s * s; i++) h[i] = (src[i * 4] * 0.3 + src[i * 4 + 1] * 0.59 + src[i * 4 + 2] * 0.11) / 255;
  const out = (f) => { const c = mk(), x = c.getContext("2d"), id = x.createImageData(s, s); f(id.data); x.putImageData(id, 0, 0); const q = new THREE.CanvasTexture(c); q.wrapS = q.wrapT = THREE.RepeatWrapping; q.anisotropy = 8; return q; };
  const n = out((d) => { for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const q = (j * s + i) * 4, a = (h[j * s + (i + 1) % s] - h[j * s + (i + s - 1) % s]) * k, b = (h[((j + 1) % s) * s + i] - h[((j + s - 1) % s) * s + i]) * k, l = 1 / Math.hypot(a, b, 1); d[q] = 128 - a * l * 127; d[q + 1] = 128 + b * l * 127; d[q + 2] = 128 + l * 127; d[q + 3] = 255; } });
  const r = rg ? out((d) => { for (let i = 0; i < s * s; i++) { const v = 255 * Math.min(1, Math.max(0, 1 - rg * h[i])); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; } }) : null;
  return [n, r];
}
function speck(x, s, base, cols, n, r) {
  x.fillStyle = base; x.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) {
    x.globalAlpha = rnd(0.05, 0.3); x.fillStyle = pick(cols); const a = rnd(0, s), b = rnd(0, s), q = rnd(0.6, r);
    for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { if (a + dx < -r || a + dx > s + r || b + dy < -r || b + dy > s + r) continue; x.beginPath(); x.arc(a + dx, b + dy, q, 0, TAU); x.fill(); }
  }
  x.globalAlpha = 1;
}
const GR = ["#fff", "#888", "#ccc", "#666"];
const T = {
  concrete: tex(256, (x, s) => { speck(x, s, "#c4c4c0", GR, 4200, 2); x.strokeStyle = "rgba(40,40,40,.5)"; x.lineWidth = 2; x.strokeRect(0, 0, s, s); x.fillStyle = "rgba(40,40,40,.45)"; for (const a of [30, s - 30]) for (const b of [30, s - 30]) { x.beginPath(); x.arc(a, b, 4, 0, TAU); x.fill(); }
    for (let i = 0; i < 14; i++) { x.globalAlpha = 0.1; x.fillStyle = "#3a3020"; x.fillRect(rnd(0, s), 0, rnd(2, 9), rnd(20, 190)); } x.globalAlpha = 1; }),
  metal: tex(256, (x, s) => { speck(x, s, "#cfd3d6", GR, 700, 3); x.lineWidth = 3; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.strokeStyle = "rgba(20,24,28,.6)"; x.strokeRect(i * 128 + 1, j * 128 + 1, 126, 126); x.fillStyle = "rgba(20,24,28,.55)"; for (const a of [10, 118]) for (const b of [10, 118]) { x.beginPath(); x.arc(i * 128 + a, j * 128 + b, 3, 0, TAU); x.fill(); } }
    x.strokeStyle = "rgba(90,50,20,.18)"; for (let i = 0; i < 26; i++) { x.beginPath(); const a = rnd(0, s), b = rnd(0, s); x.moveTo(a, b); x.lineTo(a + rnd(-3, 3), b + rnd(10, 60)); x.stroke(); } }),
  corr: tex(256, (x, s) => { for (let i = 0; i < s; i++) { const k = 0.5 + 0.5 * Math.sin(i / s * TAU * 8); const g = 150 + k * 90 | 0; x.fillStyle = `rgb(${g},${g},${g})`; x.fillRect(i, 0, 1, s); } x.globalAlpha = 0.16; for (let i = 0; i < 40; i++) { x.fillStyle = "#4a2a10"; x.fillRect(rnd(0, s), rnd(0, s), rnd(2, 8), rnd(8, 70)); } x.globalAlpha = 1; }),
  wood: tex(256, (x, s) => { for (let i = 0; i < 4; i++) { const g = rnd(175, 215) | 0; x.fillStyle = `rgb(${g},${g * 0.86 | 0},${g * 0.68 | 0})`; x.fillRect(0, i * 64, s, 64); x.strokeStyle = "rgba(60,35,15,.25)"; x.lineWidth = 1.5; for (let k = 0; k < 9; k++) { const y = i * 64 + rnd(4, 60); x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(80, y + rnd(-5, 5), 170, y + rnd(-5, 5), s, y); x.stroke(); } x.fillStyle = "rgba(20,10,0,.75)"; x.fillRect(0, i * 64, s, 3); } }),
  ...Object.fromEntries([["camo", "#6f7a4b", ["#46532f", "#8b8258", "#2f3824"]], ["camo2", "#c2a878", ["#8f6f45", "#dcc79c", "#6b5236"]], ["camo3", "#e4e9ee", ["#b4bfca", "#f8fafc", "#8794a1"]], ["camo4", "#343a44", ["#20252d", "#4a5361", "#2c4038"]]].map(([n, bg, cs]) => [n, tex(256, (x, s) => { x.fillStyle = bg; x.fillRect(0, 0, s, s); for (const c of cs) for (let i = 0; i < 9; i++) { x.fillStyle = c; x.beginPath(); const a = rnd(0, s), b = rnd(0, s); for (let k = 0; k < 9; k++) x.lineTo(a + Math.cos(k / 9 * TAU) * rnd(12, 42), b + Math.sin(k / 9 * TAU) * rnd(8, 26)); x.fill(); } })])),
  bags: tex(256, (x, s) => { x.fillStyle = "#6b5a3a"; x.fillRect(0, 0, s, s); for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { const a = i * 100 + (j % 2) * 50, g = x.createLinearGradient(0, j * 64, 0, j * 64 + 62); g.addColorStop(0, "#cdb88a"); g.addColorStop(0.5, "#b49c6a"); g.addColorStop(1, "#7e6a42"); x.fillStyle = g; x.beginPath(); x.roundRect(a + 2, j * 64 + 2, 95, 60, 24); x.fill(); } }),
  ground: tex(512, (x, s) => { speck(x, s, "#c8c8c8", ["#fff", "#777", "#999", "#e8e8e8", "#5a5a5a"], 9000, 2.3); for (let i = 0; i < 260; i++) { const a = rnd(6, s - 6), b = rnd(6, s - 6), r = rnd(1, 3.2); x.fillStyle = "rgba(50,46,40,.45)"; x.beginPath(); x.ellipse(a + 0.8, b + 1, r * 1.2, r, 0.4, 0, TAU); x.fill(); const v = rnd(170, 250) | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.ellipse(a, b, r * 1.1, r * 0.8, rnd(0, 3), 0, TAU); x.fill(); } }),
  /* kratka trava od blizu */
  turf: tex(512, (x, s) => { x.fillStyle = "#8a8a8a"; x.fillRect(0, 0, s, s); x.lineCap = "round"; for (let i = 0; i < 15000; i++) { const a = rnd(0, s), b = rnd(0, s), q = rnd(0, TAU), l = rnd(5, 15), v = lerp(40, 250, i / 15000) + rnd(-40, 25) | 0; x.strokeStyle = `rgb(${v},${v},${v * 0.9 | 0})`; x.lineWidth = rnd(0.7, 1.7); for (const dx of a < 16 ? [0, s] : a > s - 16 ? [0, -s] : [0]) for (const dy of b < 16 ? [0, s] : b > s - 16 ? [0, -s] : [0]) { x.beginPath(); x.moveTo(a + dx, b + dy); x.quadraticCurveTo(a + dx + Math.cos(q) * l * 0.6, b + dy + Math.sin(q) * l * 0.6, a + dx + Math.cos(q + 0.5) * l, b + dy + Math.sin(q + 0.5) * l); x.stroke(); } } }),
  rock: tex(256, (x, s) => { speck(x, s, "#c6c4c0", ["#fff", "#8a8884", "#a8a49c", "#6e6a64", "#dcd8d0"], 3600, 5); for (let i = 0; i < 34; i++) { let a = rnd(0, s), b = rnd(0, s), q = rnd(0, TAU); x.strokeStyle = `rgba(40,36,32,${rnd(0.15, 0.5)})`; x.lineWidth = rnd(0.6, 2.2); x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 7; k++) { q += rnd(-0.7, 0.7); a += Math.cos(q) * 13; b += Math.sin(q) * 13; x.lineTo(a, b); } x.stroke(); } x.globalAlpha = 0.16; x.fillStyle = "#6d7a3c"; for (let i = 0; i < 60; i++) { x.beginPath(); x.arc(rnd(0, s), rnd(0, s), rnd(3, 13), 0, TAU); x.fill(); } x.globalAlpha = 1; }),
  cloth: tex(128, (x, s) => { x.fillStyle = "#b8b8b8"; x.fillRect(0, 0, s, s); for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { const v = ((i + j) % 2 ? 214 : 158) + rnd(-18, 18) | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.roundRect(i * 4 + 0.4, j * 4 + 0.4, 3.3, 3.3, 1.2); x.fill(); } }, 5, 5),
  bark: tex(256, (x, s) => { x.fillStyle = "#9a948c"; x.fillRect(0, 0, s, s); for (let i = 0; i < 420; i++) { const v = rnd(60, 235) | 0, a = rnd(0, s), b = rnd(-40, s), w = rnd(2, 7), h = rnd(18, 70); x.globalAlpha = rnd(0.25, 0.7); x.fillStyle = `rgb(${v},${v * 0.96 | 0},${v * 0.9 | 0})`; x.beginPath(); x.ellipse(a, b, w / 2, h / 2, rnd(-0.12, 0.12), 0, TAU); x.fill(); } x.globalAlpha = 1; }, 2, 2),
  /* odrgnjena barva / kovina za orožje, robote in letala */
  wear: tex(256, (x, s) => { speck(x, s, "#e6e6e6", ["#fff", "#b8b8b8", "#d0d0d0", "#a5a5a5"], 2600, 2.4); x.lineCap = "round"; for (let i = 0; i < 90; i++) { x.globalAlpha = rnd(0.08, 0.4); x.strokeStyle = pick(["#fff", "#fff", "#8a8a8a"]); x.lineWidth = rnd(0.3, 1.1); const a = rnd(0, s), b = rnd(0, s), q = rnd(0, TAU), l = rnd(4, 34); x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(q) * l, b + Math.sin(q) * l); x.stroke(); } for (let i = 0; i < 9; i++) { const a = rnd(20, s - 20), b = rnd(20, s - 20), r = rnd(12, 40), g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, "rgba(90,84,74,.28)"); g.addColorStop(1, "rgba(90,84,74,0)"); x.globalAlpha = 1; x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); } x.globalAlpha = 1; }),
  /* listje na prosojnih ploskvah */
  leaf: tex(256, (x, s) => { for (let i = 0; i < 210; i++) { const a = rnd(0, TAU), d = Math.sqrt(Math.random()) * 104, px = s / 2 + Math.cos(a) * d, py = s / 2 + Math.sin(a) * d, L = rnd(11, 20), v = rnd(130, 255) | 0; x.save(); x.translate(px, py); x.rotate(a + rnd(-0.9, 0.9)); x.fillStyle = `rgb(${v * 0.93 | 0},${v},${v * 0.78 | 0})`; x.beginPath(); x.moveTo(-L, 0); x.quadraticCurveTo(0, -L * 0.62, L, 0); x.quadraticCurveTo(0, L * 0.62, -L, 0); x.fill(); x.strokeStyle = "rgba(40,60,20,.35)"; x.lineWidth = 1; x.beginPath(); x.moveTo(-L, 0); x.lineTo(L * 0.8, 0); x.stroke(); x.restore(); } }),
  frond: tex(256, (x, s) => { x.lineCap = "round"; for (let i = 0; i < 46; i++) { const y = s - 6 - i * 5.3, k = i / 46, L = 118 * Math.sin(Math.min(1, k * 1.5 + 0.28) * 1.57) * (1 - Math.pow(k, 4)); for (const d of [-1, 1]) { const v = rnd(165, 250) | 0; x.fillStyle = `rgb(${v * 0.95 | 0},${v},${v * 0.72 | 0})`; x.beginPath(); x.moveTo(s / 2, y + 4); x.quadraticCurveTo(s / 2 + d * L * 0.55, y - 20, s / 2 + d * L, y - 22 + rnd(-4, 8)); x.quadraticCurveTo(s / 2 + d * L * 0.5, y - 8, s / 2, y - 3); x.fill(); } } x.strokeStyle = "#b9b070"; x.lineWidth = 4; x.beginPath(); x.moveTo(s / 2, s); x.lineTo(s / 2, 10); x.stroke(); }),
  needle: tex(256, (x, s) => { x.lineCap = "round"; const tw = (ax, ay, a, L, n) => { x.strokeStyle = "#8a7050"; x.lineWidth = 3; x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax + Math.cos(a) * L, ay + Math.sin(a) * L); x.stroke(); for (let i = 0; i < n; i++) { const t = i / n * L, v = rnd(140, 255) | 0; x.strokeStyle = `rgb(${v * 0.86 | 0},${v},${v * 0.86 | 0})`; x.lineWidth = rnd(1.6, 2.6); for (const d of [-1, 1]) { const q = a + d * rnd(0.6, 1), l = rnd(14, 22) * (1 - i / n * 0.4); x.beginPath(); x.moveTo(ax + Math.cos(a) * t, ay + Math.sin(a) * t); x.lineTo(ax + Math.cos(a) * t + Math.cos(q) * l, ay + Math.sin(a) * t + Math.sin(q) * l); x.stroke(); } } }; tw(s / 2, s - 4, -Math.PI / 2, s - 30, 90); for (let i = 0; i < 9; i++) for (const d of [-1, 1]) tw(s / 2, s - 20 - i * 23, -Math.PI / 2 + d * 0.95, 104 * (1 - i / 11), 44); }),
  dot: tex(64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }),
  smoke: tex(128, (x) => { for (let i = 0; i < 42; i++) { const a = rnd(0, TAU), d = rnd(0, 34), r = rnd(12, 28), px = 64 + Math.cos(a) * d, py = 64 + Math.sin(a) * d, g = x.createRadialGradient(px, py, 0, px, py, r), v = rnd(190, 255) | 0; g.addColorStop(0, `rgba(${v},${v},${v},.22)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } }),
  ring: tex(128, (x) => { const g = x.createRadialGradient(64, 64, 36, 64, 64, 63); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.75, "rgba(255,255,255,.9)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }),
};
export { T };
const sm = (t, scale, o) => { const { rel = 2.4, rg = 0, ...r } = o || {}, [n, q] = LITE ? [null, null] : relief(t, rel, rg), m = new THREE.MeshStandardMaterial(Object.assign({ map: t, normalMap: n, roughnessMap: q, vertexColors: true, roughness: 0.85, metalness: 0 }, r)); m.userData.s = scale; return m; };
/* listje: normala vedno navzven (brez temnih hrbtnih strani), rob brez črne obrobe */
export const wind = { value: 0 };
const leafy = (t, o) => { t.premultiplyAlpha = true; t.needsUpdate = true; const m = new THREE.MeshStandardMaterial(Object.assign({ map: t, vertexColors: true, roughness: 0.8, metalness: 0, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide, alphaTest: 0.42 }, o)); m.alphaToCoverage = !LITE; m.onBeforeCompile = (s) => { s.uniforms.wt = wind; s.vertexShader = "uniform float wt;\n" + s.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position; { vec4 wp = instanceMatrix * vec4(position,1.); float k = smoothstep(.2,6.,position.y); transformed.x += (sin(wt*1.3+wp.x*.2+wp.z*.3)*.09+sin(wt*4.+wp.x*2.+wp.y*3.)*.025)*k; transformed.y += sin(wt*3.1+wp.z*2.+wp.x)*.025*k; }"); s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", "vec4 lf = texture2D(map, vMapUv); diffuseColor.rgb *= lf.rgb/max(lf.a,.35)*1.25; diffuseColor.a = lf.a;").replace("#include <lights_fragment_end>", THRU(".3")).replace("#include <alphatest_fragment>", LITE ? "#include <alphatest_fragment>" : "diffuseColor.a = clamp((diffuseColor.a-alphaTest)/max(fwidth(diffuseColor.a),.001)+.5,0.,1.); \n#ifdef TONE_MAPPING\n if(diffuseColor.a < .5) discard;\n#else\n if(diffuseColor.a < .02) discard;\n#endif\n").replace("#include <opaque_fragment>", "\n#ifdef TONE_MAPPING\n gl_FragColor = vec4(outgoingLight, 1.);\n#else\n gl_FragColor = vec4(outgoingLight, diffuseColor.a);\n#endif\n").replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace("gl_FrontFacing ? 1.0 : - 1.0", "1.0")); }; return m; };

export const M = {
  concrete: sm(T.concrete, 3), metal: sm(T.metal, 2.4, { roughness: 0.6, metalness: 0.6, rg: 0.45 }), corr: sm(T.corr, 2.6, { roughness: 0.7, metalness: 0.35, rel: 5, rg: 0.35 }),
  wood: sm(T.wood, 1.4), camo: sm(T.camo, 3, { rel: 0 }), camo2: sm(T.camo2, 3, { rel: 0 }), camo3: sm(T.camo3, 3, { rel: 0 }), camo4: sm(T.camo4, 3, { rel: 0 }), bags: sm(T.bags, 1.3, { rel: 5, roughness: 0.95 }),
  leaf: leafy(T.leaf), frond: leafy(T.frond, { alphaTest: 0.35 }), needle: leafy(T.needle, { alphaTest: 0.35 }),
  vc: sm(T.wear, 0.7, { roughness: 0.78, metalness: 0.35, rel: 0.9, rg: 0.5, envMapIntensity: 0.6 }),
  cloth: sm(T.cloth, 1, { rel: 2.2, roughness: 0.92 }), rock: sm(T.rock, 1, { rel: 4, roughness: 0.96 }), bark: sm(T.bark, 1, { rel: 4, roughness: 0.95 }),
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }),
  flat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, flatShading: true }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(2.6, 2.6, 2.6), fog: false }),
  white: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.4, 1.3) }),
};

for (const k of ["normalMap", "roughnessMap"]) for (const m of ["bark", "cloth"]) if (M[m][k]) M[m][k].repeat.copy(T[m].repeat);
M.concrete.userData.bev = M.corr.userData.bev = M.glow.userData.bev = 0;   // stene iz več kosov ostanejo ravne
/* ---------- združevanje geometrije: en izris na material ---------- */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _n = new THREE.Matrix3();
export const TM = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, "YXZ")), _s.set(sx, sy, sz));
const FACES = [[0, 1, 2, 1, 0, 0], [0, 1, 2, -1, 0, 0], [2, 0, 1, 0, 1, 0], [2, 0, 1, 0, -1, 0], [1, 0, 2, 0, 0, 1], [1, 0, 2, 0, 0, -1]];
/* vsaka ploskev se skrči za r, vmes se napnejo robni trakovi; normale ostanejo od ploskev, zato je rob videti zaobljen */
let bevIdx = null;
function bevel(g, r) {
  const P = g.attributes.position, N = g.attributes.normal, ax = (i) => (Math.abs(N.getX(i)) > 0.5 ? 0 : Math.abs(N.getY(i)) > 0.5 ? 1 : 2);
  if (!bevIdx) {
    const v = [{}, {}, {}], K = (s) => s.join(); for (let i = 0; i < 24; i++) v[ax(i)][K([P.getX(i), P.getY(i), P.getZ(i)].map(Math.sign))] = i;
    const out = Array.from(g.index.array), nv = (i) => new THREE.Vector3().fromBufferAttribute(N, i), pv = (i) => new THREE.Vector3().fromBufferAttribute(P, i).multiplyScalar(1).addScaledVector(nv(i), 0.1 * Math.max(...[P.getX(i), P.getY(i), P.getZ(i)].map(Math.abs)));
    const tri = (a, b, c) => { const A = pv(a), n = pv(b).sub(A).cross(pv(c).sub(A)), m = nv(a).add(nv(b)).add(nv(c)); n.dot(m) > 0 ? out.push(a, b, c) : out.push(a, c, b); };
    for (let k = 0; k < 3; k++) { const i = (k + 1) % 3, j = (k + 2) % 3; for (const si of [-1, 1]) for (const sj of [-1, 1]) { const a = [], b = []; a[i] = b[i] = si; a[j] = b[j] = sj; a[k] = -1; b[k] = 1; const q = [v[i][K(a)], v[i][K(b)], v[j][K(b)], v[j][K(a)]]; tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]); } }
    for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) { const k = K([a, b, c]); tri(v[0][k], v[1][k], v[2][k]); }
    bevIdx = out;
  }
  for (let i = 0; i < 24; i++) { const a = ax(i), q = [P.getX(i), P.getY(i), P.getZ(i)]; for (let k = 0; k < 3; k++) if (k !== a) q[k] -= Math.sign(q[k]) * r; P.setXYZ(i, ...q); }
  g.setIndex(bevIdx);
}
export class Batch {
  constructor(base) { this.m = new Map(); this.base = base || null; }
  _g(mat) { let g = this.m.get(mat); if (!g) this.m.set(mat, g = { p: [], n: [], u: [], c: [], i: [] }); return g; }
  geo(mat, geometry, mtx, color = "#ffffff") {
    const g = this._g(mat), P = geometry.attributes.position, N = geometry.attributes.normal, U = geometry.attributes.uv, o = g.p.length / 3;
    const mm = this.base ? _m.multiplyMatrices(this.base, mtx) : _m.copy(mtx); _n.getNormalMatrix(mm); _c.set(color);
    for (let i = 0; i < P.count; i++) {
      _p.fromBufferAttribute(P, i).applyMatrix4(mm); g.p.push(_p.x, _p.y, _p.z);
      _p.fromBufferAttribute(N, i).applyMatrix3(_n).normalize(); g.n.push(_p.x, _p.y, _p.z);
      g.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); g.c.push(_c.r, _c.g, _c.b);
    }
    if (geometry.index) for (let i = 0; i < geometry.index.count; i++) g.i.push(o + geometry.index.getX(i)); else for (let i = 0; i < P.count; i++) g.i.push(o + i);
    return this;
  }
  /* kvader s teksturo v pravem merilu in posnetimi robovi; (x,y,z) = središče */
  box(mat, x, y, z, w, h, d, color = "#ffffff", ry = 0, rx = 0, rz = 0) {
    const g = new THREE.BoxGeometry(w, h, d), s = mat.userData.s || 1, U = g.attributes.uv, dim = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) U.setXY(f * 4 + k, U.getX(f * 4 + k) * dim[f][0] / s, U.getY(f * 4 + k) * dim[f][1] / s);
    const mn = Math.min(w, h, d); if (mn > 0.008 && mat.userData.bev !== 0) bevel(g, Math.min(mat === M.bags ? 0.12 : mat === M.wood ? 0.01 : 0.035, mn * 0.2)); this.geo(mat, g, TM(x, y, z, rx, ry, rz), color); g.dispose(); return this;
  }
  cyl(mat, x, y, z, r1, r2, h, color, seg = 12, rx = 0, ry = 0, rz = 0) { const g = new THREE.CylinderGeometry(r1, r2, h, seg); this.geo(mat, g, TM(x, y, z, rx, ry, rz), color); g.dispose(); return this; }
  sph(mat, x, y, z, r, color, sy = 1, sz = 1, seg = 14) { const g = new THREE.SphereGeometry(r, seg, Math.max(6, seg * 0.7 | 0)); this.geo(mat, g, TM(x, y, z, 0, 0, 0, 1, sy, sz), color); g.dispose(); return this; }
  cap(mat, x, y, z, r, len, color, rx = 0, ry = 0, rz = 0) { const g = new THREE.CapsuleGeometry(r, len, 3, 10); this.geo(mat, g, TM(x, y, z, rx, ry, rz), color); g.dispose(); return this; }
  geoms() {
    const out = [];
    for (const [mat, g] of this.m) {
      const b = new THREE.BufferGeometry();
      b.setAttribute("position", new THREE.Float32BufferAttribute(g.p, 3)); b.setAttribute("normal", new THREE.Float32BufferAttribute(g.n, 3));
      b.setAttribute("uv", new THREE.Float32BufferAttribute(g.u, 2)); b.setAttribute("color", new THREE.Float32BufferAttribute(g.c, 3)); b.setIndex(g.i);
      out.push([mat, b]);
    }
    return out;
  }
  build(shadow = true) {
    const grp = new THREE.Group();
    for (const [mat, b] of this.geoms()) { const m = new THREE.Mesh(b, mat); m.castShadow = shadow && mat !== M.glow; m.receiveShadow = mat !== M.glow; grp.add(m); }
    return grp;
  }
}
export function freeTree(root) { root.traverse((o) => { if (o.geometry && !o.userData.shared) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); }

/* ===========================================================
   VNOS: Xbox plošček, tipkovnica + miška, dotik
   =========================================================== */
const ACT = ["fire", "aim", "jump", "crouch", "use", "reload", "next", "prev", "nade", "melee", "binoc", "nv", "pause", "sprint", "ok", "back", "up", "down", "left", "right"];
const mkInp = (src) => ({ src, mx: 0, my: 0, lx: 0, ly: 0, sx: 0, sy: 0, dx: 0, dy: 0, dev: src === "all" ? (TOUCH ? "touch" : "kb") : src === "kb" ? "kb" : "pad", pad: null, now: {}, was: {}, slot: -1, cfg: save });
/* minp: vse naprave skupaj (meniji in igra za enega). Pri dveh igralcih ima vsak svoj sedež: "kb" ali številka kontrolerja. */
export const minp = mkInp("all"); export let inp = minp; views[0].inp = views[1].inp = minp;
export const ptr = { locked: false, wantLock: false, lost: false };
export let seats = null;
export function setSeats(l) { seats = l; views.forEach((v, i) => { if (!l) { v.inp = minp; return; } v.inp = mkInp(l[i]); v.inp.cfg = i ? save.p2 : save; for (const a of ACT) v.inp.now[a] = true; }); useView(0); }
export function useMenu() { inp = minp; }
export const pads = () => { try { return [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter((g) => g && g.connected && g.buttons.length >= 10); } catch (e) { return []; } };
const kd = {}, tch = {}; let mdx = 0, mdy = 0, wheel = 0, tdx = 0, tdy = 0, kbT = -1e9, padT = -1e9, p1pad = null; const padWas = {};
const KEYMAP = { fire: ["enter"], jump: [" "], crouch: ["c"], use: ["e"], reload: ["r"], next: ["q"], nade: ["g"], melee: ["f", "v"], binoc: ["b"], nv: ["n"], pause: ["p", "escape"], sprint: ["shift"], ok: ["enter", " "], back: ["escape", "backspace"], up: ["arrowup", "w"], down: ["arrowdown", "s"], left: ["arrowleft", "a"], right: ["arrowright", "d"] };
const PADMAP = { fire: 7, aim: 6, jump: 0, crouch: 1, use: 2, reload: 2, next: 3, nade: 4, melee: 5, pause: 9, sprint: 10, ok: 0, back: 1, up: 12, down: 13, left: 14, right: 15, dU: 12, dD: 13, dL: 14, dR: 15 };
window.addEventListener("keydown", (e) => {
  if (e.target && /input|select|textarea/i.test(e.target.tagName)) return;
  const k = e.key.toLowerCase(); if (!e.repeat) kd[k] = true; minp.dev = "kb"; kbT = performance.now();
  if (k >= "1" && k <= "8") for (const v of views) if (v.inp.src === "all" || v.inp.src === "kb") v.inp.slot = +k - 1;
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k) || (ptr.locked && k !== "escape")) e.preventDefault();
});
window.addEventListener("keyup", (e) => { kd[e.key.toLowerCase()] = false; });
window.addEventListener("blur", () => { for (const k in kd) kd[k] = false; });
canvas.addEventListener("contextmenu", (e) => e.preventDefault());
const usesKb = () => (seats ? seats.includes("kb") : minp.dev === "kb");
export { usesKb };
export function lock() { if (TOUCH || !usesKb()) return; try { const p = canvas.requestPointerLock && canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
export function unlock() { if (document.pointerLockElement) document.exitPointerLock(); }
document.addEventListener("pointerlockchange", () => { const l = document.pointerLockElement === canvas; if (ptr.locked && !l && ptr.wantLock) ptr.lost = true; ptr.locked = l; });
let dragId = null, dragX = 0, dragY = 0;
canvas.addEventListener("pointerdown", (e) => {
  if (e.pointerType === "mouse") { minp.dev = "kb"; kbT = performance.now(); if (ptr.wantLock && !ptr.locked) { lock(); if (e.button === 0) kd.m0 = true; } else kd["m" + e.button] = true; if (!ptr.locked) { dragId = e.pointerId; dragX = e.clientX; dragY = e.clientY; } }
  else { minp.dev = "touch"; dragId = e.pointerId; dragX = e.clientX; dragY = e.clientY; }
});
window.addEventListener("mousedown", (e) => { if (ptr.locked) kd["m" + e.button] = true; });
window.addEventListener("mouseup", (e) => { kd["m" + e.button] = false; });
window.addEventListener("mousemove", (e) => { if (ptr.locked && Math.abs(e.movementX) < 300) { kbT = performance.now(); mdx += e.movementX; mdy += e.movementY; } });
window.addEventListener("pointermove", (e) => { if (e.pointerId === dragId && !ptr.locked) { tdx += e.clientX - dragX; tdy += e.clientY - dragY; dragX = e.clientX; dragY = e.clientY; } });
["pointerup", "pointercancel"].forEach((n) => window.addEventListener(n, (e) => { if (e.pointerId === dragId) dragId = null; }));
canvas.addEventListener("wheel", (e) => { if (ptr.wantLock) { e.preventDefault(); wheel += Math.sign(e.deltaY); } }, { passive: false });
export function touchBtn(el, act) {
  let id = null, lx = 0, ly = 0;
  el.addEventListener("pointerdown", (e) => { e.preventDefault(); minp.dev = "touch"; tch[act] = true; id = e.pointerId; lx = e.clientX; ly = e.clientY; try { el.setPointerCapture(id); } catch (x) {} });
  el.addEventListener("pointermove", (e) => { if (e.pointerId === id) { tdx += e.clientX - lx; tdy += e.clientY - ly; lx = e.clientX; ly = e.clientY; } });
  ["pointerup", "pointercancel"].forEach((n) => el.addEventListener(n, () => { tch[act] = false; id = null; }));
}
const dz = (x, y) => { const l = Math.hypot(x, y); if (l < 0.17) return [0, 0]; const k = Math.min(1, (l - 0.17) / 0.8) / l; return [x * k, y * k]; };
const zero = (I) => { I.was = I.now; I.now = {}; I.mx = I.my = I.lx = I.ly = I.sx = I.sy = I.dx = I.dy = 0; };
const sens = (I) => 0.4 + I.cfg.sens * 0.12;
function readKb(I, dt) {
  const n = I.now, s = sens(I); for (const a of ACT) n[a] = !!tch[a] || (KEYMAP[a] || []).some((k) => kd[k]);
  if (kd.m0 && ptr.wantLock) n.fire = true; if (kd.m2) n.aim = true; if (ptr.locked && ptr.wantLock) n.back = false;
  I.mx += (kd.d ? 1 : 0) - (kd.a ? 1 : 0); I.my += (kd.w ? 1 : 0) - (kd.s ? 1 : 0);
  I.lx += (mdx * 0.0022 + tdx * 0.0062) * s; I.ly += (mdy * 0.0022 + tdy * 0.0062) * s;
  const ax = (kd.arrowright ? 1 : 0) - (kd.arrowleft ? 1 : 0), ay = (kd.arrowdown ? 1 : 0) - (kd.arrowup ? 1 : 0);
  I.lx += ax * 2 * dt * s; I.ly += ay * 1.3 * dt * s; I.sx += ax; I.sy += ay; I.dx = mdx * 0.004 * s + tdx * 0.012; I.dy = mdy * 0.004 * s + tdy * 0.012;
  if (wheel) { const w = wheel > 0 ? "next" : "prev"; n[w] = true; I.was[w] = false; }
  const joy = window.azvJoystick; if (joy && joy.active && I.src === "all") { I.mx += joy.x; I.my -= joy.y; I.dev = "touch"; if (Math.hypot(joy.x, joy.y) > 0.96 && -joy.y > 0.75) n.sprint = true; }
}
const busy = (gp) => gp.buttons.some((q) => q.pressed) || Math.hypot(gp.axes[0] || 0, gp.axes[1] || 0) > 0.3 || Math.hypot(gp.axes[2] || 0, gp.axes[3] || 0) > 0.3;
function readPad(I, gp, dt) {
  const n = I.now, s = sens(I), b = (i) => { const q = gp.buttons[i]; return !!q && (q.pressed || q.value > 0.35); };
  const [gx, gy] = dz(gp.axes[0] || 0, gp.axes[1] || 0), [rx, ry] = dz(gp.axes[2] || 0, gp.axes[3] || 0);
  if (I.src === "all" && (gx || gy || rx || ry || gp.buttons.some((q) => q.pressed))) I.dev = "pad";
  for (const a in PADMAP) if (b(PADMAP[a])) n[a] = true; if (b(8)) n.pause = true; if (b(11)) n.binoc = true;
  I.mx += gx; I.my -= gy; const cv = (v) => v * Math.abs(v) * 0.75 + v * 0.25;
  I.lx += cv(rx) * 3.6 * dt * s; I.ly += cv(ry) * 2.4 * dt * s; I.sx += rx; I.sy += ry;
  if (gy < -0.6) n.navU = true; if (gy > 0.6) n.navD = true; if (gx < -0.6) n.navL = true; if (gx > 0.6) n.navR = true;
}
/* novi pritiski po napravah (za pridružitev igralcev): [{ id: "kb" | številka kontrolerja, a: "ok" | "back" | "menu" | "left" | "right" }] */
export let presses = []; let padT0 = -1e9, wasMenu = false;
export function pollInput(dt, menu) {
  const all = pads(), now = performance.now(), was = minp.now; presses = []; padT0 = padT;
  for (const g of all) { const w = padWas[g.index] || {}, c = padWas[g.index] = { ok: g.buttons[0].pressed, back: g.buttons[1].pressed, menu: g.buttons[9].pressed, left: !!(g.buttons[14] && g.buttons[14].pressed) || g.axes[0] < -0.6, right: !!(g.buttons[15] && g.buttons[15].pressed) || g.axes[0] > 0.6 }; for (const a in c) if (c[a] && !w[a]) presses.push({ id: g.index, a }); }
  /* kdor v meniju pritisne A, vodi igro za enega */
  if (menu) for (const p of presses) if (p.a === "ok") { p1pad = p.id; padT = now; }
  /* igra za enega: velja en kontroler; drugega prevzame šele, ko prvi miruje (sicer drugi igralec z gumbom Menu vstopi v igro) */
  let p1 = all.find((g) => g.index === p1pad); if (p1 && busy(p1)) padT = now; if (!p1 || now - padT > 15000) { const g = all.find((q) => q !== p1 && busy(q) && !(p1 && q.buttons[9].pressed)) || p1 || all.find((q) => q.mapping === "standard") || all[0]; if (g && g !== p1) { p1 = g; p1pad = g.index; if (busy(g)) padT = now; } }
  zero(minp); readKb(minp, dt); minp.pad = p1 || null; for (const g of menu ? all : p1 ? [p1] : []) readPad(minp, g, dt);
  /* gumb, ki ga kdo ob odprtju menija že drži, ni nov pritisk */
  if (menu && !wasMenu) minp.was = { ...minp.now }; wasMenu = !!menu;
  for (const [a, i] of [["ok", ["enter", " "]], ["back", ["escape", "backspace"]], ["left", KEYMAP.left], ["right", KEYMAP.right]]) if (minp.now[a] && !was[a] && i.some((k) => kd[k])) presses.push({ id: "kb", a });
  if (seats) for (const v of views) { const I = v.inp; zero(I); if (I.src === "kb") readKb(I, dt); else { let g = all.find((q) => q.index === I.src); if (!g) { g = all.find((q) => !seats.includes(q.index) && busy(q)); if (g) { I.src = seats[v.i] = g.index; } } I.pad = g || null; if (g) readPad(I, g, dt); } }
  mdx = mdy = tdx = tdy = wheel = 0;
  for (const I of seats ? [minp, views[0].inp, views[1].inp] : [minp]) { const l = Math.hypot(I.mx, I.my); if (l > 1) { I.mx /= l; I.my /= l; } if (I.cfg.inv) I.ly = -I.ly; }
}
/* kdo bi se rad pridružil med igro za enega: drug kontroler (gumb Menu), medtem ko prvi igralec igra na drugi napravi */
export function joiner() { if (seats) return null; const t = performance.now(), kb = kbT > padT0, live = kb && t - kbT < 6000; for (const p of presses) if (p.a === "menu" && p.id !== "kb") { if (p.id !== p1pad && p1pad !== null && (kb || padT0 > 0)) return { p1: kb ? "kb" : p1pad, p2: p.id }; if (p.id === p1pad && live && t - padT0 > 1500) return { p1: "kb", p2: p.id }; } return null; }
export const spare = () => !seats && pads().some((g) => g.index !== p1pad) && performance.now() - padT < 60000;
export const hit = (a) => !!inp.now[a] && !inp.was[a];
export const held = (a) => !!inp.now[a];
export function rumble(strong, weak, ms, I = inp) { const g = I.pad; if (!g || I.dev !== "pad" || !g.vibrationActuator) return; try { const p = g.vibrationActuator.playEffect("dual-rumble", { duration: ms, strongMagnitude: clamp(strong, 0, 1), weakMagnitude: clamp(weak, 0, 1) }); if (p && p.catch) p.catch(() => {}); } catch (e) {} }

/* ===========================================================
   ZVOK
   =========================================================== */
let A = null, master, dry, wet, nbuf, engineN = null;
export function audio() {
  if (A) { if (A.state === "suspended") A.resume().catch(() => {}); return A; }
  try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
  master = A.createGain(); const cmp = A.createDynamicsCompressor(); cmp.threshold.value = -16; cmp.ratio.value = 5; master.connect(cmp).connect(A.destination);
  dry = A.createGain(); dry.connect(master); wet = A.createGain(); wet.gain.value = 0.35;
  const cv = A.createConvolver(), ir = A.createBuffer(2, A.sampleRate * 1.6, A.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }
  cv.buffer = ir; wet.connect(cv).connect(master);
  nbuf = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  setVol(); return A;
}
export function setVol() { if (master) master.gain.value = save.vol / 10; }
["pointerdown", "keydown"].forEach((e) => window.addEventListener(e, () => audio()));
/* položaj v prostoru -> glasnost in leva/desna stran */
function out(pos, vol, echo) {
  const g = A.createGain(); let v = vol, pan = 0;
  if (pos) { let c = camera; if (layout.n > 1) for (const w of views) if (w.cam.position.distanceToSquared(pos) < c.position.distanceToSquared(pos)) c = w.cam; const d = c.position.distanceTo(pos); v *= 1 / (1 + d * 0.045 + d * d * 0.0006); if (v < 0.003) return null; _p.copy(pos).sub(c.position).applyQuaternion(_q.copy(c.quaternion).invert()); pan = clamp(_p.x / (Math.abs(_p.z) + Math.abs(_p.x) + 3), -0.85, 0.85); }
  g.gain.value = v; let n = g; if (A.createStereoPanner && pan) { const p = A.createStereoPanner(); p.pan.value = pan; g.connect(p); n = p; }
  n.connect(dry); if (echo) n.connect(wet); return g;
}
function tone(o, f, dur, type, vol, to, at = 0) { const t = A.currentTime + at, s = A.createOscillator(), g = A.createGain(); s.type = type; s.frequency.setValueAtTime(f, t); if (to) s.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(g).connect(o); s.start(t); s.stop(t + dur + 0.02); }
function nz(o, dur, vol, f0, f1, type = "lowpass", q = 0.8, at = 0) { const t = A.currentTime + at, s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = nbuf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(f).connect(g).connect(o); s.start(t, Math.random()); s.stop(t + dur + 0.02); }
const SND = {
  pistol: (o) => { nz(o, 0.09, 0.4, 1800, 400); tone(o, 420, 0.06, "sine", 0.25, 120); },
  smg: (o) => { nz(o, 0.1, 0.7, 5000, 700); tone(o, 220, 0.08, "square", 0.16, 60); },
  rifle: (o) => { nz(o, 0.17, 0.9, 6000, 400); tone(o, 170, 0.13, "sine", 0.7, 45); },
  shotgun: (o) => { nz(o, 0.38, 1.2, 4500, 180); tone(o, 120, 0.25, "sine", 0.9, 36); tone(o, 900, 0.04, "square", 0.08, 500, 0.42); tone(o, 700, 0.05, "square", 0.08, 900, 0.54); },
  sniper: (o) => { nz(o, 0.6, 1.2, 8000, 160); tone(o, 150, 0.35, "sine", 1, 30); },
  rocket: (o) => { nz(o, 0.8, 0.9, 900, 2600, "bandpass"); tone(o, 90, 0.3, "sine", 0.8, 40); },
  laser: (o) => { tone(o, 1700, 0.16, "sawtooth", 0.28, 260); tone(o, 850, 0.2, "sine", 0.35, 130); },
  arc: (o) => { for (let i = 0; i < 4; i++) nz(o, 0.05, 0.8, 5000, 2000, "bandpass", 3, i * 0.035); tone(o, 110, 0.25, "sawtooth", 0.35, 60); },
  bolt: (o) => { tone(o, 900, 0.13, "square", 0.22, 180); nz(o, 0.08, 0.3, 3000, 600); },
  cannon: (o) => { nz(o, 0.6, 1.2, 1600, 90); tone(o, 90, 0.5, "sine", 1, 28); },
  boom: (o) => { nz(o, 1.3, 1.6, 1500, 60); tone(o, 95, 0.8, "sine", 1.2, 24); nz(o, 0.12, 0.8, 7000, 1500); },
  clang: (o) => { tone(o, rnd(1500, 2300), 0.07, "triangle", 0.25, 900); nz(o, 0.04, 0.3, 6000, 3000); },
  thud: (o) => { nz(o, 0.07, 0.3, 900, 300); },
  hitm: (o) => { tone(o, 1500, 0.04, "square", 0.12, 1100); }, kill: (o) => { tone(o, 900, 0.07, "square", 0.14, 1500); tone(o, 1500, 0.1, "square", 0.12, 1900, 0.07); },
  hurt: (o) => { nz(o, 0.16, 0.7, 700, 150); tone(o, 130, 0.16, "sawtooth", 0.3, 70); },
  step: (o) => { nz(o, 0.06, 0.18, 700, 250); }, jump: (o) => nz(o, 0.12, 0.2, 500, 1100), land: (o) => { nz(o, 0.12, 0.45, 500, 120); },
  rel1: (o) => { tone(o, 700, 0.04, "square", 0.12, 400); nz(o, 0.05, 0.25, 3000, 1500); }, rel2: (o) => { tone(o, 500, 0.05, "square", 0.14, 900); nz(o, 0.06, 0.35, 4000, 2000); },
  dry: (o) => tone(o, 1200, 0.03, "square", 0.1, 800), swap: (o) => nz(o, 0.12, 0.25, 1500, 3500, "bandpass", 2),
  swing: (o) => nz(o, 0.18, 0.5, 600, 2400, "bandpass", 1.5), throw: (o) => nz(o, 0.2, 0.35, 700, 1800, "bandpass", 1.5), tick: (o) => tone(o, 1100, 0.03, "sine", 0.15),
  gain: (o) => [660, 880, 1320].forEach((f, i) => tone(o, f, 0.16, "triangle", 0.25, 0, i * 0.07)), ammo: (o) => { tone(o, 500, 0.05, "square", 0.12, 800); tone(o, 800, 0.06, "square", 0.12, 1000, 0.07); },
  weapon: (o) => [392, 523, 659, 784, 1047].forEach((f, i) => tone(o, f, 0.3, "triangle", 0.28, 0, i * 0.08)), medal: (o) => [1047, 1319, 1568, 2093].forEach((f, i) => tone(o, f, 0.3, "sine", 0.25, 0, i * 0.07)),
  obj: (o) => [523, 784, 1047].forEach((f, i) => tone(o, f, 0.35, "triangle", 0.25, 0, i * 0.12)), win: (o) => [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => { tone(o, f, 0.4, "sawtooth", 0.12, 0, i * 0.14); tone(o, f / 2, 0.4, "triangle", 0.25, 0, i * 0.14); }),
  lose: (o) => [330, 294, 247, 165].forEach((f, i) => tone(o, f, 0.4, "sawtooth", 0.14, 0, i * 0.2)),
  spot: (o) => { tone(o, 880, 0.12, "square", 0.2); tone(o, 1175, 0.25, "square", 0.2, 0, 0.12); }, huh: (o) => tone(o, 440, 0.18, "square", 0.08, 660),
  shutter: (o) => { nz(o, 0.04, 0.6, 5000, 3000); nz(o, 0.05, 0.5, 3000, 1500, "lowpass", 1, 0.09); }, lock: (o) => tone(o, 1400, 0.05, "square", 0.12), locked: (o) => { tone(o, 1900, 0.08, "square", 0.14); tone(o, 1900, 0.08, "square", 0.14, 0, 0.11); },
  warn: (o) => { tone(o, 700, 0.14, "square", 0.18); tone(o, 520, 0.14, "square", 0.18, 0, 0.16); }, siren: (o) => { tone(o, 420, 0.7, "sawtooth", 0.18, 880); tone(o, 880, 0.7, "sawtooth", 0.18, 420, 0.7); },
  ui: (o) => tone(o, 620, 0.04, "square", 0.07, 780), ok: (o) => { tone(o, 620, 0.06, "square", 0.1); tone(o, 930, 0.1, "square", 0.1, 0, 0.06); }, roar: (o) => { tone(o, 85, 1.2, "sawtooth", 0.7, 32); nz(o, 1.1, 0.8, 500, 90); }, stomp: (o) => { nz(o, 0.35, 1.1, 500, 50); tone(o, 60, 0.35, "sine", 1, 26); },
  radio: (o) => { nz(o, 0.09, 0.25, 2500, 2500, "bandpass", 2); tone(o, 1300, 0.05, "square", 0.06, 0, 0.09); },
};
/* druge igre dodajo svoje zvoke: SND.ime = (o) => { tone(o, …); nz(o, …); } ; tone/nz v glasbi: o = musicOut() */
export { SND, ECHO, tone, nz }; export const musicOut = () => dry;
const ECHO = { rifle: 1, shotgun: 1, sniper: 1, cannon: 1, boom: 1, siren: 1, roar: 1, rocket: 1, laser: 1, arc: 1 }, lastPlay = {};
export function sfx(name, pos, vol = 1) { if (!A || A.state !== "running") return; const t = A.currentTime; if (pos && t - (lastPlay[name] || 0) < 0.03) return; lastPlay[name] = t; const o = out(pos, vol, ECHO[name]); if (o) SND[name](o); }
/* reaktivni motor */
export function engineSound(on, throttle = 0) {
  if (!A) return;
  if (on && !engineN) { const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(), o = A.createOscillator(), og = A.createGain(); s.buffer = nbuf; s.loop = true; f.type = "bandpass"; f.Q.value = 0.7; o.type = "sawtooth"; og.gain.value = 0.02; g.gain.value = 0; s.connect(f).connect(g); o.connect(og).connect(g); g.connect(dry); s.start(); o.start(); engineN = { s, f, g, o }; }
  if (!engineN) return;
  if (!on) { engineN.s.stop(); engineN.o.stop(); engineN.g.disconnect(); engineN = null; return; }
  const t = A.currentTime; engineN.g.gain.setTargetAtTime(0.22 + throttle * 0.2, t, 0.1); engineN.f.frequency.setTargetAtTime(350 + throttle * 1000, t, 0.15); engineN.o.frequency.setTargetAtTime(70 + throttle * 80, t, 0.15);
}
/* glasba: mirna / napeta / bojna, preklaplja se po dogajanju */
export const music = { mood: 0, t: 0, i: 0, play: null };   // play(i, zamik, mood) → dolžina koraka: lastna glasba igre
const mt = (m) => 440 * Math.pow(2, (m - 69) / 12), ROOT = [38, 38, 34, 36], ARP = [0, 7, 12, 15, 12, 7, 14, 7];
export function stepMusic() {
  if (!A || A.state !== "running" || !save.music) return;
  if (music.t < A.currentTime - 0.5) music.t = A.currentTime + 0.05;
  while (music.t < A.currentTime + 0.12) {
    if (music.play) { music.t += music.play(music.i++, music.t - A.currentTime, music.mood); continue; }
    const i = music.i++, b = i % 16, r = ROOT[(i >> 4) % 4], at = music.t - A.currentTime, m = music.mood, o = dry;
    if (b === 0) for (const k of [0, 7, 15]) tone(o, mt(r + 12 + k), m ? 2.2 : 3.6, "triangle", 0.035, 0, at);
    if (m >= 1 && b % 2 === 0) tone(o, mt(r + (b % 8 === 6 ? 3 : 0)), 0.16, "sawtooth", 0.06, 0, at);
    if (m === 0 && b % 4 === 2) tone(o, mt(r + 24 + ARP[(i >> 2) % 8]), 0.7, "sine", 0.03, 0, at);
    if (m >= 2) { if (b % 4 === 0) tone(o, 120, 0.16, "sine", 0.28, 38, at); if (b % 8 === 4) nz(o, 0.12, 0.13, 3500, 900, "lowpass", 1, at); if (b % 2) nz(o, 0.03, 0.035, 9000, 7000, "highpass", 1, at); tone(o, mt(r + 24 + ARP[b % 8]), 0.11, "square", 0.018, 0, at); }
    else if (m === 1 && b % 8 === 0) tone(o, 80, 0.2, "sine", 0.2, 36, at);
    music.t += m >= 2 ? 0.115 : m ? 0.15 : 0.2;
  }
}
/* za preizkuse: vmesne slike izrisa */
export const targets = () => rt;
