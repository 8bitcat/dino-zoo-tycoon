# Ljud i Dino Zoo Tycoon

Effekterna och musiken är gjorda med vår lokala AI på grafikkortet: **Stable Audio Open 1.0** för effekterna och **ACE-Step v1 3.5B** för musiken. Inget är köpt, stock eller från molnet.

Varje effekt genererades i tre varianter och musiken i två (jingeln tre). Den bästa valdes på mått (ingen tystnad, rätt längd, inga klipp, sömmen i slingan), tystnaden i början togs bort och allt normaliserades till -1,5 dBFS topp. Effekterna är mono AAC (44,1 kHz), musiken stereo AAC 112 kbit/s. Menylåten är lugn bakgrundsmusik (76 bpm, inga trummor) på -20 LUFS. Slingan (`meny`) är klippt där ackorden och takten liknar början och korsövertonad, så den går att loopa.

Filnamnen är desamma som i `SFX`- och `MUSIC`-tabellerna i `js/sound.js` (kläckjingeln `music/klack` spelas som effekten `jingel` efter `hatch`).

## Musik (audio/music/)

| Fil | Längd | Modell | Prompt |
|---|---|---|---|
| music/meny.m4a | 77.4 s (slinga) | ACE-Step v1 3.5B | instrumental, original melody, no vocals, no singing, calm relaxing background music for a cozy pixel art dinosaur park game, soft and warm, gentle dynamics with no loud peaks, smooth and even, lo-fi, high quality, peaceful warm title theme, soft fingerpicked acoustic guitar, mellow rhodes electric piano chords, warm ambient synth pad, gentle and dreamy, no drums, seamless loop, F major, 76 bpm |
| music/dag.m4a | 70.9 s (slinga) | lånad från Pizzerian (pizzeria/dag, ACE-Step) | Spelas tyst (v 0,045, 6 LU under effekterna) tills miljöljuden som Carl valt i stället för en dag-låt kommer. En lugn dag-låt (`tools/ljud/ut/musik/dag_1.wav`) är gjord men används inte. |
| music/klack.m4a | 6.0 s (jingel) | ACE-Step v1 3.5B | instrumental, original melody, no vocals, no singing, calm relaxing background music for a cozy pixel art dinosaur park game, soft and warm, gentle dynamics with no loud peaks, smooth and even, lo-fi, high quality, very short gentle happy jingle, soft marimba and celesta rising arpeggio ending on a warm held major chord, cute and warm, no drums |

## Effekter (audio/sfx/)

