/* ===========================================================
   ZMAJEVA JAJCA — preverjanje sveta. Poplava od začetka po mreži:
   hoja (naklon do 1,5), skok do 1,4 m, padec do 4 m, plavanje.
   Vrne { ok, bad: [opisi], reach: število dosegljivih celic }.
   Uporablja iste funkcije kot junak (W.floor, W.hits, W.lim).
   =========================================================== */
export function check(R, o = {}) {
  const W = R.W, C = 0.5, r = 0.3, h = 1.5, JUMP = o.jump ?? 1.4, H2 = W.size / 2, N = Math.ceil(W.size / C), bad = [], seen = new Map(), swim = (x, z) => (W.H(x, z) < -0.9 ? -0.55 : null);
  /* na isti celici je lahko več nadstropij: ključ = celica, vrednost = višine */
  const has = (i, j, y) => (seen.get(j * N + i) || []).some((q) => Math.abs(q - y) < 0.35), add = (i, j, y) => { const k = j * N + i, l = seen.get(k); l ? l.push(y) : seen.set(k, [y]); };
  const X = (i) => (i + 0.5) * C - H2, I = (x) => Math.floor((x + H2) / C), Q = [], s = R.spawn; { const y = W.floor(s.x, 99, s.z, r); Q.push(I(s.x), I(s.z), y); add(I(s.x), I(s.z), y); }
  const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], D8 = [...D4, [1, 1], [1, -1], [-1, 1], [-1, -1]], inside = (x, z) => W.lim(x, z) && Math.abs(x) < H2 - 6 && Math.abs(z) < H2 - 6;
  for (let q = 0; q < Q.length; q += 3) {
    const i = Q[q], j = Q[q + 1], y = Q[q + 2], x = X(i), z = X(j), g0 = W.H(x, z);
    for (const [a, b] of D4) {
      const x1 = x + a * C, z1 = z + b * C; if (!inside(x1, z1)) continue; const sw = swim(x1, z1), g1 = W.H(x1, z1), onG = y < g0 + 0.5;
      /* hoja */
      const step = (up) => { const yy = y + up, fl = Math.max(W.floor(x1, yy, z1, r), sw ?? -1e9); if (fl < y - 4 || fl > yy + 0.56) return false; if (W.hits(x1, Math.max(fl, y + up * 0.999), z1, r, h) || W.hits(x1, fl, z1, r, h)) return false; if (up && W.hits(x, yy, z, r, h)) return false; if (!up && onG && fl <= g1 + 0.02 && g1 - g0 > C * 1.5) return false; if (up && fl - y > JUMP) return false; if (!has(i + a, j + b, fl)) { add(i + a, j + b, fl); Q.push(i + a, j + b, fl); } return true; };
      if (!step(0)) step(JUMP - 0.55);
    }
    /* skok čez vrzel: samo s površin nad tlemi (bale, gobe, kamni, mostovi) */
    if (y > g0 + 0.3) for (const [a, b] of D8) for (let k = 2; k <= 3; k++) { const x1 = x + a * C * k, z1 = z + b * C * k, yy = y + JUMP - 0.55; if (Math.hypot(a, b) * k * C > 1.6 || !inside(x1, z1)) continue; const fl = W.floor(x1, yy, z1, r); if (fl < y - 1 || fl <= W.H(x1, z1) + 0.3 || fl - y > JUMP - 0.15 || has(i + a * k, j + b * k, fl)) continue; let ok = !W.hits(x, yy, z, r, h) && !W.hits(x1, fl, z1, r, h); for (let q = 1; ok && q <= k; q++) if (W.hits(x + a * C * q, Math.max(yy, fl), z + b * C * q, r, h)) ok = false; if (ok) { add(i + a * k, j + b * k, fl); Q.push(i + a * k, j + b * k, fl); } }
  }
  /* točka je dosegljiva, če je v bližini celica na primerni višini */
  const reach = (x, y, z, d = 0.8, dy = 0.7) => { for (let j = I(z - d); j <= I(z + d); j++) for (let i = I(x - d); i <= I(x + d); i++) for (const q of seen.get(j * N + i) || []) if (Math.abs(q - y) < dy) return true; return false; };
  const free = (n, x, y, z, rr = 0.3, hh = 1.5) => { const b = W.hits(x, y, z, rr, hh); if (b) bad.push(`${n}: v oviri (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)})`); }, ground = (n, x, y, z) => { const f = W.floor(x, y + 0.2, z, 0.2); if (Math.abs(f - y) > 0.3) bad.push(`${n}: visi ${(y - f).toFixed(2)} m nad tlemi (${x.toFixed(1)}, ${z.toFixed(1)})`); }, lim = (n, x, z) => { if (!W.lim(x, z)) bad.push(`${n}: zunaj sveta (${x.toFixed(0)}, ${z.toFixed(0)})`); };
  const can = (n, x, y, z, d, dy) => { if (!reach(x, y, z, d, dy)) bad.push(`${n}: ni dosegljivo (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)})`); };
  for (const [n, p] of [["spawn", R.spawn], ["spawn2", R.spawn2]]) free(n, p.x, W.H(p.x, p.z), p.z);
  R.eggs.forEach((e, i) => { const n = `jajce ${i} ${e.reg}`; lim(n, e.x, e.z); ground(n, e.x, e.y, e.z); can(n, e.x, e.y, e.z, 1.1, 0.8); if (R.regionAt(e.x, e.z) !== e.reg) bad.push(`${n}: v območju ${R.regionAt(e.x, e.z)}`); if (R.water(e.x, e.z) > 0.3 && e.y < 0) bad.push(`${n}: pod vodo`); });
  R.chests.forEach((c) => { const n = "skrinja " + c.item; lim(n, c.x, c.z); can(n, c.x, c.y, c.z, 1.3, 0.8); const fx = c.x - Math.sin(c.yaw) * 1.1, fz = c.z - Math.cos(c.yaw) * 1.1; free(n + " spredaj", fx, W.floor(fx, c.y + 0.5, fz), fz, 0.28); });
  R.fires.forEach((f) => { const n = "ogenj " + f.id; lim(n, f.x, f.z); can(n, f.x, f.y, f.z, 1.5); free(n + " bujenje", f.wake.x, f.wake.y, f.wake.z); can(n + " bujenje", f.wake.x, f.wake.y, f.wake.z); ground(n + " bujenje", f.wake.x, f.wake.y, f.wake.z); let lo = 99, hi = -99; for (let a = 0; a < 8; a++) { const q = W.H(f.x + Math.cos(a * 0.785) * 3, f.z + Math.sin(a * 0.785) * 3); lo = Math.min(lo, q); hi = Math.max(hi, q); } if (hi - lo > 1.6) bad.push(`${n}: postrmo (${(hi - lo).toFixed(1)} m)`); });
  R.npcs.forEach((p, i) => { const n = `npc ${p.k} ${i}`; lim(n, p.x, p.z); free(n, p.x, p.y, p.z); ground(n, p.x, p.y, p.z); can(n, p.x, p.y, p.z, 1); });
  const SZ = { giant: [1.4, 6], werewolf: [0.5, 2.2], zombie: [0.4, 1.8], skeleton: [0.4, 1.8], troll: [0.9, 2.8], spider: [0.9, 1.4], centaur: [0.8, 2.6] };
  for (const k in R.homes) R.homes[k].forEach((q, i) => { const n = `dom ${k} ${i}`, [a, b] = SZ[k]; if (q.path) { q.path.forEach(([x, z], e) => { const [x1, z1] = q.path[(e + 1) % q.path.length], L = Math.hypot(x1 - x, z1 - z); lim(n, x, z); let hit = 0; for (let t = 0; t < L; t += 0.5) { const X = x + (x1 - x) * t / L, Z = z + (z1 - z) * t / L; if (W.hits(X, W.H(X, Z), Z, a, b)) hit++; if (R.water(X, Z) > 0.3) hit++; } if (hit) bad.push(`${n}: pot ${e} ima ${hit} ovir (${x}, ${z})`); }); return; } lim(n, q.x, q.z); free(n, q.x, q.y, q.z, a, b); can(n, q.x, q.y, q.z, 1.2); });
  can("gnezdo", R.nest.x, R.nest.y, R.nest.z, 1.5); R.nest.slots.forEach((p, i) => ground("gnezdo mesto " + i, p.x, p.y, p.z)); free("zmajev dom", R.dragonHome.x, R.dragonHome.y, R.dragonHome.z, 1.5, 4); R.dragonPath.forEach(([x, y, z], i) => { if (y < W.floor(x, 999, z) + 14) bad.push(`zmajeva pot ${i} prenizko`); }); R.webs.forEach((w, i) => { if (w.tilt === undefined || w.tilt < 1) { if (!reach(w.x, W.floor(w.x, w.y, w.z), w.z, 2.5, 1)) bad.push(`mreža ${i}: ni ob prehodu`); } });
  if (R.eggs.length !== 12) bad.push("jajc: " + R.eggs.length); if (R.chests.length !== 8) bad.push("skrinj: " + R.chests.length); if (R.fires.length < 8) bad.push("ognjev: " + R.fires.length);
  return { ok: !bad.length, bad, reach: Q.length / 3, seen, reachAt: reach };
}
