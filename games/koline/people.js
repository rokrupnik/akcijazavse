/* ===========================================================
   MESAR NA KOLINAH — modeli in gibi: vse, kar igra uvozi.
   ljudje (m-ljudje, m-gib), orodje (m-orodje), kosi mesa, organi in
   klobase (m-kosi), prašič in trup (m-pujs), dvoriščne živali (m-zivali)
   =========================================================== */
import { KINDS, LOOKS, person, personTemplate } from "./m-ljudje.js";
import { tool, TOOLS } from "./m-orodje.js";
import { CUTS, EXTRA, ORGANS, SAUSAGES, HALF, half, piece, organ, sausage } from "./m-kosi.js";
import { pig, carcass } from "./m-pujs.js";
import { dog, cat, hen } from "./m-zivali.js";
export { KINDS, LOOKS, person, personTemplate, outfit } from "./m-ljudje.js";
export { animatePerson, hold, aim, ACTS_P } from "./m-gib.js";
export { TOOLS, TOOL_NAMES, tool, fill, ropeLine, stream } from "./m-orodje.js";
export { CUTS, EXTRA, ORGANS, SAUSAGES, piece, half, HALF, organ, sausage, growSausage } from "./m-kosi.js";
export { PIGS, pig, animatePig, pigRope, carcass, animateCarcass } from "./m-pujs.js";
export { dog, animateDog, cat, animateCat, hen, animateHen, HENS } from "./m-zivali.js";
/* koraki za nalagalni zaslon: vsak zgradi eno predlogo (3–350 ms) in vrne predmet, ki ga igra lahko doda v prizor za predprevod senčilnikov.
   prebuild({ looks, kinds, pigs }) → [() => Object3D] */
export const prebuild = ({ looks = LOOKS.map((_, i) => i), kinds = KINDS.filter((k) => k !== "mesar"), pigs = [0, 1, 2] } = {}) => [
  ...looks.map((look) => () => person({ k: "mesar", look, apron: 1, gloves: 1 })), ...kinds.map((k) => () => person({ k })), ...pigs.flatMap((c) => [() => pig({ c }), () => carcass({ c })]), () => dog(), () => cat(), () => cat({ c: 1 }), ...[0, 1, 2, 3].map((c) => () => hen({ c })),
  ...TOOLS.map((t) => () => tool(t)), ...[...CUTS, ...EXTRA].map((q) => () => piece(q.id)), ...HALF.map((q) => () => half(q)), ...ORGANS.map((q) => () => organ(q.id)), ...SAUSAGES.map((q) => () => sausage(q.id)),
];
