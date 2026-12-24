/* ===========================================================
   ANDREJEV DNEVNIK ŽIVALI  (avtor: Andrej)
   Hodiš po svetu, iščeš živali, jih opazuješ, slikaš in zapišeš v zvezek.
   Miroljubna igra: nihče nikogar ne lovi in izgubiti se ne da.
   Pogon (izris, svet, vnos, zvok) je skupen z igrama Jekleni sokol in Lačni levček;
   živali: dnevnik/z-*.js, kraji: dnevnik/w-*.js, besedila: dnevnik/data.js.
   =========================================================== */
import { THREE, TAU, V, rnd, clamp, pick, damp, smooth, angDiff, tr, save, store, scene, canvas, render, autoQuality, inp, pollInput, hit, lock, unlock, views, useView, layout, setLayout, paneRect, viewPx, ptr, seats, setSeats, useMenu, presses, joiner, pads, usesKb, minp, rumble, sfx, setVol, music, stepMusic } from "./sokol/core.js";
import * as FX from "./sokol/fx.js";
import { animate } from "./levcek/animals.js";
import "./dnevnik/w-rast.js";   /* lom svetlobe na dnu dopolni senčilnike, zato mora biti naložen pred materiali */
import * as PR from "./dnevnik/props.js";
import { Day } from "./dnevnik/sky.js";
import { REGIONS, SPECIES, ORDER, ACT, SIZE, COVER, WHEN, HELP, CAMP, QUESTS, LINES, BTN, inRegion, spoken } from "./dnevnik/data.js";
import { huds, HA, Menu, btn, sayAttr, key, L, controlsHTML, padLine } from "./dnevnik/ui.js";
import { say, hush, stepVoice, talking } from "./dnevnik/voice.js";
import { ambient } from "./dnevnik/sound.js";

const HERO = PR.EXPLORERS, NS = HERO.length, UP = V(0, 1, 0), v1 = V(0, 0, 0), v2 = V(0, 0, 0), v3 = V(0, 0, 0), GR = 18, nap = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const yawOf = (dx, dz) => Math.atan2(-dx, -dz), d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), d3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), nameOf = (id) => [spoken(SPECIES[id].n[0]), spoken(SPECIES[id].n[1])], regOf = (r) => REGIONS.find((x) => x.id === r);
{ const s = save.who, ok = (k) => Number.isInteger(k) && k >= 0 && k < NS; if (!Array.isArray(s) || !ok(s[0]) || !ok(s[1]) || s[0] === s[1]) save.who = [0, 1]; for (const k of ["book", "helped", "camp", "vis", "qd", "fl"]) if (!save[k] || typeof save[k] !== "object") save[k] = {}; if (!regOf(save.reg)) save.reg = "gozd"; }
const FK = "azv-dnevnik-foto", foto = (() => { try { return JSON.parse(localStorage.getItem(FK)) || {}; } catch (e) { return {}; } })(), storeFoto = () => { try { localStorage.setItem(FK, JSON.stringify(foto)); } catch (e) {} };

/* ===========================================================
   STANJE
   =========================================================== */
const G = { mode: "load", n: 1, reg: null, R: null, W: null, day: null, ents: [], trails: [], helps: [], sites: [], t: 0, ph: "dan", pt: 0, wet: 0, raining: false };
const dyn = new THREE.Group(); scene.add(dyn);
const PL = [0, 1].map((i) => ({ i, v: views[i], pos: V(0, 0, 0), s: {}, m: null, yaw: 0, cy: 0, cp: -0.15 })), two = () => G.n > 1, team = () => PL.slice(0, G.n), hero = (i) => HERO[save.who[i]];
const pHit = (p, a) => !!p.v.inp.now[a] && !p.v.inp.was[a], pHeld = (p, a) => !!p.v.inp.now[a];
const known = (id) => !!save.book[id], count = () => ORDER.filter(known).length, isOpen = (r) => count() >= r.need || ORDER.some((i) => SPECIES[i].reg === r.id && known(i));
/* raziskovalci: vsak v opremi za kraj */
const dolls = new Map(), gear = () => (G.reg === "morje" ? "d" : G.reg === "antarktika" ? "w" : ""), doll = (k) => { const id = k + gear(); let m = dolls.get(id); if (!m) { m = PR.explorer(k, { diver: gear() === "d", winter: gear() === "w" }); dolls.set(id, m); dyn.add(m); } if (!m.parent) dyn.add(m); return m; };
const setHero = (i, k) => { if (save.who[1 - i] === k) save.who[1 - i] = save.who[i]; save.who[i] = k; store(); PL.forEach((p) => { huds[p.i].color(hero(p.i).c); }); };

/* ===========================================================
   ŽIVALI
   =========================================================== */
