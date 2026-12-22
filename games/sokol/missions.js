/* ===========================================================
   JEKLENI SOKOL — misije: svet, razporeditev, naloge
   (x = desno, -z = naprej)
   =========================================================== */
import { THREE, TAU, V, rnd, lerp, clamp, smooth, tr, M, TM, Batch, pick } from "./core.js";
import { World, noise, fbm } from "./world.js";
import * as MD from "./models.js";

const put = (G, m, x, z, ry = 0, y) => { m.position.set(x, y ?? G.W.H(x, z), z); m.rotation.y = ry; G.dyn.add(m); return m; };
const squad = (G, a) => a.map(([t, x, z, path, o]) => G.enemy(t, x, z, Object.assign({}, path ? { path: [[x, z], ...path] } : {}, o)));
const near = (G, x, z, r) => Math.hypot(G.P.pos.x - x, G.P.pos.z - z) < r;
const pt = (G, x, z, h = 2) => V(x, G.W.H(x, z) + h, z);
const up = (p, h = 2) => p.clone().setY(p.y + h);
const crates = (W, l) => l.forEach(([x, z, s, st]) => { W.crate(x, z, s); if (st) W.crate(x + 0.1, z, s * 0.8); });
const runway = (W, x, z, w, d) => { const y = W.H(x, z); W.b.box(M.concrete, x, y - 0.2, z, w, 0.46, d, "#5b5e60"); for (let i = -d / 2 + 3; i < d / 2 - 2; i += 6) W.b.box(M.matte, x, y + 0.035, z + i, 0.4, 0.02, 3, "#f0f0e6"); };

