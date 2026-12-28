/* ===========================================================
   ZMAJEVA JAJCA — besedila: knjiga pošasti, predmeti, uganke,
   pogovori, prvi koraki, uvod in konec
   =========================================================== */
import { tr } from "../sokol/core.js";

/* ---------- knjiga pošasti ---------- */
export const BOOK = {
  zombie: { ic: "🧟", n: tr("Zombi", "Zombie"), k: tr("počasen, a dobro sliši", "slow, but hears well"), r: [tr("Slabo vidi. Hodi počasi ali se plazi, pa te ne sliši.", "It sees badly. Walk or sneak and it will not hear you."), tr("Vrzi kamen stran: šel bo gledat, kaj je počilo.", "Throw a stone away from you: it goes to look at the noise."), tr("Boji se svetlobe. Prižgi baklo!", "It is afraid of light. Light your torch!")] },
  skeleton: { ic: "💀", n: tr("Okostnjak", "Skeleton"), k: tr("krhek, a se sestavi nazaj", "brittle, but puts itself back together"), r: [tr("Zadeni ga s kamnom in razpadel bo na kup kosti.", "Hit it with a stone and it falls into a pile of bones."), tr("Čez 6 sekund se spet sestavi. Takrat bodi že daleč.", "It puts itself back together after 6 seconds. Be far away by then."), tr("Dvignjen ščit ustavi njegov meč.", "A raised shield stops its sword.")] },
  werewolf: { ic: "🐺", n: tr("Volkodlak", "Werewolf"), k: tr("podnevi drvar, ponoči volk", "a woodcutter by day, a wolf by night"), r: [tr("Podnevi je godrnjav drvar in ti nič noče.", "By day he is a grumpy woodcutter and leaves you alone."), tr("Ponoči te voha. Stopi v vodo in izgubil bo sled.", "At night he smells you. Step into water and he loses your trail."), tr("Srebrni zvonček ga prestraši.", "The silver bell scares him.")] },
  giant: { ic: "🗿", n: tr("Velikan", "Giant"), k: tr("ogromen, počasen in radoveden", "huge, slow and curious"), r: [tr("Vidi daleč, a ne pod drevesa, skale in mostove.", "He sees far, but not under trees, rocks and bridges."), tr("Ko se tla tresejo, je blizu. Skrij se in počakaj.", "When the ground shakes, he is near. Hide and wait."), tr("Mimo spečega velikana se plazi.", "Sneak past a sleeping giant.")] },
  centaur: { ic: "🏇", n: tr("Kentaver", "Centaur"), k: tr("stražar z mečem", "a guard with a sword"), r: [tr("Na odprtem je hitrejši od tebe. Ne beži čez ravnino!", "In the open he is faster than you. Do not run across the plain!"), tr("Med gosta drevesa in na visoke skale ne more.", "He cannot go between dense trees or up on high rocks."), tr("Dvigni ščit, ko zamahne. Oba bosta odskočila.", "Raise your shield when he swings. You will both bounce back.")] },
  troll: { ic: "🧌", n: tr("Trol", "Troll"), k: tr("živi pod mostom in obožuje uganke", "lives under the bridge and loves riddles"), r: [tr("Če uganeš uganko, te spusti mimo.", "Guess his riddle and he lets you pass."), tr("Na soncu okamni. Zbeži izpod mosta!", "Sunlight turns him to stone. Run out from under the bridge!"), tr("Lahko se tudi čisto potiho splaziš mimo.", "You can also sneak past very quietly.")] },
  spider: { ic: "🕷️", n: tr("Velikanski pajek", "Giant spider"), k: tr("visi nad tabo", "hangs above you"), r: [tr("Senca na tleh pomeni, da bo skočil. Umakni se!", "A shadow on the ground means it will drop. Move away!"), tr("Mreže te upočasnijo. Zažgi jih z baklo.", "Webs slow you down. Burn them with your torch."), tr("Od ognja in kamnov zbeži nazaj na nit.", "Fire and stones send it back up its thread.")] },
  dragon: { ic: "🐉", n: tr("Zmajeva mama", "Mother dragon"), k: tr("išče svoja jajca", "is looking for her eggs"), r: [tr("Misli, da si tat. Žareč krog na tleh pove, kam bo bruhnila ogenj.", "She thinks you are a thief. A glowing ring on the ground shows where her fire will land."), tr("Kdor nosi jajce, je njen prijatelj in ga ne napade.", "Whoever carries an egg is her friend and is not attacked."), tr("Ko vrneš šest jajc, ti začne zaupati.", "After you return six eggs, she begins to trust you.")] },
};
export const BOOKS = Object.keys(BOOK);

