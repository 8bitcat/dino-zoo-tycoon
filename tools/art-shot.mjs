// Skärmbild av en provsida: node tools/art-shot.mjs tools/prov/dinos.html shots/prov-dinos.png [bredd] [höjd]
// Startar den statiska servern på en slumpad port, öppnar sidan i Chromium och tar en bild av hela sidan.
// Konsolfel skrivs ut, så att ett ritfel syns direkt.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { startServer } from './serve.mjs';

const [page = 'tools/prov/dinos.html', out = 'shots/prov.png', w = '1400', h = '900'] = process.argv.slice(2);
const PORT = 9100 + Math.floor(Math.random() * 700);
const srv = await startServer(PORT);
const br = await chromium.launch();
const pg = await br.newPage({ viewport: { width: +w, height: +h } });
const fel = [];
pg.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') fel.push(m.text()); });
pg.on('pageerror', (e) => fel.push(String(e)));
await pg.goto(`http://127.0.0.1:${PORT}/${page.replace(/\\/g, '/')}`);
await pg.waitForTimeout(800);
fs.mkdirSync(path.dirname(out), { recursive: true });
await pg.screenshot({ path: out, fullPage: true });
console.log(fel.length ? 'KONSOLFEL:\n' + fel.join('\n') : 'inga konsolfel');
console.log('bild:', out);
await br.close(); srv.close();
