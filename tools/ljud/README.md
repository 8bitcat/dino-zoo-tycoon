# AI-ljuden för Dino Zoo Tycoon

All musik och alla effekter görs av vår lokala AI på grafikkortet: **ACE-Step v1 3.5B** för musiken och
**Stable Audio Open 1.0** för effekterna. Inget är köpt, stock eller från molnet (grundregel 3).

## Vad som görs

| Del | Antal | Modell | Skript |
|---|---|---|---|
| Musik: `dag` (slinga i parken), `meny` (titel, slinga), `klack` (kläckjingel) | 3 låtar, 7 tagningar | ACE-Step | `gen_dz_musik.py` |
| Effekter: 10 dinoljud (vrål, kvitter, tugg, äggknack, kläckning, mutant, plask, staket, jubel, sop) + 18 grundljud | 28 ljud × 3 varianter | Stable Audio Open | `gen_dz_sfx.py`, promptarna i `dz_promptar.py` |
| Val, trimning, kodning till `audio/`, `audio/README.md`, kontroll | – | ingen GPU | `dz_valj.py auto` |

Alla 28 effekter ersätter de som lånades från Mobilfabriken och Pizzerian i 1.0. Filnamnen är desamma som i
`SFX`- och `MUSIC`-tabellerna i `js/sound.js`. Tills ett ljud finns spelar spelet sitt syntljud.

## Jobbet i GPU-kön

- **job-000138, `gpu:51`** i `D:\GamesProjects\_lock\KO.md`, lagt 15 dec 2026.
- Startat 15 dec 13:42 med `dz_start.cmd gpu:51`. Det väntar själv på sin tur (`jobb.mjs kor`), kör `dz_kedja.sh` på
  grafikkortet (vakt var 5:e minut) och sedan `dz_valj.py auto`.
- Den process som väntar nu kör kopian i `C:\Users\palss\AppData\Local\Temp\claude\s\192724854954\scratchpad\dz\`
  (där filerna låg från början). Python-filerna där är samma som här (kopierade 15 dec 20:50), och logg och
  rådata hamnar i `ut\` i den mappen.
- `slapp_nar_klart.sh` väntar på «VALJ KLAR, kod 0» i jobbets logg och släpper då ljuden med `tools/slapp.mjs` som
  självuppdatering (inget nytt App Store-bygge) och säger till Carl i Tornet-appen. Den loggar till `ut/slapp.log`.

## Köra om från repot

Försvinner temp-mappen, eller ska ljuden göras om:

```
node D:/GamesProjects/kontrolltorn/app/jobb/jobb.mjs ny --ko gpu --session "<ListAgents-namn>" --jobb "Dino Zoo Tycoon: ljud och musik" --tid "~50 min"
tools\ljud\dz_start.cmd gpu:<nr>                       # väntar på sin tur; färdiga filer hoppas över
bash tools/ljud/slapp_nar_klart.sh tools/ljud/ut/kedja.log   # släpper när det är klart
```

Ett enskilt ljud: `cd D:\GamesProjects\ai-ljud && venv\Scripts\python.exe <repo>\tools\ljud\gen_dz_sfx.py vral --om`
(bara när du står först i kön), sedan `venv-ace\Scripts\python.exe tools\ljud\dz_valj.py auto`.
