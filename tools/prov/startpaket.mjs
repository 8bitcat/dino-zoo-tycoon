// Prov (rapport 2, r2p3): startpaketet tidigare och med stenmurar. Kollar att paketet inte visas samma speltillfälle
// som guiden blev klar, att det visas nästa gång (efter första kläckningen), att en spelare som klarade guiden före
// den här versionen får det direkt, och att köpet ger stenmurarna (forskningen r_stone) utöver mynt, ägg och bärnsten.
//   node tools/prov/startpaket.mjs [lang]   → skärmbilder i tools/prov/ut/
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
// prog = sparad speltillfällesräkning före starten (main.js räknar upp sessions med 1 vid start)
async function sida(prog) {
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
  p.on('pageerror', (e) => errs.push(e.message));
  await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  await p.addInitScript(([l, prog]) => {
    localStorage.setItem('dinozoo.lang', l); localStorage.setItem('dinozoo.guide', '{"done":true}');
    localStorage.setItem('dinozoo.prog', JSON.stringify({ days: [], happy: 0, ...prog }));
    const NativePurchases = {
      getProducts: async ({ productIdentifiers }) => ({ products: productIdentifiers.map((id) => ({ identifier: id, price: 19, priceString: '19 kr', currencyCode: 'SEK' })) }),
      purchaseProduct: async ({ productIdentifier }) => ({ productIdentifier, transactionId: 't' + Math.random() }),
      getPurchases: async () => ({ purchases: [] }), restorePurchases: async () => {}, addListener: () => {},
    };
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: { NativePurchases } };
  }, [LANG, prog]);
  await p.goto(`http://127.0.0.1:${PORT}/index.html?lang=${LANG}&vinter=0&eld=0`);
  await p.waitForFunction(() => window.__dz?.scene === 'start');
  // en park med en kläckt dino men utan stenmurar
  await p.evaluate(bygg);
  await p.evaluate(() => { const s = window.__dz.G.s; s.research.done = s.research.done.filter((id) => id !== 'r_stone'); s.stats.hatched = Math.max(1, s.stats.hatched || 0); s.stats.nestEggs = 0; });
  await p.evaluate(() => window.__dz.G.play());
  await p.waitForTimeout(4500);
  return p;
}
const oppen = (p) => p.evaluate(() => window.__dz.G.menus.open);
// 1) samma speltillfälle som guiden blev klar: inget paket
const a = await sida({ sessions: 1, guideSess: 2 });
if ((await oppen(a)) === 'starter') fel.push('paketet visades samma gång som guiden blev klar');
await a.close();
// 2) andra speltillfället efter guiden: paketet visas, fast inget boägg och bara andra starten
const p = await sida({ sessions: 1, guideSess: 1 });
const o = await oppen(p);
await p.screenshot({ path: OUT + LANG + '-start-1-erbjudande.png' });
if (o !== 'starter') fel.push('paketet visades inte andra gången: ' + o);
const k = await p.evaluate(() => { const u = window.__dz.ui, r = u.named.get('iap_starter'); if (!r) return null; const k = u.S / devicePixelRatio; return [(r.x + r.w / 2) * k, (r.y + r.h / 2) * k]; });
if (!k) fel.push('ingen köpknapp');
else {
  await p.mouse.click(k[0], k[1]); await p.waitForTimeout(600);
  await p.screenshot({ path: OUT + LANG + '-start-2-tack.png' });
  const r = await p.evaluate(() => { const s = window.__dz.G.s; return { sten: s.research.done.includes('r_stone'), trike: s.eggs.some((e) => e.kind === 'trike'), open: window.__dz.G.menus.open }; });
  console.log('efter köp', JSON.stringify(r));
  if (!r.sten) fel.push('stenmurarna kom inte med');
  if (!r.trike) fel.push('inget Triceratopsägg');
  if (r.open !== 'reward') fel.push('ingen tackruta');
}
await p.close();
// 3) guiden klar före den här versionen (inget guideSess): paketet visas direkt
const c = await sida({ sessions: 3 });
if ((await oppen(c)) !== 'starter') fel.push('spelare från förra versionen fick inget paket: ' + (await oppen(c)));
await c.close();
console.log(errs.length ? 'SIDFEL ' + [...new Set(errs)].join(' | ') : 'inga sidfel');
console.log(fel.length ? '✗ ' + fel.join(' · ') : '✓ startpaketet fungerar');
await b.close(); srv.close(); process.exit(fel.length || errs.length ? 1 : 0);
