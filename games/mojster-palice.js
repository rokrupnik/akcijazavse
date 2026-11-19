/* ===========================================================
   MOJSTER PALICE  (ideja: Simon)
   3D akcijska igra "kot moderne igrice" (pogled izza junaka, kot
   v Witcherju ali Hogwarts Legacy — kolikor gre v brskalniku brez
   datotek): ti si kitajski mojster kung fuja z dolgo PALICO. V
   areni te v VALOVIH napadajo zombiji, skakajoči zombiji, hitri
   zombiji, nindže in debeluhi.
   - Preslednica = udarec (3 zaporedni udarci = kombinacija, tretji
     je najmočnejši in naredi udarni val)
   - M = VRTINEC (porabi či ☯, ki se polni z zadetki)
   - s palico lahko odbiješ nindžine zvezdice
   - po vsakem valu izbereš eno od treh IZBOLJŠAV
   - 3 stopnje (bambusov gozd, tempelj, Kitajski zid), na koncu
     ZOMBIJSKI CESAR
   - kovanci, kombo števec, številke škode, tresenje zaslona, radar

   Osnovni pogon (zanka, vnos, premik) je ./lib/iso-engine.js; tu ga
   razširimo s perspektivno kamero izza junaka (ChaseEngine) in dodamo
   vso vsebino: nebo, megla, svetloba, svet, liki, boj.
   =========================================================== */
import { IsoEngine, THREE } from "./lib/iso-engine.js";

const canvas = document.getElementById("game");
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const ease = (k) => 1 - (1 - k) * (1 - k);
/* lažji način za telefone in tablice: manjša ločljivost, manj rastlinja, manj luči */
const LITE = (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) || Math.min(screen.width, screen.height) < 600;

/* ===========================================================
   ARENA (odprt prostor z nekaj ovirami)
   =========================================================== */
const AX = 17, AZ = 14;          // polovični velikosti arene
let obstacles = [];              // {x, z, h} — kvadratne ovire (polovična stranica h)
function solid(x, z) {
  if (Math.abs(x) > AX || Math.abs(z) > AZ) return true;
  for (const o of obstacles) if (Math.abs(x - o.x) < o.h && Math.abs(z - o.z) < o.h) return true;
  return false;
}
function moveEnt(pos, dx, dz, r) {
  const nx = pos.x + dx; if (!solid(nx + Math.sign(dx) * r, pos.z)) pos.x = nx;
  const nz = pos.z + dz; if (!solid(pos.x, nz + Math.sign(dz) * r)) pos.z = nz;
}

const STAGES = [
  { name: { sl: "Bambusov gozd", en: "Bamboo Forest" }, icon: "🎋", top: "#8fb7ad", hor: "#d6e6d0", fog: [9, 62],
    hemiSky: "#e4f5e0", hemiGnd: "#33502a", hemi: 1.5, sunCol: "#fff0cc", sun: 2.6, sunPos: [22, 30, 14], disc: "#fff6dc", mount: "#5f7d6a", baseY: 0 },
  { name: { sl: "Tempelj", en: "The Temple" }, icon: "🏯", top: "#3d4f95", hor: "#ffb47a", fog: [28, 230],
    hemiSky: "#ffd2a8", hemiGnd: "#4a3a36", hemi: 1.2, sunCol: "#ffa862", sun: 3.2, sunPos: [-30, 17, -16], disc: "#ffe1a8", mount: "#6a4f6a", baseY: 0 },
  { name: { sl: "Kitajski zid", en: "The Great Wall" }, icon: "🌙", top: "#050817", hor: "#222c58", fog: [24, 260],
    hemiSky: "#6878b8", hemiGnd: "#15151f", hemi: 1.1, sunCol: "#a9bcff", sun: 2.0, sunPos: [18, 30, -24], disc: "#eef2ff", mount: "#141a33", baseY: -16 },
];

/* ---------- pogon: kamera izza junaka ---------- */
let camYaw = 0, shake = 0;
const CAM_D = 7.4, CAM_H = 4.0;
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3();

class ChaseEngine extends IsoEngine {
  _resize() {
    if (!this.camera.isPerspectiveCamera) this.camera = new THREE.PerspectiveCamera(54, 1, 0.1, 600);
    const w = this.canvas.clientWidth || this.canvas.width, h = this.canvas.clientHeight || this.canvas.height;
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, LITE ? 1.25 : 1.5));
    this.renderer.setSize(w, h, false);
  }
  _followCamera() { this._chase(false); }
  _snapCamera() { this._chase(true); }
  _chase(snap) {
    if (!this.player) return;
    const p = this.player.position, s = Math.sin(camYaw), c = Math.cos(camYaw);
    // tipke/joystick so poravnane s kamero: "gor" = stran, kamor gleda kamera
    this.fwd.set(-s, 0, -c); this.right.set(c, 0, -s);
    _v1.set(clamp(p.x + s * CAM_D, -AX + 0.5, AX - 0.5), CAM_H, clamp(p.z + c * CAM_D, -AZ + 0.5, AZ - 0.5));
    _v2.set(p.x - s * 2.2, 1.35, p.z - c * 2.2);
    if (snap) { camPos.copy(_v1); camLook.copy(_v2); } else { camPos.lerp(_v1, 0.1); camLook.lerp(_v2, 0.16); }
    this.camera.position.copy(camPos);
    if (shake > 0) { const a = shake * 0.6; this.camera.position.x += rnd(-a, a); this.camera.position.y += rnd(-a, a) * 0.6; this.camera.position.z += rnd(-a, a); }
    this.camera.lookAt(camLook);
    fill.position.copy(camPos); fill.target.position.copy(camLook);
  }
}

const engine = new ChaseEngine(canvas, { bg: STAGES[0].hor, solid, speed: 6.6, radius: 0.45 });
engine.renderer.toneMapping = THREE.ACESFilmicToneMapping;
engine.renderer.toneMappingExposure = 1.2;
const fill = new THREE.DirectionalLight(0xffffff, 0.7); engine.scene.add(fill); engine.scene.add(fill.target);   // mehka svetloba od kamere (da so obrazi vidni)
engine.sun.shadow.mapSize.set(LITE ? 1024 : 2048, LITE ? 1024 : 2048);
engine.sun.shadow.bias = -0.0004; engine.sun.shadow.normalBias = 0.04;
engine.sun.shadow.camera.far = 120;
engine.sun.target.position.set(0, 0, 0);
const hemiLight = engine.scene.children.find((c) => c.isHemisphereLight);

/* pogled naokrog: povleci z miško ali prstom po platnu */
let drag = null;
canvas.addEventListener("pointerdown", (e) => { drag = { id: e.pointerId, x: e.clientX }; });
window.addEventListener("pointermove", (e) => { if (drag && e.pointerId === drag.id) { camYaw -= (e.clientX - drag.x) * 0.006; drag.x = e.clientX; } });
["pointerup", "pointercancel"].forEach((ev) => window.addEventListener(ev, (e) => { if (drag && e.pointerId === drag.id) drag = null; }));

/* ---------- pomočniki za modele ---------- */
function mat(color, o = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.85, metalness: o.metal ?? 0, flatShading: !!o.flat });
  if (o.em) { m.emissive.set(o.em); m.emissiveIntensity = o.emI ?? 1; m.userData.em = m.emissive.getHex(); }
  if (o.map) m.map = o.map;
  return m;
}
function mesh(geo, color, o = {}) {
  const m = new THREE.Mesh(geo, color && color.isMaterial ? color : mat(color, o));
  m.castShadow = o.cast !== false; m.receiveShadow = o.receive !== false; return m;
}
const bx = (w, h, d, color, o) => mesh(new THREE.BoxGeometry(w, h, d), color, o);
const cap = (r, len, color, o) => mesh(new THREE.CapsuleGeometry(r, len, 4, 12), color, o);
const sph = (r, color, o) => mesh(new THREE.SphereGeometry(r, 18, 14), color, o);
const cyl = (rt, rb, h, color, seg = 14, o) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), color, o);
function glow(geo, color) { return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, toneMapped: false })); }
function at(m, x, y, z) { m.position.set(x, y, z); return m; }
function kill3d(obj) {
  engine.remove(obj);
  obj.traverse((o) => { if (o.geometry && !o.isSprite) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); });
}

/* ---------- teksture (narisane sproti na platno) ---------- */
function canvasTex(size, paint) {
  const c = document.createElement("canvas"); c.width = c.height = size; paint(c.getContext("2d"), size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function speckle(x, s, base, cols, n, rmax) {
  x.fillStyle = base; x.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) { x.globalAlpha = rnd(0.08, 0.3); x.fillStyle = pick(cols); x.beginPath(); x.arc(rnd(0, s), rnd(0, s), rnd(1, rmax), 0, TAU); x.fill(); }
  x.globalAlpha = 1;
}
function slabs(x, s, n, line) {
  const q = s / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.globalAlpha = rnd(0, 0.12); x.fillStyle = Math.random() < 0.5 ? "#000" : "#fff"; x.fillRect(i * q, j * q, q, q); }
  x.globalAlpha = 1; x.strokeStyle = line; x.lineWidth = 4;
  for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * q, 0); x.lineTo(i * q, s); x.stroke(); x.beginPath(); x.moveTo(0, i * q); x.lineTo(s, i * q); x.stroke(); }
}
const dotTex = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d");
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.userData.keep = true; return t;
})();

/* ===========================================================
   SVET: nebo, gore, megla, svetloba + okolje za vsako stopnjo
   =========================================================== */
const world = new THREE.Group(); engine.add(world);
let flames = [], flick = [], ambient = null;

function disposeTree(root) {
  root.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const m = o.material; if (!m) return;
    if (m.map && !m.map.userData.keep) m.map.dispose();
    if (m.dispose) m.dispose();
  });
}
function wadd(m, x, y, z) { m.position.set(x, y, z); world.add(m); return m; }
function inst(geo, material, items, cast = true) {
  if (!items.length) return null;
  const im = new THREE.InstancedMesh(geo, material, items.length);
  const d = new THREE.Object3D(), col = new THREE.Color();
  items.forEach((it, i) => {
    d.position.set(it.x, it.y, it.z); d.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
    d.scale.set(it.sx, it.sy, it.sz); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
    if (it.c) im.setColorAt(i, col.set(it.c));
  });
  im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false;
  world.add(im); return im;
}
function floor(w, d, tex, y, tile) {
  tex.repeat.set(w / tile, d / tile);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; world.add(m); return m;
}
function makeSky(top, hor) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, hor: { value: new THREE.Color(hor) } },
    vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform vec3 top; uniform vec3 hor; varying vec3 vP; void main(){ float h = clamp(normalize(vP).y * 1.5, 0.0, 1.0); gl_FragColor = vec4(mix(hor, top, pow(h, 0.55)), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}",
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 14), m); s.frustumCulled = false; return s;
}
function points(pos, color, size, additive, opacity = 1) {
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color, size, map: dotTex, transparent: true, opacity, depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false, fog: !additive }));
  p.frustumCulled = false; world.add(p); return p;
}

function buildWorld(si) {
  disposeTree(world); world.clear();
  obstacles = []; flames = []; flick = []; ambient = null;
  const S = STAGES[si];
  engine.scene.background = new THREE.Color(S.hor);
  engine.scene.fog = new THREE.Fog(S.hor, S.fog[0], S.fog[1]);
  hemiLight.color.set(S.hemiSky); hemiLight.groundColor.set(S.hemiGnd); hemiLight.intensity = S.hemi;
  engine.sun.color.set(S.sunCol); engine.sun.intensity = S.sun; engine.sun.position.set(S.sunPos[0], S.sunPos[1], S.sunPos[2]).multiplyScalar(1.4);
  world.add(makeSky(S.top, S.hor));
  // sonce / luna z žarom
  const dir = new THREE.Vector3(S.sunPos[0], S.sunPos[1], S.sunPos[2]).normalize();
  const disc = glow(new THREE.SphereGeometry(si === 2 ? 9 : 13, 20, 14), S.disc); disc.material.fog = false; disc.position.copy(dir).multiplyScalar(330); world.add(disc);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: S.disc, transparent: true, opacity: si === 2 ? 0.35 : 0.6, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending }));
  halo.scale.setScalar(si === 2 ? 90 : 170); halo.position.copy(dir).multiplyScalar(320); world.add(halo);
  // oddaljene gore (v megli kot na tuš-sliki)
  const mts = [];
  for (let i = 0; i < 34; i++) {
    const a = i / 34 * TAU + rnd(-0.1, 0.1), d = rnd(150, 260), h = rnd(22, 60), r = rnd(45, 85);
    mts.push({ x: Math.cos(a) * d, y: S.baseY + h / 2 - 3, z: Math.sin(a) * d, sx: r, sy: h, sz: r * rnd(0.6, 1.1), ry: rnd(0, TAU) });
  }
  inst(new THREE.ConeGeometry(1, 1, 7), mat(S.mount, { flat: true, rough: 1 }), mts, false);
  [buildBamboo, buildTemple, buildGreatWall][si]();
}

/* točka na obodu pravokotnika, razširjenega za "off" (za ograje, bambus …) */
function rimPoint(t, off) {
  const W = AX + off, D = AZ + off, per = 4 * (W + D); t = ((t % 1) + 1) % 1 * per;
  if (t < 2 * W) return { x: -W + t, z: -D };
  if (t < 2 * W + 2 * D) return { x: W, z: -D + (t - 2 * W) };
  if (t < 4 * W + 2 * D) return { x: W - (t - 2 * W - 2 * D), z: D };
  return { x: -W, z: D - (t - 4 * W - 2 * D) };
}
function rock(x, z, r) {
  const geo = new THREE.IcosahedronGeometry(r, 1), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 1 + Math.sin(p.getX(i) * 5.1 + p.getY(i) * 3.3 + p.getZ(i) * 4.7) * 0.13; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.8, p.getZ(i) * k); }
  geo.computeVertexNormals();
  return wadd(mesh(geo, "#7f8479", { flat: true, rough: 1 }), x, r * 0.35, z);
}

