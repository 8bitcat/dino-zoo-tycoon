// Prov (rapport 2, r2s4): VIP-gästen. Önskemålet skapas (en art som inte finns i parken), gästen med hög hatt kommer in,
// arten flyttas in i en inhägnad → önskemålet klart, betyget +½, 15 bärnsten hämtas i Uppdrag. Skärmbilder i tools/prov/ut/.
//   node tools/prov/vip.mjs [lang]
import fs from 'node:fs';
import { chromium } from 'playwright';
import { startServer } from '../serve.mjs';
import { bygg } from '../visningspark.mjs';
const LANG = process.argv[2] || 'sv';
const OUT = 'tools/prov/ut/'; fs.mkdirSync(OUT, { recursive: true });
const PORT = 9400 + Math.floor(Math.random() * 90);
const srv = await startServer(PORT);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
const errs = [], fel = []; p.on('pageerror', (e) => errs.push(e.message));
await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
await p.addInitScript((l) => { localStorage.setItem('dinozoo.lang', l); localStorage.setItem('dinozoo.guide', '{"done":true}'); }, LANG);
await p.goto(`http://127.0.0.1:${PORT}/index.html?lang=${LANG}&vinter=0&eld=0`);
await p.waitForFunction(() => window.__dz?.scene === 'start');
await p.evaluate(bygg); await p.evaluate(() => window.__dz.G.play());
await p.waitForTimeout(1000);
const pos = (nm) => p.evaluate((n) => { const u = window.__dz.ui, r = u.named.get(n); if (!r) return null; const k = u.S / devicePixelRatio; return [(r.x + r.w / 2) * k, (r.y + r.h / 2) * k]; }, nm);
const tap = async (nm) => { const q = await pos(nm); if (!q) throw new Error('saknas ' + nm); await p.mouse.click(q[0], q[1]); await p.waitForTimeout(400); };
const a = await p.evaluate(() => {
  const G = window.__dz.G, s = G.s; G.menus.closeAll(); s.vip = null; for (const g of G.sim.guests) g.vip = null;
  for (let i = 0; i < 60; i++) G.sim.update(0.1);
  const g = G.sim.guests.find((q) => q.vip);
  return { vip: s.vip, iPark: s.dinos.some((d) => d.sp === s.vip?.sp && d.enc), gast: !!g, rating: s.stats.rating };
});
console.log(JSON.stringify(a));
if (!a.vip?.sp || a.iPark || !a.gast || !a.vip.kom) fel.push('VIP kom inte: ' + JSON.stringify(a));
// VIP-gästen på nära håll
await p.evaluate(() => { const G = window.__dz.G, g = G.sim.guests.find((q) => q.vip); for (let i = 0; i < 80; i++) G.sim.update(0.1); G.game.cam.z = Math.max(G.game.cam.z, 3); G.game.center(g.x, g.y - 10); });
await p.waitForTimeout(600); await p.screenshot({ path: OUT + LANG + '-vip-1-gast.png' });
await p.evaluate(() => { const G = window.__dz.G; G.menus.show('guest', G.sim.guests.find((q) => q.vip).id); });
await p.waitForTimeout(300); await p.screenshot({ path: OUT + LANG + '-vip-2-gastruta.png' });
await p.evaluate(() => { const G = window.__dz.G; G.menus.closeAll(); G.menus.show('quests'); });
await p.waitForTimeout(300); await p.screenshot({ path: OUT + LANG + '-vip-3-uppdrag.png' });
// arten flyttar in
const b2 = await p.evaluate(() => {
  const G = window.__dz.G, s = G.s, d0 = s.dinos.find((d) => d.enc);
  s.dinos.push({ ...d0, id: s.nextId++, sp: s.vip.sp, mut: null, name: 'VIP', st: 'idle', stT: 1, bub: null });
  const fore = s.stats.rating; G.sim.computeRating(); const utan = s.stats.rating;
  for (let i = 0; i < 40; i++) G.sim.update(0.1);
  return { klar: s.vip.klar, sagt: s.vip.sagt, utan, med: s.stats.rating, amber: s.amber };
});
console.log(JSON.stringify(b2));
if (!b2.klar || !b2.sagt) fel.push('önskemålet blev inte klart');
await p.waitForTimeout(300); await p.screenshot({ path: OUT + LANG + '-vip-4-klar.png' });
await tap('vip_hamta');
const c2 = await p.evaluate(() => ({ amber: window.__dz.G.s.amber, hamtad: window.__dz.G.s.vip.hamtad }));
if (!c2.hamtad || c2.amber !== b2.amber + 15) fel.push('belöningen: ' + JSON.stringify(c2));
// betyget: +½ med uppfyllt önskemål
const bonus = await p.evaluate(async () => { const U = await import('/js/uppdrag.js'); return U.vipBonus(window.__dz.G.s); });
if (bonus !== 0.5) fel.push('betygsbonus ' + bonus);
console.log(errs.length ? 'SIDFEL ' + [...new Set(errs)].join(' | ') : 'inga sidfel');
console.log(fel.length ? '✗ ' + fel.join(' · ') : '✓ VIP-gästen fungerar');
await b.close(); srv.close(); process.exit(fel.length || errs.length ? 1 : 0);
