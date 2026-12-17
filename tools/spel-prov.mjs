// Spelprov: öppnar spelet i en iPhone-stor ruta, spelar guiden till slut genom att trycka på de knappar guiden
// pekar på (ui.named), och tar en bild per steg. Konsolfel skrivs ut.
// node tools/spel-prov.mjs [ut-mapp] [bredd] [höjd] [dpr]
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from './serve.mjs';

const [out = 'shots/spel', w = '844', h = '390', dpr = '3'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const PORT = 9100 + Math.floor(Math.random() * 700);
const srv = await startServer(PORT);
const br = await chromium.launch();
const pg = await br.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr, hasTouch: false });
const fel = [];
pg.on('console', (m) => { if (m.type() === 'error') fel.push(m.text()); });
pg.on('response', (r) => { if (r.status() >= 400) fel.push(r.status() + ' ' + r.url()); });
pg.on('pageerror', (e) => fel.push(String(e.stack || e)));
await pg.goto(`http://127.0.0.1:${PORT}/index.html?test=1`);
await pg.evaluate(() => localStorage.clear());
await pg.reload();
await pg.waitForTimeout(1500);
let n = 0;
const shot = async (name) => { await pg.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${name}.png` }); };
const pos = (name) => pg.evaluate((nm) => { const u = window.__dz.ui, r = u.named.get(nm); if (!r) return null; const k = u.S / devicePixelRatio; return [(r.x + r.w / 2) * k, (r.y + r.h / 2) * k]; }, name);
async function tap(name, wait = 400) {
  const p = await pos(name);
  if (!p) { console.log('saknas:', name); return false; }
  await pg.mouse.click(p[0], p[1]); await pg.waitForTimeout(wait); return true;
}
const guide = () => pg.evaluate(() => ({ active: window.__dz.guide.active, i: window.__dz.guide.i, open: window.__dz.G.menus.open, mode: window.__dz.G.game?.mode }));
await shot('start');
await tap('start_play', 800);
await shot('spel');
console.log('guide', JSON.stringify(await guide()));
await tap('btn_hatchery'); await shot('klackeri');
await tap('egg_0'); await shot('agg-i');
console.log('guide', JSON.stringify(await guide()));
await pg.waitForTimeout(16500);
await shot('agg-klart');
await tap('hatch_0', 600);
for (let k = 0; k < 3; k++) { await pg.mouse.click(+w / 2, +h / 2); await pg.waitForTimeout(350); }
await pg.waitForTimeout(900); await shot('klackt');
await tap('hatch_home', 500); await shot('placera');
await tap('go_build', 500); await shot('bygg');
console.log('guide', JSON.stringify(await guide()));
await tap('tool_enclosure', 300);
// dra en inhägnad till vänster om vägen
const box = await pg.evaluate(async () => {
  const W = await import('/js/world.js'); const g = window.__dz.G, s = g.s, cam = g.game.cam, u = window.__dz.ui, k = u.S * cam.z / devicePixelRatio;
  const gate = s.objs.find((o) => o.k === 'gate');
  for (const [ew, eh] of [[7, 6], [6, 5], [5, 5]]) for (let y = 0; y < 36; y++) for (let x = 0; x < 48; x++) {
    const sx = (x * 16 + 8 - cam.x) * k, sy = (y * 16 + 8 - cam.y) * k, ex = sx + (ew - 1) * 16 * k, ey = sy + (eh - 1) * 16 * k;
    if (sx > 10 && sy > 40 && ex < innerWidth - 90 && ey < innerHeight - 70 && W.canEnclose(s, x, y, ew, eh, 1).ok) return [sx, sy, ex, ey];
  }
  return null;
});
console.log('ruta', JSON.stringify(box));
await pg.mouse.move(box[0], box[1]); await pg.mouse.down(); await pg.mouse.move(box[2], box[3], { steps: 8 }); await pg.mouse.up();
await pg.waitForTimeout(500); await shot('inhagnad');
console.log('guide', JSON.stringify(await guide()));
await tap('btn_hatchery'); await tap('wait_0'); await tap('move_in_0', 600);
await shot('inflyttad');
console.log('guide', JSON.stringify(await guide()));
// steg 7: foderbordet – tryck på det guiden pekar på tills verktyget är valt, sedan på en ledig ruta i inhägnaden
for (let k = 0; k < 4; k++) {
  const g = await guide(); if (g.i !== 6) break;
  const tool = await pg.evaluate(() => window.__dz.G.game?.tool);
  if (tool === 'trough') break;
  for (const nm of ['go_trough', 'tool_trough', 'tab_enc', 'w_enc']) if (await pos(nm)) { console.log('steg 7 trycker', nm); await tap(nm, 500); break; }
}
await shot('foderbord-val');
const spot = await pg.evaluate(async () => {
  const W = await import('/js/world.js'); const g = window.__dz.G, s = g.s, cam = g.game.cam, u = window.__dz.ui, k = u.S * cam.z / devicePixelRatio;
  const e = s.encs[0];
  for (let y = e.y + 1; y < e.y + e.h - 1; y++) for (let x = e.x + 1; x < e.x + e.w - 1; x++) if (W.canPlace(s, 'trough', x, y).ok) return [(x * 16 + 8 - cam.x) * k, (y * 16 + 8 - cam.y) * k];
  return null;
});
console.log('foderbord på', JSON.stringify(spot));
if (spot) { await pg.mouse.click(spot[0], spot[1]); await pg.waitForTimeout(500); }
await shot('foderbord');
console.log('guide', JSON.stringify(await guide()));
// steg 8: gissa maten
await tap('w_trough', 500);
await shot('gissa');
const food = await pg.evaluate(() => [...window.__dz.ui.named.keys()].find((x) => x.startsWith('food_') && x !== 'food_row'));
await tap(food, 600);
await shot('matad');
console.log('guide', JSON.stringify(await guide()));
await pg.evaluate(() => window.__dz.G.menus.closeAll());
await tap('build_done', 300);
await pg.waitForTimeout(4000); await shot('parken');
const st = await pg.evaluate(() => { const s = window.__dz.G.s; return { cash: s.cash, encs: s.encs.length, dinos: s.dinos.length, hatched: s.stats.hatched }; });
console.log('läge', JSON.stringify(st));
console.log(fel.length ? 'KONSOLFEL:\n' + [...new Set(fel)].join('\n') : 'inga konsolfel');
await br.close(); srv.close();
// Felkod bara för riktiga fel: en ljudfil som saknas (404) spelas som syntljud och räknas inte.
const riktiga = fel.filter((f) => !/\/audio\/.*\.m4a$/.test(f) && !/^Failed to load resource/.test(f));
process.exit(riktiga.length ? 1 : 0);
