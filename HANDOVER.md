# Dino Zoo Tycoon – överlämning (2026-12-17, kväll)

Ett iOS-spel om en dinosauriepark i Drömgården-pixelstilen. Spelaren bygger vägar, inhägnader och kiosker och kläcker
och avlar ägg. Målet är att samla alla arter och mutationer i Dinoboken. Två kan spela ihop. Planen står i
[PLAN.md](PLAN.md) och alla val i [BESLUT.md](BESLUT.md), en rad per del och släpp.

## Läget nu

Inget arbete pågår. Det finns ingen vakt, loop, inget bakgrundsskal och inget jobb i grafikkortets kö.
**Rapportens 40 förslag är klara: 39 byggda och släppta, och del 40 (Apple Ads) väntar på Carls ja.** Tornet visar
40/40 eftersom p8 är markerad som överhoppad.

| Del | Var | Status |
|---|---|---|
| App Store | «Dino Zoo Tycoon», Apple ID 6846571814, `io.eightbitcat.dinotycoon` | 1.0 READY_FOR_SALE sedan 16 dec. Alla länder utom Kina |
| Självuppdatering | GitHub Pages `8bitcat/dino-zoo-tycoon`, `version.json` | **1.1.8** live (17 dec, «Dubbel intäkt», 430dd57) |
| Köp i appen | `app/tools/asc-iap.mjs` | allt, starter, klackare, amber1–4 APPROVED. **dubbel ($2.99) WAITING_FOR_REVIEW**, inskickad 17 dec |
| In-App Event | `app/tools/asc-event.mjs` | «Winter Park 2026» (6848570566) WAITING_FOR_REVIEW. Visas från 18 dec 15:00 svensk tid, pågår 18 dec–6 jan |
| Server | `server/` → `dinotycoon.8bitcat.io` (Cloudflare) | push + Spela ihop. Inga ändringar i rapportarbetet |
| Rapporten | https://kingensdator.taildec823.ts.net/rapport/jag-skulle-vilja-gora-ett-dino-zoo-tycoo/ | filerna i `D:\GamesProjects\kontrolltorn\app\rapporter\jag-skulle-vilja-gora-ett-dino-zoo-tycoo\` (inte i git) |

### Släppt från rapporten (alla som självuppdatering, inget nytt bygge behövdes)

1.0.6 UX 1–7 · 1.0.7 spelmoment 8–15 · 1.0.8 animationer 16–22 · 1.0.9 dagens uppdrag, rymningslarm, mätning
(24, 25, 34) · 1.1.0 vinterparken (26) + In-App Event · 1.1.1 kiosker med nivåer och priser (27) · 1.1.2
matningsshow (28) · 1.1.3 Dinobokens belöningar (29) · 1.1.4 mutantavel (30) · 1.1.5 safarijeep (31) · 1.1.6
parkbild (32) · 1.1.7 köpen i rätt ögonblick (36) · 1.1.8 Dubbel intäkt (39).

## Väntar på

1. **Apple: köpet Dubbel intäkt.** Koden finns redan i 1.1.8. `finns()` i `js/shop.js` döljer köpet tills StoreKit
   ger ut det, så **inget behöver göras när det godkänns**. Kolla med `node app/tools/asc-iap.mjs lista`.
   Vid avslag: läs Apples skäl och rätta Review Notes (`REVIEW` i asc-iap.mjs, `not "<text>"`) eller bilden
   (`node tools/iap-bild.mjs` och sedan `node app/tools/asc-iap.mjs bild app/store/iap/granskning.jpg dinotycoon.dubbel`).
   Skicka sedan in igen med `node app/tools/asc-iap.mjs skicka dubbel`.
2. **Apple: In-App Event «Winter Park 2026».** Godkänt: inget att göra. Avslag på grund av djuplänken: lägg till ett
   URL-schema i nästa native-bygge (`ios-linux/`) och skicka in igen med `node app/tools/asc-event.mjs skicka`. Kolla
   läget med `node app/tools/asc-event.mjs koll`.
3. **Carl: Apple Ads (del 40, p8).** Det är en ny kostnad och kräver Carls uttryckliga ja. Inget är startat.

## Öppna frågor

- I App Store Connect ligger två gamla köp, `frostpack` ($2.99) och `vinterdekor` ($1.99), med läget READY_TO_SUBMIT.
  De finns inte i spelets kod och är aldrig inskickade. Jag har inte rört dem. Carl avgör om de ska bort eller byggas.
- Äldre idéer som står kvar: G4/G6 (erbjudanden från servern, App Store Server Notifications V2), bonusreglerna 11–15,
  små ljud från dinosaurier och gäster (GPU-jobb med Stable Audio, se [tools/ljud/README.md](tools/ljud/README.md)).

## Bevis

- BESLUT.md: en rad per del och per släpp, med commit och vilka prov som gick igenom.
- Skärmbilder från proven: `tools/prov/ux/` (t.ex. `dubbel-*.png`, `kop-*.png`, `foto-*.png`, `safari-*.png`).
- Live-version: `curl https://8bitcat.github.io/dino-zoo-tycoon/version.json` → 1.1.8.

## Kommandon

```
node tools/slapp.mjs 1.1.9 "Vad som är nytt"     # ny spelversion till webben och appen (ingen App Store-granskning)
node tools/ux-prov.mjs <steg,...>                 # rapportens prov; PROV_LANG=de, PROV_Q="vinter=0&testkop=1"
node tools/spel-prov.mjs ; node tools/sim-prov.mjs ; node tools/samspel-prov.mjs ; node tools/regn-prov.mjs
node tools/i18n-extract.mjs ; node tools/prov/saknas.mjs de ; node tools/i18n-check.mjs   # 15 språk (tx-<ver>.py i tools/prov/)
node app/tools/asc-iap.mjs lista | allt | bild <fil> [filt] | not "<text>" | skicka <nyckel>
node app/tools/asc-event.mjs koll | skapa | bilder | skicka
node app/tools/asc-app.mjs koll | skicka
wsl.exe -d Ubuntu -- bash /mnt/d/GamesProjects/jag-skulle-vilja-gora-ett-dino-zoo-tycoo/ios-linux/bygg.sh dinotycoon <version>
bash tools/server-deploy.sh
```

Pusha alltid som 8bitcat utan att byta gh-konto (slapp.mjs gör det själv):
`T=$(gh auth token --user 8bitcat); git -c credential.helper= -c "credential.helper=!f() { echo username=x-access-token; echo password=$T; }; f" push origin HEAD:main`

## Fällor

- regn-prov slår fel ungefär var tredje eller fjärde körning (få täckta bänkar och lite dricks). Kör om innan du letar fel.
- i18n-extract tar en array med två strängar (t.ex. `['stroll','watch']`) för ett textpar. Skriv jämförelser i stället.
- ux-prov steget vinter kräver `PROV_Q=vinter=1`.
- 429 från ASC: nyckeln delas av alla appar. Vänta och försök igen.
- Kopierade verktyg från andra appar: läs bundle-id innan du kör dem.
