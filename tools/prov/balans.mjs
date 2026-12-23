// Prov (balansrundan 22 dec 2026): bortapengarna, priset för att hoppa över väntan, första hoppet gratis, gåvobonusen,
// beloppet i pengar på bärnstensknapparna, högst ett erbjudande per pass och en sparfil från 1.3.10 (utan de nya fälten).
//   node tools/prov/balans.mjs [lang]   → skärmbilder i tools/prov/ut/
import fs from 'node:fs';
import { chromium } from 'playwright';
import { startServer } from '../serve.mjs';
import { bygg } from '../visningspark.mjs';
const LANG = process.argv[2] || 'sv', OUT = 'tools/prov/ut/' + LANG + '-balans-'; fs.mkdirSync('tools/prov/ut/', { recursive: true });
const PORT = 9700 + Math.floor(Math.random() * 90), srv = await startServer(PORT), b = await chromium.launch(), fel = [], errs = [];
const kolla = (ok, vad) => { console.log((ok ? '✓ ' : '✗ ') + vad); if (!ok) fel.push(vad); };
async function sida(minne, qs = 'vinter=0&eld=0') {
  const c = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  await p.addInitScript(([l, m]) => { if (!sessionStorage.satt) { sessionStorage.satt = 1; localStorage.setItem('dinozoo.lang', l); for (const [k, v] of Object.entries(m)) localStorage.setItem(k, v); }
    const NativePurchases = { getProducts: async ({ productIdentifiers }) => ({ products: productIdentifiers.map((id) => ({ identifier: id, price: 12, priceString: '12,00 kr', currencyCode: 'SEK' })) }), getPurchases: async () => ({ purchases: [] }), restorePurchases: async () => {}, addListener: () => {} };
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: { NativePurchases } }; }, [LANG, minne]);
  await p.goto(`http://127.0.0.1:${PORT}/index.html?lang=${LANG}&${qs}`); await p.waitForFunction(() => window.__dz?.scene === 'start'); return p;
}
const klar = { 'dinozoo.guide': '{"done":true}', 'dinozoo.gavor': '{"ix":3,"last":"2020-01-01","streak":4,"best":6}' };
const p = await sida({ ...klar, 'dinozoo.prog': '{"days":[],"sessions":0,"happy":0,"starterShown":1}' });
await p.evaluate(bygg); await p.evaluate(() => window.__dz.G.play()); await p.waitForTimeout(1200);
const r = await p.evaluate(async () => {
  const S = await import('/js/sim.js'), U = await import('/js/utgravning.js'), K = await import('/js/shop.js'), V = await import('/js/gavor.js'), G = window.__dz.G, s = G.s, ut = {}; G.menus.closeAll();
  ut.hopp = [1, 5, 10, 30].map((m) => S.speedCost(m * 60000)); ut.grav = [1, 3, 8].map((h) => { s.dig = { site: 'desert', t0: Date.now(), dur: h * 3600000 }; return U.hemNuCost(s); }); s.dig = null;
  // en bortagåva räknas inte i nästa bortagåva
  s.staff = []; s.stats.driftDay = 0; G.sim.give({ cash: 100000 }); G.sim.newDay(); s.lastSeen = Date.now() - 3 * 3600000; ut.gava = (G.sim.offline()?.cash) || 0;
  // gammal sparfil: lastDrift saknas
  delete s.stats.lastDrift; s.stats.lastIncome = 15000; s.stats.lastCost = 0; s.lastSeen = Date.now() - 3 * 3600000; ut.gammal = G.sim.offline().cash;
  ut.kr = [K.amberIPengar(10), K.amberIPengar(30)]; ut.bonus = V.preview().bonus; ut.svit = V.streakNow();
  delete s.hoppat; s.amber = 50; s.incub = [null]; s.eggs = [{ id: 'x1', kind: 'mystery', sure: true }, { id: 'x2', kind: 'rex', sure: true }]; G.sim.act('incubate', 'x1'); G.menus.show('hatchery'); return ut;
});
console.log(JSON.stringify(r));
kolla(r.hopp.join() === '1,4,6,11', 'hoppa över: 1, 5, 10, 30 min = 1, 4, 6, 11'); kolla(r.grav.join() === '15,38,76', 'hem nu: 1, 3, 8 h = 15, 38, 76');
kolla(r.gava === 0, 'en gåva på 100 000 räknas inte i bortapengarna (' + r.gava + ')'); kolla(Math.abs(r.gammal - 100 * 7200 * 0.035) < 2, 'gammal sparfil får bortapengar (' + r.gammal + ')');
kolla(Math.abs(r.bonus - 0.6) < 0.001 && r.svit === 0, 'missade dagar: bonusen är kvar (' + r.bonus + ')'); kolla(r.kr[0] === '3,00 kr' && r.kr[1] === '9,00 kr', 'bärnsten i pengar: ' + r.kr);
const bild = async (n) => { await p.waitForTimeout(450); await p.screenshot({ path: OUT + n + '.png' }); };
const tryck = async (n) => { const k = await p.evaluate((n) => { const u = window.__dz.ui, q = u.named.get(n), k = u.S / devicePixelRatio; return q ? [(q.x + q.w / 2) * k, (q.y + q.h / 2) * k] : null; }, n); if (!k) { fel.push('ingen knapp ' + n); return; } await p.mouse.click(...k); await p.waitForTimeout(400); };
await bild('1-gratis'); await tryck('hatch_now_0');
let l = await p.evaluate(() => { const s = window.__dz.G.s; return { amber: s.amber, hoppat: s.hoppat, klar: Date.now() >= s.incub[0].t0 + s.incub[0].dur }; }); kolla(l.amber === 50 && l.hoppat && l.klar, 'första hoppet gratis ' + JSON.stringify(l));
await p.evaluate(() => { const G = window.__dz.G; G.s.incub = [null]; G.sim.act('incubate', 'x2'); }); await bild('2-klackeri'); await tryck('hatch_now_0');
l = await p.evaluate(() => window.__dz.G.s.amber); kolla(l === 39, 'andra hoppet (30 min) kostar 11: ' + l);
await p.evaluate(() => window.__dz.G.menus.show('shop', 'eggs')); await bild('3-aggbutik'); await p.evaluate(() => window.__dz.G.menus.show('shop')); await bild('4-butik');
await p.evaluate(() => { const G = window.__dz.G; G.menus.closeAll(); G.menus.show('offline', { cash: 1234, sec: 9000, capH: 2, capped: false, eggs: 1, guests: 23 }); }); await bild('5-tillbaka');
await p.evaluate(() => { const G = window.__dz.G; G.menus.closeAll(); G.s.dig = { site: 'swamp', t0: Date.now(), dur: 3 * 3600000 }; G.menus.show('dig'); }); await bild('6-grav');
await p.evaluate(() => { const G = window.__dz.G; G.menus.closeAll(); G.menus.show('starter'); }); await bild('7-startpaket'); await p.evaluate(() => { const G = window.__dz.G; G.menus.closeAll(); G.menus.show('daily'); }); await bild('8-gava');
// högst ett erbjudande per pass: startpaketet först, vinterrutan inte samma pass fast spelaren går ut och in igen
const q = await sida({ ...klar, 'dinozoo.prog': '{"days":[],"sessions":3,"happy":0,"guideSess":1}' }, 'vinter=1&eld=0'); await q.evaluate(bygg);
await q.evaluate(() => { const G = window.__dz.G; G.s.stats.hatched ||= 1; window.__sett = []; const f = G.menus.show; G.menus.show = (n, a) => { window.__sett.push(n); return f(n, a); }; G.play(); }); await q.waitForTimeout(4500);
await q.evaluate(() => { const G = window.__dz.G; G.menus.closeAll(); window.__dz.prog.starterShown = 1; G.goto('start'); }); await q.waitForTimeout(500); await q.evaluate(() => window.__dz.G.play()); await q.waitForTimeout(4000);
const sett = await q.evaluate(() => window.__sett.filter((n) => ['starter', 'vinter', 'eld'].includes(n))); kolla(sett.join() === 'starter', 'ett erbjudande per pass: ' + sett);
kolla(await q.evaluate(() => !!window.balans8 && JSON.parse(localStorage.getItem('balans8') || '{"t":1}').t >= 0), 'balans8 laddad');
kolla(!errs.length, 'inga sidfel ' + [...new Set(errs)].join(' | ')); console.log(fel.length ? '✗ ' + fel.join(' · ') : '✓ balansprovet godkänt');
await b.close(); srv.close(); process.exit(fel.length ? 1 : 0);
