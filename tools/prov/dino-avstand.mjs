// Prov (rapport 2, r2a4): hur ofta står två dinosaurier i samma inhägnad ovanpå varandra? Visningsparken, 300 s speltid.
//   node tools/prov/dino-avstand.mjs  →  andel mätpunkter med överlapp per par
import { chromium } from 'playwright';
import { startServer } from '../serve.mjs';
import { bygg } from '../visningspark.mjs';
const PORT = 9500 + Math.floor(Math.random() * 90);
const srv = await startServer(PORT);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 844, height: 390 } });
await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
await p.goto(`http://127.0.0.1:${PORT}/index.html`);
await p.waitForFunction(() => window.__dz?.scene === 'start');
await p.evaluate(bygg); await p.evaluate(() => window.__dz.G.play());
const r = await p.evaluate(async () => {
  const { SPECIES } = await import('/js/data.js');
  const G = window.__dz.G, s = G.s; let par = 0, over = 0;
  for (let t = 0; t < 3000; t++) {
    G.sim.update(0.1);
    if (t % 10) continue;
    for (const a of s.dinos) for (const c of s.dinos) {
      if (a.id >= c.id || a.enc !== c.enc || !a.enc) continue;
      par++;
      const w = 4 + 3 * Math.min(SPECIES[a.sp].size, SPECIES[c.sp].size);
      if (Math.abs(a.x - c.x) < w && Math.abs(a.y - c.y) < w * 0.5) over++;
    }
  }
  return { par, over, andel: +(over / par * 100).toFixed(1) };
});
console.log(JSON.stringify(r));
await b.close(); srv.close(); process.exit(0);
