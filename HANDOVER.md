# Dino Zoo Tycoon – överlämning (2026-12-15)

Carls idé från Kontrolltornet blev ett eget iOS-spel: en dinosaurie-park i Drömgården-pixelstilen. Spelaren
bygger vägar, inhägnader, kiosker och soptunnor, kläcker ägg (även mutantägg), avlar fram nya ägg, gissar vad
arterna äter och samlar alla 20 arter och 5 mutationer i Dinoboken. Två kan spela ihop, och man kan besöka andras
parker som gäst. Planen står i [PLAN.md](PLAN.md) och alla val i [BESLUT.md](BESLUT.md).

## Läget

| Del | Var | Status |
|---|---|---|
| App Store Connect | «Dino Zoo Tycoon», Apple ID 6846571814, `io.eightbitcat.dinotycoon` | texter på 15 språk, 36 skärmbilder, App Privacy, gratis, inte Kina |
| Köp i appen | `app/tools/asc-iap.mjs` | 7 köp READY_TO_SUBMIT, skickas med 1.0 |
| Bygge | `ios-linux/` (xtool i WSL) | 1.0 (1) VALID, i TestFlight (IN_BETA_TESTING), inskickad till App Review 15 dec (reviewSubmission 83ba48cd-ecc2-44f3-8b77-a9e73b35afa9) med alla 7 köp, AFTER_APPROVAL |
| Självuppdatering | GitHub Pages `8bitcat/dino-zoo-tycoon`, `version.json` | 1.1.8 (17 dec, Dubbel intäkt – del 39, köpet WAITING_FOR_REVIEW). 1.1.7: köpen i rätt ögonblick (36). 1.1.6 (17 dec, köpen i rätt ögonblick – del 36). 1.1.6: parkbild (32). 1.1.5: safarijeep (31). 1.1.4: mutantavel (30). 1.1.3: Dinobokens belöningar (29). 1.1.2: matningsshow (28). 1.1.1: kiosker med nivåer och priser (27). 1.1.0: vinterparken (26), In-App Event inskickat. 1.0.9 samma dag: dagens uppdrag, rymningslarm, mätning (24, 25, 34). 1.0.8: animationer 16–22. 1.0.7 samma dag: spelmoment 8–15: guiden del 2 med foderbord och mat, grindtips, Visa var, paret, välkommen tillbaka). 1.0.6 samma dag: rapportens UX-delar 1–7 + byt staket |
| Server | `server/` → `dinotycoon.8bitcat.io` (Cloudflare) | push (Hub) + Spela ihop (Vanner/Rum) + demovännen DNZDEMAX; test.mjs och test-vanner-live.mjs godkända |
| Statistik | stats8 (`dino-zoo-tycoon`) | i spelet från 1.0 |

## Kommandon

```
node tools/slapp.mjs 1.0.1 "Vad som är nytt"     # ny spelversion till webben och appen (ingen App Store-granskning)
bash tools/server-deploy.sh                       # servern (npm install hängde 15 dec: skriptet lånar Cafe Tycoons wrangler)
PP_PORT=9433 node tools/storebilder.mjs [en|sv] [iphone69|iphone65|ipad]   # butiksbilderna (visningspark.mjs bygger parken)
node tools/spel-prov.mjs ; node tools/samspel-prov.mjs                     # spelar guiden / Spela ihop i Playwright
node tools/ljud-status0-prov.mjs ; node tools/musik-prov.mjs ; node tools/miljo-prov.mjs ; node tools/regn-prov.mjs   # ljudet och regnskuren (guide-prov.mjs och npm test/play-test.mjs är kvarlevor från förlagan)
node tools/i18n-extract.mjs ; node tools/i18n-check.mjs                    # 15 språk: nya texter in, kolla att inget saknas
wsl.exe -d Ubuntu -- bash /mnt/d/GamesProjects/jag-skulle-vilja-gora-ett-dino-zoo-tycoo/ios-linux/bygg.sh dinotycoon <version>
node app/tools/asc-app.mjs koll | skicka         # App Store Connect
```

Pusha alltid som 8bitcat utan att byta gh-konto (slapp.mjs gör det själv):
`T=$(gh auth token --user 8bitcat); git -c credential.helper= -c "credential.helper=!f() { echo username=x-access-token; echo password=$T; }; f" push origin HEAD:main`

## Kvar att göra

0. **Ljudet på iPhone (16 dec):** rättat i `js/sound.js` (50a9e20) och släppt som 1.0.1. 1.0 bygge 1 ligger kvar i
   App Review och uppdaterar sig själv till 1.0.1 vid första starten. Nästa App Store-bygge får rättningen inbakad.
   Prov: `node tools/ljud-status0-prov.mjs`. Lyssna på telefonen (musik + effekter) när 1.0 är ute eller i TestFlight.

