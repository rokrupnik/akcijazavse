/* ===========================================================
   KOCKOGRAD — materiali: voksli (Lambert + lastna svetloba blokov), voda, daljni pogled
   U = skupne vrednosti senčilnikov (nebo, čas, žarometi …); nastavlja jih w-sky.js in world.js
   =========================================================== */
import { THREE, wind, V } from "../sokol/core.js";
import { buildTiles } from "./w-tiles.js";
import { TILES } from "./w-blocks.js";

const C = (c) => new THREE.Color(c), v4 = () => new THREE.Vector4();
export const U = { uTop: { value: C("#3f86d8") }, uHor: { value: C("#bfe0f2") }, uSunC: { value: C("#fff1d6") }, uSunD: { value: V(0, 1, 0) }, uGlow: { value: 1 }, uFog: { value: 430 }, wt: wind, uUw: { value: 0 }, uIn: { value: 0 }, uLit: { value: C("#fff") }, uBl: { value: 1.6 }, uMin: { value: C("#0a0c14") }, uSunK: { value: 1 }, uNse: { value: null }, uMap: { value: null }, uNrm: { value: null }, uMask: { value: null }, uVis: { value: V(0, 0, 0) }, uWav: { value: null }, hP: { value: [v4(), v4()] }, hD: { value: [v4(), v4()] }, uHc: { value: C("#fff0cf") } };

/* naravne ploščice, ki se na vrhu kock naključno obračajo, da se vzorec ne ponavlja */
const ROT = new Set(["grass", "dirt", "stone", "sand", "redsand", "gravel", "snow", "redrock", "basalt", "ash", "moss", "jgrass", "clay", "asphalt", "ore_coal", "ore_gold", "ore_ruby", "ore_emer"]), ROTM = (() => { const a = new Array(8).fill(0); TILES.forEach((n, i) => { if (ROT.has(n)) a[i >> 5] = (a[i >> 5] | 1 << (i & 31)) >>> 0; }); return a.map((v) => v + "u").join(); })();
/* ponovljiv mehak šum in relief valov */
function noiseTex(n, f, wav) {
  const h = new Float32Array(n * n), H = (x, y, s) => { let q = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695); q = Math.imul(q ^ (q >>> 13), 1274126177); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; }; let mn = 9, mx = -9;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let v = 0, a = 0.5, c = f; for (let o = 0; o < 4; o++) { const x = i / n * c, y = j / n * c, X = Math.floor(x), Y = Math.floor(y), u = x - X, w = y - Y, p = u * u * (3 - 2 * u), q = w * w * (3 - 2 * w), g = (s, t) => H((X + s) % c, (Y + t) % c, o + (wav ? 9 : 1)); v += a * ((g(0, 0) * (1 - p) + g(1, 0) * p) * (1 - q) + (g(0, 1) * (1 - p) + g(1, 1) * p) * q); c *= 2; a *= 0.5; } h[j * n + i] = v; mn = Math.min(mn, v); mx = Math.max(mx, v); }
  const d = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; if (wav) { const dx = h[j * n + (i + 1) % n] - h[j * n + (i + n - 1) % n], dy = h[((j + 1) % n) * n + i] - h[((j + n - 1) % n) * n + i]; d[k * 4] = Math.max(0, Math.min(255, 128 - dx * 1500)); d[k * 4 + 1] = Math.max(0, Math.min(255, 128 - dy * 1500)); d[k * 4 + 2] = (h[k] - mn) / (mx - mn) * 255; } else d[k * 4] = d[k * 4 + 1] = d[k * 4 + 2] = (h[k] - mn) / (mx - mn) * 255; d[k * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
/* nebo kot funkcija smeri: isto uporabljajo kupola, meglica in odsevi, zato se obzorje povsod ujema */
export const SKY = `uniform vec3 uTop, uHor, uSunC, uSunD, uLit; uniform float uGlow, uFog, uUw, uIn, wt;
  vec3 skyC(vec3 d){ float h = max(d.y, 0.); vec3 c = mix(uHor, uTop, pow(clamp(h*1.35,0.,1.), .52)); float s = max(dot(d, uSunD), 0.); return c + uSunC*uGlow*(pow(s,7.)*.10 + pow(s,48.)*.22); }
  vec3 hazy(vec3 col, vec3 wp, float sky){ float inn = uIn*(1.-smoothstep(.05,.5,sky)); vec3 v = wp-cameraPosition; float l = length(v); vec3 d = v/max(l,.001); if(uUw > .5){ float f = 1.-exp(-l*.055); return mix(col*vec3(.55,.85,.95), vec3(.02,.20,.30)*(uLit*.9+.05), f); }
    float q = l/mix(uFog, 90., inn), f = 1.-exp(-pow(q, 1.7)); f = max(f, .10*(1.-exp(-q*3.))); vec3 fc = skyC(normalize(vec3(d.x, max(d.y,0.)*.6+.015, d.z))); fc = mix(fc, vec3(.030,.034,.055), inn); return mix(col, fc, clamp(f,0.,1.)); }\n`;
const WAVE = (cut) => `{ int fl = int(aT.w+.5); int wv = (fl >> 4) & 3; vec3 wp0 = (modelMatrix*vec4(position,1.)).xyz; ${cut ? `if(wv == 1 && (fl & 15) == 15){ float k = aT.x/128.; transformed.y += sin(wt*5.-k*6.)*k*2.2; vec3 pn = vec3(normal.x, 0., normal.z); transformed += pn*sin(wt*4.3-k*5.+wp0.y)*k*4.; } else if(wv == 1){ transformed.x += sin(wt*1.5+wp0.x*.7+wp0.y*.9)*.9; transformed.z += cos(wt*1.3+wp0.z*.8+wp0.y)*.9; transformed.y += sin(wt*2.1+wp0.x*1.3+wp0.z)*.5; } else if(wv == 2){ float k = aT.y/128.; k *= k; transformed.x += (sin(wt*1.7+wp0.x*.6+wp0.z*.35)*1.7+sin(wt*4.3+wp0.x*2.1)*.5)*k; transformed.z += cos(wt*1.4+wp0.z*.7+wp0.x*.3)*1.4*k; }` : ""} }`;
const lfb = () => THREE.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= azvSh;/g, "azvSh *= azvK; directLight.color *= azvSh;").replace("( NUM_POINT_LIGHTS > 0 )", "( 0 > 1 )");
const HEAD = `uniform vec4 hP[2], hD[2]; uniform vec3 uHc; vec3 beams(vec3 p, vec3 n){ vec3 o = vec3(0.); for(int i = 0; i < 2; i++){ if(hP[i].w <= 0.) continue; vec3 v = p-hP[i].xyz; float l = length(v); if(l > 46.) continue; v /= max(l,.01); float c = dot(v, hD[i].xyz); o += uHc*hP[i].w*smoothstep(hD[i].w, hD[i].w+.12, c)*(.5+.5*max(0.,dot(n,-v)))*pow(max(0.,1.-l/46.),1.3)/(1.+l*.045); } return o; }\n`;
const SHADE = `uniform sampler2D uNse; float cloudSh(vec2 p){ return mix(.58, 1., smoothstep(.34,.58, textureLod(uNse, (p+vec2(wt*2.6,wt*1.1))*.0019, 0.).r)); }\n`;

