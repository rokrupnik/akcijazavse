/* ===========================================================
   LAČNI LEVČEK — savana: šest zemljevidov (teren, trava, drevesa,
   skale, voda, obzorje). Temelji na pogonu iz games/sokol/.
   (x = desno, -z = naprej; yaw 0 gleda proti -z)
   =========================================================== */
import { THREE, TAU, LITE, lerp, clamp, smooth, V, T, M, tex, Batch, TM, wind, THRU, layout } from "../sokol/core.js";
import { World, noise, fbm } from "../sokol/world.js";

/* ---------- 3D šum za skale ---------- */
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
function n3(x, y, z) {
  const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), u = x - a, v = y - b, w = z - c, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v), r = w * w * (3 - 2 * w);
  const l = (k) => lerp(lerp(h3(a, b, c + k), h3(a + 1, b, c + k), p), lerp(h3(a, b + 1, c + k), h3(a + 1, b + 1, c + k), p), q);
  return lerp(l(0), l(1), r) * 2 - 1;
}

/* ===========================================================
   MATERIALI (enkrat za vse zemljevide, da se senčilniki ne prevajajo znova)
   =========================================================== */
const U = { hT: { value: null }, cT: { value: null }, gS: { value: 420 }, gN: { value: 265 }, f1: { value: new THREE.Vector4() }, f2: { value: new THREE.Vector4() }, sunH: { value: V(0, 0, 0) }, dn: { value: 1 }, tip: { value: new THREE.Color() } };

/* drobni listi akacije: vejice z nizi lističev */
const acaT = tex(512, (x, s) => {
  x.lineCap = "round"; const R = Math.random;
  for (let i = 0; i < 95; i++) {
    const a = R() * TAU, d = Math.sqrt(R()) * 178, px = s / 2 + Math.cos(a) * d, py = s / 2 + Math.sin(a) * d, q = a + (R() - 0.5) * 2.2, L = 34 + R() * 34, v0 = 120 + R() * 110;
    x.strokeStyle = `rgba(${v0 * 0.8 | 0},${v0 * 0.72 | 0},${v0 * 0.5 | 0},1)`; x.lineWidth = 1.6; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(q) * L, py + Math.sin(q) * L); x.stroke();
    for (let k = 0; k < 9; k++) for (const e of [-1, 1]) {
      const t = (k + 0.6) / 9, w = 1 - Math.abs(t - 0.45) * 0.9, an = q + e * (1.15 - t * 0.4), l = 12 * w + 3, v = v0 + (R() - 0.5) * 60 | 0, bx = px + Math.cos(q) * L * t, by = py + Math.sin(q) * L * t;
      x.fillStyle = `rgb(${v * 0.95 | 0},${v},${v * 0.72 | 0})`; x.beginPath(); x.ellipse(bx + Math.cos(an) * l * 0.55, by + Math.sin(an) * l * 0.55, l * 0.62, 3.1, an, 0, TAU); x.fill();
    }
  }
});
const acaM = M.leaf.clone(); acaT.premultiplyAlpha = true; acaT.needsUpdate = true; acaM.map = acaT; acaM.onBeforeCompile = M.leaf.onBeforeCompile; acaM.alphaTest = 0.36;

const WPOS = (s, extra = "", body = "") => { s.vertexShader = `varying vec3 vWp, vWn;\n${extra}\n` + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n 
#ifdef USE_INSTANCING
 vWp = (modelMatrix*instanceMatrix*vec4(position,1.)).xyz; vWn = mat3(instanceMatrix)*objectNormal;
#else
 vWp = (modelMatrix*vec4(position,1.)).xyz; vWn = objectNormal;
#endif
 ${body}`); };
/* relief: višina h(p) se prebere še malo desno in malo više, zato ni kockastih robov */
/* barva med oglišči pri mehčanju robov uide čez meje (svetle in črne pike), zato jo omejimo */
const VCOL = (f) => f.replace("#include <color_fragment>", "diffuseColor.rgb *= clamp(vColor, 0., 2.);");
const BUMP = (h, k) => `#include <normal_fragment_maps>\n { vec3 px = dFdx(vWp), py = dFdy(vWp), sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), R1 = cross(sy, normal), R2 = cross(normal, sx); float dt = dot(sx, R1)*faceDirection, kk = ${k}/(1.+length(vViewPosition)*.05), h0 = ${h}(vWp), dx = ${h}(vWp+px)-h0, dy = ${h}(vWp+py)-h0; normal = normalize(abs(dt)*normal - sign(dt)*(dx*kk*R1 + dy*kk*R2) + normal*1e-9); }`;
/* granit: tekstura iz treh smeri (brez raztegnjenih robov), razpoke, lišaji, temne sledi vode */
const rockM = new THREE.MeshStandardMaterial({ map: T.rock, vertexColors: true, roughness: 0.94 });
rockM.onBeforeCompile = (s) => {
  WPOS(s); s.fragmentShader = s.fragmentShader.replace("#include <map_pars_fragment>", "#include <map_pars_fragment>\nvarying vec3 vWp, vWn; vec2 rkU(vec3 p){ vec3 a = abs(vWn); return a.y > max(a.x,a.z) ? p.xz : a.x > a.z ? p.zy : p.xy; }\n float rkH(vec3 p){ vec2 u = rkU(p); return texture2D(map, u*.19).g*1.5+texture2D(map, u*.83).g*.38+smoothstep(.0,.09,abs(texture2D(map, u*.071).g-.70))*.35; }\n#define TR(k) (texture2D(map, vWp.zy*k).rgb*bw.x+texture2D(map, vWp.xz*k).rgb*bw.y+texture2D(map, vWp.xy*k).rgb*bw.z)\n").replace("#include <map_fragment>", `
    vec3 wn = normalize(vWn), bw = pow(abs(wn), vec3(5.)); bw /= bw.x+bw.y+bw.z;
    vec3 r1 = TR(.19), r2 = TR(.83), r3 = TR(.037), r4 = TR(.09).yzx; float l1 = dot(r1, vec3(.34)), l2 = dot(r2, vec3(.34)), l3 = dot(r3, vec3(.34)), l4 = dot(r4, vec3(.34));
    vec3 q = vec3((.2+l1*.72)*(.4+l2*.86)*(.55+l3*.75))*1.42;
    float ck = smoothstep(.0,.05,abs(texture2D(map, rkU(vWp)*.071).g-.70)); q *= mix(.72,1.,ck);
    q *= mix(vec3(1.10,.96,.86), vec3(.94,1.,1.04), smoothstep(.55,.8,l3));
    float li = smoothstep(.70,.80,l4*.55+l2*.45+wn.y*.05); q = mix(q, vec3(.80,.74,.46)*(.45+l2*.8), li*.42*smoothstep(-.1,.5,wn.y));
    float st = smoothstep(.62,.8, texture2D(map, vec2((vWp.x+vWp.z)*.16, vWp.y*.012)).r); q *= 1.-st*.3*(1.-abs(wn.y));
    diffuseColor.rgb *= q;`).replace("#include <normal_fragment_maps>", BUMP("rkH", ".075")); s.fragmentShader = VCOL(s.fragmentShader);
};
/* tla savane: suha trava, prst, blato in kamnite strmine (aK = trava, skala, vlaga) */
const landM = new THREE.MeshStandardMaterial({ map: T.ground, vertexColors: true, roughness: 0.96 });
landM.onBeforeCompile = (s) => {
  s.uniforms.turf = { value: T.turf }; s.uniforms.rk = { value: T.rock }; WPOS(s, "attribute vec3 aK; varying vec3 vK;", "vK = aK;");
  s.fragmentShader = s.fragmentShader.replace("#include <map_pars_fragment>", "#include <map_pars_fragment>\nvarying vec3 vWp, vWn, vK; uniform sampler2D turf, rk; float gdH(vec3 p){ vec2 g = p.xz/6.; float d = mix(texture2D(map, g).g*.75, texture2D(turf, g*3.1).g*.17, clamp(vK.x,0.,1.)); if(vK.y > .01){ vec3 a = abs(vWn); vec2 u = a.y > max(a.x,a.z) ? p.xz : a.x > a.z ? p.zy : p.xy; d = mix(d, texture2D(rk, u*.19).g*1.3, clamp(vK.y,0.,1.)); } return d; }\n").replace("#include <map_fragment>", `
    vec2 g = vWp.xz/6.; vec3 a = texture2D(map, g).rgb, b = texture2D(map, g.yx*.19+.37).rgb, c = texture2D(map, g*4.3).rgb, e = texture2D(map, g*.031).rgb; b = mix(vec3(.77), b, .5); float big = texture2D(map, g*.013+.4).g*.6+e.g*.4;
    vec3 q = clamp((a*.5+b*.5)*(.42+c)*(.38+e*1.1)*1.12, 0., 1.6); { float pt = smoothstep(.45,.62, texture2D(map, g*.13+.2).g*.55+b.g*.45); q *= mix(vec3(.80,.78,.78), vec3(1.10,1.07,1.02), pt); float cr = smoothstep(.0,.07, abs(texture2D(rk, g*1.9).g-.69)); q *= mix(1., mix(.72,1.,cr), .55); }
    float t1 = texture2D(turf, g*3.1).g, t2 = texture2D(turf, g.yx*1.27+.21).g, tt = mix(t1,t2,.45);
    vec3 gq = vec3(.56+.8*tt)*(.55+b*.72)*mix(vec3(1.16,1.0,.8), vec3(.86,.98,.92), smoothstep(.36,.62,big));
    float gk = clamp(vK.x*1.25-(.5-tt)*.6*(1.-vK.x)*2., 0., 1.); q = mix(q, gq, gk);
    if(vK.y > .01){ vec3 wn = normalize(vWn), bw = pow(abs(wn), vec3(5.)); bw /= bw.x+bw.y+bw.z; vec3 r1 = texture2D(rk, vWp.zy*.19).rgb*bw.x+texture2D(rk, vWp.xz*.19).rgb*bw.y+texture2D(rk, vWp.xy*.19).rgb*bw.z, r2 = texture2D(rk, vWp.zy*.83).rgb*bw.x+texture2D(rk, vWp.xz*.83).rgb*bw.y+texture2D(rk, vWp.xy*.83).rgb*bw.z; float rr = smoothstep(.25,.75, vK.y+(r1.g-.7)*.8); q = mix(q, (r1*.62+.25)*(.45+r2*.8), rr); }
    q *= mix(vec3(1.), vec3(.52,.47,.43), vK.z);
    diffuseColor.rgb *= q;`).replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .38, vK.z*.8);").replace("#include <normal_fragment_maps>", BUMP("gdH", ".08")); s.fragmentShader = VCOL(s.fragmentShader);
};

/* ---------- trava: višina, gostota in barva tal prihajajo iz tekstur, zato se nič ne preračunava na procesorju ----------
   n = kratka pri igralcu, f = redka v daljavi, t = visoka za skrivanje */
const bladeM = {};
function grassMat(kind) {
  if (bladeM[kind]) return bladeM[kind];
  const m = bladeM[kind] = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide });
  m.customProgramCacheKey = () => "savtrava" + kind;
  const rank = { n: "q = hh.g*mix(1.,.2,smoothstep(5.,27.,ds))*dn; sc = clamp((q-aI.w)*7.,0.,1.)*smoothstep(37.,29.,ds);", f: "q = hh.g*mix(1.,.45,smoothstep(40.,120.,ds))*dn; sc = clamp((q-aI.w)*7.,0.,1.)*smoothstep(27.,36.,ds)*smoothstep(128.,96.,ds);", t: "q = mix(1.,.16,smoothstep(12.,75.,ds))*mix(1.,dn,.5); sc = clamp((q-aI.w)*7.,0.,1.);" }[kind];
  m.onBeforeCompile = (s) => {
    for (const k of ["hT", "cT", "gS", "gN", "f1", "f2", "sunH", "dn", "tip"]) s.uniforms[k] = U[k]; s.uniforms.wt = wind;
    s.vertexShader = `attribute vec4 aI; ${kind === "t" ? "attribute vec3 aT;" : ""} uniform sampler2D hT, cT; uniform float gS, gN, dn, wt; uniform vec4 f1, f2; uniform vec3 sunH, tip; vec3 gP;
      float segD(vec2 p, vec2 a, vec2 b){ vec2 d = b-a; float t = clamp(dot(p-a,d)/max(dot(d,d),.01), 0., .9); return length(p-a-d*t); }\n` + s.vertexShader.replace("#include <color_vertex>", `#include <color_vertex>
      { vec2 w0 = modelMatrix[3].xz + aI.xy; vec4 hh = textureLod(hT, ((w0/gS+.5)*(gN-1.)+.5)/gN, 0.); vec3 cc = textureLod(cT, ((w0/gS+.5)*(gN-1.)+.5)/gN, 0.).rgb;
        float ds = distance(w0, cameraPosition.xz), q, sc, r1 = fract(aI.z*7.13), r2 = fract(aI.z*3.77), tt = color.r; ${rank}
        float an = sin(w0.x*.11+sin(w0.y*.07)*2.)*sin(w0.y*.13+1.7), sz = ${kind === "t" ? "aT.x" : "(.62+r1*.75)*hh.b"}*sc, wd = 1.+ds*${kind === "f" ? ".02" : kind === "t" ? ".03" : ".045"};
        float ca = cos(aI.z), sa = sin(aI.z); vec3 p = position; p.xz = mat2(ca,sa,-sa,ca)*p.xz; vec2 ax = mat2(ca,sa,-sa,ca)*color.gb; p.xz += ax*wd; p.xz *= max(sz,.001) > .002 ? mix(1., sz, .5) : 0.; p.y *= sz;
        ${kind === "f" ? "" : `float sd = f1.w > 0. ? segD(w0, cameraPosition.xz, f1.xz) : 9.; p.y *= mix(${kind === "t" ? ".22" : ".55"}, 1., smoothstep(.35, ${kind === "t" ? "1.35" : "1.1"}, sd)); ds = max(ds, .01); ${kind === "t" ? "if(f1.w > 0.) p.y *= mix(.3, 1., smoothstep(.7, 2.1, ds));" : ""}`}
        float gu = sin(wt*.8+w0.x*.09+w0.y*.06)*.5+.6, wv = (sin(wt*1.8+w0.x*.35+w0.y*.22+r2)*.5+sin(wt*3.1+w0.x*.9+r1*3.)*.22)*gu, bk = tt*tt*p.y; p.x += wv*bk*.42+bk*.10; p.z += wv*bk*.26;
        ${kind === "f" ? "" : "vec2 e = w0-f1.xz; float l = length(e); if(f1.w > 0. && l < 1.25){ float k = 1.-l/1.25; p.xz += e/max(l,.05)*k*tt*.55; p.y *= 1.-k*.45; } e = w0-f2.xz; l = length(e); if(f2.w > 0. && l < 1.25){ float k = 1.-l/1.25; p.xz += e/max(l,.05)*k*tt*.55; p.y *= 1.-k*.45; }"}
        gP = vec3(aI.x+p.x, hh.r-.04*step(.001,sc)-modelMatrix[3].y+p.y, aI.y+p.z);
        vec3 tc = ${kind === "t" ? "mix(cc*.34, mix(tip*.70, cc*1.1, .5), smoothstep(.0,.8,tt))*mix(vec3(1.), aT.yyy, 1.)*mix(vec3(1.),vec3(.55,.92,.42),aT.z)" : "cc*mix(.55, 1.2, tt)"}; tc = mix(tc, tip*${kind === "t" ? ".95" : ".85"}, tt*tt*${kind === "t" ? ".3" : ".3"});
        vColor = tc*mix(vec3(.88,.97,.86), vec3(1.12,1.02,.84), clamp(an*.6+.3+(r2-.5)*.7,0.,1.))*(.8+r1*.4); }`)
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal = normalize(vec3(sunH.x, 1., sunH.z));").replace("#include <begin_vertex>", "vec3 transformed = gP;");
    s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace("gl_FrontFacing ? 1.0 : - 1.0", "1.0")).replace("#include <lights_fragment_end>", THRU(".22")); s.fragmentShader = VCOL(s.fragmentShader);
  };
  return m;
}
/* lubje, ki se ponavlja brez šivov: podolgovate luske in razpoke */
const barkT = tex(256, (x, s) => { const R = mulb(12); x.fillStyle = "#a39d94"; x.fillRect(0, 0, s, s); for (let i = 0; i < 520; i++) { const v = 95 + R() * 140 | 0, a = R() * s, b = R() * s, w = 2 + R() * 6, h = 12 + R() * 46, r = (R() - 0.5) * 0.3; x.globalAlpha = 0.18 + R() * 0.4; x.fillStyle = `rgb(${v},${v * 0.96 | 0},${v * 0.9 | 0})`; for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { if (a + dx < -30 || a + dx > s + 30 || b + dy < -40 || b + dy > s + 40) continue; x.beginPath(); x.ellipse(a + dx, b + dy, w / 2, h / 2, r, 0, TAU); x.fill(); } }
  x.lineCap = "round"; for (let i = 0; i < 70; i++) { let a = R() * s, b = R() * s; const p = [[a, b]]; for (let k = 0; k < 5; k++) { a += (R() - 0.5) * 9; b += 5 + R() * 9; p.push([a, b]); } x.globalAlpha = 0.25 + R() * 0.4; x.strokeStyle = "#4a4038"; x.lineWidth = 0.8 + R() * 1.8; for (const dx of [-s, 0, s]) for (const dy of [-s, 0]) { x.beginPath(); p.forEach(([u, v], k) => x[k ? "lineTo" : "moveTo"](u + dx, v + dy)); x.stroke(); } } x.globalAlpha = 1; });
