/* ===========================================================
   MAJHNA BOLHA — zvoki in glasba, vse sproti.
   Kratki zvoki gredo v skupni SND; dolgi (sesalnik, dež, smrčanje …)
   so zanke z glasnostjo, ki sledi razdalji: loop(ime, glasnost 0..1).
   =========================================================== */
import { SND, ECHO, tone, nz, rnd, pick, clamp, music, musicOut, audio, sfx, views, layout, V } from "../sokol/core.js";

const arp = (o, f, d, v, step = 0.07, ty = "triangle") => f.forEach((q, i) => tone(o, q, d, ty, v, 0, i * step));
Object.assign(SND, {
  hop: (o) => { tone(o, rnd(300, 340), 0.13, "triangle", 0.2, 760); nz(o, 0.07, 0.1, 900, 2600, "bandpass", 1.4); },
  boing: (o) => { tone(o, 150, 0.34, "triangle", 0.34, 980); tone(o, 302, 0.24, "sine", 0.14, 1900); nz(o, 0.3, 0.26, 500, 3400, "bandpass", 1.2); },
  charge: (o) => tone(o, 190, 0.09, "sine", 0.09, 240), tap: (o) => { nz(o, 0.03, 0.09, rnd(2600, 3400), 1500, "bandpass", 2); }, tapsoft: (o) => nz(o, 0.05, 0.07, 700, 300),
  landw: (o) => { tone(o, 230, 0.07, "sine", 0.3, 110); nz(o, 0.05, 0.22, 1700, 500, "bandpass", 1); }, lands: (o) => nz(o, 0.12, 0.24, 700, 200), landm: (o) => { tone(o, 1250, 0.22, "sine", 0.1); tone(o, 1890, 0.15, "sine", 0.05); nz(o, 0.03, 0.2, 5000, 2000); },
  cling: (o) => { nz(o, 0.05, 0.16, 2400, 900, "bandpass", 2); tone(o, 540, 0.05, "square", 0.04, 420); }, slip: (o) => tone(o, 900, 0.3, "sine", 0.1, 280),
  stomp: (o) => { tone(o, 62, 0.42, "sine", 1.1, 26); nz(o, 0.3, 0.8, 320, 60); nz(o, 0.06, 0.3, 1400, 300); }, stompsoft: (o) => { tone(o, 52, 0.4, "sine", 0.8, 24); nz(o, 0.3, 0.4, 220, 50); },
  squash: (o) => { nz(o, 0.12, 0.7, 900, 200); tone(o, 420, 0.16, "sawtooth", 0.16, 70); tone(o, 130, 0.4, "triangle", 0.3, 520, 0.42); tone(o, 260, 0.3, "sine", 0.18, 700, 0.5); },
  star: (o) => arp(o, [1568, 1319, 1568, 1175, 1319], 0.16, 0.07, 0.1, "sine"), hurtf: (o) => { tone(o, 1150, 0.16, "sawtooth", 0.09, 520); tone(o, 780, 0.12, "triangle", 0.12, 420, 0.08); },
  slurp: (o) => { tone(o, 240, 0.34, "sine", 0.24, 780); nz(o, 0.34, 0.24, 700, 2300, "bandpass", 5); }, crunch: (o) => { for (let i = 0; i < 3; i++) nz(o, 0.045, 0.4, rnd(1800, 2800), 900, "bandpass", 1.6, i * 0.09); }, yumf: (o) => arp(o, [523, 659, 880, 1047], 0.2, 0.17), burp: (o) => { tone(o, 150, 0.18, "sawtooth", 0.1, 95); },
  pickup: (o) => { tone(o, 440, 0.08, "triangle", 0.2, 620); tone(o, 740, 0.1, "triangle", 0.16, 940, 0.07); }, drop: (o) => { tone(o, 420, 0.1, "triangle", 0.18, 210); nz(o, 0.06, 0.2, 900, 300); }, place: (o) => { nz(o, 0.06, 0.25, 700, 250); arp(o, [392, 494, 587, 784], 0.3, 0.17, 0.08); },
  found: (o) => arp(o, [587, 740, 880, 1175], 0.42, 0.15, 0.11), homey: (o) => { arp(o, [392, 494, 587, 784, 988], 0.6, 0.15, 0.12); tone(o, 196, 1.2, "sine", 0.18); }, tip: (o) => arp(o, [880, 1175], 0.14, 0.08, 0.08, "sine"),
  squeak: (o) => { const f = rnd(1200, 1500); tone(o, f, 0.09, "triangle", 0.13, f * 1.4); tone(o, f * 1.2, 0.1, "triangle", 0.1, f * 0.9, 0.11); }, babble: (o) => { for (let i = 0; i < 4; i++) { const f = rnd(700, 1150); tone(o, f, 0.07, "triangle", 0.1, f * rnd(0.8, 1.3), i * 0.085); } }, bugs: (o) => { for (let i = 0; i < 5; i++) tone(o, rnd(300, 420), 0.05, "square", 0.045, rnd(260, 480), i * 0.06); }, old: (o) => { for (let i = 0; i < 4; i++) { const f = rnd(330, 520); tone(o, f, 0.1, "triangle", 0.14, f * rnd(0.85, 1.15), i * 0.12); } },
  heart: (o) => arp(o, [659, 831, 988, 1319], 0.5, 0.14, 0.13, "sine"), egg: (o) => { arp(o, [988, 1319, 1568], 0.3, 0.12, 0.09, "sine"); }, hatch: (o) => { nz(o, 0.05, 0.4, 3500, 1500, "bandpass", 2); arp(o, [784, 988, 1319, 1568], 0.24, 0.13, 0.08); },
  bark: (o) => { for (const at of [0, 0.24]) { tone(o, 330, 0.13, "sawtooth", 0.5, 150, at); nz(o, 0.13, 0.7, 1100, 400, "bandpass", 1.2, at); } }, sniff: (o) => { for (let i = 0; i < 3; i++) nz(o, 0.11, 0.35, 1500, 3000, "bandpass", 1.5, i * 0.16); }, scratch: (o) => { for (let i = 0; i < 6; i++) nz(o, 0.06, 0.45, 2300, 900, "bandpass", 1.4, i * 0.11); }, shake: (o) => { for (let i = 0; i < 9; i++) nz(o, 0.05, 0.45, 900, 1800, "bandpass", 1, i * 0.07); },
  meow: (o) => { tone(o, 520, 0.22, "sawtooth", 0.16, 760); tone(o, 760, 0.42, "sawtooth", 0.15, 400, 0.2); tone(o, 1040, 0.5, "sine", 0.06, 800, 0.12); }, hiss: (o) => nz(o, 0.5, 0.5, 4800, 3500, "highpass", 0.7), swipe: (o) => nz(o, 0.24, 0.8, 500, 2600, "bandpass", 1.1),
  tweet: (o) => { const f = rnd(2300, 3000); for (let i = 0; i < 4; i++) tone(o, f, 0.08, "sine", 0.09, f * rnd(1.1, 1.4), i * 0.12); }, peck: (o) => { tone(o, 700, 0.05, "square", 0.2, 260); nz(o, 0.05, 0.5, 2600, 800); }, flap: (o) => { for (let i = 0; i < 4; i++) nz(o, 0.07, 0.4, 500, 1100, "bandpass", 1, i * 0.09); },
  spidr: (o) => { for (let i = 0; i < 8; i++) nz(o, 0.025, 0.25, 3200, 2000, "bandpass", 3, i * 0.05); tone(o, 190, 0.3, "sawtooth", 0.08, 90); }, dropl: (o) => { tone(o, 900, 0.1, "sine", 0.3, 320); nz(o, 0.12, 0.35, 2600, 800, "bandpass", 1); }, toot: (o) => { for (const f of [523, 659, 784]) tone(o, f, 0.5, "triangle", 0.1); }, kick: (o) => { tone(o, 190, 0.14, "sine", 0.7, 70); nz(o, 0.04, 0.4, 2000, 700); }, door: (o) => { tone(o, 130, 0.7, "sawtooth", 0.05, 190); nz(o, 0.12, 0.4, 500, 200, "lowpass", 1, 0.6); },
  sprayf: (o) => nz(o, 1.1, 0.6, 5500, 3800, "highpass", 0.6), combf: (o) => { for (let i = 0; i < 12; i++) tone(o, 900 + i * 60, 0.05, "square", 0.05, 700, i * 0.04); }, suck: (o) => { nz(o, 0.7, 1, 400, 4200, "bandpass", 2); tone(o, 200, 0.7, "sawtooth", 0.2, 1200); }, pop: (o) => { tone(o, 300, 0.1, "sine", 0.4, 900); nz(o, 0.06, 0.4, 1500, 3000); },
  tick: (o) => tone(o, 1800, 0.02, "sine", 0.04), yawn: (o) => { tone(o, 520, 0.3, "sine", 0.13, 700); tone(o, 700, 0.6, "sine", 0.12, 340, 0.28); }, wake: (o) => arp(o, [523, 659, 784, 1047], 0.32, 0.12, 0.13, "sine"), farewell: (o) => { [523, 494, 440, 392, 440, 523, 659, 784].forEach((f, i) => { tone(o, f, 0.9, "sine", 0.16, 0, i * 0.36); if (i % 2 === 0) tone(o, f / 2, 1.2, "triangle", 0.1, 0, i * 0.36); }); }, page: (o) => nz(o, 0.18, 0.25, 1800, 4200, "bandpass", 0.8), ui: (o) => tone(o, 700, 0.04, "triangle", 0.09, 880), ok: (o) => { tone(o, 620, 0.06, "triangle", 0.13); tone(o, 930, 0.1, "triangle", 0.12, 0, 0.06); },
  cricket: (o) => { for (let i = 0; i < 5; i++) tone(o, 4300, 0.03, "sine", 0.03, 4200, i * 0.05); }, creak: (o) => tone(o, 95, 0.5, "sawtooth", 0.05, 130),
});
Object.assign(ECHO, { stomp: 1, bark: 1, meow: 1, found: 1, farewell: 1, homey: 1, heart: 1 });

