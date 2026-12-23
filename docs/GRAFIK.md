# Grafiken i Dino Zoo Tycoon: gränssnittet mellan ritmodulerna och motorn

All grafik ritas i kod i **Drömgården-stilen**. Läs `D:\GamesProjects\grafikstilar\dromgarden\README.md` och titta på
bilderna i `D:\GamesProjects\grafikstilar\dromgarden\bilder\` innan du ritar. Förlagor att läsa (inte kopiera rakt av,
utom där det står): `D:\GamesProjects\dromgarden-app\src\djur.js`, `figur.js`, `ark\mark.js`, `ark\natur.js`,
`ark\byggnader.js` och `ark\ui.js`.

## Filerna efter omritningen (23 dec 2026)
- `js/art/form.js`: formmotorn (volymer med ljus uppifrån vänster: `ell`, `cap`, `kedja`, `tube`, `poly`, `rect`). `bake()` och sedan `P.kontur()`.
- `js/art/dinos.js`: dinosaurierna och äggen. `T` = mått per kroppsform, `DRAG` = artens drag, `MONSTER` = mönster, `MUT` = mutationer.
- `js/art/mark.js`, `bygg.js`, `folk.js`: mark och staket, byggnader och natur, människor. `world.js` skickar bara vidare deras funktioner.
- `js/art/ikoner.js`: ikonerna (`IKON`), loggan (`ritaLogga`) och appikonen (`ritaIkon`). `ui.js` har panelerna, bubblorna och typsnittet.
- Måtten står i `DINO_META`, `OBJ_META` och `PERSON` (18×25, fötterna på rad 23). De gäller före måtten längre ner i den här filen.
- Före- och efter-bilder: `node tools/omritning.mjs efter`, tornsidan: `python tools/omritning-sida.py`.

## Gemensamt
- Ritverktyget är `js/art/kit.js` (ES-modul): `Pix(w,h)`, `PAL`, `mul`, `mix`, `hash`, `rng`, `bayer`, `css`,
  `cached(key, make)` och `flipX(canvas)`. Rita i en `Pix`, sedan `P.kontur()` och `P.canvas()`.
- **1 bildpunkt i Pix = 1 spelpixel.** Motorn ritar allt med samma heltalsskala. Förstora aldrig själv och skala
  aldrig ner. En ruta är **16×16** bildpunkter.
- Varje funktion cachar sin canvas med `cached('nyckel', () => …)` och returnerar alltid samma canvas för samma indata.
- Inga bildfiler, inga nätanrop, ingen text i grafiken (texten ritas av typsnittet). Inga varumärken: ingen
  Jurassic-logga, inga riktiga företag.
- Ljuset kommer uppifrån vänster. Konturen är sel-out (`P.kontur()`), aldrig svart. Allt som står på marken har en
  markskugga (`P.skugga`), utom marken själv.
- Modulerna importerar bara `./kit.js` (och data från `../data.js` där det behövs). De får inte röra något annat i `js/`.
- Varje modul har en provsida `tools/prov/<modul>.html` som ritar ALLT modulen kan rita, förstorat ×3 med
  `image-rendering: pixelated` på mörk och ljus bakgrund. Bild: `node tools/art-shot.mjs tools/prov/<modul>.html shots/prov-<modul>.png`.
  Titta på bilden med Read och jämför med Drömgårdens bilder innan du säger att du är klar.

## A. `js/art/dinos.js` – dinosaurierna och äggen
```js
export const DINO_META;            // { [art]: { w, h, footY, babyW, babyH, babyFootY } } i bildpunkter
export const ANIMS;                // { idle: 4, walk: 4, eat: 4, sleep: 2, happy: 4 } – antal rutor per rörelse
export function dinoFrame(art, { baby = false, anim = 'idle', frame = 0, mut = null } = {}); // → canvas, vänd ÅT HÖGER
export function dinoIcon(art, mut = null);       // → 24×24 porträtt (huvud och axlar) för listor och boken
export function eggCanvas(kind, { crack = 0, mut = false } = {}); // → 16×20. kind = art-id, 'mystery' eller 'mutant'
export function eggBig(kind, { crack = 0, mut = false } = {});    // → 32×40 för kläckningen (ritas om i större storlek, INTE förstorat)
export function shellBits(kind);                 // → [canvas, …] 4–6 små skalbitar som flyger iväg när ägget spricker
```
- Arterna står i `js/data.js` (`SPECIES`): `body` säger kroppsformen och `col` = [bas, mörk, ljus/mage, detalj].
  Gör en rampfunktion som tar fram 4–5 toner ur basfärgen. Kroppsformerna: `tiny_biped`, `frill_quad`, `ostrich`,
  `beak_small`, `plates`, `duckbill`, `crest_biped`, `armor`, `horns`, `raptor`, `flyer`, `dome`, `longneck`, `sail`,
  `big_biped`, `rex`, `claws`, `giant_flyer`. Varje art ska kännas igen på siluetten.
- **Storlek** efter `size` 1–5 i data.js: ungefär 1 = 14×11, 2 = 22×16, 3 = 30×22, 4 = 38×28 och 5 = 48–56×40–48
  (Brachiosaurus får vara 56 hög med halsen). Ungen (`baby`) ritas för sig, ungefär 55 % av storleken: stort huvud,
  stora ögon, korta ben. Den ska inte vara den vuxna nedskalad.
- **Vy:** snett ovanifrån från sidan, som Drömgårdens djur. Vänd åt höger, och motorn speglar åt vänster med `flipX`.
- **Rörelser:**
  - `idle`: andas eller blinkar, svansen vippar.
  - `walk`: benen växlar och kroppen guppar 1 bildpunkt.
  - `eat`: huvudet ner mot marken.
  - `sleep`: liggande med ögonen stängda.
  - `happy`: litet hopp eller vift.
  - Flygödlorna står på marken med vingarna ihopvikta i idle och eat och flaxar i walk och happy.
- **Mutationer** (`mut`: `albino`, `gold`, `neon`, `crystal`, `shadow`): byt rampen.
  - albino: gräddvit med rosa ögon.
  - gold: guld med glänsande ljuspunkter.
  - neon: klargrön/turkos med ljusa ränder.
  - crystal: isblå, halvgenomskinlig känsla med vita facettglimtar.
  - shadow: djuplila/svart-lila med lysande ögon.

  Mutanten ska synas på håll. Konturen följer sel-out som vanligt.
- **Ägg:** fläckigt ägg i artens färger. `mystery` är gräddvitt med frågetecken-fläckar i flera färger och `mutant`
  lila-grönt med glödande sprickor. `crack` 0–3 visar allt större sprickor. Markskugga under.

## B. `js/art/world.js` – mark, staket, byggnader, natur och människor
```js
export const TILE = 16;
export function groundTile(kind, x, y, nb);  // → 16×16. kind: grass | path | water | sand | mud | rock | locked
                                             //   nb = { n, e, s, w, ne, nw, se, sw }: grannen har SAMMA kind (kanter för väg/vatten/sand/lera/klippa)
                                             //   x, y = rutans plats (för variant via hash). locked = mark som inte är köpt (tät skog/sly, mörkare)
