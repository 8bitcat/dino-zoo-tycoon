# Dino Zoo Tycoon – överlämning (2026-12-21, kväll)

Ett iOS-spel om en dinosauriepark i Drömgården-pixelstilen (bundle io.eightbitcat.dinotycoon, app 6846571814).
Planen står i [PLAN.md](PLAN.md) och alla val i [BESLUT.md](BESLUT.md), en rad per del och släpp.

## Läget nu

- **Rapport 2 (33 förslag, Carl: «gör allt»):** alla delar är gjorda. 30 är klara, 3 väntar på Apple (se nedan).
  Tornets framsteg: `framsteg.mjs --rapport jag-skulle-vilja-gora-ett-dino-zoo-tycoo` (30/33 klara).
- **App Store:** 1.0 READY_FOR_SALE. **1.1 bygge 3** inskickad till App Review 21 dec 20:25, inskick
  `6624b888-5a09-40b0-8f58-a627c8353973`, AFTER_APPROVAL. Med i inskicket: köpet Frostpaketet (frostpack, $2.99).
  Game Center: gameCenterAppVersion på 1.1 + fem topplistor som releases (rating, species, guests, level, weekly_guests).
- **TestFlight:** bygge 3 IN_BETA_TESTING ✓, Carl INSTALLED ✓.
- **Självuppdatering (webb + app):** 1.3.10 ute (version.json kontrollerad). Bygge 3 har 1.3.6 inbyggt.
- **Pixel Zoo:** självuppdatering 1.0.30 (Dino Zoo först i «Fler spel»), commit a9468ab i pixel-zoo, pushad.
- Inga bakgrundsjobb, vakter eller köjobb kör. Byggkön: min rad (bygg:281) är borttagen.

## Väntar på Apple

| Del | Vad | Väntar på |
|---|---|---|
| r2s6 | Appversion 1.1 med Game Center | App Review (inskick 6624b888) |
| r2p2 | Köpet frostpack | App Review, samma inskick. Spelkoden finns sedan 1.3.6 och visar paketet först när App Store gett ut köpet |
| r2p5 | PPO-test «Kläckningen först» (383a8b97, 50 %, en-US + sv) | Att 1.1 blir READY_FOR_SALE |
| r2p6 | In-App Event Vulkanveckan 2027 (6850318677), 7–18 jan | App Review (eget inskick 9faf6c18) |

## Nästa steg när tornet väcker mig

1. **1.1 godkänd och READY_FOR_SALE:**
   - `node app/tools/asc-ppo.mjs skicka` (PPO-testet i ett eget inskick), och när Apple godkänt det:
     `node app/tools/asc-ppo.mjs starta`. Utvärdera tidigast efter 14 dagar.
   - Kolla att topplistorna är live (`node app/tools/asc-gamecenter.mjs lage`) och att frostpack är APPROVED
     (`node app/tools/asc-frostpack.mjs lage`).
   - `framsteg.mjs … --klar r2s6`, `--klar r2p2`, och klart-notis.
2. **Vulkanveckan godkänd:** `framsteg.mjs … --klar r2p6`.
3. **Avslag:** läs mejlet, lägg en rad i `D:\GamesProjects\APPLE-FEL.md`, rätta, och skicka om med
   `node app/tools/asc-app.mjs skicka` (efter ett avslag skickas samma inskick om).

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

- BESLUT.md, raderna 21 dec (r2p1–r2p8, 1.1-inskicket).
- Byggloggar: `tools/prov/ut/bygg-1.1.log` (bygge 2), `tools/prov/ut/bygg-1.1b.log` (bygge 3).
- Prov: `tools/prov/kopstat.mjs`, `stats8-v2.mjs`, `frostpaket.mjs`, `startpaket.mjs`, `dubbla.mjs`, `betyg.mjs`,
  `flerspel.mjs`, `gamecenter.mjs`, `lagun.mjs`; skärmbilder i `tools/prov/ut/`.