const AN = {}, MODS = ["zveri", "savana", "kopitarji", "opice", "male", "ptici", "morje", "led"];
const MOVING = { fly: 1, swim: 1, walk: 1, jump: 1, slide: 1, climb: 1 }, FEET = { medved: "medved", jelen: "jelen", lisica: "lisica", jez: "jez", prasic: "kopito", ris: "macka", gams: "kopito", kozorog: "kopito", svizec: "drobno", zajec: "drobno", volk: "lisica", zebra: "kopito", zirafa: "kopito", gazela: "kopito", slon: "slon", levinja: "macka", hijena: "lisica", luskavec: "drobno", tiger: "macka", panter: "macka", gorila: "medved", cesarski: "pingvin", adelijski: "pingvin", zlati: "pingvin", tjulenj: "plavut", sova: "pero", orel: "pero", krokar: "pero", papiga: "pero", tukan: "pero", veverica: "drobno" };
/* mladič je že del modela odrasle živali */
const OWN = { cesarski: 1, gorila: 1, lenivec: 1 };
const isDay = () => G.ph !== "noc", wetNow = () => G.raining || G.wet > 0;
const actOk = (e, a) => !a.w || (a.w === "n" ? !isDay() : a.w === "d" ? isDay() : wetNow());
const shown = (e) => !e.gone && !(SPECIES[e.id].act === "dez" && !e.guest && !wetNow());
const groundY = (x, y, z) => G.W.floor(x, y + 0.4, z, 0.2);
function ent(id, q, o = {}) {
  const A = AN[id], m = A.make(o.young ? { young: true } : { seed: G.ents.length, mum: !!o.mum, kid: !!o.mum }), u = m.userData, e = { id, A, m, u, pos: V(q.x, q.y ?? 99, q.z), yaw: q.yaw ?? rnd(0, TAU), v: 0, turn: 0, act: "", at: 0, st: "wait", t: rnd(0, 2), home: q, s: {}, r: u.r || 0.4, h: u.h || 0.8, len: u.len || 1, ct: rnd(6, 40), fa: rnd(0, TAU), pitch: 0, bank: 0, ph: rnd(0, 9), ...o };
  if (q.y === undefined) e.pos.y = G.W.floor(q.x, 99, q.z); dyn.add(m); G.ents.push(e); return e;
}
const remove = (e) => { e.gone = true; e.m.removeFromParent(); G.ents = G.ents.filter((x) => x !== e); };
/* na kupu listja in v vetrnici mora biti žival vidna */
const LIFT = { "lisica.sleep": 0.18, "jez.sleep": 0.3, "klovn.hide": 0.32, "klovn.care": 0.4 };
const spotOf = (e, a) => { const s = e.spots && e.spots[a] || e.home.acts && e.home.acts[a]; const up = LIFT[e.id + "." + a]; if (s && up) return { ...s, y: s.y + up, perch: true }; return s || { x: e.home.x, y: e.home.y, z: e.home.z, yaw: e.home.yaw }; };
/* izbira naslednjega dejanja: raje tisto, ki ga v zvezku še ni */
function choose(e) {
  const l = SPECIES[e.id].acts.filter((a) => actOk(e, a) && !(a.a === "care" && SPECIES[e.id].young && !e.baby && !e.own)); if (!l.length) { e.act = ""; e.st = "wait"; e.t = 4; return; }
  const b = save.book[e.id], c = []; for (const a of l) { const w = (a.a === e.last && l.length > 1 ? 0 : 1) * (b && b.a[a.a] ? 1 : 3); for (let i = 0; i < w; i++) c.push(a.a); } const a = pick(c.length ? c : l.map((x) => x.a)), s = spotOf(e, a); e.next = a; e.last = a; e.sp = s; e.t = 0; e.stuck = 0; e.act = "";
  const d = d3(e.pos, s); e.st = d < 0.5 || (a === "fly" && e.A.move === "fly") || a === "swim" ? "act" : "go"; if (e.st === "act") arrive(e); else e.from = e.pos.clone();
}
function arrive(e) { e.st = "act"; e.act = e.next; e.at = 0; e.t = rnd(16, 28); const s = e.sp; if (!MOVING[e.act]) { e.set = 1; } e.wx = s.x; e.wz = s.z; e.wt = 0; e.k = 0; e.kd = 1; }
/* prosto gibanje v prostoru: ptiči in plavalci */
function seek(e, x, y, z, sp, dt, tight = 2.4) {
  const dx = x - e.pos.x, dy = y - e.pos.y, dz = z - e.pos.z, l = Math.hypot(dx, dz), d = angDiff(e.yaw, yawOf(dx, dz)), w = clamp(d * 2.2, -tight, tight); e.turn = damp(e.turn, l > 0.3 ? w : 0, 5, dt); e.yaw += e.turn * dt; e.v = damp(e.v, sp * (Math.abs(d) > 1.6 ? 0.45 : 1), 2.5, dt); const vy = clamp(dy * 1.1, -sp * 0.6, sp * 0.6) * Math.min(1, 3 / Math.max(l * 0.35, 1)); e.vy = damp(e.vy || 0, vy, 3, dt);
  e.pos.x -= Math.sin(e.yaw) * e.v * dt; e.pos.z -= Math.cos(e.yaw) * e.v * dt; e.pos.y += e.vy * dt; if (!e.under0) { const g = G.W.H(e.pos.x, e.pos.z) + e.h * 0.5; if (e.pos.y < g && e.st !== "land") e.pos.y = damp(e.pos.y, g, 8, dt); } e.pitch = damp(e.pitch, clamp(Math.atan2(e.vy, Math.max(e.v, 0.6)), -0.7, 0.7), 4, dt); e.bank = damp(e.bank, clamp(e.turn * 0.35, -0.6, 0.6), 4, dt); return Math.hypot(dx, dy, dz);
}
/* hoja po tleh; če se zatakne, preskoči oviro v loku */
function walk(e, x, z, sp, dt) {
  const dx = x - e.pos.x, dz = z - e.pos.z, l = Math.hypot(dx, dz), side = e.A.side ? Math.PI / 2 : 0, d = angDiff(e.yaw, yawOf(dx, dz) + side); e.turn = clamp(d * 4, -2.6, 2.6); e.yaw += clamp(e.turn * dt, -Math.abs(d), Math.abs(d)); e.v = damp(e.v, l < 0.12 ? 0 : sp * (Math.abs(d) > 1.1 ? 0.25 : 1) * Math.min(1, l / 0.7 + 0.25), 5, dt);
  const ox = e.pos.x, oz = e.pos.z, a = e.yaw - side, s = Math.min(e.v * dt, l); G.W.move(e.pos, -Math.sin(a) * s, -Math.cos(a) * s, Math.min(e.r, 0.45), Math.min(e.h, 1)); if (e.v > 0.3 && Math.hypot(e.pos.x - ox, e.pos.z - oz) < s * 0.25) e.stuck = (e.stuck || 0) + dt; else e.stuck = Math.max(0, (e.stuck || 0) - dt * 0.4);
  const g = groundY(e.pos.x, e.pos.y, e.pos.z); e.pos.y = damp(e.pos.y, g, 14, dt); return l;
}
function hop(e, x, y, z, h = 1, T = 0.9) { e.hop = { a: e.pos.clone(), b: V(x, y, z), k: 0, T, h }; }
function stepHop(e, dt) { const h = e.hop; h.k = Math.min(1, h.k + dt / h.T); e.pos.lerpVectors(h.a, h.b, h.k); e.pos.y += Math.sin(h.k * Math.PI) * h.h; e.vy = Math.cos(h.k * Math.PI) * h.h * 3; const y = yawOf(h.b.x - h.a.x, h.b.z - h.a.z); if (Math.hypot(h.b.x - h.a.x, h.b.z - h.a.z) > 0.2) e.yaw += angDiff(e.yaw, y) * Math.min(1, dt * 9); e.v = Math.hypot(h.b.x - h.a.x, h.b.z - h.a.z) / h.T; if (h.k >= 1) { e.hop = null; e.vy = 0; } }
const near = (pos) => { const l = team(); return l.length > 1 && d2(l[1].pos, pos) < d2(l[0].pos, pos) ? l[1] : l[0]; };
const unseen = (e) => team().every((p) => { const d = d3(e.pos, p.pos), q = e.sp ? d3(e.sp, p.pos) : 99, bh = (x) => Math.abs(angDiff(p.cy, yawOf(x.x - p.pos.x, x.z - p.pos.z))) > 1.4; return (d > 45 || bh(e.pos)) && (q > 45 || bh(e.sp)); });
function stepEnt(e, dt) {
  const S = e.A, mv = S.move, sp = S.speed || 1.2, gs = Math.max(sp * 1.5, 0.35), under = !!G.R.under; e.at += dt; e.air = false; e.t -= dt; e.under0 = under || mv === "swim";
  const watched = team().some((p) => p.tg === e); if (watched && e.t < 3 && e.st === "act") e.t = 3; e.pitch = damp(e.pitch, 0, 4, dt); e.bank = damp(e.bank, 0, 4, dt);
  /* oglašanje */
  if ((e.ct -= dt) < 0) { const c = e.act === "call"; e.ct = c ? rnd(3.5, 5) : rnd(22, 60); if ((c || (e.act !== "sleep" && !e.young)) && shown(e)) { sfx("z_" + e.id, e.pos, c ? 1.3 : 0.7); if (!known(e.id) && !e.young) e.note = 2.5; } } if (e.note > 0) e.note -= dt;
  if (e.hop) { stepHop(e, dt); e.air = true; return; }
  if (e.lead) return; if (e.parent) return stepBaby(e, dt);
  if (e.st === "wait") { e.v = damp(e.v, 0, 5, dt); if (e.t <= 0) choose(e); return; }
  if (e.st === "go") {
    /* počasneži (kameleon, močerad, lenivec) in vsi, ki jih nihče ne vidi, ne potujejo pet minut */
    if (e.t > (sp < 0.4 ? 5 : 26) && unseen(e)) { e.pos.set(e.sp.x, e.sp.y ?? e.pos.y, e.sp.z); arrive(e); return; }
    const s = e.sp, d = d3(e.pos, s), arr = Math.max(0.25, mv === "swim" ? 0.8 : 0.25); e.t += 2 * dt;
    if (d < arr) { arrive(e); return; }
    /* z veje ali na vejo: skok v loku, po zraku se ne hodi */
    const high = (q) => q.y - G.W.floor(q.x, q.y + 0.2, q.z, 0.1) > 0.7; if (mv !== "fly" && mv !== "swim" && mv !== "climb" && (high(e.pos) || (d < 7 && high(s)))) { if (d < 7) hop(e, s.x, s.y, s.z, 0.6 + d * 0.1, 0.6 + d * 0.08); else { const k = 3 / d2(e.pos, s), x = e.pos.x + (s.x - e.pos.x) * k, z = e.pos.z + (s.z - e.pos.z) * k; hop(e, x, G.W.floor(x, e.pos.y, z, 0.2), z, 0.4, 0.9); } return; }
    if (mv === "fly" && (d > 2.5 || Math.abs(e.pos.y - s.y) > 0.6)) { if (d > 6) { e.air = true; const l = d2(e.pos, s); seek(e, s.x, s.y + Math.min(5, l * 0.3), s.z, 6.5, dt); } else { hop(e, s.x, s.y, s.z, 0.6, Math.max(0.6, d / 5)); } }
    else if (mv === "swim") { seek(e, s.x, s.y, s.z, sp * 1.3, dt); if (e.t > 22) e.pos.lerp(v1.set(s.x, s.y, s.z), Math.min(1, dt)); }
    else if (mv === "climb" && (Math.abs(s.y - G.W.H(s.x, s.z)) > 1 || Math.abs(e.pos.y - G.W.H(e.pos.x, e.pos.z)) > 1)) { e.act = "climb"; const k = Math.min(1, sp * 1.5 * dt / Math.max(d, 0.01)); if (d2(e.pos, s) > 0.15) e.yaw += angDiff(e.yaw, yawOf(s.x - e.pos.x, s.z - e.pos.z)) * Math.min(1, dt * 4); e.pos.lerp(v1.set(s.x, s.y, s.z), k); e.v = sp; }
    else { walk(e, s.x, s.z, gs, dt); if (mv === "hop") e.hopT = (e.hopT || 0) + dt; if (e.stuck > 0.8 || e.t > 45 || (d2(e.pos, s) < 0.6 && Math.abs(e.pos.y - s.y) > 0.5)) { e.stuck = 0; const l = d2(e.pos, s); if (l < 7) hop(e, s.x, s.y, s.z, 0.8 + l * 0.12, 0.7 + l * 0.08); else { const k = 4 / l, x = e.pos.x + (s.x - e.pos.x) * k, z = e.pos.z + (s.z - e.pos.z) * k; hop(e, x, G.W.floor(x, 99, z), z, 1.6, 0.9); } } }
    if (!e.hop && d3(e.pos, s) < arr + (mv === "swim" ? 0.6 : 0.1)) { arrive(e); } return;
  }
  /* dejanje */
  const s = e.sp, a = e.act, h = e.home;
  if (e.t <= 0) return choose(e);
  if (a === "fly") { const f = h.fly || { x: h.x, y: h.y + 13, z: h.z, R: 14 }; e.air = true; e.fa += dt * 6.5 / f.R; seek(e, f.x + Math.cos(e.fa + 0.5) * f.R, f.y + Math.sin(e.fa * 0.7) * 1.2, f.z + Math.sin(e.fa + 0.5) * f.R, 6.5, dt, 1.6); return; }
  if (a === "swim") { const f = h.swim || { x: h.x, y: h.y, z: h.z, R: 5 }; e.fa += dt * sp / Math.max(f.R, 0.5); seek(e, f.x + Math.cos(e.fa + 0.6) * f.R, f.y + Math.sin(e.fa * 0.8) * Math.min(1, f.R * 0.1), f.z + Math.sin(e.fa + 0.6) * f.R, sp, dt); return; }
  if (a === "jump" && mv === "swim") { /* skok iz vode: lok naprej, potem pod vodo nazaj */ if (e.k <= 0) { e.k = 1; const sea = (y) => [2, 5, 8, 11].every((d) => G.W.H(e.pos.x - Math.sin(y) * d, e.pos.z - Math.cos(y) * d) < s.y - 1.2); e.jy = [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6, 3.14].map((q) => e.yaw + q).find(sea) ?? e.yaw; } e.k -= dt / 3.4; const q = 1 - e.k, sy = s.y, big = clamp(e.len * 0.55, 1.6, 4); e.v = 5; if (q < 0.42) { const u = q / 0.42; e.air = true; e.yaw += angDiff(e.yaw, e.jy) * Math.min(1, dt * 14); e.pos.x -= Math.sin(e.yaw) * 6 * dt; e.pos.z -= Math.cos(e.yaw) * 6 * dt; const y0 = sy - 1.6; e.pos.y = y0 + Math.sin(u * Math.PI) * (big + 1.6); e.pitch = Math.cos(u * Math.PI) * 0.95; e.vy = Math.cos(u * Math.PI) * 6; if (!e.spl && u > 0.25) { e.spl = 1; splash(e.pos.x, sy, e.pos.z, 1.4); } if (e.spl === 1 && u > 0.85) { e.spl = 2; splash(e.pos.x, sy, e.pos.z, 2); } } else { e.spl = 0; seek(e, s.x, sy - 1.7, s.z, 5, dt, 3); if (e.k <= 0 && d2(e.pos, s) > 7) e.k = 0.2; } return; }
  if (a === "jump") { if (e.set !== 2) { e.wt -= dt; e.v = damp(e.v, 0, 6, dt); if (e.wt <= 0) { e.wt = rnd(0.35, 1.1); const an = rnd(0, TAU), R = Math.min(2.6, 0.9 + e.len), x = s.x + Math.cos(an) * rnd(0.3, R), z = s.z + Math.sin(an) * rnd(0.3, R), y = G.W.floor(x, s.y + 0.6, z, 0.2); if (Math.abs(y - s.y) < 1.6) hop(e, x, y, z, clamp(e.h * 0.7, 0.35, 1.3), 0.55 + e.h * 0.1); } } return; }
  if (a === "slide") { if (e.wt <= 0) { e.k = !e.k; e.wt = 3.2; } e.wt -= dt; const an = (s.yaw || 0), q = e.k ? 1 : -1; walk(e, s.x - Math.sin(an) * 4 * q, s.z - Math.cos(an) * 4 * q, 3.4, dt); if (e.v > 1 && Math.random() < dt * 14) FX.dust(v1.copy(e.pos), 1, UP, "#f4fbff", 0.4); return; }
  if (a === "climb") { const T = 2.2, top = s.y2 !== undefined ? s.y2 - s.y : 2; if (s.x2 !== undefined) { e.k += dt * sp / Math.max(1, Math.hypot(s.x2 - s.x, s.z2 - s.z)) * e.kd; } else e.k += dt * sp * 0.5 / T * e.kd; if (e.k > 1 || e.k < 0) { e.k = clamp(e.k, 0, 1); e.kd = -e.kd; } const x = s.x2 !== undefined ? s.x + (s.x2 - s.x) * e.k : s.x, z = s.z2 !== undefined ? s.z + (s.z2 - s.z) * e.k : s.z; e.pos.set(x, s.y + top * e.k * (s.y2 === undefined && s.x2 !== undefined ? 0 : 1), z); e.yaw += angDiff(e.yaw, s.yaw || 0) * Math.min(1, dt * 5); e.v = sp * e.kd; return; }
  if (a === "walk") { if (s.y - G.W.H(s.x, s.z) > 1 && Math.abs(s.y - G.W.floor(s.x, s.y + 0.3, s.z, 0.1)) > 0.4) { /* po veji */ const x2 = s.x2 ?? s.x - Math.sin(s.yaw || 0) * 0.9, z2 = s.z2 ?? s.z - Math.cos(s.yaw || 0) * 0.9, y2 = s.y2 ?? s.y, l = Math.max(0.3, Math.hypot(x2 - s.x, z2 - s.z)); e.k += dt * Math.min(sp, 0.35) / l * e.kd; if (e.k > 1 || e.k < 0) { e.k = clamp(e.k, 0, 1); e.kd = -e.kd; } e.pos.set(s.x + (x2 - s.x) * e.k, s.y + (y2 - s.y) * e.k, s.z + (z2 - s.z) * e.k); e.yaw += angDiff(e.yaw, yawOf((x2 - s.x) * e.kd, (z2 - s.z) * e.kd)) * Math.min(1, dt * 2); e.v = Math.min(sp, 0.35); return; } e.wt -= dt; if (walk(e, e.wx, e.wz, sp, dt) < 0.3 || e.wt < 0 || e.stuck > 0.6) { e.wt = 9; e.stuck = 0; const an = rnd(0, TAU), R = rnd(1, 3.2); e.wx = s.x + Math.cos(an) * R; e.wz = s.z + Math.sin(an) * R; } return; }
  e.v = damp(e.v, 0, 7, dt); e.turn = 0; e.pos.lerp(v1.set(s.x, s.y ?? e.pos.y, s.z), Math.min(1, dt * 5)); if (mv === "swim" && a !== "hide" && a !== "sleep") e.pos.y += Math.sin(G.t * 1.1 + e.ph) * 0.0015; if (s.yaw !== undefined) { const d = angDiff(e.yaw, s.yaw); e.yaw += d * Math.min(1, dt * 4); }
}
/* mladič: med nego čaka pri starševih prednjih nogah, sicer se drži zraven */
function stepBaby(e, dt) {
  const p = e.parent, c = p.act === "care", R = c ? p.len * 0.5 + e.len * 0.25 : p.r + e.len * 0.9, an = p.yaw + (c ? 0.12 : 1.9), x = p.pos.x - Math.sin(an) * R, z = p.pos.z - Math.cos(an) * R; e.off = false; if (c && p.A.carries) { e.off = true; e.pos.copy(p.pos); return; }
  if (p.A.move === "swim") { const y = p.pos.y + (c ? 0.1 : 0.4); if (d3(e.pos, v1.set(x, y, z)) > 0.5) seek(e, x, y, z, Math.max(1.2, p.v * 1.25), dt, 3.5); else { e.v = damp(e.v, p.v, 3, dt); e.yaw += angDiff(e.yaw, p.yaw) * Math.min(1, dt * 3); } e.act = "swim"; return; }
  if (p.pos.y - G.W.H(p.pos.x, p.pos.z) > 1 && Math.abs(p.pos.y - G.W.floor(p.pos.x, p.pos.y + 0.2, p.pos.z)) > 0.5) { e.off = true; e.pos.copy(p.pos); return; }
  const d = Math.hypot(x - e.pos.x, z - e.pos.z); if (d > 14) { e.pos.set(x, G.W.floor(x, p.pos.y + 1, z), z); return; } if (d > (c ? 0.3 : 1)) { e.act = ""; walk(e, x, z, Math.max(e.A.speed || 1, p.v * 1.1), dt); if (e.stuck > 0.8) { e.stuck = 0; hop(e, x, G.W.floor(x, p.pos.y + 1, z), z, 0.6, 0.7); } } else { e.v = damp(e.v, 0, 6, dt); e.turn = 0; if (c) e.yaw += angDiff(e.yaw, yawOf(p.pos.x - e.pos.x, p.pos.z - e.pos.z)) * Math.min(1, dt * 3); const w = p.act === "sleep" ? "sleep" : c ? "" : SPECIES[e.id].acts.some((q) => q.a === "play") ? "play" : ""; if (e.act !== w) { e.act = w; e.at = 0; } }
}
const _q = new THREE.Quaternion();
function draw(e, dt) {
  const m = e.m, on = shown(e) && !e.off; m.visible = on; if (!on) return; const c = near(e.pos), far = d2(c.pos, e.pos); m.position.copy(e.pos); const gy = e.A.move !== "swim" && e.A.move !== "fly" && !e.hop && e.pos.y - G.W.H(e.pos.x, e.pos.z) < 0.3 && e.A.move !== "climb";
  if (gy && far < 60) { const k = e.len * 0.35, H = (x, z) => G.W.H(x, z), sx = Math.sin(e.yaw), cz = Math.cos(e.yaw), f = H(e.pos.x - sx * k, e.pos.z - cz * k), b = H(e.pos.x + sx * k, e.pos.z + cz * k); e.tilt = damp(e.tilt || 0, clamp(Math.atan2(f - b, 2 * k), -0.5, 0.5), 7, dt); } else e.tilt = damp(e.tilt || 0, 0, 7, dt);
  m.rotation.set((e.tilt || 0) + (e.A.move === "swim" && !e.air ? e.pitch * 0.6 : 0), e.yaw, 0, "YXZ"); if (far > 75 && (G.fr + e.ph | 0) % 4) return;
  const s = e.s, eye = far < 9 && e.act !== "sleep" && e.st !== "go" && !MOVING[e.act]; s.v = e.v; s.turn = e.turn; s.act = e.act === "sit" || e.act ? e.act : ""; s.at = Math.min(1, e.at); s.air = !!e.air; s.vy = e.vy || 0; s.look = damp(s.look || 0, eye && (e.act === "" || e.act === "watch" || e.act === "sit") ? clamp(angDiff(e.yaw, yawOf(c.pos.x - e.pos.x, c.pos.z - e.pos.z)), -1, 1) : 0, 3, dt); s.lookP = 0; s.home = e.sp; animate(m, s, far > 75 ? dt * 4 : dt);
}
const splash = (x, y, z, k = 1) => { sfx("splash", v2.set(x, y, z), 0.4 * k); FX.dust(v2, 8 * k | 0, UP, "#eafaff", 0.8 * k); };

