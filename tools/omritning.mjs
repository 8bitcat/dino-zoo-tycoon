// Före- och efterbilder till omritningen (OMRITNING.md). Grupperna körs parallellt i varsin flik.
//   node tools/omritning.mjs fore|efter [grupp,grupp]   → tools/out/omritning/<scen>-<fore|efter>.png
// Grupper: park, vinter, meny1, meny2, meny3, ark
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from './serve.mjs';
import { bygg } from './visningspark.mjs';

const LAGE = process.argv[2] || 'efter', ONLY = process.argv[3]?.split(',');
const OUT = 'tools/out/omritning';
fs.mkdirSync(OUT, { recursive: true });
const PORT = 9300 + Math.floor(Math.random() * 600), srv = await startServer(PORT), t0 = Date.now();
const br = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), fel = [];

async function sida(q, park = true) {
  const ctx = await br.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'sv-SE' });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  const p = await ctx.newPage();
  p.on('pageerror', (e) => fel.push(e.message));
  await p.addInitScript(() => {   // samma slump i före och efter, så att bilderna går att jämföra
    let s = 7; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    try { localStorage.setItem('dinozoo.guide', '{"done":true}'); } catch { /* */ }
  });
  await p.goto(`http://127.0.0.1:${PORT}/index.html?lang=sv&${q}`);
  await p.waitForFunction(() => window.__dz?.scene === 'start', null, { timeout: 30000 });
  p.shot = async (n, ms = 450) => { await wait(ms); await p.screenshot({ path: `${OUT}/${n}-${LAGE}.png` }); };
  p.mitt = (x, y) => p.evaluate(([x, y]) => window.__dz.G.game.center(x * 16, y * 16), [x, y]);
  p.show = async (n, k, a = null, ms) => {
    await p.evaluate(([k, a]) => { const m = window.__dz.G.menus; m.closeAll(); m.show(k, a); }, [k, a]);
    await p.shot(n, ms);
  };
  if (park) { await p.evaluate(bygg); await wait(500); await p.evaluate(() => window.__dz.G.menus.closeAll()); }
  return p;
}

