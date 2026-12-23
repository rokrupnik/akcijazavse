/* ===========================================================
   ANDREJEV DNEVNIK ŽIVALI — savana: zebra, žirafa, slon, gazela,
   levinja, krokodil, hijena, jastreb. Modeli so iz Lačnega levčka;
   tu dobijo mirne drže za opazovanje, mladičke in drobne dodatke.
   =========================================================== */
import { THREE, TAU, lerp, clamp, smooth, damp, V3, C, mix, n3, rng, Skin, furMat, template, make, catSkin, COAT, pulse, poseAdd as add, poseFoot as foot } from "./kit.js";
import * as L from "../levcek/animals.js";
import { repro, acting, tailTo, lieTail, BASE, bow, wag, catSleep, coarse, now, knees } from "./z-zveri.js";
const { sin, cos, max, min, abs, hypot, PI } = Math;
const { lie, sleep, graze } = BASE;
/* predloga izvirnega modela (kopija, da izvirnik ostane nedotaknjen) */
const tp = {}, from = (k, f, info) => tp[k] || (tp[k] = (() => { const t = f().userData.T; return knees({ ...t, geo: t.geo.clone(), geoL: t.geoL.clone(), rig: undefined, info: { ...t.info, ...info } }); })());
const mk = (id, t, s, r, h, len, young) => make(id, t, s, { r: r * s, h: h * s, len: len * s, young: !!young });

/* ---------- drže kopitarjev ---------- */
/* spanje leže: glava zvita k boku */
const foldSleep = (k = 1) => (q, t, I) => { lie(q, t, I); const br = sin(t * 1.4); add({ y: 0.01 * br, gnd: 1, ghd: 0.12, cyaw: 0.5, hyaw: 2.0 * k, hroll: 0.2, lid: 1.4, ear: 0.3, sp: 0.01 * br }); };
const ungCare = (q, t) => { const c = sin(t * 1.5); add({ gnd: 0.42, ghd: 0.1 + 0.08 * c, hyaw: 0.4 + 0.18 * sin(t * 0.8), hroll: 0.16 * c, lid: 0.5, jaw: 0.12 + 0.1 * sin(t * 7), ear: 0.05 }); foot(0, 0, -0.1); foot(1, 0, 0.06); };
/* vesel poskok zebre: brcne z zadnjimi nogami, nato se požene s sprednjimi */
const prance = (q, t) => { const c = (t * 0.42) % 1, k = pulse(c, 0.08, 0.2, 0.3, 0.44), r = pulse(c, 0.52, 0.66, 0.76, 0.92); add({ y: 0.08 * k + 0.02 * r, pit: -0.3 * k + 0.36 * r, pel: -0.08 * k, nk: 0.12 * k - 0.05 * r, hd: 0.1 * k, hyaw: 0.25 * sin(t * 2.1), hroll: 0.2 * sin(t * 2.7), jaw: 0.25 * (k + r), ear: 0.25 * k, tp: -0.7 * k - 0.4 * r }); foot(2, 0.48 * k, 0.42 * k, -0.9 * k, -0.8 * k); foot(3, 0.4 * k, 0.5 * k, -0.9 * k, -0.8 * k); foot(0, 0.02 * k + 0.4 * r, -0.12 * r - 0.06 * k, -1.2 * r, -1.5 * r, 0.03 * r); foot(1, 0.02 * k + 0.33 * r, -0.2 * r - 0.06 * k, -1.0 * r, -1.3 * r, -0.03 * r); };
/* gazelin skok: vse štiri noge iztegnjene, hrbet usločen */
const pronk = () => { const a = now().A, v = a ? clamp(a.vy / 4, -1, 1) : 0, k = a ? a.air : 0, g = 1 - k; add({ y: -0.1 * g, pel: -0.1 * k, sp: 0.08 * k, ch: 0.08 * k, nk: 0.16 * k, hd: -0.18 * k, tp: -0.9 * k, ear: -0.4 * k }); for (let i = 0; i < 4; i++) foot(i, 0.03 * k, (i < 2 ? 0.06 : -0.05) * k * (1 + v * 0.6), -0.18 * k, -0.35 * k); };

