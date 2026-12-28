/* ===========================================================
   KOCKOGRAD — bloki: tabela, oblike in stanja (brez three.js, zato jo uvozi tudi delavec)
   Voksel je 16-bitno število: spodnjih 8 bitov = id bloka, zgornjih 8 = stanje (rot).
   Smeri: 0 = -Z (sever), 1 = +X, 2 = +Z, 3 = -X.
   Stanje po obliki:
     log      0 pokonci, 1 vzdolž X, 2 vzdolž Z
     layer    0 poln blok, 1..3 višina v četrtinah (cesta, sneg)
     slab     0 spodaj, 1 zgoraj
     stairs   smer vzpona 0..3, +4 obrnjeno
     slope    smer vzpona 0..3, +8 zunanji vogal, +16 notranji vogal (med smerjo in naslednjo)
     ramp     položna klančina: smer 0..3, +4 zgornja polovica (0,5 → 1)
     boxes    zasuk 0..3
     door     smer 0..3, +4 odprto, +8 zgornja polovica ; gate smer, +4 odprto
     bed      smer 0..3, +8 vzglavje
     pane     0 vzdolž X, 1 vzdolž Z ; ladder smer stene ; torch 0 tla, 1..4 stena v smeri 0..3
     liquid   0 izvir, 1 tekoče
   =========================================================== */
export const DX = [0, 1, 0, -1], DZ = [-1, 0, 1, 0];
export const CATS = [["narava", "NARAVA", "NATURE"], ["kamen", "KAMEN", "STONE"], ["les", "LES", "WOOD"], ["grad", "GRAD", "CASTLE"], ["zid", "OPEKA", "BRICKS"], ["streha", "STREHA", "ROOF"], ["barve", "BARVE", "COLOURS"], ["steklo", "STEKLO", "GLASS"], ["luci", "LUČI", "LIGHTS"], ["oprema", "OPREMA", "FURNITURE"], ["cesta", "CESTA", "ROAD"]].map(([k, sl, en]) => ({ k, n: [sl, en] }));

/* teksture: ime -> plast v polju tekstur */
export const TILES = []; const tileIx = {};
export const tile = (n) => { if (!(n in tileIx)) { tileIx[n] = TILES.length; TILES.push(n); } return tileIx[n]; };

export const BLOCKS = [null], B = {};   // B.ime = id
/* t: "x" ali [vrh, stran, dno] */
function d(k, sl, en, cat, t, o = {}) {
  const id = BLOCKS.length, a = Array.isArray(t) ? t : [t, t, t], sh = o.shape || "cube", full = sh === "cube" || sh === "log";
  BLOCKS.push({ id, k, n: [sl, en], cat, shape: sh, solid: o.solid ?? !["cross", "liquid", "torch", "flag"].includes(sh), full, opaque: full && !o.glass, light: null, hard: 0.4, snd: "stone", ...o, tile: [tile(a[0]), tile(a[1] ?? a[0]), tile(a[2] ?? a[0])] }); B[k] = id; return id;
}
const L = { warm: [15, 11, 6], gold: [15, 12, 5], white: [13, 13, 13], lava: [15, 7, 2], blue: [3, 9, 15], pink: [14, 4, 12], green: [4, 14, 6], fire: [15, 9, 3] };

