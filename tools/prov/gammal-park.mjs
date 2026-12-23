// Prov: en sparfil från 1.3.10 (dag 8, gjord med den släppta koden) laddas i den här versionen utan att något försvinner.
//   node tools/prov/gammal-park.mjs [sparfil.json]
import fs from 'node:fs';
import { chromium } from 'playwright';
import { startServer } from '../serve.mjs';
const gammal = JSON.parse(fs.readFileSync(process.argv[2] || 'tools/prov/gammal-1.3.10.json', 'utf8')), PORT = 9800 + Math.floor(Math.random() * 90), srv = await startServer(PORT), b = await chromium.launch(), fel = [], errs = [];
gammal.lastSeen = Date.now() - 3 * 3600000;
for (const o of gammal.objs) if (['kiosk_snack', 'kiosk_drink'].includes(o.k)) o.lvl = 3;                          // en kiosk som redan stod på den gamla högsta nivån
const c = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
await p.addInitScript((g) => { if (!sessionStorage.satt) { sessionStorage.satt = 1; localStorage.setItem('dinozoo.lang', 'sv'); localStorage.setItem('dinozoo.save', g); localStorage.setItem('dinozoo.guide', '{"done":true}'); localStorage.setItem('dinozoo.gavor', '{"ix":9,"last":"2020-01-01","streak":7,"best":9}'); localStorage.setItem('dinozoo.kop', '{"own":{"starter":1},"tx":[]}'); } }, JSON.stringify(gammal));
await p.goto(`http://127.0.0.1:${PORT}/index.html?lang=sv&vinter=0&eld=0`); await p.waitForFunction(() => window.__dz?.scene === 'start');
const kort = (s) => ({ cash: Math.round(s.cash), amber: s.amber, lvl: s.lvl, objs: s.objs.length, niva: s.objs.reduce((n, o) => n + (o.lvl || 1), 0), encs: s.encs.length, dinos: s.dinos?.length ?? 0, agg: (s.eggs?.length || 0) + (s.incub || []).filter(Boolean).length, forskat: s.research.done.length, staff: s.staff.length, arter: Object.keys(s.seen).length, mark: JSON.stringify(s.plots || s.own || s.owned || 0).length });
const ny = await p.evaluate(() => { const o = { ...window.__dz.G.s }; delete o._W; return JSON.parse(JSON.stringify(o)); }), A = kort(gammal), B = kort(ny);
const kolla = (ok, vad) => { console.log((ok ? '✓ ' : '✗ ') + vad); if (!ok) fel.push(vad); };
for (const k of Object.keys(A)) kolla(B[k] >= A[k], `${k}: ${A[k]} → ${B[k]}`);
await p.evaluate(() => window.__dz.G.play()); await p.waitForTimeout(2500);
const r = await p.evaluate(async () => { const S = await import('/js/sim.js'), V = await import('/js/gavor.js'), K = await import('/js/kop.js'), G = window.__dz.G, s = G.s, o = s.objs.find((q) => q.k === 'kiosk_snack') || s.objs.find((q) => q.k === 'kiosk_drink');
  s.cash += 20000; const f = { pris: G.sim.shopPrice(o), kost: G.sim.shopUpCost(o), cash: s.cash }, u = G.sim.act('shopUp', o.id); return { f, ok: u.ok, lvl: o.lvl, pris: G.sim.shopPrice(o), betalt: f.cash - s.cash, max: S.KIOSK_MAX, bonus: V.preview().bonus, starter: K.owns('starter'), meny: G.menus.top?.()?.name || '' }; });
console.log(JSON.stringify(r)); kolla(r.ok && r.lvl === 4 && r.pris > r.f.pris && r.betalt === r.f.kost, 'nivå 3 → 4: priset ' + r.f.pris + ' → ' + r.pris + ', kostade ' + r.betalt); kolla(r.bonus > 0.8, 'gåvobonusen är kvar: ' + r.bonus); kolla(r.starter, 'startpaketet är kvar');
const id = await p.evaluate(() => { const G = window.__dz.G, o = G.s.objs.find((q) => (q.lvl || 1) === 4); G.menus.closeAll(); G.menus.show('obj', o.id); return o.id; }); await p.waitForTimeout(500); fs.mkdirSync('tools/prov/ut', { recursive: true }); await p.screenshot({ path: 'tools/prov/ut/sv-gammal-park-kiosk.png' });
await p.evaluate((id) => { const G = window.__dz.G, o = G.s.objs.find((q) => q.id === id); G.s.cash = 9e6; while (G.sim.act('shopUp', o.id).ok); }, id); await p.waitForTimeout(500); kolla(await p.evaluate((id) => window.__dz.G.s.objs.find((q) => q.id === id).lvl, id) === 25, 'högsta nivån är 25'); await p.screenshot({ path: 'tools/prov/ut/sv-gammal-park-max.png' });
// en miljonpark: köp varje kiosknivå och all mark som går, forska allt som går. Nivåerna och arterna ska ändå vara kvar att nå
const m = await p.evaluate(async () => { const W = await import('/js/world.js'), D = await import('/js/data.js'), G = window.__dz.G, s = G.s, fore = { lvl: s.lvl, forskat: s.research.done.length }; s.cash = 45e6;
  for (let ok = true; ok;) { ok = false; for (const o of s.objs) if (D.BUILD[o.k]?.sell && G.sim.shopUpCost(o) > 0 && G.sim.act('shopUp', o.id).ok) ok = true; const q = W.buyablePlots(s).filter(W.plotBuyable)[0]; if (q != null && G.sim.act('land', q).ok) ok = true; }
  for (const r of D.RESEARCH) G.sim.act('research', r.id); return { fore, lvl: s.lvl, forskat: s.research.done.length, alla: D.RESEARCH.length, kvar: Math.round(s.cash) }; });
kolla(m.lvl <= m.fore.lvl + 2 && m.forskat < m.alla, 'miljonparken får inte allt direkt: ' + JSON.stringify(m));
await p.evaluate(() => window.__dz.G.persist()); await p.reload(); await p.waitForFunction(() => window.__dz?.scene === 'start'); kolla(await p.evaluate((id) => window.__dz.G.s.objs.find((q) => q.id === id).lvl, id) === 25, 'nivån är kvar efter omstart');
kolla(!errs.length, 'inga sidfel ' + [...new Set(errs)].join(' | ')); console.log(fel.length ? '✗ ' + fel.join(' · ') : '✓ gammal park godkänd'); await b.close(); srv.close(); process.exit(fel.length ? 1 : 0);
