# AI-ljuden för Dino Zoo Tycoon

All musik och alla effekter görs av vår lokala AI på grafikkortet: **ACE-Step v1 3.5B** för musiken och
**Stable Audio Open 1.0** för effekterna. Inget är köpt, stock eller från molnet (grundregel 3).

## Vad som görs

| Del | Antal | Modell | Skript |
|---|---|---|---|
| Musik: `meny` (titel), `dag` och `kvall` (parken, kvällslåten 18–06), `klack` (kläckjingel). Lugn bakgrundsmusik, 70–90 bpm, inga trummor, -20 LUFS (Carl 16 dec: «för stressiga … låtar i bakgrunden») | 4 låtar, 9 tagningar | ACE-Step | `gen_dz_musik.py` |
| Effekter: 10 dinoljud (vrål, kvitter, tugg, äggknack, kläckning, mutant, plask, staket, jubel, sop) + 18 grundljud | 28 ljud × 3 varianter | Stable Audio Open | `gen_dz_sfx.py`, promptarna i `dz_promptar.py` |
| Val, trimning, kodning till `audio/`, `audio/README.md`, kontroll | – | ingen GPU | `dz_valj.py auto` |

Alla 28 effekter ersätter de som lånades från Mobilfabriken och Pizzerian i 1.0. Filnamnen är desamma som i
`SFX`- och `MUSIC`-tabellerna i `js/sound.js`. Tills ett ljud finns spelar spelet sitt syntljud.

## Jobbet i GPU-kön

- **job-000138, `gpu:51`** i `D:\GamesProjects\_lock\KO.md`, lagt 15 dec 2026.
- **Startat igen 16 dec 08:10** med de nya, lugna musikpromptarna (meny, dag, kväll). Släppvakten kör ljudprovet,
  `tools/musik-prov.mjs` och spelprovet och släpper sedan «Ny, lugnare bakgrundsmusik».
- Var PAUSED 15 dec 22:20–16 dec 08:10. Tornet pausade allt för flytten till C:. Inget ljud hann göras.
  Starta igen med kommandona i HANDOVER.md: `jobb.mjs fortsätt job-000138`, sedan `dz_start.cmd gpu:51` och
  `slapp_nar_klart.sh tools/ljud/ut/kedja.log`, båda fristående.
- `dz_start.cmd` väntar själv på sin tur (`jobb.mjs kor`) och kör `dz_kedja.sh` på grafikkortet (vakt var 5:e minut,
  ett steg som stått still i 15 min körs om), sedan `dz_valj.py auto`.
- `slapp_nar_klart.sh` väntar på «VALJ KLAR, kod 0» och släpper då ljuden med `tools/slapp.mjs` som självuppdatering
  (inget nytt App Store-bygge) och säger till Carl i Tornet-appen. Den loggar till `ut/slapp.log`.

## Köra om från repot

Försvinner temp-mappen, eller ska ljuden göras om:

```
node D:/GamesProjects/kontrolltorn/app/jobb/jobb.mjs ny --ko gpu --session "<ListAgents-namn>" --jobb "Dino Zoo Tycoon: ljud och musik" --tid "~50 min"
tools\ljud\dz_start.cmd gpu:<nr>                       # väntar på sin tur; färdiga filer hoppas över
bash tools/ljud/slapp_nar_klart.sh tools/ljud/ut/kedja.log   # släpper när det är klart
```

Ett enskilt ljud: `cd D:\GamesProjects\ai-ljud && venv\Scripts\python.exe <repo>\tools\ljud\gen_dz_sfx.py vral --om`
(bara när du står först i kön), sedan `venv-ace\Scripts\python.exe tools\ljud\dz_valj.py auto`.

## Inspelat i stället för AI (16 dec)

- **Djur- och gästljud:** `fs_sok.py "<sökord>"` (CC0-filtret, utan pakets­gruppering), `fs_hamta.py <id> …`
  (licensen kontrolleras på ljudsidan, råfilerna i `ut/kalla/`), `dz_inspelat.py` (klipp, tonhöjd, nivå, kodning till
  `audio/sfx/`, källförteckning `KALLOR-inspelat.md`). Körs med `D:\GamesProjects\ai-ljud\venv-ace\Scripts\python.exe`.
- **Miljöljudets nivå:** `miljo_mix.py [slinga.m4a …]` spelar en minut slinga + typiska effekter med spelets
  förstärkning och ducking och mäter marginalen (krav: slingan 10–14 dB under effekterna, ingen röst/klick under 3 dB).
- **Ljudvalet 16 dec (fel, pip, stall):** `dz_ljudval.cmd gpu:<nr>` gör 2 nya tagningar per ljud (`--fran 4`) och kör
  `dz_valj.py analys`. Välj sedan för hand med `dz_valj.py koda fel=<k> pip=<k> stall=<k>`, aldrig `auto` (den kodar om
  allt, också de 28 ljud Carl sagt «Bra» om).