/* ---------- predmeti iz skrinj ---------- */
export const ITEMS = {
  bell: { ic: "🔔", n: tr("Srebrni zvonček", "Silver bell"), d: tr("Pozvoni in volkodlaki se prestrašijo.", "Ring it and werewolves get scared.") },
  shield: { ic: "🛡️", n: tr("Jekleni ščit", "Steel shield"), d: tr("Ustavi več udarcev in te manj utrudi.", "Stops more blows and tires you less.") },
  boots: { ic: "👢", n: tr("Hitri škornji", "Swift boots"), d: tr("Tečeš hitreje, tudi z jajcem.", "You run faster, even with an egg.") },
  cloak: { ic: "🧥", n: tr("Tihi plašč", "Quiet cloak"), d: tr("Pošasti te težje slišijo in opazijo.", "Monsters find it harder to hear and see you.") },
  feather: { ic: "🪶", n: tr("Zmajevo pero", "Dragon feather"), d: tr("V zraku lahko skočiš še enkrat.", "You can jump once more in mid-air.") },
  map1: { ic: "🗺️", n: tr("Prvi del zemljevida", "First map piece"), d: tr("Pokaže jajca pri vasi in na ravnini.", "Shows the eggs near the village and on the plains."), eggs: [0, 1, 2, 3] },
  map2: { ic: "🗺️", n: tr("Drugi del zemljevida", "Second map piece"), d: tr("Pokaže jajca v hribih, soteski in na gori.", "Shows the eggs in the hills, the gorge and on the mountain."), eggs: [4, 5, 6, 7] },
  map3: { ic: "🗺️", n: tr("Tretji del zemljevida", "Third map piece"), d: tr("Pokaže jajca na barju in v gozdu.", "Shows the eggs in the marsh and the forest."), eggs: [8, 9, 10, 11] },
};
export const PERK = [tr("Eno srce več", "One extra heart"), tr("Več kamnov, meče dlje", "More stones, throws farther"), tr("Močnejša bakla", "Brighter torch"), tr("Skoči višje in pada počasi", "Jumps higher and falls slowly")];

/* ---------- ognji ---------- */
export const FIRES = { vas: tr("Vaški ogenj", "Village fire"), ravnina: tr("Ob robu ravnine", "Edge of the plains"), krog: tr("Severna ravnina", "Northern plains"), velikani: tr("Pod hribi velikanov", "Below the Giants' Hills"), soteska: tr("Pred sotesko", "By the gorge"), gora: tr("Pod Zmajevo goro", "Foot of Dragon Mountain"), vrh: tr("Vrh Zmajeve gore", "Top of Dragon Mountain"), vrata: tr("Pred pokopališčem", "Graveyard gate"), gozd: tr("Rob gozda", "Edge of the forest"), koca: tr("Drvarjeva koča", "Woodcutter's hut"), brod: tr("Ob reki", "By the river") };