/* ---------- 1. OTOK (tudi za preživetje) ---------- */
const DAY = { top: "#2f78c4", hor: "#bcdcea", sunC: "#fff0cf", dir: [0.55, 0.62, 0.42], sun: 4.2, hemi: 1.0, exp: 1.2, hemiG: "#7d7a58", near: 90, far: 420, cloud: 0.52, sunGlow: 1.4 };
function island() {
  const W = new World({
    size: 380, seg: 190, seed: 11, water: 0, sky: DAY,
    pads: [{ x: 0, z: 62, r: 21, h: 3.4 }, { x: -78, z: 18, r: 12, h: 7.5 }, { x: 78, z: 4, r: 12, h: 6 }, { x: 0, z: -58, w: 42, d: 30, h: 5, f: 16 }, { x: 74, z: -92, r: 12, h: 4 }, { x: 40, z: 40, r: 5, h: 12, f: 24, green: 1, trees: 0 }],
    base(x, z) { const r = Math.hypot(x, z * 0.95) + noise(x * 0.02, z * 0.02, 4) * 14, l = smooth(172, 138, r); return lerp(-7, 3.2, l) + (fbm(x * 0.017, z * 0.017, 2) * 9 + Math.max(0, fbm(x * 0.011 + 5, z * 0.011, 8)) * 26) * smooth(150, 100, r); },
  });
  W.clear(0, 128, 9);
  /* tabor */
  W.house(-9, 60, 8, 7, { doors: "e", wins: "ns", c: "#a9a27f", roof: "#5c6448" }); W.house(10, 68, 7, 6, { doors: "w", wins: "ns", mat: M.wood, c: "#c9b58f", roof: "#5c6448" });
  W.bags(-4, 80, 5); W.bags(5, 80, 5); W.bags(-14, 74, 4, true); W.bags(4, 50, 5); W.container(13, 54, "#4d6a7a"); crates(W, [[-2, 66, 1.2, 1], [0, 65.5, 1], [5, 60, 1.2], [-13, 53, 1.3, 1], [16, 60, 1]]); W.pole(0, 70); W.pole(-4, 52);
  /* radarja */
  for (const [x, z] of [[-78, 18], [78, 4]]) { W.bags(x, z + 9, 5); W.bags(x + 9, z, 4, true); W.bags(x - 9, z, 4, true); crates(W, [[x + 5, z + 5, 1.2, 1], [x - 5, z - 5, 1.2]]); W.house(x + 5, z - 6, 5, 4.4, { doors: "s", wins: "", c: "#a9a27f", roof: "#5c6448" }); }
  /* glavna baza */
  W.house(-26, -66, 12, 9, { doors: "se", wins: "nw", c: "#b7b19c" }); W.house(26, -68, 11, 9, { doors: "sw", wins: "ne", c: "#b7b19c" }); W.house(0, -80, 16, 8, { doors: "s", wins: "sew", c: "#a7a08a", h: 4 }); W.house(-30, -42, 7, 6, { doors: "e", wins: "sw", mat: M.corr, c: "#7f8a70", roof: "#4c5440" });
  W.container(12, -46, "#a34a32"); W.container(12, -49, "#4d6a7a"); W.container(-10, -44, "#5f7a4d", true); W.container(33, -50, "#b98a2e", true); W.container(-12, -66, "#a34a32"); W.box(M.corr, 12, W.H(12, -46) + 2.7, -46, 6.2, 2.7, 2.6, "#b98a2e");
  W.bags(-5, -31, 6); W.bags(6, -31, 6); W.bags(-38, -54, 5, true); W.bags(20, -58, 4); W.bags(-3, -56, 5); crates(W, [[-18, -50, 1.3, 1], [-16.6, -50.4, 1.1], [18, -62, 1.3], [5, -70, 1.2, 1], [-6, -71, 1.2], [30, -60, 1.2], [-36, -70, 1.2, 1]]); for (const [x, z] of [[-18, -36], [18, -36], [-18, -74], [16, -76], [0, -50]]) W.pole(x, z);
  W.tower(-36, -34, 6, 1); W.tower(36, -34, 6, -1); W.fence(-42, -28, -9, -28); W.fence(9, -28, 42, -28); W.fence(-42, -88, -42, -28); W.fence(42, -80, 42, -28); W.fence(-42, -88, 42, -88);
  /* hrib s stolpom */
  W.tower(40, 40, 5, -1);
  for (let i = 0; i < 46; i++) { const x = W.r(-150, 150), z = W.r(-140, 120); if (W.H(x, z) > 2.2 && !W.noTree.some((q) => Math.hypot(x - q[0], z - q[1]) < q[2] + 3) && !W.pads.some((p) => (p.w ? Math.abs(x - p.x) < p.w + 3 && Math.abs(z - p.z) < p.d + 3 : Math.hypot(x - p.x, z - p.z) < p.r + 2))) { const s = W.r(0.7, 2.6); W.boulder(x, z, s); W.clear(x, z, s + 1); } }
  W.trees("palm", 120, (x, y, z) => y > 1.1 && y < 5.5); W.trees("tree", 105, (x, y, z) => y > 4 && noise(x * 0.03, z * 0.03, 6) > -0.15); W.trees("oak", 65, (x, y, z) => y > 3.4 && noise(x * 0.03, z * 0.03, 6) > -0.25); W.trees("fern", 260, (x, y, z) => y > 2.4 && noise(x * 0.05, z * 0.05, 12) > 0); W.trees("bush", 230, (x, y, z) => y > 1.8);
  W.grass(9500, ["#456526", "#7f9d48"], 1.9); return W;
}
const boat = (G) => { const b = new Batch(); b.box(M.vc, 0, 0.5, 0, 2.6, 0.9, 6, "#4a5648"); b.box(M.vc, 0, 0.5, -3.6, 1.8, 0.8, 1.8, "#4a5648", Math.PI / 4); b.box(M.vc, 0, 1.3, 1.4, 1.4, 0.9, 1, "#2c332c"); b.box(M.vc, 0, 0.8, 3.2, 0.7, 1, 0.5, "#23272b"); put(G, b.build(), 7, 148, 0.4, 0); };
const o1 = {
  id: "otok", ic: "🏝️", n: tr("Izkrcanje na otok", "Island Landing"), d: tr("Zavzemi tabor, uniči tri radarje in premagaj tank.", "Take the camp, destroy three radars and beat the tank."),
  brief: tr("Roboti so na otoku postavili radarje. Izkrcaj se na plaži, poišči boljše orožje in jih uniči.", "The robots have set up radars on the island. Land on the beach, find better weapons and destroy them."),
  spawn: [0, 134, 0], world: island,
  intro: [tr("Sokol, slišim te. Roboti imajo v taboru pred tabo jurišno puško. Vzemi jo!", "Falcon, I hear you. The robots keep an assault rifle in the camp ahead. Take it!"), tr("Od zadaj jih lahko tiho izločiš z udarcem. Počepni, da te težje opazijo.", "You can silently take them out from behind with a punch. Crouch to stay hidden.")],
  build(G, W) {
    boat(G); squad(G, [["trooper", -3, 76, [[8, 76]]], ["trooper", 7, 58, [[-3, 56], [2, 72]]], ["trooper", -4, 47], ["scout", 14, 72, [[14, 62]]]]);
    G.pickup("weapon", -9.5, 60, { id: "rifle", y: W.H(-9, 60) + 0.15 }); G.pickup("ammo", 10, 69); G.pickup("med", 9, 66.4); G.pickup("ammo", -10.6, 62);
    squad(G, [["trooper", -74, 26, [[-84, 24]]], ["trooper", -70, 14], ["scout", -82, 12, [[-72, 26]]], ["drone", -78, 28], ["trooper", 74, 12, [[84, 12]]], ["trooper", 83, 0], ["scout", 70, -2, [[72, 12]]], ["sniper", 40, 40, 0, { y: W.H(40, 40) + 5, fix: 1, face: 2.6 }]]);
    G.pickup("weapon", 83, -1.7, { id: "shotgun" }); G.pickup("ammo", -73, 12); G.pickup("ammo", 73, -2); G.pickup("med", -83, 22);
    squad(G, [["trooper", -4, -38, [[6, -38]]], ["trooper", -22, -54, [[-22, -40]]], ["elite", 22, -56, [[4, -60]]], ["trooper", 28, -44], ["scout", -34, -50, [[-34, -76]]], ["heavy", 0, -68], ["sniper", -36, -34, 0, { y: W.H(-36, -34) + 6, fix: 1, face: Math.PI }], ["turret", -8, -26], ["drone", 10, -52]]);
    G.pickup("weapon", 0, -80.5, { id: "rocket", y: W.H(0, -80) + 0.15 }); G.pickup("ammo", -27, -66); G.pickup("ammo", 27, -68); G.pickup("med", 25, -66); G.pickup("med", 3, -81); G.pickup("ammo", -4, -80, { stay: 1 });
    G.medal(39.6, 40.8, W.H(40, 40) + 5); G.medal(-30, -42, W.H(-30, -42) + 0.15); G.medal(-118, -40);
    for (const [x, z] of [[8, 56], [9, 56.6], [-72, 20], [72, 6], [15, -50], [-14, -46], [-13.4, -47], [22, -64], [-20, -70], [3, -58]]) G.barrel(x, z);
    G.rad = [G.radar(-78, 18), G.radar(78, 4), G.radar(-8, -54)]; G.heli = put(G, MD.heli(), 74, -92, 0.6);
    for (const r of G.rad) G.uses.push({ p: r.pos, r: 3.4, hold: 1.4, t: tr("nastavi razstrelivo", "plant explosives"), on: () => r.alive, fn: () => { G.H.msg("💣 3 … 2 … 1 …", tr("Umakni se!", "Get back!"), 2.2); r.set = 1; G.later(3, () => { if (r.alive) { G.hurt(r, 9999); G.explode(up(r.pos, 1), 6, 90, "p", 1.2); } }); } });
  },
  anim(G, dt) { if (G.heli) G.heli.userData.rot.rotation.y += dt * (G.si >= 3 ? 26 : 1); },
  steps: [
    { t: () => tr("Poberi jurišno puško v taboru", "Grab the assault rifle in the camp"), marks: (G) => [pt(G, -9, 60)], done: (G) => !G.picks.some((p) => p.id === "rifle") },
    { init: (G) => G.radio(tr("Zdaj radarji. Lahko jih razstreliš z granatami ali pa nastaviš razstrelivo.", "Now the radars. Blow them up with grenades or plant explosives.")), t: (G) => tr("Uniči radarje", "Destroy the radars") + ` (${G.rad.filter((r) => !r.alive).length}/3)`, marks: (G) => G.rad.filter((r) => r.alive).map((r) => up(r.pos, 5)), done: (G) => G.rad.every((r) => !r.alive) },
    { t: tr("Uniči tank (raketomet je v dolgi hiši v bazi)", "Destroy the tank (the rocket launcher is in the long house in the base)"), init: (G) => { G.radio(tr("Pozor, prihaja TANK! V dolgi hiši na koncu baze je raketomet.", "Watch out, a TANK is coming! There is a rocket launcher in the long house at the back of the base.")); G.tank = G.enemy("tank", 0, -12, { hunt: 1, face: 0 }); squad(G, [["trooper", 8, -20, 0, { hunt: 1 }], ["trooper", -8, -18, 0, { hunt: 1 }]]); }, marks: (G) => [up(G.tank.pos, 3), ...G.picks.filter((p) => p.id === "rocket").map((p) => ({ p: up(p.p, 1), i: "🚀" }))], done: (G) => !G.tank.alive },
    { t: (G) => (G.n > 1 && near(G, 74, -92, 9) ? tr("Počakaj soigralca pri helikopterju!", "Wait for your partner at the helicopter!") : tr("Steci do helikopterja", "Run to the helicopter")), init: (G) => G.radio(tr("Odlično, Sokol! Helikopter te čaka vzhodno od baze.", "Excellent, Falcon! The helicopter is waiting east of the base.")), marks: (G) => [pt(G, 74, -92, 4)], done: (G) => G.every(() => near(G, 74, -92, G.n > 1 ? 9 : 7)) },
  ],
};

