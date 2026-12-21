// Prov (rapport 2, r2p2): Frostpaketet. Sidan får en låtsad NativePurchases-plugin. Kollar att paketet syns i
// vinterrutan och äggbutiken på vintern (och inte annars), att köpet ger 3 vinterägg, 150 bärnsten och en gratis
// julmarknad, att julmarknaden då byggs utan mynt (även efter vintern) och att paketet försvinner när det är köpt.
//   node tools/prov/frostpaket.mjs [lang]   → skärmbilder i tools/prov/ut/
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
async function sida(vinter, kop = null) {
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
  p.on('pageerror', (e) => errs.push(e.message));
  await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  await p.addInitScript(([l, kop]) => {
    localStorage.setItem('dinozoo.lang', l); localStorage.setItem('dinozoo.guide', '{"done":true}');
    if (kop) localStorage.setItem('dinozoo.kop', kop);
    const NativePurchases = {
      getProducts: async ({ productIdentifiers }) => ({ products: productIdentifiers.map((id) => ({ identifier: id, price: 29, priceString: '29 kr', currencyCode: 'SEK' })) }),
      purchaseProduct: async ({ productIdentifier }) => ({ productIdentifier, transactionId: 't' + Math.random() }),
      getPurchases: async () => ({ purchases: [] }), restorePurchases: async () => {}, addListener: () => {},
    };
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: { NativePurchases } };
  }, [LANG, kop]);
  await p.goto(`http://127.0.0.1:${PORT}/index.html?lang=${LANG}&vinter=${vinter}&eld=0`);
  await p.waitForFunction(() => window.__dz?.scene === 'start');
  await p.evaluate(bygg); await p.evaluate(() => window.__dz.G.play());
  await p.waitForTimeout(600);
  await p.evaluate(() => window.__dz.G.menus.closeAll());
  return p;
}
const knapp = (p, n) => p.evaluate((n) => { const u = window.__dz.ui, r = u.named.get(n); if (!r) return null; const k = u.S / devicePixelRatio; return [(r.x + r.w / 2) * k, (r.y + r.h / 2) * k]; }, n);
const visa = async (p, ...a) => { await p.evaluate((a) => { const m = window.__dz.G.menus; m.closeAll(); m.show(...a); }, a); await p.waitForTimeout(350); };

// --- vinter, inte köpt
const p = await sida(1);
await visa(p, 'vinter'); await p.screenshot({ path: OUT + LANG + '-frost-1-vinterrutan.png' });
if (!(await knapp(p, 'iap_frostpack'))) fel.push('inget Frostpaket i vinterrutan');
await visa(p, 'shop'); await p.screenshot({ path: OUT + LANG + '-frost-2-erbjudanden.png' });
await visa(p, 'shop', 'eggs'); await p.screenshot({ path: OUT + LANG + '-frost-3-aggbutik.png' });
const k = await knapp(p, 'iap_frostpack');
if (!k) fel.push('inget Frostpaket i äggbutiken');
const fore = await p.evaluate(() => { const s = window.__dz.G.s; return { amber: s.amber, agg: s.eggs.filter((e) => e.kind === 'winter').length }; });
if (k) { await p.mouse.click(k[0], k[1]); await p.waitForTimeout(500); }
await p.screenshot({ path: OUT + LANG + '-frost-4-tack.png' });
const efter = await p.evaluate(() => { const s = window.__dz.G.s; return { amber: s.amber, agg: s.eggs.filter((e) => e.kind === 'winter').length, gratis: s.gratis?.kiosk_xmas || 0, open: window.__dz.G.menus.open }; });
console.log('före', JSON.stringify(fore), 'efter', JSON.stringify(efter));
if (efter.amber - fore.amber !== 150) fel.push('bärnsten +' + (efter.amber - fore.amber));
if (efter.agg - fore.agg !== 3) fel.push('vinterägg +' + (efter.agg - fore.agg));
if (efter.gratis !== 1) fel.push('gratis julmarknad ' + efter.gratis);
if (efter.open !== 'reward') fel.push('ingen tackruta: ' + efter.open);
// gratis julmarknad: utan mynt
const bygge = await p.evaluate(() => {
  const G = window.__dz.G, s = G.s; s.cash = 0;
  for (let y = 2; y < 60; y++) for (let x = 2; x < 80; x++) { const r = G.sim.act('build', 'kiosk_xmas', x, y); if (r.ok) return { ok: true, fri: r.fri, cash: s.cash, kvar: s.gratis.kiosk_xmas }; }
  return { ok: false };
});
console.log('bygge', JSON.stringify(bygge));
if (!bygge.ok || bygge.cash !== 0 || bygge.kvar !== 0) fel.push('gratisbygget: ' + JSON.stringify(bygge));
const igen = await p.evaluate(() => { const s = window.__dz.G.s; s.cash = 0; for (let y = 2; y < 60; y++) for (let x = 2; x < 80; x++) { const r = window.__dz.G.sim.act('build', 'kiosk_xmas', x, y); if (r.ok) return true; if (r.money) return false; } return null; });
if (igen) fel.push('andra julmarknaden byggdes också gratis');
// köpt: syns inte längre
await visa(p, 'vinter'); await p.screenshot({ path: OUT + LANG + '-frost-5-vinterrutan-kopt.png' });
if (await knapp(p, 'iap_frostpack')) fel.push('Frostpaketet syns fast det är köpt');
await p.close();

// --- inte vinter: inget Frostpaket, men en kvarvarande gratislapp går att bygga
const q = await sida(0);
await visa(q, 'shop'); await q.screenshot({ path: OUT + LANG + '-frost-6-erbjudanden-ej-vinter.png' });
if (await knapp(q, 'iap_frostpack')) fel.push('Frostpaketet syns utanför vintern');
const ute = await q.evaluate(() => { const G = window.__dz.G, s = G.s; s.gratis = { kiosk_xmas: 1 }; for (let y = 2; y < 60; y++) for (let x = 2; x < 80; x++) { const r = G.sim.act('build', 'kiosk_xmas', x, y); if (r.ok) return 'ok'; if (r.why?.[0] === 'Only in winter') return 'bara vinter'; } return 'ingen plats'; });
if (ute !== 'ok') fel.push('gratislappen efter vintern: ' + ute);
await q.close();

console.log(errs.length ? 'SIDFEL ' + [...new Set(errs)].join(' | ') : 'inga sidfel');
console.log(fel.length ? '✗ ' + fel.join(' · ') : '✓ Frostpaketet fungerar');
await b.close(); srv.close(); process.exit(fel.length || errs.length ? 1 : 0);