const barkM = M.bark.clone(); barkM.map = barkT; barkM.roughnessMap = null; if (!LITE) { const s = 256, src = barkT.image.getContext("2d").getImageData(0, 0, s, s).data, n = document.createElement("canvas"); n.width = n.height = s; const x = n.getContext("2d"), id = x.createImageData(s, s), h = (i, j) => src[(((j + s) % s) * s + (i + s) % s) * 4] / 255; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const a = (h(i + 1, j) - h(i - 1, j)) * 3.4, b = (h(i, j + 1) - h(i, j - 1)) * 3.4, l = 1 / Math.hypot(a, b, 1), o = (j * s + i) * 4; id.data[o] = 128 - a * l * 127; id.data[o + 1] = 128 + b * l * 127; id.data[o + 2] = 128 + l * 127; id.data[o + 3] = 255; } x.putImageData(id, 0, 0); const t = new THREE.CanvasTexture(n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; barkM.normalMap = t; }
/* oblaki: R = osvetljenost, A = gostota; štirje različni v eni sliki */
let cloudM = null, moonM = null;
function cloudMat() {
  if (cloudM) return cloudM; const S = LITE ? 256 : 512, H = S / 2, D = new Uint8Array(S * 2 * H * 2 * 4), q = new Float32Array(S * H), al2 = new Float32Array(S * H);
  for (let v = 0; v < 4; v++) {
    /* kepe: vsaka je krogla z višino h; ploskev oblaka je njihov ovoj, robovi so skodrani s šumom */
    const C = [], Rn = mulb(v * 31 + 3); for (let i = 0; i < 30; i++) { const a = (i + 0.5) / 30, u = (a * 2 - 1) * 0.8, e = Math.pow(1 - u * u * 1.25, 0.7) * (0.55 + 0.45 * Math.sin(a * (5 + v * 1.7) + v * 2.1) ** 2), k = Rn(), r = 0.06 + 0.17 * e * (0.55 + Rn() * 0.5); C.push([u + (Rn() - 0.5) * 0.1, 0.1 + k * e * 0.62, (Rn() - 0.3) * 0.16, r]); }
    const X0 = 1.0 / S * 2, bilo = (x, y) => { let a = 0, k = 0.5; for (let i = 0; i < 4; i++) { a += Math.abs(noise(x, y, 40 + v * 9 + i)) * k; x *= 2.1; y *= 2.1; k *= 0.55; } return a; };
    for (let j = 0; j < H; j++) for (let i = 0; i < S; i++) { const u = i * X0 - 1, y = j / H, w = bilo(u * 7 + v * 5, y * 3.5) - 0.27, uu = u + w * 0.1, yy = y + w * 0.1; let h = -1, al = -1; for (const c of C) { const dx = (uu - c[0]) * 1.05, dy = (yy - c[1]) * 0.92, d = c[3] * c[3] - dx * dx - dy * dy; if (d > al) al = d; if (d > 0) { const z = c[2] + Math.sqrt(d); if (z > h) h = z; } } q[j * S + i] = h - w * 0.12; al2[j * S + i] = al; }
    for (let j = 0; j < H; j++) for (let i = 0; i < S; i++) { const o0 = j * S + i, y = j / H, f = (a, b) => { const z = q[Math.max(0, Math.min(H - 1, j + b)) * S + Math.max(0, Math.min(S - 1, i + a))]; return z < -0.5 ? q[o0] - 0.02 : z; }, st = Math.max(1, S >> 7), gx = (f(st, 0) - f(-st, 0)) / (st * 2 * X0), gy = (f(0, st) - f(0, -st)) / (st * 2 / H), l = 1 / Math.sqrt(gx * gx + gy * gy + 1), li = clamp(0.34 + (-gx * 0.4 - gy * 0.72 + 0.45) * l * 0.5 + smooth(0.02, 0.6, y) * 0.34, 0, 1), al = smooth(0, 0.0042, al2[o0]) * smooth(0.03, 0.13, y), o = ((j + (v >> 1) * H) * S * 2 + i + (v & 1) * S) * 4; D[o] = li * 255; D[o + 3] = al * 255; }
  }
  const t = new THREE.DataTexture(D, S * 2, H * 2); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return cloudM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: { t: { value: t }, lit: { value: new THREE.Color() }, shd: { value: new THREE.Color() }, op: { value: 1 } }, vertexShader: "varying vec2 vU; varying float vY; void main(){ vU = uv; vY = position.y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec2 vU; varying float vY; uniform sampler2D t; uniform vec3 lit, shd; uniform float op; void main(){ vec4 c = texture2D(t, vU); gl_FragColor = vec4(mix(shd, lit, c.r), c.a*op*smoothstep(20., 190., vY));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
}
/* polna luna s kraterji */
function moonMat() {
  if (moonM) return moonM; const t = tex(256, (x, s) => { const R = mulb(9), c = s / 2, r = s * 0.46; x.beginPath(); x.arc(c, c, r, 0, TAU); x.fillStyle = "#f4f2e4"; x.fill(); x.save(); x.clip(); for (const [a, b, q, k] of [[0.36, 0.34, 0.17, 0.3], [0.55, 0.3, 0.12, 0.28], [0.62, 0.46, 0.15, 0.26], [0.33, 0.56, 0.13, 0.24], [0.48, 0.62, 0.1, 0.18], [0.7, 0.62, 0.07, 0.2]]) for (let i = 0; i < 16; i++) { const px = (a + (R() - 0.5) * q * 1.3) * s, py = (b + (R() - 0.5) * q * 1.3) * s, z = q * s * (0.25 + R() * 0.35), g = x.createRadialGradient(px, py, 0, px, py, z); g.addColorStop(0, `rgba(132,146,176,${k * 0.5})`); g.addColorStop(1, "rgba(132,146,176,0)"); x.fillStyle = g; x.fillRect(0, 0, s, s); }
    for (let i = 0; i < 40; i++) { const a = R() * TAU, d = Math.sqrt(R()) * r * 0.92, z = 1.5 + R() * R() * 9, px = c + Math.cos(a) * d, py = c + Math.sin(a) * d; x.fillStyle = "rgba(120,132,160,.22)"; x.beginPath(); x.arc(px, py, z, 0, TAU); x.fill(); x.fillStyle = "rgba(255,255,250,.35)"; x.beginPath(); x.arc(px + z * 0.18, py + z * 0.18, z * 0.8, 0, TAU); x.fill(); } x.restore(); });
  return moonM = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false, color: new THREE.Color(1.02, 1.06, 1.18) });
}
/* šop bilk: v barvi je zapisano (višina 0..1, širina x, širina z) */
const tufts = {};
function tuft(kind) {
  if (tufts[kind]) return tufts[kind];
  const P = [], C = [], I = [], R = mulb(kind.charCodeAt(0));
  const blade = (ox, oz, a, h, w, bend, seg) => { const o = P.length / 3, dx = Math.cos(a) * w, dz = Math.sin(a) * w; for (let k = 0; k <= seg; k++) { const t = k / seg, q = 1 - t * t * 0.72, bx = ox - Math.sin(a) * bend * t * t, bz = oz + Math.cos(a) * bend * t * t, y = h * (t - t * t * 0.2 * Math.min(1.4, bend / h)); if (k === seg) { P.push(bx, y, bz); C.push(t, 0, 0); } else for (const e of [-1, 1]) { P.push(bx, y, bz); C.push(t, e * dx * q, e * dz * q); } } for (let k = 0; k < seg; k++) { const p = o + k * 2; if (k === seg - 1) I.push(p, p + 1, p + 2); else I.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); } };
  if (kind === "n") for (let k = 0; k < 8; k++) { const a = k * 2.4 + R() * 0.6, r = 0.03 + R() * 0.12; blade(Math.cos(a) * r, Math.sin(a) * r, a * 1.7, 0.15 + R() * 0.24, 0.005 + R() * 0.0036, 0.05 + R() * 0.12, 3); }
  else if (kind === "m") for (let k = 0; k < 6; k++) { const a = k * 2.4 + R() * 0.6, r = 0.03 + R() * 0.14; blade(Math.cos(a) * r, Math.sin(a) * r, a * 1.7, 0.17 + R() * 0.24, 0.0062 + R() * 0.004, 0.05 + R() * 0.12, 1); }
  else if (kind === "f") for (let k = 0; k < 5; k++) { const a = k * 2.4 + R(), r = 0.06 + R() * 0.34; blade(Math.cos(a) * r, Math.sin(a) * r, a * 1.7, 0.26 + R() * 0.2, 0.026 + R() * 0.014, 0.1 + R() * 0.12, 1); }
  else {
    for (let k = 0; k < 10; k++) { const a = k * 2.4 + R() * 0.7, r = 0.03 + R() * 0.2; blade(Math.cos(a) * r, Math.sin(a) * r, a * 1.7, 0.72 + R() * 0.42, 0.0095 + R() * 0.004, 0.16 + R() * 0.32, 4); }
    /* latovje: tanko steblo s svetlim klasom */
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.5, r = 0.05 + R() * 0.1, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 1.06 + R() * 0.2, b = 0.12 + R() * 0.16; blade(x, z, a, h, 0.004, b, 3); const tx = x - Math.sin(a) * b, tz = z + Math.cos(a) * b, ty = h * (1 - 0.2 * b / h), ca = Math.cos(a), sa = Math.sin(a);
      for (let e = 0; e < 6; e++) { const o = P.length / 3, q = -0.17 + e * 0.045, sd = e === 5 ? 0 : e % 2 ? 1 : -1, l = 0.1 + (e === 5 ? 0.03 : 0), px = tx - sa * q * 0.4, pz = tz + ca * q * 0.4, w = 0.0042; for (const f of [-1, 1]) { P.push(px, ty + q * 0.9, pz); C.push(0.96, f * w * ca, f * w * sa); } P.push(px + ca * sd * 0.02 - sa * l * 0.4, ty + q * 0.9 + l, pz + sa * sd * 0.02 + ca * l * 0.4); C.push(1, 0, 0); I.push(o, o + 1, o + 2); } }
  }
  const f = (a) => new THREE.Float32BufferAttribute(a, 3); return tufts[kind] = { position: f(P), color: f(C), normal: f(P.map((_, i) => (i % 3 === 1 ? 1 : 0))), index: I };
}
function mulb(a) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const tuftGeo = (kind, inst, count, rad) => { const t = tuft(kind), g = new THREE.InstancedBufferGeometry(); for (const k of ["position", "color", "normal"]) g.setAttribute(k, t[k]); g.setIndex(t.index); for (const k in inst) g.setAttribute(k, inst[k]); g.instanceCount = count; g.boundingSphere = new THREE.Sphere(V(0, 0, 0), rad); return g; };
/* celice trave se uporabljajo na vseh zemljevidih: [celica, polmer, šopov na celico, stopnje gostote] */
const LAY = { n: [8, 37, LITE ? 300 : 1400, (d) => 1 - 0.8 * smooth(5, 27, d)], f: [24, 128, LITE ? 220 : 760, (d) => 1 - 0.55 * smooth(40, 120, d)] }, LV = [1, 0.88, 0.74, 0.6, 0.45, 0.33, 0.22], layG = {};
function layer(kind) {
  if (layG[kind]) return layG[kind]; const [C, , N] = LAY[kind], R = mulb(kind === "n" ? 77 : 55);
  return layG[kind] = [0, 1, 2].map(() => { const a = new Float32Array(N * 4); for (let i = 0; i < N; i++) a.set([(R() - 0.5) * C, (R() - 0.5) * C, R() * TAU, i / N], i * 4); const at = new THREE.InstancedBufferAttribute(a, 4), mk = (k) => LV.map((l) => tuftGeo(k, { aI: at }, Math.ceil(N * l), C * 0.75 + 2.5)); return kind === "n" ? [mk("n"), mk("m")] : [mk("f"), mk("f")]; });
}

/* ===========================================================
   RASTLINE (geometrija enkrat za vse zemljevide)
   =========================================================== */
