// Köpen i App Store (StoreKit 2 via @capgo/native-purchases, samma tillägg som Santa Surfer och Kurvkungen).
// Produkterna skapas i App Store Connect med app/tools/asc-iap.mjs (id io.eightbitcat.dinotycoon.<nyckel>).
// Engångsköpen går att återställa; kassapåsarna är förbrukningsköp och bokförs per transaktions-id, så att samma
// köp aldrig ger kassa två gånger. Webben har inga köp ("Finns i appen"). ?testkop=1 låtsas köpa (testerna).
import { kop, persistKop, grantProduct, PRODUCTS, owns } from './kop.js';

const PFX = 'io.eightbitcat.dinotycoon.';
const consumable = (k) => !PRODUCTS[k]?.once;
const TEST = (() => { try { return new URLSearchParams(location.search).has('testkop'); } catch { return false; } })();
const plug = () => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.NativePurchases || null : null; } catch { return null; } };
export const canBuy = () => !!plug() || TEST;
const prices = {}, belopp = {};                         // priset som text och som tal + valuta (till statistiken)
const S8 = (f, ...a) => { try { window.stats8?.[f]?.(...a); } catch { /* ingen statistik */ } };
let kopPagar = false;                                    // ett köp via buy() pågår (statistiken räknar det där)
export const priceText = (k) => prices[k] || (plug() ? '...' : PRODUCTS[k].usd);   // kopkollen: inget pris förrän App Store har svarat
// vad bärnsten motsvarar i pengar, räknat på det minsta köpet i spelarens egen valuta. Tomt om priset inte går att läsa.
export function amberIPengar(n) {
  const t = priceText('amber1'), m = t.match(/\d[\d.,\s\u00a0\u202f]*\d|\d/);
  if (!m || !(n > 0)) return '';
  const d = m[0].match(/[.,](\d{1,2})$/), v = Number(d ? m[0].slice(0, -d[0].length).replace(/\D/g, '') + '.' + d[1] : m[0].replace(/\D/g, ''));
  if (!(v > 0)) return '';
  const p = (v / PRODUCTS.amber1.amber) * n;
  return t.replace(m[0], d || p < 10 ? p.toFixed(2).replace('.', d ? d[0][0] : ',') : String(Math.round(p)));
}
// ett nytt köp som App Store inte har gett ut än (t.ex. under granskning) visas inte i appen, så att ingen trycker
// på ett köp som inte går. Svarar App Store inte alls visas allt som förut.
let prisKlar = false;
export const finns = (k) => TEST || !plug() || !prisKlar || !!prices[k] || (PRODUCTS[k]?.once && owns(k));

function book(tx) {
  const id = String(tx?.productIdentifier || '');
  if (!id.startsWith(PFX)) return null;
  const k = id.slice(PFX.length);
  if (!PRODUCTS[k] || tx.revocationDate) return null;
  const tid = String(tx.transactionId || tx.id || '');
  if (tid && kop.tx.includes(tid)) return null;
  const ok = grantProduct(k);
  if (tid) { kop.tx.push(tid); if (kop.tx.length > 400) kop.tx.splice(0, kop.tx.length - 400); }
  persistKop();
  return ok ? k : null;
}

// → 'ok' | 'cancel' | 'pending' | 'error' | 'web' | 'owned'
// plats = var köpknappen satt (erbjudande_start, klackeri …); utan plats räknas platsen från senaste stats8.butik()
const kopt = (k, plats) => S8('kop', k, belopp[k]?.[0], belopp[k]?.[1], plats);
export async function buy(k, plats) {
  const p = PRODUCTS[k];
  if (!p) return 'error';
  if (p.once && kop.own[k]) return 'owned';
  const NP = plug();
  if (!NP) { if (TEST) { S8('kopStart', k, plats); grantProduct(k); kopt(k, plats); return 'ok'; } return 'web'; }
  kopPagar = true;
  S8('kopStart', k, plats);
  try {
    const tx = await NP.purchaseProduct({ productIdentifier: PFX + k, productType: 'inapp', quantity: 1, isConsumable: consumable(k) });
    if (!book(tx) && !tx?.transactionId) grantProduct(k);
    kopt(k, plats);
    return 'ok';
  } catch (e) {
    const m = String(e?.message || e || '');
    const r = /pending|deferred/i.test(m) ? 'pending' : /cancel/i.test(m) ? 'cancel' : 'error';
    if (r === 'cancel') S8('kopAvbrutet', k, plats, 'avbrot');
    else if (r === 'pending') S8('kopVantar', k, plats);
    else S8('kopFel', k, plats, m.slice(0, 80));
    return r;
  } finally { kopPagar = false; }
}
// → antal engångsköp som kom tillbaka, eller 'web' / 'error'
export async function restore(quiet = false) {
  const NP = plug();
  if (!NP) return TEST ? 0 : 'web';
  try {
    if (!quiet) await NP.restorePurchases();
    const r = await NP.getPurchases({ productType: 'inapp', onlyCurrentEntitlements: true });
    let n = 0;
    for (const tx of r?.purchases || []) if (!consumable(String(tx.productIdentifier || '').slice(PFX.length)) && book(tx)) n++;
    if (!quiet) S8('aterstall', n);
    return n;
  } catch { return 'error'; }
}
// vid start: priser i rätt valuta och köp som blir klara senare (t.ex. när en förälder godkänner)
export function startShop(onBought) {
  const NP = plug();
  if (!NP) return;
  try { NP.addListener?.('transactionUpdated', (tx) => { const k = book(tx); if (k) { if (!kopPagar) kopt(k, 'senare'); onBought?.(k); } }); } catch { /* ok */ }
  NP.getProducts({ productIdentifiers: Object.keys(PRODUCTS).map((k) => PFX + k), productType: 'inapp', vantaTills: true })
    .then((r) => { for (const pr of r?.products || []) { const k = String(pr.identifier || pr.productIdentifier || '').slice(PFX.length); if (PRODUCTS[k] && pr.priceString) { prices[k] = pr.priceString; if (typeof pr.price === 'number') belopp[k] = [pr.price, pr.currencyCode]; } } prisKlar = Object.keys(prices).length > 0; onBought?.(null); })
    .catch(() => {});
  setTimeout(() => { restore(true).then((n) => { if (n > 0) onBought?.(null); }).catch(() => {}); }, 3000);
}
