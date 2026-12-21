// Prov (rapport 2, r2s6): Game Center. Sidan får en låtsad GameCenter-plugin (som i appen från bygge 1.1). Kollar att
// inloggningen kommer efter guiden, att alla fem topplistorna får poäng, att bara bättre poäng skickas igen, att
// veckotävlingen börjar om en ny vecka och att pausmenyn visar «Topplistor» (och inte gör det utan pluginen).
//   node tools/prov/gamecenter.mjs [lang]   → skärmbilder i tools/prov/ut/
import fs from 'node:fs';
import { chromium } from 'playwright';
import { startServer } from '../serve.mjs';
import { bygg } from '../visningspark.mjs';
const LANG = process.argv[2] || 'sv';
const OUT = 'tools/prov/ut/'; fs.mkdirSync(OUT, { recursive: true });
const PORT = 9600 + Math.floor(Math.random() * 90);
const srv = await startServer(PORT);
const b = await chromium.launch();
const fel = [], errs = [];
async function sida(medPlugin) {
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
  p.on('pageerror', (e) => errs.push(e.message));
  await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  await p.addInitScript(([l, med]) => {
    localStorage.setItem('dinozoo.lang', l); localStorage.setItem('dinozoo.guide', '{"done":true}');
    if (!med) return;
    window.__gc = { in: 0, skickat: [], visa: 0 };
    const GameCenter = {
      loggaIn: async () => { window.__gc.in++; return { inloggad: true }; },
      skickaPoang: async (x) => { window.__gc.skickat.push(x); },
      visa: async () => { window.__gc.visa++; },
    };
    // bara GameCenter finns; Capacitor säger att det är appen
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: { GameCenter } };
  }, [LANG, medPlugin]);
  await p.goto(`http://127.0.0.1:${PORT}/index.html?lang=${LANG}&vinter=0&eld=0`);
  await p.waitForFunction(() => window.__dz?.scene === 'start');
  await p.evaluate(bygg); await p.evaluate(() => window.__dz.G.play());
  return p;
}
const p = await sida(true);
await p.waitForTimeout(17000);   // första varvet loggar in, nästa (15 s senare) skickar
const r1 = await p.evaluate(() => ({ ...window.__gc, s: { rating: window.__dz.G.s.stats.rating, lvl: window.__dz.G.s.lvl, guests: window.__dz.G.s.stats.guestsNow } }));
console.log('varv 1', JSON.stringify(r1));
if (r1.in !== 1) fel.push('inloggningen: ' + r1.in);
const listor = new Set(r1.skickat.map((x) => x.lista));
for (const id of ['io.eightbitcat.dinotycoon.lb.rating', 'dinotycoon.lb.species', 'dinotycoon.lb.guests', 'dinotycoon.lb.level', 'io.eightbitcat.dinotycoon.lb.weekly_guests']) if (!listor.has(id)) fel.push('ingen poäng till ' + id);
const betyg = r1.skickat.find((x) => x.lista.endsWith('lb.rating'));
if (betyg && betyg.poang !== Math.round(r1.s.rating * 10)) fel.push('betyget ×10: ' + JSON.stringify(betyg));
// samma poäng skickas inte igen; ny vecka → veckotävlingen skickas igen
const r2 = await p.evaluate(async () => {
  const gc = await import('/js/gamecenter.js'); const G = window.__dz.G;
  window.__gc.skickat = [];
  const b = JSON.parse(localStorage.getItem('dinozoo.gc')); const fore = { ...b };
  G.s.stats.guestsNow = Math.max(1, (b.gaster || 0) - 5);   // färre gäster än bästa: inget nytt
  const nu = Date.now; Date.now = () => nu() + 20000; gc.kolla(G); Date.now = nu; await new Promise((r) => setTimeout(r, 50));
  const igen = window.__gc.skickat.slice(); window.__gc.skickat = [];
  // ny vecka
  b.v = gc.veckaNr() - 1; localStorage.setItem('dinozoo.gc', JSON.stringify(b));
  Date.now = () => nu() + 40000; gc.kolla(G); Date.now = nu; await new Promise((r) => setTimeout(r, 50));
  return { fore, igen, nyVecka: window.__gc.skickat.slice(), efter: JSON.parse(localStorage.getItem('dinozoo.gc')) };
});
console.log('varv 2', JSON.stringify(r2));
if (r2.igen.length) fel.push('skickade samma poäng igen: ' + JSON.stringify(r2.igen));
if (!(r2.nyVecka.length === 1 && r2.nyVecka[0].lista.endsWith('weekly_guests'))) fel.push('ny vecka: ' + JSON.stringify(r2.nyVecka));
await p.evaluate(() => window.__dz.G.openPause ? window.__dz.G.openPause() : window.__dz.G.menus.show('pause'));
await p.waitForTimeout(400); await p.screenshot({ path: OUT + LANG + '-gc-1-paus.png' });
const knapp = await p.evaluate(() => { const u = window.__dz.ui, r = u.named.get('pause_topp'); if (!r) return null; const k = u.S / devicePixelRatio; return [(r.x + r.w / 2) * k, (r.y + r.h / 2) * k]; });
if (!knapp) fel.push('ingen knapp Topplistor i pausmenyn');
else {
  await p.mouse.click(knapp[0], knapp[1]); await p.waitForTimeout(300);
  const v = await p.evaluate(() => window.__gc.visa);
  if (v !== 1) fel.push('knappen öppnade inte topplistorna: ' + v);
}
await p.close();
// utan plugin (webben, gamla byggen): ingen knapp
const q = await sida(false);
await q.evaluate(() => window.__dz.G.openPause ? window.__dz.G.openPause() : window.__dz.G.menus.show('pause'));
await q.waitForTimeout(400); await q.screenshot({ path: OUT + LANG + '-gc-2-paus-webb.png' });
if (await q.evaluate(() => !!window.__dz.ui?.named?.get?.('pause_topp'))) fel.push('knappen syns på webben');
await q.close();
console.log(errs.length ? 'SIDFEL ' + [...new Set(errs)].join(' | ') : 'inga sidfel');
console.log(fel.length ? '✗ ' + fel.join(' · ') : '✓ Game Center fungerar');
await b.close(); srv.close(); process.exit(fel.length || errs.length ? 1 : 0);