1. **Ny, lugn menylåt + 28 egna AI-ljud: KLART 16 dec (job-000138, släppt som självuppdatering «Ny, lugnare
   bakgrundsmusik»).** Menyn är en ny ACE-Step-låt (76 bpm, inga trummor, -20 LUFS). Musiken spelas minst 6 LU under
   effekterna (`node tools/musik-prov.mjs`), och alla 28 effekter och kläckjingeln är egna AI-ljud.
   **Nästa steg (Carl via App Store-läget 16 dec):**
   - **Miljöljud i parken i stället för dag-låten.** Carl valde det på ljudsidan. `audio/music/dag.m4a` är fortfarande
     Pizzerians låt, men på v 0,045 (6 LU under effekterna). Den byts inte mot en lugn låt. En lugn dag- och kvällslåt
     (`tools/ljud/ut/musik/dag_1.wav`, `kvall_2.wav`, inte i git) är gjord men används inte.
   - **Små ljud från dinosaurierna och gästerna** (t.ex. grymtningar, snusningar, prat och skratt), som spelas lågt och
     slumpvis i parken. Det behövs ett nytt GPU-jobb (Stable Audio): lägg till promptar i `dz_promptar.py`, gör ett
     nytt jobb med `jobb.mjs ny --ko gpu` och kör `dz_start.cmd gpu:<nr>`.
   Startkommandon och skript: [`tools/ljud/README.md`](tools/ljud/README.md).
1b. **Ljudvalet 16 dec (Carl på ljudsidan):** djur- och gästljuden (21 CC0-inspelningar) är släppta i 1.0.3, nya
   fel/pip/stall och äggklockan i 1.0.4.
   **Miljöljudet är på sedan 1.0.5 (Carls OK 16 dec):** zoo-1 på dagen och zoo-kvall-1 18–06. zoo-2 och zoo-kvall-2
   är inte godkända. Slingan «djurpark» ska inte med (Carls kommentar). En till godkänd slinga: kopiera den till
   `audio/miljo/`, skriv namnet i `MILJO_GODKANDA` i `js/sound.js`, rätta listan i `tools/miljo-prov.mjs`, kör
   `tools/ljud/miljo_mix.py <slinga>` och släpp. Ljud görs om med `tools/ljud/dz_ljudval.cmd` (GPU-kön) och väljs med
   `dz_valj.py koda <namn>=<k>`, aldrig `auto`.
1c. **Regnskuren (1.0.5, Carls val 16 dec):** en skur på 45 s var 4–8:e minut i ens egen park (efter guiden, nivå 2+).
   Gästerna springer under tak (Lavaläsk, Bänk med tak, kiosker), blöta gäster suckar, träsk- och kustdinosaurier blir
   gladare, och efteråt kommer dricks, jubel och fåglar. Koden: `regn` i `js/sim.js`, `drawRegn` i `js/render.js`,
   `regn()` i `js/sound.js`. Prov: `node tools/regn-prov.mjs`. Idén «Rymningslarm» väntar (inte vald).
2. **G4 och G6.** Priser i spelvaluta och erbjudanden från servern, och App Store Server Notifications V2 till
   `dinotycoon.8bitcat.io` (köp och återbetalningar). Det är bara serverkod och kräver inget nytt bygge.
3. **Bonusreglerna 11–15** (månadshändelse, Game Center, PPO, säsongspass, «Vi saknar dig» 3/7/14) i 1.1.
4. Två påhittade testpushkoder ligger kvar på servern efter två avbrutna testkörningar. De är inga riktiga enheter.

## Fällor vi gick i

- **Förlagan:** Toy Tycoons startskärm (nallen) låg kvar i `app/ios`. Nu ritar `tools/splash.py` den.
  `apple-privacy.rb` och `asc-testflight.mjs` pekade på Hollowmere och Mobilfabriken, och Hollowmeres
  `asc-gamecenter.mjs` hade följt med. Läs bundle-id i varje kopierat verktyg innan du kör det.
- **429 från ASC:** nyckeln delas av alla appar. `asc-app.mjs` väntar och försöker igen. Bygget laddades upp, men
  VALID-väntan i bygg.sh gav upp på 429. Kolla då med `node ios-linux/asc-xtool.mjs bygge 1.0 <nr> --vanta`.
- **Disken D: och processorn** var överbelastade 15 dec: npm install hängde, wrangler tog 20 min och tornet svarade inte.
