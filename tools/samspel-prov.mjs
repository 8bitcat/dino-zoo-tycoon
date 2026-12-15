// Prov av samspelet utan server: vänskärmen (ej registrerad) och besök hos demovännen (körs lokalt).
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from './serve.mjs';
const out = 'shots/samspel'; fs.mkdirSync(out, { recursive: true });
const PORT = 9100 + Math.floor(Math.random() * 700);
const srv = await startServer(PORT);
const br = await chromium.launch();
const pg = await br.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3 });
const fel = [];
pg.on('pageerror', (e) => fel.push(String(e.stack || e)));
pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_NAME|net::/.test(m.text())) fel.push(m.text()); });
await pg.goto(`http://127.0.0.1:${PORT}/index.html`);
await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('dinozoo.guide', '{"done":true}'); });
await pg.reload(); await pg.waitForTimeout(1200);
await pg.evaluate(() => { window.__dz.G.play(); window.__dz.G.menus.show('friends'); });
await pg.waitForTimeout(600); await pg.screenshot({ path: `${out}/1-vanner.png` });
await pg.evaluate(() => window.__dz.G.visitPark({ kod: 'DNZDEMAX', namn: 'Dino Demo' }));
await pg.waitForTimeout(1500); await pg.screenshot({ path: `${out}/2-demobesok.png` });
// gå till en vägruta
const p = await pg.evaluate(async () => { const W = await import('/js/world.js'); const g = window.__dz.G, s = g.game.visit.s, cam = g.game.cam, u = window.__dz.ui, k = u.S / devicePixelRatio; for (let y = 0; y < 36; y++) for (let x = 0; x < 48; x++) if (s.tiles[y * 48 + x] === 1) { const sx = (x * 16 + 8 - cam.x) * k, sy = (y * 16 + 8 - cam.y) * k; if (sx > 50 && sx < innerWidth - 120 && sy > 60 && sy < innerHeight - 40) return [sx, sy]; } return null; });
if (p) { await pg.mouse.click(p[0], p[1]); await pg.waitForTimeout(2500); }
await pg.screenshot({ path: `${out}/3-gatt.png` });
console.log('scen', await pg.evaluate(() => window.__dz.G.sceneName), 'mig', JSON.stringify(await pg.evaluate(() => { const m = window.__dz.G.game.visit.me; return [Math.round(m.x), Math.round(m.y), m.st]; })));
await pg.evaluate(() => window.__dz.G.game.visit.leave());
await pg.waitForTimeout(500);
console.log('tillbaka', await pg.evaluate(() => window.__dz.G.sceneName));
console.log(fel.length ? 'FEL:\n' + fel.join('\n') : 'inga fel');
await br.close(); srv.close();
