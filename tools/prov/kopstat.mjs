// Prov (rapport 2, r2p1): köpstatistiken med stats8 version 2. Sidan får en låtsad NativePurchases-plugin.
// Kollar att butiken säger varifrån den öppnades, att ett köp ger kop_start + kop med pris och valuta, att ett
// avbrutet köp ger kop_avbrutet (inte kop), att erbjudandena skickar egen plats och att kop_paborjat är borta.
//   node tools/prov/kopstat.mjs [lang]
import { chromium } from 'playwright';
import { startServer } from '../serve.mjs';
import { bygg } from '../visningspark.mjs';
const LANG = process.argv[2] || 'sv';
const PORT = 9600 + Math.floor(Math.random() * 90);
const srv = await startServer(PORT);
const b = await chromium.launch();
const fel = [], errs = [];
const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
p.on('pageerror', (e) => errs.push(e.message));
await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
await p.addInitScript((l) => {
  localStorage.setItem('dinozoo.lang', l); localStorage.setItem('dinozoo.guide', '{"done":true}');
  window.__np = { avbryt: false };
  const NativePurchases = {
    getProducts: async ({ productIdentifiers }) => ({ products: productIdentifiers.map((id) => ({ identifier: id, price: 29, priceString: '29 kr', currencyCode: 'SEK' })) }),
    purchaseProduct: async ({ productIdentifier }) => { if (window.__np.avbryt) throw new Error('User cancelled'); return { productIdentifier, transactionId: 't' + Math.random() }; },
    getPurchases: async () => ({ purchases: [] }), restorePurchases: async () => {}, addListener: () => {},
  };
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: { NativePurchases } };
}, LANG);
await p.goto(`http://127.0.0.1:${PORT}/index.html?lang=${LANG}&vinter=0&eld=0`);
await p.waitForFunction(() => window.__dz?.scene === 'start');
await p.evaluate(bygg); await p.evaluate(() => window.__dz.G.play());
await p.waitForTimeout(800);
// spela in alla stats8-anrop (shop.js och menus.js slår upp window.stats8 vid varje anrop)
await p.evaluate(() => {
  window.__s8 = [];
  for (const f of ['butik', 'kopStart', 'kop', 'kopAvbrutet', 'kopFel', 'kopVantar', 'aterstall', 'h']) { const o = window.stats8[f]; window.stats8[f] = (...a) => { window.__s8.push([f, ...a]); try { return o(...a); } catch { /* lokalt */ } }; }
});
const klick = async (namn) => {
  const xy = await p.evaluate((n) => { const u = window.__dz.ui, r = u.named.get(n); if (!r) return null; const k = u.S / devicePixelRatio; return [(r.x + r.w / 2) * k, (r.y + r.h / 2) * k]; }, namn);
  if (!xy) { fel.push('ingen knapp ' + namn); return; }
  await p.mouse.click(xy[0], xy[1]); await p.waitForTimeout(300);
};
const M = () => p.evaluate(() => window.__dz.G.menus);
// 1) butiken från parken, köp startpaketet där
await p.evaluate(() => window.__dz.G.openShop()); await p.waitForTimeout(400);
await klick('iap_starter');
await p.waitForTimeout(300); await p.evaluate(() => window.__dz.G.menus.closeAll());
// 2) äggbutiken via kläckeriet
await p.evaluate(() => { const m = window.__dz.G.menus; m.show('hatchery'); m.show('shop', 'eggs'); }); await p.waitForTimeout(300);
await p.evaluate(() => window.__dz.G.menus.closeAll());
// 3) avbrutet köp av Dubbel intäkt
await p.evaluate(() => { window.__np.avbryt = true; window.__dz.G.openShop(); }); await p.waitForTimeout(400);
await klick('iap_dubbel'); await p.waitForTimeout(300);
const s8 = await p.evaluate(() => window.__s8);
console.log(s8.map((x) => JSON.stringify(x)).join('\n'));
const har = (f, ...a) => s8.some((x) => x[0] === f && a.every((v, i) => v === undefined || x[i + 1] === v));
if (!har('butik', 'park')) fel.push('butik(park) saknas');
if (!har('butik', 'hatchery_eggs')) fel.push('butik(hatchery_eggs) saknas');
if (!har('kopStart', 'starter')) fel.push('kopStart(starter) saknas');
if (!har('kop', 'starter', 29, 'SEK')) fel.push('kop(starter, 29, SEK) saknas');
if (!har('kopStart', 'dubbel')) fel.push('kopStart(dubbel) saknas');
if (!har('kopAvbrutet', 'dubbel')) fel.push('kopAvbrutet(dubbel) saknas');
if (har('kop', 'dubbel')) fel.push('avbrutet köp räknades som köp');
if (s8.some((x) => x[0] === 'h' && x[1] === 'kop_paborjat')) fel.push('kop_paborjat skickas fortfarande');
if (await p.evaluate(() => window.stats8.version) !== 2) fel.push('stats8 är inte version 2');
void M;
console.log(errs.length ? 'SIDFEL ' + [...new Set(errs)].join(' | ') : 'inga sidfel');
console.log(fel.length ? '✗ ' + fel.join(' · ') : '✓ köpstatistiken stämmer');
await b.close(); srv.close(); process.exit(fel.length || errs.length ? 1 : 0);