function patch(m, kind) {
  const cut = kind === "cut", glass = kind === "glass"; m.fog = false; m.customProgramCacheKey = () => "kocke-" + kind;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); s.vertexShader = `attribute vec4 aT, aL; varying vec2 vU; varying vec4 vL; varying vec3 vW; varying float vA; flat varying vec3 vNw; flat varying int vLay, vFl; uniform float wt;\n` + s.vertexShader.replace("#include <begin_vertex>", `vec3 transformed = position; ${WAVE(cut)} vU = aT.xy/128.; vLay = int(aT.z+.5); vFl = int(aT.w+.5); vA = float((vFl >> 6) & 3)/3.; vFl = (vFl & 63) | (length(modelMatrix[0].xyz) < .05 ? 64 : 0); vL = aL; vNw = normalize(mat3(modelMatrix)*normal); vW = (modelMatrix*vec4(transformed,1.)).xyz;`);
    s.fragmentShader = `precision highp sampler2DArray; varying vec2 vU; varying vec4 vL; varying vec3 vW; varying float vA; flat varying vec3 vNw; flat varying int vLay, vFl; uniform sampler2DArray uMap, uNrm; uniform float uBl, uSunK, uAl; uniform vec3 uMin, uTint;\n` + SKY + SHADE + HEAD + s.fragmentShader
      .replace("#include <map_fragment>", `vec2 uv = clamp(vU, .003, .997); int wv = (vFl >> 4) & 3; float lay = float(vLay); int rt = 0; if(vFl < 64 && vNw.y > .5 && ((uint[8](${ROTM})[vLay >> 5] >> uint(vLay & 31)) & 1u) == 1u){ vec2 id = floor(vW.xz); rt = int(fract(sin(dot(mod(id,97.), vec2(12.9898,78.233)))*43758.5453)*8.); if(rt > 3) uv.x = 1.-uv.x; int k = rt & 3; uv = k == 0 ? uv : k == 1 ? vec2(uv.y,1.-uv.x) : k == 2 ? 1.-uv : vec2(1.-uv.y,uv.x); } if(wv == 3) uv = (abs(vNw.y) > .5 ? vW.xz : vec2(vW.x+vW.z, vW.y+wt*.35))*.5 + vec2(wt*.035, wt*.021) + .18*sin(vW.zx*.9+wt*.4);
        vec4 tx = texture(uMap, vec3(uv, lay)), nr = texture(uNrm, vec3(uv, lay)); ${cut ? "if(tx.a < .45) discard;" : ""} vec3 ab = tx.rgb; float n1 = texture2D(uNse, vW.xz*.023+vW.y*.013).r, n2 = texture2D(uNse, vW.zx*.0047+.3).r, gr = smoothstep(.015,.09, ab.g-max(ab.r,ab.b));
        ab *= mix(.88, 1.1, n1); ab = mix(ab, ab*mix(vec3(1.38,1.08,.62), vec3(.72,.98,.95), smoothstep(.25,.75,n2)), gr*.62); diffuseColor.rgb = ab*uTint; ${glass ? "diffuseColor.a = tx.a;" : ""}
        float ao = mix(.42, 1., vA), sk = vL.x, azvK = smoothstep(.12,.55,sk)*cloudSh(vW.xz);`)
      .replace("#include <normal_fragment_maps>", `vec3 N = vNw, T = abs(N.y) > .5 ? vec3(1.,0.,0.) : abs(N.x) > .5 ? vec3(0.,0.,-sign(N.x)) : vec3(sign(N.z),0.,0.), Bi = cross(N, T); vec2 b0 = nr.xy*2.-1.; { int k = rt & 3; b0 = k == 0 ? b0 : k == 1 ? vec2(-b0.y,b0.x) : k == 2 ? -b0 : vec2(b0.y,-b0.x); if(rt > 3) b0.x = -b0.x; } vec2 bm = b0*${cut ? ".25" : "1.05"}; float hl = 0.;
        ${cut ? "" : `if(wv == 0){ vec2 fw = fwidth(vU); float wd = .07, fd = clamp(1.4-max(fw.x,fw.y)*16., 0., 1.); if(fd > 0.){ float a = (vFl & 1) != 0 ? 1.-smoothstep(0.,wd,vU.x) : 0., b = (vFl & 2) != 0 ? 1.-smoothstep(0.,wd,1.-vU.x) : 0., c = (vFl & 4) != 0 ? 1.-smoothstep(0.,wd,vU.y) : 0., e = (vFl & 8) != 0 ? 1.-smoothstep(0.,wd,1.-vU.y) : 0.; bm += vec2(b-a, e-c)*.95*fd; hl = max(max(a,b),max(c,e))*fd; } }`}
        vec3 nW = normalize(N + T*bm.x + Bi*bm.y); normal = normalize((viewMatrix*vec4(nW,0.)).xyz); diffuseColor.rgb *= 1.+hl*.16;`)
      .replace("#include <lights_fragment_begin>", lfb())
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
        vec3 alb = diffuseColor.rgb; reflectedLight.directDiffuse *= mix(.72,1.,ao); reflectedLight.indirectDiffuse *= ao*mix(.05,1.,sk*sqrt(sk)); reflectedLight.indirectDiffuse += alb*uMin*ao; vec3 bl = vL.yzw; bl = bl*bl*(.45+.55*bl);
        ${cut ? `reflectedLight.directDiffuse += alb*vec3(1.15,1.1,.55)*directionalLights[0].color*azvSh*(.06+.32*pow(max(dot(-geometryViewDir, directionalLights[0].direction),0.),3.));` : ""}
        totalEmissiveRadiance += alb*bl*uBl*ao + alb*nr.a*(wv == 3 ? 2.6 : 1.45) + alb*beams(vW, nW);
        { float gl = nr.b; if(gl > .04){ vec3 vd = normalize(vW-cameraPosition), rf = reflect(vd, nW); float fr = pow(1.-max(dot(-vd,nW),0.),3.); totalEmissiveRadiance += (skyC(rf)*(.06+.5*fr)*sk + directionalLights[0].color*azvSh*pow(max(dot(rf,uSunD),0.),60.)*.9 + bl*.25*uBl)*gl*${glass ? "1." : "mix(vec3(1.), alb*1.6, .55)"}; ${glass ? "diffuseColor.a = min(1., diffuseColor.a+fr*.35);" : ""} } }`)
      .replace("#include <opaque_fragment>", `outgoingLight = hazy(outgoingLight, vW, vL.x); ${glass ? "" : "diffuseColor.a = uAl;"}\n#include <opaque_fragment>`);
    s.uniforms.uAl = m.userData.al || (m.userData.al = { value: 1 }); s.uniforms.uTint = m.userData.tint || (m.userData.tint = { value: new THREE.Color(1, 1, 1) });
  }; return m;
}
let MT = null;
export function mats() {
  if (MT) return MT; const t = buildTiles(); t.map.wrapS = t.map.wrapT = t.nrm.wrapS = t.nrm.wrapT = THREE.RepeatWrapping; U.uMap.value = t.map; U.uNrm.value = t.nrm; U.uNse.value = noiseTex(128, 4); U.uWav.value = noiseTex(128, 7, true); const L = (o) => new THREE.MeshLambertMaterial(o);
  const solid = patch(L({ shadowSide: THREE.FrontSide }), "solid"), cut = patch(L({ side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }), "cut"), glass = patch(L({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), "glass");
  const ghost = patch(L({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), "solid"); ghost.userData.al = { value: 0.55 }; ghost.userData.tint = { value: new THREE.Color(0.8, 1.15, 1.4) };
  /* listje in trava v obeh prehodih svetita navzgor, zato brez obračanja normale na hrbtni strani */
  const cb = cut.onBeforeCompile; cut.onBeforeCompile = (s) => { cb(s); s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace("gl_FrontFacing ? 1.0 : - 1.0", "1.0")); };
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); depth.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uMap: U.uMap, wt: wind }); s.vertexShader = "attribute vec4 aT; varying vec3 vU; uniform float wt;\n" + s.vertexShader.replace("#include <beginnormal_vertex>", "").replace("#include <begin_vertex>", `vec3 transformed = position; ${WAVE(true)} vU = vec3(aT.xy/128., aT.z);`); s.fragmentShader = "precision highp sampler2DArray; varying vec3 vU; uniform sampler2DArray uMap;\n" + s.fragmentShader.replace("#include <map_fragment>", "if(texture(uMap, vec3(clamp(vU.xy,.003,.997), floor(vU.z+.5))).a < .45) discard;"); }; depth.customProgramCacheKey = () => "kocke-senca";

  /* daljni teren: barve oglišč; kjer so naloženi pravi kosi, se ne nariše */
  const far = L({ vertexColors: true }); far.fog = false; far.customProgramCacheKey = () => "kocke-dalj"; far.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = "varying vec3 vW; varying vec2 vC; uniform sampler2D uMask; uniform vec3 uVis;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vW = (modelMatrix*vec4(position,1.)).xyz; vC = vW.xz-normal.xz*.5; { vec2 q = clamp(floor((vW.xz+512.)/16.), 0., 63.); if(texelFetch(uMask, ivec2(q), 0).r > .5 && distance(q*16.-504., uVis.xy) < uVis.z) transformed.y -= 1.6; }");
    s.fragmentShader = "varying vec3 vW; varying vec2 vC; uniform sampler2D uMask; uniform vec3 uMin, uVis;\n" + SKY + SHADE + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n { vec2 q = floor((vC+512.)/16.); if(texelFetch(uMask, ivec2(clamp(q,0.,63.)), 0).g > .5 && distance(q*16.-504., uVis.xy) < uVis.z-24.) discard; } float n1 = texture2D(uNse, vW.xz*.023+vW.y*.013).r, n2 = texture2D(uNse, vW.zx*.0047+.3).r; vec3 ab = diffuseColor.rgb; float gr = smoothstep(.015,.09, ab.g-max(ab.r,ab.b)); ab *= mix(.86,1.1,n1); ab = mix(ab, ab*mix(vec3(1.38,1.08,.62), vec3(.72,.98,.95), smoothstep(.25,.75,n2)), gr*.62); diffuseColor.rgb = ab; float azvK = cloudSh(vW.xz);").replace("#include <lights_fragment_begin>", lfb()).replace("#include <opaque_fragment>", "outgoingLight += diffuseColor.rgb*uMin; outgoingLight = hazy(outgoingLight, vW, 1.);\n#include <opaque_fragment>"); };

  /* voda: odsev neba, globina, pena v pikah in lesket sonca */
  const wsh = (dalj) => new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { ...U }, vertexShader: `attribute vec4 aL; varying vec3 vW, vN; varying vec4 vL; uniform float wt; void main(){ vL = aL; vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.); if(vN.y > .5) w.y += (sin(w.x*.35+wt*1.1)+cos(w.z*.31+wt*.9))*.022; vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `#include <common>
