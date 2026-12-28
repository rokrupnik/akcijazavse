/* ===========================================================
   ZMAJEVA JAJCA — vsa živa bitja igre na enem mestu.
   animate(m, s, dt) sam izbere pravo gibanje po userData.kind.
   =========================================================== */
import { THREE, AN, animB, V3, stepTime, flame, glow } from "./m-kit.js";
import { HEROES, hero, throwStone, animateHero as animHero } from "./m-junaki.js";
import { villager as vil, woodcutter as woo, zombie as zom, shroom, animVillager, animWoodcutter } from "./m-vascani.js";
import { werewolf as wer, giant as gia, troll as tro, skeleton as ske, animTroll, animSkeleton } from "./m-posasti.js";
import { centaur, animCentaur } from "./m-kentaver.js";
import { dragon, babyDragon, egg, animDragon, animEgg, EGGC } from "./m-zmaj.js";
import { spider, owl, animSpider } from "./m-pajek.js";
export { HEROES, hero, throwStone, shroom, centaur, dragon, babyDragon, egg, spider, owl, flame, glow, EGGC };
/* dvonožci dobijo prijemališče v desni dlani (merilo sveta), da jim igra lahko kaj da v roko */
const grip = (f) => (o) => { const m = f(o), u = m.userData; if (!u.hand && u.B && u.B.fCR && u.T.info.D && u.T.info.D.X) { const p = u.T.info.D.X.h3(0.046, 0, 0.016), w = u.T.bs[u.T.bi.fCR], h = (u.hand = new THREE.Object3D()); h.position.copy(V3(...p)).sub(V3(w.x, w.y, w.z)); h.scale.setScalar(1 / u.sc); u.B.fCR.add(h); } return m; };
export const villager = grip(vil), woodcutter = grip(woo), zombie = grip(zom), werewolf = grip(wer), giant = grip(gia), troll = grip(tro), skeleton = grip(ske);
const RUN = { hero: animHero, villager: animVillager, woodcutter: animWoodcutter, zombie: animB, werewolf: animB, giant: animB, troll: animTroll, skeleton: animSkeleton, centaur: animCentaur, dragon: animDragon, babyDragon: animDragon, egg: animEgg, spider: animSpider, owl: AN.animate };
/* s: { v m/s, turn rad/s, act, at 0..1, look, lookP, alert, crouch, air, vy } — glej posamezne datoteke za dodatna dejanja */
export function animate(m, s, dt) { stepTime(); return (RUN[m.userData.kind] || animB)(m, s || {}, dt); }
export const animateHero = animate;
/* vnaprejšnja izdelava predlog po korakih, da se nalagalni zaslon premika; vrne seznam primerkov za prevajanje senčil */
export async function warm(progress = () => {}, opt = {}) {
  const L = [...HEROES.map((h, k) => () => hero(k)), ...[0, 1, 2].map((v) => () => giant({ v })), () => werewolf(), () => woodcutter(), ...[0, 1, 2, 3].map((v) => () => zombie({ v })), ...[0, 1, 2].map((v) => () => skeleton({ v })), ...[0, 1, 2].map((v) => () => centaur({ v })), () => troll({}), () => spider({}), () => dragon(), ...[0, 1, 2, 3].map((v) => () => villager({ v })), () => owl(), () => { const g = new THREE.Group(); for (let k = 0; k < 12; k++) g.add(egg(k)); return g; }, ...(opt.babies || []).map((c) => () => babyDragon({ c }))], out = [];
  for (let i = 0; i < L.length; i++) { out.push(L[i]()); progress((i + 1) / L.length); await new Promise((r) => setTimeout(r)); } return out;
}
