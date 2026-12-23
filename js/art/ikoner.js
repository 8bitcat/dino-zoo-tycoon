// Dino Zoo Tycoon – ikonerna (16×16), pratbubblorna (11×11), loggan (180×56) och appikonen (64×64 → 1024).
// Omritade 23 dec 2026 på formmotorn (form.js): ljus uppifrån vänster, 5 toner per material, sel-out-kontur via P.kontur().
import { Pix, PAL, mul, mix, hash } from './kit.js';
import { Form, ramp } from './form.js';

const R = (c, o) => ramp(c, 5, o);
const INK = 0x2a1c1e, VITT = 0xfff8ec, GLANS = 0xfffbe8;
const GUL = R(0xf6c840), ROD = R(0xe0483c), BLA = R(0x4c88d8), GRO = R(0x72b840), TRA = R(0xc08448), VIT = R(0xfff2e0, { dark: 0.34 }),
  GRA = R(0xaca49c), LILA = R(0xa068cc), ORA = R(0xf08c30), ROSA = R(0xf490a4), MOR = R(0x5c4c48), PAP = R(0xfcecc8, { dark: 0.36 }), VAT = R(0x54b8e0),
  SAN = R(0xe4bc6c), BRU = R(0x8c5430), MGR = R(0x3f8c3c), BEN = R(0xf8ecd0, { dark: 0.4 }), HUD = [R(0xf4c49c), R(0xe8b088), R(0xc88c5c), R(0x96623e)];

const rita = (F, x, y, rows, pal) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = pal[r[i]]; if (c != null) F.px(x + i, y + j, c); } });
const stj = (cx, cy, r, r2 = r * 0.46, n = 5, v = -Math.PI / 2) => Array.from({ length: n * 2 }, (_, i) => { const a = v + i * Math.PI / n, q = i % 2 ? r2 : r; return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; });
const skiva = (F, c, r = 6.2) => { F.part(); F.ell(7.5, 7.5, r, r, c, { flat: 0.45 }); F.part({ line: false, shadow: false }); F.ell(7.5, 7.5, r - 1.5, r - 1.5, c, { flat: 0.9, dl: -0.02 }); };
const pil = (F, c, v) => { const m = [[7.5, 0.8], [14, 7.6], [10.4, 7.6], [10.4, 14.4], [4.6, 14.4], [4.6, 7.6], [1, 7.6]], k = Math.cos(v), s = Math.sin(v); F.part(); F.poly(m.map(([x, y]) => [7.5 + (x - 7.5) * k - (y - 7.5) * s, 7.5 + (x - 7.5) * s + (y - 7.5) * k]), c, { l: 0.3, bev: 0.5 }); };
const markruta = (F, c, fn) => { F.part(); F.rect(1, 1, 14, 14, c, { bev: 0.55 }); fn?.(); };
const gran = (F, c, y = 0) => { F.part(); F.rect(7, 12, 2, 3, TRA); for (const [a, b, t] of [[7.6, 13.4, 6.4], [4, 10, 5.2], [0.8, 6.4, 3.8]]) { F.part(); F.poly([[8, a + y], [8 + t, b + y], [8 - t, b + y]], c, { l: 0.2, f: (x) => (x > 8 ? -0.3 : 0.1) }); } };
const stol = (F) => { for (const x of [2, 12]) { F.part(); F.rect(x, 6, 2, 9, MOR); } };

// dinosauriehuvudet i profil (åt höger): samma unge som på appikonen
function dinohuvud(F, c, x = 0, y = 0) {
  F.part(); F.kedja([[3, 14, 3], [4.2, 11, 3], [6, 7.6, 3.4]].map(([a, b, r]) => [a + x, b + y, r]), c);
  F.ell(6.6 + x, 5.8 + y, 4.2, 3.9, c); F.cap(8 + x, 7.2 + y, 12.4 + x, 7.8 + y, 2.6, 1.7, c);
  F.part({ line: false, shadow: false }); F.cap(6 + x, 13.4 + y, 7 + x, 10.6 + y, 0.8, 0.9, R(0xf0e090));
  F.pxs(c[4], 2 + x, 4 + y, 1 + x, 7 + y, 1 + x, 10 + y);
  F.pxs(0x6c2c28, 13 + x, 8 + y, 12 + x, 9 + y, 11 + x, 9 + y, 10 + x, 9 + y, 9 + x, 9 + y, 8 + x, 8 + y); F.pxs(VITT, 12 + x, 10 + y, 10 + x, 10 + y);
  F.pxs(VITT, 7 + x, 4 + y, 7 + x, 5 + y); F.pxs(INK, 8 + x, 4 + y, 8 + x, 5 + y); F.px(13 + x, 6 + y, c[4]);
}

