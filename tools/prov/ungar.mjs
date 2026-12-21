// Prov (rapport 2, r2a6): följer ungen mamma? En vuxen hona och en unge av samma art i en inhägnad, 120 s speltid.
//   node tools/prov/ungar.mjs  →  medelavstånd unge–mamma jämfört med en unge utan mamma, och om ungen sov bredvid
import { chromium } from 'playwright';
import { startServer } from '../serve.mjs';
import { bygg } from '../visningspark.mjs';
const PORT = 9400 + Math.floor(Math.random() * 90);
const srv = await startServer(PORT);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 844, height: 390 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
await p.goto(`http://127.0.0.1:${PORT}/index.html`);
await p.waitForFunction(() => window.__dz?.scene === 'start');
await p.evaluate(bygg); await p.evaluate(() => window.__dz.G.play());
const r = await p.evaluate(() => {
  const G = window.__dz.G, s = G.s;
  const e = s.encs.find((q) => s.dinos.filter((d) => d.enc === q.id && d.grow >= 1).length >= 1);
  const vuxen = s.dinos.find((d) => d.enc === e.id && d.grow >= 1); vuxen.sex = 'f';
  const unge = { ...vuxen, id: s.nextId++, grow: 0.3, sex: 'm', name: 'Lillen', x: vuxen.x + 30, y: vuxen.y, st: 'idle', stT: 0, mor: null, goal: null, bub: null };
  s.dinos.push(unge);
  let sum = 0, n = 0, sovBredvid = 0, sov = 0;
  for (let t = 0; t < 1200; t++) {
    if (t === 600) { vuxen.st = 'sleep'; vuxen.stT = 30; }
    G.sim.update(0.1);
    if (t % 5) continue;
    const d = Math.hypot(unge.x - vuxen.x, unge.y - vuxen.y); sum += d; n++;
    if (vuxen.st === 'sleep') { sov++; if (unge.st === 'sleep' && d < 30) sovBredvid++; }
  }
  return { medel: +(sum / n).toFixed(1), sov, sovBredvid, inhagnad: [e.w, e.h] };
});
console.log(JSON.stringify(r), errs.length ? 'SIDFEL ' + errs.join(' | ') : 'inga sidfel');
const ok = r.medel < 35 && r.sovBredvid > 0 && !errs.length;
console.log(ok ? '✓ ungen följer mamma' : '✗ ungen följer inte mamma');
await b.close(); srv.close(); process.exit(ok ? 0 : 1);
