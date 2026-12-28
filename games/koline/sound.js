/* ===========================================================
   MESAR NA KOLINAH — zvoki dela, dvorišča in mirna vaška glasba
   =========================================================== */
import { SND, ECHO, tone, nz, rnd, pick, music, musicOut } from "../sokol/core.js";
import "../levcek/sound.js";
const grunt = (n, v = 0.2) => (o) => { for (let i = 0; i < n; i++) { nz(o, 0.13, v, 620, 280, "bandpass", 2, i * 0.24); tone(o, rnd(85, 118), 0.13, "sawtooth", v * 0.45, 66, i * 0.24); } };
Object.assign(SND, {
  k_grunt: grunt(2), k_grunt1: grunt(1, 0.14), k_cluck: (o) => { for (let i = 0; i < 3; i++) tone(o, rnd(520, 640), 0.05, "sawtooth", 0.05, 420, i * 0.16); }, k_bark: (o) => { for (let i = 0; i < 2; i++) { tone(o, 330, 0.11, "sawtooth", 0.16, 190, i * 0.24); nz(o, 0.09, 0.2, 1100, 500, "bandpass", 1.4, i * 0.24); } },
  k_rooster: (o) => { [[620, 0.14, 0], [820, 0.14, 0.17], [930, 0.5, 0.34]].forEach(([f, d, t]) => { tone(o, f, d, "sawtooth", 0.06, f * 0.86, t); tone(o, f * 2, d, "sine", 0.03, f * 1.7, t); }); },
  k_knock: (o) => { for (let i = 0; i < 3; i++) { nz(o, 0.05, 0.7, 900, 300, "lowpass", 1, i * 0.2); tone(o, 190, 0.09, "triangle", 0.4, 120, i * 0.2); } },
  k_steel: (o) => { nz(o, 0.26, 0.16, 5200, 7600, "bandpass", 5); tone(o, 2900, 0.35, "sine", 0.045, 3300); tone(o, 4350, 0.25, "sine", 0.02, 4700); },
  k_cut: (o) => nz(o, 0.12, 0.12, 2400, 1500, "bandpass", 1.2), k_cutdone: (o) => { nz(o, 0.2, 0.18, 2600, 900, "bandpass", 1); tone(o, 180, 0.1, "triangle", 0.2, 110, 0.12); },
  k_saw: (o) => { nz(o, 0.24, 0.2, 1500, 2300, "bandpass", 2.2); nz(o, 0.2, 0.07, 4200, 5200, "bandpass", 3, 0.02); },
  k_pop: (o) => { nz(o, 0.05, 0.55, 1500, 300, "lowpass", 0.8); tone(o, 210, 0.09, "triangle", 0.4, 80); }, k_thud: (o) => { nz(o, 0.18, 0.4, 420, 120, "lowpass", 0.8); tone(o, 80, 0.16, "sine", 0.35, 48); }, k_straw: (o) => { for (let i = 0; i < 5; i++) nz(o, 0.06, 0.1, rnd(2600, 4800), 2200, "bandpass", 1.6, i * 0.05); },
  k_pour: (o) => { nz(o, 0.4, 0.12, 900, 1500, "bandpass", 1.2); for (let i = 0; i < 3; i++) tone(o, rnd(380, 620), 0.09, "sine", 0.05, rnd(700, 1000), i * 0.11); }, k_run: (o) => nz(o, 0.42, 0.055, 520, 760, "bandpass", 1.6), k_slosh: (o) => { nz(o, 0.22, 0.09, 600, 1200, "bandpass", 1.4); tone(o, rnd(260, 360), 0.1, "sine", 0.05, 480, 0.05); },
  k_rub: (o) => nz(o, 0.13, 0.09, 1800, 2800, "bandpass", 1.2), k_scrape: (o) => nz(o, 0.12, 0.16, 3000, 2200, "bandpass", 1.8), k_peel: (o) => { nz(o, 0.3, 0.14, 700, 1300, "bandpass", 1.1); nz(o, 0.2, 0.05, 3000, 3600, "bandpass", 1.4, 0.04); }, k_sweep: (o) => nz(o, 0.3, 0.14, 2600, 4200, "bandpass", 0.9),
  k_crank: (o) => { tone(o, 320, 0.03, "square", 0.05, 240); nz(o, 0.04, 0.18, 2300, 1500, "bandpass", 3); }, k_log: (o) => { tone(o, 240, 0.08, "triangle", 0.35, 150); nz(o, 0.06, 0.3, 1000, 500, "bandpass", 1.2); }, k_fire: (o) => { for (let i = 0; i < 4; i++) nz(o, 0.02, rnd(0.05, 0.16), 3200, 1200, "bandpass", 1.5, rnd(0, 0.7)); }, k_sizzle: (o) => nz(o, 0.6, 0.05, 5200, 6000, "highpass", 0.7),
  k_sip: (o) => { nz(o, 0.24, 0.12, 1300, 2600, "bandpass", 3); tone(o, 240, 0.1, "sine", 0.1, 150, 0.32); }, k_munch: (o) => { for (let i = 0; i < 3; i++) nz(o, 0.06, 0.2, 900, 600, "bandpass", 1.4, i * 0.15); }, k_plop: (o) => { tone(o, 300, 0.09, "sine", 0.22, 130); nz(o, 0.06, 0.16, 800, 400, "lowpass", 1); },
  k_coin: (o) => { tone(o, 1760, 0.12, "sine", 0.12); tone(o, 2640, 0.35, "sine", 0.1, 0, 0.06); }, k_star: (o) => { tone(o, 1319, 0.4, "triangle", 0.16, 1568); tone(o, 1976, 0.3, "sine", 0.06, 0, 0.08); }, k_done: (o) => [523, 659, 784].forEach((f, i) => tone(o, f, 0.4, "triangle", 0.16, 0, i * 0.09)), k_no: (o) => { tone(o, 300, 0.12, "triangle", 0.13, 260); tone(o, 250, 0.18, "triangle", 0.13, 210, 0.12); },
  k_bell: (o) => { for (let i = 0; i < 3; i++) for (const [m, v] of [[1, 0.16], [2.01, 0.08], [2.76, 0.05], [0.5, 0.1]]) tone(o, 392 * m, 1.9, "sine", v, 0, i * 1.3); }, k_moo: (o) => { tone(o, 150, 1.1, "sawtooth", 0.05, 118); }, k_wind: (o) => nz(o, 1.9, 0.05, 420, 260, "bandpass", 1.2), k_tit: (o) => { for (let i = 0; i < 3; i++) { tone(o, 4100, 0.09, "sine", 0.035, 4000, i * 0.24); tone(o, 3300, 0.09, "sine", 0.035, 3250, 0.11 + i * 0.24); } }, k_motor: (o) => { tone(o, 62, 0.22, "sawtooth", 0.11, 66); nz(o, 0.2, 0.08, 260, 220, "lowpass", 1); }, k_bike: (o) => { for (let i = 0; i < 2; i++) nz(o, 0.012, 0.12, 4200, 3000, "bandpass", 3, i * 0.09); }, k_ring: (o) => { for (let i = 0; i < 6; i++) tone(o, 2350, 0.07, "sine", 0.08, 2300, i * 0.055); }, k_door: (o) => { tone(o, 180, 0.4, "sawtooth", 0.03, 260); nz(o, 0.08, 0.35, 500, 200, "lowpass", 1, 0.4); }, k_boot: (o) => nz(o, 0.08, 0.15, 1500, 700, "bandpass", 1.1), k_snow: (o) => nz(o, 0.1, 0.15, 2700, 1300, "bandpass", 1.4),
});
for (const k of ["k_bell", "k_pop", "k_bark", "k_rooster"]) ECHO[k] = 1;
export const ambient = (ph) => (ph === "noc" ? pick(["k_wind", "k_wind"]) : pick(["k_tit", "k_tit", "k_wind", "k_cluck", "k_moo", "k_wind"]));
/* glasba: počasen valček z mehko harmoniko; mood 0 pot, 1 delo (tišje), 2 slovo od prašiča (samo dolgi toni), 3 kosilo, 4 večer */
const hz = (m) => 440 * 2 ** ((m - 69) / 12), CH = [[48, 52, 55], [48, 52, 55], [53, 57, 60], [55, 59, 62], [48, 52, 55], [45, 48, 52], [55, 59, 62], [48, 52, 55]];
const TUNE = [67, -1, 69, 67, 64, -1, 67, 72, 71, 69, -1, -1, 65, -1, 67, 69, -1, 65, 67, -1, 65, 62, -1, -1, 64, 65, 67, 72, -1, 67, 69, -1, 72, 76, -1, 74, 74, 72, 71, 69, -1, 67, 72, -1, -1, 67, -1, -1];
music.play = (i, at, mood) => {
  const o = musicOut(), b = i % 6, bar = (i / 6 | 0) % 8, ch = CH[bar], q = mood === 2, soft = mood === 1 ? 0.6 : mood === 4 ? 0.7 : 1;
  if (q) { if (b === 0 && bar % 2 === 0) for (const m of ch) tone(o, hz(m), 3.4, "sine", 0.03, 0, at); return 0.4; }
  if (b === 0) { tone(o, hz(ch[0] - 12), 0.9, "triangle", 0.075 * soft, 0, at); } else if (b === 2 || b === 4) for (const m of [ch[1], ch[2]]) { tone(o, hz(m), 0.32, "triangle", 0.024 * soft, 0, at); tone(o, hz(m) * 1.004, 0.3, "sawtooth", 0.0045 * soft, 0, at); }
  const n = TUNE[(i % 48)], play = (i / 48 | 0) % 3 !== 2 && !(mood === 1 && (i / 48 | 0) % 2); if (n > 0 && play) { tone(o, hz(n), 0.6, "triangle", 0.042 * soft, 0, at); tone(o, hz(n) * 1.005, 0.55, "sawtooth", 0.006 * soft, 0, at); if (mood === 3) tone(o, hz(n - 8 + (n % 2)), 0.5, "triangle", 0.018, 0, at); }
  return mood === 3 ? 0.21 : mood === 4 ? 0.32 : 0.265;
};
