try { await import('file:///C:/GamesProjects/_lock/asc-vakt.mjs'); } catch { /* gemensam spärr för Apples timkvot, se APPSTORE-AUTOMATION.md */ }
// Dino Zoo Tycoons köp i App Store Connect via App Store Connect API (nyckeln "Codemagic", App Manager) – kopierad från
// santa-surfer/app/tools/asc-iap.mjs. Priser i USD med USA som basland (Apple räknar om övriga länder), närmaste nivå
// till kronpriserna i docs/SPELIDE.md §6. Alla länder utom Kina. Spelets sida: js/kop.js (PRODUCTS) + js/shop.js.
// Nyckelfilen läses bara här för att signera anropen – den skrivs aldrig ut. Verktyget skickar bara in med
// «skicka <nyckel>» (ett nytt köp för sig, när de första redan är godkända).
//   node app/tools/asc-iap.mjs lista            vad som finns: produkter, språk, pris, länder, bild
//   node app/tools/asc-iap.mjs allt             skapa det som saknas: produkter, språk, pris, länder, bild, Review Notes
//   node app/tools/asc-iap.mjs bild <fil> [del av produkt-id]   byt/lägg granskningsbild (JPEG 2208×1242)
//   node app/tools/asc-iap.mjs not "<text>"     Review Notes på alla köp (ersätter)
//   node app/tools/asc-iap.mjs versioner        köpens versioner och läge
//   node app/tools/asc-iap.mjs skicka <nyckel>  skicka in ett köp som är READY_TO_SUBMIT (t.ex. dubbel)
import fs from 'fs';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';