/* 1. stopnja: meglen bambusov gozd */
function buildBamboo() {
  floor(420, 420, canvasTex(256, (x, s) => speckle(x, s, "#4f7a36", ["#6a9a45", "#3c6229", "#7aa850", "#466f30"], 1900, 5)), -0.03, 6);
  floor(AX * 2 + 2, AZ * 2 + 2, canvasTex(256, (x, s) => speckle(x, s, "#857652", ["#998a62", "#6f6140", "#6f7a45", "#a39468", "#5d5236"], 1700, 6)), 0, 7);
  const stalks = [], leaves = [];
  function ring(off, n, hMin, hMax) {
    if (LITE) n = Math.round(n * 0.55);
    for (let i = 0; i < n; i++) {
      const q = rimPoint((i + rnd(0, 1)) / n, off), x = q.x + rnd(-0.4, 0.4), z = q.z + rnd(-0.4, 0.4);
      const h = rnd(hMin, hMax), r = rnd(0.09, 0.16);
      stalks.push({ x, y: h / 2, z, sx: r, sy: h, sz: r, rz: rnd(-0.06, 0.06), rx: rnd(-0.06, 0.06), c: pick(["#7aa343", "#8db552", "#6b9440", "#9bbf5e"]) });
      for (let k = 0; k < (LITE ? 2 : 3); k++) leaves.push({ x: x + rnd(-0.8, 0.8), y: h * rnd(0.5, 1.02), z: z + rnd(-0.8, 0.8), sx: rnd(0.5, 1.0), sy: rnd(0.12, 0.26), sz: rnd(0.5, 1.0), ry: rnd(0, TAU), rz: rnd(-0.5, 0.5), c: pick(["#3f7f2c", "#4f9436", "#356d27", "#5aa040"]) });
    }
  }
  ring(1.1, 150, 6, 10); ring(2.6, 150, 8, 13); ring(4.6, 130, 9, 15); ring(7.5, 100, 10, 17); ring(11, 80, 11, 18);
  const rings = canvasTex(64, (x, s) => { x.fillStyle = "#fff"; x.fillRect(0, 0, s, s); x.fillStyle = "#5d6b35"; x.fillRect(0, 0, s, 5); x.fillStyle = "#dfe6c0"; x.fillRect(0, 5, s, 3); });
  rings.repeat.set(1, 9);
  inst(new THREE.CylinderGeometry(1, 1, 1, 8), mat("#ffffff", { rough: 0.55, map: rings }), stalks);
  inst(new THREE.SphereGeometry(1, 7, 5), mat("#ffffff", { rough: 0.9, flat: true }), leaves, !LITE);
  // trava
  const blades = [];
  for (let i = 0; i < (LITE ? 1100 : 2600); i++) {
    const x = rnd(-AX - 9, AX + 9), z = rnd(-AZ - 9, AZ + 9), inside = Math.abs(x) < AX - 0.5 && Math.abs(z) < AZ - 0.5;
    if (inside && Math.random() < 0.82) continue;
    blades.push({ x, y: 0.2, z, sx: rnd(0.04, 0.07), sy: rnd(0.3, 0.6), sz: rnd(0.04, 0.07), rz: rnd(-0.3, 0.3), rx: rnd(-0.3, 0.3), c: pick(["#6a9a45", "#7fb052", "#527f38", "#93bd60"]) });
  }
  inst(new THREE.ConeGeometry(1, 1, 3), mat("#ffffff", { rough: 1 }), blades, false);
  // skale (ovire)
  for (const [x, z] of [[-8, -6], [8, -6], [-8, 6], [8, 6]]) {
    rock(x, z, 1.45); rock(x + 1.2, z + 0.7, 0.7); rock(x - 0.9, z + 0.9, 0.45);
    obstacles.push({ x, z, h: 1.15 });
  }
  // kresničke
  const pos = []; for (let i = 0; i < 70; i++) pos.push(rnd(-AX - 4, AX + 4), rnd(0.5, 3.5), rnd(-AZ - 4, AZ + 4));
  ambient = { kind: "fly", pts: points(pos, "#f4ff9a", 0.22, true), seed: pos.map(() => rnd(0, 100)) };
}

/* 2. stopnja: tempeljsko dvorišče ob sončnem zahodu */
function roof4(w, d, h, color) {
  const m = mesh(new THREE.ConeGeometry(0.7071, 1, 4), color, { rough: 0.7, flat: true });
  m.rotation.y = Math.PI / 4; const g = new THREE.Group(); g.add(m); g.scale.set(w, h, d); return g;
}
function pagoda(x, z, tiers, w, th) {
  for (let t = 0; t < tiers; t++) {
    const k = 1 - t * 0.17, y = t * (th + 1.1);
    wadd(bx(w * k, th, w * k * 0.8, "#8f2a22"), x, y + th / 2, z);
    wadd(bx(w * k * 0.4, th * 0.6, 0.1, "#2a1712", { cast: false }), x, y + th * 0.4, z + w * k * 0.4 + 0.02);
    wadd(roof4(w * k + 3, w * k * 0.8 + 3, 1.5, "#27303c"), x, y + th + 0.75, z);
    wadd(bx(w * k + 0.3, 0.18, w * k * 0.8 + 0.3, "#d9a93a"), x, y + th + 0.02, z);
  }
  wadd(sph(0.45, "#d9a93a", { metal: 0.3, rough: 0.4, em: "#5a4210" }), x, tiers * (th + 1.1) + 0.75, z);
}
function lampPost(x, z, color, power) {
  wadd(cyl(0.07, 0.09, 2.7, "#2b2420", 8), x, 1.35, z);
  wadd(bx(0.6, 0.06, 0.06, "#2b2420"), x, 2.7, z);
  const l = glow(new THREE.SphereGeometry(0.26, 12, 10), color); l.scale.set(1, 1.25, 1); wadd(l, x, 2.3, z);
  wadd(cyl(0.16, 0.16, 0.06, "#d9a93a", 10, { cast: false }), x, 2.63, z);
  wadd(cyl(0.16, 0.16, 0.06, "#d9a93a", 10, { cast: false }), x, 1.97, z);
  if (LITE && x * z < 0) return;   // na telefonu svetita le dve svetilki
  const pl = new THREE.PointLight(color, power, 16, 1.8); wadd(pl, x, 2.3, z); flick.push({ light: pl, base: power, amp: 0.12, seed: rnd(0, 50) });
}
function buildTemple() {
  floor(420, 420, canvasTex(128, (x, s) => speckle(x, s, "#7d6f5c", ["#8a7b66", "#6a5d4c"], 500, 6)), -0.04, 8);
  floor(AX * 2 + 1.4, AZ * 2 + 1.4, canvasTex(256, (x, s) => { speckle(x, s, "#a2978a", ["#b3a89a", "#8b8175", "#978c7f", "#beb3a2", "#7f766b"], 1500, 6); slabs(x, s, 2, "#5f574d"); }), 0, 5);
  // obzidje s strešniki
  const plaster = canvasTex(128, (x, s) => speckle(x, s, "#8c2b22", ["#a2362b", "#75221b", "#96342a"], 500, 7)); plaster.repeat.set(6, 1);
  const wm = () => mat("#ffffff", { map: plaster, rough: 0.9 });
  for (const sz of [-1, 1]) {
    wadd(bx(AX * 2 + 2.4, 3.4, 0.8, wm()), 0, 1.7, sz * (AZ + 0.9));
    wadd(bx(AX * 2 + 2.4, 0.5, 0.95, "#6f675c"), 0, 0.25, sz * (AZ + 0.9));
    wadd(bx(AX * 2 + 3.2, 0.22, 1.9, "#27303c"), 0, 3.5, sz * (AZ + 0.9));
    wadd(cyl(0.16, 0.16, AX * 2 + 3.2, "#1d242e", 8).rotateZ(Math.PI / 2), 0, 3.7, sz * (AZ + 0.9));
  }
  for (const sx of [-1, 1]) {
    wadd(bx(0.8, 3.4, AZ * 2 + 2.4, wm()), sx * (AX + 0.9), 1.7, 0);
    wadd(bx(0.95, 0.5, AZ * 2 + 2.4, "#6f675c"), sx * (AX + 0.9), 0.25, 0);
    wadd(bx(1.9, 0.22, AZ * 2 + 3.2, "#27303c"), sx * (AX + 0.9), 3.5, 0);
    wadd(cyl(0.16, 0.16, AZ * 2 + 3.2, "#1d242e", 8).rotateX(Math.PI / 2), sx * (AX + 0.9), 3.7, 0);
  }
  // vrata v severni steni
  wadd(bx(4.4, 2.9, 0.12, "#3a1d14", { cast: false }), 0, 1.45, -AZ - 0.46);
  wadd(bx(0.08, 2.9, 0.14, "#d9a93a", { cast: false }), 0, 1.45, -AZ - 0.44);
  for (const sx of [-1, 1]) wadd(cyl(0.22, 0.22, 3.2, "#d9a93a", 12, { metal: 0.3, rough: 0.5 }), sx * 2.4, 1.6, -AZ - 0.35);
  wadd(bx(2.2, 0.6, 0.12, "#1f2f6b", { cast: false }), 0, 3.0, -AZ - 0.42);
  // glavna dvorana + pagodi za obzidjem
  pagoda(0, -AZ - 12, 3, 17, 4.2);
  pagoda(-AX - 9, 5, 5, 5, 2.6);
  pagoda(AX + 10, -6, 4, 6, 2.8);
  // češnje za obzidjem
  const blobs = [];
  for (const [x, z] of [[-AX - 3.5, -AZ - 3.5], [AX + 3.5, -AZ - 3], [-AX - 3, AZ + 3.5], [AX + 3.5, AZ + 3], [8, -AZ - 4], [-9, AZ + 4]]) {
    wadd(cyl(0.22, 0.34, 5, "#3d2a22", 8), x, 2.5, z);
    for (let k = 0; k < 7; k++) blobs.push({ x: x + rnd(-1.8, 1.8), y: rnd(4.6, 6.8), z: z + rnd(-1.8, 1.8), sx: rnd(1, 1.7), sy: rnd(0.8, 1.2), sz: rnd(1, 1.7), ry: rnd(0, TAU), c: pick(["#f5a9c0", "#f7bccd", "#ee96b2", "#fbd0dc"]) });
  }
  inst(new THREE.IcosahedronGeometry(1, 1), mat("#ffffff", { rough: 1, flat: true }), blobs);
  // stebri (ovire)
  for (const [x, z] of [[-9, -6], [9, -6], [-9, 6], [9, 6]]) {
    wadd(bx(1.1, 0.35, 1.1, "#7a7266"), x, 0.17, z);
    wadd(cyl(0.4, 0.44, 4.2, "#9c2c24", 16, { rough: 0.6 }), x, 2.45, z);
    wadd(cyl(0.46, 0.46, 0.18, "#d9a93a", 16, { metal: 0.3, rough: 0.5 }), x, 0.5, z);
    wadd(cyl(0.46, 0.46, 0.18, "#d9a93a", 16, { metal: 0.3, rough: 0.5 }), x, 4.4, z);
    wadd(bx(1.3, 0.3, 1.3, "#27303c"), x, 4.7, z);
    obstacles.push({ x, z, h: 0.6 });
  }
  // kadilnici (ovire)
  for (const x of [-13, 13]) {
    wadd(cyl(0.8, 0.5, 1.0, "#7d6535", 14, { metal: 0.4, rough: 0.5 }), x, 0.5, 0);
    wadd(cyl(0.85, 0.85, 0.1, "#927840", 14, { metal: 0.4, rough: 0.5 }), x, 1.02, 0);
    wadd(glow(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 14), "#ff9a3c"), x, 1.08, 0);
    obstacles.push({ x, z: 0, h: 0.8 });
  }
  for (const [x, z] of [[-AX + 1.3, -AZ + 1.3], [AX - 1.3, -AZ + 1.3], [-AX + 1.3, AZ - 1.3], [AX - 1.3, AZ - 1.3]]) lampPost(x, z, "#ff5a3a", 26);
  // češnjevi cvetovi v vetru
  const pos = []; for (let i = 0; i < 140; i++) pos.push(rnd(-AX - 3, AX + 3), rnd(0, 9), rnd(-AZ - 3, AZ + 3));
  ambient = { kind: "petal", pts: points(pos, "#ffc4d6", 0.16, false, 0.9), seed: pos.map(() => rnd(0, 100)) };
}

