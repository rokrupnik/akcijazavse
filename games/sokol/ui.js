/* ===========================================================
   JEKLENI SOKOL — prikaz med igro in meniji (HTML čez platno)
   =========================================================== */
import { THREE, TAU, clamp, tr, TOUCH, save, inp, minp, hit, sfx, audio, camera, cur, layout, paneRect, touchBtn } from "./core.js";
import { WEAPONS, WORDER, HERO } from "./models.js";

const stage = document.getElementById("stage"), menu = document.getElementById("ui-overlay");
const css = document.createElement("style");
css.textContent = `
#wrap{max-width:1240px} #stage{max-width:1200px;background:#0b0f12;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#fff;user-select:none;-webkit-user-select:none;text-align:left}
#stage canvas#game{aspect-ratio:16/9;height:auto;width:100%} #stage:fullscreen canvas#game,body.azv-pseudofs #stage canvas#game{width:100%;height:100%;aspect-ratio:auto} #stage:-webkit-full-screen canvas#game{width:100%;height:100%;aspect-ratio:auto}
#stage .game-controls{display:none!important} #stage:not(.play) .joystick{display:none} #stage .joystick{bottom:24px;left:20px}
.pane{position:absolute;overflow:hidden;pointer-events:none} .hud{position:absolute;inset:0;z-index:3;font-size:var(--u,14px);display:none;text-shadow:0 1px 3px rgba(0,0,0,.85)} #stage.play .hud{display:block} .hud *,.rdw *{box-sizing:border-box}
.hud .c{position:absolute;left:50%;top:50%}
.x i{position:absolute;background:#fff;box-shadow:0 0 2px #000} .x i:nth-child(1),.x i:nth-child(2){width:2px;height:.65em;margin-left:-1px} .x i:nth-child(3),.x i:nth-child(4){height:2px;width:.65em;margin-top:-1px} .x i:nth-child(5){width:3px;height:3px;margin:-1.5px;border-radius:50%}
.x.en i{background:#ff5140}
.hm{width:1.9em;height:1.9em;margin:-.95em;opacity:0} .hm:before,.hm:after{content:"";position:absolute;inset:0;background:linear-gradient(45deg,transparent 47%,currentColor 47% 53%,transparent 53%)} .hm:after{transform:scaleX(-1)} .hm{-webkit-mask:radial-gradient(circle,transparent 28%,#000 30%);mask:radial-gradient(circle,transparent 28%,#000 30%)}
.hp{position:absolute;left:1.4em;bottom:1.3em;width:15em} .hp b{font-size:1.5em} .bar{height:.55em;background:rgba(0,0,0,.5);border-radius:.3em;overflow:hidden;margin-top:.25em} .bar i{display:block;height:100%;background:linear-gradient(90deg,#5be08a,#b8f7c9);border-radius:.3em} .low .bar i{background:#ff4a3a}
#stage .joystick~#x{} .touch .hp{left:1.2em;bottom:auto;top:1em} .touch .ob{top:4.6em}
.am{position:absolute;right:1.4em;bottom:1.2em;text-align:right} .am .n{font-size:2.7em;font-weight:800;line-height:1} .am .n small{font-size:.5em;opacity:.75;font-weight:600} .am .w{font-size:1.05em;font-weight:600} .am .g{opacity:.9;margin-top:.15em} .touch .am{bottom:auto;top:11.4em}
.ob{position:absolute;left:1.4em;top:1.1em;max-width:19em;border-left:.22em solid #ffc62e;padding-left:.7em} .ob small{display:block;color:#ffd97a;font-weight:700;letter-spacing:.08em;font-size:.78em} .ob div{font-weight:650;font-size:1.1em;line-height:1.25}
#stage .rad{position:absolute!important;inset:1.1em 1.2em auto auto!important;width:9em!important;height:9em!important;max-width:none!important;border-radius:50%;background:rgba(8,16,18,.5);border:2px solid rgba(255,255,255,.35)} .azv-fs-pad{}
body.azv-fs #stage .edge .rad{right:70px!important} body.azv-fs .edge .touch .am{right:70px}
.mk{position:absolute;left:0;top:0;font-weight:750;font-size:.86em;text-align:center;white-space:nowrap;will-change:transform} .mk span{display:block;transform:translate(-50%,-50%)} .mk .i{font-size:1.4em;line-height:1}
.mk.o{color:#ffd23a} .mk.e{color:#ff5140} .mk.l{color:#ff3a2a} .mk.l .i{font-size:3.4em} .mk.m{color:#ffc62e} .mk.a .i{width:1.9em;height:1.9em;background:linear-gradient(#ff4a36,#ff4a36) 0 0/.5em 2px,linear-gradient(#ff4a36,#ff4a36) 0 0/2px .5em,linear-gradient(#ff4a36,#ff4a36) 100% 0/.5em 2px,linear-gradient(#ff4a36,#ff4a36) 100% 0/2px .5em,linear-gradient(#ff4a36,#ff4a36) 0 100%/.5em 2px,linear-gradient(#ff4a36,#ff4a36) 0 100%/2px .5em,linear-gradient(#ff4a36,#ff4a36) 100% 100%/.5em 2px,linear-gradient(#ff4a36,#ff4a36) 100% 100%/2px .5em;background-repeat:no-repeat}
.msg{position:absolute;left:0;right:0;top:23%;text-align:center;font-weight:800;font-size:1.75em;opacity:0;transition:opacity .25s} .msg small{display:block;font-size:.6em;font-weight:600;color:#ffe08a}
.rdw{position:absolute;inset:0;pointer-events:none;z-index:4;font-size:var(--u,14px);display:none;text-shadow:0 1px 3px rgba(0,0,0,.85)} #stage.play .rdw{display:block} .rd{position:absolute;left:50%;bottom:4.6em;transform:translateX(-50%);max-width:38em;width:max-content;background:rgba(8,14,16,.72);border-radius:.5em;padding:.5em .9em;font-size:1.05em;line-height:1.35;opacity:0;transition:opacity .25s} .rd b{color:#8fe3ff} #stage.two .rd{bottom:6.4em;font-size:.95em;max-width:34em} .rdw.touch .rd{max-width:44%;font-size:.95em;bottom:1em}
.us{position:absolute;left:50%;top:62%;transform:translateX(-50%);font-weight:700;font-size:1.15em;background:rgba(8,14,16,.7);border-radius:.5em;padding:.4em .8em;display:none} .us kbd,.ob kbd,.menu kbd{font:inherit;font-weight:800;background:#fff;color:#111;border-radius:.35em;padding:.05em .45em;text-shadow:none} .us .bar{height:.35em} .us .bar i{background:#ffc62e}
.hurt{position:absolute;inset:0;background:radial-gradient(ellipse,transparent 45%,rgba(200,10,0,.75));opacity:0} .dd{position:absolute;left:50%;top:50%;width:0;height:0} .dd i{position:absolute;left:-1.6em;top:-9.5em;width:3.2em;height:.7em;border-top:.35em solid #ff4a36;border-radius:50%}
.nv{position:absolute;inset:0;background:#58ff7c;mix-blend-mode:multiply;display:none;pointer-events:none} #stage:not(.play) .nv{display:none!important} .nl{position:absolute;inset:0;display:none;background:radial-gradient(ellipse,transparent 55%,rgba(0,12,0,.92)),repeating-linear-gradient(0deg,rgba(0,0,0,.12) 0 1px,transparent 1px 3px)}
.sc{position:absolute;inset:0;display:none} .sc.s{background:radial-gradient(circle at center,transparent 0 37vh,#000 37.3vh)} .hud .sc svg{position:absolute;left:50%;top:50%;height:100%;aspect-ratio:1;transform:translate(-50%,-50%)} .sc .sd{position:absolute;top:0;bottom:0;width:calc((100% - var(--h))/2 + 2px);background:#050708}
.ey{position:absolute;left:50%;top:1em;transform:translateX(-50%);text-align:center;font-weight:800;font-size:1.05em;display:none} .ey .bar{width:9em;margin:.2em auto 0} .ey .bar i{background:#ffd23a}
.bs{position:absolute;left:50%;top:1.1em;transform:translateX(-50%);width:34%;text-align:center;font-weight:800;display:none} .bs .bar{height:.7em} .bs .bar i{background:linear-gradient(90deg,#ff3a1a,#ff9a3a)}
.fd{position:absolute;inset:0;background:#000;opacity:0;transition:opacity .35s;pointer-events:none;z-index:4} .fl{position:absolute;inset:0;background:#fff;opacity:0}
.wl{position:absolute;right:1.4em;bottom:7.6em;display:flex;flex-direction:column;align-items:flex-end;gap:.2em;opacity:0;transition:opacity .3s} .wl span{padding:.2em .6em;background:rgba(8,14,16,.6);border-radius:.35em;font-weight:600} .wl .on{background:#ffc62e;color:#111;text-shadow:none} .touch .wl{bottom:auto;top:16em}
.tb{display:none} #stage.two .tb,#stage.two .joystick{display:none!important} #stage.play .tb.show{display:block} .tb button{position:absolute;width:52px;height:52px;border-radius:50%;border:2px solid rgba(255,255,255,.65);background:rgba(10,18,22,.42);color:#fff;font-size:22px;padding:0;touch-action:none;z-index:5} .tb button.big{width:78px;height:78px;font-size:32px;background:rgba(200,50,30,.55)} .tb button:active{background:rgba(255,198,46,.6)}
#ui-overlay{position:absolute;inset:0;z-index:7;display:none;font-size:var(--u,14px)} #ui-overlay.show{display:block}
.menu{position:absolute;inset:0;overflow:auto;padding:1.4em 1.8em;background:linear-gradient(90deg,rgba(6,12,15,.88),rgba(6,12,15,.55) 60%,rgba(6,12,15,.25));display:flex;flex-direction:column;gap:.8em;box-sizing:border-box} .menu.mid{align-items:center;justify-content:safe center;text-align:center;background:rgba(6,12,15,.72)}
.menu h2{margin:0;font-size:2.9em;line-height:1;font-weight:900;letter-spacing:.02em;text-transform:uppercase;color:#fff;text-shadow:0 .06em 0 #b23527,0 .2em .5em rgba(0,0,0,.5)} .menu h3{margin:0;font-size:1.25em;color:#ffd97a} .menu p{margin:0;line-height:1.5;max-width:46em;font-size:1.05em}
.menu button{font:inherit;font-weight:750;font-size:1.05em;color:#fff;background:rgba(255,255,255,.1);border:2px solid rgba(255,255,255,.22);border-radius:.5em;padding:.55em 1em;cursor:pointer;text-align:left} .menu button:hover{background:rgba(255,255,255,.2)} .menu button.f,.menu button:focus-visible{border-color:#ffc62e;outline:0;box-shadow:0 0 0 .18em rgba(255,198,46,.35)} .menu button.pri{background:#ffc62e;color:#17130a;border-color:#ffc62e} .menu button.pri.f{box-shadow:0 0 0 .22em #fff} .menu button[disabled]{opacity:.45;cursor:not-allowed}
.row{display:flex;gap:.6em;flex-wrap:wrap} .mis{display:grid;grid-template-columns:repeat(3,1fr);gap:.7em;max-width:66em} .mis button{display:flex;flex-direction:column;gap:.2em;min-height:6.2em;background:rgba(10,20,24,.72)} .mis b{font-size:1.1em} .mis span{font-size:.84em;font-weight:500;opacity:.88;line-height:1.35} .mis em{font-style:normal;color:#ffc62e;letter-spacing:.1em}
.ars{display:grid;grid-template-columns:repeat(4,1fr);gap:.6em;max-width:60em} .ars div{background:rgba(10,20,24,.75);border:2px solid rgba(255,255,255,.18);border-radius:.5em;padding:.7em;line-height:1.35;font-size:.95em} .ars div.no{opacity:.45} .ars i{font-style:normal;font-size:1.8em;display:block}
.ctl{display:grid;grid-template-columns:auto 1fr 1fr;gap:.25em 1.4em;font-size:1em;max-width:56em;text-align:left} .ctl b{color:#ffd97a}
.nm{display:none;font-weight:800;font-size:1.02em;letter-spacing:.04em;color:var(--pc)} .split .nm{display:block} .split .hp{width:11.5em} .split .hp b{font-size:1.25em} .split{box-shadow:inset 0 .28em 0 var(--pc)}
.split .rad{border-color:var(--pc)!important} .split .ey{top:auto;bottom:1.1em} .split .bs{top:7.4em;width:62%} .split .ob{max-width:15.5em} .split .ob div{font-size:1em} .split .msg{font-size:1.45em;top:27%} .split .am .n{font-size:2.3em} .split.tb .bs{top:1em;width:44%}
#divl{position:absolute;background:#05080a;z-index:5;display:none;pointer-events:none} #stage.play.two #divl{display:block}
.mk.p{color:var(--mc)} .mk.p .i{font-size:1.05em;background:rgba(6,12,15,.55);border-radius:.4em;padding:.12em .45em} .mk.h{color:#fff} .mk.h .i{font-size:1.25em;background:#d9301c;border-radius:.4em;padding:.15em .5em;animation:pulse 0.8s infinite alternate} @keyframes pulse{to{background:#ff7a3a}}
.dn{position:absolute;left:0;right:0;top:40%;text-align:center;display:none;font-weight:800;font-size:1.5em} .dn small{display:block;font-size:.62em;font-weight:650;line-height:1.4;color:#ffe08a} .dn .bar{width:11em;margin:.5em auto 0} .dn .bar i{background:var(--pc)} .clk{position:absolute;left:50%;top:70%;transform:translateX(-50%);background:var(--pc);color:#111;text-shadow:none;font-weight:800;padding:.35em .8em;border-radius:.4em;display:none;white-space:nowrap}
.menu.lob{background:linear-gradient(0deg,rgba(6,12,15,.9),rgba(6,12,15,.1) 45%,rgba(6,12,15,.72));align-items:center;justify-content:space-between;text-align:center;padding:1em 1.6em} .menu.lob h2{font-size:2.3em} .seats{display:grid;grid-template-columns:1fr 1fr;gap:1.4em;width:min(62em,100%);margin-top:auto} .seat{border:.2em dashed rgba(255,255,255,.45);border-radius:.8em;padding:.7em .9em;background:rgba(6,12,15,.72);min-height:7.4em;display:flex;flex-direction:column;justify-content:center;gap:.25em;line-height:1.35} .seat.on{border:.2em solid var(--pc)} .seat b.t{font-size:1.35em;color:var(--pc)} .seat .ok{color:#7be08f;font-weight:800} .seat kbd{animation:none} .seat .sk{display:flex;align-items:center;justify-content:center;gap:.5em;font-size:1.35em;font-weight:800;color:var(--pc)} .seat .sk i{font-style:normal;cursor:pointer;padding:.05em .5em;border-radius:.35em;background:rgba(255,255,255,.16);color:#fff} .seat .sk i:hover{background:rgba(255,255,255,.32)}
.skins{display:grid;grid-template-columns:repeat(4,1fr);gap:1em;width:min(66em,100%);margin-top:auto} .menu .skins button{text-align:center;color:var(--pc);font-size:1.25em;font-weight:800;padding:.6em .4em;border-color:var(--pc);background:rgba(6,12,15,.72)} .menu .skins button.f{background:var(--pc);color:#101214}
.who{display:flex;gap:.6em;align-items:center;flex-wrap:wrap} .chip{display:inline-block;border-radius:1em;padding:.15em .75em;font-weight:800;background:var(--pc);color:#101214} .menu button.sel{background:rgba(255,198,46,.22);border-color:#ffc62e} .tm{display:grid;grid-template-columns:auto auto auto;gap:.15em 1.6em;justify-content:center;font-size:1.05em} .tm b{color:var(--pc)}
@media (max-width:700px){.mis{grid-template-columns:repeat(2,1fr)} .menu{padding:1em}}
`;
document.head.appendChild(css);
const HTML = `<div class="nl"></div><div class="sc s" data-k="sc"><svg viewBox="-100 -100 200 200" fill="none" stroke="#000" stroke-width=".6"><circle r="74" stroke-width="2.5"/><path d="M-74 0H-6M6 0H74M0 -74V-6M0 6V74"/><path stroke-width="1.6" d="M-74 0H-34M34 0H74M0 34V74"/><path d="M-3 12H3M-2 20H2M-3 28H3"/><circle r=".8" fill="#f22" stroke="none"/></svg></div>
<div class="sc" data-k="bn"><svg viewBox="-100 -100 200 200" fill="none" stroke="#d8ffe6" stroke-width=".7"><path d="M-60 -60h16M-60 -60v16M60 -60h-16M60 -60v16M-60 60h16M-60 60v-16M60 60h-16M60 60v-16M-8 0h-10M8 0h10M0 -8v-10M0 8v10"/><circle data-k="pc" r="26" stroke="#ffc62e" stroke-width="3" stroke-dasharray="0 999" transform="rotate(-90)"/></svg><b class="c" data-k="bd" style="transform:translate(-50%,8em)"></b></div>
<div class="hurt"></div><div data-k="dd"></div><div data-k="mk"></div><div class="c x"><i></i><i></i><i></i><i></i><i></i></div><div class="c hm"></div>
<div class="hp"><div class="nm"></div><b></b><div class="bar"><i></i></div></div><div class="am"><div class="w"></div><div class="n"></div><div class="g"></div></div><div class="wl"></div>
<div class="ob"><small></small><div></div></div><canvas class="rad" width="200" height="200"></canvas><div class="ey"><span></span><div class="bar"><i></i></div></div><div class="bs"><span></span><div class="bar"><i></i></div></div>
<div class="msg"></div><div class="dn"><span></span><small></small><div class="bar"><i></i></div></div><div class="clk"></div><div class="us"><span></span><div class="bar"><i></i></div></div><div class="fl"></div><div class="fd"></div>`;
const div = document.createElement("div"); div.id = "divl"; stage.insertBefore(div, menu);
/* radijska sporočila so skupna obema igralcema */
const rdw = document.createElement("div"); rdw.className = "rdw" + (TOUCH ? " touch" : ""); rdw.innerHTML = '<div class="rd"></div>'; stage.insertBefore(rdw, menu); const rd = rdw.firstChild; let rdQ = [], rdT = 0;
const memo = new Map(); const set = (n, k, v) => { let m = memo.get(n); if (!m) memo.set(n, m = {}); if (m[k] === v) return; m[k] = v; if (k === "html") n.innerHTML = v; else if (k === "text") n.textContent = v; else n.style[k] = v; };

