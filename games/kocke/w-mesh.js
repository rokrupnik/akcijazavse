/* ===========================================================
   KOCKOGRAD — svetloba in mreža enega kosa (brez three.js)
   mesh(src, tops) : src = 9 kosov (vrstni red z, x), vrne skupine ploskev { solid, cut, cave, glass, water }
   Oglišče: p Int16×4 (x, y, z v šestnajstinah, w), n Int8×4, t Uint8×4 (u, v, plast, zastavice), l Uint8×4 (nebo, R, G, B)
   zastavice: 4 biti izbočeni robovi (u-, u+, v-, v+) | 2 bita gibanje (1 listje, 2 rastlina, 3 lava) | 2 bita senca v kotu
   =========================================================== */
import { BLOCKS, OPQ, SHAPE, SH, EMIT, B, WET, boxesOf, slopeH, joins, DX, DZ } from "./w-blocks.js";

const S = 48, SS = S * S, HY = 96, VN = SS * (HY + 2);
const V = new Uint16Array(VN), O = new Uint8Array(VN), C = new Uint8Array(VN), SKY = new Uint8Array(VN), LR = new Uint8Array(VN), LG = new Uint8Array(VN), LB = new Uint8Array(VN), Q = new Int32Array(VN * 4), NB6 = [1, -1, S, -S, SS, -SS];
const MAXQ = 60000, mk = () => ({ n: 0, p: new Int16Array(4096), nn: new Int8Array(4096), t: new Uint8Array(4096), l: new Uint8Array(4096) });
const G = { solid: mk(), cut: mk(), cave: mk(), glass: mk(), water: mk() };
function grow(g) { for (const k of ["p", "nn", "t", "l"]) { const a = new g[k].constructor(g[k].length * 2); a.set(g[k]); g[k] = a; } }
const layerOp = (v) => OPQ[v & 255] && !(SHAPE[v & 255] === SH.layer && v >> 8);

/* +X -X +Y -Y +Z -Z : normala, os u, os v */
const F = [[1, 0, 0, 0, 0, -1, 0, 1, 0], [-1, 0, 0, 0, 0, 1, 0, 1, 0], [0, 1, 0, 1, 0, 0, 0, 0, -1], [0, -1, 0, 1, 0, 0, 0, 0, 1], [0, 0, 1, 1, 0, 0, 0, 1, 0], [0, 0, -1, -1, 0, 0, 0, 1, 0]].map((f) => ({ n: f.slice(0, 3), T: f.slice(3, 6), Bv: f.slice(6, 9), d: f[0] + f[1] * SS + f[2] * S, u: f[3] + f[4] * SS + f[5] * S, v: f[6] + f[7] * SS + f[8] * S }));
const cU = [0, 1, 1, 0], cV = [0, 0, 1, 1];

