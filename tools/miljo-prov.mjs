// Miljöprov (16 dec, ljudvalet): parkens miljöljud och de små ljuden från dinosaurierna och gästerna.
//  1. Utan godkända slingor (som i appen nu): parken spelar dag-låten, inget miljöljud, ingen Parkljud-knapp.
//  2. Med testslingor (?test=1&miljo=…, filerna kopieras tillfälligt till audio/miljo/ från D:\GamesProjects\miljoljud
//     och tas bort efteråt): parken spelar slingan i stället för dag-låten på MILJO_V, kvällsslingan när ?kvall=1,
//     ducking när en effekt spelas, Parkljud av/på, menyn tystar slingan.
//  3. Djur- och gästljuden: alla varianter laddas, spärren släpper bara fram ett djurläte per KAT_PAUS.
// node tools/miljo-prov.mjs
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIB = 'D:/GamesProjects/miljoljud/inspelat';
const DIR = path.join(ROOT, 'audio/miljo');
const fel = [];
const ok = (villkor, text) => { console.log(`${villkor ? '✓' : '✗'} ${text}`); if (!villkor) fel.push(text); };
const src = fs.readFileSync(path.join(ROOT, 'js/sound.js'), 'utf8');
const MILJO_V = Number(/const MILJO_V = ([\d.]+)/.exec(src)[1]);
ok(/const MILJO_GODKANDA = \[\];/.test(src), 'inga slingor godkända i koden (Carl har inte tryckt OK än)');
ok(!fs.existsSync(DIR) || !fs.readdirSync(DIR).length, 'audio/miljo är tom: inga ogodkända slingor följer med appen');

