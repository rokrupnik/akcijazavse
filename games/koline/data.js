/* ===========================================================
   MESAR NA KOLINAH — vsa besedila (slovensko, angleško). Brez uvozov,
   da jih lahko prebere tudi Node (snemanje govora). Izgovorijo se
   samo besedila iz te datoteke, nikoli sestavljena sproti.
   =========================================================== */

/* gumbi: na zaslonu VELIKE ČRKE, izgovorjeno navadno */
export const BTN = {
  play: ["IGRAJ", "PLAY"], cont: ["NADALJUJ", "CONTINUE"], fresh: ["NOVA IGRA", "NEW GAME"], who: ["KDO SI?", "WHO ARE YOU?"], set: ["NASTAVITVE", "SETTINGS"], ctl: ["TIPKE", "CONTROLS"], back: ["NAZAJ", "BACK"], home: ["GLAVNI MENI", "MAIN MENU"], ok: ["V REDU", "OK"], yes: ["DA", "YES"], no: ["NE", "NO"], next: ["NAPREJ", "NEXT"], leave: ["GREM NAPREJ", "MOVE ON"], buy: ["KUPI", "BUY"], all: ["VSE KORAKE", "EVERY STEP"], fast: ["HITRO", "QUICK"], parents: ["RAZUMEM, ZAČNIMO", "GOT IT, LET'S START"],
};

export const LINES = {
  parents: ["Igra stvarno prikazuje domače koline: od jutranjega čaja do skupnega kosila. Prašič je omamljen v trenutku in nič ne trpi. Prikaz je miren in brez grozljivih prizorov. Mlajši otroci naj igrajo skupaj z odraslim.", "This game gives a true picture of a traditional home pig slaughter, from the morning tea to the shared meal. The pig is stunned in an instant and does not suffer. The scenes are calm and never gory. We suggest that younger children play with an adult."],
  title: ["Mesar na kolinah.", "The Village Butcher."],
  who: ["Kdo bo mesar?", "Who will be the butcher?"],
  mode: ["Želiš narediti vse korake ali samo glavne? Pri hitri igri ti domači pomagajo.", "Do you want to do every step, or only the main ones? In a quick game the family helps you."],
  reset: ["Začnem čisto znova? Denar in orodje bosta izginila.", "Start all over again? Your money and tools will be gone."],
  story: ["Zima je. V vasi je čas kolin. Ti si mesar. Hodiš od hiše do hiše in pomagaš ljudem.", "It is winter, the time for koline in the village. You are the butcher. You go from house to house and help people."],
  goal: ["Varčuj denar. Ko ga bo dovolj, odpreš svojo mesnico!", "Save your money. When you have enough, you can open your own butcher's shop!"],
  walk: ["Pojdi do hiše, iz katere se kadi. Rumena puščica kaže pot.", "Walk to the house with the smoke. The yellow arrow shows the way."],
  gate: ["Tukaj je. Potrkaj na vrata!", "This is the place. Knock at the gate!"],
  station: ["Pojdi do puščice.", "Go to the arrow."],
  tapdog: ["Psiček te ima rad.", "The dog likes you."],
  evening: ["Večer je. Pojdi domov spat. Lahko greš tudi v trgovino.", "It is evening. Go home to bed. You can also visit the shop."],
  sleep: ["Lahko noč!", "Good night!"],
  morning: ["Dobro jutro! Danes čaka nova hiša.", "Good morning! A new house is waiting today."],
  snow: ["Ponoči je zapadel sneg.", "It snowed during the night."],
  oops: ["Ne tja. Poskusi drugje.", "Not there. Try another one."],
  slow: ["Počasi in mirno.", "Slow and calm."],
  shop: ["Dober dan! Kaj želiš danes?", "Hello! What would you like to buy today?"],
  smith: ["Živijo! Moje orodje je najboljše.", "Hi there! My tools are the best."],
  bought: ["Kupljeno!", "It's yours!"],
  poor: ["Za to še nimaš dovolj denarja.", "You do not have enough money for that yet."],
  rich: ["Dovolj denarja imaš! V trgovini lahko kupiš svojo mesnico!", "You have enough money! You can buy your own butcher's shop at the store!"],
  ride: ["Po cesti se lahko pelješ.", "You can ride on the road."],
  end1: ["To je tvoja mesnica! Vsa vas je prišla na odprtje.", "This is your butcher's shop! The whole village has come to the opening."],
  end2: ["Dober mesar dela mirno, čisto in spoštuje živali.", "A good butcher works calmly and cleanly, and respects the animals."],
  end3: ["Hvala, ker pomagaš ljudem v vasi!", "Thank you for helping the people of the village!"],
  more: ["Še vedno lahko hodiš na koline.", "You can still go from house to house."],
  star3: ["Odlično!", "Excellent!"], star2: ["Zelo dobro!", "Very good!"], star1: ["Dobro!", "Good!"],
  helped: ["To so naredili domači.", "The family did this part."],
};