const ID = new THREE.Matrix4(), Y = V(0, 1, 0);
/* veja: gladka cev skozi točke */
function limb(b, mat, pts, rad, col, seg = 8, k = 3, ribs) {
  const cv = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), n = (pts.length - 1) * k, P = [], N = [], UV = [], I = [], L = cv.getLength(); let u = V(1, 0, 0);
  for (let i = 0; i <= n; i++) {
    const t = i / n, c = cv.getPoint(t), d = cv.getTangent(t), q = t * (rad.length - 1), a = Math.min(rad.length - 2, q | 0), r = lerp(rad[a], rad[a + 1], q - a); u.addScaledVector(d, -u.dot(d)).normalize(); const w = d.clone().cross(u);
    for (let j = 0; j <= seg; j++) { const an = j / seg * TAU, rr = r * (ribs ? ribs(an, t) : 1), x = Math.cos(an), y = Math.sin(an), nx = u.x * x + w.x * y, ny = u.y * x + w.y * y, nz = u.z * x + w.z * y; P.push(c.x + nx * rr, c.y + ny * rr, c.z + nz * rr); N.push(nx, ny, nz); UV.push(j / seg * Math.max(1, Math.round(rad[0] * 3)), t * L * 0.4); }
    if (i) for (let j = 0; j < seg; j++) { const o = (i - 1) * (seg + 1) + j, e = o + seg + 1; I.push(o, o + 1, e, o + 1, e + 1, e); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I);
  if (ribs) g.computeVertexNormals(); if (b) b.geo(mat, g, ID, col); return g;
}
const _nm = V(0, 0, 0), _c = new THREE.Color();
const card = (b, mat, x, y, z, w, h, rx, ry, rz, c, nx, ny, nz) => { const g = new THREE.PlaneGeometry(w, h); b.geo(mat, g, TM(x, y, z, rx, ry, rz), c); const q = b._g(mat).n; _nm.set(nx, ny, nz).normalize(); for (let i = q.length - 12; i < q.length; i += 3) { q[i] = _nm.x; q[i + 1] = _nm.y; q[i + 2] = _nm.z; } };
/* ploščata blazina listja (krošnja dežnikaste akacije) */
function pad(b, R, x, y, z, r, th, n, c, sz) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + r, d = Math.sqrt((i + 0.5) / n) * r, e = d / r, dx = Math.cos(a), dz = Math.sin(a), up = th * (1 - e * e) * 0.9 + (R() - 0.5) * th * 0.5, s = sz * (0.8 + R() * 0.45);
    _c.set(c).multiplyScalar(0.72 + (1 - e * 0.35) * 0.35 + R() * 0.22); const rim = e > 0.72;
    if (rim && i % 2) card(b, acaM, x + dx * d, y + up * 0.5, z + dz * d, s, s * 0.62, -0.25, Math.atan2(dx, dz) + (R() - 0.5), 0, _c, dx * 0.8, 0.75, dz * 0.8);
    else card(b, acaM, x + dx * d, y + up, z + dz * d, s, s, -Math.PI / 2 + (R() - 0.5) * 0.7 + e * 0.12, a, R() * TAU, _c, dx * e * 0.75, 1, dz * e * 0.75);
    if (i % 3 === 0) { _c.multiplyScalar(0.62); card(b, acaM, x + dx * d * 0.85, y - th * 0.28, z + dz * d * 0.85, s, s * 0.6, (R() - 0.5) * 0.6, R() * TAU, 0, _c, dx * 0.6, 0.35, dz * 0.6); }
  }
}
const petM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
function flower(b, R, c, mid) {
  for (let i = 0; i < 9; i++) { const a = i * 2.4 + R(), d = Math.sqrt(i / 9) * 0.62, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.2 + R() * 0.2, tx = (R() - 0.5) * 0.7, s = 0.032 + R() * 0.014; limb(b, petM, [[x, 0, z], [x + 0.01, h * 0.5, z], [x, h, z]], [0.0045, 0.004], "#7d8c46", 3, 1);
    for (let k = 0; k < 6; k++) { const p = new THREE.CircleGeometry(s, 5); p.scale(0.62, 1, 1); p.translate(0, s * 0.95, 0); b.geo(petM, p, TM(x, h, z, -Math.PI / 2 + 0.3 + tx * 0.3, k / 6 * TAU, 0), c); } b.sph(petM, x, h + 0.006, z, s * 0.42, mid, 0.6, 1, 6); }
}
const KIND = {
  /* dežnikasta akacija: razvejano deblo in ploska krošnja v več nadstropjih */
  aca(b, R, v = 0) {
    const H = [5.6, 4.7, 6.6][v], W = [3.5, 3.9, 3.0][v], n = [6, 7, 5][v], bc = "#9c8770", h0 = [1.5, 1.0, 2.3][v], lean = (R() - 0.5) * 0.7;
    limb(b, barkM, [[0, -0.4, 0], [0.04, 0.3, 0], [lean * 0.5, h0 * 0.7, 0.05], [lean, h0 + 0.25, 0]], [0.46, 0.3, 0.25, 0.23], bc, 10);
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + R() * 0.5, d = W * (0.55 + R() * 0.2), y = H + (R() - 0.5) * 0.7 - 0.25, x = lean + Math.cos(a) * d, z = Math.sin(a) * d;
      limb(b, barkM, [[lean, h0, 0], [lean + Math.cos(a) * d * 0.25, h0 + (y - h0) * 0.36, Math.sin(a) * d * 0.25], [lean + Math.cos(a) * d * 0.62, h0 + (y - h0) * 0.74, Math.sin(a) * d * 0.62], [x, y, z]], [0.17, 0.12, 0.08, 0.03], bc, 7);
      for (let k = 0; k < 3; k++) { const q = a + (k - 1) * 0.75, e = d * 0.6; limb(b, barkM, [[lean + Math.cos(a) * e, h0 + (y - h0) * 0.72, Math.sin(a) * e], [lean + Math.cos(a) * e + Math.cos(q) * 0.7, y - 0.35, Math.sin(a) * e + Math.sin(q) * 0.7], [lean + Math.cos(a) * e + Math.cos(q) * 1.7, y + 0.05, Math.sin(a) * e + Math.sin(q) * 1.7]], [0.055, 0.035, 0.012], bc, 5, 2); }
      pad(b, R, x, y, z, 1.75 + R() * 0.5, 0.55, LITE ? 12 : 23, ["#6f8a3c", "#7d9544", "#62803a", "#879a4c"][i % 4], 1.45);
    }
    pad(b, R, lean, H + 0.45, 0, W * 0.62, 0.6, LITE ? 14 : 28, "#84994a", 1.5); limb(b, barkM, [[lean, h0, 0], [lean + 0.15, (h0 + H) / 2, 0.1], [lean, H + 0.3, 0]], [0.14, 0.09, 0.03], bc, 6);
  },
  aca1(b, R) { KIND.aca(b, R, 1); }, aca2(b, R) { KIND.aca(b, R, 2); },
  /* ista akacija za obzorje: malo trikotnikov */
  acaF(b, R) { limb(b, barkM, [[0, -1, 0], [0.1, 1.8, 0], [0, 4.6, 0]], [0.36, 0.24, 0.12], "#8a765f", 5, 1); for (let i = 0; i < 4; i++) { const a = i * TAU / 4; limb(b, barkM, [[0.1, 1.7, 0], [Math.cos(a) * 1.4, 3.7, Math.sin(a) * 1.4], [Math.cos(a) * 2.6, 5, Math.sin(a) * 2.6]], [0.14, 0.09, 0.04], "#8a765f", 4, 1); } pad(b, R, 0, 5.3, 0, 4.1, 0.8, 18, "#75894a", 2.8); },
  /* kruhovec: sodasto rebrasto deblo, kratke veje, redki šopi */
  bao(b, R) {
    const bc = "#a8927f"; limb(b, barkM, [[0, -0.6, 0], [0, 0.4, 0], [0.05, 2.4, 0], [0, 4.6, 0.05], [0, 6, 0]], [2.05, 1.62, 1.5, 1.25, 0.75, 0.55], bc, LITE ? 18 : 34, 4, (a, t) => 1 + Math.sin(a * 5 + t * 2) * 0.05 + Math.sin(a * 11 + 1 - t * 3) * 0.035 + Math.max(0, 1 - t * 7) * Math.max(0, Math.sin(a * 4 + 0.6)) * 0.35);
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * TAU * 1.0 + R() * 0.3, d = 1.5 + (i % 3) * 0.55 + R() * 0.7, y0 = 4.7 + (i % 3) * 0.4, y = 6.7 + (2 - i % 3) * 0.75 + R() * 0.6, p = [Math.cos(a) * d, y, Math.sin(a) * d];
      limb(b, barkM, [[Math.cos(a) * 0.35, y0 - 0.3, Math.sin(a) * 0.35], [Math.cos(a) * d * 0.5, y0 + 0.75, Math.sin(a) * d * 0.5], [Math.cos(a) * d * 0.85, y - 0.9, Math.sin(a) * d * 0.85], p], [0.55, 0.36, 0.2, 0.06], bc, 9);
      for (let k = 0; k < 4; k++) { const q = a + (k - 1.5) * 0.7, l = 0.9 + R() * 0.7, e = [p[0] + Math.cos(q) * l, y + 0.2 + R() * 0.8, p[2] + Math.sin(q) * l]; limb(b, barkM, [[p[0] * 0.88, y - 0.75, p[2] * 0.88], [(p[0] + e[0]) / 2, y - 0.05, (p[2] + e[2]) / 2], e], [0.1, 0.05, 0.015], bc, 5, 2); pad(b, R, e[0], e[1], e[2], 0.5, 0.4, LITE ? 3 : 5, ["#7b9140", "#6d863c", "#8a9a48"][k % 3], 0.8); }
    }
  },
  /* suh trnast grm */
  bush(b, R) { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + R() * 0.5, d = 0.5 + R() * 0.35, y = 0.65 + R() * 0.45; limb(b, barkM, [[0, -0.1, 0], [Math.cos(a) * d * 0.45, y * 0.45, Math.sin(a) * d * 0.45], [Math.cos(a) * d, y, Math.sin(a) * d]], [0.035, 0.022, 0.006], "#8f7a60", 4, 2); } for (let i = 0; i < (LITE ? 14 : 30); i++) { const u = 1 - (i + 0.5) / 30 * 1.05, a = i * 2.39996, q = Math.sqrt(1 - Math.min(1, u * u)), dx = q * Math.cos(a), dz = q * Math.sin(a), k = 0.55 + R() * 0.25; _c.set(["#8b8a45", "#9a8d4c", "#7a8240"][i % 3]).multiplyScalar(0.62 + u * 0.5 + R() * 0.2); card(b, acaM, dx * k, 0.32 + u * 0.62 * (0.8 + R() * 0.3), dz * k, 0.62, 0.62, (R() - 0.5) * 1.6 - u, a + R(), R() * TAU, _c, dx, u + 0.45, dz); } },
  /* zelen grm (rob zemljevida, ob vodi) */
  shrub(b, R) { for (const [x, y, z, r, c] of [[0, 0.62, 0, 0.8, "#7d8a42"], [0.75, 0.42, 0.25, 0.55, "#929650"], [-0.68, 0.5, -0.32, 0.58, "#737f3e"], [0.05, 0.36, 0.72, 0.46, "#9a9a54"], [-0.2, 1.05, 0.2, 0.45, "#8b9448"]]) { const n = LITE ? 8 : 17; for (let i = 0; i < n; i++) { const u = 1 - (i + 0.5) / n * 1.35, a = i * 2.39996 + r * 9, q = Math.sqrt(1 - Math.min(1, u * u)), dx = q * Math.cos(a), dz = q * Math.sin(a), k = r * (0.62 + R() * 0.5); _c.set(c).multiplyScalar(0.68 + u * 0.42 + R() * 0.26); card(b, acaM, x + dx * k, y + u * k * 0.85, z + dz * k, 0.8, 0.8, (R() - 0.5) * 1.5 - u, Math.atan2(dx, dz) + R() - 0.5, R() * TAU, _c, dx, u + 0.4, dz); } } },
  /* suho drevo */
  dead(b, R) { const bc = "#a3988a", grow = (p, d, l, r, n) => { const e = [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l], m = [(p[0] + e[0]) / 2 + (R() - 0.5) * l * 0.25, (p[1] + e[1]) / 2 + R() * l * 0.1, (p[2] + e[2]) / 2 + (R() - 0.5) * l * 0.25]; limb(b, barkM, [p, m, e], [r, r * 0.78, n ? r * 0.55 : 0.008], bc, n > 1 ? 9 : 5, 3); if (n) for (let k = 0; k < 3; k++) { const a = k * 2.1 + R() * 1.4, q = 0.6 + R() * 0.4, v = V(d[0] + Math.cos(a) * q, d[1] * 0.7 + 0.15 + R() * 0.3, d[2] + Math.sin(a) * q).normalize(); grow(e, [v.x, v.y, v.z], l * (0.55 + R() * 0.2), r * 0.52, n - 1); } }; limb(b, barkM, [[0, -0.4, 0], [0, 0.3, 0]], [0.55, 0.3], bc, 10, 2); grow([0, 0, 0], [0.08, 1, 0.04], 2.4, 0.3, 3); },
  peb(b, R) { for (let i = 0; i < 7; i++) { const g = new THREE.IcosahedronGeometry(1, 0), P = g.attributes.position, s = 0.018 + R() * R() * 0.09, q = R() * 50; for (let k = 0; k < P.count; k++) { const m = 1 + n3(P.getX(k) * 1.3 + q, P.getY(k) * 1.3, P.getZ(k) * 1.3) * 0.35; P.setXYZ(k, P.getX(k) * m, P.getY(k) * m * 0.66, P.getZ(k) * m); g.attributes.normal.setXYZ(k, P.getX(k), P.getY(k), P.getZ(k)); } b.geo(rockM, g, TM((R() - 0.5) * 1.8, s * 0.25, (R() - 0.5) * 1.8, 0, R() * 6, 0, s * 1.3, s, s), ["#a8907c", "#94765e", "#bba890"][i % 3]); } },
  twig(b, R) { for (let i = 0; i < 4; i++) { const x = (R() - 0.5) * 1.4, z = (R() - 0.5) * 1.4, a = R() * TAU, l = 0.25 + R() * 0.5; limb(b, barkM, [[x, 0.015, z], [x + Math.cos(a) * l * 0.5, 0.03, z + Math.sin(a) * l * 0.5 + 0.04], [x + Math.cos(a) * l, 0.05 + R() * 0.06, z + Math.sin(a) * l]], [0.012, 0.009, 0.004], "#9c8a72", 4, 2); } },
  /* lokvanj: listi z zarezo in cvet */
  lily(b, R) { for (let i = 0; i < 6; i++) { const a = i * 2.4 + R(), d = i ? 0.35 + R() * 0.75 : 0, r = 0.17 + R() * 0.13, g = new THREE.CircleGeometry(r, 14, 0.25, TAU - 0.5); b.geo(M.matte, g, TM(Math.cos(a) * d, 0.085 + i * 0.004, Math.sin(a) * d, -Math.PI / 2, R() * TAU, 0), ["#4c7434", "#5c823c", "#40662e"][i % 3]); if (i === 1 || i === 4) for (let q = 0; q < 2; q++) for (let k = 0; k < 7; k++) { const p = new THREE.CircleGeometry(0.06 - q * 0.015, 5); p.scale(0.5, 1, 1); p.translate(0, 0.05, 0); const an = k / 7 * TAU + q * 0.4; b.geo(petM, p, TM(Math.cos(a) * d, 0.11 + q * 0.015, Math.sin(a) * d, -1.1 + q * 0.55, an, 0), q ? "#ffd9ea" : "#f29ac0"); } } },
  /* savanske cvetlice: šop drobnih cvetov na pecljih */
  flW(b, R) { flower(b, R, "#fff6e4", "#f0b52a"); }, flY(b, R) { flower(b, R, "#ffd23c", "#b8641c"); }, flP(b, R) { flower(b, R, "#c98be0", "#ffe07a"); },
  /* kandelabrski mleček na skalah */
  euph(b, R) { const c = ["#66814a", "#76935a", "#58723f"]; limb(b, barkM, [[0, -0.3, 0], [0.03, 0.8, 0], [0, 1.7, 0]], [0.22, 0.16, 0.13], "#8a7a62", 8); for (let i = 0; i < 26; i++) { const a = i * 2.39996, e = Math.sqrt((i + 0.4) / 26), d = 0.2 + e * 1.15, y0 = 1.25 + (1 - e) * 0.5, y = 3.55 - e * e * 0.85 + R() * 0.25; limb(b, M.matte, [[0, y0, 0], [Math.cos(a) * d * 0.7, y0 + 0.28, Math.sin(a) * d * 0.7], [Math.cos(a) * d, y0 + 0.85, Math.sin(a) * d], [Math.cos(a) * d * 1.04, y, Math.sin(a) * d * 1.04]], [0.07, 0.065, 0.075, 0.03], c[i % 3], 6, 3, (an) => 1 + Math.sin(an * 4) * 0.22); } },
};
const kindG = {}, SMALL = ["peb", "twig", "flW", "flY", "flP"];
const kindGeo = (k) => kindG[k] || (kindG[k] = (() => { const b = new Batch(); KIND[k](b, mulb(k.length * 91 + k.charCodeAt(k.length - 1))); return b.geoms(); })());

