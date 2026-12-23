/* ===========================================================
   ANDREJEV DNEVNIK ŽIVALI — narava: skupni razred za gozd in gore
   (tla, trava, skale, drevesa po razdalji, voda, daljna pokrajina,
   metulji, kresnice, megla). Temelji na games/sokol/ in vzorcu
   savane iz games/levcek/savanna.js.
   (x = desno, -z = naprej; yaw 0 gleda proti -z)
   =========================================================== */
import { THREE, TAU, LITE, lerp, clamp, smooth, V, T, M, tex, Batch, TM, wind, THRU, layout } from "../sokol/core.js";
import { World, noise, fbm, sun, hemi } from "../sokol/world.js";
export { THREE, TAU, LITE, lerp, clamp, smooth, V, T, M, tex, Batch, TM, wind, THRU, layout, noise, fbm, sun, hemi };

/* ---------- šum in naključje ---------- */
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
export function n3(x, y, z) {
  const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), u = x - a, v = y - b, w = z - c, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v), r = w * w * (3 - 2 * w);
  const l = (k) => lerp(lerp(h3(a, b, c + k), h3(a + 1, b, c + k), p), lerp(h3(a, b + 1, c + k), h3(a + 1, b + 1, c + k), p), q);
  return lerp(l(0), l(1), r) * 2 - 1;
}
export function mulb(a) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const segDist = (x, z, q) => { const dx = q[2] - q[0], dz = q[3] - q[1], t = clamp(((x - q[0]) * dx + (z - q[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - q[0] - dx * t, z - q[1] - dz * t); };
/* zasuk, da žival v (x, z) gleda proti (tx, tz) */
export const face = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));

/* ===========================================================
   MATERIALI (enkrat za vse, da se senčilniki ne prevajajo znova)
   =========================================================== */
export const U = { hT: { value: null }, cT: { value: null }, gS: { value: 320 }, gN: { value: 257 }, f1: { value: new THREE.Vector4() }, f2: { value: new THREE.Vector4() }, sunH: { value: V(0, 0, 0) }, dn: { value: 1 }, tip: { value: new THREE.Color() }, moss: { value: new THREE.Vector4(0.2, 0.3, 0.08, 0) }, str: { value: 0 }, wet: { value: 0 }, cave: { value: new THREE.Vector4(0, 0, 0.01, 0) } };
const wrapT = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };

/* odpadlo listje */
const litT = tex(512, (x, s) => {
  const R = mulb(4); x.fillStyle = "#4a3522"; x.fillRect(0, 0, s, s); const C = ["#8d5f34", "#a3703c", "#7a4f2b", "#b4834a", "#946a42", "#6d4527", "#c29a5e", "#85603a"];
  for (let i = 0; i < 2100; i++) {
    const a = R() * s, b = R() * s, L = 9 + R() * 9, q = R() * TAU, dk = lerp(0.5, 1.05, i / 2100) * (0.8 + R() * 0.3), c = new THREE.Color(C[R() * 8 | 0]).multiplyScalar(dk).getStyle();
    for (const dx of a < 20 ? [0, s] : a > s - 20 ? [0, -s] : [0]) for (const dy of b < 20 ? [0, s] : b > s - 20 ? [0, -s] : [0]) { x.save(); x.translate(a + dx, b + dy); x.rotate(q); x.fillStyle = "rgba(20,12,6,.4)"; x.beginPath(); x.moveTo(-L + 1.5, 2); x.quadraticCurveTo(0, -L * 0.62 + 2, L + 1.5, 2); x.quadraticCurveTo(0, L * 0.62 + 2, -L + 1.5, 2); x.fill(); x.fillStyle = c; x.beginPath(); x.moveTo(-L, 0); x.quadraticCurveTo(0, -L * 0.66, L, 0); x.quadraticCurveTo(0, L * 0.66, -L, 0); x.fill(); x.strokeStyle = "rgba(255,220,160,.28)"; x.lineWidth = 0.7; x.beginPath(); x.moveTo(-L * 1.2, 0); x.lineTo(L * 0.85, 0); x.stroke(); x.restore(); }
  }
});

