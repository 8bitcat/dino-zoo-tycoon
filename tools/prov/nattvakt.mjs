// Prov (rapport 2, r2s3): nattvakten. Utan vakt tjänar parken i 2 h medan man är borta, med en i 4 h och med två i 8 h.
// Vakten går att anställa i personalrutan och går runt i parken. «Välkommen tillbaka» visar taket.
//   node tools/prov/nattvakt.mjs [lang]   → skärmbilder i tools/prov/ut/
import fs from 'node:fs';
import { chromium } from 'playwright';
import { startServer } from '../serve.mjs';
import { bygg } from '../visningspark.mjs';
const LANG = process.argv[2] || 'sv';
const OUT = 'tools/prov/ut/'; fs.mkdirSync(OUT, { recursive: true });
const PORT = 9400 + Math.floor(Math.random() * 90);
const srv = await startServer(PORT);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
const errs = [], fel = []; p.on('pageerror', (e) => errs.push(e.message));
await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
await p.addInitScript((l) => { localStorage.setItem('dinozoo.lang', l); localStorage.setItem('dinozoo.guide', '{"done":true}'); }, LANG);
await p.goto(`http://127.0.0.1:${PORT}/index.html?lang=${LANG}&vinter=0&eld=0`);
await p.waitForFunction(() => window.__dz?.scene === 'start');
await p.evaluate(bygg); await p.evaluate(() => window.__dz.G.play());
await p.waitForTimeout(1500);
// tre fall: 0, 1 och 2 vakter, borta i 10 h
const fall = await p.evaluate(() => {
  const G = window.__dz.G, s = G.s; G.menus.closeAll();
  s.staff = s.staff.filter((q) => q.role !== 'guard'); s.stats.lastIncome = 24000; s.stats.lastCost = 0;
  const ut = [];
  for (let n = 0; n < 3; n++) {
    if (n) { const q = G.sim.act('hire', 'guard'); if (!q.ok) return { fel: q.why }; }
    s.lastSeen = Date.now() - 10 * 3600000;
    const o = G.sim.offline(); ut.push({ vakter: n, capH: o?.capH, capped: o?.capped, cash: o?.cash });
  }
  return ut;
});
console.log(JSON.stringify(fall));
if (fall.fel || fall[0].capH !== 2 || fall[1].capH !== 4 || fall[2].capH !== 8) fel.push('taket: ' + JSON.stringify(fall));
else if (Math.abs(fall[1].cash / fall[0].cash - 2) > 0.05 || Math.abs(fall[2].cash / fall[0].cash - 4) > 0.05) fel.push('pengarna följer inte taket');
const vakt = await p.evaluate(() => window.__dz.G.sim.walkers.filter((w) => w.role === 'guard').length);
if (vakt !== 2) fel.push('vakterna går inte i parken: ' + vakt);
await p.waitForTimeout(2500);
await p.screenshot({ path: OUT + LANG + '-vakt-1-park.png' });
await p.evaluate(() => window.__dz.G.menus.show('staff'));
await p.waitForTimeout(400); await p.screenshot({ path: OUT + LANG + '-vakt-2-personal.png' });
// välkommen tillbaka med en vakt, borta 10 h
await p.evaluate(() => { const G = window.__dz.G, s = G.s; G.menus.closeAll(); s.staff = s.staff.filter((q) => q.role !== 'guard'); G.sim.act('hire', 'guard'); s.lastSeen = Date.now() - 10 * 3600000; G.menus.show('offline', G.sim.offline()); });
await p.waitForTimeout(400); await p.screenshot({ path: OUT + LANG + '-vakt-3-tillbaka.png' });
// vakten på nära håll
await p.evaluate(() => { const G = window.__dz.G; G.menus.closeAll(); const w = G.sim.walkers.find((q) => q.role === 'guard'); G.game.cam.z = Math.max(G.game.cam.z, 3); G.game.center(w.x, w.y); });
await p.waitForTimeout(500); await p.screenshot({ path: OUT + LANG + '-vakt-4-figur.png' });
console.log(errs.length ? 'SIDFEL ' + [...new Set(errs)].join(' | ') : 'inga sidfel');
console.log(fel.length ? '✗ ' + fel.join(' · ') : '✓ nattvakten fungerar');
await b.close(); srv.close(); process.exit(fel.length || errs.length ? 1 : 0);
