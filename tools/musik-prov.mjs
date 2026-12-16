// Musikprov (16 dec, «Ny, lugnare bakgrundsmusik»): spelar menyn, parken på dagen och parken på kvällen i Playwright
// och kollar att rätt låt spelas, att musiken går att stänga av och att den ligger klart under ljudeffekterna.
// Nivån räknas ur filerna (ffmpeg ebur128) gånger volymerna i js/sound.js: musikens loudness i högtalaren mot
// effekternas högsta korta loudness (M) i högtalaren. Kravet är minst 6 LU lägre.
// node tools/musik-prov.mjs
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fel = [];
const ok = (villkor, text) => { console.log(`${villkor ? '✓' : '✗'} ${text}`); if (!villkor) fel.push(text); };

// ---- nivåerna ur filerna ----
function matt(fil) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', fil, '-af', 'ebur128=framelog=info:peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const sum = r.slice(r.lastIndexOf('Summary:'));
  const I = Number((/I:\s*(-?[\d.]+)/.exec(sum) || [])[1]);
  const M = [...r.matchAll(/ M:\s*(-?[\d.]+)/g)].map((m) => Number(m[1])).filter((x) => x > -70);
  return { I, Mmax: M.length ? Math.max(...M) : -99 };
}
const src = fs.readFileSync(path.join(ROOT, 'js/sound.js'), 'utf8');
const MASTER = Number(/const MASTER = ([\d.]+)/.exec(src)[1]);
const BUS = Number(/sfxBus\.gain\.value = ([\d.]+)/.exec(src)[1]);
const db = (g) => 20 * Math.log10(g);
const musV = Object.fromEntries([...src.matchAll(/(\w+): \{ f: '(\w+)', v: ([\d.]+) \}/g)].filter((m) => ['dag', 'meny'].includes(m[1])).map((m) => [m[2], Number(m[3])]));
const sfxV = Object.fromEntries([...src.matchAll(/\{ f: '([\w/]+)', v: ([\d.]+), j:/g)].map((m) => [m[1], Number(m[2])]));
const effekter = [];
for (const [f, v] of Object.entries(sfxV)) {
  const fil = path.join(ROOT, 'audio', f.includes('/') ? `${f}.m4a` : `sfx/${f}.m4a`);
  if (!fs.existsSync(fil)) continue;
  effekter.push(matt(fil).Mmax + db(v * BUS * MASTER));
}
effekter.sort((a, b) => a - b);
const sfxMedian = effekter[Math.floor(effekter.length / 2)];
console.log(`effekter i högtalaren: median av högsta M ${sfxMedian.toFixed(1)} LUFS (${effekter.length} filer)`);
for (const [f, v] of Object.entries(musV)) {
  const fil = path.join(ROOT, 'audio/music', `${f}.m4a`);
  if (!fs.existsSync(fil)) { console.log(`  music/${f}.m4a finns inte (än)`); continue; }
  const m = matt(fil);
  const hog = m.I + db(v * MASTER);
  console.log(`  music/${f}: fil ${m.I.toFixed(1)} LUFS, i högtalaren ${hog.toFixed(1)} LUFS`);
  ok(sfxMedian - hog >= 6, `music/${f} ligger ${(sfxMedian - hog).toFixed(1)} LU under effekterna (minst 6)`);
}

// ---- spelet ----
const PORT = 9100 + Math.floor(Math.random() * 700);
const srv = await startServer(PORT);
const br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
async function prova(kvall) {
  const pg = await br.newPage({ viewport: { width: 844, height: 390 } });
  const jsfel = [];
  pg.on('pageerror', (e) => jsfel.push(String(e)));
  await pg.goto(`http://127.0.0.1:${PORT}/index.html?test=1&miljo=ingen&kvall=${kvall ? 1 : 0}`);   // dag-låten är reserv när miljöljudet saknas (parken spelar annars zoo-slingorna, se miljo-prov.mjs)
  await pg.waitForTimeout(1200);
  await pg.mouse.click(422, 195);
  const vanta = async (fn) => { for (let i = 0; i < 30; i++) { await pg.waitForTimeout(300); const st = await pg.evaluate(() => window.__ctSound.status()); if (fn(st)) return st; } return pg.evaluate(() => window.__ctSound.status()); };
  await pg.evaluate(() => window.__dz.G.goto('start'));
  let st = await vanta((s) => s.spelar === 'meny' && s.musikV > 0.03);
  ok(st.spelar === 'meny', `menyn spelar menylåten (${st.spelar})`);
  await pg.evaluate(() => window.__dz.G.goto('game'));
  const finnsKvall = fs.existsSync(path.join(ROOT, 'audio/music/kvall.m4a'));
  const vantad = kvall && finnsKvall ? 'kvall' : 'dag';
  st = await vanta((s) => s.spelar === vantad && s.musikV > 0.03);
  ok(st.spelar === vantad, `parken ${kvall ? 'på kvällen' : 'på dagen'} spelar ${vantad} (${st.spelar}), volym ${st.musikV.toFixed(2)}`);
  await pg.evaluate(async () => (await import('./js/sound.js')).setMusicOff(true));
  await pg.waitForTimeout(500);
  st = await pg.evaluate(() => window.__ctSound.status());
  ok(st.musicOff && st.musikBus < 0.01, `musiken av i inställningarna: musikbussen ${st.musikBus.toFixed(3)}`);
  await pg.evaluate(async () => (await import('./js/sound.js')).setMusicOff(false));
  ok(!jsfel.length, `inga JS-fel${jsfel.length ? ': ' + jsfel.join(' | ') : ''}`);
  await pg.close();
}
await prova(false);
await prova(true);
await br.close(); srv.close();
console.log(fel.length ? `✗ ${fel.length} fel` : '✓ musikprovet godkänt');
process.exit(fel.length ? 1 : 0);