/* ---------- narava ---------- */
d("trava", "Trava", "Grass", "narava", ["grass", "grass_s", "dirt"], { snd: "grass", nat: 1 });
d("prst", "Zemlja", "Dirt", "narava", "dirt", { snd: "grass", nat: 1 });
d("pot", "Potka", "Path", "narava", ["path", "path_s", "dirt"], { snd: "grass", nat: 1 });
d("skala", "Skala", "Rock", "kamen", "stone", { hard: 0.8, nat: 1 });
d("pesek", "Pesek", "Sand", "narava", "sand", { snd: "sand", nat: 1 });
d("rdeci_pesek", "Rdeči pesek", "Red sand", "narava", "redsand", { snd: "sand", nat: 1 });
d("prod", "Prod", "Gravel", "narava", "gravel", { snd: "sand", nat: 1 });
d("sneg", "Sneg", "Snow", "narava", "snow", { snd: "snow", shape: "layer", full: true, opaque: true, nat: 1 });
d("led", "Led", "Ice", "narava", "ice", { snd: "glass", slip: 1 });
d("rdeca_skala", "Rdeča skala", "Red rock", "kamen", ["redrock", "redrock_s", "redrock"], { nat: 1, hard: 0.7 });
d("bazalt", "Bazalt", "Basalt", "kamen", ["basalt", "basalt_s", "basalt"], { nat: 1, hard: 0.9 });
d("pepel", "Pepel", "Ash", "narava", "ash", { snd: "sand", nat: 1 });
d("mah", "Mah", "Moss", "narava", "moss", { snd: "grass", nat: 1 });
d("dz_trava", "Džungelska trava", "Jungle grass", "narava", ["jgrass", "jgrass_s", "dirt"], { snd: "grass", nat: 1 });
d("sn_trava", "Snežna trava", "Snowy grass", "narava", ["snow", "sgrass_s", "dirt"], { snd: "snow", nat: 1 });
d("glina", "Glina", "Clay", "narava", "clay", { snd: "sand", nat: 1 });
d("dno", "Dno sveta", "World floor", null, "bedrock", { hard: 1e9, nat: 1 });
d("premog", "Premog", "Coal", "kamen", "ore_coal", { nat: 1, hard: 0.8 });
d("zlata_ruda", "Zlata ruda", "Gold ore", "kamen", "ore_gold", { nat: 1, hard: 0.9 });
d("rubin", "Rubin", "Ruby", "kamen", "ore_ruby", { nat: 1, hard: 0.9, light: [4, 1, 1] });
d("smaragd", "Smaragd", "Emerald", "kamen", "ore_emer", { nat: 1, hard: 0.9, light: [1, 4, 2] });
for (const [k, sl, en, t] of [["hrast", "Hrastovo deblo", "Oak log", "oak"], ["breza", "Brezovo deblo", "Birch log", "birch"], ["smreka", "Smrekovo deblo", "Spruce log", "spruce"], ["palma", "Palmovo deblo", "Palm log", "palm"]]) d(k, sl, en, "les", [t + "_t", t + "_b", t + "_t"], { shape: "log", snd: "wood" });
for (const [k, sl, en, t] of [["l_hrast", "Hrastovo listje", "Oak leaves", "lf_oak"], ["l_breza", "Brezovo listje", "Birch leaves", "lf_birch"], ["l_smreka", "Smrekove veje", "Spruce leaves", "lf_spruce"], ["l_palma", "Palmovo listje", "Palm leaves", "lf_palm"], ["l_jesen", "Jesensko listje", "Autumn leaves", "lf_autumn"], ["l_cvet", "Cvetoče listje", "Blossom leaves", "lf_bloom"]]) d(k, sl, en, "narava", [t, t, t + "_f"], { shape: "leaves", snd: "grass", hard: 0.15 });
d("kaktus", "Kaktus", "Cactus", "narava", ["cactus_t", "cactus", "cactus_t"], { shape: "boxes", boxes: [[1, 0, 1, 15, 16, 15]], snd: "cloth" });
const X = (k, sl, en, t, o) => d(k, sl, en, "narava", t, { shape: "cross", snd: "grass", hard: 0.05, soft: 1, ...o });
X("bilke", "Visoka trava", "Tall grass", "tallgrass"); X("praprot", "Praprot", "Fern", "fern"); X("mak", "Mak", "Poppy", "f_red"); X("ivanjscica", "Ivanjščica", "Daisy", "f_white"); X("zvoncica", "Zvončica", "Bluebell", "f_blue"); X("soncnica", "Sončnica", "Sunflower", "f_sun", { tall: 1.5 });
X("goba", "Rdeča goba", "Red mushroom", "mush"); X("sv_goba", "Svetleča goba", "Glowing mushroom", "mush_g", { light: [3, 11, 10] }); X("suh_grm", "Suh grm", "Dry bush", "drybush"); X("trst", "Trstičje", "Reeds", "reeds", { tall: 1.5 }); X("korala_r", "Rdeča korala", "Red coral", "coral_r"); X("korala_m", "Modra korala", "Blue coral", "coral_b"); X("alga", "Morska trava", "Seaweed", "kelp", { tall: 1.3 });
d("lokvanj", "Lokvanj", "Water lily", "narava", "lily", { shape: "boxes", boxes: [[0, 0, 0, 16, 0.6, 16, "lily", "lily_s"]], cut: 1, solid: false, hard: 0.05, snd: "grass" });
d("gobja_kapa", "Gobji klobuk", "Mushroom cap", "narava", "mushcap", { snd: "cloth" });
d("gobje_steblo", "Gobje steblo", "Mushroom stem", "narava", ["mushstem_t", "mushstem", "mushstem_t"], { shape: "log", snd: "cloth" });
d("buca", "Buča", "Pumpkin", "narava", ["pumpkin_t", "pumpkin", "pumpkin_t"], { snd: "wood" });
d("seno", "Seno", "Hay", "narava", ["hay_t", "hay", "hay_t"], { shape: "log", snd: "grass" });
d("voda", "Voda", "Water", "narava", "water", { shape: "liquid", snd: "water", solid: false });
d("lava", "Lava", "Lava", "narava", "lava", { shape: "liquid", solid: false, light: L.lava, snd: "water" });
for (const [k, sl, en, t, l] of [["kristal_m", "Modri kristal", "Blue crystal", "cry_b", L.blue], ["kristal_r", "Rožnati kristal", "Pink crystal", "cry_p", L.pink], ["kristal_z", "Zeleni kristal", "Green crystal", "cry_g", L.green]]) { d(k, sl, en, "luci", t, { light: l, snd: "glass" }); d(k + "_s", sl.replace("kristal", "kristalni šop"), en + " cluster", "luci", t + "_c", { shape: "cross", light: l, snd: "glass", soft: 1 }); }

