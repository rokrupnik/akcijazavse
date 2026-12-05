/* ===========================================================
   NEMŠKI ZVEZEK — učenje nemščine z govorjenjem
   Ideja: Jakob. Ogrodje je isto kot pri Angleškem zvezku.
   Besedišče: preproste besede iz stripov (pes, mačka, policist, mesto, junak …)
   in kratke povedi za vsak dan.
   - poglavja → naloge → zvezdice: 1, 2 ali 3 sive (delno) in 3 zlate (vse prav, dovoljen en spodrsljaj)
   - pri samostalnikih je dodatna naloga "der, die ali das?"
   - ko opraviš sklop, dobiš značko (srebrno ali zlato)
   - govor preverja brskalnikovo prepoznavanje govora (Web Speech API, de-DE);
     kjer ga ni, oceni starš (posnetek + gumba ✓ / ✗)
   Napredek se shrani v brskalnik (localStorage), v tri ločene slote (igralce).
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
      app: "Nemški zvezek", level: "Sklop", ideaBy: "Ideja: Jakob",
      tLearn: "SPOZNAJ", tQuiz: "POSLUŠAJ", tArt: "ČLEN", tRepeat: "PONOVI", tSay: "POVEJ",
      nLearn: "Spoznaj besede", nQuiz: "Poslušaj in izberi", nArt: "der, die ali das?", nRepeat: "Ponovi na glas", nSay: "Povej po nemško",
      dLearn: "Oglej si sličice in poslušaj, kako se reče po nemško.",
      dQuiz: "Slišiš nemško — tapni pravo sličico.",
      dArt: "Vsaka nemška stvar ima svoj člen. Tapni pravega!",
      dRepeat: "Poslušaj in ponovi v mikrofon. Za zlate zvezdice imaš lahko največ en spodrsljaj.",
      dSay: "Vidiš slovensko — povej po nemško. Brez pomoči!",
      mixName: "Veliki izziv", mixDesc: "Vse iz tega sklopa, pomešano.",
      next: "Naprej ›", prev: "‹", done: "Konec ✓", again: "↻ Še enkrat", nextTask: "Naslednja naloga ›", toChapter: "Nazaj na poglavje", toPath: "Na pot",
      whatHear: "Kaj slišiš?", artQ: "Kateri člen spada zraven?", tapMic: "Tapni mikrofon in povej na glas.", listening: "Poslušam … povej zdaj!",
      heard: "Slišal sem:", tryAgain: "Poskusi še enkrat.", almost: "Skoraj! Poskusi še enkrat.", noHear: "Nisem te slišal. Tapni mikrofon in povej glasneje.",
      netErr: "Prepoznavanje govora potrebuje internet. Poskusi znova.", bravo: ["Bravo!", "Odlično!", "Super!", "Tako je!", "Prav!"],
      answer: "Pravilno se reče:", skip: "Preskoči ⏭", hint: "💡 Namig", sayName: "(povej še svoje ime)",
      micBlocked: "Mikrofon ni dovoljen. Dovoli ga v brskalniku ali preklopi na ocenjevanje starša.", useParent: "Oceni naj starš",
      recording: "Snemam … tapni še enkrat za konec.", judge: "Je bilo prav?", yes: "✓ Prav", no: "✗ Še ne", noMic: "Mikrofona ni mogoče uporabiti.",
      parentTip: "Povej na glas. Starš oceni, ali je bilo prav. 🎤 te posname, da se slišiš.",
      res3: "Odlično! Zlate zvezdice!", res3s: "Skoraj! Za zlate zvezdice imaš lahko največ en spodrsljaj.", res12: "Dobro! Za zlate zvezdice imaš lahko največ en spodrsljaj.",
      tipSay: "Lahko poveš tudi:", tipGen: "Lahko poveš tudi po nemško:", res0: "Vaja dela mojstra. Poskusi še enkrat!", resLearn: "Zdaj poznaš te besede!",
      newBadge: "Nova značka!", badges: "Značke", badgeLocked: "Opravi vsa poglavja za značko", badgeSilver: "Srebrna značka! Zlata te čaka.", badgeGold: "Zlata značka!",
      lvlBadge: "Značka sklopa", lvlNeed: "Opravi vsa poglavja sklopa (zlata: vse z zlatimi zvezdicami).",
      settings: "Nastavitve", optParent: "Ocenjuje starš (brez prepoznavanja govora)", optSlow: "Počasnejši govor", reset: "Izbriši napredek", resetQ: "Res izbrišem ves napredek?",
      srYes: "Prepoznavanje govora: na voljo ✓", srNo: "Prepoznavanje govora v tem brskalniku ni na voljo (uporabi Chrome ali Safari). Ocenjuje starš.",
      noVoice: "Ta naprava nima nemškega glasu, zato izgovorjava morda ne bo prava.",
      close: "Zapri", stars: "zvezdic", days: "dni zapored",
      who: "Kdo igra?", howto: "📖 Navodila", slotsSub: "Vsak igralec ima svoj napredek, shranjen na tej napravi.", newPlayer: "Nov igralec", slotFree: "Prosto mesto", play: "Igraj ▶",
      player: "Igralec", nameQ: "Kako ti je ime?", pickAv: "Izberi svojo žival:", start: "Začni ▶", delQ: "Res izbrišem tega igralca in ves njegov napredek?", switchP: "Zamenjaj igralca",
      expBtn: "Prenesi ali deli napredek", expT: "Prenesi napredek", expShare: "📤 Deli (e-pošta, sporočilo …)", expSave: "💾 Shrani na to napravo",
      expNote: "Dobiš datoteko <b>{f}</b> z napredkom tega igralca. Na drugi napravi odpri Nemški zvezek, pri prostem mestu tapni <b>Uvozi napredek</b> in izberi to datoteko. Napredek na tej napravi ostane.",
      expSaved: "✓ Datoteka je shranjena med prenose.", expShared: "✓ Deljeno.", imp: "📥 Uvozi napredek", impOk: "✓ Napredek je uvožen:",
      impBad: "Te datoteke ne znam prebrati. Izberi datoteko, ki je bila shranjena iz Nemškega zvezka.",
      fileHead: "Nemški zvezek (akcijazavse.si) – napredek igralca:", fileHow: "Uvoz: odpri igro na www.akcijazavse.si, pri prostem mestu tapni »Uvozi napredek« in izberi to datoteko.",
    },
    en: {
      app: "German Notebook", level: "Unit", ideaBy: "Idea: Jakob",
      tLearn: "LEARN", tQuiz: "LISTEN", tArt: "ARTICLE", tRepeat: "REPEAT", tSay: "SAY",
      nLearn: "Meet the words", nQuiz: "Listen and pick", nArt: "der, die or das?", nRepeat: "Repeat out loud", nSay: "Say it in German",
      dLearn: "Look at the pictures and listen to the German.",
      dQuiz: "You hear German — tap the right picture.",
      dArt: "Every German thing has its own article. Tap the right one!",
      dRepeat: "Listen and repeat into the microphone. For gold stars you can slip only once.",
      dSay: "You see Slovenian — say it in German. No help!",
      mixName: "Big challenge", mixDesc: "Everything from this unit, mixed up.",
      next: "Next ›", prev: "‹", done: "Done ✓", again: "↻ Again", nextTask: "Next task ›", toChapter: "Back to chapter", toPath: "To the path",
      whatHear: "What do you hear?", artQ: "Which article goes with it?", tapMic: "Tap the microphone and say it out loud.", listening: "Listening … speak now!",
      heard: "I heard:", tryAgain: "Try again.", almost: "Almost! Try again.", noHear: "I couldn't hear you. Tap the microphone and speak up.",
      netErr: "Speech recognition needs the internet. Try again.", bravo: ["Bravo!", "Great!", "Super!", "That's it!", "Correct!"],
      answer: "The right way to say it:", skip: "Skip ⏭", hint: "💡 Hint", sayName: "(add your own name)",
      micBlocked: "The microphone is not allowed. Allow it in the browser or switch to parent scoring.", useParent: "Let a parent score",
      recording: "Recording … tap again to stop.", judge: "Was it right?", yes: "✓ Right", no: "✗ Not yet", noMic: "The microphone cannot be used.",
      parentTip: "Say it out loud. A parent decides if it was right. 🎤 records you so you can hear yourself.",
      res3: "Excellent! Gold stars!", res3s: "Almost! For gold stars you can slip only once.", res12: "Good! For gold stars you can slip only once.",
      tipSay: "You can also say:", tipGen: "You can also say in German:", res0: "Practice makes perfect. Try again!", resLearn: "Now you know these words!",
      newBadge: "New badge!", badges: "Badges", badgeLocked: "Finish every chapter for the badge", badgeSilver: "Silver badge! Gold is waiting.", badgeGold: "Gold badge!",
      lvlBadge: "Unit badge", lvlNeed: "Finish every chapter of the unit (gold: all with gold stars).",
      settings: "Settings", optParent: "A parent scores (no speech recognition)", optSlow: "Slower speech", reset: "Erase progress", resetQ: "Really erase all progress?",
      srYes: "Speech recognition: available ✓", srNo: "Speech recognition is not available in this browser (use Chrome or Safari). A parent scores.",
      noVoice: "This device has no German voice, so the pronunciation may be off.",
      close: "Close", stars: "stars", days: "days in a row",
      who: "Who's playing?", howto: "📖 How to play", slotsSub: "Each player has their own progress, saved on this device.", newPlayer: "New player", slotFree: "Free slot", play: "Play ▶",
      player: "Player", nameQ: "What's your name?", pickAv: "Pick your animal:", start: "Start ▶", delQ: "Really delete this player and all their progress?", switchP: "Switch player",
      expBtn: "Download or share progress", expT: "Transfer progress", expShare: "📤 Share (e-mail, message …)", expSave: "💾 Save to this device",
      expNote: "You get the file <b>{f}</b> with this player's progress. On the other device open the German notebook, tap <b>Import progress</b> on a free slot and pick this file. The progress on this device stays.",
      expSaved: "✓ The file is saved in your downloads.", expShared: "✓ Shared.", imp: "📥 Import progress", impOk: "✓ Progress imported:",
      impBad: "I cannot read this file. Pick a file that was saved from the German notebook.",
      fileHead: "German notebook (akcijazavse.si) – progress of player:", fileHow: "Import: open the game at www.akcijazavse.si, tap \"Import progress\" on a free slot and pick this file.",
    },
  }[UI];

  /* ---------------- vsebina ---------------- */
  // de = nemško (kar se govori in preverja), sl = slovensko, e = sličica
  const C = (de, sl, e, o) => Object.assign({ de, sl, e }, o || {});
  const W = (art, w, sl, e) => ({ de: art + " " + w, sl, e, art, w });   // samostalnik s členom
  const N = (n, de, sl) => ({ de, sl, n });
  const K = (de, sl, c) => ({ de, sl, c });
  const COL = { red: "#e53935", blue: "#1e63d6", green: "#2e9e4f", yellow: "#ffd92e", orange: "#ff8c1a", black: "#1c1c1c",
    pink: "#ff7fb6", purple: "#8e44c9", white: "#ffffff", brown: "#8a5a33", grey: "#9aa0a6" };

  const LEVELS = [
    {
      id: "N1", name: { sl: "Pozdravi, številke in barve", en: "Hello, numbers & colours" }, badge: "👋", color: "#ff8a5b",
      chapters: [
        { id: "greet", e: "👋", name: { sl: "Pozdravi", en: "Greetings" }, items: [
          C("Hallo", "Živjo", "👋"), C("Guten Morgen", "Dobro jutro", "🌅"), C("Guten Tag", "Dober dan", "☀️"),
          C("Guten Abend", "Dober večer", "🌆"), C("Gute Nacht", "Lahko noč", "🌙"), C("Tschüss", "Adijo", "👋🚶"),
          C("Auf Wiedersehen", "Nasvidenje", "🤝👋"), C("Bis später", "Se vidimo kasneje", "👋😀"),
        ] },
        { id: "polite", e: "🙏", name: { sl: "Vljudnost", en: "Polite words" }, items: [
          C("Bitte", "Prosim", "🙏"), C("Danke", "Hvala", "🙇"), C("Danke schön", "Najlepša hvala", "🙇💐"),
          C("Bitte schön", "Ni za kaj", "👌"), C("Ja, bitte", "Ja, prosim", "👍"), C("Nein, danke", "Ne, hvala", "🙅"),
          C("Entschuldigung", "Oprosti", "😔"), C("Kein Problem", "Ni problema", "😌"),
        ] },
        { id: "me", e: "🙂", name: { sl: "Kdo si in kako si?", en: "Who and how are you?" }, items: [
          C("Wie heißt du?", "Kako ti je ime?", "💬❓"), C("Ich heiße …", "Ime mi je …", "🙂", { open: 1, say: "Ich heiße" }),
          C("Wie geht's?", "Kako si?", "💬🙂", { a: ["Wie geht es dir", "Wie geht es"] }),
          C("Mir geht es gut", "Dobro sem", "😃👍", { a: ["Mir geht's gut", "Es geht mir gut"] }), C("Und dir?", "Pa ti?", "👉❓"),
          C("Ich bin froh", "Vesel sem", "😀"), C("Ich bin traurig", "Žalosten sem", "😢"), C("Ich bin müde", "Utrujen sem", "🥱"),
          C("Ich habe Hunger", "Lačen sem", "😋🍽️"),
        ] },
        { id: "num1", e: "🔢", name: { sl: "Številke 1–10", en: "Numbers 1–10" }, items: [
          N(1, "eins", "ena"), N(2, "zwei", "dve"), N(3, "drei", "tri"), N(4, "vier", "štiri"), N(5, "fünf", "pet"),
          N(6, "sechs", "šest"), N(7, "sieben", "sedem"), N(8, "acht", "osem"), N(9, "neun", "devet"), N(10, "zehn", "deset"),
        ] },
        { id: "num2", e: "🔟", name: { sl: "Številke 11–20", en: "Numbers 11–20" }, items: [
          N(11, "elf", "enajst"), N(12, "zwölf", "dvanajst"), N(13, "dreizehn", "trinajst"), N(14, "vierzehn", "štirinajst"),
          N(15, "fünfzehn", "petnajst"), N(16, "sechzehn", "šestnajst"), N(17, "siebzehn", "sedemnajst"), N(18, "achtzehn", "osemnajst"),
          N(19, "neunzehn", "devetnajst"), N(20, "zwanzig", "dvajset"),
        ] },
        { id: "col1", e: "🖍️", name: { sl: "Barve 1", en: "Colours 1" }, items: [
          K("rot", "rdeča", COL.red), K("blau", "modra", COL.blue), K("grün", "zelena", COL.green),
          K("gelb", "rumena", COL.yellow), K("orange", "oranžna", COL.orange), K("schwarz", "črna", COL.black),
        ] },
        { id: "col2", e: "🎨", name: { sl: "Barve 2", en: "Colours 2" }, items: [
          K("weiß", "bela", COL.white), K("braun", "rjava", COL.brown), K("grau", "siva", COL.grey),
          K("rosa", "roza", COL.pink), K("lila", "vijolična", COL.purple),
        ] },
        { id: "mix1", e: "🎯", mix: 1 },
      ],
    },
    {
      id: "N2", name: { sl: "Pes, mačka in mesto", en: "Dog, cat & town" }, badge: "🐶", color: "#8e6bf0",
      chapters: [
        { id: "animals", e: "🐶", name: { sl: "Živali", en: "Animals" }, items: [
          W("der", "Hund", "pes", "🐶"), W("die", "Katze", "mačka", "🐱"), W("die", "Maus", "miš", "🐭"),
          W("der", "Vogel", "ptica", "🐦"), W("der", "Fisch", "riba", "🐟"), W("das", "Pferd", "konj", "🐴"),
          W("das", "Schwein", "prašič", "🐷"), W("der", "Frosch", "žaba", "🐸"), W("der", "Hase", "zajec", "🐰"),
        ] },
        { id: "people", e: "🧒", name: { sl: "Ljudje", en: "People" }, items: [
          W("der", "Mann", "moški", "👨"), W("die", "Frau", "ženska", "👩"), W("der", "Junge", "fant", "👦"),
          W("das", "Mädchen", "deklica", "👧"), W("das", "Kind", "otrok", "🧒"), W("das", "Baby", "dojenček", "👶"),
          W("der", "Freund", "prijatelj", "🤝"), W("die", "Freundin", "prijateljica", "👭"),
        ] },
        { id: "heroes", e: "🦸", name: { sl: "Junaki in zlikovci", en: "Heroes & villains" }, items: [
          W("der", "Polizist", "policist", "👮"), W("die", "Polizei", "policija", "🚓"), W("der", "Held", "junak", "🦸"),
          W("der", "Bösewicht", "zlikovec", "🦹"), W("der", "Dieb", "tat", "🥷"), W("der", "Roboter", "robot", "🤖"),
          W("das", "Monster", "pošast", "👹"), W("der", "Chef", "šef", "👨‍💼"),
        ] },
        { id: "city", e: "🏙️", name: { sl: "V mestu", en: "In town" }, items: [
          W("die", "Stadt", "mesto", "🏙️"), W("das", "Haus", "hiša", "🏠"), W("die", "Straße", "cesta", "🛣️"),
          W("das", "Auto", "avto", "🚗"), W("der", "Bus", "avtobus", "🚌"), W("die", "Schule", "šola", "🏫"),
          W("die", "Bank", "banka", "🏦"), W("der", "Park", "park", "🌳"), W("das", "Geschäft", "trgovina", "🏪"),
          W("das", "Gefängnis", "zapor", "🔒"),
        ] },
        { id: "body", e: "🙂", name: { sl: "Glava in telo", en: "Head & body" }, items: [
          W("der", "Kopf", "glava", "🙂"), W("der", "Körper", "telo", "🧍"), W("die", "Hand", "roka", "✋"),
          W("das", "Bein", "noga", "🦵"), W("der", "Fuß", "stopalo", "🦶"), W("das", "Auge", "oko", "👁️"),
          W("das", "Ohr", "uho", "👂"), W("die", "Nase", "nos", "👃"), W("der", "Mund", "usta", "👄"),
        ] },
        { id: "food", e: "🍎", name: { sl: "Hrana in pijača", en: "Food & drink" }, items: [
          W("das", "Brot", "kruh", "🍞"), W("der", "Käse", "sir", "🧀"), W("die", "Wurst", "klobasa", "🌭"),
          W("der", "Apfel", "jabolko", "🍎"), W("die", "Banane", "banana", "🍌"), W("das", "Wasser", "voda", "💧"),
          W("die", "Milch", "mleko", "🥛"), W("der", "Saft", "sok", "🧃"), W("das", "Eis", "sladoled", "🍦"),
          W("der", "Knochen", "kost", "🦴"),
        ] },
        { id: "family", e: "👪", name: { sl: "Družina", en: "Family" }, items: [
          W("die", "Familie", "družina", "👪"), W("die", "Mutter", "mama", "🤱"), W("der", "Vater", "oče", "🧔"),
          W("der", "Bruder", "brat", "👦"), W("die", "Schwester", "sestra", "👧"), W("die", "Oma", "babica", "👵"),
          W("der", "Opa", "dedek", "👴"),
          C("Das ist mein Bruder", "To je moj brat", "👉👦"), C("Das ist meine Schwester", "To je moja sestra", "👉👧"),
        ] },
        { id: "mix2", e: "🎯", mix: 1 },
      ],
    },
    {
      id: "N3", name: { sl: "Akcija!", en: "Action!" }, badge: "💥", color: "#1fb5a3",
      chapters: [
        { id: "verbs", e: "🏃", name: { sl: "Kaj delam?", en: "What am I doing?" }, items: [
          C("Ich laufe", "Tečem", "🏃"), C("Ich springe", "Skačem", "🤸"), C("Ich esse", "Jem", "🍽️"),
          C("Ich trinke", "Pijem", "🥤"), C("Ich schlafe", "Spim", "😴"), C("Ich spiele", "Igram se", "🎮"),
          C("Ich lese", "Berem", "📖"), C("Ich zeichne", "Rišem", "✏️"), C("Ich lache", "Smejem se", "😂"),
        ] },
        { id: "dogdoes", e: "🐕", name: { sl: "Kaj dela pes?", en: "What does the dog do?" }, items: [
          C("Der Hund bellt", "Pes laja", "🐕💬"), C("Der Hund läuft", "Pes teče", "🐕💨"), C("Der Hund frisst", "Pes žre", "🐕🦴"),
          C("Der Hund schläft", "Pes spi", "🐕💤"), C("Die Katze springt", "Mačka skače", "🐈⬆️"), C("Der Vogel fliegt", "Ptica leti", "🐦☁️"),
          C("Der Fisch schwimmt", "Riba plava", "🐟🌊"), C("Die Maus läuft weg", "Miš zbeži", "🐭💨"),
        ] },
        { id: "comic", e: "💥", name: { sl: "Stripovski vzkliki", en: "Comic shouts" }, items: [
          C("Hilfe!", "Na pomoč!", "🆘"), C("Oh nein!", "O ne!", "😱"), C("Super!", "Super!", "🤩"), C("Achtung!", "Pozor!", "⚠️"),
          C("Los geht's!", "Gremo!", "🚀", { a: ["Los geht es"] }), C("Schnell!", "Hitro!", "💨"), C("Stopp!", "Stoj!", "🛑"),
          C("Komm her!", "Pridi sem!", "👋👇"), C("Was ist los?", "Kaj se dogaja?", "🤔❓"), C("Alles gut!", "Vse je v redu!", "👌😀"),
        ] },
        { id: "adj", e: "📏", name: { sl: "Kakšen je?", en: "What is it like?" }, items: [
          C("Der Hund ist groß", "Pes je velik", "🐕📏"), C("Die Maus ist klein", "Miš je majhna", "🐭🤏"),
          C("Die Katze ist böse", "Mačka je hudobna", "😾"), C("Der Held ist stark", "Junak je močan", "🦸💪"),
          C("Das Auto ist schnell", "Avto je hiter", "🚗💨"), C("Der Bus ist langsam", "Avtobus je počasen", "🚌🐢"),
          C("Das Baby ist lustig", "Dojenček je smešen", "👶😂"), C("Das Eis ist gut", "Sladoled je dober", "🍦👍"),
        ] },
        { id: "like", e: "❤️", name: { sl: "Rad imam", en: "I like" }, items: [
          C("Was magst du?", "Kaj imaš rad?", "❤️❓"), C("Ich mag Hunde", "Rad imam pse", "❤️🐶"), C("Ich mag Katzen", "Rad imam mačke", "❤️🐱"),
          C("Ich mag Pizza", "Rad imam pico", "❤️🍕"), C("Ich mag Schokolade", "Rad imam čokolado", "❤️🍫"),
          C("Ich mag Comics", "Rad imam stripe", "❤️💥", { a: ["Ich mag Komiks", "Ich mag Comic"] }),
          C("Ich mag Fußball", "Rad imam nogomet", "❤️⚽"), C("Ich mag keine Suppe", "Ne maram juhe", "🙅🥣"),
        ] },
        { id: "whois", e: "❓", name: { sl: "Kdo je to? Kaj je to?", en: "Who is it? What is it?" }, items: [
          C("Wer ist das?", "Kdo je to?", "🧑❓"), C("Das ist ein Polizist", "To je policist", "👮"), C("Das ist mein Freund", "To je moj prijatelj", "🤝"),
          C("Das ist ein Held", "To je junak", "🦸"), C("Was ist das?", "Kaj je to?", "📦❓"), C("Das ist ein Hund", "To je pes", "🐶"),
          C("Das ist eine Katze", "To je mačka", "🐱"), C("Das ist ein Auto", "To je avto", "🚗"), C("Das ist ein Roboter", "To je robot", "🤖"),
        ] },
        { id: "mix3", e: "🎯", mix: 1 },
      ],
    },
    {
      id: "N4", name: { sl: "Povedi za vsak dan", en: "Everyday phrases" }, badge: "🏆", color: "#ef5d8f",
      chapters: [
        { id: "table", e: "🍽️", name: { sl: "Pri mizi", en: "At the table" }, items: [
          C("Hast du Hunger?", "Si lačen?", "🍽️❓"), C("Ich habe Durst", "Žejen sem", "🥵🥤"),
          C("Ich möchte Wasser, bitte", "Rad bi vodo, prosim", "💧🙏"), C("Ich möchte ein Eis, bitte", "Rad bi sladoled, prosim", "🍦🙏"),
          C("Guten Appetit!", "Dober tek!", "🍽️😀"), C("Das schmeckt gut", "To je okusno", "😋"),
          C("Noch einmal, bitte", "Še enkrat, prosim", "🔁🙏"), C("Ich bin satt", "Sit sem", "✋🍽️"),
        ] },
        { id: "understand", e: "🤷", name: { sl: "Ne razumem", en: "I don't understand" }, items: [
          C("Ich verstehe nicht", "Ne razumem", "🤷"), C("Ich weiß nicht", "Ne vem", "🤔"), C("Wie bitte?", "Kako, prosim?", "👂❓"),
          C("Sprichst du Deutsch?", "Ali govoriš nemško?", "🗣️❓"), C("Ich spreche ein bisschen Deutsch", "Govorim malo nemško", "🗣️🤏"),
          C("Ich komme aus Slowenien", "Prihajam iz Slovenije", "🏔️👋"), C("Kannst du mir helfen?", "Mi lahko pomagaš?", "🆘🙏"),
          C("Wo ist die Toilette?", "Kje je stranišče?", "🚻❓"),
        ] },
        { id: "aboutme", e: "🎂", name: { sl: "O meni", en: "About me" }, items: [
          C("Wie alt bist du?", "Koliko si star?", "🎂❓"), C("Ich bin acht Jahre alt", "Star sem osem let", "🎂 8"),
          C("Ich bin zehn Jahre alt", "Star sem deset let", "🎂 10"), C("Ich habe zwei Brüder", "Imam dva brata", "👦👦"),
          C("Ich habe einen Hund", "Imam psa", "🐶✅"), C("Ich habe keine Katze", "Nimam mačke", "🐱❌"),
          C("Wo wohnst du?", "Kje živiš?", "🏠❓"), C("Ich wohne in Slowenien", "Živim v Sloveniji", "🏠🏔️"),
        ] },
        { id: "where", e: "📍", name: { sl: "Kje je?", en: "Where is it?" }, items: [
          C("Wo ist der Hund?", "Kje je pes?", "🐶❓"), C("Der Hund ist im Haus", "Pes je v hiši", "🐶➡️🏠"),
          C("Die Katze ist auf dem Auto", "Mačka je na avtu", null, { st: ["🐱", "🚗"] }),
          C("Die Maus ist unter dem Auto", "Miš je pod avtom", null, { st: ["🚗", "🐭"] }),
          C("Der Polizist ist in der Stadt", "Policist je v mestu", "👮🏙️"), C("Der Dieb ist im Gefängnis", "Tat je v zaporu", "🥷🔒"),
          C("Ich bin hier", "Tukaj sem", "🙋📍"), C("Er ist dort", "On je tam", "👉🧍"),
        ] },
        { id: "days", e: "📅", name: { sl: "Dnevi v tednu", en: "Days of the week" }, items: [
          C("Montag", "ponedeljek", "📅 1"), C("Dienstag", "torek", "📅 2"), C("Mittwoch", "sreda", "📅 3"), C("Donnerstag", "četrtek", "📅 4"),
          C("Freitag", "petek", "📅 5"), C("Samstag", "sobota", "📅 6"), C("Sonntag", "nedelja", "📅 7"),
          C("heute", "danes", "📅👇"), C("morgen", "jutri", "📅➡️"),
        ] },
        { id: "play", e: "🎲", name: { sl: "Igrajmo se", en: "Let's play" }, items: [
          C("Komm, wir spielen!", "Pridi, igrajmo se!", "👋🎲"), C("Ich bin dran", "Jaz sem na vrsti", "🙋🎲"), C("Du bist dran", "Ti si na vrsti", "👉🎲"),
          C("Ich habe gewonnen", "Zmagal sem", "🏆"), C("Das macht Spaß", "To je zabavno", "🎉"), C("Gute Idee!", "Dobra ideja!", "💡"),
          C("Ich lese ein Buch", "Berem knjigo", "📖"), C("Ich zeichne einen Hund", "Rišem psa", "✏️🐶"), C("Bis morgen!", "Se vidimo jutri!", "👋📅"),
        ] },
        { id: "mix4", e: "🎯", mix: 1 },
      ],
    },
  ];
  LEVELS.forEach((L) => L.chapters.forEach((ch) => { if (ch.mix) ch.name = { sl: S.mixName, en: S.mixName }; }));
  // Kratko besedo prepoznavalnik lažje razume v povedi ("Das Auto ist rot"), zato pri kratkih
  // besedah takoj ponudimo primer. Ujemanje to že sprejme: dodatne besede ne motijo.
  const EXAMPLE = {
    rot: ["Das Auto ist rot", "Avto je rdeč"], blau: ["Der Fisch ist blau", "Riba je modra"], "grün": ["Der Frosch ist grün", "Žaba je zelena"],
    gelb: ["Die Banane ist gelb", "Banana je rumena"], schwarz: ["Die Katze ist schwarz", "Mačka je črna"], "weiß": ["Die Milch ist weiß", "Mleko je belo"],
    braun: ["Der Hund ist braun", "Pes je rjav"], grau: ["Die Maus ist grau", "Miš je siva"], rosa: ["Das Schwein ist rosa", "Prašič je roza"], lila: ["Das Auto ist lila", "Avto je vijoličen"],
    eins: ["Nummer eins", "številka ena"], zwei: ["zwei Hunde", "dva psa"], drei: ["drei Katzen", "tri mačke"], vier: ["vier Autos", "štirje avti"],
    "fünf": ["fünf Fische", "pet rib"], sechs: ["sechs Bananen", "šest banan"], sieben: ["sieben Kinder", "sedem otrok"], acht: ["acht Autos", "osem avtov"],
    neun: ["neun Fische", "devet rib"], zehn: ["zehn Kinder", "deset otrok"], elf: ["elf Freunde", "enajst prijateljev"], "zwölf": ["zwölf Hunde", "dvanajst psov"],
    bitte: ["Wasser, bitte", "Vodo, prosim"], danke: ["Danke, Mama", "Hvala, mama"], hallo: ["Hallo, Mama", "Živjo, mama"],
    heute: ["Heute ist Montag", "Danes je ponedeljek"], morgen: ["Morgen ist Sonntag", "Jutri je nedelja"],
  };
  LEVELS.forEach((L) => L.chapters.forEach((ch) => (ch.items || []).forEach((it) => {
    const ex = EXAMPLE[it.de.toLowerCase()];
    if (ex) { it.tip = ex[0]; it.tipSl = ex[1]; }   // nemški primer + slovenski prevod (za nalogo "Povej")
  })));

  /* ---------------- stanje ---------------- */
  // Trije shranjevalni sloti (igralci) na eni napravi; vsak ima svoj napredek.
  const KEY = "azv-nz-slots", NSLOTS = 3;
  const AVATARS = ["🦊", "🐼", "🦁", "🐸", "🐙", "🦄", "🐯", "🐧"];
  const fresh = (name, av) => ({ name: name || "", av: av || AVATARS[0], tasks: {}, streak: { d: "", c: 0 }, spoken: 0, badges: {}, opts: { parent: false, slow: false }, level: 0 });
  const book = { v: 1, slots: [] };
  for (let i = 0; i < NSLOTS; i++) book.slots.push(null);
  try {
    const b = JSON.parse(store.get(KEY));
    if (b && Array.isArray(b.slots)) for (let i = 0; i < NSLOTS; i++) {
      const o = b.slots[i];
      if (!o || typeof o.tasks !== "object") continue;
      const st = Object.assign(fresh(), o);
      if (!st.opts) st.opts = { parent: false, slow: false };
      if (!st.streak) st.streak = { d: "", c: 0 };
      if (!st.badges) st.badges = {};
      if (!(st.level >= 0 && st.level < LEVELS.length)) st.level = 0;
      book.slots[i] = st;
    }
  } catch (e) {}
  let state = fresh();   // trenutni igralec = book.slots[cur]
  const slotName = (st, i) => st.name || S.player + " " + (i + 1);
  const save = () => { if (!COVER) store.set(KEY, JSON.stringify(book)); };

  const TYPES = ["learn", "quiz", "repeat", "say"], TYPES_ART = ["learn", "quiz", "art", "repeat", "say"];
  const ARTS = ["der", "die", "das"];
  // poglavja s samostalniki imajo še nalogo "der, die ali das?"
  const taskTypes = (ch) => (ch.mix ? ["quiz", "say"] : ch.items.filter((i) => i.art).length >= 4 ? TYPES_ART : TYPES);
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
  const levelItems = (L) => L.chapters.reduce((a, ch) => a.concat(ch.items || []), []);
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
    { id: "parrot", e: "🦜", name: { sl: "Papiga", en: "Parrot" }, d: { sl: "Pravilno povej 25 besed ali povedi", en: "Say 25 words or sentences right" }, ok: () => state.spoken >= 25 },
    { id: "speaker", e: "🎤", name: { sl: "Govorec", en: "Speaker" }, d: { sl: "Pravilno povej 100 besed ali povedi", en: "Say 100 words or sentences right" }, ok: () => state.spoken >= 100 },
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

  /* ---------------- govor: predvajanje ---------------- */
  const synth = window.speechSynthesis || null;
  let voices = [];
  const loadVoices = () => { try { voices = synth.getVoices() || []; } catch (e) { voices = []; } };
  if (synth) { loadVoices(); try { synth.addEventListener("voiceschanged", loadVoices); } catch (e) { synth.onvoiceschanged = loadVoices; } }
  const vLang = (v) => (v.lang || "").replace("_", "-").toLowerCase();
  function pickVoice(prefs) {
    for (let i = 0; i < prefs.length; i++) {
      const list = voices.filter((v) => vLang(v).indexOf(prefs[i]) === 0);
      if (list.length) return list.find((v) => /google|natural|anna|helena|petra|markus|katja|hedda/i.test(v.name)) || list[0];
    }
    return null;
  }
  const hasSl = () => !!pickVoice(["sl"]);
  const hasDe = () => !!pickVoice(["de"]);
  function speak(text, lang, slow) {
    if (!synth) return;
    try {
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const v = lang === "sl" ? pickVoice(["sl"]) : pickVoice(["de-de", "de"]);
      if (v) { u.voice = v; u.lang = v.lang.replace("_", "-"); } else u.lang = lang === "sl" ? "sl-SI" : "de-DE";
      u.rate = slow ? 0.6 : state.opts.slow ? 0.72 : 0.9;
      synth.speak(u);
    } catch (e) {}
  }
  const ttsText = (it) => it.say || it.de.replace(/…/g, "");
  const sayDe = (it, slow) => speak(ttsText(it), "de", slow);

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

  /* ---------------- govor: prepoznavanje in primerjava ---------------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  const canRecord = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  // prepoznavalnik številke pogosto zapiše s števkami ("3 Hunde") → nazaj v besede
  const ONES = "null eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn".split(" ");
  const TENS = ["", "", "zwanzig", "dreißig", "vierzig", "fünfzig", "sechzig", "siebzig", "achtzig", "neunzig"];
  function numWords(n) {
    if (n < 20) return ONES[n];
    if (n < 100) return (n % 10 ? (n % 10 === 1 ? "ein" : ONES[n % 10]) + "und" : "") + TENS[Math.floor(n / 10)];
    return n === 100 ? "hundert" : String(n);
  }
  // različni zapisi iste besede; "eins" in "ein" štejemo enako, ker "1 Hund" pomeni "ein Hund"
  const CANON = { eins: "ein", einhundert: "hundert", tschuess: "tschuess", tschuss: "tschuess", tschues: "tschuess", stop: "stopp", okay: "ok", hello: "hallo", komiks: "comics" };
  function norm(s) {
    s = String(s).toLowerCase().replace(/[’‘`´]/g, "'").replace(/\b(\d{1,3})\b/g, (m) => numWords(+m));
    s = s.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");   // preglasi: "Mädchen" = "Maedchen"
    s = s.replace(/\b(geht|gibt)'?s\b/g, "$1 es");   // "Wie geht's?" = "Wie geht es?"
    s = s.replace(/'/g, "").replace(/[^a-z]+/g, " ").trim();
    return s.split(" ").map((w) => CANON[w] || w).join(" ").trim();
  }
  function lev(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    let prev = [], cur = [];
    for (let j = 0; j <= n; j++) prev[j] = j;
    for (let i = 1; i <= m; i++) {
      cur = [i];
      for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  }
  // besede iz vsebine: če prepoznavalnik sliši DRUGO znano besedo (blue/glue, in/on), to ni prav
  const VOC = {}, PHRASES = {};   // PHRASES: celi izrazi iz vsebine
  LEVELS.forEach((L) => L.chapters.forEach((ch) => (ch.items || []).forEach((it) =>
    [it.de].concat(it.a || []).forEach((t) => { PHRASES[norm(t)] = 1; norm(t).split(" ").forEach((w) => { VOC[w] = 1; }); }))));
  function tokOk(t, h) {
    if (t === h) return true;
    if (VOC[h]) return false;
    const d = lev(t, h), L = t.length;
    if (L <= 3) return d <= 1 && h.length >= 2 && h[0] === t[0];
    return d <= (L <= 7 ? 1 : 2);
  }
  const ART = { der: 1, die: 1, das: 1, den: 1, dem: 1, ein: 1, eine: 1, einen: 1, einem: 1, einer: 1 };
  function matchOne(target, heard, open) {
    const t = norm(target), a = norm(heard);
    if (!a || !t) return 0;
    const td = t.replace(/ /g, ""), ad = a.replace(/ /g, "");
    if (a === t || ad === td) return 1;
    // dodatne besede okoli so v redu ("Das Auto ist rot" za "rot"), razen če je slišano natanko DRUG izraz
    // iz igre ("Danke schön" ni "Danke", "Guten Morgen" ni "morgen")
    if ((" " + a + " ").indexOf(" " + t + " ") >= 0 && !PHRASES[a]) return 1;
    if (open) return 0;
    const same = (x, y) => x.length === y.length && x.every((w, i) => tokOk(w, y[i]));
    const tt = t.split(" "), at = a.split(" ");
    if (same(tt, at)) return 1;
    if (tt.length > 1 && same(tt.filter((w) => !ART[w]), at.filter((w) => !ART[w]))) return 1;   // izpuščen člen
    return Math.min(0.95, 1 - lev(ad, td) / Math.max(td.length, ad.length));
  }
  function matchItem(it, alts) {
    const targets = [it.say && it.open ? it.say : it.de].concat(it.a || []);
    let best = 0;
    (alts || []).forEach((h) => targets.forEach((t) => { best = Math.max(best, matchOne(t, h, it.open)); }));
    return { ok: best >= 1, score: best };
  }

  /* ---------------- pomožno ---------------- */
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // nemško besedilo; pri samostalnikih je člen obarvan (der modro, die rdeče, das zeleno)
  const deHtml = (it) => (it.art ? '<span class="nz-art nz-' + it.art + '">' + it.art + "</span> " + esc(it.w) : esc(it.de));
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
  // Niz sličice: emojiji in števke, ločeni s presledki ("🎂 8").
  function glyphs(str) {
    let html = "", n = 0;
    String(str).split(" ").forEach((t) => {
      if (!t) return;
      if (/^\d+$/.test(t)) { html += "&#8201;" + t; n++; }
      else { html += esc(t); n += Array.from(t.replace(/\ufe0f/g, "").replace(/.\u200d./gu, "x")).length; }
    });
    return { html, n };
  }
  function emo(str, cls) {   // več sličic skupaj → manjša pisava, da gredo v okvir
    const g = glyphs(str);
    return '<span class="az-emo ' + (cls || (g.n >= 3 ? "xs" : g.n === 2 ? "sm" : "")) + '">' + g.html + "</span>";
  }
  function pic(it) {
    if (it.n != null) return '<span class="az-num' + (it.n >= 100 ? " n3" : "") + '">' + it.n + "</span>";
    if (it.st) return '<span class="az-stack">' + emo(it.st[0], "st") + emo(it.st[1], "st") + "</span>";   // zgoraj / spodaj
    if (it.d) {   // sličica + barvne pike (barve iz povedi)
      let dots = "";
      it.d.forEach((c) => { dots += '<i style="background:' + c + '"></i>'; });
      return '<span class="az-stack">' + emo(it.e, glyphs(it.e).n >= 2 ? "wd2" : "wd") + '<span class="az-dots">' + dots + "</span></span>";
    }
    const inner = it.e ? emo(it.e) : "";
    if (it.c) return '<span class="az-swatch" style="background:' + it.c + '">' + inner + "</span>";
    return inner;
  }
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
    try { if (synth) synth.cancel(); } catch (e) {}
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
  const XAPP = "azv-nemski-zvezek";
  function exportFile(st, i) {
    const slug = (st.name || S.player + " " + (i + 1)).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "igralec";
    const body = S.fileHead + " " + slotName(st, i) + "\n" + S.fileHow + "\n\n" +
      JSON.stringify({ app: XAPP, v: book.v, at: dayStr(new Date()), player: st }) + "\n";
    return new File([body], "nemski-zvezek-" + slug + ".txt", { type: "text/plain" });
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
    st.spoken = int(o.spoken, 0, 9999999);
    if (o.opts && typeof o.opts === "object") st.opts = { parent: !!o.opts.parent, slow: !!o.opts.slow };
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
    const txt = window.AZV && window.AZV.t ? window.AZV.t("nz_hint") : "";
    if (!txt || txt === "nz_hint") return "";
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
    quiz: { tag: S.tQuiz, name: S.nQuiz, desc: S.dQuiz, e: "👂", bg: "linear-gradient(135deg,#3b9cff,#7fd0ff)" },
    art: { tag: S.tArt, name: S.nArt, desc: S.dArt, e: "🧩", bg: "linear-gradient(135deg,#8e6bf0,#c3a8ff)" },
    repeat: { tag: S.tRepeat, name: S.nRepeat, desc: S.dRepeat, e: "🦜", bg: "linear-gradient(135deg,#ff9d4d,#ffcf70)" },
    say: { tag: S.tSay, name: S.nSay, desc: S.dSay, e: "🎤", bg: "linear-gradient(135deg,#ef5d8f,#ff9bb8)" },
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

  /* ---------------- naloge ---------------- */
  function startTask(L, ch, type) {
    stopAll();
    const pool = (ch.mix ? levelItems(L) : ch.items).filter((i) => (type === "art" ? i.art : type === "learn" || type === "repeat" || !i.open));
    let items = ch.mix ? shuffle(pool).slice(0, 10) : type === "learn" ? pool.slice() : shuffle(pool);
    const ctx = { L, ch, type, items, pool };
    if (type === "learn") runLearn(ctx); else if (type === "quiz") runQuiz(ctx); else if (type === "art") runArt(ctx); else runSpeak(ctx);
  }
  const tHead = (i, n) => '<div class="az-thead"><button class="az-back" data-a="quit" aria-label="quit">✕</button><div class="az-prog"><i style="width:' + Math.round((i / n) * 100) + '%"></i></div><span class="az-count">' + Math.min(i + 1, n) + "/" + n + "</span></div>";
  const tipHtml = (it) => S.tipSay + " <b>" + esc(it.tip) + "</b> 🔊";
  const slLine = (it) => '<div class="az-sl"><span class="az-flag">SLO</span> ' + esc(it.sl) + (it.open ? ' <small>' + S.sayName + "</small>" : "") + (hasSl() ? ' <button class="az-mini" data-a="sl" aria-label="slovensko">🔊</button>' : "") + "</div>";

  function runLearn(ctx) {
    let i = 0;
    const draw = () => {
      const it = ctx.items[i], last = i === ctx.items.length - 1;
      screen("az-task", tHead(i, ctx.items.length) +
        '<div class="az-ex"><div class="az-pic">' + pic(it) + '</div><div class="az-en"><span class="az-flag en">NEM</span> ' + deHtml(it) + "</div>" + slLine(it) +
        '<div class="az-actions"><button class="az-round" data-a="prev"' + (i ? "" : " disabled") + ">‹</button>" +
        '<button class="az-round big" data-a="hear">🔊</button><button class="az-round" data-a="slow" aria-label="slow">🐢</button></div>' +
        '<button class="az-btn" data-a="next">' + (last ? S.done : S.next) + "</button></div>",
        (e) => {
          const a = act(e, "data-a");
          if (a === "hear") sayDe(it); else if (a === "slow") sayDe(it, true); else if (a === "sl") speak(it.sl.replace(/…/g, ""), "sl");
          else if (a === "prev" && i) { i--; draw(); }
          else if (a === "next") { if (last) finishTask(ctx, 1); else { i++; draw(); } }
          else if (a === "quit") showChapter(ctx.L, ctx.ch);
        });
      sayDe(it);
    };
    draw();
  }

  function runQuiz(ctx) {
    let i = 0, sum = 0;
    const run = { alive: true };
    cleanup = () => { run.alive = false; };
    const later = (fn, ms) => setTimeout(() => { if (run.alive) fn(); }, ms);
    const draw = () => {
      const it = ctx.items[i];
      let att = 0, locked = false;
      const others = shuffle(ctx.pool.filter((o) => o !== it && o.sl !== it.sl && o.de !== it.de)).slice(0, 3);
      const opts = shuffle(others.concat([it]));
      let grid = "";
      opts.forEach((o, k) => { grid += '<button class="az-opt" data-o="' + k + '"><span class="az-opt-pic">' + pic(o) + "</span><span>" + esc(o.sl) + "</span></button>"; });
      screen("az-task", tHead(i, ctx.items.length) +
        '<div class="az-ex"><div class="az-q">' + S.whatHear + '</div><div class="az-actions"><button class="az-round big" data-a="hear">🔊</button><button class="az-round" data-a="slow" aria-label="slow">🐢</button></div>' +
        '<div class="az-grid">' + grid + '</div><div class="az-fb" id="az-fb"></div></div>',
        (e) => {
          const a = act(e, "data-a"), o = act(e, "data-o");
          if (a === "hear") sayDe(it); else if (a === "slow") sayDe(it, true); else if (a === "quit") { stopAll(); showChapter(ctx.L, ctx.ch); }
          else if (o != null && !locked) {
            const el = root.querySelector('[data-o="' + o + '"]'), good = opts[+o] === it;
            const fin = (pts) => {
              locked = true; sum += pts;
              root.querySelector('[data-o="' + opts.indexOf(it) + '"]').classList.add("ok");
              root.querySelector("#az-fb").innerHTML = '<b class="en">' + esc(it.de) + "</b> = " + esc(it.sl);
              later(() => { i++; if (i >= ctx.items.length) finishTask(ctx, sum / ctx.items.length); else draw(); }, pts ? 1100 : 2000);
            };
            if (good) { sfx("ok"); fin(att === 0 ? 1 : 0.5); }
            else { att++; sfx("bad"); el.classList.add("no"); el.disabled = true; if (att >= 2) fin(0); else later(() => sayDe(it), 350); }
          }
        });
      sayDe(it);
    };
    draw();
  }

  // der, die ali das? Prvi poskus šteje celo, drugi pol.
  function runArt(ctx) {
    let i = 0, sum = 0;
    const run = { alive: true };
    cleanup = () => { run.alive = false; };
    const later = (fn, ms) => setTimeout(() => { if (run.alive) fn(); }, ms);
    const draw = () => {
      const it = ctx.items[i];
      let att = 0, locked = false, btns = "";
      ARTS.forEach((a) => { btns += '<button class="nz-artbtn nz-' + a + '" data-art="' + a + '">' + a + "</button>"; });
      screen("az-task", tHead(i, ctx.items.length) +
        '<div class="az-ex"><div class="az-pic">' + pic(it) + '</div><div class="az-en"><span class="az-flag en">NEM</span> <span class="nz-gap" id="nz-gap">___</span> ' + esc(it.w) + "</div>" + slLine(it) +
        '<div class="nz-arts">' + btns + '</div><div class="az-fb" id="az-fb">' + S.artQ + "</div></div>",
        (e) => {
          const a = act(e, "data-a"), o = act(e, "data-art");
          if (a === "quit") { stopAll(); showChapter(ctx.L, ctx.ch); }
          else if (a === "sl") speak(it.sl, "sl");
          else if (o && !locked) {
            const el = root.querySelector('[data-art="' + o + '"]');
            const fin = (pts) => {
              locked = true; sum += pts;
              const gap = root.querySelector("#nz-gap");
              gap.textContent = it.art; gap.className = "nz-gap nz-art nz-" + it.art;
              root.querySelector('[data-art="' + it.art + '"]').classList.add("ok");
              root.querySelector("#az-fb").innerHTML = '<b class="en">' + esc(it.de) + "</b> = " + esc(it.sl);
              sayDe(it);
              later(() => { i++; if (i >= ctx.items.length) finishTask(ctx, sum / ctx.items.length); else draw(); }, pts ? 1500 : 2400);
            };
            if (o === it.art) { sfx("ok"); fin(att === 0 ? 1 : 0.5); }
            else { att++; sfx("bad"); el.classList.add("no"); el.disabled = true; if (att >= 2) fin(0); }
          }
        });
    };
    draw();
  }

  function runSpeak(ctx) {
    const sayMode = ctx.type === "say";
    let i = 0, sum = 0, rec = null, mr = null, stream = null;
    const run = { alive: true };
    const stopStream = () => { if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; } };
    cleanup = () => {
      run.alive = false;
      if (rec) { const r = rec; rec = null; try { r.abort(); } catch (e) {} }
      if (mr) { const m = mr; mr = null; try { m.stop(); } catch (e) {} }
      stopStream();
    };
    const later = (fn, ms) => setTimeout(() => { if (run.alive) fn(); }, ms);

    const draw = () => {
      const it = ctx.items[i], parent = state.opts.parent || !SR;
      let att = 0, hinted = false, solved = false;
      screen("az-task", tHead(i, ctx.items.length) +
        '<div class="az-ex"><div class="az-pic">' + pic(it) + "</div>" + slLine(it) +
        '<div class="az-en' + (sayMode ? " hid" : "") + '" id="az-en"><span class="az-flag en">NEM</span> <span id="az-ent">' + (sayMode ? "? ? ?" : deHtml(it)) + "</span></div>" +
        '<div class="az-actions"><button class="az-round" data-a="hear">' + (sayMode ? "💡" : "🔊") + "</button>" +
        (parent && !canRecord ? "" : '<button class="az-mic" data-a="mic" aria-label="mic">🎤</button>') +
        '<button class="az-round" data-a="slow" aria-label="slow"' + (sayMode ? ' style="visibility:hidden"' : "") + ">🐢</button></div>" +
        (it.tip ? '<button class="az-tip" data-a="tip">💡 ' + (sayMode ? S.tipGen + " <b>" + esc(it.tipSl) + "</b>" : tipHtml(it)) + "</button>" : "") +
        '<div class="az-fb" id="az-fb">' + (parent ? S.parentTip : S.tapMic) + "</div>" +
        '<div class="az-under" id="az-under">' + (parent ? '<button class="az-btn ok" data-a="yes">' + S.yes + '</button><button class="az-btn ghost" data-a="no">' + S.no + "</button>" : "") + "</div></div>",
        onClick);
      const $ = (id) => root.querySelector(id);
      const fb = (html, cls) => { const el = $("#az-fb"); if (el) { el.className = "az-fb " + (cls || ""); el.innerHTML = html; } };
      const micOn = (on) => { const m = $(".az-mic"); if (m) m.classList.toggle("on", on); };
      const reveal = () => {
        const en = $("#az-en"); if (en) { en.classList.remove("hid"); $("#az-ent").innerHTML = deHtml(it); }
        const tp = $(".az-tip"); if (tp) tp.innerHTML = "💡 " + tipHtml(it);
      };
      const next = () => { i++; if (i >= ctx.items.length) finishTask(ctx, sum / ctx.items.length); else draw(); };

      function pass() {
        if (solved) return; solved = true;
        let pts = [1, 0.6, 0.3][Math.min(att, 2)];
        if (hinted) pts = Math.min(pts, 0.6);
        sum += pts; state.spoken++; save();
        sfx("ok"); reveal(); fb("✅ " + pickOne(S.bravo), "good");
        const ex = $(".az-ex"); if (ex) ex.classList.add("win");
        $("#az-under").innerHTML = "";
        later(next, 1150);
      }
      function fail(heard, score) {
        att++; sfx("bad");
        const said = heard ? S.heard + " <i>«" + esc(heard) + "»</i><br>" : "";
        if (att >= 3) {
          solved = true; reveal();
          fb(said + S.answer + ' <b class="en">' + esc(it.de) + "</b>", "warn");
          $("#az-under").innerHTML = '<button class="az-btn" data-a="go">' + S.next + "</button>";
          later(() => sayDe(it), 300);
          return;
        }
        fb(said + (score >= 0.6 ? S.almost : S.tryAgain), "warn");
        if (!sayMode) later(() => sayDe(it), 500);
        if (att >= 2 && !parent) $("#az-under").innerHTML = '<button class="az-btn ghost" data-a="skip">' + S.skip + "</button>";
      }
      function listen() {
        if (rec) { try { rec.stop(); } catch (e) {} return; }
        try { if (synth) synth.cancel(); } catch (e) {}
        let hit = false, alts = null, err = null;
        const r = new SR(); rec = r;
        r.lang = "de-DE"; r.interimResults = true; r.maxAlternatives = 5; r.continuous = false;
        const to = setTimeout(() => { try { r.stop(); } catch (e) {} }, 9000);
        r.onresult = (e) => {
          const res = e.results[e.results.length - 1], a = [];
          for (let k = 0; k < res.length; k++) a.push(res[k].transcript);
          alts = a;
          if (!hit && matchItem(it, a).ok) { hit = true; try { r.stop(); } catch (x) {} }
          else if (!hit && rec === r) fb("👂 " + esc(a[0]), "live");
        };
        r.onerror = (e) => { err = e.error; };
        r.onend = () => {
          clearTimeout(to);
          if (rec !== r) return;
          rec = null; micOn(false);
          if (hit) return pass();
          if (err === "not-allowed" || err === "service-not-allowed" || err === "audio-capture") {
            fb(S.micBlocked, "warn");
            $("#az-under").innerHTML = '<button class="az-btn ghost" data-a="parent">' + S.useParent + "</button>";
            return;
          }
          if (!alts) return fb(err === "network" ? S.netErr : S.noHear, "warn");
          fail(alts[0], matchItem(it, alts).score);
        };
        try { r.start(); micOn(true); fb(S.listening, "live"); } catch (e) { rec = null; fb(S.noHear, "warn"); }
      }
      function record() {
        if (mr) { try { mr.stop(); } catch (e) {} return; }
        const go = () => {
          if (!run.alive) return stopStream();
          const chunks = [], m = new MediaRecorder(stream); mr = m;
          m.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
          m.onstop = () => {
            if (mr === m) mr = null;
            micOn(false);
            if (!run.alive) return;
            fb(S.judge);
            try { const a = new Audio(URL.createObjectURL(new Blob(chunks, { type: m.mimeType || "audio/webm" }))); a.play().catch(() => {}); } catch (e) {}
          };
          try { if (synth) synth.cancel(); } catch (e) {}
          m.start(); micOn(true); fb(S.recording, "live");
          setTimeout(() => { if (mr === m) { try { m.stop(); } catch (e) {} } }, 6000);
        };
        if (stream) go();
        else navigator.mediaDevices.getUserMedia({ audio: true }).then((s) => { stream = s; go(); }).catch(() => fb(S.noMic, "warn"));
      }
      function onClick(e) {
        const a = act(e, "data-a");
        if (!a) return;
        if (a === "quit") { stopAll(); showChapter(ctx.L, ctx.ch); }
        else if (a === "hear") { if (sayMode && !solved) { hinted = true; reveal(); } sayDe(it); }
        else if (a === "slow") sayDe(it, true);
        else if (a === "tip") { if (!sayMode || solved) speak(it.tip, "de"); }
        else if (a === "sl") speak(it.sl.replace(/…/g, ""), "sl");
        else if (a === "go") next();
        else if (a === "skip") { if (rec) { const r = rec; rec = null; try { r.abort(); } catch (x) {} } next(); }
        else if (a === "parent") { state.opts.parent = true; save(); draw(); }
        else if (solved) return;
        else if (a === "mic") { if (parent) record(); else listen(); }
        else if (a === "yes") pass();
        else if (a === "no") fail("", 0);
      }
      if (!sayMode) sayDe(it);
    };
    draw();
  }

  /* ---------------- konec naloge ---------------- */
  function finishTask(ctx, ratio) {
    stopAll();
    const learn = ctx.type === "learn";
    // zlato: (skoraj) vse prav — dovoljen je en spodrsljaj; tri sive = večina prav
    const stars = learn || ratio >= 0.9 ? GOLD : ratio >= 0.75 ? 3 : ratio >= 0.5 ? 2 : ratio >= 0.25 ? 1 : 0;
    const before = earnedNow(), id = ctx.ch.id + "." + ctx.type, prev = state.tasks[id] || { s: 0, n: 0 };
    state.tasks[id] = { s: Math.max(prev.s, stars), n: (prev.n || 0) + 1 };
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
      "<h2>" + (learn ? S.resLearn : stars >= GOLD ? S.res3 : stars === 3 ? S.res3s : stars > 0 ? S.res12 : S.res0) + "</h2>" +
      '<div class="az-res-sub">' + ctx.ch.e + " " + esc(tx(ctx.ch.name)) + " · " + TMETA[ctx.type].name + "</div>" + bh +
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
      '<div class="az-set">' + row("parent", S.optParent, !SR) + row("slow", S.optSlow) +
      '<p class="az-note">' + (SR ? S.srYes : S.srNo) + (synth && voices.length && !hasDe() ? "<br>⚠️ " + S.noVoice : "") + '</p><button class="az-btn ghost" data-a="export">📤 ' + S.expBtn + '</button><button class="az-btn ghost danger" data-a="reset">' + S.reset + "</button></div>",
      (e) => {
        const a = act(e, "data-a"), o = e.target.getAttribute && e.target.getAttribute("data-opt");
        if (o) { state.opts[o] = e.target.checked; save(); }
        else if (a === "back") showPath();
        else if (a === "export") showExport(state, Math.max(0, book.slots.indexOf(state)), showSettings);
        else if (a === "reset" && window.confirm(S.resetQ)) { state.tasks = {}; state.badges = {}; state.spoken = 0; state.streak = { d: "", c: 0 }; save(); showPath(); }
      });
  }

  /* ---------------- zagon ---------------- */
  if (COVER) {   // plakat za naslovnico (zgoraj levo ostane prostor za značko "Igra")
    root.style.cssText = "position:fixed;left:0;top:0;width:900px;height:540px;max-width:none;min-height:0;margin:0;border:0;border-radius:0;box-shadow:none;z-index:9999";
    screen("az-cv",
      '<span class="az-cv-chalk" style="left:330px;top:34px;transform:rotate(5deg)">Ä Ö Ü</span>' +
      '<span class="az-cv-chalk nz-cv-ddd" style="left:52px;top:410px;transform:rotate(-5deg)"><b class="nz-der">der</b> <b class="nz-die">die</b> <b class="nz-das">das</b></span>' +
      '<div class="az-cv-bub">Hallo!<small><span class="az-flag">SLO</span> Živjo!</small><i></i></div>' +
      '<div class="az-cv-mic">🎤</div>' +
      '<div class="az-cv-right">' + starsHtml(3, "huge", true) + medal("gold", "🐶", 150) + "</div>");
  } else showSlots();
})();
