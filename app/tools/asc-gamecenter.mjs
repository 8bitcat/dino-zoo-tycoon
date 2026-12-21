// Game Center för Dino Zoo via App Store Connect API (rapport 2, r2s6: topplistor för betyg och arter och en veckotävling).
// Kopierat från Hollowmere (D:/GamesProjects/hollowmere-motel-night-desk/app/tools/asc-gamecenter.mjs), utan prestationer.
// Nyckeln (94H7H2CY53) läses bara för att signera anropen – skrivs aldrig ut.
//   node app/tools/asc-gamecenter.mjs forutsattning     App ID:t har GAME_CENTER? App Store-profilen har entitlementen?
//   node app/tools/asc-gamecenter.mjs lage              Game Center och topplistorna
//   node app/tools/asc-gamecenter.mjs skapa             slå på Game Center och skapa/uppdatera topplistorna och texterna
//   node app/tools/asc-gamecenter.mjs koppla <version>  Game Center på appversionen + topplistorna med i inskicket
//   node app/tools/asc-gamecenter.mjs skicka <inskick>  topplistornas versioner i inskicket (efter asc-app.mjs skicka --forbered)
// Id:na här och i js/gamecenter.js måste vara samma. Ett vendorIdentifier kan aldrig återanvändas – byt aldrig namn.
import fs from 'fs';
import crypto from 'crypto';