/* 3. stopnja: vrh Kitajskega zidu ponoči */
function buildGreatWall() {
  wadd(mesh(new THREE.PlaneGeometry(900, 900), "#0d1224", { rough: 1, cast: false }), 0, -16, 0).rotation.x = -Math.PI / 2;
  const stoneTex = () => canvasTex(256, (x, s) => { speckle(x, s, "#737a8a", ["#858c9c", "#5f6676", "#6a7181", "#8e95a4"], 1500, 6); slabs(x, s, 2, "#434a58"); });
  floor(AX * 2 + 2.6, AZ * 2 + 2.6, stoneTex(), 0, 5);
  const side = stoneTex(); side.repeat.set(10, 4);
  wadd(bx(AX * 2 + 2.6, 16, AZ * 2 + 2.6, mat("#b9c0d0", { map: side, rough: 1 })), 0, -8.02, 0);
  // zid se vije naprej v daljavo
  for (const sx of [-1, 1]) {
    const far = stoneTex(); far.repeat.set(30, 4);
    const w = wadd(bx(170, 16, AZ * 2 + 2.6, mat("#a9b0c0", { map: far, rough: 1 })), sx * (AX + 6.2 + 85), -9.5, sx * 14); w.rotation.y = -sx * 0.16; w.rotation.z = -sx * 0.05;
  }
  // prsobran z zobci (čez njega se vidi v dolino)
  const mer = [];
  for (const sz of [-1, 1]) {
    wadd(bx(AX * 2 + 2.6, 1.1, 0.7, "#6b7282"), 0, 0.55, sz * (AZ + 0.95));
    for (let x = -AX - 0.6; x <= AX + 0.7; x += 1.9) mer.push({ x, y: 1.45, z: sz * (AZ + 0.95), sx: 1.0, sy: 0.7, sz: 0.7 });
  }
  inst(new THREE.BoxGeometry(1, 1, 1), mat("#737a8a", { rough: 1 }), mer);
  // stražna stolpa na obeh koncih
  for (const sx of [-1, 1]) {
    const x = sx * (AX + 3.6);
    wadd(bx(6, 7.5, AZ * 2 + 2.6, "#636a7a"), x, 3.75, 0);
    wadd(bx(7.6, 0.4, AZ * 2 + 4.4, "#1c2233"), x, 7.7, 0);
    wadd(bx(4.4, 2.6, AZ * 2 - 6, "#5a6171"), x, 9.2, 0);
    wadd(roof4(8, AZ * 2 - 1, 2.2, "#1c2233"), x, 11.6, 0);
    for (const z of [-8, -4, 4, 8]) wadd(glow(new THREE.BoxGeometry(0.06, 1.2, 0.8), "#ffcf6a"), x - sx * 3.02, 4.6, z);
    wadd(bx(0.14, 3.2, 3.4, "#2a1c14", { cast: false }), x - sx * 3.0, 1.6, 0);
  }
  // ognjišča (ovire) z utripajočo svetlobo in iskrami
  const pos = [], org = [];
  for (const [x, z] of [[-8, -6], [8, -6], [-8, 6], [8, 6]]) {
    wadd(bx(1.15, 0.85, 1.15, "#4d5362"), x, 0.42, z);
    wadd(cyl(0.66, 0.46, 0.3, "#22222a", 12, { metal: 0.5, rough: 0.5 }), x, 0.98, z);
    const f = glow(new THREE.ConeGeometry(0.42, 1.1, 9), "#ff7a22"); wadd(f, x, 1.6, z);
    const f2 = glow(new THREE.ConeGeometry(0.22, 0.7, 9), "#ffe07a"); wadd(f2, x, 1.45, z);
    flames.push(f, f2);
    if (!LITE || x * z > 0) { const pl = new THREE.PointLight("#ff8a3a", LITE ? 90 : 60, 20, 1.7); wadd(pl, x, 2.0, z); flick.push({ light: pl, base: LITE ? 90 : 60, amp: 0.3, seed: rnd(0, 50) }); }
    for (let i = 0; i < 14; i++) { pos.push(x + rnd(-0.3, 0.3), rnd(1.2, 5), z + rnd(-0.3, 0.3)); org.push(x, z); }
    obstacles.push({ x, z, h: 0.65 });
  }
  ambient = { kind: "ember", pts: points(pos, "#ffb347", 0.14, true), seed: pos.map(() => rnd(0, 100)), org };
  // zvezde
  const st = [];
  for (let i = 0; i < 500; i++) { const a = rnd(0, TAU), e = rnd(0.12, 1.5), d = 380; st.push(Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d); }
  const stars = points(st, "#ffffff", 2.2, true, 0.9); stars.material.sizeAttenuation = false; stars.material.fog = false;
}

/* okras, ki se premika: plameni, utripanje luči, kresničke / cvetovi / iskre */
function stepAmbient(now) {
  flames.forEach((f, i) => { const s = 1 + Math.sin(now * 0.012 + i * 2) * 0.15; f.scale.set(s, 1 + Math.sin(now * 0.017 + i) * 0.22, s); });
  for (const f of flick) f.light.intensity = f.base * (1 + Math.sin(now * 0.011 + f.seed) * f.amp * 0.6 + Math.sin(now * 0.029 + f.seed * 3) * f.amp * 0.4);
  if (!ambient) return;
  const a = ambient.pts.geometry.attributes.position, s = ambient.seed;
  for (let i = 0; i < a.count; i++) {
    const k = s[i * 3];
    if (ambient.kind === "fly") { a.setX(i, a.getX(i) + Math.sin(now * 0.0006 + k) * 0.006); a.setY(i, a.getY(i) + Math.sin(now * 0.0011 + k * 2) * 0.004); a.setZ(i, a.getZ(i) + Math.cos(now * 0.0005 + k) * 0.006); }
    else if (ambient.kind === "petal") { let y = a.getY(i) - 0.012; if (y < 0) y = 9; a.setY(i, y); a.setX(i, a.getX(i) + 0.006 + Math.sin(now * 0.001 + k) * 0.004); if (a.getX(i) > AX + 3) a.setX(i, -AX - 3); }
    else { let y = a.getY(i) + 0.022; if (y > 5) { y = 1.2; a.setX(i, ambient.org[i * 2] + rnd(-0.3, 0.3)); a.setZ(i, ambient.org[i * 2 + 1] + rnd(-0.3, 0.3)); } a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(now * 0.003 + k) * 0.004); }
  }
  a.needsUpdate = true;
  if (ambient.kind === "fly") ambient.pts.material.opacity = 0.65 + Math.sin(now * 0.003) * 0.3;
}

/* ===========================================================
   MODELI — človeške postave iz kapsul (visoke ~2 enoti)
   =========================================================== */
function humanoid(o) {
  const g = new THREE.Group(), w = o.w || 1, legs = [], arms = [];
  for (const sx of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(sx * 0.13 * w, 0.92, 0);
    hip.add(at(cap(0.115 * w, 0.6, o.bottom), 0, -0.42, 0));
    hip.add(at(bx(0.2 * w, 0.11, 0.34, o.shoe || "#17171a"), 0, -0.86, 0.06));
    g.add(hip); legs.push(hip);
  }
  const spine = new THREE.Group(); spine.position.y = 0.9; spine.rotation.x = o.hunch || 0; g.add(spine);
  const torso = at(cap(0.24 * w, 0.36, o.top), 0, 0.32, 0); torso.scale.z = 0.74; spine.add(torso);
  for (const sx of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(sx * (0.27 * w + 0.07), 0.6, 0);
    sh.add(at(cap(0.092 * w, 0.46, o.sleeve || o.top), 0, -0.28, 0));
    sh.add(at(sph(0.095 * w, o.skin), 0, -0.62, 0));
    if (o.armsFwd) sh.rotation.x = -1.42;
    spine.add(sh); arms.push(sh);
  }
  spine.add(at(cyl(0.07, 0.08, 0.14, o.skin, 10), 0, 0.76, 0));
  const head = new THREE.Group(); head.position.y = 0.96; spine.add(head);
  const skull = sph(0.2, o.skin); skull.scale.set(0.95, 1.1, 1); head.add(skull);
  g.userData = { legs, arms, head, spine };
  return g;
}
function eyes(head, color, glowing, r = 0.03) {
  for (const sx of [-1, 1]) {
    const e = glowing ? glow(new THREE.SphereGeometry(r, 8, 6), color) : sph(r, color, { cast: false, rough: 0.3 });
    e.position.set(sx * 0.075, 0.03, 0.165); head.add(e);
  }
}
function hairCap(head, color) {
  const h = mesh(new THREE.SphereGeometry(0.2, 16, 10, 0, TAU, 0, Math.PI * 0.52), color, { rough: 0.7 });
  h.scale.set(0.97, 1.12, 1.03); h.rotation.x = -0.25; head.add(h); return h;
}

/* junak: kitajski mojster kung fuja — rdeča halja, slamnik, dolga palica */
function makeHero() {
  const g = new THREE.Group(), rig = humanoid({ skin: "#e3b48c", top: "#8e1f1f", bottom: "#22222a" });
  g.add(rig);
  const u = rig.userData;
  rig.add(at(cyl(0.2, 0.36, 0.62, "#8e1f1f", 14, { rough: 0.9 }), 0, 0.78, 0));                 // spodnji del halje
  rig.add(at(cyl(0.225, 0.225, 0.12, "#17171c", 14), 0, 1.06, 0));                            // pas
  rig.add(at(bx(0.1, 0.34, 0.03, "#17171c"), 0.09, 0.9, 0.2));                                // konec pasu
  u.spine.add(at(bx(0.05, 0.52, 0.02, "#d9a93a", { cast: false, metal: 0.3, rough: 0.5 }), 0, 0.36, 0.165));
  hairCap(u.head, "#131316");
  u.head.add(at(cap(0.045, 0.34, "#131316"), 0, -0.2, -0.17));                                // kita
  eyes(u.head, "#1b1410", false, 0.026);
  for (const sx of [-1, 1]) { const b = bx(0.075, 0.016, 0.02, "#131316", { cast: false }); b.position.set(sx * 0.075, 0.085, 0.172); b.rotation.z = -sx * 0.12; u.head.add(b); }
  const hat = mesh(new THREE.ConeGeometry(0.52, 0.24, 22), "#c9a45a", { rough: 0.95 }); hat.position.y = 0.26; u.head.add(hat);
  u.head.add(at(cyl(0.53, 0.53, 0.02, "#a8853f", 22), 0, 0.14, 0));
  // PALICA (os +Z; prijem pri izhodišču)
  const staff = new THREE.Group(); staff.rotation.order = "YXZ";
  const pole = cyl(0.036, 0.036, 2.9, "#5f3d1f", 10, { rough: 0.6 }); pole.rotation.x = Math.PI / 2; pole.position.z = 0.75; staff.add(pole);
  for (const z of [-0.62, 2.12]) { const c = cyl(0.05, 0.05, 0.2, "#d9a93a", 10, { metal: 0.5, rough: 0.35, em: "#3a2a08" }); c.rotation.x = Math.PI / 2; c.position.z = z; staff.add(c); }
  const fire = new THREE.Group(); fire.position.z = 2.22;
  const ember = glow(new THREE.SphereGeometry(0.13, 10, 8), "#ff7b2e"); ember.visible = false; fire.add(ember);
  // luč je v sceni ves čas (z močjo 0), da se ob izboljšavi senčilniki ne prevajajo na novo — na telefonu je sploh ni
  const fireLight = LITE ? null : new THREE.PointLight("#ff7b2e", 0, 7, 1.8); if (fireLight) fire.add(fireLight);
  staff.add(fire); u.ember = ember; u.fireLight = fireLight;
  staff.position.set(0.36, 1.0, 0.15); staff.rotation.x = -1.25;
  rig.add(staff); u.staff = staff; u.fire = fire;
  g.userData.rig = rig;
  return g;
}

/* zombi / hitri zombi / debeluh — sključeni, sive kože, s svetlečimi očmi */
function makeZombie(kind) {
  const skin = { zombie: "#7c9470", runner: "#9a93b8", brute: "#66805a" }[kind];
  const top = kind === "runner" ? "#7a4a2a" : kind === "brute" ? "#3f342b" : pick(["#3f4a5c", "#5c4040", "#4a4258", "#3c5552"]);
  const g = humanoid({ skin, top, bottom: "#2c2c33", sleeve: kind === "brute" ? skin : top, shoe: skin, armsFwd: kind !== "brute", w: kind === "brute" ? 1.5 : 1, hunch: kind === "runner" ? 0.5 : 0.28 });
  const u = g.userData;
  eyes(u.head, kind === "runner" ? "#ff5a3a" : "#e8ff7a", true, 0.034);
  u.head.add(at(bx(0.11, 0.045, 0.02, "#1c120f", { cast: false }), 0, -0.09, 0.172));
  u.head.rotation.z = rnd(-0.3, 0.3);
  const h = hairCap(u.head, "#2c3a26"); h.scale.multiplyScalar(0.98);
  u.spine.add(at(bx(0.16, 0.14, 0.02, skin, { cast: false }), 0.08, 0.2, 0.168));   // strgana obleka
  if (kind === "brute") { const belly = sph(0.34, top); belly.scale.set(1.15, 1, 0.95); belly.position.set(0, 0.16, 0.08); u.spine.add(belly); }
  g.scale.setScalar(kind === "brute" ? 1.6 : kind === "runner" ? 0.86 : 1);
  return g;
}
/* skakajoči zombi (halja, klobuk, listek na čelu); velik = zombijski cesar */
function makeHopper(boss) {
  const robe = boss ? "#4d1670" : "#1e3170", w = boss ? 1.2 : 1;
  const g = humanoid({ skin: "#b4c6c0", top: robe, bottom: boss ? "#2a0b40" : "#141f48", armsFwd: true, w });
  const u = g.userData;
  g.add(at(cyl(0.21 * w, 0.4 * w, 0.92, robe, 14), 0, 0.5, 0));
  u.spine.add(at(bx(0.07, 0.5, 0.02, boss ? "#d9a93a" : "#b8322a", { cast: false }), 0, 0.34, 0.17));
  eyes(u.head, boss ? "#d86bff" : "#bfe8ff", true, boss ? 0.04 : 0.03);
  u.head.add(at(cyl(0.3, 0.3, 0.04, "#101014", 16), 0, 0.17, 0));
  u.head.add(at(cyl(0.15, 0.19, 0.17, boss ? "#d9a93a" : "#101014", 14, boss ? { metal: 0.4, rough: 0.4, em: "#4a3608" } : {}), 0, 0.27, 0));
  u.head.add(at(sph(0.055, "#c9342b", { em: "#5a0f0a" }), 0, 0.38, 0));
  if (boss) {
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; const sp = mesh(new THREE.ConeGeometry(0.035, 0.16, 5), "#d9a93a", { metal: 0.4, rough: 0.4, em: "#4a3608" }); sp.position.set(Math.cos(a) * 0.15, 0.42, Math.sin(a) * 0.15); u.head.add(sp); }
  }
  u.head.add(at(bx(0.09, 0.3, 0.012, "#ecd24a", { cast: false, em: "#3a3008" }), 0, -0.02, 0.2));
  u.head.add(at(bx(0.025, 0.22, 0.014, "#b8322a", { cast: false }), 0, -0.02, 0.204));
  g.scale.setScalar(boss ? 2.3 : 1);
  return g;
}
function makeNinja() {
  const g = humanoid({ skin: "#1b1b22", top: "#1b1b22", bottom: "#1b1b22" });
  const u = g.userData;
  u.head.add(at(bx(0.26, 0.07, 0.02, "#d9b08a", { cast: false }), 0, 0.03, 0.172));
  eyes(u.head, "#0c0c0c", false, 0.022);
  u.head.add(at(cyl(0.192, 0.192, 0.05, "#b8322a", 14), 0, 0.1, 0));
  u.head.add(at(bx(0.05, 0.04, 0.3, "#b8322a"), 0.06, 0.1, -0.3));
  g.add(at(cyl(0.225, 0.225, 0.1, "#b8322a", 14), 0, 1.04, 0));
  const sword = cap(0.025, 0.8, "#2a2a30"); sword.rotation.z = 0.7; sword.position.set(0, 0.4, -0.2); u.spine.add(sword);
  g.scale.setScalar(0.95);
  return g;
}
function makeStar() {
  const g = new THREE.Group(), o = { cast: false, metal: 0.6, rough: 0.3, em: "#55606a" };
  g.add(bx(0.5, 0.04, 0.11, "#cfd6de", o)); g.add(bx(0.11, 0.04, 0.5, "#cfd6de", o));
  return g;
}
function makeCoin() {
  const g = new THREE.Group();
  const c = cyl(0.2, 0.2, 0.05, "#f6c531", 14, { metal: 0.5, rough: 0.3, em: "#8a6a10" }); c.rotation.x = Math.PI / 2; c.position.y = 0.45; g.add(c);
  g.add(at(bx(0.09, 0.09, 0.06, "#6a4d08", { cast: false }), 0, 0.45, 0));   // kvadratna luknjica (star kitajski kovanec)
  return g;
}
function makeHeart() {
  const o = { em: "#8a1028", rough: 0.4 }, g = new THREE.Group(), n = new THREE.Group();
  n.add(at(sph(0.18, "#ff4d6d", o), -0.13, 0.1, 0)); n.add(at(sph(0.18, "#ff4d6d", o), 0.13, 0.1, 0));
  const tip = mesh(new THREE.ConeGeometry(0.29, 0.42, 14), "#ff4d6d", o); tip.rotation.x = Math.PI; tip.position.y = -0.15; n.add(tip);
  n.position.y = 0.8; g.add(n);
  return g;
}

