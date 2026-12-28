/* ===========================================================
   KOCKOGRAD — gradnja: razbij, postavi, zid z vlečenjem, razveljavi,
   čarobni načrti (hologram + robotka in bobra, ki gradijo)
   Sprememba: [x, y, z, staro, novo]. Dolge spremembe gredo v vrsto G.jobs in
   se izvajajo po malem, da igra teče gladko.
   =========================================================== */
import { THREE, V, clamp, lerp, damp, rnd, pick, tr, sfx, rumble, scene, camera } from "../sokol/core.js";
import * as FX from "../sokol/fx.js";
import { isPad, G, PL, two, team, on, hit, off, free, kbd, d2, lit } from "./g.js";
import { BLOCKS, B, HY, SEA, PLAN, PLANS, blockMesh, planMesh, planBlocks, blockIcon } from "./world.js";
import { TILE } from "./w-tiles.js"; import { TILES, SHAPE, SH, SOLID, DX, DZ } from "./w-blocks.js";
import { helper, item, animate, HELPERS } from "./models.js";
import { huds } from "./ui.js";
import { doAct, BODY } from "./player.js";

/* ---------- gradiva (raziskovalni način): vsak blok sodi v eno skupino ---------- */
export const MATS = [["les", "🪵", tr("les", "wood")], ["kamen", "🪨", tr("kamen", "stone")], ["zemlja", "🟫", tr("zemlja in pesek", "earth and sand")], ["cvet", "🌼", tr("cvetje in listje", "flowers and leaves")], ["dragulj", "💎", tr("dragulji", "gems")]];
const MK = { les: "les", oprema: "les", kamen: "kamen", grad: "kamen", zid: "kamen", streha: "kamen", cesta: "kamen", steklo: "zemlja", barve: "cvet", luci: "dragulj" };
export function matOf(id) { const q = BLOCKS[id]; if (!q || !q.cat) return null; if (["zlato", "zlata_ruda", "rubin", "smaragd"].includes(q.k)) return "dragulj"; if (q.k === "bakla" || q.k === "ulicna") return "les"; if (q.shape === "liquid") return "zemlja"; if (q.cat === "narava") return q.snd === "grass" && !q.nat || q.shape === "cross" || q.shape === "leaves" ? "cvet" : q.snd === "wood" || q.snd === "cloth" ? "cvet" : "zemlja"; return MK[q.cat] || "kamen"; }
export const have = (id) => free() || (G.meta.mat[matOf(id)] || 0) > 0;
const gain = (v, n) => { const k = matOf(v & 255); if (k && !free()) G.meta.mat[k] = Math.max(0, (G.meta.mat[k] || 0) + n); };
const avg = {}; export const colorOf = (id) => avg[id] || (avg[id] = (() => { const q = BLOCKS[id]; return [q.tile[1], q.tile[0]].map((t) => { const a = TILE(TILES[t]).avg; return new THREE.Color().setRGB(a[0], a[1], a[2], THREE.SRGBColorSpace); }); })());
/* bloki, ki jih igralec izbira (brez dna sveta) */
export const PICK = BLOCKS.filter((q) => q && q.cat);