| Fil | Längd | Modell | Prompt |
|---|---|---|---|
| sfx/vral.m4a (ny) | 1.50 s | Stable Audio Open 1.0 | A big friendly cartoon dinosaur giving one short majestic roar, deep warm powerful rumble that rises and fades, playful and proud, not scary, video game creature, close up |
| sfx/kvitter.m4a (ny) | 0.60 s | Stable Audio Open 1.0 | A tiny cute baby dinosaur hatchling chirping, two quick high squeaky happy peeps, adorable little bird-like creature, close up |
| sfx/tugg.m4a (ny) | 0.70 s | Stable Audio Open 1.0 | A large gentle animal munching fresh leafy plants, a few soft crunchy chewing bites of leaves and stems, close up foley |
| sfx/agg_knack.m4a (ny) | 0.35 s | Stable Audio Open 1.0 | A single crisp crack of an eggshell, one short sharp delicate crack, close up foley, isolated |
| sfx/klack.m4a (ny) | 2.00 s | Stable Audio Open 1.0 | A large egg hatching: eggshell cracking and breaking apart with crunchy shell pieces, followed by a bright magical sparkling chime reveal with twinkling bells and a soft shimmer, video game, close up |
| sfx/mutant.m4a (ny) | 1.60 s | Stable Audio Open 1.0 | Shimmering magical transformation sound, swirling glassy chimes and a rising mystical synth shimmer with sparkles, otherworldly but friendly and wondrous, video game |
| sfx/plask.m4a (ny) | 0.30 s | Stable Audio Open 1.0 | A small splash of water, something dropping into a pond, short wet splash and droplets, close up foley |
| sfx/staket.m4a (ny) | 0.70 s | Stable Audio Open 1.0 | A wooden mallet hammering a wooden fence post into the ground, two quick solid wooden knocks, close up foley |
| sfx/jubel.m4a (ny) | 1.60 s | Stable Audio Open 1.0 | A small happy crowd of park visitors cheering and clapping briefly, cheerful hooray and applause, families having fun, short |
| sfx/sop.m4a (ny) | 0.25 s | Stable Audio Open 1.0 | Trash dropped into a metal garbage bin, a short rattle of a can and crumpled paper landing, close up foley |
| sfx/klick.m4a | 0.06 s | Stable Audio Open 1.0 | A single soft short wooden tap, a fingertip clicking a small bamboo button, crisp tiny click, close up, isolated |
| sfx/oppna.m4a | 0.09 s | Stable Audio Open 1.0 | A small wooden lid flipped open with a soft hollow bamboo pop and a light leafy whoosh, short, close up foley |
| sfx/fel.m4a | 0.56 s | Stable Audio Open 1.0, två toner (tools/ljud/dz_fel_tva.py) | Friendly video game denial sound meaning not allowed: two quick descending low muted wooden marimba notes, uh-oh, a soft buzzy bonk on the second note, clear and short, isolated — tagningen blev ett knack; spelas två gånger, den andra en kvart lägre («oj-då», Carl 16 dec) |
| sfx/mynt.m4a | 0.58 s | Stable Audio Open 1.0 | A single gold coin dropped onto a small pile of coins, bright metallic clink and short jingle, close up foley |
| sfx/kassa.m4a | 1.20 s | Stable Audio Open 1.0 | An old cash register ringing: a bright bell ding and the drawer sliding open with coins jingling, close up foley |
| sfx/gava.m4a | 1.20 s | Stable Audio Open 1.0 | Short happy reward chime, bright marimba run going up with small bells and a soft sparkle, video game, isolated |
| sfx/niva.m4a | 2.18 s | Stable Audio Open 1.0 | Short triumphant level up fanfare, bright brass and marimba playing a rising happy melody ending on a major chord with a timpani roll, jungle adventure video game |
| sfx/forskning.m4a | 1.09 s | Stable Audio Open 1.0 | Discovery chime, a bright magical glockenspiel and marimba arpeggio going up with a soft shimmer, eureka moment, video game, isolated |
| sfx/bygg.m4a | 0.80 s | Stable Audio Open 1.0 | A hammer nailing wooden planks, two quick solid wooden hammer knocks, building construction, close up foley |
| sfx/stall.m4a | 0.20 s | Stable Audio Open 1.0 | Placing a small wooden object down on a wooden table, one solid satisfying wooden thunk with a tiny rattle, clear placement sound, close up foley, isolated (gjord om 16 dec) |
| sfx/riv.m4a | 0.74 s | Stable Audio Open 1.0 | A small wooden fence structure being knocked down, wooden planks clattering and falling onto the ground, short, close up foley |
| sfx/tick.m4a | 0.08 s | Stable Audio Open 1.0 | A tiny soft wooden tick, a small pebble tapped on a bamboo stick, very short and light, close up, isolated |
| sfx/pip.m4a | 0.90 s | Stable Audio Open 1.0 | A small brass hand bell rung twice, ding ding, clear warm metallic bell tone with a short ring out, a gentle reminder to look, close up, isolated (påminnelseklockan när ett ägg är klart, Carl 16 dec: inte ett fågelpip) |
| sfx/klar.m4a | 1.00 s | Stable Audio Open 1.0 | Short cheerful completion chime, three quick rising marimba and kalimba notes with a soft sparkle, something is ready, video game, isolated |
| sfx/dorr.m4a | 1.00 s | Stable Audio Open 1.0 | A wooden jungle gate swinging open, a short creak of rope and wood and a soft knock as it stops, close up foley |
| sfx/anstall.m4a | 1.20 s | Stable Audio Open 1.0 | A friendly welcome jingle, a quick happy two note whistle and a light hand drum tap, a new park keeper joins the team, video game, isolated |
| sfx/betyg.m4a | 0.84 s | Stable Audio Open 1.0 | A short snare and bongo drum roll building up and ending on one bright cymbal and marimba hit, announcement of results, jungle adventure video game |
| sfx/stjarna.m4a | 0.81 s | Stable Audio Open 1.0 | A bright magical star twinkle, sparkling glockenspiel notes and shimmering chimes rising quickly, reward earned, video game, isolated |