/* ---------- trolove uganke: prvi odgovor je pravilen, ob prikazu se premešajo ---------- */
export const RIDDLES = [
  [tr("Ima zobe, a ne grize. Kaj je to?", "It has teeth but never bites. What is it?"), [tr("Glavnik", "A comb"), tr("Krokodil", "A crocodile"), tr("Jabolko", "An apple")]],
  [tr("Čim več vzameš, tem večja je. Kaj je to?", "The more you take away, the bigger it gets. What is it?"), [tr("Luknja", "A hole"), tr("Torta", "A cake"), tr("Gora", "A mountain")]],
  [tr("Teče, a nima nog. Kaj je to?", "It runs but has no legs. What is it?"), [tr("Reka", "A river"), tr("Zajec", "A rabbit"), tr("Kamen", "A stone")]],
  [tr("Podnevi spi, ponoči gleda in huka. Kdo je to?", "It sleeps by day, and at night it watches and hoots. Who is it?"), [tr("Sova", "An owl"), tr("Petelin", "A rooster"), tr("Čebela", "A bee")]],
  [tr("Hodi za tabo ves sončen dan, a je ne slišiš. Kaj je to?", "It follows you all day in the sun, but you never hear it. What is it?"), [tr("Senca", "Your shadow"), tr("Krava", "A cow"), tr("Veter", "The wind")]],
  [tr("Ima streho, a ni hiša. Raste v gozdu. Kaj je to?", "It has a roof but is not a house. It grows in the forest. What is it?"), [tr("Goba", "A mushroom"), tr("Medved", "A bear"), tr("Potok", "A stream")]],
  [tr("Lahek je kot pero, a ga še velikan ne zadrži dolgo. Kaj je to?", "It is light as a feather, but even a giant cannot hold it for long. What is it?"), [tr("Dih", "Breath"), tr("Skala", "A rock"), tr("Ščit", "A shield")]],
  [tr("Koliko nog imata skupaj pajek in kokoš?", "How many legs do a spider and a hen have together?"), ["10", "6", "12"]],
  [tr("Kaj je mokro, čeprav suši?", "What gets wetter the more it dries?"), [tr("Brisača", "A towel"), tr("Sonce", "The sun"), tr("Ogenj", "Fire")]],
  [tr("Zlomiti ga moraš, preden ga ješ. Kaj je to?", "You must break it before you eat it. What is it?"), [tr("Jajce", "An egg"), tr("Juha", "Soup"), tr("Med", "Honey")]],
];

/* ---------- pogovori: v = videz vaščana ---------- */
export const NAMES = [tr("Mlinar Matija", "Matthew the miller"), tr("Babica Zora", "Grandma Dawn"), tr("Kovačica Iskra", "Ember the smith"), tr("Pastirček Jan", "Jan the shepherd boy")];
export const ELDER = [
  tr("Dobro, da si tu! Nevihta je razmetala dvanajst zmajevih jajc po vsej deželi.", "I am so glad you are here! A storm has scattered twelve dragon eggs all over the land."),
  tr("Poišči jih in vsakega odnesi k najbližjemu ognju z runami. Od tam se samo vrne v gnezdo.", "Find them and carry each one to the nearest rune fire. From there it returns to the nest by itself."),
  tr("Pošastim se raje izogni, kot da se z njimi tepeš. Če te ujamejo, se zbudiš pri ognju.", "It is better to avoid the monsters than to fight them. If they catch you, you wake up by a fire."),
  tr("Prvo jajce je blizu, pri mlinu na hribu. Srečno!", "The first egg is close, by the windmill on the hill. Good luck!"),
];
export const TIPS = [
  [tr("Na mlin prideš po balah sena. Skači z ene na drugo!", "You can climb the windmill on the hay bales. Jump from one to the next!"), tr("Ponoči jajca svetijo v nebo. Poglej naokoli s hriba.", "At night the eggs shine into the sky. Look around from a hill."), tr("V skrinjah so čudežne stvari. Odpri vsako, ki jo najdeš.", "There are magical things in the chests. Open every one you find.")],
  [tr("Zombi slabo vidi, a dobro sliši. Po pokopališču se plazi.", "A zombie sees badly but hears well. Sneak through the graveyard."), tr("Na otoku sredi jezera se nekaj sveti. Plavati znaš, kajne?", "Something is glowing on the island in the lake. You can swim, can't you?"), tr("Pri ognju z runami te nobena pošast ne upa napasti.", "No monster dares to attack you by a rune fire.")],
  [tr("Lesen ščit ustavi meč, a te utrudi. Moj jekleni ščit so okostnjaki odnesli h kripti.", "A wooden shield stops a sword, but it tires you. The skeletons took my steel shield to the crypt."), tr("Pajkove mreže gorijo kot papir. Imej baklo pri roki.", "Spider webs burn like paper. Keep your torch ready."), tr("Kentavri so hitri, a med drevesa ne morejo.", "Centaurs are fast, but they cannot get between the trees.")],
  [tr("Drvar v gozdu je podnevi godrnjav, ponoči pa … auuu!", "The woodcutter in the forest is grumpy by day, and at night … awooo!"), tr("Velikana sem slišal smrčati! Mimo sem se splazil po prstih.", "I heard a giant snoring! I tiptoed right past him."), tr("Trol pod mostom sprašuje uganke. Jaz sem uganil dve!", "The troll under the bridge asks riddles. I guessed two!")],
];
export const WOOD = [tr("Hmf. Pusti me delati. In ponoči ne hodi v gozd!", "Hmph. Let me work. And stay out of the forest at night!"), tr("Kdo mi je spet pojedel klobase? Ne spomnim se ničesar …", "Who ate my sausages again? I cannot remember a thing …"), tr("Ob polni luni me vedno srbijo ušesa. Pojdi domov, preden pade noč.", "My ears always itch at full moon. Go home before nightfall.")];
export const HAPPY = tr("Vsa jajca so doma! O tebi bomo peli pesmi.", "All the eggs are home! We will sing songs about you.");
export const OWLN = tr("Sova Uharica", "Olive the owl");

