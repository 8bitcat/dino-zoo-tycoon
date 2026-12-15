// Granskningsbilden till köpen i App Store Connect: butiken i spelet på en iPhone (2208×1242, JPEG), engelska.
//   node tools/iap-bild.mjs   → app/store/iap/granskning.jpg   (laddas upp med node app/tools/asc-iap.mjs allt / bild)
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const PORT = +(process.env.PP_PORT || 8986);   // aldrig 8792
const UT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'app', 'store', 'iap', 'granskning.jpg');
fs.mkdirSync(path.dirname(UT), { recursive: true });
const srv = await startServer(PORT);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 736, height: 414 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'en-US' });
  await page.addInitScript(() => { try { if (!sessionStorage.getItem('x')) { localStorage.clear(); sessionStorage.setItem('x', '1'); } localStorage.setItem('dinozoo.sprak', 'en'); localStorage.setItem('dinozoo.guide', '{"done":true}'); } catch { /* */ } });
  await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await page.goto(`http://127.0.0.1:${PORT}/index.html?testkop=1`);
  page.on('pageerror', (e) => console.log('FEL', String(e))); await page.waitForFunction(() => window.__dz?.scene === 'start', null, { timeout: 15000 });
  // ett spel på gång bakom butiken
  await page.evaluate(() => { const G = window.__dz.G; G.persist = () => {}; G.play(); G.openShop(); });
  await page.waitForTimeout(800);
  await page.screenshot({ path: UT, type: 'jpeg', quality: 92 });
  console.log('✓', UT);
} finally { await browser.close(); srv.close?.(); }