/* ===========================================================
   ZVOK + GLASBA (WebAudio, brez datotek)
   =========================================================== */
let actx = null;
function ac() { try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === "suspended") actx.resume(); } catch (e) {} return actx; }
function beep(f, dur, type, vol, slide) {
  const a = ac(); if (!a) return;
  const t = a.currentTime, o = a.createOscillator(), g = a.createGain();
  o.type = type || "square"; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(1, slide), t + dur);
  g.gain.setValueAtTime(vol || 0.15, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol, slide) {
  const a = ac(); if (!a) return;
  const t = a.currentTime, buf = a.createBuffer(1, Math.max(1, a.sampleRate * dur), a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = a.createBufferSource(); s.buffer = buf; const g = a.createGain();
  const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(slide ? 3000 : 1200, t);
  if (slide) f.frequency.exponentialRampToValueAtTime(300, t + dur);
  g.gain.setValueAtTime(vol || 0.1, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(a.destination); s.start(t);
}
function seq(notes, gap, type, vol) { notes.forEach((f, i) => setTimeout(() => beep(f, gap * 1.5, type, vol), i * gap * 1000)); }
const SFX = {
  click() { beep(520, 0.05, "square", 0.1, 720); },
  swing() { noise(0.1, 0.07, true); beep(260, 0.1, "sine", 0.06, 620); },
  swingBig() { noise(0.2, 0.09, true); beep(200, 0.2, "sine", 0.08, 700); },
  hit() { beep(190, 0.09, "square", 0.12, 90); noise(0.05, 0.1); },                 // tok! (les)
  slam() { noise(0.28, 0.2, true); beep(110, 0.3, "sawtooth", 0.16, 45); },
  spin() { noise(0.45, 0.12, true); beep(300, 0.45, "triangle", 0.1, 1100); },
  empty() { beep(300, 0.06, "square", 0.05, 200); },
  hurt() { beep(200, 0.22, "sawtooth", 0.18, 80); },
  growl() { beep(110, 0.18, "sawtooth", 0.06, 70); },
  roar() { beep(90, 0.5, "sawtooth", 0.14, 50); noise(0.4, 0.08); },
  star() { beep(1500, 0.07, "square", 0.05, 900); },
  deflect() { beep(1400, 0.1, "triangle", 0.14, 2400); },
  die() { noise(0.14, 0.1, true); beep(300, 0.14, "square", 0.07, 80); },
  coin() { beep(1250, 0.05, "square", 0.05); setTimeout(() => beep(1660, 0.08, "square", 0.05), 50); },
  heal() { seq([880, 1175, 1568, 1976], 0.07, "triangle", 0.18); },
  wave() { seq([440, 523, 659], 0.09, "triangle", 0.16); },
  clear() { seq([523, 659, 784, 1047], 0.1, "triangle", 0.18); },
  upgrade() { seq([659, 880, 1047, 1319], 0.07, "triangle", 0.18); },
  boss() { seq([220, 196, 175, 147], 0.2, "sawtooth", 0.16); },
  win() { seq([523, 659, 784, 1047, 1319, 1568, 2093], 0.13, "triangle", 0.2); },
  over() { seq([400, 320, 250, 170], 0.17, "sawtooth", 0.18); },
};

const Music = (function () {
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  // pentatonika (A C D E G) — mirna in bojna
  const EX_MEL = [69, -1, 72, -1, 74, -1, 72, -1, 69, -1, 67, -1, 64, -1, 67, -1];
  const EX_BASS = [45, -1, -1, -1, 45, -1, -1, -1, 43, -1, -1, -1, 40, -1, -1, -1];
  const BT_MEL = [69, 72, 74, 76, 74, 72, 69, 67, 69, 72, 76, 79, 76, 74, 72, 69];
  const BT_BASS = [45, 45, -1, 45, 43, 43, -1, 43, 48, 48, -1, 48, 40, 40, -1, 43];
  let timer = null, nextT = 0, step = 0, mood = "explore", master = null, started = false, muted = false, vol = 0.4;
  function tone(freq, t, dur, type, v) {
    const a = ac(); if (!a || !master) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function playStep(s, t) {
    if (mood === "explore") {
      if (EX_MEL[s] > 0) tone(mtof(EX_MEL[s]), t, 0.6, "triangle", 0.08);
      if (EX_BASS[s] > 0) tone(mtof(EX_BASS[s]), t, 0.8, "sine", 0.1);
    } else {
      if (BT_MEL[s] > 0) tone(mtof(BT_MEL[s]), t, 0.16, "triangle", 0.07);
      if (BT_BASS[s] > 0) tone(mtof(BT_BASS[s]), t, 0.18, "sawtooth", 0.07);
    }
  }
  function scheduler() {
    const a = ac(); if (!a) return;
    while (nextT < a.currentTime + 0.12) { playStep(step, nextT); nextT += (mood === "battle") ? 0.16 : 0.32; step = (step + 1) % 16; }
  }
  return {
    start() { const a = ac(); if (!a || started) return; started = true; master = a.createGain(); master.gain.value = 0; master.connect(a.destination); master.gain.linearRampToValueAtTime(muted ? 0 : vol, a.currentTime + 1.2); nextT = a.currentTime + 0.1; step = 0; timer = setInterval(scheduler, 25); },
    setMood(m) { mood = m; },
    toggleMute() { muted = !muted; const a = ac(); if (master && a) master.gain.linearRampToValueAtTime(muted ? 0 : vol, a.currentTime + 0.2); return !muted; },
  };
})();

/* ===========================================================
   PODATKI: težavnost, napadalci, valovi, izboljšave, besedila
   =========================================================== */
const LANG = (typeof localStorage !== "undefined" && localStorage.getItem("azv-lang") === "en") ? "en" : "sl";
const BEST_KEY = "azv-mp-best";

const DIFFS = [
  { id: "easy", name: { sl: "LAHKO", en: "EASY" }, lives: 8, count: 0.7, hp: 0.8, spd: 0.9, maxAlive: 6, starEvery: 3.2, bossHp: 120 },
  { id: "med", name: { sl: "SREDNJE", en: "MEDIUM" }, lives: 6, count: 1, hp: 1, spd: 1, maxAlive: 9, starEvery: 2.5, bossHp: 190 },
  { id: "hard", name: { sl: "TEŽKO", en: "HARD" }, lives: 5, count: 1.35, hp: 1.3, spd: 1.12, maxAlive: 12, starEvery: 1.9, bossHp: 270 },
];
const BASE = {
  zombie: { hp: 3, r: 0.5, spd: 2.3, coins: 1, stun: 0.3, kb: 1 },
  runner: { hp: 2, r: 0.42, spd: 4.7, coins: 1, stun: 0.3, kb: 1.2 },
  hopper: { hp: 4, r: 0.5, spd: 2.5, coins: 2, stun: 0.25, kb: 0.9 },
  ninja: { hp: 3, r: 0.45, spd: 3.4, coins: 2, stun: 0.3, kb: 1 },
  brute: { hp: 14, r: 0.95, spd: 1.7, coins: 5, stun: 0.06, kb: 0.25 },
  boss: { hp: 70, r: 1.5, spd: 2.3, coins: 25, stun: 0, kb: 0 },
};
const WAVES = [
  { stage: 0, e: { zombie: 5 } },
  { stage: 0, e: { zombie: 5, runner: 3 } },
  { stage: 0, e: { zombie: 6, runner: 3, hopper: 2 } },
  { stage: 1, e: { zombie: 4, hopper: 4, ninja: 2 } },
  { stage: 1, e: { runner: 6, ninja: 3, brute: 1 } },
  { stage: 1, e: { zombie: 6, hopper: 4, ninja: 2, brute: 1 } },
  { stage: 2, e: { zombie: 6, runner: 4, hopper: 4, ninja: 3, brute: 2 } },
  { stage: 2, boss: true, e: { zombie: 3 } },
];
const UPS = [
  { id: "dmg", icon: "💪", max: 4, name: { sl: "Trda palica", en: "Hard staff" }, desc: { sl: "+1 škode pri vsakem udarcu", en: "+1 damage on every hit" } },
  { id: "reach", icon: "📏", max: 3, name: { sl: "Daljša palica", en: "Longer staff" }, desc: { sl: "s palico sežeš dlje", en: "your staff reaches farther" } },
  { id: "speed", icon: "👟", max: 3, name: { sl: "Hitre noge", en: "Fast feet" }, desc: { sl: "mojster teče hitreje", en: "the master runs faster" } },
  { id: "heart", icon: "❤️", max: 4, name: { sl: "Dodatno srce", en: "Extra heart" }, desc: { sl: "+1 srce in pozdravi 2", en: "+1 heart and heals 2" } },
  { id: "spin", icon: "🌀", max: 3, name: { sl: "Večji vrtinec", en: "Bigger whirlwind" }, desc: { sl: "vrtinec je večji in močnejši", en: "the whirlwind is bigger and stronger" } },
  { id: "chi", icon: "☯️", max: 3, name: { sl: "Več čija", en: "More chi" }, desc: { sl: "či se polni hitreje", en: "chi fills up faster" } },
  { id: "fire", icon: "🔥", max: 3, name: { sl: "Ognjena palica", en: "Fire staff" }, desc: { sl: "zadeti napadalci še gorijo", en: "enemies you hit keep burning" } },
  { id: "tea", icon: "🍵", max: 99, name: { sl: "Zeleni čaj", en: "Green tea" }, desc: { sl: "napolni vsa srca", en: "refills all hearts" } },
];

const T = {
  sl: {
    title: "MOJSTER PALICE", tagline: "Kung-fu mojster s palico proti zombijem!",
    start: "Začni", next: "Naprej", again: "Še enkrat", ideaBy: "Ideja: Simon",
    gfxLost: "Telefonu je zmanjkalo moči za grafiko. Počakaj trenutek ali osveži stran.", reload: "Osveži stran",
    story: [
      "Ti si kitajski mojster kung fuja. Tvoje orožje je dolga lesena PALICA. 🥋",
      "Neke noči so iz megle prilezli ZOMBIJI — pa še skakajoči zombiji, nindže in debeluhi! 🧟",
      "Udarjaj s palico: tretji udarec zapored je NAJMOČNEJŠI. Ko imaš dovolj čija ☯, sproži VRTINEC! 🌀",
      "Po vsakem valu izberi izboljšavo. Prebij se skozi bambusov gozd, tempelj in Kitajski zid — tam čaka ZOMBIJSKI CESAR! 👑",
    ],
    pickDiff: "Izberi težavnost", lives: "življenj", best: "Rekord",
    wave: "Val", waveClear: "Val premagan! 💪", stage: "stopnja",
    pickUp: "Izberi izboljšavo", lvl: "stopnja",
    bossName: "ZOMBIJSKI CESAR", bossSub: "Zadnji val!",
    noChi: "Premalo čija ☯ — udarjaj s palico!",
    win: "ZMAGA! 🎉", winSub: "Zombijski cesar je premagan. Pravi mojster palice si!",
    over: "KONEC 💔", overSub: "Zombiji so te premagali v valu",
    coins: "Kovanci", maxCombo: "Najdaljši kombo", newBest: "NOV REKORD! 🏆",
  },
  en: {
    title: "MASTER OF THE STAFF", tagline: "A kung-fu master with a staff versus zombies!",
    start: "Start", next: "Next", again: "Play again", ideaBy: "Idea by Simon",
    gfxLost: "The device ran out of graphics power. Wait a moment or reload the page.", reload: "Reload page",
    story: [
      "You are a Chinese kung-fu master. Your weapon is a long wooden STAFF. 🥋",
      "One night ZOMBIES crawled out of the mist — plus hopping zombies, ninjas and big brutes! 🧟",
      "Strike with the staff: the third hit in a row is the STRONGEST. When you have enough chi ☯, unleash the WHIRLWIND! 🌀",
      "Pick an upgrade after every wave. Fight through the bamboo forest, the temple and the Great Wall — the ZOMBIE EMPEROR awaits! 👑",
    ],
    pickDiff: "Choose difficulty", lives: "lives", best: "Best",
    wave: "Wave", waveClear: "Wave cleared! 💪", stage: "stage",
    pickUp: "Pick an upgrade", lvl: "level",
    bossName: "THE ZOMBIE EMPEROR", bossSub: "Final wave!",
    noChi: "Not enough chi ☯ — keep hitting!",
    win: "VICTORY! 🎉", winSub: "The Zombie Emperor is beaten. You are a true master of the staff!",
    over: "GAME OVER 💔", overSub: "The zombies got you in wave",
    coins: "Coins", maxCombo: "Longest combo", newBest: "NEW BEST! 🏆",
  },
}[LANG];

/* ===========================================================
   STANJE
   =========================================================== */
const overlay = document.getElementById("ui-overlay");
let diff = DIFFS[1];
let lives = 6, maxLives = 6, gameOn = false;
let player = null, rig = null;
let waveIdx = 0, stageIdx = 0, toSpawn = [], spawnTimer = 0, waveActive = false, waveClearT = 0;
let coins = 0, combo = 0, comboT = 0, maxCombo = 0, chi = 0, noChiT = 0;
let atkCd = 0, atkAnim = 0, atkDur = 0.24, atkStep = -1, lastAtkT = 99, pendingHit = null, atkQueued = 0;
let spinT = 0, spinHit = 0, invuln = 0, freeze = 0, walkT = 0;
let up = {};
const SPIN_COST = 50;

const enemies = [], shots = [], pickups = [], fx = [], teles = [], corpses = [], nums = [];

const reach = () => 3.0 + 0.45 * (up.reach || 0);
const baseSpeed = () => 6.6 + 0.7 * (up.speed || 0);

/* ===========================================================
   UI (CSS, HUD, banner, prilagajanje okvirju)
   =========================================================== */
(function injectUi() {
  const s = document.createElement("style");
  s.textContent = `
  #ui-overlay{position:absolute;inset:0;display:none;align-items:center;justify-content:center;z-index:10;padding:8px;}
  #ui-overlay.show{display:flex;}
  .mp-card{background:#fdfdf7;border:5px solid #2b2b2b;border-radius:20px;padding:16px 20px;width:min(88%,560px);
    box-shadow:0 10px 30px rgba(0,0,0,.45);font-family:"Baloo 2",sans-serif;text-align:center;color:#1a1a1a;}
  .mp-h{font-weight:800;font-size:24px;margin:0 0 4px;}
  .mp-sub{color:#666;font-size:14px;margin:0 0 14px;}
  .mp-diffs{display:flex;flex-direction:column;gap:10px;}
  .mp-diff{color:#1a1a1a;font-family:inherit;font-weight:800;font-size:22px;padding:12px 14px;border-radius:14px;border:3px solid #2b2b2b;background:#fff0e0;cursor:pointer;display:flex;justify-content:space-between;align-items:center;text-align:left;}
  .mp-diff:active{transform:scale(.98);}
  .mp-btn{color:#1a1a1a;font-family:inherit;font-weight:800;font-size:20px;padding:12px 26px;border-radius:14px;border:3px solid #2b2b2b;background:#ffd23b;cursor:pointer;margin-top:14px;}
  .mp-btn:active{transform:scale(.97);}
  .mp-msg{font-size:20px;margin:6px 0 4px;line-height:1.4;}
  .mp-best{background:#f6ecd8;border:2px dashed #b89b6a;border-radius:12px;padding:6px 10px;margin:8px 0 2px;font-size:15px;}
  .mp-rewards{display:flex;gap:8px;justify-content:center;margin-top:8px;}
  .mp-reward{flex:1 1 0;min-width:0;max-width:170px;color:#1a1a1a;font-family:inherit;border:3px solid #2b2b2b;border-radius:14px;background:#fff;padding:10px 8px;cursor:pointer;text-align:center;}
  .mp-reward:hover{background:#fff7d6;} .mp-reward:active{transform:scale(.97);}
  .mp-reward .ic{font-size:36px;line-height:1.1;} .mp-reward .nm{font-weight:800;font-size:16px;margin-top:4px;} .mp-reward .ds{font-size:12px;color:#666;}
  .mp-reward .lv{font-size:12px;color:#c8322b;font-weight:700;letter-spacing:2px;}
  .mp-stats{font-size:17px;line-height:1.7;margin:6px 0;}
  .mp-hud{position:absolute;top:10px;left:12px;right:12px;z-index:8;font-family:"Baloo 2",sans-serif;
    display:none;justify-content:space-between;align-items:flex-start;gap:8px;pointer-events:none;padding-right:46px;}
  .mp-hud .pill{background:rgba(0,0,0,.45);color:#fff;padding:4px 12px;border-radius:18px;font-size:17px;letter-spacing:1px;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;}
  .mp-chi{display:inline-block;width:64px;height:11px;border-radius:6px;background:rgba(255,255,255,.25);overflow:hidden;position:relative;}
  .mp-chi i{position:absolute;left:0;top:0;bottom:0;background:#5ad1ff;border-radius:6px;}
  .mp-chi.ready i{background:#ffd23b;box-shadow:0 0 8px #ffd23b;}
  .mp-chi::after{content:"";position:absolute;left:50%;top:0;bottom:0;width:2px;background:rgba(0,0,0,.45);}
  .mp-boss{position:absolute;top:50px;left:20%;right:20%;z-index:8;display:none;font-family:"Baloo 2",sans-serif;text-align:center;color:#fff;
    font-weight:800;font-size:15px;text-shadow:0 2px 6px rgba(0,0,0,.8);pointer-events:none;}
  .mp-boss .bar{height:12px;border-radius:7px;background:rgba(0,0,0,.5);border:2px solid #f2c14e;overflow:hidden;}
  .mp-boss .bar i{display:block;height:100%;background:#b23bd8;}
  .mp-combo{position:absolute;right:16px;top:38%;z-index:8;font-family:"Baloo 2",sans-serif;font-weight:800;color:#ffd23b;
    text-shadow:0 3px 0 #2b2b2b,0 0 12px rgba(0,0,0,.6);pointer-events:none;text-align:right;line-height:1;opacity:0;}
  .mp-combo small{display:block;font-size:14px;color:#fff;letter-spacing:2px;}
  .mp-banner{position:absolute;top:30%;left:0;right:0;z-index:9;text-align:center;pointer-events:none;
    font-family:"Baloo 2",sans-serif;color:#fff;text-shadow:0 3px 10px rgba(0,0,0,.7);opacity:0;transition:opacity .3s;}
  .mp-banner.show{opacity:1;}
  .mp-banner .big{font-size:36px;font-weight:800;letter-spacing:1px;}
  .mp-banner .small{font-size:18px;color:#ffd23b;}
  .mp-music{position:absolute;top:10px;right:12px;z-index:8;width:38px;height:38px;border:none;border-radius:50%;
    background:rgba(0,0,0,.42);color:#fff;font-size:18px;cursor:pointer;display:none;}
  body.azv-fs .mp-music{top:66px;}
  body.azv-fs .fs-exit{z-index:20;} body.azv-fs .mp-music{z-index:20;}
  #stage:fullscreen canvas#game, #stage:-webkit-full-screen canvas#game,
  body.azv-pseudofs #stage canvas#game{width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;}
  .mp-vig{position:absolute;inset:0;z-index:4;pointer-events:none;border-radius:inherit;
    background:radial-gradient(ellipse at 50% 45%,rgba(0,0,0,0) 52%,rgba(0,0,0,.5) 100%);}
  /* radar: #stage canvas.… + !important, da ga celozaslonsko pravilo "#stage canvas {height:100%}" ne raztegne čez ves zaslon */
  #stage canvas.mp-radar{position:absolute;top:56px;right:10px;z-index:8;display:none;pointer-events:none;
    width:clamp(44px,10%,84px)!important;height:auto!important;aspect-ratio:1/1;max-width:none!important;max-height:none!important;}
  body.azv-fs #stage canvas.mp-radar{top:112px;}
  @media (max-width:560px){
    .mp-card{width:96%;padding:10px 10px;} .mp-reward{padding:8px 3px;} .mp-reward .ic{font-size:28px;} .mp-reward .nm{font-size:13px;line-height:1.15;} .mp-reward .ds{font-size:10.5px;line-height:1.2;}
    .mp-hud{top:6px;left:6px;right:6px;gap:4px;padding-right:40px;} .mp-hud .pill{font-size:11px;padding:2px 7px;letter-spacing:0;gap:3px;} .mp-chi{width:34px;height:8px;}
    .mp-music{top:6px;right:6px;width:30px;height:30px;font-size:14px;} #stage canvas.mp-radar{top:42px;right:6px;}
    .mp-banner .big{font-size:22px;} .mp-banner .small{font-size:13px;} .mp-boss{top:30px;font-size:11px;} .mp-boss .bar{height:8px;}
  }
  body.mp-cover .mp-radar,
  body.mp-cover .mp-hud, body.mp-cover .mp-banner, body.mp-cover .mp-combo, body.mp-cover .mp-music, body.mp-cover .mp-boss,
  body.mp-cover .game-controls, body.mp-cover .joystick{display:none!important;}
  body.mp-cover canvas#game{position:fixed;inset:0;width:100vw!important;height:100vh!important;max-width:none!important;z-index:9999;border:none;border-radius:0;}
  `;
  document.head.appendChild(s);
})();

const stage = document.getElementById("stage");
const hud = document.createElement("div"); hud.className = "mp-hud";
hud.innerHTML = '<div><span class="pill" id="hud-hp"></span></div><div><span class="pill" id="hud-wave"></span></div>' +
  '<div><span class="pill">🪙 <span id="hud-coins">0</span> · ☯ <span class="mp-chi" id="hud-chi"><i></i></span></span></div>';
stage.appendChild(hud);
const bossBar = document.createElement("div"); bossBar.className = "mp-boss";
bossBar.innerHTML = '<div>👑 ' + T.bossName + '</div><div class="bar"><i></i></div>'; stage.appendChild(bossBar);
const comboEl = document.createElement("div"); comboEl.className = "mp-combo"; stage.appendChild(comboEl);
const banner = document.createElement("div"); banner.className = "mp-banner";
banner.innerHTML = '<div class="small"></div><div class="big"></div>'; stage.appendChild(banner);
const musicBtn = document.createElement("button"); musicBtn.className = "mp-music"; musicBtn.textContent = "🔊"; musicBtn.title = "Glasba";
stage.appendChild(musicBtn);
musicBtn.addEventListener("click", () => { musicBtn.textContent = Music.toggleMute() ? "🔊" : "🔇"; });
const chiEl = document.getElementById("hud-chi");
const vig = document.createElement("div"); vig.className = "mp-vig"; stage.appendChild(vig);
const radar = document.createElement("canvas"); radar.className = "mp-radar"; radar.width = radar.height = 168; stage.appendChild(radar);
const rctx = radar.getContext("2d");
/* radar: kje so napadalci glede na to, kamor gleda kamera (gor = naprej) */
function drawRadar() {
  const x = rctx, R = 84, sc = R / 26, p = player.position, s = Math.sin(camYaw), c = Math.cos(camYaw);
  x.clearRect(0, 0, 168, 168);
  x.fillStyle = "rgba(0,0,0,.45)"; x.beginPath(); x.arc(R, R, R - 2, 0, TAU); x.fill();
  x.strokeStyle = "rgba(255,255,255,.55)"; x.lineWidth = 3; x.stroke();
  for (const e of enemies) {
    const dx = e.group.position.x - p.x, dz = e.group.position.z - p.z;
    let rx = (dx * c - dz * s) * sc, ry = (dx * s + dz * c) * sc;
    const d = Math.hypot(rx, ry), m = R - 10; if (d > m) { rx *= m / d; ry *= m / d; }
    x.fillStyle = e.type === "boss" ? "#d86bff" : e.type === "ninja" ? "#ffffff" : "#ff5a4a";
    x.beginPath(); x.arc(R + rx, R + ry, e.type === "boss" ? 10 : e.type === "brute" ? 8 : 5.5, 0, TAU); x.fill();
  }
  const f = (engine.facing || 0) - camYaw - Math.PI;   // smer junaka glede na kamero
  x.save(); x.translate(R, R); x.rotate(-f); x.fillStyle = "#ffd23b";
  x.beginPath(); x.moveTo(0, -11); x.lineTo(8, 9); x.lineTo(0, 4); x.lineTo(-8, 9); x.closePath(); x.fill(); x.restore();
}

function updateHud() {
  hud.style.display = gameOn ? "flex" : "none"; radar.style.display = gameOn ? "block" : "none";
  const boss = enemies.find((e) => e.type === "boss");
  bossBar.style.display = gameOn && boss ? "block" : "none";
  if (!gameOn) { comboEl.style.opacity = 0; return; }
  document.getElementById("hud-hp").textContent = "❤".repeat(Math.max(0, lives)) + "🖤".repeat(Math.max(0, maxLives - lives));
  document.getElementById("hud-wave").textContent = STAGES[stageIdx].icon + " " + T.wave + " " + (waveIdx + 1) + "/" + WAVES.length;
  document.getElementById("hud-coins").textContent = coins;
  if (boss) bossBar.querySelector("i").style.width = Math.max(0, boss.hp / boss.maxHp * 100) + "%";
}
function updateLive() {
  drawRadar();
  chiEl.firstChild.style.width = chi + "%";
  chiEl.classList.toggle("ready", chi >= SPIN_COST);
  if (combo >= 3 && comboT > 0) {
    comboEl.innerHTML = "×" + combo + "<small>KOMBO</small>".replace("KOMBO", LANG === "en" ? "COMBO" : "KOMBO");
    comboEl.style.fontSize = Math.min(64, 30 + combo) + "px";
    comboEl.style.opacity = Math.min(1, comboT / 0.6);
  } else comboEl.style.opacity = 0;
}
let bannerTimer = null;
function showBanner(small, big, ms = 1800) {
  banner.querySelector(".small").textContent = small; banner.querySelector(".big").textContent = big;
  banner.classList.add("show"); clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => banner.classList.remove("show"), ms);
}

function showScreen(html) { overlay.innerHTML = '<div class="mp-card">' + html + "</div>"; overlay.classList.add("show"); scheduleFit(); return overlay.querySelector(".mp-card"); }
function hideScreen() { overlay.classList.remove("show"); overlay.innerHTML = ""; }
function fitOverlay() {
  if (!overlay.classList.contains("show")) return;
  const card = overlay.firstElementChild; if (!card) return;
  card.style.transformOrigin = "center center"; card.style.transform = "none";
  const availH = stage.clientHeight - 10, availW = stage.clientWidth - 10;
  const ch = card.offsetHeight, cw = card.offsetWidth;
  if (ch > 0 && cw > 0) { const s = Math.min(1, availH / ch, availW / cw); if (s < 0.999) card.style.transform = "scale(" + s + ")"; }
}
let fitPending = false;
function scheduleFit() { if (fitPending) return; fitPending = true; requestAnimationFrame(() => requestAnimationFrame(() => { fitPending = false; fitOverlay(); })); }
new MutationObserver(scheduleFit).observe(overlay, { childList: true, subtree: true });
window.addEventListener("resize", scheduleFit);
["fullscreenchange", "webkitfullscreenchange", "orientationchange"].forEach((ev) => window.addEventListener(ev, () => setTimeout(scheduleFit, 120)));

/* ===========================================================
   ZASLONI: naslovnica, zgodba, težavnost, izboljšave
   =========================================================== */
function loadBest() { try { return Math.max(0, parseInt(localStorage.getItem(BEST_KEY) || "0", 10) || 0); } catch (e) { return 0; } }
function saveBest(v) { try { localStorage.setItem(BEST_KEY, String(v)); } catch (e) {} }
function btn(card, text, fn) { const b = document.createElement("button"); b.className = "mp-btn"; b.textContent = text; b.onclick = fn; card.appendChild(b); return b; }

function showIntro() {
  engine.paused = true; gameOn = false; updateHud();
  const best = loadBest();
  const card = showScreen('<div style="font-size:54px;line-height:1.1">🥋🧟</div>' +
    '<div class="mp-h" style="font-size:30px">' + T.title + '</div><div class="mp-sub">' + T.tagline + "</div>" +
    (best ? '<div class="mp-best">🏆 ' + T.best + ": <b>" + best + " 🪙</b></div>" : ""));
  btn(card, T.start, () => { SFX.click(); showStory(0); });
}
function showStory(i) {
  if (i >= T.story.length) { showDiffSelect(); return; }
  const card = showScreen('<div class="mp-sub" style="color:#0a6cc2;font-weight:700;margin-bottom:4px">💡 ' + T.ideaBy + '</div><div class="mp-sub">' + (i + 1) + " / " + T.story.length + '</div><div class="mp-msg">' + T.story[i] + "</div>");
  btn(card, (i === T.story.length - 1) ? T.pickDiff + " ▶" : T.next, () => { SFX.click(); showStory(i + 1); });
}
function showDiffSelect() {
  engine.paused = true; gameOn = false; updateHud();
  const card = showScreen('<div class="mp-h">' + T.pickDiff + '</div><div class="mp-diffs"></div>');
  const list = card.querySelector(".mp-diffs");
  DIFFS.forEach((d) => {
    const b = document.createElement("button"); b.className = "mp-diff";
    b.innerHTML = "<span>" + d.name[LANG] + "</span><span style='color:#e23b3b;font-size:18px'>" + "❤".repeat(d.lives) + "</span>";
    b.onclick = () => { SFX.click(); diff = d; startGame(); };
    list.appendChild(b);
  });
}
function showUpgrade() {
  engine.paused = true; SFX.clear(); comboEl.style.opacity = 0;
  const avail = UPS.filter((u) => u.id === "tea" ? lives < maxLives - 1 : (up[u.id] || 0) < u.max);
  const offer = avail.sort(() => Math.random() - 0.5).slice(0, 3);
  if (!offer.length) { engine.paused = false; nextWave(); return; }
  const card = showScreen('<div class="mp-h">🎁 ' + T.pickUp + '</div><div class="mp-sub">' + T.wave + " " + (waveIdx + 1) + "/" + WAVES.length + " ✔</div><div class=\"mp-rewards\"></div>");
  const row = card.querySelector(".mp-rewards");
  offer.forEach((u) => {
    const b = document.createElement("button"); b.className = "mp-reward";
    const lv = u.id === "tea" ? "" : '<div class="lv">' + "●".repeat((up[u.id] || 0) + 1) + "○".repeat(u.max - (up[u.id] || 0) - 1) + "</div>";
    b.innerHTML = '<div class="ic">' + u.icon + '</div><div class="nm">' + u.name[LANG] + '</div><div class="ds">' + u.desc[LANG] + "</div>" + lv;
    b.onclick = () => { applyUpgrade(u.id); hideScreen(); engine.paused = false; nextWave(); };
    row.appendChild(b);
  });
}
function applyUpgrade(id) {
  SFX.upgrade();
  if (id === "tea") { lives = maxLives; }
  else {
    up[id] = (up[id] || 0) + 1;
    if (id === "heart") { maxLives++; lives = Math.min(maxLives, lives + 2); }
  }
  syncHero(); updateHud();
}
function syncHero() {
  if (!rig) return;
  rig.userData.staff.scale.z = 1 + 0.15 * (up.reach || 0);
  const hot = (up.fire || 0) > 0;
  rig.userData.ember.visible = hot; if (rig.userData.fireLight) rig.userData.fireLight.intensity = hot ? 8 : 0;
}

/* ===========================================================
   ZAČETEK IGRE, VALOVI
   =========================================================== */
function clearArrays() {
  [enemies, shots, pickups, fx, teles, corpses, nums].forEach((arr) => { arr.forEach((o) => kill3d(o.group)); arr.length = 0; });
}
function buildPlayer() {
  if (player) kill3d(player);
  player = makeHero(); rig = player.userData.rig;
  player.position.set(0, 0, 4); camYaw = 0;
  engine.add(player); engine.setPlayer(player);
  engine.facing = Math.PI; player.rotation.y = Math.PI; syncHero();
}
function startGame() {
  hideScreen(); clearArrays();
  up = {}; waveIdx = 0; stageIdx = 0;
  buildWorld(stageIdx); buildPlayer();
  maxLives = diff.lives; lives = maxLives;
  coins = 0; combo = 0; comboT = 0; maxCombo = 0; chi = SPIN_COST;
  atkCd = atkAnim = spinT = invuln = freeze = shake = 0; atkStep = -1; lastAtkT = 99; pendingHit = null;
  gameOn = true; engine.paused = false;
  musicBtn.style.display = "block"; Music.start();
  startWave();
}
function startWave() {
  const w = WAVES[waveIdx];
  toSpawn = [];
  for (const k in w.e) { const n = Math.max(1, Math.round(w.e[k] * diff.count)); for (let i = 0; i < n; i++) toSpawn.push(k); }
  toSpawn.sort(() => Math.random() - 0.5);
  if (w.boss) toSpawn.unshift("boss");
  waveActive = true; spawnTimer = 1.2; waveClearT = 0;
  Music.setMood("battle");
  if (w.boss) { showBanner(T.bossSub, "👑 " + T.bossName, 2600); SFX.boss(); }
  else { showBanner(STAGES[stageIdx].icon + " " + STAGES[stageIdx].name[LANG], T.wave + " " + (waveIdx + 1), 1700); SFX.wave(); }
  updateHud();
}
function afterWave() {
  // preostali kovanci se poberejo sami
  for (const pk of pickups) { if (pk.kind === "coin") coins++; pk.dead = true; }
  prune(pickups);
  if (waveIdx >= WAVES.length - 1) { win(); return; }
  Music.setMood("explore");
  updateHud(); showUpgrade();
}
function nextWave() {
  waveIdx++;
  const w = WAVES[waveIdx];
  if (w.stage !== stageIdx) {
    stageIdx = w.stage; clearArrays(); buildWorld(stageIdx);
    player.position.set(0, 0, 4); camYaw = 0; engine.facing = Math.PI; player.rotation.y = Math.PI; engine.setPlayer(player);
  }
  startWave();
}

/* ===========================================================
   NAPADALCI
   =========================================================== */
function spawnPoint() {
  const p = player.position;
  for (let i = 0; i < 40; i++) {
    const side = Math.floor(Math.random() * 4); let x, z;
    if (side < 2) { x = rnd(-AX + 1.5, AX - 1.5); z = (side ? 1 : -1) * (AZ - 1.5); }
    else { x = (side === 2 ? -1 : 1) * (AX - 1.5); z = rnd(-AZ + 1.5, AZ - 1.5); }
    if (!solid(x, z) && Math.hypot(x - p.x, z - p.z) > 7) return { x, z };
  }
  return { x: p.x > 0 ? -AX + 2 : AX - 2, z: 0 };
}
function spawnEnemy(type) {
  const b = BASE[type], pt = type === "boss" ? { x: 0, z: -AZ + 3.5 } : spawnPoint();
  const g = type === "hopper" ? makeHopper(false) : type === "boss" ? makeHopper(true) : type === "ninja" ? makeNinja() : makeZombie(type);
  g.rotation.order = "YXZ";
  const hp = type === "boss" ? diff.bossHp : Math.max(1, Math.round(b.hp * diff.hp * (1 + 0.35 * stageIdx)));
  const e = {
    type, group: g, hp, maxHp: hp, r: b.r, spd: b.spd * diff.spd, coins: b.coins, stunT: b.stun, kb: b.kb,
    kvx: 0, kvz: 0, atkCd: rnd(0.3, 1), wind: 0, stun: 0, flash: 0, bob: rnd(0, TAU),
    rise: 0.7, drop: type === "ninja", side: Math.random() < 0.5 ? -1 : 1, sideT: rnd(1, 2),
    zt: rnd(0, TAU), hop: 0, ht: rnd(0.2, 0.6), detour: 0, state: "chase", t: 0, summons: 0, burn: null, tele: null,
  };
  if (type === "boss") { e.atkCd = 2; SFX.roar(); }
  e.h = 2.2 * g.scale.y; g.position.set(pt.x, e.drop ? 7 : -e.h, pt.z);
  engine.add(g); enemies.push(e);
  ringFx(pt.x, pt.z, type === "ninja" ? "#444" : "#9be07a", 0.3, 6, 0.5);
  updateHud();
}
function setFlash(e, on) {
  e.group.traverse((m) => { if (m.isMesh && m.material.emissive) m.material.emissive.setHex(on ? 0x999999 : (m.material.userData.em || 0)); });
}
function steer(e, ux, uz, spd, dt) {
  const ep = e.group.position, ox = ep.x, oz = ep.z;
  if (e.detour > 0) {
    e.detour -= dt; const s = e.side;
    moveEnt(ep, (-uz * s * 0.9 + ux * 0.3) * spd * dt, (ux * s * 0.9 + uz * 0.3) * spd * dt, e.r * 0.8); return;
  }
  moveEnt(ep, ux * spd * dt, uz * spd * dt, e.r * 0.8);
  if (Math.hypot(ep.x - ox, ep.z - oz) < spd * dt * 0.35) { e.detour = 0.5; e.side = Math.random() < 0.5 ? -1 : 1; }
}
function walkAnim(e, dt, rate) {
  const u = e.group.userData;
  e.bob += dt * rate;
  u.legs[0].rotation.x = Math.sin(e.bob) * 0.55; u.legs[1].rotation.x = -Math.sin(e.bob) * 0.55;
  e.group.position.y = Math.abs(Math.sin(e.bob)) * 0.05;
  e.group.rotation.z = Math.sin(e.bob * 0.5) * 0.07;
}
function setArms(e, a) { const u = e.group.userData; u.arms[0].rotation.x = a; u.arms[1].rotation.x = a; }

function stepEnemy(e, dt) {
  const ep = e.group.position, p = player.position;
  if (e.rise > 0) {
    e.rise -= dt; const k = Math.max(0, e.rise) / 0.7;
    ep.y = e.drop ? k * 7 : -e.h * k;
    if (e.rise <= 0) { ep.y = 0; if (e.drop) ringFx(ep.x, ep.z, "#cccccc", 0.3, 6, 0.3); }
    return;
  }
  if (e.kvx || e.kvz) {
    moveEnt(ep, e.kvx * dt, e.kvz * dt, e.r * 0.8);
    const k = Math.pow(0.002, dt); e.kvx *= k; e.kvz *= k;
    if (Math.hypot(e.kvx, e.kvz) < 0.3) e.kvx = e.kvz = 0;
  }
  if (e.flash > 0) { e.flash -= dt; if (e.flash <= 0) setFlash(e, false); }
  if (e.burn) {
    e.burn.t -= dt;
    if (e.burn.t <= 0) {
      e.hp -= 1; popNum(ep, 1, "#ff8a2e"); e.burn.t = 0.45; if (--e.burn.n <= 0) e.burn = null;
      if (e.hp <= 0) { killEnemy(e); return; }
      if (e.type === "boss") updateHud();
    }
  }
  if (e.stun > 0) { e.stun -= dt; return; }
  const dx = p.x - ep.x, dz = p.z - ep.z, dist = Math.hypot(dx, dz) || 1, ux = dx / dist, uz = dz / dist;
  if (e.type === "hopper") aiHopper(e, dt, dist, ux, uz);
  else if (e.type === "ninja") aiNinja(e, dt, dist, ux, uz);
  else if (e.type === "brute") aiBrute(e, dt, dist, ux, uz);
  else if (e.type === "boss") aiBoss(e, dt, dist, ux, uz);
  else aiWalker(e, dt, dist, ux, uz);
}
/* zombi in hitri zombi: hodi do tebe, zamahne (kratek opozorilni dvig rok) */
function aiWalker(e, dt, dist, ux, uz) {
  e.group.rotation.y = Math.atan2(ux, uz);
  if (e.wind > 0) {
    e.wind -= dt; setArms(e, -2.5);
    if (e.wind <= 0) { setArms(e, -1.0); if (dist < e.r + 1.3) hurtPlayer(1); e.atkCd = 1.1; }
    return;
  }
  setArms(e, -1.42);
  e.atkCd -= dt;
  if (dist < e.r + 0.9) { if (e.atkCd <= 0) { e.wind = 0.34; SFX.growl(); } return; }
  let sx = ux, sz = uz;
  if (e.type === "runner") { e.zt += dt * 5; const s = Math.sin(e.zt) * 0.7; sx = ux - uz * s; sz = uz + ux * s; const l = Math.hypot(sx, sz); sx /= l; sz /= l; }
  steer(e, sx, sz, e.spd, dt);
  walkAnim(e, dt, e.spd * 3);
}
/* skakajoči zombi: skok – premor – skok; rani te, če pristane ob tebi */
function aiHopper(e, dt, dist, ux, uz) {
  const ep = e.group.position;
  if (e.hop > 0) {
    e.hop -= dt; const k = 1 - Math.max(0, e.hop) / 0.38;
    ep.y = Math.sin(k * Math.PI) * 0.8;
    moveEnt(ep, e.hx * e.spd * 2.4 * dt, e.hz * e.spd * 2.4 * dt, e.r * 0.8);
    if (e.hop <= 0) { ep.y = 0; e.ht = 0.32; if (dist < e.r + 0.95) hurtPlayer(1); }
  } else {
    e.group.rotation.y = Math.atan2(ux, uz);
    e.ht -= dt;
    if (e.ht <= 0) { e.hop = 0.38; e.hx = ux; e.hz = uz; }
  }
}
/* nindža: drži razdaljo in meče zvezdice (odbiješ jih lahko s palico) */
function aiNinja(e, dt, dist, ux, uz) {
  e.group.rotation.y = Math.atan2(ux, uz);
  let mx, mz;
  if (dist < 5) { mx = -ux; mz = -uz; } else if (dist > 9) { mx = ux; mz = uz; } else { mx = -uz * e.side; mz = ux * e.side; }
  const ep = e.group.position, ox = ep.x, oz = ep.z;
  moveEnt(ep, mx * e.spd * dt, mz * e.spd * dt, e.r * 0.8);
  if (Math.hypot(ep.x - ox, ep.z - oz) < e.spd * dt * 0.3) e.side *= -1;
  e.sideT -= dt; if (e.sideT <= 0) { e.side *= -1; e.sideT = rnd(1.2, 2.5); }
  walkAnim(e, dt, 12);
  e.atkCd -= dt;
  setArms(e, e.atkCd < 0.25 ? -2.4 : 0);
  if (e.atkCd <= 0 && dist < 13) {
    const g = makeStar(); g.position.set(ep.x + ux * 0.6, 1.0, ep.z + uz * 0.6); engine.add(g);
    shots.push({ group: g, vx: ux * 9, vz: uz * 9, life: 2.2, mine: false, dmg: 1, owner: e });
    SFX.star(); e.atkCd = diff.starEvery + rnd(0, 0.8);
  }
}
/* debeluh: počasen, močan udarec po tleh (rdeč krog opozori, kam bo udaril) */
function aiBrute(e, dt, dist, ux, uz) {
  const ep = e.group.position;
  if (e.wind > 0) {
    e.wind -= dt; setArms(e, -2.9);
    if (e.wind <= 0) {
      setArms(e, -0.9); SFX.slam(); shake = Math.max(shake, 0.3);
      ringFx(e.sx, e.sz, "#ff7b3c", 0.5, 9, 0.4);
      if (Math.hypot(player.position.x - e.sx, player.position.z - e.sz) < 2.6) hurtPlayer(2);
      e.atkCd = 2.2; e.tele = null;
    }
    return;
  }
  e.group.rotation.y = Math.atan2(ux, uz);
  setArms(e, Math.sin(e.bob) * 0.3);
  e.atkCd -= dt;
  if (dist < 2.8 && e.atkCd <= 0) {
    e.wind = 0.85; e.sx = ep.x + ux * 1.5; e.sz = ep.z + uz * 1.5;
    e.tele = addTele(e.sx, e.sz, 2.5, 0.85); SFX.growl();
  } else if (dist > 1.9) { steer(e, ux, uz, e.spd, dt); walkAnim(e, dt, 5); }
}
/* zombijski cesar: udarec po tleh, nalet, klicanje pomočnikov */
function aiBoss(e, dt, dist, ux, uz) {
  const ep = e.group.position, p = player.position;
  if (e.hp < e.maxHp * (1 - 0.33 * (e.summons + 1)) && e.summons < 2) {
    e.summons++; toSpawn.push("zombie", "hopper", "zombie"); SFX.roar();
  }
  if (e.state === "chase") {
    e.group.rotation.y = Math.atan2(ux, uz); setArms(e, -1.42);
    if (dist > 2.4) { steer(e, ux, uz, e.spd, dt); walkAnim(e, dt, 6); }
    e.atkCd -= dt;
    if (e.atkCd <= 0) {
      if (dist < 4.4) {
        e.state = "slam"; e.t = 1.0; e.sx = ep.x + ux * 1.8; e.sz = ep.z + uz * 1.8;
        e.tele = addTele(e.sx, e.sz, 3.8, 1.0); SFX.growl();
      } else {
        e.state = "aim"; e.t = 0.8; e.cx = ux; e.cz = uz;
        e.tele = addTeleRect(ep.x, ep.z, Math.atan2(ux, uz), 13, 3.0, 0.8); SFX.growl();
      }
    }
  } else if (e.state === "slam") {
    e.t -= dt; setArms(e, -2.9);
    if (e.t <= 0) {
      setArms(e, -0.9); SFX.slam(); shake = Math.max(shake, 0.45);
      ringFx(e.sx, e.sz, "#b23bd8", 0.6, 11, 0.45);
      if (Math.hypot(p.x - e.sx, p.z - e.sz) < 3.9) hurtPlayer(2);
      e.state = "rest"; e.t = 0.9; e.tele = null;
    }
  } else if (e.state === "aim") {
    e.t -= dt; e.group.rotation.x = -0.25;
    if (e.t <= 0) { e.state = "charge"; e.t = 0.8; e.tele = null; e.group.rotation.x = 0.3; SFX.roar(); }
  } else if (e.state === "charge") {
    e.t -= dt;
    moveEnt(ep, e.cx * 15 * dt, e.cz * 15 * dt, e.r * 0.8);
    if (dist < e.r + 0.7) hurtPlayer(2);
    if (e.t <= 0) { e.state = "rest"; e.t = 1.2; e.group.rotation.x = 0; }
  } else {   // rest — počiva (takrat ga najlažje zadeneš)
    e.t -= dt; setArms(e, -0.3);
    if (e.t <= 0) { e.state = "chase"; e.atkCd = rnd(1.1, 2.0); }
  }
}

/* ===========================================================
   JUNAK: udarci s palico, vrtinec, škoda
   =========================================================== */
function facingVec() { const f = engine.facing || 0; return { x: Math.sin(f), z: Math.cos(f) }; }
function nearestEnemy(maxD) {
  const p = player.position; let best = null, bd = maxD;
  for (const e of enemies) {
    if (e.rise > 0) continue;
    const d = Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z) - e.r;
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}
function attack() {
  if (!gameOn || engine.paused || spinT > 0) return;
  if (atkCd > 0) { atkQueued = 0.18; return; }
  atkStep = (lastAtkT < 0.75 && atkStep >= 0) ? (atkStep + 1) % 3 : 0;
  lastAtkT = 0; atkQueued = 0;
  const slam = atkStep === 2;
  atkDur = slam ? 0.34 : 0.24; atkAnim = atkDur; atkCd = slam ? 0.5 : 0.27;
  // samodejno se obrni proti najbližjemu napadalcu v dosegu
  const t = nearestEnemy(reach() + 1.2);
  if (t) { const p = player.position; engine.facing = Math.atan2(t.group.position.x - p.x, t.group.position.z - p.z); player.rotation.y = engine.facing; }
  const f = facingVec(); moveEnt(player.position, f.x * 0.4, f.z * 0.4, engine.radius);
  pendingHit = { t: atkDur * 0.4, step: atkStep };
  if (slam) SFX.swingBig(); else SFX.swing();
}
function resolveHit(step) {
  const slam = step === 2, f = facingVec(), p = player.position, R = reach() + (slam ? 0.5 : 0);
  const dmg = (1 + (up.dmg || 0)) * (slam ? 2 : 1);
  let n = 0;
  for (const e of enemies.slice()) {
    if (e.rise > 0 || e.dead) continue;
    const dx = e.group.position.x - p.x, dz = e.group.position.z - p.z, d = Math.hypot(dx, dz) || 1;
    if (d > R + e.r) continue;
    const dot = (dx / d) * f.x + (dz / d) * f.z;
    if (dot > (slam ? 0.3 : -0.05) || d < e.r + 0.9) { hitEnemy(e, dmg, slam ? 9 : 4.5, dx / d, dz / d, slam ? "#ffd23b" : "#ffffff"); n++; }
  }
  for (const s of shots) if (!s.mine && Math.hypot(s.group.position.x - p.x, s.group.position.z - p.z) < R + 0.5) deflect(s);
  arcFx(engine.facing, R, slam ? 1.3 : 2.9, slam ? "#ffd23b" : "#ffffff");
  if (slam) {
    ringFx(p.x + f.x * 2.2, p.z + f.z * 2.2, "#ffd23b", 0.4, 8, 0.35);
    SFX.slam(); shake = Math.max(shake, 0.22);
  }
  if (n) { freeze = slam ? 0.07 : 0.035; shake = Math.max(shake, slam ? 0.3 : 0.1); }
}
function spin() {
  if (!gameOn || engine.paused || spinT > 0) return;
  if (chi < SPIN_COST) { if (noChiT <= 0) { noChiT = 1.5; SFX.empty(); showBanner("☯", T.noChi, 1200); } return; }
  chi -= SPIN_COST; spinT = 0.5; spinHit = 0.1; atkAnim = 0; pendingHit = null; SFX.spin();
}
function resolveSpin() {
  const p = player.position, R = 3.6 + 0.7 * (up.spin || 0), dmg = 3 + (up.dmg || 0) + (up.spin || 0);
  let n = 0;
  for (const e of enemies.slice()) {
    if (e.rise > 0 || e.dead) continue;
    const dx = e.group.position.x - p.x, dz = e.group.position.z - p.z, d = Math.hypot(dx, dz) || 1;
    if (d < R + e.r) { hitEnemy(e, dmg, 11, dx / d, dz / d, "#ffd23b"); n++; }
  }
  for (const s of shots) if (!s.mine && Math.hypot(s.group.position.x - p.x, s.group.position.z - p.z) < R + 0.5) deflect(s);
  ringFx(p.x, p.z, "#ffd23b", 0.5, R * 4.2, 0.4, 0.9);
  ringFx(p.x, p.z, "#ffffff", 0.3, R * 4.2, 0.3, 0.5);
  shake = Math.max(shake, 0.3); if (n) freeze = 0.06;
}
function deflect(s) {
  const sp = s.group.position;
  let tgt = s.owner && !s.owner.dead ? s.owner : null;
  if (!tgt) { let bd = 1e9; for (const e of enemies) { const d = Math.hypot(e.group.position.x - sp.x, e.group.position.z - sp.z); if (d < bd) { bd = d; tgt = e; } } }
  let dx = -s.vx, dz = -s.vz;
  if (tgt) { dx = tgt.group.position.x - sp.x; dz = tgt.group.position.z - sp.z; }
  const d = Math.hypot(dx, dz) || 1;
  s.vx = dx / d * 17; s.vz = dz / d * 17; s.mine = true; s.dmg = 3 + (up.dmg || 0); s.life = 2;
  s.group.traverse((m) => { if (m.isMesh) m.material.color.set("#ffd23b"); });
  SFX.deflect();
}
function hitEnemy(e, dmg, kb, nx, nz, col) {
  if (e.dead) return;
  e.hp -= dmg; e.flash = 0.1; setFlash(e, true);
  e.kvx = nx * kb * e.kb; e.kvz = nz * kb * e.kb;
  if (e.stunT) { e.stun = e.stunT; if (e.type !== "brute") e.wind = 0; }
  if (e.hop > 0) { e.hop = 0; e.group.position.y = 0; e.ht = 0.4; }
  combo++; comboT = 2.6; if (combo > maxCombo) maxCombo = combo;
  chi = Math.min(100, chi + 6 * (1 + 0.5 * (up.chi || 0)));
  popNum(e.group.position, dmg, col);
  if (up.fire && !e.burn) e.burn = { t: 0.45, n: up.fire };
  SFX.hit();
  if (e.hp <= 0) killEnemy(e); else if (e.type === "boss") updateHud();
}
function killEnemy(e) {
  if (e.dead) return;
  e.dead = true;
  const i = enemies.indexOf(e); if (i >= 0) enemies.splice(i, 1);
  setFlash(e, false);
  if (e.tele) e.tele.life = 0;
  const pos = e.group.position;
  corpses.push({ group: e.group, t: 0.5 });
  ringFx(pos.x, pos.z, e.type === "boss" ? "#b23bd8" : "#9be07a", 0.3, e.type === "boss" ? 16 : 8, 0.45, 0.5);
  SFX.die();
  const n = e.coins + (combo >= 10 ? 1 : 0);
  for (let k = 0; k < n; k++) {
    if (pickups.length > 70) { coins++; continue; }
    const g = makeCoin(); g.position.set(pos.x, 0, pos.z); engine.add(g);
    const a = rnd(0, TAU), v = rnd(2, 5);
    pickups.push({ group: g, kind: "coin", vx: Math.cos(a) * v, vz: Math.sin(a) * v, life: 25 });
  }
  if (e.type !== "boss" && lives < maxLives && Math.random() < 0.1) {
    const g = makeHeart(); g.position.set(pos.x, 0, pos.z); engine.add(g);
    pickups.push({ group: g, kind: "heart", vx: 0, vz: 0, life: 18 });
  }
  if (e.type === "boss") {
    toSpawn.length = 0; shake = 0.7; SFX.roar();
    for (const o of enemies.slice()) killEnemy(o);
  }
  updateHud();
}
function hurtPlayer(dmg) {
  if (invuln > 0 || spinT > 0 || !gameOn) return;
  lives -= dmg; invuln = 1.0; shake = Math.max(shake, 0.35); combo = 0; SFX.hurt(); updateHud();
  if (lives <= 0) gameOver();
}

/* ---------- učinki ---------- */
function ringFx(x, z, color, r0, grow, life, y = 0.15) {
  const m = glow(new THREE.TorusGeometry(r0, 0.09, 8, 28), color); m.material.transparent = true;
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); engine.add(m);
  fx.push({ group: m, mat: m.material, life, max: life, grow, op: 1 });
}
function arcFx(facing, R, span, color) {
  const g = new THREE.Group(), p = player.position;
  g.position.set(p.x, 1.05, p.z); g.rotation.y = facing;
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false });
  const m = new THREE.Mesh(new THREE.RingGeometry(R * 0.5, R, 20, 1, -Math.PI / 2 - span / 2, span), mat);
  m.rotation.x = -Math.PI / 2; g.add(m); engine.add(g);
  fx.push({ group: g, mat, life: 0.16, max: 0.16, grow: 0, op: 0.6 });
}
function addTele(x, z, r, dur) {
  const g = new THREE.Group(); g.position.set(x, 0.05, z);
  const ring = glow(new THREE.RingGeometry(r - 0.14, r, 40), "#ff3b3b"); ring.rotation.x = -Math.PI / 2; g.add(ring);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ color: "#ff3b3b", transparent: true, opacity: 0.35, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2; disc.position.y = 0.01; disc.scale.setScalar(0.05); g.add(disc);
  engine.add(g);
  const t = { group: g, inner: disc, life: dur, max: dur, rect: false }; teles.push(t); return t;
}
function addTeleRect(x, z, ang, len, wid, dur) {
  const g = new THREE.Group(); g.position.set(x, 0.05, z); g.rotation.y = ang;
  const mk = (op) => {
    const geo = new THREE.PlaneGeometry(wid, len); geo.translate(0, len / 2, 0);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: "#ff3b3b", transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false }));
    m.rotation.x = Math.PI / 2; return m;
  };
  g.add(mk(0.16)); const inner = mk(0.3); inner.position.y = 0.01; inner.scale.y = 0.05; g.add(inner);
  engine.add(g);
  const t = { group: g, inner, life: dur, max: dur, rect: true }; teles.push(t); return t;
}
const numTex = {};
function popNum(pos, n, color) {
  if (nums.length > 24) return;
  const key = n + color;
  if (!numTex[key]) {
    const c = document.createElement("canvas"); c.width = 128; c.height = 64;
    const x = c.getContext("2d"); x.font = '800 46px "Baloo 2", sans-serif'; x.textAlign = "center"; x.textBaseline = "middle";
    x.lineWidth = 9; x.strokeStyle = "#1a1a1a"; x.strokeText(String(n), 64, 34); x.fillStyle = color; x.fillText(String(n), 64, 34);
    numTex[key] = new THREE.CanvasTexture(c);
  }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: numTex[key], transparent: true, depthTest: false }));
  const big = color !== "#ffffff";
  sp.scale.set(big ? 2.0 : 1.5, big ? 1.0 : 0.75, 1);
  sp.position.set(pos.x + rnd(-0.3, 0.3), 2.4, pos.z + rnd(-0.2, 0.2)); sp.renderOrder = 10;
  engine.add(sp);
  nums.push({ group: sp, life: 0.6 });
}

