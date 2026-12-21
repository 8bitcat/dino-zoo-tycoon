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
  await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=${process.env.PROV_LANG || 'sv'}&${process.env.PROV_Q || 'vinter=0'}`);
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
  // ---- hemmet (rapport 2, r2m1): en Protoceratops på gräs → knappen «Hemmet: måla sand» öppnar byggläget med sand ----
  if (want('hem')) {
    await closeAll();
    const eid = await ev(async () => {
      const W = await import('/js/world.js'); const G = window.__dz.G, s = G.s;
      const e = W.addEnc(s, 3, 24, 6, 5, 1); W.rebuild(s);
      s.dinos.push({ ...s.dinos.find((q) => q.sp === 'proto' || true), id: s.nextId++, sp: 'proto', enc: e.id, name: 'Taco', mut: null, x: (3 + 3) * 16, y: (24 + 2) * 16 });
      for (let i = 0; i < 20; i++) G.sim.update(0.1); return e.id;
    });
    await show('enc', eid); await shot('hem-inhagnad');
    if (!(await tap('enc_paint', 600))) { fel++; console.log('FEL: knappen Hemmet: måla saknas'); }
    const r = await ev(() => ({ mode: window.__dz.G.game.mode, tool: window.__dz.G.game.tool }));
    console.log(W, 'hemmet-knappen:', JSON.stringify(r)); if (r.mode !== 'build' || r.tool !== 'ter_sand') { fel++; console.log('FEL: fel verktyg'); }
    await shot('hem-bygg'); await ev(() => window.__dz.G.game.setMode('play'));
  }
  // ---- målet nått (rapport 2, r2m2): lappen pekar på målraden och målraden blinkar ----
  if (want('malpil')) {
    await closeAll(); await ev(() => { const G = window.__dz.G; G.game.setMode('play'); G.s.goalDone = true; G.game.goalReached('Målet nått – tryck på målraden för belöningen!'); });
    await sleep(150); await shot('malpil-1'); await sleep(250); await shot('malpil-2');
  }
  // ---- kläckscenen (rapport 2, r2u7): knappen ska ligga ovanför hemlinjen ----
  if (want('klack')) {
    await closeAll();
    await ev(() => { const G = window.__dz.G, s = G.s; s.eggs.unshift({ id: s.nextId++, kind: 'proto' }); s.incub[0] = { egg: s.eggs.shift(), t0: Date.now() - 999999, dur: 1000 }; });
    await show('hatchery'); await tap('hatch_0', 500);
    for (let k = 0; k < 3; k++) { await page.mouse.click(W / 2, H / 2); await sleep(380); }
    await sleep(1500); await shot('klack-unge');
    const r = await ev(() => { const u = window.__dz.ui, b = u.named.get('hatch_home') || u.named.get('hatch_ok'); return b ? { bot: b.y + b.h, lim: u.H - u.safeB } : null; });
    console.log(W, 'kläckscenens knapp nederkant/hemlinje:', JSON.stringify(r));
    if (!r || r.bot > r.lim) { fel++; console.log('FEL: knappen ligger i hemlinjens zon'); }
    await closeAll();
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
  // ---- 1.0.7: spelmomenten ----
  if (want('grind')) {
    // i en ny park (visningsparken har ingen ledig plats)
    await ev(() => { const G = window.__dz.G; G.newPark(); G.guide.active = false; G.menus.closeAll(); }); await sleep(800);
    await ev(() => { const g = window.__dz.G.game; g.setMode('build'); }); await sleep(300);
    await tap('tab_enc'); await tap('tool_enclosure', 900); await shot('grind-forslag');
    const box = await ev(async () => {
      const W = await import('/js/world.js'); const G = window.__dz.G, s = G.s, cam = G.game.cam, u = window.__dz.ui, k = u.S * cam.z / devicePixelRatio;
      for (let y = 0; y < 36; y++) for (let x = 0; x < 48; x++) {
        const sx = (x * 16 + 8 - cam.x) * k, sy = (y * 16 + 8 - cam.y) * k, ex = sx + 5 * 16 * k, ey = sy + 4 * 16 * k;
        if (sx > 60 && sy > 40 && ex < innerWidth - 120 && ey < innerHeight - 110 && W.canEnclose(s, x, y, 6, 5, 1).ok && W.previewGate(s, x, y, 6, 5)) return [sx, sy, ex, ey];
      }
      return null;
    });
    console.log(W, 'grindruta', JSON.stringify(box));
    if (box) { await page.mouse.move(box[0], box[1]); await page.mouse.down(); await page.mouse.move(box[2], box[3], { steps: 6 }); await sleep(200); await shot('grind-drar'); await page.mouse.move(box[0], box[1], { steps: 2 }); await page.mouse.up(); }
    await ev(() => window.__dz.G.game.setMode('play')); await sleep(300);
  }
  if (want('visa')) {
    await ev(() => { const s = window.__dz.G.s; s.goalIdx = 3; s.goalDone = true; }); await sleep(300);
    await tap('goal', 700); await shot('visa-belon');
    await tap('reward_go', 600); await shot('visa-var');
    await ev(() => { window.__dz.G.game.setMode('play'); window.__dz.G.menus.closeAll(); }); await sleep(300);
  }
  if (want('niva')) {
    const lab = await ev(() => { const s = window.__dz.G.s, i = s.objs.findIndex((o) => o.k === 'lab'); return i >= 0 ? s.objs.splice(i, 1)[0] : null; });
    await show('level', 2); await shot('niva2');
    await closeAll(); await show('research'); await shot('labb-utan');
    await closeAll(); if (lab) await ev((o) => window.__dz.G.s.objs.push(o), lab);
  }
  if (want('borta')) { await show('offline', { cash: 1234, sec: 9000, eggs: 1, nests: 2, hungry: 1, guests: 23 }); await shot('borta'); await closeAll(); }
  if (want('par')) {
    await ev(async () => {
      const W = await import('/js/world.js'); const G = window.__dz.G, s = G.s;
      const e = W.addEnc(s, 3, 24, 7, 6, 3); W.rebuild(s); G.sim.computeEnv?.();
      const base = s.dinos.find((q) => q.sp === 'proto') || s.dinos[0];
      for (const sex of ['m', 'f']) { const d = { ...base, id: s.nextId++, enc: 0, sex, grow: 1, name: sex === 'm' ? 'Pelle' : 'Pia' }; s.dinos.push(d); G.sim.act('place', d.id, e.id); }
      G.game.center((e.x + 3) * 16, (e.y + 3) * 16);
    });
    await sleep(700); await shot('par');
  }
  // ---- 1.0.9: dagens uppdrag och rymningslarmet ----
  if (want('uppdrag')) {
    await ev(() => { const s = window.__dz.G.s; s.stats.hatched += 1; }); await sleep(300);
    await shot('uppdrag-hud');
    await tap('btn_quests', 500); await shot('uppdrag');
    await tap('quest_0', 400); await shot('uppdrag-hamtad'); await closeAll();
  }
  if (want('rymning')) {
    const id = await ev(() => { const G = window.__dz.G, d = G.s.dinos.find((q) => q.enc && q.grow >= 1); G.sim.escape(d.id); return d.id; });
    await sleep(2500); await shot('rymning');
    const p = await ev((id) => { const G = window.__dz.G, d = G.s.dinos.find((q) => q.id === id), cam = G.game.cam, u = window.__dz.ui, k = u.S / devicePixelRatio; return [(d.x - cam.x) * k, (d.y - 8 - cam.y) * k, !!d.loose]; }, id);
    console.log(W, 'rymd', JSON.stringify(p));
    await page.mouse.click(p[0], p[1]); await sleep(600);
    const kvar = await ev((id) => !!window.__dz.G.s.dinos.find((q) => q.id === id).loose, id);
    console.log(W, 'fångad', !kvar); if (kvar) { fel++; console.log('FEL: dinon fångades inte'); }
    await shot('rymning-fangad');
  }
  // ---- vinterparken (kör med PROV_Q=vinter=1) ----
  if (want('vinter')) {
    await sleep(2200); await closeAll();
    const info = await ev(async () => {
      const W = await import('/js/world.js'); const G = window.__dz.G, s = G.s; s.amber += 200;
      const gate = s.objs.find((o) => o.k === 'gate');
      let byggd = null;
      for (let r = 2; r < 12 && !byggd; r++) for (let dy = -r; dy <= r && !byggd; dy++) for (let dx = -r; dx <= r && !byggd; dx++) {
        const x = gate.x + dx, y = gate.y + dy; if (W.canPlace(s, 'kiosk_xmas', x, y).ok && W.objSpots(s, { k: 'kiosk_xmas', x, y }).length) { const q = G.sim.act('build', 'kiosk_xmas', x, y); if (q.ok) byggd = [x, y]; }
      }
      const d = s.dinos.find((q) => q.enc && q.grow >= 1); if (d) d.mut = 'frost';
      G.game.center(gate.x * 16 + 24, gate.y * 16 + 10);
      return { byggd, frost: d?.sp };
    });
    console.log(W, 'vinter', JSON.stringify(info));
    await sleep(900); await shot('vinter-entre');
    const dpos = await ev(() => { const G = window.__dz.G, d = G.s.dinos.find((q) => q.mut === 'frost'); if (d) G.game.center(d.x, d.y); return !!d; });
    await sleep(700); await shot('vinter-frost');
    await ev(() => { window.__dz.G.game.setMode('build'); }); await sleep(300); await tap('tab_shop'); await shot('vinter-bygg'); await ev(() => window.__dz.G.game.setMode('play')); await sleep(300);
    await show('vinter'); await shot('vinter-ruta');
    await tap('vinter_agg', 600); await shot('vinter-aggbutik');
    const a0 = await ev(() => window.__dz.G.s.amber);
    await tap('buy_winter', 500);
    const r = await ev(() => { const s = window.__dz.G.s; return { amber: s.amber, agg: s.eggs.filter((e) => e.kind === 'winter').length }; });
    console.log(W, 'vinterägg köpt', a0 - r.amber, 'bärnsten,', r.agg, 'ägg'); if (r.agg < 1) { fel++; console.log('FEL: vinterägget köptes inte'); }
    await closeAll();
    // kläck ägget direkt i simuleringen och kolla att det blev frost
    const k = await ev(() => { const G = window.__dz.G, s = G.s, e = s.eggs.find((q) => q.kind === 'winter'); const res = []; for (let i = 0; i < 40; i++) { const q = G.sim.hatchRoll ? G.sim.hatchRoll(e) : null; if (q) res.push(q.mut || q.sp); } return res; });
    if (k.length) { const ok = k.every((x) => x === 'frost'); console.log(W, 'vinterägg ger', [...new Set(k)].join(',')); if (!ok) { fel++; console.log('FEL: vinterägget gav annat än frost'); } }
  }
  // ---- kioskernas nivå och pris (del 27) ----
  if (want('kiosk')) {
    const oid = await ev(() => { const s = window.__dz.G.s; s.cash += 5000; return s.objs.find((o) => o.k === 'kiosk_snack')?.id; });
    await show('obj', oid); await shot('kiosk');
    await tap('pris_plus', 300); await tap('kiosk_upp', 600); await shot('kiosk-niva2');
    const r = await ev((id) => { const o = window.__dz.G.s.objs.find((q) => q.id === id); return { lvl: o.lvl, step: o.step, pris: window.__dz.G.sim.shopPrice(o) }; }, oid);
    console.log(W, 'kiosk', JSON.stringify(r)); if (r.lvl !== 2 || r.step !== 1) { fel++; console.log('FEL: nivå/pris ändrades inte'); }
    await closeAll();
    // spola fram: kunderna räknas per kiosk, och Julmarknaden (om den finns) får kunder
    const ink = await ev(() => { const G = window.__dz.G; for (let i = 0; i < 1500; i++) G.sim.update(0.1); return G.s.objs.filter((o) => o.ink).map((o) => o.k + ':' + o.ink.kidag); });
    console.log(W, 'kunder', ink.join(' '));
    await show('obj', oid); await shot('kiosk-dag'); await closeAll();
  }
  // ---- matningsshowen (del 28) ----
  if (want('show')) {
    const info = await ev(() => {
      const G = window.__dz.G, s = G.s;
      const e = s.encs.find((q) => s.dinos.some((d) => d.enc === q.id) && s.objs.some((o) => o.k === 'trough' && o.enc === q.id));
      const tr = s.objs.find((o) => o.k === 'trough' && o.enc === e.id);
      window.__showSlut = null; const og = G.onSim.bind(G); G.onSim = (ev, a) => { if (ev === 'showSlut') window.__showSlut = { dricks: a.dricks, publik: a.publik }; return og(ev, a); };
      G.game.center((e.x + e.w / 2) * 16, (e.y + e.h + 1) * 16); G.sim.startShow(tr, null);
      return { enc: e.id, vill: G.sim.guests.filter((g) => g.showWant).length };
    });
    console.log(W, 'show', JSON.stringify(info));
    await sleep(600); await shot('show-start');
    await sleep(4500); await shot('show');
    await sleep(10000);
    const r = await ev(() => window.__showSlut);
    console.log(W, 'show slut', JSON.stringify(r)); if (!r || r.publik < 1) { fel++; console.log('FEL: ingen publik på showen'); }
  }
  // ---- Dinobokens belöningar (del 29) ----
  if (want('bok')) {
    const r0 = await ev(async () => {
      const D = await import('/js/data.js'); const G = window.__dz.G, s = G.s;
      const a0 = s.amber, b0 = s.bokBel || 0;
      // arter upp till nästa femtal, och alla fem mutationer av den första
      G.sim.bokBel(); const a1 = s.amber, b1 = s.bokBel || 0; window.__bok0 = [a0, b0, a1, b1];
      const mal = (Math.floor(D.SPECIES_IDS.filter((k) => s.seen[k]).length / 5) + 1) * 5;
      for (const k of D.SPECIES_IDS) { if (D.SPECIES_IDS.filter((q) => s.seen[q]).length >= mal) break; s.seen[k] ||= { n: 1 }; }
      const sp = D.SPECIES_IDS[0]; D.MUT_IDS.forEach((m) => { s.seen[sp][m] = 1; });
      G.sim.bokBel();
      return { sp, amber: s.amber - a1, steg: (s.bokBel || 0) - b1, fore: window.__bok0, statyer: [...(s.statyer || [])] };
    });
    console.log(W, 'bok', JSON.stringify(r0));
    if (!r0.statyer.includes(r0.sp)) { fel++; console.log('FEL: ingen guldstaty'); }
    if (r0.amber !== r0.steg * 25 || r0.steg < 1) { fel++; console.log('FEL: bärnstenen stämmer inte'); }
    await sleep(1500); await shot('bok-toast');
    await show('book'); await shot('bok');
    await show('book', r0.sp); await shot('bok-art'); await closeAll();
    await ev(() => window.__dz.G.game.setMode('build')); await sleep(300); await tap('tab_need'); await sleep(200);
    for (let i = 0; i < 4; i++) await tap('tools_next', 200);
    await tap('tool_statue_gold', 300); await shot('bok-bygg');
    const b = await ev(async () => {
      const W = await import('/js/world.js'); const G = window.__dz.G, s = G.s, gate = s.objs.find((o) => o.k === 'gate');
      for (let r = 2; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const x = gate.x + dx, y = gate.y + dy; if (W.canPlace(s, 'statue_gold', x, y).ok) { const q = G.sim.act('build', 'statue_gold', x, y); if (q.ok) { G.game.setMode('play'); G.game.center(x * 16 + 16, y * 16); return { sp: q.o.sp, kvar: s.statyer.length }; } }
      }
      return null;
    });
    console.log(W, 'guldstaty', JSON.stringify(b)); if (!b?.sp) { fel++; console.log('FEL: guldstatyn ställdes inte ut'); }
    await sleep(800); await shot('bok-staty');
    const again = await ev(() => window.__dz.G.sim.act('build', 'statue_gold', 1, 1));
    if (again.ok) { fel++; console.log('FEL: andra guldstatyn gick att bygga'); }
  }
  // ---- köpen i rätt ögonblick (del 36) ----
  if (want('kop')) {
    await closeAll();
    // 1) alla kläckare upptagna och ägg som väntar → «+1 kläckare»
    await ev(() => { const s = window.__dz.G.s; s.incub = s.incub.map(() => ({ egg: { kind: 'proto' }, t0: Date.now(), dur: 600000 })); while (s.eggs.length < 2) s.eggs.push({ id: 'ex' + s.eggs.length, kind: 'proto' }); });
    await show('hatchery'); await shot('kop-klackare');
    if (!(await pos('kop_klackare'))) { fel++; console.log('FEL: ingen Extra kläckare när kläckarna är fulla'); }
    await closeAll();
    // 2) en art man saknar i Dinoboken → mysterieägget
    const sp = await ev(async () => { const D = await import('/js/data.js'); const s = window.__dz.G.s; return D.SPECIES_IDS.find((k) => !s.seen[k] && !D.SPECIES[k].event); });
    await show('book', sp); await shot('kop-bok');
    if (sp && !(await pos('bok_mysterie'))) { fel++; console.log('FEL: inget mysterieägg i boken'); }
    await tap('bok_mysterie', 500); const m = await ev(() => window.__dz.G.menus.is('shop')); console.log(W, 'mysterieägg öppnar äggbutiken:', m); await closeAll();
    // 3) startpaketet efter första boägget
    await ev(() => { const { G, prog } = window.__dz, s = G.s; delete prog.starterShown; prog.sessions = 1; s.stats.nestEggs = 0;
      const n = s.objs.find((o) => o.k === 'nest'); n.egg = { kind: 'proto' }; G.sim.act('collectNest', n.id); });
    await sleep(4000); const st = await ev(() => window.__dz.G.menus.open);
    console.log(W, 'efter första boägget:', st); if (st !== 'starter') { fel++; console.log('FEL: startpaketet visades inte efter första boägget'); }
    await shot('kop-starter'); await closeAll();
  }
  // ---- köpet Dubbel intäkt (del 39) ----
  if (want('dubbel')) {
    await closeAll();
    await ev(() => window.__dz.G.openShop()); await sleep(500); await shot('dubbel-butik');
    if (!(await pos('iap_dubbel'))) { fel++; console.log('FEL: Dubbel intäkt syns inte i butiken'); }
    const fore = await ev(() => window.__dz.G.sim.intakt(12));
    // listan rullar: den sista bärnstenspåsen ska gå att nå
    const p0 = await pos('iap_amber4');
    await page.mouse.move(W / 2, H * 0.6); await page.mouse.wheel(0, 400); await sleep(400);
    const p1 = await pos('iap_amber4'); await shot('dubbel-butik-rullad');
    console.log(W, 'bärnstensgruvan före/efter rullning:', p0 ? 'synlig' : 'dold', '→', p1 ? 'synlig' : 'dold');
    if (!p1) { fel++; console.log('FEL: sista köpet går inte att nå'); }
    await page.mouse.wheel(0, -400); await sleep(300);
    await tap('iap_dubbel', 900); await closeAll();
    const efter = await ev(() => window.__dz.G.sim.intakt(12));
    const c0 = await ev(() => { const s = window.__dz.G.s; return { e: s.stats.earned || 0, g: s.stats.guestsTotal }; });
    await sleep(15000);
    const c1 = await ev(() => { const s = window.__dz.G.s; return { e: s.stats.earned || 0, g: s.stats.guestsTotal, entry: s.entry }; });
    console.log(W, 'entrén före/efter köpet:', fore, '→', efter, '· 15 s:', c1.g - c0.g, 'gäster,', Math.round(c1.e - c0.e), 'mynt');
    if (fore !== 12 || efter !== 24) { fel++; console.log('FEL: intäkten dubblas inte'); }
    await ev(() => window.__dz.G.openShop()); await sleep(500); await shot('dubbel-agd'); await closeAll();
  }
  // ---- parkbilden (del 32) ----
  if (want('foto')) {
    await show('pause'); await shot('foto-paus');
    await tap('pause_foto', 900); await shot('foto');
    const b64 = await ev(async () => { const F = await import('/js/foto.js'); const c = F.storFoto(F.parkFoto(window.__dz.G)); return c.toDataURL('image/png').split(',')[1]; });
    fs.writeFileSync(path.join(OUT, `parkfoto-${W}.png`), Buffer.from(b64, 'base64'));
    const q = await ev(async () => { const F = await import('/js/foto.js'); return F.delaFoto(window.__dz.G, F.parkFoto(window.__dz.G)); });
    console.log(W, 'parkbild delad:', q); if (!['delad', 'lank', 'avbruten'].includes(q)) { fel++; console.log('FEL: delningen'); }
    await closeAll();
  }
  // ---- safarijeepen (del 31) ----
  if (want('safari')) {
    const info = await ev(async () => {
      const W = await import('/js/world.js'); const G = window.__dz.G, s = G.s; s.lvl = Math.max(s.lvl, 10); s.cash += 10000;
      const gate = s.objs.find((o) => o.k === 'gate');
      for (let r = 2; r < 16; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const x = gate.x + dx, y = gate.y + dy; if (W.canPlace(s, 'safari', x, y).ok && W.objSpots(s, { k: 'safari', x, y }).length) { const q = G.sim.act('build', 'safari', x, y); if (q.ok) { G.game.center(x * 16 + 24, y * 16 + 16); return { x, y, id: q.o.id }; } }
      }
      return null;
    });
    console.log(W, 'safari byggd', JSON.stringify(info)); if (!info) { fel++; console.log('FEL: stationen gick inte att bygga'); }
    else {
      await sleep(600); await shot('safari-station');
      await ev(() => window.__dz.G.game.setMode('build')); await sleep(300); await tap('tab_shop'); await shot('safari-bygg'); await ev(() => window.__dz.G.game.setMode('play')); await sleep(300);
      // spola fram tills jeepen kör, filma den sedan en stund
      const r = await ev(() => { const G = window.__dz.G; let i = 0; for (; i < 6000; i++) { G.sim.update(0.1); const j = [...G.sim.jeeps.values()][0]; if (j?.st === 'kor' && j.path.length > 8) break; } const j = [...G.sim.jeeps.values()][0]; return { steg: i, st: j?.st, ombord: j?.ombord.length, rutt: j?.path.length }; });
      console.log(W, 'jeepen', JSON.stringify(r)); if (r.st !== 'kor') { fel++; console.log('FEL: jeepen kör inte'); }
      for (let k = 0; k < 3; k++) { await ev(() => { const G = window.__dz.G, j = [...G.sim.jeeps.values()][0]; for (let i = 0; i < 25; i++) G.sim.update(0.1); G.game.center(j.x, j.y); }); await sleep(500); await shot('safari-kor' + k); }
      const r2 = await ev((id) => { const G = window.__dz.G, s = G.s; for (let i = 0; i < 3000; i++) G.sim.update(0.1); const o = s.objs.find((q) => q.id === id); return { turer: [...G.sim.jeeps.values()][0]?.turer, safari: s.stats.safari || 0, ink: o.ink }; }, info.id);
      console.log(W, 'safari', JSON.stringify(r2)); if (!r2.safari) { fel++; console.log('FEL: ingen gäst åkte klart'); }
      await show('obj', info.id); await shot('safari-ruta'); await closeAll();
    }
  }
  // ---- mutantavel (del 30) ----
  if (want('avel')) {
    const info = await ev(() => {
      const G = window.__dz.G, s = G.s;
      const e = s.encs.find((q) => s.objs.some((o) => o.k === 'nest' && o.enc === q.id) && ['m', 'f'].every((x) => s.dinos.some((d) => d.enc === q.id && d.sex === x && d.grow >= 1)));
      if (!e) return null;
      const ds = s.dinos.filter((d) => d.enc === e.id && d.grow >= 1), m = ds.find((d) => d.sex === 'm'), f = ds.find((d) => d.sex === 'f');
      for (const d of ds) d.mut = null;
      for (const r of ['r_mutant', 'r_mutavel']) if (!s.research.done.includes(r)) s.research.done.push(r);
      window.__avel = { e: e.id, m: m.id, f: f.id, sp: m.sp };
      return window.__avel;
    });
    console.log(W, 'avel', JSON.stringify(info)); if (!info) { fel++; console.log('FEL: inget par med bo'); }
    else {
      const prov = (mm, mf) => ev(([mm, mf]) => {
        const G = window.__dz.G, s = G.s, A = window.__avel, e = s.encs.find((q) => q.id === A.e), nest = s.objs.find((o) => o.k === 'nest' && o.enc === e.id);
        const m = s.dinos.find((d) => d.id === A.m), f = s.dinos.find((d) => d.id === A.f); m.mut = mm; f.mut = mf;
        let agg = 0, mut = 0, arvd = 0;
        for (let i = 0; i < 400; i++) {
          nest.egg = null; e.breed = { [A.sp]: 99 }; for (const d of s.dinos) if (d.enc === e.id) { d.happy = 1; }
          G.sim.newDay();
          if (nest.egg) { agg++; if (nest.egg.mut) { mut++; const r = G.sim.hatchRoll({ kind: A.sp, mut: true, arv: nest.egg.arv, sure: true }); if (r.mut === mm || r.mut === mf) arvd++; } }
        }
        nest.egg = null; return { agg, mutAndel: +(mut / agg).toFixed(2), arvAndel: mut ? +(arvd / mut).toFixed(2) : 0 };
      }, [mm, mf]);
      const r0 = await prov(null, null), r1 = await prov('neon', null), r2 = await prov('shadow', 'shadow');
      console.log(W, 'avel 0 mutanter', JSON.stringify(r0), '1 mutant', JSON.stringify(r1), '2 mutanter', JSON.stringify(r2));
      if (!(r0.mutAndel < 0.18 && r1.mutAndel > 0.17 && r2.mutAndel > 0.4 && r2.arvAndel > 0.55)) { fel++; console.log('FEL: avelschansen stämmer inte'); }
      await ev(() => { const G = window.__dz.G, A = window.__avel; const e = G.s.encs.find((q) => q.id === A.e); G.game.center((e.x + e.w / 2) * 16, (e.y + e.h / 2) * 16); });
      await show('enc', info.e); await shot('avel-inhagnad'); await closeAll();
      await show('research'); await shot('avel-labb'); await closeAll();
    }
  }
  if (want('start')) {
    await ev(() => { window.__dz.G.guide.reset(); window.__dz.G.goto('start'); }); await sleep(700); await shot('start-ny');
    await ev(() => { localStorage.setItem('dinozoo.guide', '{"done":true}'); }); 
  }
  await ctx.close();
}
await browser.close(); srv.close?.();
console.log(fel ? `KLART med ${fel} fel` : 'KLART utan fel');
process.exit(fel ? 1 : 0);
