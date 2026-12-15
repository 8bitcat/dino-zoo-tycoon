# Koppla in samspelet: «Spela ihop» (Pixel Pizza 0.3.0 är förlagan)

Byggt och live i Pixel Pizza den 13 december 2026:
- servern: commits `3a38db1` och `e418642`, driftsatt på pixelpizza.8bitcat.io
- klienten: commit `bec5ba7`, släppt som OTA 0.3.0

Filerna här är kopior av de versionerna. **Ändrar du något i en gemensam fil, gör det här och i alla tre spelen.**

## Vad det gör (Carls önskemål → hur det blev)

| Carl | Så här |
|---|---|
| Kod att slå in eller en inbjudan i spelet | Vänkod med 8 tecken (ABCD-EFGH), «Ange kod» och «Bli vän» på ett öppet ställe. Båda trycker = vänner direkt. |
| Öppna ställen just nu på första sidan | `flerspelare.js`: listan kommer från `/van/lage`. Vänner står först, demovännen står överst. |
| Ikon ovanför en spelare, tryck = bli vän | `drawBadges()` i adaptern: spelarikon + namn, och ett plus om ni inte är vänner. Tryck skickar `fraga`. |
| Besöka och se allt i realtid | Värden skickar läget i 10 Hz. Besökaren ritar bara och simulerar ingenting. |
| Inte gå in om man inte är vänner | En vän går in bakom disken och bakar (rollen `van`). En främling får bara titta in från gästsidan (rollen `gast`) och står vid dörren. |
| Push när en vän går online | `vanner.js` på servern: högst en push per 3 h för varje vän och aldrig 21–08 i mottagarens tid. Push-lovet frågas först när man blir vän. |
| Apple 1.2 | Genererade namn utan fritext («Kim Pesto 42»), blockera, anmäl (sparas och blockerar), dölj (syns bara för vänner) och kontakten hello@8bitcat.io. |
| Granskaren är ensam | Demovännen `DEMO_KOD` står alltid öppen och svarar ja. Besöket körs lokalt: värden är en bot som följer guidens steg. |

## Server (kopiera rakt av)

1. Kopiera de här filerna till `server/src/`:
   - `vanner.js`
   - `rum.js`
   - `apns.js`
   - `texter.js`
   - `minne.js`
   - `demo.js`

   Kopiera de här filerna till `server/`:
   - `test-vanner.mjs`
   - `test-vanner-live.mjs`
   - `test-demo.mjs`
2. `index.js` (se `exempel/index.js`):
   - `import { Vanner } from './demo.js';   // DEMO` och `import { Rum, tillRum } from './rum.js';`
   - Exportera `Vanner` och `Rum`.
   - Skicka `/van/` till `env.VANNER.get(env.VANNER.idFromName('alla')).fetch(req)` och `/rum/` till `tillRum(req, env)`.
   - Skicka **aldrig** `/intern/` vidare.
3. `wrangler.toml` (se `exempel/wrangler.toml`):
   - Bindningarna `VANNER` (klass `Vanner`) och `RUM` (klass `Rum`), och nya migrationer med `new_sqlite_classes`. Ta nästa lediga tagg, eftersom era befintliga migrationer ligger först.
   - `[vars]`:
     - `SPELNAMN`: spelets namn i pusharna
     - `STANDARDNAMN`
     - `DEMO = "1"`
     - `DEMO_KOD`: en egen per spel. Förslag: `BRGRDEMA` och `CAFEDEMA`. Tecknen ska vara ur `KOD_RE`, inga I/O/0/1.
   - Secrets `APNS_KEY` (finns redan om spelet har push) och `TEST_NYCKEL`. `TEAM_ID`, `TOPIC` och `APNS_KEY_ID` som i dag.
4. Testa och driftsätt: `node server/test-vanner.mjs`, `node server/test-demo.mjs`, deploy, och sedan `node server/test-vanner-live.mjs`. Byt adressen överst i livetestet till ert spel.

Anmälningarna läses med `GET https://<spel>.8bitcat.io/van/anmalningar?nyckel=<TEST_NYCKEL>`.

## Klient

1. **`js/vanner.js`**: kopiera rakt av. Klienten är spelneutral.
2. **`js/scenes/flerspelare.js`**: kopiera och anpassa det som hör till ert spel:
   - importerna (`ui.js`, `sound.js`, `i18n.js`, `core/people.js` FIRST_NAMES, `config.js` DEMO_KOD, `state.js` newGame)
   - `ORD` i `genNamn` (ord från ert kök, samma på alla språk)
   - `demoBesok()`, som bygger demons sparfil
   - texterna «pizzerior»/«baka».
