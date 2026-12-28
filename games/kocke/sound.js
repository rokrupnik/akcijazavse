/* ===========================================================
   KOCKOGRAD — zvoki kock, vozil in živali ter glasba, vse sproti
   =========================================================== */
import { SND, ECHO, tone, nz, rnd, pick, music, musicOut, audio, clamp, lerp } from "../sokol/core.js";

/* zvok snovi: korak, postavi, razbij, trkaj */
const MATS = { stone: [900, 260, 190, "triangle"], grass: [1500, 500, 0, ""], sand: [2600, 1300, 0, ""], snow: [3400, 1700, 0, ""], wood: [700, 220, 260, "triangle"], glass: [5200, 2600, 1500, "sine"], cloth: [700, 300, 0, ""], metal: [2600, 1100, 820, "triangle"], water: [1100, 380, 0, ""] };
for (const k in MATS) {
  const [a, b, f, t] = MATS[k];
  SND["st_" + k] = (o) => { nz(o, 0.07, 0.17, a * rnd(0.85, 1.15), b, "lowpass", 0.8); if (f) tone(o, f * rnd(0.45, 0.55), 0.04, t, 0.04, f * 0.4); };
  SND["pl_" + k] = (o) => { nz(o, 0.07, 0.4, a * rnd(0.9, 1.1), b); tone(o, (f || 160) * rnd(0.95, 1.05), 0.09, "sine", 0.3, (f || 160) * 0.55); };
  SND["bk_" + k] = (o) => { nz(o, 0.16, 0.55, a * 1.3, b * 0.7); if (k === "glass") for (let i = 0; i < 4; i++) tone(o, rnd(1800, 3400), 0.1, "sine", 0.07, 0, i * 0.03); else tone(o, (f || 130) * rnd(0.8, 0.95), 0.12, "triangle", 0.22, (f || 130) * 0.4); for (let i = 0; i < 2; i++) nz(o, 0.04, 0.2, a, b, "bandpass", 1.2, 0.06 + i * 0.05); };
  SND["tap_" + k] = (o) => { nz(o, 0.05, 0.3, a, b, "bandpass", 1.1); if (f) tone(o, f * rnd(0.9, 1.1), 0.04, t, 0.1, f * 0.7); };
}
const arp = (l, type, v, d, st) => (o) => l.forEach((f, i) => tone(o, f, d, type, v, 0, i * st));
Object.assign(SND, {
  no: (o) => { tone(o, 240, 0.09, "triangle", 0.18, 190); tone(o, 190, 0.12, "triangle", 0.16, 150, 0.09); }, pop: (o) => tone(o, rnd(380, 460), 0.09, "sine", 0.35, 900), turn: (o) => { tone(o, 500, 0.05, "triangle", 0.18, 760); }, undo: (o) => { tone(o, 660, 0.09, "triangle", 0.2, 440); tone(o, 440, 0.1, "triangle", 0.18, 330, 0.07); }, redo: (o) => { tone(o, 440, 0.09, "triangle", 0.2, 660); tone(o, 660, 0.1, "triangle", 0.18, 880, 0.07); },
  whoosh: (o) => nz(o, 0.35, 0.3, 500, 2200, "bandpass", 1.1), magic: arp([659, 880, 1175, 1568], "sine", 0.16, 0.35, 0.055), build: arp([392, 523, 659, 784], "triangle", 0.22, 0.25, 0.08), leaf: (o) => nz(o, 0.2, 0.3, 3600, 1800, "bandpass", 0.8), splash: (o) => { nz(o, 0.45, 0.7, 2600, 500, "bandpass", 0.7); tone(o, 300, 0.2, "sine", 0.2, 90); }, hot: (o) => nz(o, 0.5, 0.4, 5200, 1600, "highpass", 0.7),
  door: (o) => { tone(o, 210, 0.08, "sawtooth", 0.05, 290); nz(o, 0.06, 0.35, 700, 250, "lowpass", 1, 0.1); }, start: (o) => { for (let i = 0; i < 4; i++) nz(o, 0.05, 0.2, 900, 500, "bandpass", 2, i * 0.08); tone(o, 70, 0.4, "sawtooth", 0.2, 130, 0.34); }, turbo: (o) => { nz(o, 0.6, 0.45, 600, 3200, "bandpass", 1); tone(o, 220, 0.4, "sawtooth", 0.12, 660); }, bump: (o) => { nz(o, 0.13, 0.7, 900, 160); tone(o, 110, 0.14, "sine", 0.5, 45); },
  chest: (o) => { nz(o, 0.12, 0.3, 600, 300, "bandpass", 2); arp([523, 659, 784, 1047, 1319], "triangle", 0.22, 0.4, 0.09)(o); }, part: arp([587, 784, 988], "triangle", 0.24, 0.25, 0.07), idea: arp([784, 988, 1175, 1568, 1175, 1568], "sine", 0.2, 0.3, 0.08), found: arp([392, 523, 659, 784, 1047], "triangle", 0.2, 0.5, 0.11), cp: arp([880, 1320], "square", 0.09, 0.1, 0.06), lap: arp([784, 988, 1175, 1568], "square", 0.1, 0.22, 0.09), go: (o) => tone(o, 1040, 0.4, "square", 0.12), cd: (o) => tone(o, 520, 0.14, "square", 0.12), heart: arp([660, 990], "sine", 0.18, 0.2, 0.09),
  bark: (o) => { for (const a of [0, 0.17]) { tone(o, 430, 0.09, "sawtooth", 0.18, 240, a); nz(o, 0.07, 0.2, 1200, 500, "bandpass", 1, a); } }, meow: (o) => { tone(o, 520, 0.22, "triangle", 0.2, 820); tone(o, 820, 0.28, "triangle", 0.18, 430, 0.2); }, moo: (o) => { tone(o, 150, 0.8, "sawtooth", 0.14, 118); tone(o, 300, 0.7, "triangle", 0.1, 236); }, baa: (o) => { for (let i = 0; i < 6; i++) tone(o, 390 + (i % 2) * 40, 0.08, "sawtooth", 0.08, 370, i * 0.075); }, oink: (o) => { for (const a of [0, 0.15]) nz(o, 0.1, 0.35, 700, 380, "bandpass", 4, a); }, cluck: (o) => { for (const a of [0, 0.12, 0.24]) tone(o, 640, 0.06, "square", 0.05, 460, a); }, quack: (o) => { for (const a of [0, 0.16]) tone(o, 420, 0.11, "sawtooth", 0.12, 310, a); }, chirp: (o) => { const f = rnd(2300, 3300); for (let i = 0; i < 3; i++) tone(o, f, 0.07, "sine", 0.05, f * 1.25, i * 0.11); }, yip: (o) => tone(o, 760, 0.12, "triangle", 0.16, 1200), cricket: (o) => { for (let i = 0; i < 5; i++) tone(o, 4300, 0.03, "sine", 0.025, 4200, i * 0.05); },
  talk: (o) => { for (let i = 0; i < 4; i++) tone(o, rnd(260, 420), 0.07, "triangle", 0.14, rnd(240, 440), i * 0.085); }, hey: (o) => { tone(o, 380, 0.1, "triangle", 0.22, 560); tone(o, 560, 0.16, "triangle", 0.2, 380, 0.1); }, snore: (o) => nz(o, 0.7, 0.12, 300, 600, "bandpass", 3),
  siren1: (o) => { tone(o, 480, 0.42, "square", 0.07, 482); tone(o, 640, 0.42, "square", 0.07, 642, 0.44); }, burner: (o) => nz(o, 0.4, 0.3, 700, 400), skid: (o) => { nz(o, 0.16, 0.13, 2100, 1700, "bandpass", 5); },
  win: (o) => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => { tone(o, f, 0.32, "triangle", 0.22, 0, i * 0.12); tone(o, f / 2, 0.3, "sine", 0.18, 0, i * 0.12); }),
});
Object.assign(ECHO, { chest: 1, found: 1, win: 1, idea: 1 });
/* hupe: vsako vozilo ima svojo */
const HORN = { avto: [440, 554], terenec: [330, 415], velikan: [165, 208, 247], strela: [587, 740], formula: [698, 880], tovornjak: [139, 175, 208], zabec: [262, 220], kombi: [523, 659, 784], gasilci: [392, 523], gradmobil: [294, 392, 494], traktor: [196, 247], letalo: [494, 622], balon: [784, 988] };
export function horn(id) { const n = "horn_" + id; if (!SND[n]) SND[n] = (o) => (HORN[id] || HORN.avto).forEach((f, i) => { tone(o, f, 0.34, "sawtooth", 0.1, f * 0.995, id === "kombi" || id === "zabec" ? i * 0.12 : 0); tone(o, f * 2, 0.3, "square", 0.03, 0, id === "kombi" || id === "zabec" ? i * 0.12 : 0); }); return n; }

