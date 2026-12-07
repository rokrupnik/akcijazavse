/* ===========================================================
   ANGLEŠKI ZVEZEK — učenje angleščine z govorjenjem
   Ideja: Simon. Vsebina je iz njegovega šolskega zvezka (3. razred).
   - poglavja → naloge → zvezdice: 1, 2 ali 3 sive (delno) in 3 zlate (vse prav, dovoljen en spodrsljaj)
   - ko opraviš sklop, dobiš značko (srebrno ali zlato)
   - govor preverja brskalnikovo prepoznavanje govora (Web Speech API);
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
      app: "Angleški zvezek", level: "Sklop", ideaBy: "Ideja: Simon",
      tLearn: "SPOZNAJ", tQuiz: "POSLUŠAJ", tPrep: "KJE?", tGap: "VSTAVI", tPick: "VPRAŠANJE", tAnswer: "ODGOVORI", tRepeat: "PONOVI", tSay: "POVEJ",
      nLearn: "Spoznaj besede", nQuiz: "Poslušaj in izberi", or: "ali", nPick: "Poslušaj in izberi odgovor", nAnswer: "Odgovori na glas", nRepeat: "Ponovi na glas", nSay: "Povej po angleško",
      dLearn: "Oglej si sličice in poslušaj, kako se reče po angleško.",
      dQuiz: "Slišiš angleško — tapni pravo sličico.",
      dPrep: "Poglej sličico in vstavi pravo besedico.",
      dPick: "Slišiš vprašanje (brez besedila) — poglej sličico in izberi pravi odgovor.",
      dAnswer: "Slišiš vprašanje — poglej sličico in odgovori v mikrofon s celo povedjo.",
      dRepeat: "Poslušaj in ponovi v mikrofon. Za zlate zvezdice imaš lahko največ en spodrsljaj.",
      dSay: "Vidiš slovensko — povej po angleško. Brez pomoči!",
      mixName: "Veliki izziv", mixDesc: "Vse iz tega sklopa, pomešano.",
      next: "Naprej ›", prev: "‹", done: "Konec ✓", again: "↻ Še enkrat", nextTask: "Naslednja naloga ›", toChapter: "Nazaj na poglavje", toPath: "Na pot",
      whatHear: "Kaj slišiš?", prepQ: "Katera besedica manjka?", pickQ: "Kateri odgovor je pravi?", ansTap: "Poslušaj vprašanje, tapni mikrofon in odgovori s celo povedjo.", showQ: "Pokaži vprašanje", tapMic: "Tapni mikrofon in povej na glas.", listening: "Poslušam … povej zdaj!",
      heard: "Slišal sem:", tryAgain: "Poskusi še enkrat.", almost: "Skoraj! Poskusi še enkrat.", noHear: "Nisem te slišal. Tapni mikrofon in povej glasneje.",
      netErr: "Prepoznavanje govora potrebuje internet. Poskusi znova.", bravo: ["Bravo!", "Odlično!", "Super!", "Tako je!", "Prav!"],
      answer: "Pravilno se reče:", skip: "Preskoči ⏭", hint: "💡 Namig", sayName: "(povej še svoje ime)",
      micBlocked: "Mikrofon ni dovoljen. Dovoli ga v brskalniku ali preklopi na ocenjevanje starša.", useParent: "Oceni naj starš",
      recording: "Snemam … tapni še enkrat za konec.", judge: "Je bilo prav?", yes: "✓ Prav", no: "✗ Še ne", noMic: "Mikrofona ni mogoče uporabiti.",
      parentTip: "Povej na glas. Starš oceni, ali je bilo prav. 🎤 te posname, da se slišiš.",
      res3: "Odlično! Zlate zvezdice!", res3s: "Skoraj! Za zlate zvezdice imaš lahko največ en spodrsljaj.", res12: "Dobro! Za zlate zvezdice imaš lahko največ en spodrsljaj.",
      tipSay: "Lahko poveš tudi:", tipGen: "Lahko poveš tudi po angleško:", res0: "Vaja dela mojstra. Poskusi še enkrat!", resLearn: "Zdaj poznaš te besede!",
      newBadge: "Nova značka!", badges: "Značke", badgeLocked: "Opravi vsa poglavja za značko", badgeSilver: "Srebrna značka! Zlata te čaka.", badgeGold: "Zlata značka!",
      lvlBadge: "Značka sklopa", lvlNeed: "Opravi vsa poglavja sklopa (zlata: vse z zlatimi zvezdicami).",
      settings: "Nastavitve", optParent: "Ocenjuje starš (brez prepoznavanja govora)", optSlow: "Počasnejši govor", reset: "Izbriši napredek", resetQ: "Res izbrišem ves napredek?",
      srYes: "Prepoznavanje govora: na voljo ✓", srNo: "Prepoznavanje govora v tem brskalniku ni na voljo (uporabi Chrome ali Safari). Ocenjuje starš.",
      close: "Zapri", stars: "zvezdic", days: "dni zapored",
      who: "Kdo igra?", howto: "📖 Navodila", slotsSub: "Vsak igralec ima svoj napredek, shranjen na tej napravi.", newPlayer: "Nov igralec", slotFree: "Prosto mesto", play: "Igraj ▶",
      player: "Igralec", nameQ: "Kako ti je ime?", pickAv: "Izberi svojo žival:", start: "Začni ▶", delQ: "Res izbrišem tega igralca in ves njegov napredek?", switchP: "Zamenjaj igralca",
      expBtn: "Prenesi ali deli napredek", expT: "Prenesi napredek", expShare: "📤 Deli (e-pošta, sporočilo …)", expSave: "💾 Shrani na to napravo",
      expNote: "Dobiš datoteko <b>{f}</b> z napredkom tega igralca. Na drugi napravi odpri Angleški zvezek, pri prostem mestu tapni <b>Uvozi napredek</b> in izberi to datoteko. Napredek na tej napravi ostane.",
      expSaved: "✓ Datoteka je shranjena med prenose.", expShared: "✓ Deljeno.", imp: "📥 Uvozi napredek", impOk: "✓ Napredek je uvožen:",
      impBad: "Te datoteke ne znam prebrati. Izberi datoteko, ki je bila shranjena iz Angleškega zvezka.",
      fileHead: "Angleški zvezek (akcijazavse.si) – napredek igralca:", fileHow: "Uvoz: odpri igro na www.akcijazavse.si, pri prostem mestu tapni »Uvozi napredek« in izberi to datoteko.",
    },
    en: {
      app: "English Notebook", level: "Unit", ideaBy: "Idea: Simon",
      tLearn: "LEARN", tQuiz: "LISTEN", tPrep: "WHERE?", tGap: "FILL IN", tPick: "QUESTION", tAnswer: "ANSWER", tRepeat: "REPEAT", tSay: "SAY",
      nLearn: "Meet the words", nQuiz: "Listen and pick", or: "or", nPick: "Listen and pick the answer", nAnswer: "Answer out loud", nRepeat: "Repeat out loud", nSay: "Say it in English",
      dLearn: "Look at the pictures and listen to the English.",
      dQuiz: "You hear English — tap the right picture.",
      dPrep: "Look at the picture and fill in the right word.",
      dPick: "You hear a question (no text) — look at the picture and pick the right answer.",
      dAnswer: "You hear a question — look at the picture and answer into the microphone with a whole sentence.",
      dRepeat: "Listen and repeat into the microphone. For gold stars you can slip only once.",
      dSay: "You see Slovenian — say it in English. No help!",
      mixName: "Big challenge", mixDesc: "Everything from this unit, mixed up.",
      next: "Next ›", prev: "‹", done: "Done ✓", again: "↻ Again", nextTask: "Next task ›", toChapter: "Back to chapter", toPath: "To the path",
      whatHear: "What do you hear?", prepQ: "Which word is missing?", pickQ: "Which answer is right?", ansTap: "Listen to the question, tap the microphone and answer with a whole sentence.", showQ: "Show the question", tapMic: "Tap the microphone and say it out loud.", listening: "Listening … speak now!",
      heard: "I heard:", tryAgain: "Try again.", almost: "Almost! Try again.", noHear: "I couldn't hear you. Tap the microphone and speak up.",
      netErr: "Speech recognition needs the internet. Try again.", bravo: ["Bravo!", "Great!", "Super!", "That's it!", "Correct!"],
      answer: "The right way to say it:", skip: "Skip ⏭", hint: "💡 Hint", sayName: "(add your own name)",
      micBlocked: "The microphone is not allowed. Allow it in the browser or switch to parent scoring.", useParent: "Let a parent score",
      recording: "Recording … tap again to stop.", judge: "Was it right?", yes: "✓ Right", no: "✗ Not yet", noMic: "The microphone cannot be used.",
      parentTip: "Say it out loud. A parent decides if it was right. 🎤 records you so you can hear yourself.",
      res3: "Excellent! Gold stars!", res3s: "Almost! For gold stars you can slip only once.", res12: "Good! For gold stars you can slip only once.",
      tipSay: "You can also say:", tipGen: "You can also say in English:", res0: "Practice makes perfect. Try again!", resLearn: "Now you know these words!",
      newBadge: "New badge!", badges: "Badges", badgeLocked: "Finish every chapter for the badge", badgeSilver: "Silver badge! Gold is waiting.", badgeGold: "Gold badge!",
      lvlBadge: "Unit badge", lvlNeed: "Finish every chapter of the unit (gold: all with gold stars).",
      settings: "Settings", optParent: "A parent scores (no speech recognition)", optSlow: "Slower speech", reset: "Erase progress", resetQ: "Really erase all progress?",
      srYes: "Speech recognition: available ✓", srNo: "Speech recognition is not available in this browser (use Chrome or Safari). A parent scores.",
      close: "Close", stars: "stars", days: "days in a row",
      who: "Who's playing?", howto: "📖 How to play", slotsSub: "Each player has their own progress, saved on this device.", newPlayer: "New player", slotFree: "Free slot", play: "Play ▶",
      player: "Player", nameQ: "What's your name?", pickAv: "Pick your animal:", start: "Start ▶", delQ: "Really delete this player and all their progress?", switchP: "Switch player",
      expBtn: "Download or share progress", expT: "Transfer progress", expShare: "📤 Share (e-mail, message …)", expSave: "💾 Save to this device",
      expNote: "You get the file <b>{f}</b> with this player's progress. On the other device open the English notebook, tap <b>Import progress</b> on a free slot and pick this file. The progress on this device stays.",
      expSaved: "✓ The file is saved in your downloads.", expShared: "✓ Shared.", imp: "📥 Import progress", impOk: "✓ Progress imported:",
      impBad: "I cannot read this file. Pick a file that was saved from the English notebook.",
      fileHead: "English notebook (akcijazavse.si) – progress of player:", fileHow: "Import: open the game at www.akcijazavse.si, tap \"Import progress\" on a free slot and pick this file.",
    },
  }[UI];

  /* ---------------- vsebina (iz zvezka) ---------------- */
  const C = (en, sl, e, o) => Object.assign({ en, sl, e }, o || {});
  const N = (n, en, sl) => ({ en, sl, n });
  const K = (en, sl, c) => ({ en, sl, c });
  // vprašanje → odgovor: sliši se vprašanje (q), sličica pove, kateri odgovor (en) je pravi
  const Q = (q, qsl, en, sl, e, o) => Object.assign({ q, qsl, en, sl, e }, o || {});
  // "has got": prav je tudi brez "got" ("A dog has four legs")
  const G = (en, sl, e, o) => Object.assign({ en, sl, e, a: [en.replace(" got", "")] }, o || {});
  const COL = { red: "#e53935", blue: "#1e63d6", green: "#2e9e4f", yellow: "#ffd92e", orange: "#ff8c1a", black: "#1c1c1c",
    pink: "#ff7fb6", purple: "#8e44c9", white: "#ffffff", brown: "#8a5a33", grey: "#9aa0a6" };

  const LEVELS = [
    {
      id: "L1", name: { sl: "Pozdravi in razred", en: "Hello & classroom" }, badge: "👋", color: "#ff8a5b",
      chapters: [
        { id: "greet", e: "👋", name: { sl: "Pozdravi", en: "Greetings" }, items: [
          C("Hello", "Živjo", "👋"), C("Goodbye", "Nasvidenje", "👋🚶"), C("Good morning", "Dobro jutro", "🌅"),
          C("Good afternoon", "Dober dan", "☀️"), C("Nice to meet you", "Me veseli", "🤝"),
          C("My name is …", "Ime mi je …", "🙂", { open: 1, say: "My name is" }),
        ] },
        { id: "polite", e: "🙏", name: { sl: "Vljudnost", en: "Polite words" }, items: [
          C("Please", "Prosim", "🙏"), C("Thank you", "Hvala", "🙇", { a: ["thanks"] }), C("You're welcome", "Ni za kaj", "👌", { a: ["your welcome"] }),
          C("Yes, please", "Ja, prosim", "👍"), C("No, thank you", "Ne, hvala", "🙅", { a: ["no thanks"] }), C("Excuse me", "Oprostite", "🙋"),
          C("Good morning, teacher", "Dobro jutro, učiteljica", "🌅👩‍🏫"), C("See you", "Se vidimo", "👋😀"),
        ] },
        { id: "howareyou", e: "😀", name: { sl: "Kako si?", en: "How are you?" }, items: [
          C("How are you?", "Kako si?", "💬"), C("I am happy", "Vesel sem", "😀"), C("I am glad", "Zadovoljen sem", "😊"),
          C("I am sad", "Žalosten sem", "😢"), C("I am angry", "Jezen sem", "😠"), C("I am tired", "Utrujen sem", "🥱"),
          C("I am bored", "Dolgčas mi je", "😑"), C("I am surprised", "Presenečen sem", "😮"), C("I am so-so", "Tako tako", "😐", { say: "I am so so" }),
          C("I'm fine, thank you", "Dobro sem, hvala", "😃👍", { a: ["I'm fine thanks"] }),
        ] },
        { id: "heshe", e: "👦", name: { sl: "Kako je on, kako je ona?", en: "He is, she is" }, items: [
          C("He is happy", "On je vesel", "👦😀"), C("She is sad", "Ona je žalostna", "👧😢"), C("He is angry", "On je jezen", "👦😠"),
          C("She is tired", "Ona je utrujena", "👧🥱"), C("He is bored", "Njemu je dolgčas", "👦😑"), C("She is surprised", "Ona je presenečena", "👧😮"),
          C("He is glad", "On je zadovoljen", "👦😊"), C("She is happy", "Ona je vesela", "👧😀"),
        ] },
        { id: "rules", e: "🤫", name: { sl: "Pravila v razredu", en: "Class rules" }, items: [
          C("Share", "Deli z drugimi", "🤲"), C("Be nice", "Bodi prijazen", "🌼"), C("Listen", "Poslušaj", "👂"),
          C("Clean up", "Pospravi", "🧺"), C("Be quiet", "Bodi tiho", "🤫"), C("Raise your hand", "Dvigni roko", "✋"),
        ] },
        { id: "classroom", e: "🚪", name: { sl: "V razredu", en: "In the classroom" }, items: [
          C("Sit down", "Usedi se", "🪑"), C("Stand up", "Vstani", "🧍"), C("Open the door", "Odpri vrata", "🚪"),
          C("Close the window", "Zapri okno", "🪟"), C("Clap your hands", "Zaploskaj", "👏"), C("Turn right", "Obrni se desno", "➡️"),
          C("Turn left", "Obrni se levo", "⬅️"), C("Open your book", "Odpri knjigo", "📖"), C("Close your book", "Zapri knjigo", "📕"),
        ] },
        { id: "instr1", e: "✂️", name: { sl: "Navodila 1", en: "Instructions 1" }, items: [
          C("Look", "Poglej", "👀"), C("Read", "Beri", "🤓📖"), C("Write", "Piši", "✏️"), C("Cut", "Reži", "✂️"),
          C("Colour", "Barvaj", "🖍️"), C("Stick", "Lepi", "@glue"), C("Draw", "Riši", "🎨"),
        ] },
        { id: "instr2", e: "👉", name: { sl: "Navodila 2", en: "Instructions 2" }, items: [
          C("Say", "Povej", "🗣️"), C("Touch", "Dotakni se", "👆"), C("Point", "Pokaži", "👉"), C("Find", "Poišči", "🔍"),
          C("Pick up", "Poberi", "🤏"), C("Sorry", "Oprosti", "😔"), C("Open your notebook", "Odpri zvezek", "📒"),
          C("Write your name", "Napiši svoje ime", "✍️"), C("Read a book", "Beri knjigo", "📚"),
        ] },
        { id: "mix1", e: "🎯", mix: 1 },
      ],
    },
    {
      id: "L2", name: { sl: "Barve in številke", en: "Colours & numbers" }, badge: "🌈", color: "#8e6bf0",
      chapters: [
        { id: "col1", e: "🖍️", name: { sl: "Barve 1", en: "Colours 1" }, items: [
          K("red", "rdeča", COL.red), K("blue", "modra", COL.blue), K("green", "zelena", COL.green),
          K("yellow", "rumena", COL.yellow), K("orange", "oranžna", COL.orange), K("black", "črna", COL.black),
        ] },
        { id: "col2", e: "🎨", name: { sl: "Barve 2", en: "Colours 2" }, items: [
          K("pink", "roza", COL.pink), K("purple", "vijolična", COL.purple), K("white", "bela", COL.white),
          K("brown", "rjava", COL.brown), K("grey", "siva", COL.grey),
        ] },
        { id: "num1", e: "🔢", name: { sl: "Številke 1–10", en: "Numbers 1–10" }, items: [
          N(1, "one", "ena"), N(2, "two", "dve"), N(3, "three", "tri"), N(4, "four", "štiri"), N(5, "five", "pet"),
          N(6, "six", "šest"), N(7, "seven", "sedem"), N(8, "eight", "osem"), N(9, "nine", "devet"), N(10, "ten", "deset"),
        ] },
        { id: "num2", e: "🔟", name: { sl: "Številke 11–20", en: "Numbers 11–20" }, items: [
          N(11, "eleven", "enajst"), N(12, "twelve", "dvanajst"), N(13, "thirteen", "trinajst"), N(14, "fourteen", "štirinajst"),
          N(15, "fifteen", "petnajst"), N(16, "sixteen", "šestnajst"), N(17, "seventeen", "sedemnajst"), N(18, "eighteen", "osemnajst"),
          N(19, "nineteen", "devetnajst"), N(20, "twenty", "dvajset"),
        ] },
        { id: "num3", e: "💯", name: { sl: "Številke do 100", en: "Numbers to 100" }, items: [
          N(30, "thirty", "trideset"), N(40, "forty", "štirideset"), N(50, "fifty", "petdeset"), N(60, "sixty", "šestdeset"),
          N(70, "seventy", "sedemdeset"), N(80, "eighty", "osemdeset"), N(90, "ninety", "devetdeset"), N(100, "a hundred", "sto"),
          N(21, "twenty-one", "enaindvajset"), N(33, "thirty-three", "triintrideset"), N(44, "forty-four", "štiriinštirideset"), N(55, "fifty-five", "petinpetdeset"),
        ] },
        { id: "age", e: "🎂", name: { sl: "Koliko si star?", en: "How old are you?" }, items: [
          C("How old are you?", "Koliko si star?", "🎂"), C("I'm five", "Star sem pet let", "🎂 5"), C("I'm three", "Star sem tri leta", "🎂 3"),
          C("I'm eight", "Star sem osem let", "🎂 8"), C("I'm four", "Star sem štiri leta", "🎂 4"), C("I'm one", "Star sem eno leto", "🎂 1"),
          C("I'm nine", "Star sem devet let", "🎂 9"),
        ] },
        { id: "mix2", e: "🎯", mix: 1 },
      ],
    },
    {
      id: "L3", name: { sl: "Šola", en: "School" }, badge: "🎒", color: "#1fb5a3",
      chapters: [
        { id: "things1", e: "🏫", name: { sl: "Šolske stvari 1", en: "School things 1" }, items: [
          C("school", "šola", "🏫"), C("teacher", "učiteljica", "👩‍🏫"), C("pupils", "učenci", "🧒👧"), C("school bag", "šolska torba", "🎒"),
          C("glue", "lepilo", "@glue"), C("pencil", "svinčnik", "✏️"), C("ruler", "ravnilo", "📏"), C("pen", "pero", "🖊️"), C("computer", "računalnik", "💻"),
        ] },
        { id: "things2", e: "📚", name: { sl: "Šolske stvari 2", en: "School things 2" }, items: [
          C("markers", "flomastri", "@markers"), C("books", "knjige", "📚"), C("rubber", "radirka", "@rubber", { a: ["eraser"] }),
          C("whiteboard", "tabla", "@board"), C("sponge", "goba", "🧽"), C("chalk", "kreda", "@chalk", { a: ["chalks"] }),
          C("pencil sharpener", "šilček", "@sharpener"), C("desk", "miza", "@desk"), C("chair", "stol", "🪑"),
        ] },
        { id: "things3", e: "✏️", name: { sl: "Šolske stvari 3", en: "School things 3" }, items: [
          C("coloured pencils", "barvice", "@cpencils"), C("pencil case", "peresnica", "@pencilcase"), C("scissors", "škarje", "✂️"),
          C("notebook", "zvezek", "📒"), C("timetable", "urnik", "@timetable"), C("workbook", "delovni zvezek", "📓"),
          C("paintbrush", "čopič", "🖌️"), C("crayon", "voščenka", "🖍️"), C("backpack", "nahrbtnik", "🎒"),
        ] },
        { id: "whats", e: "❓", name: { sl: "Kaj je to?", en: "What's this?" }, items: [
          C("What's this?", "Kaj je to?", "❓"), C("It's a book", "To je knjiga", "📕"), C("It's a pencil", "To je svinčnik", "✏️"),
          C("It's a pen", "To je pero", "🖊️"), C("It's a rubber", "To je radirka", "@rubber", { a: ["it's an eraser"] }),
          C("It's a desk", "To je miza", "@desk"), C("It's a bag", "To je torba", "🎒"), C("It's a ruler", "To je ravnilo", "📏"),
          C("It's a pencil case", "To je peresnica", "@pencilcase"),
        ] },
        { id: "mine", e: "🙋", name: { sl: "Moje in tvoje", en: "My and your" }, items: [
          C("It's my pencil", "To je moj svinčnik", "🙋 @pencil:" + COL.yellow), C("It's your pencil", "To je tvoj svinčnik", "👉 @pencil:" + COL.yellow),
          C("It's my grey pencil", "To je moj siv svinčnik", "🙋 @pencil:" + COL.grey), C("It's your brown desk", "To je tvoja rjava miza", "👉 @desk"),
          C("It's my red ruler", "To je moje rdeče ravnilo", "🙋 @ruler:" + COL.red), C("It's your blue crayon", "To je tvoja modra voščenka", "👉 @crayon:" + COL.blue),
          C("It's my green pencil case", "To je moja zelena peresnica", "🙋 @pencilcase:" + COL.green), C("It's your brown bag", "To je tvoja rjava torba", "👉 @bag:" + COL.brown),
        ] },
        { id: "colthings", e: "🌈", name: { sl: "Barvne stvari", en: "Coloured things" }, items: [
          C("It's a green pencil case", "To je zelena peresnica", "@pencilcase:" + COL.green),
          C("It's a blue crayon", "To je modra voščenka", "@crayon:" + COL.blue),
          C("It's a purple sharpener", "To je vijoličen šilček", "@sharpener:" + COL.purple),
          C("It's a brown bag", "To je rjava torba", "@bag:" + COL.brown),
          C("It's a red ruler", "To je rdeče ravnilo", "@ruler:" + COL.red),
          C("It's a grey pencil", "To je siv svinčnik", "@pencil:" + COL.grey),
        ] },
        { id: "whatcolour", e: "🎨", name: { sl: "Kakšne barve je?", en: "What colour is it?" }, items: [
          C("What colour is it?", "Kakšne barve je?", "🎨❓"), C("It's red", "Rdeče barve je", "🎨", { d: [COL.red] }), C("It's blue", "Modre barve je", "🎨", { d: [COL.blue] }),
          C("What colour is the pencil?", "Kakšne barve je svinčnik?", "@pencil:" + COL.grey + " ❓"), C("The pencil is grey", "Svinčnik je siv", "@pencil:" + COL.grey, { d: [COL.grey] }),
          C("The bag is brown", "Torba je rjava", "@bag:" + COL.brown, { d: [COL.brown] }), C("The ruler is red", "Ravnilo je rdeče", "@ruler:" + COL.red, { d: [COL.red] }),
          C("The pencil case is green", "Peresnica je zelena", "@pencilcase:" + COL.green, { d: [COL.green] }),
        ] },
        { id: "yesno", e: "✅", name: { sl: "Da ali ne?", en: "Yes or no?" }, items: [
          C("Is it a pen?", "Ali je to pero?", "🖊️❓"), C("Yes, it is.", "Da, je.", "✅"), C("No, it isn't.", "Ne, ni.", "❌"),
          C("Is it a book?", "Ali je to knjiga?", "📖❓"), C("Is it an eraser?", "Ali je to radirka?", "@rubber ❓"), C("Is it a pencil?", "Ali je to svinčnik?", "✏️❓"),
        ] },
        { id: "mix3", e: "🎯", mix: 1 },
      ],
    },
    {
      id: "L4", name: { sl: "Povedi", en: "Sentences" }, badge: "🏆", color: "#ef5d8f",
      chapters: [
        { id: "havegot", e: "🎒", name: { sl: "Imam, nimam", en: "Have got" }, items: [
          C("I have got a notebook", "Imam zvezek", "📒✅"), C("I haven't got a ruler", "Nimam ravnila", "📏❌"),
          C("I have got a pencil case", "Imam peresnico", "@pencilcase ✅"), C("I haven't got a pen", "Nimam peresa", "🖊️❌"),
          C("Have you got a pen?", "Ali imaš pero?", "🖊️❓"), C("Yes, I have.", "Da, imam.", "✅"), C("No, I haven't.", "Ne, nimam.", "❌"),
          C("What have you got in your school bag?", "Kaj imaš v šolski torbi?", "🎒❓"),
        ] },
        { id: "howmany", e: "🔢", name: { sl: "Koliko imaš?", en: "How many have you got?" }, items: [
          C("Have you got one pen?", "Ali imaš eno pero?", "🖊️❓"), C("Yes, I have one pen", "Da, imam eno pero", "🖊️✅"),
          C("I have got two pencils", "Imam dva svinčnika", "✏️✏️"), C("I have got three books", "Imam tri knjige", "📕📕📕"),
          C("I have got five crayons", "Imam pet voščenk", "🖍️ 5"), C("I have got a red ruler", "Imam rdeče ravnilo", "@ruler:" + COL.red + " ✅"),
          C("I have got two blue crayons", "Imam dve modri voščenki", "@crayon:" + COL.blue + " @crayon:" + COL.blue),
          C("I have got twelve coloured pencils", "Imam dvanajst barvic", "@cpencils 12"), C("I have got twenty markers", "Imam dvajset flomastrov", "@markers 20"),
        ] },
        { id: "where", e: "📍", name: { sl: "Kje je?", en: "Where is it?" }, items: [
          C("Where is the book?", "Kje je knjiga?", "📕❓"), C("The book is in the school bag", "Knjiga je v šolski torbi", "📕➡️🎒", { p: "in" }),
          C("The pen is on the desk", "Pero je na mizi", null, { st: ["🖊️", "@desk"], p: "on" }), C("The book is under the chair", "Knjiga je pod stolom", null, { st: ["🪑", "📕"], p: "under" }),
          C("Where is the pen?", "Kje je pero?", "🖊️❓"), C("The pen is under the desk", "Pero je pod mizo", null, { st: ["@desk", "🖊️"], p: "under" }),
          C("Where is the pencil?", "Kje je svinčnik?", "✏️❓"), C("The pencil is under the chair", "Svinčnik je pod stolom", null, { st: ["🪑", "✏️"], p: "under" }),
          C("The book is on the desk", "Knjiga je na mizi", null, { st: ["📕", "@desk"], p: "on" }),
          C("Where is the ruler?", "Kje je ravnilo?", "📏❓"), C("The ruler is in the school bag", "Ravnilo je v šolski torbi", "📏➡️🎒", { p: "in" }),
          C("Where is the sharpener?", "Kje je šilček?", "@sharpener ❓"), C("The sharpener is on the book", "Šilček je na knjigi", null, { st: ["@sharpener", "📕"], p: "on" }),
        ] },
        { id: "places", e: "🏫", name: { sl: "Šolski prostori", en: "School places" }, items: [
          C("classroom", "učilnica", "@board 🪑"), C("gym", "telovadnica", "🏀🥅"), C("library", "knjižnica", "📚🏛️"), C("school hall", "hodnik", "🚪🚪"),
          C("Is it a gym?", "Ali je to telovadnica?", "🏀🥅 ❓"), C("Is it a library?", "Ali je to knjižnica?", "📚🏛️ ❓"), C("Is it a classroom?", "Ali je to učilnica?", "@board 🪑 ❓"),
          C("Yes, it is.", "Da, je.", "✅"), C("No, it isn't.", "Ne, ni.", "❌"),
        ] },
        { id: "whereis", e: "🔎", name: { sl: "Kje je kdo?", en: "Where is everyone?" }, items: [
          C("Where is the teacher?", "Kje je učiteljica?", "👩‍🏫❓"), C("She is in the classroom", "Ona je v učilnici", "👩‍🏫 @board"),
          C("He is in the gym", "On je v telovadnici", "👨‍🏫🏀"), C("She is in the library", "Ona je v knjižnici", "👩📚"),
          C("Where is the pen?", "Kje je pero?", "🖊️❓"), C("It is on the desk", "Na mizi je", null, { st: ["🖊️", "@desk"] }),
          C("It is in the school bag", "V šolski torbi je", "🖊️➡️🎒"), C("It is under the chair", "Pod stolom je", null, { st: ["🪑", "🖊️"] }),
        ] },
        { id: "jobs", e: "🚌", name: { sl: "Poklici", en: "Jobs" }, items: [
          C("The teacher is in a classroom", "Učiteljica je v učilnici", "👩‍🏫"), C("The sports teacher works in a gym", "Učitelj telovadbe dela v telovadnici", "🤸🏀"),
          C("The librarian works in a library", "Knjižničarka dela v knjižnici", "👩‍💼🏛️"), C("The bus driver drives a bus", "Voznik vozi avtobus", "🚌"),
          C("The cleaner works in a school hall", "Čistilka dela na hodniku", "🧹🚪"),
          C("librarian", "knjižničarka", "👩‍💼📚"), C("bus driver", "voznik avtobusa", "🧑🚌"), C("cleaner", "čistilka", "🧹🪣"),
        ] },
        { id: "halloween", e: "🎃", name: { sl: "Noč čarovnic", en: "Halloween" }, items: [
          C("A pumpkin is orange", "Buča je oranžna", "🎃", { d: [COL.orange] }), C("A skeleton is pink", "Okostnjak je roza", "💀", { d: [COL.pink] }),
          C("Bats are yellow", "Netopirji so rumeni", "🦇🦇", { d: [COL.yellow] }),
          C("A witch is black and red", "Čarovnica je črna in rdeča", "🧙‍♀️", { d: [COL.black, COL.red] }), C("A mummy is green", "Mumija je zelena", "@mummy", { d: [COL.green] }),
          C("A vampire is grey and blue", "Vampir je siv in moder", "🧛", { d: [COL.grey, COL.blue] }), C("Candies are like the rainbow", "Bonboni so kot mavrica", "🍬🌈"),
        ] },
        { id: "cauldron", e: "🐸", name: { sl: "Čarovniški kotel", en: "The witch's cauldron" }, items: [
          C("Colour the cat black", "Pobarvaj mačko črno", "🐈", { d: [COL.black] }), C("Colour the frog green", "Pobarvaj žabo zeleno", "🐸", { d: [COL.green] }),
          C("Colour the spider brown", "Pobarvaj pajka rjavo", "🕷️", { d: [COL.brown] }), C("Colour the snake red and yellow", "Pobarvaj kačo rdeče in rumeno", "🐍", { d: [COL.red, COL.yellow] }),
          C("Colour the bubbles pink and purple", "Pobarvaj mehurčke roza in vijolično", "🫧", { d: [COL.pink, COL.purple] }),
          C("Colour the bat brown and grey", "Pobarvaj netopirja rjavo in sivo", "🦇", { d: [COL.brown, COL.grey] }),
          C("Colour the cauldron blue and orange", "Pobarvaj kotel modro in oranžno", "@cauldron", { d: [COL.blue, COL.orange] }),
        ] },
        { id: "mix4", e: "🎯", mix: 1 },
      ],
    },
    {
      // Po nasvetu učiteljice: otrok mora vprašanje SLIŠATI in odgovoriti s celo povedjo (ne samo kljukati).
      id: "L5", name: { sl: "Vprašanja in odgovori", en: "Questions & answers" }, badge: "💬", color: "#3b9cff",
      chapters: [
        { id: "qhow", e: "😀", qa: 1, name: { sl: "Kako si? Koliko si star?", en: "How are you? How old are you?" }, items: [
          Q("How are you?", "Kako si?", "I'm fine, thank you", "Dobro sem, hvala", "😃👍", { a: ["I am fine"] }),
          Q("How are you?", "Kako si?", "I am happy", "Vesel sem", "😀"), Q("How are you?", "Kako si?", "I am sad", "Žalosten sem", "😢"),
          Q("How are you?", "Kako si?", "I am tired", "Utrujen sem", "🥱"),
          Q("What's your name?", "Kako ti je ime?", "My name is …", "Ime mi je …", "🙂", { open: 1, say: "My name is" }),
          Q("How old are you?", "Koliko si star?", "I'm eight", "Star sem osem let", "🎂 8"), Q("How old are you?", "Koliko si star?", "I'm nine", "Star sem devet let", "🎂 9"),
          Q("Are you happy?", "Ali si vesel?", "Yes, I am.", "Da, sem.", "😀"), Q("Are you sad?", "Ali si žalosten?", "No, I'm not.", "Ne, nisem.", "😀"),
          Q("Are you tired?", "Ali si utrujen?", "Yes, I am.", "Da, sem.", "🥱"),
        ] },
        { id: "qwhat", e: "❓", qa: 1, name: { sl: "Kaj je to? Kakšne barve je?", en: "What's this? What colour is it?" }, items: [
          Q("What's this?", "Kaj je to?", "It's a book", "To je knjiga", "📕"), Q("What's this?", "Kaj je to?", "It's a pencil", "To je svinčnik", "✏️"),
          Q("What's this?", "Kaj je to?", "It's a ruler", "To je ravnilo", "📏"),
          Q("What colour is it?", "Kakšne barve je?", "It's red", "Rdeče barve je", "🎨", { d: [COL.red] }), Q("What colour is it?", "Kakšne barve je?", "It's blue", "Modre barve je", "🎨", { d: [COL.blue] }),
          Q("What colour is the pencil?", "Kakšne barve je svinčnik?", "The pencil is grey", "Svinčnik je siv", "@pencil:" + COL.grey, { d: [COL.grey], a: ["It's grey"] }),
          Q("What colour is the bag?", "Kakšne barve je torba?", "The bag is brown", "Torba je rjava", "@bag:" + COL.brown, { d: [COL.brown], a: ["It's brown"] }),
          Q("Is it a pen?", "Ali je to pero?", "Yes, it is.", "Da, je.", "🖊️"), Q("Is it a book?", "Ali je to knjiga?", "No, it isn't.", "Ne, ni.", "✏️"),
          Q("Is it a pencil?", "Ali je to svinčnik?", "Yes, it is.", "Da, je.", "✏️"),
        ] },
        { id: "qhave", e: "🎒", qa: 1, name: { sl: "Ali imaš?", en: "Have you got?" }, items: [
          Q("Have you got a pen?", "Ali imaš pero?", "Yes, I have.", "Da, imam.", "🖊️✅"), Q("Have you got a ruler?", "Ali imaš ravnilo?", "No, I haven't.", "Ne, nimam.", "📏❌"),
          Q("Have you got a notebook?", "Ali imaš zvezek?", "Yes, I have.", "Da, imam.", "📒✅"), Q("Have you got a pencil case?", "Ali imaš peresnico?", "No, I haven't.", "Ne, nimam.", "@pencilcase ❌"),
          Q("Have you got a rubber?", "Ali imaš radirko?", "Yes, I have.", "Da, imam.", "@rubber ✅"), Q("Have you got scissors?", "Ali imaš škarje?", "No, I haven't.", "Ne, nimam.", "✂️❌"),
          Q("What have you got in your school bag?", "Kaj imaš v šolski torbi?", "I have got a book", "Imam knjigo", "🎒 📕", { a: ["I have a book"] }),
          Q("What have you got in your school bag?", "Kaj imaš v šolski torbi?", "I have got two pencils", "Imam dva svinčnika", "🎒 ✏️✏️", { a: ["I have two pencils"] }),
          Q("What have you got in your school bag?", "Kaj imaš v šolski torbi?", "I have got a red ruler", "Imam rdeče ravnilo", "🎒 @ruler:" + COL.red, { a: ["I have a red ruler"] }),
        ] },
        { id: "qwhere", e: "🔎", qa: 1, name: { sl: "Kje je?", en: "Where is?" }, items: [
          Q("Where is the teacher?", "Kje je učiteljica?", "She is in the classroom", "Ona je v učilnici", "👩‍🏫 @board", { a: ["The teacher is in the classroom"] }),
          Q("Where is the sports teacher?", "Kje je učitelj telovadbe?", "He is in the gym", "On je v telovadnici", "👨‍🏫🏀", { a: ["The sports teacher is in the gym"] }),
          Q("Where is the librarian?", "Kje je knjižničarka?", "She is in the library", "Ona je v knjižnici", "👩📚", { a: ["The librarian is in the library"] }),
          Q("Where is the pen?", "Kje je pero?", "It is on the desk", "Na mizi je", null, { st: ["🖊️", "@desk"], a: ["The pen is on the desk"] }),
          Q("Where is the book?", "Kje je knjiga?", "It is in the school bag", "V šolski torbi je", "📕➡️🎒", { a: ["The book is in the school bag"] }),
          Q("Where is the pencil?", "Kje je svinčnik?", "It is under the chair", "Pod stolom je", null, { st: ["🪑", "✏️"], a: ["The pencil is under the chair"] }),
          Q("Where is the book?", "Kje je knjiga?", "It is on the desk", "Na mizi je", null, { st: ["📕", "@desk"], a: ["The book is on the desk"] }),
          Q("Is it a gym?", "Ali je to telovadnica?", "Yes, it is.", "Da, je.", "🏀🥅"), Q("Is it a library?", "Ali je to knjižnica?", "No, it isn't.", "Ne, ni.", "@board 🪑"),
        ] },
        { id: "amhave", e: "🧩", types: ["learn", "prep"], gap: ["am", "is", "have got"], name: { sl: "am, is ali have got?", en: "am, is or have got?" }, items: [
          C("I am happy", "Vesel sem", "😀", { p: "am" }), C("I have got a notebook", "Imam zvezek", "📒✅", { p: "have got" }), C("It is a book", "To je knjiga", "📕", { p: "is" }),
          C("I am tired", "Utrujen sem", "🥱", { p: "am" }), C("I have got two pencils", "Imam dva svinčnika", "✏️✏️", { p: "have got" }), C("She is sad", "Ona je žalostna", "👧😢", { p: "is" }),
          C("I am eight", "Star sem osem let", "🎂 8", { p: "am" }), C("I have got a red ruler", "Imam rdeče ravnilo", "@ruler:" + COL.red + " ✅", { p: "have got" }),
          C("The pencil is grey", "Svinčnik je siv", "@pencil:" + COL.grey, { d: [COL.grey], p: "is" }), C("He is in the gym", "On je v telovadnici", "👨‍🏫🏀", { p: "is" }),
        ] },
        { id: "mix5", e: "🎯", mix: 1, qa: 1 },
      ],
    },
    {
      // Naprej: temi, ki ju je učiteljica napovedala (vreme, živali; is / has got / can). Besedišče se uskladi z zvezkom, ko pride snov.
      id: "L6", name: { sl: "Vreme in živali", en: "Weather & animals" }, badge: "🐶", color: "#f59f1a",
      chapters: [
        { id: "weather", e: "☀️", name: { sl: "Vreme", en: "Weather" }, items: [
          C("What's the weather like?", "Kakšno je vreme?", "🌦️❓"), C("It's sunny", "Sončno je", "☀️"), C("It's rainy", "Deževno je", "🌧️"),
          C("It's cloudy", "Oblačno je", "☁️"), C("It's windy", "Vetrovno je", "💨"), C("It's snowy", "Sneži", "❄️"),
          C("It's hot", "Vroče je", "🥵"), C("It's cold", "Mrzlo je", "🥶"),
        ] },
        { id: "animals", e: "🐾", name: { sl: "Živali", en: "Animals" }, items: [
          C("dog", "pes", "🐶"), C("cat", "mačka", "🐱"), C("bird", "ptica", "🐦"), C("fish", "riba", "🐟"), C("frog", "žaba", "🐸"),
          C("rabbit", "zajec", "🐰"), C("horse", "konj", "🐴"), C("snake", "kača", "🐍"), C("spider", "pajek", "🕷️"),
        ] },
        { id: "itsa", e: "🐶", name: { sl: "To je pes", en: "It's a dog" }, items: [
          C("What's this?", "Kaj je to?", "🐾❓"), C("It's a dog", "To je pes", "🐶"), C("It's a cat", "To je mačka", "🐱"), C("It's a bird", "To je ptica", "🐦"),
          C("It's a fish", "To je riba", "🐟"), C("It's a frog", "To je žaba", "🐸"), C("It's a rabbit", "To je zajec", "🐰"), C("It's a horse", "To je konj", "🐴"),
        ] },
        { id: "hasgot", e: "🦵", name: { sl: "Kaj ima?", en: "Has got" }, items: [
          G("A dog has got four legs", "Pes ima štiri noge", "🐕 4"), G("A bird has got two legs", "Ptica ima dve nogi", "🐦 2"),
          G("A spider has got eight legs", "Pajek ima osem nog", "🕷️ 8"), G("A snake has got no legs", "Kača nima nog", "🐍 0"),
          G("A cat has got a tail", "Mačka ima rep", "🐈"), G("A rabbit has got long ears", "Zajec ima dolga ušesa", "🐇"), G("A bird has got wings", "Ptica ima krila", "🕊️"),
        ] },
        { id: "can", e: "🕊️", name: { sl: "Kaj zna?", en: "Can" }, items: [
          C("A bird can fly", "Ptica zna leteti", "🐦☁️"), C("A fish can swim", "Riba zna plavati", "🐟🌊"), C("A frog can jump", "Žaba zna skakati", "🐸⬆️"),
          C("A dog can run", "Pes zna teči", "🐕💨"), C("A cat can climb", "Mačka zna plezati", "🐈🌳"), C("A horse can run", "Konj zna teči", "🐎💨"),
          C("A dog can swim", "Pes zna plavati", "🐕🌊"),
        ] },
        { id: "iscan", e: "🧩", types: ["learn", "prep"], gap: ["is", "has got", "can"], name: { sl: "is, has got ali can?", en: "is, has got or can?" }, items: [
          C("It is sunny", "Sončno je", "☀️", { p: "is" }), C("A dog has got four legs", "Pes ima štiri noge", "🐕 4", { p: "has got" }), C("A bird can fly", "Ptica zna leteti", "🐦☁️", { p: "can" }),
          C("It is a dog", "To je pes", "🐶", { p: "is" }), C("A cat has got a tail", "Mačka ima rep", "🐈", { p: "has got" }), C("A fish can swim", "Riba zna plavati", "🐟🌊", { p: "can" }),
          C("The frog is green", "Žaba je zelena", "🐸", { d: [COL.green], p: "is" }), C("A spider has got eight legs", "Pajek ima osem nog", "🕷️ 8", { p: "has got" }),
          C("A frog can jump", "Žaba zna skakati", "🐸⬆️", { p: "can" }),
        ] },
        { id: "mix6", e: "🎯", mix: 1 },
      ],
    },
  ];
  LEVELS.forEach((L) => L.chapters.forEach((ch) => { if (ch.mix) ch.name = { sl: S.mixName, en: S.mixName }; }));
  // Kratko besedo prepoznavalnik lažje razume skupaj z drugo ("red pencil case"), zato pri kratkih
  // besedah takoj ponudimo primer iz besedišča igre. Ujemanje to že sprejme: dodatne besede ne motijo.
  const EXAMPLE = {
    red: ["red pencil case", "rdeča peresnica"], blue: ["blue crayon", "modra voščenka"], green: ["green frog", "zelena žaba"], yellow: ["yellow pencil", "rumen svinčnik"], orange: ["orange pumpkin", "oranžna buča"], black: ["black cat", "črna mačka"],
    pink: ["pink bubbles", "roza mehurčki"], purple: ["purple sharpener", "vijoličen šilček"], white: ["white chalk", "bela kreda"], brown: ["brown bag", "rjava torba"], grey: ["grey pencil", "siv svinčnik"],
    one: ["one book", "ena knjiga"], two: ["two pens", "dve peresi"], three: ["three pencils", "trije svinčniki"], four: ["four chairs", "štirje stoli"], five: ["five books", "pet knjig"], six: ["six crayons", "šest voščenk"], seven: ["seven markers", "sedem flomastrov"],
    eight: ["eight rulers", "osem ravnil"], nine: ["nine notebooks", "devet zvezkov"], ten: ["ten pencils", "deset svinčnikov"], eleven: ["eleven books", "enajst knjig"], twelve: ["twelve crayons", "dvanajst voščenk"], twenty: ["twenty pencils", "dvajset svinčnikov"],
    thirty: ["thirty books", "trideset knjig"], forty: ["forty chairs", "štirideset stolov"], fifty: ["fifty pencils", "petdeset svinčnikov"], sixty: ["sixty books", "šestdeset knjig"],
    school: ["our school", "naša šola"], glue: ["white glue", "belo lepilo"], pencil: ["yellow pencil", "rumen svinčnik"], ruler: ["red ruler", "rdeče ravnilo"], pen: ["blue pen", "modro pero"], books: ["five books", "pet knjig"], rubber: ["pink rubber", "roza radirka"],
    sponge: ["yellow sponge", "rumena goba"], chalk: ["white chalk", "bela kreda"], desk: ["brown desk", "rjava miza"], chair: ["brown chair", "rjav stol"], crayon: ["blue crayon", "modra voščenka"], pupils: ["ten pupils", "deset učencev"],
    look: ["Look and listen", "Poglej in poslušaj"], read: ["Read and write", "Beri in piši"], write: ["Write and draw", "Piši in riši"], cut: ["Cut and stick", "Reži in lepi"], colour: ["Colour the cat", "Pobarvaj mačko"], stick: ["Cut and stick", "Reži in lepi"],
    draw: ["Draw a cat", "Nariši mačko"], say: ["Say hello", "Reci živjo"], touch: ["Touch your book", "Dotakni se knjige"], point: ["Point to the door", "Pokaži na vrata"], find: ["Find your pencil", "Poišči svoj svinčnik"], share: ["Share your crayons", "Deli svoje voščenke"],
    please: ["Sit down, please", "Usedi se, prosim"], gym: ["in the gym", "v telovadnici"],
    dog: ["brown dog", "rjav pes"], cat: ["black cat", "črna mačka"], bird: ["blue bird", "modra ptica"], fish: ["orange fish", "oranžna riba"], frog: ["green frog", "zelena žaba"],
    rabbit: ["white rabbit", "bel zajec"], horse: ["brown horse", "rjav konj"], snake: ["green snake", "zelena kača"], spider: ["black spider", "črn pajek"],
    listen: ["Look and listen", "Poglej in poslušaj"], sorry: ["I'm sorry", "Žal mi je"], hello: ["Hello, teacher", "Živjo, učiteljica"],
  };
  LEVELS.forEach((L) => L.chapters.forEach((ch) => (ch.items || []).forEach((it) => {
    const ex = EXAMPLE[it.en.toLowerCase()];
    if (ex) { it.tip = ex[0]; it.tipSl = ex[1]; }   // angleški primer + slovenski prevod (za nalogo "Povej")
  })));

  const SV = (b) => '<svg class="az-svg" viewBox="0 0 64 64" fill="none" stroke="#2b2b2b" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">' + b + "</svg>";
  const tri = (f) => [10, 27, 44].map((x, i) => f(x, [COL.red, COL.blue, COL.green][i])).join("");
  const SVG = {
    rubber: () => SV('<g transform="rotate(-20 32 32)"><rect x="9" y="21" width="46" height="22" rx="4" fill="#f7a6c0"/><path d="M27 21v22H13a4 4 0 0 1-4-4V25a4 4 0 0 1 4-4z" fill="#6fb6ff"/></g>'),
    sharpener: (c) => SV('<path d="M10 22h32l12 9v8l-12 9H10z" fill="' + (c || "#ff8a5b") + '"/><circle cx="23" cy="35" r="7" fill="#3a3a3a"/><rect x="34" y="27" width="13" height="5" fill="#e3e3e3"/>'),
    pencilcase: (c) => SV('<rect x="5" y="19" width="54" height="28" rx="13" fill="' + (c || "#5bc0be") + '"/><path d="M13 28h36" stroke-dasharray="3 4"/><circle cx="52" cy="28" r="3" fill="#ffd166"/>'),
    chalk: () => SV('<rect x="8" y="14" width="32" height="10" rx="2" fill="#fff" transform="rotate(18 24 19)"/><rect x="22" y="30" width="32" height="10" rx="2" fill="#ffe08a" transform="rotate(-14 38 35)"/><rect x="8" y="44" width="32" height="10" rx="2" fill="#bfe3ff" transform="rotate(8 24 49)"/>'),
    board: () => SV('<rect x="6" y="9" width="52" height="36" rx="3" fill="#fff"/><rect x="14" y="45" width="36" height="6" fill="#c9c9c9"/><path d="M14 21h20M14 30h28" stroke="#3b82f6" stroke-width="3"/>'),
    desk: () => SV('<path d="M13 27v26M51 27v26" stroke-width="4"/><rect x="5" y="19" width="54" height="9" rx="2" fill="#c98b4a"/><rect x="33" y="28" width="17" height="12" fill="#e0a868"/>'),
    glue: () => SV('<rect x="22" y="18" width="20" height="38" rx="3" fill="#fff"/><rect x="23.5" y="30" width="17" height="13" fill="#e53935" stroke="none"/><rect x="24" y="7" width="16" height="11" rx="2" fill="#e53935"/>'),
    // flomastri: trije, s pokrovčki
    markers: () => SV(tri((x, c) => '<rect x="' + x + '" y="22" width="11" height="36" rx="3" fill="' + c + '"/><rect x="' + (x + 1.5) + '" y="6" width="8" height="16" rx="2.5" fill="' + c + '"/><path d="M' + x + " 30h11" + '"/>')),
    // barvice: trije ošiljeni svinčniki v barvah
    cpencils: () => SV(tri((x, c) => '<rect x="' + x + '" y="24" width="11" height="34" fill="' + c + '"/><path d="M' + x + " 24l5.5-15 5.5 15z" + '" fill="#f3d9a4"/><path d="M' + (x + 3.6) + " 14.2l1.9-5.2 1.9 5.2z" + '" fill="' + c + '" stroke="none"/>')),
    crayon: (c) => SV('<g transform="rotate(-40 32 32)"><path d="M50 26l10 6-10 6z" fill="' + c + '"/><rect x="6" y="24" width="44" height="16" rx="2" fill="' + c + '"/><rect x="17" y="24" width="22" height="16" fill="#fff" opacity=".5" stroke="none"/><path d="M17 24v16M39 24v16"/></g>'),
    bag: (c) => SV('<path d="M24 15v-4a8 8 0 0 1 16 0v4"/><rect x="12" y="14" width="40" height="43" rx="12" fill="' + c + '"/><rect x="20" y="35" width="24" height="15" rx="4" fill="#fff" opacity=".35"/><path d="M20 26h24"/>'),
    ruler: (c) => SV('<g transform="rotate(-30 32 32)"><rect x="3" y="24" width="58" height="16" rx="2" fill="' + c + '"/><path d="M11 24v6M19 24v9M27 24v6M35 24v9M43 24v6M51 24v9"/></g>'),
    pencil: (c) => SV('<g transform="rotate(-40 32 32)"><rect x="5" y="25" width="39" height="14" fill="' + c + '"/><path d="M44 25l15 7-15 7z" fill="#f3d9a4"/><path d="M54 29.6l5 2.4-5 2.4z" fill="#2b2b2b"/><rect x="5" y="25" width="8" height="14" fill="#f7a6c0"/></g>'),
    timetable: () => SV('<rect x="6" y="9" width="52" height="46" rx="3" fill="#fff"/><path d="M6 20V12a3 3 0 0 1 3-3h46a3 3 0 0 1 3 3v8z" fill="#ffd166"/><rect x="19" y="20" width="13" height="12" fill="#6fb6ff" stroke="none"/><rect x="32" y="32" width="13" height="11" fill="#f7a6c0" stroke="none"/><rect x="45" y="20" width="13" height="12" fill="#9be0a8" stroke="none"/><rect x="19" y="43" width="13" height="12" fill="#ffb37a" stroke="none"/><path d="M6 20h52M6 32h52M6 43h52M19 9v46M32 9v46M45 9v46" stroke-width="2"/>'),
    mummy: () => SV('<rect x="18" y="5" width="28" height="27" rx="12" fill="#7ccf6b"/><rect x="13" y="30" width="38" height="29" rx="8" fill="#7ccf6b"/><path d="M19 12h26M14 39h36M14 47h36M19 55h26" stroke-width="2"/><rect x="22" y="17" width="20" height="9" rx="3" fill="#2b2b2b"/><circle cx="28" cy="21.5" r="2" fill="#fff" stroke="none"/><circle cx="36" cy="21.5" r="2" fill="#fff" stroke="none"/>'),
    cauldron: () => SV('<path d="M19 53l-5 7M45 53l5 7"/><path d="M9 24c-5 17 4 33 23 33s28-16 23-33z" fill="#1e63d6"/><ellipse cx="32" cy="23" rx="25" ry="6.5" fill="#ff8c1a"/>'),
  };

  /* ---------------- stanje ---------------- */
  // Trije shranjevalni sloti (igralci) na eni napravi; vsak ima svoj napredek.
  const KEY = "azv-az-slots", NSLOTS = 3;
  const AVATARS = ["🦊", "🐼", "🦁", "🐸", "🐙", "🦄", "🐯", "🐧"];
  const fresh = (name, av) => ({ name: name || "", av: av || AVATARS[0], tasks: {}, streak: { d: "", c: 0 }, spoken: 0, badges: {}, opts: { parent: false, slow: false }, level: 0 });
  const book = { v: 2, slots: [] };
  for (let i = 0; i < NSLOTS; i++) book.slots.push(null);
  try {
    const b = JSON.parse(store.get(KEY));
    if (b && Array.isArray(b.slots)) for (let i = 0; i < NSLOTS; i++) {
      const o = b.slots[i];
      if (!o || typeof o.tasks !== "object") continue;
      const st = Object.assign(fresh(), o);
      // stari zapisi (pred stopnjo "tri sive"): 3 je pomenilo zlato → zdaj 4
      if (!b.v) Object.keys(st.tasks).forEach((k) => { if (st.tasks[k] && st.tasks[k].s === 3) st.tasks[k].s = 4; });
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

  const TYPES = ["learn", "quiz", "repeat", "say"], TYPES_PREP = ["learn", "quiz", "prep", "repeat", "say"];
  const PREPS = ["in", "on", "under"];
  const TYPES_QA = ["learn", "pick", "answer"], YES = ["Yes, I am.", "Yes, I have.", "Yes, it is."], NO = ["No, I'm not.", "No, I haven't.", "No, it isn't."];
  // poglavje z vprašanji (qa): poslušaj vprašanje → izberi odgovor → odgovori na glas;
  // poglavje s povedmi z vrzeljo (p) ima še nalogo "vstavi besedico"; ch.types = izrecno določene naloge
  const taskTypes = (ch) => ch.types || (ch.qa ? (ch.mix ? ["pick", "answer"] : TYPES_QA) : ch.mix ? ["quiz", "say"] : ch.items.filter((i) => i.p).length >= 4 ? TYPES_PREP : TYPES);
  const gapOpts = (ch) => ch.gap || PREPS;
  const gapName = (ch) => { const o = gapOpts(ch); return o.slice(0, -1).join(", ") + " " + S.or + " " + o[o.length - 1] + "?"; };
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
    const had = state.badges || {};   // že zaslužena značka ostane, tudi če sklop pozneje dobi novo nalogo
    if (had[L.id + ":gold"] || (inf.every((i) => i.complete) && inf.every((i) => i.gold))) return "gold";
    return had[L.id + ":silver"] || inf.every((i) => i.complete) ? "silver" : "none";
  }
  const levelItems = (L) => L.chapters.reduce((a, ch) => a.concat(ch.types ? [] : ch.items || []), []);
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
      if (list.length) return list.find((v) => /google|natural|daniel|kate|serena|samantha|karen/i.test(v.name)) || list[0];
    }
    return null;
  }
  const hasSl = () => !!pickVoice(["sl"]);
  function speak(text, lang, slow, keep) {   // keep: ne prekini prejšnje povedi (vprašanje, nato odgovor)
    if (!synth) return;
    try {
      if (!keep) synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const v = lang === "sl" ? pickVoice(["sl"]) : pickVoice(["en-gb", "en-us", "en"]);
      if (v) { u.voice = v; u.lang = v.lang.replace("_", "-"); } else u.lang = lang === "sl" ? "sl-SI" : "en-GB";
      u.rate = slow ? 0.6 : state.opts.slow ? 0.72 : 0.9;
      synth.speak(u);
    } catch (e) {}
  }
  const ttsText = (it) => it.say || it.en.replace(/…/g, "");
  const sayEn = (it, slow) => speak(ttsText(it), "en", slow);
  const sayQ = (it, slow) => speak(it.q, "en", slow);
  const sayBoth = (it, slow) => { if (it.q) { sayQ(it, slow); speak(ttsText(it), "en", slow, true); } else sayEn(it, slow); };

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
  const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
  const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
  function numWords(n) {
    if (n < 20) return ONES[n];
    if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? " " + ONES[n % 10] : "");
    return n === 100 ? "one hundred" : String(n);
  }
  // enako zveneče besede in pogoste zamenjave prepoznavalnika
  const CANON = {
    to: "two", too: "two", for: "four", fore: "four", ate: "eight", won: "one", write: "right", rite: "right", wright: "right",
    read: "red", reed: "red", blew: "blue", gray: "grey", color: "colour", colors: "colours", colored: "coloured",
    hallo: "hello", hullo: "hello", helo: "hello", tree: "three", free: "three", its: "it is", im: "i am", whats: "what is",
    isnt: "is not", havent: "have not", eraser: "rubber", erasers: "rubbers",
  };
  function norm(s) {
    s = String(s).toLowerCase().replace(/[’‘`]/g, "'").replace(/\b(\d{1,3})\b/g, (m) => numWords(+m));
    s = s.replace(/\bi'm\b/g, "i am").replace(/\b(it|what|that|where|he|she)'s\b/g, "$1 is").replace(/n't\b/g, " not");
    s = s.replace(/\b(you|we|they)'re\b/g, "$1 are").replace(/\b(i|you|we|they)'ve\b/g, "$1 have");
    s = s.replace(/'/g, "").replace(/[^a-z]+/g, " ").trim();
    s = s.split(" ").map((t) => CANON[t] || t).join(" ");
    return s.replace(/\ba hundred\b/g, "one hundred").replace(/\bhave not\b/g, "have not").trim();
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
    [it.en].concat(it.a || []).forEach((t) => { PHRASES[norm(t)] = 1; norm(t).split(" ").forEach((w) => { VOC[w] = 1; }); }))));
  function tokOk(t, h) {
    if (t === h || t === h + "s" || h === t + "s") return true;   // ednina/množina
    if (VOC[h]) return false;
    const d = lev(t, h), L = t.length;
    if (L <= 3) return d <= 1 && h.length >= 2 && h[0] === t[0];
    return d <= (L <= 7 ? 1 : 2);
  }
  const ART = { a: 1, an: 1, the: 1 };
  function matchOne(target, heard, open) {
    const t = norm(target), a = norm(heard);
    if (!a || !t) return 0;
    const td = t.replace(/ /g, ""), ad = a.replace(/ /g, "");
    if (a === t || ad === td) return 1;
    // dodatne besede okoli so v redu ("red pencil case" za "red"), razen če je slišano natanko DRUG izraz
    // iz igre ("thirty-three" ni "thirty", "pencil case" ni "pencil")
    if ((" " + a + " ").indexOf(" " + t + " ") >= 0 && !PHRASES[a]) return 1;
    if (open) return 0;
    const same = (x, y) => x.length === y.length && x.every((w, i) => tokOk(w, y[i]));
    const tt = t.split(" "), at = a.split(" ");
    if (same(tt, at)) return 1;
    if (tt.length > 1 && same(tt.filter((w) => !ART[w]), at.filter((w) => !ART[w]))) return 1;   // izpuščen člen
    return Math.min(0.95, 1 - lev(ad, td) / Math.max(td.length, ad.length));
  }
  function matchItem(it, alts) {
    const targets = [it.say && it.open ? it.say : it.en].concat(it.a || []);
    let best = 0;
    (alts || []).forEach((h) => targets.forEach((t) => { best = Math.max(best, matchOne(t, h, it.open)); }));
    return { ok: best >= 1, score: best };
  }

  /* ---------------- pomožno ---------------- */
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
  // Niz sličice: emojiji in/ali risbice "@ime" oz. "@ime:#barva", ločeni s presledki ("@rubber ❓").
  function glyphs(str) {
    let html = "", n = 0;
    String(str).split(" ").forEach((t) => {
      if (!t) return;
      if (t[0] === "@") { const p = t.slice(1).split(":"); html += (SVG[p[0]] || SVG.rubber)(p[1]); n++; }
      else if (/^\d+$/.test(t)) { html += "&#8201;" + t; n++; }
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
  const XAPP = "azv-angleski-zvezek";
  function exportFile(st, i) {
    const slug = (st.name || S.player + " " + (i + 1)).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "igralec";
    const body = S.fileHead + " " + slotName(st, i) + "\n" + S.fileHow + "\n\n" +
      JSON.stringify({ app: XAPP, v: book.v, at: dayStr(new Date()), player: st }) + "\n";
    return new File([body], "angleski-zvezek-" + slug + ".txt", { type: "text/plain" });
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
    const txt = window.AZV && window.AZV.t ? window.AZV.t("az_hint") : "";
    if (!txt || txt === "az_hint") return "";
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
    prep: { tag: S.tPrep, name: "", desc: S.dPrep, e: "📍", bg: "linear-gradient(135deg,#8e6bf0,#c3a8ff)" },
    pick: { tag: S.tPick, name: S.nPick, desc: S.dPick, e: "👂", bg: "linear-gradient(135deg,#3b9cff,#7fd0ff)" },
    answer: { tag: S.tAnswer, name: S.nAnswer, desc: S.dAnswer, e: "💬", bg: "linear-gradient(135deg,#ef5d8f,#ff9bb8)" },
    repeat: { tag: S.tRepeat, name: S.nRepeat, desc: S.dRepeat, e: "🦜", bg: "linear-gradient(135deg,#ff9d4d,#ffcf70)" },
    say: { tag: S.tSay, name: S.nSay, desc: S.dSay, e: "🎤", bg: "linear-gradient(135deg,#ef5d8f,#ff9bb8)" },
  };
  const tName = (ch, type) => (type === "prep" ? gapName(ch) : TMETA[type].name);
  const tTag = (ch, type) => (type === "prep" && ch.gap ? S.tGap : TMETA[type].tag);
  function showChapter(L, ch) {
    stopAll();
    const inf = chInfo(ch);
    let cards = "";
    taskTypes(ch).forEach((type) => {
      const m = TMETA[type], s = tStars(ch, type), cls = s >= GOLD ? (type === "learn" ? "seen" : "gold") : s > 0 ? "done" : "";
      cards += '<button class="az-card az-task ' + cls + '" data-task="' + type + '">' +
        '<span class="az-card-img" style="background:' + m.bg + '"><span>' + (type === "prep" && ch.gap ? "🧩" : m.e) + "</span></span>" +
        '<span class="az-card-body"><span class="az-cat">' + tTag(ch, type) + '</span><span class="az-card-title">' + tName(ch, type) + "</span>" +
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
    const qa = type === "pick" || type === "answer";
    const pool = (ch.mix ? levelItems(L) : ch.items).filter((i) => (qa ? i.q : type === "prep" ? i.p : type === "learn" || type === "repeat" || !i.open));
    let items = ch.mix ? shuffle(pool).slice(0, 10) : type === "learn" ? pool.slice() : shuffle(pool);
    const ctx = { L, ch, type, items, pool };
    if (type === "learn") runLearn(ctx); else if (type === "quiz") runQuiz(ctx); else if (type === "prep") runPrep(ctx); else if (type === "pick") runPick(ctx); else runSpeak(ctx);
  }
  const tHead = (i, n) => '<div class="az-thead"><button class="az-back" data-a="quit" aria-label="quit">✕</button><div class="az-prog"><i style="width:' + Math.round((i / n) * 100) + '%"></i></div><span class="az-count">' + Math.min(i + 1, n) + "/" + n + "</span></div>";
  const tipHtml = (it) => S.tipSay + " <b>" + esc(it.tip) + "</b> 🔊";
  const slLine = (it) => '<div class="az-sl"><span class="az-flag">SLO</span> ' + esc(it.sl) + (it.open ? ' <small>' + S.sayName + "</small>" : "") + (hasSl() ? ' <button class="az-mini" data-a="sl" aria-label="slovensko">🔊</button>' : "") + "</div>";

  // vrstica z vprašanjem: skrita ("? ? ?"), dokler ga otrok samo posluša
  const qLine = (it, shown) => '<div class="az-qline' + (shown ? "" : " hid") + '" id="az-ql">❓ <span id="az-qt">' + (shown ? esc(it.q) : "? ? ?") + '</span><small id="az-qs">' + (shown ? esc(it.qsl) : "") + "</small></div>";
  function showQ(it) {
    const el = root.querySelector("#az-ql");
    if (el) { el.classList.remove("hid"); root.querySelector("#az-qt").textContent = it.q; root.querySelector("#az-qs").textContent = it.qsl; }
  }

  function runLearn(ctx) {
    let i = 0;
    const draw = () => {
      const it = ctx.items[i], last = i === ctx.items.length - 1;
      screen("az-task", tHead(i, ctx.items.length) +
        '<div class="az-ex"><div class="az-pic">' + pic(it) + "</div>" + (it.q ? qLine(it, true) : "") + '<div class="az-en"><span class="az-flag en">ANG</span> ' + esc(it.en) + "</div>" + slLine(it) +
        '<div class="az-actions"><button class="az-round" data-a="prev"' + (i ? "" : " disabled") + ">‹</button>" +
        '<button class="az-round big" data-a="hear">🔊</button><button class="az-round" data-a="slow" aria-label="slow">🐢</button></div>' +
        '<button class="az-btn" data-a="next">' + (last ? S.done : S.next) + "</button></div>",
        (e) => {
          const a = act(e, "data-a");
          if (a === "hear") sayBoth(it); else if (a === "slow") sayBoth(it, true); else if (a === "sl") speak(it.sl.replace(/…/g, ""), "sl");
          else if (a === "prev" && i) { i--; draw(); }
          else if (a === "next") { if (last) finishTask(ctx, 1); else { i++; draw(); } }
          else if (a === "quit") showChapter(ctx.L, ctx.ch);
        });
      sayBoth(it);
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
      const others = shuffle(ctx.pool.filter((o) => o !== it && o.sl !== it.sl && o.en !== it.en)).slice(0, 3);
      const opts = shuffle(others.concat([it]));
      let grid = "";
      opts.forEach((o, k) => { grid += '<button class="az-opt" data-o="' + k + '"><span class="az-opt-pic">' + pic(o) + "</span><span>" + esc(o.sl) + "</span></button>"; });
      screen("az-task", tHead(i, ctx.items.length) +
        '<div class="az-ex"><div class="az-q">' + S.whatHear + '</div><div class="az-actions"><button class="az-round big" data-a="hear">🔊</button><button class="az-round" data-a="slow" aria-label="slow">🐢</button></div>' +
        '<div class="az-grid">' + grid + '</div><div class="az-fb" id="az-fb"></div></div>',
        (e) => {
          const a = act(e, "data-a"), o = act(e, "data-o");
          if (a === "hear") sayEn(it); else if (a === "slow") sayEn(it, true); else if (a === "quit") { stopAll(); showChapter(ctx.L, ctx.ch); }
          else if (o != null && !locked) {
            const el = root.querySelector('[data-o="' + o + '"]'), good = opts[+o] === it;
            const fin = (pts) => {
              locked = true; sum += pts;
              root.querySelector('[data-o="' + opts.indexOf(it) + '"]').classList.add("ok");
              root.querySelector("#az-fb").innerHTML = '<b class="en">' + esc(it.en) + "</b> = " + esc(it.sl);
              later(() => { i++; if (i >= ctx.items.length) finishTask(ctx, sum / ctx.items.length); else draw(); }, pts ? 1100 : 2000);
            };
            if (good) { sfx("ok"); fin(att === 0 ? 1 : 0.5); }
            else { att++; sfx("bad"); el.classList.add("no"); el.disabled = true; if (att >= 2) fin(0); else later(() => sayEn(it), 350); }
          }
        });
      sayEn(it);
    };
    draw();
  }

  // in, on ali under? Poved z vrzeljo in tri izbire. Prvi poskus šteje celo, drugi pol.
  function runPrep(ctx) {
    let i = 0, sum = 0;
    const run = { alive: true };
    cleanup = () => { run.alive = false; };
    const later = (fn, ms) => setTimeout(() => { if (run.alive) fn(); }, ms);
    const draw = () => {
      const it = ctx.items[i], parts = it.en.split(new RegExp("\\b" + it.p + "\\b"));
      let att = 0, locked = false, btns = "";
      gapOpts(ctx.ch).forEach((p) => { btns += '<button class="az-prepbtn" data-prep="' + p + '">' + p + "</button>"; });
      screen("az-task", tHead(i, ctx.items.length) +
        '<div class="az-ex"><div class="az-pic">' + pic(it) + '</div><div class="az-en"><span class="az-flag en">ANG</span> ' + esc(parts[0]) + '<span class="az-gap" id="az-gap">___</span>' + esc(parts.slice(1).join(it.p)) + "</div>" + slLine(it) +
        '<div class="az-preps' + (ctx.ch.gap ? " w" : "") + '">' + btns + '</div><div class="az-fb" id="az-fb">' + S.prepQ + "</div></div>",
        (e) => {
          const a = act(e, "data-a"), o = act(e, "data-prep");
          if (a === "quit") { stopAll(); showChapter(ctx.L, ctx.ch); }
          else if (a === "sl") speak(it.sl, "sl");
          else if (o && !locked) {
            const el = root.querySelector('[data-prep="' + o + '"]');
            const fin = (pts) => {
              locked = true; sum += pts;
              const gap = root.querySelector("#az-gap");
              gap.textContent = it.p; gap.classList.add("full");
              root.querySelector('[data-prep="' + it.p + '"]').classList.add("ok");
              root.querySelector("#az-fb").innerHTML = '<b class="en">' + esc(it.en) + "</b>";
              sayEn(it);
              later(() => { i++; if (i >= ctx.items.length) finishTask(ctx, sum / ctx.items.length); else draw(); }, pts ? 2300 : 3200);
            };
            if (o === it.p) { sfx("ok"); fin(att === 0 ? 1 : 0.5); }
            else { att++; sfx("bad"); el.classList.add("no"); el.disabled = true; if (att >= 2) fin(0); }
          }
        });
    };
    draw();
  }

  // Vprašanje se samo sliši; sličica pove, kateri od treh odgovorov je pravi. Prvi poskus šteje celo, drugi pol.
  function runPick(ctx) {
    let i = 0, sum = 0;
    const run = { alive: true };
    cleanup = () => { run.alive = false; };
    const later = (fn, ms) => setTimeout(() => { if (run.alive) fn(); }, ms);
    const all = levelItems(ctx.L).filter((o) => o.q);
    const draw = () => {
      const it = ctx.items[i];
      let att = 0, locked = false, opts, btns = "";
      if (YES.indexOf(it.en) >= 0) opts = shuffle(YES);          // da/ne: vedno vse tri oblike (I am / I have / it is)
      else if (NO.indexOf(it.en) >= 0) opts = shuffle(NO);
      else {
        const seen = {}, wrong = [];
        seen[it.en] = 1;
        shuffle(all).forEach((o) => { if (wrong.length < 2 && o.q !== it.q && !seen[o.en]) { seen[o.en] = 1; wrong.push(o.en); } });
        opts = shuffle(wrong.concat([it.en]));
      }
      opts.forEach((o, k) => { btns += '<button class="az-pickbtn" data-o="' + k + '">' + esc(o) + "</button>"; });
      screen("az-task", tHead(i, ctx.items.length) +
        '<div class="az-ex pk"><div class="az-pic">' + pic(it) + "</div>" + qLine(it, false) +
        '<div class="az-actions"><button class="az-round big" data-a="hear">🔊</button><button class="az-round" data-a="slow" aria-label="slow">🐢</button></div>' +
        '<div class="az-picks">' + btns + '</div><div class="az-fb" id="az-fb">' + S.pickQ + "</div></div>",
        (e) => {
          const a = act(e, "data-a"), o = act(e, "data-o");
          if (a === "hear") sayQ(it); else if (a === "slow") sayQ(it, true); else if (a === "quit") { stopAll(); showChapter(ctx.L, ctx.ch); }
          else if (o != null && !locked) {
            const el = root.querySelector('[data-o="' + o + '"]');
            const fin = (pts) => {
              locked = true; sum += pts;
              showQ(it);
              root.querySelector('[data-o="' + opts.indexOf(it.en) + '"]').classList.add("ok");
              root.querySelector("#az-fb").innerHTML = '<b class="en">' + esc(it.en) + "</b> = " + esc(it.sl);
              sayBoth(it);
              later(() => { i++; if (i >= ctx.items.length) finishTask(ctx, sum / ctx.items.length); else draw(); }, pts ? 3400 : 4400);
            };
            if (opts[+o] === it.en) { sfx("ok"); fin(att === 0 ? 1 : 0.5); }
            else { att++; sfx("bad"); el.classList.add("no"); el.disabled = true; if (att >= 2) fin(0); else later(() => sayQ(it), 350); }
          }
        });
      sayQ(it);
    };
    draw();
  }

  function runSpeak(ctx) {
    const sayMode = ctx.type === "say", ansMode = ctx.type === "answer";   // answer: sliši vprašanje, odgovori na glas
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
        '<div class="az-ex"><div class="az-pic">' + pic(it) + "</div>" + (ansMode ? qLine(it, false) : slLine(it)) +
        '<div class="az-en' + (sayMode || ansMode ? " hid" : "") + '" id="az-en"><span class="az-flag en">ANG</span> <span id="az-ent">' + (sayMode || ansMode ? "? ? ?" : esc(it.en)) + "</span></div>" +
        '<div class="az-actions"><button class="az-round" data-a="hear">' + (sayMode ? "💡" : "🔊") + "</button>" +
        (parent && !canRecord ? "" : '<button class="az-mic" data-a="mic" aria-label="mic">🎤</button>') +
        '<button class="az-round" data-a="slow" aria-label="slow"' + (sayMode ? ' style="visibility:hidden"' : "") + ">🐢</button></div>" +
        (ansMode ? '<button class="az-tip" data-a="showq">💡 ' + S.showQ + "</button>" : it.tip ? '<button class="az-tip" data-a="tip">💡 ' + (sayMode ? S.tipGen + " <b>" + esc(it.tipSl) + "</b>" : tipHtml(it)) + "</button>" : "") +
        '<div class="az-fb" id="az-fb">' + (parent ? S.parentTip : ansMode ? S.ansTap : S.tapMic) + "</div>" +
        '<div class="az-under" id="az-under">' + (parent ? '<button class="az-btn ok" data-a="yes">' + S.yes + '</button><button class="az-btn ghost" data-a="no">' + S.no + "</button>" : "") + "</div></div>",
        onClick);
      const $ = (id) => root.querySelector(id);
      const fb = (html, cls) => { const el = $("#az-fb"); if (el) { el.className = "az-fb " + (cls || ""); el.innerHTML = html; } };
      const micOn = (on) => { const m = $(".az-mic"); if (m) m.classList.toggle("on", on); };
      const openQ = () => { showQ(it); const tp = $(".az-tip"); if (tp) tp.remove(); };   // pokaže besedilo vprašanja
      const reveal = () => {
        const en = $("#az-en"); if (en) { en.classList.remove("hid"); $("#az-ent").textContent = it.en; }
        if (ansMode) return openQ();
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
        later(next, ansMode ? 1900 : 1150);
      }
      function fail(heard, score) {
        att++; sfx("bad");
        const said = heard ? S.heard + " <i>«" + esc(heard) + "»</i><br>" : "";
        if (att >= 3) {
          solved = true; reveal();
          fb(said + S.answer + ' <b class="en">' + esc(it.en) + "</b>", "warn");
          $("#az-under").innerHTML = '<button class="az-btn" data-a="go">' + S.next + "</button>";
          later(() => sayEn(it), 300);
          return;
        }
        fb(said + (score >= 0.6 ? S.almost : S.tryAgain), "warn");
        if (ansMode) { openQ(); later(() => sayQ(it), 500); }   // po napaki vprašanje še pokažemo
        else if (!sayMode) later(() => sayEn(it), 500);
        if (att >= 2 && !parent) $("#az-under").innerHTML = '<button class="az-btn ghost" data-a="skip">' + S.skip + "</button>";
      }
      function listen() {
        if (rec) { try { rec.stop(); } catch (e) {} return; }
        try { if (synth) synth.cancel(); } catch (e) {}
        let hit = false, alts = null, err = null;
        const r = new SR(); rec = r;
        r.lang = "en-GB"; r.interimResults = true; r.maxAlternatives = 5; r.continuous = false;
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
        else if (a === "hear") { if (ansMode) return sayQ(it); if (sayMode && !solved) { hinted = true; reveal(); } sayEn(it); }
        else if (a === "slow") { if (ansMode) sayQ(it, true); else sayEn(it, true); }
        else if (a === "showq") { if (!solved) hinted = true; openQ(); sayQ(it); }
        else if (a === "tip") { if (!sayMode || solved) speak(it.tip, "en"); }
        else if (a === "sl") speak(it.sl.replace(/…/g, ""), "sl");
        else if (a === "go") next();
        else if (a === "skip") { if (rec) { const r = rec; rec = null; try { r.abort(); } catch (x) {} } next(); }
        else if (a === "parent") { state.opts.parent = true; save(); draw(); }
        else if (solved) return;
        else if (a === "mic") { if (parent) record(); else listen(); }
        else if (a === "yes") pass();
        else if (a === "no") fail("", 0);
      }
      if (ansMode) sayQ(it); else if (!sayMode) sayEn(it);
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
      '<div class="az-res-sub">' + ctx.ch.e + " " + esc(tx(ctx.ch.name)) + (tName(ctx.ch, ctx.type) === tx(ctx.ch.name) ? "" : " · " + tName(ctx.ch, ctx.type)) + "</div>" + bh +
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
      '<p class="az-note">' + (SR ? S.srYes : S.srNo) + '</p><button class="az-btn ghost" data-a="export">📤 ' + S.expBtn + '</button><button class="az-btn ghost danger" data-a="reset">' + S.reset + "</button></div>",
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
    root.style.cssText = "height:540px;min-height:0;border:0;border-radius:0;box-shadow:none";
    screen("az-cv",
      '<span class="az-cv-chalk" style="left:330px;top:34px;transform:rotate(5deg)">A B C</span>' +
      '<span class="az-cv-chalk" style="left:60px;top:400px;transform:rotate(-6deg)">1 2 3</span>' +
      '<div class="az-cv-bub">Hello!<small><span class="az-flag">SLO</span> Živjo!</small><i></i></div>' +
      '<div class="az-cv-mic">🎤</div>' +
      '<div class="az-cv-right">' + starsHtml(3, "huge", true) + medal("gold", "🏆", 150) + "</div>");
  } else showSlots();
})();