/* ===========================================================
   ZVEZEK: zapisi, naloge, odpiranje krajev
   =========================================================== */
const questNow = () => [...QUESTS.filter((q) => q.reg === G.reg && !save.qd[q.id]).slice(0, 1), ...QUESTS.filter((q) => !q.reg && !save.qd[q.id]).slice(0, 1)];
function progress(q) {
  const l = ORDER.filter((i) => known(i) && (!q.reg || SPECIES[i].reg === q.reg)), n = (f) => l.filter(f).length; let c = 0;
  switch (q.k) { case "any": c = l.length; break; case "act": c = n((i) => save.book[i].a[q.v]); break; case "cover": c = n((i) => SPECIES[i].cover === q.v); break; case "when": c = n((i) => SPECIES[i].act === q.v); break; case "size": c = n((i) => SPECIES[i].size === q.v); break; case "sp": c = known(q.v) ? 1 : 0; break; case "rare": c = n((i) => SPECIES[i].rare); break; case "star3": c = n((i) => save.book[i].s >= 3); break; case "acts": c = Math.max(0, ...l.map((i) => Object.keys(save.book[i].a).length)); break; case "sleepday": c = save.fl.sd ? 1 : 0; break; case "help": c = Object.keys(save.helped).length; break; case "camp": c = Object.keys(save.vis).length; break; }
  return Math.min(c, q.n);
}
const later = []; const after = (t, fn) => later.push({ t, fn });
function checkQuests() { for (const q of questNow()) if (progress(q) >= q.n) { save.qd[q.id] = 1; store(); after(2.2, () => { sfx("win"); HA.card({ tag: tr("NALOGA OPRAVLJENA", "QUEST COMPLETE"), ic: q.ic + " 🏅", n: tr("BRAVO!", "WELL DONE!"), c: "#e0a030" }, 3.4); say(LINES.quest); const n = questNow().find((x) => x.reg === q.reg); if (n) say(n.t); checkQuests(); }); return; } }
function gained(before) {
  const now = REGIONS.filter(isOpen).filter((r) => !before.includes(r.id)); for (const r of now) after(3.4, () => { sfx("deliver"); HA.card({ tag: tr("NOV KRAJ", "NEW PLACE"), ic: r.ic, n: L(r.n), c: r.c }, 4); say([LINES.open, [spoken(r.n[0]), spoken(r.n[1])]]); });
  if (inRegion(G.reg).every(known) && !save.fl["f" + G.reg]) { save.fl["f" + G.reg] = 1; after(5, () => { sfx("win"); HA.card({ tag: L(regOf(G.reg).n), ic: "🏆", n: tr("VSE ŽIVALI!", "ALL ANIMALS!"), c: "#e0a030" }, 5); say(count() === ORDER.length ? LINES.end : LINES.full); }); }
}
function record(p, e) {
  const id = e.id, S = SPECIES[id], a = S.acts.find((x) => x.a === e.act), nw = !known(id); if (!nw && (!a || save.book[id].a[a.a])) return false; const open = REGIONS.filter(isOpen).map((r) => r.id), B = save.book[id] || (save.book[id] = { a: {}, s: 0 }); if (a) B.a[a.a] = 1; if (a && a.a === "sleep" && isDay()) save.fl.sd = 1; store();
  sfx("write"); if (!p.cam) act(p, "write", 1.5); rumble(0.2, 0.4, 160, p.v.inp); FX.sparks(v1.set(e.pos.x, e.pos.y + e.h + 0.2, e.pos.z), 18, null, "#ffe27a", 2.4); const ac = a ? ACT[a.a] : null, cd = { ic: S.ic + (ac ? " " + ac.ic : ""), n: L(S.n), a: ac ? L(ac.n) : "", c: regOf(S.reg).c, tag: nw ? (S.rare ? tr("⭐ REDKA ŽIVAL ⭐", "⭐ RARE ANIMAL ⭐") : tr("NOVA ŽIVAL", "NEW ANIMAL")) : tr("NEKAJ NOVEGA", "SOMETHING NEW") }; if (nw) HA.card(cd, 5); else huds[p.i].card(cd, 3.2);
  if (nw) { sfx("found"); say([S.rare ? LINES.rare : LINES.newsp, nameOf(id), S.is, a && a.t, a && a.why], 2); G.trails.filter((t) => t.id === id).forEach((t) => t.g.removeFromParent()); G.trails = G.trails.filter((t) => t.id !== id); gained(open); } else { sfx("newact"); say([a.t, a.why], 2); } if (G.hint && G.hint.id === id) G.hint = null; checkQuests(); return true;
}
/* naslednja zanimivost; zvezek si zapomni, pri kateri je ostal (b.f) */
function nextFact(id) { const f = SPECIES[id].facts, b = save.book[id], k = (b.f || 0) % f.length; b.f = k + 1; store(); return f[k]; }
/* opazovana žival: blizu in pred kamero */
const reach = (e) => (e.act === "fly" ? 46 : e.A.move === "swim" ? 9 + e.len : 5.5 + e.len * 1.5 + e.h * 0.6);
function lookAt(p) {
  const c = p.v.cam; c.getWorldDirection(v1); let b = null, bs = 1e9; for (const e of G.ents) { if (e.young || e.lead || !shown(e) || e.off) continue; const d = d3(e.pos, p.pos), R = reach(e) * (p.cam ? 2 : 1); if (d > R) continue; v2.set(e.pos.x, e.pos.y + e.h * 0.5, e.pos.z).sub(c.position); const l = v2.length(), an = Math.acos(clamp(v2.dot(v1) / l, -1, 1)); if (an > (d < 3.5 ? 1 : 0.5) + e.len / l * 0.3) continue; const s = d * 0.5 + an * 12 - (canRec(e) ? 6 : 0); if (s < bs) { bs = s; b = e; } }
  if (b && p.tg !== b) { v2.set(b.pos.x, b.pos.y + b.h * 0.6, b.pos.z).sub(c.position); const l = v2.length(), h = G.W.ray(c.position, v2.divideScalar(l), l, true); if (h && h.t < l - b.len - 0.8) b = null; } return b;
}
const canRec = (e) => e.st === "act" && !e.hop && e.act ? !known(e.id) || !save.book[e.id].a[e.act] : !known(e.id) && !e.hop;

/* ===========================================================
   FOTOGRAFIRANJE
   =========================================================== */
function frameOf(p) {
  const c = p.v.cam, tn = 2 * Math.tan(c.fov * Math.PI / 360); let b = null, bs = 0; for (const e of G.ents) { if (e.young || !shown(e) || e.off) continue; v1.set(e.pos.x, e.pos.y + e.h * 0.5, e.pos.z); const d = v1.distanceTo(c.position); if (d > 90) continue; v2.copy(v1).project(c); if (v2.z > 1 || Math.abs(v2.x) > 0.75 || Math.abs(v2.y) > 0.8) continue; const size = Math.max(e.h, e.len * 0.75) / (d * tn), off = Math.hypot(v2.x, v2.y), s = Math.min(size, 0.9) * (1.3 - off) + (canRec(e) ? 0.05 : 0); if (size < 0.025 || s < bs) continue; v3.copy(v1).sub(c.position).divideScalar(d); const h = G.W.ray(c.position, v3, d, true); if (h && h.t < d - e.len - 0.8) continue; bs = s; b = { e, size, off, d }; } return b;
}
const rate = (f) => (f ? 1 + (f.size > 0.22 ? 1 : 0) + (f.size > 0.13 && f.off < 0.4 && f.e.act && f.e.st === "act" ? 1 : 0) : 0);
function shoot(p) { if (p.shT > 0) return; p.shT = 0.9; const f = frameOf(p); sfx("shutter"); huds[p.i].flash(); rumble(0.4, 0.3, 90, p.v.inp); if (!f) { say(LINES.noanimal, 0); return; } G.snap = { p, f, st: rate(f) }; }
/* sliko vzamemo takoj po izrisu, dokler je na platnu */
const cv = document.createElement("canvas"); cv.width = 384; cv.height = 240; const cx = cv.getContext("2d");
function develop() {
  const { p, f, st } = G.snap; G.snap = null; const [x, y, w, h] = paneRect(p.i), W = canvas.width, H = canvas.height, pw = w * W, ph = h * H, k = Math.min(pw / 1.6, ph) * 0.92; cx.drawImage(canvas, x * W + (pw - k * 1.6) / 2, y * H + (ph - k) / 2, k * 1.6, k, 0, 0, 384, 240); const src = cv.toDataURL("image/jpeg", 0.74), id = f.e.id, was = known(id);
  if (f.d < 60) record(p, f.e); if (!known(id)) return; const B = save.book[id]; if (st >= (B.s || 0) || !foto[id]) { foto[id] = src; storeFoto(); } if (st > (B.s || 0)) { B.s = st; store(); } huds[p.i].polaroid(src, L(SPECIES[id].n), st, 2.8); for (let i = 0; i < st; i++) after(0.25 + i * 0.2, () => sfx("star")); if (was) say(LINES["star" + st], talking() ? 1 : 2); checkQuests();
}

/* ===========================================================
   SLEDI, POMOČ ŽIVALIM, TABOR
   =========================================================== */
function trails() {
  G.trails = []; if (G.R.under) return; for (const id of inRegion(G.reg)) { if (known(id) || !FEET[id]) continue; const e = G.ents.find((x) => x.id === id && !x.young), h = e && e.home; if (!h) continue; const g = new THREE.Group(), a0 = Math.atan2(G.R.spawn.x - h.x, G.R.spawn.z - h.z) + rnd(-0.5, 0.5), pts = []; let x = h.x, z = h.z, a = a0; for (let i = 0; i < 16; i++) { a += rnd(-0.16, 0.16); x += Math.sin(a) * 1.3; z += Math.cos(a) * 1.3; if (i < 3) continue; const y = G.W.H(x, z); if (G.W.waterY !== undefined && y < G.W.waterY + 0.1) continue; if (Math.abs(G.W.floor(x, 99, z, 0.2) - y) > 0.1) continue; const m = FEET[id] === "pero" ? (i % 4 ? null : PR.feather(id)) : PR.footprint(FEET[id]); if (!m) continue; const s = (i % 2 ? 1 : -1) * 0.13; m.position.set(x + Math.cos(a) * s, y + 0.03, z - Math.sin(a) * s); const e1 = 0.3, nx = G.W.H(x - e1, z) - G.W.H(x + e1, z), nz = G.W.H(x, z - e1) - G.W.H(x, z + e1); m.quaternion.setFromUnitVectors(UP, v1.set(nx, 2 * e1, nz).normalize()).multiply(_q.setFromAxisAngle(UP, a)); g.add(m); pts.push(V(x, y, z)); } if (pts.length) { dyn.add(g); G.trails.push({ id, g, pts, e }); } }
}
function stepTrails(p, dt) { for (const t of G.trails) if (!t.seen && t.pts.some((q) => d2(q, p.pos) < 1.8 && Math.abs(q.y - p.pos.y) < 2)) { t.seen = true; G.hint = { e: t.e, id: t.id, t: 30, i: "🐾" }; sfx("paw"); huds[p.i].card({ ic: "🐾", n: tr("SLED!", "A TRACK!"), c: "#a0641c" }, 2.4); say(LINES.track, 1); } }

