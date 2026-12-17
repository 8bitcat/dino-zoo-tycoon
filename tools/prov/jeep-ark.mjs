// Förhandsbild av safarijeepen åt alla håll och safaristationen (×6), för att granska pixlarna. node tools/prov/jeep-ark.mjs
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(ROOT + '/node_modules/');
const { chromium } = require('playwright');
const { startServer } = await import('file:///' + ROOT.replace(/\\/g, '/') + '/tools/serve.mjs');
const PORT = 9300 + Math.floor(Math.random() * 300);
const srv = await startServer(PORT);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1100, height: 420 } });
await p.goto(`http://127.0.0.1:${PORT}/index.html?test=1`);
await p.evaluate(async () => {
  const W = await import('/js/art/world.js');
  const c = Object.assign(document.createElement('canvas'), { width: 1100, height: 420 }); document.body.innerHTML = ''; document.body.appendChild(c);
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#86c04a'; g.fillRect(0, 0, 1100, 420);
  let x = 10; for (const f of ['r', 'l', 'd', 'u']) { const im = W.jeep(3, 0, f); g.drawImage(im, x, 20, im.width * 6, im.height * 6); x += im.width * 6 + 20; }
  const st = W.objCanvas('safari', { frame: 0 }); g.drawImage(st, 10, 150, st.width * 5, st.height * 5);
});
await p.screenshot({ path: path.join(ROOT, 'tools/prov/ux/jeep-ark.png') });
await b.close(); srv.close?.(); process.exit(0);
