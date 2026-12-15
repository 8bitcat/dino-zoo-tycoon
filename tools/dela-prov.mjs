// Prov av delningen och «Fler spel» (Kontrolltornet 15 dec «Dela + Fler spel»):
//   node tools/dela-prov.mjs  →  shots/dela/*.png, avslutar med «✓ dela-prov klart» eller exit 1
// 1. Dela-knappen i Inställningar och Paus delar https://apps.apple.com/app/id6846571814 (navigator.share fångas),
//    och utan navigator.share kopieras texten + länken.
// 2. Fler spel läser listan från appar.8bitcat.io/flerspel (riktigt nät), utan Dino Zoo Tycoon själv.
// 3. Utan nät (appar.8bitcat.io och mzstatic blockerade, tom sparning) visas den inbyggda reservlistan.
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
import fs from 'node:fs';
const DIR = 'shots/dela';
fs.rmSync(DIR, { recursive: true, force: true }); fs.mkdirSync(DIR, { recursive: true });
const PORT = 8000 + Math.floor(Math.random() * 900) + 100;
const srv = await startServer(PORT);
const br = await chromium.launch();
const fel = [];
const ok = (villkor, rad) => { console.log((villkor ? '✓ ' : '✗ ') + rad); if (!villkor) fel.push(rad); };
const RATT = 'https://apps.apple.com/app/id6846571814';

async function sida({ lang = 'sv', natt = true, share = true }) {
  const ctx = await br.newContext({ viewport: { width: 956, height: 440 }, locale: lang === 'en' ? 'en-US' : 'sv-SE' });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `http://127.0.0.1:${PORT}` });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.addInitScript(([L, SH]) => {
    localStorage.clear(); localStorage.setItem('dinozoo.sprak', L);
    window.__delat = [];
    if (SH) navigator.share = async (d) => { window.__delat.push(d); };
    else { try { delete Navigator.prototype.share; } catch { /* ok */ } navigator.share = undefined; }
  }, [lang, share]);
  await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  if (!natt) { await page.route('https://appar.8bitcat.io/**', (r) => r.abort()); await page.route('https://*.mzstatic.com/**', (r) => r.abort()); }
  await page.goto(`http://127.0.0.1:${PORT}/index.html`);
  await page.waitForFunction(() => window.__st?.scene === 'start');
  return { page, ctx, errs };
}
// tryck på en knapp med en viss text i den öppna rutan (ritad på canvas: hitta ui-träffytan via texten är inte möjligt,
// så vi anropar samma funktion som knappen: menus.js exporterar delaSpelet)
const dela = (page) => page.evaluate(async () => { const m = await import('/js/menus.js'); await m.delaSpelet(window.__st.G); });

// --- 1. delningen
{
  const { page, ctx, errs } = await sida({});
  await page.evaluate(() => window.__st.G.menus.show('settings')); await page.waitForTimeout(250);
  await page.screenshot({ path: `${DIR}/1-installningar-sv.png` });
  await dela(page);
  const d = await page.evaluate(() => window.__delat);
  ok(d.length === 1 && d[0].url === RATT, `delningsrutan får ${d[0]?.url}`);
  ok(!/8bitcat\.(io|github)/.test(JSON.stringify(d)), 'ingen 8bitcat-webbsida i det som delas');
  ok(/Dino Zoo Tycoon/.test(d[0]?.text || ''), `texten: «${d[0]?.text}»`);
  await page.evaluate(() => window.__st.G.menus.show('pause')); await page.waitForTimeout(250);
  await page.screenshot({ path: `${DIR}/2-paus-sv.png` });
  ok(errs.length === 0, 'inga fel i sidan ' + errs.join(' | '));
  await ctx.close();
}
{
  const { page, ctx, errs } = await sida({ lang: 'en', share: false });
  await page.evaluate(() => window.__st.G.menus.show('settings')); await page.waitForTimeout(250);
  await page.screenshot({ path: `${DIR}/3-installningar-en.png` });
  await dela(page);
  const klipp = await page.evaluate(() => navigator.clipboard.readText());
  ok(klipp.endsWith(RATT) && /^Play Dino Zoo Tycoon/.test(klipp), `utan delningsruta kopieras: «${klipp}»`);
  await page.waitForTimeout(150); await page.screenshot({ path: `${DIR}/4-kopierad-en.png` });
  await page.evaluate(() => window.__st.G.menus.show('pause')); await page.waitForTimeout(250);
  await page.screenshot({ path: `${DIR}/5-paus-en.png` });
  ok(errs.length === 0, 'inga fel i sidan (en) ' + errs.join(' | '));
  await ctx.close();
}
// --- 2. Fler spel med nät
{
  const { page, ctx, errs } = await sida({});
  const svar = page.waitForResponse((r) => r.url().startsWith('https://appar.8bitcat.io/flerspel'), { timeout: 15000 }).catch(() => null);
  await page.evaluate(() => window.__st.G.menus.show('more'));
  const r = await svar;
  ok(!!r && r.ok(), `appar.8bitcat.io/flerspel svarar ${r?.status()} (${r?.url()})`);
  const j = r ? await r.json() : { appar: [] };
  ok(j.appar.length > 0 && !j.appar.some((a) => a.bundle === 'io.eightbitcat.dinotycoon'), `${j.appar.length} spel, Dino Zoo Tycoon inte med`);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${DIR}/6-flerspel-natet.png` });
  const forsta = await page.evaluate(() => JSON.parse(Object.entries(localStorage).find(([k]) => k.startsWith('flerspel8:'))?.[1] || 'null')?.appar?.[0]?.namn);
  ok(forsta === j.appar[0]?.namn, `listan sparad, först: ${forsta}`);
  ok(errs.length === 0, 'inga fel i sidan ' + errs.join(' | '));
  await ctx.close();
}
// --- 3. utan nät: reservlistan
{
  const { page, ctx, errs } = await sida({ natt: false });
  await page.evaluate(() => window.__st.G.menus.show('more')); await page.waitForTimeout(6500);
  await page.screenshot({ path: `${DIR}/7-flerspel-utan-nat.png` });
  const n = await page.evaluate(async () => (await import('/js/menus.js')).MORE.length);
  ok(n > 5, `reservlistan har ${n} spel`);
  ok(errs.length === 0, 'inga fel i sidan ' + errs.join(' | '));
  await ctx.close();
}
await br.close(); srv.close();
if (fel.length) { console.log(`✗ ${fel.length} fel`); process.exit(1); }
console.log('✓ dela-prov klart');