/* gumbi na dotik */
if (TOUCH) {
  const tb = document.createElement("div"); tb.className = "tb show";
  for (const [a, t, r, b, big] of [["fire", "🔥", 22, 26, 1], ["aim", "🎯", 112, 22], ["jump", "⤴️", 34, 116], ["use", "✋", 98, 86], ["crouch", "⤵️", 176, 22], ["nade", "💣", 100, 150], ["next", "🔁", 162, 86], ["binoc", "🔭", 226, 40]]) { const x = document.createElement("button"); x.type = "button"; x.textContent = t; x.setAttribute("aria-label", a); x.style.cssText = `right:${r}px;bottom:${b}px`; if (big) x.className = "big"; touchBtn(x, a); tb.appendChild(x); }
  const p = document.createElement("button"); p.type = "button"; p.textContent = "⏸"; p.style.cssText = "left:50%;top:6px;width:38px;height:38px;font-size:16px;margin-left:120px"; touchBtn(p, "pause"); tb.appendChild(p); stage.appendChild(tb);
}
/* ime tipke glede na napravo */
const NAMES = { use: ["E", "X", "✋"], reload: ["R", "X", "✋"], fire: [tr("levi klik", "left click"), "RT", "🔥"], aim: [tr("desni klik", "right click"), "LT", "🎯"], binoc: ["B", tr("desna palčka (klik)", "right stick (click)"), "🔭"], nade: ["G", "LB", "💣"], melee: ["F", "RB", ""], next: ["Q", "Y", "🔁"], crouch: ["C", "B", "⤵️"], jump: [tr("preslednica", "space"), "A", "⤴️"], nv: ["N", tr("križec dol", "D-pad down"), ""], sprint: ["Shift", tr("leva palčka (klik)", "left stick (click)"), ""], pause: ["P", "Menu", "⏸"] };
export const key = (a) => { const k = NAMES[a][inp.dev === "pad" ? 1 : inp.dev === "touch" ? 2 : 0]; return `<kbd>${k}</kbd>`; };