/* motor vsakega igralca: dva oscilatorja in filter, tečejo ves čas (glasnost 0, ko ne vozi) */
const E = [null, null], TY = { avto: [44, 105], terenec: [40, 95], velikan: [30, 78], strela: [52, 150], formula: [66, 215], tovornjak: [30, 72], zabec: [40, 95], kombi: [42, 92], gasilci: [32, 80], gradmobil: [34, 85], traktor: [24, 58], letalo: [62, 118], balon: [0, 0] };
export function engine(i, c, gas, dt) {
  const ctx = getCtx(); if (!ctx) return; let e = E[i]; if (!e) { if (!c) return; const f = ctx.createBiquadFilter(), g = ctx.createGain(), a = ctx.createOscillator(), b = ctx.createOscillator(), h = ctx.createGain(); f.type = "lowpass"; f.Q.value = 1.2; a.type = "sawtooth"; b.type = "square"; h.gain.value = 0.35; g.gain.value = 0; a.connect(f); b.connect(h).connect(f); f.connect(g).connect(musicOut()); a.start(); b.start(); e = E[i] = { f, g, a, b, r: 0 }; }
  const t = ctx.currentTime; if (!c || !TY[c.id][0]) { e.g.gain.setTargetAtTime(0, t, 0.08); return; } const [lo, hi] = TY[c.id], v = Math.abs(c.sv) / c.D.v, gear = c.id === "letalo" ? v : (v * 3.4) % 1 * 0.55 + v * 0.55, r = clamp(gear * 0.8 + gas * 0.25 + (c.gnd ? 0 : 0.2), 0, 1.3); e.r = lerp(e.r, r, 1 - Math.exp(-dt * 8)); const f = lerp(lo, hi, e.r); e.a.frequency.setTargetAtTime(f, t, 0.03); e.b.frequency.setTargetAtTime(f * 0.5, t, 0.03); e.f.frequency.setTargetAtTime(240 + e.r * 900 + gas * 500, t, 0.05); e.g.gain.setTargetAtTime(0.035 + 0.05 * gas + 0.03 * v, t, 0.08);
}
let C0 = null; const getCtx = () => { if (!C0 || C0.state === "closed") { const o = musicOut(); C0 = o ? o.context : null; } return C0 && C0.state === "running" ? C0 : null; };
export const hushEngines = () => { const c = getCtx(); for (const e of E) if (e && c) e.g.gain.setTargetAtTime(0, c.currentTime, 0.05); };

