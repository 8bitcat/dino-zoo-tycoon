// Sparar appikonen: node tools/ikon.mjs [ut.png]  → assets/appicon.png, 1024×1024 RGB utan alfakanal.
// Öppnar provsidan i Chromium, ritar appIcon() ur js/art/ui.js och skriver en PNG med färgtyp 2 (RGB).
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(ROOT, process.argv[2] || 'assets/appicon.png');
const PORT = 9100 + Math.floor(Math.random() * 700);
const srv = await startServer(PORT);
const br = await chromium.launch();
let res;
try {
  const pg = await br.newPage();
  const fel = [];
  pg.on('pageerror', (e) => fel.push(String(e)));
  await pg.goto(`http://127.0.0.1:${PORT}/tools/prov/ui.html`);
  res = await pg.evaluate(async () => {
    const m = await import('/js/art/ui.js');
    const c = m.appIcon(), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let genomskinliga = 0, s = '';
    const rgb = new Uint8Array(c.width * c.height * 3);
    for (let i = 0, j = 0; i < d.length; i += 4) { if (d[i + 3] !== 255) genomskinliga++; rgb[j++] = d[i]; rgb[j++] = d[i + 1]; rgb[j++] = d[i + 2]; }
    for (let i = 0; i < rgb.length; i += 0x8000) s += String.fromCharCode.apply(null, rgb.subarray(i, i + 0x8000));
    return { w: c.width, h: c.height, genomskinliga, b64: btoa(s) };
  });
  if (fel.length) throw new Error('Sidfel: ' + fel.join('\n'));
} finally { await br.close(); srv.close(); }

if (res.w !== 1024 || res.h !== 1024) throw new Error(`Fel storlek: ${res.w}×${res.h}`);
if (res.genomskinliga) throw new Error(`${res.genomskinliga} pixlar är inte helt täckande (alfa < 255)`);

// PNG, färgtyp 2 (RGB, 8 bitar), ingen alfakanal
const rgb = Buffer.from(res.b64, 'base64'), W = res.w, H = res.h;
const raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y++) { raw[y * (W * 3 + 1)] = 0; rgb.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3); }
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const v of b) c = CRC[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (typ, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(typ, 'ascii'), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, png);
console.log(`appikon: ${out}  ${W}×${H}  RGB utan alfa (färgtyp ${png[25]})  ${png.length} byte`);
