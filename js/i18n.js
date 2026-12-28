/* ===========================================================
   PREKLOP JEZIKA (SL / EN)
   - izbrani jezik se shrani v brskalnik (localStorage)
   - vsa besedila strani imajo atribut data-i18n="kljuc"
   - igra (game.js) prebere isti jezik iz localStorage
   =========================================================== */
(function () {
  const KEY = "azv-lang";

  const dict = {
    sl: {
      site_title:    "Akcija za vse",
      site_doctitle: "Akcija za vse – igre in stripi treh bratov",
      site_tagline:  "Igre in stripi, ki jih ustvarjamo bratje.",
      nav_home:      "Domov",
      nav_donate:    "Doniraj ♥",
      nav_share:     "Deli",
      share_copied:  "Povezava kopirana! 📋",
      team_heading:  "Naša ekipa",
      stories_heading: "Izberi igro ali strip",
      coming_soon:   "Kmalu novo!",
      play_btn:      "Igraj ▶",
      read_btn:      "Beri strip 📖",
      type_game:     "Igra",
      type_strip:    "Strip",
      by_author:     "Avtor:",
      by_guest:      "Gostujoči avtor:",
      back_home:     "← Nazaj na domov",
      comic_prev:    "‹ Nazaj",
      comic_next:    "Naprej ›",
      donate_heading: "Podpri ekipo ♥",
      donate_text:   "Igre in stripe delamo trije bratje. Vsak evro nas razveseli in spodbudi k novim zgodbam. Nakazujete našemu očetu Roku. Hvala!",
      donate_bank_heading: "Ali nakaži na račun:",
      donate_close:  "Zapri",
      footer_made:   "Naredili bratje · za zabavo in učenje",
      contact_link:  "✉️ Piši nam: akcijazavse@gmail.com",
      contact_note:  "Za predloge ali da te obvestimo o novih stripih. E-naslov uporabimo samo za to in ga ne delimo; odjava kadar koli.",
      game_title:    "⚡ Elektroni: strah v rokah ⚡",
      game_hint:     'Tipke: <b>↑ ↓</b> ali <b>W / S</b> &nbsp;•&nbsp; <b>Preslednica</b> = strela &nbsp;•&nbsp; <b>M</b> = super moč (ko je polna)<br />📱 Telefon: <b>joystick</b> (spodaj levo) za premik, <b>gumba</b> (spodaj desno) za strelo in super moč<br />💡 Poberi <b>3 elektrike</b> in dobiš nazaj <b>eno življenje</b> ❤️ &nbsp;•&nbsp; 🔋 Poberi <b>5 baterij</b> in napolni <b>super moč</b> (sama se ne polni!)',
      rk_title:      "🐟 Ribji klofut 🐟",
      rk_hint:       'Tipke: <b>↑ ↓ ← →</b> ali <b>W A S D</b> za plavanje &nbsp;•&nbsp; <b>Preslednica</b> = mehurček &nbsp;•&nbsp; <b>M</b> = klofuta z repom<br />📱 Telefon: <b>joystick</b> (spodaj levo) za plavanje, <b>gumba</b> (spodaj desno) za mehurček in rep<br />💡 Poberi <b>srčke</b> ❤️ za življenje. Premagaj velikansko ribo!',
      k_title:       "🥕 Noč strašnih korenčkov 🐱",
      k_hint:        'Tipke: <b>↑ ↓ ← →</b> ali <b>W A S D</b> za hojo &nbsp;•&nbsp; <b>Preslednica</b> = krempljček &nbsp;•&nbsp; <b>M</b> = ugriz<br />📱 Telefon: <b>joystick</b> (spodaj levo) za hojo, <b>gumba</b> (spodaj desno) za krempelj in ugriz<br />💡 Poberi <b>srčke</b> ❤️ za življenje. Premagaj velikanski korenček!',
      iz_title:      "🧟 Invazija zombijev 🧟",
      iz_hint:       'Tipke: <b>↑ ↓ ← →</b> ali <b>W A S D</b> za premik &nbsp;•&nbsp; <b>Preslednica</b> = minigun &nbsp;•&nbsp; <b>M</b> = kij<br />📱 Telefon: <b>joystick</b> (spodaj levo) za premik, <b>gumba</b> (spodaj desno) za minigun in kij<br />💡 Ozdravi zombije nazaj v ljudi in premagaj veliko zombijevo glavo!',
      np_title:      "➖ Napad palčk ➖",
      np_hint:       '1D dvoboj! <b>Modri</b>: <b>A</b> = strel, <b>Q</b> = močan naboj &nbsp;•&nbsp; <b>Rdeči</b> (2 igralca): <b>L</b> = strel, <b>O</b> = močan naboj<br />📱 Telefon: <b>tapni</b> svojo polovico = strel, <b>drži</b> = močan naboj<br />💡 Naboji: 3 strele, nato premor 2–3 s. Izstrelka se ob trku izničita (POK!). Vsak zadetek skrči nasprotnika — kdor se skrči v piko, izgubi!',
      bm_title:      "🐭 Bojevniške miške ⚔️",
      bm_hint:       'Premikaj se: <b>↑ ↓ ← →</b> ali <b>W A S D</b> &nbsp;•&nbsp; 📱 Telefon: <b>joystick</b> (spodaj levo)<br />💡 Sprehodi se po hodniku mimo spečih mačk. Reši njihove račune, da prideš do velikega sira!',
      bd_title:      "🐹 Bojevanje dlak ⚔️",
      bd_hint:       'Premikaj se: <b>↑ ↓ ← →</b> ali <b>W A S D</b> &nbsp;•&nbsp; <b>Preslednica</b> = streljaj &nbsp;•&nbsp; <b>M</b> = vodik (meč)<br />📱 Telefon: <b>joystick</b> (spodaj levo) za premik, <b>gumba</b> (spodaj desno): 💧 streljaj in ⚔️ vodik<br />💡 Prosto se gibaj po vesolju! Premagaj robote, sonde in rakete skozi 4 Marse. Robotom lahko vzameš puško in jo obdržiš.',
      az_title:      "📒 Angleški zvezek 🎤",
      az_hint:       'Izberi <b>poglavje</b> in opravi naloge: <b>Spoznaj</b> besede, <b>Poslušaj</b> in izberi, <b>Ponovi</b> na glas in <b>Povej</b> po angleško.<br />💬 V sklopu 5 vprašanje samo <b>slišiš</b>: poglej sličico, izberi odgovor in nato <b>odgovori na glas s celo povedjo</b> (»Have you got a pen?« → »Yes, I have.«).<br />🧩 Pri nalogah z vrzeljo (<b>in, on ali under?</b>, <b>am, is ali have got?</b>, <b>is, has got ali can?</b>) poglej sličico in vstavi pravo besedico.<br />🎤 Tapni mikrofon in povej na glas — če je prav, dobiš kljukico in greš naprej. 🔊 predvaja izgovorjavo, 🐢 počasneje.<br />💡 Kratko besedo lahko poveš tudi skupaj z drugo (npr. »red pencil case« ali »seven markers«) — mikrofon jo tako lažje razume.<br />⭐ Eno, dve ali tri <b>sive</b> zvezdice dobiš glede na to, koliko je bilo prav. Tri <b>zlate</b> dobiš, ko je vse prav — dovoljen je en spodrsljaj. Ko opraviš cel sklop, dobiš <b>značko</b>!<br />💾 Napredek se shrani na tej napravi — igrajo lahko <b>trije igralci</b>, vsak s svojim napredkom. Z gumbom 📤 ga preneseš ali deliš na drugo napravo, tam pa ga uvoziš na prosto mesto.<br />👨‍👩‍👦 Za starše: govor prepoznava brskalnik (najbolje deluje v Chromu ali Safariju, potrebuje internet in dovoljenje za mikrofon). Pod ⚙️ lahko vklopite, da izgovorjavo ocenite sami.',
      nz_title:      "📗 Nemški zvezek 🎤",
      nz_hint:       'Izberi <b>poglavje</b> in opravi naloge: <b>Spoznaj</b> besede, <b>Poslušaj</b> in izberi, <b>Ponovi</b> na glas in <b>Povej</b> po nemško.<br />🧩 Pri stvareh, živalih in ljudeh je še naloga <b>der, die ali das?</b> — vsaka nemška beseda ima svoj člen (der je moder, die rdeč, das zelen).<br />🎤 Tapni mikrofon in povej na glas — če je prav, dobiš kljukico in greš naprej. 🔊 predvaja izgovorjavo, 🐢 počasneje. Če člen pri govorjenju izpustiš, beseda vseeno šteje.<br />💡 Kratko besedo lahko poveš tudi v povedi (npr. »Das Auto ist rot« ali »zwei Hunde«) — mikrofon jo tako lažje razume.<br />⭐ Eno, dve ali tri <b>sive</b> zvezdice dobiš glede na to, koliko je bilo prav. Tri <b>zlate</b> dobiš, ko je vse prav — dovoljen je en spodrsljaj. Ko opraviš cel sklop, dobiš <b>značko</b>!<br />💾 Napredek se shrani na tej napravi — igrajo lahko <b>trije igralci</b>, vsak s svojim napredkom. Z gumbom 📤 ga preneseš ali deliš na drugo napravo, tam pa ga uvoziš na prosto mesto.<br />👨‍👩‍👦 Za starše: govor prepoznava brskalnik (najbolje deluje v Chromu ali Safariju, potrebuje internet in dovoljenje za mikrofon). Pod ⚙️ lahko vklopite, da izgovorjavo ocenite sami.',
      po_title:      "🧮 Poštevanka ⚡",
      po_hint:       'Izberi <b>poglavje</b> (poštevanko enega števila) in opravi naloge: <b>Spoznaj</b>, <b>Množi</b>, <b>Neznani faktor</b> in <b>Deli</b>.<br />🔢 Rezultat vpiši s številkami na zaslonu ali s tipkovnico — ko je vpisan, se preveri sam.<br />⏱️ Pri vsakem računu teče <b>odštevalnik</b>: hiter odgovor prinese tri zvezdice, počasnejši dve ali eno. Odgovoriš lahko tudi po izteku časa, a to šteje najmanj.<br />⭐ Eno, dve ali tri <b>sive</b> zvezdice dobiš glede na to, koliko je bilo prav in kako hitro. Tri <b>zlate</b> dobiš, ko si hiter skoraj pri vseh računih — dovoljen je en spodrsljaj. Ko opraviš cel sklop, dobiš <b>značko</b>!<br />💾 Napredek se shrani na tej napravi — igrajo lahko <b>trije igralci</b>, vsak s svojim napredkom. Z gumbom 📤 ga preneseš ali deliš na drugo napravo, tam pa ga uvoziš na prosto mesto.<br />🐢 Mlajšim lahko pod ⚙️ vklopite več časa za razmislek.',
      zj_title:      "🐉 Zmajeva jajca 🥚",
      zj_hint:       "🥚 Poišči <b>dvanajst zmajevih jajc</b> in vsakega odnesi k ognju z runami. Pošastim se skrij, jih prelisiči ali zbeži!<br />🎮 <b>Xbox kontroler</b>: leva palčka = hoja, desna = pogled, <b>A</b> = skok, <b>LB</b> = tek, <b>B</b> = plazi se, <b>RT</b> = vrzi kamen, <b>LT</b> = ščit, <b>RB</b> = preval, <b>X</b> = vzemi/pogovor, <b>Y</b> = bakla, križec: gor = zemljevid, dol = zvonček, levo = knjiga pošasti<br />⌨️ <b>W A S D</b> + miška &nbsp;•&nbsp; <b>preslednica</b> = skok, <b>Shift</b> = tek, <b>C</b> = plazi se &nbsp;•&nbsp; levi klik = kamen, desni klik = ščit &nbsp;•&nbsp; <b>F</b> = preval, <b>E</b> = vzemi/pogovor, <b>R</b> = bakla, <b>M</b> = zemljevid, <b>N</b> = zvonček, <b>B</b> = knjiga pošasti<br />👥 V dvoje: v meniju izberi »Dva igralca«. Igra se sproti shranjuje.",
      bo_title:      "🐾 Majhna bolha 👞",
      bo_hint:       "Si majhna bolha v hiši velikanov. Skači, najdi si zavetje in pazi, da te kdo ne pohodi! <b>W A S D</b> in miška, drži <b>levi klik</b> za velik skok, <b>E</b> jej, govori in spi, <b>F</b> vzemi stvar, <b>Shift</b> drži se. Igraš lahko tudi z Xbox kontrolerjem in v dvoje. Igra se sama shrani.",
      ko_title:      "🔪 Mesar na kolinah 🌭",
      ko_hint:       "🌭 Pojdi do hiše, iz katere se kadi, <b>potrkaj</b> in pomagaj pri kolinah. Sledi rumenim puščicam!<br />🎮 <b>Xbox kontroler</b>: leva palčka = hoja in delo, desna = pogled, <b>A</b> = potrkaj/pritisni, <b>LB</b> = tek, <b>Y</b> = kolo ali kombi, <b>☰</b> = premor.<br />⌨️ <b>Tipkovnica</b>: WASD + miška, <b>preslednica</b> ali levi klik = pritisni, Shift = tek, Q = kolo ali kombi, P = premor.",
      kg_title:      "🧱 Kockograd 🚗",
      kg_hint:       "<b>Vozi, raziskuj in gradi!</b> Miška gleda, <b>W A S D</b> hodi ali vozi, <b>E</b> vstopi v avto, <b>levi klik</b> razbije in <b>desni klik</b> postavi kocko (drži in vleci za cel zid), <b>N</b> odpre čarobne načrte, <b>M</b> zemljevid. Z Xbox kontrolerjem: <b>LT</b> postavi, <b>RT</b> razbije, <b>X</b> vstopi, <b>Y</b> pokaže vse kocke. Svet se shranjuje sam.",
      dz_title:      '🐾 Andrejev dnevnik živali 📖',
      dz_hint:       '👀 Pojdi <b>blizu živali in jo glej</b>: sama se zapiše v zvezek. Vsaka počne več stvari!<br />🎮 <b>Xbox kontroler</b>: leva palčka = hoja, desna = pogled, <b>LT</b> = fotoaparat, <b>RT</b> = slikaj, <b>X</b> = pomagaj/postavi, <b>Y</b> = zvezek, <b>RB</b> = namig, <b>LB</b> = tek, <b>A</b> = skok.<br />⌨️ <b>Tipkovnica</b>: WASD + miška, desni klik = fotoaparat, levi klik = slikaj, E, Q = zvezek, F = namig, Shift = tek, preslednica = skok.<br />👥 <b>Dva igralca</b>: razdeljen zaslon, skupen zvezek. 🖥️ Samo za računalnik.',
      ll_title:      '🦁 Lačni levček 🍖',
      ll_hint:       '🌾 Skrij se v <b>visoko travo</b>, počepni in se priplazi do gazele. Ko si blizu, <b>skoči</b>! Poberi meso in ga pojej ali odnesi domov.<br />🎮 <b>Xbox kontroler</b>: leva palčka = hoja, desna = pogled, <b>RT</b> = skok na plen, <b>LT</b> = glej plen, <b>B</b> = plazi se, <b>LB</b> = tek, <b>A</b> = skok, <b>X</b> = poberi/jej/pij, <b>RB</b> = šapa, <b>Y</b> = rjovenje<br />⌨️ <b>W A S D</b> + miška &nbsp;•&nbsp; levi klik = skok na plen &nbsp;•&nbsp; <b>C</b> = plazi se, <b>Shift</b> = tek, <b>preslednica</b> = skok, <b>E</b> = poberi/jej/pij, <b>F</b> = šapa, <b>R</b> = rjovenje<br />👥 V dvoje: v meniju izberi »Dva igralca«, vsak si izbere svojo žival. V vsakem poglavju so skrite <b>3 zlate šape</b>.',
      js_title:      "🦅 Jekleni sokol 🤖",
      js_hint:       '👥 <b>Dva igralca</b>: v meniju izberi »Dva igralca«, nato vsak pritisne <b>A</b> na svojem kontrolerju (ali <b>Enter</b> na tipkovnici), z <b>◀ ▶</b> izbere svojega vojaka (🦅 🐯 🐺 🐍) in potrdi z <b>A</b>. Če soigralec pade, stopi k njemu in drži <b>X</b> (na tipkovnici <b>E</b>).<br />🎮 <b>Xbox kontroler</b>: poveži ga z računalnikom (USB ali Bluetooth) in pritisni <b>A</b>. Leva palčka = hoja, desna = pogled, <b>RT</b> = strel, <b>LT</b> = merjenje, <b>X</b> = uporabi/napolni, <b>Y</b> = druga puška<br />⌨️ <b>W A S D</b> + miška &nbsp;•&nbsp; levi klik = strel, desni = merjenje &nbsp;•&nbsp; <b>E</b> = uporabi, <b>R</b> = napolni, <b>G</b> = granata, <b>B</b> = daljnogled, <b>C</b> = počepni<br />💡 Vsaka puška, ki jo najdeš, ostane v tvoji orožarni. V vsaki misiji so skrite <b>3 zlate medalje</b>. Vse tipke so v meniju pod »Upravljanje«.',
      mp_title:      "🥋 Mojster palice 🧟",
      mp_hint:       'Premikaj se: <b>↑ ↓ ← →</b> ali <b>W A S D</b> (levo/desno obrača tudi kamero) &nbsp;•&nbsp; <b>Preslednica</b> = udarec s palico &nbsp;•&nbsp; <b>M</b> = vrtinec (ko je či ☯ vsaj do polovice)<br />📱 Telefon: <b>joystick</b> (spodaj levo) za premik, <b>gumba</b> (spodaj desno): 👊 udarec in 🌀 vrtinec. Za pogled naokrog povleci s prstom ali miško po sliki.<br />💡 Tretji udarec zapored je <b>najmočnejši</b>! S palico lahko odbiješ nindžine zvezdice. Radar (zgoraj desno) kaže, kje so napadalci. Po vsakem valu izberi izboljšavo in premagaj Zombijskega cesarja.',
      spp_title:     "📄 Škarje proti papirčku ✂️",
      spp_hint:      'Premikaj se: <b>↑ ↓ ← →</b> ali <b>W A S D</b> &nbsp;•&nbsp; <b>Preslednica</b> = lok / samostrel &nbsp;•&nbsp; <b>M</b> = meč<br />📱 Telefon: <b>joystick</b> (spodaj levo) za premik, <b>gumba</b> (spodaj desno): 🏹 streljaj in ⚔️ meč<br />💡 Škarje skačejo nate, a ne čez kaktuse! Po <b>5</b> premaganih škarjah dobiš puščice (poberi jih s tal), po <b>10</b> samostrel. Premagaj vse in pridi v puščico — zaklad tam velja za vse naslednje igre.',
    },
    en: {
      site_title:    "Action for everyone",
      site_doctitle: "Action for everyone – games and comics by three brothers",
      site_tagline:  "Games and comics made by us brothers.",
      nav_home:      "Home",
      nav_donate:    "Donate ♥",
      nav_share:     "Share",
      share_copied:  "Link copied! 📋",
      team_heading:  "Our team",
      stories_heading: "Pick a game or a comic",
      coming_soon:   "New ones coming soon!",
      play_btn:      "Play ▶",
      read_btn:      "Read comic 📖",
      type_game:     "Game",
      type_strip:    "Comic",
      by_author:     "Author:",
      by_guest:      "Guest author:",
      back_home:     "← Back to home",
      comic_prev:    "‹ Back",
      comic_next:    "Next ›",
      donate_heading: "Support the team ♥",
      donate_text:   "Three brothers make these games and comics. Every euro makes us happy and inspires new stories. You're sending to our dad, Rok. Thank you!",
      donate_bank_heading: "Or send to our account:",
      donate_close:  "Close",
      footer_made:   "Made by brothers · for fun and learning",
      contact_link:  "✉️ Email us: akcijazavse@gmail.com",
      contact_note:  "For feedback or to get notified about new comics. We use your email only for that and never share it; unsubscribe anytime.",
      game_title:    "⚡ Electrons: fear in their hands ⚡",
      game_hint:     'Keys: <b>↑ ↓</b> or <b>W / S</b> &nbsp;•&nbsp; <b>Space</b> = shoot &nbsp;•&nbsp; <b>M</b> = super power (when charged)<br />📱 Phone: <b>joystick</b> (bottom-left) to move, <b>buttons</b> (bottom-right) to shoot & super power<br />💡 Collect <b>3 electricities</b> to get back <b>one life</b> ❤️ &nbsp;•&nbsp; 🔋 Collect <b>5 batteries</b> to charge the <b>super power</b> (it does not charge by itself!)',
      rk_title:      "🐟 Fish Slap 🐟",
      rk_hint:       'Keys: <b>↑ ↓ ← →</b> or <b>W A S D</b> to swim &nbsp;•&nbsp; <b>Space</b> = bubble &nbsp;•&nbsp; <b>M</b> = tail slap<br />📱 Phone: <b>joystick</b> (bottom-left) to swim, <b>buttons</b> (bottom-right) for bubble & tail<br />💡 Collect <b>hearts</b> ❤️ for life. Beat the giant fish!',
      k_title:       "🥕 Night of the Scary Carrots 🐱",
      k_hint:        'Keys: <b>↑ ↓ ← →</b> or <b>W A S D</b> to walk &nbsp;•&nbsp; <b>Space</b> = claw &nbsp;•&nbsp; <b>M</b> = bite<br />📱 Phone: <b>joystick</b> (bottom-left) to walk, <b>buttons</b> (bottom-right) for claw & bite<br />💡 Collect <b>hearts</b> ❤️ for life. Beat the giant carrot!',
      iz_title:      "🧟 Zombie Invasion 🧟",
      iz_hint:       'Keys: <b>↑ ↓ ← →</b> or <b>W A S D</b> to move &nbsp;•&nbsp; <b>Space</b> = minigun &nbsp;•&nbsp; <b>M</b> = club<br />📱 Phone: <b>joystick</b> (bottom-left) to move, <b>buttons</b> (bottom-right) for minigun & club<br />💡 Cure the zombies back into people and beat the giant zombie head!',
      np_title:      "➖ Attack of the Dashes ➖",
      np_hint:       '1D duel! <b>Blue</b>: <b>A</b> = shoot, <b>Q</b> = charged shot &nbsp;•&nbsp; <b>Red</b> (2 players): <b>L</b> = shoot, <b>O</b> = charged shot<br />📱 Phone: <b>tap</b> your half = shoot, <b>hold</b> = charged shot<br />💡 Ammo: 3 shots, then a 2–3 s pause. Two shots cancel out on impact (POW!). A hit shrinks your rival — shrink to a dot and you lose!',
      bm_title:      "🐭 Warrior Mice ⚔️",
      bm_hint:       'Move: <b>↑ ↓ ← →</b> or <b>W A S D</b> &nbsp;•&nbsp; 📱 Phone: <b>joystick</b> (bottom-left)<br />💡 Walk down the corridor past the sleeping cats. Solve their math problems to reach the big cheese!',
      bd_title:      "🐹 Battle of Furs ⚔️",
      bd_hint:       'Move: <b>↑ ↓ ← →</b> or <b>W A S D</b> &nbsp;•&nbsp; <b>Space</b> = shoot &nbsp;•&nbsp; <b>M</b> = water sword<br />📱 Phone: <b>joystick</b> (bottom-left) to move, <b>buttons</b> (bottom-right): 💧 shoot and ⚔️ water sword<br />💡 Roam freely through space! Beat robots, probes and rockets across 4 Marses. You can take a robot\'s gun and keep it.',
      az_title:      "📒 English Notebook 🎤",
      az_hint:       'Pick a <b>chapter</b> and do the tasks: <b>Learn</b> the words, <b>Listen</b> and pick, <b>Repeat</b> out loud and <b>Say</b> it in English.<br />💬 In unit 5 you only <b>hear</b> the question: look at the picture, pick the answer and then <b>answer out loud with a whole sentence</b> ("Have you got a pen?" → "Yes, I have.").<br />🧩 In the gap tasks (<b>in, on or under?</b>, <b>am, is or have got?</b>, <b>is, has got or can?</b>) look at the picture and fill in the right word.<br />🎤 Tap the microphone and say it out loud — if it is right you get a tick and move on. 🔊 plays the pronunciation, 🐢 plays it slower.<br />💡 You can also say a short word together with another one (e.g. "red pencil case" or "seven markers") — the microphone understands it more easily.<br />⭐ You get one, two or three <b>grey</b> stars depending on how much was right. Three <b>gold</b> stars when everything is right — one slip is allowed. Finish a whole unit to earn a <b>badge</b>!<br />💾 Progress is saved on this device — <b>three players</b> can play, each with their own progress. Use 📤 to download or share it to another device and import it there on a free slot.<br />👨‍👩‍👦 For parents: the browser recognises the speech (works best in Chrome or Safari, needs the internet and microphone permission). Under ⚙️ you can choose to score the pronunciation yourself.',
      nz_title:      "📗 German Notebook 🎤",
      nz_hint:       'Pick a <b>chapter</b> and do the tasks: <b>Learn</b> the words, <b>Listen</b> and pick, <b>Repeat</b> out loud and <b>Say</b> it in German.<br />🧩 Things, animals and people have one more task: <b>der, die or das?</b> — every German word has its own article (der is blue, die red, das green).<br />🎤 Tap the microphone and say it out loud — if it is right you get a tick and move on. 🔊 plays the pronunciation, 🐢 plays it slower. If you leave the article out when speaking, the word still counts.<br />💡 You can also say a short word in a sentence (e.g. "Das Auto ist rot" or "zwei Hunde") — the microphone understands it more easily.<br />⭐ You get one, two or three <b>grey</b> stars depending on how much was right. Three <b>gold</b> stars when everything is right — one slip is allowed. Finish a whole unit to earn a <b>badge</b>!<br />💾 Progress is saved on this device — <b>three players</b> can play, each with their own progress. Use 📤 to download or share it to another device and import it there on a free slot.<br />👨‍👩‍👦 For parents: the browser recognises the speech (works best in Chrome or Safari, needs the internet and microphone permission). Under ⚙️ you can choose to score the pronunciation yourself.',
      po_title:      "🧮 Times Tables ⚡",
      po_hint:       'Pick a <b>chapter</b> (one times table) and do the tasks: <b>Learn</b>, <b>Multiply</b>, <b>Missing factor</b> and <b>Divide</b>.<br />🔢 Enter the result with the on-screen numbers or the keyboard — it is checked as soon as it is typed.<br />⏱️ A <b>countdown</b> runs for every sum: a fast answer earns three stars, a slower one two or one. You can still answer after time runs out, but it counts the least.<br />⭐ You get one, two or three <b>grey</b> stars depending on how much was right and how fast. Three <b>gold</b> stars when you are fast on almost every sum — one slip is allowed. Finish a whole unit to earn a <b>badge</b>!<br />💾 Progress is saved on this device — <b>three players</b> can play, each with their own progress. Use 📤 to download or share it to another device and import it there on a free slot.<br />🐢 For younger children you can switch on more thinking time under ⚙️.',
      zj_title:      "🐉 Dragon Eggs 🥚",
      zj_hint:       "🥚 Find <b>twelve dragon eggs</b> and carry each one to a rune fire. Hide from the monsters, outsmart them or run!<br />🎮 <b>Xbox controller</b>: left stick = move, right = look, <b>A</b> = jump, <b>LB</b> = run, <b>B</b> = sneak, <b>RT</b> = throw a stone, <b>LT</b> = shield, <b>RB</b> = roll, <b>X</b> = take/talk, <b>Y</b> = torch, D-pad: up = map, down = bell, left = monster book<br />⌨️ <b>W A S D</b> + mouse &nbsp;•&nbsp; <b>space</b> = jump, <b>Shift</b> = run, <b>C</b> = sneak &nbsp;•&nbsp; left click = stone, right click = shield &nbsp;•&nbsp; <b>F</b> = roll, <b>E</b> = take/talk, <b>R</b> = torch, <b>M</b> = map, <b>N</b> = bell, <b>B</b> = monster book<br />👥 Two players: choose “Two players” in the menu. The game saves as you play.",
      bo_title:      "🐾 Tiny Flea 👞",
      bo_hint:       "You are a tiny flea in a house of giants. Jump, find a shelter and watch out that nobody steps on you! <b>W A S D</b> and mouse, hold <b>left click</b> for a big jump, <b>E</b> eat, talk and sleep, <b>F</b> pick up a thing, <b>Shift</b> hold on. You can also play with an Xbox controller and with two players. The game saves itself.",
      ko_title:      "🔪 The Village Butcher 🌭",
      ko_hint:       "🌭 Walk to the house with the smoking chimney, <b>knock</b> and help the family. Follow the yellow arrows!<br />🎮 <b>Xbox controller</b>: left stick = walk and work, right stick = look, <b>A</b> = knock/press, <b>LB</b> = run, <b>Y</b> = bicycle or van, <b>☰</b> = pause.<br />⌨️ <b>Keyboard</b>: WASD + mouse, <b>space</b> or left click = press, Shift = run, Q = bicycle or van, P = pause.",
      kg_title:      "🧱 Blockburg 🚗",
      kg_hint:       "<b>Drive, explore and build!</b> The mouse looks around, <b>W A S D</b> walks or drives, <b>E</b> gets into the car, <b>left click</b> breaks and <b>right click</b> places a block (hold and drag for a whole wall), <b>N</b> opens the magic plans, <b>M</b> the map. With an Xbox controller: <b>LT</b> places, <b>RT</b> breaks, <b>X</b> gets in, <b>Y</b> shows all blocks. The world saves itself.",
      dz_title:      '🐾 Andrej\'s Animal Diary 📖',
      dz_hint:       '👀 Go <b>close to an animal and look at it</b>: it goes into your notebook by itself. Each one does several things!<br />🎮 <b>Xbox controller</b>: left stick = move, right = look, <b>LT</b> = camera, <b>RT</b> = shoot a photo, <b>X</b> = help/build, <b>Y</b> = notebook, <b>RB</b> = hint, <b>LB</b> = run, <b>A</b> = jump.<br />⌨️ <b>Keyboard</b>: WASD + mouse, right click = camera, left click = shoot a photo, E, Q = notebook, F = hint, Shift = run, space = jump.<br />👥 <b>Two players</b>: split screen, shared notebook. 🖥️ Computers only.',
      ll_title:      '🦁 The Hungry Lion Cub 🍖',
      ll_hint:       '🌾 Hide in the <b>tall grass</b>, crouch and sneak up on a gazelle. When you are close, <b>pounce</b>! Pick up the meat and eat it or carry it home.<br />🎮 <b>Xbox controller</b>: left stick = move, right = look, <b>RT</b> = pounce, <b>LT</b> = watch prey, <b>B</b> = sneak, <b>LB</b> = sprint, <b>A</b> = jump, <b>X</b> = take/eat/drink, <b>RB</b> = paw, <b>Y</b> = roar<br />⌨️ <b>W A S D</b> + mouse &nbsp;•&nbsp; left click = pounce &nbsp;•&nbsp; <b>C</b> = sneak, <b>Shift</b> = sprint, <b>space</b> = jump, <b>E</b> = take/eat/drink, <b>F</b> = paw, <b>R</b> = roar<br />👥 Two players: choose “Two players” in the menu and each picks an animal. Every chapter hides <b>3 golden paws</b>.',
      js_title:      "🦅 Steel Falcon 🤖",
      js_hint:       '👥 <b>Two players</b>: choose “Two players” in the menu, then each player presses <b>A</b> on their controller (or <b>Enter</b> on the keyboard), picks a soldier with <b>◀ ▶</b> (🦅 🐯 🐺 🐍) and confirms with <b>A</b>. If your partner goes down, walk up and hold <b>X</b> (<b>E</b> on the keyboard).<br />🎮 <b>Xbox controller</b>: connect it to the computer (USB or Bluetooth) and press <b>A</b>. Left stick = move, right = look, <b>RT</b> = shoot, <b>LT</b> = aim, <b>X</b> = use/reload, <b>Y</b> = next weapon<br />⌨️ <b>W A S D</b> + mouse &nbsp;•&nbsp; left click = shoot, right = aim &nbsp;•&nbsp; <b>E</b> = use, <b>R</b> = reload, <b>G</b> = grenade, <b>B</b> = binoculars, <b>C</b> = crouch<br />💡 Every weapon you find stays in your armoury. Each mission hides <b>3 gold medals</b>. All the keys are in the menu under “Controls”.',
      mp_title:      "🥋 Master of the Staff 🧟",
      mp_hint:       'Move: <b>↑ ↓ ← →</b> or <b>W A S D</b> (left/right also turns the camera) &nbsp;•&nbsp; <b>Space</b> = staff strike &nbsp;•&nbsp; <b>M</b> = whirlwind (when chi ☯ is at least half full)<br />📱 Phone: <b>joystick</b> (bottom-left) to move, <b>buttons</b> (bottom-right): 👊 strike and 🌀 whirlwind. Drag across the picture with a finger or the mouse to look around.<br />💡 The third hit in a row is the <b>strongest</b>! You can bat ninja stars back with the staff. The radar (top-right) shows where the attackers are. Pick an upgrade after every wave and beat the Zombie Emperor.',
      spp_title:     "📄 Scissors vs. Paper ✂️",
      spp_hint:      'Move: <b>↑ ↓ ← →</b> or <b>W A S D</b> &nbsp;•&nbsp; <b>Space</b> = bow / crossbow &nbsp;•&nbsp; <b>M</b> = sword<br />📱 Phone: <b>joystick</b> (bottom-left) to move, <b>buttons</b> (bottom-right): 🏹 shoot and ⚔️ sword<br />💡 Scissors leap at you, but not over the cacti! Beat <b>5</b> scissors to get arrows (pick them up), beat <b>10</b> to get the crossbow. Beat them all and reach the pencil case — its treasure counts for every game after.',
    },
  };

  let lang = localStorage.getItem(KEY) === "en" ? "en" : "sl";
  const listeners = [];

  function t(k) {
    return (dict[lang] && dict[lang][k]) || dict.sl[k] || k;
  }

  function apply() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = t(el.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      el.innerHTML = t(el.getAttribute("data-i18n-html"));
    });
    const titleEl = document.querySelector("[data-i18n-doctitle]");
    if (titleEl) {
      // igre: "Ime igre – igra – Akcija za vse" (brez sličic), da se strani v iskalniku ločijo
      const k = titleEl.getAttribute("data-i18n-doctitle");
      document.title = k.indexOf("site_") === 0 ? t(k)
        : t(k).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}!?.]+$/gu, "") + " – " + t("type_game").toLowerCase() + " – " + t("site_title");
    }
    listeners.forEach((fn) => fn(lang));
  }

  function setLang(l) {
    lang = l === "en" ? "en" : "sl";
    localStorage.setItem(KEY, lang);
    apply();
  }

  window.AZV = {
    get lang() { return lang; },
    t: t,
    apply: apply,
    setLang: setLang,
    toggle: function () { setLang(lang === "sl" ? "en" : "sl"); },
    onChange: function (fn) { listeners.push(fn); },
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", apply);
  } else {
    apply();
  }
})();
