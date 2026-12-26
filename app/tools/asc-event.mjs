try { await import('file:///C:/GamesProjects/_lock/asc-vakt.mjs'); } catch { /* gemensam spärr för Apples timkvot, se APPSTORE-AUTOMATION.md */ }
// In-App Events för Dino Zoo Tycoon: «Vinterparken» (vinter) och «Vulkanveckan» (vulkan, rapport 2 r2s2/r2p6).
// Händelsen väljs med det andra ordet (standard vinter):
// In-App Event «Vinterparken» för Dino Zoo Tycoon i App Store Connect (rapportens del 38 / p6), via App Store Connect API.
// Händelsen syns i App Store-sök, på appens sida och under Today/Games så länge den pågår.
//   node app/tools/asc-event.mjs koll      händelserna, språk, bilder och status
//   node app/tools/asc-event.mjs skapa     skapar eller uppdaterar händelsen och texterna på appens 15 språk
//   node app/tools/asc-event.mjs bilder    laddar upp app/store/event/kort.png (1920×1080) och sida.png (1080×1920) på alla språk
//   node app/tools/asc-event.mjs skicka    lägger händelsen i ett inskick till App Review och skickar
// Bilderna görs med: node tools/eventbilder.mjs
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53';
const KEYFILE = 'C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8';
const APP_ID = '6846571814';
const EV = process.argv[3] || 'vinter';
// djuplänken: appen har inget eget URL-schema ännu, så länken öppnar spelet på webben (samma spel, med vintern)
const cmd = process.argv[2] || 'koll';

