// Prov (rapport 2, r2s1): utgrävningarna. Visningsparken (nivå ≥ 4): knappen Gräv syns, teamet skickas till Träsket,
// tiden spolas fram, fynden hämtas (ägg + bärnsten), «Hem nu» drar bärnsten, notisen planeras. Skärmbilder i tools/prov/ut/.
//   node tools/prov/utgravning.mjs [lang]
import fs from 'node:fs';
import { chromium } from 'playwright';
import { startServer } from '../serve.mjs';
import { bygg } from '../visningspark.mjs';
const LANG = process.argv[2] || 'sv';
const OUT = 'tools/prov/ut/'; fs.mkdirSync(OUT, { recursive: true });
const PORT = 9400 + Math.floor(Math.random() * 90);
const srv = await startServer(PORT);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
await p.addInitScript((l) => { localStorage.setItem('dinozoo.lang', l); localStorage.setItem('dinozoo.guide', '{"done":true}'); }, LANG);
await p.goto(`http://127.0.0.1:${PORT}/index.html?lang=${LANG}&vinter=0`);
await p.waitForFunction(() => window.__dz?.scene === 'start');
await p.evaluate(bygg); await p.evaluate(() => window.__dz.G.play());
await p.waitForTimeout(1500);
const pos = (nm) => p.evaluate((n) => { const u = window.__dz.ui, r = u.named.get(n); if (!r) return null; const k = u.S / devicePixelRatio; return [(r.x + r.w / 2) * k, (r.y + r.h / 2) * k]; }, nm);
const tap = async (nm) => { const q = await pos(nm); if (!q) throw new Error('saknas ' + nm); await p.mouse.click(q[0], q[1]); await p.waitForTimeout(350); };
const fel = [];
const shot = (n) => p.screenshot({ path: OUT + LANG + '-' + n + '.png' });
await p.evaluate(() => { window.__dz.G.menus.closeAll(); const s = window.__dz.G.s; s.dig = null; s.cash = Math.max(s.cash, 5000); });
await p.waitForTimeout(400);
if (!(await pos('btn_dig'))) fel.push('knappen Gräv saknas');
await shot('1-hud');
await tap('btn_dig'); await shot('2-meny');
const fore = await p.evaluate(() => ({ cash: window.__dz.G.s.cash, eggs: window.__dz.G.s.eggs.length, amber: window.__dz.G.s.amber }));
await tap('dig_swamp'); await shot('3-ute');
const ute = await p.evaluate(() => window.__dz.G.s.dig);
if (!ute || ute.site !== 'swamp' || ute.dur !== 3 * 3600000) fel.push('teamet skickades inte: ' + JSON.stringify(ute));
const plan = await p.evaluate(async () => { const N = await import('/js/notify.js'); return N._notis.plan(window.__dz.G.s).map((n) => n.id); });
if (!plan.includes(520)) fel.push('ingen notis för grävteamet: ' + plan);
// Hem nu: kostar bärnsten
await p.evaluate(() => { window.__dz.G.s.amber = 100; });
await tap('dig_home');
const efter = await p.evaluate(() => ({ amber: window.__dz.G.s.amber, klar: window.__dz.G.s.dig.t0 + window.__dz.G.s.dig.dur <= Date.now() }));
if (!efter.klar || efter.amber !== 62) fel.push('Hem nu: ' + JSON.stringify(efter));
await p.waitForTimeout(300); await shot('4-hemma');
await tap('dig_claim'); await shot('5-fynd');
const slut = await p.evaluate(() => ({ dig: window.__dz.G.s.dig, eggs: window.__dz.G.s.eggs.length, amber: window.__dz.G.s.amber, n: window.__dz.G.s.digN, menu: window.__dz.G.menus.open }));
if (slut.dig || slut.eggs !== fore.eggs + 1 || slut.amber < 60 || slut.menu !== 'reward') fel.push('fynden: ' + JSON.stringify(slut));
if (fore.cash - 800 > (await p.evaluate(() => window.__dz.G.s.cash)) + 200) fel.push('kostnaden drogs fel');
// teamet hemma medan man spelar: lappen
await p.evaluate(() => { const s = window.__dz.G.s; window.__dz.G.menus.closeAll(); s.dig = { site: 'desert', t0: Date.now() - 3700000, dur: 3600000 }; });
await p.waitForTimeout(600); await shot('6-lapp');
const told = await p.evaluate(() => window.__dz.G.s.dig.told);
if (!told) fel.push('ingen lapp när teamet kom hem');
console.log(JSON.stringify({ fore, ute: ute?.site, efter, slut }));
console.log(errs.length ? 'SIDFEL ' + [...new Set(errs)].join(' | ') : 'inga sidfel');
console.log(fel.length ? '✗ ' + fel.join(' · ') : '✓ utgrävningarna fungerar');
await b.close(); srv.close(); process.exit(fel.length || errs.length ? 1 : 0);
