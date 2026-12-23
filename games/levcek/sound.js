/* ===========================================================
   LAČNI LEVČEK — zvoki živali in glasba (kalimba + bobni), vse sproti
   =========================================================== */
import { SND, ECHO, tone, nz, rnd, pick, music, musicOut } from "../sokol/core.js";

const growl = (o, f, d, v) => { for (let i = 0; i < 3; i++) { tone(o, f * (1 + i * 0.5) * rnd(0.97, 1.03), d, "sawtooth", v / (1 + i), f * 0.55); } nz(o, d, v * 0.9, f * 7, f * 2.4, "bandpass", 1.2); };
Object.assign(SND, {
  rawr: (o) => { growl(o, 150, 0.75, 0.42); tone(o, 260, 0.35, "sawtooth", 0.16, 190); }, bigroar: (o) => { growl(o, 82, 1.5, 0.6); nz(o, 1.3, 0.6, 500, 140); },
  grr: (o) => { for (let i = 0; i < 7; i++) tone(o, rnd(70, 88), 0.09, "sawtooth", 0.16, 55, i * 0.07); }, mew: (o) => { tone(o, 480, 0.3, "triangle", 0.16, 330); tone(o, 960, 0.26, "sine", 0.05, 640); },
  tummy: (o) => { for (let i = 0; i < 6; i++) tone(o, rnd(60, 120), rnd(0.1, 0.22), "triangle", 0.4, rnd(45, 90), i * 0.12); },
  leap: (o) => { nz(o, 0.28, 0.4, 500, 2100, "bandpass", 1.2); tone(o, 210, 0.16, "sawtooth", 0.09, 320); }, claw: (o) => { nz(o, 0.14, 0.55, 1200, 4200, "bandpass", 1.6); },
  catch: (o) => { nz(o, 0.22, 0.8, 700, 120); tone(o, 130, 0.2, "sine", 0.7, 50); [523, 659, 784].forEach((f, i) => tone(o, f, 0.22, "triangle", 0.2, 0, 0.1 + i * 0.07)); },
  munch: (o) => { for (let i = 0; i < 3; i++) nz(o, 0.07, 0.4, 1500, 500, "bandpass", 1.4, i * 0.13); }, gulp: (o) => { tone(o, 210, 0.12, "sine", 0.35, 480); tone(o, 480, 0.1, "sine", 0.2, 220, 0.11); },
  yum: (o) => [392, 523, 659, 784].forEach((f, i) => tone(o, f, 0.25, "triangle", 0.24, 0, i * 0.07)), lap: (o) => { nz(o, 0.09, 0.25, 900, 2400, "bandpass", 3); tone(o, 700, 0.06, "sine", 0.1, 1100); },
  snort: (o) => { nz(o, 0.16, 0.45, 2600, 900, "bandpass", 1.5); tone(o, 330, 0.12, "sawtooth", 0.06, 240); }, hoof: (o) => { nz(o, 0.05, 0.25, 700, 200); },
  giggle: (o) => { for (let i = 0; i < 6; i++) tone(o, rnd(560, 640) + i * 45, 0.09, "sawtooth", 0.1, 420 + i * 40, i * 0.11); }, yelp: (o) => { tone(o, 700, 0.14, "sawtooth", 0.16, 1200); tone(o, 1100, 0.2, "sawtooth", 0.12, 500, 0.13); },
  splash: (o) => { nz(o, 0.4, 0.7, 2600, 500, "bandpass", 0.7); }, snap: (o) => { nz(o, 0.06, 1, 2200, 700); tone(o, 160, 0.12, "square", 0.3, 60); nz(o, 0.5, 0.5, 1800, 400, "bandpass", 0.7, 0.05); },
  step: (o) => nz(o, 0.05, 0.1, 500, 200), rustle: (o) => nz(o, 0.16, 0.14, 3800, 5600, "highpass", 0.7),
  chirp: (o) => { const f = rnd(2200, 3400); for (let i = 0; i < 3; i++) tone(o, f, 0.07, "sine", 0.05, f * 1.25, i * 0.11); }, cricket: (o) => { for (let i = 0; i < 5; i++) tone(o, 4300, 0.03, "sine", 0.03, 4200, i * 0.05); },
  paw: (o) => [784, 988, 1175, 1568].forEach((f, i) => tone(o, f, 0.3, "sine", 0.22, 0, i * 0.07)), deliver: (o) => [330, 440, 554, 659].forEach((f, i) => tone(o, f, 0.3, "triangle", 0.26, 0, i * 0.08)),
});
Object.assign(ECHO, { rawr: 1, bigroar: 1, giggle: 1, yelp: 1 });
/* kalimba v pentatoniki in bobni; mood 0 mirno, 1 plazenje, 2 lov ali boj, 3 noč */
const hz = (m) => 440 * 2 ** ((m - 69) / 12), P = [0, 2, 4, 7, 9, 12, 14, 16], TUNE = [0, 2, 4, 2, 5, 4, 2, -1, 1, 3, 4, 3, 2, 0, -1, -1, 5, 4, 5, 7, 5, 4, 2, -1, 4, 3, 2, 1, 0, -1, 0, -1], BASS = [48, 48, 53, 50];
const kal = (o, m, v, at) => { tone(o, hz(m), 0.7, "sine", v, 0, at); tone(o, hz(m) * 3, 0.12, "sine", v * 0.25, 0, at); }, drum = (o, f, v, at) => { tone(o, f, 0.17, "sine", v, f * 0.45, at); nz(o, 0.04, v * 0.4, f * 9, f * 4, "bandpass", 1, at); };
music.play = (i, at, m) => {
  const o = musicOut(), b = i % 16, bar = (i >> 4) % 4, t = TUNE[(i >> (m === 2 ? 0 : 1)) % 32], root = m === 3 ? BASS[bar] - 3 : BASS[bar];
  if (b === 0) { tone(o, hz(root - 12), 2.4, "triangle", 0.07, 0, at); tone(o, hz(root - 5), 2.2, "sine", 0.035, 0, at); }
  if ((m === 2 || i % 2 === 0) && t >= 0 && (m !== 1 || b % 4 === 0) && (m !== 3 || bar % 2 === 0)) kal(o, 72 + P[t] + (m === 3 ? -3 : 0), m === 2 ? 0.045 : 0.06, at);
  if (m === 0) { if (b === 0 || b === 6 || b === 10) drum(o, 95, 0.12, at); if (b === 4 || b === 12) drum(o, 190, 0.05, at); }
  else if (m === 1) { if (b === 0 || b === 3) drum(o, 70, 0.17, at); }
  else if (m === 2) { if (b % 4 === 0) drum(o, 80, 0.26, at); if (b % 4 === 2 || b === 7 || b === 13) drum(o, 170, 0.12, at); if (b % 2) nz(o, 0.03, 0.03, 9000, 7000, "highpass", 1, at); }
  return m === 2 ? 0.125 : m === 1 ? 0.19 : 0.17;
};
export const ambient = (night) => (night ? "cricket" : pick(["chirp", "chirp", "cricket"]));
