/* ===========================================================
   ANDREJEV DNEVNIK ŽIVALI — drobno orodje za svetove (savana, Antarktika):
   smeri, table z velikimi tiskanimi črkami, kresnice, metulji, ptice v daljavi,
   preverjanje točk za živali.
   =========================================================== */
import { THREE, TAU, LITE, V, T, M, tex, clamp, lerp, smooth, wind, TM } from "../sokol/core.js";

export const yawTo = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));
export const ahead = (yaw, d) => [-Math.sin(yaw) * d, -Math.cos(yaw) * d];

/* lesena tabla z napisom: VELIKE TISKANE črke, dobro berljive od daleč */
export function sign(W, x, z, yaw, text, o = {}) {
  const y = W.floor(x, 99, z, 0.1), w = o.w || 2.6, h = o.h || 0.78, c = Math.cos(yaw), s = Math.sin(yaw), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c], hy = o.y || 1.5;
  for (const e of [-1, 1]) { const [px, pz] = at(e * w * 0.36, -0.1); W.b.cyl(M.wood, px, y + hy * 0.5, pz, 0.06, 0.075, hy + 1.1, o.post || "#8a6a48", 9, 0, 0, e * 0.02); W.solid(px - 0.1, y, pz - 0.1, px + 0.1, y + hy + 0.5, pz + 0.1, { see: true }); }
  W.b.box(M.wood, x, y + hy, z, w, h, 0.09, o.board || "#b98d5c", yaw); if (o.snow) W.b.box(M.matte, x, y + hy + h / 2 + 0.045, z, w * 0.99, 0.11, 0.2, "#f4f9ff", yaw);
  const t = tex(512, (g, S) => { g.clearRect(0, 0, S, S); g.save(); g.scale(1, w / h); g.textAlign = "center"; g.textBaseline = "middle"; const H = S * h / w; let f = H * 0.66; g.font = `900 ${f}px "Arial Rounded MT Bold", "Trebuchet MS", Arial, sans-serif`; const L = g.measureText(text).width; if (L > S * 0.86) { f *= S * 0.86 / L; g.font = `900 ${f}px "Arial Rounded MT Bold", "Trebuchet MS", Arial, sans-serif`; } g.lineJoin = "round"; g.lineWidth = f * 0.16; g.strokeStyle = o.edge || "#4a2c14"; g.strokeText(text, S / 2, H * 0.53); g.fillStyle = o.ink || "#fff8e2"; g.fillText(text, S / 2, H * 0.53); g.restore(); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.98, h * 0.98), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 })); const [fx, fz] = at(0, 0.052); m.position.set(fx, y + hy, fz); m.rotation.y = yaw; m.receiveShadow = true; W.root.add(m); return m;
}