varying vec3 vW, vN; varying vec4 vL; uniform vec3 uVis; uniform sampler2D uWav, uMask, uNse; uniform float uBl;\n${SKY}${HEAD}
    void main(){ ${dalj ? "{ vec2 q = floor((vW.xz+512.)/16.); if(q.x >= 0. && q.y >= 0. && q.x < 64. && q.y < 64. && texelFetch(uMask, ivec2(q), 0).r > .5 && distance(q*16.-504., uVis.xy) < uVis.z) discard; }" : ""}
      vec3 vd = vW-cameraPosition; float l = length(vd); vd /= max(l,.001); float dp = vL.y*12., fall = vL.w, sky = vL.x; vec3 n; vec2 p = vW.xz;
      if(vN.y > .5){ vec2 a = texture2D(uWav, p*.071+vec2(wt*.017,wt*.011)).xy*2.-1., b = texture2D(uWav, p.yx*.19-vec2(wt*.024,-wt*.019)).xy*2.-1., c = texture2D(uWav, p*.013+vec2(wt*.004)).xy*2.-1.; vec2 s = (a*.55+b*.35)/(1.+l*.012)+c*.35; n = normalize(vec3(s.x*.34, 1., s.y*.34)); } else n = normalize(vN+vec3(0.,.15,0.));
      if(!gl_FrontFacing) n = -n; float nv = max(dot(-vd,n),0.), fr = .03+.97*pow(1.-nv,5.); vec3 r = reflect(vd,n); r.y = abs(r.y); vec3 rf = skyC(normalize(r)); rf = mix(vec3(.03,.05,.08), rf, smoothstep(.1,.6,sky)); float sp = pow(max(dot(normalize(r),uSunD),0.),420.)*7.+pow(max(dot(normalize(r),uSunD),0.),60.)*.25;
      float k = 1.-exp(-dp*.42); vec3 body = mix(vec3(.16,.60,.58), vec3(.018,.17,.33), k)*uLit*mix(.12,1.,sky); body += vL.z*0.; vec3 c = mix(body, rf, fr*.85)+uSunC*uGlow*sp*sky; float al = mix(.40,.93,k);
      /* pena: mreža osminke bloka, da je v slogu kock */
      vec2 q = (floor(vW.xz*8.)+.5)/8.; float ns = texture2D(uNse, q*.13+vec2(wt*.012,-wt*.008)).r; if(vN.y > .5 && fall < .5){ float sh = 1.-clamp(dp/1.7,0.,1.), wv = sin(dp*4.6-wt*1.5+ns*7.)*.5+.5; float f = max(step(.62, sh*(.45+.55*wv)+ns*.28)*step(.02,sh), step(.80, vL.z*(.62+.38*sin(wt*1.3+ns*9.)))); c = mix(c, vec3(.93,.98,1.)*uLit*mix(.2,1.,sky), f*.72); al = max(al, f*.8); }
      if(fall > .5){ vec2 u = vec2(abs(vN.x) > .5 ? vW.z : vW.x, vW.y); if(vN.y > .5) u = vW.xz; u = (floor(u*vec2(8.,4.))+.5)/vec2(8.,4.); float st = texture2D(uNse, vec2(u.x*.42, u.y*.05+wt*.32)).r; c = mix(c, vec3(.88,.96,1.)*uLit*mix(.25,1.,sky), smoothstep(.45,.75,st)*.75); al = mix(.72,.95,st); }
      c += beams(vW, n)*.10; if(uUw > .5 && !gl_FrontFacing){ c = mix(vec3(.10,.45,.55)*uLit, rf*1.2, smoothstep(.45,.75,nv)); al = .8; } c = hazy(c, vW, sky); gl_FragColor = vec4(c, clamp(al,0.,1.));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      ${"#include <dithering_fragment>"} }` });
  const water = wsh(false), farW = wsh(true); water.depthWrite = false; farW.depthWrite = false;
  return (MT = { solid, cut, glass, ghost, depth, far, water, farW, tex: t });
}