/* ---------- oznake: obris, duh bloka, razpoke, okvir zidu ---------- */
const L = { box: null }, a1 = V(0, 0, 0), dir = V(0, 0, 0), at0 = V(0, 0, 0);
function frame(w, col, op) { const g = new THREE.BufferGeometry(), p = [], I = [], bx = (x0, y0, z0, x1, y1, z1) => { const o = p.length / 3; for (const [x, y, z] of [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]) p.push(x, y, z); for (const f of [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 3, 7, 6, 3, 6, 2, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5]) I.push(o + f); }; const a = -w, b = 1 + w; for (const y of [0, 1]) for (const z of [0, 1]) bx(a, y - w, z - w, b, y + w, z + w); for (const x of [0, 1]) for (const z of [0, 1]) bx(x - w, a, z - w, x + w, b, z + w); for (const x of [0, 1]) for (const y of [0, 1]) bx(x - w, y - w, a, x + w, y + w, b); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, fog: false })); m.renderOrder = 7; m.frustumCulled = false; m.visible = false; return m; }
const crackT = []; { for (let k = 0; k < 6; k++) { const c = document.createElement("canvas"); c.width = c.height = 32; const x = c.getContext("2d"); let s = 77; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647); x.fillStyle = "rgba(12,10,20,.85)"; for (let i = 0; i < 3 + k * 2; i++) { let a = 16, b = 16; const an = R() * 6.28; for (let j = 0; j < 3 + k * 3; j++) { x.fillRect(a | 0, b | 0, 1.6, 1.6); a += Math.cos(an + R() * 1.6 - 0.8) * 1.6; b += Math.sin(an + R() * 1.6 - 0.8) * 1.6; } } const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; crackT.push(t); } }
const MK3 = [0, 1].map(() => { const o = { out: frame(0.012, "#10131f", 0.75), out2: frame(0.022, "#ffffff", 0.35), wall: frame(0.03, "#7dffb0", 0.8), crack: new THREE.Mesh(new THREE.BoxGeometry(1.006, 1.006, 1.006).translate(0.5, 0.5, 0.5), new THREE.MeshBasicMaterial({ map: crackT[0], transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })), ghost: new THREE.Group(), fill: new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5), new THREE.MeshBasicMaterial({ color: "#7dffb0", transparent: true, opacity: 0.22, depthWrite: false, fog: false })) }; o.crack.visible = false; o.crack.renderOrder = 5; o.fill.visible = false; o.fill.renderOrder = 6; for (const k in o) scene.add(o[k]); return o; });
export const marks = MK3;
/* oznake vidi samo igralec, ki gradi */
export function showMarks(i, one) { for (let k = 0; k < 2; k++) { const o = MK3[k], p = PL[k], v = k === i && p.show && G.mode !== "menu"; o.out.visible = o.out2.visible = !!(v && p.show.hit); o.ghost.visible = !!(v && p.show.ghost); o.crack.visible = !!(v && p.show.crack); o.wall.visible = o.fill.visible = !!(v && p.show.wall); if (p.holo) p.holo.visible = v; } }

/* ---------- merjenje ---------- */
export function aim(p) { const cam = p.v.cam; cam.getWorldDirection(dir); const first = p.first && !p.car, o = first ? cam.position : a1.copy(cam.position).addScaledVector(dir, Math.max(0, p.camD - 0.3)); at0.copy(o); return G.W.ray(at0, dir, free() ? 8.5 : 6.5, {}); }
const inBody = (x, y, z) => { for (const p of team()) { if (p.car) continue; if (x < p.pos.x + BODY.x && x + 1 > p.pos.x - BODY.x && z < p.pos.z + BODY.z && z + 1 > p.pos.z - BODY.z && y < p.pos.y + BODY.y * 2 && y + 1 > p.pos.y + 0.02) return true; } return false; };
export const sndOf = (id) => (BLOCKS[id] ? BLOCKS[id].snd : "stone");
/* ---------- razveljavi ---------- */
export function record(p, ch, o = {}) { if (!ch || !ch.length) return; const U = p.undo || (p.undo = []); U.push({ ch, ...o }); if (U.length > 80) U.shift(); p.redo = []; G.dirty = true; }
export function undo(p, back) {
  const A = back ? p.undo : p.redo, Z = back ? p.redo : p.undo; if (G.jobs.some((j) => j.p === p && j.kind === "undo")) return; if (back) { const j = G.jobs.find((q) => q.p === p && q.kind === "plan"); if (j) { cancelJob(j); return; } } if (!A || !A.length) { huds[p.i].msg(back ? tr("Ni česa razveljaviti", "Nothing to undo") : tr("Ni česa uveljaviti", "Nothing to redo"), "", 1); sfx("no"); return; }
  const e = A.pop(); Z.push(e); sfx(back ? "undo" : "redo", p.pos); for (const c of e.ch) { const a = back ? c[4] : c[3], b = back ? c[3] : c[4]; gain(a, 1); gain(b, -1); } if (e.ch.length < 40) { G.W.apply(e.ch, back); for (const c of e.ch.slice(0, 8)) FX.puff(a1.set(c[0] + 0.5, c[1] + 0.5, c[2] + 0.5), "#fff", 0.5, 0.4, 0.3, 0.5); after(e.ch); } else G.jobs.push({ kind: "undo", p, ch: back ? [...e.ch].reverse() : e.ch, back, i: 0 }); G.dirty = true;
}
const after = (ch) => { if (G.onEdit) G.onEdit(ch); };

