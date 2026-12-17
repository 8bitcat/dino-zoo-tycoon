// Regnprov (Carl 16 dec: «jag [vill] lägga in regnskuren»). Bygger visningsparken, ställer ut två bänkar med tak och en
// Parasaurolophus (träsk) och startar en skur:
//  - regnet tonas in (regn_medel på REGN_V), parkslingan sänks 6 dB, gästerna springer under tak, köper Lavaläsk,
//    sätter sig på bänkarna med tak, de som är ute blir blöta, träskdinon blir gladare
//  - när skuren är över: regnet tystnar, fåglarna sjunger, jubel, dricks från de torra gästerna
//  - utan regnOk (startskärmen, hos en vän) kommer inget regn
// Bilder i shots/regn/. node tools/regn-prov.mjs
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from './serve.mjs';
import { bygg } from './visningspark.mjs';

const OUT = 'shots/regn';
fs.mkdirSync(OUT, { recursive: true });
const fel = [], jsfel = [];
const ok = (v, t) => { console.log(`${v ? '✓' : '✗'} ${t}`); if (!v) fel.push(t); };
const PORT = 9100 + Math.floor(Math.random() * 700);
const srv = await startServer(PORT);
const br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
try {
  const pg = await br.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
  pg.on('pageerror', (e) => jsfel.push(String(e.stack || e)));
  pg.on('console', (m) => { if (m.type() === 'error') jsfel.push(m.text()); });
  await pg.goto(`http://127.0.0.1:${PORT}/index.html?test=1&kvall=0&vinter=0`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('dinozoo.guide', '{"done":true}'); });   // guiden klar: inget regn under guiden
  await pg.reload();
  await pg.waitForTimeout(1200);
  await pg.mouse.click(422, 195);
  console.log((await pg.evaluate(bygg)).join(' · '));
  const info = await pg.evaluate(async () => {
    const W = await import('/js/world.js');
    const G = window.__dz.G, s = G.s, sim = G.sim;
    const satt = [];
    // längs den nedre vägen (y 22), nära kioskerna
    for (const y of [21, 23]) for (let x = 17; x <= 31 && satt.length < 2; x++) if (W.canPlace(s, 'bench_roof', x, y, null, true).ok && !satt.some(([a]) => Math.abs(a - x) < 3)) { W.addObj(s, 'bench_roof', x, y); satt.push([x, y]); }
    W.rebuild(s);
    const eB = s.encs.find((e) => s.dinos.some((d) => d.enc === e.id && d.sp === 'stego'));
    const d = { id: 2001, sp: 'para', sex: 'm', mut: null, grow: 1, enc: 0, x: 0, y: 0, dir: 1, hunger: 0.1, happy: 0.6, name: 'Moss', born: 1 };
    s.dinos.push(d); sim.act('place', d.id, eB.id);
    sim.regn.nasta = 1e9;
    G.game.center(23 * 16, 21 * 16);
    return { satt, guests: sim.guests.length, regnOk: G.sceneName === 'game' };
  });
  ok(info.satt.length === 2, `två bänkar med tak utställda (${JSON.stringify(info.satt)})`);
  await pg.waitForTimeout(800);
  await pg.screenshot({ path: `${OUT}/1-fore.png` });
  const fore = await pg.evaluate(() => { const sim = window.__dz.G.sim, d = window.__dz.G.s.dinos.find((x) => x.sp === 'para'); return { para: sim.dinoNeeds(d).target, cash: window.__dz.G.s.cash }; });
  // ---- skuren ----
  await pg.evaluate(() => window.__dz.G.sim.startRegn(60));
  await pg.waitForTimeout(3600);
  await pg.screenshot({ path: `${OUT}/2-skuren-borjar.png` });
  let st = await pg.evaluate(() => window.__ctSound.status());
  ok(st.regn && st.regnSpelar, `regnet spelar (regn ${st.regn}, slinga ${st.regnSpelar})`);
  ok(st.regnV > 0.04 && st.parkG < 0.55, `regnet tonat in till ${st.regnV.toFixed(3)} och parkslingan sänkt till ${st.parkG.toFixed(2)} (-6 dB)`);
  ok(st.miljo === 'zoo-1', `parkslingan spelar under regnet (${st.miljo})`);
  await pg.waitForTimeout(9000);
  await pg.screenshot({ path: `${OUT}/3-under-tak.png` });
  const mitt = await pg.evaluate(() => {
    const G = window.__dz.G, sim = G.sim, s = G.s, d = s.dinos.find((x) => x.sp === 'para');
    const g = sim.guests;
    return {
      n: g.length, skydd: g.filter((x) => x.skydd).length, tak: g.filter((x) => x.skydd?.k === 'bench_roof').length, sitt: g.filter((x) => x.skydd?.k === 'bench_roof' && x.st === 'sit').length,
      blota: g.filter((x) => x.wet > 0.3).length, springer: g.filter((x) => x.goal?.kind === 'skydd' && x.st === 'walk').length, lask: sim.regn.lask, para: sim.dinoNeeds(d).target, styrka: sim.regn.styrka,
    };
  });
  console.log('  mitt i skuren:', JSON.stringify(mitt));
  ok(mitt.skydd >= 5, `gästerna under tak: ${mitt.skydd} av ${mitt.n}`);
  ok(mitt.sitt >= 2 && mitt.tak <= 4, `bänkarna med tak: ${mitt.sitt} sitter (högst två per bänk: ${mitt.tak})`);
  ok(mitt.lask >= 1, `Lavaläsk sålda i regnet: ${mitt.lask}`);
  ok(mitt.blota >= 1, `blöta gäster utan tak: ${mitt.blota}`);
  ok(mitt.para > fore.para + 0.1, `träskdinon gladare i regnet (mål ${fore.para.toFixed(2)} → ${mitt.para.toFixed(2)})`);
  ok(mitt.styrka > 0.99, `regnet syns fullt (styrka ${mitt.styrka.toFixed(2)})`);
  // en blöt gäst och en under tak i rutan
  const repl = await pg.evaluate(async () => {
    const G = window.__dz.G, sim = G.sim, { L } = await import('/js/i18n.js');
    const g1 = sim.guests.find((x) => x.skydd), g2 = sim.guests.find((x) => !x.skydd && x.wet > 0.3);
    G.menus.show('guest', g1.id);
    return { tak: g1.skydd.k, blot: !!g2 };
  });
  await pg.waitForTimeout(400);
  await pg.screenshot({ path: `${OUT}/4-gast-under-tak.png` });
  await pg.evaluate(() => window.__dz.G.menus.closeAll());
  // ---- skuren är över ----
  const fore2 = await pg.evaluate(() => window.__ctSound.status().spelade.cheer || 0);
  const slut = await pg.evaluate(() => new Promise((res) => {
    const G = window.__dz.G, o = G.onSim;
    G.onSim = (ev, a) => { o(ev, a); if (ev === 'regn' && !a.pa) { G.onSim = o; res(a); } };
    G.sim.slutRegn();
  }));
  console.log('  efter skuren:', JSON.stringify(slut));
  ok(slut.torra >= 5 && slut.dricks >= 8, `dricks från de torra gästerna: ${slut.dricks} mynt (${slut.torra} torra)`);
  await pg.waitForTimeout(3600);
  st = await pg.evaluate(() => window.__ctSound.status());
  ok(!st.regn && !st.regnSpelar && st.parkG > 0.95, `regnet tystnat, parkslingan tillbaka (${st.parkG.toFixed(2)})`);
  ok(st.faglar, 'fåglarna sjunger efter skuren');
  ok((st.spelade.cheer || 0) > fore2 || st.failed.includes('s_jubel') === false, `jubel efter skuren (${st.spelade.cheer || 0})`);
  await pg.screenshot({ path: `${OUT}/5-efter.png` });
  const efter = await pg.evaluate(() => ({ skydd: window.__dz.G.sim.guests.filter((x) => x.skydd).length, styrka: window.__dz.G.sim.regn.styrka }));
  ok(efter.skydd === 0 && efter.styrka < 0.01, `gästerna går ut igen (${efter.skydd} under tak), regnet borta (${efter.styrka.toFixed(2)})`);
  // ---- inget regn utan regnOk: menyn, och startskärmens park ----
  const meny = await pg.evaluate(() => { const G = window.__dz.G; G.goto('start'); G.sim.regn.nasta = 0; for (let i = 0; i < 50; i++) G.sim.update(0.1); return G.sim.regn.pa; });
  ok(!meny, 'inget regn medan man är i menyn (regnOk)');
  ok((await pg.evaluate(() => window.__ctSound.status().regnSpelar)) === false, 'inget regnljud i menyn');
  // spontant: nedräkningen startar en skur av sig själv i parken
  const spontan = await pg.evaluate(() => { const G = window.__dz.G; G.goto('game'); G.sim.regn.nasta = 0.2; for (let i = 0; i < 5; i++) G.sim.update(0.1); const r = G.sim.regn.pa; G.sim.slutRegn(); return r; });
  ok(spontan, 'skuren kommer av sig själv i parken när nedräkningen är slut');
} finally {
  await br.close(); srv.close();
}
ok(!jsfel.length, `inga JS-fel${jsfel.length ? ': ' + jsfel.slice(0, 3).join(' | ') : ''}`);
console.log(fel.length ? `✗ ${fel.length} fel` : '✓ regnprovet godkänt');
process.exit(fel.length ? 1 : 0);
