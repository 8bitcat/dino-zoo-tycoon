// Prov för guiden efter rapport 2 (r2u2, r2u3): spelar guiden som en ny spelare (trycker där den pekar, drar där den
// säger dra), gissar först FEL mat och sedan rätt, och hämtar första målet på målraden i steg 9.
// Godkänt när: guiden blir klar utan Hoppa över, byggläget är stängt, första målet är hämtat, inga sidfel.
//   node tools/guide2-prov.mjs [sv|de|en] [844x390]  →  tools/prov/ux/guide2-*.jpg
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from './serve.mjs';
const LANG = process.argv[2] || 'sv';
const [VW, VH] = (process.argv[3] || '844x390').split('x').map(Number);
const OUT = 'tools/prov/ux'; fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (f.startsWith(`guide2-${process.argv[2] || 'sv'}-`)) fs.rmSync(`${OUT}/${f}`);
const PORT = 9600 + Math.floor(Math.random() * 90);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const srv = await startServer(PORT);
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
const page = await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.addInitScript((lang) => { try { localStorage.setItem('dinozoo.sprak', lang); } catch { /* */ } }, LANG);
const ev = (f, a) => page.evaluate(f, a);
const pos = (name) => ev((nm) => { const u = window.__dz.ui, r = u.named.get(nm); if (!r) return null; const k = u.S / devicePixelRatio; return [(r.x + r.w / 2) * k, (r.y + r.h / 2) * k]; }, name);
const tap = async (name, wait = 450) => { const p = await pos(name); if (!p) return false; await page.mouse.click(p[0], p[1]); await sleep(wait); return true; };
const tile2pt = (tx, ty) => ev(([x, y]) => { const g = window.__dz.G.game, u = window.__dz.ui, k = u.S * g.cam.z / devicePixelRatio; return [(x * 16 + 8 - g.cam.x) * k, (y * 16 + 8 - g.cam.y) * k]; }, [tx, ty]);
const spola = (sek) => ev((t) => { const sim = window.__dz.G.sim; for (let i = 0; i < t * 10; i++) sim.update(0.1); }, sek);
let n = 0;
const shot = async (name) => { await sleep(200); n++; await page.screenshot({ path: `${OUT}/guide2-${LANG}-${String(n).padStart(2, '0')}-${name}.jpg`, type: 'jpeg', quality: 80 }); };

await page.goto(`http://127.0.0.1:${PORT}/index.html`);
await ev(() => localStorage.clear()); await ev((l) => localStorage.setItem('dinozoo.sprak', l), LANG); await page.reload();
await page.waitForFunction(() => window.__dz?.scene === 'start'); await sleep(900);
await tap('start_play', 1500);

const TO = [['btn_hatchery'], ['egg_0', 'btn_hatchery'], ['hatch_0', 'btn_hatchery'], ['go_build', 'btn_build'], ['tool_enclosure', 'tab_enc', 'btn_build'],
  ['move_in_0', 'wait_0', 'btn_hatchery'], ['go_trough', 'tool_trough', 'tab_enc', 'w_enc'], ['food_row', 'w_trough', 'w_enc', 'close'], ['goal']];
