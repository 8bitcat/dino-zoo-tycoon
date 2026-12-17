import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(process.cwd() + '/node_modules/');
const { chromium } = require('playwright');
const { startServer } = await import('file:///' + process.cwd().replace(/\\/g, '/') + '/tools/serve.mjs');
const keys = ['hud|Build', 'hud|Hatch', 'hud|Lab', 'hud|Book', 'hud|Shop', 'hud|Menu', 'hud|Gift', 'hud|Friends', 'hud|Speed'];
const srv = await startServer(9598); const b = await chromium.launch(); const p = await b.newPage();
await p.goto('http://127.0.0.1:9598/index.html'); await p.waitForFunction(() => window.__dz?.scene === 'start');
const out = await p.evaluate(async (keys) => {
  const m = await import('/js/art/ui.js'); const res = [];
  for (const l of ['de', 'fr', 'es', 'it', 'pt', 'nl', 'nb', 'da', 'fi', 'pl', 'tr', 'id', 'cs']) {
    const t = (await import(`/js/i18n/${l}.js`)).default;
    for (const k of keys) { const s = t[k] ?? '(saknas:' + k + ')'; const w = m.textW(s, false); if (w > 30 || s.startsWith('(')) res.push(`${l} ${k} → ${s} = ${w}`); }
  }
  res.push('sv: ' + ['Bygg', 'Kläck', 'Labb', 'Bok', 'Butik', 'Meny', 'Gåva', 'Vänner', 'Fart'].map((s) => s + '=' + m.textW(s, false)).join(' '));
  return res;
}, keys);
console.log(out.join('\n')); await b.close(); srv.close?.(); process.exit(0);
