# Beslut (Carl satt inte vid datorn – rekommenderat val, en rad per beslut)

- 2026-12-15 Appen: den redan reserverade «Dino Tycoon» i App Store Connect (io.eightbitcat.dinotycoon, Apple ID 6846571814) används i stället för en ny app, som Toy Tycoon gjorde med sin reservation. Namnet i butiken försöks bli «Dino Zoo Tycoon» (Carls ord); går det inte blir det «Dino Tycoon».
- 2026-12-15 Stil: pixel enligt Drömgården-stilen, eftersom Carl skrev «allt är i pixelstil». Allt ritas i kod med kit.js, med 16 bildpunkter per ruta.
- 2026-12-15 Skalet (Capacitor, bygge hemma, köp, notiser, push, statistik, gåvor, betyg, självuppdatering) kopieras från Toy Tycoon HEAD (b4d52dd). Själva spelet (karta, inhägnader, gäster, dinosaurier, kläckning, forskning, menyer) skrivs nytt.
- 2026-12-15 Samspelet («två som spelar ihop», «besök andras parker som gäst») byggs på tycoon-samspel (Vanner + Rum från Pixel Pizza 0.3.0): en vän bygger med i ens park, och den som inte är vän går runt som gäst.
- 2026-12-15 «X-men ägg» blir **Mutantägg** med fem mutationer (albino, guld, neon, kristall och skugga), så att inget varumärke används.
- 2026-12-15 Språken: samma 15 som Hollowmere och Frostline (en, sv, de, fr, es, it, pt, nl, nb, da, fi, pl, tr, id, cs), med texterna som par [engelska, svenska] och de övriga i js/i18n/<id>.js.
- 2026-12-15 Arterna är riktiga dinosaurier och flygödlor med vetenskapliga namn (inga varumärken), 18 arter i fem sällsynthetsnivåer och två specialarter från händelser.
- 2026-12-15 Köpen: Allt $4.99, Startpaketet $1.99, Extra kläckare $1.99 och bärnsten $0.99/$4.99/$9.99/$19.99 (G2 och G3). Mysterieäggen visar oddsen före köpet (G7). Ingen reklam (G5).
- 2026-12-15 Parken ritas med samma pixelstorlek som menyerna (ingen zoom). Drömgården-regeln om en pixelstorlek överallt väger tyngre än att kunna zooma.
- 2026-12-15 Kläckscenen ritas i dubbel skala, text och knappar också, så att skärmen har en pixelstorlek och ungen syns. Det är spelets stora ögonblick.
- 2026-12-15 Guiden har 6 steg som alla går vidare när spelaren trycker på den utpekade knappen: kläckeriet, ägget, kläck, bygg, rita inhägnaden och flytta in. Inget steg har «Nästa». Startsparningen har två säkra Protoceratops-ägg (hona och hane), och det första kläcks på 15 sekunder.
- 2026-12-15 Ljud och musik görs av lokal AI via GPU-kön (job-000138). Tills de är klara spelas syntljud för de nya dinoljuden.
- 2026-12-15: 1.0 skickas in med spelets egna syntljud. AI-ljuden (GPU-jobb job-000138) står ~17 jobb bak i kön och kommer som självuppdatering 1.0.x när de är klara. Det kräver inget nytt App Store-bygge.
- 2026-12-15: namnet «Dino Zoo Tycoon» var ledigt och används på alla 15 språk, med «Dino Zoo» under ikonen.
- 2026-12-15: köpen (7 st) och priserna följer spelets butik: Allt $4.99, Startpaket $1.99, Extra kläckare $1.99, bärnsten $0.99/4.99/9.99/19.99. Bärnsten 1 ($0.99) är minsta köpet och Bärnsten 4 ($19.99) det största (G1–G7).
- 2026-12-15: skärmbilderna tas på engelska och svenska (iPhone 6,9", 6,5" och iPad 13"). Övriga 13 språk visar de engelska bilderna.
- 2026-12-15: startskärmen var Toy Tycoons nalle (förlagan). tools/splash.py ritar nu spelets ikon på #2a1c1e, och startfärgen är samma varma mörkbruna.
- 2026-12-15: 1.0 bygge 1 inskickad till App Review med alla 7 köp i samma inskick, släpps automatiskt efter godkännande.