/* ---------- žirafa ---------- */
const giraffePose = {
  eat(q, t) { const c = sin(t * 5.2), g = sin(t * 0.55); add({ y: 0.012, pit: 0.05, nk: 0.16 + 0.03 * g, hd: 0.42 + 0.06 * sin(t * 1.1), hyaw: 0.32 * g, hroll: 0.12 * sin(t * 0.8), jaw: 0.4 + 0.35 * c, lid: 0.15, ear: 0.05 }); },
  /* razkorači sprednje noge in se spusti do vode */
  drink(q, t) { const c = sin(t * 6); add({ y: -0.17, pit: -0.33, sp: -0.06, ch: -0.14, gnd: 1, ghd: -0.2 + 0.02 * c, jaw: 0.25 + 0.2 * c, lid: 0.35, ear: 0.15, tp: -0.1 }); foot(0, -0.17, -0.18, 0.15, 0, 0.62); foot(1, -0.17, -0.18, 0.15, 0, -0.62); foot(2, 0, -0.06, 0, 0, 0.06); foot(3, 0, -0.06, 0, 0, -0.06); },
  watch(q, t) { const l = sin(t * 0.42) + 0.3 * sin(t * 1.1); add({ nk: 0.13, hd: -0.12, hyaw: 1.25 * clamp(l * 1.3, -1, 1), ear: -0.7 + 0.35 * sin(t * 2.1), lid: -0.1 }); },
};
/* temno moder jezik, ki seže po liste */
function tongue(m) {
  const B = m.userData.B, T = m.userData.T, j = T.bs[T.bi.jaw], g = new THREE.CapsuleGeometry(0.021, 0.3, 4, 8); g.rotateX(PI / 2); g.translate(0, 0, -0.15); g.scale(1.3, 0.55, 1); const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: "#3b3550", roughness: 0.35 })); o.position.set(0, 3.955 - j.y, -1.52 - j.z); o.rotation.x = -0.42; o.castShadow = true; o.visible = false; B.jaw.add(o); m.userData.tongue = o; return m;
}
const giraffeAfter = (m, s, dt, A, w) => { const B = m.userData.B, dk = w("drink"); if (dk > 0.01) { const n = [1, 2, 3].map((i) => B["nk" + i].rotation), q = n[0].x + n[1].x + n[2].x; n.forEach((r, i) => { r.x = lerp(r.x, q * [0.86, 0.09, 0.05][i], dk); }); } const o = m.userData.tongue; if (!o) return; const e = w("eat"), d = w("drink"), k = e * (0.35 + 0.65 * max(0, sin(A.t * 2.6))) + d * 0.35 * (0.5 + 0.5 * sin(A.t * 6)); o.visible = k > 0.03; o.scale.set(1, 1, max(k, 0.01) * 1.15); o.rotation.x = -0.42 + 0.75 * e * max(0, sin(A.t * 2.6 - 0.6)); o.rotation.y = 0.35 * e * sin(A.t * 1.3); };

