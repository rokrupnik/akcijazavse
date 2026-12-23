/* ===========================================================
   LAČNI LEVČEK — prikaz med igro in meniji (HTML čez platno)
   =========================================================== */
import { THREE, TAU, clamp, tr, save, inp, minp, hit, sfx, audio, layout, paneRect, pads } from "../sokol/core.js";
import { HEROES } from "./animals.js";

const stage = document.getElementById("stage"), menu = document.getElementById("ui-overlay");
const css = document.createElement("style");
css.textContent = `
#wrap{max-width:1240px} #stage{max-width:1200px;background:#1a120a;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#fff;user-select:none;-webkit-user-select:none;text-align:left}
#stage canvas#game{aspect-ratio:16/9;height:auto;width:100%} #stage:fullscreen canvas#game,body.azv-pseudofs #stage canvas#game{width:100%;height:100%;aspect-ratio:auto} #stage:-webkit-full-screen canvas#game{width:100%;height:100%;aspect-ratio:auto}
#stage .game-controls,#stage .joystick{display:none!important}
.pane{position:absolute;overflow:hidden;pointer-events:none} .hud{position:absolute;inset:0;z-index:3;font-size:var(--u,14px);display:none;text-shadow:0 1px 3px rgba(0,0,0,.85)} #stage.play .hud{display:block} .hud *,.rdw *{box-sizing:border-box}
.bar{height:.62em;background:rgba(20,10,0,.55);border-radius:.4em;overflow:hidden} .bar i{display:block;height:100%;border-radius:.4em;background:#ffc62e}
.st{position:absolute;left:1.4em;bottom:1.3em;width:17em;display:grid;grid-template-columns:auto 1fr;gap:.35em .55em;align-items:center} .st b{font-size:1.25em;line-height:1} .st .hp i{background:linear-gradient(90deg,#e8452c,#ff8a6a)} .st .fo{height:.95em} .st .fo i{background:linear-gradient(90deg,#f39a1c,#ffd75a)} .st .sa i{background:linear-gradient(90deg,#46b8e8,#a5ecff)} .st .bar{transition:box-shadow .2s} .st .bad{box-shadow:0 0 0 .16em #ff4a36;animation:lb .5s infinite alternate} @keyframes lb{to{box-shadow:0 0 0 .3em #ff4a3688}}
.nm{display:none;grid-column:1/3;font-weight:800;font-size:1.05em;color:var(--pc)} .split .nm{display:block} .split .st{width:12.5em}
.ob{position:absolute;left:1.4em;top:1.1em;max-width:21em;border-left:.24em solid #ffc62e;padding-left:.7em} .ob small{display:block;color:#ffd97a;font-weight:700;letter-spacing:.06em;font-size:.8em} .ob div{font-weight:700;font-size:1.15em;line-height:1.28} .split .ob{max-width:16em} .split .ob div{font-size:1em}
#stage .rad{position:absolute!important;inset:1.1em 1.2em auto auto!important;width:9em!important;height:9em!important;max-width:none!important;border-radius:50%;background:rgba(40,24,6,.5);border:2px solid rgba(255,230,180,.5)} body.azv-fs #stage .edge .rad{right:70px!important} .split .rad{border-color:var(--pc)!important}
.mk{position:absolute;left:0;top:0;font-weight:750;font-size:.9em;text-align:center;white-space:nowrap;will-change:transform} .mk span{display:block;transform:translate(-50%,-50%)} .mk .i{font-size:1.6em;line-height:1.05} .mk.o{color:#ffd23a} .mk.t .i{font-size:1.2em;color:#ff5140} .mk.p{color:var(--mc)} .mk.p .i{font-size:1.05em;background:rgba(30,18,6,.6);border-radius:.4em;padding:.12em .45em} .mk.h .i{background:#d9301c;border-radius:.4em;padding:.15em .4em;animation:pu .7s infinite alternate} @keyframes pu{to{background:#ff7a3a}} .mk.a .i{font-size:1.5em;font-weight:900;color:#ffe23a;-webkit-text-stroke:.03em #402800} .mk.a.r .i{color:#ff4a36}
.msg{position:absolute;left:0;right:0;top:21%;text-align:center;font-weight:850;font-size:1.9em;opacity:0;transition:opacity .25s} .msg small{display:block;font-size:.58em;font-weight:650;color:#ffe08a} .split .msg{font-size:1.4em;top:26%}
.rdw{position:absolute;inset:0;pointer-events:none;z-index:4;font-size:var(--u,14px);display:none;text-shadow:0 1px 3px rgba(0,0,0,.85)} #stage.play .rdw{display:block} .rd{position:absolute;left:50%;bottom:4.4em;transform:translateX(-50%);max-width:38em;width:max-content;background:rgba(36,20,6,.78);border:.12em solid rgba(255,210,120,.35);border-radius:.8em;padding:.55em 1em;font-size:1.1em;line-height:1.35;opacity:0;transition:opacity .25s} .rd b{color:#ffcf6a} #stage.two .rd{bottom:6.6em;font-size:.95em;max-width:34em}
.us{position:absolute;left:50%;top:64%;transform:translateX(-50%);font-weight:750;font-size:1.15em;background:rgba(36,20,6,.74);border-radius:.6em;padding:.4em .8em;display:none;white-space:nowrap} .hud kbd,.menu kbd{font:inherit;font-weight:800;background:#fff;color:#111;border-radius:.35em;padding:.05em .45em;text-shadow:none} .us .bar{height:.4em;margin-top:.25em}
.hurt{position:absolute;inset:0;background:radial-gradient(ellipse,transparent 48%,rgba(210,60,10,.7));opacity:0} .eyes{position:absolute;inset:0;display:none;background:radial-gradient(ellipse,rgba(60,190,170,.10) 40%,rgba(0,22,30,.6));}
.ey{position:absolute;left:50%;top:1.1em;transform:translateX(-50%);text-align:center;font-weight:800;font-size:1.1em;display:none} .ey .bar{width:9em;margin:.2em auto 0} .split .ey{top:auto;bottom:4.6em;left:auto;right:1.2em;transform:none}
.bs{position:absolute;left:50%;top:1.1em;transform:translateX(-50%);width:36%;text-align:center;font-weight:800;display:none} .bs .bar{height:.75em} .bs .bar i{background:linear-gradient(90deg,#b0401a,#ffb03a)} .split .bs{top:7.4em;width:60%} .split.tb .bs{top:1em;width:44%}
.cn{position:absolute;right:1.4em;bottom:1.2em;text-align:right;font-weight:800;font-size:1.7em;line-height:1.25} .cn small{display:block;font-size:.55em;opacity:.95} .split .cn{font-size:1.35em}
.dn{position:absolute;left:0;right:0;top:40%;text-align:center;display:none;font-weight:800;font-size:1.5em} .dn small{display:block;font-size:.62em;color:#ffe08a} .dn .bar{width:11em;margin:.5em auto 0}
.clk{position:absolute;left:50%;top:72%;transform:translateX(-50%);background:var(--pc);color:#111;text-shadow:none;font-weight:800;padding:.35em .8em;border-radius:.4em;display:none;white-space:nowrap}
.fd{position:absolute;inset:0;background:#120a04;opacity:0;transition:opacity .35s;z-index:4} #divl{position:absolute;background:#120a04;z-index:5;display:none;pointer-events:none} #stage.play.two #divl{display:block}
#ui-overlay{position:absolute;inset:0;z-index:7;display:none;font-size:var(--u,14px)} #ui-overlay.show{display:block}
.menu{position:absolute;inset:0;overflow:auto;padding:1.4em 1.8em;background:linear-gradient(90deg,rgba(38,20,6,.86),rgba(38,20,6,.5) 60%,rgba(38,20,6,.12));display:flex;flex-direction:column;gap:.75em;box-sizing:border-box} .menu.mid{align-items:center;justify-content:safe center;text-align:center;background:rgba(38,20,6,.68)}
.menu h2{margin:0;font-size:2.9em;line-height:1;font-weight:900;color:#ffd257;text-shadow:0 .07em 0 #8a3d0c,0 .2em .5em rgba(0,0,0,.5)} .menu h3{margin:0;font-size:1.25em;color:#ffd97a} .menu p{margin:0;line-height:1.5;max-width:46em;font-size:1.08em;text-shadow:0 1px 3px rgba(0,0,0,.7)}
.menu button{font:inherit;font-weight:750;font-size:1.05em;color:#fff;background:rgba(255,240,210,.13);border:2px solid rgba(255,235,200,.28);border-radius:.7em;padding:.5em 1em;cursor:pointer;text-align:left} .menu button:hover{background:rgba(255,240,210,.24)} .menu button.f,.menu button:focus-visible{border-color:#ffc62e;outline:0;box-shadow:0 0 0 .18em rgba(255,198,46,.4)} .menu button.pri{background:#ffc62e;color:#2a1604;border-color:#ffc62e} .menu button.pri.f{box-shadow:0 0 0 .22em #fff} .menu button[disabled]{opacity:.45;cursor:not-allowed} .menu button.sel{background:rgba(255,198,46,.24);border-color:#ffc62e}
.row{display:flex;gap:.6em;flex-wrap:wrap} .mis{display:grid;grid-template-columns:repeat(4,1fr);gap:.65em;max-width:74em} .mis button{display:flex;flex-direction:column;gap:.2em;min-height:7em;background:rgba(48,26,8,.74)} .mis b{font-size:1.08em} .mis span{font-size:.84em;font-weight:500;opacity:.92;line-height:1.35} .mis em{font-style:normal;color:#ffc62e;letter-spacing:.1em;margin-top:auto} .mis button.pri em{color:#8a3d0c}
.ctl{display:grid;grid-template-columns:auto 1fr 1fr;gap:.25em 1.4em;font-size:1em;max-width:56em;text-align:left} .ctl b{color:#ffd97a}
.menu.lob{background:linear-gradient(0deg,rgba(38,20,6,.86),rgba(38,20,6,.05) 45%,rgba(38,20,6,.6));align-items:center;justify-content:space-between;text-align:center;padding:1em 1.6em} .menu.lob h2{font-size:2.5em} .seats{display:grid;grid-template-columns:1fr 1fr;gap:1.4em;width:min(62em,100%);margin-top:auto} .seat{border:.2em dashed rgba(255,235,200,.5);border-radius:.8em;padding:.6em .9em;background:rgba(38,20,6,.7);min-height:7em;display:flex;flex-direction:column;justify-content:center;gap:.25em;line-height:1.35} .seat.on{border:.2em solid var(--pc)} .seat b.t{font-size:1.2em;color:var(--pc)} .seat .ok{color:#a5f08a;font-weight:800} .seat .sk{display:flex;align-items:center;justify-content:center;gap:.5em;font-size:1.4em;font-weight:800;color:var(--pc)} .seat .sk i{font-style:normal;cursor:pointer;padding:.05em .5em;border-radius:.35em;background:rgba(255,255,255,.18);color:#fff}
.skins{display:grid;grid-template-columns:repeat(4,1fr);gap:1em;width:min(66em,100%);margin-top:auto} .menu .skins button{text-align:center;color:var(--pc);font-size:1.25em;font-weight:800;padding:.6em .4em;border-color:var(--pc);background:rgba(38,20,6,.72)} .menu .skins button.f{background:var(--pc);color:#1c1004}
.who{display:flex;gap:.6em;align-items:center;flex-wrap:wrap} .chip{display:inline-block;border-radius:1em;padding:.15em .75em;font-weight:800;background:var(--pc);color:#1c1004;text-shadow:none} .tm{display:grid;grid-template-columns:auto auto auto;gap:.15em 1.6em;justify-content:center;font-size:1.05em} .tm b{color:var(--pc)}
@media (max-width:700px){.mis{grid-template-columns:repeat(2,1fr)} .menu{padding:1em}}
`;
document.head.appendChild(css);
const div = document.createElement("div"); div.id = "divl"; stage.insertBefore(div, menu);
const rdw = document.createElement("div"); rdw.className = "rdw"; rdw.innerHTML = '<div class="rd"></div>'; stage.insertBefore(rdw, menu); const rd = rdw.firstChild; let rdQ = [], rdT = 0;
export const key = (a, I) => { const k = { use: ["X", "E"], pounce: ["RT", tr("levi klik", "left click")], sneak: ["B", "C"], roar: ["Y", "R"], swipe: ["RB", "F"], eyes: [tr("križec ↓", "D-pad ↓"), "N"], run: ["LB", "Shift"], jump: ["A", tr("preslednica", "space")] }[a]; return `<kbd>${k[(I || inp).dev === "kb" ? 1 : 0]}</kbd>`; };