3. **`js/config.js`**: lägg till `export const DEMO_KOD = '…'` (samma som i wrangler.toml).
4. **`main.js`**:
   - `import { makeVanner } from './vanner.js'; import { makeFlerspelare } from './scenes/flerspelare.js';`
   - `G.V = makeVanner({ server: SERVER, key: '<spel>.van', lang: () => LANG });`
   - `G.V.narvaro(() => (G.scene?.name === 'day' && !G.scene.besok && G.save ? { stalle: <stegnamn>, steg, dag } : null));`
   - `goto`:
     - lägg till `'flerspelare'`
     - skicka `opts` till `makeDay(G, opts)`
     - sätt inte `G.save.phase` när `opts.besok || opts.demo`
     - kör `prev?.leave?.()` efter bytet
     - kör `G.V?.nu()` när man går in i eller ut ur dagen.
   - `window.__pp` ska ha `ui` (testet klickar på knappar via `ui.all()`).
5. **`notify.js`**:
   - `registration` → `G.V?.token(tok.value)`.
   - `pushNotificationActionPerformed` med `data.typ` `online`/`fraga` → `G.goto('flerspelare')`.
   - `G.pushTill = () => …`: frågar om lov om det inte är gjort, annars skickas pushkoden. Anropas när man blir vän.
6. **Startskärmen**: knappen «Spela ihop» (`G.goto('flerspelare')`).
7. **`day.js`: adaptern.** Se `exempel/day-adapter.js` och krokarna nedan. Mönstret:
   - Värden kör dagen som vanligt.
   - Varje vän är en extra arbetare. `newBaker()` ger en egen gångare.
   - Vännens tryck körs med `withB(b, () => tapAt(x, y))`, som byter in vännens gångare, händer och arbetstimer i dagens variabler. Då fungerar alla era stationsfunktioner oförändrade för två.
   - `hostTick()` packar läget i 10 Hz:
     - gäster (utseendet skickas om var tredje sekund)
     - bänk/häll/ugn
     - pass
     - lager
     - resultat
     - värden
     - vännerna
     - servitören
     - tittare
     - händelser (puffar och ljud)
   - `applySnap()` packar upp läget hos besökaren och glider mot positionerna.
   - Rollen `gast` (främling) får ingen arbetare. Värden ignorerar `tap` från `roll === 'gast'`.

   Krokarna högre upp i `makeDay` (sök på `besok`, `demo`, `gast` och `net` i pizzerians `day.js`):
   - `makeDay(G, opts)`: `besok = opts.besok`, `demo = opts.demo`, `gast = besok || demo`, och `s = besok ? besok.init.save : demo ? demo.save : G.save`.
   - `const play = …` omsluter ljudet och `pops.add` omsluts, så att händelserna följer med till besökarna (`net.on`).
   - `let walker` (inte const), så att `withB` kan byta.
   - Guiden och introduktionen av när `gast`.
   - `finish()` i demo går tillbaka till flerspelarsidan.
   - `tapAt(x, y)` är brutet ur `down()`, och `openMenuCard()` likaså.
   - `draw`: de andra bagarna och tittarna läggs i ritlistan, och `drawBadges()` och `drawVisit()` ritas ovanpå.
   - Allra sist omsluts `api.update`/`down`/`click`/`key` och `api.leave` läggs till.
8. **Engelska**: alla nya texter finns i pizzerians `js/i18n-en.js` under «spela ihop (0.3.0)».
9. **Test**: `exempel/samspel-test.mjs` kör tre webbläsare mot den riktiga servern:
   - A är värd och B är vän.
   - B:s tryck lägger deg och bär pizzan hos A.
   - C är främling, tittar in och får ingen bagare.
   - När A:s dag tar slut kommer B ut.
   - Demot bakar och serverar själv och rör inte sparfilen.
   - Testspelarna tas bort med `/van/glom`.

## Meddelanden i rummet (server ↔ klient)

- **Servern skickar till klienten:**
  - `{t:'hej', kod, vard, alla:[{kod,namn,vard,roll}]}`
  - `{t:'in', kod, namn, roll}`
  - `{t:'ut', kod, namn}`
  - `{t:'stangt'}`
  - Allt som en besökare skickar kommer fram till värden med `fran` och `roll`, som servern sätter själv.
- **Värden skickar till besökarna:**
  - `{t:'init', save}` när någon kommer in
  - `{t:'s', …}` (läget, 10 Hz)
  - `{t:'slut'}` när dagen tar slut
- **Besökaren skickar till värden:** `{t:'tap', x, y}` och `{t:'e'}` (tangenten E/mellanslag).

Formatet på `s` är spelets eget. Pizzerians finns i `hostTick()`.