/* ---------- prikaz ---------- */
function mkHud(who) {
const pane = document.createElement("div"), hud = document.createElement("div"), nvEl = document.createElement("div"); pane.className = "pane"; hud.className = "hud" + (TOUCH ? " touch" : ""); nvEl.className = "nv"; hud.innerHTML = HTML;
stage.insertBefore(pane, div); pane.append(nvEl, hud);
const $ = (s) => hud.querySelector(s), K = (k) => hud.querySelector(`[data-k="${k}"]`), el = { x: $(".x"), hm: $(".hm"), hp: $(".hp"), am: $(".am"), ob: $(".ob"), ey: $(".ey"), bs: $(".bs"), msg: $(".msg"), us: $(".us"), hurt: $(".hurt"), dd: K("dd"), mk: K("mk"), nv: nvEl, nl: $(".nl"), sc: K("sc"), bn: K("bn"), pc: K("pc"), bd: K("bd"), fd: $(".fd"), fl: $(".fl"), wl: $(".wl"), rad: $(".rad"), dn: $(".dn"), clk: $(".clk") }, cx = el.rad.getContext("2d");
let W0 = 900, H0 = 506;
let msgT = 0, hmT = 0, wlT = 0, hurtV = 0; const dirs = [];
return {
  pane, el,
  hero() { pane.style.setProperty("--pc", HERO[who].c); $(".nm").textContent = HERO[who].ic + " " + HERO[who].n.toUpperCase(); },
  place() { const two = layout.n > 1; pane.style.display = who && !two ? "none" : ""; const [x, y, w, h] = who && !two ? [0, 0, 1, 1] : paneRect(who); Object.assign(pane.style, { left: x * 100 + "%", top: y * 100 + "%", width: w * 100 + "%", height: h * 100 + "%" }); pane.classList.toggle("split", two); pane.classList.toggle("tb", two && layout.o !== "lr"); pane.classList.toggle("edge", !two || (layout.o === "lr" ? who === 1 : who === 0)); W0 = stage.clientWidth * w; H0 = stage.clientHeight * h; const u = two ? clamp(Math.min(W0 / 45, H0 / 25), 7, 24) : clamp(Math.min(W0 / 72, H0 / 38), 8, 26); pane.style.setProperty("--u", u + "px"); },
  msg(t, sub = "", d = 2.6) { el.msg.innerHTML = t + (sub ? `<small>${sub}</small>` : ""); el.msg.style.opacity = 1; msgT = d; },
  hitmark(kill) { hmT = kill ? 0.3 : 0.14; el.hm.style.color = kill ? "#ff4a36" : "#fff"; el.hm.style.transform = `scale(${kill ? 1.35 : 1})`; },
  hurt(v, ang) { hurtV = Math.min(1, hurtV + v); if (ang !== null) { const d = document.createElement("div"); d.className = "dd"; d.innerHTML = "<i></i>"; el.dd.appendChild(d); dirs.push({ d, ang, t: 1.1 }); } },
  fade(v) { el.fd.style.opacity = v; }, shot() { el.fl.style.transition = "none"; el.fl.style.opacity = 0.9; requestAnimationFrame(() => { el.fl.style.transition = "opacity .5s"; el.fl.style.opacity = 0; }); },
  weapons(list, cur) { el.wl.innerHTML = list.map((w) => `<span class="${w === cur ? "on" : ""}">${WEAPONS[w].ic} ${WEAPONS[w].n}</span>`).join(""); wlT = 1.6; el.wl.style.opacity = 1; },
  reset() { dirs.forEach((d) => d.d.remove()); dirs.length = 0; hurtV = 0; msgT = 0; el.msg.style.opacity = 0; },
  update(dt, s) {
    msgT -= dt; if (msgT < 0 && msgT > -1) el.msg.style.opacity = 0;
    hmT -= dt; set(el.hm, "opacity", hmT > 0 ? "1" : "0"); wlT -= dt; if (wlT < 0) set(el.wl, "opacity", ""), (el.wl.style.opacity = 0);
    hurtV = Math.max(s.low ? 0.45 + Math.sin(performance.now() * 0.008) * 0.1 : 0, hurtV - dt * 0.9); el.hurt.style.opacity = hurtV;
    for (let i = dirs.length - 1; i >= 0; i--) { const d = dirs[i]; d.t -= dt; if (d.t <= 0) { d.d.remove(); dirs.splice(i, 1); } else { d.d.style.transform = `rotate(${s.yaw - d.ang}rad)`; d.d.style.opacity = d.t; } }
    set(el.x, "display", s.cross ? "block" : "none"); if (s.cross) { const g = s.spread * H0 + 3, c = el.x.children; c[0].style.top = `calc(${-g}px - .65em)`; c[1].style.top = g + "px"; c[2].style.left = `calc(${-g}px - .65em)`; c[3].style.left = g + "px"; el.x.classList.toggle("en", !!s.onEnemy); }
    set(el.hp.querySelector("b"), "text", (s.air ? "✈️ " : "❤️ ") + Math.max(0, Math.ceil(s.hp))); el.hp.querySelector(".bar i").style.width = clamp(s.hp, 0, 100) + "%"; el.hp.classList.toggle("low", s.hp < 35);
    set(el.am.querySelector(".w"), "text", s.wname); set(el.am.querySelector(".n"), "html", s.ammo); set(el.am.querySelector(".g"), "text", s.extra);
    set(el.ob.querySelector("small"), "text", s.obH); set(el.ob.querySelector("div"), "html", s.ob);
    set(el.ey, "display", s.stealth ? "block" : "none"); if (s.stealth) { set(el.ey.querySelector("span"), "text", s.stealth.t); set(el.ey, "color", s.stealth.c); el.ey.querySelector(".bar i").style.width = s.stealth.v * 100 + "%"; el.ey.querySelector(".bar i").style.background = s.stealth.c; }
    set(el.bs, "display", s.boss ? "block" : "none"); if (s.boss) { set(el.bs.querySelector("span"), "text", s.boss.n); el.bs.querySelector(".bar i").style.width = clamp(s.boss.v, 0, 1) * 100 + "%"; }
    set(el.us, "display", s.use ? "block" : "none"); if (s.use) { set(el.us.querySelector("span"), "html", s.use.t); set(el.us.querySelector(".bar"), "display", s.use.hold ? "block" : "none"); el.us.querySelector(".bar i").style.width = (s.use.v || 0) * 100 + "%"; }
    set(el.nv, "display", s.nv ? "block" : "none"); set(el.nl, "display", s.nv ? "block" : "none"); set(el.sc, "display", s.scope ? "block" : "none"); set(el.bn, "display", s.binoc ? "block" : "none");
    if (s.scope) { const h = H0; el.sc.style.background = `radial-gradient(circle at center,transparent 0 ${h * 0.37}px,#040506 ${h * 0.374}px)`; }
    if (s.binoc) { el.pc.setAttribute("stroke-dasharray", `${s.photo * 163.4} 999`); set(el.bd, "text", s.binoc); }
    set(el.dn, "display", s.down ? "block" : "none"); if (s.down) { set(el.dn.querySelector("span"), "text", s.down.t); set(el.dn.querySelector("small"), "html", s.down.s); el.dn.querySelector(".bar i").style.width = clamp(s.down.v, 0, 1) * 100 + "%"; } set(el.clk, "display", s.click ? "block" : "none"); if (s.click) set(el.clk, "text", s.click);
    this.markers(s.marks); this.radar(s);
  },
  pool: [],
  markers(list) {
    const w = W0, h = H0, v = this._v || (this._v = new THREE.Vector3());
    list.forEach((m, i) => {
      let n = this.pool[i]; if (!n) { n = this.pool[i] = document.createElement("div"); n.innerHTML = '<span><div class="i"></div><div class="t"></div></span>'; el.mk.appendChild(n); }
      v.copy(m.p).project(camera); const back = v.z > 1; let x = v.x, y = v.y; if (back) { x = -x; y = -y; } const lx = m.c === "p" || m.c === "h" ? 0.84 : 0.94; let off = back || Math.abs(x) > lx || Math.abs(y) > 0.86; if (off) { if (!m.edge) { set(n, "display", "none"); return; } if (back && Math.abs(x) < lx && Math.abs(y) < 0.86) y = -0.86; const k = Math.max(Math.abs(x) / lx, Math.abs(y) / 0.86); x /= k; y /= k; }
      set(n, "display", "block"); if (n._c !== m.c) { n.className = "mk " + m.c; n._c = m.c; } if (m.col) n.style.setProperty("--mc", m.col); n.style.transform = `translate(${(x * 0.5 + 0.5) * w}px,${(0.5 - y * 0.5) * h}px)`; n.style.opacity = m.a ?? 1; set(n.querySelector(".i"), "text", off ? m.oi || m.i : m.i); set(n.querySelector(".t"), "text", m.t || "");
    });
    for (let i = list.length; i < this.pool.length; i++) set(this.pool[i], "display", "none");
  },
  radar(s) { const c = cx, R = 100; c.clearRect(0, 0, 200, 200); c.save(); c.translate(R, R); c.strokeStyle = "rgba(160,255,200,.22)"; c.lineWidth = 1.5; for (const r of [33, 66]) { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); } c.fillStyle = "rgba(255,255,255,.13)"; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 96, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6); c.fill();
    for (const b of s.blips) { const dx = b.p.x - s.pos.x, dz = b.p.z - s.pos.z, a = Math.cos(s.yaw), q = Math.sin(s.yaw); let x = (dx * a - dz * q) / s.range * 96, y = (dx * q + dz * a) / s.range * 96; const l = Math.hypot(x, y); if (l > 90) { if (!b.edge) continue; x *= 90 / l; y *= 90 / l; } c.fillStyle = b.c; c.beginPath(); if (b.edge) { c.moveTo(x, y - 9); c.lineTo(x + 8, y); c.lineTo(x, y + 9); c.lineTo(x - 8, y); } else c.arc(x, y, b.r || 5.5, 0, TAU); c.fill(); }
    c.fillStyle = "#fff"; c.beginPath(); c.moveTo(0, -10); c.lineTo(7, 8); c.lineTo(0, 4); c.lineTo(-7, 8); c.fill(); const n = (dx, dz, t) => { const a = Math.cos(s.yaw), q = Math.sin(s.yaw); c.fillText(t, (dx * a - dz * q) * 86, (dx * q + dz * a) * 86); }; c.font = "bold 17px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "rgba(255,255,255,.75)"; n(0, -1, tr("S", "N")); c.restore(); },
};
}
export const huds = [mkHud(0), mkHud(1)]; huds.forEach((h) => h.hero());
/* H = prikaz trenutnega igralca (glej useView); HA = obema hkrati */
export const H = new Proxy({}, { get: (_, k) => { const h = huds[layout.n > 1 ? cur : 0], v = h[k]; return typeof v === "function" ? v.bind(h) : v; } });
const both = (k) => (...a) => { for (let i = 0; i < layout.n; i++) huds[i][k](...a); };
export const HA = {
  play(on) { stage.classList.toggle("play", on); }, msg: both("msg"), fade: (v) => huds.forEach((h) => h.fade(v)), reset() { huds.forEach((h) => h.reset()); rdQ = []; rdT = 0; rd.style.opacity = 0; },
  radio(who, t) { rdQ.push([who, t]); },
  step(dt) { rdT -= dt; if (rdT < -0.3 && rdQ.length) { const [w, t] = rdQ.shift(); rd.innerHTML = `<b>${w}:</b> ${t}`; rd.style.opacity = 1; rdT = 2.2 + t.length * 0.055; sfx("radio"); } else if (rdT < 0) rd.style.opacity = 0; },
  place() { const two = layout.n > 1; stage.classList.toggle("two", two); huds.forEach((h) => h.place()); Object.assign(div.style, layout.o === "lr" ? { left: "calc(50% - 2px)", top: 0, width: "4px", height: "100%" } : { left: 0, top: "calc(50% - 2px)", width: "100%", height: "4px" }); stage.style.setProperty("--u", clamp(Math.min(stage.clientWidth / 72, stage.clientHeight / 38), 8, 26) + "px"); },
};
new ResizeObserver(() => HA.place()).observe(stage); HA.place();