const key = fs.readFileSync(KEYFILE, 'utf8');
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
function jwt() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: now - 60, exp: now + 1140, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
async function call(method, p, body, varv = 0) {
  const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
  if (r.status === 429 && varv < 12) { console.log(`  (429, väntar ${60 + varv * 30} s)`); await new Promise((ok) => setTimeout(ok, (60 + varv * 30) * 1000)); return call(method, p, body, varv + 1); }
  if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 900)}`); e.status = r.status; throw e; }
  return j;
}
async function alla(p) { const out = []; let next = p; while (next) { const j = await call('GET', next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const rel = (type, id) => ({ data: { type, id } });

// namn ≤ 30, kort ≤ 50, lång ≤ 120 tecken
const VINTER = {
  'en-US': ['Winter in the Dino Park', 'Snow, a winter market and frost dinosaurs', 'Snow falls on your park until 6 January. Build the Winter Market and hatch Winter Eggs for frost dinosaurs!'],
  sv: ['Vinter i dinoparken', 'Snö, julmarknad och frostdinosaurier', 'Snön faller över parken till 6 januari. Bygg Julmarknaden och kläck vinterägg som blir frostdinosaurier!'],
  'de-DE': ['Winter im Dinopark', 'Schnee, Wintermarkt und Frost-Dinos', 'Bis 6. Januar fällt Schnee im Park. Baue den Wintermarkt und brüte Wintereier mit Frost-Dinos aus!'],
  'fr-FR': ["L'hiver au parc à dinos", "Neige, marché d'hiver et dinos givrés", "La neige tombe sur ton parc jusqu'au 6 janvier. Construis le Marché d'hiver et fais éclore des dinos givrés !"],
  'es-ES': ['Invierno en el parque dino', 'Nieve, mercado de invierno y dinos de escarcha', 'Nieva en tu parque hasta el 6 de enero. ¡Construye el Mercado de invierno y eclosiona dinos de escarcha!'],
  it: ['Inverno al parco dei dino', "Neve, mercatino d'inverno e dino del gelo", "Nevica sul tuo parco fino al 6 gennaio. Costruisci il Mercatino d'inverno e fai schiudere dino del gelo!"],
  'pt-BR': ['Inverno no parque dos dinos', 'Neve, mercado de inverno e dinos de gelo', 'Neva no seu parque até 6 de janeiro. Construa o Mercado de inverno e choque ovos de inverno com dinos de gelo!'],
  'nl-NL': ['Winter in het dinopark', 'Sneeuw, een wintermarkt en vorstdino’s', 'Tot 6 januari sneeuwt het in je park. Bouw de Wintermarkt en broed wintereieren uit met vorstdino’s!'],
  no: ['Vinter i dinoparken', 'Snø, julemarked og frostdinosaurer', 'Snøen faller over parken til 6. januar. Bygg Julemarkedet og klekk vinteregg som blir frostdinosaurer!'],
  da: ['Vinter i dinoparken', 'Sne, julemarked og frostdinosaurer', 'Sneen falder over parken til 6. januar. Byg Julemarkedet og udklæk vinteræg, der bliver frostdinosaurer!'],
  fi: ['Talvi dinopuistossa', 'Lunta, joulutori ja pakkasdinot', 'Puistoon sataa lunta 6. tammikuuta asti. Rakenna Joulutori ja hauo talvimunista pakkasdinoja!'],
  pl: ['Zima w dinoparku', 'Śnieg, jarmark zimowy i szronowe dinozaury', 'Do 6 stycznia w parku pada śnieg. Zbuduj Jarmark zimowy i wykluj zimowe jaja ze szronowymi dinozaurami!'],
  tr: ['Dino parkında kış', 'Kar, kış pazarı ve don dinozorları', '6 Ocak’a kadar parkına kar yağıyor. Kış Pazarı’nı kur, kış yumurtalarından don dinozorları çıkar!'],
  id: ['Musim dingin di taman dino', 'Salju, pasar musim dingin dan dino es', 'Salju turun di tamanmu sampai 6 Januari. Bangun Pasar Musim Dingin dan tetaskan telur berisi dino es!'],
  cs: ['Zima v dinoparku', 'Sníh, zimní trh a mraziví dinosauři', 'Do 6. ledna v parku sněží. Postav Zimní trh a vylíhni ze zimních vajec mrazivé dinosaury!'],
};
const VULKAN = {
  'en-US': ['Volcano Week', 'Fire Eggs and the glowing Ember Crest', 'Embers rise over your park, 9–18 January. Hatch Fire Eggs for rare dinosaurs and find the Ember Crest!'],
  sv: ['Vulkanveckan', 'Eldägg och den glödande Glödkam', 'Glöd stiger över parken 9–18 januari. Kläck eldägg som ger sällsynta dinosaurier och hitta Glödkam!'],
  'de-DE': ['Vulkanwoche', 'Feuereier und der glühende Glutkamm', 'Vom 9. bis 18. Januar steigt Glut über deinem Park auf. Brüte Feuereier aus und finde den Glutkamm!'],
  'fr-FR': ['Semaine du volcan', 'Œufs de feu et Crête de braise', "Des braises montent sur ton parc du 9 au 18 janvier. Fais éclore des œufs de feu et trouve la Crête de braise !"],
  'es-ES': ['Semana del Volcán', 'Huevos de fuego y la Cresta de brasa', 'Del 9 al 18 de enero suben brasas sobre tu parque. ¡Eclosiona huevos de fuego y halla la Cresta de brasa!'],
  it: ['Settimana del Vulcano', 'Uova di fuoco e la Cresta di brace', 'Dal 9 al 18 gennaio salgono braci sul tuo parco. Fai schiudere uova di fuoco e trova la Cresta di brace!'],
  'pt-BR': ['Semana do Vulcão', 'Ovos de fogo e a Crista de brasa', 'De 9 a 18 de janeiro, brasas sobem sobre seu parque. Choque ovos de fogo e encontre a Crista de brasa!'],
  'nl-NL': ['Vulkaanweek', 'Vuureieren en de gloeiende Gloedkam', 'Van 9 tot 18 januari stijgt gloed op boven je park. Broed vuureieren uit en vind de Gloedkam!'],
  no: ['Vulkanuka', 'Ildegg og den glødende Glødekam', 'Gløder stiger over parken 9.–18. januar. Klekk ildegg med sjeldne dinosaurer og finn Glødekam!'],
  da: ['Vulkanugen', 'Ildæg og den glødende Glødekam', 'Gløder stiger over parken 9.–18. januar. Udklæk ildæg med sjældne dinosaurer og find Glødekam!'],
  fi: ['Tulivuoriviikko', 'Tulimunat ja hehkuva Hiilloskampa', 'Hiillos nousee puiston ylle 9.–18. tammikuuta. Hauo tulimunista harvinaisia dinoja ja löydä Hiilloskampa!'],
  pl: ['Tydzień Wulkanu', 'Ogniste jaja i Żarowy Grzebień', 'Od 9 do 18 stycznia nad parkiem lecą iskry. Wykluj ogniste jaja z rzadkimi dinozaurami i znajdź Żarowy Grzebień!'],
  tr: ['Yanardağ Haftası', 'Ateş yumurtaları ve parlayan Kor Ibik', '9–18 Ocak arasında parkının üstünde korlar yükseliyor. Ateş yumurtalarını çıkar ve Kor Ibik’i bul!'],
  id: ['Pekan Gunung Api', 'Telur api dan Jambul Bara yang menyala', 'Bara naik di atas tamanmu 9–18 Januari. Tetaskan telur api berisi dino langka dan temukan Jambul Bara!'],
  cs: ['Sopečný týden', 'Ohnivá vejce a žhnoucí Žhavý hřeben', 'Od 9. do 18. ledna nad parkem stoupají jiskry. Vylíhni ohnivá vejce se vzácnými dinosaury a najdi Žhavý hřeben!'],
};
// visningstid i UTC. Vinter: visas 18 dec kl. 15, pågår till 6 jan 23:59. Vulkan: visas 7 jan kl. 8, pågår 9–18 jan (svensk tid).
const EVENTS = {
  vinter: { REF: 'Winter Park 2026', dir: 'event', TEXT: VINTER, SCHEMA: { publishStart: '2026-12-18T14:00:00.000Z', eventStart: '2026-12-18T15:00:00.000Z', eventEnd: '2027-01-06T22:59:00.000Z' } },
  vulkan: { REF: 'Volcano Week 2027', dir: 'event-vulkan', TEXT: VULKAN, SCHEMA: { publishStart: '2027-01-07T07:00:00.000Z', eventStart: '2027-01-08T23:00:00.000Z', eventEnd: '2027-01-18T22:59:00.000Z' } },
};
if (!EVENTS[EV]) throw new Error('okänd händelse: ' + EV);
const { REF, SCHEMA, TEXT, dir: DIR } = EVENTS[EV];
for (const [l, [n, k, g]] of Object.entries(TEXT)) if (n.length > 30 || k.length > 50 || g.length > 120) throw new Error(`${l}: för lång text (${n.length}/${k.length}/${g.length})`);

async function handelsen() { return (await alla(`/v1/apps/${APP_ID}/appEvents?limit=50`)).find((e) => e.attributes.referenceName === REF) || null; }
async function territorier() { return (await alla('/v1/territories?limit=200')).map((t) => t.id).filter((t) => t !== 'CHN'); }

if (cmd === 'koll') {
  for (const e of await alla(`/v1/apps/${APP_ID}/appEvents?limit=50`)) {
    const a = e.attributes; console.log(`${a.referenceName} ${e.id} ${a.eventState} badge=${a.badge} ${JSON.stringify(a.territorySchedules?.map((t) => ({ n: t.territories?.length, ...t, territories: undefined })))}`);
    for (const l of await alla(`/v1/appEvents/${e.id}/localizations?limit=50`)) {
      const sh = await alla(`/v1/appEventLocalizations/${l.id}/appEventScreenshots?limit=10`).catch(() => []);
      console.log(`  ${l.attributes.locale}: «${l.attributes.name}» bilder ${sh.map((s) => s.attributes.appEventAssetType + ':' + (s.attributes.assetDeliveryState?.state || '?')).join(' ') || 'inga'}`);
    }
  }
} else if (cmd === 'skapa') {
  let e = await handelsen();
  const attributes = { referenceName: REF, badge: 'SPECIAL_EVENT', deepLink: 'https://8bitcat.github.io/dino-zoo-tycoon/', purchaseRequirement: 'NO_COST_ASSOCIATED', primaryLocale: 'en-US', priority: 'HIGH', purpose: 'APPROPRIATE_FOR_ALL_USERS', territorySchedules: [{ territories: await territorier(), ...SCHEMA }] };
  if (!e) { e = (await call('POST', '/v1/appEvents', { data: { type: 'appEvents', attributes, relationships: { app: rel('apps', APP_ID) } } })).data; console.log('✓ händelsen skapad', e.id); }
  else { await call('PATCH', `/v1/appEvents/${e.id}`, { data: { type: 'appEvents', id: e.id, attributes } }); console.log('✓ händelsen uppdaterad', e.id); }
  const finns = new Map((await alla(`/v1/appEvents/${e.id}/localizations?limit=50`)).map((l) => [l.attributes.locale, l]));
  for (const [locale, [name, shortDescription, longDescription]] of Object.entries(TEXT)) {
    const attr = { name, shortDescription, longDescription };
    try {
      if (finns.has(locale)) await call('PATCH', `/v1/appEventLocalizations/${finns.get(locale).id}`, { data: { type: 'appEventLocalizations', id: finns.get(locale).id, attributes: attr } });
      else await call('POST', '/v1/appEventLocalizations', { data: { type: 'appEventLocalizations', attributes: { locale, ...attr }, relationships: { appEvent: rel('appEvents', e.id) } } });
      console.log(`  ✓ ${locale}: ${name}`);
    } catch (x) { console.log(`  ✗ ${locale}: ${x.message.slice(0, 300)}`); }
  }
} else if (cmd === 'bilder') {
  const e = await handelsen(); if (!e) throw new Error('kör skapa först');
  const filer = { EVENT_CARD: path.join(APP, 'store', DIR, 'kort.png'), EVENT_DETAILS_PAGE: path.join(APP, 'store', DIR, 'sida.png') };
  for (const l of await alla(`/v1/appEvents/${e.id}/localizations?limit=50`)) {
    const har = await alla(`/v1/appEventLocalizations/${l.id}/appEventScreenshots?limit=10`).catch(() => []);
    for (const [typ, fil] of Object.entries(filer)) {
      if (har.some((s) => s.attributes.appEventAssetType === typ && s.attributes.assetDeliveryState?.state === 'COMPLETE')) continue;
      for (const s of har.filter((q) => q.attributes.appEventAssetType === typ)) await call('DELETE', `/v1/appEventScreenshots/${s.id}`).catch(() => {});
      const buf = fs.readFileSync(fil), fileName = path.basename(fil);
      const r = await call('POST', '/v1/appEventScreenshots', { data: { type: 'appEventScreenshots', attributes: { fileName, fileSize: buf.length, appEventAssetType: typ }, relationships: { appEventLocalization: rel('appEventLocalizations', l.id) } } });
      for (const op of r.data.attributes.uploadOperations) {
        const h = {}; for (const x of op.requestHeaders) h[x.name] = x.value;
        const u = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
        if (!u.ok) throw new Error(`uppladdningen av ${fileName}: ${u.status} ${await u.text()}`);
      }
      await call('PATCH', `/v1/appEventScreenshots/${r.data.id}`, { data: { type: 'appEventScreenshots', id: r.data.id, attributes: { uploaded: true } } });
      let st = '?';
      for (let i = 0; i < 30; i++) { await new Promise((ok) => setTimeout(ok, 3000)); st = (await call('GET', `/v1/appEventScreenshots/${r.data.id}`)).data.attributes.assetDeliveryState?.state; if (st === 'COMPLETE' || st === 'FAILED') break; }
      console.log(`  ${st === 'COMPLETE' ? '✓' : '✗'} ${l.attributes.locale} ${typ} ${st}`);
    }
  }
} else if (cmd === 'skicka') {
  const e = await handelsen(); if (!e) throw new Error('kör skapa först');
  const rsAlla = await alla(`/v1/reviewSubmissions?filter[app]=${APP_ID}&filter[platform]=IOS&limit=50`);
  if (rsAlla.some((r) => ['WAITING_FOR_REVIEW', 'IN_REVIEW'].includes(r.attributes.state))) console.log('- obs: ett annat inskick granskas redan; händelsen skickas i ett eget');
  const rs = rsAlla.find((r) => r.attributes.state === 'READY_FOR_REVIEW') || (await call('POST', '/v1/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: rel('apps', APP_ID) } } })).data;
  const items = await alla(`/v1/reviewSubmissions/${rs.id}/items?include=appEvent&limit=50`);
  if (!items.some((i) => i.relationships?.appEvent?.data?.id === e.id)) await call('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: rel('reviewSubmissions', rs.id), appEvent: rel('appEvents', e.id) } } });
  await call('PATCH', `/v1/reviewSubmissions/${rs.id}`, { data: { type: 'reviewSubmissions', id: rs.id, attributes: { submitted: true } } });
  console.log(`✓ händelsen inskickad till App Review (inskick ${rs.id})`);
} else console.log('okänt kommando:', cmd);