const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6846571814', BUNDLE = 'io.eightbitcat.dinotycoon';
const key = fs.readFileSync('C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8', 'utf8');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function jwt() {
  const n = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: n - 60, exp: n + 1140, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
async function call(method, p, body, varv = 0) {
  try { return await call1(method, p, body); } catch (e) {
    if (e.status !== 429 || varv >= 12) throw e;
    const s = 60 + varv * 30; console.log(`  (429 – väntar ${s} s, försök ${varv + 2})`);
    await new Promise((r) => setTimeout(r, s * 1000)); return call(method, p, body, varv + 1);
  }
}
async function call1(method, p, body) {
  const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text();
  let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
  if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 900)}`); e.status = r.status; throw e; }
  return j;
}
const get = (p) => call('GET', p);
async function alla(p) { const out = []; let next = p; while (next) { const j = await get(next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const rel = (type, id) => ({ data: { type, id } });
const steg = async (namn, fn) => { try { const r = await fn(); console.log(`✓ ${namn}${r ? ' – ' + r : ''}`); return true; } catch (e) { console.log(`✗ ${namn}\n  ${e.message}`); process.exitCode = 1; return false; } };

// ---------- topplistorna: text = [namn (≤ 30 tecken), ändelse (många), ändelse (en)] per App Store-språk ----------
// betyg skickas ×10 (4,5 stjärnor = 45) och visas med en decimal. Veckotävlingen börjar om varje måndag 00:00 UTC.
export const TOPPLISTOR = [
  { id: 'io.eightbitcat.dinotycoon.lb.rating', ref: 'Parkbetyg', format: 'DECIMAL_POINT_1_PLACE', text: {
    'en-US': ['Park Rating', ' stars', ' star'], sv: ['Parkbetyg', ' stjärnor', ' stjärna'], 'de-DE': ['Parkbewertung', ' Sterne', ' Stern'], 'fr-FR': ['Note du parc', ' étoiles', ' étoile'],
    'es-ES': ['Valoración del parque', ' estrellas', ' estrella'], it: ['Voto del parco', ' stelle', ' stella'], 'pt-BR': ['Avaliação do parque', ' estrelas', ' estrela'], 'nl-NL': ['Parkscore', ' sterren', ' ster'],
    no: ['Parkvurdering', ' stjerner', ' stjerne'], da: ['Parkbedømmelse', ' stjerner', ' stjerne'], fi: ['Puiston arvio', ' tähteä', ' tähti'], pl: ['Ocena parku', ' gwiazdek', ' gwiazdka'],
    tr: ['Park puanı', ' yıldız', ' yıldız'], id: ['Rating taman', ' bintang', ' bintang'], cs: ['Hodnocení parku', ' hvězd', ' hvězda'] } },
  { id: 'dinotycoon.lb.species', ref: 'Arter i Dinoboken', format: 'INTEGER', text: {
    'en-US': ['Species in the Dino Book', ' species', ' species'], sv: ['Arter i Dinoboken', ' arter', ' art'], 'de-DE': ['Arten im Dino-Buch', ' Arten', ' Art'], 'fr-FR': ['Espèces du Livre des dinos', ' espèces', ' espèce'],
    'es-ES': ['Especies en el Libro Dino', ' especies', ' especie'], it: ['Specie nel Libro Dino', ' specie', ' specie'], 'pt-BR': ['Espécies no Livro Dino', ' espécies', ' espécie'], 'nl-NL': ['Soorten in het Dinoboek', ' soorten', ' soort'],
    no: ['Arter i Dinoboka', ' arter', ' art'], da: ['Arter i Dinobogen', ' arter', ' art'], fi: ['Lajit Dinokirjassa', ' lajia', ' laji'], pl: ['Gatunki w Dinoksiędze', ' gatunków', ' gatunek'],
    tr: ['Dino Kitabındaki türler', ' tür', ' tür'], id: ['Spesies di Buku Dino', ' spesies', ' spesies'], cs: ['Druhy v Dinoknize', ' druhů', ' druh'] } },
  // de här två (och nivån) fanns redan sedan appen skapades; texterna får mellanslag före ändelsen
  { id: 'dinotycoon.lb.guests', ref: 'Flest gäster samtidigt', format: 'INTEGER', text: {
    'en-US': ['Most Guests at Once', ' guests', ' guest'], sv: ['Flest gäster samtidigt', ' gäster', ' gäst'], 'de-DE': ['Meiste Gäste gleichzeitig', ' Gäste', ' Gast'], 'fr-FR': ['Le plus de visiteurs', ' visiteurs', ' visiteur'],
    'es-ES': ['Más visitantes a la vez', ' visitantes', ' visitante'], it: ['Più ospiti insieme', ' ospiti', ' ospite'], 'pt-BR': ['Mais visitantes ao mesmo tempo', ' visitantes', ' visitante'], 'nl-NL': ['Meeste gasten tegelijk', ' gasten', ' gast'],
    no: ['Flest gjester samtidig', ' gjester', ' gjest'], da: ['Flest gæster på én gang', ' gæster', ' gæst'], fi: ['Eniten vieraita kerralla', ' vierasta', ' vieras'], pl: ['Najwięcej gości naraz', ' gości', ' gość'],
    tr: ['Aynı anda en çok ziyaretçi', ' ziyaretçi', ' ziyaretçi'], id: ['Tamu terbanyak sekaligus', ' tamu', ' tamu'], cs: ['Nejvíc hostů najednou', ' hostů', ' host'] } },
  { id: 'dinotycoon.lb.level', ref: 'Parknivå', format: 'INTEGER', text: null },   // texterna finns redan (utan ändelse)
  { id: 'io.eightbitcat.dinotycoon.lb.weekly_guests', ref: 'Veckotävling: flest gäster', format: 'INTEGER', vecka: true, text: {
    'en-US': ['Weekly: Most Guests', ' guests', ' guest'], sv: ['Veckans tävling: flest gäster', ' gäster', ' gäst'], 'de-DE': ['Woche: meiste Gäste', ' Gäste', ' Gast'], 'fr-FR': ['Semaine : plus de visiteurs', ' visiteurs', ' visiteur'],
    'es-ES': ['Semana: más visitantes', ' visitantes', ' visitante'], it: ['Settimana: più ospiti', ' ospiti', ' ospite'], 'pt-BR': ['Semana: mais visitantes', ' visitantes', ' visitante'], 'nl-NL': ['Week: meeste gasten', ' gasten', ' gast'],
    no: ['Ukens: flest gjester', ' gjester', ' gjest'], da: ['Ugens: flest gæster', ' gæster', ' gæst'], fi: ['Viikko: eniten vieraita', ' vierasta', ' vieras'], pl: ['Tydzień: najwięcej gości', ' gości', ' gość'],
    tr: ['Haftalık: en çok ziyaretçi', ' ziyaretçi', ' ziyaretçi'], id: ['Mingguan: tamu terbanyak', ' tamu', ' tamu'], cs: ['Týden: nejvíc hostů', ' hostů', ' host'] } },
];
// kontroller: 15 språk, inga emojier, namn högst 30 tecken
for (const t of TOPPLISTOR) {
  if (!t.text) continue;
  if (Object.keys(t.text).length !== 15) throw new Error(`${t.id}: ${Object.keys(t.text).length} språk (ska vara 15)`);
  if (/\p{Extended_Pictographic}/u.test(JSON.stringify(t.text))) throw new Error(`${t.id}: emojier`);
  for (const [l, [n]] of Object.entries(t.text)) if ([...n].length > 30) throw new Error(`${t.id} ${l}: namnet är ${[...n].length} tecken`);
}
// veckotävlingen: börjar en måndag 00:00 UTC och startar om var sjunde dag (Apple: varaktighet PT168H, regeln bara MINUTELY/HOURLY/DAILY)
const VECKA = { recurrenceStartDate: '2026-12-28T00:00:00Z', recurrenceDuration: 'PT168H', recurrenceRule: 'FREQ=DAILY;INTERVAL=7' };

async function detalj() {
  try { return (await get(`/v1/apps/${APP}/gameCenterDetail`)).data; } catch (e) { if (e.status === 404) return null; throw e; }
}
const [, , cmd, a1] = process.argv;

if (cmd === 'forutsattning') {
  const bid = (await get(`/v1/bundleIds?filter[identifier]=${BUNDLE}&limit=5`)).data.find((b) => b.attributes.identifier === BUNDLE);
  const caps = await alla(`/v1/bundleIds/${bid.id}/bundleIdCapabilities`);
  console.log('förmågor på App ID:', caps.map((c) => c.attributes.capabilityType).join(', '));
  if (!caps.some((c) => c.attributes.capabilityType === 'GAME_CENTER')) {
    await steg('GAME_CENTER på App ID:t', async () => {
      await call('POST', '/v1/bundleIdCapabilities', { data: { type: 'bundleIdCapabilities', attributes: { capabilityType: 'GAME_CENTER' }, relationships: { bundleId: rel('bundleIds', bid.id) } } });
      return 'påslagen';
    });
  }
  for (const p of await alla(`/v1/bundleIds/${bid.id}/profiles?limit=50`)) {
    if (p.attributes.profileType !== 'IOS_APP_STORE') continue;
    const inn = Buffer.from(p.attributes.profileContent, 'base64').toString('latin1');
    console.log(`profil ${p.attributes.name} ${p.attributes.profileState}: game-center ${inn.includes('com.apple.developer.game-center') ? 'JA' : 'NEJ'}, aps ${inn.includes('aps-environment') ? 'JA' : 'NEJ'}`);
  }
}

if (cmd === 'lage') {
  const d = await detalj();
  if (!d) { console.log('Game Center är inte påslaget för appen'); process.exit(0); }
  console.log('gameCenterDetail', d.id, JSON.stringify(d.attributes));
  for (const x of await alla(`/v1/gameCenterDetails/${d.id}/gameCenterLeaderboards?limit=200`)) {
    const lok = await alla(`/v1/gameCenterLeaderboards/${x.id}/localizations?limit=50`);
    console.log(' topplista', x.attributes.vendorIdentifier, x.id, x.attributes.referenceName, x.attributes.recurrenceDuration || '', `${lok.length} språk`);
  }
}

if (cmd === 'skapa') {
  let d = await detalj();
  if (!d) {
    await steg('Game Center på appen', async () => {
      d = (await call('POST', '/v1/gameCenterDetails', { data: { type: 'gameCenterDetails', relationships: { app: rel('apps', APP) } } })).data;
      return d.id;
    });
  }
  if (!d) throw new Error('inget gameCenterDetail');
  const harLb = await alla(`/v1/gameCenterDetails/${d.id}/gameCenterLeaderboards?limit=200`);
  for (const t of TOPPLISTOR) {
    let lb = harLb.find((x) => x.attributes.vendorIdentifier === t.id);
    const attrs = { referenceName: t.ref, defaultFormatter: t.format, submissionType: 'BEST_SCORE', scoreSortType: 'DESC', ...(t.vecka ? VECKA : {}) };
    await steg(`topplista ${t.id}`, async () => {
      if (lb) { await call('PATCH', `/v1/gameCenterLeaderboards/${lb.id}`, { data: { type: 'gameCenterLeaderboards', id: lb.id, attributes: { referenceName: t.ref } } }); return 'finns'; }
      lb = (await call('POST', '/v1/gameCenterLeaderboards', { data: { type: 'gameCenterLeaderboards', attributes: { ...attrs, vendorIdentifier: t.id }, relationships: { gameCenterDetail: rel('gameCenterDetails', d.id) } } })).data;
      return `skapad ${lb.id}`;
    });
    if (!lb || !t.text) continue;
    const lok = await alla(`/v1/gameCenterLeaderboards/${lb.id}/localizations?limit=50`);
    for (const [locale, [name, formatterSuffix, formatterSuffixSingular]] of Object.entries(t.text)) {
      const f = lok.find((x) => x.attributes.locale === locale);
      await steg(`  ${t.id} ${locale}`, async () => {
        const at = { name, formatterSuffix, formatterSuffixSingular };
        if (f) { await call('PATCH', `/v1/gameCenterLeaderboardLocalizations/${f.id}`, { data: { type: 'gameCenterLeaderboardLocalizations', id: f.id, attributes: at } }); return 'uppdaterad'; }
        await call('POST', '/v1/gameCenterLeaderboardLocalizations', { data: { type: 'gameCenterLeaderboardLocalizations', attributes: { locale, ...at }, relationships: { gameCenterLeaderboard: rel('gameCenterLeaderboards', lb.id) } } });
        return 'ny';
      });
    }
  }
}

if (cmd === 'koppla') {
  // Game Center på appversionen; nya topplistor följer med versionen in till App Review
  if (!a1) throw new Error('ange versionen, t.ex. 1.1');
  const v = (await get(`/v1/apps/${APP}/appStoreVersions?filter[versionString]=${a1}&filter[platform]=IOS&limit=5`)).data[0];
  if (!v) throw new Error(`ingen appversion ${a1}`);
  let gv = null;
  try { gv = (await get(`/v1/appStoreVersions/${v.id}/gameCenterAppVersion`)).data; } catch (e) { if (e.status !== 404) throw e; }
  if (!gv) {
    await steg(`Game Center på version ${a1}`, async () => {
      gv = (await call('POST', '/v1/gameCenterAppVersions', { data: { type: 'gameCenterAppVersions', relationships: { appStoreVersion: rel('appStoreVersions', v.id) } } })).data;
      return gv.id;
    });
  } else console.log(`✓ Game Center finns redan på version ${a1} (${gv.id})`);
  const d = await detalj();
  const finns = await alla(`/v1/gameCenterDetails/${d.id}/gameCenterLeaderboards?limit=200`);
  const slappta = new Set();
  try { for (const r of await alla(`/v1/gameCenterDetails/${d.id}/leaderboardReleases?limit=200&include=gameCenterLeaderboard`)) slappta.add(r.relationships?.gameCenterLeaderboard?.data?.id); } catch { /* inga än */ }
  for (const x of TOPPLISTOR) {
    const o = finns.find((f) => f.attributes.vendorIdentifier === x.id);
    if (!o) { console.log(`✗ ${x.id} finns inte – kör skapa`); process.exitCode = 1; continue; }
    if (slappta.has(o.id)) { console.log(`✓ ${x.id} redan med`); continue; }
    await steg(`${x.id} med i inskicket`, async () => {
      await call('POST', '/v1/gameCenterLeaderboardReleases', { data: { type: 'gameCenterLeaderboardReleases', relationships: { gameCenterDetail: rel('gameCenterDetails', d.id), gameCenterLeaderboard: rel('gameCenterLeaderboards', o.id) } } });
      return 'ok';
    });
  }
}
if (cmd === 'skicka') {
  // topplistornas versioner (v2) i samma inskick som appversionen (Eat a Brainrot 15 dec): koppla → asc-app.mjs skicka
  // --forbered → asc-gamecenter.mjs skicka <reviewSubmissionId> → asc-app.mjs skicka
  if (!a1) throw new Error('ange inskickets id (reviewSubmission)');
  const d = await detalj();
  for (const b of await alla(`/v1/gameCenterDetails/${d.id}/gameCenterLeaderboardsV2?limit=200`)) {
    const vs = await alla(`/v2/gameCenterLeaderboards/${b.id}/versions?limit=50`);
    const v = vs.sort((x, y) => String(y.attributes.version ?? '').localeCompare(String(x.attributes.version ?? ''), undefined, { numeric: true }))[0];
    const st = v?.attributes?.state;
    console.log(`${b.attributes.vendorIdentifier}: ${st}`);
    if (!['PREPARE_FOR_SUBMISSION', 'READY_FOR_REVIEW', 'DEVELOPER_REJECTED', 'REJECTED'].includes(st)) continue;
    try {
      await call('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: rel('reviewSubmissions', a1), gameCenterLeaderboardVersion: rel('gameCenterLeaderboardVersions', v.id) } } });
      console.log(`+ ${b.attributes.vendorIdentifier} i inskicket`);
    } catch (e) { console.log(`  ${b.attributes.vendorIdentifier}: ${String(e.message).replace(/\s+/g, " ").slice(0, 700)}`); }
  }
}
