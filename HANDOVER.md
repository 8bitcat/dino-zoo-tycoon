# Dino Zoo Tycoon – avslutande överlämning (2026-12-21, sent)

Ett iOS-spel om en dinosauriepark i Drömgården-pixelstilen (bundle io.eightbitcat.dinotycoon, app 6846571814).
Planen står i [PLAN.md](PLAN.md) och alla val i [BESLUT.md](BESLUT.md), en rad per del och släpp.


## Efter omritningen (23 dec 2026) – läs först

- All grafik är omritad och ute som självuppdatering **1.3.11** (`js/art/*`, se `docs/GRAFIK.md`).
- **PPO-testet «Kläckningen först» (383a8b97) startade 22 dec 2026 och går i högst 90 dagar, alltså senast till 22 mars 2027.**
  En ny appversion skulle avbryta det. Skicka därför ingen version förrän testet har ett utfall eller är slut.
- **Skicka in appversion 1.2 direkt när testet är slut** (AFTER_APPROVAL). Den ska ha:
  - den nya appikonen (`assets/appicon.png`) och startskärmen (`Splash.imageset`), som redan ligger i repot,
  - de nya App Store-bilderna i `app/store/skarmbilder/{en,sv}` (`node app/tools/asc-app.mjs bilder --om`). Vann varianten: lägg kläckningen först.
  - Game Center-bilderna, om de visar gammal grafik (kolla med `app/tools/asc-gamecenter.mjs`).
- `app/store/iap/granskning.jpg` är ny men inte uppladdad.
- Grenen `balans` (`C:\GamesProjects\_balans\dino-zoo`) bygger på 1.3.10 och måste ta in main före sitt släpp.
- Prov: `tools/ux-prov.mjs` stannar i delen «par» (inhägnaden får inte plats). Det gjorde det även före omritningen.

## Läget nu

- **Rapport 2 (33 förslag, Carl: «gör allt»):** 31 av 33 är klara och 2 väntar på Apple (se nedan).
  Tornets framsteg: `framsteg.mjs --rapport jag-skulle-vilja-gora-ett-dino-zoo-tycoo`.
- **App Store:** **1.1 (bygge 3) är ute** sedan 21 dec 22:41, med Game Center (fem topplistor) och köpet
  Frostpaketet (frostpack, $2.99, APPROVED). Spelkoden för Frostpaketet finns sedan 1.3.6.
- **TestFlight:** bygge 3 IN_BETA_TESTING ✓, Carl INSTALLED ✓.
- **Självuppdatering (webb + app):** 1.3.10 ute (version.json kontrollerad).
- **Vinterdekoren (vinterdekor, $1.99):** finns bara som utkast i App Store Connect och inte i spelet. Den skickas
  inte in förrän den är byggd i spelet, släppt som självuppdatering och provad. Först därefter läggs den i js/kop.js
  (asc-app skicka tar bara med köp som står där). Beslut från App Store-läget 21 dec.
- Inga bakgrundsjobb, vakter eller köjobb kör.

## Väntar på Apple

| Del | Vad | Väntar på |
|---|---|---|
| r2p5 | PPO-test «Kläckningen först» (383a8b97, 50 %, en-US + sv) | Granskning, inskick 170d7d26 (21 dec) |
| r2p6 | In-App Event Vulkanveckan 2027 (6850318677), 7–18 jan | App Review (WAITING_FOR_REVIEW, inskick 9faf6c18) |

## Nästa steg när tornet väcker mig

1. **PPO-testet godkänt:** `node app/tools/asc-ppo.mjs starta`, sedan `framsteg.mjs … --klar r2p5` och en
   klart-notis. Utvärdera tidigast efter 14 dagar (`asc-ppo.mjs lista`).
2. **Vulkanveckan godkänd:** `framsteg.mjs … --klar r2p6` och en klart-notis.
3. **Avslag (PPO eller event):** läs mejlet, lägg en rad i `D:\GamesProjects\APPLE-FEL.md`, rätta och skicka om.
4. **Släpp ingen ny appversion medan PPO-testet går** (App Store-läget 21 dec): en ny version avslutar testet.
   Testet ska gå tills det har fått ett utfall. Självuppdateringar går bra under tiden.
5. Ingen ny appversion behövs just nu. Nästa version blir aktuell först om vinterdekoren eller något annat kräver
   native-kod. Allt annat går som självuppdatering.

## Bra att veta

- Inskick med Game Center: `asc-gamecenter.mjs koppla <version>` före `asc-app.mjs skicka`. v2-versionerna av
  topplistorna går inte att lägga i inskicket när releases finns (CANNOT_ADD_TO_REVIEW_HAVE_DRAFT_RELEASES),
  så `asc-gamecenter.mjs skicka` behövs inte här.
- `asc-app.mjs skicka` tar bara med köp som finns i js/kop.js. `vinterdekor` är ett gammalt utkast som inte ska in.
- Inga prisord (free/gratis …) i «Nytt i versionen», eventtexter eller köpnamn (APPLE-FEL 2.3.7).
- Gamla prov som redan felade före rapport 2: `tools/stats-test.mjs` (kopierat från ett annat spel) och
  `tools/guide-prov.mjs`. Använd `tools/guide2-prov.mjs`.

## Öppna frågor

Inga till Carl. Rekommenderade val står i BESLUT.md (bl.a. vinterikonen i PPO struken, startpaketets text i App Store
Connect oförändrad, Pixel Zoos del av r2p8 gjord härifrån).

## Bevis

- BESLUT.md, raderna 21 dec (r2p1–r2p8, 1.1-inskicket, 1.1 ute och PPO inskickat 23:00).
- Byggloggar: `tools/prov/ut/bygg-1.1.log` (bygge 2), `tools/prov/ut/bygg-1.1b.log` (bygge 3).
- Prov: `tools/prov/kopstat.mjs`, `stats8-v2.mjs`, `frostpaket.mjs`, `startpaket.mjs`, `dubbla.mjs`, `betyg.mjs`,
  `flerspel.mjs`, `gamecenter.mjs`, `lagun.mjs`; skärmbilder i `tools/prov/ut/`.
