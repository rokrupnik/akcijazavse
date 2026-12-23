/* ===========================================================
   LAČNI LEVČEK — zgodba: šest poglavij in neskončni Veliki lov
   Korak: { t: besedilo naloge, init(G), done(p) (dovolj je, da velja za enega igralca), marks(G) }
   =========================================================== */
import { tr, V, clamp } from "../sokol/core.js";
import { key } from "./ui.js";

const at = (G, q, dy = 1.4) => V(q.x, G.W.H(q.x, q.z) + dy, q.z), den = (G) => [{ p: at(G, G.map.den, 2.6), i: "🏠" }], dist = (p, q) => Math.hypot(p.pos.x - q.x, p.pos.z - q.z);
const prey = (G) => G.nearPrey(2), food = (G) => (G.items.some((m) => !m.by && !m.pile) ? G.items.filter((m) => !m.by && !m.pile).slice(0, 3).map((m) => ({ p: V(m.pos.x, m.pos.y + 0.8, m.pos.z), i: "🍖" })) : prey(G));
const haul = (G) => (G.anyCarry() ? den(G) : food(G)), foes = (G) => G.ents.filter((e) => e.alive && e.kind === "hyena").map((e) => ({ p: V(e.pos.x, e.pos.y + 1.5, e.pos.z), i: "▼", c: "t" }));
const mama = tr("Mama", "Mum"), raja = tr("Raja", "Raja");