/* ---------- slon: rilec dela po svoje pri vsakem opravilu ---------- */
const elePose = {
  call(q, t) { const o = 0.5 + 0.5 * sin(t * 1.5); add({ pit: 0.05, nk: 0.16, hd: 0.24 + 0.05 * o, jaw: 1.1 + 0.3 * o, ear: 0.3 + 0.4 * sin(t * 4.2), lid: 0.35, tp: -0.7 }); foot(1, 0.1 * o, -0.1, -0.5 * o, -0.3 * o); },
  drink(q, t) { const u = eleU(t); add({ y: -0.02, pit: -0.05, nk: -0.05 + 0.14 * u, hd: -0.08 + 0.26 * u, jaw: 1.5 * u, lid: 0.3 + 0.3 * u, ear: 0.25 * sin(t * 1.3) }); foot(0, 0, -0.1); foot(1, 0, 0.05); },
  eat(q, t) { const u = eleU(t); add({ pit: -0.02, nk: -0.03 + 0.12 * u, hd: -0.05 + 0.22 * u, jaw: 1.3 * u + 0.3 * abs(sin(t * 5)) * (1 - u), lid: 0.2, ear: 0.4 * sin(t * 1.7) }); foot(0, 0, -0.1); foot(1, 0, 0.05); },
  care(q, t) { add({ nk: -0.12, hd: -0.1, hyaw: 0.12 * sin(t * 0.7), lid: 0.55, ear: 0.45 * sin(t * 1.3) }); foot(1, 0, -0.07); },
};
/* 0 = rilec spodaj, 1 = konica v ustih */
const eleU = (t) => { const c = (t * 0.19) % 1; return pulse(c, 0.34, 0.5, 0.8, 0.95); };
const TRUNK = { call: (t) => [1.15, 0.42, 0.3, 0.32 + 0.1 * sin(t * 3), 0.42 + 0.16 * sin(t * 3 - 0.8)], care: (t) => [0.42, 0.24, 0.14, -0.1 + 0.12 * sin(t * 1.6), -0.35 + 0.35 * sin(t * 1.6 - 0.7)] };
const down = (t, k) => [0.16, 0.02, -0.05 + 0.05 * sin(t * 2), 0.1 + 0.05 * sin(t * 2.4), k * (0.35 + 0.15 * sin(t * 3))], up = [0.62, -0.62, -1.12, -1.2, -0.75];
function eleAfter(m, s, dt, A, w) {
  const B = m.userData.B, t = A.t, u = eleU(t), g = m.userData.grass; for (let i = 0; i < 5; i++) { const b = B["k" + (i + 1)]; let x = b.rotation.x; const go = (k, v) => { x = lerp(x, v, w(k)); }; for (const k in TRUNK) go(k, TRUNK[k](t)[i]); const mid = 0.25 * sin(PI * u) * (i < 2 ? 1 : -0.3); go("drink", lerp(down(t, 0.4)[i], up[i] * (m.userData.young ? 0.92 : 1), u) + mid); go("eat", lerp(down(t, -1.3)[i], up[i] * (m.userData.young ? 0.92 : 1), u) + mid); b.rotation.x = x; const sw = w("care") * 0.22 * sin(t * 1.1 - i * 0.4) + w("eat") * (1 - u) * 0.16 * sin(t * 2.6 - i * 0.5); b.rotation.y += sw; }
  if (g) { const c = (t * 0.19) % 1, k = w("eat") * smooth(0.2, 0.3, c) * (1 - smooth(0.72, 0.8, c)); g.visible = k > 0.02; g.scale.setScalar(max(k, 0.01)); }
}
/* šop trave v konici rilca */
function grass(m) {
  const T = m.userData.T, k = T.bs[T.bi.k5], R = rng(7), P = [], I = []; for (let i = 0; i < 34; i++) { const a = R() * TAU, r = R() * 0.05, l = 0.3 + R() * 0.32, x = cos(a) * r, z = sin(a) * r, dx = cos(a) * (0.08 + R() * 0.16), dz = sin(a) * (0.08 + R() * 0.16), b = P.length / 3; P.push(x - 0.011, 0.1, z, x + 0.011, 0.1, z, x + dx * 0.5 - 0.009, -l * 0.55, z + dz * 0.5, x + dx * 0.5 + 0.009, -l * 0.55, z + dz * 0.5, x + dx, -l, z + dz); I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3, b + 2, b + 4, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: "#8fa045", side: 2, roughness: 0.8 })); o.castShadow = true; o.visible = false; const e = m.userData.young ? [0, 0.3, -1.9] : [0, 0.24, -2.24]; o.position.set(0, -0.2, -0.08); if (m.userData.young) o.scale.setScalar(0.7); B5(m).add(o); m.userData.grass = o; return m;
}
const B5 = (m) => m.userData.B.k5;

