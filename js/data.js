// Spelets innehåll: arter, mat, mark, staket, byggnader, forskning, nivåer och ägg. Texter är par [engelska, svenska]
// (i18n.js L() väljer, övriga språk slås upp på engelskan). Allt annat i spelet läser härifrån.

// ---------- sällsynthet ----------
// odds = andel när ett mysterieägg kläcks (visas för spelaren före köpet, G7)
export const RARITY = {
  common: { n: ['Common', 'Vanlig'], col: '#b0a898', glow: 0xd8d0c0, hatch: 0.92, appeal: 1, odds: 0.55, ord: 0 },
  uncommon: { n: ['Uncommon', 'Ovanlig'], col: '#6cc05a', glow: 0x86c04a, hatch: 0.85, appeal: 1.6, odds: 0.27, ord: 1 },
  rare: { n: ['Rare', 'Sällsynt'], col: '#5a90dc', glow: 0x5a90dc, hatch: 0.75, appeal: 2.6, odds: 0.12, ord: 2 },
  epic: { n: ['Epic', 'Episk'], col: '#a874d0', glow: 0xa874d0, hatch: 0.65, appeal: 4, odds: 0.05, ord: 3 },
  legendary: { n: ['Legendary', 'Legendarisk'], col: '#f6d050', glow: 0xf6d050, hatch: 0.55, appeal: 6.5, odds: 0.01, ord: 4 },
};
export const RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

// ---------- mat ----------
export const FOODS = {
  fern: { n: ['Ferns', 'Ormbunkar'], icon: 'food_fern', cost: 4 },
  fruit: { n: ['Fruit', 'Frukt'], icon: 'food_fruit', cost: 6 },
  meat: { n: ['Meat', 'Kött'], icon: 'food_meat', cost: 10 },
  fish: { n: ['Fish', 'Fisk'], icon: 'food_fish', cost: 8 },
  bugs: { n: ['Bugs', 'Insekter'], icon: 'food_bugs', cost: 3 },
};
export const FOOD_IDS = Object.keys(FOODS);

// ---------- mark i inhägnaderna (biom) ----------
export const TERRAIN = {
  grass: { n: ['Grass', 'Gräs'], icon: 'ter_grass', cost: 0 },
  sand: { n: ['Sand', 'Sand'], icon: 'ter_sand', cost: 5 },
  water: { n: ['Pond', 'Damm'], icon: 'ter_water', cost: 15 },
  mud: { n: ['Swamp', 'Träsk'], icon: 'ter_mud', cost: 8 },
  rock: { n: ['Rocks', 'Klippor'], icon: 'ter_rock', cost: 10 },
};
// biom en art trivs i → vilken mark (och vilka föremål) som räknas
export const BIOMES = {
  plains: { n: ['Plains', 'Slätt'], ter: ['grass'], dec: ['bush', 'rock_small'] },
  forest: { n: ['Forest', 'Skog'], ter: ['grass', 'mud'], dec: ['tree_conifer', 'tree_oak', 'fern', 'tree_palm'] },
  swamp: { n: ['Swamp', 'Träsk'], ter: ['mud', 'water'], dec: ['fern', 'tree_palm'] },
  desert: { n: ['Desert', 'Öken'], ter: ['sand', 'rock'], dec: ['rock_small', 'rock_big', 'cactus'] },
  coast: { n: ['Coast', 'Kust'], ter: ['water', 'sand'], dec: ['tree_palm', 'rock_big'] },
  cliffs: { n: ['Cliffs', 'Klippor'], ter: ['rock', 'grass'], dec: ['rock_big', 'rock_small'] },
  // lagunen (rapport 2, r2s5): havsödlorna vill ha en inhägnad som är nästan bara vatten
  lagoon: { n: ['Lagoon', 'Lagun'], ter: ['water'], dec: ['rock_big'] },
};