/* glasni daljni zvoki velikanov: razdalja se skrči, da korak slišiš že iz druge sobe */
const _q = V(0, 0, 0);
export function far(name, pos, vol = 1, k = 0.12) { let c = views[0].cam.position; if (layout.n > 1 && views[1].cam.position.distanceToSquared(pos) < c.distanceToSquared(pos)) c = views[1].cam.position; _q.copy(pos).sub(c).multiplyScalar(k).add(c); sfx(name, _q, vol); }

/* ---------- zanke ---------- */
const LOOPS = {}; let on = false;
function mk(A, name) {
  const g = A.createGain(); g.gain.value = 0; g.connect(musicOut()); const noise = () => { const b = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = A.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s; }, flt = (t, f, q = 0.8) => { const x = A.createBiquadFilter(); x.type = t; x.frequency.value = f; x.Q.value = q; return x; }, osc = (t, f, v) => { const o = A.createOscillator(), a = A.createGain(); o.type = t; o.frequency.value = f; a.gain.value = v; o.connect(a); o.start(); return [o, a]; };
  if (name === "vac") { noise().connect(flt("bandpass", 900, 0.6)).connect(g); osc("sawtooth", 148, 0.13)[1].connect(g); osc("sawtooth", 223, 0.06)[1].connect(g); }
  else if (name === "robot") { const v = A.createGain(); v.gain.value = 0.35; noise().connect(flt("bandpass", 1500, 1.5)).connect(v).connect(g); osc("triangle", 330, 0.1)[1].connect(g); }
  else if (name === "rain") { const v = A.createGain(); v.gain.value = 0.5; noise().connect(flt("highpass", 1800, 0.5)).connect(v).connect(g); }
  else if (name === "hum") { osc("sine", 60, 0.6)[1].connect(g); osc("triangle", 121, 0.12)[1].connect(g); }
  else if (name === "fire") { const v = A.createGain(); v.gain.value = 0.6; noise().connect(flt("lowpass", 420, 0.6)).connect(v).connect(g); }
  else if (name === "tv") { const v = A.createGain(); v.gain.value = 0.3; noise().connect(flt("bandpass", 520, 4)).connect(v).connect(g); const [o, a] = osc("sine", 3.1, 0.2); o.frequency.value = 3.1; a.connect(v.gain); }
  else if (name === "snore" || name === "purr") { const v = A.createGain(); v.gain.value = 0.25; noise().connect(flt("lowpass", name === "purr" ? 260 : 340, 1.2)).connect(v).connect(g); const [, a] = osc("sine", name === "purr" ? 23 : 0.32, name === "purr" ? 0.35 : 0.3); a.connect(v.gain); }
  else if (name === "train") { const v = A.createGain(); v.gain.value = 0.15; noise().connect(flt("bandpass", 1100, 2)).connect(v).connect(g); const [, a] = osc("square", 7, 0.15); a.connect(v.gain); }
  else if (name === "wind") { const v = A.createGain(); v.gain.value = 0.35; noise().connect(flt("bandpass", 380, 0.5)).connect(v).connect(g); }
  return { g, v: 0 };
}
const NAMES = ["vac", "robot", "rain", "hum", "fire", "tv", "snore", "purr", "train", "wind"];
export function loop(name, vol) { if (!on) return; const l = LOOPS[name]; if (!l) return; const v = clamp(vol, 0, 1); if (Math.abs(v - l.v) < 0.004 && !(v === 0 && l.v)) return; l.v = v; l.g.gain.setTargetAtTime(v, l.g.context.currentTime, 0.12); }
export function hush() { for (const n of NAMES) loop(n, 0); }
const start = () => { const A = audio(); if (!A || on) return; on = true; for (const n of NAMES) LOOPS[n] = mk(A, n); };
for (const e of ["pointerdown", "keydown"]) window.addEventListener(e, () => setTimeout(start, 0), { once: true }); window.addEventListener("gamepadconnected", () => { try { start(); } catch (e) {} }, { once: true });