/* ===========================================================
   ZAKLJUČEK
   =========================================================== */
function playAgain() { SFX.click(); clearArrays(); hideScreen(); showDiffSelect(); }
function statsHtml(score) {
  const best = loadBest(), isBest = score > best;
  if (isBest) saveBest(score);
  return '<div class="mp-stats">🪙 ' + T.coins + ": <b>" + score + "</b><br>🔥 " + T.maxCombo + ": <b>×" + maxCombo + "</b><br>" +
    (isBest ? "<b style='color:#c8322b'>" + T.newBest + "</b>" : "🏆 " + T.best + ": <b>" + best + "</b>") + "</div>";
}
function gameOver() {
  gameOn = false; engine.paused = true; updateHud(); SFX.over(); Music.setMood("explore");
  const card = showScreen('<div class="mp-h">' + T.over + '</div><div class="mp-sub">' + T.overSub + " " + (waveIdx + 1) + "/" + WAVES.length + ".</div>" + statsHtml(coins));
  btn(card, T.again, playAgain);
}
function win() {
  gameOn = false; engine.paused = true; updateHud(); SFX.win(); Music.setMood("explore");
  const score = coins + lives * 10;
  const card = showScreen('<div style="font-size:48px">🏆🥋</div><div class="mp-h">' + T.win + '</div><div class="mp-sub">' + T.winSub + "</div>" + statsHtml(score));
  btn(card, T.again, playAgain);
}