const HTML = `<div class="eyes"></div><div class="hurt"></div><div data-k="mk"></div><div class="ob"><small></small><div></div></div><canvas class="rad" width="200" height="200"></canvas>
<div class="st"><span class="nm"></span><b>🍖</b><div class="bar fo"><i></i></div><b>❤️</b><div class="bar hp"><i></i></div><b>⚡</b><div class="bar sa"><i></i></div></div>
<div class="cn"></div><div class="ey"><span></span><div class="bar"><i></i></div></div><div class="bs"><span></span><div class="bar"><i></i></div></div><div class="msg"></div><div class="us"><span></span><div class="bar"><i></i></div></div>
<div class="dn"><span></span><small></small><div class="bar"><i></i></div></div><div class="clk"></div><div class="fd"></div>`;
const set = (n, k, v) => { if (n["_" + k] === v) return; n["_" + k] = v; if (k === "text") n.textContent = v; else if (k === "html") n.innerHTML = v; else n.style[k] = v; };
const v3 = new THREE.Vector3();
function mkHud(who) {
  const pane = document.createElement("div"), hud = document.createElement("div"); pane.className = "pane"; hud.className = "hud"; hud.innerHTML = HTML; pane.append(hud); stage.insertBefore(pane, div);
  const $ = (s) => hud.querySelector(s), E = { mk: $("[data-k=mk]"), ob: $(".ob"), st: $(".st"), fo: $(".fo"), hp: $(".hp"), sa: $(".sa"), ey: $(".ey"), bs: $(".bs"), msg: $(".msg"), us: $(".us"), dn: $(".dn"), clk: $(".clk"), cn: $(".cn"), fd: $(".fd"), hurt: $(".hurt"), eyes: $(".eyes"), rad: $(".rad") }, cx = E.rad.getContext("2d"), pool = [];
  let W0 = 900, H0 = 506, msgT = 0, hurtV = 0;
  const bar = (n, v) => set(n.classList.contains("bar") ? n.firstChild : n.querySelector(".bar i"), "width", (clamp(v, 0, 1) * 100).toFixed(1) + "%");
  return {
    hero() { const h = HEROES[save.skin[who]]; pane.style.setProperty("--pc", h.c); $(".nm").textContent = h.ic + " " + h.n; },
    place() { const two = layout.n > 1; pane.style.display = who && !two ? "none" : ""; const [x, y, w, h] = who && !two ? [0, 0, 1, 1] : paneRect(who); Object.assign(pane.style, { left: x * 100 + "%", top: y * 100 + "%", width: w * 100 + "%", height: h * 100 + "%" }); pane.classList.toggle("split", two); pane.classList.toggle("tb", two && layout.o !== "lr"); pane.classList.toggle("edge", !two || (layout.o === "lr" ? who === 1 : who === 0)); W0 = stage.clientWidth * w; H0 = stage.clientHeight * h; pane.style.setProperty("--u", (two ? clamp(Math.min(W0 / 45, H0 / 25), 7, 24) : clamp(Math.min(W0 / 72, H0 / 38), 8, 26)) + "px"); },
    msg(t, sub = "", d = 2.4) { E.msg.innerHTML = t + (sub ? `<small>${sub}</small>` : ""); E.msg.style.opacity = 1; msgT = d; }, hurt(v) { hurtV = Math.min(1, hurtV + v); }, fade(v) { E.fd.style.opacity = v; }, reset() { hurtV = msgT = 0; E.msg.style.opacity = 0; },
    update(dt, s, cam) {
      msgT -= dt; if (msgT < 0 && msgT > -1) E.msg.style.opacity = 0; hurtV = Math.max(0, hurtV - dt * 1.1); E.hurt.style.opacity = Math.max(hurtV, s.hp < 30 ? 0.35 + Math.sin(performance.now() * 0.007) * 0.12 : 0);
      bar(E.fo, s.food / 100); bar(E.hp, s.hp / 100); bar(E.sa, s.sta / 100); E.fo.classList.toggle("bad", s.food < 18); E.hp.classList.toggle("bad", s.hp < 30);
      set(E.ob.firstChild, "text", s.obH); set(E.ob.lastChild, "html", s.ob); set(E.cn, "html", s.cn); set(E.eyes, "display", s.eyes ? "block" : "none");
      set(E.ey, "display", s.see ? "block" : "none"); if (s.see) { set(E.ey.firstChild, "text", s.see.t); set(E.ey, "color", s.see.c); bar(E.ey, s.see.v); set(E.ey.querySelector("i"), "background", s.see.c); }
      set(E.bs, "display", s.boss ? "block" : "none"); if (s.boss) { set(E.bs.firstChild, "text", s.boss.n); bar(E.bs, s.boss.v); }
      set(E.us, "display", s.use ? "block" : "none"); if (s.use) { set(E.us.firstChild, "html", s.use.t); set(E.us.lastChild, "display", s.use.v ? "block" : "none"); bar(E.us, s.use.v || 0); }
      set(E.dn, "display", s.down ? "block" : "none"); if (s.down) { set(E.dn.children[0], "text", s.down.t); set(E.dn.children[1], "html", s.down.s); bar(E.dn, s.down.v); } set(E.clk, "display", s.click ? "block" : "none"); if (s.click) set(E.clk, "text", s.click);
      s.marks.forEach((m, i) => {
        let n = pool[i]; if (!n) { n = pool[i] = document.createElement("div"); n.innerHTML = '<span><div class="i"></div><div class="t"></div></span>'; E.mk.appendChild(n); }
        v3.copy(m.p).project(cam); const back = v3.z > 1; let x = v3.x, y = v3.y; if (back) { x = -x; y = -y; } const lx = 0.88; if (back || Math.abs(x) > lx || Math.abs(y) > 0.84) { if (!m.edge) { set(n, "display", "none"); return; } if (back && Math.abs(x) < lx && Math.abs(y) < 0.84) y = -0.84; const k = Math.max(Math.abs(x) / lx, Math.abs(y) / 0.84); x /= k; y /= k; }
        set(n, "display", "block"); if (n._c !== m.c) { n.className = "mk " + m.c; n._c = m.c; } if (m.col) n.style.setProperty("--mc", m.col); n.style.transform = `translate(${((x * 0.5 + 0.5) * W0).toFixed(1)}px,${((0.5 - y * 0.5) * H0).toFixed(1)}px)`; set(n, "opacity", m.a ?? 1); set(n.querySelector(".i"), "text", m.i); set(n.querySelector(".t"), "text", m.t || "");
      });
      for (let i = s.marks.length; i < pool.length; i++) set(pool[i], "display", "none");
      const c = cx; c.clearRect(0, 0, 200, 200); c.save(); c.translate(100, 100); c.strokeStyle = "rgba(255,225,170,.25)"; c.lineWidth = 1.5; for (const r of [33, 66]) { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); } c.fillStyle = "rgba(255,240,200,.14)"; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 96, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6); c.fill();
      const a = Math.cos(s.yaw), q = Math.sin(s.yaw);
      for (const b of s.blips) { const dx = b.p.x - s.pos.x, dz = b.p.z - s.pos.z; let x = (dx * a - dz * q) / s.range * 96, y = (dx * q + dz * a) / s.range * 96; const l = Math.hypot(x, y); if (l > 88) { if (!b.edge) continue; x *= 88 / l; y *= 88 / l; } if (b.i) { c.font = "19px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#fff"; c.fillText(b.i, x, y); continue; } c.fillStyle = b.c; c.beginPath(); if (b.edge) { c.moveTo(x, y - 9); c.lineTo(x + 8, y); c.lineTo(x, y + 9); c.lineTo(x - 8, y); } else c.arc(x, y, b.r || 5, 0, TAU); c.fill(); }
      c.fillStyle = "#fff"; c.beginPath(); c.moveTo(0, -10); c.lineTo(7, 8); c.lineTo(0, 4); c.lineTo(-7, 8); c.fill(); c.restore();
    },
  };
}
export const huds = [mkHud(0), mkHud(1)]; huds.forEach((h) => h.hero());
const both = (k) => (...a) => { for (let i = 0; i < layout.n; i++) huds[i][k](...a); };
/* HA = obema igralcema hkrati */
export const HA = {
  play(on) { stage.classList.toggle("play", on); }, msg: both("msg"), fade: (v) => huds.forEach((h) => h.fade(v)), reset() { huds.forEach((h) => h.reset()); rdQ = []; rdT = 0; rd.style.opacity = 0; },
  say(who, t) { rdQ.push([who, t]); },
  step(dt) { rdT -= dt; if (rdT < -0.25 && rdQ.length) { const [w, t] = rdQ.shift(); rd.innerHTML = `<b>${w}:</b> ${t}`; rd.style.opacity = 1; rdT = 2 + t.length * 0.06; } else if (rdT < 0) rd.style.opacity = 0; },
  place() { const two = layout.n > 1; stage.classList.toggle("two", two); huds.forEach((h) => h.place()); Object.assign(div.style, layout.o === "lr" ? { left: "calc(50% - 2px)", top: 0, width: "4px", height: "100%" } : { left: 0, top: "calc(50% - 2px)", width: "100%", height: "4px" }); stage.style.setProperty("--u", clamp(Math.min(stage.clientWidth / 72, stage.clientHeight / 38), 8, 26) + "px"); },
};
new ResizeObserver(() => HA.place()).observe(stage); HA.place();