/* ---------- levinja, hijena ---------- */
/* rjovenje: glava se spusti in nato dvigne z odprtim gobcem */
const roar = (q, t) => { const c = (t * 0.26) % 1, a = pulse(c, 0.02, 0.12, 0.16, 0.26), b = pulse(c, 0.14, 0.26, 0.72, 0.9), k = sin(t * 38) * 0.014 * b; add({ y: -0.03 * b, nk: 0.18 * a + 0.04 * b, hd: -0.12 * a + 0.36 * b + k, jaw: 0.12 * a + 1.25 * b + 0.12 * b * sin(t * 3), ear: 0.6 * b, lid: 0.5 * b, hroll: k, ch: 0.05 * b, tp: -0.3 * b }); foot(0, 0, -0.1, 0, 0, 0.05); };
/* hihitanje: glava poskakuje, gobec se hitro odpira */
const giggle = (q, t) => { const c = (t * 0.4) % 1, o = pulse(c, 0.04, 0.12, 0.74, 0.86), h = abs(sin(t * 9.5)); add({ y: -0.03 * o + 0.015 * o * h, nk: 0.05 - 0.12 * o + 0.09 * h * o, hd: 0.12 * o + 0.14 * h * o, hroll: 0.22 * sin(t * 1.9) * o, hyaw: 0.2 * sin(t * 1.1), jaw: (0.35 + 0.65 * h) * o, tng: 0.3 * o, ear: 0.35 * h * o - 0.2, lid: 0.35 * o, tp: -0.6 * o, roll: 0.025 * sin(t * 19) * o }); };
const licks = (q, t) => { const l = sin(t * 5.5), g = sin(t * 0.8); add({ y: -0.05, pit: -0.04, gnd: 0.6, ghd: 0.2 + 0.16 * l, hyaw: 0.22 * g, hroll: 0.22 + 0.08 * l, lid: 0.65, jaw: 0.24 + 0.12 * l, tng: 0.9 + 0.7 * l, ear: 0.1 }); foot(0, 0, -0.12); foot(1, 0, 0.05); };
Object.assign(COAT, {
  dlevinja: { top: "#b9803f", side: "#d3a062", low: "#f5e4c2", face: "#f8e9cc", dark: "#6a4322", tip: "#3b2212", ear: "#4a3020", eye: "#d9a02c", eye2: "#6b3d08", nose: "#a05a50" },
  dlevcek: { top: "#c08848", side: "#dba968", low: "#fbe9c8", face: "#fdeed2", dark: "#7a4d28", tip: "#4a2c18", ear: "#5a3c26", eye: "#8a6a3a", eye2: "#3c2610", nose: "#c4756c", spot: "#a06a36" },
});

/* ---------- krokodil: maha telo samo po svoje; drže dodamo na kosti ---------- */
function crocAfter(m, s, dt, A, w) {
  const B = m.userData.B, t = A.t, b = w("bask"), z = w("sleep"), o = w("show"), r = max(b, z), on = max(r, o), br = sin(t * 0.9);
  /* leži: trebuh na tleh, noge na strani, rep v loku */
  B.root.position.y += -0.035 * on + 0.006 * br * on; for (let i = 1; i <= 5; i++) B["t" + i].rotation.y = lerp(B["t" + i].rotation.y, 0.17 + 0.02 * sin(t * 0.5 - i), on * 0.9); B.chest.rotation.y += -0.08 * on; B.nk1.rotation.y += -0.1 * r;
  for (const S of [1, -1]) { const n = S > 0 ? "R" : "L"; B["fA" + n].rotation.y += S * -0.35 * on; B["fC" + n].rotation.y += S * -0.25 * on; B["hA" + n].rotation.y += S * -0.45 * on; B["hC" + n].rotation.y += S * -0.4 * on; }
  /* zeha s široko odprtim gobcem */
  const j = o * (0.86 + 0.1 * sin(t * 0.7)); B.nk1.rotation.x += 0.12 * j; B.head.rotation.x += 0.52 * j - 0.02 * z; B.jaw.rotation.x += -0.86 * j;
  /* sončenje: dvignjena glava, priprte oči; spanje: glava na tleh, zaprte */
  B.nk1.rotation.x += 0.1 * b - 0.05 * z; B.head.rotation.x += 0.06 * b; B.jaw.rotation.x = lerp(B.jaw.rotation.x, 0, z) - 0.12 * b * (0.6 + 0.4 * sin(t * 0.6));
  const cl = max(z, 0.62 * b); if (cl > 0.01) for (const n of ["R", "L"]) { const e = m.userData.T.eyes[n]; _q.setFromAxisAngle(_v.set(-e[1], 0, e[0]).normalize(), lerp(0.55, -0.9, cl)); B["lid" + n].quaternion.slerp(_q, on); }
}
const _q = new THREE.Quaternion(), _v = V3();