/* ===========================================================
   GLAVNA ZANKA (fiksni korak 60 Hz)
   =========================================================== */
let lastPX = 0, lastPZ = 0;
const REST = new THREE.Vector3(0.36, 1.0, 0.15);
function poseHero() {
  if (!rig) return;
  const u = rig.userData, st = u.staff;
  if (spinT > 0) {
    st.position.set(0, 1.2, 0.1); st.rotation.x = 0.03; st.rotation.y = Math.PI / 2;
  } else if (atkAnim > 0) {
    const k = ease(1 - atkAnim / atkDur);
    st.position.set(0, 1.22, 0.22);
    if (atkStep === 2) { st.rotation.y = 0; st.rotation.x = lerp(-2.3, 0.32, k); }
    else { st.rotation.x = -0.1; st.rotation.y = (atkStep === 0 ? 1 : -1) * lerp(1.5, -1.5, k); }
  } else {
    st.position.lerp(REST, 0.25);
    st.rotation.x = lerp(st.rotation.x, -1.25, 0.25); st.rotation.y = lerp(st.rotation.y, 0, 0.25);
  }
  u.arms[1].rotation.x = (atkAnim > 0 || spinT > 0) ? -1.3 : -0.5;
  const moving = Math.hypot(player.position.x - lastPX, player.position.z - lastPZ) > 0.01;
  lastPX = player.position.x; lastPZ = player.position.z;
  if (moving) walkT += 0.25;
  const sw = moving ? Math.sin(walkT) * 0.6 : 0;
  u.legs[0].rotation.x = sw; u.legs[1].rotation.x = -sw; u.arms[0].rotation.x = -sw * 0.8;
}
function prune(arr) { for (let i = arr.length - 1; i >= 0; i--) if (arr[i].dead) { kill3d(arr[i].group); arr.splice(i, 1); } }