/* ---------- posamezni bloki in zid ---------- */
function breakAt(p, h) { const id = h.id, ch = G.W.remove(h.x, h.y, h.z); if (!ch) { sfx("no"); return false; } record(p, ch); for (const c of ch) gain(c[3], 1); burst(h.x, h.y, h.z, id); sfx("bk_" + sndOf(id), a1.set(h.x + 0.5, h.y + 0.5, h.z + 0.5)); doAct(p, "break", 0.24); rumble(0.2, 0.35, 60, p.v.inp); G.meta.st.brk = (G.meta.st.brk || 0) + 1; after(ch); return true; }
export function burst(x, y, z, id, n = 8) { G.fy = G.W.exact(x + 0.5, z + 0.5, y + 0.9) ?? y; const c = colorOf(id); FX.debris(a1.set(x + 0.5, y + 0.5, z + 0.5), n, [c[0], c[1], c[0]], 3.2, 0.13); }
function placeAt(p, h, id) {
  const q = BLOCKS[id], W = G.W, c = h.place; if (!have(id)) { huds[p.i].msg(tr("Zmanjkalo je: ", "You ran out of: ") + MATS.find((m) => m[0] === matOf(id))[2], tr("Razbij kocke in odpri skrinje.", "Break blocks and open chests."), 2); sfx("no"); return null; } let rot = W.orient(id, h, p.yaw); if (p.rot) rot = turnRot(q, rot, p.rot);
  /* polovička na polovičko = cel blok */
  if (q.shape === "slab" && h.id === id && q.base && (h.ny > 0 && !(h.v >> 8) || h.ny < 0 && h.v >> 8)) { const old = W.set(h.x, h.y, h.z, B[q.base], 0); const ch = [[h.x, h.y, h.z, old, B[q.base]]]; return ch; }
  if (q.solid && inBody(c.x, c.y, c.z) && q.shape !== "slab") { if (p.pitch < -0.9 && p.gnd && c.y <= p.pos.y + 0.5) { p.vel.y = Math.max(p.vel.y, 7.6); p.wait = 0.17; } return null; } const ch = W.place(c.x, c.y, c.z, id, q.bed ? fitBed(c, rot) : rot); if (!ch) return null; return ch;
}
/* postelja se sama obrne, če drugi del ne gre v zid */
const BX = [0, 1, 0, -1], BZ = [-1, 0, 1, 0]; const fitBed = (c, r) => { for (const k of [0, 1, 3, 2]) { const d = (r + k) & 3, v = G.W.get(c.x + BX[d], c.y, c.z + BZ[d]); if (!v || G.W.soft(v)) return (r & ~3) | d; } return r; };
const turnRot = (q, r, k) => { switch (q.shape) { case "stairs": case "slope": case "ramp": case "boxes": case "door": case "gate": case "flag": return (r & ~3) | ((r + k) & 3); case "log": return (r + k) % 3; case "pane": return (r + k) & 1; default: return r; } };
/* vlečenje zidu: iz začetne celice do točke, kamor igralec gleda */
function dragEnd(p, s) {
  const o = at0, cy = s.y + 0.5; let best = null; /* začetek ob strani bloka nad glavo = strop */ const up = dir.y > 0.05 && cy - o.y > 0.4 && p.drag && p.drag.h.ny < 1, flat = dir.y < -0.05 || up ? (cy - o.y) / dir.y : 1e9, X = Math.abs(dir.x) > Math.abs(dir.z), n = X ? dir.x : dir.z, vert = ((X ? s.x : s.z) + 0.5 - (X ? o.x : o.z)) / (n || 1e-6), t = vert > 0.3 && vert < 60 && !up && !(flat < vert * 1.35) ? vert : flat < 45 ? flat : vert > 0 ? vert : 0; const q = { x: Math.floor(o.x + dir.x * t), y: Math.floor(o.y + dir.y * t), z: Math.floor(o.z + dir.z * t) }; if (t === flat) q.y = s.y; else if (X) q.x = s.x; else q.z = s.z; const R = 31; for (const k of ["x", "y", "z"]) q[k] = clamp(q[k], s[k] - R, s[k] + R); q.y = clamp(q.y, 1, HY - 3); return q;
}
function wallBuild(p, a, b, id) {
  const W = G.W, q = BLOCKS[id], rot0 = p.drag.rot, L1 = []; const [x0, x1] = [Math.min(a.x, b.x), Math.max(a.x, b.x)], [y0, y1] = [Math.min(a.y, b.y), Math.max(a.y, b.y)], [z0, z1] = [Math.min(a.z, b.z), Math.max(a.z, b.z)]; const one = q.shape === "door" || q.bed; let lack = false; for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { if (one && (y - y0) % 2) continue; const o = W.get(x, y, z); if (o && !W.soft(o)) continue; if (q.solid && inBody(x, y, z)) continue; if (!free() && (G.meta.mat[matOf(id)] || 0) < L1.length + 1) { lack = true; continue; } if (one) { const c = W.place(x, y, z, id, rot0); if (c) L1.push(...c); } else L1.push([x, y, z, W.setV(x, y, z, id | rot0 << 8), id | rot0 << 8]); }
  if (L1.length) { record(p, L1); for (const c of L1) gain(c[4], -1); sfx("pl_" + sndOf(id), p.pos); sfx("pop", p.pos, 0.5); for (const c of L1.slice(0, 26)) FX.puff(a1.set(c[0] + 0.5, c[1] + 0.5, c[2] + 0.5), "#fff8e0", 0.5, 0.5, 0.4, 0.4); doAct(p, "place"); G.meta.st.put = (G.meta.st.put || 0) + L1.length; if (L1.length > 11) G.meta.st.wall = 1; after(L1); } if (lack) sfx("no");
}
export function build(p, dt) {
  const W = G.W, S = p.show || (p.show = {}), M = MK3[p.i]; p.wait = (p.wait || 0) - dt; S.hit = S.ghost = S.crack = S.wall = false; if (p.car || p.bed) { p.drag = null; p.tg = null; return; }
  if (p.plan) return planAim(p, dt); const h = aim(p), id = p.hot[p.slot]; p.tg = h; if (hit(p, "rot")) { p.rot = ((p.rot || 0) + 1) & 3; sfx("ui"); } if (hit(p, "pick") && h && BLOCKS[h.id].cat) { const i = p.hot.indexOf(h.id); if (i >= 0) p.slot = i; else p.hot[p.slot] = h.id; sfx("ok"); }
  /* razbijanje */
  if (h) { S.hit = true; const b = bounds(h); for (const o of [M.out, M.out2]) { o.position.set(b[0], b[1], b[2]); o.scale.set(b[3] - b[0], b[4] - b[1], b[5] - b[2]); } }
  if (on(p, "brk") && h && !p.drag) { const k = h.x + "," + h.y + "," + h.z; if (p.bk !== k) { p.bk = k; p.bt = 0; } const need = free() ? 0 : Math.max(0.05, BLOCKS[h.id].hard * 1.1); p.bt += dt; if (!free() && p.at > 0.95) { doAct(p, "break", 0.28); sfx("tap_" + sndOf(h.id), a1.set(h.x + 0.5, h.y + 0.5, h.z + 0.5), 0.6); } if (p.wait <= 0 && p.bt >= need) { breakAt(p, h); p.wait = hit(p, "brk") ? 0.3 : free() ? 0.17 : 0.1; p.bt = 0; } else if (need > 0.08) { S.crack = true; M.crack.position.set(h.x, h.y, h.z); M.crack.material.map = crackT[clamp(p.bt / need * 6 | 0, 0, 5)]; } } else { p.bk = null; p.bt = 0; }
  if (!id) return;
  /* postavljanje: kratek pritisk = blok, drži in vleci = zid */
  if (hit(p, "put") && h && !G.useFirst) { const c = h.place; p.drag = { s: { ...c }, e: { ...c }, h, t: 0, rot: turnRot(BLOCKS[id], W.orient(id, h, p.yaw), p.rot || 0), id, lx: p.yaw, ly: p.pitch }; }
  if (p.drag) { const D = p.drag; D.t += dt; const mv = Math.abs(p.yaw - D.lx) + Math.abs(p.pitch - D.ly); D.e = dragEnd(p, D.s); const n = Math.abs(D.e.x - D.s.x) + Math.abs(D.e.y - D.s.y) + Math.abs(D.e.z - D.s.z); D.on = D.on || D.t > 0.28 && mv > 0.05 && n > 0; if (!D.on) D.e = { ...D.s };
    if (hit(p, "brk") || p.hot[p.slot] !== D.id) { p.drag = null; sfx("no"); } else if (!on(p, "put")) { p.drag = null; if (D.on) wallBuild.call(null, Object.assign(p, { drag: D }), D.s, D.e, D.id), p.drag = null; else { const ch = placeAt(p, D.h, D.id); if (ch) { record(p, ch); gain(D.id, -1); const c = ch[0]; sfx("pl_" + sndOf(D.id), a1.set(c[0] + 0.5, c[1] + 0.5, c[2] + 0.5)); FX.puff(a1, "#fff", 0.45, 0.35, 0.2, 0.35); doAct(p, "place", 0.26); rumble(0.1, 0.25, 50, p.v.inp); G.meta.st.put = (G.meta.st.put || 0) + 1; after(ch); } else if (p.wait > 0) p.pillar = D; } }
    else if (D.on) { const a = D.s, b = D.e, x = Math.min(a.x, b.x), y = Math.min(a.y, b.y), z = Math.min(a.z, b.z), w = Math.abs(a.x - b.x) + 1, t = Math.abs(a.y - b.y) + 1, d = Math.abs(a.z - b.z) + 1; S.wall = true; S.size = [w, t, d]; M.fill.position.set(x - 0.01, y - 0.01, z - 0.01); M.fill.scale.set(w + 0.02, t + 0.02, d + 0.02); M.wall.position.set(x, y, z); M.wall.scale.set(w, t, d); }
  }
  /* skok in blok pod noge: stolp */
  if (p.pillar) { if (p.wait <= 0) { const D = p.pillar; p.pillar = null; const ch = W.place(D.s.x, D.s.y, D.s.z, D.id, D.rot); if (ch && !inBody(D.s.x, D.s.y, D.s.z)) { record(p, ch); gain(D.id, -1); sfx("pl_" + sndOf(D.id), p.pos); doAct(p, "place"); after(ch); G.meta.st.put = (G.meta.st.put || 0) + 1; } else if (ch) { W.apply(ch, true); } } }
  /* duh bloka */
  if (h && !S.wall && !p.drag) { let rot = turnRot(BLOCKS[id], W.orient(id, h, p.yaw), p.rot || 0); if (BLOCKS[id].bed) rot = fitBed(h.place, rot); const k = id + ":" + rot; if (p.gk !== k) { p.gk = k; M.ghost.clear(); M.ghost.add(blockMesh(id, rot, true)); } M.ghost.position.set(h.place.x, h.place.y, h.place.z); S.ghost = !(BLOCKS[id].solid && BLOCKS[id].shape !== "slab" && inBody(h.place.x, h.place.y, h.place.z)) && p.v.cam.position.distanceTo(a1.set(h.place.x + 0.5, h.place.y + 0.5, h.place.z + 0.5)) > 1.15; }
}
function bounds(h) { const s = SHAPE[h.id]; if (s === SH.cross) return [h.x + 0.12, h.y, h.z + 0.12, h.x + 0.88, h.y + 0.85, h.z + 0.88]; const L = SOLID[h.id] ? G.W.solids(h.x, h.y, h.z, []) : []; if (!L.length) return [h.x + 0.1, h.y, h.z + 0.1, h.x + 0.9, h.y + 0.95, h.z + 0.9]; const o = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const b of L) for (let i = 0; i < 3; i++) { o[i] = Math.min(o[i], b[i]); o[i + 3] = Math.max(o[i + 3], b[i + 3]); } return o; }