function setupHelp() {
  G.helps = []; for (const h of HELP[G.reg] || []) {
    const q = G.R.help && G.R.help[h.id]; if (!q) continue; const o = { h, q, done: !!save.helped[h.id], said: false, k: 0 }, fy = (s) => ({ ...s, y: s.y ?? G.W.floor(s.x, 99, s.z) });
    if (h.kind === "lead") { const b = fy(q.baby), m = fy(q.mum); o.mum = ent(h.sp, { ...m, acts: { care: m } }, { lead: true, act: "", mum: true }); o.e = ent(h.sp, o.done ? { x: m.x - Math.sin(o.mum.yaw) * o.mum.len * 0.7, y: m.y, z: m.z - Math.cos(o.mum.yaw) * o.mum.len * 0.7 } : b, { young: true, lead: true }); if (o.done) reunite(o); }
    else if (h.kind === "net") { if (o.done) continue; o.e = ent(h.sp, fy(q), { lead: true, act: "" }); o.net = PR.net(); o.net.scale.setScalar(clamp(Math.max(o.e.len, o.e.h) * 0.75, 0.5, 3)); o.net.position.copy(o.e.pos); dyn.add(o.net); }
    else { if (o.done) continue; const f = fy(q.from); o.e = ent(h.sp, f, { lead: true, act: "" }); o.car = PR.car(); dyn.add(o.car); o.ck = 0; o.cv = 0; } G.helps.push(o);
  }
}
function reunite(o) { const m = o.mum; m.act = SPECIES[m.id].acts.some((a) => a.a === "care") ? "care" : ""; o.e.parent = m; o.e.lead = false; m.lead = false; m.baby = o.e; m.st = "act"; m.t = 40; m.next = m.act; m.home = { x: m.pos.x, y: m.pos.y, z: m.pos.z, yaw: m.yaw, acts: {} }; m.sp = { x: m.pos.x, y: m.pos.y, z: m.pos.z, yaw: m.yaw }; m.fixed = true; }
function helped(o, p) { o.done = true; save.helped[o.h.id] = 1; store(); sfx("win"); FX.sparks(v1.set(o.e.pos.x, o.e.pos.y + 1, o.e.pos.z), 40, null, "#ff9ad0", 4); HA.card({ tag: tr("HVALA!", "THANK YOU!"), ic: "💛 " + SPECIES[o.h.sp].ic, n: L(SPECIES[o.h.sp].n), c: "#e0608a" }, 4); say(o.h.ok, 2); team().forEach((q) => act(q, "cheer", 1.6)); checkQuests(); }
function stepHelp(o, dt) {
  const e = o.e, p = near(e.pos), d = d3(e.pos, p.pos), k = o.h.kind; if (o.done) { if (k === "road") driveCar(o, dt); return; }
  if (!o.said && d < 16) { o.said = true; sfx("z_" + e.id, e.pos); say([LINES.help, o.h.t], 1); }
  if (k === "lead") { const m = o.mum; m.v = 0; m.yaw += angDiff(m.yaw, yawOf(e.pos.x - m.pos.x, e.pos.z - m.pos.z)) * Math.min(1, dt); if (!e.hop) { const sw = e.A.move === "swim"; if (d < 4 && !o.fol) { o.fol = true; sfx("newact"); } const R = 1.5 + e.len * 0.5, go = o.fol && d > R && d < 26; e.act = go && !sw ? "" : sw ? "swim" : "call"; if (go) { const sp = clamp(d * 1.3, 1, 6.5); if (sw) seek(e, p.pos.x, p.pos.y + 0.8, p.pos.z, sp, dt, 4); else { walk(e, p.pos.x, p.pos.z, sp, dt); if (e.stuck > 0.6) { e.stuck = 0; const q = p.pos; hop(e, e.pos.x + (q.x - e.pos.x) * 0.6, G.W.floor(e.pos.x + (q.x - e.pos.x) * 0.6, 99, e.pos.z + (q.z - e.pos.z) * 0.6), e.pos.z + (q.z - e.pos.z) * 0.6, 1, 0.7); } } } else { e.v = damp(e.v, 0, 5, dt); if (sw) e.vy = 0; } } if (d3(e.pos, m.pos) < 3.2 + m.len * 0.7) { reunite(o); helped(o, p); } }
  else if (k === "net") { e.v = 0; e.act = ""; o.net.position.copy(e.pos); o.net.rotation.y = e.yaw; }
  else { const t = o.q.to, w = d < 5.5; if (w) { walk(e, t.x, t.z, 0.9, dt); if (e.stuck > 0.8) { e.stuck = 0; const l = d2(e.pos, t), q = Math.min(1, 1.2 / l); hop(e, e.pos.x + (t.x - e.pos.x) * q, G.W.floor(e.pos.x + (t.x - e.pos.x) * q, 99, e.pos.z + (t.z - e.pos.z) * q), e.pos.z + (t.z - e.pos.z) * q, 0.4, 0.5); } } else e.v = damp(e.v, 0, 6, dt); driveCar(o, dt); if (d2(e.pos, t) < 0.7) { helped(o, p); e.lead = false; e.home = { x: t.x, y: e.pos.y, z: t.z, yaw: 0, acts: {} }; e.st = "wait"; e.t = 3; } }
}
/* avto prijazno ustavi, kadar je kdo na cesti pred njim */
function driveCar(o, dt) {
  const [a, b] = o.q.road, l = Math.hypot(b.x - a.x, b.z - a.z), c = o.car, x = a.x + (b.x - a.x) * o.ck, z = a.z + (b.z - a.z) * o.ck, fx = (b.x - a.x) / l, fz = (b.z - a.z) / l; let stop = false; for (const q of [o.e, ...team()]) { const dx = q.pos.x - x, dz = q.pos.z - z, f = dx * fx + dz * fz, s = Math.abs(dx * fz - dz * fx); if (f > -1 && f < 11 && s < 2.8) stop = true; } o.cv = damp(o.cv, stop ? 0 : 6, stop ? 4 : 1, dt); if (stop && !o.st) sfx("horn", v1.set(x, 1, z), 0.4); o.st = stop; o.ck += o.cv * dt / l; if (o.ck > 1) o.ck = o.wait = 0; c.visible = o.ck > 0.001 || o.cv > 0; const y = G.W.H(x, z); c.position.set(x, y, z); c.rotation.set(Math.atan2(G.W.H(x + fx, z + fz) - G.W.H(x - fx, z - fz), 2), yawOf(fx, fz), 0, "YXZ"); if (c.userData.tick) c.userData.tick(o.cv, dt);
}