/* ---------- gradiva s stopnicami, polovičkami, klančinami in strehami ---------- */
/* v: s = stopnice, h = polovička, k = strma klančina, r = položna klančina, o = ograja/zidec */
function mat(k, sl, en, gen, t, cat, v, o = {}) {
  if (!o.novar) d(k, sl, en, cat, t, o); const e = (en[0].toUpperCase() + en.slice(1)).replace(/(plank|tile)s$/, "$1");
  if (v.includes("s")) d(k + "_st", "Stopnice iz " + gen, e + " stairs", cat, t, { ...o, shape: "stairs", base: k });
  if (v.includes("h")) d(k + "_pl", "Polovička iz " + gen, e + " slab", cat, t, { ...o, shape: "slab", base: k });
  if (v.includes("k")) d(k + "_kl", (cat === "streha" ? "Poševna streha iz " : "Strma klančina iz ") + gen, e + (cat === "streha" ? " slope" : " steep ramp"), cat, t, { ...o, shape: "slope", base: k });
  if (v.includes("r")) d(k + "_rp", "Klančina iz " + gen, e + " ramp", cat, t, { ...o, shape: "ramp", base: k });
}
const W = { snd: "wood" };
mat("deske", "Svetle deske", "Light planks", "svetlih desk", "plank_l", "les", "shkr", W);
mat("deske_r", "Rjave deske", "Brown planks", "rjavih desk", "plank_m", "les", "shk", W);
mat("deske_t", "Temne deske", "Dark planks", "temnih desk", "plank_d", "les", "shk", W);
mat("tlak", "Tlakovci", "Cobblestone", "tlakovcev", "cobble", "kamen", "sh");
mat("gladek", "Gladek kamen", "Smooth stone", "gladkega kamna", "smooth", "kamen", "sh");
mat("pescenjak", "Peščenjak", "Sandstone", "peščenjaka", ["sandst_t", "sandst", "sandst_t"], "kamen", "sh");
mat("marmor", "Marmor", "Marble", "marmorja", "marble", "kamen", "shr");
d("steber", "Marmorni steber", "Marble pillar", "kamen", ["pillar_t", "pillar", "pillar_t"], { shape: "log" });
mat("grajski", "Grajski kamen", "Castle stone", "grajskega kamna", "castle", "grad", "shkr");
d("grajski_mah", "Mahovnat grajski kamen", "Mossy castle stone", "grad", "castle_m");
d("grajski_raz", "Razpokan grajski kamen", "Cracked castle stone", "grad", "castle_c");
mat("temni", "Temni grajski kamen", "Dark castle stone", "temnega kamna", "castle_d", "grad", "sh");
d("grajski_okras", "Kamen s krono", "Crown stone", "grad", ["castle", "castle_l", "castle"]);
d("zlato", "Zlato", "Gold", "grad", "gold", { snd: "metal" });
mat("opeka", "Rdeča opeka", "Red brick", "rdeče opeke", "brick_r", "zid", "sh");
d("opeka_r", "Rumena opeka", "Yellow brick", "zid", "brick_y"); d("opeka_b", "Bela opeka", "White brick", "zid", "brick_w"); d("opeka_m", "Modra opeka", "Blue brick", "zid", "brick_b"); d("opeka_s", "Siva opeka", "Grey brick", "zid", "brick_g");
d("omet", "Bel omet", "White plaster", "zid", "plaster"); d("omet_r", "Rumen omet", "Yellow plaster", "zid", "plaster_y"); d("omet_p", "Roza omet", "Pink plaster", "zid", "plaster_p"); d("predalcje", "Predalčje", "Timber frame", "zid", ["plaster", "timber", "plaster"]);
for (const [k, sl, en, gen, t] of [["strh_r", "Rdeči strešniki", "Red roof tiles", "rdečih strešnikov", "roof_r"], ["strh_m", "Modri strešniki", "Blue roof tiles", "modrih strešnikov", "roof_b"], ["strh_z", "Zeleni strešniki", "Green roof tiles", "zelenih strešnikov", "roof_g"], ["strh_s", "Sivi strešniki", "Grey roof tiles", "sivih strešnikov", "roof_s"], ["slama", "Slama", "Thatch", "slame", "thatch"]]) mat(k, sl, en, gen, t, "streha", "k", k === "slama" ? { snd: "grass" } : {});
for (const [k, sl, en] of [["bela", "Bela", "White"], ["siva", "Siva", "Grey"], ["crna", "Črna", "Black"], ["rdeca", "Rdeča", "Red"], ["oranzna", "Oranžna", "Orange"], ["rumena", "Rumena", "Yellow"], ["zelena", "Zelena", "Green"], ["svetlomodra", "Svetlo modra", "Light blue"], ["modra", "Modra", "Blue"], ["vijolicna", "Vijolična", "Purple"], ["roza", "Roza", "Pink"], ["rjava", "Rjava", "Brown"]]) d("b_" + k, sl + " kocka", en + " block", "barve", "wool_" + k, { snd: "cloth" });