/* ---------- skale ---------- */
const ico = {};
function icoS(det) {
  if (ico[det]) return ico[det]; const t = (1 + Math.sqrt(5)) / 2, v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((p) => V(...p).normalize());
  let f = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  for (let d = 0; d < det; d++) { const m = new Map(), o = [], mid = (a, b) => { const k = a < b ? a * 65536 + b : b * 65536 + a; let i = m.get(k); if (i === undefined) { i = v.length; v.push(v[a].clone().add(v[b]).normalize()); m.set(k, i); } return i; }; for (let i = 0; i < f.length; i += 3) { const [a, b, c] = [f[i], f[i + 1], f[i + 2]], x = mid(a, b), y = mid(b, c), z = mid(c, a); o.push(a, x, z, b, y, x, c, z, y, x, y, z); } f = o; }
  return ico[det] = { v, f };
}

/* ===========================================================
   SVET SAVANE
   =========================================================== */
const _d = new THREE.Object3D(), _v = V(0, 0, 0);
class Savanna extends World {
  /* ---- teren z barvami, travo in vlago ---- */
  makeTerrain() {
    this.patches = []; this.rk = new Map(); this.taken = []; this.pool = { n: [], f: [] }; this.tall = []; this.small = [];
    const n = this.seg + 1, g = new THREE.PlaneGeometry(this.size, this.size, this.seg, this.seg); g.rotateX(-Math.PI / 2);
    const P = g.attributes.position, K = new Float32Array(P.count * 3), col = new Float32Array(P.count * 3), hf = new Uint16Array(n * n * 4), cf = new Uint16Array(n * n * 4), h16 = THREE.DataUtils.toHalfFloat; for (let i = 0; i < P.count; i++) P.setY(i, this.hs[i]);
    g.computeVertexNormals(); const N = g.attributes.normal, o = { c: new THREE.Color(), g: 1, rock: 0, wet: 0, hi: 1 };
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i); this.shade(o, x, y, z, N.getY(i)); col.set([o.c.r, o.c.g, o.c.b], i * 3); K.set([o.g, o.rock, o.wet], i * 3);
      hf.set([h16(y), h16(o.g * (1 - o.rock) * smooth(0.62, 0.8, N.getY(i))), h16(o.hi), 0], i * 4); cf.set([h16(o.c.r), h16(o.c.g), h16(o.c.b), h16(1)], i * 4);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("aK", new THREE.BufferAttribute(K, 3));
    const m = new THREE.Mesh(g, landM); m.receiveShadow = true; m.renderOrder = 1; this.root.add(m); this.terrain = m;   /* tla za travo in skalami: skriti deli se ne senčijo */
    const T2 = (d) => { const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
    this.hT = T2(hf); this.cT = T2(cf); this.farLand();
  }
  /* barva in pokritost tal v točki */
  shade(o, x, y, z, ny) {
    const S = this.sp, p = S.pal, A = shC, w = noise(x * 0.045, z * 0.045, 9) * 0.5 + 0.5, w2 = fbm(x * 0.013, z * 0.013, 31, 3), f = noise(x * 0.21, z * 0.21, 12), wy = this.waterY0;
    o.c.set(p.g0).lerp(A.set(p.g1), w).lerp(A.set(p.g2), smooth(0, 0.42, w2 + f * 0.1) * 0.75); o.hi = 0.72 + w * 0.5 + Math.max(0, w2) * 0.9; o.g = 0.82 + f * 0.3; o.wet = 0; o.rock = 0;
    const nw = 1 - smooth(wy + 0.5, wy + 1.75, y + f * 0.35); if (nw > 0) { o.c.lerp(A.set(p.lush), nw * 0.75); o.g += nw * 0.2; }
    let di = smooth(0.4, 0.62, noise(x * 0.075, z * 0.075, 21) + f * 0.2) * 0.5;
    for (const q of S.dirt) di = Math.max(di, (q[3] ?? 0.95) * (1 - smooth(q[2] - 2, q[2] + 2.5, Math.hypot(x - q[0], z - q[1]) + f * 1.6)));
    const wx = x + noise(x * 0.05, z * 0.05, 41) * 5, wz = z + noise(x * 0.05, z * 0.05, 42) * 5; for (const q of S.paths) { const d = segDist(wx, wz, q); if (d < 3) di = Math.max(di, 0.68 * (1 - smooth(0.2, 1.7 + f * 0.9, d))); }
    o.c.lerp(A.set(w > 0.5 ? p.d0 : p.d1), di); o.g = clamp(o.g * (1 - di * 1.05), 0, 1);
    const mud = 1 - smooth(wy + 0.12, wy + 0.75, y + f * 0.12); if (mud > 0) { o.c.lerp(A.set(p.mud), mud * 0.9); o.g *= 1 - mud; o.wet = 1 - smooth(wy + 0.02, wy + 0.42, y); }
    if (S.fordAt) { const k = S.fordAt(x, z) * smooth(wy + 0.5, wy - 0.1, y); if (k > 0) { o.c.lerp(A.set("#c2a56e"), k); o.wet *= 1 - k * 0.6; } }
    const rk = Math.max(smooth(0.86, 0.7, ny), S.rockAt ? S.rockAt(x, z) : 0); if (rk > 0) { o.c.lerp(A.set(p.rock), rk); o.rock = rk; }
    if (S.caveAt) { const k = S.caveAt(x, z, y); if (k > 0) { o.c.multiplyScalar(1 - k * 0.88); o.g *= 1 - k; } }
  }
  /* pokrajina do obzorja: redka mreža, daljna drevesa, gore v meglici */
  farLand() {
    const q = 30, n = 34, H = this.size / 2, P = [], C = [], K = [], I = [], o = { c: new THREE.Color() }, id = (i, j) => (i + n) * (2 * n + 1) + j + n;
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const x = i * q, z = j * q, e = Math.max(Math.abs(x), Math.abs(z)), y = this.base(x, z); this.shade(o, x, y, z, 1); P.push(x, y - (e < H ? 7 : e < H + 20 ? 0.8 : 0), z); C.push(o.c.r, o.c.g, o.c.b); K.push(o.g, o.rock, o.wet); if (i < n && j < n && !(Math.max(Math.abs(x), Math.abs(x + q)) < H && Math.max(Math.abs(z), Math.abs(z + q)) < H)) I.push(id(i, j), id(i, j + 1), id(i + 1, j), id(i + 1, j), id(i, j + 1), id(i + 1, j + 1)); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setAttribute("aK", new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, landM); m.receiveShadow = false; m.renderOrder = 2; this.root.add(m);
    /* gorski greben v dveh plasteh in velika zasnežena gora */
    const s = this.sky, hz = new THREE.Color(s.fog || s.hor), hi = new THREE.Color(this.sp.mount || s.top), G = { p: [], c: [], i: [] };
    const ridge = (r, h, k, sd, f0) => { const M0 = 160, o = G.p.length / 3; for (let i = 0; i <= M0; i++) { const a = i / M0 * TAU, cx = Math.cos(a), cz = Math.sin(a), v = Math.max(0.05, fbm(cx * f0 + sd, cz * f0, 70 + sd, 5) + 0.28) * h; for (const [y, t] of [[-20, 0], [v * 0.35, k * 0.45], [v, k]]) { G.p.push(cx * r, y, cz * r); _c.copy(hz).lerp(hi, t); G.c.push(_c.r, _c.g, _c.b); } if (i) for (const e of [0, 1]) { const b = o + i * 3 + e, a2 = b - 3; G.i.push(a2, a2 + 1, b, b, a2 + 1, b + 1); } } };
    ridge(1500, 150, 0.4, 3, 1.6);
    { const a = this.sp.kili ?? 0.6, cx = Math.sin(a) * 1350, cz = -Math.cos(a) * 1350, ux = Math.cos(a), uz = Math.sin(a), o = G.p.length / 3, W = LITE ? 80 : 200, L = LITE ? 16 : 44, sn = new THREE.Color(this.sp.snow || "#ffffff"); for (let i = 0; i <= W; i++) { const u = i / W * 2 - 1, r = Math.abs(u), pr = Math.pow(1 - smooth(0.08, 1, r), 1.55) * (1 + noise(u * 9, 3, 5) * 0.06) * 330 - (r < 0.09 ? 0 : 0) + noise(u * 30, 1, 6) * 4; for (let j = 0; j <= L; j++) { const y = j / L * pr; G.p.push(cx + ux * u * 760, y - 12, cz + uz * u * 760); /* grebeni se stekajo od vrha: koordinata po pobočju se širi z višinsko razliko */ const gu = u / (0.16 + (1 - y / 330) * 0.9) * 5, rg = 1 - Math.abs(noise(gu * 1.7 + fbm(u * 6, y * 0.012, 14, 2) * 0.9, y * 0.004, 8)), rf = 1 - Math.abs(noise(gu * 5.1, y * 0.012, 9)), lit = clamp(0.5 + (noise(gu * 1.7 + 0.35, y * 0.004, 8) - noise(gu * 1.7 - 0.1, y * 0.004, 8)) * 0.9, 0, 1);
        _c.copy(hz).lerp(hi, (this.sp.kd ?? 0.62) * Math.min(1, 0.25 + y / 260) * lerp(1.12, 0.78, lit * 0.7 + rf * 0.3)); const sl = 306 - rg * rg * 92 - rf * 26 + noise(u * 60, y * 0.08, 6) * 10; _c.lerp(sn, smooth(sl, sl + 13, y) * lerp(0.5, 0.8, lit)); G.c.push(_c.r, _c.g, _c.b); if (i && j) { const b = o + i * (L + 1) + j, d = b - L - 1; G.i.push(d - 1, d, b, d - 1, b, b - 1); } } } }
    ridge(900, 62, 0.22, 8, 2.6);
    const mg = new THREE.BufferGeometry(); mg.setAttribute("position", new THREE.Float32BufferAttribute(G.p, 3)); mg.setAttribute("color", new THREE.Float32BufferAttribute(G.c, 3)); mg.setIndex(G.i); const mm = new THREE.Mesh(mg, mountM); mm.frustumCulled = false; mm.renderOrder = -9; this.root.add(mm); this.mount = mm;
    if (this.sp.cu) this.cumulus(...this.sp.cu); if (s.stars) this.moon();
  }
  /* kopasti oblaki nad obzorjem: [število, osvetljena barva, senčna barva, prosojnost] */
  cumulus(n, lit, shd, op = 1) {
    const P = [], U1 = [], I = [], R = mulb(this.seed * 7), a0 = R() * TAU, kd = (this.sp.kili ?? 0.6) - Math.PI / 2; for (let i = 0; i < n; i++) { let a = a0 + (i + (R() - 0.5) * 0.7) / n * TAU; const dk = Math.atan2(Math.sin(a - kd), Math.cos(a - kd)); if (Math.abs(dk) < 0.4) a = kd + (dk < 0 ? -1 : 1) * (0.4 + Math.abs(dk) * 0.3); const w = 230 + R() * R() * 520, h = w * (0.36 + R() * 0.12), y = 60 + R() * 300 + (w > 480 ? 40 : 0), r = 1240, cx = Math.cos(a) * r, cz = Math.sin(a) * r, ux = -Math.sin(a), uz = Math.cos(a), v = i % 4, f = R() < 0.5, o = P.length / 3; for (const [e, t] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { P.push(cx + ux * e * w / 2, y + t * h, cz + uz * e * w / 2); U1.push(((e > 0) !== f ? 0.496 : 0.004) + (v & 1) * 0.5, (t ? 0.496 : 0.004) + (v >> 1) * 0.5); } I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U1, 2)); g.setIndex(I); const u = cloudMat().uniforms; u.lit.value.set(lit); u.shd.value.set(shd); u.op.value = op;
    const m = new THREE.Mesh(g, cloudMat()); m.frustumCulled = false; m.renderOrder = -8; this.root.add(m); this.clouds = m;
  }
  moon() { const m = new THREE.Mesh(new THREE.PlaneGeometry(136, 136), moonMat()); m.frustumCulled = false; m.renderOrder = -8; this.root.add(m); this.luna = m; }
  /* voda: brez morske pene, blatna plitvina, zelenkasta globina, mirna gladina */
  makeWater(y) {
    super.makeWater(y); const m = this.root.children[this.root.children.length - 1], mt = m.material, f = mt.onBeforeCompile; this.water = m; const flow = this.sp.river ? 1 : 0;
    mt.normalScale.set(0.13, 0.13); mt.roughness = 0.08; mt.opacity = 0.95;
    mt.onBeforeCompile = (s) => {
      f(s); const a = s.fragmentShader.indexOf("float sf = 1."), b = s.fragmentShader.indexOf("diffuseColor.a = mix(clamp(sf"), e = s.fragmentShader.indexOf(";", b) + 1; if (a < 0 || b < 0) { console.warn("savana: voda"); return; }
      s.fragmentShader = s.fragmentShader.slice(0, a) + `float sf = 1.-exp(-dp*${flow ? "1.35" : "1.5"}); float nz = sin(vW.x*2.3+sin(vW.z*1.7)*2.)*sin(vW.z*2.9+sin(vW.x*1.3)*2.)*.5+.5; float ln = (1.-smoothstep(.02,.10+nz*.07,dp))*.4; ${flow ? "float fl = sin(vW.z*1.9+sin(vW.x*.35-wt*1.1)*1.6+sin(vW.x*.9-wt*2.)*.6); ln = max(ln, smoothstep(.45,1.,fl*(.35+nz*.75))*(.06+.2*smoothstep(.75,.4,dp))*smoothstep(.12,.35,dp));" : ""} diffuseColor.rgb = mix(vec3(.40,.33,.19), diffuseColor.rgb, clamp(sf*1.15,0.,1.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72,.68,.56), ln); diffuseColor.a = max(clamp(sf*1.25,.1,.93), ln);` + s.fragmentShader.slice(e);
      s.fragmentShader = s.fragmentShader.replace("texture2D(normalMap, vNormalMapUv).xyz*2.-1.;", `texture2D(normalMap, vNormalMapUv*7.${flow ? "+wt*vec2(-.05,.004)" : ""}).xyz*2.-1.;`);
    };
    mt.customProgramCacheKey = () => "savvoda" + flow + this.size;
  }
  deep(x, z) { return this.H(x, z) < this.waterY - 0.55; }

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
  /* višina ploskve (tp ali bt) v točki; null, če tam skale ni */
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

