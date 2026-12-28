/* KOCKOGRAD — delavec: ustvarja kose sveta in njihove mreže */
import { Gen, lod, NC } from "./w-gen.js";
import { mesh } from "./w-mesh.js";
let g = null;
onmessage = (e) => {
  const m = e.data; if (m.t === "init") { g = new Gen(m.seed); postMessage({ t: "init" }); return; }
  if (m.t === "gen") { const { d, top } = g.chunk(m.cx, m.cz); let T = top; if (m.ed) for (let i = 0; i < m.ed.length; i += 2) { d[m.ed[i]] = m.ed[i + 1]; if (m.ed[i + 1] && (m.ed[i] >> 8) + 2 > T) T = (m.ed[i] >> 8) + 2; } const l = lod(d, Math.min(95, T)); postMessage({ t: "gen", id: m.id, cx: m.cx, cz: m.cz, w: m.w, d: m.far ? null : d, top: Math.min(96, T), l }, m.far ? [l.buffer] : [d.buffer, l.buffer]); return; }
  if (m.t === "mesh") { const r = mesh(m.src, m.top, m.cx * 16, m.cz * 16), tr = r.tr; delete r.tr; postMessage({ t: "mesh", id: m.id, cx: m.cx, cz: m.cz, w: m.w, v: m.v, r }, tr); }
};