/* ---------- steklo ---------- */
for (const [k, sl, en, t] of [["steklo", "Steklo", "Glass", "glass"], ["steklo_r", "Rdeče steklo", "Red glass", "glass_r"], ["steklo_m", "Modro steklo", "Blue glass", "glass_b"], ["steklo_z", "Zeleno steklo", "Green glass", "glass_g"], ["steklo_o", "Rumeno steklo", "Yellow glass", "glass_y"]]) d(k, sl, en, "steklo", t, { glass: 1, snd: "glass" });
d("okno", "Okno", "Window", "steklo", "window", { shape: "pane", snd: "glass", glass: 1 });
d("okno_g", "Grajsko okno", "Castle window", "steklo", "window_c", { shape: "pane", snd: "glass", glass: 1 });

/* ---------- luči ---------- */
d("svetilka", "Svetilka", "Lamp", "luci", "lamp", { light: L.gold, snd: "glass" });
d("lucka", "Lanterna", "Lantern", "luci", "lantern", { shape: "boxes", boxes: [[5, 1, 5, 11, 9, 11, "lantern"], [4, 9, 4, 12, 11, 12, "iron"], [4, 0, 4, 12, 1, 12, "iron"], [7, 11, 7, 9, 16, 9, "iron"]], light: L.warm, snd: "metal", solid: false });
d("bakla", "Bakla", "Torch", "luci", "torch", { shape: "torch", light: L.fire, snd: "wood", hard: 0.05 });
d("lava_lucka", "Lava lučka", "Lava lamp", "luci", "lavalamp", { shape: "boxes", boxes: [[5, 2, 5, 11, 13, 11, "lavalamp"], [4, 0, 4, 12, 2, 12, "iron"], [5, 13, 5, 11, 15, 11, "iron"]], light: L.pink, snd: "glass" });
d("ulicna", "Ulična svetilka", "Street lamp", "luci", "iron", { shape: "boxes", boxes: [[7, 0, 7, 9, 16, 9, "iron"]], snd: "metal" });
d("svet_bela", "Bela luč", "White light", "luci", "light_w", { light: L.white, snd: "glass" }); d("svet_modra", "Modra luč", "Blue light", "luci", "light_b", { light: L.blue, snd: "glass" }); d("svet_roza", "Roza luč", "Pink light", "luci", "light_p", { light: L.pink, snd: "glass" });