  /* ---- skale ---- */
  /* balvan: središče (x, y, z), polosi, zasuk; o.e = oglatost, o.flat = raven vrh, o.c = barva, o.dark(x,y,z), o.solid */
  stone(x, y, z, sx, sy, sz, o = {}) {
    const sd = o.seed ?? this.rand() * 400, R = mulb(sd * 97 | 0), big = Math.max(sx, sy, sz), { v, f } = icoS(o.det ?? (LITE ? 2 : big > 1.5 ? 4 : big > 0.6 ? 3 : 2)), P = new Float32Array(v.length * 3), e = o.e ?? 2.7, nz = o.nz ?? 1, pl = [];
    for (let k = 0; k < (o.np ?? 6); k++) { const a = R() * TAU, u = R() * 1.7 - 0.75, q = Math.sqrt(Math.max(0, 1 - u * u)); pl.push([Math.cos(a) * q, u, Math.sin(a) * q, 0.68 + R() * 0.26]); } if (o.flat) pl.push([0, 1, 0, o.flat]);
    const m = TM(x, y, z, o.rx || 0, o.ry ?? R() * TAU, o.rz || 0, sx, sy, sz);
    v.forEach((d, i) => {
      const k = Math.pow(Math.abs(d.x) ** e + Math.abs(d.y) ** e + Math.abs(d.z) ** e, -1 / e); let X = d.x * k, Yy = d.y * k, Z = d.z * k;
      const n = 1 + n3(X * 1.25 + sd, Yy * 1.25, Z * 1.25 - sd) * 0.17 * nz + n3(X * 2.9 - sd, Yy * 2.9, Z * 2.9) * 0.06 * nz + n3(X * 7 + sd, Yy * 9, Z * 7) * 0.018; X *= n; Yy *= n; Z *= n;
      for (const p of pl) { const s = X * p[0] + Yy * p[1] + Z * p[2] - p[3]; if (s > 0) { const q = s * (p[1] === 1 ? 0.96 : 0.78); X -= p[0] * q; Yy -= p[1] * q; Z -= p[2] * q; } }
      if (o.form) { const q = o.form(X, Yy, Z); X = q[0]; Yy = q[1]; Z = q[2]; } _v.set(X, Yy, Z).applyMatrix4(m); P[i * 3] = _v.x; P[i * 3 + 1] = _v.y; P[i * 3 + 2] = _v.z;
    });
    return this.addRock(P, f, o, big, x, z);
  }
  addRock(P, f, o, big, x, z) {
    const key = Math.round(x / 90) * 100 + Math.round(z / 90); let G = this.rk.get(key); if (!G) this.rk.set(key, G = { p: [], n: [], c: [], i: [], k: 0 }); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setIndex(f); g.computeVertexNormals(); const N = g.attributes.normal.array, b0 = G.p.length / 3, t = 0.88 + this.rand() * 0.24; _c.set(o.c || this.sp.pal.rock);
    for (let i = 0; i < P.length; i += 3) { const gy = this.H(P[i], P[i + 2]), u = P[i + 1] - gy; let k = t * lerp(0.5, 1, smooth(-0.1, Math.min(1.3, big * 0.7), u)) * lerp(0.62, 1, smooth(-0.9, 0.1, N[i + 1])); if (o.dark) k *= o.dark(P[i], P[i + 1], P[i + 2]); G.p.push(P[i], P[i + 1], P[i + 2]); G.n.push(N[i], N[i + 1], N[i + 2]); G.c.push(_c.r * k, _c.g * k, _c.b * k); }
    for (const i of f) G.i.push(b0 + i); if (o.solid !== false) return this.meshSolid(P, f, o.see ? { see: true } : null);
  }
  /* skupina zaobljenih balvanov; prvi so nižji, da je mogoče skakati navzgor */
  kopje(x, z, s = 1, sd = 1) {
    const R = mulb(sd * 131 + 7), a0 = R() * TAU, at = (a, d) => [x + Math.cos(a0 + a) * d * s, z + Math.sin(a0 + a) * d * s], put = (a, d, r, h, o = {}) => { const [X, Z] = at(a, d), y = this.H(X, Z); this.stone(X, y + h * s * 0.42, Z, r * s, h * s * 0.62, r * s * (0.8 + R() * 0.35), Object.assign({ seed: R() * 400, flat: 0.8 }, o)); return [X, Z]; };
const top = put(0, 0, 3.5, 5.0, { flat: 0.74 }); put(0.9, 3.4, 2.3, 3.8); put(2.5, 3.8, 2.7, 3.5); put(4.1, 3.5, 2.1, 2.55); put(5.3, 3.9, 1.9, 1.35);
    put(5.0, 6.1, 1.1, 0.8); put(1.7, 5.7, 1.5, 1.5); put(3.3, 6.2, 1.0, 0.9); put(0.2, 6.1, 0.9, 0.8); put(1.0, 7.3, 0.5, 0.4); put(3.9, 7.4, 0.6, 0.5); this.clear(x, z, 7.4 * s); this.taken.push([x, z, 7.5 * s]); this.plant.push(["euph", ...at(1.9, 1.7), 0.9]); if (s > 0.9) this.plant.push(["bush", ...at(4.6, 6.6), 1.2], ["bush", ...at(2.4, 6.6), 1]); return top;
  }
  termite(x, z, h, k) { const { v, f } = icoS(LITE ? 2 : 3), P = new Float32Array(v.length * 3), y = this.H(x, z), s = this.rand() * 99; v.forEach((d, i) => { const t = d.y * 0.5 + 0.5, a = Math.atan2(d.z, d.x), sp = Math.pow(t, 0.8), r = Math.pow(Math.max(0, 1 - t), 0.62) * (0.44 + 0.07 * Math.cos(a * 5 + s + t * 2) + n3(d.x * 2.2 + s, t * 4, d.z * 2.2) * 0.17 + n3(d.x * 5 + s, t * 9, d.z * 5) * 0.05) * h * 0.85; P.set([x + Math.cos(a) * r + Math.sin(s) * t * 0.2, y - 0.25 + sp * h * (1 + n3(d.x * 3.4 + s, 1, d.z * 3.4) * 0.34), z + Math.sin(a) * r], i * 3); }); this.addRock(P, f, { c: this.sp.pal.termite || "#a8734c" }, 1, x, z); this.taken.push([x, z, h * 0.6]); if (h > 1.9 && !k) for (let i = 0; i < 2; i++) { const a = this.r(0, TAU); this.termite(x + Math.cos(a) * h * 0.42, z + Math.sin(a) * h * 0.42, h * this.r(0.4, 0.62), 1); } }

