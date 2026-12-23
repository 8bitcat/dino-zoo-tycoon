// Skärmbilder till App Store ur riktigt spel (aldrig startskärmen, APPLE-FEL B 2.3.3), liggande, utan rubriker:
// exakt så som spelet ser ut på enheten. Visningsparken (tools/visningspark.mjs) byggs med spelets egna funktioner
// och spolas fram så att gästerna går runt.
//   node tools/storebilder.mjs [en|sv] [iphone69|iphone65|ipad]
//   → app/store/skarmbilder/<en|sv>/iphone69-N.png (2868×1320), iphone65-N.png (2688×1242), ipad-N.png (2752×2064)
// Laddas upp med: node app/tools/asc-app.mjs bilder [--om]
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
import { bygg } from './visningspark.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = +(process.env.PP_PORT || 8984);
const SPRAK = process.argv[2] ? [process.argv[2]] : ['en', 'sv'];
const ENHET = {
  iphone69: { vp: [956, 440], dpr: 3 },    // 2868×1320 – iPhone 6,9"
  iphone65: { vp: [896, 414], dpr: 3 },    // 2688×1242 – iPhone 6,5"
  ipad: { vp: [1376, 1032], dpr: 2 },      // 2752×2064 – iPad 13"
};
const ENHETER = process.argv[3] ? [process.argv[3]] : Object.keys(ENHET);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const srv = await startServer(PORT);
const br = await chromium.launch();
try {
  for (const lang of SPRAK) {
    for (const enhet of ENHETER) {
      const e = ENHET[enhet];
      const ut = path.join(ROOT, 'app', 'store', 'skarmbilder', lang);
      fs.mkdirSync(ut, { recursive: true });
      const page = await br.newPage({ viewport: { width: e.vp[0], height: e.vp[1] }, deviceScaleFactor: e.dpr, isMobile: true, hasTouch: true, locale: lang === 'en' ? 'en-US' : 'sv-SE' });
      const errs = [];
      page.on('pageerror', (x) => errs.push(x.message));
      await page.addInitScript((l) => { try { if (!sessionStorage.getItem('x')) { localStorage.clear(); sessionStorage.setItem('x', '1'); } localStorage.setItem('dinozoo.sprak', l); localStorage.setItem('dinozoo.guide', '{"done":true}'); } catch { /* */ } }, lang);
      await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
      await page.route('https://dinotycoon.8bitcat.io/**', (r) => r.fulfill({ status: 503, body: '' }));
      await page.goto(`http://127.0.0.1:${PORT}/index.html?vinter=0&kvall=0&eld=0`);   // alltid sommar och dag, vilken dag bilderna än tas
      await page.waitForFunction(() => window.__dz?.scene === 'start', null, { timeout: 20000 });
      console.log(lang, enhet, (await page.evaluate(bygg)).join(' · '));
      let n = 0;
      const shot = async (namn, ms = 700) => { n++; await wait(ms); await page.screenshot({ path: path.join(ut, `${enhet}-${n}.png`) }); console.log('  ✓', `${enhet}-${n}`, namn); };
      const ev = (f, a) => page.evaluate(f, a);
      const center = (tx, ty) => ev(([x, y]) => { const g = window.__dz.G.game; g.center(x * 16, y * 16); }, [tx, ty]);
      // 1. parken i full gång
      await center(24, 16.5);
      await shot('parken', 9000);
      // 2. kläckningen: en guldmutant av Tyrannosaurus
      await ev(() => {
        const G = window.__dz.G, s = G.s;
        const d = { id: 5000, sp: 'rex', sex: 'f', mut: 'gold', grow: 0, enc: 0, x: 0, y: 0, dir: 1, hunger: 0.3, happy: 0.6, name: 'rex' };
        s.dinos.push(d);
        G.menus.show('hatch', { res: { ok: true, sp: 'rex', mut: 'gold', dino: d, first: false, newMut: true, eggKind: 'mutant' }, t: 0, taps: 3, ot: 0.6, egg: { kind: 'mutant' } });
      });
      await shot('kläckningen', 1600);
      // 3. dinoboken
      await ev(() => { const G = window.__dz.G; G.menus.closeAll(); G.menus.show('book', 'rex'); });
      await shot('dinoboken');
      // 4. en dinosaurie: behov, mat och fakta
      await ev(() => { const G = window.__dz.G; G.menus.closeAll(); const d = G.s.dinos.find((q) => q.sp === 'trike' && q.grow >= 1); G.game.center(d.x, d.y); G.menus.show('dino', d.id); });
      await shot('dinosaurien');
      // 5. bygga: inhägnad med staket och terräng
      await ev(() => { const G = window.__dz.G; G.menus.closeAll(); G.game.center(30 * 16, 11 * 16); G.game.setMode('build'); G.game.setTab('enc'); });
      await shot('bygga');
      // 6. spela ihop: besök hos en vän
      await ev(() => { const G = window.__dz.G; G.game.setMode('play'); G.visitPark({ kod: 'DNZDEMAX', namn: 'Noa Raptor 27' }); });
      await ev(() => { const v = window.__dz.G.game.visit; for (let i = 0; i < 600; i++) v.sim.update(0.1); const g0 = v.s.objs.find((o) => o.k === 'gate'); window.__dz.G.game.center((g0.x + 1) * 16, (g0.y - 5) * 16); v.me.x = (g0.x + 1.5) * 16; v.me.y = (g0.y - 3) * 16; });
      await shot('spela ihop', 1500);
      if (errs.length) console.log('  FEL:', [...new Set(errs)].join(' | '));
      await page.close();
    }
  }
} finally { await br.close(); srv.close?.(); }