/* ---------- oprema ---------- */
const BX = (k, sl, en, t, boxes, o) => d(k, sl, en, "oprema", t, { shape: "boxes", boxes, snd: "wood", ...o });
d("vrata", "Vrata", "Door", "oprema", ["door_e", "door", "door_e"], { shape: "door", snd: "wood", use: 1 });
d("vrata_g", "Grajska vrata", "Castle door", "oprema", ["door_e", "door_c", "door_e"], { shape: "door", snd: "wood", use: 1 });
d("vrtna_vrata", "Vrtna vratca", "Garden gate", "oprema", "plank_l", { shape: "gate", snd: "wood", use: 1 });
d("ograja", "Lesena ograja", "Wooden fence", "oprema", "plank_l", { shape: "fence", snd: "wood" });
d("zelezna", "Železna ograja", "Iron fence", "oprema", "iron", { shape: "fence", snd: "metal", thin: 1 });
d("zidec", "Kamniti zidec", "Stone wall", "oprema", "castle", { shape: "fence", wall: 1 });
d("lestev", "Lestev", "Ladder", "oprema", "ladder", { shape: "ladder", snd: "wood", solid: false, climb: 1 });
BX("postelja", "Postelja", "Bed", "bed", [[0, 3, 0, 16, 5, 16, "plank_m"], [1, 5, 0, 15, 8, 16, "bed", "bed_s"], [0, 0, 13, 2, 3, 16, "plank_m"], [14, 0, 13, 16, 3, 16, "plank_m"], [0, 3, 15, 16, 9, 16, "plank_m"]], { bed: 1, snd: "cloth", boxes2: [[0, 3, 0, 16, 5, 16, "plank_m"], [1, 5, 1, 15, 8, 16, "bed_h", "bed_hs"], [3, 8, 2, 13, 9.5, 7, "wool_bela"], [0, 0, 0, 2, 3, 3, "plank_m"], [14, 0, 0, 16, 3, 3, "plank_m"], [0, 3, 0, 16, 14, 1, "plank_m"]] });
BX("miza", "Miza", "Table", "plank_m", [[0, 12, 0, 16, 14, 16, "plank_m"], [1, 0, 1, 3, 12, 3, "plank_d"], [13, 0, 1, 15, 12, 3, "plank_d"], [1, 0, 13, 3, 12, 15, "plank_d"], [13, 0, 13, 15, 12, 15, "plank_d"]]);
BX("stol", "Stol", "Chair", "plank_m", [[3, 7, 3, 13, 9, 13, "plank_m"], [3, 9, 12, 13, 19, 13.5, "plank_m"], [3, 0, 3, 5, 7, 5, "plank_d"], [11, 0, 3, 13, 7, 5, "plank_d"], [3, 0, 11, 5, 7, 13, "plank_d"], [11, 0, 11, 13, 7, 13, "plank_d"]]);
BX("skrinja", "Skrinja", "Chest", "chest", [[1, 0, 2, 15, 9, 14, "chest_t", "chest"], [0.5, 9, 1.5, 15.5, 13, 14.5, "chest_t", "chest_l"], [6.5, 6, 1, 9.5, 11, 2, "gold"]], { use: 1 });
BX("loncek", "Rože v lončku", "Flower pot", "pot", [[4, 0, 4, 12, 7, 12, "pot_t", "pot"]], { plant: "f_mix", solid: true });
BX("omarica", "Knjižna omara", "Bookshelf", "books", [[0, 0, 0, 16, 16, 16, "plank_m", "books"]], { full: true, opaque: true });
BX("pec", "Peč", "Stove", "stove", [[1, 0, 1, 15, 14, 15, "stove_t", "stove"], [6, 14, 8, 10, 16, 12, "iron"]], { light: [7, 4, 1], snd: "metal" });
BX("preproga", "Rdeča preproga", "Red carpet", "carpet", [[0, 0, 0, 16, 1, 16, "carpet", "wool_rdeca"]], { solid: false, snd: "cloth" });
BX("sod", "Sod", "Barrel", "barrel", [[2, 0, 2, 14, 16, 14, "barrel_t", "barrel"]]);
BX("zaboj", "Zaboj", "Crate", "crate", [[0, 0, 0, 16, 16, 16, "crate"]], { full: true, opaque: true });
BX("kamin", "Dimnik", "Chimney", "brick_r", [[3, 0, 3, 13, 12, 13, "soot", "brick_r"], [2, 12, 2, 14, 16, 14, "soot", "brick_r"]], { snd: "stone", smoke: 1 });
BX("klop", "Klop", "Bench", "plank_l", [[0, 7, 3, 16, 9, 13, "plank_l"], [0, 9, 12, 16, 17, 13.5, "plank_l"], [1, 0, 4, 3, 7, 12, "iron"], [13, 0, 4, 15, 7, 12, "iron"]]);
for (const [k, sl, en, t] of [["zast_r", "Rdeča zastava", "Red flag", "flag_r"], ["zast_m", "Modra zastava", "Blue flag", "flag_b"], ["zast_z", "Zelena zastava", "Green flag", "flag_g"], ["zast_o", "Rumena zastava", "Yellow flag", "flag_y"]]) d(k, sl, en, "grad", t, { shape: "flag", snd: "cloth", hard: 0.1 });
d("resetka", "Dvižna rešetka", "Portcullis", "grad", "portcullis", { shape: "pane", snd: "metal", use: 1, cut: 1 });