/* ---------- 2. NOČNI VOHUN ---------- */
const o2 = {
  id: "vohun", ic: "🌙", n: tr("Nočni vohun", "Night Spy"), d: tr("Fotografiraj skrivno orožje, ukradi načrte in pobegni z letalom.", "Photograph the secret weapons, steal the plans and escape by plane."), stealth: 1, night: 1, weapon: "pistol", spawn: [-6, 138, 0],
  brief: tr("Neopazno se priplazi do baze. Z daljnogledom slikaj tri skrivna orožja, nato ukradi načrte. Če te opazijo, se skrij.", "Sneak up to the base unseen. Photograph three secret weapons with your binoculars, then steal the plans. If they spot you, hide."),
  intro: [tr("Tiho, Sokol. Pištola z dušilcem jih ne zbudi. Vklopi nočni pogled.", "Quiet, Falcon. The silenced pistol won't wake them. Turn on night vision."), tr("Z daljnogledom drži vsako orožje v sredini. Raketo in velikana vidiš že s hriba, bombnik pa je ob vzhodni ograji.", "Hold each weapon in the centre of your binoculars. You can see the missile and the giant from the hill; the bomber is by the east fence.")],
  world() {
    const W = new World({ size: 340, seg: 170, seed: 23, low: ["#c9d6e4", "#b7c6d8"], mid: ["#dfe8f2", "#c4d2e2"], rock: "#5d6470", rockC: "#7d8794", dirt: "#8e949c", minH: -50, sky: { top: "#050b1c", hor: "#16264a", sunC: "#a8c0ff", dir: [-0.5, 0.55, 0.35], sun: 1.15, hemi: 0.35, hemiS: "#5f7cc0", hemiG: "#20283a", near: 30, far: 230, cloud: 0.35, stars: 1, sunGlow: 0.5, lamps: 1, exp: 1.25 },
      pads: [{ x: 0, z: -24, w: 58, d: 48, h: 2, f: 18 }, { x: 0, z: 74, r: 8, h: 13, f: 34, green: 1 }, { x: -6, z: 138, r: 5, h: 4, green: 1 }], lim: (x, z) => Math.hypot(x, z + 4) < 152,
      base(x, z) { const r = Math.hypot(x, z + 4); return 4 + fbm(x * 0.018, z * 0.018, 3) * 8 + smooth(128, 168, r) * 42; } });
    /* ograja: glavna vrata na jugu, luknji na zahodu in vzhodu */
    W.fence(-56, 22, -6, 22); W.fence(6, 22, 56, 22); W.fence(-56, -70, 56, -70); W.fence(-56, -14, -56, 22); W.fence(-56, -70, -56, -19); W.fence(56, 6, 56, 22); W.fence(56, -70, 56, 1);
    W.house(0, -24, 14, 11, { doors: "sn", wins: "ew", c: "#8b929a", h: 3.8, lampC: "#ffd9a0" }); W.house(-12, 12, 6, 5, { doors: "e", wins: "sw", c: "#8b929a" }); W.house(34, -34, 12, 10, { doors: "w", wins: "ns", c: "#aab2ba", lampC: "#a8e8ff" }); W.house(-38, 6, 9, 7, { doors: "s", wins: "ew", mat: M.wood, c: "#9a8a72" }); W.house(26, 8, 8, 7, { doors: "n", wins: "ew", c: "#8b929a" });
    /* hangar */
    const hy = W.H(0, -56); W.box(M.corr, -11, hy, -56, 0.5, 7, 18, "#7d8a92"); W.box(M.corr, 11, hy, -56, 0.5, 7, 18, "#7d8a92"); W.box(M.corr, 0, hy, -65, 22, 7, 0.5, "#7d8a92"); W.box(M.corr, 0, hy + 7, -56, 23, 0.4, 19, "#5c676e"); W.lamp(-5, hy + 6.8, -56, "#dff2ff", 1.3); W.lamp(5, hy + 6.8, -56, "#dff2ff", 1.3); W.clear(0, -56, 16);
    W.box(M.corr, 41, W.H(41, -4), -4, 13, 6.5, 0.4, "#6a5a4a"); W.box(M.corr, 41, W.H(41, -4) + 6.5, 1, 13, 0.3, 10.4, "#4a525a"); for (const x of [35, 47]) W.box(M.metal, x, W.H(41, -4), 6, 0.4, 6.5, 0.4, "#555d64"); W.lamp(41, W.H(41, -4) + 6.3, 1, "#ffd9a0", 1.2);
    W.container(-22, -8, "#4d5f7a"); W.container(-22, -40, "#6a4a42", true); W.container(18, -12, "#5a6a52", true); W.container(20, -50, "#4d5f7a"); W.container(-46, -24, "#6a4a42"); crates(W, [[-6, 6, 1.3, 1], [-7.5, 5.6, 1.1], [10, 2, 1.3, 1], [-16, -24, 1.3], [-30, -34, 1.2, 1], [14, -38, 1.3, 1], [46, -20, 1.3], [-48, -2, 1.2, 1], [40, 14, 1.2, 1], [-10, -42, 1.2]]); W.bags(-3, 27, 4); W.bags(12, 26, 4); W.bags(-30, 16, 4);
    for (const [x, z] of [[-7, 20], [7, 20], [-28, -20], [10, -10], [-18, -52], [18, -58], [50, -14], [-50, 14]]) W.pole(x, z, "#ffcf8a"); W.tower(-49, 14, 6.5, 1); W.tower(49, 14, 6.5, -1); runway(W, 0, -36, 9, 22);
    for (let i = 0; i < 40; i++) { const x = W.r(-120, 120), z = W.r(28, 125); if (!W.noTree.some((q) => Math.hypot(x - q[0], z - q[1]) < q[2] + 3) && Math.hypot(x + 6, z - 138) > 9) { const s = W.r(0.7, 2.4); W.boulder(x, z, s); W.clear(x, z, s + 0.6); } }
    W.clear(0, 74, 7); W.trees("pine", 420, (x, y, z) => Math.hypot(x, z) < 160 && (z > 26 || Math.abs(x) > 60 || z < -76)); W.flakes(700, "#ffffff", 0.07, -0.9); return W;
  },
  build(G, W) {
    const ph = (m, x, z, ry, n, h, r) => { put(G, m, x, z, ry); G.photos.push({ p: V(x, W.H(x, z) + h, z), n, r }); }; ph(MD.missileProp(), -36, -50, 0, tr("Skrivna raketa", "Secret missile"), 9, 6); W.solid(-38, 0, -52, -34, 14, -48);
    const b = MD.bomber(); b.scale.setScalar(0.62); ph(b, 37, -56, 0.5, tr("Nevidni bombnik", "Stealth bomber"), 1.8, 7); b.position.y += 1.8; W.solid(34, 0, -61, 40, 4, -51); const g = MD.giant(); g.scale.setScalar(0.52); ph(g, 41, 1, Math.PI, tr("Jekleni velikan", "Steel giant"), 3.6, 4.5); g.position.y += 0.2; W.solid(38.6, 0, -1, 43.4, 6, 3);
    squad(G, [["trooper", -4, 25, [[4, 25]]], ["trooper", 14, 60, [[-20, 62], [-14, 44]]], ["trooper", 9, 14, [[-4, 14], [-4, 0], [9, 0]]], ["trooper", -24, 2, [[-24, 18], [-44, 18]]], ["trooper", -28, -28, [[-46, -32], [-46, -56], [-26, -58]]], ["elite", -10, -30, [[-10, -14], [11, -14], [11, -30]]], ["trooper", 24, -26, [[24, -46], [44, -46]]], ["trooper", 32, 12, [[50, 12], [50, -12], [32, -6]]], ["scout", 0, -40, [[-14, -46], [14, -46]]], ["elite", 3, -52], ["trooper", 62, -30, [[62, 10]]], ["sniper", -49, 14, 0, { y: W.H(-49, 14) + 6.5, fix: 1, face: Math.PI }], ["sniper", 49, 14, 0, { y: W.H(49, 14) + 6.5, fix: 1, face: Math.PI }], ["trooper", 34, -38, 0, { face: Math.PI / 2 }]]);
    G.pickup("weapon", -12.8, 12, { id: "smg", y: W.H(-12, 12) + 0.15 }); G.pickup("weapon", 37, -34, { id: "sniper", y: W.H(34, -34) + 0.15 }); for (const [x, z] of [[-39, 5], [26, 8], [34, -31], [3, -26]]) G.pickup("ammo", x, z, { y: W.H(x, z) + 0.13 }); G.pickup("med", 27, 6.4, { y: W.H(27, 6) + 0.13 }); G.pickup("med", -4, -22, { y: W.H(-4, -22) + 0.13 });
    G.medal(0, 74); G.medal(-40, 7.6, W.H(-38, 6) + 0.13); G.medal(19.6, -53);
    const t = new Batch(); t.box(M.wood, 0, 0.45, 0, 2, 0.1, 1, "#a08c68"); for (const a of [-0.9, 0.9]) t.box(M.wood, a, 0.2, 0, 0.1, 0.45, 0.9, "#a08c68"); put(G, t.build(), 0, -24.6, 0, W.H(0, -24) + 0.13); G.lap = put(G, MD.laptop(), 0, -24.6, 0, W.H(0, -24) + 0.63);
    G.uses.push({ p: V(0, W.H(0, -24), -24), r: 2.6, hold: 2.4, t: tr("prekopiraj načrte", "copy the plans"), on: (g) => g.si === 1, fn: (g) => { g.plans = 1; } });
    G.jetp = put(G, MD.jet(false), 0, -55, Math.PI, W.H(0, -56) + 1.4); W.solid(-4.8, 0, -56, 4.8, 3, -52); W.solid(-1, 0, -60, 1, 3.4, -48); G.uses.push({ p: V(0, W.H(0, -56), -48), r: 6.5, hold: 1, t: tr("vstopi v letalo", "board the jet"), on: (g) => g.si === 2, fn: (g) => { g.gone = 1; } });
    /* žarometa, ki krožita po snegu */
    G.beams = [[-49, 14, -30, 44], [49, 14, 28, 44]].map(([x, z, tx, tz], i) => { const c = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 24, 1, true), new THREE.MeshBasicMaterial({ color: "#dfeaff", transparent: true, opacity: 0.055, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); const s = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: "#c8d8ff", transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -6 })); s.rotation.x = -Math.PI / 2; G.dyn.add(c, s); return { c, s, from: V(x, W.H(x, z) + 9, z), tx, tz, i }; });
    G.ld = 0; const Y = V(0, 1, 0), d = V(0, 0, 0);
    G.tick = (dt) => { let lit = false; for (const b of G.beams) { const a = G.t * 0.32 + b.i * 2.4, x = b.tx + Math.sin(a) * 24, z = b.tz + Math.sin(a * 1.7) * 14, y = W.H(x, z), R = 5; b.s.position.set(x, y + 0.25, z); b.s.scale.setScalar(R); d.set(b.from.x - x, b.from.y - y, b.from.z - z); const l = d.length(); b.c.scale.set(R, l, R); b.c.position.set((b.from.x + x) / 2, (b.from.y + y) / 2, (b.from.z + z) / 2); b.c.quaternion.setFromUnitVectors(Y, d.divideScalar(l)); if (G.some(() => near(G, x, z, R) && G.W.los(b.from, V(G.P.pos.x, G.P.pos.y + 1, G.P.pos.z)))) lit = true; }
      G.ld = clamp(G.ld + (lit ? dt * 1.1 : -dt * 0.5), 0, 1); if (G.ld >= 1 && !(G.wipe > 0)) { const q = G.alivePl().sort((a, b) => Math.min(...G.beams.map((m) => Math.hypot(a.P.pos.x - m.s.position.x, a.P.pos.z - m.s.position.z))) - Math.min(...G.beams.map((m) => Math.hypot(b.P.pos.x - m.s.position.x, b.P.pos.z - m.s.position.z))))[0].P; G.ld = 0.6; if (!G.alarmT) G.alarm(); for (const e of G.ents) if (e.enemy && e.alive && e.state !== "combat" && e.pos.distanceTo(q.pos) < 45) { e.state = "search"; e.lost = 0; e.wait = 0.5; e.last.copy(q.pos); } } };
  },
  onAlarm(G) { G.waves = (G.waves || 0) + 1; if (G.alive() < 20) for (const [x, z] of [[-3, -20], [3, -20], [22, 2]]) G.enemy(pick(["scout", "trooper"]), x, z, { hunt: 1 }); },
  steps: [
    { t: (G) => tr("Z daljnogledom slikaj skrivna orožja", "Photograph the secret weapons with binoculars") + ` (${G.photos.filter((p) => p.done).length}/3) ${G.key("binoc")}`, marks: (G) => G.photos.filter((p) => !p.done).map((p) => ({ p: up(p.p, 3), i: "📸" })), done: (G) => G.photos.every((p) => p.done) },
    { init: (G) => G.radio(tr("Fotografije so odlične! Načrti so na računalniku v osrednji hiši.", "Great photos! The plans are on the computer in the central building.")), t: tr("Prikradi se v osrednjo hišo in ukradi načrte", "Sneak into the central building and steal the plans"), marks: (G) => [pt(G, 0, -24, 5)], done: (G) => G.plans },
    { init: (G) => G.radio(tr("Imaš jih! V hangarju zadaj je letalo. Odleti!", "You've got them! There is a jet in the hangar at the back. Fly out!")), t: tr("Pridi do letala v hangarju", "Reach the jet in the hangar"), marks: (G) => [pt(G, 0, -48, 4)], done: (G) => G.gone },
  ],
};