/* ---------- meniji (miška, tipke, kontroler) ---------- */
let curM = null;
export const Menu = {
  open: false,
  show(html, on, back, mid) {
    menu.innerHTML = `<div class="menu${mid ? " " + (mid === true ? "mid" : mid) : ""}">${html}</div>`; menu.classList.add("show"); this.open = true; curM = { on, back, f: null };
    menu.querySelectorAll("button[data-a]").forEach((b) => { b.type = "button"; b.addEventListener("click", () => { if (b.disabled || !this.open) return; audio(); sfx("ok"); on(b.dataset.a, b); }); b.addEventListener("pointerenter", () => this.focus(b)); });
    this.focus(menu.querySelector("button.pri:not([disabled])") || menu.querySelector("button:not([disabled])"));
  },
  hide() { menu.classList.remove("show"); menu.innerHTML = ""; this.open = false; },
  focus(b) { if (!b || !curM) return; if (curM.f) curM.f.classList.remove("f"); curM.f = b; b.classList.add("f"); if (inp.dev === "pad") b.scrollIntoView({ block: "nearest" }); },
  step() {
    if (!this.open || !curM) return; const mv = hit("up") || hit("navU") ? [0, -1] : hit("down") || hit("navD") ? [0, 1] : hit("left") || hit("navL") ? [-1, 0] : hit("right") || hit("navR") ? [1, 0] : null;
    if (mv && curM.f) { const a = curM.f.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best = null, bd = 1e9; menu.querySelectorAll("button:not([disabled])").forEach((b) => { if (b === curM.f) return; const r = b.getBoundingClientRect(), dx = r.left + r.width / 2 - ax, dy = r.top + r.height / 2 - ay, f = dx * mv[0] + dy * mv[1], q = Math.abs(dx * mv[1]) + Math.abs(dy * mv[0]); if (f < 6) return; const d = f + q * 2.2; if (d < bd) { bd = d; best = b; } }); if (best) { this.focus(best); sfx("ui"); } }
    if (hit("ok") && curM.f && curM.f.isConnected) { curM.f.click(); return; }
    if (hit("back") && curM.back) { sfx("ui"); curM.back(); }
  },
};
export const padLine = () => (pads().length > 1 ? `🎮🎮 <b style="color:#a5f08a">${tr("Povezana sta dva kontrolerja – igrajta skupaj!", "Two controllers connected – play together!")}</b>` : minp.pad ? `🎮 <b style="color:#a5f08a">${tr("Xbox kontroler je povezan", "Xbox controller connected")}</b>` : `🎮 ${tr("Xbox kontroler: poveži ga (USB ali Bluetooth) in pritisni A", "Xbox controller: connect it (USB or Bluetooth) and press A")}`);
export function controlsHTML() {
  const r = (n, a, b) => `<b>${n}</b><span>${a}</span><span>${b}</span>`;
  return `<h3>${tr("Upravljanje", "Controls")}</h3><div class="ctl">${r("", "🎮 Xbox", tr("⌨️ Miška in tipke", "⌨️ Mouse & keys"))}${r(tr("Hoja / pogled", "Move / look"), tr("leva / desna palčka", "left / right stick"), "W A S D / " + tr("miška", "mouse"))}${r(tr("🐾 Skok na plen", "🐾 Pounce"), "RT", tr("levi klik", "left click"))}${r(tr("🎯 Glej plen", "🎯 Watch prey"), "LT " + tr("(drži)", "(hold)"), tr("desni klik (drži)", "right click (hold)"))}${r(tr("🌾 Plazi se", "🌾 Sneak"), "B", "C")}${r(tr("💨 Tek", "💨 Sprint"), tr("LB (drži) ali klik palčke", "LB (hold) or click stick"), "Shift")}${r(tr("Skok", "Jump"), "A", tr("preslednica", "space"))}${r(tr("🍖 Poberi, jej, pij", "🍖 Take, eat, drink"), "X", "E")}${r(tr("Udarec s šapo", "Paw swipe"), "RB", "F")}${r(tr("🦁 Rjovenje", "🦁 Roar"), "Y", "R")}${r(tr("👀 Mačje oči", "👀 Cat eyes"), tr("križec ↓", "D-pad ↓"), "N")}${r(tr("👥 Soigralec", "👥 Partner"), tr("X (drži) = pomagaj vstati", "X (hold) = help up"), tr("E (drži) = pomagaj vstati", "E (hold) = help up"))}</div>`;
}
