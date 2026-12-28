/* ===========================================================
   BOLHA — modeli: vse na enem mestu. animate(m, s, dt) sam izbere
   pravo gibanje po m.userData.kind; warm() zgradi vse predloge vnaprej.
   Merilo: bolha ≈ 1 enota, 1 cm = 1,5 enote. Naprej je −Z, stopala na y = 0.
   =========================================================== */
import { furWind, furPress } from "./m-kit.js";
import { FLEA_SKINS, flea, babyFlea, egg, animateFlea } from "./m-bolha.js";
import { THINGS, thing, FOODS, food } from "./m-stvari.js";
import { vacuum, animateVacuum, robotVac, animateRobotVac, broom, animateBroom, mop, animateMop, ball, animateBall, toyCar, animateToyCar, train, animateTrain, comb, spray } from "./m-naprave.js";
import { spider, ant, ladybug, woodlouse, mite, animateBug } from "./m-zuzelke.js";
import { dog, animateDog, cat, animateCat, bird, animateBird } from "./m-zivali.js";
import { personLegs, animatePerson } from "./m-ljudje.js";
export { FLEA_SKINS, flea, babyFlea, egg, THINGS, thing, FOODS, food, vacuum, robotVac, broom, mop, ball, toyCar, train, comb, spray, spider, ant, ladybug, woodlouse, mite, dog, cat, bird, personLegs, furWind, furPress };
export const person = personLegs;

const tool = {};
function personAndTool(m, s, dt) {
  animatePerson(m, s, dt); const o = m.userData.tool; if (!o) return; const k = o.userData.kind;
  if (k === "vacuum") { tool.on = s.act === "vacuum" ? 1 : 0; tool.lean = o.userData.leanT; animateVacuum(o, tool, dt); } else { tool.bend = o.userData.k0 || 0; (k === "mop" ? animateMop : animateBroom)(o, tool, dt); }
}
const RUN = { flea: animateFlea, person: personAndTool, dog: animateDog, cat: animateCat, bird: animateBird, spider: animateBug, ant: animateBug, ladybug: animateBug, woodlouse: animateBug, mite: animateBug, vacuum: animateVacuum, robotVac: animateRobotVac, broom: animateBroom, mop: animateMop, ball: animateBall, toyCar: animateToyCar, train: animateTrain };
export function animate(m, s = {}, dt = 0.016) { const f = RUN[m.userData.kind]; if (f) f(m, s, dt); }

/* zgradi vse predloge; med koraki prepusti nit, da se nalagalni zaslon premika. onStep(0…1) */
export async function warm(onStep) {
  const L = [...FLEA_SKINS.map((_, i) => () => flea({ skin: i })), () => flea({ old: true }), () => babyFlea({}), egg, ...THINGS.map((t) => () => thing(t.id)), ...FOODS.map((f) => () => food(f.id)), vacuum, robotVac, broom, mop, () => ball({ skin: 0 }), () => ball({ skin: 1 }), () => toyCar({ skin: 0 }), () => toyCar({ skin: 1 }), () => toyCar({ skin: 2 }), () => train(), comb, spray, spider, ant, () => ant({ red: true }), ladybug, woodlouse, mite, bird, dog, cat, ...[0, 1, 2, 3].map((k) => () => personLegs(k))];
  const out = []; let t = performance.now(); for (let i = 0; i < L.length; i++) { out.push(L[i]()); if (performance.now() - t > 30) { if (onStep) onStep((i + 1) / L.length); await new Promise((r) => setTimeout(r)); t = performance.now(); } } if (onStep) onStep(1); return out;
}