// ---------- ikonerna ----------
export const IKON = {
  // valuta och djur
  coin: (F) => { skiva(F, GUL, 6.75); F.part({ line: false, shadow: false }); rita(F, 4, 4, ['..sssS..', '.ss..SS.', '......SS', '...ss.SS', '..s..SS.', '..ssSS..'].map((r) => r), { s: 0xb8741c, S: 0x9c5c18 }); F.pxs(GLANS, 3, 5, 3, 4, 4, 3, 5, 2, 2, 7); },
  amber: (F) => { F.part(); F.ell(7.5, 9.6, 5.2, 5, ORA); F.poly([[7.6, 0.6], [12.4, 8.4], [2.8, 8.4]], ORA, { l: 0.3, bev: 0.3 }); F.part({ line: false, shadow: false }); F.ell(7.6, 10.4, 3, 2.8, R(0xffc050), { dl: 0.1 }); F.pxs(0xa84c1c, 5, 9, 6, 10, 9, 10, 10, 9, 5, 12, 10, 12); F.pxs(0x6c2c14, 7, 8, 8, 8, 7, 9, 8, 9, 7, 10, 8, 10, 7, 11, 8, 11, 7, 12, 8, 12); F.pxs(0xfff4c8, 5, 6, 6, 5, 4, 8, 6, 4); },
  egg: (F) => { F.part(); F.ell(7.6, 9.2, 5.1, 5.2, VIT); F.ell(7.6, 6, 3.9, 4.8, VIT); F.pxs(0x72b840, 8, 4, 9, 4, 9, 5, 4, 8, 5, 8, 5, 9, 4, 9, 10, 9, 11, 9, 11, 10, 10, 10, 7, 12, 8, 12, 8, 13); F.pxs(0x4c8c34, 9, 5, 5, 9, 11, 10, 8, 13); F.pxs(0xffffff, 6, 3, 5, 4, 5, 5); },
  dino: (F) => dinohuvud(F, GRO),
  mutant: (F) => { dinohuvud(F, LILA, 0, 1); F.pxs(0xe8b8f8, 5, 4, 4, 6, 3, 10, 5, 12, 3, 13); F.part({ line: false, shadow: false }); F.pxs(GLANS, 12, 1, 12, 2, 12, 3, 11, 2, 13, 2, 14, 12, 13, 13, 14, 13, 14, 14); F.pxs(0xf6d050, 2, 1, 1, 2, 2, 2, 3, 2, 2, 3); },
  // bygga
  build: (F) => { F.part(); F.cap(8, 6, 8, 13.4, 1.4, 1.5, TRA); F.pxs(0x7c4c28, 7, 11, 8, 13); F.part(); F.poly([[1.4, 3], [4, 1.6], [12, 1.6], [14.4, 4], [14.4, 6.6], [4, 6.6], [1.4, 5]], GRA, { l: 0.28, bev: 0.5 }); F.pxs(GLANS, 5, 2, 6, 2, 4, 3); F.rect(7, 2, 3, 5, MOR, { bev: 0.4 }); },
  path: (F) => { markruta(F, GRO); F.part({ shadow: false }); F.poly([[4, 1], [11, 1], [10, 5], [12, 10], [11.6, 15], [4.4, 15], [3.4, 10], [5.4, 5]], SAN, { l: 0.32, bev: 0.35 }); F.pxs(SAN[3], 7, 4, 8, 4, 6, 9, 9, 11, 10, 11, 7, 13); F.pxs(SAN[0], 7, 3, 9, 10, 6, 8); F.pxs(GRO[0], 2, 4, 13, 8, 2, 11); F.pxs(ROSA[1], 13, 4); F.px(2, 7, 0xffffff); },
  fence: (F) => { for (const y of [5, 10]) { F.part(); F.rect(0, y, 16, 3, SAN, { bev: 0.6 }); } for (const x of [2, 11]) { F.part(); F.rect(x, 2, 3, 13, TRA, { bev: 0.6 }); F.rect(x, 2, 3, 1, SAN, { l: 0.6 }); F.px(x + 1, 6, 0x5c3820); F.px(x + 1, 11, 0x5c3820); } },
  trough: (F) => { F.part(); for (const [x, y, r] of [[4, 6.4, 2.6], [8, 5, 3], [12, 6.4, 2.4]]) F.ell(x, y, r, r, GRO, { f: (a, b) => ((a + b * 2) % 3 === 0 ? -0.35 : 0.05) }); F.pxs(ROD[1], 6, 5, 11, 5); for (const x of [3, 11]) { F.part(); F.rect(x, 11, 2, 4, BRU); } F.part(); F.poly([[0.6, 7], [15.4, 7], [13.4, 13], [2.6, 13]], TRA, { l: 0.25, f: (x, y) => (y === 10 ? -0.4 : 0) }); },
  nest: (F) => { F.part(); F.ell(5.4, 6.4, 2.7, 3.7, VIT, { rot: -0.2 }); F.part(); F.ell(10.4, 6.4, 2.7, 3.7, VIT, { rot: 0.2 }); F.pxs(GRO[2], 5, 5, 6, 6, 11, 4, 10, 6); F.part(); F.ell(7.6, 11, 7, 3.4, SAN, { f: (x, y) => ((x * 2 + y * 3) % 5 < 2 ? -0.4 : (x + y * 2) % 4 === 0 ? 0.3 : 0) }); F.pxs(SAN[4], 1, 13, 14, 13); },
  tree: (F) => { F.part(); F.poly([[6.4, 9], [9.6, 9], [10.4, 15], [5.6, 15]], TRA, { l: 0.2 }); for (const [x, y, r] of [[4.4, 7, 3.4], [11, 7, 3.4], [7.6, 4.6, 3.9]]) { F.part({ mjuk: true }); F.ell(x, y, r, r, GRO, { f: (a, b) => (hash(a, b, 4) - 0.5) * 0.35 }); } F.pxs(GRO[0], 6, 2, 7, 2, 3, 5); },
  tree_conifer: (F) => gran(F, MGR),
  tree_palm: (F) => { F.part(); F.kedja([[8.6, 14.4, 1.5], [7.6, 10, 1.2], [8.2, 5, 1]], TRA, { f: (x, y) => (y % 2 ? -0.3 : 0.1) }); for (const p of [[[8, 5, 1.2], [5, 2.4, 1.2], [1.6, 4.6, 0.5]], [[8, 5, 1.2], [11, 2.4, 1.2], [14.4, 4.6, 0.5]], [[8, 5, 1.2], [4.6, 5.6, 1.1], [2.4, 9.4, 0.5]], [[8, 5, 1.2], [11.6, 5.6, 1.1], [13.4, 9.4, 0.5]], [[8, 5, 1], [8, 2, 0.8]]]) { F.part({ mjuk: true }); F.kedja(p, GRO); } F.pxs(ORA[2], 7, 6, 9, 6); },
  fern: (F) => { for (const p of [[[7.6, 14, 0.7], [7.6, 7, 1.1], [7.6, 1.4, 0.5]], [[7.6, 14, 0.7], [4.2, 7, 1.2], [2.4, 3, 0.5]], [[7.6, 14, 0.7], [11, 7, 1.2], [12.8, 3, 0.5]], [[7.6, 14, 0.7], [4, 10.6, 1.2], [0.9, 9, 0.5]], [[7.6, 14, 0.7], [11.4, 10.6, 1.2], [14.2, 9, 0.5]]]) { F.part({ mjuk: true }); F.kedja(p, GRO, { f: (x, y) => ((x + y) % 2 ? -0.25 : 0.12) }); } },
  bush: (F) => { for (const [x, y, r] of [[4, 9.8, 3.4], [11.2, 9.8, 3.6], [7.6, 7.4, 4]]) { F.part({ mjuk: true }); F.ell(x, y, r, r * 0.95, MGR, { f: (a, b) => (hash(a, b, 7) - 0.5) * 0.4, dl: 0.12 }); } for (const [x, y] of [[4, 9], [8, 6], [11, 9], [7, 11], [12, 12]]) { F.px(x, y, ROD[1]); F.px(x + 1, y, ROD[2]); } },
  rock: (F) => { F.part(); F.ell(10.6, 11, 3.4, 2.7, GRA); F.part(); F.ell(6, 9.4, 4.9, 4.4, GRA, { flat: 0.2 }); F.pxs(GRA[4], 6, 8, 7, 9, 7, 10, 4, 12); F.pxs(GRO[2], 3, 13, 9, 13, 10, 13); },
  rock_big: (F) => { F.part(); F.poly([[8, 4], [12.6, 3], [15, 8], [14.6, 14], [8, 14]], GRA, { l: 0, bev: 0.35 }); F.part(); F.poly([[1, 14], [2, 7], [5, 1.6], [8.4, 2.6], [10.6, 9], [10.8, 14]], GRA, { l: 0.32, bev: 0.35 }); F.pxs(GRA[3], 6, 6, 7, 7, 7, 8, 8, 9, 4, 10, 5, 11); F.pxs(GRO[1], 4, 3, 5, 2, 6, 2, 11, 3); F.pxs(GRO[2], 5, 3, 1, 13, 2, 13, 12, 13, 13, 13); },
  cactus: (F) => { const c = GRO; F.part(); F.kedja([[7.6, 14, 2.4], [7.6, 3.8, 2.3]], c, { f: (x, y) => (x % 2 ? -0.22 : 0.08) }); F.part(); F.kedja([[7, 11, 1.2], [3, 10.4, 1.3], [2.8, 6.4, 1.2]], c); F.part(); F.kedja([[8.4, 9.6, 1.2], [12.2, 8.8, 1.3], [12.4, 5, 1.2]], c); F.part({ line: false }); F.ell(7.6, 1.8, 1.7, 1.1, ROSA); F.pxs(VITT, 6, 5, 9, 7, 6, 10, 9, 12); },
  flowers: (F) => { for (const [x, y, c] of [[3.4, 6, ROD], [11.8, 5.4, BLA], [7.6, 3.6, ROSA], [5, 10.4, GUL], [10.6, 10, VIT]]) { F.part({ line: false, shadow: false }); F.line(Math.round(x), y + 1, 8, 15, MGR, 0.1); F.part({ line: false }); for (const [a, b] of [[-1.3, 0], [1.3, 0], [0, -1.3], [0, 1.3]]) F.ell(x + a, y + b, 1.1, 1.1, c); F.px(x, y, c === GUL ? 0xa85c20 : 0xf6c840); } F.part({ line: false }); F.ell(4, 14, 2.4, 1, GRO, { rot: 0.4 }); F.ell(11.6, 14, 2.4, 1, GRO, { rot: -0.4 }); },
  // butiker och service
  kiosk: (F) => { F.part(); F.rect(2, 7, 12, 8, TRA, { bev: 0.4, f: (x) => (x % 3 === 0 ? -0.2 : 0) }); F.rect(3, 7, 10, 3, R(0x3c2420), { bev: 0 }); F.pxs(ORA[1], 5, 9, 6, 8, 6, 9, 9, 9, 10, 8, 10, 9); F.rect(2, 10, 12, 1, VIT); F.part(); F.rect(1, 2, 14, 5, ROD, { bev: 0.4 }); for (let x = 1; x < 15; x++) { const v = Math.floor((x - 1) / 2) % 2; for (let y = 2; y < 7; y++) if (v) F.px(x, y, y > 5 ? 0xd8c4ac : VITT); if ((x - 1) % 4 < 2) F.px(x, 7, ROD[3]); } },
  drink: (F) => { F.part(); F.line(8, 4, 10, 0, ROD, 0.3); F.line(10, 0, 12, 0, ROD, 0.3); F.part(); F.poly([[3.4, 5], [12.8, 5], [11.4, 15], [4.8, 15]], ROD, { l: 0.3 }); F.part(); F.rect(2, 3, 12, 3, VIT, { rund: 'x' }); F.part({ line: false }); F.poly([[4.6, 8], [12, 8], [11.6, 11.6], [5, 11.6]], VIT, { l: 0.4, bev: 0 }); F.pxs(GRO[2], 7, 9, 8, 9, 9, 9, 9, 10, 7, 10, 10, 9); },
  icecream: (F) => { F.part(); F.poly([[3.6, 8], [12, 8], [8.4, 15], [7.2, 15]], SAN, { f: (x, y) => ((x + y) % 3 === 0 || (x - y + 30) % 3 === 0 ? -0.35 : 0.05) }); F.part(); F.ell(5, 6.4, 3, 2.8, R(0x9cdcc0)); F.part(); F.ell(10.4, 6.4, 3, 2.8, VIT); F.part(); F.ell(7.8, 4, 3.2, 2.8, ROSA); F.part({ line: false }); F.ell(8, 1.4, 1.2, 1.1, ROD); },
  gift_shop: (F) => { F.part({ shadow: false }); F.kedja([[5, 5, 0.8], [5.6, 2, 0.8], [9.6, 2, 0.8], [10.2, 5, 0.8]], TRA); F.part(); F.poly([[2, 5], [13.6, 5], [14.8, 15], [1, 15]], ROD, { l: 0.25 }); F.part({ line: false, shadow: false }); rita(F, 4, 7, ['...www..', '..wwwiw.', '..wwwwww', 'w.www...', 'wwwwww..', '..w.w...'], { w: VITT, i: 0x6c2028 }); },
  xmas: (F) => { gran(F, MGR, 1); F.part({ line: false }); F.poly(stj(8, 2, 2.6, 1.2), GUL, { l: 0.5, bev: 0 }); F.pxs(ROD[1], 6, 7, 10, 10, 5, 12); F.pxs(GUL[1], 9, 7, 6, 10, 11, 13); F.pxs(BLA[1], 8, 9, 8, 13); F.pxs(VITT, 3, 13, 13, 13, 4, 10, 12, 10); },
  gift: (F) => { F.part(); F.rect(2, 7, 12, 8, ROD, { bev: 0.5 }); F.part(); F.rect(1, 5, 14, 3, ROD, { bev: 0.5, dl: 0.15 }); F.part({ line: false }); F.rect(7, 5, 2, 10, GUL); F.part(); F.ell(5, 3, 2.7, 1.7, GUL, { rot: 0.4 }); F.part(); F.ell(10.6, 3, 2.7, 1.7, GUL, { rot: -0.4 }); F.pxs(0xa87020, 5, 3, 10, 3); F.part(); F.ell(7.7, 4.2, 1.4, 1.2, GUL); },
  shop: (F) => { F.part({ line: false }); F.kedja([[1.4, 2.6, 0.7], [3.4, 2.6, 0.7], [5, 10.6, 0.7], [13, 10.6, 0.7]], MOR); F.part(); F.poly([[3.4, 4], [14.8, 4], [13.2, 10], [4.8, 10]], GUL, { l: 0.3 }); for (const x of [6, 9, 12]) for (let y = 5; y < 9; y++) F.px(x, y, GUL[4]); for (let x = 5; x < 14; x++) if (x % 3) F.px(x, 7, GUL[3]); for (const x of [6, 12]) { F.part(); F.ell(x, 13, 1.5, 1.5, MOR); F.px(x, 13, GRA[0]); } },
  bin: (F) => { F.part(); F.rect(3, 6, 10, 9, GRO, { rund: 'x', f: (x) => (x % 3 === 0 ? -0.3 : 0) }); F.part(); F.rect(2, 3, 12, 3, GRO, { rund: 'x', dl: 0.12 }); F.part(); F.rect(6, 1, 4, 2, GRA); },
  bench: (F) => { stol(F); for (const y of [3, 6]) { F.part(); F.rect(1, y, 14, 2, TRA, { bev: 0.4 }); } F.part(); F.rect(0, 9, 16, 3, TRA, { bev: 0.6 }); },
  bench_roof: (F) => { for (const x of [2, 12]) { F.part(); F.rect(x, 5, 2, 10, BRU); } F.part(); F.rect(3, 7, 10, 2, TRA); F.part(); F.rect(1, 10, 14, 3, TRA, { bev: 0.6 }); F.part(); F.poly([[3, 1], [13, 1], [15.4, 6], [0.6, 6]], ROD, { l: 0.3, f: (x, y) => (y === 3 || (x + y * 2) % 4 === 0 ? -0.35 : 0) }); },
  toilet: (F) => { F.part(); F.rect(3, 1, 5, 8, VIT, { bev: 0.4 }); F.pxs(GRA[2], 4, 3, 5, 3); F.part(); F.poly([[5, 11], [11, 11], [10, 15], [5, 15]], VIT, { l: 0.1 }); F.part(); F.ell(8.6, 9.6, 5, 2.6, VIT); F.part({ line: false, shadow: false }); F.ell(9, 8.8, 3.6, 1.2, VAT, { flat: 0.8 }); F.pxs(0xffffff, 7, 8, 8, 8); },
  lamp: (F) => { F.part(); F.rect(5, 13, 6, 2, MOR); F.part(); F.rect(7, 8, 2, 6, MOR); F.part(); F.poly([[4.6, 3], [11.4, 3], [10.2, 9], [5.8, 9]], R(0xffe070), { l: 0.45 }); F.pxs(0xffffff, 7, 5, 7, 6, 8, 5); F.part(); F.poly([[8, 0.6], [12.6, 4], [3.4, 4]], MOR, { l: 0.3 }); F.rect(5, 8, 6, 1, MOR); },
  jeep: (F) => { F.part(); F.rect(3, 4, 1, 5, MOR); F.rect(11, 4, 1, 5, MOR); F.part(); F.rect(2, 2, 11, 2, GRO); for (let x = 3; x < 13; x += 3) F.px(x, 2, VITT); F.pxs(HUD[0][1], 6, 6, 9, 6); F.pxs(BRU[2], 6, 5, 9, 5); F.part(); F.poly([[1, 7], [12, 7], [15, 9], [15, 12], [1, 12]], SAN, { l: 0.3, bev: 0.5 }); F.pxs(MGR[2], 2, 10, 3, 10, 4, 9, 5, 9, 6, 10, 7, 10, 8, 9, 9, 9); F.px(14, 9, GLANS); for (const x of [4, 11.4]) { F.part(); F.ell(x, 12.4, 2.2, 2.2, MOR); F.px(x, 12, GRA[1]); } },
  fountain: (F) => { F.part({ line: false }); F.pxs(VAT[0], 7, 1, 8, 1, 5, 2, 10, 2, 4, 4, 11, 4, 3, 6, 12, 6); F.pxs(VAT[1], 7, 2, 8, 2, 6, 1, 9, 1, 4, 3, 11, 3, 3, 5, 12, 5, 7, 3, 8, 3, 3, 7, 12, 7); F.part(); F.rect(6, 5, 4, 6, GRA, { rund: 'x' }); F.part(); F.ell(7.5, 7, 3.4, 1.2, GRA); F.part(); F.poly([[1, 10], [15, 10], [13.4, 15], [2.6, 15]], GRA, { l: 0.2 }); F.part({ shadow: false }); F.ell(7.5, 10.4, 6, 1.5, VAT, { flat: 0.7 }); F.pxs(0xe8fafc, 4, 10, 5, 10, 10, 11); },
  statue: (F) => { F.part(); F.kedja([[3, 9.6, 0.8], [5.4, 9, 1.7], [8, 7.4, 2.2], [9, 4.6, 1.6]], GRA); F.rect(6, 8, 2, 4, GRA); F.rect(9, 8, 2, 4, GRA); F.cap(9, 3.4, 12, 3.8, 1.9, 1.3, GRA); F.px(10, 3, INK); F.pxs(GRA[4], 11, 5, 12, 5); F.part(); F.rect(3, 12, 10, 3, GRA, { bev: 0.6 }); F.pxs(GUL[1], 6, 13, 7, 13, 8, 13, 9, 13); },
  gate: (F) => { for (const x of [1, 11]) { F.part(); F.rect(x, 5, 4, 10, GRA, { bev: 0.4, f: (a, y) => (y % 3 === 0 ? -0.4 : 0) }); } F.part(); F.rect(1, 2, 14, 5, TRA, { bev: 0.6 }); F.pxs(VITT, 4, 4, 5, 3, 6, 4, 7, 3, 8, 4, 9, 3, 10, 4, 11, 3); F.part(); F.ell(2.4, 2.2, 1.6, 1.5, GRO); F.ell(13, 2.2, 1.6, 1.5, GRO); F.part({ shadow: false }); F.rect(5, 12, 6, 1, SAN); F.rect(5, 13, 6, 2, SAN, { l: 0 }); },
  hatchery: (F) => { F.part(); F.ell(7.5, 8.4, 6.2, 7, R(0x9cdcf0), { flat: 0.3 }); F.part({ shadow: false }); F.ell(7.6, 9, 2.8, 3.5, VIT); F.pxs(GRO[2], 7, 7, 8, 9, 6, 10, 9, 8); F.pxs(0xffffff, 3, 6, 3, 5, 4, 4, 5, 3, 11, 4); F.part(); F.rect(1, 12, 14, 3, GRA, { bev: 0.5 }); F.pxs(GRO[0], 4, 13); F.pxs(ROD[1], 6, 13); F.pxs(GUL[1], 11, 13, 12, 13); },
  lab: (F) => { F.part(); F.poly([[6, 5], [10, 5], [14, 13], [13, 15], [3, 15], [2, 13]], R(0xb8e8f4), { l: 0.35 }); F.rect(6, 2, 4, 5, R(0xb8e8f4), { l: 0.4 }); F.part({ shadow: false, mjuk: true }); F.poly([[4.8, 9], [11.4, 9], [13, 13], [12.4, 14], [3.6, 14], [3, 13]], GRO, { l: 0.3, bev: 0.3 }); F.pxs(GRO[0], 6, 11, 9, 12, 8, 7, 10, 10); F.pxs(0xffffff, 6, 5, 6, 6, 5, 8); F.part(); F.rect(5, 1, 6, 2, VIT); },
  research: (F) => { F.part(); F.rect(3, 13, 10, 2, MOR, { bev: 0.5 }); F.part(); F.kedja([[9, 4.4, 1], [12, 8, 1.1], [9.6, 12.4, 1.1]], GRA); F.part(); F.rect(3, 10, 6, 2, MOR); F.pxs(GRO[1], 5, 10, 6, 10); F.part(); F.cap(5.6, 3, 7.6, 7.8, 1.7, 1.5, BLA); F.part({ line: false }); F.cap(5.2, 1.8, 5.4, 2.2, 1.2, 1.2, GUL); F.px(8, 9, GRA[0]); },
  book: (F) => { F.part(); F.rect(3, 1, 10, 14, MGR, { bev: 0.6 }); F.rect(2, 1, 2, 14, MGR, { l: -0.15 }); F.part({ shadow: false }); F.rect(4, 12, 9, 2, PAP, { bev: 0.3 }); F.part({ line: false, shadow: false }); rita(F, 5, 3, ['..www..', '.wwwiw.', '.wwwwww', '.www...', 'wwwww..', '.w.w...'], { w: 0xffe890, i: 0x2c5c30 }); F.pxs(GUL[1], 5, 10, 11, 10); },
  // knappar
  settings: (F) => { F.part(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; F.cap(7.5, 7.5, 7.5 + Math.cos(a) * 5.7, 7.5 + Math.sin(a) * 5.7, 1.5, 1.2, GRA); } F.ell(7.5, 7.5, 5, 5, GRA, { flat: 0.4 }); F.part({ shadow: false }); F.ell(7.5, 7.5, 2.4, 2.4, MOR, { dl: -0.3 }); },
  close: (F) => { F.part(); F.cap(3.4, 3.4, 11.6, 11.6, 1.7, 1.7, VIT); F.cap(11.6, 3.4, 3.4, 11.6, 1.7, 1.7, VIT); },
  star: (F) => { F.part(); F.poly(stj(7.8, 8.2, 7.4, 3.6), GUL, { l: 0.3 }); F.part({ line: false, shadow: false }); F.poly(stj(7.4, 7.8, 4.2, 2.1), R(0xffe468), { l: 0.5, bev: 0 }); F.pxs(GLANS, 7, 3, 6, 5, 7, 4, 3, 6, 4, 6); },
  star_empty: (F) => { const c = R(0xb89870); F.part(); F.poly(stj(7.8, 8.2, 7.4, 3.6), c, { l: 0.2 }); F.part({ line: false, shadow: false }); F.poly(stj(7.8, 8.2, 4.8, 2.4), R(0x94744c), { l: 0.2, bev: 0 }); },
  heart: (F) => { F.part(); F.ell(4.7, 5.4, 3.6, 3.5, ROD); F.ell(10.6, 5.4, 3.6, 3.5, ROD); F.poly([[1.6, 7], [13.8, 7], [7.8, 14.2]], ROD, { l: 0.15 }); F.ell(7.6, 7, 4, 3, ROD, { flat: 0.6 }); F.pxs(0xffe0d4, 3, 4, 4, 3, 3, 5); F.px(5, 3, 0xffb4a0); },
  trash: (F) => { F.part(); F.kedja([[9, 13, 1], [12, 13.4, 1.7], [14, 10.8, 0.8]], GUL); F.part({ line: false }); F.cap(12, 13, 12, 9.4, 1, 0.8, GUL); F.px(12, 8, 0x7c5020); F.part(); F.poly([[2, 3], [10, 3], [9.2, 13], [2.8, 13]], ROD, { l: 0.3 }); F.part({ line: false }); F.rect(3, 6, 7, 4, VIT, { bev: 0 }); F.pxs(ROD[2], 5, 7, 6, 8, 7, 7); F.part(); F.rect(1, 1, 10, 2, VIT); },
  lock: (F) => { F.part({ shadow: false }); F.kedja([[4.6, 8, 1.1], [4.6, 4.4, 1.1], [7.6, 2.2, 1.1], [10.8, 4.4, 1.1], [10.8, 8, 1.1]], GRA); F.part(); F.rect(2, 7, 12, 8, GUL, { bev: 0.6 }); F.pxs(0x6c4418, 7, 9, 8, 9, 7, 10, 8, 10, 7, 11, 8, 11, 7, 12, 8, 12); },
  check: (F) => { F.part(); F.cap(2.8, 8.2, 6.2, 11.8, 1.6, 1.6, GRO); F.cap(6.2, 11.8, 12.8, 3.4, 1.6, 1.4, GRO); },
  arrow_up: (F) => pil(F, BLA, 0), arrow_right: (F) => pil(F, BLA, Math.PI / 2), arrow_down: (F) => pil(F, BLA, Math.PI), arrow_left: (F) => pil(F, BLA, -Math.PI / 2),
  back: (F) => { F.part(); F.kedja([[5, 5.4, 1.4], [10, 5.4, 1.5], [12.6, 8, 1.5], [11.6, 11.6, 1.5], [6, 12.4, 1.4]], BLA); F.part({ line: false, shadow: false }); F.poly([[1, 5.6], [7, 0.8], [7, 10.4]], BLA, { l: 0.35 }); },
  hand: (F) => { const c = HUD[0]; F.part(); F.rect(4, 13, 7, 2, BLA); F.part({ line: false }); F.ell(7.8, 10, 4.3, 3.7, c); F.cap(6.4, 2.6, 6.4, 9, 1.4, 1.5, c); F.part({ mjuk: true }); F.cap(2.8, 8.6, 5, 11, 1.1, 1.3, c); for (const x of [8.6, 10.6, 12]) { F.part({ mjuk: true, shadow: false }); F.cap(x, 7.4 + (x - 8.6) * 0.3, x, 9, 0.9, 0.9, c); } F.px(6, 2, 0xffffff); },
  music: (F) => { F.part(); F.ell(4.2, 12.2, 2.8, 2.2, LILA, { rot: -0.3 }); F.part(); F.ell(11.4, 11, 2.8, 2.2, LILA, { rot: -0.3 }); F.rect(6, 3, 2, 10, LILA); F.rect(13, 2, 2, 10, LILA); F.part(); F.poly([[6, 2.4], [15, 1], [15, 4.4], [6, 5.8]], LILA, { l: 0.3 }); },
  sound: (F) => { F.part(); F.rect(1, 5, 4, 6, MOR); F.part(); F.poly([[4, 5], [9, 1.4], [9, 14.6], [4, 11]], GUL, { l: 0.25 }); F.part({ line: false }); F.pxs(BLA[2], 11, 6, 11, 7, 11, 8, 11, 9, 13, 4, 14, 5, 14, 6, 14, 7, 14, 8, 14, 9, 14, 10, 13, 11); },
  bell: (F) => { F.part(); F.ell(7.6, 13.4, 1.8, 1.5, GUL, { dl: -0.3 }); F.part(); F.ell(7.6, 6, 4.3, 4.6, GUL); F.poly([[3.4, 6], [12, 6], [14, 12.6], [1.4, 12.6]], GUL, { l: 0.15, bev: 0.25 }); F.ell(7, 7.4, 3, 4, GUL, { dl: 0.05, flat: 0.4 }); F.part(); F.rect(1, 11, 14, 2, GUL, { bev: 0.4 }); F.part({ line: false }); F.rect(7, 0, 2, 2, GUL); F.pxs(GLANS, 5, 4, 5, 5, 4, 7); },
  camera: (F) => { F.part(); F.rect(1, 1, 14, 14, TRA, { bev: 0.6 }); F.part({ shadow: false }); F.rect(3, 3, 10, 10, R(0x9cdcf0), { bev: 0, l: 0.4 }); F.part({ line: false, shadow: false }); F.ell(11, 5, 1.2, 1.2, GUL); F.poly([[3, 13], [3, 10], [6, 7], [9, 10], [11, 8.6], [13, 10], [13, 13]], GRO, { l: 0.2, bev: 0.3 }); F.pxs(MGR[3], 6, 10, 7, 9, 8, 9, 8, 10, 7, 10, 6, 11, 7, 11, 8, 11); },
  share: (F) => { F.part(); F.rect(2, 7, 12, 8, BLA, { bev: 0.5 }); F.part({ shadow: false }); F.rect(5, 7, 6, 3, R(0x34589c), { bev: 0 }); F.part(); F.rect(7, 4, 2, 7, VIT); F.part({ line: false }); F.poly([[8, 0.6], [12.4, 5.4], [3.6, 5.4]], VIT, { l: 0.35 }); },
  more: (F) => { for (const x of [2.8, 7.6, 12.4]) { F.part(); F.ell(x, 7.6, 1.9, 1.9, TRA); } },
  menu: (F) => { for (const y of [2, 6, 10]) { F.part(); F.rect(1, y + 1, 14, 3, TRA, { bev: 0.6 }); F.px(3, y + 2, TRA[4]); F.px(12, y + 2, TRA[4]); } },
  stand: (F) => { for (const x of [1, 13]) { F.part(); F.rect(x, 5, 2, 10, BRU); } F.pxs(HUD[1][1], 4, 7, 8, 7, 11, 7); F.pxs(BRU[3], 4, 6, 8, 6, 11, 6); F.part(); F.rect(2, 8, 12, 3, TRA, { bev: 0.6 }); F.part(); F.rect(1, 11, 14, 4, TRA, { bev: 0.6 }); F.part(); F.rect(0, 2, 16, 4, BLA, { bev: 0.4 }); for (let x = 0; x < 16; x++) if (Math.floor(x / 2) % 2) for (let y = 2; y < 6; y++) F.px(x, y, y > 4 ? 0xd8c4ac : VITT); F.part({ line: false }); F.pxs(ROD[1], 8, 0, 9, 0, 9, 1); F.px(7, 0, BRU[3]); F.px(7, 1, BRU[3]); },
  dig: (F) => { F.part({ line: false }); for (const [x, y] of [[8, 12], [14, 10]]) { F.ell(x, y - 0.8, 1.2, 1, BEN); F.ell(x + 0.4, y + 0.9, 1.2, 1, BEN); } F.cap(8.6, 12, 13.6, 10.4, 0.9, 0.9, BEN); F.part(); F.cap(13.2, 1.8, 6.6, 8.6, 1, 1, TRA); F.part(); F.cap(12, 1, 14, 3.4, 1, 1, ROD); F.part(); F.poly([[5, 5.4], [9.4, 9.8], [5.6, 13.6], [1.2, 14], [1.4, 9.4]], GRA, { l: 0.3, bev: 0.5 }); F.pxs(GLANS, 4, 8, 3, 9, 3, 10); },
  trophy: (F) => { F.part({ shadow: false }); F.kedja([[3.6, 3.4, 0.8], [1.6, 4.4, 0.8], [2.4, 7, 0.8], [5, 8, 0.8]], GUL); F.kedja([[11.8, 3.4, 0.8], [13.8, 4.4, 0.8], [13, 7, 0.8], [10.4, 8, 0.8]], GUL); F.part(); F.rect(6, 9, 3, 4, GUL, { rund: 'x' }); F.part(); F.poly([[3, 1.6], [12.6, 1.6], [11.6, 7.6], [9, 10.4], [6.6, 10.4], [4, 7.6]], GUL, { l: 0.3, bev: 0.45 }); F.part(); F.rect(4, 13, 8, 2, TRA); F.pxs(GLANS, 5, 3, 5, 4, 5, 5, 6, 3); F.pxs(GUL[3], 9, 4, 9, 5, 9, 6, 8, 8); },
  map: (F) => { for (const [x, l, d] of [[1, 0.42, 1], [6, 0.1, 0], [10, 0.38, 1]]) { F.part({ shadow: false, mjuk: true }); F.poly([[x, 2 + d], [x + 5, 3 - d], [x + 5, 14 - d], [x, 13 + d]], PAP, { l, bev: 0.2 }); } F.pxs(GRO[1], 2, 5, 3, 5, 2, 6, 3, 6, 4, 5); F.pxs(VAT[2], 11, 4, 12, 4, 13, 5, 12, 5); F.pxs(ROD[2], 3, 10, 5, 9, 7, 9, 9, 8); F.pxs(ROD[1], 11, 9, 13, 9, 12, 10, 11, 11, 13, 11); },
  bulldoze: (F) => { F.part(); F.rect(7, 1, 6, 7, GUL, { bev: 0.5 }); F.part({ shadow: false }); F.rect(8, 2, 4, 3, R(0x9cdcf0), { bev: 0.3 }); F.part(); F.rect(4, 7, 11, 4, GUL, { bev: 0.5 }); F.px(5, 5, MOR[2]); F.px(5, 6, MOR[2]); F.part(); F.cap(5.6, 12.4, 13, 12.4, 2, 2, MOR); F.pxs(GRA[1], 6, 12, 9, 12, 12, 12); F.part(); F.poly([[1, 6], [3, 6], [4, 14.6], [0.6, 14.6]], GRA, { l: 0.35, bev: 0.5 }); },
  calendar: (F) => { F.part(); F.rect(1, 2, 14, 13, PAP, { bev: 0.4 }); F.part({ shadow: false }); F.rect(1, 2, 14, 4, ROD, { bev: 0.4 }); F.pxs(VITT, 4, 1, 4, 2, 4, 3, 11, 1, 11, 2, 11, 3); for (let i = 0; i < 9; i++) { const x = 3 + (i % 3) * 4, y = 7 + Math.floor(i / 3) * 2; F.pxs(i === 4 ? 0xe0483c : 0xb89c78, x, y, x + 1, y); } },
  fire: (F) => { F.part(); F.poly([[8, 0.6], [10, 4], [12, 3.4], [13.6, 9], [12, 13.6], [8, 15], [4, 13.6], [2, 9.4], [3.6, 5], [5.4, 6.4]], ROD, { l: 0.3 }); F.part({ line: false, shadow: false }); F.poly([[8, 5], [11, 9], [10.6, 13], [8, 14.4], [5, 13], [4.4, 9.6], [6.4, 9]], ORA, { l: 0.45 }); F.part({ line: false, shadow: false }); F.poly([[8, 9], [9.8, 12], [8, 14.2], [6.2, 12.4]], GUL, { l: 0.6, bev: 0.2 }); },
  crown: (F) => { F.part(); F.poly([[1, 4], [4.6, 7.4], [7.6, 2], [10.8, 7.4], [14.4, 4], [13.2, 13.4], [2.2, 13.4]], GUL, { l: 0.32 }); F.part({ line: false }); F.rect(2, 11, 12, 2, GUL, { l: -0.05 }); F.pxs(ROD[1], 7, 9, 8, 9, 7, 10, 8, 10); F.pxs(BLA[1], 4, 10, 11, 10); F.part({ line: false }); for (const [x, y] of [[1, 3], [7, 1], [14, 3]]) F.px(x, y, GLANS); },
  hourglass: (F) => { F.part({ line: false }); F.poly([[3.4, 3], [12.6, 3], [8.6, 8], [12.6, 13], [3.4, 13], [7.4, 8]], R(0xc4ecf4), { l: 0.4 }); F.pxs(SAN[1], 6, 5, 7, 5, 8, 5, 9, 5, 7, 6, 8, 6, 7, 7, 8, 8, 7, 9, 7, 11, 8, 11, 6, 12, 7, 12, 8, 12, 9, 12, 10, 12); F.pxs(SAN[2], 9, 6, 9, 11, 5, 12); for (const y of [1, 13]) { F.part(); F.rect(2, y, 12, 2, TRA, { bev: 0.4 }); } },
  land: (F) => { F.part(); F.poly([[8, 7], [15, 10.6], [8, 15], [1, 10.6]], GRO, { l: 0.32, f: (x, y) => ((x * 3 + y * 5) % 7 === 0 ? 0.35 : 0) }); F.pxs(PAL.jord[2], 2, 12, 3, 12, 4, 13, 5, 13, 6, 14, 7, 14, 9, 14, 10, 13, 11, 13, 12, 12, 13, 12); F.part(); F.rect(7, 5, 2, 6, BRU); F.part(); F.rect(3, 1, 10, 5, TRA, { bev: 0.6 }); F.pxs(GLANS, 7, 2, 8, 2, 6, 3, 7, 3, 8, 3, 9, 3, 7, 4, 8, 4); },
  rating: (F) => { for (const s of [-1, 1]) { F.part(); F.poly([[7.6 + s, 9], [7.6 + s * 4.6, 9], [7.6 + s * 5.4, 15], [7.6 + s * 3, 13.6], [7.6 + s * 0.6, 15]], ROD, { l: 0.2 }); } F.part(); F.ell(7.6, 6.4, 5.6, 5.5, BLA, { flat: 0.4 }); F.part({ line: false }); F.poly(stj(7.8, 6.8, 4.2, 2), GUL, { l: 0.45, bev: 0.3 }); },
  warning: (F) => { F.part(); F.poly([[8, 0.6], [15.4, 14.6], [0.6, 14.6]], GUL, { l: 0.32 }); F.pxs(INK, 7, 5, 8, 5, 7, 6, 8, 6, 7, 7, 8, 7, 7, 8, 8, 8, 7, 9, 8, 9, 7, 12, 8, 12); },
  cam: (F) => { F.part(); F.rect(4, 2, 7, 3, MOR); F.part({ line: false }); F.rect(1, 4, 14, 10, MOR, { bev: 0.6 }); F.rect(1, 10, 14, 1, BRU, { bev: 0 }); F.part(); F.ell(7.6, 9, 3.9, 3.9, GRA, { flat: 0.3 }); F.part({ shadow: false }); F.ell(7.6, 9, 2.4, 2.4, BLA); F.pxs(0xffffff, 6, 8, 7, 7); F.pxs(GUL[1], 13, 6, 12, 6); },
  flag: (F) => { F.part(); F.poly([[4, 1.6], [8, 2.6], [14.6, 1.6], [12.4, 5.4], [14.6, 9], [8, 9.8], [4, 8.8]], ROD, { l: 0.3 }); F.pxs(ROD[3], 8, 4, 8, 5, 8, 6, 8, 7); F.part(); F.rect(3, 1, 2, 14, TRA); F.px(3, 0, GUL[1]); F.px(4, 0, GUL[2]); },
  // foder
  food_fern: (F) => { F.part(); F.poly([[2, 12], [2.4, 7], [6, 3], [14, 1], [13, 8], [9, 12.4], [4, 13]], GRO, { l: 0.32 }); for (let i = 0; i < 9; i++) F.px(3 + i, 12 - i, GRO[4]); F.pxs(GRO[3], 6, 7, 8, 5, 6, 8, 10, 8, 8, 10, 9, 10, 11, 6, 9, 8); F.pxs(GRO[0], 5, 6, 8, 3, 9, 3, 4, 8); F.part({ line: false }); F.line(1, 14, 3, 12, BRU); },
  food_fruit: (F) => { F.part(); F.ell(7.6, 9, 5.4, 5, ROD); F.part({ line: false }); F.rect(7, 2, 2, 3, BRU); F.part({ line: false }); F.ell(10.4, 3.2, 2.6, 1.3, GRO, { rot: -0.5 }); F.ell(5.2, 4.4, 1.9, 0.9, GRO, { rot: 0.3 }); F.pxs(0xffd8c8, 4, 7, 4, 8, 5, 6); },
  food_meat: (F) => { F.part({ line: false }); F.cap(10, 10, 13, 13, 1.1, 1.1, BEN); F.ell(13.8, 12, 1.4, 1.3, BEN); F.ell(12.2, 13.8, 1.3, 1.2, BEN); F.part(); F.ell(6.6, 6.4, 5.4, 4.9, R(0xb85830), { rot: 0.6 }); F.part({ line: false, shadow: false }); F.ell(6, 5.8, 3.5, 2.8, R(0xd87c44), { rot: 0.6 }); F.pxs(0xffd8a8, 4, 3, 3, 4, 3, 5); },
  food_fish: (F) => { F.part(); F.poly([[1, 3.6], [6, 7.6], [1, 12]], BLA, { l: 0.2 }); F.part({ line: false }); F.ell(9.2, 7.8, 5.2, 3.6, VAT); F.part({ line: false, shadow: false }); F.ell(9.4, 9.8, 3.8, 1.3, VIT); F.pxs(VAT[3], 7, 6, 8, 7, 7, 8, 10, 5, 10, 9); F.pxs(VITT, 11, 6); F.pxs(INK, 12, 6); F.part({ line: false }); F.poly([[6, 4.6], [9.4, 2], [10.4, 4.8]], BLA); },
  food_bugs: (F) => { F.part({ line: false }); F.pxs(INK, 4, 1, 5, 2, 11, 1, 10, 2, 1, 7, 2, 8, 14, 7, 13, 8, 1, 11, 2, 11, 14, 11, 13, 11); F.part(); F.ell(7.6, 4.4, 3.1, 2.2, MOR); F.pxs(VITT, 6, 4, 9, 4); F.part(); F.ell(7.6, 9.4, 5, 5, ROD); for (let y = 5; y < 15; y++) if (F.has(8, y)) F.px(8, y, 0x5c1c20); F.pxs(INK, 5, 7, 5, 8, 4, 11, 5, 11, 11, 8, 11, 7, 10, 11, 11, 11); F.pxs(0xffd0c0, 4, 7, 6, 6); },
  // tecken
  info: (F) => { skiva(F, BLA, 6.75); rita(F, 6, 3, ['.ww', '.ww', '...', 'www', '.ww', '.ww', '.ww', 'wwww'], { w: VITT }); },
  plus: (F) => { F.part(); F.rect(2, 6, 12, 4, GRO, { bev: 0.6 }); F.rect(6, 2, 4, 12, GRO, { bev: 0.6 }); F.rect(5, 7, 6, 2, GRO, { bev: 0 }); },
  minus: (F) => { F.part(); F.rect(2, 6, 12, 4, ROD, { bev: 0.6 }); },
  male: (F) => { F.part(); F.cap(8, 7, 12, 3, 1, 1, BLA); F.rect(9, 1, 5, 2, BLA); F.rect(12, 1, 2, 5, BLA); F.part({ line: false }); ring(F, 6, 9.4, 4.7, 2, BLA); },
  female: (F) => { const c = R(0xe85c94); F.part(); F.rect(7, 9, 2, 6, c); F.rect(5, 11, 6, 2, c); F.part({ line: false }); ring(F, 7.5, 5.4, 4.6, 2, c); },
  visit: (F) => { F.part({ line: false }); F.ell(7.6, 14, 4, 1.2, GRO); F.part(); F.rect(7, 2, 2, 13, BRU); F.part(); F.poly([[2, 3], [11, 3], [14.8, 5.5], [11, 8], [2, 8]], TRA, { l: 0.32, bev: 0.5 }); F.pxs(VITT, 4, 5, 5, 5, 6, 5, 7, 5, 8, 5, 9, 5, 10, 5, 9, 4, 9, 6); },
  play: (F) => { F.part(); F.poly([[3, 1.4], [14.4, 8], [3, 14.6]], VIT, { l: 0.32, bev: 0.5 }); },
  pause: (F) => { for (const x of [3, 9]) { F.part(); F.rect(x, 2, 4, 12, BLA, { bev: 0.6 }); } },
  speed: (F) => { for (const x of [1, 7.4]) { F.part(); F.poly([[x, 2.4], [x + 7.4, 8], [x, 13.6]], GUL, { l: 0.32, bev: 0.5 }); } },
  zoom_in: (F) => lupp(F, true), zoom_out: (F) => lupp(F, false),
  move: (F) => { F.part(); F.rect(7, 4, 2, 8, BLA); F.rect(4, 7, 8, 2, BLA); for (const [a, b] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const t = [8 + a * 7.4, 8 + b * 7.4], q = [8 + a * 3.8, 8 + b * 3.8]; F.poly([t, [q[0] - b * 3.6, q[1] + a * 3.6], [q[0] + b * 3.6, q[1] - a * 3.6]], BLA, { l: 0.35 }); } },
  dna: (F) => { for (let y = 1; y < 15; y++) { const s = Math.sin(y * 0.52 + 0.2); if (y % 2 === 0 && Math.abs(s) > 0.35) { F.part({ line: false, shadow: false }); F.line(Math.round(7.6 - s * 4), y, Math.round(7.6 + s * 4), y, y % 4 ? GUL : GRO, 0.35); } } const sida = (k, fram, c) => { for (let y = 1; y < 15; y++) { const v = y * 0.52 + 0.2, z = Math.cos(v) * k > 0; if (z !== fram) continue; F.part({ line: false }); F.ell(7.6 + Math.sin(v) * 5 * k, y, 1.1, 0.8, c); } }; sida(1, false, ROD); sida(-1, false, BLA); sida(1, true, ROD); sida(-1, true, BLA); },
  // mark
  ter_grass: (F) => { markruta(F, GRO); F.pxs(GRO[0], 4, 4, 9, 3, 12, 7, 5, 9, 9, 11, 3, 12); F.pxs(GRO[3], 5, 5, 4, 5, 10, 4, 13, 8, 6, 10, 10, 12, 9, 12, 4, 13); F.pxs(VITT, 7, 6, 12, 11); F.pxs(GUL[1], 3, 8); },
  ter_sand: (F) => { markruta(F, SAN); F.pxs(SAN[0], 3, 4, 4, 3, 5, 3, 6, 4, 8, 8, 9, 7, 10, 7, 11, 8, 4, 11, 5, 10, 6, 11); F.pxs(SAN[3], 4, 4, 5, 4, 9, 8, 10, 8, 5, 11, 12, 12, 12, 3); },
  ter_water: (F) => { markruta(F, VAT); F.pxs(0xd4f4fc, 3, 4, 4, 4, 5, 4, 6, 5, 9, 7, 10, 7, 11, 7, 12, 8, 4, 11, 5, 11, 6, 11); F.pxs(VAT[3], 4, 5, 5, 5, 10, 8, 11, 8, 5, 12, 11, 12, 12, 12); },
  ter_mud: (F) => { markruta(F, R(0x8a5a38)); F.part({ line: false, shadow: false }); F.ell(5.4, 6, 3, 1.5, R(0x6a4028), { flat: 0.8 }); F.ell(10, 11, 2.8, 1.4, R(0x6a4028), { flat: 0.8 }); F.pxs(0xc89468, 4, 5, 5, 5, 9, 10, 10, 10, 11, 4, 4, 11); F.pxs(0x5c3420, 12, 6, 3, 12, 7, 9); },
  ter_rock: (F) => { markruta(F, GRA); for (const [x, y, w, h] of [[2, 2, 6, 5], [9, 2, 5, 4], [2, 8, 4, 6], [7, 7, 7, 7]]) { F.part({ shadow: false }); F.rect(x, y, w, h, GRA, { bev: 0.4, l: 0.25 }); } F.pxs(GRA[3], 4, 5, 5, 4, 10, 10, 11, 11, 11, 4); F.pxs(GRO[2], 8, 5, 6, 10, 6, 11); },
  // folk
  guest: (F) => byst(F, { hud: 0, har: BRU, t: ROD, keps: BLA }),
  staff: (F) => byst(F, { hud: 2, har: BRU, t: SAN, safari: SAN, sjal: ROD }),
  keeper: (F) => byst(F, { hud: 0, har: ORA, t: MGR, safari: GRO }),
  janitor: (F) => byst(F, { hud: 3, har: MOR, t: BLA, keps: BLA, kvast: true }),
  guard: (F) => byst(F, { hud: 2, har: MOR, t: R(0x3c5488), keps: MOR, bricka: true }),
  scientist: (F) => byst(F, { hud: 0, har: GRA, t: VIT, glas: true }),
  friends: (F) => { const g = (x, y, hud, har, t) => { F.part(); F.ell(x, y + 7.6, 3.7, 4.2, t); F.part(); F.ell(x, y + 1.4, 3, 3.1, hud); F.part({ line: false }); F.ell(x, y - 0.6, 3.1, 1.8, har); F.pxs(INK, x - 1, y + 2, x + 1, y + 2); }; g(10.9, 3.6, HUD[3], MOR, LILA); g(4.6, 5.4, HUD[0], GUL, BLA); },
};
const ring = (F, x, y, r, i, c) => { F.clip = (a, b) => (a - x) ** 2 + (b - y) ** 2 > i * i + 0.4; F.ell(x, y, r, r, c, { flat: 0.3 }); F.clip = null; };
function lupp(F, plus) { F.part(); F.cap(10.6, 10.6, 13.4, 13.4, 1.2, 1.4, TRA); F.part(); F.ell(6.6, 6.4, 5.7, 5.6, GRA, { flat: 0.3 }); F.part({ shadow: false }); F.ell(6.6, 6.4, 4.2, 4.1, R(0xb4e8f8), { flat: 0.6, dl: 0.1 }); F.pxs(0x2c5c9c, 4, 6, 5, 6, 6, 6, 7, 6, 8, 6, 9, 6); if (plus) F.pxs(0x2c5c9c, 6, 4, 6, 5, 6, 7, 6, 8, 7, 4, 7, 5, 7, 7, 7, 8); F.pxs(0xffffff, 4, 4, 5, 3); }
function byst(F, o) {
  const h = HUD[o.hud], x = o.kvast ? -1 : 0; F.ox = x;
  F.part(); F.ell(7.6, 14.6, 5.8, 4, o.t); if (o.glas) { F.pxs(BLA[1], 7, 12, 8, 12, 7, 13, 8, 13, 7, 14, 8, 14); F.pxs(0xd0c0b0, 6, 12, 9, 12, 6, 13, 9, 13); }
  if (o.bricka) F.pxs(GUL[1], 10, 13, 11, 13, 10, 14); if (o.sjal) { F.part({ line: false }); F.ell(7.6, 11.8, 2.9, 1, o.sjal); }
  F.part(); F.ell(7.6, 7.6, 4.2, 4.2, h); F.part({ line: false, shadow: false }); F.ell(7.6, 4.6, 4.4, 2.5, o.har); if (!o.keps && !o.safari) F.pxs(o.har[2], 3, 6, 12, 6, 3, 7, 12, 7);
  if (o.keps) { F.part(); F.ell(7.6, 3.6, 4.4, 2.6, o.keps); F.part({ line: false }); F.cap(4, 5.2, 11.6, 5.2, 0.8, 0.8, o.keps, { dl: -0.25 }); F.pxs(VITT, 7, 3, 8, 3); }
  if (o.safari) { F.part(); F.ell(7.6, 3.4, 4, 2.6, o.safari); F.pxs(o.safari[4], 4, 4, 5, 4, 6, 4, 7, 4, 8, 4, 9, 4, 10, 4, 11, 4); F.part({ line: false }); F.ell(7.6, 5.6, 6.6, 1.1, o.safari, { dl: 0.05 }); }
  if (o.glas) { F.pxs(MOR[2], 4, 7, 5, 6, 6, 6, 7, 7, 8, 7, 9, 6, 10, 6, 11, 7, 5, 9, 6, 9, 9, 9, 10, 9, 7, 8, 8, 8); F.pxs(0xd4f4fc, 5, 7, 5, 8, 9, 7, 9, 8); F.pxs(INK, 6, 8, 10, 8, 6, 7, 10, 7); } else F.pxs(INK, 6, 7, 6, 8, 9, 7, 9, 8);
  F.pxs(mix(h[1], 0xf07060, 0.4), 4, 9, 11, 9); F.pxs(0xa85848, 7, 10, 8, 10);
  F.ox = 0; if (o.kvast) { F.part(); F.rect(13, 1, 2, 10, TRA); F.part(); F.poly([[12, 10], [16, 10], [16, 15], [11.4, 15]], GUL, { l: 0.25, f: (a) => (a % 2 ? -0.3 : 0) }); }
}