/* ---------- glasba: brenkala in piščal; 0 dan, 1 tiho, 2 nevarnost, 3 noč ---------- */
const hz = (m) => 440 * 2 ** ((m - 69) / 12), CH = [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], MEL = [12, -1, 16, 14, 12, -1, 7, 9, 12, -1, 14, 16, 19, -1, 16, -1, 17, -1, 16, 14, 12, 9, -1, 7, 11, -1, 14, 12, 7, -1, -1, -1], LUL = [16, -1, -1, 14, 12, -1, -1, -1, 14, -1, -1, 12, 9, -1, -1, -1, 12, -1, 9, -1, 7, -1, -1, -1, 9, -1, 11, -1, 12, -1, -1, -1];
const pl = (o, m, v, at, d = 0.32) => { tone(o, hz(m), d, "triangle", v, 0, at); tone(o, hz(m) * 2, d * 0.45, "sine", v * 0.35, 0, at); };
music.play = (i, at, m) => {
  const o = musicOut(), b = i % 16, bar = (i >> 4) % 8, c = CH[bar % 4], R = 48;
  if (m === 3) { const n = LUL[(i >> 1) % 32]; if (b % 8 === 0) for (const k of c) tone(o, hz(R + 12 + k), 2.6, "sine", 0.022, 0, at); if (i % 2 === 0 && n >= 0) { tone(o, hz(R + 24 + n), 1.1, "sine", 0.05, 0, at); tone(o, hz(R + 36 + n), 0.5, "sine", 0.01, 0, at); } return 0.21; }
  if (m === 2) { if (b % 4 === 0) tone(o, hz(R - 12 + [0, 0, 1, -1][bar % 4]), 0.2, "sawtooth", 0.075, 0, at); if (b % 4 === 2) pl(o, R + 12 + (b % 8 === 2 ? 1 : 0), 0.045, at, 0.12); if (b % 2) nz(o, 0.025, 0.045, 7000, 5000, "highpass", 1, at); if (b === 0) tone(o, 90, 0.2, "sine", 0.24, 40, at); return 0.115; }
  const rest = bar >= 6, q = m === 1; if (b % 8 === 0) pl(o, R + c[0] - (b ? 5 : 0), 0.085, at, 0.5); if (!q && (b % 8 === 4 || b % 8 === 7)) for (const k of c) pl(o, R + 12 + k, 0.02, at, 0.13); if (q && b % 8 === 4) pl(o, R + 12 + c[1], 0.03, at, 0.15);
  const n = MEL[(i >> 1) % 32]; if (!rest && i % 2 === 0 && n >= 0 && (!q || b % 8 === 0)) { tone(o, hz(R + 12 + n), 0.26, "sine", 0.05, 0, at); tone(o, hz(R + 24 + n), 0.1, "triangle", 0.013, 0, at); }
  if (!q && b % 4 === 2) nz(o, 0.025, 0.018, 8000, 6000, "highpass", 1, at); return 0.158;
};
export const ambient = (out, night) => (out ? (night ? "cricket" : "tweet") : night ? pick(["creak", "tick", "tick"]) : "tick");
