// Ljudprov för iPhone-felet (16 dec): Capacitors filserver svarar ljudfiler med status 0 (ok = false) fast filen
// kom. Provet gör om fetch() så att varje ljudfil svarar så, och kollar att alla ljudfiler som finns i audio/ ändå
// laddas. Med den gamla raden `if (!r.ok) throw` blir inget laddat och provet fallerar.
// node tools/ljud-status0-prov.mjs
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const finns = new Set([
  ...fs.readdirSync(path.join(ROOT, 'audio/sfx')).filter((f) => f.endsWith('.m4a')).map((f) => 's_' + f.slice(0, -4)),
  // klack är kläckjingeln: den laddas som effekt (s_music/klack), inte som låt
  ...fs.readdirSync(path.join(ROOT, 'audio/music')).filter((f) => f.endsWith('.m4a') && f !== 'klack.m4a').map((f) => 'm_' + f.slice(0, -4)),
]);
if (fs.existsSync(path.join(ROOT, 'audio/music/klack.m4a'))) finns.add('s_music/klack');

const PORT = 9100 + Math.floor(Math.random() * 700);
const srv = await startServer(PORT);
const br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const pg = await br.newPage({ viewport: { width: 844, height: 390 } });
await pg.addInitScript(() => {
  const orig = window.fetch.bind(window);
  window.__status0 = 0;
  window.fetch = async (u, o) => {
    const r = await orig(u, o);
    if (!/\.(m4a|mp3|wav|ogg)(\?|$)/.test(String(u))) return r;
    window.__status0++;
    // så som WebViewAssetHandler svarar: ingen HTTP-status, men kroppen finns
    return { ok: false, status: 0, statusText: '', headers: r.headers, url: r.url, arrayBuffer: () => r.arrayBuffer(), blob: () => r.blob() };
  };
});
await pg.goto(`http://127.0.0.1:${PORT}/index.html?test=1`);
await pg.waitForTimeout(1200);
await pg.mouse.click(422, 195);            // första trycket låser upp ljudet och startar laddningen
let st = null;
for (let i = 0; i < 40; i++) {
  await pg.waitForTimeout(500);
  st = await pg.evaluate(() => window.__ctSound?.status());
  if (st && [...finns].every((k) => st.loaded.includes(k) || st.failed.includes(k))) break;
}
const antal = await pg.evaluate(() => window.__status0);
await br.close(); srv.close();

const saknas = [...finns].filter((k) => !st.loaded.includes(k));
console.log(`ljudhämtningar med status 0: ${antal}`);
console.log(`laddade: ${st.loaded.length} av ${finns.size} filer som finns (${st.failed.length} saknade filer spelas som syntljud)`);
if (!antal || saknas.length) {
  console.log('✗ laddades inte trots att filen finns:', saknas.join(', ') || '(ingen ljudhämtning gjordes)');
  process.exit(1);
}
console.log('✓ alla ljudfiler laddas när filservern svarar status 0');
