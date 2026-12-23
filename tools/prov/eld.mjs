// Prov (rapport 2, r2s2): Vulkanveckan. ?eld=1: välkomstrutan visas, eldägget finns i äggbutiken och kan köpas,
// 2000 kläckningar ger ~25 % Glödkam och resten sällsynt eller bättre, glöd syns över parken. ?eld=0: inget eldägg.
//   node tools/prov/eld.mjs [lang]   → skärmbilder i tools/prov/ut/
import fs from 'node:fs';
import { chromium } from 'playwright';
import { startServer } from '../serve.mjs';
import { bygg } from '../visningspark.mjs';
const LANG = process.argv[2] || 'sv';
const OUT = 'tools/prov/ut/'; fs.mkdirSync(OUT, { recursive: true });
const PORT = 9400 + Math.floor(Math.random() * 90);
const srv = await startServer(PORT);
const b = await chromium.launch();
const fel = [], errs = [];
async function sida(eld) {
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
  p.on('pageerror', (e) => errs.push(e.message));
  await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  await p.addInitScript((l) => { localStorage.setItem('dinozoo.lang', l); localStorage.setItem('dinozoo.guide', '{"done":true}'); localStorage.setItem('dinozoo.prog', '{"days":[],"sessions":3,"happy":0,"starterShown":1}'); }, LANG);   // startpaketet redan visat: högst ett erbjudande per pass
  await p.goto(`http://127.0.0.1:${PORT}/index.html?lang=${LANG}&vinter=0&eld=${eld}`);
  await p.waitForFunction(() => window.__dz?.scene === 'start');
  await p.evaluate(bygg); await p.evaluate(() => window.__dz.G.play());
  return p;
}
const pos = (p, nm) => p.evaluate((n) => { const u = window.__dz.ui, r = u.named.get(n); if (!r) return null; const k = u.S / devicePixelRatio; return [(r.x + r.w / 2) * k, (r.y + r.h / 2) * k]; }, nm);
const tap = async (p, nm) => { const q = await pos(p, nm); if (!q) throw new Error('saknas ' + nm); await p.mouse.click(q[0], q[1]); await p.waitForTimeout(400); };

const p = await sida(1);
await p.waitForTimeout(3000);
const open = await p.evaluate(() => window.__dz.G.menus.open);
if (open !== 'eld') fel.push('välkomstrutan visades inte: ' + open);
await p.screenshot({ path: OUT + LANG + '-eld-1-ruta.png' });
await tap(p, 'eld_agg');
await p.waitForTimeout(400);
await p.screenshot({ path: OUT + LANG + '-eld-2-butik.png' });
const kop = await p.evaluate(() => { const G = window.__dz.G, n = G.s.eggs.length, a = G.s.amber; const q = G.sim.act('buyEgg', 'fire'); return { ok: q.ok, egg: G.s.eggs.at(-1)?.kind, n: G.s.eggs.length - n, kostade: a - G.s.amber }; });
if (!kop.ok || kop.egg !== 'fire' || kop.kostade !== 80) fel.push('köpet: ' + JSON.stringify(kop));
const rull = await p.evaluate(async () => { const { SPECIES, RARITY } = await import('/js/data.js'); const G = window.__dz.G; if (!G.s.research.done.includes('r_steel')) G.s.research.done.push('r_steel');
  let ember = 0, lag = 0; for (let i = 0; i < 2000; i++) { const r = G.sim.hatchRoll({ kind: 'fire', sure: true }); if (r.sp === 'ember') ember++; else if (RARITY[SPECIES[r.sp].rar].ord < 2) lag++; } return { ember, lag }; });
if (rull.ember < 400 || rull.ember > 600 || rull.lag) fel.push('oddsen: ' + JSON.stringify(rull));
await p.evaluate(() => window.__dz.G.menus.closeAll());
await p.waitForTimeout(800);
await p.screenshot({ path: OUT + LANG + '-eld-3-park.png' });
await p.close();
const q = await sida(0);
await q.waitForTimeout(2500);
const utan = await q.evaluate(() => { const G = window.__dz.G; const r = G.sim.act('buyEgg', 'fire'); return { open: G.menus.open, ok: r.ok }; });
if (utan.open === 'eld' || utan.ok) fel.push('eldägget går att köpa utanför veckan: ' + JSON.stringify(utan));
console.log(JSON.stringify({ open, kop, rull, utan }));
console.log(errs.length ? 'SIDFEL ' + [...new Set(errs)].join(' | ') : 'inga sidfel');
console.log(fel.length ? '✗ ' + fel.join(' · ') : '✓ Vulkanveckan fungerar');
await b.close(); srv.close(); process.exit(fel.length || errs.length ? 1 : 0);
