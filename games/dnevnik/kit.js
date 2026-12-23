/* ===========================================================
   ANDREJEV DNEVNIK ŽIVALI — orodje za modele živali.
   Koža iz polja razdalj in gibanje sta iz games/levcek/animals.js;
   tu so dodane mirne drže, ki jih potrebuje opazovalec narave.
   =========================================================== */
import { THREE, TAU, lerp, clamp, smooth, damp, rnd } from "../sokol/core.js";
import * as A from "../levcek/animals.js";
export { THREE, TAU, lerp, clamp, smooth, damp, rnd };
export const { Skin, V3, C, mix, n3, rng, furMat, eye, lid, eyes, frame, isLeg, set, template, make, catSkin, COAT, TEX, detail, face, ACTS, POSE, pulse } = A;
const { sin, cos, max, abs, PI } = Math, add = A.poseAdd, foot = A.poseFoot;
export { add as poseAdd, foot as poseFoot };

/* q = napredek enkratnega dejanja 0..1 (tu se ne uporablja), t = čas živali v sekundah, I = podatki vrste */
Object.assign(POSE, {
  /* igra: prikloni se spredaj, poskoči, pomaha z repom */
  play(q, t) { const c = (t * 0.45) % 1, b = pulse(c, 0, 0.12, 0.4, 0.5), j = pulse(c, 0.5, 0.58, 0.66, 0.8), k = pulse(c, 0.8, 0.86, 0.92, 1); add({ y: -0.16 * b + 0.2 * j - 0.1 * k, pit: -0.3 * b + 0.12 * j, nk: 0.34 * b, hd: 0.1 * b, jaw: 0.3 * (b + j), hyaw: 0.4 * sin(t * 2.6) * b, hroll: 0.25 * sin(t * 3.1), ear: 0.2 * j, tp: -0.45, roll: 0.06 * sin(t * 5) * b }); foot(0, 0.12 * j, -0.3 * b, 0.3 * b, 0, 0.06 * b); foot(1, 0.12 * j + 0.16 * b * max(0, sin(t * 9)), -0.26 * b, 0.3 * b, 0, -0.06 * b); foot(2, 0.16 * j, 0.1 * j, -0.3 * j, -0.3 * j); foot(3, 0.16 * j, 0.14 * j, -0.3 * j, -0.3 * j); },
  /* ureja si dlako: glava k boku */
  groom(q, t) { const s = sin(t * 0.35) > 0 ? 1 : -1, c = sin(t * 7); add({ y: -0.05, cyaw: 0.2 * s, hyaw: 1.15 * s, nk: -0.2 + 0.05 * c, hd: -0.25 + 0.06 * c, hroll: 0.3 * s, jaw: 0.12 + 0.08 * c, tng: 0.5 + 0.4 * c, lid: 0.45, ear: 0.15 }); },
  /* oglaša se */
  call(q, t) { const c = (t * 0.55) % 1, o = pulse(c, 0.08, 0.2, 0.5, 0.66); add({ nk: 0.1 + 0.14 * o, hd: 0.06 + 0.22 * o, jaw: 0.75 * o + 0.03 * o * sin(t * 40), ch: 0.03 * o, ear: 0.3 * o, lid: 0.25 * o }); },
  /* straži: dvignjena glava, gleda naokoli */
  watch(q, t) { const l = sin(t * 0.5) + 0.35 * sin(t * 1.27); add({ nk: 0.16, hd: -0.06, hyaw: 0.75 * clamp(l * 1.3, -1, 1), ear: -0.6 + 0.25 * sin(t * 2.1) }); foot(1, 0.08 * smooth(0.6, 0.9, sin(t * 0.31)), -0.05, -0.5 * smooth(0.6, 0.9, sin(t * 0.31)), -0.3 * smooth(0.6, 0.9, sin(t * 0.31))); },
  /* koplje */
  dig(q, t) { const a = sin(t * 11), b = sin(t * 11 + PI); add({ y: -0.12, pit: -0.16, gnd: 0.8, ghd: 0.2, hyaw: 0.1 * sin(t * 1.3), ear: 0.2, lid: 0.2, tp: -0.3 }); foot(0, 0.14 * max(0, a), -0.2 + 0.16 * cos(t * 11), 0.4, 0.2, 0.03); foot(1, 0.14 * max(0, b), -0.2 + 0.16 * cos(t * 11 + PI), 0.4, 0.2, -0.03); },
  /* boža mladička s smrčkom */
  care(q, t) { const c = sin(t * 1.6); add({ y: -0.05, gnd: 0.62, ghd: 0.15 + 0.1 * c, hyaw: 0.28 * sin(t * 0.7), hroll: 0.2 * c, lid: 0.55, jaw: 0.08 + 0.06 * sin(t * 8), tng: 0.5 + 0.4 * sin(t * 8), ear: 0.05, tp: 0.05 * c }); foot(0, 0, -0.12); foot(1, 0, 0.05); },
  /* se sonči: leži z dvignjeno glavo in priprtimi očmi */
  bask(q, t, I) { POSE.lie(q, t, I); add({ nk: 0.08, hd: 0.1 + 0.03 * sin(t * 0.8), hyaw: 0.2 * sin(t * 0.3), lid: 0.8, ear: 0.1 }); },
});
for (const k of ["play", "groom", "call", "watch", "dig", "care", "bask"]) if (!ACTS.includes(k)) ACTS.push(k);

/* mladič iz istega modela: manjši, z večjo glavo */
export function makeYoung(m, s = 0.5, head = 1.28) { m.scale.setScalar(s); const h = m.userData.B && m.userData.B.head; if (h) h.scale.setScalar(head); const u = m.userData; u.r *= s; u.h *= s; u.len *= s; u.young = true; return m; }
/* pero: od a do b, širina w, barvi, uteži kosti W ([[kost, utež] ×4]); za krila, repe in čope (glej vultureSkin v levcek/animals.js) */
export function feather(S, a, b, w, c0, c1, W, o = {}) { const m = a.clone().lerp(b, 0.5); m.y += o.arch ?? 0.012; S.tube([a, m, b], (t) => w * (0.45 + 0.55 * sin(Math.min(1, t * 1.6 + 0.15) * PI * 0.5)) * (t > 0.82 ? Math.sqrt(max(0, 1 - ((t - 0.82) / 0.185) ** 2)) : 1), (t) => { const c = [...C(c0)]; mix(c, c1, t); return c; }, W, { n: o.n || 5, seg: 4, flat: o.flat ?? 0.07, up: o.up || V3(0, 1, 0), fu: 0.7, gl: o.gl || 0 }); }
export const W1 = (S, ...l) => { const r = l.map(([n, k]) => [S.bi[n], k]); while (r.length < 4) r.push([0, 0]); return r; };