// ---------- pratbubblorna: ett litet motiv i 7×7 ----------
export const BUBBLA = ['..#######..', '.#WWWWWWW#.', '#WWWWWWWWW#', '#WWWWWWWWW#', '#WWWWWWWWW#', '#WWWWWWWWW#', '#WWWWWWWVV#', '.#VVVVVVV#.', '..##VV###..', '...#V#.....', '....#......'];

// ---------- loggan ----------
const inRR = (px, py, x, y, w, h, c) => { if (px < x || py < y || px >= x + w || py >= y + h) return false; const dx = Math.min(px - x, x + w - 1 - px), dy = Math.min(py - y, y + h - 1 - py); return !(dy < c.length && dx < c[dy]); };
const CUT = { 0: [], 1: [1], 2: [2, 1], 3: [3, 1, 1], 6: [6, 4, 3, 2, 1, 1] };
function bokstav(ch) { // → { w, m } mask 20 hög
  const W = ch === 'I' ? 6 : 16, H = 20, m = new Uint8Array(W * H);
  const rr = (x, y, w, h, r, v = 1) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < W && j < H && inRR(i, j, x, y, w, h, CUT[r])) m[j * W + i] = v; };
  const O = () => { rr(0, 0, 16, 20, 6); rr(5, 5, 6, 10, 3, 0); };
  if (ch === 'O') O();
  if (ch === 'C') { O(); rr(11, 7, 5, 6, 0, 0); rr(10, 6, 3, 8, 0, 0); }
  if (ch === 'D') { rr(0, 0, 16, 20, 6); rr(0, 0, 9, 20, 2); rr(5, 5, 6, 10, 3, 0); rr(5, 5, 3, 10, 1, 0); }
  if (ch === 'I') rr(0, 0, 6, 20, 1);
  if (ch === 'T') { rr(0, 0, 16, 6, 2); rr(5, 0, 6, 20, 1); }
  if (ch === 'N') { rr(0, 0, 5, 20, 1); rr(11, 0, 5, 20, 1); for (let y = 0; y < 20; y++) rr(Math.round(y * 10 / 19), y, 6, 1, 0); m[0] = 0; m[W * H - 1] = 0; }
  if (ch === 'Z') { rr(0, 0, 16, 6, 2); rr(0, 14, 16, 6, 2); for (let y = 5; y < 15; y++) rr(Math.round(10 - (y - 4) * 10 / 11), y, 6, 1, 0); }
  if (ch === 'Y') { rr(5, 9, 6, 11, 1); for (let y = 0; y < 11; y++) { const x = Math.round(y * 5 / 10); rr(x, y, 6, 1, 0); rr(10 - x, y, 6, 1, 0); } m[0] = 0; m[15] = 0; }
  return { w: W, h: H, m };
}
const over = (P, Q, dx = 0, dy = 0) => { for (let y = 0; y < Q.h; y++) for (let x = 0; x < Q.w; x++) { const c = Q.d[y * Q.w + x]; if (c >= 0) P.px(x + dx, y + dy, c); } };
// en rad bokstäver: fylld med rampen f (5 toner), fasad kant och en tjock sida nedåt
function logorad(P, text, x0, y0, f, sida) {
  const M = new Int16Array(P.w * P.h).fill(-1), at = (x, y) => (x < 0 || y < 0 || x >= P.w || y >= P.h ? -1 : M[y * P.w + x]); let x = x0, i = 0;
  for (const ch of text) { if (ch === ' ') { x += 7; continue; } const b = bokstav(ch), dy = i++ % 2;
    for (let j = 0; j < b.h; j++) for (let k = 0; k < b.w; k++) if (b.m[j * b.w + k]) M[(y0 + dy + j) * P.w + x + k] = j; x += b.w + 2; }
  const Q = Pix(P.w, P.h), S = Pix(P.w, P.h);
  for (let y = 0; y < P.h; y++) for (let a = 0; a < P.w; a++) { const j = at(a, y); if (j < 0) continue;
    let c = j < 6 ? f[1] : j < 13 ? f[2] : f[3]; if (j === 6 && a % 2 === 0) c = f[1]; if (j === 13 && a % 2 === 0) c = f[2];
    if (at(a, y - 1) < 0) c = f[0]; else if (at(a - 1, y) < 0 && j < 14) c = f[0]; else if (at(a, y + 1) < 0) c = f[4]; else if (at(a + 1, y) < 0) c = f[3];
    if (at(a, y - 1) >= 0 && at(a, y - 2) < 0 && at(a - 1, y) >= 0 && at(a - 2, y) < 0) c = 0xffffff;
    if (hash(a, y, 21) < 0.035 && j > 7 && at(a, y + 1) >= 0 && at(a + 1, y) >= 0) c = f[4];   // små sprickor och gropar som i sten/ben
    Q.px(a, y, c); }
  for (let y = 0; y < P.h; y++) for (let a = 0; a < P.w; a++) if (at(a, y) >= 0) for (const k of [1, 2, 3]) if (at(a, y + k) < 0) S.px(a, y + k, k < 3 ? sida[0] : sida[1]);
  over(S, Q); S.kontur(); over(P, S);
}
function lov(F, x, y, r, l, c, b = 2.2) { F.part(); const dx = Math.cos(r), dy = Math.sin(r); F.kedja([[x, y, 0.8], [x + dx * l * 0.45, y + dy * l * 0.45, b], [x + dx * l, y + dy * l, 0.4]], c); for (let i = 1; i < l - 1; i++) F.px(x + dx * i, y + dy * i, c[3]); }
// ungens ansikte rakt framifrån, k = skala. Ögonen ritas platta ovanpå.
const UNGE = R(0x78c03c, { dark: 0.58, lite: 0.3, shift: 10 }), LJUS = R(0xd4e884, { dark: 0.4, lite: 0.4 });
function unge(F, x, y, k) {
  F.part(); for (const s of [-1, 0, 1]) { F.part(); F.poly([[x + s * 7 * k - 2.6 * k, y - 10 * k + Math.abs(s) * 1.6 * k], [x + s * 7.6 * k, y - 14.6 * k + Math.abs(s) * 2 * k], [x + s * 7 * k + 2.6 * k, y - 10 * k + Math.abs(s) * 1.6 * k]], ORA, { l: 0.25 }); }
  for (const s of [-1, 1]) for (const [a, b] of [[12.4, -5.4], [12.8, 0.6]]) { F.part(); F.poly([[x + s * (a - 2) * k, y + (b - 2.4) * k], [x + s * (a + 4.4) * k, y + (b - 2) * k], [x + s * (a - 1) * k, y + (b + 2.6) * k]], ORA, { l: s < 0 ? 0.35 : 0 }); }
  F.part(); F.ell(x, y - 1.6 * k, 13.6 * k, 10.6 * k, UNGE); F.ell(x, y + 4.6 * k, 11.6 * k, 7 * k, UNGE, { flat: 0.3 });
  F.part({ line: false, shadow: false }); F.ell(x, y + 5.6 * k, 9.4 * k, 5.4 * k, LJUS, { flat: 0.2 });
  for (const [a, b, r] of [[-9.6, -6.6, 1.4], [-6.4, -9, 1], [9.8, -5.8, 1.3], [7, -8.6, 0.9]]) { F.part({ line: false, shadow: false }); F.ell(x + a * k, y + b * k, r * k, r * k, UNGE, { dl: -0.5, flat: 0.8 }); }
}
function ansikte(P, x, y, k) {
  const E = (cx, cy, rx, ry, c) => { for (let j = -Math.ceil(ry); j <= ry; j++) for (let i = -Math.ceil(rx); i <= rx; i++) if ((i / rx) ** 2 + (j / ry) ** 2 <= 1.08) P.px(Math.round(cx + i), Math.round(cy + j), c); };
  for (const s of [-1, 1]) {
    E(x + s * 6.8 * k, y - 2.2 * k, 3.5 * k, 4.1 * k, 0x3c6c24); E(x + s * 6.8 * k, y - 2 * k, 2.9 * k, 3.6 * k, 0xfffaf0); E(x + s * 6.2 * k, y - 1.6 * k, 2.2 * k, 3 * k, 0x3a1e14);
    E(x + s * 6.2 * k, y - 0.2 * k, 1.5 * k, 1.3 * k, 0xa85c20); E(x + s * 6.2 * k - 0.8 * k, y - 2.8 * k, 1 * k, 1.1 * k, 0xffffff); P.px(Math.round(x + s * 6.2 * k + 1.1 * k), Math.round(y + 0.4 * k), 0xffe0a0);
    E(x + s * 10.4 * k, y + 3.6 * k, 1.7 * k, 1.1 * k, 0xf8a090); P.px(Math.round(x + s * 1.8 * k), Math.round(y + 2.4 * k), 0x5c8030); P.px(Math.round(x + s * 1.8 * k), Math.round(y + 2.4 * k) + 1, 0x5c8030);
  }
  // öppen glad mun med tunga och två tänder
  const w = 5.6 * k, h = 4 * k, my = y + 5.2 * k;
  for (let j = 0; j <= h; j++) { const b = Math.round(w * Math.sqrt(1 - (j / (h + 0.6)) ** 2)); for (let i = -b; i <= b; i++) P.px(Math.round(x) + i, Math.round(my + j), j > h * 0.5 && Math.abs(i) < b - k * 0.8 ? 0xf0707c : 0x7a2030); }
  for (const s of [-1, 1]) { P.px(Math.round(x + s * (w + 0.8)), Math.round(my) - 1, 0x7a2030); for (let a = 0; a < 2 * k; a++) for (let b = 0; b < 1.7 * k - a * 0.6; b++) P.px(Math.round(x + s * 3 * k + a), Math.round(my + b), 0xfffaf0); }
}
export function ritaLogga() {
  const P = Pix(180, 56);
  // djungelblad bakom andra raden
  { const Q = Pix(180, 56), F = Form(180, 56); for (const [x, y, r, l, c, b] of [[60, 44, -2.6, 28, MGR, 3.2], [60, 48, 3, 34, GRO, 3.4], [60, 50, 2.75, 26, MGR, 2.8], [60, 40, -2.2, 18, GRO, 2.6], [166, 47, -0.5, 13, GRO, 2.4], [166, 50, 0.1, 12, MGR, 2.4]]) lov(F, x, y, r, l, c, b); F.bake({ into: Q }); Q.kontur(); over(P, Q); }
  // ungen tittar fram bakom bokstäverna till höger
  { const Q = Pix(180, 56), F = Form(180, 56); unge(F, 160, 17, 1.05); F.bake({ into: Q }); ansikte(Q, 160, 17, 1.05); Q.kontur(); over(P, Q); }
  logorad(P, 'DINO ZOO', 3, 2, [0xfffbe0, 0xfff0a0, 0xf8d048, 0xf0a030, 0xc06c1c], [0x8c4818, 0x5c2c14]);
  logorad(P, 'TYCOON', 60, 29, [0xf0ffb0, 0xb8e860, 0x88c840, 0x5ca038, 0x346c2c], [0x28542c, 0x1c3c24]);
  // tassarna håller i bokstäverna
  { const Q = Pix(180, 56), F = Form(180, 56); for (const x of [150, 169]) { F.part(); F.ell(x, 29, 3.4, 2.6, UNGE, { dl: 0.1 }); } F.bake({ into: Q }); for (const x of [150, 169]) for (const k of [-2, 0, 2]) Q.px(x + k, 31, VITT); Q.kontur(); over(P, Q); }
  return P;
}