// ---------- arterna ----------
// diet = det arten äter (spelaren vet inte från början och får gissa). size: 1 liten … 5 jätte (platsbehov, staket).
// social: 'herd' vill vara minst 3, 'pack' minst 2, 'pair' högst 2, 'solo' helst ensam. kind: 'herb' | 'carn' | 'omni'.
// body: kroppsform för ritaren (dinos.js). col: [bas, mörk, ljus/mage, detalj] (heltal) – ritaren gör ramperna.
// fence: minsta staket (1 trä, 2 sten, 3 stål). eggDays: speldagar mellan äggen när paret trivs.
export const SPECIES = {
  // vanliga
  compy: { n: ['Compsognathus', 'Compsognathus'], rar: 'common', kind: 'carn', diet: ['bugs', 'meat'], biome: 'forest', social: 'herd', size: 1, fence: 1, body: 'tiny_biped', col: [0x86c04a, 0x4c8a36, 0xf2dca0, 0xc23e3a], hatchMin: 2, eggDays: 2, price: 600, fact: ['Small and fast, it hunts bugs in packs.', 'Liten och snabb, jagar insekter i flock.'] },
  proto: { n: ['Protoceratops', 'Protoceratops'], rar: 'common', kind: 'herb', diet: ['fern'], biome: 'desert', social: 'herd', size: 2, fence: 1, body: 'frill_quad', col: [0xe2c27e, 0xa07c48, 0xfff0a0, 0xc8503e], hatchMin: 2, eggDays: 2, price: 700, fact: ['Laid its eggs in sandy nests.', 'Lade sina ägg i bon av sand.'] },
  galli: { n: ['Gallimimus', 'Gallimimus'], rar: 'common', kind: 'omni', diet: ['fruit', 'bugs'], biome: 'plains', social: 'herd', size: 2, fence: 1, body: 'ostrich', col: [0xd8a868, 0x96643c, 0xfff4dc, 0x5a90dc], hatchMin: 3, eggDays: 2, price: 800, fact: ['Runs like an ostrich – faster than a car in town.', 'Springer som en struts – fortare än en bil i stan.'] },
  psitta: { n: ['Psittacosaurus', 'Psittacosaurus'], rar: 'common', kind: 'herb', diet: ['fern', 'fruit'], biome: 'forest', social: 'pack', size: 1, fence: 1, body: 'beak_small', col: [0xa8d65a, 0x67a63e, 0xfff0a0, 0xe8604c], hatchMin: 3, eggDays: 2, price: 650, fact: ['Has a parrot beak and bristles on its tail.', 'Har papegojnäbb och borst på svansen.'] },
  // ovanliga
  stego: { n: ['Stegosaurus', 'Stegosaurus'], rar: 'uncommon', kind: 'herb', diet: ['fern'], biome: 'forest', social: 'pack', size: 3, fence: 2, body: 'plates', col: [0x86c04a, 0x4c8a36, 0xf2dca0, 0xe8604c], hatchMin: 5, eggDays: 3, price: 1800, fact: ['The plates on its back may have helped it stay warm.', 'Plattorna på ryggen hjälpte den kanske att hålla värmen.'] },
  para: { n: ['Parasaurolophus', 'Parasaurolophus'], rar: 'uncommon', kind: 'herb', diet: ['fern', 'fruit'], biome: 'swamp', social: 'herd', size: 3, fence: 2, body: 'duckbill', col: [0x5a90dc, 0x3d6cb8, 0xfff0a0, 0xf6d050], hatchMin: 5, eggDays: 3, price: 1900, fact: ['Its crest worked like a trumpet.', 'Kammen fungerade som en trumpet.'] },
  dilo: { n: ['Dilophosaurus', 'Dilophosaurus'], rar: 'uncommon', kind: 'carn', diet: ['meat', 'fish'], biome: 'forest', social: 'pair', size: 3, fence: 2, body: 'crest_biped', col: [0xd8a030, 0xa87020, 0xfff0a0, 0xc23e3a], hatchMin: 6, eggDays: 3, price: 2100, fact: ['Two thin crests sat on its head.', 'Hade två tunna kammar på huvudet.'] },
  anky: { n: ['Ankylosaurus', 'Ankylosaurus'], rar: 'uncommon', kind: 'herb', diet: ['fern'], biome: 'cliffs', social: 'solo', size: 3, fence: 2, body: 'armor', col: [0xb0a898, 0x645e58, 0xd8d0c0, 0x96643c], hatchMin: 6, eggDays: 4, price: 2000, fact: ['A living tank with a club on its tail.', 'En levande stridsvagn med klubba på svansen.'] },
  // sällsynta
  trike: { n: ['Triceratops', 'Triceratops'], rar: 'rare', kind: 'herb', diet: ['fern'], biome: 'plains', social: 'herd', size: 4, fence: 2, body: 'horns', col: [0x96643c, 0x74482c, 0xe2c27e, 0xfff8ec], hatchMin: 10, eggDays: 4, price: 4500, fact: ['Three horns and a huge frill.', 'Tre horn och en jättekrage.'] },
  raptor: { n: ['Velociraptor', 'Velociraptor'], rar: 'rare', kind: 'carn', diet: ['meat'], biome: 'forest', social: 'pack', size: 2, fence: 3, body: 'raptor', col: [0x8a8278, 0x52307c, 0xd8c8ac, 0xe8604c], hatchMin: 10, eggDays: 4, price: 4800, fact: ['It had feathers and was about as big as a turkey.', 'Den hade fjädrar och var ungefär lika stor som en kalkon.'] },
  ptera: { n: ['Pteranodon', 'Pteranodon'], rar: 'rare', kind: 'carn', diet: ['fish'], biome: 'coast', social: 'pack', size: 2, fence: 3, body: 'flyer', col: [0xd8c8ac, 0x8a8278, 0xfff8ec, 0xe8604c], hatchMin: 9, eggDays: 4, price: 4600, fact: ['A flying reptile that caught fish at sea.', 'En flygödla som fångade fisk i havet.'] },
  pachy: { n: ['Pachycephalosaurus', 'Pachycephalosaurus'], rar: 'rare', kind: 'herb', diet: ['fruit', 'fern'], biome: 'cliffs', social: 'pack', size: 2, fence: 2, body: 'dome', col: [0xc98e52, 0x7c4a2a, 0xf2dca0, 0x5a90dc], hatchMin: 9, eggDays: 4, price: 4200, fact: ['A thick bony dome sat on top of its head.', 'Hade en tjock benkupol ovanpå huvudet.'] },
  // episka
  brachio: { n: ['Brachiosaurus', 'Brachiosaurus'], rar: 'epic', kind: 'herb', diet: ['fern', 'fruit'], biome: 'plains', social: 'pair', size: 5, fence: 3, body: 'longneck', col: [0x6a8ea4, 0x4e6e86, 0xb8d8ff, 0x86c04a], hatchMin: 18, eggDays: 5, price: 9500, fact: ['Taller than a four-storey house.', 'Högre än ett hus med fyra våningar.'] },
  spino: { n: ['Spinosaurus', 'Spinosaurus'], rar: 'epic', kind: 'carn', diet: ['fish'], biome: 'coast', social: 'solo', size: 5, fence: 3, body: 'sail', col: [0x67a63e, 0x386c2e, 0xf2dca0, 0xe8705a], hatchMin: 20, eggDays: 5, price: 10500, fact: ['A big sail on its back – it loved to fish.', 'Stort segel på ryggen – den älskade att fiska.'] },
  allo: { n: ['Allosaurus', 'Allosaurus'], rar: 'epic', kind: 'carn', diet: ['meat'], biome: 'plains', social: 'pair', size: 4, fence: 3, body: 'big_biped', col: [0xc8503e, 0x762a2a, 0xf2dca0, 0xd8a030], hatchMin: 18, eggDays: 5, price: 9800, fact: ['The top hunter of its time.', 'Sin tids största jägare.'] },
  // legendariska
  rex: { n: ['Tyrannosaurus', 'Tyrannosaurus'], rar: 'legendary', kind: 'carn', diet: ['meat'], biome: 'plains', social: 'solo', size: 5, fence: 3, body: 'rex', col: [0x74482c, 0x52301e, 0xd8a868, 0x67a63e], hatchMin: 30, eggDays: 6, price: 25000, fact: ['The king of the dinosaurs – tiny arms, huge bite.', 'Dinosauriernas kung – små armar, jättebett.'] },
  therizino: { n: ['Therizinosaurus', 'Therizinosaurus'], rar: 'legendary', kind: 'herb', diet: ['fruit', 'fern'], biome: 'forest', social: 'solo', size: 4, fence: 3, body: 'claws', col: [0xe0b8f0, 0x7a4ca8, 0xfff4dc, 0xf6d050], hatchMin: 28, eggDays: 6, price: 22000, fact: ['Metre-long claws, but it only ate plants.', 'Meterlånga klor, men den åt bara växter.'] },
  quetzal: { n: ['Quetzalcoatlus', 'Quetzalcoatlus'], rar: 'legendary', kind: 'carn', diet: ['fish', 'meat'], biome: 'cliffs', social: 'pair', size: 4, fence: 3, body: 'giant_flyer', col: [0x8cb0c0, 0x364e68, 0xfff8ec, 0xe8604c], hatchMin: 28, eggDays: 6, price: 23000, fact: ['As big as a giraffe – and it could fly.', 'Stor som en giraff – och den kunde flyga.'] },
  // havsödlorna i lagunen (rapport 2, r2s5): sea = simmar bara i vattnet, kommer ur mysterieäggen först efter forskningen Lagunen
  ichthyo: { n: ['Ichthyosaurus', 'Ichthyosaurus'], rar: 'rare', kind: 'carn', diet: ['fish'], biome: 'lagoon', social: 'pack', size: 2, fence: 2, body: 'fish_swim', sea: 1, col: [0x5a90dc, 0x284a88, 0xd8ecff, 0x3eb0b0], hatchMin: 10, eggDays: 4, price: 5200, fact: ['Shaped like a dolphin, it swam fast after squid.', 'Formad som en delfin, den simmade fort efter bläckfisk.'] },
  plesio: { n: ['Plesiosaurus', 'Plesiosaurus'], rar: 'epic', kind: 'carn', diet: ['fish'], biome: 'lagoon', social: 'pair', size: 4, fence: 3, body: 'neck_swim', sea: 1, col: [0x6cb8a8, 0x2e6c68, 0xe8f4dc, 0xd8a030], hatchMin: 18, eggDays: 5, price: 11000, fact: ['A long neck and four flippers, like wings under water.', 'Lång hals och fyra fenor, som vingar under vattnet.'] },
  mosa: { n: ['Mosasaurus', 'Mosasaurus'], rar: 'legendary', kind: 'carn', diet: ['fish', 'meat'], biome: 'lagoon', social: 'solo', size: 5, fence: 3, body: 'croc_swim', sea: 1, col: [0x4e6e86, 0x22344a, 0xd8d0c0, 0xc8503e], hatchMin: 30, eggDays: 6, price: 27000, fact: ['The biggest hunter in the sea, longer than a bus.', 'Havets största jägare, längre än en buss.'] },
  // specialarter (bara från händelser)
  frost: { n: ['Frost Raptor', 'Snöraptor'], rar: 'epic', kind: 'carn', diet: ['fish', 'meat'], biome: 'cliffs', social: 'pack', size: 2, fence: 3, body: 'raptor', col: [0xb8d8ff, 0x3d6cb8, 0xfff8ec, 0xa8e4f0], hatchMin: 12, eggDays: 5, price: 12000, event: 'vinter', fact: ['Found only in winter. Its feathers sparkle like frost.', 'Finns bara på vintern. Fjädrarna glittrar som rimfrost.'] },
  ember: { n: ['Ember Crest', 'Glödkam'], rar: 'legendary', kind: 'carn', diet: ['meat'], biome: 'desert', social: 'solo', size: 3, fence: 3, body: 'crest_biped', col: [0x8c2636, 0x52301e, 0xf6d050, 0xff9a84], hatchMin: 24, eggDays: 6, price: 26000, event: 'eld', fact: ['Its crest glows like embers at night.', 'Kammen glöder som glöd på natten.'] },
};
export const SPECIES_IDS = Object.keys(SPECIES);
export const NORMAL_SPECIES = SPECIES_IDS.filter((k) => !SPECIES[k].event);