/* kmetije v vrstnem redu obiska: pozdrav, pujs, klepet ob poti in zahvala */
export const FARMS = [
  { id: "cebelar", ic: "🐝", n: ["PRI ČEBELARJU", "THE BEEKEEPER'S"], pig: 0, pay: 80, hi: ["Dobro jutro, mesar! Vse je pripravljeno.", "Good morning, butcher! Everything is ready."], talk: ["Naše čebele se pozimi v panju stisnejo skupaj in jedo med.", "In winter our bees huddle together in the hive and eat honey."], bye: ["Hvala! Vzemi še kozarec medu.", "Thank you! Take a jar of honey too."] },
  { id: "sadjar", ic: "🍎", n: ["PRI SADJARJU", "THE FRUIT GROWER'S"], pig: 2, pay: 90, hi: ["Dobro jutro! Lepo, da si tukaj.", "Good morning! How nice to see you."], talk: ["Iz naših jabolk delamo sok in suhe krhlje.", "We make juice and dried slices from our apples."], bye: ["Hvala! Tukaj je košara jabolk.", "Thank you! Here is a basket of apples."] },
  { id: "mizar", ic: "🪚", n: ["PRI MIZARJU", "THE CARPENTER'S"], pig: 1, pay: 100, hi: ["Dobro jutro! Miza za rezanje je nova.", "Good morning! The cutting table is new."], talk: ["To je krškopoljski prašič. Črn je in ima bel pas.", "This is a Krškopolje pig. It is black with a white belt."], bye: ["Hvala! Naredil sem ti novo desko.", "Thank you! I made you a new cutting board."] },
  { id: "mlinar", ic: "🌾", n: ["PRI MLINARJU", "THE MILLER'S"], pig: 0, pay: 110, hi: ["Dobro jutro! Pri nas prašiča garamo.", "Good morning! At our house we scald the pig."], talk: ["Naš mlin melje ajdo za kašo v krvavicah.", "Our mill grinds buckwheat for the blood sausages."], bye: ["Hvala! Vzemi vrečo moke za kruh.", "Thank you! Take a bag of flour for bread."] },
  { id: "loncar", ic: "🏺", n: ["PRI LONČARJU", "THE POTTER'S"], pig: 2, pay: 120, hi: ["Dobro jutro! Čaj je že na mizi.", "Good morning! The tea is on the table."], talk: ["V naših glinenih loncih ostane hrana dolgo dobra.", "Food keeps for a long time in our clay pots."], bye: ["Hvala! Tukaj je lonček zate.", "Thank you! Here is a little pot for you."] },
  { id: "vinar", ic: "🍇", n: ["PRI VINARJU", "THE WINEGROWER'S"], pig: 1, pay: 130, hi: ["Dobro jutro! Voda v kotlu se že greje.", "Good morning! The water in the cauldron is heating up."], talk: ["Jeseni smo tukaj trgali grozdje. Zdaj trta počiva.", "We picked the grapes here in autumn. Now the vines are resting."], bye: ["Hvala! Vzemi steklenico grozdnega soka.", "Thank you! Take a bottle of grape juice."] },
];
export const PAY = { 80: ["Plačilo je osemdeset evrov.", "The pay is eighty euros."], 90: ["Plačilo je devetdeset evrov.", "The pay is ninety euros."], 100: ["Plačilo je sto evrov.", "The pay is one hundred euros."], 110: ["Plačilo je sto deset evrov.", "The pay is one hundred and ten euros."], 120: ["Plačilo je sto dvajset evrov.", "The pay is one hundred and twenty euros."], 130: ["Plačilo je sto trideset evrov.", "The pay is one hundred and thirty euros."] };
export const TIP = [null, ["Dodamo še deset evrov napitnine.", "We add a tip of ten euros."], ["Lepo delo! Dodamo še dvajset evrov napitnine.", "Nice work! We add a tip of twenty euros."], ["Odlično delo! Dodamo še trideset evrov napitnine.", "Excellent work! We add a tip of thirty euros."]];