// ---------- appikonen ----------
export function ritaIkon() {
  const P = Pix(64, 64);
  const S = [0xffe89c, 0xffd878, 0xfcc058, 0xf4a444, 0xe88838];
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const dx = x - 31.5, dy = y - 30, r = Math.hypot(dx, dy), st = Math.floor((Math.atan2(dy, dx) / Math.PI + 1) * 8 + 0.5) % 2, b = Math.min(3, Math.floor(Math.max(0, r - 12) / 9)); P.px(x, y, st ? S[b] : S[b + 1]); }
  const K = (fn) => { const Q = Pix(64, 64), F = Form(64, 64); const e = fn(F, Q); F.bake({ into: Q }); e?.(Q); Q.kontur(); over(P, Q); };
  // djungeln bakom
  K((F) => { for (const [x, y, r] of [[1, 50, 9], [62, 50, 9], [11, 54, 8], [53, 54, 8]]) { F.part({ mjuk: true }); F.ell(x, y, r, r, MGR, { f: (a, b) => (hash(a >> 1, b >> 1, 5) - 0.5) * 0.6 }); } for (const [x, y, r, l, c] of [[10, 56, -2.05, 26, MGR], [54, 56, -1.09, 26, MGR], [12, 58, -2.6, 20, GRO], [52, 58, -0.54, 20, GRO]]) lov(F, x, y, r, l, c, 4.4); });
  // boet: kvistar längst ner
  K((F) => { F.part(); F.ell(32, 63, 31, 8, SAN, { f: (x, y) => ((x * 2 + y * 5) % 9 < 3 ? -0.45 : (x + y * 3) % 7 === 0 ? 0.3 : 0) }); for (const [a, b, c, d] of [[2, 60, 14, 55], [62, 60, 50, 55], [16, 61, 30, 58], [48, 61, 34, 58]]) { F.part(); F.cap(a, b, c, d, 1.2, 0.9, TRA); } });
  // ungen
  K((F) => { F.part(); F.ell(32, 44, 13, 12, UNGE); unge(F, 32, 26, 1.5); return (Q) => ansikte(Q, 32, 26, 1.5); });
  // skalbiten på huvudet
  const flack = (Q, L) => { for (const [x, y, rx, ry] of L) for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) if ((i / (rx + 0.4)) ** 2 + (j / (ry + 0.4)) ** 2 <= 1 && Q.get(x + i, y + j) >= 0) Q.px(x + i, y + j, i + j > 1 ? 0x5c9c34 : i + j < -1 ? 0xa0dc58 : 0x7cc040); };
  K((F) => { F.clip = (x, y) => y < 12 + [0, 1, 2, 3, 2, 1][(x + 2) % 6]; F.part(); F.ell(32, 12, 12.5, 10, VIT, { dl: 0.12 }); F.clip = null; return (Q) => flack(Q, [[27, 6, 2, 1], [37, 9, 2, 2], [33, 3, 1, 1]]); });
  // ägget: nedre halvan med sprucken kant
  K((F) => { F.clip = (x, y) => y >= 42 + [0, 1, 3, 4, 3, 1][(x + 1) % 6]; F.part(); F.ell(32, 44, 20, 17, VIT, { dl: 0.12 }); F.clip = null; return (Q) => { for (let x = 0; x < 64; x++) for (let y = 40; y < 50; y++) if (Q.get(x, y) >= 0 && Q.get(x, y - 1) < 0) { Q.px(x, y, 0xffffff); break; } flack(Q, [[19, 51, 2, 2], [27, 55, 3, 2], [42, 52, 3, 3], [35, 49, 2, 1], [47, 48, 1, 1]]); }; });
  // tassarna över kanten
  K((F) => { for (const x of [17, 47]) { F.part(); F.ell(x, 42, 4.2, 3.4, UNGE, { dl: 0.12 }); } return (Q) => { for (const x of [17, 47]) for (const k of [-3, 0, 3]) { Q.px(x + k, 45, 0xfffaf0); Q.px(x + k, 46, 0xe8d8bc); } }; });
  for (const [x, y] of [[9, 13], [55, 11], [51, 4]]) { P.rect(x - 2, y, 5, 1, 0xfffbe0); P.rect(x, y - 2, 1, 5, 0xfffbe0); P.px(x, y, 0xffffff); }
  return P;
}