const WPOS = (s, extra = "", body = "") => { s.vertexShader = `varying vec3 vWp, vWn;\n${extra}\n` + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
#ifdef USE_INSTANCING
 vWp = (modelMatrix*instanceMatrix*vec4(position,1.)).xyz; vWn = mat3(instanceMatrix)*objectNormal;
#else
 vWp = (modelMatrix*vec4(position,1.)).xyz; vWn = objectNormal;
#endif
 ${body}`); };
const VCOL = (f) => f.replace("#include <color_fragment>", "diffuseColor.rgb *= clamp(vColor, 0., 2.);");
const BUMP = (h, k) => `#include <normal_fragment_maps>\n { vec3 px = dFdx(vWp), py = dFdy(vWp), sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), R1 = cross(sy, normal), R2 = cross(normal, sx); float dt = dot(sx, R1)*faceDirection, kk = ${k}/(1.+length(vViewPosition)*.05), h0 = ${h}(vWp), dx = ${h}(vWp+px)-h0, dy = ${h}(vWp+py)-h0; normal = normalize(abs(dt)*normal - sign(dt)*(dx*kk*R1 + dy*kk*R2) + normal*1e-9); }`;
const uni = (s, l) => { for (const k of l) s.uniforms[k] = U[k]; };
/* apnenec: tekstura iz treh smeri, vodoravni skladi, razpoke, temne sledi vode, mah na zgornjih ploskvah; drip = kapniki */
function mkRock(drip) {
  const m = new THREE.MeshStandardMaterial({ map: T.rock, vertexColors: true, roughness: drip ? 0.42 : 0.94 });
  m.customProgramCacheKey = () => "narskala" + drip;
  m.onBeforeCompile = (s) => {
    uni(s, ["moss", "str", "wet"]); WPOS(s); s.fragmentShader = s.fragmentShader.replace("#include <map_pars_fragment>", `#include <map_pars_fragment>\nuniform vec4 moss; uniform float str, wet; varying vec3 vWp, vWn; vec2 rkU(vec3 p){ vec3 a = abs(vWn); return a.y > max(a.x,a.z) ? p.xz : a.x > a.z ? p.zy : p.xy; }
     float bandH(vec3 p){ float w = texture2D(map, p.xz*.021).g*1.7+texture2D(map, rkU(p)*.11).g*.5; float b = fract(p.y*.62+w); return smoothstep(0.,.13,b)*smoothstep(1.,.93,b); }
     float rkH(vec3 p){ vec2 u = rkU(p); return texture2D(map, u*.19).g*1.5+texture2D(map, u*.83).g*.38+smoothstep(.0,.09,abs(texture2D(map, u*.071).g-.70))*.35 + str*bandH(p)*.9*(1.-abs(vWn.y)); }\n#define TR(k) (texture2D(map, vWp.zy*k).rgb*bw.x+texture2D(map, vWp.xz*k).rgb*bw.y+texture2D(map, vWp.xy*k).rgb*bw.z)\n`).replace("#include <map_fragment>", `
      vec3 wn = normalize(vWn), bw = pow(abs(wn), vec3(5.)); bw /= bw.x+bw.y+bw.z;
      vec3 r1 = TR(.19), r2 = TR(.83), r3 = TR(.037), r4 = TR(.09).yzx; float l1 = dot(r1, vec3(.34)), l2 = dot(r2, vec3(.34)), l3 = dot(r3, vec3(.34)), l4 = dot(r4, vec3(.34));
      vec3 q = vec3((.2+l1*.72)*(.4+l2*.86)*(.55+l3*.75))*1.5;
      float ck = smoothstep(.0,.05,abs(texture2D(map, rkU(vWp)*.071).g-.70)); q *= mix(.72,1.,ck);
      q *= mix(vec3(1.06,.98,.9), vec3(.95,1.,1.04), smoothstep(.55,.8,l3));
      q *= 1.-str*.42*(1.-bandH(vWp))*(1.-wn.y*wn.y);
      float st = smoothstep(.62,.8, texture2D(map, vec2((vWp.x+vWp.z)*.16, vWp.y*.012)).r); q *= 1.-st*${drip ? ".12" : ".34"}*(1.-abs(wn.y));
      ${drip ? "" : "float mo = moss.w*smoothstep(.05,.62, wn.y+(l1-.62)*1.7+(l3-.62)*1.6); q = mix(q, moss.rgb*(.35+l2*1.05)/max(vColor,vec3(.08)), clamp(mo,0.,1.)*step(.001,moss.w));"}
      diffuseColor.rgb *= q*(1.-wet*.32);`).replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .3, wet*.8);").replace("#include <normal_fragment_maps>", BUMP("rkH", drip ? ".04" : ".085")); s.fragmentShader = VCOL(s.fragmentShader);
  }; return m;
}
export const rockM = mkRock(false), dripM = mkRock(true);
/* tla: trava, prst, listje, blato in skala (aK = trava, skala, vlaga, listje) */
export const landM = new THREE.MeshStandardMaterial({ map: T.ground, vertexColors: true, roughness: 0.96 });
landM.customProgramCacheKey = () => "nartla";
landM.onBeforeCompile = (s) => {
  s.uniforms.turf = { value: T.turf }; s.uniforms.rk = { value: T.rock }; s.uniforms.lit = { value: litT }; uni(s, ["str", "wet"]); WPOS(s, "attribute vec4 aK; varying vec4 vK;", "vK = aK;");
  s.fragmentShader = s.fragmentShader.replace("#include <map_pars_fragment>", `#include <map_pars_fragment>\nvarying vec3 vWp, vWn; varying vec4 vK; uniform sampler2D turf, rk, lit; uniform float str, wet;
    float bandH(vec3 p){ float b = fract(p.y*.62+texture2D(rk, p.xz*.021).g*1.7+texture2D(rk, (p.xz+p.y)*.11).g*.5); return smoothstep(0.,.13,b)*smoothstep(1.,.93,b); }
    float gdH(vec3 p){ vec2 g = p.xz/6.; float d = mix(texture2D(map, g).g*.75, texture2D(turf, g*3.1).g*.17, clamp(vK.x,0.,1.)); if(vK.w > .02) d = mix(d, texture2D(lit, p.xz*.37).g*1.1, clamp(vK.w,0.,1.)); if(vK.y > .01){ vec3 a = abs(vWn); vec2 u = a.y > max(a.x,a.z) ? p.xz : a.x > a.z ? p.zy : p.xy; d = mix(d, texture2D(rk, u*.19).g*1.3+str*bandH(p)*(1.-a.y), clamp(vK.y,0.,1.)); } return d; }\n`).replace("#include <map_fragment>", `
    vec2 g = vWp.xz/6.; vec3 a = texture2D(map, g).rgb, b = texture2D(map, g.yx*.19+.37).rgb, c = texture2D(map, g*4.3).rgb, e = texture2D(map, g*.031).rgb; b = mix(vec3(.77), b, .5); float big = texture2D(map, g*.013+.4).g*.6+e.g*.4;
    vec3 q = clamp((a*.5+b*.5)*(.42+c)*(.38+e*1.1)*1.12, 0., 1.6); { float pt = smoothstep(.45,.62, texture2D(map, g*.13+.2).g*.55+b.g*.45); q *= mix(vec3(.80,.78,.78), vec3(1.10,1.07,1.02), pt); }
    float t1 = texture2D(turf, g*3.1).g, t2 = texture2D(turf, g.yx*1.27+.21).g, tt = mix(t1,t2,.45);
    vec3 gq = vec3(.5+.9*tt)*(.55+b*.72)*mix(vec3(1.16,1.02,.8), vec3(.86,.98,.92), smoothstep(.36,.62,big));
    float gk = clamp(vK.x*1.25-(.5-tt)*.6*(1.-vK.x)*2., 0., 1.); q = mix(q, gq, gk);
    if(vK.w > .01){ vec3 l1 = texture2D(lit, vWp.xz*.37).rgb, l2 = texture2D(lit, vWp.zx*.23+.31).rgb; float n1 = texture2D(map, g*.43).g; vec3 lf = mix(l1, l2, smoothstep(.6,.72,n1))*mix(.5,1.05,smoothstep(.4,.75,e.g*.5+b.g*.5)); lf = mix(vec3(dot(lf, vec3(.3,.59,.11))), lf, .78); float dfar = smoothstep(25.,90.,length(vViewPosition)); lf = mix(lf, vec3(.225,.135,.066), dfar*.6); float w = smoothstep(.25,.7, vK.w+(n1-.7)*.9-gk*.3); q = mix(q, lf/max(vColor, vec3(.04)), w); }
    if(vK.y > .01){ vec3 wn = normalize(vWn), bw = pow(abs(wn), vec3(5.)); bw /= bw.x+bw.y+bw.z; vec3 r1 = texture2D(rk, vWp.zy*.19).rgb*bw.x+texture2D(rk, vWp.xz*.19).rgb*bw.y+texture2D(rk, vWp.xy*.19).rgb*bw.z, r2 = texture2D(rk, vWp.zy*.83).rgb*bw.x+texture2D(rk, vWp.xz*.83).rgb*bw.y+texture2D(rk, vWp.xy*.83).rgb*bw.z, r3 = texture2D(rk, vWp.zy*.037).rgb*bw.x+texture2D(rk, vWp.xz*.037).rgb*bw.y+texture2D(rk, vWp.xy*.037).rgb*bw.z; float rr = smoothstep(.25,.75, vK.y+(r1.g-.7)*.8); vec3 rq = (r1*.62+.25)*(.45+r2*.8)*(.5+r3*.75); rq *= 1.-str*.45*(1.-bandH(vWp))*(1.-wn.y*wn.y); rq *= 1.-smoothstep(.62,.8, texture2D(rk, vec2((vWp.x+vWp.z)*.16, vWp.y*.012)).r)*.35*(1.-abs(wn.y)); q = mix(q, rq, rr); }
    q *= mix(vec3(1.), vec3(.52,.47,.43), vK.z); q *= 1.-wet*.3;
    diffuseColor.rgb *= q;`).replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .38, max(vK.z*.8, wet*.7));").replace("#include <normal_fragment_maps>", BUMP("gdH", ".08")); s.fragmentShader = VCOL(s.fragmentShader);
};
/* daljna pokrajina: gozdnata pobočja, skale in sneg (vse v barvi oglišč), drobne podrobnosti iz teksture */
export const farM = new THREE.MeshStandardMaterial({ map: T.rock, vertexColors: true, roughness: 1 });
farM.customProgramCacheKey = () => "nardalj";
farM.onBeforeCompile = (s) => { s.uniforms.gt = { value: T.ground }; WPOS(s, "attribute vec2 aF; varying vec2 vF;", "vF = aF;"); s.fragmentShader = s.fragmentShader.replace("#include <map_pars_fragment>", `#include <map_pars_fragment>\nvarying vec3 vWp, vWn; varying vec2 vF; uniform sampler2D gt; float frH(vec3 p){ vec3 a = abs(vWn); vec2 u = a.x > a.z ? p.zy : p.xy; float k = texture2D(map, u*vec2(.011,.007)).g*9.+texture2D(map, u*.04).g*3.; float f = texture2D(gt, p.xz*.05).g*3.+texture2D(gt, p.xz*.013).g*5.; return mix(k, f, clamp(vF.x,0.,1.)); }`).replace("#include <map_fragment>", `
   vec3 wn = normalize(vWn), bw = pow(abs(wn), vec3(3.)); bw /= bw.x+bw.y+bw.z;
   vec3 r1 = texture2D(map, vWp.zy*.011).rgb*bw.x+texture2D(map, vWp.xz*.011).rgb*bw.y+texture2D(map, vWp.xy*.011).rgb*bw.z, r2 = texture2D(map, vWp.zy*.045).rgb*bw.x+texture2D(map, vWp.xz*.045).rgb*bw.y+texture2D(map, vWp.xy*.045).rgb*bw.z;
   vec3 rq = (.3+r1*.75)*(.45+r2*.72); float w = texture2D(map, vWp.xz*.004).g*1.5, bd = fract(vWp.y*.045+w); rq *= 1.-.3*(1.-smoothstep(0.,.16,bd)*smoothstep(1.,.9,bd))*(1.-wn.y);
   float f1 = texture2D(gt, vWp.xz*.05).g, f2 = texture2D(gt, vWp.xz*.013+.3).g; vec3 fq = vec3((.3+f1*.75)*(.4+f2*.8));
   vec3 q = mix(rq*1.35, fq*1.25, clamp(vF.x,0.,1.)); q = mix(q, vec3(1.), clamp(vF.y,0.,1.)*.8); diffuseColor.rgb *= q;`).replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n { vec3 px = dFdx(vWp), py = dFdy(vWp), sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), R1 = cross(sy, normal), R2 = cross(normal, sx); float dt = dot(sx, R1)*faceDirection, kk = .42, h0 = frH(vWp), dx = frH(vWp+px)-h0, dy = frH(vWp+py)-h0; normal = normalize(abs(dt)*normal - sign(dt)*(dx*kk*R1 + dy*kk*R2) + normal*1e-9); }`); s.fragmentShader = VCOL(s.fragmentShader); };

/* ---------- trava: višina, gostota in barva iz tekstur tal ----------
   n = kratka pri igralcu, f = redka v daljavi, t = visoka (ločje, visoke trate) */
const bladeM = {};
function grassMat(kind) {
  if (bladeM[kind]) return bladeM[kind];
  const m = bladeM[kind] = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide });
  m.customProgramCacheKey = () => "nartrava" + kind;
  const rank = { n: "q = hh.g*mix(1.,.2,smoothstep(5.,27.,ds))*dn; sc = clamp((q-aI.w)*7.,0.,1.)*smoothstep(37.,29.,ds);", f: "q = hh.g*mix(1.,.45,smoothstep(40.,120.,ds))*dn; sc = clamp((q-aI.w)*7.,0.,1.)*smoothstep(27.,36.,ds)*smoothstep(128.,96.,ds);", t: "q = mix(1.,.16,smoothstep(12.,75.,ds))*mix(1.,dn,.5); sc = clamp((q-aI.w)*7.,0.,1.);" }[kind];
  m.onBeforeCompile = (s) => {
    uni(s, ["hT", "cT", "gS", "gN", "f1", "f2", "sunH", "dn", "tip"]); s.uniforms.wt = wind;
    s.vertexShader = `attribute vec4 aI; ${kind === "t" ? "attribute vec3 aT;" : ""} uniform sampler2D hT, cT; uniform float gS, gN, dn, wt; uniform vec4 f1, f2; uniform vec3 sunH, tip; vec3 gP;
      float segD(vec2 p, vec2 a, vec2 b){ vec2 d = b-a; float t = clamp(dot(p-a,d)/max(dot(d,d),.01), 0., .9); return length(p-a-d*t); }\n` + s.vertexShader.replace("#include <color_vertex>", `#include <color_vertex>
      { vec2 w0 = modelMatrix[3].xz + aI.xy; vec4 hh = textureLod(hT, ((w0/gS+.5)*(gN-1.)+.5)/gN, 0.); vec3 cc = textureLod(cT, ((w0/gS+.5)*(gN-1.)+.5)/gN, 0.).rgb;
        float ds = distance(w0, cameraPosition.xz), q, sc, r1 = fract(aI.z*7.13), r2 = fract(aI.z*3.77), tt = color.r; ${rank}
        float an = sin(w0.x*.11+sin(w0.y*.07)*2.)*sin(w0.y*.13+1.7), sz = ${kind === "t" ? "aT.x" : "(.62+r1*.75)*hh.b"}*sc, wd = 1.+ds*${kind === "f" ? ".02" : kind === "t" ? ".03" : ".045"};
        float ca = cos(aI.z), sa = sin(aI.z); vec3 p = position; p.xz = mat2(ca,sa,-sa,ca)*p.xz; vec2 ax = mat2(ca,sa,-sa,ca)*color.gb; p.xz += ax*wd; p.xz *= max(sz,.001) > .002 ? mix(1., sz, .5) : 0.; p.y *= sz;
        ${kind === "f" ? "" : `float sd = f1.w > 0. ? segD(w0, cameraPosition.xz, f1.xz) : 9.; p.y *= mix(${kind === "t" ? ".22" : ".55"}, 1., smoothstep(.35, ${kind === "t" ? "1.35" : "1.1"}, sd)); ds = max(ds, .01); ${kind === "t" ? "if(f1.w > 0.) p.y *= mix(.3, 1., smoothstep(.7, 2.1, ds));" : ""}`}
        float gu = sin(wt*.8+w0.x*.09+w0.y*.06)*.5+.6, wv = (sin(wt*1.8+w0.x*.35+w0.y*.22+r2)*.5+sin(wt*3.1+w0.x*.9+r1*3.)*.22)*gu, bk = tt*tt*p.y; p.x += wv*bk*.42+bk*.10; p.z += wv*bk*.26;
        ${kind === "f" ? "" : "vec2 e = w0-f1.xz; float l = length(e); if(f1.w > 0. && l < 1.05){ float k = 1.-l/1.05; p.xz += e/max(l,.05)*k*tt*.45; p.y *= 1.-k*.45; } e = w0-f2.xz; l = length(e); if(f2.w > 0. && l < 1.05){ float k = 1.-l/1.05; p.xz += e/max(l,.05)*k*tt*.45; p.y *= 1.-k*.45; }"}
        gP = vec3(aI.x+p.x, hh.r-.04*step(.001,sc)-modelMatrix[3].y+p.y, aI.y+p.z);
        vec3 tc = ${kind === "t" ? "mix(cc*.34, mix(tip*.70, cc*1.1, .5), smoothstep(.0,.8,tt))*aT.yyy*mix(vec3(1.),vec3(.62,.96,.5),aT.z)" : "cc*mix(.5, 1.2, tt)"}; tc = mix(tc, tip*${kind === "t" ? ".95" : ".85"}, tt*tt*.3);
        vColor = tc*mix(vec3(.88,.97,.86), vec3(1.12,1.02,.84), clamp(an*.6+.3+(r2-.5)*.7,0.,1.))*(.8+r1*.4); }`)
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal = normalize(vec3(sunH.x, 1., sunH.z));").replace("#include <begin_vertex>", "vec3 transformed = gP;");
    s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace("gl_FrontFacing ? 1.0 : - 1.0", "1.0")).replace("#include <lights_fragment_end>", THRU(".22")); s.fragmentShader = VCOL(s.fragmentShader);
  };
  return m;
}
const tufts = {};
function tuft(kind) {
  if (tufts[kind]) return tufts[kind];
  const P = [], C = [], I = [], R = mulb(kind.charCodeAt(0));
  const blade = (ox, oz, a, h, w, bend, seg) => { const o = P.length / 3, dx = Math.cos(a) * w, dz = Math.sin(a) * w; for (let k = 0; k <= seg; k++) { const t = k / seg, q = 1 - t * t * 0.72, bx = ox - Math.sin(a) * bend * t * t, bz = oz + Math.cos(a) * bend * t * t, y = h * (t - t * t * 0.2 * Math.min(1.4, bend / h)); if (k === seg) { P.push(bx, y, bz); C.push(t, 0, 0); } else for (const e of [-1, 1]) { P.push(bx, y, bz); C.push(t, e * dx * q, e * dz * q); } } for (let k = 0; k < seg; k++) { const p = o + k * 2; if (k === seg - 1) I.push(p, p + 1, p + 2); else I.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); } };
  if (kind === "n") for (let k = 0; k < 8; k++) { const a = k * 2.4 + R() * 0.6, r = 0.03 + R() * 0.12; blade(Math.cos(a) * r, Math.sin(a) * r, a * 1.7, 0.12 + R() * 0.2, 0.005 + R() * 0.0036, 0.05 + R() * 0.1, 3); }
  else if (kind === "m") for (let k = 0; k < 6; k++) { const a = k * 2.4 + R() * 0.6, r = 0.03 + R() * 0.14; blade(Math.cos(a) * r, Math.sin(a) * r, a * 1.7, 0.14 + R() * 0.2, 0.0062 + R() * 0.004, 0.05 + R() * 0.1, 1); }
  else if (kind === "f") for (let k = 0; k < 5; k++) { const a = k * 2.4 + R(), r = 0.06 + R() * 0.34; blade(Math.cos(a) * r, Math.sin(a) * r, a * 1.7, 0.2 + R() * 0.17, 0.026 + R() * 0.014, 0.08 + R() * 0.1, 1); }
  else for (let k = 0; k < 12; k++) { const a = k * 2.4 + R() * 0.7, r = 0.03 + R() * 0.2; blade(Math.cos(a) * r, Math.sin(a) * r, a * 1.7, 0.6 + R() * 0.45, 0.0085 + R() * 0.004, 0.14 + R() * 0.3, 4); }
  const f = (a) => new THREE.Float32BufferAttribute(a, 3); return tufts[kind] = { position: f(P), color: f(C), normal: f(P.map((_, i) => (i % 3 === 1 ? 1 : 0))), index: I };
}
const tuftGeo = (kind, inst, count, rad) => { const t = tuft(kind), g = new THREE.InstancedBufferGeometry(); for (const k of ["position", "color", "normal"]) g.setAttribute(k, t[k]); g.setIndex(t.index); for (const k in inst) g.setAttribute(k, inst[k]); g.instanceCount = count; g.boundingSphere = new THREE.Sphere(V(0, 0, 0), rad); return g; };
const LAY = { n: [10, 37, LITE ? 420 : 1900, (d) => 1 - 0.8 * smooth(5, 27, d)], f: [32, 128, LITE ? 360 : 1250, (d) => 1 - 0.55 * smooth(40, 120, d)] }, LV = [1, 0.88, 0.74, 0.6, 0.45, 0.33, 0.22], layG = {};
function layer(kind) {
  if (layG[kind]) return layG[kind]; const [C, , N] = LAY[kind], R = mulb(kind === "n" ? 77 : 55);
  return layG[kind] = [0, 1, 2].map(() => { const a = new Float32Array(N * 4); for (let i = 0; i < N; i++) a.set([(R() - 0.5) * C, (R() - 0.5) * C, R() * TAU, i / N], i * 4); const at = new THREE.InstancedBufferAttribute(a, 4), mk = (k) => LV.map((l) => tuftGeo(k, { aI: at }, Math.ceil(N * l), C * 0.75 + 4)); return kind === "n" ? [mk("n"), mk("m")] : [mk("f"), mk("f")]; });
}

/* ---------- lubje: hrapavo (smreka, hrast), gladko (bukev), belo (breza); mah spodaj in na podrtih deblih ---------- */
const nrm = (t, k) => { if (LITE) return null; const s = 256, c = document.createElement("canvas"); c.width = c.height = s; const x = c.getContext("2d"); x.drawImage(t.image, 0, 0, s, s); const src = x.getImageData(0, 0, s, s).data, id = x.createImageData(s, s), h = (i, j) => src[(((j + s) % s) * s + (i + s) % s) * 4] / 255; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const a = (h(i + 1, j) - h(i - 1, j)) * k, b = (h(i, j + 1) - h(i, j - 1)) * k, l = 1 / Math.hypot(a, b, 1), o = (j * s + i) * 4; id.data[o] = 128 - a * l * 127; id.data[o + 1] = 128 + b * l * 127; id.data[o + 2] = 128 + l * 127; id.data[o + 3] = 255; } x.putImageData(id, 0, 0); return wrapT(new THREE.CanvasTexture(c)); };
const wrapDraw = (s, a, b, m, f) => { for (const dx of a < m ? [0, s] : a > s - m ? [0, -s] : [0]) for (const dy of b < m ? [0, s] : b > s - m ? [0, -s] : [0]) f(a + dx, b + dy); };
const barkT = tex(256, (x, s) => { const R = mulb(12); x.fillStyle = "#a39d94"; x.fillRect(0, 0, s, s); for (let i = 0; i < 520; i++) { const v = 95 + R() * 140 | 0, w = 2 + R() * 6, h = 12 + R() * 46, r = (R() - 0.5) * 0.3; x.globalAlpha = 0.18 + R() * 0.4; x.fillStyle = `rgb(${v},${v * 0.96 | 0},${v * 0.9 | 0})`; wrapDraw(s, R() * s, R() * s, 60, (a, b) => { x.beginPath(); x.ellipse(a, b, w / 2, h / 2, r, 0, TAU); x.fill(); }); }
  x.lineCap = "round"; for (let i = 0; i < 80; i++) { let a = 0, b = 0; const p = [[0, 0]]; for (let k = 0; k < 5; k++) { a += (R() - 0.5) * 9; b += 5 + R() * 9; p.push([a, b]); } x.globalAlpha = 0.3 + R() * 0.45; x.strokeStyle = "#3a3028"; x.lineWidth = 0.8 + R() * 2; wrapDraw(s, R() * s, R() * s, 80, (u, v) => { x.beginPath(); p.forEach(([c, d], k) => x[k ? "lineTo" : "moveTo"](u + c, v + d)); x.stroke(); }); } x.globalAlpha = 1; });
const smoothT = tex(256, (x, s) => { const R = mulb(31); x.fillStyle = "#bdbbb2"; x.fillRect(0, 0, s, s); for (let i = 0; i < 90; i++) { const r = 8 + R() * 30, v = R() < 0.5 ? "255,255,250" : "110,118,100"; wrapDraw(s, R() * s, R() * s, 45, (a, b) => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(${v},.3)`); g.addColorStop(1, `rgba(${v},0)`); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); }); } for (let i = 0; i < 130; i++) { x.strokeStyle = `rgba(60,60,54,${0.1 + R() * 0.3})`; x.lineWidth = 0.6 + R() * 1.2; const l = 4 + R() * 22; wrapDraw(s, R() * s, R() * s, 40, (a, b) => { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + l / 2, b + 2, a + l, b); x.stroke(); }); } });
const birchT = tex(256, (x, s) => { const R = mulb(8); x.fillStyle = "#f1eee6"; x.fillRect(0, 0, s, s); for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(150,140,128,${0.08 + R() * 0.2})`; const l = 10 + R() * 40; wrapDraw(s, R() * s, R() * s, 60, (a, b) => x.fillRect(a, b, l, 1.4)); } for (let i = 0; i < 26; i++) { const l = 8 + R() * 26, h = 2 + R() * 7; x.fillStyle = "rgba(32,28,26,.88)"; wrapDraw(s, R() * s, R() * s, 40, (a, b) => { x.beginPath(); x.ellipse(a, b, l / 2, h / 2, 0, 0, TAU); x.fill(); }); } });
const mkBark = (t, k, key, rough = 0.95) => { const m = new THREE.MeshStandardMaterial({ map: t, normalMap: nrm(t, k), vertexColors: true, roughness: rough }); m.customProgramCacheKey = () => "narlub"; m.onBeforeCompile = (s) => { uni(s, ["moss", "wet"]); s.uniforms.mt = { value: T.rock }; s.uniforms.tf = { value: T.turf }; WPOS(s, "varying float vLy;", "vLy = position.y;\n#ifndef USE_INSTANCING\n vLy = 9.;\n#endif"); s.fragmentShader = "uniform vec4 moss; uniform float wet; uniform sampler2D mt, tf; varying vec3 vWp, vWn; varying float vLy;\n" + s.fragmentShader.replace("#include <color_fragment>", "diffuseColor.rgb *= clamp(vColor, 0., 2.); { vec3 n = normalize(vWn); vec2 mu = vec2(vWp.x+vWp.z, vWp.y); float k = texture2D(mt, mu*.17).g*.6+texture2D(mt, mu*.61+.3).g*.4, f = texture2D(tf, mu*1.7).g, up = smoothstep(.1,.65, n.y+(k-.72)*2.4), lo = smoothstep(.45,.75, k+.42-vLy*.62+n.x*.12)*.85; diffuseColor.rgb = mix(diffuseColor.rgb, moss.rgb*(.3+f*1.35), clamp(max(up, lo)*moss.w, 0., 1.)); diffuseColor.rgb *= 1.-wet*.3; }"); }; return m; };
export const barkM = mkBark(barkT, 3.4), beechM = mkBark(smoothT, 1.1), birchM = mkBark(birchT, 0.8);

/* ---------- listje ---------- */
const leafMat = (t, al = 0.38) => { const m = M.leaf.clone(); t.premultiplyAlpha = true; t.needsUpdate = true; m.map = t; m.onBeforeCompile = M.leaf.onBeforeCompile; m.alphaTest = al; return m; };
/* vejice z listi: shape(x, L) nariše list dolžine L vzdolž osi x */
const twigTex = (sd, n, L0, L1, W, shape, dens = 7) => tex(512, (x, s) => {
  const R = mulb(sd); x.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const a = R() * TAU, d = Math.sqrt(R()) * 165, px = s / 2 + Math.cos(a) * d, py = s / 2 + Math.sin(a) * d, q = a + (R() - 0.5) * 2, L = 46 + R() * 40, v0 = 135 + R() * 95;
    x.strokeStyle = "#7a6a4c"; x.lineWidth = 1.8; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(q) * L, py + Math.sin(q) * L); x.stroke();
    for (let k = 0; k <= dens; k++) { const e = k % 2 ? 1 : -1, t = (k + 0.4) / dens, an = q + (k === dens ? 0 : e * (0.95 - t * 0.35)), l = L0 + R() * (L1 - L0), v = clamp(v0 + (R() - 0.5) * 55, 90, 250) | 0; x.save(); x.translate(px + Math.cos(q) * L * t, py + Math.sin(q) * L * t); x.rotate(an); x.fillStyle = `rgb(${v * 0.93 | 0},${v},${v * 0.66 | 0})`; shape(x, l, W); x.fill(); x.strokeStyle = `rgba(245,255,190,.34)`; x.lineWidth = 1; x.beginPath(); x.moveTo(0, 0); x.lineTo(l * 0.92, 0); x.stroke(); x.strokeStyle = "rgba(30,50,14,.22)"; x.lineWidth = 0.7; for (let j = 1; j < 5; j++) for (const f of [-1, 1]) { x.beginPath(); x.moveTo(l * j * 0.17, 0); x.lineTo(l * j * 0.17 + l * 0.16, f * l * W * 0.36); x.stroke(); } x.restore(); }
  }
});
const oval = (x, l, w) => { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(l * 0.2, -l * w, l * 0.72, -l * w * 0.9, l, 0); x.bezierCurveTo(l * 0.72, l * w * 0.9, l * 0.2, l * w, 0, 0); };
const lobe = (x, l, w) => { x.beginPath(); x.moveTo(0, 0); for (const e of [-1, 1]) { const p = e < 0 ? [0.12, 0.3, 0.38, 0.55, 0.62, 0.8, 0.88, 1] : [0.88, 0.8, 0.62, 0.55, 0.38, 0.3, 0.12, 0], y = e < 0 ? [0.3, 0.75, 0.42, 1, 0.58, 0.95, 0.5, 0] : [0.5, 0.95, 0.58, 1, 0.42, 0.75, 0.3, 0]; p.forEach((t, i) => { const pt = i ? p[i - 1] : e < 0 ? 0 : 1, py = i ? y[i - 1] : 0; x.quadraticCurveTo(l * (pt + t) / 2 + (y[i] > py ? -0.05 : 0.05) * l * -e, e * l * w * Math.max(y[i], py) * 1.02, l * t, e * l * w * y[i]); }); } };
export const beechL = leafMat(twigTex(21, 62, 26, 38, 0.42, oval)), oakL = leafMat(twigTex(33, 50, 34, 48, 0.36, lobe)), smallL = leafMat(twigTex(44, 92, 15, 23, 0.5, oval, 8)), birchL = leafMat(twigTex(57, 72, 17, 25, 0.52, oval, 7), 0.36);
/* praprot: list, sestavljen iz lističev */
const fernT = tex(512, (x, s) => { const R = mulb(6); x.lineCap = "round"; const n = 30; for (let i = 0; i < n; i++) { const t = i / n, y = s - 26 - t * (s - 44), L = 205 * Math.pow(Math.sin(Math.min(1, t * 1.25 + 0.2) * 1.57), 0.8) * Math.pow(1 - t, 0.72) + 6; for (const d of [-1, 1]) { const m = Math.max(4, L / 9 | 0), a = -0.32 - t * 0.35; for (let k = 0; k < m; k++) { const u = (k + 0.6) / m, bx = s / 2 + d * Math.cos(a) * L * u, by = y + Math.sin(a) * L * u, l = (1 - u * 0.78) * 13 + 2; for (const e of [-1, 1]) { const v = 150 + R() * 90 | 0; x.fillStyle = `rgb(${v * 0.9 | 0},${v},${v * 0.6 | 0})`; x.beginPath(); x.ellipse(bx + d * l * 0.25, by + e * l * 0.45, l * 0.34, l * 0.62, d * e * -0.35, 0, TAU); x.fill(); } } x.strokeStyle = "#a9b06a"; x.lineWidth = 1.6; x.beginPath(); x.moveTo(s / 2, y); x.lineTo(s / 2 + d * Math.cos(a) * L, y + Math.sin(a) * L); x.stroke(); } } x.strokeStyle = "#a59a5c"; x.lineWidth = 5; x.beginPath(); x.moveTo(s / 2, s); x.lineTo(s / 2, 24); x.stroke(); });
/* smreka: glavna vejica s poševnimi stranskimi, med njimi je zrak; vsaka je gosto porasla s kratkimi iglicami */
const spruceT = tex(512, (x, s) => { const R = mulb(17); x.lineCap = "round"; const tw = (x0, y0, a, L, w0) => { const n = L / 2.1 | 0; let px = x0, py = y0, q = a; for (let i = 0; i < n; i++) { const t = i / n, l = w0 * (1 - t * 0.55) * (0.75 + R() * 0.5); for (const d of [-1, 1]) { const v = 95 + t * 70 + R() * 85 | 0, b = q + d * (0.75 + R() * 0.45); x.strokeStyle = `rgb(${v * 0.84 | 0},${v},${v * 0.62 | 0})`; x.lineWidth = 1.5; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(b) * l, py + Math.sin(b) * l); x.stroke(); } px += Math.cos(q) * 2.1; py += Math.sin(q) * 2.1; q += (R() - 0.5) * 0.05; } x.strokeStyle = "rgba(120,92,60,.8)"; x.lineWidth = 2; x.beginPath(); x.moveTo(x0, y0); x.lineTo(px, py); x.stroke(); return [px, py]; };
  tw(s / 2, s - 4, -Math.PI / 2, s - 26, 15); for (let i = 0; i < 13; i++) for (const d of [-1, 1]) { const y = s - 22 - i * 35 - (d > 0 ? 15 : 0), t = i / 13, L = 232 * Math.pow(1 - t, 0.75) * (0.82 + R() * 0.2) + 14, a = -Math.PI / 2 + d * (1.12 - t * 0.35 + (R() - 0.5) * 0.12); tw(s / 2, y, a, L, 14); for (let k = 0; k < L / 52 - 1; k++) { const u = 0.3 + k * 52 / L; tw(s / 2 + Math.cos(a) * L * u, y + Math.sin(a) * L * u, a + (k % 2 ? 0.75 : -0.75), L * (1 - u) * 0.55 + 10, 12); } } });
export const fernL = leafMat(fernT, 0.34), needL = leafMat(spruceT, 0.3);
/* macesen: tanke vejice s šopki svetlih iglic */
const larchT = tex(512, (x, s) => { const R = mulb(9); x.lineCap = "round"; const tw = (ax, ay, a, L, n) => { x.strokeStyle = "#8a7350"; x.lineWidth = 3; x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax + Math.cos(a) * L, ay + Math.sin(a) * L); x.stroke(); for (let i = 0; i < n; i++) { const t = (i + 0.4) / n * L, cx = ax + Math.cos(a) * t, cy = ay + Math.sin(a) * t, l = 17 * (1 - i / n * 0.35); for (let k = 0; k < 15; k++) { const q = k / 15 * TAU + R(), v = 160 + R() * 90 | 0; x.strokeStyle = `rgb(${v * 0.9 | 0},${v},${v * 0.6 | 0})`; x.lineWidth = 1.7; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(q) * l * (0.7 + R() * 0.4), cy + Math.sin(q) * l * (0.7 + R() * 0.4)); x.stroke(); } } }; tw(s / 2, s - 4, -Math.PI / 2, s - 34, 24); for (let i = 0; i < 8; i++) for (const d of [-1, 1]) tw(s / 2, s - 40 - i * 52, -Math.PI / 2 + d * (1.05 - i * 0.03), 212 * (1 - i / 9.5), 11); });
/* bor (ruševje): poganjek z dolgimi iglicami */
const pineT = tex(512, (x, s) => { const R = mulb(14); x.lineCap = "round"; const sh = (ax, ay, a, L) => { x.strokeStyle = "#9a7c50"; x.lineWidth = 6; x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax + Math.cos(a) * L, ay + Math.sin(a) * L); x.stroke(); for (let i = 0; i < 95; i++) { const t = i / 95, d = i % 2 ? 1 : -1, q = a + d * (0.95 - t * 0.6) * (0.6 + R() * 0.6), l = 62 * (1 - t * 0.25), v = 120 + R() * 130 | 0, cx = ax + Math.cos(a) * L * t, cy = ay + Math.sin(a) * L * t; x.strokeStyle = `rgb(${v * 0.8 | 0},${v},${v * 0.62 | 0})`; x.lineWidth = 2.6; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(q) * l, cy + Math.sin(q) * l); x.stroke(); } }; sh(s / 2, s - 6, -1.57, s * 0.76); sh(s / 2, s * 0.72, -0.85, s * 0.42); sh(s / 2, s * 0.72, -2.29, s * 0.42); });
export const larchL = leafMat(larchT, 0.32), pineL = leafMat(pineT, 0.32);
export const petM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
export const glossM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38 });

/* ===========================================================
   RASTLINE
   =========================================================== */
export const ID = new THREE.Matrix4();
/* veja: gladka cev skozi točke */
export function limb(b, mat, pts, rad, col, seg = 8, k = 3, ribs) {
  const cv = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), n = (pts.length - 1) * k, P = [], N = [], UV = [], I = [], L = cv.getLength(); let u = V(1, 0, 0); if (Math.abs(cv.getTangent(0).x) > 0.9) u.set(0, 0, 1);
  for (let i = 0; i <= n; i++) {
    const t = i / n, c = cv.getPoint(t), d = cv.getTangent(t), q = t * (rad.length - 1), a = Math.min(rad.length - 2, q | 0), r = lerp(rad[a], rad[a + 1], q - a); u.addScaledVector(d, -u.dot(d)).normalize(); const w = d.clone().cross(u);
    for (let j = 0; j <= seg; j++) { const an = j / seg * TAU, rr = r * (ribs ? ribs(an, t) : 1), x = Math.cos(an), y = Math.sin(an), nx = u.x * x + w.x * y, ny = u.y * x + w.y * y, nz = u.z * x + w.z * y; P.push(c.x + nx * rr, c.y + ny * rr, c.z + nz * rr); N.push(nx, ny, nz); UV.push(j / seg * Math.max(1, Math.round(rad[0] * 3)), t * L * 0.4); }
    if (i) for (let j = 0; j < seg; j++) { const o = (i - 1) * (seg + 1) + j, e = o + seg + 1; I.push(o, o + 1, e, o + 1, e + 1, e); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I);
  if (ribs) g.computeVertexNormals(); if (b) b.geo(mat, g, ID, col); return g;
}
const _nm = V(0, 0, 0), _c = new THREE.Color(), _d = new THREE.Object3D(), _v = V(0, 0, 0);
const setN = (b, mat, cnt, nx, ny, nz) => { const q = b._g(mat).n; _nm.set(nx, ny, nz).normalize(); for (let i = q.length - cnt * 3; i < q.length; i += 3) { q[i] = _nm.x; q[i + 1] = _nm.y; q[i + 2] = _nm.z; } };
export const card = (b, mat, x, y, z, w, h, rx, ry, rz, c, nx, ny, nz) => { b.geo(mat, new THREE.PlaneGeometry(w, h), TM(x, y, z, rx, ry, rz), c); setN(b, mat, 4, nx, ny, nz); };
/* ploska plast listja: tako rastejo bukove veje */
export function pad(b, R, mat, x, y, z, r, th, n, c, sz, cx = 0, cz = 0) {
  const ox = x - cx, oz = z - cz, ol = Math.hypot(ox, oz) || 1;
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + r * 7, d = Math.sqrt((i + 0.5) / n) * r, e = d / r, dx = Math.cos(a), dz = Math.sin(a), up = th * (1 - e * e) * 0.9 + (R() - 0.5) * th * 0.7, s = sz * (0.8 + R() * 0.45);
    _c.set(c).multiplyScalar(0.7 + (1 - e * 0.35) * 0.3 + R() * 0.3); const nx = dx * e * 0.7 + ox / ol * 0.45, nz = dz * e * 0.7 + oz / ol * 0.45;
    if (i % 3 === 2) card(b, mat, x + dx * d, y + up * 0.4 - th * 0.2, z + dz * d, s, s * 0.8, (R() - 0.5) * 0.9 - 0.3, Math.atan2(dx, dz) + (R() - 0.5), R() * TAU, _c, nx * 1.3, 0.6, nz * 1.3);
    else card(b, mat, x + dx * d, y + up, z + dz * d, s, s, -Math.PI / 2 + (R() - 0.5) * 0.9, a, R() * TAU, _c, nx, 1, nz);
  }
}
/* krogla listja (grmi, hrast) */
export function ball(b, R, mat, x, y, z, r, n, c, sz, low = 1.35) { for (let i = 0; i < n; i++) { const u = 1 - (i + 0.5) / n * low, a = i * 2.39996 + r * 9, q = Math.sqrt(1 - Math.min(1, u * u)), dx = q * Math.cos(a), dz = q * Math.sin(a), k = r * (0.6 + R() * 0.5); _c.set(c).multiplyScalar(0.64 + u * 0.34 + R() * 0.3); const s = sz * (0.8 + R() * 0.4); card(b, mat, x + dx * k, y + u * k * 0.85, z + dz * k, s, s, (R() - 0.5) * 1.5 - u, Math.atan2(dx, dz) + R() - 0.5, R() * TAU, _c, dx, u + 0.45, dz); } }
/* upognjena vejica iglavca / list praproti: iz izhodišča v smeri a */
function bough(b, mat, x, y, z, a, L, W, up, droop, seg, c, ny = 1.1) {
  const g = new THREE.PlaneGeometry(W, L, 1, seg), P = g.attributes.position; g.translate(0, L / 2, 0); const cu = Math.cos(up), su = Math.sin(up);
  for (let k = 0; k < P.count; k++) { const t = P.getY(k) / L, w = P.getX(k), d = t * L; P.setXYZ(k, w, su * d - droop * L * t * t - Math.abs(w) * 0.16, -d * cu * (1 - droop * t * 0.25)); }
  b.geo(mat, g, TM(x, y, z, 0, a, 0), c); setN(b, mat, P.count, -Math.sin(a) * 0.9, ny, -Math.cos(a) * 0.9);
}
/* smrekova veja: položna ploskev in pod njo viseče vejice */
const _k = new THREE.Color();
function spruceBough(b, y, a, L, up, droop, hang, seg, c, q) {
  const cu = Math.cos(up), su = Math.sin(up), at = (d) => [su * d + droop * d * d / L, -d * cu], sx = Math.sin(a), cx = Math.cos(a);
  { const g = new THREE.PlaneGeometry(L * (q ? 0.95 : 0.74), L, 1, seg), P = g.attributes.position; g.translate(0, L / 2, 0); for (let k = 0; k < P.count; k++) { const d = P.getY(k), w = P.getX(k), [Y, Z] = at(d); P.setXYZ(k, w, Y - Math.abs(w) * 0.42, Z); } b.geo(needL, g, TM(0, y, 0, 0, a, 0), c); setN(b, needL, P.count, -sx, 0.95, -cx); }
  { const g = new THREE.PlaneGeometry(1, L, 1, seg), P = g.attributes.position, U1 = g.attributes.uv; g.translate(0, L / 2, 0); for (let k = 0; k < P.count; k++) { const d = P.getY(k), e = P.getX(k) > 0 ? 1 : 0, [Y, Z] = at(d); P.setXYZ(k, 0, Y - e * hang * (1 - d / L * 0.45) + 0.02, Z + e * 0.05 * L); U1.setX(k, 0.5 + e * 0.5); } _k.set(c).multiplyScalar(0.82); b.geo(needL, g, TM(0, y, 0, 0, a, 0), _k); setN(b, needL, P.count, -sx, 0.55, -cx); }
}
const flowerHead = (b, x, h, z, c, mid, n, s, tilt, w = 0.62) => { for (let k = 0; k < n; k++) { const p = new THREE.CircleGeometry(s, 5); p.scale(w, 1, 1); p.translate(0, s * 0.95, 0); b.geo(petM, p, TM(x, h, z, -Math.PI / 2 + tilt, k / n * TAU, 0), c); } if (mid) b.sph(petM, x, h + 0.004, z, s * 0.42, mid, 0.6, 1, 6); };
/* šop cvetlic: kind = oblika */
function flowers(b, R, o) {
  for (let i = 0; i < (o.n || 8); i++) { const a = i * 2.4 + R(), d = Math.sqrt(i / 9) * (o.r || 0.5), x = Math.cos(a) * d, z = Math.sin(a) * d, h = o.h * (0.7 + R() * 0.6); limb(b, petM, [[x, 0, z], [x + 0.01, h * 0.5, z], [x, h, z]], [0.0045, 0.0035], o.st || "#6f8a3e", 3, 1);
    if (o.leaf) for (let k = 0; k < 3; k++) { const p = new THREE.CircleGeometry(o.leaf, 6); p.scale(0.55, 1, 1); p.translate(0, o.leaf, 0); b.geo(petM, p, TM(x, 0.015 + k * 0.004, z, -1.2, k * 2.1 + a, 0), o.lc || "#4f7434"); }
    const c = o.c[i % o.c.length]; if (o.f === "bell") for (let k = 0; k < 3; k++) { const q = k * 2.1 + a, g = new THREE.CylinderGeometry(0.005, 0.017, 0.028, 6, 1, true); b.geo(petM, g, TM(x + Math.cos(q) * 0.025, h - k * 0.045, z + Math.sin(q) * 0.025, 0.4 * Math.sin(q), 0, -0.4 * Math.cos(q)), c); }
    else if (o.f === "cup") { flowerHead(b, x, h, z, c, null, 5, 0.03, 1.05, 0.7); b.sph(petM, x, h + 0.012, z, 0.011, o.m, 1, 1, 5); }
    else if (o.f === "cyc") for (let k = 0; k < 5; k++) { const p = new THREE.CircleGeometry(0.021, 5); p.scale(0.6, 1.25, 1); p.translate(0, 0.026, 0); b.geo(petM, p, TM(x, h, z, -0.35, k / 5 * TAU, 0), c); }
    else flowerHead(b, x, h, z, c, o.m, o.p || 6, o.s || 0.03, 0.3 + (R() - 0.5) * 0.3, o.w); }
}
const lathe = (pts, seg = 14) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
function shroom(b, x, z, s, red, R) {
  const st = lathe([[0, 0], [0.05, 0], [0.056, 0.02], [0.034, 0.07], [0.03, 0.15], [0.028, 0.17]], 10), m = TM(x, -0.01, z, (R() - 0.5) * 0.2, R() * 6, (R() - 0.5) * 0.2, s); if (!red) st.scale(1.35, 0.85, 1.35); b.geo(M.matte, st, m, red ? "#f4efe2" : "#e3d2ae");
  const y0 = red ? 0.15 : 0.125, cp = red ? [[0.03, y0], [0.11, y0 - 0.005], [0.122, y0 + 0.012], [0.105, y0 + 0.05], [0.06, y0 + 0.077], [0.0001, y0 + 0.086]] : [[0.03, y0], [0.09, y0 - 0.004], [0.112, y0 + 0.016], [0.1, y0 + 0.055], [0.055, y0 + 0.084], [0.0001, y0 + 0.092]]; b.geo(glossM, lathe(cp, 16), m, red ? "#d4231a" : "#7d4a24"); b.geo(M.matte, lathe([[0.03, y0 - 0.012], [0.11, y0 - 0.006]], 14), m, red ? "#f7f0dc" : "#cdb887");
  if (red) { b.geo(petM, lathe([[0.031, 0.118], [0.05, 0.1]], 10), m, "#f7f0dc"); for (let i = 0; i < 13; i++) { const e = 0.25 + (i + 0.5) / 13 * 1.05, a = i * 2.4, r = 0.118 * Math.sin(e), y = y0 + 0.004 + 0.083 * Math.cos(e); const g = new THREE.SphereGeometry(0.0125 * (0.7 + R() * 0.6), 6, 4); b.geo(M.matte, g, m.clone().multiply(TM(r * Math.cos(a) * 0.98, y, r * Math.sin(a) * 0.98, 0, 0, 0, 1, 0.6, 1)), "#fffaf0"); } }
}
/* vsaka vrsta: (b, R, q) – q = 1 pomeni preprosto različico za daljavo */
export const KIND = {
  /* bukev: visoko gladko sivo deblo, vodoravne plasti svetlo zelenega listja */
  buk(b, R, q, v = 0) {
    const H = [15.5, 13.5, 17][v], y0 = [4.6, 3.9, 5.6][v], bc = "#a3a095", lx = (R() - 0.5) * 0.8, tr = [[0, -0.5, 0], [0.02, 0.35, 0], [lx * 0.3, H * 0.3, 0.1], [lx, H * 0.62, -0.1], [lx * 1.2, H * 0.94, 0]];
    limb(b, beechM, tr, [0.62, 0.36, 0.29, 0.2, 0.04], bc, q ? 5 : 11, q ? 1 : 3, q ? null : (a, t) => 1 + Math.max(0, 1 - t * 9) * 0.22 * Math.sin(a * 4 + v));
    const n = q ? 9 : 14; for (let i = 0; i < n; i++) {
      const t = (i + 0.35) / n, a = i * 2.39996 + v, y = lerp(y0, H * 0.95, Math.pow(t, 0.85)), d = Math.pow(Math.sin(Math.min(1, 0.3 + (1 - t) * 0.72) * 1.57), 1.1) * [3.9, 4.3, 3.6][v] * (0.72 + R() * 0.4) * (t > 0.85 ? 0.5 : 1), sx = lx * Math.min(1, y / H / 0.62), x = sx + Math.cos(a) * d, z = Math.sin(a) * d;
      if (!q) { limb(b, beechM, [[sx * 0.8, y - 1.9 + t * 0.6, 0], [sx + Math.cos(a) * d * 0.4, y - 0.8, Math.sin(a) * d * 0.4], [x, y - 0.1, z]], [0.105 * (1.25 - t), 0.06, 0.018], bc, 5, 2); }
      const g = ["#6a9038", "#7a9e42", "#5a8030", "#84a84e", "#658a36"][i % 5]; pad(b, R, beechL, x * 0.86, y, z * 0.86, q ? 2.5 : 2.0, 0.75, q ? 6 : 13, g, q ? 3.1 : 1.9, sx, 0);
    }
    pad(b, R, beechL, lx, H, 0, q ? 1.5 : 1.3, 1.4, q ? 4 : 9, "#88ac52", q ? 2.6 : 1.7, lx, 0);
  },
  buk1(b, R, q) { KIND.buk(b, R, q, 1); }, buk2(b, R, q) { KIND.buk(b, R, q, 2); },
  /* smreka: stožec povešenih vej (vsaka veja = ploskev in viseča zavesa vejic), vršiček, storži */
  sme(b, R, q, v = 0) {
    const H = [16.5, 12.5, 4][v], y0 = [2.2, 1.6, 0.35][v], W = [3.3, 2.9, 1.3][v], n = q ? [13, 11, 6][v] : [24, 20, 10][v];
    limb(b, barkM, [[0, -0.5, 0], [0, 0.4, 0], [0, H * 0.5, 0], [0, H * 0.985, 0]], v === 2 ? [0.09, 0.06, 0.04, 0.008] : [0.42, 0.28, 0.17, 0.015], "#8a7360", q ? 5 : 9, 2);
    for (let i = 0; i < n; i++) { const t = i / (n - 1), y = lerp(y0, H * 0.955, Math.pow(t, 0.94)), L = (W * Math.pow(1 - t, 0.86) + (v === 2 ? 0.16 : 0.34)) * (0.86 + R() * 0.24), m = q ? (t < 0.6 ? 6 : 5) : Math.round(lerp(8, 5, t));
      for (let k = 0; k < m; k++) { const a = k / m * TAU + i * 1.9 + R() * 0.5, l = L * (0.8 + R() * 0.36); _c.set(["#5d8a45", "#4d783c", "#6b954c"][(i + k) % 3]).multiplyScalar(0.6 + t * 0.4 + R() * 0.34); spruceBough(b, y + (R() - 0.5) * 0.25, a, l, lerp(-0.42, 0.5, t * t), lerp(-0.1, -0.05, t), l * lerp(0.62, 0.4, t) * (q ? 1.3 : 1), q ? 1 : 3, _c, q); } }
    for (let k = 0; k < 2; k++) card(b, needL, 0, H * 0.965, 0, H * 0.035 + 0.25, H * 0.075 + 0.2, 0, k * 1.57, 0, "#5b8a4a", 0.3, 1, 0.3);
    if (!q && v < 2) for (let i = 0; i < 16; i++) { const a = i * 2.4, t = 0.62 + (i % 5) * 0.06, y = H * t, d = W * Math.pow(1 - t, 0.82) * 0.8; b.cap(M.matte, Math.cos(a) * d, y - 0.4, Math.sin(a) * d, 0.05, 0.16, "#8c5a34"); }
  },
  sme1(b, R, q) { KIND.sme(b, R, q, 1); }, sme2(b, R, q) { KIND.sme(b, R, q, 2); },
  /* hrast: debelo razbrazdano deblo, zvite veje, široka krošnja; ena veja je vodoravna (v = 1: sovina veja) */
  hra(b, R, q, v = 0) {
    const bc = "#8d7a64", H = v ? 9.4 : 8.2, W = v ? 5.4 : 4.4, r0 = v ? 0.95 : 0.55, h0 = v ? 2.9 : 2.7;
    limb(b, barkM, [[0, -0.6, 0], [0.02, 0.35, 0], [0.12, h0 * 0.6, 0.06], [0, h0 + 0.5, 0]], [r0 * 1.75, r0 * 1.12, r0 * 0.88, r0 * 0.8], bc, q ? 7 : 20, q ? 1 : 4, q ? null : (a, t) => 1 + Math.sin(a * 9 + t * 3) * 0.035 + Math.max(0, 1 - t * 4) * Math.max(0, Math.sin(a * 5 + 0.6)) * 0.42);
    const n = v ? 8 : 6; for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.35 + (R() - 0.5) * 0.25, d = W * (0.66 + R() * 0.25), y = H * (0.56 + (i % 3) * 0.13), p = (k, yy, da = 0) => [Math.cos(a + da) * d * k, yy, Math.sin(a + da) * d * k];
      limb(b, barkM, [[0, h0 - 0.3, 0], p(0.3, lerp(h0, y, 0.5), 0.12), p(0.62, lerp(h0, y, 0.72), -0.16), p(1, y, 0.05)], [r0 * 0.5, r0 * 0.34, r0 * 0.2, 0.04], bc, q ? 4 : 8, q ? 1 : 3);
      if (!q) for (const da of [0.55, -0.5]) limb(b, barkM, [p(0.55, lerp(h0, y, 0.68)), [Math.cos(a + da * 0.5) * d * 0.82, y - 0.2, Math.sin(a + da * 0.5) * d * 0.82], [Math.cos(a + da) * d * 1.05, y + 0.35, Math.sin(a + da) * d * 1.05]], [r0 * 0.17, r0 * 0.1, 0.02], bc, 5, 2);
      const e = p(0.95, y + 0.4), g = ["#577a2e", "#668a36", "#4c6c28", "#7a9a42"][i % 4]; ball(b, R, oakL, e[0], e[1], e[2], 1.7, q ? 9 : 24, g, q ? 2.5 : 1.55, 1.6); const f = p(0.55, y + 1.5, 0.5); ball(b, R, oakL, f[0], f[1], f[2], 1.6, q ? 8 : 20, "#6d9038", q ? 2.5 : 1.55, 1.5); }
    ball(b, R, oakL, 0, H, 0, 2.1, q ? 10 : 30, "#7fa246", q ? 2.7 : 1.6, 1.4);
    if (v) { limb(b, barkM, [[0.3, 2.75, 0.1], [1.2, 3.25, 0.12], [2.4, 3.3, 0], [3.7, 3.55, 0.25], [4.7, 3.95, 0.3]], [0.34, 0.2, 0.15, 0.09, 0.025], bc, 8); limb(b, barkM, [[3, 3.42, 0.1], [3.6, 3.75, -0.6], [4.1, 4.2, -1]], [0.07, 0.05, 0.015], bc, 5, 2); ball(b, R, oakL, 4.7, 4.25, 0.3, 0.8, q ? 5 : 13, "#668a36", 1.2, 1.5); ball(b, R, oakL, 4.1, 4.4, -1, 0.6, q ? 4 : 9, "#7a9a42", 1.1, 1.5);
      if (!q) { b.geo(M.matte, new THREE.CircleGeometry(0.17, 14), TM(0.17, 2.05, 0.93, -0.05, 0.1, 0, 1, 1.35, 1), "#17110b"); } }
  },
  hraS(b, R, q) { KIND.hra(b, R, q, 1); },
  /* breza */
  bre(b, R, q) { const H = 11, bc = "#ffffff"; limb(b, birchM, [[0, -0.4, 0], [0.05, 1, 0], [-0.15, H * 0.4, 0.1], [0.25, H * 0.96, 0]], [0.24, 0.15, 0.115, 0.015], bc, q ? 5 : 9, 3); for (let i = 0; i < (q ? 7 : 13); i++) { const t = (i + 0.5) / (q ? 7 : 13), a = i * 2.4, y = lerp(3.4, H * 0.96, t), d = Math.sin(Math.min(1, 0.35 + (1 - t) * 0.75) * 1.57) * 1.9 * (0.6 + R() * 0.5), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!q) limb(b, birchM, [[0, y - 1, 0], [x * 0.5, y - 0.1, z * 0.5], [x, y - 0.15, z]], [0.045, 0.028, 0.008], "#9a8f84", 4, 2); ball(b, R, birchL, x, y - 0.5, z, 1.0, q ? 5 : 12, ["#86ae44", "#9abf56", "#76a03a"][i % 3], q ? 2 : 1.15, 1.7); } },
  /* macesen: redka svetla krošnja */
  mac(b, R, q, v = 0) { const H = v ? 9 : 13, n = q ? 11 : 22; limb(b, barkM, [[0, -0.5, 0], [0, 0.4, 0], [0.12, H * 0.5, 0], [0, H * 0.98, 0]], [0.4, 0.26, 0.15, 0.015], "#a07e64", q ? 5 : 9, 2); for (let i = 0; i < n; i++) { const t = i / (n - 1), y = lerp(H * 0.16, H * 0.96, t), L = 2.5 * Math.pow(1 - t, 0.7) + 0.35, m = q ? 5 : 6; for (let k = 0; k < m; k++) { const a = k / m * TAU + i * 1.7 + R() * 0.6, l = L * (0.65 + R() * 0.5); _c.set(["#9dbb58", "#8fb04c", "#abc566"][(i + k) % 3]).multiplyScalar(0.7 + t * 0.25 + R() * 0.3); spruceBough(b, y, a, l, 0.1 + t * 0.4, -0.12, l * (q ? 0.6 : 0.42), q ? 1 : 3, _c, q); } } },
  mac1(b, R, q) { KIND.mac(b, R, q, 1); },
  /* ruševje: nizek gost bor s pokončnimi poganjki */
  rus(b, R, q) { const n = q ? 20 : 62; if (!q) for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + R(), d = 0.9 + R() * 0.7; limb(b, barkM, [[0, -0.1, 0], [Math.cos(a) * d * 0.55, 0.14, Math.sin(a) * d * 0.55], [Math.cos(a) * d, 0.6, Math.sin(a) * d]], [0.08, 0.055, 0.02], "#7a6452", 5, 2); } for (let i = 0; i < n; i++) { const a = i * 2.39996, e = Math.sqrt((i + 0.3) / n), d = e * 1.75 * (0.85 + R() * 0.25), h = 1.12 * Math.sqrt(Math.max(0.05, 1 - e * e * 0.85)), s = (q ? 1.15 : 0.72) * (0.85 + R() * 0.35), dx = Math.cos(a), dz = Math.sin(a); _c.set(["#3f6a30", "#4b7838", "#355c2a"][i % 3]).multiplyScalar(0.62 + (1 - e) * 0.3 + R() * 0.35); card(b, pineL, dx * d, h * (0.75 + R() * 0.25), dz * d, s, s, -0.25 - e * 0.35 + (R() - 0.5) * 0.3, Math.atan2(dx, dz) + (R() - 0.5) * 1.6, (R() - 0.5) * 0.5, _c, dx * e, 0.9, dz * e); if (i % 2) { _c.multiplyScalar(0.6); card(b, pineL, dx * d * 0.92, h * 0.38, dz * d * 0.92, s * 1.1, s, -0.5, Math.atan2(dx, dz), 0, _c, dx, 0.6, dz); } } },
  /* leska in drugo grmovje */
  les(b, R, q) { if (!q) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + R() * 0.5, d = 0.7 + R() * 0.5, y = 1.5 + R() * 0.7; limb(b, beechM, [[0, -0.1, 0], [Math.cos(a) * d * 0.4, y * 0.5, Math.sin(a) * d * 0.4], [Math.cos(a) * d, y, Math.sin(a) * d]], [0.04, 0.026, 0.008], "#93866f", 4, 2); } for (const [x, y, z, r, c] of [[0, 1.35, 0, 1.0, "#5f8c34"], [0.8, 1, 0.3, 0.75, "#6f9c3e"], [-0.7, 1.05, -0.4, 0.75, "#557f2e"], [0.1, 0.8, 0.8, 0.65, "#688f38"], [-0.15, 0.7, -0.85, 0.6, "#5b8432"], [-0.2, 1.95, 0.2, 0.65, "#7cab48"]]) ball(b, R, beechL, x, y, z, r, q ? 5 : 15, c, q ? 1.6 : 0.95); },
  grm(b, R, q) { for (const [x, y, z, r, c] of [[0, 0.6, 0, 0.75, "#4f7a30"], [0.65, 0.42, 0.25, 0.55, "#5d8a3a"], [-0.6, 0.48, -0.3, 0.55, "#476e2a"], [0.05, 0.36, 0.65, 0.45, "#64903e"]]) ball(b, R, smallL, x, y, z, r, q ? 5 : 14, c, q ? 1.1 : 0.7); },
  /* praprot */
  pra(b, R) { for (let i = 0; i < 15; i++) { const a = i * 2.39996 + R() * 0.3, L = 0.85 + R() * 0.45; _c.set(i % 2 ? "#558632" : "#68983c").multiplyScalar(0.75 + R() * 0.4); bough(b, fernL, 0, 0.04, 0, a, L, L * 0.46, i % 3 ? 0.9 : 1.2, i % 3 ? 0.62 : 0.5, 5, _c, 1.6); } },
  /* borovničevje: droben list in modre jagode */
  bor(b, R) { for (let k = 0; k < 4; k++) { const a = k * 2.4, d = k ? 0.34 : 0, x = Math.cos(a) * d, z = Math.sin(a) * d; ball(b, R, smallL, x, 0.13, z, 0.3, 14, ["#5a8a34", "#6b9a3c", "#4c7a2e", "#7a9a3a"][k], 0.4, 1.0); } for (let i = 0; i < 30; i++) { const a = i * 2.4, d = Math.sqrt(i / 30) * 0.62, g = new THREE.SphereGeometry(0.021 + R() * 0.007, 7, 5); b.geo(glossM, g, TM(Math.cos(a) * d, 0.36 - d * 0.28 + R() * 0.05, Math.sin(a) * d), ["#2c3a86", "#3b4c9e", "#232c66"][i % 3]); } },
  mus(b, R) { shroom(b, 0, 0, 1.25, 1, R); shroom(b, 0.2, 0.1, 0.8, 1, R); shroom(b, -0.13, 0.17, 0.55, 1, R); }, jur(b, R) { shroom(b, 0, 0, 1.35, 0, R); shroom(b, -0.19, 0.08, 0.85, 0, R); },
  peb(b, R) { for (let i = 0; i < 7; i++) { const g = new THREE.IcosahedronGeometry(1, 0), P = g.attributes.position, s = 0.018 + R() * R() * 0.09, q = R() * 50; for (let k = 0; k < P.count; k++) { const m = 1 + n3(P.getX(k) * 1.3 + q, P.getY(k) * 1.3, P.getZ(k) * 1.3) * 0.35; P.setXYZ(k, P.getX(k) * m, P.getY(k) * m * 0.66, P.getZ(k) * m); g.attributes.normal.setXYZ(k, P.getX(k), P.getY(k), P.getZ(k)); } b.geo(rockM, g, TM((R() - 0.5) * 1.8, s * 0.25, (R() - 0.5) * 1.8, 0, R() * 6, 0, s * 1.3, s, s), ["#b4b0a6", "#96928a", "#cbc8be"][i % 3]); } },
  vej(b, R) { for (let i = 0; i < 4; i++) { const x = (R() - 0.5) * 1.6, z = (R() - 0.5) * 1.6, a = R() * TAU, l = 0.35 + R() * 0.6; limb(b, barkM, [[x, 0.015, z], [x + Math.cos(a) * l * 0.5, 0.035, z + Math.sin(a) * l * 0.5 + 0.05], [x + Math.cos(a) * l, 0.05 + R() * 0.06, z + Math.sin(a) * l]], [0.015, 0.011, 0.005], "#8a7560", 4, 2); } for (let i = 0; i < 3; i++) { const g = new THREE.CapsuleGeometry(0.035, 0.07, 3, 8); b.geo(M.matte, g, TM((R() - 0.5) * 1.6, 0.03, (R() - 0.5) * 1.6, 1.57, R() * 6, 0), "#7d5230"); } },
  /* kup listja (ježev in prašičev ležaj) */
  kup(b, R) { for (let i = 0; i < 130; i++) { const a = i * 2.39996, e = Math.sqrt(i / 130), d = e * 0.95, y = 0.3 * (1 - e * e) * (0.75 + R() * 0.35) + 0.015, g = new THREE.CircleGeometry(0.075 + R() * 0.035, 6); g.scale(1, 0.58, 1); b.geo(petM, g, TM(Math.cos(a) * d, y, Math.sin(a) * d, -1.57 + (R() - 0.5) * 0.9, R() * TAU, (R() - 0.5) * 0.6), ["#a86f38", "#8d5a2e", "#c28c4a", "#74492a", "#b67b3a"][i % 5]); } const g = new THREE.SphereGeometry(0.9, 16, 7, 0, TAU, 0, 1.57); b.geo(M.matte, g, TM(0, -0.02, 0, 0, 0, 0, 1, 0.27, 1), "#6d4527"); },
  /* lokvanj: velik list z zarezo in bel cvet */
  lok(b, R) { for (let i = 0; i < 7; i++) { const a = i * 2.4 + R(), d = i ? 0.45 + R() * 0.8 : 0, r = 0.2 + R() * 0.13, g = new THREE.CircleGeometry(r, 18, 0.25, TAU - 0.5); b.geo(glossM, g, TM(Math.cos(a) * d, 0.03 + i * 0.004, Math.sin(a) * d, -Math.PI / 2, R() * TAU, 0), ["#4f8a3a", "#5f9a42", "#437a32"][i % 3]); if (i === 1 || i === 4) { for (let q = 0; q < 3; q++) for (let k = 0; k < 8; k++) { const p = new THREE.CircleGeometry(0.075 - q * 0.014, 6); p.scale(0.42, 1, 1); p.translate(0, 0.066 - q * 0.012, 0); b.geo(petM, p, TM(Math.cos(a) * d, 0.055 + q * 0.012, Math.sin(a) * d, -1.2 + q * 0.42, k / 8 * TAU + q * 0.4, 0), i === 1 ? "#fffaf4" : "#ffd3e4"); } b.sph(petM, Math.cos(a) * d, 0.09, Math.sin(a) * d, 0.022, "#f5b92a", 1, 1, 7); } } },
  /* rogoz */
  rog(b, R) { for (let i = 0; i < 13; i++) { const a = i * 2.4 + R(), d = 0.05 + R() * 0.3, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 1.0 + R() * 0.6, g = new THREE.PlaneGeometry(0.026, h, 1, 4), P = g.attributes.position; g.translate(0, h / 2, 0); for (let k = 0; k < P.count; k++) { const t = P.getY(k) / h; P.setX(k, P.getX(k) * (1 - t * t)); P.setZ(k, t * t * (0.12 + R() * 0.02) * h); } g.computeVertexNormals(); b.geo(petM, g, TM(x, 0, z, 0, a, 0), ["#6f9440", "#5d8236", "#88a850"][i % 3]); if (i % 3 === 0) { limb(b, petM, [[x, 0, z], [x, h * 0.6, z], [x + 0.02, h * 1.12, z]], [0.008, 0.007, 0.004], "#8a9a52", 5, 1); b.cap(M.matte, x + 0.018, h * 1.02, z, 0.026, 0.15, "#5b3820"); } } },
  /* cvetlice: gozd */
  vet(b, R) { flowers(b, R, { h: 0.15, c: ["#ffffff", "#fff4fa"], m: "#e8c93a", s: 0.03, p: 7, leaf: 0.05, r: 0.5 }); }, cik(b, R) { flowers(b, R, { h: 0.13, f: "cyc", c: ["#d8469a", "#e264ac"], leaf: 0.055, lc: "#3f6a3a", st: "#9a5a6a", r: 0.36 }); }, tro(b, R) { flowers(b, R, { h: 0.13, c: ["#fff08a", "#ffe860"], m: "#f0a020", s: 0.03, p: 5, w: 0.85, leaf: 0.075, lc: "#6a9a40", r: 0.4 }); }, zvo(b, R) { flowers(b, R, { h: 0.34, f: "bell", c: ["#6a6ee0", "#8a7cf0"], r: 0.5 }); },
  /* travnik in gore */
  mar(b, R) { flowers(b, R, { h: 0.32, c: ["#ffffff"], m: "#f0b52a", s: 0.028, p: 9, w: 0.42, r: 0.62 }); }, zla(b, R) { flowers(b, R, { h: 0.28, c: ["#ffd424", "#ffcb10"], m: "#d89410", s: 0.024, p: 5, w: 0.95, r: 0.62 }); }, det(b, R) { flowers(b, R, { h: 0.22, c: ["#d45a9a", "#c84888", "#e07ab0"], m: "#b03a78", s: 0.02, p: 11, w: 0.5, r: 0.55 }); }, enc(b, R) { flowers(b, R, { h: 0.1, f: "cup", c: ["#1f3fd0", "#2a55ea"], m: "#ffffff", leaf: 0.045, r: 0.4, n: 9 }); }, pla(b, R) { flowers(b, R, { h: 0.14, c: ["#f6f4ea"], m: "#e6d27a", s: 0.03, p: 8, w: 0.4, leaf: 0.05, lc: "#9aa888", st: "#a8b498", r: 0.36, n: 7 }); },
  /* sleč: nizek grm z rožnatimi cvetovi */
  sle(b, R) { for (const [x, z, r] of [[0, 0, 0.5], [0.5, 0.2, 0.36], [-0.42, 0.28, 0.38], [0.05, -0.45, 0.34]]) ball(b, R, smallL, x, 0.24, z, r, 13, "#466e30", 0.5, 1.05); for (let i = 0; i < 26; i++) { const u = 0.25 + R() * 0.7, a = i * 2.4, q = Math.sqrt(1 - u * u), k = 0.62, x = q * Math.cos(a) * k * 1.15, z = q * Math.sin(a) * k * 1.15, y = 0.25 + u * k * 0.62; for (let j = 0; j < 4; j++) { const g = new THREE.CircleGeometry(0.034, 5); b.geo(petM, g, TM(x + (R() - 0.5) * 0.07, y + R() * 0.04, z + (R() - 0.5) * 0.07, -1 + R() * 0.8, R() * 6, 0), ["#e0457e", "#f06a9c", "#d23670"][j % 3]); } } },
  /* štor */
  sto(b, R) { limb(b, barkM, [[0, -0.3, 0], [0, 0.12, 0], [0.02, 0.5, 0]], [0.62, 0.4, 0.34], "#8a7560", 14, 2, (a, t) => 1 + Math.max(0, 1 - t * 1.6) * Math.max(0, Math.sin(a * 5)) * 0.35 + Math.sin(a * 9) * 0.03); for (const [k, c] of [[0.345, "#c9a87a"], [0.27, "#b48f60"], [0.25, "#cdae80"], [0.17, "#b08a5a"], [0.15, "#d2b488"], [0.06, "#a67f50"]]) b.geo(M.matte, new THREE.CircleGeometry(k, 18), TM(0.02, 0.5 + (0.35 - k) * 0.03, 0, -1.57), c); },
};
/* podatki vrst: h = domet podrobne različice, f = največja daljava, tr = polmer debla, s = senca, z = polmer za izločanje */
const DEF = { buk: { h: 40, f: 260, tr: 0.34, s: 1, z: 9 }, sme: { h: 40, f: 260, tr: 0.28, s: 1, z: 9 }, sme2: { h: 34, f: 150, tr: 0.12, s: 1, z: 3 }, hra: { h: 46, f: 260, tr: 0.6, s: 1, z: 8 }, hraS: { h: 90, f: 260, tr: 0.98, s: 1, z: 8 }, bre: { h: 40, f: 260, tr: 0.16, s: 1, z: 6 }, mac: { h: 40, f: 300, tr: 0.26, s: 1, z: 7 }, rus: { h: 34, f: 230, s: 1, z: 2.5 }, les: { h: 30, f: 170, s: 1, z: 3 }, grm: { h: 26, f: 120, s: 1, z: 2 }, pra: { h: 62, s: 1, z: 1.5 }, bor: { h: 48, s: 1, z: 1 }, sle: { h: 80, s: 1, z: 1 }, kup: { h: 70, z: 1.5 }, sto: { h: 80, s: 1, z: 1 }, lok: { h: 90, z: 2 }, rog: { h: 90, s: 1, z: 2 }, mus: { h: 45, s: 1, z: 1 }, jur: { h: 45, s: 1, z: 1 }, peb: { h: 34, z: 1.5 }, vej: { h: 34, z: 1.5 } };
for (const k of ["buk1", "buk2"]) DEF[k] = DEF.buk; DEF.sme1 = DEF.sme; DEF.mac1 = DEF.mac; for (const k of ["vet", "cik", "tro", "zvo", "mar", "zla", "det", "enc", "pla"]) DEF[k] = { h: 46, z: 1 };
const kindG = {}, kindGeo = (k, q) => kindG[k + q] || (kindG[k + q] = (() => { const b = new Batch(); KIND[k](b, mulb(k.length * 91 + k.charCodeAt(k.length - 1) + k.charCodeAt(0) * 7), q); return b.geoms(); })());

/* ---------- oblaki (barve jim ureja sky.js prek W.clouds) ---------- */
let cloudM = null;
function cloudMat() {
  if (cloudM) return cloudM; const S = LITE ? 256 : 512, H = S / 2, D = new Uint8Array(S * 2 * H * 2 * 4), q = new Float32Array(S * H), al2 = new Float32Array(S * H);
  for (let v = 0; v < 4; v++) {
    const C = [], Rn = mulb(v * 31 + 3); for (let i = 0; i < 30; i++) { const a = (i + 0.5) / 30, u = (a * 2 - 1) * 0.8, e = Math.pow(1 - u * u * 1.25, 0.7) * (0.55 + 0.45 * Math.sin(a * (5 + v * 1.7) + v * 2.1) ** 2), k = Rn(), r = 0.06 + 0.17 * e * (0.55 + Rn() * 0.5); C.push([u + (Rn() - 0.5) * 0.1, 0.1 + k * e * 0.62, (Rn() - 0.3) * 0.16, r]); }
    const X0 = 1.0 / S * 2, bilo = (x, y) => { let a = 0, k = 0.5; for (let i = 0; i < 4; i++) { a += Math.abs(noise(x, y, 40 + v * 9 + i)) * k; x *= 2.1; y *= 2.1; k *= 0.55; } return a; };
    for (let j = 0; j < H; j++) for (let i = 0; i < S; i++) { const u = i * X0 - 1, y = j / H, w = bilo(u * 7 + v * 5, y * 3.5) - 0.27, uu = u + w * 0.1, yy = y + w * 0.1; let h = -1, al = -1; for (const c of C) { const dx = (uu - c[0]) * 1.05, dy = (yy - c[1]) * 0.92, d = c[3] * c[3] - dx * dx - dy * dy; if (d > al) al = d; if (d > 0) { const z = c[2] + Math.sqrt(d); if (z > h) h = z; } } q[j * S + i] = h - w * 0.12; al2[j * S + i] = al; }
    for (let j = 0; j < H; j++) for (let i = 0; i < S; i++) { const o0 = j * S + i, y = j / H, f = (a, b) => { const z = q[Math.max(0, Math.min(H - 1, j + b)) * S + Math.max(0, Math.min(S - 1, i + a))]; return z < -0.5 ? q[o0] - 0.02 : z; }, st = Math.max(1, S >> 7), gx = (f(st, 0) - f(-st, 0)) / (st * 2 * X0), gy = (f(0, st) - f(0, -st)) / (st * 2 / H), l = 1 / Math.sqrt(gx * gx + gy * gy + 1), li = clamp(0.34 + (-gx * 0.4 - gy * 0.72 + 0.45) * l * 0.5 + smooth(0.02, 0.6, y) * 0.34, 0, 1), al = smooth(0, 0.0042, al2[o0]) * smooth(0.03, 0.13, y), o = ((j + (v >> 1) * H) * S * 2 + i + (v & 1) * S) * 4; D[o] = li * 255; D[o + 3] = al * 255; }
  }
  const t = new THREE.DataTexture(D, S * 2, H * 2); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return cloudM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: { t: { value: t }, lit: { value: new THREE.Color() }, shd: { value: new THREE.Color() }, op: { value: 1 } }, vertexShader: "varying vec2 vU; varying float vY; void main(){ vU = uv; vY = position.y; vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position = p.xyww; }",
    fragmentShader: `varying vec2 vU; varying float vY; uniform sampler2D t; uniform vec3 lit, shd; uniform float op; void main(){ vec4 c = texture2D(t, vU); gl_FragColor = vec4(mix(shd, lit, c.r), c.a*op*smoothstep(20., 190., vY));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
}

/* ---------- skale ---------- */
const ico = {};
function icoS(det) {
  if (ico[det]) return ico[det]; const t = (1 + Math.sqrt(5)) / 2, v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((p) => V(...p).normalize());
  let f = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  for (let d = 0; d < det; d++) { const m = new Map(), o = [], mid = (a, b) => { const k = a < b ? a * 65536 + b : b * 65536 + a; let i = m.get(k); if (i === undefined) { i = v.length; v.push(v[a].clone().add(v[b]).normalize()); m.set(k, i); } return i; }; for (let i = 0; i < f.length; i += 3) { const [a, b, c] = [f[i], f[i + 1], f[i + 2]], x = mid(a, b), y = mid(b, c), z = mid(c, a); o.push(a, x, z, b, y, x, c, z, y, x, y, z); } f = o; }
  return ico[det] = { v, f };
}

/* ===========================================================
   SVET NARAVE
   sp (lastnosti kraja): shade(o,x,y,z,ny), farShade(o,x,y,z,ny), paths, tip, mist, water {sh, flow, calm}, cu = število oblakov
   =========================================================== */
const NONE = [], shO = () => ({ c: new THREE.Color(), g: 1, rock: 0, wet: 0, hi: 1, lit: 0, f: 1, sn: 0 });
export class Narava extends World {
  constructor(o) { super(Object.assign({ size: 320, seg: 256, shadowR: 34, noGrass: [], plant: [] }, o)); }
  makeTerrain() {
    this.rk = new Map(); this.tk = new Map(); this.pool = { n: [], f: [] }; this.tall = []; this.patches = []; this.sets = []; this.upd = [];
    const n = this.seg + 1, g = new THREE.PlaneGeometry(this.size, this.size, this.seg, this.seg); g.rotateX(-Math.PI / 2);
    const P = g.attributes.position, K = new Float32Array(P.count * 4), col = new Float32Array(P.count * 3), hf = new Uint16Array(n * n * 4), cf = new Uint16Array(n * n * 4), h16 = THREE.DataUtils.toHalfFloat; for (let i = 0; i < P.count; i++) P.setY(i, this.hs[i]);
    g.computeVertexNormals(); const N = g.attributes.normal, o = shO();
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i); this.sp.shade(o, x, y, z, N.getY(i)); col.set([o.c.r, o.c.g, o.c.b], i * 3); K.set([o.g, o.rock, o.wet, o.lit], i * 4);
      hf.set([h16(y), h16(o.g * (1 - o.rock) * smooth(0.6, 0.76, N.getY(i))), h16(o.hi), 0], i * 4); cf.set([h16(o.c.r), h16(o.c.g), h16(o.c.b), h16(1)], i * 4);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("aK", new THREE.BufferAttribute(K, 4));
    const m = new THREE.Mesh(g, landM); m.receiveShadow = m.castShadow = true; m.renderOrder = 1; this.root.add(m); this.terrain = m;
    const T2 = (d) => { const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
    this.hT = T2(hf); this.cT = T2(cf); this.farLand();
  }
  /* pokrajina do obzorja: kolobarji okrog zemljevida, osvetljeni z istim soncem */
  farLand() {
    const A = LITE ? 140 : 320, Rn = LITE ? 26 : 54, H = this.size / 2, P = [], C = [], F = [], I = [], o = shO(), hs = [];
    for (let j = 0; j <= Rn; j++) { const r = (H - 8) * Math.pow(1500 / (H - 8), j / Rn); for (let i = 0; i <= A; i++) { const a = i / A * TAU, x = Math.cos(a) * r, z = Math.sin(a) * r, e = Math.max(Math.abs(x), Math.abs(z)); hs.push(this.base(x, z)); P.push(x, hs[hs.length - 1] - (e < H ? 9 : e < H + 14 ? 0.9 : 0), z); if (i && j) { const b = j * (A + 1) + i, d = b - A - 1; I.push(d - 1, d, b, d - 1, b, b - 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < hs.length; i++) { this.sp.farShade(o, P[i * 3], hs[i], P[i * 3 + 2], N.getY(i)); C.push(o.c.r, o.c.g, o.c.b); F.push(o.f, o.sn); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setAttribute("aF", new THREE.Float32BufferAttribute(F, 2)); const m = new THREE.Mesh(g, farM); m.frustumCulled = false; m.renderOrder = 2; this.root.add(m); this.far = m;
    if (this.sp.farMore) this.sp.farMore(this); this.cumulus(this.sp.cu ?? 12);
  }
  cumulus(n) {
    const P = [], U1 = [], I = [], R = mulb(this.seed * 7), a0 = R() * TAU; for (let i = 0; i < n; i++) { const a = a0 + (i + (R() - 0.5) * 0.7) / n * TAU, w = 230 + R() * R() * 520, h = w * (0.36 + R() * 0.12), y = (this.sp.cuY ?? 60) + R() * 300 + (w > 480 ? 40 : 0), r = 1240, cx = Math.cos(a) * r, cz = Math.sin(a) * r, ux = -Math.sin(a), uz = Math.cos(a), v = i % 4, f = R() < 0.5, o = P.length / 3; for (const [e, t] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { P.push(cx + ux * e * w / 2, y + t * h, cz + uz * e * w / 2); U1.push(((e > 0) !== f ? 0.496 : 0.004) + (v & 1) * 0.5, (t ? 0.496 : 0.004) + (v >> 1) * 0.5); } I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U1, 2)); g.setIndex(I);
    const m = new THREE.Mesh(g, cloudMat()); m.frustumCulled = false; m.renderOrder = -8; this.root.add(m); this.clouds = m; const u = m.material.uniforms, k = this.sky; u.lit.value.set(k.cuL || "#ffffff"); u.shd.value.set(k.cuD || k.hor); u.op.value = k.cuO ?? 0.95;
  }
  /* voda: samo tam, kjer so tla pod gladino; mirna, s prosojno plitvino */
  makeWater(y) {
    super.makeWater(y); const m = this.root.children[this.root.children.length - 1], mt = m.material, f = mt.onBeforeCompile, w = Object.assign({ sh: [0.36, 0.33, 0.18], flow: 0, calm: [0, 0, 0.01], rip: 0.13 }, this.sp.water); this.water = m;
    { const n = this.seg + 1, h = this.hs, c = this.cell, H = this.size / 2, P = [], Uv = [], I = []; for (let j = 0; j < this.seg; j++) for (let i = 0; i < this.seg; i++) { if (Math.min(h[j * n + i], h[j * n + i + 1], h[(j + 1) * n + i], h[(j + 1) * n + i + 1]) > y + 0.02) continue; const x = i * c - H, z = j * c - H; if (w.only && !w.only(x, z)) continue; const o = P.length / 3; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const X = x + a * c, Y = -(z + b * c); P.push(X, Y, 0); Uv.push(X / 7000 + 0.5, Y / 7000 + 0.5); } I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(Uv, 2)); g.setAttribute("normal", new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3)); g.setIndex(I); m.geometry.dispose(); m.geometry = g; }
    mt.normalScale.set(w.rip, w.rip); mt.roughness = 0.07; mt.envMapIntensity = w.env ?? 1; mt.opacity = 0.95; m.receiveShadow = true; const sh = w.sh.map((v) => v.toFixed(3)).join(), cl = w.calm.map((v) => v.toFixed(2));
    mt.onBeforeCompile = (s) => {
      f(s); uni(s, ["cave"]); const a = s.fragmentShader.indexOf("float sf = 1."), b = s.fragmentShader.indexOf("diffuseColor.a = mix(clamp(sf"), e = s.fragmentShader.indexOf(";", b) + 1; if (a < 0 || b < 0) { console.warn("narava: voda"); return; }
      s.fragmentShader = "uniform vec4 cave;\n" + s.fragmentShader.slice(0, a) + `float sf = 1.-exp(-dp*${(w.murk ?? 1.4).toFixed(2)}); float nz = sin(vW.x*2.3+sin(vW.z*1.7)*2.)*sin(vW.z*2.9+sin(vW.x*1.3)*2.)*.5+.5; float ln = (1.-smoothstep(.02,.10+nz*.07,dp))*.35; ${w.flow ? `float cm = smoothstep(${cl[2]}, ${cl[2]}+5., distance(vW.xz, vec2(${cl[0]},${cl[1]}))); float fl = sin(vW.z*2.6+sin(vW.x*.45-wt*1.2)*1.6+sin(vW.x*1.1-wt*2.3)*.7); ln = max(ln, cm*smoothstep(.45,1.,fl*(.35+nz*.75))*(.08+.3*smoothstep(.6,.25,dp))*smoothstep(.08,.25,dp));` : ""} diffuseColor.rgb = mix(vec3(${sh}), diffuseColor.rgb, clamp(sf*1.1,0.,1.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.82,.86,.84), ln); diffuseColor.a = max(clamp(sf*1.15,.12,${(w.op ?? 0.93).toFixed(2)}), ln);` + s.fragmentShader.slice(e);
      s.fragmentShader = s.fragmentShader.replace("texture2D(normalMap, vNormalMapUv).xyz*2.-1.;", `texture2D(normalMap, vNormalMapUv*7.${w.flow ? "+wt*vec2(-.05,.004)" : ""}).xyz*2.-1.;`).replace("#include <opaque_fragment>", "outgoingLight *= mix(1., .3, cave.w*smoothstep(cave.z+2., cave.z-2., distance(vW.xz, cave.xy)));\n#include <opaque_fragment>");
    };
    mt.customProgramCacheKey = () => "narvoda" + this.seed + this.size;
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
  hits(x, y, z, r, h) {
    for (const b of this.near(x, z)) {
      if (b.off || x + r <= b.x0 || x - r >= b.x1 || z + r <= b.z0 || z - r >= b.z1 || y + 0.55 >= b.y1 || y + h <= b.y0) continue;
      if (b.cr) { if (Math.hypot(x - b.cx, z - b.cz) < r + b.cr) return b; continue; } if (!b.tp) return b;
      for (let k = 0; k < 9; k++) { const q = k ? r * 0.92 : 0, X = x + Math.cos(k * TAU / 8) * q, Z = z + Math.sin(k * TAU / 8) * q, t = this.hf(b, b.tp, X, Z); if (t !== null && t > y + 0.55 && this.hf(b, b.bt, X, Z) < y + h) return b; }
    }
    return null;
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

  /* ---- skale: središče, polosi, zasuk; o.e = oglatost, o.flat = raven vrh, o.c = barva, o.dark(x,y,z), o.solid ---- */
  stone(x, y, z, sx, sy, sz, o = {}) {
    const sd = o.seed ?? this.rand() * 400, R = mulb(sd * 97 | 0), big = Math.max(sx, sy, sz), { v, f } = icoS(o.det ?? (LITE ? 2 : big > 2.5 ? 4 : big > 0.7 ? 3 : 2)), P = new Float32Array(v.length * 3), e = o.e ?? 2.9, nz = o.nz ?? 1, pl = [];
    for (let k = 0; k < (o.np ?? 7); k++) { const a = R() * TAU, u = R() * 1.7 - 0.75, q = Math.sqrt(Math.max(0, 1 - u * u)); pl.push([Math.cos(a) * q, u, Math.sin(a) * q, 0.66 + R() * 0.26]); } if (o.flat) pl.push([0, 1, 0, o.flat]);
    const m = TM(x, y, z, o.rx || 0, o.ry ?? R() * TAU, o.rz || 0, sx, sy, sz);
    v.forEach((d, i) => {
      const k = Math.pow(Math.abs(d.x) ** e + Math.abs(d.y) ** e + Math.abs(d.z) ** e, -1 / e); let X = d.x * k, Yy = d.y * k, Z = d.z * k;
      const n = 1 + n3(X * 1.25 + sd, Yy * 1.25, Z * 1.25 - sd) * 0.17 * nz + n3(X * 2.9 - sd, Yy * 2.9, Z * 2.9) * 0.07 * nz + n3(X * 7 + sd, Yy * 9, Z * 7) * 0.02; X *= n; Yy *= n; Z *= n;
      for (const p of pl) { const s = X * p[0] + Yy * p[1] + Z * p[2] - p[3]; if (s > 0) { const q = s * (p[1] === 1 ? 0.96 : 0.82); X -= p[0] * q; Yy -= p[1] * q; Z -= p[2] * q; } }
      _v.set(X, Yy, Z).applyMatrix4(m); P[i * 3] = _v.x; P[i * 3 + 1] = _v.y; P[i * 3 + 2] = _v.z;
    });
    return this.addRock(P, f, o, big, x, z);
  }
  addRock(P, f, o, big, x, z) {
    const key = Math.round(x / 90) * 100 + Math.round(z / 90); let G = this.rk.get(key); if (!G) this.rk.set(key, G = { p: [], n: [], c: [], i: [] }); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setIndex(f); g.computeVertexNormals(); const N = g.attributes.normal.array, b0 = G.p.length / 3, t = 0.88 + this.rand() * 0.24; _c.set(o.c || this.sp.rock);
    for (let i = 0; i < P.length; i += 3) { const gy = this.H(P[i], P[i + 2]), u = P[i + 1] - gy; let k = t * (o.noAO ? 1 : lerp(0.5, 1, smooth(-0.1, Math.min(1.3, big * 0.7), u))) * lerp(0.62, 1, smooth(-0.9, 0.1, N[i + 1])); if (o.dark) k *= o.dark(P[i], P[i + 1], P[i + 2]); G.p.push(P[i], P[i + 1], P[i + 2]); G.n.push(N[i], N[i + 1], N[i + 2]); G.c.push(_c.r * k, _c.g * k, _c.b * k); }
    for (const i of f) G.i.push(b0 + i); if (o.solid !== false) return this.meshSolid(P, f, o.see ? { see: true } : null);
  }
  /* podrto deblo z letnicami na koncih: A → B, polmera */
  log(ax, az, bx, bz, r0, r1, o = {}) {
    const ya = o.ya ?? this.H(ax, az) + r0 * 0.72, yb = o.yb ?? this.H(bx, bz) + r1 * 0.72, mx = (ax + bx) / 2, mz = (az + bz) / 2, L = Math.hypot(bx - ax, bz - az), g = limb(null, null, [[ax, ya, az], [lerp(ax, bx, 0.33), lerp(ya, yb, 0.33) + 0.03, lerp(az, bz, 0.33) + 0.06], [lerp(ax, bx, 0.67), lerp(ya, yb, 0.67), lerp(az, bz, 0.67) - 0.05], [bx, yb, bz]], [r0, r0 * 0.96, lerp(r0, r1, 0.7), r1], "#fff", 14, 4, (a, t) => 1 + Math.sin(a * 5 + t * 4) * 0.05); this.b.geo(o.mat || barkM, g, ID, o.c || "#8a7460");
    const P = g.attributes.position, last = P.count - 15; for (const [k0, r, f] of [[0, r0, -1], [last, r1, 1]]) { const m = V(0, 0, 0); for (let i = 0; i < 14; i++) m.add(_v.fromBufferAttribute(P, k0 + i)); m.multiplyScalar(1 / 14); const nn = V(bx - ax, yb - ya, bz - az).normalize().multiplyScalar(f), Q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), nn); for (const [k, c, d] of [[1.04, "#5f4a36", 0], [0.88, "#c9a676", 0.012], [0.6, "#b08a5c", 0.02], [0.52, "#cfae80", 0.026], [0.28, "#a88155", 0.032], [0.2, "#c6a272", 0.038]]) this.b.geo(M.matte, new THREE.CircleGeometry(r * k, 16), new THREE.Matrix4().compose(m.clone().addScaledVector(nn, d + 0.004), Q, V(1, 1, 1)), c); }
    if (o.solid !== false) this.meshSolid(g.attributes.position.array, g.index.array, { see: true }); this.take(mx, mz, L / 2);
    if (o.stub) for (const [t, a, l] of [[0.35, 0.5, 0.9], [0.6, -0.7, 0.7], [0.8, 0.9, 0.6]]) { const x = lerp(ax, bx, t), z = lerp(az, bz, t), y = lerp(ya, yb, t), nx = -(bz - az) / L, nz = (bx - ax) / L; limb(this.b, barkM, [[x, y, z], [x + nx * l * 0.4 * a, y + l * 0.6, z + nz * l * 0.4 * a], [x + nx * l * a, y + l * 1.1, z + nz * l * a]], [r1 * 0.4, r1 * 0.26, 0.015], "#7d6852", 6, 2); }
  }

  /* ---- posajene rastline ---- */
  take(x, z, r) { const R = r + 5; for (let i = Math.floor((x - R) / 8); i <= Math.floor((x + R) / 8); i++) for (let j = Math.floor((z - R) / 8); j <= Math.floor((z + R) / 8); j++) { const k = i * 4096 + j; let l = this.tk.get(k); if (!l) this.tk.set(k, l = []); l.push([x, z, r]); } }
  free(x, z, r, pw = 1) { for (const q of this.tk.get(Math.floor(x / 8) * 4096 + Math.floor(z / 8)) || []) if (Math.hypot(x - q[0], z - q[1]) < q[2] + r) return false; for (const q of this.noTree) if (Math.hypot(x - q[0], z - q[1]) < q[2] + r * 0.4) return false; if (pw) for (const p of this.sp.paths) if (segDist(x, z, p) < (p[4] ?? 1.7) * pw + r * 0.4) return false; return this.waterY === undefined || this.H(x, z) > this.waterY + 0.35; }
  /* posej n rastlin; kinds = seznam vrst, o: r0, r1, gap, test, s, keep, pw (širina proste poti) */
  sow(kinds, n, o) { const out = []; if (LITE) n = n * 0.5 | 0; for (let i = 0; i < n * (o.tries || 12) && out.length < n; i++) { const a = this.r(0, TAU), d = Math.sqrt(this.r((o.r0 || 0) ** 2, o.r1 ** 2)), x = (o.x || 0) + Math.cos(a) * d, z = (o.z || 0) + Math.sin(a) * d; if (o.test && !o.test(x, z)) continue; if (!this.free(x, z, o.gap, o.pw ?? 1)) continue; if (o.keep !== false) this.take(x, z, o.gap); const s = this.r(...(o.s || [0.85, 1.2])), k = typeof kinds === "function" ? kinds(x, z, this.rand()) : kinds[out.length % kinds.length]; out.push([k, x, z, s]); } this.plant.push(...out); return out; }
  put(k, x, z, s = 1, o = {}) { this.plant.push([k, x, z, s, o.y, o.ry]); this.take(x, z, o.r ?? 0.8); }
  raise() {
    const by = new Map(), col = new THREE.Color(); for (const p of this.plant) { let l = by.get(p[0]); if (!l) by.set(p[0], l = []); l.push(p); }
    for (const [k, l] of by) {
      const D = DEF[k], n = l.length, S = { k, D, n, x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), m: new Float32Array(n * 16), c: new Float32Array(n * 3), v: [] };
      l.forEach(([, x, z, s, yy, ry], i) => {
        const y = yy ?? (Math.max(Math.abs(x), Math.abs(z)) > this.size / 2 - 1 ? this.base(x, z) : D.tr ? this.H(x, z) : this.top(x, z)), v = this.r(0.84, 1.14), big = D.tr || k === "rus"; _d.position.set(x, y - (big ? 0.05 : 0.01) * s, z); _d.rotation.set(0, ry ?? this.r(0, TAU), 0); _d.scale.set(s, ry === undefined ? s * this.r(0.9, 1.12) : s, s); _d.updateMatrix(); S.m.set(_d.matrix.elements, i * 16); S.x[i] = x; S.y[i] = y; S.z[i] = z;
        col.setRGB(v * this.r(0.94, 1.1), v, v * this.r(0.86, 1)); S.c.set([col.r, col.g, col.b], i * 3); if (D.tr && Math.hypot(x, z) < this.size * 0.45) { const r = D.tr * s; this.solid(x - r, y - 1, z - r, x + r, y + 6 * s, z + r, { cx: x, cz: z, cr: r, see: true }); }
        if (k === "sto") { this.solid(x - 0.36 * s, y - 1, z - 0.36 * s, x + 0.36 * s, y + 0.5 * s, z + 0.36 * s, { cx: x, cz: z, cr: 0.36 * s, see: true }); }
      });
      for (const q of D.f ? [0, 1] : [0]) S.v.push(kindGeo(k, q).map(([mt, g]) => { const im = new THREE.InstancedMesh(g, mt, n); im.userData.shared = true; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); im.instanceColor.setUsage(THREE.DynamicDrawUsage); im.castShadow = !!D.s; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; this.root.add(im); return im; }));
      this.sets.push(S);
    }
  }
  /* za trenutni pogled izbere rastline: blizu podrobne, daleč preproste, za hrbtom samo tiste, ki mečejo senco */
  emit(cam) {
    const E = this._e || (this._e = { p: V(1e9, 0, 0), d: V(0, 0, 0) }), f = cam.getWorldDirection(_v), cx = cam.position.x, cy = cam.position.y, cz = cam.position.z; if (E.p.distanceToSquared(cam.position) < 0.3 && E.d.dot(f) > 0.9985) return; E.p.copy(cam.position); E.d.copy(f);
    const th = Math.tan(cam.fov * Math.PI / 360), ha = Math.atan(Math.hypot(th, th * cam.aspect)) + 0.07, ch = Math.cos(ha), sh = Math.sin(ha), fx = f.x, fy = f.y, fz = f.z, lod = layout.n > 1 ? 0.72 : 1;
    for (const S of this.sets) {
      const D = S.D, F = (D.f || D.h) * (D.f ? 1 : lod), F2 = F * F, h2 = (D.h * lod) ** 2, a = S.v[0], b = S.v[1] || a, ma = a[0].instanceMatrix.array, ca = a[0].instanceColor.array, mb = b[0].instanceMatrix.array, cb = b[0].instanceColor.array, rad = D.z, near = D.s && D.tr ? 30 * 30 : 100; let na = 0, nb = 0;
      for (let i = 0; i < S.n; i++) {
        const dx = S.x[i] - cx, dz = S.z[i] - cz, d2 = dx * dx + dz * dz; if (d2 > F2) continue; if (d2 > near) { const dy = S.y[i] + rad * 0.8 - cy, al = dx * fx + dy * fy + dz * fz, pr = Math.sqrt(Math.max(0, d2 + dy * dy - al * al)); if (pr * ch - al * sh > rad) continue; }
        const hi = b === a || d2 < h2, M1 = hi ? ma : mb, C1 = hi ? ca : cb, j = hi ? na++ : nb++, o = i * 16, p = j * 16; for (let k = 0; k < 16; k++) M1[p + k] = S.m[o + k]; C1[j * 3] = S.c[i * 3]; C1[j * 3 + 1] = S.c[i * 3 + 1]; C1[j * 3 + 2] = S.c[i * 3 + 2];
        const e = Math.sqrt(d2) / F; if (e > 0.82) { const s = 1 - (e - 0.82) / 0.18; for (let k = 0; k < 11; k++) if (k % 4 !== 3) M1[p + k] *= s; }
      }
      S.v.forEach((v, q) => { const n = q ? nb : na, m0 = v[0]; v.forEach((im, k) => { im.count = n; im.visible = n > 0; if (!n) return; if (k) { im.instanceMatrix = m0.instanceMatrix; im.instanceColor = m0.instanceColor; } }); if (n) { m0.instanceMatrix.clearUpdateRanges?.(); m0.instanceMatrix.needsUpdate = true; m0.instanceColor.needsUpdate = true; } });
    }
  }
  top(x, z) { return this.floor(x, 99, z, 0.05); }

  /* ---- visoka trava in ločje ---- */
  patch(x, z, r, o = {}) { this.patches.push({ x, z, r, sx: this.r(0.85, 1.12), ph: this.r(0, 9), reed: o.reed ? 1 : 0, h: o.h || this.r(0.7, 0.85) }); }
  cv(p, x, z) { const dx = (x - p.x) * p.sx, dz = (z - p.z) / p.sx, d = Math.hypot(dx, dz), a = Math.atan2(dz, dx), R = p.r * (0.9 + 0.16 * Math.sin(a * 3 + p.ph) + 0.08 * Math.sin(a * 7 - p.ph)); return smooth(R + 0.25, R - 0.75, d); }
  growTall() {
    for (const p of this.patches) {
      const R = p.r * 1.35, n = Math.ceil(R * R * 4 * (LITE ? 2 : 4.4)), A = [], B = []; for (let i = 0; i < n; i++) { const dx = this.r(-R, R), dz = this.r(-R, R), c = this.cv(p, p.x + dx, p.z + dz); if (c < this.r(0.05, 0.5)) continue; const hy = this.H(p.x + dx, p.z + dz); if (this.waterY !== undefined && (p.reed ? hy > this.waterY + 0.35 || hy < this.waterY - 0.55 : hy < this.waterY + 0.2)) continue; A.push([dx, dz, this.r(0, TAU), 0]); B.push(p.h * lerp(0.6, 1, c) * this.r(0.8, 1.1), this.r(0.82, 1.12), p.reed); }
      const N = A.length; if (!N) continue; A.forEach((a, i) => (a[3] = i / N)); const y = this.H(p.x, p.z), g = tuftGeo("t", { aI: new THREE.InstancedBufferAttribute(new Float32Array(A.flat()), 4), aT: new THREE.InstancedBufferAttribute(new Float32Array(B), 3) }, N, R + 2);
      const m = new THREE.Mesh(g, grassMat("t")); m.position.set(p.x, y, p.z); m.receiveShadow = true; this.root.add(m); this.tall.push({ m, g, N, p });
    }
  }
  stepGrass() {}
  /* k = mokrota tal in skal po dežju 0..1 */
  wet(k) { U.wet.value = k; }
  view(i, cam, focus, other) {
    super.view(i, cam, focus, other); this.focus = focus;
    U.hT.value = this.hT; U.cT.value = this.cT; U.gS.value = this.size; U.gN.value = this.seg + 1; U.tip.value.set(this.sp.tip); U.sunH.value.set(this.sunDir.x, 0, this.sunDir.z).multiplyScalar(0.7); U.dn.value = layout.n > 1 ? 0.62 : 1; const mo = this.sp.moss; U.moss.value.set(mo[0], mo[1], mo[2], mo[3]); U.str.value = this.sp.strata || 0;
    this.clouds.position.set(cam.position.x * 0.8, 0, cam.position.z * 0.8); this.clouds.rotation.y = this.time * 0.0012;
    U.f1.value.set(focus.x, focus.y, focus.z, 1); if (other) U.f2.value.set(other.x, other.y, other.z, 1); else U.f2.value.w = 0;
    /* barva megle in svetlobe za meglice in mušice */
    LIGHT.value.copy(sun.color).multiplyScalar(sun.intensity * 0.11).add(CT.copy(hemi.color).multiplyScalar(hemi.intensity * 0.34));
    const cx = cam.position.x, cz = cam.position.z, H2 = this.size / 2;
    for (const k of ["n", "f"]) {
      const [C, R, , den] = LAY[k], G = layer(k), pool = this.pool[k], q = C * 0.72; let u = 0;
      for (let a = Math.floor((cx - R) / C); a <= (cx + R) / C; a++) for (let b = Math.floor((cz - R) / C); b <= (cz + R) / C; b++) {
        const x = (a + 0.5) * C, z = (b + 0.5) * C, d = Math.hypot(x - cx, z - cz); if (d > R + q || Math.abs(x) > H2 - C / 2 || Math.abs(z) > H2 - C / 2 || (k === "f" && d < 27 - q)) continue; const key = k + a + "," + b; let mx = this._gm?.get(key); if (mx === undefined) { if (!this._gm) this._gm = new Map(); mx = 0; let y0 = 1e9, y1 = -1e9; for (let e = 0; e < 25; e++) { const X = x + (e % 5 - 2) * C / 4, Z = z + ((e / 5 | 0) - 2) * C / 4, iu = clamp(Math.round((X + H2) / this.cell), 0, this.seg), iv = clamp(Math.round((Z + H2) / this.cell), 0, this.seg); mx = Math.max(mx, THREE.DataUtils.fromHalfFloat(this.hT.image.data[(iv * (this.seg + 1) + iu) * 4 + 1])); const h = this.hs[iv * (this.seg + 1) + iu]; y0 = Math.min(y0, h); y1 = Math.max(y1, h); } this._gm.set(key, mx = [mx, (y0 + y1) / 2]); }
        if (mx[0] < 0.02) continue;
        const e = Math.max(0, d - q), dn = den(e) * U.dn.value * Math.min(1, mx[0] + 0.05); let lv = LV.length - 1; while (lv && LV[lv] < dn) lv--; const m = pool[u] || (pool[u] = (() => { const o = new THREE.Mesh(G[0][0][0], grassMat(k)); o.userData.shared = true; o.receiveShadow = true; this.root.add(o); return o; })());
        u++; m.visible = true; m.geometry = G[(a * 7 + b * 13 + 9999) % 3][e > 8 ? 1 : 0][lv]; m.position.set(x, mx[1], z);
      }
      for (; u < pool.length; u++) pool[u].visible = false;
    }
    for (const t of this.tall) { const d = Math.max(0, Math.hypot(t.p.x - cx, t.p.z - cz) - t.p.r); t.m.visible = d < 130; t.g.instanceCount = Math.ceil(t.N * Math.min(1, lerp(1, 0.16, smooth(12, 75, d)) + 0.02)); }
    cam.updateMatrixWorld(); this.emit(cam);
  }
  finish() {
    for (const G of this.rk.values()) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(G.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(G.n, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(G.c, 3)); g.setIndex(G.i); const m = new THREE.Mesh(g, rockM); m.castShadow = m.receiveShadow = true; this.root.add(m); } this.rk.clear();
    this.raise(); this.growTall(); super.finish();
  }
  dispose() { super.dispose(); this.hT.dispose(); this.cT.dispose(); if (this.water) this.water.material.dispose(); if (this.texs) for (const t of this.texs) t.dispose(); U.hT.value = U.cT.value = null; U.wet.value = 0; U.cave.value.w = 0; }
}
const CT = new THREE.Color();
export const LIGHT = { value: new THREE.Color(0.5, 0.5, 0.5) };

/* ===========================================================
   DROBNA ŽIVLJENJA IN OZRAČJE
   =========================================================== */
/* svetleče pike okrog kamere: kresnice (ponoči) ali cvetni prah (podnevi); lebdijo nad tlemi */
export function motes(W, n, o) {
  const p = new Float32Array(n * 3), g = new THREE.BufferGeometry(), R = mulb(n); for (let i = 0; i < n * 3; i++) p[i] = R(); g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  const u = { c: { value: V(0, 0, 0) }, t: wind, op: { value: 0 }, col: { value: new THREE.Color(...o.col) }, hT: U.hT, gS: U.gS, px: { value: 900 }, L: o.lit ? LIGHT : { value: new THREE.Color(1, 1, 1) } }, rr = o.R || 26;
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: `uniform vec3 c; uniform float t, op, gS, px; uniform sampler2D hT; varying float a; void main(){ vec3 q = position; float s = q.x*37.+q.z*91.; vec2 w = q.xz*${(rr * 2).toFixed(1)}+vec2(sin(t*.31+s),cos(t*.27+s*1.7))*${(o.mv || 1.6).toFixed(1)}+vec2(t*${(o.dr || 0).toFixed(2)},0.); w = mod(w-c.xz+${rr.toFixed(1)}, ${(rr * 2).toFixed(1)})-${rr.toFixed(1)}+c.xz; float h = textureLod(hT, w/gS+.5, 0.).r; vec3 P = vec3(w.x, h+${(o.y0 || 0.3).toFixed(2)}+q.y*${(o.y1 || 2).toFixed(2)}+sin(t*.7+s*3.)*.25, w.y); vec4 v = viewMatrix*vec4(P,1.); float d = length(w-c.xz); a = op*${o.blink ? "smoothstep(.1,.9,sin(t*(1.2+q.y)+s*5.))" : "(.5+.5*sin(t*.8+s*4.))"}*smoothstep(${rr.toFixed(1)},${(rr * 0.6).toFixed(1)},d); gl_Position = projectionMatrix*v; gl_PointSize = a > .003 ? clamp(${o.size.toFixed(3)}*px/max(.4,-v.z), 1., 60.) : 0.; }`,
    fragmentShader: `uniform vec3 col, L; varying float a; void main(){ float r = length(gl_PointCoord-.5)*2.; if(r > 1.) discard; float k = pow(1.-r, 2.2)+smoothstep(.32,.12,r)*1.4; gl_FragColor = vec4(col*L*k*a, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); m.frustumCulled = false; m.renderOrder = 6; W.root.add(m);
  m.onBeforeRender = (r, s, cam) => { u.c.value.copy(cam.position); u.px.value = r.getDrawingBufferSize(_p2).y * cam.projectionMatrix.elements[5] * 0.5; m.material.uniformsNeedUpdate = true; }; return { m, op: u.op };
}
const _p2 = new THREE.Vector2();
/* meglice, dim, pršec: ploskvice proti kameri; e = [x,y,z, velikost, vx,vy,vz, trajanje, gostota] */
export function mist(W, list, o = {}) {
  const n = list.length, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), a = new Float32Array(n * 4), b = new Float32Array(n * 4), c = new Float32Array(n * 2), R = mulb(n + 5); g.index = q.index; g.setAttribute("position", q.attributes.position); g.setAttribute("uv", q.attributes.uv);
  list.forEach((e, i) => { a.set([e[0], e[1], e[2], e[3]], i * 4); b.set([e[4], e[5], e[6], e[7]], i * 4); c.set([R(), e[8] ?? 1], i * 2); }); g.setAttribute("a", new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute("b", new THREE.InstancedBufferAttribute(b, 4)); g.setAttribute("e", new THREE.InstancedBufferAttribute(c, 2)); g.instanceCount = n;
  const u = { t: wind, tx: { value: T.smoke }, op: { value: 1 }, L: LIGHT, tn: { value: new THREE.Color(o.c || "#ffffff") } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: `attribute vec4 a, b; attribute vec2 e; uniform float t; varying vec2 vU; varying float vA, vH; void main(){ float k = fract(t/b.w+e.x); vec3 p = a.xyz+b.xyz*k*b.w; float s = a.w*(${o.grow ? ".35+k*1.1" : ".8+k*.4"}); vA = e.y*smoothstep(0.,.22,k)*smoothstep(1.,.55,k); vec4 v = viewMatrix*vec4(p,1.); float an = e.x*40.+k*(e.x-.5)*1.6; vec2 q = mat2(cos(an),sin(an),-sin(an),cos(an))*position.xy; v.xy += q*s; vH = ${o.flat ? "smoothstep(-.9, .7, p.y+q.y*s-a.y)" : "1."}; vA *= smoothstep(${o.flat ? "4.,14." : "1.,4."},-v.z); vU = uv; gl_Position = projectionMatrix*v; }`,
    fragmentShader: `uniform sampler2D tx; uniform vec3 L, tn; uniform float op; varying vec2 vU; varying float vA, vH; void main(){ float k = texture2D(tx, vU).a; gl_FragColor = vec4(L*tn, k*vA*op*vH*vH); if(gl_FragColor.a < .004) discard;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); m.frustumCulled = false; m.renderOrder = 5; W.root.add(m); return { m, op: u.op };
}
/* sončni žarki skozi krošnje: mehki stebri svetlobe vzdolž smeri sonca; pts = [x, y, z, širina] */
export function sunbeams(W, pts, len = 15) {
  const g = new THREE.InstancedBufferGeometry(), n = pts.length; g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); g.setAttribute("a", new THREE.InstancedBufferAttribute(new Float32Array(pts.flat()), 4)); g.instanceCount = n;
  const u = { t: wind, op: { value: 0 }, d: { value: V(0, 1, 0) }, c: { value: new THREE.Color() } }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: `attribute vec4 a; uniform vec3 d; uniform float t; varying vec2 v; varying float k; void main(){ vec3 p = a.xyz+d*position.y*${len.toFixed(1)}, s = normalize(cross(d, cameraPosition-p)); float D = distance(a.xz, cameraPosition.xz); v = vec2(position.x, position.y); k = (.6+.4*sin(t*.35+a.x*3.+a.z))*smoothstep(4.,11.,D)*smoothstep(75.,40.,D); gl_Position = projectionMatrix*viewMatrix*vec4(p+s*position.x*a.w,1.); }`,
    fragmentShader: `uniform vec3 c; uniform float op; varying vec2 v; varying float k; void main(){ float e = 1.-v.x*v.x; gl_FragColor = vec4(c*op*k*e*e*smoothstep(0.,.25,v.y)*smoothstep(1.,.55,v.y)*(.75+.25*sin(v.x*7.+1.)), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); m.frustumCulled = false; m.renderOrder = 4; W.root.add(m); m.onBeforeRender = () => { u.d.value.copy(W.sunDir); u.c.value.copy(sun.color).multiplyScalar(sun.intensity * 0.05); m.material.uniformsNeedUpdate = true; }; return { m, op: u.op };
}
/* metulji: dve krili, ki mahata, let v zankah okrog cvetočih mest */
export function butterflies(W, spots, n, cols, o = {}) {
  const g = new THREE.BufferGeometry(), P = [], I = []; for (const [cx, cz, rx, rz] of [[0.52, -0.3, 0.5, 0.42], [0.42, 0.34, 0.38, 0.36]]) { const o = P.length / 3; P.push(0, 0, cz * 0.35); for (let k = 0; k <= 10; k++) { const a = k / 10 * TAU; P.push(Math.max(0, cx + Math.cos(a) * rx), 0, cz + Math.sin(a) * rz); } for (let k = 1; k <= 10; k++) I.push(o, o + k + 1, o + k); }
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8, emissive: "#ffffff", emissiveIntensity: 0.02 }), n * 2), R = mulb(n * 3 + 1), B = []; im.frustumCulled = false; im.castShadow = false; W.root.add(im);
  for (let i = 0; i < n; i++) { const s = spots[i % spots.length]; B.push({ s, a: R() * TAU, k: 0.6 + R() * 0.8, r: 1 + R() * (s[2] || 5), h: 0.5 + R() * 1.1, z: (o.size || 0.055) * (0.8 + R() * 0.5), f: R() * 9 }); const c = new THREE.Color(cols[i % cols.length]); im.setColorAt(i * 2, c); im.setColorAt(i * 2 + 1, c); }
  const A = new THREE.Matrix4(), Q = new THREE.Matrix4(), D = new THREE.Object3D(); return { m: im, tick(t, vis) { im.visible = vis; if (!vis) return; B.forEach((b, i) => { const a = b.a + t * 0.22 * b.k, x = b.s[0] + Math.cos(a) * b.r + Math.sin(t * 0.9 * b.k + b.f) * 0.9, z = b.s[1] + Math.sin(a * 1.3 + b.f) * b.r + Math.cos(t * 1.1 * b.k + b.f * 2) * 0.8, y = Math.max(W.H(x, z), W.waterY ?? -99) + b.h + Math.sin(t * 1.7 * b.k + b.f) * 0.3 + Math.sin(t * 9 + b.f) * 0.03, X = b.x ?? x, Z = b.z0 ?? z; if (Math.hypot(x - X, z - Z) > 1e-4) b.y = Math.atan2(-(x - X), -(z - Z)); b.x = x; b.z0 = z; D.position.set(x, y, z); D.rotation.set(-0.25, b.y || 0, 0); D.scale.setScalar(b.z); D.updateMatrix(); const fl = Math.sin(t * (o.beat || 15) * b.k + b.f * 5) * 0.95 + 0.25; for (const e of [0, 1]) { A.makeRotationZ(fl); if (e) A.premultiply(Q.makeScale(-1, 1, 1)); Q.multiplyMatrices(D.matrix, A); im.setMatrixAt(i * 2 + e, Q); } }); im.instanceMatrix.needsUpdate = true; } };
}
/* listje, ki počasi pada s krošenj okrog igralca */
export function fallingLeaves(W, n, cols) {
  const g = new THREE.CircleGeometry(0.045, 6); g.scale(1, 0.58, 1); const im = new THREE.InstancedMesh(g, petM.clone(), n), R = mulb(n), L = [], D = new THREE.Object3D(); im.material.vertexColors = false; im.frustumCulled = false; W.root.add(im); for (let i = 0; i < n; i++) { L.push({ x: R() * 40 - 20, z: R() * 40 - 20, y: R() * 9, v: 0.45 + R() * 0.4, f: R() * 9 }); im.setColorAt(i, new THREE.Color(cols[i % cols.length])); }
  return { m: im, tick(dt, t, c) { if (!c) return; L.forEach((l, i) => { l.y -= l.v * dt; l.x += Math.sin(t * 1.3 + l.f) * 0.5 * dt + 0.15 * dt; l.z += Math.cos(t * 1.1 + l.f) * 0.4 * dt; if (l.y < 0) l.y = 9; let x = l.x, z = l.z; x = ((x - c.x + 20) % 40 + 40) % 40 - 20 + c.x; z = ((z - c.z + 20) % 40 + 40) % 40 - 20 + c.z; D.position.set(x, W.H(x, z) + 0.03 + l.y, z); D.rotation.set(Math.sin(t * 2.1 + l.f) * 1.1 - 1.2, l.f + t * 0.8, Math.cos(t * 1.7 + l.f) * 0.8); D.updateMatrix(); im.setMatrixAt(i, D.matrix); }); im.instanceMatrix.needsUpdate = true; } };
}
export { shO };

/* smerokaz: deske z napisi v VELIKIH TISKANIH črkah; l = [[napis, yaw kam kaže], …] */
export function signpost(W, x, z, l) {
  const y = W.H(x, z); limb(W.b, barkM, [[x, y - 0.4, z], [x + 0.02, y + 1, z], [x, y + 1.15 + l.length * 0.42, z]], [0.1, 0.085, 0.075], "#a08a6c", 9, 2); W.solid(x - 0.12, y, z - 0.12, x + 0.12, y + 2, z + 0.12, { cx: x, cz: z, cr: 0.12, see: true }); W.take(x, z, 1.1);
  l.forEach(([s, yaw], i) => {
    const w = 0.62 + s.length * 0.17, h = 0.34, sh = new THREE.Shape(); sh.moveTo(-0.18, -h / 2); sh.lineTo(w - 0.24, -h / 2); sh.lineTo(w, 0); sh.lineTo(w - 0.24, h / 2); sh.lineTo(-0.18, h / 2); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }), a = yaw + Math.PI / 2, Y = y + 1.1 + i * 0.42, m = TM(x, Y, z, 0, a, 0); W.b.geo(M.matte, g, m.clone().multiply(TM(0, 0, 0.07)), "#c79a62");
    /* napis na obeh straneh deske */
    for (const e of [1, -1]) { const t = tex(256, (c, S) => { c.save(); c.scale(1, (w - 0.1) / h); const H = S * h / (w - 0.1); c.textAlign = "center"; c.textBaseline = "middle"; let f = H * 0.78; const F = () => (c.font = `900 ${f}px "Arial Rounded MT Bold", Arial, sans-serif`); F(); const L = c.measureText(s).width; if (L > S * 0.88) { f *= S * 0.88 / L; F(); } c.fillStyle = "#33200f"; c.fillText(s, S * 0.47, H * 0.54); c.restore(); });
      const q = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.9 })); q.matrixAutoUpdate = false; q.matrix.copy(m).multiply(TM(w * 0.42, 0, e > 0 ? 0.136 : 0.054, 0, e > 0 ? 0 : Math.PI, 0)); q.receiveShadow = true; W.root.add(q); W.texs = (W.texs || []).concat(t); }
  });
}
/* luknja v nasipu ali skali: (x, z) = sredina kamna, (nx, nz) = smer vhoda, r = polmer, h = višina sredine nad tlemi */
export function burrow(W, x, z, nx, nz, r, h, col) {
  const y = W.H(x, z) + h, q = W.ray(V(x + nx * 5, y, z + nz * 5), V(-nx, 0, -nz), 5), D = q ? 5 - q.t : r * 3, at = (a, k, d) => [x + nx * d + Math.cos(a) * k * nz, y + Math.sin(a) * k, z + nz * d - Math.cos(a) * k * nx];
  W.b.geo(M.matte, new THREE.CircleGeometry(r, 22), TM(x + nx * (D + r * 0.34), y, z + nz * (D + r * 0.34), 0, Math.atan2(nx, nz), 0), "#120b06"); limb(W.b, M.matte, Array.from({ length: 13 }, (_, i) => at(i / 12 * TAU, r * 1.05, D)), [r * 0.24, r * 0.3, r * 0.24], col, 8, 2);
  /* zemlja, ki jo je žival izkopala */
  const R = mulb(x * 31 | 0); for (let i = 0; i < 16; i++) { const a = (R() - 0.5) * 2.4, d = D + r * (0.35 + R() * 1.8), px = x + nx * d + nz * Math.sin(a) * r * 1.4, pz = z + nz * d - nx * Math.sin(a) * r * 1.4, s = r * (0.12 + R() * 0.2); W.b.sph(M.matte, px, W.H(px, pz) + s * 0.2, pz, s * 0.8, col, 1.3, 0.45, 1.1); }
}
/* domovi: točke dejanj z višino tal. a = { dejanje: [x, z, kamX, kamZ, {y, perch}] } */
export function home(W, x, z, r, a, o = {}) { const acts = {}; for (const k in a) { const [px, pz, tx, tz, q = {}] = a[k]; acts[k] = { x: px, y: q.y ?? (q.top ? W.top(px, pz) : W.floor(px, W.H(px, pz) + 0.3, pz)), z: pz, yaw: face(px, pz, tx, tz) }; if (q.perch || q.top) acts[k].perch = true; } return Object.assign({ x, y: W.H(x, z), z, r, acts }, o); }