## Så gjordes de

Skripten ligger i `tools/ljud/` (se `tools/ljud/README.md`): `dz_promptar.py` (effekternas promptar), `gen_dz_musik.py` (musiken), `gen_dz_sfx.py` (effekterna), `dz_kedja.sh` (allt på grafikkortet i tur och ordning), `dz_valj.py` (val, kodning, den här filen) och `dz_start.cmd` (jobbet i GPU-kön, `D:\GamesProjects\_lock\KO.md`). De bygger på Jarlings verktyg i `D:\GamesProjects\ai-ljud`.

## Inspelade ljud: dinosaurier och gäster (16 dec)

Carl: «små ljud från dinosaurierna och gästerna». 21 korta klipp ur riktiga fältinspelningar från freesound.org,
bara CC0 (inte AI): `sfx/dino_liten_1–3`, `dino_mellan_1–3`, `dino_stor_1–3` (strutsfåglar, krokodil och kamel, tonhöjden
efter artens storlek), `fnys_1–3` (nosar på fel mat), `gast_skratt_1–3`, `gast_oh_1–3` och `gast_suck_1–3`. Källa, upphov,
avsnitt och tonhöjd per fil: [`tools/ljud/KALLOR-inspelat.md`](../tools/ljud/KALLOR-inspelat.md). Gjorda med
`tools/ljud/dz_inspelat.py` (`fs_hamta.py` kontrollerar licensen på varje ljudsida).
`dz_valj.py readme` skriver om filen ovanför: lägg tillbaka det här avsnittet om du kör den.

## Miljöljud (audio/miljo/)

Parken har djurparksljud i stället för dag-låten. Carl godkände zoo-1 och zoo-kvall-1 den 16 dec («Ja, lägg in»).
zoo-2 och zoo-kvall-2 är inte godkända och ligger inte i appen. Slingan «djurpark» ur ljudbiblioteket ska inte med
(Carls kommentar). Nivån är uppmätt med `tools/ljud/miljo_mix.py`. Inget av ljuden kräver erkännande.

| Fil | När | Källa | Licens |
|---|---|---|---|
| miljo/zoo-1.m4a | parken 06–18 | egen mix av fältinspelningar från freesound.org (Garuda1982, Alcappuccino, espectral m.fl., se `D:\GamesProjects\miljoljud\inspelat\KALLOR-ute.md`), 211 s, -23 LUFS | CC0 1.0 |
| miljo/zoo-kvall-1.m4a | parken 18–06 | egen mix (felix.blume, Garuda1982, Kinoton, craigsmith, TheKingOfGeeks360, Patrick_Corra, se KALLOR-ute.md), 227,5 s | CC0 1.0 |
| miljo/regn_medel.m4a | regnskuren | «Rain_Medium_Fienup_008.wav», Soundopolis – Natures Fury_Rain_01, Sonniss GameAudioGDC 2015 (ljudbiblioteket) | Sonniss GameAudioGDC-licens, royalty-free, inget erkännande |
| miljo/faglar_morgon.m4a | 20 s efter regnskuren | «Bird ambience. Coniferous forest dawn chorus.», SamsterBirdies, freesound.org/s/745273 | CC0 1.0 |