export function fenceTile(level, mask, gate = false); // → 16×24 (sticker upp 8 över rutan). level 1 trä, 2 sten, 3 stål (med varningsgul topp).
                                             //   mask = { n, e, s, w } – grannrutan är också staket. gate = en grind (dörr) i staketet.
export const OBJ_META;                       // { [nyckel]: { w, h, fw, fh } } bild i bildpunkter, fotavtryck i rutor
export function objCanvas(key, { frame = 0 } = {}); // → canvas. Foten står i nederkanten, och fotavtrycket fw×fh rutor ligger nederst i bilden.
export function person(look, dir, anim, frame); // → canvas ca 12×22. dir 0 ner, 1 upp, 2 vänster, 3 höger. anim: idle | walk | sit | eat | cheer
export function randomLook(seed);            // → look-objekt (hy, hår, kläder, hatt, barn/vuxen)
export function staffLook(role);             // → look för keeper (grön overall, keps), janitor (blå, kvast), scientist (vit rock, glasögon)
export function litter(kind);                // → 6×6 skräp på marken (kind 0–3: papper, burk, glasspinne, påse)
```
- **Objekten** (nycklarna i `BUILD` i `js/data.js` plus några till):
  - natur: `tree_oak`, `tree_conifer`, `tree_palm`, `park_tree`, `fern`, `bush`, `rock_small`, `rock_big` (2×2), `cactus`, `flowers`
  - inhägnaden: `trough` (foderbord, `frame` 0 tomt, 1 halvfullt, 2 fullt), `nest` (bo av kvistar, `frame` 0 tomt, 1 med ägg)
  - butiker 2×2: `kiosk_snack` (pommes), `kiosk_drink` (läsk med lavamotiv), `kiosk_ice` (glass), `kiosk_gift` (souvenirer med en liten dinosaurie-docka)
  - för gästerna: `bin`, `bench`, `toilet` (2×2), `lamp`, `fountain` (2×2, `frame` 0–3 vatten), `statue` (2×2, dinostaty i sten)
  - kärnan, 3×2 eller 2×2: `gate` (entréportal med valv), `hatchery` (kläckeri med glastak och värmelampa), `lab` (labb med parabol och kolvar), `staff_hut`
  - Butikerna har en lucka och en skylt med en bild (pommes, flaska, glass, dino). Skylten har ingen text.
  - Gärna 2–4 rutor animation där det passar: fontänen, kläckeriets lampa, labbets blink.
- **Människor:** gäster i olika åldrar och kläder, 4 riktningar. Det går bra att utgå från Drömgårdens `figur.js`
  (den får kopieras enligt stilguiden), men gör dem mindre (cirka 11 bred och 22 hög) så att dinosaurierna känns stora.
- Marken har ingen kontur. Gräs i 4 varianter. Vägen är grus i jordtoner med mörk kant mot gräset, vattnet blått med
  vågstreck och strandkant, och leran mörkbrun och fuktig.

## C. `js/art/ui.js` – menyer, ikoner, typsnitt, logga, appikon
```js
export function panel(name);       // → { img, slice } 9-delade bilder: panel (pergament), panel_dark (mörkt trä), band (trä-band för rubriker),
                                   //   btn_green, btn_green_down, btn_yellow, btn_yellow_down, btn_red, btn_red_down, btn_blue, btn_blue_down,
                                   //   tab, tab_on, slot (insänkt ruta i pergament), tooltip (gräddvit pratbubbla), bar_bg