/* ===========================================================
   ČAROBNI NAČRTI
   =========================================================== */
export function startPlan(p, id) { stopPlan(p); p.plan = { id, rot: 0, up: 0, t: 0, set: false }; const q = PLAN[id]; p.plan.dist = Math.max(q.size[0], q.size[2]) * 0.62 + 7; /* pročelje proti igralcu */ p.plan.rot = ((Math.round(-p.yaw / (Math.PI / 2)) % 4) + 4) & 3; p.pitch = Math.max(-0.2, Math.min(0.1, p.pitch)); if (p.fly) p.pitch = -0.4; holo(p); sfx("magic", p.pos); }
function holo(p) { if (p.holo) { scene.remove(p.holo); p.holo.userData.free(); } p.holo = planMesh(p.plan.id, true, p.plan.rot); p.holo.visible = false; scene.add(p.holo); }
export function stopPlan(p) { if (p.holo) { scene.remove(p.holo); p.holo.userData.free(); p.holo = null; } p.plan = null; }
function planAim(p, dt) {
  const P = p.plan, W = G.W, q = PLAN[P.id]; P.t += dt; const cam = p.v.cam; cam.getWorldDirection(dir); if (hit(p, "next") || hit(p, "rot") || hit(p, "prev")) { P.rot = (P.rot + (hit(p, "prev") ? 3 : 1)) & 3; holo(p); sfx("turn"); } if (hit(p, "plan")) P.up = Math.min(12, P.up + 1); if (hit(p, "call")) P.up = Math.max(-6, P.up - 1);
  const h = W.ray(cam.position, dir, 60, { soft: false }), k = Math.hypot(dir.x, dir.z) || 1; let D = h && h.d > 2 ? Math.min(60, h.d * k) : P.dist * 1.7; D = Math.max(P.dist * 0.72, D); const x = p.pos.x + dir.x / k * D, z = p.pos.z + dir.z / k * D; let X = Math.floor(x), Z = Math.floor(z);
  /* obzidje se lepi na korak 13, da se kosi ujemajo */
  if (q.snap && G.lastWall) { const w = G.lastWall; if (w.rot % 2 === P.rot % 2) { const ax = P.rot & 1 ? "z" : "x", v = ax === "x" ? X : Z, o = ax === "x" ? Z : X, wo = ax === "x" ? w.z : w.x; if (Math.abs(o - wo) < 4) { if (ax === "x") { X = w.x + Math.round((v - w.x) / 13) * 13; Z = w.z; } else { Z = w.z + Math.round((v - w.z) / 13) * 13; X = w.x; } } } }
  if (P.x !== X || P.z !== Z || P.lu !== P.up || P.lr !== P.rot) { P.x = X; P.z = Z; P.lu = P.up; P.lr = P.rot; const s = P.rot & 1 ? [q.size[2], q.size[0]] : [q.size[0], q.size[2]], ys = []; for (const i of [-0.4, 0, 0.4]) for (const j of [-0.4, 0, 0.4]) ys.push(baseY(X + i * s[0], Z + j * s[1], p.pos.y)); ys.sort((a, b) => a - b); P.y = clamp(ys[4] + P.up, 3, HY - 4 - q.max[1]); if (P.id === "most") P.y = clamp(Math.max(ys[7], ys[0] + 1) + P.up, 3, HY - 14); }
  P.sy = damp(P.sy ?? P.y, P.y, 16, dt); P.sx = damp(P.sx ?? P.x, P.x, 20, dt); P.sz = damp(P.sz ?? P.z, P.z, 20, dt); p.holo.position.set(P.sx, P.sy + 0.01, P.sz);
  if (P.t > 0.25 && (hit(p, "put") || hit(p, "brk") || hit(p, "use") || isPad(p) && hit(p, "jump"))) { const n = G.jobs.filter((j) => j.kind === "plan").length; if (n >= 3) { huds[p.i].msg(tr("Pomočniki še gradijo", "The builders are still busy"), tr("Počakaj, da končajo.", "Wait until they finish."), 1.8); sfx("no"); return; } const o = { ...P }; stopPlan(p); addJob(p, o.id, o.x, o.y, o.z, o.rot); } else if (hit(p, "down") || hit(p, "inv")) { stopPlan(p); sfx("no"); }
}
/* tla brez dreves in rastlin */
function baseY(x, z, y0) { const W = G.W; for (let y = Math.min(HY - 2, Math.floor(y0) + 40); y > 1; y--) { const v = W.get(x, y, z), q = BLOCKS[v & 255]; if (!q) continue; if (q.k === "voda") return y + 1; if (q.shape === "cross" || q.shape === "leaves" || q.shape === "log" && q.cat === "les" || !q.solid) continue; return y + (q.shape === "layer" && v >> 8 ? 0 : 1); } return SEA; }
export function addJob(p, id, x, y, z, rot, silent) {
  const L = G.W.planJob(id, x, y, z, rot), q = PLAN[id]; const j = { kind: "plan", p, id, x, y, z, rot, L, i: 0, n: L.length, acc: 0, ch: [], t: 0, bots: [], fly: [], r: Math.max(q.size[0], q.size[2]) / 2 + 1.5 }; j.rate = Math.max(16, L.length / (q.blocks.length > 3000 ? 42 : 21)); for (let i = 0; i < (q.blocks.length > 900 ? 4 : 2); i++) { const b = getBot(i & 1); b.a = i / (q.blocks.length > 900 ? 4 : 2) * 6.28 + 0.6; b.act = ""; b.at = 0; b.th = 0; b.hop = 0; b.y = undefined; j.bots.push(b); } G.jobs.push(j); if (id === "obzidje") G.lastWall = { x, z, rot }; if (!silent) { sfx("build", p.pos); huds[p.i].msg(q.ic + " " + tr("Gradimo!", "Let's build!"), tr("Robotek in bober ti pomagata.", "The robot and the beaver are helping you."), 2.2); } G.dirty = true; return j;
}
const bots = []; function getBot(k) { let b = bots.find((q) => !q.busy && q.k === k); if (!b) { b = { k, m: helper(k ? "bober" : "robot", { color: pick(["#ff8a3d", "#3fa7e0", "#e8c22e"]) }), s: {} }; const t = item("kladivo"); if (t && b.m.userData.hold) b.m.userData.hold(t); scene.add(b.m); bots.push(b); } b.busy = true; b.m.visible = true; b.s = {}; return b; }
export function warmBots() { for (const k of [0, 1, 0, 1]) getBot(k); for (const b of bots) { b.busy = false; } return bots.map((b) => b.m); }
const freeBots = (j) => { for (const b of j.bots) { b.busy = false; b.m.visible = false; FX.puff(b.m.position, "#ffe8a0", 0.9, 0.6, 1, 0.6); } j.bots = []; for (const f of j.fly) scene.remove(f.m); j.fly = []; };
function cancelJob(j) { freeBots(j); G.jobs.splice(G.jobs.indexOf(j), 1); record(j.p, j.ch); undo(j.p, true); }
export function clearJobs() { for (const j of G.jobs) if (j.kind === "plan") freeBots(j); G.jobs.length = 0; for (const p of PL) { stopPlan(p); p.undo = []; p.redo = []; p.drag = null; p.pillar = null; p.gk = null; } G.lastWall = null; }
export const jobData = () => G.jobs.filter((j) => j.kind === "plan").map((j) => [j.id, j.x, j.y, j.z, j.rot, j.p.i]);
const TMP = new THREE.Vector3();
export function stepJobs(dt) {
  for (const j of [...G.jobs]) {
    const W = G.W, t0 = performance.now(); if (j.kind === "undo") { let n = 0; while (j.i < j.ch.length && (n++ < 40 || performance.now() - t0 < 2.6) && n < 500) { const c = j.ch[j.i++]; W.setV(c[0], c[1], c[2], j.back ? c[3] : c[4]); } if (j.i >= j.ch.length) { G.jobs.splice(G.jobs.indexOf(j), 1); after(j.ch); } continue; }
    j.t += dt; if (j.t > 0.8) j.acc += dt * j.rate * Math.min(1, (j.t - 0.8) / 1.5); let n = 0; while (j.acc >= 1 && j.i < j.n) { j.acc--; const b = j.L[j.i++], old = W.get(b.x, b.y, b.z); if (old === b.v) continue; if (performance.now() - t0 > 3) { j.acc = Math.min(j.acc, 30); } W.setV(b.x, b.y, b.z, b.v); j.ch.push([b.x, b.y, b.z, old, b.v]); if (n++ === 0 && b.v && (j.sn = (j.sn || 0) - 1) < 0) { j.sn = 3; sfx("pl_" + sndOf(b.v & 255), a1.set(b.x, b.y, b.z), 0.8); FX.puff(a1.set(b.x + 0.5, b.y + 0.5, b.z + 0.5), "#fff6d8", 0.6, 0.4, 0.4, 0.45); } }
    /* leteče kocke od pomočnika do stavbe */
    if (j.i < j.n - 4 && j.t > 0.5 && (j.ft = (j.ft || 0) - dt) < 0 && j.fly.length < 5) { j.ft = 0.16; const b = j.L[Math.min(j.n - 1, j.i + Math.floor(j.rate * 0.5))], bt = pick(j.bots); if (b && b.v && bt) { const m = blockMesh(b.v & 255, 0); m.scale.setScalar(0.5); m.traverse((o) => { o.castShadow = false; }); scene.add(m); j.fly.push({ m, t: 0, a: bt.m.position.clone().add(TMP.set(0, 1, 0)), b: V(b.x + 0.25, b.y + 0.25, b.z + 0.25) }); bt.act = "place"; bt.at = 0; } }
    for (const f of [...j.fly]) { f.t += dt / 0.5; if (f.t >= 1) { scene.remove(f.m); j.fly.splice(j.fly.indexOf(f), 1); continue; } f.m.position.lerpVectors(f.a, f.b, f.t); f.m.position.y += Math.sin(f.t * Math.PI) * (2 + f.a.distanceTo(f.b) * 0.15); f.m.rotation.set(f.t * 5, f.t * 7, 0); }
    for (const b of j.bots) botStep(b, j, dt);
    if (j.i >= j.n) { j.end = (j.end || 0) + dt; if (!j.fin) { j.fin = 1; record(j.p, j.ch); after(j.ch); sfx("win", null, 0.8); const q = PLAN[j.id]; for (let i = 0; i < 40; i++) FX.ember(a1.set(j.x + rnd(-1, 1) * j.r, j.y + rnd(1, q.max[1] + 2), j.z + rnd(-1, 1) * j.r), pick(["#ffd34e", "#7dffb0", "#7ad0ff", "#ff8ac0"]), 0.5, rnd(0.6, 1.4)); if (G.onPlan) G.onPlan(j); } if (j.end > 3.2) { freeBots(j); G.jobs.splice(G.jobs.indexOf(j), 1); } }
  }
}
function botStep(b, j, dt) {
  const W = G.W, s = b.s; b.at += dt / 0.4; if (b.at > 1) b.act = ""; b.th -= dt; if (!j.fin && b.th < 0) { b.th = rnd(1.2, 2.6); b.to = b.a + rnd(-1.4, 1.4); } if (b.to !== undefined && Math.abs(b.to - b.a) > 0.05) { const d = Math.sign(b.to - b.a) * Math.min(Math.abs(b.to - b.a), dt * 2.6 / j.r); b.a += d; s.v = Math.abs(d) * j.r / dt; b.face = b.a + Math.PI / 2 * Math.sign(d); } else { s.v = 0; b.face = undefined; }
  const x = j.x + 0.5 + Math.sin(b.a) * j.r, z = j.z + 0.5 + Math.cos(b.a) * j.r; const g = W.ground(x, z, (b.y ?? j.y) + 1.5, 1.5), gy = Math.max(g.y, g.water !== null ? g.water - 0.2 : 0); b.y = b.y === undefined || Math.abs(b.y - gy) > 6 ? gy : damp(b.y, gy, 10, dt); b.m.position.set(x, b.y, z); const f = b.face !== undefined ? Math.atan2(-Math.cos(b.a) * Math.sign(b.to - b.a), Math.sin(b.a) * Math.sign(b.to - b.a)) : Math.atan2(Math.sin(b.a), Math.cos(b.a)); let e = f - b.m.rotation.y; while (e > Math.PI) e -= 6.2832; while (e < -Math.PI) e += 6.2832; b.m.rotation.y += e * Math.min(1, dt * 9);
  s.act = j.fin ? "cheer" : s.v > 0.2 ? null : b.act || "build"; s.at = b.act ? b.at : undefined; lit(b, b.m, x, b.y + 0.6, z, dt); animate(b.m, s, dt);
}