// ---------- mutationer (mutantägg) ----------
// chans = när ett mutantägg kläcks (resten blir vanlig färg). appeal = gånger mer dragningskraft.
export const MUTATIONS = {
  albino: { n: ['Albino', 'Albino'], chance: 0.35, appeal: 1.5, col: '#fff8ec' },
  gold: { n: ['Golden', 'Guld'], chance: 0.2, appeal: 2.5, col: '#f6d050' },
  neon: { n: ['Neon', 'Neon'], chance: 0.2, appeal: 2, col: '#6cff9a' },
  crystal: { n: ['Crystal', 'Kristall'], chance: 0.15, appeal: 3, col: '#a8e4f0' },
  shadow: { n: ['Shadow', 'Skugga'], chance: 0.1, appeal: 3.5, col: '#52307c' },
  frost: { n: ['Frost', 'Frost'], chance: 0, appeal: 3, col: '#8ad8f8', event: 'vinter' },   // bara ur vinterägget
};
export const MUT_IDS = Object.keys(MUTATIONS).filter((k) => !MUTATIONS[k].event);

// ---------- ägg ----------
// species: ett visst ägg · mystery: slumpad art bland upplåsta nivåer (odds i RARITY) · mutant: som mystery men
// alltid mutation om det kläcks. Priser i bärnsten (amber) i äggbutiken.
export const EGG_SHOP = {
  mystery: { n: ['Mystery Egg', 'Mysterieägg'], amber: 30 },
  mutant: { n: ['Mutant Egg', 'Mutantägg'], amber: 90 },
  winter: { n: ['Winter Egg', 'Vinterägg'], amber: 60, event: 'vinter' },   // vinterparken: alltid frost, ibland en snöraptor
  fire: { n: ['Fire Egg', 'Eldägg'], amber: 80, event: 'eld' },   // Vulkanveckan: sällsynt eller bättre, ibland Glödkam
};
export const BOK_BARNSTEN = 25;   // Dinoboken: bärnsten för var femte art
export const EMBER_CHANCE = 0.25;   // andel Glödkam ur eldägget (kräver stålstängsel)
export const WINTER_RAPTOR = 0.2;   // andel snöraptorer ur vinterägget (kräver stålstängsel, annars frost)