const VISIT = { veverica: ["eat"], sova: ["sleep", "call"], jelen: ["drink"], gams: ["graze"], krokar: ["call"], svizec: ["drink", "watch"], zelva: ["eat"], hobotnica: ["hide", "show"], rakovica: ["show", "eat"], slon: ["drink"], zebra: ["drink"], zirafa: ["eat"], tukan: ["eat"], opica: ["groom", "hang"], tiger: ["drink"], adelijski: ["groom", "play"], cesarski: ["sleep", "call"], tjulenj: ["sleep", "groom"] };
function setupCamp() {
  const c = G.R.camp, W = G.W, put = (m, lx, lz, yaw = 0) => { const a = c.yaw || 0, x = c.x + lx * Math.cos(a) + lz * Math.sin(a), z = c.z - lx * Math.sin(a) + lz * Math.cos(a); m.position.set(x, W.H(x, z), z); m.rotation.y = a + yaw; dyn.add(m); return m; }; G.tent = put(PR.tent(), 0, 3.6, 0); W.solid(G.tent.position.x - 1, G.tent.position.y - 1, G.tent.position.z - 1, G.tent.position.x + 1, G.tent.position.y + 1.6, G.tent.position.z + 1); if (!G.R.under) G.fire = put(PR.campfire(), 0, 0);
  G.sites = (CAMP[G.reg] || []).map((it, i) => { const [lx, lz] = [[-5.2, 0.6], [0, -5.4], [5.2, 0.6]][i], s = { it, key: G.reg + "." + it.id, a: [1, 0, -1][i] * 1.4 }, m = put(PR.prop(it.prop), lx, lz, 0); s.m = m; s.pos = m.position.clone(); s.on = !!save.camp[s.key]; m.visible = s.on; s.t = s.on ? rnd(12, 40) : 0; if (!s.on) { s.ghost = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.95, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffe07a", transparent: true, opacity: 0.8, depthWrite: false })); s.ghost.position.copy(s.pos).y += 0.09; dyn.add(s.ghost); } return s; });
}
function stepCamp(dt) {
  for (const s of G.sites) {
    if (!s.on) { if (s.ghost) s.ghost.scale.setScalar(1 + Math.sin(G.t * 3) * 0.07); continue; } if (s.guest) { const e = s.guest; if (e.leave > 0 && e.st === "act") { if (!s.met) { s.met = true; if (!save.vis[s.key]) { save.vis[s.key] = 1; store(); sfx("deliver"); HA.card({ tag: tr("OBISK V TABORU", "A CAMP VISITOR"), ic: "🏕️ " + SPECIES[e.id].ic, n: L(SPECIES[e.id].n), c: "#c9782c" }, 4); say(s.it.ok, 1); checkQuests(); } else if (d2(near(s.pos).pos, s.pos) < 30) say(s.it.ok, 0); } e.leave -= dt; e.t = 9; if (e.leave <= 0 && !team().some((p) => p.tg === e)) { e.next = ""; e.sp = e.away; e.st = "go"; e.act = ""; e.leave = -1; } else if (e.leave <= 0) e.leave = 4; } else if (e.leave < 0 && (d3(e.pos, e.away) < 1.5 || (e.lt = (e.lt || 0) + dt) > 25 || e.st !== "go")) { remove(e); s.guest = null; s.t = rnd(60, 110); } continue; }
    s.t -= dt; if (s.t > 0 || d2(near(s.pos).pos, s.pos) > 70) continue; const id = s.it.sp, u = s.m.userData, l = SPECIES[id].acts, a = (VISIT[id] || []).find((x) => l.some((q) => q.a === x) || (AN[id].acts || []).includes(x)) || l[0].a, A = AN[id], out = G.R.under ? 14 : 24; let from = null; const c = G.R.camp; for (let i = 0; i < 24 && !from; i++) { const an = rnd(0, TAU), x = s.pos.x + Math.cos(an) * out, z = s.pos.z + Math.sin(an) * out, y = G.W.H(x, z); if (A.move !== "fly" && A.move !== "swim" && (G.W.waterY !== undefined && y < G.W.waterY + 0.2 || Math.abs(G.W.floor(x, 99, z) - y) > 0.2)) continue; from = { x, y: y + (A.move === "fly" ? 8 : A.move === "swim" ? 2 : 0), z }; } if (!from) from = { x: c.x + 9, y: G.W.H(c.x + 9, c.z), z: c.z };
    const e = ent(id, { ...from, acts: {} }, { guest: true }), pk = u.perch, dir = Math.atan2(s.pos.x - c.x, s.pos.z - c.z), R = (u.r || 0.5) + e.len * 0.5 + 0.1, w = pk ? s.m.localToWorld(V(pk.x, pk.y, pk.z)) : V(s.pos.x + Math.sin(dir) * R, 0, s.pos.z + Math.cos(dir) * R); if (!pk) w.y = G.W.H(w.x, w.z) + (A.move === "swim" ? e.h * 0.6 + 0.3 : 0); e.away = from; e.sp = { x: w.x, y: w.y, z: w.z, yaw: pk ? s.m.rotation.y + (pk.yaw || 0) : yawOf(s.pos.x - w.x, s.pos.z - w.z) }; e.next = a; e.spots = { [a]: e.sp }; e.st = "go"; e.leave = 45; s.guest = e; s.met = false;
  }
}
function build(p, s) { act(p, "build", 1.7); s.busy = true; for (let i = 0; i < 4; i++) after(0.25 + i * 0.35, () => sfx("hammer", s.pos)); after(1.6, () => { s.on = true; s.busy = false; save.camp[s.key] = 1; store(); s.m.visible = true; if (s.ghost) { s.ghost.removeFromParent(); s.ghost = null; } s.t = 9; sfx("deliver"); FX.sparks(v1.copy(s.pos).setY(s.pos.y + 1), 24, null, "#ffe27a", 3); HA.card({ tag: tr("TABOR", "CAMP"), ic: "🔨", n: L(s.it.n), c: "#c9782c" }, 3); say(s.it.t, 2); }); }

/* ===========================================================
   DAN, NOČ, DEŽ
   =========================================================== */
const PH = ["jutro", "dan", "vecer", "noc"], LEN = { jutro: 80, dan: 210, vecer: 80, noc: 170 }, PIC = { jutro: "🌅", dan: "☀️", vecer: "🌇", noc: "🌙" }, noRain = () => !!G.R.under;
function setPhase(ph, inst, quiet) { const day0 = isDay(); G.ph = ph; G.pt = LEN[ph]; G.day.set(ph, inst); music.mood = REGIONS.findIndex((r) => r.id === G.reg) + (ph === "noc" ? 10 : 0); if (!quiet) { const l = { jutro: LINES.morning, vecer: LINES.evening, noc: LINES.night }[ph]; if (l) say(l, 0); } if (day0 !== isDay()) for (const e of G.ents) if (e.st === "act" && !e.guest && !e.lead && !e.fixed && !e.parent) { const a = SPECIES[e.id].acts.find((x) => x.a === e.act); if (a && !actOk(e, a)) e.t = Math.min(e.t, rnd(0, 3)); } }
function setRain(on, quiet) { if (noRain()) return; if (on === G.raining) return; G.raining = on; G.day.rain(on); if (on) { G.wet = 1; G.rt = rnd(60, 90); if (!quiet) say(LINES.rain, G.reg === "antarktika" ? -1 : 0); } else { G.wet = 90; G.rt = rnd(160, 260); } }
function stepDay(dt) { G.pt -= dt; if (G.pt <= 0) setPhase(PH[(PH.indexOf(G.ph) + 1) % 4]); if (!noRain()) { G.rt -= dt; if (G.rt <= 0) setRain(!G.raining); if (!G.raining && G.wet > 0) G.wet -= dt; } }
function tentMenu(p) { G.mode = "pause"; ptr.wantLock = false; unlock(); HA.play(false); say(LINES.tent, 2); Menu.show(`<h2>⛺</h2><div class="row" style="justify-content:center">${PH.map((k) => btn(k, k, PIC[k], k === G.ph ? "sel" : "")).join("")}${noRain() || G.reg === "antarktika" ? "" : btn("dez", "dez", "🌧️", G.raining ? "sel" : "")}</div>${btn("back", "back", "◀", "pri")}`, (a) => { if (a === "dez") setRain(!G.raining); else if (a !== "back" && a !== G.ph) { HA.fade(1); setPhase(a, true, false); if (G.raining) setRain(false); setTimeout(() => HA.fade(0), 350); } resume(); }, resume, "mid"); }

/* ===========================================================
   IGRALEC
   =========================================================== */
function act(p, a, d) { p.act = a; p.at = 0; p.ad = d; }
function place(p, q) { const W = G.W; p.pos.set(q.x, G.R.under ? W.H(q.x, q.z) + 2.4 : W.floor(q.x, q.y ?? 99, q.z), q.z); if (q.y !== undefined && G.R.under) p.pos.y = Math.max(q.y, W.H(q.x, q.z) + 0.8); p.yaw = p.cy = q.yaw || 0; Object.assign(p, { vx: 0, vy: 0, vz: 0, gnd: true, act: "", cp: -0.15, cn: undefined, fy: undefined, cam: false, tg: null, ring: 0, zoom: 0, lamp: p.lamp || false, shT: 0, turn: 0, run: false, lookT: 9, wst: 0 }); }
/* najbližja žival, ki je zanimiva za sliko ali zapis */
function interest(p, R, cone) { let b = null, bs = 1e9; for (const e of G.ents) { if (e.young || !shown(e) || e.off) continue; const d = d3(e.pos, p.pos); if (d > R) continue; const a = Math.abs(angDiff(p.cy, yawOf(e.pos.x - p.pos.x, e.pos.z - p.pos.z))); if (a > cone) continue; const s = d + a * 14 - (canRec(e) ? 8 : 0); if (s < bs) { bs = s; b = e; } } return b; }
function stepP(p, dt) {
  const I = p.v.inp, W = G.W, R = G.R, under = !!R.under; p.at += dt; if (p.act && p.at > p.ad) p.act = ""; p.shT -= dt; const mv = Math.min(1, Math.hypot(I.mx, I.my)), z = p.cam ? 0.55 : 1;
  p.lookT = Math.abs(I.lx) + Math.abs(I.ly) > 1e-4 ? 0 : p.lookT + dt; p.cy -= I.lx * z; p.cp = clamp(p.cp - I.ly * z, -1.25, p.cam || under ? 1.2 : 0.75);
  /* fotoaparat */
  if (pHit(p, "binoc")) p.camTog = !p.camTog; if (pHit(p, "aim")) p.camTog = false; const cam = (pHeld(p, "aim") || p.camTog) && p.act !== "build"; if (cam && !p.cam) { sfx("ui"); if (+I.cfg.assist) { const t = interest(p, 45, 1.2) || interest(p, 25, 3.2); if (t) p.lockT = t; } } if (!cam) p.lockT = null; p.cam = cam;
  if (p.lockT && p.lookT > 0.25 && shown(p.lockT)) { const t = p.lockT, c = p.v.cam.position, dx = t.pos.x - c.x, dz = t.pos.z - c.z; p.cy += angDiff(p.cy, yawOf(dx, dz)) * (1 - Math.exp(-dt * 5)); p.cp = damp(p.cp, clamp(Math.atan2(t.pos.y + t.h * 0.5 - c.y, Math.hypot(dx, dz)), -1.2, 1.2), 5, dt); }
  if (cam) { if (pHeld(p, "up") && I.dev !== "kb") p.zoom = Math.min(1, p.zoom + dt); if (pHeld(p, "down") && I.dev !== "kb") p.zoom = Math.max(0, p.zoom - dt); if (I.dev === "kb" && (pHit(p, "next") || pHit(p, "prev"))) p.zoom = clamp(p.zoom + (pHit(p, "prev") ? 0.34 : -0.34), 0, 1); if (pHit(p, "fire")) shoot(p); }
  else { if (pHit(p, "fire") && !p.act) { p.camTog = true; if (+I.cfg.assist) p.lockT = interest(p, 45, 1.2); } if (pHit(p, "next") && !G.wheel) return book(); if (pHit(p, "melee")) hint(p); if (I.dev === "kb" ? pHit(p, "nv") : pHit(p, "dD")) { p.lamp = !p.lamp; sfx("ui"); } }
  /* gibanje glede na kamero */
  const wy = W.waterY ?? -99, gh = W.H(p.pos.x, p.pos.z), dp = under ? 0 : wy - Math.max(gh, p.gnd ? p.pos.y : gh); p.swim = under || (wy > -90 && p.pos.y < wy - 0.55 && gh < wy - 0.75); const run = (pHeld(p, "sprint") || pHeld(p, "nade")) && mv > 0.3 && !cam, busy = p.act === "build" || p.act === "write" || p.act === "kneel";
  const top = (busy ? 0.5 : cam ? 1.7 : run ? (under ? 6.5 : 7.6) : under ? 3.8 : 4.1) * (p.swim && !under ? 0.6 : dp > 0.25 ? 0.7 : 1);
  if (mv > 0.05) { const a = p.cy + Math.atan2(-I.mx, I.my), d = angDiff(p.yaw, cam ? p.cy : a); p.turn = clamp(d * 9, -8, 8); p.yaw += clamp(p.turn * dt, -Math.abs(d), Math.abs(d)); const k = under ? 3.5 : p.gnd ? 11 : 3; p.vx = damp(p.vx, -Math.sin(a) * top * mv, k, dt); p.vz = damp(p.vz, -Math.cos(a) * top * mv, k, dt); if (p.lookT > 1 && I.dev !== "kb" && +I.cfg.assist && !cam) p.cy += angDiff(p.cy, p.yaw) * Math.max(0, Math.cos(angDiff(p.cy, p.yaw) / 2)) * dt * 0.9; } else { const k = under ? 2.2 : 13; p.vx = damp(p.vx, 0, k, dt); p.vz = damp(p.vz, 0, k, dt); if (cam) { const d = angDiff(p.yaw, p.cy); p.yaw += d * Math.min(1, dt * 10); p.turn = 0; } else p.turn = 0; }
  const ox = p.pos.x, oz = p.pos.z; W.move(p.pos, p.vx * dt, p.vz * dt, 0.3, 1.15); { const l = Math.hypot(p.pos.x, p.pos.z), Lm = R.limit || 110; if (l > Lm) { p.pos.x *= Lm / l; p.pos.z *= Lm / l; } } if (R.noSwim && W.H(p.pos.x, p.pos.z) < wy - 0.35 && W.floor(p.pos.x, p.pos.y + 0.3, p.pos.z) < wy - 0.3) { p.pos.x = ox; p.pos.z = oz; p.vx = p.vz = 0; }
  /* velike živali te nežno odrinejo */
  for (const e of G.ents) if (e.r > 0.5 && shown(e) && Math.abs(e.pos.y - p.pos.y) < e.h) { const d = d2(e.pos, p.pos), r = e.r + 0.25; if (d < r) { const k = (r - d) / Math.max(d, 0.1) * Math.min(1, dt * 12); W.move(p.pos, (p.pos.x - e.pos.x) * k, (p.pos.z - e.pos.z) * k, 0.3, 1.15); } }
  if (under) { const up = (pHeld(p, "jump") ? 1 : 0) - (pHeld(p, "crouch") ? 1 : 0), py = mv > 0.1 && !cam ? Math.sin(p.cp) * I.my * top * 0.9 : 0; p.vy = damp(p.vy, up * 3 + py, 4, dt); p.pos.y += p.vy * dt; const lo = W.floor(p.pos.x, p.pos.y, p.pos.z, 0.3) + 0.55, hi = (W.top ?? 20) - 0.7; if (p.pos.y < lo) { p.pos.y = lo; p.vy = Math.max(0, p.vy); } if (p.pos.y > hi) { p.pos.y = hi; p.vy = Math.min(0, p.vy); } p.gnd = false; if ((p.bt = (p.bt || 2) - dt) < 0) { p.bt = rnd(2.2, 4); sfx("bubble", p.pos, 0.6); if (PR.bubble) for (let i = 0; i < 4; i++) after(i * 0.12, () => G.W && G.R.under && PR.bubble(v1.set(p.pos.x + rnd(-0.1, 0.1), p.pos.y + 0.9, p.pos.z + rnd(-0.1, 0.1)))); } }
  else { if (pHit(p, "jump") && (p.gnd || p.swim) && !busy) { p.vy = p.swim ? 5.5 : 7.2; p.gnd = false; sfx("jump", p.pos, 0.5); if (p.swim) splash(p.pos.x, wy, p.pos.z); } p.cr = damp(p.cr || 0, pHeld(p, "crouch") && p.gnd ? 1 : 0, 9, dt); fall(p, dt); }
  const sp = Math.hypot(p.vx, p.vz); if (p.gnd && sp > 0.8 && (p.sf = (p.sf || 0) - dt * sp) < 0) { p.sf = 1.5; if (dp > 0.06) splash(p.pos.x, wy, p.pos.z, 0.4); else sfx(G.reg === "antarktika" ? "snowstep" : "step", p.pos, 0.7); }
  observe(p, dt); useStep(p, dt); stepTrails(p, dt);
}
function fall(p, dt) {
  const W = G.W, wy = W.waterY ?? -99; let f = W.floor(p.pos.x, p.pos.y, p.pos.z, 0.22); const deep = wy > -90 && f < wy - 0.8; if (deep) f = wy - 0.8;
  if (p.gnd && p.pos.y - f < 0.45 && p.vy <= 0) { p.pos.y = f > p.pos.y ? damp(p.pos.y, f, 20, dt) : f; p.vy = 0; } else { if (p.gnd) { p.gnd = false; p.vy = 0; } p.vy -= GR * dt; p.pos.y += p.vy * dt; if (p.pos.y <= f && p.vy <= 0) { if (p.vy < -5) { if (deep) splash(p.pos.x, wy, p.pos.z); else sfx("land", p.pos, 0.4); } p.pos.y = f; p.vy = 0; p.gnd = true; } }
}
function observe(p, dt) {
  const e = lookAt(p); if (e !== p.tg) { p.tg = e; p.ring = 0; p.wst = 0; } if (!e) { p.ring = 0; return; } p.wst += dt;
  if (canRec(e) && !p.cam) { const slow = e.act === "" || e.st !== "act" ? 0.6 : 1; p.ring += dt / 1.5 * slow; if (p.ring >= 1) { p.ring = 0; p.wst = 0; record(p, e); } } else p.ring = 0;
  /* kdor žival dlje gleda, izve zanimivosti eno za drugo; v eni igri vsako le enkrat */
  p.qt = talking() ? 0 : (p.qt || 0) + dt; const T = G.told || (G.told = {}); if (known(e.id) && p.wst > 2.5 && p.qt > 2.2 && !p.cam && (T[e.id] || 0) < SPECIES[e.id].facts.length) { T[e.id] = (T[e.id] || 0) + 1; p.qt = 0; say(nextFact(e.id), 0); }
}
function hint(p) {
  let b = null, bs = 1e9; const c = [...G.ents.filter((e) => !e.young && shown(e)), ...[]]; for (const e of c) { const nw = !known(e.id), a = canRec(e); if (!nw && !a) continue; const s = d2(e.pos, p.pos) + (nw ? 0 : 60) + (SPECIES[e.id].rare ? 90 : 0); if (s < bs) { bs = s; b = e; } } const q = questNow()[0]; if (q) say(q.t, 2); if (b) { G.hint = { e: b, id: b.id, t: 14, i: "👉" }; sfx("paw"); } else sfx("ui");
}
/* gumb X / E: pomagaj, postavi, šotor */
function useStep(p, dt) {
  p.use = null; const I = p.v.inp, h = pHit(p, "use"); if (p.cam) return; for (const o of G.helps) if (!o.done && o.h.kind === "net" && d3(o.e.pos, p.pos) < 2.6 + o.e.len * 0.5) { p.use = `${key("use", I)} ✂️ ${tr("REŠI", "FREE IT")}`; if (h) { act(p, "kneel", 0.6); o.k++; sfx("snip", o.e.pos); o.net.userData.setK ? o.net.userData.setK(o.k / 5) : o.net.setK && o.net.setK(o.k / 5); if (o.k >= 5) { o.net.removeFromParent(); const e = o.e; e.lead = false; e.act = ""; const q = G.R.homes[e.id] && G.R.homes[e.id][0]; if (q) e.home = q; e.st = "wait"; e.t = 2.5; helped(o, p); } } return; }
  for (const s of G.sites) if (!s.on && !s.busy && d2(s.pos, p.pos) < 2.3 && Math.abs(s.pos.y - p.pos.y) < 4) { p.use = `${key("use", I)} 🔨 ${L(s.it.n)}`; if (h) build(p, s); return; }
  if (G.tent && d3(G.tent.position, p.pos) < 3.2) { p.use = `${key("use", I)} ⛺ ${tr("ŠOTOR", "TENT")}`; if (h) tentMenu(p); }
}
function drawP(p, dt) {
  const m = doll(save.who[p.i]), s = p.s; if (p.m && p.m !== m) p.m.visible = false; p.m = m; m.visible = true; m.position.copy(p.pos); m.rotation.set(0, p.yaw, 0, "YXZ"); s.v = Math.hypot(p.vx, p.vz); s.turn = p.turn || 0; s.crouch = p.cr || 0; s.air = !p.gnd && !p.swim; s.vy = p.vy; s.swim = p.swim; s.act = p.cam ? "photo" : p.act; s.pitch = p.cp; PR.animateExplorer(m, s, dt);
}
function camP(p, dt) {
  const c = p.v.cam, W = G.W, under = !!G.R.under; p.fy = p.fy === undefined || Math.abs(p.fy - p.pos.y) > 4 ? p.pos.y : damp(p.fy, p.pos.y, p.gnd ? 12 : 8, dt); p.ck = damp(p.ck || 0, p.cam ? 1 : 0, 12, dt); const cp = Math.cos(p.cp), eye = under ? 0.55 : 1.12, f = v1.set(p.pos.x, p.fy + eye + (p.cam ? 0.05 : 0.12), p.pos.z), d = v2.set(Math.sin(p.cy) * cp, -Math.sin(p.cp), Math.cos(p.cy) * cp);
  p.cd = damp(p.cd || 3.6, under ? 4.2 : Math.hypot(p.vx, p.vz) > 6 ? 4.2 : 3.6, 4, dt); const want = p.cd * (1 - p.ck) - 0.22 * p.ck, h = W.ray(f, d, p.cd + 0.3), D0 = h ? Math.min(want, Math.max(0.5, h.t - 0.28)) : want; p.cn = p.cn === undefined || D0 < p.cn ? D0 : damp(p.cn, D0, 6, dt); c.position.copy(f).addScaledVector(d, p.cn);
  if (!p.cam) { const g = Math.max(W.H(c.position.x, c.position.z) + 0.28, under ? -999 : (W.waterY ?? -999) + 0.2); if (c.position.y < g) c.position.y = g; if (under) c.position.y = Math.min(c.position.y, (W.top ?? 99) - 0.25); } c.up.set(0, 1, 0); v3.copy(c.position).addScaledVector(d, -10); if (!p.cam) v3.y += 0.6; c.lookAt(v3); const fv = p.cam ? 42 - 24 * p.zoom : layout.n > 1 && layout.o === "lr" ? 70 : 60; c.fov = damp(c.fov, fv, 8, dt); c.updateProjectionMatrix();
  const L2 = lamps[p.i]; L2.visible = p.lamp; if (p.lamp) { L2.position.copy(p.pos); L2.position.y += 1.1; L2.target.position.copy(p.pos).addScaledVector(d, -8); L2.target.position.y += 0.6; L2.target.updateMatrixWorld(); }
}
/* luči vedno obstajajo (jakost 0), da se senčilniki ob prižigu ne prevajajo znova */
const lamps = [0, 1].map(() => { const l = new THREE.SpotLight("#fff1cc", 60, 26, 0.55, 0.6, 1.6); scene.add(l, l.target); Object.defineProperty(l, "visible", { get: () => true, set(v) { l.intensity = v ? 60 : 0; } }); l.visible = false; return l; });

/* ===========================================================
   NALAGANJE KRAJA
   =========================================================== */
function clearWorld() { for (const o of dyn.children.slice()) dyn.remove(o); Object.assign(G, { ents: [], trails: [], helps: [], sites: [], hint: null, tent: null, fire: null, snap: null, raining: false, wet: 0 }); later.length = 0; FX.clearFx(); if (G.day && G.day.dispose) G.day.dispose(); if (G.W) G.W.dispose(); G.W = G.R = G.day = null; for (const p of PL) { p.m = null; p.tg = null; } }
let loading = false;
async function load(reg) {
  if (loading) return; loading = true; const r = regOf(reg); G.mode = "load"; HA.play(false); HA.reset(); unlock(); ptr.wantLock = false; Menu.show(`<h2>${r.ic} ${L(r.n)}</h2><p style="font-size:1.6em;font-weight:850">${tr("PRIPRAVLJAM SE NA POT …", "GETTING READY …")}</p><div class="ldb"><i></i></div>`, () => {}, null, "mid"); const bar = (k) => { const b = document.querySelector("#ui-overlay .ldb i"); if (b) b.style.width = Math.round(k * 100) + "%"; };
  try {
    await nap(30); clearWorld(); if (!Object.keys(AN).length) for (const m of await Promise.all(MODS.map((k) => import(`./dnevnik/z-${k}.js`)))) Object.assign(AN, m.ANIMALS); bar(0.1); await nap();
    const ids = inRegion(reg); for (let i = 0; i < ids.length; i++) { AN[ids[i]].make({}); if (SPECIES[ids[i]].young) AN[ids[i]].make({ young: true }); bar(0.1 + 0.45 * (i + 1) / ids.length); await nap(); }
    const mod = await import(`./dnevnik/w-${reg}.js`); G.reg = reg; const R = G.R = mod.build(reg); G.W = R.W; bar(0.85); await nap(); G.day = new Day(R); Object.assign(G, { t: 0, fr: 0, ph: "dan", rt: rnd(110, 170), amb: 2, told: {} });
    for (const id of ids) { const hs = R.homes[id] || []; if (!hs.length) console.warn("dnevnik: ni doma", id); hs.slice(0, 3).forEach((h, i) => { const cr = i === 0 && SPECIES[id].acts.some((a) => a.a === "care"), e = ent(id, h, { mum: cr, own: !!OWN[id] }); if (SPECIES[id].young && cr && !OWN[id]) { const b = ent(id, { x: h.x + 0.8, y: h.y, z: h.z + 0.8 }, { young: true, parent: e }); e.baby = b; } }); }
    setupHelp(); setupCamp(); trails(); for (const p of PL) { place(p, p.i ? R.spawn2 : R.spawn); doll(save.who[p.i]).visible = false; } if (two()) G.W.addView && G.W.addView(); setPhase("dan", true, true); G.stepAll = 0; for (const e of G.ents) { stepEnt(e, 0.01); draw(e, 0.05); } bar(1); await nap(); save.reg = reg; store();
  } catch (err) { console.error(err); loading = false; Menu.show(`<h2>😕</h2><p>${tr("Kraja ni bilo mogoče naložiti.", "This place could not be loaded.")}</p>${btn("b", "map", "🗺️", "pri")}`, () => location.reload(), null, "mid"); throw err; }
  loading = false;
}
async function travel(reg) { hush(); if (reg === G.reg && G.W && G.t > 1) return resume(); if (reg !== G.reg || !G.W) await load(reg); const r = regOf(reg); G.mode = "ready"; say([!save.fl.hi && LINES.welcome, [spoken(r.n[0]), spoken(r.n[1])], r.hi], 2); save.fl.hi = 1; store(); Menu.show(`<h2 style="font-size:4.4em">${r.ic} ${L(r.n)}</h2>${btn("go", "go", "🥾", "pri")}<p>${padLine()}</p>`, () => { resume(); HA.fade(0); after(1.5, () => { const q = questNow()[0]; if (q) say(q.t); if (count() === 0) say([LINES.look, LINES.photo]); }); }, null, "mid"); }

/* ===========================================================
   KORAK IGRE
   =========================================================== */
function step(dt) {
  G.t += dt; G.fr++; for (let i = later.length - 1; i >= 0; i--) { const a = later[i]; a.t -= dt; if (a.t <= 0) { later.splice(i, 1); a.fn(); } }
  for (const p of team()) { useView(p.i); stepP(p, dt); if (G.mode !== "play") { useView(0); return; } } useView(0); world(dt); stepDay(dt); if (G.hint && (G.hint.t -= dt) < 0) G.hint = null; if ((G.amb -= dt) < 0) { G.amb = rnd(3, 8); sfx(ambient(G.reg, G.ph), null, 0.6); }
}
function world(dt) { for (const e of G.ents.slice()) stepEnt(e, dt); for (const o of G.helps) stepHelp(o, dt); stepCamp(dt); }

/* ===========================================================
   MENIJI
   =========================================================== */
const splitName = () => (save.split === "lr" ? tr("LEVO | DESNO", "LEFT | RIGHT") : tr("ZGORAJ / SPODAJ", "TOP / BOTTOM"));
function resume() { Menu.hide(); setLayout(G.n, save.split); HA.place(); HA.play(true); G.mode = "play"; ptr.wantLock = usesKb() || !two(); ptr.lost = false; lock(); for (const p of PL) p.camTog = false; }
const stop = () => { G.mode = "pause"; ptr.wantLock = false; unlock(); HA.play(false); };
function pause(why) {
  if (G.mode !== "play") return; stop(); Menu.show(`<h2>${tr("PREMOR", "PAUSED")}</h2>${why ? `<p style="color:#ffe07a;font-weight:700">${why}</p>` : ""}<div class="row">${btn("r", "cont", "▶️", "pri")}${btn("b", "book", "📖")}${btn("m", "map", "🗺️")}</div><div class="row">${two() ? btn("1", "one", "👤") + `<button data-a="o">🖥️ ${splitName()}</button>` : btn("2", "two", "👥")}${btn("s", "set", "⚙️")}${btn("q", "home", "🏠")}</div><div class="row">${questNow().map((q) => `<button data-a="n" ${sayAttr(q.t)} style="font-size:1.1em">${q.ic} ${L(q.t)} <b>${progress(q)}/${q.n}</b></button>`).join("")}</div>${controlsHTML()}`, (a) => { if (a === "r") resume(); else if (a === "b") book(); else if (a === "m") map(resume); else if (a === "1") { leave(); resume(); } else if (a === "2") lobby(true); else if (a === "o") { save.split = save.split === "lr" ? "tb" : "lr"; store(); G.mode = "play"; pause(); } else if (a === "s") settings(() => { G.mode = "play"; pause(); }); else if (a === "q") home(); else if (a === "n") return; }, resume);
}
/* zvezek: pregled kraja in stran posamezne živali */
let bkBack = null, bkReg = null;
function book(back) { if (G.mode === "play") stop(); bkBack = back || resume; bkReg = G.reg || save.reg; sfx("page"); if (!talking()) say(LINES.book, 0); grid(); }
function grid(f) {
  const r = regOf(bkReg), ids = inRegion(bkReg), S = (n) => "⭐".repeat(n || 0); Menu.show(`<div class="book"><h2>📖 ${L(r.n)} &nbsp; ${ids.filter(known).length} / ${ids.length}</h2><div class="tabs">${REGIONS.map((x) => `<button data-a="t${x.id}" class="${x.id === bkReg ? "sel" : ""}" ${isOpen(x) ? "" : "disabled"} ${sayAttr([spoken(x.n[0]), spoken(x.n[1])])}>${isOpen(x) ? x.ic : "🔒"}</button>`).join("")}</div><div class="grid">${ids.map((id) => { const s = SPECIES[id], k = known(id), b = save.book[id]; return k ? `<button data-a="s${id}" ${sayAttr(nameOf(id))}><div class="ph" ${foto[id] ? `style="background-image:url(${foto[id]})"` : ""}>${foto[id] ? "" : s.ic}</div><b>${L(s.n)}</b><small>${S(b.s)}${s.rare ? "💎" : ""}${Object.keys(b.a).length === s.acts.length ? "✅" : ""}</small></button>` : `<button data-a="u${id}"><div class="ph"><span class="un">${s.ic}</span></div><b>?</b><small>${s.rare ? "💎" : ""}</small></button>`; }).join("")}${btn("x", "back", "◀", "pri")}</div></div>`, (a) => { const id = a.slice(1); if (a === "x") bkBack(); else if (a[0] === "t") { bkReg = id; sfx("page"); grid(`[data-a="${a}"]`); } else if (a[0] === "s") page(id); else { const h = SPECIES[id]; say([SIZE[h.size], COVER[h.cover].t, WHEN[h.act].t], 2); } }, () => bkBack(), "bk"); if (f) Menu.pick(f);
}
function page(id) {
  const s = SPECIES[id], b = save.book[id]; sfx("page"); say([nameOf(id), s.is, WHEN[s.act].t], 2); Menu.show(`<div class="book"><div class="sp"><div><div class="big" ${foto[id] ? `style="background-image:url(${foto[id]})"` : ""}>${foto[id] ? "" : s.ic}</div><div class="tags"><span>${"⭐".repeat(b.s || 0)}${"☆".repeat(3 - (b.s || 0))}</span></div><div class="tags"><span>${COVER[s.cover].ic} ${L(COVER[s.cover].n)}</span><span>${["", "🐁", "🐕", "🐘"][s.size]} ${[tr("", ""), tr("MAJHNA", "SMALL"), tr("SREDNJA", "MEDIUM"), tr("VELIKA", "BIG")][s.size]}</span><span>${WHEN[s.act].ic}</span><span>${s.col.map((c) => `<i style="background:${c}"></i>`).join("")}</span></div></div><div><h2>${s.ic} ${L(s.n)}</h2><div class="acts"><button data-a="i" ${sayAttr(s.is)}>🔊 ${tr("KAKŠNA JE", "WHAT IT IS LIKE")}</button>${s.acts.map((a) => (b.a[a.a] ? `<button data-a="n" ${sayAttr([a.t, a.why].filter(Boolean))}>${ACT[a.a].ic} ${L(ACT[a.a].n)}</button>` : `<button data-a="n" class="no" disabled>❔ …</button>`)).join("")}<button data-a="f" ${sayAttr([spoken(BTN.fact[0]), spoken(BTN.fact[1])])}>💡 ${L(BTN.fact)} <small></small></button>${btn("x", "back", "◀", "pri")}</div></div></div></div>`, (a, el) => { if (a === "x") grid(`[data-a="s${id}"]`); else if (a === "f") { say(nextFact(id), 2); dots(); } else if (el.dataset.s) say(JSON.parse(el.dataset.s), 2); }, () => grid(`[data-a="s${id}"]`), "bk");
  const dots = () => { const n = b.f || 0, m = document.querySelector(`#ui-overlay [data-a="f"] small`); if (m) m.textContent = "●".repeat(n) + "○".repeat(s.facts.length - n); }; dots();
}
function map(back) {
  say(LINES.map, 2); Menu.show(`<h2>🗺️ ${tr("KAM GREMO?", "WHERE SHALL WE GO?")}</h2><div class="mapg">${REGIONS.map((r) => { const o = isOpen(r), ids = inRegion(r.id), n = ids.filter(known).length; return `<button data-a="${o ? "g" : "l"}${r.id}" class="${o ? "" : "lk"} ${r.id === (G.reg || save.reg) ? "pri0" : ""}" style="--rc:${r.c}" ${sayAttr([spoken(r.n[0]), spoken(r.n[1])])}><i>${o ? r.ic : "🔒"}</i><b>${L(r.n)}</b><small>${o ? `${n} / ${ids.length} ${n === ids.length ? "🏆" : ""}` : `📖 ${count()} / ${r.need}`}</small><span class="pr"><u style="width:${(o ? n / ids.length : count() / r.need) * 100}%"></u></span></button>`; }).join("")}</div>${btn("x", "back", "◀")}`, (a) => { if (a === "x") return back(); if (a[0] === "l") return say(LINES.locked, 2); travel(a.slice(1)); }, back, "mid"); Menu.pick(`[data-a="g${G.reg || save.reg}"]`);
}
const devName = (d) => (d === "kb" ? tr("⌨️ Tipkovnica in miška", "⌨️ Keyboard and mouse") : `🎮 ${tr("Kontroler", "Controller")} ${pads().findIndex((g) => g.index === d) + 1 || ""}`);
const toMate = (p, q) => { let ok = false; for (let i = 0; i < 12 && !ok; i++) { const a = q.yaw + i * 0.6 + 1.4, x = q.pos.x + Math.cos(a) * 1.4, z = q.pos.z + Math.sin(a) * 1.4, y = G.R.under ? q.pos.y : G.W.floor(x, q.pos.y + 0.3, z); if (G.W.ok(x, y, z, 0.3, 1.1) && Math.abs(y - q.pos.y) < 1) { place(p, { x, y, z, yaw: q.yaw }); ok = true; } } if (!ok) place(p, { x: q.pos.x, y: q.pos.y, z: q.pos.z, yaw: q.yaw }); };
const join = (l) => { G.n = 2; setSeats(l); };
function leave() { if (G.n < 2) return; const q = PL[1]; if (q.m) q.m.visible = false; lamps[1].visible = false; q.tg = null; G.n = 1; setSeats(null); useView(0); setLayout(1); HA.place(); }
function dropIn(l) { join(l); toMate(PL[1], PL[0]); if (G.W.addView) G.W.addView(); resume(); sfx("yum"); }
let lob = null;
function lobby(inGame) { const S = lob ? lob.s : [seats ? seats[0] : null, seats ? seats[1] : null]; lob = { s: S, rd: lob && lob.rd ? lob.rd : [!!inGame && S[0] !== null, false], inGame, busy: 0.25 }; if (seats && !inGame) setSeats(null); G.mode = inGame ? "pause" : "menu"; say(LINES.who, 0); drawLobby(); }
function drawLobby(f) {
  const S = lob.s, full = S[0] !== null && S[1] !== null && lob.rd[0] && lob.rd[1], seat = (i) => { const h = hero(i), d = S[i]; return `<div class="seat ${d !== null ? "on" : ""}" data-seat="${i}" style="--pc:${h.c}"><b class="t">${tr("IGRALEC", "PLAYER")} ${i + 1}</b>${d !== null ? `<span class="sk"><i data-ar="${i}-">◀</i>${h.ic} ${L(h.n)}<i data-ar="${i}+">▶</i></span><span>${devName(d)}</span>${lob.rd[i] ? `<span class="ok">✓ ${tr("PRIPRAVLJEN", "READY")}</span>` : `<span>◀ ▶ ${tr("nato", "then")} <kbd>${d === "kb" ? "Enter" : "A"}</kbd></span>`}` : `<span>${S[1 - i] === null && i ? tr("čaka na prvega igralca", "waiting for player 1") : `${tr("Pritisni", "Press")} <kbd>A</kbd> ${tr("na kontrolerju", "on a controller")}${S.includes("kb") ? "" : ` ${tr("ali", "or")} <kbd>Enter</kbd> ${tr("na tipkovnici", "on the keyboard")}`}`}</span>`}</div>`; };
  Menu.show(`<div><h2>${tr("DVA RAZISKOVALCA", "TWO EXPLORERS")}</h2></div><div class="seats">${seat(0)}${seat(1)}</div><div class="row" style="justify-content:center"><button data-a="go" class="${full ? "pri" : ""}" ${full ? "" : "disabled"}>🥾 ${tr("GREMO", "LET'S GO")}</button><button data-a="o">🖥️ ${splitName()}</button>${btn("b", "back", "◀")}</div>`, (a) => { if (a === "go") { const s = lob.s.slice(), g = lob.inGame; lob = null; if (g) dropIn(s); else { join(s); home(); } } else if (a === "o") { save.split = save.split === "lr" ? "tb" : "lr"; store(); drawLobby("o"); } else lobbyBack(); }, null, "lob"); if (f) Menu.pick(`[data-a="${f}"]`);
  document.querySelectorAll("#ui-overlay [data-seat]").forEach((n) => n.addEventListener("click", (e) => { const r = e.target.closest("[data-ar]"); if (r) nextHero(+r.dataset.ar[0], r.dataset.ar[1] === "+" ? 1 : -1); else seatPress("kb", "ok", true); }));
}
function lobbyBack() { const g = lob.inGame; lob = null; if (g) { G.mode = "play"; pause(); } else { leave(); home(); } }
function nextHero(i, d) { let k = save.who[i]; do k = (k + d + NS) % NS; while (k === save.who[1 - i]); setHero(i, k); show(k); sfx("ui"); drawLobby(); }
const show = (k) => { doll(k).userData.show = 1.4; say([spoken(HERO[k].n[0]), spoken(HERO[k].n[1])], 2); };
/* vrne true, če je pritisk porabljen za sedež */
function seatPress(id, a, click) {
  const S = lob.s, rd = lob.rd, i = S.indexOf(id); if (a === "left" || a === "right") { if (i < 0 || rd[i]) return false; nextHero(i, a === "left" ? -1 : 1); return true; }
  if (a === "ok") { if (i >= 0) { if (rd[i]) return !!click; rd[i] = true; sfx("yum"); show(save.who[i]); drawLobby(); return true; } const j = S.indexOf(null); if (j < 0 || (j === 1 && S[0] === null)) return true; S[j] = id; rd[j] = false; sfx("ok"); show(save.who[j]); drawLobby(); return true; }
  if (a === "back") { if (i >= 0 && rd[i]) { rd[i] = false; sfx("ui"); drawLobby(); } else if (i >= 0) { S[i] = null; if (i === 0 && S[1] !== null) { S[0] = S[1]; S[1] = null; rd[0] = rd[1]; rd[1] = false; setHero(0, save.who[1]); } sfx("ui"); drawLobby(); } else lobbyBack(); return true; } return false;
}
let padN = -1; function stepLobby(dt) {
  if (lob.busy > 0) { lob.busy -= dt; return; } const n = pads().length; if (n !== padN) { padN = n; drawLobby(); } let ate = false; const seen = [];
  for (const p of presses) { if (p.a === "menu") p.a = "ok"; if (seen.includes(p.a) && !lob.s.includes(p.id)) continue; seen.push(p.a); if (seatPress(p.id, p.a)) ate = true; if (!lob) return; }
  if (["up", "down", "left", "right", "navU", "navD", "navL", "navR"].some(hit)) lob.nav = true; if (lob.s.some((d, i) => d !== null && !lob.rd[i])) return; if (!ate && !(hit("ok") && lob.s.includes(null) && !lob.nav)) Menu.step();
}
let pk = null, picked = false;
function pickOne(then) { G.mode = "menu"; pk = { f: -1 }; say(LINES.who, 2); Menu.show(`<div><h2>${tr("KDO GRE RAZISKOVAT?", "WHO IS GOING EXPLORING?")}</h2></div><div class="skins">${HERO.map((h, k) => `<button data-a="k${k}" data-k="${k}" class="${k === save.who[0] ? "pri" : ""}" style="--pc:${h.c}">${L(h.n)}</button>`).join("")}</div><div class="row" style="justify-content:center">${btn("b", "back", "◀")}</div>`, (a) => { if (a === "b") return home(); pk = null; picked = true; setHero(0, +a[1]); then(); }, home, "lob"); }
/* raziskovalci stojijo v taboru; med izbiro so vsi v vrsti */
function stageDolls(dt) {
  const c = G.R.camp, a = c.yaw || 0, f0 = pk && document.querySelector("#ui-overlay button.f[data-k]"), n = f0 ? +f0.dataset.k : -1, on = pk || lob; if (pk && n !== pk.f) { const first = pk.f < 0; pk.f = n; if (n >= 0 && !first) show(n); }
  for (let k = 0; k < NS; k++) { const m = doll(k), u = m.userData, i = pk ? k : save.who.indexOf(k); m.visible = pk ? true : lob ? i >= 0 && lob.s[i] !== null : i >= 0 && i < G.n; if (!m.visible) continue; u.fz = damp(u.fz || 0, pk && k === n ? 1 : 0, 8, dt); const x = pk ? (k - 1.5) * 1.15 : two() || lob ? (i ? 0.8 : -0.8) : 0, z = -1.8 - u.fz * 0.5, wx = c.x - x * Math.cos(a) + z * Math.sin(a), wz = c.z + x * Math.sin(a) + z * Math.cos(a); m.position.set(wx, G.W.H(wx, wz) + (G.R.under ? 0.7 + Math.sin(menuT * 1.3 + k) * 0.08 : 0), wz); m.rotation.set(0, a, 0); if (u.show > 0) u.show -= dt; const s = u.ps || (u.ps = {}); s.act = u.show > 0 ? "wave" : ""; s.v = 0; s.swim = !!G.R.under; PR.animateExplorer(m, s, dt); }
  return on;
}
function home() {
  lob = pk = null; ptr.wantLock = false; unlock(); useView(0); setLayout(1); HA.place(); HA.play(false); HA.fade(0); G.mode = "menu"; lamps.forEach((l) => (l.visible = false)); const go = () => { const f = () => (G.t > 1 ? resume() : travel(G.reg)); if (two() || picked) f(); else pickOne(f); };
  Menu.show(`<h2>🐾 ${tr("Andrejev dnevnik živali", "Andrej's Animal Diary")}</h2><p style="font-size:1.5em;font-weight:850">📖 ${count()} / ${ORDER.length} &nbsp; 🏅 ${Object.keys(save.qd).length} / ${QUESTS.length}</p><div class="row">${btn("go", "go", "🥾", "pri", 'style="font-size:2.2em"')}</div><div class="row">${btn("m", "map", "🗺️")}${btn("b", "book", "📖")}</div><div class="row">${btn("p1", "one", "👤", two() ? "" : "sel")}${btn("p2", "two", "👥", two() ? "sel" : "")}${two() ? PL.map((p) => `<span class="chip" style="--pc:${hero(p.i).c}">${L(hero(p.i).n)}</span>`).join("") : `<span class="chip" style="--pc:${hero(0).c}">${L(hero(0).n)}</span>`}</div><div class="row">${btn("s", "set", "⚙️")}${btn("c", "ctl", "🎮")}</div><p id="padl">${padLine()}</p>`, (a) => { if (a === "go") go(); else if (a === "m") map(home); else if (a === "b") book(home); else if (a === "p1") { leave(); pickOne(home); } else if (a === "p2") { lob = { s: seats ? seats.slice() : [null, null] }; lobby(false); } else if (a === "s") settings(home); else Menu.show(controlsHTML() + btn("b", "back", "◀", "pri"), home, home); });
}
let setWho = 0; function settings(back, f) {
  if (!two()) setWho = 0; const C = setWho ? save.p2 : save, yn = (v) => (v ? tr("DA", "YES") : tr("NE", "NO")), row = (a, t, v) => `<button data-a="${a}">${t}: <b>${v}</b></button>`;
  Menu.show(`<h2>${tr("NASTAVITVE", "SETTINGS")}</h2>${two() ? row("w", "👥 " + tr("Pogled za", "Look for"), L(hero(setWho).n)) : ""}${row("s", tr("Občutljivost pogleda", "Look sensitivity"), C.sens + " / 10")}${row("i", tr("Obrni gor–dol", "Invert up–down"), yn(C.inv))}${row("h", tr("Pomoč pri fotografiranju", "Photo help"), yn(+C.assist))}${row("g", "🔊 " + tr("Pripovedovalec", "Narrator"), save.voice + " / 9")}${row("v", "🔔 " + tr("Zvoki", "Sounds"), save.vol + " / 10")}${row("m", "🎵 " + tr("Glasba", "Music"), yn(save.music))}${row("z", "🗑️ " + tr("Nov prazen zvezek", "New empty notebook"), save.fl.ask ? tr("res? pritisni še enkrat", "sure? press again") : "")}${btn("b", "back", "◀", "pri")}`, (a) => { const ask = save.fl.ask; delete save.fl.ask; if (a === "b") return back(); if (a === "w") setWho = 1 - setWho; if (a === "s") C.sens = C.sens % 10 + 1; if (a === "i") C.inv = !C.inv; if (a === "h") C.assist = +C.assist ? 0 : 2; if (a === "g") { save.voice = (save.voice + 3) % 12; if (save.voice > 9) save.voice = 0; hush(); say(LINES.book, 2); } if (a === "v") { save.vol = (save.vol + 1) % 11; setVol(); } if (a === "m") save.music = !save.music; if (a === "z") { if (ask) { Object.assign(save, { book: {}, helped: {}, camp: {}, vis: {}, qd: {}, fl: {}, reg: "gozd" }); for (const k in foto) delete foto[k]; storeFoto(); store(); location.reload(); return; } save.fl.ask = 1; } store(); settings(back, a); }, () => { delete save.fl.ask; back(); });
  Menu.pick(`[data-a="${f || "s"}"]`);
}

/* ===========================================================
   GLAVNA ZANKA
   =========================================================== */
function hudP(p, dt) {
  const I = p.v.inp, marks = [], blips = []; for (const e of G.ents) { if (e.young || !shown(e) || e.off) continue; const k = known(e.id), d = d3(e.pos, p.pos), top = () => V(e.pos.x, e.pos.y + e.h + 0.25, e.pos.z); if (d < 62) blips.push(k ? { p: e.pos, i: SPECIES[e.id].ic, s: 21 } : { p: e.pos, q: 1 }); if (p.cam) continue; if (p.tg === e && k) marks.push({ p: top(), t: L(SPECIES[e.id].n), i: canRec(e) ? "✏️" : e.st === "act" && ACT[e.act] ? ACT[e.act].ic : "", c: "n" }); else if (e.note > 0) marks.push({ p: top(), i: "🎵", c: "s", edge: d < 60 }); else if (d < 40 && !k) marks.push({ p: top(), i: "?", c: "q", a: clamp(1.5 - d / 40, 0.45, 1) }); else if (d < 16 && canRec(e)) marks.push({ p: top(), i: "✏️", c: "s", a: 0.9 }); }
  for (const o of G.helps) if (!o.done) { blips.push({ p: o.e.pos, i: "🆘", edge: d2(o.e.pos, p.pos) < 90 }); if (!p.cam && d3(o.e.pos, p.pos) < 45) marks.push({ p: V(o.e.pos.x, o.e.pos.y + o.e.h + 0.5, o.e.pos.z), i: "🆘", c: "h" }); if (o.fol && o.mum) { marks.push({ p: V(o.mum.pos.x, o.mum.pos.y + o.mum.h + 0.6, o.mum.pos.z), i: "💛", c: "h", edge: true }); blips.push({ p: o.mum.pos, i: "💛", edge: true }); } if (o.h.kind === "road" && d2(o.e.pos, p.pos) < 12) marks.push({ p: V(o.q.to.x, G.W.H(o.q.to.x, o.q.to.z) + 0.8, o.q.to.z), i: "🏁", c: "h", edge: true }); }
  blips.push({ p: G.R.camp, i: "⛺", edge: true }); if (d2(G.R.camp, p.pos) < 26 && !p.cam) for (const s of G.sites) if (!s.on) marks.push({ p: V(s.pos.x, s.pos.y + 1, s.pos.z), i: "🔨", c: "s" }); if (G.hint && !p.cam) { const e = G.hint.e; marks.push({ p: V(e.pos.x, e.pos.y + e.h + 0.9, e.pos.z), i: G.hint.i, c: "h", edge: true }); blips.push({ p: e.pos, q: !known(e.id), i: SPECIES[e.id].ic, edge: true }); } if (two()) { const q = PL[1 - p.i]; if (d3(q.pos, p.pos) > 5) marks.push({ p: V(q.pos.x, q.pos.y + 1.7, q.pos.z), t: L(hero(q.i).n), c: "p", col: hero(q.i).c, edge: true }); blips.push({ p: q.pos, i: "🧒", edge: true }); }
  let cam = null; if (p.cam) { if ((p.fT = (p.fT || 0) - dt) < 0) { p.fT = 0.12; p.fr = frameOf(p); } const f = p.fr, st = rate(f); cam = { ok: !!f, i: f ? "⭐".repeat(st) : "", t: `${key("fire", I)} 📸 ${f && known(f.e.id) ? L(SPECIES[f.e.id].n) : f ? "?" : ""}` }; }
  huds[p.i].update(dt, { cam, quests: questNow().map((q) => `<div><i>${q.ic}</i><span>${L(q.t).toUpperCase()}</span><b>${progress(q)}/${q.n}</b></div>`).join(""), cnt: `📖 ${inRegion(G.reg).filter(known).length} / ${inRegion(G.reg).length}`, time: PIC[G.ph] + (G.raining ? (G.reg === "antarktika" ? "🌨️" : "🌧️") : ""), use: p.use, ring: p.ring, marks, blips, yaw: p.cy, pos: p.pos, range: 62, click: ptr.wantLock && !ptr.locked && I.dev === "kb" && (!two() || I.src === "kb") ? tr("KLIKNI ZA POGLED Z MIŠKO", "CLICK TO LOOK WITH THE MOUSE") : "" }, p.v.cam);
}
const inMenu = () => G.mode === "menu" || G.mode === "ready";
function prep(i) { const mn = inMenu(), p = PL[i], one = layout.n < 2; FX.px(viewPx()); if (!mn) for (const q of team()) if (q.m) q.m.visible = !(q === p && (p.ck > 0.5 || (p.cn ?? 4) < 0.75)); const c = G.R.camp; G.W.view(i, views[i].cam, mn ? v1.set(c.x, G.W.H(c.x, c.z), c.z) : p.pos, one || mn ? null : PL[1 - i].pos); if (G.R.view) G.R.view(i, views[i].cam); }
let lastT = 0, menuT = 0, goneT = 0, wheelT = 0; canvas.addEventListener("wheel", () => { wheelT = performance.now(); }, { passive: true }); function frame(now) { requestAnimationFrame(frame); let dt = (now - lastT) / 1000; lastT = now; if (dt > 0.001 && dt < 0.5 && G.mode !== "load") autoQuality(dt * 1000); tick(clamp(dt, 0.001, 0.05)); }
function tick(dt) {
  pollInput(dt, Menu.open || G.mode !== "play"); G.wheel = performance.now() - wheelT < 120; stepMusic(); stepVoice(); useMenu();
  if (Menu.open) { if (lob) stepLobby(dt); else if (G.mode === "pause" && hit("pause")) resume(); else Menu.step(); }
  else if (G.mode === "play") { let pz = false; for (const p of team()) if (pHit(p, "pause") || (ptr.lost && (!two() || p.v.inp.src === "kb"))) pz = true; const jn = joiner(); if (jn) { pause(); lob = { s: [jn.p1, jn.p2], rd: [true, false] }; lobby(true); } else if (pz) { ptr.lost = false; pause(); } else { step(dt); if (G.mode === "play" && two()) padGone(dt); } }
  if (!G.W || G.mode === "load") return; useView(0); const live = G.mode === "play" || inMenu(), c = views[0].cam;
  if (inMenu()) { menuT += dt; G.fr++; const on = stageDolls(dt), k = G.R.camp, a = (k.yaw || 0) + (on ? Math.sin(menuT * 0.3) * 0.05 : 0.5 + Math.sin(menuT * 0.07) * 0.35), R = on ? 5.4 : 8.2, x = k.x - Math.sin(a) * R, z = k.z - Math.cos(a) * R, y = G.W.H(k.x, k.z), uo = G.R.under ? 0.7 : 0; c.up.set(0, 1, 0); c.position.set(x, Math.max(y, G.W.H(x, z)) + 1.5 + uo, z); c.lookAt(k.x, y + (on ? 0.75 : 1.1) + uo, k.z); c.fov = 46; c.updateProjectionMatrix(); world(dt); }
  else if (live) { for (const m of dolls.values()) if (!team().some((p) => p.m === m)) m.visible = false; for (const p of team()) { drawP(p, dt); useView(p.i); camP(p, dt); } useView(0); }
  if (live) { for (const e of G.ents) draw(e, dt); FX.step(dt, G.W); G.W.tick(dt); if (G.R.tick) G.R.tick(dt, G.t, { phase: G.ph, rain: G.raining, wet: G.day.wet || 0, views, players: team() }); G.day.tick(dt, views); if (PR.tick) PR.tick(dt); FX.flush(); }
  if (G.mode === "play") { for (const p of team()) { useView(p.i); hudP(p, dt); } useView(0); } if (!G.noDraw) { render(prep); if (G.snap) develop(); } useView(0);
}
function padGone(dt) { const i = views.findIndex((v) => v.inp.src !== "kb" && !v.inp.pad); goneT = i < 0 ? 0 : goneT + dt; if (goneT > 0.6) { goneT = 0; pause(`${L(hero(i).n)}: ${tr("kontroler se je izključil. Prižgi ga in pritisni A (lahko tudi na drugem kontrolerju).", "the controller was disconnected. Turn it on and press A (another controller works too).")}`); } }
document.addEventListener("visibilitychange", () => { if (document.hidden) { hush(); pause(); } }); window.addEventListener("blur", () => { if (usesKb()) pause(); });
const padl = () => { const p = document.getElementById("padl"); if (p) p.innerHTML = padLine(); }; window.addEventListener("gamepadconnected", padl); window.addEventListener("gamepaddisconnected", () => { if (!two() && minp.dev === "pad") pause(); padl(); });
if (/[?&]test\b/.test(location.search) && location.hostname === "localhost") window.__g = { G, PL, AN, PR, SPECIES, load, travel, home, pause, resume, tick, step, save, views, setPhase, setRain, record, shoot, place, foto, book, page, grid, map, choose, arrive, join, setLayout, HA, hint, build, helped, questNow, progress, scene, minp, lobby, pickOne, tentMenu, get lob() { return lob; } };
[0, 1].forEach((i) => huds[i].color(hero(i).c));
(async () => { try { await load(save.reg); home(); } finally { window.ready = true; } })(); requestAnimationFrame(frame);