/* poglavja dela (pas na vrhu zaslona) */
export const PHASES = [["pri", "☕", ["PRIPRAVA", "GETTING READY"]], ["puj", "🐖", ["PUJS", "THE PIG"]], ["koz", "🔪", ["KOŽA", "THE SKIN"]], ["cis", "🪣", ["ČIŠČENJE", "CLEANING"]], ["raz", "🥩", ["RAZKOS", "CUTTING UP"]], ["klo", "🌭", ["KLOBASE", "SAUSAGES"]], ["kos", "🍲", ["KOSILO", "THE MEAL"]]];

/* koraki: n napis, t kaj narediš, w zakaj (pove se pred navodilom), ok na koncu */
export const STEP = {
  knock: { ic: "🚪", n: ["POTRKAJ", "KNOCK"], t: ["Potrkaj!", "Knock!"] },
  tea: { ic: "☕", n: ["TOPEL ČAJ", "WARM TEA"], w: ["Zunaj je mraz. Babica ti prinese čaj.", "It is cold outside. Grandma brings you some tea."], t: ["Spij čaj. Pritiskaj gumb!", "Drink your tea. Press the button!"], ok: ["Mmm, topel čaj.", "Mmm, warm tea."] },
  wash: { ic: "🧼", n: ["UMIJ SI ROKE", "WASH YOUR HANDS"], w: ["Mesar ima vedno čiste roke.", "A butcher always has clean hands."], t: ["Drgni sem in tja!", "Rub back and forth!"], ok: ["Roke so čiste.", "Your hands are clean."] },
  dress: { ic: "🧤", n: ["OBLECI SE", "GET DRESSED"], t: ["Obleci predpasnik in rokavice. Pritisni gumb!", "Put on your apron and gloves. Press the button!"], ok: ["Pripravljeno!", "All set!"] },
  sharp: { ic: "🔪", n: ["NABRUSI NOŽ", "SHARPEN THE KNIFE"], w: ["Oster nož reže lepo in je varnejši.", "A sharp knife cuts neatly and is safer."], t: ["Vleci levo in desno, ko se krog zapre!", "Pull left and right when the ring closes!"], ok: ["Nož je oster.", "The knife is sharp."] },
  fire: { ic: "🔥", n: ["ZAKURI POD KOTLOM", "HEAT THE CAULDRON"], w: ["Za delo potrebujemo vročo vodo.", "We need hot water for the work."], t: ["Naloži drva. Pritiskaj gumb!", "Add some logs. Press the button!"], ok: ["Voda je vroča. Pazi, otroci ne smejo blizu!", "The water is hot. Careful, children must stay away!"] },
  lead: { ic: "🐖", n: ["PRIPELJI PUJSA", "LEAD THE PIG"], w: ["Pujs je lepo živel. Zdaj ga mirno pripeljemo.", "The pig has had a good life. Now we lead it out calmly."], t: ["Hodi počasi. Ko se ustavi, ga pobožaj.", "Walk slowly. When it stops, stroke it."], ok: ["Pujs je miren. Domači ga držijo.", "The pig is calm. The family holds it."] },
  stun: { ic: "🎯", n: ["OMAMI PUJSA", "STUN THE PIG"], w: ["Mesarska pištola pujsa omami v trenutku. Nič ne čuti.", "The butcher's pistol stuns the pig in an instant. It feels nothing."], t: ["Nastavi jo na sredino čela, malo nad oči. Tam, kjer se črti križata.", "Place it on the middle of the forehead, just above the eyes. Where the two lines cross."], still: ["Drži pri miru.", "Hold it still."], fire: ["Zdaj pritisni!", "Press now!"], ok: ["Pujs je omamljen. Nič več ne čuti.", "The pig is unconscious. It feels nothing now."] },
  bleed: { ic: "🥣", n: ["SPUSTI KRI", "LET THE BLOOD OUT"], w: ["Zdaj je treba hitro spustiti kri v skledo.", "Now the blood must quickly be let out into the bowl."], t: ["Pelji nož po črti.", "Move the knife along the line."], ok: ["Kri teče v skledo.", "The blood runs into the bowl."] },
  stirb: { ic: "🥄", n: ["MEŠAJ KRI", "STIR THE BLOOD"], w: ["Kri mešamo, da se ne strdi. Iz nje bodo krvavice.", "We stir the blood so it does not clot. It will go into the blood sausages."], t: ["Vrti v krogu!", "Go round and round!"], ok: ["Hvala, pujs.", "Thank you, pig."] },
  lines: { ic: "🔪", n: ["ZAREŽI KOŽO", "CUT THE SKIN"], w: ["Kožo zarežemo samo po vrhu, na sredini in ob nogah.", "We cut just the surface of the skin, down the middle and along the legs."], t: ["Pelji nož po črti.", "Move the knife along the line."], ok: ["Lepe, ravne črte.", "Nice straight lines."] },
  peel: { ic: "🧥", n: ["ODERI KOŽO", "TAKE OFF THE SKIN"], w: ["Koža gre dol kot plašč. Spodaj je bela mast.", "The skin comes off like a coat. Underneath is white fat."], t: ["Vleci levo in desno!", "Pull left and right!"], ok: ["Koža je dol. Iz nje lahko naredijo usnje.", "The skin is off. It can be made into leather."] },
  pour: { ic: "🪣", n: ["VROČA VODA", "HOT WATER"], w: ["Vroča voda stopi smolo in zmehča ščetine.", "The hot water melts the resin and softens the bristles."], t: ["Polij ga povsod.", "Pour water all over it."], ok: ["Ščetine so mehke.", "The bristles are soft."] },
  resin: { ic: "🧂", n: ["POTRESI SMOLO", "SPRINKLE RESIN"], w: ["Pri tej hiši prašiča ne oderemo, ampak garamo. Zdrobljena smola se prime ščetin, da gredo lažje dol.", "At this house we do not skin the pig, we scald it. Crushed resin sticks to the bristles, so they come off more easily."], t: ["Stresaj sem in tja!", "Shake it back and forth!"], ok: ["Smola je potresena.", "The resin is on."] },
  scrape: { ic: "🔔", n: ["POSTRGAJ ŠČETINE", "SCRAPE THE BRISTLES"], w: ["Strgalo je videti kot zvonček.", "The scraper looks like a little bell."], t: ["Postrgaj vse pike.", "Scrape away all the spots."], ok: ["Koža je bela in gladka.", "The skin is white and smooth."] },
  hoist: { ic: "🪢", n: ["DVIGNI TRUP", "HOIST IT UP"], w: ["Trup obesimo, da je delo čisto.", "We hang the body up to keep the work clean."], t: ["Vrti ročico!", "Turn the crank!"], ok: ["Trup visi varno.", "It hangs safely."] },
  open: { ic: "🔪", n: ["ODPRI TREBUH", "OPEN THE BELLY"], w: ["Režemo počasi in plitko, od zgoraj navzdol.", "We cut slowly and not too deep, from top to bottom."], t: ["Pelji nož po črti.", "Move the knife along the line."], ok: ["Lepo odprto.", "Nicely opened."] },
  organs: { ic: "🥣", n: ["KAM GRE?", "WHERE DOES IT GO?"], w: ["Notranje organe damo v prave sklede.", "We put the organs into the right bowls."], t: ["Izberi skledo in pritisni gumb.", "Choose a bowl and press the button."], ok: ["Vse je na svojem mestu.", "Everything is in its place."] },
  rinse: { ic: "💦", n: ["SPERI Z VODO", "RINSE WITH WATER"], w: ["Trup speremo s čisto vodo.", "We rinse the body with clean water."], t: ["Speri vse pike.", "Rinse away all the spots."], ok: ["Čisto kot sneg.", "Clean as snow."] },
  vet: { ic: "🩺", n: ["VZOREC", "THE SAMPLE"], w: ["Veterinar vzame majhen košček mesa. Pogleda, ali je zdravo.", "The vet takes a small piece of meat to check that it is healthy."], t: ["Daj vzorec veterinarju. Pritisni gumb!", "Give the sample to the vet. Press the button!"], ok: ["Meso je zdravo!", "The meat is healthy!"] },
  head: { ic: "🔪", n: ["ODREŽI GLAVO", "TAKE OFF THE HEAD"], w: ["Tudi glava gre v lonec. Nič se ne zavrže.", "The head goes into the pot too. Nothing is wasted."], t: ["Pelji nož po črti.", "Move the knife along the line."], ok: ["Glava je na mizi.", "The head is on the table."] },
  saw: { ic: "🪚", n: ["PREŽAGAJ NA POL", "SAW IT IN HALF"], w: ["Trup prežagamo po hrbtenici na dve polovici.", "We saw down the spine to make two halves."], t: ["Žagaj gor in dol!", "Saw up and down!"], ok: ["Dve polovici. Zdaj se meso ohladi.", "Two halves. Now the meat cools down."] },
  cuts: { ic: "🥩", n: ["REŽI PO ČRTAH", "CUT ALONG THE LINES"], w: ["Zdaj polovico razrežemo na kose.", "Now we cut the half into pieces."], t: ["Pelji nož po črti.", "Move the knife along the line."], ok: ["Vsi kosi so narezani.", "All the pieces are cut."] },
  sort: { ic: "📦", n: ["KAM GRE?", "WHERE DOES IT GO?"], w: ["Šunko in slanino solimo. Drugo gre na hladno ali v lonec.", "We salt the ham and bacon. The rest goes in the cold or into the pot."], t: ["Izberi pravo mesto in pritisni gumb.", "Choose the right place and press the button."], ok: ["Vse je pospravljeno.", "Everything is put away."] },
  grind: { ic: "⚙️", n: ["ZMELJI MESO", "GRIND THE MEAT"], w: ["Koščke mesa zmeljemo za klobase.", "We grind the meat scraps for sausages."], t: ["Vrti ročico!", "Turn the crank!"], ok: ["Meso je zmleto.", "The meat is ground."] },
  mix: { ic: "🥄", n: ["ZMEŠAJ NADEV", "MIX THE FILLING"], w: ["V krvavice gredo kri, kaša in dišeč majaron.", "Blood, buckwheat and fragrant marjoram go into blood sausages."], t: ["Vrti v krogu!", "Go round and round!"], ok: ["Lepo diši!", "It smells good!"] },
  krv: { ic: "🌭", n: ["KRVAVICE", "BLOOD SAUSAGES"], w: ["Črevo nataknemo na cev in ga napolnimo.", "We slip the casing onto the tube and fill it."], t: ["Vrti enakomerno!", "Turn it steadily!"], ok: ["Krvavice so narejene.", "The blood sausages are done."] },
  pec: { ic: "🌭", n: ["PEČENICE", "FRESH SAUSAGES"], w: ["V pečenice gredo meso, sol, poper in česen.", "Meat, salt, pepper and garlic go into fresh sausages."], t: ["Vrti enakomerno!", "Turn it steadily!"], ok: ["Pečenice visijo na palici.", "The sausages hang on the pole."] },
  ocv: { ic: "🍳", n: ["OCVIRKI", "CRACKLINGS"], w: ["Mast v kotlu cvremo, da nastanejo hrustljavi ocvirki.", "We melt the fat in the cauldron to make crispy cracklings."], t: ["Mešaj, da se ne prismodi!", "Stir so it does not burn!"], ok: ["Ocvirki so zlato rumeni.", "The cracklings are golden."] },
  clean: { ic: "🧹", n: ["POČISTI DVORIŠČE", "CLEAN THE YARD"], w: ["Na koncu vedno pospravimo in umijemo orodje.", "At the end we always tidy up and wash the tools."], t: ["Pometaj levo in desno!", "Sweep left and right!"], ok: ["Dvorišče je čisto.", "The yard is clean."] },
  lunch: { ic: "🍲", n: ["SKUPNO KOSILO", "THE FAMILY MEAL"], w: ["Zdaj jemo vsi skupaj: krvavice, zelje in kruh.", "Now we all eat together: blood sausages, sauerkraut and bread."], t: ["Dober tek! Pritiskaj gumb.", "Enjoy your meal! Press the button."], ok: ["Mmm, dobro je!", "Mmm, that is good!"] },
  pay: { ic: "💶", n: ["PLAČILO", "YOUR PAY"], t: ["Bravo, mesar!", "Well done, butcher!"] },
};
/* kam gredo organi: k = klobase, j = kuhinja, p = pes in mačka (drobno) */
export const ORG = {
  srce: { to: "j", t: ["Srce poganja kri po telesu.", "The heart pumps blood around the body."] },
  jetra: { to: "j", t: ["Jetra čistijo kri. Iz njih naredimo pašteto.", "The liver cleans the blood. We make pâté from it."] },
  pljuca: { to: "j", t: ["S pljuči prašič diha, tako kot ti.", "A pig breathes with its lungs, just like you."] },
  ledvice: { to: "j", t: ["Ledvici sta dve. Delata urin.", "There are two kidneys. They make urine."] },
  zelodec: { to: "k", t: ["V želodcu se začne prebava. Napolnimo ga z nadevom.", "Digestion begins in the stomach. We fill it with stuffing."] },
  creva: { to: "k", t: ["Čreva dobro operemo. V njih bodo klobase.", "We wash the intestines well. They will hold the sausages."] },
};
export const BOWLS = [{ id: "j", ic: "🍲", n: ["KUHINJA", "KITCHEN"] }, { id: "k", ic: "🌭", n: ["KLOBASE", "SAUSAGES"] }];
export const CUT = {
  glava: ["Glava. Skuhamo jo v velikem loncu.", "The head. We boil it in a big pot."], vrat: ["Vrat. Meso je mehko in sočno.", "The neck. The meat is tender and juicy."], plecka: ["Plečka. To je sprednja noga pri rami.", "The shoulder. It is the top of the front leg."], kare: ["Kare. To je meso ob hrbtu.", "The loin. This is the meat along the back."], rebra: ["Rebra. Varujejo srce in pljuča.", "The ribs. They protect the heart and lungs."],
  slanina: ["Slanina. Solimo jo in dimimo.", "The bacon. We salt it and smoke it."], stegno: ["Stegno. Iz njega je šunka ali pršut.", "The leg. It becomes ham or prosciutto."], kraca: ["Krača. Dobra je z zeljem.", "The hock. It is good with sauerkraut."], noga: ["Noga. Iz nje je žolca.", "The foot. We make aspic from it."], file: ["File. To je najmehkejše meso.", "The tenderloin. This is the softest meat."],
};
export const PLACES = [{ id: "kad", ic: "🧂", n: ["SOL", "SALT"] }, { id: "hlad", ic: "❄️", n: ["HLADNO", "COLD"] }, { id: "lonec", ic: "🍲", n: ["LONEC", "POT"] }];

