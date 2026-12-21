// Prov (rapport 2, r2s5): Lagunen med havsödlor. En inhägnad full med vatten, tre fisködlor som bara simmar i vattnet,
// läktare vid lagunen som ger vattenshow av sig själv (30 i publiken, dubbel dricks), havsödlor i mysterieäggen först
// efter forskningen Lagunen, och målet «Skaffa en havsödla i en lagun».
//   node tools/prov/lagun.mjs [lang]   → skärmbilder i tools/prov/ut/
import fs from 'node:fs';
import { chromium } from 'playwright';
import { startServer } from '../serve.mjs';
import { bygg } from '../visningspark.mjs';
const LANG = process.argv[2] || 'sv';
const OUT = 'tools/prov/ut/'; fs.mkdirSync(OUT, { recursive: true });
const PORT = 9500 + Math.floor(Math.random() * 90);
const srv = await startServer(PORT);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
const errs = [], fel = []; p.on('pageerror', (e) => errs.push(e.message));
await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
await p.addInitScript((l) => { localStorage.setItem('dinozoo.lang', l); localStorage.setItem('dinozoo.guide', '{"done":true}'); }, LANG);
await p.goto(`http://127.0.0.1:${PORT}/index.html?lang=${LANG}&vinter=0&eld=0`);
await p.waitForFunction(() => window.__dz?.scene === 'start');
await p.evaluate(bygg); await p.evaluate(() => window.__dz.G.play());
await p.waitForTimeout(1200);

// 1) mysterieäggen: inga havsödlor utan Lagunen, några med
const odds = await p.evaluate(async () => {
  const D = await import('/js/data.js');
  const G = window.__dz.G, s = G.s, sim = G.sim;
  const roll = sim.hatchRoll || sim.rollEgg;
  if (!roll) return { saknas: Object.keys(sim).filter((k) => /roll|hatch/i.test(k)) };
  const rakna = () => { let n = 0; for (let i = 0; i < 4000; i++) { const r = roll({ kind: 'mystery' }); if (D.SPECIES[r.sp]?.sea) n++; } return n; };
  const done = s.research.done.slice();
  s.research.done = done.filter((r) => r !== 'r_lagoon'); const utan = rakna();
  s.research.done = done; const med = rakna();
  return { utan, med };
});
console.log('mysterieägg', JSON.stringify(odds));
if (odds.saknas) fel.push('hittar ingen kläckfunktion: ' + odds.saknas);
else { if (odds.utan !== 0) fel.push('havsödla utan Lagunen: ' + odds.utan); if (!(odds.med > 0)) fel.push('ingen havsödla med Lagunen'); }

// 2) bygg lagunen: 10×7 rutor nästan bara vatten, foderbord med fisk, läktare bredvid, tre fisködlor
const bygd = await p.evaluate(async () => {
  const W = await import('/js/world.js'); const D = await import('/js/data.js'); const { dinoName } = await import('/js/sim.js');
  const G = window.__dz.G, s = G.s, sim = G.sim; G.menus.closeAll();
  s.dinos = s.dinos.filter((d) => !D.SPECIES[d.sp].sea);
  // trikeinhägnaden (13,15) blir lagunen, och läktaren står där Lavaläsken stod (16,23)
  const gammal = s.encs.find((q) => q.x === 13 && q.y === 15);
  if (gammal) { s.dinos = s.dinos.filter((d) => d.enc !== gammal.id); for (const o of s.objs.filter((o) => o.enc === gammal.id)) W.removeObj(s, o); W.removeEnc(s, gammal); }
  for (const o of s.objs.filter((o) => o.k === 'kiosk_drink' && o.x === 16 && o.y === 23)) W.removeObj(s, o);
  W.rebuild(s);
  const e = W.addEnc(s, 13, 15, 10, 7, 3), i = W.interior(e);
  for (let y = i.y; y < i.y + i.h; y++) for (let x = i.x; x < i.x + i.w; x++) if (!(x === i.x + i.w - 1 && y === i.y)) s.tiles[y * D.MAP_W + x] = W.T.WATER;
  W.rebuild(s);
  const tr = W.canPlace(s, 'trough', i.x + 1, i.y, e.id, true); if (tr.ok) W.addObj(s, 'trough', i.x + 1, i.y, { food: 'fish', amt: 12 });
  const rb = W.canPlace(s, 'rock_big', i.x + 5, i.y + 2, e.id, true); if (rb.ok) W.addObj(s, 'rock_big', i.x + 5, i.y + 2);
  let st = W.canPlace(s, 'stand', 16, 23, null, true); if (st.ok) { W.addObj(s, 'stand', 16, 23); st.at = [16, 23]; }
  else st.why = s.objs.filter((o) => o.x >= 13 && o.x <= 21 && o.y >= 22 && o.y <= 25).map((o) => o.k + '@' + o.x + ',' + o.y);
  W.rebuild(s);
  let id = 5000;
  const dino = (sp, sex, grow = 1, mut = null) => { const d = { id: id++, sp, sex, mut, grow, enc: 0, x: 0, y: 0, dir: 1, hunger: 0.1, happy: 0.9, name: dinoName(sp), born: 1 }; s.dinos.push(d); return sim.act('place', d.id, e.id); };
  const r = [dino('ichthyo', 'm'), dino('ichthyo', 'f'), dino('ichthyo', 'f', 0.4)];
  s.dietKnown.ichthyo = ['fish'];
  sim.computeEnv();
  return { e: e.id, trough: tr.ok, stand: st.ok, at: st.at, standWhy: st.why, place: r.map((q) => q.ok), laktare: !!sim.laktareVid(e) };
});
console.log('bygge', JSON.stringify(bygd));
if (!bygd.stand || !bygd.laktare) fel.push('läktaren: ' + JSON.stringify(bygd));
if (bygd.place.some((x) => !x)) fel.push('kunde inte sätta in fisködlorna');

