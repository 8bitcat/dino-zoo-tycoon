// Prov (rapport 2, r2p4): «Välkommen tillbaka» med «Dubbla · 10». Kollar att Hämta ger det parken tjänade, att Dubbla
// ger dubbelt och kostar 10 bärnsten, att en spelare med för lite bärnsten hamnar i butiken utan att något dras, och
// att rutan inte går att ta ut två gånger.   node tools/prov/dubbla.mjs [lang]   → skärmbilder i tools/prov/ut/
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
const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
p.on('pageerror', (e) => errs.push(e.message));
await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
await p.addInitScript((l) => { localStorage.setItem('dinozoo.lang', l); localStorage.setItem('dinozoo.guide', '{"done":true}'); }, LANG);
await p.goto(`http://127.0.0.1:${PORT}/index.html?lang=${LANG}&vinter=0&eld=0`);
await p.waitForFunction(() => window.__dz?.scene === 'start');
await p.evaluate(bygg); await p.evaluate(() => window.__dz.G.play());
await p.waitForTimeout(600);
const knapp = (n) => p.evaluate((n) => { const u = window.__dz.ui, r = u.named.get(n); if (!r) return null; const k = u.S / devicePixelRatio; return [(r.x + r.w / 2) * k, (r.y + r.h / 2) * k]; }, n);
const tryck = async (n) => { const xy = await knapp(n); if (!xy) { fel.push('ingen knapp ' + n); return; } await p.mouse.click(xy[0], xy[1]); await p.waitForTimeout(350); };
const lage = () => p.evaluate(() => { const G = window.__dz.G; return { cash: G.s.cash, amber: G.s.amber, open: G.menus.open }; });
const visa = async (amber) => { await p.evaluate((am) => { const G = window.__dz.G; G.menus.closeAll(); G.s.amber = am; G.menus.show('offline', { cash: 1234, sec: 9000, capH: 2, capped: false, eggs: 1, guests: 23 }); }, amber); await p.waitForTimeout(400); };
// 1) Dubbla med nog bärnsten
await visa(50); await p.screenshot({ path: OUT + LANG + '-dubbla-1-ruta.png' });
let f = await lage(); await tryck('offline_dubbla'); let e = await lage();
console.log('dubbla', JSON.stringify(f), '→', JSON.stringify(e));
if (e.cash - f.cash !== 2468) fel.push('dubbla gav ' + (e.cash - f.cash));
if (f.amber - e.amber !== 10) fel.push('dubbla kostade ' + (f.amber - e.amber));
if (e.open !== 'reward') fel.push('ingen tackruta efter dubbla: ' + e.open);
await p.screenshot({ path: OUT + LANG + '-dubbla-2-tack.png' });
// 2) för lite bärnsten: butiken, inget dras
await visa(5); f = await lage(); await tryck('offline_dubbla'); e = await lage();
console.log('för lite', JSON.stringify(f), '→', JSON.stringify(e));
if (e.open !== 'shop') fel.push('butiken öppnades inte: ' + e.open);
if (e.cash !== f.cash || e.amber !== f.amber) fel.push('något drogs utan bärnsten');
// tillbaka till rutan och Hämta
await p.evaluate(() => window.__dz.G.menus.hide()); await p.waitForTimeout(300);
if ((await lage()).open !== 'offline') fel.push('rutan kom inte tillbaka efter butiken');
f = await lage(); await tryck('offline_ok'); e = await lage();
if (e.cash - f.cash !== 1234) fel.push('hämta gav ' + (e.cash - f.cash));
if (e.open === 'offline') fel.push('rutan stängdes inte');
console.log(errs.length ? 'SIDFEL ' + [...new Set(errs)].join(' | ') : 'inga sidfel');
console.log(fel.length ? '✗ ' + fel.join(' · ') : '✓ dubbla fungerar');
await b.close(); srv.close(); process.exit(fel.length || errs.length ? 1 : 0);
