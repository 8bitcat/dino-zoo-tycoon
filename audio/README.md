# Ljud i Dino Zoo Tycoon

Allt ljud är gjort med vår lokala AI: Stable Audio Open för effekterna och ACE-Step för musiken. Inget är köpt och
inget kommer från molnet.

**Läget 15 dec 2026:** spelets egna AI-ljud (3 låtar och 28 effekter) görs i GPU-kön, job-000138 (`gpu:51`).
Skripten och jobbet beskrivs i [`tools/ljud/README.md`](../tools/ljud/README.md). När jobbet är klart skriver
`tools/ljud/dz_valj.py` om den här filen med modell och prompt för varje fil, och ljuden släpps som självuppdatering.

Till dess spelar 1.0 de här filerna, lånade från våra egna spel (också lokal AI), och syntljud för dinoljuden
(`vral`, `kvitter`, `tugg`, `agg_knack`, `klack`, `mutant`, `plask`, `staket`, `jubel`, `sop`):

| Fil | Källa |
|---|---|
| sfx/klick, fel, mynt, pip, forskning | mobilfabriken (samma namn) |
| sfx/bygg | mobilfabriken/knack |
| sfx/riv | mobilfabriken/flytt |
| sfx/anstall | mobilfabriken/klar |
| sfx/betyg | mobilfabriken/trumvirvel |
| sfx/stjarna | mobilfabriken/jubel |
| sfx/gava | mobilfabriken/nytt |
| sfx/niva | mobilfabriken/fanfar |
| sfx/tick, kassa, klar, dorr | pizzeria (samma namn) |
| sfx/oppna | pizzeria/lucka |
| sfx/stall | pizzeria/kartong |
| music/dag | pizzeria/dag |
| music/meny | pizzeria/kvall |
