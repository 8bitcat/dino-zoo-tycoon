// Prov (rapport 2, r2p7): betygsfrågan efter en sällsynt eller mutant kläckning, från tredje speltillfället. Sidan får en
// låtsad betygsplugin (window.__rateTest). Kollar att frågan inte kommer under de två första speltillfällena, inte efter
// en vanlig kläckning, att den kommer när kläckrutan stängts (inte medan den syns) och högst en gång på 120 dagar.
//   node tools/prov/betyg.mjs
import { chromium } from 'playwright';
import { startServer } from '../serve.mjs';
import { bygg } from '../visningspark.mjs';
const PORT = 9600 + Math.floor(Math.random() * 90);
const srv = await startServer(PORT);
const b = await chromium.launch();
const fel = [], errs = [];
async function sida(sessions, rate = null) {
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
  p.on('pageerror', (e) => errs.push(e.message));
  await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  await p.addInitScript(([n, rate]) => {
    localStorage.setItem('dinozoo.lang', 'sv'); localStorage.setItem('dinozoo.guide', '{"done":true}');
    localStorage.setItem('dinozoo.prog', JSON.stringify({ days: ['2026-12-21'], happy: 0, sessions: n - 1, guideSess: 0, starterShown: 1 }));
    if (rate) localStorage.setItem('dinozoo.rate', JSON.stringify(rate));
    window.__rq = 0; window.__rateTest = { requestReview: async () => { window.__rq++; } };
  }, [sessions, rate]);
  await p.goto(`http://127.0.0.1:${PORT}/index.html?lang=sv&vinter=0&eld=0`);
  await p.waitForFunction(() => window.__dz?.scene === 'start');
  await p.evaluate(bygg); await p.evaluate(() => window.__dz.G.play());
  await p.waitForTimeout(600); await p.evaluate(() => window.__dz.G.menus.closeAll());
  return p;
}
const tryckHem = async (p) => {
  const xy = await p.evaluate(() => { const u = window.__dz.ui, r = u.named.get('hatch_home'); if (!r) return null; const k = u.S / devicePixelRatio; return [(r.x + r.w / 2) * k, (r.y + r.h / 2) * k]; });
  if (xy) { await p.mouse.click(xy[0], xy[1]); } await p.waitForTimeout(1200);
};
const rq = (p) => p.evaluate(() => window.__rq);
const tre = async (p) => { for (let i = 0; i < 3; i++) { await p.mouse.click(422, 195); await p.waitForTimeout(150); } await p.waitForTimeout(2500); };
async function kor(sessions, sp, mut, rate) {
  const p = await sida(sessions, rate);
  await p.evaluate(([sp, mut]) => { const M = window.__dz.G.menus; M.show('hatch', { res: { ok: true, sp, mut: mut || null, dino: { id: 'x1', sp }, egg: { kind: sp } }, t: 0, taps: 0, egg: { kind: sp } }); }, [sp, mut]);
  await p.waitForTimeout(200);
  await tre(p);
  const under = await rq(p);
  await tryckHem(p);
  const efter = await rq(p);
  await p.close();
  return { under, efter };
}
// rex = legendarisk, proto = vanlig
const r1 = await kor(2, 'rex', null);
if (r1.efter) fel.push('frågan kom på andra speltillfället');
const r2 = await kor(3, 'proto', null);
if (r2.efter) fel.push('frågan kom efter en vanlig kläckning');
const r3 = await kor(3, 'rex', null);
if (r3.under) fel.push('frågan kom medan kläckrutan syntes');
if (r3.efter !== 1) fel.push('ingen fråga efter sällsynt kläckning: ' + r3.efter);
const r4 = await kor(3, 'proto', 'gold');
if (r4.efter !== 1) fel.push('ingen fråga efter mutant kläckning: ' + r4.efter);
const r5 = await kor(5, 'rex', null, { last: Date.now() - 10 * 864e5, n: 1 });
if (r5.efter) fel.push('frågan kom igen inom 120 dagar');
console.log(JSON.stringify({ r1, r2, r3, r4, r5 }));
console.log(errs.length ? 'SIDFEL ' + [...new Set(errs)].join(' | ') : 'inga sidfel');
console.log(fel.length ? '✗ ' + fel.join(' · ') : '✓ betygsfrågan kommer rätt');
await b.close(); srv.close(); process.exit(fel.length || errs.length ? 1 : 0);