// ---------- staket ----------
export const FENCES = {
  1: { n: ['Wooden fence', 'Trästaket'], cost: 12, need: 0 },
  2: { n: ['Stone wall', 'Stenmur'], cost: 30, need: 'r_stone' },
  3: { n: ['Steel fence', 'Stålstängsel'], cost: 70, need: 'r_steel' },
};

// ---------- byggnader och föremål ----------
// fw×fh rutor. cat: path | enc (bara i inhägnad) | shop | need | deco | core. sell = vad gästen köper (pris i mynt).
// need: forskning som krävs. lvl: parknivå som krävs.
export const BUILD = {
  path: { n: ['Path', 'Väg'], cat: 'path', cost: 5, fw: 1, fh: 1, icon: 'path' },
  enclosure: { n: ['Enclosure', 'Inhägnad'], cat: 'enc0', cost: 0, icon: 'fence' },
  // i inhägnaden
  trough: { n: ['Feeder', 'Foderbord'], cat: 'enc', cost: 80, fw: 1, fh: 1, icon: 'trough' },
  nest: { n: ['Nest', 'Bo'], cat: 'enc', cost: 150, fw: 1, fh: 1, icon: 'nest', lvl: 3 },
  tree_oak: { n: ['Tree', 'Lövträd'], cat: 'enc', cost: 40, fw: 1, fh: 1, icon: 'tree' },
  tree_conifer: { n: ['Conifer', 'Barrträd'], cat: 'enc', cost: 40, fw: 1, fh: 1, icon: 'tree_conifer' },
  tree_palm: { n: ['Palm', 'Palm'], cat: 'enc', cost: 50, fw: 1, fh: 1, icon: 'tree_palm' },
  fern: { n: ['Fern', 'Ormbunke'], cat: 'enc', cost: 15, fw: 1, fh: 1, icon: 'fern' },
  bush: { n: ['Bush', 'Buske'], cat: 'enc', cost: 15, fw: 1, fh: 1, icon: 'bush' },
  rock_small: { n: ['Stone', 'Sten'], cat: 'enc', cost: 15, fw: 1, fh: 1, icon: 'rock' },
  rock_big: { n: ['Boulder', 'Klippblock'], cat: 'enc', cost: 60, fw: 2, fh: 2, icon: 'rock_big' },
  cactus: { n: ['Cactus', 'Kaktus'], cat: 'enc', cost: 20, fw: 1, fh: 1, icon: 'cactus', lvl: 4 },
  // butiker
  kiosk_snack: { n: ['Fossil Fries', 'Fossilpommes'], cat: 'shop', cost: 400, fw: 2, fh: 2, icon: 'kiosk', sell: 'food', price: 8, need: 0 },
  kiosk_drink: { n: ['Lava Soda', 'Lavaläsk'], cat: 'shop', cost: 350, fw: 2, fh: 2, icon: 'drink', sell: 'drink', price: 6, lvl: 2 },
  kiosk_ice: { n: ['Ice Age Ice Cream', 'Istidsglass'], cat: 'shop', cost: 600, fw: 2, fh: 2, icon: 'icecream', sell: 'fun', price: 10, need: 'r_ice' },
  kiosk_gift: { n: ['Dino Gifts', 'Dinosouvenirer'], cat: 'shop', cost: 900, fw: 2, fh: 2, icon: 'gift_shop', sell: 'gift', price: 25, need: 'r_gift' },
  kiosk_xmas: { n: ['Winter Market', 'Julmarknad'], cat: 'shop', cost: 500, fw: 2, fh: 2, icon: 'xmas', sell: 'drink', price: 9, event: 'vinter' },   // varm choklad, byggs bara på vintern
  // gästernas behov
  bin: { n: ['Bin', 'Soptunna'], cat: 'need', cost: 30, fw: 1, fh: 1, icon: 'bin' },
  bench: { n: ['Bench', 'Bänk'], cat: 'need', cost: 40, fw: 1, fh: 1, icon: 'bench' },
  bench_roof: { n: ['Covered bench', 'Bänk med tak'], cat: 'need', cost: 90, fw: 1, fh: 1, icon: 'bench_roof', lvl: 2 },   // regnskuren: två gäster håller sig torra
  toilet: { n: ['Toilets', 'Toaletter'], cat: 'need', cost: 500, fw: 2, fh: 2, icon: 'toilet', lvl: 2 },
  lamp: { n: ['Lamp', 'Lykta'], cat: 'deco', cost: 25, fw: 1, fh: 1, icon: 'lamp' },
  flowers: { n: ['Flowers', 'Blommor'], cat: 'deco', cost: 20, fw: 1, fh: 1, icon: 'flowers' },
  park_tree: { n: ['Park tree', 'Parkträd'], cat: 'deco', cost: 40, fw: 1, fh: 1, icon: 'tree' },
  fountain: { n: ['Fountain', 'Fontän'], cat: 'deco', cost: 800, fw: 2, fh: 2, icon: 'fountain', need: 'r_fountain' },
  statue: { n: ['Dino statue', 'Dinostaty'], cat: 'deco', cost: 1500, fw: 2, fh: 2, icon: 'statue', lvl: 8 },
  // läktaren (rapport 2, r2s5): vid en lagun med havsödlor blir det vattenshow av sig själv, med fler i publiken och dubbel dricks
  stand: { n: ['Grandstand', 'Läktare'], cat: 'need', cost: 1200, fw: 3, fh: 2, icon: 'stand', need: 'r_lagoon' },
  // safarijeepen (rapportens del 31): stationen säljer biljetter, jeepen kör gästerna längs vägarna förbi inhägnaderna
  safari: { n: ['Safari jeep', 'Safarijeep'], cat: 'shop', cost: 3000, fw: 3, fh: 2, icon: 'jeep', lvl: 10, sell: 'ride', price: 20 },
  // Dinobokens belöning: alla fem mutationer av en art ger en guldstaty (byst av arten) att ställa ut gratis
  statue_gold: { n: ['Gold statue', 'Guldstaty'], cat: 'deco', cost: 0, fw: 2, fh: 2, icon: 'statue', reward: true },
  // parkens kärna (finns från början, kan inte rivas)
  gate: { n: ['Entrance', 'Entré'], cat: 'core', cost: 0, fw: 3, fh: 2, icon: 'gate' },
  hatchery: { n: ['Hatchery', 'Kläckeri'], cat: 'core', cost: 0, fw: 3, fh: 2, icon: 'hatchery' },
  lab: { n: ['Research lab', 'Forskningslabb'], cat: 'core', cost: 1200, fw: 3, fh: 2, icon: 'lab', lvl: 2 },
  staff_hut: { n: ['Staff hut', 'Personalstuga'], cat: 'core', cost: 700, fw: 2, fh: 2, icon: 'staff', lvl: 3 },
};
export const BUILD_TABS = [
  { id: 'path', n: ['Paths', 'Vägar'], icon: 'path', keys: ['path'] },
  { id: 'enc', n: ['Enclosures', 'Inhägnader'], icon: 'fence', keys: ['enclosure', 'trough', 'nest', 'tree_oak', 'tree_conifer', 'tree_palm', 'fern', 'bush', 'rock_small', 'rock_big', 'cactus'] },
  { id: 'shop', n: ['Shops', 'Butiker'], icon: 'kiosk', keys: ['kiosk_xmas', 'kiosk_snack', 'kiosk_drink', 'kiosk_ice', 'kiosk_gift', 'safari'] },
  { id: 'need', n: ['Guests', 'Gäster'], icon: 'bench', keys: ['bin', 'bench', 'bench_roof', 'toilet', 'lamp', 'flowers', 'park_tree', 'fountain', 'statue', 'stand', 'statue_gold'] },
  { id: 'core', n: ['Park', 'Parken'], icon: 'lab', keys: ['lab', 'staff_hut'] },
];

