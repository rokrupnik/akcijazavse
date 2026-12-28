/* ===========================================================
   MAJHNA BOLHA — skupno stanje igre (da se deli med moduli)
   =========================================================== */
import { THREE, V, views, scene, layout, rumble } from "../sokol/core.js";
export const G = { mode: "load", n: 1, W: null, L: null, t: 0, bodies: [], hud: null, sfx: null, sleepK: 0 };
export const mkP = (i) => ({ i, v: views[i], m: null, s: {}, pos: V(0, 0, 0), n: V(0, 1, 0), up: V(0, 1, 0), f: V(0, 0, -1), vel: V(0, 0, 0), mode: "ground", on: null, h: null, cy: 0, cp: -0.25, cd: 5, ch: 0, grip: 1, act: "", at: 0, ad: 0, stun: 0, inv: 0, carry: null, D: null, out: 0, sense: 0, wish: V(0, 0, 0), q: new THREE.Quaternion(), focus: V(0, 0, 0), cam: V(0, 0, 0), warm: 0, room: "", sh: null });
export const PL = [mkP(0), mkP(1)];
export const two = () => G.n > 1, team = () => (two() ? PL : [PL[0]]), alive = () => team().filter((p) => !(p.out > 0));
export const dyn = new THREE.Group(); scene.add(dyn);
export const later = []; export const after = (t, fn) => later.push({ t, fn });
/* tresenje: le za igralca v bližini (merilo hiše: cel meter je 150 enot) */
export function quake(x, y, z, k, r = 90) { for (const p of team()) { const d = Math.hypot(p.pos.x - x, p.pos.y - y, p.pos.z - z); if (d > r) continue; const v = k * (1 - d / r) ** 1.4 * (p.act === "sleep" ? 0.15 : 1); p.v.shake = Math.min(0.9, p.v.shake + v); if (v > 0.06) rumble(Math.min(1, v * 1.4), Math.min(1, v), 120 + v * 200, p.v.inp); } }
export const near = (x, y, z) => { let b = null, d = 1e9; for (const p of alive()) { const q = Math.hypot(p.pos.x - x, p.pos.y - y, p.pos.z - z); if (q < d) { d = q; b = p; } } return { p: b, d }; };
void layout;
