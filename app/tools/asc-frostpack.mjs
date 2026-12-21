// Frostpaketet (rapport 2, r2p2) i App Store Connect: köpet io.eightbitcat.dinotycoon.frostpack (6847809010) fanns sedan
// tidigare som «Frost Valley Pack» men var aldrig godkänt. Det får nu innehållet i js/kop.js: 3 vinterägg, en gratis
// julmarknad och 150 bärnsten, bara på vintern. Nyckeln läses bara för att signera anropen och skrivs aldrig ut.
//   node app/tools/asc-frostpack.mjs lage     namn, beskrivningar, pris och läge
//   node app/tools/asc-frostpack.mjs texter   namn och beskrivning på 15 språk + Review Notes
import fs from 'fs';
import crypto from 'crypto';
const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', IAP = '6847809010';
const key = fs.readFileSync(`C:/Users/palss/Downloads/AuthKey_${KID}.p8`, 'utf8');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function jwt() {
  const n = Math.floor(Date.now() / 1000), h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: n - 60, exp: n + 1100, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
async function api(metod, vag, kropp) {
  for (let f = 0; ; f++) {
    const r = await fetch('https://api.appstoreconnect.apple.com' + vag, { method: metod, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: kropp ? JSON.stringify(kropp) : undefined });
    if (r.status === 429 && f < 10) { await new Promise((s) => setTimeout(s, 15000 * (f + 1))); continue; }
    const t = await r.text(); const j = t ? JSON.parse(t) : {};
    if (!r.ok) throw new Error(`${metod} ${vag} → ${r.status} ${JSON.stringify(j.errors?.map((e) => e.detail || e.title))}`);
    return j;
  }
}
// namn ≤ 30 tecken, beskrivning ≤ 45 (Apples gränser för köp)
const TEXT = {
  'en-US': ['Frost Pack', '3 Winter Eggs, Winter Market, 150 amber'],
  sv: ['Frostpaketet', '3 vinterägg, julmarknad, 150 bärnsten'],
  'de-DE': ['Frostpaket', '3 Wintereier, Wintermarkt, 150 Bernstein'],
  'fr-FR': ['Pack Givre', "3 œufs d'hiver, Marché d'hiver, 150 ambre"],
  'es-ES': ['Pack Escarcha', '3 huevos de invierno, mercado, 150 ámbar'],
  it: ['Pacchetto Gelo', "3 uova d'inverno, mercatino, 150 ambra"],
  'pt-BR': ['Pacote Geada', '3 ovos de inverno, mercado, 150 âmbar'],
  'nl-NL': ['Vorstpakket', '3 wintereieren, wintermarkt, 150 barnsteen'],
  no: ['Frostpakken', '3 vinteregg, julemarked, 150 rav'],
  da: ['Frostpakken', '3 vinteræg, julemarked, 150 rav'],
  fi: ['Pakkaspaketti', '3 talvimunaa, joulutori, 150 meripihkaa'],
  pl: ['Pakiet Mrozu', '3 zimowe jaja, jarmark, 150 bursztynu'],
  tr: ['Ayaz Paketi', '3 kış yumurtası, Kış Pazarı, 150 kehribar'],
  id: ['Paket Beku', '3 telur musim dingin, pasar, 150 amber'],
  cs: ['Mrazivý balíček', '3 zimní vejce, zimní trh, 150 jantaru'],
};
const NOT = 'Frost Pack (non-consumable, winter only: 1 December – 6 January by the device date): 3 Winter Eggs (each always hatches a frost mutant), one free Winter Market kiosk to place (Build > Shops, shows "Free") and 150 amber. It is offered in the "Winter has come to the park!" window and at the bottom of the Egg shop tab in the shop (cart button at the top right in the park). Outside the winter dates the pack is hidden. It can be restored with Restore purchases. Everything in the game can be reached without buying. No account needed.';
const cmd = process.argv[2] || 'lage';
const locs = (await api('GET', `/v2/inAppPurchases/${IAP}/inAppPurchaseLocalizations?limit=50`)).data;
if (cmd === 'lage') {
  const i = await api('GET', `/v2/inAppPurchases/${IAP}?fields[inAppPurchases]=name,state,reviewNote`);
  console.log(i.data.attributes.name, i.data.attributes.state);
  const pr = await api('GET', `/v1/inAppPurchasePriceSchedules/${IAP}/manualPrices?include=inAppPurchasePricePoint`);
  for (const x of pr.included || []) if (x.type === 'inAppPurchasePricePoints') console.log('pris', x.attributes.customerPrice);
  for (const l of locs) console.log(l.attributes.locale.padEnd(6), l.attributes.name, '·', l.attributes.description);
  console.log('not:', i.data.attributes.reviewNote?.slice(0, 120));
} else if (cmd === 'texter') {
  for (const [loc, [name, description]] of Object.entries(TEXT)) {
    if (name.length > 30 || description.length > 45) throw new Error(`${loc} för lång: ${name.length}/${description.length}`);
    const l = locs.find((x) => x.attributes.locale === loc);
    if (l) await api('PATCH', `/v1/inAppPurchaseLocalizations/${l.id}`, { data: { type: 'inAppPurchaseLocalizations', id: l.id, attributes: { name, description } } });
    else await api('POST', '/v1/inAppPurchaseLocalizations', { data: { type: 'inAppPurchaseLocalizations', attributes: { locale: loc, name, description }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id: IAP } } } } });
    console.log('✓', loc, name);
  }
  await api('PATCH', `/v2/inAppPurchases/${IAP}`, { data: { type: 'inAppPurchases', id: IAP, attributes: { name: 'Frost Pack', reviewNote: NOT } } });
  console.log('✓ referensnamn och Review Notes');
}