/* ---------- prvi koraki in cilji ---------- */
export const TUT = {
  fire: tr("Pojdi k ognju sredi vasi.", "Go to the fire in the middle of the village."),
  talk: tr("Pogovori se z babico Zoro.", "Talk to Grandma Dawn."),
  mill: tr("Poišči prvo jajce pri mlinu na hribu.", "Find the first egg by the windmill on the hill."),
  carry: tr("Odnesi jajce k ognju z runami in ga položi na oltar.", "Carry the egg to a rune fire and place it on the altar."),
};
/* kratki nasveti ob prvem srečanju z gumbom: [id, besedilo z {gumb}] */
export const LEARN = {
  move: [tr("Hodi z {move}, glej z {look}.", "Move with {move}, look with {look}.")], sprint: [tr("{sprint} = tek. Obroč ob junaku kaže, koliko moči še imaš.", "{sprint} = run. The ring around your hero shows how much energy you have left.")], jump: [tr("{jump} = skok. Na nizke robove splezaš sam.", "{jump} = jump. You climb low ledges by yourself.")],
  sneak: [tr("{sneak} = plazi se. Tako te težje slišijo in vidijo.", "{sneak} = sneak. It makes you harder to hear and see.")], throw: [tr("{throw} = vrzi kamen, {shield} = dvigni ščit.", "{throw} = throw a stone, {shield} = raise your shield.")], roll: [tr("{roll} = preval. Med prevalom te ne zadenejo.", "{roll} = dodge roll. Nothing can hit you while you roll.")],
  torch: [tr("Pada noč. {torch} = bakla. Zombiji in pajki se je bojijo, drugi pa te z njo prej opazijo.", "Night is falling. {torch} = torch. Zombies and spiders fear it, but others notice you sooner.")], map: [tr("{map} = zemljevid. Na njem izbereš, katero jajce iščeš.", "{map} = map. Use it to choose which egg to look for.")], bell: [tr("{bell} = pozvoni.", "{bell} = ring the bell.")],
};
export const WARM = [tr("Hladno", "Cold"), tr("Mlačno", "Lukewarm"), tr("Toplo", "Warm"), tr("Vroče!", "Hot!")];

/* ---------- filmski prizori ---------- */
export const INTRO = [
  tr("Na vrhu Zmajeve gore je bilo gnezdo z dvanajstimi jajci.", "On top of Dragon Mountain there was a nest with twelve eggs."),
  tr("Neke noči je strašna nevihta jajca raznesla po vsej deželi.", "One night a terrible storm scattered the eggs all over the land."),
  tr("Zdaj jih zmajeva mama povsod išče, okoli njih pa se potikajo pošasti.", "Now the mother dragon looks for them everywhere, and monsters prowl around them."),
  tr("V vasi Lipnica živi nekdo, ki si upa pomagati. To si ti!", "In the village of Linden lives someone brave enough to help. That is you!"),
];
export const FINALE = [
  tr("Vseh dvanajst jajc je spet v gnezdu.", "All twelve eggs are back in the nest."),
  tr("Tiho! Nekaj trka od znotraj …", "Hush! Something is tapping from the inside …"),
  tr("Mladički so tu!", "The babies are here!"),
  tr("»Hvala ti, pogumni prijatelj. Splezaj mi na hrbet. Danes je nebo tvoje.«", "“Thank you, brave friend. Climb on my back. Today the sky is yours.”"),
];
export const MOM = { n: tr("Zmajeva mama", "Mother dragon"), six: tr("Šest mojih jajc je doma! Torej nisi tat, ampak prijatelj. Bi rad malo poletel z mano?", "Six of my eggs are home! So you are not a thief but a friend. Would you like to fly with me for a while?") };
