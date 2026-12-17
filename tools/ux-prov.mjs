// Prov för rapportens UX-förslag (rapport 17 dec): skärmbilder i iPhone 844×390 och 932×430 med notch och hemlinje
// (21 pt) inlagda som i appen. Bilderna hamnar i tools/prov/ux/.  node tools/ux-prov.mjs [steg,steg]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(ROOT + '/node_modules/');
const { chromium } = require('playwright');
const { startServer } = await import('file:///' + ROOT.replace(/\\/g, '/') + '/tools/serve.mjs');
const { bygg } = await import('file:///' + ROOT.replace(/\\/g, '/') + '/tools/visningspark.mjs');
const OUT = path.join(ROOT, 'tools/prov/ux'); fs.mkdirSync(OUT, { recursive: true });
const PORT = 9600 + Math.floor(Math.random() * 300);
const only = process.argv[2] ? process.argv[2].split(',') : null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const srv = await startServer(PORT);
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
let fel = 0;
for (const [W, H, inset] of [[844, 390, 47], [932, 430, 59]]) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'sv-SE' });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { fel++; console.log('FEL', e.message); });
  await page.addInitScript((inset) => {
    try { if (!sessionStorage.getItem('provstart')) { sessionStorage.setItem('provstart', '1'); localStorage.clear(); localStorage.setItem('dinozoo.guide', '{"done":true}');  } } catch { /* */ }
    const og = window.getComputedStyle;
    window.getComputedStyle = function (el, ...r) {
      const cs = og.call(this, el, ...r);
      if (el && el.style && el.style.cssText.includes('safe-area-inset')) return new Proxy(cs, { get(t, p) { if (p === 'paddingLeft' || p === 'paddingRight') return inset + 'px'; if (p === 'paddingBottom') return '21px'; const v = t[p]; return typeof v === 'function' ? v.bind(t) : v; } });
      return cs;
    };
  }, inset);
  const ev = (f, a) => page.evaluate(f, a);
  const pos = (nm) => ev((nm) => { const u = window.__dz.ui, r = u.named.get(nm); if (!r) return null; const k = u.S / devicePixelRatio; return [(r.x + r.w / 2) * k, (r.y + r.h / 2) * k, r.x, r.x + r.w, u.W]; }, nm);
  const tap = async (nm, wait = 400) => { const p = await pos(nm); if (!p) { console.log('  saknas:', nm); return false; } await page.mouse.click(p[0], p[1]); await sleep(wait); return true; };
  const shot = async (n) => { await sleep(250); await page.screenshot({ path: path.join(OUT, `${n}-${W}.png`) }); };
  const want = (n) => !only || only.includes(n);
  await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=${process.env.PROV_LANG || 'sv'}`);
  await page.waitForFunction(() => window.__dz?.scene === 'start', null, { timeout: 20000 });
  await ev(bygg); await sleep(800);
  await ev(() => { const G = window.__dz.G; if (window.__dz.scene !== 'game') G.play(); G.menus.closeAll?.(); }); await sleep(800);
  await ev(() => window.__dz.G.menus.closeAll?.()); await sleep(300);
  if (want('park')) await shot('park');
  if (want('bygg')) {
    await ev(() => window.__dz.G.game.setMode('build')); await sleep(400);
    await tap('tab_enc'); await shot('bygg-enc');
    // allt i fliken ska gå att nå: bläddra till slutet
    const n0 = await pos('tool_cactus'); console.log(W, 'kaktus före bläddring', n0 && n0[3] <= n0[4] ? 'synlig' : 'utanför');
    for (let i = 0; i < 4; i++) await tap('tools_next', 250);
    await shot('bygg-enc-slut');
    const n1 = await pos('tool_cactus'); console.log(W, 'kaktus efter bläddring', n1 ? `x ${n1[2]}–${n1[3]} av ${n1[4]}` : 'saknas');
    for (const lv of [1, 2, 3]) { const p = await pos('fence_' + lv); console.log(W, 'staket', lv, p ? `x ${p[2]}–${p[3]} av ${p[4]}` : 'SAKNAS'); }
    await tap('fence_2'); await shot('bygg-sten');
    await tap('tab_need'); await shot('bygg-need');
    await tap('tab_path'); await shot('bygg-path');
    await ev(() => window.__dz.G.game.setMode('play')); await sleep(300);
  }
  if (want('belon')) {
    await ev(() => { const s = window.__dz.G.s; s.goalDone = true; }); await sleep(300);
    await tap('goal', 700); await shot('belon');
    await ev(() => window.__dz.G.menus.closeAll?.()); await sleep(300);
  }
  const show = async (n, a = null, w = 500) => { await ev(([n, a]) => window.__dz.G.menus.show(n, a), [n, a]); await sleep(w); };
  const closeAll = async () => { await ev(() => window.__dz.G.menus.closeAll()); await sleep(250); };
  if (want('placera')) {
    // en Stegosaurus som väntar och en inhägnad av trä: rutan ska erbjuda «Byt staket» och «Ny inhägnad: stenmur»
    const id = await ev(async () => {
      const W = await import('/js/world.js'); const G = window.__dz.G, s = G.s;
      const e = W.addEnc(s, 3, 24, 7, 6, 1); W.rebuild(s); G.sim.computeEnv?.();
      const d = { ...s.dinos.find((q) => q.sp === 'stego'), id: s.nextId++, enc: null, name: 'Stella' }; s.dinos.push(d); return d.id;
    });
    await show('placeDino', id); await shot('placera');
    const cash0 = await ev(() => window.__dz.G.s.cash);
    const n = await ev(() => window.__dz.G.s.encs.length);
    await tap('move_in_' + (n - 1), 700);
    const r = await ev((id) => { const G = window.__dz.G, d = G.s.dinos.find((q) => q.id === id), e = G.s.encs.find((q) => q.id === d.enc); return { enc: d.enc, fence: e?.fence, cash: G.s.cash }; }, id);
    console.log(W, 'byt staket + flytta in:', JSON.stringify(r), 'kostade', cash0 - r.cash);
    if (r.fence !== 2) { fel++; console.log('FEL: staketet byttes inte'); }
    await closeAll();
    const eid = await ev(() => window.__dz.G.s.encs[0].id);
    await show('enc', eid); await shot('inhagnad'); await closeAll();
  }
  if (want('butik')) { await ev(() => window.__dz.G.openShop()); await sleep(500); await shot('butik'); await closeAll(); }
  if (want('personal')) {
    await show('staff'); await shot('personal');
    await tap('fire_0', 500); await shot('personal-fraga'); await closeAll();
  }
  if (want('gava')) { await ev(() => localStorage.removeItem('dinozoo.gavor')); await show('daily'); await shot('gava'); await closeAll(); }
  if (want('riv')) {
    const oid = await ev(() => window.__dz.G.s.objs.find((o) => o.k === 'kiosk_snack')?.id);
    await show('obj', oid); await tap('obj_remove', 500); await shot('riv-fraga'); await closeAll();
  }
  await ctx.close();
}
await browser.close(); srv.close?.();
console.log(fel ? `KLART med ${fel} fel` : 'KLART utan fel');
process.exit(fel ? 1 : 0);
