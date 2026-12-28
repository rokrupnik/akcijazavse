/* ===========================================================
   KOCKOGRAD — ideje (neobvezne naloge), nagrade in seznam načrtov
   Zvezdni deli ⚙️ odklepajo vozila. Vse je v G.meta, zato se shrani s svetom.
   =========================================================== */
import { tr, LANG, sfx, pick } from "../sokol/core.js";
import { G, PL, team, two, free } from "./g.js";
import { PLANS, PLAN } from "./world.js";
import { MATS } from "./build.js";
import { CAR_LIST, CARD } from "./drive.js";
import { huds } from "./ui.js";

const L = LANG === "en" ? 1 : 0, S = () => G.meta.st, cnt = (o) => Object.keys(o).length;
export const GOALS = [
  { id: "kocke", ic: "🧱", t: tr("Postavi 20 kock", "Place 20 blocks"), n: 20, v: () => S().put || 0, r: 1 },
  { id: "pelji", ic: "🚗", t: tr("Prevozi 1 kilometer", "Drive 1 kilometre"), n: 1000, v: () => S().km || 0, r: 1, u: " m" },
  { id: "hisa", ic: "🏠", t: tr("Zgradi hišo iz čarobnega načrta", "Build a house from a magic plan"), n: 1, v: () => (S().hiska || 0) + (S().velika || 0) + (S().drevesna || 0), r: 2 },
  { id: "sosed", ic: "👋", t: tr("Dobi novega soseda (postelja, vrata, luč)", "Get a new neighbour (bed, door, lamp)"), n: 1, v: () => G.meta.vil.filter((q) => q.bed).length, r: 2 },
  { id: "zid", ic: "🧰", t: tr("Povleci zid iz 12 kock naenkrat", "Drag a wall of 12 blocks at once"), n: 1, v: () => S().wall || 0, r: 1 },
  { id: "kraji", ic: "🧭", t: tr("Odkrij 6 krajev", "Discover 6 places"), n: 6, v: () => cnt(G.meta.seen), r: 2 },
  { id: "skok", ic: "🛫", t: tr("Skoči z avtom 25 metrov", "Jump 25 metres with a car"), n: 25, v: () => Math.floor(G.meta.rec.jump || 0), r: 2, u: " m" },
  { id: "krog", ic: "🏁", t: tr("Prevozi krog na dirkališču", "Finish a lap at the race track"), n: 1, v: () => S().lap || 0, r: 2 },
  { id: "zival", ic: "🐾", t: tr("Pobožaj 5 živali", "Pet 5 animals"), n: 5, v: () => S().pet || 0, r: 1 },
  { id: "skrinje", ic: "🎁", t: tr("Odpri 10 skrinj", "Open 10 chests"), n: 10, v: () => cnt(G.meta.chests), r: 3 },
  { id: "spanje", ic: "🛏️", t: tr("Prespi noč v postelji", "Sleep through a night in a bed"), n: 1, v: () => S().sleep || 0, r: 1 },
  { id: "grad", ic: "🏰", t: tr("Zgradi velik grad", "Build a big castle"), n: 1, v: () => S().grad || 0, r: 3 },
  { id: "plavaj", ic: "🐸", t: tr("Zapelji žabca na vodo", "Drive the frog car on water"), n: 1, v: () => S().boat || 0, r: 2 },
  { id: "zlato", ic: "🥇", t: tr("Osvoji zlato na dirkališču", "Win gold at the race track"), n: 1, v: () => (G.meta.rec.lap && G.meta.rec.lap <= MEDAL[0] ? 1 : 0), r: 4 },
  { id: "leti", ic: "✈️", t: tr("Poleti z letalom ali balonom", "Fly the plane or the balloon"), n: 1, v: () => S().fly || 0, r: 2 },
  { id: "vsi", ic: "🗺️", t: tr("Odkrij vse kraje na zemljevidu", "Discover every place on the map"), n: 21, v: () => cnt(G.meta.seen), r: 6 },
];
export const MEDAL = [21, 26, 35];   // sekunde: zlato, srebro, bron
/* načrti: ti so v skrinjah (v ustvarjalnem načinu je manj zaklenjenih) */
const START_E = ["hiska", "stolp", "most", "garaza", "vodnjak"], LATE_U = ["skedenj", "vodomet", "svetilnik", "skakalnica", "igrisce"];
export const startPlans = (mode) => Object.fromEntries(PLANS.filter((p) => (mode === "u" ? !LATE_U.includes(p.id) : START_E.includes(p.id))).map((p) => [p.id, 1]));
const ORDER = ["skakalnica", "velika", "obzidje", "igrisce", "drevesna", "vodomet", "vrata_g", "svetilnik", "palas", "skedenj", "grad"];
const nextPlan = () => ORDER.find((k) => !G.meta.plans[k]);
G.addParts = (n) => { G.meta.parts += n; G.dirty = true; };
/* kaj je v skrinji: vrne { it: model, t: napis, s: podnapis } */
G.loot = (p, c) => {
  const M = G.meta, parts = (n, t) => { G.addParts(n); return { it: pick(["volan", "motor", "kolo"]), t: t || tr("Deli za vozila!", "Vehicle parts!"), s: `+${n} ⚙️ · ${tr("Novo vozilo dobiš v GARAŽI", "Get a new vehicle in the GARAGE")}` }; };
  if (c.loot === "plan") { const k = nextPlan(); if (k) { M.plans[k] = 1; G.fresh = k; return { it: "nacrt", t: `${PLAN[k].ic} ${PLAN[k].n[L]}`, s: tr("Nov čarobni načrt!", "A new magic plan!") }; } return parts(3); }
  if (c.loot === "blok") { if (free()) return parts(2); const a = MATS[c.id % 5], b = MATS[(c.id + 2) % 5]; M.mat[a[0]] = (M.mat[a[0]] || 0) + 80; M.mat[b[0]] = (M.mat[b[0]] || 0) + 80; G.addParts(1); return { it: "kristal", t: tr("Gradivo!", "Materials!"), s: `+80 ${a[1]} &nbsp; +80 ${b[1]} &nbsp; +1 ⚙️` }; }
  if (c.loot === "redko") { if (!free()) M.mat.dragulj = (M.mat.dragulj || 0) + 40; const r = parts(4, tr("Redek zaklad!", "A rare treasure!")); r.it = "zvezda"; if (!free()) r.s = "+4 ⚙️ &nbsp; +40 💎"; return r; } return parts(3);
};
export const owned = (id) => !!G.meta.cars[id], canBuy = (id) => G.meta.parts >= CARD[id].cost;
export function buy(id) { if (owned(id)) return true; if (!canBuy(id)) return false; G.meta.parts -= CARD[id].cost; G.meta.cars[id] = 1; G.dirty = true; return true; }
/* dosežene ideje: nagrada in napis (največ ena na sekundo) */
let t = 0; export function stepGoals(dt) { if ((t -= dt) > 0) return; t = 1; for (const g of GOALS) if (!G.meta.goals[g.id] && g.v() >= g.n) { G.meta.goals[g.id] = 1; G.addParts(g.r); sfx("idea", null, 0.8); for (const p of team()) huds[p.i].msg("💡 " + g.t + " ✓", `+${g.r} ⚙️`, 3, true); break; } }
export const nextGoal = () => GOALS.find((g) => !G.meta.goals[g.id]);
export const prog = (g) => (g.n > 1 ? ` ${Math.min(g.n, Math.floor(g.v()))}${g.u ? "" : ""} / ${g.n}${g.u || ""}` : "");