// ---------- personal ----------
export const STAFF = {
  keeper: { n: ['Keeper', 'Djurskötare'], wage: 30, icon: 'keeper', desc: ['Refills the feeders with the right food.', 'Fyller foderborden med rätt mat.'] },
  janitor: { n: ['Janitor', 'Städare'], wage: 20, icon: 'janitor', desc: ['Picks up litter and empties the bins.', 'Plockar skräp och tömmer soptunnorna.'] },
  scientist: { n: ['Scientist', 'Forskare'], wage: 45, icon: 'scientist', desc: ['Gives more research points in the lab.', 'Ger fler forskningspoäng i labbet.'] },
  // nattvakten (rapport 2, r2s3): parken tjänar längre medan man är borta, 4 h med en och 8 h med två
  guard: { n: ['Night guard', 'Nattvakt'], wage: 35, icon: 'guard', desc: ['The park earns for 4 h while you are away, 8 h with two.', 'Parken tjänar i 4 h när du är borta, 8 h med två.'] },
};

// ---------- forskning ----------
// rp = forskningspoäng. lvl = parknivå som krävs. egg: ger ett ägg av arten när det är klart. unlock: låser upp något.
export const RESEARCH = [
  { id: 'd_psitta', n: ['Psittacosaurus DNA', 'DNA: Psittacosaurus'], rp: 40, lvl: 2, egg: 'psitta' },
  { id: 'd_galli', n: ['Gallimimus DNA', 'DNA: Gallimimus'], rp: 60, lvl: 2, egg: 'galli' },
  { id: 'r_stone', n: ['Stone walls', 'Stenmurar'], rp: 80, lvl: 3, unlock: ['Stronger fences for medium dinosaurs', 'Starkare staket för mellanstora dinosaurier'] },
  { id: 'd_stego', n: ['Stegosaurus DNA', 'DNA: Stegosaurus'], rp: 120, lvl: 4, egg: 'stego', need: 'r_stone' },
  { id: 'r_ice', n: ['Ice cream recipe', 'Glassrecept'], rp: 90, lvl: 4, unlock: ['Ice Age Ice Cream kiosk', 'Kiosken Istidsglass'] },
  { id: 'd_para', n: ['Parasaurolophus DNA', 'DNA: Parasaurolophus'], rp: 150, lvl: 5, egg: 'para', need: 'r_stone' },
  { id: 'r_incub', n: ['Second incubator', 'Andra kläckaren'], rp: 160, lvl: 5, unlock: ['+1 incubator in the hatchery', '+1 kläckare i kläckeriet'] },
  { id: 'd_anky', n: ['Ankylosaurus DNA', 'DNA: Ankylosaurus'], rp: 180, lvl: 6, egg: 'anky', need: 'r_stone' },
  { id: 'd_dilo', n: ['Dilophosaurus DNA', 'DNA: Dilophosaurus'], rp: 200, lvl: 6, egg: 'dilo', need: 'r_stone' },
  { id: 'r_gift', n: ['Souvenir shop', 'Souvenirbutik'], rp: 220, lvl: 7, unlock: ['Dino Gifts shop', 'Butiken Dinosouvenirer'] },
  { id: 'r_steel', n: ['Steel fences', 'Stålstängsel'], rp: 260, lvl: 8, unlock: ['Fences for big and dangerous dinosaurs', 'Staket för stora och farliga dinosaurier'] },
  { id: 'd_trike', n: ['Triceratops DNA', 'DNA: Triceratops'], rp: 320, lvl: 9, egg: 'trike' },
  { id: 'd_pachy', n: ['Pachycephalosaurus DNA', 'DNA: Pachycephalosaurus'], rp: 340, lvl: 9, egg: 'pachy' },
  { id: 'r_mutant', n: ['Mutation lab', 'Mutationslabb'], rp: 400, lvl: 10, unlock: ['Mutant eggs in the egg shop, and a mutation chance for nest eggs', 'Mutantägg i äggbutiken och chans till mutation i boäggen'] },
  { id: 'd_raptor', n: ['Velociraptor DNA', 'DNA: Velociraptor'], rp: 420, lvl: 11, egg: 'raptor', need: 'r_steel' },
  { id: 'd_ptera', n: ['Pteranodon DNA', 'DNA: Pteranodon'], rp: 440, lvl: 11, egg: 'ptera', need: 'r_steel' },
  { id: 'r_fountain', n: ['Fountains', 'Fontäner'], rp: 300, lvl: 10, unlock: ['The fountain makes guests happy', 'Fontänen gör gästerna glada'] },
  { id: 'r_mutavel', n: ['Mutant breeding', 'Mutantavel'], rp: 500, lvl: 12, need: 'r_mutant', unlock: ['Mutant parents give mutant eggs more often – often in their own colour', 'Mutanta föräldrar ger oftare mutantägg – ofta i sin egen färg'] },
  { id: 'r_incub2', n: ['Third incubator', 'Tredje kläckaren'], rp: 600, lvl: 12, unlock: ['+1 incubator in the hatchery', '+1 kläckare i kläckeriet'], need: 'r_incub' },
  { id: 'r_lagoon', n: ['Lagoon', 'Lagunen'], rp: 550, lvl: 12, unlock: ['Sea reptiles: fill an enclosure with water. The grandstand gives water shows.', 'Havsödlor: fyll en inhägnad med vatten. Läktaren ger vattenshower.'] },
  { id: 'd_ichthyo', n: ['Ichthyosaurus DNA', 'DNA: Ichthyosaurus'], rp: 480, lvl: 12, egg: 'ichthyo', need: 'r_lagoon' },
  { id: 'd_brachio', n: ['Brachiosaurus DNA', 'DNA: Brachiosaurus'], rp: 800, lvl: 14, egg: 'brachio', need: 'r_steel' },
  { id: 'd_allo', n: ['Allosaurus DNA', 'DNA: Allosaurus'], rp: 850, lvl: 15, egg: 'allo', need: 'r_steel' },
  { id: 'd_plesio', n: ['Plesiosaurus DNA', 'DNA: Plesiosaurus'], rp: 900, lvl: 15, egg: 'plesio', need: 'r_lagoon' },
  { id: 'd_spino', n: ['Spinosaurus DNA', 'DNA: Spinosaurus'], rp: 900, lvl: 16, egg: 'spino', need: 'r_steel' },
  { id: 'd_therizino', n: ['Therizinosaurus DNA', 'DNA: Therizinosaurus'], rp: 1400, lvl: 19, egg: 'therizino', need: 'r_steel' },
  { id: 'd_mosa', n: ['Mosasaurus DNA', 'DNA: Mosasaurus'], rp: 1800, lvl: 20, egg: 'mosa', need: 'r_lagoon' },
  { id: 'd_quetzal', n: ['Quetzalcoatlus DNA', 'DNA: Quetzalcoatlus'], rp: 1500, lvl: 21, egg: 'quetzal', need: 'r_steel' },
  { id: 'd_rex', n: ['Tyrannosaurus DNA', 'DNA: Tyrannosaurus'], rp: 2000, lvl: 23, egg: 'rex', need: 'r_steel' },
];