let stepErrors = 0;
engine.onStep = (dt) => {
  try { gameStep(dt); }
  catch (err) { if (stepErrors++ < 3) console.error("mojster-palice:", err); }
};
function gameStep(dt) {
  const now = performance.now();
  stepAmbient(now);
  if (player) poseHero();
  if (!gameOn || engine.paused) return;
  if (freeze > 0) { freeze -= dt; engine.speed = 0; return; }

  const p = player.position;
  // časovniki
  if (atkCd > 0) atkCd -= dt;
  if (atkAnim > 0) atkAnim -= dt;
  if (atkQueued > 0) atkQueued -= dt;
  if (noChiT > 0) noChiT -= dt;
  lastAtkT += dt;
  if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
  chi = Math.min(100, chi + 2.5 * dt);
  if (invuln > 0) { invuln -= dt; player.visible = (Math.floor(invuln * 12) % 2 === 0); } else player.visible = true;
  if (pendingHit) { pendingHit.t -= dt; if (pendingHit.t <= 0) { const s = pendingHit.step; pendingHit = null; resolveHit(s); } }
  if (spinT > 0) {
    spinT -= dt; rig.rotation.y += dt * 26;
    if (spinHit > 0) { spinHit -= dt; if (spinHit <= 0) resolveSpin(); }
    if (spinT <= 0) rig.rotation.y = 0;
  }
  if (!gameOn) return;

  // levo/desno obrača tudi kamero (junak teče v loku)
  camYaw -= clamp(engine.inputVector().ix, -1, 1) * 1.3 * dt;
  // tipkovnica: preslednica = udarec, M = vrtinec
  if (engine.keys[" "] || (atkQueued > 0 && atkCd <= 0)) attack();
  if (engine.keys["m"]) spin();
  engine.speed = baseSpeed() * (spinT > 0 ? 0.85 : atkAnim > 0 ? 0.4 : 1);

  // valovi
  if (waveActive) {
    if (toSpawn.length) {
      spawnTimer -= dt;
      if (spawnTimer <= 0 && enemies.length < diff.maxAlive) { spawnEnemy(toSpawn.shift()); spawnTimer = rnd(0.45, 0.95); }
    } else if (!enemies.length) {
      waveActive = false; waveClearT = 1.5;
      if (waveIdx < WAVES.length - 1) showBanner("", T.waveClear, 1300);
    }
  } else if (waveClearT > 0) { waveClearT -= dt; if (waveClearT <= 0) { afterWave(); return; } }

  // napadalci
  for (const e of enemies.slice()) if (!e.dead) stepEnemy(e, dt);
  for (let i = 0; i < enemies.length; i++) for (let j = i + 1; j < enemies.length; j++) {
    const a = enemies[i], b = enemies[j]; if (a.rise > 0 || b.rise > 0) continue;
    const dx = b.group.position.x - a.group.position.x, dz = b.group.position.z - a.group.position.z, d = Math.hypot(dx, dz) || 0.01;
    const min = (a.r + b.r) * 0.9;
    if (d < min) {
      const push = (min - d) / 2, nx = dx / d, nz = dz / d;
      if (a.type !== "boss") moveEnt(a.group.position, -nx * push, -nz * push, a.r * 0.8);
      if (b.type !== "boss") moveEnt(b.group.position, nx * push, nz * push, b.r * 0.8);
    }
  }
  if (!gameOn) return;

  // zvezdice
  for (const s of shots) {
    const g = s.group;
    g.position.x += s.vx * dt; g.position.z += s.vz * dt; g.rotation.y += dt * 18; s.life -= dt;
    if (s.life <= 0 || solid(g.position.x, g.position.z)) { s.dead = true; continue; }
    if (s.mine) {
      for (const e of enemies) if (e.rise <= 0 && Math.hypot(g.position.x - e.group.position.x, g.position.z - e.group.position.z) < e.r + 0.35) {
        const d = Math.hypot(s.vx, s.vz) || 1; hitEnemy(e, s.dmg, 4, s.vx / d, s.vz / d, "#ffd23b"); s.dead = true; break;
      }
    } else if (Math.hypot(g.position.x - p.x, g.position.z - p.z) < 0.65) {
      if (spinT > 0) deflect(s); else { hurtPlayer(1); s.dead = true; }
    }
  }
  prune(shots);
  if (!gameOn) return;

  // pobiranje (kovanci priletijo k tebi)
  for (const pk of pickups) {
    const g = pk.group; g.rotation.y += 0.09; pk.life -= dt;
    if (pk.life <= 0) { pk.dead = true; continue; }
    if (pk.vx || pk.vz) { moveEnt(g.position, pk.vx * dt, pk.vz * dt, 0.2); const k = Math.pow(0.02, dt); pk.vx *= k; pk.vz *= k; }
    const dx = p.x - g.position.x, dz = p.z - g.position.z, d = Math.hypot(dx, dz) || 1;
    if (d < 3.2) { g.position.x += dx / d * 12 * dt; g.position.z += dz / d * 12 * dt; }
    if (d < 0.8) {
      if (pk.kind === "heart") { if (lives < maxLives) lives++; SFX.heal(); } else { coins++; SFX.coin(); }
      pk.dead = true; updateHud();
    }
  }
  prune(pickups);

  // opozorilni krogi, učinki, številke, padli napadalci
  for (const t of teles) {
    t.life -= dt; const k = Math.min(1, 1 - t.life / t.max);
    if (t.rect) t.inner.scale.y = Math.max(0.05, k); else t.inner.scale.setScalar(Math.max(0.05, k));
    if (t.life <= 0) t.dead = true;
  }
  prune(teles);
  for (const f of fx) {
    f.life -= dt; const s = 1 + (f.max - f.life) * f.grow; f.group.scale.set(s, s, s);
    f.mat.opacity = Math.max(0, f.life / f.max) * f.op; if (f.life <= 0) f.dead = true;
  }
  prune(fx);
  for (const n of nums) { n.life -= dt; n.group.position.y += dt * 2.2; n.group.material.opacity = Math.min(1, n.life / 0.25); if (n.life <= 0) n.dead = true; }
  prune(nums);
  for (const c of corpses) {
    c.t -= dt; const k = 1 - Math.max(0, c.t) / 0.5;
    c.group.rotation.x = -k * 1.5; c.group.position.y = -k * 0.3;
    if (k > 0.7) c.group.scale.multiplyScalar(0.9);
    if (c.t <= 0) c.dead = true;
  }
  prune(corpses);

  // tresenje zaslona
  if (shake > 0) shake -= dt;
  updateLive();
}