/* glasba: 0 mirno raziskovanje, 1 vožnja, 2 dirka, 3 noč. Melodija nastaja sproti iz pentatonike, zato se ne ponavlja */
const hz = (m) => 440 * 2 ** ((m - 69) / 12), P = [0, 2, 4, 7, 9, 12, 14, 16, 19], CH = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]], CN = [[45, 48, 52], [41, 45, 48], [48, 52, 55], [43, 47, 50]]; let mel = 4, seedM = [];
const pl = (o, m, v, d, at) => { tone(o, hz(m), d, "triangle", v, 0, at); tone(o, hz(m) * 2, d * 0.5, "sine", v * 0.3, 0, at); };
music.play = (i, at, m) => {
  const o = musicOut(), b = i % 16, bar = (i >> 4) % 4, sec = (i >> 6) % 4, c = (m === 3 ? CN : CH)[bar]; if (i % 64 === 0) seedM = Array.from({ length: 16 }, () => (Math.random() < (m === 2 ? 0.75 : m === 1 ? 0.55 : 0.38) ? pick([-2, -1, -1, 1, 1, 2]) : 0));
  if (b === 0) { for (const k of c) tone(o, hz(k), m === 2 ? 1.2 : 2.6, "sine", 0.03, 0, at); tone(o, hz(c[0] - 12), 1.8, "triangle", 0.06, 0, at); }
  const s = seedM[b]; if (s && (sec !== 3 || m) && !(m === 3 && b % 4)) { mel = clamp(mel + s, 0, 8); if (b % 4 === 0) { let n = mel; for (let k = 0; k < 4; k++) if (!c.some((q) => (q - 48 - P[n] + 120) % 12 === 0)) n = (n + 1) % 9; mel = n; } pl(o, 60 + P[mel], m === 3 ? 0.03 : 0.042, m === 3 ? 0.9 : 0.42, at); }
  if (m < 2 && b % 4 === 2) tone(o, hz(c[(b >> 2) % 3] + 12), 0.3, "sine", 0.022, 0, at);
  if (m === 1 || m === 2) { if (b % 4 === 0) tone(o, hz(c[0] - 12), 0.2, "triangle", 0.09, 0, at); if (b % 8 === 0) tone(o, 110, 0.12, "sine", m === 2 ? 0.22 : 0.13, 42, at); if (b % 8 === 4) nz(o, 0.09, m === 2 ? 0.1 : 0.05, 3000, 1200, "bandpass", 0.8, at); if (b % 2) nz(o, 0.025, 0.02, 9000, 7000, "highpass", 1, at); }
  return m === 2 ? 0.115 : m === 1 ? 0.15 : m === 3 ? 0.25 : 0.19;
};
