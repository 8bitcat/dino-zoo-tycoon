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
| Självuppdatering | GitHub Pages `8bitcat/dino-zoo-tycoon`, `version.json` | 1.0.1 (16 dec, «Ljudet spelas nu på iPhone»: status 0-rättningen) |
| Server | `server/` → `dinotycoon.8bitcat.io` (Cloudflare) | push (Hub) + Spela ihop (Vanner/Rum) + demovännen DNZDEMAX; test.mjs och test-vanner-live.mjs godkända |
| Statistik | stats8 (`dino-zoo-tycoon`) | i spelet från 1.0 |

## Kommandon

```
node tools/slapp.mjs 1.0.1 "Vad som är nytt"     # ny spelversion till webben och appen (ingen App Store-granskning)
bash tools/server-deploy.sh                       # servern (npm install hängde 15 dec: skriptet lånar Cafe Tycoons wrangler)
PP_PORT=9433 node tools/storebilder.mjs [en|sv] [iphone69|iphone65|ipad]   # butiksbilderna (visningspark.mjs bygger parken)
node tools/spel-prov.mjs ; node tools/samspel-prov.mjs                     # spelar guiden / Spela ihop i Playwright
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

1. **Ny, lugn bakgrundsmusik + AI-ljuden (16 dec 08:10, Carl: «för stressiga låtar … låtar i bakgrunden»).** job-000138
   startat igen med nya musikpromptar: `meny`, `dag` och `kvall` (parken 18–06), 70–90 bpm utan trummor, -20 LUFS, och
   musiken på v 0,13 i `js/sound.js` (6 LU under effekterna, `node tools/musik-prov.mjs`). Släppvakten släpper
   «Ny, lugnare bakgrundsmusik» när kontroll och prov är godkända. Historik: **PAUSADE 15 dec 22:20 (tornet, Carl: «pausa så vi kan flytta allt»).** GPU-jobbet job-000138
   (`gpu:51`) står som PAUSED i kön, och ingen ljudprocess eller vakt kör. Inget ljud hann göras, eftersom jobbet
   aldrig kom fram i kön. Skripten ligger i [`tools/ljud/`](tools/ljud/README.md) (3 låtar + 28 ljud).
   **Starta igen i den här ordningen:**
   ```
   node D:/GamesProjects/kontrolltorn/app/jobb/jobb.mjs fortsätt job-000138
   powershell -NoProfile -Command "Start-Process -WindowStyle Hidden -FilePath cmd.exe -ArgumentList '/c','D:\GamesProjects\jag-skulle-vilja-gora-ett-dino-zoo-tycoo\tools\ljud\dz_start.cmd','gpu:51'"
   powershell -NoProfile -Command "Start-Process -WindowStyle Hidden -FilePath 'C:\Program Files\Git\bin\bash.exe' -ArgumentList '/d/GamesProjects/jag-skulle-vilja-gora-ett-dino-zoo-tycoo/tools/ljud/slapp_nar_klart.sh','/d/GamesProjects/jag-skulle-vilja-gora-ett-dino-zoo-tycoo/tools/ljud/ut/kedja.log'"
   ```
   Kör från repot och inte från temp-kopian. Loggen hamnar då i `tools/ljud/ut/kedja.log`. Vakten släpper nästa 1.0.x
   med `tools/slapp.mjs` vid «VALJ KLAR, kod 0» och säger till Carl i Tornet-appen. Starta vakten **efter**
   dz_start.cmd, eftersom den bara läser rader som kommer efter att den startat.
   Version 1.1 byggs av en annan session i `D:\GamesProjects\dino-zoo-tycoon-1.1` (gren v1.1). Rör inte den, och
   släpp 1.0.x från main här.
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
