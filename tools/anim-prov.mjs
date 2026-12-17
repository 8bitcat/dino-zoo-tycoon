// Prov för rapportens animationer (del 16–22): bildserier i 844×390 med notch. Bilderna i tools/prov/anim/.
// node tools/anim-prov.mjs [steg,steg]   steg: puff, staket, kvall, niva, tomt, ruta, dinos, gaster
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(ROOT + '/node_modules/');
const { chromium } = require('playwright');
const { startServer } = await import('file:///' + ROOT.replace(/\\/g, '/') + '/tools/serve.mjs');
const { bygg } = await import('file:///' + ROOT.replace(/\\/g, '/') + '/tools/visningspark.mjs');
const OUT = path.join(ROOT, 'tools/prov/anim'); fs.mkdirSync(OUT, { recursive: true });
const PORT = 9300 + Math.floor(Math.random() * 300);
const only = process.argv[2] ? process.argv[2].split(',') : null;
const want = (n) => !only || only.includes(n);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const srv = await startServer(PORT);
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
let fel = 0;
async function oppna(q = '') {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'sv-SE' });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { fel++; console.log('FEL', e.message); });
  await page.addInitScript(() => { try { if (!sessionStorage.getItem('p')) { sessionStorage.setItem('p', '1'); localStorage.clear(); localStorage.setItem('dinozoo.guide', '{"done":true}'); } } catch { /* */ } });
  await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=sv${q}`);
  await page.waitForFunction(() => window.__dz?.scene === 'start', null, { timeout: 20000 });
  return { ctx, page };
}
const shots = async (page, n, times) => { const t0 = Date.now(); for (const [i, ms] of times.entries()) { const w = ms - (Date.now() - t0); if (w > 0) await sleep(w); await page.screenshot({ path: path.join(OUT, `${n}-${i + 1}.png`) }); } };
const pos = (page, nm) => page.evaluate((nm) => { const u = window.__dz.ui, r = u.named.get(nm); if (!r) return null; const k = u.S / devicePixelRatio; return [(r.x + r.w / 2) * k, (r.y + r.h / 2) * k]; }, nm);
const tap = async (page, nm, w = 300) => { const p = await pos(page, nm); if (!p) { console.log('saknas', nm); return; } await page.mouse.click(p[0], p[1]); await sleep(w); };

{ // ny park: byggpuff och staket
  const { ctx, page } = await oppna();
  await page.evaluate(() => { const G = window.__dz.G; G.play(); G.guide.active = false; G.menus.closeAll(); }); await sleep(800);
  if (want('puff')) {
    await page.evaluate(() => window.__dz.G.game.setMode('build')); await sleep(300);
    await tap(page, 'tab_need'); await tap(page, 'tool_bench');
    const p = await page.evaluate(async () => { const W = await import('/js/world.js'); const G = window.__dz.G, s = G.s, cam = G.game.cam, u = window.__dz.ui, k = u.S / devicePixelRatio;
      for (let y = 8; y < 30; y++) for (let x = 12; x < 36; x++) { const sx = (x * 16 + 8 - cam.x) * k, sy = (y * 16 + 8 - cam.y) * k; if (sx > 150 && sx < 600 && sy > 80 && sy < 230 && W.canPlace(s, 'bench', x, y).ok) return [sx, sy]; } return null; });
    await page.mouse.click(p[0], p[1]); await shots(page, 'puff', [30, 110, 200, 330, 700]);
  }
  if (want('staket')) {
    await page.evaluate(() => window.__dz.G.game.setMode('build')); await sleep(300);
    await tap(page, 'tab_enc'); await tap(page, 'tool_enclosure', 700);
    const b = await page.evaluate(async () => { const W = await import('/js/world.js'); const G = window.__dz.G, s = G.s, cam = G.game.cam, u = window.__dz.ui, k = u.S / devicePixelRatio;
      for (let y = 0; y < 36; y++) for (let x = 0; x < 48; x++) { const sx = (x * 16 + 8 - cam.x) * k, sy = (y * 16 + 8 - cam.y) * k, ex = sx + 5 * 16 * k, ey = sy + 4 * 16 * k; if (sx > 60 && sy > 40 && ex < 700 && ey < 280 && W.canEnclose(s, x, y, 6, 5, 1).ok) return [sx, sy, ex, ey]; } return null; });
    await page.mouse.move(b[0], b[1]); await page.mouse.down(); await page.mouse.move(b[2], b[3], { steps: 4 }); await page.mouse.up();
    await shots(page, 'staket', [40, 150, 300, 500]);
  }
  if (want('tomt')) {
    await page.evaluate(() => { const G = window.__dz.G; G.game.setMode('play'); G.menus.show('hatch', { res: { ok: false, sp: 'proto', eggKind: 'proto' }, t: 0, taps: 2 }); }); await sleep(300);
    await page.mouse.click(422, 180);
    await shots(page, 'tomt', [60, 250, 600, 900, 1500]);
    await page.evaluate(() => window.__dz.G.menus.closeAll());
  }
  if (want('ruta')) { await page.evaluate(() => window.__dz.G.openShop()); await shots(page, 'ruta', [5, 40, 90, 300]); await page.evaluate(() => window.__dz.G.menus.closeAll()); }
  if (want('niva')) { await page.evaluate(() => { const G = window.__dz.G; G.s.lvl = 2; G.onSim('level', 2); }); await shots(page, 'niva', [150, 500, 900, 1250, 1700]); }
  await ctx.close();
}
for (const [q, n] of [['&kvall=1', 'kvall'], ['&kvall=0', 'dag']]) {
  if (!want('kvall') && !(want('dinos') && n === 'dag') && !(want('gaster') && n === 'dag')) continue;
  const { ctx, page } = await oppna(q);
  await page.evaluate(bygg); await sleep(500);
  await page.evaluate(() => { const G = window.__dz.G; if (window.__dz.scene !== 'game') G.play(); G.menus.closeAll(); }); await sleep(900);
  await page.evaluate(() => window.__dz.G.menus.closeAll()); await sleep(300);
  if (want('kvall')) await page.screenshot({ path: path.join(OUT, `${n}.png`) });
  if (n === 'dag' && (want('dinos') || want('gaster'))) {
    await page.evaluate(() => { window.__dz.G.sim.speed = 2; }); await sleep(20000);
    await page.screenshot({ path: path.join(OUT, 'liv-1.png') });
    // dinosaurier vars fötter ligger utanför den indragna gångytan, och den största klungan vid en kiosk
    const r = await page.evaluate(async () => { const W = await import('/js/world.js'); const G = window.__dz.G, s = G.s; let ut = 0;
      for (const d of s.dinos) { const e = s.encs.find((q) => q.id === d.enc); if (!e) continue; const i = W.interior(e); if (d.x < i.x * 16 || d.x > (i.x + i.w) * 16) ut++; }
      const per = {}; for (const g of G.sim.guests) if (g.goal?.kind === 'shop') per[g.goal.ref.id] = (per[g.goal.ref.id] || 0) + 1;
      return { ut, dinos: s.dinos.filter((d) => d.enc).length, kiosk: Math.max(0, ...Object.values(per)), gaster: G.sim.guests.length }; });
    console.log('liv', JSON.stringify(r)); if (r.kiosk > 4) { fel++; console.log('FEL: fler än 4 vid en kiosk'); }
    await sleep(8000); await page.screenshot({ path: path.join(OUT, 'liv-2.png') });
  }
  await ctx.close();
}
await browser.close(); srv.close?.();
console.log(fel ? `KLART med ${fel} fel` : 'KLART utan fel');
process.exit(fel ? 1 : 0);