/* trgovina (s: t trgovina, k kovač) */
export const SHOP = [
  { id: "noz", s: "k", ic: "🔪", c: 30, n: ["OSTER NOŽ", "SHARP KNIFE"], t: ["Oster nož: rezanje gre hitreje in lepše.", "Sharp knife: cutting is quicker and neater."] },
  { id: "brus", s: "k", ic: "🪨", c: 20, n: ["DOBRO BRUSILO", "GOOD STEEL"], t: ["Dobro brusilo: nož nabrusiš s pol manj potegi.", "Good steel: sharpen the knife in half the strokes."] },
  { id: "zaga", s: "k", ic: "🪚", c: 40, n: ["NOVA ŽAGA", "NEW SAW"], t: ["Nova žaga: žagaš dvakrat hitreje.", "New saw: saw twice as fast."] },
  { id: "vitel", s: "k", ic: "⚙️", c: 50, n: ["LAHEK VITEL", "EASY WINCH"], t: ["Lahek vitel: trup dvigneš z manj vrtenja.", "Easy winch: hoist with less turning."] },
  { id: "rok", s: "t", ic: "🧤", c: 15, n: ["RDEČE ROKAVICE", "RED GLOVES"], t: ["Rdeče rokavice: tople in lepe.", "Red gloves: warm and pretty."] },
  { id: "poln", s: "t", ic: "🌭", c: 45, n: ["HITRA POLNILKA", "FAST STUFFER"], t: ["Hitra polnilka: klobase narediš hitreje.", "Fast stuffer: make sausages more quickly."] },
  { id: "kolo", s: "t", ic: "🚲", c: 60, n: ["KOLO", "BICYCLE"], t: ["Kolo: po cesti se pelješ, namesto da hodiš.", "Bicycle: ride along the road instead of walking."] },
  { id: "kombi", s: "t", ic: "🚐", c: 120, n: ["STAR KOMBI", "OLD VAN"], t: ["Star kombi: najhitreje prideš do vsake hiše.", "Old van: the quickest way to every house."] },
  { id: "mesnica", s: "t", ic: "🏪", c: 500, n: ["MOJA MESNICA", "MY BUTCHER'S SHOP"], t: ["Moja mesnica: to je tvoj veliki cilj!", "My butcher's shop: this is your big goal!"] },
];
export const LOOKN = [["Andrej", "Andrej"], ["Simon", "Simon"], ["Jakob", "Jakob"], ["Ana", "Ana"]];

