/* ===========================================================
   NALAGALNI ZASLON za velike 3D-igre
   Skripta je v strani takoj za #stage, zato se zaslon pokaže
   še pred prenosom igre. Premika se samo s CSS (transform in
   opacity), zato teče tudi, ko igra gradi svet in je glavna
   nit zasedena.
   Raba:  <script src="../js/nalaganje.js" data-ic="🦅"></script>
          azvLoad(() => import("./igra.js"), () => window.ready)
   =========================================================== */
(function () {
  const stage = document.getElementById("stage"), id = location.pathname.split("/").pop().replace(/\.html$/, ""), ic = document.currentScript.dataset.ic || "⭐";
  const css = document.createElement("style");
  css.textContent = `
#azv-load{position:absolute;inset:0;z-index:8;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4%;color:#fff;text-align:center;font:800 clamp(16px,2.6vw,34px)/1.2 system-ui,"Segoe UI",sans-serif;text-shadow:0 2px 8px #000;background:linear-gradient(rgba(6,12,15,.5),rgba(6,12,15,.82)),url("../assets/${id}/cover.webp") center/cover #0a1216;transition:opacity .5s}
#azv-load.out{opacity:0;pointer-events:none}
#azv-load .ic{font-size:3em;line-height:1;will-change:transform;animation:azvhop .9s ease-in-out infinite alternate}
#azv-load small{font-size:.6em;font-weight:600;opacity:0;animation:azvin 1s 8s forwards}
#azv-load button{font:inherit;font-size:.8em;color:#17130a;background:#ffc62e;border:0;border-radius:.5em;padding:.5em 1.1em;cursor:pointer}
.azv-bar{width:min(60%,22em);height:.7em;border-radius:1em;background:rgba(255,255,255,.22);overflow:hidden;flex:none}
.azv-bar i{display:block;width:40%;height:100%;border-radius:1em;background:#ffc62e;will-change:transform;animation:azvrun 1.5s ease-in-out infinite alternate}
@keyframes azvrun{from{transform:translateX(0)}to{transform:translateX(150%)}}
@keyframes azvhop{from{transform:translateY(8%) rotate(-7deg)}to{transform:translateY(-14%) rotate(7deg)}}
@keyframes azvin{to{opacity:.9}}`;
  document.head.append(css);
  if (window.matchMedia("(pointer: coarse)").matches) return;   // na telefonu je obvestilo »samo na računalniku«

  const en = localStorage.getItem("azv-lang") === "en", box = document.createElement("div");
  box.id = "azv-load"; box.setAttribute("role", "status");
  box.innerHTML = `<div class="ic">${ic}</div><div>${en ? "LOADING THE GAME …" : "NALAGAM IGRO …"}</div><div class="azv-bar"><i></i></div><small>${en ? "The first time takes a little longer." : "Prvič traja malo dlje."}</small>`;
  stage.append(box);

  /* napaka (tudi sredi igre): sporočilo in gumb namesto črnega zaslona; drobni tisk pomaga pri iskanju vzroka */
  let failed = false;
  window.azvFail = (err, gpu) => {
    if (failed) return; failed = true; console.error(err);
    box.classList.remove("out"); box.style.opacity = 1;
    box.innerHTML = `<div style="font-size:3em">😕</div><div>${gpu ? (en ? "The graphics have stopped." : "Grafika se je ustavila.") : en ? "The game could not be loaded." : "Igre ni bilo mogoče naložiti."}</div>${gpu ? `<div style="font-size:.6em;font-weight:600">${en ? "Close other tabs and programs, then try again." : "Zapri druge zavihke in programe, nato poskusi znova."}</div>` : ""}<button type="button">${en ? "Try again" : "Poskusi znova"}</button><div class="er" style="font:500 12px/1.3 system-ui;opacity:.75;max-width:90%"></div>`;
    box.querySelector(".er").textContent = String((err && err.message) || err).slice(0, 160);
    box.querySelector("button").onclick = () => location.reload();
    if (document.pointerLockElement) document.exitPointerLock();
    stage.append(box);
  };
  let loading = true;
  window.addEventListener("unhandledrejection", (e) => { if (loading && e.reason && /\/games\//.test(e.reason.stack || "")) window.azvFail(e.reason); });

  const frame = () => new Promise((r) => { const t = setTimeout(r, 400); requestAnimationFrame(() => { clearTimeout(t); r(); }); });
  window.azvLoad = async (start, ready) => {
    try {
      await frame(); await frame();                             // zaslon naj se nariše, preden igra zasede glavno nit
      await start(); while (ready && !ready() && !failed) await new Promise((r) => setTimeout(r, 60));
      /* prve sličice so počasne (senčilniki): počakaj na štiri tekoče zapored, a največ 10 s */
      const t0 = performance.now(); let last = t0, ok = 0;
      while (ok < 4 && performance.now() - t0 < 10000) { await frame(); const t = performance.now(); ok = t - last < 150 ? ok + 1 : 0; last = t; }
      loading = false; if (failed) return;
      box.classList.add("out"); setTimeout(() => { if (!failed) box.remove(); }, 600);
    } catch (err) {
      window.azvFail(err);
    }
  };
})();