  /* brlog: votlina med balvani, streha iz plošče. (x, z) = sredina dvorišča, votlina leži za njim */
  denRocks(x, z, yaw, o = {}) {
    const c = Math.cos(yaw), s = Math.sin(yaw), W = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c], y0 = this.H(x, z);
    const inC = (X, Yy, Z) => { const dx = X - x, dz = Z - z, lx = dx * c - dz * s, lz = dx * s + dz * c; return 1 - 0.93 * smooth(8.7, 11.4, lz) * smooth(3.5, 2.3, Math.abs(lx)) * smooth(4.1, 3.1, Yy - y0); };
    const put = (lx, ly, lz, a, b, d, k = {}) => { lx *= mi; const [X, Z] = W(lx, lz); this.stone(X, y0 + ly, Z, a, b, d, Object.assign({ ry: yaw + (k.r || 0) * mi, dark: inC, seed: lx * 7 + lz * 13 + 60 + (o.seed || 0) }, k)); }, mi = o.mir ? -1 : 1;
    put(-4.5, 1.2, 11, 2.1, 2.9, 3.1, { r: 0.2 }); put(4.6, 1.1, 11.2, 2.2, 2.6, 3, { r: -0.25 }); put(0, 1.6, 15, 4.2, 3.2, 2.1); put(0.2, 4.15, 11.6, 5.3, 1.25, 3.7, { rx: 0.07, r: 0.06, e: 3.2 });
    if (!o.low) {
      put(-1.6, 5.6, 13.6, 3.1, 1.9, 2.5); put(2.4, 5.1, 14, 2.3, 1.5, 2.1);
      const R = mulb((o.seed || 0) + 5); put(-6.2, 2, 16.8, 3.4, 3.6 + R() * 1.2, 3.2); put(5.6, 1.8, 17.2, 3.6, 3.2 + R() * 1.4, 3); put(-1, 2.4, 19.6, 4.4, 4.2 + R(), 3.2); put(1.6 - R() * 3, 6.6, 17.8, 2.7, 2.3 + R() * 0.8, 2.4); put(-10.6, 0.7, 15.6, 2.1, 1.8 + R(), 2.2); put(10.4, 0.6, 16.6, 1.9, 1.6 + R(), 2); put(-4.4, 0.6, 22.6, 1.7, 1.4, 1.6); put(4.4, 0.5, 21.8, 1.5, 1.3, 1.4);
      this.plant.push(["aca1", ...W(12.6 * mi, 14.6), 1.25], ["shrub", ...W(-11.4 * mi, 13), 1.1], ["bush", ...W(-8.4 * mi, 18.6), 1.3], ["shrub", ...W(8.6 * mi, 19.8), 1.2]);
    }
    put(-7.7, 0.8, 12.8, 2.3, 2.1, 2.6); put(7.8, 0.7, 13, 2.4, 1.9, 2.4); put(-6.7, 0.3, 8.9, 1.15, 0.95, 1.05); put(6.9, 0.3, 9.1, 1.0, 0.8, 1.1); put(-9.6, 0.2, 10.4, 0.9, 0.7, 0.8); put(9.8, 0.3, 10.8, 1.2, 0.95, 1);
    const [cx, cz] = W(0, o.low ? 13 : 15.5), cr = o.low ? 11 : 13.5; this.clear(cx, cz, cr); this.taken.push([cx, cz, cr]); for (const [k, lx, lz, q] of [["euph", 9.4, 14.6, 1.1], ["bush", -8.9, 9.4, 1.1], ["bush", 9.1, 8.6, 0.9], ["bush", 5.4, 8.5, 0.7]]) this.plant.push([k, ...W(lx * mi, lz), q]);
  }
  /* kraljeva skala: planota in klančina sta del terena (glej kingBase), tu je kamnita obloga in previsni pomol */
  kingRocks(k) {
    const c = Math.cos(k.yaw), s = Math.sin(k.yaw), W = (lx, lz) => [k.x + lx * c + lz * s, k.z - lx * s + lz * c], y0 = k.h, T = k.top, put = (lx, ly, lz, a, b, d, o = {}) => { const [X, Z] = W(lx, lz); this.stone(X, y0 + ly, Z, a, b, d, Object.assign({ ry: k.yaw + (o.r || 0), seed: lx * 5 + lz * 11 + 300 }, o)); };
    /* stebri po obodu planote; vrhovi pod robom, spodaj širši */
    for (const [lx, lz, h, w] of [[-6.6, 22.2, 0.97, 3], [6.4, 22, 0.94, 2.8], [-10.3, 25.8, 0.9, 3], [-11.3, 30.6, 0.95, 3.2], [-9.7, 35.6, 0.88, 3], [-5, 38.6, 0.95, 3.1], [0.6, 39.4, 0.9, 3], [5.8, 38.2, 0.96, 3], [10, 36.4, 0.8, 2.7]]) { put(lx, T * h * 0.42, lz, w, T * h * 0.62, w * 0.92, { flat: 0.82, r: lx }); const a = Math.atan2(lz - 30, lx); put(lx + Math.cos(a) * 2.6, 0.8, lz + Math.sin(a) * 2.6, 1.8, 1.9, 1.7, { r: lx * 2 }); }
    /* pomol: koničasta plošča, zasukana stran od klančine, da se z dvorišča vidi od strani; pod njo krajša plast */
    const L = (d) => W(0.2 - Math.sin(LEDGE) * d, 28 - Math.cos(LEDGE) * d), tip = (u, v) => (x, y, z) => { const t = clamp(-z, -1, 1), w = t > 0 ? 1 - 0.18 * t - 0.5 * t * t * t : 1; return [x * w + (t > 0 ? t * t * 0.1 : 0), y * (y > 0 ? 1 : t > 0 ? 1 - t * u : v), z]; };
    { const [X, Z] = L(8.6); this.stone(X, y0 + T + 0.14, Z, 4.6, 1.3, 11.8, { ry: k.yaw + LEDGE, rx: 0.085, seed: 512, np: 0, nz: 0.8, e: 3.4, flat: 0.55, det: LITE ? 3 : 5, form: tip(0.62, 1.2) }); }
    { const [X, Z] = L(5.4); this.stone(X, y0 + T - 1.5, Z, 4.0, 1.25, 8.4, { ry: k.yaw + LEDGE + 0.1, rx: 0.06, seed: 533, np: 3, nz: 0.8, e: 3.2, det: LITE ? 3 : 4, form: tip(0.5, 1.1) }); }
    { const [X, Z] = L(8.4), dx = Math.cos(k.yaw + LEDGE), dz = -Math.sin(k.yaw + LEDGE); for (const [q, r, h] of [[-3, 0.5, 2.3]]) this.stone(X + dx * q, y0 + 4.2, Z + dz * q, 1.9, h, 2.1, { ry: k.yaw + r, seed: q * 9 + 77 }); }
    /* brez brloga pod pomolom: balvani zakrijejo steno planote */
    if (k.solo) for (const [lx, ly, lz, a, b, d] of [[-0.6, 2.9, 21.5, 3.5, 4.5, 2.7], [-3.7, 1.3, 19.6, 2.1, 2.4, 1.9], [2.7, 1.5, 19.5, 1.9, 2.8, 1.8], [-0.4, 0.5, 18.2, 1.5, 1.3, 1.3], [1.6, 0.2, 17, 0.8, 0.7, 0.8]]) put(lx, ly, lz, a, b, d, { r: lx * 0.7 });
    /* skalni vrh za planoto */
    put(-4.2, T + 1.8, 37.8, 4.6, 5.6, 3.4, { r: 0.3 }); put(1.6, T - 0.2, 38.8, 3.6, 3.4, 2.9, { r: 0.9 }); put(-8.2, T - 0.8, 35.6, 2.7, 2.6, 2.6, {}); put(5.6, T - 1.2, 38, 2.4, 2.2, 2.2, {});
    /* robniki ob klančini */
    for (const [t, o, q, h] of [[0.06, -5, 1.1, 0.5], [0.2, -5.3, 1.6, 0.62], [0.3, -6.9, 1.1, 0.3], [0.37, -5.4, 1.9, 0.74], [0.52, -5.2, 1.8, 0.84], [0.6, -7.2, 1.5, 0.42], [0.68, -5.6, 2.2, 0.86], [0.1, 5, 1.0, 0.5], [0.26, 5.3, 1.5, 0.66], [0.42, 5.3, 1.9, 0.76], [0.5, 7, 1.2, 0.34], [0.6, 5.5, 2.1, 0.84]]) { const [X, Z] = W(27 - 18 * t + 0.385 * o, 21.5 + 7.5 * t + 0.923 * o), H = Math.max(0.7, T * t * h); this.stone(X, y0 + H * 0.4, Z, q, H * 0.72, q * 0.95, { flat: 0.86, seed: t * 90 + o * 3 + 40 }); }
    const [cx, cz] = W(4, 30); this.taken.push([cx, cz, 19]); this.clear(cx, cz, 19); for (const [n, lx, lz, q] of [["euph", -9.4, 28.6, 1], ["bush", -8.4, 31.5, 0.8], ["bush", 7.6, 34.5, 0.9]]) this.plant.push([n, ...W(lx, lz), q]);
  }

  /* ---- posajene rastline ---- */
  free(x, z, r) { for (const q of this.taken) if (Math.hypot(x - q[0], z - q[1]) < q[2] + r) return false; for (const q of this.noTree) if (Math.hypot(x - q[0], z - q[1]) < q[2] + r * 0.5) return false; for (const p of this.sp.paths) if (segDist(x, z, p) < 3.2 + r * 0.3) return false; return this.H(x, z) > this.waterY0 + 0.5; }
  sow(kinds, n, o) { const out = []; if (LITE) n = n * 0.6 | 0; for (let i = 0; i < n * 14 && out.length < n; i++) { const a = this.r(0, TAU), d = Math.sqrt(this.r((o.r0 || 0) ** 2, o.r1 ** 2)), x = Math.cos(a) * d, z = Math.sin(a) * d; if (o.test && !o.test(x, z)) continue; if (!this.free(x, z, o.gap)) continue; if (o.keep !== false) this.taken.push([x, z, o.gap]); out.push([kinds[out.length % kinds.length], x, z, this.r(...(o.s || [0.85, 1.25]))]); } this.plant.push(...out); return out; }
  /* izriši vse posajeno: po vrstah in po območjih, da se nevidno sproti izloči */
  raise() {
    const by = new Map(), col = new THREE.Color(), TR = { aca: 0.27, aca1: 0.27, aca2: 0.27, bao: 1.6, dead: 0.3, euph: 0.2 };
    for (const [k, x, z, s, yy] of this.plant) { const c = k === "acaF" ? (Math.abs(x) > Math.abs(z) ? (x > 0 ? 1 : 2) : z > 0 ? 3 : 4) : Math.floor((x + 210) / 70) * 10 + Math.floor((z + 210) / 70), id = k + "|" + c; let l = by.get(id); if (!l) by.set(id, l = []); l.push([x, z, s, yy]); }
    for (const [id, l] of by) {
      const k = id.split("|")[0], sets = kindGeo(k).map(([m, g]) => { const im = new THREE.InstancedMesh(g, m, l.length); im.userData.shared = true; if (SMALL.includes(k)) this.small.push(im); im.castShadow = k !== "acaF" && k !== "lily" && !SMALL.includes(k); im.receiveShadow = k !== "acaF"; this.root.add(im); return im; });
      l.forEach(([x, z, s, yy], i) => {
        const y = yy ?? (k === "acaF" ? this.base(x, z) : this.top(x, z)), v = this.r(0.82, 1.14); _d.position.set(x, y - 0.06 * s, z); _d.rotation.set(0, this.r(0, TAU), 0); _d.scale.set(s, s * this.r(0.9, 1.12), s); _d.updateMatrix(); col.setRGB(v * this.r(0.94, 1.1), v, v * this.r(0.85, 1)); for (const im of sets) { im.setMatrixAt(i, _d.matrix); im.setColorAt(i, col); }
        const r = TR[k]; if (r && Math.hypot(x, z) < 200) this.solid(x - r * s, y - 1, z - r * s, x + r * s, y + (k === "euph" ? 2 : 5) * s, z + r * s, { cx: x, cz: z, cr: r * s, see: r < 1 });
      });
      for (const im of sets) im.computeBoundingSphere();
    }
  }
  top(x, z) { return this.floor(x, 99, z, 0.05); }

  /* ---- visoka trava ---- */
  patch(x, z, r, o = {}) { this.patches.push({ x, z, r, sx: this.r(0.85, 1.12), ph: this.r(0, 9), reed: o.reed ? 1 : 0, h: o.h || this.r(0.98, 1.12) }); }
  cv(p, x, z) { const dx = (x - p.x) * p.sx, dz = (z - p.z) / p.sx, d = Math.hypot(dx, dz), a = Math.atan2(dz, dx), R = p.r * (0.9 + 0.16 * Math.sin(a * 3 + p.ph) + 0.08 * Math.sin(a * 7 - p.ph)); return smooth(R + 0.25, R - 0.75, d); }
  cover(x, z) { let c = 0; for (const p of this.patches) { const dx = x - p.x, dz = z - p.z; if (dx * dx + dz * dz < p.r * p.r * 2) c = Math.max(c, this.cv(p, x, z)); } return c; }
  /* izmenično levo in desno ob poti: skrivališča za zalezovanje */
  route(x0, z0, x1, z1) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(L / 17), ux = (x1 - x0) / L, uz = (z1 - z0) / L; for (let i = 1; i < n; i++) { const t = i / n * L, s = (i % 2 ? 1 : -1) * this.r(3.5, 7), x = x0 + ux * t - uz * s, z = z0 + uz * t + ux * s; this.patchIf(x, z, this.r(2.7, 4.4)); } }
  patchIf(x, z, r) { if (this.patches.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + r + 1.5) || this.noGrass.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + r) || this.H(x, z) < this.waterY0 + 0.6 || !this.lim(x, z)) return false; const k = this.taken.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] * 0.8 + r * 0.4); if (k) return false; this.patch(x, z, r); return true; }
  growTall() {
    for (const p of this.patches) {
      const R = p.r * 1.35, n = Math.ceil(R * R * 4 * (LITE ? 2.4 : p.reed ? 4.4 : 5.6)), A = [], B = []; for (let i = 0; i < n; i++) { const dx = this.r(-R, R), dz = this.r(-R, R), c = this.cv(p, p.x + dx, p.z + dz); if (c < this.r(0.05, 0.5)) continue; const hy = this.H(p.x + dx, p.z + dz); if (p.reed && (hy > this.waterY0 + 0.35 || hy < this.waterY0 - 0.55)) continue; A.push([dx, dz, this.r(0, TAU), 0]); B.push(p.h * lerp(0.68, 1, c) * this.r(0.82, 1.1), this.r(0.82, 1.12), p.reed); }
      const N = A.length; if (!N) continue; A.forEach((a, i) => (a[3] = i / N)); const y = this.H(p.x, p.z), g = tuftGeo("t", { aI: new THREE.InstancedBufferAttribute(new Float32Array(A.flat()), 4), aT: new THREE.InstancedBufferAttribute(new Float32Array(B), 3) }, N, R + 2);
      const m = new THREE.Mesh(g, grassMat("t")); m.position.set(p.x, y, p.z); m.receiveShadow = true; this.root.add(m); this.tall.push({ m, g, N, p });
    }
  }
  /* celice trave okoli kamere */
  stepGrass() {}
  view(i, cam, focus, other) {
    super.view(i, cam, focus, other);
    U.hT.value = this.hT; U.cT.value = this.cT; U.gS.value = this.size; U.gN.value = this.seg + 1; U.tip.value.set(this.sp.pal.tip); U.sunH.value.set(this.sunDir.x, 0, this.sunDir.z).multiplyScalar(0.75); U.dn.value = layout.n > 1 ? 0.62 : 1;
    if (this.clouds) { this.clouds.position.set(cam.position.x * 0.8, 0, cam.position.z * 0.8); this.clouds.rotation.y = this.time * 0.0012; } if (this.luna) { this.luna.position.copy(cam.position).addScaledVector(this.sunDir, 1100); this.luna.quaternion.copy(cam.quaternion); }
    U.f1.value.set(focus.x, focus.y, focus.z, 1); if (other) U.f2.value.set(other.x, other.y, other.z, 1); else U.f2.value.w = 0;
    const cx = cam.position.x, cz = cam.position.z, H2 = this.size / 2;
    for (const k of ["n", "f"]) {
      const [C, R, , den] = LAY[k], G = layer(k), pool = this.pool[k], q = C * 0.72; let u = 0;
      for (let a = Math.floor((cx - R) / C); a <= (cx + R) / C; a++) for (let b = Math.floor((cz - R) / C); b <= (cz + R) / C; b++) {
        const x = (a + 0.5) * C, z = (b + 0.5) * C, d = Math.hypot(x - cx, z - cz); if (d > R + q || Math.abs(x) > H2 - C / 2 || Math.abs(z) > H2 - C / 2 || (k === "f" && d < 27 - q)) continue;
        const e = Math.max(0, d - q), dn = den(e) * U.dn.value; let lv = LV.length - 1; while (lv && LV[lv] < dn) lv--; const m = pool[u] || (pool[u] = (() => { const o = new THREE.Mesh(G[0][0][0], grassMat(k)); o.userData.shared = true; o.receiveShadow = k === "n"; this.root.add(o); return o; })());
        u++; m.visible = true; m.geometry = G[(a * 7 + b * 13 + 9999) % 3][e > 8 ? 1 : 0][lv]; m.position.set(x, this.H(x, z), z);
      }
      for (; u < pool.length; u++) pool[u].visible = false;
    }
    for (const o of this.small) { const s = o.boundingSphere; o.visible = Math.hypot(s.center.x - cx, s.center.z - cz) < s.radius + 45; }
    for (const t of this.tall) { const d = Math.max(0, Math.hypot(t.p.x - cx, t.p.z - cz) - t.p.r); t.m.visible = d < 190; t.g.instanceCount = Math.ceil(t.N * Math.min(1, lerp(1, 0.16, smooth(12, 75, d)) + 0.02)); }
  }
  finish() {
    for (const G of this.rk.values()) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(G.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(G.n, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(G.c, 3)); g.setIndex(G.i); const m = new THREE.Mesh(g, rockM); m.castShadow = m.receiveShadow = true; this.root.add(m); } this.rk.clear();
    this.raise(); this.growTall(); super.finish();
  }
  dispose() { super.dispose(); this.hT.dispose(); this.cT.dispose(); if (this.water) this.water.material.dispose(); U.hT.value = U.cT.value = null; }
}
const LEDGE = 0.42, NONE = [], shC = new THREE.Color(), o1 = { c: new THREE.Color() }, mountM = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide });
const segDist = (x, z, q) => { const dx = q[2] - q[0], dz = q[3] - q[1], t = clamp(((x - q[0]) * dx + (z - q[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - q[0] - dx * t, z - q[1] - dz * t); };
const fwd = (yaw) => [-Math.sin(yaw), -Math.cos(yaw)];

/* ===========================================================
   ZEMLJEVIDI
   =========================================================== */
const GOLD = { g0: "#c79c50", g1: "#b0823c", g2: "#d8b568", lush: "#93923f", d0: "#b98f64", d1: "#a77d54", mud: "#6e5236", rock: "#b8a48c", tip: "#e0b868" };
const MAPS = {
  /* zora: prvi lov v rožnati jutranji meglici */
  zora: {
    seed: 21, R: 138, kili: 0.35, mount: "#7a7fb0", snow: "#ffe6dc", pal: { ...GOLD, g0: "#c99a5c", g2: "#dcb274" },
    cu: [11, "#ffc9b4", "#b48cb4", 0.8], sky: { top: "#6f86c8", hor: "#ffbfa6", sunC: "#ffb48a", dir: [0.72, 0.27, -0.62], sun: 4.0, hemi: 1.0, exp: 1.12, hemiS: "#dcc4dc", hemiG: "#a07c58", fog: "#f5bba4", near: 14, far: 430, cloud: 0.44, sunGlow: 1.1 },
    den: [0, 104, 0], ponds: [[-54, 14, 13]], herds: [[30, 36, 12], [-24, -12, 13], [62, 4, 12], [-66, 58, 11]], camps: [[-104, 20], [104, 22], [18, -92]],
    kopjes: [[78, 66, 1, 3], [-34, -66, 1.1, 5], [-104, -28, 0.9, 8], [66, -58, 1, 11]], baobabs: [[44, 74], [-88, 82], [14, -48], [98, -24]], decor: [["giraffe", 84, -44, 3], ["elephant", -74, -34, 3], ["zebra", 24, -66, 5]], fl: [70, "#ffd9b0", 0.05, 0.08],
  },
  /* dan: velika planjava pod modrim nebom */
  dan: {
    seed: 34, R: 142, kili: 0.62, kd: 0.8, cu: [15, "#ffffff", "#a9bcd6", 0.97], mount: "#6488b4", pal: { ...GOLD },
    sky: { top: "#1f66c4", hor: "#b4d8f0", sunC: "#fff0d2", dir: [0.42, 0.74, 0.35], sun: 4.4, hemi: 0.9, exp: 1.0, hemiS: "#bcd8f0", hemiG: "#a08458", fog: "#c6dcea", near: 80, far: 680, cloud: 0.3, sunGlow: 1.3 },
    den: [-76, 74, -0.95], ponds: [[34, 26, 15], [-60, -62, 9]], herds: [[-6, 24, 13], [0, -21, 13], [-66, -8, 12], [22, 72, 12]], camps: [[92, 58], [70, -70], [-20, -102], [-112, -20]],
    kopjes: [[-34, 104, 1, 21], [84, -8, 1.15, 23], [-34, -72, 0.9, 27], [54, 104, 1, 29]], baobabs: [[-32, 44], [58, -34], [-104, -52], [96, 88], [24, -92]], decor: [["elephant", 76, 26, 4], ["giraffe", 44, -72, 3], ["zebra", -88, 22, 5], ["zebra", 60, 78, 4]],
  },
  /* noč: mesečina in kresnice */
  noc: {
    seed: 47, R: 134, kili: -0.95, mount: "#1c2f58", snow: "#8fb0e0", pal: { ...GOLD, g0: "#b2975e", g1: "#96804e", g2: "#c4ac72", lush: "#7d8a48", tip: "#d8cc98", d0: "#94765a", d1: "#87694e" },
    sky: { top: "#0b1840", hor: "#35548a", sunC: "#b4ccff", dir: [-0.5, 0.52, -0.62], sun: 2.3, hemi: 1.15, exp: 1.35, hemiS: "#6f92d8", hemiG: "#4a4a5c", fog: "#2c4774", near: 24, far: 420, cloud: 0.34, sunGlow: 0.2, stars: 1 },
    den: [74, 66, 0.85], ponds: [[-8, 6, 12]], herds: [[12, 46, 11], [30, -4, 12], [-20, 54, 12], [-20, -14, 12]], camps: [[-90, 40], [-60, -76], [48, -88], [2, 108]],
    kopjes: [[62, 14, 1, 31], [-66, 12, 1.1, 33], [6, -62, 1, 37], [-30, 94, 0.9, 39]], baobabs: [[44, 88], [-52, 78], [70, -44], [-92, -34]], decor: [["elephant", -58, -44, 3], ["giraffe", 88, -18, 2], ["zebra", -80, 66, 4]], fl: [110, "#d6ff7a", 0.075, 0.05],
  },
  /* večer: zlata svetloba, kraljeva skala v daljavi */
  vecer: {
    seed: 58, R: 142, kili: 0.2, cu: [12, "#ffe2b4", "#b79cb0", 0.9], mount: "#8a86b4", snow: "#ffe0b8", pal: { ...GOLD, g0: "#d0a04c", g2: "#e0b862" },
    sky: { top: "#4f82c4", hor: "#ffd798", sunC: "#ffbf66", dir: [-0.78, 0.3, -0.45], sun: 4.6, hemi: 0.95, exp: 1.1, hemiS: "#cdbfd0", hemiG: "#a87c4c", fog: "#f6cd96", near: 26, far: 520, cloud: 0.52, sunGlow: 1.2 },
    king: [58, 30, -1.25, 13], den: [-62, 84, -0.6], ponds: [[-34, -20, 13]], herds: [[-14, 32, 12], [-76, 16, 12], [0, -20, 12], [26, 84, 11]], camps: [[-108, -14], [-30, -98], [60, -78], [112, 62]],
    kopjes: [[-10, 112, 1, 41], [-88, -58, 1.1, 43], [40, -62, 0.95, 47]], baobabs: [[-32, 58], [-8, -66], [92, -28], [-116, 56], [64, 108]], decor: [["giraffe", 34, -8, 3], ["elephant", -66, -40, 4], ["zebra", 0, 72, 4]], fl: [80, "#ffe0a0", 0.05, 0.06],
  },
  /* reka: prehod čez kamne, plitvina s krokodili, bogat travnik na drugi strani */
  reka: {
    seed: 63, R: 140, kili: -0.4, kd: 0.8, bloom: 40, cu: [13, "#ffffff", "#aabdd0", 0.95], mount: "#6488b4", river: { z: 20, cross: -14, ford: 56 }, pal: { ...GOLD, g0: "#bd9c4c", g1: "#a48a3e", g2: "#cfb462", lush: "#7f9138" },
    sky: { top: "#2f78c4", hor: "#d2e2e4", sunC: "#ffecc4", dir: [-0.55, 0.58, 0.4], sun: 4.2, hemi: 0.9, exp: 1.03, hemiS: "#c4dcea", hemiG: "#8f8450", fog: "#cfdedd", near: 60, far: 600, cloud: 0.32, sunGlow: 1.2 },
    den: [0, 104, 0], ponds: [], herds: [[-62, 66, 12], [54, 72, 11], [-30, -15, 13], [20, -16, 13]], camps: [[-112, 46], [112, 52], [60, -72], [-60, -84]],
    kopjes: [[-34, 100, 0.9, 51], [92, 84, 1, 53], [-88, -36, 1.1, 57], [58, -40, 1, 59]], baobabs: [[30, 104], [-88, 88], [-6, -58], [96, -28]], decor: [["elephant", 84, -8, 3], ["giraffe", -66, -54, 3], ["zebra", 34, -60, 5]],
  },
  /* skala: rdeč sončni zahod in kraljeva skala */
  skala: {
    seed: 76, R: 138, kili: 0.5, cu: [13, "#ff9a62", "#74406e", 0.9], mount: "#7d4468", snow: "#ffb48a", pal: { ...GOLD, g0: "#cc9a50", g1: "#b07e40", g2: "#dcb062", d0: "#bd9874", d1: "#a88260", rock: "#b89a86", tip: "#f0bc70" },
    sky: { top: "#3d3c7e", hor: "#ff8f52", sunC: "#ffa866", dir: [-0.5, 0.26, -0.82], sun: 4.3, hemi: 1.25, exp: 1.08, hemiS: "#b8a2c4", hemiG: "#8f7068", fog: "#e88a62", near: 28, far: 470, cloud: 0.5, sunGlow: 1.3 },
    king: [0, 44, 0, 22], ponds: [[-62, -14, 12]], herds: [[-30, -42, 13], [44, -30, 12], [72, 26, 12]], camps: [[-104, 34], [106, -20], [0, -100], [70, -86]],
    kopjes: [[-70, 44, 1, 61], [78, -58, 1.1, 63], [-70, -66, 1, 67], [92, 70, 0.9, 69]], baobabs: [[-42, 62], [34, -68], [-100, -10], [54, 84]], decor: [["elephant", -90, -36, 3], ["giraffe", 14, -78, 3], ["zebra", 96, 8, 4]], fl: [90, "#ffb070", 0.055, 0.12],
  },
};

export function buildMap(name) {
  const sp = Object.assign({ dirt: [], paths: [] }, MAPS[name] || MAPS.dan), sd = sp.seed, WY = -1.1, RV = sp.river, K = sp.king && { x: sp.king[0], z: sp.king[1], yaw: sp.king[2], r: sp.king[3], h: 1.2, top: 8.4 };
  /* brlog ob kraljevi skali leži pod pomolom (sredina dvorišča pred votlino) */
  if (K && !sp.den) { const f = fwd(K.yaw); sp.den = [K.x - f[0] * 9, K.z - f[1] * 9, K.yaw]; }
  const D = sp.den, F = fwd(D[2]), atKing = K && !MAPS[name].den, den = { x: D[0], z: D[1], r: 7, yaw: D[2] }, sx = F[1], sz = -F[0];
  const so = atKing ? 23 : 15, spawn = { x: D[0] + F[0] * so - sx * 1.3, z: D[1] + F[1] * so - sz * 1.3, yaw: D[2] }, spawn2 = { x: spawn.x + sx * 2.6, z: spawn.z + sz * 2.6, yaw: D[2] };
  const edge = (a) => sp.R + noise(Math.cos(a) * 1.7 + 5, Math.sin(a) * 1.7, sd) * 9, lim = (x, z) => { const d = Math.hypot(x, z); return d < sp.R - 10 || d < edge(Math.atan2(z, x)); };
  /* reka: sredina, polovica širine, dno (plitvina ob brodu) */
  const rz = (x) => RV.z + Math.sin(x * 0.021 + 0.7) * 11 + noise(x * 0.03, 4, sd) * 5, rw = (x) => 8.7 + noise(x * 0.05, 8, sd) * 0.8 + smooth(18, 6, Math.abs(x - RV.ford)) * 2.6 + smooth(150, 260, Math.abs(x)) * 30;
  const rn = RV && ((x) => { const d = rz(x + 0.5) - rz(x - 0.5), l = Math.hypot(1, d); return [-d / l, 1 / l]; }), rd = (x, z) => { const n = rn(x); return Math.abs(z - rz(x)) * n[1]; };
  const kl = K && ((x, z) => { const dx = x - K.x, dz = z - K.z, c = Math.cos(K.yaw), s = Math.sin(K.yaw); return [dx * c - dz * s, dx * s + dz * c]; });
  /* planota in klančina kraljeve skale: 0..1 */
  const kingK = K && ((x, z) => { const [lx, lz] = kl(x, z), e = Math.hypot(lx / 10.2, (lz - 30) / 8.6), p = smooth(1.12, 0.96, e), t = clamp(((lx - 27) * -18 + (lz - 21.5) * 7.5) / (18 * 18 + 7.5 * 7.5), 0, 1), d = Math.hypot(lx - 27 + 18 * t, lz - 21.5 - 7.5 * t); return Math.max(p, t * smooth(4.4, 2.7, d)); });
  const base = (x, z) => {
    const r = Math.hypot(x, z), a = Math.atan2(z, x); let h = 1.5 + fbm(x * 0.013, z * 0.013, sd, 3) * 4.2 + fbm(x * 0.05, z * 0.05, sd + 5, 2) * 0.55; h = 0.55 + Math.log(1 + Math.exp((h - 0.55) * 1.6)) / 1.6;
    const am = 1.5 + 11 * smooth(-0.05, 0.5, noise(Math.cos(a) * 1.5 + sd, Math.sin(a) * 1.5, 3)); h += smooth(sp.R - 4, sp.R + 42, r) * am * (1 - smooth(300, 700, r) * 0.7) + smooth(200, 600, r) * fbm(x * 0.004, z * 0.004, sd + 9, 3) * 22; if (r > 200) h = Math.max(h, 0.4);
    for (const p of sp.ponds) { const an = Math.atan2(z - p[1], x - p[0]), R = p[2] * (1 + noise(Math.cos(an) * 1.3 + p[0], Math.sin(an) * 1.3, sd) * 0.22), d = Math.hypot(x - p[0], z - p[1]); h = lerp(-2.5, lerp(-0.35, h, smooth(R + 1.5, R + 13, d)), smooth(R * 0.35, R + 1.5, d)); }
    if (RV) { const d = rd(x, z), w = rw(x), fo = smooth(17, 7, Math.abs(x - RV.ford)), bed = lerp(-3.0, WY - 0.42, fo); h = lerp(bed, lerp(-0.35, h, smooth(w + 1, w + 13, d)), smooth(w * lerp(0.55, 0.8, fo), w + 1.2, d)); }
    return h;
  };
  const pads = [{ x: den.x - F[0] * 3, z: den.z - F[1] * 3, r: 13, h: 1.2, f: 14 }, ...sp.herds.map((q) => ({ x: q[0], z: q[1], r: q[2] * 0.6, h: 1.25, f: 16 }))];
  if (K) { pads.push({ x: K.x, z: K.z, r: K.r, h: K.h, f: 12 }, { x: K.x - fwd(K.yaw)[0] * 24, z: K.z - fwd(K.yaw)[1] * 24, r: 24, h: K.h, f: 14 }); const b0 = base; sp.kb = b0; }
  /* poti: brlog → črede → voda */
  const hub = [spawn.x + F[0] * 5, spawn.z + F[1] * 5]; sp.paths.push([den.x, den.z, ...hub]);
  const wp = sp.ponds.map((p) => [p[0], p[1]]); if (RV) wp.push([RV.cross, rz(RV.cross) + 9]);
  for (const h of sp.herds) { if (RV && h[1] < RV.z) { sp.paths.push([RV.cross, rz(RV.cross) - 9, h[0], h[1]]); continue; } sp.paths.push([hub[0], hub[1], h[0], h[1]]); const p = wp.slice().sort((a, b) => Math.hypot(a[0] - h[0], a[1] - h[1]) - Math.hypot(b[0] - h[0], b[1] - h[1]))[0]; if (p) sp.paths.push([h[0], h[1], p[0], p[1]]); }
  if (RV) { sp.paths.push([...hub, RV.cross, rz(RV.cross) + 9], [...hub, RV.ford, rz(RV.ford) + 11], [RV.ford, rz(RV.ford) - 11, 20, -20]); }
  if (K && !atKing) sp.paths.push([sp.herds[0][0], sp.herds[0][1], K.x, K.z]);
  sp.dirt.push([den.x, den.z, 6.4], [den.x - F[0] * 9, den.z - F[1] * 9, 6, 1]); if (K) sp.dirt.push([K.x, K.z, K.r * 0.8, 0.78]); for (const k of sp.kopjes) sp.dirt.push([k[0], k[1], 7 * k[2], 0.7]); for (const b of sp.baobabs) sp.dirt.push([b[0], b[1], 3.4, 0.7]);
  const dc = Math.cos(den.yaw), ds = Math.sin(den.yaw); sp.caveAt = (x, z, y) => { const dx = x - den.x, dz = z - den.z, lx = dx * dc - dz * ds, lz = dx * ds + dz * dc; return smooth(8.2, 11, lz) * smooth(16, 14, lz) * smooth(4.4, 2.6, Math.abs(lx)); };
  if (RV) sp.fordAt = (x, z) => smooth(15, 9, Math.abs(x - RV.ford) + noise(x * 0.4, z * 0.4, 5) * 2) * smooth(16, 13, Math.abs(z - rz(x)));
  if (K) sp.rockAt = (x, z) => smooth(0.04, 0.2, kingK(x, z));

  class Map1 extends Savanna {
    makeHeights() { super.makeHeights(); if (K) { const n = this.seg + 1; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i * this.cell - this.size / 2, z = j * this.cell - this.size / 2, k = kingK(x, z); if (k > 0) this.hs[j * n + i] += k * K.top; } } }
  }
  const W = new Map1({ size: 420, seg: 264, seed: sd, sp, sky: sp.sky, pads, base, lim, minH: WY - 3, waterY0: WY, water: WY, waterC: name === "noc" ? "#16304e" : sp.waterC || "#46583f", rockC: sp.pal.rock, plant: [], noGrass: [], shadowR: 38 });
  W.clear(den.x, den.z, 13); W.clear(spawn.x, spawn.z, 9); for (const h of sp.herds) W.clear(h[0], h[1], h[2] + 2); for (const c of sp.camps) W.clear(c[0], c[1], 5); if (K) { W.clear(K.x, K.z, K.r + 2); }
  W.noGrass.push([den.x, den.z, 9], [spawn.x, spawn.z, 3.5], [den.x - F[0] * 11, den.z - F[1] * 11, 11], ...sp.herds.map((h) => [h[0], h[1], h[2] * 0.55])); if (K) W.noGrass.push([K.x, K.z, K.r], [K.x - fwd(K.yaw)[0] * 28, K.z - fwd(K.yaw)[1] * 28, 24]);

  const medals = []; W.denRocks(den.x, den.z, den.yaw, { low: atKing, seed: atKing ? 0 : sd, mir: !atKing && sd % 2 === 0 }); if (K) { K.solo = !atKing; W.kingRocks(K); }
  sp.kopjes.forEach((k, i) => { const t = W.kopje(...k); if (i < (K ? 1 : 2)) medals.push({ x: t[0], y: W.top(t[0], t[1]), z: t[1] }); });
  if (K) { const c = Math.cos(K.yaw), s = Math.sin(K.yaw), lx = 0.2 - Math.sin(LEDGE) * 14, lz = 28 - Math.cos(LEDGE) * 14, x = K.x + lx * c + lz * s, z = K.z - lx * s + lz * c; medals.push({ x, y: W.top(x, z), z }); }
  for (const [x, z] of sp.baobabs) { W.plant.push(["bao", x, z, W.r(0.9, 1.15)]); W.taken.push([x, z, 5]); W.clear(x, z, 5); }
  { const b = sp.baobabs[0], a = Math.atan2(b[1] - spawn.z, b[0] - spawn.x), x = b[0] + Math.cos(a) * 3.4, z = b[1] + Math.sin(a) * 3.4; medals.push({ x, y: W.top(x, z), z }); }

  /* reka: kamni za prehod, hlod, brzice na robovih, krokodili */
  let crocs, far; if (RV) {
    const x0 = RV.cross, n = rn(x0), z0 = rz(x0), st = [-7.6, -4.3, 6.0]; W.stones = [];
    st.forEach((q, i) => { const o = [0.5, -0.5, 0.3][i], X = x0 + n[0] * q + n[1] * o, Z = z0 + n[1] * q - n[0] * o, top = 0.46 + (i % 2) * 0.12; W.stone(X, WY + top - 1.0, Z, 1.16 + (i % 2) * 0.12, 1.5, 1.12, { flat: 0.67, seed: 700 + i * 17, e: 3, det: 4, c: "#a89c8c" }); W.stones.push({ x: X, z: Z, y: W.top(X, Z) }); });
    /* hlod med njimi */
    const b = new Batch(), lx = x0 + n[0] * 0.95, lz = z0 + n[1] * 0.95, A = [x0 - n[0] * 0.9, WY + 0.16, z0 - n[1] * 0.9], B = [x0 + n[0] * 2.6, WY + 0.22, z0 + n[1] * 2.6], g = limb(null, null, [[A[0] - n[0] * 0.8, A[1] - 0.08, A[2] - n[1] * 0.8], A, [lx + 0.2, WY + 0.24, lz], B, [B[0] + n[0] * 0.9, B[1] - 0.1, B[2] + n[1] * 0.9]], [0.42, 0.46, 0.44, 0.42, 0.3], "#fff", 14, 4, (a, t) => 1 + Math.sin(a * 5 + t * 4) * 0.05); W.b.geo(barkM, g, ID, "#8a7560");
    { const P = g.attributes.position, S1 = 15, last = P.count - S1; for (const [o, r, f] of [[0, 0.42, -1], [last, 0.3, 1]]) { const m = V(0, 0, 0); for (let i = 0; i < 14; i++) m.add(_v.fromBufferAttribute(P, o + i)); m.multiplyScalar(1 / 14); const e = V(0, 0, 0).fromBufferAttribute(P, o).sub(m), h = V(0, 0, 0).fromBufferAttribute(P, o + 4).sub(m), nn = e.cross(h).normalize(); if (nn.dot(_v.set(n[0] * f, 0, n[1] * f)) < 0) nn.negate(); const Q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), nn); for (const [k, c, d] of [[1.03, "#6d5842", 0], [0.86, "#c9a676", 0.012], [0.6, "#b08a5c", 0.02], [0.52, "#cfae80", 0.026], [0.28, "#a88155", 0.032], [0.2, "#c6a272", 0.038]]) W.b.geo(M.matte, new THREE.CircleGeometry(r * k, 16), new THREE.Matrix4().compose(m.clone().addScaledVector(nn, d + 0.004), Q, V(1, 1, 1)), c); } }
    W.meshSolid(g.attributes.position.array, g.index.array); W.stones.splice(2, 0, { x: lx + 0.2, z: lz, y: W.top(lx + 0.2, lz) });
    limb(W.b, barkM, [[B[0] + 0.3, WY + 0.3, B[2]], [B[0] + 0.9, WY + 0.8, B[2] + 0.2], [B[0] + 1.1, WY + 1.5, B[2] + 0.1]], [0.12, 0.07, 0.02], "#8a7560", 6);
    for (const [x, s] of [[-132, 1], [-126, -1], [130, 1], [124, -1], [-138, 0], [137, 0]]) for (let i = -2; i <= 2; i++) W.stone(x + W.r(-3, 3), WY + 0.1, rz(x) + i * 4.4 + W.r(-1, 1), W.r(1.3, 2.4), W.r(1, 1.9), W.r(1.3, 2.2), {});
    /* brod: prodniki ob straneh kažejo plitvino */
    for (let i = 0; i < 34; i++) { const e = i % 2 ? 1 : -1, x = RV.ford + e * W.r(8.6, 12), z = rz(x) + (i % 4 < 2 ? 1 : -1) * W.r(4.6, 11.5), q = W.r(0.22, 0.62), y = W.H(x, z); W.stone(x, Math.max(y, WY - 0.3) + q * 0.12, z, q * 1.2, q * 0.62, q, { flat: 0.8, det: 2 }); }
    crocs = [[RV.ford - 9, -4, RV.ford + 9, -3], [RV.ford + 10, 3, RV.ford - 8, 4], [RV.ford - 22, 1, RV.ford - 10, -1], [RV.cross - 16, 2, RV.cross - 5, 3], [RV.cross + 5, -3, RV.cross + 17, -2], [RV.ford + 12, 0, RV.ford + 26, 1]].map(([a, p, b, q]) => { const z = rz(a) + p, z2 = rz(b) + q; return { x: a, z, x2: b, z2, yaw: Math.atan2(-(b - a), -(z2 - z)) }; });
    far = { x: -6, z: -22 }; W.clear(far.x, far.z, 7); W.noGrass.push([far.x, far.z, 5]); W.taken.push([RV.cross, rz(RV.cross) + 12, 6], [RV.cross, rz(RV.cross) - 12, 6], [RV.ford, rz(RV.ford) + 14, 7], [RV.ford, rz(RV.ford) - 14, 7]); W.noGrass.push([RV.cross, rz(RV.cross), 14], [RV.ford, rz(RV.ford), 16]);
  }
  /* mesta za pitje: točke na obrežju */
  const water = []; const shore = (cx, cz, a, m = 40) => { for (let d = 1; d < m; d += 0.1) { const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (W.H(x, z) > WY + 0.06) return { x, z, r: 2.6 }; } };
  for (const p of sp.ponds) { const a0 = Math.atan2(spawn.z - p[1], spawn.x - p[0]); for (const k of p[2] > 10 ? [0, 2.1, -2.1] : [0, 3.1]) { const q = shore(p[0], p[1], a0 + k); if (q) { water.push(q); W.noGrass.push([q.x, q.z, 5]); } } }
  if (RV) for (const [x, s] of [[-52, 1], [-32, 1], [16, 1], [34, 1], [-40, -1], [8, -1]]) { const q = shore(x, rz(x), s * Math.PI / 2); water.push(q); W.noGrass.push([q.x, q.z, 5]); }

  /* visoka trava: ob čredah, ob poteh, naokoli; ločje v plitvini */
  for (const h of sp.herds) { const a0 = Math.atan2(spawn.z - h[1], spawn.x - h[0]); for (const k of [0.35, -0.55, 1.35, -1.6, 2.5, -2.7]) W.patchIf(h[0] + Math.cos(a0 + k) * (h[2] + W.r(3, 6)), h[1] + Math.sin(a0 + k) * (h[2] + W.r(3, 6)), W.r(3.2, 5.6)); if (!RV || h[1] > RV.z) W.route(spawn.x, spawn.z, h[0], h[1]); }
  for (let i = 0; i < 90 && W.patches.length < 52; i++) { const a = W.r(0, TAU), d = Math.sqrt(W.r(0, 1)) * (sp.R - 14); W.patchIf(Math.cos(a) * d, Math.sin(a) * d, W.r(2.7, 5.8)); }
  const reed = (x, z, r) => { if (!W.noGrass.some((q) => Math.hypot(q[0] - x, q[1] - z) < r + 1)) W.patch(x, z, r, { reed: 1, h: 1.35 }); };
  for (const p of sp.ponds) for (let i = 0; i < 7; i++) { const q = shore(p[0], p[1], i / 7 * TAU + 0.4); if (q) reed(q.x, q.z, W.r(2, 3)); } if (RV) for (let x = -128; x < 130; x += 11) for (const s of [1, -1]) { const q = shore(x, rz(x), s * Math.PI / 2); if (q && W.rand() < 0.62) reed(q.x, q.z, W.r(2, 3.2)); }
  for (const p of W.patches) W.taken.push([p.x, p.z, p.r * 0.6]);

  /* drevesa, grmi, termitnjaki, balvani */
  const inn = (x, z) => lim(x, z), out = (x, z) => !lim(x * 0.97, z * 0.97) && Math.max(Math.abs(x), Math.abs(z)) < 205;
  W.sow(["aca", "aca1", "aca2", "aca"], 62, { r1: sp.R, gap: 4.8, test: inn, s: [0.85, 1.35] }); W.sow(["aca", "aca2", "aca1"], 46, { r0: sp.R, r1: 215, gap: 6, test: out, s: [1, 1.5] }); W.sow(["dead"], 5, { r1: sp.R, gap: 5, test: inn, s: [0.9, 1.3] });
  for (let i = 0; i < 15; i++) { const a = W.r(0, TAU), d = Math.sqrt(W.r(0.05, 1)) * (sp.R - 6), x = Math.cos(a) * d, z = Math.sin(a) * d; if (W.free(x, z, 2)) W.termite(x, z, W.r(1.3, 2.9)); }
  for (let i = 0; i < 70; i++) { const a = W.r(0, TAU), d = Math.sqrt(W.r(0.02, 1)) * (sp.R + 6), x = Math.cos(a) * d, z = Math.sin(a) * d, s = i % 6 ? W.r(0.35, 0.8) : W.r(1.1, 1.9); if (W.free(x, z, s + 0.6)) { W.stone(x, W.H(x, z) + s * 0.15, z, s, s * 0.8, s * W.r(0.8, 1.1)); W.taken.push([x, z, s + 0.5]); } }
  W.sow(["bush", "bush", "shrub"], 150, { r1: sp.R, gap: 1.3, test: inn, s: [0.6, 1.25] });
  /* trnasta ograja na robu */
  for (let a = 0; a < TAU; a += 0.0185) for (let k = 0; k < 2; k++) { const d = edge(a) + 1.6 + k * 2.8 + W.r(-0.4, 2.2), x = Math.cos(a) * d, z = Math.sin(a) * d, m = noise(a * 9, k, sd); if (W.H(x, z) > WY + 0.25) W.plant.push([m > 0.25 ? "shrub" : "bush", x, z, W.r(1.2, 1.9) + (W.rand() < 0.2 ? 0.9 : 0)]); }
  for (let a = 0; a < TAU; a += 0.11) if (noise(a * 4, 5, sd) > 0) { const d = edge(a) + W.r(1.5, 6), x = Math.cos(a) * d, z = Math.sin(a) * d, s = W.r(1.3, 3); if (W.H(x, z) > WY + 0.25) W.stone(x, W.H(x, z) + s * 0.1, z, s, s * 0.85, s, {}); }
  /* kamenčki in suhljad na goli zemlji */
  for (let i = 0; i < 5000 && i < (LITE ? 1500 : 5000); i++) { const a = W.r(0, TAU), d = Math.sqrt(W.rand()) * sp.R, x = Math.cos(a) * d, z = Math.sin(a) * d; if (W.H(x, z) < WY) continue; W.shade(o1, x, W.H(x, z), z, 1); if (o1.g < 0.5 || i % 9 === 0) W.plant.push([i % 4 ? "peb" : "twig", x, z, W.r(0.6, 1.4), W.H(x, z)]); }
  /* cvetlice v gručah po travi, lokvanji ob bregu */
  for (let i = 0, k = 0; i < 400 && k < (sp.bloom ?? 26); i++) { const a = W.r(0, TAU), d = Math.sqrt(W.r(0.01, 1)) * (sp.R - 8), cx = Math.cos(a) * d, cz = Math.sin(a) * d; W.shade(o1, cx, W.H(cx, cz), cz, 1); if (o1.g < 0.6 || !W.free(cx, cz, 0)) continue; const f = ["flW", "flY", "flP"][k++ % 3]; for (let j = 0; j < 11; j++) { const x = cx + W.r(-3.6, 3.6), z = cz + W.r(-3.6, 3.6), y = W.H(x, z); W.shade(o1, x, y, z, 1); if (o1.g > 0.45 && y > WY + 0.4) W.plant.push([f, x, z, W.r(0.8, 1.25), y + 0.05]); } }
  const lily = (x, z) => { for (let j = 0; j < 4; j++) { const X = x + W.r(-1.6, 1.6), Z = z + W.r(-1.6, 1.6), dp = WY - W.H(X, Z); if (dp > 0.25 && dp < 1.3 && !water.some((q) => Math.hypot(q.x - X, q.z - Z) < 3) && !(RV && (Math.abs(X - RV.cross) < 12 || Math.abs(X - RV.ford) < 14))) W.plant.push(["lily", X, Z, W.r(0.9, 1.4), WY]); } };
  for (const p of sp.ponds) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.2, q = shore(p[0], p[1], a); if (q) lily(q.x - Math.cos(a) * 2.6, q.z - Math.sin(a) * 2.6); } if (RV) for (let x = -112; x < 116; x += 13) for (const e of [1, -1]) { const q = shore(x, rz(x), e * Math.PI / 2); if (q) lily(q.x, q.z - e * 2.2); }
  for (let i = 0; i < 230; i++) { const a = W.r(0, TAU), d = lerp(222, 760, Math.pow(W.rand(), 1.4)), x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.max(Math.abs(x), Math.abs(z)) > 214 && !(RV && rd(x, z) < rw(x) + 8)) W.plant.push(["acaF", x, z, W.r(1, 1.7)]); }
  W.finish(); if (sp.fl) W.flakes(...sp.fl);
  return { W, spawn, spawn2, den, water, herds: sp.herds.map(([x, z, r]) => ({ x, z, r })), camps: sp.camps.map(([x, z]) => ({ x, z })), medals, crocs, far, rock: K ? (() => { const f = fwd(K.yaw), x = K.x - f[0] * 27, z = K.z - f[1] * 27; return { x, y: W.top(x, z), z }; })() : null, ramp: K ? (() => { const c = Math.cos(K.yaw), s = Math.sin(K.yaw), x = K.x + 33 * c + 19 * s, z = K.z - 33 * s + 19 * c; return { x, y: W.H(x, z), z, tx: K.x + 9 * c + 29 * s, tz: K.z - 9 * s + 29 * c }; })() : null, yard: K ? { x: K.x, z: K.z, r: K.r } : null, decor: sp.decor.map(([k, x, z, n]) => ({ k, x, z, n })) };
}
export const MAP_NAMES = Object.keys(MAPS);
export { Savanna, KIND, kindGeo, limb, card, pad, icoS, n3, mulb, segDist, fwd, cloudMat, acaM, barkM, petM, rockM, landM, mountM, grassMat, WPOS, VCOL, BUMP };