/* VELIKE ČRKE -> navadno besedilo za govor */
export const say = (t) => t.replace(/[A-ZČŠŽ]{2,}/g, (w) => w.toLowerCase());
export const spoken = (t) => { t = say(t.trim()).replace(/^\S/, (c) => c.toLowerCase()); t = t[0].toUpperCase() + t.slice(1); return /[.!?]$/.test(t) ? t : t + "."; };
export const pair = (p) => [spoken(p[0]), spoken(p[1])];
export function allSpeech() {
  const out = [], seen = new Set(), add = (p) => { if (!p) return; ["sl", "en"].forEach((l, i) => { const k = l + "|" + p[i]; if (!seen.has(k)) { seen.add(k); out.push({ l, t: p[i] }); } }); };
  for (const k in BTN) add(pair(BTN[k])); for (const k in LINES) add(LINES[k]);
  for (const f of FARMS) { add(pair(f.n)); add(f.hi); add(f.talk); add(f.bye); } for (const k in PAY) add(PAY[k]); TIP.forEach(add); PHASES.forEach((p) => add(pair(p[2])));
  for (const k in STEP) { const s = STEP[k]; add(pair(s.n)); for (const q of ["w", "t", "still", "fire", "ok"]) add(s[q]); }
  for (const k in ORG) add(ORG[k].t); for (const k in CUT) add(CUT[k]); for (const l of [BOWLS, PLACES, SHOP]) for (const x of l) { add(pair(x.n)); add(x.t); } LOOKN.forEach((p) => add(pair(p))); return out;
}
