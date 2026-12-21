// Bilderna till App Store-händelsen «Vinterparken» (In-App Event, rapportens del 38 / p6): ren spelgrafik utan
// knappar och text, ritad med spelets egen drawWorld på en egen canvas och förstorad med heltal (×4, utan utjämning).
//   node tools/eventbilder.mjs [vinter|vulkan]   → app/store/event[-vulkan]/kort.png (1920×1080, event card) och sida.png (1080×1920)
// Vulkanveckan (rapport 2, r2s2): glöd över parken och Glödkam i inhägnaderna.
// Laddas upp med: node app/tools/asc-event.mjs bilder
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
import { bygg } from './visningspark.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EV = process.argv[2] || 'vinter';
const PORT = 8900 + Math.floor(Math.random() * 80), UT = path.join(ROOT, 'app', 'store', EV === 'vinter' ? 'event' : 'event-' + EV);
fs.mkdirSync(UT, { recursive: true });
const srv = await startServer(PORT);
const br = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const page = await br.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; page.on('pageerror', (x) => errs.push(x.message));
  await page.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('dinozoo.guide', '{"done":true}'); } catch { /* */ } });
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  await page.goto(`http://127.0.0.1:${PORT}/index.html?${EV === 'vinter' ? 'vinter=1&eld=0' : 'vinter=0&eld=1'}&kvall=0`);
  await page.waitForFunction(() => window.__dz?.scene === 'start', null, { timeout: 20000 });
  console.log((await page.evaluate(bygg)).join(' · '));
  const res = await page.evaluate(async (EV) => {
    const W = await import('/js/world.js'); const { drawWorld } = await import('/js/render.js');
    const G = window.__dz.G, s = G.s;
    G.menus.closeAll?.();
    const gate = s.objs.find((o) => o.k === 'gate');
    if (EV === 'vulkan') {
      // Vulkanveckan: Glödkam i stället för stegosaurierna och triceratopsungen
      for (const d of s.dinos.filter((q) => q.sp === 'stego')) { d.sp = 'ember'; d.mut = null; }
      const tb = s.dinos.find((d) => d.sp === 'trike' && d.grow < 1); if (tb) { tb.sp = 'ember'; tb.mut = null; }
    } else {
    // vintern i visningsparken: Julmarknaden vid entrén och frostmutanter
    for (const [dx, dy] of [[-3, -2], [3, -2], [-4, -1], [4, -1], [-3, -4], [3, -4]]) { const x = gate.x + dx, y = gate.y + dy; if (W.canPlace(s, 'kiosk_xmas', x, y, null, true).ok) { W.addObj(s, 'kiosk_xmas', x, y); break; } }
    W.rebuild(s);
    const st = s.dinos.find((d) => d.sp === 'stego' && d.mut === 'albino'); if (st) st.mut = 'frost';
    const tb = s.dinos.find((d) => d.sp === 'trike' && d.grow < 1); if (tb) tb.mut = 'frost';
    }
    for (let i = 0; i < 1800; i++) G.sim.update(0.1);
    const ut = {};
    for (const [namn, w, h, cx, cy] of [['kort', 480, 270, 24.5 * 16, 22.2 * 16], ['sida', 270, 480, 24.5 * 16, 20.5 * 16]]) {
      const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      const cam = { x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), z: 1 };
      g.fillStyle = '#2a1c1e'; g.fillRect(0, 0, w, h);
      g.save(); g.translate(-cam.x, -cam.y); drawWorld(g, s, G.sim, cam, w, h, 3.2, { hint: false }); g.restore();
      const big = Object.assign(document.createElement('canvas'), { width: w * 4, height: h * 4 }), bg = big.getContext('2d');
      bg.imageSmoothingEnabled = false; bg.drawImage(c, 0, 0, w * 4, h * 4);
      ut[namn] = big.toDataURL('image/png').split(',')[1];
    }
    return ut;
  }, EV);
  for (const [namn, b64] of Object.entries(res)) { const f = path.join(UT, namn + '.png'); fs.writeFileSync(f, Buffer.from(b64, 'base64')); console.log('✓', f); }
  if (errs.length) console.log('FEL:', [...new Set(errs)].join(' | '));
} finally { await br.close(); srv.close?.(); }