/* ---------- cesta ---------- */
const R = { shape: "layer", full: true, opaque: true, road: 1 };
d("asfalt", "Asfalt", "Asphalt", "cesta", "asphalt", R); d("asf_crta", "Bela črta", "White line", "cesta", ["asph_w", "asphalt", "asphalt"], R); d("asf_rumena", "Rumena črta", "Yellow line", "cesta", ["asph_y", "asphalt", "asphalt"], R);
d("robnik", "Robnik", "Kerb", "cesta", ["curb", "curb_s", "curb_s"], R); d("robnik_r", "Dirkaški robnik", "Race kerb", "cesta", ["curb_r", "curb_rs", "curb_rs"], R); d("sahovnica", "Šahovnica", "Checkers", "cesta", ["checker", "checker", "checker"], R);
d("asfalt_rp", "Asfaltna klančina", "Asphalt ramp", "cesta", "asphalt", { shape: "ramp", road: 1, base: "asfalt" }); d("asfalt_kl", "Strma asfaltna klančina", "Steep asphalt ramp", "cesta", "asphalt", { shape: "slope", road: 1, base: "asfalt" });
d("turbo", "Turbo plošča", "Boost pad", "cesta", ["boost", "asphalt", "asphalt"], { ...R, boost: 1, light: [2, 8, 9] });
d("skakalnica", "Skakalna klančina", "Jump ramp", "cesta", ["jump", "jump_s", "jump_s"], { shape: "ramp", road: 1 });
d("znak", "Smerna tabla", "Signpost", "cesta", "sign", { shape: "boxes", boxes: [[7, 0, 7, 9, 16, 9, "plank_d"], [1, 6, 5.8, 15, 14, 7, "plank_l", "sign"]], solid: false, snd: "wood" });
d("tir", "Tir", "Rail", "cesta", "rail", { shape: "boxes", boxes: [[0, 0, 0, 16, 1, 16, "rail", "iron"]], cut: 1, solid: false, snd: "metal" });
d("dirt_plast", "Makadam", "Dirt road", "cesta", ["path", "path_s", "dirt"], { ...R, nat: 1, snd: "grass" });
export const NB = BLOCKS.length;
/* številske tabele za hitre zanke */
export const OPQ = new Uint8Array(256), FULL = new Uint8Array(256), SOLID = new Uint8Array(256), SHAPE = new Uint8Array(256), EMIT = new Uint8Array(256), SH = {};
["none", "cube", "log", "leaves", "layer", "slab", "stairs", "slope", "ramp", "cross", "liquid", "boxes", "fence", "pane", "door", "gate", "ladder", "torch", "flag"].forEach((n, i) => (SH[n] = i));
for (const q of BLOCKS) if (q) { OPQ[q.id] = q.opaque ? 1 : 0; FULL[q.id] = q.full ? 1 : 0; SOLID[q.id] = q.solid ? 1 : 0; SHAPE[q.id] = SH[q.shape]; EMIT[q.id] = q.light ? 1 : 0; if (q.boxes) for (const l of [q.boxes, q.boxes2 || []]) for (const b of l) { b[6] = b[6] ? tile(b[6]) : q.tile[0]; b[7] = b[7] !== undefined ? tile(b[7]) : b[6]; } if (q.plant) q.plantT = tile(q.plant); }
/* neprosojen glede na stanje (tanjša plast ne zakrije sosedov) */
export const opaque = (v) => OPQ[v & 255] && !(SHAPE[v & 255] === 4 && v >> 8);
const LAY = SH.layer;
export const isFull = (v) => FULL[v & 255] && !(SHAPE[v & 255] === LAY && v >> 8);