function flood(L, qn) { let a = 0; while (a < qn) { const i = Q[a++], v = L[i] - 1; if (v < 1) continue; const x = i % S, z = (i / S | 0) % S; if (x > 0 && !O[i - 1] && L[i - 1] < v) { L[i - 1] = v; Q[qn++] = i - 1; } if (x < S - 1 && !O[i + 1] && L[i + 1] < v) { L[i + 1] = v; Q[qn++] = i + 1; } if (z > 0 && !O[i - S] && L[i - S] < v) { L[i - S] = v; Q[qn++] = i - S; } if (z < S - 1 && !O[i + S] && L[i + S] < v) { L[i + S] = v; Q[qn++] = i + S; } if (i >= SS && !O[i - SS] && L[i - SS] < v) { L[i - SS] = v; Q[qn++] = i - SS; } if (i + SS < vol && !O[i + SS] && L[i + SS] < v) { L[i + SS] = v; Q[qn++] = i + SS; } if (qn > Q.length - 8) break; } }
let vol = 0, H = 0, hasL = false;
function load(src, top) {
  H = Math.min(HY, top + 2); vol = H * SS; V.fill(0, 0, vol + SS);
  for (let cz = 0; cz < 3; cz++) for (let cx = 0; cx < 3; cx++) { const s = src[cz * 3 + cx]; if (!s) continue; const n = Math.min(H, s.length >> 8); for (let y = 0; y < n; y++) for (let z = 0; z < 16; z++) { const a = y << 8 | z << 4, b = y * SS + (cz * 16 + z) * S + cx * 16; for (let x = 0; x < 16; x++) V[b + x] = s[a + x]; } }
  const em = []; const LV = SH.leaves; for (let i = 0; i < vol; i++) { const v = V[i], id = v & 255; if (!id) { O[i] = C[i] = 0; continue; } const o = OPQ[id] && !(v >> 8 && SHAPE[id] === 4) ? 1 : 0; O[i] = o; C[i] = o || SHAPE[id] === LV ? 1 : 0; if (EMIT[id]) em.push(i); } O.fill(0, vol, vol + SS); C.fill(0, vol, vol + SS); V.fill(0, vol, vol + SS);
  /* nebo: navpično, nato vodoravno razlitje */
  SKY.fill(0, 0, vol); SKY.fill(15, vol, vol + SS); let qn = 0; for (let c = 0; c < SS; c++) { let l = 15; for (let i = vol - SS + c; i >= 0; i -= SS) { if (O[i]) break; const id = V[i] & 255; if (id) { if (SHAPE[id] === LV) l -= 3; else if (id === B.voda || WET[id] && i < 24 * SS) l -= 1; } if (l <= 0) break; SKY[i] = l; } }
  for (let i = 0; i < vol; i++) { const l = SKY[i]; if (l < 2) continue; const x = i % S, z = (i / S | 0) % S; if (x > 0 && !O[i - 1] && SKY[i - 1] < l - 1 || x < S - 1 && !O[i + 1] && SKY[i + 1] < l - 1 || z > 0 && !O[i - S] && SKY[i - S] < l - 1 || z < S - 1 && !O[i + S] && SKY[i + S] < l - 1 || i >= SS && !O[i - SS] && SKY[i - SS] < l - 1) Q[qn++] = i; } flood(SKY, qn);
  hasL = em.length > 0; if (hasL) for (const [L, c] of [[LR, 0], [LG, 1], [LB, 2]]) { L.fill(0, 0, vol + SS); qn = 0; for (let k = 15; k > 0; k--) for (const i of em) { if (BLOCKS[V[i] & 255].light[c] === k) { L[i] = k; Q[qn++] = i; } } flood(L, qn); }
}
/* ena ploskev: oglišča [x,y,z,u,v] ×4, svetloba po ogliščih */
const X = new Float64Array(20), sk = [0, 0, 0, 0], ao = [3, 3, 3, 3], lr = [0, 0, 0, 0], lg = [0, 0, 0, 0], lb = [0, 0, 0, 0];
function quad(g, nx, ny, nz, tile, fl, w = 0) {
  if (g.n >= MAXQ) return; if ((g.n + 1) * 16 > g.p.length) grow(g); let o = g.n * 16; g.n++; const st = ao[0] + ao[2] + (sk[0] + sk[2]) * 0.1 < ao[1] + ao[3] + (sk[1] + sk[3]) * 0.1 ? 1 : 0;
  for (let q = 0; q < 4; q++, o += 4) { const k = (q + st) & 3, a = k * 5; g.p[o] = Math.round(X[a]); g.p[o + 1] = Math.round(X[a + 1]); g.p[o + 2] = Math.round(X[a + 2]); g.p[o + 3] = w; g.nn[o] = nx; g.nn[o + 1] = ny; g.nn[o + 2] = nz; g.nn[o + 3] = 0; g.t[o] = Math.max(0, Math.min(255, X[a + 3] * 8)); g.t[o + 1] = Math.max(0, Math.min(255, X[a + 4] * 8)); g.t[o + 2] = tile; g.t[o + 3] = fl | ao[k] << 6; g.l[o] = sk[k] * 17; g.l[o + 1] = lr[k] * 17; g.l[o + 2] = lg[k] * 17; g.l[o + 3] = lb[k] * 17; }
}
const setX = (k, x, y, z, u, v) => { const a = k * 5; X[a] = x; X[a + 1] = y; X[a + 2] = z; X[a + 3] = u; X[a + 4] = v; };
/* gladka svetloba in senčenje kotov za ploskev f pred celico i */
function smoothL(i, f) { const { u, v } = F[f]; for (let k = 0; k < 4; k++) { const du = cU[k] ? u : -u, dv = cV[k] ? v : -v, a = i + du, b = i + dv, c = a + dv, oa = C[a], ob = C[b], oc = C[c]; ao[k] = oa && ob ? 0 : 3 - oa - ob - oc; let n = 0, s = 0, r = 0, g = 0, l = 0; const ad = (j) => { n++; s += SKY[j]; if (hasL) { r += LR[j]; g += LG[j]; l += LB[j]; } }; ad(i); if (!O[a]) ad(a); if (!O[b]) ad(b); if (!O[c] && !(O[a] && O[b])) ad(c); sk[k] = s / n; lr[k] = r / n; lg[k] = g / n; lb[k] = l / n; } }
function flatL(i, up = 0) { let s = SKY[i], r = 0, g = 0, b = 0; if (hasL) { r = LR[i]; g = LG[i]; b = LB[i]; } if (up) for (const d of NB6) { const j = i + d; if (j < 0 || j >= vol + SS) continue; if (SKY[j] > s) s = SKY[j]; if (hasL) { if (LR[j] > r) r = LR[j]; if (LG[j] > g) g = LG[j]; if (LB[j] > b) b = LB[j]; } } for (let k = 0; k < 4; k++) { sk[k] = s; lr[k] = r; lg[k] = g; lb[k] = b; ao[k] = 3; } }
const rnd = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1442695); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const nbMask = (i, id) => { let m = 0; for (let d = 0; d < 4; d++) if (joins(V[i + DX[d] + DZ[d] * S], id)) m |= 1 << d; return m; };