export const CHAPTERS = [
  { id: "lakota", ic: "🌅", map: "zora", n: tr("Pet dni brez kosila", "Five Days Without Lunch"), d: tr("Levček že pet dni ni jedel. Nauči se loviti!", "The cub has not eaten for five days. Learn to hunt!"),
    brief: tr("Dežja ni bilo dolgo in črede so odšle daleč. {ime} že pet dni nima kaj jesti. V trebuhu kruli tako glasno, da se budijo ptice. Danes je dan za prvi pravi lov!", "It has not rained for a long time and the herds went far away. The {ime} has not eaten for five days. That tummy rumbles so loudly it wakes the birds. Today is the day of the first real hunt!"),
    food: 12, floor: 6, drain: 0.12, pop: 9, day: 1,
    start(G) { G.family(0); G.say(mama, tr("Tako si lačen, da te slišim do sem. Za hribom se pasejo gazele. Zmoreš!", "You are so hungry I can hear you from here. Gazelles are grazing over there. You can do it!")); G.sfx("tummy"); },
    steps: [
      { t: tr("Pojdi v visoko travo blizu gazel", "Go to the tall grass near the gazelles"), init: (G) => { G.spot = G.coverSpot(G.map.herds[0]); }, done: (p, G) => G.W.cover(p.pos.x, p.pos.z) > 0.5 && dist(p, G.map.herds[0]) < 38, marks: (G) => [{ p: at(G, G.spot), i: "🌾" }] },
      { t: (G, I) => tr(`Počepni ${key("sneak", I)} in se priplazi. Ko si blizu, skoči ${key("pounce", I)}!`, `Crouch ${key("sneak", I)} and sneak up. When you are close, pounce ${key("pounce", I)}!`), init: (G) => { G.n0 = G.caught; G.say(mama, tr("V travi te gazele ne vidijo. Plazi se počasi. Če stečeš, te slišijo!", "Gazelles cannot see you in the grass. Creep slowly. If you run, they hear you!")); }, done: (p, G) => G.caught > G.n0, marks: prey },
      { t: (G, I) => tr(`Poberi meso ${key("use", I)}, nato drži ${key("use", I)} in jej`, `Pick up the meat ${key("use", I)}, then hold ${key("use", I)} to eat`), init: (G) => { G.n0 = G.eaten; G.say(mama, tr("Prvi ulov! Bravo! Zdaj pa se najej.", "Your first catch! Well done! Now eat.")); }, done: (p, G) => G.eaten > G.n0, marks: food },
      { t: (G, I) => tr(`Žejen si. Pojdi k vodi in pij ${key("use", I)}`, `You are thirsty. Go to the water and drink ${key("use", I)}`), init: (G) => { G.n0 = G.drunk; }, done: (p, G) => G.drunk > G.n0, marks: (G) => G.map.water.slice(0, 1).map((q) => ({ p: at(G, q), i: "💧" })) },
      { t: (G) => tr(`Napolni trebuh: pojej še ${Math.max(0, G.n0 + 3 - G.eaten)} × 🍖`, `Fill your tummy: eat ${Math.max(0, G.n0 + 3 - G.eaten)} more 🍖`), init: (G) => { G.n0 = G.eaten; G.say(mama, tr("Pet dni je dolgo. Še malo, pa boš sit!", "Five days is a long time. A bit more and you will be full!")); }, done: (p, G) => G.eaten >= G.n0 + 3, marks: food },
    ], outro: tr("Trebuh ne kruli več. Toda doma sta še dva lačna mladička …", "No more rumbling. But two more hungry cubs are waiting at home …") },

  { id: "druzina", ic: "🏠", map: "dan", n: tr("Kosilo za družino", "Lunch for the Family"), d: tr("Prinesi meso mami in mladičkoma. Pazi na hijene!", "Bring meat to Mum and the cubs. Watch out for hyenas!"),
    brief: tr("Mama je preslaba za lov, mladička pa cvilita od lakote. Ulovi gazele in nesi meso domov v brlog. A meso diši daleč naokoli in hijene imajo dober nos …", "Mum is too weak to hunt and the cubs are whimpering with hunger. Catch gazelles and carry the meat home to the den. But meat smells from far away and hyenas have good noses …"),
    food: 60, floor: 0, drain: 0.3, pop: 11, deliver: 1,
    start(G) { G.family(2); G.say(mama, tr("Meso prinesi sem, k skali. Razdelila ga bom.", "Bring the meat here, to the rock. I will share it out.")); },
    steps: [
      { t: (G) => tr(`Prinesi meso v brlog (${G.stock}/2)`, `Bring meat to the den (${G.stock}/2)`), done: (p, G) => G.stock >= 2, marks: haul },
      { t: (G, I) => tr(`Hijene! Preženi jih s šapo ${key("swipe", I)}, skokom ali rjovenjem ${key("roar", I)}`, `Hyenas! Chase them off with your paw ${key("swipe", I)}, a pounce or a roar ${key("roar", I)}`), init: (G) => { G.wave(3); G.say(mama, tr("Hijene! Hočejo nam ukrasti meso. Zarjovi nanje!", "Hyenas! They want to steal our meat. Roar at them!")); }, done: (p, G) => !G.foes(), marks: foes },
      { t: (G) => tr(`Nahrani vso družino (${G.stock}/6)`, `Feed the whole family (${G.stock}/6)`), init: (G) => { G.auto = { every: 60, n: 1 }; }, done: (p, G) => G.stock >= 6, marks: haul },
    ], outro: tr("Mladička spita s polnima trebuščkoma. Mama je ponosna.", "The cubs are asleep with full tummies. Mum is proud.") },

  { id: "noc", ic: "🌙", map: "noc", n: tr("Nočni lov", "Night Hunt"), d: tr("V temi lovijo mačke najbolje. Uporabi mačje oči!", "Cats hunt best in the dark. Use your cat eyes!"),
    brief: tr("Podnevi je prevroče. Prave mačke lovijo ponoči, ko sveti luna. {ime} ima mačje oči: vidi, česar drugi ne vidijo. A gazele imajo ponoči še boljša ušesa.", "The day is too hot. Real cats hunt at night, by moonlight. The {ime} has cat eyes and sees what others cannot. But at night gazelles have even better ears."),
    food: 45, floor: 0, drain: 0.28, pop: 12, night: 1, ears: 1.25,
    start(G) { G.family(1); },
    steps: [
      { t: (G, I) => tr(`Vklopi mačje oči ${key("eyes", I)}`, `Turn on your cat eyes ${key("eyes", I)}`), done: (p) => p.eyes, marks: () => [] },
      { t: (G) => tr(`Potiho ulovi 3 gazele (${clamp(G.caught - G.n0, 0, 3)}/3)`, `Quietly catch 3 gazelles (${clamp(G.caught - G.n0, 0, 3)}/3)`), init: (G) => { G.n0 = G.caught; G.say(mama, tr("Ponoči te izda vsak hiter korak. Bodi kot senca.", "At night every quick step gives you away. Be like a shadow.")); }, done: (p, G) => G.caught >= G.n0 + 3, marks: prey },
      { t: (G) => tr(`Nesi meso domov (${G.stock}/2)`, `Carry meat home (${G.stock}/2)`), init: (G) => { G.say(mama, tr("Slišim smeh v temi. To niso dobre novice …", "I hear laughter in the dark. That is not good news …")); G.later(6, () => G.wave(2)); }, done: (p, G) => G.stock >= 2, marks: haul },
      { t: tr("Preženi nočne hijene", "Chase away the night hyenas"), init: (G) => G.wave(3), done: (p, G) => !G.foes(), marks: foes },
    ], deliver: 1, outro: tr("Luna sveti, trebuh je poln. Toda v travi so čudne, velike stopinje … s progami?", "The moon is bright, the tummy is full. But there are strange big paw prints in the grass … with stripes?") },

  { id: "tiger", ic: "🐯", map: "vecer", n: tr("Tigrov izziv", "The Tiger's Challenge"), d: tr("Tiger Raja lovi v tvoji savani. Kdo je boljši lovec?", "Raja the tiger hunts in your savanna. Who is the better hunter?"),
    brief: tr("Od daleč je prišel tiger Raja, najhitrejši lovec vzhoda. »Ta čreda je moja!« pravi. {ime} ga pogleda in reče: »Tekmujva. Kdor prvi prinese pet kosov mesa, lovi tukaj.«", "Raja the tiger has come from far away, the fastest hunter of the East. “This herd is mine!” he says. The {ime} looks at him and answers: “Let us race. Whoever brings home five pieces of meat first, hunts here.”"),
    food: 70, floor: 0, drain: 0.25, pop: 14, deliver: 1,
    start(G) { G.family(1); G.addRaja(); },
    steps: [
      { t: tr("Poišči tigra Raja na skali", "Find Raja the tiger on the rock"), done: (p, G) => dist(p, G.raja.pos) < 17, marks: (G) => [{ p: V(G.raja.pos.x, G.raja.pos.y + 2.1, G.raja.pos.z), i: "🐯" }] },
      { t: (G) => tr(`Prinesi 5 kosov mesa pred Rajo!  Ti ${G.stock} : ${G.rajaN} Raja`, `Bring home 5 pieces of meat before Raja!  You ${G.stock} : ${G.rajaN} Raja`), init: (G) => { G.stock0(); G.raja.state = "hunt"; G.race = 5; G.say(raja, tr("Ha, mucek! Preden boš rekel mijav, bom sit.", "Ha, kitty! I will be full before you can say meow.")); G.say(mama, tr("Tiger je hiter, a kmalu se utrudi. Če ga udariš s šapo, izpusti meso!", "The tiger is fast but tires quickly. Swat him with your paw and he drops his meat!")); }, done: (p, G) => G.stock >= 5, marks: haul },
      { t: tr("Raja je lačen. Odnesi mu kos mesa", "Raja is hungry. Bring him a piece of meat"), init: (G) => { G.race = 0; G.raja.state = "sad"; G.friend = 1; G.say(raja, tr("Zmagal si. V resnici … tudi jaz že pet dni nisem jedel.", "You win. The truth is … I have not eaten for five days either.")); G.say(mama, tr("Pravi kralj ne pusti nikogo lačnega.", "A true king leaves nobody hungry.")); }, done: (p, G) => G.rajaFed, marks: (G) => (G.anyCarry() ? [{ p: V(G.raja.pos.x, G.raja.pos.y + 2.1, G.raja.pos.z), i: "🐯" }] : food(G)) },
    ], outro: tr("»Hvala, prijatelj,« reče Raja. »Če boš kdaj v težavah, zarjovi. Prišel bom.«", "“Thank you, my friend,” says Raja. “If you are ever in trouble, roar. I will come.”") },

  { id: "reka", ic: "🐊", map: "reka", n: tr("Reka krokodilov", "Crocodile River"), d: tr("Čez reko živi zlata gazela. V vodi pa čakajo krokodili.", "A golden gazelle lives across the river. But crocodiles wait in the water."),
    brief: tr("Stara slonica pripoveduje: »Na drugi strani reke živi zlata gazela. Kdor jo ulovi, prinese savani dež.« Čez reko vodijo kamni. A nekateri kamni imajo oči …", "The old elephant tells a story: “Across the river lives the golden gazelle. Whoever catches her brings rain to the savanna.” Stones lead across the river. But some of the stones have eyes …"),
    food: 65, floor: 0, drain: 0.25, pop: 8, deliver: 1,
    start(G) { G.family(1); G.addCrocs(); },
    steps: [
      { t: (G, I) => tr(`Čez reko: skači ${key("jump", I)} po kamnih. Ne obotavljaj se!`, `Cross the river: jump ${key("jump", I)} from stone to stone. Do not linger!`), done: (p, G) => dist(p, G.map.far) < 30, marks: (G) => [{ p: at(G, G.map.far, 2), i: "🌟" }] },
      { t: tr("Ulovi zlato gazelo", "Catch the golden gazelle"), init: (G) => { G.addGold(); G.cp(); G.say(tr("Slonica", "Elephant"), tr("Zelo je hitra. A tudi ona se kdaj utrudi. Bodi potrpežljiv.", "She is very fast. But even she gets tired. Be patient.")); }, done: (p, G) => G.goldN > 0, marks: (G) => G.ents.filter((e) => e.gold && e.alive).map((e) => ({ p: V(e.pos.x, e.pos.y + 1.7, e.pos.z), i: "🌟" })) },
      { t: tr("Nesi zlato meso čez reko domov", "Carry the golden meat home across the river"), init: (G) => { G.stock0(); G.wave(2); }, done: (p, G) => G.goldHome, marks: (G) => (G.anyCarry("gold") ? den(G) : G.items.filter((m) => m.gold && !m.by).map((m) => ({ p: V(m.pos.x, m.pos.y + 0.8, m.pos.z), i: "🌟" }))) },
    ], outro: tr("Na obzorju se zbirajo oblaki. Savana diši po dežju!", "Clouds are gathering on the horizon. The savanna smells of rain!") },

  { id: "kralj", ic: "👑", map: "skala", n: tr("Kralj savane", "King of the Savanna"), d: tr("Kraljica hijen napade brlog. Ubrani dom in zarjovi s skale!", "The Hyena Queen attacks the den. Defend your home and roar from the rock!"),
    brief: tr("Kraljica hijen je zbrala ves svoj trop. Hoče brlog, meso in vso savano. {ime} ni več tisti lačni mladič od zadnjič. Danes savana dobi novega kralja.", "The Hyena Queen has gathered her whole pack. She wants the den, the meat and the entire savanna. The {ime} is no longer that hungry little cub. Today the savanna gets a new king."),
    food: 80, floor: 0, drain: 0.2, pop: 6, deliver: 1, deck: 5,
    start(G) { G.family(2); },
    steps: [
      { t: tr("Prvi val: ubrani brlog", "First wave: defend the den"), init: (G) => { G.wave(4); G.say(mama, tr("Prihajajo! Ne pusti jim do mesa!", "They are coming! Keep them away from the meat!")); }, done: (p, G) => !G.foes(), marks: foes },
      { t: tr("Drugi val: Raja prihaja na pomoč!", "Second wave: Raja comes to help!"), init: (G) => { G.cp(); G.addRaja(true); G.wave(6); G.say(raja, tr("Slišal sem te rjoveti, prijatelj. Skupaj!", "I heard you roar, my friend. Together!")); }, done: (p, G) => !G.foes(), marks: foes },
      { t: tr("Premagaj Kraljico hijen", "Beat the Hyena Queen"), init: (G) => { G.cp(); G.wave(1, true); G.say(tr("Kraljica hijen", "Hyena Queen"), tr("Hi-hi-hi! Ti da boš kralj? Ti si komaj za prigrizek!", "Hee-hee-hee! You, a king? You are barely a snack!")); G.say(mama, tr("Ko plane, skoči vstran. Potem je omotična!", "When she charges, dodge aside. Then she is dizzy!")); }, done: (p, G) => !G.foes(), marks: foes },
      { t: (G, I) => tr(`Po klančini ⬆️ se povzpni na kraljevo skalo in zarjovi ${key("roar", I)}`, `Go up the ramp ⬆️ onto the king's rock and roar ${key("roar", I)}`), init: (G) => { G.kingRoar = 0; G.heal(); G.say(mama, tr("Pojdi na skalo. Vsa savana čaka, da te sliši.", "Go up the rock. The whole savanna is waiting to hear you.")); }, done: (p, G) => G.kingRoar > 1, marks: (G) => [{ p: V(G.map.rock.x, G.map.rock.y + 1.8, G.map.rock.z), i: "👑" }, { p: at(G, G.map.ramp, 1.6), i: "⬆️" }] },
    ], outro: tr("Rjovenje se sliši čez vso savano. Začne deževati, črede se vračajo in nihče več ni lačen. Živel novi kralj!", "The roar is heard across the whole savanna. Rain begins to fall, the herds return and nobody is hungry any more. Long live the new king!") },

  { id: "veliki", ic: "♾️", map: "dan", survive: 1, n: tr("Veliki lov", "The Great Hunt"), d: tr("Koliko gazel ujameš, preden te premaga lakota?", "How many gazelles can you catch before hunger wins?"),
    brief: tr("Lakota raste vse hitreje. Lovi, jej in se izogibaj hijenam. Kako dolgo zdržiš?", "Hunger grows faster and faster. Hunt, eat and avoid the hyenas. How long can you last?"),
    food: 60, floor: 0, drain: 1, pop: 13,
    start(G) { G.auto = { every: 45, n: 2, grow: 1 }; },
    steps: [{ t: (G) => tr(`Lovi in jej! Ulovljene gazele: ${G.caught}`, `Hunt and eat! Gazelles caught: ${G.caught}`), done: () => false, marks: food }] },
];
