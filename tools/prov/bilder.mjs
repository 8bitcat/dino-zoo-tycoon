// Skärmbilder av butik, äggbutik, kiosk, kläckeri och gräv, stående 390×844 och liggande 844×390: node tools/prov/bilder.mjs [lang]
import fs from 'node:fs';
import { chromium } from 'playwright';
import { startServer } from '../serve.mjs';
import { bygg } from '../visningspark.mjs';
const LANG = process.argv[2] || 'sv', OUT = 'tools/prov/ut/bild-' + LANG + '-'; fs.mkdirSync('tools/prov/ut', { recursive: true });
const PORT = 9500 + Math.floor(Math.random() * 90), srv = await startServer(PORT), b = await chromium.launch(), errs = [];
for (const [n, width, height] of [['staende', 390, 844], ['liggande', 844, 390]]) {
  const c = await b.newContext({ viewport: { width, height }, deviceScaleFactor: 2 }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  await p.addInitScript((l) => { localStorage.setItem('dinozoo.lang', l); localStorage.setItem('dinozoo.guide', '{"done":true}'); localStorage.setItem('dinozoo.prog', '{"days":[],"sessions":3,"happy":0,"starterShown":1}');
    const NativePurchases = { getProducts: async ({ productIdentifiers }) => ({ products: productIdentifiers.map((id) => ({ identifier: id, price: 12, priceString: '12,00 kr', currencyCode: 'SEK' })) }), getPurchases: async () => ({ purchases: [] }), restorePurchases: async () => {}, addListener: () => {} };
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: { NativePurchases } }; }, LANG);
  await p.goto(`http://127.0.0.1:${PORT}/index.html?lang=${LANG}&vinter=0&eld=0`); await p.waitForFunction(() => window.__dz?.scene === 'start'); await p.evaluate(bygg); await p.evaluate(() => window.__dz.G.play()); await p.waitForTimeout(1500);
  const visa = async (namn, f) => { await p.evaluate(f); await p.waitForTimeout(500); await p.screenshot({ path: OUT + n + '-' + namn + '.png' }); await p.evaluate(() => window.__dz.G.menus.closeAll()); };
  await visa('butik', () => window.__dz.G.menus.show('shop')); await visa('agg', () => window.__dz.G.menus.show('shop', 'eggs'));
  await visa('kiosk', () => { const G = window.__dz.G, o = G.s.objs.find((q) => q.k === 'kiosk_snack') || G.s.objs.find((q) => q.k.startsWith('kiosk')); o.lvl = 7; G.menus.show('obj', o.id); });
  await visa('klackeri', () => { const G = window.__dz.G; G.s.incub = [null]; G.s.eggs = [{ id: 'x1', kind: 'rex', sure: true }, { id: 'x2', kind: 'mystery', sure: true }]; G.sim.act('incubate', 'x1'); G.menus.show('hatchery'); });
  await visa('grav', () => window.__dz.G.menus.show('dig')); await visa('grav-ute', () => { const G = window.__dz.G; G.s.dig = { site: 'cliffs', t0: Date.now(), dur: 8 * 3600000 }; G.menus.show('dig'); }); await c.close();
}
console.log(errs.length ? '✗ sidfel ' + errs.join(' | ') : '✓ bilderna tagna'); await b.close(); srv.close(); process.exit(errs.length ? 1 : 0);
