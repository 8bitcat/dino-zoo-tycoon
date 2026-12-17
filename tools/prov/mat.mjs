import { createRequire } from 'node:module';
const require = createRequire(process.cwd() + '/node_modules/');
const { chromium } = require('playwright');
const { startServer } = await import('file:///' + process.cwd().replace(/\\/g, '/') + '/tools/serve.mjs');
const srv = await startServer(9599); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3 });
await p.goto('http://127.0.0.1:9599/index.html?lang=sv'); await p.waitForFunction(() => window.__dz?.scene === 'start');
console.log((await p.evaluate(async (ss) => { const m = await import('/js/art/ui.js'); return ss.map((s) => s + ' = ' + m.textW(s, false)); }, JSON.parse(process.argv[2]))).join('\n'));
await b.close(); srv.close?.(); process.exit(0);