/* če telefon grafiki vzame kontekst (premalo pomnilnika ipd.), povej to namesto prazne bele slike */
let ctxLost = false, ctxOwnScreen = false;
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault(); ctxLost = true;
  ctxOwnScreen = !overlay.classList.contains("show");   // če je že odprt kak zaslon (npr. izbira izboljšave), ga pusti
  if (!ctxOwnScreen) return;
  engine.paused = true;
  const card = showScreen('<div style="font-size:44px">😵</div><div class="mp-msg">' + T.gfxLost + "</div>");
  btn(card, T.reload, () => location.reload());
});
canvas.addEventListener("webglcontextrestored", () => {
  if (!ctxLost) return; ctxLost = false;
  if (ctxOwnScreen) { hideScreen(); engine.paused = false; }
});

/* ---------- zagon ---------- */
buildWorld(0); buildPlayer();
engine.start();
const COVER = new URLSearchParams(location.search).has("cover");
if (COVER) coverShot(); else showIntro();

/* naslovnica: postavljen prizor iz tempeljske stopnje (…/mojster-palice.html?cover) */
function coverShot() {
  document.body.classList.add("mp-cover");
  hideScreen(); diff = DIFFS[1]; up = { fire: 1 }; stageIdx = 1; buildWorld(1); buildPlayer();
  player.position.set(4.6, 0, 1); camYaw = 0.5; engine.facing = Math.PI + 0.1; player.rotation.y = engine.facing;
  const place = [["zombie", 3.2, -1.4], ["zombie", 6.2, -2.4], ["hopper", 1.2, -3.2], ["runner", 7.4, -0.4], ["ninja", -2, -8], ["brute", 4.2, -6.4], ["hopper", 8.4, -5.4], ["zombie", 0.4, -0.2]];
  for (const [t, x, z] of place) {
    spawnEnemy(t); const e = enemies[enemies.length - 1];
    e.rise = 0; e.group.position.set(x, 0, z); e.group.rotation.y = Math.atan2(player.position.x - x, player.position.z - z);
  }
  fx.forEach((f) => kill3d(f.group)); fx.length = 0;
  atkStep = 0; atkDur = 0.24; atkAnim = 0.11;
  arcFx(engine.facing, 3.2, 2.9, "#ffffff");
  engine.setPlayer(player); engine.paused = true; gameOn = false;
}

/* ===========================================================
   MOBILNE KONTROLE: joystick = premik, gumba = udarec + vrtinec
   =========================================================== */
if (window.azvRegisterControls) {
  window.azvRegisterControls({
    primary: () => attack(),
    secondary: () => spin(),
    primaryLabel: "👊",
    secondaryLabel: "🌀",
    axis: "both",
  });
}

/* ob preklopu celozaslonskega zanesljivo osveži velikost platna */
(function () {
  const ping = () => [80, 350, 700].forEach((d) => setTimeout(() => window.dispatchEvent(new Event("resize")), d));
  document.querySelectorAll(".fs-enter, .fs-exit").forEach((b) => b.addEventListener("click", ping));
})();
