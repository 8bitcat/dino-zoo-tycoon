// Köpen i appen: vilka produkter som finns och vad som är köpt (id i App Store: io.eightbitcat.dinotycoon.<nyckel>).
// Det köpta sparas för sig (dinozoo.kop), inte i sparfilen, så att «Börja om» aldrig tar bort ett köp.
// Inget köp låser progressionen: allt går att nå utan att betala, köpen gör det bara snabbare.
// Prisstegen (G3): $0.99 … $19.99, «Bäst värde» (mest bärnsten per krona, räknat), och «Allt» överst som jämförelse.
export const KOP_KEY = 'dinozoo.kop';

// usd = reservpriset som visas tills StoreKit har svarat (StoreKit visar spelarens egen valuta)
export const PRODUCTS = {
  allt: { once: true, usd: '$4.99', amber: 300, gives: ['klackare'], n: ['Everything', 'Allt'], d: ['+1 incubator, eggs hatch twice as fast and 300 amber', '+1 kläckare, äggen kläcks dubbelt så fort och 300 bärnsten'], icon: 'crown' },
  starter: { once: true, usd: '$1.99', cash: 20000, amber: 50, egg: 'trike', research: ['r_stone'], n: ['Starter Pack', 'Startpaketet'], d: ['20,000 coins, a Triceratops egg, stone walls and 50 amber', '20 000 mynt, ett Triceratopsägg, stenmurar och 50 bärnsten'], icon: 'egg' },
  // rapportens del 39: kioskerna (även safarijeepen) och entrén tjänar dubbelt, för alltid
  dubbel: { once: true, usd: '$2.99', n: ['Double Income', 'Dubbel intäkt'], d: ['Kiosks and the entrance earn twice as much – forever', 'Kioskerna och entrén tjänar dubbelt – för alltid'], icon: 'coin' },
  klackare: { once: true, usd: '$1.99', n: ['Extra Incubator', 'Extra kläckare'], d: ['Hatch one more egg at the same time', 'Kläck ett ägg till samtidigt'], icon: 'hatchery' },
  // rapport 2 (r2p2): Frostpaketet, bara på vintern (till 6 januari). Julmarknaden ges som en gratis bygglapp.
  frostpack: { once: true, usd: '$2.99', amber: 150, egg: 'winter', eggN: 3, gratis: { kiosk_xmas: 1 }, event: 'vinter', n: ['Frost Pack', 'Frostpaketet'], d: ['3 Winter Eggs, a free Winter Market and 150 amber', '3 vinterägg, en gratis julmarknad och 150 bärnsten'], dk: ['3 Winter Eggs · Winter Market · 150 amber', '3 vinterägg · julmarknad · 150 bärnsten'], icon: 'xmas' },
  amber1: { usd: '$0.99', amber: 40, n: ['Handful of Amber', 'En näve bärnsten'], d: ['40 amber', '40 bärnsten'], icon: 'amber' },
  amber2: { usd: '$4.99', amber: 250, n: ['Bag of Amber', 'En påse bärnsten'], d: ['250 amber', '250 bärnsten'], icon: 'amber' },
  amber3: { usd: '$9.99', amber: 550, n: ['Chest of Amber', 'En kista bärnsten'], d: ['550 amber', '550 bärnsten'], icon: 'amber' },
  amber4: { usd: '$19.99', amber: 1200, tag: 'best', n: ['Amber Mine', 'En bärnstensgruva'], d: ['1,200 amber', '1 200 bärnsten'], icon: 'amber' },
};
export const ORDER = ['allt', 'frostpack', 'dubbel', 'starter', 'klackare', 'amber1', 'amber2', 'amber3', 'amber4'];

function read() {
  try { const k = JSON.parse(localStorage.getItem(KOP_KEY) || '{}'); return { own: k.own || {}, tx: k.tx || [], pend: k.pend || [] }; } catch { return { own: {}, tx: [], pend: [] }; }
}
export const kop = read();
export function persistKop() { try { localStorage.setItem(KOP_KEY, JSON.stringify(kop)); } catch { /* ingen lagring */ } }
export const owns = (k) => !!kop.own[k] || (k !== 'allt' && !!kop.own.allt && (PRODUCTS.allt.gives || []).includes(k));

// main.js kopplar in hur en belöning läggs i den pågående parken
let giveNow = null;
export function bindGive(f) { giveNow = f; for (const r of kop.pend.splice(0)) f(r); persistKop(); }

// ger köpet; → true om något nytt gavs
export function grantProduct(k) {
  const p = PRODUCTS[k];
  if (!p) return false;
  if (p.once && kop.own[k]) return false;
  if (p.once) kop.own[k] = true;
  const r = { cash: p.cash || 0, amber: p.amber || 0, egg: p.egg || null, eggN: p.eggN || 0, gratis: p.gratis || null, research: p.research || null, k };
  if (r.cash || r.amber || r.egg || r.gratis || r.research) { if (giveNow) giveNow(r); else kop.pend.push(r); }
  persistKop();
  return true;
}
