/* ===========================================================
   KOCKOGRAD — skupno stanje igre, igralca in vnos
   G = igra (svet, vozila, prebivalci …), PL = igralca.
   Vnos: jedro bere palčki in miško, tu pa so imenovana dejanja igre
   (peš in v vozilu), ker potrebujemo več tipk, kot jih pozna jedro.
   on(p, "brk") drži, hit(p, "use") pravkar pritisnjeno, off(p, a) pravkar spuščeno
   =========================================================== */
import { THREE, V, clamp, views, inp, minp, seats, save, ptr, layout } from "../sokol/core.js";

export const G = { mode: "load", W: null, n: 1, slot: -1, meta: null, t: 0, cars: [], ents: [], chests: [], jobs: [], dt: 0, noDraw: false };
const mkP = (i) => ({ i, v: views[i], pos: V(0, 0, 0), vel: V(0, 0, 0), yaw: 0, pitch: 0, cam: V(0, 0, 0), hot: [], slot: 0, st: {}, now: {}, was: {}, mute: {}, first: true, use: null, wp: null });
export const PL = [mkP(0), mkP(1)];
export const two = () => G.n > 1, team = () => (G.n > 1 ? PL : [PL[0]]);
export const yawOf = (dx, dz) => Math.atan2(-dx, -dz), dirYaw = (d) => -d * Math.PI / 2, d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const fwd = (yaw, o = V(0, 0, 0)) => o.set(-Math.sin(yaw), 0, -Math.cos(yaw));
export const free = () => G.meta && G.meta.mode === "u";   // ustvarjalni način: vse je neomejeno

/* ---------- vnos ---------- */
const kd = {}; let wheel = 0;
addEventListener("keydown", (e) => { if (e.target && /input|select|textarea/i.test(e.target.tagName)) return; const k = e.key.toLowerCase(); if (!e.repeat) kd[k] = true; if (ptr.wantLock && ["tab", " "].includes(k)) e.preventDefault(); });
addEventListener("keyup", (e) => { kd[e.key.toLowerCase()] = false; }); addEventListener("blur", () => { for (const k in kd) kd[k] = false; });
addEventListener("mousedown", (e) => { if (ptr.locked) { kd["m" + e.button] = true; if (e.button === 1) e.preventDefault(); } }); addEventListener("mouseup", (e) => { kd["m" + e.button] = false; });
addEventListener("wheel", (e) => { if (ptr.wantLock) wheel += Math.sign(e.deltaY); }, { passive: true });
/* dejanje: [tipke, gumb kontrolerja] ; peš in v vozilu imajo gumbi drug pomen */
const FOOT = { brk: [["m0", "enter"], 7], put: [["m2", "f"], 6], jump: [[" "], 0], down: [["c"], 1], use: [["e"], 2], inv: [["b", "i", "tab"], 3], prev: [[], 4], next: [["q"], 5], map: [["m"], 8], run: [["shift"], 10], view: [["v"], 11], plan: [["n"], 12], call: [["k"], 13], undo: [["z"], 14], redo: [["u"], 15], pick: [["m1", "x"], -1], rot: [["r"], -1] };
const CAR = { gas: [["w", "arrowup"], 7], brake: [["s", "arrowdown"], 6], boost: [["shift"], 0], hand: [[" "], 1], use: [["e"], 2], horn: [["h"], 3], light: [["l"], 4], spec: [["f", "g"], 5], map: [["m"], 8], view: [["v"], 11], reset: [["r"], 13], next: [["q"], 15], prev: [[], 14], plan: [["n"], 12] };
const AIR = { ...CAR, boost: [[" "], 0], hand: [["c", "shift"], 1] };   // v zraku: A gor, B dol
const val = (I, k, raw) => { const g = I.pad; if (k < 0 || !g) return 0; const b = g.buttons[k]; return b ? (raw ? Math.max(b.value, b.pressed ? 1 : 0) : b.pressed || b.value > 0.35 ? 1 : 0) : 0; };
export function readP(p) {
  const I = p.v.inp, kb = I.src === "all" || I.src === "kb", pd = I.src !== "kb", D = p.car ? (p.car.air ? AIR : CAR) : FOOT, n = {}; p.was = p.now; p.set = D;
  for (const a in D) { const [ks, b] = D[a]; if (kb && ks.some((k) => kd[k]) || pd && val(I, b)) n[a] = true; }
  if (kb && wheel && !p.car) { const w = wheel > 0 ? "next" : "prev"; n[w] = true; p.was = { ...p.was, [w]: false }; }
  for (const a in p.mute) if (n[a]) n[a] = false; else delete p.mute[a]; p.now = n;
  p.gas = Math.max(kb && (kd.w || kd.arrowup) ? 1 : 0, pd ? val(I, 7, 1) : 0); p.brk = Math.max(kb && (kd.s || kd.arrowdown) ? 1 : 0, pd ? val(I, 6, 1) : 0);
  if (kb && !p.car) for (let i = 1; i <= 9; i++) if (kd[i]) p.slot = i - 1;
}
export const endInput = () => { wheel = 0; };
export const on = (p, a) => !!p.now[a], hit = (p, a) => !!p.now[a] && !p.was[a], off = (p, a) => !p.now[a] && !!p.was[a];
/* dejanja, ki jih igralec ob vrnitvi v igro še drži, ne veljajo, dokler jih ne spusti */
export function muteAll(p) { readP(p); for (const S of [FOOT, CAR, AIR]) for (const a in S) p.mute[a] = 1; p.now = {}; p.was = {}; }
export const kbKey = (k) => !!kd[k];
/* oznaka tipke za napise */
const KN = { m0: ["levi klik", "left click"], m2: ["desni klik", "right click"], " ": ["preslednica", "space"], shift: ["Shift", "Shift"], enter: ["Enter", "Enter"], tab: ["Tab", "Tab"], arrowup: ["↑", "↑"] }, PN = ["A", "B", "X", "Y", "LB", "RB", "LT", "RT", "◫", "☰", "L", "R", "✚↑", "✚↓", "✚←", "✚→"];
export const isPad = (p) => { const I = p.v.inp; return I.src === "all" ? I.dev === "pad" : I.src !== "kb"; };
export function keyName(p, a, set) { const D = set || p.set || FOOT, q = D[a] || FOOT[a] || CAR[a]; if (!q) return "?"; if (isPad(p) && q[1] >= 0) return PN[q[1]]; const k = q[0][0], en = document.documentElement.lang === "en" || localStorage.getItem("azv-lang") === "en"; return k ? (KN[k] ? KN[k][en ? 1 : 0] : k.toUpperCase()) : "?"; }
export const kbd = (p, a, set) => `<kbd>${keyName(p, a, set)}</kbd>`;
export { FOOT, CAR, AIR };
/* svetloba modela iz sveta: vsak model na vrsto na nekaj desetink sekunde */
let lq = 0; export function lit(o, m, x, y, z, dt) { o.lt = (o.lt ?? Math.random() * 0.3) - dt; if (o.lt > 0 && o.li) return; o.lt = 0.22 + Math.random() * 0.1; const l = G.W.light(x, y, z); o.li = l; m.userData.setLight(l.sky, Math.max(l.r, l.g, l.b)); }
