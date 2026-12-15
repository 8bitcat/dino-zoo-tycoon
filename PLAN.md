# Dino Zoo Tycoon – plan (2026-12-15)

Carls idé från Kontrolltornet: ett dinosaurie-zoo i pixelstil där man bygger inhägnader, vägar, kiosker och
soptunnor, föder upp dinosaurier ur ägg, forskar fram nya ägg och där kläckningen är den stora stunden. Två kan spela
ihop, och man kan besöka andras parker som gäst.

## Namn
- **App Store:** «Dino Zoo Tycoon» (försöks sättas som namn). Faller det tillbaka blir det «Dino Tycoon», som vi redan
  har reserverat. Appen finns redan i App Store Connect: Apple ID 6846571814, bundle `io.eightbitcat.dinotycoon`.
- Sökningen i App Store (15 dec) visar inget spel som heter exakt «Dino Zoo Tycoon». Närmast ligger «Idle Dino Zoo»,
  «Dino Park Tycoon: Idle Zoo» och «Dino Tycoon - 3D Building Game».
- Undertitel: «Hatch eggs, build a pixel park» / «Kläck ägg, bygg en pixelpark».
- Hemskärmen visar «Dino Zoo», och server och statistik heter `dinotycoon.8bitcat.io` och `dino-zoo-tycoon`.

## Vad spelaren gör (kärnloopen)
1. **Bygger parken.** Spelaren lägger vägar från entrén och drar upp inhägnader (staket i trä, sten eller stål) med mark som gräs, sand,
   damm, lera eller klippor. Inhägnaderna får träd, ormbunkar, stenar, ett foderbord och ett bo.
2. **Kläcker ägg i kläckeriet.** Ägget skakar, spricker när spelaren trycker och visar dinosaurien med en ljusstråle i
   sällsynthetens färg. Det är spelets stora ögonblick. Ett ägg kan misslyckas («om du har tur») och ger då DNA som
   tröst. **Mutantägg** ger mutationer: albino, guld, neon, kristall och skugga. De är sällsynta och lockar fler
   besökare.
3. **Matar rätt.** En ny art har okänd kost (?). Spelaren gissar genom att lägga ormbunkar, frukt, kött, fisk eller
   insekter i foderbordet. Fel mat nosas på och lämnas, rätt mat äts, och kosten skrivs in i Dinoboken. Det finns
   växtätare, köttätare och allätare.
4. **Ser djuren reagera på varandra.** Köttätare skrämmer växtätare. Två köttätare av olika arter bråkar. Flockdjur
   vill vara minst två, och ensamdjur vill vara ensamma eller i par. Det syns i pratbubblor (hjärta, rädsla, ilska).
5. **Avlar.** En hane och en hona av samma art med bo och hög trivsel lägger ägg. Ägget plockas och läggs i
   kläckeriet.
6. **Forskar.** Labbet ger forskningspoäng. Med dem låser spelaren upp nya arters DNA (ett första ägg), starkare
   staket, nya kiosker, fler kläckare och mutationslabbet.
7. **Tar hand om gästerna.** Gästerna betalar entré, går på vägarna till inhägnaderna, köper snacks, dricka, glass och
   souvenirer, behöver toaletter och bänkar och skräpar ner om det inte finns soptunnor. Städare plockar skräp och
   djurskötare fyller foderbord.

**Progression:** parknivå 1–25 ger tydliga upplåsningar. Vanliga arter finns från början, sedan ovanliga, sällsynta,
episka och legendariska. Raden «Nästa mål» syns alltid. Specialarter kommer från händelser.

**Spela ihop:** en vän kommer in i ens park och bygger och matar tillsammans med en i realtid. Värden kör
simuleringen och vännens tryck skickas över. Den som inte är vän går runt i parken som gäst, ser allt i realtid och kan
trycka «Bli vän». Vänkod, öppna parker just nu och en push när en vän går online. Allt bygger på samspelsmotorn
(tycoon-samspel, Pixel Pizza 0.3.0).

## Tre skäl att komma tillbaka
1. **Ägg som kläcks medan man är borta.** Kläckaren räknar ner i realtid och en notis säger «Ägget kläcks nu!». Parken
   tjänar också pengar när spelet är stängt, upp till 2 timmar.
2. **Dagens belöning och streak.** Sju kort med mynt, bärnsten och ett mysterieägg dag 5 och dag 7.
3. **Samlingen och vännerna.** Dinoboken har 20 arter × 5 mutationer, och en komplett art ger en belöning. Vänner går
   online (push), och händelserna ger specialägg (Snöraptorn i vinterhändelsen).

## Vad som kostar pengar (köp i appen, samma inskick som 1.0)
| Id | Vad | Pris |
|---|---|---|
| `allt` | **Allt**: +1 kläckare, dubbelt så snabb kläckning, guldstaketet och 300 bärnsten | $4.99 |
| `starter` | **Startpaketet**: 20 000 mynt, ett sällsynt ägg (Triceratops) och 50 bärnsten. Visas en gång efter första framgången, från session 3, i 72 timmar | $1.99 |
| `klackare` | Extra kläckare (+1 plats) | $1.99 |
| `amber1` | 40 bärnsten | $0.99 |
| `amber2` | 250 bärnsten («Populärast») | $4.99 |
| `amber3` | 550 bärnsten | $9.99 |
| `amber4` | 1 200 bärnsten («Bäst värde») | $19.99 |

Bärnsten köper mysterieägg och mutantägg i äggbutiken (oddsen visas före köpet, G7) och snabbar på kläckningen. Allt
går att nå utan att betala: bärnsten kommer också från dagens belöning, mål och händelser. Ingen reklam.

## Stil
Pixel enligt **Drömgården-stilen** (Carl: «allt är i pixelstil»). Allt ritas i kod med `kit.js`: 1 bildpunkt är
lika stor överallt, en ruta är 16 bildpunkter, ljuset kommer uppifrån vänster och konturerna är sel-out. Egna dinosaurier,
egna menyer i pergament och trä, egen logga. Inga varumärken: inget «Jurassic», inget «X-Men».

## Grundreglerna (bockas av före inskick)
- [ ] 15 språk (en, sv, de, fr, es, it, pt, nl, nb, da, fi, pl, tr, id, cs) i spelet och i App Store
- [ ] egna menyer i spelets stil · [ ] korta vägar · [ ] ljud från lokal AI · [ ] lokala notiser · [ ] servernotiser
- [ ] tydlig progression · [ ] köp i 1.0 · [ ] betygsfrågan i glada ögonblick · [ ] Fler spel (flerspel8)
- [ ] statistik stats8 · [ ] guide där spelaren gör · [ ] dela med App Store-länken · [ ] självuppdatering (Capgo)
- [ ] APPLE-FEL.md · [ ] Kina av · [ ] TestFlight-inbjudan till Carl