const DAG = 'vinter=0&kvall=0&eld=0';
const GR = {
  async park() {
    const s = await sida(DAG, false); await s.shot('start', 900);
    const p = await sida(DAG);
    for (const [n, x, y] of [['park-mitten', 24, 16], ['park-rex', 18, 10], ['park-raptor', 31, 10], ['park-trike', 18, 18], ['park-stego', 31, 18], ['park-kiosker', 20, 24], ['park-entre', 25, 27]]) { await p.mitt(x, y); await p.shot(n); }
    await p.evaluate(() => { const g = window.__dz.G.game; g.center(480, 176); g.setMode('build'); });
    for (const t of ['path', 'enc', 'shop', 'need']) { await p.evaluate((t) => window.__dz.G.game.setTab(t), t); await p.shot('bygg-' + t); }
  },
  async vinter() {
    const p = await sida('vinter=1&kvall=0'); await p.mitt(24, 24); await p.shot('vinter', 900); await p.show('vinterruta', 'vinter');
    const k = await sida('vinter=0&kvall=1&eld=0'); await k.mitt(24, 20); await k.shot('kvall', 700);
  },
  async meny1() {
    const p = await sida(DAG);
    await p.evaluate(() => {
      const G = window.__dz.G, d = { id: 5000, sp: 'rex', sex: 'f', mut: 'gold', grow: 0, enc: 0, x: 0, y: 0, dir: 1, hunger: 0.3, happy: 0.6, name: 'Rex' };
      G.s.dinos.push(d);
      G.menus.show('hatch', { res: { ok: true, sp: 'rex', mut: 'gold', dino: d, first: false, newMut: true, eggKind: 'mutant' }, t: 0, taps: 3, ot: 0.6, egg: { kind: 'mutant' } });
    });
    await p.shot('klackning', 1500);
    for (const [n, k, a] of [['klackeri', 'hatchery'], ['aggbutik', 'shop'], ['dinoboken', 'book'], ['dinoboken-rex', 'book', 'rex'], ['forskning', 'research']]) await p.show(n, k, a);
  },
  async meny2() {
    const p = await sida(DAG);
    const id = await p.evaluate(() => { const s = window.__dz.G.s; return { d: s.dinos.find((q) => q.sp === 'trike').id, e: s.encs[0].id, k: s.objs.find((o) => o.k === 'kiosk_snack').id }; });
    for (const [n, k, a, ms] of [['dinosaurien', 'dino', id.d], ['inhagnad', 'enc', id.e], ['kiosken', 'obj', id.k], ['personal', 'staff'], ['parken', 'park'], ['niva', 'level', 5, 1200]]) await p.show(n, k, a, ms);
  },
  async meny3() {
    const p = await sida(DAG);
    await p.evaluate(() => window.__dz.G.openShop()); await p.shot('butiken');
    for (const [n, k] of [['gava', 'daily'], ['uppdrag', 'quests'], ['paus', 'pause'], ['vanner', 'friends'], ['installningar', 'settings']]) await p.show(n, k);
  },
  async ark() {   // alla arter och föremål ur spelets egna ritfunktioner, på spelets gräs, 4×
    const p = await sida('vinter=0', false);
    const ark = [['dino-a', 'd', 0, 5], ['dino-b', 'd', 5, 10], ['dino-c', 'd', 10, 14], ['dino-d', 'd', 14, 18], ['dino-e', 'd', 18, 30], ['mutationer', 'm'], ['agg', 'e'],
      ['natur', 'o', 0], ['butiker', 'o', 1], ['service', 'o', 2], ['byggnader', 'o', 3], ['folk', 'p'], ['ikoner', 'i'], ['loggan', 'l'], ['ikon', 'k']];
    for (const [n, kind, a, b] of ark) {
      const b64 = await p.evaluate(async ([kind, a, b]) => {
        const W = await import('/js/art/world.js'), D = await import('/js/art/dinos.js'), U = await import('/js/art/ui.js'), { SPECIES } = await import('/js/data.js');
        if (kind === 'k') { const c = document.createElement('canvas'); c.width = c.height = 512; c.getContext('2d').drawImage(U.appIcon(), 0, 0, 512, 512); return c.toDataURL().split(',')[1]; }
        const Z = 4, w = 300, h = 190, c = document.createElement('canvas'); c.width = w * Z; c.height = h * Z;
        const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.scale(Z, Z);
        for (let y = 0; y < 12; y++) for (let x = 0; x < 19; x++) g.drawImage(W.groundTile('grass', x, y), x * 16, y * 16);
        let x = 8, y = 6, rh = 0;
        const rad = (ims, gap = 6) => {
          const m = Math.max(...ims.map((i) => i.height)), tw = ims.reduce((s, i) => s + i.width + gap, 0);
          if (x > 8 && x + tw > w) { x = 8; y += rh + 4; rh = 0; }
          for (const i of ims) { g.drawImage(i, x, y + m - i.height); x += i.width + gap; }
          rh = Math.max(rh, m);
        };
        const sp = Object.keys(SPECIES);
        if (kind === 'd') for (const k of sp.slice(a, b)) rad([D.dinoFrame(k), D.dinoFrame(k, { baby: true })], 6);
        if (kind === 'm') for (const k of ['trike', 'rex']) for (const m of ['albino', 'gold', 'neon', 'crystal', 'shadow', 'frost']) rad([D.dinoFrame(k, { mut: m })], 1);
        if (kind === 'o') {
          const l = [['tree_oak', 'tree_conifer', 'tree_palm', 'park_tree', 'fern', 'bush', 'cactus', 'rock_small', 'rock_big', 'flowers', 'trough', 'nest'], ['kiosk_snack', 'kiosk_drink', 'kiosk_ice', 'kiosk_gift', 'kiosk_xmas', 'stand'],
            ['bin', 'bench', 'bench_roof', 'toilet', 'lamp', 'fountain', 'statue', 'staff_hut'], ['gate', 'hatchery', 'lab', 'safari']][a];
          rad(l.slice(0, 5).map((k) => W.objCanvas(k)), 8);
          if (l.length > 5) { x = 8; y += rh + 8; rh = 0; rad(l.slice(5).map((k) => W.objCanvas(k, { frame: k === 'trough' ? 2 : k === 'nest' ? 1 : 0 })), 8); }
          if (a === 3) { x = 8; y += rh + 8; rh = 0; for (const f of 'rlud') rad([W.jeep(3, 0, f)]); }
          if (a === 0) { x = 8; y += rh + 8; rh = 0; for (const lv of [1, 2, 3]) { for (let i = 0; i < 5; i++) g.drawImage(W.fenceTile(lv, { e: i < 4, w: i > 0 }, i === 2), x + i * 16, y); x += 90; } }
        }
        if (kind === 'p') {
          for (let i = 0; i < 48; i++) rad([W.person(W.randomLook(i * 7 + 1), i % 4, i % 3 ? 'idle' : 'walk', 2)], 7);
          for (const r of ['keeper', 'janitor', 'scientist', 'guard']) for (const d of [0, 3]) rad([W.person(W.staffLook(r), d, 'idle', 0)], 7);
        }
        if (kind === 'e') {
          for (const k of ['compy', 'stego', 'trike', 'rex', 'mystery', 'mutant', 'winter', 'fire']) rad([D.eggBig(k)], 3);
          for (const k of [...sp.slice(0, 13), 'mystery', 'mutant']) rad([D.eggCanvas(k)], 3);
          for (const k of sp) rad([D.dinoIcon(k)], 2);
        }
        if (kind === 'i') { g.fillStyle = '#f2e0b8'; g.fillRect(0, 0, w, h); for (const n of U.ICON_NAMES) rad([U.icon(n)], 3); }
        if (kind === 'l') rad([U.logo()], 6);
        return c.toDataURL().split(',')[1];
      }, [kind, a, b]);
      fs.writeFileSync(`${OUT}/${n}-${LAGE}.png`, Buffer.from(b64, 'base64'));
    }
  },
};
await Promise.all(Object.entries(GR).filter(([k]) => !ONLY || ONLY.includes(k)).map(async ([k, f]) => {
  try { await f(); console.log('✓', k, ((Date.now() - t0) / 1000).toFixed(1) + ' s'); } catch (e) { fel.push(k + ': ' + e.message); }
}));
if (fel.length) { console.log('FEL:\n' + [...new Set(fel)].join('\n')); process.exitCode = 1; }
srv.closeAllConnections?.(); srv.close(); await Promise.race([br.close(), wait(3000)]); process.exit();