let sist = '', felGissat = false, rattGissat = false, varv = 0;
const steg = {};
for (; varv < 140; varv++) {
  const g = await ev(() => { const gd = window.__dz.guide, G = window.__dz.G; return { a: gd.active, i: gd.i, free: gd.free, wrong: gd.wrong, open: G.menus.open, mode: G.game?.mode }; });
  if (!g.a) break;
  steg[g.i + 1] = (steg[g.i + 1] || 0) + 1;
  if (steg[g.i + 1] > 50) { console.log('FASTNADE i steg', g.i + 1, JSON.stringify(g)); break; }
  if (['notis', 'reward', 'level', 'offline'].includes(g.open)) { await ev(() => window.__dz.G.menus.closeAll()); await sleep(300); continue; }
  if (g.open === 'hatch') { for (let k = 0; k < 3; k++) { await page.mouse.click(VW / 2, VH / 2); await sleep(380); } await sleep(1400); if (!(await tap('hatch_home', 700))) await ev(() => window.__dz.G.menus.closeAll()); continue; }
  let tgt = null;
  for (const nm of TO[g.i] || []) { const p = await pos(nm); if (p && !(g.open && (nm.startsWith('btn_') || nm.startsWith('w_')))) { tgt = nm; break; } }
  const key = g.i + '|' + (g.free ? 'free' : tgt) + '|' + g.open + '|' + (g.wrong || '');
  if (key !== sist) { sist = key; await shot(`g${g.i + 1}-${g.wrong ? 'fel' : g.free ? 'fritt' : (tgt || 'ingen')}`); }
  if (g.free && g.i === 4) {
    const box = await ev(async () => {
      const W = await import('/js/world.js'); const G = window.__dz.G, s = G.s, cam = G.game.cam, u = window.__dz.ui, k = u.S * cam.z / devicePixelRatio;
      for (const [ew, eh] of [[7, 6], [6, 6], [6, 5], [5, 5]]) for (let y = 0; y < 36; y++) for (let x = 0; x < 48; x++) {
        const sx = (x * 16 + 8 - cam.x) * k, sy = (y * 16 + 8 - cam.y) * k, ex = sx + (ew - 1) * 16 * k, ey = sy + (eh - 1) * 16 * k;
        if (!(sx > u.safeL * k + 10 && sy > 45 && ex < innerWidth - 100 && ey < innerHeight - 100)) continue;
        if (W.canEnclose(s, x, y, ew, eh, 1).ok && W.previewGate?.(s, x, y, ew, eh)) return [sx, sy, ex, ey];
      }
      return null;
    });
    await page.mouse.move(box[0], box[1]); await page.mouse.down(); await page.mouse.move(box[2], box[3], { steps: 6 }); await page.mouse.up(); await sleep(800);
    continue;
  }
  if (g.free && g.i === 6) {
    const inside = await ev(async () => { const W = await import('/js/world.js'); const s = window.__dz.G.s, e = s.encs[0], i = W.interior(e); for (let y = i.y; y < i.y + i.h; y++) for (let x = i.x; x < i.x + i.w; x++) if (W.canPlace(s, 'trough', x, y, e.id).ok) return [x, y]; return null; });
    const pt = await tile2pt(inside[0], inside[1]); await page.mouse.click(pt[0], pt[1]); await sleep(700);
    continue;
  }
  // matsteget: maten vald → stäng rutan och låt tiden gå tills dinon har provat
  if (g.free && g.i === 7) { await ev(() => window.__dz.G.menus.closeAll()); await spola(2); await sleep(150); continue; }
  if (tgt === 'food_row') {
    const f = await ev((fel) => { const G = window.__dz.G, s = G.s, d = s.dinos.find((q) => q.enc); const SP = window.__dz.SPECIES || null; return fel ? null : d.sp; }, felGissat);
    const val = await ev(async ([fel]) => { const D = await import('/js/data.js'); const s = window.__dz.G.s, d = s.dinos.find((q) => q.enc); const diet = D.SPECIES[d.sp].diet; return fel ? diet[0] : D.FOOD_IDS.find((x) => !diet.includes(x)); }, [felGissat]);
    if (!felGissat) { felGissat = true; await tap('food_' + val, 600); } else { rattGissat = true; await tap('food_' + val, 600); }
    void f; continue;
  }
  if (!tgt) { await sleep(700); continue; }
  await tap(tgt, 600);
}
await sleep(600); await shot('klar');
const slut = await ev(() => { const G = window.__dz.G, s = G.s, gd = window.__dz.guide; return { aktiv: gd.active, klar: gd.isDone(), mode: G.game.mode, goalIdx: s.goalIdx, open: G.menus.open, kant: s.dietKnown, fel: s.dietWrong }; });
const skipKlick = steg;
const ok = !slut.aktiv && slut.klar && slut.mode === 'play' && slut.goalIdx >= 1 && felGissat && rattGissat && !errs.length;
console.log(JSON.stringify({ steg: skipKlick, ...slut, felGissat, rattGissat, errs }));
console.log(ok ? '✓ guide2-prov godkänt' : '✗ guide2-prov INTE godkänt');
await browser.close(); srv.close(); process.exit(ok ? 0 : 1);