/* ---------- jastreb ---------- */
/* noge s kremplji: v letu spravljene pod rep, na tleh stoji */
let legG = null; const legM = new THREE.MeshStandardMaterial({ color: "#a59a88", roughness: 0.7 }), pantM = new THREE.MeshStandardMaterial({ color: "#5d4833", roughness: 0.95 });
function legs(m) {
  if (!legG) { const cy = (a, b, r0, r1) => { const A = V3(...a), Bb = V3(...b), d = Bb.clone().sub(A), g = new THREE.CylinderGeometry(r1, r0, d.length(), 8, 1); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.clone().normalize())); const c = A.clone().add(Bb).multiplyScalar(0.5); g.translate(c.x, c.y, c.z); return g; };
    const join = (L) => { const g = new THREE.BufferGeometry(), P = [], N = [], I = []; for (const q of L) { const b = P.length / 3; P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); for (const i of q.index.array) I.push(b + i); } g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; };
    const toes = []; for (const a of [-0.5, 0, 0.5, PI]) { const l = a === PI ? 0.05 : 0.085, d = [sin(a), -cos(a)]; toes.push(cy([0, -0.232, 0.01], [d[0] * l, -0.243, 0.01 + d[1] * l], 0.011, 0.008), cy([d[0] * l, -0.243, 0.01 + d[1] * l], [d[0] * (l + 0.03), -0.252, 0.01 + d[1] * (l + 0.03)], 0.007, 0.001)); } const k = new THREE.SphereGeometry(0.014, 8, 6); k.translate(0, -0.118, 0.03); const p = new THREE.SphereGeometry(1, 12, 10); p.scale(0.042, 0.085, 0.052); p.translate(0, -0.05, 0.012); legG = [p, join([cy([0, -0.1, 0.03], [0, -0.235, 0.01], 0.012, 0.0105), k, ...toes])]; }
  const B = m.userData.B, L2 = []; for (const s of [1, -1]) { const g = new THREE.Group(); g.position.set(s * 0.058, -0.055, 0.04); for (const [q, mt] of [[legG[0], pantM], [legG[1], legM]]) { const o = new THREE.Mesh(q, mt); o.userData.shared = true; o.castShadow = true; g.add(o); } B.pel.add(g); L2.push(g); } m.userData.legs = L2; return m;
}
function vultureAfter(m, s, dt, A, w) {
  const u = m.userData, B = u.B, t = A.t, k = w("show"), sc = u.sc; A.ph2 = (A.ph2 || 0) + dt * 9.5; const p = A.ph2;
  /* v letu je y = 0 sredina telesa, na tleh pa tla pod nogami */
  B.root.position.y += -0.25 * (1 - k); u.legs.forEach((g, i) => { g.rotation.x = lerp(-1.5, -0.62 + 0.05 * sin(p) , k); g.rotation.z = (i ? -1 : 1) * 0.1 * k; });
  if (k > 0.01) { const f = sin(p), tilt = 0.62 + 0.06 * f; B.root.rotation.x = lerp(B.root.rotation.x, tilt, k); B.root.rotation.z *= 1 - k;
    /* stopala na tla: kolk (0.058, 0.195, 0.04) je po nagibu na znani višini */ const hy = 0.195 * cos(tilt) - 0.04 * sin(tilt), a = tilt - 0.62 + 0.05 * f, lg = 0.25 * cos(a) + 0.02; B.root.position.y = lerp(B.root.position.y, lg - hy, k); B.root.position.z = lerp(0, 0.02, k);
    for (const S of [1, -1]) { const n = S > 0 ? "R" : "L"; B["wA" + n].rotation.set(lerp(B["wA" + n].rotation.x, -0.25 + 0.2 * cos(p), k), lerp(B["wA" + n].rotation.y, S * -0.12, k), lerp(B["wA" + n].rotation.z, S * (0.38 + 0.78 * f), k)); B["wB" + n].rotation.z = lerp(B["wB" + n].rotation.z, S * (0.02 + 0.42 * sin(p - 0.9)), k); B["wC" + n].rotation.z = lerp(B["wC" + n].rotation.z, S * (0.1 + 0.4 * sin(p - 1.6)), k); }
    B.nk1.rotation.x = lerp(B.nk1.rotation.x, 0.42 + 0.05 * f, k); B.head.rotation.x = lerp(B.head.rotation.x, -1.02, k); B.t1.rotation.x = lerp(B.t1.rotation.x, 0.28 - 0.1 * f, k); B.jaw.rotation.x = -0.35 * k * max(0, sin(t * 1.7)); }
}

