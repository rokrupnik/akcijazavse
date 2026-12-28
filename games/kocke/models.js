/* ===========================================================
   KOCKOGRAD — vsi modeli na enem mestu. Glavni klici:
   hero(k), villager({k}), animal(id,{v,baby}), helper(id), car(id,{color,color2}),
   chest({k}), item(id), handView(k), iconOf(model|{geometry,material}), animate(m, s, dt)
   =========================================================== */
import { animateCar } from "./m-cars.js"; import "./m-cars2.js"; import "./m-cars3.js";
import { animatePerson, animateHand } from "./m-people.js"; import { animateAnimal } from "./m-animals.js"; import { animateHelper, animateChest, animateItem } from "./m-props.js";
export * from "./m-kit.js"; export * from "./m-cars.js"; export * from "./m-people.js"; export * from "./m-animals.js"; export * from "./m-props.js";
const BY = { car: animateCar, hand: animateHand, animal: animateAnimal, helper: animateHelper, chest: animateChest, item: animateItem, hero: animatePerson, villager: animatePerson, person: animatePerson };
export function animate(m, s, dt) { const f = BY[m.userData.kind]; if (f) f(m, s || {}, dt); }
import { THREE } from "./m-kit.js"; import { precompile } from "../sokol/core.js";
import { car, CARS } from "./m-cars.js"; import { hero, villager, handView, HEROES, VILLAGERS } from "./m-people.js"; import { animal, ANIMALS } from "./m-animals.js"; import { helper, HELPERS, chest, item, ITEMS, envIcon } from "./m-props.js";
/* warm(scene, camera, korak(0..1)): med nalaganjem zgradi vse predloge in prevede senčilnike za luči tega prizora; vsak korak prepusti nit zaslonu */
export async function warm(scene, camera, step) {
  const J = [...CARS().map((c) => () => car(c.id, { color: c.c, color2: c.c2 })), ...HEROES.flatMap((h) => [() => hero(h.id), () => handView(h.id)]), ...VILLAGERS.map((_, k) => () => villager({ k })), ...ANIMALS.flatMap((a) => Array.from({ length: a.variants }, (_, v) => () => animal(a.id, { v }))), ...HELPERS.map((h) => () => helper(h.id)), ...[0, 1, 2].map((k) => () => chest({ k })), ...ITEMS.map((q) => () => item(q.id))], g = new THREE.Group(); let t0 = performance.now();
  if (scene && !scene.environment) scene.environment = envIcon();
  for (let i = 0; i < J.length; i++) { const m = J[i](); if (i < 6 || i > J.length - 4) g.add(m); else if (m.userData.dispose) m.userData.dispose(); if (performance.now() - t0 > 24) { if (step) step(i / J.length); await new Promise((r) => setTimeout(r, 0)); t0 = performance.now(); } }
  if (scene && camera) { g.position.set(0, -500, 0); scene.add(g); g.traverse((o) => { o.visible = true; }); await precompile(scene, camera); scene.remove(g); } g.children.forEach((m) => m.userData.dispose && m.userData.dispose()); if (step) step(1);
}