/* ---------- 3. ZRAČNI BOJ ---------- */
const airRing = (G, x, y, z, ry) => { const m = put(G, MD.airring(), x, z, ry, y); G.rings.push({ m, p: V(x, y, z) }); };
const ringTick = (G, dt) => { for (const r of G.rings) if (!r.done) { r.m.rotation.y += dt * 0.5; if (G.some(() => r.p.distanceTo(G.J.pos) < 17)) { r.done = true; G.dyn.remove(r.m); G.medals++; G.sfx("medal"); G.H.msg(tr("🏅 Zlata medalja", "🏅 Gold medal"), G.medals + " / 3", 1.6); G.each(() => (G.P.hp = Math.min(100, G.P.hp + 40)), true); } } G.each(() => (G.P.hp = Math.min(100, G.P.hp + dt * 1.6)), true); };
const airWave = (G, l) => l.forEach(([t, n]) => { if (G.n > 1 && (t === "adrone" || t === "fighter")) n += 1; const l0 = G.alivePl(); for (let i = 0; i < n; i++) { const J = (l0[i % Math.max(1, l0.length)] || G).J, a = J.yaw + rnd(-0.7, 0.7), d = rnd(600, 850); G.enemy(t, clamp(J.pos.x - Math.sin(a) * d, -1000, 1000), clamp(J.pos.z - Math.cos(a) * d, -1000, 1000), { y: clamp(J.pos.y + rnd(-10, 90), 110, 330), face: a + Math.PI, mode: "att", st: 6, course: rnd(0, TAU) }); } });
const left = (G) => G.alive();
const o3 = {
  id: "nebo", ic: "✈️", n: tr("Boj na nebu", "Battle in the Sky"), d: tr("Z reaktivcem sestreli robotska letala, potopi ladje in premagaj Rdečega kapitana.", "Shoot down robot planes, sink the ships and beat the Red Captain."), air: 1, radius: 1150, spawn: [0, 700, 0, 170], reward: "laser",
  brief: tr("Pobegnil si z letalom, a robotska letalska sila je že za tabo. Vodi raketo na cilj: drži ga v sredini, dokler ne zapiska.", "You escaped by jet, but the robot air force is after you. To guide a missile, hold the target in the centre until it beeps."),
  intro: [tr("Sokol, na radarju imaš robotske drone. Streljaj s topom, rakete prihrani za velike.", "Falcon, robot drones on radar. Use the cannon and save missiles for the big ones."), tr("Leti skozi zlate obroče: skrivajo medalje in te popravijo.", "Fly through the golden rings: they hide medals and repair you.")],
  world: () => { const W = new World({ size: 3000, seg: 200, seed: 31, water: 0, shadowR: 60, snowH: 95, low: ["#d8c690", "#c9b67e"], mid: ["#4f7434", "#6b8a40"], sky: { top: "#2a6fc0", hor: "#f2d6b4", sunC: "#ffe2b0", dir: [0.5, 0.33, -0.6], sun: 3.3, hemi: 0.6, near: 500, far: 1750, cloud: 0.6, sunGlow: 1.5 }, base(x, z) { const i = [[-420, 120, 260, 120], [480, -260, 300, 170], [-200, -620, 240, 90], [620, 520, 220, 80], [-760, -380, 220, 140], [60, 40, 120, 26], [-640, 720, 200, 70]]; let h = -30; for (const [a, b, r, k] of i) { const d = Math.hypot(x - a, z - b) + noise(x * 0.008, z * 0.008, 3) * 60; h = Math.max(h, lerp(-30, k * (0.45 + 0.55 * Math.max(0, fbm(x * 0.007, z * 0.007, a | 0) + 0.45)), smooth(r, r * 0.12, d))); } return h; } }); W.trees("grove", 1100, (x, y, z) => y > 5 && y < 85 && noise(x * 0.02, z * 0.02, 8) > -0.25); return W; },
  build(G) { G.rings = []; airRing(G, -120, 150, 330, 0.5); airRing(G, 330, 70, 60, 1); airRing(G, -480, 210, -330, 0); G.tick = (dt) => ringTick(G, dt); },
  steps: [
    { t: (G) => tr("Sestreli drone", "Shoot down the drones") + ` (${tr("še", "left")} ${left(G)})`, init: (G) => airWave(G, [["adrone", 6]]), done: (G) => !left(G) },
    { t: (G) => tr("Sestreli lovce", "Shoot down the fighters") + ` (${tr("še", "left")} ${left(G)})`, init: (G) => { G.radio(tr("Prihajajo lovci! Če ti kdo sedi za repom, pospeši in ostro zavij.", "Fighters incoming! If one is on your tail, boost and turn hard.")); airWave(G, [["fighter", 4]]); }, done: (G) => !left(G) },
    { t: (G) => tr("Potopi vojni ladji", "Sink the warships") + ` (${tr("še", "left")} ${G.alive((e) => e.type === "ship")})`, init: (G) => { G.radio(tr("Pod tabo sta dve vojni ladji. Uporabi rakete!", "Two warships below. Use your missiles!")); G.enemy("ship", 120, -260, { face: 1.2 }); G.enemy("ship", -60, -420, { face: -0.6 }); airWave(G, [["adrone", 3]]); }, done: (G) => !G.alive((e) => e.type === "ship") },
    { t: (G) => tr("Ustavi bombnika", "Stop the bombers") + ` (${tr("še", "left")} ${G.alive((e) => e.type === "bomber")})`, init: (G) => { G.radio(tr("Bombnika letita proti mestu. Ustavi ju!", "Two bombers are heading for the city. Stop them!")); airWave(G, [["bomber", 2], ["fighter", 2]]); }, done: (G) => !G.alive((e) => e.type === "bomber") },
    { t: tr("Premagaj Rdečega kapitana", "Defeat the Red Captain"), init: (G) => { G.radio(tr("Ha! Ti si torej Sokol. Pokaži, kaj znaš!", "Ha! So you are the Falcon. Show me what you've got!"), tr("Rdeči kapitan", "Red Captain")); airWave(G, [["ace", 1]]); }, done: (G) => !G.alive((e) => e.type === "ace") },
  ],
};

