// Spelar guiden (pilen) från ett tomt företag på första tomten: trycker där pilen pekar, drar där den säger dra,
// spolar fram tiden när spelet väntar på personalen, och tar en skärmbild varje gång pilen byter mål.
// node tools/guide-prov.mjs [en]  →  shots/guide-NN.png, och en rad per steg i terminalen
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from './serve.mjs';

const lang = process.argv[2] === 'en' ? 'en-US' : 'sv-SE';
const PORT = 8000 + Math.floor(Math.random() * 900) + 100;
fs.mkdirSync('shots', { recursive: true });
for (const f of fs.readdirSync('shots')) if (/^guide-\d+/.test(f)) fs.rmSync('shots/' + f);
const srv = await startServer(PORT);
const br = await chromium.launch();
const page = await br.newPage({ viewport: { width: 812, height: 375 }, deviceScaleFactor: 2, locale: lang });
const errs = [];
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await page.goto(`http://127.0.0.1:${PORT}/`);
await page.waitForTimeout(2000);
await page.evaluate(() => { localStorage.clear(); window.__st.G.playLevel(0, true); });
await page.waitForTimeout(800);

const at = () => page.evaluate(() => window.__st.G.game?.tutAt || null);
const css = async (a) => { const vw = await page.evaluate(() => innerWidth); const k = vw / a.W; return [a.x * k, a.y * k, k]; };
let last = '', n = 0, still = 0;
for (let i = 0; i < 160; i++) {
  await page.waitForTimeout(250);
  const done = await page.evaluate(() => window.__st.G.sim.S.tut.done);
  if (done) { console.log('✓ guiden klar'); break; }
  const a = await at();
  if (!a) {
    // ingen pil: spelet väntar (personal ritar/bygger) – spola fram en stund
    await page.evaluate(() => { const sim = window.__st.G.sim; for (let k = 0; k < 900; k++) sim.update(1 / 30); });
    if (++still > 60) { console.log('✗ pilen försvann och kom inte tillbaka'); break; }
    continue;
  }
  const key = a.id + '|' + a.label;
  if (key !== last) {
    n++; last = key; still = 0;
    console.log(String(n).padStart(2, '0'), a.id.padEnd(14), a.label);
    await page.screenshot({ path: `shots/guide-${String(n).padStart(2, '0')}.png` });
  } else if (++still > 12) {
    // samma steg länge: vänta på spelet (prototyp, fabrik) i stället för att trycka igen
    await page.evaluate(() => { const sim = window.__st.G.sim; for (let k = 0; k < 900; k++) sim.update(1 / 30); });
    if (still > 40) { console.log('✗ fastnade på', key); break; }
  }
  if (/^Vänta|^Wait/.test(a.label)) { await page.evaluate(() => { const sim = window.__st.G.sim; for (let q = 0; q < 900; q++) sim.update(1 / 30); }); still = 0; continue; }
  const [x, y, k] = await css(a);
  const ty = y + (a.up ? -4 : 4) * k;
  if (/^Dra|^Drag/.test(a.label)) {
    await page.mouse.move(x, ty); await page.mouse.down();
    for (let s = 1; s <= 8; s++) await page.mouse.move(x + s * 7 * k, ty + s * 3 * k);
    await page.mouse.up();
  } else if (a.id.startsWith('d:') || a.id === 'note' || (a.id === 'tile' && still > 0) || still < 1 || still % 4 === 0) {
    await page.mouse.click(x, ty);
  }
}
await page.screenshot({ path: `shots/guide-${String(n + 1).padStart(2, '0')}-slut.png` });
console.log(errs.length ? errs.join('\n') : 'Inga konsolfel');
await br.close(); srv.close();