function cubeFace(i, x, y, z, f, tile, rot, g, wv = 0, h = 16) {
  const j = i + F[f].d, { n, T, Bv, u, v } = F[f]; smoothL(j, f); let e = 0; if (!wv) { if (!O[i - u]) e |= 1; if (!O[i + u]) e |= 2; if (!O[i - v]) e |= 4; if (!O[i + v]) e |= 8; if (rot) e = (e & 3) << 2 | e >> 2; }
  const cx = x * 16 + 8, cy = y * 16 + 8, cz = z * 16 + 8; for (let k = 0; k < 4; k++) { const a = cU[k] * 16 - 8, b = cV[k] * 16 - 8, uu = cU[k] * 16, vv = cV[k] * 16; let Y = cy + n[1] * 8 + T[1] * a + Bv[1] * b; if (h < 16 && Y > y * 16 + 8) Y = y * 16 + h; setX(k, cx + n[0] * 8 + T[0] * a + Bv[0] * b, Y, cz + n[2] * 8 + T[2] * a + Bv[2] * b, rot ? vv : uu, rot ? uu : vv); }
  if (g === G.solid && sk[0] + sk[1] + sk[2] + sk[3] === 0 && !wv) g = G.cave; quad(g, n[0] * 127, n[1] * 127, n[2] * 127, tile, e | wv << 4);
}
function box(i, x, y, z, b, g) {
  const [x0, y0, z0, x1, y1, z1, tt, ts] = b, lo = [x0, y0, z0], hi = [x1, y1, z1], cut = g === G.cut; for (let f = 0; f < 6; f++) { const { n, T, Bv, d } = F[f], ax = f >> 1 === 0 ? 0 : f >> 1 === 1 ? 1 : 2, pos = f % 2 === 0, edge = pos ? hi[ax] >= 16 : lo[ax] <= 0; if (edge && O[i + d]) continue; if (cut && f === 3) continue; const ua = T[0] ? 0 : T[1] ? 1 : 2, va = Bv[0] ? 0 : Bv[1] ? 1 : 2, full = lo[ua] <= 0 && hi[ua] >= 16 && lo[va] <= 0 && hi[va] >= 16;
    if (full) smoothL(edge ? i + d : i, f); else flatL(i); if (!full && ax === 1 && !pos) for (let k = 0; k < 4; k++) ao[k] = 1;
    for (let k = 0; k < 4; k++) { const P = [0, 0, 0]; P[ax] = pos ? hi[ax] : lo[ax]; P[ua] = (T[ua] > 0) === !!cU[k] ? hi[ua] : lo[ua]; P[va] = (Bv[va] > 0) === !!cV[k] ? hi[va] : lo[va]; const u = T[ua] > 0 ? P[ua] : 16 - P[ua], v = Bv[va] > 0 ? P[va] : 16 - P[va]; setX(k, x * 16 + P[0], y * 16 + P[1], z * 16 + P[2], v > 16 || u > 16 ? u & 15 : u, v > 16 ? v - 3 : v); }
    const lowSky = sk[0] + sk[1] + sk[2] + sk[3] === 0; quad(g === G.solid && lowSky ? G.cave : g, n[0] * 127, n[1] * 127, n[2] * 127, ax === 1 ? tt : ts, 0); }
}
function slope(i, x, y, z, v) {
  const st = v >> 8, r = st & 3, q = BLOCKS[v & 255], h = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, w]) => slopeH(v, u, w)), P = [[0, 0], [1, 0], [1, 1], [0, 1]], X0 = x * 16, Y0 = y * 16, Z0 = z * 16; flatL(i, 1); const g = sk[0] === 0 ? G.cave : G.solid;
  const uv = (d, u, w) => (d === 0 ? [u, 1 - w] : d === 1 ? [w, u] : d === 2 ? [1 - u, w] : [1 - w, 1 - u]), set = (k, c, d) => { const t = uv(d, ...P[c]); setX(k, X0 + P[c][0] * 16, Y0 + h[c] * 16, Z0 + P[c][1] * 16, t[0] * 16, t[1] * 16); }, nrm = (d, k) => { const s = 1 / Math.hypot(1, k); return [-DX[d] * k * s * 127, s * 127, -DZ[d] * k * s * 127]; };
  if (q.shape === "slope" && st & 24) { /* vogal: dva trikotnika */
    const d2 = (r + 1) & 3, c1 = P.findIndex(([u, w]) => (st & 8 ? Math.min : Math.max)(...[r, d2].map((d) => uv(d, u, w)[1])) === (st & 8 ? 1 : 0)), c3 = (c1 + 2) & 3; for (const c of [(c1 + 1) & 3, (c1 + 3) & 3]) { const a = uv(r, ...P[c])[1], d = (st & 8 ? a === 0 : a === 1) ? r : d2, n = nrm(d, 1), l = c === ((c1 + 1) & 3) ? [c1, c3, c, c] : [c1, c, c3, c3]; l.forEach((q, k) => set(k, q, d)); quad(g, n[0], n[1], n[2], q.tile[0], 0); }
  } else { const k = q.shape === "ramp" ? 0.5 : 1, n = nrm(r, k);[0, 3, 2, 1].forEach((c, k) => set(k, c, r)); quad(g, n[0], n[1], n[2], q.tile[0], 0); }
  /* stranice */
  for (const [f, a, b] of [[0, 2, 1], [1, 0, 3], [4, 3, 2], [5, 1, 0]]) { if (O[i + F[f].d] || h[a] === 0 && h[b] === 0) continue; const n = F[f].n; setX(0, X0 + P[a][0] * 16, Y0, Z0 + P[a][1] * 16, 0, 0); setX(1, X0 + P[b][0] * 16, Y0, Z0 + P[b][1] * 16, 16, 0); setX(2, X0 + P[b][0] * 16, Y0 + h[b] * 16, Z0 + P[b][1] * 16, 16, h[b] * 16); setX(3, X0 + P[a][0] * 16, Y0 + h[a] * 16, Z0 + P[a][1] * 16, 0, h[a] * 16); quad(g, n[0] * 127, n[1] * 127, n[2] * 127, q.tile[1], 0); }
  if (!O[i - SS]) cubeFace(i, x, y, z, 3, q.tile[2], 0, G.solid);
}
function cross(i, x, y, z, tile, tall, sz, wv, ny, cx, cy, cz) { flatL(i, 1); const h = 16 * tall; for (let k = 0; k < 2; k++) { const dx = (k ? 1 : 1) * sz * 0.5, dz = (k ? -1 : 1) * sz * 0.5; setX(0, cx - dx, cy, cz - dz, 0, 0); setX(1, cx + dx, cy, cz + dz, 16, 0); setX(2, cx + dx, cy + h, cz + dz, 16, 16); setX(3, cx - dx, cy + h, cz - dz, 0, 16); quad(G.cut, 0, 127, 0, tile, wv << 4); } }
const isW = (j) => { const id = V[j] & 255; return id === B.voda || WET[id] === 1 && j < 24 * SS; };
function water(i, x, y, z, v) {
  const up = isW(i + SS), h = up || v >> 8 ? 16 : 14, dep = (j) => { let n = 0; while (j >= 0 && isW(j) && n < 12) { n++; j -= SS; } return n; };
  if (!up && !(O[i + SS] && h === 16)) { for (let k = 0; k < 4; k++) { const du = cU[k], dv = cV[k]; let m = 0, c = 0, foam = 0; for (const a of [du - 1, du]) for (const b of [-dv, 1 - dv]) { const j = i + a + b * S, w = V[j] & 255; if (isW(j) || w === B.lokvanj) { m += dep(j); c++; } else { c++; if (O[j]) foam = 15; } } setX(k, (x + du) * 16, y * 16 + h, (z + 1 - dv) * 16, du * 16, dv * 16); sk[k] = SKY[i + SS] || SKY[i]; lr[k] = Math.min(15, m / c * 1.25); lg[k] = foam; lb[k] = v >> 8 ? 15 : 0; ao[k] = 3; } quad(G.water, 0, 127, 0, 0, 0); }
  for (const f of [0, 1, 4, 5]) { const j = i + F[f].d; if (O[j] || isW(j)) continue; const { n, T } = F[f]; for (let k = 0; k < 4; k++) { const a = cU[k] * 16 - 8; setX(k, x * 16 + 8 + n[0] * 8 + T[0] * a, y * 16 + (cV[k] ? h : 0), z * 16 + 8 + n[2] * 8 + T[2] * a, cU[k] * 16, cV[k] * 16); sk[k] = SKY[j]; lr[k] = 6; lg[k] = 0; lb[k] = 15; ao[k] = 3; } quad(G.water, n[0] * 127, 0, n[2] * 127, 0, 0); }
}
export function mesh(src, top, X0 = 0, Z0 = 0) {
  load(src, top); for (const k in G) G[k].n = 0; let y0 = 96, y1 = 0; const LV = SH.leaves;
  for (let y = 0; y < H; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    const i = y * SS + (z + 16) * S + x + 16, v = V[i]; if (!v) continue; const id = v & 255, sh = SHAPE[id], q = BLOCKS[id];
    if (sh === 1 || sh === 2 || sh === 4 && !(v >> 8)) { if (q.glass) { for (let f = 0; f < 6; f++) { const j = i + F[f].d; if (y === 0 && f === 3 || O[j] || (V[j] & 255) === id) continue; cubeFace(i, x, y, z, f, q.tile[1], 0, G.glass, 0); } } else { const ax = sh === 2 ? v >> 8 : 0; if (q.boxes) { for (let f = 0; f < 6; f++) if (!(y === 0 && f === 3) && !O[i + F[f].d]) cubeFace(i, x, y, z, f, q.boxes[0][f >> 1 === 1 ? 6 : 7], 0, G.solid); } else for (let f = 0; f < 6; f++) { if (y === 0 && f === 3 || O[i + F[f].d]) continue; const a = f >> 1; let t = a === 1 ? (f === 2 ? 0 : 2) : 1, r = 0; if (ax === 1) { t = a === 0 ? 0 : 1; r = a ? 1 : 0; } else if (ax === 2) { t = a === 2 ? 0 : 1; r = a === 0 ? 1 : 0; } cubeFace(i, x, y, z, f, q.tile[t], r, G.solid); } } }
    else if (sh === LV) { let ex = 0; for (let f = 0; f < 6; f++) { const j = i + F[f].d; if (O[j] || SHAPE[V[j] & 255] === LV) continue; ex++; cubeFace(i, x, y, z, f, q.tile[0], 0, G.solid, 0); } if (ex) { const a = rnd(X0 + x, y, Z0 + z), b = rnd(Z0 + z, y + 7, X0 + x); flatL(i, 1); const cx = x * 16 + 8 + (a - 0.5) * 5, cz = z * 16 + 8 + (b - 0.5) * 5; cross(i, x, y, z, q.tile[2], 1.5 + a * 0.25, 20 + b * 4, 1, 0, cx, y * 16 - 4 + (b - 0.5) * 3, cz); } }
    else if (sh === SH.cross) { if (WET[id] && y < 24) water(i, x, y, z, 0); const a = rnd(X0 + x, y, Z0 + z), b = rnd(Z0 + z, y + 7, X0 + x), cr = q.light && q.snd === "glass"; const lay = V[i - SS], ly = SHAPE[lay & 255] === 4 && lay >> 8 ? (lay >> 8 & 3) * 4 - 16 : 0; cross(i, x, y, z, q.tile[1], (q.tall || 1) * (cr ? 1 : 0.8 + a * 0.35), 15.5, cr ? 0 : 2, 0, x * 16 + 8 + (cr ? 0 : (a - 0.5) * 5), y * 16 + ly, z * 16 + 8 + (cr ? 0 : (b - 0.5) * 5)); }
    else if (id === B.voda) water(i, x, y, z, v); else if (id === B.lava) { const top = (V[i + SS] & 255) !== B.lava; for (let f = 0; f < 6; f++) { const j = i + F[f].d; if (y === 0 && f === 3 || O[j] || (V[j] & 255) === B.lava) continue; cubeFace(i, x, y, z, f, q.tile[0], 0, G.solid, 3, top ? 14 : 16); } }
    else if (sh === SH.slope || sh === SH.ramp) slope(i, x, y, z, v);
    else { const nb = sh === SH.fence ? nbMask(i, id) : 0, g = q.glass ? G.glass : sh === SH.ladder || q.cut ? G.cut : G.solid; for (const b of boxesOf(v, nb)) box(i, x, y, z, b, g); if (q.plantT) cross(i, x, y, z, q.plantT, 0.85, 11, 2, 0, x * 16 + 8, y * 16 + 7, z * 16 + 8);
      if (sh === SH.flag) { const r = v >> 8 & 3, dx = DX[(r + 1) & 3], dz = DZ[(r + 1) & 3]; flatL(i, 1); for (let k = 0; k < 4; k++) setX(k, x * 16 + 8 + dx * (1 + cU[k] * 22), y * 16 + 2 + cV[k] * 14, z * 16 + 8 + dz * (1 + cU[k] * 22), cU[k] * 16, cV[k] * 16); quad(G.cut, -dz * 127, 30, dx * 127, q.tile[1], 15 | 1 << 4); } }
    if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  const out = {}, tr = []; for (const k in G) { const g = G[k]; if (!g.n) continue; const m = g.n * 16, o = out[k] = { n: g.n, p: g.p.slice(0, m), nn: g.nn.slice(0, m), t: g.t.slice(0, m), l: g.l.slice(0, m) }; tr.push(o.p.buffer, o.nn.buffer, o.t.buffer, o.l.buffer); } let sy0 = 9999, sy1 = 0; for (const k of ["solid", "cut", "water", "glass"]) { const g = out[k]; if (g) for (let j = 1; j < g.p.length; j += 4) { if (g.p[j] < sy0) sy0 = g.p[j]; if (g.p[j] > sy1) sy1 = g.p[j]; } }
  return { g: out, y0, y1, sy0: sy0 / 16, sy1: sy1 / 16, tr };
}