const PM = (vs, fs, u, o) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { wt: wind, k: { value: 1 }, ...u }, vertexShader: vs, fragmentShader: fs + "\n", ...o });
/* kresnice: [x, y, z] so sidrišča; k = moč (noč) */
export function fireflies(W, pts, col = "#d8ff7a") {
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts.flat(), 3));
  const m = new THREE.Points(g, PM(`uniform float wt; varying float vA; void main(){ vec3 p = position; float r = fract(p.x*7.31+p.z*3.17)*40.; p += vec3(sin(wt*.5+r)*1.1+sin(wt*1.3+r*2.)*.3, sin(wt*.7+r*1.7)*.45, cos(wt*.43+r*1.3)*1.1); vA = pow(.5+.5*sin(wt*(1.1+fract(r)*.9)+r*3.), 3.); vec4 q = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*q; gl_PointSize = clamp(260./max(.5,-q.z), 3., 46.); }`,
    "varying float vA; uniform float k; uniform vec3 c; void main(){ float r = length(gl_PointCoord*2.-1.); float a = smoothstep(1.,0.,r); gl_FragColor = vec4((c*a*a*1.1+vec3(1.,1.,.8)*smoothstep(.28,.0,r)*2.)*vA*k, 1.); }", { c: { value: new THREE.Color(col) } }, { blending: THREE.AdditiveBlending })); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; W.root.add(m); return { set(k) { m.visible = k > 0.02; m.material.uniforms.k.value = k; } };
}
/* metulji: letajo okoli sidrišč, krila mahajo v senčilniku */
export function butterflies(W, pts, cols) {
  const n = pts.length, g = new THREE.InstancedBufferGeometry(), wing = []; const outline = [[0, -0.5], [0.55, -0.95], [1, -0.75], [0.92, -0.1], [0.5, 0.05], [0.72, 0.5], [0.42, 0.85], [0.06, 0.42]]; for (const e of [-1, 1]) for (let i = 1; i < outline.length - 1; i++) for (const p of [outline[0], outline[i], outline[i + 1]]) wing.push(p[0] * e, 0, p[1]);
  g.setAttribute("position", new THREE.Float32BufferAttribute(wing, 3)); const a = new Float32Array(n * 4), c = new Float32Array(n * 3), q = new THREE.Color(); pts.forEach((p, i) => { a.set([p[0], p[1], p[2], i * 1.7], i * 4); q.set(cols[i % cols.length]); c.set([q.r, q.g, q.b], i * 3); }); g.setAttribute("a", new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute("ic", new THREE.InstancedBufferAttribute(c, 3)); g.instanceCount = n;
  const m = new THREE.Mesh(g, PM(`attribute vec4 a; attribute vec3 ic; uniform float wt; varying vec3 vC; varying vec2 vP; vec3 at(float t){ return a.xyz+vec3(sin(t*.31+a.w)*2.6+sin(t*.9+a.w*2.)*.6, .55+sin(t*.8+a.w)*.35+sin(t*3.1+a.w)*.08, cos(t*.27+a.w*1.4)*2.6+cos(t*.77+a.w)*.6); }
    void main(){ vec3 p = at(wt), v = at(wt+.12)-p; float an = atan(v.x, v.z), fl = sin(wt*17.+a.w*3.)*.95+.35, c = cos(an), s = sin(an); vec3 q = position*.075; q = vec3(q.x*cos(fl), abs(q.x)*sin(fl), -q.z); q = vec3(q.x*c+q.z*s, q.y, -q.x*s+q.z*c); vC = ic; vP = position.xz; gl_Position = projectionMatrix*modelViewMatrix*vec4(p+q,1.); }`,
    "varying vec3 vC; varying vec2 vP; uniform float k; uniform vec3 lt; void main(){ float r = abs(vP.x); vec3 c = mix(vC, vC*.18, smoothstep(.72,.9,length(vP*vec2(1.,.9)))); c = mix(c, vec3(1.), smoothstep(.09,.05,distance(vec2(r,vP.y),vec2(.78,-.55)))); c = mix(vec3(.05), c, smoothstep(.02,.07,r)); gl_FragColor = vec4(c*lt, k);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}", { lt: { value: new THREE.Color("#fff") } }, { side: THREE.DoubleSide, depthWrite: true })); m.frustumCulled = false; W.root.add(m); return { set(k, l = 1) { m.visible = k > 0.02; m.material.uniforms.k.value = k; m.material.uniforms.lt.value.setScalar(l); } };
}
/* jata ptic visoko na nebu: preproste silhuete, ki krožijo in mahajo */
export function flock(W, n, x, y, z, R, col = "#2b2a30", size = 0.7) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.5, 0, 0, 0.35, 0.9, 0, 0.05, 0, 0, -0.5, 0, 0, 0.35, -0.9, 0, 0.05, 0.9, 0, 0.05, 0.4, 0, -0.18, 1.9, 0, 0.32, -0.9, 0, 0.05, -0.4, 0, -0.18, -1.9, 0, 0.32, 0, 0, 0.2, 0.18, 0, 0.75, -0.18, 0, 0.75], 3));
  g.setAttribute("a", new THREE.InstancedBufferAttribute(new Float32Array(n * 3).map((_, i) => [((i / 3 | 0) % 2 ? 1 : -1) * Math.ceil((i / 3 | 0) / 2) * 1.9, Math.ceil((i / 3 | 0) / 2) * 1.7, (i * 2.7) % TAU][i % 3]), 3)); g.instanceCount = n;
  const m = new THREE.Mesh(g, PM(`attribute vec3 a; uniform float wt, R, s; uniform vec3 ce; void main(){ float t = wt*.045, r = R+a.x*s*1.4, an = t*6.283/1.-a.y*s*1.4/R; vec3 p = position*s; float w = abs(position.x); p.y += (sin(wt*5.+a.z)*.35+.12)*w*w*s*.55; vec3 c = ce+vec3(cos(an)*r, sin(t*3.)*4.+sin(wt*.7+a.z)*.5, sin(an)*r); float h = -an, k = cos(h), q = sin(h); p = vec3(p.x*k-p.z*q*-1., p.y, p.z*k-p.x*q); gl_Position = projectionMatrix*modelViewMatrix*vec4(c+p,1.); }`,
    "uniform float k; uniform vec3 c; void main(){ gl_FragColor = vec4(c, k);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}", { R: { value: R }, s: { value: size }, ce: { value: V(x, y, z) }, c: { value: new THREE.Color(col) } }, { side: THREE.DoubleSide })); m.frustumCulled = false; W.root.add(m); return { set(k) { m.visible = k > 0.02; m.material.uniforms.k.value = k; } };
}