const PORT = 9100 + Math.floor(Math.random() * 700);
const srv = await startServer(PORT);
const br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const testfiler = [];
async function sida(q) {
  const pg = await br.newPage({ viewport: { width: 844, height: 390 } });
  const jsfel = [];
  pg.on('pageerror', (e) => jsfel.push(String(e)));
  await pg.goto(`http://127.0.0.1:${PORT}/index.html?test=1${q}`);
  await pg.waitForTimeout(1200);
  await pg.mouse.click(422, 195);
  const st = () => pg.evaluate(() => window.__ctSound.status());
  const vanta = async (fn) => { for (let i = 0; i < 40; i++) { await pg.waitForTimeout(300); const s = await st(); if (fn(s)) return s; } return st(); };
  return { pg, jsfel, st, vanta };
}
try {
  // ---- 1. som i appen nu ----
  {
    const { pg, jsfel, vanta } = await sida('');
    await pg.evaluate(() => window.__dz.G.goto('game'));
    const s = await vanta((x) => x.spelar === 'dag' && x.musikV > 0.03);
    ok(s.spelar === 'dag' && !s.miljo, `utan godkända slingor spelar parken dag-låten (${s.spelar}), miljöljud: ${s.miljo || 'inget'}`);
    const harKnapp = await pg.evaluate(async () => (await import('./js/sound.js')).hasMiljo());
    ok(!harKnapp, 'ingen Parkljud-knapp i inställningarna utan godkänd slinga');
    // djur- och gästljuden
    await pg.evaluate(async () => { const m = await import('./js/sound.js'); for (const n of ['dinoS', 'dinoM', 'dinoL', 'snort', 'laugh', 'ooh', 'sigh']) m.play(n); });
    await pg.waitForTimeout(400);
    let x = await vanta((y) => ['dino_liten_1', 'dino_stor_3', 'gast_suck_3', 'fnys_3'].every((f) => y.loaded.includes('s_' + f)));
    const nya = fs.readdirSync(path.join(ROOT, 'audio/sfx')).filter((f) => /^(dino_|fnys_|gast_)/.test(f)).map((f) => 's_' + f.slice(0, -4));
    ok(nya.length === 21 && nya.every((k) => x.loaded.includes(k)), `alla ${nya.length} djur- och gästljud laddade (${nya.filter((k) => x.loaded.includes(k)).length})`);
    // parkens egna djur tar också spärren: gå till menyn (ingen simulering) och vänta ut den
    await pg.evaluate(() => window.__dz.G.goto('start'));
    await pg.waitForTimeout(4500);
    const fore = await pg.evaluate(() => ({ ...window.__ctSound.status().spelade }));
    await pg.evaluate(async () => { const m = await import('./js/sound.js'); m.play('dinoS'); m.play('dinoL'); m.play('snort'); m.play('laugh'); m.play('sigh'); });
    await pg.waitForTimeout(200);
    x = await pg.evaluate(() => window.__ctSound.status());
    const d = (n) => (x.spelade[n] || 0) - (fore[n] || 0);
    const djur = d('dinoS') + d('dinoL') + d('snort'), gast = d('laugh') + d('sigh');
    ok(djur === 1 && gast === 1, `spärren: ett djurläte (${djur}) och ett gästljud (${gast}) av fem anrop i rad`);
    ok(!jsfel.length, `inga JS-fel${jsfel.length ? ': ' + jsfel.join(' | ') : ''}`);
    await pg.close();
  }
  // ---- 2. med testslingor ----
  fs.mkdirSync(DIR, { recursive: true });
  for (const f of ['zoo-1', 'zoo-kvall-1']) {
    const k = path.join(LIB, f + '.m4a');
    if (!fs.existsSync(k)) { console.log(`  (${f}.m4a finns inte i biblioteket, hoppar över)`); continue; }
    fs.copyFileSync(k, path.join(DIR, f + '.m4a')); testfiler.push(f);
  }
  for (const kvall of [false, true]) {
    const { pg, jsfel, st, vanta } = await sida(`&miljo=${testfiler.join(',')}&kvall=${kvall ? 1 : 0}`);
    const vantad = kvall && testfiler.includes('zoo-kvall-1') ? 'zoo-kvall-1' : 'zoo-1';
    await pg.evaluate(() => window.__dz.G.goto('game'));
    let s = await vanta((x) => x.miljo === vantad && x.miljoV > MILJO_V * 0.95, MILJO_V);
    ok(s.miljo === vantad && !s.spelar, `parken ${kvall ? 'på kvällen' : 'på dagen'}: ${s.miljo} i stället för dag-låten (låt: ${s.spelar || 'ingen'}), volym ${s.miljoV.toFixed(3)} (MILJO_V ${MILJO_V})`);
    await pg.evaluate(async () => (await import('./js/sound.js')).play('cash'));
    await pg.waitForTimeout(150);
    s = await st();
    ok(s.miljoDuck < 0.6, `ducking: slingan sänks när kassan låter (${s.miljoDuck.toFixed(2)})`);
    s = await vanta((x) => x.miljoDuck > 0.98);
    ok(s.miljoDuck > 0.98, `och kommer tillbaka efteråt (${s.miljoDuck.toFixed(2)})`);
    ok(await pg.evaluate(async () => (await import('./js/sound.js')).hasMiljo()), 'Parkljud-knappen finns när en slinga är godkänd');
    await pg.evaluate(async () => (await import('./js/sound.js')).setMiljoOff(true));
    s = await vanta((x) => x.miljoBus < 0.01);
    ok(s.miljoOff && s.miljoBus < 0.01, `Parkljud av: miljöbussen ${s.miljoBus.toFixed(3)}, musiken orörd (${s.musicOff ? 'av' : 'på'})`);
    await pg.evaluate(async () => (await import('./js/sound.js')).setMiljoOff(false));
    await pg.evaluate(() => window.__dz.G.goto('start'));
    s = await vanta((x) => !x.miljo && x.spelar === 'meny');
    ok(!s.miljo && s.spelar === 'meny', `menyn: slingan tystnar (${s.miljo || 'ingen'}), menylåten spelar (${s.spelar})`);
    ok(!jsfel.length, `inga JS-fel${jsfel.length ? ': ' + jsfel.join(' | ') : ''}`);
    await pg.close();
  }
} finally {
  for (const f of testfiler) fs.rmSync(path.join(DIR, f + '.m4a'), { force: true });
  try { if (!fs.readdirSync(DIR).length) fs.rmdirSync(DIR); } catch { /* ok */ }
  await br.close(); srv.close();
}
console.log(fel.length ? `✗ ${fel.length} fel` : '✓ miljöprovet godkänt');
process.exit(fel.length ? 1 : 0);
