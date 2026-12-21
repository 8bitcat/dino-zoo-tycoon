// Granskningsbilden till Frostpaketet (rapport 2, r2p2): äggbutiken på vintern med Frostpaketet längst ner, engelska,
// iPhone 2208×1242 JPEG.   node tools/iap-bild-frost.mjs → app/store/iap/frostpack.jpg
//   (laddas upp med node app/tools/asc-iap.mjs bild app/store/iap/frostpack.jpg frostpack)
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from './serve.mjs';
import { bygg } from './visningspark.mjs';
const PORT = 8900 + Math.floor(Math.random() * 80), UT = 'app/store/iap/frostpack.jpg';
fs.mkdirSync('app/store/iap', { recursive: true });
const srv = await startServer(PORT);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 736, height: 414 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'en-US' });
await p.addInitScript(() => { localStorage.setItem('dinozoo.lang', 'en'); localStorage.setItem('dinozoo.guide', '{"done":true}'); });
await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
await p.goto(`http://127.0.0.1:${PORT}/index.html?lang=en&testkop=1&vinter=1&eld=0`);
await p.waitForFunction(() => window.__dz?.scene === 'start');
await p.evaluate(bygg); await p.evaluate(() => { const G = window.__dz.G; G.persist = () => {}; G.play(); });
await p.waitForTimeout(600);
await p.evaluate(() => { const m = window.__dz.G.menus; m.closeAll(); m.show('shop', 'eggs'); });
await p.waitForTimeout(800);
await p.screenshot({ path: UT, type: 'jpeg', quality: 92 });
console.log('✓', UT);
await b.close(); srv.close();