/* ---------- vrste ---------- */
const plain = (t) => ({ anim: undefined, acting: undefined }), ivory = (a) => a[0] > 0.55 && a[1] > 0.45 && a[0] - a[2] > 0.05;
const T = {
  zebra: () => acting(from("zebra", L.zebra), { play: prance, sleep: foldSleep(0.9), care: ungCare }),
  /* žrebiček: dolge noge, kratek gobec, puhasta rjavkasta proga */
  zebrica: () => { T.zebra(); return acting(repro("dn-zebrica", tp.zebra, { pel: [0.9, 0.86, 0.78], sp1: [0.88, 0.84, 0.76], chest: [0.9, 0.86, 0.84], nk1: [1.04, 0.9, 0.86], nk2: [1.1, 0.94, 0.92], head: [1.3, 1.1, 1.16], jaw: [1.3, 1.1, 1.16], ear: 1.25, fA: [1.05, 1.02, 0.96], fB: [1.14, 1.14, 1.1], fC: [1.2, 1.1, 1.12], fD: 1.15, hA: [1.0, 1.02, 0.92], hB: [1.1, 1.12, 1.04], hC: [1.16, 1.14, 1.08], hD: 1.12, t1: 0.7, t2: 0.62, t3: 0.6 }, { eye: 1.18, er: 0.07, info: plain(), pos(p, v, m) { if (v[1] < 1.6 && v[1] > 1.3 && v[2] < -0.95) { const k = (1.6 - v[1]) * 0.3; p[1] += k; p[2] += k * 0.85; } }, col(a, b, m, p) { if (m[1] >= 1) return; const k = smooth(0.35, 0.9, p[1]); if (b[0] < 0.05) mix(b, "#5a3520", 0.72 * k); if (a[0] < 0.05 && p[1] > 1.6) return; mix(a, "#ecd9bc", 0.3); } }), { play: prance, sleep: foldSleep(0.9), care: ungCare }); },
  zirafa: () => acting(from("zirafa", L.giraffe, { gy: 0.03, ghd: -0.35, gp: 0 }), giraffePose, giraffeAfter),
  slon: () => acting(from("slon", L.elephant), elePose, eleAfter),
  /* slonček: okrogla glava, kratek rilec, brez oklov, malo dlake */
  sloncek: () => { T.slon(); const HC = V3(0, 2.45, -1.5); return acting(repro("dn-sloncek", tp.slon, { pel: [0.94, 0.92, 0.8], sp1: [0.95, 0.92, 0.78], chest: [0.94, 0.92, 0.84], nk1: [1.04, 1, 0.9], head: [1.2, 1.16, 1.12], jaw: [1.15, 1.1, 1.0], ear: [0.86, 0.86, 0.95], k1: [0.98, 0.68, 0.96], k2: [0.96, 0.6, 0.96], k3: [0.98, 0.58, 0.98], k4: [1, 0.6, 1], k5: [1.02, 0.8, 1.02], fA: [0.98, 0.9, 0.95], fB: [1.04, 0.88, 1.02], fC: [1.08, 1, 1.05], hA: [0.96, 0.9, 0.92], hB: [1.04, 0.9, 1.02], hC: [1.08, 1, 1.05] }, { eye: 1.3, er: 0.1, info: plain(),
    pos(p, v, m) { if (abs(m[1] - 0.3) < 0.02 && v[1] > 1.5) { p[0] *= 0.35; p[1] = max(p[1], 2.1); p[2] = max(p[2], -1.6) + 0.12; } }, col(a, b, m, p) { if (m[1] >= 0.25) return; mix(a, "#8d7d72", 0.4); mix(a, "#7a4a30", smooth(2.6, 3.0, p[1]) * 0.35); } }), elePose, eleAfter); },
  gazela: () => acting(from("gazela", L.gazelle), { jump: pronk, care: ungCare, sleep: foldSleep(1) }),
  gazelica: () => acting(from("gazelica", () => L.gazelle({ young: true })), { jump: pronk, care: ungCare, sleep: foldSleep(1) }),
  levinja: () => acting(knees(template("dn-levinja", coarse(1.3, () => catSkin("dlevinja", 1)), {})), { sleep: catSleep, care: licks, call: roar, play: bow }, catAfter),
  levcek: () => acting(knees(template("dn-levcek", coarse(1.3, () => catSkin("dlevcek", 0)), { rim: 0.8 })), { sleep: catSleep, care: licks, call: roar, play: bow }, catAfter),
  krokodil: () => acting(from("krokodil", L.croc), { show() {} }, crocAfter, { bask: 2, sleep: 2, show: 2.2 }),
  hijena: () => acting(from("hijena", L.hyena), { sleep: catSleep, call: giggle, play: bow }, (m, s, dt, A, w) => wag(m, w("play") * 0.7, A)),
  jastreb: () => acting(from("jastreb", L.vulture), { show() {} }, vultureAfter, { show: 2.5 }),
};
const lt = lieTail(["sleep"]), catAfter = (m, s, dt, A, w) => { lt(m, s, dt, A, w); wag(m, w("play") * 0.5, A); };
export const ANIMALS = {
  zebra: { make: (o = {}) => (o.young ? mk("zebra", T.zebrica(), 0.68, 0.42, 1.85, 1.7, 1) : mk("zebra", T.zebra(), 1, 0.5, 1.95, 2.1)), move: "walk", speed: 1.1, acts: ["graze", "play", "drink", "sleep"] },
  zirafa: { make: () => tongue(mk("zirafa", T.zirafa(), 1, 0.8, 4.5, 3)), move: "walk", speed: 1.2, acts: ["eat", "drink", "watch"] },
  slon: { make: (o = {}) => grass(o.young ? mk("slon", T.sloncek(), 0.42, 1.1, 2.85, 3.2, 1) : mk("slon", T.slon(), 1, 1.2, 3.1, 4)), move: "walk", speed: 1.1, acts: ["drink", "call", "eat", "care"] },
  gazela: { make: (o = {}) => (o.young ? mk("gazela", T.gazelica(), 0.62, 0.3, 1.2, 1.15, 1) : mk("gazela", T.gazela(), 1, 0.3, 1.2, 1.15)), move: "walk", speed: 0.9, acts: ["graze", "jump", "care", "sleep"] },
  levinja: { make: (o = {}) => (o.young ? mk("levinja", T.levcek(), 0.66, 0.32, 0.95, 1.25, 1) : mk("levinja", T.levinja(), 1.4, 0.34, 0.92, 1.5)), move: "walk", speed: 1.0, acts: ["sleep", "care", "call", "play"] },
  krokodil: { make: () => mk("krokodil", T.krokodil(), 1, 0.7, 0.6, 4.2), move: "walk", speed: 0.6, acts: ["bask", "sleep", "show"] },
  hijena: { make: () => mk("hijena", T.hijena(), 1.05, 0.33, 0.95, 1.15), move: "walk", speed: 1.1, acts: ["sleep", "call", "play"] },
  jastreb: { make: () => legs(mk("jastreb", T.jastreb(), 1.25, 0.4, 0.5, 1.1)), move: "fly", speed: 6, acts: ["fly", "show"] },
};
