// Prov (rapport 2, r2p8): «Fler spel» visar Pixel Zoo först, och ett tryck skickar fler_spel_tryck till statistiken.
// Servern svarar med en låtsad lista där Pixel Zoo inte står först.   node tools/prov/flerspel.mjs
import fs from 'node:fs';
import { chromium } from 'playwright';
import { startServer } from '../serve.mjs';
const OUT = 'tools/prov/ut/'; fs.mkdirSync(OUT, { recursive: true });
const PORT = 9600 + Math.floor(Math.random() * 90);
const srv = await startServer(PORT); const b = await chromium.launch();
const fel = [], errs = [];
const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
p.on('pageerror', (e) => errs.push(e.message));
const app = (bundle, namn) => ({ id: '1', bundle, namn, genre: 'Simulation', ikon: '', url: 'https://apps.apple.com/app/id1?ct=' + bundle });
await p.route('https://appar.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ appar: [app('io.eightbitcat.pixelcity', 'Pixelcity'), app('io.eightbitcat.cafetycoon', 'Cafe Tycoon'), app('io.eightbitcat.pixelzoo', 'Pixel Zoo: Wild Park')] }) }));
await p.route(/^https?:\/\/(?!127\.0\.0\.1|appar\.8bitcat)/, (r) => r.abort());
await p.addInitScript(() => { localStorage.setItem('dinozoo.lang', 'sv'); localStorage.setItem('dinozoo.guide', '{"done":true}'); });
await p.goto(`http://127.0.0.1:${PORT}/index.html?lang=sv&vinter=0&eld=0`);
await p.waitForFunction(() => window.__dz?.scene === 'start');
await p.waitForFunction(() => (window.__dz.G.moreGames?.() || []).length > 0, null, { timeout: 10000 });
const forsta = await p.evaluate(() => window.__dz.G.moreGames()[0].namn);
if (forsta !== 'Pixel Zoo: Wild Park') fel.push('först står ' + forsta);
await p.evaluate(() => { window.__s8 = []; const o = window.stats8.flerSpel; window.stats8.flerSpel = (x) => { window.__s8.push(x); }; window.__dz.G.openUrl = () => {}; window.__dz.G.menus.show('more'); });
await p.waitForTimeout(400); await p.screenshot({ path: OUT + 'sv-flerspel.png' });
// tryck på första rutan (övre vänstra)
const xy = await p.evaluate(() => { const u = window.__dz.ui, k = u.S / devicePixelRatio, w = Math.min(420, u.W - 16 - u.safeL - u.safeR), h = Math.min(200, u.H - 18); const x = (u.W - w) >> 1, y = ((u.H - h) >> 1) + 4; return [(x + 40) * k, (y + 30) * k]; });
await p.mouse.click(xy[0], xy[1]); await p.waitForTimeout(200);
const s8 = await p.evaluate(() => window.__s8);
if (!s8.includes('pixelzoo')) fel.push('inget fler_spel_tryck för pixelzoo: ' + JSON.stringify(s8));
console.log(errs.length ? 'SIDFEL ' + [...new Set(errs)].join(' | ') : 'inga sidfel');
console.log(fel.length ? '✗ ' + fel.join(' · ') : '✓ Pixel Zoo står först i Fler spel');
await b.close(); srv.close(); process.exit(fel.length || errs.length ? 1 : 0);