// ---------- parknivåer ----------
// xp till nästa nivå. Nivån höjer också hur många gäster som kommer och hur mycket mark som går att köpa.
export const MAX_LEVEL = 25;
// nivå 12–18 kräver mindre än förut (24 dec 2026): annars gick det två dagar mellan nivåerna runt dag 14 utan något nytt. Aldrig mer än förut.
export const xpFor = (lvl) => Math.round(lvl > 11 && lvl < 19 ? 2466 + 235 * (lvl - 11) : 60 * Math.pow(lvl, 1.55));
// vad varje nivå låser upp (visas i «Nästa mål» och i progressionen)
export function unlocksAt(lvl) {
  const out = [];
  for (const [k, b] of Object.entries(BUILD)) if (b.lvl === lvl) out.push({ t: 'build', k });
  for (const r of RESEARCH) if (r.lvl === lvl) out.push({ t: 'research', k: r.id });
  if (lvl % 3 === 0) out.push({ t: 'land' });
  return out;
}

// ---------- mål (guide efter guiden; ett åt gången, alltid synligt) ----------
// test(s) läser sparfilen. reward: mynt, bärnsten, ägg.
export const GOALS = [
  { id: 'g_enc', n: ['Build an enclosure', 'Bygg en inhägnad'], test: (s) => s.encs.length >= 1, reward: { cash: 300 } },
  { id: 'g_hatch', n: ['Hatch your first egg', 'Kläck ditt första ägg'], test: (s) => s.stats.hatched >= 1, reward: { cash: 300, amber: 10 } },
  { id: 'g_feed', n: ['Find the right food for a dinosaur', 'Hitta rätt mat åt en dinosaurie'], test: (s) => Object.keys(s.dietKnown).length >= 1, reward: { cash: 300 } },
  { id: 'g_kiosk', n: ['Build a food kiosk', 'Bygg en matkiosk'], test: (s) => s.objs.some((o) => o.k === 'kiosk_snack'), reward: { cash: 400 } },
  { id: 'g_bin', n: ['Place 3 bins', 'Ställ ut 3 soptunnor'], test: (s) => s.objs.filter((o) => o.k === 'bin').length >= 3, prog: (s) => [s.objs.filter((o) => o.k === 'bin').length, 3], reward: { cash: 200 } },
  { id: 'g_guests', n: ['Have 15 guests in the park', 'Ha 15 gäster i parken'], test: (s) => (s.stats.guestsNow || 0) >= 15, prog: (s) => [s.stats.guestsNow || 0, 15], reward: { cash: 500, amber: 10 } },
  { id: 'g_two', n: ['Own 2 different species', 'Ha 2 olika arter'], test: (s) => new Set(s.dinos.map((d) => d.sp)).size >= 2, prog: (s) => [new Set(s.dinos.map((d) => d.sp)).size, 2], reward: { cash: 600 } },
  { id: 'g_lab', n: ['Build the research lab', 'Bygg forskningslabbet'], test: (s) => s.objs.some((o) => o.k === 'lab'), reward: { cash: 500 } },
  { id: 'g_research', n: ['Research new DNA', 'Forska fram nytt DNA'], test: (s) => s.research.done.some((r) => r.startsWith('d_')), reward: { amber: 15 } },
  { id: 'g_nest', n: ['Get an egg from a nest', 'Få ett ägg från ett bo'], test: (s) => s.stats.nestEggs >= 1, reward: { cash: 800, amber: 10 } },
  { id: 'g_staff', n: ['Hire a keeper', 'Anställ en djurskötare'], test: (s) => s.staff.some((p) => p.role === 'keeper'), reward: { cash: 500 } },
  { id: 'g_uncommon', n: ['Hatch an uncommon dinosaur', 'Kläck en ovanlig dinosaurie'], test: (s) => s.dinos.some((d) => RARITY[SPECIES[d.sp].rar].ord >= 1), reward: { amber: 20 } },
  { id: 'g_guests50', n: ['Have 50 guests in the park', 'Ha 50 gäster i parken'], test: (s) => (s.stats.guestsNow || 0) >= 50, prog: (s) => [s.stats.guestsNow || 0, 50], reward: { cash: 2000 } },
  { id: 'g_rating4', n: ['Reach a 4-star park', 'Nå fyra stjärnor'], test: (s) => (s.stats.rating || 0) >= 4, prog: (s) => [Math.floor(s.stats.rating || 0), 4], reward: { amber: 25 } },
  { id: 'g_mutant', n: ['Hatch a mutant', 'Kläck en mutant'], test: (s) => s.dinos.some((d) => d.mut), reward: { amber: 40 } },
  { id: 'g_rare', n: ['Hatch a rare dinosaur', 'Kläck en sällsynt dinosaurie'], test: (s) => s.dinos.some((d) => RARITY[SPECIES[d.sp].rar].ord >= 2), reward: { amber: 30 } },
  { id: 'g_epic', n: ['Hatch an epic dinosaur', 'Kläck en episk dinosaurie'], test: (s) => s.dinos.some((d) => RARITY[SPECIES[d.sp].rar].ord >= 3), reward: { amber: 50 } },
  { id: 'g_legend', n: ['Hatch a legendary dinosaur', 'Kläck en legendarisk dinosaurie'], test: (s) => s.dinos.some((d) => RARITY[SPECIES[d.sp].rar].ord >= 4), reward: { amber: 100 } },
  // nya mål läggs alltid sist (sparfilen räknar målen med index)
  { id: 'g_lagoon', n: ['Get a sea reptile in a lagoon', 'Skaffa en havsödla i en lagun'], test: (s) => s.dinos.some((d) => d.enc && SPECIES[d.sp].sea), reward: { amber: 40 } },
];

// ---------- dagens belöning (sju kort) ----------
export const DAILY = [
  { cash: 300 }, { cash: 500 }, { amber: 10 }, { cash: 800 }, { egg: 'mystery' }, { cash: 1500, amber: 15 }, { egg: 'mystery', amber: 30 },
];

// ---------- kartan ----------
export const MAP_W = 48, MAP_H = 36;     // rutor (8 × 6 markbitar om 6 × 6)
export const START_LAND = { x: 12, y: 6, w: 24, h: 24 };   // köpt mark från början (4 × 4 markbitar)
export const LAND_PLOT = 6;              // marken köps i bitar om 6×6 rutor
export const landCost = (n) => Math.round(1500 * Math.pow(1.28, n));