export function icon(name);        // → 16×16 ikon (sel-out) – se listan nedan
export function emote(name);       // → 11×11 pratbubbla: heart, angry, fear, zzz, hungry, happy, sad, trash, toilet, money, question, exclaim, music, egg
export const FONT;                 // { small, big } eget pixeltypsnitt, se nedan
export function textW(s, big);    // bredd i bildpunkter
export function drawText(ctx, s, x, y, { color, big, shadow });   // y = versalhöjdens överkant. Cachar per sträng och färg.
export function logo();            // → «DINO ZOO TYCOON» som pixelbokstäver, cirka 180×56, med en dinosaurie som kikar fram
export function appIcon();         // → 1024×1024 RGB utan alfa: rita i 64×64 bildpunkter och förstora ×16 (heltal). Ett ägg som spricker och en glad dinosaurieunge, varm bakgrund
```
- **Ikonerna (minst):** coin, amber, egg, dino, build, path, fence, trough, nest, tree, tree_conifer, tree_palm, fern,
  bush, rock, rock_big, cactus, flowers, kiosk, drink, icecream, gift_shop, bin, bench, toilet, lamp, fountain, statue,
  gate, hatchery, lab, staff, keeper, janitor, scientist, food_fern, food_fruit, food_meat, food_fish, food_bugs,
  ter_grass, ter_sand, ter_water, ter_mud, ter_rock, research, book, shop, gift, settings, close, star, star_empty,
  heart, guest, trash, play, pause, speed, info, lock, check, arrow_up, arrow_down, arrow_left, arrow_right, hand,
  music, sound, bell, share, more, trophy, map, bulldoze, move, zoom_in, zoom_out, mutant, calendar, fire, crown,
  friends, visit, male, female, dna, hourglass, plus, minus, land, rating, warning, back, menu, cam, flag.
- **Typsnittet:** eget, rundat och lite «dinosaurie-kraftigt».
  - small: versalhöjd 5 och nederstapel 2, för brödtext.
  - big: versalhöjd 7, fetare, för rubriker och knappar.
  - Det måste ha alla tecken för en, sv, de, fr, es, it, pt, nl, nb, da, fi, pl, tr, id och cs: åäöæøéèêëáàâãíìîïóòôõúùûüçñßłńśźżąęčďěňřšťůžğışİ¿¡,
    plus siffror, skiljetecken och `«»“”„‚’…–—·×+%/:()!?€$£`.
  - Glyferna ritas som strängar med # och . (se `js/font-hollowmere-ref.js` för tekniken, men rita egna bokstäver).
  - Okända tecken blir en liten ruta.
- **Stil:** pergament (`#fff4dc`) med 1 bildpunkt mörkbrun kant, ljus överkant och mörk underkant. Hörnen får små
  prydnader i form av en liten fossil-spiral eller ett benknotor-hörn. Band och skyltar är trä från `tra`-rampen.
  Knapparna är rundade plattor med en «läpp», en mörkare underkant på 2 rader som försvinner när man trycker.
  Den gröna knappen är huvudknappen och ser ut som djungelblad. Allt är varmt och utan svart.
