/* ===========================================================
   POŠTEVANKA — vaja množenja in deljenja po šolskem delovnem zvezku
   - sklopi → poglavja (poštevanka enega števila ali izziv) → naloge:
     Spoznaj, Množi, Neznani faktor, Deli
   - vsak račun ima odštevalnik: hiter odgovor = 3 zvezdice, počasnejši = 2 ali 1;
     odgovoriš lahko tudi po izteku časa, a šteje najmanj
   - zvezdice naloge: 1, 2 ali 3 sive (delno) in 3 zlate (skoraj vse prav in hitro)
   - ko opraviš sklop, dobiš značko (srebrno ali zlato)
   Ogrodje (igralci, zvezdice, značke, prenos napredka) je isto kot pri Angleškem zvezku
   (games/angleski-zvezek.js); napredek je v brskalniku (localStorage), v treh slotih.
   =========================================================== */
(function () {
  "use strict";
  const root = document.getElementById("az-app");
  if (!root) return;

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  };
  const UI = store.get("azv-lang") === "en" ? "en" : "sl";
  const tx = (o) => (o && (o[UI] || o.sl)) || "";
  const COVER = /[?&]cover\b/.test(location.search);

  /* ---------------- besedila vmesnika ---------------- */
  const S = {
    sl: {
      app: "Poštevanka", level: "Sklop", ideaBy: "Po šolskem delovnem zvezku",
      tLearn: "SPOZNAJ", tMul: "MNOŽI", tFac: "FAKTOR", tDiv: "DELI",
      nLearn: "Spoznaj poštevanko", nMul: "Množenje", nFac: "Neznani faktor", nDiv: "Deljenje",
      dLearn: "Poglej, kako poštevanka raste, korak za korakom. Brez odštevanja časa.",
      dMul: "Koliko je? Hitrejši odgovor prinese več zvezdic.",
      dFac: "Katero število manjka? Hitrejši odgovor prinese več zvezdic.",
      dDiv: "Deli — pomagaj si s poštevanko. Hitrejši odgovor prinese več zvezdic.",
      mixDesc: "Vse poštevanke iz naslova, pomešano.",
      next: "Naprej ›", done: "Konec ✓", again: "↻ Še enkrat", nextTask: "Naslednja naloga ›", toChapter: "Nazaj na poglavje", toPath: "Na pot",
      bravo: ["Bravo!", "Odlično!", "Super!", "Tako je!", "Prav!"], slowOk: "Prav — a čas je potekel.", right: "Pravilno je:",
      skip: "Ne vem ⏭", go: "Začni ▶", ready: "Pripravi se!",
      readyNote: "Za zlate zvezdice moraš biti hiter skoraj pri vseh računih (dovoljen je en spodrsljaj). Lahko razmišljaš dlje, a dobiš manj zvezdic.",
      upTo: "do", sec: "s", late: "po izteku časa", times: "-krat po", multiples: "Večkratniki števila",
      res3: "Odlično! Zlate zvezdice!", res3s: "Skoraj! Za zlate moraš biti še malo hitrejši.", res12: "Dobro! Za zlate zvezdice moraš biti hitrejši.",
      resErr: "Dobro! Za zlate zvezdice imaš lahko največ eno napako.", res0: "Vaja dela mojstra. Poskusi še enkrat!", resLearn: "Zdaj poznaš to poštevanko!", resRight: "pravilnih", resFast: "bliskovitih",
      newBadge: "Nova značka!", badges: "Značke", badgeLocked: "Opravi vsa poglavja za značko", badgeSilver: "Srebrna značka! Zlata te čaka.", badgeGold: "Zlata značka!",
      lvlNeed: "Opravi vsa poglavja sklopa (zlata: vse z zlatimi zvezdicami).",
      settings: "Nastavitve", optSlow: "🐢 Več časa za razmislek (počasnejši odštevalnik)", optNote: "Običajno imaš za tri zvezdice 5 sekund (pri faktorju in deljenju 6). Z več časa je vse približno za polovico daljše.",
      reset: "Izbriši napredek", resetQ: "Res izbrišem ves napredek?",
      stars: "zvezdic", days: "dni zapored",
      who: "Kdo igra?", howto: "📖 Navodila", slotsSub: "Vsak igralec ima svoj napredek, shranjen na tej napravi.", newPlayer: "Nov igralec", slotFree: "Prosto mesto", play: "Igraj ▶",
      player: "Igralec", nameQ: "Kako ti je ime?", pickAv: "Izberi svojo žival:", start: "Začni ▶", delQ: "Res izbrišem tega igralca in ves njegov napredek?", switchP: "Zamenjaj igralca",
      expBtn: "Prenesi ali deli napredek", expT: "Prenesi napredek", expShare: "📤 Deli (e-pošta, sporočilo …)", expSave: "💾 Shrani na to napravo",
      expNote: "Dobiš datoteko <b>{f}</b> z napredkom tega igralca. Na drugi napravi odpri Poštevanko, pri prostem mestu tapni <b>Uvozi napredek</b> in izberi to datoteko. Napredek na tej napravi ostane.",
      expSaved: "✓ Datoteka je shranjena med prenose.", expShared: "✓ Deljeno.", imp: "📥 Uvozi napredek", impOk: "✓ Napredek je uvožen:",
      impBad: "Te datoteke ne znam prebrati. Izberi datoteko, ki je bila shranjena iz Poštevanke.",
      fileHead: "Poštevanka (akcijazavse.si) – napredek igralca:", fileHow: "Uvoz: odpri igro na www.akcijazavse.si, pri prostem mestu tapni »Uvozi napredek« in izberi to datoteko.",
    },
    en: {
      app: "Times Tables", level: "Unit", ideaBy: "Based on the school workbook",
      tLearn: "LEARN", tMul: "MULTIPLY", tFac: "FACTOR", tDiv: "DIVIDE",
      nLearn: "Meet the table", nMul: "Multiplication", nFac: "Missing factor", nDiv: "Division",
      dLearn: "Watch the table grow, step by step. No timer.",
      dMul: "How much is it? A faster answer earns more stars.",
      dFac: "Which number is missing? A faster answer earns more stars.",
      dDiv: "Divide — the times table helps. A faster answer earns more stars.",
      mixDesc: "All the tables from the title, mixed up.",
      next: "Next ›", done: "Done ✓", again: "↻ Again", nextTask: "Next task ›", toChapter: "Back to chapter", toPath: "To the path",
      bravo: ["Bravo!", "Great!", "Super!", "That's it!", "Correct!"], slowOk: "Right — but time ran out.", right: "The right answer:",
      skip: "Don't know ⏭", go: "Start ▶", ready: "Get ready!",
      readyNote: "For gold stars you must be fast on almost every sum (one slip is allowed). You can think longer, but you get fewer stars.",
      upTo: "up to", sec: "s", late: "after time runs out", times: " times", multiples: "Multiples of",
      res3: "Excellent! Gold stars!", res3s: "Almost! For gold you need to be a little faster.", res12: "Good! For gold stars you need to be faster.",
      resErr: "Good! For gold stars you can make one mistake at most.", res0: "Practice makes perfect. Try again!", resLearn: "Now you know this table!", resRight: "correct", resFast: "lightning fast",
      newBadge: "New badge!", badges: "Badges", badgeLocked: "Finish every chapter for the badge", badgeSilver: "Silver badge! Gold is waiting.", badgeGold: "Gold badge!",
      lvlNeed: "Finish every chapter of the unit (gold: all with gold stars).",
      settings: "Settings", optSlow: "🐢 More time to think (slower countdown)", optNote: "Normally you have 5 seconds for three stars (6 for missing factor and division). With more time everything is about half as long again.",
      reset: "Erase progress", resetQ: "Really erase all progress?",
      stars: "stars", days: "days in a row",
      who: "Who's playing?", howto: "📖 How to play", slotsSub: "Each player has their own progress, saved on this device.", newPlayer: "New player", slotFree: "Free slot", play: "Play ▶",
      player: "Player", nameQ: "What's your name?", pickAv: "Pick your animal:", start: "Start ▶", delQ: "Really delete this player and all their progress?", switchP: "Switch player",
      expBtn: "Download or share progress", expT: "Transfer progress", expShare: "📤 Share (e-mail, message …)", expSave: "💾 Save to this device",
      expNote: "You get the file <b>{f}</b> with this player's progress. On the other device open Times Tables, tap <b>Import progress</b> on a free slot and pick this file. The progress on this device stays.",
      expSaved: "✓ The file is saved in your downloads.", expShared: "✓ Shared.", imp: "📥 Import progress", impOk: "✓ Progress imported:",
      impBad: "I cannot read this file. Pick a file that was saved from Times Tables.",
      fileHead: "Times Tables (akcijazavse.si) – progress of player:", fileHow: "Import: open the game at www.akcijazavse.si, tap \"Import progress\" on a free slot and pick this file.",
    },
  }[UI];

  /* ---------------- vsebina ---------------- */
  // Vrstni red poštevank je tak kot v delovnem zvezku: 2, 4, 10, 5, 3, 6, 8, 9, nato 7 in vse skupaj.
  // Sličica poglavja je stvar, ki jo šteješ po toliko (češnji sta 2, muca ima 4 tace, bankovec je 10 € …).
  const T = (n, e) => ({ id: "t" + n, n, e, name: { sl: "Poštevanka števila " + n, en: "The " + n + " times table" } });
  const M = (id, ns, e, sl, en) => ({ id, mix: true, ns, e, name: { sl, en } });
  const LEVELS = [
    { id: "P1", name: { sl: "Prve poštevanke", en: "First tables" }, badge: "🍒", color: "#ff8a5b",
      chapters: [T(2, "🍒"), T(4, "🐱"), T(10, "💶"), T(5, "🖐"), M("m1", [2, 4, 5, 10], "🎲", "Izziv: 2, 4, 5 in 10", "Challenge: 2, 4, 5 and 10")] },
    { id: "P2", name: { sl: "Večje poštevanke", en: "Bigger tables" }, badge: "❄️", color: "#3b9cff",
      chapters: [T(3, "🍦"), T(6, "❄️"), T(8, "🐙"), T(9, "🎳"), M("m2", [3, 6, 8, 9], "🎲", "Izziv: 3, 6, 8 in 9", "Challenge: 3, 6, 8 and 9")] },
    { id: "P3", name: { sl: "Mojster poštevanke", en: "Table master" }, badge: "👑", color: "#8e6bf0",
      chapters: [T(7, "🌈"), M("m3", [6, 7, 8, 9], "🔥", "Najtežje: 6, 7, 8 in 9", "The hardest: 6, 7, 8 and 9"),
        M("m4", [2, 3, 4, 5, 6, 7, 8, 9, 10], "👑", "Cela poštevanka", "All the tables")] },
  ];

  /* ---------------- stanje ---------------- */
  // Trije shranjevalni sloti (igralci) na eni napravi; vsak ima svoj napredek.
  const KEY = "azv-po-slots", NSLOTS = 3;
  const AVATARS = ["🦊", "🐼", "🦁", "🐸", "🐙", "🦄", "🐯", "🐧"];
  const fresh = (name, av) => ({ name: name || "", av: av || AVATARS[0], tasks: {}, streak: { d: "", c: 0 }, solved: 0, flash: 0, badges: {}, opts: { slow: false }, level: 0 });
  const book = { v: 1, slots: [] };
  for (let i = 0; i < NSLOTS; i++) book.slots.push(null);
  try {
    const b = JSON.parse(store.get(KEY));
    if (b && Array.isArray(b.slots)) for (let i = 0; i < NSLOTS; i++) {
      const o = b.slots[i];
      if (!o || typeof o.tasks !== "object") continue;
      const st = Object.assign(fresh(), o);
      if (!st.opts) st.opts = { slow: false };
      if (!st.streak) st.streak = { d: "", c: 0 };
      if (!st.badges) st.badges = {};
      if (!(st.level >= 0 && st.level < LEVELS.length)) st.level = 0;
      book.slots[i] = st;
    }
  } catch (e) {}
  let state = fresh();   // trenutni igralec = book.slots[cur]
  const slotName = (st, i) => st.name || S.player + " " + (i + 1);
  const save = () => { if (!COVER) store.set(KEY, JSON.stringify(book)); };

  const TYPES = ["learn", "mul", "fac", "div"];
  const taskTypes = (ch) => (ch.mix ? ["mul", "fac", "div"] : TYPES);
  // s: 0 = ni opravljeno, 1–3 = sive zvezdice, 4 = tri zlate
  const GOLD = 4;
  const tStars = (ch, type) => (state.tasks[ch.id + "." + type] || {}).s || 0;
  function chInfo(ch) {
    const types = taskTypes(ch);
    let done = 0, gold = 0;
    types.forEach((t) => { const s = tStars(ch, t); if (s > 0) done++; if (s >= GOLD) gold++; });
    return { done, total: types.length, complete: done === types.length, gold: gold === types.length };
  }
  function levelState(L) {
    const inf = L.chapters.map(chInfo);
    if (!inf.every((i) => i.complete)) return "none";
    return inf.every((i) => i.gold) ? "gold" : "silver";
  }
  function totals() {
    let stars = 0, done = 0, gold = 0;
    LEVELS.forEach((L) => L.chapters.forEach((ch) => taskTypes(ch).forEach((t) => {
      const s = tStars(ch, t); if (s > 0) done++;
      if (t !== "learn") { stars += Math.min(s, 3); if (s >= GOLD) gold++; }
    })));
    return { stars, done, gold };
  }
  const ACH = [
    { id: "first", e: "🐣", name: { sl: "Prvi koraki", en: "First steps" }, d: { sl: "Opravi prvo nalogo", en: "Finish your first task" }, ok: (t) => t.done >= 1 },
    { id: "calc100", e: "🧮", name: { sl: "Računar", en: "Calculator" }, d: { sl: "Pravilno reši 100 računov", en: "Solve 100 sums correctly" }, ok: () => state.solved >= 100 },
    { id: "calc500", e: "🧠", name: { sl: "Računski mojster", en: "Sum master" }, d: { sl: "Pravilno reši 500 računov", en: "Solve 500 sums correctly" }, ok: () => state.solved >= 500 },
    { id: "flash", e: "⚡", name: { sl: "Blisk", en: "Lightning" }, d: { sl: "V eni nalogi reši vse račune za tri zvezdice", en: "Solve every sum of a task for three stars" }, ok: () => state.flash >= 1 },
    { id: "stars30", e: "⭐", name: { sl: "Zbiralec zvezdic", en: "Star collector" }, d: { sl: "Zberi 30 zvezdic", en: "Collect 30 stars" }, ok: (t) => t.stars >= 30 },
    { id: "stars100", e: "🌟", name: { sl: "Zvezdni mojster", en: "Star master" }, d: { sl: "Zberi 100 zvezdic", en: "Collect 100 stars" }, ok: (t) => t.stars >= 100 },
    { id: "gold10", e: "🥇", name: { sl: "Zlata desetka", en: "Golden ten" }, d: { sl: "10 nalog z zlatimi zvezdicami", en: "10 tasks with gold stars" }, ok: (t) => t.gold >= 10 },
    { id: "streak3", e: "🔥", name: { sl: "Tri dni zapored", en: "Three days in a row" }, d: { sl: "Vadi tri dni zapored", en: "Practise three days in a row" }, ok: () => state.streak.c >= 3 },
    { id: "streak7", e: "🚀", name: { sl: "Cel teden", en: "A whole week" }, d: { sl: "Vadi sedem dni zapored", en: "Practise seven days in a row" }, ok: () => state.streak.c >= 7 },
  ];
  function earnedNow() {
    const t = totals(), set = {};
    ACH.forEach((a) => { if (state.badges[a.id] || a.ok(t)) set[a.id] = 1; });
    LEVELS.forEach((L) => { const st = levelState(L); if (st !== "none") set[L.id + ":silver"] = 1; if (st === "gold") set[L.id + ":gold"] = 1; });
    return set;
  }
  function badgeCount() {
    const e = earnedNow();
    return Object.keys(e).filter((k) => !(k.indexOf(":silver") > 0 && e[k.replace("silver", "gold")])).length;
  }
  const dayStr = (d) => d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  function bumpStreak() {
    const now = new Date(), today = dayStr(now);
    if (state.streak.d === today) return;
    const y = new Date(now); y.setDate(y.getDate() - 1);
    state.streak = { d: today, c: state.streak.d === dayStr(y) ? state.streak.c + 1 : 1 };
  }
  function liveStreak() {
    const now = new Date(), y = new Date(now); y.setDate(y.getDate() - 1);
    return state.streak.d === dayStr(now) || state.streak.d === dayStr(y) ? state.streak.c : 0;
  }

  let actx = null;
  function tone(f, t, d, type, vol) {
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type || "sine"; o.frequency.value = f;
    g.gain.setValueAtTime(vol || 0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + d + 0.02);
  }
  function sfx(kind) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
      const t = actx.currentTime;
      if (kind === "ok") { tone(660, t, 0.12); tone(990, t + 0.1, 0.2); }
      else if (kind === "bad") tone(190, t, 0.22, "triangle", 0.14);
      else if (kind === "win") [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.13, 0.26));
    } catch (e) {}
  }

  /* ---------------- pomožno ---------------- */
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
  function starsHtml(n, cls, gold) {
    let h = '<span class="az-stars ' + (gold ? "gold " : "") + (cls || "") + '">';
    for (let i = 0; i < 3; i++) h += '<i class="' + (i < n ? "on" : "") + '">' + (i < n ? "★" : "☆") + "</i>";
    return h + "</span>";
  }
  function medal(st, emo, size) {
    const col = st === "gold" ? ["#f5b301", "#c98a00"] : st === "silver" ? ["#c3ccd6", "#8d97a3"] : ["rgba(255,255,255,.10)", "rgba(255,255,255,.28)"];
    let pts = "";
    for (let k = 0; k < 32; k++) { const a = (k / 32) * Math.PI * 2, r = k % 2 ? 26.5 : 30; pts += (32 + Math.cos(a) * r).toFixed(1) + "," + (31 + Math.sin(a) * r).toFixed(1) + " "; }
    return '<svg class="az-medal ' + st + '" viewBox="0 0 64 82" width="' + size + '" height="' + Math.round(size * 82 / 64) + '">' +
      '<path d="M17 48 13 80 32 69 51 80 47 48z" fill="' + col[1] + '"/>' +
      '<polygon points="' + pts + '" fill="' + col[0] + '" stroke="' + col[1] + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<circle cx="32" cy="31" r="20" fill="#fffdf5" opacity="' + (st === "none" ? 0.12 : 1) + '"/>' +
      '<text x="32" y="39" text-anchor="middle" font-size="22" opacity="' + (st === "none" ? 0.45 : 1) + '">' + emo + "</text></svg>";
  }
  function confetti() {
    const box = document.createElement("div"); box.className = "az-confetti";
    const cols = ["#f5b301", "#ff8a5b", "#5bc0be", "#ef5d8f", "#8e6bf0", "#fff"];
    for (let i = 0; i < 46; i++) {
      const p = document.createElement("i");
      p.style.cssText = "left:" + Math.random() * 100 + "%;background:" + pickOne(cols) + ";animation-delay:" + (Math.random() * 0.5).toFixed(2) + "s;animation-duration:" + (1.6 + Math.random() * 1.2).toFixed(2) + "s;transform:rotate(" + Math.floor(Math.random() * 360) + "deg)";
      box.appendChild(p);
    }
    root.appendChild(box);
    setTimeout(() => box.remove(), 3200);
  }
  let cleanup = null;
  function stopAll() {
    if (cleanup) { const c = cleanup; cleanup = null; try { c(); } catch (e) {} }
  }
  const act = (e, attr) => { const el = e.target.closest("[" + attr + "]"); return el && root.contains(el) ? el.getAttribute(attr) : null; };
  const hintEl = document.getElementById("hint");   // navodila pod okvirjem: na začetnem zaslonu so že v igri
  function screen(cls, html, onclick) { if (hintEl) hintEl.style.display = cls === "az-slots" ? "none" : ""; root.className = "az " + cls + fsCls(); root.innerHTML = html; root.onclick = onclick || null; root.scrollTop = 0; }

  /* ---------------- celozaslonski način ---------------- */
  // Pravi fullscreen, kjer ga brskalnik podpira; drugače (iPhone) "psevdo": aplikacija prekrije stran.
  let fsOn = false, fsPseudo = false;
  const fsCls = () => (fsOn ? " az-fs" + (fsPseudo ? " az-pfs" : "") : "");
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const fsBtn = document.createElement("button");
  fsBtn.type = "button"; fsBtn.className = "fs-enter ghost-btn";
  fsBtn.textContent = UI === "en" ? "⛶ Full screen" : "⛶ Celozaslonsko";
  root.insertAdjacentElement("beforebegin", fsBtn);   // nad okvirjem, kot pri drugih igrah
  function setFs(on, pseudo) {
    fsOn = on; fsPseudo = on && !!pseudo;
    root.classList.toggle("az-fs", fsOn); root.classList.toggle("az-pfs", fsPseudo);
    document.body.classList.toggle("az-noscroll", fsPseudo);
    root.scrollTop = 0;
  }
  function enterFs() {
    const req = root.requestFullscreen || root.webkitRequestFullscreen;
    if (!req) return setFs(true, true);
    try { const pr = req.call(root); if (pr && pr.catch) pr.catch(() => setFs(true, true)); } catch (e) { setFs(true, true); }
  }
  function exitFs() {
    if (fsEl()) { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) {} }
    setFs(false);
  }
  ["fullscreenchange", "webkitfullscreenchange"].forEach((ev) => document.addEventListener(ev, () => {
    if (fsEl() === root) setFs(true, false); else if (!fsPseudo) setFs(false);
  }));
  fsBtn.addEventListener("click", enterFs);
  root.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("[data-fsx]")) exitFs(); });
  const fsX = '<button class="az-fsx" data-fsx="1" aria-label="exit full screen">✕</button>';

  /* ---------------- pot (sklopi in poglavja) ---------------- */
  function showPath() {
    stopAll();
    const li = state.level, L = LEVELS[li], st = levelState(L), t = totals();
    const nb = badgeCount(), who = slotName(state, Math.max(0, book.slots.indexOf(state)));
    let cards = "";
    L.chapters.forEach((ch, k) => {
      const inf = chInfo(ch), cls = inf.gold ? "gold" : inf.complete ? "done" : inf.done ? "prog" : "";
      cards += '<button class="az-card ' + cls + '" data-ch="' + k + '">' +
        '<span class="az-card-img" style="background:linear-gradient(135deg,' + L.color + ',' + L.color + 'aa 60%,#fff6)"><span>' + ch.e + "</span></span>" +
        '<span class="az-card-body"><span class="az-cat">' + esc(tx(L.name)) + " • " + (k + 1) + "</span>" +
        '<span class="az-card-title">' + esc(tx(ch.name)) + "</span>" +
        '<span class="az-card-foot">' + starsHtml(inf.complete ? 3 : 0, "", inf.gold) + '<span class="az-pill">' + inf.done + "/" + inf.total + "</span></span></span>" +
        '<span class="az-bar"><i style="width:' + Math.round((inf.done / inf.total) * 100) + '%"></i></span></button>';
    });
    cards += '<div class="az-medal-wrap">' + medal(st, L.badge, 112) + '<div class="az-medal-cap">' + (st === "gold" ? S.badgeGold : st === "silver" ? S.badgeSilver : S.badgeLocked) + "</div></div>";
    let lv = "";
    LEVELS.forEach((l, k) => { lv += '<button class="az-lv ' + (k === li ? "cur " : "") + levelState(l) + '" data-lv="' + k + '">' + (k + 1) + "</button>"; });
    screen("az-path",
      '<div class="az-top"><div class="az-stats"><button class="az-who" data-a="slots" title="' + S.switchP + '"><span>' + state.av + "</span><b>" + esc(who) + '</b></button><span title="' + S.stars + '">⭐ ' + t.stars + '</span><span title="' + S.days + '">🔥 ' + liveStreak() + "</span></div>" +
      '<div class="az-top-title">' + S.app + '</div><div class="az-top-btns"><button data-a="badges">🏅 ' + nb + '</button><button data-a="settings" aria-label="' + S.settings + '">⚙️</button>' + fsX + "</div></div>" +
      '<div class="az-lhead"><div class="az-cat">' + S.level + " " + (li + 1) + "</div><h2>" + esc(tx(L.name)) + "</h2></div>" +
      '<div class="az-row">' + cards + "</div>" +
      '<div class="az-levels"><span>' + S.level + "</span>" + lv + '</div><div class="az-idea">' + S.ideaBy + "</div>",
      (e) => {
        const ch = act(e, "data-ch"), l = act(e, "data-lv"), a = act(e, "data-a");
        if (ch != null) showChapter(L, L.chapters[+ch]);
        else if (l != null) { state.level = +l; save(); showPath(); }
        else if (a === "badges") showBadges();
        else if (a === "settings") showSettings();
        else if (a === "slots") showSlots();
      });
  }

  /* ---------------- prenos napredka na drugo napravo (izvoz / uvoz) ---------------- */
  // Napredek enega igralca gre v majhno besedilno datoteko: dve vrstici razlage in JSON.
  // Končnica je .txt, ker Android pri deljenju (Web Share) ne dovoli datotek .json.
  const XAPP = "azv-postevanka";
  function exportFile(st, i) {
    const slug = (st.name || S.player + " " + (i + 1)).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "igralec";
    const body = S.fileHead + " " + slotName(st, i) + "\n" + S.fileHow + "\n\n" +
      JSON.stringify({ app: XAPP, v: book.v, at: dayStr(new Date()), player: st }) + "\n";
    return new File([body], "postevanka-" + slug + ".txt", { type: "text/plain" });
  }
  // Uvožena datoteka je tuj vnos: prevzamemo samo znana polja in veljavne vrednosti.
  function cleanPlayer(o) {
    if (!o || typeof o !== "object" || !o.tasks || typeof o.tasks !== "object") return null;
    const int = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.floor(+v) || 0));
    const day = (d) => (typeof d === "string" && /^\d{4}-\d{1,2}-\d{1,2}$/.test(d) ? d : "");
    const has = (obj, k) => Object.prototype.hasOwnProperty.call(obj, k);
    const st = fresh(typeof o.name === "string" ? o.name.replace(/\s+/g, " ").trim().slice(0, 12) : "", AVATARS.indexOf(o.av) >= 0 ? o.av : AVATARS[0]);
    const badgeIds = ACH.map((a) => a.id);
    LEVELS.forEach((L) => {
      badgeIds.push(L.id + ":silver", L.id + ":gold");
      L.chapters.forEach((ch) => taskTypes(ch).forEach((t) => {
        const id = ch.id + "." + t, r = has(o.tasks, id) ? o.tasks[id] : null, s = r ? int(r.s, 0, GOLD) : 0;
        if (s > 0) st.tasks[id] = { s, n: int(r.n, 1, 99999) };
      }));
    });
    const bd = o.badges && typeof o.badges === "object" ? o.badges : {};
    badgeIds.forEach((k) => { if (has(bd, k) && bd[k]) st.badges[k] = day(bd[k]) || dayStr(new Date()); });
    if (o.streak && typeof o.streak === "object") st.streak = { d: day(o.streak.d), c: int(o.streak.c, 0, 99999) };
    st.solved = int(o.solved, 0, 9999999); st.flash = int(o.flash, 0, 99999);
    if (o.opts && typeof o.opts === "object") st.opts = { slow: !!o.opts.slow };
    st.level = int(o.level, 0, LEVELS.length - 1);
    return st;
  }
  function parseExport(txt) {
    try {
      const a = txt.indexOf('{"app":"' + XAPP + '"'), b = txt.lastIndexOf("}");
      return a < 0 || b < a ? null : cleanPlayer(JSON.parse(txt.slice(a, b + 1)).player);
    } catch (e) { return null; }
  }
  function pickImport(i) {
    const old = document.getElementById("az-imp-file");
    if (old) old.remove();
    const inp = document.createElement("input");
    inp.type = "file"; inp.id = "az-imp-file"; inp.accept = ".txt,.json,text/plain,application/json";
    inp.style.cssText = "position:fixed;left:-999px;top:0;opacity:0";   // iPhone odpre izbirnik samo, če je polje v dokumentu
    document.body.appendChild(inp);
    inp.addEventListener("change", () => {
      const f = inp.files && inp.files[0];
      inp.remove();
      if (!f) return;
      const done = (txt) => {
        const st = f.size > 500000 ? null : parseExport(String(txt || ""));
        if (!st || book.slots[i]) return showSlots(S.impBad, true);
        book.slots[i] = st; save();
        showSlots(S.impOk + " " + st.av + " " + slotName(st, i));
      };
      const r = new FileReader();
      r.onload = () => done(r.result); r.onerror = () => done("");
      r.readAsText(f);
    });
    inp.click();
  }
  function showExport(st, i, back) {
    stopAll();
    const file = exportFile(st, i), mine = state;
    let canShare = false;
    try { canShare = !!(navigator.share && navigator.canShare && navigator.canShare({ files: [file] })); } catch (e) {}
    state = st;   // začasno, da preštejemo zvezdice in značke tega igralca
    const stats = "⭐ " + totals().stars + " · 🏅 " + badgeCount() + " · 🔥 " + liveStreak();
    state = mine;
    const say = (m) => { const el = root.querySelector(".az-exp-msg"); if (el) el.textContent = m; };
    const download = () => {
      const url = URL.createObjectURL(file), a = document.createElement("a");
      a.href = url; a.download = file.name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      say(S.expSaved);
    };
    screen("az-export",
      '<div class="az-chead"><button class="az-back" data-a="back" aria-label="back">‹</button><div class="az-chead-t"><div class="az-cat">' + S.app + "</div><h2>" + S.expT + "</h2></div></div>" +
      '<div class="az-new az-exp"><div class="az-exp-who"><span class="az-slot-av">' + st.av + "</span><b>" + esc(slotName(st, i)) + "</b><small>" + stats + "</small></div>" +
      (canShare ? '<button class="az-btn" data-a="share">' + S.expShare + "</button>" : "") +
      '<button class="az-btn' + (canShare ? " ghost" : "") + '" data-a="save">' + S.expSave + "</button>" +
      '<p class="az-exp-msg" role="status"></p><p class="az-note">' + S.expNote.replace("{f}", esc(file.name)) + "</p></div>",
      (e) => {
        const a = act(e, "data-a");
        if (a === "back") back();
        else if (a === "save") download();
        // preklican izbor (AbortError) ni napaka; pri vsaki drugi napaki datoteko vsaj shranimo
        else if (a === "share") navigator.share({ files: [file], title: S.app }).then(() => say(S.expShared), (err) => { if (!err || err.name !== "AbortError") download(); });
      });
  }

  /* ---------------- igralci (shranjevalni sloti) ---------------- */
  // navodila (ista kot pod okvirjem igre) — na začetnem zaslonu, da se vidijo tudi v celozaslonskem načinu
  function howto() {
    const txt = window.AZV && window.AZV.t ? window.AZV.t("po_hint") : "";
    if (!txt || txt === "po_hint") return "";
    return '<div class="az-howto"><h3>' + S.howto + "</h3>" + txt.split(/<br\s*\/?>/).map((l) => "<p>" + l + "</p>").join("") + "</div>";
  }
  function showSlots(msg, bad) {
    stopAll();
    const mine = state;
    let h = "";
    book.slots.forEach((st, i) => {
      if (!st) {
        h += '<div class="az-slot empty"><button class="az-slot-new" data-new="' + i + '"><span class="az-slot-av">＋</span><b>' + S.newPlayer + "</b><small>" + S.slotFree + "</small></button>" +
          '<button class="az-slot-imp" data-imp="' + i + '">' + S.imp + "</button></div>";
        return;
      }
      state = st;   // začasno, da preštejemo zvezdice in značke tega igralca
      h += '<div class="az-slot"><button class="az-slot-main" data-slot="' + i + '"><span class="az-slot-av">' + st.av + "</span><b>" + esc(slotName(st, i)) + "</b>" +
        "<small>⭐ " + totals().stars + " · 🏅 " + badgeCount() + " · 🔥 " + liveStreak() + '</small><span class="az-btn">' + S.play + "</span></button>" +
        '<button class="az-slot-exp" data-exp="' + i + '" aria-label="' + S.expBtn + '" title="' + S.expBtn + '">📤</button>' +
        '<button class="az-slot-del" data-del="' + i + '" aria-label="delete">🗑</button></div>';
    });
    state = mine;
    screen("az-slots",
      '<div class="az-slots-head">' + fsX + "<h2>" + S.who + '</h2><div class="az-cat">' + S.slotsSub + "</div></div>" +
      (msg ? '<div class="az-msg' + (bad ? " bad" : "") + '" role="status">' + esc(msg) + "</div>" : "") + '<div class="az-slots-row">' + h + "</div>" + howto() + '<div class="az-idea">' + S.ideaBy + "</div>",
      (e) => {
        const sl = act(e, "data-slot"), nw = act(e, "data-new"), del = act(e, "data-del"), ex = act(e, "data-exp"), im = act(e, "data-imp");
        if (ex != null) showExport(book.slots[+ex], +ex, showSlots.bind(null, "", false));
        else if (im != null) pickImport(+im);
        else if (del != null) { if (window.confirm(S.delQ)) { if (book.slots[+del] === state) state = fresh(); book.slots[+del] = null; save(); showSlots(); } }
        else if (sl != null) { state = book.slots[+sl]; showPath(); }
        else if (nw != null) showNewSlot(+nw);
      });
  }
  function showNewSlot(i) {
    let av = AVATARS[i % AVATARS.length];
    const create = () => {
      const inp = root.querySelector("#az-name");
      book.slots[i] = fresh(inp ? inp.value.replace(/\s+/g, " ").trim().slice(0, 12) : "", av);
      state = book.slots[i]; save(); showPath();
    };
    let avs = "";
    AVATARS.forEach((a) => { avs += '<button class="az-av' + (a === av ? " cur" : "") + '" data-av="' + a + '">' + a + "</button>"; });
    screen("az-newslot",
      '<div class="az-chead"><button class="az-back" data-a="back" aria-label="back">‹</button><div class="az-chead-t"><div class="az-cat">' + S.player + " " + (i + 1) + "</div><h2>" + S.newPlayer + "</h2></div></div>" +
      '<div class="az-new"><label for="az-name">' + S.nameQ + '</label><input id="az-name" type="text" maxlength="12" autocomplete="off" autocapitalize="words" placeholder="' + S.player + " " + (i + 1) + '">' +
      "<label>" + S.pickAv + '</label><div class="az-avs">' + avs + '</div><button class="az-btn" data-a="create">' + S.start + "</button></div>",
      (e) => {
        const a = act(e, "data-a"), v = act(e, "data-av");
        if (v) { av = v; root.querySelectorAll(".az-av").forEach((b) => b.classList.toggle("cur", b.getAttribute("data-av") === v)); }
        else if (a === "create") create();
        else if (a === "back") showSlots();
      });
    const inp = root.querySelector("#az-name");
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") create(); });
  }

  const TMETA = {
    learn: { tag: S.tLearn, name: S.nLearn, desc: S.dLearn, e: "👀", bg: "linear-gradient(135deg,#35c48b,#7ddf9e)" },
    mul: { tag: S.tMul, name: S.nMul, desc: S.dMul, e: "✖️", bg: "linear-gradient(135deg,#3b9cff,#7fd0ff)" },
    fac: { tag: S.tFac, name: S.nFac, desc: S.dFac, e: "❓", bg: "linear-gradient(135deg,#ff9d4d,#ffcf70)" },
    div: { tag: S.tDiv, name: S.nDiv, desc: S.dDiv, e: "➗", bg: "linear-gradient(135deg,#ef5d8f,#ff9bb8)" },
  };
  function showChapter(L, ch) {
    stopAll();
    const inf = chInfo(ch);
    let cards = "";
    taskTypes(ch).forEach((type) => {
      const m = TMETA[type], s = tStars(ch, type), cls = s >= GOLD ? (type === "learn" ? "seen" : "gold") : s > 0 ? "done" : "";
      cards += '<button class="az-card az-task ' + cls + '" data-task="' + type + '">' +
        '<span class="az-card-img" style="background:' + m.bg + '"><span>' + m.e + "</span></span>" +
        '<span class="az-card-body"><span class="az-cat">' + m.tag + '</span><span class="az-card-title">' + m.name + "</span>" +
        '<span class="az-card-desc">' + (ch.mix ? S.mixDesc + " " : "") + m.desc + "</span>" +
        '<span class="az-card-foot">' + (type === "learn" ? "<span></span>" : starsHtml(Math.min(s, 3), "", s >= GOLD)) + (s > 0 ? '<span class="az-check">✓</span>' : "") + "</span></span>" +
        '<span class="az-bar"><i style="width:' + (s > 0 ? 100 : 0) + '%"></i></span></button>';
    });
    screen("az-chapter",
      '<div class="az-chead"><button class="az-back" data-a="back" aria-label="back">‹</button><div class="az-chead-t"><div class="az-cat">' + esc(tx(L.name)) + "</div><h2>" + ch.e + " " + esc(tx(ch.name)) + "</h2></div>" +
      '<span class="az-pill big ' + (inf.gold ? "gold" : inf.complete ? "done" : inf.done ? "prog" : "") + '">' + inf.done + "/" + inf.total + "</span></div>" +
      '<div class="az-row">' + cards + "</div>",
      (e) => {
        const t = act(e, "data-task");
        if (t) startTask(L, ch, t); else if (act(e, "data-a") === "back") showPath();
      });
  }

  /* ---------------- računi ---------------- */
  // Račun je seznam delov; null je okence, v katero vpišeš odgovor (ans).
  function makeQ(type, a, n, flip) {
    const c = a * n;
    if (type === "mul") return { p: flip ? [n, "·", a, "=", null] : [a, "·", n, "=", null], ans: c };
    if (type === "fac") return { p: flip ? [n, "·", null, "=", c] : [null, "·", n, "=", c], ans: a };
    return { p: [c, ":", n, "=", null], ans: a };
  }
  function makeItems(ch, type) {
    if (!ch.mix) {   // ena poštevanka: vseh deset računov, pomešano; vsak tretji z zamenjanima faktorjema
      return shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).map((a, k) => makeQ(type, a, ch.n, k % 3 === 2));
    }
    const all = [];
    ch.ns.forEach((n) => { for (let a = 2; a <= 10; a++) all.push([a, n]); });
    return shuffle(all).slice(0, 12).map((x) => makeQ(type, x[0], x[1], Math.random() < 0.5));
  }
  const eqHtml = (q, fill, cls) => q.p.map((x) => (x === null
    ? '<span class="po-box ' + (cls || (fill ? "" : "empty")) + '">' + (fill || "?") + "</span>"
    : "<span>" + x + "</span>")).join("");
  const eqText = (q) => q.p.map((x) => (x === null ? q.ans : x)).join(" ");

  /* ---------------- naloge ---------------- */
  // Čas za tri, dve in eno zvezdico (sekunde); pri faktorju in deljenju sekundo več.
  const LIMITS = { mul: [5, 9, 14], fac: [6, 10, 15], div: [6, 10, 15] };
  const CREDIT = [0.25, 0.45, 0.7, 1];   // delež točke za 0, 1, 2 ali 3 zvezdice pri pravilnem odgovoru
  const limits = (type) => LIMITS[type].map((s) => Math.round(s * (state.opts.slow ? 1.5 : 1)));
  const miniStars = (n) => "★★★".slice(0, n) + "<i>" + "★★★".slice(n) + "</i>";

  function startTask(L, ch, type) {
    stopAll();
    const ctx = { L, ch, type };
    if (type === "learn") runLearn(ctx); else showReady(ctx);
  }
  const tHead = (i, n) => '<div class="az-thead"><button class="az-back" data-a="quit" aria-label="quit">✕</button><div class="az-prog"><i style="width:' + Math.round((i / n) * 100) + '%"></i></div><span class="az-count">' + Math.min(i + 1, n) + "/" + n + "</span></div>";

  function runLearn(ctx) {
    const n = ctx.ch.n;
    let k = 1;
    const draw = () => {
      const last = k === 10;
      let groups = "", mult = "";
      for (let g = 1; g <= k; g++) groups += '<span class="po-grp"><em>' + ctx.ch.e + "</em>" + "<i></i>".repeat(n) + "</span>";
      for (let m = 1; m <= 10; m++) mult += '<span class="' + (m === k ? "cur" : m < k ? "on" : "") + '">' + m * n + "</span>";
      const add = k === 1 ? String(n) : k <= 5 ? Array(k).fill(n).join(" + ") + " = " + k * n : k + S.times + " " + n + " = " + k * n;
      screen("az-task", tHead(k - 1, 10) +
        '<div class="po-learn"><div class="po-eq sm"><span>' + k + "</span><span>·</span><span>" + n + "</span><span>=</span><b>" + k * n + "</b></div>" +
        '<div class="po-add">' + add + '</div><div class="po-groups">' + groups + "</div>" +
        '<div class="az-cat">' + S.multiples + " " + n + '</div><div class="po-mult">' + mult + "</div>" +
        '<div class="az-actions"><button class="az-round" data-a="prev"' + (k > 1 ? "" : " disabled") + '>‹</button><button class="az-btn" data-a="next">' + (last ? S.done : S.next) + "</button></div></div>",
        (e) => {
          const a = act(e, "data-a");
          if (a === "prev" && k > 1) { k--; draw(); }
          else if (a === "next") { if (last) finishTask(ctx, 1); else { k++; draw(); } }
          else if (a === "quit") showChapter(ctx.L, ctx.ch);
        });
    };
    draw();
  }

  // Zaslon pred nalogo: odštevalnik steče šele, ko je igralec pripravljen.
  function showReady(ctx) {
    const m = TMETA[ctx.type], T = limits(ctx.type);
    const go = () => { stopAll(); ctx.items = makeItems(ctx.ch, ctx.type); runDrill(ctx); };
    const onKey = (e) => { if (e.key === "Enter") { e.preventDefault(); go(); } };
    document.addEventListener("keydown", onKey);
    cleanup = () => document.removeEventListener("keydown", onKey);
    screen("az-task",
      '<div class="az-thead"><button class="az-back" data-a="quit" aria-label="quit">✕</button><div class="az-chead-t"><div class="az-cat">' + ctx.ch.e + " " + esc(tx(ctx.ch.name)) + "</div></div></div>" +
      '<div class="az-ex po-ready"><div class="po-ready-ico">' + m.e + "</div><h2>" + m.name + "</h2>" +
      '<div class="po-legend"><span><b>' + miniStars(3) + "</b>" + S.upTo + " " + T[0] + " " + S.sec + "</span><span><b>" + miniStars(2) + "</b>" + S.upTo + " " + T[1] + " " + S.sec + "</span>" +
      "<span><b>" + miniStars(1) + "</b>" + S.upTo + " " + T[2] + " " + S.sec + "</span><span><b>" + miniStars(0) + "</b>" + S.late + "</span></div>" +
      '<p class="az-note">' + S.readyNote + '</p><button class="az-btn" data-a="go">' + S.go + "</button></div>",
      (e) => {
        const a = act(e, "data-a");
        if (a === "go") go(); else if (a === "quit") { stopAll(); showChapter(ctx.L, ctx.ch); }
      });
  }

  function runDrill(ctx) {
    const qs = ctx.items, n = qs.length, T = limits(ctx.type).map((s) => s * 1000);
    let i = 0, sum = 0, right = 0, fast = 0, typed = "", t0 = 0, locked = false, raf = 0, timer = 0;
    let elBar, elFill, elStars, elSec, elBox, elFb, shown = -1;
    const starsAt = (ms) => (ms <= T[0] ? 3 : ms <= T[1] ? 2 : ms <= T[2] ? 1 : 0);
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[0-9]$/.test(e.key)) { e.preventDefault(); press(e.key); }
      else if (e.key === "Backspace") { e.preventDefault(); press("del"); }
    };
    document.addEventListener("keydown", onKey);
    cleanup = () => { document.removeEventListener("keydown", onKey); cancelAnimationFrame(raf); clearTimeout(timer); };

    function tick() {
      const ms = performance.now() - t0, st = starsAt(ms);
      elFill.style.width = Math.max(0, 100 - (ms / T[2]) * 100) + "%";
      if (st !== shown) { shown = st; elStars.innerHTML = miniStars(st); elBar.className = "po-tbar s" + st; }
      // odštevalnik kaže sekunde do naslednje izgubljene zvezdice
      const sec = st ? String(Math.ceil((T[3 - st] - ms) / 1000)) : "0";
      if (elSec.textContent !== sec) elSec.textContent = sec;
      if (st) raf = requestAnimationFrame(tick);
    }
    function draw() {
      const q = qs[i];
      let pad = "";
      [1, 2, 3, 4, 5, 6, 7, 8, 9].forEach((d) => { pad += '<button data-k="' + d + '">' + d + "</button>"; });
      pad += '<button class="alt" data-k="del" aria-label="delete">⌫</button><button data-k="0">0</button><button class="alt sm" data-k="skip">' + S.skip + "</button>";
      typed = ""; locked = false; shown = -1;
      screen("az-task po-drill", tHead(i, n) +
        '<div class="po-mid"><div class="po-timer"><span class="po-tstars"></span><div class="po-tbar"><i></i>' +
        '<b style="left:' + (100 - (T[0] / T[2]) * 100) + '%"></b><b style="left:' + (100 - (T[1] / T[2]) * 100) + '%"></b></div><span class="po-tsec"></span></div>' +
        '<div class="po-eq">' + eqHtml(q) + '</div><div class="po-fb"></div></div><div class="po-pad">' + pad + "</div>",
        (e) => {
          const k = act(e, "data-k");
          if (k) press(k); else if (act(e, "data-a") === "quit") { stopAll(); showChapter(ctx.L, ctx.ch); }
        });
      elBar = root.querySelector(".po-tbar"); elFill = elBar.querySelector("i"); elStars = root.querySelector(".po-tstars");
      elSec = root.querySelector(".po-tsec"); elBox = root.querySelector(".po-box"); elFb = root.querySelector(".po-fb");
      t0 = performance.now(); tick();
    }
    function press(k) {
      if (locked) return;
      const ans = String(qs[i].ans);
      if (k === "skip") return answer(false);
      if (k === "del") typed = typed.slice(0, -1); else typed += k;
      elBox.textContent = typed || "?"; elBox.classList.toggle("empty", !typed);
      // preverimo sproti: pravilen vnos takoj velja; napačen, ko je vpisanih toliko števk, kot jih ima rezultat
      if (typed === ans) answer(true); else if (typed.length >= ans.length) answer(false);
    }
    function answer(ok) {
      const q = qs[i], st = ok ? starsAt(performance.now() - t0) : 0;
      locked = true; cancelAnimationFrame(raf);
      if (ok) {
        sum += CREDIT[st]; right++; if (st === 3) fast++;
        state.solved = (state.solved || 0) + 1; save();
        elBox.className = "po-box ok";
        elFb.className = "po-fb"; elFb.innerHTML = st ? '<span class="po-got">' + miniStars(st) + "</span> " + pickOne(S.bravo) : S.slowOk;
        sfx("ok");
      } else {
        elBox.textContent = q.ans; elBox.className = "po-box bad";
        elFb.className = "po-fb bad"; elFb.textContent = "✗ " + S.right + " " + eqText(q);
        elStars.innerHTML = miniStars(0);
        sfx("bad");
      }
      timer = setTimeout(() => {
        i++;
        if (i < n) draw(); else { ctx.info = { right, fast, n }; finishTask(ctx, sum / n); }
      }, ok ? 700 : 2300);
    }
    draw();
  }

  /* ---------------- konec naloge ---------------- */
  function finishTask(ctx, ratio) {
    stopAll();
    const learn = ctx.type === "learn";
    // ratio = povprečje točk na račun (hitrost šteje); zlato: skoraj vse prav in hitro
    const stars = learn || ratio >= 0.9 ? GOLD : ratio >= 0.75 ? 3 : ratio >= 0.5 ? 2 : ratio >= 0.25 ? 1 : 0;
    const before = earnedNow(), id = ctx.ch.id + "." + ctx.type, prev = state.tasks[id] || { s: 0, n: 0 };
    state.tasks[id] = { s: Math.max(prev.s, stars), n: (prev.n || 0) + 1 };
    if (ctx.info && ctx.info.fast === ctx.info.n) state.flash = (state.flash || 0) + 1;   // vse za tri zvezdice
    bumpStreak();
    const after = earnedNow();
    let fresh = Object.keys(after).filter((k) => !before[k]);
    fresh = fresh.filter((k) => !(k.indexOf(":silver") > 0 && fresh.indexOf(k.replace("silver", "gold")) >= 0));
    fresh.forEach((k) => { state.badges[k] = dayStr(new Date()); });
    save();

    const types = taskTypes(ctx.ch), ni = types.indexOf(ctx.type) + 1;
    let bh = "";
    fresh.forEach((k) => {
      const p = k.split(":"), L = LEVELS.find((l) => l.id === p[0]), a = ACH.find((x) => x.id === k);
      bh += '<div class="az-newbadge">' + medal(L ? p[1] : "gold", L ? L.badge : a.e, 84) + "<div><b>" + S.newBadge + "</b><br>" + esc(L ? tx(L.name) : tx(a.name)) + "</div></div>";
    });
    screen("az-result",
      '<div class="az-res">' + (learn ? '<div class="az-res-big">✅</div>' : starsHtml(Math.min(stars, 3), "huge", stars >= GOLD)) +
      "<h2>" + (learn ? S.resLearn : stars >= GOLD ? S.res3 : stars === 0 ? S.res0 : ctx.info && ctx.info.n - ctx.info.right > 1 ? S.resErr : stars === 3 ? S.res3s : S.res12) + "</h2>" +
      '<div class="az-res-sub">' + ctx.ch.e + " " + esc(tx(ctx.ch.name)) + " · " + TMETA[ctx.type].name + "</div>" +
      (ctx.info ? '<div class="po-res-info">✓ ' + ctx.info.right + "/" + ctx.info.n + " " + S.resRight + " · ⚡ " + ctx.info.fast + " " + S.resFast + "</div>" : "") + bh +
      '<div class="az-res-btns">' + (learn || stars >= GOLD ? "" : '<button class="az-btn ghost" data-a="again">' + S.again + "</button>") +
      (ni < types.length ? '<button class="az-btn" data-a="nexttask">' + S.nextTask + "</button>" : '<button class="az-btn" data-a="path">' + S.toPath + "</button>") +
      '</div><button class="az-link" data-a="chapter">' + S.toChapter + "</button></div>",
      (e) => {
        const a = act(e, "data-a");
        if (a === "again") startTask(ctx.L, ctx.ch, ctx.type);
        else if (a === "nexttask") startTask(ctx.L, ctx.ch, types[ni]);
        else if (a === "chapter") showChapter(ctx.L, ctx.ch);
        else if (a === "path") showPath();
      });
    if (stars >= GOLD || fresh.length) { sfx("win"); confetti(); } else if (stars > 0) sfx("ok");
  }

  /* ---------------- značke in nastavitve ---------------- */
  function showBadges() {
    stopAll();
    const t = totals();
    let h = "";
    LEVELS.forEach((L, k) => {
      const st = levelState(L);
      h += '<div class="az-badge ' + st + '">' + medal(st, L.badge, 72) + "<b>" + S.level + " " + (k + 1) + ": " + esc(tx(L.name)) + "</b><small>" + (st === "gold" ? S.badgeGold : st === "silver" ? S.badgeSilver : S.lvlNeed) + "</small></div>";
    });
    ACH.forEach((a) => {
      const ok = !!state.badges[a.id] || a.ok(t);
      h += '<div class="az-badge ' + (ok ? "gold" : "none") + '">' + medal(ok ? "gold" : "none", a.e, 72) + "<b>" + esc(tx(a.name)) + "</b><small>" + esc(tx(a.d)) + "</small></div>";
    });
    screen("az-badges",
      '<div class="az-chead"><button class="az-back" data-a="back" aria-label="back">‹</button><div class="az-chead-t"><div class="az-cat">⭐ ' + t.stars + " " + S.stars + " · 🔥 " + liveStreak() + " " + S.days + "</div><h2>🏅 " + S.badges + "</h2></div></div>" +
      '<div class="az-badge-grid">' + h + "</div>",
      (e) => { if (act(e, "data-a") === "back") showPath(); });
  }
  function showSettings() {
    stopAll();
    const row = (k, label, dis) => '<label class="az-opt-row"><input type="checkbox" data-opt="' + k + '"' + (state.opts[k] || dis ? " checked" : "") + (dis ? " disabled" : "") + "><span>" + label + "</span></label>";
    screen("az-settings",
      '<div class="az-chead"><button class="az-back" data-a="back" aria-label="back">‹</button><div class="az-chead-t"><div class="az-cat">' + S.app + "</div><h2>⚙️ " + S.settings + "</h2></div></div>" +
      '<div class="az-set">' + row("slow", S.optSlow) +
      '<p class="az-note">' + S.optNote + '</p><button class="az-btn ghost" data-a="export">📤 ' + S.expBtn + '</button><button class="az-btn ghost danger" data-a="reset">' + S.reset + "</button></div>",
      (e) => {
        const a = act(e, "data-a"), o = e.target.getAttribute && e.target.getAttribute("data-opt");
        if (o) { state.opts[o] = e.target.checked; save(); }
        else if (a === "back") showPath();
        else if (a === "export") showExport(state, Math.max(0, book.slots.indexOf(state)), showSettings);
        else if (a === "reset" && window.confirm(S.resetQ)) { state.tasks = {}; state.badges = {}; state.solved = 0; state.flash = 0; state.streak = { d: "", c: 0 }; save(); showPath(); }
      });
  }

  /* ---------------- zagon ---------------- */
  if (COVER) {   // plakat za naslovnico (zgoraj levo ostane prostor za značko "Igra")
    root.style.cssText = "position:fixed;left:0;top:0;z-index:9999;width:900px;max-width:none;height:540px;min-height:0;border:0;border-radius:0;box-shadow:none";
    screen("az-cv",
      '<span class="az-cv-chalk" style="left:300px;top:30px;transform:rotate(4deg)">2 4 6 8</span>' +
      '<span class="az-cv-chalk" style="left:50px;top:440px;transform:rotate(-4deg)">5 10 15 20</span>' +
      '<div class="po-cv-eq">' + eqHtml({ p: [6, "·", 4, "=", null], ans: 24 }, "24", "ok") + "</div>" +
      '<div class="po-cv-timer"><span class="po-tstars">' + miniStars(3) + '</span><div class="po-tbar s3"><i style="width:72%"></i></div><span class="po-tsec">4</span></div>' +
      '<div class="az-cv-right">' + starsHtml(3, "huge", true) + medal("gold", "👑", 150) + "</div>");
  } else showSlots();
})();
