/* ===========================================================
   NASTAVITVE STRANI  (to datoteko mirno urejajte sami)
   - donate:  povezave za donacije
   - authors: avtorji (Simon / Jakob / Andrej) — slika + opis
   - stories: zgodbe (igra ali strip); vsaka ima svojega avtorja
   - comics:  strani stripov za bralnik (strip.html)

   KAKO DODATI NOVO ZGODBO:
   1) (strip) dodaj strani v "comics" pod nov ID
   2) dodaj vnos v "stories" z author: "simon" | "jakob" | "andrej" (gosta: "jaka" | "izak")
   Nič drugega ni treba spreminjati.
   =========================================================== */

const SITE = {
  /* ---- DONACIJE ----
     Prazno ("") = gumb se ne prikaže. Ko dobite povezavo, jo prilepite. */
  donate: {
    paypal: "",   // npr. "https://paypal.me/uporabnik"
    kofi:   "",   // npr. "https://ko-fi.com/uporabnik"
    bmac:   "",   // npr. "https://buymeacoffee.com/uporabnik"
    stripe: "",   // Stripe Payment Link, npr. "https://buy.stripe.com/..."
    flik:   "rok7rupnik@gmail.com",   // Flik alias: e-pošta ALI telefon (mora biti registriran/aktiviran v Flik aplikaciji banke); prazno = se ne prikaže
    bank: {
      sl: "Ime: Rok Rupnik\nIBAN: SI56 0400 1010 4830 702\nNamen: Dar - Akcija za vse",
      en: "Name: Rok Rupnik\nIBAN: SI56 0400 1010 4830 702\nReference: Dar - Akcija za vse",
    },
    // QR (UPN) za slovenske banke – ustvarjen iz zgornjega TRR-ja (assets/qr-upn.png)
    qr: "assets/qr-upn.png",
  },

  /* ---- AVTORJI ----
     photo: pot do slike (npr. "assets/avtor-simon.jpg").
            Če slike (še) ni, se pokaže začetnica imena.
     bio:   kratek opis v SL / EN. */
  authors: {
    simon: {
      name: "Simon",
      photo: "assets/authors/simon.webp",
      bio: {
        sl: "Avtor igre Elektroni in mnogih zgodb. Ima res bujno domišljijo.",
        en: "Author of the game Electrons and many stories. Has a wild imagination.",
      },
    },
    jakob: {
      name: "Jakob",
      photo: "assets/authors/jakob.webp",
      bio: {
        sl: "Rad riše korenčke in napete stripe ter je čokolado.",
        en: "Likes drawing carrots and exciting comics, and eating chocolate.",
      },
    },
    andrej: {
      name: "Andrej",
      photo: "assets/authors/andrej.webp",
      bio: {
        sl: "Rad se kdaj razjezi in strga liste, ampak naredi tudi nove.",
        en: "Sometimes gets angry and tears up the pages, but makes new ones too.",
      },
    },
    /* gostujoči avtorji: guest = true; niso med ekipo na domači strani, na kartici igre piše »Gostujoči avtor« */
    jaka: { name: "Jaka", guest: true },
    izak: { name: "Izak", guest: true },
  },

  /* ---- ZGODBE NA DOMAČI STRANI ----
     Ena kartica = ena zgodba. Lahko ima igro in/ali strip:
       game:  pot do igre (npr. "games/game.html")  -> gumb "Igraj"
       comic: ID stripa iz "comics" spodaj     -> gumb "Beri strip"
     Navedi eno, drugo ali oboje.
     author: "simon" | "jakob" | "andrej" */
  stories: [
    {
      id: "elektroni",
      author: "simon",
      cover: "assets/elektroni/cover.webp",
      title: { sl: "Elektroni: strah v rokah", en: "Electrons: fear in their hands" },
      blurb: {
        sl: "Ti si elektron – prijazni hrček s strelami. Premagaj zlobne hrčke in velikega hrčka!",
        en: "You are an electron – a friendly hamster with lightning. Beat the evil hamsters and the big hamster!",
      },
      game: "games/game.html",
      comic: "elektroni",
    },
    {
      id: "ribji-klofut",
      author: "andrej",
      cover: "assets/ribji-klofut/cover.webp",
      title: { sl: "Ribji klofut", en: "Fish Slap" },
      blurb: {
        sl: "Ti si riba, ki strelja mehurčke in se s repom sabljaš. Plavaj po labirintu, pobiraj srčke za življenje in se izogni ogromnim ribam!",
        en: "You are a fish that shoots bubbles and sword-fights with its tail. Swim through the maze, collect hearts for life, and dodge the giant fish!",
      },
      comic: "ribji-klofut",
      game: "games/ribji-klofut.html",
    },
    {
      id: "korencki",
      author: "jakob",
      cover: "assets/korencki/cover.webp",
      title: { sl: "Noč strašnih korenčkov", en: "Night of the Scary Carrots" },
      blurb: {
        sl: "Korenčki so oživeli kot netopirji in napadli mesto! Ti si super mucek — streljaj krempljčke, grizi in jih ustavi.",
        en: "The carrots came alive as bats and attacked the city! You are Super Kitty — shoot claws, bite, and stop them.",
      },
      comic: "korencki",
      game: "games/korencki.html",
    },
    {
      id: "invazija-zombijev",
      author: "simon",
      cover: "assets/invazija-zombijev/cover.webp",
      title: { sl: "Invazija zombijev", en: "Zombie Invasion" },
      blurb: {
        sl: "Vsi ljudje so postali zombiji! Le en najstnik jih lahko reši. Bori se z minigunom in kijem skozi gozdni labirint, premagaj veliko zombijevo glavo — zdravilo pa je najlepša beseda na svetu.",
        en: "Everyone turned into zombies! Only one teenager can save them. Fight with a minigun and a club through the forest maze, beat the giant zombie head — the cure is the nicest word in the world.",
      },
      comic: "invazija-zombijev",
      game: "games/invazija-zombijev.html",
    },
    {
      id: "napad-palck",
      author: "jakob",
      cover: "assets/napad-palck/cover.webp",
      title: { sl: "Napad palčk", en: "Attack of the Dashes" },
      blurb: {
        sl: "Drugačna igra: 1D dvoboj! Dve palčki (črtici) si streljata drobne črtice — ko se dve zaletita, naredita POK! Vsak zadetek skrči nasprotnika. Igraj proti programu ali z bratom. Poudarek na zvokih!",
        en: "A different game: a 1D duel! Two dashes shoot tiny dashes at each other — when two collide, they go POW! Every hit shrinks the rival. Play vs the computer or a sibling. Big on sound!",
      },
      comic: "napad-palck",
      game: "games/napad-palck.html",
    },
    {
      id: "bojevniske-miske",
      author: "andrej",
      cover: "assets/bojevniske-miske/cover.webp",
      title: { sl: "Bojevniške miške", en: "Warrior Mice" },
      blurb: {
        sl: "3D igra z računi! Izberi bojevniško miš — vsaka se bori s svojo računsko operacijo (+ − × ÷). Prebij se skozi naključni labirint mimo spečih mačk: reši njihove račune, da spijo naprej. Na koncu te čaka velika mačka in VELIKI SIR!",
        en: "A 3D math game! Pick a warrior mouse — each fights with its own operation (+ − × ÷). Sneak through a random maze past sleeping cats: solve their problems so they sleep on. At the end: the big cat and the BIG CHEESE!",
      },
      comic: "bojevniske-miske",
      game: "games/bojevniske-miske.html",
    },
    {
      id: "bojevanje-dlak",
      author: "simon",
      cover: "assets/bojevanje-dlak/cover.webp",
      title: { sl: "Bojevanje dlak", en: "Battle of Furs" },
      blurb: {
        sl: "3D vesoljska akcija po vzoru Vojne zvezd — z močhrčki! Izberi svojega hrčka (vsak ima svojo črko in posebnost) in se prosto bojuj po vesolju z VODIKOM (mečem iz vrele vode) in pobranimi vodnimi puškami. Premagaj robote, sonde in rakete skozi 4 Marse do robotskega poveljnika!",
        en: "A 3D space-action game in the spirit of Star Wars — with power-hamsters! Pick your hamster (each has its own letter and perk) and roam freely through space with the WATER SWORD (a blade of boiling water) and guns you grab. Beat robots, probes and rockets across 4 Marses to the robot commander!",
      },
      comic: "bojevanje-dlak",
      game: "games/bojevanje-dlak.html",
    },
    {
      id: "skarje-proti-papircku",
      author: "jakob",
      cover: "assets/skarje-proti-papircku/cover.webp",
      title: { sl: "Škarje proti papirčku", en: "Scissors vs. Paper" },
      blurb: {
        sl: "3D akcija v puščavnem labirintu iz kaktusov! Ti si papirček: od daleč streljaj z lokom, od blizu sekaj z mečem. Škarje skačejo nate — a ne čez kaktuse. Premagaj jih, poberi puščice in samostrel ter pridi v puščico po zaklad, ki velja za naslednjič!",
        en: "3D action in a desert maze of cacti! You are a paper sheet: shoot the bow from afar, slash with the sword up close. Scissors leap at you — but not over the cacti. Beat them, grab arrows and the crossbow, and reach the pencil case for a treasure that counts next time!",
      },
      game: "games/skarje-proti-papircku.html",
    },
    {
      id: "mojster-palice",
      author: "simon",
      cover: "assets/mojster-palice/cover.webp",
      title: { sl: "Mojster palice", en: "Master of the Staff" },
      blurb: {
        sl: "3D akcija s pogledom izza junaka, kot v velikih modernih igrah! Ti si kitajski mojster kung fuja z dolgo palico. V valovih te napadajo zombiji, skakajoči zombiji, nindže in debeluhi. Nizaj kombinacije, sproži vrtinec, po vsakem valu izberi izboljšavo in se skozi bambusov gozd, tempelj in Kitajski zid prebij do Zombijskega cesarja!",
        en: "3D action with an over-the-shoulder camera, like the big modern games! You are a Chinese kung-fu master with a long staff. Zombies, hopping zombies, ninjas and brutes attack in waves. Chain combos, unleash the whirlwind, pick an upgrade after every wave and fight through the bamboo forest, the temple and the Great Wall to the Zombie Emperor!",
      },
      game: "games/mojster-palice.html",
    },
    {
      id: "kockograd",
      author: "izak",
      cover: "assets/kockograd/cover.webp",
      title: { sl: "Kockograd", en: "Blockburg" },
      blurb: {
        sl: "3D igra v svetu iz kock! Sedi v avto in se zapelji po cestah, čez hribe in puščavo, raziskuj skrite kraje in odpiraj skrinje. Iz kock zgradi hišo, grad ali celo mesto: sam, kocko za kocko, ali s čarobnimi načrti. Čakajo te še traktor, letalo, balon in dirkališče. Svet se shranjuje sam. Igraš sam ali v dvoje, s tipkovnico ali Xbox kontrolerjem. Igra je za računalnik.",
        en: "A 3D game in a world made of blocks! Get in a car and drive along the roads, over the hills and across the desert, explore hidden places and open chests. Build a house, a castle or a whole town: block by block, or with magic plans. There is also a tractor, a plane, a balloon and a race track. The world saves itself. Play alone or with a friend, with a keyboard or an Xbox controller. For computers.",
      },
      game: "games/kockograd.html",
    },
    {
      id: "koline",
      author: "andrej",
      cover: "assets/koline/cover.webp",
      title: { sl: "Mesar na kolinah", en: "The Village Butcher" },
      blurb: {
        sl: "3D igra o pravih domačih kolinah! Si vaški mesar in hodiš od hiše do hiše. Potrkaš, spiješ čaj, nabrusiš nož in družini pomagaš pri vsem delu, od hleva do krvavic in skupnega kosila. Zasluženi denar porabiš za boljše orodje, kolo, kombi in svojo mesnico. Vse besedilo prebere pripovedovalec. Igra stvarno pokaže zakol prašiča, zato naj jo mlajši igrajo z odraslim. Igraš s tipkovnico ali Xbox kontrolerjem. Igra je za računalnik.",
        en: "A 3D game about a real traditional pig slaughter at home! You are the village butcher, going from house to house. Knock, have some tea, sharpen your knife and help the family with all the work, from the sty to the sausages and the shared lunch. Spend your pay on better tools, a bicycle, a van and your own shop. A narrator reads everything aloud. The game shows the slaughter truthfully, so younger children should play with an adult. Play with a keyboard or an Xbox controller. For computers.",
      },
      game: "games/koline.html",
    },
    {
      id: "bolha",
      author: "simon",
      cover: "assets/bolha/cover.webp",
      title: { sl: "Majhna bolha", en: "Tiny Flea" },
      blurb: {
        sl: "3D igra, v kateri si čisto majhna bolha v hiši velikanov! Skači, išči hrano in pazi, da te kdo ne pohodi. Poišči si zavetje in ga opremi, spoznaj druge bolhe, jezdi psa in si ustvari družino. Nobenih misij ni: živiš do konca življenja, igra pa se shrani točno tam, kjer končaš. Igraš sam ali v dvoje, s tipkovnico ali Xbox kontrolerjem. Igra je za računalnik.",
        en: "A 3D game where you are a tiny flea in a house of giants! Jump, look for food and make sure nobody steps on you. Find a shelter and furnish it, meet other fleas, ride the dog and start a family. There are no missions: you live until the end of your life, and the game saves exactly where you stop. Play alone or with a friend, with a keyboard or an Xbox controller. For computers.",
      },
      game: "games/bolha.html",
    },
    {
      id: "zmajeva-jajca",
      author: "jaka",
      cover: "assets/zmajeva-jajca/cover.webp",
      title: { sl: "Zmajeva jajca", en: "Dragon Eggs" },
      blurb: {
        sl: "3D pustolovščina v fantazijskem svetu! Poišči dvanajst zmajevih jajc in vsakega odnesi k ognju z runami. Pazi se velikanov, volkodlakov, zombijev, okostnjakov in kentavrov z meči: skrij se, prelisiči jih ali zbeži. Ko jajca rešiš, te zmajevka vzame na hrbet in poletiš čez ves svet. Igraš sam ali v dvoje, s tipkovnico ali Xbox kontrolerjem. Igra je za računalnik.",
        en: "A 3D adventure in a fantasy world! Find twelve dragon eggs and carry each one to a rune fire. Watch out for giants, werewolves, zombies, skeletons and centaurs with swords: hide, outsmart them or run. When you rescue the eggs, the mother dragon takes you on her back and you fly over the whole world. Play alone or with a friend, with a keyboard or an Xbox controller. For computers.",
      },
      game: "games/zmajeva-jajca.html",
    },
    {
      id: "dnevnik-zivali",
      author: "andrej",
      cover: "assets/dnevnik-zivali/cover.webp",
      title: { sl: "Andrejev dnevnik živali", en: "Andrej's Animal Diary" },
      blurb: {
        sl: "Miroljubna 3D raziskovalna igra! Hodi po svetu, išči živali, opazuj, kaj počnejo in kakšne so, ter jih zapiši v svoj zvezek. Slikaj jih s fotoaparatom, sledi stopinjam, pomagaj mladičkom do mame, postavi tabor in poišči redke živali. Čaka te 54 živali v slovenskem gozdu, gorah, morju, savani, džungli in na Antarktiki. Vse besedilo prebere pripovedovalec. Igraš sam ali v dvoje, s tipkovnico ali Xbox kontrolerjem. Igra je za računalnik.",
        en: "A peaceful 3D exploration game! Walk around the world, find animals, watch what they do and what they are like, and write them in your notebook. Take photos, follow tracks, help lost babies find their mums, set up a camp and look for rare animals. There are 54 animals in the Slovenian forest, the mountains, the sea, the savanna, the jungle and Antarctica. A narrator reads everything aloud. Play alone or with a friend, with a keyboard or an Xbox controller. For computers.",
      },
      game: "games/dnevnik-zivali.html",
    },
    {
      id: "lacni-levcek",
      author: "jakob",
      cover: "assets/lacni-levcek/cover.webp",
      title: { sl: "Lačni levček", en: "The Hungry Lion Cub" },
      blurb: {
        sl: "3D pustolovščina v afriški savani! Levček že pet dni ni jedel. Skrij se v visoko travo, priplazi se do gazele in skoči. Meso pojej ali ga odnesi lačni družini, preženi hijene, tekmuj s tigrom Rajo, prečkaj reko krokodilov in postani kralj savane. Igraš lahko kot levček, levinja, tiger ali beli tiger, sam ali v dvoje, s tipkovnico ali Xbox kontrolerjem. Igra je za računalnik.",
        en: "A 3D adventure in the African savanna! The lion cub has not eaten for five days. Hide in the tall grass, sneak up on a gazelle and pounce. Eat the meat or carry it home to your hungry family, chase off hyenas, race Raja the tiger, cross the river of crocodiles and become king of the savanna. Play as a lion cub, lioness, tiger or white tiger, alone or with a friend, with a keyboard or an Xbox controller. For computers.",
      },
      game: "games/lacni-levcek.html",
    },
    {
      id: "jekleni-sokol",
      author: "simon",
      cover: "assets/jekleni-sokol/cover.webp",
      title: { sl: "Jekleni sokol", en: "Steel Falcon" },
      blurb: {
        sl: "Prava 3D akcija za računalnik, ki deluje tudi z Xbox kontrolerjem! Izberi svojega vojaka (Sokol, Tiger, Volk ali Kobra) in igraj sam ali v dvoje na razdeljenem zaslonu. Ti si vojak, vohun in pilot v boju proti vojski robotov. Zberi osem pušk, ponoči neopazno slikaj skrivna orožja, z reaktivcem sestreli robotska letala in premagaj Jeklenega velikana, visokega kot hiša. Pet misij in preživetje z valovi!",
        en: "Real 3D action for your computer that also works with an Xbox controller! Choose your soldier (Falcon, Tiger, Wolf or Cobra) and play alone or with a friend on a split screen. You are a soldier, a spy and a pilot fighting an army of robots. Collect eight weapons, photograph secret weapons unseen at night, shoot down robot planes in your jet and beat the Steel Giant, as tall as a house. Five missions plus wave survival!",
      },
      game: "games/jekleni-sokol.html",
    },
    {
      id: "angleski-zvezek",
      author: "simon",
      cover: "assets/angleski-zvezek/cover.webp",
      title: { sl: "Angleški zvezek", en: "English Notebook" },
      blurb: {
        sl: "Učenje angleščine z govorjenjem! Besede in povedi so iz Simonovega šolskega zvezka: pozdravi, barve, številke, šolske stvari in še več. Poslušaj, kako se reče, povej v mikrofon, odgovarjaj na vprašanja s celo povedjo in zbiraj zvezdice — sive za delno, zlate za vse pravilno. Za vsak opravljen sklop dobiš značko!",
        en: "Learn English by speaking! The words and sentences come from Simon's school notebook: greetings, colours, numbers, school things and more. Listen to how it is said, say it into the microphone, answer questions with whole sentences and collect stars — grey for partly right, gold for all correct. Earn a badge for every finished unit!",
      },
      game: "games/angleski-zvezek.html",
    },
    {
      id: "postevanka",
      author: "simon",
      cover: "assets/postevanka/cover.webp",
      title: { sl: "Poštevanka", en: "Times Tables" },
      blurb: {
        sl: "Vadi poštevanko kot v šolskem delovnem zvezku: množenje, neznani faktor in deljenje, od poštevanke števila 2 do cele poštevanke. Pri vsakem računu teče odštevalnik — hitrejši kot si, več zvezdic dobiš, za zlate pa moraš biti res hiter! Trije igralci, vsak s svojim napredkom in značkami.",
        en: "Practise the times tables like in the school workbook: multiplication, missing factor and division, from the 2 times table to all of them. A countdown runs for every sum — the faster you are, the more stars you get, and for gold you have to be really quick! Three players, each with their own progress and badges.",
      },
      game: "games/postevanka.html",
    },
    {
      id: "nemski-zvezek",
      author: "jakob",
      cover: "assets/nemski-zvezek/cover.webp",
      title: { sl: "Nemški zvezek", en: "German Notebook" },
      blurb: {
        sl: "Učenje nemščine z govorjenjem! Preproste besede kot iz stripa — pes, mačka, policist, junak, mesto — in kratke povedi za vsak dan. Poslušaj, kako se reče, povej v mikrofon, ugani der, die ali das in zbiraj zvezdice. Za vsak opravljen sklop dobiš značko!",
        en: "Learn German by speaking! Simple words straight out of a comic — dog, cat, policeman, hero, town — and short everyday phrases. Listen to how it is said, say it into the microphone, guess der, die or das and collect stars. Earn a badge for every finished unit!",
      },
      game: "games/nemski-zvezek.html",
    },
  ],

  /* ---- STRIPI ZA BRALNIK ---- (strip.html?story=ID) */
  comics: {
    elektroni: {
      author: "simon",
      title: { sl: "Elektroni – strip", en: "Electrons – comic" },
      intro: {
        sl: "Na sceno prilezejo trije zlobni hrčki in veliki hrček ukaže napad. A takrat se zbudijo ELEKTRONI — prijazni ruzijski hrčki s strelami. Začne se velik boj za las. Bodo elektroni rešili dan?",
        en: "Three evil hamsters appear and the big hamster orders an attack. But then the ELECTRONS awaken — friendly hamsters with lightning. A great, close battle begins. Will the electrons save the day?",
      },
      pages: [
        "assets/elektroni/page-1.webp",
        "assets/elektroni/page-2.webp",
        "assets/elektroni/page-3.webp",
        "assets/elektroni/page-4.webp",
      ],
    },
    "ribji-klofut": {
      author: "andrej",
      title: { sl: "Ribji klofut", en: "Fish Slap" },
      intro: {
        sl: "En sam velik prizor iz globin morja: pogumna ribica se znajde sredi razburkane bitke med ogromnimi ribami in morskimi psi. Tako se začne Ribji klofut!",
        en: "A single big scene from the depths of the sea: a brave little fish in the middle of a wild battle among giant fish and sharks. This is where Fish Slap begins!",
      },
      pages: [
        "assets/ribji-klofut/page-1.webp",
      ],
    },
    korencki: {
      author: "jakob",
      title: { sl: "Noč strašnih korenčkov", en: "Night of the Scary Carrots" },
      intro: {
        sl: "Nekdo skuha korenčkovo juho in gre spat. A korenčki oživijo, pobegnejo do jame in se spremenijo v korenčke-netopirje! Ponoči napadejo mesto — ustavi jih lahko le super mucek. Preberi, kako se konča!",
        en: "Someone cooks carrot soup and goes to bed. But the carrots come alive, escape to a cave and turn into carrot-bats! At night they attack the city — only Super Kitty can stop them. Read how it ends!",
      },
      pages: [
        "assets/korencki/page-1.webp",
        "assets/korencki/page-2.webp",
        "assets/korencki/page-3.webp",
        "assets/korencki/page-4.webp",
        "assets/korencki/page-5.webp",
      ],
    },
    "invazija-zombijev": {
      author: "simon",
      title: { sl: "Invazija zombijev", en: "Zombie Invasion" },
      intro: {
        sl: "Vse se je začelo z eno samo zombijsko muho — pičila je človeka in invazija se je začela. Drug za drugim so vsi ljudje postali zombiji. Le en najstnik je ostal. Bo našel najlepšo besedo na svetu in vse ozdravil? Preberi, kako se konča!",
        en: "It all started with a single zombie fly — it bit a person and the invasion began. One by one, everyone turned into a zombie. Only one teenager was left. Will he find the nicest word in the world and cure them all? Read how it ends!",
      },
      pages: [
        "assets/invazija-zombijev/page-1.webp",
        "assets/invazija-zombijev/page-2.webp",
        "assets/invazija-zombijev/page-3.webp",
        "assets/invazija-zombijev/page-4.webp",
      ],
    },
    "napad-palck": {
      author: "jakob",
      title: { sl: "Napad palčk", en: "Attack of the Dashes" },
      intro: {
        sl: "Dve palčki si stojita nasproti čez velik list — in obe zavpijeta: »V NAPAD!« Tako se začne dvoboj palčk. Kdo bo zmagal?",
        en: "Two dashes face off across a big sheet — and both yell: “CHARGE!” That's how the duel of the dashes begins. Who will win?",
      },
      pages: [
        "assets/napad-palck/page-1.webp",
      ],
    },
    "bojevniske-miske": {
      author: "andrej",
      title: { sl: "Bojevniške miške", en: "Warrior Mice" },
      intro: {
        sl: "Andrejeva zbirka bojevniških mišk in njihovih znakov moči — vsaka miška je svoj junak. Po tem stripu je nastala 3D igra z računi. Poglej miške in se podaj v labirint!",
        en: "Andrej's collection of warrior mice and their power symbols — each mouse its own hero. This comic inspired the 3D math game. Meet the mice and head into the maze!",
      },
      pages: [
        "assets/bojevniske-miske/page-1.webp",
      ],
    },
    "bojevanje-dlak": {
      author: "simon",
      title: { sl: "Bojevanje dlak", en: "Battle of Furs" },
      intro: {
        sl: "V daljnem vesolju vlada vojna med močhrčki in roboti. Močhrčki nimajo laserjev — borijo se z vodikom, mečem iz vrele vode! Po tem stripu je nastala 3D vesoljska igra. Poglej bojevanje dlak in se podaj med zvezde!",
        en: "In far-off space a war rages between power-hamsters and robots. The hamsters have no lasers — they fight with the water sword, a blade of boiling water! This comic inspired the 3D space game. See the battle of furs and head for the stars!",
      },
      pages: [
        "assets/bojevanje-dlak/page-1.webp",
        "assets/bojevanje-dlak/page-2.webp",
        "assets/bojevanje-dlak/page-3.webp",
        "assets/bojevanje-dlak/page-4.webp",
      ],
    },
  },
};