/* ===========================================================
   MENIJI (miška, tipke, plošček)
   =========================================================== */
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
const PADS = () => (navigator.getGamepads && [...navigator.getGamepads()].filter(Boolean).length > 1 ? `🎮🎮 <b style="color:#7be08f">${tr("Povezana sta dva kontrolerja – igrajta skupaj!", "Two controllers connected – play together!")}</b>` : minp.pad ? `🎮 <b style="color:#7be08f">${tr("Xbox kontroler je povezan", "Xbox controller connected")}</b>` : `🎮 ${tr("Xbox kontroler: poveži ga (USB ali Bluetooth) in pritisni A", "Xbox controller: connect it (USB or Bluetooth) and press A")}`);
export const padLine = PADS;
export function controlsHTML() {
  const r = (n, a, b) => `<b>${n}</b><span>${a}</span><span>${b}</span>`;
  return `<h3>${tr("Upravljanje", "Controls")}</h3><div class="ctl">${r("", "🎮 Xbox", tr("⌨️ Miška in tipke", "⌨️ Mouse & keys"))}${r(tr("Hoja / pogled", "Move / look"), tr("leva / desna palčka", "left / right stick"), "W A S D / " + tr("miška", "mouse"))}${r(tr("Strel / merjenje", "Shoot / aim"), "RT / LT " + tr("(drži LT: pogled skoči na robota)", "(hold LT: snaps to a robot)"), tr("levi / desni klik", "left / right click"))}${r(tr("Skok / čepi", "Jump / crouch"), "A / B", tr("preslednica", "space") + " / C")}${r(tr("Uporabi, napolni", "Use, reload"), "X", "E, R")}${r(tr("Menjaj puško", "Change weapon"), tr("Y ali križec ← →", "Y or D-pad ← →"), tr("Q, kolesce, 1–8", "Q, wheel, 1–8"))}${r(tr("Granata / udarec", "Grenade / punch"), "LB / RB", "G / F")}${r(tr("Tek", "Sprint"), tr("klik leve palčke", "click left stick"), "Shift")}${r(tr("Daljnogled", "Binoculars"), tr("klik desne palčke ali križec ↑", "click right stick or D-pad ↑"), "B")}${r(tr("Nočni pogled", "Night vision"), tr("križec ↓", "D-pad ↓"), "N")}${r(tr("✈️ Raketa / pospešek", "✈️ Missile / boost"), "A, X, LB / RB", tr("preslednica", "space") + " / Shift")}${r(tr("✈️ Zaviranje", "✈️ Brake"), "LT, B", "C")}${r(tr("👥 Soigralec", "👥 Partner"), tr("X (drži) = oživi", "X (hold) = revive"), tr("E (drži) = oživi", "E (hold) = revive"))}</div>`;
}
export function arsenalHTML() { return `<h3>${tr("Orožarna", "Armoury")} — ${save.owned.length}/${WORDER.length}</h3><div class="ars">${WORDER.map((w) => { const o = save.owned.includes(w), W = WEAPONS[w]; return `<div class="${o ? "" : "no"}"><i>${o ? W.ic : "🔒"}</i><b>${o ? W.n : "???"}</b><br>${o ? `${tr("moč", "power")} ${W.dmg * (W.pel || 1)} · ${W.mag} ${tr("nab.", "rds")}` : tr("Najdi jo v misijah", "Find it in the missions")}</div>`; }).join("")}</div>`; }