const rotB = (b, r) => { const [x0, y0, z0, x1, y1, z1] = b; return r === 0 ? b : r === 1 ? [16 - z1, y0, x0, 16 - z0, y1, x1, b[6], b[7]] : r === 2 ? [16 - x1, y0, 16 - z1, 16 - x0, y1, 16 - z0, b[6], b[7]] : [z0, y0, 16 - x1, z1, y1, 16 - x0, b[6], b[7]]; };
const cache = new Map();
/* škatle bloka v šestnajstinah [x0,y0,z0,x1,y1,z1,plast vrha,plast strani]; nb = bitna maska sosedov (ograje, šipe): smer i -> bit i */
export function boxesOf(v, nb = 0) {
  const key = v | nb << 16; let r = cache.get(key); if (r) return r; const id = v & 255, st = v >> 8, q = BLOCKS[id]; if (!q) return [];
  const T = q.tile[0], S = q.tile[1], f = (x0, y0, z0, x1, y1, z1, t = T, s = S) => [x0, y0, z0, x1, y1, z1, t, s], dir = st & 3;
  switch (q.shape) {
    case "layer": r = [f(0, 0, 0, 16, st & 3 ? (st & 3) * 4 : 16, 16)]; break;
    case "slab": r = [st & 1 ? f(0, 8, 0, 16, 16, 16) : f(0, 0, 0, 16, 8, 16)]; break;
    case "stairs": { const u = st & 4; r = [u ? f(0, 8, 0, 16, 16, 16) : f(0, 0, 0, 16, 8, 16), rotB(u ? f(0, 0, 0, 16, 8, 8) : f(0, 8, 0, 16, 16, 8), dir)]; break; }
    case "boxes": r = (q.bed && st & 8 ? q.boxes2 : q.boxes).map((b) => rotB(b, dir)); break;
    case "fence": {
      const w = q.wall ? 5 : q.thin ? 1.2 : 2, h = q.wall ? 13 : 16; r = [f(8 - w, 0, 8 - w, 8 + w, q.wall ? 16 : h, 8 + w)];
      const bars = q.wall ? [[0, h, 3.5]] : q.thin ? [[2, 3.4, 0.6], [13, 14.4, 0.6]] : [[5, 8, 1], [11, 14, 1]];
      for (let i = 0; i < 4; i++) if (nb >> i & 1) { for (const [a, b, t] of bars) r.push(rotB(f(8 - t, a, 0, 8 + t, b, 8 - w), i)); if (q.thin) r.push(rotB(f(7.4, 0, 2.6, 8.6, 15, 3.8), i)); } break;
    }
    case "pane": { const o = st & 4; r = [st & 1 ? f(7, o ? 13 : 0, 0, 9, 16, 16) : f(0, o ? 13 : 0, 7, 16, 16, 9)]; break; }
    case "door": { const o = st & 4, g = rotB(f(0, 0, 0, 16, 16, 3), o ? (dir + 1) & 3 : dir); r = [g]; break; }
    case "gate": r = (st & 4 ? [f(0, 5, 6.5, 2, 16, 9.5), f(14, 5, 6.5, 16, 16, 9.5), f(0, 7, 9, 2, 14, 16), f(14, 7, 9, 16, 14, 16)] : [f(0, 5, 6.5, 2, 16, 9.5), f(14, 5, 6.5, 16, 16, 9.5), f(2, 7, 7.2, 14, 9, 8.8), f(2, 12, 7.2, 14, 14, 8.8), f(7, 7, 7, 9, 14, 9)]).map((b) => rotB(b, dir)); break;
    case "ladder": r = [rotB(f(0, 0, 0, 16, 16, 1.5), dir)]; break;
    case "torch": { const a = st & 7; r = a ? [rotB(f(7, 3, 1, 9, 12, 3), a - 1), rotB(f(6.3, 12, 0.3, 9.7, 15, 3.7, tile("flame"), tile("flame")), a - 1)] : [f(7, 0, 7, 9, 9, 9), f(6.3, 9, 6.3, 9.7, 12.5, 9.7, tile("flame"), tile("flame"))]; break; }
    case "flag": r = [f(7.2, 0, 7.2, 8.8, 16, 8.8, tile("iron"), tile("iron"))]; break;
    default: r = [f(0, 0, 0, 16, 16, 16)];
  }
  cache.set(key, r); return r;
}
tile("flame");
/* višina poševne ploskve (0..1) pri u, w v bloku; null, če blok ni poševen */
export function slopeH(v, u, w) {
  const s = SHAPE[v & 255], st = v >> 8, r = st & 3; if (s !== 7 && s !== 8) return null;
  const g = (k) => (k === 0 ? 1 - w : k === 1 ? u : k === 2 ? w : 1 - u); let h = g(r); if (s === 7) { if (st & 8) h = Math.min(h, g((r + 1) & 3)); else if (st & 16) h = Math.max(h, g((r + 1) & 3)); return h; } return h * 0.5 + (st & 4 ? 0.5 : 0);
}
/* s čim se ograja oziroma šipa poveže */
export const joins = (v, id) => { const q = BLOCKS[v & 255]; return !!q && (isFull(v) || (v & 255) === id || q.shape === "fence" && BLOCKS[id].shape === "fence" || q.shape === "gate"); };
/* zasuk stanja za zasuk načrta za r četrtin (v smeri 0→1→2→3) */
export function rotState(v, r) {
  const id = v & 255, st = v >> 8, q = BLOCKS[id]; if (!q || !(r &= 3)) return v; let s = st;
  switch (q.shape) {
    case "stairs": case "slope": case "ramp": case "boxes": case "door": case "gate": case "ladder": s = (st & ~3) | ((st + r) & 3); break;
    case "log": if (r & 1 && st) s = 3 - st; break; case "pane": if (r & 1) s = st ^ 1; break; case "torch": if (st & 7) s = ((st - 1 + r) & 3) + 1; break; case "flag": s = (st + r) & 3; break;
  }
  return id | s << 8;
}
/* rastline, ki pod gladino morja (y < 24) rastejo v vodi: celica velja za vodo */
export const WET = new Uint8Array(256); for (const k of ["alga", "korala_r", "korala_m", "trst"]) WET[B[k]] = 1;
export const isWater = (v, y) => (v & 255) === B.voda || WET[v & 255] === 1 && y < 24;