/* preveri domove (samo pri razvoju): naklon, ovire, voda, prosta pot med točkami. rad = polmer telesa po vrstah */
export function check(R, rad = {}, water = ["drink", "swim", "watch", "jump"]) {
  const W = R.W, bad = [], n = (v) => Math.round(v * 10) / 10; for (const sp in R.homes) R.homes[sp].forEach((h, i) => {
    const r = rad[sp] || 0.4, A = Object.entries(h.acts), id = sp + i; for (const [a, p] of A) {
      if ([p.x, p.y, p.z, p.yaw].some((v) => !Number.isFinite(v))) { bad.push(`${id}.${a} ni število`); continue; } if (h.air || h.sea) continue; const f = W.floor(p.x, p.y + 0.4, p.z, 0.3); if (Math.abs(f - p.y) > 0.15 && !p.perch) bad.push(`${id}.${a} tla ${n(f)} ≠ ${n(p.y)}`); if (!p.perch && W.hits(p.x, p.y, p.z, r, 1)) bad.push(`${id}.${a} v oviri (${n(p.x)}, ${n(p.z)})`);
      if (W.waterY !== undefined && p.y < W.waterY) bad.push(`${id}.${a} v vodi`); const d = Math.hypot(p.x, p.z); if (d > R.limit) bad.push(`${id}.${a} zunaj meje ${n(d)}`); const s = Math.max(...[0, 1, 2, 3].map((k) => Math.abs(W.floor(p.x + Math.cos(k * TAU / 4) * r, p.y + 0.5, p.z + Math.sin(k * TAU / 4) * r, 0.1) - p.y))) / r; if (s > 0.5 && !p.perch) bad.push(`${id}.${a} strmo ${n(s)}`);
    }
    if (h.air || h.sea) return; for (let j = 0; j < A.length; j++) for (let k = j + 1; k < A.length; k++) { const p = A[j][1], q = A[k][1]; if (p.perch || q.perch) continue; const L = Math.hypot(q.x - p.x, q.z - p.z); let y = p.y; for (let t = 0; t <= L; t += 0.4) { const x = lerp(p.x, q.x, t / L), z = lerp(p.z, q.z, t / L), f = W.floor(x, y, z, 0.3), b = W.hits(x, f, z, r, 1); if (b || f - y > 0.5 || y - f > 0.7 || (W.waterY !== undefined && f < W.waterY - 0.25)) { bad.push(`${id} pot ${A[j][0]}–${A[k][0]} ustavljena pri (${n(x)}, ${n(z)}) ${b ? "ovira" : f < W.waterY ? "voda" : "stopnja"}`); break; } y = f; } }
  });
  return bad;
}