const HAR = path.dirname(fileURLToPath(import.meta.url)), STORE = path.join(HAR, '..', 'store');
const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6846571814';   // Dino Zoo Tycoon
const KEYFILE = 'C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8';
const BILD = path.join(STORE, 'iap', 'granskning.jpg');   // butiken i spelet, iPhone 2208×1242 (tools/iap-bild.mjs)
const REVIEW = 'Open the shop with the cart button at the top right in the park (or on the start screen). Everything: +1 incubator, eggs hatch twice as fast and 300 amber. Double Income: kiosks (food, drinks, gifts, safari) and the park entrance earn twice as much, forever – guests pay the same. Starter Pack: 20,000 coins, a Triceratops egg and 50 amber (also offered after the first nest egg). Extra Incubator: hatch one more egg at the same time (also offered in the hatchery when all incubators are busy). Amber packs add amber (the premium currency, also earned by playing) to the park. Non-consumables can be restored with Restore purchases in the shop and in Settings. Everything in the game can be reached without buying. No account needed.';
const key = fs.readFileSync(KEYFILE, 'utf8');
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
function jwt() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: now - 60, exp: now + 1140, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
// 429 (för många anrop): vänta och försök igen
async function call(method, p, body) {
  for (let n = 0; ; n++) {
    const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const txt = await r.text();
    if (r.status === 429 && n < 8) { const w = 60 + 30 * n; console.log(`(429, väntar ${w} s)`); await new Promise((res) => setTimeout(res, w * 1000)); continue; }
    let j = null; try { j = JSON.parse(txt); } catch { /* tomt svar */ }
    if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 700)}`); e.status = r.status; throw e; }
    return j;
  }
}
async function alla(p) { const out = []; let next = p; while (next) { const j = await call('GET', next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const tyst404 = (pr) => pr.catch((e) => { if (e.status === 404) return null; throw e; });

// ---------- köpen (1.0, val B 2026-12-13; innehållet som i js/kop.js PRODUCTS). Namn ≤ 30, beskrivning ≤ 45 tecken. ----------
const PFX = 'io.eightbitcat.dinotycoon.';
const PRODUKTER = [
  { sku: PFX + 'allt', typ: 'NON_CONSUMABLE', usd: 4.99, loc: {"en-US": ["Everything", "+1 incubator, 2x faster hatching, 300 amber"], "sv": ["Allt", "+1 kläckare, dubbelt så snabb kläckning, 300 "], "de-DE": ["Alles", "+1 Brutkasten, 2x schneller, 300 Bernstein"], "fr-FR": ["Tout", "+1 couveuse, éclosion 2x, 300 ambre"], "es-ES": ["Todo", "+1 incubadora, eclosión 2x, 300 ámbar"], "it": ["Tutto", "+1 incubatrice, schiusa 2x, 300 ambra"], "pt-BR": ["Tudo", "+1 incubadora, choca 2x, 300 âmbar"], "nl-NL": ["Alles", "+1 broedmachine, 2x sneller, 300 barnsteen"], "no": ["Alt", "+1 rugemaskin, 2x raskere, 300 rav"], "da": ["Alt", "+1 rugemaskine, 2x hurtigere, 300 rav"], "fi": ["Kaikki", "+1 hautomo, 2x nopeampi, 300 meripihkaa"], "pl": ["Wszystko", "+1 inkubator, 2x szybciej, 300 bursztynu"], "tr": ["Her Şey", "+1 kuluçka, 2x hızlı, 300 kehribar"], "id": ["Semua", "+1 inkubator, menetas 2x, 300 amber"], "cs": ["Vše", "+1 líheň, 2x rychleji, 300 jantaru"]} },
  { sku: PFX + 'starter', typ: 'NON_CONSUMABLE', usd: 1.99, loc: {"en-US": ["Starter Pack", "20,000 coins, Triceratops egg, 50 amber"], "sv": ["Startpaketet", "20 000 mynt, Triceratopsägg, 50 bärnsten"], "de-DE": ["Starterpaket", "20.000 Münzen, Triceratops-Ei, 50 Bernstein"], "fr-FR": ["Pack de départ", "20 000 pièces, œuf de tricératops, 50 ambre"], "es-ES": ["Pack de inicio", "20.000 monedas, huevo de tricera, 50 ámbar"], "it": ["Pacchetto iniziale", "20.000 monete, uovo di triceratopo, 50 ambra"], "pt-BR": ["Pacote inicial", "20.000 moedas, ovo de tricerátopo, 50 âmbar"], "nl-NL": ["Startpakket", "20.000 munten, triceratops-ei, 50 barnsteen"], "no": ["Startpakke", "20 000 mynter, triceratopsegg, 50 rav"], "da": ["Startpakke", "20.000 mønter, triceratopsæg, 50 rav"], "fi": ["Aloituspaketti", "20 000 kolikkoa, triceratopsmuna, 50 pihkaa"], "pl": ["Pakiet startowy", "20 000 monet, jajo triceratopsa, 50 bursz."], "tr": ["Başlangıç Paketi", "20.000 altın, Triceratops yumurtası, 50 kehr."], "id": ["Paket Pemula", "20.000 koin, telur Triceratops, 50 amber"], "cs": ["Startovní balíček", "20 000 mincí, vejce triceratopse, 50 jantaru"]} },
  { sku: PFX + 'dubbel', typ: 'NON_CONSUMABLE', usd: 2.99, loc: {"en-US": ["Double Income", "Kiosks and entrance earn 2x forever"], "sv": ["Dubbel intäkt", "Kiosker och entré tjänar dubbelt"], "de-DE": ["Doppeltes Einkommen", "Kioske und Eingang verdienen 2x"], "fr-FR": ["Revenus doublés", "Kiosques et entrée rapportent 2x"], "es-ES": ["Ingresos dobles", "Quioscos y entrada ganan el doble"], "it": ["Entrate doppie", "Chioschi e ingresso rendono 2x"], "pt-BR": ["Renda dupla", "Quiosques e entrada rendem 2x"], "nl-NL": ["Dubbel inkomen", "Kiosken en ingang verdienen 2x"], "no": ["Dobbel inntekt", "Kiosker og inngang tjener dobbelt"], "da": ["Dobbelt indtjening", "Kiosker og indgang tjener dobbelt"], "fi": ["Tuplatulot", "Kioskit ja sisäänkäynti tuottavat 2x"], "pl": ["Podwójny dochód", "Kioski i wejście zarabiają 2x"], "tr": ["Çift Gelir", "Büfeler ve giriş 2 kat kazanır"], "id": ["Pendapatan Ganda", "Kios dan pintu masuk dapat 2x"], "cs": ["Dvojitý příjem", "Stánky a vstup vydělávají 2x"]} },
  { sku: PFX + 'klackare', typ: 'NON_CONSUMABLE', usd: 1.99, loc: {"en-US": ["Extra Incubator", "Hatch one more egg at the same time"], "sv": ["Extra kläckare", "Kläck ett ägg till samtidigt"], "de-DE": ["Extra-Brutkasten", "Brüte ein Ei mehr gleichzeitig aus"], "fr-FR": ["Couveuse en plus", "Fais éclore un œuf de plus à la fois"], "es-ES": ["Incubadora extra", "Incuba un huevo más a la vez"], "it": ["Incubatrice extra", "Fai schiudere un uovo in più insieme"], "pt-BR": ["Incubadora extra", "Choque mais um ovo ao mesmo tempo"], "nl-NL": ["Extra broedmachine", "Broed één ei meer tegelijk uit"], "no": ["Ekstra rugemaskin", "Klekk ett egg til samtidig"], "da": ["Ekstra rugemaskine", "Klæk et æg mere på samme tid"], "fi": ["Lisähautomo", "Hauduta yksi muna lisää samaan aikaan"], "pl": ["Dodatkowy inkubator", "Wykluwaj jedno jajo więcej naraz"], "tr": ["Ekstra Kuluçka", "Aynı anda bir yumurta daha çatlat"], "id": ["Inkubator Ekstra", "Tetaskan satu telur lagi sekaligus"], "cs": ["Líheň navíc", "Vylíhni o jedno vejce víc najednou"]} },
  { sku: PFX + 'amber1', typ: 'CONSUMABLE', usd: 0.99, loc: {"en-US": ["Handful of Amber", "40 amber"], "sv": ["En näve bärnsten", "40 bärnsten"], "de-DE": ["Handvoll Bernstein", "40 Bernstein"], "fr-FR": ["Poignée d'ambre", "40 ambre"], "es-ES": ["Puñado de ámbar", "40 ámbar"], "it": ["Manciata d'ambra", "40 ambra"], "pt-BR": ["Punhado de âmbar", "40 âmbar"], "nl-NL": ["Handvol barnsteen", "40 barnsteen"], "no": ["En neve rav", "40 rav"], "da": ["En håndfuld rav", "40 rav"], "fi": ["Kourallinen pihkaa", "40 meripihkaa"], "pl": ["Garść bursztynu", "40 bursztynu"], "tr": ["Avuç Kehribar", "40 kehribar"], "id": ["Segenggam Amber", "40 amber"], "cs": ["Hrst jantaru", "40 jantaru"]} },
  { sku: PFX + 'amber2', typ: 'CONSUMABLE', usd: 4.99, loc: {"en-US": ["Bag of Amber", "250 amber"], "sv": ["En påse bärnsten", "250 bärnsten"], "de-DE": ["Beutel Bernstein", "250 Bernstein"], "fr-FR": ["Sac d'ambre", "250 ambre"], "es-ES": ["Bolsa de ámbar", "250 ámbar"], "it": ["Sacchetto d'ambra", "250 ambra"], "pt-BR": ["Saco de âmbar", "250 âmbar"], "nl-NL": ["Zak barnsteen", "250 barnsteen"], "no": ["En pose rav", "250 rav"], "da": ["En pose rav", "250 rav"], "fi": ["Pussi pihkaa", "250 meripihkaa"], "pl": ["Worek bursztynu", "250 bursztynu"], "tr": ["Kese Kehribar", "250 kehribar"], "id": ["Kantong Amber", "250 amber"], "cs": ["Pytel jantaru", "250 jantaru"]} },
  { sku: PFX + 'amber3', typ: 'CONSUMABLE', usd: 9.99, loc: {"en-US": ["Chest of Amber", "550 amber"], "sv": ["En kista bärnsten", "550 bärnsten"], "de-DE": ["Truhe Bernstein", "550 Bernstein"], "fr-FR": ["Coffre d'ambre", "550 ambre"], "es-ES": ["Cofre de ámbar", "550 ámbar"], "it": ["Forziere d'ambra", "550 ambra"], "pt-BR": ["Baú de âmbar", "550 âmbar"], "nl-NL": ["Kist barnsteen", "550 barnsteen"], "no": ["En kiste rav", "550 rav"], "da": ["En kiste rav", "550 rav"], "fi": ["Arkku pihkaa", "550 meripihkaa"], "pl": ["Skrzynia bursztynu", "550 bursztynu"], "tr": ["Sandık Kehribar", "550 kehribar"], "id": ["Peti Amber", "550 amber"], "cs": ["Truhla jantaru", "550 jantaru"]} },
  { sku: PFX + 'amber4', typ: 'CONSUMABLE', usd: 19.99, loc: {"en-US": ["Amber Mine", "1,200 amber"], "sv": ["En bärnstensgruva", "1 200 bärnsten"], "de-DE": ["Bernsteinmine", "1.200 Bernstein"], "fr-FR": ["Mine d'ambre", "1 200 ambre"], "es-ES": ["Mina de ámbar", "1.200 ámbar"], "it": ["Miniera d'ambra", "1.200 ambra"], "pt-BR": ["Mina de âmbar", "1.200 âmbar"], "nl-NL": ["Barnsteenmijn", "1.200 barnsteen"], "no": ["En ravgruve", "1 200 rav"], "da": ["En ravmine", "1.200 rav"], "fi": ["Pihkakaivos", "1 200 meripihkaa"], "pl": ["Kopalnia bursztynu", "1 200 bursztynu"], "tr": ["Kehribar Madeni", "1.200 kehribar"], "id": ["Tambang Amber", "1.200 amber"], "cs": ["Jantarový důl", "1 200 jantaru"]} },
];
for (const P of PRODUKTER) {
  P.namn = P.loc['en-US'][0];   // referensnamnet i App Store Connect
  for (const [l, [n, d]] of Object.entries(P.loc)) if (!n || !d || n.length > 30 || d.length > 45) throw new Error(`fel längd (${P.sku} ${l}): "${n}" ${n?.length}/30, "${d}" ${d?.length}/45`);
}

const befintliga = () => alla(`/v1/apps/${APP}/inAppPurchasesV2?limit=200`);
async function status(iap) {
  const id = iap.id;
  const loc = await alla(`/v2/inAppPurchases/${id}/inAppPurchaseLocalizations?limit=50`);
  const sched = await tyst404(call('GET', `/v2/inAppPurchases/${id}/iapPriceSchedule`));
  const avail = await tyst404(call('GET', `/v2/inAppPurchases/${id}/inAppPurchaseAvailability`));
  const bild = await tyst404(call('GET', `/v2/inAppPurchases/${id}/appStoreReviewScreenshot`));
  let pris = '–', lander = '–';
  if (sched?.data) {
    const mp = await call('GET', `/v1/inAppPurchasePriceSchedules/${sched.data.id}/manualPrices?include=inAppPurchasePricePoint,territory&limit=5`);
    const bas = await tyst404(call('GET', `/v1/inAppPurchasePriceSchedules/${sched.data.id}/baseTerritory`));
    const pp = (mp.included || []).find((x) => x.type === 'inAppPurchasePricePoints');
    pris = `${pp?.attributes?.customerPrice ?? 'satt'} (${bas?.data?.id || '?'})`;
  }
  if (avail?.data) {
    const t = await alla(`/v1/inAppPurchaseAvailabilities/${avail.data.id}/availableTerritories?limit=200`);
    lander = t.length + (avail.data.attributes.availableInNewTerritories ? '+nya' : '') + (t.some((x) => x.id === 'CHN') ? ' MED KINA' : ' utan Kina');
  }
  return { sku: iap.attributes.productId, typ: iap.attributes.inAppPurchaseType, state: iap.attributes.state, sprak: loc.map((l) => l.attributes.locale).sort().join(' ') || '–', pris, lander, bild: bild?.data ? (bild.data.attributes.assetDeliveryState?.state || 'finns') : '–', note: iap.attributes.reviewNote ? 'ja' : '–', id };
}

// Laddar upp en granskningsbild (jpg/png) till ett köp och väntar på Apples besked (COMPLETE eller FAILED + fel).
async function laddaUppBild(id, fil) {
  const buf = fs.readFileSync(fil), fileName = path.basename(fil);
  const r = await call('POST', '/v1/inAppPurchaseAppStoreReviewScreenshots', { data: { type: 'inAppPurchaseAppStoreReviewScreenshots', attributes: { fileName, fileSize: buf.length }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id } } } } });
  for (const op of r.data.attributes.uploadOperations) {
    const h = {}; for (const x of op.requestHeaders) h[x.name] = x.value;
    const u = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
    if (!u.ok) throw new Error(`uppladdningen: ${u.status} ${await u.text()}`);
  }
  await call('PATCH', `/v1/inAppPurchaseAppStoreReviewScreenshots/${r.data.id}`, { data: { type: 'inAppPurchaseAppStoreReviewScreenshots', id: r.data.id, attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(buf).digest('hex') } } });
  for (let i = 0; i < 20; i++) {
    await new Promise((res) => setTimeout(res, 3000));
    const st = (await call('GET', `/v1/inAppPurchaseAppStoreReviewScreenshots/${r.data.id}`)).data.attributes.assetDeliveryState;
    if (st?.state === 'COMPLETE') return `COMPLETE (${fileName})`;
    if (st?.state === 'FAILED') return `FAILED ${JSON.stringify(st.errors)} (${fileName})`;
  }
  return 'väntar fortfarande';
}

const cmd = process.argv[2] || 'lista';
if (cmd === 'lista') {
  const list = await befintliga();
  for (const iap of list) console.log(await status(iap));
  if (!list.length) console.log('(inga köp än)');
}
if (cmd === 'versioner') {
  for (const iap of await befintliga()) {
    const v = await alla(`/v2/inAppPurchases/${iap.id}/versions?limit=20`).catch((e) => [{ attributes: { state: 'FEL ' + e.status } }]);
    console.log(iap.attributes.productId, iap.attributes.state, v.map((x) => x.attributes.state).join(' | '));
  }
}
if (cmd === 'bild') {
  const fil = process.argv[3], filt = process.argv[4] || '';
  if (!fil || !fs.existsSync(fil)) throw new Error('ange bilden: node app/tools/asc-iap.mjs bild <fil.jpg> [del av produkt-id]');
  for (const iap of (await befintliga()).filter((x) => x.attributes.productId.includes(filt))) {
    const bild = await tyst404(call('GET', `/v2/inAppPurchases/${iap.id}/appStoreReviewScreenshot`));
    if (bild?.data) { await call('DELETE', `/v1/inAppPurchaseAppStoreReviewScreenshots/${bild.data.id}`); console.log(`- gammal bild borttagen (${bild.data.attributes.assetDeliveryState?.state})`); }
    console.log(iap.attributes.productId, await laddaUppBild(iap.id, fil));
  }
}
// ett nytt engångsköp när de första redan är godkända kan skickas in för sig (rapportens del 39: Dubbel intäkt)
if (cmd === 'skicka') {
  const nyckel = process.argv[3];
  if (!nyckel) throw new Error('ange köpets nyckel: node app/tools/asc-iap.mjs skicka <nyckel>  (t.ex. dubbel)');
  const iap = (await befintliga()).find((x) => x.attributes.productId === PFX + nyckel);
  if (!iap) throw new Error('finns inte: ' + PFX + nyckel);
  if (iap.attributes.state !== 'READY_TO_SUBMIT') { console.log(iap.attributes.productId, 'är', iap.attributes.state, '– skickas inte'); }
  else {
    const r = await call('POST', '/v1/inAppPurchaseSubmissions', { data: { type: 'inAppPurchaseSubmissions', relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id: iap.id } } } } });
    console.log(iap.attributes.productId, 'inskickat', r?.data?.id || '');
  }
}
if (cmd === 'not') {
  const text = process.argv[3];
  if (!text) throw new Error('ange texten: node app/tools/asc-iap.mjs not "…"');
  for (const iap of await befintliga()) {
    await call('PATCH', `/v2/inAppPurchases/${iap.id}`, { data: { type: 'inAppPurchases', id: iap.id, attributes: { reviewNote: text } } });
    console.log(`✓ Review Notes: ${iap.attributes.productId}`);
  }
}
if (cmd === 'allt') {
  const list = await befintliga();
  const terr = (await alla('/v1/territories?limit=200')).filter((t) => t.id !== 'CHN');   // utom Kina (se APPSTORE-AUTOMATION.md)
  for (const P of PRODUKTER) {
    let iap = list.find((x) => x.attributes.productId === P.sku);
    if (!iap) {
      const attributes = { name: P.namn, productId: P.sku, inAppPurchaseType: P.typ, ...(REVIEW ? { reviewNote: REVIEW } : {}) };
      iap = (await call('POST', '/v2/inAppPurchases', { data: { type: 'inAppPurchases', attributes, relationships: { app: { data: { type: 'apps', id: APP } } } } })).data;
      console.log(`+ skapad: ${P.sku} (${iap.id}, ${P.typ})`);
    } else console.log(`✓ finns: ${P.sku} (${iap.id})`);
    const id = iap.id;
    // språken
    const har = await alla(`/v2/inAppPurchases/${id}/inAppPurchaseLocalizations?limit=50`);
    for (const [locale, [name, description]] of Object.entries(P.loc)) {
      const fin = har.find((x) => x.attributes.locale === locale);
      if (!fin) { await call('POST', '/v1/inAppPurchaseLocalizations', { data: { type: 'inAppPurchaseLocalizations', attributes: { locale, name, description }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id } } } } }); console.log(`  + ${locale}: ${name} – ${description}`); }
      else if (fin.attributes.name !== name || fin.attributes.description !== description) console.log(`  (${locale} finns redan: "${fin.attributes.name}" / "${fin.attributes.description}" – lämnas)`);
    }
    // priset: USA som basland, exakt Apple-prispunkt i USD
    const sched = await tyst404(call('GET', `/v2/inAppPurchases/${id}/iapPriceSchedule`));
    if (!sched?.data) {
      const pts = await alla(`/v2/inAppPurchases/${id}/pricePoints?filter[territory]=USA&limit=200`);
      const pt = pts.find((p) => Math.abs(+p.attributes.customerPrice - P.usd) < 0.001);
      if (!pt) throw new Error(`ingen prispunkt $${P.usd} för ${P.sku}`);
      await call('POST', '/v1/inAppPurchasePriceSchedules', { data: { type: 'inAppPurchasePriceSchedules', relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id } }, baseTerritory: { data: { type: 'territories', id: 'USA' } }, manualPrices: { data: [{ type: 'inAppPurchasePrices', id: '${p0}' }] } } }, included: [{ type: 'inAppPurchasePrices', id: '${p0}', attributes: { startDate: null }, relationships: { inAppPurchasePricePoint: { data: { type: 'inAppPurchasePricePoints', id: pt.id } } } }] });
      console.log(`  + pris $${P.usd} (basland USA)`);
    }
    // alla länder utom Kina, även nya
    const avail = await tyst404(call('GET', `/v2/inAppPurchases/${id}/inAppPurchaseAvailability`));
    if (!avail?.data) { await call('POST', '/v1/inAppPurchaseAvailabilities', { data: { type: 'inAppPurchaseAvailabilities', attributes: { availableInNewTerritories: true }, relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id } }, availableTerritories: { data: terr.map((t) => ({ type: 'territories', id: t.id })) } } } }); console.log(`  + ${terr.length} länder (inte Kina)`); }
    // granskningsbilden, när den finns
    if (fs.existsSync(BILD)) {
      const bild = await tyst404(call('GET', `/v2/inAppPurchases/${id}/appStoreReviewScreenshot`));
      if (!bild?.data) console.log('  + granskningsbild:', await laddaUppBild(id, BILD));
    }
  }
  console.log('--- läget nu:');
  for (const iap of await befintliga()) console.log(await status(iap));
  if (!fs.existsSync(BILD)) console.log(`(ingen granskningsbild än: lägg ${path.relative(process.cwd(), BILD)} och kör allt igen, eller bild <fil>)`);
}