/* ---------- 4. NAPAD NA TRDNJAVO ---------- */
const GEN = [[-420, -120], [360, -340], [-140, -640], [480, 220]], DUSK = { top: "#3d4a86", hor: "#f0a070", sunC: "#ffcf9c", dir: [-0.6, 0.36, -0.5], sun: 3.8, hemi: 0.9, hemiS: "#e8d0d8", hemiG: "#8a6a55", exp: 1.12, near: 450, far: 1700, cloud: 0.5, sunGlow: 1.6 };
const o4 = {
  id: "naskok", ic: "🚀", n: tr("Naskok na trdnjavo", "Fortress Raid"), d: tr("Nizko nad puščavo uniči štiri ščitne stolpe in njihove topove.", "Fly low over the desert and destroy four shield towers and their guns."), air: 1, radius: 1150, spawn: [0, 820, 0, 150],
  brief: tr("Robotsko trdnjavo varuje energijski ščit. Uniči štiri stolpe, ki ga napajajo.", "The robot fortress is protected by an energy shield. Destroy the four towers that power it."), intro: [tr("Leti nizko med hribi, da te topovi težje zadenejo. Srce stolpa je modra krogla na vrhu.", "Fly low between the hills so the guns can't hit you easily. The heart of each tower is the blue ball on top.")],
  world: () => { const W = new World({ size: 3000, seg: 210, seed: 41, shadowR: 70, minH: -99, low: ["#d8b07c", "#c99f6c"], mid: ["#cfa370", "#b98a5c"], rock: "#9c7a60", sky: DUSK, pads: [{ x: 0, z: -180, r: 110, h: 20, f: 90 }, ...GEN.map(([x, z]) => ({ x, z, r: 40, h: 26, f: 70 }))], base(x, z) { const m = fbm(x * 0.0035, z * 0.0035, 6), r = 1 - Math.abs(noise(x * 0.0042, z * 0.0042, 14)); return 10 + m * 26 + smooth(0.62, 0.9, r) * 105 * smooth(0.02, 0.4, m + 0.28); } });
    const y = W.H(0, -180); for (const [a, b, w, d] of [[0, 60, 130, 10], [0, -60, 130, 10], [60, 0, 10, 130], [-60, 0, 10, 130]]) W.box(M.metal, a, y - 2, -180 + b, w, 24, d, "#6a6460", false); for (const a of [-60, 60]) for (const b of [-60, 60]) W.b.cyl(M.metal, a, y + 18, -180 + b, 9, 11, 42, "#5a5450", 10); W.box(M.metal, 0, y, -180, 50, 40, 50, "#6f6864", false); W.b.cyl(M.metal, 0, y + 60, -180, 5, 16, 44, "#5a5450", 8); W.b.sph(M.glow, 0, y + 86, -180, 6, "#ff4a20"); return W; },
  build(G, W) { G.rings = []; airRing(G, 200, 105, 480, 0.4); airRing(G, -560, 120, 260, 1.2); airRing(G, 180, 120, -760, 0.2); G.gens = GEN.map(([x, z]) => G.enemy("gen", x, z)); for (const [x, z] of GEN) for (let i = 0; i < 2; i++) { const a = i * Math.PI + x; G.enemy("aa", x + Math.cos(a) * 34, z + Math.sin(a) * 34); }
    const s = G.dome = new THREE.Mesh(new THREE.SphereGeometry(135, 32, 18), new THREE.MeshBasicMaterial({ color: "#4ab0ff", transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); s.position.set(0, W.H(0, -180), -180); G.dyn.add(s); const all = G.gens.length; let had = 0;
    G.tick = (dt) => { ringTick(G, dt); const dead = G.gens.filter((g) => !g.alive).length; s.material.opacity = Math.max(0, 0.16 * (1 - dead / all)) * (0.8 + Math.sin(G.t * 3) * 0.2); if (dead > had) { had = dead; if (dead < all) { airWave(G, [[dead === 2 ? "fighter" : "adrone", dead === 2 ? 2 : 3]]); G.radio(tr("Stolp je padel! Pazi, prihajajo letala.", "Tower down! Watch out, planes incoming.")); } } G.each(() => { const J = G.J; if (dead < all && J.pos.distanceTo(s.position) < 142) { const n = J.pos.clone().sub(s.position).normalize(); J.pos.copy(s.position).addScaledVector(n, 146); J.yaw = Math.atan2(-n.x, -n.z); G.H.msg(tr("Ščit te je odbil!", "The shield pushed you back!"), "", 1); G.sfx("clang"); } }, true); }; },
  steps: [
    { t: (G) => tr("Uniči ščitne stolpe", "Destroy the shield towers") + ` (${G.gens.filter((g) => !g.alive).length}/4)`, marks: (G) => G.gens.filter((g) => g.alive).map((g) => up(g.pos, 40)), done: (G) => G.gens.every((g) => !g.alive) },
    { t: tr("Ščit je padel! Leti nad trdnjavo", "The shield is down! Fly over the fortress"), init: (G) => G.radio(tr("Ščit je padel! Skoči s padalom nad trdnjavo.", "The shield is down! Parachute into the fortress.")), marks: (G) => [V(0, G.W.H(0, -180) + 110, -180)], done: (G) => Math.hypot(G.J.pos.x, G.J.pos.z + 180) < 95 },
  ],
};

/* ---------- 5. JEKLENI VELIKAN ---------- */
function gate(G, z) { const y = G.W.H(0, z), b = new Batch(); b.box(M.metal, 0, 2.6, 0, 8, 5.2, 0.6, "#8c5a3a"); for (const x of [-2.6, 0, 2.6]) b.box(M.vc, x, 2.6, -0.34, 0.3, 5, 0.1, "#d8a52e"), b.box(M.vc, x, 2.6, 0.34, 0.3, 5, 0.1, "#d8a52e"); const m = put(G, b.build(), 0, z, 0, y), s = G.W.solid(-4, y - 1, z - 0.4, 4, y + 5.3, z + 0.4); return { m, y, open: false, go() { if (!this.open) { this.open = true; G.W.removeSolid(s); G.sfx("stomp", m.position); } }, step(dt) { if (this.open && m.position.y > y - 5.4) m.position.y -= dt * 3; } }; }
const o5 = {
  id: "velikan", ic: "🤖", n: tr("Jekleni velikan", "The Steel Giant"), d: tr("Prebij se skozi trdnjavo in premagaj robota, visokega kot hiša.", "Fight through the fortress and beat a robot as tall as a house."), spawn: [0, 122, 0],
  brief: tr("V srcu trdnjave čaka Jekleni velikan. Prebij se skozi obe dvorišči in končaj vojno.", "The Steel Giant is waiting in the heart of the fortress. Fight through both courtyards and end the war."), intro: [tr("To je to, Sokol. Vzemi vse, kar imaš.", "This is it, Falcon. Bring everything you've got.")], outro: tr("Vojska robotov je premagana. Otoki so spet svobodni!", "The robot army is defeated. The islands are free again!"),
  world() {
    const W = new World({ size: 320, seg: 160, seed: 52, minH: -50, low: ["#d8b07c", "#c99f6c"], mid: ["#cfa370", "#ba8c5e"], rock: "#9c7a60", rockC: "#a07a62", dirt: "#a88660", sky: Object.assign({}, DUSK, { near: 60, far: 380, lamps: 1 }), lim: (x, z) => Math.abs(x) < 66 && z > -128 && z < 132,
      pads: [{ x: 0, z: 62, w: 36, d: 28, h: 6, f: 14 }, { x: 0, z: 0, w: 36, d: 30, h: 6, f: 14 }, { x: 0, z: -78, w: 44, d: 46, h: 6, f: 14 }, { x: 0, z: 118, r: 10, h: 4, f: 20 }], base(x, z) { return 4 + fbm(x * 0.02, z * 0.02, 5) * 6 + smooth(56, 100, Math.abs(x)) * 34 + smooth(-118, -150, z) * 30; } });
    const wall = (x0, z0, x1, z1) => { const w = Math.max(1.6, Math.abs(x1 - x0)), d = Math.max(1.6, Math.abs(z1 - z0)); W.box(M.metal, (x0 + x1) / 2, 3, (z0 + z1) / 2, w, 11, d, "#8a7468"); W.box(M.vc, (x0 + x1) / 2, 14, (z0 + z1) / 2, w + 0.5, 0.5, d + 0.5, "#4a3a34", false); };
    for (const z of [90, 31, -31]) { wall(-38, z, -4, z); wall(4, z, 38, z); W.box(M.metal, 0, 11.3, z, 8, 3.2, 1.6, "#8a7468"); W.lamp(0, 11.2, z + 1, "#ff8a4a", 1.4); W.lamp(0, 11.2, z - 1, "#ff8a4a", 1); } for (const s of [-1, 1]) { wall(s * 38, -31, s * 38, 90); wall(s * 46, -126, s * 46, -31); wall(s * 38, -31, s * 46, -31); for (const z of [90, 31, -31]) W.b.cyl(M.metal, s * 38, 10, z, 3, 3.6, 18, "#6d5a50", 10); } wall(-46, -126, 46, -126);
    /* 1. dvorišče */
    W.container(-18, 70, "#7a4a3a"); W.container(16, 74, "#5a5a62"); W.container(20, 52, "#8a6a3a", true); W.container(-24, 50, "#5a5a62", true); W.bags(-6, 60, 5); W.bags(8, 62, 5); W.bags(0, 46, 6); crates(W, [[-10, 78, 1.3, 1], [10, 80, 1.3], [-14, 44, 1.3, 1], [12, 42, 1.3, 1], [28, 66, 1.3], [-30, 64, 1.3, 1]]);
    /* 2. dvorišče */
    W.house(-24, 4, 12, 10, { doors: "e", wins: "ns", c: "#9a8478", y: 6 }); W.house(25, -6, 11, 10, { doors: "w", wins: "ns", c: "#9a8478", y: 6 }); W.bags(-6, 12, 5); W.bags(8, 8, 5); W.bags(0, -8, 6); W.container(4, 20, "#7a4a3a"); W.container(-12, -18, "#5a5a62"); W.container(12, -20, "#8a6a3a", true); crates(W, [[-8, 0, 1.3, 1], [9, -2, 1.3, 1], [-28, 20, 1.3, 1], [28, 20, 1.3], [30, -22, 1.3, 1]]);
    /* arena: kritja, ki jih velikan ne poruši */
    for (const [x, z] of [[-24, -58], [24, -58], [-24, -98], [24, -98], [0, -50]]) { W.box(M.concrete, x, 6, z, 5, 5, 3, "#a08c7c"); W.box(M.concrete, x, 11, z, 5.6, 0.4, 3.6, "#6d5a50", false); } W.bags(-10, -44, 5); W.bags(10, -44, 5); for (const [x, z] of [[-34, -78], [34, -78], [-12, -112], [12, -112]]) W.crate(x, z, 2.4); for (const [x, z] of [[-30, 84], [30, 84], [-30, 36], [30, 36], [-30, -26], [30, -26], [-40, -40], [40, -40], [-40, -118], [40, -118]]) W.pole(x, z, "#ff9a5a");
    for (let i = 0; i < 26; i++) { const x = W.r(-50, 50), z = W.r(97, 130); if (Math.hypot(x, z - 122) > 7 && Math.abs(x) > 5) W.boulder(x, z, W.r(0.6, 2)); } W.trees("cactus", 26, (x, y, z) => z > 96 && z < 130 && Math.abs(x) > 6 && Math.abs(x) < 62); W.flakes(260, "#ff9a50", 0.07, 0.7); return W;
  },
  build(G, W) {
    G.g1 = gate(G, 31); G.g2 = gate(G, -31); G.wv = 0; const y = 6.15; G.y1 = squad(G, [["elite", -4, 66, [[8, 70]]], ["trooper", 14, 60], ["trooper", -14, 56, [[-14, 74]]], ["scout", 26, 60, [[26, 44]]], ["turret", 0, 40], ["drone", -10, 50], ["sniper", 16, 74, 0, { y: 8.7, fix: 1, face: Math.PI }]]);
    for (const [x, z] of [[-18, 73], [30, 48]]) G.pickup("ammo", x, z); G.pickup("med", -28, 60); G.pickup("ammo", -24, 2, { y }); G.pickup("med", -26, 6, { y }); G.pickup("ammo", 26, -4, { y }); G.pickup("weapon", 27, -7, { id: "arc", y }); G.pickup("weapon", -26, 1.6, { id: "rocket", y });
    G.medal(-32, 40); G.medal(29, -9, y); G.medal(4, 20, 8.7); W.crate(8.4, 20, 1.3); for (const [x, z] of [[4, 66], [5, 66.8], [-20, 60], [22, 74], [6, 14], [-4, -14], [18, 14], [-34, -54], [34, -54]]) G.barrel(x, z);
    G.uses.push({ p: V(3, 6, 33.4), r: 4, hold: 0.9, t: tr("odpri vrata", "open the gate"), on: (g) => g.si === 1 && !g.g1.open, fn: (g) => g.g1.go() }, { p: V(3, 6, -28.6), r: 4, hold: 0.9, t: tr("odpri vrata", "open the gate"), on: (g) => g.si === 3 && !g.g2.open, fn: (g) => g.g2.go() });
    G.tick = (dt) => { G.g1.step(dt); G.g2.step(dt); };
  },
  steps: [
    { t: (G) => tr("Očisti prvo dvorišče", "Clear the first courtyard") + ` (${tr("še", "left")} ${G.alive()})`, marks: (G) => (G.P.pos.z > 88 ? [pt(G, 0, 88)] : G.alive() < 4 ? G.ents.filter((e) => e.alive && e.enemy).map((e) => up(e.pos, 3)) : []), done: (G) => !G.alive() },
    { t: tr("Odpri vrata", "Open the gate"), marks: (G) => [V(0, 9, 31)], done: (G) => G.g1.open },
    { t: (G) => tr("Očisti drugo dvorišče", "Clear the second courtyard") + ` (${tr("še", "left")} ${G.alive()})`, init: (G) => squad(G, [["heavy", 0, 2], ["elite", -8, -10, [[8, -12]]], ["elite", 14, 4], ["trooper", -14, 14, [[-4, 16]]], ["scout", 18, 18], ["heavy", 6, -22], ["drone", -16, -8], ["drone", 16, -14], ["sniper", -12, -18, 0, { y: 8.7, fix: 1, face: Math.PI }]]), marks: (G) => (G.alive() < 4 ? G.ents.filter((e) => e.alive && e.enemy).map((e) => up(e.pos, 3)) : []), done: (G) => !G.alive() },
    { t: tr("Vzemi zaloge in odpri vrata v areno", "Grab supplies and open the arena gate"), init: (G) => G.radio(tr("Za temi vrati je velikan. V hišah sta strelomet in raketomet!", "The giant is behind this gate. There is a lightning gun and a rocket launcher in the houses!")), marks: (G) => [V(0, 9, -31), ...G.picks.filter((p) => p.k === "weapon").map((p) => ({ p: up(p.p, 1.4), i: "🔫" }))], done: (G) => G.g2.open },
    { t: tr("Vstopi v areno", "Enter the arena"), marks: (G) => [V(0, 9, -42)], done: (G) => G.P.pos.z < -37 },
    { t: (G) => (G.boss.open ? tr("Streljaj v modro srce!", "Shoot the blue heart!") : tr("Uniči topa na velikanovih ramenih", "Destroy the cannons on the giant's shoulders")), init: (G) => { G.boss = G.enemy("giant", 0, -92, { face: Math.PI }); G.sfx("roar", null, 1.2); G.radio(tr("Meri v rumeni luči na topovih! Ko udari z nogo, preskoči ognjeni val.", "Aim at the yellow lights on the cannons! When it stomps, jump over the ring of fire.")); for (const [x, z] of [[-24, -62], [24, -62], [-24, -102], [24, -102]]) G.pickup("ammo", x, z - 0, { stay: 1 }); for (const x of [-38, 38]) G.pickup("med", x, -78); }, marks: (G) => (G.boss.alive ? [G.boss.pos.clone().setY(G.boss.pos.y + 13)] : []), done: (G) => G.boss.gone },
  ],
};

/* ---------- PREŽIVETJE ---------- */
const o6 = {
  id: "val", ic: "🌊", n: tr("Preživetje", "Survival"), d: tr("Brani bazo pred valovi robotov. Kako daleč prideš?", "Defend the base against waves of robots. How far can you get?"), survive: 1, hunt: 1, spawn: [0, -60, 0], world: island,
  brief: tr("Vsak val je močnejši. Med valovi poberi zaloge na sredini baze.", "Each wave is stronger. Pick up supplies in the middle of the base between waves."),
  build(G, W) { for (const [x, z] of [[-3, -60], [0, -80], [-26, -66]]) G.pickup("ammo", x, z, { stay: 1 }); G.pickup("med", 3, -61); for (const [x, z] of [[15, -50], [-14, -46], [22, -64], [-20, -70], [8, -34], [-10, -34]]) G.barrel(x, z); G.wave = 0; G.next = 5; G.H.msg("", "");
    G.tick = (dt) => { if (G.alive()) return; if (G.next === null) { G.next = 8; G.pickup("med", rnd(-4, 4), -62, { temp: 1 }); G.H.msg(tr("Val odbit!", "Wave cleared!"), tr("Poberi zaloge", "Grab supplies"), 2.4); G.sfx("obj"); G.each(() => (G.P.hp = 100), true); } G.next -= dt; if (G.next <= 0) { G.next = null; const w = ++G.wave; G.H.msg(tr("Val ", "Wave ") + w, "", 2); G.sfx("spot"); const l = ["trooper", "trooper", "scout"]; for (let i = 0; i < Math.min(9, w) + (G.n > 1 ? 2 + (w >> 1) : 0); i++) l.push(pick(w > 4 ? ["trooper", "scout", "elite", "drone", "elite"] : w > 1 ? ["trooper", "scout", "drone"] : ["trooper"])); if (w % 3 === 0) l.push("heavy"); if (w % 5 === 0) l.push("tank"); l.forEach((t) => { const s = pick(t === "tank" ? [[0, -14]] : [[0, -18], [-50, -20], [50, -22], [48, -86], [4, -12]]); G.enemy(t, s[0] + rnd(-5, 5), s[1] + rnd(-4, 4), { hunt: 1 }); }); } }; },
  steps: [{ t: (G) => (G.next !== null && G.next > 0 ? tr("Naslednji val čez ", "Next wave in ") + Math.ceil(G.next) + " s" : tr("Val ", "Wave ") + G.wave + " · " + tr("še", "left") + " " + G.alive()), marks: (G) => { const l = G.ents.filter((e) => e.alive && e.enemy); return l.length <= 3 ? l.map((e) => up(e.pos, 2.4)) : []; }, done: () => false }],
};
export const MISSIONS = [o1, o2, o3, o4, o5, o6];