// 3) spola 5 minuter: alltid i vattnet, och läktaren startar en vattenshow av sig själv
const sim1 = await p.evaluate(async () => {
  const W = await import('/js/world.js'); const D = await import('/js/data.js');
  const G = window.__dz.G, s = G.s, sim = G.sim;
  const hav = () => s.dinos.filter((d) => D.SPECIES[d.sp].sea);
  let pa = 0, alla = 0, show = null, hopp = 0;
  for (let k = 0; k < 3000; k++) {
    sim.update(0.1);
    for (const d of hav()) { if (d.st === 'walk' || d.st === 'eat') continue; alla++; if (s.tiles[W.idx(Math.floor(d.x / W.TS), Math.floor(d.y / W.TS))] === W.T.WATER) pa++; }
    const sh = sim.shows.find((x) => x.vatten); if (sh && !show) show = { lakt: sh.lakt, t: k / 10 };
    if (sh) hopp += hav().filter((d) => d.st === 'happy').length;
  }
  const lyck = hav().map((d) => Math.round(d.happy * 100) / 100);
  sim.computeEnv();
  const per = sim.dinoNeeds(hav()[0]);
  return { pa, alla, show, hopp, lyck, biome: Math.round(per.biome * 100) / 100, mal: D.GOALS.find((g) => g.id === 'g_lagoon').test(s) };
});
console.log('spolning', JSON.stringify(sim1));
if (sim1.pa !== sim1.alla) fel.push(`på land ${sim1.alla - sim1.pa} av ${sim1.alla}`);
if (!sim1.show) fel.push('ingen vattenshow av sig själv'); else if (!sim1.show.lakt) fel.push('showen räknade inte läktaren');
if (!(sim1.hopp > 0)) fel.push('ingen hoppade under showen');
if (!(sim1.biome > 0.8)) fel.push('lagunen räknas inte som rätt miljö: ' + sim1.biome);
if (!sim1.mal) fel.push('målet g_lagoon klaras inte');

// 4) skärmbilder: lagunen med show, närbild, alla tre arterna, menyerna
const visa = async (namn, fn, v = 500) => { await p.evaluate(fn); await p.waitForTimeout(v); await p.screenshot({ path: OUT + LANG + '-lagun-' + namn + '.png' }); };
await visa('1-park', () => { const G = window.__dz.G; G.menus.closeAll(); G.game.cam.z = 2; G.game.center(18 * 16, 19 * 16); const e = G.s.encs[G.s.encs.length - 1]; G.sim.startShow({ enc: e.id }, null); }, 2200);
await visa('2-nara', () => { const G = window.__dz.G; G.game.cam.z = 3; G.game.center(18 * 16, 18 * 16); }, 1600);
await visa('3-arter', async () => {
  const G = window.__dz.G, s = G.s; const D = await import('/js/data.js');
  const hav = s.dinos.filter((d) => D.SPECIES[d.sp].sea); hav[0].sp = 'plesio'; hav[1].sp = 'mosa'; hav[2].sp = 'ichthyo'; hav[2].grow = 1;
  for (const d of hav) { d.st = 'idle'; d.stT = 9; }
  G.game.cam.z = 3; G.game.center(18 * 16, 18 * 16);
}, 1200);
await visa('4-hopp', () => { const G = window.__dz.G; for (const d of G.s.dinos) if (d.enc === G.s.encs[G.s.encs.length - 1].id) { d.st = 'happy'; d.stT = 9; } }, 700);
await visa('8-laktare', () => { const G = window.__dz.G; G.menus.closeAll(); G.game.cam.z = 3; G.game.center(17.5 * 16, 22 * 16); }, 600);
await visa('5-forskning', () => { const G = window.__dz.G; G.menus.closeAll(); G.menus.show('research'); }, 500);
await visa('6-bygg', () => { const G = window.__dz.G; G.menus.closeAll(); G.game.setMode('build'); G.game.setTab('need'); }, 500);
await visa('7-bok', () => { const G = window.__dz.G; G.menus.closeAll(); for (const sp of ['ichthyo', 'plesio', 'mosa']) G.s.seen[sp] = { n: 1 }; G.menus.show('book'); }, 500);
console.log(errs.length ? 'SIDFEL ' + [...new Set(errs)].join(' | ') : 'inga sidfel');
console.log(fel.length ? '✗ ' + fel.join(' · ') : '✓ lagunen fungerar');
await b.close(); srv.close(); process.exit(fel.length || errs.length ? 1 : 0);
